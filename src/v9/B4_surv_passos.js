/* ================= v9 · B4 · PASSOS POR TERRENO, NO TEMPO DO PÉ =================
   · Terceira pessoa (própria e dos amigos no cooperativo): a pisada sai do pé de verdade. Depois do AP + captura (B0)
     montarem os ossos, cada pé é medido (altura do tornozelo acima do chão do boneco): subiu mais de ~4,5 cm = está no
     ar; voltou para perto do mínimo descendo = calcanhar bateu → som. Vale para a captura do Mixamo, para o AP
     procedural (virar parado, passo de lado, repouso) e para qualquer marcha nova, sem tabela de fase.
   · Primeira pessoa: continua no balanço da câmera (P.bobT, o mesmo das mãos do 87), alternando pé esquerdo/direito.
   · Terreno por célula (`svFsSurf`): grama/parque, mata (folhas secas e gravetos), terra (às vezes cascalho), calçada e
     concreto, asfalto, taco de madeira (casas, andar de cima e escada), cerâmica (comércio), concreto (galpões),
     escombros (casa desabada, parede derrubada), água rasa. Chuva molha o chão aos poucos (`SVFS.wet`, seca em
     ~4 min): grama e terra viram barro, chão duro ganha poça e respingo.
   · Som sintetizado por camadas (calcanhar + rolamento da ponta), uma saída por pisada (conta 1 no orçamento de vozes):
     baque grave, estalo do salto, grãos (cascalho, folhas, terra), roçar da grama, oco e rangido da madeira, anel do
     metal, respingo e bolhas da água, sucção do barro. Gravações step_walk/step_run entram filtradas nos chãos duros.
   · Andar, trote, corrida, agachado, aterrissar (dois pés), arrastar (rastejando), passinho de virar parado.
   · Zumbis da Sobrevivência (AM) também pisam no terreno, baixinho, até 16 m (no máximo 3 a cada 0,25 s); quem arrasta
     a perna raspa o pé.
   · Chão barulhento chama zumbi: andando em pé no cascalho, folhas, água, madeira ou metal, `svNoise` pequeno
     (até ~7 m); correndo, um pouco mais que os 13 m da corrida. Agachado não faz.
   Console: sv_passos [info|<terreno>|0|1]. */
const SVFS={on:true,buf:{},bufT:0,wet:0,foot:0,inUP:0,wasAir:0,landDone:0,zc:null,inAv:0,boneT:-9,remT:-9,zq:0,zqT:0,last:null,noiseT:0};
const SVFS_N={grass:'grama',leaves:'folhas',dirt:'terra',gravel:'cascalho',concrete:'concreto',asphalt:'asfalto',tile:'cerâmica',wood:'madeira',metal:'metal',water:'água',mud:'barro'};
/* quanto cada chão faz de barulho (1 = concreto) */
const SVFS_L={grass:0.7,mud:0.8,dirt:0.85,concrete:1,asphalt:1,tile:1.05,wood:1.15,leaves:1.25,gravel:1.35,water:1.45,metal:1.6};
const svFsHash=(u,v)=>{ let h=(u*374761393+v*668265263)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967296; };

/* ---------- terreno embaixo de (x,z) ---------- */
function svFsSurf(x,z,me){
  if(CUR!=='surv'||!SV.GK) return 'concrete';
  if(me&&typeof SVUP!=='undefined'&&SVUP.on) return 'wood';
  const u=Math.floor(x/S)-SV.OX, v=Math.floor(z/S); if(u<0||v<0||u>=SV.CW||v>=SV.CH) return 'grass';
  const k=v*SV.CW+u, g=SV.GK[k];
  if(typeof SVWD!=='undefined'&&SVWD.gone&&SVWD.gone.has&&SVWD.gone.has(k)) return 'gravel';
  if(g===SVG.floor){ const b=SV.bld[SV.BI[k]]; if(!b) return 'concrete'; if(b.svCol||b.svRub) return 'gravel';
    if(b.type==='casa') return 'wood';
    if(b.type==='armazem'||b.type==='hangar'||b.type==='oficina'||SVTX[b.type]==='k') return 'concrete';
    return 'tile'; }
  if(g===SVG.road) return 'asphalt'; if(g===SVG.side||g===SVG.conc) return 'concrete';
  if(g===SVG.dirt) return svFsHash(u,v)<0.3?'gravel':'dirt';
  if(g===SVG.forest) return 'leaves'; if(g===SVG.water) return 'water';
  return 'grass'; }
