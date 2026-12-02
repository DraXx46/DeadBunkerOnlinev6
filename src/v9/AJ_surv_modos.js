/* ================= v9 · AJ · MODOS DE JOGO E MUNDOS DA SOBREVIVÊNCIA =================
   - Sobrevivência sem nada do modo de rodadas: o updateRounds/endRound (que, sem zumbi vivo, fechava a "rodada" a cada
     10 s, abria cartas e passava de rodada) e os eventos aleatórios (neblina, portal, roleta, eclipse…) não rodam nela.
   - "Jogar" abre a escolha do modo: SOBREVIVÊNCIA (cidade aberta) ou CERCO (o modo de rodadas, com a escolha de mapa
     e de personagem de sempre).
   - Sobrevivência: 3 mundos solo e 3 online por jogador (localStorage 'sv_save_s1..3' e 'sv_save_o1..3'; o antigo
     'sv_save1' vira o mundo solo 1). Sem escolha de personagem. Ao criar: dificuldade e, no online, sala aberta ou
     privada. Dificuldade (SVDF) muda quantos zumbis existem, quanto loot aparece e quanto rendem pontos e drax.
   - Mundo online: o anfitrião salva o mundo dele no espaço online; ao continuar, as mudanças do mundo (paredes, árvores,
     peças, tetos, portas abertas) entram no registro do cooperativo (SVCO.log) e chegam aos convidados. A mochila de cada
     convidado continua sendo só dele (não é salva). */
const SVDF={
  facil:{n:'Fácil',d:'Poucos zumbis, loot farto',z:0.6,mx:0.75,loot:1.3,pts:0.8},
  normal:{n:'Normal',d:'O equilíbrio pensado para a cidade',z:1,mx:1,loot:1,pts:1},
  dificil:{n:'Difícil',d:'Mais zumbis, loot escasso · pontos e drax ×1,6',z:1.5,mx:1.3,loot:0.7,pts:1.6},
  pesadelo:{n:'Pesadelo',d:'A cidade tomada, quase nada para achar · pontos e drax ×2,4',z:2.1,mx:1.6,loot:0.5,pts:2.4}};
const SVDFK=['facil','normal','dificil','pesadelo'];
const SVMW={slot:1,online:false,diff:'normal',pub:false,tab:'solo',sel:null,cfg:{diff:'normal',pub:false},delAsk:null};
function svDf(){ return SVDF[SVMW.diff]||SVDF.normal; }
function svMwKey(online,slot){ return 'sv_save_'+(online?'o':'s')+(slot|0); }
function svMwSet(slot,online,diff,pub){ SVMW.slot=slot; SVMW.online=!!online; SVMW.diff=SVDF[diff]?diff:'normal'; SVMW.pub=!!pub; SVSV.key=svMwKey(online,slot); }
function svMwGet(online,slot){ try{ const s=localStorage.getItem(svMwKey(online,slot)); if(!s) return null; const d=JSON.parse(s); return d&&d.v===SVSV.ver?d:null; }catch(e){ return null; } }
/* a campanha antiga (um espaço só) vira o mundo solo 1 */
try{ const old=localStorage.getItem('sv_save1'); if(old&&!localStorage.getItem('sv_save_s1')) localStorage.setItem('sv_save_s1',old); if(old) localStorage.removeItem('sv_save1'); }catch(e){}
svMwSet(1,false,'normal',false);

/* ---------------- sem rodadas e sem eventos aleatórios na Sobrevivência ---------------- */
{ const f0=updateRounds; updateRounds=function(){ if(CUR==='surv') return; return f0.apply(this,arguments); }; }
{ const f0=endRound; endRound=function(){ if(CUR==='surv'){ G.roundGap=0; return; } return f0.apply(this,arguments); }; }
{ const f0=eventsHost; eventsHost=function(){ if(CUR==='surv') return; return f0.apply(this,arguments); }; }
{ const f0=evStart; evStart=function(){ if(CUR==='surv') return; return f0.apply(this,arguments); }; }
v9On('always',()=>{ if(CUR!=='surv') return; if(EVT.k){ try{ evEnd(false); }catch(e){ EVT.k=null; } } EVT.next=60; G.roundGap=0; G.inGap=false; });
{ const f0=pauseGame; pauseGame=function(){ const r=f0.apply(this,arguments); if(CUR==='surv'&&G.state==='paused') try{ $('#pausefile').textContent=`Sobrevivência · dia ${SVDN.day||1} · ${svDf().n} · em pausa`; }catch(e){} return r; }; }

