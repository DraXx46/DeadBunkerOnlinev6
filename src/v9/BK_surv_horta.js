/* ================= v9 · SOBREVIVÊNCIA · HORTA, FORNALHA E COZINHA (05/12) =================
   · Canteiro (construir → Base, 1 célula na grade, em qualquer lugar; direto na terra/grama/mata ao ar livre cresce ~1,5× mais rápido e colhe mais; dá para andar por cima).
     E no canteiro vazio planta a PRIMEIRA semente da mochila (a ordem da mochila escolhe). Seis culturas em `SVHT_C`:
     abóbora, trigo, milho, tomate, batata (planta a própria batata) e cenoura. Cresce pelas horas do jogo (dormir conta)
     SÓ enquanto está regado: E com água (garrafa, água do rio ou fervida) dá 24 h de água; chuva rega sozinha. Seco por
     mais de 36 h, morre. Maduro: E colhe (e às vezes devolve semente). Estado em `p.crop` {id,g,w,dry,dead}
   · desenho por fase (`svHtPlants`): broto, crescendo, quase, maduro; terra escurece molhada
   · Fornalha (construir → Base, posição livre como a fogueira, tijolos/sucata/madeira): E abre a fabricação na aba
     Cozinha. Receitas `fogo:1` precisam de fogueira ACESA ou fornalha a até 3,2 m (`svCookNear`); na fornalha saem mais rápido
   · comida nova crua e cozida; farinha no pilão (sem estação); sementes no mercado, despensa, armários, galpões, porta-malas
     e desmontando a colheita
   · salvar `d.farm`; cooperativo 'svfa' (log 'A'+célula)
   Console: sv_horta [crescer|sementes] */
const SVHT={dark:new Map(),mats:{},lastT:null,t:0};
const SVHT_C={
  abobora:{n:'Abóbora',seed:'sem_abobora',h:60,out:['abobora',1,2],back:0.35},
  trigo:{n:'Trigo',seed:'sem_trigo',h:36,out:['trigo',3,5],back:0.5},
  milho:{n:'Milho',seed:'sem_milho',h:48,out:['milho',2,3],back:0.4},
  tomate:{n:'Tomate',seed:'sem_tomate',h:40,out:['tomate',3,5],back:0.4},
  batata:{n:'Batata',seed:'batata',h:44,out:['batata',3,5],back:0},
  cenoura:{n:'Cenoura',seed:'sem_cenoura',h:32,out:['cenoura',3,4],back:0.35}};
