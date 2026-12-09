/* ================= v9 · SOBREVIVÊNCIA · LIVE INTERATIVA DO TIKTOK =================
   · o conector local (pasta live/ do repositório, Iniciar-Live.bat) lê a live do TikTok e manda cada presente,
     curtida, seguida, compartilhamento ou comando do chat como uma AÇÃO por WebSocket em ws://127.0.0.1:21213
   · aqui o jogo recebe a ação, põe numa fila e executa uma por vez na Sobrevivência (só jogando: pausado, no menu ou
     fora da Sobrevivência a fila espera). Mostra na tela quem mandou o quê e o que aconteceu (#svl-feed) e o top 3
   · ações de atrapalhar (zumbis, corredores, brutamontes, horda, noite, clima, raio, alarme, lanterna, pente vazio,
     fome, sede, arranhão, tontura, clarão, lentidão, tremor) e de ajudar (curar, munição, suprimentos, limpar, escudo)
   · a tabela presente → ação fica no config.json do conector (o painel em http://127.0.0.1:21213 edita e simula)
   · cooperativo: só quem hospeda (ou jogo solo) executa; convidado ignora
   · console: live [on|off|info] · live <ação> [n] (testa sem live) · live_fila (limpa a fila) */
const SVTK={on:true,ws:null,ok:false,tmo:0,back:2,q:[],gap:0,feed:null,top:new Map(),tt:0,usr:'',err:'',fx:{tonto:0,lento:0,clarao:0,tremor:0,escudo:0},seq:0};
const SVTK_PORT=21213, SVTK_MAXQ=60;
try{ if(localStorage.getItem('bdm_live')==='0') SVTK.on=false; }catch(e){}
function svlOk(){ return CUR==='surv'&&G.state==='playing'&&NET.mode!=='client'; }
function svlN(n,a){ n=Math.round(+n||a.def||1); return clamp(n,1,a.max||1); }
/* zumbis em volta caçando (o anel do Z9 com limite do total vivo, para não derrubar o quadro) */
function svlRing(n,r0,r1,set){ let made=0; for(let t=0;made<n&&t<n*14;t++){ if(svAlive()>=SVP.MAX+40) break;
    const a=Math.random()*6.283, r=r0+Math.random()*(r1-r0), x=P.pos.x+Math.cos(a)*r, z=P.pos.z+Math.sin(a)*r;
    if(!walkable(Math.floor(x/S),Math.floor(z/S))) continue; const q=svSpawnFrom({x,z}); if(!q) continue; if(set) try{ set(q); }catch(e){} if(!SVDEVX.inv&&!SVTK.fx.escudo) svAlert(q); made++; }
  return made; }
function svlFast(q){ q.svB=q.speed||1.4; q.svR0=false; q.svFast=true; q.svRun=svZRunRef()*rand(0.97,1.02); q.runner=true; }
function svlBrute(n){ const fk=CHEAT.forceKind; CHEAT.forceKind='brute'; try{ return svlRing(n,14,24); } finally{ CHEAT.forceKind=fk; } }
function svlGun(){ const s=Wp.inv[Wp.cur]; return s&&!Wp.knifeOut&&WEAPONS[s.id]?s:null; }
function svlAlarm(){ let b=null, bd=70; try{ for(const A of SVZM.alarms.values()){ if(A.st!=='armed') continue; const d=Math.hypot(A.x-P.pos.x,A.z-P.pos.z); if(d<bd){ bd=d; b=A; } } }catch(e){}
  if(b&&svZAlarmTrigger(b,'live')) return 'um alarme de carro disparou a '+Math.round(bd)+' m';
  svNoise(P.pos.x,P.pos.z,70); try{ Snd.ui('deny'); }catch(e){} return 'um barulhão atraiu os zumbis'; }
