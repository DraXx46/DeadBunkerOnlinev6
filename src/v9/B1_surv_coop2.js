/* ============================================================
   B1 · SOBREVIVÊNCIA COOPERATIVA 2 (os amigos se veem de verdade)
   · o amigo usa o mesmo corpo e as mesmas animações da terceira pessoa (AP) e da captura (B0): cada avatar guarda o
     próprio estado do AP/B0 (rp._svS) e a gente troca o estado global antes de animar ele (svRWith)
   · o que o AP precisa e não vinha na rede vai num campo extra do presence (pl[24]): arma/arma branca, combate, ombro,
     deslizar, recarga, troca, golpe, faca, pulo de cerca, pins do mapa
   · na Sobrevivência todo mundo é o Sargento (o único corpo 3D com esqueleto); a variação de roupa do amigo continua
   · contorno branco do amigo atrás da parede (só onde ele está escondido); longe (> 150 m) some da tela: nome e contorno
   · mapa de papel e minimapa: posição dos amigos e os pins deles (cada um marca os seus, todos veem)
   · bússola: amigos perto; painel do time com vida e "caído"; B na Sobrevivência é construir (não dá ping), o ping é
     o botão do meio do mouse
   Console: sv_coop2
   ============================================================ */
const SVR={cur:null,kTP:new Set(['on']),kMC:new Set(['on','data','loading','err','warned']),dTP:null,dMC:null,
  cmbT:0,rl0:1.5,rlWas:false,knT:0,far:150,xr:true,pins:new Map(),team:null,teamT:0};
function svRClone(o,keep){ const r={}; for(const k of Object.keys(o)){ if(keep&&keep.has(k)) continue; const v=o[k];
    r[k]=v&&(v.isVector3||v.isQuaternion)?v.clone():Array.isArray(v)?v.slice():(v&&typeof v==='object'&&!v.isObject3D)?JSON.parse(JSON.stringify(v)):v; } return r; }
/* o estado de quando o módulo carrega é o "novo" (nenhum quadro rodou ainda) */
SVR.dTP=svRClone(SVTP,SVR.kTP); SVR.dTP.J={}; SVR.dTP.prop=null; SVR.dTP.propId=null; SVR.dTP.S=null; SVR.dTP.fake=null;
SVR.dMC=svRClone(SVMC,SVR.kMC);
function svRSwap(st){ for(const [O,S2,keep] of [[SVTP,st.tp,SVR.kTP],[SVMC,st.mc,SVR.kMC]]){ const ks=new Set(Object.keys(O).concat(Object.keys(S2)));
    for(const k of ks){ if(keep.has(k)) continue; const a=O[k]; O[k]=S2[k]; S2[k]=a; } } }
function svRWith(rp,fn){ if(!rp._svS) rp._svS={tp:svRClone(SVR.dTP),mc:svRClone(SVR.dMC)}; const st=rp._svS, T0={rp:TPS.rp,w:TPS.w,sh:TPS.sh};
  svRSwap(st); SVR.cur=rp; TPS.rp=rp;
  try{ return fn(); } finally{ TPS.rp=T0.rp; TPS.w=T0.w; TPS.sh=T0.sh; SVR.cur=null; svRSwap(st); } }
function svRBones(rp){ if(SVR.cur) return; svRWith(rp,()=>svTpBonesPost(rp)); }
/* durante a animação do amigo, o AP acha que ele é o "próprio" */
{ const t0=tpsLive; tpsLive=function(){ if(SVR.cur) return true; return t0.apply(this,arguments); }; }
{ const a0=tpsAvatar; tpsAvatar=function(){ if(SVR.cur) return SVR.cur; return a0.apply(this,arguments); }; }

