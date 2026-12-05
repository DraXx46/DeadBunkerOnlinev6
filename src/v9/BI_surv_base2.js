/* ================= v9 · SOBREVIVÊNCIA · BASE 2: CAMA = BASE E RENASCER, BAÚ, PEÇAS SOLTAS DA GRADE, POSTES (05/12) =================
   · postes piscando (`svLampState` do 91): bem mais raros (~3,5% dos postes, antes ~7%) e nunca perto um do outro: `svLpfBuild`
     acha todos os postes da cidade pela regra do 81, embaralha pela campanha e escolhe com no mínimo 64 m entre os que piscam
     (`SVLPF.set`). Os acesos continuam ~5%
   · caixa de armazenamento: vazia não aparecia para abrir (o 84 só olhava montes com item). Agora abre vazia, tem colisão
   · caixa, fogueira e cama não seguem mais a grade: no modo construir (grupo Base) e ao montar a fogueira/cama guardadas, o
     fantasma vai para o ponto exato do chão (R gira a cama). A peça continua registrada na célula (uma por célula, salvar e
     cooperativo continuam iguais) e ganha `p.fx/p.fz` (desenho, interação, luz, fumaça, colisão `p.fbox`/`p.box`).
     Salvar `d.pfree`; cooperativo 'svpf' (log 'P'+célula)
   · cama = base (`SVRS`): a última cama que VOCÊ montou vira a sua base: ícone no mapa de papel, no minimapa e na bússola.
     Morrer com a cama de pé = acorda nela 2 h depois SEM NADA: mochila, armas, arma branca, mapa e todas as habilidades,
     pontos e nível (não dá para buscar o que ficou). Sem cama, a morte continua apagando a campanha. No cooperativo, quem
     sangra até morrer acorda na própria cama do mesmo jeito. Salvar `d.rsBed`
   Console: sv_base2 (onde está a base), sv_morrer (teste do renascer) */

/* ---------------- postes piscando ---------------- */
const SVLPF={run:null,set:null,list:null,gap:64,pct:0.035};
/* todos os postes da cidade pela mesma regra do 81 (calçada, (u+v)%12, do lado da rua): escolhe os que piscam longe uns dos outros */
function svLpfBuild(){ const L=[], CW=SV.CW, CH=SV.CH, K=(u,v)=>v*CW+u, inC=(u,v)=>u>=0&&v>=0&&u<CW&&v<CH;
  for(let v=0;v<CH;v++) for(let u=(12-(v%12))%12;u<CW;u+=12){ const k=K(u,v); if(SV.GK[k]!==SVG.side||SV.SK[k]) continue; const rd=[[1,0],[-1,0],[0,1],[0,-1]].find(([a,c])=>inC(u+a,v+c)&&SV.GK[K(u+a,v+c)]===SVG.road); if(!rd) continue;
    const x=(u+SV.OX+0.5)*S, z=(v+0.5)*S; L.push([x+rd[0]*1.85,z+rd[1]*1.85]); }
  const R=svRng(((SV.run>>>0)^0x1A3F5)>>>0), idx=L.map((_,i)=>i); for(let i=idx.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); const t=idx[i]; idx[i]=idx[j]; idx[j]=t; }
  const want=Math.max(2,Math.round(L.length*SVLPF.pct)), pick=[], set=new Set();
  for(const i of idx){ if(pick.length>=want) break; const p=L[i]; if(pick.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<SVLPF.gap)) continue; pick.push(p); set.add(Math.round(p[0]*2)+','+Math.round(p[1]*2)); }
  SVLPF.list=L; SVLPF.set=set; SVLPF.run=SV.run; SVLPF.seed=SV.seed; }
function svLpfPick(p){ if(!SV.GK) return false; if(SVLPF.run!==SV.run||SVLPF.seed!==SV.seed||!SVLPF.set) svLpfBuild(); return SVLPF.set.has(Math.round(p[0]*2)+','+Math.round(p[2]*2)); }
{ const s0=svLampState; svLampState=function(p){ const s=s0.apply(this,arguments); if(CUR!=='surv'||!p) return s;
    if(svLpfPick(p)) return 2+((svLampHash(p)>>>9)%3); return s>=2?0:s; }; }

