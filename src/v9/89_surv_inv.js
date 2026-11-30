/* ================= v9 · SOBREVIVÊNCIA · INVENTÁRIO (TAB) ESTILO ARC RAIDERS =================
   · Tab (ou I) abre o inventário normal (personagem + mochila). E num recipiente abre o mesmo inventário com uma coluna a mais à esquerda,
     com os itens do recipiente sendo revelados (um monte no chão do lado também aparece). Centro: o Sargento em 3D, com os espaços de equipamento
     (arma 1, arma 2, corpo a corpo, mochila) e vida/fome/sede/ferimentos. Direita: a mochila em espaços (bolsos 6, mochilas 12/18/24)
   · os itens de um móvel aparecem um por vez (um giro com "?" e depois o item, com a cor da raridade)
   · arrastar e soltar entre os três lados e nos espaços de equipamento; clique: pegar / usar / equipar / desequipar;
     botão direito: largar (mochila) ou pegar 1 (móvel); R pega tudo; Tab, I, E ou Esc fecha. O tempo não para */
const SVI={open:false,el:null,cont:null,hover:null,t0:0,revT:0,drag:null};
const SVRAR={comum:['#8a8a84','COMUM'],incomum:['#5aae5a','INCOMUM'],raro:['#4a8ad8','RARO'],epico:['#a35ad8','ÉPICO'],lend:['#e0a030','LENDÁRIO']};
function svRar(it){ const id=it.id;
  if(id==='w'){ const w=it.w; return w==='mg42'||w==='ptrs'?'lend':w==='stg44'||w==='bar'||w==='ppsh'?'epico':w==='m1911'||w==='db'?'incomum':'raro'; }
  if(id.startsWith('m:')) return id==='m:b50'?'raro':'incomum';
  if(id==='m_militar') return 'epico'; if(id==='m_trilha'||id==='kit'||id==='antibiotico'||id==='racao'||id==='pecas') return 'raro';
  if(id==='m_escolar'||id==='analgesico'||id==='bandagem'||id==='polvora'||id==='molas') return 'incomum';
  const c=(SVIT[id]||{}).cat; if(c==='melee') return id==='machado'||id==='taco_pregos'?'raro':'incomum'; return 'comum'; }
const SVVERB={comida:'comer',bebida:'beber',med:'usar',util:'usar',melee:'empunhar',pack:'vestir',arma:'pôr na mão'};

