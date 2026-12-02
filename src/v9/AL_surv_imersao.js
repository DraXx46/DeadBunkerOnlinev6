/* ================= v9 · AL · MENUS IMERSIVOS E HUD AAA (Sobrevivência) =================
   Menus (inventário, fabricar, missões):
   · o fundo deixa o mundo aparecer desfocado (só em qualidade média para cima); o painel inclina um pouco seguindo o mouse
     (rotate com eixo, sem mexer no transform do svInvFit) e uma luz suave anda pelo painel
   · entrada animada (colunas sobem em sequência, espaços aparecem em cascata), espaços levantam ao passar o mouse,
     o item arrastado balança com a velocidade da mão e o espaço onde cai dá um "pulo"; item raro revelado brilha
   · barra de construção nova: ícone de cada peça, troca com pulo e som, entra deslizando
   HUD (body.svx-hud): refeito no estilo Arc Raiders (veja a seção HUD mais abaixo)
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

/* ---------------- HUD estilo Arc Raiders (sem escudo) ----------------
   · embaixo à esquerda: nome do Sargento com o nível, barra de vida em segmentos (rastro branco do dano, pisca no vermelho com pouca vida),
     fôlego fino embaixo (só aparece quando gasta) e chips de estado em cima (fome, sede, sangrando, infectado, peso)
   · embaixo à direita: teclas do momento (punhos, lanterna com bateria), atalhos rápidos da roda com quantidade, cartão da arma na mão
     (número do espaço, nome, balas com 3 dígitos e reserva, desenho da arma, estado) e as outras armas em cartões menores
   · reage: o cartão da arma entra deslizando na troca, o número de balas dá um tranco a cada tiro, a vida treme ao levar dano,
     o HUD inteiro acompanha o giro da câmera e o passo, e esmaece quando nada acontece (volta na hora quando algo muda)
   · bússola fina no topo (some ao pausar), relógio embaixo dela, seta de dano, "Pressione E" com tecla desenhada */
