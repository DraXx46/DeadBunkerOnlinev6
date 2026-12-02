/* ============================================================
   AP · terceira pessoa nova (estilo Arc Raiders), só o próprio jogador na Sobrevivência
   - livre (sem mirar nem atirar): o corpo vira para onde anda, a câmera gira solta em volta; a cabeça
     olha para onde a câmera olha. Mirou, atirou ou golpeou: vira rápido para a mira e fica assim ~1,6 s
   - em combate andando de lado ou na diagonal: o quadril gira para o lado do passo e o peito volta para a
     mira (torção); para trás: anda de costas (passos invertidos), sem girar 180°
   - passo pela distância andada (não pelo tempo): o pé não escorrega; andar e correr misturados pela velocidade
   - corrida: inclina para a frente, joelho sobe, calcanhar dobra atrás, braços batem (sem arma) ou arma
     atravessada no peito balançando com o passo; ombros contra o quadril; quadril sobe e desce
   - arrancada e freada inclinam o corpo; curva inclina para dentro; pouso do pulo afunda; virar parado mexe os pés
   - tudo passa por molas: troca de estado sem tranco
   - as camadas do AC (usar item) e do AD (chute) continuam por cima
   Console: sv_tps2 [0|1]
   ============================================================ */
const SVTP={on:true,F:null,cmb:0,vx:0,vz:0,spd:0,ph:0,dir:1,tw:0,twS:0,lean:0,leanS:0,roll:0,land:0,airW:0,turnAcc:0,turnT:0,lastYaw:null,ox:null,oz:null,J:{},fake:null};
try{ if(localStorage.getItem('bdm_sv_tps2')==='0') SVTP.on=false; }catch(e){}
const svTpWrap=a=>{ a=a%(Math.PI*2); if(a>Math.PI) a-=Math.PI*2; if(a<-Math.PI) a+=Math.PI*2; return a; };
const svTpSS=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
/* mola por junta: valor suave sem tranco quando muda de estado */
function svTpJ(key,target,dt,rate){ const J=SVTP.J; const v=J[key]; const k=1-Math.exp(-dt*(rate||18)); const n=v==null?target:v+(target-v)*k; J[key]=n; return n; }
function svTpJA(key,target,dt,rate){ const J=SVTP.J; const v=J[key]; const k=1-Math.exp(-dt*(rate||18)); const n=v==null?target:v+svTpWrap(target-v)*k; J[key]=svTpWrap(n); return J[key]; }
/* estado de combate: mirando, atirando, golpeando, recarregando, usando item */
function svTpCombat(dt){ const ads=(P.ads||0)>0.12||IN.ads, fire=IN.fire&&!(typeof busy==='function'&&busy());
  if(ads||fire||(TPS.rp&&(TPS.rp.knifeT>0||TPS.rp.recoilT>0))||Wp.reloading) SVTP.cmb=1.6; else SVTP.cmb=Math.max(0,SVTP.cmb-dt);
  return SVTP.cmb>0; }
