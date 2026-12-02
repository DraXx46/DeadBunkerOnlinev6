/* ================= v9 · AL · MENUS IMERSIVOS E HUD AAA (Sobrevivência) =================
   Menus (inventário, fabricar, missões):
   · o fundo deixa o mundo aparecer desfocado (só em qualidade média para cima); o painel inclina um pouco seguindo o mouse
     (rotate com eixo, sem mexer no transform do svInvFit) e uma luz suave anda pelo painel
   · entrada animada (colunas sobem em sequência, espaços aparecem em cascata), espaços levantam ao passar o mouse,
     o item arrastado balança com a velocidade da mão e o espaço onde cai dá um "pulo"; item raro revelado brilha
   · barra de construção nova: ícone de cada peça, troca com pulo e som, entra deslizando
   HUD (body.svx-hud):
   · bússola no topo com rumo, pontos cardeais e marcadores (casa, pins do mapa, missão fixada, lugares descobertos com distância)
   · painel do corpo embaixo à esquerda (vida, fôlego, fome, sede, ferimentos) e habilidades do lado; painel da arma à direita
     com balas do pente; relógio embaixo da bússola; teclas em lista com tecla desenhada
   · "Pressione E" vira tecla desenhada; seta vermelha de onde veio o golpe; o HUD acompanha de leve o giro da câmera */
