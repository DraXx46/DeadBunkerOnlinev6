/* ================= v9 · SOBREVIVÊNCIA: MAPA DE PAPEL NA MÃO, PINS E MINIMAPA (AE) =================
   · item "Mapa turístico" (kit inicial, balcões, mesas, porta-malas) e "Mapa rabiscado" (fabricado no inventário com 2 papéis
     amassados ou jornais, sem bancada). M (ou Usar no inventário) segura o mapa na frente com as duas mãos; M, Esc ou E guarda
   · o papel é uma folha 3D que balança com o vento (mais forte na rua) e com o passo; mapa no estilo dos mapas de celular:
     ruas brancas com contorno, quadras, parques, rio, prédios, ícones dos pontos principais da cidade, legenda, rosa dos
     ventos, escala, dobras e manchas do papel velho. O rabiscado é a lápis num jornal
   · só aparece o que o jogador já viu (SVMAP.rev do 82); os lugares importantes ainda não vistos aparecem como "?"
   · seta 3D vermelha em cima do papel mostra onde o jogador está e para onde olha
   · com o mapa aberto o mouse mexe uma caneta no papel: clique põe um pin (até 6), clique no pin ou botão direito tira,
     roda dá zoom. Os pins aparecem na tela (com a distância) e no minimapa do canto (que só aparece com um mapa na mochila)
   · cada vez que pega o mapa na mão há 2% de chance de uma rajada levar o papel embora (some da mochila)
   · salvar: pins em d.mpins */
const SVMP={on:false,k:0,t:0,id:null,g:null,pg:null,geo:null,pos0:null,tex:null,cv:null,cx:null,dirty:true,zoom:2.4,cur:{x:512,y:384},pins:[],arrow:null,pinM:[],cursor:null,hands:[],
  fly:-1,gustAt:-1,base:null,fog:null,seed:null,view:null,lastKey:'',drawT:0,mini:null,miniT:0,hud:[],bg:{},wind:0,bob:0};
const SVMPPX=4, SVMPW=1024, SVMPH=768, SVMPR={x:34,y:92,w:956,h:590}, SVMPPW=0.46, SVMPPH=0.345;
Object.assign(SVIT,{
  mapa:{n:'Mapa turístico',cat:'util',kg:0.05,st:1,d:'Mapa de turismo da cidade com os pontos principais. M segura na mão. Só mostra o que você já viu; lugares importantes que você ainda não achou aparecem como "?". Cuidado com o vento.'},
  mapa_c:{n:'Mapa rabiscado',cat:'util',kg:0.05,st:1,d:'Desenhado a lápis num papel velho, de memória. M segura na mão. Mostra o mesmo que o mapa turístico, mas sem a legenda bonita.'} });
try{ SVRC.push({id:'mapa_c',cat:'Ferramentas',out:['mapa_c',1],need:[[['lixo','jornal'],2]],t:4,n:'Mapa rabiscado',d:'Um mapa a lápis feito de memória num papel amassado ou jornal. Serve no lugar do mapa turístico.'}); }catch(e){}
{ const add=(t,e)=>{ if(SVLT[t]) SVLT[t].L.push(e); }; add('balcao',['mapa',0.5]); add('mesa',['mapa',0.25]); add('porta_malas',['mapa',0.45]); add('arquivo',['mapa',0.2]); }
/* o mapa entra no finally: se algum embrulho de dentro do svBegin der erro, a campanha começava sem mapa (e sem minimapa) */
{ const b0=svBegin; svBegin=function(){ const loading=typeof SVSV!=='undefined'&&!!SVSV.pend; if(!loading) SVMP.pins=[]; svMpReset();
    try{ return b0.apply(this,arguments); }
    finally{ try{ if(!loading&&!svMpHave()) svBagAdd({id:'mapa',q:1}); }catch(e){ console.warn('[Bunker] mapa inicial',e); } SVMP.base=null; } }; }