/* chuva molha (o que está fora): grama/terra viram barro, folhas param de estalar */
function svFsWet(x,z){ if(SVFS.wet<0.05) return 0; try{ if(!isOutside(x,z)) return 0; }catch(e){} return SVFS.wet; }
function svFsResolve(x,z,me){ let s=svFsSurf(x,z,me); const w=svFsWet(x,z); if(w>0.55&&(s==='dirt'||(s==='grass'&&w>0.8))) s='mud'; return {s,w}; }

/* ---------- blocos de som (servem para qualquer AudioContext, inclusive o offline) ---------- */
const SVFS_NB=new WeakMap();
function svFsNoiseBuf(C){ let b=SVFS_NB.get(C); if(!b){ const n=C.sampleRate|0; b=C.createBuffer(1,n,C.sampleRate); const d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; SVFS_NB.set(C,b); } return b; }
const svFsR=(a,b)=>a+Math.random()*(b-a);
function svFsEnv(g,t,a,peak,d){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(peak,0.0002),t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); }
/* ruído filtrado: f, fe (fim), q, type, d, g, a */
function svFsN(C,out,t,o){ if(!(o.g>0.0005)) return; const s=C.createBufferSource(); s.buffer=svFsNoiseBuf(C); s.loop=true; s.playbackRate.value=o.r||svFsR(0.85,1.15);
  const f=C.createBiquadFilter(); f.type=o.type||'bandpass'; f.frequency.setValueAtTime(o.f,t); if(o.fe) f.frequency.exponentialRampToValueAtTime(o.fe,t+(o.a||0.002)+o.d); f.Q.value=o.q||0.8;
  const g=C.createGain(); svFsEnv(g,t,o.a||0.002,o.g,o.d); s.connect(f); f.connect(g); g.connect(out); s.start(t,Math.random()*0.9); s.stop(t+(o.a||0.002)+o.d+0.03); }
/* tom: f, fe, type, d, g, a, bp/bq */
function svFsO(C,out,t,o){ if(!(o.g>0.0005)) return; const v=C.createOscillator(); v.type=o.type||'sine'; v.frequency.setValueAtTime(o.f,t); if(o.fe) v.frequency.exponentialRampToValueAtTime(o.fe,t+(o.a||0.003)+o.d);
  const g=C.createGain(); svFsEnv(g,t,o.a||0.003,o.g,o.d); let n=v; if(o.bp){ const f=C.createBiquadFilter(); f.type='bandpass'; f.frequency.value=o.bp; f.Q.value=o.bq||5; v.connect(f); n=f; }
  n.connect(g); g.connect(out); v.start(t); v.stop(t+(o.a||0.003)+o.d+0.03); }
/* gravação: buffer, filtro (lp/hp), g, rate */
function svFsS(C,out,t,buf,o){ if(!buf||!(o.g>0.0005)) return; const s=C.createBufferSource(); s.buffer=buf; s.playbackRate.value=o.rate||svFsR(0.94,1.06);
  const g=C.createGain(); g.gain.value=o.g; let n=s; if(o.lp){ const f=C.createBiquadFilter(); f.type='lowpass'; f.frequency.value=o.lp; n.connect(f); n=f; } if(o.hp){ const f=C.createBiquadFilter(); f.type='highpass'; f.frequency.value=o.hp; n.connect(f); n=f; }
  n.connect(g); g.connect(out); s.start(t); }
