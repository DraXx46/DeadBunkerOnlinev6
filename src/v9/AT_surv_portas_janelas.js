/* ================= v9 · SOBREVIVÊNCIA: PORTAS DE VERDADE E JANELAS QUEBRADAS (AT) =================
   · portas novas: batente e guarnição dos dois lados, vão de 1,15 m com o resto da parede preenchido, folha de 6 almofadas
     (textura pintada em canvas: veio da madeira, chanfros, sujeira embaixo, arranhões), maçaneta de alavanca com espelho dos
     dois lados, 3 dobradiças e soleira. Cor por casa (branca, madeira, verde, vermelha, azul). Porta de chapa (rebites, ferrugem)
     e porta reforçada (tábuas com cintas de ferro) para as construídas
   · abre e fecha com animação (mola, rangido ao abrir e trinco ao fechar); aberta, só o vão passa (o resto da parede bloqueia)
   · porta trancada só se revela quando você tenta abrir: a maçaneta trava, a porta chacoalha e aí aparecem as opções (gazua etc.)
   · janelas: o vidro inteiro agora se vê (reflexo e sujeira); trincado depois do 1º tiro (teia de rachaduras); quebrado fica com
     cacos pontudos presos na moldura e cacos brilhando no chão dos dois lados (antes o vidro só sumia)
   Console: sv_porta (vai até a porta mais perto e conta o estado) */
