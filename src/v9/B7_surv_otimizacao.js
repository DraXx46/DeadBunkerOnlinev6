/* ==== B7 — otimização, etapa 1 (04/12) ====
   Medido na cidade (vista 2, 25 pedaços): ~1390 desenhos por quadro, e 900 deles eram só as PORTAS. Cada porta do AT
   (svDrMesh) tinha ~30 malhas separadas: 3 pedaços de parede, 9 batentes e guarnições, soleira, a folha com 6 grupos de
   material (6 desenhos), espelhos, maçanetas, alavancas, chaves e dobradiças. No WebGL cada desenho custa tempo de
   processador, então isso pesava mais que a cidade inteira (os pedaços já usam InstancedMesh).

   O que este módulo faz:
   1. Portas: junta as peças paradas que usam o mesmo material numa malha só (parede, batente, soleira, ferragens), a folha
      passa de 6 para 2 desenhos e as ferragens (maçaneta, espelho, dobradiças) somem de longe (> SVK7.hwFar m), onde
      nem dava para ver. Peças finas não fazem sombra. ~30 desenhos → 9 de perto e 5 de longe. A folha, as alavancas
      (p.drH), o p.leaf, as cores próprias (svPieceTint) e o descarte (svPieceRedraw) continuam iguais.
   2. Resolução automática mais esperta: só baixa a resolução quando o gargalo é a placa de vídeo (o quadro demora muito
      mais que o trabalho do processador). Se o gargalo é o processador, baixar a resolução não ajuda e só borra. Respeita o
      limite de FPS, sobe de volta devagar e espera antes de tentar de novo se voltar a pesar. Fica ligada por padrão
      (menos no Ultra); só age quando o FPS cai.
   3. F3 mostra o medidor de desempenho (o mesmo do comando "perf"), agora com os desenhos das portas. */

const SVK7={hwFar:22,t:0,doors:0,saved:0,on:true};

/* ---------------- juntar malhas ---------------- */
const _k7M=new THREE.Matrix4(), _k7N=new THREE.Matrix3(), _k7V=new THREE.Vector3();
/* matriz da malha no espaço do "dono" (um grupo acima dela) */
function svK7Rel(o,owner){ const m=new THREE.Matrix4(); let x=o; while(x&&x!==owner){ x.updateMatrix(); m.premultiply(x.matrix); x=x.parent; } return m; }
/* junta geometrias (position/normal/uv, com ou sem índice) já levadas para o espaço do dono */
function svK7MergeGeo(list){ let nv=0, ni=0; for(const [g] of list){ nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count; }
  const pos=new Float32Array(nv*3), nor=new Float32Array(nv*3), uv=new Float32Array(nv*2), idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni); let vo=0, io=0;
  for(const [g,m] of list){ const P=g.attributes.position, N=g.attributes.normal, U=g.attributes.uv; _k7N.getNormalMatrix(m);
    for(let i=0;i<P.count;i++){ _k7V.fromBufferAttribute(P,i).applyMatrix4(m); pos.set([_k7V.x,_k7V.y,_k7V.z],(vo+i)*3);
      if(N){ _k7V.fromBufferAttribute(N,i).applyMatrix3(_k7N).normalize(); nor.set([_k7V.x,_k7V.y,_k7V.z],(vo+i)*3); }
      if(U) uv.set([U.getX(i),U.getY(i)],(vo+i)*2); }
    if(g.index){ const I=g.index.array; for(let i=0;i<I.length;i++) idx[io+i]=I[i]+vo; io+=I.length; } else { for(let i=0;i<P.count;i++) idx[io+i]=vo+i; io+=P.count; }
    vo+=P.count; }
  const out=new THREE.BufferGeometry(); out.setAttribute('position',new THREE.BufferAttribute(pos,3)); out.setAttribute('normal',new THREE.BufferAttribute(nor,3)); out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  out.setIndex(new THREE.BufferAttribute(idx,1)); out.computeBoundingSphere(); out.computeBoundingBox(); return out; }
/* troca as malhas (mesmo material, sem grupos) por uma só, filha de "owner"; devolve a malha nova */
function svK7Merge(meshes,owner,cast){ if(!meshes.length) return null; const mat=meshes[0].material, list=[];
  for(const o of meshes) list.push([o.geometry,svK7Rel(o,owner)]);
  const m=new THREE.Mesh(svK7MergeGeo(list),mat); m.castShadow=!!cast; m.receiveShadow=true; m.matrixAutoUpdate=false; m.updateMatrix(); m.userData.k7=1; if(!cast) m.userData.k7ns=1;
  for(const o of meshes){ if(o.parent) o.parent.remove(o); o.geometry.dispose(); } owner.add(m); return m; }
