/* ================= v9 · SOBREVIVÊNCIA · INVENTÁRIO: STATUS NO MOUSE E MENU DO BOTÃO DIREITO =================
   · passar o mouse num item mostra uma caixinha junto do cursor: nome (na cor da raridade), raridade e tipo, e os status do item
     (arma: dano, cabeça, pente, cadência, calibre · comida e bebida: fome/sede · cura · arma branca e ferramenta: dano, alcance,
     desgaste · mochila: espaços · material: em que receitas entra)
   · botão direito abre o menu do item: usar/comer/beber, equipar (arma 1 ou 2, corpo a corpo, mochila), guardar, largar 1,
     metade, tudo ou uma quantidade escolhida, dividir a pilha; no recipiente: pegar, pegar 1, pegar metade */
const SVFX={feijao:{fome:30},sardinha:{fome:18},biscoito:{fome:12},chocolate:{fome:9},maca:{fome:8,sede:5},racao:{fome:50,sede:8},agua:{sede:40},refri:{sede:22,fome:3},suco:{sede:18,fome:3},cerveja:{sede:12},
  comida_estragada:{fome:8,risco:'60% de passar mal'},agua_suja:{sede:35,risco:'35% de passar mal'},bandagem:{vida:20,fecha:1},bandagem_s:{vida:10,fecha:1},kit:{vida:60,fecha:99},analgesico:{vida:'35 aos poucos'},antibiotico:{cura:'infecção'},pilhas:{lanterna:'+50%'}};
const SVCATN={comida:'Comida',bebida:'Bebida',med:'Cura',util:'Utilidade',pack:'Mochila',mun:'Munição',arma:'Arma de fogo',melee:'Arma branca',mat:'Material',lixo:'Lixo',ferr:'Ferramenta'};
function svTipHtml(it){ const cat=svItCat(it), R=SVRAR[svRar(it)], D=SVIT[it.id]||{}; const L=[]; const row=(k,v)=>L.push(`<div class="tr"><span>${k}</span><b>${v}</b></div>`);
  if(it.id==='w'){ const W=WEAPONS[it.w]||{}; row('Dano',W.pellets?W.dmg+' × '+W.pellets:W.dmg); row('Tiro na cabeça','×'+String(W.head||1).replace('.',',')); row('Pente',(it.mag|0)+' / '+W.mag); row('Cadência',W.rpm+' por min'); row('Disparo',W.auto?'automático':'um por vez'); const c=SVCAL[it.w]; row('Munição',c?SVAM[c].n.replace('Munição ','').replace('Cartuchos ',''):'—'); if(c) row('Na mochila',svAmmo(c)); }
  else if(cat==='mun'){ const c=it.id.slice(2); row('Quantidade',it.q); row('Pilha',svStk(it)); L.push(`<div class="td">Serve em: ${Object.keys(SVCAL).filter(k=>SVCAL[k]===c&&WEAPONS[k]).map(k=>WEAPONS[k].name).join(', ')}</div>`); }
  else if(cat==='melee'){ const M=SVMEL[it.id]||{}; row('Dano','×'+String(M.dmg||1).replace('.',',')+' da faca'); row('Alcance','+'+Math.round((M.reach||0)*100)+' cm'); const dur=it.dur!=null?it.dur:M.dur; row('Desgaste',dur+' / '+M.dur+' golpes'); }
  else if(cat==='ferr'){ const dur=it.dur!=null?it.dur:D.dur; row('Desgaste',dur+' / '+D.dur+' usos'); }
  else if(cat==='pack') row('Espaços',D.slots);
  else { const F=SVFX[it.id]; if(F){ if(F.fome) row('Fome','+'+F.fome); if(F.sede){ const f=it.fill!=null?it.fill:1; row('Sede','+'+Math.round(F.sede*f)); } if(F.vida) row('Vida','+'+F.vida); if(F.fecha) row('Ferimentos',F.fecha>1?'fecha todos':'fecha um'); if(F.cura) row('Cura',F.cura); if(F.lanterna) row('Lanterna',F.lanterna); if(F.risco) row('Risco',F.risco); }
    if(D.use) row('Tempo de uso',String(D.use.t).replace('.',',')+' s'); if((it.q||1)>1||svStk(it)>1) row('Quantidade',(it.q||1)+' / '+svStk(it));
    if(cat==='mat'||cat==='lixo'){ const rc=(typeof SVRC!=='undefined'?SVRC:[]).filter(r=>r.need.some(([id])=>(Array.isArray(id)?id:[id]).includes(it.id))).map(r=>svRcName(r)); if(rc.length) L.push(`<div class="td">Usado em: ${rc.slice(0,6).join(', ')}${rc.length>6?'…':''}</div>`); } }
  const d=svItD(it); return `<div class="tn" style="color:${R[0]}">${svItN(it)}</div><div class="tk"><span style="color:${R[0]}">${R[1]}</span> · ${SVCATN[cat]||''}</div>${L.join('')}${d&&cat!=='mun'?`<div class="td">${d}</div>`:''}`; }
