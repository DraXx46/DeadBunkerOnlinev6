/* ================= v9 · SOBREVIVÊNCIA · CASAS: MÓVEIS 3D, PORTAS, TRANCAS E EXPLOSIVOS =================
   · cada cômodo (81) ganha os móveis dele com os modelos 3D do projeto (Poly Haven): sala com sofá, poltrona, mesa de centro,
     relógio de pêndulo, quadro e rádio; cozinha com mesa, cadeiras, micro-ondas e garrafas; quarto com cama, espelho, lampião e
     livros; banheiro com vaso, pia e banheira. Armários, cômodas, estantes e prateleiras viram os modelos de verdade
   · toque pós-apocalíptico: cadeiras e mesas tombadas, manchas de sangue, papéis espalhados
   · móveis grandes têm colisão (só os perto do jogador entram na conta)
   · toda casa tem porta de verdade (E abre e fecha). Uma em cada quatro está trancada, e lá dentro o que se acha é melhor.
     Abrir: gazua (segurar E; cada tentativa gasta um dos 5 usos), ou bater até quebrar (machado e marreta em poucos golpes,
     soco em muitos), ou explodir (granada ou bomba caseira, tecla G)
   · granadas e bombas caseiras ficam na mochila; G joga uma (a bomba sai da bancada) */
// ---------------- itens ----------------
Object.assign(SVIT,{
  gazua:{n:'Gazua',cat:'ferr',kg:0.05,dur:5,d:'Abre portas trancadas (segure E na porta). Cada tentativa gasta um uso.'},
  granada:{n:'Granada',cat:'expl',kg:0.4,st:4,d:'G joga. Derruba portas e o que estiver perto.'},
  bomba:{n:'Bomba caseira',cat:'expl',kg:0.6,st:3,d:'Pólvora numa lata. G joga. Derruba portas e o que estiver perto.'}
});
SVCATC.expl=['#c8452e','✸']; SVCATN&&(SVCATN.expl='Explosivo');
{ const r0=svRar; svRar=function(it){ if(it&&it.id==='granada') return 'raro'; if(it&&(it.id==='bomba'||it.id==='gazua')) return 'incomum'; return r0.apply(this,arguments); }; }
{ const ic=svIcon; svIcon=function(it){ const S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">', E='</svg>';
    const g={gazua:'<path d="M10 36l20-20" stroke="#c0c4c8" stroke-width="2.5"/><path d="M30 16l4-2 2 3-3 2M12 38l-3 3" stroke="#c0c4c8" stroke-width="2.5"/><path d="M14 30l18-18" stroke="#8a8e90" stroke-width="2"/>',
      granada:'<ellipse cx="24" cy="28" rx="10" ry="12" fill="#4e5a3a" stroke="#1a1612" stroke-width="2"/><path d="M14 28h20M24 16v24" stroke="#3a4228" stroke-width="1.5"/><rect x="20" y="11" width="8" height="6" fill="#6a6e70" stroke="#1a1612" stroke-width="1.5"/><path d="M28 13q6 0 6 6" stroke="#c0c0c0" stroke-width="2"/>',
      bomba:'<rect x="16" y="16" width="16" height="22" rx="2" fill="#8a8a86" stroke="#1a1612" stroke-width="2"/><path d="M16 24h16M16 30h16" stroke="#6a5a2a" stroke-width="3"/><path d="M24 16q0-6 6-8" stroke="#c8a040" stroke-width="2"/><circle cx="31" cy="8" r="2" fill="#ff8a3a"/>'}[it&&it.id];
    return g?S0+g+E:ic.apply(this,arguments); }; }
