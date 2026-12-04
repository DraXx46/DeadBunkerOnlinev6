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
CMDS.dev={d:'dev · na Sobrevivência offline: liga os comandos de teste (sv_cheats 1) e mostra a lista (ajuda)',f:()=>{ if(!svDevNeed()) return; if(NET.mode){ cprint('Só jogando sozinho.','err'); return; }
  CHEAT.on=true; try{ hudCheat(); }catch(e){} cprint('Comandos de teste ligados (sv_cheats 1).','warn'); CMDS.ajuda.f([]); }};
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

/* ================= comandos novos (03/12): caixas, tempo, jogador, zumbis, mundo e "ajuda" ================= */
/* caixa no chão na sua frente (um monte do 84 com o tipo caixa_dev: abre com E, aceita Shift+clique, é salva com os montes) */
SVLT.caixa_dev={n:'Caixa de suprimentos',m:[1.15,0.62,0.7,0x4a5232],r:[0,0],t:0.4,L:[]};
function svDevSpot(d){ for(const dd of [d,d-0.8,d+0.8,1.2]){ const p=frontPoint(dd); if(walkable(Math.floor(p.x/S),Math.floor(p.z/S))) return p; } return {x:P.pos.x,z:P.pos.z}; }
function svDevCrate(items,name){ const p=svDevSpot(2.2), T=SVLT.caixa_dev; const c={type:'caixa_dev',pile:true,x:p.x,z:p.z,ix:p.x,iz:p.z,ry:P.yaw,items:[],seen:true};
  const g=new THREE.Group(), body=svLam({color:T.m[3]}), dark=svLam({color:0x2c3220}), metal=svLam({color:0x9a9a92});
  const add=(w,h,dd,y,m,x,z)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,dd),m); o.position.set(x||0,y,z||0); o.castShadow=o.receiveShadow=true; g.add(o); };
  add(1.15,0.52,0.7,0.26,body); add(1.19,0.1,0.74,0.56,dark); for(const x of [-0.4,0.4]) add(0.06,0.54,0.72,0.27,dark,x); for(const x of [-0.25,0.25]) add(0.1,0.05,0.04,0.42,metal,x,0.37);
  g.position.set(p.x,0,p.z); g.rotation.y=P.yaw; MAPG.surv.add(g); c.mesh=g;
  for(const it of items) svStackIn(c.items,it); SVC.piles.push(c); try{ Snd.place(); }catch(e){}
  cprint(`${name||'caixa'} na sua frente: ${c.items.length} itens (E para abrir)`); return c; }
/* listas das caixas */
function svDevFirearms(){ return Object.keys(SVCAL).filter(w=>WEAPONS[w]); }
function svDevAmmoAll(st){ const o=[]; for(const c of Object.keys(SVAM)) for(let i=0;i<(st||2);i++) o.push({id:'m:'+c,q:SVSTKM[c]||60}); return o; }
const SVDEVBOX={
  armas:{n:'Caixa de armas',d:'todas as armas de fogo (pente cheio, estado perfeito) + 2 pilhas de cada munição + silenciador',f:()=>[...svDevFirearms().map(w=>({id:'w',w,mag:WEAPONS[w].mag,q:1,cond:1,kn:1})),...svDevAmmoAll(2),...(SVIT.silenciador?[{id:'silenciador',q:1}]:[])]},
  municao:{n:'Caixa de munição',d:'4 pilhas de cada munição',f:()=>svDevAmmoAll(4)},
  brancas:{n:'Caixa de armas brancas',d:'todas as armas brancas novas',f:()=>Object.keys(SVMEL).filter(id=>SVIT[id]).map(id=>({id,q:1,dur:SVMEL[id].dur}))},
  comida:{n:'Caixa de comida',d:'comida e bebida',f:()=>Object.keys(SVIT).filter(id=>SVIT[id].cat==='comida'||SVIT[id].cat==='bebida').map(id=>({id,q:svStk({id})}))},
  remedios:{n:'Caixa de remédios',d:'bandagens, kits e remédios',f:()=>Object.keys(SVIT).filter(id=>SVIT[id].cat==='med').map(id=>({id,q:svStk({id})}))},
  materiais:{n:'Caixa de materiais',d:'materiais de fabricação e construção',f:()=>Object.keys(SVIT).filter(id=>SVIT[id].cat==='mat').map(id=>({id,q:svStk({id})*2}))},
  ferramentas:{n:'Caixa de ferramentas',d:'ferramentas e utilidades (martelo, gazua, lamparina...)',f:()=>Object.keys(SVIT).filter(id=>/^(ferr|util)$/.test(SVIT[id].cat)&&!SVMEL[id]).map(id=>({id,q:1,...(SVIT[id].dur!=null?{dur:SVIT[id].dur}:{})}))},
  explosivos:{n:'Caixa de explosivos',d:'granadas, bombas e afins',f:()=>Object.keys(SVIT).filter(id=>SVIT[id].cat==='expl').map(id=>({id,q:svStk({id})}))},
  mochilas:{n:'Caixa de mochilas',d:'todas as mochilas',f:()=>Object.keys(SVIT).filter(id=>SVIT[id].cat==='pack').map(id=>({id,q:1}))},
  tudo:{n:'Caixa com tudo',d:'um de cada item do jogo + todas as armas e munição',f:()=>[...SVDEVBOX.armas.f(),...Object.keys(SVIT).filter(id=>id!=='silenciador').map(id=>{ const D=SVIT[id]; const o={id,q:1}; if(SVMEL[id]) o.dur=SVMEL[id].dur; else if(D.dur!=null) o.dur=D.dur; if(D.fuel!=null) o.fuel=1; return o; })]}};
