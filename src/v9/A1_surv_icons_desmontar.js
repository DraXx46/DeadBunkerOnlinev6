/* ================= v9 · SOBREVIVÊNCIA · ÍCONES DE VERDADE E DESMONTAR ITENS =================
   · ícones pintados (img/icons/<id>.webp, 128 px, recortados das folhas que o usuário mandou) no lugar dos desenhos em SVG,
     em todo lugar que usa svIcon: mochila, móvel, arrastar, dica, painel de informações, fabricação. A garrafa d'água mostra o nível.
     Item sem ícone pintado (armas de fogo, munição, armas brancas, explosivos) continua com o desenho de antes
   · desmontar: botão direito num item da mochila → "Desmontar". Leva alguns segundos (anda devagar, como usar um item) e devolve
     materiais: brinquedo dá sucata e às vezes mola, pano dá trapos, mochila dá pano e fita, arma de fogo dá peças, mola e sucata
     (e as balas que estavam no pente), arma branca dá o que foi usado para fazer… Com martelo na mochila é mais rápido e sai um a mais.
     A dica e o painel de informações mostram o que sai */
const SVICO=new Set(['feijao','sardinha','biscoito','chocolate','maca','racao','agua','refri','suco','cerveja','bandagem','kit','analgesico','antibiotico','bolsa','m_escolar','m_trilha','m_militar',
  'martelo','marreta','gazua','pilhas','sucata','pano','madeira','fita','pregos','comida_estragada','agua_suja','bandagem_s','molas','trapos','cano','tijolo','lixo','jornal','lata_vazia',
  'sapato','brinquedo','garrafa_vazia','bancada','vasilha','gasolina','oleo','bateria']);
const SVICO_URL=id=>'img/icons/'+id+'.webp';
/* carrega todos de uma vez (sem "piscar" o ícone na primeira vez que aparece) */
setTimeout(()=>{ for(const id of SVICO){ const i=new Image(); i.decoding='async'; i.src=SVICO_URL(id); } },3000);
{ const ic=svIcon; svIcon=function(it){ const id=it&&(Array.isArray(it.id)?it.id[0]:it.id); if(id&&SVICO.has(id)){
      let h=`<img class="sv-ico" src="${SVICO_URL(id)}" alt="" draggable="false">`;
      if(id==='agua'&&it.fill!=null&&it.fill<1) h=`<span class="sv-icw">${h}<i style="height:${Math.round(it.fill*100)}%"></i></span>`;
      return h; }
    return ic.apply(this,arguments); }; }
v9Css(`.sv-ico{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.55))}
#svinv .sv2sl>.sv-ico,#svinv .sv2sl>.sv-icw{position:absolute;left:7px;top:6px;width:calc(100% - 14px);height:calc(100% - 19px)}
.sv-icw{display:block;position:relative;width:100%;height:100%}.sv-icw>i{position:absolute;right:2px;bottom:2px;width:4px;background:rgba(90,160,230,.9);border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.6)}
#svinvghost .sv-ico{width:100%;height:100%}#svinfo .ii .sv-ico{width:100%;height:100%}`);

