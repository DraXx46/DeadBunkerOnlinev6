/* ============================================================
   AP · terceira pessoa v3 (referência: Arc Raiders), só o próprio jogador na Sobrevivência
   PERNAS
   - pés de verdade: cada pé segue uma trajetória (apoio no chão / passo no ar) e a perna chega nele por IK de dois ossos
     (quadril, joelho); o quadril desce para o pé de apoio nunca flutuar nem afundar. A distância que o pé anda no
     apoio é a mesma que o corpo anda: não escorrega
   - tornozelo e dedos (ossos do Sargento 3D): pé chato no apoio, calcanhar sobe e dobra os dedos ao sair, ponta sobe no passo
   - repouso humano: peso numa perna (troca de tempos em tempos), quadril caído para o lado, a outra perna solta,
     coluna curva, respiração nos ombros, olha em volta; nunca "reto de pau"
   - andar normal = trote (fase no ar curta, braços com cotovelo dobrado); Shift = corrida de verdade (passada longa,
     joelho alto, calcanhar no glúteo, corpo inclinado, braços batendo)
   - qualquer direção: passos de lado e de costas pela direção do movimento; o quadril vira para o passo e o peito volta
   - virar parado dá passinhos; arrancada/freada/curva inclinam; pouso do pulo afunda conforme a queda
   CORPO
   - coluna em 3 ossos (Spine, Spine1, Spine2) e pescoço dividem a inclinação: curva, não dobra num ponto só
   - clavícula: ombros sobem com a respiração e na corrida, ombro de apoio vai à frente mirando
   ARMAS (cada classe tem posturas próprias; mão direita no cabo e esquerda no guarda-mão por IK)
   - pistola, revólver, submetralhadora, fuzil/besta/raio, escopeta, pesada (metralhadora e Barrett), armas brancas
     de uma mão (faca, facão, pé de cabra, cano), de duas mãos (taco, machado) e desarmado
   - livre: arma baixa e atravessada (low ready); combate: arma no ombro apontando; mira: ombro, bochecha na coronha
   - corrida tática: fuzil/sub/escopeta com o cano para cima no peito; pistola para cima perto do rosto e o outro braço
     batendo; pesada atravessada embaixo, passada mais pesada; desarmado braços a 90°; arma de duas mãos atravessada
   - X troca o ombro (câmera e pegada): a arma passa para o outro lado e as mãos trocam no cabo
   - pulo por arma, deslizar, rastejar caído (cooperativo), pular cerca, golpes por estilo (taco, facão, machado, socos),
     recarga por classe (pente, cartucho a cartucho, revólver, ferrolho, besta), ferrolho/bomba depois do tiro, recuo
     por classe, troca de arma abaixando
   Console: sv_tps2 [0|1] · sv_ombro
   ============================================================ */
const SVTP={on:true,F:null,cmb:0,vx:0,vz:0,spd:0,ph:0,J:{},fake:null,sh:1,shT:1,hs:1,wl:1,wlT:6,lookT:3,lkY:0,lkP:0,lkYT:0,lkPT:0,
  ox:null,oz:null,oy:0,vy:0,airT:0,land:0,landV:0,lead:1,turnAcc:0,turnT:0,lastF:null,rk:0,rkV:0,rkR:0,rkRV:0,act:0,actK:'',rl0:0,rlWas:false,
  sw0:0,prop:null,propId:null,propHand:null,t:0,mv:0,run:0,trot:0,cr:0,stride:2};
try{ if(localStorage.getItem('bdm_sv_tps2')==='0') SVTP.on=false; if(localStorage.getItem('bdm_sv_ombro')==='-1'){ SVTP.sh=SVTP.shT=SVTP.hs=-1; } }catch(e){}
const svTpWrap=a=>{ a=a%(Math.PI*2); if(a>Math.PI) a-=Math.PI*2; if(a<-Math.PI) a+=Math.PI*2; return a; };
const svTpSS=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const svTpEase=t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
/* mola por valor (sem tranco quando muda de estado) */
function svTpJ(key,target,dt,rate){ const J=SVTP.J; const v=J[key]; const k=1-Math.exp(-dt*(rate||18)); const n=v==null?target:v+(target-v)*k; J[key]=n; return n; }
function svTpJA(key,target,dt,rate){ const J=SVTP.J; const v=J[key]; const k=1-Math.exp(-dt*(rate||18)); const n=v==null?target:v+svTpWrap(target-v)*k; J[key]=svTpWrap(n); return J[key]; }
/* mola com massa (balança um pouco antes de parar) */
function svTpM(key,target,dt,w,z){ const J=SVTP.J; let s=J[key]; if(!s){ s=J[key]={x:target,v:0}; } w=w||14; z=z==null?0.7:z; const n=Math.ceil(dt/0.008)||1, h=dt/n;
  for(let i=0;i<n;i++){ const a=w*w*(target-s.x)-2*z*w*s.v; s.v+=a*h; s.x+=s.v*h; } return s.x; }
const SVTPV={a:new THREE.Vector3(),b:new THREE.Vector3(),c:new THREE.Vector3(),d:new THREE.Vector3(),e:new THREE.Vector3(),f:new THREE.Vector3(),m:new THREE.Matrix4(),n:new THREE.Matrix4(),o:new THREE.Matrix4(),q:new THREE.Quaternion(),q2:new THREE.Quaternion(),q3:new THREE.Quaternion(),eu:new THREE.Euler()};
const SVTPX=new THREE.Vector3(1,0,0), SVTPY=new THREE.Vector3(0,1,0);

/* ---------------- classes de arma ---------------- */
const SVTP_MEL2={taco:1,taco_pregos:1,machado:1};
function svTpCls(w){ if(!w) return 'none'; if(w==='fists') return 'none'; if(w.indexOf('mel:')===0) return SVTP_MEL2[w.slice(4)]?'mel2':'mel1';
  const d=WEAPONS[w]; const s=d&&d.snd; if(s==='pistol'||s==='revolver') return 'pistol'; if(s==='smg') return 'smg'; if(s==='shotgun'||s==='doom') return 'shotgun';
  if(s==='lmg'||s==='sniper') return 'heavy'; return 'rifle'; }
/* recarga: como a classe recarrega */
function svTpRlKind(w){ if(w==='python') return 'rev'; if(w==='kar98k') return 'bolt'; if(w==='trench') return 'shell'; if(w==='db') return 'break'; if(w==='xbow') return 'xbow'; if(w==='mg42') return 'belt'; return 'mag'; }
/* postura por classe (direita: x+ = lado da arma; coordenadas do peito; a = 's' coronha, 'g' cabo; o = 'c' peito, 'a' mira) */
const SVTP_ST={
  /* car = pronto baixo como na foto de referência do usuário (coronha no peito perto do ombro, arma na diagonal cruzando o corpo, mão de apoio na altura do quadril); spr = corrida com a arma na diagonal do peito;
     cf = quanto a arma segue o giro do peito (0 = só o corpo; o peito inclina na corrida e no agachar) */
  rifle:{ aim:{p:[0.125,1.36,0.07],a:'s',o:'a'}, rdy:{p:[0.14,1.31,0.05],a:'s',o:'a'}, car:{p:[0.13,1.35,0.1],a:'s',o:'c',r:[-0.52,0.95,0.55],cf:0.35},
          spr:{p:[0.06,1.19,0.2],a:'g',o:'c',r:[0.72,1.0,-0.3],cf:0.3}, sup:1, blade:0.42 },
  smg:{ aim:{p:[0.12,1.365,0.08],a:'s',o:'a'}, rdy:{p:[0.13,1.31,0.07],a:'s',o:'a'}, car:{p:[0.12,1.35,0.1],a:'s',o:'c',r:[-0.5,0.9,0.5],cf:0.35},
          spr:{p:[0.12,1.10,0.18],a:'g',o:'c',r:[-0.55,0.55,0.35],cf:0.3}, sup:1, blade:0.36 },
  shotgun:{ aim:{p:[0.125,1.355,0.07],a:'s',o:'a'}, rdy:{p:[0.14,1.30,0.05],a:'s',o:'a'}, car:{p:[0.13,1.35,0.1],a:'s',o:'c',r:[-0.52,0.95,0.55],cf:0.35},
          spr:{p:[0.06,1.19,0.2],a:'g',o:'c',r:[0.66,1.0,-0.3],cf:0.3}, sup:1, blade:0.42 },
  heavy:{ aim:{p:[0.13,1.35,0.07],a:'s',o:'a'}, rdy:{p:[0.16,1.19,-0.02],a:'s',o:'a'}, car:{p:[0.17,1.04,0.15],a:'g',o:'c',r:[-0.22,0.28,0.12],cf:0.35},
          spr:{p:[0.14,1.02,0.17],a:'g',o:'c',r:[-0.35,0.5,0.25],cf:0.3}, sup:1, blade:0.5 },
  pistol:{ aim:{p:[0.035,1.405,0.43],a:'g',o:'a'}, rdy:{p:[0.06,1.28,0.36],a:'g',o:'a'}, car:{hand:1}, spr:{hand:1}, sup:0, blade:0.22 }
};
/* polos dos cotovelos (lado, trás) por classe e postura: p = mão do cabo, s = mão de apoio */
const SVTP_PL={
  rifle:{ car:{p:[0.35,0.55],s:[0.12,0.25]}, spr:{p:[0.3,0.5],s:[0.25,0.3]}, rdy:{p:[0.45,0.45],s:[0.0,0.15]}, aim:{p:[0.32,0.5],s:[-0.05,0.05]} } };
SVTP_PL.smg=SVTP_PL.shotgun=SVTP_PL.pistol=SVTP_PL.rifle;
SVTP_PL.heavy={ car:{p:[0.3,0.6],s:[0.2,0.2]}, spr:{p:[0.3,0.6],s:[0.25,0.25]}, rdy:{p:[0.4,0.5],s:[0.05,0.15]}, aim:{p:[0.45,0.4],s:[-0.05,0.05]} };
/* ---------------- entrada: do jogo ou falsa (teste) ---------------- */
function svTpWeapon(){ const fk=SVTP.fake; if(fk&&fk.w!=null) return fk.w; if(P.down===1){ const s=curSlot&&curSlot(); return s&&svTpCls(s.id)==='pistol'?s.id:'fists'; }
  const un=typeof svUnarmed==='function'&&svUnarmed(); if(un||Wp.knifeOut){ const m=typeof SVB!=='undefined'&&SVB.melee; return m?'mel:'+m.id:(Wp.knifeOut?'mel:faca':'fists'); }
  const s=curSlot&&curSlot(); return s&&s.id?s.id:'fists'; }
function svTpIn(dt){ const fk=SVTP.fake, S={};
  if(fk){ S.vx=fk.vx||0; S.vz=fk.vz||0; S.yaw=fk.yaw||0; S.pitch=fk.pitch||0; S.spr=!!fk.spr; S.cr=fk.cr||0; S.y=fk.y||0; S.ads=fk.ads||0; S.cmb=!!fk.cmb||(fk.ads||0)>0.1;
    S.down=!!fk.down; S.slide=fk.slide!=null?fk.slide:-1; S.vault=fk.vault!=null?svTpVaultFake(fk):null; if(S.vault) S.y=S.vault.y; S.rel=fk.rel!=null?fk.rel:-1; S.relT=2.2; S.swap=fk.swap||0;
    S.mel=fk.mel||null; S.vy=fk.vy||0; S.kn=fk.kn||0; S.fire=0;
    if(fk.ia){ SVTP.iaT=(SVTP.iaT||0)+dt; S.ia=Object.assign({t:SVTP.iaT,w:1,face:0,fy:0,low:0,k:0.5},fk.ia); if(S.ia.low>0) S.cr=Math.max(S.cr,S.ia.low); } return S; }
  let vx=0, vz=0; if(SVTP.ox!=null){ vx=(P.pos.x-SVTP.ox)/Math.max(dt,1e-3); vz=(P.pos.z-SVTP.oz)/Math.max(dt,1e-3); if(Math.hypot(vx,vz)>14){ vx=0; vz=0; } }
  SVTP.ox=P.pos.x; SVTP.oz=P.pos.z; S.vx=vx; S.vz=vz; S.yaw=P.yaw; S.pitch=P.pitch; S.spr=!!P.sprinting; S.cr=P.crouch||0; S.y=Math.max(0,P.y||0);
  S.vy=(S.y-SVTP.oy)/Math.max(dt,1e-3); SVTP.oy=S.y; S.ads=P.ads||0; S.down=P.down===1;
  S.slide=(typeof SLD!=='undefined'&&SLD.on)?clamp(SLD.t/(SLD.dur||1.3),0,1):-1;
  S.vault=(typeof SVV!=='undefined'&&SVV.on)?svTpVaultReal():null;
  if(Wp.reloading){ if(!SVTP.rlWas){ SVTP.rl0=Math.max(0.3,Wp.reloadT||1.5); } S.rel=clamp(1-(Wp.reloadT||0)/SVTP.rl0,0,1); S.relT=SVTP.rl0; } else S.rel=-1; SVTP.rlWas=!!Wp.reloading;
  S.swap=Wp.swapT>0?clamp(Wp.swapT/0.45,0,1):0;
  const un=typeof svUnarmed==='function'&&svUnarmed();
  S.mel=null; if(un&&SVH.cd>0&&SVH.dur){ S.mel={k:clamp(SVH.t/SVH.dur,0,1),hk:clamp(SVH.hitAt/SVH.dur,0.15,0.85),st:SVH.style||'soco',back:!!SVH.back}; }
  S.kn=TPS.rp&&TPS.rp.knifeT>0?1-clamp(TPS.rp.knifeT/0.34,0,1):0;
  const busyU=typeof SVAN!=='undefined'&&SVAN.code;
  S.cmb=svTpCombat(dt)||(!!S.mel)||S.kn>0; S.use=!!busyU;
  S.ia=typeof svTpIaState==='function'?svTpIaState(dt):null; if(S.ia&&S.ia.low>0) S.cr=Math.max(S.cr,S.ia.low); return S; }
/* estado de combate: mirando, atirando, golpeando, recarregando */
function svTpCombat(dt){ const ads=(P.ads||0)>0.12||IN.ads, fire=IN.fire&&!(typeof busy==='function'&&busy())&&!(typeof svUnarmed==='function'&&svUnarmed());
  if(ads||fire||Wp.reloading) SVTP.cmb=1.6; else SVTP.cmb=Math.max(0,SVTP.cmb-dt); return SVTP.cmb>0; }

/* ---------------- medidas do boneco ---------------- */
function svTpRig(rp){ const p=rp.parts; if(p._svR&&p._svR.body===p.body) return p._svR; const R={body:p.body};
  R.up=p.head.parent||p.chest; R.hipY=p.legL.position.y; R.hipX=Math.abs(p.legL.position.x)||0.08;
  R.L1=Math.abs(rp.kneeL?rp.kneeL.position.y:0.4)||0.4; R.L2=R.L1*1.12; R.ank=Math.max(0.06,R.hipY-R.L1-R.L2); R.foot=0.2; R.heel=0.06;
  if(p.mx&&MXC.data[p.cid]){ const D=MXC.data[p.cid], s=D.lSide, pos=k=>D.pos(k); const up=pos(s+'UpLeg'), kn=pos(s+'Leg'), ft=pos(s+'Foot'), to=pos(s+'ToeBase');
    R.L1=up.distanceTo(kn); R.L2=kn.distanceTo(ft); R.ank=ft.y; R.foot=Math.hypot(to.z-ft.z,to.y-ft.y); R.D=D; R.mx=1; }
  R.Lsum=R.L1+R.L2; p._svR=R; return R; }

