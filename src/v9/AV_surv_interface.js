/* ================= v9 · AV · TECLAS DA SOBREVIVÊNCIA, MODOS SEGURAR/ALTERNAR E CARREGAMENTO DA CIDADE =================
   Teclas (Configurações → Controles → "Sobrevivência e ações"):
   · trocar de ombro na 3ª pessoa ganha tecla própria (antes era a mesma do Ultimate); aceita botões laterais do mouse
   · agachar, mirar e correr: SEGURAR (padrão) ou ALTERNAR. Alternar: aperta uma vez liga, aperta de novo desliga;
     correr alternado para sozinho ao soltar o W, ao agachar ou ao mirar; agachar alternado levanta ao correr
   · HUD: esmaecer quando nada acontece e balanço do HUD com a câmera (ligar/desligar)
   Carregamento da Sobrevivência (mesma tela do Cerco, #mload do 51):
   · a tela entra ANTES de montar a cidade (a tela não trava mais preta); depois monta todos os pedaços em volta do jogador,
     espera os modelos e texturas baixarem, aquece armas/efeitos/texturas/shaders (passos do 78) e dá uma volta de 360°
     com a câmera para a placa já ter tudo na memória. Enquanto a tela está na frente ninguém te machuca e os zumbis esperam */
const SVKB={sh:'KeyX',crouchT:0,adsT:0,runT:0,hudIdle:1,hudSway:1,run:false,cap:false};
try{ const o=JSON.parse(localStorage.getItem('bdm_sv_kb')||'null'); if(o&&typeof o==='object') Object.assign(SVKB,o); }catch(e){}
SVKB.run=false; SVKB.cap=false;
function svKbSave(){ try{ const {sh,crouchT,adsT,runT,hudIdle,hudSway}=SVKB; localStorage.setItem('bdm_sv_kb',JSON.stringify({sh,crouchT,adsT,runT,hudIdle,hudSway})); }catch(e){} }
function svKbSh(){ return SVKB.sh||'KeyX'; }
function svKbTyping(){ const a=document.activeElement; return (typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)); }
const SVKB_CROUCH=new Set(['KeyC','ControlLeft','ControlRight']);
/* o Ultimate volta a ter o nome dele: o ombro tem tecla própria */
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyX'); if(i>=0) KB_ACT[i][1]='Ultimate'; kbRender(); }catch(e){}

/* ---------------- ombro pelo botão lateral do mouse ---------------- */
addEventListener('mousedown',e=>{ if(SVKB.cap||!e.isTrusted) return; const c=({1:'Mouse3',3:'Mouse4',4:'Mouse5'})[e.button]; if(!c||c!==svKbSh()) return;
  if(CUR!=='surv'||G.state!=='playing'||typeof SVTP==='undefined'||!SVTP.on||!(typeof tpsLive==='function'&&tpsLive())) return; e.preventDefault(); e.stopImmediatePropagation(); svTpShoulder(); },true);

/* ---------------- agachar alternado ---------------- */
addEventListener('keydown',e=>{ if(!SVKB.crouchT||!SVKB_CROUCH.has(e.code)||G.state!=='playing'||svKbTyping()) return;
  if(!e.repeat){ IN.crouchT=!IN.crouchT; if(IN.crouchT&&typeof SPRINT!=='undefined'&&SPRINT.on) IN.crouchT=true; }
  setTimeout(()=>{ for(const k of SVKB_CROUCH) keys[k]=false; },0); },true);