/* ---------------- o que vai na rede ---------------- */
function svRPl(){ const o={};
  try{ o.w=svTpWeapon(); }catch(e){ o.w=null; }
  o.c=SVR.cmbT>0?1:0; o.sh=SVTP.shT>=0?1:-1;
  try{ if(typeof SLD!=='undefined'&&SLD.on) o.sl=Math.round(clamp(SLD.t/(SLD.dur||1.3),0,1)*100); }catch(e){}
  if(Wp.reloading) o.rl=Math.round(clamp(1-(Wp.reloadT||0)/SVR.rl0,0,1)*100);
  if(Wp.swapT>0) o.sw=Math.round(clamp(Wp.swapT/0.45,0,1)*100);
  try{ const un=typeof svUnarmed==='function'&&svUnarmed(); if(un&&SVH.cd>0&&SVH.dur) o.m=[Math.round(clamp(SVH.t/SVH.dur,0,1)*100),Math.round(clamp(SVH.hitAt/SVH.dur,0.15,0.85)*100),SVH.style||'soco',SVH.back?1:0]; }catch(e){}
  if(SVR.knT>0) o.kn=Math.round((1-clamp(SVR.knT/0.34,0,1))*100);
  try{ if(typeof SVV!=='undefined'&&SVV.on) o.v=[Math.round(clamp(SVV.t/SVV.dur,0,1)*100),SVV.win?1:0]; }catch(e){}
  try{ if(typeof SVMP!=='undefined'&&SVMP.pins.length&&svMpHave()){ o.p=[]; for(const q of SVMP.pins.slice(0,6)) o.p.push(Math.round(q.x*10),Math.round(q.z*10)); } }catch(e){}
  try{ const h=P.maxHp||100; o.hp=Math.round(clamp(P.hp/h,0,1)*100); }catch(e){}
  return o; }
v9On('frame',dt=>{ if(CUR!=='surv') return; dt=dt||0.016;
  const busyF=typeof busy==='function'&&busy(), un=typeof svUnarmed==='function'&&svUnarmed();
  if((P.ads||0)>0.12||IN.ads||(IN.fire&&!busyF&&!un)||Wp.reloading) SVR.cmbT=1.6; else SVR.cmbT=Math.max(0,SVR.cmbT-dt);
  if(Wp.reloading&&!SVR.rlWas) SVR.rl0=Math.max(0.3,Wp.reloadT||1.5); SVR.rlWas=!!Wp.reloading; SVR.knT=Math.max(0,SVR.knT-dt); });
{ const k0=knifeStrike; knifeStrike=function(){ if(CUR==='surv') SVR.knT=0.34; return k0.apply(this,arguments); }; }
/* o presence leva o campo extra (pl[24]) */
{ const n0=netSend; netSend=function(){ const gr=NET.gr; if(gr&&!gr._svR&&typeof gr.presence==='function'){ const p0=gr.presence; gr._svR=1;
      gr.presence=function(msg){ try{ if(CUR==='surv'&&msg&&Array.isArray(msg.pl)) msg.pl[24]=svRPl(); }catch(e){} return p0.apply(this,arguments); }; }
    return n0.apply(this,arguments); }; }
/* na Sobrevivência o corpo do amigo é o Sargento; o extra fica guardado no avatar */
{ const u0=updateRemote; updateRemote=function(p,pl){ if(CUR==='surv'&&Array.isArray(pl)){ pl=pl.slice(); pl[12]='moreira'; }
    const r=u0.call(this,p,pl); try{ const rp=NET.players.get(p.peer); if(rp){ const e=pl&&pl[24]; rp.svE=(e&&typeof e==='object'&&!Array.isArray(e))?e:null; svRPinsIn(rp); } }catch(e){} return r; }; }
{ const s0=remoteShot; remoteShot=function(rp){ const r=s0.apply(this,arguments); if(rp) rp._svFire=(rp._svFire||0)+1; return r; }; }

/* ---------------- animação do amigo ---------------- */
function svRFake(rp,dt){ const E=rp.svE||{}; let vx=0, vz=0, vy=0;
  if(rp._rx!=null&&dt>0){ vx=(rp.x-rp._rx)/dt; vz=(rp.z-rp._rz)/dt; vy=((rp.ty||0)-(rp._ry||0))/dt; if(Math.hypot(vx,vz)>14){ vx=0; vz=0; } }
  rp._rx=rp.x; rp._rz=rp.z; rp._ry=rp.ty||0;
  const f={px:rp.x,pz:rp.z,vx,vz,vy,yaw:rp.yaw||0,pitch:rp.pitch||0,spr:!!rp.sprinting,cr:rp.crouch?1:0,y:Math.max(0,rp.ty||0),ads:rp.ads||0,cmb:!!E.c||(rp.ads||0)>0.1||!!rp.reloading,
    down:rp.down===1,slide:E.sl!=null?E.sl/100:-1,rel:E.rl!=null?E.rl/100:(rp.reloading?0.5:-1),swap:(E.sw||0)/100,kn:(E.kn||0)/100,
    mel:Array.isArray(E.m)?{k:E.m[0]/100,hk:E.m[1]/100,st:String(E.m[2]||'soco'),back:!!E.m[3]}:null,
    w:typeof E.w==='string'?E.w:(rp.w==='knife'?'mel:faca':rp.w||'fists')};
  if(Array.isArray(E.v)){ f.vault=E.v[0]/100; f.win=E.v[1]?1:0; }
  if(f.w&&f.w.indexOf('mel:')!==0&&f.w!=='fists'&&!WEAPONS[f.w]) f.w='fists';
  return f; }