CMDS.caixa_armas={cheat:1,d:'caixa_armas · caixa na sua frente com TODAS as armas de fogo, munição de todos os calibres e silenciador',f:()=>{ if(!svDevNeed()) return; svDevCrate(SVDEVBOX.armas.f(),SVDEVBOX.armas.n); }};
{ const c0=CMDS.caixa.f, d0=CMDS.caixa.d; CMDS.caixa={d:d0+' · na Sobrevivência: caixa <'+Object.keys(SVDEVBOX).join('|')+'> (caixa de suprimentos na sua frente)',f:a=>{
  const k=String(a[0]||'').toLowerCase(); if(CUR!=='surv'||G.state==='menu') return c0(a); if(!svDevOk()&&!CHEAT.on){ cprint('Só na Sobrevivência offline (ou com sv_cheats 1).','err'); return; }
  const B=SVDEVBOX[k]; if(!B){ cprint('Tipos: '+Object.entries(SVDEVBOX).map(([k,v])=>k+' ('+v.d+')').join(' · '),'err'); return; } svDevCrate(B.f(),B.n); }}; }
CMDS.municao={cheat:1,d:'municao [qtd] · munição das armas que você carrega na mochila (padrão 2 pilhas de cada)',f:a=>{ if(!svDevNeed()) return; const n=Math.max(1,parseInt(a[0])||0); const cals=new Set(Wp.inv.map(s=>SVCAL[s.id]).filter(Boolean)); for(const it of SVB.items) if(it.id==='w'&&SVCAL[it.w]) cals.add(SVCAL[it.w]);
  if(!cals.size){ cprint('Você não tem arma de fogo. Use caixa_armas.','err'); return; } for(const c of cals) svStackIn(SVB.items,{id:'m:'+c,q:a[0]?n:(SVSTKM[c]||60)*2}); try{ svAmmoSync(); }catch(e){} if(SVI.open) svInvDraw(); cprint('munição: '+[...cals].map(c=>SVAM[c].n).join(', ')); }};
