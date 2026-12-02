/* ================= v9 · SOBREVIVÊNCIA · COOPERATIVO (ETAPA 1) =================
   · sala: no menu online, "Mapa do lobby" ganha "Sobrevivência (cooperativo)". O servidor ainda não conhece o mapa 'surv', então a
     sala abre no lobby do Bunker e o anfitrião avisa pelo estado dele (V9HS 'sv' = 1 no lobby). Ao começar, o anfitrião entra na
     Sobrevivência e manda g.mp=7 + 'sv' = [sorteio da campanha, hora×1000, dia]; o convidado gera a mesma cidade com o mesmo sorteio
   · o anfitrião manda nos zumbis (o online do jogo já sincroniza posição, vida e golpes): a população acorda perto de qualquer
     jogador, os sentidos olham o jogador mais perto, e o barulho dos convidados (tiro, alarme, vidro, construir...) vai para o
     anfitrião ('svn'). A hora do dia vem do anfitrião
   · mundo: as portas da cidade sorteiam a tranca pela campanha (igual para todos); abrir/fechar/destrancar ('svdo'), pôr peça
     ('svpp'), melhorar ('svpt'), tirar/quebrar ('svpr'), teto ('svrf'/'svrr'), parede/cerca destruída ('svwd'), árvore
     derrubada ('svtf') e tronco cortado ('svtl') vão pela rede: quem faz aplica na hora e manda; o anfitrião repassa para os outros
   · ainda não (próximas etapas): loot igual para todos (cada jogador tem o seu), dirigir, dormir, quem entra no meio da partida
     receber o que já mudou, zumbi do andar de cima visto pelos convidados. O cooperativo não salva e não mexe na campanha solo */
const SVCO={want:false,lob:false,net:false,fn:{},log:new Map(),outq:[],outT:0,run:null,on:false,netIn:false,nq:new Map(),lblT:0,stat:{out:0,in:0}};
function svCo(){ return CUR==='surv'&&!!NET.mode; }

/* ---------------- menu e lobby ---------------- */
{ const sel=document.getElementById('room-map'); if(sel&&!sel.querySelector('option[value="surv"]')){ const o=document.createElement('option'); o.value='surv'; o.textContent='Sobrevivência (cooperativo)'; sel.appendChild(o); } }
{ const hg=hostGame; hostGame=function(){ const sel=document.getElementById('room-map'); const sv=!!sel&&sel.value==='surv'; SVCO.want=sv; if(sv) sel.value='bunker';
    try{ return hg.apply(this,arguments); } finally{ if(sv) sel.value='surv'; } }; }
v9On('always',dt=>{ if(!NET.mode){ if(SVCO.net){ SVCO.want=false; SVCO.lob=false; SVCO.run=null; } SVCO.net=false; return; } SVCO.net=true;   /* saiu da sala: esquece (o hostGame só vira anfitrião depois da resposta do servidor) */
  SVCO.lblT-=dt||0.016; if(SVCO.lblT>0) return; SVCO.lblT=0.5;
  const rl=document.getElementById('roomLobby'); if((G.state==='lobby'||(rl&&!rl.hidden))&&(SVCO.want||SVCO.lob)){ const el=document.getElementById('lobbySettings'); const t='Sobrevivência cooperativa · mesma cidade e mesma campanha para todos · morreu, a campanha acaba';
    if(el&&el.textContent!==t) el.textContent=t; } });
/* o anfitrião que escolheu a Sobrevivência entra nela quando a partida começa (a escolha de personagem do lobby segue igual) */
{ const sg=startGame; startGame=function(){ if(NET.mode==='host'&&SVCO.want&&CUR!=='surv'){ SV.nextRun=(typeof SVSV!=='undefined'&&SVSV.pend&&SVSV.pend.run!=null)?SVSV.pend.run:null; setMap('surv'); } return sg.apply(this,arguments); }; }

