/* ================= v9 · SOBREVIVÊNCIA · FÍSICA REALISTA DOS CARROS =================
   Troca a direção "de fliperama" do A5 (velocidade + ângulo) por uma simulação de verdade. Não mexe no A5: embrulha as funções dele.
   · corpo rígido no plano (posição do centro de massa, velocidade, giro) com massa e inércia por modelo (SVKF_SPEC)
   · 4 pneus com fórmula mágica (Pacejka) de escorregamento combinado: patina acelerando, trava freando, derrapa de lado; atrito por chão
     (asfalto, calçada, grama, terra, mato), peso em cima de cada pneu muda a aderência, força lateral com atraso (comprimento de relaxação)
   · roda com rotação própria (inércia, torque do motor, freio, resistência ao rolamento), resolvida de forma implícita para não tremer
   · suspensão por roda (mola, amortecedor, batente, barra estabilizadora) com o corpo subindo, mergulhando e inclinando: a transferência
     de peso sai sozinha (afunda a frente freando, agacha acelerando, inclina na curva); meio-fio, buracos de terra e corpos no chão dão pancada
   · motor com curva de torque (gasolina ou diesel com turbo e atraso), freio motor, corte de giro, falhas com o motor ruim; câmbio automático
     com conversor de torque (arrasta devagar em D, multiplica torque na saída), kickdown, ré (segure S parado), P trava as rodas
   · tração dianteira (sedã, hatch), traseira (picape) ou nas 4 (caminhão), diferencial aberto, ABS (menos no caminhão), freio de mão trava atrás
   · temperatura do motor com radiador e água: batida na frente fura o radiador, vaza, esquenta, solta vapor e funde
   · colisão por impulso com paredes, árvores, postes de cerca, móveis, troncos e outros carros (o carro parado na vaga sai da grade e é empurrado),
     com atrito, quique e giro; cerca quebra no tranco, peça construída leva dano
   · dano: lataria amassa no ponto da batida (vértices empurrados, rugas, tinta raspada), para-brisa trinca, vidro do lado estoura, farol e
     lanterna quebram, roda entorta (puxa para o lado), motor perde força, fuma (cinza, preta) e pode pegar fogo; sangue na lataria
   · efeitos: fumaça do motor, vapor, escapamento (frio, óleo queimado, diesel preto), fumaça de pneu, poeira na terra, faíscas raspando, marcas de pneu
   · som sintetizado: motor pelo giro e pela carga (pulsos de combustão, admissão, chocalho do diesel, assobio do turbo), troca de marcha, corte,
     estouro no escapamento, ré com zunido de engrenagem, pneu cantando, rodagem, cascalho, vento, raspar, pancada de suspensão, batida, vidro,
     motor esfriando (tique-taque depois de desligar), motor de arranque mais lento com a bateria fraca
   · câmera: segue com mola, olha para onde o carro vai na derrapagem, FOV abre com a velocidade, tremor do chão; C troca (perto, longe, capô)
   · painel: velocidade, marcha, conta-giros com faixa vermelha, temperatura, avisos. Capô: radiador e água, 7 completa o radiador, 8 alinha rodas
   · salvar: amassados, vidros, faróis, rodas, radiador e temperatura ficam na campanha (A8) */
const SVKF={hits:0,pb:[],step:1/240,cam:0,sk:null,sm:null,hudT:0,loadP:null,dmat:null,dbg:false,lastT:0,parkT:0};
const SVKF_VLO=1.4;
/* m kg · cgH altura do centro de massa · cgZ centro de massa à frente do meio · dr tração (F, R, A) · T torque máx. N·m · idle/red giro
   pk ponto de torque máximo (fração do giro máx.) · g marchas · rv ré · fd diferencial · cda área×arrasto · crr rolamento · fn freq. da suspensão
   ze amortecimento · tr curso até o batente · arb barras (N/m) · mu aderência · st esterço máx. (rad) · cyl cilindros · abs · dsl diesel · tb turbo
   Iw inércia da roda · ex escapamento (x, y) · hb freio de mão */
const SVKF_SPEC={
  sedan:{m:1250,cgH:0.55,cgZ:0.14,dr:'F',T:155,idle:800,red:6300,pk:0.62,g:[3.45,1.94,1.29,0.97,0.78],rv:3.2,fd:4.06,cda:0.68,crr:0.012,fn:[1.45,1.6],ze:0.36,tr:0.11,arb:[17000,9000],mu:1.0,st:0.61,cyl:4,abs:1,dsl:0,tb:0,Iw:1.0,ex:[0.42,0.27],hb:0.55,hn:[404,508]},
  hatch:{m:1010,cgH:0.52,cgZ:0.16,dr:'F',T:105,idle:850,red:6400,pk:0.6,g:[3.73,2.05,1.32,0.97,0.76],rv:3.3,fd:4.2,cda:0.62,crr:0.012,fn:[1.6,1.75],ze:0.36,tr:0.1,arb:[15000,8000],mu:1.0,st:0.64,cyl:4,abs:1,dsl:0,tb:0,Iw:0.9,ex:[0.4,0.26],hb:0.55,hn:[440,554]},
  picape:{m:1880,cgH:0.74,cgZ:0.32,dr:'R',T:300,idle:750,red:4300,pk:0.45,g:[4.1,2.4,1.5,1.0,0.79],rv:3.8,fd:3.9,cda:1.05,crr:0.014,fn:[1.25,1.55],ze:0.32,tr:0.14,arb:[19000,6000],mu:0.98,st:0.58,cyl:4,abs:1,dsl:1,tb:1,Iw:1.6,ex:[0.55,0.33],hb:0.6,hn:[349,440]},
  caminhao:{m:6800,cgH:1.15,cgZ:0.45,dr:'A',T:720,idle:600,red:2800,pk:0.5,g:[5.6,3.3,2.1,1.4,1.0],rv:5.4,fd:5.0,cda:4.2,crr:0.011,fn:[1.7,1.6],ze:0.3,tr:0.16,arb:[60000,40000],mu:0.92,st:0.55,cyl:6,abs:0,dsl:1,tb:1,Iw:7,ex:[0.9,0.6],hb:0.5,hn:[196,247]}};
/* chão: aderência, rolamento (×), aspereza (m), cor da marca de pneu, poeira */
const SVKF_SURF=[
  {mu:0.62,rr:4,ru:0.02,mk:[0.2,0.16,0.08],du:0x6a6248,n:'grama'},      /* grass */
  {mu:1.0,rr:1,ru:0.003,mk:[0.04,0.04,0.045],du:0,n:'asfalto'},         /* road */
  {mu:0.95,rr:1.1,ru:0.005,mk:[0.05,0.05,0.05],du:0,n:'calçada'},       /* side */
  {mu:0.85,rr:1.2,ru:0.004,mk:[0.06,0.05,0.04],du:0,n:'piso'},          /* floor */
  {mu:0.92,rr:1.1,ru:0.005,mk:[0.05,0.05,0.05],du:0,n:'concreto'},      /* conc */
  {mu:0.68,rr:3,ru:0.032,mk:[0.24,0.18,0.1],du:0x7a6a50,n:'terra'},     /* dirt */
  {mu:0.55,rr:5,ru:0.045,mk:[0.16,0.13,0.07],du:0x5a5038,n:'mato'},     /* forest */
  {mu:0.62,rr:4,ru:0.02,mk:[0.2,0.16,0.08],du:0x6a6248,n:'grama'},      /* park */
  {mu:0.5,rr:6,ru:0.03,mk:[0.1,0.1,0.1],du:0,n:'água'}];                /* water */

/* ---------------- estado da física de cada carro ---------------- */
function svKfS(D){ if(!D.fxS) D.fxS={dn:[],wd:[0,0,0,0],gw:{f:0,fx:0,fy:0,b:0,L:0,R:0},lt:0,tp:22,co:1,cl:1,bl:[]}; return D.fxS; }
function svKfInit(D){ if(D._fx) return D._fx; const V=D.V, sp=SVKF_SPEC[V.id]||SVKF_SPEC.sedan, m=sp.m*(D.burnt?0.78:1), S2=svKfS(D);
  const H=1.35, c=Math.cos(D.h), s=Math.sin(D.h);
  const F={sp,m,cgZ:sp.cgZ,Iy:m*(V.L*V.L+V.W*V.W)/12,Ip:m*(V.L*V.L*0.75+H*H)/12,Ir:m*(V.W*V.W+H*H)/12*1.1,
    cx:D.x+s*sp.cgZ,cz:D.z+c*sp.cgZ,vx:0,vz:0,w:0,y:0,vy:0,p:0,vp:0,r:0,vr:0,
    rpm:0,rpmW:0,gear:0,shT:0,thr:0,brk:0,hb:0,thrE:0,boost:0,cut:0,mis:0,misT:0,revT:0,fwdT:0,steer:0,G:0,omD:0,Td:0,
    sq:0,rough:0,scr:0,scrT:0,sleep:true,sleepT:0,hitT:0,burn:0,smT:0,exT:0,tick:0,tickT:0,thumpT:0,crank:0,ckT:0,ckN:0,lastSnd:0,
    fwd:0,lat:0,ax:0,ay:0,vprev:[0,0],abs:false,flare:0,warn:{},bumps:[],cam:{x:D.x,y:1.4,z:D.z,init:false},wheels:[]};
  const zs=V.whp.map(p=>p[2]-F.cgZ), a=Math.max(...zs), b=-Math.min(...zs);
  V.whp.forEach((p,i)=>{ const lz=p[2]-F.cgZ, front=p[2]>0, st0=m*9.81*(front?b:a)/(a+b)/2, mc=st0/9.81, fn=sp.fn[front?0:1], k=mc*Math.pow(2*Math.PI*fn,2);
    F.wheels.push({i,lx:p[0],lz,front,r:V.wr,w:V.ww,st0,k,c:2*sp.ze*Math.sqrt(k*mc),comp:0,cv:0,Fz:st0,Fs:0,fy:0,_fy:0,_s:0,om:0,ang:0,
      drv:sp.dr==='A'||(sp.dr==='F')===front,steer:front,del:0,road:0,roadV:0,surf:1,mu:1,slip:0,slv:0,mk:null,bs:false}); });
  F.wb=a+b; F.tw=Math.abs(V.whp[0][0]-V.whp[1][0]);
  D._fx=F; svKfPts(F,V); return F; }
function svKfPts(F,V){ if(F.pts) return F.pts; const hw=V.W/2-0.03, hl=V.L/2-0.03, ch=0.14, P=[];
  const nx=Math.max(2,Math.ceil((2*hw-2*ch)/0.42)), nz=Math.max(3,Math.ceil((2*hl-2*ch)/0.42));
  for(let i=0;i<=nx;i++){ const x=-hw+ch+(2*hw-2*ch)*i/nx; P.push([x,hl],[x,-hl]); }
  for(let i=0;i<=nz;i++){ const z=-hl+ch+(2*hl-2*ch)*i/nz; P.push([hw,z],[-hw,z]); }
  for(const a of [1,-1]) for(const b of [1,-1]) P.push([a*(hw-ch*0.4),b*(hl-ch*0.4)]);
  F.pts=P.map(([x,z])=>[x,z-F.cgZ]); F.hw=V.W/2; F.hl=V.L/2; return F.pts; }
/* origem do modelo (D.x, D.z) a partir do centro de massa */
function svKfSync(D,F){ const s=Math.sin(D.h), c=Math.cos(D.h); D.x=F.cx-s*F.cgZ; D.z=F.cz-c*F.cgZ; D.v=F.vx*s+F.vz*c; }
function svKfWake(D){ const F=D._fx||svKfInit(D); F.sleep=false; F.sleepT=0; }

/* ---------------- pneu: fórmula mágica com escorregamento combinado ---------------- */
function svKfMF(s){ const x=10*s; return Math.sin(1.9*Math.atan(x-0.97*(x-Math.atan(x)))); }
function svKfTire(W,Fz,mu,vl,vt,om){ const den=Math.max(Math.abs(vl),SVKF_VLO), sx=(om*W.r-vl)/den, sy=vt/den*1.05, s=Math.hypot(sx,sy);
  if(s<1e-7||Fz<=0){ W._fy=0; W._s=0; return 0; } const k=mu*Fz*svKfMF(s)/s; W._fy=-k*sy; W._s=s; return k*sx; }
function svKfCurve(sp,x){ x=clamp(x,0,1.05); if(sp.dsl) return x<sp.pk?0.5+0.5*Math.sin(x/sp.pk*Math.PI/2):1-0.42*Math.pow((x-sp.pk)/(1-sp.pk),1.5);
  return x<sp.pk?0.6+0.4*Math.sin(x/sp.pk*Math.PI/2):1-0.35*Math.pow((x-sp.pk)/(1-sp.pk),2); }

/* ---------------- chão embaixo de cada roda ---------------- */
function svKfGK(x,z){ const gx=Math.floor(x/S), gz=Math.floor(z/S), u=gx-SV.OX; if(u<0||gz<0||u>=SV.CW||gz>=SV.CH||!SV.GK) return 1; return SV.GK[gz*SV.CW+u]; }
function svKfRoad(D,F,W,x,z){ const k=svKfGK(x,z), SF=SVKF_SURF[k]||SVKF_SURF[1]; W.surf=k; W.mu=SF.mu;
  let y=SF.ru*(Math.sin(x*1.7+z*0.6)*0.5+Math.sin(x*0.53-z*2.1+1.3)*0.3+Math.sin(x*3.9+z*3.1)*0.2);
  /* meio-fio: lombada curta na divisa entre rua e calçada (a calçada é desenhada no mesmo nível) */
  if(k===SVG.side||k===SVG.road){ const fx=x/S-Math.floor(x/S), fz=z/S-Math.floor(z/S), o=k===SVG.side?SVG.road:SVG.side, e=0.045;
    for(const [d,ax] of [[fx,-1],[1-fx,1]]) if(d<e&&svKfGK(x+ax*S*0.6,z)===o) y+=0.055*Math.sin((1-d/e)*Math.PI/2);
    for(const [d,az] of [[fz,-1],[1-fz,1]]) if(d<e&&svKfGK(x,z+az*S*0.6)===o) y+=0.055*Math.sin((1-d/e)*Math.PI/2); }
  /* corpos e coisas atropeladas */
  for(const b of F.bumps){ const d=Math.hypot(b.x-x,b.z-z); if(d<0.55) y+=b.h*Math.cos(d/0.55*Math.PI/2); }
  return y; }