/* ---------------- ícones (SVG simples, 48×48) ---------------- */
function svIcon(it){ const id=it.id, c=svItCat(it); const S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">', E='</svg>';
  const can=(a,b)=>`<rect x="15" y="12" width="18" height="26" rx="3" fill="${a}" stroke="#1a1612" stroke-width="2"/><rect x="15" y="19" width="18" height="10" fill="${b}"/><path d="M15 15h18M15 35h18" stroke="#1a1612" stroke-width="1.5"/>`;
  let g='';
  if(id==='bancada') return S0+'<path d="M6 18h36v5H6z" fill="#a87a4a" stroke="#1a1612" stroke-width="2"/><path d="M9 23v17M39 23v17M9 33h30" stroke="#8a6038" stroke-width="3"/><rect x="12" y="12" width="8" height="6" fill="#3a4a6a" stroke="#1a1612" stroke-width="1.5"/><path d="M26 15h10" stroke="#b0201a" stroke-width="3"/>'+E;
  if(id==='w'){ const W=WEAPONS[it.w]||{}; const k=it.w==='python'?'rev':W.pellets?'sg':W.scope||it.w==='ptrs'||it.w==='kar98k'?'sn':it.w==='m1911'?'pi':(W.mag>=60||it.w==='bar')?'lmg':W.auto?'smg':'rf';
    const P={pi:'M8 20h24l2 3h4v4H24l-2 8h-7l2-8H8z',rev:'M6 20h18l3-3h4v8h4v3H23l-2 8h-7l2-8h-4l-1-3H6z',sg:'M3 20h34l4 2v3H22l-6 9h-6l4-9H3z',sn:'M2 21h30l2-4h6v4h6v3H22l-6 9h-6l4-9H2zM14 15h10v4H14z',lmg:'M2 20h36l3 2v3H30l-2 9h-5l1-9h-8l-4 6H7l2-6H2zM24 26h4v6h-4z',smg:'M6 20h28l3 2v3H24l-1 4h-4l-2 6h-6l2-6h-2v-4H6zM24 25h3v8h-3z',rf:'M2 21h34l4 1v3H22l-5 9h-6l3-9H2z'}[k];
    g=`<path d="${P}" fill="#2a2c2e" stroke="#c8c2b4" stroke-width="1.4"/>`; }
  else if(id.startsWith('m:')){ const col={p9:'#c8a040',p357:'#d8b050',c12:'#b8302a',r556:'#c8a040',r762:'#b89038',b50:'#d8c060'}[id.slice(2)]||'#c8a040';
    for(let i=0;i<3;i++){ const x=12+i*9; g+=`<rect x="${x}" y="18" width="7" height="20" rx="1" fill="${col}" stroke="#1a1612" stroke-width="1.5"/><path d="M${x} 18q3.5-8 7 0" fill="#9a7a4a" stroke="#1a1612" stroke-width="1.5"/>`; } }
  else if(c==='melee'){ g={taco:'<path d="M10 40l4 2 22-26c3-4 0-8-4-6z" fill="#b08050" stroke="#1a1612" stroke-width="2"/>',taco_pregos:'<path d="M10 40l4 2 22-26c3-4 0-8-4-6z" fill="#9a7048" stroke="#1a1612" stroke-width="2"/><path d="M28 12l3-3M33 16l3-2M30 19l4 0M25 17l-1-3" stroke="#d0d0d0" stroke-width="2"/>',
      pe_de_cabra:'<path d="M12 40L34 10q4-4 6 1" stroke="#8a1e18" stroke-width="4"/><path d="M12 40l-3-1" stroke="#8a1e18" stroke-width="4"/>',facao:'<path d="M9 39l5 3 4-5-4-4z" fill="#222" stroke="#999" stroke-width="1.2"/><path d="M15 34L36 8q5 2 2 7L19 37z" fill="#c8ccd0" stroke="#1a1612" stroke-width="1.6"/>',
      machado:'<path d="M14 42L32 10" stroke="#9a6a3a" stroke-width="4"/><path d="M27 8l12 4-4 10-10-6z" fill="#b0201a" stroke="#1a1612" stroke-width="1.6"/>',cano_m:'<path d="M12 40L36 10" stroke="#7a7e80" stroke-width="5"/><path d="M12 40l5-6" stroke="#2a2a2a" stroke-width="6"/>'}[id]||'<path d="M12 40L36 10" stroke="#aaa" stroke-width="4"/>'; }
  else if(c==='mat'){ g={sucata:'<path d="M10 30l8-12 10 4 8-6 4 14-10 8-12-2z" fill="#7a7e80" stroke="#1a1612" stroke-width="2"/><circle cx="22" cy="28" r="3" fill="#4a4e50"/>',
      molas:'<path d="M14 12h20M14 36h20M16 12l16 4-16 4 16 4-16 4 16 4-16 4" stroke="#b8bcc0" stroke-width="2.4"/>',
      pecas:'<circle cx="24" cy="24" r="9" fill="#5a5e60" stroke="#1a1612" stroke-width="2"/><path d="M24 9v6M24 33v6M9 24h6M33 24h6M13 13l4 4M31 31l4 4M35 13l-4 4M13 35l4-4" stroke="#8a8e90" stroke-width="4"/><circle cx="24" cy="24" r="3" fill="#1a1612"/>',
      pano:'<path d="M10 16l14-4 14 4v18l-14 4-14-4z" fill="#a89a80" stroke="#1a1612" stroke-width="2"/><path d="M10 22l14 4 14-4" stroke="#7a6e5a" stroke-width="1.5"/>',
      fita:'<circle cx="24" cy="24" r="12" fill="#a8a8a0" stroke="#1a1612" stroke-width="2"/><circle cx="24" cy="24" r="5" fill="#1a1612"/>',
      madeira:'<path d="M6 20l30-8 6 4-30 8z" fill="#b08050" stroke="#1a1612" stroke-width="1.6"/><path d="M6 20v8l6 4v-8M12 32l30-8v-8" fill="#8a6038" stroke="#1a1612" stroke-width="1.6"/>',
      pregos:'<path d="M14 10v26M24 10v26M34 10v26" stroke="#c0c0c0" stroke-width="2.5"/><path d="M10 10h8M20 10h8M30 10h8" stroke="#c0c0c0" stroke-width="3"/>',
      polvora:'<path d="M14 18q0-6 10-6t10 6v16q0 6-10 6t-10-6z" fill="#4a4a40" stroke="#1a1612" stroke-width="2"/><path d="M18 26h12" stroke="#c8452e" stroke-width="3"/>',
      cano:'<path d="M8 32L36 14" stroke="#6a6e70" stroke-width="8"/><path d="M8 32L36 14" stroke="#9a9ea0" stroke-width="2"/>'}[id]||'<rect x="12" y="12" width="24" height="24" fill="#777"/>'; }
  else if(c==='pack') g=`<path d="M14 16q0-6 10-6t10 6v22q0 3-3 3H17q-3 0-3-3z" fill="${id==='m_militar'?'#4e5a3a':id==='m_trilha'?'#3a5a7a':'#8a3a3a'}" stroke="#1a1612" stroke-width="2"/><rect x="18" y="26" width="12" height="9" rx="2" fill="rgba(0,0,0,.3)" stroke="#1a1612" stroke-width="1.5"/><path d="M20 10q4-4 8 0" stroke="#1a1612" stroke-width="2"/>`;
  else if(c==='med'){ g=id==='kit'?'<rect x="9" y="15" width="30" height="22" rx="3" fill="#e8e4dc" stroke="#1a1612" stroke-width="2"/><path d="M24 20v12M18 26h12" stroke="#c8302a" stroke-width="4"/><path d="M19 15v-3h10v3" stroke="#1a1612" stroke-width="2"/>'
      :id==='analgesico'||id==='antibiotico'?`<rect x="14" y="16" width="20" height="24" rx="3" fill="${id==='antibiotico'?'#e8d4a8':'#e8e8e8'}" stroke="#1a1612" stroke-width="2"/><rect x="13" y="10" width="22" height="7" rx="2" fill="${id==='antibiotico'?'#3a7a3a':'#c8302a'}" stroke="#1a1612" stroke-width="2"/><path d="M19 28h10" stroke="#888" stroke-width="2"/>`
      :'<rect x="12" y="14" width="24" height="20" rx="10" fill="#e8e0d0" stroke="#1a1612" stroke-width="2"/><path d="M24 14v20" stroke="#c8bba6" stroke-width="2"/><path d="M21 24h6M24 21v6" stroke="#c8302a" stroke-width="2.5"/>'; }
  else if(c==='util') g='<rect x="16" y="12" width="16" height="26" rx="2" fill="#2a2a2a" stroke="#c8c2b4" stroke-width="1.6"/><rect x="21" y="8" width="6" height="4" fill="#c8c2b4"/><path d="M16 30h16" stroke="#c8a040" stroke-width="5"/>';
  else if(c==='comida') g={feijao:can('#8a8a86','#a83a2a'),sardinha:'<rect x="9" y="17" width="30" height="16" rx="7" fill="#9aa0a4" stroke="#1a1612" stroke-width="2"/><path d="M14 25h20" stroke="#3a5a8a" stroke-width="4"/>',
      biscoito:'<rect x="9" y="14" width="30" height="20" rx="3" fill="#d8a040" stroke="#1a1612" stroke-width="2"/><circle cx="18" cy="24" r="4" fill="#8a5a2a"/><circle cx="30" cy="24" r="4" fill="#8a5a2a"/>',
      chocolate:'<rect x="11" y="12" width="26" height="24" rx="2" fill="#5a3420" stroke="#1a1612" stroke-width="2"/><path d="M11 20h26M11 28h26M20 12v24M28 12v24" stroke="#3a2010" stroke-width="1.5"/>',
      maca:'<circle cx="24" cy="27" r="11" fill="#b82a22" stroke="#1a1612" stroke-width="2"/><path d="M24 16q1-6 6-6" stroke="#5a3a1a" stroke-width="2"/>',
      racao:'<rect x="10" y="12" width="28" height="26" rx="2" fill="#6a6a40" stroke="#1a1612" stroke-width="2"/><path d="M10 20h28" stroke="#3a3a20" stroke-width="2"/>'}[id]||can('#888','#aa7');
  else if(c==='bebida') g=id==='agua'?'<path d="M19 8h10v5l3 4v21q0 3-3 3H19q-3 0-3-3V17l3-4z" fill="rgba(110,170,220,.55)" stroke="#d8e4ec" stroke-width="2"/><rect x="16" y="22" width="16" height="8" fill="#3a7ab8"/>'
      :id==='suco'?'<path d="M14 16l4-6h12l4 6v24H14z" fill="#e8a030" stroke="#1a1612" stroke-width="2"/><path d="M14 22h20" stroke="#1a1612" stroke-width="1.5"/>':can(id==='cerveja'?'#c8a040':'#b82a22',id==='cerveja'?'#e8e0c8':'#e8e0e0');
  return S0+g+E; }