/* ---------------- estado do anfitrião ---------------- */
V9HS.get.sv=()=>{ if(NET.mode!=='host') return 0; if(CUR==='surv'&&SV.run!=null&&G.state!=='lobby') return [SV.run>>>0,Math.round(SVDN.h*1000),SVDN.day|0]; return SVCO.want?1:0; };
V9HS.set.sv=o=>{ if(NET.mode!=='client') return; if(o===1){ SVCO.lob=true; return; } if(!Array.isArray(o)){ SVCO.lob=false; return; } SVCO.lob=false; SVCO.run=o[0]>>>0;
  if(CUR==='surv'&&G.state==='playing'){ const h=(+o[1]||0)/1000, day=o[2]|0; if(Math.abs((SVDN.day*24+SVDN.h)-(day*24+h))>0.04){ SVDN.h=h; SVDN.day=day; } } };
{ const hs=hostState; hostState=function(){ const g=hs.apply(this,arguments); if(CUR==='surv'&&g&&g.phase==='playing') g.mp=7; return g; }; }
/* convidado: g.mp=7 = Sobrevivência. O resto do applyHost (portas, tábuas, caixa, rodadas) é dos outros mapas, então aqui só o que importa */
{ const ah=applyHost; applyHost=function(pr){ const g=pr&&pr.g; if(!g||typeof g!=='object'||g.mp!==7||NET.mode!=='client') return ah.apply(this,arguments);
    try{ if(g.v9) v9ApplyHost(g.v9); }catch(e){}
    if(CUR!=='surv'||G.state==='lobby'||G.state==='menu'||(NET.hostGen!==null&&g.gn!==NET.hostGen)){ if(SVCO.run==null) return; SV.nextRun=SVCO.run; if(CUR!=='surv') setMap('surv'); NET.hostGen=g.gn; clientRestart(); return; }
    if(NET.hostGen===null) NET.hostGen=g.gn;
    if(g.ov&&(G.state==='playing'||G.state==='paused')) gameOver();
    syncGhosts(pr.zs);
    if(Array.isArray(pr.ev)){ let mx=NET.lastEv; for(const e of pr.ev){ if(!Array.isArray(e)||typeof e[0]!=='number') continue; if(NET.lastEv>=0&&e[0]>NET.lastEv){ try{ handleEv(e); }catch(err){} } if(e[0]>mx) mx=e[0]; } NET.lastEv=Math.max(mx,0); } }; }

/* ---------------- começo: cada um um pouco ao lado, mundo igual para todos ---------------- */
{ const cd=svCityDoors; svCityDoors=function(){ if(!NET.mode) return cd.apply(this,arguments); const R=svRng(((SV.run>>>0)^0x5D00F)>>>0), mr=Math.random; Math.random=R; try{ return cd.apply(this,arguments); } finally{ Math.random=mr; } }; }
{ const b0=svBegin; svBegin=function(){ SVCO.on=false; SVCO.nq.clear(); const r=b0.apply(this,arguments);
    if(NET.mode){ try{ const i=playerSpawnIndex(), o=[[0,0],[0.7,0],[-0.7,0],[0,0.7]][i]||[0,0]; P.pos.x+=o[0]; P.pos.z+=o[1]; resetMotion(); }catch(e){}
      banner('SOBREVIVÊNCIA COOPERATIVA',NET.mode==='host'?'Você é o anfitrião: os zumbis e a hora seguem a sua partida':'Mesma cidade e mesma campanha do anfitrião','gold'); }
    SVCO.log.clear(); SVCO.outq=[]; SVCO.on=true; if(NET.mode==='client') try{ netAct(['svsync']); }catch(e){} return r; }; }
/* o cooperativo não salva e não apaga a campanha solo */
{ const s0=svSave; svSave=function(){ if(NET.mode&&!(NET.mode==='host'&&typeof SVMW!=='undefined'&&SVMW.online)) return false; return s0.apply(this,arguments); }; }   /* AJ: o anfitrião salva o mundo online dele */
{ const d0=svSaveDel; svSaveDel=function(){ if(NET.mode&&!(NET.mode==='host'&&typeof SVMW!=='undefined'&&SVMW.online)) return; return d0.apply(this,arguments); }; }
/* ainda não: dirigir e dormir */
{ const ce=svCarEnter; svCarEnter=function(){ if(svCo()){ try{ Snd.ui('deny'); }catch(e){} toast('No cooperativo ainda não dá para dirigir.',{bad:true}); return; } return ce.apply(this,arguments); }; }
if(typeof svSleep==='function'){ const sl=svSleep; svSleep=function(){ if(svCo()){ try{ Snd.ui('deny'); }catch(e){} toast('No cooperativo ainda não dá para dormir.',{bad:true}); return; } return sl.apply(this,arguments); }; }