v9Css(`body.svx-hud #hpw,body.svx-hud #br,body.svx-hud #svneeds,body.svx-hud #svwound,body.svx-hud .v9sprint,body.svx-hud #svx-pips{display:none!important}
#svh{position:fixed;inset:0;pointer-events:none;z-index:12;font-family:"Rajdhani","Barlow Condensed","Arial Narrow",system-ui,sans-serif;color:#eef3f1;--hc:#e9f4f1;--ac:#62d2c6;--dim:rgba(233,244,241,.55);--bg:rgba(10,13,14,.55)}
#svh[hidden]{display:none}
#svh .svh-l,#svh .svh-r{position:absolute;bottom:24px;translate:var(--svx-x,0) var(--svx-y,0);transition:opacity .6s ease}
#svh .svh-l{left:26px;width:300px}#svh .svh-r{right:26px;width:300px;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
#svh.svh-idle .svh-l,#svh.svh-idle .svh-r{opacity:.62}#svh.svh-ads .svh-l,#svh.svh-ads .svh-r{opacity:.78}
#svh .svh-st{display:flex;gap:5px;margin-bottom:7px;min-height:22px;flex-wrap:wrap}
#svh .svh-c{display:flex;align-items:center;gap:5px;height:22px;padding:0 7px 0 5px;background:var(--bg);border:1px solid rgba(233,244,241,.14);font:600 11px/1 inherit;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);animation:svhIn .3s ease-out}
#svh .svh-c svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#svh .svh-c em{display:block;width:34px;height:3px;background:rgba(255,255,255,.12)}#svh .svh-c em i{display:block;height:100%;background:var(--hc)}
#svh .svh-c.lo{color:#f0a060;border-color:rgba(240,160,96,.4)}#svh .svh-c.lo em i{background:#f0a060}
#svh .svh-c.bad{color:#ff5a46;border-color:rgba(255,90,70,.5);animation:svhBlink 1.1s infinite}#svh .svh-c.inf{color:#a8e070;border-color:rgba(168,224,112,.45)}
@keyframes svhBlink{50%{opacity:.45}}@keyframes svhIn{from{opacity:0;transform:translateY(5px)}}
#svh .svh-me{position:relative;padding:7px 10px 9px 12px;background:linear-gradient(90deg,rgba(10,13,14,.62),rgba(10,13,14,.18) 85%,transparent);border-left:2px solid var(--ac)}
#svh .svh-me.hit{animation:svhHit .32s ease-out}@keyframes svhHit{20%{transform:translateX(-5px)}45%{transform:translateX(4px)}70%{transform:translateX(-2px)}}
#svh .svh-nm{display:flex;align-items:center;gap:7px;font:700 14px/1 inherit;letter-spacing:.14em;text-transform:uppercase;margin-bottom:6px}
#svh .svh-nm i{width:7px;height:7px;border-radius:50%;background:var(--ac);box-shadow:0 0 6px var(--ac)}#svh .svh-nm small{font:600 11px/1 inherit;letter-spacing:.14em;color:var(--dim)}
#svh .svh-nm b{margin-left:auto;font:700 18px/1 inherit;letter-spacing:.04em;font-variant-numeric:tabular-nums}
#svh .svh-hp{position:relative;height:9px;background:rgba(255,255,255,.1);overflow:hidden}
#svh .svh-hp i{position:absolute;left:0;top:0;bottom:0}#svh .svh-hp .g{background:rgba(255,255,255,.75);transition:width .5s ease .35s}
#svh .svh-hp .f{background:linear-gradient(90deg,#cfe9e4,var(--hc));box-shadow:0 0 8px rgba(200,240,232,.35);transition:width .12s}
#svh .svh-hp .s{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),rgba(8,10,11,.85) calc(10% - 2px) 10%)}
#svh .svh-me.low .svh-hp .f{background:linear-gradient(90deg,#b8241a,#ff5a46);box-shadow:0 0 10px rgba(255,70,50,.6);animation:svhBlink .9s infinite}#svh .svh-me.low{border-left-color:#ff5a46}
#svh .svh-me.bleed .svh-hp .f{background:linear-gradient(90deg,#cfe9e4 0,var(--hc) 70%,#ff7a66)}
#svh .svh-sp{height:3px;margin-top:4px;background:rgba(255,255,255,.08);opacity:0;transition:opacity .4s}#svh .svh-sp.on{opacity:1}#svh .svh-sp i{display:block;height:100%;background:#d8e4e0}#svh .svh-sp.lo i{background:#f0a060}
#svh .svh-keys{display:flex;flex-direction:column;align-items:flex-end;gap:4px;margin-bottom:2px}
#svh .svh-kr{display:flex;align-items:center;gap:7px;font:700 12px/1 inherit;letter-spacing:.14em;text-transform:uppercase;color:var(--dim)}#svh .svh-kr.on{color:var(--hc)}
#svh .svh-kr small{font:600 11px/1 inherit;color:var(--dim);letter-spacing:.08em}
#svh .svh-k{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 3px;box-sizing:border-box;background:rgba(233,244,241,.92);color:#0d1112;font:800 11px/1 inherit;border-radius:2px}
#svh .svh-qu{display:flex;gap:5px}
#svh .svh-q{position:relative;width:46px;height:46px;background:var(--bg);border:1px solid rgba(233,244,241,.22);display:flex;align-items:center;justify-content:center}
#svh .svh-q .ic{width:34px;height:34px;opacity:.95}#svh .svh-q .ic svg,#svh .svh-q .ic img{width:100%;height:100%}
#svh .svh-q b{position:absolute;left:3px;top:2px;font:700 11px/1 inherit;color:var(--hc)}#svh .svh-q.off{opacity:.35}#svh .svh-q.off .ic{filter:grayscale(1)}
#svh .svh-q.use{animation:svhUse .4s ease-out}@keyframes svhUse{30%{transform:scale(1.15);border-color:var(--hc)}}
#svh .svh-w{position:relative;box-sizing:border-box;width:300px;background:var(--bg);border:1px solid rgba(233,244,241,.18);transition:transform .25s cubic-bezier(.2,1.2,.4,1),opacity .25s}
#svh .svh-w .n{position:absolute;left:0;top:0;min-width:20px;height:20px;padding:0 4px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font:800 12px/1 inherit;background:rgba(233,244,241,.18);color:var(--hc)}
#svh .svh-w .nm{position:absolute;right:9px;top:5px;font:700 13px/1 inherit;letter-spacing:.16em;text-transform:uppercase;color:var(--dim);max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#svh .svh-w.cur{height:96px;border:2px solid rgba(240,246,244,.92);box-shadow:0 0 0 1px rgba(0,0,0,.4),0 8px 24px rgba(0,0,0,.35)}
#svh .svh-w.cur .n{background:var(--hc);color:#0d1112}#svh .svh-w.cur .nm{color:var(--hc)}
#svh .svh-w .am{position:absolute;left:12px;bottom:9px;display:flex;align-items:baseline;gap:6px;font-variant-numeric:tabular-nums}
#svh .svh-w .am b{font:700 40px/.9 inherit;letter-spacing:.02em;display:inline-block;transform-origin:left bottom}#svh .svh-w .am span{font:600 17px/1 inherit;color:var(--dim)}
#svh .svh-w .am b.kick{animation:svhKick .14s ease-out}@keyframes svhKick{30%{transform:scale(1.12) translateY(-2px);color:#fff}}
#svh .svh-w.lo .am b{color:#f0a060}#svh .svh-w.zero .am b{color:#ff5a46}
#svh .svh-w .ic{position:absolute;right:8px;bottom:6px;width:150px;height:62px;opacity:.9;display:flex;align-items:center;justify-content:flex-end}#svh .svh-w .ic svg,#svh .svh-w .ic img{height:100%;width:auto;max-width:100%;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
#svh .svh-w .du{position:absolute;left:12px;right:12px;bottom:4px;height:2px;background:rgba(255,255,255,.1)}#svh .svh-w .du i{display:block;height:100%;background:var(--dim)}#svh .svh-w .du.lo i{background:#f0a060}
#svh .svh-w .rl{position:absolute;left:12px;top:30px;font:700 11px/1 inherit;letter-spacing:.2em;color:#f0c060;animation:svhBlink .7s infinite}
#svh .svh-w.oth{height:30px;opacity:.75}#svh .svh-w.oth .nm{top:9px;font-size:12px}#svh .svh-w.oth .am{left:30px;bottom:7px}#svh .svh-w.oth .am b{font-size:15px}#svh .svh-w.oth .am span{font-size:12px}
#svh .svh-w.oth .ic{right:auto;left:auto;width:0;display:none}
#svh .svh-w.sw{animation:svhSw .32s cubic-bezier(.2,1.2,.4,1)}@keyframes svhSw{from{opacity:0;transform:translateX(26px)}}
#svh .svh-w.cur.ammo{animation:svhNudge .12s ease-out}@keyframes svhNudge{40%{transform:translateX(3px)}}
body.svx-hud #bl{left:auto;right:340px;bottom:22px;translate:var(--svx-x,0) var(--svx-y,0)}body.svx-hud #abhud .abs{width:46px;height:46px;background:rgba(10,13,14,.55)}body.svx-hud #abhud .abs.u{width:50px;height:50px}
body.svx-hud #svznote{bottom:150px}body.svx-hud #sv-xpf{bottom:auto;top:46%;right:26px}body.svx-hud #sv-xpb{bottom:auto;top:calc(46% - 14px);right:26px}
body.svx-hud #svclock{top:50px;background:none;border:none;padding:0;font:600 12px/1 "Rajdhani","Barlow Condensed",system-ui,sans-serif;letter-spacing:.26em;color:rgba(233,244,241,.8);text-shadow:0 1px 3px #000;translate:var(--svx-x,0) var(--svx-y,0)}
#svx-comp{position:fixed;left:50%;top:6px;width:560px;height:42px;margin-left:-280px;z-index:12;pointer-events:none;-webkit-mask:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);translate:var(--svx-x,0) var(--svx-y,0)}
body.svx-hud #svhint{display:grid;grid-template-columns:auto auto;gap:3px 14px;padding:7px 10px;font:600 12px "Rajdhani","Barlow Condensed",system-ui,sans-serif;letter-spacing:.08em;background:linear-gradient(270deg,rgba(10,13,14,.55),rgba(10,13,14,.15));border:none;border-right:2px solid rgba(233,244,241,.35);transition:opacity 1.2s;translate:var(--svx-x,0) var(--svx-y,0)}
body.svx-hud #svhint span{display:flex;align-items:center;gap:6px;color:rgba(233,244,241,.7);white-space:nowrap;text-transform:uppercase}body.svx-hud #svhint.svx-dim{opacity:.35}
.svx-k{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:2px;font:800 11px/1 "Rajdhani","Barlow Condensed",system-ui,sans-serif;color:#0d1112;background:rgba(233,244,241,.92)}
body.svx-hud #prompt{top:58%;font:600 16px "Rajdhani","Barlow Condensed",system-ui,sans-serif;letter-spacing:.06em}body.svx-hud #prompt .svx-k{min-width:26px;height:26px;font-size:15px;margin-right:8px;vertical-align:middle;box-shadow:0 0 12px rgba(220,240,236,.25)}
body.svx-hud #prompt .svx-k.svx-hold{border-radius:50%;box-shadow:0 0 0 2px rgba(233,244,241,.45)}
body.svx-hud #sv-trk{translate:var(--svx-x,0) var(--svx-y,0)}
#svx-dmg{position:fixed;inset:0;pointer-events:none;z-index:8}#svx-dmg i{position:absolute;left:50%;top:50%;width:0;height:0}
#svx-dmg i::before{content:"";position:absolute;left:-90px;top:-34vh;width:180px;height:46px;background:radial-gradient(ellipse at 50% 0,rgba(220,30,20,.85),rgba(160,10,10,.35) 45%,transparent 70%);filter:blur(2px);animation:svxDmg 1.2s ease-out forwards}
@keyframes svxDmg{from{opacity:1}to{opacity:0}}
@media (max-width:900px){#svh .svh-l,#svh .svh-r{width:230px}#svh .svh-w{width:230px}#svh .svh-w .ic{width:100px}#svx-comp{width:380px;margin-left:-190px}body.svx-hud #bl{right:270px}}`);
function svxHudOn(){ return CUR==='surv'&&(G.state==='playing'||G.state==='paused')&&!(typeof SVCAR!=='undefined'&&SVCAR.drive); }
/* teclas com tecla desenhada (canto de cima) */
v9On('always',()=>{ const h=document.getElementById('svhint'); if(!h||CUR!=='surv') return; if(h._sv===7||(h._sv>=5&&h._sv<8&&!h._svx)){ h._sv=8; h._svx=1;
    const K=c=>{ try{ return typeof kbName==='function'?kbName(kbCur(c)):c.replace(/^Key/,''); }catch(e){ return c.replace(/^Key/,''); } };
    const L=[['KeyM','mapa'],['Tab','mochila'],['KeyK','fabricar'],['KeyJ','missões'],['KeyU','habilidades'],['KeyB','construir'],['KeyQ','roda'],['KeyO','câmera']];
    h.innerHTML=L.map(([k,n])=>`<span><i class="svx-k">${K(k)}</i>${n}</span>`).join(''); SVX.hT=performance.now(); }
  if(SVX.hT) h.classList.toggle('svx-dim',performance.now()-SVX.hT>30000); });
