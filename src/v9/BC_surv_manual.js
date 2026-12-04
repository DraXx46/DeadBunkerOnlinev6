/* ================= v9 · SOBREVIVÊNCIA · MANUAL DE SOBREVIVÊNCIA E PLANTAS DE BASE =================
   · em cada mercado, numa gôndola sorteada pela campanha (SV.run + b.n), fica um livro brilhando (capa em canvas, halo aditivo e
     faíscas subindo). E pega: item manual_base (mochila; Usar/roda abre as plantas). Pego fica em SVBP.got (salvo em d.bpb)
   · Usar → #svbp: três plantas (SVBP_T: pequena 4×3, média 5×5, grande 7×7 com pilar e escada) com peças e material total.
     Escolher → holograma azul que segue a mira no chão (R gira, clique coloca, Esc/botão direito cancela; vermelho = não cabe)
   · planta colocada: holograma azul transparente (ShaderMaterial com faixa de varredura + linhas das arestas, um desenho só por
     planta, refeito quando uma peça fica pronta) e prancheta na frente da porta. E na prancheta deposita da mochila só o que falta;
     segurar E desmonta (o estoque volta num monte). A obra anda sozinha com alguém a até 40 m: grupo por grupo (piso → paredes →
     pilar → teto → móveis → escada), uma peça a cada ~0,55 s quando o estoque cobre o custo (60% do custo normal); a peça sobe do
     chão (o teto desce) com poeira e martelada. Peça que já existe na célula conta como feita
   · cooperativo: 'svbz' (planta inteira: criar/atualizar), 'svbd' (depósito, soma), 'svbs' (peça pronta, só o anfitrião decide),
     'svbx' (desmontar); o log guarda a planta inteira em 'B'+id. Salvar: d.bp (svBpSnap) */

const SVBP={list:[],books:null,got:new Set(),menu:null,sel:1,pl:null,cache:new Map(),mat:null,lmat:null,el:null,hint:null,anim:[],holdK:0};
const SVBP_K=0.6;
const SVBP_DUMMY=new THREE.MeshBasicMaterial();   /* a planta economiza material */
const SVBP_T={
  p:{n:'Pequena',sub:'Barraco',W:4,D:3,door:[[1,2]],win:[[2,0]],pil:[],box:[[2,1]],bed:[],lad:null},
  m:{n:'Média',sub:'Casa de sobrevivente',W:5,D:5,door:[[2,4]],win:[[0,2],[4,2],[2,0]],pil:[],box:[[1,1]],bed:[[3,1]],lad:[5,1,3]},
  g:{n:'Grande',sub:'Fortim',W:7,D:7,door:[[3,6]],win:[[0,2],[0,4],[6,2],[6,4],[2,0],[4,0]],pil:[[3,3]],box:[[5,1],[5,5]],bed:[[1,1],[1,5]],lad:[7,1,3]} };
const SVBP_KEYS=['p','m','g'];
SVIT.manual_base={n:'Manual de sobrevivência',cat:'util',kg:0.4,st:1,use:{t:0.2,v:'Ler'},d:'Livro de capa azul com plantas de abrigos: pequeno, médio e grande. Usar abre as plantas; a planta aparece em azul no chão e vai se construindo conforme você deposita material na prancheta. Achado brilhando numa gôndola de mercado.'};

/* ---------------- planta: peças no espaço do molde ---------------- */
function svBpTplList(k){ const T=SVBP_T[k], L=[], W=T.W, D=T.D, at=(x,z)=>L.find(q=>q.x===x&&q.z===z&&q.o===1);
  for(let z=1;z<D-1;z++) for(let x=1;x<W-1;x++) L.push({t:'floor',x,z,ax:1,o:0});
  for(let x=0;x<W;x++) for(const z of [0,D-1]) L.push({t:'wall',x,z,ax:1,o:1}); for(let z=1;z<D-1;z++) for(const x of [0,W-1]) L.push({t:'wall',x,z,ax:2,o:1});
  for(const [x,z] of T.door){ const q=at(x,z); if(q) q.t='door'; } for(const [x,z] of T.win){ const q=at(x,z); if(q) q.t='win'; }
  for(const [x,z] of T.pil) L.push({t:'pillar',x,z,ax:1,o:2});
  const rf=[]; for(let z=0;z<D;z++) for(let x=0;x<W;x++) rf.push({t:'roof',x,z,ax:1,o:3,d:Math.min(x,z,W-1-x,D-1-z)}); rf.sort((a,b)=>a.d-b.d); L.push(...rf);
  for(const [x,z] of T.box) L.push({t:'box',x,z,ax:1,o:4}); for(const [x,z] of T.bed) L.push({t:'bed',x,z,ax:1,o:4});
  if(T.lad) L.push({t:'ladder',x:T.lad[0],z:T.lad[1],ax:T.lad[2],o:5});
  return L; }
function svBpRotP(x,z,r,W,D){ return r===1?[D-1-z,x]:r===2?[W-1-x,D-1-z]:r===3?[z,W-1-x]:[x,z]; }
function svBpRotD(dx,dz,r){ return r===1?[-dz,dx]:r===2?[-dx,-dz]:r===3?[dz,-dx]:[dx,dz]; }
function svBpDim(k,r){ const T=SVBP_T[k]; return r&1?[T.D,T.W]:[T.W,T.D]; }
function svBpCost(t){ const D=SVPC[t]; if(!D) return []; return D.cost[0].map(([id,q])=>[id,Math.max(1,Math.round(q*SVBP_K))]); }
/* peças da planta já giradas, em células relativas (0..W'-1) */
function svBpRel(k,r){ const key=k+r; const c=SVBP.cache.get(key); if(c&&c.list) return c.list; const T=SVBP_T[k];
  const list=svBpTplList(k).map(q=>{ const [x,z]=svBpRotP(q.x,q.z,r,T.W,T.D); let ax=q.ax;
    if(q.t==='ladder'){ const d=SVBB_LD[q.ax], [dx,dz]=svBpRotD(d[0],d[1],r); ax=dx>0?1:dz>0?2:dx<0?3:4; } else if(r&1) ax=q.ax===1?2:1;
    return {t:q.t,x,z,ax,o:q.o,cost:svBpCost(q.t)}; });
  SVBP.cache.set(key,Object.assign(c||{},{list})); return list; }