/* ---------------- zumbis do anfitrião olham todos os jogadores ---------------- */
function svCoPls(all){ const a=[]; if(all||P.down===0) a.push({key:'me',x:P.pos.x,z:P.pos.z,crouch:P.crouch>0.5,sprint:!!P.sprinting});
  for(const rp of NET.players.values()){ if(!rp.has||rp.x==null) continue; if(!all&&rp.down!==0) continue; a.push({key:rp.peer,x:rp.x,z:rp.z,crouch:!!rp.crouch,sprint:!!rp.sprinting}); }
  return a; }
function svCoNear(pls,x,z){ let b=null, bd=1e9; for(const t of pls){ const d=Math.hypot(t.x-x,t.z-z); if(d<bd){ bd=d; b=t; } } return [b,bd]; }
{ const pt=svPopTick; svPopTick=function(){ if(!svCo()) return pt.apply(this,arguments); if(NET.mode!=='host'||G.state!=='playing') return;
    const pls=svCoPls(true); if(pls.length<2) return pt.apply(this,arguments); const dn=(x,z)=>svCoNear(pls,x,z)[1];
    for(const p of SVP.pop){ if(p.tx==null) continue; const dx=p.tx-p.x, dz=p.tz-p.z, d=Math.hypot(dx,dz); if(d<1){ p.tx=p.tz=null; continue; } const st=Math.min(d,0.55); p.x+=dx/d*st; p.z+=dz/d*st; }
    for(const z of zombies.slice()){ if(z.dead||z.state==='dying') continue; const d=dn(z.pos.x,z.pos.z); if(d>SVP.DEACT&&(z.svIdle||d>SVP.DEACT*1.5)){ SVP.pop.push(svPopOf(z)); removeZombie(z); } }
    const MAX=Math.min(46,SVP.MAX+6*(pls.length-1)); let n=svAlive(); if(n>=MAX) return; const near=[];
    for(let i=0;i<SVP.pop.length;i++){ const p=SVP.pop[i], d=dn(p.x,p.z); if(d<SVP.ACT) near.push([i,d]); }
    near.sort((a,b)=>a[1]-b[1]); const take=new Set(); for(const [i] of near){ if(n>=MAX) break; if(svSpawnFrom(SVP.pop[i])){ take.add(i); n++; } }
    if(take.size) SVP.pop=SVP.pop.filter((_,i)=>!take.has(i)); }; }
{ const s0=svSenses; svSenses=function(dt){ if(!svCo()) return s0.apply(this,arguments); if(NET.mode!=='host'||G.state!=='playing') return; const pls=svCoPls(false); if(!pls.length) return;
    const seeK=typeof svSeeK==='function'?svSeeK():1;
    for(const z of zombies){ if(z.dead||z.state!=='inside') continue; z.svAwT=(z.svAwT||0)-dt; if(z.svAwT>0) continue; z.svAwT=0.3;
      const [t,d]=svCoNear(pls,z.pos.x,z.pos.z); const see=(t.crouch?9:19)*seeK, feel=t.crouch?1.6:3.2, q={x:t.x,z:t.z};
      if(z.svIdle){ if(d<feel||(t.sprint&&d<13)||(d<see&&losClear(z.pos,q))) svAlert(z); }
      else { const vis=d<see*1.6&&losClear(z.pos,q); z.svLost=vis?0:(z.svLost||0)+0.3; if(vis) z.svCoT={x:t.x,z:t.z}; if(z.svLost>22&&d>30){ z.svIdle=true; z.svW=null; } } } }; }
