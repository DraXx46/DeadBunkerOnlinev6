/* ================= v9 · SOBREVIVÊNCIA · ETAPA 3: SAQUE, MOCHILA E MUNIÇÃO CONTADA =================
   · cada prédio ganha móveis para revistar conforme o tipo (geladeira e armários nas casas, prateleiras no mercado,
     armário de remédios no hospital, vitrine e munição na loja de armas, caixas militares na base, porta-malas nos carros);
     o lugar dos móveis sai da semente da cidade, o que tem dentro é sorteado na primeira vez que o jogador revista
   · revistar: segurar E (faz um pouco de barulho); depois abre o painel com a mochila de um lado e o móvel do outro
   · mochila com peso: bolsos 6 kg, mochilas achadas na cidade aumentam; acima do limite anda mais devagar (até +25%)
   · munição contada por calibre, dentro da mochila: a reserva das armas é a munição que você carrega daquele calibre
   · armas achadas vêm com o pente pela metade; ficam na mochila e vão para a mão no painel (2 armas na mão, como sempre)
   · comida, bebida (usadas pelo 85_surv_needs), bandagem, kit médico, analgésico e pilhas da lanterna; sem vida voltando sozinha
   · zumbis às vezes deixam alguma coisa no chão
   · I abre a mochila em qualquer lugar (o outro lado mostra o chão: o que largar fica ali)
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
  m_escolar:{n:'Mochila escolar',cat:'pack',kg:0.8,cap:14,d:'Leva até 14 kg.'},
  m_trilha:{n:'Mochila de trilha',cat:'pack',kg:1.2,cap:20,d:'Leva até 20 kg.'},
  m_militar:{n:'Mochila militar',cat:'pack',kg:1.6,cap:28,d:'Leva até 28 kg.'}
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
  porta_malas:{n:'Porta-malas',r:[0,3],t:2,L:[['agua',2],['biscoito',1],['refri',1],['kit',0.5],['bandagem',1],['m_trilha',0.4],['w:db',0.2],['m:c12',0.5,2,6],['pilhas',1]]},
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
  for(const b of SV.bld){ const plan=SVFUR[b.type]; if(!plan) continue;
    const cand=[]; const [du0,dv0]=b.door||[-99,-99];
    for(let v=b.z0+1;v<b.z1;v++) for(let u=b.x0+1;u<b.x1;u++){ const k=id(u,v); if(SV.SK[k]!==SVS.none||SV.BI[k]!==b.n) continue; if(Math.abs(u-du0)+Math.abs(v-dv0)<=2) continue;
      const dirs=[[0,-1],[0,1],[-1,0],[1,0]].filter(([a,c])=>wallAt(u+a,v+c)); if(!dirs.length) continue;
      // não tapar passagem: a célula do outro lado (para dentro) precisa estar livre
      const [a,c]=dirs[Math.floor(R()*dirs.length)]; if(SV.SK[id(u-a,v-c)]!==SVS.none) continue; cand.push([u,v,a,c]); }
    for(let i=cand.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [cand[i],cand[j]]=[cand[j],cand[i]]; }
    const used=[];
    for(const [type,mn,mx] of plan){ const n=ri(mn,mx); for(let k=0;k<n;k++){ let pick=null;
        for(let i=0;i<cand.length;i++){ const [u,v]=cand[i]; if(used.some(([x,z])=>Math.abs(x-u)<=1&&Math.abs(z-v)<=1)) continue; pick=cand.splice(i,1)[0]; break; }
        if(!pick) break; const [u,v,a,c]=pick; used.push([u,v]); const T=SVLT[type], dd=T.m[2], off=S/2-dd/2-0.03;
        svcAdd({type,u,v,b:b.n,x:wx(u)+a*off,z:wz(v)+c*off,ry:a?Math.PI/2:0,ix:wx(u)-a*0.15,iz:wz(v)-c*0.15,items:null,seen:false}); } } }
  // carros (porta-malas) e caminhões do exército (caçamba): sem móvel desenhado, o ponto fica ao lado do veículo
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=id(u,v); if(SV.SK[k]!==SVS.car) continue; const along=SV.WD[k]===1, kn=along?k+1:k+W;
    if(along?(u+1>=W||SV.SK[kn]!==SVS.car):(v+1>=H||SV.SK[kn]!==SVS.car)) continue; const mil=SV.BI[k]===-3; if(!mil&&R()>0.3) continue;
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
function svStackIn(list,it){ if(it.id!=='w'&&SVIT[it.id]?.cat!=='pack'){ const o=list.find(q=>q.id===it.id); if(o){ o.q+=it.q; return o; } } list.push(it); return it; }

/* ---------------- desenho dos móveis (junto com os pedaços da cidade) ---------------- */
const SVCM={mat:null};
{ const bc0=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc0.apply(this,arguments); try{ svcMeshChunk(g,ci,cj); }catch(e){ console.warn('[Bunker] sobrevivência: móveis (desenho)',e); } return g; }; }
function svcMeshChunk(g,ci,cj){ const L=SVC.byChunk.get(ci+','+cj); if(!L||!L.length) return; const M=svMats(); if(!SVCM.mat) SVCM.mat=new THREE.MeshLambertMaterial({color:0xffffff});
  const body=[], seam=[];
  for(const c of L){ const T=SVLT[c.type]; if(!T.m) continue; const [w,h,d,col,y0]=T.m, y=(y0||0)+h/2; body.push([c.x,y,c.z,w,h,d,c.ry,col]);
    const dk=new THREE.Color(col).multiplyScalar(0.55).getHex(); const fa=c.ry?1:0, fx=c.ry?(c.ix>c.x?1:-1):0, fz=c.ry?0:(c.iz>c.z?1:-1);
    seam.push([c.x+fx*(d/2+0.012),y+(h>1.2?0.05:0),c.z+fz*(d/2+0.012),w>1.1?0.035:w*0.9,h>1.2?h*0.86:0.04,0.02,c.ry,dk]); }
  svInst(M.box,SVCM.mat,body,g); svInst(M.box,SVCM.mat,seam,g); }

