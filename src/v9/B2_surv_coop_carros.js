/* ============================================================================
   B2 — cooperativo: carros com mais de um jogador (SVC2)
   · quem entra primeiro dirige; quem chega depois na porta de um carro com motorista vai de passageiro
     (picape e caminhão: 2 lugares; sedã e hatch: 4)
   · o motorista manda a pose do carro no extra do presence (pl[24].car = [chave,x,z,giro,vel,volante,bits,banco]);
     os outros soltam o carro da vaga (svCarDetach) e seguem a pose com previsão curta (a física do AX não mexe nele: D.rem)
   · ao sair do carro (e ao fechar o capô) vai 'svcar' com pose e estado (gasolina, bateria, motor, óleo, ligação direta);
     o anfitrião guarda o último por carro no SVCO.log para quem entra depois
   · passageiro: preso no banco, câmera em volta do carro, painel pequeno com motorista e velocidade, E sai
   · buzina e faróis do amigo aparecem para todos; quem está dentro do carro não aparece andando do lado de fora
   · dois apertando E no mesmo carro ao mesmo tempo: fica no volante quem tem o id menor, o outro vira passageiro
   ============================================================================ */
const SVC2={pas:null,seat:0,cam:{off:0,camH:0,camD:0,lastYaw:0,offT:0},hornT:0,occ:'',saved:null,hud:null,hudT:0,warned:0};
function svC2Seats(D){ return (D.mil||D.V.id==='picape'||D.V.id==='caminhao')?2:4; }
/* banco → posição no carro (frente do carro = +z; esquerda = +x; motorista na esquerda) */
function svC2SeatPos(D,seat){ const V=D.V, W=V.W, L=V.L, front=seat<2, lx=(seat%2===0?1:-1)*W*0.22;
  const lz=V.id==='caminhao'||D.mil?L*0.3:V.id==='picape'?L*0.08:front?-0.02*L:-0.24*L, c=Math.cos(D.h), s=Math.sin(D.h);
  return {x:D.x+lx*c+lz*s,z:D.z-lx*s+lz*c}; }
/* acha o carro pela chave (a cidade é a mesma para todos): pedaço carregado, carros soltos ou refaz pela grade */
function svC2D(key){ key=String(key||''); let D=SVCAR.st.get(key); if(D) return D; for(const O of SVCAR.dyn) if(O.key===key) return O;
  const m=/^(-?\d+),(-?\d+)$/.exec(key); if(!m||!SV.SK) return null; const cx=+m[1]/10, cz=+m[2]/10, fx=cx/S, along=Math.abs(fx-Math.round(fx))<0.01;
  const gx=along?Math.round(fx)-1:Math.floor(fx), gz=along?Math.floor(cz/S):Math.round(cz/S)-1, u=gx-SV.OX; if(u<0||u>=SV.CW||gz<0||gz>=SV.CH) return null;
  const k=gz*SV.CW+u; if(SV.SK[k]!==SVS.car) return null; const mil=SV.BI[k]===-3, ry=along?Math.PI/2:0, I=svCarVar(cx,cz,ry,mil); if(I.key!==key) return null;
  return svCarSt([cx,cz,ry,I.V.W,I.V.L,I.V.Hb,I.burnt?1:0,mil?1:0,I]); }
/* quem está em cada carro (só os amigos) */
function svC2Occ(D){ const a=[]; if(!NET.mode) return a; for(const rp of NET.players.values()){ const c=rp.svE&&Array.isArray(rp.svE.car)?rp.svE.car:null; if(c&&String(c[0])===D.key) a.push({rp,seat:c[7]|0}); } return a; }
function svC2Name(rp){ return String(rp.name||nameOf(rp.by)||'Amigo').replace(/[<>&]/g,''); }