/* ---------------- dificuldade ---------------- */
{ const f0=svPopInit; svPopInit=function(){ const N0=SVP.N; SVP.N=Math.round(150*svDf().z); try{ return f0.apply(this,arguments); } finally{ if(SVP.N!==N0&&N0==null) SVP.N=150; } }; }
v9On('frame',()=>{ if(CUR!=='surv') return; let night=false; try{ night=svIsNight(); }catch(e){} SVP.MAX=Math.round((night?22:16)*svDf().mx); });
{ const f0=svRoll; svRoll=function(type,R){ const out=f0.apply(this,arguments); if(CUR!=='surv') return out; const f=svDf().loot, rn=R||Math.random; if(Math.abs(f-1)<0.01) return out;
    if(f<1){ const keep=[]; for(const it of out){ if(rn()>f) continue; if(it.q>1) it.q=Math.max(1,Math.round(it.q*(0.45+f*0.55))); keep.push(it); } return keep; }
    if(rn()<f-1){ const ex=f0.apply(this,arguments); if(ex.length){ const it=ex[Math.floor(rn()*ex.length)]; try{ svStackIn(out,it); }catch(e){ out.push(it); } } } return out; }; }
{ const f0=addPoints; addPoints=function(n,raw){ if(CUR==='surv'&&typeof n==='number') n=Math.round(n*svDf().pts); return f0.call(this,n,raw); }; }
{ const f0=addDrax; addDrax=function(n){ if(CUR==='surv'&&typeof n==='number') n=n*svDf().pts; return f0.call(this,n); }; }

/* ---------------- salvar: dificuldade, sala e espaço entram na gravação ---------------- */
{ const f0=svSaveData; svSaveData=function(){ const d=f0.apply(this,arguments); if(d){ d.diff=SVMW.diff; d.pub=SVMW.pub?1:0; d.on=SVMW.online?1:0; d.slot=SVMW.slot; d.pts=G.points|0; } return d; }; }
/* mundo novo: grava logo no começo (o espaço já aparece ocupado no menu); mundo online carregado: avisa os convidados */
{ const f0=svBegin; svBegin=function(){ const ld=SVSV.pend; const r=f0.apply(this,arguments);
    if(!ld) setTimeout(()=>{ try{ if(CUR==='surv'&&G.state==='playing') svSave(false); }catch(e){} },4000);
    else if(NET.mode==='host') try{ svMwLogWorld(); }catch(e){ console.warn('[Bunker] mundo online',e); }
    return r; }; }
function svMwLogWorld(){ if(typeof SVCO==='undefined'||typeof svCoLog!=='function') return;
  try{ for(const q of SVWD.gone.values()) if(q&&q.k!=null) svCoLog('svwd',[q.k]); }catch(e){}
  try{ for(const k of SVTR.gone.keys()) svCoLog('svtf',[k,0,1]); }catch(e){}
  try{ for(const p of SVBM.pieces){ if(p.city){ if(p.open) svCoLog('svdo',[p.gx,p.gz,1,p.locked?1:0]); continue; } if(p.t==='roof') continue; svCoLog('svpp',[p.t,p.gx,p.gz,p.ax]); if(p.tier) svCoLog('svpt',[p.gx,p.gz,p.tier]); } }catch(e){}
  try{ for(const r of SVRF.list) svCoLog('svrf',[r.gx,r.gz,r.tier|0]); }catch(e){} }
/* a dificuldade vai para os convidados junto com o estado da Sobrevivência (o loot de cada um é sorteado na máquina dele) */
{ const g0=V9HS.get.sv; V9HS.get.sv=function(){ const r=g0.apply(this,arguments); if(Array.isArray(r)) r[3]=Math.max(0,SVDFK.indexOf(SVMW.diff)); return r; };
  const s0=V9HS.set.sv; V9HS.set.sv=function(o){ if(Array.isArray(o)&&o[3]!=null&&SVDFK[o[3]]) SVMW.diff=SVDFK[o[3]]; return s0.apply(this,arguments); }; }