addEventListener('keyup',e=>{ if(SVKB.crouchT&&SVKB_CROUCH.has(e.code)) for(const k of SVKB_CROUCH) keys[k]=false; },true);
/* correr alternado */
addEventListener('keydown',e=>{ if(e.code==='ShiftLeft'||e.code==='ShiftRight') SVKB.shPhys=true; },true); addEventListener('keyup',e=>{ if(e.code==='ShiftLeft'||e.code==='ShiftRight') SVKB.shPhys=false; },true);
addEventListener('keydown',e=>{ if(!SVKB.runT||e.repeat||(e.code!=='ShiftLeft'&&e.code!=='ShiftRight')||G.state!=='playing'||svKbTyping()) return; SVKB.run=!SVKB.run; if(SVKB.run) IN.crouchT=SVKB.crouchT?false:IN.crouchT; },true);
{ const u0=updatePlayer; updatePlayer=function(dt){
    if(SVKB.runT&&SVKB.run){ const fw=keys.KeyW||keys.ArrowUp; if(!fw||(P.ads||0)>0.3||IN.ads||(P.crouch||0)>0.5&&!IN.crouchT||P.down){ SVKB.run=false; keys.ShiftLeft=!!SVKB.shPhys; } else keys.ShiftLeft=true; }
    if(SVKB.crouchT&&IN.crouchT&&typeof SPRINT!=='undefined'&&SPRINT.on&&(P.moveAmt||0)>0.5&&!(typeof SLD!=='undefined'&&SLD.on)) IN.crouchT=false;
    return u0.apply(this,arguments); }; }
/* mirar alternado: o botão direito liga; o próximo desliga (o soltar não desliga mais) */
function svKbAdsCtx(e){ if(!SVKB.adsT||!e.isTrusted||e.button!==2||G.state!=='playing'||isTouch) return false; if(PAD.active) return false;
  if((typeof SVI!=='undefined'&&SVI.open)||(typeof SVCR!=='undefined'&&SVCR.open)||(typeof SVMS!=='undefined'&&SVMS.open)||(typeof SVSK!=='undefined'&&SVSK.open)||(typeof SVMAP!=='undefined'&&SVMAP.open)) return false; return true; }
addEventListener('mousedown',e=>{ if(!svKbAdsCtx(e)) return; if(IN.ads){ IN.ads=false; e.stopImmediatePropagation(); } },true);
addEventListener('mouseup',e=>{ if(!svKbAdsCtx(e)) return; e.stopImmediatePropagation(); },true);
v9On('reset',()=>{ IN.crouchT=false; SVKB.run=false; });
{ const p0=pauseGame; pauseGame=function(){ const r=p0.apply(this,arguments); if(G.state==='paused'){ SVKB.run=false; if(SVKB.adsT) IN.ads=false; } return r; }; }

/* ---------------- HUD: esmaecer e balanço ---------------- */
v9Css(`body.svkb-noidle #svh.svh-idle .svh-l,body.svkb-noidle #svh.svh-idle .svh-r{opacity:1}body.svkb-nosway{--svx-x:0px!important;--svx-y:0px!important}`);
v9On('always',()=>{ const b=document.body.classList; b.toggle('svkb-noidle',!SVKB.hudIdle); b.toggle('svkb-nosway',!SVKB.hudSway); });

/* ---------------- tela de configurações ---------------- */
v9Css(`.svkb-box{margin-top:16px}.svkb-box .svkb-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid #1e1a15;font-size:13px}
.svkb-box .svkb-r>span{flex:1}.svkb-box .svkb-r small{display:block;font-size:11px;color:#8a8478;margin-top:2px}
.svkb-seg{display:inline-flex;border:1px solid #3a3226}.svkb-seg button{all:unset;cursor:pointer;padding:5px 12px;font-size:12px;color:#a89a80}.svkb-seg button.on{background:#c9a24a;color:#14110e}
.svkb-box .svkb-k{min-width:92px;padding:3px 8px;font-size:12px}.svkb-box .svkb-k.wait{border-color:#e0301f;color:#ff7a6a}.svkb-box .svkb-k.chg{border-color:#c9a24a;color:#ffd24a}`);
function svKbRender(){ const box=document.getElementById('svkb'); if(!box) return; const seg=(k,a,b)=>`<span class="svkb-seg" data-k="${k}"><button type="button" data-v="0" class="${SVKB[k]?'':'on'}">${a}</button><button type="button" data-v="1" class="${SVKB[k]?'on':''}">${b}</button></span>`;
  box.querySelector('.svkb-l').innerHTML=`
    <div class="svkb-r"><span>Trocar de ombro (3ª pessoa)<small>Na Sobrevivência, com a câmera atrás do Sargento</small></span><button type="button" class="ghost svkb-k${svKbSh()!=='KeyX'?' chg':''}" data-cap="sh">${kbName(svKbSh())}</button></div>
    <div class="svkb-r"><span>Agachar<small>Alternar: aperta uma vez agacha, aperta de novo levanta (correr levanta)</small></span>${seg('crouchT','Segurar','Alternar')}</div>
    <div class="svkb-r"><span>Mirar (botão direito)<small>Alternar: um clique mira, outro clique solta</small></span>${seg('adsT','Segurar','Alternar')}</div>
    <div class="svkb-r"><span>Correr<small>Alternar: aperta uma vez e corre até soltar o W, mirar ou agachar</small></span>${seg('runT','Segurar','Alternar')}</div>
    <div class="svkb-r"><span>HUD esmaece quando nada acontece</span>${seg('hudIdle','Não','Sim')}</div>
    <div class="svkb-r"><span>HUD balança com a câmera e os passos</span>${seg('hudSway','Não','Sim')}</div>`;
  for(const s of box.querySelectorAll('.svkb-seg')) s.onclick=e=>{ const b=e.target.closest('button[data-v]'); if(!b) return; SVKB[s.dataset.k]=+b.dataset.v; if(s.dataset.k==='crouchT'&&!SVKB.crouchT) IN.crouchT=false; if(s.dataset.k==='runT') SVKB.run=false; svKbSave(); try{ Snd.ui('tab'); }catch(_){} svKbRender(); };
  const cb=box.querySelector('[data-cap="sh"]'); if(cb) cb.onclick=()=>svKbCapture(cb); }