/* grãos (cascalho, folhas, terra): n estalos curtos espalhados em `sp` segundos */
function svFsGrains(C,out,t,n,sp,f0,f1,g0,g1,q){ for(let i=0;i<n;i++){ const tt=t+Math.pow(Math.random(),1.6)*sp; svFsN(C,out,tt,{f:svFsR(f0,f1),q:q||2,d:svFsR(0.006,0.024),g:svFsR(g0,g1),a:0.001}); } }
function svFsSmp(run){ const L=run?['step_run1','step_run2','step_run3','step_run4','step_run5']:['step_walk1','step_walk2','step_walk3','step_walk4','step_walk5'];
  const ok=L.filter(n=>SVFS.buf[n]); return ok.length?SVFS.buf[ok[Math.floor(Math.random()*ok.length)]]:null; }

/* ---------- uma pisada ----------
   o: run 0..1 (andar → correr), cr agachado, land aterrissar, scuff passinho/arrastar, z zumbi, drag perna arrastada,
      w molhado 0..1, tall grama alta, up andar de cima */
/* ganho por chão (medido offline contra o concreto, que tem a gravação por baixo): o sintetizado sozinho saía ~3× mais baixo */
const SVFS_G={grass:1.8,leaves:2.9,dirt:1.7,gravel:3.3,mud:1.9,concrete:1,asphalt:1,tile:1,wood:1.05,metal:1.7,water:2.7};
function svFsHit(C,out0,t,surf,o){ const out=C.createGain(); out.gain.value=SVFS_G[surf]||1; out.connect(out0); const run=o.run||0, cr=o.cr?1:0, land=o.land?1:0, sc=o.scuff?1:0;
  const E=land?1.55:sc?0.45:(0.72+0.45*run)*(cr?0.62:1)*(o.z?0.8:1);
  const tt=land?0.028:(0.085-0.045*run)*(cr?1.35:1)*(o.z?1.3:1);   /* calcanhar → ponta */
  const hard=surf==='concrete'||surf==='asphalt'||surf==='tile'||surf==='wood'||surf==='metal';
  const smp=hard&&!o.z?svFsSmp(run>0.5||land):null;
  const thump=(lp,g,lo)=>{ svFsN(C,out,t,{type:'lowpass',f:lp,d:0.05+0.03*land,g:g*E,q:0.7}); svFsO(C,out,t,{f:lo||70,fe:(lo||70)*0.65,d:0.06+0.04*land,g:g*0.55*E}); };
  const heel=(fn)=>{ fn(t,1); if(land) fn(t+0.024,0.8); };
  switch(surf){
    case 'concrete': case 'asphalt': {
      thump(420,0.2,80); svFsS(C,out,t,smp,{g:0.95*E,hp:surf==='asphalt'?90:140,lp:surf==='asphalt'?6500:null});
      heel((h,k)=>svFsN(C,out,h,{f:2300,q:1.1,d:0.02,g:0.11*E*k}));
      if(!sc) svFsN(C,out,t+tt,{f:3400,fe:2600,q:0.7,d:0.045,g:(0.05+0.03*cr)*E});
      if(surf==='asphalt'||Math.random()<0.4) svFsGrains(C,out,t,surf==='asphalt'?5:2,0.05,3000,6500,0.02*E,0.05*E,3);
      if(sc) svFsN(C,out,t,{f:2800,fe:1800,q:0.6,d:0.14,g:0.07*E,a:0.02});
      break; }
    case 'tile': {
      thump(500,0.16,90); svFsS(C,out,t,smp,{g:0.85*E,hp:240});
      heel((h,k)=>svFsN(C,out,h,{f:3600,q:2.6,d:0.014,g:0.22*E*k,a:0.001}));
      if(!sc) svFsN(C,out,t+tt,{f:3000,q:2,d:0.012,g:0.09*E,a:0.001}); else svFsN(C,out,t,{f:3200,fe:2200,q:0.8,d:0.12,g:0.06*E,a:0.02});
      break; }
    case 'wood': {
      thump(300,0.24,110); svFsS(C,out,t,smp,{g:0.7*E,lp:2600});
      heel((h,k)=>{ svFsN(C,out,h,{f:svFsR(190,240),q:5,d:0.11,g:0.5*E*k}); svFsO(C,out,h,{f:svFsR(110,135),fe:90,d:0.1,g:0.13*E*k}); svFsN(C,out,h,{f:720,q:3,d:0.04,g:0.11*E*k}); });
      if(!sc) svFsN(C,out,t+tt,{f:520,q:3,d:0.05,g:0.09*E});
      if(Math.random()<(o.up?0.24:0.1)*(sc?2:1)){ const f=svFsR(240,420); svFsO(C,out,t+svFsR(0.03,0.08),{type:'sawtooth',f,fe:f*svFsR(0.7,1.25),d:svFsR(0.2,0.42),g:0.028*Math.max(0.6,E),a:0.05,bp:svFsR(900,1400),bq:9}); }
      break; }
    case 'metal': {
      thump(380,0.16,90); svFsS(C,out,t,smp,{g:0.55*E,lp:3200});
      const ring=(h,k)=>{ const b=svFsR(370,470); svFsN(C,out,h,{f:1500,q:3,d:0.035,g:0.24*E*k,a:0.001}); [[1,0.05,0.26],[2.32,0.035,0.18],[4.25,0.024,0.12],[6.63,0.014,0.09]].forEach(([m,g,d])=>svFsO(C,out,h,{f:b*m*svFsR(0.98,1.02),d,g:g*E*k,a:0.001})); };
      heel(ring); if(!sc) ring(t+tt,0.45);
      break; }
    case 'grass': {
      thump(260,0.3,62);
      const sw=0.13+0.09*(o.tall?1:0);
      heel((h,k)=>svFsN(C,out,h,{f:svFsR(4000,5200),fe:2500,q:0.6,d:sw,g:0.12*E*k,a:0.012}));
      if(!sc) svFsN(C,out,t+tt,{f:3500,fe:2100,q:0.6,d:0.1,g:0.075*E,a:0.01}); else svFsN(C,out,t,{f:3800,fe:2400,q:0.5,d:0.22,g:0.08*E,a:0.04});
      svFsGrains(C,out,t,3,0.06,2400,4200,0.015*E,0.035*E,2);
      if(o.w>0.3) svFsN(C,out,t+0.01,{f:820,q:1.5,d:0.06,g:0.08*o.w*E});
      break; }
    case 'leaves': {
      thump(240,0.28,62); const dry=1-0.65*(o.w||0);
      heel((h,k)=>svFsGrains(C,out,h,Math.round((12+8*run)*k*(o.z?0.5:1)),0.13*(1-0.3*run),2200,6500,0.05*E*dry,0.13*E*dry,1.8));
      svFsN(C,out,t,{f:5000,fe:3000,q:0.6,d:0.12,g:0.06*E,a:0.01});
      if(!sc) svFsGrains(C,out,t+tt,Math.round(5*(o.z?0.5:1)),0.06,2600,6000,0.03*E*dry,0.08*E*dry,1.8);
      if(Math.random()<0.07*dry){ const h=t+svFsR(0.01,0.06); svFsN(C,out,h,{f:1600,q:6,d:0.012,g:0.38*E,a:0.0008}); svFsO(C,out,h,{f:900,fe:420,d:0.02,g:0.05*E,a:0.001}); }
      break; }
    case 'dirt': {
      thump(320,0.42,65); svFsN(C,out,t,{f:650,q:1.2,d:0.06,g:0.14*E});
      heel((h,k)=>svFsGrains(C,out,h,Math.round(6*k),0.07,1500,3500,0.03*E,0.06*E,1.5));
      if(!sc) svFsN(C,out,t+tt,{f:1800,fe:1000,q:0.8,d:0.07,g:0.07*E,a:0.006}); else svFsN(C,out,t,{f:1600,fe:900,q:0.6,d:0.2,g:0.09*E,a:0.03});
      break; }
    case 'gravel': {
      thump(300,0.32,65); svFsN(C,out,t,{f:2500,q:0.5,d:0.1,g:0.06*E,a:0.004});
      heel((h,k)=>svFsGrains(C,out,h,Math.round((16+12*run)*(land?1.5:1)*k*(o.z?0.5:1)),0.15*(1-0.3*run),1400,5200,0.06*E,0.16*E,2.2));
      if(!sc) svFsGrains(C,out,t+tt,Math.round(8*(o.z?0.5:1)),0.07,1800,5200,0.04*E,0.1*E,2.2); else svFsGrains(C,out,t,10,0.22,1500,4500,0.03*E,0.08*E,2);
      break; }
    case 'water': {
      thump(220,0.18,60);
      heel((h,k)=>{ svFsN(C,out,h,{f:1100,fe:550,q:0.7,d:0.2,g:0.3*E*k,a:0.008}); svFsN(C,out,h,{type:'highpass',f:3200,d:0.13,g:0.1*E*k,a:0.004}); svFsN(C,out,h,{f:400,q:1,d:0.05,g:0.2*E*k}); });
      for(let i=0;i<4;i++){ const f=svFsR(350,750); svFsO(C,out,t+svFsR(0.03,0.22),{f,fe:f*2.2,d:svFsR(0.03,0.06),g:0.035*E,a:0.002}); }
      if(!sc) svFsN(C,out,t+tt+0.06,{f:1800,fe:900,q:0.8,d:0.12,g:0.12*E,a:0.01});
      break; }
    case 'mud': {
      thump(260,0.38,60);
      heel((h,k)=>svFsN(C,out,h,{f:420,fe:260,q:2.5,d:0.12,g:0.2*E*k,a:0.006}));
      if(!sc){ svFsN(C,out,t+tt+0.03,{f:700,fe:1100,q:3,d:0.09,g:0.12*E,a:0.01}); svFsO(C,out,t+tt+0.04,{f:300,fe:520,d:0.05,g:0.03*E}); }
      break; }
  }
  /* chão duro molhado: respingo e chiado; às vezes uma poça */
  const w=o.w||0; if(w>0.05&&hard&&surf!=='wood'){ svFsN(C,out,t,{f:2600,fe:1300,q:0.8,d:0.07,g:0.1*E*w}); svFsN(C,out,t,{type:'highpass',f:5500,d:0.05,g:0.05*E*w});
    if(Math.random()<w*0.35) svFsN(C,out,t+0.005,{f:1000,fe:520,q:0.7,d:0.16,g:0.16*E*w,a:0.006}); }
  /* zumbi arrastando a perna */
  if(o.drag) svFsN(C,out,t+0.04,{f:surf==='grass'||surf==='leaves'?3600:2000,fe:1200,q:0.6,d:0.22,g:0.07*E,a:0.05});
}

