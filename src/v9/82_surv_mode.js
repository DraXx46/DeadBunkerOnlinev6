/* ================= v9 · SOBREVIVÊNCIA · ETAPA 2: O MODO =================
   · entra pelo menu (cartão "Sobrevivência") ou pelo console; sempre uma campanha nova (o salvamento vem na etapa 6)
   · só o Sargento Moreira, só com a Investida (ultimate desligada); sem drops de poder, sem auto-reviver: morreu, acabou
   · zumbis espalhados pela cidade inteira, mas só os perto do jogador existem de verdade (SVP.MAX); os outros "dormem"
     como um ponto no mapa. Ficam vagando à toa até VER o jogador (linha de visão; agachado vê menos) ou OUVIR barulho
     (tiro, Investida, correr); aí caçam com a IA normal. Perdem o interesse depois de um tempo sem ver ninguém.
   · Mapa (tecla M): a cidade só aparece onde o jogador já passou; marca onde ele está e os locais já vistos
   · nome do lugar onde o jogador está (quando entra num prédio com nome) */
const SVP={pop:[],tick:0,aw:0,ACT:56,DEACT:84,MAX:16,N:150,killed:0,t0:0,label:'',dead:false};
// ---------------- começar (chamado pelo svStart do 81) ----------------
function svBegin(){ SV.dead=false; SVP.killed=0; SVP.t0=G.t; G.zhp=zombieHp(3);
  try{ svCharOn(); }catch(e){} svPopInit(); svRevealInit(); svReveal(true);
  try{ if(!Wp.inv.length) giveWeapon('m1911',0); }catch(e){}
  banner('SOBREVIVÊNCIA',`Cidade nº ${SV.seed%100000} · M abre o mapa · morreu, a campanha acaba`,'gold'); }
// o startGame da sobrevivência: cidade nova se a anterior acabou, sem tela de carregamento (ela não conhece este mapa)
{ const sg1=startGame; startGame=function(){ if(CUR!=='surv') return sg1.apply(this,arguments);
    if(!SV.gen){ svSwapOut(); svGen(SV_MAP_SEED); svSwapIn(); } SV.dead=false;   // a cidade é sempre a mesma; o svStart sorteia o resto
    const r=(typeof MLD!=='undefined'&&MLD.sg?MLD.sg:sg1).apply(this,arguments); try{ svStart(); }catch(e){ console.warn('[Bunker] sobrevivência',e); } return r; }; }
// ---------------- só o Sargento (volta o personagem de antes ao sair) ----------------
function svCharOn(){ if(PROG.char!=='moreira'){ try{ localStorage.setItem('bdm_sv_prev',JSON.stringify({c:PROG.char,cv:PROG.cv})); }catch(e){} pickApply('moreira'); } }
function svCharOff(){ let p=null; try{ p=JSON.parse(localStorage.getItem('bdm_sv_prev')||'null'); localStorage.removeItem('bdm_sv_prev'); }catch(e){} if(p&&p.c&&CHARS[p.c]){ pickApply(p.c); if(p.cv!=null){ PROG.cv=p.cv; try{ saveProg(); applyHands(); }catch(e){} } } }
{ const sm=setMap; setMap=function(k){ const was=CUR==='surv'; const r=sm.apply(this,arguments); if(was&&k!=='surv') try{ svCharOff(); svMapClose(); const h=document.getElementById('svhint'); if(h) h.style.display='none'; }catch(e){} return r; }; }
setTimeout(()=>{ try{ if(CUR!=='surv'&&localStorage.getItem('bdm_sv_prev')) svCharOff(); }catch(e){} },1500);   // fechou o jogo no meio da campanha
{ const u0=abUlt; abUlt=function(){ if(CUR==='surv'){ try{ Snd.abil('deny'); }catch(e){} banner('Só a Investida','Na Sobrevivência o Sargento não tem a Fúria'); return; } return u0.apply(this,arguments); }; }
{ const d0=maybeDrop; maybeDrop=function(){ if(CUR==='surv') return; return d0.apply(this,arguments); }; }
{ const s0=saveRun; saveRun=function(){ if(CUR==='surv'){ PROG.run=null; try{ saveProg(); }catch(e){} return; } return s0.apply(this,arguments); }; }
{ const b0=v9BeforeDeath; v9BeforeDeath=function(){ if(CUR==='surv') return false; return b0.apply(this,arguments); }; }
// ---------------- morte permanente ----------------
{ const go0=gameOver; gameOver=function(){ const surv=CUR==='surv'&&(G.state==='playing'||G.state==='paused'); const r=go0.apply(this,arguments);
    if(surv){ SV.dead=true; svMapClose(); const mins=Math.max(1,Math.round((G.t-SVP.t0)/60));
      const t0=Date.now(), iv=setInterval(()=>{ if(G.state==='over'||Date.now()-t0>8000){ clearInterval(iv); try{ $('#overtitle').innerHTML=`Você morreu. <em>A campanha acabou.</em> Sobreviveu ${mins} min · ${SVP.killed} zumbis abatidos`; }catch(e){} } },120); }
    return r; }; }