/* ---------------- tela: escolher o modo e o mundo ---------------- */
v9Css(`#sv-md{position:fixed;inset:0;z-index:55;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 30%,rgba(34,26,16,.95),rgba(4,4,5,.985));color:#e9e2d2;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#sv-md[hidden]{display:none}
#sv-md .sv-mdw{width:min(980px,94vw);max-height:92vh;overflow:auto;padding:22px 16px}
#sv-md .sv-mdh{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:18px}
#sv-md .sv-mdh p{margin:0;font-size:11px;letter-spacing:.4em;text-transform:uppercase;color:rgba(233,226,210,.55)}
#sv-md .sv-mdh h2{margin:4px 0 0;font:700 clamp(28px,4vw,46px)/1 var(--f-display,Impact,sans-serif);letter-spacing:.02em}
#sv-md button{font:inherit;color:inherit;cursor:pointer}
#sv-md .sv-mdx{all:unset;cursor:pointer;padding:9px 16px;border:1px solid rgba(255,255,255,.2);font-size:13px}
#sv-md .sv-mdx:hover{border-color:rgba(255,255,255,.5)}
#sv-md .sv-mdm{display:grid;grid-template-columns:1fr 1fr;gap:16px}
#sv-md .sv-mdc{all:unset;cursor:pointer;box-sizing:border-box;position:relative;min-height:290px;padding:22px;display:flex;flex-direction:column;justify-content:flex-end;border:1px solid rgba(255,255,255,.14);background:linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,.15) 70%),var(--bg) center/cover;transition:transform .15s,border-color .15s}
#sv-md .sv-mdc:hover{transform:translateY(-3px);border-color:#c9a24a}
#sv-md .sv-mdc b{font:700 30px/1 var(--f-display,Impact,sans-serif);letter-spacing:.06em}
#sv-md .sv-mdc i{font-style:normal;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:#c9a24a;margin-bottom:8px}
#sv-md .sv-mdc span{margin-top:8px;font-size:13px;line-height:1.45;color:rgba(233,226,210,.8)}
#sv-md .sv-mdt{display:flex;gap:6px;margin-bottom:14px}
#sv-md .sv-mdt button{all:unset;cursor:pointer;padding:8px 18px;border:1px solid rgba(255,255,255,.14);font-size:13px;letter-spacing:.12em;text-transform:uppercase}
#sv-md .sv-mdt button.on{background:#c9a24a;color:#14110e;border-color:#c9a24a}
#sv-md .sv-mds{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
#sv-md .sv-slot{box-sizing:border-box;padding:16px;min-height:210px;display:flex;flex-direction:column;gap:8px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.35)}
#sv-md .sv-slot.on{border-color:#c9a24a;background:rgba(60,46,22,.45)}
#sv-md .sv-slot h4{margin:0;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:rgba(233,226,210,.6);font-weight:600}
#sv-md .sv-slot .sv-big{font-size:20px;font-weight:600}
#sv-md .sv-slot small{font-size:12px;color:rgba(233,226,210,.62);line-height:1.45}
#sv-md .sv-slot .sv-act{margin-top:auto;display:flex;gap:6px;flex-wrap:wrap}
#sv-md .sv-btn{all:unset;cursor:pointer;padding:9px 14px;font-size:13px;border:1px solid rgba(255,255,255,.2);text-align:center}
#sv-md .sv-btn.pri{background:#b8231b;border-color:#e0453a;color:#fff;font-weight:600;flex:1}
#sv-md .sv-btn:hover{filter:brightness(1.15);border-color:rgba(255,255,255,.5)}
#sv-md .sv-btn.del{color:#e08a7a}
#sv-md .sv-cfg{margin-top:14px;padding:16px;border:1px solid #8a6a2a;background:rgba(40,30,14,.5)}
#sv-md .sv-cfg h5{margin:0 0 8px;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:#c9a24a;font-weight:600}
#sv-md .sv-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}
#sv-md .sv-seg.two{grid-template-columns:repeat(2,1fr)}
#sv-md .sv-seg button{all:unset;cursor:pointer;box-sizing:border-box;padding:9px 10px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);font-size:14px}
#sv-md .sv-seg button small{display:block;font-size:11px;color:rgba(233,226,210,.55);margin-top:3px;line-height:1.3}
#sv-md .sv-seg button.on{border-color:#c9a24a;background:rgba(120,90,30,.45)}
#sv-md .sv-note{font-size:12px;color:rgba(233,226,210,.55);margin:6px 0 0}
@media (max-width:720px){#sv-md .sv-mdm,#sv-md .sv-mds{grid-template-columns:1fr}#sv-md .sv-seg{grid-template-columns:repeat(2,1fr)}#sv-md .sv-mdc{min-height:180px}}`);
function svMdEl(){ let el=document.getElementById('sv-md'); if(!el){ el=v9El('div',''); el.id='sv-md'; el.hidden=true; document.body.appendChild(el); el.addEventListener('click',svMdClick); } return el; }
function svMdBg(k){ if(k==='surv') return 'url(img/load/cine_cidade.jpg)'; try{ const i=typeof MPI!=='undefined'&&MPI[k]; if(i&&i.img) return `url(${i.img})`; }catch(e){} return 'linear-gradient(160deg,#3a2a18,#0c0a08)'; }
function svMdOpen(view){ const el=svMdEl(); SVMW.view=view||'modes'; SVMW.sel=null; SVMW.delAsk=null; if(inParty()) SVMW.tab='online'; svMdDraw(); el.hidden=false; svMdFxStart(); }
function svMdClose(){ const el=document.getElementById('sv-md'); if(el) el.hidden=true; }
function svMdAgo(t){ try{ return svSaveAgo(t); }catch(e){ return ''; } }
function svMdSlot(online,i){ const d=svMwGet(online,i), sel=SVMW.sel&&SVMW.sel.i===i, del=SVMW.delAsk===i;
  if(!d) return `<div class="sv-slot${sel?' on':''}"><h4>Mundo ${i}</h4><div class="sv-big">Vazio</div><small>${online?'Uma cidade para jogar com amigos. Você abre a sala e eles entram.':'Uma cidade só sua. Morreu, o mundo acaba.'}</small><div class="sv-act"><button class="sv-btn pri" data-a="new" data-i="${i}" type="button">Criar mundo</button></div></div>`;
  const hh=Math.floor(d.h||0), mm=Math.floor(((d.h||0)-hh)*60), df=SVDF[d.diff]||SVDF.normal, nIt=(d.bag&&d.bag.items||[]).length;
  return `<div class="sv-slot"><h4>Mundo ${i}${online?(d.pub?' · sala aberta':' · sala privada'):''}</h4><div class="sv-big">Dia ${d.day||1} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}</div>
    <small>${df.n} · ${d.killed|0} zumbis abatidos · ${nIt} itens na mochila<br>Cidade nº ${(d.seed||0)%100000} · salvo ${svMdAgo(d.t)}</small>
    <div class="sv-act"><button class="sv-btn pri" data-a="go" data-i="${i}" type="button">${online?'Abrir sala':'Continuar'}</button><button class="sv-btn del" data-a="del" data-i="${i}" type="button">${del?'Apagar mesmo?':'Apagar'}</button></div></div>`; }
