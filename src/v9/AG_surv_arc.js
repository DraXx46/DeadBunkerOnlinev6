/* ================= v9 · SOBREVIVÊNCIA · INVENTÁRIO, FABRICAÇÃO E MISSÕES ESTILO ARC RAIDERS =================
   · abas no topo (INVENTÁRIO · Tab, FABRICAR · K, MISSÕES · J) ligando as três telas; clicar troca sem fechar o jogo
   · fabricação nova: filtros por categoria (Tudo, Prontos e as categorias das receitas), grade de cartões com a cor da raridade,
     selo de pronto / quanto falta / bancada; painel com ícone grande, materiais com tem/precisa, quantidade (− +, até o máximo
     que dá para fazer) e fila (fabrica um atrás do outro), botão RASTREAR (até 3 receitas)
   · rastrear: os materiais das receitas rastreadas e das missões ganham um losango ◆ nos espaços do inventário e dos móveis,
     e um painel no canto direito da tela mostra o que falta (tem/precisa) e os objetivos da missão fixada
   · missões por rádio de três sobreviventes (Celeste, Sargento Valdir, Doutora Inês), 5 cada em sequência: entregar itens,
     matar zumbis (qualquer jeito ou corpo a corpo), visitar lugares da cidade, revistar móveis, fabricar, derrubar árvores,
     desmontar e sobreviver até um dia. Recompensas vão para a mochila (o que não couber fica no chão). Salvas no jogo (d.miss)
   · console: sv_missoes [completar] */