/* ---------------- câmbio, motor e entrada ---------------- */
function svKfInput(D,F,dt){ const gy=IN.my||0, gx=IN.mx||0, kW=!!(keys.KeyW||keys.ArrowUp||gy<-0.35), kS=!!(keys.KeyS||keys.ArrowDown||gy>0.35), hb=!!keys.Space;
  let st=((keys.KeyA||keys.ArrowLeft)?1:0)-((keys.KeyD||keys.ArrowRight)?1:0); if(Math.abs(gx)>0.2) st=-gx;
  if(!kW) D.needRel=false; const sp=F.sp, vF=D.v;
  /* partida: ligação direta na primeira vez (2,6 s), depois a chave (0,75 s); bateria fraca gira mais devagar */
  if(!D.run){ if(kW&&!D.needRel){ const need=(D.hot?0.75:2.6)*(D.bat<0.3?1.5:1); if(F.crank===0){ F.ckN=0; } F.crank+=dt; F.ckT-=dt;
      if(F.ckT<=0){ const rate=lerp(2.4,5.6,clamp(D.bat*1.4,0,1))*(sp.dsl?0.8:1); F.ckT=1/rate; svKfCrankSnd(D,F); F.ckN++; }
      if(F.crank>=need){ F.crank=0; D.needRel=true; const why=D.bat<0.08?'A bateria está descarregada.':D.eng<=0.02?'O motor está quebrado.':D.fuel<=0.002?'O tanque está vazio.':svKfS(D).tp>128?'O motor fundiu.':null; const first=!D.hot; D.hot=true; D.bat=Math.max(0,D.bat-0.04);
        if(why){ toast(why+(first?' Pelo menos a ligação direta ficou feita.':''),{bad:true}); try{ Snd.ui('deny'); }catch(e){} }
        else if(D.eng<0.25&&Math.random()<0.55){ toast('O motor tossiu e não pegou. Tente de novo.',{bad:true}); try{ svKfPop(D,F,0.8); }catch(e){} }
        else { D.run=true; F.rpm=sp.idle*1.9; F.flare=1.2; F.gear=0; try{ Snd.sample('car_start',{vol:0.75,rate:sp.dsl?0.9:1.3,prio:true}); }catch(e){} try{ svNoise(D.x,D.z,30,'motor'); }catch(e){}
          for(let i=0;i<5;i++) svKfExhaust(D,F,svKfS(D).tp<45?0xd8d8d8:0x9a9a9a,0.5); toast('O motor pegou!'); } } }
    else F.crank=0; }
  /* marchas: parado, segurar S engata a ré; segurar W volta para D */
  const still=Math.abs(vF)<0.7;
  if(D.run){ if(F.gear===0&&kW&&!D.needRel&&still) svKfShift(F,1,true);
    if(F.gear>=0&&kS&&!kW&&still){ F.revT+=dt; if(F.revT>0.35){ svKfShift(F,-1,true); F.revT=0; } } else F.revT=0;
    if(F.gear<0&&kW&&!kS&&still){ F.fwdT+=dt; if(F.fwdT>0.35){ svKfShift(F,1,true); F.fwdT=0; } } else F.fwdT=0; }
  const tq=D.run&&F.gear!==0?(F.gear<0?kS:kW):false, bq=F.gear<0?kW:kS;
  F.thr=clamp(F.thr+(tq&&!D.needRel?dt/(Math.abs(vF)<6?0.5:0.2):-dt/0.1),0,1); F.brk=clamp(F.brk+(bq?dt/0.22:-dt/0.12),0,1); F.hb=hb?1:0;
  /* direção: menos esterço com velocidade, volta sozinha */
  const sv=Math.abs(vF), mx=sp.st/(1+Math.pow(sv/9,2)), tgt=st*mx, rate=(st?lerp(1.7,0.7,clamp(sv/30,0,1)):2.6)*dt;
  F.steer+=clamp(tgt-F.steer,-rate,rate);
  D.brk=F.brk>0.1||F.hb>0; }
function svKfShift(F,g,quiet){ if(F.gear===g) return; const up=g>F.gear&&F.gear>0; F.gear=g; F.shT=quiet?0.12:0.28; F.shUp=up; F.shN=(F.shN||0)+1; F.clunk=quiet?0.6:up?0.35:0.5; }
function svKfGearAuto(D,F,dt){ const sp=F.sp; if(!D.run||F.gear<=0||F.shT>0) return; F.gT=(F.gT||0)+dt; if(F.gT<0.7) return;
  const x=F.rpmW/sp.red, t=F.thr, slip=F.wspin>0.25;
  if(F.gear<sp.g.length&&x>lerp(0.42,0.9,t)&&!slip){ svKfShift(F,F.gear+1); F.gT=0; }
  else if(F.gear>1&&x<lerp(0.25,0.5,t)*(t>0.9?1.25:1)){ const r=sp.g[F.gear-2]/sp.g[F.gear-1]; if(x*r<0.92){ svKfShift(F,F.gear-1); F.gT=0; } } }
/* motor + conversor: devolve o torque em cada roda motriz (um sub-passo) */
function svKfEngine(D,F,h){ const sp=F.sp, S2=svKfS(D); let om=0, n=0; for(const W of F.wheels) if(W.drv){ om+=W.om; n++; } om/=n||1; F.omD=om;
  const G=F.gear>0?sp.g[F.gear-1]*sp.fd:F.gear<0?sp.rv*sp.fd:0, sg=F.gear<0?-1:1; F.G=G;
  const rpmW=Math.max(0,om*sg)*G*9.5493; F.rpmW=rpmW;
  if(!D.run){ F.rpm=Math.max(0,F.rpm-h*2600); F.thrE=0; F.Td=0; return 0; }
  const cold=clamp((60-S2.tp)/40,0,1), idle=sp.idle*(1+0.3*cold)+(F.flare>0?sp.idle*0.6*F.flare:0), red=sp.red;
  let thr=F.thr; if(F.cut>0){ F.cut-=h; thr=0; if(F.cut<=0) F.cut=0; } if(F.mis>0){ F.mis-=h; thr*=0.25; }
  F.thrE=thr; const hk=0.35+0.65*clamp(D.eng,0,1), bk=sp.tb?0.55+0.45*F.boost:1;
  if(G===0){ const tg=idle+(red*0.82-idle)*thr; F.rpm+=(tg-F.rpm)*Math.min(1,h/(thr>F.rpm/red?0.12:0.25)); if(F.rpm>=red){ F.cut=0.07; F.rpm=red; } F.Td=0; return 0; }
  let target=thr>0.05?Math.max(rpmW,idle+(red*0.3-idle)*thr):Math.max(rpmW,idle);
  if(F.shT>0) target=Math.max(idle,rpmW*(F.shUp?1:1));
  F.rpm+=(target-F.rpm)*Math.min(1,h/(target>F.rpm?0.09:0.14)); if(F.rpm>=red){ F.cut=0.06; F.rpm=Math.min(F.rpm,red); }
  const SR=rpmW/Math.max(F.rpm,1), TR=SR<0.88?1+0.38*(1-SR/0.88):1;
  let Tw;
  if(F.cut>0) Tw=-sp.T*0.04;   /* corte de giro: só tira a injeção */
  else if(thr<0.05&&rpmW>idle*1.08) Tw=-sp.T*(0.07+0.13*F.rpm/red)*Math.min(1,(rpmW-idle)/400);   /* freio motor */
  else Tw=(thr*svKfCurve(sp,F.rpm/red)*sp.T*hk*bk+(1-thr)*sp.T*0.085*Math.max(0,1-SR))*TR;   /* tração + arrasto do conversor */
  Tw*=G*0.88*(F.shT>0?0.3:1); F.Td=Tw*sg/(n||1); return F.Td; }

/* ---------------- um sub-passo de um carro ---------------- */
function svKfStep(D,F,h,drv){ const sp=F.sp, s=Math.sin(D.h), c=Math.cos(D.h), parked=!D.run&&!drv||F.gear===0;
  const Td=drv?svKfEngine(D,F,h):(F.rpm=Math.max(0,F.rpm-h*2600),0);
  const Tb=F.m*9.81*F.wheels[0].r*1.15*F.brk, Thb=F.m*9.81*F.wheels[0].r*sp.hb*0.5*F.hb;
  /* Ackermann: a roda de dentro vira mais */
  const dl=F.steer; let dL=dl, dR=dl; if(Math.abs(dl)>1e-4){ const R=F.wb/Math.tan(dl); dL=Math.atan(F.wb/(R-F.tw/2)); dR=Math.atan(F.wb/(R+F.tw/2)); }
  /* suspensão → carga em cada pneu */
  let sumF=0, mP=0, mR=0; const fr=[], rr=[];
  for(const W of F.wheels){ const comp=-(F.y+W.lz*F.p+W.lx*F.r)+W.road, cv=-(F.vy+W.lz*F.vp+W.lx*F.vr)+W.roadV; W.comp=comp; W.cv=cv;
    let Fs=W.k*comp+W.c*cv; if(comp>sp.tr){ Fs+=W.k*9*(comp-sp.tr)+(cv>0?W.c*2.5*cv:0); if(!W.bs&&cv>0.35){ W.bs=true; F.thump=Math.max(F.thump||0,cv); } } else W.bs=false;
    W.Fs=Fs; (W.front?fr:rr).push(W); }
  for(const [L,k] of [[fr,sp.arb[0]],[rr,sp.arb[1]]]) if(L.length===2){ const [A,B]=L[0].lx>L[1].lx?L:[L[1],L[0]], d=A.comp-B.comp; A.Fs+=k*d; B.Fs-=k*d; }
  for(const W of F.wheels){ W.Fz=Math.max(0,W.st0+W.Fs); const dF=W.Fz-W.st0; sumF+=dF; mP+=W.lz*dF; mR+=W.lx*dF; }
  /* pneus */
  let fx=0, fz=0, tq=0, fF=0, fL=0, spin=0, sq=0, scrub=0;
  const fwx=s, fwz=c, lwx=c, lwz=-s;
  for(const W of F.wheels){ const del=(W.steer?(W.lx>0?dL:dR):0)+W.del, hw=D.h+del, ws=Math.sin(hw), wc=Math.cos(hw);
    const rx=W.lx*lwx+W.lz*fwx, rz=W.lx*lwz+W.lz*fwz, vpx=F.vx+F.w*rz, vpz=F.vz-F.w*rx, vl=vpx*ws+vpz*wc, vt=vpx*wc-vpz*ws;
    const dmg=svKfS(D).wd[W.i]||0, mu=sp.mu*W.mu*(1-0.12*(W.Fz/W.st0-1))*(1-0.35*Math.min(1,dmg))*(D.burnt?0.6:1), Fz=W.Fz;
    /* torques na roda: motor, freio, rolamento */
    let T=W.drv?Td:0, B=(W.front?0.66:0.34)*Tb/2+(W.front?0:Thb)+svKfSurfRR(W)*sp.crr*Fz*W.r*(1+dmg*4);
    if(parked&&(W.drv||!drv)) B=1e9; if(D.burnt) B=1e9;
    const Iw=sp.Iw*(W.drv?1:0.75), F0=svKfTire(W,Fz,mu,vl,vt,W.om), F1=svKfTire(W,Fz,mu,vl,vt,W.om+0.5), kk=Math.max(0,(F1-F0)/0.5), den=Iw+h*W.r*kk;
    let om=W.om+h*(T-W.r*F0)/den; const dB=h*B/den; if(Math.abs(om)<=dB) om=0; else om-=Math.sign(om)*dB;
    if(sp.abs&&F.brk>0.1&&!F.hb&&Math.abs(vl)>2.5&&D.bat>0.05){ const kap=(om*W.r-vl)/Math.abs(vl); if(kap<-0.16){ om=vl*0.86/W.r; F.abs=true; } }
    W.om=om; let Fx=svKfTire(W,Fz,mu,vl,vt,om);
    const msh=Fz/9.81, limL=msh*Math.abs(vl-om*W.r)/h*0.8+Math.abs(T)/W.r; if(Math.abs(Fx)>limL) Fx=Math.sign(Fx)*limL;
    W.fy+=(W._fy-W.fy)*Math.min(1,h*(Math.abs(vl)/0.35+7)); const limT=msh*Math.abs(vt)/h*0.8; if(Math.abs(W.fy)>limT) W.fy=Math.sign(W.fy)*limT;
    const Fy=W.fy, wx=Fx*ws+Fy*wc, wz=Fx*wc-Fy*ws; fx+=wx; fz+=wz; tq+=wx*rz-wz*rx; fF+=wx*fwx+wz*fwz; fL+=wx*lwx+wz*lwz;
    W.ang+=om*h; W.slip=W._s; W.slv=Math.hypot(vl-om*W.r,vt); W.vl=vl; W.del2=del;
    if(W.drv&&W._s>0.3&&Math.abs(om*W.r)>Math.abs(vl)+1.5) spin=Math.max(spin,W._s);
    if(Fz>50&&W.mu>0.9){ const q=clamp((W.slv-1.6)/7,0,1)*clamp(W._s*2.2-0.25,0,1); sq=Math.max(sq,q); } scrub+=W.slv; }
  F.wspin=spin; F.sqT=sq;
  /* ar */
  const sv=Math.hypot(F.vx,F.vz), dr=0.5*1.2*sp.cda*sv; fx-=dr*F.vx; fz-=dr*F.vz;
  /* integra o corpo */
  F.vx+=fx/F.m*h; F.vz+=fz/F.m*h; F.w+=tq/F.Iy*h; F.cx+=F.vx*h; F.cz+=F.vz*h; D.h+=F.w*h;
  F.ax=fF/F.m; F.ay=fL/F.m;
  const ms=F.m*0.9;
  F.vy+=sumF/ms*h; F.vp+=(mP+sp.cgH*fF*0.8)/F.Ip*h; F.vr+=(mR+sp.cgH*fL*0.72)/F.Ir*h;
  F.y+=F.vy*h; F.p+=F.vp*h; F.r+=F.vr*h;
  if(Math.abs(F.p)>0.12){ F.p=Math.sign(F.p)*0.12; F.vp*=-0.3; } if(Math.abs(F.r)>0.15){ F.r=Math.sign(F.r)*0.15; F.vr*=-0.3; } if(F.y<-0.2){ F.y=-0.2; F.vy=Math.max(0,F.vy); }
  if(F.shT>0) F.shT-=h; if(F.flare>0) F.flare=Math.max(0,F.flare-h*0.9);
  svKfSync(D,F); }
function svKfSurfRR(W){ const S2=SVKF_SURF[W.surf]; return S2?S2.rr:1; }

/* ---------------- colisão ---------------- */
function svKfBoxAt(x,z){ const gx=Math.floor(x/S), gz=Math.floor(z/S); if(!inB(gx,gz)) return {b:[gx*S,gz*S,gx*S+S,gz*S+S],ch:'#',gx,gz};
  const ch=grid[gz][gx]; if(ch==='.'||ch==='o') return null; const b=CELLBOX.get(gz*MW+gx);
  if(b===undefined) return {b:[gx*S,gz*S,gx*S+S,gz*S+S],ch,gx,gz}; if(b===null) return null;
  if(Array.isArray(b[0])){ for(const q of b) if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]) return {b:q,ch,gx,gz}; return null; }
  return (x>b[0]&&x<b[2]&&z>b[1]&&z<b[3])?{b,ch,gx,gz}:null; }
function svKfSolid(x,z){ if(svKfBoxAt(x,z)) return true; for(const b of SVKF.pb) if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1) return true; return false; }
function svKfProbe(x,z){ const r=svKfBoxAt(x,z); if(r) return r; for(const b of SVKF.pb) if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1) return {b:[b.x0,b.z0,b.x1,b.z1],ch:'p',prop:b}; return null; }
/* normal para empurrar o ponto para fora da caixa: primeiro a face que ele atravessou, senão a mais rasa com saída livre */
function svKfNormal(px,pz,qx,qz,B){ const [x0,z0,x1,z1]=B; let n=null;
  if(qx<=x0&&px>x0) n=[-1,0,px-x0]; else if(qx>=x1&&px<x1) n=[1,0,x1-px];
  if(qz<=z0&&pz>z0){ const d=pz-z0; if(!n||d<n[2]) n=[0,-1,d]; } else if(qz>=z1&&pz<z1){ const d=z1-pz; if(!n||d<n[2]) n=[0,1,d]; }
  if(n&&!svKfSolid(px+n[0]*(n[2]+0.05),pz+n[1]*(n[2]+0.05))) return n;
  const L=[[-1,0,px-x0],[1,0,x1-px],[0,-1,pz-z0],[0,1,z1-pz]].sort((a,b)=>a[2]-b[2]);
  for(const q of L) if(!svKfSolid(px+q[0]*(q[2]+0.05),pz+q[1]*(q[2]+0.05))) return q; return L[0]; }
