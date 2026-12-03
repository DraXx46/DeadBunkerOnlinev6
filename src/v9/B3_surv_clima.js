/* ================= v9 · SOBREVIVÊNCIA · CLIMA (chuva, tempestade, neblina, nublado) =================
   · SVCL guarda o clima pedido (SVCL.k) e os valores atuais que andam devagar até ele (transição de ~8 s)
   · embrulha o svDnApply do 91: depois do dia/noite, engrossa a neblina, escurece o céu e as luzes e puxa as cores para o cinza
   · chuva desenhada toda no shader (LineSegments que dão a volta numa caixa em torno da câmera; nada é mexido pela CPU), com vento
   · dentro de casa (indoor) a chuva some da frente e o som fica abafado (chuva no telhado)
   · tempestade: relâmpagos (clarão no céu e na luz ambiente) e trovão sintetizado chegando depois pela distância
   · chuva e tempestade abafam o barulho: os zumbis ouvem de mais perto (embrulho do svNoise)
   · clima auto: muda sozinho a cada 3–9 horas do jogo. Por padrão fica limpo (só muda pelo console)
   · console: clima <limpo|nublado|neblina|chuva|tempestade|auto> · raio */
const SVCLK={   /* neblina ×, escuro, cinza, chuva, relâmpagos */
  limpo:{fog:1,dark:0,gray:0,rain:0,lt:0},
  nublado:{fog:1.35,dark:0.3,gray:0.55,rain:0,lt:0},
  neblina:{fog:4.2,dark:0.18,gray:0.7,rain:0,lt:0},
  chuva:{fog:1.9,dark:0.42,gray:0.65,rain:0.6,lt:0},
  tempestade:{fog:2.5,dark:0.58,gray:0.8,rain:1,lt:1}};
const SVCL={k:'limpo',auto:false,autoT:0,c:{fog:1,dark:0,gray:0,rain:0,lt:0},mesh:null,u:null,flT:0,nextLt:6,A:null,indoor:0,wind:{x:2,z:0.8}};
const _clGray=new THREE.Color(0x6c7078), _clFogG=new THREE.Color(0x8a8e94);
function svClSet(k){ if(!SVCLK[k]) return false; SVCL.k=k; SVCL.nextLt=3+Math.random()*6; const a=Math.random()*6.283, w=k==='tempestade'?5:k==='chuva'?2.2:1; SVCL.wind={x:Math.cos(a)*w,z:Math.sin(a)*w}; return true; }
/* ---------------- chuva ---------------- */
function svClRainBuild(){ if(SVCL.mesh) return; const N=4200, pos=new Float32Array(N*2*3), aS=new Float32Array(N*2*3), aE=new Float32Array(N*2);
  for(let i=0;i<N;i++){ const x=Math.random(), y=Math.random(), z=Math.random(); for(let e=0;e<2;e++){ const j=i*2+e; aS[j*3]=x; aS[j*3+1]=y; aS[j*3+2]=z; aE[j]=e; } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('aS',new THREE.BufferAttribute(aS,3)); g.setAttribute('aE',new THREE.BufferAttribute(aE,1));
  const u={uT:{value:0},uCam:{value:new THREE.Vector3()},uBox:{value:new THREE.Vector3(34,20,34)},uVel:{value:new THREE.Vector3(2,-17,0.8)},uLen:{value:0.55},uOp:{value:0},uCol:{value:new THREE.Color(0xaab4c0)},uN:{value:1}};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,
    vertexShader:`attribute vec3 aS; attribute float aE; uniform float uT,uLen,uN; uniform vec3 uCam,uBox,uVel; varying float vA;
      void main(){ vec3 o=uCam-uBox*0.5; vec3 p=o+mod(aS*uBox+uVel*uT-o,uBox); vec3 d=normalize(uVel); p-=d*uLen*aE;
        vec2 r=(p.xz-uCam.xz)/(uBox.xz*0.5); float e=1.0-smoothstep(0.55,1.0,length(r));
        vA=e*step(fract(aS.x*91.7+aS.z*13.1),uN)*smoothstep(-0.1,0.4,p.y)*(0.55+0.45*aE);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`,
    fragmentShader:`uniform vec3 uCol; uniform float uOp; varying float vA; void main(){ if(vA<0.01) discard; gl_FragColor=vec4(uCol,vA*uOp); }`});
  const L=new THREE.LineSegments(g,m); L.frustumCulled=false; L.renderOrder=5; L.visible=false; scene.add(L); SVCL.mesh=L; SVCL.u=u; }