/* ---------------- perna por IK (alvo do tornozelo no espaço do personagem) ---------------- */
const _svTpLgT=new THREE.Vector3(), _svTpLgQ=new THREE.Quaternion();
function svTpLeg(leg,knee,R,body,tx,ty,tz){ const t=_svTpLgT.set(tx,ty,tz).sub(body.position).applyQuaternion(_svTpLgQ.copy(body.quaternion).invert()).sub(leg.position);
  const L1=R.L1, L2=R.L2; let D=t.length(); D=clamp(D,Math.abs(L1-L2)+0.02,(L1+L2)*0.9995);
  const ck=clamp((L1*L1+L2*L2-D*D)/(2*L1*L2),-1,1), k=Math.PI-Math.acos(ck);
  const ay=-(L1+L2*Math.cos(k)), az=-L2*Math.sin(k); const ab=Math.hypot(ay,az), sc=D/Math.max(1e-4,t.length());
  const dx=t.x*sc, dy=t.y*sc, dz=t.z*sc; const sz=clamp(dx/Math.max(0.05,-ay),-0.9,0.9), tz0=Math.asin(sz);
  const Y0=ay*Math.cos(tz0), Z0=az; const tx0=Math.atan2(dz,dy)-Math.atan2(Z0,Y0);
  leg.rotation.set(svTpWrap(tx0),0,tz0); if(knee) knee.rotation.set(k,0,0); return {x:svTpWrap(tx0),z:tz0,k}; }

/* ---------------- ossos extras do Sargento 3D: coluna, pescoço, pés, dedos do pé ---------------- */
const _svTpBq=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()], _svTpBI=new THREE.Quaternion();
function svTpBonesPost(rp){ const p=rp.parts; if(!p||!p.mx||!p.mxBones) return; const R=p._svR, D=R&&R.D; if(!D) return; const B=p.mxBones, I=D.idx, rq=D.rq, X=p._svX; if(!X) return;
  const sl=(o,a)=>o.copy(_svTpBI).slerp(p.chest.quaternion,a);
  const set=(ci,pi,Ep,Ec)=>{ if(ci==null||pi==null) return; const b=B[ci]; b.quaternion.copy(rq[pi]).invert(); if(Ep) b.quaternion.multiply(_svTpBq[4].copy(Ep).invert()); if(Ec) b.quaternion.multiply(Ec); b.quaternion.multiply(rq[ci]); };
  /* coluna: 30% / 65% / 100% da rotação do peito */
  const e1=sl(_svTpBq[0],0.3), e2=sl(_svTpBq[1],0.65); set(I.Spine,I.Hips,null,e1); set(I.Spine1,I.Spine,e1,e2); set(I.Spine2,I.Spine1,e2,p.chest.quaternion);
  /* pescoço leva 40% da cabeça */
  if(I.Neck!=null&&I.Head!=null){ const hn=_svTpBq[2].copy(_svTpBI).slerp(p.head.quaternion,0.4); set(I.Neck,I.Spine2,null,hn); set(I.Head,I.Neck,hn,p.head.quaternion); }
  /* pés e dedos */
  for(const [g,side] of [['L',D.lSide],['R',D.rSide]]){ const f=X['f'+g]; if(!f) continue; const fi=I[side+'Foot'], li=I[side+'Leg'], ti=I[side+'ToeBase'];
    const Ef=_svTpBq[3].setFromEuler(SVTPV.eu.set(f.a,f.y,0,'YXZ')); set(fi,li,null,Ef);
    if(ti!=null){ const Et=_svTpBq[2].setFromAxisAngle(SVTPX,f.t); set(ti,fi,null,Et); } } }
function svTpHookBones(rp){ const root=rp.body; if(!root||root._svPost) return; root._svPost=1; const u0=root.updateMatrixWorld;
  root.updateMatrixWorld=function(f){ const r=u0.apply(this,arguments); if(SVTP.on&&typeof TPS!=='undefined'&&rp.parts&&rp.parts._svX){ if(rp===TPS.rp){ try{ svTpBonesPost(rp); THREE.Object3D.prototype.updateMatrixWorld.call(this,true); }catch(e){} } else if(rp._svS&&typeof svRBones==='function'){ try{ svRBones(rp); THREE.Object3D.prototype.updateMatrixWorld.call(this,true); }catch(e){} } } return r; }; }
/* clavícula: frente/sobe (rad) com o braço acompanhando */
function svTpClav(arm,fwd,up){ const U=arm.userData; if(!U||!U.piv||!U.shR) return; const sx=Math.sign(U.shR.x-U.piv.x)||1;
  const q=U._cq||(U._cq=new THREE.Quaternion()); q.setFromEuler(SVTPV.eu.set(0,sx*((typeof MXC!=='undefined'?MXC.clavFwd:0.06)+fwd),-sx*((typeof MXC!=='undefined'?MXC.clavDrop:0.2)-up),'YXZ'));
  U.clav=q; arm.position.copy(U.shR).sub(U.piv).applyQuaternion(q).add(U.piv); }
/* braço por ângulos: pitch (− = à frente), abre (+ = para fora), torce, cotovelo (+ = dobra) */
function svTpArm(arm,pitch,out,tw,elb){ const sx=Math.sign(arm.position.x)||1; arm.rotation.set(pitch,-sx*tw,sx*out); const fo=arm.userData.fo; if(fo) fo.rotation.set(-elb,0,0); }
function svTpFing(arm,c){ const U=arm.userData; if(!U) return; U.fc=U.fc||[0,0,0,0,0]; for(let i=0;i<5;i++) U.fc[i]=c[i]; }

/* desvio do peito que aparece em relação ao peito do AP (B0: o quadril da captura sobe/desce o tronco) */
function svTpDG(){ return typeof SVMC!=='undefined'&&SVMC.on&&SVMC.dG&&SVMC.wL>0.003?SVMC.dG:null; }
/* ---------------- arma: cabo, guarda-mão, coronha (no espaço do gunH) ---------------- */
/* tamanho das armas na terceira pessoa: o Sargento tem 1,66 m e braços curtos (0,4 m); a 0,85 a coronha não cabia no ombro
   com a mão no cabo (a arma recuava para trás do ombro). 0,74 deixa a arma na proporção de uma arma real para essa altura */
const SVTP_GSC=0.74;
function svTpGrip(rp){ for(const c of rp.gunH.children){ if(!c.userData._svSc){ c.userData._svSc=1; c.scale.multiplyScalar(SVTP_GSC); rp._svGK=null; } }
  const k=rp.w+':'+(rp.gunH.children.length); if(rp._svGK===k&&rp._svG!==undefined) return rp._svG; rp._svGK=k;
  const h=rp.gunH; h.updateMatrixWorld(true); const inv=SVTPV.n.copy(h.matrixWorld).invert(), M=SVTPV.m, v=SVTPV.a, P=[];
  h.traverse(o=>{ if(!o.isMesh||!o.geometry||!o.geometry.attributes.position||!o.visible) return; M.multiplyMatrices(inv,o.matrixWorld); const pos=o.geometry.attributes.position, st=Math.max(1,Math.floor(pos.count/1500));
    for(let i=0;i<pos.count;i+=st){ v.fromBufferAttribute(pos,i).applyMatrix4(M); P.push(v.x,v.y,v.z); } });
  if(P.length<9){ rp._svG=null; return null; }
  let z0=1e9,z1=-1e9,y0=1e9,y1=-1e9,xs=0; for(let i=0;i<P.length;i+=3){ z0=Math.min(z0,P[i+2]); z1=Math.max(z1,P[i+2]); y0=Math.min(y0,P[i+1]); y1=Math.max(y1,P[i+1]); xs+=P[i]; }
  const L=z1-z0, H=y1-y0, cx=xs/(P.length/3);
  let gy=1e9, gz=0, gn=0; const zr=z0+L*0.5; for(let i=0;i<P.length;i+=3) if(P[i+2]<zr&&P[i+1]<gy) gy=P[i+1];
  for(let i=0;i<P.length;i+=3) if(P[i+2]<zr&&P[i+1]<gy+H*0.3){ gz+=P[i+2]; gn++; } gz=gn?gz/gn:z0+L*0.25;
  const R=[cx,Math.min(gy+H*0.5,gy+H*0.55),gz];
  let Lp; if(L<0.34) Lp=[cx-0.03,R[1]-0.015,R[2]+0.015]; else { const zf=Math.min(z0+L*0.66,R[2]+0.17+Math.max(0,L-0.9)*0.12); let fy=1e9; for(let i=0;i<P.length;i+=3) if(Math.abs(P[i+2]-zf)<L*0.06&&P[i+1]<fy) fy=P[i+1]; Lp=[cx,(fy<1e8?fy:y0)+0.012,zf]; }
  let sy=0, sn=0; for(let i=0;i<P.length;i+=3) if(P[i+2]<z0+0.05){ sy+=P[i+1]; sn++; } const Sk=[cx,sn?sy/sn:(y0+y1)/2,z0];
  const top=y1; const A=SVTP_GA[rp.w];
  /* pontos medidos em cada modelo (frações do comprimento a partir da coronha e da altura a partir de baixo): o cálculo
     automático achava o carregador no lugar do cabo e a mão de apoio ia parar embaixo do carregador */
  if(A&&L>0.3){ const at=(f)=>[cx,y0+f[1]*(top-y0),z0+f[0]*L]; R[0]=cx; const r=at(A.r); R[1]=r[1]; R[2]=r[2]; if(A.l) Lp=at(A.l); if(A.s){ const s2=at(A.s); Sk[1]=s2[1]; Sk[2]=s2[2]; } }
  rp._svG={R,L:Lp,S:Sk,len:L,top,z0,z1,y0,cx,pist:L<0.34,lMin:A&&A.lm!=null?z0+A.lm*L:null}; return rp._svG; }

/* pegada medida por arma: r = cabo (palma), l = guarda-mão (palma por baixo), s = coronha (centro da soleira), lm = o mais
   para trás que a mão de apoio pode escorregar no guarda-mão quando o braço não alcança (os braços do Sargento são curtos:
   mirando, a mão de apoio alcança ~0,4 m à frente da coronha; antes a arma recuava e a coronha saía do ombro). [fração do comprimento a partir da
   coronha, fração da altura a partir do ponto mais baixo] — conferido nas fotos de lado de cada modelo (tests/dev/tps_sheet.py) */
const SVTP_GA={
  thompson:{r:[0.43,0.33],l:[0.80,0.50],s:[0.0,0.72],lm:0.60}, mp40:{r:[0.42,0.47],l:[0.78,0.55],s:[0.02,0.62],lm:0.60},
  ppsh:{r:[0.44,0.40],l:[0.80,0.52],s:[0.02,0.60],lm:0.58}, stg44:{r:[0.29,0.30],l:[0.64,0.44],s:[0.0,0.62],lm:0.50},
  garand:{r:[0.27,0.34],l:[0.60,0.54],s:[0.0,0.60],lm:0.45}, kar98k:{r:[0.26,0.42],l:[0.55,0.42],s:[0.0,0.35],lm:0.40},
  trench:{r:[0.37,0.42],l:[0.68,0.14],s:[0.0,0.40],lm:0.48}, db:{r:[0.33,0.28],l:[0.65,0.46],s:[0.0,0.55],lm:0.46},
  doom:{r:[0.30,0.38],l:[0.78,0.50],s:[0.0,0.62],lm:0.50}, bar:{r:[0.21,0.33],l:[0.56,0.55],s:[0.0,0.55],lm:0.42},
  mg42:{r:[0.28,0.42],l:[0.62,0.62],s:[0.0,0.70],lm:0.44}, ptrs:{r:[0.24,0.38],l:[0.58,0.60],s:[0.0,0.62],lm:0.36},
  ray:{r:[0.24,0.30],l:[0.62,0.55],s:[0.0,0.65],lm:0.45}, xbow:{r:[0.37,0.25],l:[0.60,0.45],s:[0.0,0.40],lm:0.45}
};
/* ---------------- IK do braço (dois ossos, cotovelo na direção do polo) ---------------- */
function svTpIK(arm,T,pole,w){ if(w<=0.001) return; const fo=arm.userData.fo, hd=arm.userData.hand; if(!fo||!hd) return; const V=SVTPV;
  const par=arm.parent; par.updateMatrixWorld(true); const t=V.b.copy(T); par.worldToLocal(t); t.sub(arm.position);
  const pl=V.c.copy(pole).transformDirection(V.n.copy(par.matrixWorld).invert());
  const a1=fo.position, a2=hd.position, l1=a1.length(), l2=a2.length(); const d=clamp(t.length(),Math.abs(l1-l2)+0.02,(l1+l2)*0.995);
  const E=(bd)=>V.d.copy(a2).applyAxisAngle(SVTPX,-bd).add(a1); let lo=0, hi=2.7; for(let i=0;i<22;i++){ const m=(lo+hi)/2; if(E(m).length()>d) lo=m; else hi=m; } const bend=(lo+hi)/2;
  const u=E(bend).clone().normalize(); const pe=a1.clone().sub(u.clone().multiplyScalar(a1.dot(u))); if(pe.lengthSq()<1e-8) pe.set(0,0,1); pe.normalize();
  const U=t.normalize(); const Pp=pl.sub(U.clone().multiplyScalar(pl.dot(U))); if(Pp.lengthSq()<1e-6) Pp.set(0,-1,0); Pp.normalize();
  const A=new THREE.Matrix4().makeBasis(u,pe,u.clone().cross(pe)), B=new THREE.Matrix4().makeBasis(U,Pp,U.clone().cross(Pp));
  const q=V.q.setFromRotationMatrix(B.multiply(A.transpose()));
  if(w>=0.999){ arm.quaternion.copy(q); fo.rotation.set(-bend,0,0); } else { arm.quaternion.slerp(q,w); fo.rotation.set(lerp(fo.rotation.x,-bend,w),fo.rotation.y*(1-w),fo.rotation.z*(1-w)); } }
