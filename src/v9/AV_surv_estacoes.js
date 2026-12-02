/* ================= v9 · SOBREVIVÊNCIA: MOVER BANCADA, FOGUEIRA E CAMA; PEÇA QUEBRADA DEVOLVE MATERIAL (AV) =================
   · bancada: tocar E abre a fabricação; SEGURAR E desmonta e guarda na mochila (ocupa um espaço). Usar o item na mochila
     (ou a roda Q) mostra a bancada fantasma: mire no chão, R ou a rodinha do mouse giram, clique (ou E) monta, botão direito cancela
   · fabricar uma bancada nova também entra nesse modo (antes ela aparecia sozinha na frente)
   · fogueira apagada e cama: segurar E guarda (a lenha que estava na fogueira vai junto); usar o item põe de novo pela grade
   · lamparina e gerador já guardavam segurando E (A3/A4)
   · bancada tem vida: golpes de arma branca e explosões quebram; quebrada solta pedaços e larga no chão parte do material
     que foi usado para montar (40–70% de cada). Toda peça construída que quebra (parede, porta, cerca, barricada, fogueira…)
     também larga parte do material e voa em pedaços
   Console: sv_bancada2 (dá uma bancada desmontada) */
const SVST={place:null,el:null,boxes:[],t:0};
Object.assign(SVIT,{
  bancada:{n:'Bancada de trabalho',cat:'util',kg:18,st:1,d:'Desmontada. Use para montar no chão (mire, R gira, clique monta). Perto dela, K mostra as receitas de armas, munição e mais.',use:{t:0,v:'Montando'}},
  fogueira_m:{n:'Fogueira (guardada)',cat:'util',kg:6,st:1,d:'Pedras e lenha de uma fogueira. Use para montar de novo (pela grade, como no modo construir).',use:{t:0,v:'Montando'}},
  cama_m:{n:'Cama (desmontada)',cat:'util',kg:12,st:1,d:'Estrado e colchão. Use para montar de novo (pela grade).',use:{t:0,v:'Montando'}}
});
{ const ic=svIcon; svIcon=function(it){ const id=it&&it.id; if(id==='fogueira_m'||id==='cama_m'){ const S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">';
      return S0+(id==='fogueira_m'?'<ellipse cx="24" cy="36" rx="15" ry="5" fill="#5a524a" stroke="#1a1612" stroke-width="2"/><path d="M14 33l20-8M14 25l20 8" stroke="#8a6038" stroke-width="4"/><path d="M24 26c-6-6 2-10 0-16 6 4 7 10 3 16z" fill="#e8743a" stroke="#1a1612" stroke-width="1.5"/>'
        :'<rect x="6" y="22" width="36" height="10" rx="2" fill="#a87a4a" stroke="#1a1612" stroke-width="2"/><rect x="8" y="16" width="32" height="7" rx="3" fill="#d8d0c0" stroke="#1a1612" stroke-width="2"/><rect x="8" y="14" width="9" height="5" rx="2" fill="#f0ece0" stroke="#1a1612" stroke-width="1.5"/><path d="M9 32v6M39 32v6" stroke="#6a4a2a" stroke-width="3"/>')+'</svg>'; }
    return ic.apply(this,arguments); }; }
{ const r0=svRar; svRar=function(it){ if(it&&(it.id==='bancada'||it.id==='fogueira_m'||it.id==='cama_m')) return 'incomum'; return r0.apply(this,arguments); }; }

/* ---------------- bancada: tocar abre, segurar guarda; tem vida ---------------- */
function svStBenchIt(b){ if(!b||!b.it) return; b.hp=b.hp!=null?b.hp:520; b.max=520; b.ht=0; b.took=0; const it=b.it;
  it.hold=true; it.text=()=>{ if(b.ht>0.25&&!b.took) return `Desmontando a bancada… ${Math.min(100,Math.round((b.ht-0.25)/0.6*100))}%`; return `${PRESS} para usar a bancada · ${HOLD} para desmontar e levar`+(b.hp<b.max*0.6?` · ${Math.round(b.hp/b.max*100)}%`:''); };
  it.holdUse=dt=>{ b.ht+=dt; if(b.ht>=0.85&&!b.took){ b.took=1; svStBenchTake(b); } }; svStBoxes(); }