function svRAnim(rp,dt){ svRWith(rp,()=>{ SVTP.fake=svRFake(rp,dt); SVTP.shT=rp.svE&&rp.svE.sh<0?-1:1;
    if(rp._svFire){ const J=SVTP.J; J.rk=J.rk||{x:0,v:0}; J.rkr=J.rkr||{x:0,v:0}; J.rk.v+=6; J.rkr.v+=6; rp._svFire=0; }
    try{ svTpBody(dt); } finally{ SVTP.fake=null; } });
  rp.g.visible=rp.down!==2; }
{ const a0=animAvatar; animAvatar=function(rp,dt){
    if(SVR.cur===rp||!(CUR==='surv'&&SVTP.on&&rp&&rp.peer&&rp.peer!=='_tps'&&rp.parts&&rp.x!=null)) return a0.apply(this,arguments);
    const far=Math.hypot(rp.x-P.pos.x,rp.z-P.pos.z)>SVR.far*1.4;
    if(far){ rp.g.visible=false; return; }
    try{ svRAnim(rp,Math.min(0.05,dt||0.016)); }catch(e){ if(!SVR.warned){ SVR.warned=1; console.warn('[Bunker] cooperativo: animação do amigo',e); } return a0.apply(this,arguments); } }; }
/* quem sai da sala leva o objeto da mão junto */
{ const r0=removeRemote; removeRemote=function(peer){ const rp=NET.players.get(peer); try{ if(rp&&rp._svS&&rp._svS.tp.prop&&rp._svS.tp.prop.parent) rp._svS.tp.prop.parent.remove(rp._svS.tp.prop); }catch(e){} try{ svRXrDrop(rp); }catch(e){} SVR.pins.delete(peer); return r0.apply(this,arguments); }; }

/* ---------------- contorno através da parede ---------------- */
const SVRX={skin:null,stat:null};
function svRXrMat(skin){ return new THREE.ShaderMaterial({skinning:skin,transparent:true,depthWrite:false,depthTest:true,depthFunc:THREE.GreaterDepth,side:THREE.FrontSide,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,uniforms:{uA:{value:0.6},uC:{value:new THREE.Color(0xffffff)}},
  vertexShader:'#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN; varying vec3 vV;\nvoid main(){\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <beginnormal_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvN=normalize(transformedNormal); vV=normalize(-mvPosition.xyz); }',
  fragmentShader:'uniform float uA; uniform vec3 uC; varying vec3 vN; varying vec3 vV; void main(){ float r=1.0-abs(dot(normalize(vN),normalize(vV))); r=pow(r,2.2); gl_FragColor=vec4(uC,uA*(0.03+0.97*r)); }'}); }
function svRXrDrop(rp){ if(!rp||!rp._xr) return; for(const m of rp._xr.list) if(m.parent) m.parent.remove(m); rp._xr=null; }
function svRXrBuild(rp){ svRXrDrop(rp); if(!rp.body) return; if(!SVRX.skin){ SVRX.skin=svRXrMat(true); SVRX.stat=svRXrMat(false); }
  const list=[], src=[]; rp.body.traverse(o=>{ if(o.isMesh&&o.geometry&&!o.userData.svXr) src.push(o); });
  const skinned=src.filter(o=>o.isSkinnedMesh); const use=skinned.length?skinned:src.filter(o=>o.visible);
  for(const o of use){ let m; if(o.isSkinnedMesh){ m=new THREE.SkinnedMesh(o.geometry,SVRX.skin); m.bindMode=o.bindMode; m.bind(o.skeleton,o.bindMatrix); } else m=new THREE.Mesh(o.geometry,SVRX.stat);
    m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.renderOrder=990; m.frustumCulled=false; m.castShadow=false; m.receiveShadow=false; m.userData.svXr=1; o.parent.add(m); list.push(m); }
  rp._xr={body:rp.body,list}; }