const SVX={mx:0,my:0,tx:0,ty:0,sx:0,sy:0,vx:0,vy:0,lyaw:null,lpit:null,comp:null,cx:null,mk:[],mkT:0,dmg:null,bT:0,bOn:false,gx:0,gy:0,gr:0,gvr:0};
const svxMenus=[['svinv','.sv2iw'],['svcraft','.sv3w'],['svmiss','.sv4w']];
function svxBlurOk(){ try{ const p=CFG.gPreset; return !(p==='muitobaixo'||p==='baixo'||POTATO); }catch(e){ return true; } }
v9Css(`body.svx-blur #svinv,body.svx-blur #svcraft,body.svx-blur #svmiss,body.svx-blur #svsk{background:radial-gradient(ellipse at center,rgba(12,14,17,.7),rgba(2,3,4,.9))!important;backdrop-filter:blur(6px) saturate(.6) brightness(.8)}
#svinv,#svcraft,#svmiss{perspective:1500px}
#svinv .sv2iw,#svcraft .sv3w,#svmiss .sv4w{position:relative;will-change:rotate,translate}
#svinv .sv2iw::after,#svcraft .sv3w::after,#svmiss .sv4w::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:radial-gradient(520px circle at var(--lx,50%) var(--ly,30%),rgba(255,236,200,.06),transparent 62%)}
.svx-in .sv2iw>*{animation:svxCol .42s cubic-bezier(.2,1,.3,1) backwards}.svx-in .sv2iw>*:nth-child(2){animation-delay:.05s}.svx-in .sv2iw>*:nth-child(3){animation-delay:.1s}.svx-in .sv2iw>*:nth-child(4){animation-delay:.14s}
@keyframes svxCol{from{opacity:0;transform:translateY(18px)}}
.svx-in .sv2sl{animation:svxCell .32s ease-out backwards}@keyframes svxCell{from{opacity:0;transform:scale(.86)}}
.svx-in .sv3c,.svx-in .sv4m{animation:svxCell .3s ease-out backwards}
#svcraft.svx-in .sv3w,#svmiss.svx-in .sv4w{animation:svxPan .38s cubic-bezier(.2,1,.3,1)}@keyframes svxPan{from{opacity:0;transform:translateY(16px) scale(.985)}}
#svinv .sv2sl.sv2it{transition:transform .14s ease-out,box-shadow .14s,border-color .14s}
#svinv .sv2sl.sv2it:hover{transform:translateY(-3px);border-color:rgba(255,236,200,.45);z-index:2}
#svinv .sv2sl.sv2it:hover::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.09) 50%,transparent 65%);background-size:250% 100%;animation:svxSheen .7s ease-out}
@keyframes svxSheen{from{background-position:130% 0}to{background-position:-60% 0}}
#svinv .sv2sl.svx-land{animation:svxLand .34s cubic-bezier(.2,1.8,.4,1)}@keyframes svxLand{30%{transform:scale(1.12) translateY(-2px);filter:brightness(1.5)}}
#svinv .sv2sl.sv2pop.svx-rare::before{content:"";position:absolute;inset:-30%;pointer-events:none;background:radial-gradient(circle,var(--svxc) 0,transparent 60%);opacity:0;animation:svxRare .9s ease-out}
@keyframes svxRare{20%{opacity:.75}to{opacity:0;transform:scale(1.4)}}
#svinvghost{transition:none;box-shadow:0 14px 28px rgba(0,0,0,.55),0 0 0 1px rgba(255,236,200,.2);border-radius:4px}
#svcraft .sv3c{transition:transform .14s ease-out,background .14s}#svcraft .sv3c:hover{transform:translateY(-3px)}
#svmiss .sv4m{transition:background .14s,padding-left .18s}#svmiss .sv4m:hover{padding-left:70px}
#svctx{animation:svxPop .16s ease-out;transform-origin:0 0}#svtip{animation:svxFade .14s ease-out}#svinfo>*{animation:svxPan .3s cubic-bezier(.2,1,.3,1)}
@keyframes svxPop{from{opacity:0;transform:scale(.92)}}@keyframes svxFade{from{opacity:0}}`);
function svxOpenMenu(){ for(const [id,sel] of svxMenus){ const el=document.getElementById(id); if(el) return [el,el.querySelector(sel)]; } return null; }
addEventListener('mousemove',e=>{ SVX.tx=e.clientX/innerWidth-0.5; SVX.ty=e.clientY/innerHeight-0.5; },true);
v9On('always',dt=>{ dt=Math.min(dt||0.016,0.1); document.body.classList.toggle('svx-blur',CUR==='surv'&&svxBlurOk());
  const k=Math.min(1,dt*7); SVX.mx+=(SVX.tx-SVX.mx)*k; SVX.my+=(SVX.ty-SVX.my)*k;
  for(const [id] of svxMenus){ const el=document.getElementById(id); if(el&&!el._svx){ el._svx=1; el.classList.add('svx-in'); setTimeout(()=>el.classList.remove('svx-in'),520); } }
  const m=svxOpenMenu(); if(m&&m[1]){ const P2=m[1], rx=-SVX.my*2.2, ry=SVX.mx*3, a=Math.hypot(rx,ry); P2.style.rotate=a>0.01?`${(rx/a).toFixed(3)} ${(ry/a).toFixed(3)} 0 ${a.toFixed(2)}deg`:'';
    P2.style.translate=`${(-SVX.mx*8).toFixed(1)}px ${(-SVX.my*5).toFixed(1)}px`; P2.style.setProperty('--lx',(50+SVX.mx*90).toFixed(1)+'%'); P2.style.setProperty('--ly',(30+SVX.my*80).toFixed(1)+'%'); }
  /* item arrastado: balança com a velocidade */
  const d=typeof SVI!=='undefined'&&SVI.drag; if(d&&d.g){ const x=parseFloat(d.g.style.left)||0, y=parseFloat(d.g.style.top)||0; if(SVX.gl!==d.g){ SVX.gl=d.g; SVX.gx=x; SVX.gy=y; SVX.gr=0; SVX.gvr=0; }
    const vx=(x-SVX.gx)/dt; SVX.gx=x; SVX.gy=y; const tr=Math.max(-28,Math.min(28,vx*0.025)); SVX.gvr+=((tr-SVX.gr)*160-SVX.gvr*14)*dt; SVX.gr+=SVX.gvr*dt;
    d.g.style.transform=`translate(-50%,-50%) rotate(${SVX.gr.toFixed(2)}deg) scale(1.1)`; } else SVX.gl=null; });