/* corpo: posição, para onde olha, velocidade medida */
function svTpBody(dt){ const on=tpsLive(); if(!TPS.rp&&!on) return; const rp=tpsAvatar(); rp.g.visible=on; if(!on){ SVTP.ox=null; return; }
  tpsGun(rp); if(rp.gunH){ const un=typeof svUnarmed==='function'&&svUnarmed(); if(!rp.w||un) rp.gunH.visible=false; else rp.gunH.visible=true; } const fk=SVTP.fake;
  /* velocidade pelo deslocamento (o que o jogador realmente andou) */
  let vx=0, vz=0; if(fk){ vx=fk.vx; vz=fk.vz; } else if(SVTP.ox!=null){ vx=(P.pos.x-SVTP.ox)/Math.max(dt,1e-3); vz=(P.pos.z-SVTP.oz)/Math.max(dt,1e-3); if(Math.hypot(vx,vz)>14){ vx=0; vz=0; } }
  SVTP.ox=P.pos.x; SVTP.oz=P.pos.z; const ka=1-Math.exp(-dt*10); const pvx=SVTP.vx, pvz=SVTP.vz; SVTP.vx+=(vx-SVTP.vx)*ka; SVTP.vz+=(vz-SVTP.vz)*ka;
  const spd=Math.hypot(SVTP.vx,SVTP.vz); SVTP.spd=spd; const acc=((SVTP.vx-pvx)*SVTP.vx+(SVTP.vz-pvz)*SVTP.vz)/Math.max(0.3,spd)/Math.max(dt,1e-3);
  const cmb=fk?!!fk.cmb:svTpCombat(dt), camF=P.yaw;   /* yaw do jogo: frente = (-sin, -cos) */
  const moveYaw=Math.atan2(-SVTP.vx,-SVTP.vz);
  if(SVTP.F==null) SVTP.F=camF;
  /* livre: vira para onde anda; combate: vira para a mira (rápido) */
  let tgt=SVTP.F; if(cmb) tgt=camF; else if(spd>0.6) tgt=moveYaw;
  const turnRate=cmb?16:(spd>3.6?7.5:9); const dF=svTpWrap(tgt-SVTP.F); SVTP.F=svTpWrap(SVTP.F+dF*(1-Math.exp(-dt*turnRate)));
  /* virar parado: acumula e dá uns passinhos */
  if(SVTP.lastYaw!=null&&spd<0.4){ SVTP.turnAcc+=Math.abs(svTpWrap(SVTP.F-SVTP.lastYaw)); if(SVTP.turnAcc>0.55&&SVTP.turnT<=0){ SVTP.turnT=0.42; SVTP.turnAcc=0; } } else SVTP.turnAcc=0; SVTP.lastYaw=SVTP.F;
  /* direção do passo em relação ao corpo: 0 frente, ±π/2 lado, ±π trás */
  const phi=spd>0.3?svTpWrap(moveYaw-SVTP.F):0;
  let tw=0, dir=1; if(spd>0.3){ if(Math.abs(phi)<=1.95){ tw=clamp(phi,-1.0,1.0); } else { dir=-1; tw=clamp(svTpWrap(phi-Math.PI),-0.85,0.85); } }
  SVTP.dir=dir; SVTP.tw=svTpJ('tw',tw,dt,9);
  SVTP.side=spd>0.3?Math.sin(phi)*(Math.abs(phi)>1.0&&Math.abs(phi)<2.1?1:0.4):0;
  /* inclinação: arrancada/freada e curva */
  const run=svTpSS(3.4,5.0,spd)*(P.sprinting||spd>4.2?1:0.6);
  SVTP.lean=svTpJ('lean',clamp(acc*0.018,-0.16,0.2)*(spd>0.5||acc<0?1:0),dt,6);
  SVTP.roll=svTpJ('roll',clamp(-dF*turnRate*0.02*spd/5,-0.14,0.14),dt,6);
  /* passo pela distância */
  const cyc=lerp(2.05,2.9,run)*(1-(rp.crouchK||0)*0.35), adv=spd*dt/cyc*Math.PI*2;
  if(spd>0.25) SVTP.ph+=adv*dir; else if(SVTP.turnT>0){ SVTP.ph+=dt*Math.PI*2/0.84; } else { const r=Math.round(SVTP.ph/Math.PI)*Math.PI; SVTP.ph+=(r-SVTP.ph)*(1-Math.exp(-dt*6)); }
  SVTP.turnT=Math.max(0,SVTP.turnT-dt);
  /* pulo e pouso */
  const air=P.y>0.05?1:0; if(SVTP.airW>0.25&&!air) SVTP.land=Math.min(1,0.5+SVTP.airW*0.6); SVTP.airW=air?SVTP.airW+dt:0; SVTP.land=Math.max(0,SVTP.land-dt*3.2);
  rp.x=P.pos.x; rp.z=P.pos.z; rp.yaw=SVTP.F; rp.pitch=P.pitch; rp.ty=P.y;
  const crouch=P.crouch>0.5?1:0; rp.crouchK=lerp(rp.crouchK||0,crouch,1-Math.exp(-dt*10)); rp.adsK=lerp(rp.adsK||0,P.ads||0,1-Math.exp(-dt*12)); rp.airK=lerp(rp.airK||0,air,1-Math.exp(-dt*12));
  rp.animT=(rp.animT||0)+dt; rp.walkT=SVTP.ph; rp.svCmb=cmb; rp.svRun=run;
  const g=rp.g; g.position.set(rp.x,floorAt(rp.x,rp.z)+Math.max(0,P.y),rp.z); g.rotation.y=SVTP.F+Math.PI; g.rotation.x=0;
  try{ animAvatar(rp,dt,clamp(spd/2.95,0,1),run>0.5,crouch); }catch(e){ console.warn('[Bunker] terceira pessoa: animação',e); } }