function svStBenchTake(b){ if(svBagAdd({id:'bancada',q:1})<1){ toast('A mochila está cheia: libere um espaço para levar a bancada.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  svStBenchRemove(b); try{ Snd.sample('wood_break',{vol:0.35,rate:1.5}); Snd.place(); }catch(e){} toast('Bancada desmontada e guardada na mochila.'); try{ if(typeof SVI!=='undefined'&&SVI.open) svInvDraw(); }catch(e){} }
function svStBenchRemove(b){ MAPG.surv.remove(b.mesh); const i=interacts.indexOf(b.it); if(i>=0) interacts.splice(i,1); const j=SVBN.list.indexOf(b); if(j>=0) SVBN.list.splice(j,1); svStBoxes(); }
{ const ba=svBenchAt; svBenchAt=function(){ const b=ba.apply(this,arguments); try{ svStBenchIt(b); }catch(e){} return b; }; }
/* receita nova: vai para a mochila e já abre o modo de montar */
svBenchPlace=function(){ const it={id:'bancada',q:1}; if(svBagAdd(it)<1){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); svBenchAt(P.pos.x+fx*1.6,P.pos.z+fz*1.6,Math.atan2(fx,fz)); banner('Bancada montada','A mochila estava cheia: ficou aqui na frente',''); return; }
  const o=SVB.items.find(q=>q.id==='bancada'); banner('Bancada pronta','Mire no chão e clique para montar · R gira',''); setTimeout(()=>{ try{ if(o&&SVB.items.includes(o)) svStPlaceStart(o); }catch(e){} },60); };
/* colisão da bancada (caixa girada vira a caixa que a envolve, um pouco menor) */
function svStBoxes(){ for(const q of SVST.boxes){ const i=propBoxes.indexOf(q); if(i>=0) propBoxes.splice(i,1); } SVST.boxes=[]; if(CUR!=='surv') return;
  for(const b of SVBN.list){ const c=Math.abs(Math.cos(b.ry)), s=Math.abs(Math.sin(b.ry)), hw=0.9*c+0.4*s, hd=0.9*s+0.4*c; const q={x0:b.x-hw*0.85,x1:b.x+hw*0.85,z0:b.z-hd*0.85,z1:b.z+hd*0.85,on:true}; propBoxes.push(q); SVST.boxes.push(q); } }
/* golpe na bancada (sem zumbi na frente) */
function svStBenchAhead(r){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let best=null, bd=r;
  for(const b of SVBN.list){ const dx=b.x-P.pos.x, dz=b.z-P.pos.z, d=Math.hypot(dx,dz)-0.55; if(d>bd) continue; if((dx*fx+dz*fz)/(Math.hypot(dx,dz)||1)<0.55) continue; bd=d; best=b; } return best; }
function svStZombieAhead(r){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); for(const z of zombies){ if(z.dead) continue; const dx=z.pos.x-P.pos.x, dz=z.pos.z-P.pos.z, d=Math.hypot(dx,dz); if(d<r+0.6&&(dx*fx+dz*fz)/(d||1)>0.4) return true; } return false; }
function svStBenchHit(b,dmg){ b.hp-=dmg; try{ Snd.sample('wood_break',{vol:0.6,rate:1.2+Math.random()*0.3,x:b.x,z:b.z,range:30}); emit('wood',b.x,0.9,b.z,6,2.6,0.6,9); shake(0.08); svNoise(P.pos.x,P.pos.z,16); }catch(e){}
  if(b.hp>0){ if(b.hp<b.max*0.5&&!b.warn){ b.warn=1; toast(`Bancada: ${Math.round(b.hp/b.max*100)}%. Mais uns golpes e ela quebra.`,{bad:true}); } return; }
  svStBenchRemove(b); svStDrop(b.x,b.z,[['madeira',4],['sucata',4],['pregos',6]]); svStChunks(b.x,0.6,b.z,[0x8a6a48,0x7a5a3a,0x5a5a56],7,'wood'); banner('Bancada quebrada','Parte do material ficou no chão','red'); }
{ const s0=svStrike; svStrike=function(){ if(CUR==='surv'&&!SVH.wOnly) try{ const M=SVB.melee?SVMEL[SVB.melee.id]:null, reach=(M?1.75+M.reach:SVPUNCH.reach)+0.1, b=svStBenchAhead(reach);
      if(b&&!svStZombieAhead(reach)){ svStBenchHit(b,M?55*M.dmg*(SVB.melee.id==='machado'||SVB.melee.id==='marreta'?1.5:1):12); if(M&&SVB.melee){ SVB.melee.dur-=1; if(SVB.melee.dur<=0){ banner(M.n+' quebrou','Voltou para os punhos','red'); SVB.melee=null; } try{ svHandsHud(); }catch(e){} } return true; } }catch(e){ console.warn('[Bunker] golpe na bancada',e); }
    return s0.apply(this,arguments); }; }
{ const ex=explode; explode=function(p,radius){ const r=ex.apply(this,arguments); if(CUR==='surv'&&p) for(const b of SVBN.list.slice()){ const d=Math.hypot(b.x-p.x,b.z-p.z), R=(radius||3)+1.5; if(d<R) svStBenchHit(b,900*(1-d/R)+150); } return r; }; }

/* ---------------- material e pedaços quando algo construído quebra ---------------- */
function svStDrop(x,z,cost){ const out=[]; for(const [id0,q] of cost){ const id=Array.isArray(id0)?id0[0]:id0; const n=Math.max(out.length?0:1,Math.round(q*(0.4+Math.random()*0.3))); if(n>0&&SVIT[id]) out.push({id,q:n}); }
  if(!out.length) return null; let p=null; try{ p=svPileAt(x,z,'escombros'); for(const it of out) svStackIn(p.items,it); }catch(e){ return null; } return p; }
function svStChunks(x,y,z,cols,n,sf){ if(typeof svDbSpawn!=='function') return []; const R=Math.random, L=[];
  for(let i=0;i<n;i++){ const c=cols[i%cols.length]; L.push(svDbSpawn({x:x+(R()-0.5)*0.8,y:y+R()*0.6,z:z+(R()-0.5)*0.8,sx:0.2+R()*0.6,sy:0.06+R()*0.25,sz:0.15+R()*0.4,ry:R()*6.28,rx:(R()-0.5),cp:c,cc:new THREE.Color(c).multiplyScalar(0.72).getHex(),
    vx:(R()-0.5)*3,vy:1.5+R()*2.5,vz:(R()-0.5)*3,wx:(R()-0.5)*8,wy:(R()-0.5)*6,wz:(R()-0.5)*8,den:sf==='wood'?650:1500,sf})); } return L; }
{ const dm=svDamagePiece; svDamagePiece=function(p,d){ const had=p&&SVBM.pieces.includes(p)&&(p.hp-d)<=0; const r=dm.apply(this,arguments);
    if(had&&CUR==='surv'&&!SVBM.pieces.includes(p)) try{ const x=(p.gx+0.5)*S, z=(p.gz+0.5)*S, D=SVPC[p.t], T=p.tier|0, col=T===0?0x9a7048:T===1?0x8a9096:0xb87a5a;
      if(p.city) svStDrop(x,z,[['madeira',2],['pregos',3]]); else if(D&&D.cost) svStDrop(x,z,D.cost[Math.min(T,D.cost.length-1)]);
      if(p.t==='door'&&typeof svDbSpawn==='function'){ const ax=p.ax===1, R=Math.random, dx=x-P.pos.x, dz=z-P.pos.z, l=Math.hypot(dx,dz)||1; svDbSpawn({x,y:1.12,z,sx:ax?1.1:0.05,sy:2.18,sz:ax?0.05:1.1,cp:p.city?SVDR_COL[(p.b*7+3)%SVDR_COL.length]:col,cc:0x6a4a2a,vx:dx/l*2.5,vy:0.8,vz:dz/l*2.5,wx:(R()-0.5)*3,wy:(R()-0.5)*2,wz:(R()-0.5)*3,den:500,sf:'wood'}); svStChunks(x,0.8,z,[col],3,'wood'); }
      else svStChunks(x,p.t==='fence'||p.t==='wire'||p.t==='spike'?0.4:1.0,z,[col],p.t==='wall'?8:5,T===0?'wood':'chip'); }catch(e){ console.warn('[Bunker] peça quebrada',e); }
    return r; }; }

/* ---------------- fogueira e cama: segurar E guarda ---------------- */
{ const pi=svPcInit; svPcInit=function(p){ const r=pi.apply(this,arguments); try{ if(p&&(p.t==='fire'||p.t==='bed')&&p.it) svStPieceIt(p); }catch(e){ console.warn('[Bunker] guardar peça',e); } return r; }; }
function svStPieceIt(p){ const it=p.it, hd=Object.getOwnPropertyDescriptor(it,'hold'), h0=()=>hd?(hd.get?hd.get.call(it):!!hd.value):false, t0=it.text, u0=it.use, hu0=it.holdUse; p.sht=0; p.stook=0;
  const can=()=>p.t==='bed'||!(p.svx&&p.svx.on);
  Object.defineProperty(it,'hold',{get(){ return can()||h0(); },configurable:true});
  it.text=()=>{ if(p.sht>0.25&&!p.stook) return `Guardando… ${Math.min(100,Math.round((p.sht-0.25)/0.6*100))}%`; return t0()+(can()?` · ${HOLD} para guardar`:''); };
  it.holdUse=dt=>{ if(!can()){ if(hu0) hu0(dt); return; } p.sht+=dt; if(p.sht>=0.85&&!p.stook){ p.stook=1; svStPieceTake(p); } };
  p.stTap=()=>{ if(u0) u0(); }; }
function svStPieceTake(p){ const id=p.t==='fire'?'fogueira_m':'cama_m', it={id,q:1,tier:p.tier|0,hp:Math.round(p.hp),max:p.max}; if(p.svx) it.f=+(p.svx.f||0).toFixed(2);
  if(svBagAdd(it)<1){ toast('A mochila está cheia.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  svRemovePiece(p,false); try{ Snd.place(); }catch(e){} toast(p.t==='fire'?'Fogueira guardada.':'Cama desmontada e guardada.'); }
v9On('frame',()=>{ if(CUR!=='surv') return; if(!IN.use){ for(const p of SVBM.pieces){ if(p.sht>0){ if(p.sht<0.25&&!p.stook&&p.stTap) try{ p.stTap(); }catch(e){} p.sht=0; p.stook=0; } }
    for(const b of SVBN.list){ if(b.ht>0){ if(b.ht<0.25&&!b.took) try{ svCraftOpen(); }catch(e){} b.ht=0; b.took=0; } } } });

/* ---------------- modo de montar (fantasma) ---------------- */
function svStGhostMat(ok){ const m=typeof svLpMats==='function'?svLpMats():null; return m?(ok?m.ok:m.bad):new THREE.MeshBasicMaterial({color:ok?0x8ad06a:0xd05a3a,transparent:true,opacity:0.45,depthWrite:false}); }
function svStPlaceStart(it){ if(CUR!=='surv'||SVST.place) return; try{ if(typeof SVI!=='undefined'&&SVI.open) setTimeout(()=>{ try{ svInvClose(); }catch(e){} },0); if(SVCR.open) setTimeout(()=>{ try{ svCraftClose(); }catch(e){} },0); }catch(e){}
  const kind=it.id==='bancada'?'bench':it.id==='fogueira_m'?'fire':'bed'; let g;
  if(kind==='bench') g=svBenchMesh(); else { const pp={t:kind,tier:it.tier|0,gx:0,gz:0,ax:1,hp:1,max:1,open:false,svx:{f:it.f||0,on:0}}; g=svPieceMesh(pp); g.position.set(0,0,0); }
  g.traverse(o=>{ if(o.isMesh){ o.material=svStGhostMat(true); o.castShadow=false; } }); MAPG.surv.add(g);
  SVST.place={it,kind,g,ry:Math.atan2(-Math.sin(P.yaw),-Math.cos(P.yaw)),ax:1,aim:null,okWas:true};
  let el=SVST.el; if(!el){ el=SVST.el=v9El('div',''); el.id='svsthint'; el.className='svzph'; document.body.appendChild(el); } el.style.display=''; }
function svStPlaceEnd(){ const p=SVST.place; if(!p) return; MAPG.surv.remove(p.g); SVST.place=null; if(SVST.el) SVST.el.style.display='none'; }
function svStBenchFree(x,z,ry){ const c=Math.cos(ry), s=Math.sin(ry); for(const [a,b] of [[-0.85,-0.36],[0.85,-0.36],[-0.85,0.36],[0.85,0.36],[0,0]]){ const wx=x+a*c+b*s, wz=z-a*s+b*c; if(at(Math.floor(wx/S),Math.floor(wz/S))!=='.') return false;
    const B=CELLBOX.get(Math.floor(wz/S)*MW+Math.floor(wx/S)); if(B){ const L=Array.isArray(B[0])?B:[B]; if(L.some(q=>wx>q[0]-0.05&&wx<q[2]+0.05&&wz>q[1]-0.05&&wz<q[3]+0.05)) return false; } }
  for(const q of SVBN.list) if(Math.hypot(q.x-x,q.z-z)<1.5) return false; return true; }
/* mira no chão: até 4,2 m, sem parede no meio */
const _stD=new THREE.Vector3();
function svStAim(){ const o=camera.position, d=_stD.set(0,0,-1).applyQuaternion(camera.quaternion); if(d.y>-0.06) return null; const t=-o.y/d.y; if(t>4.2) return null;
  let tw=t; try{ tw=rayWall({x:o.x,y:o.y,z:o.z},d,t); }catch(e){} if(tw<t-0.08&&!(typeof RH!=='undefined'&&RH.kind==='floor')) return null; const x=o.x+d.x*t, z=o.z+d.z*t; return {x,z,ok:at(Math.floor(x/S),Math.floor(z/S))==='.',why:'Aqui não dá.'}; }
function svStPlaceTick(){ const p=SVST.place; if(!p) return; if(CUR!=='surv'||G.state!=='playing'||P.down||!SVB.items.includes(p.it)){ svStPlaceEnd(); return; }
  let a=null, why='';
  if(p.kind==='bench'){ const L=svStAim(); if(L){ a={x:L.x,y:0,z:L.z,ok:L.ok}; if(Math.hypot(a.x-P.pos.x,a.z-P.pos.z)<1.1){ a.ok=false; why='Muito perto de você.'; } else if(!svStBenchFree(a.x,a.z,p.ry)){ a.ok=false; why='Sem espaço aqui (gire com R ou procure outro lugar).'; } else if(!a.ok) why=L.why||'Aqui não dá.'; }
    if(a){ p.g.position.set(a.x,0,a.z); p.g.rotation.y=p.ry; } }
  else { const A=svAim(), ok=svCanPlace(A.bx,A.bz); a={gx:A.bx,gz:A.bz,ax:SVST.place.ax,ok,x:(A.bx+0.5)*S,z:(A.bz+0.5)*S}; if(!ok) why='Aqui não dá (precisa de chão livre).';
    p.g.position.set(a.x,0,a.z); p.g.rotation.y=a.ax===1?0:Math.PI/2; }
  p.aim=a; p.g.visible=!!a; if(a&&a.ok!==p.okWas){ p.okWas=a.ok; p.g.traverse(o=>{ if(o.isMesh) o.material=svStGhostMat(a.ok); }); }
  const nm=p.kind==='bench'?'a bancada':p.kind==='fire'?'a fogueira':'a cama';
  if(SVST.el) SVST.el.innerHTML=`<b>Clique</b> ou <b>E</b>: montar ${nm} · <b>R</b> ou rodinha: girar · <b>botão direito</b>: cancelar<i>${a?why:'Mire no chão, mais perto.'}</i>`; }
function svStPlaceDo(){ const p=SVST.place; if(!p) return; const a=p.aim; if(!a||!a.ok){ try{ Snd.ui('deny'); }catch(e){} return; } const it=p.it, i=SVB.items.indexOf(it); if(i<0){ svStPlaceEnd(); return; }
  if((it.q||1)>1) it.q--; else SVB.items.splice(i,1); svStPlaceEnd();
  if(p.kind==='bench'){ const b=svBenchAt(a.x,a.z,p.ry); if(it.hp!=null) b.hp=it.hp; try{ Snd.repair?Snd.repair(0,a.x,a.z):Snd.place(); }catch(e){} toast('Bancada montada. Segure E nela para desmontar e levar.'); }
  else { const q=svPlace(p.kind,a.gx,a.gz,a.ax); if(q){ q.tier=it.tier|0; q.max=it.max||q.max; q.hp=Math.min(q.max,it.hp!=null?it.hp:q.max); if(q.tier) svPieceRedraw(q); svPieceTint(q); if(q.svx&&it.f!=null){ q.svx.f=it.f; try{ svPcRefresh(q); }catch(e){} } } }
  try{ if(typeof SVI!=='undefined'&&SVI.open) svInvDraw(); }catch(e){} }
{ const us=svUseStart; svUseStart=function(it){ if(it&&(it.id==='bancada'||it.id==='fogueira_m'||it.id==='cama_m')){ svStPlaceStart(it); return; } return us.apply(this,arguments); }; }
addEventListener('mousedown',e=>{ if(!SVST.place||(typeof SVI!=='undefined'&&SVI.open)) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.button===2) svStPlaceEnd(); else if(e.button===0) svStPlaceDo(); },true);
addEventListener('keydown',e=>{ if(!SVST.place||e.repeat) return; if(e.code==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); svStPlaceEnd(); }
  else if(e.code==='KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); svStPlaceDo(); }
  else if(e.code==='KeyR'){ e.preventDefault(); e.stopImmediatePropagation(); const p=SVST.place; if(p.kind==='bench') p.ry+=Math.PI/8; else p.ax=p.ax===1?2:1; } },true);
addEventListener('wheel',e=>{ if(!SVST.place) return; e.stopImmediatePropagation(); const p=SVST.place; if(p.kind==='bench') p.ry+=Math.sign(e.deltaY||1)*Math.PI/16; else if(Math.abs(e.deltaY)>20) p.ax=p.ax===1?2:1; },{capture:true,passive:true});
{ const up=updatePlayer; updatePlayer=function(dt){ if(SVST.place){ IN.fire=false; IN.edges.delete('fire'); IN.edges.delete('knife'); IN.edges.delete('use'); IN.edges.delete('reload'); } return up.apply(this,arguments); }; }
{ const a0=svAttack; svAttack=function(){ if(SVST.place) return; return a0.apply(this,arguments); }; }
v9On('frame',()=>{ if(SVST.place) try{ svStPlaceTick(); }catch(e){ console.warn('[Bunker] montar',e); svStPlaceEnd(); } });
v9On('always',()=>{ if(CUR!=='surv'){ if(SVST.place) svStPlaceEnd(); if(SVST.boxes.length) svStBoxes(); } });
{ const bc=svBenchClear; svBenchClear=function(){ const r=bc.apply(this,arguments); svStBoxes(); return r; }; }
{ const th=svTipHtml; svTipHtml=function(it){ let h=th.apply(this,arguments); if(it&&(it.id==='fogueira_m'||it.id==='cama_m'||it.id==='bancada')&&it.hp!=null&&it.max) h+=`<div class="td" style="color:#c8bba6">Estado: ${Math.round(it.hp/it.max*100)}%</div>`; return h; }; }

/* ---------------- salvar a vida das bancadas ---------------- */
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ d.benchHp=SVBN.list.map(b=>Math.round(b.hp!=null?b.hp:520)); }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments); try{ (d&&d.benchHp||[]).forEach((h,i)=>{ const b=SVBN.list[i]; if(b) b.hp=h; }); svStBoxes(); }catch(e){} return r; }; }

CMDS.sv_bancada2={cheat:1,d:'sv_bancada2 · dá uma bancada desmontada (use para montar)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } svBagAdd({id:'bancada',q:1}); cprint('bancada na mochila: use no inventário ou pela roda (Q) para montar'); }};