/* ---------------- montes no chão (largados ou deixados por zumbis) ---------------- */
function svPileAt(x,z,type){ let p=SVC.piles.find(q=>Math.hypot(q.x-x,q.z-z)<1.2&&q.items.length<24); if(p) return p;
  const T=SVLT[type||'chao']; p={type:type||'chao',pile:true,x,z,ix:x,iz:z,ry:Math.random()*6,items:[],seen:true};
  const m=new THREE.Mesh(new THREE.BoxGeometry(T.m[0],T.m[1],T.m[2]),new THREE.MeshLambertMaterial({color:T.m[3]})); m.position.set(x,T.m[1]/2,z); m.rotation.y=p.ry; MAPG.surv.add(m); p.mesh=m;
  SVC.piles.push(p); return p; }
function svPileClean(){ for(const p of SVC.piles.slice()) if(!p.items.length&&p!==SVI.cont){ if(p.mesh){ MAPG.surv.remove(p.mesh); p.mesh.geometry.dispose(); } SVC.piles.splice(SVC.piles.indexOf(p),1); } }
v9On('kill',(x,z,kind)=>{ if(CUR!=='surv'||Math.random()>0.2) return; const it=svRoll('zumbi'); if(!it.length) return; const p=svPileAt(x+rand(-0.3,0.3),z+rand(-0.3,0.3),'zumbi'); for(const q of it) svStackIn(p.items,q); });

/* ---------------- mochila ---------------- */
function svCap(){ return SVB.pack?SVIT[SVB.pack].cap:6; }
function svBagKg(){ return SVB.items.reduce((s,it)=>s+svItKg(it),0); }
function svAmmo(c){ const it=SVB.items.find(q=>q.id==='m:'+c); return it?it.q:0; }
function svAmmoTake(c,n){ const it=SVB.items.find(q=>q.id==='m:'+c); if(!it) return; it.q-=n; if(it.q<=0) SVB.items.splice(SVB.items.indexOf(it),1); }
function svBagReset(){ SVB.items=[]; SVB.pack=null; SVU.it=null; SVU.t=0; SVU.hot=0; SVU.hotT=0;
  for(const [id,q] of [['agua',1],['biscoito',2],['bandagem',1],['m:p9',12]]) svStackIn(SVB.items,{id,q}); }
