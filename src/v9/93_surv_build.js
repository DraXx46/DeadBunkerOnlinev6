/* ================= v9 · SOBREVIVÊNCIA · CONSTRUÇÃO (ETAPA 7a: BASE DO SISTEMA) =================
   · B entra/sai do modo construir (precisa de um martelo na mochila). Barra embaixo: 1 parede · 2 porta · 3 cerca · 4 barricada ·
     5 caixa de armazenamento · 6 demolir. Roda do mouse troca, R gira, clique constrói. A peça aparece em verde (cabe) ou vermelho
   · cada peça ocupa uma célula de 2 m da grade (a mesma dos zumbis): parede, porta fechada e barricada bloqueiam; cerca bloqueia mas
     dá para pular; caixa guarda até 12 itens. A colisão é fina (a tábua, não a célula inteira)
   · material: madeira → metal → alvenaria. Mirando numa peça sua no modo construir: E melhora (ou conserta, se estiver danificada)
   · desgaste: madeira apodrece e metal enferruja com o tempo do jogo; ferramentas gastam a cada uso e quebram
   · zumbis que não conseguem chegar até você batem na peça que está no caminho até quebrar; porta fechada pode ser arrombada
   · demolir (6, segurar o clique): cercas da cidade (qualquer ferramenta) dão tábuas e pregos; paredes e janelas da cidade (marreta)
     dão tijolos; peças suas devolvem metade do material. Assim dá para abrir espaço e montar a base onde quiser */
Object.assign(SVIT,{
  martelo:{n:'Martelo',cat:'ferr',kg:0.6,dur:80,d:'Para construir, melhorar e consertar (B). Gasta a cada uso.'},
  marreta:{n:'Marreta',cat:'ferr',kg:4,dur:60,d:'Derruba paredes e janelas da cidade (modo construir · 6). Gasta a cada uso.'},
  tijolo:{n:'Tijolos',cat:'mat',kg:1.2,st:20,d:'De paredes derrubadas. Para construir em alvenaria.'}
});
SVCATC.ferr=['#c8b890','⚒'];
{ const s0=svStk; svStk=function(it){ if(it&&SVIT[it.id]&&SVIT[it.id].cat==='ferr') return 1; return s0.apply(this,arguments); }; }
{ const si=svStackIn; svStackIn=function(list,it){ if(it&&SVIT[it.id]&&SVIT[it.id].cat==='ferr'&&it.dur==null) it.dur=SVIT[it.id].dur; return si.apply(this,arguments); }; }
{ const r0=svRar; svRar=function(it){ if(it&&it.id==='marreta') return 'raro'; if(it&&it.id==='martelo') return 'incomum'; if(it&&it.id==='tijolo') return 'comum'; return r0.apply(this,arguments); }; }
{ const ic=svIcon; svIcon=function(it){ const S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">', E='</svg>';
    const g={martelo:'<path d="M14 42L30 18" stroke="#9a6a3a" stroke-width="4"/><path d="M22 10l14 8-4 6-14-8z" fill="#6a6e70" stroke="#1a1612" stroke-width="2"/>',
      marreta:'<path d="M12 42L28 20" stroke="#9a6a3a" stroke-width="4"/><rect x="22" y="8" width="18" height="12" rx="2" transform="rotate(32 31 14)" fill="#4a4e50" stroke="#1a1612" stroke-width="2"/>',
      tijolo:'<path d="M8 22l18-6 14 6-18 6z" fill="#b05a3a" stroke="#1a1612" stroke-width="1.6"/><path d="M8 22v8l14 6v-8M22 36l18-6v-8" fill="#8a4028" stroke="#1a1612" stroke-width="1.6"/>'}[it&&it.id];
    return g?S0+g+E:ic.apply(this,arguments); }; }
// desgaste da ferramenta aparece no espaço da mochila
{ const sc=svCell; svCell=function(it,drop,src,opt){ let h=sc.apply(this,arguments); if(it&&SVIT[it.id]&&SVIT[it.id].cat==='ferr'&&it.rv===undefined&&it.dur!=null&&h.indexOf('sv2du')<0) h=h.replace('<span class="sv2rb"',`<span class="sv2du">${Math.max(0,Math.round(it.dur/SVIT[it.id].dur*100))}%</span><span class="sv2rb"`); return h; }; }
SVRC.splice(3,0,{id:'martelo',cat:'Construção',out:['martelo',1],need:[['sucata',2],['madeira',1],['fita',1]],t:5,d:'Sem ele não dá para construir. B entra no modo construir.'});
SVRC.push({id:'marreta',cat:'Construção',out:['marreta',1],need:[['sucata',6],['madeira',2],['fita',1]],t:9,b:1,d:'Derruba paredes e janelas da cidade (dão tijolos).'});
{ const add=(t,...e)=>{ if(SVLT[t]) SVLT[t].L.push(...e); }; add('bancada',['martelo',0.8]); add('caixa_ferr',['martelo',1.5]); add('caixote',['tijolo',0.8,2,5]); add('porta_malas',['martelo',0.25]); }