const SVAR={trk:[],f:'Tudo',qn:0,n:1,hudT:0};
v9Css(`#sv-tabs{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:97;display:flex;gap:4px;padding:4px;background:rgba(8,8,10,.82);border:1px solid #3a3226;border-radius:3px;font:13px "Special Elite",monospace}
#sv-tabs .sv-tb{all:unset;cursor:pointer;padding:7px 16px;color:#a8987a;letter-spacing:.14em;border-bottom:2px solid transparent}#sv-tabs .sv-tb:hover{color:#e8dcc0;background:rgba(255,255,255,.04)}
#sv-tabs .sv-tb.sv-on{color:#f2e6c8;border-bottom-color:#c9a24a;background:rgba(201,162,74,.1)}#sv-tabs .sv-tb small{opacity:.55;margin-left:6px;letter-spacing:0}#sv-tabs .sv-tb .sv-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e0b450;margin-left:6px;box-shadow:0 0 6px #e0b450}
#svinv{padding-top:56px;box-sizing:border-box}
#svcraft .sv3w{width:min(1120px,96vw);height:min(680px,88vh);margin-top:30px}
#svcraft .sv3b{flex:1;display:flex;min-height:0}#svcraft .sv3l{width:58%;display:flex;flex-direction:column;border-right:1px solid #3a3226;min-height:0}
#svcraft .sv3f{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px;border-bottom:1px solid #2a241c}
#svcraft .sv3ch{all:unset;cursor:pointer;font-size:11px;letter-spacing:.12em;padding:5px 10px;border:1px solid #3a3226;color:#a8987a}#svcraft .sv3ch:hover{color:#e8dcc0}#svcraft .sv3ch.sv-on{border-color:#c9a24a;color:#1a140c;background:#c9a24a}
#svcraft .sv3g{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;padding:12px 14px;align-content:start}
#svcraft .sv3c{position:relative;height:118px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);border-radius:3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;padding:8px 6px 6px;box-sizing:border-box;overflow:hidden}
#svcraft .sv3c:hover{background:rgba(255,255,255,.07)}#svcraft .sv3c.sv-sel{border-color:#c9a24a;box-shadow:0 0 0 1px #c9a24a inset,0 0 14px rgba(201,162,74,.25)}
#svcraft .sv3c .sv3i{width:56px;height:56px;position:relative}#svcraft .sv3c .sv3i svg,#svcraft .sv3c .sv3i img{width:56px;height:56px;display:block}
#svcraft .sv3c .sv3n{font-size:11px;line-height:1.2;text-align:center;margin-top:4px;color:#e8dcc0;max-height:27px;overflow:hidden}#svcraft .sv3c.sv-no .sv3n{color:#8a7e6a}#svcraft .sv3c.sv-no .sv3i{opacity:.55;filter:grayscale(.6)}
#svcraft .sv3c .sv3s{position:absolute;top:4px;right:5px;font-size:10px}#svcraft .sv3c .sv3s.ok{color:#9ac86a}#svcraft .sv3c .sv3s.lk{color:#e8743a}#svcraft .sv3c .sv3s.pt{color:#c8bba6}
#svcraft .sv3c .sv3r{position:absolute;left:0;right:0;bottom:0;height:3px}#svcraft .sv3c .sv3t{position:absolute;top:4px;left:5px;font-size:11px;color:#e0b450}
#svcraft .sv3d{flex:1;padding:16px 20px;display:flex;flex-direction:column;gap:10px;overflow-y:auto}
#svcraft .sv3top{display:flex;gap:14px;align-items:center}#svcraft .sv3big{width:104px;height:104px;flex:none;border:1px solid #3a3226;border-radius:3px;background:radial-gradient(circle at 50% 60%,var(--rc,#555) -60%,rgba(0,0,0,.4) 70%);position:relative}
#svcraft .sv3big svg,#svcraft .sv3big img{position:absolute;inset:10px;width:84px;height:84px}#svcraft .sv3d h4{margin:0;font:700 21px "Stardos Stencil",Impact,sans-serif;letter-spacing:.05em;color:#f2e6c8}
#svcraft .sv3rl{font-size:11px;letter-spacing:.16em}#svcraft .sv3q{display:flex;align-items:center;gap:6px}#svcraft .sv3q button{all:unset;cursor:pointer;width:28px;height:28px;text-align:center;line-height:28px;border:1px solid #5a4e38;color:#e8dcc0}#svcraft .sv3q button:hover{background:rgba(255,255,255,.06)}
#svcraft .sv3q b{min-width:34px;text-align:center;font-size:16px}#svcraft .sv3q small{color:#8a7e6a}
#svcraft button.sv3tk{all:unset;cursor:pointer;font:13px "Special Elite",monospace;border:1px solid #5a4e38;color:#c8bba6;padding:9px 14px;letter-spacing:.08em}#svcraft button.sv3tk.sv-on{border-color:#e0b450;color:#e0b450}
#svcraft .sv3fila{font-size:12px;color:#e0b450}
#svinv .sv2sl .sv-tk{position:absolute;left:3px;top:2px;z-index:2;font-size:10px;color:#e0b450;text-shadow:0 0 4px rgba(224,180,80,.8)}
#sv-trk{position:fixed;right:14px;top:112px;z-index:40;width:250px;font:12px "Special Elite",monospace;color:#e8e2d4;pointer-events:none;display:flex;flex-direction:column;gap:6px}
#sv-trk .sv-tkb{background:rgba(10,10,12,.62);border-left:2px solid #c9a24a;padding:6px 9px 7px}#sv-trk .sv-tkh{font-size:10px;letter-spacing:.16em;color:#c9a24a;margin-bottom:3px}#sv-trk .sv-tkn{color:#f2e6c8;margin-bottom:3px}
#sv-trk .sv-tkr{display:flex;justify-content:space-between;gap:8px;color:#c8bba6}#sv-trk .sv-tkr.ok{color:#9ac86a}#sv-trk .sv-tkr.ok>span:first-child::before{content:'✓ ';}
body.svpanel #sv-trk{display:none}
#svmiss{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(16,18,22,.94),rgba(3,4,5,.98));font-family:"Special Elite",monospace;color:#e8dcc0}
#svmiss .sv4w{width:min(1120px,96vw);height:min(680px,88vh);margin-top:30px;display:flex;background:linear-gradient(180deg,#1c1a17,#141210);border:1px solid #5a4e38;box-shadow:0 20px 60px rgba(0,0,0,.7)}
#svmiss .sv4l{width:38%;border-right:1px solid #3a3226;overflow-y:auto;padding:10px 0}#svmiss .sv4h{padding:6px 16px 10px;font:700 20px "Stardos Stencil",Impact,sans-serif;letter-spacing:.16em}
#svmiss .sv4g{display:flex;align-items:center;gap:10px;padding:10px 16px 6px}#svmiss .sv4av{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 15px "Stardos Stencil",Impact,sans-serif;color:#141210;flex:none;box-shadow:0 0 0 2px rgba(0,0,0,.5),0 0 10px rgba(0,0,0,.4)}
#svmiss .sv4gn b{display:block;font-size:14px;color:#f2e6c8}#svmiss .sv4gn small{color:#8a7e6a;font-size:11px}
#svmiss .sv4m{display:flex;align-items:center;gap:8px;padding:7px 16px 7px 64px;cursor:pointer;border-left:3px solid transparent;font-size:13px}#svmiss .sv4m:hover{background:rgba(255,255,255,.04)}
#svmiss .sv4m.sv-sel{background:rgba(201,162,74,.12);border-left-color:#c9a24a}#svmiss .sv4m .sv4st{margin-left:auto;font-size:10px;letter-spacing:.1em}#svmiss .sv4m.dn{color:#7a8a6a}#svmiss .sv4m.lk{color:#5a5248;cursor:default}
#svmiss .sv4d{flex:1;padding:18px 24px;display:flex;flex-direction:column;gap:12px;overflow-y:auto}#svmiss .sv4d h4{margin:0;font:700 24px "Stardos Stencil",Impact,sans-serif;letter-spacing:.05em;color:#f2e6c8}
#svmiss .sv4q{color:#c8bba6;font-style:italic;line-height:1.5;border-left:2px solid #5a4e38;padding-left:12px}#svmiss .sv4k{font-size:11px;letter-spacing:.16em;color:#9a8a6a}
#svmiss .sv4o{display:flex;flex-direction:column;gap:4px;padding:7px 10px;background:rgba(0,0,0,.25);border:1px solid #2e281e}#svmiss .sv4o .sv4ot{display:flex;justify-content:space-between}#svmiss .sv4o.ok .sv4ot{color:#9ac86a}#svmiss .sv4o.ok .sv4ot>span:first-child::before{content:'✓ ';}
#svmiss .sv4o .sv4pb{height:5px;background:#0e0c0a;border:1px solid #3a3226}#svmiss .sv4o .sv4pb i{display:block;height:100%;background:#c9a24a}#svmiss .sv4o.ok .sv4pb i{background:#6ab04a}
#svmiss .sv4rw{display:flex;gap:8px;flex-wrap:wrap}#svmiss .sv4ri{width:70px;height:70px;position:relative;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);border-radius:3px}#svmiss .sv4ri svg,#svmiss .sv4ri img{position:absolute;inset:8px 8px 14px;width:auto;height:auto;max-width:54px;max-height:48px;margin:auto}
#svmiss .sv4ri span{position:absolute;right:4px;bottom:3px;font-size:11px}#svmiss .sv4bt{display:flex;gap:10px;margin-top:auto;flex-wrap:wrap}
#svmiss button.svb{all:unset;cursor:pointer;font:14px "Special Elite",monospace;background:#c9a24a;color:#1a140c;padding:10px 20px;letter-spacing:.08em}#svmiss button.svb[disabled]{background:#3a3226;color:#7a6e5a;cursor:default}
#svmiss button.sv4tk{all:unset;cursor:pointer;font:13px "Special Elite",monospace;border:1px solid #5a4e38;color:#c8bba6;padding:9px 14px}#svmiss button.sv4tk.sv-on{border-color:#e0b450;color:#e0b450}`);

