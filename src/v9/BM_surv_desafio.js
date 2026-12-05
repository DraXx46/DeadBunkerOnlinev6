/* ================= v9 · SOBREVIVÊNCIA · DESAFIO: SAQUE PESADO, NOITE NA BASE, SOCO INFECTA, EVENTOS (05/12) =================
   · sem facada com arma de fogo na mão (o `knifeAttack` do jogo dava a facada rápida); com arma branca/punhos continua
   · soco em zumbi: 5% de cortar a mão nos dentes (ferimento `cor`); metade disso infecta (Sistema Imune diminui)
   · puxar/guardar arma (`SVDW`): troca de arma, arma branca ou punhos vira duas fases: guardar a que está na mão
     (40% do tempo dela) e puxar a nova (60% do tempo dela). Tempos por classe em `SVDW_T` (pistola 0,85 s · submetralhadora
     1,1 · fuzil 1,3 · espingarda 1,35 · pesada 1,8 · arma branca 0,7/1,0 · punhos 0,3); Reflexos (m_reflexo) corta 20%
     por nível. Enquanto troca não atira nem bate (`Wp.swapT` segue a troca). Na terceira pessoa a arma velha vai para o
     coldre (pistola no coldre do quadril; fuzil e arma branca grande abaixados pendurados do lado, cano para baixo) e a nova sobe de lá em arco (`svDwPose`, chamado pelo AP);
     durante a parte de guardar o boneco ainda mostra a arma velha (embrulhos do `svTpWeapon`/`tpsGun`)
   · noite na base (`SVNB`): de noite, com você a até 90 m da sua cama, a cada 50–90 s nascem de 2 a 7 zumbis (cresce com os
     dias) a 45–75 m da base, longe da sua vista, e vão investigar a base
   · eventos (`SVEV`): a cada 3 dias (dias 3, 6, 9…) um evento: horda, névoa, tempestade ou neve, sempre avisado pelo rádio
     no dia anterior (aviso fica na tela). Horda: ondas de 5–8 vindo de longe durante o evento. Névoa: neblina fechada e
     grupinhos chegando pela névoa. Tempestade: chuva forte e raios, fogueira ao ar livre apaga. Neve: nevasca, frio (`SVEV.heat`
     cai fora de casa e longe do fogo; com frio a fome gasta mais, congelando a vida cai), anda mais devagar na neve.
     Salvar `d.ev`; cooperativo: o anfitrião decide e manda pelo `V9HS.svev`
   Console: sv_evento [horda|nevoa|chuva|neve|aviso|fim], sv_noite_base */

/* ---------------- sem facada com arma de fogo ---------------- */
{ const k0=knifeAttack; knifeAttack=function(){ if(CUR==='surv'&&!Wp.knifeOut) return; return k0.apply(this,arguments); }; }

/* ---------------- soco pode infectar ---------------- */
const SVPI={on:false,hit:false};
{ const a0=applyHit; applyHit=function(z,dmg,part,src){ if(SVPI.on&&src==='knife') SVPI.hit=true; return a0.apply(this,arguments); }; }
{ const s0=svStrike; svStrike=function(){ const fists=CUR==='surv'&&!SVB.melee&&!SVH.wOnly; SVPI.on=fists; SVPI.hit=false; let r; try{ r=s0.apply(this,arguments); } finally{ SVPI.on=false; } if(fists&&SVPI.hit) try{ svPiRoll(); }catch(e){} return r; }; }
function svPiRoll(){ if(Math.random()>0.05) return; SVW.wounds.push('cor'); svWoundHud(); const imm=Math.max(0,1-0.12*svSk('c_imune'));
  if(!SVW.infected&&Math.random()<0.5*imm){ SVW.infected=true; SVW.inf=Math.max(SVW.inf,1); banner('Cortou a mão nos dentes dele','Sangue de zumbi entrou na ferida · sem antibiótico, a infecção mata','red'); }
  else banner('Cortou a mão','Os dentes rasgaram a pele · use uma bandagem','red'); try{ Snd.hurt(); }catch(e){} }