/* soltar: o espaço de destino dá um pulo */
{ const u0=svDragUp; svDragUp=function(e){ const on=SVI.drag&&SVI.drag.on; const r=u0.apply(this,arguments);
    if(on&&e) requestAnimationFrame(()=>{ try{ const t=document.elementFromPoint(e.clientX,e.clientY), c=t&&t.closest('#svinv .sv2sl'); if(c){ c.classList.remove('svx-land'); void c.offsetWidth; c.classList.add('svx-land'); } }catch(_){} }); return r; }; }
/* item raro revelado brilha na cor da raridade */
{ const c0=svCell; svCell=function(it){ let h=c0.apply(this,arguments); try{ if(it&&h.indexOf(' sv2pop')>0){ const r=svRar(it); if(r!=='comum'){ const col=SVRAR[r][0]; h=h.replace(' sv2pop',' sv2pop svx-rare').replace('style="','style="--svxc:'+col+';'); } } }catch(e){} return h; }; }

/* ---------------- barra de construção com ícones ---------------- */
const SVXBI={wall:'M4 6h16v12H4z M4 10h16 M4 14h16 M9 6v4 M15 6v4 M12 10v4 M7 14v4 M17 14v4',door:'M6 3h12v18H6z M15 12h.01 M9 6h6v4H9z',win:'M4 5h16v14H4z M12 5v14 M4 12h16',
  fence:'M5 20V7l2-2 2 2v13 M15 20V7l2-2 2 2v13 M3 10h18 M3 16h18',gate:'M4 20V6 M20 20V6 M4 8h16 M4 18h16 M4 8l16 10 M8 8v10 M12 8v10 M16 8v10',barr:'M3 18L21 7 M3 7l18 11 M2 20h20',
  roof:'M2 13L12 5l10 8 M5 11v8h14v-8',spike:'M4 20l3-14 3 14 M10 20l3-14 3 14 M16 20l2.5-11 2.5 11 M2 20h20',wire:'M2 12c3-4 5 4 8 0s5 4 8 0 3-1 4 0 M6 9l1 2-1 2 M14 9l1 2-1 2 M10 13l1 2-1 2',
  box:'M4 7h16v13H4z M4 7l3-3h10l3 3 M4 12h16 M10 12v3h4v-3',fire:'M12 3c1 3 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z M5 21h14',
  bed:'M3 18v-8 M3 14h18v4 M21 18v-4 M5 14v-3h5v3 M3 18v2 M21 18v2',demo:'M14 4l6 6-3 3-6-6z M11 9l-8 8 3 3 8-8 M5 4l2 3 M3 9l3 1'};
