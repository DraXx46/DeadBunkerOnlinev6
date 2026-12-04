/* ================= v9 · SOBREVIVÊNCIA: DERRUBAR ÁRVORES E CORTAR EM TÁBUAS (A7) =================
   · golpe com arma branca na árvore (sem zumbi na frente) tira lascas; o machado derruba em 3–4 golpes, o facão bem mais devagar,
     o resto quase nada. Barra de vida curta na mira (a mesma das paredes)
   · a árvore cai para o lado de fora de quem corta (alinhada com a grade), range, bate no chão com tremor e folhas, esmaga zumbi
     que estiver embaixo e faz barulho. Fica o toco (desenhado no pedaço) e o tronco deitado (com colisão)
   · o tronco: golpes de machado ou facão, ou segurar E com machado/facão na mochila, cortam em tábuas (madeira) que caem num monte
   · o desenho da árvore que cai é o mesmo do pedaço (o 81 guarda em g.userData.trees[k]); a célula some da grade e o caminho dos
     zumbis é refeito. SV.rmR guarda os 10 sorteios da árvore para o resto do pedaço não mudar
   · campanha nova: árvores de volta; cidade nova: limpa. Console sv_arvore (vai até a árvore mais perto com o machado na mão) */
const SVTR={quiet:false,hp:new Map(),gone:new Map(),logs:[],fall:[],max:480};
const SVTRT={machado:1.0,facao:0.6,marreta:0.45,pe_de_cabra:0.25,cano:0.2,taco:0.16,taco_pregos:0.2,faca:0.14};
function svTrCK(u,v){ return Math.floor(u/SV.CK)+','+Math.floor(v/SV.CK); }
/* árvore na mira */
function svTrAim(reach){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let px=P.pos.x, pz=P.pos.z;
  for(let d=0.25;d<=reach;d+=0.08){ const x=P.pos.x+fx*d, z=P.pos.z+fz*d, gx=Math.floor(x/S), gz=Math.floor(z/S); if(!inB(gx,gz)) return null;
    const c=grid[gz][gx]; if(c==='.'||c==='o'){ px=x; pz=z; continue; }
    const B=CELLBOX.get(gz*MW+gx); let hb=null; if(B===undefined) hb=[gx*S,gz*S,gx*S+S,gz*S+S]; else if(B!==null){ const L=Array.isArray(B[0])?B:[B]; for(const q of L) if(x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3]){ hb=q; break; } }
    if(!hb){ px=x; pz=z; continue; }
    const u=gx-SV.OX; if(u<0||u>=SV.CW||gz>=SV.CH) return null; const k=gz*SV.CW+u; if(SV.SK[k]!==SVS.tree) return null;
    let nx=px<hb[0]?-1:px>hb[2]?1:0, nz=nx?0:(pz<hb[1]?-1:pz>hb[3]?1:0); if(!nx&&!nz){ if(Math.abs(fx)>Math.abs(fz)) nx=fx>0?-1:1; else nz=fz>0?-1:1; }
    return {k,u,v:gz,d,x:nx<0?hb[0]:nx>0?hb[2]:x,y:0.9+Math.random()*0.4,z:nz<0?hb[1]:nz>0?hb[3]:z,nx,nz}; }
  return null; }
/* tronco deitado na mira (segmento contra segmento, no plano) */
function svTrSegD(ax,az,bx,bz,cx,cz,dx,dz){ const ux=bx-ax, uz=bz-az, vx=dx-cx, vz=dz-cz, wx=ax-cx, wz=az-cz, a=ux*ux+uz*uz, b=ux*vx+uz*vz, c=vx*vx+vz*vz, d=ux*wx+uz*wz, e=vx*wx+vz*wz, D=a*c-b*b;
  let s=D<1e-6?0:clamp((b*e-c*d)/D,0,1), t=c<1e-6?0:clamp((b*s+e)/c,0,1); s=a<1e-6?0:clamp((b*t-d)/a,0,1); const px=ax+ux*s, pz=az+uz*s, qx=cx+vx*t, qz=cz+vz*t; return [Math.hypot(px-qx,pz-qz),qx,qz,s]; }
