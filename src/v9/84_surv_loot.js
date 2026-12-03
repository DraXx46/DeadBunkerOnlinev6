/* ================= v9 · SOBREVIVÊNCIA · ETAPA 3: SAQUE, MOCHILA E MUNIÇÃO CONTADA =================
   · cada prédio ganha móveis para revistar conforme o tipo (geladeira e armários nas casas, prateleiras no mercado,
     armário de remédios no hospital, vitrine e munição na loja de armas, caixas militares na base, porta-malas nos carros);
     o lugar dos móveis sai da semente da cidade, o que tem dentro é sorteado na primeira vez que o jogador revista
   · revistar: E abre o inventário (89_surv_inv) e os itens do móvel vão aparecendo um por vez (faz um pouco de barulho)
   · mochila por espaços (estilo Arc Raiders): bolsos 6, mochilas achadas na cidade 12/18/24; cada espaço guarda uma pilha
   · munição contada por calibre, dentro da mochila: a reserva das armas é a munição que você carrega daquele calibre
   · armas achadas vêm com o pente pela metade; ficam na mochila e vão para a mão no painel (2 armas na mão, como sempre)
   · comida, bebida (usadas pelo 85_surv_needs), bandagem, kit médico, analgésico e pilhas da lanterna; sem vida voltando sozinha
   · zumbis às vezes deixam alguma coisa no chão
   · Tab (ou I) abre a mochila em qualquer lugar (o outro lado mostra o chão: o que largar fica ali)
   · limpeza do modo: sem cartas, sem painel de objetivo, sem pontos e drax na tela */

/* ---------------- itens ---------------- */
const SVCAL={m1911:'p9',mp40:'p9',thompson:'p9',ppsh:'p9',python:'p357',db:'c12',trench:'c12',stg44:'r556',bar:'r556',kar98k:'r762',garand:'r762',mg42:'r762',ptrs:'b50'};
const SVAM={p9:{n:'Munição 9 mm',kg:0.012},p357:{n:'Munição .357',kg:0.016},c12:{n:'Cartuchos calibre 12',kg:0.04},r556:{n:'Munição 5,56',kg:0.012},r762:{n:'Munição 7,62',kg:0.025},b50:{n:'Munição .50',kg:0.12}};
const SVWKG={m1911:0.9,python:1.2,mp40:2.2,thompson:2.6,ppsh:2.8,db:3.4,trench:3.6,stg44:3.6,bar:6.5,kar98k:4,garand:4.1,mg42:9.5,ptrs:13};
// cat: comida · bebida · med · util · pack (mochila) · mun · arma.  use: {t: segundos, v: verbo, f: efeito}
const SVIT={
  feijao:{n:'Feijão em lata',cat:'comida',kg:0.45,d:'Mata bem a fome.',use:{t:3,v:'Comendo',f:()=>svNeedAdd('fome',30)}},
  sardinha:{n:'Sardinha em lata',cat:'comida',kg:0.15,d:'Pequena, mas segura a fome.',use:{t:2.5,v:'Comendo',f:()=>svNeedAdd('fome',18)}},
  biscoito:{n:'Pacote de biscoito',cat:'comida',kg:0.2,d:'Leve e fácil de carregar.',use:{t:2,v:'Comendo',f:()=>svNeedAdd('fome',12)}},
  chocolate:{n:'Barra de chocolate',cat:'comida',kg:0.1,d:'Um pouco de energia.',use:{t:1.5,v:'Comendo',f:()=>svNeedAdd('fome',9)}},
  maca:{n:'Maçã',cat:'comida',kg:0.2,d:'Mata um pouco da fome e da sede.',use:{t:2,v:'Comendo',f:()=>{ svNeedAdd('fome',8); svNeedAdd('sede',5); }}},
  racao:{n:'Ração militar',cat:'comida',kg:0.6,d:'Refeição completa do exército.',use:{t:4,v:'Comendo',f:()=>{ svNeedAdd('fome',50); svNeedAdd('sede',8); }}},
  agua:{n:'Garrafa d\'água',cat:'bebida',kg:0.55,d:'Mata bem a sede.',use:{t:2.5,v:'Bebendo',f:()=>svNeedAdd('sede',40),snd:'gulp'}},
  refri:{n:'Lata de refrigerante',cat:'bebida',kg:0.36,d:'Mata a sede e dá um pouco de energia.',use:{t:2,v:'Bebendo',f:()=>{ svNeedAdd('sede',22); svNeedAdd('fome',3); },snd:'gulp'}},
  suco:{n:'Caixinha de suco',cat:'bebida',kg:0.25,d:'Mata um pouco da sede.',use:{t:1.6,v:'Bebendo',f:()=>{ svNeedAdd('sede',18); svNeedAdd('fome',3); },snd:'gulp'}},
  cerveja:{n:'Lata de cerveja',cat:'bebida',kg:0.36,d:'Mata pouco a sede.',use:{t:2,v:'Bebendo',f:()=>svNeedAdd('sede',12),snd:'gulp'}},
  bandagem:{n:'Bandagem',cat:'med',kg:0.05,d:'+20 de vida.',use:{t:2.5,v:'Enfaixando',f:()=>svHeal(20)}},
  kit:{n:'Kit de primeiros socorros',cat:'med',kg:0.6,d:'+60 de vida.',use:{t:5,v:'Fazendo curativo',f:()=>svHeal(60)}},
  analgesico:{n:'Analgésico',cat:'med',kg:0.03,d:'+35 de vida aos poucos (25 s).',use:{t:1.4,v:'Tomando',f:()=>{ SVU.hot+=35; SVU.hotT=25; }}},
  pilhas:{n:'Pilhas',cat:'util',kg:0.05,d:'+50% de carga na lanterna.',use:{t:1.8,v:'Trocando as pilhas',f:()=>{ try{ FL.bat=Math.min(1,FL.bat+0.5); hudBat(); }catch(e){} }}},
  m_escolar:{n:'Mochila escolar',cat:'pack',kg:0.8,slots:12,d:'12 espaços.'},
  m_trilha:{n:'Mochila de trilha',cat:'pack',kg:1.2,slots:18,d:'18 espaços.'},
  m_militar:{n:'Mochila militar',cat:'pack',kg:1.6,slots:24,d:'24 espaços.'}
};
const SVCATC={comida:['#c8a24a','◒'],bebida:['#5a9ad8','◖'],med:['#d85a4a','✚'],util:['#8ac86a','◆'],pack:['#b08a5a','▣'],mun:['#b8b4a8','▮'],arma:['#e8dcc0','╾']};
function svItN(it){ if(it.id[0]==='w') return WEAPONS[it.w]?WEAPONS[it.w].name:'Arma'; if(it.id.startsWith('m:')) return SVAM[it.id.slice(2)].n; return (SVIT[it.id]||{n:it.id}).n; }
function svItCat(it){ return it.id==='w'?'arma':it.id.startsWith('m:')?'mun':(SVIT[it.id]||{}).cat||'util'; }
function svItKg(it){ if(it.id==='w') return SVWKG[it.w]||3; if(it.id.startsWith('m:')) return SVAM[it.id.slice(2)].kg*it.q; return (SVIT[it.id]||{kg:0.2}).kg*(it.q||1); }
function svItD(it){ if(it.id==='w'){ const W=WEAPONS[it.w]; const c=SVCAL[it.w]; return `${W.pellets?'Espingarda':W.auto?'Automática':'Semiautomática'} · pente ${it.mag}/${W.mag} · usa ${c?SVAM[c].n.replace('Munição ','').replace('Cartuchos ',''):'—'}`; }
  if(it.id.startsWith('m:')){ const c=it.id.slice(2); const ws=Object.keys(SVCAL).filter(k=>SVCAL[k]===c&&WEAPONS[k]).map(k=>WEAPONS[k].name); return 'Serve em: '+ws.join(', '); }
  return (SVIT[it.id]||{}).d||''; }