const SVDR={mats:new Map(),tex:{},anim:new Set(),t:0};
const SVDR_COL=[0xe8e4da,0x8a5a34,0x3e5c48,0x7a3328,0x34465e,0xb08a58,0xd8d2bc];
/* ---------------- texturas da porta ---------------- */
function svDrTex(kind){ if(SVDR.tex[kind]) return SVDR.tex[kind]; const W=256, H=512, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d'), R=svRng(kind==='wood'?0xD00A:kind==='metal'?0xD00B:0xD00C);
  const grain=(x,y,w,h,base,dark,vert)=>{ c.fillStyle=base; c.fillRect(x,y,w,h); c.save(); c.beginPath(); c.rect(x,y,w,h); c.clip();
    for(let i=0;i<(vert?w:h)/2.2;i++){ const p=(vert?x:y)+i*2.2+R()*1.5; c.strokeStyle=`rgba(${dark},${0.05+R()*0.12})`; c.lineWidth=0.6+R()*1.4; c.beginPath();
      for(let t=0;t<=1.0001;t+=0.1){ const q=(vert?y:x)+t*(vert?h:w), wob=Math.sin(t*6+i*0.7)*2+Math.sin(t*17+i)*0.8; vert?(t?c.lineTo(p+wob,q):c.moveTo(p+wob,q)):(t?c.lineTo(q,p+wob):c.moveTo(q,p+wob)); } c.stroke(); }
    for(let i=0;i<3;i++){ const kx=x+R()*w, ky=y+R()*h; c.fillStyle=`rgba(${dark},0.18)`; c.beginPath(); c.ellipse(kx,ky,2+R()*3,5+R()*6,vert?0:1.57,0,6.283); c.fill(); } c.restore(); };
  if(kind==='wood'){ grain(0,0,W,H,'#dcd6cc','60,44,30',true);
    /* 6 almofadas com chanfro: luz em cima/esquerda, sombra embaixo/direita */
    const pan=(x,y,w,h)=>{ const b=9; c.fillStyle='rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(x,y); c.lineTo(x+w,y); c.lineTo(x+w-b,y+b); c.lineTo(x+b,y+b); c.lineTo(x+b,y+h-b); c.lineTo(x,y+h); c.fill();
      c.fillStyle='rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(x+w,y); c.lineTo(x+w,y+h); c.lineTo(x,y+h); c.lineTo(x+b,y+h-b); c.lineTo(x+w-b,y+h-b); c.lineTo(x+w-b,y+b); c.fill();
      c.strokeStyle='rgba(30,22,14,.35)'; c.lineWidth=1.2; c.strokeRect(x+0.5,y+0.5,w-1,h-1); c.strokeRect(x+b,y+b,w-2*b,h-2*b); };
    const m=28, g=22, cw=(W-2*m-g)/2; pan(m,m,cw,108); pan(m+cw+g,m,cw,108); pan(m,m+108+g,cw,150); pan(m+cw+g,m+108+g,cw,150); pan(m,H-m-142,cw,142); pan(m+cw+g,H-m-142,cw,142);
    c.fillStyle='rgba(20,14,8,.0)';
    /* desgaste: sujeira embaixo, marcas de mão perto da maçaneta, arranhões e lascas */
    const gr=c.createLinearGradient(0,H-90,0,H); gr.addColorStop(0,'rgba(40,30,20,0)'); gr.addColorStop(1,'rgba(40,30,20,.45)'); c.fillStyle=gr; c.fillRect(0,H-90,W,90);
    for(let i=0;i<40;i++){ c.fillStyle=`rgba(30,24,18,${0.05+R()*0.1})`; c.beginPath(); c.arc(W-40+R()*30,H*0.5+R()*60-30,2+R()*5,0,6.283); c.fill(); }
    c.strokeStyle='rgba(250,245,235,.35)'; for(let i=0;i<14;i++){ const x=R()*W, y=R()*H; c.lineWidth=0.5+R(); c.beginPath(); c.moveTo(x,y); c.lineTo(x+(R()-0.5)*40,y+(R()-0.5)*14); c.stroke(); }
    for(let i=0;i<5;i++){ c.fillStyle='rgba(120,90,60,.5)'; c.beginPath(); c.arc(R()*W,R()*H,1+R()*3,0,6.283); c.fill(); } }
  else if(kind==='metal'){ c.fillStyle='#b8bcc0'; c.fillRect(0,0,W,H); const id=c.getImageData(0,0,W,H), d=id.data; for(let i=0;i<W*H;i++){ const v=(R()-0.5)*26; d[i*4]+=v; d[i*4+1]+=v; d[i*4+2]+=v; } c.putImageData(id,0,0);
    for(let y=0;y<H;y+=64){ c.fillStyle='rgba(0,0,0,.16)'; c.fillRect(0,y,W,3); c.fillStyle='rgba(255,255,255,.18)'; c.fillRect(0,y+3,W,2); }
    for(const x of [10,W-10]) for(let y=14;y<H;y+=32){ c.fillStyle='rgba(40,40,40,.6)'; c.beginPath(); c.arc(x,y,3.2,0,6.283); c.fill(); c.fillStyle='rgba(255,255,255,.5)'; c.beginPath(); c.arc(x-1,y-1,1.2,0,6.283); c.fill(); }
    for(let i=0;i<26;i++){ const x=R()*W, y=R()*H, r=4+R()*22; const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(120,58,20,.55)'); g.addColorStop(1,'rgba(120,58,20,0)'); c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2); }
    const gr=c.createLinearGradient(0,H-120,0,H); gr.addColorStop(0,'rgba(110,52,18,0)'); gr.addColorStop(1,'rgba(110,52,18,.55)'); c.fillStyle=gr; c.fillRect(0,H-120,W,120); }
  else { for(let i=0;i<5;i++) grain(i*W/5,0,W/5,H,['#d0c4b0','#c8bca6','#d6cab8','#c4b8a2','#ccc0aa'][i],'60,44,30',true);
    for(let i=1;i<5;i++){ c.fillStyle='rgba(20,14,8,.55)'; c.fillRect(i*W/5-1.5,0,3,H); }
    for(const y of [60,H/2,H-60]){ c.fillStyle='#4a4a4c'; c.fillRect(0,y-14,W,28); c.fillStyle='rgba(255,255,255,.18)'; c.fillRect(0,y-14,W,3); for(let x=14;x<W;x+=38){ c.fillStyle='#2a2a2a'; c.beginPath(); c.arc(x,y,4,0,6.283); c.fill(); } }
    c.strokeStyle='rgba(30,20,10,.7)'; c.lineWidth=12; c.beginPath(); c.moveTo(14,80); c.lineTo(W-14,H/2-20); c.moveTo(14,H/2+20); c.lineTo(W-14,H-80); c.stroke(); }
  const t=new THREE.CanvasTexture(cv); try{ t.anisotropy=Math.min(8,maxAniso); }catch(e){} return SVDR.tex[kind]=t; }
function svDrMat(kind,col){ const key=kind+'|'+col; if(SVDR.mats.has(key)) return SVDR.mats.get(key);
  const m=kind==='edge'?svLam({color:col}):new THREE.MeshPhongMaterial({map:svDrTex(kind),color:col,specular:kind==='metal'?0x444444:0x181410,shininess:kind==='metal'?30:12}); SVDR.mats.set(key,m); return m; }
function svDrOwn(m){ const c=m.clone(); c.userData.svOwn=1; return c; }

/* ---------------- modelo ---------------- */
const SVDR_OW=1.15;
function svDrMesh(p){ const M=svMats(), root=new THREE.Group(), g=new THREE.Group(); root.add(g); const ax=p.ax===1; g.rotation.y=ax?0:Math.PI/2;
  const T=p.tier|0, city=!!p.city, b=city&&p.b!=null?SV.bld[p.b]:null, L=S, H=WH, OW=SVDR_OW, FW=(L-OW)/2, TH=city?SV.WT:T===2?0.32:0.22;
  const box=(w,h,d,m,x,y,z,par)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; (par||g).add(o); return o; };
  /* parede que completa o vão (cor da casa) e a verga */
  let wm; if(city&&b){ const tk=SVTX[b.type]||'p'; wm=svDrOwn(M.wallT[tk]); wm.color=new THREE.Color(tk==='b'?svLight(b.col,0.55):b.col); const w0=M.wallT[tk]; if(w0.onBeforeCompile){ wm.onBeforeCompile=w0.onBeforeCompile; wm.customProgramCacheKey=w0.customProgramCacheKey; } }
  else { const w0=T===0?M.woodT:T===1?M.wallT.c:M.wallT.b; wm=svDrOwn(w0); wm.color=new THREE.Color(T===0?0xb08a62:T===1?0x9aa0a4:0xd8b8a0); if(w0.onBeforeCompile){ wm.onBeforeCompile=w0.onBeforeCompile; wm.customProgramCacheKey=w0.customProgramCacheKey; } }
  for(const s of [-1,1]) box(FW,H,TH,wm,s*(L/2-FW/2),H/2,0); box(OW,H-2.26,TH,wm,0,2.26+(H-2.26)/2,0);
  /* batente e guarnição dos dois lados */
  const tc=city?0xe6e0d2:T===0?0x8a6a48:0x5a5e62, tm=svDrMat('edge',tc);
  box(0.05,2.24,TH+0.01,tm,-OW/2+0.025,1.12,0); box(0.05,2.24,TH+0.01,tm,OW/2-0.025,1.12,0); box(OW,0.05,TH+0.01,tm,0,2.235,0);
  for(const sd of [-1,1]){ const z=sd*(TH/2+0.012); box(0.08,2.3,0.024,tm,-OW/2-0.02,1.15,z); box(0.08,2.3,0.024,tm,OW/2+0.02,1.15,z); box(OW+0.2,0.08,0.024,tm,0,2.3,z); }
  box(OW,0.025,TH+0.04,svDrMat('edge',0x5a5048),0,0.012,0);
  /* folha: dobradiça na esquerda do vão; rotation.y negativa abre */
  const kind=T===1?'metal':T===2?'strap':'wood', col=city?SVDR_COL[(p.b*7+3)%SVDR_COL.length]:kind==='wood'?0xb08a58:kind==='metal'?0x8a9096:0xa89070;
  const lw=OW-0.06, lh=2.19, lt=kind==='wood'?0.045:0.06, face=svDrOwn(svDrMat(kind,col)), edge=svDrOwn(svDrMat('edge',new THREE.Color(col).multiplyScalar(0.8).getHex()));
  const leaf=new THREE.Group(); leaf.position.set(-OW/2+0.035,0.012,0); g.add(leaf);
  const lf=new THREE.Mesh(new THREE.BoxGeometry(lw,lh,lt),[edge,edge,edge,edge,face,face]); lf.position.set(lw/2,lh/2,0); lf.castShadow=lf.receiveShadow=true; leaf.add(lf);
  /* maçaneta de alavanca + espelho, dos dois lados; 3 dobradiças */
  const brass=svDrMat('edge',city?0xb89a58:0x6a6a6a); brass.specular=new THREE.Color(0x887755); brass.shininess=60;
  const hd=new THREE.Group(); hd.position.set(lw-0.075,1.0,0); leaf.add(hd); const hs=[];
  for(const sd of [-1,1]){ const z=sd*(lt/2+0.006); const pl=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.17,0.008),brass); pl.position.set(0,0.02,z); hd.add(pl);
    const kb=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.05,10),brass); kb.rotation.x=Math.PI/2; kb.position.set(0,0,z+sd*0.025); hd.add(kb);
    const lv=new THREE.Group(); lv.position.set(0,0,z+sd*0.048); hd.add(lv); const ar=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.018,0.018),brass); ar.position.set(-0.055,0,0); lv.add(ar); hs.push(lv);
    const ks=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.012,8),svDrMat('edge',0x111111)); ks.rotation.x=Math.PI/2; ks.position.set(0,-0.07,z+sd*0.004); hd.add(ks); }
  for(const y of [0.25,1.1,1.95]){ const hg=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.1,8),brass); hg.position.set(-0.004,y,0); leaf.add(hg); }
  root.position.set((p.gx+0.5)*S,0,(p.gz+0.5)*S); p.leaf=leaf; p.drH=hs; return root; }
{ const pm=svPieceMesh; svPieceMesh=function(p){ if(!p||p.t!=='door') return pm.apply(this,arguments); if(SVDR.skip){ p.leaf=null; const g=new THREE.Group(); g.position.set((p.gx+0.5)*S,0,(p.gz+0.5)*S); return g; } try{ return svDrMesh(p); }catch(e){ console.warn('[Bunker] porta nova',e); return pm.apply(this,arguments); } }; }