/* palma de verdade: no Sargento 3D o osso da mão (entre o punho e o dedo do meio) */
function svTpPalm(rp,arm,out){ const parts=rp.parts, hd=arm.userData.hand;
  if(parts.mxBones){ let H=arm.userData._svB; if(H===undefined){ H=null; rp.g.updateMatrixWorld(true); const hw=hd.getWorldPosition(new THREE.Vector3()); let bw=null,bd=1e9,bm=null,bmd=1e9; const v=new THREE.Vector3();
      for(const b of parts.mxBones){ b.getWorldPosition(v); const dd=v.distanceTo(hw); if(/Hand$/.test(b.name)&&dd<bd){ bd=dd; bw=b; } }
      if(bw) for(const b of parts.mxBones){ if(!/HandMiddle1$/.test(b.name)) continue; let q=b.parent; while(q&&q!==bw) q=q.parent; if(q===bw){ b.getWorldPosition(v); const dd=v.distanceTo(hw); if(dd<bmd){ bmd=dd; bm=b; } } }
      if(bw) H={w:bw,m:bm}; arm.userData._svB=H; }
    if(H){ H.w.getWorldPosition(out); if(H.m){ const m=H.m.getWorldPosition(SVTPV.f); out.lerp(m,0.55); } return out; } }
  return hd.localToWorld(out.set(0,-0.055,0.01)); }
function svTpReach(rp,arm,T,pole,w){ if(w<=0.001) return; const tt=T.clone(), pm=new THREE.Vector3();
  for(let it=0;it<3;it++){ svTpIK(arm,tt,pole,w); rp.g.updateMatrixWorld(true); svTpPalm(rp,arm,pm); const er=T.clone().sub(pm); if(er.lengthSq()<1e-5) break; tt.addScaledVector(er,0.9*Math.min(1,w*1.4)); } }

/* ---------------- corpo: direção, velocidade, estados ---------------- */
function svTpBody(dt){ const on=tpsLive(); if(!TPS.rp&&!on) return; const rp=tpsAvatar(); rp.g.visible=on; if(!on){ SVTP.ox=null; return; }
  if(!SVTP.fake) tpsGun(rp); svTpHookBones(rp); if(rp.knifeT>0) rp.knifeT=Math.max(0,rp.knifeT-dt); if(rp.recoilT>0) rp.recoilT=Math.max(0,rp.recoilT-dt); const R=svTpRig(rp); const S=svTpIn(dt); SVTP.t+=dt;
  const w=svTpWeapon(), cls=svTpCls(w); S.w=w; S.cls=cls;
  if(SVTP.fake&&SVTP.fake.w!=null&&rp.w!==w&&w.indexOf&&w.indexOf('mel:')!==0&&w!=='fists'&&WEAPONS[w]){ rp.w=w; rp.up=0; try{ setAvatarGun(rp); }catch(e){} TPS.w=w; }
  const gunOn=cls!=='none'&&cls!=='mel1'&&cls!=='mel2';
  if(rp.gunH) rp.gunH.visible=gunOn&&!!rp.w&&rp.w!=='knife'&&!(SVH&&SVH.fists&&!SVTP.fake);
  /* ombro: alvo, câmera (rápida) e mãos (um pouco mais lenta) */
  SVTP.sh=svTpJ('shc',SVTP.shT,dt,9); SVTP.hs=svTpJ('shh',SVTP.shT,dt,4.8); if(typeof TPS!=='undefined') TPS.sh=SVTP.sh;
  /* velocidade suavizada e aceleração */
  const ka=1-Math.exp(-dt*10), pvx=SVTP.vx, pvz=SVTP.vz; SVTP.vx+=(S.vx-SVTP.vx)*ka; SVTP.vz+=(S.vz-SVTP.vz)*ka;
  const spd=Math.hypot(SVTP.vx,SVTP.vz); SVTP.spd=spd; const acc=((SVTP.vx-pvx)*SVTP.vx+(SVTP.vz-pvz)*SVTP.vz)/Math.max(0.3,spd)/Math.max(dt,1e-3);
  const cmb=S.cmb&&!S.down, camF=S.yaw, moveYaw=Math.atan2(-SVTP.vx,-SVTP.vz);
  if(SVTP.F==null) SVTP.F=camF;
  let tgt=SVTP.F; if(cmb||S.vault) tgt=S.vault?S.vault.yaw:camF; else if(spd>0.6&&S.slide<0) tgt=moveYaw; else if(S.slide>=0) tgt=SVTP.F;
  if(S.down) tgt=spd>0.2?moveYaw:SVTP.F;
  if(S.ia&&S.ia.face!=null&&spd<0.6&&!cmb&&!S.vault) tgt=S.ia.face;
  const turnRate=S.vault?20:cmb?15:(spd>3.6?7:9.5); const dF=svTpWrap(tgt-SVTP.F); SVTP.F=svTpWrap(SVTP.F+dF*(1-Math.exp(-dt*turnRate)));
  if(SVTP.lastF!=null&&spd<0.35&&S.y<0.02){ SVTP.turnAcc+=Math.abs(svTpWrap(SVTP.F-SVTP.lastF)); if(SVTP.turnAcc>0.5&&SVTP.turnT<=0){ SVTP.turnT=0.5; SVTP.turnAcc=0; SVTP.turnDir=Math.sign(dF)||1; } } else SVTP.turnAcc=Math.max(0,SVTP.turnAcc-dt);
  SVTP.lastF=SVTP.F; SVTP.turnT=Math.max(0,SVTP.turnT-dt);
  /* velocidade no espaço do corpo: frente e lado */
  const fx=-Math.sin(SVTP.F), fz=-Math.cos(SVTP.F), rx=Math.cos(SVTP.F), rz=-Math.sin(SVTP.F);
  S.vf=SVTP.vx*fx+SVTP.vz*fz; S.vs=SVTP.vx*rx+SVTP.vz*rz; S.spd=spd; S.acc=acc; S.dF=dF; S.turnRate=turnRate; S.cmb=cmb;
  /* no ar e pouso */
  const air=S.y>0.04&&S.slide<0&&!S.vault;
  if(air){ if(SVTP.airT===0){ SVTP.lead=svTpLeadLeg(); SVTP.jRun=clamp(spd/4,0,1); } SVTP.airT+=dt; SVTP.vyMin=Math.min(SVTP.vyMin||0,S.vy); }
  else { if(SVTP.airT>0.18){ SVTP.landV=clamp(0.25+Math.max(0,-(SVTP.vyMin||0))*0.11+SVTP.airT*0.25,0.2,1); SVTP.landT=0; } SVTP.airT=0; SVTP.vyMin=0; }
  if(SVTP.landT!=null){ SVTP.landT+=dt; if(SVTP.landT>0.7) SVTP.landT=null; }
  S.air=air; rp.x=SVTP.fake?(SVTP.fake.px||0):P.pos.x; rp.z=SVTP.fake?(SVTP.fake.pz||0):P.pos.z; rp.yaw=SVTP.F; rp.pitch=S.pitch; rp.ty=S.y;
  rp.crouchK=svTpJ('crk',S.cr>0.5||S.down?1:0,dt,9); rp.adsK=svTpJ('adk',S.ads,dt,14); rp.airK=svTpJ('airk',air?1:0,dt,12);
  rp.animT=(rp.animT||0)+dt; rp.svCmb=cmb; SVTP.S=S;
  const g=rp.g; const fy=SVTP.fake&&SVTP.fake.px==null?0:floorAt(rp.x,rp.z); g.position.set(rp.x,fy+(S.down?0:S.y),rp.z); g.rotation.set(0,SVTP.F+Math.PI,0);
  try{ animAvatar(rp,dt,clamp(spd/2.95,0,1),S.spr,S.cr>0.5?1:0); }catch(e){ console.warn('[Bunker] terceira pessoa: animação',e); } }
function svTpLeadLeg(){ const u=((SVTP.ph/(Math.PI*2))%1+1)%1; return u<0.5?-1:1; }

