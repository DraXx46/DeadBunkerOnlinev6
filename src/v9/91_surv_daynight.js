/* ================= v9 · SOBREVIVÊNCIA · DIA E NOITE =================
   · relógio próprio: 1 hora do jogo = 80 s (um dia inteiro em ~32 min). A campanha começa às 7h do dia 1; o relógio fica no alto da tela
   · céu em degradê feito na hora (shader): azul de dia, laranja e rosa no nascer e no pôr do sol, quase preto à noite com estrelas e lua;
     o sol e a lua andam pelo céu e a luz principal sai deles (cor e força mudam com a hora). Neblina e luz ambiente acompanham
   · sombras do sol (e da lua) em volta do jogador: prédios, árvores, carros e zumbis (desligadas no "Modo PC fraco")
   · à noite os postes que ainda funcionam acendem (os mais perto do jogador ganham luz de verdade; alguns piscam)
   · à noite os zumbis ficam mais rápidos e acordam mais; no escuro eles enxergam pior, mas a lanterna ligada entrega você de longe */
const SVDN={h:7,day:1,rate:1/80,sky:null,u:null,lamps:[],lampT:0,night:0,msg:'',hud:null,shadow:null,sun:new THREE.Vector3(),moon:new THREE.Vector3()};
// [hora, céu alto, horizonte, luz do céu, luz do chão, força ambiente, cor do sol/lua, força do sol/lua, neblina, densidade]
const SVDNK=[
  [0,0x03060e,0x0b1422,0x23304a,0x07080a,0.22,0x7f96c8,0.3,0x070b12,0.02],
  [4.6,0x040810,0x0e1626,0x25304a,0x07080a,0.23,0x7f96c8,0.28,0x0a0e16,0.021],
  [5.5,0x101a34,0x4a3a48,0x4a4a62,0x14100e,0.45,0xb08aa0,0.22,0x2a2630,0.019],
  [6.3,0x2e4a7a,0xf0a070,0x9a90a0,0x2a2218,0.5,0xffa060,0.85,0xb08a78,0.016],
  [8,0x3a6aa8,0xc4d4e2,0xbccad8,0x3a3226,0.7,0xffe2c0,1.3,0xaabccc,0.011],
  [12,0x2e62b0,0xbcd2ea,0xd6e2ee,0x46402e,0.74,0xfff6e8,1.45,0xb4c8dc,0.009],
  [16,0x3a68aa,0xcad4dc,0xd2d0c4,0x463c2a,0.72,0xffe6c0,1.4,0xbcc4c8,0.010],
  [18,0x34508a,0xf0b070,0xa88878,0x30261a,0.55,0xff8a40,1.0,0xc0906a,0.013],
  [18.9,0x1c2650,0xd0603a,0x6a5068,0x1a1210,0.42,0xff6a30,0.5,0x6a4a48,0.016],
  [19.8,0x0a1028,0x2a2440,0x3a3a58,0x0c0c10,0.4,0x8a96c0,0.25,0x1a1a26,0.019],
  [21,0x04070f,0x0c1424,0x24304a,0x07080a,0.23,0x7f96c8,0.3,0x080c14,0.02],
  [24,0x03060e,0x0b1422,0x23304a,0x07080a,0.22,0x7f96c8,0.3,0x070b12,0.02]];
const _dnA=new THREE.Color(), _dnB=new THREE.Color();
function svDnAt(h){ let i=0; while(i<SVDNK.length-2&&h>=SVDNK[i+1][0]) i++; const a=SVDNK[i], b=SVDNK[i+1], k=clamp((h-a[0])/(b[0]-a[0]),0,1);
  const col=j=>_dnA.setHex(a[j]).lerp(_dnB.setHex(b[j]),k).clone(), num=j=>lerp(a[j],b[j],k);
  return {top:col(1),hor:col(2),hs:col(3),hg:col(4),hi:num(5),lc:col(6),li:num(7),fog:col(8),fd:num(9)}; }
function svIsNight(){ return SVDN.h>=19.3||SVDN.h<5.6; }
function svSeeK(){ if(CUR!=='surv') return 1; const n=SVDN.night; let on=false; try{ on=FL.on; }catch(e){} return lerp(1,on?1.6:0.55,n); }

