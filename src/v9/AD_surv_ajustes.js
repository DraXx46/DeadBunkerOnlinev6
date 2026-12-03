/* ================= v9 · SOBREVIVÊNCIA: CHUTE, PUNHOS, PESO, DESLIZAR E ZUMBIS MAIS RÁPIDOS (AD) =================
   · chute do Sargento (habilidade do Moreira na Sobrevivência): no lugar da investida com soco, um chute frontal. Mata com
     3 chutes (cada um tira ~34% da vida do zumbi), joga o zumbi uns 2 m para trás e deixa ele tonto (não morde logo depois),
     acerta até 3 na frente e arromba porta/peça se não tiver zumbi. A perna aparece na primeira pessoa (coxa, canela e bota),
     a câmera recua e avança, a arma abaixa; na terceira pessoa e no cooperativo o boneco chuta (código 14 nos bits 2–5 do V9NX).
     Recarga ~45 s (o tempo da habilidade anda mais devagar só aqui, então o anel da recarga continua certo)
   · tecla 3 (e 4, e "corpo a corpo" da roda) com arma de fogo: guarda a arma e puxa os punhos (ou a arma branca equipada).
     1, 2 ou a troca rápida voltam para a arma. SVH.fists: o svUnarmed do 87 passa a valer e o jogo para de desenhar e atirar
   · peso: tudo o que carrega (mochila, armas, arma branca, a própria mochila) contra a carga que aguenta (depende da mochila).
     Até metade: normal; daí para cima anda mais devagar e o fôlego gasta mais rápido e volta mais devagar. Passou da carga:
     bem lento. Barra PESO no inventário e aviso perto do fôlego
   · deslizar: na Sobrevivência gasta muito fôlego (precisa de 1/3 da barra) e não dá para pular no meio
   · zumbis: caçando, correm só um pouco mais devagar que o jogador correndo; alguns (depende do perfil da campanha) um pouco
     mais rápidos. Andando à toa ou investigando, o passo de antes. Brutos continuam lentos */
const SVKK={t:-1,T:0.62,hitAt:0.2,hit:false,g:null,th:null,sh:null,ft:null,cam:0,camR:0,dip:0,lunge:0,fx:0,fz:0};
const SVKKK=[[0,0.2,0.3],[0.12,1.35,1.95],[0.2,1.82,0.08],[0.34,1.76,0.14],[0.48,1.2,1.5],[0.62,0.2,0.4]];   /* [tempo, coxa, joelho] */
function svKkSm(x){ x=clamp(x,0,1); return x*x*(3-2*x); }
function svKkPose(t){ const K=SVKKK; if(t<=K[0][0]) return [K[0][1],K[0][2]]; for(let i=1;i<K.length;i++) if(t<=K[i][0]){ const a=K[i-1], b=K[i], u=svKkSm((t-a[0])/(b[0]-a[0])); return [lerp(a[1],b[1],u),lerp(a[2],b[2],u)]; }
  const L=K[K.length-1]; return [L[1],L[2]]; }
