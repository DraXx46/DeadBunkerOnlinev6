/* ============================================================
   AN · "Como conseguir" ao clicar num item
   - o painel de informações (#svinfo, do 94) ganha no topo um quadro COMO CONSEGUIR:
     selo FABRICÁVEL / NÃO DÁ PARA FABRICAR, quanto o jogador tem, as receitas com
     os materiais (tem / precisa, bancada), botão que abre a receita na fabricação,
     e de onde vem: móveis, desmontar, missões, árvores, demolição, rio
   - clicar num item abre esse painel: fabricação (ícone grande e materiais),
     missões (recompensas e itens pedidos), e o próprio painel (materiais e
     fontes viram links, dá para ir de item em item)
   - no inventário o clique continua pegando/usando: lá o botão do meio abre o
     painel e a dica (#svtip) já mostra se dá para fabricar e onde achar
   - Esc com o painel aberto por cima de outra tela fecha só o painel
   ============================================================ */
const SVCC={hist:[]};
/* fontes que não estão nas tabelas de loot */
const SVCCX={
  madeira:['Derrubar árvores e cortar o tronco (machado ou facão)','Demolir cercas e paredes de reboco'],
  pregos:['Demolir cercas de madeira e paredes de reboco'],
  tijolo:['Demolir paredes de tijolo e reboco'],
  sucata:['Demolir alambrados, paredes de chapa e janelas'],
  agua_suja:['Encher uma garrafa vazia no rio (Usar perto da água)'],
  agua:['Ferver água do rio numa fogueira (segurar E)'],
  manual:['Ler dá 1 ponto de habilidade']
};
function svCcKey(it){ return it.id==='w'?'w:'+it.w:it.id; }
function svCcIt(k){ return typeof k==='string'&&k.startsWith('w:')?{id:'w',w:k.slice(2),mag:0}:{id:k,q:1}; }
function svCcRecipes(key){ return (typeof SVRC!=='undefined'?SVRC:[]).filter(r=>r.out[0]===key); }
function svCcHave(key){ if(key.startsWith('w:')){ const w=key.slice(2); return SVB.items.filter(q=>q.id==='w'&&q.w===w).length+((Wp.inv||[]).filter(s=>s&&s.id===w).length); } return svHave(key)+(SVB.melee&&SVB.melee.id===key?1:0)+(SVB.pack===key?1:0); }
function svCcSources(key){ const S=[];
  try{ const wf=svWhereFound(svCcIt(key)).slice(0,4); if(wf.length) S.push(['Revistando',wf.map(([t,p])=>`${SVLT[t].n} <small>(${p>=0.2?'comum':p>=0.08?'às vezes':'raro'})</small>`).join(', ')]); }catch(e){}
  try{ const ds=[]; for(const id in SVDES){ const R=SVDES[id]; if(R&&R.out&&R.out.some(o=>o[0]===key)) ds.push(`<span class="sv-ccl" data-svit="${id}">${svItN({id,q:1})}</span>`); }
    if(['pecas','molas','sucata'].includes(key)) ds.push('armas de fogo'); if(ds.length) S.push(['Desmontando',ds.slice(0,6).join(', ')+(ds.length>6?' e mais '+(ds.length-6):'')]); }catch(e){}
  try{ const ms=SVMSL.filter(m=>m.r.some(([id])=>id===key)); if(ms.length) S.push(['Missões',ms.map(m=>`${m.n} <small>(${SVMG[m.g].n}${SVMS.st.done[m.id]?', já recebida':''})</small>`).join(', ')]); }catch(e){}
  for(const t of SVCCX[key]||[]) S.push(['Também',t]);
  return S; }