/* ---------------- peças ---------------- */
// custo por material (0 madeira, 1 metal, 2 alvenaria); vida máxima; apodrece/enferruja (% da vida por hora do jogo)
const SVPC={
  wall:{n:'Parede',hp:[260,650,1500],cost:[[['madeira',3],['pregos',4]],[['sucata',4],['pregos',2]],[['tijolo',6],['sucata',1]]]},
  door:{n:'Porta',hp:[220,560,1200],cost:[[['madeira',4],['pregos',4],['sucata',1]],[['sucata',5],['pregos',2]],[['tijolo',5],['sucata',3]]]},
  fence:{n:'Cerca',hp:[140,360,800],cost:[[['madeira',2],['pregos',2]],[['sucata',3]],[['tijolo',3]]],low:1},
  barr:{n:'Barricada',hp:[180,480,1000],cost:[[['madeira',2],['pregos',3]],[['sucata',3],['pregos',1]],[['tijolo',4]]]},
  box:{n:'Caixa de armazenamento',hp:[200,500,1000],cost:[[['madeira',4],['pregos',4]]],max:0}
};
const SVTIER=['madeira','metal','alvenaria'], SVROT=[0.5,0.15,0];
const SVBM={on:false,sel:0,rot:0,pieces:[],byCell:new Map(),ghost:null,hold:0,tgt:null,hud:null,info:''};
const SVBSLOT=['wall','door','fence','barr','box','demo'];
SVLT.caixa_arm={n:'Caixa de armazenamento',m:[1.2,0.9,0.8,0x7a5a3a],r:[0,0],t:0,L:[]};
{ const pc=svPileClean; svPileClean=function(){ const keep=SVC.piles.filter(p=>p.keep); SVC.piles=SVC.piles.filter(p=>!p.keep); try{ pc.apply(this,arguments); } finally{ SVC.piles.push(...keep); } }; }
const svCellKey=(x,z)=>x+','+z;
function svHasTool(ids){ return SVB.items.find(q=>ids.includes(q.id)); }
function svToolUse(ids){ const t=svHasTool(ids); if(!t) return false; t.dur=(t.dur==null?SVIT[t.id].dur:t.dur)-1; if(t.dur<=0){ SVB.items.splice(SVB.items.indexOf(t),1); banner(SVIT[t.id].n+' quebrou','Fabrique outro (K)','red'); try{ Snd.sample('wood_break',{vol:0.8}); }catch(e){} } return true; }
function svCostOk(cost){ return cost.every(([id,q])=>svHave(id)>=q); }
function svCostTake(cost){ for(const [id,q] of cost) svTakeMat(id,q); }
function svCostTxt(cost){ return cost.map(([id,q])=>{ const h=svHave(id); return `<span style="color:${h>=q?'#c8bba6':'#e8743a'}">${q} ${svItN({id,q}).toLowerCase()}</span>`; }).join(' · '); }

