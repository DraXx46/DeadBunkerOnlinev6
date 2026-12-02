/* ================= v9 · SOBREVIVÊNCIA · TERCEIRA PESSOA =================
   · O (ou F5) alterna entre primeira e terceira pessoa na Sobrevivência; a escolha fica salva
   · câmera sobre o ombro direito, perto (1,55 m, da cintura para cima); mirando (0,78 m) (botão direito) ela chega mais perto. Encosta nas paredes em vez de
     atravessá-las (rayWall). O olhar e a mira continuam os mesmos: o centro da tela é para onde o tiro vai
   · o corpo é o mesmo avatar dos parceiros no online (makeAvatar + animAvatar): anda, corre, agacha, pula, mira, atira e soca
   · a arma e as mãos da primeira pessoa somem enquanto a terceira pessoa está ligada */
const TPS={on:false,rp:null,dist:0,w:undefined,vm:null,sh:1};
try{ TPS.on=localStorage.getItem('bdm_sv_tps')==='1'; }catch(e){}
function tpsLive(){ return TPS.on&&CUR==='surv'&&(G.state==='playing'||G.state==='paused')&&!P.down; }
function tpsAvatar(){ if(TPS.rp) return TPS.rp; const rp=makeAvatar('_tps'); rp.label.visible=false; rp.has=true; rp.x=P.pos.x; rp.z=P.pos.z; rp.yaw=P.yaw;
  try{ setAvatarBody(rp,'moreira',PROG.cv&&CHARS.moreira.vars[PROG.cv]?PROG.cv:varKeys('moreira')[0]); }catch(e){ console.warn('[Bunker] terceira pessoa: corpo',e); }
  rp.g.visible=false; TPS.rp=rp; return rp; }
function tpsGun(rp){ const s=curSlot&&curSlot(); const w=s&&!Wp.knifeOut?s.id:Wp.knifeOut?'knife':null;
  if(w===TPS.w) return; TPS.w=w; if(!w){ rp.gunH.visible=false; rp.w=null; return; } rp.gunH.visible=true; rp.w=w; rp.up=s?s.lvl|0:0; try{ setAvatarGun(rp); }catch(e){} }
// corpo: o mesmo cálculo do updateAvatars, alimentado pelo próprio jogador
function tpsBody(dt){ const on=tpsLive(); if(!TPS.rp&&!on) return; const rp=tpsAvatar(); rp.g.visible=on; if(!on) return;
  tpsGun(rp); const k=1-Math.exp(-dt*20); rp.x=P.pos.x; rp.z=P.pos.z; rp.yaw=angLerp(rp.yaw,P.yaw,k); rp.pitch=P.pitch; rp.ty=P.y;
  const move=clamp(P.moveAmt||0,0,1), sprint=!!P.sprinting, crouch=P.crouch>0.5?1:0;
  rp.walkT+=dt*(move>0.06?(sprint?10.5:7.2):0.8); rp.animT+=dt*(1.4+move*4.2);
  const bob=move>0.08?Math.abs(Math.sin(rp.walkT*2))*(sprint?0.055:0.035):Math.sin(rp.animT*1.6)*0.008;
  rp.crouchK=lerp(rp.crouchK||0,crouch,1-Math.exp(-dt*10)); rp.adsK=lerp(rp.adsK||0,P.ads||0,1-Math.exp(-dt*12)); rp.airK=lerp(rp.airK||0,P.y>0.05?1:0,1-Math.exp(-dt*12));
  const g=rp.g; g.position.set(rp.x,floorAt(rp.x,rp.z)+Math.max(0,P.y)-rp.crouchK*0.36+bob*(1-rp.crouchK*0.5),rp.z); g.rotation.y=rp.yaw+Math.PI; g.rotation.x=0;
  try{ animAvatar(rp,dt,move,sprint,crouch); }catch(e){} }