/* ---------------- população de zumbis ---------------- */
function svPopInit(){ const W=SV.CW, H=SV.CH, R=svRng(((SV.run||SV.seed)*7+13)>>>0);   /* zumbis diferentes a cada campanha */ SVP.pop=[]; for(const z of zombies.slice()) removeZombie(z);
  const su=SV.spawn.u, sv=SV.spawn.v; let tries=0;
  const add=(u,v)=>SVP.pop.push({x:(u+SV.OX)*S+S/2,z:v*S+S/2,tx:null,tz:null});
  while(SVP.pop.length<SVP.N&&tries<SVP.N*30){ tries++; const u=Math.floor(R()*W), v=Math.floor(R()*H), k=v*W+u; if(SV.SK[k]) continue;
    const g=SV.GK[k]; if(Math.hypot(u-su,v-sv)<24) continue;   // ~48 m livres em volta de onde nasce
    const d=Math.max(Math.abs(u-W/2),Math.abs(v-H/2))/(W/2); let p=g===SVG.forest?0.08:0.25+0.75*(1-d); if(g===SVG.floor) p*=0.7;
    if(R()<p){ add(u,v); /* estilo DayZ: poucos, em grupinhos de 1 a 4 */ const k2=R()<0.45?0:R()<0.6?1:R()<0.7?2:3; for(let j=0;j<k2;j++){ const uu=u+Math.round((R()-0.5)*6), vv=v+Math.round((R()-0.5)*6); if(uu>=0&&vv>=0&&uu<W&&vv<H&&!SV.SK[vv*W+uu]) add(uu,vv); } } }
  // a base do exército é cheia
  const a=SV.bld.find(b=>b.type==='comando'); if(a) for(let i=0;i<20;i++){ const u=a.x0-30+Math.floor(R()*70), v=a.z0-40+Math.floor(R()*50); if(u>=0&&v>=0&&u<W&&v<H&&!SV.SK[v*W+u]) add(u,v); } }
function svAlive(){ let n=0; for(const z of zombies) if(!z.dead&&z.state!=='dying') n++; return n; }
function svSpawnFrom(p){ const z=makeZombie({x:p.x,z:p.z}); if(!z) return null; z.state='inside'; z.t=0; z.g.position.y=0; z.svIdle=true; z.svLost=0; z.svAwT=Math.random()*0.3;
  if(p.tx!=null){ z.svW={x:p.tx,z:p.tz}; z.svWT=12; z.svPause=false; } return z; }
function svPopTick(){ if(CUR!=='surv'||G.state!=='playing') return; const px=P.pos.x, pz=P.pos.z;
  // zumbis que ouviram algo andam até lá mesmo dormindo (em linha reta, só a posição)
  for(const p of SVP.pop){ if(p.tx==null) continue; const dx=p.tx-p.x, dz=p.tz-p.z, d=Math.hypot(dx,dz); if(d<1){ p.tx=p.tz=null; continue; } const st=Math.min(d,0.55); p.x+=dx/d*st; p.z+=dz/d*st; }
  // longe demais: volta a dormir
  for(const z of zombies.slice()){ if(z.dead||z.state==='dying') continue; const d=Math.hypot(z.pos.x-px,z.pos.z-pz);
    if(d>SVP.DEACT&&(z.svIdle||d>SVP.DEACT*1.5)){ SVP.pop.push(svPopOf(z)); removeZombie(z); } }
  // perto: acorda (os mais próximos primeiro), até o limite
  let n=svAlive(); if(n>=SVP.MAX) return; const near=[];
  for(let i=0;i<SVP.pop.length;i++){ const p=SVP.pop[i]; const d=Math.hypot(p.x-px,p.z-pz); if(d<SVP.ACT) near.push([i,d]); }
  near.sort((a,b)=>a[1]-b[1]); const take=new Set();
  for(const [i] of near){ if(n>=SVP.MAX) break; if(svSpawnFrom(SVP.pop[i])){ take.add(i); n++; } }
  if(take.size) SVP.pop=SVP.pop.filter((_,i)=>!take.has(i)); }
