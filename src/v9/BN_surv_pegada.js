/* ================= v9 · SOBREVIVÊNCIA · PEGADA DAS ARMAS BRANCAS NA PRIMEIRA PESSOA (05/12) =================
   · pegada parada própria de cada arma (`SVPG`): faca baixa e firme, facão inclinado, cano/pé de cabra no ombro da mão,
     taco/machado com as DUAS mãos (a esquerda acompanha a direita pelo cabo o tempo todo, inclusive nos golpes:
     `svPgTwoHand` põe a mão esquerda num ponto do cabo da arma da mão direita)
   · golpes de cada arma começam e terminam na pegada dela (cópias `HQ['<golpe>_<id>.a']`, sem salto)
   · camada procedural por cima (`svPgLayer`, mexe no `HFX.g` inteiro): respiração, balanço do passo em oito, inércia ao
     virar a câmera (atrasa e volta por mola, mais nas armas pesadas), inclina ao andar de lado, abaixa e aponta para
     baixo correndo (bombeando no ritmo), pouso, agachado, e de vez em quando ajeita a pegada (gira o punho e volta).
     Golpe que acerta dá um tranco para trás
   Console: sv_pegada [0|1] */
const SVPG_ON={on:true};
const SVPG={
  faca:{R:[0.18,-0.185,-0.33,-0.95,-0.2,0.2],kg:0.3},
  facao:{R:[0.18,-0.165,-0.34,-0.62,-0.38,0.62],kg:0.7},
  cano:{R:[0.17,-0.175,-0.31,-0.42,-0.3,0.66],kg:1.2},
  cano_m:{R:[0.17,-0.175,-0.31,-0.42,-0.3,0.66],kg:1.2},
  pe_de_cabra:{R:[0.17,-0.175,-0.31,-0.45,-0.32,0.7],kg:1.6},
  taco:{R:[0.14,-0.205,-0.28,-0.3,-0.4,0.78],L:0.17,kg:1.0},
  taco_pregos:{R:[0.14,-0.205,-0.28,-0.3,-0.4,0.78],L:0.17,kg:1.3},
  machado:{R:[0.14,-0.22,-0.29,-0.4,-0.42,0.72],L:0.2,kg:2.4}};
const SVPG_ANIMS=['svarma','svgolpe','svgolpe2','svmachado','svtalho','svtalho2'];
function svPgPose(a,k){ return [a[0],a[1],a[2],a[3],a[4],a[5],HFF,1.2,0].map((v,i)=>i<6&&k?v+k[i]:v); }
function svPgBuild(){ for(const id in SVPG){ const P0=svPgPose(SVPG[id].R), P1=svPgPose(SVPG[id].R,[0,0.007,0,0.01,0,0]);
    HQ['svarma_'+id+'.a']={sv:1,idle:1,dur:3,fx:'none',R:[[0,P0],[0.5,P1],[1,P0]],L:[[0,null],[1,null]],pg:id};
    for(const a of SVPG_ANIMS){ if(a==='svarma') continue; const q=HQ[a+'.a']; if(!q) continue; const c=Object.assign({},q,{pg:id}); c.R=q.R.map((f,i)=>i===0||i===q.R.length-1?[f[0],P0]:f); HQ[a+'_'+id+'.a']=c; } } }