/* as portas da cidade nascem antes de saber de que casa são: desenha de verdade depois (e não duas vezes) */
{ const cd=svCityDoors; svCityDoors=function(){ SVDR.skip=1; let r; try{ r=cd.apply(this,arguments); } finally{ SVDR.skip=0; }
    for(const p of SVBM.pieces) if(p.city&&p.t==='door'&&!p.leaf){ try{ svPieceRedraw(p); svDoorPose(p,true); svPieceTint(p); }catch(e){ console.warn('[Bunker] porta da casa',e); } } return r; }; }

/* ---------------- abrir/fechar com animação ---------------- */
const SVDR_OPEN=-1.62;
{ const dp=svDoorPose; svDoorPose=function(p,now){ if(!p||p.t!=='door'||!p.leaf) return dp.apply(this,arguments); const tg=p.open?SVDR_OPEN:0;
    if(p.drAnim&&p.leafA!=null){ p.drAnim=0; p.leafT=tg; p.leafV=p.leafV||0; SVDR.anim.add(p); } else { p.leafA=p.leafT=tg; p.leafV=0; p.leaf.rotation.y=tg; SVDR.anim.delete(p); } }; }
{ const t0=svDoorToggle; svDoorToggle=function(p){ if(!p||p.t!=='door') return t0.apply(this,arguments); const was=p.open; p.drAnim=1; const r=t0.apply(this,arguments); p.drAnim=0;
    if(p.open!==was){ const x=(p.gx+0.5)*S, z=(p.gz+0.5)*S; if(p.open) svDrCreak(x,z,p.tier); else p.drShut=1; } return r; }; }
