/* ================= v9 · SOBREVIVÊNCIA · FIM DE JOGO AUTOSSUSTENTÁVEL (05/12) =================
   Análise: água (rio/lago + fogueira), comida (horta com sementes que voltam, pesca), madeira (mata enorme) e lenha já se
   renovavam. O que acabava de vez e travava a vida longa: FITA (bandagem, vara, armas brancas, mochila), MOLAS (vara,
   gazua), PREGOS (virotes, construção), CURA DA INFECÇÃO (antibiótico só no loot) e ÓLEO da lamparina. Ajustes:
   · resina: cortar tronco deitado dá 1–2 de resina às vezes (60%). Fita caseira = trapos 2 + resina 1 (sem estação)
   · trapos renováveis: palha trançada = trigo 2 → trapos 1 (sem estação)
   · molas e pregos da sucata na bancada (sucata é farta: lixo, carros, desmontar tudo)
   · ervas medicinais: 7ª cultura da horta (`SVHT_C.ervas`, semente em farmácia/casas/despensa). Chá de ervas (fogo) cura
     infecção leve (abaixo de 60%) e segura a forte (−30 e para de piorar por 1 h do jogo); emplasto de ervas = bandagem
     sem fita (ervas 2 + trapos 2)
   · carvão (fogo: madeira 2 → carvão 3) e óleo de milho (fogo: milho 3 → óleo de cozinha), que acende a lamparina
   · virotes também com madeira + 1 sucata (sem prego); com a besta o fim de jogo não depende de pólvora
   Console: sv_endgame (lista o que é renovável) */
Object.assign(SVIT,{
  resina:{n:'Resina',cat:'mat',kg:0.1,st:20,d:'Seiva grudenta das árvores. Com trapos vira fita caseira.'},
  carvao:{n:'Carvão',cat:'mat',kg:0.2,st:20,d:'Madeira queimada devagar. Fogo forte e limpo.'},
  sem_ervas:{n:'Sementes de ervas',cat:'semente',kg:0.02,st:20,d:'Ervas medicinais (camomila, babosa, boldo). Plante num canteiro. ~30 h.'},
  ervas:{n:'Ervas medicinais',cat:'med',kg:0.05,st:10,d:'Chá de ervas trata infecção; emplasto fecha ferida sem fita.'},
  cha_ervas:{n:'Chá de ervas',cat:'med',kg:0.3,st:3,d:'Trata infecção: cura a leve (abaixo de 60%) e segura a forte.',use:{t:3,v:'Tomando o chá',f:()=>svEgTea()}},
  emplasto:{n:'Emplasto de ervas',cat:'med',kg:0.08,st:5,d:'Fecha um ferimento e dá +12 de vida.',use:{t:2.6,v:'Fazendo o emplasto',f:()=>{ svHeal(12); svCloseWound(1); }}}});
try{ Object.assign(SVAK,{cha_ervas:'caixinha',emplasto:'enfaixar',ervas:'fruta'}); }catch(e){}
SVHT_C.ervas={n:'Ervas medicinais',seed:'sem_ervas',h:30,out:['ervas',3,5],back:0.5}; SVHT_SEED.sem_ervas='ervas';
SVDES.ervas={t:1.2,out:[['sem_ervas',1,2]]};
function svEgTea(){ if(!SVW.infected&&SVW.inf<=0){ svNeedAdd('sede',15); toast('Chá quente. Você não está infectado.'); return; }
  if(SVW.inf<60){ svCureInf(); svNeedAdd('sede',15); return; } SVW.inf=Math.max(0,SVW.inf-30); SVW.svEgHold=(SVDN.day|0)*24+SVDN.h+1; svNeedAdd('sede',15); banner('A febre baixou um pouco','A infecção continua: tome mais chá ou ache antibiótico',''); try{ svWoundHud(); }catch(e){} }