v9Css(`#svtip{position:fixed;z-index:96;pointer-events:none;min-width:200px;max-width:280px;background:rgba(12,12,14,.96);border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 24px rgba(0,0,0,.6);padding:9px 11px;font-family:"Special Elite",monospace;color:#c8bba6;font-size:12px;display:none}
#svtip .tn{font:700 15px "Stardos Stencil",Impact,sans-serif;letter-spacing:.04em}#svtip .tk{font-size:10px;letter-spacing:.14em;margin:2px 0 7px;color:#8a8070}
#svtip .tr{display:flex;justify-content:space-between;gap:12px;padding:2px 0;border-top:1px solid rgba(255,255,255,.05)}#svtip .tr b{color:#efe6d2;font-weight:normal}#svtip .td{margin-top:6px;color:#a8a090;line-height:1.35}
#svctx{position:fixed;z-index:97;min-width:190px;background:rgba(14,14,16,.98);border:1px solid rgba(201,162,74,.5);box-shadow:0 10px 30px rgba(0,0,0,.7);font-family:"Special Elite",monospace;font-size:13px;color:#e8dcc0;padding:4px 0}
#svctx .ch{padding:6px 12px 5px;font-size:11px;letter-spacing:.12em;color:#9a8a6a;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:3px}
#svctx .co{padding:6px 14px;cursor:pointer}#svctx .co:hover{background:rgba(201,162,74,.22)}#svctx .co.off{color:#5a5448;cursor:default}#svctx .co.off:hover{background:none}#svctx .sp{height:1px;background:rgba(255,255,255,.08);margin:3px 0}
#svctx .qq{display:flex;gap:6px;align-items:center;padding:6px 12px}#svctx input{width:64px;background:#0c0c0e;border:1px solid #4a4030;color:#efe6d2;font:13px "Special Elite",monospace;padding:3px 5px}#svctx button{all:unset;cursor:pointer;background:#c9a24a;color:#1a140c;padding:3px 10px;font-size:12px}`);
const SVTIP={el:null,mx:0,my:0,src:null};
addEventListener('mousemove',e=>{ SVTIP.mx=e.clientX; SVTIP.my=e.clientY; if(!SVI.open){ svTipHide(); return; } if(SVI.drag&&SVI.drag.on){ svTipHide(); return; } if(document.getElementById('svctx')){ svTipHide(); return; }
  const t=document.elementFromPoint(e.clientX,e.clientY), s=t&&t.closest&&t.closest('.sv2sl.sv2it'); if(!s){ svTipHide(); return; } svTipShow(s.dataset.src,e.clientX,e.clientY); },true);