function svMpReset(){ SVMP.on=false; SVMP.k=0; SVMP.fly=-1; SVMP.gustAt=-1; if(SVMP.pg){ SVMP.pg.position.set(0,0,0); SVMP.pg.rotation.set(0,0,0); } for(const h of SVMP.hands) h.visible=true; if(SVMP.g) SVMP.g.visible=false; }
{ const ic=svIcon; svIcon=function(it){ const id=it&&(Array.isArray(it.id)?it.id[0]:it.id); if(id==='mapa'||id==='mapa_c'){ const c=id==='mapa';
    return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12l10-4 12 4 10-4v28l-10 4-12-4-10 4z" fill="${c?'#efe3c4':'#c8c4b4'}" stroke="#1a1612" stroke-width="2"/><path d="M18 8v28M30 12v28" stroke="#8a7a5a" stroke-width="1.5"/><path d="M11 26q6-6 11 0t15-4" stroke="${c?'#3a8ad0':'#4a4a44'}" stroke-width="2"/><circle cx="25" cy="19" r="3" fill="#c8302a"/></svg>`; }
    return ic.apply(this,arguments); }; }
function svMpHave(){ try{ return svHave('mapa')>0?'mapa':svHave('mapa_c')>0?'mapa_c':null; }catch(e){ return null; } }

/* ---------------- desenho base (estilo mapa de celular) e névoa de papel ---------------- */
function svMpBase(){ if(SVMP.base&&SVMP.seed===SV.seed) return SVMP.base; const W=SV.CW, H=SV.CH, px=SVMPPX, cv=document.createElement('canvas'); cv.width=W*px; cv.height=H*px; const c=cv.getContext('2d');
  const tint={hospital:'#f4c9c4',delegacia:'#c9d5f2',bombeiros:'#f6cdb0',mercado:'#f3e2a8',farmacia:'#cdeccd',armas:'#e2cfb4',igreja:'#e6d8f0',escola:'#f3e4bd',posto:'#f5d6a8',oficina:'#d9d5cc',arsenal:'#cdd3bd',comando:'#c8d1b4',bar:'#f2d2d8'};
  const H6=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)], cache={}, rgb=h=>cache[h]||(cache[h]=H6(h));
  const col=k=>{ const g=SV.GK[k], s=SV.SK[k], bi=SV.BI[k];
    if(s===SVS.wall||s===SVS.win) return '#b5a68c'; if(bi>=0&&SV.bld[bi]){ const t=SV.bld[bi].type; return tint[t]||'#e4dac7'; }
    if(s===SVS.fence) return '#d4c8ae'; if(s===SVS.tree) return '#a6cc86'; if(s===SVS.car) return '#dcd6ca'; if(s===SVS.pump) return '#e0a070';
    return g===SVG.water?'#a3c9e8':g===SVG.road?'#ffffff':g===SVG.side?'#f5f0e6':g===SVG.grass?'#d6e7c1':g===SVG.park?'#c2dea4':g===SVG.forest?'#b0d28e':g===SVG.conc?'#e7e2d8':g===SVG.dirt?'#ead9b8':'#efe7d6'; };
  const img=c.createImageData(W*px,H*px), D=img.data, road=k=>SV.GK[k]===SVG.road&&!SV.SK[k];
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=v*W+u, cc=rgb(col(k)), rd=road(k);
    const eN=rd&&v>0&&!road(k-W), eS=rd&&v<H-1&&!road(k+W), eW=rd&&u>0&&!road(k-1), eE=rd&&u<W-1&&!road(k+1);
    for(let a=0;a<px;a++) for(let b=0;b<px;b++){ const o=((v*px+a)*W*px+u*px+b)*4; let r=cc[0],g=cc[1],bb=cc[2];
      if(rd&&((eN&&a===0)||(eS&&a===px-1)||(eW&&b===0)||(eE&&b===px-1))){ r=208; g=198; bb=180; }
      D[o]=r; D[o+1]=g; D[o+2]=bb; D[o+3]=255; } }
  c.putImageData(img,0,0);
  /* árvores: bolinhas; rio: margem um pouco mais escura */
  c.fillStyle='rgba(110,160,80,.55)'; for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=v*W+u; if(SV.SK[k]===SVS.tree){ c.beginPath(); c.arc(u*px+px/2,v*px+px/2,px*0.7,0,7); c.fill(); } }
  SVMP.base=cv; SVMP.seed=SV.seed; SV.gen&&svMpFogRebuild(); return cv; }
function svMpFogTex(c,w,h){ c.fillStyle='#e6dcc2'; c.fillRect(0,0,w,h); c.strokeStyle='rgba(120,100,70,.18)'; c.lineWidth=1.2;
  for(let i=-h;i<w;i+=9){ c.beginPath(); c.moveTo(i,0); c.lineTo(i+h,h); c.stroke(); }
  for(let i=0;i<5000;i++){ c.globalAlpha=Math.random()*0.08; c.fillStyle=Math.random()<0.5?'#8a7a5a':'#fff'; c.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*5,2+Math.random()*5); } c.globalAlpha=1; }
function svMpFogRebuild(){ if(!SV.gen) return; const W=SV.CW, H=SV.CH, px=SVMPPX; let f=SVMP.fog; if(!f){ f=document.createElement('canvas'); SVMP.fog=f; } f.width=W*px; f.height=H*px; const c=f.getContext('2d'); svMpFogTex(c,f.width,f.height);
  if(SVMAP.rev){ for(let v=0;v<H;v++){ let u0=-1; for(let u=0;u<=W;u++){ const r=u<W&&SVMAP.rev[v*W+u]; if(r&&u0<0) u0=u; if(!r&&u0>=0){ c.clearRect(u0*px,v*px,(u-u0)*px,px); u0=-1; } } } } }
function svMpFogCut(){ const f=SVMP.fog; if(!f||!SVMAP.rev) return; const W=SV.CW, H=SV.CH, px=SVMPPX, u=Math.floor(P.pos.x/S)-SV.OX, v=Math.floor(P.pos.z/S), r=20, c=f.getContext('2d');
  c.save(); c.globalCompositeOperation='destination-out'; const g=c.createRadialGradient((u+0.5)*px,(v+0.5)*px,r*px*0.55,(u+0.5)*px,(v+0.5)*px,r*px); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g; c.beginPath(); c.arc((u+0.5)*px,(v+0.5)*px,r*px,0,7); c.fill();
  const bi=(u>=0&&v>=0&&u<W&&v<H)?SV.BI[v*W+u]:-1, b=bi>=0?SV.bld[bi]:null; if(b){ c.fillStyle='#000'; c.fillRect((b.x0-1)*px,(b.z0-1)*px,(b.x1-b.x0+3)*px,(b.z1-b.z0+3)*px); } c.restore(); }
{ const r0=svReveal; svReveal=function(force){ const was=SVMAP.last; const r=r0.apply(this,arguments); try{ if(SVMP.fog&&SVMP.seed===SV.seed&&(force||SVMAP.last!==was)){ svMpFogCut(); SVMP.dirty=true; } }catch(e){} return r; }; }
{ const i0=svRevealInit; svRevealInit=function(){ const r=i0.apply(this,arguments); try{ if(SVMP.base&&SVMP.seed===SV.seed) svMpFogRebuild(); }catch(e){} return r; }; }