/* ---------------- desenho das peças ---------------- */
function svPieceMesh(p){ const M=svMats(), g=new THREE.Group(), ax=p.ax===1;   // ax 1: corre em x
  const T=p.tier, wood=M.woodT, metal=M.wallT.c, brick=M.wallT.b; const mat=T===0?wood:T===1?metal:brick;
  const box=(w,h,d,m,x,y,z,col)=>{ const mm=col!=null?m.clone():m; if(col!=null){ mm.color=new THREE.Color(col); mm.userData.svOwn=1; if(m.onBeforeCompile) { mm.onBeforeCompile=m.onBeforeCompile; mm.customProgramCacheKey=m.customProgramCacheKey; } }
    const o=new THREE.Mesh(new THREE.BoxGeometry(ax?w:d,h,ax?d:w),mm); o.position.set(ax?x:z,y,ax?z:x); o.castShadow=o.receiveShadow=true; g.add(o); return o; };
  const L=S, H=WH, tc=T===0?0xb08a62:T===1?0x9aa0a4:0xd8b8a0;
  if(p.t==='wall'){ box(L,H,T===2?0.32:0.14,mat,0,H/2,0,tc); if(T===0) for(const y of [0.5,1.6,2.7]) box(L,0.12,0.06,wood,0,y,0.1,0x8a6a48); if(T===1){ box(0.1,H,0.2,M.metal,-L/2+0.05,H/2,0); box(0.1,H,0.2,M.metal,L/2-0.05,H/2,0); } }
  else if(p.t==='door'){ box(0.16,H,0.22,mat,-L/2+0.08,H/2,0,tc); box(0.16,H,0.22,mat,L/2-0.08,H/2,0,tc); box(L,H-2.3,0.22,mat,0,2.3+(H-2.3)/2,0,tc);
    const leaf=new THREE.Group(); leaf.position.set(ax?-L/2+0.18:0,0,ax?0:-L/2+0.18); g.add(leaf); const lm=(T===0?wood:M.metal).clone(); if(T===0){ lm.onBeforeCompile=wood.onBeforeCompile; lm.customProgramCacheKey=wood.customProgramCacheKey; } lm.color=new THREE.Color(T===0?0x9a7048:T===1?0x6a7074:0x5a4030); lm.userData.svOwn=1;
    const lf=new THREE.Mesh(new THREE.BoxGeometry(ax?L-0.36:0.08,2.25,ax?0.08:L-0.36),lm); lf.position.set(ax?(L-0.36)/2:0,1.13,ax?0:(L-0.36)/2); lf.castShadow=true; leaf.add(lf);
    const kn=new THREE.Mesh(new THREE.SphereGeometry(0.04,8,6),M.metal); kn.position.set(ax?L-0.5:0.07,1.05,ax?0.07:L-0.5); leaf.add(kn); p.leaf=leaf; }
  else if(p.t==='fence'){ if(T===1){ box(L,1.2,0.02,M.net,0,0.65,0); box(L,0.05,0.05,M.metal,0,1.27,0); box(0.07,1.3,0.07,M.metal,0,0.65,0); } else if(T===2){ box(L,1.05,0.28,brick,0,0.52,0,0xd8b8a0); }
    else { box(0.12,1.1,0.12,wood,0,0.55,0,tc); for(const y of [0.32,0.82]) box(L,0.08,0.05,wood,0,y,0,tc); for(let i=0;i<4;i++) box(0.13,1.0,0.03,wood,-L/2+L/8+i*L/4,0.5,0,tc); } }
  else if(p.t==='barr'){ for(const s of [-1,1]) box(0.14,2.2,0.14,T===0?wood:M.metal,s*(L/2-0.15),1.1,0,tc);
    for(let i=0;i<4;i++){ const pl=box(L+0.2,0.2,0.06,T===2?brick:T===1?metal:wood,0,0.45+i*0.5,0.08,T===0?[0x9a7a52,0x8a6a48,0xa88860,0x7a5a3a][i]:tc); pl.rotation.z=ax?(i%2?0.18:-0.14):0; pl.rotation.x=ax?0:(i%2?0.18:-0.14); } }
  else if(p.t==='box'){ box(1.2,0.85,0.8,wood,0,0.43,0,0x8a6a42); box(1.24,0.08,0.84,wood,0,0.88,0,0x6a4a2a); for(const s of [-1,1]) box(0.06,0.86,0.82,M.metal,s*0.5,0.43,0); }
  g.position.set((p.gx+0.5)*S,0,(p.gz+0.5)*S); return g; }
function svPieceRedraw(p){ if(p.mesh){ MAPG.surv.remove(p.mesh); p.mesh.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); } p.mesh=svPieceMesh(p); MAPG.surv.add(p.mesh); svPieceTint(p); if(p.t==='door') svDoorPose(p,true); }
function svPieceTint(p){ const k=clamp(p.hp/p.max,0,1); p.mesh.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color&&!o.material.transparent&&o.material.userData.svOwn){   /* só os materiais da peça (os compartilhados escureciam a cidade toda) */ if(!o.userData.c0) o.userData.c0=o.material.color.clone(); o.material.color.copy(o.userData.c0).multiplyScalar(0.45+0.55*k); } }); }
function svDoorPose(p,now){ if(!p.leaf) return; p.leafA=now?(p.open?-1.5:0):p.leafA; p.leaf.rotation.y=p.open?-1.5:0; }

