/* ================= v9 · SOBREVIVÊNCIA · RODA DE ATALHOS (Q) =================
   · segurar Q abre a roda (estilo GTA 5, sem câmera lenta: o mundo continua andando). O mouse escolhe a fatia e o clique (M1) usa; soltar o Q sem clicar só fecha.
     Tocar e soltar o Q rápido, sem escolher nada, continua trocando de arma como antes. 1–8 com a roda aberta escolhem direto
   · 8 fatias: arma 1, arma 2, arma branca e itens (bandagem, kit, água, comida, granada…). Fatia de item usa o primeiro que
     tiver na mochila (come, bebe, cura, empunha a arma branca, joga a granada); sem nenhum, fica apagada
   · no inventário (Tab) a roda aparece embaixo do Sargento: arraste um item da mochila ou do equipamento para uma fatia para
     pôr ele ali; botão direito na fatia limpa. A roda fica guardada no navegador
   · com a roda aberta não atira, não bate e a câmera não gira */
const SVQ={s:null,open:false,t0:0,vx:0,vy:0,sel:-1,el:null,DEF:['w0','w1','mel','bandagem','kit','agua','feijao','granada']};
function svQLoad(){ if(SVQ.s) return SVQ.s; let s=null; try{ s=JSON.parse(localStorage.getItem('sv_roda')||'null'); }catch(e){} SVQ.s=Array.isArray(s)&&s.length===8?s:SVQ.DEF.slice(); return SVQ.s; }
function svQSave(){ try{ localStorage.setItem('sv_roda',JSON.stringify(SVQ.s)); }catch(e){} }
/* o que a fatia representa agora: {it (para desenhar), n (quantos), ok (dá para usar), name} */
function svQInfo(k){ if(!k) return {it:null,n:0,ok:false,name:'Vazio'};
  if(k==='w0'||k==='w1'){ const s=Wp.inv[k==='w0'?0:1]; return s?{it:{id:'w',w:s.id,mag:s.mag,kn:s.kn},n:1,ok:true,name:(WEAPONS[s.id]||{}).name||'Arma',q:s.kn?(s.mag|0)+'/'+((WEAPONS[s.id]||{}).mag|0):'?'}:{it:null,n:0,ok:false,name:k==='w0'?'Arma 1 (vazio)':'Arma 2 (vazio)'}; }
  if(k==='mel'){ const m=SVB.melee; return m?{it:m,n:1,ok:true,name:SVMEL[m.id].n}:{it:null,n:0,ok:false,name:'Corpo a corpo (vazio)'}; }
  const n=svHave(k)+(SVB.melee&&SVB.melee.id===k?1:0); const D=SVIT[k]||{}; return {it:{id:k,q:Math.max(1,n)},n,ok:n>0,name:D.n||k,q:n>1?'×'+n:''}; }