/* ================= animação ================= */
function svTpAnim(rp,dt){ const parts=rp.parts; if(!parts||!SVTP.S) return; const S=SVTP.S, R=svTpRig(rp), body=parts.body, chest=parts.chest, head=parts.head;
  const J=(k,t,r)=>svTpJ(k,t,dt,r); const X=parts._svX||(parts._svX={fL:{a:0,y:0,t:0},fR:{a:0,y:0,t:0}});
  const h=SVTP.hs>=0?1:-1, hsC=SVTP.hs; /* lado da arma: 1 = direita */
  const cls=S.cls, gunOn=cls!=='none'&&cls!=='mel1'&&cls!=='mel2', heavy=cls==='heavy'?1:0;
  const spd=S.spd, cr=rp.crouchK||0, ads=rp.adsK||0, cmbK=J('cmbk',S.cmb?1:0,8), pitch=clamp(S.pitch||0,-1.25,1.25);
  /* marcha (velocidades do jogo: agachado/mirando ~1,6 m/s, normal 2,95 m/s, Shift ~4,6 m/s)
     · andar (< 1,9 m/s): pêndulo invertido, sempre um pé no chão, quadril sobe no meio do apoio
     · trote (normal): corrida leve de verdade, 165 passos/min, 28% do ciclo com os dois pés no ar, calcanhar sobe atrás
     · corrida (Shift): 185 passos/min, passada longa, joelho alto, corpo inclinado
     · agachado: passos curtos e cuidadosos, quadril baixo e para trás, tronco inclinado, peso passando de um pé para o outro */
  const mvT=S.down?0:svTpSS(0.12,0.9,spd), runT=S.down?0:svTpSS(3.4,4.4,spd)*(S.spr||spd>4.3?1:0.6)*(1-ads);
  /* de lado (combate): passos curtos e rápidos, sem trote no ar; os pés não se cruzam */
  const latK=J('latk',spd>0.3?Math.pow(Math.abs(S.vs)/spd,1.5):0,8);
  const mv=J('mv',mvT,7), run=J('run',runT,5), trot=J('trot',svTpSS(1.85,2.6,spd)*(1-cr)*(S.down?0:1)*(1-0.55*latK),6);
  SVTP.mv=mv; SVTP.run=run; SVTP.trot=trot;
  /* virar parado: os pés ficam plantados no chão enquanto o quadril e o peito giram; passou de ~32° os pés dão dois
     passinhos para alcançar (primeiro o do lado da curva), como uma pessoa girando no lugar */
  const idleW=1-svTpSS(0.05,0.3,mv);
  if(SVTP.aF==null||idleW<0.05||S.air||S.vault||S.down||S.slide>=0){ SVTP.aF=SVTP.F; SVTP.aStep=0; }
  let aY=svTpWrap(SVTP.aF-SVTP.F);
  if(SVTP.aStep>0){ SVTP.aStep=Math.max(0,SVTP.aStep-dt/0.42); const k=1-SVTP.aStep; SVTP.aF=svTpWrap(SVTP.aFrom+svTpWrap(SVTP.F-SVTP.aFrom)*svTpEase(k)); aY=svTpWrap(SVTP.aF-SVTP.F); }
  else if(Math.abs(aY)>0.56){ SVTP.aStep=1; SVTP.aFrom=SVTP.aF; SVTP.aDir=aY<0?1:-1; }
  aY*=idleW; const aStK=SVTP.aStep>0?1-SVTP.aStep:-1;
  const st=lerp(lerp(0.6,0.37,trot),0.31,run)*(1-cr)+0.64*cr;   /* fração do ciclo com o pé no chão */
  const cycW=0.95+0.32*spd, cyc=lerp(lerp(cycW,Math.max(1.6,0.72*spd),trot),Math.max(2.3,0.64*spd)-heavy*0.15,run)*(1-cr)+(0.7+0.32*spd)*cr;   /* metros por ciclo (duas passadas) */
  const cycL=cyc*(1-0.42*latK);
  SVTP.stride=cycL; SVTP.st=st; let adv=spd*dt/cycL;
  /* virar parado: passinhos */
  /* (virar parado agora é pelos pés plantados, mais abaixo) */
  /* terminar o passo ao parar (o pé no ar desce antes do repouso) */
  const u0=((SVTP.ph/(Math.PI*2))%1+1)%1, inSwing=(uu)=>uu>st;
  if(adv<dt*0.4&&(inSwing(u0)||inSwing((u0+0.5)%1))&&mv>0.04) adv=Math.max(adv,dt*0.9);
  SVTP.ph+=adv*Math.PI*2;
  const sideMv=spd>0.25?S.vs/spd:0, fwdMv=spd>0.25?S.vf/spd:1;
  /* torção do quadril para o passo em combate (de lado/diagonal) e de costas */
  let tw=0; if(spd>0.3&&S.cmb){ const phi=Math.atan2(S.vs,S.vf); if(Math.abs(phi)<=1.95) tw=clamp(phi*0.55,-0.75,0.75); else tw=clamp(svTpWrap(phi-Math.PI)*0.45,-0.6,0.6); }
  tw=J('tw',tw,8);
  /* ---------- quadril ---------- */
  const t=SVTP.t; const idle=1-mv;
  /* repouso: perna de apoio troca de tempos em tempos */
  SVTP.wlT-=dt; if(SVTP.wlT<=0){ SVTP.wlT=6+Math.random()*7; if(idle>0.8&&!S.cmb) SVTP.wl=-SVTP.wl; }
  const wl=J('wl',SVTP.wl*(S.cmb?0.35:1)*(1-cr*0.6),2.2);   /* +1 = peso na perna L do jogo (direita anatômica) */
  /* cansaço: depois de correr o peito arfa (respiração mais rápida e funda, ombros sobem) */
  SVTP.fat=clamp((SVTP.fat||0)+dt*(run>0.5?0.09:trot>0.5?0.012:-0.05),0,1); const fat=SVTP.fat;
  SVTP.brPh=(SVTP.brPh||0)+dt*lerp(1.55,3.6,fat); const breath=Math.sin(SVTP.brPh)*(1+fat*1.6), sway=Math.sin(t*0.37)*0.5+Math.sin(t*0.71)*0.5;
  const uL=((SVTP.ph/(Math.PI*2))%1+1)%1, uR=(uL+0.5)%1;
  const air=S.air, airK=rp.airK||0; const VK=S.vault?svTpVaultK(S,R):null; SVTP.VK=VK; const MD=svTpMeleeDrive(S,h,cls); SVTP.MD=MD;
  /* pouso */
  let land=0; if(SVTP.landT!=null){ const k=SVTP.landT; land=SVTP.landV*(k<0.09?k/0.09:Math.exp(-(k-0.09)*7)); }
  const landS=J('lds',land,30);
  /* peso: cada pisada no trote/corrida dá um tranco (mola com massa) no quadril e no peito */
  { const pu=SVTP.puL==null?uL:SVTP.puL; if(mv>0.3&&!air&&((pu>0.9&&uL<0.1)||(pu<0.5&&uL>=0.5))){ const J2=SVTP.J; J2.imp=J2.imp||{x:0,v:0}; J2.imp.v-=(0.12+0.5*trot+0.75*run)*(1-cr*0.6)*mv; } SVTP.puL=uL; }
  const imp=svTpM('imp',0,dt,17,0.42);
  /* freada: joelhos dobram e segura o peso (o tronco já vai para trás pelo leanAcc) */
  const brk=J('brk',svTpSS(5,16,-S.acc)*(S.air?0:1)*(1-cr*0.5),9); SVTP.brk=brk;
  /* altura do quadril */
  const stanceBob=(u)=>u<st?Math.sin(Math.PI*u/st):0;
  let bob=0; { const cL=stanceBob(uL), cR=stanceBob(uR); const comp=Math.max(cL,cR); const fl=(uL>=st&&uR>=st)?Math.sin(Math.PI*clamp(((uL-st)%0.5)/Math.max(0.05,0.5-st),0,1)):0;
    const walkB=0.016*comp-0.008, jogB=-0.034*comp+0.036*fl, runB=-0.04*comp+0.05*fl;
    bob=lerp(lerp(walkB,jogB,trot),runB,run)*(1-cr)+(0.006*comp-0.003)*cr; }
  bob*=mv*(S.down?0:1);
  const crDrop=cr*(0.25+0.03*mv), idleDrop=0.004*idle+0.0025*breath*idle;
  const slS=S.slide>=0?svTpSS(0,0.15,S.slide)*(1-svTpSS(0.8,1,S.slide)):0; SVTP.slS=slS;
  const hipH=lerp(R.hipY-crDrop-idleDrop+bob+imp*0.05-landS*0.22-brk*0.06-run*0.02-trot*0.014,R.ank+0.3,slS)-(VK?VK.drop:0)-MD.drop;
  /* inclinação do quadril, rolagem e balanço (pouco: no trote/corrida a bacia quase não rebola) */
  const legOff=(u)=>u<st?1-2*(u/st):-1+2*svTpEase((u-st)/(1-st));
  const legSw=(legOff(uL)-legOff(uR))*0.5;   /* + = perna L à frente */
  const wL=stanceBob(uL), wR=stanceBob(uR); SVTP.legSw=legSw;
  const hipYawGait=legSw*(lerp(lerp(0.07,0.045,trot),0.07,run)*(1-cr)+0.05*cr)*mv*(1-ads*0.6);
  const hipRoll=-wl*0.06*idle+(-(wL-wR)*(lerp(lerp(0.035,0.016,trot),0.012,run)*(1-cr)+0.03*cr)*mv);
  const hipX=-wl*0.035*idle*(1-cr*0.5)+((wR-wL)*(lerp(lerp(0.016,0.006,trot),0.004,run)*(1-cr)+0.022*cr)*mv)+sway*0.006*idle;
  const leanAcc=J('lacc',clamp(S.acc*0.02,-0.12,0.16)*(spd>0.4||S.acc<0?1:0),6);
  const hipPitch=(0.02*mv*(1-trot)+0.06*trot+0.1*run+cr*(0.4+0.05*mv)+leanAcc*0.5)*(1-slS)-0.32*slS+(VK?VK.pitch:0)+MD.lean*0.35;
  const roll=J('roll',clamp(-S.dF*S.turnRate*0.018*spd/4.5,-0.18,0.18),6);
  const bladeB=J('bldb',S.cmb&&gunOn?-h*(SVTP_ST[cls]?SVTP_ST[cls].blade:0.2)*0.7*(1-mv*0.6):0,8);
  const bodyYaw=tw+hipYawGait+bladeB-h*0.6*slS+(VK?VK.yaw:0)+MD.yaw;
  body.rotation.set(hipPitch,bodyYaw,hipRoll+roll*0.6+(VK?VK.roll:0),'YXZ');
  /* pivô do quadril (o grupo gira em volta do chão): corrige para girar no quadril */
  { const Hp=SVTPV.e.set(0,R.hipY,0), q=body.quaternion; const rot=SVTPV.f.copy(Hp).applyQuaternion(q); body.position.set(hipX+Hp.x-rot.x,hipH-R.hipY+Hp.y-rot.y,Hp.z-rot.z-cr*0.05); }
  /* ---------- pés ---------- */
  const legs=[[parts.legL,rp.kneeL,'L',uL,-1],[parts.legR,rp.kneeR,'R',uR,1]];
  const dirX=-sideMv, dirZ=fwdMv;   /* lado: + do jogador (direita) = x− do boneco */
  const tq=SVTPV.q2.setFromAxisAngle(SVTPY,tw+bladeB*0.8+aY);
  const fsum=[0,0];
  for(let i=0;i<2;i++){ const [leg,knee,g,u,sx]=legs[i]; if(!leg) continue; const f=X['f'+g];
    const baseX=sx*(R.hipX+0.015)+(sx===1?-1:1)*0; let x=baseX, y=0, z=0, ga=0, toe=0, yawOut=sx*0.12;
    /* repouso (contrapposto): perna de apoio reta embaixo do quadril, a outra solta à frente e para fora */
    const sup=(g==='L'?wl:-wl);   /* + = esta é a de apoio */
    const ix=sx*(R.hipX+0.03+Math.max(0,-sup)*0.035)+hipX*0.6*Math.max(0,sup), iz=Math.max(0,-sup)*0.08+(g==='L'?0.02:-0.035)*(1-Math.abs(sup)), iy=0;
    /* andando: trajetória do pé. Andar: o pé passa rente ao chão. Trote/corrida: o calcanhar sobe atrás logo que o pé sai
       (joelho dobra ~100°), depois o joelho puxa para a frente e o pé desce embaixo do joelho, pisando com o meio do pé */
    const Z=cycL*st*0.5, rn=Math.max(trot,run)*(1-cr), liftW=lerp(0.075,0.06,cr), liftR=lerp(0.27,0.38,run);
    let wx, wz, wy, wg, wt, relax=0;
    if(u<st){ const k=u/st; const off=lerp(Z,-Z,k); wx=dirX*off; wz=dirZ*off;
      const ho=svTpSS(lerp(0.55,0.5,rn),1,k); const heel=lerp(-0.2,-0.06,rn)*(1-svTpSS(0,lerp(0.2,0.12,rn),k));   /* andar pisa de calcanhar; correndo quase chapado */
      wg=heel+ho*lerp(0.72,0.9,rn)*(1-cr*0.3); wt=-ho*0.9; wy=Math.max(0,Math.sin(wg))*R.foot*0.95; }
    else { const k=(u-st)/(1-st);
      const offW=lerp(-Z,Z*1.04,svTpEase(k)), yW=liftW*Math.pow(Math.sin(Math.PI*k),0.9);
      const zk=svTpSS(0.06,0.93,k), offR=lerp(-Z,Z*1.06,zk)-Z*0.38*Math.sin(Math.PI*clamp(k/0.5,0,1)), yR=liftR*Math.sin(Math.PI*Math.pow(k,0.68));
      const off=lerp(offW,offR,rn); wx=dirX*off; wz=dirZ*off; wy=lerp(yW,yR,rn);
      wg=lerp(lerp(0.75,-0.22,svTpSS(0,0.45,k)),lerp(0.9,-0.08,svTpSS(0.35,0.9,k)),rn); wt=-0.9*(1-svTpSS(0,0.25,k))*(1-rn*0.6);
      relax=rn*Math.sin(Math.PI*clamp((k-0.05)/0.7,0,1)); }
    /* rasteira lateral: pernas não se cruzam */
    if(Math.abs(dirX)>0.3){ wx+=sx*0.03*Math.abs(dirX); if(wx*sx<0) wx*=0.3; }
    const m=mv*(S.down?0:1);
    /* a base (largura e repouso) gira com o quadril; a trajetória segue o movimento de verdade */
    const bi=SVTPV.a.set(ix,0,iz).applyQuaternion(tq), bx0=bi.x, bz0=bi.z; const bw=SVTPV.b.set(baseX*0.95,0,0).applyQuaternion(tq);
    x=lerp(bx0,bw.x+wx,m); z=lerp(bz0,bw.z+wz,m); y=lerp(iy,wy,m); ga=lerp(0,wg,m); toe=lerp(0,wt,m); yawOut=lerp(sx*0.14+(sup<0?sx*0.12:0),sx*0.05,m);
    /* no ar: pernas encolhidas (a da frente sobe), na queda esticam para o chão */
    if(airK>0.01){ const lead=SVTP.lead===sx?1:0, jr=SVTP.jRun||0, at=SVTP.airT, gy=-(S.y||0)+R.ank;
      /* saída: a perna de impulso fica esticada para trás e a outra sobe o joelho; no topo as duas encolhem um pouco;
         descendo, as pernas esticam procurando o chão (a da frente um pouco antes) */
      const take=1-svTpSS(0.06,0.24,at), fall=svTpSS(-0.5,-3.5,S.vy)*(at>0.12?1:0);
      let ay=lead?lerp(0.3,0.36,jr):lerp(0.17,0.22,jr), az=lead?lerp(0.15,0.3,jr):lerp(-0.06,-0.26,jr), ag=lead?0.2:0.55;
      if(!lead){ ay=lerp(ay,0.03,take); az=lerp(az,-0.2-0.16*jr,take); ag=lerp(ag,0.95,take); }
      ay=lerp(ay,Math.max(gy+0.06,lead?0.05:0.02),fall); az=lerp(az,lead?0.14:-0.04,fall); ag=lerp(ag,lead?0.1:0.3,fall);
      const ax=sx*(R.hipX+0.035), aw=clamp(at/0.06,0,1);
      x=lerp(x,ax,airK); y=lerp(y,lerp(y,ay,aw),airK); z=lerp(z,lerp(z,az,aw),airK); ga=lerp(ga,ag,airK); toe=lerp(toe,0,airK); }
    /* deslizar: perna da frente esticada, a de trás dobrada embaixo */
    if(S.slide>=0){ const k=S.slide, s=svTpSS(0,0.15,k)*(1-svTpSS(0.8,1,k)), fr=sx===h*-1?0:1;
      x=lerp(x,sx*(R.hipX+0.05),s); y=lerp(y,fr?0.12:0.02,s); z=lerp(z,fr?0.7:-0.12,s); ga=lerp(ga,fr?-0.35:0.9,s); }
    /* pular cerca */
    if(VK&&VK.lw>0.001){ const L=VK.leg[g]; x=lerp(x,L[0],VK.lw); y=lerp(y,L[1],VK.lw); z=lerp(z,L[2],VK.lw); ga=lerp(ga,L[3],VK.lw); toe=lerp(toe,0,VK.lw); }
    /* agachado: pés um pouco abertos */
    if(cr>0.01){ x+=sx*0.035*cr; const fr=(g==='L'?1:-1)*(SVTP.wl>0?1:-1); z+=(fr>0?0.11:-0.07)*cr*(1-m); if(fr<0){ ga=lerp(ga,0.55,cr*(1-m)); toe=lerp(toe,-0.6,cr*(1-m)); y+=0.47*R.foot*0.9*cr*(1-m); } }
    if(MD.step>0.001&&sx===h&&!air){ z+=MD.step; y+=0.06*Math.sin(Math.PI*clamp(MD.stK,0,1)); }
    if(aStK>=0){ const first=(sx===-(SVTP.aDir||1)), kk=first?clamp(aStK/0.6,0,1):clamp((aStK-0.4)/0.6,0,1); y+=0.065*Math.sin(Math.PI*kk)*idleW; }
    const ty=R.ank+y+(S.down?0:0);
    let res;
    if(S.down){ res=null; }
    else res=svTpLeg(leg,knee,R,body,x,ty,z);
    if(res){ fsum[i]=res; const tot=hipPitch+res.x+res.k; f.a=clamp(lerp(ga-tot,0.38,relax*m),-1.0,1.15); f.y=(-yawOut+aY)*(R.mx?1:0); f.t=clamp(toe,-1.0,0.35); }
    else { f.a=0.5; f.y=0; f.t=0; } }
  /* caído: deitado de bruços, rasteja com os braços e empurra com as pernas */
  if(S.down) svTpDown(rp,parts,R,dt,spd);
  /* ---------- tronco ---------- */
  const isGunCmb=gunOn&&S.cmb;
  const counter=-(mv>0.05?legSw*lerp(lerp(0.06,0.1,trot),0.2,run)*mv:0)*(gunOn?(S.cmb?0.25:0.55):1);
  let look=svTpWrap(S.yaw-SVTP.F); if(S.cmb) look=0; look=clamp(look,-1.25,1.25);
  /* olha em volta parado */
  SVTP.lookT-=dt; if(SVTP.lookT<=0){ SVTP.lookT=2.2+Math.random()*4.5; const big=Math.random()<0.3; SVTP.lkYT=idle>0.8&&!S.cmb?(Math.random()-0.5)*(big?1.1:0.45):0; SVTP.lkPT=idle>0.8&&!S.cmb?(Math.random()-0.6)*0.25:0; }
  const lkY=J('lky',SVTP.lkYT*(Math.abs(look)<0.3?1:0.3),2.6), lkP=J('lkp',SVTP.lkPT,2.6);
  const slouch=0.06*idle*(1-cmbK)+0.03;
  /* inclinação total do tronco (quadril + peito): andar 0,05, trote 0,2, corrida 0,31, agachado 0,45 rad; mirando fica mais em pé */
  const torso=slouch+(0.05*(1-trot)*(1-cr)+0.2*trot*(1-run)+0.31*run)*mv*(1-ads*0.5)+cr*(0.44+0.06*mv)*(1-ads*0.35)+leanAcc+landS*0.3+slS*0.12+heavy*0.04*mv-imp*0.6+(VK?VK.lean:0)+MD.lean;
  const lean=(S.down?-0.35:0)+torso-hipPitch*0.92;
  const blade=S.cmb&&SVTP_ST[cls]?SVTP_ST[cls].blade:0;
  const chestYaw=-tw*0.85-hipYawGait+counter+look*0.3+lkY*0.25+bladeB*0.35;
  const chestPitch=lean-pitch*(S.cmb?0.4:0.12)+breath*0.012*idle;
  const chestRoll=-hipRoll*0.75+(mv>0.1?-Math.sin(SVTP.ph+Math.PI/2)*0.03*mv:0)+roll*0.3+wl*0.025*idle;
  chest.rotation.set(J('cx',chestPitch,16),J('cy',chestYaw,14),J('cz',chestRoll,12),'YXZ');
  const br=breath*0.008*(1-mv*0.5); chest.scale.set(1,1+br*0.6,1+br);
  /* cabeça: estabiliza e olha (câmera ou mira) */
  const hx=-pitch*(S.cmb?0.5:0.55)-chestPitch*0.8-hipPitch*0.85*(S.down?0:1)+0.06*(trot+run)*mv+lkP+(ads*0.17)+(S.down?-0.9:0)+(VK?VK.head:0);
  const hy=-(bodyYaw+chestYaw)*0.92+look*0.72+lkY*0.6;
  const hz=-chestRoll*0.6-roll*0.2+(gunOn&&cls!=='pistol'?h*0.3*ads:0);
  head.rotation.set(J('hx',hx,14),J('hy',hy,12),J('hz',hz,12),'YXZ');
  /* clavículas: respiração, corrida, mira (ombro de apoio à frente) */
  const shr=breath*(0.02*idle+0.014*fat)+run*0.04+(gunOn?0.02:0);
  const aP=h>0?parts.armL:parts.armR, aS=h>0?parts.armR:parts.armL;
  try{ svTpClav(aP,0.0+ads*0.02,shr+ads*0.04); svTpClav(aS,(gunOn?0.1*cmbK+0.08*ads:0),shr); }catch(e){}
  /* ---------- braços e arma ---------- */
  rp.g.updateMatrixWorld(true);
  svTpArms(rp,dt,S,R,{h,hsC,cls,gunOn,mv,run,trot,cr,ads,cmbK,pitch,legSw,idle,breath,t,airK,landS,aP,aS});
  if(VK) try{ svTpVaultArms(rp,parts,VK,gunOn,aS); }catch(e){}
  if(S.ia&&typeof svTpIaArms==='function') try{ svTpIaArms(rp,parts,S.ia,gunOn,aP,aS,dt); }catch(e){}
  try{ skirtFit(parts); }catch(e){} }