/* ---------------- a folha (fundo de papel velho ou jornal) ---------------- */
function svMpPaperBg(kind){ if(SVMP.bg[kind]) return SVMP.bg[kind]; const cv=document.createElement('canvas'); cv.width=SVMPW; cv.height=SVMPH; const c=cv.getContext('2d'), W=SVMPW, H=SVMPH, R=Math.random;
  if(kind==='mapa'){ const g=c.createRadialGradient(W/2,H/2,H*0.2,W/2,H/2,W*0.72); g.addColorStop(0,'#f1e6c9'); g.addColorStop(1,'#d2bf92'); c.fillStyle=g; c.fillRect(0,0,W,H);
    for(let i=0;i<14000;i++){ c.globalAlpha=R()*0.06; c.fillStyle=R()<0.6?'#7a6038':'#fff8e0'; c.fillRect(R()*W,R()*H,1+R()*3,1+R()*3); }
    for(let i=0;i<3;i++){ const x=R()*W, y=R()*H, r=30+R()*70; const s=c.createRadialGradient(x,y,r*0.6,x,y,r); s.addColorStop(0,'rgba(150,110,60,0)'); s.addColorStop(0.85,'rgba(140,100,50,.16)'); s.addColorStop(1,'rgba(140,100,50,0)'); c.globalAlpha=1; c.fillStyle=s; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); }
  } else { c.fillStyle='#cfccc0'; c.fillRect(0,0,W,H); c.fillStyle='rgba(40,40,40,.18)';
    for(let col=0;col<6;col++) for(let y=20;y<H-10;y+=9) c.fillRect(20+col*168,y,140*(0.7+R()*0.3),3);
    c.fillStyle='rgba(30,30,30,.35)'; c.font='bold 46px Georgia,serif'; c.fillText('O ESTADO DO INTERIOR',60,62);
    for(let i=0;i<9000;i++){ c.globalAlpha=R()*0.08; c.fillStyle=R()<0.5?'#3a3a36':'#fff'; c.fillRect(R()*W,R()*H,1+R()*3,1+R()*3); }
    c.globalAlpha=1; for(let i=0;i<26;i++){ c.strokeStyle=`rgba(${R()<0.5?'255,255,255':'0,0,0'},.13)`; c.lineWidth=1+R()*2; c.beginPath(); let x=R()*W, y=R()*H; c.moveTo(x,y); for(let j=0;j<4;j++){ x+=(R()-0.5)*260; y+=(R()-0.5)*200; c.lineTo(x,y); } c.stroke(); } }
  c.globalAlpha=1; SVMP.bg[kind]=cv; return cv; }
function svMpFolds(c){ const W=SVMPW, H=SVMPH; for(const [x0,y0,x1,y1] of [[W/3,0,W/3,H],[2*W/3,0,2*W/3,H],[0,H/2,W,H/2]]){ const g=c.createLinearGradient(x0-6*(y1-y0?1:0),y0-6*(x1-x0?1:0),x0+6*(y1-y0?1:0),y0+6*(x1-x0?1:0));
    g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.45,'rgba(60,40,20,.16)'); g.addColorStop(0.55,'rgba(255,250,235,.22)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g;
    if(x0===x1) c.fillRect(x0-6,0,12,H); else c.fillRect(0,y0-6,W,12); }
  const e=c.createLinearGradient(0,0,0,H); e.addColorStop(0,'rgba(90,60,30,.25)'); e.addColorStop(0.05,'rgba(0,0,0,0)'); e.addColorStop(0.95,'rgba(0,0,0,0)'); e.addColorStop(1,'rgba(90,60,30,.25)'); c.fillStyle=e; c.fillRect(0,0,W,H); }
const SVMPI={hospital:['#d8342a','H'],delegacia:['#2a5ab0','★'],bombeiros:['#e0602a','🔥'],mercado:['#d89a1a','🛒'],farmacia:['#2a9a4a','✚'],armas:['#7a5a3a','⌖'],igreja:['#7a4ab0','✝'],
  escola:['#c8a02a','✎'],posto:['#e07a1a','⛽'],oficina:['#5a5a5a','🔧'],arsenal:['#4a5a3a','✪'],comando:['#4a5a3a','✪'],bar:['#b03a5a','🍺']};
function svMpView(){ const full=SV.CW*SVMPPX, R=SVMPR, vw=full/SVMP.zoom, vh=vw*R.h/R.w, pu=(P.pos.x/S-SV.OX)*SVMPPX, pv=(P.pos.z/S)*SVMPPX;
  const sx=clamp(pu-vw/2,0,full-vw), sy=clamp(pv-vh/2,0,full-vh); return SVMP.view={sx,sy,vw,vh,R,k:R.w/vw}; }