/* lado: 'mal' atrapalha, 'bem' ajuda. f devolve o texto do que aconteceu (ou false se não deu) */
const SVTKA={
  zumbis:{n:'Zumbis',lado:'mal',def:3,max:30,d:'n zumbis aparecem em volta (12–28 m) e vêm atrás de você',f:n=>{ const m=svlRing(n,12,28); return m?m+(m>1?' zumbis apareceram':' zumbi apareceu'):false; }},
  corredor:{n:'Corredores',lado:'mal',def:1,max:8,d:'zumbis corredores (rápidos como você correndo)',f:n=>{ const m=svlRing(n,18,30,svlFast); return m?m+(m>1?' corredores vindo!':' corredor vindo!'):false; }},
  brutamonte:{n:'Brutamonte',lado:'mal',def:1,max:4,d:'zumbi grandão, lento e resistente',f:n=>{ const m=svlBrute(n); return m?(m>1?m+' brutamontes':'um brutamonte')+' apareceu':false; }},
  horda:{n:'Horda',lado:'mal',def:20,max:70,d:'uma horda em volta (22–42 m) que vem direto em você',f:n=>{ const m=svlRing(n,22,42); svNoise(P.pos.x,P.pos.z,60); try{ shake(0.35); }catch(e){} return m?'HORDA de '+m+' zumbis!':false; }},
  cerco:{n:'Cerco',lado:'mal',def:8,max:24,d:'zumbis nascem bem perto, num círculo à sua volta (7–11 m)',f:n=>{ const m=svlRing(n,7,11); return m?'cercado por '+m+' zumbis':false; }},
  noite:{n:'Noite',lado:'mal',d:'vira meia-noite na hora',f:()=>{ SVDN.h=23.5; return 'caiu a noite'; }},
  neblina:{n:'Neblina',lado:'mal',d:'neblina fechada',f:()=>{ SVCL.auto=false; return svClSet('neblina')&&'neblina fechou'; }},
  chuva:{n:'Chuva',lado:'mal',d:'começa a chover',f:()=>{ SVCL.auto=false; return svClSet('chuva')&&'começou a chover'; }},
  tempestade:{n:'Tempestade',lado:'mal',d:'tempestade com raios',f:()=>{ SVCL.auto=false; if(!svClSet('tempestade')) return false; try{ svClLightning(); }catch(e){} return 'TEMPESTADE'; }},
  raio:{n:'Raio',lado:'mal',d:'um relâmpago com trovão',f:()=>{ svClLightning(); try{ shake(0.25); }catch(e){} return 'caiu um raio'; }},
  alarme:{n:'Alarme',lado:'mal',d:'dispara o alarme de carro mais perto (ou um barulho alto onde você está)',f:svlAlarm},
  lanterna:{n:'Lanterna',lado:'mal',d:'apaga a lanterna e gasta 30% da bateria',f:()=>{ FL.bat=Math.max(0,FL.bat-0.3); if(FL.on) toggleFlash(false); try{ hudBat(); }catch(e){} return 'a lanterna apagou'; }},
  descarregar:{n:'Pente vazio',lado:'mal',d:'esvazia o pente da arma de fogo na mão',f:()=>{ const s=svlGun(); if(!s||!s.mag) return false; s.mag=0; try{ hudAmmo(); }catch(e){} try{ Snd.ui('deny'); }catch(e){} return 'o pente ficou vazio'; }},
  fome:{n:'Fome',lado:'mal',def:15,max:60,d:'tira n pontos de fome',f:n=>{ svNeedAdd('fome',-n); return 'fome −'+n; }},
  sede:{n:'Sede',lado:'mal',def:15,max:60,d:'tira n pontos de sede',f:n=>{ svNeedAdd('sede',-n); return 'sede −'+n; }},
  arranhao:{n:'Arranhão',lado:'mal',d:'um arranhão que sangra (precisa de bandagem)',f:()=>{ SVW.wounds.push('arr'); try{ svWoundHud(); Snd.hurt(); }catch(e){} try{ shake(0.3); }catch(e){} return 'levou um arranhão'; }},
  tontura:{n:'Tontura',lado:'mal',def:12,max:40,d:'a tela gira e embaça por n segundos',f:n=>{ SVTK.fx.tonto=Math.max(SVTK.fx.tonto,n); return 'tontura por '+n+' s'; }},
  clarao:{n:'Clarão',lado:'mal',def:3,max:8,d:'tela branca por n segundos, como uma granada de luz',f:n=>{ SVTK.fx.clarao=Math.max(SVTK.fx.clarao,n); try{ Snd.boom(); }catch(e){} return 'clarão!'; }},
  lento:{n:'Pernas pesadas',lado:'mal',def:20,max:60,d:'anda/corre 45% mais devagar por n segundos',f:n=>{ SVTK.fx.lento=Math.max(SVTK.fx.lento,n); return 'lento por '+n+' s'; }},
  tremor:{n:'Terremoto',lado:'mal',def:4,max:12,d:'a tela treme por n segundos',f:n=>{ SVTK.fx.tremor=Math.max(SVTK.fx.tremor,n); return 'terremoto'; }},
  curar:{n:'Curar',lado:'bem',d:'vida, fome e sede cheias, sem ferimentos',f:()=>{ try{ svNeedAdd('fome',100); svNeedAdd('sede',100); }catch(e){} try{ SVW.wounds.length=0; svWoundHud(); }catch(e){} P.hp=P.maxHp; return 'curado'; }},
  municao:{n:'Munição',lado:'bem',d:'uma pilha de munição para cada arma que você carrega',f:()=>{ const cals=new Set(Wp.inv.map(s=>SVCAL[s.id]).filter(Boolean)); for(const it of SVB.items) if(it.id==='w'&&SVCAL[it.w]) cals.add(SVCAL[it.w]);
    if(!cals.size) return false; for(const c of cals) svStackIn(SVB.items,{id:'m:'+c,q:SVSTKM[c]||30}); try{ svAmmoSync(); }catch(e){} if(SVI.open) svInvDraw(); return 'ganhou munição'; }},
  suprimentos:{n:'Suprimentos',lado:'bem',d:'caixa na sua frente com comida, água e curativo',f:()=>{ const pick=(L,k)=>L.sort(()=>Math.random()-0.5).slice(0,k);
    const it=[...pick(SVDEVBOX.comida.f(),3),...pick(SVDEVBOX.remedios.f(),1)].map(o=>Object.assign(o,{q:Math.min(o.q,2)})); svDevCrate(it,'Caixa da live'); return 'caixa de suprimentos'; }},
  limpar:{n:'Limpar',lado:'bem',def:25,max:60,d:'mata os zumbis acordados num raio de n metros',f:n=>{ let k=0; for(const z of zombies.slice()){ if(z.dead||z.svIdle) continue; if(Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z)<n){ removeZombie(z); k++; } } return k?k+' zumbis sumiram':false; }},
  escudo:{n:'Escudo',lado:'bem',def:20,max:60,d:'zumbis não te veem por n segundos',f:n=>{ SVTK.fx.escudo=Math.max(SVTK.fx.escudo,n); for(const z of zombies){ if(!z.dead){ z.svIdle=true; z.svW=null; z.svInv=null; } } return 'invisível por '+n+' s'; }},
  dia:{n:'Dia',lado:'bem',d:'vira meio-dia e o tempo abre',f:()=>{ SVDN.h=12; SVCL.auto=false; try{ svClSet('limpo'); }catch(e){} return 'amanheceu'; }}};