/* ---------------- grade: a peça entra no lugar da célula ---------------- */
function svPieceGrid(p,on){ const blocks=on&&(p.t!=='box')&&!(p.t==='door'&&p.open); grid[p.gz][p.gx]=!on?'.':blocks?(SVPC[p.t].low?'k':'#'):'.';
  const i=p.gz*MW+p.gx, X0=p.gx*S, Z0=p.gz*S, cx=X0+S/2, cz=Z0+S/2, th=p.t==='fence'?0.12:0.18;
  if(on&&blocks) CELLBOX.set(i,p.ax===1?[X0,cz-th,X0+S,cz+th]:[cx-th,Z0,cx+th,Z0+S]); else CELLBOX.delete(i); flowDirty=true; }
function svPlace(t,gx,gz,ax){ const D=SVPC[t]; const p={t,tier:0,gx,gz,ax,hp:D.hp[0],max:D.hp[0],open:false}; SVBM.pieces.push(p); SVBM.byCell.set(svCellKey(gx,gz),p);
  svPieceGrid(p,true); svPieceRedraw(p);
  if(t==='box'){ const pile={type:'caixa_arm',pile:true,keep:true,x:(gx+0.5)*S,z:(gz+0.5)*S,ix:(gx+0.5)*S,iz:(gz+0.5)*S,items:[],seen:true}; SVC.piles.push(pile); p.pile=pile; }
  if(t==='door'){ p.it={get x(){ return (p.gx+0.5)*S; }, get z(){ return (p.gz+0.5)*S; }, r:1.9,enabled:()=>CUR==='surv'&&SVBM.pieces.includes(p)&&!SVBM.on,text:()=>`${PRESS} para ${p.open?'fechar':'abrir'} a porta`,use:()=>svDoorToggle(p)}; interacts.push(p.it); }
  if(!SVBM.silent) try{ Snd.repair?Snd.repair(0,(gx+0.5)*S,(gz+0.5)*S):Snd.place(); }catch(e){} return p; }
function svDoorToggle(p){ p.open=!p.open;   /* não fecha com zumbi dentro da célula */ if(!p.open){ const cx=(p.gx+0.5)*S, cz=(p.gz+0.5)*S; for(const z of zombies) if(!z.dead&&Math.hypot(z.pos.x-cx,z.pos.z-cz)<0.9){ p.open=true; toast('Tem algo na porta.',{bad:true}); return; } }
  svPieceGrid(p,true); svDoorPose(p,true); try{ Snd.door?Snd.door():Snd.place(); }catch(e){} }