const svKgS=v=>(v>0&&v<0.1?v.toFixed(2):(Math.round(v*10)/10).toFixed(1)).replace('.',',');

/* ---------------- móveis e o que pode ter dentro ---------------- */
// m: [largura, altura, fundo, cor, altura do chão] · r: [mín, máx] sorteios · t: tempo para revistar · L: [item, peso, qmín, qmáx]
const SVLT={
  geladeira:{n:'Geladeira',m:[0.75,1.8,0.7,0xd4d4cc],r:[0,3],t:1.2,L:[['agua',4],['refri',3],['suco',3],['maca',3],['cerveja',1],['chocolate',1]]},
  armario_coz:{n:'Armário da cozinha',m:[1.5,0.9,0.6,0x6a4a30],r:[0,3],t:1.6,L:[['feijao',4],['sardinha',3],['biscoito',4],['chocolate',1],['agua',1]]},
  guarda_roupa:{n:'Guarda-roupa',m:[1.3,2.0,0.55,0x5a3e28],r:[0,2],t:2,L:[['m_escolar',1.2],['pilhas',2],['bandagem',1.5],['w:m1911',0.35],['m:p9',1,5,12],['w:db',0.15],['m:c12',0.4,3,6]]},
  comoda:{n:'Cômoda',m:[1.0,0.85,0.5,0x7a5a3a],r:[0,2],t:1.4,L:[['pilhas',2],['analgesico',1],['bandagem',1.5],['chocolate',1],['m:p9',0.6,4,10]]},
  banheiro:{n:'Armário do banheiro',m:[0.6,0.7,0.22,0xe0e0dc,1.1],r:[0,2],t:1,L:[['bandagem',3],['analgesico',2.5],['kit',0.4]]},
  prateleira:{n:'Prateleira',m:[1.8,1.8,0.45,0x7a7e82],r:[0,3],t:1.4,L:[['biscoito',3],['chocolate',3],['refri',2],['agua',2],['pilhas',2],['m_escolar',0.4]]},
  balcao:{n:'Balcão',m:[1.6,1.0,0.6,0x5e4a3a],r:[0,2],t:1.4,L:[['chocolate',2],['pilhas',2],['refri',1],['analgesico',1],['m:p9',0.3,4,8]]},
  geladeira_bar:{n:'Geladeira de bebidas',m:[0.9,1.9,0.65,0xa02a22],r:[1,4],t:1,L:[['refri',4],['agua',3],['cerveja',3],['suco',2]]},
  mesa:{n:'Mesa',m:[1.3,0.75,0.7,0x6e5236],r:[0,2],t:1.2,L:[['chocolate',2],['biscoito',1],['analgesico',1],['pilhas',2],['m:p9',0.3,4,8]]},
  arquivo:{n:'Arquivo',m:[0.5,1.3,0.6,0x6a6e72],r:[0,1],t:1.2,L:[['pilhas',1],['analgesico',0.6],['bandagem',0.6]]},
  armario_pol:{n:'Armário da polícia',m:[0.9,1.9,0.5,0x4a5468],r:[1,3],t:2,L:[['m:p9',4,8,20],['m:c12',2,4,10],['bandagem',2],['w:m1911',1],['w:trench',0.5],['pilhas',1],['kit',0.4]]},
  arsenal_pol:{n:'Arsenal da delegacia',m:[1.6,1.9,0.5,0x2e3440],r:[2,4],t:3,L:[['w:trench',2],['w:thompson',1.5],['w:mp40',1.5],['w:m1911',2],['m:p9',4,15,30],['m:c12',3,6,14]]},
  armario_bomb:{n:'Armário dos bombeiros',m:[0.9,1.9,0.5,0xa03a2a],r:[1,3],t:2,L:[['kit',2],['bandagem',3],['agua',2],['m_trilha',0.6],['pilhas',1]]},
  armario_med:{n:'Armário de remédios',m:[0.9,1.8,0.45,0xe8eae6],r:[1,3],t:1.6,L:[['bandagem',4],['kit',1.5],['analgesico',3]]},
  prateleira_merc:{n:'Prateleira do mercado',m:[1.9,1.7,0.6,0xb8b2a2],r:[1,4],t:1.2,L:[['feijao',3],['sardinha',3],['biscoito',3],['chocolate',2],['agua',3],['refri',2],['suco',2],['maca',2],['pilhas',1]]},
  prateleira_farm:{n:'Prateleira da farmácia',m:[1.8,1.8,0.45,0xd8e0d8],r:[1,4],t:1.2,L:[['bandagem',3],['analgesico',4],['kit',1],['agua',1]]},
  vitrine:{n:'Vitrine de armas',m:[1.5,1.0,0.6,0x4a5a60],r:[1,2],t:2.4,L:[['w:python',1.5],['w:m1911',2],['w:db',1.5],['w:kar98k',1.5],['w:garand',1],['w:trench',1]]},
  prateleira_mun:{n:'Prateleira de munição',m:[1.8,1.9,0.5,0x5a4a34],r:[2,4],t:1.6,L:[['m:p9',3,10,30],['m:p357',2,6,18],['m:c12',3,6,16],['m:r762',2,5,20],['m_trilha',0.4]]},
  armario_esc:{n:'Armário da escola',m:[0.5,1.8,0.5,0x5a7a9a],r:[0,2],t:1.2,L:[['biscoito',2],['chocolate',2],['suco',2],['m_escolar',2.5]]},
  bancada:{n:'Bancada',m:[1.8,0.95,0.7,0x5a5a56],r:[0,2],t:1.6,L:[['pilhas',2],['bandagem',1],['agua',1]]},
  caixa_ferr:{n:'Caixa de ferramentas',m:[0.6,0.35,0.3,0xb02a20],r:[0,1],t:1.2,L:[['pilhas',2],['bandagem',1]]},
  caixote:{n:'Caixote',m:[1.0,1.0,1.0,0x8a6a42],r:[0,3],t:2,L:[['feijao',2],['sardinha',2],['agua',2],['pilhas',1],['m_trilha',0.5]]},
  armario_mil:{n:'Armário militar',m:[0.9,1.9,0.5,0x4e5a3a],r:[1,3],t:2,L:[['racao',3],['agua',2],['bandagem',2],['kit',1],['m_militar',0.7],['m:r556',2,15,30]]},
  caixa_mil:{n:'Caixa militar',m:[1.1,0.5,0.6,0x4a5232],r:[1,3],t:2.2,L:[['m:r556',4,20,45],['m:r762',2,15,30],['m:p9',2,15,30],['racao',2],['kit',1],['w:stg44',0.7],['w:bar',0.3]]},
  arsenal_mil:{n:'Arsenal do exército',m:[1.8,1.6,0.6,0x3a4030],r:[2,4],t:3,L:[['w:stg44',2],['w:bar',1],['w:mg42',0.4],['w:ptrs',0.2],['w:ppsh',0.6],['m:r556',4,30,60],['m:r762',2,25,50],['m:b50',0.4,3,8]]},
  porta_malas:{n:'Carro abandonado',r:[0,3],t:2,L:[['agua',2],['biscoito',1],['refri',1],['kit',0.5],['bandagem',1],['m_trilha',0.4],['w:db',0.2],['m:c12',0.5,2,6],['pilhas',1]]},
  cacamba:{n:'Caçamba do caminhão',r:[1,3],t:2.4,L:[['m:r556',4,15,35],['racao',3],['agua',2],['kit',1],['m_militar',0.5],['w:stg44',0.4]]},
  zumbi:{n:'Pertences no chão',m:[0.45,0.22,0.35,0x3a3022],r:[1,1],t:0,L:[['biscoito',2],['chocolate',2],['bandagem',2],['m:p9',2,2,6],['pilhas',1.5],['analgesico',1],['agua',1]]},
  chao:{n:'Chão',m:[0.5,0.25,0.4,0x2e2a24],r:[0,0],t:0,L:[]}
};
// o que vai em cada tipo de prédio: [móvel, mín, máx]
const SVFUR={
  casa:[['geladeira',1,1],['armario_coz',1,2],['guarda_roupa',1,1],['comoda',0,1],['banheiro',0,1]],
  loja:[['prateleira',2,3],['balcao',1,1]], bar:[['geladeira_bar',1,2],['balcao',1,1],['armario_coz',0,1]],
  escritorio:[['mesa',1,3],['arquivo',1,2]], delegacia:[['arsenal_pol',1,1],['armario_pol',2,3],['mesa',1,2],['arquivo',1,1]],
  bombeiros:[['armario_bomb',2,3],['geladeira',1,1],['armario_med',1,1]], hospital:[['armario_med',5,8],['mesa',1,2],['geladeira',0,1]],
  mercado:[['prateleira_merc',8,13],['geladeira_bar',2,3],['balcao',1,1]], farmacia:[['prateleira_farm',3,5],['balcao',1,1]],
  armas:[['vitrine',2,3],['prateleira_mun',2,3],['balcao',1,1]], igreja:[['armario_coz',1,1],['comoda',0,1]],
  escola:[['armario_esc',3,6],['mesa',1,3]], posto:[['prateleira',1,2],['geladeira_bar',1,1],['balcao',1,1]],
  oficina:[['bancada',1,2],['caixa_ferr',1,1]], armazem:[['caixote',3,7]],
  quartel:[['armario_mil',2,4],['caixa_mil',0,1]], arsenal:[['arsenal_mil',2,3],['caixa_mil',2,3]],
  hangar:[['caixa_mil',2,3],['caixote',1,3]], comando:[['armario_mil',1,2],['mesa',1,2],['caixa_mil',1,2]]
};
const SVC={list:[],byChunk:new Map(),near:null,piles:[],searchT:0,nearT:0};
const SVB={items:[],pack:null};   // mochila (pack = id da mochila vestida)
const SVU={it:null,t:0,dur:0,hot:0,hotT:0};   // uso de item em andamento + cura aos poucos
const svCK=(u,v)=>Math.floor(u/SV.CK)+','+Math.floor(v/SV.CK);
function svcAdd(c){ SVC.list.push(c); const k=svCK(c.u,c.v); let a=SVC.byChunk.get(k); if(!a) SVC.byChunk.set(k,a=[]); a.push(c); return c; }