/* caixas perto do carro (para as quinas de parede, poste e tronco que entram na lataria) */
function svKfBoxesNear(x,z,R){ const out=[], g0=Math.floor((x-R)/S), g1=Math.floor((x+R)/S), h0=Math.floor((z-R)/S), h1=Math.floor((z+R)/S);
  for(let gz=h0;gz<=h1;gz++) for(let gx=g0;gx<=g1;gx++){ if(!inB(gx,gz)) continue; const ch=grid[gz][gx]; if(ch==='.'||ch==='o'||ch==='c') continue; const b=CELLBOX.get(gz*MW+gx);
    if(b===undefined) out.push({b:[gx*S,gz*S,gx*S+S,gz*S+S],ch,gx,gz}); else if(b){ if(Array.isArray(b[0])) for(const q of b) out.push({b:q,ch,gx,gz}); else out.push({b,ch,gx,gz}); } }
  for(const b of SVKF.pb) if(b.x1>x-R&&b.x0<x+R&&b.z1>z-R&&b.z0<z+R) out.push({b:[b.x0,b.z0,b.x1,b.z1],ch:'p',prop:b}); return out; }
function svKfInner(x,z){ let n=0; for(const [a,b] of [[0.06,0.06],[-0.06,0.06],[0.06,-0.06],[-0.06,-0.06]]) if(svKfSolid(x+a,z+b)) n++; return n!==1; }
function svKfLocal(D,F,x,z){ const s=Math.sin(D.h), c=Math.cos(D.h), dx=x-F.cx, dz=z-F.cz; return [dx*c-dz*s,dx*s+dz*c]; }   /* (lado esquerdo, frente) em relação ao centro de massa */
function svKfContacts(list,h){ const C=[];
  for(const A of list){ const F=A._fx, s=Math.sin(A.h), c=Math.cos(A.h);
    for(const [lx,lz] of F.pts){ const wx=F.cx+lx*c+lz*s, wz=F.cz-lx*s+lz*c, r=svKfProbe(wx,wz); if(!r) continue;
      if(r.ch==='c'){ if(svKfParkedHit(A,F,wx,wz)) continue; }
      const vpx=F.vx+F.w*(wz-F.cz), vpz=F.vz-F.w*(wx-F.cx), n=svKfNormal(wx,wz,wx-vpx*h*1.5,wz-vpz*h*1.5,r.b);
      C.push({A,B:null,px:wx,pz:wz,nx:n[0],nz:n[1],d:n[2],r,e:0.12,mu:0.38}); }
    for(const r of svKfBoxesNear(F.cx,F.cz,Math.hypot(F.hw,F.hl)+0.2)){ const b=r.b;
      for(const [x,z] of [[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]]){ if(svKfInner(x,z)) continue; const [lx,lz0]=svKfLocal(A,F,x,z), lz=lz0+F.cgZ, px=F.hw-Math.abs(lx), pz=F.hl-Math.abs(lz); if(px<=0||pz<=0) continue;
        let ln, d; if(px<pz){ ln=[lx>0?-1:1,0]; d=px; } else { ln=[0,lz>0?-1:1]; d=pz; }   /* empurra o carro para longe da quina */
        C.push({A,B:null,px:x,pz:z,nx:ln[0]*c+ln[1]*s,nz:-ln[0]*s+ln[1]*c,d,r,e:0.12,mu:0.38}); } } }
  /* carro com carro */
  const all=SVCAR.dyn.filter(D=>D._fx&&D.g);
  for(const A of list) for(const B of all){ if(A===B) continue; if(list.indexOf(B)>=0&&list.indexOf(B)<list.indexOf(A)) continue;
    const FA=A._fx, FB=B._fx; if(Math.abs(FA.cx-FB.cx)>7||Math.abs(FA.cz-FB.cz)>7) continue;
    for(const [X,Y] of [[A,B],[B,A]]){ const FX=X._fx, FY=Y._fx, s=Math.sin(X.h), c=Math.cos(X.h), sy=Math.sin(Y.h), cy=Math.cos(Y.h);
      for(const [lx,lz] of FX.pts){ const wx=FX.cx+lx*c+lz*s, wz=FX.cz-lx*s+lz*c, [ux,uz0]=svKfLocal(Y,FY,wx,wz), uz=uz0+FY.cgZ, px=FY.hw-Math.abs(ux), pz=FY.hl-Math.abs(uz); if(px<=0||pz<=0) continue;
        let ln, d; if(px<pz){ ln=[ux>0?1:-1,0]; d=px; } else { ln=[0,uz>0?1:-1]; d=pz; }
        C.push({A:X,B:Y,px:wx,pz:wz,nx:ln[0]*cy+ln[1]*sy,nz:-ln[0]*sy+ln[1]*cy,d,e:0.18,mu:0.3}); } } }
  return C; }
/* impulso acumulado no ponto (n empurra A para fora): quique só acima de 1 m/s, atrito limitado pelo impulso normal acumulado */
function svKfRel(k){ const A=k.A._fx, B=k.B?k.B._fx:null; let vx=A.vx+A.w*k.raz, vz=A.vz-A.w*k.rax; if(B){ vx-=B.vx+B.w*k.rbz; vz-=B.vz-B.w*k.rbx; } return [vx,vz]; }
function svKfApply(k,jx,jz){ const A=k.A._fx, B=k.B?k.B._fx:null; A.vx+=jx/A.m; A.vz+=jz/A.m; A.w+=(k.raz*jx-k.rax*jz)/A.Iy; if(B){ B.vx-=jx/B.m; B.vz-=jz/B.m; B.w-=(k.rbz*jx-k.rbx*jz)/B.Iy; } }
function svKfPrep(k){ const A=k.A._fx, B=k.B?k.B._fx:null; k.rax=k.px-A.cx; k.raz=k.pz-A.cz; if(B){ k.rbx=k.px-B.cx; k.rbz=k.pz-B.cz; }
  const [vx,vz]=svKfRel(k), vn=vx*k.nx+vz*k.nz; k.vn=Math.max(0,-vn); k.bias=k.vn>1?k.e*k.vn:0; k.Jn=0; k.Jt=0;
  let tx=vx-vn*k.nx, tz=vz-vn*k.nz; const tl=Math.hypot(tx,tz); k.vt=tl; if(tl>1e-4){ tx/=tl; tz/=tl; } else { tx=-k.nz; tz=k.nx; } k.tx=tx; k.tz=tz;
  const ca=k.raz*k.nx-k.rax*k.nz, cb=B?k.rbz*k.nx-k.rbx*k.nz:0, ta=k.raz*tx-k.rax*tz, tb=B?k.rbz*tx-k.rbx*tz:0;
  k.km=1/A.m+ca*ca/A.Iy+(B?1/B.m+cb*cb/B.Iy:0); k.kt=1/A.m+ta*ta/A.Iy+(B?1/B.m+tb*tb/B.Iy:0); }
function svKfImp(k){ const [vx,vz]=svKfRel(k), vn=vx*k.nx+vz*k.nz; let J=Math.max(0,k.Jn+(k.bias-vn)/k.km); if(k.cap!=null) J=Math.min(J,k.cap); const dJ=J-k.Jn; k.Jn=J; if(dJ) svKfApply(k,dJ*k.nx,dJ*k.nz);
  const [ux,uz]=svKfRel(k), vt=ux*k.tx+uz*k.tz, lim=k.mu*k.Jn; const Jt=clamp(k.Jt-vt/k.kt,-lim,lim), dT=Jt-k.Jt; k.Jt=Jt; if(dT) svKfApply(k,dT*k.tx,dT*k.tz); k.J=k.Jn; }
function svKfResolve(list,h){ const C=svKfContacts(list,h); if(!C.length) return C;
  /* cerca quebra no tranco, peça construída leva dano: decide antes de empurrar */
  for(const k of C){ const r=k.r; if(!r||k.B) continue; const F=k.A._fx, rax=k.px-F.cx, raz=k.pz-F.cz, vn=-((F.vx+F.w*raz)*k.nx+(F.vz-F.w*rax)*k.nz);
    if(r.gx!=null&&vn>4.5&&typeof svWdDestroy==='function'){ const u=r.gx-SV.OX, kk=r.gz*SV.CW+u; if(u>=0&&u<SV.CW&&SV.SK[kk]===SVS.fence&&!(typeof SVBM!=='undefined'&&SVBM.byCell.get(svCellKey(r.gx,r.gz)))){
      try{ if(svWdDestroy(kk,'carro')){ k.cap=F.m*Math.min(2.2,vn*0.22); k.fence=true; } }catch(e){} } } }
  for(const k of C) svKfPrep(k);
  for(let it=0;it<8;it++) for(const k of C) svKfImp(k);
  for(const k of C) if(k.B&&k.Jn>k.B._fx.m*0.05) svKfWake(k.B);
  /* tira de dentro: média das correções por carro (dividida entre os dois carros pela massa) */
  const acc=new Map(); const add=(D,x,z)=>{ let a=acc.get(D); if(!a){ a={x:0,z:0,n:0}; acc.set(D,a); } a.x+=x; a.z+=z; a.n++; };
  for(const k of C){ if(k.fence) continue; const d=Math.max(0,k.d-0.004)*0.8; if(k.B){ const ma=k.A._fx.m, mb=k.B._fx.m, fa=mb/(ma+mb); add(k.A,k.nx*d*fa,k.nz*d*fa); add(k.B,-k.nx*d*(1-fa),-k.nz*d*(1-fa)); } else add(k.A,k.nx*d,k.nz*d); }
  for(const [D,a] of acc){ const F=D._fx; F.cx+=a.x/a.n; F.cz+=a.z/a.n; svKfSync(D,F); }
  return C; }
/* encostou num carro parado na vaga: tira da grade e vira carro solto (com física) */
function svKfParkedHit(A,F,x,z){ if(!SV.chunks) return false; const vs=Math.hypot(F.vx,F.vz);
  const ci=Math.floor((Math.floor(x/S)-SV.OX)/SV.CK), cj=Math.floor(Math.floor(z/S)/SV.CK);
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const ch=SV.chunks.get((ci+a)+','+(cj+b)); if(!ch) continue;
    for(const q of (ch.g.userData.cars||[])){ const I=q[8]; if(!I) continue; const D=svCarSt(q); if(D.dyn) continue; if(!svCarIn(D,x,z,0.35)) continue;
      if(vs<0.3) return false; try{ svCarDetach(D); }catch(e){ console.warn('[Bunker] carro solto',e); return false; } const G2=svKfInit(D); G2.cx=D.x+Math.sin(D.h)*G2.cgZ; G2.cz=D.z+Math.cos(D.h)*G2.cgZ; svKfWake(D); return true; } }
  return false; }

/* ---------------- dano ---------------- */
function svKfHit(D,px,pz,nx,nz,vn,other,kind){ const F=D._fx, S2=svKfS(D); if(vn<0.8) return; SVKF.hits++; SVKF.lastHit=[Math.round(vn*10)/10,kind];
  const s=Math.sin(D.h), c=Math.cos(D.h), dx=px-D.x, dz=pz-D.z, lx=dx*c-dz*s, lz=dx*s+dz*c, nlx=nx*c-nz*s, nlz=nx*s+nz*c, hl=D.V.L/2, hw=D.V.W/2;
  const mr=other?clamp(2*other._fx.m/(F.m+other._fx.m),0.3,1.6):1.15, sev=Math.max(0,vn-1.4)*mr;
  const front=lz>hl-0.95, rear=lz<-(hl-0.95), side=!front&&!rear, me=D===SVCAR.drive;
  if(sev>0.3){ const dep=Math.min(0.34,sev*0.028), ly=D.V.yH*(0.55+Math.random()*0.25); svKfDent(D,lx,ly,lz,nlx,nlz,dep,true);
    S2.dn.push([+lx.toFixed(2),+ly.toFixed(2),+lz.toFixed(2),+nlx.toFixed(2),+nlz.toFixed(2),+dep.toFixed(3)]); if(S2.dn.length>36) S2.dn.splice(0,S2.dn.length-36); }
  /* motor e radiador (frente), rodas (perto da batida), faróis e lanternas, vidros */
  if(front&&sev>2.5){ D.eng=Math.max(0,D.eng-Math.pow((sev-2.5)/12,1.5)*0.38); S2.co=Math.max(0,S2.co-(sev-2.5)*0.065); S2.cl=Math.max(0,S2.cl-(sev-2.5)*0.04); }
  else if(sev>6) D.eng=Math.max(0,D.eng-(sev-6)*0.01);
  for(const W of F.wheels){ const d=Math.hypot(lx-W.lx,lz-(W.lz+F.cgZ)); if(d<1.0&&sev>3){ S2.wd[W.i]=Math.min(1.2,(S2.wd[W.i]||0)+(sev-3)*0.05*(1-d)); svKfWheelDmg(D); } }
  if(sev>2.8){ const sd=lx>0?1:2; if(front) svKfLight(D,'h',sd); if(rear) svKfLight(D,'t',sd); }
  if(front&&sev>8.5) svKfGlass(D,'f',lx,0,sev);
  if(rear&&sev>7) svKfGlass(D,'b',lx,0,sev);
  if(side&&sev>4.5) svKfGlass(D,lx>0?'L':'R',lx,lz,sev);
  /* fogo depois de batida muito forte com o motor acabado */
  if(front&&D.eng<=0.02&&sev>9&&!F.burn&&Math.random()<0.4){ F.burn=30+Math.random()*30; if(D.run){ D.run=false; } toast('O motor pegou fogo!',{bad:true}); }
  if(D.eng<=0&&D.run){ D.run=false; toast('O motor morreu na batida.',{bad:true}); }
  /* som, tremor, barulho para os zumbis, alarme */
  svKfCrashSnd(D,vn*mr,px,pz,kind);
  if(me){ try{ shake(Math.min(1.1,0.06+sev*0.055)); }catch(e){} }
  if(vn>2.5){ try{ svNoise(px,pz,16+vn*2.4); }catch(e){} for(const X of [D,other]){ if(!X) continue; const A=svCarAlarm(X); if(A&&A.st==='armed') try{ svZAlarmTrigger(A,'A batida disparou o alarme!'); }catch(e){} } }
  /* o motorista se machuca */
  if(me&&sev>9){ try{ hurtPlayer(Math.min(90,(sev-9)*5.5)); }catch(e){} if(sev>15&&typeof SVW!=='undefined'){ SVW.wounds.push('arr'); try{ svWoundHud(); }catch(e){} toast('Você se cortou nos cacos de vidro.',{bad:true}); } }
  if(me&&sev>8&&!(F.warn.crash>G.t-3)){ F.warn.crash=G.t; toast(sev>14?'Batida feia! O carro sentiu muito.':'Batida forte!',{bad:true}); }
  try{ emit('spark',px,0.5,pz,Math.min(16,2+Math.round(vn)),3+vn*0.3,0.45,9); }catch(e){} }