v9Css(`#svbuild{transition:opacity .2s}#svbuild.svx-bin .bb,#svbuild.svx-bin .bi,#svbuild.svx-bin .bk{animation:svxCol .38s cubic-bezier(.2,1,.3,1) backwards}#svbuild.svx-bin .bb:nth-child(3){animation-delay:.05s}
#svbuild .bs{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 6px 6px;transition:transform .15s,background .15s,border-color .15s;background:linear-gradient(180deg,rgba(18,18,20,.8),rgba(8,8,10,.78))}
#svbuild .bs svg{width:30px;height:30px;fill:none;stroke:#8a8070;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}#svbuild .bs b{margin-top:0}
#svbuild .bs.on{transform:translateY(-6px);box-shadow:0 8px 18px rgba(0,0,0,.5),0 0 14px rgba(201,162,74,.25)}#svbuild .bs.on svg{stroke:#f2d27a;filter:drop-shadow(0 0 4px rgba(242,210,122,.5))}
#svbuild .bs.svx-sel{animation:svxSel .34s cubic-bezier(.2,1.8,.4,1)}@keyframes svxSel{30%{transform:translateY(-9px) scale(1.12)}}
#svbuild .sv-bt{transition:background .15s,color .15s}#svbuild .bk{opacity:.75}`);
svBuildHud=function(){ let el=SVBM.hud; if(!el){ el=SVBM.hud=v9El('div',''); el.id='svbuild'; document.body.appendChild(el); }
  const on=SVBM.on&&CUR==='surv'; el.style.display=on?'':'none'; if(!on){ SVX.bOn=false; return; }
  if(!el._p){ el.innerHTML='<div class="bi"></div><div class="bb sv-btabs"></div><div class="bb sv-bcards"></div><div class="bk"></div>'; el._p=[...el.children]; }
  if(!SVX.bOn){ SVX.bOn=true; el.classList.remove('svx-bin'); void el.offsetWidth; el.classList.add('svx-bin'); clearTimeout(SVX.bT); SVX.bT=setTimeout(()=>el.classList.remove('svx-bin'),480); }
  const cur=SVBSLOT[SVBM.sel], gi=svBuildGrpOf(SVBM.sel), t=svHasTool(['martelo']); const [bi,tabs,cards,bk]=el._p;
  const set=(n,h)=>{ if(n._h!==h){ n._h=h; n.innerHTML=h; return true; } return false; };
  set(bi,SVBM.info||''); bi.style.display=SVBM.info?'':'none';
  set(tabs,SVBG.map((g,i)=>`<div class="sv-bt${i===gi?' on':''}"><i>${i+1}</i>${g.n}</div>`).join(''));
  const ch=set(cards,SVBG[gi].k.map(k=>`<div class="bs${k===cur?' on':''}" data-k="${k}"><svg viewBox="0 0 24 24"><path d="${SVXBI[k]||SVXBI.box}"/></svg><b>${SVBNM[k]}</b></div>`).join(''));
  if(ch||SVX.bSel!==cur){ if(SVX.bSel!=null&&SVX.bSel!==cur){ const c=cards.querySelector('.bs.on'); if(c){ c.classList.add('svx-sel'); } try{ svIS('menu'); }catch(e){} } SVX.bSel=cur; }
  set(bk,`clique: construir · 1-4: grupo (de novo: próxima peça) · roda: peça · R: girar · E: melhorar/consertar · B: sair${t?` · martelo ${Math.round(t.dur/SVIT.martelo.dur*100)}%`:''}`); };
v9On('frame',()=>{ if(CUR==='surv'&&SVBM.on&&SVX.bSel!==SVBSLOT[SVBM.sel]) svBuildHud(); });