function svMdDraw(){ const el=svMdEl(), on=SVMW.tab==='online';
  if(SVMW.view==='modes'){ svMdBox().innerHTML=`<div class="sv-mdw"><div class="sv-mdh"><div><p>Jogar</p><h2>Escolha o modo</h2></div><button class="sv-mdx" data-a="close" type="button">Voltar</button></div>
    <div class="sv-mdm"><button class="sv-mdc" data-a="surv" type="button" style="--bg:${svMdBg('surv')}"><i>Mundo aberto · morte permanente</i><b>SOBREVIVÊNCIA</b><span>Uma cidade inteira tomada. Fome, sede, mordidas que infectam, loot escondido nas casas, construção de base e carros. 3 mundos solo e 3 online.</span></button>
    <button class="sv-mdc" data-a="cerco" type="button" style="--bg:${svMdBg('bunker')}"><i>Rodadas · cartas · chefes</i><b>CERCO</b><span>O modo de rodadas: segure as janelas, compre armas na parede, escolha uma carta a cada rodada e enfrente os chefes. Cinco mapas e todos os personagens.</span></button></div></div>`; return; }
  const cfg=SVMW.sel?`<div class="sv-cfg"><h5>Novo mundo ${SVMW.sel.i}${on?' · online':''}</h5>
      <div class="sv-seg">${SVDFK.map((k,j)=>`<button type="button" data-a="diff" data-v="${k}" class="${SVMW.cfg.diff===k?'on':''}"><span class="sv-sk">${'<i></i>'.repeat(j+1)}</span>${SVDF[k].n}<small>${SVDF[k].d}</small></button>`).join('')}</div>
      ${on?`<div class="sv-seg two"><button type="button" data-a="pub" data-v="1" class="${SVMW.cfg.pub?'on':''}">Sala aberta<small>Aparece na lista de salas públicas</small></button><button type="button" data-a="pub" data-v="0" class="${SVMW.cfg.pub?'':'on'}">Sala privada<small>Só entra quem tiver o código</small></button></div>`:''}
      <div class="sv-act" style="display:flex;gap:8px"><button class="sv-btn pri" data-a="start" type="button">${on?'Criar e abrir a sala':'Começar'}</button><button class="sv-btn" data-a="cancel" type="button">Cancelar</button></div>
      <p class="sv-note">Você joga com o Sargento Moreira. A dificuldade fica gravada no mundo.</p></div>`:'';
  svMdBox().innerHTML=`<div class="sv-mdw"><div class="sv-mdh"><div><p>Sobrevivência</p><h2>Seus mundos</h2></div><button class="sv-mdx" data-a="back" type="button">Voltar</button></div>
    <div class="sv-mdt"><button type="button" data-a="tab" data-v="solo" class="${on?'':'on'}">Solo</button><button type="button" data-a="tab" data-v="online" class="${on?'on':''}">Online</button></div>
    <div class="sv-mds">${[1,2,3].map(i=>svMdSlot(on,i)).join('')}</div>${cfg}</div>`; }