function svKfWheelDmg(D){ const F=D._fx, S2=svKfS(D); if(!F) return; for(const W of F.wheels){ const d=S2.wd[W.i]||0; W.del=(W.lx>0?1:-1)*(W.front?0.07:0.035)*d*((W.i*7919)%3?1:-1); } }
/* amassar: empurra os vértices perto do ponto, com ruga e tinta raspada; refaz a normal só dos triângulos mexidos */
function svKfDent(D,lx,ly,lz,nx,nz,dep,live){ if(!D.fxM) return; const R=0.5+dep*1.7, R2=R*R, nl=Math.hypot(nx,nz)||1; nx/=nl; nz/=nl;
  for(const M of D.fxM){ const geo=M.m.geometry, P=geo.attributes.position, a=P.array, o=M.orig, cA=geo.attributes.color.array, tg=M.tags, dirty=M.dirty; let any=false;
    for(let i=0;i<a.length;i+=3){ const dx=o[i]-lx, dy=(o[i+1]-ly)*0.75, dz=o[i+2]-lz, d2=dx*dx+dy*dy+dz*dz; if(d2>R2) continue;
      const k=1-Math.sqrt(d2)/R, w=k*k*(3-2*k), nz2=svCaNoise(o[i]*3.1,o[i+1]*2.7,o[i+2]*3.3), amt=dep*w*(0.65+0.7*nz2);
      a[i]+=nx*amt; a[i+2]+=nz*amt; a[i+1]+=(nz2-0.4)*amt*0.45;
      const ex=a[i]-o[i], ey=a[i+1]-o[i+1], ez=a[i+2]-o[i+2], el=Math.hypot(ex,ey,ez); if(el>0.48){ const f=0.48/el; a[i]=o[i]+ex*f; a[i+1]=o[i+1]+ey*f; a[i+2]=o[i+2]+ez*f; }
      if(tg[i/3]===1&&live){ const t=Math.min(0.5,w*dep*3.5)*(0.5+nz2); cA[i]+=(0.5-cA[i])*t; cA[i+1]+=(0.49-cA[i+1])*t; cA[i+2]+=(0.47-cA[i+2])*t; }   /* tinta raspada: aparece o metal/primer */
      dirty[(i/9)|0]=1; any=true; }
    if(any){ svKfNormals(geo,dirty); P.needsUpdate=true; geo.attributes.color.needsUpdate=true; } } }
const _kfA=new THREE.Vector3(), _kfB=new THREE.Vector3(), _kfC=new THREE.Vector3();
function svKfNormals(geo,dirty){ const a=geo.attributes.position.array, n=geo.attributes.normal.array;
  for(let t=0;t<dirty.length;t++){ if(!dirty[t]) continue; dirty[t]=0; const i=t*9; _kfA.set(a[i+3]-a[i],a[i+4]-a[i+1],a[i+5]-a[i+2]); _kfB.set(a[i+6]-a[i],a[i+7]-a[i+1],a[i+8]-a[i+2]); _kfC.crossVectors(_kfA,_kfB);
    const l=_kfC.length(); if(l<1e-9) continue; _kfC.multiplyScalar(1/l); for(let j=0;j<3;j++){ n[i+j*3]=_kfC.x; n[i+j*3+1]=_kfC.y; n[i+j*3+2]=_kfC.z; } }
  geo.attributes.normal.needsUpdate=true; }
/* sangue na lataria (tinta de perto fica vermelho-escura) */
function svKfBlood(D,lx,ly,lz,amt,re){ if(!D.fxM) return; const R=0.45+amt*0.4; for(const M of D.fxM){ const geo=M.m.geometry, o=M.orig, cA=geo.attributes.color.array, tg=M.tags; let any=false;
    for(let i=0;i<o.length;i+=3){ if(tg[i/3]===2) continue; const dx=o[i]-lx, dy=o[i+1]-ly, dz=o[i+2]-lz, d=Math.hypot(dx,dy,dz); if(d>R) continue; const w=(1-d/R)*amt*(0.4+0.6*svCaNoise(o[i]*7,o[i+1]*7,o[i+2]*7));
      cA[i]+=(0.22-cA[i])*w; cA[i+1]+=(0.02-cA[i+1])*w; cA[i+2]+=(0.015-cA[i+2])*w; any=true; }
    if(any) geo.attributes.color.needsUpdate=true; }
  if(re) return; const S2=svKfS(D); S2.bl.push([+lx.toFixed(2),+ly.toFixed(2),+lz.toFixed(2),+amt.toFixed(2)]); if(S2.bl.length>16) S2.bl.shift(); }
/* faróis (h) e lanternas (t): bit 1 esquerdo, 2 direito */
function svKfLight(D,k,sd,quiet){ const S2=svKfS(D), bit=(k==='h'?1:4)*sd; if(S2.lt&bit) return; S2.lt|=bit; svKfLightsVis(D);
  if(!quiet) try{ const o=Snd.out(0.5,0,0.2,null); if(o){ const t=Snd.now; for(let i=0;i<4;i++) Snd.burstTo(o,{t:t+i*0.025+Math.random()*0.02,type:'highpass',freq:4000+Math.random()*3000,dur:0.03,gain:0.35}); } }catch(e){}
  if(D.g&&D.fxM){ const V=D.V, s=sd===1?1:-1, z=k==='h'?V.L/2:-V.L/2; const tag=k==='h'?3:4; for(const M of D.fxM){ const geo=M.m.geometry, o=M.orig, cA=geo.attributes.color.array; let any=false;
      for(let i=0;i<o.length;i+=3){ if(M.tags[i/3]!==tag) continue; if(Math.sign(o[i])!==s) continue; cA[i]*=0.25; cA[i+1]*=0.25; cA[i+2]*=0.25; any=true; } if(any) geo.attributes.color.needsUpdate=true; } } }
function svKfLightsVis(D){ const S2=svKfS(D); if(!D.fxSp) return; for(const q of D.fxSp){ const bit=(q.k==='h'?1:q.k==='t'?4:16)*(q.sd===1?1:2); q.s.visible=!(S2.lt&bit)&&!(q.k==='r'&&(S2.lt&((q.sd===1?4:8)))); } }
/* vidros: f para-brisa (trinca), b traseiro (trinca), L/R laterais (estouram) */
function svKfGlass(D,w,lx,lz,sev,quiet){ const S2=svKfS(D), gw=S2.gw;
  if(w==='f'||w==='b'){ const lv=Math.min(1,0.3+sev*0.05); if(gw[w]>=lv-0.02) return; gw[w]=lv; if(w==='f'){ gw.fx=clamp(lx/(D.V.W/2),-0.8,0.8); } svKfCrack(D,w); if(!quiet) svKfGlassSnd(D,0.6); return; }
  if(gw[w]) return; gw[w]=1; svKfShatter(D,w); if(!quiet){ svKfGlassSnd(D,1); const c=Math.cos(D.h), s=Math.sin(D.h), x=D.x+(w==='L'?1:-1)*D.V.W/2*c, z=D.z-(w==='L'?1:-1)*D.V.W/2*s; try{ emit('elec',x,1.1,z,14,2.2,0.7,9); }catch(e){} } }
function svKfShatter(D,w){ if(!D.fxM) return; const M=D.fxM[0], geo=M.m.geometry, a=geo.attributes.position.array, nA=geo.attributes.normal.array, sg=w==='L'?1:-1;
  for(let t=0;t<a.length/9;t++){ const i=t*9; if(M.tags[i/3]!==2) continue; const nx=nA[i]; if(nx*sg<0.6) continue;
    const cx=(a[i]+a[i+3]+a[i+6])/3, cy=(a[i+1]+a[i+4]+a[i+7])/3, cz=(a[i+2]+a[i+5]+a[i+8])/3; for(let j=0;j<3;j++){ a[i+j*3]=cx; a[i+j*3+1]=cy; a[i+j*3+2]=cz; } }
  geo.attributes.position.needsUpdate=true; }
/* trinca: decalque no plano do vidro (o mesmo tipo de material dos furos de bala, sem recompilar) */
function svKfDecalMat(k){ if(!SVKF.dmat) SVKF.dmat={}; if(SVKF.dmat[k]) return SVKF.dmat[k];
  const t=tex(256,256,(g,W,H)=>{ g.clearRect(0,0,W,H); const cx=W/2, cy=H/2;
    if(k==='crack'){ g.strokeStyle='rgba(230,236,240,.85)'; g.lineCap='round';
      for(let i=0;i<14;i++){ let a=i/14*6.283+rand(-0.2,0.2), x=cx, y=cy, L=rand(60,125); g.lineWidth=rand(0.8,1.8); g.beginPath(); g.moveTo(x,y); for(let s=0;s<6;s++){ a+=rand(-0.35,0.35); x+=Math.cos(a)*L/6; y+=Math.sin(a)*L/6; g.lineTo(x,y); } g.stroke(); }
      g.lineWidth=0.9; for(const r of [14,30,52]){ g.beginPath(); for(let a=0;a<6.3;a+=0.35){ const rr=r*rand(0.85,1.15); const x=cx+Math.cos(a)*rr, y=cy+Math.sin(a)*rr; a===0?g.moveTo(x,y):g.lineTo(x,y); } g.stroke(); }
      const gr=g.createRadialGradient(cx,cy,0,cx,cy,22); gr.addColorStop(0,'rgba(235,240,245,.9)'); gr.addColorStop(1,'rgba(235,240,245,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
    else { for(let i=0;i<26;i++){ const r=rand(4,26), x=cx+rand(-70,70), y=cy+rand(-50,50); const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,'rgba(90,6,4,.92)'); gr.addColorStop(0.7,'rgba(70,4,3,.6)'); gr.addColorStop(1,'rgba(60,4,3,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
      g.strokeStyle='rgba(80,5,3,.7)'; for(let i=0;i<10;i++){ const x=cx+rand(-60,60); g.lineWidth=rand(2,5); g.beginPath(); g.moveTo(x,cy+rand(-20,20)); g.lineTo(x+rand(-6,6),cy+rand(40,110)); g.stroke(); } } });
  SVKF.dmat[k]=new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}); return SVKF.dmat[k]; }
function svKfCrack(D,w,kind){ const S2=svKfS(D), Gl=D.fxGl&&D.fxGl[w]; if(!Gl||!D.gi) return; kind=kind||'crack'; const key=w+kind; D.fxDec=D.fxDec||{};
  let m=D.fxDec[key]; const lv=kind==='crack'?S2.gw[w]:1; const sz=Math.min(Gl.w,Gl.h)*(0.45+0.75*lv);
  if(!m){ m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),svKfDecalMat(kind)); m.renderOrder=2; D.gi.add(m); D.fxDec[key]=m;
    const ox=kind==='crack'&&w==='f'?S2.gw.fx*Gl.w*0.3:(Math.random()-0.5)*Gl.w*0.3; m.position.set(Gl.c[0]+ox,Gl.c[1],Gl.c[2]).addScaledVector(_kfA.set(Gl.n[0],Gl.n[1],Gl.n[2]),0.025);
    m.quaternion.setFromUnitVectors(_kfB.set(0,0,1),_kfA); m.rotateZ(Math.random()*6.28); }
  m.scale.set(sz,sz,1); }

/* ---------------- montagem: corpo que balança em cima das rodas ---------------- */
function svKfRig(D){ const g=D.g; if(!g||D.gb) return; const F=svKfInit(D), V=D.V, sp=F.sp;
  const gb=new THREE.Group(), gi=new THREE.Group(); gb.position.set(0,sp.cgH,F.cgZ); gi.position.set(0,-sp.cgH,-F.cgZ); gb.add(gi);
  const keep=new Set((D.wheels||[]).map(w=>w.pv)); for(const o of g.children.slice()) if(!keep.has(o)){ g.remove(o); gi.add(o); } g.add(gb); D.gb=gb; D.gi=gi;
  /* marca cada vértice: 1 pintura, 2 vidro, 3 farol, 4 lanterna */
  const meshes=gi.children.filter(o=>o.isMesh), code=t=>t==='P'?1:t==='G'?2:t==='L'?3:t==='Tl'?4:0; D.fxM=[];
  for(const [m,L] of [[meshes[0],V.gl],[meshes[1],V.mt]]){ if(!m) continue; const n=m.geometry.attributes.position.count, tags=new Uint8Array(n); let j=0;
    for(const p of L){ const c=code(p.col), k=p.p.length/3; tags.fill(c,j,Math.min(n,j+k)); j+=k; }
    m.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage); D.fxM.push({m,tags,orig:Float32Array.from(m.geometry.attributes.position.array),dirty:new Uint8Array(Math.ceil(n/3))}); }
  /* vidros: centro e plano do para-brisa e do vidro de trás */
  D.fxGl={}; if(D.fxM[0]){ const M=D.fxM[0], a=M.orig, nA=M.m.geometry.attributes.normal.array;
    for(const [w,test] of [['f',(nx,ny,nz)=>nz>0.3&&ny>0.15],['b',(nx,ny,nz)=>nz<-0.3&&ny>0.05]]){ let n=0, cx=0, cy=0, cz=0, sx=0, sy=0, sz=0, x0=1e9, x1=-1e9, y0=1e9, y1=-1e9, z0=1e9, z1=-1e9;
      for(let i=0;i<a.length;i+=3){ if(M.tags[i/3]!==2||!test(nA[i],nA[i+1],nA[i+2])) continue; n++; cx+=a[i]; cy+=a[i+1]; cz+=a[i+2]; sx+=nA[i]; sy+=nA[i+1]; sz+=nA[i+2];
        x0=Math.min(x0,a[i]); x1=Math.max(x1,a[i]); y0=Math.min(y0,a[i+1]); y1=Math.max(y1,a[i+1]); z0=Math.min(z0,a[i+2]); z1=Math.max(z1,a[i+2]); }
      if(n<3) continue; const nl=Math.hypot(sx,sy,sz)||1; D.fxGl[w]={c:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],n:[sx/nl,sy/nl,sz/nl],w:(x1-x0)*0.85,h:Math.hypot(y1-y0,z1-z0)*0.85}; } }
  /* faróis e lanternas por lado + luz de ré */
  D.fxSp=[]; for(const o of gi.children){ if(!o.isSprite) continue; if(o.material===D.hlM) D.fxSp.push({s:o,k:'h',sd:o.position.x>0?1:2}); else if(o.material===D.tlM) D.fxSp.push({s:o,k:'t',sd:o.position.x>0?1:2}); }
  const rm=new THREE.SpriteMaterial({map:glowTex,color:0xf0f4ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}); D.rvM=rm;
  for(const s of [1,-1]){ const q=new THREE.Sprite(rm); q.position.set(s*(V.W/2-0.48),V.yH-0.02,-V.L/2-0.08); q.scale.set(0.55,0.55,1); gi.add(q); D.fxSp.push({s:q,k:'r',sd:s>0?1:2}); }
  /* o que ficou salvo da campanha */
  const S2=svKfS(D); for(const d of S2.dn) svKfDent(D,d[0],d[1],d[2],d[3],d[4],d[5],true); for(const b of S2.bl.slice()) svKfBlood(D,b[0],b[1],b[2],b[3],true);
  for(const w of ['L','R']) if(S2.gw[w]) svKfShatter(D,w); for(const w of ['f','b']) if(S2.gw[w]>0) svKfCrack(D,w); if(S2.gw.bf) svKfCrack(D,'f','blood');
  const lt=S2.lt; S2.lt=0; for(const [k,b] of [['h',1],['h',2],['t',4],['t',8]]) if(lt&b){ svKfLight(D,k,b===1||b===4?1:2,true); } S2.lt=lt; svKfLightsVis(D); svKfWheelDmg(D); }