/* o som da porta antiga fica mudo: rangido ao abrir, trinco quando encosta */
{ const t0=svDoorToggle; svDoorToggle=function(p){ if(p&&p.t==='door'&&CUR==='surv'){ const sd=Snd.door, sp=Snd.place; Snd.place=()=>{}; if(sd) Snd.door=()=>{}; try{ return t0.apply(this,arguments); } finally{ Snd.place=sp; if(sd) Snd.door=sd; } } return t0.apply(this,arguments); }; }
function svDrSp(x,z,r){ const dx=x-P.pos.x, dz=z-P.pos.z, d=Math.hypot(dx,dz); return {v:Math.pow(clamp(1-d/r,0,1),1.3),pan:d>0.5?clamp((dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/d,-1,1)*0.8:0}; }
function svDrCreak(x,z,tier){ const sp=svDrSp(x,z,30); if(sp.v<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out(0.5*sp.v,sp.pan,0.25,2400); if(!o) return; const t=Snd.now;
    Snd.burstTo(o,{t,type:'bandpass',freq:1800,q:3,dur:0.04,gain:0.35,attack:0.002});   /* trinco soltando */
    const f=tier===1?260:180+Math.random()*90; Snd.oscTo(o,{t:t+0.05,type:'sawtooth',freq:f,freqEnd:f*(1.3+Math.random()*0.5),dur:0.55,gain:0.045,attack:0.12});
    Snd.burstTo(o,{t:t+0.05,type:'bandpass',freq:f*3.2,q:9,dur:0.5,gain:0.12,attack:0.12}); }); }catch(e){} }
function svDrLatch(x,z,tier){ const sp=svDrSp(x,z,34); if(sp.v<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out(0.75*sp.v,sp.pan,0.3,null); if(!o) return; const t=Snd.now;
    Snd.burstTo(o,{t,type:'lowpass',freq:tier===1?900:420,q:0.8,dur:0.12,gain:0.9,attack:0.002}); Snd.oscTo(o,{t,type:'sine',freq:tier===1?120:85,freqEnd:50,dur:0.12,gain:0.5});
    Snd.burstTo(o,{t:t+0.03,type:'bandpass',freq:3200,q:5,dur:0.03,gain:0.4,attack:0.001}); }); }catch(e){} }