/* ---------------- caixa de armazenamento: abre vazia ---------------- */
{ const n0=svcNearFrame; svcNearFrame=function(){ const r=n0.apply(this,arguments); if(CUR!=='surv'||G.state!=='playing'||(typeof SVUP!=='undefined'&&SVUP.on)) return r;
    const px=P.pos.x, pz=P.pos.z, fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
    const sc=c=>{ const dx=c.ix-px, dz=c.iz-pz, d=Math.hypot(dx,dz); if(d>1.7) return 1e9; const dot=(dx*fx+dz*fz)/(d||1); if(d>0.7&&dot<0.25) return 1e9; return d-dot*0.6; };
    let best=SVC.near, bs=best?sc(best):1e9; for(const p of SVC.piles){ if(!p.keep||p.items.length) continue; const s=sc(p); if(s<bs){ bs=s; best=p; } }
    if(best!==SVC.near){ SVC.searchT=0; SVC.near=best; } return r; }; }

/* ---------------- peças soltas da grade: caixa, fogueira, cama ---------------- */
const SVFR={next:null,types:new Set(['box','fire','bed'])};
function svFrX(p){ return p.fx!=null?p.fx:(p.gx+0.5)*S; }
function svFrZ(p){ return p.fz!=null?p.fz:(p.gz+0.5)*S; }
function svFrSet(p,x,z){ if(!p) return; const cx=(p.gx+0.5)*S, cz=(p.gz+0.5)*S; x=clamp(x,cx-0.95,cx+0.95); z=clamp(z,cz-0.95,cz+0.95); p.fx=x; p.fz=z;
  if(p.it){ try{ Object.defineProperty(p.it,'x',{get:()=>svFrX(p),configurable:true}); Object.defineProperty(p.it,'z',{get:()=>svFrZ(p),configurable:true}); }catch(e){} }
  if(p.pile){ p.pile.x=p.pile.ix=x; p.pile.z=p.pile.iz=z; }
  svFrMesh(p); if(SVBM.pieces.includes(p)) svPieceGrid(p,true); else svFrBoxes(p); }
function svFrMesh(p){ if(p.fx==null||!p.mesh) return; p.mesh.position.x=p.fx; p.mesh.position.z=p.fz; }
function svFrBoxes(p){ if(p.fbox){ p.fbox.on=false; const k=propBoxes.indexOf(p.fbox); if(k>=0) propBoxes.splice(k,1); p.fbox=null; }
  if(!SVBM.pieces.includes(p)) return; const x=svFrX(p), z=svFrZ(p), ax=p.ax===1;
  if(p.t==='fire'){ p.fbox={x0:x-0.5,x1:x+0.5,z0:z-0.5,z1:z+0.5,on:true,svFr:1}; propBoxes.push(p.fbox); }
  else if(p.t==='box'){ const hw=ax?0.6:0.4, hd=ax?0.4:0.6; p.fbox={x0:x-hw,x1:x+hw,z0:z-hd,z1:z+hd,on:true,svFr:1}; propBoxes.push(p.fbox); }
  else if(p.t==='bed'&&p.box){ const hl=0.95, hw=0.48; Object.assign(p.box,{x0:x-(ax?hl:hw),x1:x+(ax?hl:hw),z0:z-(ax?hw:hl),z1:z+(ax?hw:hl)}); } }
{ const r0=svPieceRedraw; svPieceRedraw=function(p){ const r=r0.apply(this,arguments); try{ svFrMesh(p); }catch(e){} return r; }; }
{ const g0=svPieceGrid; svPieceGrid=function(p,on){ const r=g0.apply(this,arguments);
    if(p&&p.fx!=null&&p.t==='fire'){ const i=p.gz*MW+p.gx; if(on){ grid[p.gz][p.gx]='.'; CELLBOX.delete(i); try{ const W=svPcMask(); W[i]=0; }catch(e){} flowDirty=true; } }
    try{ svFrBoxes(p); }catch(e){} return r; }; }
{ const rm=svRemovePiece; svRemovePiece=function(p){ const r=rm.apply(this,arguments); try{ if(p&&!SVBM.pieces.includes(p)&&p.fbox){ p.fbox.on=false; const k=propBoxes.indexOf(p.fbox); if(k>=0) propBoxes.splice(k,1); p.fbox=null; } }catch(e){} return r; }; }
/* svPlace: aplica o ponto livre pedido (modo construir ou montar do item) */
{ const pl=svPlace; svPlace=function(t,gx,gz,ax){ const N=SVFR.next; SVFR.next=null; const p=pl.apply(this,arguments);
    if(p&&N&&SVFR.types.has(t)){ svFrSet(p,N.x,N.z); svCoSend('svpf',[p.gx,p.gz,Math.round(p.fx*100),Math.round(p.fz*100)]); }
    if(p&&t==='bed'&&!SVBM.silent&&!SVRS.loading&&!(typeof SVCO!=='undefined'&&SVCO.netIn)){ SVRS.key=svCellKey(p.gx,p.gz); banner('BASE MARCADA','Esta cama é a sua base: aparece no mapa e, se morrer, você acorda aqui (sem nada do que carregava)','gold'); }
    return p; }; }