function svMpW2C(x,z){ const V=SVMP.view; return [V.R.x+((x/S-SV.OX)*SVMPPX-V.sx)*V.k, V.R.y+((z/S)*SVMPPX-V.sy)*V.k]; }
function svMpC2W(cx,cy){ const V=SVMP.view; return [((cx-V.R.x)/V.k+V.sx)/SVMPPX*S+SV.OX*S, ((cy-V.R.y)/V.k+V.sy)/SVMPPX*S]; }
function svMpDraw(){ if(!SVMP.cx) return; const c=SVMP.cx, W=SVMPW, H=SVMPH, R=SVMPR, kind=SVMP.id||'mapa', tour=kind==='mapa'; svMpBase(); const V=svMpView();
  if(!SVMP.fog) svMpFogRebuild(); c.globalAlpha=1; c.filter='none'; c.drawImage(svMpPaperBg(kind),0,0);
  c.save(); c.beginPath(); c.rect(R.x,R.y,R.w,R.h); c.clip();
  if(!tour){ c.filter='grayscale(1) contrast(1.35) brightness(1.05)'; c.globalAlpha=0.55; c.globalCompositeOperation='multiply'; }
  c.imageSmoothingEnabled=true; c.drawImage(SVMP.base,V.sx,V.sy,V.vw,V.vh,R.x,R.y,R.w,R.h); c.filter='none'; c.globalAlpha=1; c.globalCompositeOperation='source-over';
  if(SVMP.fog){ if(!tour) c.globalAlpha=0.92; c.drawImage(SVMP.fog,V.sx,V.sy,V.vw,V.vh,R.x,R.y,R.w,R.h); c.globalAlpha=1; }
  /* "?" só nos lugares que têm algo (prédios com placa: bombeiros, igreja, delegacia...) que ainda não viu; o resto fica só na névoa */
  { const fs=Math.round(15+V.k*4); c.textAlign='center'; c.textBaseline='middle'; const done=[];
    for(const b of SV.bld){ const Tt=SVT[b.type]; if(!Tt||!Tt.n) continue; const cu=Math.floor((b.x0+b.x1)/2), cv=Math.floor((b.z0+b.z1)/2);
      if(SVMAP.rev&&SVMAP.rev[cv*SV.CW+cu]) continue; if(done.some(q=>Math.abs(q[0]-cu)<7&&Math.abs(q[1]-cv)<7)) continue; done.push([cu,cv]);
      const [x,y]=svMpW2C((cu+0.5+SV.OX)*S,(cv+0.5)*S); if(x<R.x-30||y<R.y-30||x>R.x+R.w+30||y>R.y+R.h+30) continue; const rot=((cu*7+cv*13)%10-5)*0.04;
      c.save(); c.translate(x,y); c.rotate(rot);
      if(tour){ c.fillStyle='rgba(60,40,20,.18)'; c.beginPath(); c.arc(1.5,2,fs*0.78,0,7); c.fill(); c.fillStyle='rgba(255,246,222,.82)'; c.beginPath(); c.arc(0,0,fs*0.78,0,7); c.fill();
        c.setLineDash([3,3]); c.strokeStyle='rgba(120,80,40,.75)'; c.lineWidth=1.6; c.stroke(); c.setLineDash([]); c.fillStyle='rgba(110,70,35,.85)'; }
      else { c.strokeStyle='rgba(40,40,40,.6)'; c.lineWidth=1.6; c.beginPath(); c.arc(0,0,fs*0.72,0,7); c.stroke(); c.fillStyle='rgba(40,40,40,.7)'; }
      c.font=`bold ${fs}px Georgia,serif`; c.fillText('?',0,1); c.restore(); } }
  /* pontos principais (só os já vistos) */
  c.textBaseline='alphabetic';
  for(const b of SV.bld){ const Tt=SVT[b.type]; if(!Tt||!Tt.n) continue; const cu=Math.floor((b.x0+b.x1)/2), cv=Math.floor((b.z0+b.z1)/2); if(!SVMAP.rev||!SVMAP.rev[cv*SV.CW+cu]) continue;
    const [x,y]=svMpW2C((cu+0.5+SV.OX)*S,(cv+0.5)*S); if(x<R.x-40||y<R.y-40||x>R.x+R.w+40||y>R.y+R.h+40) continue; const I=SVMPI[b.type]||['#5a4a3a','•'];
    if(tour){ c.fillStyle='rgba(0,0,0,.25)'; c.beginPath(); c.arc(x+1.5,y+2,13,0,7); c.fill(); c.fillStyle=I[0]; c.beginPath(); c.arc(x,y,13,0,7); c.fill(); c.strokeStyle='#fff'; c.lineWidth=2.5; c.stroke();
      c.fillStyle='#fff'; c.font='bold 14px sans-serif'; c.textAlign='center'; c.fillText(I[1],x,y+5); c.font='bold 13px "Special Elite",monospace'; c.lineWidth=4; c.strokeStyle='rgba(255,250,235,.9)'; c.strokeText(Tt.n,x,y+30); c.fillStyle='#3a2e20'; c.fillText(Tt.n,x,y+30); }
    else { c.strokeStyle='#2a2a26'; c.lineWidth=2; c.beginPath(); c.arc(x,y,9,0,7); c.stroke(); c.font='italic 15px Georgia,serif'; c.textAlign='center'; c.fillStyle='#2a2a26'; c.fillText(Tt.n.toLowerCase(),x,y+26); } }
  /* casa onde começou */
  try{ const hb=SV.spawn&&SV.spawn.home; if(hb){ const [x,y]=svMpW2C(((hb.x0+hb.x1)/2+0.5+SV.OX)*S,((hb.z0+hb.z1)/2+0.5)*S); c.font='bold 16px sans-serif'; c.textAlign='center'; c.fillStyle=tour?'#c8302a':'#2a2a26'; c.fillText('⌂',x,y+5); } }catch(e){}
  c.restore();
  /* moldura, título, legenda, rosa dos ventos e escala */
  c.strokeStyle=tour?'#5a4630':'#2a2a26'; c.lineWidth=3; c.strokeRect(R.x,R.y,R.w,R.h); c.lineWidth=1; c.strokeRect(R.x-6,R.y-6,R.w+12,R.h+12);
  c.textAlign='left'; c.fillStyle=tour?'#5a3a1e':'#2a2a26';
  if(tour){ c.font='bold 40px "Stardos Stencil",Impact,sans-serif'; c.fillText('MAPA TURÍSTICO',R.x+4,58); const tw=c.measureText('MAPA TURÍSTICO').width; c.font='18px "Special Elite",monospace'; c.fillText(`Cidade nº ${SV.seed%100000} · Seja bem-vindo!`,R.x+tw+24,56);
    const lx=R.x+R.w-236, ly=R.y+R.h-118; c.fillStyle='rgba(250,244,226,.92)'; c.fillRect(lx,ly,226,108); c.strokeStyle='#5a4630'; c.lineWidth=1.5; c.strokeRect(lx,ly,226,108);
    const L=[['hospital','Hospital'],['delegacia','Polícia'],['mercado','Mercado'],['farmacia','Farmácia'],['posto','Posto'],['armas','Armas & caça']];
    L.forEach(([k,n],i)=>{ const x=lx+16+(i%2)*110, y=ly+22+Math.floor(i/2)*30, I=SVMPI[k]; c.fillStyle=I[0]; c.beginPath(); c.arc(x,y,9,0,7); c.fill(); c.fillStyle='#fff'; c.font='bold 10px sans-serif'; c.textAlign='center'; c.fillText(I[1],x,y+4); c.textAlign='left'; c.fillStyle='#3a2e20'; c.font='12px "Special Elite",monospace'; c.fillText(n,x+14,y+4); }); }
  else { c.font='italic bold 34px Georgia,serif'; c.fillText('mapa da cidade (de cabeça)',R.x+4,60); }
  const cx0=R.x+R.w-50, cy0=R.y+52; c.save(); c.translate(cx0,cy0); c.fillStyle=tour?'#c8302a':'#2a2a26'; c.beginPath(); c.moveTo(0,-30); c.lineTo(8,0); c.lineTo(-8,0); c.closePath(); c.fill(); c.fillStyle=tour?'#5a4630':'#5a5a54'; c.beginPath(); c.moveTo(0,30); c.lineTo(8,0); c.lineTo(-8,0); c.closePath(); c.fill();
  c.font='bold 16px Georgia,serif'; c.textAlign='center'; c.fillStyle=tour?'#3a2e20':'#2a2a26'; c.fillText('N',0,-36); c.restore();
  const m100=100/S*SVMPPX*V.k; c.fillStyle=tour?'#3a2e20':'#2a2a26'; c.fillRect(R.x+16,R.y+R.h-22,m100,5); c.fillStyle='#fff8e8'; c.fillRect(R.x+16+m100/2,R.y+R.h-21,m100/2,3); c.font='13px "Special Elite",monospace'; c.textAlign='left'; c.fillStyle=tour?'#3a2e20':'#2a2a26'; c.fillText('100 m',R.x+16,R.y+R.h-28);
  const pct=SVMAP.rev?Math.round(SVMAP.rev.reduce((s2,q)=>s2+q,0)/SVMAP.rev.length*100):0; c.font='14px "Special Elite",monospace'; c.fillText(`${pct}% da cidade conhecida · clique: pin · roda: zoom · M guarda`,R.x+4,SVMPH-40);
  svMpFolds(c); if(SVMP.tex) SVMP.tex.needsUpdate=true; SVMP.dirty=false; }