/* efeitos com tempo */
{ const a0=svAlert; svAlert=function(z){ if(CUR==='surv'&&SVTK.fx.escudo>0) return; return a0.apply(this,arguments); }; }
{ const s0=v9SpeedK; v9SpeedK=function(){ const r=s0.apply(this,arguments); return CUR==='surv'&&SVTK.fx.lento>0?r*0.55:r; }; }
function svlFxFrame(dt){ const F=SVTK.fx, cv=renderer&&renderer.domElement; if(!cv) return; const run=G.state==='playing';
  for(const k in F) if(F[k]>0&&run) F[k]=Math.max(0,F[k]-dt);
  if(F.escudo>0&&run) for(const z of zombies){ if(!z.dead&&!z.svIdle&&z.state==='inside'){ z.svIdle=true; z.svW=null; z.svInv=null; } }
  if(F.tremor>0&&run) try{ shake(0.22); }catch(e){}
  const on=CUR==='surv'&&(F.tonto>0||F.clarao>0);
  if(on){ const k=Math.min(1,F.tonto/2), t=G.t; cv.style.filter=F.tonto>0?`blur(${(1.6*k).toFixed(2)}px) saturate(${(1+0.6*k).toFixed(2)}) hue-rotate(${(Math.sin(t*0.7)*28*k).toFixed(1)}deg)`:'';
    cv.style.transform=F.tonto>0?`rotate(${(Math.sin(t*1.3)*3.2*k).toFixed(2)}deg) scale(${(1.06+Math.sin(t*0.9)*0.02*k).toFixed(3)})`:''; SVTK._css=1; }
  else if(SVTK._css){ cv.style.filter=''; cv.style.transform=''; SVTK._css=0; }
  const fl=$('#svl-flash'); if(fl){ const o=CUR==='surv'&&F.clarao>0?Math.min(1,F.clarao/0.8):0; if(fl._o!==o){ fl._o=o; fl.style.opacity=o.toFixed(2); } } }