CMDS.mochila_grande={cheat:1,d:'mochila_grande · veste a mochila militar (24 espaços)',f:()=>{ if(!svDevNeed()) return; SVB.pack='m_militar'; if(SVI.open) svInvDraw(); cprint('mochila militar vestida'); }};
CMDS.esvaziar={cheat:1,d:'esvaziar · joga fora tudo da mochila (não mexe nas armas na mão)',f:()=>{ if(!svDevNeed()) return; const n=SVB.items.length; SVB.items=[]; try{ svAmmoSync(); }catch(e){} if(SVI.open) svInvDraw(); cprint(n+' pilhas jogadas fora'); }};
/* tempo */
const svDevHour=(h,msg)=>()=>{ if(!svDevNeed()) return; SVDN.h=h; cprint(msg+` · dia ${SVDN.day}, ${String(Math.floor(h)).padStart(2,'0')}:${String(Math.round((h%1)*60)).padStart(2,'0')}`); };
CMDS.dia={cheat:1,d:'dia · meio-dia (12h)',f:svDevHour(12,'meio-dia')};
CMDS.noite={cheat:1,d:'noite · meia-noite (23h, zumbis mais agitados)',f:svDevHour(23,'noite')};
CMDS.amanhecer={cheat:1,d:'amanhecer · 6h, o sol nascendo',f:svDevHour(6,'amanhecer')};
CMDS.anoitecer={cheat:1,d:'anoitecer · 18h30, o pôr do sol',f:svDevHour(18.5,'anoitecer')};
CMDS.parar_tempo={cheat:1,d:'parar_tempo · congela/solta o relógio (a hora fica parada)',f:()=>{ if(!svDevNeed()) return; if(SVDN._rate0==null) SVDN._rate0=SVDN.rate; if(SVDN.rate>0){ SVDN._ratePrev=SVDN.rate; SVDN.rate=0; cprint('relógio parado'); } else { SVDN.rate=SVDN._ratePrev||SVDN._rate0; cprint('relógio andando'); } }};
CMDS.pular_dias={cheat:1,d:'pular_dias <n> · avança n dias no calendário (mesma hora)',f:a=>{ if(!svDevNeed()) return; const n=Math.max(1,parseInt(a[0])||1); SVDN.day+=n; cprint('dia '+SVDN.day); }};
/* jogador */
CMDS.curar={cheat:1,d:'curar · vida, fome, sede e fôlego cheios, sem ferimentos nem infecção',f:()=>{ if(!svDevNeed()) return; CMDS.sv_saciar.f([]); try{ SPRINT.b=1; }catch(e){} try{ P.down=0; }catch(e){} }};
CMDS.deus={cheat:1,d:'deus · imortal liga/desliga (sem dano, sem fome, sem sede, sem infecção)',f:()=>CMDS.sv_deus.f([])};
CMDS.municao_infinita={cheat:1,d:'municao_infinita · o pente nunca acaba (liga/desliga)',f:()=>{ CHEAT.ammo=CHEAT.ammo?0:1; if(CHEAT.ammo) for(const s of Wp.inv){ try{ s.mag=Math.max(s.mag,wstat(s).mag); }catch(e){} } try{ hudAmmo(); }catch(e){} cprint('munição infinita: '+(CHEAT.ammo?'ligada':'desligada')); }};
CMDS.voar={cheat:1,d:'voar · atravessa paredes e voa (Espaço sobe, Ctrl/C desce) liga/desliga · igual a noclip',f:a=>CMDS.noclip.f(a)};
const SVDEVX={inv:false,spd:1};
CMDS.invisivel={cheat:1,d:'invisivel · os zumbis não te veem nem te ouvem (liga/desliga)',f:()=>{ if(!svDevNeed()) return; SVDEVX.inv=!SVDEVX.inv; if(SVDEVX.inv) for(const z of zombies){ if(!z.dead){ z.svIdle=true; z.svW=null; z.svInv=null; } } cprint('invisível: '+(SVDEVX.inv?'ligado':'desligado')); }};
{ const a0=svAlert; svAlert=function(z){ if(CUR==='surv'&&(SVDEVX.inv||(z&&z._svCalm&&!z._svHit))) return; return a0.apply(this,arguments); }; }
{ const d0=damageZombie; damageZombie=function(z){ if(z&&z._svCalm) z._svHit=1; return d0.apply(this,arguments); }; }
v9On('frame',()=>{ if(!SVDEVX.inv||CUR!=='surv') return; for(const z of zombies){ if(!z.dead&&!z.svIdle&&z.state==='inside'){ z.svIdle=true; z.svW=null; z.svInv=null; } } });
CMDS.velocidade={cheat:1,d:'velocidade <x> · anda/corre x vezes mais rápido (1 = normal, até 6)',f:a=>{ SVDEVX.spd=clamp(parseFloat(String(a[0]||'1').replace(',','.'))||1,0.2,6); cprint('velocidade ×'+SVDEVX.spd); }};
{ const s0=v9SpeedK; v9SpeedK=function(){ const r=s0.apply(this,arguments); return CUR==='surv'&&SVDEVX.spd!==1?r*SVDEVX.spd:r; }; }
/* zumbis */
function svDevZombie(x,z,hunt){ const q=svSpawnFrom({x,z}); if(!q) return null; if(hunt&&!SVDEVX.inv) svAlert(q); else if(!hunt){ q._svCalm=1; q.svPause=true; q.svW=null; } return q; }
function svDevRing(n,r0,r1,hunt){ let made=0; for(let i=0,t=0;made<n&&t<n*12;t++){ const a=Math.random()*6.283, r=r0+Math.random()*(r1-r0), x=P.pos.x+Math.cos(a)*r, z=P.pos.z+Math.sin(a)*r;
    if(!walkable(Math.floor(x/S),Math.floor(z/S))) continue; if(svDevZombie(x,z,hunt)) made++; } return made; }
