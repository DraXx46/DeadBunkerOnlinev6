/* ================= v9 · SOBREVIVÊNCIA · ETAPA 3b: FOME E SEDE =================
   · duas barras ao lado da vida: fome e sede (100 = satisfeito). Caem com o tempo; correr gasta mais
   · a sede acaba em ~40 min de jogo e a fome em ~60 min, sem comer nem beber
   · abaixo de 25: aviso e a mira treme um pouco; em 0: perde vida aos poucos até morrer
   · com as duas acima de 55, a vida volta devagar (8 s depois do último golpe); sem isso, só com curativo
   · comida e bebida estão na mochila (84_surv_loot) */
const SVN={fome:100,sede:100,warn:{},hurtT:0,el:null};
const SVNR={fome:100/(60*60),sede:100/(40*60)};
function svNeedAdd(k,v){ if(SVN[k]==null) return; SVN[k]=clamp(SVN[k]+v,0,100); svNeedHud(); }
function svRegenK(){ return SVN.fome>55&&SVN.sede>55?0.011:0; }   // 70 × 0,011 ≈ 0,8 de vida por segundo
v9Css(`#svneeds{position:fixed;left:50%;bottom:14px;transform:translateX(calc(-50% - 230px));z-index:12;display:flex;flex-direction:column;gap:5px;pointer-events:none;font:11px "Special Elite",monospace;color:#c8bba6}
#svneeds .r{display:flex;align-items:center;gap:6px}#svneeds .r span{width:38px;text-align:right;letter-spacing:.06em}
#svneeds .b{width:110px;height:6px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.12)}#svneeds .b i{display:block;height:100%;transition:width .4s}
#svneeds .r.low span{color:#e8743a}#svneeds .r.zero span{color:#ff4a3a;animation:svblink 1s infinite}@keyframes svblink{50%{opacity:.35}}`);
function svNeedHud(){ let el=SVN.el; const on=CUR==='surv'&&(G.state==='playing'||G.state==='paused');
  if(!el){ if(!on) return; el=SVN.el=v9El('div','','<div class="r" data-k="fome"><span>FOME</span><div class="b"><i style="background:#c8a24a"></i></div></div><div class="r" data-k="sede"><span>SEDE</span><div class="b"><i style="background:#5a9ad8"></i></div></div>'); el.id='svneeds'; document.body.appendChild(el); }
  el.style.display=on?'':'none'; if(!on) return;
  for(const r of el.querySelectorAll('.r')){ const v=SVN[r.dataset.k]; r.querySelector('i').style.width=v.toFixed(1)+'%'; r.classList.toggle('low',v<25&&v>0); r.classList.toggle('zero',v<=0); } }
function svNeedsReset(){ SVN.fome=100; SVN.sede=100; SVN.warn={}; SVN.hurtT=0; svNeedHud(); }
{ const b0=svBegin; svBegin=function(){ svNeedsReset(); return b0.apply(this,arguments); }; }
const SVNMSG={fome:[['Você está com fome','Procure comida: geladeiras, armários da cozinha, mercado'],['Você está faminto','Sem comer, a vida vai acabar']],sede:[['Você está com sede','Procure água: geladeiras, mercado, bares'],['Você está desidratado','Sem beber, a vida vai acabar']]};
v9On('frame',dt=>{ if(CUR!=='surv'){ if(SVN.el) svNeedHud(); return; } if(G.state!=='playing'||P.down) { svNeedHud(); return; }
  dt=Math.min(dt||0.016,0.1); const run=P.sprinting?1.7:1;
  for(const k of ['fome','sede']){ SVN[k]=Math.max(0,SVN[k]-SVNR[k]*run*dt*(CHEAT.god?0:1));
    const lv=SVN[k]<=0?2:SVN[k]<10?1:SVN[k]<25?0:-1;
    if(lv>=0&&lv<2&&!(SVN.warn[k]>lv)){ SVN.warn[k]=lv+1; const [t,s]=SVNMSG[k][lv]; banner(t,s,lv?'red':''); }
    if(SVN[k]>30) SVN.warn[k]=0; }
  // em zero: perde vida aos poucos (sem tremer a tela; quando zera, morre pelo caminho normal)
  const starve=(SVN.fome<=0?0.25:0)+(SVN.sede<=0?0.4:0);
  if(starve>0){ P.hp-=starve*dt; P.lastHit=G.t; if(P.hp<=0){ P.hp=0.5; hurtPlayer(5); } SVN.hurtT-=dt; if(SVN.hurtT<=0){ SVN.hurtT=6; try{ Snd.heart(); }catch(e){} } }
  // fraco: a mira treme um pouco
  const weak=(SVN.fome<25?1:0)+(SVN.sede<25?1:0); if(weak&&!P.ads){ const a=G.t*1.7; P.yaw+=Math.sin(a)*0.00025*weak; P.pitch+=Math.cos(a*1.3)*0.0002*weak; }
  SVN.hudT=(SVN.hudT||0)-dt; if(SVN.hudT<=0){ SVN.hudT=0.5; svNeedHud(); } });
v9On('always',()=>{ const on=CUR==='surv'&&(G.state==='playing'||G.state==='paused'); if(SVN.el&&!on&&SVN.el.style.display!=='none') SVN.el.style.display='none'; });
CMDS.sv_fome={cheat:1,d:'sv_fome <fome> [sede] · define a fome e a sede (0 a 100)',f:a=>{ if(a[0]!=null) SVN.fome=clamp(+a[0]||0,0,100); if(a[1]!=null) SVN.sede=clamp(+a[1]||0,0,100); svNeedHud(); cprint(`fome ${SVN.fome.toFixed(0)} · sede ${SVN.sede.toFixed(0)}`); }};