/* malha com vários materiais (BoxGeometry tem 6 grupos = 6 desenhos): junta os grupos vizinhos com o mesmo material */
function svK7Groups(o){ const g=o.geometry, M=o.material; if(!Array.isArray(M)||!g.groups||g.groups.length<2) return;
  const gs=g.groups.slice().sort((a,b)=>a.start-b.start), out=[]; for(const q of gs){ const L=out[out.length-1];
    if(L&&M[L.materialIndex]===M[q.materialIndex]&&L.start+L.count===q.start) L.count+=q.count; else out.push({start:q.start,count:q.count,materialIndex:q.materialIndex}); }
  g.clearGroups(); for(const q of out) g.addGroup(q.start,q.count,q.materialIndex); }
function svK7Plain(o){ return o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&o.geometry&&o.geometry.attributes.position; }   /* BoxGeometry tem 6 grupos mesmo com 1 material: a junção ignora os grupos */
function svK7ByMat(list){ const by=new Map(); for(const o of list){ const k=o.material; if(!by.has(k)) by.set(k,[]); by.get(k).push(o); } return by; }

/* ---------------- portas ---------------- */
function svK7Door(root,p){ const g=root.children[0]; if(!g||!p||!p.leaf) return; const leaf=p.leaf; let before=0; root.traverse(o=>{ if(o.isMesh) before+=Array.isArray(o.material)?(o.geometry.groups.length||1):1; });
  /* parte parada: parede que completa o vão, batentes, guarnições e soleira */
  const st=g.children.filter(svK7Plain);
  for(const [mat,L] of svK7ByMat(st)){ const big=L.some(o=>{ const pr=o.geometry.parameters||{}; return (pr.width||0)>0.3&&(pr.height||0)>0.3; }); svK7Merge(L,g,big); }
  /* folha: 6 grupos → 2 */
  const lf=leaf.children.find(o=>o.isMesh&&Array.isArray(o.material)); if(lf) svK7Groups(lf);
  /* ferragens: espelhos, maçanetas, chaves e dobradiças (as alavancas ficam soltas porque mexem) */
  const levers=new Set(p.drH||[]), hwList=[]; leaf.traverse(o=>{ if(!svK7Plain(o)||o===lf) return; let x=o.parent; while(x&&x!==leaf){ if(levers.has(x)) return; x=x.parent; } hwList.push(o); });
  const hw=new THREE.Group(); hw.name='k7hw'; leaf.add(hw);
  for(const [mat,L] of svK7ByMat(hwList)) svK7Merge(L,leaf,false);
  for(const o of leaf.children.slice()) if(o.userData.k7){ leaf.remove(o); hw.add(o); }
  for(const lv of levers) lv.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.userData.k7ns=1; } });
  const hd=[...levers][0]?[...levers][0].parent:null;
  let after=0; root.traverse(o=>{ if(o.isMesh) after+=Array.isArray(o.material)?(o.geometry.groups.length||1):1; });
  p._k7={hw,hd,root,near:true,b:before,a:after}; SVK7.doors++; SVK7.saved+=before-after; }
{ const d0=svDrMesh; svDrMesh=function(p){ const r=d0.apply(this,arguments); if(SVK7.on) try{ svK7Door(r,p); }catch(e){ console.warn('[Bunker] otimização: porta',e); } return r; }; }

/* ferragens só de perto (a cada 0,25 s; não mexe no visible de quem não é dela) */
const _k7W=new THREE.Vector3();
function svK7DoorLod(){ if(typeof SVBM==='undefined'||!SVBM.pieces) return; const cx=camera.position.x, cz=camera.position.z, far2=SVK7.hwFar*SVK7.hwFar;
  for(const p of SVBM.pieces){ const K=p._k7; if(!K||p.mesh!==K.root) continue; const r=K.root.position, near=(r.x-cx)*(r.x-cx)+(r.z-cz)*(r.z-cz)<far2;
    if(near!==K.near){ K.near=near; K.hw.visible=near; if(K.hd) K.hd.visible=near; } } }