/* ---------------- abas no topo ---------------- */
function svTabsSync(){ const on=CUR==='surv'&&G.state==='playing'&&((typeof SVI!=='undefined'&&SVI.open)||SVCR.open||SVMS.open); let el=document.getElementById('sv-tabs');
  document.body.classList.toggle('sv-tabon',!!on); if(!on){ if(el) el.remove(); return; } const cur=SVMS.open?'m':SVCR.open?'c':'i', ready=svMsReady().length>0;
  const h=`<button type="button" class="sv-tb${cur==='i'?' sv-on':''}" data-t="i">INVENTÁRIO<small>Tab</small></button><button type="button" class="sv-tb${cur==='c'?' sv-on':''}" data-t="c">FABRICAR<small>K</small></button><button type="button" class="sv-tb${cur==='m'?' sv-on':''}" data-t="m">MISSÕES<small>J</small>${ready?'<span class="sv-dot"></span>':''}</button>`;
  if(!el){ el=v9El('div',''); el.id='sv-tabs'; document.body.appendChild(el); el.addEventListener('mousedown',e=>{ e.stopPropagation(); const b=e.target.closest('.sv-tb'); if(b) svTabGo(b.dataset.t); }); }
  if(el.dataset.h!==h){ el.dataset.h=h; el.innerHTML=h; } }
function svTabGo(t){ if(t==='i'&&!(typeof SVI!=='undefined'&&SVI.open)){ svMsClose(true); svCraftClose(true); svInvOpen(null); }
  else if(t==='c'&&!SVCR.open){ svMsClose(true); svCraftOpen(); } else if(t==='m'&&!SVMS.open) svMsOpen(); }
v9On('always',()=>{ try{ svTabsSync(); }catch(e){} });

/* o inventário desce para caber as abas (a escala do A2 passa a contar a faixa de cima) */
svInvFit=function(){ try{ const iw=SVI.el&&SVI.el.querySelector('.sv2iw'); if(!iw) return; const h=iw.offsetHeight, w=iw.offsetWidth, H=innerHeight, W=innerWidth, pad=56; if(!h||!w) return;
  const k=Math.min(1,(H-pad-100)/h,(W-16)/w), T=pad+Math.max(4,(H-pad-92-h*k)/2); iw.style.transformOrigin='50% 0'; iw.style.transform=`translateY(${(T-(pad+(H-pad-h)/2)).toFixed(1)}px) scale(${k.toFixed(3)})`; }catch(e){} };