/* ---------------- fumaça, fogo, marcas de pneu ---------------- */
function svKfSmInit(){ if(SVKF.sm) return SVKF.sm; const t=smokeTex(), grp=new THREE.Group(), L=[], Fi=[];
  for(let i=0;i<110;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:0x8a847a,transparent:true,depthWrite:false,opacity:0})); s.visible=false; grp.add(s); L.push({s,vx:0,vy:0,vz:0,life:0,max:1,size:0.3,grow:0.6,op:0.4,rise:0.4}); }
  for(let i=0;i<10;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff8a30,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false})); s.visible=false; grp.add(s); Fi.push({s,life:0,max:0.3,size:1}); }
  grp.name='svfxfumaca'; scene.add(grp); SVKF.sm={L,Fi,i:0,fi:0,grp}; return SVKF.sm; }
function svKfPuff(x,y,z,vx,vy,vz,col,size,life,op,rise,grow){ const M=svKfSmInit(); if(CFG.potato&&Math.random()<0.45) return; const q=M.L[M.i]; M.i=(M.i+1)%M.L.length;
  q.s.visible=true; q.s.position.set(x,y,z); q.vx=vx; q.vy=vy; q.vz=vz; q.life=0; q.max=life*rand(0.75,1.25); q.size=size*rand(0.8,1.2); q.grow=grow==null?size*1.6:grow; q.op=op; q.rise=rise; q.s.material.color.setHex(col); q.s.material.rotation=rand(0,6.28); q.s.material.opacity=0; }
function svKfFlame(x,y,z,size,col){ const M=svKfSmInit(), q=M.Fi[M.fi]; M.fi=(M.fi+1)%M.Fi.length; q.s.visible=true; q.s.position.set(x,y,z); q.life=0; q.max=rand(0.12,0.3); q.size=size; q.s.material.color.setHex(col||0xff8a30); }
function svKfSmFrame(dt){ const M=SVKF.sm; if(!M) return; M.grp.visible=CUR==='surv';
  for(const q of M.L){ if(!q.s.visible) continue; q.life+=dt; const k=q.life/q.max; if(k>=1){ q.s.visible=false; continue; } const dr=Math.exp(-dt*1.4);
    q.vx=q.vx*dr+0.25*dt; q.vz=q.vz*dr+0.1*dt; q.vy=q.vy*dr+q.rise*dt; q.s.position.x+=q.vx*dt; q.s.position.y+=q.vy*dt; q.s.position.z+=q.vz*dt; if(q.s.position.y<0.1){ q.s.position.y=0.1; q.vy=Math.abs(q.vy)*0.3; }
    const sz=q.size+q.grow*q.life; q.s.scale.set(sz,sz,1); q.s.material.opacity=q.op*(k<0.1?k/0.1:1)*Math.pow(1-k,1.3); q.s.material.rotation+=dt*0.35; }
  for(const q of M.Fi){ if(!q.s.visible) continue; q.life+=dt; const k=q.life/q.max; if(k>=1){ q.s.visible=false; continue; } const sz=q.size*(0.7+0.5*Math.sin(k*Math.PI)); q.s.scale.set(sz,sz*1.3,1); q.s.material.opacity=Math.sin(k*Math.PI)*0.9; q.s.position.y+=dt*1.5; } }
function svKfW2(D,lx,y,lz){ const s=Math.sin(D.h), c=Math.cos(D.h); return [D.x+lx*c+lz*s,y,D.z-lx*s+lz*c]; }
function svKfExhaust(D,F,col,op){ const sp=F.sp, [x,y,z]=svKfW2(D,-sp.ex[0],sp.ex[1],-D.V.L/2-0.08), fx=-Math.sin(D.h), fz=-Math.cos(D.h);
  svKfPuff(x,y,z,F.vx*0.6+fx*rand(0.6,1.4),rand(0.15,0.5),F.vz*0.6+fz*rand(0.6,1.4),col,0.16,rand(1.2,2.2),op,0.35,0.55); }
function svKfSkInit(){ if(SVKF.sk) return SVKF.sk; const N=1500, pos=new Float32Array(N*18), col=new Float32Array(N*18), g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color',new THREE.BufferAttribute(col,3).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0,0);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.62,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
  m.frustumCulled=false; m.renderOrder=1; m.name='svfxmarcas'; scene.add(m); SVKF.sk={N,pos,col,g,m,i:0,n:0,dirty:false}; return SVKF.sk; }
function svKfSkAdd(ax,az,bx,bz,w,C,k){ const K=svKfSkInit(), dx=bx-ax, dz=bz-az, d=Math.hypot(dx,dz)||1, px=-dz/d*w/2, pz=dx/d*w/2, y=0.016, o=K.i*18;
  K.pos.set([ax+px,y,az+pz, ax-px,y,az-pz, bx+px,y,bz+pz, ax-px,y,az-pz, bx-px,y,bz-pz, bx+px,y,bz+pz],o);
  const r=lerp(0.2,C[0],k), g=lerp(0.2,C[1],k), b=lerp(0.2,C[2],k); for(let j=0;j<6;j++){ K.col[o+j*3]=r; K.col[o+j*3+1]=g; K.col[o+j*3+2]=b; }
  K.i=(K.i+1)%K.N; K.n=Math.min(K.N,K.n+1); K.dirty=true; }
function svKfSkFrame(){ const K=SVKF.sk; if(!K) return; K.m.visible=CUR==='surv'; if(!K.dirty) return; K.dirty=false; K.g.setDrawRange(0,K.n*6); K.g.attributes.position.needsUpdate=true; K.g.attributes.color.needsUpdate=true; }
function svKfSkClear(){ const K=SVKF.sk; if(!K) return; K.n=0; K.i=0; K.g.setDrawRange(0,0); }
/* por quadro: fumaça do motor, vapor, escapamento, fogo, pneus */
function svKfFxFrame(D,F,dt){ const S2=svKfS(D), V=D.V, sv=Math.hypot(F.vx,F.vz), [hx,hy,hz]=svKfW2(D,0,V.yH+0.12,V.L/2-0.75);
  F.smT-=dt; if(F.smT<=0){ F.smT=0.05;
    const bad=D.eng<0.6&&(D.run||F.burn>0||F.hitT>G.t-6), r=(0.6-D.eng)*16;
    if(bad&&Math.random()<r*0.05){ const k=clamp((0.45-D.eng)/0.4,0,1), col=D.eng<0.22?0x1a1918:D.eng<0.4?0x4a4844:0xa8a6a0;
      svKfPuff(hx+rand(-0.3,0.3),hy,hz+rand(-0.3,0.3),F.vx*0.5,rand(0.4,0.9),F.vz*0.5,col,0.35+0.4*k,rand(2.2,3.8),0.25+0.4*k,0.7,0.9+0.6*k); }
    if((S2.tp>108||(S2.cl<0.25&&D.run))&&Math.random()<(S2.tp>108?0.7:0.25)) svKfPuff(hx+rand(-0.4,0.4),hy,hz+rand(-0.2,0.2),F.vx*0.5,rand(0.8,1.6),F.vz*0.5,0xf2f2f2,0.3,rand(1,1.8),0.35,1.1,1.2);
    if(D.run){ F.exT-=0.05; const thr=F.thrE, cold=S2.tp<45, oil=D.oil<0.12, dsl=F.sp.dsl&&thr>0.6&&F.rpm<F.sp.red*0.6;
      if(F.exT<=0){ F.exT=lerp(0.45,0.08,thr); if(cold||oil||dsl||D.eng<0.35||Math.random()<0.15) svKfExhaust(D,F,dsl?0x222120:oil?0x7a88a0:cold?0xdadada:D.eng<0.35?0x4a4846:0xa0a0a0,dsl?0.5:oil?0.35:cold?0.28:0.14); } }
    if(F.burn>0){ for(let i=0;i<2;i++) svKfPuff(hx+rand(-0.4,0.4),hy+0.2,hz+rand(-0.4,0.4),F.vx*0.3,rand(1,2),F.vz*0.3,0x141312,0.7,rand(3,5),0.6,1.2,1.4); } }
  if(F.burn>0){ F.burn-=dt; for(let i=0;i<2;i++) if(Math.random()<dt*28) svKfFlame(hx+rand(-0.45,0.45),hy+rand(0,0.25),hz+rand(-0.4,0.4),rand(0.5,1.1),Math.random()<0.5?0xff7a20:0xffb040);
    if(Math.random()<dt*0.6) try{ Snd.sample('fire_burst',{vol:0.35,x:hx,z:hz,range:30}); }catch(e){}
    if(D===SVCAR.drive&&Math.random()<dt*0.8){ try{ hurtPlayer(4); }catch(e){} if(!(F.warn.fire>G.t-4)){ F.warn.fire=G.t; toast('O carro está pegando fogo! Saia (E).',{bad:true}); } }
    for(const z of zombies){ if(z.dead) continue; if(Math.hypot(z.pos.x-hx,z.pos.z-hz)<1.8&&Math.random()<dt*2) try{ damageZombie(z,25,'body','fogo',{x:z.pos.x,y:1,z:z.pos.z}); }catch(e){} }
    if(F.burn<=0){ F.burn=0; D.eng=0; } }
  /* pneus: fumaça no asfalto, poeira e terra no chão mole, marcas */
  for(const W of F.wheels){ const SF=SVKF_SURF[W.surf]||SVKF_SURF[1], s=Math.sin(D.h), c=Math.cos(D.h), lz=W.lz+F.cgZ, x=D.x+W.lx*c+lz*s, z=D.z-W.lx*s+lz*c;
    const slide=W.Fz>40&&W.slv>2.2&&W._s>0.22, ink=clamp((W.slv-2)/8,0,1)*clamp(W._s*1.6,0,1);
    if(slide&&ink>0.05){ if(W.mk){ const d=Math.hypot(x-W.mk[0],z-W.mk[1]); if(d>0.22){ svKfSkAdd(W.mk[0],W.mk[1],x,z,W.w*0.9,SF.mk,0.45+0.55*ink); W.mk=[x,z]; } } else W.mk=[x,z];
      if(!SF.du&&W.slv>5&&Math.random()<dt*14*ink) svKfPuff(x,0.25,z,F.vx*0.25+rand(-0.5,0.5),0.35,F.vz*0.25+rand(-0.5,0.5),0xe6e6e6,0.4,rand(1.4,2.4),0.22+0.25*ink,0.25,1.6); }
    else W.mk=null;
    if(SF.du&&sv>4&&Math.random()<dt*(2+sv*0.4+W.slv)) svKfPuff(x,0.2,z,-F.vx*0.1+rand(-0.4,0.4),0.3,-F.vz*0.1+rand(-0.4,0.4),SF.du,0.35,rand(1.2,2),0.22,0.15,1.2); } }

/* ---------------- zumbis: atropelar, bater na lataria, passar por cima ---------------- */
function svKfZombies(D,F,dt){ const s=Math.sin(D.h), c=Math.cos(D.h), hw=D.V.W/2+0.32, hl=D.V.L/2+0.32, me=D===SVCAR.drive, sv=Math.hypot(F.vx,F.vz);
  for(const z of zombies){ const dx=z.pos.x-D.x, dz=z.pos.z-D.z; if(Math.abs(dx)>hl+1.2||Math.abs(dz)>hl+1.2) continue;
    if(z.dead){ if(sv>1.5&&!(G.t-(z._svKfB||-9)<1.5)){ z._svKfB=G.t; F.bumps.push({x:z.pos.x,z:z.pos.z,h:0.11,t:G.t}); } continue; } if(z.state!=='inside') continue;
    const lx=dx*c-dz*s, lz=dx*s+dz*c; if(Math.abs(lx)>=hw||Math.abs(lz)>=hl) continue;
    /* normal pra fora do carro */
    let nlx=0, nlz=0; if(hw-Math.abs(lx)<hl-Math.abs(lz)) nlx=lx<0?-1:1; else nlz=lz<0?-1:1; const nx=nlx*c+nlz*s, nz=-nlx*s+nlz*c;
    const rx=z.pos.x-F.cx, rz=z.pos.z-F.cz, vpx=F.vx+F.w*rz, vpz=F.vz-F.w*rx, vi=vpx*nx+vpz*nz;
    if(vi>3.0&&!(z._svCarT>G.t-0.5)){ z._svCarT=G.t; const mz=z.kind==='brute'?160:z.boss?380:78;
      try{ damageZombie(z,vi*vi*7+vi*18,'body','carro',{x:z.pos.x,y:1.0,z:z.pos.z}); }catch(e){}
      z.kbx=(z.kbx||0)+vpx*0.9+nx*vi*0.4; z.kbz=(z.kbz||0)+vpz*0.9+nz*vi*0.4; z.stagT=Math.max(z.stagT||0,1.4);
      const meff=1/(1/mz+1/F.m), J=meff*vi*1.05, ca=rz*nx-rx*nz; F.vx-=J*nx/F.m; F.vz-=J*nz/F.m; F.w-=J*ca/F.Iy*0.5;
      if(nlz>0){ F.vp-=J*0.02/F.Ip*30; F.vy+=J*0.01/F.m*20; } F.bumps.push({x:z.pos.x+F.vx*0.15,z:z.pos.z+F.vz*0.15,h:z.dead||vi>7?0.13:0.08,t:G.t});
      try{ emit('blood',z.pos.x,1.0,z.pos.z,12,3.5,0.8); Snd.sample('gore_splat',{vol:0.9,x:z.pos.x,z:z.pos.z,range:30}); Snd.impact('metal',z.pos.x,z.pos.z,0.6+vi*0.05); }catch(e){}
      const llz=lz-(nlz>0?0.25:0), lly=D.V.yH*0.85, zd=Math.min(0.06,0.005*vi*mz/78); svKfDent(D,lx*0.9,lly,llz,-nlx,-nlz,zd,true); if(zd>0.02){ const S3=svKfS(D); S3.dn.push([+(lx*0.9).toFixed(2),+lly.toFixed(2),+llz.toFixed(2),-nlx,-nlz,+zd.toFixed(3)]); if(S3.dn.length>36) S3.dn.shift(); } svKfBlood(D,lx*0.9,lly,llz,Math.min(0.9,0.15+vi*0.05));
      if(nlz>0&&vi>10.5){ const S2=svKfS(D); if(!S2.gw.bf){ S2.gw.bf=1; svKfCrack(D,'f','blood'); } svKfGlass(D,'f',lx,0,vi*0.9,false); }
      if(nlz>0&&vi>8) { const S2=svKfS(D); S2.co=Math.max(0,S2.co-0.012*vi*mz/78); }
      if(me){ try{ shake(0.1+Math.min(0.3,vi*0.015)); }catch(e){} } }
    else if(me&&sv<1.2&&!z.dead){ /* parado: o zumbi bate na lataria, chacoalha e acaba quebrando o vidro do lado */
      z._svBang=(z._svBang||rand(0.6,1.6))-dt; if(z._svBang<=0){ z._svBang=rand(0.9,1.8); try{ Snd.impact('metal',z.pos.x,z.pos.z,0.7); }catch(e){} F.vr+=(nlx>0?0.07:nlx<0?-0.07:0); F.vp+=(nlz>0?-0.04:nlz<0?0.04:0); F.vy-=0.03; svKfWake(D);
        svKfDent(D,lx*0.95,D.V.yH*0.9,lz,-nlx,-nlz,0.004,true); const sd=nlx>0?'L':nlx<0?'R':null; if(sd){ z._svBangN=(z._svBangN||0)+1; if(z._svBangN>7&&Math.random()<0.25) svKfGlass(D,sd,lx,lz,6,false); } } }
    /* empurra para fora */
    const px=hw-Math.abs(lx), pz=hl-Math.abs(lz); let ox=lx, oz=lz; if(px<pz) ox=(lx<0?-1:1)*hw; else oz=(lz<0?-1:1)*hl; z.pos.x=D.x+ox*c+oz*s; z.pos.z=D.z-ox*s+oz*c; }
  if(F.bumps.length) F.bumps=F.bumps.filter(b=>G.t-b.t<2.5); }