function svDrRattle(x,z){ const sp=svDrSp(x,z,24); if(sp.v<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out(0.6*sp.v,sp.pan,0.2,null); if(!o) return; const t=Snd.now;
    for(let i=0;i<4;i++){ Snd.burstTo(o,{t:t+i*0.085,type:'bandpass',freq:2400+Math.random()*900,q:6,dur:0.035,gain:0.5,attack:0.001}); Snd.burstTo(o,{t:t+i*0.085+0.01,type:'lowpass',freq:380,q:1,dur:0.06,gain:0.35,attack:0.002}); } }); }catch(e){} }
function svDrFrame(dt){ for(const p of SVDR.anim){ if(!p.leaf||!SVBM.pieces.includes(p)){ SVDR.anim.delete(p); continue; }
    const k=60, c=2*Math.sqrt(k)*0.82; p.leafV+=((p.leafT-p.leafA)*k-p.leafV*c)*dt; p.leafA+=p.leafV*dt;
    if(p.leafT===0&&p.leafA>-0.004&&p.drShut){ p.drShut=0; p.leafA=0; p.leafV=0; svDrLatch((p.gx+0.5)*S,(p.gz+0.5)*S,p.tier); try{ svNoise((p.gx+0.5)*S,(p.gz+0.5)*S,6); }catch(e){} }
    if(p.leafT===0&&p.leafA>0) { p.leafA=0; p.leafV=0; }
    p.leaf.rotation.y=p.leafA; if(Math.abs(p.leafT-p.leafA)<0.002&&Math.abs(p.leafV)<0.01){ p.leafA=p.leafT; p.leaf.rotation.y=p.leafA; SVDR.anim.delete(p); } }
  /* maçaneta travada: chacoalha */
  for(const p of SVBM.pieces){ if(!(p.drRat>0)||!p.leaf) continue; p.drRat-=dt; const k=Math.max(0,p.drRat/0.55), w=Math.sin(G.t*55)*0.01*k; p.leaf.rotation.y=(p.leafA||0)+w; if(p.drH) for(const h of p.drH) h.rotation.z=-0.45*k*(0.6+0.4*Math.sin(G.t*40)); if(p.drRat<=0){ p.leaf.rotation.y=p.leafA||0; if(p.drH) for(const h of p.drH) h.rotation.z=0; } } }
/* aberta: só o vão passa (o pedaço de parede dos lados bloqueia) */
{ const pg=svPieceGrid; svPieceGrid=function(p,on){ const r=pg.apply(this,arguments); if(p&&p.t==='door'&&on&&p.open&&CUR==='surv'){ const i=p.gz*MW+p.gx, X0=p.gx*S, Z0=p.gz*S, cx=X0+S/2, cz=Z0+S/2, FW=(S-SVDR_OW)/2+0.02, t=0.16;
      CELLBOX.set(i,p.ax===1?[[X0,cz-t,X0+FW,cz+t],[X0+S-FW,cz-t,X0+S,cz+t]]:[[cx-t,Z0,cx+t,Z0+FW],[cx-t,Z0+S-FW,cx+t,Z0+S]]); } return r; }; }

/* ---------------- tranca: só aparece quando tenta abrir ---------------- */
{ const di=svDoorIt; svDoorIt=function(p){ const r=di.apply(this,arguments); const it=p&&p.it; if(!it) return r; const t0=it.text, u0=it.use;
    Object.defineProperty(it,'hold',{get(){ return !!(p.locked&&p.drKn&&svHasTool(['gazua'])); },configurable:true});
    it.text=()=>{ if(p.locked&&!p.drKn) return `${PRESS} para abrir a porta`; return t0(); };
    it.use=()=>{ if(p.locked){ const first=!p.drKn; p.drKn=1; p.drRat=0.55; const x=(p.gx+0.5)*S, z=(p.gz+0.5)*S; svDrRattle(x,z); try{ svNoise(x,z,5); }catch(e){}
        toast(first?(svHasTool(['gazua'])?'Trancada. Segure E para usar a gazua.':'Trancada. Gazua, golpes (machado, marreta, pé de cabra…) ou explosivo.'):'A porta está trancada.',{bad:true}); return; } return u0(); };
    return r; }; }
/* bater na porta trancada também revela */
{ const dm=svDamagePiece; svDamagePiece=function(p,d){ if(p&&p.t==='door'&&p.locked) p.drKn=1; return dm.apply(this,arguments); }; }
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ d.dkn=SVBM.pieces.filter(p=>p.city&&p.drKn).map(p=>[p.gx,p.gz]); }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments); try{ const s=new Set(((d&&d.dkn)||[]).map(a=>a[0]+','+a[1])); for(const p of SVBM.pieces) if(p.city&&s.has(p.gx+','+p.gz)) p.drKn=1; }catch(e){} return r; }; }