/* ---------------- a folha 3D, as mãos, a seta e os pins ---------------- */
function svMpBuild(){ if(SVMP.g) return; const g=new THREE.Group(); g.visible=false; vmScene.add(g); SVMP.g=g;
  const cv=document.createElement('canvas'); cv.width=SVMPW; cv.height=SVMPH; SVMP.cv=cv; SVMP.cx=cv.getContext('2d'); const tex=new THREE.CanvasTexture(cv); try{ tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); }catch(e){} SVMP.tex=tex;
  const pg=new THREE.Group(); g.add(pg); SVMP.pg=pg; const geo=new THREE.PlaneGeometry(SVMPPW,SVMPPH,24,18); SVMP.geo=geo; SVMP.pos0=Float32Array.from(geo.attributes.position.array);
  const paper=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:tex})); pg.add(paper); const back=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:0xcfc2a0,side:THREE.BackSide})); pg.add(back);
  /* seta 3D */
  const sh=new THREE.Shape(); sh.moveTo(0,0.016); sh.lineTo(0.011,-0.011); sh.lineTo(0,-0.005); sh.lineTo(-0.011,-0.011); sh.closePath();
  const ag=new THREE.ExtrudeGeometry(sh,{depth:0.004,bevelEnabled:true,bevelThickness:0.0015,bevelSize:0.0012,bevelSegments:2}); const arrow=new THREE.Mesh(ag,new THREE.MeshPhongMaterial({color:0xe8302a,shininess:80,specular:0x664444}));
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.018,0.021,24),new THREE.MeshBasicMaterial({color:0xe8302a,transparent:true,opacity:0.7})); ring.position.z=-0.0035; arrow.add(ring); pg.add(arrow); SVMP.arrow=arrow;
  for(let i=0;i<6;i++){ const p=new THREE.Group(); const nd=new THREE.Mesh(new THREE.CylinderGeometry(0.0008,0.0008,0.022,6),new THREE.MeshPhongMaterial({color:0xc8ccd0,shininess:120})); nd.rotation.x=Math.PI/2; nd.position.z=0.011; p.add(nd);
    const hd=new THREE.Mesh(new THREE.SphereGeometry(0.0055,12,8),new THREE.MeshPhongMaterial({color:0xd8241a,shininess:90,specular:0x884444})); hd.position.z=0.023; p.add(hd); p.visible=false; pg.add(p); SVMP.pinM.push(p); }
  const cur=new THREE.Mesh(new THREE.RingGeometry(0.004,0.0065,18),new THREE.MeshBasicMaterial({color:0x1a3a8a})); cur.position.z=0.003; const dot=new THREE.Mesh(new THREE.CircleGeometry(0.0015,8),new THREE.MeshBasicMaterial({color:0x1a3a8a})); cur.add(dot); pg.add(cur); SVMP.cursor=cur;
  /* mãos segurando as pontas de baixo */
  for(const left of [false,true]){ const h=makeHand(left,[1.25,1.15,1.05]); h.scale.setScalar(0.95); const s=left?-1:1; h.position.set(s*(SVMPPW/2-0.03),-SVMPPH/2+0.035,-0.012); h.rotation.set(0.35,0,s*0.55); pg.add(h); SVMP.hands.push(h); }
  g.traverse(o=>{ o.frustumCulled=false; }); }