const SVHT_SEED={}; for(const k in SVHT_C) SVHT_SEED[SVHT_C[k].seed]=k;
SVCATC.semente=['#9ac86a','❦']; SVCATN.semente='Semente';
const svHtEat=(n,sick,extra)=>it=>{ svNeedAdd('fome',n); if(extra) extra(); if(sick&&Math.random()<sick) svSick(); };
Object.assign(SVIT,{
  sem_abobora:{n:'Sementes de abóbora',cat:'semente',kg:0.02,st:20,d:'Plante num canteiro (construir → Base). Precisa de água. ~60 h para colher.'},
  sem_trigo:{n:'Sementes de trigo',cat:'semente',kg:0.02,st:20,d:'Plante num canteiro. ~36 h. O trigo vira farinha.'},
  sem_milho:{n:'Sementes de milho',cat:'semente',kg:0.02,st:20,d:'Plante num canteiro. ~48 h.'},
  sem_tomate:{n:'Sementes de tomate',cat:'semente',kg:0.02,st:20,d:'Plante num canteiro. ~40 h.'},
  sem_cenoura:{n:'Sementes de cenoura',cat:'semente',kg:0.02,st:20,d:'Plante num canteiro. ~32 h.'},
  abobora:{n:'Abóbora',cat:'comida',kg:2.5,st:3,d:'Crua mata pouco a fome. Assada ou em torta, muito. Desmontar tira as sementes.',use:{t:3,v:'Comendo',f:svHtEat(8,0.15)}},
  trigo:{n:'Trigo',cat:'mat',kg:0.2,st:20,d:'Três viram farinha (pilão, sem estação). Desmontar separa sementes.'},
  milho:{n:'Espiga de milho',cat:'comida',kg:0.3,st:6,d:'Crua é dura. Assada fica boa. Desmontar separa sementes.',use:{t:2.5,v:'Comendo',f:svHtEat(6,0.1)}},
  tomate:{n:'Tomate',cat:'comida',kg:0.15,st:8,d:'Mata um pouco a fome e a sede. Vai na sopa.',use:{t:1.6,v:'Comendo',f:svHtEat(9,0,()=>svNeedAdd('sede',6))}},
  batata:{n:'Batata',cat:'comida',kg:0.2,st:10,d:'Crua faz mal. Assada é ótima. Também é a semente: plante a própria batata num canteiro.',use:{t:2,v:'Comendo',f:svHtEat(4,0.35)}},
  cenoura:{n:'Cenoura',cat:'comida',kg:0.1,st:10,d:'Boa crua. Vai na sopa. Desmontar tira sementes.',use:{t:1.4,v:'Comendo',f:svHtEat(9,0)}},
  farinha:{n:'Farinha',cat:'mat',kg:0.5,st:6,d:'Trigo moído. Vira pão ou torta no fogo.'},
  pao:{n:'Pão caseiro',cat:'comida',kg:0.4,st:4,d:'Mata bem a fome.',use:{t:2.6,v:'Comendo',f:svHtEat(35,0)}},
  abobora_assada:{n:'Abóbora assada',cat:'comida',kg:1,st:3,d:'Quente e doce.',use:{t:3,v:'Comendo',f:svHtEat(30,0)}},
  milho_assado:{n:'Milho assado',cat:'comida',kg:0.3,st:6,d:'Na brasa.',use:{t:2.4,v:'Comendo',f:svHtEat(22,0)}},
  batata_assada:{n:'Batata assada',cat:'comida',kg:0.2,st:8,d:'Simples e forte.',use:{t:2,v:'Comendo',f:svHtEat(24,0)}},
  sopa_legumes:{n:'Sopa de legumes',cat:'comida',kg:0.8,st:2,d:'Mata a fome e a sede. Devolve a vasilha.',use:{t:4,v:'Tomando a sopa',f:svHtEat(45,0,()=>{ svNeedAdd('sede',22); svStackIn(SVB.items,{id:'vasilha',q:1}); })}},
  torta_abobora:{n:'Torta de abóbora',cat:'comida',kg:0.9,st:2,d:'A melhor comida que você vai ver por um bom tempo.',use:{t:4,v:'Comendo',f:svHtEat(55,0,()=>{ try{ P.hp=Math.min(P.maxHp,P.hp+12); }catch(e){} })}}
});
try{ Object.assign(SVAK,{abobora:'fruta',milho:'fruta',tomate:'fruta',batata:'fruta',cenoura:'fruta',pao:'barra',abobora_assada:'fruta',milho_assado:'fruta',batata_assada:'fruta',sopa_legumes:'lata',torta_abobora:'barra'}); }catch(e){}
{ const r0=svRar; svRar=function(it){ const id=it&&it.id; if(id==='torta_abobora'||id==='sopa_legumes') return 'raro'; if(id==='pao'||id==='farinha'||SVHT_SEED[id]) return 'incomum'; return r0.apply(this,arguments); }; }
Object.assign(SVDES,{
  abobora:{t:2.5,out:[['sem_abobora',2,4]],d:'Abre a abóbora e separa as sementes (a polpa vai fora).'},
  trigo:{t:1.2,out:[['sem_trigo',1,2]]}, milho:{t:1.5,out:[['sem_milho',2,3]]}, tomate:{t:1.2,out:[['sem_tomate',1,3]]}, cenoura:{t:1.2,out:[['sem_cenoura',1,2]]}});