function svRemovePiece(p,refund){ const i=SVBM.pieces.indexOf(p); if(i<0) return; SVBM.pieces.splice(i,1); SVBM.byCell.delete(svCellKey(p.gx,p.gz)); svPieceGrid(p,false);
  if(p.mesh){ MAPG.surv.remove(p.mesh); p.mesh.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  if(p.it){ const j=interacts.indexOf(p.it); if(j>=0) interacts.splice(j,1); }
  if(p.pile){ const k=SVC.piles.indexOf(p.pile); if(k>=0) SVC.piles.splice(k,1); if(p.pile.items.length){ const g=svPileAt(p.pile.x,p.pile.z); g.items.push(...p.pile.items); } }
  if(refund){ for(const [id,q] of SVPC[p.t].cost[Math.min(p.tier,SVPC[p.t].cost.length-1)]){ const n=Math.floor(q/2); if(n>0) svStackIn(SVB.items,{id:Array.isArray(id)?id[0]:id,q:n}); } } }
function svDamagePiece(p,d){ p.hp-=d; if(p.hp<=0){ try{ Snd.sample('wood_break',{vol:1})||Snd.boom(); }catch(e){} try{ impactFx(new THREE.Vector3((p.gx+0.5)*S,1.2,(p.gz+0.5)*S),false); }catch(e){} svRemovePiece(p,false); if(Math.hypot((p.gx+0.5)*S-P.pos.x,(p.gz+0.5)*S-P.pos.z)<30) toast(SVPC[p.t].n+' destruída.',{bad:true}); return; } svPieceTint(p); }

/* ---------------- mira: onde vai a peça / o que está na frente ---------------- */
function svAim(){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let hit=null;
  for(let d=0.6;d<=3.6;d+=0.2){ const x=Math.floor((P.pos.x+fx*d)/S), z=Math.floor((P.pos.z+fz*d)/S); if(!inB(x,z)) break; const c=grid[z][x], p=SVBM.byCell.get(svCellKey(x,z));
    if(p){ hit={kind:'piece',p,x,z,d}; break; } if(c!=='.'){ hit={kind:'city',c,x,z,d}; break; } }
  // célula para construir: 2,4 m à frente (ou a última livre antes de algo)
  let bx=Math.floor((P.pos.x+fx*2.4)/S), bz=Math.floor((P.pos.z+fz*2.4)/S); if(hit&&hit.d<2.6){ bx=Math.floor((P.pos.x+fx*(hit.d-0.9))/S); bz=Math.floor((P.pos.z+fz*(hit.d-0.9))/S); }
  const ax=SVBM.rot?(SVBM.rot===1?1:2):(Math.abs(fx)>Math.abs(fz)?2:1);   // de frente para quem constrói
  return {hit,bx,bz,ax}; }
function svCanPlace(x,z){ if(!inB(x,z)||grid[z][x]!=='.'||SVBM.byCell.has(svCellKey(x,z))) return false; const u=x-SV.OX; if(u>=0&&u<SV.CW&&SV.GK[z*SV.CW+u]===SVG.water) return false;
  if(Math.floor(P.pos.x/S)===x&&Math.floor(P.pos.z/S)===z) return false; const cx=(x+0.5)*S, cz=(z+0.5)*S; for(const q of zombies) if(!q.dead&&Math.hypot(q.pos.x-cx,q.pos.z-cz)<1.1) return false; return true; }
// o que dá para demolir na cidade
function svCityDemo(h){ if(!h||h.kind!=='city') return null; const u=h.x-SV.OX, v=h.z; if(u<0||v<0||u>=SV.CW||v>=SV.CH) return null; const k=v*SV.CW+u, s=SV.SK[k];
  if(s===SVS.fence) return {k,u,v,n:'cerca',t:2.2,tool:['martelo','marreta','pe_de_cabra','machado'],gives:[['madeira',1+Math.floor(Math.random()*2)],['pregos',2]]};
  if(s===SVS.wall&&SV.BI[k]!==-2) return {k,u,v,n:'parede',t:5,tool:['marreta'],gives:[['tijolo',2+Math.floor(Math.random()*2)]]};
  if(s===SVS.win) return {k,u,v,n:'janela',t:3.5,tool:['marreta'],gives:[['tijolo',1],['sucata',1]]};
  return null; }
function svCityRemove(o){ SV.SK[o.k]=SVS.none; const x=o.u+SV.OX; grid[o.v][x]='.'; CELLBOX.delete(o.v*MW+x); flowDirty=true;
  const key=Math.floor(o.u/SV.CK)+','+Math.floor(o.v/SV.CK); const c=SV.chunks.get(key); if(c){ MAPG.surv.remove(c.g); try{ svDispose(c.g); }catch(e){} SV.chunks.delete(key); } try{ svChunksFrame(); }catch(e){} }

/* ---------------- modo construir ---------------- */
function svBuildToggle(on){ on=on==null?!SVBM.on:on; if(on&&!svHasTool(['martelo'])){ toast('Precisa de um martelo na mochila (fabrique: K).',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  SVBM.on=on; SVBM.hold=0; if(!on&&SVBM.ghost) SVBM.ghost.visible=false; svBuildHud(); try{ Snd.ui(on?'tab':'back'); }catch(e){} }
function svGhost(){ if(SVBM.ghost) return SVBM.ghost; const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x6aff8a,transparent:true,opacity:0.3,depthWrite:false})); m.renderOrder=5; MAPG.surv.add(m); SVBM.ghost=m; return m; }
v9On('frame',dt=>{ if(CUR!=='surv'){ if(SVBM.on) svBuildToggle(false); return; } dt=dt||0.016;
  // apodrecer / enferrujar (o relógio do jogo anda em SVDN.rate horas por segundo)
  const hr=dt*((typeof SVDN!=='undefined'&&SVDN.rate)||1/80);
  for(const p of SVBM.pieces.slice()){ const r=SVROT[p.tier]; if(r>0){ p.hp-=p.max*r/100*hr; p._tt=(p._tt||0)+dt; if(p._tt>3){ p._tt=0; if(p.hp<=0) svDamagePiece(p,1); else svPieceTint(p); } } }
  svZombieBash(dt);
  if(!SVBM.on||G.state!=='playing'){ if(SVBM.ghost) SVBM.ghost.visible=false; return; }
  Wp.swapT=Math.max(Wp.swapT,0.12);   // arma abaixada enquanto constrói
  const A=svAim(), t=SVBSLOT[SVBM.sel], gh=svGhost(); SVBM.tgt=A; let info='';
  if(t==='demo'){ gh.visible=false; SVBM.act=null; const h=A.hit; let what=null, tool=null, time=0, own=null;
    if(h&&h.kind==='piece'){ own=h.p; what=SVPC[own.t].n.toLowerCase()+' (sua)'; tool=['martelo','marreta','pe_de_cabra','machado']; time=1.5; }
    else { const o=svCityDemo(h); if(o){ what=o.n+' da cidade'; tool=o.tool; time=o.t; SVBM.demoCity=o; } }
    if(!what){ SVBM.hold=0; info='Mire numa cerca, parede ou janela da cidade, ou numa peça sua'; }
    else if(!svHasTool(tool)){ SVBM.hold=0; info=`Demolir ${what}: precisa de ${tool.map(k=>SVIT[k]?SVIT[k].n.toLowerCase():k).join(' ou ')}`; }
    else { if(IN.fire){ SVBM.hold+=dt; if(Math.random()<dt*3) try{ Snd.sample('hammer',{vol:0.6})||Snd.repair(0,P.pos.x,P.pos.z); }catch(e){} } else SVBM.hold=0;
      info=`Segure o clique para demolir ${what}`+(SVBM.hold>0?` · ${Math.min(99,Math.round(SVBM.hold/time*100))}%`:'');
      if(SVBM.hold>=time){ SVBM.hold=0; svToolUse(tool); try{ svNoise(P.pos.x,P.pos.z,14); }catch(e){}
        if(own) svRemovePiece(own,true); else { const o=SVBM.demoCity; svCityRemove(o); for(const [id,q] of o.gives) svStackIn(SVB.items,{id,q}); toast('Demoliu: '+o.n+' · '+o.gives.map(([id,q])=>q+' '+SVIT[id].n.toLowerCase()).join(', ')); } } } }
  else if(t==='roof'&&typeof svRfFrame==='function'){ gh.visible=false; info=svRfFrame(A); }
  else if(typeof SVBBF!=='undefined'&&SVBBF[t]){ info=SVBBF[t](A,gh); }   /* BB: piso e escada (mira e fantasma próprios) */   /* A9: teto (mira para cima) */
  else { const D=SVPC[t]; const h=A.hit;
    if(h&&h.kind==='piece'&&h.d<3){ gh.visible=false; const p=h.p, C=SVPC[p.t];
      if(p.hp<p.max-1){ const cost=C.cost[p.tier].map(([id,q])=>[id,Math.max(1,Math.ceil(q/2))]); info=`${C.n} de ${SVTIER[p.tier]} · ${Math.ceil(p.hp)}/${p.max} · E: consertar (${svCostTxt(cost)})`; SVBM.act={k:'fix',p,cost}; }
      else if(p.tier<C.cost.length-1){ const cost=C.cost[p.tier+1]; info=`${C.n} de ${SVTIER[p.tier]} · E: melhorar para ${SVTIER[p.tier+1]} (${svCostTxt(cost)})`; SVBM.act={k:'up',p,cost}; }
      else { info=`${C.n} de ${SVTIER[p.tier]} · no máximo`; SVBM.act=null; } }
    else { SVBM.act=null; const tl=!D.tool||svHasTool(D.tool); const ok=svCanPlace(A.bx,A.bz)&&svCostOk(D.cost[0])&&tl; const ax=A.ax===1; const hgt=t==='box'?0.9:D.gh?D.gh[1]:D.low?1.1:WH;
      gh.visible=true; if(D.gh) gh.scale.set(ax?D.gh[0]:D.gh[2],hgt,ax?D.gh[2]:D.gh[0]); else gh.scale.set(t==='box'?1.2:ax?S:0.3,hgt,t==='box'?0.8:ax?0.3:S); gh.position.set((A.bx+0.5)*S,hgt/2,(A.bz+0.5)*S); gh.material.color.setHex(ok?0x6aff8a:0xff5a4a);   /* A9: D.gh = tamanho do fantasma [ao longo, altura, de lado] */
      info=`${D.pn||D.n+' de madeira'} · ${svCostTxt(D.cost[0])}`+(svCanPlace(A.bx,A.bz)?'':' · sem espaço aqui')+(tl?'':` · precisa de ${D.tool.map(k=>SVIT[k]?SVIT[k].n.toLowerCase():k).join(' ou ')}`);
      if(IN.edges.has('fire')){ if(ok&&svHasTool(['martelo'])){ svCostTake(D.cost[0]); svToolUse(['martelo']); if(D.tool) svToolUse(D.tool); svPlace(t,A.bx,A.bz,A.ax); try{ svNoise(P.pos.x,P.pos.z,10); }catch(e){} } else try{ Snd.ui('deny'); }catch(e){} } } }
  if(typeof svBbInfo==='function') info=svBbInfo(t,A,info);   /* BB: consertar/restaurar parede da cidade, tirar piso */
  if(info!==SVBM.info){ SVBM.info=info; svBuildHud(); } });