/* "Pressione E" → tecla */
{ const s0=setPrompt; setPrompt=function(txt){ const r=s0.apply(this,arguments); try{ const el=$('#prompt'); if(CUR==='surv'&&!PAD.active&&!isTouch&&el&&el._k&&el._svx!==el._k){ el._svx=el._k; const t=String(txt||'');
      if(/(Pressione|Segure) E/.test(t)){ const esc=t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
        el.innerHTML=esc.replace(/^(Pressione|Segure) E( para)?\s*/,(m,a)=>`<i class="svx-k${a==='Segure'?' svx-hold':''}">E</i>${a==='Segure'?'segure · ':''}`).replace(/(Pressione|Segure) E( para)?/g,(m,a)=>`<i class="svx-k${a==='Segure'?' svx-hold':''}" style="min-width:20px;height:20px;font-size:11px;margin:0 4px">E</i>${a==='Segure'?'segure':''}`); } } }catch(e){} return r; }; }
/* seta de dano + o painel da vida treme */
{ const h0=hurtPlayer; hurtPlayer=function(amt,z){ const hp=P.hp; const r=h0.apply(this,arguments); try{ if(CUR==='surv'&&P.hp<hp){ SVX.hitT=performance.now(); if(z&&z.pos) svxDmgDir(z.pos.x,z.pos.z); } }catch(e){} return r; }; }
function svxDmgDir(x,z){ let el=SVX.dmg; if(!el||!el.isConnected){ el=SVX.dmg=v9El('div',''); el.id='svx-dmg'; document.body.appendChild(el); }
  const b=Math.atan2(x-P.pos.x,-(z-P.pos.z)), rel=b-(-P.yaw); const a=document.createElement('i'); a.style.transform=`rotate(${(rel*180/Math.PI).toFixed(1)}deg)`; el.appendChild(a); setTimeout(()=>a.remove(),1300); while(el.children.length>4) el.firstChild.remove(); }