function svKbCapture(btn){ if(SVKB.cap||KBIND.cap) return; SVKB.cap=true; KBIND.cap=true; btn.textContent='aperte uma tecla…'; btn.classList.add('wait');
  const done=()=>{ SVKB.cap=false; KBIND.cap=false; removeEventListener('keydown',on,true); removeEventListener('mousedown',onM,true); svKbRender(); };
  const set=c=>{ if(c==='Escape'){ done(); return; } if(KB_LOCK.has(c)&&c!=='Digit4'){ btn.textContent='tecla reservada'; setTimeout(done,700); return; } SVKB.sh=c; svKbSave(); try{ Snd.ui('confirm'); }catch(_){} done(); };
  const on=e=>{ e.preventDefault(); e.stopImmediatePropagation(); set(e.code); };
  const onM=e=>{ const c=({1:'Mouse3',3:'Mouse4',4:'Mouse5'})[e.button]; if(!c) return; e.preventDefault(); e.stopImmediatePropagation(); set(c); };
  addEventListener('keydown',on,true); setTimeout(()=>{ if(SVKB.cap) addEventListener('mousedown',onM,true); },0); }
(function(){ const kb=document.getElementById('v9kb'); if(!kb) return; const box=v9El('div','v9kb svkb-box',`<h4>Sobrevivência e ações</h4><p>Tecla do ombro e se agachar, mirar e correr são de segurar ou de alternar.</p><div class="svkb-l"></div>`); box.id='svkb'; kb.after(box); svKbRender(); })();
CMDS.sv_teclas={d:'sv_teclas · mostra as opções de teclas da Sobrevivência (ombro, segurar/alternar)',f:()=>{ cprint(`ombro: ${kbName(svKbSh())} · agachar: ${SVKB.crouchT?'alternar':'segurar'} · mirar: ${SVKB.adsT?'alternar':'segurar'} · correr: ${SVKB.runT?'alternar':'segurar'}`); }};

/* ================= carregamento da Sobrevivência ================= */
const SVLD={on:false,started:false,pass:false,passE:false,t0:0,ph:'',p:0,shown:0,tot:0,built:0,look:-1,yaw0:0,ti:0,tiT:0,phT:0,mT:0,wkey:null,end:0};
const SVLD_TIPS=[
  'Agachado você faz menos barulho e os zumbis demoram mais para te ver.',
  'Tiro chama a cidade inteira. Uma arma branca resolve sem acordar a vizinhança.',
  'Mordida infecta. Antibiótico cura em qualquer ponto da infecção.',
  'Sangrando? Pare e faça um curativo: trapo limpo vira bandagem na fabricação.',
  'Casas trancadas têm o melhor loot. Gazua, pé de cabra ou machado abrem a porta.',
  'Carro com alarme pisca no para-brisa. Mexa sem desarmar e toda a rua vem ver.',
  'À noite eles enxergam menos, mas alguns perfis de zumbi ficam mais agitados.',
  'Mochila pesada deixa o Sargento lento e cansa mais rápido. Desmonte o que não usa.',
  'O mapa de papel só mostra onde você já passou. Marque com a caneta o que importa.',
  'Ferva a água suja na fogueira antes de beber.',
  'Derrube metade das paredes de uma casa e o telhado vem abaixo.',
  'Cada dia sobrevivido rende experiência. U abre a árvore de habilidades.',
  'Q segura a roda de atalhos: comida, água e curativo sem abrir a mochila.',
  'Arma achada no chão: segure R para conferir o estado e as balas.'];
