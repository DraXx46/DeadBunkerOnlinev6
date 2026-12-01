/* ================= v9 · SOBREVIVÊNCIA · INVENTÁRIO: SONS, SHIFT+CLIQUE E PROGRESSO NO ESPAÇO =================
   · sons para todas as ações do inventário (estilo Arc Raiders): abrir/fechar a mochila (zíper), passar o mouse, pegar o item,
     soltar no espaço com som do material (metal, vidro, pano, papel, madeira, plástico, munição), empilhar, equipar arma,
     arma branca e mochila, largar no chão, dividir, pegar tudo, menu do botão direito, informações, fabricar e desmontar.
     Os sons antigos (Snd.place/ui/ammoBox) ficam mudos durante essas ações para não tocar dobrado
   · Shift+clique: recipiente → mochila (completa primeiro as pilhas do mesmo item, depois um espaço vazio; o que não couber fica);
     mochila → recipiente aberto; espaço do personagem → mochila. O ícone voa até o espaço onde caiu
   · desmontar e usar: o espaço do item enche de baixo para cima (camada dourada meio transparente) até terminar;
     ao fim do desmontar, lascas saltam do espaço */
const SVIS={dep:0,mute:0,hovT:0,lastHov:null};
const SVISMAT={metal:['sucata','molas','pecas','pregos','cano','martelo','marreta','lata_vazia','gazua','granada','silenciador','gerador','feijao','sardinha','racao','refri','cerveja','pilhas','lamparina','comida_estragada','pe_de_cabra','facao','machado','faca'],
  vidro:['agua','agua_suja','garrafa_vazia','oleo_coz','bomba'], pano:['pano','trapos','bandagem','bandagem_s','m_escolar','m_trilha','m_militar','bolsa','sapato','fita'],
  papel:['lixo','jornal','mapa','mapa_c'], madeira:['madeira','taco','taco_pregos'], pedra:['tijolo']};
const SVISM={}; for(const k in SVISMAT) for(const id of SVISMAT[k]) SVISM[id]=k;
function svISMat(it){ if(!it) return 'plastico'; if(it.id==='w') return 'arma'; if(it.id.startsWith('m:')) return 'municao'; return SVISM[it.id]||'plastico'; }