function svTrLogAim(reach){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let best=null, bd=0.55;
  for(const L of SVTR.logs){ if(L.cut||Math.hypot(L.mx-P.pos.x,L.mz-P.pos.z)>L.len/2+reach+1) continue; const [d,qx,qz,s]=svTrSegD(P.pos.x+fx*0.3,P.pos.z+fz*0.3,P.pos.x+fx*reach,P.pos.z+fz*reach,L.ax,L.az,L.bx,L.bz,0,0);
    if(d<bd){ bd=d; best={L,x:qx,z:qz,s}; } } return best; }

/* ---------------- som ---------------- */
function svTrChop(x,z,big){ try{ Snd.sample('knife_wall_tip',{vol:0.9,rate:(big?0.5:0.6)+Math.random()*0.08,x,z,range:45}); Snd.impact('wood',x,z,1.3); }catch(e){} }
function svTrRustle(x,z,k){ const sp=typeof svWdSp==='function'?svWdSp(x,z,60):{vol:0.5,pan:0}; if(sp.vol<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out(0.6*sp.vol*(k||1),sp.pan,0.3,5200); if(!o) return; const t=Snd.now;
    Snd.burstTo(o,{t,type:'highpass',freq:2200,q:0.6,dur:0.9*(k||1),gain:0.35,attack:0.08}); Snd.burstTo(o,{t:t+0.1,type:'bandpass',freq:4200,q:0.8,dur:0.6*(k||1),gain:0.2,attack:0.05}); }); }catch(e){} }

/* ---------------- golpe ---------------- */
function svTrHit(T,dmg){ const k=T.k; let hp=SVTR.hp.has(k)?SVTR.hp.get(k):SVTR.max; hp-=dmg;
  try{ emit('wood',T.x+T.nx*0.05,T.y,T.z+T.nz*0.05,6,3,0.7,9); wPuff(T.x+T.nx*0.05,T.y,T.z+T.nz*0.05,1,0x5a4630,0.1,0.8,0.25,0.35); }catch(e){}
  svTrChop(T.x,T.z,false); try{ svNoise(P.pos.x,P.pos.z,18); }catch(e){}
  /* folhas caem a cada golpe */
  try{ const cx=(T.u+SV.OX+0.5)*S, cz=(T.v+0.5)*S; for(let i=0;i<2;i++) wPuff(cx+(Math.random()-0.5)*2,3+Math.random()*1.5,cz+(Math.random()-0.5)*2,1,0x4a6230,0.12,1.6,-0.35,0.55); svTrRustle(cx,cz,0.5); }catch(e){}
  if(hp<=0){ SVTR.hp.delete(k); svTrFell(k); try{ svWdBar('Árvore',0); }catch(e){} return; }
  SVTR.hp.set(k,hp); try{ svWdBar('Árvore',hp/SVTR.max); }catch(e){} }