/* ---------------- céu ---------------- */
function svSkyBuild(){ if(SVDN.sky) return; const u={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGround:{value:new THREE.Color(0x101010)},uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color()},uMoon:{value:new THREE.Vector3(0,-1,0)},uDay:{value:1},uNight:{value:0}};
  const m=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`uniform vec3 uTop,uHor,uGround,uSun,uSunCol,uMoon; uniform float uDay,uNight; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=y>0.0?mix(uHor,uTop,pow(min(1.0,y*1.7),0.65)):mix(uHor,uGround,min(1.0,-y*5.0));
        float s=max(0.0,dot(d,uSun)); c+=uSunCol*(smoothstep(0.9988,0.9993,s)*3.0+pow(s,14.0)*0.32*uDay+pow(s,3.0)*0.1*uDay);
        float m=max(0.0,dot(d,uMoon)); c+=vec3(0.82,0.88,1.0)*(smoothstep(0.9990,0.9994,m)*1.1+pow(m,60.0)*0.12)*uNight;
        gl_FragColor=vec4(c,1.0); }`});
  const sph=new THREE.Mesh(new THREE.SphereGeometry(218,40,20),m); sph.renderOrder=-9; sph.frustumCulled=false; sph.visible=false; skyG.add(sph); SVDN.sky=sph; SVDN.u=u; }

/* ---------------- luzes ---------------- */
function svDnShadow(on){ if(SVDN.shadow===on) return; SVDN.shadow=on; const L=SVL.sun; if(!L) return; L.castShadow=on;
  if(on){ L.shadow.mapSize.set(2048,2048); const c=L.shadow.camera; c.left=-48; c.right=48; c.top=48; c.bottom=-48; c.near=1; c.far=320; c.updateProjectionMatrix(); L.shadow.bias=-0.0006; try{ L.shadow.normalBias=0.03; }catch(e){} }
  renderer.shadowMap.enabled=on||!!(typeof GFX!=='undefined'&&GFX.shadow); renderer.shadowMap.type=THREE.PCFSoftShadowMap; try{ v9MatsDirty(); }catch(e){} }
/* postes: num mundo acabado quase nenhum funciona. Cada campanha (SV.run) sorteia: ~5% acesos (zumbido leve), ~7% piscando, o resto apagado.
   As 6 luzes de verdade vão para as fontes mais perto: postes que funcionam e lamparinas acesas (A3) */
function svLampHash(p){ return ((Math.floor(p[0]*7.3)*73856093)^(Math.floor(p[2]*3.7)*19349663)^Math.imul((SV.run|0)+1,2654435761))>>>0; }
function svLampState(p){ const h=svLampHash(p)%100; return h<5?1:h<12?2+(svLampHash(p)>>>9)%3:0; }   /* 0 apagado · 1 aceso · 2,3,4 piscando (três ritmos) */
function svLampFlick(t,ph){ const a=Math.sin(t*0.9+ph)*Math.sin(t*0.37+ph*2.3); if(a>0.5) return 0.03;   /* apaga por uns segundos */
  const b=Math.sin(t*29+ph*5.1)+Math.sin(t*17.3+ph)*0.8+Math.sin(t*47+ph*3.7)*0.5; return b>1.3?0.06:b>1.05?0.5:1; }
function svLampLvl(st,t){ return st===1?0.97+0.03*Math.sin(t*50):svLampFlick(t,st*13.7); }
function svDnLamps(){ if(!SVDN.pool){ SVDN.pool=[]; for(let i=0;i<6;i++){ const l=new THREE.PointLight(0xffc27a,0,22,2); MAPG.surv.add(l); SVDN.pool.push(l); } }
  const list=[], px=P.pos.x, pz=P.pos.z;
  for(const c of SV.chunks.values()){ if(!c.g.visible||!c.g.userData.lamps) continue; for(const p of c.g.userData.lamps){ const st=svLampState(p); if(!st) continue; const d=Math.hypot(p[0]-px,p[2]-pz); if(d<90) list.push({d,k:'poste',x:p[0],y:p[1]-0.3,z:p[2],st}); } }
  if(typeof SVLP!=='undefined') for(const L of SVLP.list){ if(!L.on) continue; const d=Math.hypot(L.x-px,L.z-pz); if(d<45) list.push({d:d*0.5,k:'lamp',L}); }   /* lamparina perto tem prioridade */
  if(typeof svDnExtra==='function') try{ svDnExtra(list,px,pz); }catch(e){}   /* A4: alarme de carro piscando, gerador e luz do prédio */
  list.sort((a,b)=>a.d-b.d); SVDN.lamps=list.slice(0,SVDN.pool.length); }