function svKkBuild(){ if(SVKK.g) return SVKK.g; const g=new THREE.Group();
  const pants=new THREE.MeshLambertMaterial({color:0x5c6648,emissive:0x141810}), dark=new THREE.MeshLambertMaterial({color:0x2a2622,emissive:0x0a0908}), boot=VMKNUCK.clone(); boot.color=new THREE.Color(0x8a6a4c); boot.emissive=new THREE.Color(0x1a120a);
  /* coxa com pivô no quadril, canela com pivô no joelho, pé com pivô no tornozelo; em repouso a perna aponta para baixo (-y) e o pé para a frente (-z) */
  const th=new THREE.Group(), sh=new THREE.Group(), ft=new THREE.Group();
  const tm=new THREE.Mesh(new THREE.CylinderGeometry(0.088,0.074,0.5,12),pants); tm.position.y=-0.25; th.add(tm);
  const kn=new THREE.Mesh(new THREE.SphereGeometry(0.074,12,8),pants); kn.position.y=-0.5; th.add(kn);
  sh.position.y=-0.5; th.add(sh);
  const sm=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.058,0.36,12),pants); sm.position.y=-0.18; sh.add(sm);
  const fold=new THREE.Mesh(new THREE.TorusGeometry(0.061,0.012,6,14),pants); fold.rotation.x=Math.PI/2; fold.position.y=-0.33; sh.add(fold);   /* barra da calça dobrada em cima da bota */
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(0.063,0.06,0.15,12),boot); cuff.position.y=-0.405; sh.add(cuff);
  ft.position.y=-0.48; sh.add(ft);
  const fb=new THREE.Mesh(new THREE.BoxGeometry(0.112,0.1,0.27),boot); fb.position.set(0,-0.045,-0.075); ft.add(fb);
  const toe=new THREE.Mesh(new THREE.SphereGeometry(0.058,12,8),boot); toe.scale.set(0.98,0.82,1.05); toe.position.set(0,-0.055,-0.205); ft.add(toe);
  const so=new THREE.Mesh(new THREE.BoxGeometry(0.122,0.032,0.31),dark); so.position.set(0,-0.106,-0.085); ft.add(so);
  const heel=new THREE.Mesh(new THREE.BoxGeometry(0.118,0.045,0.07),dark); heel.position.set(0,-0.1,0.04); ft.add(heel);
  for(let i=0;i<4;i++){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.008,0.01),dark); l.position.set(0,0.006-i*0.004,-0.03-i*0.034); l.rotation.x=-0.25; ft.add(l); }   /* cadarço */
  th.add(sh); g.add(th); g.position.set(0.12,-0.49,0.25); g.rotation.y=-0.14; g.visible=false;
  g.traverse(o=>{ if(o.isMesh){ o.frustumCulled=false; o.renderOrder=3; } });
  vmScene.add(g); SVKK.g=g; SVKK.th=th; SVKK.sh=sh; SVKK.ft=ft; return g; }
function svKkStart(){ svKkBuild(); SVKK.t=0; SVKK.hit=false; SVKK.fx=-Math.sin(P.yaw); SVKK.fz=-Math.cos(P.yaw); SPRINT.on=false; SPRINT.raise=0.3;
  try{ Snd.sample('knife_whoosh',{vol:0.55,rate:0.5,prio:1}); Snd.sample('cloth',{vol:0.4,rate:0.8}); }catch(e){}
  try{ const o=Snd.out(0.5,0,0.12,null); if(o){ const t=Snd.now; Snd.burstTo(o,{t,type:'bandpass',freq:700,q:0.7,dur:0.22,gain:0.3,attack:0.03}); } }catch(e){}
  try{ voxSay('a',true); }catch(e){} }
function svKkHit(){ const C=AB_CFG.moreira; let n=0, kill=false; const near=abNear(2.25,0.42).slice(0,3);
  for(const [z,d] of near){ const dx=z.pos.x-P.pos.x, dz=z.pos.z-P.pos.z, l=Math.hypot(dx,dz)||1, mh=z.maxHp||G.zhp||300, big=z.kind==='brute'||(typeof isBossZ==='function'&&isBossZ(z));
    const dmg=mh*0.34+1; zHitReact(z,dx,dz,120,'body','kick');
    if(NET.mode!=='client'){ const f=(big?7:17)*(n?0.8:1); z.kbx=dx/l*f; z.kbz=dz/l*f; z.stagT=Math.max(z.stagT||0,big?0.7:1.5); z.attackT=0; z.hitDone=false; z.svIdle=false; }
    if(applyHit(z,dmg,'body','gun',new THREE.Vector3(z.pos.x,zy(z)+1.0,z.pos.z))) kill=true; n++;
    try{ emit('dust',z.pos.x-dx/l*0.3,1.0,z.pos.z-dz/l*0.3,6,2.4,0.5); }catch(e){} }
  if(n){ hitmarker(kill); shake(0.28); try{ shotShake(0.45); padRumble(0.8,0.6,160); }catch(e){}
    try{ Snd.sample('hit_punch',{vol:1,rate:0.55,prio:1}); const o=Snd.out(0.8,0,0.1,null); if(o){ const t=Snd.now; Snd.burstTo(o,{t,type:'lowpass',freq:260,dur:0.18,gain:0.6,attack:0.004}); Snd.oscTo(o,{t,freq:95,freqEnd:48,dur:0.16,gain:0.45,type:'sine',attack:0.004}); } }catch(e){} return; }
  /* sem zumbi: porta ou peça na frente leva o chute */
  let hitP=false; try{ hitP=typeof svHitPiece==='function'&&svHitPiece(95); }catch(e){}
  if(hitP){ shake(0.22); try{ Snd.sample('wood_break',{vol:0.55,rate:1.2}); }catch(e){} return; }
  try{ camera.getWorldDirection(_d); const t=rayWall(camera.position,_d,1.6); if(t<1.5){ shake(0.15); Snd.impact('wood',P.pos.x,P.pos.z,0.6); } }catch(e){} }