/* ---------------- desmontar ---------------- */
/* [id, mínimo, máximo, chance (0–1, padrão 1)] · t: segundos */
const SVDES={
  brinquedo:{t:3,out:[['sucata',1,2],['molas',1,1,0.4]]},
  sapato:{t:2.5,out:[['trapos',1,2]]},
  pano:{t:2,out:[['trapos',2,3]]},
  bandagem:{t:1.5,out:[['trapos',1,1]]},
  bandagem_s:{t:1.2,out:[['trapos',1,1]]},
  vasilha:{t:2.5,out:[['sucata',1,1]]},
  lata_vazia:{t:1.5,out:[['sucata',1,1,0.35]]},
  comida_estragada:{t:1.5,out:[['lata_vazia',1,1]],d:'Joga a comida fora e fica com a lata.'},
  jornal:{t:1,out:[['lixo',2,3]]},
  cano:{t:3,out:[['sucata',1,2]]},
  pilhas:{t:2,out:[['sucata',1,1,0.5]]},
  bolsa:{t:3,out:[['pano',1,2]],empty:1},
  m_escolar:{t:4,out:[['pano',2,2],['fita',0,1]],empty:1},
  m_trilha:{t:5,out:[['pano',3,3],['fita',1,1],['molas',1,1,0.5]],empty:1},
  m_militar:{t:6,out:[['pano',4,4],['fita',1,2],['molas',1,1,0.6]],empty:1},
  kit:{t:4,out:[['bandagem',1,2],['analgesico',1,1,0.5],['pano',1,1]]},
  gazua:{t:2,out:[['molas',1,1],['sucata',1,1,0.5]]},
  martelo:{t:4,out:[['madeira',1,1],['sucata',1,1]]},
  marreta:{t:5,out:[['madeira',1,1],['sucata',2,2]]},
  taco:{t:4,out:[['madeira',1,2]]},
  taco_pregos:{t:5,out:[['madeira',1,1],['pregos',2,5]]},
  cano_m:{t:3,out:[['cano',1,1],['fita',0,1]]},
  pe_de_cabra:{t:5,out:[['sucata',2,3]]},
  machado:{t:5,out:[['madeira',1,1],['sucata',2,2]]},
  facao:{t:4,out:[['sucata',1,2]]},
  faca:{t:3,out:[['sucata',1,1],['madeira',0,1]]},
  bateria:{t:5,out:[['sucata',1,2]]},
  gasolina:{t:3,out:[['sucata',1,1]],d:'Só o galão vazio vira sucata.'}
};
/* arma de fogo: peças, mola e sucata; as balas do pente voltam para a mochila */
function svDesOf(it){ if(!it) return null; if(it.id==='w') return {t:7,out:[['pecas',1,2],['molas',1,1],['sucata',1,2]],gun:1}; return SVDES[it.id]||null; }
function svDesTxt(it){ const R=svDesOf(it); if(!R) return ''; const L=R.out.map(([id,a,b,p])=>{ const n=a===b?String(a):a+'–'+b; return (p&&p<1?'às vezes ':'')+n+' '+((SVIT[id]||{n:id}).n); });
  return L.join(', ')+(R.gun?' e as balas do pente':''); }
const SVDS={it:null,r:null};
function svDesStart(it){ const R=svDesOf(it); if(!R||SVU.it||P.down) return; if(SVB.items.indexOf(it)<0){ toast('Ponha na mochila para desmontar.',{bad:true}); return; }
  const tool=svHasTool(['martelo','marreta']); SVDS.it=it; SVDS.r=R; SVDS.tool=!!tool; SVU.it={id:tool?'_desm':'_des',q:1}; SVU.t=0; SVU.dur=R.t*(tool?0.65:1); SVU.label='Desmontando · '+svItN(it);
  try{ Snd.sample(R.gun?'rl_slide':'wood_break',{vol:0.3,rate:R.gun?0.8:2.4})||Snd.ui('tick'); }catch(e){} if(SVI.open) svInvDraw(); }