function svRXrFrame(rp){ const d=Math.hypot(rp.x-P.pos.x,rp.z-P.pos.z), want=SVR.xr&&CUR==='surv'&&G.state==='playing'&&rp.down!==2&&rp.g.visible&&d<SVR.far;
  if(!want){ if(rp._xr) for(const m of rp._xr.list) m.visible=false; return; }
  if(!rp._xr||rp._xr.body!==rp.body) svRXrBuild(rp); for(const m of rp._xr.list) m.visible=true;
  /* perto o contorno some aos poucos (a parede está ali mesmo); longe fica mais leve */
  if(SVRX.skin){ const a=0.5*clamp((d-1.5)/3,0,1)*(1-0.5*clamp((d-60)/90,0,1)); SVRX.skin.uniforms.uA.value=a; SVRX.stat.uniforms.uA.value=a; } }
/* nome: longe some (só no mapa) */
v9On('always',()=>{ if(!NET.mode||CUR!=='surv') return; for(const rp of NET.players.values()){ if(!rp.has||rp.x==null) continue; try{ svRXrFrame(rp); }catch(e){}
    if(rp.label&&G.state==='playing'){ const d=Math.hypot(rp.x-P.pos.x,rp.z-P.pos.z); if(d>=SVR.far) rp.label.visible=false; else if(rp.down!==2) rp.label.visible=true; } } });

/* ---------------- mapa compartilhado: pins e posição dos amigos ---------------- */
const SVR_COL=['#3aa0ff','#45c46a','#e2a12a','#c26ad8'];
function svRColOf(peer){ let i=0; for(const k of NET.players.keys()){ if(k===peer) return SVR_COL[i%SVR_COL.length]; i++; } return SVR_COL[0]; }
function svRPinsIn(rp){ const E=rp.svE, a=E&&Array.isArray(E.p)?E.p:null, out=[]; if(a) for(let i=0;i+1<a.length&&out.length<6;i+=2){ const x=(+a[i]||0)/10, z=(+a[i+1]||0)/10; if(isFinite(x)&&isFinite(z)) out.push({x,z}); }
  const old=SVR.pins.get(rp.peer), key=JSON.stringify(out); if(!old||old.key!==key){ SVR.pins.set(rp.peer,{key,list:out}); if(typeof SVMP!=='undefined') SVMP.dirty=true;
    if(old&&out.length>old.list.length&&G.state==='playing'){ try{ toast((rp.name||nameOf(rp.by))+' marcou um lugar no mapa'); Snd.ui('tick'); }catch(e){} } } }
function svRFriends(){ const a=[]; if(!NET.mode||CUR!=='surv') return a; for(const rp of NET.players.values()) if(rp.has&&rp.x!=null) a.push(rp); return a; }
function svRPinMark(c,x,y,col,s){ s=s||1; c.save(); c.translate(x,y); c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.arc(2,3,7*s,0,7); c.fill(); c.fillStyle=col; c.strokeStyle='#fff'; c.lineWidth=2*s;
  c.beginPath(); c.moveTo(0,0); c.arc(0,-11*s,7*s,Math.PI*0.75,Math.PI*0.25); c.closePath(); c.fill(); c.stroke(); c.fillStyle='#fff'; c.beginPath(); c.arc(0,-11*s,2.4*s,0,7); c.fill(); c.restore(); }
function svRFriendMark(c,x,y,yaw,col,name,s){ s=s||1; c.save(); c.translate(x,y); c.rotate(-yaw); c.fillStyle=col; c.strokeStyle='#fff'; c.lineWidth=1.6*s;
  c.beginPath(); c.moveTo(0,-10*s); c.lineTo(7*s,8*s); c.lineTo(0,4*s); c.lineTo(-7*s,8*s); c.closePath(); c.fill(); c.stroke(); c.restore();
  if(name){ c.save(); c.font=`bold ${Math.round(13*s)}px "Special Elite",monospace`; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='rgba(255,250,235,.9)'; c.strokeText(name,x,y+22*s); c.fillStyle='#2a2a26'; c.fillText(name,x,y+22*s); c.restore(); } }
{ const d0=svMpDraw; svMpDraw=function(){ const r=d0.apply(this,arguments); const F=svRFriends(); if(!F.length||!SVMP.cx) return r;
    try{ const c=SVMP.cx, R=SVMPR; c.save(); c.beginPath(); c.rect(R.x,R.y,R.w,R.h); c.clip();
      for(const rp of F){ const col=svRColOf(rp.peer), pins=SVR.pins.get(rp.peer); if(pins) for(const q of pins.list){ const [x,y]=svMpW2C(q.x,q.z); svRPinMark(c,x,y,col,1.1); } }
      for(const rp of F){ const [x,y]=svMpW2C(rp.x,rp.z); svRFriendMark(c,clamp(x,R.x+10,R.x+R.w-10),clamp(y,R.y+10,R.y+R.h-10),rp.yaw||0,svRColOf(rp.peer),rp.name||nameOf(rp.by),1.3); }
      c.restore(); if(SVMP.tex) SVMP.tex.needsUpdate=true; }catch(e){} return r; }; }