function svBpDoor(k,r){ const T=SVBP_T[k], d=T.door[0], [x,z]=svBpRotP(d[0],d[1],r,T.W,T.D), [fx,fz]=svBpRotD(0,1,r), [sx,sz]=svBpRotD(1,0,r); return {x,z,fx,fz,sx,sz}; }
function svBpKey(id){ return Array.isArray(id)?id.join('|'):id; }
function svBpIds(key){ return key.includes('|')?key.split('|'):key; }
function svBpTotal(list,done){ const m=new Map(); list.forEach((q,i)=>{ if(done&&done[i]) return; for(const [id,n] of q.cost){ const k=svBpKey(id); m.set(k,(m.get(k)||0)+n); } }); return m; }
function svBpItN(key){ const ids=svBpIds(key); return Array.isArray(ids)?ids.map(k=>(SVIT[k]||{n:k}).n.toLowerCase()).join(' ou '):(SVIT[ids]||{n:ids}).n.toLowerCase(); }

/* ---------------- holograma ---------------- */
function svBpMat(){ if(SVBP.mat) return SVBP.mat;
  SVBP.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,
    uniforms:{uT:{value:0},uC:{value:new THREE.Color(0x2a8cff)},uA:{value:0.12}},
    vertexShader:'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform float uT; uniform vec3 uC; uniform float uA; varying vec3 vW; void main(){ float l=0.62+0.38*sin(vW.y*9.0-uT*4.0); float sw=pow(max(0.0,1.0-abs(vW.y-mod(uT*1.4,5.2)+0.6)*2.2),3.0); gl_FragColor=vec4(mix(uC,vec3(0.85,0.95,1.0),sw*0.6),uA*l+sw*0.12); }'});
  SVBP.lmat=new THREE.LineBasicMaterial({color:0x6ec4ff,transparent:true,opacity:0.6,depthWrite:false});
  SVBP.matR=SVBP.mat.clone(); SVBP.matR.uniforms.uC.value=new THREE.Color(0xff4a3a); SVBP.lmatR=SVBP.lmat.clone(); SVBP.lmatR.color.setHex(0xff8a7a); return SVBP.mat; }
/* geometria de uma peça no mundo relativo (posições soltas + arestas) */
function svBpPieceGeo(q){ let m; const f={t:q.t,tier:0,gx:q.x,gz:q.z,ax:q.ax,open:false,bpHolo:1,hp:1,max:1};
  try{ if(q.t==='floor'||q.t==='roof'){ const h=q.t==='roof'?0.14:0.06; m=new THREE.Mesh(new THREE.BoxGeometry(S-0.04,h,S-0.04),SVBP_DUMMY); m.position.set((q.x+0.5)*S,q.t==='roof'?WH+h/2:h/2,(q.z+0.5)*S); }   /* teto e piso: laje simples (as tábuas viravam um monte de linhas) */
    else m=svPieceMesh(f); }catch(e){ return {p:new Float32Array(0),e:new Float32Array(0)}; }
  m.updateMatrixWorld(true); const P=[], E=[];
  m.traverse(o=>{ if(!o.isMesh||!o.geometry) return; let g=o.geometry.clone().applyMatrix4(o.matrixWorld); if(g.index){ const g2=g.toNonIndexed(); g.dispose(); g=g2; }
    P.push(g.attributes.position.array); const eg=new THREE.EdgesGeometry(g,28); E.push(eg.attributes.position.array); eg.dispose(); g.dispose(); });
  m.traverse(o=>{ if(o.geometry&&o.geometry!==undefined) try{ o.geometry.dispose(); }catch(e){} if(q.t!=='floor'&&o.material&&o.material.userData&&o.material.userData.svOwn) try{ o.material.dispose(); }catch(e){} });
  const cat=a=>{ let n=0; for(const x of a) n+=x.length; const r=new Float32Array(n); let i=0; for(const x of a){ r.set(x,i); i+=x.length; } return r; }; return {p:cat(P),e:cat(E)}; }
function svBpGeos(k,r){ const c=SVBP.cache.get(k+r)||{}; if(!c.list) svBpRel(k,r); const C=SVBP.cache.get(k+r); if(!C.geo) C.geo=C.list.map(svBpPieceGeo); return C.geo; }
function svBpMerge(geos,skip){ let n=0, ne=0; geos.forEach((g,i)=>{ if(skip&&skip[i]) return; n+=g.p.length; ne+=g.e.length; }); const P=new Float32Array(n), E=new Float32Array(ne); let a=0, b=0;
  geos.forEach((g,i)=>{ if(skip&&skip[i]) return; P.set(g.p,a); a+=g.p.length; E.set(g.e,b); b+=g.e.length; });
  const gp=new THREE.BufferGeometry(); gp.setAttribute('position',new THREE.BufferAttribute(P,3)); gp.computeBoundingSphere(); const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(E,3)); ge.computeBoundingSphere(); return [gp,ge]; }
function svBpHolo(G,k,r,done,red){ svBpMat(); while(G.children.length){ const o=G.children.pop(); o.geometry.dispose(); }
  const [gp,ge]=svBpMerge(svBpGeos(k,r),done); const m=new THREE.Mesh(gp,red?SVBP.matR:SVBP.mat), l=new THREE.LineSegments(ge,red?SVBP.lmatR:SVBP.lmat);
  m.renderOrder=6; l.renderOrder=7; m.frustumCulled=l.frustumCulled=false; G.add(m,l); }

/* ---------------- livro na gôndola ---------------- */
function svBpCoverTex(){ if(SVBP.cov) return SVBP.cov; const cv=document.createElement('canvas'); cv.width=128; cv.height=180; const c=cv.getContext('2d');
  const g=c.createLinearGradient(0,0,128,180); g.addColorStop(0,'#1d4a8c'); g.addColorStop(1,'#0e2850'); c.fillStyle=g; c.fillRect(0,0,128,180);
  c.strokeStyle='#d8b45a'; c.lineWidth=3; c.strokeRect(8,8,112,164); c.lineWidth=1; c.strokeRect(13,13,102,154);
  c.fillStyle='#e8c86a'; c.font='bold 15px Georgia,serif'; c.textAlign='center'; c.fillText('MANUAL',64,48); c.font='bold 11px Georgia,serif'; c.fillText('DE',64,64); c.fillText('SOBREVIVÊNCIA',64,80);
  c.strokeStyle='#8fd6ff'; c.lineWidth=2; c.beginPath(); c.moveTo(40,140); c.lineTo(64,104); c.lineTo(88,140); c.closePath(); c.stroke(); c.strokeRect(52,124,24,16);
  const t=new THREE.CanvasTexture(cv); t.anisotropy=4; return SVBP.cov=t; }