/* fogueira: fumaça, faísca, som e luz saem do lugar certo */
function svFrWith(p,fn){ if(p.fx==null) return fn(); const gx=p.gx, gz=p.gz; p.gx=p.fx/S-0.5; p.gz=p.fz/S-0.5; try{ return fn(); } finally{ p.gx=gx; p.gz=gz; } }
{ const f0=svFireFrame; svFireFrame=function(p){ const a=arguments, t=this; return svFrWith(p,()=>f0.apply(t,a)); }; }
if(typeof svFireBoil==='function'){ const b0=svFireBoil; svFireBoil=function(p){ const a=arguments, t=this; return svFrWith(p,()=>b0.apply(t,a)); }; }
{ const dx0=svDnExtra; svDnExtra=function(list,px,pz){ const n=list.length; const r=dx0.apply(this,arguments); if(CUR!=='surv') return r;
    for(const p of SVBM.pieces){ if(p.t!=='fire'||p.fx==null) continue; const cx=(p.gx+0.5)*S, cz=(p.gz+0.5)*S; for(let i=n;i<list.length;i++){ const L=list[i]; if(L.k==='x'&&L.x===cx&&L.z===cz){ L.x=p.fx; L.z=p.fz; } } }
    return r; }; }
/* deitado na cama do BG: o centro da cama solta */
if(typeof svZzCam==='function'){ const c0=svZzCam; svZzCam=function(){ const Z=SVZZ.me; if(!Z||!Z.p||Z.p.fx==null) return c0.apply(this,arguments); const p=Z.p; return svFrWith(p,()=>c0.apply(this,arguments)); }; }
/* modo construir: caixa, fogueira e cama vão para o ponto do chão */
function svFrBuild(t){ return (A,gh)=>{ const D=SVPC[t], h=A.hit;
    if(h&&h.kind==='piece'&&h.d<3){ gh.visible=false; const p=h.p, C=SVPC[p.t];
      if(p.hp<p.max-1){ const cost=C.cost[p.tier].map(([id,q])=>[id,Math.max(1,Math.ceil(q/2))]); SVBM.act={k:'fix',p,cost}; return `${C.n} de ${SVTIER[p.tier]} · ${Math.ceil(p.hp)}/${p.max} · E: consertar (${svCostTxt(cost)})`; }
      if(p.tier<C.cost.length-1){ const cost=C.cost[p.tier+1]; SVBM.act={k:'up',p,cost}; return `${C.n} de ${SVTIER[p.tier]} · E: melhorar para ${SVTIER[p.tier+1]} (${svCostTxt(cost)})`; }
      SVBM.act=null; return `${C.n} de ${SVTIER[p.tier]} · no máximo`; }
    SVBM.act=null; const L=svStAim(); if(!L){ gh.visible=false; return `${D.pn||D.n} · mire no chão, mais perto`; }
    const gx=Math.floor(L.x/S), gz=Math.floor(L.z/S), near=Math.hypot(L.x-P.pos.x,L.z-P.pos.z)<0.8, can=svCanPlace(gx,gz)||(!near&&inB(gx,gz)&&grid[gz][gx]==='.'&&!SVBM.byCell.has(svCellKey(gx,gz))&&svFrCellOk(gx,gz));
    const tl=!D.tool||svHasTool(D.tool), ok=can&&!near&&svCostOk(D.cost[0])&&tl, ax=A.ax===1, hgt=t==='box'?0.9:D.gh?D.gh[1]:D.low?1.1:WH;
    gh.visible=true; if(D.gh) gh.scale.set(ax?D.gh[0]:D.gh[2],hgt,ax?D.gh[2]:D.gh[0]); else gh.scale.set(t==='box'?(ax?1.2:0.8):0.3,hgt,t==='box'?(ax?0.8:1.2):0.3);
    gh.position.set(L.x,hgt/2,L.z); gh.material.color.setHex(ok?0x6aff8a:0xff5a4a);
    if(IN.edges.has('fire')){ if(ok&&svHasTool(['martelo'])){ svCostTake(D.cost[0]); svToolUse(['martelo']); if(D.tool) svToolUse(D.tool); SVFR.next={x:L.x,z:L.z}; svPlace(t,gx,gz,A.ax); SVFR.next=null; try{ svNoise(P.pos.x,P.pos.z,10); }catch(e){} } else try{ Snd.ui('deny'); }catch(e){} }
    return `${D.pn||D.n} · ${svCostTxt(D.cost[0])} · posição livre`+(t==='bed'?' · R gira':'')+(near?' · muito perto de você':can?'':' · sem espaço aqui')+(tl?'':` · precisa de ${D.tool.map(k=>SVIT[k]?SVIT[k].n.toLowerCase():k).join(' ou ')}`); }; }