/* ---------------- puxar e guardar armas ---------------- */
const SVDW={a:null,last:undefined,quiet:0};
const SVDW_T={pistol:0.85,smg:1.1,rifle:1.3,shotgun:1.35,heavy:1.8,mel1:0.7,mel2:1.0,none:0.3};
const svTpWeapon0=svTpWeapon;
function svDwBase(w){ return SVDW_T[svTpCls(w)]||0.6; }
function svDwOn(){ return !!(SVDW.a||(SVTP.fake&&SVTP.fake.dw)); }
function svDwState(){ if(SVTP.fake&&SVTP.fake.dw) return SVTP.fake.dw; return SVDW.a; }
{ const t0=svTpWeapon; svTpWeapon=function(){ const a=SVDW.a; if(a&&!SVTP.fake&&a.p<a.h) return a.from; const f=SVTP.fake&&SVTP.fake.dw; if(f&&f.p<f.h) return f.from; return t0.apply(this,arguments); }; }
{ const g0=tpsGun; tpsGun=function(rp){ const a=SVDW.a; if(a&&a.p<a.h){ const f=a.from; if(f&&WEAPONS[f]){ if(TPS.w!==f){ TPS.w=f; rp.gunH.visible=true; rp.w=f; rp.up=0; try{ setAvatarGun(rp); }catch(e){} } } return; } return g0.apply(this,arguments); }; }
const SVDW_H={pistol:{p:[0.1,-0.42,-0.3],r:[1.25,0,-0.2]},long:{p:[0.1,-0.42,-0.08],r:[1.25,0,0.25]},mel2:{p:[0.12,-0.38,-0.05],r:[1.1,0,0.3]},mel1:{p:[0.08,-0.35,-0.15],r:[0.9,0,0]}};
const _dwQ=new THREE.Quaternion(), _dwE=new THREE.Euler(), _dwV=new THREE.Vector3();
/* o AP chama logo depois de montar a pose da arma (espaço do boneco: x = lado da arma, y = altura, z = frente) */
function svDwPose(pose,mir,cls){ const a=svDwState(); if(!a||!pose) return; const p=clamp(a.p,0,1), h=a.h;
  let k; if(p<h){ const u=p/h; k=u*u*(3-2*u); } else { const u=(p-h)/Math.max(1e-3,1-h); const o=1-Math.pow(1-u,3); k=1-o-Math.sin(u*Math.PI)*0.06*(1-u); }
  k=clamp(k,-0.08,1); if(Math.abs(k)<1e-3) return; const long=cls==='rifle'||cls==='shotgun'||cls==='heavy'||cls==='smg'||cls==='mel2';
  const H=SVDW_H[cls==='pistol'?'pistol':long?(cls==='mel2'?'mel2':'long'):'mel1']; _dwV.set(mir*H.p[0],H.p[1],H.p[2]); _dwE.set(H.r[0],mir*H.r[1],mir*H.r[2],'YXZ');
  pose.p.addScaledVector(_dwV,k); pose.p.y+=Math.sin(Math.min(1,Math.max(0,k))*Math.PI)*0.07; _dwQ.setFromEuler(_dwE); const q2=pose.q.clone().multiply(_dwQ); pose.q.slerp(q2,clamp(k,0,1)); }
function svDwSnd(kind,cls){ try{ Snd.prio(()=>{ const o=Snd.out(0.35,0,0.12,2600); if(!o) return; const t=Snd.now;
    if(kind==='cloth'){ Snd.burstTo(o,{t,type:'bandpass',freq:900,q:0.8,dur:0.28,gain:0.32,attack:0.06}); Snd.burstTo(o,{t:t+0.12,type:'lowpass',freq:600,q:0.7,dur:0.2,gain:0.2,attack:0.03}); }
    else { Snd.burstTo(o,{t,type:'highpass',freq:3200,q:2,dur:0.03,gain:0.4,attack:0.002}); Snd.burstTo(o,{t:t+0.06,type:'bandpass',freq:1600,q:4,dur:0.05,gain:0.3,attack:0.002}); } }); }catch(e){} }