function svKkFrame(dt){ if(SVKK.t<0) return; if(P.down||G.state!=='playing'&&G.state!=='paused'){ svKkEnd(); return; } if(G.state!=='playing') return;
  SVKK.t+=dt; const t=SVKK.t;
  /* passo para a frente no chute (com colisão) */
  if(t>0.08&&t<0.22){ const st=dt*2.6; P.pos.x+=SVKK.fx*st; P.pos.z+=SVKK.fz*st; try{ collide(P.pos,0.36,solidIn,true); }catch(e){} }
  if(!SVKK.hit&&t>=SVKK.hitAt){ SVKK.hit=true; try{ svKkHit(); }catch(e){ console.warn('[Bunker] chute',e); } }
  if(t>=SVKK.T){ svKkEnd(); return; }
  /* câmera: inclina para trás na preparação, desce no impacto */
  const prep=svKkSm(t/0.12)*(1-svKkSm((t-0.12)/0.08)), imp=svKkSm((t-0.14)/0.07)*(1-svKkSm((t-0.3)/0.25));
  SVKK.cam=prep*0.045-imp*0.06; SVKK.camR=-prep*0.03+imp*0.02; SVKK.dip=svKkSm(t/0.1)*(1-svKkSm((t-0.38)/0.22)); }
function svKkEnd(){ SVKK.t=-1; SVKK.cam=0; SVKK.camR=0; SVKK.dip=0; if(SVKK.g) SVKK.g.visible=false; }
/* perna na primeira pessoa */
function svKkVm(){ const g=SVKK.g; if(!g) return; const tps=typeof tpsLive==='function'&&tpsLive(); if(SVKK.t<0||tps){ g.visible=false; return; }
  const [a,b]=svKkPose(SVKK.t); g.visible=true; SVKK.th.rotation.x=a; SVKK.sh.rotation.x=-b; SVKK.ft.rotation.x=-0.5-0.75*svKkSm((SVKK.t-0.13)/0.08);   /* pé esticado: o bico aponta para a frente e a sola bate no zumbi */ }
v9On('frame',dt=>{ if(CUR!=='surv'){ if(SVKK.t>=0) svKkEnd(); return; } try{ svKkFrame(Math.min(dt||0.016,0.05)); svKkVm(); }catch(e){ console.warn('[Bunker] chute',e); svKkEnd(); } });
V9VM.push(()=>{ if(CUR!=='surv'||SVKK.dip<0.01) return; const k=SVKK.dip; vmRoot.position.x-=0.035*k; vmRoot.position.y-=0.08*k; vmRoot.rotation.z+=0.22*k; vmRoot.rotation.x+=0.1*k; });
{ const c0=v9Cam; v9Cam=function(){ const r=c0.apply(this,arguments); if(CUR==='surv'&&(SVKK.cam||SVKK.camR)&&!(typeof tpsLive==='function'&&tpsLive())){ camera.rotation.x+=SVKK.cam; camera.rotation.z+=SVKK.camR; } return r; }; }
/* a habilidade do Moreira vira o chute */
{ const a0=abUse; abUse=function(){ if(CUR!=='surv'||abc()!=='moreira') return a0.apply(this,arguments);
    /* na Sobrevivência o Sargento é obrigatório (82 svCharOn): o chute vale mesmo com o personagem ainda bloqueado no progresso */
    if(P.down||AB.cd>0||AB.act>0||SVKK.t>=0||(typeof SVU!=='undefined'&&SVU.it)||(typeof SVI!=='undefined'&&SVI.open)||(typeof SVV!=='undefined'&&SVV.on)){ try{ Snd.abil('deny'); }catch(e){} return; }
    AB.cd=Math.min(AB_CFG.moreira.cd,25); AB.dash=0; svKkStart();
    try{ abSend('shove',P.pos.x,P.pos.z); }catch(e){} try{ pgOnUse('a'); }catch(e){} try{ svNoise(P.pos.x,P.pos.z,14); }catch(e){} }; }