SVRC.splice(4,0,{id:'gazua',cat:'Construção',out:['gazua',1],need:[['molas',1],['sucata',1]],t:4,d:'Cinco tentativas de abrir uma fechadura.'});
SVRC.push({id:'bomba',cat:'Armas de fogo',out:['bomba',1],need:[['polvora',4],['lata_vazia',1],['fita',1],[['pano','trapos'],1]],t:8,b:1,n:'Bomba caseira',d:'G joga. Derruba portas trancadas e o que estiver perto.'});
{ const add=(t,...e)=>{ if(SVLT[t]) SVLT[t].L.push(...e); };
  add('armario_pol',['gazua',0.8]); add('caixa_ferr',['gazua',0.6]); add('guarda_roupa',['gazua',0.15]); add('porta_malas',['gazua',0.12]);
  add('arsenal_mil',['granada',1.2,1,2]); add('caixa_mil',['granada',0.8]); add('arsenal_pol',['granada',0.4]); add('cacamba',['granada',0.4]); }
// granadas e bombas da mochila viram as granadas do jogo (G); jogou, sai uma da mochila
function svNadeCount(){ return svHave('granada')+svHave('bomba'); }
v9On('frame',()=>{ if(CUR!=='surv') return; const want=svNadeCount();
  if(G._svN!=null&&G.nades<G._svN){ for(let k=G._svN-G.nades;k>0;k--) svTakeMat(svHave('bomba')?'bomba':'granada',1); }
  const n=svNadeCount(); if(G.nades!==n||G._svN!==n){ G.nades=n; G._svN=n; try{ hudNades(); }catch(e){} } });
{ const b0=svBegin; svBegin=function(){ G._svN=null; return b0.apply(this,arguments); }; }