v9On('frame',dt=>{ dt=Math.min(dt||0.016,0.1); if(CUR!=='surv'||G.state!=='playing'){ SVDW.a=null; SVDW.last=undefined; return; }
  const w=svTpWeapon0(); if(SVDW.last===undefined||SVDW.quiet>0){ SVDW.last=w; SVDW.quiet-=dt; return; }
  if(w!==SVDW.last){ const A=SVDW.a, from=A&&A.p<A.h?A.from:SVDW.last, kk=Math.max(0.45,1-0.2*svSk('m_reflexo'));
    const hol=(from&&from!=='fists'?0.4*svDwBase(from):0)*kk, drw=(w&&w!=='fists'?0.6*svDwBase(w):0.15)*kk;
    SVDW.a={from,to:w,t:0,hol,drw,p:0,h:hol/(hol+drw),snd:0}; SVDW.last=w; if(hol>0) svDwSnd('cloth'); }
  const a=SVDW.a; if(a){ a.t+=dt; const T=a.hol+a.drw; a.p=a.t/T; if(!a.snd&&a.p>=a.h){ a.snd=1; svDwSnd(WEAPONS[a.to]?'click':'cloth'); }
    if(a.p>=1){ SVDW.a=null; Wp.swapT=0; } else Wp.swapT=Math.max(0.001,0.45*(1-a.p)); } });
{ const a0=svAttack; svAttack=function(){ if(SVDW.a) return; return a0.apply(this,arguments); }; }
v9On('reset',()=>{ SVDW.a=null; SVDW.last=undefined; SVDW.quiet=1.5; });
{ const b0=svBegin; svBegin=function(){ SVDW.a=null; SVDW.last=undefined; SVDW.quiet=2; return b0.apply(this,arguments); }; }
try{ SKBY.m_reflexo.d='Puxa e guarda as armas mais rápido.'; SKBY.m_reflexo.fx=r=>`-${r*20}% no tempo de puxar/guardar`; }catch(e){}

/* ---------------- noite: zumbis cercam a base ---------------- */
const SVNB={t:30,night:false};
function svNbSpot(bx,bz,r0,r1){ for(let i=0;i<30;i++){ const a=Math.random()*6.283, r=r0+Math.random()*(r1-r0), x=bx+Math.cos(a)*r, z=bz+Math.sin(a)*r, gx=Math.floor(x/S), gz=Math.floor(z/S);
    if(!inB(gx,gz)||grid[gz][gx]!=='.') continue; if(Math.hypot(x-P.pos.x,z-P.pos.z)<35) continue;
    let seen=false; try{ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), dx=x-P.pos.x, dz=z-P.pos.z, d=Math.hypot(dx,dz); seen=(dx*fx+dz*fz)/d>0.6&&losClear(P.pos,{x,z}); }catch(e){} if(seen) continue; return [x,z]; } return null; }
function svNbWave(bx,bz,n,r0,r1,alert){ let made=0; for(let i=0;i<n;i++){ if(svAlive()>=SVP.MAX+10) break; const s=svNbSpot(bx,bz,r0,r1); if(!s) continue; const z=svSpawnFrom({x:s[0],z:s[1]}); if(!z) continue; made++; if(alert) try{ svAlert(z); }catch(e){} }
  if(made) try{ svNoise(bx,bz,r1+20,'bater'); }catch(e){} return made; }
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing'||NET.mode==='client'||typeof SVDN==='undefined'||typeof svRsBed!=='function') return; dt=Math.min(dt||0.016,0.1);
  const night=SVDN.night>0.6; if(!night){ SVNB.night=false; return; } const b=svRsBed(); if(!b) return; const bx=svFrX(b), bz=svFrZ(b); if(Math.hypot(P.pos.x-bx,P.pos.z-bz)>90) return;
  if(!SVNB.night){ SVNB.night=true; SVNB.t=20+Math.random()*20; toast('Anoiteceu. Eles sentem que você está aqui… fique de olho na base.',{bad:true}); }
  SVNB.t-=dt; if(SVNB.t>0) return; SVNB.t=50+Math.random()*40; const n=Math.min(7,2+Math.floor((SVDN.day|0)/2)); svNbWave(bx,bz,n,45,75,false); });
