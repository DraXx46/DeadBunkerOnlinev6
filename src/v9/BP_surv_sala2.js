/* ================= v9 · BP · SALA DA SOBREVIVÊNCIA 2: JOGAR DE NOVO, SEM ESCOLHA DE PERSONAGEM, TROCAR MODO NA SALA =================
   Três problemas que um amigo do usuário achou jogando:
   1. "Jogar de novo" depois de morrer na Sobrevivência começava sangrando e com arma na mão. O botão #again foi ligado
      no index.html ao startGame ORIGINAL (o addEventListener guarda a função de antes dos módulos), então ele pulava
      todos os embrulhos da Sobrevivência: sem svStart/svBegin (ferimentos, infecção, mochila, armas, fome e sede da
      campanha anterior continuavam) e ainda abria a rodada 1 do Cerco (resetGame dá a pistola padrão).
      Agora, na Sobrevivência: solo = campanha nova no mesmo mundo (mesmo caminho do menu); anfitrião online = volta para a
      sala com o grupo (backToLobby; os convidados voltam sozinhos pelo estado do anfitrião) e a sala continua sendo da
      Sobrevivência; fora da Sobrevivência nada muda.
   2. A escolha de personagem abria na sala da Sobrevivência (só se joga com o Sargento): o beginRoomGame pula o
      pickStart e vai direto ao startRoom (o servidor não exige a escolha).
   3. Na sala (cartão do menu, com os amigos dentro), "Trocar mapa"/"Trocar mundo" saíam da sala: o grupo ficava para trás
      e só voltava digitando o código de novo. Agora o anfitrião troca o modo sem sair: "Trocar modo" abre a tela dos
      modos; Sobrevivência vira a sala atual numa sala da Sobrevivência (mundo online escolhido) e Cerco troca o mapa e a
      dificuldade da sala. Os convidados acompanham pelo estado do anfitrião (V9HS.sv e g.mp). */
const SVSL={};

/* ---------------- 1. jogar de novo ---------------- */
function svSlAgain(){
  if(NET.mode==='client') return;
  if(!NET.mode){ /* solo: campanha nova no mesmo mundo (a morte já apagou a gravação) */
    const slot=(typeof SVMW!=='undefined'&&SVMW.slot)||1, diff=(typeof SVMW!=='undefined'&&SVMW.diff)||'normal';
    try{ svMwSet(slot,false,diff,false); }catch(e){} try{ svSaveDel(); }catch(e){}
    if(typeof SVSV!=='undefined') SVSV.pend=null; SV.nextRun=null; svEnter(true); return; }
  /* anfitrião: todo mundo volta para a sala da Sobrevivência; o anfitrião aperta Iniciar quando todos estiverem prontos */
  if(typeof SVSV!=='undefined') SVSV.pend=null; SV.nextRun=null; SV.gen=false; SVCO.want=true;
  try{ if(typeof svMwGet==='function'&&SVMW.online&&svMwGet(true,SVMW.slot)) SVSV.pend=svMwGet(true,SVMW.slot); }catch(e){}
  try{ cineStop(); }catch(e){} NET.gen++; netRequest('backToLobby').catch(()=>{}); enterRoomLobby('bunker');
  try{ rmRender(); }catch(e){} toast('De volta à sala. Quando todos estiverem prontos, aperte Iniciar partida.'); }
{ const ag=document.getElementById('again'); if(ag) ag.addEventListener('click',e=>{ if(CUR!=='surv') return; e.stopImmediatePropagation(); e.preventDefault(); try{ Snd.ui('confirm'); }catch(_){} svSlAgain(); },true); }
v9On('always',()=>{ if(CUR!=='surv'||G.state!=='over') return; const ag=document.getElementById('again'); if(!ag) return;
  const t=NET.mode==='host'?'Voltar à sala com o grupo':NET.mode==='client'?'Aguardando o anfitrião':'Nova campanha';
  if(ag.textContent!==t) ag.textContent=t; });

/* ---------------- 2. sem escolha de personagem na sala da Sobrevivência ---------------- */
{ const bg=beginRoomGame; beginRoomGame=async function(){
    if(NET.mode!=='host'||!svSalaOn()) return bg.apply(this,arguments);
    const ps=NET.gr?NET.gr.peers():[]; if(!ps.every(p=>p.peer===NET.me||p.ready)){ try{ $('#lobbyStatus').textContent='Ainda há jogadores que não estão prontos.'; }catch(e){} return; }
    if(SVSL.busy) return; SVSL.busy=true;
    try{ pickApply('moreira'); }catch(e){} try{ if(PICK.on) closePick(); }catch(e){}
    try{ await netRequest('startRoom'); NET.phase='playing'; clearLobbyEnvironment(); $('#roomLobby').hidden=true; startGame(); }
    catch(e){ try{ $('#lobbyStatus').textContent=e.message; }catch(_){} toast(e.message||'Não deu para começar.',{bad:true}); }
    finally{ SVSL.busy=false; } }; }