/* posições (da semente da cidade; o conteúdo é sorteado na hora de revistar) */
function svcPlace(){ SVC.list=[]; SVC.byChunk=new Map(); SVC.near=null; const W=SV.CW, H=SV.CH, R=svRng((SV.seed*131+7)>>>0), ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  const id=(u,v)=>v*W+u, wallAt=(u,v)=>u>=0&&v>=0&&u<W&&v<H&&(SV.SK[id(u,v)]===SVS.wall||SV.SK[id(u,v)]===SVS.win);
  const wx=u=>(u+SV.OX)*S+S/2, wz=v=>v*S+S/2;
  // casas com cômodos (81): cada cômodo tem os móveis dele; os outros prédios usam a lista do tipo (SVFUR)
  const ROOMPLAN={cozinha:[['geladeira',1,1],['armario_coz',1,2]],quarto:[['guarda_roupa',1,1],['comoda',1,1]],banheiro:[['banheiro',1,1]],sala:[['estante',0,1],['comoda',0,1]]};
  for(const b of SV.bld){ const plan=SVFUR[b.type]; if(!plan||b.hplan) continue;   /* B5: casa com planta nova monta os próprios móveis */ const [du0,dv0]=b.door||[-99,-99];
    const cands=(x0,z0,x1,z1)=>{ const cand=[]; for(let v=z0;v<=z1;v++) for(let u=x0;u<=x1;u++){ const k=id(u,v); if(SV.SK[k]!==SVS.none||SV.BI[k]!==b.n) continue; if(Math.abs(u-du0)+Math.abs(v-dv0)<=2) continue;
        if((wallAt(u-1,v)&&wallAt(u+1,v))||(wallAt(u,v-1)&&wallAt(u,v+1))) continue;   // passagem numa parede: não tapa
        const dirs=[[0,-1],[0,1],[-1,0],[1,0]].filter(([a,c])=>wallAt(u+a,v+c)); if(!dirs.length) continue;
        const [a,c]=dirs[Math.floor(R()*dirs.length)]; if(SV.SK[id(u-a,v-c)]!==SVS.none) continue; cand.push([u,v,a,c]); }
      for(let i=cand.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [cand[i],cand[j]]=[cand[j],cand[i]]; } return cand; };
    const used=[]; const put=(plan2,cand,room)=>{ for(const [type,mn,mx] of plan2){ const n=ri(mn,mx); for(let k=0;k<n;k++){ let pick=null;
        for(let i=0;i<cand.length;i++){ const [u,v]=cand[i]; if(used.some(([x,z])=>Math.abs(x-u)<=1&&Math.abs(z-v)<=1)) continue; pick=cand.splice(i,1)[0]; break; }
        if(!pick||!SVLT[type]) break; const [u,v,a,c]=pick; used.push([u,v]); const T=SVLT[type], dd=T.m[2], off=S/2-dd/2-0.03;
        svcAdd({type,u,v,b:b.n,room,x:wx(u)+a*off,z:wz(v)+c*off,ry:a?Math.PI/2:0,ix:wx(u)-a*0.15,iz:wz(v)-c*0.15,items:null,seen:false}); } } };
    if(b.rooms) for(const r of b.rooms) put(ROOMPLAN[r.t]||[],cands(r.x0,r.z0,r.x1,r.z1),r.t);
    else put(plan,cands(b.x0+1,b.z0+1,b.x1-1,b.z1-1),null); }
  // carros (porta-malas) e caminhões do exército (caçamba): sem móvel desenhado, o ponto fica ao lado do veículo
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=id(u,v); if(SV.SK[k]!==SVS.car) continue; const along=SV.WD[k]===1, kn=along?k+1:k+W;
    if(along?(u+1>=W||SV.SK[kn]!==SVS.car):(v+1>=H||SV.SK[kn]!==SVS.car)) continue; const mil=SV.BI[k]===-3;
    const cx=along?wx(u)+S/2:wx(u), cz=along?wz(v):wz(v)+S/2; let ix=cx, iz=cz;
    for(const s of [1,-1]){ const su=along?u:u+s, sv=along?v+s:v; if(su<0||sv<0||su>=W||sv>=H||SV.SK[id(su,sv)]) continue; if(along) iz=cz+s*1.25; else ix=cx+s*1.25; break; }
    if(ix===cx&&iz===cz) continue; svcAdd({type:mil?'cacamba':'porta_malas',u,v,b:-1,x:cx,z:cz,ry:0,ix,iz,items:null,seen:false}); }
  return SVC.list.length; }
{ const g0=svGen; svGen=function(){ const r=g0.apply(this,arguments); try{ svcPlace(); }catch(e){ console.warn('[Bunker] sobrevivência: móveis',e); } return r; }; }
// sorteio do conteúdo
function svRoll(type,R){ const T=SVLT[type]; if(!T) return []; R=R||Math.random; const out=[]; const n=T.r[0]+Math.floor(R()*(T.r[1]-T.r[0]+1)); const tot=T.L.reduce((s,e)=>s+e[1],0);
  for(let i=0;i<n;i++){ let x=R()*tot, e=T.L[0]; for(const q of T.L){ x-=q[1]; if(x<=0){ e=q; break; } }
    const key=e[0];
    if(key.startsWith('w:')){ const w=key.slice(2); if(!WEAPONS[w]) continue; const mg=WEAPONS[w].mag; out.push({id:'w',w,mag:Math.floor(mg*(0.2+R()*0.6))}); }
    else if(key.startsWith('m:')){ const q=e[2]+Math.floor(R()*((e[3]||e[2])-e[2]+1)); svStackIn(out,{id:key,q}); }
    else svStackIn(out,{id:key,q:1}); }
  return out; }
