/* ================= v9 · SOBREVIVÊNCIA · MÃOS, SOCOS E PULAR CERCAS =================
   · a campanha começa sem nada: sem arma, mochila vazia, só os punhos
   · sem arma de fogo na mão: clique (ou V/F) soca. Soco é fraco (zumbi aguenta ~15) e empurra um pouco; furtivo vale o triplo
   · com arma branca (taco, pé de cabra, facão, machado, os fabricados) e sem arma de fogo: a arma aparece na mão de verdade e o golpe
     usa o dano dela (com desgaste). Com arma de fogo na mão, V/F continua sendo a faca (com o dano da arma branca, como antes)
   · as mãos usam o mesmo sistema de coreografia das habilidades (42_abanim): só aparecem no jab (alternando as mãos); a arma branca fica na mão
   · cercas: o pulo passa por cima (perto de uma cerca o pulo sai um pouco mais alto). Os zumbis não pulam: dão a volta pelo portão */
const SVH={cd:0,side:0,hitAt:-1,hit:false,kind:'',idle:false};
const SVPUNCH={dmg:16,reach:1.45,dur:0.5};
/* soco: zumbi comum cai com 8 a 10 socos (fração da vida máxima); bruto/chefe aguenta o dobro */
function svPunchDmg(z){ const mh=z.maxHp||G.zhp||300, big=z.kind==='brute'||(typeof isBossZ==='function'&&isBossZ(z)); return mh*rand(0.101,0.124)*(big?0.5:1)+0.5; }
// ---------------- coreografias ----------------
{ const F=HFF, G_R=[0.12,-0.15,-0.31,-1.25,-0.2,0.35,F,1.1,0], G_L=[-0.12,-0.15,-0.31,-1.25,0.2,-0.35,F,1.1,0];
  const G_R2=[0.12,-0.142,-0.31,-1.25,-0.2,0.35,F,1.1,0], G_L2=[-0.12,-0.142,-0.31,-1.25,0.2,-0.35,F,1.1,0];
  HQ['svguarda.a']={sv:1,dur:3,fx:'none',R:[[0,G_R],[0.5,G_R2],[1,G_R]],L:[[0,G_L],[0.5,G_L2],[1,G_L]]};
  HQ['svsocoR.a']={sv:1,dur:SVPUNCH.dur,fx:'none',snd:[[0.2,'whoosh']],
    R:[[0,G_R],[0.22,[0.15,-0.22,-0.22,-1.35,-0.3,0.4,F,1.2,0]],[0.45,[0.03,-0.1,-0.62,-1.5,0,-0.3,F,1.2,0]],[0.58,[0.04,-0.11,-0.58,-1.5,0,-0.3,F,1.2,0]],[1,G_R]],
    L:[[0,G_L],[0.45,[-0.15,-0.3,-0.26,-1.25,0.2,-0.3,F,1.1,0]],[1,G_L]]};
  HQ['svsocoL.a']={sv:1,dur:SVPUNCH.dur,fx:'none',snd:[[0.2,'whoosh']],
    L:[[0,G_L],[0.22,[-0.15,-0.22,-0.22,-1.35,0.3,-0.4,F,1.2,0]],[0.45,[-0.03,-0.1,-0.62,-1.5,0,0.3,F,1.2,0]],[0.58,[-0.04,-0.11,-0.58,-1.5,0,0.3,F,1.2,0]],[1,G_L]],
    R:[[0,G_R],[0.45,[0.15,-0.3,-0.26,-1.25,-0.2,0.3,F,1.1,0]],[1,G_R]]};
  // arma branca: segura com a direita, apontando para cima e para a frente (respira de leve; idle não trava o E)
  const H_R=[0.14,-0.19,-0.32,-0.55,-0.25,0.45,F,1.2,0], H_R2=[0.14,-0.182,-0.32,-0.55,-0.25,0.45,F,1.2,0];
  HQ['svarma.a']={sv:1,idle:1,dur:3,fx:'none',R:[[0,H_R],[0.5,H_R2],[1,H_R]],L:[[0,null],[1,null]]};
  HQ['svguarda.a'].idle=1;
  /* golpes com antecipação (puxa e segura), batida rápida, acompanhamento e volta. Três estilos:
     · balanço (taco, cano, pé de cabra): alterna de cima-direita para baixo-esquerda e o revés
     · machadada (machado): ergue com as duas mãos por cima da cabeça e desce
     · talho (facão): rápido, na horizontal, alternando os lados */
  const k=(t,x,y,z,rx,ry,rz)=>[t,[x,y,z,rx,ry,rz,F,1.2,0]];
  HQ['svgolpe.a']={sv:1,dur:0.74,hit:0.5,fx:'none',snd:[[0.36,'whoosh']],
    R:[[0,H_R],k(0.2,0.24,-0.04,-0.2,0.25,-0.55,0.95),k(0.36,0.3,0.03,-0.15,0.62,-0.75,1.25),k(0.44,0.2,-0.02,-0.3,0.1,-0.3,0.6),k(0.52,-0.02,-0.15,-0.5,-0.95,0.4,-0.3),
       k(0.6,-0.2,-0.33,-0.38,-1.45,0.8,-0.85),k(0.76,-0.15,-0.31,-0.34,-1.25,0.55,-0.55),[1,H_R]],
    L:[[0,null],[0.18,null],k(0.3,-0.2,-0.3,-0.3,-1.1,0.3,-0.3),k(0.55,-0.24,-0.36,-0.28,-1.25,0.3,-0.35),[0.62,null],[1,null]]};
  HQ['svgolpe2.a']={sv:1,dur:0.74,hit:0.5,fx:'none',snd:[[0.36,'whoosh']],
    R:[[0,H_R],k(0.2,-0.1,-0.2,-0.22,-0.5,0.6,-0.7),k(0.36,-0.18,-0.12,-0.18,-0.25,0.95,-1.15),k(0.44,-0.1,-0.12,-0.32,-0.4,0.5,-0.6),k(0.52,0.08,-0.12,-0.52,-0.7,-0.3,0.55),
       k(0.6,0.3,-0.2,-0.36,-0.8,-0.85,1.1),k(0.76,0.24,-0.22,-0.34,-0.7,-0.6,0.85),[1,H_R]],
    L:[[0,null],[1,null]]};
  HQ['svmachado.a']={sv:1,dur:0.98,hit:0.53,fx:'none',snd:[[0.1,'breath'],[0.42,'whoosh']],
    R:[[0,H_R],k(0.22,0.12,0.02,-0.2,0.5,-0.2,0.35),k(0.38,0.06,0.15,-0.1,1.05,-0.1,0.2),k(0.44,0.06,0.17,-0.09,1.18,-0.08,0.18),k(0.5,0.04,0.0,-0.36,-0.2,0,0.12),
       k(0.56,0.02,-0.26,-0.52,-1.45,0.02,0.08),k(0.66,0.0,-0.36,-0.44,-1.75,0.05,0.05),k(0.82,0.06,-0.3,-0.38,-1.2,-0.1,0.25),[1,H_R]],
    L:[[0,null],[0.12,null],k(0.22,0.06,-0.08,-0.22,0.35,0.2,-0.3),k(0.38,0.0,0.05,-0.12,0.9,0.2,-0.25),k(0.44,0.0,0.07,-0.11,1.02,0.2,-0.22),k(0.5,-0.02,-0.09,-0.36,-0.3,0.1,-0.15),
       k(0.56,-0.03,-0.34,-0.5,-1.4,0.05,-0.1),k(0.66,-0.05,-0.42,-0.42,-1.7,0,-0.05),k(0.8,-0.12,-0.4,-0.36,-1.3,0.2,-0.3),[0.9,null],[1,null]]};
  HQ['svtalho.a']={sv:1,dur:0.52,hit:0.47,fx:'none',snd:[[0.3,'swish']],
    R:[[0,H_R],k(0.25,0.3,-0.1,-0.22,-0.35,-0.9,1.4),k(0.36,0.32,-0.08,-0.2,-0.3,-1.0,1.5),k(0.47,0.0,-0.14,-0.5,-0.55,0.1,1.45),k(0.58,-0.26,-0.2,-0.36,-0.6,0.9,1.4),[1,H_R]],
    L:[[0,null],[1,null]]};
  HQ['svtalho2.a']={sv:1,dur:0.52,hit:0.47,fx:'none',snd:[[0.3,'swish']],
    R:[[0,H_R],k(0.25,-0.2,-0.18,-0.24,-0.5,0.9,-1.4),k(0.36,-0.22,-0.17,-0.22,-0.45,1.0,-1.5),k(0.47,0.04,-0.14,-0.5,-0.55,-0.1,-1.45),k(0.58,0.3,-0.12,-0.36,-0.5,-0.9,-1.4),[1,H_R]],
    L:[[0,null],[1,null]]}; }