/* ---------------- fabricação estilo Arc Raiders ---------------- */
const svArIc=id=>{ if(Array.isArray(id)) id=id[0]; return svIcon(typeof id==='string'&&id.startsWith('w:')?{id:'w',w:id.slice(2)}:{id}); };
const svArItem=o=>o.startsWith('w:')?{id:'w',w:o.slice(2),mag:0}:{id:o,q:1};
function svArMax(r){ if(r.b&&!svBenchNear()) return 0; let m=99; for(const [id,q] of r.need) m=Math.min(m,Math.floor(svHave(id)/q)); return Math.max(0,m); }
function svArNeedN(id){ return Array.isArray(id)?id.map(x=>svItN({id:x,q:2})).join(' ou '):svItN({id,q:2}); }
svCraftDraw=function(){ const el=SVCR.el; if(!el) return; const bench=!!svBenchNear(); const cats=['Tudo','Prontos',...new Set(SVRC.map(r=>r.cat))];
  if(!cats.includes(SVAR.f)) SVAR.f='Tudo'; const list=SVRC.filter(r=>SVAR.f==='Tudo'||(SVAR.f==='Prontos'?svCanCraft(r):r.cat===SVAR.f));
  const r=SVRC.find(q=>q.id===SVCR.sel)||list[0]||SVRC[0]; SVCR.sel=r.id; const busy=!!SVCR.r, mx=svArMax(r); SVAR.n=Math.max(1,Math.min(SVAR.n,Math.max(1,mx)));
  let Gh=''; for(const q of list){ const ok=svCanCraft(q), lk=q.b&&!bench, have=q.need.filter(([id,n])=>svHave(id)>=n).length, rc=SVRAR[svRar(svArItem(q.out[0]))]||SVRAR.comum;
    Gh+=`<div class="sv3c${q.id===r.id?' sv-sel':''}${ok?'':' sv-no'}" data-r="${q.id}"><div class="sv3i">${svArIc(q.out[0])}</div><div class="sv3n">${svRcName(q)}${q.out[1]>1?' ×'+q.out[1]:''}</div>${lk?'<span class="sv3s lk">🔒</span>':ok?'<span class="sv3s ok">✓</span>':`<span class="sv3s pt">${have}/${q.need.length}</span>`}${SVAR.trk.includes(q.id)?'<span class="sv3t">◆</span>':''}<i class="sv3r" style="background:${rc[0]}"></i></div>`; }
  const rc=SVRAR[svRar(svArItem(r.out[0]))]||SVRAR.comum, nn=SVAR.n;
  const need=r.need.map(([id,q])=>{ const h=svHave(id), w=q*nn; return `<div class="scnr${h<w?' scbad':''}"><div class="scic">${svArIc(id)}</div><span class="scnm">${svArNeedN(id)}</span><span class="schv">${h} / ${w}</span></div>`; }).join('');
  const trk=SVAR.trk.includes(r.id); const sc0=el.querySelector('.sv3g'), sct=sc0?sc0.scrollTop:0;
  el.innerHTML=`<div class="sccw sv3w"><div class="scch"><b>FABRICAÇÃO</b><span class="scbn${bench?' scon':''}">${bench?'bancada por perto':'sem bancada por perto'}</span><span>K ou Esc fecha · o tempo não para</span></div>
    <div class="sv3b"><div class="sv3l"><div class="sv3f">${cats.map(c=>`<button type="button" class="sv3ch${c===SVAR.f?' sv-on':''}" data-f="${c}">${c.toUpperCase()}</button>`).join('')}</div><div class="sv3g">${Gh||'<span style="color:#8a7e6a;padding:10px">Nada aqui ainda.</span>'}</div></div>
      <div class="sv3d"><div class="sv3top"><div class="sv3big" style="--rc:${rc[0]}">${svArIc(r.out[0])}</div><div><h4>${svRcName(r)}${r.out[1]>1?' ×'+r.out[1]:''}</h4><div class="sv3rl" style="color:${rc[0]}">${rc[1]} · ${r.cat.toUpperCase()}</div><div style="font-size:12px;color:#8a7e6a;margin-top:4px">${r.t} s cada${r.b?' · precisa de bancada':''}</div></div></div>
        <div class="scds">${svRcDesc(r)}</div><div class="sccg" style="padding:0">MATERIAIS${nn>1?' (×'+nn+')':''}</div><div class="scneed">${need}</div>
        ${r.b?`<div class="scds" style="font-size:12px;color:${bench?'#9ac86a':'#e8743a'}">${bench?'Bancada por perto.':'Precisa de uma bancada a até 3 m.'}</div>`:''}
        <div class="sv3q"><span class="sv4k" style="font-size:11px;letter-spacing:.14em;color:#9a8a6a;margin-right:6px">QUANTIDADE</span><button type="button" data-q="-1">−</button><b>${nn}</b><button type="button" data-q="1">+</button><small>máx. ${mx}</small></div>
        ${SVAR.qn>0&&busy?`<div class="sv3fila">Na fila depois desta: ${SVAR.qn}</div>`:''}
        <div class="scgo"><button type="button" class="svb" data-go="1" ${mx>0&&!busy?'':'disabled'}>${busy?'FABRICANDO…':'FABRICAR'+(nn>1?' ×'+nn:'')}</button><button type="button" class="sv3tk${trk?' sv-on':''}" data-tk="1">◆ ${trk?'RASTREANDO':'RASTREAR'}</button><div class="scpb"><i style="width:${busy?Math.round(SVU.t/SVU.dur*100):0}%"></i></div></div></div></div></div>`;
  const sc1=el.querySelector('.sv3g'); if(sc1) sc1.scrollTop=sct;
  const W=el.querySelector('.sccw'); W.addEventListener('mousedown',e=>{ e.stopPropagation();
    const c=e.target.closest('.sv3c'), f=e.target.closest('.sv3ch'), q=e.target.closest('[data-q]'), go=e.target.closest('[data-go]'), tk=e.target.closest('[data-tk]');
    if(c){ SVCR.sel=c.dataset.r; SVAR.n=1; svCraftDraw(); } else if(f){ SVAR.f=f.dataset.f; svCraftDraw(); } else if(q){ SVAR.n=Math.max(1,Math.min(Math.max(1,svArMax(r)),SVAR.n+(+q.dataset.q))); svCraftDraw(); }
    else if(go&&!go.disabled){ const n=SVAR.n; if(svCraftStart(r)){ SVAR.qn=n-1; SVAR.qr=r.id; svCraftDraw(); } }
    else if(tk){ const i=SVAR.trk.indexOf(r.id); if(i>=0) SVAR.trk.splice(i,1); else { SVAR.trk.push(r.id); if(SVAR.trk.length>3) SVAR.trk.shift(); toast('Rastreando: '+svRcName(r)+'. Os materiais ganham ◆ no inventário.'); } svCraftDraw(); } }); };
/* fila: depois de terminar, começa a próxima se der */
{ const d0=svCraftDone; svCraftDone=function(r){ const out=d0.apply(this,arguments); try{ svMsEvent('fab',r.id,1); }catch(e){}
    if(SVAR.qn>0&&SVAR.qr===r.id){ if(svCanCraft(r)){ SVAR.qn--; setTimeout(()=>{ if(!SVCR.r&&!SVU.it&&svCraftStart(r)) svCraftDraw(); else SVAR.qn=0; },250); } else { SVAR.qn=0; toast('Fila parada: faltou material.',{bad:true}); } }
    if(SVAR.trk.includes(r.id)&&!svCanCraft(r)&&SVAR.qn===0) { /* continua rastreando: o jogador decide */ } return out; }; }
/* o losango ◆ nos itens que as receitas rastreadas e as missões pedem */
function svArWanted(){ const S=new Set(); for(const id of SVAR.trk){ const r=SVRC.find(q=>q.id===id); if(r) for(const [n] of r.need) (Array.isArray(n)?n:[n]).forEach(x=>S.add(x)); }
  for(const m of svMsActive()) m.o.forEach((o,i)=>{ if(o.t==='ent'&&svMsProg(m,i)<o.q) (Array.isArray(o.id)?o.id:[o.id]).forEach(x=>S.add(x)); }); return S; }
{ const c0=svCell; svCell=function(it){ const h=c0.apply(this,arguments); try{ if(CUR==='surv'&&it&&it.rv===undefined&&svArWanted().has(it.id)){ const k=h.lastIndexOf('</div>'); return h.slice(0,k)+'<span class="sv-tk" title="Rastreado">◆</span>'+h.slice(k); } }catch(e){} return h; }; }