/* se por algum motivo a escolha chegar numa sala da Sobrevivência, escolhe o Sargento sozinho e não mostra a tela */
{ const pn=pickNetMsg; pickNetMsg=function(m){ if(m&&m.type==='pickState'&&svSalaOn()&&NET.mode){ if(!SVSL.pk){ SVSL.pk=1; try{ netSendRaw({type:'pick',c:'moreira'}); }catch(e){} } return; }
    if(m&&m.type==='pickDone') SVSL.pk=0; return pn.apply(this,arguments); }; }

/* ---------------- 3. trocar o modo sem sair da sala ---------------- */
function svSlInRoom(){ return NET.mode==='host'&&G.state==='menu'&&typeof rmActive==='function'&&rmActive(); }
function svSlMode(view){ try{ Snd.ui('click'); }catch(e){} svMdOpen(view||'modes'); if(view==='worlds'){ SVMW.tab='online'; svMdDraw(); } }
/* com sala aberta a tela dos mundos fica no Online (os mundos solo saem da sala) */
{ const mo=svMdOpen; svMdOpen=function(v){ const r=mo.apply(this,arguments); if(NET.mode==='host'&&SVMW.tab!=='online'){ SVMW.tab='online'; svMdDraw(); } return r; }; }
/* Sobrevivência escolhida com a sala aberta: a sala atual vira a da Sobrevivência */
{ const ms=svMwStart; svMwStart=function(online,slot,d,diff,pub){
    if(!online||!svSlInRoom()) return ms.apply(this,arguments);
    svMwSet(slot,true,diff,pub); svMdClose();
    SVSV.pend=d||null; if(!d) try{ localStorage.removeItem(svMwKey(true,slot)); }catch(_){}
    SV.gen=false; SV.nextRun=null; SVCO.want=true;
    try{ netRequest('setPublic',{public:!!pub}).catch(()=>{}); }catch(e){}
    try{ rmRender(); }catch(e){} toast(`A sala agora é da Sobrevivência · mundo online ${slot}. Quem está nela continua.`); }; }
/* Cerco escolhido com a sala aberta: troca o mapa e a dificuldade da própria sala */
{ const pc=playChoice; playChoice=async function(k){
    if(!svSlInRoom()) return pc.apply(this,arguments);
    if(k==='x1'||k==='fun'){ try{ leaveNet(); }catch(e){} return pc.apply(this,arguments); }   /* a arena tem a sala dela */
    const diff=$('#mp-diff').value;
    SVCO.want=false; if(NET.roomMeta){ NET.roomMeta.map=k; NET.roomMeta.difficulty=diff; }
    if(CUR!==k) setMap(k); try{ resetGame(); }catch(e){} G.state='menu'; show('#menu');
    try{ rmRender(); }catch(e){} toast(`Sala trocada para ${rmMapName(k)}. Quem está nela continua.`); }; }
/* convidado: o cartão mostra o mapa que o anfitrião escolheu (o servidor guarda só o da criação) */
v9On('always',()=>{ if(!NET.mode||G.state!=='menu'||typeof rmActive!=='function'||!rmActive()) { SVSL.cur=null; return; }
  const k=(svSalaOn()?'S':'')+CUR; if(SVSL.cur===k) return; SVSL.cur=k;
  if(NET.mode==='client'&&!svSalaOn()&&NET.roomMeta&&MAPS[CUR]) NET.roomMeta.map=CUR; try{ rmRender(); }catch(e){} });
/* botões do cartão do anfitrião: trocar sem sair */
{ const rr=rmRender; rmRender=function(){ const r=rr.apply(this,arguments);
    try{ if(!rmActive()||NET.mode!=='host') return r; const d=document.getElementById('rmdock'); if(!d) return r;
      const close=['Fechar sala',()=>{ toMenu(); rmRender(); }];
      if(svSalaOn()) rmRow(d,[['Trocar mundo',()=>svSlMode('worlds')],['Trocar modo',()=>svSlMode('modes')],close]);
      else rmRow(d,[['Trocar modo',()=>svSlMode('modes')],close]);
    }catch(e){} return r; }; }

CMDS.sv_sala={d:'sv_sala · estado da sala online (modo, mundo, quem está)',f:()=>{
  if(!NET.mode){ cprint('Fora de sala.'); return; }
  cprint(`${NET.mode} · sala ${NET.code} · ${svSalaOn()?'Sobrevivência (mundo online '+SVMW.slot+')':'Cerco · '+CUR} · ${(rmPeers()||[]).map(p=>p.name+(p.ready?' ✓':'')).join(', ')}`); }};