/* a animação do próprio jogador (as dos parceiros continuam a do jogo) */
function svTpAnim(rp,dt){ const parts=rp.parts; if(!parts) return; const J=(k,t,r)=>svTpJ(k,t,dt,r);
  const spd=SVTP.spd, walk=svTpSS(0.25,1.6,spd), run=svTpSS(3.4,5.0,spd)*(P.sprinting||spd>4.2?1:0.55), cr=rp.crouchK||0, ads=rp.adsK||0, air=rp.airK||0, pitch=clamp(rp.pitch||0,-1.2,1.2);
  const gun=!!rp.w&&rp.w!=='knife'&&!(typeof svUnarmed==='function'&&svUnarmed()), cmb=!!rp.svCmb, ph=SVTP.ph, dir=SVTP.dir, side=SVTP.side||0, turn=SVTP.turnT>0?1:0;
  const mv=Math.max(walk,turn*0.35)*(1-air), amp=mv*(1-cr*0.4)*(1-ads*0.35);
  /* pernas: cada uma com sua fase (L = ph, R = ph+π) */
  const leg=(p)=>{ const s=Math.sin(p), c=Math.cos(p)*dir;
    const tW=-0.5*s, kW=0.12+0.62*Math.pow(Math.max(0,c),1.3)+0.1*Math.max(0,-s);
    const tR=-0.9*s-0.12, kR=0.32+1.55*Math.max(0,c)*(0.55+0.45*Math.max(0,-s))+0.25*Math.max(0,s);
    let t=lerp(tW,tR,run)*amp, k=lerp(0.06,lerp(kW,kR,run),amp>0?Math.min(1,amp*1.4):0)+0.04;
    t=lerp(t,-1.05+s*amp*0.3,cr); k=lerp(k,1.9-Math.max(0,c)*0.3*amp,cr);
    return [t,k,s,c]; };
  let [tL,kL,sL]=leg(ph), [tR,kR]=leg(ph+Math.PI);
  /* no ar: uma perna à frente, a outra dobrada; pouso: joelhos afundam */
  tL=lerp(tL,-0.7,air); tR=lerp(tR,-0.2,air); kL=lerp(kL,1.1,air); kR=lerp(kR,0.75,air);
  const land=Math.sin(Math.min(1,SVTP.land)*Math.PI)*SVTP.land; tL-=land*0.45; tR-=land*0.45; kL+=land*0.9; kR+=land*0.9;
  /* passo de lado: abre um pouco a perna */
  const abd=side*0.16*amp*(1-run);
  if(rp.legL){ rp.legL.rotation.x=J('tL',tL,30); rp.legL.rotation.z=J('aL',abd*Math.max(0,sL)+0.03,14); }
  if(rp.legR){ rp.legR.rotation.x=J('tR',tR,30); rp.legR.rotation.z=J('aR',-abd*Math.max(0,-sL)-0.03,14); }
  if(rp.kneeL) rp.kneeL.rotation.x=J('kL',kL,30); if(rp.kneeR) rp.kneeR.rotation.x=J('kR',kR,30);
  /* quadril: torção para o passo, sobe e desce, balança de lado, rola com o passo */
  const s2=Math.cos(ph*2), bobW=0.022*s2-0.008, bobR=-0.055*s2+0.012, bob=lerp(bobW,bobR,run)*amp;
  const idleB=Math.sin(rp.animT*1.7)*0.006*(1-mv);
  const body=parts.body, tw=SVTP.tw;
  body.rotation.y=tw; body.rotation.z=J('pr',Math.sin(ph)*0.05*amp*(1-run*0.4)+SVTP.roll,16); body.rotation.x=0;
  body.position.x=J('px',Math.sin(ph)*0.028*amp*(1-run*0.6)+Math.sin(rp.animT*0.55)*0.012*(1-mv),14);
  body.position.y=J('py',bob+idleB-cr*0.36-land*0.16,24); body.position.z=0;
  /* peito: volta para a mira, ombros contra o quadril, inclina na corrida/arrancada, segue um pouco o olhar */
  const counter=-Math.sin(ph)*lerp(0.1,0.22,run)*amp*(gun&&cmb?0.35:1);
  let look=svTpWrap(P.yaw-SVTP.F); if(cmb) look=0; look=clamp(look,-1.15,1.15);
  const chest=parts.chest; const lean=0.04*walk+lerp(0,0.32,run)*(1-ads)+cr*0.16+SVTP.lean+land*0.2;
  chest.rotation.set(J('cx',lean-pitch*(cmb?0.32:0.12),14),J('cy',-tw+counter+look*0.32,14),J('cz',-Math.sin(ph)*0.035*amp+SVTP.roll*0.5,14));
  const br=Math.sin(rp.animT*1.65)*0.009*(1-mv); chest.scale.set(1,1+br,1+br*0.5);
  /* cabeça: estabiliza (desfaz parte do balanço do peito) e olha para a câmera */
  parts.head.rotation.set(J('hx',-pitch*(cmb?0.55:0.4)-lean*0.75+ads*0.1,16),J('hy',-counter*0.8+look*0.62,12),J('hz',ads*0.14-SVTP.roll*0.4,12));
  /* braços */
  const aR=parts.armR, aL=parts.armL, fR=aR.userData.fo, fL=aL.userData.fo;
  const recoil=rp.recoilT>0?Math.sin(clamp(rp.recoilT/0.17,0,1)*Math.PI):0, knife=rp.knifeT>0?Math.sin(clamp(rp.knifeT/0.34,0,1)*Math.PI):0;
  if(rp.recoilT>0) rp.recoilT=Math.max(0,rp.recoilT-dt); if(rp.knifeT>0) rp.knifeT=Math.max(0,rp.knifeT-dt);
  const stepS=Math.sin(ph);
  if(gun){ /* com arma: mirando/combate = arma no olhar; livre correndo = atravessada no peito e balançando */
    const low=J('low',cmb?0:Math.max(run,0.35*walk*(1-ads)),8), gp=pitch*(1-low)*(cmb?1:0.5), sway=stepS*0.05*amp;
    const pivY=1.42-cr*0.36+bob*0.6, reach=lerp(0.46,0.36,ads)-recoil*0.05;
    rp.gunH.position.set(J('gx',lerp(0.12,0.06,ads)-low*0.08+sway*0.4,16),J('gy',pivY+Math.sin(gp)*reach+lerp(-0.04,0.1,ads)-low*0.2+Math.abs(stepS)*0.02*amp-lean*0.14,18),J('gz',Math.cos(gp)*reach-low*0.12+lean*0.5,16));
    rp.gunH.rotation.set(J('gr',-gp-recoil*0.25+low*0.75+sway*0.3,18),J('gyy',low*0.6,10),J('grz',low*0.6+sway,12));
    const armP=-gp*0.7;
    aR.rotation.set(J('rax',lerp(-1.3,-1.45,ads)+armP+recoil*0.35-knife*0.8+low*0.72+sway,18),0,J('raz',lerp(-0.12,-0.2,ads)-knife*0.35+low*0.25,14));
    aL.rotation.set(J('lax',lerp(-1.15,-1.35,ads)+armP+low*(0.6+stepS*0.12*amp),18),0,J('laz',lerp(0.55,0.62,ads)-low*0.2,14));
    if(fR) fR.rotation.set(J('rfx',lerp(-0.3,-0.55,ads)-recoil*0.4-knife*0.5-low*0.6,18),0,0); if(fL) fL.rotation.set(J('lfx',lerp(-0.55,-0.75,ads)-low*0.5,18),0,0); }
  else { /* sem arma de fogo: braços batem opostos às pernas; correndo, cotovelo a 90° */
    const swW=0.42*stepS*amp*dir, swR=0.95*stepS*amp*dir, sw=lerp(swW,swR,run), knifeA=rp.w==='knife'?1:0;
    aL.rotation.set(J('lax',sw*1.0+0.05-cr*0.2,20),0,J('laz',-0.1-0.12*run,14)); aR.rotation.set(J('rax',-sw*1.0+0.05-knife*1.1-cr*0.2-knifeA*0.25,20),0,J('raz',0.1+0.12*run-knife*0.3,14));
    if(fL) fL.rotation.set(J('lfx',-lerp(0.22,1.45,run)-Math.max(0,sw)*0.35,18),0,0); if(fR) fR.rotation.set(J('rfx',-lerp(0.22,1.45,run)-Math.max(0,-sw)*0.35-knife*0.6-knifeA*0.6,18),0,0);
    if(rp.gunH) rp.gunH.position.set(0.12,1.0+bob,0.35); }
  if(gun) try{ svTpGunIK(rp,dt,cr); }catch(e){}
  try{ skirtFit(parts); }catch(e){} }