/* ---------------- braços, arma, golpes, recarga ---------------- */
function svTpArms(rp,dt,S,R,A){ const parts=rp.parts, J=(k,t,r)=>svTpJ(k,t,dt,r), {h,cls,gunOn,mv,run,trot,cr,ads,cmbK,pitch,legSw,idle,breath,t,airK,landS,aP,aS}=A;
  const ST=SVTP_ST[cls];
  /* balanço natural dos braços (opostos às pernas). Trote/corrida: cotovelo a ~90°, o braço vai para a frente e para trás
     junto do corpo (não para os lados), a mão cruza um pouco para o meio na frente e o cotovelo abre um pouco atrás.
     O ombro segue por mola com massa: atrasa um pouco e passa do ponto, dá o peso do braço */
  const rn=Math.max(trot,run);
  const swAmp=lerp(lerp(0.2,0.32,trot),0.85,run)*mv*(1-cr*0.55), elbB=lerp(lerp(0.3,0.95,trot),1.5,run)*mv+0.2*(1-mv)+cr*(0.55+0.2*mv);   /* andar normal: braços mais soltos e com menos balanço (pedido 03/12) */
  const free=(arm,sgn,elbX,outX)=>{ const s=sgn>0?legSw*swAmp:-legSw*swAmp; const fw=Math.max(0,-s), bk=Math.max(0,s);
    const e=elbB+fw*lerp(0.25,0.45,rn)-bk*0.3*rn+(elbX||0);
    /* no ar: na saída os braços sobem para a frente (impulso), no topo abrem para equilibrar, na queda sobem um pouco */
    const aT=SVTP.airT||0, upA=svTpSS(0,0.1,aT)*(1-svTpSS(0.18,0.45,aT)), fallA=svTpSS(-0.5,-4,S.vy||0);
    const pT=s*(1-airK*0.7)-0.04*rn-cr*0.32+airK*(-0.3-0.6*upA-0.15*fallA)-0.18*(SVTP.brk||0), oT=0.09+0.06*run+fw*0.05+airK*(0.3+0.35*(1-upA)+0.15*fallA)+cr*0.06+(outX||0), twT=0.22*rn*fw+0.1*cr;
    svTpArm(arm,svTpM(arm.uuid+'p',pT,dt,lerp(11,15,rn),0.5),J(arm.uuid+'o',oT,14),J(arm.uuid+'t',twT,12),svTpM(arm.uuid+'e',e+airK*(0.45-0.25*upA),dt,13,0.6)); };
  svTpFing(parts.armL,[0.35,0.3+0.4*run,0.35+0.45*run,0.4+0.45*run,0.45+0.45*run]); svTpFing(parts.armR,[0.35,0.3+0.4*run,0.35+0.45*run,0.4+0.45*run,0.45+0.45*run]);
  /* desarmado / arma branca: os dois braços livres, depois a guarda e os golpes */
  free(aP,aP===parts.armL?1:-1); free(aS,aS===parts.armL?1:-1);
  if(S.down){ svTpDownArms(rp,parts,dt,S,A); return; }
  if(!gunOn){ svTpMelee(rp,dt,S,R,A); return; }
  /* ---------- arma de fogo ---------- */
  const G=svTpGrip(rp); if(!G) return;
  const up=svTpRig(rp).up; up.updateMatrixWorld(true); rp.g.updateMatrixWorld(true);
  const gInv=SVTPV.o.copy(rp.g.matrixWorld).invert(), upM=SVTPV.m.multiplyMatrices(gInv,up.matrixWorld);
  const upQ=SVTPV.q3.setFromRotationMatrix(SVTPV.n.extractRotation(upM));
  const mir=h;   /* lado */
  const poseOf=(ps)=>{ if(!ps) return null; if(ps.hand) return svTpHandPose(rp,aP,G,mir); const p=new THREE.Vector3(-mir*ps.p[0],ps.p[1],ps.p[2]).applyMatrix4(upM);
    const q=new THREE.Quaternion();
    if(ps.o==='a'){ const conv=mir*0.012; q.setFromEuler(SVTPV.eu.set(-pitch,conv,0,'YXZ')); }
    else { q.setFromEuler(SVTPV.eu.set(-(ps.r[0]+cr*(ps.crU!=null?ps.crU:0.3)),mir*ps.r[1],mir*ps.r[2],'YXZ')); q.premultiply(ps.cf!=null&&ps.cf<1?SVTPV.q2.identity().slerp(upQ,ps.cf):upQ); }
    const an=ps.a==='s'?G.S:G.R; const loc=new THREE.Vector3(an[0],an[1],an[2]).applyQuaternion(q); p.sub(loc); return {p,q}; };
  const blendP=(a,b,w)=>{ if(!b||w<=0.001) return a; if(!a||w>=0.999) return {p:b.p.clone(),q:b.q.clone()}; return {p:a.p.clone().lerp(b.p,w),q:a.q.clone().slerp(b.q,w)}; };
  const sprW=J('sprw',run*(1-cmbK)*(S.air?0.4:1)*(1-(SVTP.slS||0)),6), rdyW=Math.max(cmbK,(SVTP.slS||0)*0.7), aimW=ads;
  let pose=poseOf(ST.car); pose=blendP(pose,poseOf(ST.spr),sprW); pose=blendP(pose,poseOf(ST.rdy),rdyW*(1-aimW)+0*0); pose=blendP(pose,poseOf(ST.aim),aimW);
  /* balanço da arma com o passo (no peito), respiração, pouso, troca, pulo */
  const step=Math.sin(SVTP.ph*2), stepS=Math.sin(SVTP.ph);
  const gb=(lerp(0.012,0.03,trot)*(1-cmbK*0.7)+run*0.03)*mv;
  const off=new THREE.Vector3(-mir*stepS*gb*0.6,-Math.abs(step)*gb+breath*0.004*idle-landS*0.06-airK*0.03*(1-cmbK),0);
  const sw=S.swap; if(sw>0){ const k=Math.sin(Math.PI*sw); off.y-=0.22*k; off.x+=mir*0.08*k; }
  pose.p.add(off); { const dG=svTpDG(); if(dG) pose.p.add(dG); }
  /* inércia: ao girar o corpo a arma atrasa um pouco e volta por mola (mais nas armas pesadas) */
  { const yw=S.yaw||0; let yr=SVTP._gyw!=null?svTpWrap(yw-SVTP._gyw)/Math.max(dt,1e-3):0; SVTP._gyw=yw; yr=clamp(yr,-8,8);
    const mass=cls==='heavy'?1.6:cls==='pistol'?0.6:1, lag=svTpM('gyl',yr*0.022*mass*(1-aimW*0.7),dt,9,0.55);
    const pv=S.vy||0, lagP=svTpM('gpl',clamp(-pv*0.012,-0.06,0.06)*mass,dt,10,0.5);
    if(Math.abs(lag)>1e-4||Math.abs(lagP)>1e-4) pose.q.multiply(SVTPV.q2.setFromEuler(SVTPV.eu.set(lagP,lag,mir*lag*0.5,'YXZ'))); }
  /* recuo (mola) */
  SVTP.rk=svTpM('rk',0,dt,22,0.55); SVTP.rkR=svTpM('rkr',0,dt,18,0.5);
  const rk=SVTP.J.rk?SVTP.J.rk.x:0, rkr=SVTP.J.rkr?SVTP.J.rkr.x:0;
  const fwdG=new THREE.Vector3(0,0,1).applyQuaternion(pose.q); pose.p.addScaledVector(fwdG,-rk*0.06);
  const qk=new THREE.Quaternion().setFromEuler(SVTPV.eu.set(-rkr*0.12,0,mir*rkr*0.03,'YXZ')); pose.q.multiply(qk);
  /* recarga: inclina a arma */
  const rl=S.rel, rlk=rl>=0?svTpRlKind(rp.w):''; let rlTilt=0; if(rl>=0) rlTilt=Math.sin(Math.PI*clamp(rl,0,1))*(cls==='pistol'?0.6:1);
  if(rlTilt>0){ pose.q.multiply(new THREE.Quaternion().setFromEuler(SVTPV.eu.set(-0.25*rlTilt*(rlk==='rev'?0.3:1),mir*-0.2*rlTilt,mir*(rlk==='rev'?0.9:0.55)*rlTilt,'YXZ'))); pose.p.y-=0.04*rlTilt; pose.p.x+=mir*0.03*rlTilt; }
  /* alcance: arma longe do ombro vem para perto */
  rp.gunH.position.copy(pose.p); rp.gunH.quaternion.copy(pose.q); rp.gunH.updateMatrixWorld(true);
  const gr=new THREE.Vector3(G.R[0],G.R[1],G.R[2]); rp.gunH.localToWorld(gr);
  const sh=new THREE.Vector3(); aP.getWorldPosition(sh); const reach=(aP.userData.fo.position.length()+aP.userData.hand.position.length())*0.95;
  const dv=gr.clone().sub(sh), dl=dv.length(); if(dl>reach){ const pull=(dl-reach); const loc=dv.normalize().multiplyScalar(pull).transformDirection(SVTPV.n.copy(rp.g.matrixWorld).invert()).multiplyScalar(pull); rp.gunH.position.sub(loc); rp.gunH.updateMatrixWorld(true); }
  /* mão de apoio: se o braço não alcança o guarda-mão, primeiro ela escorrega para trás no guarda-mão (até G.lMin, perto do
     encaixe do carregador, como se segura de verdade); só o que faltar faz a arma recuar (a coronha sai pouco do ombro) */
  const lp=new THREE.Vector3(G.L[0],G.L[1],G.L[2]);
  if(ST.sup){ const ss=new THREE.Vector3(); aS.getWorldPosition(ss); const rS=(aS.userData.fo.position.length()+aS.userData.hand.position.length())*0.98+0.05, lw=new THREE.Vector3();
    const exOf=()=>{ rp.gunH.localToWorld(lw.copy(lp)); return lw.distanceTo(ss)-rS; };
    let ex=exOf(); const zLast=G.R[2]+0.13*(G.len/0.8);
    /* 1º até o fim do guarda-mão (lMin), 2º se ainda falta, até o encaixe do carregador logo à frente do cabo */
    for(const zMin of [G.lMin!=null?Math.max(G.lMin,zLast):lp.z, zLast]) for(let it=0;it<3&&ex>0&&lp.z>zMin+1e-3;it++){ lp.z=Math.max(zMin,lp.z-ex*1.15); ex=exOf(); }
    if(ex>0){ const ax=new THREE.Vector3(0,0,1).applyQuaternion(rp.gunH.quaternion); rp.gunH.position.addScaledVector(ax,-Math.min(ex,0.06)); rp.gunH.updateMatrixWorld(true); } }
  /* mãos: primária no cabo, apoio no guarda-mão; troca de ombro desliza as mãos ao longo da arma */
  const sideV=new THREE.Vector3(1,0,0).transformDirection(rp.g.matrixWorld), back=new THREE.Vector3(0,0,-1).transformDirection(rp.g.matrixWorld), down=new THREE.Vector3(0,-1,0);
  const sxP=Math.sign(aP.position.x)||1, sxS=-sxP;
  /* polos dos cotovelos por postura ([lado, trás]): cotovelo de apoio para baixo, primário só um pouco aberto */
  const PL=SVTP_PL[cls]||SVTP_PL.rifle, plB=(k)=>{ let x=PL.car[k][0], y=PL.car[k][1]; const mix=(q,w)=>{ if(!q||w<=0.001) return; x=lerp(x,q[k][0],w); y=lerp(y,q[k][1],w); }; mix(PL.spr,sprW); mix(PL.rdy,rdyW*(1-aimW)); mix(PL.aim,aimW); return [x,y]; };
  const pP=plB('p'), pS=plB('s');
  const poleP=down.clone().addScaledVector(sideV,pP[0]*sxP).addScaledVector(back,pP[1]), poleS=down.clone().addScaledVector(sideV,pS[0]*sxS).addScaledVector(back,pS[1]);
  const tr=1-Math.abs(A.hsC); /* 0 parado, 1 no meio da troca */
  const gp=new THREE.Vector3(G.R[0],G.R[1],G.R[2]);
  const tP=gp.clone(), tS=lp.clone(); if(tr>0.02){ tP.lerp(lp,tr*0.5); tS.lerp(gp,tr*0.5); tP.y+=0.05*tr; tS.y-=0.03*tr; }
  /* apoio: na pistola livre e na corrida tática com pistola a mão de apoio solta */
  let supW=ST.sup?1:0; if(cls==='pistol') supW=Math.max(aimW,cmbK*(1-sprW*0.6))*(1-sprW*0.85);
  if(cls!=='pistol') supW*=1-0.0*sprW;
  /* ações da mão de apoio: recarga, bomba, ferrolho */
  let sT=null, pT=null; const kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1);
  if(rl>=0){ const res=svTpReloadHands(rlk,rl,G,cls,mir,S.relT); if(res.s) sT=res.s; if(res.p) pT=res.p; supW=Math.max(supW,res.sw==null?1:res.sw); }
  if(SVTP.act>0){ SVTP.act=Math.max(0,SVTP.act-dt); const k=1-SVTP.act/0.55;
    if(SVTP.actK==='pump'){ const e=Math.sin(Math.PI*kOf(0.1,0.9,k)); sT=lp.clone().add(new THREE.Vector3(0,0,-0.11*e)); }
    else if(SVTP.actK==='bolt'){ const e=Math.sin(Math.PI*kOf(0.05,0.95,k)); pT=gp.clone().lerp(new THREE.Vector3(G.cx+mir*-0.05,G.R[1]+0.07,G.R[2]+0.08-0.07*kOf(0.3,0.6,k)),e); } }
  const PW=new THREE.Vector3(), SW=new THREE.Vector3();
  if(aP.userData.hand) aP.userData.hand.rotation.set(0.1,0,0); if(aS.userData.hand) aS.userData.hand.rotation.set(0.25,0,0);
  rp.gunH.localToWorld(PW.copy(pT||tP)); svTpReach(rp,aP,PW,poleP,1);
  rp.gunH.localToWorld(SW.copy(sT||tS)); if(sT&&sT._w) SW.copy(sT._w);
  const slS=SVTP.slS||0; if(slS>0.01&&cls==='pistol'){ const gp2=new THREE.Vector3(-Math.sign(aS.position.x)*-0.38,0.1,-0.1); rp.body.localToWorld(gp2); SW.lerp(gp2,slS); supW=Math.max(supW,slS); }
  svTpReach(rp,aS,SW,poleS,J('supw',supW,10));
  /* dedos: indicador no gatilho só em combate */
  const trig=cmbK>0.5?0.35:0.08;
  svTpFing(aP,[0.75,trig,1,1,1]); svTpFing(aS,supW>0.5?[0.55,0.75,0.85,0.9,0.95]:[0.35,0.4,0.5,0.55,0.6]);
  if(cls==='pistol'&&supW>0.5) svTpFing(aS,[0.6,0.9,0.95,1,1]); }