v9Css(`#mload.svld .mk{color:#62d2c6}#mload.svld .bar i{background:linear-gradient(90deg,#1f5e58,#62d2c6 70%,#d8fff8);box-shadow:0 0 12px rgba(98,210,198,.6)}#mload.svld .dots u.on{background:#62d2c6}
#mload.svld .tip span{background:#62d2c6}#mload .svld-steps{display:flex;gap:16px;margin-top:10px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#6a6258}
#mload .svld-steps i{font-style:normal}#mload .svld-steps i.on{color:#e8dcd0}#mload .svld-steps i.ok{color:#62d2c6}#mload .svld-steps i.ok::before{content:"✓ "}`);
function svLdTexts(){ const el=MLD.el; let d=null; try{ d=SVSV.pend; }catch(e){} const on=typeof SVMW!=='undefined'&&SVMW.online, sl=typeof SVMW!=='undefined'?SVMW.slot:1, df=typeof svDf==='function'?svDf().n:'Normal';
  el.querySelector('.mk').textContent=(on?'MUNDO ONLINE ':'MUNDO SOLO ')+sl+(d?' · CONTINUANDO':' · CIDADE NOVA');
  el.querySelector('.mn').textContent='Sobrevivência';
  el.querySelector('.ms').textContent=d?`Dia ${d.day||1} · ${df} · ${d.killed|0} zumbis abatidos até agora. A cidade lembra de você.`:`${df} · uma cidade inteira tomada. Fome, sede e mordidas que infectam.`; }
function svLdShow(){ const el=MLD&&MLD.el; if(!el) return false; SVLD.on=true; SVLD.started=false; SVLD.t0=performance.now(); SVLD.ph='gen'; SVLD.p=0; SVLD.look=-1; SVLD.wkey=null; SVLD.end=0;
  svLdTexts(); const pics=(MLD_PICS.all||[]).filter(s=>!/cine_cidade/.test(s)).sort(()=>Math.random()-0.5); MLD.photos=['img/load/cine_cidade.jpg'].concat(pics); MLD.pi=0; try{ mldShowPhoto(); }catch(e){}
  SVLD.phT=SVLD.tiT=performance.now(); SVLD.ti=(Math.random()*SVLD_TIPS.length)|0; el.querySelector('.tip p').textContent=SVLD_TIPS[SVLD.ti++%SVLD_TIPS.length];
  el.querySelector('.dots').innerHTML=MLD.photos.slice(0,6).map(()=>'<u></u>').join('');
  let st=el.querySelector('.svld-steps'); if(!st){ st=document.createElement('div'); st.className='svld-steps'; el.querySelector('.bot').appendChild(st); } st.hidden=false;
  el.classList.add('on','svld'); svLdDraw(); return true; }
const SVLD_PH=[['gen','Gerando a cidade'],['chunks','Montando as ruas'],['models','Modelos e texturas'],['warm','Aquecendo os gráficos'],['look','Olhando em volta']];
function svLdDraw(){ const el=MLD.el; if(!el) return; const i=SVLD_PH.findIndex(q=>q[0]===SVLD.ph), p=Math.max(0,Math.min(1,SVLD.p));
  el.querySelector('.bar i').style.width=Math.round(p*100)+'%'; el.querySelector('.st b').textContent=SVLD.ph==='done'?'Pronto':(SVLD_PH[i]||['',''])[1]+(SVLD.ph==='chunks'&&SVLD.tot?` · ${SVLD.built}/${SVLD.tot}`:'');
  el.querySelector('.st em').textContent=Math.round(p*100)+'%';
  const st=el.querySelector('.svld-steps'); if(st) st.innerHTML=SVLD_PH.map((q,j)=>`<i class="${SVLD.ph==='done'||j<i?'ok':j===i?'on':''}">${q[1]}</i>`).join('');
  const dots=el.querySelectorAll('.dots u'); dots.forEach((d,j)=>d.classList.toggle('on',j===(MLD.pi-1)%dots.length)); }