/* ---------------- abrir e fechar ---------------- */
v9Css(`#svinv{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(16,18,22,.94),rgba(3,4,5,.98));font-family:"Special Elite",monospace;color:#e8e2d4;user-select:none}
#svinv .sv2iw{display:flex;gap:22px;align-items:stretch;padding:10px}
#svinv .sv2pn{display:flex;flex-direction:column;gap:8px}#svinv .sv2ph{display:flex;justify-content:space-between;align-items:baseline;gap:14px;border-bottom:1px solid rgba(255,255,255,.12);padding-bottom:6px}
#svinv .sv2ph b{font:700 17px "Stardos Stencil",Impact,sans-serif;letter-spacing:.18em}#svinv .sv2ph small{font-size:12px;color:#a8a090}
#svinv .sv2gr{display:grid;grid-template-columns:repeat(4,74px);grid-auto-rows:74px;gap:6px;align-content:start}
#svinv .sv2gr.sv2cont{min-height:244px;max-height:min(62vh,560px);overflow-y:auto;padding-right:4px}
#svinv .sv2sl{position:relative;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);border-radius:3px;overflow:hidden}
#svinv .sv2sl.sv2lock{background:rgba(0,0,0,.35);border-style:dashed;border-color:rgba(255,255,255,.05)}
#svinv .sv2sl.sv2it{cursor:grab;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02))}#svinv .sv2sl.sv2it:hover{border-color:rgba(255,255,255,.35)}
#svinv .sv2sl svg{position:absolute;inset:9px 9px 13px 9px;width:auto;height:auto}
#svinv .sv2sl .sv2q{position:absolute;right:4px;bottom:6px;font-size:12px;color:#f2ece0;text-shadow:0 1px 2px #000}
#svinv .sv2sl .sv2rb{position:absolute;left:0;right:0;bottom:0;height:3px}
#svinv .sv2sl .sv2du{position:absolute;left:4px;top:3px;font-size:10px;color:#c8bba6}
#svinv .sv2sl.sv2over{outline:2px solid #c9a24a;outline-offset:-2px}#svinv .sv2sl.sv2drag{opacity:.25}
#svinv .sv2sl.sv2hid{background:rgba(0,0,0,.4)}#svinv .sv2sl.sv2hid::after{content:"?";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 22px "Stardos Stencil",Impact;color:#4a4a44}
#svinv .sv2sl.sv2rev::before{content:"";position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid rgba(255,255,255,.12);border-top-color:#c9a24a;animation:svspin .6s linear infinite}
#svinv .sv2sl.sv2pop{animation:svpop .35s ease-out}@keyframes svspin{to{transform:rotate(360deg)}}@keyframes svpop{0%{transform:scale(.6);filter:brightness(2.2)}100%{transform:scale(1);filter:none}}
#svinv .sv2ce{width:330px;display:flex;flex-direction:column;align-items:center;gap:8px}
#svinv .sv2cv{position:relative;width:330px;height:380px;background:radial-gradient(ellipse at 50% 60%,rgba(201,162,74,.12),rgba(0,0,0,0) 65%)}
#svinv .sv2cv canvas{width:330px;height:380px;display:block}
#svinv .sv2eq{position:absolute;width:86px;height:74px}#svinv .sv2eq .sv2lb{position:absolute;left:0;right:0;top:-16px;font-size:10px;letter-spacing:.14em;color:#9a9080;text-align:center}
#svinv .sv2eq .sv2sl{width:100%;height:100%}
#svinv .sv2st{width:100%;display:flex;flex-direction:column;gap:4px;font-size:11px;color:#c8bba6}#svinv .sv2st .sv2r{display:flex;align-items:center;gap:8px}#svinv .sv2st .sv2r span{width:42px}
#svinv .sv2st .sv2b{flex:1;height:6px;background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.1)}#svinv .sv2st .sv2b i{display:block;height:100%}
#svinv .sv2st .sv2w{color:#ff6a50;min-height:14px}
#svinv .sv2bt{display:flex;gap:8px;justify-content:flex-end}#svinv button.svb{all:unset;font:12px "Special Elite",monospace;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#efe6d2;padding:6px 12px;cursor:pointer}#svinv button.svb:hover{background:rgba(201,162,74,.3)}
#svinv .sv2ft{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);width:min(900px,92vw);min-height:54px;background:rgba(10,10,12,.85);border:1px solid rgba(255,255,255,.1);padding:8px 14px;font-size:13px;color:#c8bba6;display:flex;flex-direction:column;gap:3px}
#svinv .sv2ft b{color:#f2ece0;font-size:15px}#svinv .sv2ft .sv2rr{font-size:11px;letter-spacing:.14em}#svinv .sv2ft .sv2k{color:#8a8070;font-size:12px}
#svinv .sv2ft .sv2pb{height:8px;background:#0e0c0a;border:1px solid #3a3226}#svinv .sv2ft .sv2pb i{display:block;height:100%;background:#c9a24a}
#svinvghost{position:fixed;z-index:95;width:66px;height:66px;pointer-events:none;opacity:.9;transform:translate(-50%,-50%);background:rgba(30,30,30,.85);border:1px solid #c9a24a;border-radius:3px}#svinvghost svg{width:100%;height:100%}`);
function svInvOpen(cont){ if(CUR!=='surv'||G.state!=='playing') return; if(SVI.open) svInvClose(true); try{ svCraftClose(true); }catch(e){} try{ svMapClose(); }catch(e){}
  SVI.cont=cont||SVC.piles.find(p=>Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<1.6&&p.items.length)||{type:'chao',virt:true,items:[]};
  SVI.side=!SVI.cont.virt;   // a coluna do recipiente só aparece quando há um (E num móvel, ou um monte no chão aqui do lado)
  SVI.open=true; SVI.t0=performance.now(); SVI.revT=0; const el=v9El('div',''); el.id='svinv'; document.body.appendChild(el); SVI.el=el; if(document.pointerLockElement) document.exitPointerLock();
  el.addEventListener('contextmenu',e=>e.preventDefault()); el.addEventListener('mousedown',e=>{ if(e.target===el) svInvClose(); });
  IN.fire=false; IN.ads=false; svInvDraw(); try{ Snd.ui('tab'); }catch(e){} svCharView(true); }
