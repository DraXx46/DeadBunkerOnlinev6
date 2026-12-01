/* ================= v9 · SOBREVIVÊNCIA · COMANDOS DE DESENVOLVEDOR =================
   · na Sobrevivência jogando sozinho (offline), os comandos de trapaça não pedem login de administrador
     (os de moeda paga continuam bloqueados). "dev" liga tudo e mostra a lista
   · hora, velocidade do relógio, bancada na frente, ferramentas, kit completo, matar zumbis por perto, imortal, fome e sede cheias
   · "give" na Sobrevivência também aceita itens: give bancada · give ferramentas · give kit · give <id do item> [qtd] */
function svDevOk(){ return CUR==='surv'&&!NET.mode; }
{ const rc=runCommand; runCommand=function(line){ const s=String(line||''); const lib=svDevOk()&&!/\brubis?\b|\bdrax\b/i.test(s); const was=SOC.admin; if(lib) SOC.admin=true;
    try{ return rc.apply(this,arguments); } finally{ if(lib) SOC.admin=was; } }; }
function svDevNeed(){ if(CUR!=='surv'){ cprint('Entre na Sobrevivência primeiro (menu ou comando sobrevivencia).','err'); return false; } return true; }
function svDevGive(id,q,extra){ const o=Object.assign({id,q:q||1},extra||{}); if(typeof SVMEL!=='undefined'&&SVMEL[id]&&o.dur==null) o.dur=SVMEL[id].dur; if(SVIT[id]&&SVIT[id].dur!=null&&o.dur==null) o.dur=SVIT[id].dur;
  const put=svBagAdd(o); if(put<(o.q||1)){ svPileAt(P.pos.x,P.pos.z).items.push(Object.assign({},o,{q:(o.q||1)-put})); return false; } return true; }
const SVDEV_TOOLS=['martelo','marreta','gazua','pe_de_cabra','machado','facao','faca','taco'];
function svDevTools(){ let chao=false; for(const id of SVDEV_TOOLS) if(SVIT[id]&&!svDevGive(id,1)) chao=true; return chao; }
function svDevBench(){ try{ svBenchPlace(); return true; }catch(e){ cprint('Não deu para pôr a bancada aqui: '+e.message,'err'); return false; } }
function svDevKit(){ SVB.pack='m_militar'; let chao=false;
  const L=[['sucata',20],['molas',10],['pecas',8],['pano',12],['trapos',10],['fita',6],['madeira',10],['pregos',40],['cano',3],
    ['agua',3],['racao',2],['kit',2],['bandagem',5],['martelo',1],['marreta',1],['machado',1],['gazua',1]];
  for(const [id,q] of L) if(SVIT[id]&&!svDevGive(id,q)) chao=true;
  for(const w of ['m1911','trench']) if(WEAPONS[w]){ svStackIn(SVB.items,{id:'w',w,mag:WEAPONS[w].mag,q:1,cond:1,kn:1}); }
  for(const [c,q] of [['p9',60],['c12',30]]) if(SVAM[c]) svDevGive('m:'+c,q);
  try{ svAmmoSync(); }catch(e){} if(SVI.open) svInvDraw(); return chao; }
CMDS.dev={d:'dev · na Sobrevivência offline: liga os comandos de teste (sv_cheats 1) e mostra a lista',f:()=>{ if(!svDevNeed()) return; if(NET.mode){ cprint('Só jogando sozinho.','err'); return; }
  CHEAT.on=true; try{ hudCheat(); }catch(e){} cprint('Comandos de teste ligados (sv_cheats 1). Na Sobrevivência:','warn');
  const L=['hora <0-24> · muda a hora','sv_tempo <x> · relógio x vezes mais rápido (1 = normal)','sv_bancada · põe uma bancada na sua frente','sv_ferramentas · martelo, marreta, gazua, pé de cabra, machado, facão, faca e taco',
    'sv_kit · mochila militar com materiais, comida, remédio, martelo, marreta, machado, gazua, pistola, escopeta e munição','give bancada · give ferramentas · give kit · give <item> [qtd]','sv_item <id> [qtd] · qualquer item (sv_item sem nada lista os ids)',
    'sv_deus · imortal liga/desliga','sv_saciar · fome e sede cheias, sem ferimentos','sv_matar · mata os zumbis por perto','sv_ir <lugar> · vai até um lugar da cidade','sv_revelar · revela o mapa','sv_construir · material de construção'];
  for(const k of ['sv_carro','sv_demolir','sv_telhado','sv_arvore','sv_salvar','sv_continuar','sv_apagar_save','sv_zumbis','sv_perfil','sv_horda','sv_alarme','sv_gerador','sv_silenciador','sv_lamparina']) if(CMDS[k]) L.push(k+' · '+CMDS[k].d.replace(/^\S+\s*·\s*/,''));
  for(const s of L) cprint('  '+s); cprint('(help sv_ mostra todos)','dim'); }};