/* ---------------- missões ---------------- */
const SVMG={celeste:{n:'Celeste',r:'Rádio da igreja',c:'#d8b25a',ab:'CE'},valdir:{n:'Sargento Valdir',r:'Base do exército',c:'#7aa05a',ab:'SV'},ines:{n:'Doutora Inês',r:'Hospital',c:'#c87a6a',ab:'DI'}};
const SVMSL=[
  {id:'c1',g:'celeste',n:'Sinal na igreja',q:'Se alguém está ouvindo… a igreja ainda está de pé. Vá até lá e me diga se dá para usar como abrigo.',o:[{t:'vis',b:'igreja'}],r:[['agua',2],['biscoito',1]]},
  {id:'c2',g:'celeste',n:'Despensa vazia',q:'Tem gente aqui comigo e a comida acabou. Qualquer lata serve: feijão, sardinha, ração.',o:[{t:'ent',id:['feijao','sardinha','racao'],q:3,n:'Comida em lata'}],r:[['bandagem',2],['pilhas',1]]},
  {id:'c3',g:'celeste',n:'Olhos na cidade',q:'Preciso saber o que sobrou nas casas. Revire armários, gavetas, geladeiras. Tudo.',o:[{t:'rev',q:15,n:'Revistar móveis'}],r:[['lamparina',1],['oleo_coz',1]]},
  {id:'c4',g:'celeste',n:'Lenha para a noite',q:'As noites estão frias e a fogueira não pode apagar. Derrube umas árvores e me traga tábuas.',o:[{t:'arv',q:2,n:'Derrubar árvores'},{t:'ent',id:'madeira',q:6,n:'Tábuas'}],r:[['martelo',1],['pregos',20]]},
  {id:'c5',g:'celeste',n:'O mercado',q:'Dizem que o mercado ainda tem água. Vá lá e traga o que conseguir.',o:[{t:'vis',b:'mercado'},{t:'ent',id:['agua','agua_suja'],q:3,n:'Garrafas de água'}],r:[['m_trilha',1]]},
  {id:'v1',g:'valdir',n:'Prova de fogo',q:'Aqui é o sargento Valdir. Se quer ajuda do exército, mostre que sabe se virar. Derrube dez desses.',o:[{t:'mat',q:10,n:'Matar zumbis'}],r:[['m:p9',15]]},
  {id:'v2',g:'valdir',n:'Silêncio',q:'Tiro chama a horda. Aprenda a trabalhar quieto: corpo a corpo.',o:[{t:'mat',q:8,m:1,n:'Matar no corpo a corpo'}],r:[['facao',1]]},
  {id:'v3',g:'valdir',n:'A delegacia',q:'A delegacia tinha um arsenal. Vá ver o que restou.',o:[{t:'vis',b:'delegacia'}],r:[['pecas',2],['molas',2]]},
  {id:'v4',g:'valdir',n:'Armeiro',q:'Munição não cai do céu. Monte uma bancada e faça a sua.',o:[{t:'fab',id:'mun_p9',q:2,n:'Fabricar munição 9 mm'}],r:[['polvora',8]]},
  {id:'v5',g:'valdir',n:'Limpeza',q:'A rua da base está tomada. Limpe a área: quarenta.',o:[{t:'mat',q:40,n:'Matar zumbis'}],r:[['w:db',1],['m:c12',10]]},
  {id:'i1',g:'ines',n:'Primeiros socorros',q:'Doutora Inês falando. Ferida aberta mata mais que mordida. Aprenda a fazer bandagem com pano.',o:[{t:'fab',id:'bandagem_s',q:2,n:'Fabricar bandagem simples'}],r:[['analgesico',1]]},
  {id:'i2',g:'ines',n:'A farmácia',q:'A farmácia do centro pode ter remédio. Vá antes que outros cheguem.',o:[{t:'vis',b:'farmacia'}],r:[['kit',1]]},
  {id:'i3',g:'ines',n:'Pano limpo',q:'Estou sem curativo aqui no hospital. Pano, qualquer pano.',o:[{t:'ent',id:['pano','trapos'],q:6,n:'Pano ou trapos'}],r:[['antibiotico',1]]},
  {id:'i4',g:'ines',n:'Nada se perde',q:'Lixo vira material. Desmonte o que não serve e aproveite as peças.',o:[{t:'des',q:5,n:'Desmontar itens'}],r:[['sucata',6],['fita',2]]},
  {id:'i5',g:'ines',n:'O hospital',q:'Se você aguentou até aqui, venha até o hospital. Preciso de alguém lá dentro… e vivo.',o:[{t:'vis',b:'hospital'},{t:'dia',q:3,n:'Sobreviver até o dia 3'}],r:[['m_militar',1]]}];