function svLdHide(){ SVLD.on=false; SVLD.started=false; const el=MLD&&MLD.el; if(!el) return; SVLD.ph='done'; SVLD.p=1; svLdDraw();
  setTimeout(()=>{ if(!SVLD.on&&!MLD.on){ el.classList.remove('on'); setTimeout(()=>{ if(!MLD.on){ el.classList.remove('svld'); const st=el.querySelector('.svld-steps'); if(st) st.hidden=true; } },500); } },260);
  try{ if(typeof SVLK!=='undefined') SVLK.startT=performance.now(); }catch(e){}
  try{ banner('SOBREVIVÊNCIA',`Cidade nº ${SV.seed%100000} · M abre o mapa · morreu, a campanha acaba`,'gold'); }catch(e){} }
function svLdUse(){ return !NET.mode||NET.mode==='host'; }
/* a tela entra antes de montar a cidade: o svEnter e o startGame esperam dois quadros para ela aparecer */
{ const e0=svEnter; svEnter=function(){ if(SVLD.passE||!svLdUse()||NET.mode||(typeof MLD!=='undefined'&&MLD.on)) return e0.apply(this,arguments);
    if(SVLD.on) return; const a=arguments, self=this; if(!svLdShow()) return e0.apply(this,arguments);
    try{ if(!isTouch&&!noLock&&!document.pointerLockElement) requestLock(); }catch(_){}
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ SVLD.passE=true; try{ e0.apply(self,a); }catch(err){ console.warn('[Bunker] sobrevivência: entrar',err); } finally{ SVLD.passE=false; } if(SVLD.on&&!SVLD.started) svLdHide(); })); }; }
{ const sg=startGame; startGame=function(){ const surv=CUR==='surv'||(NET.mode==='host'&&typeof SVCO!=='undefined'&&SVCO.want);
    if(!surv||SVLD.pass||!svLdUse()||(typeof MLD!=='undefined'&&MLD.on)) return sg.apply(this,arguments);
    const go=()=>{ SVLD.pass=true; let r; try{ r=sg.apply(this,arguments); } finally{ SVLD.pass=false; } if(CUR==='surv'&&G.state==='playing'){ SVLD.started=true; SVLD.ph='chunks'; SVLD.yaw0=P.yaw; } else svLdHide(); return r; };
    if(SVLD.on&&!SVLD.started) return go.apply(this,arguments);
    if(!svLdShow()) return sg.apply(this,arguments); const a=arguments, self=this;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ try{ go.apply(self,a); }catch(err){ console.warn('[Bunker] sobrevivência: começar',err); svLdHide(); } })); }; }
/* enquanto carrega: ninguém machuca, zumbis esperam, o jogador não anda */
{ const h0=hurtPlayer; hurtPlayer=function(){ if(SVLD.on) return; return h0.apply(this,arguments); }; }
{ const z0=updateZombie; updateZombie=function(){ if(SVLD.on&&CUR==='surv') return; return z0.apply(this,arguments); }; }
function svLdWant(){ const n=SV.CK, pu=Math.floor(P.pos.x/S)-SV.OX, pv=Math.floor(P.pos.z/S), pci=Math.floor(pu/n), pcj=Math.floor(pv/n), NC=Math.ceil(SV.CW/n), NR=Math.ceil(SV.CH/n), R=SV.R, L=[];
  for(let dj=-R;dj<=R;dj++) for(let di=-R;di<=R;di++){ const ci=pci+di, cj=pcj+dj; if(ci<0||cj<0||ci>=NC||cj>=NR) continue; L.push([ci,cj,Math.abs(di)+Math.abs(dj)]); } return L.sort((a,b)=>a[2]-b[2]); }