/* o quadro que entra no topo do painel */
function svCcHtml(it){ const key=svCcKey(it), rs=svCcRecipes(key), have=svCcHave(key), bench=!!svBenchNear(), S=svCcSources(key);
  const can=rs.some(r=>svCanCraft(r));
  let h=`<div class="sv-cc"><div class="sv-cch"><span class="sv-ccb ${rs.length?(can?'ok':'pt'):'no'}">${rs.length?(can?'✓ FABRICÁVEL AGORA':'⚒ FABRICÁVEL'):'✕ NÃO DÁ PARA FABRICAR'}</span><span class="sv-cchv">você tem <b>${have}</b></span></div>`;
  for(const r of rs.slice(0,3)){ const lk=r.b&&!bench, ok=svCanCraft(r);
    h+=`<div class="sv-ccr"><div class="sv-ccrn"><b>${svRcName(r)}${r.out[1]>1?' ×'+r.out[1]:''}</b><small>${r.t} s${r.b?(lk?' · <span style="color:#e8743a">precisa de bancada</span>':' · bancada por perto'):''}</small></div><div class="sv-ccm">`;
    for(const [id,q] of r.need){ const id0=Array.isArray(id)?id[0]:id, hv=svHave(id);
      h+=`<span class="sv-ccmi${hv>=q?' ok':''}" data-svit="${id0}" title="${svArNeedN(id)}">${svArIc(id)}<i>${hv}/${q}</i></span>`; }
    h+=`</div><button type="button" class="sv-ccgo" data-ccr="${r.id}">${ok?'FABRICAR':'VER RECEITA'}</button></div>`; }
  if(rs.length>3) h+=`<div class="sv-ccs"><small>e mais ${rs.length-3} receitas</small></div>`;
  { h+=S.length?`<div class="sv-ccw">${S.map(([a,b])=>`<div class="sv-ccs"><em>${a}</em><span>${b}</span></div>`).join('')}</div>`:(rs.length?'':'<div class="sv-ccs"><span>Não aparece em lugar nenhum conhecido. Troque com outros sobreviventes.</span></div>'); }
  return h+'</div>'; }
v9Css(`#svinfo .sv-cc{margin:4px 0 10px;padding:10px 12px;background:linear-gradient(180deg,rgba(201,162,74,.09),rgba(0,0,0,.2));border:1px solid rgba(201,162,74,.28);border-radius:3px}
#svinfo .sv-cch{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}#svinfo .sv-cchv{font-size:12px;color:#9a8a6a}#svinfo .sv-cchv b{color:#efe6d2;font-weight:normal;font-size:14px}
#svinfo .sv-ccb{font:700 12px "Stardos Stencil",Impact,sans-serif;letter-spacing:.12em;padding:4px 9px;border-radius:2px}
#svinfo .sv-ccb.ok{background:rgba(110,190,100,.2);color:#9ae08a;border:1px solid rgba(130,210,110,.55);box-shadow:0 0 12px rgba(120,210,100,.18)}
#svinfo .sv-ccb.pt{background:rgba(224,180,80,.14);color:#e8c060;border:1px solid rgba(224,180,80,.45)}#svinfo .sv-ccb.no{background:rgba(255,255,255,.05);color:#a89a86;border:1px solid rgba(255,255,255,.18)}
#svinfo .sv-ccr{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.06)}
#svinfo .sv-ccrn{grid-column:1/3;display:flex;justify-content:space-between;gap:8px;font-size:13px}#svinfo .sv-ccrn b{color:#efe6d2;font-weight:normal}#svinfo .sv-ccrn small{color:#8a8070;font-size:11px}
#svinfo .sv-ccm{display:flex;gap:6px;flex-wrap:wrap}#svinfo .sv-ccmi{position:relative;width:44px;height:44px;background:rgba(0,0,0,.3);border:1px solid rgba(232,116,58,.55);border-radius:3px;cursor:pointer;transition:transform .12s,border-color .12s}
#svinfo .sv-ccmi.ok{border-color:rgba(130,200,100,.5)}#svinfo .sv-ccmi:hover{transform:translateY(-2px);border-color:#e8d8a8}
#svinfo .sv-ccmi svg,#svinfo .sv-ccmi img{position:absolute;inset:4px 4px 10px;width:auto;height:auto;max-width:36px;max-height:30px;margin:auto}
#svinfo .sv-ccmi i{position:absolute;right:3px;bottom:1px;font-style:normal;font-size:10px;color:#e8743a}#svinfo .sv-ccmi.ok i{color:#9ac86a}
#svinfo button.sv-ccgo{font:700 11px "Stardos Stencil",Impact,sans-serif;letter-spacing:.12em;padding:7px 10px;background:rgba(201,162,74,.16);border-color:rgba(201,162,74,.55);color:#f0dca8}#svinfo button.sv-ccgo:hover{background:rgba(201,162,74,.3)}
#svinfo .sv-ccw{margin-top:4px}#svinfo .sv-ccs{display:flex;gap:10px;font-size:12.5px;line-height:1.4;padding:4px 0;border-top:1px solid rgba(255,255,255,.05)}#svinfo .sv-ccs em{flex:none;width:92px;font-style:normal;font-size:10.5px;letter-spacing:.12em;color:#9a8a6a;text-transform:uppercase;padding-top:2px}
#svinfo .sv-ccs small{color:#8a8070}#svinfo .sv-ccl{color:#e8d0a0;border-bottom:1px dotted rgba(232,208,160,.5);cursor:pointer}#svinfo .sv-ccl:hover{color:#fff}
#svinfo .sv-ccbk{all:unset;cursor:pointer;font-size:12px;color:#9a8a6a;margin-right:auto}#svinfo .sv-ccbk:hover{color:#efe6d2}
#svcraft .sv3big[data-svit],#svcraft .scnr[data-svit],#svmiss .sv4ri[data-svit],#svmiss .sv4o[data-svit]{cursor:pointer}
#svcraft .scnr[data-svit]:hover{border-color:#6a5a3a;background:rgba(201,162,74,.08)}#svcraft .sv3big[data-svit]:hover,#svmiss .sv4ri[data-svit]:hover{border-color:#c9a24a;box-shadow:0 0 10px rgba(201,162,74,.25)}
#svcraft .scnr[data-svit] .scnm::after,#svmiss .sv4o[data-svit] .sv4ot span:first-child::after{content:" ⓘ";color:#7a6e5a;font-size:11px}
#svtip .sv-cct{margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,.08);line-height:1.35}#svtip .sv-cct b{font-weight:normal}#svtip .sv-cct small{display:block;color:#7a7060;font-size:10.5px;margin-top:2px}`);