const SVMS={open:false,el:null,sel:null,t0:0,st:null};
function svMsFresh(){ return {done:{},p:{},pin:null,got:{}}; }
SVMS.st=svMsFresh();
function svMsBy(id){ return SVMSL.find(m=>m.id===id); }
function svMsActive(){ const A=[]; for(const g in SVMG){ const m=SVMSL.find(q=>q.g===g&&!SVMS.st.done[q.id]); if(m) A.push(m); } return A; }
function svMsProg(m,i){ const o=m.o[i]; if(o.t==='dia') return Math.min(o.q,SVDN.day|0); if(o.t==='vis') return SVMS.st.p[m.id+':'+i]?1:0; return Math.min(o.q,SVMS.st.p[m.id+':'+i]|0); }
function svMsGoal(o){ return o.t==='vis'?1:o.q; }
function svMsOk(m){ return m.o.every((o,i)=>svMsProg(m,i)>=svMsGoal(o)); }
function svMsReady(){ return svMsActive().filter(svMsOk); }
function svMsOName(o){ if(o.n) return o.n; if(o.t==='vis'){ const T=SVT[o.b]; return 'Visitar: '+((T&&T.n)?T.n.charAt(0)+T.n.slice(1).toLowerCase():o.b); } return o.t; }
function svMsBld(type){ const b=SV.specials&&SV.specials[type]; if(b) return b; return (SV.bld||[]).find(q=>q.type===type)||null; }
/* progresso */
function svMsEvent(t,a,n){ if(CUR!=='surv') return; for(const m of svMsActive()) m.o.forEach((o,i)=>{ if(o.t!==t) return; if(t==='fab'&&o.id&&o.id!==a) return; if(t==='mat'&&o.m&&!a) return;
    const k=m.id+':'+i, was=svMsProg(m,i); if(was>=svMsGoal(o)) return; SVMS.st.p[k]=(SVMS.st.p[k]|0)+(n||1); const now=svMsProg(m,i);
    if(now>=svMsGoal(o)){ toast('Objetivo cumprido: '+svMsOName(o)+(svMsOk(m)?' · missão pronta (J)':'')); svMsRadio(); } }); }
v9On('kill',(x,z,kind,part,src)=>{ if(CUR!=='surv') return; const melee=src==='knife'||(typeof SVH!=='undefined'&&SVH.fists)||(typeof Wp!=='undefined'&&Wp.knifeOut)||(typeof svUnarmed==='function'&&svUnarmed()); svMsEvent('mat',melee?1:0,1); });
{ const s0=svcSearch; svcSearch=function(c){ const fresh=c&&!c.items; const r=s0.apply(this,arguments); if(fresh&&!(typeof SVSV!=='undefined'&&SVSV.busy)) try{ svMsEvent('rev',null,1); }catch(e){} return r; }; }
{ const f0=svTrFell; svTrFell=function(){ const r=f0.apply(this,arguments); if(r&&!(typeof SVTR!=='undefined'&&SVTR.quiet)) try{ svMsEvent('arv',null,1); }catch(e){} return r; }; }
{ const d0=svDesDone; svDesDone=function(){ const ok=!!SVDS.it; const r=d0.apply(this,arguments); if(ok) try{ svMsEvent('des',null,1); }catch(e){} return r; }; }
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing') return; SVAR.vT=(SVAR.vT||0)-Math.min(0.1,dt||0.016); if(SVAR.vT>0) return; SVAR.vT=0.3; const u=Math.floor(P.pos.x/S)-SV.OX, v=Math.floor(P.pos.z/S);
  for(const m of svMsActive()) m.o.forEach((o,i)=>{ if(o.t!=='vis'||SVMS.st.p[m.id+':'+i]) return; const b=svMsBld(o.b); if(!b) return; if(u>=b.x0-1&&u<=b.x1+1&&v>=b.z0-1&&v<=b.z1+1){ SVMS.st.p[m.id+':'+i]=1; toast('Objetivo cumprido: '+svMsOName(o)+(svMsOk(m)?' · missão pronta (J)':'')); svMsRadio(); } });
  const d=SVDN.day|0; if(d!==SVAR.lastDay){ SVAR.lastDay=d; for(const m of svMsActive()) if(m.o.some(o=>o.t==='dia'&&d>=o.q)&&svMsOk(m)) toast('Missão pronta: '+m.n+' (J)'); } });
function svMsRadio(){ try{ if(!Snd.ctx) return; const t=Snd.now, nd=Snd.out(0.5,0,0.05,null); Snd.burstTo(nd,{t,type:'bandpass',freq:1800,q:1,dur:0.25,gain:0.12,attack:0.01}); Snd.oscTo(nd,{t:t+0.02,freq:1250,dur:0.08,gain:0.04,type:'square',lp:2500}); Snd.oscTo(nd,{t:t+0.13,freq:1650,dur:0.1,gain:0.04,type:'square',lp:2500}); }catch(e){} }
/* entregar e receber */
function svMsDeliver(m){ let got=0; m.o.forEach((o,i)=>{ if(o.t!=='ent') return; const k=m.id+':'+i, need=o.q-(SVMS.st.p[k]|0); if(need<=0) return; let left=need;
    for(const id of (Array.isArray(o.id)?o.id:[o.id])){ if(left<=0) break; const h=svHave(id); if(!h) continue; const n=Math.min(h,left); svTakeMat(id,n); left-=n; got+=n; } SVMS.st.p[k]=(SVMS.st.p[k]|0)+(need-left); });
  if(got){ try{ svIS('soltar','plastico'); }catch(e){} toast('Entregou '+got+' ite'+(got>1?'ns':'m')+'.'); if(svMsOk(m)) svMsRadio(); } else { try{ svIS('negado'); }catch(e){} toast('Você não tem o que ela pede.',{bad:true}); } }
function svMsGive(id,q){ let o; if(id.startsWith('w:')) o={id:'w',w:id.slice(2),mag:0,q:1}; else { o={id,q}; if(SVMEL[id]) o.dur=SVMEL[id].dur; } const put=svBagAdd(o); if(put<(o.q||1)){ svStackIn(svPileAt(P.pos.x,P.pos.z).items,Object.assign({},o,{q:(o.q||1)-put})); return false; } return true; }
function svMsClaim(m){ if(!svMsOk(m)||SVMS.st.done[m.id]) return; SVMS.st.done[m.id]=1; let floor=false; for(const [id,q] of m.r) if(!svMsGive(id,q)) floor=true;
  try{ svIS('craft_fim'); }catch(e){} banner('Missão concluída: '+m.n,m.r.map(([id,q])=>q+'× '+svItN(id.startsWith('w:')?{id:'w',w:id.slice(2)}:{id,q})).join(', ')+(floor?' (parte ficou no chão)':''),'');
  if(SVMS.st.pin===m.id) SVMS.st.pin=null; const nx=SVMSL.find(q=>q.g===m.g&&!SVMS.st.done[q.id]); if(nx){ SVMS.sel=nx.id; setTimeout(()=>{ toast('Rádio: '+SVMG[m.g].n+' tem uma missão nova — '+nx.n); svMsRadio(); },1600); }
  try{ svAmmoSync(); }catch(e){} }