function svInvClose(quiet){ if(!SVI.open) return; SVI.open=false; svDragEnd(); if(SVI.el) SVI.el.remove(); SVI.el=null; SVI.cont=null; SVI.hover=null; svPileClean(); svCharView(false);
  if(!quiet&&G.state==='playing'&&!isTouch) try{ requestLock(); }catch(e){} }
// abrir pelo móvel: os itens ainda não vistos vão aparecendo um por vez
function svRevTime(){ const T=SVLT[SVI.cont.type]; return 0.32+0.22*Math.min(2,(T&&T.t)||1); }
v9On('always',dt=>{ if(!SVI.open||!SVI.cont) return; const c=SVI.cont; const next=c.items.findIndex(it=>it.rv===0||it.rv===0.5); if(next<0) return;
  const it=c.items[next]; if(it.rv===0){ it.rv=0.5; SVI.revT=0; svInvDraw(); return; } SVI.revT+=Math.min(0.1,dt||0.016);
  if(SVI.revT>=svRevTime()){ delete it.rv; it._pop=1; const r=svRar(it); try{ r==='epico'||r==='lend'?Snd.ui('unlock'):r==='raro'?Snd.ui('levelup'):Snd.ui('tick'); }catch(e){} svInvDraw(); } });
const svShown=it=>it.rv===undefined;

/* ---------------- desenho ---------------- */
function svCell(it,drop,src,opt){ opt=opt||{}; if(!it) return `<div class="sv2sl${opt.lock?' sv2lock':''}" data-drop="${drop}"></div>`;
  if(it.rv===0) return `<div class="sv2sl sv2hid" data-drop="${drop}"></div>`; if(it.rv===0.5) return `<div class="sv2sl sv2hid sv2rev" data-drop="${drop}"></div>`;
  const r=SVRAR[svRar(it)][0]; let q=''; if(it.id==='w') q=(it.mag|0)+'/'+(WEAPONS[it.w]?WEAPONS[it.w].mag:0); else if((it.q||1)>1||it.id.startsWith('m:')) q='×'+(it.q||1);
  const du=SVMEL[it.id]&&it.dur!=null?Math.round(it.dur/SVMEL[it.id].dur*100)+'%':''; const pop=it._pop?' sv2pop':''; if(it._pop) delete it._pop;
  return `<div class="sv2sl sv2it${pop}" data-drop="${drop}" data-src="${src}" style="box-shadow:inset 0 -14px 18px -14px ${r}">${svIcon(it)}<span class="sv2q">${q}</span>${du?`<span class="sv2du">${du}</span>`:''}<span class="sv2rb" style="background:${r}"></span></div>`; }