function svQUse(i){ const k=svQLoad()[i]; if(!k) return; const I=svQInfo(k); if(!I.ok){ toast(I.name+': não tem na mochila.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  if(k==='w0'||k==='w1'){ const j=k==='w0'?0:1; if(Wp.knifeOut||Wp.cur!==j) switchTo(j); return; }
  if(k==='mel'){ if(Wp.inv.length&&!Wp.knifeOut) drawKnife(); return; }
  if(SVMEL[k]){ if(SVB.melee&&SVB.melee.id===k){ if(Wp.inv.length&&!Wp.knifeOut) drawKnife(); return; } const it=SVB.items.find(q=>q.id===k); if(it) svMeleeEquip(it); return; }
  if(k==='granada'||k==='bomba'){ IN.edges.add('nade'); return; }
  const it=SVB.items.find(q=>q.id===k); const D=SVIT[k]; if(it&&D&&D.use){ if(SVU.it){ toast('Termine o que está fazendo.',{bad:true}); return; } svUseStart(it); return; }
  toast(I.name+' não se usa pela roda.',{bad:true}); }
v9Css(`#svwheel{position:fixed;left:50%;top:50%;width:440px;height:440px;margin:-220px 0 0 -220px;z-index:80;pointer-events:none;font-family:"Special Elite",monospace;color:#e8e2d4;opacity:0;transform:scale(calc(var(--k,1)*.92));transition:opacity .12s,transform .12s}
#svwheel.on{opacity:1;transform:scale(var(--k,1))}#svwheel svg{position:absolute;inset:0}
#svwheel .sq{position:absolute;width:74px;height:74px;margin:-37px 0 0 -37px;display:flex;align-items:center;justify-content:center}
#svwheel .sq .ic{width:58px;height:58px}#svwheel .sq .ic svg,#svwheel .sq .ic img{width:100%;height:100%}#svwheel .sq.off{opacity:.28;filter:grayscale(1)}
#svwheel .sq b{position:absolute;right:2px;bottom:0;font-size:12px;color:#f0e6cc;text-shadow:0 1px 2px #000}#svwheel .sq i{position:absolute;left:4px;top:0;font-size:10px;color:#8a7e68;font-style:normal}
#svwheel .wc{position:absolute;left:50%;top:50%;width:150px;margin-left:-75px;transform:translateY(-50%);text-align:center}
#svwheel .wc .wn{font-size:15px;color:#e8d8a8;letter-spacing:.04em}#svwheel .wc .wk{font-size:10px;color:#8a8070;letter-spacing:.14em;margin-top:6px}`);
function svQSectorPath(i,r0,r1){ const a0=(i-0.5)/8*Math.PI*2-Math.PI/2+0.02, a1=(i+0.5)/8*Math.PI*2-Math.PI/2-0.02, c=220, p=(r,a)=>(c+Math.cos(a)*r).toFixed(1)+' '+(c+Math.sin(a)*r).toFixed(1);
  return `M${p(r0,a0)} L${p(r1,a0)} A${r1} ${r1} 0 0 1 ${p(r1,a1)} L${p(r0,a1)} A${r0} ${r0} 0 0 0 ${p(r0,a0)}Z`; }
function svQDraw(){ const el=SVQ.el; if(!el) return; const S8=svQLoad(); let svg='<svg viewBox="0 0 440 440" xmlns="http://www.w3.org/2000/svg"><circle cx="220" cy="220" r="206" fill="rgba(8,9,11,.55)"/>';
  for(let i=0;i<8;i++){ const on=i===SVQ.sel; svg+=`<path d="${svQSectorPath(i,92,204)}" fill="${on?'rgba(201,162,74,.38)':'rgba(20,22,26,.78)'}" stroke="${on?'#e0b85a':'rgba(255,255,255,.12)'}" stroke-width="${on?2:1}"/>`; }
  svg+='<circle cx="220" cy="220" r="88" fill="rgba(10,11,13,.9)" stroke="rgba(201,162,74,.35)"/></svg>'; let h=svg;
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2-Math.PI/2, x=220+Math.cos(a)*148, y=220+Math.sin(a)*148, I=svQInfo(S8[i]);
    h+=`<div class="sq${I.ok?'':' off'}" style="left:${x}px;top:${y}px"><i>${i+1}</i><div class="ic">${I.it?svIcon(I.it):''}</div>${I.q?`<b>${I.q}</b>`:''}</div>`; }
  const I=SVQ.sel>=0?svQInfo(S8[SVQ.sel]):null; h+=`<div class="wc"><div class="wn">${I?I.name:'Escolha com o mouse'}</div><div class="wk">${I?(I.ok?'CLIQUE PARA USAR':'NÃO TEM NA MOCHILA'):'MOUSE ESCOLHE · CLIQUE USA'}</div></div>`;
  el.innerHTML=h; }
function svQOpen(){ if(SVQ.open) return; SVQ.open=true; SVQ.sel=-1; SVQ.vx=SVQ.vy=0; let el=SVQ.el; if(!el){ el=SVQ.el=v9El('div',''); el.id='svwheel'; document.body.appendChild(el); }
  el.style.setProperty('--k',Math.min(1,innerHeight*0.86/440,innerWidth*0.9/440).toFixed(3)); el.style.display=''; svQDraw(); requestAnimationFrame(()=>el.classList.add('on')); try{ Snd.ui('tick'); }catch(e){} }
function svQClose(use){ if(!SVQ.open) return; SVQ.open=false; const sel=SVQ.sel; if(SVQ.el){ SVQ.el.classList.remove('on'); setTimeout(()=>{ if(!SVQ.open&&SVQ.el) SVQ.el.style.display='none'; },140); }
  if(use&&sel>=0) svQUse(sel); }
function svQCan(){ return CUR==='surv'&&G.state==='playing'&&!P.down&&!(typeof SVI!=='undefined'&&SVI.open)&&!CON.open&&!(typeof CHAT!=='undefined'&&CHAT.open)&&!(typeof SVV!=='undefined'&&SVV.on); }
addEventListener('keydown',e=>{ if(e.code!=='KeyQ'||CUR!=='surv') return; if(!svQCan()) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.repeat) return; SVQ.t0=performance.now(); svQOpen(); },true);
addEventListener('keyup',e=>{ if(e.code!=='KeyQ'||!SVQ.open) return; e.preventDefault(); e.stopImmediatePropagation(); const quick=performance.now()-SVQ.t0<220&&SVQ.sel<0; svQClose(false);   /* soltar o Q só fecha: usar é com o clique (M1) em cima da fatia */ if(quick&&Wp.inv.length>1) IN.edges.add('swap'); },true);
addEventListener('keydown',e=>{ if(!SVQ.open) return; const m=/^Digit([1-8])$/.exec(e.code); if(m){ e.preventDefault(); e.stopImmediatePropagation(); SVQ.sel=+m[1]-1; svQDraw(); } else if(e.code==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); SVQ.sel=-1; svQClose(false); } },true);
addEventListener('mousemove',e=>{ if(!SVQ.open) return; SVQ.vx+=e.movementX||0; SVQ.vy+=e.movementY||0; const L=Math.hypot(SVQ.vx,SVQ.vy); if(L>90){ SVQ.vx*=90/L; SVQ.vy*=90/L; }
  if(L>28){ let a=Math.atan2(SVQ.vy,SVQ.vx)+Math.PI/2; if(a<0) a+=Math.PI*2; const s=Math.round(a/(Math.PI*2)*8)%8; if(s!==SVQ.sel){ SVQ.sel=s; svQDraw(); try{ Snd.ui('tick'); }catch(_){} } } },true);