CMDS.sv_noite_base={cheat:1,d:'sv_noite_base · manda agora uma leva de zumbis para a sua base',f:()=>{ const b=typeof svRsBed==='function'&&svRsBed(); if(!b){ cprint('Sem base (monte uma cama).','err'); return; } cprint('zumbis: '+svNbWave(svFrX(b),svFrZ(b),5,45,75,false)); }};

/* ---------------- neve (clima) ---------------- */
for(const k in SVCLK) if(SVCLK[k].snow==null) SVCLK[k].snow=0; SVCLK.neve={fog:2.6,dark:0.12,gray:0.85,rain:0,lt:0,snow:1}; SVCL.c.snow=0;
function svSnowBuild(){ if(SVEV.snow) return; const N=5200, aS=new Float32Array(N*3); for(let i=0;i<N*3;i++) aS[i]=Math.random(); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3)); g.setAttribute('aS',new THREE.BufferAttribute(aS,3));
  const u={uT:{value:0},uCam:{value:new THREE.Vector3()},uBox:{value:new THREE.Vector3(36,18,36)},uOp:{value:0},uWind:{value:new THREE.Vector2(0.6,0.3)}};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,
    vertexShader:`attribute vec3 aS; uniform float uT; uniform vec3 uCam,uBox; uniform vec2 uWind; varying float vA;
      void main(){ vec3 o=uCam-uBox*0.5; vec3 v=vec3(uWind.x,-1.1-aS.y*0.6,uWind.y); vec3 p=o+mod(aS*uBox+v*uT-o,uBox);
        p.x+=sin(uT*1.3+aS.z*40.0)*0.35; p.z+=cos(uT*1.1+aS.x*40.0)*0.35;
        vec2 r=(p.xz-uCam.xz)/(uBox.xz*0.5); vA=(1.0-smoothstep(0.55,1.0,length(r)))*smoothstep(-0.1,0.5,p.y);
        vec4 mv=viewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(90.0/-mv.z,1.5,7.0)*(0.6+aS.x*0.6); }`,
    fragmentShader:`uniform float uOp; varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; float d=length(c); if(d>0.5||vA<0.01) discard; gl_FragColor=vec4(0.96,0.97,1.0,vA*uOp*(1.0-d*1.6)); }`});
  const pts=new THREE.Points(g,m); pts.frustumCulled=false; pts.renderOrder=5; pts.visible=false; scene.add(pts); SVEV.snow=pts; SVEV.su=u; }
const _evWhite=new THREE.Color(0xe4e8ee);
{ const ap=svDnApply; svDnApply=function(){ const r=ap.apply(this,arguments); try{ const s=SVCL.c.snow||0;
      if(s>0.01&&CUR==='surv'){ svSnowBuild(); const U=SVEV.su; SVEV.snow.visible=true; U.uT.value=G.t; camera.getWorldPosition(U.uCam.value); U.uOp.value=(svClIndoor()?0.15:0.85)*s*(1-SVDN.night*0.4);
        scene.fog.color.lerp(_evWhite,0.45*s*(1-SVDN.night*0.6)); scene.background.copy(scene.fog.color); if(hemi){ hemi.groundColor.lerp(_evWhite,0.5*s); hemi.intensity*=1+0.15*s; } }
      else if(SVEV.snow) SVEV.snow.visible=false; }catch(e){} return r; }; }