/* a célula do jogador também vale (o ponto livre não precisa ser a célula inteira), só não em cima de zumbi */
function svFrCellOk(gx,gz){ const u=gx-SV.OX; if(u>=0&&u<SV.CW&&SV.GK[gz*SV.CW+u]===SVG.water) return false; const cx=(gx+0.5)*S, cz=(gz+0.5)*S; for(const q of zombies) if(!q.dead&&Math.hypot(q.pos.x-cx,q.pos.z-cz)<1.1) return false; return true; }
try{ for(const t of SVFR.types) SVBBF[t]=svFrBuild(t); }catch(e){ console.warn('[Bunker] peças soltas',e); }
/* montar a fogueira/cama guardadas: ponto livre */
{ const t0=svStPlaceTick; svStPlaceTick=function(){ const r=t0.apply(this,arguments); const p=SVST.place; if(!p||p.kind==='bench') return r;
    const L=svStAim(); if(!L){ p.aim=null; p.g.visible=false; return r; } const gx=Math.floor(L.x/S), gz=Math.floor(L.z/S), near=Math.hypot(L.x-P.pos.x,L.z-P.pos.z)<0.8;
    const ok=!near&&inB(gx,gz)&&grid[gz][gx]==='.'&&!SVBM.byCell.has(svCellKey(gx,gz))&&svFrCellOk(gx,gz);
    p.aim={gx,gz,ax:p.ax,ok,x:L.x,z:L.z,free:1}; p.g.visible=true; p.g.position.set(L.x,0,L.z); p.g.rotation.y=p.ax===1?0:Math.PI/2;
    if(ok!==p.okWas){ p.okWas=ok; p.g.traverse(o=>{ if(o.isMesh) o.material=svStGhostMat(ok); }); } return r; }; }
{ const d0=svStPlaceDo; svStPlaceDo=function(){ const p=SVST.place; if(p&&p.kind!=='bench'&&p.aim&&p.aim.ok&&p.aim.free) SVFR.next={x:p.aim.x,z:p.aim.z}; try{ return d0.apply(this,arguments); } finally{ SVFR.next=null; } }; }
/* salvar e cooperativo */
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ if(d){ d.pfree=SVBM.pieces.filter(p=>p.fx!=null&&!p.city).map(p=>[p.gx,p.gz,Math.round(p.fx*100),Math.round(p.fz*100)]); d.rsBed=SVRS.key; } }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ SVRS.loading=true; let r; try{ r=l0.apply(this,arguments); } finally{ SVRS.loading=false; }
    try{ for(const [gx,gz,x,z] of (d&&d.pfree)||[]){ const p=SVBM.byCell.get(svCellKey(gx,gz)); if(p&&SVFR.types.has(p.t)) svFrSet(p,x/100,z/100); } SVRS.key=d&&d.rsBed||null; }catch(e){ console.warn('[Bunker] continuar: peças soltas',e); } return r; }; }
svCoRecv('svpf',a=>{ const p=SVBM.byCell.get(svCellKey(a[0]|0,a[1]|0)); if(p&&SVFR.types.has(p.t)) svFrSet(p,(+a[2]||0)/100,(+a[3]||0)/100); });
{ const lg=svCoLog; svCoLog=function(t,a){ if(t==='svpf'){ const k='P'+(a[0]|0)+','+(a[1]|0); SVCO.log.delete(k); SVCO.log.set(k,[t].concat(a)); return; } return lg.apply(this,arguments); }; }