/* o tiro dá o tranco no número de balas */
v9On('fire',()=>{ if(CUR==='surv') SVX.fireN=(SVX.fireN|0)+1; });

/* ---------------- montagem do HUD ---------------- */
const SVXI={fome:'M6 3v8a3 3 0 006 0V3 M9 3v18 M17 3c-2 2-2 6 0 8v10',sede:'M12 3c3 4 6 7.5 6 11a6 6 0 01-12 0c0-3.5 3-7 6-11z',sang:'M12 3c3 4 6 7.5 6 11a6 6 0 01-12 0c0-3.5 3-7 6-11z M9 14h6',
  inf:'M12 8a4 4 0 100 8 4 4 0 000-8z M12 2v4 M12 18v4 M2 12h4 M18 12h4 M5 5l3 3 M16 16l3 3 M19 5l-3 3 M8 16l-3 3',peso:'M8 7a4 4 0 018 0 M5 7h14l2 14H3z',luz:'M9 3h6l-1 6h-4z M10 9h4v12h-4z'};
function svxPad3(n){ n=Math.max(0,n|0); return n>999?String(n):String(n).padStart(3,'0'); }
function svxEsc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function svxKeyName(c){ try{ return kbName(kbCur(c)); }catch(e){ return c.replace(/^Key|^Digit/,''); } }
function svxHudEl(){ let el=SVX.hud; if(el&&el.isConnected) return el; el=SVX.hud=v9El('div',''); el.id='svh';
  el.innerHTML=`<div class="svh-l"><div class="svh-st"></div><div class="svh-me"><div class="svh-nm"><i></i><span>Moreira</span><small></small><b></b></div><div class="svh-hp"><i class="g"></i><i class="f"></i><i class="s"></i></div><div class="svh-sp"><i></i></div></div></div>
    <div class="svh-r"><div class="svh-keys"></div><div class="svh-qu"></div><div class="svh-ws"></div></div>`;
  document.body.appendChild(el); SVX.hp={g:1,f:1}; return el; }