/* ---------------- HUD ---------------- */
v9Css(`body.svx-hud #hpw{left:28px;bottom:26px;transform:none;width:290px;padding:8px 12px 9px;background:linear-gradient(90deg,rgba(8,9,10,.62),rgba(8,9,10,.28) 75%,transparent);border-left:2px solid rgba(232,220,192,.55)}
body.svx-hud #hpw b{font:700 26px/1 "Stardos Stencil",Impact,sans-serif}body.svx-hud #hpw .hpbar{height:8px;transform:none;border-color:rgba(235,229,212,.18)}
body.svx-hud .v9sprint{left:28px;margin-left:0;bottom:18px;width:316px;height:3px;background:rgba(0,0,0,.4)}body.svx-hud .v9sprint i{background:linear-gradient(90deg,#9aa8a0,#e8f0e8)}
body.svx-hud #svneeds{left:28px;bottom:84px;transform:none;flex-direction:row;gap:14px;padding:5px 12px;background:linear-gradient(90deg,rgba(8,9,10,.5),transparent);border-left:2px solid rgba(232,220,192,.3)}
body.svx-hud #svneeds .r span{width:auto;text-align:left;font-size:10px;letter-spacing:.16em;color:#a89a80}body.svx-hud #svneeds .b{width:96px;height:4px}
body.svx-hud #svwound{left:28px;bottom:112px;transform:none}
body.svx-hud #bl{left:360px;bottom:22px}body.svx-hud #abhud .abs{width:50px;height:50px;background:rgba(8,9,10,.55)}body.svx-hud #abhud .abs.u{width:54px;height:54px}
body.svx-hud #svznote{bottom:140px}
body.svx-hud #br{right:26px;bottom:22px;padding:8px 14px 10px 34px;background:linear-gradient(270deg,rgba(8,9,10,.62),rgba(8,9,10,.25) 70%,transparent);border-right:2px solid rgba(232,220,192,.55)}
body.svx-hud #wname{font:12px "Special Elite",monospace;letter-spacing:.16em;text-transform:uppercase;color:#c8bba6}body.svx-hud #ammo b{font:700 40px/1 "Stardos Stencil",Impact,sans-serif}
body.svx-hud #res{font-size:16px;color:#8a7e6a}body.svx-hud #pts{font-size:22px;margin-bottom:4px}body.svx-hud #dx{font-size:12px;margin:-2px 0 6px}
#svx-pips{display:flex;gap:2px;justify-content:flex-end;margin-top:5px;height:9px;max-width:230px;flex-wrap:wrap-reverse}#svx-pips i{width:3px;height:9px;background:#e8dcc0;box-shadow:0 0 3px rgba(232,220,192,.4)}#svx-pips i.o{background:rgba(255,255,255,.12);box-shadow:none}
#svx-pips.sv-low i:not(.o){background:#e8743a}#svx-pips .svx-dur{width:120px;height:4px;background:rgba(255,255,255,.12);margin-top:3px}#svx-pips .svx-dur em{display:block;height:100%;background:#d0a070}
body:not(.svx-hud) #svx-pips{display:none}
body.svx-hud #svclock{top:60px;background:none;border:none;padding:0;font-size:11px;letter-spacing:.2em;color:#c8bba6;text-shadow:0 1px 3px #000}
#svx-comp{position:fixed;left:50%;top:8px;width:520px;height:48px;margin-left:-260px;z-index:12;pointer-events:none;-webkit-mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent);mask:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent)}
body.svx-hud #svhint{display:grid;grid-template-columns:auto auto;gap:3px 14px;padding:7px 10px;font-size:11px;background:linear-gradient(270deg,rgba(8,9,10,.55),rgba(8,9,10,.2));border:none;border-right:2px solid rgba(232,220,192,.35);transition:opacity 1.2s}
body.svx-hud #svhint span{display:flex;align-items:center;gap:6px;color:#b8ab92;white-space:nowrap}body.svx-hud #svhint.svx-dim{opacity:.45}
.svx-k{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border:1px solid rgba(232,220,192,.55);border-bottom-width:2px;border-radius:3px;font:700 11px/1 "Stardos Stencil",Impact,sans-serif;color:#f2e6c8;background:rgba(20,20,22,.75)}
body.svx-hud #prompt{top:58%;font:14px "Special Elite",monospace;letter-spacing:.04em}body.svx-hud #prompt .svx-k{min-width:26px;height:26px;font-size:14px;margin-right:8px;vertical-align:middle;box-shadow:0 0 12px rgba(242,210,122,.25)}
body.svx-hud #prompt .svx-k.svx-hold{border-radius:50%;border-color:#f2d27a}
#svx-dmg{position:fixed;inset:0;pointer-events:none;z-index:8}#svx-dmg i{position:absolute;left:50%;top:50%;width:0;height:0}
#svx-dmg i::before{content:"";position:absolute;left:-90px;top:-34vh;width:180px;height:46px;background:radial-gradient(ellipse at 50% 0,rgba(220,30,20,.85),rgba(160,10,10,.35) 45%,transparent 70%);filter:blur(2px);animation:svxDmg 1.2s ease-out forwards}
@keyframes svxDmg{from{opacity:1}to{opacity:0}}
body.svx-hud #hpw,body.svx-hud #br,body.svx-hud #svneeds,body.svx-hud #svwound,body.svx-hud #bl,body.svx-hud .v9sprint,body.svx-hud #svx-comp,body.svx-hud #svclock,body.svx-hud #sv-trk,body.svx-hud #svhint{translate:var(--svx-x,0) var(--svx-y,0)}`);
function svxHudOn(){ return CUR==='surv'&&(G.state==='playing'||G.state==='paused')&&!(typeof SVCAR!=='undefined'&&SVCAR.drive); }
/* teclas com tecla desenhada */
v9On('always',()=>{ const h=document.getElementById('svhint'); if(!h||CUR!=='surv') return; if(h._sv===7||(h._sv>=5&&h._sv<8&&!h._svx)){ h._sv=8; h._svx=1;
    const L=[['M','mapa'],['Tab','mochila'],['K','fabricar'],['J','missões'],['U','habilidades'],['B','construir'],['Q','roda'],['O','câmera']];
    h.innerHTML=L.map(([k,n])=>`<span><i class="svx-k">${k}</i>${n}</span>`).join(''); SVX.hT=performance.now(); }
  if(SVX.hT) h.classList.toggle('svx-dim',performance.now()-SVX.hT>30000); });