function svInvDraw(){ const el=SVI.el; if(!el) return; const c=SVI.cont, T=SVLT[c.type]||{n:'Chão'};
  const nS=svSlots(), MAXS=24; let bag=''; for(let k=0;k<MAXS;k++){ const it=SVB.items.find(q=>q.s===k); bag+=k<nS?svCell(it,'b:'+k,'b:'+k):svCell(null,'x',null,{lock:1}); }
  // itens que por algum motivo ficaram sem espaço válido (troca para mochila menor) aparecem no fim
  for(const it of SVB.items) if(it.s==null||it.s>=nS){ const k=svFreeSlot(); if(k>=0) it.s=k; }
  let cn=''; const nc=Math.max(8,Math.ceil((c.items.length+1)/4)*4); for(let k=0;k<nc;k++) cn+=svCell(c.items[k],'c:'+k,c.items[k]?'c:'+k:null);
  const w0=Wp.inv[0]?svWX(Wp.inv[0],{id:'w',w:Wp.inv[0].id,mag:Wp.inv[0].mag}):null, w1=Wp.inv[1]?svWX(Wp.inv[1],{id:'w',w:Wp.inv[1].id,mag:Wp.inv[1].mag}):null;
  const mel=SVB.melee, pk=SVB.pack?{id:SVB.pack,q:1}:null; const pend=c.items.filter(it=>it.rv!==undefined).length;
  const eq=(lb,it,key,x,y)=>`<div class="sv2eq" style="left:${x}px;top:${y}px"><div class="sv2lb">${lb}</div>${svCell(it,'e:'+key,it?'e:'+key:null)}</div>`;
  const wn=SVW&&SVW.wounds?SVW.wounds.length:0;
  el.innerHTML=`<div class="sv2iw">
    <div class="sv2pn" style="${SVI.side?'':'display:none'}"><div class="sv2ph"><b>${c.virt?'CHÃO':(T.n||'').toUpperCase()}</b><small>${pend?'revistando…':c.items.length+(c.items.length===1?' item':' itens')}</small></div><div class="sv2gr sv2cont" data-drop="c">${cn}</div>
      <div class="sv2bt"><button type="button" class="svb" data-a="all">Pegar tudo (R)</button></div></div>
    <div class="sv2ce"><div class="sv2ph" style="width:100%"><b>SARGENTO MOREIRA</b><small>${SVB.pack?SVIT[SVB.pack].n:'sem mochila'}</small></div>
      <div class="sv2cv" id="svcv">${eq('ARMA 1',w0,'w0',0,26)}${eq('ARMA 2',w1,'w1',0,126)}${eq('CORPO A CORPO',mel,'mel',244,26)}${eq('MOCHILA',pk,'pack',244,126)}</div>
      <div class="sv2st"><div class="sv2r"><span>VIDA</span><div class="sv2b"><i style="width:${Math.max(0,P.hp/P.maxHp*100)}%;background:#c8452e"></i></div><span style="width:auto">${Math.ceil(P.hp)}</span></div>
        <div class="sv2r"><span>FOME</span><div class="sv2b"><i style="width:${typeof SVN!=='undefined'?SVN.fome:100}%;background:#c8a24a"></i></div></div><div class="sv2r"><span>SEDE</span><div class="sv2b"><i style="width:${typeof SVN!=='undefined'?SVN.sede:100}%;background:#5a9ad8"></i></div></div>
        <div class="sv2w">${wn?`Sangrando (${wn})`:''}${SVW&&SVW.infected&&SVW.inf>=15?' · Infectado '+Math.round(SVW.inf)+'%':''}</div></div></div>
    <div class="sv2pn"><div class="sv2ph"><b>MOCHILA</b><small>${SVB.items.length} / ${nS} espaços</small></div><div class="sv2gr" data-drop="bag">${bag}</div>
      <div class="sv2bt"><button type="button" class="svb" data-a="craft">Fabricar (K)</button></div></div></div><div class="sv2ft"></div>`;
  for(const s of el.querySelectorAll('.sv2sl.sv2it')){ s.addEventListener('mousedown',svDragStart); s.addEventListener('mouseenter',()=>{ SVI.hover=s.dataset.src; svInvFoot(); }); s.addEventListener('mouseleave',()=>{ if(SVI.hover===s.dataset.src){ SVI.hover=null; svInvFoot(); } }); }
  el.querySelector('[data-a=all]').onclick=e=>{ e.stopPropagation(); svTakeAll(); };
  el.querySelector('[data-a=craft]').onclick=e=>{ e.stopPropagation(); svInvClose(true); svCraftOpen(); };
  el.querySelector('.sv2iw').addEventListener('mousedown',e=>e.stopPropagation());
  svInvFoot(); svCharView(true); }
function svItemAt(src){ if(!src) return null; const [w,k]=src.split(':'); if(w==='b') return SVB.items.find(q=>q.s===+k)||null; if(w==='c') return SVI.cont.items[+k]||null;
  if(k==='w0'||k==='w1'){ const s=Wp.inv[k==='w0'?0:1]; return s?svWX(s,{id:'w',w:s.id,mag:s.mag}):null; } if(k==='mel') return SVB.melee||null; if(k==='pack') return SVB.pack?{id:SVB.pack,q:1}:null; return null; }
function svInvFoot(){ const f=SVI.el&&SVI.el.querySelector('.sv2ft'); if(!f) return; let h='';
  if(SVU.it) h=`<b>${SVU.label}</b><div class="sv2pb"><i style="width:${Math.round(SVU.t/SVU.dur*100)}%"></i></div>`;
  else { const it=svItemAt(SVI.hover); if(it&&svShown(it)){ const w=SVI.hover[0], cat=svItCat(it), R=SVRAR[svRar(it)], D=SVIT[it.id];
      const act=w==='c'?(cat==='pack'?'clique: vestir':'clique: pegar · botão direito: pegar 1'):w==='e'?'clique: guardar na mochila':(cat==='arma'||cat==='melee'||cat==='pack'||(D&&D.use))?'clique: '+SVVERB[cat]+' · botão direito: largar':'botão direito: largar';
      h=`<b>${svItN(it)}</b><span class="sv2rr" style="color:${R[0]}">${R[1]}</span><span>${svItD(it)}</span><span class="sv2k">${act} · arraste para mover</span>`; }
    else h=SVI.side?'<span class="sv2k">Arraste os itens entre o recipiente, a mochila e os espaços do personagem. Clique para pegar ou usar. R pega tudo. Tab fecha.</span>':'<span class="sv2k">Arraste para organizar e equipar. Clique para usar. Botão direito larga no chão. Tab fecha.</span>'; }
  f.innerHTML=h; }
v9On('always',()=>{ if(SVI.open&&SVU.it){ const b=SVI.el&&SVI.el.querySelector('.sv2ft .sv2pb i'); if(b) b.style.width=Math.round(SVU.t/SVU.dur*100)+'%'; else svInvFoot(); } if(SVI.open&&!SVU.it&&SVI._used){ SVI._used=0; svInvDraw(); } if(SVU.it) SVI._used=1; });