function svxSet(n,h){ if(n._h!==h){ n._h=h; n.innerHTML=h; return true; } return false; }
function svxChips(){ const C=[];
  try{ const f=SVN.fome, s=SVN.sede; if(f<60) C.push(['fome','Fome',f/100,f<20?'bad':f<35?'lo':'']); if(s<60) C.push(['sede','Sede',s/100,s<20?'bad':s<35?'lo':'']); }catch(e){}
  try{ const a=SVW.wounds.filter(k=>k==='arr').length, m=SVW.wounds.filter(k=>k==='mor').length; if(a||m) C.push(['sang','Sangrando'+(m+a>1?' ×'+(m+a):''),null,'bad']);
    if(SVW.infected&&SVW.inf>=15) C.push(['inf','Infectado '+Math.round(SVW.inf)+'%',null,'inf']); }catch(e){}
  try{ if(SVKG.r>0.85) C.push(['peso','Peso',Math.min(1,SVKG.r),SVKG.r>1?'bad':'lo']); }catch(e){}
  return C.map(([ic,t,v,cl])=>`<div class="svh-c ${cl}"><svg viewBox="0 0 24 24"><path d="${SVXI[ic]}"/></svg>${svxEsc(t)}${v!=null?`<em><i style="width:${Math.round(v*100)}%"></i></em>`:''}</div>`).join(''); }
function svxWeaponCards(){ const fists=typeof SVH!=='undefined'&&SVH.fists, un=typeof svUnarmed==='function'&&svUnarmed(), knife=Wp.knifeOut&&!fists;
  const cards=[]; const curIdx=fists||un?-2:knife?-1:Wp.cur;
  for(let i=0;i<2;i++){ const s=Wp.inv[i]; if(!s) continue; const W=WEAPONS[s.id]||{}, kn=s.kn!==false, mx=W.mag|0, n=s.mag|0;
    cards.push({k:'w'+i,num:i+1,cur:curIdx===i,name:W.name||s.id,mag:kn?n:null,res:kn?(s.reserve|0):null,lo:kn&&mx>0&&n<=Math.ceil(mx*0.25),zero:kn&&n===0,ic:svIcon({id:'w',w:s.id,mag:s.mag,kn:s.kn}),du:kn&&s.cond!=null?s.cond:null,rl:i===Wp.cur&&Wp.reloading&&!knife&&!fists}); }
  try{ const m=SVB.melee; if(m&&SVMEL[m.id]){ const d=Math.max(0,m.dur/SVMEL[m.id].dur); cards.push({k:'mel',num:svxKeyName('KeyV'),cur:curIdx===-1,name:SVMEL[m.id].n,mag:null,res:null,ic:svIcon(m),du:d}); } }catch(e){}
  if(curIdx===-2) cards.unshift({k:'fist',num:'3',cur:true,name:'Punhos',mag:null,res:null,ic:'',du:null});
  cards.sort((a,b)=>(b.cur?1:0)-(a.cur?1:0)); return cards; }