/* mãos na arma: a mão direita fecha na empunhadura e a esquerda no guarda-mão (IK de dois ossos com o cotovelo para baixo e
   para fora). Se a empunhadura fica longe do ombro, a arma vem para perto do corpo em vez de flutuar na frente */
const SVTPV={a:new THREE.Vector3(),b:new THREE.Vector3(),c:new THREE.Vector3(),d:new THREE.Vector3(),e:new THREE.Vector3(),m:new THREE.Matrix4(),n:new THREE.Matrix4(),q:new THREE.Quaternion()};
function svTpGrip(rp){ const k=rp.w+':'+(rp.gunH.children.length); if(rp._svGK===k&&rp._svG) return rp._svG; rp._svGK=k;
  const h=rp.gunH; h.updateMatrixWorld(true); const inv=SVTPV.n.copy(h.matrixWorld).invert(), M=SVTPV.m, v=SVTPV.a, P=[];
  h.traverse(o=>{ if(!o.isMesh||!o.geometry||!o.geometry.attributes.position) return; M.multiplyMatrices(inv,o.matrixWorld); const pos=o.geometry.attributes.position, st=Math.max(1,Math.floor(pos.count/1500));
    for(let i=0;i<pos.count;i+=st){ v.fromBufferAttribute(pos,i).applyMatrix4(M); P.push(v.x,v.y,v.z); } });
  if(P.length<9){ rp._svG=null; return null; }
  let z0=1e9,z1=-1e9,y0=1e9,y1=-1e9,xs=0; for(let i=0;i<P.length;i+=3){ z0=Math.min(z0,P[i+2]); z1=Math.max(z1,P[i+2]); y0=Math.min(y0,P[i+1]); y1=Math.max(y1,P[i+1]); xs+=P[i]; }
  const L=z1-z0, H=y1-y0, cx=xs/(P.length/3);
  /* empunhadura: o que desce mais na metade de trás (a frente da arma é +z) */
  let gy=1e9, gz=0, gn=0; const zr=z0+L*0.5; for(let i=0;i<P.length;i+=3) if(P[i+2]<zr&&P[i+1]<gy) gy=P[i+1];
  const yTop=gy+H*0.5; for(let i=0;i<P.length;i+=3) if(P[i+2]<zr&&P[i+1]<gy+H*0.3){ gz+=P[i+2]; gn++; } gz=gn?gz/gn:z0+L*0.25;
  const R=[cx,Math.min(yTop,gy+H*0.55),gz];
  let Lp; if(L<0.34) Lp=[cx-0.035,R[1]-0.01,R[2]+0.01]; else { const zf=z0+L*0.66; let fy=1e9; for(let i=0;i<P.length;i+=3) if(Math.abs(P[i+2]-zf)<L*0.06&&P[i+1]<fy) fy=P[i+1]; Lp=[cx,(fy<1e8?fy:y0)+0.012,zf]; }
  rp._svG={R,L:Lp,len:L}; return rp._svG; }