/* "Pressione E" → tecla */
{ const s0=setPrompt; setPrompt=function(txt){ const r=s0.apply(this,arguments); try{ const el=$('#prompt'); if(CUR==='surv'&&!PAD.active&&!isTouch&&el&&el._k&&el._svx!==el._k){ el._svx=el._k; const t=String(txt||'');
      if(/(Pressione|Segure) E/.test(t)){ const esc=t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
        el.innerHTML=esc.replace(/^(Pressione|Segure) E( para)?\s*/,(m,a)=>`<i class="svx-k${a==='Segure'?' svx-hold':''}">E</i>${a==='Segure'?'segure · ':''}`).replace(/(Pressione|Segure) E( para)?/g,(m,a)=>`<i class="svx-k${a==='Segure'?' svx-hold':''}" style="min-width:20px;height:20px;font-size:11px;margin:0 4px">E</i>${a==='Segure'?'segure':''}`); } } }catch(e){} return r; }; }
/* seta de dano */
{ const h0=hurtPlayer; hurtPlayer=function(amt,z){ const hp=P.hp; const r=h0.apply(this,arguments); try{ if(CUR==='surv'&&z&&z.pos&&P.hp<hp) svxDmgDir(z.pos.x,z.pos.z); }catch(e){} return r; }; }
function svxDmgDir(x,z){ let el=SVX.dmg; if(!el||!el.isConnected){ el=SVX.dmg=v9El('div',''); el.id='svx-dmg'; document.body.appendChild(el); }
  const b=Math.atan2(x-P.pos.x,-(z-P.pos.z)), rel=b-(-P.yaw); const a=document.createElement('i'); a.style.transform=`rotate(${(rel*180/Math.PI).toFixed(1)}deg)`; el.appendChild(a); setTimeout(()=>a.remove(),1300); while(el.children.length>4) el.firstChild.remove(); }
/* balas do pente e durabilidade da arma branca */
v9On('frame',()=>{ if(!svxHudOn()) return; const br=$('#br'); if(!br) return; let p=document.getElementById('svx-pips'); if(!p){ p=v9El('div',''); p.id='svx-pips'; const am=$('#ammo'); if(am&&am.parentNode) am.parentNode.insertBefore(p,am.nextSibling); else return; }
  let h=''; const s=typeof curSlot==='function'?curSlot():null; const fists=typeof SVH!=='undefined'&&SVH.fists, un=typeof svUnarmed==='function'&&svUnarmed();
  if((Wp.knifeOut||un||fists)&&typeof SVB!=='undefined'&&SVB.melee&&SVMEL[SVB.melee.id]&&!fists){ const k=Math.max(0,SVB.melee.dur/SVMEL[SVB.melee.id].dur); h=`<div class="svx-dur"><em style="width:${(k*100).toFixed(0)}%"></em></div>`; }
  else if(s&&!Wp.knifeOut&&!un&&!fists){ const W=WEAPONS[s.id]||{}, mx=W.mag|0; if(s.kn===false&&CUR==='surv'){ h=''; } else if(mx>0&&mx<=60){ const n=Math.max(0,s.mag|0); for(let i=0;i<mx;i++) h+=i<n?'<i></i>':'<i class="o"></i>'; p.classList.toggle('sv-low',n<=Math.ceil(mx*0.25)); } }
  if(p._h!==h){ p._h=h; p.innerHTML=h; } });