/* recarga mais longa só na Sobrevivência: 25 s viram ~45 s */
v9On('frame',dt=>{ if(CUR==='surv'&&G.state==='playing'&&AB.cd>0&&abc()==='moreira') AB.cd+=Math.min(dt||0.016,0.1)*0.444; });
v9On('reset',()=>svKkEnd());
/* terceira pessoa e parceiros: o boneco chuta */
v9On('frame',()=>{ if(CUR==='surv'&&NET.mode&&SVKK.t>=0) V9NX=(V9NX&~60)|(14<<2); });
function svKkAvatar(rp,dt){ if(CUR!=='surv'||!rp||!rp.parts) return; const mine=typeof TPS!=='undefined'&&rp===TPS.rp&&rp.peer==='_tps'; let t=-1;
  if(mine) t=SVKK.t; else { const on=(((rp.v9x|0)>>2)&15)===14; if(on){ rp.svKt=rp.svKt==null?0:rp.svKt+dt; t=rp.svKt; } else rp.svKt=null; }
  if(mine&&SVH.fists&&rp.gunH) rp.gunH.visible=false;
  if(t<0||t>SVKK.T) return; const [a,b]=svKkPose(t), k=svKkSm(t/0.08)*(1-svKkSm((t-0.5)/0.12));
  if(rp.legR) rp.legR.rotation.x=lerp(rp.legR.rotation.x,-a*0.92,k); if(rp.kneeR) rp.kneeR.rotation.x=lerp(rp.kneeR.rotation.x,b,k);
  if(rp.legL) rp.legL.rotation.x=lerp(rp.legL.rotation.x,0.12,k); if(rp.kneeL) rp.kneeL.rotation.x=lerp(rp.kneeL.rotation.x,0.25,k);
  const P2=rp.parts; if(P2.chest) P2.chest.rotation.x-=0.3*k; if(P2.armL){ P2.armL.rotation.x=lerp(P2.armL.rotation.x,-0.9,k); P2.armL.rotation.z=lerp(P2.armL.rotation.z,0.7,k); } }
{ const a0=animAvatar; animAvatar=function(rp,dt){ const r=a0.apply(this,arguments); try{ svKkAvatar(rp,dt||0.016); }catch(e){} return r; }; }