function svPopOf(z){ return {x:z.pos.x,z:z.pos.z,tx:null,tz:null}; }   /* o zumbi que volta a dormir (o A4 guarda a horda dele) */
// ---------------- ver e ouvir ----------------
function svAlert(z){ if(!z||z.dead) return; if(z.svIdle){ z.svIdle=false; z.svLost=0; try{ zvoice(z,z.runner?'sprint':'groan',0.7); }catch(e){} } }
function svNoise(x,z,r){ if(CUR!=='surv') return;
  for(const q of zombies){ if(q.dead) continue; if(Math.hypot(q.pos.x-x,q.pos.z-z)<r) svAlert(q); }
  for(const p of SVP.pop){ if(Math.hypot(p.x-x,p.z-z)<r*1.2){ p.tx=x+rand(-4,4); p.tz=z+rand(-4,4); } } }
function svSenses(dt){ if(CUR!=='surv'||G.state!=='playing'||P.down) return; const px=P.pos.x, pz=P.pos.z, crouch=P.crouch>0.5;
  const see=(crouch?9:19)*(typeof svSeeK==='function'?svSeeK():1), feel=crouch?1.6:3.2;   // svSeeK: a noite (91) muda o quanto os zumbis enxergam
  for(const z of zombies){ if(z.dead||z.state!=='inside') continue; z.svAwT=(z.svAwT||0)-dt; if(z.svAwT>0) continue; z.svAwT=0.3;
    const d=Math.hypot(z.pos.x-px,z.pos.z-pz);
    if(z.svIdle){ if(d<feel||(P.sprinting&&d<13)||(d<see&&losClear(z.pos,P.pos))) svAlert(z); }
    else { const vis=d<see*1.6&&losClear(z.pos,P.pos); z.svLost=vis?0:(z.svLost||0)+0.3; if(z.svLost>22&&d>30){ z.svIdle=true; z.svW=null; } } } }
v9On('fire',(s,d)=>{ if(CUR!=='surv') return; const big=s&&(s.id==='ptrs'||s.id==='db'||s.id==='trench'||s.id==='mg42'); svNoise(P.pos.x,P.pos.z,typeof svShotNoise==='function'?svShotNoise(s,d):(big?75:55)); });   /* A4: besta e silenciador fazem pouco barulho */
{ const a0=abUse; abUse=function(){ const r=a0.apply(this,arguments); if(CUR==='surv') svNoise(P.pos.x,P.pos.z,18); return r; }; }
{ const dz0=damageZombie; damageZombie=function(z){ if(CUR==='surv'&&z) svAlert(z); const r=dz0.apply(this,arguments); if(CUR==='surv'&&z&&z.dead&&!z._svK){ z._svK=1; SVP.killed++; } return r; }; }
// vagando: anda devagar para um ponto perto, para, olha, anda de novo (a caça usa a IA normal do jogo)
{ const uz0=updateZombie; updateZombie=function(z,dt){ if(CUR!=='surv'||!z.svIdle||z.state!=='inside'||z.dead) return uz0.apply(this,arguments);
    z.t+=dt; z.moving=false; z.attackT=0;
    if(z.flashT>0){ z.flashT-=dt; if(z.flashT<=0) z.mats.forEach(m=>m.emissive.setHex(0)); }
    z.groanT=(z.groanT||rand(3,8))-dt; if(z.groanT<=0){ z.groanT=rand(5,11); try{ zvoice(z,'groan',0.3); }catch(e){} }
    z.svWT=(z.svWT||0)-dt;
    if(!z.svW||z.svWT<=0){ z.svWT=rand(3,9); z.svPause=Math.random()<0.45; const a=Math.random()*6.283, r=rand(3,10); z.svW={x:z.pos.x+Math.cos(a)*r,z:z.pos.z+Math.sin(a)*r}; }
    if(!z.svPause){ const sx=z.pos.x, sz=z.pos.z; const dd=moveToward(z,z.svW.x,z.svW.z,dt,z.speed*0.3); if(dd<0.6||Math.hypot(z.pos.x-sx,z.pos.z-sz)<0.0005) z.svPause=true; }
    collide(z.pos,z.kind==='brute'?0.4:0.32,solidIn,true); zKnock(z,dt); zAnimLod(z,dt); }; }