/* bússola */
const SVXDIR=[[0,'N'],[45,'NE'],[90,'L'],[135,'SE'],[180,'S'],[225,'SO'],[270,'O'],[315,'NO']];
function svxMarkers(){ const M=[]; const add=(x,z,c,g,lab)=>M.push({x,z,c,g,lab});
  try{ const hb=SV.spawn&&SV.spawn.home; if(hb) add(((hb.x0+hb.x1)/2+0.5+SV.OX)*S,((hb.z0+hb.z1)/2+0.5)*S,'#e8dcc0','⌂'); }catch(e){}
  try{ if(typeof SVMP!=='undefined'&&SVMP.pins&&svMpHave()) for(const q of SVMP.pins) add(q.x,q.z,'#e0503a','▼'); }catch(e){}
  try{ const m=SVMS.st.pin&&svMsBy(SVMS.st.pin); if(m&&!SVMS.st.done[m.id]) m.o.forEach((o,i)=>{ if(o.t==='vis'&&!SVMS.st.p[m.id+':'+i]){ const b=svMsBld(o.b); if(b) add(((b.x0+b.x1)/2+0.5+SV.OX)*S,((b.z0+b.z1)/2+0.5)*S,'#f2d27a','◆'); } }); }catch(e){}
  try{ if(SVSK.seen) for(const i of SVSK.seen){ const b=SV.bld[i]; if(!b) continue; const I=(typeof SVMPI!=='undefined'&&SVMPI[b.type])||['#8a7a5a','•']; const x=((b.x0+b.x1)/2+0.5+SV.OX)*S, z=((b.z0+b.z1)/2+0.5)*S;
    if(Math.hypot(x-P.pos.x,z-P.pos.z)<260) add(x,z,I[0],I[1],1); } }catch(e){}
  return M; }