CMDS.horda={cheat:1,d:'horda [n] [distância] · uma horda (padrão 25) aparece em volta, a 15–35 m, e vem atrás de você',f:a=>{ if(!svDevNeed()) return; const n=clamp(parseInt(a[0])||25,1,80), r=clamp(parseFloat(a[1])||25,6,80);
  const m=svDevRing(n,r*0.6,r*1.4,true); try{ svNoise(P.pos.x,P.pos.z,r*2); }catch(e){} cprint(`${m} zumbis na horda`+(m<n?' (faltou espaço livre)':'')); }};
CMDS.zumbis={cheat:1,d:'zumbis [n] · n zumbis calmos (padrão 5) na sua frente: só atacam depois de levar dano (para testar golpes e armas)',f:a=>{ if(!svDevNeed()) return; const n=clamp(parseInt(a[0])||5,1,30); let m=0;
  for(let i=0,t=0;m<n&&t<n*6;t++,i++){ const p=frontPoint(5+Math.floor(i/3)*1.3), side=((i%3)-1)*1.1, x=p.x-Math.cos(P.yaw)*side, z=p.z+Math.sin(P.yaw)*side;
    if(!walkable(Math.floor(x/S),Math.floor(z/S))) continue; if(svDevZombie(x,z,false)) m++; } cprint(m+' zumbis na sua frente'); }};
CMDS.limpar={cheat:1,d:'limpar [tudo] · tira os zumbis acordados · "limpar tudo" tira também os que dormem e as hordas (cidade vazia)',f:a=>{ if(!svDevNeed()) return; let n=0; for(const z of zombies.slice()){ if(!z.dead){ removeZombie(z); n++; } }
  if(String(a[0]||'')==='tudo'){ n+=SVP.pop.length; SVP.pop=[]; try{ SVZM.hordes.length=0; }catch(e){} } cprint(n+' zumbis tirados'); }};
CMDS.congelar={cheat:1,d:'congelar · os zumbis ficam parados (liga/desliga)',f:()=>{ CHEAT.botStop=!CHEAT.botStop; cprint('zumbis congelados: '+(CHEAT.botStop?'sim':'não')); }};
/* mundo */
{ const t0=CMDS.tp.f; CMDS.tp={cheat:1,d:CMDS.tp.d+' · na Sobrevivência: tp x z (metros) · tp pin [n] (pin do mapa) · tp <lugar> (igual sv_ir)',f:a=>{ if(CUR!=='surv') return t0(a); const k=String(a[0]||'').toLowerCase();
  const go=(x,z)=>{ let gx=Math.floor(x/S), gz=Math.floor(z/S); if(!walkable(gx,gz)){ let best=null; for(let r=1;r<8&&!best;r++) for(let dz=-r;dz<=r&&!best;dz++) for(let dx=-r;dx<=r;dx++) if(walkable(gx+dx,gz+dz)){ best=[gx+dx,gz+dz]; break; } if(best){ x=best[0]*S+S/2; z=best[1]*S+S/2; } }
    if(typeof svCarExit==='function'&&typeof SVCAR!=='undefined'&&SVCAR.drive) try{ svCarExit(true); }catch(e){} P.pos.set(x,0,z); P.y=0; P.vy=0; try{ resetMotion(); }catch(e){} flowDirty=true; cprint(`em x ${x.toFixed(1)} z ${z.toFixed(1)}`); };
  if(k==='pin'){ const L=(typeof SVMP!=='undefined'&&SVMP.pins)||[]; const q=L[(parseInt(a[1])||L.length)-1]; if(!q){ cprint('Nenhum pin no mapa (abra o mapa com M e clique para marcar).','err'); return; } go(q.x,q.z); return; }
  if(a.length>=2&&!isNaN(parseFloat(a[0]))&&!isNaN(parseFloat(a[1]))){ go(parseFloat(a[0]),parseFloat(a[1])); return; }
  if(k) return CMDS.sv_ir.f(a); cprint('Use: tp x z · tp pin [n] · tp <lugar>  (você está em x '+P.pos.x.toFixed(1)+' z '+P.pos.z.toFixed(1)+')'); }}; }