function svMdClick(e){ const b=e.target.closest('button[data-a]'); if(!b) return; const a=b.dataset.a, i=+b.dataset.i||0, on=SVMW.tab==='online'; try{ Snd.ui(a==='close'||a==='back'||a==='cancel'?'back':'click'); }catch(_){}
  if(a==='close'){ svMdClose(); return; }
  if(a==='back'){ if(SVMW.view==='worlds'){ SVMW.view='modes'; svMdDraw(); } else svMdClose(); return; }
  if(a==='cerco'){ svMdClose(); openMapPick(inParty()?'host':'solo'); return; }
  if(a==='surv'){ SVMW.view='worlds'; SVMW.sel=null; svMdDraw(); return; }
  if(a==='tab'){ if(b.dataset.v==='solo'&&inParty()){ toast('Você está num grupo: os mundos online são os que dá para jogar juntos.',{bad:true}); return; } SVMW.tab=b.dataset.v; SVMW.sel=null; SVMW.delAsk=null; svMdDraw(); return; }
  if(a==='new'){ SVMW.sel={i}; SVMW.cfg={diff:'normal',pub:false}; SVMW.delAsk=null; svMdDraw(); return; }
  if(a==='cancel'){ SVMW.sel=null; svMdDraw(); return; }
  if(a==='diff'){ SVMW.cfg.diff=b.dataset.v; svMdDraw(); return; }
  if(a==='pub'){ SVMW.cfg.pub=b.dataset.v==='1'; svMdDraw(); return; }
  if(a==='del'){ if(SVMW.delAsk!==i){ SVMW.delAsk=i; svMdDraw(); return; } try{ localStorage.removeItem(svMwKey(on,i)); }catch(_){} SVMW.delAsk=null; svMdDraw(); return; }
  if(a==='start'){ const s=SVMW.sel; if(!s) return; svMwStart(on,s.i,null,SVMW.cfg.diff,SVMW.cfg.pub); return; }
  if(a==='go'){ const d=svMwGet(on,i); if(!d) return; svMwStart(on,i,d,d.diff,!!d.pub); return; } }
function svMwStart(online,slot,d,diff,pub){
  if(online&&!NET.connected){ toast('Servidor online indisponível agora. Tente de novo em instantes ou jogue um mundo solo.',{bad:true}); return; }
  if(online&&inParty()&&!isLeader()){ toast('Só o líder do grupo abre a sala.',{bad:true}); return; }
  svMwSet(slot,online,diff,pub); svMdClose();
  if(!online){ if(NET.mode) try{ leaveNet(); }catch(_){}
    if(d){ svLoadGame(); return; } try{ svSaveDel(); }catch(_){} SVSV.pend=null; SV.nextRun=null; svEnter(true); return; }
  /* online: a sala abre no lobby (o servidor não conhece o mapa 'surv'; o AB troca na hora de começar) */
  SVSV.pend=d||null; if(!d) try{ localStorage.removeItem(svMwKey(true,slot)); }catch(_){}
  svMwHost(pub); }
async function svMwHost(pub){ const sel=$('#room-map'), on=$('#mp-online'), pc=document.getElementById('v9pub'); const on0=on?on.checked:false, pc0=pc?pc.checked:false;
  try{ if(sel) sel.value='surv'; $('#room-cap').value='4'; try{ $('#room-difficulty').value='normal'; }catch(_){} if(SOC.acc) $('#player-name').value=SOC.acc.name;
    if(on) on.checked=true; if(pc) pc.checked=!!pub; SV.gen=false;
    await hostGame(); if(NET.mode==='host'&&inParty()) netSendRaw({type:'partyGo'}); }
  catch(e){ console.warn('[Bunker] sala da sobrevivência',e); toast('Não deu para abrir a sala agora.',{bad:true}); }
  finally{ if(on) on.checked=on0; if(pc) pc.checked=pc0; } }
/* o "Jogar" do menu abre a escolha do modo; o mapa da Sobrevivência sai da lista do Cerco */
{ const pb=document.getElementById('play'); if(pb) pb.addEventListener('click',e=>{ if(inParty()&&!isLeader()) return; e.stopImmediatePropagation(); e.preventDefault(); svMdOpen('modes'); },true); }
v9Css(`#mappick .mapc.svcard{display:none!important}`);
addEventListener('keydown',e=>{ const el=document.getElementById('sv-md'); if(!el||el.hidden||e.code!=='Escape') return; e.preventDefault(); e.stopImmediatePropagation(); if(SVMW.view==='worlds'&&!SVMW.sel){ SVMW.view='modes'; svMdDraw(); } else if(SVMW.sel){ SVMW.sel=null; svMdDraw(); } else svMdClose(); },true);
v9On('always',()=>{ const el=document.getElementById('sv-md'); if(el&&!el.hidden&&G.state==='playing') el.hidden=true;
  const sub=document.getElementById('playsub'); if(sub&&/^Solo( ou sala online)? · escolha o mapa/.test(sub.textContent)) sub.textContent='Sobrevivência ou Cerco · solo ou online'; });