/* ---------------- som ---------------- */
const SVKFA={A:null,nb:null,curve:null};
function svKfNB(ctx){ if(SVKFA.nb&&SVKFA.nb.sampleRate===ctx.sampleRate) return SVKFA.nb; const n=ctx.sampleRate*2, b=ctx.createBuffer(1,n,ctx.sampleRate), d=b.getChannelData(0); let last=0;
  for(let i=0;i<n;i++){ const w=Math.random()*2-1; last=last*0.6+w*0.4; d[i]=(w*0.6+last*0.4); } SVKFA.nb=b; return b; }
function svKfDist(){ if(SVKFA.curve) return SVKFA.curve; const c=new Float32Array(1024); for(let i=0;i<1024;i++){ const x=i/511.5-1; c[i]=Math.tanh(x*2.4)/Math.tanh(2.4); } SVKFA.curve=c; return c; }
/* forma de onda da combustão: harmônicos da explosão de cada cilindro (diesel mais áspero) */
function svKfWave(ctx,cyl,dsl){ const N=40, re=new Float32Array(N), im=new Float32Array(N);
  for(let n=1;n<N;n++){ let a=1/Math.pow(n,dsl?0.72:0.92); if(n%2===0) a*=1.3; if(cyl===6&&n%3===0) a*=1.4; if(n>14) a*=0.6; im[n]=a*((n*7)%5<2?1:-0.8); re[n]=a*0.4*((n*3)%4<2?1:-1); }
  return ctx.createPeriodicWave(re,im); }
function svKfAudioOn(D){ const ctx=Snd.ctx; if(!ctx||ctx.state!=='running') return false; svKfAudioOff(true); const F=D._fx, sp=F.sp;
  let out=null; try{ out=Snd.prio(()=>Snd.out(1,0,0.08,null)); }catch(e){} if(!out) return false;
  const A={D,src:[],osc:[]}, G2=v=>{ const g=ctx.createGain(); g.gain.value=v||0; return g; }, BQ=(t,f,q)=>{ const b=ctx.createBiquadFilter(); b.type=t; b.frequency.value=f; b.Q.value=q||0.7; return b; };
  const nb=svKfNB(ctx), src=()=>{ const s=ctx.createBufferSource(); s.buffer=nb; s.loop=true; s.start(0,Math.random()*1.9); A.src.push(s); return s; }, osc=(t)=>{ const o=ctx.createOscillator(); if(typeof t==='string') o.type=t; else o.setPeriodicWave(t); o.frequency.value=30; o.start(); A.osc.push(o); return o; };
  const mg=G2(0); mg.connect(out); A.mg=mg;
  /* motor */
  const wave=svKfWave(ctx,sp.cyl,sp.dsl), o1=osc(wave), o3=osc(wave), o2=osc('triangle'), pre=G2(1), g2=G2(0.25), g3=G2(0.45);
  o1.connect(pre); o3.connect(g3); g3.connect(pre); o2.connect(g2); g2.connect(pre);
  const ws=ctx.createWaveShaper(); ws.curve=svKfDist(); ws.oversample='2x'; pre.connect(ws); const lp=BQ('lowpass',400,0.9), pk=BQ('peaking',sp.dsl?90:130,1.1); pk.gain.value=6; const eg=G2(0); ws.connect(lp); lp.connect(pk); pk.connect(eg); eg.connect(mg);
  /* admissão: ruído pulsando junto com as explosões */
  const pul=osc('square'), pd=G2(0.5); pul.connect(pd); const n1=src(), ib=BQ('bandpass',600,1.3), am=G2(0.5); pd.connect(am.gain); n1.connect(ib); ib.connect(am); const ig=G2(0); am.connect(ig); ig.connect(mg);
  let cg=null; if(sp.dsl){ const hp=BQ('highpass',2400,0.9), am2=G2(0.5), pd2=G2(0.5); pul.connect(pd2); pd2.connect(am2.gain); n1.connect(hp); hp.connect(am2); cg=G2(0); am2.connect(cg); cg.connect(mg); }
  let tbO=null, tbG=null; if(sp.tb){ tbO=osc('sine'); tbG=G2(0); tbO.connect(tbG); tbG.connect(mg); }
  const wo=osc('sine'), wg=G2(0); wo.connect(wg); wg.connect(mg);
  /* pneus, rodagem, cascalho, vento, raspar */
  const n2=src(), sq1=BQ('bandpass',950,7), sq2=BQ('bandpass',1550,9), sqg=G2(0); n2.connect(sq1); n2.connect(sq2); sq1.connect(sqg); sq2.connect(sqg); sqg.connect(mg);
  const rl=BQ('lowpass',240,0.8), rg=G2(0); n2.connect(rl); rl.connect(rg); rg.connect(mg);
  const n3=src(), gb=BQ('bandpass',3000,0.7), gg=G2(0); n3.connect(gb); gb.connect(gg); gg.connect(mg);
  const wb=BQ('bandpass',520,0.6), wig=G2(0); n3.connect(wb); wb.connect(wig); wig.connect(mg);
  const sb=BQ('bandpass',2700,4), sg=G2(0); n3.connect(sb); sb.connect(sg); sg.connect(mg);
  Object.assign(A,{o1,o2,o3,pul,pre,lp,eg,ib,ig,cg,tbO,tbG,wo,wg,sq1,sq2,sqg,rl,rg,gg,wb,wig,sg}); SVKFA.A=A; return true; }
function svKfAudioOff(now){ const A=SVKFA.A; if(!A) return; SVKFA.A=null; const ctx=Snd.ctx; const stop=()=>{ try{ for(const s of A.src) s.stop(); for(const o of A.osc) o.stop(); A.mg.disconnect(); }catch(e){} };
  try{ A.mg.gain.cancelScheduledValues(ctx.currentTime); A.mg.gain.setTargetAtTime(0,ctx.currentTime,0.08); }catch(e){} if(now) stop(); else setTimeout(stop,700); }
function svKfAudio(D,F,dt){ const ctx=Snd.ctx; if(!ctx) return; let A=SVKFA.A; if(!A||A.D!==D){ if(ctx.state!=='running') return; if(!svKfAudioOn(D)) return; A=SVKFA.A; }
  const t=ctx.currentTime, T=(p,v,k)=>{ if(!Number.isFinite(v)) return; try{ p.setTargetAtTime(v,t,k||0.04); }catch(e){} };
  const live=G.state==='playing'&&!document.hidden; T(A.mg.gain,live?1:0,0.08); if(!live) return;
  const sp=F.sp, x=clamp(F.rpm/sp.red,0,1.1), run=D.run&&F.rpm>150, f=Math.max(6,F.rpm/60*sp.cyl/2), load=run?F.thrE:0, sv=Math.hypot(F.vx,F.vz);
  const jit=D.eng<0.5?(1+(Math.random()-0.5)*(0.5-D.eng)*0.08):1;
  T(A.o1.frequency,f*jit,0.015); T(A.o3.frequency,f*1.006,0.015); T(A.o2.frequency,f*0.5,0.015); T(A.pul.frequency,f,0.015);
  T(A.pre.gain,0.55+load*2.4+x*0.7,0.05); T(A.lp.frequency,Math.min(9000,150+f*(sp.dsl?7.5:5.5)+load*1700+x*900),0.05);
  let ev=run?(0.11+0.17*load+0.09*x)*(sp.cyl===6?1.15:1):0; if(F.mis>0) ev*=0.3; if(F.cut>0) ev*=0.45; T(A.eg.gain,ev,0.025);
  T(A.ib.frequency,280+f*7,0.05); T(A.ig.gain,run?(0.015+0.13*load)*(0.3+x):0,0.05);
  if(A.cg) T(A.cg.gain,run?0.04+0.05*load*(1-x*0.5):0,0.05);
  if(A.tbG){ T(A.tbO.frequency,1300+F.boost*4300,0.1); T(A.tbG.gain,run?F.boost*F.boost*0.028:0,0.1); }
  const wf=Math.abs(F.omD)*(F.G||0)/6.283*(F.gear<0?17:11); T(A.wo.frequency,clamp(wf,30,4500),0.05); T(A.wg.gain,run&&wf>40?(F.gear<0?0.03:0.0035)*Math.min(1,wf/500):0,0.05);
  F.sq+=(F.sqT-F.sq)*Math.min(1,dt*12); T(A.sqg.gain,F.sq*0.24,0.03); T(A.sq1.frequency,820+F.sq*260+Math.random()*50,0.03); T(A.sq2.frequency,1400+F.sq*320+Math.random()*80,0.03);
  let soft=0, nW=0; for(const W of F.wheels){ const SF=SVKF_SURF[W.surf]; if(SF&&SF.du) soft++; nW++; } soft/=nW||1;
  T(A.rg.gain,Math.min(0.13,sv*0.006)*(1+soft*0.6),0.06); T(A.rl.frequency,180+sv*9,0.06);
  T(A.gg.gain,soft*Math.min(1,sv/7)*0.1*(0.5+Math.random()),0.02);
  T(A.wig.gain,Math.min(0.11,sv*sv*0.00007)*(SVKF.cam===2?1.4:1),0.1); T(A.wb.frequency,380+sv*12,0.1);
  F.scr=Math.max(0,F.scr-dt*4); T(A.sg.gain,Math.min(0.3,F.scr*0.3),0.03); }
/* sons de um disparo só */
function svKfVol(D,x,z,r){ const d=D===SVCAR.drive?0:Math.hypot(x-P.pos.x,z-P.pos.z); return clamp(1-d/(r||40),0,1); }
function svKfCrankSnd(D,F){ try{ Snd.prio(()=>{ const o=Snd.out(0.8,0,0.08,1900); if(!o) return; const t=Snd.now, w=D.bat<0.3?0.75:1;
  Snd.oscTo(o,{t,type:'sawtooth',freq:110*w,freqEnd:150*w,dur:0.18,gain:0.07,attack:0.01}); Snd.burstTo(o,{t,type:'bandpass',freq:170+Math.random()*50,q:2.2,dur:0.09,gain:0.55,attack:0.005});
  Snd.oscTo(o,{t:t+0.02,type:'sawtooth',freq:58,freqEnd:42,dur:0.09,gain:0.12}); }); }catch(e){} }
function svKfPop(D,F,k){ const [x,y,z]=svKfW2(D,-F.sp.ex[0],F.sp.ex[1],-D.V.L/2-0.1), v=svKfVol(D,x,z,60)*(k||1); if(v<0.03) return;
  try{ const o=Snd.out(0.9*v,0,0.35,null); if(o){ const t=Snd.now; Snd.burstTo(o,{t,type:'lowpass',freq:900,dur:0.07,gain:0.9,attack:0.001,shape:true}); Snd.oscTo(o,{t,freq:120,freqEnd:55,dur:0.09,gain:0.35}); Snd.burstTo(o,{t:t+0.005,type:'bandpass',freq:2400,q:1.2,dur:0.03,gain:0.3}); } }catch(e){}
  svKfFlame(x,y,z,0.5,0xffa040); svKfPuff(x,y,z,0,0.3,0,0x3a3836,0.2,0.9,0.35,0.3,0.6); }
function svKfClunk(D,k){ try{ const o=Snd.out(0.45*k,0,0.1,null); if(o){ const t=Snd.now; Snd.burstTo(o,{t,type:'lowpass',freq:320,dur:0.05,gain:0.7,attack:0.002}); Snd.oscTo(o,{t,freq:95,freqEnd:70,dur:0.06,gain:0.25}); } }catch(e){} }
function svKfThump(D,v){ const k=svKfVol(D,D.x,D.z,30); if(k<0.05) return; try{ const o=Snd.out(Math.min(0.9,0.2+v*0.4)*k,0,0.12,null); if(o){ const t=Snd.now;
  Snd.burstTo(o,{t,type:'lowpass',freq:150,dur:0.09,gain:0.9,attack:0.003}); Snd.oscTo(o,{t,freq:65,freqEnd:38,dur:0.12,gain:0.4}); if(v>0.8) Snd.burstTo(o,{t:t+0.01,type:'bandpass',freq:1800,q:3,dur:0.04,gain:0.15}); } }catch(e){} }
function svKfCrashSnd(D,v,x,z,kind){ const k=svKfVol(D,x,z,70); if(k<0.03) return; const F=D._fx; if(F&&G.t-F.lastSnd<0.08&&v<F.lastV*1.5) return; if(F){ F.lastSnd=G.t; F.lastV=v; }
  if(v<2.2){ svKfThump(D,v*0.4); return; }
  try{ Snd.sample('hit_metal',{vol:Math.min(1.3,0.25+v*0.06)*k,rate:0.5+Math.random()*0.15+(kind==='car'?0.1:0)}); }catch(e){}
  try{ Snd.prio(()=>{ const o=Snd.out(Math.min(1.1,0.25+v*0.05)*k,0,0.3,null); if(!o) return; const t=Snd.now;
    Snd.burstTo(o,{t,type:'lowpass',freq:200,dur:0.14,gain:0.95,attack:0.002}); Snd.oscTo(o,{t,freq:80,freqEnd:34,dur:0.2,gain:0.45});
    const n=3+Math.min(10,Math.round(v/2)); for(let i=0;i<n;i++) Snd.burstTo(o,{t:t+i*rand(0.012,0.035),type:'bandpass',freq:rand(350,1900),freqEnd:rand(200,600),q:rand(1.5,3),dur:rand(0.03,0.08),gain:rand(0.25,0.55),shape:true});
    if(v>8){ Snd.oscTo(o,{t:t+0.02,type:'sawtooth',freq:rand(150,220),freqEnd:60,dur:0.45,gain:0.05,lp:900}); for(let i=0;i<5;i++) Snd.oscTo(o,{t:t+rand(0.05,0.3),freq:rand(1500,3200),dur:rand(0.15,0.35),gain:0.025}); } }); }catch(e){}
  try{ Snd.impact(kind==='tree'?'wood':'metal',x,z,0.6+v/10); }catch(e){} }
function svKfGlassSnd(D,k){ const v=svKfVol(D,D.x,D.z,50)*k; if(v<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out(0.8*v,0,0.35,null); if(!o) return; const t=Snd.now;
  Snd.burstTo(o,{t,type:'highpass',freq:2500,dur:0.12,gain:0.8,attack:0.001});
  for(let i=0;i<14;i++){ const tt=t+rand(0,0.5)*(i/14); Snd.burstTo(o,{t:tt,type:'bandpass',freq:rand(3000,8000),q:rand(4,9),dur:rand(0.01,0.04),gain:rand(0.15,0.45)}); Snd.oscTo(o,{t:tt,freq:rand(3500,7500),dur:rand(0.05,0.18),gain:rand(0.01,0.03)}); } }); }catch(e){} }