/* ---------------- sons sintetizados ---------------- */
function svIS(n,a){ try{ if(!Snd.ctx) return; const t=Snd.now, o=v=>Snd.out(v||0.6,0,0.04,null), B=(nd,b)=>Snd.burstTo(nd,b), O=(nd,b)=>Snd.oscTo(nd,b), R=Math.random;
  switch(n){
    case 'abrir': { const nd=o(0.55); for(let i=0;i<13;i++) B(nd,{t:t+i*0.018,type:'bandpass',freq:1900+i*120+R()*300,q:5,dur:0.007,gain:0.34}); B(nd,{t,type:'lowpass',freq:800,dur:0.22,gain:0.12,attack:0.04}); B(nd,{t:t+0.25,type:'lowpass',freq:260,dur:0.05,gain:0.3}); break; }
    case 'fechar': { const nd=o(0.5); for(let i=0;i<9;i++) B(nd,{t:t+i*0.016,type:'bandpass',freq:3100-i*130+R()*300,q:5,dur:0.007,gain:0.3}); B(nd,{t:t+0.15,type:'lowpass',freq:240,dur:0.06,gain:0.35}); break; }
    case 'hover': { const nd=o(0.35); B(nd,{t,type:'bandpass',freq:3800+R()*500,q:6,dur:0.005,gain:0.12}); break; }
    case 'menu': { const nd=o(0.45); B(nd,{t,type:'bandpass',freq:2600,q:4,dur:0.008,gain:0.35}); O(nd,{t,freq:1400,dur:0.03,gain:0.03,type:'triangle'}); break; }
    case 'info': { const nd=o(0.45); B(nd,{t,type:'highpass',freq:1800,freqEnd:5200,dur:0.14,gain:0.14,attack:0.03}); B(nd,{t:t+0.12,type:'bandpass',freq:1200,q:1,dur:0.04,gain:0.12}); break; }
    case 'pegar': { const nd=o(0.45); B(nd,{t,type:'bandpass',freq:1300,q:1,dur:0.07,gain:0.16,attack:0.015}); svIS('tique',a); break; }
    case 'tique': { const nd=o(0.4), m=a||'plastico'; const f={metal:3200,arma:2600,municao:3600,vidro:4200,pano:900,papel:2400,madeira:1400,pedra:1100,plastico:2900}[m]||2600; B(nd,{t,type:'bandpass',freq:f,q:3,dur:0.01,gain:0.22}); break; }
    case 'soltar': { const nd=o(0.65), m=a||'plastico';
      if(m==='metal'||m==='arma'){ B(nd,{t,type:'lowpass',freq:340,dur:0.04,gain:0.4}); B(nd,{t,type:'bandpass',freq:2400+R()*500,q:3,dur:0.02,gain:0.4}); O(nd,{t,freq:m==='arma'?1150:1800+R()*300,freqEnd:m==='arma'?1000:1550,dur:0.16,gain:0.05,type:'triangle'}); if(m==='arma') B(nd,{t:t+0.05,type:'bandpass',freq:1600,q:4,dur:0.015,gain:0.3}); }
      else if(m==='municao'){ for(let i=0;i<4;i++){ B(nd,{t:t+i*0.03+R()*0.01,type:'bandpass',freq:3400+R()*1200,q:6,dur:0.01,gain:0.25}); O(nd,{t:t+i*0.03,freq:4200+R()*800,dur:0.05,gain:0.015,type:'sine'}); } }
      else if(m==='vidro'){ B(nd,{t,type:'bandpass',freq:3600,q:4,dur:0.01,gain:0.3}); O(nd,{t,freq:2500+R()*300,dur:0.24,gain:0.04}); O(nd,{t,freq:3900+R()*300,dur:0.16,gain:0.025}); B(nd,{t,type:'lowpass',freq:400,dur:0.03,gain:0.25}); }
      else if(m==='pano'){ B(nd,{t,type:'lowpass',freq:700,dur:0.09,gain:0.32,attack:0.015}); B(nd,{t:t+0.02,type:'bandpass',freq:1600,q:0.8,dur:0.06,gain:0.08}); }
      else if(m==='papel'){ for(let i=0;i<4;i++) B(nd,{t:t+i*0.02,type:'highpass',freq:2600+R()*1600,dur:0.02,gain:0.12}); B(nd,{t,type:'bandpass',freq:1500,q:0.8,dur:0.05,gain:0.1}); }
      else if(m==='madeira'||m==='pedra'){ B(nd,{t,type:'bandpass',freq:m==='pedra'?480:650,q:2,dur:0.05,gain:0.5}); B(nd,{t,type:'lowpass',freq:280,dur:0.06,gain:0.35}); }
      else { for(let i=0;i<3;i++) B(nd,{t:t+i*0.017,type:'bandpass',freq:2800+R()*2000,q:3,dur:0.012,gain:0.2}); B(nd,{t,type:'lowpass',freq:500,dur:0.03,gain:0.25}); }
      break; }
    case 'empilha': { svIS('soltar',a); setTimeout(()=>svIS('tique',a),70); break; }
    case 'arma': { try{ Snd.sample('rl_slide',{vol:0.28,rate:1.05}); }catch(e){} const nd=o(0.55); B(nd,{t,type:'lowpass',freq:300,dur:0.05,gain:0.35}); B(nd,{t:t+0.02,type:'bandpass',freq:900,q:1,dur:0.12,gain:0.1,attack:0.02}); break; }
    case 'melee': { const nd=o(0.6), m=a||'metal'; B(nd,{t,type:'bandpass',freq:850,q:1,dur:0.14,gain:0.14,attack:0.03}); if(m==='madeira'){ B(nd,{t:t+0.1,type:'bandpass',freq:620,q:2,dur:0.05,gain:0.45}); } else { O(nd,{t:t+0.1,freq:2300,freqEnd:1900,dur:0.2,gain:0.05,type:'triangle'}); B(nd,{t:t+0.1,type:'bandpass',freq:3000,q:4,dur:0.015,gain:0.3}); } break; }
    case 'mochila': { svIS('abrir'); const nd=o(0.6); B(nd,{t:t+0.3,type:'lowpass',freq:220,dur:0.08,gain:0.45}); B(nd,{t:t+0.32,type:'bandpass',freq:1100,q:1.5,dur:0.03,gain:0.18}); break; }
    case 'chao': { const nd=o(0.65); B(nd,{t,type:'lowpass',freq:200,dur:0.09,gain:0.5}); B(nd,{t:t+0.01,type:'bandpass',freq:700,q:1,dur:0.05,gain:0.18}); setTimeout(()=>svIS('tique',a),40); break; }
    case 'dividir': { const nd=o(0.45); B(nd,{t,type:'bandpass',freq:2100,q:2,dur:0.02,gain:0.25}); B(nd,{t:t+0.06,type:'bandpass',freq:2600,q:2,dur:0.02,gain:0.22}); break; }
    case 'tudo': { for(let i=0;i<4;i++) setTimeout(()=>svIS('soltar',['plastico','metal','pano','papel'][i]),i*55); break; }
    case 'negado': { const nd=o(0.5); O(nd,{t,freq:150,dur:0.07,gain:0.07,type:'square',lp:700}); O(nd,{t:t+0.09,freq:120,dur:0.09,gain:0.07,type:'square',lp:700}); break; }
    case 'craft_ini': { const nd=o(0.5); B(nd,{t,type:'bandpass',freq:900,q:1,dur:0.12,gain:0.14,attack:0.02}); svIS('tique','metal'); break; }
    case 'craft_fim': { try{ Snd.sample('reward_pop',{vol:0.22}); }catch(e){} const nd=o(0.55); B(nd,{t,type:'lowpass',freq:300,dur:0.05,gain:0.35}); O(nd,{t:t+0.04,freq:880,dur:0.12,gain:0.04,type:'triangle'}); O(nd,{t:t+0.12,freq:1320,dur:0.18,gain:0.035,type:'triangle'}); break; }
    case 'des_fim': { const nd=o(0.7); B(nd,{t,type:'bandpass',freq:1600,q:1.5,dur:0.04,gain:0.4}); B(nd,{t,type:'lowpass',freq:260,dur:0.08,gain:0.35}); for(let i=0;i<7;i++) B(nd,{t:t+0.03+i*0.035+R()*0.02,type:'bandpass',freq:2200+R()*2600,q:5,dur:0.01,gain:0.22}); break; }
  } }catch(e){} }

