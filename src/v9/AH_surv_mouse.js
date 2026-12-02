/* ================= v9 · AH · MOUSE NA SOBREVIVÊNCIA (Esc sem pausa, começo sem cursor solto) =================
   - Esc no inventário, fabricação, missões, informações e mapa de papel só fecha a tela: o jogo não pausa.
     O Esc segurado não pode chegar com o mouse já preso (o Chrome soltaria o mouse e o jogo pausaria), então o
     "prender o mouse" espera o Esc subir. Se o navegador recusar, aparece só um aviso discreto "Clique para mirar".
   - Começo da partida: pede o mouse logo no clique que começou (antes de montar a cidade, quando o navegador ainda
     aceita) e ignora a pausa automática nos primeiros segundos. Sem cursor solto e sem tela de pausa no início. */
const SVLK={was:false,escT:-1e9,held:false,pend:false,startT:-1e9,el:null,show:0};
function svLkEscEv(){ const ev=window.event; return !!(ev&&ev.type==='keydown'&&(ev.code==='Escape'||ev.key==='Escape')); }
/* fechar com Esc marca a hora e segura o pedido do mouse até o Esc subir */
/* (o jogo roda dentro de uma função com 'use strict': as funções não ficam em window, então cada uma é embrulhada pelo nome) */
{ const w=f0=>function(){ if(CUR==='surv'&&svLkEscEv()){ SVLK.escT=performance.now(); SVLK.held=true; } return f0.apply(this,arguments); };
  svInvClose=w(svInvClose); svCraftClose=w(svCraftClose); svMsClose=w(svMsClose); svInfoClose=w(svInfoClose); svCtxClose=w(svCtxClose);
  if(typeof svMpClose==='function') svMpClose=w(svMpClose); if(typeof svMapClose==='function') svMapClose=w(svMapClose); if(typeof svHoodClose==='function') svHoodClose=w(svHoodClose); }
addEventListener('keyup',e=>{ if(e.code!=='Escape'&&e.key!=='Escape') return; SVLK.held=false;
  if(SVLK.pend){ SVLK.pend=false; setTimeout(()=>{ if(CUR==='surv'&&G.state==='playing'&&!document.pointerLockElement&&!(typeof v9NoPause==='function'&&v9NoPause())) try{ requestLock(); }catch(_){} },60); } },true);
addEventListener('blur',()=>{ SVLK.held=false; SVLK.pend=false; });
{ const f0=requestLock; requestLock=function(){ if(CUR==='surv'&&SVLK.held&&performance.now()-SVLK.escT<3000){ SVLK.pend=true; return Promise.resolve(false); } return f0.apply(this,arguments); }; }
/* sem pausa logo depois de fechar uma tela com Esc, nem no começo da partida */
{ const f0=pauseGame; pauseGame=function(){ const ev=window.event;
  if(CUR==='surv'&&G.state==='playing'&&ev&&ev.type==='pointerlockchange'){ const now=performance.now();
    /* o mouse soltou sem nunca ter sido preso nesta partida (pedido recusado no começo): não é pausa, só o aviso */
    if(!SVLK.was||now-SVLK.escT<900||now-SVLK.startT<3500) return;
    if(typeof SVMP!=='undefined'&&SVMP.on){ try{ svMpClose(); }catch(_){} return; } }
  return f0.apply(this,arguments); }; }
document.addEventListener('pointerlockchange',()=>{ if(document.pointerLockElement&&CUR==='surv'&&G.state==='playing') SVLK.was=true; });
/* começo: pedir o mouse ainda no clique (a montagem da cidade demora e o navegador deixa de aceitar) */
{ const f0=startGame; startGame=function(){ if(CUR==='surv'&&!NET.mode){ SVLK.startT=performance.now(); SVLK.was=false; if(!isTouch&&!noLock&&!document.pointerLockElement) try{ requestLock(); }catch(_){} }
  const r=f0.apply(this,arguments); if(CUR==='surv') SVLK.startT=performance.now(); return r; }; }
/* aviso discreto quando o mouse está solto sem nenhuma tela aberta */
v9Css(`#sv-lk{position:fixed;left:50%;top:58%;transform:translate(-50%,-50%);z-index:40;pointer-events:none;padding:7px 16px;font:600 12px/1.2 var(--f-body,system-ui);letter-spacing:.16em;text-transform:uppercase;color:#e9e2d2;background:rgba(10,10,10,.55);border:1px solid rgba(255,255,255,.14);opacity:0;transition:opacity .25s}
#sv-lk.on{opacity:1}`);
function svLkOther(){ if(typeof CON!=='undefined'&&CON.open) return true; if(typeof CHAT!=='undefined'&&CHAT.open) return true;
  if(typeof SVMAP!=='undefined'&&SVMAP.open) return true; if(typeof SVQ!=='undefined'&&SVQ.open) return true; if(typeof SVCAR!=='undefined'&&SVCAR.hood) return true;
  if(G.cardsOpen) return true; for(const id of ['svctx','svinfo','svsave']) if(document.getElementById(id)) return true; return false; }
v9On('always',dt=>{ const want=CUR==='surv'&&G.state==='playing'&&!isTouch&&!noLock&&!document.pointerLockElement&&!(typeof PAD!=='undefined'&&PAD.active)&&!(typeof v9NoPause==='function'&&v9NoPause())&&!svLkOther();
  SVLK.show=want?SVLK.show+(dt||0):0;
  if(!SVLK.el){ if(!want) return; SVLK.el=v9El('div',''); SVLK.el.id='sv-lk'; SVLK.el.textContent='Clique para mirar'; document.body.appendChild(SVLK.el); }
  SVLK.el.classList.toggle('on',SVLK.show>0.35); });