// cabe na mochila? (devolve quantas unidades cabem; até 25% acima do limite, andando mais devagar)
function svFits(it){ const room=svCap()*1.25-svBagKg(); const per=it.id==='w'||!it.q?svItKg(it):svItKg(it)/it.q; if(per<=0) return it.q||1; return Math.max(0,Math.min(it.q||1,Math.floor(room/per+1e-6))); }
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
  get hold(){ return !!(SVC.near&&!SVC.near.seen); },
  text:()=>{ const c=SVC.near; if(!c) return ''; const n=SVLT[c.type].n; if(!c.seen){ const T=SVLT[c.type].t||1; return `${HOLD} para revistar: ${n}`+(SVC.searchT>0?` · ${Math.min(99,Math.round(SVC.searchT/T*100))}%`:''); }
    const k=c.items.length; return `${PRESS} para abrir: ${n} · ${k?k+(k>1?' itens':' item'):'vazio'}`; },
  holdUse:dt=>{ const c=SVC.near; if(!c) return; const T=SVLT[c.type].t||1; if(SVC.searchT<=0) try{ Snd.place(); }catch(e){} SVC.searchT+=dt;
    if(SVC.searchT>=T){ SVC.searchT=0; svcSearch(c); } },
  use:()=>{ if(SVC.near) svInvOpen(SVC.near); } };
interacts.push(SVCI);
function svcSearch(c){ c.seen=true; if(!c.items) c.items=svRoll(c.type); try{ svNoise(c.x,c.z,7); }catch(e){} try{ c.items.length?Snd.ammoBox():Snd.ui('deny'); }catch(e){}
  if(!c.items.length){ toast(SVLT[c.type].n+': nada de útil.'); return; } svInvOpen(c); }
function svcReset(){ for(const c of SVC.list){ c.items=null; c.seen=false; } for(const p of SVC.piles){ p.items.length=0; } svPileClean(); SVC.near=null; SVC.searchT=0; }
v9On('frame',dt=>{ if(CUR!=='surv') return; if(!IN.use) SVC.searchT=0;
  SVC.nearT-=dt; if(SVC.nearT<=0){ SVC.nearT=0.08; try{ svcNearFrame(); }catch(e){} }
  try{ svAmmoSync(); svUseFrame(dt); }catch(e){ console.warn('[Bunker] sobrevivência: mochila',e); } });

/* ---------------- usar item (o tempo passa; a arma abaixa) ---------------- */
function svUseStart(it){ const D=SVIT[it.id]; if(!D||!D.use||SVU.it||P.down) return; SVU.it=it; SVU.t=0; SVU.dur=D.use.t; SVU.label=D.use.v+' · '+D.n; try{ D.use.snd==='gulp'?Snd.gulp():Snd.ui('tick'); }catch(e){} if(SVI.open) svInvDraw(); }
function svUseFrame(dt){ if(SVU.hotT>0){ const k=Math.min(SVU.hotT,dt); const per=SVU.hot/SVU.hotT*k; P.hp=Math.min(P.maxHp,P.hp+per); SVU.hot-=per; SVU.hotT-=k; }
  if(!SVU.it) return; if(P.down||G.state==='over'){ SVU.it=null; return; } SVU.t+=dt; Wp.swapT=Math.max(Wp.swapT,0.2); Wp.reloading=false;
  if(SVU.t>=SVU.dur){ const it=SVU.it; SVU.it=null; const D=SVIT[it.id]; const i=SVB.items.indexOf(it); if(i>=0){ it.q=(it.q||1)-1; if(it.q<=0) SVB.items.splice(i,1); try{ D.use.f(); }catch(e){ console.warn(e); } }
    if(SVI.open) svInvDraw(); }
  else if(SVI.open){ const b=SVI.el&&SVI.el.querySelector('.sv-use i'); if(b) b.style.width=Math.round(SVU.t/SVU.dur*100)+'%'; } }
{ const b0=busy; busy=function(){ return b0.apply(this,arguments)||(CUR==='surv'&&!!SVU.it); }; }
// sem vida voltando sozinha na cidade (a fome e a sede do 85 dão uma regeneração lenta quando estão boas)
{ const r0=v9RegenK; v9RegenK=function(){ if(CUR==='surv') return typeof svRegenK==='function'?svRegenK():0; return r0.apply(this,arguments); }; }
{ const r1=v9RegenDelay; v9RegenDelay=function(){ if(CUR==='surv') return 8; return r1.apply(this,arguments); }; }
// peso: acima do limite anda mais devagar; usando item, devagar também
{ const s0=v9SpeedK; v9SpeedK=function(){ let k=s0.apply(this,arguments); if(CUR==='surv'){ if(svBagKg()>svCap()) k*=0.72; if(SVU.it) k*=0.55; } return k; }; }