function svTrFell(k,dir){ if(SVTR.gone.has(k)||SV.SK[k]!==SVS.tree) return false; const u=k%SV.CW, v=(k/SV.CW)|0, gx=u+SV.OX, x=(gx+0.5)*S, z=(v+0.5)*S, key=svTrCK(u,v);
  const c=SV.chunks.get(key); let D=c&&c.g.userData.trees?c.g.userData.trees[k]:null;
  if(!D&&SVTR.quiet) try{ const g0=svBuildChunk(Math.floor(u/SV.CK),Math.floor(v/SV.CK)); D=g0.userData.trees?g0.userData.trees[k]:null; svDispose(g0); }catch(e){}   /* jogo salvo: pedaço longe, monta só para ler o desenho da árvore */
  /* cai para longe de quem corta, alinhada com a grade (o tronco deitado fica numa caixa reta) */
  let dx=x-P.pos.x, dz=z-P.pos.z; if(dir){ dx=dir[0]; dz=dir[1]; } if(Math.abs(dx)>=Math.abs(dz)){ dx=Math.sign(dx)||1; dz=0; } else { dz=Math.sign(dz)||1; dx=0; }
  SVTR.gone.set(k,{k,ch:grid[v][gx]}); (SV.rmR||(SV.rmR=new Map())).set(k,10);
  SV.SK[k]=SVS.none; grid[v][gx]='.'; CELLBOX.delete(v*MW+gx); flowDirty=true;
  if(SVTR.quiet) SVWD.qKeys.add(key); else try{ svWdRebuild([key]); }catch(e){ console.warn('[Bunker] árvore: pedaço',e); }
  const h=D?D.h:3.4, r=D?D.r:1.6, M=svMats(), g=new THREE.Group();
  if(D){ const a=svInst(M.cyl,M.trunk,D.t,g), b=svInst(M.ico,M.leaf,D.l,g); for(const m of [a,b]) if(m){ m.frustumCulled=false; m.castShadow=true; } }
  else { const a=svInst(M.cyl,M.trunk,[[x,h/2,z,1,h,1,0]],g), b=svInst(M.ico,M.leaf,[[x,h+r*0.45,z,r,r*1.05,r,0,0x4a6230]],g); for(const m of [a,b]) if(m){ m.frustumCulled=false; m.castShadow=true; } }
  const pv=new THREE.Group(); pv.position.set(x,0,z); g.position.set(-x,0,-z); pv.add(g); MAPG.surv.add(pv);
  const te=Math.PI/2-Math.atan2(r*0.55,h+r*0.45);
  SVTR.fall.push({k,x,z,dx,dz,h,r,pv,th:0.03,w:0.18,te,ph:0,t:0});
  if(!SVTR.quiet){ try{ svWdCreak(x,z,1.4); Snd.sample('wood_break',{vol:0.9,rate:0.8,x,z,range:60}); }catch(e){}
    if(Math.hypot(x-P.pos.x,z-P.pos.z)<20) toast('Madeira! A árvore está caindo.'); }
  return true; }