/* ---------------- eventos a cada 3 dias ---------------- */
const SVEV={ann:null,act:null,heat:100,snow:null,su:null,t:0,ui:null,vg:null,spT:0,fT:0,colT:0,cl0:'limpo',seenAnn:null};
const SVEV_K=['horda','nevoa','chuva','neve'];
const SVEV_N={horda:'HORDA',nevoa:'NÉVOA',chuva:'TEMPESTADE',neve:'NEVASCA'};
const SVEV_R={horda:'Uma horda enorme está vindo para cá. Amanhã. Reforce a base e guarde munição.',nevoa:'Frente fria: amanhã uma névoa fechada. Eles vão chegar sem você ver.',
  chuva:'Tempestade forte amanhã. Fogueira ao ar livre não aguenta: fique coberto.',neve:'Nevasca amanhã. Junte lenha e fique perto do fogo: o frio mata.'};
const SVEV_CL={nevoa:'neblina',chuva:'tempestade',neve:'neve'};
function svEvNow(){ return (SVDN.day|0)*24+SVDN.h; }
function svEvPick(day){ const R=svRng(((SV.run>>>0)^Math.imul(day+1,0x9E3779B1))>>>0); let k=SVEV_K[Math.floor(R()*SVEV_K.length)]; if(SVEV.lastK===k) k=SVEV_K[(SVEV_K.indexOf(k)+1+Math.floor(R()*3))%4]; const h0=7+Math.floor(R()*11), dur=12+Math.floor(R()*7); return {day,k,t0:day*24+h0,t1:day*24+h0+dur}; }
function svEvAnnounce(A,quiet){ SVEV.ann=A; if(quiet) return; banner('RÁDIO · AVISO',SVEV_R[A.k],'gold'); try{ Snd.ui('tick'); }catch(e){} }
function svEvStart(A){ SVEV.act=A; SVEV.ann=null; SVEV.lastK=A.k; SVEV.spT=10; SVEV.cl0=SVCL.k; if(SVEV_CL[A.k]) svClSet(SVEV_CL[A.k]);
  banner('EVENTO: '+SVEV_N[A.k],{horda:'Eles estão chegando. Muitos.',nevoa:'Não dá para ver nada. Escute.',chuva:'Procure abrigo. O fogo lá fora não aguenta.',neve:'Fique perto do fogo ou dentro de casa.'}[A.k],'red'); }
function svEvEnd(){ const A=SVEV.act; SVEV.act=null; if(A&&SVEV_CL[A.k]) svClSet(SVCL.auto?SVEV.cl0:'limpo'); banner('O EVENTO PASSOU',A?SVEV_N[A.k].toLowerCase()+' terminou':'',''); }
/* anfitrião ou solo decide; o convidado copia */
V9HS.get.svev=()=>(NET.mode==='host'&&CUR==='surv')?[SVEV.ann?SVEV_K.indexOf(SVEV.ann.k):-1,SVEV.ann?SVEV.ann.day:0,SVEV.ann?SVEV.ann.t0:0,SVEV.ann?SVEV.ann.t1:0,SVEV.act?SVEV_K.indexOf(SVEV.act.k):-1,SVEV.act?SVEV.act.t1:0]:0;
V9HS.set.svev=o=>{ if(NET.mode!=='client'||!Array.isArray(o)||CUR!=='surv') return; const ak=SVEV_K[o[0]], ck=SVEV_K[o[4]];
  if(ak&&(!SVEV.ann||SVEV.ann.day!==o[1])) svEvAnnounce({day:o[1],k:ak,t0:o[2],t1:o[3]},false); if(!ak) SVEV.ann=null;
  if(ck&&!SVEV.act) svEvStart({k:ck,t0:0,t1:o[5]}); else if(!ck&&SVEV.act) svEvEnd(); };
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing'||typeof SVDN==='undefined'||!SV.run) return; dt=Math.min(dt||0.016,0.1); const T=svEvNow(), d=SVDN.day|0;
  if(NET.mode!=='client'){
    if(!SVEV.act&&!SVEV.ann&&(d+1)%3===0&&SVEV.doneDay!==d+1){ svEvAnnounce(svEvPick(d+1)); }
    if(SVEV.ann&&T>=SVEV.ann.t0){ SVEV.doneDay=SVEV.ann.day; svEvStart(SVEV.ann); }
    if(SVEV.act&&T>=SVEV.act.t1) svEvEnd();
    if(SVEV.act) svEvTick(dt); }
  if(SVEV.act&&SVEV_CL[SVEV.act.k]&&SVCL.k!==SVEV_CL[SVEV.act.k]){ SVEV.fT-=dt; if(SVEV.fT<=0){ SVEV.fT=4; svClSet(SVEV_CL[SVEV.act.k]); } }
  svEvCold(dt); svEvHud(); });