v9On('frame',dt=>{ if(CUR!=='surv') return; SVK7.t-=dt||0.016; if(SVK7.t>0) return; SVK7.t=0.25; try{ svK7DoorLod(); }catch(e){} });


/* ---------------- sombras: menos coisas pequenas fazendo sombra ----------------
   No Alto, a passada de sombra do sol tinha ~380 desenhos (quase metade do quadro). O v9ApplyGfx do 12 liga a sombra de
   TODA malha da cena: entravam os tufos de grama/folhas recortados (71 desenhos com material de profundidade próprio) e as
   ferragens das portas. Depois dele, volta a desligar o que é pequeno (no Ultra a grama continua fazendo sombra). */
function svK7Shadows(){ const ultra=(CFG.gShadow|0)>=4; try{ MAPG.surv.traverse(o=>{ if(o.userData.k7ns) o.castShadow=false; }); }catch(e){}
  try{ for(const m of VEG.chunks) if(m&&m.isMesh) m.castShadow=ultra; }catch(e){}
  try{ if(typeof GRM!=='undefined') for(const m of GRM.meshes) if(m&&m.isMesh) m.castShadow=false; }catch(e){} }
{ const a0=v9ApplyGfx; v9ApplyGfx=function(){ const r=a0.apply(this,arguments); try{ svK7Shadows(); }catch(e){} return r; }; }
{ const s0=gfShadow; gfShadow=function(){ const r=s0.apply(this,arguments); try{ svK7Shadows(); }catch(e){} return r; }; }
/* quando o FPS cai (< 50) no Alto/Ultra, a sombra do sol passa a ser atualizada a cada 2 quadros; volta ao normal com folga */
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing') return; SVK7.shT=(SVK7.shT||0)-(dt||0.016); if(SVK7.shT>0) return; SVK7.shT=1;
  const q=GF_SH[CFG.gShadow|0]; if(!q||q.n>1||!renderer.shadowMap.enabled) { SVK7.shSlow=false; return; }
  if(!SVK7.shSlow&&PERF.fps>0&&PERF.fps<50){ SVK7.shSlow=true; SVGF.shN=2; }
  else if(SVK7.shSlow&&PERF.fps>=58){ SVK7.shSlow=false; SVGF.shN=q.n; }
  else if(SVK7.shSlow) SVGF.shN=2; });