/* ---------------- cama = base: mapa, bússola e renascer ---------------- */
const SVRS={key:null,loading:false,el:null,busy:false};
function svRsBed(){ let p=SVRS.key?SVBM.byCell.get(SVRS.key):null; if(p&&p.t==='bed'&&SVBM.pieces.includes(p)) return p;
  if(!NET.mode){ p=SVBM.pieces.find(q=>q.t==='bed'&&!q.city)||null; SVRS.key=p?svCellKey(p.gx,p.gz):null; return p; } return null; }
function svRsMark(c,x,y,s){ c.save(); c.translate(x,y); c.scale(s,s); c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.arc(1.5,2,12,0,7); c.fill();
  c.fillStyle='#3a8a4a'; c.beginPath(); c.arc(0,0,12,0,7); c.fill(); c.strokeStyle='#fff'; c.lineWidth=2.4; c.stroke();
  c.fillStyle='#fff'; c.fillRect(-7,-1,14,5); c.fillRect(-7,-5,4,4); c.fillRect(-7,4,2,3); c.fillRect(5,4,2,3); c.restore(); }
{ const d0=svMpDraw; svMpDraw=function(){ const r=d0.apply(this,arguments); try{ const b=svRsBed(); if(b&&SVMP.cx){ const c=SVMP.cx, R=SVMPR, [x,y]=svMpW2C(svFrX(b),svFrZ(b));
      c.save(); c.beginPath(); c.rect(R.x,R.y,R.w,R.h); c.clip(); svRsMark(c,x,y,1.15); c.font='bold 13px "Special Elite",monospace'; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='rgba(255,250,235,.9)'; c.strokeText('BASE',x,y+28); c.fillStyle='#1e4a28'; c.fillText('BASE',x,y+28); c.restore();
      if(SVMP.tex) SVMP.tex.needsUpdate=true; } }catch(e){} return r; }; }
{ const m0=svMpMini; svMpMini=function(){ const r=m0.apply(this,arguments); try{ const el=SVMP.mini, b=svRsBed(); if(!el||!b||!el.classList.contains('sv-on')) return r;
      const c=el.getContext('2d'), N=168, px=SVMPPX, span=N/1.6*px, k=N/span, pu=(P.pos.x/S-SV.OX)*px, pv=(P.pos.z/S)*px; let x=((svFrX(b)/S-SV.OX)*px-pu)*k+N/2, y=((svFrZ(b)/S)*px-pv)*k+N/2;
      const dx=x-N/2, dy=y-N/2, d=Math.hypot(dx,dy); if(d>N/2-12){ x=N/2+dx/d*(N/2-12); y=N/2+dy/d*(N/2-12); } svRsMark(c,x,y,0.6); }catch(e){} return r; }; }
{ const m0=svxMarkers; svxMarkers=function(){ const M=m0.apply(this,arguments); try{ const b=svRsBed(); if(b) M.push({x:svFrX(b),z:svFrZ(b),c:'#6ad88a',g:'▣',lab:0}); }catch(e){} return M; }; }
/* renascer na cama: perde tudo */
v9Css(`#svrs{position:fixed;inset:0;z-index:60;background:#000;opacity:0;pointer-events:none;transition:opacity .9s ease;display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 18px Rajdhani,"Special Elite",sans-serif;color:#b8ae98;letter-spacing:.22em;text-align:center}
#svrs b{font-size:46px;letter-spacing:.35em;color:#c8302a;margin-bottom:14px}#svrs i{font-style:normal;font-size:14px;color:#7a7060;letter-spacing:.12em;margin-top:10px}`);
function svRsSpot(b){ const x=svFrX(b), z=svFrZ(b);
  for(const r of [1.35,1.9,2.6]) for(let i=0;i<12;i++){ const a=i/12*Math.PI*2, qx=x+Math.cos(a)*r, qz=z+Math.sin(a)*r, gx=Math.floor(qx/S), gz=Math.floor(qz/S); if(!inB(gx,gz)||grid[gz][gx]!=='.') continue;
    if(propBoxes.some(q=>q.on!==false&&qx>q.x0-0.3&&qx<q.x1+0.3&&qz>q.z0-0.3&&qz<q.z1+0.3)) continue; const B=CELLBOX.get(gz*MW+gx); if(B){ const L=Array.isArray(B[0])?B:[B]; if(L.some(q=>qx>q[0]-0.3&&qx<q[2]+0.3&&qz>q[1]-0.3&&qz<q[3]+0.3)) continue; } return [qx,qz]; }
  return [x+1.2,z]; }