/* pistola na mão (braço por ângulos): a arma sai da mão */
function svTpHandPose(rp,arm,G,mir){ const S=SVTP.S, mv=SVTP.mv, run=SVTP.run; const J=(k,t,r)=>svTpJ(k,t,1/60,r);
  const legSw=SVTP.legSw||0, sgn=(arm===rp.parts.armL)?1:-1, rn=(run||0)*mv, s=(sgn>0?legSw:-legSw)*lerp(lerp(0.12,0.3,SVTP.trot),0.55,rn)*mv;
  /* pistola numa mão: cano para baixo e para a frente, junto da coxa; correndo o braço bombeia com o cotovelo dobrado */
  svTpArm(arm,-0.22-0.1*rn+s*0.6,0.12+0.04*rn,0.1*rn,0.45+0.25*SVTP.trot*mv+0.75*rn+Math.max(0,-s)*0.5*rn);
  rp.g.updateMatrixWorld(true); const hd=arm.userData.hand; const m=new THREE.Matrix4().multiplyMatrices(SVTPV.o,hd.matrixWorld);
  const pp=new THREE.Vector3(), q=new THREE.Quaternion(), sc=new THREE.Vector3(); m.decompose(pp,q,sc);
  const palm=new THREE.Vector3(0,-0.075,0.01).applyQuaternion(q).add(pp);
  q.multiply(new THREE.Quaternion().setFromEuler(SVTPV.eu.set(0.75+1.5*rn,0,0,'YXZ')));
  const loc=new THREE.Vector3(G.R[0],G.R[1],G.R[2]).applyQuaternion(q); return {p:palm.sub(loc),q}; }
/* recarga por tipo: alvo da mão de apoio (e às vezes da primária), no espaço da arma */
function svTpReloadHands(kind,k,G,cls,mir,T){ const V=(x,y,z)=>new THREE.Vector3(x,y,z), R=G.R, L=G.L, kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1), ez=svTpEase;
  const well=V(G.cx,G.y0-0.02,R[2]+(G.pist?0:0.1)), belt=V(G.cx+mir*0.18,G.y0-0.3,R[2]-0.12), port=V(G.cx,G.y0+0.03,R[2]+0.14), top=V(G.cx-mir*0.03,G.top+0.02,R[2]+0.04);
  const pathS=(pts,x)=>{ const n=pts.length-1, f=clamp(x,0,0.9999)*n, i=Math.floor(f); return pts[i].clone().lerp(pts[i+1],ez(f-i)); };
  if(kind==='mag'||kind==='belt'){ const hg=V(L[0],L[1],L[2]);
    const pts=G.pist?[hg,well,well.clone().add(V(0,-0.12,-0.02)),belt,belt,well.clone().add(V(0,-0.05,0)),well,top,top.clone().add(V(0,0,-0.07)),hg]
      :[hg,well,well.clone().add(V(mir*0.05,-0.14,0)),belt,belt,well.clone().add(V(0,-0.06,0)),well,V(G.cx-mir*0.06,R[1]+0.05,R[2]+0.1),V(G.cx-mir*0.06,R[1]+0.05,R[2]+0.02),hg];
    return {s:pathS(pts,k)}; }
  if(kind==='rev'){ const hg=V(L[0],L[1],L[2]); const cyl=V(G.cx-mir*0.04,R[1]+0.03,R[2]+0.06);
    return {s:pathS([hg,cyl,cyl,belt,belt,cyl,cyl,cyl.clone().add(V(mir*0.03,0,0)),hg],k)}; }
  if(kind==='shell'||kind==='xbow'){ const hg=V(L[0],L[1],L[2]); const n=kind==='xbow'?1:Math.max(2,Math.min(6,Math.round(T/0.45))); const tgt=kind==='xbow'?V(G.cx,G.top+0.02,R[2]+0.2):port;
    if(kind==='xbow'){ const quiv=V(G.cx+mir*0.12,G.top+0.25,R[2]-0.35); return {s:pathS([hg,quiv,quiv,tgt,tgt.clone().add(V(0,0,-0.15)),hg],k)}; }
    const kk=kOf(0.05,0.9,k), c=kk*n, i=Math.floor(c), f=c-i; const e=Math.sin(Math.PI*f); const p=belt.clone().lerp(tgt,f<0.55?ez(f/0.55):1-ez((f-0.55)/0.45)*0.9);
    if(k<0.05) return {s:hg.clone().lerp(belt,ez(k/0.05))}; if(k>0.9){ const e2=ez(kOf(0.9,1,k)); const pump=hg.clone().add(V(0,0,-0.11*Math.sin(Math.PI*e2))); return {s:pump}; } return {s:p}; }
  if(kind==='break'){ const hg=V(L[0],L[1],L[2]); return {s:pathS([hg,hg.clone().add(V(0,-0.05,0)),belt,belt,port,port,hg],k)}; }
  if(kind==='bolt'){ const hg=V(L[0],L[1],L[2]), bolt=V(G.cx-mir*0.05,R[1]+0.07,R[2]+0.08), boltB=bolt.clone().add(V(0,0.02,-0.08)), gp=V(R[0],R[1],R[2]);
    const p=k<0.18?gp.clone().lerp(bolt,ez(k/0.18)):k<0.3?bolt.clone().lerp(boltB,ez((k-0.18)/0.12)):k<0.75?boltB:k<0.88?boltB.clone().lerp(bolt,ez((k-0.75)/0.13)):bolt.clone().lerp(gp,ez((k-0.88)/0.12));
    const s=k>0.3&&k<0.75?pathS([V(L[0],L[1],L[2]),belt,top,top,V(L[0],L[1],L[2])],(k-0.3)/0.45):null; return {p,s:s||V(L[0],L[1],L[2])}; }
  return {}; }

/* ---------------- arma branca e desarmado ---------------- */
function svTpPropFor(rp,id){ if(SVTP.propId===id&&SVTP.prop) return SVTP.prop; if(SVTP.prop&&SVTP.prop.parent) SVTP.prop.parent.remove(SVTP.prop); SVTP.prop=null; SVTP.propId=id; if(!id) return null;
  let m=null; try{ if(typeof svM3Model==='function') m=svM3Model(id); }catch(e){} if(!m){ try{ m=buildKnifeModel(BASE_ITEM,false); m.rotation.set(0,0,0); }catch(e){} }
  if(!m) return null; const g=new THREE.Group(); g.add(m); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); SVTP.prop=g; return g; }
/* arma branca presa na mão (uma mão): cabo atravessando o punho; rx inclina a ponta (0 = para a frente) */
function svTpPropHand(rp,pr,arm,rx,rz){ if(pr.parent!==rp.g) rp.g.add(pr); rp.g.updateMatrixWorld(true); const hd=arm.userData.hand, M=SVTPV.m;
  M.copy(rp.g.matrixWorld).invert().multiply(hd.matrixWorld); const loc=SVTPV.n.compose(SVTPV.e.set(0,-0.075,0.02),SVTPV.q.setFromEuler(SVTPV.eu.set(Math.PI/2+rx,0,rz||0)),SVTPV.f.set(1,1,1));
  M.multiply(loc); M.decompose(pr.position,pr.quaternion,pr.scale); { const dG=svTpDG(); if(dG) pr.position.add(dG); } pr.updateMatrixWorld(true); }
/* arma de duas mãos por postura: g cabo (no peito), d direção do cabo, e para onde o fio aponta */
function svTpPropPose(rp,pr,upM,upQ,mir,g,d,e){ if(pr.parent!==rp.g) rp.g.add(pr);
  pr.position.set(-mir*g[0],g[1],g[2]).applyMatrix4(upM);
  const Y=SVTPV.a.set(-mir*d[0],d[1],d[2]).normalize().applyQuaternion(upQ), E=SVTPV.b.set(-mir*e[0],e[1],e[2]).applyQuaternion(upQ);
  const X=E.addScaledVector(Y,-E.dot(Y)); if(X.lengthSq()<1e-6) X.set(1,0,0); X.normalize(); const Z=SVTPV.c.crossVectors(X,Y);
  pr.quaternion.setFromRotationMatrix(SVTPV.o.makeBasis(X,Y,Z)); pr.scale.set(1,1,1); { const dG=svTpDG(); if(dG) pr.position.add(dG); } pr.updateMatrixWorld(true); }
const SVTP_M2={ rest:{g:[0.11,1.17,0.2],d:[0.22,0.6,-0.77],e:[1,0.2,0]}, run:{g:[0.15,1.0,0.25],d:[-0.62,0.74,0.12],e:[0,0,1]}, guard:{g:[0.12,1.3,0.12],d:[0.25,0.72,-0.6],e:[0,0.5,0.8]},
  /* tacada: do lado da arma para o outro (back = ao contrário) */
  gW:{g:[0.3,1.28,-0.05],d:[0.35,0.55,-0.75],e:[-0.3,0,1]}, gH:{g:[0.02,1.12,0.38],d:[-0.25,0.08,1],e:[-1,0,0.1]}, gF:{g:[-0.25,1.22,0.12],d:[-0.8,0.35,-0.45],e:[0,0,-1]},
  /* machado: por cima da cabeça */
  mW:{g:[0.06,1.62,0.02],d:[0.05,0.3,-0.95],e:[0,1,0]}, mH:{g:[0.03,1.08,0.45],d:[0,-0.45,0.9],e:[0,-0.9,-0.45]}, mF:{g:[0.02,0.88,0.33],d:[0,-0.9,0.3],e:[0,-0.3,-0.95]} };
function svTpLerpPose(a,b,t){ const L=(x,y)=>[lerp(x[0],y[0],t),lerp(x[1],y[1],t),lerp(x[2],y[2],t)]; return {g:L(a.g,b.g),d:L(a.d,b.d),e:L(a.e,b.e)}; }
function svTpMirX(p){ return {g:[-p.g[0],p.g[1],p.g[2]],d:[-p.d[0],p.d[1],p.d[2]],e:[-p.e[0],p.e[1],p.e[2]]}; }
function svTpMelee(rp,dt,S,R,A){ const parts=rp.parts, J=(k,t,r)=>svTpJ(k,t,dt,r), {h,cls,mv,run,trot,cr,cmbK,pitch,legSw,idle,aP,aS}=A;
  const id=S.w&&S.w.indexOf('mel:')===0?S.w.slice(4):null; const two=cls==='mel2';
  const pr=svTpPropFor(rp,id); if(pr) pr.visible=true;
  const M=S.mel||(S.kn>0?{k:S.kn,hk:0.4,st:two?'svgolpe':'svtalho',back:false}:null), guard=cmbK;
  const fist=[1,1,1,1,1], kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1), ez=svTpEase;
  if(!id){ /* desarmado: guarda de boxe em combate */
    if(guard>0.01){ const ws=guard; for(const [arm,lead] of [[aP,0],[aS,1]]){ const p0=arm.rotation.x, e0=-arm.userData.fo.rotation.x;
        svTpArm(arm,lerp(p0,-0.95-lead*0.15,ws),lerp(arm.rotation.z*Math.sign(arm.position.x||1),0.32,ws),lerp(0,0.25,ws),lerp(e0,2.2-lead*0.15,ws)); } svTpFing(aP,fist); svTpFing(aS,fist); }
    if(M&&M.st==='soco') svTpSwing(rp,dt,S,M,A,null,false,null); return; }
  if(two&&pr){ /* duas mãos: no ombro, atravessada na corrida, guarda; golpes por postura */
    const up=svTpRig(rp).up; rp.g.updateMatrixWorld(true); const gInv=SVTPV.o.copy(rp.g.matrixWorld).invert(), upM=new THREE.Matrix4().multiplyMatrices(gInv,up.matrixWorld);
    const upQ=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(upM));
    let P=svTpLerpPose(SVTP_M2.rest,SVTP_M2.run,J('m2run',run*(1-guard),6)); P=svTpLerpPose(P,SVTP_M2.guard,guard);
    const sb=Math.sin(SVTP.ph*2)*0.012*mv; P.g[1]-=Math.abs(sb);
    let swing=0;
    if(M){ const k=M.k, hk=M.hk; const axe=M.st==='svmachado'; let W=axe?SVTP_M2.mW:SVTP_M2.gW, H=axe?SVTP_M2.mH:SVTP_M2.gH, F=axe?SVTP_M2.mF:SVTP_M2.gF;
      if(!axe&&M.back){ W=svTpMirX(W); H=svTpMirX(H); F=svTpMirX(F); }
      const a=ez(kOf(0,hk*0.8,k)), b=kOf(hk*0.8,hk*1.0,k), c=ez(kOf(hk*1.0,hk*1.25,k)), r=ez(kOf(hk*1.3,1,k));
      let Q=svTpLerpPose(P,W,a); if(b>0) Q=svTpLerpPose(W,H,b); if(c>0) Q=svTpLerpPose(H,F,c); if(r>0) Q=svTpLerpPose(F,P,r); P=Q;
      swing=axe?0:(M.back?-1:1)*(b>0&&r===0?lerp(1,-1,Math.max(b,c)*0.5+c*0.5):a>0?a:0);
      const tw=(axe?0:(M.back?-1:1))*(a*(1-b)*0.55-Math.max(b,c)*0.7)*(1-r); parts.chest.rotation.y+=-h*tw*0.9;
      if(axe){ parts.chest.rotation.x+=-0.22*a*(1-b)+0.4*Math.max(b,c)*(1-r); } }
    svTpPropPose(rp,pr,upM,upQ,h,P.g,P.d,P.e);
    const tP=new THREE.Vector3(0,0.03,0), tS=new THREE.Vector3(0,0.19,0); pr.localToWorld(tP); pr.localToWorld(tS);
    const sideV=new THREE.Vector3(1,0,0).transformDirection(rp.g.matrixWorld), dn=new THREE.Vector3(0,-1,0), sxP=Math.sign(aP.position.x)||1;
    svTpReach(rp,aP,tP,dn.clone().addScaledVector(sideV,0.8*sxP),1);
    const supW=J('m2s',M?1:lerp(lerp(0.15,1,run),1,guard),8);
    svTpReach(rp,aS,tS,dn.clone().addScaledVector(sideV,-0.6*sxP),supW); svTpFing(aP,fist); svTpFing(aS,supW>0.5?fist:[0.4,0.45,0.5,0.55,0.6]); return; }
  /* uma mão: pendurada relaxada, em guarda levantada; golpe diagonal */
  const p0=aP.rotation.x, e0=-aP.userData.fo.rotation.x;
  svTpArm(aP,lerp(p0,-0.85,guard),lerp(0.1,0.22,guard),lerp(0,0.3,guard),lerp(e0,1.65,guard)); svTpFing(aP,fist);
  if(guard>0.01){ const p1=aS.rotation.x, e1=-aS.userData.fo.rotation.x; svTpArm(aS,lerp(p1,-0.6,guard*0.8),lerp(0.1,0.25,guard),0.2*guard,lerp(e1,1.9,guard*0.8)); }
  const longW=id==='cano_m'||id==='pe_de_cabra'||id==='cano'; let rx=lerp(longW?1.25:0.55,-0.35,guard), rz=0;
  if(M){ const r=svTpSwing(rp,dt,S,M,A,id,false,pr); if(r) { rx=r.rx; rz=r.rz||0; } }
  if(pr) svTpPropHand(rp,pr,aP,rx,rz); }