function svKfTick(D){ const k=svKfVol(D,D.x,D.z,14); if(k<0.05) return; try{ const o=Snd.out(0.25*k,0,0.15,null); if(o){ const t=Snd.now, f=rand(2600,4800); Snd.oscTo(o,{t,freq:f,dur:0.05,gain:0.06,attack:0.001}); Snd.burstTo(o,{t,type:'bandpass',freq:f,q:8,dur:0.01,gain:0.3}); } }catch(e){} }
function svKfHorn(D){ const sp=(D._fx||svKfInit(D)).sp; try{ Snd.prio(()=>{ const o=Snd.out(0.9,0,0.25,2600); if(!o) return; const t=Snd.now;
  for(const f of sp.hn) Snd.oscTo(o,{t,type:sp.dsl&&D.V.id==='caminhao'?'sawtooth':'square',freq:f,dur:D.V.id==='caminhao'?0.9:0.55,gain:0.15,attack:0.015,lp:D.V.id==='caminhao'?1600:undefined}); }); }catch(e){} try{ svNoise(D.x,D.z,55); }catch(e){} }

/* ---------------- temperatura, gasto, falhas ---------------- */
function svKfEngineFrame(D,F,dt){ const sp=F.sp, S2=svKfS(D), x=F.rpm/sp.red, sv=Math.hypot(F.vx,F.vz), night=typeof SVDN!=='undefined'?SVDN.night||0:0, Ta=24-10*night;
  if(D.run){ const load=F.thrE;
    D.fuel=Math.max(0,D.fuel-dt*(0.00032+0.0029*load*(0.4+x))*(D.mil?1.4:1)*(D.eng<0.4?1.3:1)); D.oil=Math.max(0,D.oil-dt*0.0003*(D.eng<0.4?3:1)); D.bat=Math.min(1,D.bat+dt*0.004);
    if(D.oil<0.04) D.eng=Math.max(0,D.eng-dt*0.006);
    const qin=(0.35+2.3*load*x)*1.6, open=clamp((S2.tp-84)/8,0.08,1), K=(0.012+0.0016*sv)*clamp(S2.co,0.05,1)*(0.2+0.8*S2.cl); S2.tp+=(qin-K*open*(S2.tp-Ta)*1.6)*dt;
    if(S2.co<0.7) S2.cl=Math.max(0,S2.cl-dt*(0.7-S2.co)*0.006);
    if(S2.tp>118){ D.eng=Math.max(0,D.eng-dt*0.004*(S2.tp-117)); if(!(F.warn.hot>G.t-8)&&D===SVCAR.drive){ F.warn.hot=G.t; toast('O motor está superaquecendo!',{bad:true}); } }
    else if(S2.tp>108&&!(F.warn.hot>G.t-15)&&D===SVCAR.drive){ F.warn.hot=G.t; toast('Temperatura alta: o radiador está fraco.',{bad:true}); }
    if(S2.tp>130){ D.eng=0; D.run=false; toast('O motor fundiu de tanto esquentar.',{bad:true}); try{ svKfPop(D,F,1.2); }catch(e){} }
    if(D.fuel<=0){ D.run=false; toast('Acabou a gasolina.',{bad:true}); } else if(D.eng<=0&&D.run){ D.run=false; toast('O motor morreu.',{bad:true}); }
    /* falhas e estouros com o motor ruim; estouro ao tirar o pé em giro alto */
    if(D.eng<0.5&&F.mis<=0&&Math.random()<dt*(0.5-D.eng)*6){ F.mis=rand(0.05,0.14); if(Math.random()<0.35) svKfPop(D,F,0.7); }
    if(F.lastThr>0.6&&F.thrE<0.1&&x>0.62&&Math.random()<0.5) svKfPop(D,F,0.6+Math.random()*0.4);
    F.lastThr=F.thrE;
    F.boost+=((sp.tb?clamp(load*(x*1.6-0.25),0,1):0)-F.boost)*Math.min(1,dt*(load>F.boost?1.6:4));
    F.tick=0; F.nT=(F.nT||0)-dt; if(F.nT<=0){ F.nT=1.5; try{ svNoise(D.x,D.z,14+sv*1.2+x*18,'motor'); }catch(e){} } }
  else { S2.tp+=(Ta-S2.tp)*dt*0.004; F.boost=0;
    if(S2.tp>55){ F.tick+=dt; F.tickT-=dt; if(F.tick<40&&F.tickT<=0){ F.tickT=rand(0.4,2.2); svKfTick(D); } } }
  if(D.lights){ if(!D.run) D.bat=Math.max(0,D.bat-dt*0.002); if(D.bat<=0) D.lights=false; } }

/* ---------------- o quadro todo ---------------- */
function svKfFrame(dt){ if(CUR!=='surv'){ if(SVKFA.A) svKfAudioOff(true); return; } dt=Math.min(dt||0.016,0.05); const Dr=SVCAR.drive;
  const list=[]; for(const D of SVCAR.dyn){ if(!D._fx||(D.rem&&D!==Dr)) continue; if(D===Dr||!D._fx.sleep) list.push(D); }   /* D.rem = amigo dirige (B2) */
  if(Dr&&!Dr._fx) svKfInit(Dr);
  /* corrige se alguém mexeu na posição de fora */
  for(const D of list){ const F=D._fx, s=Math.sin(D.h), c=Math.cos(D.h); if(Math.abs(D.x-(F.cx-s*F.cgZ))>0.02||Math.abs(D.z-(F.cz-c*F.cgZ))>0.02){ F.cx=D.x+s*F.cgZ; F.cz=D.z+c*F.cgZ; } }
  if(Dr&&G.state==='playing'){ const F=Dr._fx, sp0=F.shN||0; F.abs=false; svKfInput(Dr,F,dt); svKfGearAuto(Dr,F,dt); if((F.shN||0)!==sp0&&F.clunk){ svKfClunk(Dr,F.clunk); F.clunk=0; } }
  if(G.state==='playing'&&list.length){
    /* caixas de móveis/troncos perto dos carros acordados */
    SVKF.pb=[]; for(const b of propBoxes){ if(!b.on) continue; for(const D of list){ if(b.x1>D.x-8&&b.x0<D.x+8&&b.z1>D.z-8&&b.z0<D.z+8){ SVKF.pb.push(b); break; } } }
    /* chão debaixo de cada roda (uma vez por quadro) */
    for(const D of list){ const F=D._fx, s=Math.sin(D.h), c=Math.cos(D.h); let ru=0; for(const W of F.wheels){ const lz=W.lz+F.cgZ, x=D.x+W.lx*c+lz*s, z=D.z-W.lx*s+lz*c, y=svKfRoad(D,F,W,x,z); W.roadV=clamp((y-W.road)/dt,-3,3); W.road=y; ru=Math.max(ru,(SVKF_SURF[W.surf]||SVKF_SURF[1]).ru); } F.rough=ru/0.045*Math.min(1,Math.hypot(F.vx,F.vz)/10); }
    const n=Math.min(14,Math.ceil(dt/SVKF.step)), h=dt/n; let maxImp=null;
    for(let i=0;i<n;i++){ for(const D of list){ D._fx.thump=0; svKfStep(D,D._fx,h,D===Dr); if(D._fx.thump>0.5&&G.t-D._fx.thumpT>0.25){ D._fx.thumpT=G.t; svKfThump(D,D._fx.thump); } }
      const C=svKfResolve(list,h);
      for(const k of C){ if(k.vn>0.9&&(!maxImp||k.vn>maxImp.vn)) maxImp=k; if(k.vt>2.5&&k.vn<2&&!k.B&&k.A===Dr){ Dr._fx.scr=Math.max(Dr._fx.scr,Math.min(1,k.vt/10)); if(Math.random()<0.25) try{ emit('spark',k.px,0.35,k.pz,2,2.5,0.35,9); }catch(e){} } } }
    if(maxImp){ const A=maxImp.A, F=A._fx; if(G.t-F.hitT>0.12||maxImp.vn>F.hitV*1.6){ F.hitT=G.t; F.hitV=maxImp.vn; const kind=maxImp.B?'car':maxImp.r&&maxImp.r.ch==='#'&&maxImp.r.gx!=null&&SV.SK[maxImp.r.gz*SV.CW+maxImp.r.gx-SV.OX]===SVS.tree?'tree':'wall';
        svKfHit(A,maxImp.px,maxImp.pz,maxImp.nx,maxImp.nz,maxImp.vn,maxImp.B,kind); if(maxImp.B) svKfHit(maxImp.B,maxImp.px,maxImp.pz,-maxImp.nx,-maxImp.nz,maxImp.vn,A,'car');
        if(maxImp.r&&maxImp.r.gx!=null&&maxImp.vn>3&&typeof SVBM!=='undefined'){ const p=SVBM.byCell.get(svCellKey(maxImp.r.gx,maxImp.r.gz)); if(p) try{ svDamagePiece(p,maxImp.vn*maxImp.vn*10*F.m/1250); }catch(e){} } } }
    /* dorme quando para */
    for(const D of list){ const F=D._fx; if(D===Dr){ F.sleep=false; continue; } const q=Math.abs(F.vx)+Math.abs(F.vz)+Math.abs(F.w)*2+Math.abs(F.vy)+Math.abs(F.vp)+Math.abs(F.vr);
      if(q<0.05){ F.sleepT+=dt; if(F.sleepT>0.6){ F.sleep=true; F.vx=F.vz=F.w=F.vy=F.vp=F.vr=0; } } else F.sleepT=0; } }
  for(const D of SVCAR.dyn){ const F=D._fx; if(!F) continue; try{ svKfEngineFrame(D,F,dt); }catch(e){}
    if(G.state==='playing'){ try{ svKfZombies(D,F,dt); }catch(e){ console.warn('[Bunker] carro: zumbis',e); } try{ svKfFxFrame(D,F,dt); }catch(e){} }
    svKfPose(D); svCarPark(D); }
  if(Dr){ const F=Dr._fx; P.pos.set(Dr.x,0,Dr.z); try{ svKfAudio(Dr,F,dt); }catch(e){ console.warn('[Bunker] carro: som',e); } }
  else if(SVKFA.A) svKfAudioOff(false);
  svKfSmFrame(dt); svKfSkFrame(); }
function svKfPose(D){ const F=D._fx; if(!D.g) return; D.g.position.set(D.x,0,D.z); D.g.rotation.y=D.h;
  if(F&&D.gb){ D.gb.position.y=F.sp.cgH+F.y; D.gb.rotation.set(-F.p,0,F.r); }
  if(F) for(const w of (D.wheels||[])){ const W=F.wheels[D.wheels.indexOf(w)]; if(!W) continue; w.pv.position.y=W.r+Math.max(-0.05,W.road)+Math.max(0,-W.comp-F.sp.tr*1.5);
      w.pv.rotation.set(0,W.del2||0,(svKfS(D).wd[W.i]||0)*0.14*(W.lx>0?-1:1)); w.m.rotation.x=W.ang; }
  const n=typeof SVDN!=='undefined'?SVDN.night||0:0.5, on=D.lights&&D.bat>0; if(D.hlM) D.hlM.opacity=on?0.3+0.6*n:0; if(D.tlM) D.tlM.opacity=D.brk&&D.bat>0?0.95:on?0.35:0;
  if(D.rvM) D.rvM.opacity=F&&F.gear<0&&D.run&&D.bat>0?0.55+0.35*n:0; }

/* ---------------- câmera ---------------- */
const _kfT=new THREE.Vector3(), _kfD=new THREE.Vector3();
function svKfCam(dt){ const D=SVCAR.drive; if(!D) return; const F=D._fx||svKfInit(D); dt=Math.min(dt||0.016,0.1);
  const dy=P.yaw-D.lastYaw; if(Math.abs(dy)>1e-5){ D.off+=dy; D.offT=G.t; } else if(G.t-(D.offT||0)>1.6&&Math.abs(D.v)>1.5) D.off*=Math.exp(-dt*1.8);
  while(D.off>Math.PI) D.off-=Math.PI*2; while(D.off<-Math.PI) D.off+=Math.PI*2;
  const sv=Math.hypot(F.vx,F.vz); let tg=D.h; if(sv>4&&D.v>0) tg=angLerp(D.h,Math.atan2(F.vx,F.vz),0.4);
  D.camH=angLerp(D.camH,tg,1-Math.exp(-dt*(2.4+sv*0.12))); P.pitch=clamp(P.pitch,-0.9,0.4);
  const vib=(D.run?0.004+F.rpm/F.sp.red*0.003:0)+Math.min(0.03,F.rough*0.02), jx=(Math.random()-0.5)*vib, jy=(Math.random()-0.5)*vib;
  if(SVKF.cam===2){ /* capô */ const V=D.V, by=F.sp.cgH+F.y, s=Math.sin(D.h), c=Math.cos(D.h), lz=(V.dash?V.dash[2]:V.L/2-1.4)-0.15, ly=V.yH+0.48+(V.id==='caminhao'?0.55:0)-F.p*lz+by-F.sp.cgH;
    camera.position.set(D.x+lz*s+jx,ly+jy,D.z+lz*c); const a=D.h+D.off*0.9; camera.up.set(0,1,0); camera.lookAt(camera.position.x+Math.sin(a)*10,ly-0.6+P.pitch*6,camera.position.z+Math.cos(a)*10); camera.rotateZ(-F.r*0.8);
    P.yaw=D.h+D.off+Math.PI; }
  else { const a=D.camH+D.off, el=clamp(0.3-P.pitch*0.7,0.04,1.0), far=SVKF.cam===1?1.45:1, dist=((D.mil?8.4:6.2)+Math.min(2.2,sv*0.05))*far;
    _kfT.set(D.x,(D.mil?1.9:1.25)+F.y*0.6,D.z); _kfD.set(-Math.sin(a)*Math.cos(el),Math.sin(el),-Math.cos(a)*Math.cos(el));
    let d=dist; try{ const t=rayWall(_kfT,_kfD,dist+0.3); if(t<dist+0.2) d=Math.max(1.2,t-0.3); }catch(e){} D.camD=D.camD?lerp(D.camD,d,d<D.camD?1:Math.min(1,dt*3)):d;
    camera.position.copy(_kfT).addScaledVector(_kfD,D.camD); camera.position.x+=jx; camera.position.y+=jy; if(camera.position.y<0.4) camera.position.y=0.4;
    camera.up.set(0,1,0); camera.lookAt(_kfT.x+Math.sin(a)*1.5,_kfT.y+0.2,_kfT.z+Math.cos(a)*1.5); P.yaw=a+Math.PI; }
  D.lastYaw=P.yaw;
  const fov=CHEAT.fov+Math.min(13,Math.max(0,sv-8)*0.32); if(Math.abs(camera.fov-fov)>0.05){ camera.fov+=(fov-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); }
  try{ skyG.position.copy(camera.position); }catch(e){} }