CMDS.revelar={cheat:1,d:'revelar · revela o mapa inteiro',f:()=>CMDS.sv_revelar.f([])};
CMDS.carro={cheat:1,d:(CMDS.carro?CMDS.carro.d+' · ':'')+'na Sobrevivência: vai até o carro bom mais perto (carro entrar = já entra)',f:(f0=>a=>{ if(CUR==='surv') return CMDS.sv_carro.f(a); if(f0) return f0(a); })(CMDS.carro&&CMDS.carro.f)};

/* ajuda: lista organizada dos comandos da Sobrevivência */
const SVDEVHELP=[
  ['Tempo e clima',['dia','noite','amanhecer','anoitecer','hora','sv_tempo','parar_tempo','pular_dias','clima','raio']],
  ['Itens e caixas',['caixa_armas','caixa','municao','sv_kit','sv_ferramentas','sv_bancada','mochila_grande','sv_construir','sv_materiais','sv_silenciador','sv_lamparina','give','sv_item','esvaziar']],
  ['Jogador',['deus','curar','municao_infinita','voar','invisivel','velocidade','sv_fome','sv_ferir','sv_xp','sv_pontos','sv_hab','sv_peso']],
  ['Zumbis',['horda','zumbis','limpar','sv_matar','congelar','sv_horda','sv_perfil','sv_zumbis','sv_alarme','sv_gerador']],
  ['Mundo e viagem',['tp','sv_ir','pos','revelar','carro','sv_carro_consertar','sv_demolir','sv_telhado','sv_arvore','sv_desabar','sv_sobrado','sv_locais','sv_porta','sv_passos','sv_casas','sv_destruir','sv_base','sv_teto']],
  ['Campanha',['sv_salvar','sv_continuar','sv_apagar_save','sv_missoes','sv_mundos']]];
const SVDEVHD={caixa:'caixa <tipo> · caixa de suprimentos na sua frente; tipos: '+Object.keys(SVDEVBOX).join(', '),tp:'tp x z · tp pin [n] · tp <lugar> · teleporta (metros, pin do mapa ou lugar como no sv_ir)',
  give:'give <item> [qtd] · give bancada|ferramentas|kit · põe na mochila',carro:'carro [entrar] · vai até o carro bom mais perto (tanque, bateria, motor e óleo cheios)',pos:'pos · mostra sua posição (x z) e a célula'};
CMDS.ajuda={d:'ajuda [texto] · lista os comandos da Sobrevivência por grupo (ajuda <texto> procura)',f:a=>{ const q=String(a[0]||'').toLowerCase();
  if(q){ let n=0; for(const [k,c] of Object.entries(CMDS)) if(k.includes(q)||String(c.d).toLowerCase().includes(q)){ cprint(`  ${k}  —  ${String(c.d).replace(/^\S+\s*(<[^>]*>|\[[^\]]*\]|\s)*·\s*/,'')}`); n++; } if(!n) cprint('Nada encontrado.','dim'); return; }
  cprint('COMANDOS DA SOBREVIVÊNCIA (digite dev para liberar; abra o console com a tecla à esquerda do 1)','warn');
  for(const [t,L] of SVDEVHELP){ cprint('— '+t+' —','ok'); for(const k of L){ const c=CMDS[k]; if(!c) continue; const d=SVDEVHD[k]||String(c.d); const i=d.indexOf(' · ');
      if(d.startsWith(k)&&i>0) cprint('  '+d.slice(0,i)+'  —  '+d.slice(i+3)); else cprint('  '+k+'  —  '+d); } }
  cprint('ajuda <texto> procura (ex.: ajuda carro) · help lista todos os comandos do jogo','dim'); }};
CMDS.comandos={d:'comandos · igual a ajuda',f:a=>CMDS.ajuda.f(a)};