/* ================= janelas ================= */
const SVGB={g:new Map(),t:0,mat:null,fmat:null,cr:null,tw:0};
function svGbMat(){ if(SVGB.mat) return SVGB.mat; SVGB.mat=new THREE.MeshPhongMaterial({color:0xdcecf2,emissive:0x1c262c,specular:0xffffff,shininess:140,transparent:true,opacity:0.72,side:THREE.DoubleSide,depthWrite:false});
  SVGB.fmat=new THREE.MeshPhongMaterial({color:0xdcecf2,emissive:0x101418,specular:0xffffff,shininess:160,transparent:true,opacity:0.8,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}); return SVGB.mat; }
/* teia de rachadura (1 e 2 tiros) */
function svGbCrackTex(n){ const key='c'+n; if(SVGB[key]) return SVGB[key]; const W=256, cv=document.createElement('canvas'); cv.width=cv.height=W; const c=cv.getContext('2d'), R=svRng(0xC7AC+n);
  const web=(cx,cy,rad)=>{ const arms=9+Math.floor(R()*5), pts=[]; c.lineCap='round';
    for(let a=0;a<arms;a++){ let ang=a/arms*6.283+(R()-0.5)*0.4, x=cx, y=cy; const L=rad*(0.55+R()*0.6), path=[[x,y]]; for(let s=0;s<7;s++){ ang+=(R()-0.5)*0.35; x+=Math.cos(ang)*L/7; y+=Math.sin(ang)*L/7; path.push([x,y]); } pts.push(path);
      c.strokeStyle='rgba(255,255,255,.85)'; c.lineWidth=1.3; c.beginPath(); path.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py)); c.stroke(); c.strokeStyle='rgba(60,70,80,.4)'; c.lineWidth=0.6; c.stroke(); }
    for(const r of [0.18,0.36,0.6]){ c.strokeStyle='rgba(255,255,255,.6)'; c.lineWidth=0.9; c.beginPath(); pts.forEach((pa,i)=>{ const q=pa[Math.min(pa.length-1,Math.round(r*7))]; i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); }); c.closePath(); c.stroke(); }
    c.fillStyle='rgba(255,255,255,.9)'; c.beginPath(); c.arc(cx,cy,3,0,6.283); c.fill(); c.fillStyle='rgba(30,36,40,.7)'; c.beginPath(); c.arc(cx,cy,1.6,0,6.283); c.fill(); };
  web(W*0.42,W*0.46,W*0.42); if(n>1) web(W*0.66,W*0.3,W*0.32);
  const t=new THREE.CanvasTexture(cv); return SVGB[key]=t; }
/* vidro inteiro: sujeira e reflexo para dar para ver que está lá */
function svGbDirtTex(){ if(SVGB.dt) return SVGB.dt; const W=128, cv=document.createElement('canvas'); cv.width=cv.height=W; const c=cv.getContext('2d'), R=svRng(0x61A5);
  const g=c.createLinearGradient(0,0,W,W); g.addColorStop(0,'#ffffff'); g.addColorStop(0.45,'#d6dde2'); g.addColorStop(0.55,'#f4f8fa'); g.addColorStop(1,'#c8ced2'); c.fillStyle=g; c.fillRect(0,0,W,W);
  for(let i=0;i<60;i++){ c.fillStyle=`rgba(120,110,95,${0.05+R()*0.1})`; c.beginPath(); c.arc(R()*W,R()*W,2+R()*9,0,6.283); c.fill(); }
  const gb=c.createLinearGradient(0,W*0.7,0,W); gb.addColorStop(0,'rgba(110,100,85,0)'); gb.addColorStop(1,'rgba(110,100,85,.35)'); c.fillStyle=gb; c.fillRect(0,0,W,W);
  c.strokeStyle='rgba(255,255,255,.55)'; c.lineWidth=3; for(let i=0;i<3;i++){ const x=R()*W; c.beginPath(); c.moveTo(x,0); c.lineTo(x-W*0.5,W); c.stroke(); }
  const t=new THREE.CanvasTexture(cv); return SVGB.dt=t; }