function svTrLand(F){ const {x,z,dx,dz,h,r}=F, d=Math.hypot(x-P.pos.x,z-P.pos.z);
  if(!SVTR.quiet){
  try{ Snd.sample('body_fall',{vol:1,rate:0.5,x:x+dx*h*0.6,z:z+dz*h*0.6,range:70}); Snd.sample('wood_break',{vol:1,rate:0.55,x:x+dx*h*0.6,z:z+dz*h*0.6,range:70}); Snd.impact('wood',x+dx*h*0.5,z+dz*h*0.5,1.6); }catch(e){}
  svTrRustle(x+dx*h,z+dz*h,1.6);
  try{ shake(clamp(0.5*(1-d/30),0,0.5)); }catch(e){}
  try{ for(let i=0;i<10;i++){ const t=h*(0.5+Math.random()*0.7); wPuff(x+dx*t+(Math.random()-0.5)*2.2,0.3+Math.random()*1.4,z+dz*t+(Math.random()-0.5)*2.2,1,i%2?0x4a6230:0x6a5a40,0.4+Math.random()*0.4,1.8,0.4,0.5); }
    emit('dirt',x+dx*h*0.6,0.3,z+dz*h*0.6,12,3,0.9,9); emit('wood',x+dx*h*0.3,0.4,z+dz*h*0.3,8,3,0.8,9); }catch(e){}
  try{ svNoise(x,z,40,'bater'); }catch(e){}
  /* quem estava embaixo */
  const under=(px,pz)=>{ const qx=px-x, qz=pz-z, along=qx*dx+qz*dz, lat=Math.abs(qx*dz-qz*dx); return along>0.4&&along<h+r*1.2&&lat<(along>h?r:0.9); };
  for(const zz of zombies.slice()){ if(zz.dead||!under(zz.pos.x,zz.pos.z)) continue; try{ damageZombie(zz,500,'body','fall',new THREE.Vector3(zz.pos.x,1,zz.pos.z)); }catch(e){} }
  if(under(P.pos.x,P.pos.z)&&G.state==='playing'){ try{ hurtPlayer(22); }catch(e){} toast('A árvore caiu em cima de você!',{bad:true}); }
  }
  /* o tronco deitado: colisão reta (a árvore caiu alinhada com a grade) e golpes para virar tábua */
  const len=h-0.4, ax=x+dx*0.45, az=z+dz*0.45, bx=x+dx*(0.45+len), bz=z+dz*(0.45+len), hw=0.3;
  const box={x0:Math.min(ax,bx)-(dx?0:hw),x1:Math.max(ax,bx)+(dx?0:hw),z0:Math.min(az,bz)-(dz?0:hw),z1:Math.max(az,bz)+(dz?0:hw),on:true,svLog:1}; try{ propBoxes.push(box); }catch(e){}
  const L={k:F.k,pv:F.pv,dx,dz,ax,az,bx,bz,mx:(ax+bx)/2,mz:(az+bz)/2,len,h,hp:300,max:300,box,cut:false,hold:0};
  /* o E vale perto de qualquer parte do tronco: o ponto do "interact" é o ponto do tronco mais perto do jogador */
  const near=()=>{ const ux=bx-ax, uz=bz-az, l2=ux*ux+uz*uz||1, t=clamp(((P.pos.x-ax)*ux+(P.pos.z-az)*uz)/l2,0,1); return [ax+ux*t,az+uz*t]; };
  L.it={get x(){ return near()[0]; },get z(){ return near()[1]; },r:1.9,enabled:()=>CUR==='surv'&&!L.cut&&SVTR.logs.includes(L)&&!(typeof SVBM!=='undefined'&&SVBM.on),
    text:()=>{ const t=svHasTool(['machado','facao']); return t?`${typeof HOLD!=='undefined'?HOLD:'Segure E'} para cortar o tronco em tábuas`+(L.hold>0?` · ${Math.round(L.hold/svTrCutT()*100)}%`:''):'Tronco · precisa de machado ou facão para cortar em tábuas'; },
    get hold(){ return !!svHasTool(['machado','facao']); },
    use:()=>{ if(!svHasTool(['machado','facao'])){ try{ Snd.ui('deny'); }catch(e){} toast('Precisa de um machado ou facão.',{bad:true}); } },
    holdUse:dt=>{ L.hold+=dt; if(Math.random()<dt*2.6){ svTrChop(L.mx,L.mz,true); try{ emit('wood',L.mx,0.5,L.mz,4,2.6,0.6,9); }catch(e){} try{ svNoise(P.pos.x,P.pos.z,16); }catch(e){} }
      if(L.hold>=svTrCutT()){ L.hold=0; svToolUse(['machado','facao']); svTrCut(L); } } };
  try{ interacts.push(L.it); }catch(e){}
  SVTR.logs.push(L); }
function svTrCutT(){ const t=svHasTool(['machado','facao']); return t&&t.id==='facao'?7:3.6; }
function svTrCut(L){ if(L.cut) return; L.cut=true; const n=3+Math.floor(L.h*0.9+Math.random()*1.5);
  try{ const pl=svPileAt(L.mx,L.mz,'escombros'); svStackIn(pl.items,{id:'madeira',q:n}); }catch(e){}
  try{ for(let i=0;i<6;i++){ const t=Math.random(); emit('wood',L.ax+(L.bx-L.ax)*t,0.4,L.az+(L.bz-L.az)*t,5,3,0.8,9); wPuff(L.ax+(L.bx-L.ax)*t,0.6,L.az+(L.bz-L.az)*t,1,0x4a6230,0.5,1.5,0.3,0.45); } Snd.sample('wood_break',{vol:1,rate:0.75,x:L.mx,z:L.mz,range:50}); }catch(e){}
  svTrLogDrop(L); toast(`Tronco cortado: ${n} madeiras no chão.`); }
function svTrLogDrop(L){ MAPG.surv.remove(L.pv); L.pv.traverse(o=>{ if(o.isInstancedMesh) o.dispose&&o.dispose(); }); const i=propBoxes.indexOf(L.box); if(i>=0) propBoxes.splice(i,1);
  const j=interacts.indexOf(L.it); if(j>=0) interacts.splice(j,1); const q=SVTR.logs.indexOf(L); if(q>=0) SVTR.logs.splice(q,1); }