/* o zumbi que perde o rastro procura onde viu o jogador que caçava (o A4 guarda a posição do anfitrião) */
{ const uz=updateZombie; updateZombie=function(z,dt){ const r=uz.apply(this,arguments); if(z&&z.svCoT&&!z.svIdle&&z.svLost===0&&svCo()) z.svLK={x:z.svCoT.x,z:z.svCoT.z}; return r; }; }
/* convidado: não cria zumbi; o barulho dele vai para o anfitrião */
{ const sf=svSpawnFrom; svSpawnFrom=function(){ if(CUR==='surv'&&NET.mode==='client') return null; return sf.apply(this,arguments); }; }
{ const n0=svNoise; svNoise=function(x,z,r,kind){ if(CUR==='surv'&&NET.mode==='client'){ if(!SVCO.netIn) svCoNoiseOut(x,z,r,kind); return; } return n0.apply(this,arguments); }; }
function svCoNoiseOut(x,z,r,kind){ if(!(r>0)) return; const k=kind||'p', q=SVCO.nq.get(k), now=G.t;
  if(q&&now-q.t<0.4&&Math.hypot(q.x-x,q.z-z)<6&&r<=q.r*1.3) return; SVCO.nq.set(k,{x,z,r,t:now}); netAct(['svn',r10(x),r10(z),Math.round(r),kind||'']); SVCO.stat.out++; }
V9NET.act.svn=(peer,a)=>{ if(!svCo()||NET.mode!=='host') return; const x=(+a[2]||0)/10, z=(+a[3]||0)/10, r=clamp(+a[4]||0,0,140), kind=String(a[5]||'')||undefined;
  if(!isFinite(x)||!isFinite(z)) return; SVCO.stat.in++; try{ svNoise(x,z,r,kind); }catch(e){} };

/* ---------------- andar de cima (AA) visto pelos outros ---------------- */
/* zumbi lá em cima: a altura vai junto na posição (o fantasma do convidado fica no andar certo e o tiro acerta) */
{ const ez=encZ; encZ=function(){ const a=ez.apply(this,arguments); if(CUR!=='surv'||!SVUP.plans.length) return a; try{ for(const row of a){ const z=zombies.find(q=>q.id===row[0]); if(z&&z.root&&z.root.position.y>0.01) row[5]=r100(z.g.position.y+z.root.position.y); } }catch(e){} return a; }; }
/* jogador lá em cima: bit 2 do campo extra (o 14 põe o bit 1 a cada quadro, este gancho roda depois) */
v9On('frame',()=>{ if(CUR==='surv'&&NET.mode&&SVUP.on) V9NX|=2; });
function svCoUpOf(rp){ if(!rp||!((rp.v9x|0)&2)) return null; return SVUP.plans.find(q=>svUpActive(q)&&svUpInside(q,rp.x,rp.z))||null; }
{ const ua=updateAvatars; updateAvatars=function(){ if(CUR!=='surv'||!NET.mode) return ua.apply(this,arguments); const up=[]; for(const rp of NET.players.values()) if(rp.has&&svCoUpOf(rp)) up.push(rp);
    if(!up.length) return ua.apply(this,arguments); const f0=floorAt;
    floorAt=function(x,z){ for(const rp of up) if(rp.x===x&&rp.z===z){ const L=svUpStairAt(x,z); return L?svUpRamp(L,x,z):WH; } return f0.apply(this,arguments); };
    try{ return ua.apply(this,arguments); } finally{ floorAt=f0; } }; }
/* zumbi só bate em convidado do mesmo andar */
{ const tc=tzCanHit; tzCanHit=function(z,T){ if(svCo()&&NET.mode==='host'&&T&&!T.local&&T.key!=='me'){ const rp=NET.players.get(T.key); if(rp&&(svCoUpOf(rp)||svUpLvZ(z))&&svCoUpOf(rp)!==svUpLvZ(z)) return false; } return tc.apply(this,arguments); }; }

/* ---------------- mundo: quem muda manda; o anfitrião repassa ---------------- */
function svCoSend(t,args){ if(!svCo()||SVCO.netIn||!SVCO.on||G.state!=='playing') return; SVCO.stat.out++;
  if(NET.mode==='host'){ svCoLog(t,args); pushEv([t,String(NET.me||'')].concat(args)); } else netAct([t].concat(args)); }
function svCoRecv(t,fn){ SVCO.fn[t]=fn;
  V9NET.ev[t]=(e,me)=>{ if(!svCo()||NET.mode!=='client'||!SVCO.on) return; if(String(e[2])===String(NET.me)) return; svCoApply(t,e.slice(3)); };
  V9NET.act[t]=(peer,a)=>{ if(!svCo()||NET.mode!=='host'||!SVCO.on) return; const args=a.slice(2); svCoApply(t,args); svCoLog(t,args); pushEv([t,String(peer)].concat(args)); }; }