function svxCardHtml(c){ if(c.cur) return `<div class="svh-w cur${c.lo?' lo':''}${c.zero?' zero':''}" data-k="${c.k}"><div class="n">${svxEsc(c.num)}</div><div class="nm">${svxEsc(c.name)}</div>${c.rl?'<div class="rl">RECARREGANDO</div>':''}
    <div class="ic">${c.ic||''}</div>${c.mag!=null?`<div class="am"><b>${svxPad3(c.mag)}</b><span>${svxPad3(c.res)}</span></div>`:c.k==='fist'?'<div class="am"><span>CORPO A CORPO</span></div>':''}${c.du!=null?`<div class="du${c.du<0.25?' lo':''}"><i style="width:${Math.round(c.du*100)}%"></i></div>`:''}</div>`;
  return `<div class="svh-w oth" data-k="${c.k}"><div class="n">${svxEsc(c.num)}</div><div class="nm">${svxEsc(c.name)}</div>${c.mag!=null?`<div class="am"><b>${svxPad3(c.mag)}</b><span>${svxPad3(c.res)}</span></div>`:''}</div>`; }
function svxQuick(){ let S8=null; try{ S8=svQLoad(); }catch(e){ return ''; } const L=[]; for(let i=0;i<8&&L.length<4;i++){ const k=S8[i]; if(!k||k==='w0'||k==='w1'||k==='mel') continue; let I; try{ I=svQInfo(k); }catch(e){ continue; } L.push([k,I]); }
  return L.map(([k,I])=>`<div class="svh-q${I.ok?'':' off'}" data-k="${k}"><b>${I.n|0}</b><div class="ic">${I.it?svIcon(I.it):''}</div></div>`).join(''); }
function svxKeys(){ const fists=typeof SVH!=='undefined'&&SVH.fists; const R=[];
  if(Wp.inv.length) R.push([fists?'Armado':'Desarmado',fists?svxKeyName('Digit1'):'3',fists]);
  try{ R.push(['Lanterna',svxKeyName('KeyL'),FL.on,FL.bat!=null?Math.round(FL.bat*100)+'%':'']); }catch(e){}
  return R.map(([t,k,on,sm])=>`<div class="svh-kr${on?' on':''}">${sm?`<small>${sm}</small>`:''}${svxEsc(t)}<i class="svh-k">${svxEsc(k)}</i></div>`).join(''); }
function svxHudFrame(dt){ const on=svxHudOn(); let el=SVX.hud; if(!on){ if(el) el.hidden=true; return; } el=svxHudEl(); el.hidden=false;
  const [L,R]=el.children, st=L.firstChild, me=L.children[1], nm=me.firstChild, hp=me.children[1], sp=me.children[2], keys=R.children[0], qu=R.children[1], ws=R.children[2];
  const now=performance.now(), mh=Math.max(1,P.maxHp||100), k=Math.max(0,Math.min(1,P.hp/mh));
  /* vida: o branco fica um pouco e corre atrás */
  const H=SVX.hp; if(k<H.f-0.001){ SVX.dmgT=now; } H.f=k; if(k>H.g||now-(SVX.dmgT||0)>600) H.g+=(k-H.g)*Math.min(1,dt*(k>H.g?20:3.2)); if(H.g<k) H.g=k;
  hp.children[0].style.width=(H.g*100).toFixed(1)+'%'; hp.children[1].style.width=(k*100).toFixed(1)+'%';
  me.classList.toggle('low',k<0.3); let bl=false; try{ bl=svBleed()>0; }catch(e){} me.classList.toggle('bleed',bl);
  if(SVX.hitT&&SVX.hitT!==SVX.hitS){ SVX.hitS=SVX.hitT; me.classList.remove('hit'); void me.offsetWidth; me.classList.add('hit'); }
  let lv=''; try{ lv='NV '+(SVSK.lv+1); }catch(e){} svxSet(nm.children[2],lv); svxSet(nm.children[3],String(Math.ceil(P.hp)));
  try{ const s=SPRINT.st; sp.classList.toggle('on',s<0.995); sp.classList.toggle('lo',s<0.25); sp.firstChild.style.width=(s*100).toFixed(1)+'%'; }catch(e){}
  svxSet(st,svxChips()); svxSet(keys,svxKeys());
  SVX.qT=(SVX.qT||0)-dt; if(SVX.qT<=0){ SVX.qT=0.35; svxSet(qu,svxQuick()); }
  const cards=svxWeaponCards(), cur=cards[0]&&cards[0].cur?cards[0].k:null;
  if(svxSet(ws,cards.map(svxCardHtml).join(''))){ if(SVX.wCur!==undefined&&SVX.wCur!==cur){ const c=ws.querySelector('.svh-w.cur'); if(c) c.classList.add('sw'); } SVX.wCur=cur; }
  if((SVX.fireN|0)!==(SVX.fireS|0)){ SVX.fireS=SVX.fireN; const b=ws.querySelector('.svh-w.cur .am b'), c=ws.querySelector('.svh-w.cur'); if(b){ b.classList.remove('kick'); void b.offsetWidth; b.classList.add('kick'); } if(c){ c.classList.remove('ammo'); void c.offsetWidth; c.classList.add('ammo'); } SVX.actT=now; }
  /* esmaece parado: vida cheia, sem tiro, sem dano, sem menus e sem correr por ~7 s */
  const sig=cards.map(c=>c.k+(c.mag|0)).join()+st._h.length+Math.round(k*50); if(sig!==SVX.sig){ SVX.sig=sig; SVX.actT=now; }
  if((P.moveAmt||0)>0.6&&SPRINT.on) SVX.actT=now;
  el.classList.toggle('svh-idle',now-(SVX.actT||0)>7000&&k>0.99&&!bl); el.classList.toggle('svh-ads',(P.ads||0)>0.5); }
