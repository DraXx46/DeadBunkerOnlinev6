/* ================= v9 · SOBREVIVÊNCIA · CIDADE CHEIA: GRAMA, MATO, ENTULHO E SINAIS DO FIM =================
   · grama alta nos quintais, parques e mata; moitas encostadas nas cercas e paredes; mato saindo das rachaduras das calçadas e
     da beira do asfalto (o mesmo sistema de tufos do 7.9, em cartões cruzados)
   · quintais: pneus velhos, tambores, galões, botijões, carrinho de carga; parques e mata: pedras e troncos caídos
   · ruas: carros cobertos com lona, tábuas e entulho, sacos de lixo na guia, papéis, manchas de sangue perto dos carros
   · barricadas de sacos de areia e tambores deixadas por quem tentou resistir (delegacia, hospital, bombeiros e base do exército),
     com caixas de munição vazias e máscaras de gás largadas
   · alguns carros ficaram queimados (lataria preta)
   · tudo sai da semente da cidade (é sempre igual); móveis grandes e carros cobertos têm colisão perto do jogador (95) */
function svPropsPlace(){ const W=SV.CW, H=SV.CH, R=svRng((SV.seed*40503+17)>>>0), id=(u,v)=>v*W+u, inC=(u,v)=>u>=0&&v>=0&&u<W&&v<H;
  const wx=u=>(u+SV.OX)*S+S/2, wz=v=>v*S+S/2; const add=(u,v,it)=>{ const k=svCK(u,v); let a=SVDC.byChunk.get(k); if(!a) SVDC.byChunk.set(k,a=[]); a.push(it); };
  const used=new Set(); for(const c of SVC.list) used.add(c.u+','+c.v);
  const NB=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let v=1;v<H-1;v++) for(let u=1;u<W-1;u++){ const k=id(u,v); if(SV.SK[k]) continue; const gk=SV.GK[k]; if(used.has(u+','+v)) continue; const x=wx(u)+(R()-0.5)*1.2, z=wz(v)+(R()-0.5)*1.2, ry=R()*6.28, r=R();
    if(gk===SVG.grass){ const nearFence=NB.some(([a,c])=>SV.SK[id(u+a,v+c)]===SVS.fence);
      if(r<0.012) add(u,v,{m:'old_tyre',x,z,ry,h:0.25,rx:R()<0.7?0:Math.PI/2,y:0});
      else if(r<0.019) add(u,v,{m:R()<0.5?'Barrel_01':'barrel_03',x,z,ry,h:0.95,box:1,rz:R()<0.25?Math.PI/2:0,y:0});
      else if(r<0.025) add(u,v,{m:'metal_jerrycan',x,z,ry,h:0.42});
      else if(r<0.029) add(u,v,{m:'propane_tank',x,z,ry,h:0.65});
      else if(r<0.031) add(u,v,{m:'hand_truck',x,z,ry,h:1.2,rx:-1.2,y:0.1});
      else if(r<0.034&&!nearFence) add(u,v,{m:'boulder_01',x,z,ry,h:0.5,box:1}); }
    else if(gk===SVG.park){ if(r<0.02) add(u,v,{m:'boulder_01',x,z,ry,h:0.7,box:1}); else if(r<0.03) add(u,v,{m:'dead_tree_trunk',x,z,ry,h:0.6,box:1}); }
    else if(gk===SVG.forest){ if(r<0.025) add(u,v,{m:'dead_tree_trunk',x,z,ry,h:0.7,box:1}); else if(r<0.045) add(u,v,{m:'boulder_01',x,z,ry,h:0.4+R()*0.8,box:1}); }
    else if(gk===SVG.road){ if(r<0.006) add(u,v,{fx:'tabuas',x,z,ry}); else if(r<0.011) add(u,v,{fx:'sangue',x,z,ry,s:1+R()*2,k:Math.floor(R()*5)}); else if(r<0.02) add(u,v,{fx:'papel',x,z,ry});
      else if(r<0.0225&&NB.some(([a,c])=>SV.GK[id(u+a,v+c)]===SVG.side)) add(u,v,{m:'covered_car',x:wx(u),z:wz(v),ry:NB.some(([a,c])=>a&&SV.GK[id(u+a,v)]===SVG.side)?0:Math.PI/2,h:1.5,box:1}); }
    else if(gk===SVG.side){ if(r<0.012) add(u,v,{fx:'saco',x,z,ry}); else if(r<0.022) add(u,v,{fx:'papel',x,z,ry}); }
    else if(gk===SVG.conc){ if(r<0.008) add(u,v,{m:R()<0.5?'Barrel_01':'barrel_03',x,z,ry,h:0.95,box:1}); else if(r<0.012) add(u,v,{fx:'tabuas',x,z,ry}); else if(r<0.02) add(u,v,{fx:'papel',x,z,ry}); } }
  // barricadas na frente dos lugares onde houve resistência
  for(const b of SV.bld){ if(!['delegacia','hospital','bombeiros','comando','arsenal'].includes(b.type)||!b.door) continue; const [du,dv]=b.door, o=b.side===0?[0,-1]:b.side===1?[0,1]:b.side===2?[-1,0]:[1,0];
    const ax=o[1]!==0; for(let s=-3;s<=3;s++){ if(Math.abs(s)<=1) continue; const u=du+o[0]*3+(ax?s:0), v=dv+o[1]*3+(ax?0:s); if(!inC(u,v)||SV.SK[id(u,v)]) continue;
      add(u,v,{fx:'sandbag',x:wx(u),z:wz(v),ry:ax?0:Math.PI/2}); }
    for(let i=0;i<3;i++){ const u=du+o[0]*(4+Math.floor(R()*3))+(ax?Math.floor(R()*7)-3:0), v=dv+o[1]*(4+Math.floor(R()*3))+(ax?0:Math.floor(R()*7)-3); if(!inC(u,v)||SV.SK[id(u,v)]) continue;
      add(u,v,{m:i===0?'ammo_box':i===1?'old_gas_mask':'Barrel_01',x:wx(u)+(R()-0.5),z:wz(v)+(R()-0.5),ry:R()*6,h:i===0?0.3:i===1?0.25:0.95,box:i===2?1:0}); } } }
{ const dp=svDecorPlace; svDecorPlace=function(){ const r=dp.apply(this,arguments); try{ svPropsPlace(); }catch(e){ console.warn('[Bunker] sobrevivência: entulho',e); } return r; }; }
// entulho simples: tábuas, sacos de lixo, sacos de areia
{ const fc=svFxChunk; svFxChunk=function(g,items){ const r=fc.apply(this,arguments); const M=svMats(); if(!SVM.bag) SVM.bag=new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true});
    if(!SVM.sand) SVM.sand=new THREE.MeshLambertMaterial({color:0x9a8a64,flatShading:true});
    const tab=[], bags=[], sand=[];
    for(const it of items){ const c=Math.cos(it.ry||0), s=Math.sin(it.ry||0);
      if(it.fx==='tabuas') for(let i=0;i<3;i++){ const a=(it.ry||0)+i*0.7; tab.push([it.x+Math.cos(a)*0.3,0.04+i*0.05,it.z+Math.sin(a)*0.3,1.6,0.05,0.2,a,[0x8a6a48,0x6a5038,0x9a7a52][i]]); }
      else if(it.fx==='saco') bags.push([it.x,0.22,it.z,0.32,0.4,0.3,it.ry,[0x1a1a1c,0x22262a,0x2a3a2a][Math.floor(Math.abs(it.x*7))%3]]);
      else if(it.fx==='sandbag') for(let row=0;row<3;row++) for(let i=0;i<3;i++){ const o=-0.65+i*0.65+(row%2?0.32:0); if(o>0.9) continue; sand.push([it.x+c*o,0.16+row*0.27,it.z-s*o,0.62,0.28,0.42,it.ry,0xffffff]); } }
    svInst(M.box,M.woodT,tab,g); svInst(M.ico,SVM.bag,bags,g); svInst(M.ico,SVM.sand,sand,g); return r; }; }