/* com o mapa aberto, os amigos andam no papel */
v9On('frame',dt=>{ if(typeof SVMP==='undefined'||!SVMP.on||!svRFriends().length) return; SVR.mpT=(SVR.mpT||0)-(dt||0.016); if(SVR.mpT<=0){ SVR.mpT=0.4; SVMP.dirty=true; } });
{ const m0=svMpMini; svMpMini=function(){ const r=m0.apply(this,arguments); const el=SVMP.mini, F=svRFriends(); if(!el||!F.length||!el.classList.contains('sv-on')) return r;
    try{ const c=el.getContext('2d'), N=168, cell=1.6, px=SVMPPX, pu=(P.pos.x/S-SV.OX)*px, pv=(P.pos.z/S)*px, span=N/cell*px, k=N/span;
      const at=(wx,wz)=>{ let x=((wx/S-SV.OX)*px-pu)*k+N/2, y=((wz/S)*px-pv)*k+N/2; const dx=x-N/2, dy=y-N/2, d=Math.hypot(dx,dy); if(d>N/2-10){ x=N/2+dx/d*(N/2-10); y=N/2+dy/d*(N/2-10); } return [x,y]; };
      c.save(); c.beginPath(); c.arc(N/2,N/2,N/2,0,7); c.clip();
      for(const rp of F){ const col=svRColOf(rp.peer), pins=SVR.pins.get(rp.peer); if(pins) for(const q of pins.list){ const [x,y]=at(q.x,q.z); c.fillStyle=col; c.strokeStyle='#fff'; c.lineWidth=2; c.beginPath(); c.arc(x,y,4.5,0,7); c.fill(); c.stroke(); } }
      for(const rp of F){ const [x,y]=at(rp.x,rp.z); svRFriendMark(c,x,y,rp.yaw||0,svRColOf(rp.peer),null,0.8); }
      c.restore(); }catch(e){} return r; }; }
/* pins dos amigos na tela (iguais aos seus, na cor do amigo) */
v9Css(`.sv-pin.svr-o i{background:var(--c,#3aa0ff)}`);
SVR.hud=[];
v9On('always',()=>{ const on=CUR==='surv'&&G.state==='playing'&&!!NET.mode&&!(typeof SVI!=='undefined'&&SVI.open)&&typeof svMpHave==='function'&&!!svMpHave(); const L=[];
  if(on) for(const rp of svRFriends()){ const pins=SVR.pins.get(rp.peer); if(pins) for(const q of pins.list) L.push({q,col:svRColOf(rp.peer),n:rp.name||nameOf(rp.by)}); }
  while(SVR.hud.length<L.length){ const el=v9El('div','sv-pin svr-o','<i></i><span></span>'); document.body.appendChild(el); SVR.hud.push(el); }
  const v=new THREE.Vector3(), W=innerWidth, H=innerHeight;
  SVR.hud.forEach((el,i)=>{ const it=L[i]; if(!it){ if(el.style.display!=='none') el.style.display='none'; return; } const q=it.q; v.set(q.x,1.7,q.z).project(camera); let x=(v.x*0.5+0.5)*W, y=(-v.y*0.5+0.5)*H;
    if(v.z>1){ x=W-x; y=H-28; } x=clamp(x,24,W-24); y=clamp(y,40,H-24); el.style.display='block'; el.style.left=x+'px'; el.style.top=y+'px'; el.style.setProperty('--c',it.col);
    el.lastChild.textContent=it.n+' · '+Math.round(Math.hypot(q.x-P.pos.x,q.z-P.pos.z))+' m'; }); });