function svStackIn(list,it){ if(list===SVB.items){ const put=svBagAdd(it); const rest=(it.q||1)-put; if(rest>0){ const p=svPileAt(P.pos.x,P.pos.z); svStackIn(p.items,Object.assign({},it,{q:rest})); toast('Mochila cheia: o resto ficou no chão.'); } return it; }
  if(it.id!=='w'&&SVIT[it.id]?.cat!=='pack'){ const o=list.find(q=>q.id===it.id); if(o){ o.q+=it.q; return o; } } list.push(it); return it; }

/* ---------------- desenho dos móveis (junto com os pedaços da cidade) ---------------- */
const SVCM={mat:null};
{ const bc0=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc0.apply(this,arguments); try{ svcMeshChunk(g,ci,cj); }catch(e){ console.warn('[Bunker] sobrevivência: móveis (desenho)',e); } return g; }; }
function svcMeshChunk(g,ci,cj){ const L=SVC.byChunk.get(ci+','+cj); if(!L||!L.length) return; const M=svMats(); if(!SVCM.mat) SVCM.mat=svLam({color:0xffffff});
  const body=[], seam=[];
  for(const c of L){ const T=SVLT[c.type]; if(c.nd||!T.m||(T.model&&typeof svPhOk==='function'&&svPhOk(T.model))) continue;   /* com modelo 3D (95), o móvel é desenhado lá */ const [w,h,d,col,y0]=T.m, y=(y0||0)+h/2; body.push([c.x,y,c.z,w,h,d,c.ry,col]);
    const dk=new THREE.Color(col).multiplyScalar(0.55).getHex(); const fa=c.ry?1:0, fx=c.ry?(c.ix>c.x?1:-1):0, fz=c.ry?0:(c.iz>c.z?1:-1);
    seam.push([c.x+fx*(d/2+0.012),y+(h>1.2?0.05:0),c.z+fz*(d/2+0.012),w>1.1?0.035:w*0.9,h>1.2?h*0.86:0.04,0.02,c.ry,dk]); }
  svInst(M.box,SVCM.mat,body,g); svInst(M.box,SVCM.mat,seam,g); }