/* ---------------- punhos com arma de fogo (tecla 3) ---------------- */
SVH.fists=false; SVH.nInv=0;
function svFists(on){ if(CUR!=='surv') return; on=!!on&&Wp.inv.length>0; if(on===SVH.fists) return; SVH.fists=on; Wp.knifeOut=false; Wp.kAct=null; Wp.reloading=false; IN.ads=false; Wp.scoped=false;
  if(on){ try{ if(RIG.root) RIG.root.visible=false; }catch(e){} SVH.cd=0; try{ Snd.place(); }catch(e){} toast(SVB.melee?SVMEL[SVB.melee.id].n+' na mão · 1 ou 2 volta para a arma':'Punhos · 1 ou 2 volta para a arma'); }
  else { Wp.swapT=0.45; try{ setGunModel(); }catch(e){} try{ if(typeof vmRoot!=='undefined') vmRoot.visible=true; }catch(e){} if(HFX.on&&HQS.q&&HQS.q.sv){ HFX.on=false; if(HFX.g) HFX.g.visible=false; try{ hqProp('R',null); }catch(e){} } }
  try{ hudAmmo(); }catch(e){} }
{ const u0=svUnarmed; svUnarmed=function(){ return u0.apply(this,arguments)||(CUR==='surv'&&SVH.fists&&Wp.inv.length>0); }; }
{ const d0=drawKnife; drawKnife=function(){ if(CUR==='surv'&&Wp.inv.length){ if(!SVH.fists) svFists(true); return; } return d0.apply(this,arguments); }; }
{ const s0=switchTo; switchTo=function(i){ if(CUR==='surv'&&SVH.fists){ if(!Wp.inv[i]) return; const same=i===Wp.cur; svFists(false); if(same) return; } return s0.apply(this,arguments); }; }
{ const w0=updateWeapons; updateWeapons=function(dt){ if(CUR==='surv'&&SVH.fists){ const E=IN.edges;
      if(E.has('slot0')&&Wp.inv[0]) switchTo(0); else if(E.has('slot1')&&Wp.inv[1]) switchTo(1); else if(E.has('swap')) svFists(false);
      if(SVH.fists){ Wp.scoped=false; try{ worldFlash.intensity=Math.max(0,worldFlash.intensity-dt*40); }catch(e){} return; } }
    return w0.apply(this,arguments); }; }
{ const v0=updateViewmodel; updateViewmodel=function(dt){ if(CUR==='surv'&&SVH.fists){ try{ dropsFrame(dt); }catch(e){} try{ if(RIG.root) RIG.root.visible=false; }catch(e){}
      /* a arma de fogo parava de ser atualizada e ficava congelada na tela: some enquanto os punhos estão fora */
      try{ if(gunModel&&gunModel.visible){ gunModel.visible=false; gunModel.userData.svFh=1; } }catch(e){} return; }
    try{ if(gunModel&&gunModel.userData.svFh){ gunModel.visible=true; delete gunModel.userData.svFh; } }catch(e){}
    return v0.apply(this,arguments); }; }
{ const f0=fire; fire=function(){ if(CUR==='surv'&&SVH.fists) return; return f0.apply(this,arguments); }; }
/* pegou arma nova: vai para ela; ficou sem arma de fogo: tira o modo */
v9On('frame',()=>{ if(CUR!=='surv'){ SVH.fists=false; return; } const n=Wp.inv.length; if(SVH.fists&&(n>SVH.nInv||!n)){ if(!n) SVH.fists=false; else svFists(false); } SVH.nInv=n; });
v9On('reset',()=>{ SVH.fists=false; });
{ const b0=svBegin; svBegin=function(){ SVH.fists=false; return b0.apply(this,arguments); }; }

/* ---------------- peso ---------------- */
const SVKG={kg:0,cap:12,r:0,k:1,warn:0,el:null};
function svLoadKg(){ let kg=0; try{ for(const it of SVB.items) kg+=svItKg(it); }catch(e){} if(SVB.melee&&SVMEL[SVB.melee.id]) kg+=SVMEL[SVB.melee.id].kg||1;
  for(const s of Wp.inv) kg+=SVWKG[s.id]||3; if(SVB.pack&&SVIT[SVB.pack]) kg+=SVIT[SVB.pack].kg||0; return kg; }
function svLoadCap(){ return 8+svSlots()*0.65; }
function svLoadTick(){ const kg=svLoadKg(), cap=svLoadCap(), r=kg/cap; SVKG.kg=kg; SVKG.cap=cap; SVKG.r=r;
  SVKG.k=r<=0.5?1:r<=1?1-0.2*(r-0.5)/0.5:Math.max(0.5,0.8-0.35*(r-1)); }
{ const s0=v9SpeedK; v9SpeedK=function(){ let k=s0.apply(this,arguments); if(CUR==='surv') k*=SVKG.k; return k; }; }
/* fôlego: o 27 já gastou/devolveu neste quadro; aqui só a diferença do peso (e o deslizar) */
v9On('always',dt=>{ if(CUR!=='surv'||G.state!=='playing') return; dt=Math.min(dt||0.016,0.1); const r=SVKG.r;
  if(SPRINT.on){ const m=r<=0.4?0:r<=1?1.3*(r-0.4)/0.6:1.3+2.2*Math.min(1,r-1); if(m>0) SPRINT.st=Math.max(0,SPRINT.st-dt/6.5*m); }
  else if(SPRINT.rest<=0&&SPRINT.st<1&&r>0.5){ const slow=Math.min(0.7,0.45*(r-0.5)/0.5+(r>1?0.25:0)); SPRINT.st=Math.max(0,SPRINT.st-dt/4*slow); } });