function svEvTick(dt){ const A=SVEV.act; SVEV.spT-=dt;
  if(A.k==='horda'&&SVEV.spT<=0){ SVEV.spT=25+Math.random()*15; const b=typeof svRsBed==='function'&&svRsBed(), bx=b?svFrX(b):P.pos.x, bz=b?svFrZ(b):P.pos.z, near=Math.hypot(P.pos.x-bx,P.pos.z-bz)<120;
    svNbWave(near?bx:P.pos.x,near?bz:P.pos.z,5+Math.floor(Math.random()*4)+Math.floor((SVDN.day|0)/6),60,95,true); }
  if(A.k==='nevoa'&&SVEV.spT<=0){ SVEV.spT=50+Math.random()*30; svNbWave(P.pos.x,P.pos.z,2+Math.floor(Math.random()*3),28,45,false); }
  if(A.k==='chuva'){ SVEV.colT-=dt; if(SVEV.colT<=0){ SVEV.colT=8; for(const p of SVBM.pieces){ if(p.t!=='fire'||!p.svx||!p.svx.on||indoor[p.gz*MW+p.gx]) continue; if(Math.random()<0.25){ p.svx.on=0; try{ svPcRefresh(p); }catch(e){} const x=svFrX(p), z=svFrZ(p); if(Math.hypot(x-P.pos.x,z-P.pos.z)<30) toast('A chuva apagou a fogueira.',{bad:true}); try{ wPuff(x,0.4,z,4,0x8a8682,0.7,2.8,0.7,0.5); }catch(e){} } } } } }