/* ---------- tocar no jogo ---------- */
const _fsV=new THREE.Vector3();
function svFsSpatial(x,z,range){ const dx=x-P.pos.x, dz=z-P.pos.z, d=Math.hypot(dx,dz); if(d>=range) return null;
  let pan=0; try{ camera.getWorldDirection(_fsV); const l=Math.hypot(_fsV.x,_fsV.z)||1; pan=d>0.3?((-_fsV.z/l)*dx+(_fsV.x/l)*dz)/d:0; }catch(e){}
  let vol=Math.pow(1-d/range,1.4), lp=16000+(900-16000)*Math.min(1,d/range);
  if(d>2.2){ try{ if(typeof losClear==='function'&&!losClear({x:P.pos.x,z:P.pos.z},{x,z})){ vol*=0.55; lp=Math.min(lp,1100); } }catch(e){} }
  return {vol,pan:clamp(pan,-1,1)*0.85,lp}; }
function svFsPlay(surf,o,x,z){ const C=Snd.ctx; if(!C||C.state!=='running') return false;
  let vol=o.vol==null?1:o.vol, pan=o.pan||0, lp=null;
  if(x!=null){ const sp=svFsSpatial(x,z,o.range||20); if(!sp) return true; vol*=sp.vol; pan=clamp(pan+sp.pan,-1,1); lp=sp.lp; if(vol<0.02) return true; }
  let inside=false; try{ inside=x!=null?!isOutside(x,z):!isOutside(P.pos.x,P.pos.z); }catch(e){}
  const out=Snd.out(0.62*vol,pan,inside?0.16:0.06,lp); if(!out) return false;
  try{ svFsHit(C,out,Snd.now+0.004,surf,o); }catch(e){ if(!SVFS.err){ SVFS.err=1; console.warn('[Bunker] passos',e); } }
  return true; }