/* bússola: amigos perto e os pins deles */
if(typeof svxMarkers==='function'){ const x0=svxMarkers; svxMarkers=function(){ const M=x0.apply(this,arguments); try{ for(const rp of svRFriends()){ const col=svRColOf(rp.peer);
      if(Math.hypot(rp.x-P.pos.x,rp.z-P.pos.z)<SVR.far) M.push({x:rp.x,z:rp.z,c:col,g:'●',lab:null});
      const pins=SVR.pins.get(rp.peer); if(pins&&typeof svMpHave==='function'&&svMpHave()) for(const q of pins.list) M.push({x:q.x,z:q.z,c:col,g:'▼',lab:null}); } }catch(e){} return M; }; }

/* ---------------- painel do time ---------------- */
v9Css(`#svr-team{position:fixed;left:16px;top:200px;z-index:11;pointer-events:none;font:600 13px Rajdhani,"Special Elite",sans-serif;color:#e9f4f1;display:flex;flex-direction:column;gap:6px;text-shadow:0 1px 2px #000}
#svr-team .t{display:grid;grid-template-columns:10px 1fr auto;align-items:center;gap:6px;min-width:150px;background:rgba(10,14,14,.42);border-left:3px solid var(--c);padding:4px 8px}
#svr-team .t i{width:8px;height:8px;border-radius:50%;background:var(--c)} #svr-team .t b{font-weight:700;letter-spacing:.04em;text-transform:uppercase;font-size:12px}
#svr-team .t s{grid-column:2/4;text-decoration:none;height:4px;background:rgba(255,255,255,.15);position:relative} #svr-team .t s u{position:absolute;left:0;top:0;bottom:0;background:#e9f4f1;text-decoration:none}
#svr-team .t.dn{border-left-color:#ff4a3a} #svr-team .t.dn b{color:#ff8a7a} #svr-team .t em{font-style:normal;font-size:11px;opacity:.75}`);
v9On('always',dt=>{ SVR.teamT-=dt||0.016; if(SVR.teamT>0) return; SVR.teamT=0.25; const F=svRFriends(), on=F.length&&CUR==='surv'&&G.state==='playing'&&!(typeof SVI!=='undefined'&&SVI.open);
  let el=SVR.team; if(!el){ if(!on) return; el=SVR.team=v9El('div',''); el.id='svr-team'; document.body.appendChild(el); }
  if(!on){ if(el.innerHTML) el.innerHTML=''; return; }
  el.style.top=(typeof SVMP!=='undefined'&&SVMP.mini&&SVMP.mini.classList.contains('sv-on'))?'200px':'60px';
  const h=F.map(rp=>{ const d=Math.round(Math.hypot(rp.x-P.pos.x,rp.z-P.pos.z)), hp=rp.svE&&rp.svE.hp!=null?rp.svE.hp:100, dn=rp.down===1, dead=rp.down===2;
    const st=dead?'morto':dn?'caído':d<SVR.far?d+' m':'longe'; return `<div class="t${dn||dead?' dn':''}" style="--c:${svRColOf(rp.peer)}"><i></i><b>${(rp.name||nameOf(rp.by)).replace(/[<>&]/g,'')}</b><em>${st}</em><s><u style="width:${dead?0:hp}%"></u></s></div>`; }).join('');
  if(el.innerHTML!==h) el.innerHTML=h; });

/* ---------------- B é construir: não faz ping na Sobrevivência (o ping fica no botão do meio) ---------------- */
{ const p0=pingNow; pingNow=function(){ const ev=window.event; if(CUR==='surv'&&ev&&ev.type==='keydown'&&ev.code==='KeyB') return; return p0.apply(this,arguments); }; }

CMDS.sv_coop2={d:'sv_coop2 [contorno 0|1] · amigos no cooperativo: animação, contorno, mapa',f:a=>{ if(a&&a[0]==='contorno'){ SVR.xr=a[1]!=='0'; }
  const F=svRFriends(); cprint(`amigos: ${F.length} · contorno ${SVR.xr?'ligado':'desligado'} · `+F.map(rp=>`${rp.name||nameOf(rp.by)} ${Math.round(Math.hypot(rp.x-P.pos.x,rp.z-P.pos.z))} m arma ${rp.svE?rp.svE.w:'?'}`).join(' · ')); }};