function svBuildAct(){ const a=SVBM.act; if(!a) return false; if(!svCostOk(a.cost)){ toast('Falta material.',{bad:true}); return true; } if(!svHasTool(['martelo'])){ toast('Precisa de um martelo.',{bad:true}); return true; }
  svCostTake(a.cost); svToolUse(['martelo']); const p=a.p; if(a.k==='fix') p.hp=p.max; else { p.tier++; p.max=SVPC[p.t].hp[p.tier]; p.hp=p.max; svPieceRedraw(p); svPieceGrid(p,true); }
  svPieceTint(p); try{ Snd.repair?Snd.repair(0,P.pos.x,P.pos.z):Snd.place(); }catch(e){} SVBM.info=''; return true; }

/* ---------------- zumbis batem no que está no caminho ---------------- */
function svZombieBash(dt){ if(!SVBM.pieces.length) return; SVBM.zt=(SVBM.zt||0)-dt; const tick=SVBM.zt<=0; if(tick) SVBM.zt=0.3;
  for(const z of zombies){ if(z.dead||z.svIdle||z.state!=='inside') continue; const dpl=Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z); if(dpl>45) continue;
    if(tick){ const mv=z._bx==null?1:Math.hypot(z.pos.x-z._bx,z.pos.z-z._bz); z._bx=z.pos.x; z._bz=z.pos.z; z._stuck=mv<0.12&&dpl>1.7?(z._stuck||0)+0.3:0;
      if(!z.svBash&&z._stuck>=0.9){ let best=null, bd=2.4; for(const p of SVBM.pieces){ if(p.t==='door'&&p.open) continue; if(p.t==='box') continue; if(typeof svPcNoBash==='function'&&svPcNoBash(p)) continue; const d=Math.hypot((p.gx+0.5)*S-z.pos.x,(p.gz+0.5)*S-z.pos.z); if(d<bd){ bd=d; best=p; } } if(best){ z.svBash=best; z.svBashT=0.5; } } }
    const p=z.svBash; if(!p) continue; if(!SVBM.pieces.includes(p)||Math.hypot((p.gx+0.5)*S-z.pos.x,(p.gz+0.5)*S-z.pos.z)>2.8||(p.t==='door'&&p.open)){ z.svBash=null; continue; }
    z.svBashT-=dt; z.attackT=Math.max(z.attackT||0,0.2); if(z.svBashT<=0){ z.svBashT=1.1; const dmg=(z.kind==='brute'?40:15)*(typeof svZK==='function'?svZK('bash'):1); svDamagePiece(p,dmg); try{ svNoise((p.gx+0.5)*S,(p.gz+0.5)*S,16,'bater'); }catch(e){}   /* A4: força conforme a campanha; a pancada chama outros */
      try{ Snd.sample(p.tier===0?'wood_break':'hit_metal',{vol:clamp(1-dpl/30,0.1,0.8),rate:0.9+Math.random()*0.3}); }catch(e){} } } }