function svMpLocal(cx,cy){ return [(cx/SVMPW-0.5)*SVMPPW,(0.5-cy/SVMPH)*SVMPPH]; }
function svMpWave(x,y,t){ const W=SVMP.wind, up=Math.pow(clamp((y+SVMPPH/2)/SVMPPH,0,1),1.4); return (Math.sin(x*11+t*3.3)*0.55+Math.sin(y*9-t*2.1+x*4)*0.45)*W*up+0.012*Math.cos(x/SVMPPW*Math.PI)*(1-up*0.3); }
function svMpFrame(dt){ const g=SVMP.g; if(!g) return; const want=SVMP.on&&SVMP.fly<0; SVMP.k=clamp(SVMP.k+(want?dt/0.32:-dt/0.25),0,1);
  if(SVMP.fly<0&&SVMP.k<=0&&!SVMP.on){ g.visible=false; return; } g.visible=!(typeof tpsLive==='function'&&tpsLive()); SVMP.t+=dt;
  const out=typeof isOutside==='function'?isOutside(P.pos.x,P.pos.z):true, gust=0.5+0.5*Math.sin(SVMP.t*0.7)*Math.sin(SVMP.t*1.9);
  SVMP.wind=lerp(SVMP.wind,(out?0.006+0.012*gust:0.0025)*(SVMP.fly>=0?3:1),Math.min(1,dt*3));
  const A=SVMP.geo.attributes.position, p0=SVMP.pos0; for(let i=0;i<A.count;i++){ const x=p0[i*3], y=p0[i*3+1]; A.array[i*3+2]=svMpWave(x,y,SVMP.t); } A.needsUpdate=true; SVMP.geo.computeVertexNormals();
  const e=1-Math.pow(1-SVMP.k,3), mv=Math.min(1,Math.hypot(P.vx||0,P.vz||0)/3); SVMP.bob+=dt*(4+mv*5);
  g.position.set(Math.sin(SVMP.bob*0.5)*0.006*mv,lerp(-0.5,-0.035,e)-Math.abs(Math.cos(SVMP.bob))*0.008*mv,-0.43); g.rotation.set(lerp(-0.9,-0.28,e),0,Math.sin(SVMP.bob*0.5)*0.012*mv);
  if(SVMP.fly>=0){ SVMP.fly+=dt; const f=SVMP.fly, pg=SVMP.pg; pg.position.set(f*f*0.9,f*0.55+f*f*0.4,-f*0.6); pg.rotation.set(-f*2.2,f*1.4,f*2.8); for(const h of SVMP.hands) h.visible=f<0.15;
    if(f>1.3){ SVMP.fly=-1; pg.position.set(0,0,0); pg.rotation.set(0,0,0); for(const h of SVMP.hands) h.visible=true; SVMP.on=false; SVMP.k=0; g.visible=false; } return; }
  /* seta, pins e caneta acompanham o balanço do papel */
  if(SVMP.on){ SVMP.drawT-=dt; const key=Math.floor(P.pos.x/S)+','+Math.floor(P.pos.z/S)+','+SVMP.zoom.toFixed(2); if((SVMP.dirty||key!==SVMP.lastKey)&&SVMP.drawT<=0){ SVMP.lastKey=key; SVMP.drawT=0.12; svMpDraw(); } }
  if(!SVMP.view) return; const put=(o,cx,cy,lift)=>{ const [x,y]=svMpLocal(cx,cy); o.position.set(x,y,svMpWave(x,y,SVMP.t)+lift); const R=SVMPR; o.visible=cx>=R.x&&cy>=R.y&&cx<=R.x+R.w&&cy<=R.y+R.h; };
  const [ax,ay]=svMpW2C(P.pos.x,P.pos.z); put(SVMP.arrow,ax,ay,0.004+Math.sin(SVMP.t*4)*0.0015); SVMP.arrow.rotation.z=P.yaw;
  SVMP.pinM.forEach((m,i)=>{ const q=SVMP.pins[i]; if(!q){ m.visible=false; return; } const [x,y]=svMpW2C(q.x,q.z); put(m,x,y,0); });
  put(SVMP.cursor,SVMP.cur.x,SVMP.cur.y,0.002); }