/* ---------------- interface: feed de quem mandou o quê, top 3 e o ponto de conexão ---------------- */
function svlUi(){ if(SVTK.feed) return; const st=document.createElement('style'); st.textContent=`
#svl-box{position:fixed;left:14px;top:236px;width:330px;z-index:60;pointer-events:none;font:600 14px/1.25 system-ui,Segoe UI,sans-serif;color:#fff;display:flex;flex-direction:column;gap:6px}
#svl-box .svl-it{display:flex;gap:8px;align-items:center;background:linear-gradient(90deg,rgba(12,12,16,.86),rgba(12,12,16,.55));border-left:4px solid #ff2d55;border-radius:8px;padding:7px 10px;animation:svlIn .35s cubic-bezier(.2,1.4,.4,1);text-shadow:0 1px 2px #000}
#svl-box .svl-it.bem{border-left-color:#3ddc84}
#svl-box .svl-it.out{transition:opacity .5s,transform .5s;opacity:0;transform:translateX(-40px)}
#svl-box .svl-it img{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:none;background:#333}
#svl-box .svl-u{color:#ffd166}#svl-box .svl-r{display:block;font-weight:800;font-size:15px;color:#ff6b81}#svl-box .bem .svl-r{color:#7dffb2}
#svl-big{position:fixed;left:50%;top:22%;transform:translate(-50%,-50%);z-index:61;pointer-events:none;text-align:center;font:900 46px/1.05 system-ui,Segoe UI,sans-serif;color:#fff;text-shadow:0 3px 0 #000,0 0 24px #ff2d55;opacity:0;transition:opacity .3s}
#svl-big small{display:block;font-size:22px;color:#ffd166;font-weight:800}
#svl-top{position:fixed;left:14px;top:198px;z-index:60;pointer-events:none;font:700 12px system-ui,Segoe UI,sans-serif;color:#fff;background:rgba(12,12,16,.7);border-radius:8px;padding:5px 9px;text-shadow:0 1px 2px #000;max-width:330px}
#svl-top b{color:#ff2d55}#svl-top .on{color:#3ddc84}#svl-top .off{color:#999}
#svl-flash{position:fixed;inset:0;background:#fff;z-index:59;pointer-events:none;opacity:0}
@keyframes svlIn{from{opacity:0;transform:translateX(-60px) scale(.9)}to{opacity:1;transform:none}}`; document.head.appendChild(st);
  const mk=(id)=>{ const d=document.createElement('div'); d.id=id; document.body.appendChild(d); return d; };
  SVTK.feed=mk('svl-box'); SVTK.big=mk('svl-big'); SVTK.topEl=mk('svl-top'); mk('svl-flash'); }
function svlEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function svlShow(ev,txt,lado){ svlUi(); const d=document.createElement('div'); d.className='svl-it '+(lado||'mal');
  const foto=/^https:\/\//.test(ev.foto||'')?`<img src="${svlEsc(ev.foto)}" referrerpolicy="no-referrer" onerror="this.remove()">`:'';
  const qtd=ev.qtd>1?' ×'+ev.qtd:''; const como=ev.presente?`mandou <b>${svlEsc(ev.presente)}${qtd}</b>`:svlEsc(ev.como||'mandou');
  d.innerHTML=`${foto}<div><span class="svl-u">${svlEsc(ev.quem||'Alguém')}</span> ${como}<span class="svl-r">${svlEsc(txt)}</span></div>`;
  SVTK.feed.appendChild(d); while(SVTK.feed.children.length>6) SVTK.feed.firstChild.remove();
  setTimeout(()=>{ d.classList.add('out'); setTimeout(()=>d.remove(),520); },ev.big?9000:6500);
  if(ev.big){ SVTK.big.innerHTML=`${svlEsc(txt)}<small>${svlEsc(ev.quem||'')}${ev.presente?' · '+svlEsc(ev.presente)+qtd:''}</small>`; SVTK.big.style.opacity=1; clearTimeout(SVTK._bt); SVTK._bt=setTimeout(()=>SVTK.big.style.opacity=0,3200); }
  try{ Snd.ui(lado==='bem'?'buy':'tick'); }catch(e){} }
function svlTopDraw(){ svlUi(); const L=[...SVTK.top.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3);
  const st=SVTK.ok?`<span class="on">● LIVE</span>${SVTK.usr?' @'+svlEsc(SVTK.usr):''}`:(SVTK.ws&&SVTK.ws.readyState===1?`<span class="off">● conector ok · TikTok desconectado</span>`:`<span class="off">● conector fechado</span>`);
  const fila=SVTK.q.length?` · fila ${SVTK.q.length}`:'';
  SVTK.topEl.innerHTML=st+fila+(L.length?'<br>'+L.map(([n,v],i)=>`<b>${i+1}º</b> ${svlEsc(n)} ${v}💎`).join(' · '):'');
  SVTK.topEl.style.display=CUR==='surv'&&(G.state==='playing'||G.state==='paused')&&(SVTK.ok||SVTK.q.length||(SVTK.ws&&SVTK.ws.readyState===1))?'':'none'; }
/* ---------------- fila: uma ação por vez, com folga entre elas ---------------- */
function svlPush(ev){ if(NET.mode==='client') return; const a=SVTKA[ev.acao]; if(!a){ console.warn('[live] ação desconhecida',ev.acao); return; }
  if(SVTK.q.length>=SVTK_MAXQ) SVTK.q.shift(); SVTK.q.push(ev);
  if(ev.quem&&ev.diamantes>0) SVTK.top.set(ev.quem,(SVTK.top.get(ev.quem)||0)+ev.diamantes); svlTopDraw(); }
function svlRun(ev){ const a=SVTKA[ev.acao]; let r; try{ r=a.f(svlN(ev.n,a)); }catch(e){ console.warn('[live]',ev.acao,e); r=false; }
  svlShow(ev,r||a.n+' (não deu agora)',a.lado); svlSend({t:'feito',id:ev.id,acao:ev.acao,ok:!!r,txt:r||''}); }
v9On('always',dt=>{ if(CUR!=='surv'){ if(SVTK._css) svlFxFrame(dt); return; } svlFxFrame(dt);
  if(SVTK.q.length&&svlOk()){ SVTK.gap-=dt; if(SVTK.gap<=0){ const ev=SVTK.q.shift(); svlRun(ev); SVTK.gap=ev.big?2.2:1.1; svlTopDraw(); } }
  SVTK.tt-=dt; if(SVTK.tt<=0){ SVTK.tt=1; svlTopDraw(); } });