function svTrFrame(dt){ for(const F of SVTR.fall.slice()){ F.t+=dt;
    if(F.ph===0){ F.w+=(2.4*Math.sin(F.th)+0.35)*dt; F.th+=F.w*dt; if(F.th>=F.te){ F.th=F.te; F.w=-F.w*0.16; F.ph=1; try{ svTrLand(F); }catch(e){ console.warn('[Bunker] árvore caindo',e); } } }
    else { F.w+=3.2*dt; F.th=Math.min(F.te,F.th+F.w*dt); if(F.th>=F.te&&F.w>0){ F.th=F.te; SVTR.fall.splice(SVTR.fall.indexOf(F),1); } }   /* quica um pouco e assenta */
    const pv=F.pv; pv.rotation.set(F.dz*F.th,0,-F.dx*F.th); } }

{ const s0=svStrike; svStrike=function(){ if(CUR!=='surv') return s0.apply(this,arguments);
    const M=SVB.melee?SVMEL[SVB.melee.id]:null, reach=(M?1.75+M.reach:SVPUNCH.reach)+0.1; let T=null, L=null; try{ T=svTrAim(reach); if(!T) L=svTrLogAim(reach); }catch(e){}
    const r=s0.apply(this,arguments); if(r||(!T&&!L)) return r;
    try{ const id=SVB.melee?SVB.melee.id:null, mul=id?(SVTRT[id]!=null?SVTRT[id]:0.1):0, dmg=(M?55*M.dmg:0)*mul;
      if(dmg<=0){ try{ Snd.sample('hit_punch',{vol:0.6,rate:0.7}); Snd.impact('wood',P.pos.x,P.pos.z,0.5); shake(0.05); }catch(e){} if(G.t>(SVTR.hintT||0)){ SVTR.hintT=G.t+20; toast('Com a mão não dá. Um machado derruba a árvore.'); } return true; }
      if(T) svTrHit(T,dmg); else { L.L.hp-=dmg; svTrChop(L.x,L.z,true); try{ emit('wood',L.x,0.45,L.z,6,3,0.7,9); svNoise(P.pos.x,P.pos.z,16); svWdBar('Tronco',Math.max(0,L.L.hp/L.L.max)); }catch(e){} if(L.L.hp<=0) svTrCut(L.L); }
      shake(0.1); if(mul<0.2&&G.t>(SVTR.hintT||0)){ SVTR.hintT=G.t+20; toast('Isso mal arranha a madeira. Use um machado.'); }
      if(M&&SVB.melee){ SVB.melee.dur-=1; if(SVB.melee.dur<=0){ const nm=M.n; SVB.melee=null; banner(nm+' quebrou','Voltou para os punhos','red'); try{ Snd.sample('wood_break',{vol:0.9}); }catch(e){} } try{ svHandsHud(); }catch(e){} } }catch(e){ console.warn('[Bunker] golpe na árvore',e); }
    return true; }; }

/* com arma de fogo na mão a arma branca sai pelo golpe da faca (knifeStrike), que só procurava zumbi: árvore, tronco, parede e
   vidro não sentiam nada. Errou o zumbi: o mesmo golpe vai para o mundo pelo caminho do svStrike (SVH.wOnly pula a parte do zumbi
   e a peça de construção, que o 95 já tentou no knifeStrike) */
{ const k0=knifeStrike; knifeStrike=function(heavy,range,cone){ const r=k0.apply(this,arguments); if(r||CUR!=='surv'||!SVB.melee||SVH.wOnly) return r;
    let w=false; SVH.wOnly=1; try{ w=!!svStrike(); }catch(e){ console.warn('[Bunker] golpe no mundo',e); } finally{ SVH.wOnly=0; }
    if(w){ shake(heavy?0.14:0.1); try{ shotShake(heavy?0.3:0.18); }catch(e){} } return w; }; }