/* jogador: fp = veio do balanço da 1ª pessoa (o Snd.at já baixou o agachado) */
function svFsPlayer(kind,run,fp){ const r=svFsResolve(P.pos.x,P.pos.z,true); const cr=P.crouch>0.5;
  const spd=Math.hypot(P.vx||0,P.vz||0)||(SVTP&&SVTP.spd)||0;
  const rk=run||P.sprinting?1:clamp((spd-1.6)/2.4,0,0.7);
  SVFS.foot^=1; const pan=(SVFS.foot?-1:1)*(TPS&&TPS.on?0.05:0.09);
  const o={run:rk,cr,land:kind==='land',scuff:kind==='scuff'||kind==='crawl',w:r.w,tall:r.s==='grass'&&typeof SVGR!=='undefined'&&SVGR.on!==false,up:typeof SVUP!=='undefined'&&!!SVUP.on,pan,
    vol:(kind==='land'?1:kind==='crawl'?0.5:(fp||!cr)?1:0.45)*(rk>0.5?1.12:1)};
  svFsPlay(r.s,o); if(kind==='land'&&Snd.hasSample&&Snd.hasSample('jump_land')){ try{ Snd.sample('jump_land',{vol:0.32,wet:0.08,rate:svFsR(0.95,1.05)}); }catch(e){} }
  svFsNoise(r.s,rk,cr,kind); return r.s; }