function svDesDone(){ const it=SVDS.it, R=SVDS.r, tool=SVDS.tool; SVDS.it=SVDS.r=null; const i=SVB.items.indexOf(it); if(i<0||!R) return;
  if((it.q||1)>1) it.q--; else SVB.items.splice(i,1);
  const got=[]; R.out.forEach(([id,a,b,p],k)=>{ if(p!=null&&p<1&&Math.random()>p) return; let n=a+Math.floor(Math.random()*(b-a+1)); if(tool&&k===0) n++; if(n<=0) return; got.push([id,n]); });
  if(R.gun&&it.mag>0&&SVCAL[it.w]) got.push(['m:'+SVCAL[it.w],it.mag|0]);
  let floor=false; for(const [id,n] of got){ const o={id,q:n}; if(SVMEL[id]) o.dur=SVMEL[id].dur; const put=svBagAdd(o); if(put<n){ svPileAt(P.pos.x,P.pos.z).items.push(Object.assign({},o,{q:n-put})); floor=true; } }
  try{ Snd.sample(R.gun?'rl_arm':'wood_break',{vol:0.45,rate:R.gun?1:1.8})||Snd.place(); }catch(e){}
  toast(got.length?'Desmontou: '+got.map(([id,n])=>n+'× '+svItN({id,q:n})).join(', ')+(floor?' (o que não coube ficou no chão)':''):'Não sobrou nada que preste.');
  if(SVI.open) svInvDraw(); }
{ const uf=svUseFrame; svUseFrame=function(dt){ if(SVDS.r&&SVU.it&&(SVU.it.id==='_des'||SVU.it.id==='_desm')){ if(P.down||G.state==='over'||SVB.items.indexOf(SVDS.it)<0){ SVU.it=null; SVDS.it=SVDS.r=null; return; }
      SVU.t+=dt; Wp.swapT=Math.max(Wp.swapT,0.2); Wp.reloading=false;
      if(SVU.hotT>0){ const k=Math.min(SVU.hotT,dt), per=SVU.hot/SVU.hotT*k; P.hp=Math.min(P.maxHp,P.hp+per); SVU.hot-=per; SVU.hotT-=k; }
      if(SVU.t>=SVU.dur){ SVU.it=null; svDesDone(); }
      else if(SVI.open){ const b=SVI.el&&SVI.el.querySelector('.sv2pb i'); if(b) b.style.width=Math.round(SVU.t/SVU.dur*100)+'%'; } return; }
    return uf.apply(this,arguments); }; }
/* menu do botão direito: "Desmontar" logo depois de "Informações" */
{ const co=svCtxOpen; svCtxOpen=function(src){ co.apply(this,arguments); const m=document.getElementById('svctx'), it=svItemAt(src); if(!m||!it||src[0]!=='b') return; const R=svDesOf(it); if(!R) return;
    const r=document.createElement('div'); const off=!!SVU.it; r.className='co'+(off?' off':''); r.textContent='Desmontar'+(svHasTool(['martelo','marreta'])?' (com martelo)':'');
    r.title='Dá: '+svDesTxt(it); r.onclick=e=>{ e.stopPropagation(); if(off) return; svCtxClose(); svDesStart(it); };
    const after=[...m.querySelectorAll('.co')].find(x=>x.textContent==='Informações'); (after||m.querySelector('.ch')).after(r); }; }
/* dica e painel: o que sai desmontando */
{ const th=svTipHtml; svTipHtml=function(it){ let h=th.apply(this,arguments); const t=svDesTxt(it); if(t) h+=`<div class="td" style="color:#b8a070">Desmontar: ${t}</div>`; return h; }; }
{ const io=svInfoOpen; svInfoOpen=function(it){ const r=io.apply(this,arguments); try{ const t=svDesTxt(it), el=document.getElementById('svinfo'); if(t&&el){ const box=el.querySelector('.ip')||el; const d=document.createElement('div'); d.style.cssText='margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08);color:#c8b080;font-size:13px';
      d.innerHTML=`<b style="letter-spacing:.12em;font-size:11px;color:#9a8a6a">DESMONTAR</b><br>${t}${SVDES[it.id]&&SVDES[it.id].d?'<br><span style="color:#8a8070">'+SVDES[it.id].d+'</span>':''}<br><span style="color:#8a8070">Com martelo é mais rápido e sai um a mais.</span>`; box.appendChild(d); } }catch(e){} return r; }; }
/* itens novos dos ícones (para os carros que vêm depois): gasolina, óleo e bateria já existem como item */
Object.assign(SVIT,{
  gasolina:SVIT.gasolina||{n:'Galão de gasolina',cat:'util',kg:4,d:'Para o carro (vazio vira sucata).'},
  oleo:SVIT.oleo||{n:'Óleo de motor',cat:'util',kg:1,d:'Para o motor do carro.'},
  bateria:SVIT.bateria||{n:'Bateria de carro',cat:'util',kg:12,d:'Para dar partida no carro.'} });
{ const add=(t,e)=>{ if(SVLT[t]) SVLT[t].L.push(e); }; add('porta_malas',['gasolina',0.6]); add('porta_malas',['oleo',0.5]); add('caixa_ferr',['oleo',0.4]); add('bancada',['bateria',0.2]); add('porta_malas',['bateria',0.15]); }