function svCoApply(t,args){ const fn=SVCO.fn[t]; if(!fn) return; SVCO.netIn=true; SVCO.stat.in++; try{ fn(args); }catch(err){ console.warn('[Bunker] cooperativo',t,err); } finally{ SVCO.netIn=false; } }
/* o anfitrião guarda o que mudou desde o começo da campanha (a última situação de cada coisa, na ordem): quem entra depois
   ou volta de uma queda pede ('svsync') e recebe em pacotes ('svlog') */
function svCoLog(t,a){ const L=SVCO.log, put=(k,v)=>{ L.delete(k); L.set(k,v); }, c=(a[0]|0)+','+(a[1]|0);
  if(t==='svdo') put('d'+c,[t].concat(a));
  else if(t==='svpp') put('p'+(a[1]|0)+','+(a[2]|0),[t].concat(a));
  else if(t==='svpt'){ const q=L.get('p'+c); if(q){ q[5]=a[2]|0; } else put('t'+c,[t].concat(a)); }
  else if(t==='svpr'){ L.delete('d'+c); L.delete('t'+c); if(L.has('p'+c)) L.delete('p'+c); else put('x'+c,[t].concat(a)); }
  else if(t==='svrf') put('r'+c,[t].concat(a));
  else if(t==='svrr'){ if(L.has('r'+c)) L.delete('r'+c); else put('R'+c,[t].concat(a)); }
  else if(t==='svwd') put('w'+(a[0]|0),[t].concat(a));
  else if(t==='svtf') put('f'+(a[0]|0),[t].concat(a));
  else if(t==='svtl') put('l'+c,[t].concat(a)); }
V9NET.act.svsync=peer=>{ if(!svCo()||NET.mode!=='host') return; const all=Array.from(SVCO.log.values()); SVCO.outq=SVCO.outq.filter(q=>q.peer!==peer); if(all.length) SVCO.outq.push({peer:String(peer),list:all}); };
V9NET.ev.svlog=e=>{ if(!svCo()||NET.mode!=='client'||String(e[2])!==String(NET.me)||!SVCO.on) return; for(const it of (Array.isArray(e[3])?e[3]:[])) if(Array.isArray(it)) svCoApply(String(it[0]),it.slice(1)); };
v9On('frame',dt=>{ if(!svCo()||NET.mode!=='host'||!SVCO.outq.length) return; SVCO.outT-=dt||0.016; if(SVCO.outT>0) return; SVCO.outT=0.3;
  const q=SVCO.outq[0]; pushEv(['svlog',q.peer,q.list.splice(0,20)]); if(!q.list.length) SVCO.outq.shift(); });