/* receitas: pilão e cozinha */
SVRC.push(
  {id:'farinha',cat:'Cozinha',out:['farinha',1],need:[['trigo',3]],t:5,n:'Farinha (pilão)',d:'Soca o trigo com uma pedra. Não precisa de estação.'},
  {id:'pao',cat:'Cozinha',out:['pao',2],need:[['farinha',2],[['agua','agua_suja'],1]],t:8,fogo:1,n:'Pão caseiro',d:'Precisa de fogo por perto: fogueira acesa ou fornalha.'},
  {id:'abobora_assada',cat:'Cozinha',out:['abobora_assada',2],need:[['abobora',1]],t:7,fogo:1,d:'Precisa de fogo por perto.'},
  {id:'milho_assado',cat:'Cozinha',out:['milho_assado',1],need:[['milho',1]],t:4,fogo:1,d:'Precisa de fogo por perto.'},
  {id:'batata_assada',cat:'Cozinha',out:['batata_assada',1],need:[['batata',1]],t:4,fogo:1,d:'Precisa de fogo por perto.'},
  {id:'sopa_legumes',cat:'Cozinha',out:['sopa_legumes',1],need:[['vasilha',1],[['agua','agua_suja'],1],['tomate',1],[['batata','cenoura','milho'],2]],t:9,fogo:1,n:'Sopa de legumes',d:'Ferve tudo na vasilha. Precisa de fogo por perto.'},
  {id:'torta_abobora',cat:'Cozinha',out:['torta_abobora',1],need:[['abobora',1],['farinha',1]],t:12,fogo:1,d:'Precisa de fogo por perto (na fornalha sai melhor e mais rápido).'});
function svCookNear(){ const x=P.pos.x, z=P.pos.z; for(const p of SVBM.pieces){ if(!(p.t==='forno'||(p.t==='fire'&&p.svx&&p.svx.on))) continue; const px=typeof svFrX==='function'?svFrX(p):(p.gx+0.5)*S, pz=typeof svFrZ==='function'?svFrZ(p):(p.gz+0.5)*S; if(Math.hypot(px-x,pz-z)<3.2) return p; } return null; }
{ const c0=svCanCraft; svCanCraft=function(r){ if(r&&r.fogo&&!svCookNear()) return false; return c0.apply(this,arguments); }; }
{ const d0=svCraftDone; svCraftDone=function(r){ if(r&&r.fogo&&!svCookNear()){ toast('Precisa de fogo por perto: fogueira acesa ou fornalha.',{bad:true}); return; } return d0.apply(this,arguments); }; }
if(typeof svCraftStart==='function'){ const s0=svCraftStart; svCraftStart=function(r){ const res=s0.apply(this,arguments); try{ const f=r&&r.fogo&&svCookNear(); if(f&&f.t==='forno'&&res&&SVU.dur) SVU.dur*=0.6; }catch(e){} return res; }; }
/* onde achar sementes */
{ const add=(t,...e)=>{ if(SVLT[t]) SVLT[t].L.push(...e); }; const S6=(w)=>[['sem_abobora',w,1,3],['sem_trigo',w,2,5],['sem_milho',w,1,4],['sem_tomate',w,1,4],['sem_cenoura',w,1,4],['batata',w*0.8,1,3]];
  add('despensa',...S6(0.45)); add('armario_coz',...S6(0.25)); add('prateleira_merc',...S6(0.4)); add('armario_lav',...S6(0.2)); add('caixa_ferr',...S6(0.2)); add('caixote',...S6(0.35)); add('porta_malas',...S6(0.12)); add('bancada',...S6(0.15)); add('caixa_papelao',...S6(0.15)); }

/* ---------------- peças novas: canteiro e fornalha ---------------- */
SVPC.horta={n:'Canteiro',hp:[160],cost:[[['madeira',2],['pregos',2]]],pn:'Canteiro de plantio',gh:[1.8,0.35,1.8],low:1,max:0};
SVPC.forno={n:'Fornalha',hp:[900],cost:[[['tijolo',6],['sucata',2],['madeira',2]]],pn:'Fornalha de tijolos',gh:[1.3,1.6,1.0],max:0};
if(!SVIT.tijolo) SVPC.forno.cost=[[['sucata',5],['madeira',3],['pregos',4]]];
try{ const B=SVBG.find(g=>g.n==='Base'); if(B){ for(const t of ['horta','forno']) if(!B.k.includes(t)) B.k.splice(B.k.length,0,t); } SVBNM.horta='Canteiro'; SVBNM.forno='Fornalha'; }catch(e){}
/* a lista de espaços da barra (SVBSLOT) precisa ser refeita depois de mexer nos grupos: sem isso o Canteiro e a Fornalha
   apareciam na aba Base mas não dava para escolher (o índice deles não existia) */