v9On('frame',dt=>{ if(CUR!=='surv') return; SVP.tick-=dt||0.016; if(SVP.tick<=0){ SVP.tick=0.35; try{ svPopTick(); }catch(e){ console.warn('[Bunker] sobrevivência: população',e); } }
  try{ svSenses(dt||0.016); }catch(e){} try{ svReveal(false); svLocFrame(); }catch(e){} });

/* ---------------- Mapa com névoa (M) ---------------- */
const SVMAP={rev:null,base:null,fog:null,open:false,el:null,last:-1,PX:2,zoom:3};
function svRevealInit(){ const W=SV.CW, H=SV.CH, P2=SVMAP.PX; SVMAP.rev=new Uint8Array(W*H); SVMAP.last=-1;
  const b=document.createElement('canvas'); b.width=W*P2; b.height=H*P2; svDrawMapBase(b.getContext('2d'),P2); SVMAP.base=b;
  const f=document.createElement('canvas'); f.width=W*P2; f.height=H*P2; const c=f.getContext('2d'); c.fillStyle='#1b1712'; c.fillRect(0,0,f.width,f.height);
  // papel velho no lugar da névoa
  for(let i=0;i<9000;i++){ c.globalAlpha=Math.random()*0.12; c.fillStyle=Math.random()<0.5?'#3a3226':'#000'; c.fillRect(Math.random()*f.width,Math.random()*f.height,2+Math.random()*4,2+Math.random()*4); } c.globalAlpha=1;
  SVMAP.fog=f; }