/* ---------------- armas: da mochila para a mão e de volta ---------------- */
function svEquip(it){ if(!WEAPONS[it.w]) return; const s={id:it.w,lvl:0,mag:it.mag|0,reserve:0}; const i=SVB.items.indexOf(it);
  if(Wp.inv.length<v9Slots()){ if(i>=0) SVB.items.splice(i,1); Wp.inv.push(s); Wp.cur=Wp.inv.length-1; }
  else { const old=Wp.inv[Wp.cur]; const back={id:'w',w:old.id,mag:old.mag|0}; if(i>=0) SVB.items[i]=back; else svStackIn(SVB.items,back); Wp.inv[Wp.cur]=s; }
  Wp.knifeOut=false; Wp.kAct=null; Wp.reloading=false; Wp.swapT=0.45; setGunModel(); svAmmoSync(); hudAmmo(); try{ Snd.place(); }catch(e){} }
function svStow(i){ if(Wp.inv.length<2){ toast('Você precisa ficar com pelo menos uma arma na mão.',{bad:true}); return; } const s=Wp.inv[i]; if(!s) return; const it={id:'w',w:s.id,mag:s.mag|0};
  if(svFits(it)<1){ const p=svPileAt(P.pos.x,P.pos.z); p.items.push(it); toast('A mochila está cheia: a arma ficou no chão.'); } else SVB.items.push(it);
  Wp.inv.splice(i,1); Wp.cur=Math.min(Wp.cur,Wp.inv.length-1); Wp.reloading=false; Wp.swapT=0.45; setGunModel(); hudAmmo(); }
// H (largar arma) na cidade: guarda na mochila em vez de jogar no chão (no chão a munição ficaria duplicada)
{ const dw0=dropWeapon; dropWeapon=function(){ if(CUR!=='surv') return dw0.apply(this,arguments); if(G.state!=='playing'||P.down||busy()||Wp.knifeOut) return; svStow(Wp.cur); }; }