/* ---------------- montes no chão (largados ou deixados por zumbis) ---------------- */
function svPileAt(x,z,type){ let p=SVC.piles.find(q=>Math.hypot(q.x-x,q.z-z)<1.2&&q.items.length<24); if(p) return p;
  const T=SVLT[type||'chao']; p={type:type||'chao',pile:true,x,z,ix:x,iz:z,ry:Math.random()*6,items:[],seen:true};
  const m=new THREE.Mesh(new THREE.BoxGeometry(T.m[0],T.m[1],T.m[2]),svLam({color:T.m[3]})); m.position.set(x,T.m[1]/2,z); m.rotation.y=p.ry; MAPG.surv.add(m); p.mesh=m;
  SVC.piles.push(p); return p; }
function svPileClean(){ for(const p of SVC.piles.slice()) if(!p.items.length&&p!==SVI.cont){ if(p.mesh){ MAPG.surv.remove(p.mesh); p.mesh.geometry.dispose(); } SVC.piles.splice(SVC.piles.indexOf(p),1); } }
v9On('kill',(x,z,kind)=>{ if(CUR!=='surv'||Math.random()>0.2) return; const it=svRoll('zumbi'); if(!it.length) return; const p=svPileAt(x+rand(-0.3,0.3),z+rand(-0.3,0.3),'zumbi'); for(const q of it) svStackIn(p.items,q); });