/* ---------------- painel ---------------- */
function svKfHudDraw(){ const D=SVCAR.drive, el=document.getElementById('svcarhud'); if(!D||!el) return; const F=D._fx||svKfInit(D), S2=svKfS(D), sp=F.sp;
  const bar=(n,v,c)=>`<span class="sv-cb"><i>${n}</i><u><b style="width:${Math.round(clamp(v,0,1)*100)}%;background:${c}"></b></u></span>`;
  const gear=!D.run?'P':F.gear===0?'P':F.gear<0?'R':'D'+F.gear, x=clamp(F.rpm/sp.red,0,1), seg=20, on=Math.round(x*seg);
  let rpm=''; for(let i=0;i<seg;i++) rpm+=`<s class="${i<on?(i>=seg*0.86?'r':i>=seg*0.72?'y':'g'):''}"></s>`;
  const tp=Math.round(S2.tp), tc=tp>112?'#e04030':tp>100?'#e0a030':'#7ac0e0';
  const dmg=[]; if(S2.co<0.6) dmg.push('radiador vazando'); if(S2.wd.some(v=>v>0.35)) dmg.push('roda torta'); if(S2.gw.L||S2.gw.R) dmg.push('vidro quebrado'); if(S2.lt&3) dmg.push('farol quebrado'); if(F.burn>0) dmg.push('FOGO');
  const st=D.run?(F.burn>0?'O carro está pegando fogo! Saia (E)':F.abs&&F.brk>0.5?'ABS':F.wspin>0.4?'patinando':D.lights?'faróis acesos':''):F.crank>0?(D.hot?'Dando partida…':`Ligação direta… ${Math.min(99,Math.round(F.crank/2.6*100))}%`):(D.hot?'Motor desligado · W liga':'Segure W para fazer a ligação direta');
  el.innerHTML=`<div class="sv-fxtop"><b>${Math.round(Math.abs(D.v)*3.6)}<small>km/h</small></b><em class="sv-fxg">${gear}</em><div class="sv-fxr"><div>${rpm}</div><small>${Math.round(F.rpm/10)*10} rpm</small></div><span class="sv-fxt" style="color:${tc}">${tp}°C</span></div>`+
    `<div>${bar('Gasolina',D.fuel,'#d8a030')}${bar('Motor',D.eng,'#7ac860')}${bar('Bateria',D.bat,'#5aa0d8')}${S2.co<0.95||S2.cl<0.9?bar('Água',S2.cl,'#60b8c8'):''}</div>`+
    `<p>${st}${dmg.length?` <span class="sv-fxd">· ${dmg.join(' · ')}</span>`:''}</p><em>W/S acelera e freia (parado, segure S para ré) · A/D vira · Espaço freio de mão · H buzina · L faróis · C câmera · E sai</em>`; }

/* ---------------- embrulhos do A5 ---------------- */
{ const m0=svCarDynMesh; svCarDynMesh=function(D){ const r=m0.apply(this,arguments); try{ svKfRig(D); }catch(e){ console.warn('[Bunker] carro: montagem da física',e); } return r; }; }
{ const a0=svCarAlarmVis; svCarAlarmVis=function(D){ const n0=D.g?D.g.children.length:0; const r=a0.apply(this,arguments); try{ if(D.g&&D.gi) for(const o of D.g.children.slice(n0)) if(o!==D.gb){ D.g.remove(o); D.gi.add(o); } }catch(e){} return r; }; }
{ const f0=svCarFree; svCarFree=function(D){ try{ if(D.rvM) D.rvM.dispose(); if(D.fxDec) for(const k in D.fxDec) D.fxDec[k].geometry.dispose(); }catch(e){} D.gb=D.gi=null; D.fxM=null; D.fxDec=null; D.fxSp=null; D.rvM=null; D._fx=null; return f0.apply(this,arguments); }; }
{ const e0=svCarEnter; svCarEnter=function(D){ const was=SVCAR.drive; const r=e0.apply(this,arguments); if(SVCAR.drive&&SVCAR.drive!==was){ const d=SVCAR.drive, F=svKfInit(d); svKfWake(d);
    F.gear=0; F.thr=F.brk=0; F.crank=0; F.steer=0; F.cam.init=false; if(!d.run) F.rpm=0; } return r; }; }
{ const x0=svCarExit; svCarExit=function(force){ const D=SVCAR.drive; const r=x0.apply(this,arguments); if(D&&SVCAR.drive!==D){ const F=D._fx; if(F){ F.gear=0; F.thr=0; F.brk=0; F.hb=1; F.steer=0; F.tick=0; svKfWake(D); }
    svKfAudioOff(false); try{ camera.fov=CHEAT.fov; camera.updateProjectionMatrix(); }catch(e){} } return r; }; }
{ const r0=svCarRestore; svCarRestore=function(){ svKfAudioOff(true); const r=r0.apply(this,arguments); svKfSkClear(); return r; }; }
{ const g0=svGen; svGen=function(){ svKfAudioOff(true); svKfSkClear(); return g0.apply(this,arguments); }; }
/* o A5 ainda chama estes no quadro dele: a física nova cuida de tudo no quadro do AX */
{ const h0=svCarHitAt; svCarHitAt=function(D,x,z,h){ if(D&&D._fx) return [0,null]; return h0.apply(this,arguments); }; }
svCarDrive=function(){};
svCarZombies=function(D){ if(D&&!D._fx) try{ svKfInit(D); }catch(e){} };
svCarPose=function(D){ svKfPose(D); };
svCarCam=svKfCam;
svCarHudDraw=svKfHudDraw;
svCarHorn=svKfHorn;
/* capô: radiador, água e rodas */
{ const a0=svHoodActs; svHoodActs=function(D){ const L=a0.apply(this,arguments), S2=svKfS(D), pct=v=>Math.round(v*100)+'%', snd=n=>{ try{ Snd.sample(n,{vol:0.6})||Snd.place(); }catch(e){} };
    const fix=L[3]; if(fix){ const f0=fix.f; fix.d='1 peça, 2 sucatas e martelo ou pé de cabra · motor +25%, radiador +30%'; fix.ok=fix.ok||(svHave('pecas')>=1&&svHave('sucata')>=2&&!!svHasTool(['martelo','marreta','pe_de_cabra'])&&S2.co<0.99);
      fix.f=()=>{ f0(); S2.co=Math.min(1,S2.co+0.3); }; }
    const ag=svHave('agua'), as=svHave('agua_suja'), tool=svHasTool(['martelo','marreta','pe_de_cabra']), sc=svHave('sucata');
    L.push({n:'Completar o radiador',d:ag||as?`água na mochila: ${ag+as} · ${S2.co<0.5?'o radiador furado vai vazar de novo':'+50%'}`:'precisa de uma garrafa de água (serve suja)',ok:(ag||as)>0&&S2.cl<0.97,
      f:()=>{ svTakeMat(as?'agua_suja':'agua',1); try{ svStackIn(SVB.items,{id:'garrafa_vazia',q:1}); }catch(e){} S2.cl=Math.min(1,S2.cl+0.5); if(S2.tp>95&&!D.run) S2.tp-=8; snd('drink_open'); toast('Água no radiador: '+pct(S2.cl)); }});
    const wd=S2.wd.reduce((a,b)=>Math.max(a,b),0);
    L.push({n:'Alinhar as rodas',d:tool?`1 sucata e ${tool==='pe_de_cabra'?'pé de cabra':'martelo'} · rodas tortas: ${pct(Math.min(1,wd))}`:'precisa de martelo ou pé de cabra',ok:!!tool&&sc>=1&&wd>0.05,
      f:()=>{ svTakeMat('sucata',1); try{ svToolUse(['martelo','marreta','pe_de_cabra']); }catch(e){} for(let i=0;i<4;i++) S2.wd[i]=Math.max(0,S2.wd[i]-0.6); svKfWheelDmg(D); snd('hammer'); try{ svNoise(D.x,D.z,8); }catch(e){} toast('Rodas alinhadas.'); }});
    return L; }; }
{ const d0=svHoodDraw; svHoodDraw=function(){ const r=d0.apply(this,arguments); const D=SVCAR.hood, el=SVCAR.hoodEl; if(!D||!el) return r; const S2=svKfS(D);
    const bar=(n,v,c)=>`<div class="sv-hr"><span>${n}</span><i><b style="width:${Math.round(clamp(v,0,1)*100)}%;background:${c}"></b></i><em>${Math.round(clamp(v,0,1)*100)}%</em></div>`;
    const ex=bar('Radiador',S2.co,'#c8c060')+bar('Água',S2.cl,'#60b8c8')+`<div class="sv-hr"><span>Temp.</span><i><b style="width:${Math.round(clamp((S2.tp-20)/110,0,1)*100)}%;background:${S2.tp>110?'#e04030':'#7ac0e0'}"></b></i><em>${Math.round(S2.tp)}°</em></div>`;
    const h=el.querySelector('.sv-ha'); if(h) h.insertAdjacentHTML('beforebegin',ex); return r; }; }
addEventListener('keydown',e=>{ if(!SVCAR.hood||CUR!=='surv') return; const m=/^(?:Digit|Numpad)([78])$/.exec(e.code); if(!m) return; e.preventDefault(); e.stopImmediatePropagation();
  const a=svHoodActs(SVCAR.hood)[+m[1]-1]; if(a&&a.ok){ a.f(); svHoodDraw(); } else { try{ Snd.ui('deny'); }catch(err){} } },true);
/* C troca a câmera dentro do carro */
addEventListener('keydown',e=>{ const D=SVCAR.drive; if(!D||CUR!=='surv'||G.state!=='playing'||e.repeat) return; if((typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)) return;
  if(e.code==='KeyC'){ e.preventDefault(); e.stopImmediatePropagation(); SVKF.cam=(SVKF.cam+1)%3; try{ Snd.ui('tick'); }catch(err){} toast(['Câmera atrás do carro','Câmera de longe','Câmera do capô'][SVKF.cam]); } },true);
/* salvar e continuar */
if(typeof svSaveData==='function'){ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments);
    try{ d.carfx=[...SVCAR.st.values()].filter(D=>D.fxS).map(D=>{ const S2=D.fxS; return [D.key,{dn:S2.dn,wd:S2.wd.map(v=>+v.toFixed(3)),gw:S2.gw,lt:S2.lt,tp:Math.round(S2.tp),co:+S2.co.toFixed(3),cl:+S2.cl.toFixed(3),bl:S2.bl}]; }); }catch(e){} return d; }; }
if(typeof svLoadApply==='function'){ const l0=svLoadApply; svLoadApply=function(d){ try{ SVKF.loadP=new Map((d&&d.carfx)||[]); }catch(e){ SVKF.loadP=null; } const r=l0.apply(this,arguments);
    try{ for(const D of SVCAR.st.values()) svKfLoadOne(D); }catch(e){} return r; }; }
function svKfLoadOne(D){ const M=SVKF.loadP; if(!M||!M.size||!D) return; const a=M.get(D.key); if(!a) return; M.delete(D.key); D.fxS=Object.assign(svKfS(D),a); if(!Array.isArray(D.fxS.bl)) D.fxS.bl=[]; }
{ const c0=svCarSt; svCarSt=function(q){ const D=c0.apply(this,arguments); try{ svKfLoadOne(D); }catch(e){} return D; }; }
{ const b0=svBegin; svBegin=function(){ SVKF.loadP=null; return b0.apply(this,arguments); }; }

v9On('frame',dt=>{ try{ svKfFrame(dt); }catch(e){ console.warn('[Bunker] carro: física',e); } });
v9On('always',()=>{ if(SVKFA.A&&(CUR!=='surv'||!SVCAR.drive||G.state==='menu'||G.state==='over')) svKfAudioOff(false); });

v9Css(`#svcarhud{min-width:380px}
#svcarhud .sv-fxtop{display:flex;align-items:center;justify-content:center;gap:12px}
#svcarhud .sv-fxtop>b{font-size:26px;font-weight:700;line-height:1;min-width:86px;text-align:right}#svcarhud .sv-fxtop>b small{font-size:11px;margin-left:4px;color:#a89a7a;font-weight:400}
#svcarhud .sv-fxg{font-style:normal;font:700 17px/1 ui-monospace,monospace;color:#f0d890;border:1px solid rgba(240,216,144,.35);border-radius:4px;padding:3px 6px;min-width:26px}
.sv-fxr{display:flex;flex-direction:column;align-items:flex-start;gap:2px}.sv-fxr>div{display:flex;gap:2px}.sv-fxr s{display:block;width:5px;height:11px;background:rgba(255,255,255,.1);border-radius:1px;text-decoration:none}
.sv-fxr s.g{background:#8ac870}.sv-fxr s.y{background:#e0b040}.sv-fxr s.r{background:#e04030}.sv-fxr small{font-size:10px;color:#8a8070}
.sv-fxt{font:600 13px ui-monospace,monospace}.sv-fxd{color:#e08060}
@media (max-width:760px){#svcarhud{min-width:0}.sv-fxr s{width:3px}}`);

/* ---------------- console ---------------- */
CMDS.sv_carro_info={d:'sv_carro_info · física do carro que você dirige (giro, marcha, carga e escorregamento de cada pneu, temperatura)',f:()=>{ const D=SVCAR.drive; if(!D||!D._fx){ cprint('Entre num carro primeiro.','err'); return; } const F=D._fx, S2=svKfS(D);
  cprint(`${D.V.n} · ${Math.round(Math.abs(D.v)*3.6)} km/h · ${Math.round(F.rpm)} rpm · marcha ${F.gear} · acel. ${F.ax.toFixed(1)} / lat. ${F.ay.toFixed(1)} m/s² · arfagem ${(F.p*57.3).toFixed(1)}° · rolagem ${(F.r*57.3).toFixed(1)}°`);
  for(const W of F.wheels) cprint(`  roda ${W.front?'frente':'trás'} ${W.lx>0?'esq.':'dir.'}: carga ${Math.round(W.Fz)} N · escorrega ${W._s.toFixed(2)} · chão ${(SVKF_SURF[W.surf]||{}).n} · torta ${(S2.wd[W.i]||0).toFixed(2)}`);
  cprint(`  motor ${Math.round(D.eng*100)}% · radiador ${Math.round(S2.co*100)}% · água ${Math.round(S2.cl*100)}% · ${Math.round(S2.tp)}°C · amassados ${S2.dn.length}`); }};
CMDS.sv_carro_consertar={cheat:1,d:'sv_carro_consertar · deixa o carro que você dirige (ou o mais perto) novo em folha',f:()=>{ let D=SVCAR.drive; if(!D){ let bd=12; for(const O of SVCAR.dyn){ const d=Math.hypot(O.x-P.pos.x,O.z-P.pos.z); if(d<bd){ bd=d; D=O; } } }
  if(!D){ cprint('Nenhum carro solto por perto.','err'); return; } D.fxS=null; Object.assign(svKfS(D),{tp:D.run?88:22}); D.eng=1; const F=D._fx; if(F) F.burn=0;
  if(D.fxM) for(const M of D.fxM){ const geo=M.m.geometry; geo.attributes.position.array.set(M.orig); geo.attributes.position.needsUpdate=true; M.dirty.fill(1); svKfNormals(geo,M.dirty); }
  if(D.fxDec){ for(const k in D.fxDec){ D.gi.remove(D.fxDec[k]); D.fxDec[k].geometry.dispose(); } D.fxDec=null; }
  try{ const [ga,gb]=svCarGeo([{V:D.V,car:D.I,th:0,cx:0,cz:0}],false); if(D.fxM[0]) D.fxM[0].m.geometry.attributes.color.array.set(ga.attributes.color.array); if(D.fxM[1]) D.fxM[1].m.geometry.attributes.color.array.set(gb.attributes.color.array); for(const M of D.fxM) M.m.geometry.attributes.color.needsUpdate=true;
    if(D.fxM[0]){ D.fxM[0].m.geometry.attributes.normal.array.set(ga.attributes.normal.array); D.fxM[0].m.geometry.attributes.normal.needsUpdate=true; } if(D.fxM[1]){ D.fxM[1].m.geometry.attributes.normal.array.set(gb.attributes.normal.array); D.fxM[1].m.geometry.attributes.normal.needsUpdate=true; } ga.dispose(); gb.dispose(); }catch(e){}
  svKfLightsVis(D); svKfWheelDmg(D); cprint(D.V.n+' consertado.'); }};
CMDS.sv_carro_cam={d:'sv_carro_cam [0|1|2] · câmera do carro (atrás, longe, capô); no carro a tecla C troca',f:a=>{ SVKF.cam=clamp((a[0]!=null?+a[0]:SVKF.cam+1)%3,0,2)|0; cprint('câmera '+SVKF.cam); }};