function svGbTweakIntact(){ if(SVGB.tw||!SVM||!SVM.glass) return; SVGB.tw=1; const m=SVM.glass; m.map=svGbDirtTex(); m.opacity=0.34; m.color.setHex(0xb8ccd6); m.specular&&m.specular.setHex(0xffffff); m.shininess=150; m.needsUpdate=true; }
/* o vidro de cada pedaço: instância i → célula k e matriz da placa */
const _gbM=new THREE.Matrix4(), _gbP=new THREE.Vector3(), _gbQ=new THREE.Quaternion(), _gbS=new THREE.Vector3();
function svGbPane(G2,i){ const br=G2.hid&&G2.hid.get(i); if(br) _gbM.copy(br); else G2.m.getMatrixAt(i,_gbM); _gbM.decompose(_gbP,_gbQ,_gbS); const ax=_gbS.x>=_gbS.z; return {x:_gbP.x,y:_gbP.y,z:_gbP.z,L:ax?_gbS.x:_gbS.z,h:_gbS.y,ax}; }
/* cacos presos na moldura (triângulos pontudos para dentro) + cacos no chão dos dois lados */
function svGbShards(pn,seed){ const R=svRng(seed), pos=[], fl=[], L=pn.L, h=pn.h, hw=L/2, hh=h/2;
  const tri=(a,b,c,dz)=>{ for(const q of [a,b,c]) pos.push(q[0],q[1],dz); };
  const edge=(x0,y0,x1,y1,nx,ny)=>{ const len=Math.hypot(x1-x0,y1-y0); let t=0;
    while(t<len){ const st=0.08+R()*0.26, t1=Math.min(len,t+st), a=[x0+(x1-x0)*t/len,y0+(y1-y0)*t/len], b=[x0+(x1-x0)*t1/len,y0+(y1-y0)*t1/len];
      const dep=R()<0.2?0.32+R()*0.4:0.05+R()*0.24, m=(t+t1)/2/len+(R()-0.5)*0.4*st/len, tip=[x0+(x1-x0)*m+nx*dep,y0+(y1-y0)*m+ny*dep]; tri(a,b,tip,(R()-0.5)*0.01); t=t1; } };
  edge(-hw,-hh,hw,-hh,0,1); edge(hw,hh,-hw,hh,0,-1); edge(-hw,hh,-hw,-hh,1,0); edge(hw,-hh,hw,hh,-1,0);
  /* um caco grande sobrando num canto (às vezes) */
  if(R()<0.8){ const sx=R()<0.5?-1:1, sy=R()<0.6?-1:1, w=0.3+R()*0.4, hh2=0.35+R()*0.5; tri([sx*hw,sy*hh],[sx*(hw-w),sy*hh],[sx*hw,sy*(hh-hh2)],0.003); tri([sx*(hw-w),sy*hh],[sx*(hw-w*0.4),sy*(hh-hh2*0.6)],[sx*hw,sy*(hh-hh2)],0.004); }
  /* cruz do meio também segura cacos */
  edge(-0.02,-hh,-0.02,hh,-1,0); edge(0.02,hh,0.02,-hh,1,0);
  /* chão */
  for(const sd of [-1,1]) for(let i=0;i<22;i++){ const u=(R()-0.5)*L*0.9, w=sd*(0.15+Math.pow(R(),1.6)*0.9), s=0.04+R()*0.09, a=R()*6.28; for(let j=0;j<3;j++){ const aa=a+j*2.094+(R()-0.5)*0.6; fl.push(u+Math.cos(aa)*s,w+Math.sin(aa)*s*0.8); } }
  return {pos,fl}; }