// objetos de mão para as armas brancas (cabo ao longo de +y a partir do punho)
function svPropMelee(id){ const k='sv_'+id; if(HPROP[k]) return k; const g=new THREE.Group(), Mt=(c,o)=>new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:30},o||{}));
  const cyl=(r0,r1,h,c,y,o)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,10),Mt(c,o)); m.position.y=y; g.add(m); return m; };
  const box=(w,h,d,c,x,y,z,o)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),Mt(c,o)); m.position.set(x,y,z); g.add(m); return m; };
  if(id==='taco'||id==='taco_pregos'){ cyl(0.012,0.012,0.12,0x2a1a10,0.0); cyl(0.034,0.014,0.5,0xb08050,0.3); if(id==='taco_pregos') for(let i=0;i<10;i++){ const n=box(0.004,0.004,0.05,0x9a9a9a,0,0.38+i*0.015,0,{shininess:100}); n.rotation.y=i*1.3; n.position.x=Math.cos(i*1.3)*0.02; n.position.z=Math.sin(i*1.3)*0.02; } }
  else if(id==='pe_de_cabra'){ cyl(0.008,0.008,0.6,0x8a1e18,0.25,{shininess:80}); const h=box(0.016,0.07,0.016,0x8a1e18,0,0.55,0.03); h.rotation.x=0.9; }
  else if(id==='facao'){ cyl(0.013,0.013,0.11,0x1e1e1e,0.0); box(0.06,0.012,0.02,0x2a2a2a,0,0.06,0); const b=box(0.045,0.38,0.004,0xc8ccd0,0,0.26,0,{shininess:140,specular:0xffffff}); b.rotation.y=Math.PI/2; }
  else if(id==='machado'){ cyl(0.014,0.016,0.55,0x9a6a3a,0.22); const hd=box(0.13,0.07,0.018,0xb0201a,0.05,0.47,0,{shininess:70}); box(0.025,0.08,0.02,0xb0201a,-0.035,0.47,0); hd.rotation.z=0.05; }
  else if(id==='cano'||id==='cano_m'){ cyl(0.016,0.016,0.55,0x6a6e70,0.22,{shininess:90}); cyl(0.018,0.018,0.12,0x2a2a2a,0.0); }
  else cyl(0.014,0.014,0.5,0x777777,0.2);
  g.position.set(0,0.01,-0.01); g.rotation.x=-0.35; HPROP[k]=g; return k; }