/* ---------------- mochila (espaços) ----------------
   SVB.items é a lista do que está na mochila; cada item tem it.s = o espaço que ocupa (0..svSlots()-1). Uma pilha por espaço,
   com limite por item (svStk). svBagAdd junta nas pilhas que têm folga e depois ocupa espaços livres; o que não couber devolve. */
const SVSTKM={p9:60,p357:36,c12:30,r556:90,r762:60,b50:10};
function svStk(it){ if(it.id==='w'||(it.fill!=null&&it.fill<1)) return 1; if(it.id.startsWith('m:')) return SVSTKM[it.id.slice(2)]||60; const D=SVIT[it.id]||{};
  if(D.st) return D.st; return D.cat==='pack'||D.cat==='melee'?1:D.cat==='comida'||D.cat==='bebida'?3:D.cat==='med'?(it.id==='kit'?2:5):D.cat==='mat'?10:5; }
function svSlots(){ return SVB.pack&&SVIT[SVB.pack]?SVIT[SVB.pack].slots:6; }
function svCap(){ return svSlots(); }
function svBagKg(){ return 0; }
function svFreeSlot(){ const used=new Set(SVB.items.map(i=>i.s)); for(let k=0;k<svSlots();k++) if(!used.has(k)) return k; return -1; }
function svSame(a,b){ return a.id===b.id&&a.id!=='w'&&svStk(a)>1&&(a.fill??1)===(b.fill??1); }
// quantas unidades de "it" cabem
function svFits(it){ const q=it.q||1, mx=svStk(it); let room=0; if(mx>1) for(const o of SVB.items) if(o.id===it.id&&(o.fill??1)===(it.fill??1)) room+=Math.max(0,mx-(o.q||1));
  const used=new Set(SVB.items.map(i=>i.s)); for(let k=0;k<svSlots();k++) if(!used.has(k)) room+=mx; return Math.min(q,room); }
// põe na mochila (num espaço preferido, se der); devolve quantas unidades entraram
function svBagAdd(it,slot){ let q=it.q||1, put=0; const mx=svStk(it);
  if(mx>1) for(const o of SVB.items){ if(q<=0) break; if(o.id!==it.id||(o.fill??1)!==(it.fill??1)) continue; const f=Math.min(q,mx-(o.q||1)); if(f>0){ o.q=(o.q||1)+f; q-=f; put+=f; } }
  while(q>0){ let k=slot!=null&&slot>=0&&slot<svSlots()&&!SVB.items.some(o=>o.s===slot)?slot:svFreeSlot(); slot=null; if(k<0) break;
    const n=Math.min(q,mx); const o=Object.assign({},it,{q:n,s:k}); SVB.items.push(o); q-=n; put+=n; }
  return put; }
function svAmmo(c){ return SVB.items.reduce((a,q)=>a+(q.id==='m:'+c?q.q:0),0); }
function svAmmoTake(c,n){ for(const it of SVB.items.filter(q=>q.id==='m:'+c).sort((a,b)=>a.q-b.q)){ if(n<=0) break; const k=Math.min(n,it.q); it.q-=k; n-=k; } SVB.items=SVB.items.filter(q=>!(q.id.startsWith('m:')&&q.q<=0)); }
function svBagReset(){ SVB.items=[]; SVB.pack=null; SVB.melee=null; SVU.it=null; SVU.t=0; SVU.hot=0; SVU.hotT=0; }   // começa sem nada
function svHeal(n){ P.hp=Math.min(P.maxHp,P.hp+n); try{ Snd.puGet(); }catch(e){} }
// a reserva de cada arma é a munição do calibre dela na mochila (o recarregar tira dali)
function svAmmoSync(){ let ch=false;
  for(const s of Wp.inv){ const c=SVCAL[s.id]; if(!c) continue;
    if(s._svR!=null&&s.reserve<s._svR){ svAmmoTake(c,s._svR-s.reserve); ch=true; }
    const a=svAmmo(c); if(s.reserve!==a){ s.reserve=a; ch=true; } s._svR=a; }
  if(ch){ try{ hudAmmo(); }catch(e){} if(SVI.open) svInvDraw(); } }