// grama, moitas e mato nas rachaduras (uma vez por pedaço da cidade)
const SVVEG={done:new Set()};
function svVegChunk(ci,cj){ const key=ci+','+cj; if(SVVEG.done.has(key)||typeof vegBuild!=='function') return; SVVEG.done.add(key);
  const n=SV.CK, W=SV.CW, H=SV.CH, u0=ci*n, v0=cj*n, id=(u,v)=>v*W+u, grass=[], dry=[], leaf=[], q=(typeof CFG!=='undefined'&&(CFG.potato||CFG.quality<0.85))?0.5:1;
  const R=svRng((SV.seed^(ci*92821)^(cj*68917))>>>0);
  const hasWall=(u,v)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([a,c])=>{ const s=SV.SK[id(u+a,v+c)]; return s===SVS.wall||s===SVS.fence||s===SVS.win; });
  for(let v=Math.max(1,v0);v<Math.min(v0+n,H-1);v++) for(let u=Math.max(1,u0);u<Math.min(u0+n,W-1);u++){ const k=id(u,v), gk=SV.GK[k], s=SV.SK[k]; if(s&&s!==SVS.tree) continue; const bx=(u+SV.OX)*S, bz=v*S;
    const put=(list,per,sc)=>{ let m=per*q; while(m>0){ if(m<1&&R()>m) break; list.push([bx+0.15+R()*1.7,bz+0.15+R()*1.7,(sc||1)*(0.8+R()*0.5)]); m-=1; } };
    if(gk===SVG.grass){ put(grass,2.2,1.15); if(R()<0.25) put(dry,1,1); if(hasWall(u,v)&&R()<0.45) put(leaf,1,1.2); }
    else if(gk===SVG.park){ put(grass,1.6,1.0); if(R()<0.08) put(leaf,1,1.3); }
    else if(gk===SVG.forest){ put(grass,1.4,1.25); put(dry,0.6,1.1); if(R()<0.22) put(leaf,1.4,1.4); }
    else if(gk===SVG.dirt){ put(dry,0.8,0.9); }
    else if(gk===SVG.side){ if(R()<0.07) put(dry,1,0.6); }
    else if(gk===SVG.conc){ if(R()<0.04) put(dry,1,0.6); }
    else if(gk===SVG.road){ const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,c])=>SV.GK[id(u+a,v+c)]===SVG.side); if(edge&&R()<0.06) put(dry,1,0.55); } }
  try{ if(grass.length) vegBuild('surv',grass,'grass'); if(dry.length) vegBuild('surv',dry,'dry'); if(leaf.length) vegBuild('surv',leaf,'leaf'); }catch(e){ console.warn('[Bunker] sobrevivência: grama',e); } }
{ const bc=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc.apply(this,arguments); try{ svVegChunk(ci,cj); }catch(e){} return g; }; }