function svClIndoor(){ try{ if(typeof SVUP!=='undefined'&&SVUP.on) return 1; const X=Math.floor(P.pos.x/S), Z=Math.floor(P.pos.z/S); return indoor[Z*MW+X]?1:0; }catch(e){ return 0; } }
/* ---------------- som ---------------- */
function svClAudio(rain,ind,on){ const ctx=Snd.ctx; if(!ctx||ctx.state!=='running') return; let A=SVCL.A;
  if(!A){ if(!on||rain<0.02) return; const out=Snd.out(1,0,0.06,null); if(!out) return; const nb=typeof svKfNB==='function'?svKfNB(ctx):null; if(!nb) return;
    const src=ctx.createBufferSource(); src.buffer=nb; src.loop=true; src.start();
    const hp=ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=420; const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=6500;
    const g=ctx.createGain(); g.gain.value=0; src.connect(hp); hp.connect(lp); lp.connect(g);
    const lo=ctx.createBiquadFilter(); lo.type='lowpass'; lo.frequency.value=260; const g2=ctx.createGain(); g2.gain.value=0; src.connect(lo); lo.connect(g2);
    g.connect(out); g2.connect(out); A=SVCL.A={src,lp,g,g2}; }
  const t=ctx.currentTime, v=on?rain:0; A.g.gain.setTargetAtTime(v*(ind?0.2:0.34),t,0.4); A.g2.gain.setTargetAtTime(v*(ind?0.5:0.3),t,0.4); A.lp.frequency.setTargetAtTime(ind?1100:6500,t,0.3);
  if(!on&&rain<0.01&&A.g.gain.value<0.002){ try{ A.src.stop(); }catch(e){} SVCL.A=null; } }
function svClThunder(dist){ const ctx=Snd.ctx; if(!ctx||ctx.state!=='running') return; const out=Snd.out(1,0,0.25,null); if(!out||typeof svKfNB!=='function') return;
  const t=ctx.currentTime, near=dist<300, s=ctx.createBufferSource(); s.buffer=svKfNB(ctx); s.playbackRate.value=near?0.7:0.45;
  const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(near?900:320,t); lp.frequency.exponentialRampToValueAtTime(70,t+4);
  const g=ctx.createGain(), k=(SVCL.indoor?0.6:1)*clamp(1.3-dist/1600,0.25,1); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.9*k,t+(near?0.03:0.35));
  g.gain.setTargetAtTime(0.45*k,t+0.4,0.5); g.gain.setTargetAtTime(0,t+1.4,1.1); s.connect(lp); lp.connect(g); g.connect(out); s.start(t,Math.random()*1.5); s.stop(t+6.5); }