// a luz do jogo (81) já põe sol e luz ambiente fixos; aqui eles passam a seguir a hora
{ const ul=updateLights; updateLights=function(dt){ const r=ul.apply(this,arguments); if(CUR!=='surv'){ if(SVDN.sky) SVDN.sky.visible=false; if(SVDN.shadow) svDnShadow(false); try{ if(skyG.children[0]) skyG.children[0].visible=true; }catch(e){} return r; }
    try{ svDnApply(); }catch(e){ console.warn('[Bunker] dia e noite',e); } return r; }; }
function svDnApply(){ svSkyBuild(); const h=SVDN.h, K=svDnAt(h);
  // sol de leste a oeste entre 6h e 19h; lua no resto
  const a=(h-6)/13*Math.PI; SVDN.sun.set(-Math.cos(a),Math.sin(a)*0.92,0.38).normalize(); const hm=((h-19+24)%24)/11*Math.PI; SVDN.moon.set(-Math.cos(hm),Math.sin(hm)*0.8,-0.35).normalize();
  const day=clamp(SVDN.sun.y*4+0.3,0,1); SVDN.night=clamp(1-day,0,1)*(SVDN.moon.y>-0.1?1:0.85);
  const U=SVDN.u; U.uTop.value.copy(K.top); U.uHor.value.copy(K.hor); U.uGround.value.copy(K.fog).multiplyScalar(0.6); U.uSun.value.copy(SVDN.sun); U.uSunCol.value.copy(K.lc); U.uMoon.value.copy(SVDN.moon); U.uDay.value=day; U.uNight.value=SVDN.night;
  SVDN.sky.visible=true; try{ if(skyG.children[0]&&skyG.children[0]!==SVDN.sky) skyG.children[0].visible=false; }catch(e){}
  if(typeof skyStars!=='undefined'&&skyStars){ skyStars.visible=SVDN.night>0.05; skyStars.material.opacity=0.85*SVDN.night; }
  if(hemi){ hemi.color.copy(K.hs); hemi.groundColor.copy(K.hg); hemi.intensity=K.hi; }
  const L=SVL.sun; if(L){ const dir=SVDN.sun.y>-0.04?SVDN.sun:SVDN.moon; L.color.copy(K.lc); L.intensity=K.li*clamp(dir.y*3+0.15,0,1);
    const tx=Math.round(P.pos.x/2)*2, tz=Math.round(P.pos.z/2)*2; L.target.position.set(tx,0,tz); L.position.set(tx+dir.x*140,Math.max(8,dir.y*140),tz+dir.z*140); L.target.updateMatrixWorld(); }
  scene.fog.color.copy(K.fog); scene.fog.density=K.fd*(typeof CFG!=='undefined'&&CFG.potato?0.9:1); scene.background.copy(K.hor);
  try{ SVM.time.value=G.t; SVM.glint.value=0.2+day*0.9; }catch(e){}
  svDnShadow(!(typeof CFG!=='undefined'&&CFG.potato));
  // postes
  const n=SVDN.night; try{ SVM.lampHead.emissive.setRGB(0.03,0.028,0.022); }catch(e){}   /* cabeça apagada; as que funcionam ganham lâmpada acesa (A3) */
  SVDN.lampT-=0.016; if(SVDN.lampT<=0){ SVDN.lampT=0.4; try{ svDnLamps(); }catch(e){} }
  if(SVDN.pool) SVDN.pool.forEach((l,i)=>{ const q=SVDN.lamps[i]; if(!q){ l.intensity=0; return; }
    if(q.k==='x'){ l.color.setHex(q.col); l.distance=q.dist; l.position.set(q.x,q.y,q.z); l.intensity=q.I(); return; }
    if(q.k==='lamp'){ const L=q.L; l.color.setHex(0xffa24a); l.distance=11; l.position.set(L.lx,L.ly,L.lz); l.intensity=L.I||0; return; }
    if(n<0.05){ l.intensity=0; return; } l.color.setHex(0xffc27a); l.distance=24; l.position.set(q.x,q.y,q.z); l.intensity=1.8*n*svLampLvl(q.st,G.t); }); }