/* ---------------- painel: mochila ↔ móvel / chão ---------------- */
const SVI={open:false,el:null,cont:null,hover:null,t0:0};
v9Css(`#svinv{position:fixed;inset:0;z-index:58;display:flex;align-items:center;justify-content:center;background:rgba(6,5,4,.5);font-family:"Special Elite",monospace;color:#e8dcc0}
#svinv .sv-wrap{display:flex;flex-direction:column;width:min(940px,94vw);padding:14px;background:#221c15;border:2px solid #6a5a3e;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#svinv .sv-pp{display:flex;gap:14px}
#svinv .sv-col{flex:1;min-width:0;display:flex;flex-direction:column}
#svinv h3{margin:0 0 6px;font:700 17px "Stardos Stencil",Impact,sans-serif;letter-spacing:.1em;color:#f2e6c8;display:flex;justify-content:space-between;align-items:baseline}
#svinv h3 small{font:12px "Special Elite",monospace;color:#b8a888;letter-spacing:0}
#svinv .sv-kg{height:6px;background:#140f0a;border:1px solid #4a3e2c;margin-bottom:8px}#svinv .sv-kg i{display:block;height:100%;background:#9aa86a}#svinv .sv-kg.over i{background:#c8452e}
#svinv .sv-ls{height:min(50vh,400px);overflow-y:auto;background:rgba(0,0,0,.28);border:1px solid #3a3022}
#svinv .sv-it{display:flex;align-items:center;gap:8px;padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.04);cursor:pointer;font-size:14px}
#svinv .sv-it:hover{background:rgba(201,162,74,.16)}#svinv .sv-it .sv-g{width:20px;text-align:center;font-size:15px}#svinv .sv-it .sv-nm{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#svinv .sv-it .sv-q{color:#c8bba6;min-width:34px;text-align:right}#svinv .sv-it .sv-w{color:#8a7e6a;min-width:52px;text-align:right;font-size:12px}
#svinv .sv-it.sv-hand{background:rgba(201,162,74,.08)}#svhint{bottom:150px!important}
#svinv .sv-sec{padding:4px 8px;font-size:11px;letter-spacing:.12em;color:#9a8a6a;background:rgba(0,0,0,.25)}
#svinv .sv-emp{padding:18px;text-align:center;color:#7a6e5a;font-size:13px}
#svinv .sv-bt{margin-top:8px;display:flex;gap:8px;justify-content:flex-end}#svinv button.svb{all:unset;font:13px "Special Elite",monospace;background:#3a3022;color:#efe6d2;border:1px solid #6a5a3e;padding:6px 14px;cursor:pointer}#svinv button.svb:hover{background:#5a4a30}
#svinv .sv-ft{margin-top:10px;min-height:38px;font-size:13px;color:#c8bba6;border-top:1px solid #3a3022;padding-top:8px}
#svinv .sv-ft b{color:#f2e6c8}#svinv .sv-use{height:8px;background:#140f0a;border:1px solid #4a3e2c;margin-top:5px}#svinv .sv-use i{display:block;height:100%;width:0;background:#c9a24a}
#svinv .sv-keys{font-size:12px;color:#8a7e6a;margin-top:6px;text-align:right}`);
function svInvOpen(cont){ if(CUR!=='surv'||G.state!=='playing') return; if(SVI.open) svInvClose(true);
  SVI.cont=cont||SVC.piles.find(p=>Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<1.6)||{type:'chao',virt:true,items:[]};
  SVI.open=true; SVI.t0=performance.now(); const el=v9El('div',''); el.id='svinv'; document.body.appendChild(el); SVI.el=el; if(document.pointerLockElement) document.exitPointerLock();
  el.addEventListener('mousedown',e=>{ if(e.target===el) svInvClose(); }); el.addEventListener('contextmenu',e=>e.preventDefault());
  IN.fire=false; IN.ads=false; svInvDraw(); try{ Snd.ui('tab'); }catch(e){} }
function svInvClose(quiet){ if(!SVI.open) return; SVI.open=false; if(SVI.el) SVI.el.remove(); SVI.el=null; SVI.cont=null; SVI.hover=null; svPileClean();
  if(!quiet&&G.state==='playing'&&!isTouch) try{ requestLock(); }catch(e){} }
function svRow(it,where,i,hand){ const cat=svItCat(it), [col,gl]=SVCATC[cat]||['#ccc','•']; const q=it.id==='w'?(hand?'':it.mag+'/'+WEAPONS[it.w].mag):it.q>1||it.id.startsWith('m:')?'×'+it.q:'';
  return `<div class="sv-it${hand?' sv-hand':''}" data-w="${where}" data-i="${i}"><span class="sv-g" style="color:${col}">${gl}</span><span class="sv-nm">${svItN(it)}</span><span class="sv-q">${q}</span><span class="sv-w">${svKgS(svItKg(it))} kg</span></div>`; }