/* ---------------- arrastar e soltar ---------------- */
function svDragStart(e){ const s=e.currentTarget, src=s.dataset.src; if(!src) return; e.preventDefault(); e.stopPropagation();
  if(e.button===2){ svQuick(src,true); return; } if(e.button!==0) return;
  SVI.drag={src,x:e.clientX,y:e.clientY,on:false,el:s};
  addEventListener('mousemove',svDragMove,true); addEventListener('mouseup',svDragUp,true); }
function svDragMove(e){ const d=SVI.drag; if(!d) return; if(!d.on&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>5){ d.on=true; const it=svItemAt(d.src); const g=v9El('div','',svIcon(it||{id:'x'})); g.id='svinvghost'; document.body.appendChild(g); d.g=g; d.el.classList.add('sv2drag'); }
  if(!d.on) return; d.g.style.left=e.clientX+'px'; d.g.style.top=e.clientY+'px';
  const t=document.elementFromPoint(e.clientX,e.clientY); const tgt=t&&t.closest('[data-drop]'); if(d.over&&d.over!==tgt) d.over.classList.remove('sv2over'); if(tgt&&tgt.classList.contains('sv2sl')){ tgt.classList.add('sv2over'); d.over=tgt; } else d.over=null; }
function svDragUp(e){ const d=SVI.drag; removeEventListener('mousemove',svDragMove,true); removeEventListener('mouseup',svDragUp,true); if(!d) return;
  if(!d.on){ SVI.drag=null; svQuick(d.src,false); return; }
  const t=document.elementFromPoint(e.clientX,e.clientY); const tgt=t&&t.closest('[data-drop]'); svDragEnd();
  // solto fora dos painéis (ou num espaço travado): vai para o chão aos pés do jogador
  const out=!tgt||tgt.dataset.drop==='x'||!(t.closest('.sv2pn')||t.closest('.sv2ce'));
  if(out){ if(!d.src.startsWith('c:')) svDropGround(d.src); } else svMove(d.src,tgt.dataset.drop); svInvDraw(); }
function svDropGround(src){ const got=svPull(src); if(!got) return; delete got.s; const p=svPileAt(P.pos.x,P.pos.z,'chao'); svStackIn(p.items,got); if(SVI.cont&&SVI.cont.virt){ p.items.push(...SVI.cont.items.filter(q=>!p.items.includes(q))); SVI.cont=p; SVI.side=true; }
  if(src==='e:pack') svPackOverflow(); try{ Snd.place(); }catch(e){} toast('Largou no chão: '+svItN(got)+((got.q||1)>1?' ×'+got.q:'')); }
function svDragEnd(){ const d=SVI.drag; if(!d) return; if(d.g) d.g.remove(); if(d.el) d.el.classList.remove('sv2drag'); if(d.over) d.over.classList.remove('sv2over'); SVI.drag=null; removeEventListener('mousemove',svDragMove,true); removeEventListener('mouseup',svDragUp,true); }
// tira um item da origem (devolve o objeto) / põe de volta se der errado
function svPull(src){ const [w,k]=src.split(':');
  if(w==='b'){ const it=SVB.items.find(q=>q.s===+k); if(!it||SVU.it===it) return null; SVB.items.splice(SVB.items.indexOf(it),1); return it; }
  if(w==='c'){ const it=SVI.cont.items[+k]; if(!it||!svShown(it)) return null; SVI.cont.items.splice(+k,1); return it; }
  if(k==='w0'||k==='w1'){ const i=k==='w0'?0:1, s=Wp.inv[i]; if(!s) return null; Wp.inv.splice(i,1); Wp.cur=Math.max(0,Math.min(Wp.cur,Wp.inv.length-1)); Wp.reloading=false; Wp.swapT=0.45; setGunModel(); hudAmmo(); return svWX(s,{id:'w',w:s.id,mag:s.mag|0,q:1}); }
  if(k==='mel'){ const it=SVB.melee; SVB.melee=null; try{ hudAmmo(); }catch(e){} return it||null; }
  if(k==='pack'){ if(!SVB.pack) return null; const id=SVB.pack; SVB.pack=null; return {id,q:1}; } return null; }