/* chão barulhento: zumbi escuta */
function svFsNoise(surf,rk,cr,kind){ if(cr||kind==='scuff'||kind==='crawl'||typeof svNoise!=='function') return; const L=SVFS_L[surf]||1; if(L<=1.1) return;
  if(G.t-SVFS.noiseT<0.2) return; SVFS.noiseT=G.t;
  if(typeof SVDEVX!=='undefined'&&SVDEVX.inv) return;
  const r=rk>0.6?13+(L-1)*14:(L-1)*12*(kind==='land'?1.6:1); if(r>2) try{ svNoise(P.pos.x,P.pos.z,r); }catch(e){} }

/* ---------- pé de verdade na terceira pessoa ---------- */
const _fsW=new THREE.Vector3(), _fsG=new THREE.Vector3();
function svFsBones(rp){ if(!SVFS.on||CUR!=='surv') return; const p=rp.parts; if(!p||!p.mxBones) return; const R=p._svR, D=R&&R.D; if(!D) return; const I=D.idx, B=p.mxBones;
  const st=rp._fs||(rp._fs={t:null,f:[{h:0,v:0,min:9,arm:0,last:-9},{h:0,v:0,min:9,arm:0,last:-9}]});
  const t=SVTP.t; if(st.t===t) return; const dt=st.t==null?0:t-st.t; st.t=t;   /* o osso é montado 2× por quadro */
  const mine=rp.peer==='_tps'; if(mine) SVFS.boneT=G.t; else SVFS.remT=G.t;
  const Sx=SVTP.S||{}; if(Sx.air||Sx.down||Sx.vault||(Sx.slide!=null&&Sx.slide>=0)) { st.f.forEach(F=>{ F.arm=0; F.min=9; }); return; }
  if(mine&&typeof SVCAR!=='undefined'&&SVCAR.drive) return;
  rp.g.getWorldPosition(_fsG);
  const ids=[[I.LeftFoot,I.LeftToeBase],[I.RightFoot,I.RightToeBase]];
  for(let i=0;i<2;i++){ const bi=ids[i][0]; if(bi==null||!B[bi]) continue; const F=st.f[i];
    B[bi].updateWorldMatrix(true,false); B[bi].getWorldPosition(_fsW); const h=_fsW.y-_fsG.y;
    if(!(dt>0)||dt>0.2){ F.h=h; F.min=Math.min(F.min,h); continue; }
    const v=(h-F.h)/dt; F.h=h; F.min=Math.min(F.min+dt*0.04,h);
    const rel=h-F.min; if(rel>0.045) F.arm=1; if(F.arm) F.vmin=Math.min(F.vmin||0,v);
    /* calcanhar: descia rápido e parou perto do chão (o pé ainda vai assentar ~3 cm depois); ou já assentou */
    const strike=(rel<0.065&&v>-0.15&&(F.vmin||0)<-0.35)||(rel<0.022&&v>-0.08);
    if(F.arm&&strike&&t-F.last>0.18){ F.arm=0; F.last=t; const down=-(F.vmin||0); F.vmin=0; svFsBoneStep(rp,mine,i,Sx,down); } } }