/* ---------------- barra do modo construir ---------------- */
v9Css(`#svbuild{position:fixed;left:50%;bottom:62px;transform:translateX(-50%);z-index:13;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;font-family:"Special Elite",monospace}
#svbuild .bb{display:flex;gap:6px}#svbuild .bs{width:96px;padding:6px 6px 5px;background:rgba(8,8,10,.72);border:1px solid rgba(255,255,255,.12);color:#c8bba6;font-size:11px;text-align:center}
#svbuild .bs b{display:block;font-size:13px;color:#efe6d2;margin-top:2px}#svbuild .bs.on{border-color:#c9a24a;background:rgba(60,48,20,.8)}#svbuild .bs i{font-style:normal;color:#8a8070}
#svbuild .bi{background:rgba(8,8,10,.72);padding:5px 12px;color:#e8dcc0;font-size:13px;border:1px solid rgba(255,255,255,.08);max-width:80vw;text-align:center}#svbuild .bk{font-size:11px;color:#8a8070}`);
function svBuildHud(){ let el=SVBM.hud; if(!el){ el=SVBM.hud=v9El('div',''); el.id='svbuild'; document.body.appendChild(el); }
  el.style.display=SVBM.on&&CUR==='surv'?'':'none'; if(!SVBM.on) return; const nm={wall:'Parede',door:'Porta',fence:'Cerca',barr:'Barricada',box:'Caixa',demo:'Demolir'};
  const t=svHasTool(['martelo']); el.innerHTML=`<div class="bi">${SVBM.info||''}</div><div class="bb">${SVBSLOT.map((k,i)=>`<div class="bs${i===SVBM.sel?' on':''}"><i>${i+1}</i><b>${nm[k]}</b></div>`).join('')}</div>
    <div class="bk">CONSTRUIR · clique: construir · roda ou 1-6: peça · R: girar · E: melhorar/consertar · B: sair${t?` · martelo ${Math.round(t.dur/SVIT.martelo.dur*100)}%`:''}</div>`; }