/* golpes: o corpo inteiro participa (antes era só o braço e o peito). Na preparação o quadril gira para trás e carrega o
   peso na perna de trás; na batida o quadril gira para a frente, os joelhos dobram, o tronco inclina e o pé da frente dá meio
   passo. O IK das pernas mantém o pé de apoio parado no chão (não escorrega). Machado: arqueia para trás e desce com tudo */
function svTpMeleeDrive(S,h,cls){ const O={drop:0,yaw:0,lean:0,step:0,stK:0}; const M=S.mel||(S.kn>0?{k:S.kn,hk:0.4,st:cls==='mel2'?'svgolpe':'svtalho',back:false}:null); if(!M) return O;
  const k=M.k, hk=M.hk, kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1), ez=svTpEase; const hitE=ez(kOf(hk*0.7,hk*1.05,k)), rec=ez(kOf(hk*1.1,1,k)), w=ez(kOf(0,hk*0.85,k))*(1-hitE), st=hitE*(1-rec);
  const sd=(M.back?-1:1)*-h; O.stK=kOf(hk*0.55,hk*1.25,k);
  if(M.st==='soco'){ const ext=Math.sin(Math.PI*kOf(0.1,0.75,k)), arm=M.back?-1:1; O.yaw=h*arm*0.16*ext; O.drop=0.03*ext; O.lean=0.07*ext; O.step=M.back?0:0.06*ext; return O; }
  if(M.st==='svmachado'){ O.lean=-0.14*w+0.42*st; O.drop=0.04*w+0.13*st; O.step=0.12*st; O.yaw=-h*0.08*w; return O; }
  if(M.st==='svgolpe'||M.st==='svgolpe2'){ O.yaw=sd*(0.3*w-0.42*st); O.drop=0.04*w+0.09*st; O.lean=0.03*w+0.13*st; O.step=0.15*st; return O; }
  if(M.st==='pular') return O;
  O.yaw=sd*(0.2*w-0.32*st); O.drop=0.03*w+0.07*st; O.lean=0.1*st; O.step=0.1*st; return O; }
/* golpes de uma mão e socos: preparação, batida (no hk) e acompanhamento; corpo gira junto */
function svTpSwing(rp,dt,S,M,A,id,two,pr){ const parts=rp.parts, {h,aP,aS}=A, k=M.k, hk=M.hk; const kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1), ez=svTpEase;
  const pre=ez(kOf(0,hk*0.85,k)), hit=ez(kOf(hk*0.7,hk*1.05,k)), rec=ez(kOf(hk*1.1,1,k)); const wind=pre*(1-hit), str=hit*(1-rec);
  const chest=parts.chest, body=parts.body; const side=M.back?-1:1;
  if(M.st==='soco'){ /* jab (lado de apoio) e direto (lado da arma) alternados */
    const arm=M.back?aS:aP, ext=Math.sin(Math.PI*kOf(0.1,0.75,k));
    svTpArm(arm,lerp(-1.0,-1.5,ext),lerp(0.32,0.05,ext),0.2,lerp(2.2,0.15,ext)); svTpFing(arm,[1,1,1,1,1]);
    const s=(arm===parts.armL?-1:1); chest.rotation.y+=s*0.3*ext; chest.rotation.x+=0.08*ext; return null; }
  const tal=M.st==='svtalho'; const s2=side*(aP===parts.armL?1:-1);
  svTpArm(aP,lerp(lerp(-0.7,-1.9,wind),-0.8,str),lerp(lerp(0.3,0.9,wind*(side>0?1:0.2)),-0.1,str),lerp(0.6*side,-0.5*side,hit),lerp(lerp(1.5,1.9,wind),0.4,str));
  chest.rotation.y+=lerp(0.5*s2,-0.6*s2,hit)*(1-rec*0.6); chest.rotation.x+=0.12*str;
  return {rx:-0.25+lerp(0.8,-0.3,hit)*(tal?1:0.7)}; }

/* ---------------- caído: rastejando ---------------- */
function svTpDown(rp,parts,R,dt,spd){ const body=parts.body, cyc=0.9; SVTP.crawlPh=(SVTP.crawlPh||0)+spd*dt/cyc*Math.PI*2+dt*0.4;
  const c=SVTP.crawlPh, s=Math.sin(c);
  body.rotation.set(1.42,0,s*0.08,'YXZ');
  { const Hp=SVTPV.e.set(0,R.hipY,0), rot=SVTPV.f.copy(Hp).applyQuaternion(body.quaternion); body.position.set(-rot.x,0.2-rot.y,-0.45-rot.z); }
  if(rp.legL){ rp.legL.rotation.set(0.05+Math.max(0,s)*-0.5,0,-0.12); if(rp.kneeL) rp.kneeL.rotation.set(0.3+Math.max(0,s)*0.9,0,0); }
  if(rp.legR){ rp.legR.rotation.set(0.05+Math.max(0,-s)*-0.5,0,0.12); if(rp.kneeR) rp.kneeR.rotation.set(0.3+Math.max(0,-s)*0.9,0,0); }
  const X=parts._svX; if(X){ X.fL.a=0.9; X.fR.a=0.9; X.fL.t=0; X.fR.t=0; } }
function svTpDownArms(rp,parts,dt,S,A){ const c=SVTP.crawlPh||0, s=Math.sin(c);
  for(const [arm,sg] of [[parts.armL,1],[parts.armR,-1]]){ const r=Math.max(0,s*sg), p=Math.max(0,-s*sg); svTpArm(arm,-2.6+r*0.6-p*0.4,0.35,0,0.9+p*0.9); svTpFing(arm,[0.5,0.6,0.7,0.7,0.7]); }
  if(rp.gunH) rp.gunH.visible=false; }

/* ---------------- pular cerca / janela (referência: Arc Raiders) ----------------
   Trajetória nova do 99 (a mesma para a primeira e a terceira pessoa), com tempo de pulo mais curto:
   0–0,18 chega e apoia as mãos · 0,18–0,5 o corpo sobe e passa por cima · 0,5–0,8 desce do outro lado · 0,8–1 pousa e amortece
   · cerca de ripas (0,95 s): "speed vault": uma mão apoia, o corpo inclina para ela e as pernas encolhidas passam de lado
   · janela (1,05 s): as duas mãos no peitoril, a cabeça abaixa e os joelhos passam entre os braços
   · alambrado (2,1 s): agarra em cima, os pés escalam a tela e passa por cima */
const SVTP_VD={fence:0.95,win:1.05,chain:2.1};
try{ if(HQ['svpular.a']) HQ['svpular.a'].dur=SVTP_VD.fence; if(HQ['svpular2.a']) HQ['svpular2.a'].dur=SVTP_VD.chain; }catch(e){}
/* posição ao longo do pulo: s = metros em relação à linha da cerca (negativo = antes), y = altura do corpo */
function svTpVaultPath(k,sA,sM,sB,top){ const ez=svTpEase, kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1); const sO=(sB)*0.12, sL=sB*0.8; let s,y;
  if(k<0.18){ s=lerp(sA,sM,ez(k/0.18)); y=0; }
  else if(k<0.5){ const u=kOf(0.18,0.5,k); s=lerp(sM,sO,ez(u)); y=top*Math.sin(u*Math.PI*0.5); }
  else if(k<0.8){ const u=kOf(0.5,0.8,k); s=lerp(sO,sL,u); y=top*(1-u*u); }
  else { const u=kOf(0.8,1,k); s=lerp(sL,sB,1-(1-u)*(1-u)); y=0; }
  return {s,y}; }
function svTpVaultTop(win,chain){ return win?0.5:chain?0.85:0.52; }
{ const vs0=svVaultStart; svVaultStart=function(f){ const r=vs0.apply(this,arguments);
    SVV.line=f.line; SVV.sg=f.sg; SVV.win=f.win?1:0; if(f.win) SVV.h=0.925; const d=f.win?SVTP_VD.win:f.chain?SVTP_VD.chain:SVTP_VD.fence; SVV.dur=d;
    if(typeof SVH!=='undefined'&&SVH.style==='pular'){ SVH.cd=d; SVH.dur=d; }
    const ax=f.ax, pa=ax==='x'?f.a.x:f.a.z; SVV.sA=(pa-f.line)*f.sg; SVV.sM=((ax==='x'?f.m.x:f.m.z)-f.line)*f.sg; SVV.sB=((ax==='x'?f.b.x:f.b.z)-f.line)*f.sg;
    SVV.la=ax==='x'?f.a.z:f.a.x; SVV.lk=ax==='x'?f.m.z:f.m.x; return r; }; }
svVaultTick=function(dt){ SVV.t+=dt; const k=Math.min(1,SVV.t/SVV.dur); if(SVV.sA==null){ SVV.on=false; return; }
  const top=svTpVaultTop(SVV.win,SVV.dur>2), p=svTpVaultPath(k,SVV.sA,SVV.sM,SVV.sB,top), lat=lerp(SVV.la,SVV.lk,svTpEase(Math.min(1,k/0.18)));
  const along=SVV.line+p.s*SVV.sg; if(SVV.ax==='x'){ P.pos.x=along; P.pos.z=lat; } else { P.pos.z=along; P.pos.x=lat; }
  if(!SVV.grunt&&k>0.2){ SVV.grunt=true; try{ Snd.sample(SVV.h>1.2?'door_metal':'wood_break',{vol:0.14,rate:SVV.h>1.2?2.2:2.6}); }catch(e){} }
  if(!SVV.thud&&k>0.8){ SVV.thud=true; try{ Snd.sample('jump_land',{vol:0.6})||Snd.step(); }catch(e){} try{ shake(0.08); }catch(e){} }
  P.y=Math.max(0,p.y); P.vy=0;
  if(k>=1){ SVV.landed=true; svVaultEnd(); } };
{ const vs1=svVaultStart; svVaultStart=function(f){ const r=vs1.apply(this,arguments); SVV.thud=false; return r; }; }
function svTpVaultReal(){ const k=clamp(SVV.t/SVV.dur,0,1), ax=SVV.ax, sg=SVV.sg||1; const pa=ax==='x'?P.pos.x:P.pos.z;
  const fx=ax==='x'?sg:0, fz=ax==='z'?sg:0; return {k,chain:SVV.dur>2,roll:SVV.roll||1,win:!!SVV.win,h:SVV.h||1.1,dz:SVV.line!=null?(SVV.line-pa)*sg:0.6,yaw:Math.atan2(-fx,-fz)}; }
function svTpVaultFake(fk){ const k=fk.vault, win=!!fk.win, chain=!!fk.chain, sB=win?1.15:0.95, sM=win?-0.6:-0.55, p=svTpVaultPath(k,sM-0.5,sM,sB,svTpVaultTop(win,chain));
  return {k,chain,roll:fk.roll||1,win,h:win?0.925:chain?1.4:1.1,dz:-p.s,yaw:fk.yaw||0,y:p.y}; }
/* pose do pulo: alvos das pernas e das mãos no espaço do boneco (x+ = lado esquerdo do personagem, z+ = frente) */
function svTpVaultK(S,R){ const V=S.vault, k=V.k, r=V.roll||1, win=V.win, chain=V.chain, kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1), SS=svTpSS;
  const top=V.h-(S.y||0), dz=V.dz, gnd=-(S.y||0)+R.ank;
  const reach=SS(0.02,0.16,k), plant=SS(0.12,0.2,k)*(1-SS(0.55,0.68,k)), over=kOf(0.18,0.5,k), down=kOf(0.5,0.8,k), land=kOf(0.8,1,k);
  const lw=SS(0.14,0.24,k)*(1-SS(0.72,0.84,k)), tuck=Math.sin(Math.PI*kOf(0.16,0.72,k));
  const O={drop:0,pitch:0,roll:0,yaw:0,lean:0,head:0,lw,leg:{},hands:[],fl:0,reach:reach*(1-SS(0.12,0.2,k))};
  const absorb=Math.sin(Math.PI*land)*(1-land*0.4);
  O.drop=0.08*reach*(1-over)+0.17*absorb; O.lean=0.32*reach*(1-over)+0.22*absorb; O.head=0.18*reach*(1-over)+0.12*absorb;
  /* altura dos pés encolhidos: acima do topo da cerca/peitoril no meio do pulo */
  const fy=Math.max(gnd,lerp(gnd,Math.max(top+0.06,0.38),tuck)), fz=(t)=>lerp(-0.12,dz+0.42,t);
  if(win){ /* janela: as duas mãos no peitoril, mergulha o tronco, joelhos entre os braços */
    O.pitch=0.35*tuck; O.lean+=0.75*tuck; O.head+=0.3*tuck; O.drop+=0.04*tuck;
    const zf=fz(SS(0.2,0.65,k)); O.leg.L=[-0.09,fy,zf,0.5]; O.leg.R=[0.09,fy+0.04,zf-0.06,0.5];
    O.hands=[{s:-1,p:[-0.24,top+0.03,dz-0.02],w:plant},{s:1,p:[0.24,top+0.03,dz-0.02],w:plant}]; }
  else if(chain){ /* alambrado: escala (pés alternando na tela) e passa por cima */
    const climb=kOf(0.15,0.5,k), alt=Math.sin(climb*Math.PI*3);
    O.pitch=0.15*tuck; O.lean+=0.2*(1-over)*reach; O.roll=r*0.25*Math.sin(Math.PI*kOf(0.4,0.75,k));
    const onF=1-SS(0.48,0.58,k), zc=dz-0.16;
    const yL=lerp(fy,clamp(top-0.95+climb*0.5+Math.max(0,alt)*0.18,gnd,top),onF), yR=lerp(fy,clamp(top-0.95+climb*0.5+Math.max(0,-alt)*0.18,gnd,top),onF);
    O.leg.L=[-0.1+r*0.12*(1-onF),yL,lerp(fz(SS(0.5,0.75,k)),zc,onF),0.2]; O.leg.R=[0.1+r*0.12*(1-onF),yR,lerp(fz(SS(0.5,0.75,k)),zc,onF),0.2];
    const gp=SS(0.08,0.18,k)*(1-SS(0.62,0.72,k)); O.hands=[{s:-1,p:[-0.2,top+0.02,dz-0.04],w:gp},{s:1,p:[0.2,top+0.02,dz-0.04],w:gp*(1-SS(0.5,0.6,k))}]; }
  else { /* cerca: speed vault. Mão do lado oposto às pernas apoia; corpo inclina sobre ela; pernas passam encolhidas de lado */
    O.roll=r*0.48*tuck; O.yaw=-r*0.32*tuck; O.pitch=-0.12*tuck; O.lean+=0.18*tuck;
    const zf=fz(SS(0.2,0.68,k)), lx=r*0.3*tuck, lead=0.07;
    O.leg.L=[lx-0.08,fy+(r>0?0.06:0),zf+(r>0?lead:-lead),0.45]; O.leg.R=[lx+0.08,fy+(r<0?0.06:0),zf+(r<0?lead:-lead),0.45];
    const two=1-SS(0.28,0.42,k); O.fl=Math.sin(Math.PI*kOf(0.3,0.85,k));
    O.hands=[{s:-r,p:[-r*0.16,top+0.03,dz-0.02],w:plant},{s:r,p:[r*0.1,top+0.03,dz-0.04],w:plant*two,free:1}]; }
  return O; }
