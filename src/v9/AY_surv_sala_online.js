/* ================= v9 · AY · SALA ONLINE DA SOBREVIVÊNCIA MOSTRA A CIDADE (NÃO O DEAD BUNKER) =================
   O servidor não conhece o mapa 'surv', então a sala da Sobrevivência é criada como 'bunker' (AB). O jogo entrava na
   cidade certa, mas tudo em volta dizia "Dead Bunker":
   · o cartão da sala no menu (70) mostrava o Dead Bunker para o anfitrião e para quem entrava;
   · ao fim da escolha de personagem, a tela de carregamento do Cerco (51) abria com o Dead Bunker e, como o mapa nunca
     virava 'bunker', ficava "Montando o mapa" na frente da cidade por até 75 s (e ninguém levava dano nesse tempo);
   · o convidado no menu nunca recebia o aviso de "sala da Sobrevivência" (o applyHost do menu do 70 não lê o estado v9).
   Agora: o convidado recebe o aviso já no menu, o cartão mostra a Sobrevivência com a foto da cidade, a tela do Cerco não
   abre numa sala da Sobrevivência e os dois lados usam o carregamento da cidade (AV). */
function svSalaOn(){ if(!NET.mode||typeof SVCO==='undefined') return false; if(CUR==='surv') return true;
  return NET.mode==='host'?!!SVCO.want:!!SVCO.lob; }

/* convidado no menu: lê o 'sv' do anfitrião (1 = sala da Sobrevivência ainda no menu) */
{ const ah=applyHost; applyHost=function(pr){ const g=pr&&pr.g;
    if(g&&typeof g==='object'&&NET.mode==='client'&&g.mp!==7&&g.v9&&typeof g.v9==='object'&&('sv' in g.v9)) try{ V9HS.set.sv(g.v9.sv); }catch(e){}
    return ah.apply(this,arguments); }; }

/* cartão da sala no menu */
{ const rr=rmRender; rmRender=function(){ const r=rr.apply(this,arguments);
    try{ if(!svSalaOn()||!rmActive()) return r; const d=document.getElementById('rmdock'); if(!d) return r;
      const df=typeof svDf==='function'?svDf().n:'Normal', ps=rmPeers(), max=(NET.roomMeta&&NET.roomMeta.maxPlayers)||4;
      d.querySelector('.rmimg').style.backgroundImage='url(img/load/cine_cidade.jpg)';
      d.querySelector('h3').textContent='Sobrevivência · cooperativo';
      d.querySelector('.rmd').textContent=(NET.mode==='host'&&typeof SVMW!=='undefined'?`Mundo online ${SVMW.slot} · `:'')+`${df} · ${ps.length}/${max} na sala`;
      if(NET.mode==='host') rmRow(d,[['Trocar mundo',()=>{ try{ leaveNet(); }catch(e){} rmRender(); try{ svMdOpen('worlds'); SVMW.tab='online'; svMdDraw(); }catch(e){} }],['Fechar sala',()=>{ toMenu(); rmRender(); }]]);
    }catch(e){} return r; }; }
/* a lista de salas abertas: a sala de quem está na Sobrevivência continua aparecendo como Dead Bunker (o servidor não
   guarda o mapa); quem entra vê o cartão certo assim que chega o primeiro estado do anfitrião */
v9On('always',()=>{ if(!NET.mode||G.state!=='menu') return; const k=svSalaOn()?1:0; if(SVCO._rmK!==k){ SVCO._rmK=k; try{ rmRender(); }catch(e){} } });

/* a tela de carregamento do Cerco não abre numa sala da Sobrevivência (o AV mostra a da cidade) */
{ const mb=mldBegin; mldBegin=function(map,why){ if(svSalaOn()&&why!=='lobby'&&why!=='join'){ return; } return mb.apply(this,arguments); }; }
v9On('always',()=>{ if(typeof MLD!=='undefined'&&MLD.on&&!MLD.started&&CUR==='surv'&&MLD.map!=='surv'&&G.state==='playing') try{ mldEnd(); }catch(e){} });

/* convidado: também passa pela tela da cidade (monta os pedaços em volta, espera modelos, aquece) */
{ const sg=startGame; startGame=function(){ if(NET.mode!=='client'||CUR!=='surv'||typeof SVLD==='undefined') return sg.apply(this,arguments);
    if(!SVLD.on) svLdShow(); const r=sg.apply(this,arguments);
    if(CUR==='surv'&&G.state==='playing'){ SVLD.started=true; SVLD.ph='chunks'; SVLD.yaw0=P.yaw; } else svLdHide(); return r; }; }
{ const tx=svLdTexts; svLdTexts=function(){ const r=tx.apply(this,arguments); if(NET.mode==='client') try{ const el=MLD.el, df=typeof svDf==='function'?svDf().n:'Normal';
      el.querySelector('.mk').textContent='MUNDO ONLINE · ENTRANDO NA SALA'; el.querySelector('.ms').textContent=`${df} · a mesma cidade e a mesma campanha do anfitrião.`; }catch(e){} return r; }; }