/* ---------------- relógio ---------------- */
v9Css(`#svclock{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:12;font:13px "Special Elite",monospace;letter-spacing:.14em;color:#e8dcc0;background:rgba(0,0,0,.38);padding:4px 12px;border:1px solid rgba(255,255,255,.08);pointer-events:none}`);
function svClockHud(){ let el=SVDN.hud; const on=CUR==='surv'&&(G.state==='playing'||G.state==='paused'); if(!el){ if(!on) return; el=SVDN.hud=v9El('div',''); el.id='svclock'; document.body.appendChild(el); }
  el.style.display=on?'':'none'; if(!on) return; const h=Math.floor(SVDN.h), m=Math.floor((SVDN.h-h)*60/10)*10; const t=`DIA ${SVDN.day} · ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')} ${svIsNight()?'☾':'☀'}`; if(el.textContent!==t) el.textContent=t; }
v9On('always',()=>{ try{ svClockHud(); }catch(e){} });

/* ---------------- o tempo passa ---------------- */
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing') return; dt=Math.min(dt||0.016,0.1); const h0=SVDN.h; SVDN.h+=dt*SVDN.rate; if(SVDN.h>=24){ SVDN.h-=24; SVDN.day++; }
  const was=h0>=19&&h0<19.05||false; if(h0<19&&SVDN.h>=19) banner('Anoitece','Os mortos ficam mais agitados · a lanterna ligada chama atenção','red');
  if(h0<6&&SVDN.h>=6) banner('Amanhece','Dia '+SVDN.day,'gold');
  // à noite: mais zumbis acordados por perto
  try{ SVP.MAX=svIsNight()?44:34; }catch(e){} });
// zumbis da noite andam mais rápido
{ const sf=svSpawnFrom; svSpawnFrom=function(p){ const z=sf.apply(this,arguments); if(z&&svIsNight()) z.speed*=1.15; if(z&&SVDN.shadow) try{ z.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }catch(e){} return z; }; }
// sombras: paredes, telhados, árvores, carros e móveis fazem sombra; o chão recebe
{ const bc=svBuildChunk; svBuildChunk=function(){ const g=bc.apply(this,arguments); try{ g.traverse(o=>{ if(!o.isMesh) return; const m=o.material; const tr=m&&(m.transparent||m===SVM.lampHead);
      o.receiveShadow=true; o.castShadow=!tr&&!(o.geometry&&o.geometry.isPlaneGeometry); }); }catch(e){} return g; }; }
// começo da campanha: 7h do dia 1
{ const b0=svBegin; svBegin=function(){ SVDN.h=7; SVDN.day=1; return b0.apply(this,arguments); }; }
// tela de morte: quantos dias
{ const go=gameOver; gameOver=function(){ const surv=CUR==='surv'; const d=SVDN.day, h=Math.floor(SVDN.h); const r=go.apply(this,arguments);
    if(surv){ const t0=Date.now(), iv=setInterval(()=>{ const el=$('#overtitle'); if(el&&/Sobreviveu \d+ min/.test(el.innerHTML)){ el.innerHTML=el.innerHTML.replace(/Sobreviveu \d+ min/,`Sobreviveu até o dia ${d}, ${String(h).padStart(2,'0')}h`); clearInterval(iv); } if(Date.now()-t0>11000) clearInterval(iv); },150); }
    return r; }; }
// a terceira pessoa também faz sombra
v9On('always',()=>{ if(SVDN.shadow&&typeof TPS!=='undefined'&&TPS.rp&&!TPS.rp._sh){ TPS.rp._sh=1; TPS.rp.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); } });
CMDS.sv_hora={cheat:1,d:'sv_hora <0-24> · muda a hora na Sobrevivência (sem valor: mostra)',f:a=>{ if(a[0]!=null){ SVDN.h=clamp(+a[0]||0,0,23.99); } cprint(`dia ${SVDN.day} · ${SVDN.h.toFixed(2)} h · noite ${SVDN.night.toFixed(2)}`); }};