/* ---------------- o que vai na rede ---------------- */
{ const p0=svRPl; svRPl=function(){ const o=p0.apply(this,arguments); try{
      const D=SVCAR.drive; if(D){ const F=D._fx, st=F?F.steer||0:D.steer||0;
        o.car=[D.key,Math.round(D.x*100),Math.round(D.z*100),Math.round(D.h*1000),Math.round((D.v||0)*100),Math.round(st*100),(D.run?1:0)|(D.lights&&D.bat>0?2:0)|(D.brk?4:0)|(SVC2.hornT>0?8:0)|(D.hot?16:0),0]; }
      else if(SVC2.pas) o.car=[SVC2.pas.key,0,0,0,0,0,0,SVC2.seat]; }catch(e){} return o; }; }
{ const h0=svCarHorn; svCarHorn=function(D){ if(D===SVCAR.drive) SVC2.hornT=0.6; return h0.apply(this,arguments); }; }
/* estado do carro (sai do carro, fecha o capô) */
function svC2State(D){ return [D.key,D.dyn?1:0,Math.round(D.x*100),Math.round(D.z*100),Math.round(D.h*1000),Math.round(D.fuel*1000),Math.round(D.bat*1000),Math.round(D.eng*1000),Math.round(D.oil*1000),D.hot?1:0]; }
function svC2SendState(D){ if(!D||!svCo()) return; try{ svCoSend('svcar',svC2State(D)); }catch(e){} }
svCoRecv('svcar',a=>{ const D=svC2D(a[0]); if(!D||D===SVCAR.drive) return;
  if(D.rem){ const R=SVC2R.get(D.key); if(R) svC2Release(R); D.rem=null; D.c2Done=G.t; }
  D.fuel=(+a[5]||0)/1000; D.bat=(+a[6]||0)/1000; D.eng=(+a[7]||0)/1000; D.oil=(+a[8]||0)/1000; D.hot=!!a[9];
  if(+a[1]){ if(!D.dyn&&!svCarDetach(D)) return; D.x=(+a[2]||0)/100; D.z=(+a[3]||0)/100; D.h=(+a[4]||0)/1000; D.v=0; D.run=false; D.lights=false; D.brk=false; svC2Settle(D); } });
{ const l0=svCoLog; svCoLog=function(t,a){ if(t==='svcar'){ const L=SVCO.log, k='c'+a[0]; L.delete(k); L.set(k,[t].concat(a)); return; } return l0.apply(this,arguments); }; }
{ const x0=svCarExit; svCarExit=function(force){ const D=SVCAR.drive; const r=x0.apply(this,arguments); if(D&&SVCAR.drive!==D) svC2SendState(D); return r; }; }
{ const c0=svHoodClose; svHoodClose=function(){ const D=SVCAR.hood; const r=c0.apply(this,arguments); if(D) svC2SendState(D); return r; }; }
/* física do AX parada no lugar novo */
function svC2Settle(D){ const F=D._fx; if(F){ const s=Math.sin(D.h), c=Math.cos(D.h); F.cx=D.x+s*F.cgZ; F.cz=D.z+c*F.cgZ; F.vx=F.vz=F.w=0; F.vy=F.vp=F.vr=0; F.gear=0; F.thr=0; F.brk=0; F.hb=1; svKfWake(D); }
  try{ svCarPark(D); svCarPose(D); }catch(e){} }