// os gestos desta lista não acendem luz nem soltam faíscas
{ const f0=hfxFrame; hfxFrame=function(dt){ const r=f0.apply(this,arguments); if(HQS.q&&HQS.q.sv&&HFX.light){ HFX.light.intensity=0; for(const p of HFX.parts){ p.s.visible=false; p.life=0; } } return r; }; }
function svUnarmed(){ return CUR==='surv'&&!Wp.inv.length; }
function svHandsPlay(key,prop){ hfxStart(key,false); if(prop) try{ hqProp('R',prop); }catch(e){} }

/* ---------------- golpe ---------------- */
function svStrike(){ if(SVH.wOnly) return false; /* só o mundo (árvore, parede, vidro): o golpe da arma de fogo já procurou zumbi */
  const M=SVB.melee?SVMEL[SVB.melee.id]:null; const reach=M?1.75+M.reach:SVPUNCH.reach;
  const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let best=null, bd=reach;
  for(const z of zlist()){ if(z.dead||z.predDead||z.state==='rise') continue; const dx=z.pos.x-P.pos.x, dz=z.pos.z-P.pos.z, d=Math.hypot(dx,dz); if(d<bd&&(dx*fx+dz*fz)/(d||1)>0.45){ best=z; bd=d; } }
  if(!best){ try{ Snd.sample('knife_whoosh',{vol:0.5,rate:M?0.8:1.25})||Snd.swing(); }catch(e){} return false; }
  let dmg=M?55*M.dmg:svPunchDmg(best); const sneak=best.svIdle; if(sneak) dmg*=3;
  const pt=new THREE.Vector3(best.pos.x,zy(best)+(best.crawl?0.3:1.35),best.pos.z), dx=best.pos.x-P.pos.x, dz=best.pos.z-P.pos.z, d=Math.hypot(dx,dz)||1;
  try{ M&&(M===SVMEL.facao||M===SVMEL.machado)?Snd.stab(true):Snd.sample('hit_punch',{vol:M?1:0.8,rate:M?0.75:1})||Snd.stab(false); }catch(e){}
  zHitReact(best,dx,dz,dmg*(M?0.6:2.2),'body','knife'); const killed=applyHit(best,dmg,'body','knife',pt); hitmarker(killed,false);
  if(!M&&!best.dead){ best.pos.x+=dx/d*0.35; best.pos.z+=dz/d*0.35; }   // soco não mata, mas empurra
  shake(M?0.14:0.08); try{ if(M) vmBlood&&vmBlood(0.25); }catch(e){}
  if(sneak&&killed) try{ popPoints('furtivo',true); }catch(e){}
  if(M&&SVB.melee){ SVB.melee.dur-=1; if(SVB.melee.dur<=0){ const n=M.n; SVB.melee=null; banner(n+' quebrou','Voltou para os punhos','red'); try{ Snd.sample('wood_break',{vol:0.9}); }catch(e){} } svHandsHud(); }
  return true; }
