/* ================= v9 · SOBREVIVÊNCIA · LIXO, GARRAFAS E O KIT DO COMEÇO =================
   · itens inúteis para a ambientação: papel, jornal, latas e vasilhas vazias, sapato, brinquedo quebrado, comida estragada.
     Alguns servem para alguma coisa: latas viram sucata na fabricação, trapos servem de pano, garrafa vazia enche no rio
   · comida estragada mata um pouco a fome, mas costuma fazer passar mal (perde sede e vida)
   · garrafa d'água tem quanto de água sobrou (0–100%); bebeu, fica a garrafa vazia. Perto do rio, "encher" dá água do rio
     (suja: pode fazer passar mal)
   · começo: cada campanha sorteia o que o Sargento tem — bolsa pequena, alguns trapos, garrafa com 0–40% de água e um lixo qualquer
   · sacos de lixo largados em volta das lixeiras e caçambas */
Object.assign(SVIT,{
  lixo:{n:'Papel amassado',cat:'lixo',kg:0.02,st:10,d:'Só lixo.'},
  jornal:{n:'Jornal velho',cat:'lixo',kg:0.1,st:5,d:'"SURTO SE ESPALHA PELO INTERIOR". A data é de três semanas atrás.'},
  lata_vazia:{n:'Lata vazia',cat:'lixo',kg:0.05,st:10,d:'Na bancada, três latas viram sucata.'},
  vasilha:{n:'Vasilha vazia',cat:'lixo',kg:0.2,st:3,d:'Um pote de plástico rachado.'},
  sapato:{n:'Sapato velho',cat:'lixo',kg:0.4,st:2,d:'Um pé só.'},
  brinquedo:{n:'Brinquedo quebrado',cat:'lixo',kg:0.15,st:3,d:'Um carrinho sem duas rodas.'},
  trapos:{n:'Trapos',cat:'mat',kg:0.08,st:20,d:'Pano velho e sujo. Serve no lugar do pano.'},
  garrafa_vazia:{n:'Garrafa vazia',cat:'lixo',kg:0.05,st:5,d:'Perto do rio dá para encher (água suja).',use:{t:2.2,v:'Enchendo no rio',f:it=>svFillBottle(it)}},
  comida_estragada:{n:'Comida estragada',cat:'comida',kg:0.3,d:'Cheiro de azedo. Mata um pouco da fome, mas pode fazer mal.',use:{t:2,v:'Comendo',f:()=>{ svNeedAdd('fome',8); if(Math.random()<0.6) svSick(); }}},
  agua_suja:{n:'Água do rio',cat:'bebida',kg:0.55,d:'Mata a sede, mas pode fazer mal.',use:{t:2.5,v:'Bebendo',snd:'gulp',f:()=>{ svNeedAdd('sede',35); svStackIn(SVB.items,{id:'garrafa_vazia',q:1}); if(Math.random()<0.35) svSick(); }}},
  bolsa:{n:'Bolsa pequena',cat:'pack',kg:0.4,slots:8,d:'8 espaços.'}
});
SVCATC.lixo=['#8a8274','✕']; try{ SVVERB.lixo='usar'; }catch(e){}
// garrafa d'água com o quanto sobrou
SVIT.agua.use.f=it=>{ const f=it&&it.fill!=null?it.fill:1; svNeedAdd('sede',40*f); svStackIn(SVB.items,{id:'garrafa_vazia',q:1}); };
SVIT.agua.d='Mata bem a sede.';
{ const n0=svItN; svItN=function(it){ const n=n0.apply(this,arguments); return it&&it.id==='agua'&&it.fill!=null&&it.fill<1?n+' ('+Math.round(it.fill*100)+'%)':n; }; }
// passar mal
function svSick(){ svNeedAdd('sede',-18); P.hp=Math.max(1,P.hp-10); banner('Você passou mal','Comida estragada ou água suja','red'); try{ v9Flash('#3a4a10',0.35,1.6); Snd.hurt(); }catch(e){} }
// encher a garrafa: precisa estar a até 3 m da água
function svNearWater(){ const u0=Math.floor(P.pos.x/S)-SV.OX, v0=Math.floor(P.pos.z/S); for(let dv=-2;dv<=2;dv++) for(let du=-2;du<=2;du++){ const u=u0+du, v=v0+dv; if(u<0||v<0||u>=SV.CW||v>=SV.CH) continue; if(SV.GK[v*SV.CW+u]===SVG.water) return true; } return false; }
function svFillBottle(it){ svStackIn(SVB.items,{id:'agua_suja',q:1}); toast('Encheu a garrafa com água do rio.'); }
{ const us=svUseStart; svUseStart=function(it){ if(it&&it.id==='garrafa_vazia'&&!svNearWater()){ toast('Só dá para encher perto do rio.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; } return us.apply(this,arguments); }; }
// na mochila, a garrafa mostra quanto tem
{ const sc=svCell; svCell=function(it,drop,src,opt){ let h=sc.apply(this,arguments); if(it&&it.id==='agua'&&it.fill!=null&&it.fill<1&&it.rv===undefined) h=h.replace(/<span class="sv2q">[^<]*<\/span>/,`<span class="sv2q">${Math.round(it.fill*100)}%</span>`); return h; }; }
// ícones dos itens novos
{ const ic=svIcon; svIcon=function(it){ const S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">', E='</svg>'; const g={
    lixo:'<path d="M12 18l8-6 10 3 6 9-4 10-12 2-8-8z" fill="#d8d2c0" stroke="#1a1612" stroke-width="2"/><path d="M18 22l6 4 6-3M20 30l8-2" stroke="#8a8274" stroke-width="1.5"/>',
    jornal:'<rect x="9" y="12" width="30" height="24" fill="#d0c8b0" stroke="#1a1612" stroke-width="2"/><path d="M13 17h22M13 22h10M13 26h10M13 30h10" stroke="#5a5448" stroke-width="2"/><rect x="26" y="21" width="9" height="10" fill="#8a8274"/>',
    lata_vazia:'<rect x="16" y="12" width="16" height="26" rx="2" fill="#9a9a96" stroke="#1a1612" stroke-width="2"/><path d="M16 22l16 4M16 30l16-3" stroke="#6a6a66" stroke-width="1.5"/>',
    vasilha:'<path d="M9 20h30l-4 16H13z" fill="rgba(190,200,190,.6)" stroke="#1a1612" stroke-width="2"/><path d="M24 22l-3 8" stroke="#1a1612" stroke-width="1.5"/>',
    sapato:'<path d="M8 30q0-10 8-12l4 6 16 2q5 1 5 6v2H8z" fill="#4a3424" stroke="#1a1612" stroke-width="2"/>',
    brinquedo:'<rect x="10" y="20" width="26" height="10" rx="2" fill="#c83a2a" stroke="#1a1612" stroke-width="2"/><rect x="16" y="14" width="12" height="7" fill="#c83a2a" stroke="#1a1612" stroke-width="2"/><circle cx="15" cy="32" r="3.5" fill="#222" stroke="#1a1612" stroke-width="1.5"/>',
    trapos:'<path d="M10 18l12-4 6 4 10-2-2 18-10 4-6-4-10 2z" fill="#8a7e64" stroke="#1a1612" stroke-width="2"/><path d="M14 24l8 2 6-2M16 30l10 0" stroke="#5a5040" stroke-width="1.5"/>',
    garrafa_vazia:'<path d="M19 8h10v5l3 4v21q0 3-3 3H19q-3 0-3-3V17l3-4z" fill="rgba(200,220,230,.2)" stroke="#c8d4dc" stroke-width="2"/>',
    comida_estragada:'<rect x="15" y="12" width="18" height="26" rx="3" fill="#6a6a50" stroke="#1a1612" stroke-width="2"/><rect x="15" y="19" width="18" height="10" fill="#5a6a2a"/><circle cx="21" cy="16" r="2" fill="#8aa040"/><circle cx="28" cy="34" r="2.5" fill="#8aa040"/>',
    agua_suja:'<path d="M19 8h10v5l3 4v21q0 3-3 3H19q-3 0-3-3V17l3-4z" fill="rgba(120,130,90,.6)" stroke="#c8d4dc" stroke-width="2"/><rect x="16" y="22" width="16" height="8" fill="#6a7a4a"/>',
    bolsa:'<path d="M13 20q0-6 11-6t11 6v16q0 3-3 3H16q-3 0-3-3z" fill="#6a5a3a" stroke="#1a1612" stroke-width="2"/><path d="M17 14q7-8 14 0" stroke="#1a1612" stroke-width="2"/>'}[it&&it.id];
    if(g) return S0+g+E; if(it&&it.id==='agua'&&it.fill!=null&&it.fill<1){ const h=Math.round(26*it.fill); return S0+`<path d="M19 8h10v5l3 4v21q0 3-3 3H19q-3 0-3-3V17l3-4z" fill="rgba(200,220,230,.15)" stroke="#d8e4ec" stroke-width="2"/><rect x="17" y="${40-h}" width="14" height="${h}" fill="rgba(90,150,210,.7)"/>`+E; }
    return ic.apply(this,arguments); }; }
{ const r0=svRar; svRar=function(it){ if(it&&SVIT[it.id]&&SVIT[it.id].cat==='lixo') return 'comum'; if(it&&it.id==='bolsa') return 'comum'; return r0.apply(this,arguments); }; }
// trapos servem como pano nas receitas
for(const r of SVRC) for(const n of r.need) if(n[0]==='pano') n[0]=['pano','trapos'];
{ const h0=svHave; svHave=function(id){ if(Array.isArray(id)) return id.reduce((a,k)=>a+h0(k),0); return h0(id); }; }
{ const t0=svTakeMat; svTakeMat=function(id,n){ if(!Array.isArray(id)) return t0(id,n); for(const k of id){ if(n<=0) break; const h=svHave(k), m=Math.min(h,n); if(m>0){ t0(k,m); n-=m; } } }; }
{ const n0=svItN; svItN=function(it){ if(it&&Array.isArray(it.id)) return it.id.map(k=>SVIT[k]?SVIT[k].n:k).join(' ou '); return n0.apply(this,arguments); }; }
{ const ic=svIcon; svIcon=function(it){ if(it&&Array.isArray(it.id)) return ic({id:it.id[0]}); return ic.apply(this,arguments); }; }
SVRC.splice(2,0,{id:'latas',cat:'Básico',out:['sucata',1],need:[['lata_vazia',3]],t:3,b:1,n:'Sucata de latas',d:'Amassa três latas vazias num pedaço de sucata.'});
// onde aparece
{ const add=(t,...e)=>{ if(SVLT[t]) SVLT[t].L.push(...e); };
  add('lixeira',['lixo',4,1,3],['lata_vazia',3,1,3],['garrafa_vazia',2],['jornal',1.5],['comida_estragada',1.5],['trapos',1.5,1,2],['vasilha',0.8],['sapato',0.6]);
  add('cacamba_lixo',['lixo',4,2,4],['lata_vazia',3,1,4],['trapos',2,1,3],['garrafa_vazia',1.5],['sapato',1],['brinquedo',0.8],['vasilha',1]);
  add('geladeira',['comida_estragada',4],['garrafa_vazia',1]); add('armario_coz',['lata_vazia',1.5],['vasilha',1.5],['comida_estragada',1.5]);
  add('guarda_roupa',['trapos',2,1,3],['sapato',1]); add('comoda',['jornal',1],['brinquedo',1.2],['lixo',0.8]);
  add('mesa',['jornal',1.5],['lixo',1.5]); add('arquivo',['jornal',1.5],['lixo',1]); add('balcao',['lixo',1.2],['jornal',0.8]);
  add('porta_malas',['lixo',1.5],['garrafa_vazia',1.2],['jornal',0.8],['trapos',1]); add('prateleira_merc',['comida_estragada',1.5],['lata_vazia',0.8]);
  add('caixote',['trapos',1.2],['lata_vazia',1]); add('armario_esc',['brinquedo',1],['lixo',1.5]); add('zumbi',['trapos',2],['lixo',1.5],['jornal',0.5]); }
// o kit do começo (sorteado a cada campanha)
{ const b0=svBegin; svBegin=function(){ const r=b0.apply(this,arguments); SVB.items=[]; SVB.pack='bolsa';
    svBagAdd({id:'trapos',q:1+Math.floor(Math.random()*3)}); svBagAdd({id:'agua',q:1,fill:Math.round(Math.random()*40)/100});
    const junk=['lixo','jornal','lata_vazia','vasilha','sapato','brinquedo','comida_estragada']; svBagAdd({id:junk[Math.floor(Math.random()*junk.length)],q:1});
    if(Math.random()<0.35) svBagAdd({id:junk[Math.floor(Math.random()*junk.length)],q:1}); return r; }; }
// sacos de lixo largados em volta das lixeiras e caçambas (só visual)
{ const mc=svcMeshChunk; svcMeshChunk=function(g,ci,cj){ const r=mc.apply(this,arguments); const L=SVC.byChunk.get(ci+','+cj); if(!L) return r;
    const bags=[], M=svMats(); if(!SVM.bag) SVM.bag=new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true});
    for(const c of L){ if(c.type!=='lixeira'&&c.type!=='cacamba_lixo') continue; const R=svRng((c.u*7919+c.v*104729)>>>0), n=c.type==='cacamba_lixo'?3+Math.floor(R()*3):Math.floor(R()*3);
      for(let i=0;i<n;i++){ const a=R()*6.28, d=0.7+R()*0.6, s=0.28+R()*0.18; bags.push([c.x+Math.cos(a)*d,s*0.7,c.z+Math.sin(a)*d,s,s*1.2,s*0.9,R()*6,[0x1a1a1c,0x22262a,0x2a3a2a,0x3a3a40][Math.floor(R()*4)]]); } }
    svInst(M.ico,SVM.bag,bags,g); return r; }; }