/* ---------------- carro que o amigo dirige ---------------- */
const SVC2R=new Map();   /* chave → {D,peer,x,z,h,v,st,fl,t} */
function svC2Take(rp,c){ const D=svC2D(c[0]); if(!D||D.burnt) return; if(D.c2Done&&G.t-D.c2Done<1.5&&rp._c2===c) return;   /* presence velho chegando depois do 'svcar' */
  if(D===SVCAR.drive){   /* os dois entraram juntos: fica quem tem o id menor */
    if(String(rp.peer)<String(NET.me||'')){ svCarExit(true); toast(svC2Name(rp)+' já estava no volante.'); const sf=svC2FreeSeat(D); if(sf>0) svC2Enter(D,sf); }
    return; }
  if(!D.dyn){ try{ if(!svCarDetach(D)) return; }catch(e){ return; } }
  let R=SVC2R.get(D.key); const x=(+c[1]||0)/100, z=(+c[2]||0)/100, h=(+c[3]||0)/1000;
  if(!R||R.peer!==rp.peer){ R={D,peer:rp.peer,x,z,h,v:0,st:0,fl:0,t:G.t,hB:0}; SVC2R.set(D.key,R); D.x=x; D.z=z; D.h=h; svKfInit(D); }
  if(rp._c2!==c){ rp._c2=c; R.x=x; R.z=z; R.h=h; R.v=(+c[4]||0)/100; R.st=(+c[5]||0)/100; R.fl=c[6]|0; R.t=G.t; }
  R.seen=G.t; D.rem=rp.peer; }
function svC2Release(R){ const D=R.D; SVC2R.delete(D.key); if(D.rem!==R.peer) return; D.rem=null; D.v=0; D.brk=false; svC2Settle(D); }
function svC2RemFrame(dt){
  for(const rp of NET.players.values()){ const c=rp.has&&rp.svE&&Array.isArray(rp.svE.car)?rp.svE.car:null; if(c&&(c[7]|0)===0) try{ svC2Take(rp,c); }catch(e){ if(!SVC2.warned){ SVC2.warned=1; console.warn('[Bunker] cooperativo: carro do amigo',e); } } }
  for(const R of [...SVC2R.values()]){ const D=R.D, rp=NET.players.get(R.peer);
    if(!rp||G.t-(R.seen||0)>0.25||SVCAR.dyn.indexOf(D)<0){ svC2Release(R); continue; }
    /* previsão curta pela velocidade e mola até lá */
    const ahead=Math.min(0.3,G.t-R.t), tx=R.x+Math.sin(R.h)*R.v*ahead, tz=R.z+Math.cos(R.h)*R.v*ahead, d=Math.hypot(tx-D.x,tz-D.z), k=1-Math.exp(-dt*12);
    if(d>8){ D.x=tx; D.z=tz; D.h=R.h; } else { D.x+=(tx-D.x)*k; D.z+=(tz-D.z)*k; D.h=angLerp(D.h,R.h,k); }
    D.v=R.v; D.run=!!(R.fl&1); D.lights=!!(R.fl&2); D.brk=!!(R.fl&4); D.hot=!!(R.fl&16);
    if((R.fl&8)&&!R.hB) try{ svCarHorn(D); }catch(e){} R.hB=R.fl&8;
    const F=D._fx||svKfInit(D); if(F){ const s=Math.sin(D.h), c=Math.cos(D.h); F.cx=D.x+s*F.cgZ; F.cz=D.z+c*F.cgZ; F.vx=s*R.v; F.vz=c*R.v; F.w=0; F.sleep=true; F.steer=R.st;
      for(const W of F.wheels){ W.ang+=R.v*dt/(W.r||0.33); W.del2=W.lz>0?R.st:0; } }
    try{ svCarPark(D); svCarPose(D); }catch(e){} } }
/* o atropelamento é de quem dirige (senão o zumbi leva o dano duas vezes) */
{ const z0=svKfZombies; svKfZombies=function(D){ if(D&&D.rem) return; return z0.apply(this,arguments); }; }
/* quem está no carro não anda do lado de fora */
{ const a0=animAvatar; animAvatar=function(rp,dt){ if(CUR==='surv'&&rp&&rp.peer!=='_tps'&&rp.svE&&Array.isArray(rp.svE.car)&&rp.g){ rp.g.visible=false; return; } return a0.apply(this,arguments); }; }