CMDS.sv_mundos={d:'sv_mundos · abre a tela dos mundos da Sobrevivência (e mostra o espaço atual)',f:()=>{ cprint(`espaço: ${SVSV.key} · ${svDf().n}`); svMdOpen('worlds'); }};

/* ---------------- tela dos modos e mundos: viva, reagindo ao mouse ----------------
   fundo em tela cheia com a foto do modo sob o mouse (troca suave, parallax ao contrário do mouse), brasas e poeira subindo
   num canvas, luz que segue o mouse, cartões que inclinam em 3D com brilho na direção do cursor e entram em cascata,
   título que se revela letra a letra, som curto ao passar por cima */
v9Css(`#sv-md{overflow:hidden;perspective:1600px}
#sv-md .sv-mdbg{position:absolute;inset:-6%;pointer-events:none;z-index:0;transition:transform .2s ease-out}
#sv-md .sv-mdbg i{position:absolute;inset:0;background:var(--bg) center/cover;opacity:0;transition:opacity .8s ease;filter:saturate(.75) brightness(.55);animation:svMdKen 22s ease-in-out infinite alternate}
#sv-md .sv-mdbg i.on{opacity:1}@keyframes svMdKen{from{transform:scale(1.02)}to{transform:scale(1.12) translate(-1.5%,-1%)}}
#sv-md::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at 50% 40%,rgba(10,8,6,.15),rgba(4,4,5,.86) 72%),linear-gradient(180deg,rgba(4,4,5,.7),transparent 30%,transparent 60%,rgba(4,4,5,.92))}
#sv-md::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(600px circle at var(--mx,50%) var(--my,40%),rgba(255,214,150,.09),transparent 60%);mix-blend-mode:screen}
#sv-md .sv-mdfx{position:absolute;inset:0;z-index:2;pointer-events:none}
#sv-md .sv-mdbox{position:relative;z-index:3;width:100%;display:flex;justify-content:center;transform-style:preserve-3d;transition:transform .25s ease-out}
#sv-md .sv-mdw{transform-style:preserve-3d}
#sv-md .sv-mdh h2 span{display:inline-block;opacity:0;transform:translateY(14px);animation:svMdCh .5s cubic-bezier(.2,1.2,.4,1) forwards}
@keyframes svMdCh{to{opacity:1;transform:none}}
#sv-md .sv-mdh p{animation:svMdUp .5s ease-out backwards}@keyframes svMdUp{from{opacity:0;transform:translateY(8px);letter-spacing:.8em}}
#sv-md .sv-mdc,#sv-md .sv-slot{transform-style:preserve-3d;will-change:transform;transition:transform .18s ease-out,border-color .2s,box-shadow .25s;animation:svMdIn .55s cubic-bezier(.2,1,.3,1) backwards}
#sv-md .sv-mdc:nth-child(2),#sv-md .sv-slot:nth-child(2){animation-delay:.08s}#sv-md .sv-slot:nth-child(3){animation-delay:.16s}
@keyframes svMdIn{from{opacity:0;transform:translateY(30px) rotateX(8deg)}}
#sv-md .sv-mdc{min-height:340px;overflow:hidden;background:none;box-shadow:0 18px 40px rgba(0,0,0,.55)}
#sv-md .sv-mdc::before{content:"";position:absolute;inset:-8%;z-index:-1;background:linear-gradient(0deg,rgba(0,0,0,.9),rgba(0,0,0,.1) 70%),var(--bg) center/cover;transform:translate(var(--px,0),var(--py,0)) scale(1.04);transition:transform .2s ease-out,filter .3s;filter:saturate(.8) brightness(.85)}
#sv-md .sv-mdc:hover::before{filter:saturate(1.05) brightness(1);transform:translate(var(--px,0),var(--py,0)) scale(1.1)}
#sv-md .sv-mdc::after,#sv-md .sv-slot::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(420px circle at var(--gx,50%) var(--gy,0%),rgba(255,236,200,.16),transparent 55%);opacity:0;transition:opacity .25s}
#sv-md .sv-mdc:hover::after,#sv-md .sv-slot:hover::after{opacity:1}
#sv-md .sv-mdc:hover{border-color:#e0b85a;box-shadow:0 26px 60px rgba(0,0,0,.6),0 0 0 1px rgba(224,184,90,.35),0 0 40px rgba(224,184,90,.18)}
#sv-md .sv-mdc b,#sv-md .sv-mdc span,#sv-md .sv-mdc i{transform:translateZ(40px)}#sv-md .sv-mdc b{font-size:40px;text-shadow:0 4px 18px rgba(0,0,0,.8);transition:letter-spacing .3s}#sv-md .sv-mdc:hover b{letter-spacing:.12em}
#sv-md .sv-mdc .sv-go{position:absolute;right:20px;top:18px;transform:translateZ(50px);font-size:11px;letter-spacing:.3em;color:#e0b85a;opacity:0;transition:opacity .25s,transform .25s}#sv-md .sv-mdc:hover .sv-go{opacity:1;transform:translateZ(50px) translateX(-4px)}
#sv-md .sv-slot{position:relative;overflow:hidden;background:linear-gradient(180deg,rgba(20,18,15,.78),rgba(8,8,8,.78));backdrop-filter:blur(3px)}
#sv-md .sv-slot:hover{border-color:rgba(224,184,90,.6);box-shadow:0 16px 36px rgba(0,0,0,.5)}
#sv-md .sv-slot .sv-big{font-size:24px;transform:translateZ(30px)}
#sv-md .sv-mdt{position:relative}#sv-md .sv-mdt button{transition:background .2s,color .2s,border-color .2s}
#sv-md .sv-cfg{animation:svMdIn .4s cubic-bezier(.2,1,.3,1);backdrop-filter:blur(3px)}
#sv-md .sv-seg button{transition:transform .15s,border-color .15s,background .15s}#sv-md .sv-seg button:hover{transform:translateY(-2px);border-color:rgba(224,184,90,.5)}
#sv-md .sv-sk{display:flex;gap:2px;margin-bottom:5px}#sv-md .sv-sk i{width:9px;height:9px;border-radius:50% 50% 35% 35%;background:#8a7a5a;box-shadow:inset 0 -2px 0 rgba(0,0,0,.4)}#sv-md .sv-seg button.on .sv-sk i{background:#e0b85a}
#sv-md .sv-seg button[data-v="pesadelo"].on{border-color:#e0453a;background:rgba(120,30,20,.45)}#sv-md .sv-seg button[data-v="pesadelo"].on .sv-sk i{background:#ff5a46}
#sv-md .sv-btn.pri{position:relative;overflow:hidden}#sv-md .sv-btn.pri::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.28) 50%,transparent 65%);background-size:250% 100%;animation:svMdSheen 2.6s ease-in-out infinite}
@keyframes svMdSheen{from{background-position:130% 0}60%,to{background-position:-60% 0}}
@media (prefers-reduced-motion:reduce){#sv-md *{animation:none!important;transition:none!important}}`);
const SVMDX={mx:0,my:0,tx:0,ty:0,raf:0,pts:[],cv:null,cx:null,bg:'',bgi:0,lastHov:null,t:0};
function svMdBox(){ const el=svMdEl(); let b=el.querySelector('.sv-mdbox');
  if(!b){ el.innerHTML='<div class="sv-mdbg"><i></i><i></i></div><canvas class="sv-mdfx"></canvas><div class="sv-mdbox"></div>'; b=el.querySelector('.sv-mdbox'); SVMDX.cv=el.querySelector('.sv-mdfx'); SVMDX.cx=SVMDX.cv.getContext('2d'); SVMDX.bg=''; svMdSetBg(svMdBg('surv')); }
  return b; }