addEventListener('mousedown',e=>{ if(!SVQ.open) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.button!==0) return; if(SVQ.sel<0){ try{ Snd.ui('deny'); }catch(_){} return; }
  const k=svQLoad()[SVQ.sel], I=svQInfo(k); if(!k||!I.ok){ svQUse(SVQ.sel); return; } SVQ.used=performance.now(); svQClose(true); },true);
addEventListener('blur',()=>{ if(SVQ.open) svQClose(false); });
addEventListener('wheel',e=>{ if(SVQ.open) e.stopImmediatePropagation(); },{capture:true,passive:true});
/* com a roda aberta a câmera não gira e não atira (o mundo continua) */
{ const up=updatePlayer; updatePlayer=function(dt){ if(SVQ.open){ IN.lookX=0; IN.lookY=0; try{ MLOOK.ax=0; MLOOK.ay=0; }catch(e){} IN.fire=false; IN.edges.delete('fire'); IN.edges.delete('knife'); IN.ads=false; if(!svQCan()) svQClose(false); } return up.apply(this,arguments); }; }
v9On('frame',()=>{ if(SVQ.open&&Math.floor(G.t*4)!==SVQ._lt){ SVQ._lt=Math.floor(G.t*4); svQDraw(); } });
v9On('reset',()=>{ if(SVQ.open) svQClose(false); });
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyQ'); if(i>=0) KB_ACT[i]=['KeyQ','Trocar de arma · segurar: roda de atalhos (Sobrevivência)']; kbRender(); }catch(e){}