/* tela */
function svMsOpen(){ if(CUR!=='surv'||G.state!=='playing') return; if(typeof SVI!=='undefined'&&SVI.open) svInvClose(true); try{ svCraftClose(true); }catch(e){} try{ svMapClose(); }catch(e){} if(SVMS.open) return;
  SVMS.open=true; SVMS.t0=performance.now(); const el=v9El('div',''); el.id='svmiss'; document.body.appendChild(el); SVMS.el=el; if(document.pointerLockElement) document.exitPointerLock();
  el.addEventListener('mousedown',e=>{ if(e.target===el) svMsClose(); }); el.addEventListener('contextmenu',e=>e.preventDefault()); IN.fire=false; IN.ads=false;
  if(!SVMS.sel||!svMsBy(SVMS.sel)) SVMS.sel=(svMsReady()[0]||svMsActive()[0]||SVMSL[0]).id; svMsDraw(); try{ svIS('info'); }catch(e){} }
function svMsClose(quiet){ if(!SVMS.open) return; SVMS.open=false; if(SVMS.el) SVMS.el.remove(); SVMS.el=null; if(!quiet){ try{ svIS('fechar'); }catch(e){} if(G.state==='playing'&&!isTouch) try{ requestLock(); }catch(e){} } }
function svMsDraw(){ const el=SVMS.el; if(!el) return; const act=svMsActive(); let L='<div class="sv4h">MISSÕES</div>';
  for(const g in SVMG){ const G0=SVMG[g], ms=SVMSL.filter(m=>m.g===g), dn=ms.filter(m=>SVMS.st.done[m.id]).length;
    L+=`<div class="sv4g"><div class="sv4av" style="background:${G0.c}">${G0.ab}</div><div class="sv4gn"><b>${G0.n}</b><small>${G0.r} · ${dn}/${ms.length}</small></div></div>`;
    for(const m of ms){ const done=!!SVMS.st.done[m.id], a=act.includes(m), ok=a&&svMsOk(m);
      L+=`<div class="sv4m${m.id===SVMS.sel?' sv-sel':''}${done?' dn':a?'':' lk'}" data-m="${m.id}">${done?'✓ ':a?'':'🔒 '}${m.n}<span class="sv4st" style="color:${ok?'#9ac86a':a?'#e0b450':'#5a5248'}">${done?'CONCLUÍDA':ok?'PRONTA':a?(SVMS.st.pin===m.id?'◆ ATIVA':'ATIVA'):'BLOQUEADA'}</span></div>`; } }
  const m=svMsBy(SVMS.sel)||act[0]||SVMSL[0], done=!!SVMS.st.done[m.id], a=act.includes(m), G0=SVMG[m.g];
  const obj=m.o.map((o,i)=>{ const p=done?svMsGoal(o):svMsProg(m,i), g=svMsGoal(o), ok=p>=g; return `<div class="sv4o${ok?' ok':''}"><div class="sv4ot"><span>${svMsOName(o)}</span><span>${o.t==='vis'?(ok?'feito':'—'):p+' / '+g}</span></div><div class="sv4pb"><i style="width:${Math.round(p/g*100)}%"></i></div></div>`; }).join('');
  const rew=m.r.map(([id,q])=>{ const it=id.startsWith('w:')?{id:'w',w:id.slice(2),mag:0}:{id,q}; return `<div class="sv4ri" title="${svItN(it)}">${svIcon(it)}<span>×${q}</span></div>`; }).join('');
  const canEnt=a&&!done&&m.o.some((o,i)=>o.t==='ent'&&svMsProg(m,i)<o.q&&(Array.isArray(o.id)?o.id:[o.id]).some(id=>svHave(id)>0));
  const html=`<div class="sv4w"><div class="sv4l">${L}</div><div class="sv4d"><div class="sv4k" style="color:${G0.c}">${G0.n.toUpperCase()} · ${G0.r.toUpperCase()}</div><h4>${m.n}</h4>
    <div class="sv4q">“${a||done?m.q:'Ainda não. Termine o que '+G0.n+' pediu antes.'}”</div><div class="sv4k">OBJETIVOS</div>${obj}<div class="sv4k">RECOMPENSA</div><div class="sv4rw">${rew}</div>
    <div class="sv4bt">${a&&!done?`<button type="button" class="svb" data-a="claim" ${svMsOk(m)?'':'disabled'}>RECEBER RECOMPENSA</button>${m.o.some(o=>o.t==='ent')?`<button type="button" class="svb" data-a="ent" ${canEnt?'':'disabled'}>ENTREGAR ITENS</button>`:''}<button type="button" class="sv4tk${SVMS.st.pin===m.id?' sv-on':''}" data-a="pin">◆ ${SVMS.st.pin===m.id?'FIXADA NA TELA':'FIXAR NA TELA'}</button>`:done?'<span style="color:#9ac86a">Concluída.</span>':''}</div></div></div>`;
  if(el._h===html) return; el._h=html; const l0=el.querySelector('.sv4l'), lt=l0?l0.scrollTop:0; el.innerHTML=html; const l1=el.querySelector('.sv4l'); if(l1) l1.scrollTop=lt;
  const W=el.querySelector('.sv4w'); W.addEventListener('mousedown',e=>{ e.stopPropagation(); const r=e.target.closest('.sv4m'), b=e.target.closest('[data-a]');
    if(r&&!r.classList.contains('lk')){ SVMS.sel=r.dataset.m; try{ svIS('menu'); }catch(_){} svMsDraw(); return; } if(r){ SVMS.sel=r.dataset.m; svMsDraw(); return; }
    if(!b||b.disabled) return; if(b.dataset.a==='claim') svMsClaim(m); else if(b.dataset.a==='ent') svMsDeliver(m); else if(b.dataset.a==='pin'){ SVMS.st.pin=SVMS.st.pin===m.id?null:m.id; try{ svIS('menu'); }catch(_){} } svMsDraw(); }); }