v9On('reset',()=>{ for(const k in SVTK.fx) SVTK.fx[k]=0; });
/* ---------------- conexão com o conector local ---------------- */
function svlSend(o){ try{ if(SVTK.ws&&SVTK.ws.readyState===1) SVTK.ws.send(JSON.stringify(o)); }catch(e){} }
function svlActs(){ return Object.entries(SVTKA).map(([k,a])=>({k,n:a.n,d:a.d,lado:a.lado,def:a.def||1,max:a.max||1})); }
function svlConnect(){ if(!SVTK.on||SVTK.ws) return; let ws; try{ ws=new WebSocket('ws://127.0.0.1:'+SVTK_PORT+'/jogo'); }catch(e){ return; } SVTK.ws=ws;
  ws.onopen=()=>{ SVTK.back=2; svlSend({t:'ola',quem:'jogo',v:1,acoes:svlActs()}); };
  ws.onmessage=m=>{ let o; try{ o=JSON.parse(m.data); }catch(e){ return; }
    if(o.t==='acao') svlPush({id:o.id||++SVTK.seq,acao:String(o.acao||''),n:o.n,quem:String(o.quem||'').slice(0,40),foto:o.foto,presente:o.presente?String(o.presente).slice(0,40):'',qtd:+o.qtd||1,diamantes:+o.diamantes||0,como:o.como?String(o.como).slice(0,60):'',big:!!o.big});
    else if(o.t==='estado'){ const was=SVTK.ok; SVTK.ok=!!o.conectado; SVTK.usr=o.usuario||''; SVTK.err=o.erro||''; if(SVTK.ok&&!was&&CUR==='surv') toast('Live conectada'+(SVTK.usr?': @'+SVTK.usr:'')); svlTopDraw(); }
    else if(o.t==='zerar_top'){ SVTK.top.clear(); svlTopDraw(); } };
  ws.onclose=()=>{ SVTK.ws=null; SVTK.ok=false; SVTK.back=Math.min(15,SVTK.back*1.6); svlTopDraw(); };
  ws.onerror=()=>{}; }
/* tenta conectar sozinho (com espera crescente até 15 s) enquanto a live está ligada */
setInterval(()=>{ if(!SVTK.on||SVTK.ws) return; SVTK.tmo-=1; if(SVTK.tmo<=0){ SVTK.tmo=SVTK.back; svlConnect(); } },1000);
CMDS.live={d:'live [on|off|info] · live <ação> [n] · modo live do TikTok (conector local em 127.0.0.1:'+SVTK_PORT+'); sem argumento lista as ações',f:a=>{ const k=String(a[0]||'').toLowerCase();
  if(k==='on'||k==='off'){ SVTK.on=k==='on'; try{ localStorage.setItem('bdm_live',SVTK.on?'1':'0'); }catch(e){} if(!SVTK.on&&SVTK.ws) try{ SVTK.ws.close(); }catch(e){} SVTK.tmo=0; cprint('modo live: '+(SVTK.on?'ligado (procurando o conector)':'desligado')); return; }
  if(k==='info'){ cprint(`modo live ${SVTK.on?'ligado':'desligado'} · conector ${SVTK.ws&&SVTK.ws.readyState===1?'conectado':'não encontrado'} · TikTok ${SVTK.ok?'@'+SVTK.usr:'desconectado'}${SVTK.err?' ('+SVTK.err+')':''} · fila ${SVTK.q.length}`); return; }
  if(SVTKA[k]){ if(CUR!=='surv'){ cprint('Entre na Sobrevivência primeiro.','err'); return; } svlPush({id:++SVTK.seq,acao:k,n:a[1],quem:'Teste',como:'testou',qtd:1,big:k==='horda'}); cprint('na fila: '+SVTKA[k].n); return; }
  cprint('AÇÕES DA LIVE (live <ação> [n] testa):','warn'); for(const [id,x] of Object.entries(SVTKA)) cprint(`  ${id}  —  ${x.lado==='bem'?'[ajuda] ':''}${x.d}${x.max>1?' (padrão '+(x.def||1)+', até '+x.max+')':''}`); }};
CMDS.live_fila={d:'live_fila · limpa a fila de ações da live',f:()=>{ const n=SVTK.q.length; SVTK.q.length=0; svlTopDraw(); cprint(n+' ações tiradas da fila'); }};