SVBSLOT.length=0; for(const g of SVBG) SVBSLOT.push(...g.k);
try{ SVXBI.horta='M3 15h18v5H3z M6 15c0-4 2-6 2-6s2 2 2 6 M14 15c0-5 3-7 3-7s2 3 1 7'; SVXBI.forno='M5 21V8l7-5 7 5v13z M9 21v-6h6v6 M15 3v4'; }catch(e){}
function svHtMat(col){ let m=SVHT.mats[col]; if(!m){ m=SVHT.mats[col]=svLam({color:col}); } return m; }
const SVHTG={box:new THREE.BoxGeometry(1,1,1),sph:new THREE.SphereGeometry(1,10,7),cyl:new THREE.CylinderGeometry(1,1,1,8),cone:new THREE.ConeGeometry(1,1,6)};
function svHtMesh(p){ const g=new THREE.Group(), M=svMats(); const add=(geo,mat,x,y,z,sx,sy,sz,ry)=>{ const o=new THREE.Mesh(geo,mat); o.position.set(x,y,z); o.scale.set(sx,sy,sz); if(ry) o.rotation.y=ry; o.castShadow=o.receiveShadow=true; g.add(o); return o; };
  if(p.t==='horta'){ const w=svHtMat(0x7a5a3a); for(const s of [-1,1]){ add(SVHTG.box,w,s*0.86,0.14,0,0.12,0.28,1.84); add(SVHTG.box,w,0,0.14,s*0.86,1.6,0.28,0.12); }
    const soil=new THREE.Mesh(SVHTG.box,svLam({color:0x4a3a26})); soil.position.set(0,0.2,0); soil.scale.set(1.62,0.08,1.62); soil.receiveShadow=true; g.add(soil); p.soil=soil;
    for(let i=0;i<3;i++){ const r=new THREE.Mesh(SVHTG.box,svHtMat(0x3a2c1c)); r.position.set(-0.54+i*0.54,0.245,0); r.scale.set(0.08,0.02,1.5); g.add(r); }
    p.pg=new THREE.Group(); g.add(p.pg); }
  else { const br=svHtMat(0x9a5a42), dk=svHtMat(0x2a1e18), ash=svHtMat(0x3a3430); add(SVHTG.box,br,0,0.5,0,1.2,1.0,0.95); add(SVHTG.box,br,0,1.05,0,1.0,0.12,0.85);
    add(SVHTG.box,dk,0,0.48,0.42,0.6,0.42,0.14); add(SVHTG.box,ash,0,0.3,0.4,0.56,0.04,0.12); add(SVHTG.box,br,0.3,1.45,-0.2,0.28,0.8,0.28);
    const em=new THREE.Mesh(SVHTG.box,new THREE.MeshBasicMaterial({color:0xff6a20})); em.position.set(0,0.34,0.4); em.scale.set(0.44,0.05,0.08); g.add(em); p.ember=em;
    for(let i=0;i<5;i++){ const b=new THREE.Mesh(SVHTG.box,svHtMat(0xb87a5a)); b.position.set(-0.6+(i%2)*0.02,0.15+i*0.2,0.48); b.scale.set(0.02,0.18,0.01); g.add(b); } }
  g.position.set((p.gx+0.5)*S,0,(p.gz+0.5)*S); g.rotation.y=p.ax===1?0:Math.PI/2; return g; }
{ const pm=svPieceMesh; svPieceMesh=function(p){ if(p&&(p.t==='horta'||p.t==='forno')) return svHtMesh(p); return pm.apply(this,arguments); }; }
{ const pg=svPieceGrid; svPieceGrid=function(p,on){ const r=pg.apply(this,arguments); if(p&&(p.t==='horta'||p.t==='forno')&&on){ const i=p.gz*MW+p.gx; grid[p.gz][p.gx]='.'; CELLBOX.delete(i); flowDirty=true; if(p.t==='forno'){ try{ svFrBoxes(p); }catch(e){} } } return r; }; }
if(typeof svPcNoBash==='function'){ const nb=svPcNoBash; svPcNoBash=function(p){ return (p&&p.t==='horta')||nb.apply(this,arguments); }; }
/* fornalha: posição livre como a fogueira e colisão própria */
try{ SVFR.types.add('forno'); SVBBF.forno=svFrBuild('forno'); }catch(e){}
{ const fb=svFrBoxes; svFrBoxes=function(p){ const r=fb.apply(this,arguments); if(p&&p.t==='forno'&&SVBM.pieces.includes(p)){ const x=svFrX(p), z=svFrZ(p), ax=p.ax===1, hw=ax?0.62:0.5, hd=ax?0.5:0.62; p.fbox={x0:x-hw,x1:x+hw,z0:z-hd,z1:z+hd,on:true,svFr:1}; propBoxes.push(p.fbox); } return r; }; }
/* canteiro: só lá fora, em chão de terra/grama/mata */
/* o canteiro vai em qualquer lugar (vaso de terra trazida); direto na terra/grama, ao ar livre e sem piso construído,
   a terra é fértil: cresce mais rápido (SVHT_FERT.k nas horas) e colhe mais (SVHT_FERT.q a mais, mais sementes de volta) */