CMDS.hora={cheat:1,d:'hora <0-24> · muda a hora na Sobrevivência (sem valor: mostra)',f:a=>{ if(!svDevNeed()) return; CMDS.sv_hora.f(a); }};
CMDS.sv_tempo={cheat:1,d:'sv_tempo <x> · o relógio da Sobrevivência anda x vezes mais rápido (1 = normal, 0 = parado)',f:a=>{ if(!svDevNeed()) return; if(SVDN._rate0==null) SVDN._rate0=SVDN.rate;
  if(a[0]!=null){ const k=Math.max(0,Math.min(500,parseFloat(String(a[0]).replace(',','.'))||0)); SVDN.rate=SVDN._rate0*k; } cprint(`relógio ×${(SVDN.rate/SVDN._rate0).toFixed(1)} · 1 hora do jogo = ${SVDN.rate>0?(1/SVDN.rate).toFixed(0)+' s':'parado'}`); }};
CMDS.sv_bancada={cheat:1,d:'sv_bancada · põe uma bancada de trabalho na sua frente',f:()=>{ if(!svDevNeed()) return; if(svDevBench()) cprint('bancada colocada'); }};
CMDS.sv_ferramentas={cheat:1,d:'sv_ferramentas · todas as ferramentas e armas brancas na mochila',f:()=>{ if(!svDevNeed()) return; const chao=svDevTools(); if(SVI.open) svInvDraw(); cprint('ferramentas na mochila'+(chao?' (o que não coube ficou no chão)':'')); }};
CMDS.sv_kit={cheat:1,d:'sv_kit · mochila militar com materiais, comida, remédio, ferramentas, armas e munição',f:()=>{ if(!svDevNeed()) return; const chao=svDevKit(); cprint('kit completo na mochila'+(chao?' (o que não coube ficou no chão)':'')); }};
CMDS.sv_deus={cheat:1,d:'sv_deus · imortal liga/desliga',f:()=>{ if(!svDevNeed()) return; CHEAT.god=!CHEAT.god; cprint('imortal: '+(CHEAT.god?'ligado':'desligado')); }};
CMDS.sv_saciar={cheat:1,d:'sv_saciar · fome e sede cheias, vida cheia e sem ferimentos',f:()=>{ if(!svDevNeed()) return; try{ svNeedAdd('fome',100); svNeedAdd('sede',100); }catch(e){} try{ svCloseWound(99); svCureInf(); }catch(e){} P.hp=P.maxHp; cprint('ok'); }};
CMDS.sv_matar={cheat:1,d:'sv_matar [raio] · mata os zumbis por perto (padrão 60 m)',f:a=>{ if(!svDevNeed()) return; const r=parseFloat(a[0])||60; let n=0; for(const z of zombies.slice()){ if(z.dead) continue; if(Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z)<r){ removeZombie(z); n++; } }
  if(typeof SVP!=='undefined') SVP.pop=SVP.pop.filter(p=>Math.hypot(p.x-P.pos.x,p.z-P.pos.z)>=r); cprint(n+' zumbis removidos'); }};
/* give na Sobrevivência: itens além de armas */
{ const g0=CMDS.give.f; CMDS.give.f=function(a){ const k=String(a[0]||'').toLowerCase();
    if(CUR==='surv'&&k&&!/^(weapon_|knife_|drax|rubi)/.test(k)){ if(k==='bancada'||k==='mesa'){ if(svDevBench()) cprint('bancada colocada'); return; }
      if(k==='ferramentas'){ svDevTools(); if(SVI.open) svInvDraw(); cprint('ferramentas na mochila'); return; } if(k==='kit'){ svDevKit(); cprint('kit completo na mochila'); return; }
      return CMDS.sv_item.f(a); }
    return g0.apply(this,arguments); }; CMDS.give.d+=' · na Sobrevivência: give bancada|ferramentas|kit|<item> [qtd]'; }