function svToCont(it){ let c=SVI.cont; if(c.virt){ const p=svPileAt(P.pos.x,P.pos.z,'chao'); p.items.push(...c.items); c=SVI.cont=p; SVI.side=true; } delete it.s; svStackIn(c.items,it); }
function svToBag(it,slot){ const n=svBagAdd(it,slot); if(n<(it.q||1)){ const rest=Object.assign({},it,{q:(it.q||1)-n}); svToCont(rest); if(!n){ toast('A mochila está cheia.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return false; } } return true; }
function svEquipW(it,i){ const s=svWX(it,{id:it.w,lvl:0,mag:it.mag|0,reserve:0}); let old=null; if(i<Wp.inv.length){ old=Wp.inv[i]; Wp.inv[i]=s; } else Wp.inv.push(s); if(Wp.inv.length>v9Slots()) old=Wp.inv.pop();
  Wp.cur=Math.min(i,Wp.inv.length-1); Wp.knifeOut=false; Wp.kAct=null; Wp.reloading=false; Wp.swapT=0.45; setGunModel(); try{ svAmmoSync(); }catch(e){} hudAmmo(); try{ Snd.place(); }catch(e){} return old?svWX(old,{id:'w',w:old.id,mag:old.mag|0,q:1}):null; }
function svWearPack(id){ const old=SVB.pack; SVB.pack=id; try{ Snd.place(); }catch(e){} if(old) return {id:old,q:1}; return null; }
// o que sobrar depois de trocar de mochila (menor) vai para o móvel/chão
function svPackOverflow(){ const n=svSlots(); for(const it of SVB.items.slice()) if(it.s>=n){ const k=svFreeSlot(); if(k>=0&&k<n) it.s=k; else { SVB.items.splice(SVB.items.indexOf(it),1); svToCont(it); } } }
function svMove(src,dst){ if(!dst||dst==='x'||src===dst) return; const [dw,dk]=dst.split(':'); const it=svItemAt(src); if(!it||!svShown(it)) return; const cat=svItCat(it);
  // destino: espaço de equipamento
  if(dw==='e'){ if((dk==='w0'||dk==='w1')&&cat!=='arma') return bad(); if(dk==='mel'&&cat!=='melee') return bad(); if(dk==='pack'&&cat!=='pack') return bad();
    const back=src.startsWith('b:')?+src.slice(2):null; const got=svPull(src); if(!got) return;
    let old=null; if(dk==='w0'||dk==='w1') old=svEquipW(got,dk==='w0'?0:Math.min(1,Wp.inv.length)); else if(dk==='mel'){ old=SVB.melee; SVB.melee=got; if(got.dur==null) got.dur=SVMEL[got.id].dur; try{ hudAmmo(); }catch(e){} try{ Snd.place(); }catch(e){} } else { old=svWearPack(got.id); }
    if(old){ if(src.startsWith('c:')) svToCont(old); else svToBag(old,back); } if(dk==='pack') svPackOverflow(); return; }
  // destino: mochila (espaço específico ou a grade toda)
  if(dw==='b'||dst==='bag'){ const slot=dw==='b'?+dk:null;
    if(src.startsWith('b:')){ if(slot==null) return; const a=SVB.items.find(q=>q.s===+src.slice(2)), b=SVB.items.find(q=>q.s===slot);
      if(!b){ a.s=slot; return; } if(svSame(a,b)){ const mx=svStk(a), f=Math.min(a.q,mx-b.q); b.q+=f; a.q-=f; if(a.q<=0) SVB.items.splice(SVB.items.indexOf(a),1); return; } const t=a.s; a.s=b.s; b.s=t; return; }
    if(src.startsWith('c:')&&cat==='pack'&&slot==null){ svQuick(src,false); return; }
    const got=svPull(src); if(!got) return; if(svFits(got)<1&&slot!=null&&SVB.items.find(q=>q.s===slot)){ // troca com o que está no espaço
      const b=SVB.items.find(q=>q.s===slot); SVB.items.splice(SVB.items.indexOf(b),1); delete b.s; if(src.startsWith('c:')) svToCont(b); else if(src==='e:mel'&&svItCat(b)==='melee') SVB.melee=b; else svToCont(b); }
    svToBag(got,slot); if(src==='e:pack') svPackOverflow(); return; }
  // destino: o móvel / chão
  if(dw==='c'||dst==='c'){ if(src.startsWith('c:')) return; const got=svPull(src); if(!got) return; svToCont(got); if(src==='e:pack') svPackOverflow(); try{ Snd.place(); }catch(e){} return; }
  function bad(){ try{ Snd.ui('deny'); }catch(e){} } }
// clique (ou botão direito) num item
function svQuick(src,right){ const it=svItemAt(src); if(!it||!svShown(it)) return; const cat=svItCat(it), w=src[0];
  if(w==='c'){ if(right&&(it.q||1)>1){ if(svFits({id:it.id,q:1})<1){ toast('A mochila está cheia.',{bad:true}); return; } it.q--; svBagAdd({id:it.id,q:1}); }
    else if(cat==='pack') svMove(src,'e:pack'); else if(cat==='arma'&&Wp.inv.length<v9Slots()) svMove(src,Wp.inv.length?'e:w1':'e:w0'); else if(cat==='melee'&&!SVB.melee) svMove(src,'e:mel');
    else { const got=svPull(src); if(got) svToBag(got); }
    try{ it.id.startsWith('m:')?Snd.ammoBox():Snd.ui('tick'); }catch(e){} }
  else if(w==='e') svMove(src,'bag');
  else { if(right){ svMove(src,'c'); } else if(cat==='arma') svMove(src,Wp.inv.length<v9Slots()?(Wp.inv.length?'e:w1':'e:w0'):(Wp.cur?'e:w1':'e:w0')); else if(cat==='melee') svMove(src,'e:mel'); else if(cat==='pack') svMove(src,'e:pack'); else if(SVIT[it.id]&&SVIT[it.id].use) svUseStart(it); }
  svInvDraw(); }
function svTakeAll(){ const c=SVI.cont; for(let i=0;i<c.items.length;){ const it=c.items[i]; if(!svShown(it)){ i++; continue; } const cat=svItCat(it);
    if(cat==='pack'){ const cur=SVB.pack?SVIT[SVB.pack].slots:6; if(SVIT[it.id].slots>cur){ svMove('c:'+i,'e:pack'); continue; } i++; continue; }
    if(cat==='arma'&&Wp.inv.length<v9Slots()){ svMove('c:'+i,Wp.inv.length?'e:w1':'e:w0'); continue; } if(cat==='melee'&&!SVB.melee){ svMove('c:'+i,'e:mel'); continue; }
    const f=svFits(it); if(f<1){ i++; continue; } if(f>=(it.q||1)){ c.items.splice(i,1); svBagAdd(it); } else { it.q-=f; svBagAdd(Object.assign({},it,{q:f})); i++; } }
  try{ Snd.ammoBox(); }catch(e){} svInvDraw(); }

/* ---------------- o personagem em 3D no centro ---------------- */
const SVCH={r:null,scene:null,cam:null,model:null,loading:false,raf:0,t:0,on:false};
function svCharView(on){ SVCH.on=on; if(!on){ cancelAnimationFrame(SVCH.raf); SVCH.raf=0; return; } const host=document.getElementById('svcv'); if(!host) return;
  try{ if(!SVCH.r){ const cv=document.createElement('canvas'); cv.width=660; cv.height=760; SVCH.r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true}); SVCH.r.setPixelRatio(1); SVCH.r.setSize(330,380,false);
      SVCH.scene=new THREE.Scene(); SVCH.cam=new THREE.PerspectiveCamera(30,330/380,0.1,50); SVCH.scene.add(new THREE.HemisphereLight(0xdfe6f0,0x2a2418,1.1)); const d=new THREE.DirectionalLight(0xfff2dc,0.9); d.position.set(1.5,3,2.5); SVCH.scene.add(d); const rim=new THREE.DirectionalLight(0xc9a24a,0.6); rim.position.set(-2,2,-2); SVCH.scene.add(rim);
      const fl=new THREE.Mesh(new THREE.CircleGeometry(0.7,32),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.35})); fl.rotation.x=-Math.PI/2; SVCH.scene.add(fl); }
    const cv=SVCH.r.domElement; if(cv.parentNode!==host) host.insertBefore(cv,host.firstChild); cv.style.width='330px'; cv.style.height='380px';
    if(!SVCH.model&&!SVCH.loading&&THREE.GLTFLoader){ SVCH.loading=true; new THREE.GLTFLoader().load('chars/sargento.glb',gl=>{ try{ svCharPrep(gl.scene); }catch(e){ console.warn('[Bunker] inventário: personagem',e); } },undefined,()=>{ SVCH.loading=false; }); }
    if(!SVCH.raf){ const loop=()=>{ if(!SVCH.on){ SVCH.raf=0; return; } SVCH.raf=requestAnimationFrame(loop); SVCH.t+=0.016; if(SVCH.model){ SVCH.model.rotation.y=Math.sin(SVCH.t*0.35)*0.5+0.25; const br=1+Math.sin(SVCH.t*1.6)*0.004; SVCH.model.scale.set(SVCH.k,SVCH.k*br,SVCH.k); } SVCH.r.render(SVCH.scene,SVCH.cam); }; loop(); } }
  catch(e){ console.warn('[Bunker] inventário: vista 3D',e); } }