/* ---------------- abrir, guardar e o vento ---------------- */
function svMpOpen(){ if(CUR!=='surv'||SVMP.on||G.state!=='playing') return; if(SVMP.fly>=0){ if(SVMP.fly<2) return; svMpReset(); } const id=svMpHave(); if(!id){ toast('Você não tem mapa. Faça um com 2 papéis amassados ou jornais (K).',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  /* antes voltava calado: o jogador apertava M e nada acontecia */
  const why=P.down?'Caído não dá para abrir o mapa.':(typeof SVU!=='undefined'&&SVU.it)?'Termine de usar o item antes de abrir o mapa.':(typeof CAR!=='undefined'&&CAR.seated)?'Pare o carro e saia para abrir o mapa.':'';
  if(why){ try{ toast(why,{bad:true}); Snd.ui('deny'); }catch(e){} return; } try{ if(SVI.open) svInvClose(); }catch(e){}
  try{ svMpBuild(); }catch(e){ console.warn('[Bunker] mapa: montar',e); return; }
  SVMP.id=id; SVMP.on=true; SVMP.k=Math.max(SVMP.k,0); SVMP.dirty=true; SVMP.drawT=0; SVMP.lastKey=''; SVMP.cur={x:SVMPR.x+SVMPR.w/2,y:SVMPR.y+SVMPR.h/2}; try{ svReveal(true); }catch(e){}
  try{ svMpDraw(); }catch(e){ console.warn('[Bunker] mapa: desenho',e); SVMP.dirty=true; }
  if(SVMP.view){ const [ax,ay]=svMpW2C(P.pos.x,P.pos.z); SVMP.cur={x:ax+40,y:ay-30}; }
  /* rajada: só na rua (dentro de casa não venta) e o papel cai alguns metros adiante, dá para buscar */
  const out=typeof isOutside!=='function'||isOutside(P.pos.x,P.pos.z); SVMP.gustAt=out&&Math.random()<0.02?0.9+Math.random()*1.5:-1; SVMP.t=0;
  IN.ads=false; try{ Snd.sample('cloth',{vol:0.5,rate:1.3})||svAnSnd('pacote'); }catch(e){ try{ svAnSnd('pacote'); }catch(_){} } }
function svMpClose(quiet){ if(!SVMP.on) return; SVMP.on=false; if(!quiet) try{ svAnSnd('amassa'); }catch(e){} }
function svMpGust(){ SVMP.fly=0; SVMP.gustAt=-1; const id=SVMP.id; let took=false; try{ const h0=svHave(id); svTakeMat(id,1); took=svHave(id)<h0; }catch(e){} try{ if(SVI.open) svInvDraw(); }catch(e){}
  const at=took?svMpLandSpot():null; if(at) try{ const p=svPileAt(at[0],at[1],'chao'); svStackIn(p.items,{id,q:1}); }catch(e){ console.warn('[Bunker] mapa: vento',e); }
  banner('O vento levou o mapa!',at?'Caiu ali na frente, uns '+Math.round(Math.hypot(at[0]-P.pos.x,at[1]-P.pos.z))+' m: vá buscar':'Faça outro com papel amassado ou jornal (K)','red');
  try{ const o=Snd.out(0.8,0,0.2,null); if(o){ const t=Snd.now; Snd.burstTo(o,{t,type:'bandpass',freq:500,q:0.6,dur:1.6,gain:0.5,attack:0.25}); Snd.burstTo(o,{t:t+0.1,type:'highpass',freq:2500,dur:1.0,gain:0.18,attack:0.15}); } svAnSnd('amassa'); }catch(e){} }
/* onde o papel cai: 4–9 m para frente/lado, numa célula livre e na rua */
function svMpLandSpot(){ for(let i=0;i<24;i++){ const a=P.yaw+Math.PI+(Math.random()-0.5)*1.6, d=4+Math.random()*5, x=P.pos.x-Math.sin(a)*d, z=P.pos.z-Math.cos(a)*d, gx=Math.floor(x/S), gz=Math.floor(z/S);
    if(!grid[gz]||grid[gz][gx]!=='.') continue; if(typeof isOutside==='function'&&!isOutside(x,z)) continue; return [x,z]; } return null; }
{ const o0=svMapOpen; svMapOpen=function(){ if(CUR==='surv'){ SVMP.on?svMpClose():svMpOpen(); return; } return o0.apply(this,arguments); }; }
{ const c0=svMapClose; svMapClose=function(){ svMpClose(true); return c0.apply(this,arguments); }; }
{ const us=svUseStart; svUseStart=function(it){ if(it&&(it.id==='mapa'||it.id==='mapa_c')){ try{ svInvClose(); }catch(e){} SVMP.on=false; svMpOpen(); return; } return us.apply(this,arguments); }; }
v9On('frame',dt=>{ if(CUR!=='surv'){ if(SVMP.on||SVMP.fly>=0) svMpReset(); else if(SVMP.g) SVMP.g.visible=false; return; } dt=Math.min(dt||0.016,0.05);
  if(SVMP.on&&(!svMpHave()||P.down||G.state!=='playing'&&G.state!=='paused'||(typeof SVU!=='undefined'&&SVU.it))) svMpClose(true);
  if(SVMP.on&&SVMP.gustAt>0&&SVMP.t>=SVMP.gustAt) svMpGust();
  if(SVMP.on&&IN.edges&&IN.edges.has('use')){ IN.edges.delete('use'); svMpClose(); }
  try{ svMpFrame(dt); }catch(e){ console.warn('[Bunker] mapa',e); SVMP.on=false; } });
V9VM.push(()=>{ if(CUR==='surv'&&SVMP.k>0.02){ vmRoot.position.y-=0.4*SVMP.k; } });
{ const f0=fire; fire=function(){ if(CUR==='surv'&&SVMP.on) return; return f0.apply(this,arguments); }; }
{ const a0=svAttack; svAttack=function(){ if(SVMP.on) return; return a0.apply(this,arguments); }; }
{ const k0=knifeAttack; knifeAttack=function(){ if(CUR==='surv'&&SVMP.on) return; return k0.apply(this,arguments); }; }
v9On('frame',()=>{ if(CUR==='surv'&&SVMP.k>0.02&&HFX.g&&HQS.q&&HQS.q.sv) HFX.g.visible=false; });
/* caneta no papel: o mouse mexe a caneta em vez da câmera */
addEventListener('mousemove',e=>{ if(!SVMP.on||CUR!=='surv'||!document.pointerLockElement) return; e.stopImmediatePropagation(); const R=SVMPR;
  SVMP.cur.x=clamp(SVMP.cur.x+(e.movementX||0)*0.9,R.x,R.x+R.w); SVMP.cur.y=clamp(SVMP.cur.y+(e.movementY||0)*0.9,R.y,R.y+R.h); },true);
addEventListener('mousedown',e=>{ if(!SVMP.on||CUR!=='surv'||G.state!=='playing') return; e.stopImmediatePropagation(); e.preventDefault(); if(!SVMP.view) return;
  const near=SVMP.pins.findIndex(q=>{ const [x,y]=svMpW2C(q.x,q.z); return Math.hypot(x-SVMP.cur.x,y-SVMP.cur.y)<16; });
  if(e.button===2||near>=0){ if(near>=0) SVMP.pins.splice(near,1); else if(SVMP.pins.length) SVMP.pins.pop(); try{ svAnSnd('pop'); }catch(_){} }
  else if(e.button===0){ if(SVMP.pins.length>=6) SVMP.pins.shift(); const [x,z]=svMpC2W(SVMP.cur.x,SVMP.cur.y); SVMP.pins.push({x:+x.toFixed(1),z:+z.toFixed(1)}); try{ svAnSnd('clique'); }catch(_){} }
  SVMP.dirty=true; svMpHud(true); },true);
addEventListener('mouseup',e=>{ if(SVMP.on&&CUR==='surv') e.stopImmediatePropagation(); },true);
addEventListener('contextmenu',e=>{ if(SVMP.on&&CUR==='surv') e.preventDefault(); },true);
addEventListener('wheel',e=>{ if(!SVMP.on||CUR!=='surv') return; e.stopImmediatePropagation(); SVMP.zoom=clamp(SVMP.zoom*(e.deltaY>0?0.85:1.18),1,7); SVMP.dirty=true; },{capture:true,passive:true});
addEventListener('keydown',e=>{ if(!SVMP.on||CUR!=='surv') return; if(e.code==='Escape'){ e.stopImmediatePropagation(); e.preventDefault(); svMpClose(); } },true);

/* ---------------- pins na tela e minimapa ---------------- */
v9Css(`.sv-pin{position:fixed;z-index:11;pointer-events:none;transform:translate(-50%,-100%);font:12px "Special Elite",monospace;color:#fff;text-shadow:0 1px 3px #000;text-align:center;white-space:nowrap}
.sv-pin i{display:block;margin:0 auto 2px;width:14px;height:14px;border-radius:50% 50% 50% 0;background:#e0281e;border:2px solid #fff;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.6)}
#sv-mini{position:fixed;left:14px;top:14px;z-index:11;width:168px;height:168px;border-radius:50%;border:3px solid #5a4630;box-shadow:0 4px 16px rgba(0,0,0,.55),inset 0 0 0 2px #e8dcc0;background:#e6dcc2;pointer-events:none;opacity:0;transition:opacity .4s}
#sv-mini.sv-on{opacity:.95}`);
function svMpHud(force){ const on=CUR==='surv'&&G.state==='playing'&&!(typeof SVI!=='undefined'&&SVI.open);
  while(SVMP.hud.length<SVMP.pins.length){ const el=v9El('div','sv-pin','<i></i><span></span>'); document.body.appendChild(el); SVMP.hud.push(el); }
  const v=new THREE.Vector3(), W=innerWidth, H=innerHeight;
  SVMP.hud.forEach((el,i)=>{ const q=SVMP.pins[i]; if(!q||!on){ el.style.display='none'; return; } v.set(q.x,1.7,q.z).project(camera); let x=(v.x*0.5+0.5)*W, y=(-v.y*0.5+0.5)*H; const behind=v.z>1;
    if(behind){ x=W-x; y=H-28; } x=clamp(x,24,W-24); y=clamp(y,40,H-24); el.style.display='block'; el.style.left=x+'px'; el.style.top=y+'px'; el.lastChild.textContent=Math.round(Math.hypot(q.x-P.pos.x,q.z-P.pos.z))+' m'; }); }
function svMpMini(){ const id=svMpHave(); let el=SVMP.mini; if(!el){ el=document.createElement('canvas'); el.id='sv-mini'; el.width=168; el.height=168; document.body.appendChild(el); SVMP.mini=el; }
  const on=CUR==='surv'&&G.state==='playing'&&!!id&&!SVMP.on&&!(typeof SVI!=='undefined'&&SVI.open)&&!(typeof tpsLive==='function'&&tpsLive()&&false); el.classList.toggle('sv-on',on); if(!on||!SV.gen||!SVMAP.rev) return;
  svMpBase(); const c=el.getContext('2d'), N=168, cell=1.6, px=SVMPPX, pu=(P.pos.x/S-SV.OX)*px, pv=(P.pos.z/S)*px, span=N/cell*px;
  c.save(); c.clearRect(0,0,N,N); c.beginPath(); c.arc(N/2,N/2,N/2,0,7); c.clip(); c.fillStyle='#e6dcc2'; c.fillRect(0,0,N,N);
  if(id==='mapa_c') c.filter='grayscale(1) contrast(1.2)'; c.drawImage(SVMP.base,pu-span/2,pv-span/2,span,span,0,0,N,N); c.filter='none'; if(!SVMP.fog) svMpFogRebuild(); if(SVMP.fog) c.drawImage(SVMP.fog,pu-span/2,pv-span/2,span,span,0,0,N,N);
  const k=N/span; for(const q of SVMP.pins){ let x=((q.x/S-SV.OX)*px-pu)*k+N/2, y=((q.z/S)*px-pv)*k+N/2; const dx=x-N/2, dy=y-N/2, d=Math.hypot(dx,dy); if(d>N/2-10){ x=N/2+dx/d*(N/2-10); y=N/2+dy/d*(N/2-10); }
    c.fillStyle='#e0281e'; c.strokeStyle='#fff'; c.lineWidth=2; c.beginPath(); c.arc(x,y,5,0,7); c.fill(); c.stroke(); }
  c.translate(N/2,N/2); c.rotate(-P.yaw); c.fillStyle='#e8302a'; c.strokeStyle='#fff'; c.lineWidth=1.5; c.beginPath(); c.moveTo(0,-9); c.lineTo(6,7); c.lineTo(0,3); c.lineTo(-6,7); c.closePath(); c.fill(); c.stroke(); c.restore();
  c.fillStyle='#5a4630'; c.font='bold 12px Georgia,serif'; c.textAlign='center'; c.fillText('N',N/2,14); }
/* 'always' e não 'frame': o 'frame' para de rodar no menu e o minimapa ficava na tela depois de sair da partida */
v9On('always',dt=>{ if(CUR!=='surv'||G.state!=='playing'){ if(SVMP.mini&&SVMP.mini.classList.contains('sv-on')) SVMP.mini.classList.remove('sv-on'); for(const el of SVMP.hud) if(el.style.display!=='none') el.style.display='none'; return; }
  try{ svMpHud(); }catch(e){} SVMP.miniT-=dt||0.016; if(SVMP.miniT<=0){ SVMP.miniT=0.15; try{ svMpMini(); }catch(e){ console.warn('[Bunker] minimapa',e); SVMP.miniT=5; } } });

/* ---------------- salvar ---------------- */
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ if(d) d.mpins=SVMP.pins.slice(0,6); }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments); try{ SVMP.pins=Array.isArray(d&&d.mpins)?d.mpins.filter(q=>q&&isFinite(q.x)&&isFinite(q.z)).slice(0,6):[]; SVMP.base=null; }catch(e){} return r; }; }
CMDS.sv_mapa2={d:'sv_mapa2 · ganha um mapa turístico e abre na mão (vento: sv_mapa2 vento)',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } if(!svMpHave()) svBagAdd({id:'mapa',q:1}); SVMP.on=false; svMpOpen(); if(a[0]==='vento') SVMP.gustAt=0.8; cprint('ok'); }};