const SVHT_FERT={k:0.65,q:[1,2],back:0.2};
function svHtSoil(gx,gz){ if(!inB(gx,gz)) return false; const u=gx-SV.OX; if(u<0||u>=SV.CW||gz>=SV.CH) return false; const g=SV.GK[gz*SV.CW+u];
  if(indoor[gz*MW+gx]) return false; try{ if(typeof SVBB!=='undefined'&&SVBB.fl&&SVBB.fl.has&&SVBB.fl.has(svCellKey(gx,gz))) return false; }catch(e){}
  return g===SVG.grass||g===SVG.park||g===SVG.forest||g===SVG.dirt; }
function svHtFert(p){ return !!(p&&svHtSoil(p.gx,p.gz)); }
function svHtWhy(gx,gz){ if(!inB(gx,gz)) return 'fora do mapa'; if(!svCanPlace(gx,gz)) return 'sem espaço aqui'; return ''; }
SVBBF.horta=(A,gh)=>{ const D=SVPC.horta, h=A.hit;
  if(h&&h.kind==='piece'&&h.d<3&&h.p.t!=='horta'){ gh.visible=false; SVBM.act=null; return `Canteiro · mire no chão`; }
  SVBM.act=null; const why=svHtWhy(A.bx,A.bz), ok=!why&&svCostOk(D.cost[0]); gh.visible=true; gh.scale.set(1.8,0.35,1.8); gh.position.set((A.bx+0.5)*S,0.18,(A.bz+0.5)*S); gh.material.color.setHex(ok?0x6aff8a:0xff5a4a);
  if(IN.edges.has('fire')){ if(ok&&svHasTool(['martelo'])){ svCostTake(D.cost[0]); svToolUse(['martelo']); svPlace('horta',A.bx,A.bz,1); } else try{ Snd.ui('deny'); }catch(e){} }
  const fert=!why&&svHtSoil(A.bx,A.bz); if(ok&&!fert) gh.material.color.setHex(0xe8c84a);
  return `${D.pn} · ${svCostTxt(D.cost[0])}`+(why?' · '+why:fert?' · terra fértil: cresce mais rápido e rende mais':(indoor[A.bz*MW+A.bx]?' · vaso: cresce no ritmo normal (dentro de casa a chuva não rega)':' · vaso: cresce no ritmo normal (na terra cresce mais rápido)')); };
/* interação */
function svHtGive(it){ const n=svBagAdd(Object.assign({},it)); if(n<(it.q||1)){ try{ const p=svPileAt(P.pos.x,P.pos.z); svStackIn(p.items,{id:it.id,q:(it.q||1)-n}); }catch(e){} toast('A mochila está cheia: o resto ficou no chão.',{bad:true}); } }
function svHtSeedOf(){ for(const it of SVB.items){ if(SVHT_SEED[it.id]) return it; } return null; }
function svHtWater(){ for(const id of ['agua_suja','agua']) if(svHave(id)>0) return id; return null; }
function svHtText(p){ const c=p.crop; if(!c){ const s=svHtSeedOf(); return s?`${PRESS} para plantar ${SVHT_C[SVHT_SEED[s.id]].n} (usa a primeira semente da mochila)`:'Canteiro vazio · precisa de sementes'; }
  const C=SVHT_C[c.id]; if(c.dead) return `${C.n} morreu de sede · ${PRESS} para limpar`; if(c.g>=1) return `${PRESS} para colher ${C.n}`;
  const pct=Math.floor(c.g*100), wet=c.w>0; return `${C.n} · ${pct}% · `+(svHtFert(p)?'terra fértil · ':'vaso · ')+(wet?`regada (${Math.ceil(c.w)} h)`:(svHtWater()?`seca · ${PRESS} para regar`:'seca · precisa de água (garrafa ou água do rio)')); }