function svMdSetBg(url){ if(!url||url===SVMDX.bg) return; SVMDX.bg=url; const el=svMdEl(), L=el.querySelectorAll('.sv-mdbg i'); if(L.length<2) return; const a=L[SVMDX.bgi%2], b=L[(SVMDX.bgi+1)%2]; b.style.setProperty('--bg',url); b.classList.add('on'); a.classList.remove('on'); SVMDX.bgi++; }
/* título letra a letra a cada tela nova */
{ const d0=svMdDraw; svMdDraw=function(){ const r=d0.apply(this,arguments); try{ const el=svMdEl(), h=el.querySelector('.sv-mdh h2'); const key=SVMW.view+'|'+(SVMW.sel?1:0);
      if(h&&SVMDX.tk!==SVMW.view){ SVMDX.tk=SVMW.view; h.innerHTML=[...h.textContent].map((c,i)=>`<span style="animation-delay:${(i*0.03).toFixed(2)}s">${c===' '?'&nbsp;':c}</span>`).join(''); }
      else if(h&&SVMDX.tk===SVMW.view&&key!==SVMDX.k2){ h.innerHTML=h.textContent; }
      SVMDX.k2=key; for(const c of el.querySelectorAll('.sv-mdc')) if(!c.querySelector('.sv-go')){ const g=document.createElement('em'); g.className='sv-go'; g.style.fontStyle='normal'; g.textContent='ENTRAR →'; c.appendChild(g); }
      if(SVMW.view!=='modes') svMdSetBg(svMdBg('surv')); }catch(e){} return r; }; }