function svTipShow(src,x,y){ const it=svItemAt(src); if(!it||it.rv!==undefined){ svTipHide(); return; } let el=SVTIP.el; if(!el){ el=SVTIP.el=v9El('div',''); el.id='svtip'; document.body.appendChild(el); }
  if(SVTIP.src!==src||el.style.display==='none'){ el.innerHTML=svTipHtml(it); SVTIP.src=src; } el.style.display='block'; const w=el.offsetWidth, h=el.offsetHeight;
  el.style.left=Math.min(innerWidth-w-8,x+18)+'px'; el.style.top=Math.min(innerHeight-h-8,y+14)+'px'; }
function svTipHide(){ if(SVTIP.el) SVTIP.el.style.display='none'; SVTIP.src=null; }
{ const dr=svInvDraw; svInvDraw=function(){ const r=dr.apply(this,arguments); SVTIP.src=null; return r; }; }
{ const ic=svInvClose; svInvClose=function(){ svTipHide(); svCtxClose(); return ic.apply(this,arguments); }; }

/* ---------------- menu do botão direito ---------------- */
function svCtxClose(){ const m=document.getElementById('svctx'); if(m) m.remove(); }
function svDropN(src,n){ const it=svItemAt(src); if(!it) return; const q=it.q||1; n=clamp(Math.floor(n),1,q); if(src[0]==='e'||n>=q){ svDropGround(src); return; }
  if(src[0]==='b'){ it.q-=n; const p=svPileAt(P.pos.x,P.pos.z,'chao'); svStackIn(p.items,Object.assign({},it,{q:n,s:undefined})); if(SVI.cont&&SVI.cont.virt){ SVI.cont=p; SVI.side=true; } try{ Snd.place(); }catch(e){} } }
function svTakeN(src,n){ const it=svItemAt(src); if(!it) return; const q=it.q||1; n=clamp(Math.floor(n),1,q); if(n>=q){ const got=svPull(src); if(got) svToBag(got); return; }
  const put=svBagAdd(Object.assign({},it,{q:n})); if(!put){ toast('A mochila está cheia.',{bad:true}); return; } it.q-=put; try{ it.id.startsWith('m:')?Snd.ammoBox():Snd.ui('tick'); }catch(e){} }