/* ---------------- dirigir ou ir de passageiro ---------------- */
function svC2FreeSeat(D){ const used=new Set(svC2Occ(D).map(o=>o.seat)); for(let i=1;i<svC2Seats(D);i++) if(!used.has(i)) return i; return -1; }
{ const e0=svCarEnter; svCarEnter=function(D){ if(!svCo()||!D) return e0.apply(this,arguments);
    if(SVCAR.drive||SVC2.pas) return; const occ=svC2Occ(D), drv=occ.find(o=>o.seat===0);
    if(drv||D.rem){ const sf=svC2FreeSeat(D); if(sf<0){ try{ Snd.ui('deny'); }catch(e){} toast(`Carro cheio (${svC2Seats(D)} lugares).`,{bad:true}); return; } svC2Enter(D,sf); return; }
    return e0.apply(this,arguments); }; }
function svC2Enter(D,seat){ svHoodClose(); try{ if(SVI.open) svInvClose(true); }catch(e){}
  if(!D.dyn){ try{ if(!svCarDetach(D)) return; }catch(e){ return; } }
  SVC2.pas=D; SVC2.seat=seat; const C=SVC2.cam; C.off=0; C.camH=D.h; C.camD=0; C.offT=0;
  SVC2.saved={noVm:!!CINEMA.noVm}; CINEMA.noVm=true; V9CAM.fn=svC2Cam; P.pitch=-0.05; P.yaw=D.h+Math.PI; C.lastYaw=P.yaw; const sp=svC2SeatPos(D,seat); P.pos.set(sp.x,0,sp.z); P.vx=P.vz=0;
  document.body.classList.add('sv-dirige'); try{ Snd.sample('door_metal',{vol:0.5,rate:1.1})||Snd.place(); }catch(e){}
  const drv=svC2Occ(D).find(o=>o.seat===0); toast(drv?`Passageiro: ${svC2Name(drv.rp)} dirige · E sai`:'No banco do passageiro · E sai'); svC2HudDraw(); }
function svC2Exit(force){ const D=SVC2.pas; if(!D) return; if(!force&&Math.abs(D.v||0)>2.2){ toast('Peça para parar o carro antes de sair.',{bad:true}); return; }
  let spot=null; const c=Math.cos(D.h), s=Math.sin(D.h), W=D.V.W, L=D.V.L, side=SVC2.seat%2===0?1:-1;
  if(CUR==='surv'&&SV.in) for(const [lx,lz] of [[side*(W/2+0.6),0.3],[-side*(W/2+0.6),0.3],[side*(W/2+0.6),-0.7],[-side*(W/2+0.6),-0.7],[0,L/2+0.8],[0,-L/2-0.8]]){ const x=D.x+lx*c+lz*s, z=D.z-lx*s+lz*c; if(!svCarSolid(x,z,0.38,null)){ spot={x,z}; break; } }
  if(!spot&&!force){ toast('Não tem espaço para abrir a porta.',{bad:true}); return; }
  SVC2.pas=null; if(V9CAM.fn===svC2Cam) V9CAM.fn=null; CINEMA.noVm=SVC2.saved?SVC2.saved.noVm:false; document.body.classList.remove('sv-dirige');
  if(spot){ P.pos.set(spot.x,0,spot.z); P.vx=P.vz=0; P.yaw=D.h+Math.PI; P.pitch=0; } flowDirty=true; svC2HudDraw();
  try{ camera.fov=CHEAT.fov; camera.updateProjectionMatrix(); }catch(e){}
  if(!force) try{ Snd.sample('door_metal',{vol:0.5})||Snd.place(); }catch(e){} }