function svCharPrep(root){ root.updateMatrixWorld(true); let sm=null; root.traverse(o=>{ if(o.isSkinnedMesh&&!sm) sm=o; if(o.isMesh){ o.frustumCulled=false; if(o.material&&o.material.map) o.material.map.encoding=THREE.LinearEncoding; } });
  // pose T → braços caídos ao lado do corpo
  if(sm){ const B={}; for(const b of sm.skeleton.bones) B[b.name.replace(/^mixamorig:?/,'')]=b;
    for(const side of ['Left','Right']){ const a=B[side+'Arm'], f=B[side+'ForeArm']; if(!a||!f) continue; root.updateMatrixWorld(true);
      const pa=new THREE.Vector3().setFromMatrixPosition(a.matrixWorld), pf=new THREE.Vector3().setFromMatrixPosition(f.matrixWorld); const dir=pf.clone().sub(pa).normalize();
      const tgt=new THREE.Vector3(Math.sign(dir.x)*0.16,-1,0.04).normalize(); const qw=new THREE.Quaternion().setFromUnitVectors(dir,tgt);
      const aw=new THREE.Quaternion(); a.getWorldQuaternion(aw); const pw=new THREE.Quaternion(); a.parent.getWorldQuaternion(pw); a.quaternion.copy(pw.invert().multiply(qw.multiply(aw))); }
    root.updateMatrixWorld(true); }
  const box=new THREE.Box3().setFromObject(root), sz=box.getSize(new THREE.Vector3()); const k=1.8/Math.max(0.01,sz.y); SVCH.k=k; root.scale.setScalar(k);
  const g=new THREE.Group(); root.position.set(-(box.min.x+box.max.x)/2*k,-box.min.y*k,-(box.min.z+box.max.z)/2*k); g.add(root); SVCH.scene.add(g); SVCH.model=g; g.scale.setScalar(1); SVCH.k=1;
  SVCH.cam.position.set(0,1.0,4.3); SVCH.cam.lookAt(0,0.9,0); }

/* ---------------- teclas ---------------- */
addEventListener('keydown',e=>{ if(CUR!=='surv') return; const typing=(typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open); if(typing) return;
  if(SVI.open){ if(e.code==='Escape'||e.code==='KeyE'||e.code==='KeyI'||e.code==='Tab'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat&&performance.now()-SVI.t0>200) svInvClose(); return; }
    if(e.code==='KeyR'&&!e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); svTakeAll(); return; }
    if(e.code==='KeyK'&&!e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); svInvClose(true); svCraftOpen(); return; } return; }
  if((e.code==='Tab'||e.code==='KeyI')&&!e.repeat&&G.state==='playing'&&!P.down){ e.preventDefault(); e.stopImmediatePropagation(); svInvOpen(null); } },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyM'); KB_ACT.splice(i+1,0,['KeyI','Mochila (Sobrevivência · Tab também)']); kbRender(); }catch(e){}
{ const np=v9NoPause; v9NoPause=function(){ return SVI.open||np.apply(this,arguments); }; }
{ const mo=svMapOpen; svMapOpen=function(){ if(SVI.open) svInvClose(true); return mo.apply(this,arguments); }; }
// a dica do canto
v9On('always',()=>{ const h=document.getElementById('svhint'); if(h&&CUR==='surv'&&!(h._sv>=2)){ h._sv=2; h.textContent='M · mapa   Tab · mochila   K · fabricar'; } });

// com o inventário ou a fabricação abertos, os avisos do jogo (banner, 'clique para travar o mouse') não aparecem por cima
v9Css(`body.svpanel #clickhint,body.svpanel #banner,body.svpanel #prompt{visibility:hidden}`);
v9On('always',()=>{ const on=!!(SVI.open||(typeof SVCR!=='undefined'&&SVCR.open)); if(document.body.classList.contains('svpanel')!==on) document.body.classList.toggle('svpanel',on); });