const svCoPc=(gx,gz)=>SVBM.byCell.get(svCellKey(gx|0,gz|0));
/* portas, janelas e portões: aberto/fechado e tranca */
{ const dt0=svDoorToggle; svDoorToggle=function(p){ const r=dt0.apply(this,arguments); if(p) svCoSend('svdo',[p.gx,p.gz,p.open?1:0,p.locked?1:0]); return r; }; }
svCoRecv('svdo',([gx,gz,o,l])=>{ const p=svCoPc(gx,gz); if(!p) return; if(!l&&p.locked){ p.locked=false; try{ SVHD.locked.delete(p.b); }catch(e){} } if(!!o!==!!p.open) svDoorToggle(p); });
/* peças: pôr, melhorar, tirar */
{ const pl=svPlace; svPlace=function(t,gx,gz,ax){ const p=pl.apply(this,arguments); if(p&&!SVBM.silent) svCoSend('svpp',[t,gx,gz,ax]); return p; }; }
svCoRecv('svpp',([t,gx,gz,ax,tier])=>{ if(!SVPC[t]) return; let p=svCoPc(gx,gz); if(!p) p=svPlace(String(t),gx|0,gz|0,ax|0); if(p&&tier>0&&p.tier!==(tier|0)) SVCO.fn.svpt([gx,gz,tier]); });
{ const ba=svBuildAct; svBuildAct=function(){ const a=SVBM.act, p=a&&a.p, t0=p?p.tier:null; const r=ba.apply(this,arguments); if(p&&p.tier!==t0&&p.gx!=null&&p.t!=='roof') svCoSend('svpt',[p.gx,p.gz,p.tier]); return r; }; }
svCoRecv('svpt',([gx,gz,tier])=>{ const p=svCoPc(gx,gz); if(!p) return; const D=SVPC[p.t]; tier=clamp(tier|0,0,D.hp.length-1); if(tier===p.tier) return;
  p.tier=tier; p.max=D.hp[tier]; p.hp=p.max; svPieceRedraw(p); svPieceGrid(p,true); try{ svPieceTint(p); }catch(e){} });
{ const rm=svRemovePiece; svRemovePiece=function(p){ const was=p&&SVBM.pieces.includes(p); const r=rm.apply(this,arguments); if(was&&p.t!=='roof') svCoSend('svpr',[p.gx,p.gz]); return r; }; }
svCoRecv('svpr',([gx,gz])=>{ const p=svCoPc(gx,gz); if(p) svRemovePiece(p,false); });
/* tetos (A9) */
if(typeof svRfPlace==='function'){ const rp0=svRfPlace; svRfPlace=function(x,z,tier){ const r=rp0.apply(this,arguments); if(r) svCoSend('svrf',[x,z,tier|0]); return r; };
  svCoRecv('svrf',([x,z,tier])=>{ if(SVRF.by.get(svCellKey(x|0,z|0))) return; svRfPlace(x|0,z|0,tier|0); }); }
if(typeof svRfRemove==='function'){ const rr0=svRfRemove; svRfRemove=function(r){ const was=r&&SVRF.list.includes(r); const out=rr0.apply(this,arguments); if(was) svCoSend('svrr',[r.gx,r.gz]); return out; };
  svCoRecv('svrr',([x,z])=>{ const r=SVRF.list.find(q=>q.gx===(x|0)&&q.gz===(z|0)); if(r) svRfRemove(r,false); }); }
/* paredes e cercas da cidade (A6) e árvores (A7) */
{ const wd=svWdDestroy; svWdDestroy=function(k){ const r=wd.apply(this,arguments); if(r!==false) svCoSend('svwd',[k]); return r; }; }
svCoRecv('svwd',([k])=>{ svWdDestroy(k|0,'net'); });
{ const tf=svTrFell; svTrFell=function(k,dir){ if(!dir&&!SVCO.netIn){ const u=k%SV.CW, v=(k/SV.CW)|0; dir=[((u+SV.OX)+0.5)*S-P.pos.x,(v+0.5)*S-P.pos.z]; }
    const r=tf.call(this,k,dir); if(r!==false&&dir) svCoSend('svtf',[k,Math.round(dir[0]*10)/10,Math.round(dir[1]*10)/10]); return r; }; }
svCoRecv('svtf',([k,dx,dz])=>{ svTrFell(k|0,[+dx||1,+dz||0]); });
{ const tc=svTrCut; svTrCut=function(L){ const was=L&&!L.cut; const r=tc.apply(this,arguments); if(was) svCoSend('svtl',[r10(L.mx),r10(L.mz)]); return r; }; }
svCoRecv('svtl',([x,z])=>{ x/=10; z/=10; const L=SVTR.logs.find(q=>Math.abs(q.mx-x)<0.6&&Math.abs(q.mz-z)<0.6); if(L){ L.cut=true; svTrLogDrop(L); } });

/* ---------------- console ---------------- */
CMDS.sv_coop={d:'sv_coop · estado do cooperativo da Sobrevivência (jogadores, campanha, mensagens)',f:()=>{ if(!NET.mode){ cprint('Fora de sala online. No menu online, escolha "Sobrevivência (cooperativo)" em Mapa do lobby.','err'); return; }
  const n=1+Array.from(NET.players.values()).filter(rp=>rp.has).length; cprint(`${NET.mode==='host'?'anfitrião':'convidado'} · ${n} jogador(es) · campanha ${SVCO.run!=null?SVCO.run:SV.run} · zumbis ${NET.mode==='host'?zombies.length:NET.ghosts.size} · enviadas ${SVCO.stat.out} · recebidas ${SVCO.stat.in}`); }};