function svFsBoneStep(rp,mine,foot,Sx,down){ const spd=Sx.spd||0, cr=(Sx.cr||0)>0.5, run=Sx.spr?1:clamp((spd-1.6)/2.4,0,0.7);
  const scuff=spd<0.45; const pan=(foot?1:-1)*0.05;
  if(mine){ const r=svFsResolve(P.pos.x,P.pos.z,true);
    const o={run,cr,scuff,w:r.w,tall:r.s==='grass'&&typeof SVGR!=='undefined'&&SVGR.on!==false,up:typeof SVUP!=='undefined'&&!!SVUP.on,pan,vol:(cr?0.45:1)*(run>0.5?1.12:1)*(scuff?0.7:1)};
    svFsPlay(r.s,o); svFsNoise(r.s,run,cr,scuff?'scuff':'step'); SVFS.last={s:r.s,foot,t:G.t,down}; }
  else { const r=svFsResolve(rp.x,rp.z,false); svFsPlay(r.s,{run,cr,scuff,w:r.w,vol:(cr?0.45:0.9),range:22},rp.x,rp.z); } }
{ const bp=svTpBonesPost; svTpBonesPost=function(rp){ const r=bp.apply(this,arguments); try{ svFsBones(rp); }catch(e){ if(!SVFS.berr){ SVFS.berr=1; console.warn('[Bunker] passos (ossos)',e); } } return r; }; }
const svFsTpsLive=()=>typeof TPS!=='undefined'&&TPS.on&&TPS.rp&&SVTP.on&&G.t-SVFS.boneT<0.3;

/* ---------- desvio dos passos antigos ---------- */
{ const st0=Snd.step; Snd.step=function(outside,run){ if(CUR!=='surv'||!SVFS.on) return st0.apply(this,arguments);
    try{
      if(SVFS.zc){ const z=SVFS.zc; const r=svFsResolve(z.pos.x,z.pos.z,false); svFsPlay(r.s,{run:1,land:false,w:r.w,vol:1.3,range:24},z.pos.x,z.pos.z); return; }   /* bruto */
      if(SVFS.inAv){ if(G.t-SVFS.remT<0.3) return; return st0.apply(this,arguments); }   /* amigos: o pé de verdade toca */
      if(SVFS.inUP){
        if(SVFS.wasAir&&P.y<=0.001&&!SVFS.landDone){ SVFS.landDone=1; svFsPlayer('land',true); return; }
        if(P.down){ svFsPlayer('crawl',false,true); return; }
        if(svFsTpsLive()) return;
        svFsPlayer('step',run,true); return; }
      svFsPlayer(run?'land':'scuff',run); return;   /* fim do deslizar etc. */
    }catch(e){ if(!SVFS.serr){ SVFS.serr=1; console.warn('[Bunker] passos',e); } }
    return st0.apply(this,arguments); }; }
{ const up=updatePlayer; updatePlayer=function(dt){ if(CUR!=='surv') return up.apply(this,arguments); SVFS.inUP=1; SVFS.wasAir=P.y>0.001?1:0; SVFS.landDone=0; try{ return up.apply(this,arguments); } finally{ SVFS.inUP=0; } }; }
{ const ua=updateAvatars; updateAvatars=function(){ if(CUR!=='surv') return ua.apply(this,arguments); SVFS.inAv=1; try{ return ua.apply(this,arguments); } finally{ SVFS.inAv=0; } }; }