function svBpGlowTex(){ if(SVBP.glw) return SVBP.glw; const cv=document.createElement('canvas'); cv.width=cv.height=64; const c=cv.getContext('2d'), g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(200,235,255,1)'); g.addColorStop(0.25,'rgba(120,200,255,0.55)'); g.addColorStop(1,'rgba(60,140,255,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); return SVBP.glw=new THREE.CanvasTexture(cv); }
function svBpBookMesh(){ const g=new THREE.Group(), side=new THREE.MeshBasicMaterial({color:0xe8e2cc}), cov=new THREE.MeshBasicMaterial({map:svBpCoverTex()}), back=new THREE.MeshBasicMaterial({color:0x163a6c});
  const m=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.24,0.035),[side,back,side,side,cov,back]); m.position.y=0.12; g.add(m);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:svBpGlowTex(),color:0x8fd0ff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); sp.position.set(0,0.13,0.04); sp.scale.set(0.9,0.9,1); g.add(sp); g.userData.sp=sp;
  const n=14, pa=new Float32Array(n*3); for(let i=0;i<n;i++){ pa[i*3]=(Math.random()-0.5)*0.4; pa[i*3+1]=Math.random()*0.6; pa[i*3+2]=(Math.random()-0.5)*0.3+0.05; }
  const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.BufferAttribute(pa,3)); const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xb8e6ff,size:0.025,transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending})); g.add(pts); g.userData.pts=pts;
  return g; }
function svBpBooksClear(){ for(const B of SVBP.books||[]){ if(B.g){ MAPG.surv.remove(B.g); } const i=interacts.indexOf(B.it); if(i>=0) interacts.splice(i,1); } SVBP.books=null; }
function svBpBooksMake(){ SVBP.books=[]; if(!SV.bld||typeof SVLC==='undefined') return; const gond=new Map();
  for(const L of SVLC.byChunk.values()) for(const it of L){ if(it.k!=='gondola') continue; const u=Math.floor(it.x/S)-SV.OX, v=Math.floor(it.z/S); if(u<0||v<0||u>=SV.CW||v>=SV.CH) continue; const bi=SV.BI[v*SV.CW+u], b=bi>=0?SV.bld[bi]:null; if(!b||b.type!=='mercado') continue; if(!gond.has(b.n)) gond.set(b.n,[]); gond.get(b.n).push(it); }
  for(const [n,L] of gond){ if(SVBP.got.has(n)) continue; L.sort((a,b)=>a.x-b.x||a.z-b.z); const R=svRng((((SV.run||1)*2654435761)^(n*40503)^0x51ab)>>>0), it=L[Math.floor(R()*L.length)];
    const sd=R()<0.5?-1:1, lx=(R()-0.5)*(it.L-0.8), y=[0.545,0.995,1.445][Math.floor(R()*3)], lz=sd*0.43, c=Math.cos(it.ry||0), s=Math.sin(it.ry||0);
    const B={n,x:it.x+lx*c+lz*s,z:it.z-lx*s+lz*c,y,ry:(it.ry||0)+(sd>0?0:Math.PI)}; B.g=svBpBookMesh(); B.g.position.set(B.x,B.y,B.z); B.g.rotation.y=B.ry; B.g.children[0].rotation.x=-0.1; B.g.visible=false; MAPG.surv.add(B.g);
    B.it={x:B.x,z:B.z,r:1.7,enabled:()=>CUR==='surv'&&!SVBP.got.has(n)&&!SVBM.on,text:()=>`${PRESS} para pegar o Manual de sobrevivência`,use:()=>svBpBookTake(B)}; interacts.push(B.it); SVBP.books.push(B); } }