addEventListener('keydown',e=>{ if(CUR!=='surv') return; const typing=(typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open); if(typing) return;
  if(SVMS.open){ if(e.code==='Escape'||e.code==='KeyJ'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat&&performance.now()-SVMS.t0>200) svMsClose(); return; }
    if(e.code==='Tab'||e.code==='KeyI'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat){ svMsClose(true); svInvOpen(null); } return; } if(e.code==='KeyK'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat){ svMsClose(true); svCraftOpen(); } return; } return; }
  if(e.code==='KeyJ'&&!e.repeat&&G.state==='playing'&&!P.down&&!(typeof RISK!=='undefined'&&RISK.open)){ e.preventDefault(); e.stopImmediatePropagation(); svMsOpen(); } },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyK'); KB_ACT.splice(i+1,0,['KeyJ','Missões (Sobrevivência)']); kbRender(); }catch(e){}
{ const np=v9NoPause; v9NoPause=function(){ return SVMS.open||np.apply(this,arguments); }; }
{ const go=gameOver; gameOver=function(){ if(CUR==='surv') svMsClose(true); return go.apply(this,arguments); }; }
{ const sm=setMap; setMap=function(k){ if(k!=='surv') svMsClose(true); return sm.apply(this,arguments); }; }
{ const b0=svBegin; svBegin=function(){ SVMS.st=svMsFresh(); SVAR.trk=[]; SVAR.qn=0; svMsClose(true); return b0.apply(this,arguments); }; }
/* o fechar do inventário e da fabricação devolve o mouse ao jogo; trocando de aba não */
v9On('frame',()=>{ if(SVMS.open&&SVMS.el&&(SVAR.mT=(SVAR.mT||0)+1)%30===0) svMsDraw(); });

/* ---------------- painel rastreado na tela ---------------- */
v9On('always',dt=>{ SVAR.hudT-=Math.min(0.1,dt||0.016); if(SVAR.hudT>0) return; SVAR.hudT=0.3; let el=document.getElementById('sv-trk');
  const menu=(typeof SVI!=='undefined'&&SVI.open)||SVCR.open||SVMS.open||(typeof SVMP!=='undefined'&&SVMP.open); const on=CUR==='surv'&&G.state==='playing'&&!menu;
  let h=''; if(on){ const m=SVMS.st.pin&&svMsBy(SVMS.st.pin); if(m&&!SVMS.st.done[m.id]){ h+=`<div class="sv-tkb"><div class="sv-tkh">MISSÃO · ${SVMG[m.g].n.toUpperCase()}</div><div class="sv-tkn">${m.n}</div>`+m.o.map((o,i)=>{ const p=svMsProg(m,i), g=svMsGoal(o); return `<div class="sv-tkr${p>=g?' ok':''}"><span>${svMsOName(o)}</span><span>${o.t==='vis'?'':p+'/'+g}</span></div>`; }).join('')+(svMsOk(m)?'<div class="sv-tkr ok"><span>Pronta: abra Missões (J)</span></div>':'')+'</div>'; }
    for(const id of SVAR.trk){ const r=SVRC.find(q=>q.id===id); if(!r) continue; h+=`<div class="sv-tkb"><div class="sv-tkh">RASTREADO · FABRICAR</div><div class="sv-tkn">${svRcName(r)}</div>`+r.need.map(([n,q])=>{ const hv=svHave(n); return `<div class="sv-tkr${hv>=q?' ok':''}"><span>${svArNeedN(n)}</span><span>${Math.min(hv,q)}/${q}</span></div>`; }).join('')+'</div>'; } }
  if(!h){ if(el) el.remove(); return; } if(!el){ el=v9El('div',''); el.id='sv-trk'; document.body.appendChild(el); } if(el.dataset.h!==h){ el.dataset.h=h; el.innerHTML=h; } });

/* ---------------- salvar ---------------- */
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ if(d){ d.miss=SVMS.st; d.trk=SVAR.trk.slice(0,3); } }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments); try{ if(d&&d.miss){ SVMS.st=Object.assign(svMsFresh(),d.miss); } if(d&&Array.isArray(d.trk)) SVAR.trk=d.trk.filter(id=>SVRC.some(q=>q.id===id)); }catch(e){} return r; }; }
CMDS.sv_missoes={cheat:1,d:'sv_missoes [completar] · lista as missões ativas; "completar" cumpre os objetivos das ativas',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  for(const m of svMsActive()){ if(a==='completar') m.o.forEach((o,i)=>{ SVMS.st.p[m.id+':'+i]=o.t==='vis'?1:o.q; }); cprint(m.id+' · '+m.n+(svMsOk(m)?' (pronta)':'')); } }};
v9On('always',()=>{ const h=document.getElementById('svhint'); if(h&&CUR==='surv'&&h._sv===5){ h._sv=6; h.textContent='M · mapa   Tab · mochila   K · fabricar   J · missões   B · construir   Q · roda   O · câmera'; } });