/* câmera do passageiro: igual à do motorista (atrás do carro, o mouse gira em volta) */
const _c2T=new THREE.Vector3(), _c2D=new THREE.Vector3();
function svC2Cam(dt){ const D=SVC2.pas; if(!D) return; const C=SVC2.cam; dt=Math.min(dt||0.016,0.1);
  const dy=P.yaw-C.lastYaw; if(Math.abs(dy)>1e-5){ C.off+=dy; C.offT=G.t; } else if(G.t-(C.offT||0)>1.6&&Math.abs(D.v||0)>1.5) C.off*=Math.exp(-dt*1.8);
  while(C.off>Math.PI) C.off-=Math.PI*2; while(C.off<-Math.PI) C.off+=Math.PI*2;
  const sv=Math.abs(D.v||0); C.camH=angLerp(C.camH,D.h,1-Math.exp(-dt*(2.4+sv*0.12))); P.pitch=clamp(P.pitch,-0.9,0.4);
  const a=C.camH+C.off, el=clamp(0.3-P.pitch*0.7,0.04,1.0), dist=(D.mil?8.4:6.2)+Math.min(2.2,sv*0.05);
  _c2T.set(D.x,D.mil?1.9:1.25,D.z); _c2D.set(-Math.sin(a)*Math.cos(el),Math.sin(el),-Math.cos(a)*Math.cos(el));
  let d=dist; try{ const t=rayWall(_c2T,_c2D,dist+0.3); if(t<dist+0.2) d=Math.max(1.2,t-0.3); }catch(e){} C.camD=C.camD?lerp(C.camD,d,d<C.camD?1:Math.min(1,dt*3)):d;
  camera.position.copy(_c2T).addScaledVector(_c2D,C.camD); if(camera.position.y<0.4) camera.position.y=0.4;
  camera.up.set(0,1,0); camera.lookAt(_c2T.x+Math.sin(a)*1.5,_c2T.y+0.2,_c2T.z+Math.cos(a)*1.5); P.yaw=a+Math.PI; C.lastYaw=P.yaw;
  const fov=CHEAT.fov+Math.min(13,Math.max(0,sv-8)*0.32); if(Math.abs(camera.fov-fov)>0.05){ camera.fov+=(fov-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); }
  try{ skyG.position.copy(camera.position); }catch(e){} }
/* painel do passageiro */
function svC2HudDraw(){ const D=SVC2.pas; let el=SVC2.hud;
  if(!D){ if(el) el.remove(); SVC2.hud=null; return; }
  if(!el){ el=SVC2.hud=v9El('div','sv-carhud',''); el.id='svc2hud'; document.body.appendChild(el); }
  const drv=svC2Occ(D).find(o=>o.seat===0), others=svC2Occ(D).filter(o=>o.seat>0&&o.seat!==SVC2.seat).map(o=>svC2Name(o.rp));
  el.innerHTML=`<b>${Math.round(Math.abs(D.v||0)*3.6)}<small>km/h</small></b><p>${drv?'Motorista: '+svC2Name(drv.rp):'Sem motorista'}${others.length?' · junto: '+others.join(', '):''}</p><em>Passageiro · mouse olha em volta · E sai</em>`; }
/* motorista vê quem vai junto */
{ const h0=svCarHudDraw; svCarHudDraw=function(){ const r=h0.apply(this,arguments); try{ const D=SVCAR.drive, el=document.getElementById('svcarhud'); if(D&&el&&svCo()){ const o=svC2Occ(D).filter(q=>q.seat>0);
      if(o.length) el.insertAdjacentHTML('beforeend',`<p class="sv-c2o">Junto: ${o.map(q=>svC2Name(q.rp)).join(', ')} · ${o.length+1}/${svC2Seats(D)} lugares</p>`); } }catch(e){} return r; }; }

