/* ================= v9 · AM · ANIMAÇÃO DOS ZUMBIS NA SOBREVIVÊNCIA (andar, correr, atacar, parado) =================
   Camada por cima da animação do jogo (só na Sobrevivência; brutamontes, cuspidor, chefe, rastejando, mancando,
   caindo, pulando janela e morrendo continuam com a animação de antes):
   · o passo sai da distância andada (sem pé deslizando): ciclo de 1,25 m andando e 2,3 m correndo, misturado pela velocidade
   · andar arrastado: joelho dobra no começo do balanço, quadril sobe e desce duas vezes por passo, gira e cai para o lado
     da perna no ar, tronco gira ao contrário; cada zumbi tem o seu jeito (inclinação, cabeça torta, perna que arrasta,
     braços pendurados / um braço esticado / os dois para a frente). Caçando e perto do alvo, os braços sobem para agarrar
   · correr: tronco bem inclinado, passada longa, joelho alto, braços se debatendo para a frente, cabeça olhando para cima
   · parado: respira, a cabeça pende e dá trancos de vez em quando, o peso muda de perna
   · ataque (attackT 0–1, golpe em 0,42): agarrar e morder (prepara com os braços no alto, avança o tronco e fecha os braços,
     morde com a mandíbula aberta) ou tapa com um braço só (arma por cima e cruza o corpo)
   · transições suaves (mola própria) e o suavizador do 60_zrag recebe a pose final, então trocar para a animação antiga não dá estalo
   · console: sv_zanim [0|1] liga/desliga */
const SVZA={on:true};
const svzaSm=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
function svzaOk(z){ if(!SVZA.on||CUR!=='surv'||!z||z.dead||!z.hips||!z.legL||!z.armL||!z.legL.kn||!z.armL.el) return false;
  if(z.kind==='dog'||z.kind==='brute'||z.kind==='mega'||z.boss||z.bossKi!=null||z.v9var==='spit') return false;
  if(z.crawl||z.limp||z.dropT>0||z.brokeCrawl) return false; const s=z.state; return !(s==='dying'||s==='rise'||s==='climb'||s==='tear'||s==='roofUp'||s==='roofWalk'||s==='roofDrop'); }
function svzaInit(z){ let R=(z.seed||1)*9301+49297; const r=()=>{ R=(R*9301+49297)%233280; return R/233280; };
  const st=r(); return z._za={arms:st<0.4?0:st<0.65?1:2, rArm:r()<0.5?-1:1, lean:0.16+r()*0.26, tilt:(r()-0.5)*0.5, drag:r()<0.3?(r()<0.5?-1:1):0, A:0.36+r()*0.12, K:0.7+r()*0.25,
    sp:0.92+r()*0.16, ph:r()*6.28, v:0, m:0, k:0, px:z.pos.x, pz:z.pos.z, tw:2+r()*5, twA:0, twS:1, atk:0, at0:0, seed:r()*100, S:null, reach:0}; }
const SVZAB=[['hips','r'],['spine','r'],['_chestP','r'],['headP','r'],['armL.sh','r'],['armL.el','r'],['armR.sh','r'],['armR.el','r'],['legL.th','r'],['legL.kn','r'],['legR.th','r'],['legR.kn','r']];
function svzaObj(z,p){ const [a,b]=p.split('.'); return b?(z[a]&&z[a][b]):z[a]; }
{ const az0=animateZombie; animateZombie=function(z,dt){ const r=az0.apply(this,arguments); if(!svzaOk(z)||!(dt>0)) { if(z&&z._za) z._za.S=null; return r; }
  try{ svzaPose(z,Math.min(dt,0.25)); }catch(e){ if(!SVZA.err){ SVZA.err=1; console.warn('[Bunker] animação dos zumbis',e); } } return r; }; }