function svTpIK(arm,T,pole,w){ if(w<=0.001) return; const fo=arm.userData.fo, hd=arm.userData.hand; if(!fo||!hd) return; const V=SVTPV;
  const par=arm.parent; par.updateMatrixWorld(true); const t=V.b.copy(T); par.worldToLocal(t); t.sub(arm.position);
  const pl=V.c.copy(pole).transformDirection(V.n.copy(par.matrixWorld).invert());
  /* ossos como estão no boneco (o Sargento 3D não tem o braço exatamente em -y): cotovelo dobra no x do antebraço */
  const a1=fo.position, a2=hd.position, l1=a1.length(), l2=a2.length(); const d=clamp(t.length(),Math.abs(l1-l2)+0.02,(l1+l2)*0.995);
  const E=(bd)=>V.d.copy(a2).applyAxisAngle(SVTPX,-bd).add(a1); let lo=0, hi=2.7; for(let i=0;i<22;i++){ const m=(lo+hi)/2; if(E(m).length()>d) lo=m; else hi=m; } const bend=(lo+hi)/2;
  const u=E(bend).clone().normalize(); const pe=a1.clone().sub(u.clone().multiplyScalar(a1.dot(u))); if(pe.lengthSq()<1e-8) pe.set(0,0,1); pe.normalize();
  const U=t.normalize(); const Pp=pl.sub(U.clone().multiplyScalar(pl.dot(U))); if(Pp.lengthSq()<1e-6) Pp.set(0,-1,0); Pp.normalize();
  const A=new THREE.Matrix4().makeBasis(u,pe,u.clone().cross(pe)), B=new THREE.Matrix4().makeBasis(U,Pp,U.clone().cross(Pp));
  const q=V.q.setFromRotationMatrix(B.multiply(A.transpose()));
  if(w>=0.999){ arm.quaternion.copy(q); fo.rotation.set(-bend,0,0); } else { arm.quaternion.slerp(q,w); fo.rotation.set(lerp(fo.rotation.x,-bend,w),fo.rotation.y*(1-w),fo.rotation.z*(1-w)); } }