/* ---------------- toco desenhado no pedaço ---------------- */
{ const bc=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc.apply(this,arguments); try{ if(SVTR.gone.size){ const n=SV.CK, u0=ci*n, v0=cj*n, M=svMats(), st=[], top=[];
      for(const q of SVTR.gone.values()){ if(q.cl) continue; const u=q.k%SV.CW, v=(q.k/SV.CW)|0; if(u<u0||u>=u0+n||v<v0||v>=v0+n) continue; const x=(u+SV.OX+0.5)*S, z=(v+0.5)*S, ry=(q.k*0.37)%6.28;   /* BD: toco arrancado não volta */
        st.push([x,0.22,z,1.05,0.45,1.05,ry]); top.push([x,0.452,z,0.82,0.012,0.82,ry,0xb48e5e]); }
      for(const [geo,mat,L] of [[M.cyl,M.trunk,st],[M.cyl,M.woodT,top]]){ const m=svInst(geo,mat,L,g); if(m) m.frustumCulled=false; } } }catch(e){ console.warn('[Bunker] toco',e); } return g; }; }

/* ---------------- campanha nova / cidade nova ---------------- */
function svTrClear(restore){ for(const F of SVTR.fall){ MAPG.surv.remove(F.pv); } SVTR.fall=[]; for(const L of SVTR.logs.slice()) svTrLogDrop(L); SVTR.logs=[];
  const keys=new Set(); if(restore&&SV.gen&&SV.SK){ for(const q of SVTR.gone.values()){ const u=q.k%SV.CW, v=(q.k/SV.CW)|0; SV.SK[q.k]=SVS.tree; if(SV.in&&grid[v]) grid[v][u+SV.OX]=q.ch||'#'; if(SV.in) try{ svWdBox(u,v); }catch(e){} if(SV.rmR) SV.rmR.delete(q.k); keys.add(svTrCK(u,v)); } }
  SVTR.gone.clear(); SVTR.hp.clear(); flowDirty=true;
  for(const key of keys){ const c=SV.chunks.get(key); if(!c) continue; MAPG.surv.remove(c.g); try{ svDispose(c.g); }catch(e){} SV.chunks.delete(key); } if(keys.size) try{ svChunksFrame(true); }catch(e){} }
{ const b0=svBegin; svBegin=function(){ const r=b0.apply(this,arguments); try{ svTrClear(true); }catch(e){ console.warn('[Bunker] árvores: devolver',e); } return r; }; }
{ const g0=svGen; svGen=function(){ try{ svTrClear(false); }catch(e){} return g0.apply(this,arguments); }; }
v9On('frame',dt=>{ if(CUR!=='surv'||!SV.gen) return; dt=Math.min(dt||0.016,0.1); if(SVTR.fall.length) svTrFrame(dt);
  for(const L of SVTR.logs) if(L.hold>0&&!IN.use) L.hold=0; });
CMDS.sv_arvore={cheat:1,d:'sv_arvore · machado na mão e vai até a árvore mais perto (testar derrubar)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  const pu=Math.floor(P.pos.x/S)-SV.OX, pv=Math.floor(P.pos.z/S); let best=-1, bd=1e9; for(let v=Math.max(0,pv-40);v<Math.min(SV.CH,pv+40);v++) for(let u=Math.max(0,pu-40);u<Math.min(SV.CW,pu+40);u++){ const k=v*SV.CW+u; if(SV.SK[k]!==SVS.tree) continue; const d=Math.hypot(u-pu,v-pv); if(d<bd){ bd=d; best=k; } }
  if(best<0){ cprint('nenhuma árvore por perto','err'); return; } const u=best%SV.CW, v=(best/SV.CW)|0, x=(u+SV.OX+0.5)*S, z=(v+0.5)*S;
  let sp=null; for(const [a,c] of [[0,1],[0,-1],[1,0],[-1,0]]){ const gx=u+SV.OX+a, gz=v+c; if(inB(gx,gz)&&grid[gz][gx]==='.'){ sp=[a,c]; break; } } sp=sp||[0,1];
  P.pos.set(x+sp[0]*1.15,0,z+sp[1]*1.15); P.yaw=Math.atan2(sp[0],sp[1]); try{ resetMotion(); }catch(e){}
  if(SVB.melee&&SVB.melee.id!=='machado') svBagAdd(SVB.melee); SVB.melee={id:'machado',dur:SVMEL.machado.dur}; try{ svHandsHud(); }catch(e){} cprint('na frente da árvore, com o machado: clique para cortar'); }};