function svzaPose(z,dt){ const Z=z._za||svzaInit(z), L=z.legL, Rl=z.legR, aL=z.armL, aR=z.armR, cp=z._chestP;
  /* velocidade real (o passo acompanha o chão) */
  const dx=z.pos.x-Z.px, dz=z.pos.z-Z.pz; Z.px=z.pos.x; Z.pz=z.pos.z; const vNow=Math.min(8,Math.hypot(dx,dz)/dt);
  Z.v+=(vNow-Z.v)*Math.min(1,dt*8); const mv=z.moving||Z.v>0.25; Z.m+=((mv?Math.min(1,Z.v/0.6):0)-Z.m)*Math.min(1,dt*6);
  const runT=svzaSm(1.7,2.9,Z.v); Z.k+=(runT-Z.k)*Math.min(1,dt*4); const k=Z.k, m=Z.m;
  const stride=1.25+(2.3-1.25)*k; Z.ph+=Z.v*dt/stride*Math.PI*2*Z.sp; const ph=Z.ph, s=Math.sin(ph), c=Math.cos(ph), t=z.t||G.t;
  /* trancos de cabeça/ombro de vez em quando */
  Z.tw-=dt; if(Z.tw<=0){ Z.tw=2.5+Math.random()*6; Z.twA=1; Z.twS=Math.random()<0.5?-1:1; } Z.twA=Math.max(0,Z.twA-dt*3.2); const tw=Z.twA*Z.twA*Z.twS;
  /* alvo perto: braços sobem para agarrar */
  let near=0; if(!z.svIdle){ try{ const d=Math.hypot(P.pos.x-z.pos.x,P.pos.z-z.pos.z); near=svzaSm(7,2.2,d); }catch(e){} } Z.reach+=(near-Z.reach)*Math.min(1,dt*3);
  const O={}; const set=(n,x,y,zz)=>{ O[n]=[x,y,zz]; };
  /* ---------- pernas ---------- */
  const legs=(sd,p)=>{ const sn=Math.sin(p), cs=Math.cos(p), drag=Z.drag===sd?1:0;
    const A=(Z.A*(1-k)+0.85*k)*(drag?0.62:1)*m, K=(Z.K*(1-k)+1.55*k)*(drag?0.45:1)*m;
    const swing=Math.max(0,Math.cos(p+0.75)); const th=-A*sn-(k*0.12*m), kn=0.1+0.04*(1-m)+K*Math.pow(swing,1.4)+Math.max(0,-cs)*0.06*m;
    return [th,kn,(drag?sd*0.07:0)+(sd<0?0.02:-0.02)]; };
  const lL=legs(-1,ph), lR=legs(1,ph+Math.PI);
  /* parado: peso muda de perna */
  const idle=1-m, shift=Math.sin(t*0.45+Z.seed)*idle;
  set('legL.th',lL[0]+shift*0.04,0,lL[2]); set('legL.kn',lL[1]+Math.max(0,shift)*0.12,0,0); set('legR.th',lR[0]-shift*0.04,0,lR[2]); set('legR.kn',lR[1]+Math.max(0,-shift)*0.12,0,0);
  /* ---------- quadril e tronco ---------- */
  const bob=(0.028*(1-k)+0.06*k)*m*Math.abs(s), hy=0.95-0.02-bob-k*0.05*m-Math.abs(shift)*0.015;
  set('hips',0,s*(0.12*(1-k)+0.18*k)*m,(c*0.05*(1-k)+c*0.03*k)*m+shift*0.05);
  const lean=Z.lean*(1-k)+0.55*k, breathe=Math.sin(t*1.5+Z.seed)*0.025*idle;
  set('spine',lean*(0.85+0.15*m)+breathe+0.05*Math.abs(s)*m,0,-c*0.05*m*(1-k)+Math.sin(ph*0.5)*0.04*m*(1-k)+Z.tilt*0.15+shift*-0.04);
  set('_chestP',0.03+k*0.06,-s*(0.16*(1-k)+0.26*k)*m+tw*0.15,0);
  /* ---------- cabeça ---------- */
  const loll=Math.sin(t*0.7+Z.seed)*0.14*(1-k), nod=Math.abs(s)*0.05*m;
  set('headP',(0.16+nod)*(1-k)+(-0.32)*k-Z.reach*0.12+breathe,Math.sin(t*0.33+Z.seed)*0.12*(1-k)+tw*0.25,Z.tilt*(1-k)+loll+tw*0.5);
  /* ---------- braços ---------- */
  const arm=(sd,legP)=>{ const sw=Math.sin(legP); let sx,sz,ex;
    const hang=[-0.1-sw*0.2*m+Math.sin(t*1.1+Z.seed+sd)*0.03,sd<0?-0.08:0.08,-0.18-Math.max(0,sw)*0.15*m];
    const fwd=[-1.22+(sd<0?-0.04:0.06)-sw*0.08*m+Math.sin(t*0.8+sd*1.7+Z.seed)*0.05,sd<0?0.1:-0.1,-0.32];
    const style=Z.arms===0?0:Z.arms===2?1:(Z.rArm===sd?1:0); const base=style?fwd:hang;
    sx=base[0]; sz=base[1]; ex=base[2];
    /* caçando perto: os dois sobem e abrem para agarrar */
    const g=Z.reach*(1-k); sx+=(-1.42-sx)*g; sz+=((sd<0?0.16:-0.16)-sz)*g; ex+=(-0.22-ex)*g;
    /* correndo: se debatem para a frente */
    const fl=Math.sin(t*15+Z.seed*3+sd)*0.12; const rx=-1.05-sw*0.55+fl, rz=sd<0?-0.22:0.22, re=-0.75-Math.cos(legP)*0.3;
    sx+=(rx-sx)*k; sz+=(rz-sz)*k; ex+=(re-ex)*k; return [sx,sz,ex]; };
  const aLp=arm(-1,ph+Math.PI), aRp=arm(1,ph);
  set('armL.sh',aLp[0],0,aLp[1]); set('armL.el',aLp[2],0,0); set('armR.sh',aRp[0],0,aRp[1]); set('armR.el',aRp[2],0,0);
  let gz=Math.sin(ph)*0.035*m*(1-k)+tw*0.04;
  /* ---------- ataque ---------- */
  if(z.attackT>0){ const u=Math.min(1,z.attackT); if(Z.at0<=0||u<Z.at0-0.2){ Z.atk=Math.random()<0.65?0:1; } Z.at0=u;
    if(Z.atk===0){ /* agarrar e morder */
      const w=svzaSm(0,0.3,u)*(1-svzaSm(0.3,0.42,u)), l=svzaSm(0.3,0.45,u)*(1-svzaSm(0.72,1,u)), b=svzaSm(0.4,0.5,u)*(1-svzaSm(0.62,0.85,u));
      const mix=(n,i,v,a)=>{ O[n][i]+=(v-O[n][i])*a; };
      for(const [n,sd] of [['armL',-1],['armR',1]]){ mix(n+'.sh',0,-2.65,w); mix(n+'.sh',2,sd<0?-0.3:0.3,w); mix(n+'.el',0,-1.15,w);
        mix(n+'.sh',0,-1.5,l); mix(n+'.sh',2,sd<0?0.32:-0.32,l); mix(n+'.el',0,-1.05,l*0.8); }
      mix('spine',0,-0.04,w); mix('spine',0,0.62,l); mix('headP',0,-0.35,w); mix('headP',0,0.38,b); mix('headP',2,0,Math.max(w,l));
      mix('legL.th',0,-0.42,l); mix('legL.kn',0,0.38,l); mix('legR.th',0,0.22,l); mix('legR.kn',0,0.16,l);
      O.hips[1]+=(0-O.hips[1])*l; z._zaH=-0.07*l; z._zaJ=0.35*w+0.55*b; }
    else { /* tapa com um braço */
      const sd=Z.rArm, n=sd<0?'armL':'armR', o=sd<0?'armR':'armL', w=svzaSm(0,0.34,u)*(1-svzaSm(0.36,0.46,u)), h=svzaSm(0.36,0.47,u)*(1-svzaSm(0.6,1,u));
      const mix=(nn,i,v,a)=>{ O[nn][i]+=(v-O[nn][i])*a; };
      mix(n+'.sh',0,-2.5,w); mix(n+'.sh',2,sd<0?-0.55:0.55,w); mix(n+'.el',0,-1.3,w); mix(n+'.sh',0,-0.6,h); mix(n+'.sh',2,sd<0?0.75:-0.75,h); mix(n+'.el',0,-0.25,h);
      mix(o+'.sh',0,-0.9,Math.max(w,h)); mix('_chestP',1,-sd*0.35,w); mix('_chestP',1,sd*0.45,h); mix('spine',0,0.12,w); mix('spine',0,0.5,h); mix('spine',2,sd*0.12,h);
      mix('headP',0,-0.2,w); mix('headP',0,0.25,h); mix(sd<0?'legL.th':'legR.th',0,-0.35,h); mix(sd<0?'legL.kn':'legR.kn',0,0.3,h); z._zaH=-0.05*h; z._zaJ=0.3*w+0.3*h; } }
  else { Z.at0=0; z._zaH=0; z._zaJ=0; }
  /* ---------- aplica com mola ---------- */
  const tgtY=hy+(z._zaH||0); if(!Z.S){ Z.S={}; for(const [n] of SVZAB){ const ob=svzaObj(z,n); if(ob) Z.S[n]=[ob.rotation.x,ob.rotation.y,ob.rotation.z]; } Z.S.hy=z.hips.position.y; }
  const kk=1-Math.exp(-(z.attackT>0?26:18)*dt);
  for(const [n] of SVZAB){ const ob=svzaObj(z,n), v=O[n]; if(!ob||!v) continue; const S=Z.S[n]||(Z.S[n]=[ob.rotation.x,ob.rotation.y,ob.rotation.z]);
    S[0]+=(v[0]-S[0])*kk; S[1]+=(v[1]-S[1])*kk; S[2]+=(v[2]-S[2])*kk; ob.rotation.set(S[0],S[1],S[2]); }
  Z.S.hy+=(tgtY-Z.S.hy)*kk; z.hips.position.y=Z.S.hy; z.g.rotation.z=gz;
  if(z.jawP) z.jawP.rotation.x=Math.max(z.jawP.rotation.x,0.12+(z._zaJ||0)+Math.sin(t*7.3+Z.seed)*0.05*(z.svIdle?0.5:1));
  /* golpe recebido (o do jogo foi sobrescrito): repete por cima */
  if((z.flK>0.01||z.flHead>0.01)){ const kf=z.flK||0, f=z.flF||-1, sf=z.flS||0, w=Math.sin((z.flPh||0)+z.t*30)*0.12*kf;
    z.spine.rotation.x+=f*kf*0.55+w*0.3; z.spine.rotation.z+=sf*kf*0.35; z.headP.rotation.x+=f*(z.flHead||0)*0.9; z.headP.rotation.z+=sf*(z.flHead||0)*0.5+w;
    aL.sh.rotation.x+=kf*0.55+w; aR.sh.rotation.x+=kf*0.45-w; aL.sh.rotation.z+=kf*0.35; aR.sh.rotation.z-=kf*0.35; }
  /* o suavizador do 60_zrag fica com a mesma pose (sem estalo quando a animação antiga volta) */
  try{ const B=typeof zrBones==='function'?zrBones(z):null, S=z._sm; if(B&&S&&S.length===B.length*3+1){ for(let i=0;i<B.length;i++){ const o=B[i][0].rotation; S[i*3]=o.x; S[i*3+1]=o.y; S[i*3+2]=o.z; } S[B.length*3]=z.hips.position.y; } }catch(e){} }
CMDS.sv_zanim={d:'sv_zanim [0|1] · liga/desliga a animação nova dos zumbis da Sobrevivência',f:a=>{ if(a[0]!=null) SVZA.on=a[0]!=='0'; else SVZA.on=!SVZA.on; for(const z of zombies) if(z._za) z._za.S=null; cprint('animação nova dos zumbis: '+(SVZA.on?'ligada':'desligada')); }};