function svInvDraw(){ const el=SVI.el; if(!el) return; const c=SVI.cont, T=SVLT[c.type], kg=svBagKg(), cap=svCap();
  const ord=['arma','mun','med','comida','bebida','util','pack']; const sorted=SVB.items.map((it,i)=>[it,i]).sort((a,b)=>ord.indexOf(svItCat(a[0]))-ord.indexOf(svItCat(b[0])));
  let bag='<div class="sv-sec">NA MÃO</div>'+Wp.inv.map((s,i)=>{ const W=WEAPONS[s.id]; const cal=SVCAL[s.id]; return `<div class="sv-it sv-hand" data-w="h" data-i="${i}"><span class="sv-g" style="color:${SVCATC.arma[0]}">${SVCATC.arma[1]}</span><span class="sv-nm">${W.name}</span><span class="sv-q">${s.mag}/${W.mag}</span><span class="sv-w">${cal?'+'+svAmmo(cal):''}</span></div>`; }).join('');
  bag+='<div class="sv-sec">MOCHILA</div>'+(sorted.length?sorted.map(([it,i])=>svRow(it,'b',i)).join(''):'<div class="sv-emp">vazia</div>');
  const ci=c.items.map((it,i)=>svRow(it,'c',i)).join('')||`<div class="sv-emp">${c.virt||c.type==='chao'?'nada no chão · clique com o botão direito num item da mochila para largar aqui':'vazio'}</div>`;
  el.innerHTML=`<div class="sv-wrap"><div class="sv-pp">
    <div class="sv-col"><h3>MOCHILA <small>${SVB.pack?SVIT[SVB.pack].n:'só os bolsos'} · ${svKgS(kg)} / ${cap} kg${kg>cap?' · pesado':''}</small></h3><div class="sv-kg${kg>cap?' over':''}"><i style="width:${Math.min(100,kg/cap*100)}%"></i></div><div class="sv-ls">${bag}</div></div>
    <div class="sv-col"><h3>${c.virt?'CHÃO':T.n.toUpperCase()} <small>${c.items.length} ${c.items.length===1?'item':'itens'}</small></h3><div class="sv-kg" style="visibility:hidden"></div><div class="sv-ls">${ci}</div>
      <div class="sv-bt"><button type="button" class="svb" data-a="all">Pegar tudo</button></div></div></div>
    <div class="sv-ft"></div><div class="sv-keys">E, I ou Esc fecha · o tempo não para</div></div>`;
  for(const r of el.querySelectorAll('.sv-it')){ const w=r.dataset.w, i=+r.dataset.i; const it=w==='b'?SVB.items[i]:w==='c'?c.items[i]:{id:'w',w:Wp.inv[i].id,mag:Wp.inv[i].mag};
    r.onmouseenter=()=>{ SVI.hover={w,i,it}; svInvFoot(); }; r.onmouseleave=()=>{ if(SVI.hover&&SVI.hover.it===it){ SVI.hover=null; svInvFoot(); } };
    r.onmousedown=e=>{ e.preventDefault(); e.stopPropagation(); svInvClick(w,i,e.button===2); }; }
  el.querySelector('[data-a=all]').onclick=e=>{ e.stopPropagation(); svTakeAll(); };
  el.querySelector('.sv-pp').addEventListener('mousedown',e=>e.stopPropagation()); svInvFoot(); }
const SVVERB={comida:'comer',bebida:'beber',med:'usar',util:'usar'};
function svInvFoot(){ const f=SVI.el&&SVI.el.querySelector('.sv-ft'); if(!f) return; const hv=SVI.hover; let ft='';
  if(SVU.it) ft=`<b>${SVU.label}</b><div class="sv-use"><i style="width:${Math.round(SVU.t/SVU.dur*100)}%"></i></div>`;
  else if(hv){ const it=hv.it, cat=svItCat(it), D=SVIT[it.id];
    const act=hv.w==='c'?(cat==='pack'?'clique: vestir':'clique: pegar'):hv.w==='h'?'clique: guardar na mochila':it.id==='w'?'clique: pôr na mão':D&&D.use?'clique: '+SVVERB[cat]:'';
    ft=`<b>${svItN(it)}</b> · ${svItD(it)}<br><span style="color:#8a7e6a">${act}${hv.w==='b'?' · botão direito: largar':''}${hv.w==='c'&&it.q>1?' · botão direito: pegar 1':''}</span>`; }
  else ft='<span style="color:#8a7e6a">Passe o mouse num item para ver o que ele faz.</span>';
  f.innerHTML=ft; }