function svMdFxStart(){ if(SVMDX.raf) return; SVMDX.t=performance.now(); SVMDX.raf=requestAnimationFrame(svMdFxLoop); }
function svMdFxLoop(t){ SVMDX.raf=0; const el=document.getElementById('sv-md'); if(!el||el.hidden){ SVMDX.pts.length=0; return; } SVMDX.raf=requestAnimationFrame(svMdFxLoop);
  const dt=Math.min(0.05,(t-SVMDX.t)/1000||0.016); SVMDX.t=t; const k=Math.min(1,dt*6); SVMDX.mx+=(SVMDX.tx-SVMDX.mx)*k; SVMDX.my+=(SVMDX.ty-SVMDX.my)*k;
  const bg=el.querySelector('.sv-mdbg'), box=el.querySelector('.sv-mdbox'); if(bg) bg.style.transform=`translate(${(-SVMDX.mx*30).toFixed(1)}px,${(-SVMDX.my*22).toFixed(1)}px)`;
  if(box) box.style.transform=`rotateY(${(SVMDX.mx*3).toFixed(2)}deg) rotateX(${(-SVMDX.my*2.4).toFixed(2)}deg)`;
  el.style.setProperty('--mx',((SVMDX.mx+0.5)*100).toFixed(1)+'%'); el.style.setProperty('--my',((SVMDX.my+0.5)*100).toFixed(1)+'%');
  const cv=SVMDX.cv, c=SVMDX.cx; if(!cv||!c) return; const W=el.clientWidth, H=el.clientHeight; if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
  const P2=SVMDX.pts; while(P2.length<70){ const ember=Math.random()<0.35; P2.push({x:Math.random()*W,y:H+Math.random()*H*0.5,v:ember?40+Math.random()*60:8+Math.random()*18,r:ember?1+Math.random()*1.8:0.6+Math.random()*1.4,e:ember,ph:Math.random()*6.28,a:0.2+Math.random()*0.6}); }
  c.clearRect(0,0,W,H);
  for(let i=P2.length-1;i>=0;i--){ const p=P2[i]; p.y-=p.v*dt; p.ph+=dt*(p.e?3:1); p.x+=Math.sin(p.ph)*(p.e?18:8)*dt-SVMDX.mx*(p.e?30:12)*dt; if(p.y<-20){ P2.splice(i,1); continue; }
    const fade=Math.min(1,(H-p.y)/(H*0.25))*Math.min(1,p.y/(H*0.4)); c.globalAlpha=p.a*Math.max(0,fade);
    if(p.e){ c.fillStyle='#ffb060'; c.shadowColor='#ff7a30'; c.shadowBlur=8; } else { c.fillStyle='#e8dcc0'; c.shadowBlur=0; }
    c.beginPath(); c.arc(p.x,p.y,p.r,0,7); c.fill(); }
  c.globalAlpha=1; c.shadowBlur=0; }
addEventListener('mousemove',e=>{ const el=document.getElementById('sv-md'); if(!el||el.hidden) return; SVMDX.tx=e.clientX/innerWidth-0.5; SVMDX.ty=e.clientY/innerHeight-0.5;
  const card=e.target.closest&&e.target.closest('#sv-md .sv-mdc,#sv-md .sv-slot'); for(const c of el.querySelectorAll('.sv-mdc,.sv-slot')) if(c!==card&&c._tilt){ c._tilt=0; c.style.transform=''; }
  if(card){ const r=card.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height, big=card.classList.contains('sv-mdc');
    card._tilt=1; card.style.transform=`translateY(-4px) rotateY(${((x-0.5)*(big?12:8)).toFixed(2)}deg) rotateX(${(-(y-0.5)*(big?10:7)).toFixed(2)}deg)`;
    card.style.setProperty('--gx',(x*100).toFixed(1)+'%'); card.style.setProperty('--gy',(y*100).toFixed(1)+'%'); card.style.setProperty('--px',(-(x-0.5)*18).toFixed(1)+'px'); card.style.setProperty('--py',(-(y-0.5)*14).toFixed(1)+'px');
    if(SVMDX.lastHov!==card){ SVMDX.lastHov=card; try{ Snd.ui('tick'); }catch(_){} if(big){ const a=card.dataset.a; svMdSetBg(svMdBg(a==='cerco'?'bunker':'surv')); } } }
  else SVMDX.lastHov=null; },true);