function svClLightning(){ SVCL.flT=0.55+Math.random()*0.35; const dist=150+Math.random()*1300; setTimeout(()=>{ try{ svClThunder(dist); }catch(e){} },Math.min(4500,dist/343*1000)); }
/* ---------------- dia e noite ---------------- */
{ const ap=svDnApply; svDnApply=function(){ const r=ap.apply(this,arguments); try{ svClApply(); }catch(e){ console.warn('[Bunker] clima',e); } return r; }; }
function svClApply(){ const c=SVCL.c, T=SVCLK[SVCL.k]; if(!T) return; const dt=clamp(G.t-(SVCL.t0??G.t),0,0.1); SVCL.t0=G.t; const kk=1-Math.exp(-dt/2.6);
  for(const q in T) c[q]+=(T[q]-c[q])*kk;
  if(SVCL.flT>0){ SVCL.flT-=dt; c.fl=SVCL.flT<=0?0:SVCL.flT>0.3?(Math.random()<0.4?1:0.3):Math.random()*0.5; } else c.fl=0;
  if(c.lt>0.5&&G.state==='playing'){ SVCL.nextLt-=dt; if(SVCL.nextLt<=0){ SVCL.nextLt=5+Math.random()*16; svClLightning(); } }
  const on=c.fog>1.01||c.dark>0.01||c.gray>0.01||c.rain>0.01||c.fl>0;
  if(on){ scene.fog.density*=c.fog; scene.fog.color.lerp(_clFogG,c.gray*0.5).multiplyScalar(1-c.dark*0.45); scene.background.copy(scene.fog.color);
    if(hemi) hemi.intensity=hemi.intensity*(1-c.dark*0.45)+c.fl*1.6; const L=SVL.sun; if(L) L.intensity*=(1-c.dark*0.95);
    if(SVDN.u){ const U=SVDN.u; U.uTop.value.lerp(_clGray,c.gray*0.85).multiplyScalar(1-c.dark*0.55); U.uHor.value.lerp(_clFogG,c.gray*0.8).multiplyScalar(1-c.dark*0.45); U.uSunCol.value.multiplyScalar(1-c.gray*0.9);
      if(c.fl>0){ U.uTop.value.addScalar(c.fl*0.45); U.uHor.value.addScalar(c.fl*0.55); } U.uNight.value*=(1-c.gray); }
    if(typeof skyStars!=='undefined'&&skyStars) skyStars.material.opacity*=(1-c.gray); }
  /* chuva */
  SVCL.indoor=svClIndoor(); const rv=c.rain;
  if(rv>0.01){ svClRainBuild(); const U=SVCL.u; SVCL.mesh.visible=true; U.uT.value=G.t; camera.getWorldPosition(U.uCam.value);
    U.uVel.value.set(SVCL.wind.x,-17-rv*5,SVCL.wind.z); U.uN.value=clamp(rv,0.05,1); U.uOp.value=(SVCL.indoor?0.12:0.42)*(0.6+0.4*rv)*(1-SVDN.night*0.35);
    U.uCol.value.setHex(0xaab4c0).multiplyScalar(0.6+0.4*(1-SVDN.night)+c.fl); }
  else if(SVCL.mesh) SVCL.mesh.visible=false;
  try{ svClAudio(rv,SVCL.indoor,G.state==='playing'&&CUR==='surv'); }catch(e){} }
/* fora da Sobrevivência: some tudo */
v9On('always',()=>{ if(CUR==='surv') return; if(SVCL.mesh&&SVCL.mesh.visible) SVCL.mesh.visible=false; if(SVCL.A) try{ svClAudio(0,0,false); }catch(e){} });
v9On('frame',dt=>{ if(CUR!=='surv'||!SVCL.auto||G.state!=='playing') return; SVCL.autoT-=(dt||0.016)*SVDN.rate; if(SVCL.autoT>0) return; SVCL.autoT=3+Math.random()*6;
  const L=[['limpo',5],['nublado',3],['neblina',1.2],['chuva',2],['tempestade',0.8]]; let x=Math.random()*L.reduce((s,e)=>s+e[1],0); for(const [k,w] of L){ x-=w; if(x<=0){ svClSet(k); break; } } });
/* campanha nova: tempo limpo */
{ const b0=svBegin; svBegin=function(){ if(!SVCL.auto) svClSet('limpo'); return b0.apply(this,arguments); }; }
/* a chuva cobre o barulho: zumbis ouvem de mais perto */
{ const n0=svNoise; svNoise=function(x,z,r){ if(CUR==='surv'&&SVCL.c.rain>0.05&&r) r*=1-0.28*SVCL.c.rain; arguments[2]=r; return n0.apply(this,arguments); }; }
CMDS.clima={cheat:1,d:'clima <limpo|nublado|neblina|chuva|tempestade|auto> · muda o tempo na Sobrevivência (auto = muda sozinho)',f:a=>{ if(CUR!=='surv'){ cprint('Entre na Sobrevivência primeiro.','err'); return; }
  const k=String(a[0]||'').toLowerCase(); if(!k){ cprint(`clima: ${SVCL.k}${SVCL.auto?' (automático)':''} · opções: ${Object.keys(SVCLK).join(', ')}, auto`); return; }
  if(k==='auto'){ SVCL.auto=!SVCL.auto; SVCL.autoT=0; cprint('clima automático: '+(SVCL.auto?'ligado':'desligado')); return; }
  if(!svClSet(k)){ cprint('Opções: '+Object.keys(SVCLK).join(', ')+', auto','err'); return; } SVCL.auto=false; cprint('clima: '+k+' (muda aos poucos, ~8 s)'); }};
CMDS.raio={cheat:1,d:'raio · um relâmpago agora (com trovão)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na Sobrevivência primeiro.','err'); return; } svClLightning(); cprint('⚡'); }};