v9On('frame',()=>{ if(CUR!=='surv'){ if(SVKG.el) SVKG.el.style.opacity=0; return; } svLoadTick();
  if(!SVKG.el){ SVKG.el=v9El('div','sv-peso',''); document.body.appendChild(SVKG.el); }
  const r=SVKG.r, show=G.state==='playing'&&r>0.5, txt=r>1?'Sobrecarregado':'Pesado'; SVKG.el.style.opacity=show?1:0;
  if(show&&SVKG.el._t!==txt){ SVKG.el._t=txt; SVKG.el.textContent=txt+' · '+SVKG.kg.toFixed(1).replace('.',',')+' kg'; SVKG.el.classList.toggle('sv-over',r>1); }
  if(show&&r>1&&G.t>SVKG.warn){ SVKG.warn=G.t+60; toast('Carga demais: você anda devagar e cansa rápido. Largue alguma coisa.',{bad:true}); } });
v9Css(`.sv-peso{position:fixed;left:50%;bottom:93px;transform:translateX(-50%);font:11px "Special Elite",monospace;letter-spacing:.08em;color:#e0c27a;text-shadow:0 1px 2px #000;opacity:0;transition:opacity .4s;pointer-events:none;z-index:5}
.sv-peso.sv-over{color:#ff6a50}
#svinv .sv2st .sv2r.sv-kg span.sv-kgv{width:auto;white-space:nowrap}`);
{ const d0=svInvDraw; svInvDraw=function(){ const r=d0.apply(this,arguments); try{ const st=SVI.el&&SVI.el.querySelector('.sv2st'); if(st){ svLoadTick(); const p=Math.min(100,SVKG.r*100), col=SVKG.r>1?'#e0301f':SVKG.r>0.5?'#d09a3a':'#8a9a6a';
      const row=document.createElement('div'); row.className='sv2r sv-kg'; row.title='Até metade da carga: normal. Mais que isso: anda mais devagar e cansa mais rápido.';
      row.innerHTML=`<span>PESO</span><div class="sv2b"><i style="width:${p}%;background:${col}"></i></div><span class="sv-kgv">${SVKG.kg.toFixed(1).replace('.',',')} / ${Math.round(SVKG.cap)} kg</span>`;
      const w=st.querySelector('.sv2w'); st.insertBefore(row,w||null); } }catch(e){} return r; }; }

/* ---------------- deslizar: gasta fôlego e não pula ---------------- */
{ const c0=sldCan; sldCan=function(){ if(CUR==='surv'&&SPRINT.st<0.34) return false; return c0.apply(this,arguments); }; }
{ const s0=sldStart; sldStart=function(){ const r=s0.apply(this,arguments); if(r&&CUR==='surv'){ SPRINT.st=Math.max(0,SPRINT.st-0.3*(1+Math.max(0,SVKG.r-0.5))); SPRINT.rest=1.8; } return r; }; }
{ const j0=sldJump; sldJump=function(){ if(CUR==='surv') return; return j0.apply(this,arguments); }; }
{ const u0=updatePlayer; updatePlayer=function(dt){ if(CUR==='surv'&&SLD.on&&IN.edges) IN.edges.delete('jump'); return u0.apply(this,arguments); }; }