/* ---------------- mudo nos sons antigos enquanto a ação toca o seu ---------------- */
function svISQuiet(fn){ const p0=Snd.place, u0=Snd.ui, a0=Snd.ammoBox; Snd.place=function(){}; Snd.ui=function(){}; Snd.ammoBox=function(){};
  try{ return fn(); } finally{ Snd.place=p0; Snd.ui=u0; Snd.ammoBox=a0; } }
/* foto do estado para saber o que a ação mudou */
function svISSig(){ const q=l=>l.reduce((s,i)=>s+(i.q||1),0)+'/'+l.length; return {b:q(SVB.items),c:SVI.cont?q(SVI.cont.items):'',w:Wp.inv.map(s=>s.id).join(','),m:SVB.melee?SVB.melee.id:'',p:SVB.pack||'',u:SVU.it}; }
function svISKind(a,b,it){ if(a.u!==b.u) return null; /* começou a usar: a animação toca o som */
  if(a.w!==b.w) return ['arma']; if(a.m!==b.m) return b.m?['melee',svISMat({id:b.m})]:['soltar',svISMat(it)]; if(a.p!==b.p) return ['mochila'];
  if(a.b!==b.b||a.c!==b.c){ const [qa,na]=a.b.split('/').map(Number), [qb,nb]=b.b.split('/').map(Number); if(qb>qa&&nb===na) return ['empilha',svISMat(it)]; return ['soltar',svISMat(it)]; }
  return ['negado']; }