function svHtUse(p){ const c=p.crop;
  if(!c){ const s=svHtSeedOf(); if(!s){ toast('Sem sementes. Procure na despensa, no mercado ou desmonte a colheita.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
    const id=SVHT_SEED[s.id]; svTakeMat(s.id,1); p.crop={id,g:0,w:0,dry:0,dead:0}; try{ Snd.sample('dirt_step',{vol:0.5})||Snd.place(); }catch(e){} toast(`Plantou ${SVHT_C[id].n}. Agora regue.`); svHtSync(p); svHtPlants(p); try{ svSkXp(4,'plantar'); }catch(e){} return; }
  if(c.dead){ p.crop=null; svHtSync(p); svHtPlants(p); try{ Snd.place(); }catch(e){} return; }
  if(c.g>=1){ const C=SVHT_C[c.id], fe=svHtFert(p), n=C.out[1]+Math.floor(Math.random()*(C.out[2]-C.out[1]+1))+(fe?SVHT_FERT.q[0]+Math.floor(Math.random()*(SVHT_FERT.q[1]-SVHT_FERT.q[0]+1)):0); svHtGive({id:C.out[0],q:n}); let msg=`Colheu ${n} ${SVIT[C.out[0]].n.toLowerCase()}`;
    if(C.back&&Math.random()<Math.min(0.95,C.back+(fe?SVHT_FERT.back:0))){ const q=1+(Math.random()<0.4?1:0); svHtGive({id:C.seed,q}); msg+=` e ${q} ${SVIT[C.seed].n.toLowerCase()}`; }
    p.crop=null; toast(msg+'.'); try{ Snd.puGet(); }catch(e){} try{ svSkXp(10,'colher'); }catch(e){} svHtSync(p); svHtPlants(p); try{ if(SVI.open) svInvDraw(); }catch(e){} return; }
  const w=svHtWater(); if(!w){ toast('Precisa de água: garrafa, água do rio ou fervida.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  svTakeMat(w,1); svStackIn(SVB.items,{id:'garrafa_vazia',q:1}); c.w=24; c.dry=0; svHtSync(p); svHtTint(p); toast('Regou o canteiro (24 h).'); try{ Snd.sample('water_pour',{vol:0.6})||Snd.ui('tick'); }catch(e){} }
function svHtInit(p){ if(p.it) return; p.it={get x(){ return (p.gx+0.5)*S; }, get z(){ return (p.gz+0.5)*S; }, r:1.8, enabled:()=>CUR==='surv'&&SVBM.pieces.includes(p)&&!SVBM.on,
    text:()=>p.t==='horta'?svHtText(p):`${PRESS} para cozinhar na fornalha`, use:()=>{ if(p.t==='horta') svHtUse(p); else svHtCook(); }}; interacts.push(p.it);
  if(p.t==='forno') try{ Object.defineProperty(p.it,'x',{get:()=>svFrX(p),configurable:true}); Object.defineProperty(p.it,'z',{get:()=>svFrZ(p),configurable:true}); }catch(e){} }
function svHtCook(){ try{ if(typeof SVAR!=='undefined') SVAR.f='Cozinha'; svCraftOpen(); }catch(e){ console.warn('[Bunker] fornalha',e); } }
{ const pl=svPlace; svPlace=function(t){ const p=pl.apply(this,arguments); if(p&&(t==='horta'||t==='forno')){ svHtInit(p); if(t==='horta') svHtPlants(p); } return p; }; }
{ const rd=svPieceRedraw; svPieceRedraw=function(p){ const r=rd.apply(this,arguments); try{ if(p&&p.t==='horta') svHtPlants(p); }catch(e){} return r; }; }
/* crescer pelas horas do jogo */
function svHtNow(){ return (SVDN.day|0)*24+SVDN.h; }
function svHtRain(){ try{ return typeof SVCL!=='undefined'&&SVCL.c&&SVCL.c.rain>0.2; }catch(e){ return false; } }
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing'||typeof SVDN==='undefined') return; const T=svHtNow(); if(SVHT.lastT==null||T<SVHT.lastT-1){ SVHT.lastT=T; return; }
  let dh=T-SVHT.lastT; if(dh<=0) return; dh=Math.min(dh,24); SVHT.lastT=T; const rain=svHtRain();
  for(const p of SVBM.pieces){ if(p.t!=='horta'||!p.crop) continue; const c=p.crop; if(c.dead) continue; const st0=svHtStage(c);
    if(rain&&!indoor[p.gz*MW+p.gx]){ c.w=24; c.dry=0; }
    if(c.g<1){ if(c.w>0){ const k=Math.min(dh,c.w); c.g=Math.min(1,c.g+k/(SVHT_C[c.id].h*(svHtFert(p)?SVHT_FERT.k:1))); c.w=Math.max(0,c.w-dh); if(dh>k) c.dry+=dh-k; } else { c.dry+=dh; if(c.dry>36){ c.dead=1; } } }
    else { c.w=Math.max(0,c.w-dh); }
    if(svHtStage(c)!==st0||c.dead) svHtPlants(p); }
  SVHT.t-=dt; if(SVHT.t<=0){ SVHT.t=1; for(const p of SVBM.pieces) if(p.t==='horta') svHtTint(p); } });
function svHtStage(c){ if(!c) return -1; if(c.dead) return 9; return c.g>=1?3:c.g>=0.6?2:c.g>=0.25?1:0; }
function svHtTint(p){ if(!p.soil) return; const wet=p.crop&&p.crop.w>0; const col=wet?0x2e2218:0x4a3a26; if(p.soil.material.color.getHex()!==col) p.soil.material.color.setHex(col); }
/* plantas por fase */
function svHtPlants(p){ const G0=p.pg; if(!G0) return; while(G0.children.length) G0.remove(G0.children[0]); svHtTint(p); const c=p.crop; if(!c) return;
  const st=svHtStage(c), g=Math.min(1,c.g), R=svRng(((p.gx*73856093)^(p.gz*19349663))>>>0), add=(geo,col,x,y,z,sx,sy,sz,rx,ry,rz)=>{ const o=new THREE.Mesh(geo,svHtMat(col)); o.position.set(x,y,z); o.scale.set(sx,sy,sz); o.rotation.set(rx||0,ry||0,rz||0); o.castShadow=true; G0.add(o); return o; };
  const Y=0.24, spots=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) spots.push([-0.54+i*0.54+(R()-0.5)*0.08,-0.5+j*0.5+(R()-0.5)*0.08]);
  if(c.dead){ for(const [x,z] of spots.slice(0,6)) add(SVHTG.box,0x6a5236,x,Y+0.04,z,0.2,0.03,0.05,0,R()*3,0.5); return; }
  const green=0x4a7a2e, lg=0x6a9a3a;
  if(c.id==='trigo'){ const h=0.08+0.62*g, col=st>=3?0xd8b85a:st>=2?0x9aa84a:green; for(let i=0;i<34;i++){ const x=(R()-0.5)*1.45, z=(R()-0.5)*1.45, hh=h*(0.8+R()*0.3); add(SVHTG.box,col,x,Y+hh/2,z,0.018,hh,0.018,(R()-0.5)*0.15,0,(R()-0.5)*0.15); if(st>=2) add(SVHTG.box,st>=3?0xe8c86a:0xa8b85a,x,Y+hh+0.05,z,0.035,0.11,0.035); } }
  else if(c.id==='milho'){ const h=0.1+1.7*g; for(const [x,z] of spots.filter((_,i)=>i%2===0)){ add(SVHTG.cyl,green,x,Y+h/2,z,0.025,h,0.025); for(let k=0;k<4;k++){ const yy=Y+h*(0.25+k*0.18); add(SVHTG.box,lg,x+Math.cos(k*2.1)*0.12,yy,z+Math.sin(k*2.1)*0.12,0.28*Math.min(1,g*2),0.01,0.06,0,k*2.1,0.4); }
      if(st>=2) add(SVHTG.cyl,st>=3?0xe8c24a:0x9ab84a,x+0.05,Y+h*0.55,z,0.04,0.16,0.04,0,0,0.3); if(st>=3) add(SVHTG.box,0xb8904a,x,Y+h+0.05,z,0.02,0.14,0.02); } }
  else if(c.id==='abobora'){ for(let i=0;i<7;i++){ const x=(R()-0.5)*1.3, z=(R()-0.5)*1.3, s=0.07+0.13*Math.min(1,g*1.5); add(SVHTG.cyl,i%2?green:lg,x,Y+0.04+R()*0.05,z,s,0.01,s,(R()-0.5)*0.4,0,(R()-0.5)*0.4); }
    if(st>=2){ const s=st>=3?0.3:0.12+0.15*g; add(SVHTG.sph,st>=3?0xe07a22:0x6a8a3a,0.15,Y+s*0.72,0.1,s*1.15,s*0.78,s); add(SVHTG.cyl,0x5a4a2a,0.15,Y+s*1.45,0.1,0.025,0.08,0.025); } }
  else if(c.id==='tomate'){ for(const [x,z] of spots.filter((_,i)=>i%2===0)){ const h=0.12+0.7*g; add(SVHTG.box,0x8a6a48,x,Y+0.45,z,0.025,0.9,0.025); add(SVHTG.sph,green,x,Y+h*0.6,z,0.16*Math.min(1,g*1.4)+0.04,h*0.5,0.16*Math.min(1,g*1.4)+0.04);
      if(st>=2) for(let k=0;k<4;k++) add(SVHTG.sph,st>=3?0xd8302a:0x7aa83a,x+Math.cos(k*1.6)*0.13,Y+h*(0.35+k*0.1),z+Math.sin(k*1.6)*0.13,0.045,0.045,0.045); } }
  else { const top=c.id==='cenoura'?0x5a9a3a:0x4a7a32; for(const [x,z] of spots){ const h=0.05+0.28*g; for(let k=0;k<3;k++) add(SVHTG.cone,top,x+(R()-0.5)*0.06,Y+h/2,z+(R()-0.5)*0.06,0.05,h,0.05,(R()-0.5)*0.5,0,(R()-0.5)*0.5);
      if(st>=3&&c.id==='cenoura') add(SVHTG.cone,0xe0762a,x,Y+0.02,z,0.04,0.06,0.04,Math.PI); if(st>=2&&c.id==='batata'&&R()<0.6) add(SVHTG.sph,0xf0ece0,x,Y+h+0.02,z,0.03,0.03,0.03); } } }
/* salvar e cooperativo */
function svHtPack(p){ const c=p.crop; return c?[p.gx,p.gz,c.id,Math.round(c.g*1000),Math.round(c.w*10),Math.round(c.dry*10),c.dead?1:0]:[p.gx,p.gz,'',0,0,0,0]; }
function svHtUnpack(a){ const p=SVBM.byCell.get(svCellKey(a[0]|0,a[1]|0)); if(!p||p.t!=='horta') return; const id=String(a[2]||''); p.crop=SVHT_C[id]?{id,g:(+a[3]||0)/1000,w:(+a[4]||0)/10,dry:(+a[5]||0)/10,dead:a[6]?1:0}:null; svHtPlants(p); }
function svHtSync(p){ try{ svCoSend('svfa',svHtPack(p)); }catch(e){} }
svCoRecv('svfa',a=>svHtUnpack(a));
{ const lg=svCoLog; svCoLog=function(t,a){ if(t==='svfa'){ const k='A'+(a[0]|0)+','+(a[1]|0); SVCO.log.delete(k); SVCO.log.set(k,[t].concat(a)); return; } return lg.apply(this,arguments); }; }
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ if(d) d.farm=SVBM.pieces.filter(p=>p.t==='horta'&&p.crop).map(svHtPack); }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments); try{ for(const a of (d&&d.farm)||[]) svHtUnpack(a); SVHT.lastT=null; }catch(e){ console.warn('[Bunker] continuar: horta',e); } return r; }; }
v9On('reset',()=>{ SVHT.lastT=null; });
CMDS.sv_horta={cheat:1,d:'sv_horta [crescer|sementes] · canteiros; crescer = tudo maduro; sementes = uma de cada',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  if(a[0]==='sementes'){ for(const k in SVHT_C) svBagAdd({id:SVHT_C[k].seed,q:4}); svBagAdd({id:'agua_suja',q:3}); cprint('sementes e água na mochila'); return; }
  const L=SVBM.pieces.filter(p=>p.t==='horta'); if(a[0]==='crescer') for(const p of L) if(p.crop&&!p.crop.dead){ p.crop.g=1; svHtPlants(p); }
  cprint(L.length?L.map(p=>p.crop?`${SVHT_C[p.crop.id].n} ${Math.round(p.crop.g*100)}% água ${Math.ceil(p.crop.w)} h${p.crop.dead?' (morta)':''}`:'vazio').join(' · '):'Nenhum canteiro.','ok'); }};