/* ---------------- zumbis caçando quase na velocidade do jogador ---------------- */
const SVZR={fast:{errantes:0.02,ouvido:0.02,sonambulos:0.008,enxame:0.035,arrombadores:0.02,noturnos:0.03}};
function svZRunRef(){ return BASE_SPD*1.55; }
v9On('frame',()=>{ if(CUR!=='surv'||NET.mode==='client'||G.state!=='playing') return; const pk=typeof SVZM!=='undefined'&&SVZM.prof?SVZM.prof.key||'':'', pf=SVZR.fast[pk]!=null?SVZR.fast[pk]:0.02;
  for(const z of zombies){ if(z.dead||z.kind==='dog') continue;
    if(z.svRun==null){ z.svB=z.speed||1.4; z.svR0=!!z.runner; const fast=Math.random()<pf; z.svFast=fast; z.svRun=fast?svZRunRef()*rand(0.97,1.0):BASE_SPD*rand(0.84,0.93)*(z.kind==='brute'?0.55:1)*(pk==='sonambulos'?0.9:1); }
    const hunt=z.state==='inside'&&!z.svIdle&&!z.svInv&&z.svH==null&&!z.crawl&&!z.limp;
    if(hunt){ z.speed=z.svRun; z.runner=z.svFast&&z.kind!=='brute'; } else { z.speed=Math.min(z.svB,BASE_SPD*0.62); z.runner=false; } } });
CMDS.sv_chute={d:'sv_chute · usa o chute do Sargento agora (sem recarga)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } AB.cd=0; AB.act=0; abUse(); }};
CMDS.sv_peso={d:'sv_peso · mostra o peso carregado e a carga da mochila',f:()=>{ svLoadTick(); cprint(`${SVKG.kg.toFixed(1)} kg de ${SVKG.cap.toFixed(1)} kg (${Math.round(SVKG.r*100)}%) · velocidade ×${SVKG.k.toFixed(2)}`); }};

/* ---------------- janelas: tiro de escopeta quebra na hora, outras armas precisam de uns tiros, soco corta a mão ----------------
   o A4 já quebra o vidro no golpe e no tiro (svZGlassBreak com who='jogador'); aqui o tiro comum só trinca até o 3º acerto
   (SVGW.hit por célula, volta a zero na campanha nova) e o soco sem nada na mão quebra mas tem 70% de chance de cortar */
const SVGW={hit:new Map(),melee:0,warn:0};
const SVGWSG=new Set(['db','trench','doom']);
{ const s0=svStrike; svStrike=function(){ SVGW.melee++; try{ return s0.apply(this,arguments); } finally{ SVGW.melee--; } }; }
{ const k0=knifeStrike; knifeStrike=function(){ SVGW.melee++; try{ return k0.apply(this,arguments); } finally{ SVGW.melee--; } }; }
function svGwCut(){ if(Math.random()>0.7) return; try{ SVW.wounds.push('arr'); svWoundHud(); }catch(e){} P.hp=Math.max(1,P.hp-6-Math.random()*6); P.lastHit=G.t;
  banner('Cortou a mão no vidro','Sangrando · use uma bandagem','red'); try{ Snd.hurt(); shake(0.2); vmBlood&&vmBlood(0.35); }catch(e){} }
{ const g0=svZGlassBreak; svZGlassBreak=function(k,x,z,who){ if(CUR!=='surv'||who!=='jogador'||SVZM.glass.has(k)) return g0.apply(this,arguments);
    if(SVGW.melee){ const fists=!SVB.melee; const r=g0.apply(this,arguments); if(r&&fists) svGwCut(); return r; }
    const s=curSlot(), sg=s&&SVGWSG.has(s.id), n=(SVGW.hit.get(k)||0)+1;
    if(!sg&&n<3){ SVGW.hit.set(k,n); try{ Snd.prio(()=>{ const o=Snd.out(0.6,0,0.15,null); if(!o) return; const t=Snd.now; Snd.burstTo(o,{t,type:'bandpass',freq:3800,q:4,dur:0.05,gain:0.5}); Snd.burstTo(o,{t:t+0.01,type:'highpass',freq:5000,dur:0.12,gain:0.18}); }); emit('glass',x,1.5,z,3,2,0.6,9); }catch(e){}
      if(G.t>SVGW.warn){ SVGW.warn=G.t+30; toast('O vidro trincou. Mais um tiro, ou um golpe, quebra.'); } return false; }
    SVGW.hit.delete(k); return g0.apply(this,arguments); }; }
{ const b0=svBegin; svBegin=function(){ SVGW.hit.clear(); return b0.apply(this,arguments); }; }