function svISWrap(name,kindOf){ const f0=window[name]; if(typeof f0!=='function') return; window[name]=function(){ if(CUR!=='surv'||SVIS.dep) return f0.apply(this,arguments);
    const args=arguments, it=kindOf.it?kindOf.it(args):null, a=svISSig(); SVIS.dep++; let r; try{ r=svISQuiet(()=>f0.apply(this,args)); } finally{ SVIS.dep--; }
    const k=kindOf.k?kindOf.k(a,svISSig(),it,args,r):svISKind(a,svISSig(),it); if(k) svIS(k[0],k[1]); return r; }; }
const svISit0=args=>{ try{ return svItemAt(args[0]); }catch(e){ return null; } };
svISWrap('svMove',{it:svISit0});
svISWrap('svQuick',{it:svISit0, k:(a,b,it,args)=>{ if(args[1]&&SVI.open) return null; return svISKind(a,b,it); }});   /* botão direito abre o menu (som do menu) */
svISWrap('svDropGround',{it:svISit0, k:(a,b,it)=>a.b===b.b&&a.w===b.w&&a.m===b.m&&a.p===b.p?['negado']:['chao',svISMat(it)]});
svISWrap('svTakeAll',{k:(a,b)=>a.b===b.b&&a.w===b.w&&a.m===b.m&&a.p===b.p?['negado']:['tudo']});
svISWrap('svDropN',{it:svISit0, k:(a,b,it)=>a.b===b.b?['negado']:['chao',svISMat(it)]});
svISWrap('svTakeN',{it:svISit0, k:(a,b,it)=>a.b===b.b?['negado']:['soltar',svISMat(it)]});
svISWrap('svSplit',{it:svISit0, k:(a,b)=>a.b===b.b?['negado']:['dividir']});
svISWrap('svCtxOpen',{k:()=>['menu']});
svISWrap('svInfoOpen',{k:()=>['info']});
svISWrap('svCraftStart',{k:(a,b,it,args,r)=>r?['craft_ini']:['negado']});
svISWrap('svCraftDone',{k:(a,b)=>a.b===b.b?['negado']:['craft_fim']});
{ const o0=svInvOpen; svInvOpen=function(){ if(CUR!=='surv') return o0.apply(this,arguments); const was=SVI.open; const r=svISQuiet(()=>o0.apply(this,arguments)); if(SVI.open&&!was) svIS('abrir'); return r; }; }
{ const c0=svInvClose; svInvClose=function(){ const was=SVI.open; const r=c0.apply(this,arguments); if(was&&!SVI.open&&CUR==='surv') svIS('fechar'); return r; }; }
{ const o0=svCraftOpen; svCraftOpen=function(){ if(CUR!=='surv') return o0.apply(this,arguments); const r=svISQuiet(()=>o0.apply(this,arguments)); svIS('info'); return r; }; }
/* pegar o item (começou a arrastar) */
{ const m0=svDragMove; svDragMove=function(e){ const d=SVI.drag, was=d&&d.on; const r=m0.apply(this,arguments); if(d&&!was&&d.on) svIS('pegar',svISMat(svItemAt(d.src))); return r; }; }
/* passar o mouse por itens, receitas e botões */
addEventListener('mouseover',e=>{ if(CUR!=='surv') return; const t=e.target&&e.target.closest&&e.target.closest('#svinv .sv2sl.sv2it, #svinv .svb, #svctx .co, .sccr, #svcraft button'); if(!t||t===SVIS.lastHov) return; SVIS.lastHov=t; const n=performance.now(); if(n-SVIS.hovT<45) return; SVIS.hovT=n; svIS('hover'); },true);
addEventListener('mousedown',e=>{ if(CUR!=='surv') return; const t=e.target&&e.target.closest&&e.target.closest('#svinv .svb, #svcraft button, .sccr'); if(t) svIS('menu'); },true);