function svTake(i,one){ const c=SVI.cont, it=c.items[i]; if(!it) return;
  if(svItCat(it)==='pack'){ const old=SVB.pack; SVB.pack=it.id; c.items.splice(i,1); if(old) c.items.push({id:old,q:1}); toast('Vestiu: '+SVIT[it.id].n+' (até '+SVIT[it.id].cap+' kg)'); try{ Snd.place(); }catch(e){} return; }
  if(it.id==='w'&&Wp.inv.length<v9Slots()){ c.items.splice(i,1); svEquip(it); return; }
  const n=one?Math.min(1,svFits(it)):svFits(it); if(n<1){ toast('Não cabe: a mochila está pesada demais.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return false; }
  if(it.id==='w'||n>=(it.q||1)){ c.items.splice(i,1); svStackIn(SVB.items,it); } else { it.q-=n; svStackIn(SVB.items,{id:it.id,q:n}); }
  try{ it.id.startsWith('m:')?Snd.ammoBox():Snd.ui('tick'); }catch(e){} return true; }
function svTakeAll(){ const c=SVI.cont; for(let i=c.items.length-1;i>=0;i--){ if(svItCat(c.items[i])==='pack'&&SVB.pack&&SVIT[SVB.pack].cap>=SVIT[c.items[i].id].cap) continue; if(svTake(i)===false) break; } svInvDraw(); }
function svDrop(i){ const it=SVB.items[i]; if(!it) return; if(SVU.it===it) return; let c=SVI.cont;
  if(c.virt){ const p=svPileAt(P.pos.x,P.pos.z,'chao'); p.items.push(...c.items); c=SVI.cont=p; }
  SVB.items.splice(i,1); svStackIn(c.items,it); try{ Snd.place(); }catch(e){} }
function svInvClick(w,i,right){ SVI.hover=null;
  if(w==='c') svTake(i,right);
  else if(w==='h') svStow(i);
  else { const it=SVB.items[i]; if(!it) return; if(right) svDrop(i); else if(it.id==='w') svEquip(it); else if(SVIT[it.id]&&SVIT[it.id].use) svUseStart(it); }
  svInvDraw(); }
addEventListener('keydown',e=>{ if(CUR!=='surv') return; const typing=(typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open);
  if(SVI.open&&(e.code==='Escape'||e.code==='KeyE'||e.code==='KeyI'||e.code==='Tab')){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat&&performance.now()-SVI.t0>250) svInvClose(); return; }   // segurar E para revistar repete a tecla: a repetição não fecha o painel que acabou de abrir
  if(e.code==='KeyI'&&!e.repeat&&!typing&&G.state==='playing'&&!P.down){ e.preventDefault(); e.stopImmediatePropagation(); try{ svMapClose(); }catch(_){} svInvOpen(null); } },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyM'); KB_ACT.splice(i+1,0,['KeyI','Mochila (Sobrevivência)']); kbRender(); }catch(e){}
{ const np=v9NoPause; v9NoPause=function(){ return SVI.open||np.apply(this,arguments); }; }
{ const mo=svMapOpen; svMapOpen=function(){ if(SVI.open) svInvClose(true); return mo.apply(this,arguments); }; }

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
  if(id.startsWith('w:')){ const w=id.slice(2); if(!WEAPONS[w]){ cprint('arma desconhecida','err'); return; } SVB.items.push({id:'w',w,mag:WEAPONS[w].mag}); }
  else if(id.startsWith('m:')){ if(!SVAM[id.slice(2)]){ cprint('calibres: '+Object.keys(SVAM).join(', '),'err'); return; } svStackIn(SVB.items,{id,q}); }
  else if(SVIT[id]) svStackIn(SVB.items,{id,q}); else { cprint('ids: '+Object.keys(SVIT).join(', '),'err'); return; } cprint('na mochila: '+id+' ×'+q); }};
CMDS.sv_mochila={d:'sv_mochila · lista o que está na mochila e quantos móveis há na cidade',f:()=>{ cprint(`${svKgS(svBagKg())}/${svCap()} kg · `+SVB.items.map(it=>svItN(it)+(it.q>1?' ×'+it.q:'')).join(', ')); cprint(`móveis: ${SVC.list.length} (revistados ${SVC.list.filter(c=>c.seen).length}) · montes no chão: ${SVC.piles.length}`); }};