function svSplit(src){ const it=svItemAt(src); if(!it||(it.q||1)<2) return; const k=svFreeSlot(); if(k<0){ toast('Sem espaço livre para dividir.',{bad:true}); return; } const h=Math.floor(it.q/2); it.q-=h; SVB.items.push(Object.assign({},it,{q:h,s:k})); }
function svCtxOpen(src){ svCtxClose(); svTipHide(); const it=svItemAt(src); if(!it||it.rv!==undefined) return; const cat=svItCat(it), D=SVIT[it.id]||{}, q=it.q||1, w=src[0]; const O=[];
  const op=(t,f,off)=>O.push({t,f,off}); const sep=()=>O.push({sep:1});
  if(w==='b'){ if(D.use&&cat!=='melee'){ const v={comida:'Comer',bebida:'Beber',med:'Usar',util:'Usar',lixo:'Usar'}[cat]||'Usar'; op(it.id==='garrafa_vazia'?'Encher no rio':v,()=>svUseStart(it),!!SVU.it); }
    if(cat==='arma'){ op('Equipar como arma 1',()=>svMove(src,'e:w0')); op('Equipar como arma 2',()=>svMove(src,'e:w1')); }
    if(cat==='melee') op('Equipar (corpo a corpo)',()=>svMove(src,'e:mel')); if(cat==='pack') op('Vestir',()=>svMove(src,'e:pack'));
    if(q>1){ sep(); op('Dividir a pilha',()=>svSplit(src),svFreeSlot()<0); }
    sep(); op('Largar 1',()=>svDropN(src,1)); if(q>2) op('Largar metade ('+Math.floor(q/2)+')',()=>svDropN(src,Math.floor(q/2))); if(q>1) op('Largar tudo ('+q+')',()=>svDropN(src,q)); else op('Largar no chão',()=>svDropN(src,1));
    if(q>3) O.push({qty:1,label:'Largar',max:q,f:n=>svDropN(src,n)}); }
  else if(w==='c'){ op('Pegar'+(q>1?' tudo ('+q+')':''),()=>svQuick0(src,false)); if(q>1) op('Pegar 1',()=>svTakeN(src,1)); if(q>2) op('Pegar metade ('+Math.floor(q/2)+')',()=>svTakeN(src,Math.floor(q/2)));
    if(q>3) O.push({qty:1,label:'Pegar',max:q,f:n=>svTakeN(src,n)});
    if(cat==='arma'){ sep(); op('Equipar como arma 1',()=>svMove(src,'e:w0')); op('Equipar como arma 2',()=>svMove(src,'e:w1')); } if(cat==='melee'){ sep(); op('Equipar (corpo a corpo)',()=>svMove(src,'e:mel')); } if(cat==='pack'){ sep(); op('Vestir',()=>svMove(src,'e:pack')); } }
  else { op('Guardar na mochila',()=>svMove(src,'bag')); op('Largar no chão',()=>svDropGround(src)); }
  const el=v9El('div',''); el.id='svctx'; el.innerHTML=`<div class="ch">${svItN(it).toUpperCase()}</div>`+O.map((o,i)=>o.sep?'<div class="sp"></div>':o.qty?`<div class="qq" data-i="${i}"><span>${o.label}</span><input type="number" min="1" max="${o.max}" value="${Math.max(1,Math.floor(o.max/2))}"><button type="button">OK</button></div>`:`<div class="co${o.off?' off':''}" data-i="${i}">${o.t}</div>`).join('');
  document.body.appendChild(el); const w2=el.offsetWidth, h2=el.offsetHeight; el.style.left=Math.min(innerWidth-w2-6,SVTIP.mx+4)+'px'; el.style.top=Math.min(innerHeight-h2-6,SVTIP.my+4)+'px';
  el.addEventListener('mousedown',e=>e.stopPropagation()); el.addEventListener('contextmenu',e=>e.preventDefault());
  for(const r of el.querySelectorAll('.co')) r.onclick=e=>{ e.stopPropagation(); const o=O[+r.dataset.i]; if(o.off) return; svCtxClose(); try{ o.f(); }catch(err){ console.warn(err); } svInvDraw(); };
  for(const r of el.querySelectorAll('.qq')){ const o=O[+r.dataset.i], inp=r.querySelector('input'); const go=()=>{ svCtxClose(); o.f(+inp.value||1); svInvDraw(); };
    r.querySelector('button').onclick=e=>{ e.stopPropagation(); go(); }; inp.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Enter') go(); if(e.key==='Escape') svCtxClose(); }); }
  try{ Snd.ui('tick'); }catch(e){} }
// o botão direito abre o menu (antes largava/pegava 1 direto)
const svQuick0=svQuick;
svQuick=function(src,right){ if(right&&SVI.open){ svCtxOpen(src); return; } return svQuick0.apply(this,arguments); };
addEventListener('mousedown',e=>{ const m=document.getElementById('svctx'); if(m&&!m.contains(e.target)) svCtxClose(); },true);
addEventListener('keydown',e=>{ if(e.code==='Escape'&&document.getElementById('svctx')){ e.preventDefault(); e.stopImmediatePropagation(); svCtxClose(); } },true);

/* ---------------- painel de informações (botão direito › Informações) ----------------
   nome, raridade, tipo, o que faz (status), onde encontrar (os móveis que podem ter, do mais provável para o menos, e em que
   lugares eles ficam), como fabricar e em que receitas entra */
const SVWHERE={geladeira:'casas, bombeiros, hospital',armario_coz:'cozinhas, bares, igreja',guarda_roupa:'quartos',comoda:'quartos e salas',banheiro:'banheiros',estante:'salas',
  prateleira:'lojas e posto',balcao:'lojas, bares, farmácia, posto',geladeira_bar:'bares, mercado, posto',mesa:'escritórios, delegacia, hospital, escola',arquivo:'escritórios e delegacia',
  armario_pol:'delegacia',arsenal_pol:'delegacia',armario_bomb:'bombeiros',armario_med:'hospital e bombeiros',prateleira_merc:'mercado',prateleira_farm:'farmácia',vitrine:'loja de armas',
  prateleira_mun:'loja de armas',armario_esc:'escola',bancada:'oficina',caixa_ferr:'oficina',caixote:'armazéns e hangar',armario_mil:'base do exército',caixa_mil:'base do exército',
  arsenal_mil:'base do exército',porta_malas:'carros abandonados',cacamba:'caminhões do exército',lixeira:'calçadas',cacamba_lixo:'atrás das lojas',zumbi:'zumbis abatidos'};
function svWhereFound(it){ const key=it.id==='w'?'w:'+it.w:it.id; const out=[];
  for(const t in SVLT){ const T=SVLT[t]; if(!T.L||!T.L.length) continue; const tot=T.L.reduce((s,e)=>s+e[1],0); let w=0; for(const e of T.L) if(e[0]===key) w+=e[1]; if(w>0) out.push([t,w/tot]); }
  return out.sort((a,b)=>b[1]-a[1]); }
v9Css(`#svinfo{position:fixed;inset:0;z-index:98;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font-family:"Special Elite",monospace;color:#c8bba6}
#svinfo .ip{width:min(560px,92vw);max-height:84vh;overflow-y:auto;background:#141210;border:1px solid rgba(201,162,74,.55);box-shadow:0 18px 50px rgba(0,0,0,.75);padding:16px 18px}
#svinfo .ih{display:flex;gap:14px;align-items:center;margin-bottom:10px}#svinfo .ii{width:72px;height:72px;flex:none;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}#svinfo .ii svg{width:100%;height:100%}
#svinfo .in{font:700 21px "Stardos Stencil",Impact,sans-serif;letter-spacing:.04em}#svinfo .ik{font-size:11px;letter-spacing:.14em;margin-top:3px}
#svinfo h5{margin:12px 0 5px;font-size:11px;letter-spacing:.16em;color:#9a8a6a;font-weight:normal}#svinfo .tr{display:flex;justify-content:space-between;padding:3px 0;border-top:1px solid rgba(255,255,255,.05);font-size:13px}#svinfo .tr b{color:#efe6d2;font-weight:normal}
#svinfo .dd{font-size:13px;line-height:1.45;color:#c8bba6}#svinfo .wr{display:flex;justify-content:space-between;font-size:13px;padding:3px 0}#svinfo .wr small{color:#8a8070}
#svinfo .bar{height:4px;background:#0c0c0e;margin-top:2px}#svinfo .bar i{display:block;height:100%;background:#c9a24a}#svinfo .cl{margin-top:14px;text-align:right}#svinfo button{all:unset;cursor:pointer;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);padding:6px 14px;font-size:13px;color:#efe6d2}`);
function svInfoOpen(it){ svInfoClose(); const cat=svItCat(it), R=SVRAR[svRar(it)]; const key=it.id==='w'?'w:'+it.w:it.id;
  const tip=document.createElement('div'); tip.innerHTML=svTipHtml(it); const stats=[...tip.querySelectorAll('.tr')].map(e=>e.outerHTML).join('');
  const where=svWhereFound(it).slice(0,8); const mx=where.length?where[0][1]:1;
  const whereH=where.length?where.map(([t,p])=>`<div class="wr"><span>${SVLT[t].n}<br><small>${SVWHERE[t]||''}</small></span><span>${p>=0.2?'comum':p>=0.08?'às vezes':'raro'}</span></div><div class="bar"><i style="width:${Math.round(p/mx*100)}%"></i></div>`).join(''):'<div class="dd">Não aparece nos móveis: só fabricando ou com outros sobreviventes.</div>';
  const made=(typeof SVRC!=='undefined'?SVRC:[]).filter(r=>r.out[0]===key||(r.out[0]==='w:'+it.w)); const used=(typeof SVRC!=='undefined'?SVRC:[]).filter(r=>r.need.some(([id])=>(Array.isArray(id)?id:[id]).includes(it.id)));
  const madeH=made.map(r=>`<div class="dd">• ${svRcName(r)}${r.b?' (na bancada)':''}: ${r.need.map(([id,q])=>q+' '+svItN({id,q}).toLowerCase()).join(', ')} · ${r.t} s</div>`).join('');
  const usedH=used.map(r=>svRcName(r)).join(', ');
  const uses={comida:'Comer: mata a fome.',bebida:'Beber: mata a sede.',med:'Usar: cura e trata ferimentos.',util:'Usar.',pack:'Vestir no espaço MOCHILA do personagem: mais espaços.',mun:'Fica na mochila: é a reserva das armas desse calibre (recarregar tira daqui).',
    arma:'Equipar em ARMA 1 ou ARMA 2. Atira com a munição do calibre dela que estiver na mochila.',melee:'Equipar em CORPO A CORPO: sem arma de fogo, aparece na mão; com arma de fogo, vale no golpe de faca (V/F).',
    mat:'Material de fabricação (K) e construção (B).',lixo:'Não serve para muita coisa.',ferr:'Fica na mochila e é usada quando precisa (construir, demolir, abrir portas).',expl:'Fica na mochila: a tecla G joga.'}[cat]||'';
  const el=v9El('div',''); el.id='svinfo'; el.innerHTML=`<div class="ip"><div class="ih"><div class="ii">${svIcon(it)}</div><div><div class="in" style="color:${R[0]}">${svItN(it)}</div><div class="ik"><span style="color:${R[0]}">${R[1]}</span> · ${SVCATN[cat]||''}</div></div></div>
    <div class="dd">${svItD(it)}</div><h5>PARA QUE SERVE</h5><div class="dd">${uses}</div>${stats?`<h5>STATUS</h5>${stats}`:''}
    <h5>ONDE ENCONTRAR</h5>${whereH}${madeH?`<h5>COMO FABRICAR</h5>${madeH}`:''}${usedH?`<h5>USADO EM</h5><div class="dd">${usedH}</div>`:''}<div class="cl"><button type="button">Fechar</button></div></div>`;
  document.body.appendChild(el); el.addEventListener('mousedown',e=>{ e.stopPropagation(); if(e.target===el) svInfoClose(); }); el.querySelector('button').onclick=()=>svInfoClose(); try{ Snd.ui('tab'); }catch(e){} }
function svInfoClose(){ const e=document.getElementById('svinfo'); if(e) e.remove(); }
addEventListener('keydown',e=>{ if(document.getElementById('svinfo')&&(e.code==='Escape'||e.code==='Tab'||e.code==='KeyE'||e.code==='KeyI')){ e.preventDefault(); e.stopImmediatePropagation(); svInfoClose(); } },true);
{ const ic=svInvClose; svInvClose=function(){ svInfoClose(); return ic.apply(this,arguments); }; }
// "Informações" no topo do menu do botão direito
{ const co=svCtxOpen; svCtxOpen=function(src){ co.apply(this,arguments); const m=document.getElementById('svctx'), it=svItemAt(src); if(!m||!it) return; const r=document.createElement('div'); r.className='co'; r.textContent='Informações';
    r.onclick=e=>{ e.stopPropagation(); svCtxClose(); svInfoOpen(it); }; const h=m.querySelector('.ch'); h.after(r); const sp=document.createElement('div'); sp.className='sp'; r.after(sp); }; }