/* ---------------- Shift+clique: manda direto para o outro lado ---------------- */
function svShiftMove(src,from){ const it=svItemAt(src); if(!it||!svShown(it)) return; const w=src[0], a=svISSig(); let to=null; const before=new Map(SVB.items.map(q=>[q,q.q||1]));
  SVIS.dep++; try{ svISQuiet(()=>{
    if(w==='c'){ const f=svFits(it); if(f<1){ toast('A mochila está cheia.',{bad:true}); return; } const i=SVI.cont.items.indexOf(it);
      if(f>=(it.q||1)){ SVI.cont.items.splice(i,1); svBagAdd(it); } else { it.q-=f; svBagAdd(Object.assign({},it,{q:f})); toast('Coube só '+f+' na mochila.'); } to='bag'; }
    else if(w==='b'){ if(!SVI.side||!SVI.cont||SVI.cont.virt){ toast('Abra um móvel ou monte para mandar o item para lá.',{bad:true}); return; } if(SVU.it===it||SVDS.it===it){ toast('Termine o que está fazendo com esse item.',{bad:true}); return; } const got=svPull(src); if(got){ svToCont(got); to='cont'; } }
    else if(w==='e'){ svMove(src,'bag'); to='bag'; } }); } finally{ SVIS.dep--; }
  const b=svISSig(); const k=svISKind(a,b,it); if(k) svIS(k[0],k[1]); if(!to||k&&k[0]==='negado'){ svInvDraw(); return; }
  /* para onde foi: o espaço da mochila que ganhou quantidade (ou o novo); no recipiente, o último */
  let dstSel=null; if(to==='bag'){ const hit=SVB.items.find(q=>!before.has(q)||before.get(q)<(q.q||1)); if(hit) dstSel=`[data-src="b:${hit.s}"]`; } else { const n=SVI.cont.items.length; dstSel=`[data-src="c:${n-1}"]`; }
  svInvDraw(); if(from&&dstSel){ const el=SVI.el&&SVI.el.querySelector(dstSel); if(el) svISFly(it,from,el); } }
function svISFly(it,from,el){ const r=el.getBoundingClientRect(); const g=v9El('div','sv-fly',svIcon(it)); g.style.left=(from.left+from.width/2)+'px'; g.style.top=(from.top+from.height/2)+'px'; g.style.width=from.width+'px'; g.style.height=from.height+'px'; document.body.appendChild(g);
  el.classList.add('sv-land0'); requestAnimationFrame(()=>{ g.style.left=(r.left+r.width/2)+'px'; g.style.top=(r.top+r.height/2)+'px'; g.style.opacity='0.2'; g.style.transform='translate(-50%,-50%) scale(.7)'; });
  setTimeout(()=>{ g.remove(); el.classList.remove('sv-land0'); el.classList.add('sv-land'); setTimeout(()=>el.classList.remove('sv-land'),380); },230); }
{ const d0=svDragStart; svDragStart=function(e){ if(CUR==='surv'&&e.shiftKey&&e.button===0){ const s=e.currentTarget, src=s&&s.dataset.src; if(src){ e.preventDefault(); e.stopPropagation(); svShiftMove(src,s.getBoundingClientRect()); return; } } return d0.apply(this,arguments); }; }
/* dica no rodapé */
{ const f0=svInvFoot; svInvFoot=function(){ const r=f0.apply(this,arguments); try{ const k=SVI.el&&SVI.el.querySelector('.sv2ft > .sv2k'); if(k&&!k.dataset.svs){ k.dataset.svs=1; k.textContent+=' Shift+clique manda direto para o outro lado.'; } }catch(e){} return r; }; }