function svSwingStyle(id){ return id==='machado'?'svmachado':id==='facao'?'svtalho':'svgolpe'; }
function svAttack(){ if(SVH.cd>0||P.down||(typeof SVU!=='undefined'&&SVU.it)||(typeof SVI!=='undefined'&&SVI.open)) return; const M=SVB.melee?SVMEL[SVB.melee.id]:null;
  if(M){ const st=svSwingStyle(SVB.melee.id); SVH.side^=1; const key=st==='svmachado'?st:st+(SVH.side?'2':''), q=HQ[key+'.a'], tired=SVB.melee.dur<M.dur*0.25?1.08:1;
    SVH.cd=q.dur*tired; SVH.dur=q.dur; SVH.hitAt=q.dur*q.hit; SVH.style=st; SVH.back=!!SVH.side&&st!=='svmachado'; svHandsPlay(key,svPropMelee(SVB.melee.id)); }
  else { SVH.side^=1; SVH.cd=SVPUNCH.dur; SVH.dur=SVPUNCH.dur; SVH.hitAt=0.22; SVH.style='soco'; SVH.back=!!SVH.side; svHandsPlay(SVH.side?'svsocoL':'svsocoR'); }
  SVH.hit=false; SVH.t=0; SVH.idle=false; SVH.stop=0; }
// a arma parada na mão (idle) não conta como "ocupado": com ela dava para bater mas não para abrir nada com o E
{ const b0=busy; busy=function(){ if(CUR==='surv'&&HFX.on&&HQS.q&&HQS.q.idle&&!Wp.inv.length){ HFX.on=false; try{ return b0.apply(this,arguments); } finally{ HFX.on=true; } } return b0.apply(this,arguments); }; }
/* sensação do golpe: a câmera acompanha (inclina para o lado da puxada, dá um tranco para baixo na batida), a mão balança ao andar,
   e quando acerta o golpe "trava" por um instante (parada de impacto) */