/* ---------------- a roda no inventário ---------------- */
v9Css(`#svinv .sv-rwrow{width:100%;display:flex;gap:10px;align-items:center}#svinv .sv-rwrow>.sv2st{flex:1;width:auto}
#svinv .sv-rw{position:relative;flex:0 0 196px;width:196px;height:196px}#svinv .sv-rw .sv2sl{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%}
#svinv .sv-rw .sv2sl>.sv-ico,#svinv .sv-rw .sv2sl>svg,#svinv .sv-rw .sv2sl>.sv-icw{position:absolute;left:7px;top:7px;width:34px;height:34px;inset:auto}#svinv .sv-rw .sv2sl.off>*{opacity:.35;filter:grayscale(1)}
#svinv .sv-rw .rn{position:absolute;left:3px;top:1px;font-size:9px;color:#8a7e68}#svinv .sv-rw .rq{position:absolute;right:6px;bottom:3px;font-size:10px;color:#f0e6cc;text-shadow:0 1px 2px #000}
#svinv .sv-rw .rc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;font-size:10px;letter-spacing:.14em;color:#9a8a6a;width:110px;line-height:1.5}
#svinv .sv-rw .rr{position:absolute;inset:22px;border-radius:50%;border:1px dashed rgba(201,162,74,.25)}#svinv .sv-rw .rc{width:84px;font-size:9px}`);
function svQInvHtml(){ const S8=svQLoad(); let h='<div class="rr"></div><div class="rc">RODA (Q)<br><span style="color:#6a6458;letter-spacing:.04em">arraste itens<br>para as fatias</span></div>';
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2-Math.PI/2, x=98+Math.cos(a)*74, y=98+Math.sin(a)*74, I=svQInfo(S8[i]);
    h+=`<div class="sv2sl${I.ok?'':' off'}" data-drop="r:${i}" data-rw="${i}" title="${I.name}" style="left:${x}px;top:${y}px"><span class="rn">${i+1}</span>${I.it?svIcon(I.it):''}${I.q?`<span class="rq">${I.q}</span>`:''}</div>`; }
  return h; }
{ const d0=svInvDraw; svInvDraw=function(){ const r=d0.apply(this,arguments); try{ const el=SVI.el, ce=el&&el.querySelector('.sv2ce'); if(ce){ let w=ce.querySelector('.sv-rw'); if(!w){ const row=document.createElement('div'); row.className='sv-rwrow'; const st=ce.querySelector('.sv2st'); if(st){ st.before(row); row.appendChild(st); } else ce.appendChild(row); w=document.createElement('div'); w.className='sv-rw'; row.appendChild(w); } w.innerHTML=svQInvHtml();
        for(const s of w.querySelectorAll('[data-rw]')){ s.addEventListener('contextmenu',e=>{ e.preventDefault(); e.stopPropagation(); const i=+s.dataset.rw; svQLoad()[i]=null; svQSave(); try{ Snd.ui('back'); }catch(_){} svInvDraw(); });
          s.addEventListener('mousedown',e=>e.stopPropagation()); } } }catch(e){ console.warn('[Bunker] roda no inventário',e); } return r; }; }
/* o inventário cabe na tela: diminui um pouco em telas baixas e fica acima da barra de dicas */
function svInvFit(){ try{ const iw=SVI.el&&SVI.el.querySelector('.sv2iw'); if(!iw) return; const h=iw.offsetHeight, w=iw.offsetWidth, H=innerHeight, W=innerWidth; if(!h||!w) return;
    const k=Math.min(1,(H-112)/h,(W-16)/w), T=Math.max(6,(H-100-h*k)/2); iw.style.transformOrigin='50% 0'; iw.style.transform=`translateY(${(T-(H-h)/2).toFixed(1)}px) scale(${k.toFixed(3)})`; }catch(e){} }
{ const d1=svInvDraw; svInvDraw=function(){ const r=d1.apply(this,arguments); svInvFit(); return r; }; }
addEventListener('resize',()=>{ if(typeof SVI!=='undefined'&&SVI.open) svInvFit(); });
/* dica de teclas no canto de cima */
v9On('always',()=>{ const h=document.getElementById('svhint'); if(h&&CUR==='surv'&&h._sv===4){ h._sv=5; h.textContent='M · mapa   Tab · mochila   K · fabricar   B · construir   Q · roda   O · câmera'; } });
/* soltar um item numa fatia: a fatia passa a apontar para ele (o item não sai do lugar) */
{ const mv=svMove; svMove=function(src,dst){ if(dst&&dst.startsWith('r:')){ const i=+dst.slice(2), it=svItemAt(src); if(!it) return; let k=null;
      if(src==='e:w0'||src==='e:w1') k=src.slice(2); else if(src==='e:mel') k='mel'; else if(it.id==='w'){ const j=Wp.inv.findIndex(s=>s.id===it.w); k=j===0?'w0':j===1?'w1':null; if(!k){ toast('Equipe a arma (arma 1 ou 2) e arraste do equipamento.',{bad:true}); return; } }
      else if(it.id.startsWith('m:')){ toast('Munição não vai para a roda.',{bad:true}); return; } else k=it.id;
      const S8=svQLoad(); const old=S8.indexOf(k); if(old>=0&&old!==i) S8[old]=S8[i]; S8[i]=k; svQSave(); try{ Snd.place(); }catch(e){} toast('Roda '+(i+1)+': '+svQInfo(k).name); return; }
    return mv.apply(this,arguments); }; }