// o corpo reage ao tiro e ao golpe
v9On('fire',()=>{ if(tpsLive()&&TPS.rp) TPS.rp.recoilT=0.17; });
{ const a0=svAttack; svAttack=function(){ const before=SVH.cd; const r=a0.apply(this,arguments); if(tpsLive()&&TPS.rp&&SVH.cd>before) TPS.rp.knifeT=0.34; return r; }; }
{ const k0=knifeStrike; knifeStrike=function(){ if(tpsLive()&&TPS.rp) TPS.rp.knifeT=0.34; return k0.apply(this,arguments); }; }
v9On('always',dt=>{ try{ tpsBody(Math.min(0.05,dt||0.016)); }catch(e){ console.warn('[Bunker] terceira pessoa',e); } });
// câmera: depois que o jogo põe a câmera no olho (v9Cam roda logo antes de desenhar)
const _tpsO=new THREE.Vector3(), _tpsD=new THREE.Vector3(), _tpsR=new THREE.Vector3();
{ const c0=v9Cam; v9Cam=function(dt){ const r=c0.apply(this,arguments); (TPS.eye||(TPS.eye=new THREE.Vector3())).copy(camera.position); if(!tpsLive()||(typeof V9CAM!=='undefined'&&V9CAM.fn)){ TPS.dist=0; return r; }
    /* sobre o ombro (TPS.sh: 1 direito, -1 esquerdo, suave na troca; o AP muda com X); distância mostra o corpo inteiro andando */
    const shs=TPS.sh==null?1:TPS.sh, sg=shs<0?-1:1, ad=P.ads||0;
    /* perto do personagem (da cintura para cima, como no Arc Raiders); correndo afasta um pouco; mirando fica colado no ombro */
    const rn=(typeof SVTP!=='undefined'?SVTP.run||0:0)*(1-ad); TPS.rnK=lerp(TPS.rnK||0,rn,Math.min(1,dt*3));
    const want=lerp(1.55+TPS.rnK*0.3,0.78,ad), side=lerp(0.52,0.5,ad)*Math.abs(shs), up=lerp(0.12,0.05,ad);
    const cp=Math.cos(P.pitch), fx=-Math.sin(P.yaw)*cp, fy=Math.sin(P.pitch), fz=-Math.cos(P.yaw)*cp; const rx=Math.cos(P.yaw)*sg, rz=-Math.sin(P.yaw)*sg;
    _tpsO.copy(camera.position); _tpsO.y+=up;
    // ombro (para o lado) e depois para trás, parando antes de parede
    _tpsR.set(rx,0,rz); let s=side; try{ const t=rayWall(_tpsO,_tpsR,side+0.3); if(t<side+0.25) s=Math.max(0,t-0.25); }catch(e){} _tpsO.addScaledVector(_tpsR,s);
    _tpsD.set(-fx,-fy,-fz).normalize(); let d=want; try{ const t=rayWall(_tpsO,_tpsD,want+0.4); if(t<want+0.3) d=Math.max(0.3,t-0.3); }catch(e){}
    TPS.dist=TPS.dist?lerp(TPS.dist,d,d<TPS.dist?1:Math.min(1,dt*6)):d;
    camera.position.copy(_tpsO).addScaledVector(_tpsD,TPS.dist); if(camera.position.y<0.25) camera.position.y=0.25;
    try{ skyG.position.copy(camera.position); }catch(e){}
    return r; }; }
// sem arma e mãos da primeira pessoa
function tpsVm(){ const on=tpsLive(); if(on&&TPS.vm===null){ TPS.vm=!!CINEMA.noVm; CINEMA.noVm=true; } else if(!on&&TPS.vm!==null){ CINEMA.noVm=TPS.vm; TPS.vm=null; } }
v9On('always',()=>{ try{ tpsVm(); }catch(e){} });
function tpsToggle(){ TPS.on=!TPS.on; try{ localStorage.setItem('bdm_sv_tps',TPS.on?'1':'0'); }catch(e){} TPS.dist=0; TPS.w=undefined; tpsVm(); try{ Snd.ui('tick'); }catch(e){} toast(TPS.on?'Terceira pessoa (O volta para a primeira)':'Primeira pessoa'); }
addEventListener('keydown',e=>{ if(CUR!=='surv'||G.state!=='playing') return; if((typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)||(typeof SVI!=='undefined'&&SVI.open)||(typeof SVCR!=='undefined'&&SVCR.open)) return;
  if((e.code==='KeyO'||e.code==='F5')&&!e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); tpsToggle(); } },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyM'); KB_ACT.splice(i+1,0,['KeyO','Terceira pessoa (Sobrevivência)']); kbRender(); }catch(e){}
v9On('always',()=>{ const h=document.getElementById('svhint'); if(h&&CUR==='surv'&&!(h._sv>=3)){ h._sv=3; h.textContent='M · mapa   Tab · mochila   K · fabricar   O · câmera'; } });
CMDS.sv_camera={d:'sv_camera · alterna primeira/terceira pessoa na Sobrevivência (tecla O)',f:()=>{ tpsToggle(); cprint(TPS.on?'terceira pessoa':'primeira pessoa'); }};