const SVTPX=new THREE.Vector3(1,0,0);
/* palma da mão de verdade: no Sargento 3D é o osso da mão (entre o pulso e o dedo do meio); no boneco simples, um pouco abaixo do pulso */
function svTpPalm(rp,arm,out){ const parts=rp.parts, hd=arm.userData.hand;
  if(parts.mxBones){ let H=arm.userData._svB; if(H===undefined){ H=null; const hw=hd.getWorldPosition(new THREE.Vector3()); let bw=null,bd=1e9,bm=null,bmd=1e9; const v=new THREE.Vector3();
      for(const b of parts.mxBones){ b.getWorldPosition(v); const dd=v.distanceTo(hw); if(/Hand$/.test(b.name)&&dd<bd){ bd=dd; bw=b; } }
      if(bw) for(const b of parts.mxBones){ if(!/HandMiddle1$/.test(b.name)) continue; let q=b.parent; while(q&&q!==bw) q=q.parent; if(q===bw){ b.getWorldPosition(v); const dd=v.distanceTo(hw); if(dd<bmd){ bmd=dd; bm=b; } } }
      if(bw) H={w:bw,m:bm}; arm.userData._svB=H; }
    if(H){ H.w.getWorldPosition(out); if(H.m){ const m=H.m.getWorldPosition(new THREE.Vector3()); out.lerp(m,0.55); } return out; } }
  return hd.localToWorld(out.set(0,-0.055,0.01)); }
/* resolve, mede onde a palma ficou e corrige o alvo (o esqueleto do Sargento não é igual aos grupos do jogo) */
function svTpReach(rp,arm,T,pole,w){ const tt=T.clone(), pm=new THREE.Vector3();
  for(let it=0;it<3;it++){ svTpIK(arm,tt,pole,w); rp.g.updateMatrixWorld(true); svTpPalm(rp,arm,pm); const er=T.clone().sub(pm); if(er.lengthSq()<1e-5) break; tt.addScaledVector(er,0.9); } }