/* ---------------- revistar (um só "interact" que segue o móvel mais perto) ---------------- */
function svcNearFrame(){ if(CUR!=='surv'||G.state!=='playing'||!SVC.list){ SVC.near=null; return; } const px=P.pos.x, pz=P.pos.z, fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
  const pu=Math.floor(px/S)-SV.OX, pv=Math.floor(pz/S); let best=null, bs=1e9;
  const test=c=>{ const dx=c.ix-px, dz=c.iz-pz, d=Math.hypot(dx,dz); if(d>1.7) return; const dot=(dx*fx+dz*fz)/(d||1); if(d>0.7&&dot<0.25) return; const s=d-dot*0.6; if(s<bs){ bs=s; best=c; } };
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const L=SVC.byChunk.get((Math.floor(pu/SV.CK)+a)+','+(Math.floor(pv/SV.CK)+b)); if(L) for(const c of L) test(c); }
  for(const p of SVC.piles) if(p.items.length) test(p);
  if(best!==SVC.near) SVC.searchT=0; SVC.near=best; }
const SVCI={get x(){ return SVC.near?SVC.near.ix:-1e6; }, get z(){ return SVC.near?SVC.near.iz:-1e6; }, r:1.8,
  enabled:()=>CUR==='surv'&&!!SVC.near&&!SVI.open&&!SVU.it,
  hold:false,
  text:()=>{ const c=SVC.near; if(!c) return ''; const n=SVLT[c.type].n; if(!c.seen) return `${PRESS} para revistar: ${n}`;
    const k=c.items.length; return `${PRESS} para abrir: ${n} · ${k?k+(k>1?' itens':' item'):'vazio'}`; },
  use:()=>{ if(SVC.near) svcSearch(SVC.near); } };
interacts.push(SVCI);
// abrir: na primeira vez sorteia o conteúdo e marca tudo como "a revelar" (o inventário mostra um por vez)
function svcSearch(c){ if(!c.items){ c.items=svRoll(c.type); for(const it of c.items) it.rv=0; try{ svNoise(c.x,c.z,7); }catch(e){} try{ Snd.place(); }catch(e){} }
  c.seen=true; svInvOpen(c); }
function svcReset(){ for(const c of SVC.list){ c.items=null; c.seen=false; } for(const p of SVC.piles){ p.items.length=0; } svPileClean(); SVC.near=null; SVC.searchT=0; }
v9On('frame',dt=>{ if(CUR!=='surv') return; if(!IN.use) SVC.searchT=0;
  SVC.nearT-=dt; if(SVC.nearT<=0){ SVC.nearT=0.08; try{ svcNearFrame(); }catch(e){} }
  try{ svAmmoSync(); svUseFrame(dt); }catch(e){ console.warn('[Bunker] sobrevivência: mochila',e); } });

/* ---------------- usar item (o tempo passa; a arma abaixa) ---------------- */
function svUseStart(it){ const D=SVIT[it.id]; if(!D||!D.use||SVU.it||P.down) return; SVU.it=it; SVU.t=0; SVU.dur=D.use.t; SVU.label=D.use.v+' · '+D.n; try{ D.use.snd==='gulp'?Snd.gulp():Snd.ui('tick'); }catch(e){} if(SVI.open) svInvDraw(); }
function svUseFrame(dt){ if(SVU.hotT>0){ const k=Math.min(SVU.hotT,dt); const per=SVU.hot/SVU.hotT*k; P.hp=Math.min(P.maxHp,P.hp+per); SVU.hot-=per; SVU.hotT-=k; }
  if(!SVU.it) return; if(P.down||G.state==='over'){ SVU.it=null; return; } SVU.t+=dt; Wp.swapT=Math.max(Wp.swapT,0.2); Wp.reloading=false;
  if(SVU.t>=SVU.dur){ const it=SVU.it; SVU.it=null; const D=SVIT[it.id]; const i=SVB.items.indexOf(it); if(i>=0){ it.q=(it.q||1)-1; if(it.q<=0) SVB.items.splice(i,1); try{ D.use.f(it); }catch(e){ console.warn(e); } }
    if(SVI.open) svInvDraw(); }
  else if(SVI.open){ const b=SVI.el&&SVI.el.querySelector('.sv-use i'); if(b) b.style.width=Math.round(SVU.t/SVU.dur*100)+'%'; } }
{ const b0=busy; busy=function(){ return b0.apply(this,arguments)||(CUR==='surv'&&!!SVU.it); }; }
// sem vida voltando sozinha na cidade (a fome e a sede do 85 dão uma regeneração lenta quando estão boas)
{ const r0=v9RegenK; v9RegenK=function(){ if(CUR==='surv') return typeof svRegenK==='function'?svRegenK():0; return r0.apply(this,arguments); }; }
{ const r1=v9RegenDelay; v9RegenDelay=function(){ if(CUR==='surv') return 8; return r1.apply(this,arguments); }; }
// usando item, anda devagar
{ const s0=v9SpeedK; v9SpeedK=function(){ let k=s0.apply(this,arguments); if(CUR==='surv'){ if(SVU.it) k*=0.55; } return k; }; }