function svLdTick(){ const now=performance.now(), el=MLD.el;
  if(now-SVLD.phT>5200){ SVLD.phT=now; try{ mldShowPhoto(); }catch(e){} }
  if(now-SVLD.tiT>4800){ SVLD.tiT=now; const p=el.querySelector('.tip p'); p.classList.add('out'); setTimeout(()=>{ p.textContent=SVLD_TIPS[SVLD.ti++%SVLD_TIPS.length]; p.classList.remove('out'); },330); }
  if(!SVLD.started){ SVLD.p=Math.min(0.08,(now-SVLD.t0)/40000); svLdDraw(); return; }
  for(const k in keys) keys[k]=false; IN.fire=false; IN.edges.clear(); P.vx=P.vz=0;
  const age=now-SVLD.t0;
  if(SVLD.ph==='chunks'){ const W=svLdWant(); SVLD.tot=W.length; let b=0; const t=performance.now();
    for(const [ci,cj] of W){ const key=ci+','+cj; let c=SV.chunks.get(key); if(c){ b++; continue; } if(performance.now()-t>28) break;
      try{ c={g:svBuildChunk(ci,cj)}; SV.chunks.set(key,c); MAPG.surv.add(c.g); b++; }catch(e){ console.warn('[Bunker] carregar pedaço',e); SV.chunks.set(key,{g:new THREE.Group()}); b++; } }
    SVLD.built=b; SVLD.p=0.08+0.47*(SVLD.tot?b/SVLD.tot:1); if(b>=SVLD.tot){ SVLD.ph='models'; SVLD.mT=now; } }
  else if(SVLD.ph==='models'){ const pend=MLD.pend|0, done=MLD.done|0; SVLD.p=0.55+0.12*(pend?done/(done+pend):1); if(!pend||now-SVLD.mT>25000){ SVLD.ph='warm'; } }
  else if(SVLD.ph==='warm'){ if(typeof PWM==='undefined'||typeof pwmPlan!=='function'){ SVLD.ph='look'; }
    else { const key='sv'+SVLD.t0; if(PWM.key!==key){ PWM.key=key; PWM.q=pwmPlan(); PWM.i=0; PWM.ms=0; PWM.tex=0; PWM.guns=0; }
      const t=performance.now(); while(PWM.i<PWM.q.length&&performance.now()-t<14){ if(!pwmStep()) break; }
      SVLD.p=0.67+0.23*(PWM.q.length?PWM.i/PWM.q.length:1); if(PWM.i>=PWM.q.length){ PWM.done++; SVLD.ph='look'; SVLD.look=0; SVLD.yaw0=P.yaw; } } }
  else if(SVLD.ph==='look'){ if(SVLD.look<0){ SVLD.look=0; SVLD.yaw0=P.yaw; } SVLD.look++; const n=SVLD.look; if(n<=16){ P.yaw=SVLD.yaw0+n/16*Math.PI*2; } SVLD.p=0.9+0.09*Math.min(1,n/16);
    if(n>16){ P.yaw=SVLD.yaw0; try{ renderer.compile(scene,camera); }catch(e){} SVLD.ph='end'; SVLD.end=now; } }
  else if(SVLD.ph==='end'){ SVLD.p=0.99; if(now-SVLD.end>120&&age>3500) svLdHide(); }
  if(age>60000&&SVLD.ph!=='end'){ P.yaw=SVLD.look>=0?SVLD.yaw0:P.yaw; svLdHide(); return; }
  svLdDraw(); }
v9On('always',()=>{ if(!SVLD.on) return; try{ svLdTick(); }catch(e){ console.warn('[Bunker] carregamento da sobrevivência',e); svLdHide(); } });
setInterval(()=>{ if(SVLD.on&&!SVLD.started) try{ svLdTick(); }catch(e){} },200);
CMDS.sv_carregar={d:'sv_carregar · mostra o que a última tela de carregamento da Sobrevivência fez',f:()=>{ cprint(`pedaços: ${SVLD.built}/${SVLD.tot} · aquecimento: ${typeof PWM!=='undefined'?PWM.i+'/'+PWM.q.length+' passos, '+PWM.tex+' texturas':'—'} · etapa: ${SVLD.ph}`); }};