/* o painel do 94 ganha o quadro, links e o "voltar" */
{ const io=svInfoOpen; svInfoOpen=function(it,back){ if(!back){ const cur=SVCC.cur; if(cur&&document.getElementById('svinfo')) SVCC.hist.push(cur); else SVCC.hist=[]; }
  const r=io.apply(this,arguments); if(CUR!=='surv') return r;
  try{ const el=document.getElementById('svinfo'), ip=el&&el.querySelector('.ip'), hd=ip&&ip.querySelector('.ih'); if(!hd) return r; SVCC.cur=svCcKey(it);
    const box=document.createElement('div'); box.innerHTML=svCcHtml(it); hd.after(box.firstChild);
    if(SVCC.hist.length){ const cl=ip.querySelector('.cl'); if(cl){ cl.style.display='flex'; const b=document.createElement('button'); b.type='button'; b.className='sv-ccbk'; b.textContent='← voltar'; b.onclick=()=>{ const k=SVCC.hist.pop(); SVCC.cur=null; if(k) svInfoOpen(svCcIt(k),true); }; cl.prepend(b); } }
    el.addEventListener('mousedown',e=>{ const g=e.target.closest('[data-ccr]'); if(g&&e.button===0){ e.preventDefault(); svCcGoRecipe(g.dataset.ccr); } });
  }catch(e){ console.warn('[AN] quadro',e); } return r; }; }
{ const ic=svInfoClose; svInfoClose=function(){ SVCC.cur=null; return ic.apply(this,arguments); }; }
/* abre a receita na fabricação (fecha o painel) */
function svCcGoRecipe(id){ const r=SVRC.find(q=>q.id===id); if(!r) return; svInfoClose();
  try{ if(!SVCR.open) svTabGo('c'); }catch(e){ if(!SVCR.open) svCraftOpen(); }
  if(!SVCR.open) return; SVCR.sel=r.id; try{ SVAR.f='Tudo'; SVAR.n=1; }catch(e){} svCraftDraw();
  try{ const c=SVCR.el.querySelector(`.sv3c[data-r="${r.id}"]`); if(c) c.scrollIntoView({block:'nearest'}); }catch(e){} try{ svIS('menu'); }catch(e){} }