svPgBuild();
{ const hp=svHandsPlay; svHandsPlay=function(key,prop){ if(SVPG_ON.on&&CUR==='surv'&&SVB.melee&&SVPG[SVB.melee.id]&&SVPG_ANIMS.includes(key)&&HQ[key+'_'+SVB.melee.id+'.a']) key=key+'_'+SVB.melee.id; return hp.call(this,key,prop); }; }
/* duas mãos: a esquerda vai para um ponto do cabo, acima da direita */
const _pgV=new THREE.Vector3(), _pgQ=new THREE.Quaternion(), _pgQ2=new THREE.Quaternion();
function svPgTwoHand(){ const q=HQS.q; if(!q||!q.sv||!HFX.on||!SVB.melee) return; const G=SVPG[SVB.melee.id]; if(!G||!G.L) return; const pr=HQS.prop.R, {R,L}=HFX.hands; if(!pr||!R.visible) return;
  HFX.g.updateMatrixWorld(true); _pgV.set(0,G.L,0); pr.localToWorld(_pgV); HFX.g.worldToLocal(_pgV); L.visible=true; L.position.copy(_pgV);
  R.getWorldQuaternion(_pgQ); HFX.g.getWorldQuaternion(_pgQ2); _pgQ.premultiply(_pgQ2.invert()); L.quaternion.copy(_pgQ).multiply(_pgQ2.setFromEuler(new THREE.Euler(0,0.25,-0.35)));
  const U=L.userData; if(U&&U.fingers){ const c=[1.5,1.45,1.35,1.25]; for(let i=0;i<4;i++) for(let k=0;k<3;k++) U.fingers[i][k].rotation.x=-c[i]*[1,0.92,0.72][k]; } }
{ const f0=hfxFrame; hfxFrame=function(dt){ const r=f0.apply(this,arguments); if(SVPG_ON.on&&CUR==='surv') try{ svPgTwoHand(); }catch(e){} return r; }; }
/* camada procedural */
const SVPGL={t:0,yaw:null,pitch:null,sx:0,sy:0,vx:0,vy:0,ry:0,rp:0,kick:0,kv:0,land:0,lv:0,air:false,spr:0,str:0,fid:9+Math.random()*6,fidT:-1,bob:0};
function svPgSpring(x,v,target,k,d,dt){ v+=((target-x)*k-v*d)*dt; return [x+v*dt,v]; }
function svPgLayer(dt){ const g=HFX.g; if(!g||!SVPG_ON.on) return; const on=CUR==='surv'&&HFX.on&&HQS.q&&HQS.q.sv&&SVB.melee; if(!on) return;
  dt=Math.min(dt||0.016,0.05); const L=SVPGL, G=SVPG[SVB.melee.id]||{kg:1}, heavy=clamp(G.kg/1.2,0.4,2), idle=HQS.q.idle?1:0.35; L.t+=dt;
  /* inércia da câmera */
  if(L.yaw==null){ L.yaw=P.yaw; L.pitch=P.pitch; } let dy=P.yaw-L.yaw; while(dy>Math.PI) dy-=Math.PI*2; while(dy<-Math.PI) dy+=Math.PI*2; const dp=P.pitch-L.pitch; L.yaw=P.yaw; L.pitch=P.pitch;
  const k1=70/heavy, d1=13/Math.sqrt(heavy); [L.sx,L.vx]=svPgSpring(L.sx,L.vx,clamp(-dy/dt*0.012*heavy,-0.06,0.06),k1,d1,dt); [L.sy,L.vy]=svPgSpring(L.sy,L.vy,clamp(-dp/dt*0.01*heavy,-0.05,0.05),k1,d1,dt);
  /* movimento */
  const mv=Math.min(1,P.moveAmt||0)*(P.y>0.01?0.2:1), b=P.bobT||0, run=P.sprinting&&mv>0.3?1:0; L.spr=lerp(L.spr,run,Math.min(1,dt*7));
  const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), side=((P.vx||0)*-fz+(P.vz||0)*fx)/Math.max(1,Math.hypot(P.vx||0,P.vz||0)); L.str=lerp(L.str,clamp(side,-1,1)*mv,Math.min(1,dt*6));
  /* pouso */
  const air=P.y>0.05; if(L.air&&!air) L.lv-=0.9*heavy; L.air=air; [L.land,L.lv]=svPgSpring(L.land,L.lv,0,90,12,dt);
  /* golpe que acertou: tranco */
  [L.kick,L.kv]=svPgSpring(L.kick,L.kv,0,120,14,dt);
  /* ajeitar a pegada de vez em quando (parado, sem golpe) */
  L.fid-=dt*(HQS.q.idle&&mv<0.1?1:0); if(L.fid<=0&&L.fidT<0){ L.fidT=0; L.fid=10+Math.random()*8; } let fidR=0, fidY=0; if(L.fidT>=0){ L.fidT+=dt; const u=L.fidT/1.3; if(u>=1) L.fidT=-1; else { const s=Math.sin(u*Math.PI); fidR=s*0.5; fidY=s*0.02; } }
  const br=Math.sin(L.t*1.7)*0.004+Math.sin(L.t*0.63)*0.002, amp=(1-L.spr*0.2)*idle;
  const bx=Math.cos(b)*0.013*mv*amp, by=-Math.abs(Math.sin(b))*0.016*mv*amp, sprB=Math.sin(b*2)*0.012*L.spr;
  g.position.set(bx+L.sx*idle-L.str*0.012+L.spr*0.05, by+br+L.sy*idle-L.spr*0.07+sprB+L.land*0.05-(P.crouch||0)*0.015+fidY, L.kick*0.05+L.spr*0.03);
  g.rotation.set(-L.sy*1.3*idle+L.spr*0.5+L.land*0.4-L.kick*0.4+Math.sin(b*2)*0.02*mv, L.sx*1.6*idle+L.spr*0.25, Math.sin(b)*0.025*mv*amp+L.str*0.09+L.sx*0.8+(P.crouch||0)*0.06+fidR*0.3);
  /* ajeitar: gira o punho direito */
  if(fidR&&HFX.hands.R.visible) HFX.hands.R.rotation.y+=fidR; }
{ const b0=svHandBob; svHandBob=function(dt){ const r=b0.apply(this,arguments); try{ svPgLayer(dt); }catch(e){} return r; }; }
{ const s0=svStrike; svStrike=function(){ const r=s0.apply(this,arguments); if(r&&CUR==='surv'&&SVB.melee) SVPGL.kv+=1.6*(SVPG[SVB.melee.id]?clamp(SVPG[SVB.melee.id].kg,0.5,2):1); return r; }; }
CMDS.sv_pegada={d:'sv_pegada [0|1] · pegada e balanço novos das armas brancas na primeira pessoa',f:a=>{ if(a&&a[0]!=null) SVPG_ON.on=a[0]!=='0'; cprint('pegada nova: '+(SVPG_ON.on?'ligada':'desligada'),'ok'); }};