v9On('always',dt=>{ try{ svxHudFrame(Math.min(dt||0.016,0.1)); }catch(e){ if(!SVX.herr){ SVX.herr=1; console.warn('[Bunker] HUD',e); } } });

/* ---------------- bússola fina (some ao pausar e com tela aberta) ---------------- */
const SVXDIR=[[0,'N'],[45,'NE'],[90,'L'],[135,'SE'],[180,'S'],[225,'SO'],[270,'O'],[315,'NO']];
function svxMarkers(){ const M=[]; const add=(x,z,c,g,lab)=>M.push({x,z,c,g,lab});
  try{ const hb=SV.spawn&&SV.spawn.home; if(hb) add(((hb.x0+hb.x1)/2+0.5+SV.OX)*S,((hb.z0+hb.z1)/2+0.5)*S,'#e9f4f1','⌂'); }catch(e){}
  try{ if(typeof SVMP!=='undefined'&&SVMP.pins&&svMpHave()) for(const q of SVMP.pins) add(q.x,q.z,'#ff6a50','▼'); }catch(e){}
  try{ const m=SVMS.st.pin&&svMsBy(SVMS.st.pin); if(m&&!SVMS.st.done[m.id]) m.o.forEach((o,i)=>{ if(o.t==='vis'&&!SVMS.st.p[m.id+':'+i]){ const b=svMsBld(o.b); if(b) add(((b.x0+b.x1)/2+0.5+SV.OX)*S,((b.z0+b.z1)/2+0.5)*S,'#f2d27a','◆'); } }); }catch(e){}
  try{ if(SVSK.seen) for(const i of SVSK.seen){ const b=SV.bld[i]; if(!b) continue; const I=(typeof SVMPI!=='undefined'&&SVMPI[b.type])||['#8a7a5a','•']; const x=((b.x0+b.x1)/2+0.5+SV.OX)*S, z=((b.z0+b.z1)/2+0.5)*S;
    if(Math.hypot(x-P.pos.x,z-P.pos.z)<260) add(x,z,I[0],I[1],1); } }catch(e){}
  return M; }