/* ---------------- armas: da mochila para a mão e de volta ---------------- */
/* estado da arma (cond 0–1, kn = já conferida) acompanha a arma da mochila para a mão e de volta */
function svWX(a,b){ if(a){ if(a.cond!=null) b.cond=a.cond; if(a.kn) b.kn=1; } return b; }
function svEquip(it){ if(!WEAPONS[it.w]) return; const s=svWX(it,{id:it.w,lvl:0,mag:it.mag|0,reserve:0}); const i=SVB.items.indexOf(it);
  if(Wp.inv.length<v9Slots()){ if(i>=0) SVB.items.splice(i,1); Wp.inv.push(s); Wp.cur=Wp.inv.length-1; }
  else { const old=Wp.inv[Wp.cur]; const back=svWX(old,{id:'w',w:old.id,mag:old.mag|0,q:1}); if(i>=0){ back.s=it.s; SVB.items[i]=back; } else svStackIn(SVB.items,back); Wp.inv[Wp.cur]=s; }
  Wp.knifeOut=false; Wp.kAct=null; Wp.reloading=false; Wp.swapT=0.45; setGunModel(); svAmmoSync(); hudAmmo(); try{ Snd.place(); }catch(e){} }
function svStow(i){ if(Wp.inv.length<2){ toast('Você precisa ficar com pelo menos uma arma na mão.',{bad:true}); return; } const s=Wp.inv[i]; if(!s) return; const it=svWX(s,{id:'w',w:s.id,mag:s.mag|0});
  if(svFits(it)<1){ const p=svPileAt(P.pos.x,P.pos.z); p.items.push(it); toast('A mochila está cheia: a arma ficou no chão.'); } else svBagAdd(it);
  Wp.inv.splice(i,1); Wp.cur=Math.min(Wp.cur,Wp.inv.length-1); Wp.reloading=false; Wp.swapT=0.45; setGunModel(); hudAmmo(); }
// H (largar arma) na cidade: guarda na mochila em vez de jogar no chão (no chão a munição ficaria duplicada)
{ const dw0=dropWeapon; dropWeapon=function(){ if(CUR!=='surv') return dw0.apply(this,arguments); if(G.state!=='playing'||P.down||busy()||Wp.knifeOut) return; svStow(Wp.cur); }; }

/* o painel (inventário estilo Arc Raiders, arrastar e soltar, revelar um por vez) fica no 89_surv_inv.js */

/* ---------------- começo da campanha ---------------- */
{ const b0=svBegin; svBegin=function(){ svcReset(); svBagReset(); Wp.inv=[]; Wp.cur=0; const r=b0.apply(this,arguments); for(const s of Wp.inv){ s._svR=null; } svAmmoSync();
    try{ P.maxHp=maxHp(); P.hp=P.maxHp; }catch(e){}   // o Sargento entra depois do início da partida: começa com a vida cheia dele (sem regeneração, ficaria em 100)
    return r; }; }
{ const go=gameOver; gameOver=function(){ if(CUR==='surv'){ svInvClose(true); SVU.it=null; } return go.apply(this,arguments); }; }
{ const sm=setMap; setMap=function(k){ if(k!=='surv'&&SVI.open) svInvClose(true); return sm.apply(this,arguments); }; }

/* ---------------- limpeza: o que é do modo rodadas não aparece na cidade ---------------- */
v9Css(`body.svmode #mission,body.svmode #pts,body.svmode #dx,body.svmode #roundc,body.svmode #cardhud,body.svmode #threat{display:none!important}`);
{ const oc=offerCards; offerCards=function(){ if(CUR==='surv') return; return oc.apply(this,arguments); }; }
v9On('always',()=>{ const on=CUR==='surv'&&(G.state==='playing'||G.state==='paused'); if(document.body.classList.contains('svmode')!==on) document.body.classList.toggle('svmode',on);
  const h=document.getElementById('svhint'); if(h){ if(on&&!h._sv){ h._sv=1; h.textContent='M · mapa   I · mochila'; } if(!on&&h.style.display!=='none') h.style.display='none'; } });   // a dica não fica por cima da tela de morte

/* ---------------- console ---------------- */
CMDS.sv_item={cheat:1,d:'sv_item <id> [qtd] · põe um item na mochila (ids: '+Object.keys(SVIT).join(', ')+', m:p9 m:c12…, w:<arma>)',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } const id=String(a[0]||''), q=Math.max(1,parseInt(a[1])||1);
  if(id.startsWith('w:')){ const w=id.slice(2); if(!WEAPONS[w]){ cprint('arma desconhecida','err'); return; } svStackIn(SVB.items,{id:'w',w,mag:WEAPONS[w].mag,q:1}); }
  else if(id.startsWith('m:')){ if(!SVAM[id.slice(2)]){ cprint('calibres: '+Object.keys(SVAM).join(', '),'err'); return; } svStackIn(SVB.items,{id,q}); }
  else if(SVIT[id]) svStackIn(SVB.items,{id,q}); else { cprint('ids: '+Object.keys(SVIT).join(', '),'err'); return; } cprint('na mochila: '+id+' ×'+q); }};
CMDS.sv_mochila={d:'sv_mochila · lista o que está na mochila e quantos móveis há na cidade',f:()=>{ cprint(`${SVB.items.length}/${svSlots()} espaços · `+SVB.items.map(it=>svItN(it)+(it.q>1?' ×'+it.q:'')).join(', ')); cprint(`móveis: ${SVC.list.length} (revistados ${SVC.list.filter(c=>c.seen).length}) · montes no chão: ${SVC.piles.length}`); }};