function svTpGunIK(rp,dt,cr){ const G=svTpGrip(rp); if(!G) return; const V=SVTPV, parts=rp.parts, aR=parts.armR, aL=parts.armL;
  const w=1-clamp((rp.knifeT||0)/0.1,0,1); if(w<=0) return;
  rp.g.updateMatrixWorld(true);
  const gr=new THREE.Vector3(G.R[0],G.R[1],G.R[2]); rp.gunH.localToWorld(gr);
  /* ombro direito no mundo e alcance: puxa a arma para perto do corpo se precisar */
  const sh=new THREE.Vector3(); aR.getWorldPosition(sh); const fo=aR.userData.fo, hd=aR.userData.hand, reach=(fo.position.length()+hd.position.length())*0.92;
  const dv=gr.clone().sub(sh), dl=dv.length(); if(dl>reach){ const ws=rp.g.getWorldScale(new THREE.Vector3()).x||1, pull=(dl-reach)/ws; const loc=dv.transformDirection(SVTPV.n.copy(rp.g.matrixWorld).invert()).multiplyScalar(pull); rp.gunH.position.sub(loc); rp.gunH.updateMatrixWorld(true); gr.set(G.R[0],G.R[1],G.R[2]); rp.gunH.localToWorld(gr); }
  /* cotovelos: para baixo e para fora */
  const side=new THREE.Vector3(1,0,0).transformDirection(rp.g.matrixWorld), back=new THREE.Vector3(0,0,-1).transformDirection(rp.g.matrixWorld);
  const sx=Math.sign(aR.position.x)||1;
  const poleR=new THREE.Vector3(0,-1,0).addScaledVector(side,0.75*sx).addScaledVector(back,0.25), poleL=new THREE.Vector3(0,-1,0).addScaledVector(side,-0.55*sx).addScaledVector(back,0.2);
  if(aR.userData.hand) aR.userData.hand.rotation.set(0.1,0,0); if(aL.userData.hand) aL.userData.hand.rotation.set(0.25,0,0);
  svTpReach(rp,aR,gr,poleR,w);
  const gl=new THREE.Vector3(G.L[0],G.L[1],G.L[2]); rp.gunH.localToWorld(gl); svTpReach(rp,aL,gl,poleL,w*(Wp.reloading?0.35:1)); }
/* o 90 chama tpsBody todo quadro: passa a ser este */
{ const b0=tpsBody; tpsBody=function(dt){ if(!SVTP.on) return b0.apply(this,arguments); return svTpBody(dt); }; }
{ const a0=animAvatar; animAvatar=function(rp,dt){ if(SVTP.on&&CUR==='surv'&&typeof TPS!=='undefined'&&rp===TPS.rp){ svTpAnim(rp,dt||0.016); try{ svAnAvatar(rp,dt||0.016); }catch(e){} try{ svKkAvatar(rp,dt||0.016); }catch(e){} return; } return a0.apply(this,arguments); }; }
/* desligar volta o corpo para a pose do jogo */
function svTpReset(){ const rp=typeof TPS!=='undefined'&&TPS.rp; SVTP.J={}; SVTP.F=null; SVTP.ox=null; if(rp&&rp.parts){ rp.parts.body.rotation.set(0,0,0); rp.parts.body.position.set(0,0,0); if(rp.legL) rp.legL.rotation.z=0; if(rp.legR) rp.legR.rotation.z=0; } }
v9On('reset',()=>{ try{ svTpReset(); }catch(e){} });
CMDS.sv_tps2={d:'sv_tps2 [0|1] · animação nova da terceira pessoa (corpo vira para onde anda, diagonal, corrida)',f:a=>{ if(a&&a[0]!=null) SVTP.on=a[0]!=='0'; else SVTP.on=!SVTP.on; svTpReset(); try{ localStorage.setItem('bdm_sv_tps2',SVTP.on?'1':'0'); }catch(e){} cprint('terceira pessoa nova: '+(SVTP.on?'ligada':'desligada')); }};
/* mira do meio: em primeira pessoa some ao mirar (mira-se pela arma); na terceira pessoa fica, mais fechada */
{ const s0=setCross; setCross=function(gap,op){ if(CUR==='surv'&&typeof tpsLive==='function'&&tpsLive()&&!P.down){ op=1; gap=Math.max(2,Math.round(gap*(1-0.55*(P.ads||0)))); } return s0.call(this,gap,op); }; }