function svBpBookTake(B){ if(svBagAdd({id:'manual_base',q:1})<1){ toast('Mochila cheia.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  SVBP.got.add(B.n); MAPG.surv.remove(B.g); const i=interacts.indexOf(B.it); if(i>=0) interacts.splice(i,1); SVBP.books.splice(SVBP.books.indexOf(B),1);
  try{ Snd.puGet(); }catch(e){} try{ banner('Manual de sobrevivência','Plantas de abrigo pequeno, médio e grande · use pela mochila ou pela roda'); }catch(e){} try{ svSkXp&&svSkXp(30,'manual'); }catch(e){} }

/* ---------------- menu das plantas ---------------- */
v9Css(`#svbp{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(8,24,48,.72),rgba(2,6,12,.88));font-family:Rajdhani,"Special Elite",sans-serif;color:#d8ecff}
#svbp.on{display:flex}#svbp .bpw{display:flex;flex-direction:column;align-items:center;gap:18px}#svbp h2{margin:0;font-size:30px;letter-spacing:.14em;color:#9fd8ff;text-shadow:0 0 18px rgba(80,170,255,.6)}
#svbp .bps{display:flex;gap:18px}#svbp .bpc{width:270px;padding:16px 16px 14px;border:1px solid rgba(120,200,255,.25);background:linear-gradient(180deg,rgba(20,60,110,.55),rgba(8,24,48,.7));transition:transform .15s,border-color .15s,box-shadow .15s}
#svbp .bpc.on{transform:translateY(-6px);border-color:#8fd6ff;box-shadow:0 0 28px rgba(80,170,255,.35)}#svbp .bpc b{font-size:22px;letter-spacing:.08em}#svbp .bpc i{display:block;font-style:normal;color:#7ab0d8;font-size:13px;margin:2px 0 8px}
#svbp .bpc svg{width:100%;height:120px;margin:4px 0 8px}#svbp .bpc .pt{font-size:13px;color:#a8c8e0;line-height:1.35}#svbp .bpc .mt{margin-top:8px;font-size:14px;line-height:1.45}#svbp .bpc .mt span{display:inline-block;margin-right:8px}
#svbp .bpk{font-size:13px;color:#7aa0c0;letter-spacing:.06em}#svbp-h{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:14;padding:6px 14px;background:rgba(6,20,40,.78);border:1px solid rgba(120,200,255,.35);color:#cfe8ff;font:600 14px Rajdhani,sans-serif;letter-spacing:.04em;display:none;pointer-events:none}`);
function svBpSvg(k){ const T=SVBP_T[k], sc=Math.min(240/((T.W+1)*20),110/((T.D+0.4)*20)), L=svBpRel(k,0); let s=`<svg viewBox="0 0 ${(T.W+1)*20} ${T.D*20+8}" preserveAspectRatio="xMidYMid meet">`; void sc;
  for(let z=0;z<=T.D;z++) s+=`<line x1="0" y1="${z*20}" x2="${T.W*20}" y2="${z*20}" stroke="rgba(120,200,255,.12)"/>`; for(let x=0;x<=T.W;x++) s+=`<line x1="${x*20}" y1="0" x2="${x*20}" y2="${T.D*20}" stroke="rgba(120,200,255,.12)"/>`;
  for(const q of L){ const cx=q.x*20+10, cz=q.z*20+10; if(q.t==='floor') s+=`<rect x="${cx-9}" y="${cz-9}" width="18" height="18" fill="rgba(80,160,255,.14)"/>`;
    else if(q.t==='wall'||q.t==='win'||q.t==='door'){ const h=q.ax===1, c=q.t==='door'?'#e8c86a':q.t==='win'?'#a8e8ff':'#8fd6ff', w=q.t==='win'?2:4; s+=h?`<line x1="${cx-10}" y1="${cz}" x2="${cx+10}" y2="${cz}" stroke="${c}" stroke-width="${w}" ${q.t==='door'?'stroke-dasharray="4 3"':''}/>`:`<line x1="${cx}" y1="${cz-10}" x2="${cx}" y2="${cz+10}" stroke="${c}" stroke-width="${w}" ${q.t==='door'?'stroke-dasharray="4 3"':''}/>`; }
    else if(q.t==='pillar') s+=`<rect x="${cx-3}" y="${cz-3}" width="6" height="6" fill="#8fd6ff"/>`; else if(q.t==='box') s+=`<rect x="${cx-6}" y="${cz-4}" width="12" height="8" fill="none" stroke="#c8a060"/>`;
    else if(q.t==='bed') s+=`<rect x="${cx-9}" y="${cz-4}" width="18" height="8" fill="none" stroke="#a0d0a0"/>`; else if(q.t==='ladder') s+=`<path d="M${cx+4} ${cz-6}L${cx-8} ${cz-2}M${cx+4} ${cz+6}L${cx-8} ${cz+2}" stroke="#c8a060"/>`; }
  return s+'</svg>'; }
function svBpMenuDraw(){ const el=SVBP.el; if(!el) return; const card=k=>{ const T=SVBP_T[k], L=svBpRel(k,0), cnt={}; for(const q of L) cnt[q.t]=(cnt[q.t]||0)+1; const tot=svBpTotal(L);
    const nm={wall:'paredes',door:'porta',win:'janelas',floor:'pisos',roof:'tetos',pillar:'pilar',box:'caixa',bed:'cama',ladder:'escada'};
    return `<div class="bpc${SVBP_KEYS[SVBP.sel]===k?' on':''}" data-k="${k}"><b>${SVBP_KEYS.indexOf(k)+1} · ${T.n.toUpperCase()}</b><i>${T.sub} · ${T.W*S}×${T.D*S} m</i>${svBpSvg(k)}
      <div class="pt">${Object.entries(cnt).map(([t,n])=>n+' '+(nm[t]||t)).join(' · ')}</div><div class="mt">${[...tot].map(([key,n])=>{ const h=svHave(svBpIds(key)); return `<span style="color:${h>=n?'#bde8c0':'#ffb08a'}">${n} ${svBpItN(key)}${h?` <small>(tem ${h})</small>`:''}</span>`; }).join('')}</div></div>`; };
  el.innerHTML=`<div class="bpw"><h2>MANUAL DE SOBREVIVÊNCIA · PLANTAS</h2><div class="bps">${SVBP_KEYS.map(card).join('')}</div><div class="bpk">1 · 2 · 3 ou roda: escolher · clique ou E: marcar no chão · Esc: fechar · o material não precisa estar todo na mochila: vai depositando</div></div>`;
  for(const c of el.querySelectorAll('.bpc')) c.onclick=()=>{ SVBP.sel=SVBP_KEYS.indexOf(c.dataset.k); svBpMenuPick(); }; }
function svBpMenuOpen(){ if(!SVBP.el){ SVBP.el=v9El('div',''); SVBP.el.id='svbp'; document.body.appendChild(SVBP.el); } if(SVBM.on) svBuildToggle(false); SVBP.menu=true; SVBP.el.classList.add('on'); svBpMenuDraw(); try{ Snd.ui('tab'); }catch(e){} }
function svBpMenuClose(){ SVBP.menu=false; if(SVBP.el) SVBP.el.classList.remove('on'); }
function svBpMenuPick(){ const k=SVBP_KEYS[SVBP.sel]; svBpMenuClose(); svBpPlaceStart(k); }
{ const us=svUseStart; svUseStart=function(it){ if(it&&it.id==='manual_base'){ try{ svInvClose(); }catch(e){} if(SVBB&&(SVBB.up||SVBB.cl)){ toast('Desça do teto primeiro.',{bad:true}); return; } svBpMenuOpen(); return; } return us.apply(this,arguments); }; }
{ const ic=svIcon; svIcon=function(it){ const id=it&&(Array.isArray(it.id)?it.id[0]:it.id); if(id==='manual_base')
    return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="21" fill="rgba(90,180,255,.18)"/><path d="M12 9h22a2 2 0 012 2v28H14a2 2 0 01-2-2z" fill="#1d4a8c" stroke="#0a1a30" stroke-width="2"/><path d="M14 39a2 2 0 010-4h22" fill="none" stroke="#e8e2cc" stroke-width="2.5"/><rect x="15" y="12" width="18" height="20" fill="none" stroke="#d8b45a" stroke-width="1.4"/><path d="M19 28l5-8 5 8zM21 24h6" fill="none" stroke="#8fd6ff" stroke-width="1.6"/></svg>`;
    return ic.apply(this,arguments); }; }

/* ---------------- marcar no chão ---------------- */
function svBpAim(){ const o=camera.position, d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion); let x, z;
  if(d.y<-0.05){ const t=(o.y-0.02)/(-d.y); if(t<18){ x=o.x+d.x*t; z=o.z+d.z*t; } }
  if(x==null){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); x=P.pos.x+fx*10; z=P.pos.z+fz*10; } return {x:Math.floor(x/S),z:Math.floor(z/S)}; }
function svBpCellWhy(x,z,mine){ if(!inB(x,z)) return 'fora do mapa'; const u=x-SV.OX; if(u<0||z<0||u>=SV.CW||z>=SV.CH) return 'fora da cidade'; const k=z*SV.CW+u;
  if(SV.GK[k]===SVG.water) return 'tem água'; if(SV.SK[k]!==SVS.none) return SV.SK[k]===SVS.tree?'tem árvore':'tem coisa no caminho'; if(SV.BI[k]>=0) return 'em cima de um prédio';
  if(grid[z][x]!=='.') return 'tem coisa no caminho'; if(SVBM.byCell.has(svCellKey(x,z))||SVRF.by.has(svCellKey(x,z))) return 'já tem construção';
  for(const B of SVBP.list) if(B!==mine&&B.cells.has(svCellKey(x,z))) return 'em cima de outra planta'; return ''; }
function svBpWhy(k,r,ox,oz){ for(const q of svBpRel(k,r)){ const w=svBpCellWhy(ox+q.x,oz+q.z); if(w) return w; } const [W,D]=svBpDim(k,r); for(let z=0;z<D;z++) for(let x=0;x<W;x++){ const w=svBpCellWhy(ox+x,oz+z); if(w) return w; } return ''; }
function svBpPlaceStart(k){ if(!SVBP.pl){ const G=new THREE.Group(); MAPG.surv.add(G); SVBP.pl={G}; } Object.assign(SVBP.pl,{k,r:SVBP.pl.r||0,key:'',ok:false,t0:G.t}); SVBP.pl.G.visible=true; svBpHint(''); }
function svBpPlaceEnd(){ if(SVBP.pl){ SVBP.pl.G.visible=false; SVBP.pl.k=null; } svBpHint(null); }
function svBpHint(t){ if(!SVBP.hint){ SVBP.hint=v9El('div',''); SVBP.hint.id='svbp-h'; document.body.appendChild(SVBP.hint); } if(t==null){ SVBP.hint.style.display='none'; return; } SVBP.hint.style.display='block'; if(t) SVBP.hint.innerHTML=t; }
function svBpPlaceFrame(){ const L=SVBP.pl; if(!L||!L.k) return; if(G.state!=='playing'||CUR!=='surv'){ return; } const [W,D]=svBpDim(L.k,L.r), c=svBpAim(), ox=c.x-Math.floor(W/2), oz=c.z-Math.floor(D/2);
  const why=svBpWhy(L.k,L.r,ox,oz), key=L.k+L.r+(why?'x':'o'); if(key!==L.key){ L.key=key; svBpHolo(L.G,L.k,L.r,null,!!why); }
  L.G.position.set(ox*S,0.02,oz*S); L.ox=ox; L.oz=oz; L.ok=!why; const T=SVBP_T[L.k];
  svBpHint(`<b style="color:#9fd8ff">PLANTA ${T.n.toUpperCase()}</b> · R girar · clique colocar · Esc ou botão direito cancela`+(why?` · <span style="color:#ff9a8a">${why}</span>`:''));
  if(IN.edges.has('fire')&&G.t-L.t0>0.3){ IN.edges.delete('fire'); if(L.ok){ svBpCreate({id:(Math.random()*1e9)|0,k:L.k,r:L.r,ox,oz,done:null,st:null},true); svBpPlaceEnd(); toast('Planta marcada: deposite material na prancheta (E).'); try{ Snd.repair?Snd.repair(0,P.pos.x,P.pos.z):Snd.place(); }catch(e){} }
    else try{ Snd.ui('deny'); }catch(e){} } }
addEventListener('keydown',e=>{ if(CUR!=='surv'||G.state!=='playing') return; if(!SVBP.menu&&!(SVBP.pl&&SVBP.pl.k)) return; if((typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)) return;
  const esc=e.code==='Escape';
  if(esc){ try{ SVLK.escT=performance.now(); SVLK.held=true; requestLock(); }catch(_){} }
  if(SVBP.menu){ const m=/^Digit([1-3])$/.exec(e.code); if(m){ SVBP.sel=+m[1]-1; svBpMenuDraw(); try{ Snd.ui('tick'); }catch(_){} }
    else if(e.code==='KeyE'||e.code==='Enter'||e.code==='Space') svBpMenuPick(); else if(esc||e.code==='Tab'||e.code==='KeyI') svBpMenuClose(); else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){ SVBP.sel=(SVBP.sel+(e.code==='ArrowRight'?1:2))%3; svBpMenuDraw(); } else return;
    e.preventDefault(); e.stopImmediatePropagation(); return; }
  if(e.code==='KeyR'&&!e.repeat){ SVBP.pl.r=(SVBP.pl.r+1)%4; try{ Snd.ui('tick'); }catch(_){} } else if(esc||e.code==='KeyB'){ svBpPlaceEnd(); } else return; e.preventDefault(); e.stopImmediatePropagation(); },true);
addEventListener('wheel',e=>{ if(CUR!=='surv'||!SVBP.menu) return; e.preventDefault(); e.stopImmediatePropagation(); SVBP.sel=(SVBP.sel+(e.deltaY>0?1:2))%3; svBpMenuDraw(); try{ Snd.ui('tick'); }catch(_){} },{capture:true,passive:false});
addEventListener('mousedown',e=>{ if(CUR!=='surv') return; if(SVBP.menu&&e.button===0&&document.pointerLockElement){ e.preventDefault(); e.stopImmediatePropagation(); svBpMenuPick(); return; } if(e.button===2&&SVBP.pl&&SVBP.pl.k){ e.preventDefault(); e.stopImmediatePropagation(); svBpPlaceEnd(); } },true);
{ const f0=fire; fire=function(){ if(CUR==='surv'&&(SVBP.menu||(SVBP.pl&&SVBP.pl.k))) return; return f0.apply(this,arguments); }; }
{ const a0=svAttack; svAttack=function(){ if(SVBP.menu||(SVBP.pl&&SVBP.pl.k)) return; return a0.apply(this,arguments); }; }
{ const bt=svBuildToggle; svBuildToggle=function(on){ if((on==null?!SVBM.on:on)&&SVBP.pl&&SVBP.pl.k) svBpPlaceEnd(); return bt.apply(this,arguments); }; }

/* ---------------- planta no chão ---------------- */
function svBpBoardTex(B){ const cv=B.cv||(B.cv=document.createElement('canvas')); cv.width=512; cv.height=360; const c=cv.getContext('2d'), T=SVBP_T[B.k];
  c.fillStyle='#14427a'; c.fillRect(0,0,512,360); c.strokeStyle='rgba(160,215,255,.14)'; for(let x=0;x<512;x+=16){ c.beginPath(); c.moveTo(x,0); c.lineTo(x,360); c.stroke(); } for(let y=0;y<360;y+=16){ c.beginPath(); c.moveTo(0,y); c.lineTo(512,y); c.stroke(); }
  c.fillStyle='#e8f4ff'; c.font='bold 30px Rajdhani,Arial'; c.fillText('PLANTA '+T.n.toUpperCase(),22,44); c.font='18px Rajdhani,Arial'; c.fillStyle='#9fd0f8'; c.fillText(T.sub+' · '+T.W*S+'×'+T.D*S+' m',22,68);
  const L=B.list, cs=Math.min(250/(T.W+1),220/(T.D+0.5)), ox=270, oy=110-cs*0.0, [W,D]=svBpDim(B.k,0); void W; void D;
  const L0=svBpRel(B.k,0); L0.forEach((q,i)=>{ const dn=B.done[i]; const x=ox+q.x*cs, y=oy+q.z*cs; c.globalAlpha=dn?1:0.45;
    if(q.t==='floor'){ c.fillStyle=dn?'rgba(200,230,255,.35)':'rgba(120,190,255,.12)'; c.fillRect(x+2,y+2,cs-4,cs-4); }
    else if(q.t==='roof'){ if(dn){ c.fillStyle='rgba(230,240,255,.12)'; c.fillRect(x,y,cs,cs); } }
    else if(q.t==='wall'||q.t==='win'||q.t==='door'){ c.strokeStyle=q.t==='door'?'#ffd77a':'#e8f4ff'; c.lineWidth=q.t==='win'?3:6; c.beginPath(); if(q.ax===1){ c.moveTo(x,y+cs/2); c.lineTo(x+cs,y+cs/2); } else { c.moveTo(x+cs/2,y); c.lineTo(x+cs/2,y+cs); } c.stroke(); }
    else { c.fillStyle='#cfe8ff'; c.fillRect(x+cs*0.3,y+cs*0.3,cs*0.4,cs*0.4); } }); c.globalAlpha=1;
  const n=B.done.filter(Boolean).length, pct=Math.round(n/B.done.length*100); c.fillStyle='rgba(0,0,0,.25)'; c.fillRect(22,96,220,16); c.fillStyle='#8fd6ff'; c.fillRect(22,96,220*pct/100,16); c.fillStyle='#e8f4ff'; c.font='bold 22px Rajdhani,Arial'; c.fillText(pct+'%  ·  '+n+'/'+B.done.length+' peças',22,140);
  c.font='17px Rajdhani,Arial'; c.fillStyle='#bfe0ff'; c.fillText('FALTA DEPOSITAR',22,176); let y=198; for(const [key,q] of svBpNeed(B)){ if(q<=0) continue; c.fillText(q+' '+svBpItN(key),26,y); y+=21; if(y>340) break; }
  if(y===198){ c.fillStyle='#bde8c0'; c.fillText(pct>=100?'PRONTA':'material completo',26,y); }
  if(!B.tex){ B.tex=new THREE.CanvasTexture(cv); B.tex.anisotropy=4; } else B.tex.needsUpdate=true; return B.tex; }
function svBpBoardMesh(B){ const g=new THREE.Group(), M=svMats(), wood=svPcTint(M.woodT,0x7a5a3a);
  for(const [x,z,rx] of [[-0.3,0.12,-0.12],[0.3,0.12,-0.12],[0,-0.22,0.25]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.04,1.5,0.04),wood); l.position.set(x,0.72,z); l.rotation.x=rx; l.castShadow=true; g.add(l); }
  const bd=new THREE.Mesh(new THREE.BoxGeometry(0.86,0.62,0.03),[wood,wood,wood,wood,new THREE.MeshBasicMaterial({map:svBpBoardTex(B)}),wood]); bd.position.set(0,1.18,0.12); bd.rotation.x=-0.12; g.add(bd);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:svBpGlowTex(),color:0x5ab4ff,transparent:true,opacity:0.5,depthWrite:false,blending:THREE.AdditiveBlending})); sp.position.set(0,1.2,0.2); sp.scale.set(1.6,1.2,1); g.add(sp);
  return g; }
function svBpNeed(B){ const m=svBpTotal(B.list,B.done); for(const [k,q] of m) m.set(k,Math.max(0,q-(B.st.get(k)||0))); return m; }
function svBpCreate(o,net){ if(SVBP.list.some(B=>B.id===o.id)) return null; const list=svBpRel(o.k,o.r).map(q=>Object.assign({},q,{gx:o.ox+q.x,gz:o.oz+q.z}));
  const B={id:o.id,k:o.k,r:o.r,ox:o.ox,oz:o.oz,list,done:o.done?list.map((_,i)=>o.done[i]==='1'):list.map(()=>false),st:new Map(o.st||[]),tk:0.5,holdT:0,cells:new Set()};
  for(const q of list) B.cells.add(svCellKey(q.gx,q.gz)); const [W,D]=svBpDim(o.k,o.r); for(let z=0;z<D;z++) for(let x=0;x<W;x++) B.cells.add(svCellKey(o.ox+x,o.oz+z));
  B.G=new THREE.Group(); B.G.position.set(o.ox*S,0.02,o.oz*S); MAPG.surv.add(B.G); svBpHolo(B.G,B.k,B.r,B.done,false);
  const dr=svBpDoor(o.k,o.r), bx=(o.ox+dr.x+dr.fx+0.5)*S+dr.sx*0.8, bz=(o.oz+dr.z+dr.fz+0.5)*S+dr.sz*0.8; B.bx=bx; B.bz=bz;
  B.board=svBpBoardMesh(B); B.board.position.set(bx,0,bz); B.board.rotation.y=Math.atan2(dr.fx,dr.fz); MAPG.surv.add(B.board);
  B.box={x0:bx-0.3,x1:bx+0.3,z0:bz-0.3,z1:bz+0.3,on:true,svBp:1}; propBoxes.push(B.box);
  B.it={x:bx,z:bz,r:1.9,enabled:()=>CUR==='surv'&&SVBP.list.includes(B)&&!SVBM.on,text:()=>svBpText(B),use:()=>svBpDeposit(B)}; interacts.push(B.it);
  SVBP.list.push(B); if(net&&typeof svCoSend==='function') try{ svCoSend('svbz',svBpSnap(B)); }catch(e){} return B; }
function svBpText(B){ if(B.holdT>0.15) return `Desmontando a planta... ${Math.min(99,Math.round(B.holdT/1.6*100))}%`; const n=B.done.filter(Boolean).length, pct=Math.round(n/B.done.length*100);
  const need=[...svBpNeed(B)].filter(([,q])=>q>0); if(!need.length) return pct>=100?'Planta pronta · segure E para tirar a prancheta':`Planta ${pct}% · material completo, construindo · segure E para desmontar`;
  const has=need.some(([k])=>svHave(svBpIds(k))>0);
  return `${PRESS} ${has?'depositar material':'(nada na mochila serve)'} · ${pct}% · falta `+need.slice(0,4).map(([k,q])=>q+' '+svBpItN(k)).join(', ')+(need.length>4?'…':'')+' · segure E desmonta'; }
function svBpSnap(B){ const out=[B.id,B.k,B.r,B.ox,B.oz,B.done.map(d=>d?'1':'0').join('')]; for(const [k,q] of B.st) if(q>0) out.push(k,q); return out; }
function svBpFromSnap(a){ const st=[]; for(let i=6;i+1<a.length;i+=2) st.push([String(a[i]),a[i+1]|0]); return {id:a[0]|0,k:String(a[1]),r:a[2]|0,ox:a[3]|0,oz:a[4]|0,done:String(a[5]||''),st}; }
function svBpRemove(B,refund){ const i=SVBP.list.indexOf(B); if(i<0) return; SVBP.list.splice(i,1); MAPG.surv.remove(B.G); for(const o of B.G.children) o.geometry.dispose(); MAPG.surv.remove(B.board);
  B.box.on=false; const k=propBoxes.indexOf(B.box); if(k>=0) propBoxes.splice(k,1); const j=interacts.indexOf(B.it); if(j>=0) interacts.splice(j,1); try{ if(B.tex) B.tex.dispose(); }catch(e){}
  if(refund){ let n=0; try{ const pl=svPileAt(B.bx,B.bz,'chao'); for(const [key,q] of B.st){ if(q<=0) continue; const ids=svBpIds(key); svStackIn(pl.items,{id:Array.isArray(ids)?ids[0]:ids,q}); n+=q; } }catch(e){} if(n) toast('Planta desmontada: o material ficou num monte na prancheta.'); } }
function svBpDeposit(B){ const need=svBpNeed(B), d=[]; for(const [key,q] of need){ if(q<=0) continue; const ids=svBpIds(key), h=svHave(ids), n=Math.min(h,q); if(n<=0) continue; svTakeMat(ids,n); B.st.set(key,(B.st.get(key)||0)+n); d.push(key,n); }
  if(!d.length){ toast('Nada na mochila serve para a planta agora.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  const txt=[]; for(let i=0;i<d.length;i+=2) txt.push(d[i+1]+' '+svBpItN(d[i])); toast('Depositou: '+txt.join(', ')); try{ Snd.sample('wood_break',{vol:0.25,rate:1.6})||Snd.place(); }catch(e){}
  svBpBoardTex(B); B.tk=Math.min(B.tk,0.2); if(typeof svCoSend==='function') try{ svCoSend('svbd',[B.id].concat(d)); }catch(e){} }

/* ---------------- a obra anda ---------------- */
function svBpAuth(){ return !(typeof NET!=='undefined'&&NET.mode==='client'&&typeof svCo==='function'&&svCo()); }
function svBpNear(B){ if(Math.hypot(P.pos.x-B.bx,P.pos.z-B.bz)<40) return true; try{ if(typeof NET!=='undefined'&&NET.mode) for(const rp of NET.players.values()) if(rp.x!=null&&Math.hypot(rp.x-B.bx,rp.z-B.bz)<40) return true; }catch(e){} return false; }
function svBpAfford(B,q){ for(const [id,n] of q.cost) if((B.st.get(svBpKey(id))||0)<n) return false; return true; }
/* 1 pronta agora · 0 esperar · -1 já existe (conta feita sem gastar) */
function svBpReady(q){ const ck=svCellKey(q.gx,q.gz);
  if(q.t==='floor') return SVBB.fl.has(ck)?-1:(svBbFlWhy(q.gx,q.gz)?-1:1);
  if(q.t==='roof'){ if(SVRF.by.has(ck)) return -1; return svRfSd(q.gx,q.gz)>=0?1:0; }
  const p=SVBM.byCell.get(ck); if(p) return -1; if(q.t==='ladder'&&!svBbLadRoof({gx:q.gx,gz:q.gz,ax:q.ax})) return 0; return svCanPlace(q.gx,q.gz)?1:0; }
function svBpTick(B,dt){ B.tk-=dt; if(B.tk>0) return; B.tk=0.55; if(!svBpNear(B)) return; let g0=9; B.done.forEach((d,i)=>{ if(!d&&B.list[i].o<g0) g0=B.list[i].o; }); if(g0===9) return;
  for(let i=0;i<B.list.length;i++){ if(B.done[i]) continue; const q=B.list[i]; if(q.o>g0) continue; const r=svBpReady(q); if(r===0) continue;
    if(r<0){ svBpDone(B,i,false); return; } if(!svBpAfford(B,q)) continue; for(const [id,n] of q.cost){ const k=svBpKey(id); B.st.set(k,(B.st.get(k)||0)-n); } svBpDone(B,i,true); return; } }
function svBpDone(B,i,build){ B.done[i]=true; const q=B.list[i];
  if(build){ try{ if(q.t==='floor') svBbFlPut(q.gx,q.gz,0); else if(q.t==='roof') svRfPlace(q.gx,q.gz,0); else svPlace(q.t,q.gx,q.gz,q.ax); }catch(e){ console.warn('[Bunker] planta: peça',e); } svBpFx(q); }
  svBpHolo(B.G,B.k,B.r,B.done,false); svBpBoardTex(B); if(typeof svCoSend==='function') try{ svCoSend('svbs',[B.id,i,build?1:0]); }catch(e){}
  if(B.done.every(Boolean)){ toast(`Planta ${SVBP_T[B.k].n.toLowerCase()} pronta!`); try{ Snd.puGet(); }catch(e){} try{ svSkXp&&svSkXp(60,'planta'); }catch(e){} } }
function svBpFx(q){ const x=(q.gx+0.5)*S, z=(q.gz+0.5)*S; let o=null;
  if(q.t==='floor') o=SVBB.fl.get(svCellKey(q.gx,q.gz)); else if(q.t==='roof') o=SVRF.by.get(svCellKey(q.gx,q.gz)); else o=SVBM.byCell.get(svCellKey(q.gx,q.gz));
  const m=o&&o.mesh; if(m) SVBP.anim.push({m,t:0,roof:q.t==='roof'});
  try{ wPuff(x,q.t==='roof'?WH:0.3,z,1,0x9aa4b0,0.35,1.4,0.3,0.4); }catch(e){} try{ Snd.repair?Snd.repair(0,x,z):Snd.place(); }catch(e){} }
function svBpAnimFrame(dt){ for(const A of SVBP.anim.slice()){ A.t+=dt; const k=Math.min(1,A.t/0.5), e=1-Math.pow(1-k,3), ov=Math.sin(k*Math.PI)*0.06;
    if(A.roof){ A.m.position.y=(1-e)*1.4; A.m.scale.set(1,1,1); } else A.m.scale.y=Math.max(0.02,e+ov);
    if(k>=1){ A.m.position.y=0; A.m.scale.set(1,1,1); SVBP.anim.splice(SVBP.anim.indexOf(A),1); } } }

v9On('frame',dt=>{ if(CUR!=='surv') return; dt=Math.min(dt||0.016,0.05); svBpMat().uniforms.uT.value+=dt; SVBP.matR.uniforms.uT.value+=dt;
  const pa=0.1+0.03*Math.sin(G.t*2.3); SVBP.mat.uniforms.uA.value=pa; SVBP.matR.uniforms.uA.value=pa+0.04; SVBP.lmat.opacity=0.5+0.15*Math.sin(G.t*2.3);
  if(SVBP.books===null&&typeof SVLC!=='undefined'&&SVLC.byChunk&&SVLC.byChunk.size&&SV.bld) try{ svBpBooksMake(); }catch(e){ console.warn('[Bunker] manual',e); SVBP.books=[]; }
  for(const B of SVBP.books||[]){ const d=Math.hypot(B.x-P.pos.x,B.z-P.pos.z), v=d<80; B.g.visible=v; if(!v) continue; const s=0.75+0.2*Math.sin(G.t*3+B.n);
    B.g.userData.sp.scale.set(s,s,1); const pp=B.g.userData.pts.geometry.attributes.position; for(let i=0;i<pp.count;i++){ let y=pp.getY(i)+dt*0.18; if(y>0.6) y=0; pp.setY(i,y); } pp.needsUpdate=true; }
  svBpPlaceFrame(); svBpAnimFrame(dt);
  if(G.state==='playing'&&svBpAuth()) for(const B of SVBP.list.slice()) svBpTick(B,dt);
  for(const B of SVBP.list){ if(curInteract===B.it&&IN.use){ B.holdT+=dt; if(B.holdT>=1.6){ B.holdT=0; svBpRemove(B,true); if(typeof svCoSend==='function') try{ svCoSend('svbx',[B.id]); }catch(e){} try{ Snd.sample('wood_break',{vol:0.6}); }catch(e){} } } else B.holdT=0; } });

/* ---------------- salvar, campanha nova, cooperativo ---------------- */
if(typeof svSaveData==='function'){ const sd=svSaveData; svSaveData=function(){ const d=sd.apply(this,arguments); try{ if(d){ d.bp=SVBP.list.map(svBpSnap); d.bpb=[...SVBP.got]; } }catch(e){} return d; }; }
if(typeof svLoadApply==='function'){ const la=svLoadApply; svLoadApply=function(d){ const r=la.apply(this,arguments); try{ for(const n of (d&&d.bpb)||[]) SVBP.got.add(n|0); svBpBooksClear();
      for(const a of (d&&d.bp)||[]) svBpCreate(svBpFromSnap(a),false); }catch(e){ console.warn('[Bunker] continuar: plantas',e); } return r; }; }
{ const b0=svBegin; svBegin=function(){ for(const B of SVBP.list.slice()) svBpRemove(B,false); SVBP.got.clear(); svBpBooksClear(); svBpMenuClose(); svBpPlaceEnd(); SVBP.anim=[]; return b0.apply(this,arguments); }; }
if(typeof svCoRecv==='function'){
  svCoRecv('svbz',a=>{ const o=svBpFromSnap(a), B=SVBP.list.find(q=>q.id===o.id); if(!B){ svBpCreate(o,false); return; } B.done=B.list.map((_,i)=>o.done[i]==='1'); B.st=new Map(o.st); svBpHolo(B.G,B.k,B.r,B.done,false); svBpBoardTex(B); });
  svCoRecv('svbd',a=>{ const B=SVBP.list.find(q=>q.id===(a[0]|0)); if(!B) return; for(let i=1;i+1<a.length;i+=2){ const k=String(a[i]); B.st.set(k,(B.st.get(k)||0)+(a[i+1]|0)); } svBpBoardTex(B); });
  svCoRecv('svbs',([id,i,b])=>{ const B=SVBP.list.find(q=>q.id===(id|0)); if(!B||B.done[i|0]) return; const q=B.list[i|0]; if(!q) return; B.done[i|0]=true; if(b) for(const [mid,n] of q.cost){ const k=svBpKey(mid); B.st.set(k,(B.st.get(k)||0)-n); }
    svBpHolo(B.G,B.k,B.r,B.done,false); svBpBoardTex(B); if(b) setTimeout(()=>{ try{ svBpFx(q); }catch(e){} },120); });
  svCoRecv('svbx',([id])=>{ const B=SVBP.list.find(q=>q.id===(id|0)); if(B) svBpRemove(B,false); }); }
if(typeof svCoLog==='function'){ const cl=svCoLog; svCoLog=function(t,a){ if(t==='svbz'||t==='svbd'||t==='svbs'){ const B=SVBP.list.find(q=>q.id===(a[0]|0)), L=SVCO.log, k='B'+(a[0]|0); if(B){ L.delete(k); L.set(k,['svbz'].concat(svBpSnap(B))); } return; }
    if(t==='svbx'){ SVCO.log.delete('B'+(a[0]|0)); return; } return cl.apply(this,arguments); }; }

/* ---------------- console ---------------- */
CMDS.sv_manual={cheat:1,d:'sv_manual [ir|planta p|m|g] · dá o Manual de sobrevivência; "ir" leva até o livro do mercado; "planta" abre a escolha',f:a=>{ const w=String(a[0]||'');
  if(w==='ir'){ const B=(SVBP.books||[])[0]; if(!B){ cprint('nenhum livro no mapa (já pego ou cidade sem mercado)'); return; } P.pos.x=B.x+Math.sin(B.ry)*1.3; P.pos.z=B.z+Math.cos(B.ry)*1.3; P.yaw=Math.atan2(P.pos.x-B.x,P.pos.z-B.z); cprint('livro na frente'); return; }
  if(!svHave('manual_base')) svBagAdd({id:'manual_base',q:1}); if(w==='planta'){ const k=SVBP_KEYS.indexOf(String(a[1]||'m')); SVBP.sel=k<0?1:k; svBpMenuOpen(); return; } cprint('manual na mochila (Usar abre as plantas)'); }};