/* ---------------- progresso no espaço: enche de baixo para cima ---------------- */
v9Css(`.sv-fly{position:fixed;z-index:96;pointer-events:none;transform:translate(-50%,-50%);transition:left .22s cubic-bezier(.4,0,.2,1),top .22s cubic-bezier(.4,0,.2,1),opacity .22s,transform .22s;background:rgba(40,36,30,.9);border:1px solid #c9a24a;border-radius:3px}
.sv-fly svg,.sv-fly img{position:absolute;inset:9px;width:calc(100% - 18px);height:calc(100% - 18px)}
#svinv .sv2sl.sv-land0{border-color:rgba(201,162,74,.5)}#svinv .sv2sl.sv-land{animation:svLand .38s ease-out}
@keyframes svLand{0%{box-shadow:0 0 0 0 rgba(224,180,80,.0),inset 0 0 0 40px rgba(224,180,80,.35)}100%{box-shadow:0 0 0 6px rgba(224,180,80,0),inset 0 0 0 40px rgba(224,180,80,0)}}
#svinv .sv-dpg{position:absolute;left:0;right:0;bottom:0;height:0;z-index:3;pointer-events:none;background:linear-gradient(0deg,rgba(224,180,80,.46),rgba(224,180,80,.2));border-top:2px solid rgba(255,224,150,.9);box-shadow:0 -3px 8px rgba(255,210,120,.25)}
#svinv .sv2sl.sv-busy svg,#svinv .sv2sl.sv-busy img{filter:saturate(.6) brightness(.85)}
#svinv .sv2sl.sv-busy::after{content:attr(data-svp);position:absolute;left:4px;top:3px;z-index:4;font-size:10px;color:#ffe2a0;text-shadow:0 1px 2px #000;letter-spacing:.06em}
.sv-shard{position:fixed;z-index:96;width:5px;height:5px;pointer-events:none;background:#b89a6a;border-radius:1px;transition:transform .5s cubic-bezier(.2,.7,.4,1),opacity .5s}`);
function svISBusyItem(){ if(!SVU.it) return null; if(typeof SVDS!=='undefined'&&SVDS.it&&(SVU.it.id==='_des'||SVU.it.id==='_desm')) return SVDS.it; return SVB.items.indexOf(SVU.it)>=0?SVU.it:null; }
v9On('always',()=>{ if(!SVI.open||!SVI.el) return; const it=svISBusyItem(); const want=it&&it.s!=null?SVI.el.querySelector(`[data-src="b:${it.s}"]`):null;
  for(const el of SVI.el.querySelectorAll('.sv2sl.sv-busy')) if(el!==want){ el.classList.remove('sv-busy'); const g=el.querySelector('.sv-dpg'); if(g) g.remove(); }
  if(!want) return; let g=want.querySelector('.sv-dpg'); if(!g){ g=document.createElement('i'); g.className='sv-dpg'; want.appendChild(g); want.classList.add('sv-busy'); }
  const k=clamp(SVU.t/Math.max(0.01,SVU.dur),0,1); g.style.height=(k*100).toFixed(1)+'%'; want.dataset.svp=SVU.it.id==='_des'||SVU.it.id==='_desm'?'DESMONTANDO':'USANDO'; });
/* fim do desmontar: lascas saltam do espaço */
{ const d0=svDesDone; svDesDone=function(){ const it=SVDS.it, el=SVI.open&&SVI.el&&it&&it.s!=null?SVI.el.querySelector(`[data-src="b:${it.s}"]`):null, rc=el?el.getBoundingClientRect():null;
    const r=svISQuiet(()=>d0.apply(this,arguments)); svIS('des_fim'); try{ Snd.sample('wood_break',{vol:0.3,rate:1.6}); }catch(e){}
    if(rc){ for(let i=0;i<10;i++){ const s=v9El('div','sv-shard'); s.style.left=(rc.left+rc.width/2)+'px'; s.style.top=(rc.top+rc.height/2)+'px'; s.style.background=['#b89a6a','#8a8e90','#6e4a2a','#c9a24a'][i%4]; document.body.appendChild(s);
        const a=Math.random()*Math.PI*2, d=28+Math.random()*40; requestAnimationFrame(()=>{ s.style.transform=`translate(${Math.cos(a)*d}px,${Math.sin(a)*d-14}px) rotate(${Math.random()*360}deg)`; s.style.opacity='0'; }); setTimeout(()=>s.remove(),560); } }
    return r; }; }
{ const s0=svDesStart; svDesStart=function(){ if(CUR!=='surv') return s0.apply(this,arguments); const u=SVU.it; const r=svISQuiet(()=>s0.apply(this,arguments)); if(SVU.it&&SVU.it!==u) svIS('craft_ini'); else svIS('negado'); return r; }; }