function svSwingCam(){ if(CUR!=='surv'||G.state!=='playing'||!(SVH.cd>0)||!SVH.dur) return; const k=SVH.t/SVH.dur, hk=SVH.hitAt/SVH.dur, sd=SVH.back?-1:1;
  const heavy=SVH.style==='svmachado'?1.6:SVH.style==='soco'?0.45:SVH.style==='svtalho'?0.7:1;
  const pre=clamp(k/hk,0,1), post=clamp((k-hk)/(1-hk),0,1);
  const wind=Math.sin(pre*Math.PI*0.5)*(1-smooth(clamp((k-hk*0.82)/(hk*0.18),0,1)));
  const hitK=k>hk*0.85?Math.exp(-post*7)*smooth(clamp((k-hk*0.85)/(hk*0.15),0,1)):0;
  const roll=(SVH.style==='svmachado'?0:wind*0.035*sd-hitK*0.05*sd)*heavy, pitch=(SVH.style==='svmachado'?wind*0.05-hitK*0.07:wind*0.012-hitK*0.03)*heavy, yaw=SVH.style==='svmachado'?0:(wind*0.02-hitK*0.03)*sd*heavy;
  camera.rotation.x+=pitch; camera.rotation.y+=yaw; camera.rotation.z+=roll; }
{ const vc0=v9Cam; v9Cam=function(dt){ const r=vc0.apply(this,arguments); try{ svSwingCam(); }catch(e){} return r; }; }
function svHandBob(dt){ const g=HFX.g; if(!g) return; const on=CUR==='surv'&&HFX.on&&HQS.q&&HQS.q.sv;
  if(!on){ if(g.position.lengthSq()||g.rotation.z){ g.position.set(0,0,0); g.rotation.set(0,0,0); } return; }
  const mv=Math.min(1,P.moveAmt||0)*(P.y>0.01?0.3:1), b=P.bobT||0, idle=HQS.q.idle?1:0.35;
  SVH.lx=lerp(SVH.lx||0,clamp(-(P.yaw-(SVH.py??P.yaw))*0.6,-0.04,0.04),Math.min(1,dt*10)); SVH.py=P.yaw;
  g.position.set(Math.cos(b)*0.012*mv*idle+SVH.lx,-Math.abs(Math.sin(b))*0.014*mv*idle-(P.crouch||0)*0.01,0); g.rotation.z=Math.sin(b)*0.02*mv*idle; }
// sem arma de fogo o updateWeapons para logo no começo: o tempo de troca (swapT) nunca baixava (busy() ficava sempre ligado e o E
// não abria nada) e o campo de visão ficava no que estava antes. Aqui faz o que ele faria sem arma.
function svUnarmedTick(dt){ Wp.swapT=Math.max(0,Wp.swapT-dt); Wp.knifeT=Math.max(0,Wp.knifeT-dt); Wp.upT=0; Wp.drinkT=0; Wp.reloading=false; Wp.scoped=false; P.ads=lerp(P.ads,0,Math.min(1,dt*12));
  svZoomTick(dt); }
// zoom estilo DayZ: segurar o botão de mira sem arma de fogo (ou com a faca) aproxima a visão; vale também na terceira pessoa
const SVZ={f:null};
function svZoomTick(dt){ const base=CHEAT.fov+(typeof v9SprFov==='function'?v9SprFov():0), want=IN.ads&&!P.sprinting?base*0.6:base; if(SVZ.f==null) SVZ.f=camera.fov;
  SVZ.f=lerp(SVZ.f,want,Math.min(1,dt*(want<SVZ.f?9:12))); if(Math.abs(SVZ.f-want)<0.05) SVZ.f=want; if(Math.abs(camera.fov-SVZ.f)>0.01){ camera.fov=SVZ.f; camera.updateProjectionMatrix(); } }