/* ---------------- o resto do jogo enquanto vai de passageiro ---------------- */
{ const u0=updatePlayer; updatePlayer=function(dt){ const D=SVC2.pas; if(!D||CUR!=='surv') return u0.apply(this,arguments);
    const ks=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','ControlLeft','ControlRight'], sv={};
    for(const k of ks){ sv[k]=keys[k]; keys[k]=false; } const mx=IN.mx, my=IN.my; IN.mx=0; IN.my=0; IN.edges.delete('jump');
    try{ return u0.apply(this,arguments); } finally { for(const k of ks) keys[k]=sv[k]; IN.mx=mx; IN.my=my; const sp=svC2SeatPos(D,SVC2.seat); P.pos.set(sp.x,0,sp.z); P.vx=P.vz=0; P.y=0; P.vy=0; P.moveAmt=0; P.sprinting=false; P.crouch=0; IN.fire=false; IN.ads=false; } }; }
{ const w0=updateWeapons; updateWeapons=function(dt){ if(SVC2.pas&&CUR==='surv'){ try{ worldFlash.intensity=Math.max(0,worldFlash.intensity-dt*40); }catch(e){} return; } return w0.apply(this,arguments); }; }
{ const i0=updateInteract; updateInteract=function(dt){ if(SVC2.pas&&CUR==='surv'){ curInteract=null; setPrompt(''); if(IN.edges.has('use')) svC2Exit(false); return; } return i0.apply(this,arguments); }; }
{ const t0=tpsLive; tpsLive=function(){ if(SVR.cur) return t0.apply(this,arguments); return !SVC2.pas&&t0.apply(this,arguments); }; }
{ const n0=svCarNearFrame; svCarNearFrame=function(){ if(SVC2.pas){ SVCAR.near=null; return; } return n0.apply(this,arguments); }; }

v9On('frame',dt=>{ if(CUR!=='surv') return; dt=Math.min(dt||0.016,0.1); SVC2.hornT=Math.max(0,SVC2.hornT-dt);
  if(svCo()) svC2RemFrame(dt); else if(SVC2R.size) for(const R of [...SVC2R.values()]) svC2Release(R);
  const D=SVCAR.drive;   /* aviso de quem entrou e saiu do seu carro */
  const occ=D&&svCo()?svC2Occ(D).filter(o=>o.seat>0).map(o=>String(o.rp.peer)).sort().join('|'):'';
  if(occ!==SVC2.occ){ const was=new Set(SVC2.occ?SVC2.occ.split('|'):[]), now=new Set(occ?occ.split('|'):[]);
    for(const p of now) if(!was.has(p)){ const rp=NET.players.get(p); if(rp) toast(svC2Name(rp)+' entrou no carro.'); }
    for(const p of was) if(!now.has(p)&&D){ const rp=NET.players.get(p); if(rp) toast(svC2Name(rp)+' saiu do carro.'); }
    SVC2.occ=occ; }
  if(SVC2.pas){ SVC2.hudT-=dt; if(SVC2.hudT<=0){ SVC2.hudT=0.15; svC2HudDraw(); } } });
v9On('always',()=>{ const D=SVC2.pas; if(!D) return;
  if(CUR!=='surv'||!svCo()||P.down||G.state==='dying'||G.state==='over'||G.state==='menu'||!SV.in||SVCAR.dyn.indexOf(D)<0){ try{ svC2Exit(true); }catch(e){ SVC2.pas=null; } } });
{ const r0=svCarRestore; svCarRestore=function(){ try{ if(SVC2.pas) svC2Exit(true); SVC2R.clear(); }catch(e){} return r0.apply(this,arguments); }; }
v9Css(`#svc2hud{bottom:64px} #svcarhud .sv-c2o{color:#9fd0ff;margin:2px 0}`);

CMDS.sv_carro_coop={d:'sv_carro_coop · quem está em cada carro no cooperativo',f:()=>{ const L=[]; if(SVCAR.drive) L.push(`você dirige ${SVCAR.drive.V.n} (${svC2Occ(SVCAR.drive).length} junto)`);
  if(SVC2.pas) L.push(`você é passageiro (banco ${SVC2.seat}) do ${SVC2.pas.V.n}`); for(const R of SVC2R.values()){ const rp=NET.players.get(R.peer); L.push(`${rp?svC2Name(rp):R.peer} dirige ${R.D.V.n} a ${Math.round(Math.abs(R.v)*3.6)} km/h`); }
  cprint(L.length?L.join(' · '):'ninguém em carro'); }};