/* ---------------- modelos 3D instanciados ---------------- */
const SVPH={fit:{},yaw:{Sofa_01:0,ArmChair_01:0,GothicBed_01:0,old_bed_frame:0,GothicCabinet_01:0,GothicCommode_01:0,wooden_bookshelf_worn:0,steel_frame_shelves_01:0,metal_office_desk:0,vintage_grandfather_clock_01:0,fancy_picture_frame_01:0,ornate_mirror_01:0}};
function svPhOk(m){ return typeof PH!=='undefined'&&PH.models&&!!PH.models[m]; }
function svPhFit(m){ if(SVPH.fit[m]) return SVPH.fit[m]; const M=PH.models[m]; const box=new THREE.Box3(); for(const p of M.parts){ if(!p.geo.boundingBox) p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
  const f={min:box.min.clone(),size:box.getSize(new THREE.Vector3()),c:box.getCenter(new THREE.Vector3())}; SVPH.fit[m]=f; return f; }
// it: {m, x,y,z, ry, h (altura alvo) ou w/h/d (esticado), rx, rz}
const _phM=new THREE.Matrix4(), _phS=new THREE.Matrix4(), _phT=new THREE.Matrix4(), _phQ=new THREE.Quaternion(), _phE=new THREE.Euler(0,0,0,'YXZ'), _phV=new THREE.Vector3(), _phV1=new THREE.Vector3(1,1,1);
function svPhScale(it){ const f=svPhFit(it.m); if(it.w&&it.d) return [it.w/f.size.x,it.h/f.size.y,it.d/f.size.z]; const s=it.h/f.size.y; return [s,s,s]; }
function svPhChunk(g,items){ const by=new Map(); for(const it of items){ if(!svPhOk(it.m)) continue; let a=by.get(it.m); if(!a) by.set(it.m,a=[]); a.push(it); }
  for(const [m,list] of by){ const M=PH.models[m], f=svPhFit(m);
    for(const p of M.parts){ const im=new THREE.InstancedMesh(p.geo,p.mat,list.length); im.castShadow=true; im.receiveShadow=true; im.frustumCulled=false;
      list.forEach((it,i)=>{ const [sx,sy,sz]=svPhScale(it); _phE.set(it.rx||0,(it.ry||0)+(SVPH.yaw[m]||0),it.rz||0); _phQ.setFromEuler(_phE);
        _phT.makeTranslation(-f.c.x,-f.min.y,-f.c.z); _phS.makeScale(sx,sy,sz); _phM.compose(_phV.set(it.x,it.y||0,it.z),_phQ,_phV1).multiply(_phS).multiply(_phT); im.setMatrixAt(i,_phM); });
      im.instanceMatrix.needsUpdate=true; im.matrixAutoUpdate=false; im.updateMatrix(); g.add(im); } } }
// móveis que guardam coisas viram o modelo de verdade
Object.assign(SVLT,{estante:{n:'Estante',m:[1.3,1.9,0.42,0x6a4a30],model:'wooden_bookshelf_worn',r:[0,2],t:1.4,L:[['jornal',3],['lixo',2],['pilhas',1.5],['brinquedo',1],['analgesico',0.5],['fita',0.8],['chocolate',0.6]]}});
for(const [t,m] of [['guarda_roupa','GothicCabinet_01'],['comoda','GothicCommode_01'],['prateleira','steel_frame_shelves_01'],['prateleira_merc','steel_frame_shelves_01'],['prateleira_farm','steel_frame_shelves_01'],['prateleira_mun','steel_frame_shelves_01'],['caixa_ferr','metal_toolbox'],['armario_mil','steel_frame_shelves_01']]) if(SVLT[t]) SVLT[t].model=m;
SVLT.mesa&&(SVLT.mesa.model='metal_office_desk');

/* ---------------- móveis de decoração por cômodo (da semente da cidade) ---------------- */
const SVDC={byChunk:new Map(),boxes:[],mine:[],t:0};
function svDecorPlace(){ SVDC.byChunk=new Map(); const W=SV.CW, H=SV.CH, R=svRng((SV.seed*2654435761+99)>>>0), id=(u,v)=>v*W+u;
  const wallAt=(u,v)=>u>=0&&v>=0&&u<W&&v<H&&(SV.SK[id(u,v)]===SVS.wall||SV.SK[id(u,v)]===SVS.win);
  const wx=u=>(u+SV.OX)*S+S/2, wz=v=>v*S+S/2; const add=(u,v,it)=>{ const k=svCK(u,v); let a=SVDC.byChunk.get(k); if(!a) SVDC.byChunk.set(k,a=[]); a.push(it); return it; };
  const taken=new Set(); for(const c of SVC.list) if(c.b>=0) taken.add(c.u+','+c.v);
  for(const b of SV.bld){ if(!b.rooms||b.hplan) continue; const [du,dv]=b.door||[-9,-9];   /* B5 decora as casas novas */
    for(const r of b.rooms){ const cells=[]; for(let v=r.z0;v<=r.z1;v++) for(let u=r.x0;u<=r.x1;u++){ const k=id(u,v); if(SV.SK[k]!==SVS.none) continue; if(Math.abs(u-du)+Math.abs(v-dv)<=1) continue;
        if((wallAt(u-1,v)&&wallAt(u+1,v))||(wallAt(u,v-1)&&wallAt(u,v+1))) continue; const walls=[[0,-1],[0,1],[-1,0],[1,0]].filter(([a,c])=>wallAt(u+a,v+c)&&SV.SK[id(u+a,v+c)]===SVS.wall); cells.push({u,v,walls}); }
      const free=c=>!taken.has(c.u+','+c.v);
      const wallCell=()=>{ const L=cells.filter(c=>free(c)&&c.walls.length); return L.length?L[Math.floor(R()*L.length)]:null; };
      const midCell=()=>{ const L=cells.filter(c=>free(c)&&!c.walls.length); return L.length?L[Math.floor(R()*L.length)]:(cells.filter(free)[0]||null); };
      const onWall=(c,m,h,depth,y,box,extra)=>{ if(!c) return null; const [a,cc]=c.walls[Math.floor(R()*c.walls.length)]||[0,-1]; const off=S/2-depth/2-0.06; taken.add(c.u+','+c.v);
        const it=add(c.u,c.v,Object.assign({m,x:wx(c.u)+a*off,y:y||0,z:wz(c.v)+cc*off,ry:Math.atan2(-a,-cc),h,box},extra||{})); return it; };
      const inMid=(c,m,h,ry,extra,box)=>{ if(!c) return null; taken.add(c.u+','+c.v); return add(c.u,c.v,Object.assign({m,x:wx(c.u)+(R()-0.5)*0.4,z:wz(c.v)+(R()-0.5)*0.4,ry:ry==null?R()*6.28:ry,h,box},extra||{})); };
      const wreck=R()<0.35;   // cômodo revirado
      if(r.t==='sala'){ onWall(wallCell(),'Sofa_01',0.9,0.95,0,1);
        onWall(wallCell(),'ArmChair_01',1.0,0.9,0,1,wreck&&R()<0.5?{rx:-Math.PI/2,y:0.45}:null);
        const t=inMid(midCell(),'WoodenTable_01',0.5,null,wreck&&R()<0.4?{rz:Math.PI/2,y:0.3}:null,1); if(t&&!t.rz) add(Math.floor(t.x/S)-SV.OX,Math.floor(t.z/S),{m:'hv_radio',x:t.x,y:0.5,z:t.z,ry:R()*6,h:0.22});
        if(R()<0.3) onWall(wallCell(),'vintage_grandfather_clock_01',2.0,0.45,0,1);
        const wc=cells.filter(c=>c.walls.length)[Math.floor(R()*Math.max(1,cells.filter(c=>c.walls.length).length))]; if(wc&&R()<0.8){ const [a,cc]=wc.walls[0]; add(wc.u,wc.v,{m:'fancy_picture_frame_01',x:wx(wc.u)+a*(S/2-0.04),y:1.25,z:wz(wc.v)+cc*(S/2-0.04),ry:Math.atan2(-a,-cc),h:0.8}); } }
      else if(r.t==='cozinha'){ const c=midCell(); const t=inMid(c,'WoodenTable_01',0.78,R()<0.5?0:Math.PI/2,wreck&&R()<0.5?{rz:Math.PI/2,y:0.4}:null,1);
        if(t){ for(const s of [-1,1]){ const over=wreck&&R()<0.6; add(Math.floor(t.x/S)-SV.OX,Math.floor(t.z/S),{m:'WoodenChair_01',x:t.x+(t.ry?s*0.75:0),z:t.z+(t.ry?0:s*0.75),ry:(t.ry||0)+(s>0?Math.PI:0)+(over?0.6:0),h:0.95,rx:over?-Math.PI/2:0,y:over?0.22:0}); }
          if(!t.rz) add(Math.floor(t.x/S)-SV.OX,Math.floor(t.z/S),{m:'hv_bottles',x:t.x+0.2,y:0.78,z:t.z,ry:R()*6,h:0.28}); }
        const ar=SVC.list.find(q=>q.b===b.n&&q.room==='cozinha'&&q.type==='armario_coz'); if(ar) add(ar.u,ar.v,{m:'hv_microwave',x:ar.x,y:0.9,z:ar.z,ry:ar.ry+Math.PI,h:0.3}); }
      else if(r.t==='quarto'){ onWall(wallCell(),svPhOk('GothicBed_01')&&R()<0.6?'GothicBed_01':'old_bed_frame',1.0,1.9,0,1);
        const wc=cells.filter(c=>c.walls.length); if(wc.length&&R()<0.7){ const c=wc[Math.floor(R()*wc.length)], [a,cc]=c.walls[0]; add(c.u,c.v,{m:'ornate_mirror_01',x:wx(c.u)+a*(S/2-0.05),y:1.0,z:wz(c.v)+cc*(S/2-0.05),ry:Math.atan2(-a,-cc),h:1.0}); }
        const co=SVC.list.find(q=>q.b===b.n&&q.room==='quarto'&&q.type==='comoda'); if(co) add(co.u,co.v,{m:R()<0.5?'Lantern_01':'mantel_clock_01',x:co.x,y:0.85,z:co.z,ry:R()*6,h:0.3});
        const mc=midCell(); if(mc&&R()<0.6) add(mc.u,mc.v,{m:'hv_books',x:wx(mc.u)+(R()-0.5),z:wz(mc.v)+(R()-0.5),ry:R()*6,h:0.2}); }
      else if(r.t==='banheiro'){ const c=wallCell(); if(c){ const [a,cc]=c.walls[0]; taken.add(c.u+','+c.v); add(c.u,c.v,{fx:'vaso',x:wx(c.u)+a*(S/2-0.4),z:wz(c.v)+cc*(S/2-0.4),ry:Math.atan2(-a,-cc),box:1}); }
        const c2=wallCell(); if(c2){ const [a,cc]=c2.walls[0]; taken.add(c2.u+','+c2.v); add(c2.u,c2.v,{fx:R()<0.5?'banheira':'pia',x:wx(c2.u)+a*(S/2-0.42),z:wz(c2.v)+cc*(S/2-0.42),ry:Math.atan2(-a,-cc),box:1}); } }
      // pós-apocalipse: sangue e papéis no chão
      for(const c of cells){ if(R()<0.09) add(c.u,c.v,{fx:'sangue',x:wx(c.u)+(R()-0.5)*1.2,z:wz(c.v)+(R()-0.5)*1.2,ry:R()*6,s:0.8+R()*1.2,k:Math.floor(R()*5)}); if(R()<0.14) add(c.u,c.v,{fx:'papel',x:wx(c.u)+(R()-0.5)*1.4,z:wz(c.v)+(R()-0.5)*1.4,ry:R()*6}); } } }
  for(const [k,a] of SVDC.byChunk) SVDC.byChunk.set(k,a.filter(Boolean)); }
{ const sp=svcPlace; svcPlace=function(){ const r=sp.apply(this,arguments); try{ svDecorPlace(); }catch(e){ console.warn('[Bunker] sobrevivência: móveis de decoração',e); } return r; }; }
// banheiro e manchas: geometria simples
const SVFXM={};
function svFxMats(){ if(SVFXM.por) return SVFXM; SVFXM.por=new THREE.MeshPhongMaterial({color:0xe8e8e2,shininess:90,specular:0x888888});
  const L=new THREE.TextureLoader(); SVFXM.st=[1,2,3,10,12].map(n=>{ const t=L.load('img/tex/stain_'+String(n).padStart(2,'0')+'.png'); return svLam({map:t,transparent:true,depthWrite:false,color:0x5a0a08,polygonOffset:true,polygonOffsetFactor:-2}); });
  { const cv=document.createElement('canvas'); cv.width=64; cv.height=64; const c=cv.getContext('2d'); c.fillStyle='#d8d2c0'; c.fillRect(6,4,52,56); c.fillStyle='#8a8478'; for(let i=0;i<8;i++) c.fillRect(12,10+i*6,40-Math.random()*16,2);
    SVFXM.pap=svLam({map:new THREE.CanvasTexture(cv),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}); }
  SVFXM.plane=new THREE.PlaneGeometry(1,1); SVFXM.plane.rotateX(-Math.PI/2); return SVFXM; }
function svFxChunk(g,items){ const F=svFxMats(), M=svMats(); const por=[], st=[[],[],[],[],[]], pap=[];
  for(const it of items){ if(!it.fx) continue; const c=Math.cos(it.ry||0), s=Math.sin(it.ry||0), at=(fw,y,sw,h,d)=>[it.x+s*fw+c*sw,y,it.z+c*fw-s*sw];   // fw: para a frente (para dentro do cômodo)
    if(it.fx==='vaso'){ const p=at(0,0.22,0); por.push([p[0],0.22,p[2],0.42,0.44,0.55,it.ry]); const q=at(-0.3,0.62,0); por.push([q[0],0.62,q[2],0.44,0.42,0.18,it.ry]); }
    else if(it.fx==='pia'){ const p=at(0,0.8,0); por.push([p[0],0.82,p[2],0.6,0.16,0.45,it.ry]); const q=at(-0.05,0.4,0); por.push([q[0],0.4,q[2],0.16,0.8,0.16,it.ry]); }
    else if(it.fx==='banheira'){ const p=at(0.05,0.28,0); por.push([p[0],0.28,p[2],1.7,0.56,0.8,it.ry]); }
    else if(it.fx==='sangue') st[it.k%5].push([it.x,0.02,it.z,it.s,1,it.s,it.ry]);
    else if(it.fx==='papel') pap.push([it.x,0.015,it.z,0.28,1,0.36,it.ry]); }
  svInst(M.box,F.por,por,g); F.st.forEach((m,i)=>svInst(F.plane,m,st[i],g)); svInst(F.plane,F.pap,pap,g); }
{ const mc=svcMeshChunk; svcMeshChunk=function(g,ci,cj){ const r=mc.apply(this,arguments);
    try{ const items=(SVDC.byChunk.get(ci+','+cj)||[]).filter(it=>it.m); const L=SVC.byChunk.get(ci+','+cj)||[];
      for(const c of L){ const T=SVLT[c.type]; if(c.nd||!T.model||!svPhOk(T.model)) continue; const [w,h,d]=T.m; items.push({m:T.model,x:c.x,z:c.z,ry:Math.atan2(c.ix-c.x,c.iz-c.z),w,h,d}); }
      svPhChunk(g,items); svFxChunk(g,SVDC.byChunk.get(ci+','+cj)||[]); }catch(e){ console.warn('[Bunker] sobrevivência: móveis 3D',e); } return r; }; }
// colisão dos móveis grandes perto do jogador (propBoxes é a lista de caixas do jogo)
v9On('frame',dt=>{ if(CUR!=='surv'){ if(SVDC.mine.length){ for(const b of SVDC.mine){ const i=propBoxes.indexOf(b); if(i>=0) propBoxes.splice(i,1); } SVDC.mine=[]; } return; }
  SVDC.t-=dt||0.016; if(SVDC.t>0) return; SVDC.t=0.5; for(const b of SVDC.mine){ const i=propBoxes.indexOf(b); if(i>=0) propBoxes.splice(i,1); } SVDC.mine=[];
  const pu=Math.floor(P.pos.x/S)-SV.OX, pv=Math.floor(P.pos.z/S);
  for(let a=-1;a<=1;a++) for(let c=-1;c<=1;c++){ const L=SVDC.byChunk.get((Math.floor(pu/SV.CK)+a)+','+(Math.floor(pv/SV.CK)+c)); if(!L) continue;
    for(const it of L){ if(!it.box||Math.hypot(it.x-P.pos.x,it.z-P.pos.z)>14) continue; let hw=0.4, hd=0.4;
      if(it.m&&svPhOk(it.m)){ const f=svPhFit(it.m), [sx,,sz]=svPhScale(it); const w=f.size.x*sx/2, d=f.size.z*sz/2, cs=Math.abs(Math.cos(it.ry||0)), sn=Math.abs(Math.sin(it.ry||0)); hw=w*cs+d*sn; hd=w*sn+d*cs; }
      else if(it.fx==='banheira'){ const cs=Math.abs(Math.cos(it.ry)); hw=cs>0.5?0.85:0.4; hd=cs>0.5?0.4:0.85; }
      const b={x0:it.x-hw*0.9,x1:it.x+hw*0.9,z0:it.z-hd*0.9,z1:it.z+hd*0.9,on:true}; propBoxes.push(b); SVDC.mine.push(b); } } });

/* ---------------- portas das casas ---------------- */
const SVHD={locked:new Set()};
function svCityDoors(){ SVHD.locked=new Set(); SVBM.silent=true;
  try{ for(const b of SV.bld){ if(b.type!=='casa'||!b.door) continue; const [u,v]=b.door, gx=u+SV.OX; if(grid[v][gx]!=='.') continue;
      const p=svPlace('door',gx,v,b.side<2?1:2); p.city=true; p.b=b.n; const home=SV.spawn&&SV.spawn.home===b; const r=Math.random();
      p.locked=!home&&r<0.25; p.open=!p.locked&&(home?false:r>0.8); p.max=p.hp=p.locked?1500:300; svPieceGrid(p,true); svDoorPose(p,true);
      if(p.locked) SVHD.locked.add(b.n); svDoorIt(p); } } finally{ SVBM.silent=false; } }
function svDoorIt(p){ const it=p.it; if(!it) return; it.hold=false;
  Object.defineProperty(it,'hold',{get(){ return !!(p.locked&&svHasTool(['gazua'])); },configurable:true});
  it.text=()=>{ if(!p.locked) return `${PRESS} para ${p.open?'fechar':'abrir'} a porta`; const g=svHasTool(['gazua']);
    return g?`Trancada · ${HOLD} para usar a gazua (${g.dur} ${g.dur===1?'uso':'usos'})`+(p.pickT>0?` · ${Math.round(p.pickT/2.4*100)}%`:''):'Trancada · gazua, golpes (machado, marreta, pé de cabra…) ou explosivo'; };
  it.use=()=>{ if(p.locked){ try{ Snd.ui('deny'); Snd.sample('door_metal',{vol:0.4,rate:1.4}); }catch(e){} toast('A porta está trancada.',{bad:true}); return; } svDoorToggle(p); };
  it.holdUse=dt=>{ if(!p.locked) return; p.pickT=(p.pickT||0)+dt; if(Math.random()<dt*4) try{ Snd.ui('tick'); }catch(e){}
    if(p.pickT>=2.4){ p.pickT=0; svToolUse(['gazua']); if(Math.random()<0.65){ p.locked=false; SVHD.locked.delete(p.b); try{ Snd.sample('door_metal',{vol:0.7}); }catch(e){} banner('Destrancada','A fechadura cedeu',''); svDoorToggle(p); }
      else { try{ Snd.ui('deny'); }catch(e){} toast('A gazua escorregou. Tente de novo.'); } } }; }
v9On('frame',()=>{ if(CUR!=='surv'||IN.use) return; for(const p of SVBM.pieces) if(p.pickT) p.pickT=0; });
// recomeço: as portas voltam (com trancas novas) depois que a construção limpa as peças
{ const b0=svBegin; svBegin=function(){ const r=b0.apply(this,arguments); try{ svCityDoors(); }catch(e){ console.warn('[Bunker] sobrevivência: portas',e); } return r; }; }
// porta da cidade demolida dá tábuas (não devolve "metade do custo")
{ const rm=svRemovePiece; svRemovePiece=function(p,refund){ if(p&&p.city&&refund){ refund=false; svStackIn(SVB.items,{id:'madeira',q:1+Math.floor(Math.random()*2)}); svStackIn(SVB.items,{id:'pregos',q:2}); } if(p&&p.city) SVHD.locked.delete(p.b); return rm.call(this,p,refund); }; }
// bater na porta (ou em qualquer peça) quando o golpe não pega zumbi
function svPieceAhead(r){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); for(let d=0.4;d<=r;d+=0.2){ const x=Math.floor((P.pos.x+fx*d)/S), z=Math.floor((P.pos.z+fz*d)/S); const p=SVBM.byCell.get(x+','+z); if(p) return p; if(!inB(x,z)||grid[z][x]==='#'&&!p) return null; } return null; }
function svHitPiece(dmg){ const p=svPieceAhead(2.3); if(!p||(p.t==='door'&&p.open)) return false; svDamagePiece(p,dmg); try{ Snd.sample(p.tier===0?'wood_break':'hit_metal',{vol:0.7,rate:1+Math.random()*0.2}); svNoise(P.pos.x,P.pos.z,22); shake(0.08); }catch(e){}
  if(SVBM.pieces.includes(p)&&p.locked&&Math.random()<0.25) toast(`Porta: ${Math.round(p.hp/p.max*100)}%`); return true; }
{ const s0=svStrike; svStrike=function(){ const r=s0.apply(this,arguments); if(!r&&!SVH.wOnly){ const M=SVB.melee?SVMEL[SVB.melee.id]:null; const dm=M?55*M.dmg*(SVB.melee.id==='machado'||SVB.melee.id==='marreta'?1.5:1):16; if(svHitPiece(dm)&&M&&SVB.melee){ SVB.melee.dur-=1; if(SVB.melee.dur<=0){ banner(M.n+' quebrou','Voltou para os punhos','red'); SVB.melee=null; } } } return r; }; }
{ const k0=knifeStrike; knifeStrike=function(heavy){ const r=k0.apply(this,arguments); if(!r&&CUR==='surv'){ const M=SVB.melee?SVMEL[SVB.melee.id]:null; svHitPiece((M?55*M.dmg:30)*(heavy?1.6:1)); } return r; }; }
// explosões derrubam peças e portas por perto
{ const ex=explode; explode=function(p,radius){ const r=ex.apply(this,arguments); if(CUR==='surv'&&p){ for(const q of SVBM.pieces.slice()){ const d=Math.hypot((q.gx+0.5)*S-p.x,(q.gz+0.5)*S-p.z); if(d<(radius||3)+1.2) svDamagePiece(q,1400*(1-d/((radius||3)+1.2))+250); } try{ svNoise(p.x,p.z,90); }catch(e){} } return r; }; }
// casas trancadas: o que tem dentro é melhor
{ const sc=svcSearch; svcSearch=function(c){ const first=c&&!c.items; if(first) c.rich=c.b>=0&&!!SVHD.wasLocked&&SVHD.wasLocked.has(c.b); const r=sc.apply(this,arguments);
    if(first&&c.rich&&c.items){ const extra=svRoll(c.type); const RARE=[['kit',1],['antibiotico',0.8],['m_trilha',0.4],['gazua',0.8],['w:python',0.4],['w:m1911',0.6],['m:p9',1,10,20],['m:p357',0.7,6,12],['pecas',1,1,3],['granada',0.3]];
      if(Math.random()<0.6){ const tot=RARE.reduce((s,e)=>s+e[1],0); let x=Math.random()*tot; for(const e of RARE){ x-=e[1]; if(x<=0){ const key=e[0]; if(key.startsWith('w:')) extra.push({id:'w',w:key.slice(2),mag:Math.floor(WEAPONS[key.slice(2)].mag*0.5)}); else extra.push({id:key,q:e[2]?e[2]+Math.floor(Math.random()*((e[3]||e[2])-e[2]+1)):1}); break; } } }
      for(const it of extra){ it.rv=0; c.items.push(it); } if(SVI.open&&SVI.cont===c) svInvDraw(); }
    return r; }; }
// guarda quais casas começaram trancadas (o loot melhor vale mesmo depois de abrir a porta)
{ const cd=svCityDoors; svCityDoors=function(){ const r=cd.apply(this,arguments); SVHD.wasLocked=new Set(SVHD.locked); return r; }; }
CMDS.sv_portas={d:'sv_portas · quantas casas têm porta e quantas estão trancadas',f:()=>{ const ps=SVBM.pieces.filter(p=>p.city); cprint(`${ps.length} portas · ${ps.filter(p=>p.locked).length} trancadas · ${ps.filter(p=>p.open).length} abertas`); }};