v9On('frame',dt=>{ if(CUR==='surv'&&G.state==='playing'&&!svUnarmed()&&Wp.knifeOut) svZoomTick(dt||0.016); else if(!(CUR==='surv'&&svUnarmed())) SVZ.f=null; });
v9On('frame',dt=>{ if(svUnarmed()&&G.state==='playing') svUnarmedTick(dt||0.016); if(!svUnarmed()||G.state!=='playing'){ SVH.idle=false; if(HFX.on&&HQS.q&&HQS.q.sv){ HFX.on=false; if(HFX.g) HFX.g.visible=false; try{ hqProp('R',null); }catch(e){} } return; } dt=dt||0.016;
  let hd=dt; if(SVH.stop>0){ SVH.stop-=dt; hd=dt*0.12; }   /* parada de impacto: o golpe "segura" um instante quando acerta */
  if(SVH.cd>0){ SVH.t+=hd; if(!SVH.hit&&SVH.t>=SVH.hitAt){ SVH.hit=true; let ok=false; try{ ok=svStrike(); }catch(e){ console.warn('[Bunker] soco',e); } if(ok&&SVH.style!=='soco') SVH.stop=SVH.style==='svmachado'?0.09:0.06; } SVH.cd-=hd; }
  const E=IN.edges; if(E.has('fire')||IN.fire||E.has('knife')) svAttack();
  // parado: a arma branca na mão (os punhos somem fora do soco); correndo ou usando item: mãos fora
  const busyH=P.sprinting||(typeof SVU!=='undefined'&&SVU.it)||P.down;
  if(SVH.cd<=0&&!busyH&&SVB.melee&&(!HFX.on||(HQS.q&&HQS.q.sv&&HFX.t>HFX.dur-0.05))){ svHandsPlay('svarma',svPropMelee(SVB.melee.id)); SVH.idle=true; }   // punhos: as mãos só aparecem no soco
  if(busyH&&HFX.on&&HQS.q&&HQS.q.sv){ HFX.on=false; if(HFX.g) HFX.g.visible=false; hqProp('R',null); }
  // sem arma o jogo pula o desenho da arma (updateViewmodel), e é lá que as mãos das habilidades são animadas: anima aqui
  try{ hfxFrame(hd); svHandBob(dt); }catch(e){}
  svHandsHud(); });
v9On('frame',dt=>{ if(!(svUnarmed()&&G.state==='playing')) try{ svHandBob(dt||0.016); }catch(e){} });
// HUD da arma sem arma de fogo: "Punhos" ou a arma branca com o desgaste
function svHandsHud(){ if(!svUnarmed()) return; const el=$('#wname'); if(!el) return; const M=SVB.melee?SVMEL[SVB.melee.id]:null;
  const t=M?M.n+' · '+Math.max(0,Math.round(SVB.melee.dur/M.dur*100))+'%':'Punhos'; if(el.textContent!==t){ el.textContent=t; el.className=''; el.style.color=M?'#d0a070':''; $('#mag').textContent='—'; $('#res').textContent=''; $('#ammo').classList.remove('low'); $('#lowammo').hidden=true; } }
{ const ha=hudAmmo; hudAmmo=function(){ if(svUnarmed()){ svHandsHud(); return; } return ha.apply(this,arguments); }; }

/* ---------------- começa sem nada ---------------- */
{ const b0=svBegin; svBegin=function(){ const r=b0.apply(this,arguments); Wp.inv=[]; Wp.cur=0; Wp.knifeOut=false; Wp.reloading=false; try{ setGunModel(); }catch(e){} SVB.melee=null; SVH.cd=0; svHandsHud(); return r; }; }
// sem arma de fogo não dá para guardar "a última arma": agora pode ficar só com os punhos
{ const st=svStow; svStow=function(i){ if(CUR==='surv'&&Wp.inv.length<2&&Wp.inv[i]){ const s=Wp.inv[i]; const it=svWX(s,{id:'w',w:s.id,mag:s.mag|0}); if(svFits(it)<1){ svPileAt(P.pos.x,P.pos.z).items.push(it); toast('A mochila está cheia: a arma ficou no chão.'); } else svStackIn(SVB.items,it);
    Wp.inv=[]; Wp.cur=0; Wp.reloading=false; setGunModel(); svHandsHud(); return; } return st.apply(this,arguments); }; }

/* ---------------- pular cercas ---------------- */
const svSolidJump=(x,z)=>{ const c=at(x,z); return c!=='.'&&c!=='k'; };
{ const c0=collide; collide=function(p,r,solid,props){ if(CUR==='surv'&&p===P.pos&&solid===solidIn&&P.y>0.3) solid=svSolidJump; return c0.call(this,p,r,solid,props); }; }
function svFenceAhead(){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); for(const d of [0.6,1.1,1.6]){ if(at(Math.floor((P.pos.x+fx*d)/S),Math.floor((P.pos.z+fz*d)/S))==='k') return true; } return false; }
{ const up0=updatePlayer; updatePlayer=function(dt){ const j=CUR==='surv'&&IN.edges.has('jump')&&P.y<=0.001&&P.crouch<0.5&&!P.down&&svFenceAhead(); const r=up0.apply(this,arguments); if(j&&P.vy>0) P.vy=6.4; return r; }; }