/* mãos no topo da cerca / peitoril por IK; o braço livre do speed vault abre para equilibrar */
function svTpVaultArms(rp,parts,O,gunOn,aS){ rp.g.updateMatrixWorld(true); const g=rp.g, down=new THREE.Vector3(0,-1,0), side=new THREE.Vector3(1,0,0).transformDirection(g.matrixWorld), back=new THREE.Vector3(0,0,-1).transformDirection(g.matrixWorld);
  for(const H of O.hands){ const arm=(Math.sign(parts.armL.position.x)===H.s)?parts.armL:parts.armR; if(gunOn&&arm!==aS) continue;
    if(H.free&&O.fl>0.01){ const lift=O.fl; svTpArm(arm,lerp(arm.rotation.x,-0.15,lift),lerp(Math.abs(arm.rotation.z),1.25,lift),0,lerp(-arm.userData.fo.rotation.x,0.4,lift)); }
    const w=Math.max(H.w,(O.reach||0)*0.75*(H.free?0.5:1)); if(w<0.01) continue; const T=new THREE.Vector3(H.p[0],H.p[1],H.p[2]); g.localToWorld(T);
    const sx=Math.sign(arm.position.x)||1; const pole=down.clone().multiplyScalar(-0.2).addScaledVector(side,0.9*sx).addScaledVector(back,0.6);
    svTpReach(rp,arm,T,pole,w); svTpFing(arm,[0.25,0.2,0.25,0.3,0.35]); if(arm.userData.hand) arm.userData.hand.rotation.set(-0.6*w,0,0); } }

/* ---------------- tiro: recuo por classe, bomba e ferrolho ---------------- */
const SVTP_RK={pistol:[1.0,0.9],smg:[0.45,0.35],rifle:[0.8,0.6],shotgun:[1.7,1.4],heavy:[1.0,0.7]};
v9On('fire',()=>{ if(!(typeof tpsLive==='function'&&tpsLive())||!SVTP.on) return; const s=curSlot&&curSlot(); const id=s&&s.id; const c=svTpCls(id), r=SVTP_RK[c]||[0.8,0.6];
  const big=id==='ptrs'?1.6:id==='python'?1.4:1; const J=SVTP.J; J.rk=J.rk||{x:0,v:0}; J.rkr=J.rkr||{x:0,v:0}; J.rk.v+=r[0]*big*6; J.rkr.v+=r[1]*big*7;
  if(id==='trench'){ SVTP.act=0.55; SVTP.actK='pump'; } else if(id==='kar98k'){ SVTP.act=0.55; SVTP.actK='bolt'; } });

/* ---------------- troca de ombro (X) ---------------- */
function svTpShoulder(){ SVTP.shT=SVTP.shT>0?-1:1; try{ localStorage.setItem('bdm_sv_ombro',String(SVTP.shT)); }catch(e){} try{ Snd.ui('tick'); }catch(e){} }
addEventListener('keydown',e=>{ if(e.code!==(typeof svKbSh==='function'?svKbSh():'KeyX')||e.repeat||CUR!=='surv'||G.state!=='playing'||!SVTP.on) return; if(!(typeof tpsLive==='function'&&tpsLive())) return;
  if((typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)||(typeof SVI!=='undefined'&&SVI.open)) return; e.preventDefault(); e.stopImmediatePropagation(); svTpShoulder(); },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyX'); if(i>=0) KB_ACT[i][1]='Ultimate · trocar de ombro (3ª pessoa)'; kbRender(); }catch(e){}

/* ---------------- ligações ---------------- */
/* o 90 chama tpsBody todo quadro: passa a ser este */
{ const b0=tpsBody; tpsBody=function(dt){ if(!SVTP.on) return b0.apply(this,arguments); return svTpBody(dt); }; }
{ const a0=animAvatar; animAvatar=function(rp,dt){ if(SVTP.on&&CUR==='surv'&&typeof TPS!=='undefined'&&rp===TPS.rp){ svTpAnim(rp,dt||0.016); if(!(SVTP.S&&SVTP.S.down)){ try{ svAnAvatar(rp,dt||0.016); }catch(e){} try{ svKkAvatar(rp,dt||0.016); }catch(e){} } return; } return a0.apply(this,arguments); }; }
/* caído (cooperativo): continua na terceira pessoa, rastejando */
{ const t0=tpsLive; tpsLive=function(){ if(SVTP.on&&P.down===1&&TPS.on&&CUR==='surv'&&(G.state==='playing'||G.state==='paused')){ const d=P.down; P.down=0; try{ return t0.apply(this,arguments); } finally{ P.down=d; } } return t0.apply(this,arguments); }; }
/* arma branca não fica pendurada na mão quando sai da terceira pessoa */
v9On('always',()=>{ if(SVTP.prop&&!SVTP.fake&&(!SVTP.S||!(typeof tpsLive==='function'&&tpsLive())||!(SVTP.S.cls==='mel1'||SVTP.S.cls==='mel2'))) SVTP.prop.visible=false; });
/* desligar volta o corpo para a pose do jogo */
function svTpReset(){ const rp=typeof TPS!=='undefined'&&TPS.rp; SVTP.J={}; SVTP.F=null; SVTP.ox=null; SVTP.airT=0; SVTP.landT=null;
  if(rp&&rp.parts){ const p=rp.parts; p.body.rotation.set(0,0,0); p.body.position.set(0,0,0); p.chest.rotation.set(0,0,0); p.head.rotation.set(0,0,0); p._svX=null;
    for(const a of [p.armL,p.armR]){ if(a&&a.userData){ a.userData.clav=null; if(a.userData.sh0) a.position.copy(a.userData.sh0); a.userData.fc=null; } }
    if(rp.legL) rp.legL.rotation.set(0,0,0); if(rp.legR) rp.legR.rotation.set(0,0,0); }
  if(SVTP.prop){ SVTP.prop.visible=false; } }
v9On('reset',()=>{ try{ svTpReset(); }catch(e){} });
CMDS.sv_tps2={d:'sv_tps2 [0|1] · animação nova da terceira pessoa (estilo Arc Raiders)',f:a=>{ if(a&&a[0]!=null) SVTP.on=a[0]!=='0'; else SVTP.on=!SVTP.on; svTpReset(); try{ localStorage.setItem('bdm_sv_tps2',SVTP.on?'1':'0'); }catch(e){} cprint('terceira pessoa nova: '+(SVTP.on?'ligada':'desligada')); }};
CMDS.sv_ombro={d:'sv_ombro · troca o ombro da câmera e a mão da arma (tecla X na terceira pessoa)',f:()=>{ svTpShoulder(); cprint('ombro: '+(SVTP.shT>0?'direito':'esquerdo')); }};
/* mira do meio: em primeira pessoa some ao mirar (mira-se pela arma); na terceira pessoa fica, mais fechada */
{ const s0=setCross; setCross=function(gap,op){ if(CUR==='surv'&&typeof tpsLive==='function'&&tpsLive()&&!P.down){ op=1; gap=Math.max(2,Math.round(gap*(1-0.55*(P.ads||0)))); } return s0.call(this,gap,op); }; }


/* ---------------- segurar R (conferir), T (inspecionar) ou abrir o mapa (M) na terceira pessoa: vai para a primeira e volta ----------------
   a câmera entra no olho (0,22 s), a animação de conferir roda na primeira pessoa com as mãos e a arma de perto, e quando
   termina (ou é cancelada) a câmera volta para trás do ombro, sem corte seco */
SVTP.fpTmp=false; SVTP.fpWant=false; SVTP.cbl=1; SVTP.cOff=new THREE.Vector3();
function svTpFpWanted(){ return SVTP.on&&TPS.on&&CUR==='surv'&&G.state==='playing'&&!P.down&&((typeof VMA!=='undefined'&&VMA.on&&VMA.kind==='check')||(typeof INS!=='undefined'&&INS.on)||(typeof SVMP!=='undefined'&&(SVMP.on||SVMP.fly>=0))); }
{ const t1=tpsLive; tpsLive=function(){ if(SVTP.fpTmp) return false; return t1.apply(this,arguments); }; }
/* a conferida precisa da arma da primeira pessoa: o R segurado conta mesmo na terceira pessoa */
v9On('always',dt=>{ dt=Math.min(0.05,dt||0.016); const want=svTpFpWanted(); SVTP.fpWant=want;
  if(want){ SVTP.cbl=Math.max(0,SVTP.cbl-dt/0.22); if(SVTP.cbl<0.3) SVTP.fpTmp=true; }
  else { if(SVTP.fpTmp){ SVTP.fpTmp=false; TPS.dist=0; } SVTP.cbl=Math.min(1,SVTP.cbl+dt/0.3); } });
{ const c1=v9Cam; v9Cam=function(dt){ const r=c1.apply(this,arguments); if(!(CUR==='surv'&&TPS.on&&TPS.eye)||(typeof V9CAM!=='undefined'&&V9CAM.fn)) return r;
    const e=svTpEase(clamp(SVTP.cbl,0,1));
    if(tpsLive()){ SVTP.cOff.copy(camera.position).sub(TPS.eye); if(e<0.999) camera.position.copy(TPS.eye).addScaledVector(SVTP.cOff,e); }
    else if(SVTP.fpTmp&&e>0.001) camera.position.copy(TPS.eye).addScaledVector(SVTP.cOff,e);
    return r; }; }
/* ---------------- teste: folha de poses (tests/dev/tps_sheet.py) ---------------- */
function svTpSheetTile(sc){ const s=sc.s||{}; TPS.on=true; const rp=tpsAvatar(); SVTP.fake=Object.assign({},s); if(sc.w!=null) SVTP.fake.w=sc.w;
  { const sh=s.sh!=null?s.sh:1; SVTP.shT=s.shT!=null?s.shT:sh; SVTP.hs=sh; SVTP.sh=sh; s.sh=sh; }
  if(sc.reset!==false){ SVTP.J={}; SVTP.F=0; SVTP.ph=sc.ph||0; SVTP.airT=0; SVTP.landT=null; SVTP.t=sc.t0||0; SVTP.wl=s.wl!=null?s.wl:1; SVTP.wlT=99; SVTP.lookT=99; SVTP.lkYT=0; SVTP.lkPT=0; SVTP.act=0; }
  if(s.sh!=null){ SVTP.J.shc=s.sh; SVTP.J.shh=s.sh; }
  const dt=1/60, n=Math.round((sc.sec||1.2)/dt); const oy=s.y||0;
  for(let i=0;i<n;i++){ if(s.jump){ const tt=i*dt; SVTP.fake.y=Math.max(0,4.6*tt-9.8*tt*tt*0.5*1.15); SVTP.fake.vy=4.6-9.8*1.15*tt; if(SVTP.fake.y<=0&&tt>0.1){ SVTP.fake.y=0; SVTP.fake.vy=0; } }
    if(s.relSweep) SVTP.fake.rel=i/n; if(s.melSweep) SVTP.fake.mel={k:Math.min(1,(s.melK!=null?s.melK:1)*i/n),hk:0.45,st:s.melSweep,back:!!s.back};
    if(sc.fireAt!=null&&i===Math.round(sc.fireAt/dt)){ const J=SVTP.J; J.rk=J.rk||{x:0,v:0}; J.rkr=J.rkr||{x:0,v:0}; J.rk.v+=6; J.rkr.v+=6; }
    svTpBody(dt); }
  /* fase exata do ciclo (phT 0..1): continua andando até chegar nela */
  if(sc.phT!=null){ const fr=()=>((SVTP.ph/(Math.PI*2))%1+1)%1; for(let i=0;i<600;i++){ const a=fr(); svTpBody(dt); const b=fr(); const d=(sc.phT-a+1)%1, e=(b-a+1)%1; if(e>=d&&e<0.5) break; } }
  const W=300,H=380; let r=window.__svTpR; if(!r){ r=window.__svTpR=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); r.setSize(W,H); r.setPixelRatio(1); }
  const sc3=new THREE.Scene(); sc3.background=new THREE.Color(0x3b4048); sc3.add(new THREE.HemisphereLight(0xffffff,0x445,1.0)); const dl=new THREE.DirectionalLight(0xffffff,0.8); dl.position.set(2,4,3); sc3.add(dl);
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(6,6,12,12),new THREE.MeshBasicMaterial({color:0x666a70,wireframe:true})); gr.rotation.x=-Math.PI/2; sc3.add(gr);
  const g=rp.g, par=g.parent, p0=g.position.clone(); const ry=g.rotation.y; sc3.add(g); g.position.set(0,(SVTP.fake.y||0),0); g.visible=true; g.updateMatrixWorld(true);
  const C={ombro:[0.55,1.62,1.35],ref:[-1.3,1.45,-2.5],perto:[1.0,1.5,-1.5],pertoT:[0.9,1.6,1.5],perto2:[-1.1,1.5,-1.4],tras:[0,1.15,3.6],frente:[0,1.15,-3.6],lado:[3.6,1.0,0],ladoE:[-3.6,1.0,0],'34':[2.4,1.3,-2.6],'34t':[2.3,1.4,2.6],cima:[0.01,4.2,0.6]}[sc.cam||'34']||[2.4,1.3,-2.6];
  let cam=new THREE.PerspectiveCamera(34,W/H,0.05,50); const OC={ladoO:[3,1.1,0],ladoEO:[-3,1.1,0],frenteO:[0,1.1,-3],trasO:[0,1.1,3],cimaO:[0,4,0.001]}[sc.cam];
  if(OC){ const hh=0.6, hw=hh*W/H; cam=new THREE.OrthographicCamera(-hw,hw,hh,-hh,0.05,20); cam.position.set(OC[0],OC[1],OC[2]); cam.lookAt(0,sc.cam==="cimaO"?0:1.1,0.001); }
  else cam.position.set(C[0],C[1]+(SVTP.fake.y||0),C[2]); if(!OC) cam.lookAt(0,(sc.ly||(/perto|ombro/.test(sc.cam||'')?1.3:sc.cam==='ref'?1.0:0.85))+(SVTP.fake.y||0),0); const lab=rp.label&&rp.label.visible; if(rp.label) rp.label.visible=false;
  r.render(sc3,cam); const url=r.domElement.toDataURL('image/png'); if(rp.label) rp.label.visible=lab; par.add(g); g.position.copy(p0); SVTP.fake=null; return url; }