/* marca os itens clicáveis da fabricação */
{ const d0=svCraftDraw; svCraftDraw=function(){ const out=d0.apply(this,arguments); try{ const el=SVCR.el; if(!el) return out; const r=SVRC.find(q=>q.id===SVCR.sel); if(!r) return out;
    const big=el.querySelector('.sv3big'); if(big){ big.dataset.svit=r.out[0]; big.title='Clique: como conseguir'; }
    const rows=el.querySelectorAll('.scneed .scnr'); r.need.forEach(([id],i)=>{ const row=rows[i]; if(row){ row.dataset.svit=Array.isArray(id)?id[0]:id; row.title='Clique: como conseguir'; } }); }catch(e){} return out; }; }
/* marca recompensas e itens pedidos nas missões */
{ const d0=svMsDraw; svMsDraw=function(){ const out=d0.apply(this,arguments); try{ const el=SVMS.el; if(!el) return out; const m=svMsBy(SVMS.sel)||svMsActive()[0]||SVMSL[0]; if(!m) return out;
    const rw=[...el.querySelectorAll('.sv4rw .sv4ri')].filter(e=>!e.classList.contains('sk-rwp')); m.r.forEach(([id],i)=>{ const e=rw[i]; if(e){ e.dataset.svit=id; e.title=(e.title||'')+' · clique: como conseguir'; } });
    const os=el.querySelectorAll('.sv4o'); m.o.forEach((o,i)=>{ const e=os[i]; if(e&&o.t==='ent'&&o.id) e.dataset.svit=Array.isArray(o.id)?o.id[0]:o.id; }); }catch(e){} return out; }; }

/* clique (botão esquerdo) num item marcado; botão do meio no inventário */
addEventListener('mousedown',e=>{ if(CUR!=='surv') return; const t=e.target; if(!t||!t.closest) return;
  if(e.button===0){ const s=t.closest('[data-svit]'); if(!s||!s.closest('#svinfo,#svcraft,#svmiss')) return; const k=s.dataset.svit; if(!k) return;
    if(s.closest('#svinfo')&&SVCC.cur===k) return; e.preventDefault(); svInfoOpen(svCcIt(k)); return; }
  if(e.button===1){ const s=t.closest('#svinv .sv2sl.sv2it'); if(!s||!s.dataset.src) return; const it=svItemAt(s.dataset.src); if(!it||!svShown(it)) return;
    e.preventDefault(); e.stopPropagation(); try{ svTipHide(); }catch(_){} svInfoOpen(it); } },true);
addEventListener('auxclick',e=>{ if(CUR==='surv'&&e.button===1&&e.target&&e.target.closest&&e.target.closest('#svinv,#svinfo')) e.preventDefault(); },true);

/* a dica do inventário já diz se dá para fabricar e onde achar */
{ const th=svTipHtml; svTipHtml=function(it){ let h=th.apply(this,arguments); if(CUR!=='surv'||!it||document.getElementById('svinfo')) return h;
  try{ const key=svCcKey(it), rs=svCcRecipes(key); let s;
    if(rs.length){ const ok=rs.some(r=>svCanCraft(r)); s=`<b style="color:${ok?'#9ae08a':'#e8c060'}">${ok?'✓ Dá para fabricar agora':'⚒ Fabricável'}</b> · ${svRcName(rs[0])}${rs[0].b?' (bancada)':''}`; }
    else { const wf=svWhereFound(it).slice(0,2).map(([t])=>SVLT[t].n.toLowerCase()); const x=(SVCCX[key]||[])[0];
      s=`<b style="color:#a89a86">✕ Não dá para fabricar</b>${wf.length?' · acha em: '+wf.join(', '):x?' · '+x.toLowerCase():''}`; }
    h+=`<div class="td sv-cct">${s}<small>Botão do meio ou botão direito → Informações: como conseguir</small></div>`; }catch(e){} return h; }; }

/* Esc com o painel aberto por cima de outra tela fecha só o painel; fechar a tela leva o painel junto */
{ const w=f0=>function(){ const inf=document.getElementById('svinfo'); if(inf){ const ev=window.event; svInfoClose(); if(ev&&ev.type==='keydown'&&(ev.code==='Escape'||ev.key==='Escape')) return; } return f0.apply(this,arguments); };
  svCraftClose=w(svCraftClose); svMsClose=w(svMsClose); svSkClose=w(svSkClose); svInvClose=w(svInvClose); }