/* ---------- zumbis: pisada pela fase do AM ---------- */
{ const az=animateZombie; animateZombie=function(z,dt){ if(CUR!=='surv'||!SVFS.on) return az.apply(this,arguments);
    const Z=z&&z._za, ph0=Z?Z.ph:null; SVFS.zc=z; let r; try{ r=az.apply(this,arguments); } finally{ SVFS.zc=null; }
    try{ const Z2=z._za; if(Z2&&ph0!=null&&!z.ghost&&!z.dead&&Z2.m>0.3){ const a=Math.floor((ph0-0.35)/Math.PI), b=Math.floor((Z2.ph-0.35)/Math.PI);
        if(a!==b){ const d=Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z);
          if(d<16){ if(G.t-SVFS.zqT>0.25){ SVFS.zqT=G.t; SVFS.zq=0; } if(SVFS.zq<3){ SVFS.zq++; const rr=svFsResolve(z.pos.x,z.pos.z,false), foot=b&1;
              const drag=Z2.drag&&((Z2.drag<0)===(foot===0))&&Z2.k<0.5;
              svFsPlay(rr.s,{z:1,run:Z2.k||0,w:rr.w,drag,vol:0.55+0.35*(Z2.k||0),range:16},z.pos.x,z.pos.z); } } } } }catch(e){}
    return r; }; }

/* ---------- pouso do pulo de cerca/janela, gravações, chão molhado ---------- */
v9On('always',dt=>{ if(CUR!=='surv') return;
  if(G.t-SVFS.bufT>1.5&&Snd.ctx){ SVFS.bufT=G.t; for(let i=1;i<=5;i++) for(const b of ['step_walk','step_run']){ const n=b+i; if(SVFS.buf[n]) continue;
      if(Snd.hasSample&&Snd.hasSample(n)){ try{ const h=Snd.sample(n,{vol:0,prio:true}); if(h&&h.src&&h.src.buffer){ SVFS.buf[n]=h.src.buffer; h.stop(0.01); } }catch(e){} } } }
  const rain=typeof SVCL!=='undefined'&&SVCL.c?SVCL.c.rain||0:0; const d=Math.min(dt||0,0.25);
  if(rain>0.05) SVFS.wet=Math.min(1,SVFS.wet+rain*0.06*d); else SVFS.wet=Math.max(0,SVFS.wet-0.004*d);
  if(typeof SVV!=='undefined'){ if(SVV.thud&&!SVFS.vThud){ SVFS.vThud=1; try{ const r=svFsResolve(P.pos.x,P.pos.z,true); svFsPlay(r.s,{land:true,w:r.w,vol:0.7}); }catch(e){} } else if(!SVV.thud) SVFS.vThud=0; } });
v9On('reset',()=>{ SVFS.wet=0; SVFS.boneT=-9; SVFS.remT=-9; SVFS.last=null; });

CMDS.sv_passos={cheat:0,d:'sv_passos [info|grama|folhas|terra|cascalho|concreto|asfalto|ceramica|madeira|metal|agua|barro|0|1] · som dos passos por terreno',f:a=>{
  const A=(a[0]||'info').toLowerCase(); if(A==='0'||A==='1'){ SVFS.on=A==='1'; cprint('passos por terreno: '+(SVFS.on?'ligados':'desligados')); return; }
  const inv={grama:'grass',folhas:'leaves',terra:'dirt',cascalho:'gravel',concreto:'concrete',asfalto:'asphalt',ceramica:'tile','cerâmica':'tile',madeira:'wood',metal:'metal',agua:'water','água':'water',barro:'mud'};
  if(inv[A]){ const s=inv[A]; let i=0; const go=()=>{ svFsPlay(s,{run:i>=4?1:0,pan:(i&1?0.06:-0.06)}); if(++i<8) setTimeout(go,i<4?520:330); }; go(); cprint('tocando '+A+': 4 passos andando, 4 correndo'); return; }
  const r=svFsResolve(P.pos.x,P.pos.z,true); cprint('chão: '+SVFS_N[r.s]+' · molhado '+Math.round(r.w*100)+'% · '+(svFsTpsLive()?'pé de verdade (3ª pessoa)':'balanço da câmera (1ª pessoa)')+(SVFS.last?' · último: '+SVFS_N[SVFS.last.s]+' pé '+(SVFS.last.foot?'direito':'esquerdo'):'')); }};