/* frio: neve (forte) e tempestade (fraco); fogo e casa esquentam */
function svEvWarm(){ for(const p of SVBM.pieces){ if(!(p.t==='forno'||(p.t==='fire'&&p.svx&&p.svx.on))) continue; if(Math.hypot(svFrX(p)-P.pos.x,svFrZ(p)-P.pos.z)<4.2) return true; } return false; }
function svEvCold(dt){ if(P.down){ return; } const s=SVCL.c.snow||0, rain=SVCL.c.rain||0, ind=svClIndoor(), warm=svEvWarm();
  const cold=ind||warm?0:s*0.55+(rain>0.6?0.18:0);
  if(cold>0.01) SVEV.heat=Math.max(0,SVEV.heat-cold*dt); else SVEV.heat=Math.min(100,SVEV.heat+dt*(warm?3:ind?1.5:0.6));
  if(SVEV.heat<45) svNeedAdd('fome',-dt*0.04*(1-SVEV.heat/45));
  if(SVEV.heat<18){ SVEV.colT2=(SVEV.colT2||0)-dt; if(SVEV.colT2<=0){ SVEV.colT2=2.5; try{ hurtPlayer(1.6+(18-SVEV.heat)*0.08,null); }catch(e){} if(SVEV.heat<5) shake(0.03); } } }
{ const sk=v9SpeedK; v9SpeedK=function(){ const r=sk.apply(this,arguments); if(CUR!=='surv') return r; const s=SVCL.c.snow||0; return r*(s>0.05&&!svClIndoor()?1-0.12*s:1)*(SVEV.heat<25?0.92:1); }; }
v9Css(`#svev{position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:12;pointer-events:none;font:600 13px Rajdhani,sans-serif;letter-spacing:.16em;color:#f2d27a;text-shadow:0 2px 5px #000;text-align:center;white-space:nowrap}
#svev .r{color:#ef6a5a}#svev .c{display:block;margin-top:3px;color:#9ad0ff;letter-spacing:.1em}#svev .c i{display:inline-block;width:80px;height:5px;background:#ffffff22;vertical-align:middle;margin-left:6px}#svev .c i b{display:block;height:100%;background:#9ad0ff}
#svevv{position:fixed;inset:0;z-index:11;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(200,225,255,.55) 100%);transition:opacity 1s}`);
function svEvHud(){ let el=SVEV.ui; if(!el||!el.isConnected){ el=SVEV.ui=v9El('div',''); el.id='svev'; document.body.appendChild(el); const v=v9El('div',''); v.id='svevv'; document.body.appendChild(v); SVEV.vg=v; }
  const T=svEvNow(); let h='';
  if(SVEV.act){ const left=Math.max(0,Math.ceil(SVEV.act.t1-T)); h=`<span class="r">⚠ EVENTO: ${SVEV_N[SVEV.act.k]} · ${left} h</span>`; }
  else if(SVEV.ann){ const left=Math.max(0,Math.ceil(SVEV.ann.t0-T)); h=`⚠ RÁDIO: ${SVEV_N[SVEV.ann.k]} em ${left} h`; }
  if(SVEV.heat<99) h+=`<span class="c">${SVEV.heat<18?'CONGELANDO':'FRIO'} <i><b style="width:${Math.round(SVEV.heat)}%"></b></i></span>`;
  const show=h&&!(typeof SVI!=='undefined'&&SVI.open); el.style.display=show?'':'none'; if(show&&el.innerHTML!==h) el.innerHTML=h;
  if(SVEV.vg) SVEV.vg.style.opacity=String(clamp((60-SVEV.heat)/60,0,1)*0.9); }
v9On('always',()=>{ if(CUR==='surv') return; if(SVEV.ui) SVEV.ui.style.display='none'; if(SVEV.vg) SVEV.vg.style.opacity='0'; if(SVEV.snow) SVEV.snow.visible=false; });
{ const b0=svBegin; svBegin=function(){ SVEV.ann=null; SVEV.act=null; SVEV.heat=100; SVEV.doneDay=null; SVEV.lastK=null; return b0.apply(this,arguments); }; }
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ if(d) d.ev={ann:SVEV.ann,act:SVEV.act,heat:Math.round(SVEV.heat),dd:SVEV.doneDay,lk:SVEV.lastK}; }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments); try{ const e=d&&d.ev; if(e){ SVEV.ann=e.ann||null; SVEV.heat=e.heat!=null?e.heat:100; SVEV.doneDay=e.dd; SVEV.lastK=e.lk; if(e.act){ SVEV.act=null; svEvStart(e.act); } } }catch(err){} return r; }; }
CMDS.sv_evento={cheat:1,d:'sv_evento [horda|nevoa|chuva|neve|aviso|fim] · eventos a cada 3 dias (aviso = anuncia o próximo para daqui 1 h)',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  const k=String(a[0]||''), T=svEvNow();
  if(SVEV_K.includes(k)){ if(SVEV.act) svEvEnd(); svEvStart({day:SVDN.day|0,k,t0:T,t1:T+14}); cprint('evento: '+k); return; }
  if(k==='aviso'){ const A=svEvPick((SVDN.day|0)+1); A.t0=T+1; A.t1=T+15; svEvAnnounce(A); cprint('aviso: '+A.k); return; }
  if(k==='fim'){ if(SVEV.act) svEvEnd(); SVEV.ann=null; cprint('sem evento'); return; }
  cprint(`agora: ${SVEV.act?SVEV.act.k:'nada'} · próximo: ${SVEV.ann?SVEV.ann.k+' dia '+SVEV.ann.day:'dia '+(Math.ceil(((SVDN.day|0)+1)/3)*3)} · calor ${Math.round(SVEV.heat)}%`,'ok'); }};