function svDrawMapBase(c,px){ const W=SV.CW, H=SV.CH;
  const col=(g,s,b)=>s===SVS.wall||s===SVS.win?(b>=0&&SV.bld[b]&&SVT[SV.bld[b].type].n?'#8e3a26':'#3a332b'):s===SVS.fence?'#7a6a4a':s===SVS.tree?'#2c4022':s===SVS.car?'#8a8a80':s===SVS.pump?'#8e3a26':
    g===SVG.water?'#26404c':g===SVG.road?'#4c4d50':g===SVG.side?'#7e7a72':g===SVG.grass?'#55623c':g===SVG.park?'#5c7444':g===SVG.conc?'#6a6a66':g===SVG.dirt?'#6a5a40':g===SVG.forest?'#34442a':'#a8916c';
  const img=c.createImageData(W*px,H*px), D=img.data; const cache={};
  const rgb=h=>cache[h]||(cache[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=v*W+u, cc=rgb(col(SV.GK[k],SV.SK[k],SV.BI[k]));
    for(let a=0;a<px;a++) for(let b=0;b<px;b++){ const o=((v*px+a)*W*px+u*px+b)*4; D[o]=cc[0]; D[o+1]=cc[1]; D[o+2]=cc[2]; D[o+3]=255; } }
  c.putImageData(img,0,0); }
function svReveal(force){ if(!SVMAP.rev||CUR!=='surv') return; const u=Math.floor(P.pos.x/S)-SV.OX, v=Math.floor(P.pos.z/S); const key=u*1000+v; if(!force&&key===SVMAP.last) return; SVMAP.last=key;
  const W=SV.CW, H=SV.CH, r=20, c=SVMAP.fog.getContext('2d'), P2=SVMAP.PX;
  c.save(); c.globalCompositeOperation='destination-out';
  const g=c.createRadialGradient((u+0.5)*P2,(v+0.5)*P2,r*P2*0.55,(u+0.5)*P2,(v+0.5)*P2,r*P2); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g; c.beginPath(); c.arc((u+0.5)*P2,(v+0.5)*P2,r*P2,0,7); c.fill();
  // dentro de um prédio: revela o prédio todo
  const bi=(u>=0&&v>=0&&u<W&&v<H)?SV.BI[v*W+u]:-1; const b=bi>=0?SV.bld[bi]:null; if(b){ c.fillStyle='#000'; c.fillRect((b.x0-1)*P2,(b.z0-1)*P2,(b.x1-b.x0+3)*P2,(b.z1-b.z0+3)*P2); }
  c.restore();
  for(let dv=-r;dv<=r;dv++) for(let du=-r;du<=r;du++){ if(du*du+dv*dv>r*r) continue; const uu=u+du, vv=v+dv; if(uu>=0&&vv>=0&&uu<W&&vv<H) SVMAP.rev[vv*W+uu]=1; }
  if(b) for(let vv=b.z0;vv<=b.z1;vv++) for(let uu=b.x0;uu<=b.x1;uu++) SVMAP.rev[vv*W+uu]=1;
  if(SVMAP.open) svMapDraw(); }
v9Css(`#svmapw{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,5,4,.72);font-family:"Special Elite",monospace;color:#e8dcc0}
#svmapw .pp{position:relative;padding:14px 14px 10px;background:#2a231a;border:2px solid #6a5a3e;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#svmapw canvas{display:block;width:min(86vmin,900px);height:min(86vmin,900px);image-rendering:pixelated}
#svmapw .ft{display:flex;flex-wrap:wrap;max-width:min(86vmin,900px);justify-content:space-between;gap:4px 18px;margin-top:8px;font-size:13px;color:#c8bba6}
#svloc{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:12;font:700 22px "Stardos Stencil",Impact;letter-spacing:.14em;color:#efe6d2;text-shadow:0 2px 8px #000;opacity:0;transition:opacity .6s;pointer-events:none}
#svloc.on{opacity:1}#svhint{position:fixed;right:18px;top:12px;z-index:12;font:12px "Special Elite",monospace;color:#c8bba6;background:rgba(0,0,0,.45);padding:4px 8px;border:1px solid #3a3022;pointer-events:none}@media (max-width:1180px){#svhint{top:46px}}`);
function svMapDraw(){ const el=SVMAP.el; if(!el) return; const cv=el.querySelector('canvas'), c=cv.getContext('2d'), P2=SVMAP.PX, OUT=900;
  if(cv.width!==OUT){ cv.width=OUT; cv.height=OUT; }
  // janela da cidade centrada no jogador (zoom 1 = cidade inteira)
  const full=SV.CW*P2, z=SVMAP.zoom, vw=full/z; const pu=(P.pos.x/S-SV.OX)*P2, pv=(P.pos.z/S)*P2;
  const sx=clamp(pu-vw/2,0,full-vw), sy=clamp(pv-vw/2,0,full-vw), k=OUT/vw;
  c.imageSmoothingEnabled=false; c.fillStyle='#1b1712'; c.fillRect(0,0,OUT,OUT);
  c.drawImage(SVMAP.base,sx,sy,vw,vw,0,0,OUT,OUT); c.imageSmoothingEnabled=true; c.drawImage(SVMAP.fog,sx,sy,vw,vw,0,0,OUT,OUT);
  c.font='bold 17px "Stardos Stencil", Impact, sans-serif'; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='#000'; c.fillStyle='#f2e6c8';
  for(const b of SV.bld){ const T=SVT[b.type]; if(!T.n) continue; const cu=Math.floor((b.x0+b.x1)/2), cv2=Math.floor((b.z0+b.z1)/2); if(!SVMAP.rev[cv2*SV.CW+cu]) continue;
    const x=((cu+0.5)*P2-sx)*k, y=((cv2+0.5)*P2-sy)*k-6; if(x<-60||y<-20||x>OUT+60||y>OUT+20) continue; c.strokeText(T.n,x,y); c.fillText(T.n,x,y); }
  const x=(pu-sx)*k, y=(pv-sy)*k, a=-P.yaw+Math.PI;   // seta do jogador (aponta para onde olha)
  c.save(); c.translate(x,y); c.rotate(a); c.fillStyle='#ffd24a'; c.strokeStyle='#000'; c.lineWidth=2; c.beginPath(); c.moveTo(0,-13); c.lineTo(8,9); c.lineTo(0,5); c.lineTo(-8,9); c.closePath(); c.fill(); c.stroke(); c.restore();
  // escala: 100 m
  const m100=100/S*P2*k; c.fillStyle='#f2e6c8'; c.fillRect(18,OUT-26,m100,4); c.font='13px "Special Elite", monospace'; c.textAlign='left'; c.fillText('100 m',18,OUT-32);
  const pct=Math.round(SVMAP.rev.reduce((s2,q)=>s2+q,0)/SVMAP.rev.length*100); el.querySelector('.pc').textContent=pct+'% da cidade conhecida'; }
function svMapOpen(){ if(SVMAP.open||CUR!=='surv'||!SVMAP.base) return; SVMAP.open=true;
  const el=v9El('div','',`<div class="pp"><canvas></canvas><div class="ft"><span>MAPA · cidade nº ${SV.seed%100000}</span><span class="pc"></span><span>roda do mouse: zoom · M ou Esc fecha</span></div></div>`); el.id='svmapw';
  document.body.appendChild(el); SVMAP.el=el; svMapDraw(); el.onclick=()=>svMapClose();
  el.addEventListener('wheel',e=>{ e.preventDefault(); SVMAP.zoom=clamp(SVMAP.zoom*(e.deltaY>0?0.8:1.25),1,6); svMapDraw(); },{passive:false}); try{ Snd.ui('tab'); }catch(e){} }
function svMapClose(){ if(!SVMAP.open) return; SVMAP.open=false; if(SVMAP.el) SVMAP.el.remove(); SVMAP.el=null; }
addEventListener('keydown',e=>{ if(e.code==='KeyM'&&!e.repeat&&CUR==='surv'&&(G.state==='playing'||G.state==='paused')&&!(typeof CON!=='undefined'&&CON.open)&&!(typeof CHAT!=='undefined'&&CHAT.open)){ e.preventDefault(); SVMAP.open?svMapClose():svMapOpen(); }
  else if(e.code==='Escape'&&SVMAP.open){ e.stopImmediatePropagation(); svMapClose(); } },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyT'); KB_ACT.splice(i+1,0,['KeyM','Mapa (Sobrevivência)']); kbRender(); }catch(e){}
// nome do lugar ao entrar num prédio com nome + dica do mapa
function svLocFrame(){ let el=document.getElementById('svloc'); if(!el){ el=v9El('div',''); el.id='svloc'; document.body.appendChild(el); const h=v9El('div','','M · mapa'); h.id='svhint'; document.body.appendChild(h); }
  const u=Math.floor(P.pos.x/S)-SV.OX, v=Math.floor(P.pos.z/S); const bi=(u>=0&&v>=0&&u<SV.CW&&v<SV.CH)?SV.BI[v*SV.CW+u]:-1; const b=bi>=0?SV.bld[bi]:null;
  const name=b&&SVT[b.type].n?SVT[b.type].n:''; if(name!==SVP.label){ SVP.label=name; if(name){ el.textContent=name; el.classList.add('on'); clearTimeout(SVP.lt); SVP.lt=setTimeout(()=>el.classList.remove('on'),2600); } } }
v9On('frame',()=>{ const on=CUR==='surv'&&G.state==='playing'; const h=document.getElementById('svhint'); if(h) h.style.display=on?'':'none'; if(!on){ const l=document.getElementById('svloc'); if(l) l.classList.remove('on'); } });

/* ---------------- cartão no menu ---------------- */
function svMenuCard(){ const ref=document.querySelector('.mapc[data-map="bunker"]'); if(!ref||document.querySelector('.mapc[data-map="surv"]')) return;
  const b=document.createElement('button'); b.type='button'; b.className='mapc svcard'; b.dataset.map='surv';
  b.innerHTML='<span class="mt">Sobrevivência · cidade aberta</span><span class="md">Uma cidade inteira cheia de zumbis, só com o Sargento. Explore, ache a delegacia, o hospital e a base do exército. Morreu, a campanha acaba. Só no solo (por enquanto).</span>';
  b.addEventListener('click',e=>{ e.stopPropagation(); if((typeof inParty==='function'&&inParty())||($('#mp-online')&&$('#mp-online').checked)){ toast('A Sobrevivência por enquanto é só no solo. Desmarque "Sala online".',{bad:true}); return; } svEnter(true); });
  ref.parentElement.appendChild(b); }
v9Css(`.mapc.svcard{border-color:#8a6a2a!important;background:linear-gradient(160deg,rgba(90,70,30,.55),rgba(20,14,8,.85))!important}.mapc.svcard .mt{color:#ffd24a}`);
setTimeout(()=>{ try{ svMenuCard(); }catch(e){ console.warn('[Bunker] sobrevivência: menu',e); } },800);
CMDS.sv_zumbis={d:'sv_zumbis · quantos zumbis existem (acordados / dormindo) na sobrevivência',f:()=>cprint(`acordados ${svAlive()} (vagando ${zombies.filter(z=>z.svIdle&&!z.dead).length}) · dormindo ${SVP.pop.length} · abatidos ${SVP.killed}`)};
CMDS.sv_revelar={cheat:1,d:'sv_revelar · revela o mapa inteiro',f:()=>{ if(!SVMAP.fog) return; SVMAP.fog.getContext('2d').clearRect(0,0,SVMAP.fog.width,SVMAP.fog.height); SVMAP.rev.fill(1); if(SVMAP.open) svMapDraw(); cprint('mapa revelado'); }};