addEventListener('keydown',e=>{ if(CUR!=='surv'||G.state!=='playing') return; if((typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)||(typeof SVI!=='undefined'&&SVI.open)||(typeof SVCR!=='undefined'&&SVCR.open)) return;
  if(e.code==='KeyB'&&!e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); svBuildToggle(); return; }
  if(!SVBM.on) return;
  const m=/^Digit([1-6])$/.exec(e.code); if(m){ e.preventDefault(); e.stopImmediatePropagation(); if(typeof svBuildPick==='function') svBuildPick(+m[1]-1); else SVBM.sel=+m[1]-1; SVBM.info=''; svBuildHud(); try{ Snd.ui('tick'); }catch(_){} return; }   /* A9: 1-4 escolhem o grupo (apertar de novo passa para a próxima peça do grupo) */
  if(e.code==='KeyR'&&!e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); SVBM.rot=(SVBM.rot+1)%3; toast(SVBM.rot===0?'Girar: automático (de frente para você)':SVBM.rot===1?'Girar: leste-oeste':'Girar: norte-sul'); return; }
  if(e.code==='KeyE'&&!e.repeat&&SVBM.act){ e.preventDefault(); e.stopImmediatePropagation(); svBuildAct(); return; }
  if(e.code==='Escape'){ svBuildToggle(false); } },true);
addEventListener('wheel',e=>{ if(!SVBM.on||CUR!=='surv'||G.state!=='playing') return; e.preventDefault(); e.stopImmediatePropagation(); if(typeof svBuildCycle==='function') svBuildCycle(e.deltaY>0?1:-1); else SVBM.sel=(SVBM.sel+(e.deltaY>0?1:-1)+SVBSLOT.length)%SVBSLOT.length; SVBM.info=''; svBuildHud(); },{capture:true,passive:false});
// no modo construir não soca nem atira
{ const a0=svAttack; svAttack=function(){ if(SVBM.on) return; return a0.apply(this,arguments); }; }
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyM'); KB_ACT.splice(i+1,0,['KeyB','Construir (Sobrevivência; fora dela é o ping)']); kbRender(); }catch(e){}
// campanha nova: base zerada
{ const b0=svBegin; svBegin=function(){ for(const p of SVBM.pieces.slice()) svRemovePiece(p,false); SVBM.pieces=[]; SVBM.byCell.clear(); svBuildToggle(false); return b0.apply(this,arguments); }; }
{ const go=gameOver; gameOver=function(){ if(CUR==='surv') svBuildToggle(false); return go.apply(this,arguments); }; }
v9On('always',()=>{ const h=document.getElementById('svhint'); if(h) h.style.visibility=SVBM.on?'hidden':''; if(h&&CUR==='surv'&&!(h._sv>=4)){ h._sv=4; h.textContent='M · mapa   Tab · mochila   K · fabricar   B · construir   O · câmera'; } });
CMDS.sv_construir={cheat:1,d:'sv_construir · dá martelo, marreta e material de construção (teste)',f:()=>{ SVB.pack='m_militar'; for(const [id,q] of [['martelo',1],['marreta',1],['madeira',10],['pregos',40],['sucata',20],['tijolo',20]]) svStackIn(SVB.items,{id,q}); cprint('material de construção na mochila'); }};