function svRsWipe(){ try{ svBagReset(); }catch(e){} Wp.inv=[]; Wp.cur=0; Wp.knifeOut=false; Wp.reloading=false; try{ setGunModel(); }catch(e){} try{ SVH.cd=0; SVH.fists=false; svHandsHud(); }catch(e){}
  try{ svAmmoSync(); }catch(e){} try{ SVSK.sk={}; SVSK.pts=0; SVSK.xp=0; SVSK.lv=0; SVSK.sess={}; svSkApply(); if(SVSK.open) svSkDraw(); }catch(e){}
  try{ SVW.wounds=[]; SVW.infected=false; SVW.inf=0; SVW.warned={}; svWoundHud(); }catch(e){} try{ SVN.fome=Math.max(SVN.fome,45); SVN.sede=Math.max(SVN.sede,45); svNeedHud(); }catch(e){}
  try{ if(typeof SVI!=='undefined'&&SVI.open) svInvClose(); }catch(e){} try{ if(typeof SVMP!=='undefined'&&SVMP.on) svMpClose&&svMpClose(); }catch(e){} }
function svRsRespawn(b){ if(SVRS.busy) return; SVRS.busy=true; const [x,z]=svRsSpot(b);
  svRsWipe(); P.down=0; P.bleed=0; P.maxHp=P.maxHp||100; P.hp=Math.round(P.maxHp*0.55); P.lastHit=G.t; P.y=0; P.vy=0; try{ resetMotion(); }catch(e){} P.pos.set(x,0,z); P.yaw=Math.atan2(x-svFrX(b),z-svFrZ(b))+Math.PI;
  /* os zumbis que estavam em cima da base voltam a vagar longe */
  if(NET.mode!=='client') try{ for(const zz of zombies.slice()){ if(zz.dead) continue; if(Math.hypot(zz.pos.x-x,zz.pos.z-z)<22){ SVP.pop.push(svPopOf(zz)); removeZombie(zz); } } }catch(e){}
  if(!NET.mode){ SVDN.h+=2; while(SVDN.h>=24){ SVDN.h-=24; SVDN.day++; } }
  let el=SVRS.el; if(!el||!el.isConnected){ el=SVRS.el=v9El('div',''); el.id='svrs'; document.body.appendChild(el); }
  el.innerHTML='<b>VOCÊ MORREU</b>Tudo o que você carregava ficou para trás<i>mochila · armas · habilidades</i>'; el.style.opacity='1';
  setTimeout(()=>{ el.style.opacity='0'; banner('DE VOLTA À BASE','Você acordou na sua cama sem nada. Recomece do zero.','red'); try{ Snd.heart(); }catch(e){} SVRS.busy=false; try{ svSave(true); }catch(e){} },2600);}
{ const d0=v9BeforeDeath; v9BeforeDeath=function(){ const r=d0.apply(this,arguments); if(r) return r;
    if(CUR==='surv'&&!NET.mode&&(G.state==='playing'||G.state==='paused')){ const b=svRsBed(); if(b){ P.hp=1; svRsRespawn(b); return true; } } return r; }; }
/* cooperativo: quem sangrou até morrer acorda na própria cama */
v9On('frame',()=>{ if(CUR!=='surv'||!NET.mode||P.down!==2||SVRS.busy) return; const b=svRsBed(); if(b) svRsRespawn(b); });
v9On('reset',()=>{ SVRS.busy=false; if(SVRS.el) SVRS.el.style.opacity='0'; });
{ const b0=svBegin; svBegin=function(){ if(!SVRS.loading) SVRS.key=null; return b0.apply(this,arguments); }; }
CMDS.sv_base2={d:'sv_base2 · onde está a sua base (cama) e as peças soltas da grade',f:()=>{ const b=svRsBed(); cprint(b?`Base: cama em ${svFrX(b).toFixed(1)}, ${svFrZ(b).toFixed(1)} (célula ${b.gx},${b.gz})`:'Sem base: monte uma cama.','ok'); cprint('Peças soltas: '+SVBM.pieces.filter(p=>p.fx!=null).length); }};
CMDS.sv_morrer={cheat:1,d:'sv_morrer · morre de verdade (teste do renascer na cama)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } P.hp=1; hurtPlayer(9999); }};