function svGbBuild(pn,seed,broken,hits){ const grp=new THREE.Group(); const c=Math.cos(pn.ax?0:Math.PI/2), s=Math.sin(pn.ax?0:Math.PI/2);
  const W=(u,v,d)=>[pn.x+u*(pn.ax?1:0)+d*(pn.ax?0:1), v, pn.z+u*(pn.ax?0:1)+d*(pn.ax?1:0)];
  if(broken){ const sh=svGbShards(pn,seed), P=[]; for(let i=0;i<sh.pos.length;i+=3){ const q=W(sh.pos[i],pn.y+sh.pos[i+1],sh.pos[i+2]); P.push(q[0],q[1],q[2]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals();
    const n=g.attributes.normal, R=svRng(seed^0x55); for(let i=0;i<n.count;i+=3){ const jx=(R()-0.5)*0.5, jy=(R()-0.5)*0.5; for(let j=0;j<3;j++) n.setXYZ(i+j,n.getX(i+j)+jx,n.getY(i+j)+jy,n.getZ(i+j)); } n.needsUpdate=true;
    const m=new THREE.Mesh(g,svGbMat()); m.renderOrder=3; grp.add(m);
    const F=[]; for(let i=0;i<sh.fl.length;i+=2){ const q=W(sh.fl[i],0.014+(i%6)*0.0004,sh.fl[i+1]); F.push(q[0],q[1],q[2]); }
    const gf=new THREE.BufferGeometry(); gf.setAttribute('position',new THREE.Float32BufferAttribute(F,3)); const nn=new Float32Array(F.length); for(let i=0;i<nn.length;i+=3){ nn[i+1]=1; } gf.setAttribute('normal',new THREE.BufferAttribute(nn,3)); grp.add(new THREE.Mesh(gf,SVGB.fmat)); }
  else { const tex=svGbCrackTex(hits>1?2:1); const mat=SVGB['m'+hits]||(SVGB['m'+hits]=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:0.95,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}));
    const sz=Math.min(pn.h,pn.L)*(hits>1?1.0:0.7), pl=new THREE.Mesh(new THREE.PlaneGeometry(sz,sz),mat); const R=svRng(seed); pl.position.set(...W((R()-0.5)*(pn.L-sz)*0.6,pn.y+(R()-0.5)*(pn.h-sz)*0.5,0)); pl.rotation.y=pn.ax?0:Math.PI/2; pl.renderOrder=3; grp.add(pl); }
  return grp; }
function svGbSync(){ if(!SV.chunks||typeof SVZM==='undefined') return; const want=new Set(), px=P.pos.x, pz=P.pos.z;
  for(const [ck,c] of SV.chunks){ const G2=c.g.userData.glass; if(!G2||!c.g.visible) continue;
    for(let i=0;i<G2.k.length;i++){ const k=G2.k[i], br=SVZM.glass.has(k), hits=typeof SVGW!=='undefined'?(SVGW.hit.get(k)||0):0; if(!br&&!hits) continue; if(SV.SK[k]!==SVS.win) continue;
      const pn=svGbPane(G2,i); if(Math.hypot(pn.x-px,pn.z-pz)>55) continue; const id=ck+':'+i+':'+(br?'b':'c'+Math.min(2,hits)); want.add(id);
      if(!SVGB.g.has(id)){ const grp=svGbBuild(pn,(k*2654435761+i*97)>>>0,br,hits); MAPG.surv.add(grp); SVGB.g.set(id,{grp,c}); } } }
  for(const [id,o] of SVGB.g){ if(want.has(id)&&SV.chunks.get(id.split(':')[0])===o.c) continue; MAPG.surv.remove(o.grp); o.grp.traverse(m=>{ if(m.geometry) m.geometry.dispose(); }); SVGB.g.delete(id); } }
function svGbClear(){ for(const o of SVGB.g.values()){ MAPG.surv.remove(o.grp); o.grp.traverse(m=>{ if(m.geometry) m.geometry.dispose(); }); } SVGB.g.clear(); }
if(typeof svZGlassApply==='function'){ const a0=svZGlassApply; svZGlassApply=function(){ const r=a0.apply(this,arguments); SVGB.t=0; return r; }; }

v9On('frame',dt=>{ if(CUR!=='surv'){ return; } dt=Math.min(dt||0.016,0.05); try{ svDrFrame(dt); }catch(e){}
  try{ svGbTweakIntact(); }catch(e){} SVGB.t-=dt; if(SVGB.t<=0){ SVGB.t=0.4; try{ svGbSync(); }catch(e){ console.warn('[Bunker] janelas quebradas',e); } } });
v9On('always',()=>{ if(CUR!=='surv'&&SVGB.g.size) svGbClear(); });
{ const g0=svGen; svGen=function(){ try{ svGbClear(); }catch(e){} return g0.apply(this,arguments); }; }

CMDS.sv_porta={cheat:1,d:'sv_porta · vai até a porta de casa mais perto e diz se está trancada (teste)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  let best=null, bd=1e9; for(const p of SVBM.pieces){ if(p.t!=='door') continue; const d=Math.hypot((p.gx+0.5)*S-P.pos.x,(p.gz+0.5)*S-P.pos.z); if(d<bd){ bd=d; best=p; } }
  if(!best){ cprint('nenhuma porta','err'); return; } const ax=best.ax===1; P.pos.x=(best.gx+0.5)*S+(ax?0:1.6); P.pos.z=(best.gz+0.5)*S+(ax?1.6:0); P.yaw=ax?0:Math.PI/2; cprint(`porta a ${Math.round(bd)} m · ${best.locked?'trancada':'destrancada'} · ${best.open?'aberta':'fechada'}`); }};