/* segura a infecção por 1 h do jogo depois do chá */
v9On('frame',()=>{ if(CUR!=='surv'||!SVW.svEgHold||!SVW.infected) return; const T=(SVDN.day|0)*24+SVDN.h; if(T>SVW.svEgHold){ SVW.svEgHold=0; return; } if(SVW._egL!=null&&SVW.inf>SVW._egL) SVW.inf=SVW._egL; SVW._egL=SVW.inf; });
SVRC.push(
  {id:'fita_caseira',cat:'Básico',out:['fita',1],need:[[['trapos','pano'],2],['resina',1]],t:4,n:'Fita caseira',d:'Trapos com resina. Gruda quase tão bem quanto a de verdade.'},
  {id:'palha',cat:'Básico',out:['trapos',1],need:[['trigo',2]],t:4,n:'Palha trançada',d:'Vale como trapos nas receitas.'},
  {id:'molas_suc',cat:'Básico',out:['molas',1],need:[['sucata',2]],t:6,b:1,n:'Mola de sucata',d:'Enrola arame de sucata na bancada.'},
  {id:'pregos_suc',cat:'Construção',out:['pregos',4],need:[['sucata',1]],t:4,b:1,n:'Pregos de sucata',d:'Corta e afia na bancada.'},
  {id:'virotes_suc',cat:'Armas de fogo',out:['m:vir',3],need:[['madeira',1],['sucata',1]],t:5,b:1,n:'Virotes de ponta de sucata (3)',d:'Sem prego: ponta de sucata amolada.'},
  {id:'carvao',cat:'Cozinha',out:['carvao',3],need:[['madeira',2]],t:8,fogo:1,d:'Queima devagar a madeira no fogo.'},
  {id:'oleo_milho',cat:'Cozinha',out:['oleo_coz',1],need:[['milho',3]],t:9,fogo:1,n:'Óleo de milho',d:'Para a lamparina. Precisa de fogo por perto.'},
  {id:'cha_ervas',cat:'Cura',out:['cha_ervas',1],need:[['ervas',3],[['agua','agua_suja'],1]],t:6,fogo:1,n:'Chá de ervas',d:'Trata infecção. Precisa de fogo por perto.'},
  {id:'emplasto',cat:'Cura',out:['emplasto',1],need:[['ervas',2],[['trapos','pano'],2]],t:4,n:'Emplasto de ervas',d:'Bandagem sem fita.'});
{ const add=(t,...e)=>{ if(SVLT[t]) SVLT[t].L.push(...e); }; add('prateleira_farm',['sem_ervas',1.2,2,4]); add('armario_med',['sem_ervas',0.8,2,4]); add('despensa',['sem_ervas',0.3,1,3]); add('armario_coz',['sem_ervas',0.2,1,3]); add('banheiro',['sem_ervas',0.4,1,2]); add('criado',['sem_ervas',0.15,1,2]); }
{ const r0=svRar; svRar=function(it){ const id=it&&it.id; if(id==='cha_ervas') return 'raro'; if(id==='resina'||id==='ervas'||id==='emplasto'||id==='sem_ervas') return 'incomum'; return r0.apply(this,arguments); }; }
/* resina ao cortar o tronco */
{ const c0=svTrCut; svTrCut=function(L){ const was=L&&L.cut; const r=c0.apply(this,arguments); if(!was&&L&&Math.random()<0.6) try{ const pl=svPileAt(L.mx,L.mz,'escombros'); svStackIn(pl.items,{id:'resina',q:1+(Math.random()<0.35?1:0)}); }catch(e){} return r; }; }
/* fogo: carvão e óleo na fornalha/fogueira já entram pelo `fogo:1` do BK */
{ const ic=svIcon; svIcon=function(it){ const id=it&&it.id, S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">', E='</svg>', K='stroke="#1a1612" stroke-width="2"';
    const g={resina:`<path d="M24 8q8 12 8 20a8 8 0 0 1-16 0q0-8 8-20z" fill="#c88a2a" ${K}/><path d="M20 26q0 5 4 6" stroke="#f0c060" stroke-width="2"/>`,
      carvao:`<path d="M10 30l6-10 10-2 10 6 2 10-10 4-14-2z" fill="#2a2826" ${K}/><path d="M16 26l8 2 6-4" stroke="#5a5650" stroke-width="1.5"/>`,
      sem_ervas:`<path d="M14 36q2-14 10-18" stroke="#4a7a2e" stroke-width="2.5"/><ellipse cx="18" cy="24" rx="6" ry="3" fill="#6a9a3a" ${K} transform="rotate(-30 18 24)"/><ellipse cx="28" cy="18" rx="6" ry="3" fill="#6a9a3a" ${K} transform="rotate(20 28 18)"/><circle cx="32" cy="34" r="2" fill="#8a6a3a"/><circle cx="36" cy="30" r="2" fill="#8a6a3a"/>`,
      ervas:`<path d="M24 40V14" stroke="#4a7a2e" stroke-width="2.5"/><ellipse cx="18" cy="20" rx="7" ry="3.5" fill="#6aaa3a" ${K} transform="rotate(-35 18 20)"/><ellipse cx="30" cy="16" rx="7" ry="3.5" fill="#6aaa3a" ${K} transform="rotate(35 30 16)"/><ellipse cx="18" cy="30" rx="7" ry="3.5" fill="#5a9a32" ${K} transform="rotate(-35 18 30)"/><circle cx="24" cy="11" r="3" fill="#f0e8a0" stroke="#1a1612" stroke-width="1.5"/>`,
      cha_ervas:`<path d="M12 18h22v12q0 8-11 8T12 30z" fill="#e8e4dc" ${K}/><path d="M34 22q6 0 6 4t-6 4" stroke="#1a1612" stroke-width="2"/><rect x="14" y="20" width="18" height="6" fill="#9a8a3a"/><path d="M18 14q2-4 0-6M24 14q2-4 0-6" stroke="#c8c8c0" stroke-width="1.5"/>`,
      emplasto:`<rect x="10" y="16" width="28" height="16" rx="3" fill="#d8ccaa" ${K}/><ellipse cx="24" cy="24" rx="7" ry="4" fill="#6a9a3a" stroke="#1a1612" stroke-width="1.5"/>`}[id];
    if(g) return S0+g+E; return ic.apply(this,arguments); }; }
CMDS.sv_endgame={d:'sv_endgame · o que se renova no fim de jogo e de onde vem',f:()=>{ [
  'Água: rio/lago (garrafa) · ferver na fogueira','Comida: horta (7 culturas, sementes voltam) · pesca · cozinha','Madeira/lenha: árvores (mata do sul) · carvão no fogo',
  'Fita: trapos + resina (tronco cortado) · Trapos: palha de trigo','Molas/pregos: sucata na bancada · Virotes: madeira + sucata (besta sem pólvora)',
  'Infecção: chá de ervas (horta) · Ferida: emplasto de ervas · Luz: óleo de milho na lamparina','Acaba de vez: pólvora/munição de fogo, antibiótico, gasolina'].forEach(t=>cprint(t,'ok')); }};