function svxCompass(){ let cv=SVX.comp; if(!cv||!cv.isConnected){ cv=SVX.comp=v9El('canvas',''); cv.id='svx-comp'; cv.width=1040; cv.height=96; document.body.appendChild(cv); SVX.cx=cv.getContext('2d'); }
  const on=svxHudOn()&&!(typeof SVSK!=='undefined'&&SVSK.open); cv.style.display=on?'':'none'; if(!on) return; const c=SVX.cx, W=1040, H=96, ppd=W/150; let hd=((-P.yaw*180/Math.PI)%360+360)%360;
  c.clearRect(0,0,W,H); c.fillStyle='rgba(8,9,10,.38)'; c.fillRect(0,14,W,40); c.strokeStyle='rgba(232,220,192,.25)'; c.lineWidth=1; c.beginPath(); c.moveTo(0,14.5); c.lineTo(W,14.5); c.moveTo(0,53.5); c.lineTo(W,53.5); c.stroke();
  c.textAlign='center'; c.textBaseline='middle';
  for(let d=Math.floor((hd-80)/5)*5;d<=hd+80;d+=5){ const x=W/2+(d-hd)*ppd, dd=(d%360+360)%360, card=SVXDIR.find(q=>q[0]===dd);
    if(card){ c.fillStyle=dd===0?'#e0503a':'#f2e6c8'; c.font=`700 ${dd%90===0?34:27}px "Stardos Stencil",Impact,sans-serif`; c.fillText(card[1],x,35); }
    else if(dd%15===0){ c.fillStyle='rgba(200,187,166,.7)'; c.font='20px "Special Elite",monospace'; c.fillText(dd,x,35); }
    else { c.strokeStyle='rgba(232,220,192,.45)'; c.beginPath(); c.moveTo(x,20); c.lineTo(x,dd%5===0?27:24); c.moveTo(x,48); c.lineTo(x,42); c.stroke(); } }
  /* marcadores */
  SVX.mkT-=1; if(SVX.mkT<=0){ SVX.mkT=20; SVX.mk=svxMarkers(); }
  for(const m of SVX.mk){ const dx=m.x-P.pos.x, dz=m.z-P.pos.z, dist=Math.hypot(dx,dz); if(dist<6) continue; let rel=Math.atan2(dx,-dz)*180/Math.PI-hd; rel=((rel+540)%360)-180; if(Math.abs(rel)>72) continue;
    const x=W/2+rel*ppd; c.globalAlpha=m.lab?Math.max(0.35,1-dist/260):1; c.fillStyle='rgba(8,9,10,.75)'; c.beginPath(); c.arc(x,34,17,0,7); c.fill(); c.strokeStyle=m.c; c.lineWidth=2.5; c.stroke(); c.fillStyle=m.c; c.font='bold 21px sans-serif'; c.fillText(m.g,x,35);
    if(Math.abs(x-W/2)>44){ c.font='18px "Special Elite",monospace'; c.fillStyle='rgba(232,220,192,.9)'; c.fillText(dist<1000?Math.round(dist)+' m':(dist/1000).toFixed(1).replace('.',',')+' km',x,74); } c.globalAlpha=1; }
  /* centro */
  c.fillStyle='#f2d27a'; c.beginPath(); c.moveTo(W/2-7,6); c.lineTo(W/2+7,6); c.lineTo(W/2,15); c.closePath(); c.fill(); c.fillStyle='rgba(8,9,10,.7)'; c.fillRect(W/2-34,56,68,28);
  c.fillStyle='#f2e6c8'; c.font='21px "Special Elite",monospace'; c.fillText(String(Math.round(hd)%360).padStart(3,'0'),W/2,71); }
/* o HUD acompanha de leve o giro e o passo */
v9On('always',dt=>{ dt=Math.min(dt||0.016,0.1); const on=svxHudOn(); document.body.classList.toggle('svx-hud',on); if(!on){ if(SVX.comp) SVX.comp.style.display='none'; return; }
  try{ svxCompass(); }catch(e){}
  if(SVX.lyaw==null){ SVX.lyaw=P.yaw; SVX.lpit=P.pitch; } let dy=P.yaw-SVX.lyaw; if(dy>Math.PI) dy-=2*Math.PI; if(dy<-Math.PI) dy+=2*Math.PI; const dp=P.pitch-SVX.lpit; SVX.lyaw=P.yaw; SVX.lpit=P.pitch;
  const menu=(typeof SVI!=='undefined'&&SVI.open)||SVCR.open||SVMS.open||SVSK.open; const tx=menu?0:Math.max(-9,Math.min(9,dy/dt*3.2)), ty=menu?0:Math.max(-7,Math.min(7,-dp/dt*2.6))+Math.sin(G.t*8.6)*1.1*Math.min(1,(P.moveAmt||0));
  SVX.vx+=((tx-SVX.sx)*90-SVX.vx*16)*dt; SVX.sx+=SVX.vx*dt; SVX.vy+=((ty-SVX.sy)*90-SVX.vy*16)*dt; SVX.sy+=SVX.vy*dt;
  const bs=document.body.style; bs.setProperty('--svx-x',SVX.sx.toFixed(1)+'px'); bs.setProperty('--svx-y',SVX.sy.toFixed(1)+'px'); });
v9On('always',()=>{ if(CUR!=='surv'&&document.body.classList.contains('svx-hud')) document.body.classList.remove('svx-hud'); });