function svxCompass(){ let cv=SVX.comp; if(!cv||!cv.isConnected){ cv=SVX.comp=v9El('canvas',''); cv.id='svx-comp'; cv.width=1120; cv.height=84; document.body.appendChild(cv); SVX.cx=cv.getContext('2d'); }
  const menu=(typeof SVSK!=='undefined'&&SVSK.open)||(typeof SVI!=='undefined'&&SVI.open)||(typeof SVCR!=='undefined'&&SVCR.open)||(typeof SVMS!=='undefined'&&SVMS.open)||(typeof SVMAP!=='undefined'&&SVMAP.open);
  const on=svxHudOn()&&G.state==='playing'&&!menu; cv.style.display=on?'':'none'; if(!on) return; const c=SVX.cx, W=1120, H=84, ppd=W/150; let hd=((-P.yaw*180/Math.PI)%360+360)%360;
  c.clearRect(0,0,W,H); c.fillStyle='rgba(10,13,14,.32)'; c.fillRect(0,10,W,34); c.strokeStyle='rgba(233,244,241,.22)'; c.lineWidth=1; c.beginPath(); c.moveTo(0,43.5); c.lineTo(W,43.5); c.stroke();
  c.textAlign='center'; c.textBaseline='middle';
  for(let d=Math.floor((hd-80)/5)*5;d<=hd+80;d+=5){ const x=W/2+(d-hd)*ppd, dd=(d%360+360)%360, card=SVXDIR.find(q=>q[0]===dd);
    if(card){ c.fillStyle=dd===0?'#ff6a50':'#eef3f1'; c.font=`700 ${dd%90===0?28:22}px "Rajdhani","Barlow Condensed",system-ui,sans-serif`; c.fillText(card[1],x,27); }
    else if(dd%15===0){ c.fillStyle='rgba(233,244,241,.6)'; c.font='600 17px "Rajdhani","Barlow Condensed",system-ui,sans-serif'; c.fillText(dd,x,27); }
    else { c.strokeStyle='rgba(233,244,241,.4)'; c.beginPath(); c.moveTo(x,36); c.lineTo(x,43); c.stroke(); } }
  SVX.mkT-=1; if(SVX.mkT<=0){ SVX.mkT=20; SVX.mk=svxMarkers(); }
  for(const m of SVX.mk){ const dx=m.x-P.pos.x, dz=m.z-P.pos.z, dist=Math.hypot(dx,dz); if(dist<6) continue; let rel=Math.atan2(dx,-dz)*180/Math.PI-hd; rel=((rel+540)%360)-180; if(Math.abs(rel)>72) continue;
    const x=W/2+rel*ppd; c.globalAlpha=m.lab?Math.max(0.35,1-dist/260):1; c.fillStyle='rgba(10,13,14,.78)'; c.beginPath(); c.moveTo(x,10); c.lineTo(x+14,24); c.lineTo(x,38); c.lineTo(x-14,24); c.closePath(); c.fill(); c.strokeStyle=m.c; c.lineWidth=2; c.stroke(); c.fillStyle=m.c; c.font='bold 16px sans-serif'; c.fillText(m.g,x,25);
    if(Math.abs(x-W/2)>40){ c.font='600 16px "Rajdhani","Barlow Condensed",system-ui,sans-serif'; c.fillStyle='rgba(233,244,241,.9)'; c.fillText(dist<1000?Math.round(dist)+' m':(dist/1000).toFixed(1).replace('.',',')+' km',x,62); } c.globalAlpha=1; }
  c.fillStyle='#eef3f1'; c.beginPath(); c.moveTo(W/2-6,44); c.lineTo(W/2+6,44); c.lineTo(W/2,37); c.closePath(); c.fill();
  c.fillStyle='rgba(10,13,14,.7)'; c.fillRect(W/2-26,48,52,22); c.fillStyle='#eef3f1'; c.font='700 17px "Rajdhani","Barlow Condensed",system-ui,sans-serif'; c.fillText(String(Math.round(hd)%360).padStart(3,'0'),W/2,60); }
/* o HUD acompanha de leve o giro e o passo */
v9On('always',dt=>{ dt=Math.min(dt||0.016,0.1); const on=svxHudOn(); document.body.classList.toggle('svx-hud',on); if(!on){ if(SVX.comp) SVX.comp.style.display='none'; return; }
  try{ svxCompass(); }catch(e){}
  if(SVX.lyaw==null){ SVX.lyaw=P.yaw; SVX.lpit=P.pitch; } let dy=P.yaw-SVX.lyaw; if(dy>Math.PI) dy-=2*Math.PI; if(dy<-Math.PI) dy+=2*Math.PI; const dp=P.pitch-SVX.lpit; SVX.lyaw=P.yaw; SVX.lpit=P.pitch;
  const menu=(typeof SVI!=='undefined'&&SVI.open)||SVCR.open||SVMS.open||SVSK.open||G.state!=='playing'; const land=(P.vy||0)<-4&&(P.y||0)<0.05?4:0;
  const tx=menu?0:Math.max(-10,Math.min(10,dy/dt*3.4)), ty=menu?0:Math.max(-8,Math.min(8,-dp/dt*2.8))+Math.sin(G.t*8.6)*1.3*Math.min(1,(P.moveAmt||0))*(SPRINT&&SPRINT.on?1.8:1)+land;
  SVX.vx+=((tx-SVX.sx)*90-SVX.vx*16)*dt; SVX.sx+=SVX.vx*dt; SVX.vy+=((ty-SVX.sy)*90-SVX.vy*16)*dt; SVX.sy+=SVX.vy*dt;
  const bs=document.body.style; bs.setProperty('--svx-x',SVX.sx.toFixed(1)+'px'); bs.setProperty('--svx-y',SVX.sy.toFixed(1)+'px'); });
v9On('always',()=>{ if(CUR!=='surv'&&document.body.classList.contains('svx-hud')) document.body.classList.remove('svx-hud'); });
CMDS.sv_hud={d:'sv_hud · mostra o estado do HUD novo',f:()=>{ cprint(`HUD: ${SVX.hud&&!SVX.hud.hidden?'visível':'escondido'} · ${SVX.hud&&SVX.hud.classList.contains('svh-idle')?'esmaecido':'ativo'}`); }};