/* ---------------- resolução automática que entende o gargalo ---------------- */
/* o PERF do jogo é criado depois dos módulos: os campos novos entram no primeiro quadro */
perfFrame=function(rawDt,tSim,tRen){ if(PERF.k7A==null) Object.assign(PERF,{k7A:0,k7N:0,k7W:0,k7Hold:0,k7Cool:0,k7Why:'',k7Up:false}); PERF.acc+=rawDt; PERF.n++; PERF.max=Math.max(PERF.max,rawDt*1000); PERF.simA=(PERF.simA||0)+tSim; PERF.renA=(PERF.renA||0)+tRen; PERF.calls=renderer.info.render.calls; PERF.tris=renderer.info.render.triangles;
  if(PERF.acc>=1){ PERF.fps=Math.round(PERF.n/PERF.acc); PERF.avg=PERF.acc/PERF.n*1000; PERF.sim=PERF.simA/PERF.n; PERF.ren=PERF.renA/PERF.n; PERF.lodSkipS=PERF.lodSkip; PERF.lodSkip=0; perfHud();
    if(G.state==='playing'&&!CFG.potato&&!PERF.hinted){ PERF.slowN=PERF.fps<28?(PERF.slowN||0)+1:0; if(PERF.slowN>=8){ PERF.hinted=true; try{ toast('O jogo está pesado neste PC: experimente o Modo PC fraco em Configurações › Vídeo'); }catch(e){} } }
    PERF.acc=0; PERF.n=0; PERF.max=0; PERF.simA=0; PERF.renA=0; }
  if((CFG.autoRes||CFG.potato)&&G.state==='playing'){ PERF.k7A+=rawDt; PERF.k7N++; PERF.k7W+=(tSim+tRen)/1000; PERF.k7Cool=Math.max(0,PERF.k7Cool-rawDt);
    if(PERF.k7A>=1.5){ const avg=PERF.k7A/PERF.k7N, work=PERF.k7W/PERF.k7N, cap=(CFG.gFps|0)>0?1/(CFG.gFps|0):1/60; PERF.k7A=0; PERF.k7N=0; PERF.k7W=0; let d=PERF.dyn;
      const slow=avg>cap*1.2, gpu=avg>work*1.45+0.002; if(!slow||gpu) PERF.k7Slow=0;
      if(slow&&gpu){ d=Math.max(0.55,d-(avg>cap*1.7?0.12:0.07)); PERF.k7Hold=0; if(PERF.k7Up) PERF.k7Cool=12; PERF.k7Up=false; PERF.k7Why='placa de vídeo'; }
      else if(slow){ PERF.k7Hold=0; PERF.k7Why='processador';
        /* o navegador às vezes esconde o gargalo da placa: testa baixar um pouco e desfaz se o FPS não melhorar */
        if(!PERF.k7Try&&d>0.75&&(PERF.k7TryCool||0)<=0){ PERF.k7Slow=(PERF.k7Slow||0)+1; if(PERF.k7Slow>=3){ PERF.k7Slow=0; PERF.k7Try={f0:1/avg,d0:d,w:2}; d=Math.max(0.55,d-0.12); } } }
      else if(avg<cap*1.06&&d<1&&PERF.k7Cool<=0){ PERF.k7Hold++; if(PERF.k7Hold>=2){ d=Math.min(1,d+0.05); PERF.k7Hold=0; PERF.k7Up=true; } PERF.k7Why=''; }
      else { PERF.k7Hold=0; PERF.k7Why=''; }
      if(PERF.k7Try&&Math.abs(d-PERF.dyn)<1e-4){ const T=PERF.k7Try; if(--T.w<=0){ PERF.k7Try=null; if(1/avg<T.f0*1.08){ d=T.d0; PERF.k7TryCool=40; } else PERF.k7Why='placa de vídeo'; } }
      PERF.k7TryCool=Math.max(0,(PERF.k7TryCool||0)-1.5);
      if(Math.abs(d-PERF.dyn)>1e-4){ PERF.dyn=d; renderer.setPixelRatio(prTarget()*d); resize(); } } }
  else if(PERF.dyn!==1&&G.state!=='paused'){ PERF.dyn=1; renderer.setPixelRatio(prTarget()); resize(); } };
/* liga por padrão uma vez (menos no Ultra): só age quando o FPS cai por causa da placa de vídeo */
try{ for(const id of ['medio','alto']) if(GFP[id]) GFP[id].v.autoRes=true; }catch(e){}
setTimeout(()=>{ try{ if(!CFG.gDynV){ CFG.gDynV=1; if(CFG.gPreset!=='ultra') CFG.autoRes=true; saveCfg(); try{ syncSettings(); }catch(e){} } }catch(e){} },0);

/* ---------------- medidor (F3) ---------------- */
{ const h0=perfHud; perfHud=function(){ const r=h0.apply(this,arguments); try{ if(PERF.on&&PERF.el&&CUR==='surv'){ let dc=0, dn=0;
      if(typeof SVBM!=='undefined'&&SVBM.pieces) for(const p of SVBM.pieces){ if(p.t!=='door'||!p.mesh) continue; dn++; }
      PERF.el.insertAdjacentHTML('beforeend',`<br>portas ${dn} · desenhos poupados nas portas ${SVK7.saved}${PERF.k7Why?`<br>gargalo: ${PERF.k7Why}`:''}${CFG.autoRes||CFG.potato?` · escala automática ${Math.round(PERF.dyn*100)}%`:''}${SVK7.shSlow?' · sombra a cada 2 quadros':''}`); } }catch(e){} return r; }; }
addEventListener('keydown',e=>{ if(e.code!=='F3'||e.repeat) return; if((typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)) return; e.preventDefault(); PERF.on=!PERF.on; perfHud(); },true);

CMDS.otimizacao={d:'otimizacao · o que a otimização do B7 está fazendo (portas juntadas, desenhos poupados, resolução automática)',f:()=>{
  cprint(`portas juntadas ${SVK7.doors} · desenhos poupados ${SVK7.saved} · ferragens até ${SVK7.hwFar} m · desenhos agora ${renderer.info.render.calls} · resolução automática ${CFG.autoRes||CFG.potato?'ligada '+Math.round(PERF.dyn*100)+'%':'desligada'}${PERF.k7Why?' · gargalo: '+PERF.k7Why:''}`); }};
