/* ================= v9 · SOBREVIVÊNCIA · BASE (construção, etapa 2) =================
   · custo das peças cai pela metade (arredonda para cima, mínimo 1)
   · peças se ligam sem vão: parede, porta, janela, barricada, cerca e portão desenham um braço até a borda da célula na direção
     de quem está do lado (outra peça sua que aponta para ela, ou parede/janela/cerca da cidade que não corre paralela), e a parede
     e a cerca da cidade também esticam até a peça construída (svWallBoxes embrulhado; o fc das cercas no 81 chama svBbCityExt).
     O mesmo braço entra na colisão (CELLBOX vira lista; porta/portão abertos usam propBoxes) e no tiro. Pôr ou tirar peça
     refaz as vizinhas (svBbTouch) e o pedaço da cidade do lado (svWdRebuild, uma vez por quadro)
   · paredes da cidade: no modo construir, mirando numa parede/janela/cerca rachada, E conserta (custo pela parte que falta);
     mirando no buraco de uma que caiu, E restaura igual à original (svBbRestoreCity: volta SK, grade, colisão, vidro inteiro,
     tira escombros de dentro e refaz o pedaço; o telhado que caiu não volta). Restaurada sai do SVWD.gone e o salvar já entende
   · peças novas: Piso (madeira/chapa/concreto, fica embaixo das outras peças em SVBB.fl, o chão sobe um pouco, esconde a grama),
     Pilar (segura teto na própria célula e nas 4 do lado) e Escada de mão (encosta num teto seu; E sobe para o teto e E perto da
     ponta desce). Em cima do teto: chão = altura do teto (embrulho de floorAt), anda só pelos tetos, pisar fora cai, zumbi não
     alcança nem empurra, tiro passa por cima das paredes, não dá para usar o que está embaixo nem construir
   · salvar: d.bbfl (pisos). Cooperativo: 'svfl'/'svfr' piso, 'svwr' parede restaurada, 'svwh' parede consertada */

const SVBB={fl:new Map(),flA:null,flM:{},rq:new Set(),bz:new Set(),up:false,cl:null,fall:null,cg:null,cgK:-1,upMsg:0,flPc:0};
const SVBB_CON=new Set(['wall','door','win','barr','fence','gate']);
const SVBB_D=[[1,0],[-1,0],[0,-1],[0,1]];   /* leste, oeste, norte (-z), sul (+z) */
const SVBB_LD=[null,[1,0],[0,1],[-1,0],[0,-1]];   /* escada: ax 1..4 = para onde ela encosta */

/* ---------------- custo pela metade + peças novas ---------------- */
for(const t in SVPC){ const D=SVPC[t]; if(D&&D.cost) D.cost=D.cost.map(c=>c.map(([id,q])=>[id,Math.max(1,Math.ceil(q/2))])); }
Object.assign(SVPC,{
  floor:{n:'Piso',hp:[1,1,1],cost:[[['madeira',2],['pregos',1]],[['sucata',2],['pregos',1]],[['tijolo',2]]]},
  pillar:{n:'Pilar',hp:[320,760,1700],cost:[[['madeira',2],['pregos',1]],[['sucata',2],['pregos',1]],[['tijolo',3]]],gh:[0.42,WH,0.42]},
  ladder:{n:'Escada',hp:[120,300],cost:[[['madeira',2],['pregos',2]],[['sucata',3]]],pn:'Escada de mão'}
});
SVBNM.floor='Piso'; SVBNM.pillar='Pilar'; SVBNM.ladder='Escada';
try{ Object.assign(SVXBI,{floor:'M3 15l9-5 9 5-9 5z M3 15v2l9 5 9-5v-2 M7.5 12.5l9 5 M12 10l9 5',pillar:'M8 3h8 M8 21h8 M10 3v18 M14 3v18 M7 6h10 M7 18h10',ladder:'M7 21L10 3 M14 21L17 3 M8.5 16h6.6 M9.2 11.5h6.6 M9.9 7h6.6'}); }catch(e){}
{ const g=SVBG.find(q=>q.k.includes('wall')); if(g){ g.k.unshift('floor'); const i=g.k.indexOf('roof'); g.k.splice(i<0?g.k.length:i,0,'pillar'); g.k.push('ladder'); } }
SVBSLOT.length=0; for(const g of SVBG) SVBSLOT.push(...g.k);
const SVBB_RC={cerca:[['madeira',2],['pregos',1]],alambrado:[['sucata',2]],p:[['tijolo',2],['madeira',1]],b:[['tijolo',3]],c:[['sucata',3],['pregos',1]],k:[['tijolo',3],['sucata',1]]};

/* ---------------- quem liga com quem ---------------- */
function svBbCK(x,z){ return svCellKey(x,z); }
function svBbPc(x,z){ const p=SVBM.byCell.get(svCellKey(x,z)); return p&&!p.city?p:null; }
function svBbIsCon(p){ return !!p&&!p.city&&SVBB_CON.has(p.t); }
/* ligações da parede/cerca da cidade sem contar as peças construídas: [leste, oeste, norte, sul], 'full' (parede cheia) ou null */
function svBbCityBase(u,v){ if(!SV.SK||u<0||v<0||u>=SV.CW||v>=SV.CH) return null; const k=v*SV.CW+u, s=SV.SK[k];
  if(s===SVS.wall||s===SVS.win){ if(SV.BI[k]<0) return 'full';
    const free=(a,c)=>{ const uu=u+a, vv=v+c; return uu>=0&&vv>=0&&uu<SV.CW&&vv<SV.CH&&SV.SK[vv*SV.CW+uu]===SVS.none&&SV.BI[vv*SV.CW+uu]===SV.BI[k]; };
    const con=(a,c)=>svIsBW(u+a,v+c)||(free(a,c)&&svIsBW(u-a,v-c));
    let r=SVBB_D.map(([a,c])=>con(a,c)); if(!r.some(Boolean)) r=SV.WD[k]===2?[false,false,true,true]:[true,true,false,false]; return r; }
  if(s===SVS.fence){ const fc=(a,c)=>{ const uu=u+a, vv=v+c; if(uu<0||vv<0||uu>=SV.CW||vv>=SV.CH) return false; const q=SV.SK[vv*SV.CW+uu]; return q===SVS.fence||q===SVS.wall||q===SVS.win; };
    let r=SVBB_D.map(([a,c])=>fc(a,c)); if(!r.some(Boolean)) r=SV.WD[k]===2?[false,false,true,true]:[true,true,false,false]; return r; }
  return null; }
function svBbDi(a,c){ return a>0?0:a<0?1:c<0?2:3; }
/* a peça p desenha braço na direção (a,c) (perpendicular ao comprimento dela)? */
function svBbArm(p,a,c){ const x=p.gx+a, z=p.gz+c, q=svBbPc(x,z);
  if(q) return svBbIsCon(q)&&q.ax===(a?1:2);   /* a vizinha aponta para cá: o braço fecha o canto */
  const u=x-SV.OX, B=svBbCityBase(u,z); if(!B) return false; if(B==='full') return true;
  if(B[svBbDi(-a,-c)]) return true;   /* a da cidade já vem até a borda */
  const along=p.ax===1?(B[0]&&B[1]):(B[2]&&B[3]); return !along; }   /* corre paralela à peça: não liga (não fecha o corredor) */
/* a célula da cidade (u,v) estica até a borda na direção (a,c) por causa da peça construída do lado? (usada no 81 e no embrulho abaixo) */
function svBbCityExt(u,v,a,c){ if(typeof SVBM==='undefined'||!SVBM.pieces.length||CUR!=='surv') return false; const p=svBbPc(u+a+SV.OX,v+c); if(!svBbIsCon(p)) return false;
  if(p.ax===(a?1:2)) return true; return svBbArm(p,-a,-c); }
{ const wb=svWallBoxes; svWallBoxes=function(u,v){ const out=wb.apply(this,arguments); if(!out||typeof SVBM==='undefined'||!SVBM.pieces.length||CUR!=='surv') return out;
    const B=svBbCityBase(u,v); if(!B||B==='full') return out; const ad=SVBB_D.map(([a,c],i)=>!B[i]&&svBbCityExt(u,v,a,c)); if(!ad.some(Boolean)) return out;
    const E=B[0]||ad[0], Wst=B[1]||ad[1], N=B[2]||ad[2], So=B[3]||ad[3], h=SV.WT/2, X0=(u+SV.OX)*S, Z0=v*S, cx=X0+S/2, cz=Z0+S/2, r=[];
    if(E||Wst) r.push([Wst?X0:cx-h,cz-h,E?X0+S:cx+h,cz+h]);
    if(N||So){ if(E||Wst){ if(N) r.push([cx-h,Z0,cx+h,cz-h]); if(So) r.push([cx-h,cz+h,cx+h,Z0+S]); } else r.push([cx-h,N?Z0:cz-h,cx+h,So?Z0+S:cz+h]); }
    return r; }; }
function svBbArmDirs(p){ if(!svBbIsCon(p)) return []; return SVBB_D.filter(([a,c])=>(p.ax===1?c!==0:a!==0)&&svBbArm(p,a,c)); }

/* ---------------- desenho do braço (mesmo material e perfil da peça) ---------------- */
function svBbProf(p){ const M=svMats(), T=p.tier|0, wood=M.woodT, metalW=M.wallT.c||M.metal, brick=M.wallT.b||M.wall, mat=T===0?wood:T===1?metalW:brick, tc=T===0?0xb08a62:T===1?0x9aa0a4:0xd8b8a0;
  if(p.t==='wall') return [{h:WH,th:T===2?0.32:0.14,m:mat,c:tc}];
  if(p.t==='door') return [{h:WH,th:0.22,m:mat,c:tc}];
  if(p.t==='win') return [{h:WH,th:T===2?0.32:0.16,m:mat,c:tc}];
  if(p.t==='barr') return T===0?[{y0:0.3,h:1.9,th:0.08,m:wood,c:0x8a6a48}]:[{h:2.2,th:T===2?0.3:0.08,m:T===2?brick:metalW,c:tc}];
  if(p.t==='fence'||p.t==='gate'){ const hh=p.t==='gate'?(T===2?1.5:1.35):1.1;
    if(T===0) return [{y0:0.27,h:0.1,th:0.05,m:wood,c:tc},{y0:0.77,h:0.1,th:0.05,m:wood,c:tc}];
    if(T===1) return [{y0:0.05,h:hh-0.1,th:0.02,m:M.net,c:null},{y0:hh-0.08,h:0.05,th:0.05,m:M.metal,c:0x8a9094}];
    return [{h:hh-0.04,th:0.28,m:brick,c:0xd8b8a0}]; }
  return []; }
function svBbArmsMesh(p,g){ const dirs=svBbArmDirs(p); if(!dirs.length) return; const pr=svBbProf(p);
  for(const [a,c] of dirs) for(const f of pr){ const L=S/2+(f.th>0.1?0:0.02), h=f.h-0.004, y=(f.y0||0)+h/2;
    const o=new THREE.Mesh(a?new THREE.BoxGeometry(L,h,f.th):new THREE.BoxGeometry(f.th,h,L),f.c!=null?svPcTint(f.m,f.c):f.m); o.position.set(a*L/2,y,c*L/2); o.castShadow=o.receiveShadow=true; o.userData.bbArm=1; g.add(o); } }

/* ---------------- colisão do braço ---------------- */
function svBbArmBoxes(p){ if(p._ab){ for(const b of p._ab){ b.on=false; const k=propBoxes.indexOf(b); if(k>=0) propBoxes.splice(k,1); } p._ab=null; }
  if(!SVBM.pieces.includes(p)) return; const dirs=svBbArmDirs(p); if(!dirs.length) return;
  const X0=p.gx*S, Z0=p.gz*S, cx=X0+S/2, cz=Z0+S/2, hh=p.t==='fence'||p.t==='gate'?0.1:0.16, L=[];
  for(const [a,c] of dirs) L.push(a>0?[cx,cz-hh,X0+S,cz+hh]:a<0?[X0,cz-hh,cx,cz+hh]:c>0?[cx-hh,cz,cx+hh,Z0+S]:[cx-hh,Z0,cx+hh,cz]);
  const i=p.gz*MW+p.gx, ch=grid[p.gz][p.gx];
  if(ch!=='.'){ const cur=CELLBOX.get(i), base=cur==null?[]:Array.isArray(cur[0])?cur.slice():[cur]; CELLBOX.set(i,base.concat(L)); }
  else { p._ab=L.map(q=>({x0:q[0],z0:q[1],x1:q[2],z1:q[3],on:true,svArm:1})); propBoxes.push(...p._ab); } }

/* ---------------- pilar e escada ---------------- */
function svBbPillarMesh(p){ const M=svMats(), T=p.tier|0, g=new THREE.Group(), B=(w,h,d,m,x,y,z,col)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),svPcTint(m,col)); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; g.add(o); return o; };
  if(T===0){ B(0.3,WH,0.3,M.woodT,0,WH/2,0,0x9a7650); B(0.42,0.12,0.42,M.woodT,0,0.06,0,0x6a4a30); for(const s of [-1,1]){ const br=B(0.08,0.9,0.08,M.woodT,s*0.32,WH-0.4,0,0x7a5a3a); br.rotation.z=s*0.7; const b2=B(0.08,0.9,0.08,M.woodT,0,WH-0.4,s*0.32,0x7a5a3a); b2.rotation.x=-s*0.7; } }
  else if(T===1){ B(0.24,WH,0.04,M.metal,0,WH/2,-0.1,0x6a6e70); B(0.24,WH,0.04,M.metal,0,WH/2,0.1,0x6a6e70); B(0.04,WH,0.2,M.metal,0,WH/2,0,0x5a5e60); B(0.4,0.04,0.4,M.metal,0,0.02,0,0x4a4e50); B(0.4,0.04,0.4,M.metal,0,WH-0.02,0,0x4a4e50); }
  else { B(0.4,WH-0.3,0.4,M.flat,0,(WH-0.3)/2+0.15,0,0xb8b0a4); B(0.52,0.15,0.52,M.flat,0,0.075,0,0xa8a094); B(0.52,0.15,0.52,M.flat,0,WH-0.075,0,0xa8a094); }
  g.position.set((p.gx+0.5)*S,0,(p.gz+0.5)*S); return g; }
const SVBB_LB=0.85, SVBB_LH=WH+0.55;   /* pé da escada a 0,85 m da borda; ponta passa 0,55 m do teto */
function svBbLadderMesh(p){ const M=svMats(), T=p.tier|0, g=new THREE.Group(), d=SVBB_LD[p.ax]||SVBB_LD[1], pv=new THREE.Group(), L=Math.hypot(SVBB_LB,SVBB_LH), m=T===0?M.woodT:M.metal, col=T===0?0x9a7650:0x7a7e80;
  pv.position.set(S/2-SVBB_LB,0,0); pv.rotation.z=-Math.atan2(SVBB_LB,SVBB_LH); g.add(pv); const mt=svPcTint(m,col), mr=svPcTint(m,T===0?0x8a6a48:0x6a6e70);
  for(const s of [-1,1]){ const r=new THREE.Mesh(new THREE.BoxGeometry(0.07,L,0.09),mt); r.position.set(0,L/2,s*0.24); r.castShadow=true; r.receiveShadow=true; pv.add(r); }
  for(let y=0.3;y<L-0.25;y+=0.3){ const r=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.48,6),mr); r.rotation.x=Math.PI/2; r.position.set(0.01,y,0); r.castShadow=true; pv.add(r); }
  g.rotation.y=d[0]>0?0:d[0]<0?Math.PI:d[1]>0?-Math.PI/2:Math.PI/2; g.position.set((p.gx+0.5)*S,0,(p.gz+0.5)*S); return g; }
/* ponta de cima (na borda) e pé da escada, em coordenadas do mundo */
function svBbLadPts(p){ const d=SVBB_LD[p.ax]||SVBB_LD[1], cx=(p.gx+0.5)*S, cz=(p.gz+0.5)*S;
  return {d,top:{x:cx+d[0]*S/2,z:cz+d[1]*S/2},foot:{x:cx+d[0]*(S/2-SVBB_LB-0.45),z:cz+d[1]*(S/2-SVBB_LB-0.45)}}; }
/* em qual teto a escada chega (a célula da frente, ou a de depois se a da frente for parede) */
function svBbLadRoof(p){ const d=SVBB_LD[p.ax]||SVBB_LD[1]; for(let n=1;n<=2;n++){ const r=SVRF.by.get(svCellKey(p.gx+d[0]*n,p.gz+d[1]*n)); if(r&&!SVRF.fall.some(F=>F.r===r)) return r;
    if(n===1){ const c=at(p.gx+d[0],p.gz+d[1]); if(c!=='#'&&c!=='W'&&c!=='k') return null; } } return null; }
function svBbGrid(p,on){ const i=p.gz*MW+p.gx, cx=(p.gx+0.5)*S, cz=(p.gz+0.5)*S;
  if(p.t==='pillar'){ grid[p.gz][p.gx]=on?'#':'.'; if(on) CELLBOX.set(i,[cx-0.22,cz-0.22,cx+0.22,cz+0.22]); else CELLBOX.delete(i); flowDirty=true; return; }
  if(p.box){ p.box.on=false; const k=propBoxes.indexOf(p.box); if(k>=0) propBoxes.splice(k,1); p.box=null; }
  if(on){ const d=SVBB_LD[p.ax]||SVBB_LD[1], a=S/2-SVBB_LB-0.05, b=S/2-0.02, w=0.3;
    const x0=d[0]?cx+d[0]*Math.min(a,b)*1:cx-w, x1=d[0]?cx+d[0]*Math.max(a,b):cx+w, z0=d[1]?cz+d[1]*Math.min(a,b):cz-w, z1=d[1]?cz+d[1]*Math.max(a,b):cz+w;
    p.box={x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),on:true,svLad:1}; propBoxes.push(p.box); } }
{ const pm=svPieceMesh; svPieceMesh=function(p){ if(p&&p.t==='pillar') return svBbPillarMesh(p); if(p&&p.t==='ladder') return svBbLadderMesh(p);
    const g=pm.apply(this,arguments); try{ if(p&&g&&svBbIsCon(p)&&!p.bpHolo&&CUR==='surv') svBbArmsMesh(p,g); }catch(e){ console.warn('[Bunker] base: braço',e); } return g; }; }
{ const pg=svPieceGrid; svPieceGrid=function(p,on){ if(p&&(p.t==='pillar'||p.t==='ladder')) return svBbGrid(p,on);
    const r=pg.apply(this,arguments); try{ if(p&&svBbIsCon(p)&&CUR==='surv'){ if(on) svBbArmBoxes(p); else if(p._ab) svBbArmBoxes(p); } }catch(e){ console.warn('[Bunker] base: colisão',e); } return r; }; }
/* pilar segura teto na célula dele e nas 4 do lado */
{ const rs=svRfSupport; svRfSupport=function(x,z){ if(rs.apply(this,arguments)) return true; for(const [dx,dz] of [[0,0],...SVBB_D]){ const p=SVBM.byCell.get(svCellKey(x+dx,z+dz)); if(p&&p.t==='pillar') return true; } return false; }; }

/* ---------------- vizinhas refeitas quando muda alguma coisa ---------------- */
function svBbTouch(gx,gz,rad){ rad=rad||1; if(CUR!=='surv'||!SV.SK) return;
  for(const p of SVBM.pieces){ if(!svBbIsCon(p)) continue; const d=Math.abs(p.gx-gx)+Math.abs(p.gz-gz); if(d<1||d>rad) continue; SVBB.bz.add(p); }
  for(let dz=-rad;dz<=rad;dz++) for(let dx=-rad;dx<=rad;dx++){ if(Math.abs(dx)+Math.abs(dz)>rad) continue; const u=gx+dx-SV.OX, v=gz+dz; if(u<0||v<0||u>=SV.CW||v>=SV.CH) continue; const s=SV.SK[v*SV.CW+u];
    if(s===SVS.wall||s===SVS.win||s===SVS.fence){ try{ svWdBox(u,v); }catch(e){} SVBB.rq.add(svWdCK(u,v)); } } }
function svBbFlush(){ if(SVBB.bz.size){ const L=[...SVBB.bz]; SVBB.bz.clear(); for(const p of L){ if(!SVBM.pieces.includes(p)) continue; try{ svPieceRedraw(p); svPieceGrid(p,true); }catch(e){ console.warn('[Bunker] base: vizinha',e); } } }
  if(SVBB.rq.size){ const K=[...SVBB.rq]; SVBB.rq.clear(); try{ svWdRebuild(K); }catch(e){ console.warn('[Bunker] base: pedaço',e); } } }
{ const p0=svPlace; svPlace=function(t,gx,gz,ax){ const p=p0.apply(this,arguments); try{ if(p&&CUR==='surv'){ if(svBbIsCon(p)) svBbTouch(p.gx,p.gz,1); if(p.t==='ladder') svBbLadInit(p); } }catch(e){ console.warn('[Bunker] base: pôr',e); } return p; }; }
{ const rm=svRemovePiece; svRemovePiece=function(p,refund){ const was=p&&SVBM.pieces.includes(p), con=svBbIsCon(p); const r=rm.apply(this,arguments);
    try{ if(was&&CUR==='surv'){ if(con){ svBbArmBoxes(p); svBbTouch(p.gx,p.gz,1); } if(p.it2){ const j=interacts.indexOf(p.it2); if(j>=0) interacts.splice(j,1); } if(p.t==='ladder'){ svBbGrid(p,false); if(SVBB.cl&&SVBB.cl.p===p) SVBB.cl=null; } } }catch(e){ console.warn('[Bunker] base: tirar',e); } return r; }; }
/* parede da cidade caiu: as peças até 2 células de distância podem mudar de ligação */
{ const wd=svWdDestroy; svWdDestroy=function(k,src){ const r=wd.apply(this,arguments); try{ if(r&&CUR==='surv'&&SVBM.pieces.length&&!SVWD.quiet){ const u=k%SV.CW, v=(k/SV.CW)|0; svBbTouch(u+SV.OX,v,2); } }catch(e){} return r; }; }
v9On('frame',()=>{ if(CUR!=='surv') return; if(SVBB.bz.size||SVBB.rq.size) svBbFlush(); });

/* ---------------- piso ---------------- */
function svBbFlArr(){ if(!SVBB.flA||SVBB.flA.length!==MW*MH){ SVBB.flA=new Uint8Array(MW*MH); for(const f of SVBB.fl.values()) SVBB.flA[f.gz*MW+f.gx]=f.tier+1; } return SVBB.flA; }
const SVBB_FT=[0.06,0.05,0.1];   /* altura do piso por material */
function svBbFlMesh(f){ const M=svMats(), T=f.tier, k='t'+T; let m=SVBB.flM[k]; if(!m) m=SVBB.flM[k]=svPcTint(T===0?M.woodT:T===1?M.metal:M.flat,T===0?0xa8805a:T===1?0x8a8e90:0xb4aca0);
  const h=SVBB_FT[T], o=new THREE.Mesh(new THREE.BoxGeometry(S-0.02,h,S-0.02),m); o.position.set((f.gx+0.5)*S,h/2,(f.gz+0.5)*S); o.receiveShadow=true; o.castShadow=false; o.userData.k7ns=1; return o; }
function svBbFlPut(gx,gz,tier,net){ const key=svCellKey(gx,gz); let f=SVBB.fl.get(key); tier=clamp(tier|0,0,2);
  if(f){ if(f.tier===tier) return f; f.tier=tier; MAPG.surv.remove(f.mesh); f.mesh.geometry.dispose(); }
  else { f={gx,gz,tier}; SVBB.fl.set(key,f); }
  f.mesh=svBbFlMesh(f); MAPG.surv.add(f.mesh); svBbFlArr()[gz*MW+gx]=tier+1; svBbGrassDirty();
  if(net!==false&&typeof svCoSend==='function') try{ svCoSend('svfl',[gx,gz,tier]); }catch(e){} return f; }
function svBbFlDel(gx,gz,net){ const key=svCellKey(gx,gz), f=SVBB.fl.get(key); if(!f) return false; SVBB.fl.delete(key); MAPG.surv.remove(f.mesh); f.mesh.geometry.dispose(); svBbFlArr()[gz*MW+gx]=0; svBbGrassDirty();
  if(net!==false&&typeof svCoSend==='function') try{ svCoSend('svfr',[gx,gz]); }catch(e){} return true; }
function svBbFlClear(){ for(const f of SVBB.fl.values()){ try{ MAPG.surv.remove(f.mesh); f.mesh.geometry.dispose(); }catch(e){} } SVBB.fl.clear(); SVBB.flA=null; svBbGrassDirty(); }
function svBbGrassDirty(){ try{ if(typeof SVGR!=='undefined') SVGR.pc=-1; }catch(e){} }
if(typeof svGrMask==='function'){ const gm=svGrMask; svGrMask=function(){ const r=gm.apply(this,arguments); try{ if(SVBB.fl.size&&SVGR.texD){ const W=SV.CW, H=SV.CH; for(const f of SVBB.fl.values()){ const u=f.gx-SV.OX, v=f.gz; if(u>=0&&v>=0&&u<W&&v<H) SVGR.texD[(v*W+u)*4]=0; } SVGR.tex.needsUpdate=true; } SVGR.pc=SVBM.pieces.length; }catch(e){} return r; }; }
/* mira no chão: onde a linha do olhar bate no chão (até 6 m); senão a célula da frente */
function svBbGroundCell(A){ const o=camera.position, d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  if(d.y<-0.08){ const t=(o.y-0.02)/(-d.y); if(t<6.5){ const x=o.x+d.x*t, z=o.z+d.z*t; return {x:Math.floor(x/S),z:Math.floor(z/S)}; } }
  return A&&inB(A.bx,A.bz)?{x:A.bx,z:A.bz}:null; }
function svBbFlWhy(x,z){ if(!inB(x,z)) return 'fora do mapa'; const u=x-SV.OX; if(u<0||u>=SV.CW||z<0||z>=SV.CH) return 'fora da cidade'; const k=z*SV.CW+u, s=SV.SK[k];
  if(SV.GK[k]===SVG.water) return 'em cima da água não dá'; if(s===SVS.tree) return 'a árvore está no caminho'; if(s===SVS.car||s===SVS.pump) return 'tem coisa no caminho';
  if(s===SVS.wall||s===SVS.win) return 'em cima da parede não dá'; if(SV.BI[k]>=0&&!SVWD.gone.has(k)&&SV.GK[k]===SVG.floor) return 'aqui já tem chão'; return ''; }
const SVBBF={};
SVBBF.floor=function(A,gh){ const c=svBbGroundCell(A), C=SVPC.floor; SVBM.act=null; if(!c){ gh.visible=false; return 'Piso: olhe para o chão onde quer pôr'; }
  const ex=SVBB.fl.get(svCellKey(c.x,c.z)), nm=['madeira','chapa','concreto'];
  gh.visible=true; gh.scale.set(S,0.1,S); gh.position.set((c.x+0.5)*S,0.05,(c.z+0.5)*S);
  if(ex){ gh.material.color.setHex(0xffd24a); if(ex.tier<2){ const cost=C.cost[ex.tier+1]; SVBM.act={k:'flup',f:ex,cost}; return `Piso de ${nm[ex.tier]} · E: melhorar para ${nm[ex.tier+1]} (${svCostTxt(cost)}) · demolir (4) tira`; }
    return `Piso de concreto · no máximo · demolir (4) tira`; }
  const why=svBbFlWhy(c.x,c.z), ok=!why&&svCostOk(C.cost[0]); gh.material.color.setHex(ok?0x6aff8a:0xff5a4a);
  if(IN.edges.has('fire')){ if(ok&&svHasTool(['martelo'])){ svCostTake(C.cost[0]); svToolUse(['martelo']); svBbFlPut(c.x,c.z,0); try{ Snd.repair?Snd.repair(0,(c.x+0.5)*S,(c.z+0.5)*S):Snd.place(); svNoise(P.pos.x,P.pos.z,8); }catch(e){} } else try{ Snd.ui('deny'); }catch(e){} }
  return `Piso de madeira · ${svCostTxt(C.cost[0])}`+(why?' · '+why:''); };
/* o chão sobe a altura do piso (pé não afunda); em cima do teto o chão é o teto */
function svBbRoofTop(r){ return WH+(r.tier===2?0.2:0.06); }
{ const f0=floorAt; floorAt=function(x,z){ if(CUR==='surv'){ const cX=Math.floor(x/S), cZ=Math.floor(z/S);
      if(SVBB.up&&x===P.pos.x&&z===P.pos.z){ const r=SVRF.by.get(svCellKey(cX,cZ)); if(r) return svBbRoofTop(r); }   /* só o jogador (zumbi embaixo continua no chão) */
      if(SVBB.fl.size&&cX>=0&&cZ>=0&&cX<MW&&cZ<MH){ const t=svBbFlArr()[cZ*MW+cX]; if(t) return f0(x,z)+SVBB_FT[t-1]; } }
    return f0(x,z); }; }

/* ---------------- escada: subir e descer ---------------- */
function svBbLadInit(p){ const live=()=>CUR==='surv'&&SVBM.pieces.includes(p)&&!SVBM.on&&!SVBB.cl&&G.state==='playing';
  p.it={get x(){ return svBbLadPts(p).foot.x; }, get z(){ return svBbLadPts(p).foot.z; }, r:1.5, enabled:()=>live()&&!SVBB.up,
    text:()=>svBbLadRoof(p)?`${PRESS} para subir no teto`:'Escada: precisa encostar num teto seu', use:()=>svBbClimb(p,true)}; interacts.push(p.it);
  p.it2={bbUp:1, get x(){ return svBbLadPts(p).top.x; }, get z(){ return svBbLadPts(p).top.z; }, r:1.6, enabled:()=>live()&&SVBB.up, text:()=>`${PRESS} para descer pela escada`, use:()=>svBbClimb(p,false)}; interacts.push(p.it2); }
function svBbClimb(p,up){ const r=svBbLadRoof(p); if(up&&!r){ toast('A escada precisa encostar num teto seu.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  if(SVV&&SVV.on) return; const L=svBbLadPts(p), dur=up?1.25:1.05, top=r?svBbRoofTop(r):WH+0.06;
  const lx=r?(r.gx+0.5)*S-L.d[0]*0.4:L.top.x, lz=r?(r.gz+0.5)*S-L.d[1]*0.4:L.top.z;   /* desce 0,6 m para dentro da célula do teto */
  SVBB.cl={p,up,t:0,dur,top,a:{x:P.pos.x,z:P.pos.z,y:up?0:top},foot:L.foot,edge:L.top,land:{x:lx,z:lz},d:L.d,st:0};
  SVBB.up=false; P.vx=P.vz=0; P.vy=0; P.y=up?0:top; IN.ads=false; Wp.reloading=false; try{ if(VMA.on) vmaStop(true); }catch(e){}
  if(SVBM.on) svBuildToggle(false); try{ Snd.sample(p.tier===0?'wood_break':'door_metal',{vol:0.12,rate:2.4}); }catch(e){} }
function svBbClimbTick(dt){ const C=SVBB.cl; C.t+=dt; const k=Math.min(1,C.t/C.dur), e=k*k*(3-2*k), F=C.foot, E=C.edge, D=C.land; let x, z, y;
  if(C.up){ if(k<0.12){ const u=k/0.12; x=lerp(C.a.x,F.x,u); z=lerp(C.a.z,F.z,u); y=0; }
    else if(k<0.82){ const u=(k-0.12)/0.7; x=lerp(F.x,E.x-C.d[0]*0.35,u); z=lerp(F.z,E.z-C.d[1]*0.35,u); y=u*(C.top+0.05); }
    else { const u=(k-0.82)/0.18; x=lerp(E.x-C.d[0]*0.35,D.x,u); z=lerp(E.z-C.d[1]*0.35,D.z,u); y=C.top+Math.sin(u*Math.PI)*0.12; } }
  else { if(k<0.2){ const u=k/0.2; x=lerp(C.a.x,E.x-C.d[0]*0.3,u); z=lerp(C.a.z,E.z-C.d[1]*0.3,u); y=C.top; }
    else { const u=(k-0.2)/0.8; x=lerp(E.x-C.d[0]*0.3,F.x,u); z=lerp(E.z-C.d[1]*0.3,F.z,u); y=C.top*(1-u); } }
  const st=Math.floor(k*9); if(st!==C.st){ C.st=st; try{ Snd.sample(C.p.tier===0?'step_wood':'hit_metal',{vol:0.18,rate:1.6+Math.random()*0.3})||Snd.step(false); }catch(e){} }
  P.pos.x=x; P.pos.z=z; P.y=Math.max(0,y); P.vx=P.vz=0; P.vy=0; void e;
  if(k>=1){ SVBB.cl=null; if(C.up&&svBbLadRoof(C.p)){ SVBB.up=true; P.y=0; P.pos.x=D.x; P.pos.z=D.z; if(G.t>SVBB.upMsg){ SVBB.upMsg=G.t+60; toast('No teto: zumbi não alcança. Pisar fora da beirada cai.'); } }
    else { SVBB.up=false; P.y=0; P.pos.x=F.x; P.pos.z=F.z; } try{ Snd.sample('jump_land',{vol:0.35})||Snd.step(); }catch(e){} } }
/* lá em cima: anda pelos tetos, cai na beirada; zumbi não empurra nem bate */
function svBbUpBlock(x,z){ if(SVRF.by.has(svCellKey(x,z))) return false; const u=x-SV.OX; if(u<0||z<0||u>=SV.CW||z>=SV.CH) return true; const k=z*SV.CW+u, bi=SV.BI[k];
  if(bi>=0){ const b=SV.bld[bi]; if(b&&!b.noRoof) return true; } return false; }
{ const c0=collide; collide=function(p,r,solid,props){ if(CUR==='surv'&&p===P.pos&&(SVBB.up||SVBB.cl)){ if(SVBB.cl) return; const c0x=Math.floor(p.x/S), c0z=Math.floor(p.z/S);
      for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){ const x=c0x+dx, z=c0z+dz; if(svBbUpBlock(x,z)) pushOutBox(p,r,x*S,z*S,x*S+S,z*S+S); } return; }
    return c0.apply(this,arguments); }; }
{ const up0=updatePlayer; updatePlayer=function(dt){ if(CUR!=='surv'||(!SVBB.up&&!SVBB.cl&&!SVBB.fall)) return up0.apply(this,arguments);
    if(P.down||G.state!=='playing'){ if(SVBB.cl){ SVBB.cl=null; P.y=0; } }
    const hid=[]; if(SVBB.up||SVBB.cl) for(const z of zombies){ if(z.state==='inside'&&!z.dead){ z.state='svBbHid'; hid.push(z); } }
    let r; try{ r=up0.apply(this,arguments); } finally{ for(const z of hid) if(z.state==='svBbHid') z.state='inside'; }
    if(SVBB.cl){ svBbClimbTick(Math.min(dt||0.016,0.05)); return r; }
    if(SVBB.up){ const r0=SVRF.by.get(svCellKey(Math.floor(P.pos.x/S),Math.floor(P.pos.z/S)));
      if(!r0){ /* saiu da beirada (ou o teto caiu): a altura vira pulo e a gravidade puxa */ let h=WH+0.06; for(const [dx,dz] of [[0,0],...SVBB_D,[1,1],[1,-1],[-1,1],[-1,-1]]){ const q=SVRF.by.get(svCellKey(Math.floor(P.pos.x/S)+dx,Math.floor(P.pos.z/S)+dz)); if(q){ h=svBbRoofTop(q); break; } }
        SVBB.up=false; P.y+=h-floorAt(P.pos.x,P.pos.z); P.vy=Math.min(P.vy,0); SVBB.fall={h:P.y}; } }
    else if(SVBB.fall&&P.y<=0.001){ const h=SVBB.fall.h; SVBB.fall=null; try{ shake(clamp(h*0.08,0.1,0.35)); Snd.sample('body_fall',{vol:0.5,rate:1.2}); }catch(e){} if(h>2.4&&P.crouch<0.5) try{ hurtPlayer(Math.round((h-2.2)*9)); }catch(e){} }
    return r; }; }
{ const tc=tzCanHit; tzCanHit=function(z,T){ if(CUR==='surv'&&T&&T.key==='me'&&(SVBB.up||(SVBB.cl&&P.y>1.6))) return false; return tc.apply(this,arguments); }; }
{ const ui=updateInteract; updateInteract=function(dt){ if(CUR!=='surv'||(!SVBB.up&&!SVBB.cl)) return ui.apply(this,arguments); const hid=[];
    for(let i=interacts.length-1;i>=0;i--){ const o=interacts[i]; if(SVBB.cl||!o.bbUp){ hid.push([i,o]); interacts.splice(i,1); } }
    try{ return ui.apply(this,arguments); } finally{ for(let k=hid.length-1;k>=0;k--) interacts.splice(hid[k][0],0,hid[k][1]); } }; }
{ const nf=svcNearFrame; svcNearFrame=function(){ const r=nf.apply(this,arguments); if(CUR==='surv'&&(SVBB.up||SVBB.cl)) SVC.near=null; return r; }; }
/* tiro de cima passa por cima das paredes e dos tetos (só abaixo da altura do teto é que bate) */
{ const bb=bulletBlock; bulletBlock=function(x,z,yw){ if(CUR==='surv'&&yw>WH+0.08&&(SVBB.up||SVRF.list.length)){ if(SVRF.by.has(svCellKey(x,z))||svBbPc(x,z)) return false; const u=x-SV.OX;
      if(u>=0&&z>=0&&u<SV.CW&&z<SV.CH){ const k=z*SV.CW+u, bi=SV.BI[k], s=SV.SK[k]; if(s===SVS.fence||s===SVS.car||(bi>=0&&SV.bld[bi]&&SV.bld[bi].noRoof&&s!==SVS.tree)) return false; } }
    return bb.apply(this,arguments); }; }
{ const ba=svBuildToggle; svBuildToggle=function(on){ if(CUR==='surv'&&(SVBB.up||SVBB.cl)&&(on==null?!SVBM.on:on)){ toast('Desça do teto para construir.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; } return ba.apply(this,arguments); }; }
{ const a0=svAttack; svAttack=function(){ if(SVBB.cl) return; return a0.apply(this,arguments); }; }
{ const f0=fire; fire=function(){ if(SVBB.cl&&CUR==='surv') return; return f0.apply(this,arguments); }; }
{ const b0=busy; busy=function(){ if(SVBB.cl&&CUR==='surv') return true; return b0.apply(this,arguments); }; }
v9On('reset',()=>{ SVBB.up=false; SVBB.cl=null; SVBB.fall=null; });

/* escada: fantasma e regra (encosta num teto seu) */
SVBBF.ladder=function(A,gh){ const C=SVPC.ladder, fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), dx=Math.abs(fx)>Math.abs(fz)?Math.sign(fx):0, dz=dx?0:Math.sign(fz), ax=dx>0?1:dz>0?2:dx<0?3:4;
  let x=A.bx, z=A.bz; const h=A.hit; if(h&&h.d<3.2){ x=h.x-dx; z=h.z-dz; }   /* encostado no que está na frente */
  const q={gx:x,gz:z,ax}, r=svBbLadRoof(q), free=svCanPlace(x,z), ok=!!r&&free&&svCostOk(C.cost[0]);
  const cx=(x+0.5)*S+dx*(S/2-SVBB_LB/2), cz=(z+0.5)*S+dz*(S/2-SVBB_LB/2); gh.visible=true; gh.scale.set(dx?SVBB_LB:0.6,SVBB_LH,dz?SVBB_LB:0.6); gh.position.set(cx,SVBB_LH/2,cz); gh.material.color.setHex(ok?0x6aff8a:0xff5a4a); SVBM.act=null;
  if(IN.edges.has('fire')){ if(ok&&svHasTool(['martelo'])){ svCostTake(C.cost[0]); svToolUse(['martelo']); svPlace('ladder',x,z,ax); try{ svNoise(P.pos.x,P.pos.z,8); }catch(e){} } else try{ Snd.ui('deny'); }catch(e){} }
  return `Escada de mão · ${svCostTxt(C.cost[0])}`+(!r?' · encoste numa parede com teto seu em cima (olhe para ela)':free?'':' · sem espaço aqui'); };

/* ---------------- paredes da cidade: consertar e restaurar ---------------- */
function svBbRc(q){ const base=(SVBB_RC[q.kd]||SVBB_RC.p).map(x=>x.slice()); if(q.s===SVS.win) base.push(['sucata',1]); return base; }
function svBbGoneName(q){ return q.s===SVS.win?'janela':(SVWDK[q.kd]?SVWDK[q.kd].n:'parede').toLowerCase(); }
/* buraco na frente: anda pela linha do olhar até 3,6 m */
function svBbGoneAim(){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let last=-1;
  for(let d=0.4;d<=3.6;d+=0.15){ const gx=Math.floor((P.pos.x+fx*d)/S), gz=Math.floor((P.pos.z+fz*d)/S); if(!inB(gx,gz)) return null; const u=gx-SV.OX; if(u<0||gz<0||u>=SV.CW||gz>=SV.CH) return null; const k=gz*SV.CW+u; if(k===last) continue; last=k;
    const q=SVWD.gone.get(k); if(q) return {q,gx,gz,u,v:gz,d}; if(grid[gz][gx]!=='.') return null; } return null; }
function svBbCellBoxesOf(q){ const u=q.k%SV.CW, v=(q.k/SV.CW)|0, s0=SV.SK[q.k]; SV.SK[q.k]=q.s; let b; try{ b=svCellBoxOne(u,v); } finally{ SV.SK[q.k]=s0; } if(b==null) b=[(u+SV.OX)*S,v*S,(u+SV.OX)*S+S,v*S+S]; return Array.isArray(b[0])?b:[b]; }
function svBbGhostCity(q){ if(!SVBB.cg){ SVBB.cg=new THREE.Group(); SVBB.cg.renderOrder=5; MAPG.surv.add(SVBB.cg); SVBB.cgM=new THREE.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:0.28,depthWrite:false}); }
  const G0=SVBB.cg; if(!q){ G0.visible=false; SVBB.cgK=-1; return; } G0.visible=true; if(SVBB.cgK===q.k) return; SVBB.cgK=q.k;
  while(G0.children.length){ const o=G0.children.pop(); o.geometry.dispose(); }
  const hgt=q.kd==='cerca'?1.1:q.kd==='alambrado'?1.36:WH; for(const b of svBbCellBoxesOf(q)){ const m=new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.05,b[2]-b[0]),hgt,Math.max(0.05,b[3]-b[1])),SVBB.cgM); m.position.set((b[0]+b[2])/2,hgt/2,(b[1]+b[3])/2); m.renderOrder=5; G0.add(m); } }
function svBbRestoreWhy(g){ const q=g.q; if(SVBM.byCell.has(svCellKey(g.gx,g.gz))) return 'tem uma peça sua no buraco (demolir · 4 tira)';
  const B=svBbCellBoxesOf(q), hit=(x,z,r)=>B.some(b=>x>b[0]-r&&x<b[2]+r&&z>b[1]-r&&z<b[3]+r);
  if(hit(P.pos.x,P.pos.z,0.45)) return 'saia de dentro do buraco'; for(const z of zombies) if(!z.dead&&z.pos&&hit(z.pos.x,z.pos.z,0.4)) return 'tem zumbi no buraco'; return ''; }
function svBbRestoreCity(k,net){ const q=SVWD.gone.get(k); if(!q) return false; const u=k%SV.CW, v=(k/SV.CW)|0, x=u+SV.OX, B=svBbCellBoxesOf(q);
  SV.SK[k]=q.s; grid[v][x]=q.ch; SVWD.gone.delete(k); SVWD.hp.delete(k); if(SV.rmR) SV.rmR.delete(k); flowDirty=true;
  if(q.s===SVS.win){ try{ if(typeof SVZM!=='undefined'&&SVZM.glass.delete(k)){ SVZM.glassVer++; svZGlassApply(true); } }catch(e){} try{ if(typeof SVGW!=='undefined') SVGW.hit.delete(k); }catch(e){} }
  /* escombros parados e montes que ficaram dentro da parede */
  try{ if(typeof SVDB!=='undefined'){ for(const key of new Set([svWdCK(u,v)].concat(SVBB_D.map(([a,c])=>svWdCK(u+a,v+c))))){ const L=SVDB.rec.get(key); if(!L) continue; const n0=L.length;
        for(let i=L.length-1;i>=0;i--){ const R=L[i]; if(B.some(b=>R[1]>b[0]-0.3&&R[1]<b[2]+0.3&&R[3]>b[1]-0.3&&R[3]<b[3]+0.3)) L.splice(i,1); } if(L.length!==n0) svDbBatch(key); } } }catch(e){ console.warn('[Bunker] base: escombros',e); }
  try{ const pf=Math.abs(SV.WD[k]===2?P.pos.x-(x+0.5)*S:P.pos.z-(v+0.5)*S)>0.01?Math.sign(SV.WD[k]===2?P.pos.x-(x+0.5)*S:P.pos.z-(v+0.5)*S):1;
    for(const p of SVC.piles){ if(!B.some(b=>p.x>b[0]-0.35&&p.x<b[2]+0.35&&p.z>b[1]-0.35&&p.z<b[3]+0.35)) continue; if(SV.WD[k]===2) p.x=p.ix=(x+0.5)*S+pf*0.7; else p.z=p.iz=(v+0.5)*S+pf*0.7; if(p.mesh) p.mesh.position.set(p.x,p.mesh.position.y,p.z); if(p.dbc) p.dbc=null; } }catch(e){}
  try{ svWdBox(u,v); }catch(e){} for(const [a,c] of SVBB_D){ const uu=u+a, vv=v+c; if(!svWdIn(uu,vv)) continue; const ss=SV.SK[vv*SV.CW+uu]; if(ss===SVS.wall||ss===SVS.win||ss===SVS.fence) try{ svWdBox(uu,vv); }catch(e){} }
  const keys=[svWdCK(u,v)]; for(const [a,c] of SVBB_D) if(svWdIn(u+a,v+c)) keys.push(svWdCK(u+a,v+c)); const b=q.bi>=0?SV.bld[q.bi]:null; if(b&&b.door) keys.push(svWdCK(b.door[0],b.door[1]));
  try{ svWdRebuild(keys); }catch(e){ console.warn('[Bunker] base: refazer pedaço',e); } svBbTouch(x,v,2); try{ if(typeof SVRF!=='undefined') SVRF.dirty=true; }catch(e){}
  if(net!==false&&typeof svCoSend==='function') try{ svCoSend('svwr',[k]); }catch(e){}
  return {q,b}; }
function svBbRepairCity(k,net){ if(!SVWD.hp.has(k)) return false; SVWD.hp.delete(k); try{ svWdCrackDel(k); }catch(e){} if(net!==false&&typeof svCoSend==='function') try{ svCoSend('svwh',[k]); }catch(e){} return true; }
/* texto e ação do E (chamado no fim do quadro do 93) */
function svBbInfo(t,A,info){ if(CUR!=='surv'||SVBB.up) return info;
  if(t==='demo'){ if(SVBM.hold>0) return info; const h=A.hit; if(h&&h.d<3.2) return info; const c=svBbGroundCell(A), f=c&&SVBB.fl.get(svCellKey(c.x,c.z)); if(!f) return info;
    SVBM.act={k:'flrm',f,cost:[]}; return `Piso de ${['madeira','chapa','concreto'][f.tier]} · E: tirar (devolve metade)`; }
  if(t==='floor'||t==='ladder'||t==='roof'||t==='clean'||t==='bp') return info;
  if(SVBM.act) return info;   /* mirando numa peça sua: consertar/melhorar continua */
  const pre=svWdAim(3.4); if(pre&&SVWD.hp.has(pre.k)){ const mx=svWdMax(pre.k), hp=SVWD.hp.get(pre.k), miss=clamp(1-hp/mx,0,1); if(miss>0.01){ svBbGhostCity(null);
      const q={kd:pre.kd,s:SV.SK[pre.k]}, cost=svBbRc(q).slice(0,1).map(([id,n])=>[id,Math.max(1,Math.ceil(n*miss))]); SVBM.act={k:'cfix',ck:pre.k,cost};
      return `${svWdName(pre.k)} da cidade · ${Math.round(hp/mx*100)}% · E: consertar (${svCostTxt(cost)}) · clique: ${info}`; } }
  const g=svBbGoneAim(); if(g&&!g.q.re){ svBbGhostCity(g.q); const why=svBbRestoreWhy(g), cost=svBbRc(g.q); if(!why) SVBM.act={k:'crest',ck:g.q.k,cost};
    const b=g.q.bi>=0?SV.bld[g.q.bi]:null; return `Buraco de ${svBbGoneName(g.q)} · `+(why?why:`E: restaurar como era (${svCostTxt(cost)})`)+(b&&b.noRoof?' · o telhado não volta':'')+` · clique: ${info}`; }
  svBbGhostCity(null); return info; }
v9On('frame',()=>{ if(SVBB.cg&&SVBB.cg.visible&&(!SVBM.on||CUR!=='surv'||G.state!=='playing'||SVBSLOT[SVBM.sel]==='demo'||!SVBM.act||SVBM.act.k!=='crest')) svBbGhostCity(null); });
{ const ba=svBuildAct; svBuildAct=function(){ const a=SVBM.act; if(!a||!/^(cfix|crest|flup|flrm)$/.test(a.k)) return ba.apply(this,arguments);
    if(a.k==='flrm'){ const f=a.f; if(svBbFlDel(f.gx,f.gz)){ for(const [id,q] of SVPC.floor.cost[f.tier]){ const n=Math.ceil(q/2); if(n>0) svStackIn(SVB.items,{id,q:n}); } try{ Snd.sample('wood_break',{vol:0.5,rate:1.2}); }catch(e){} } SVBM.info=''; SVBM.act=null; return true; }
    if(!svCostOk(a.cost)){ toast('Falta material.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return true; } if(!svHasTool(['martelo'])){ toast('Precisa de um martelo.',{bad:true}); return true; }
    svCostTake(a.cost); svToolUse(['martelo']);
    if(a.k==='flup') svBbFlPut(a.f.gx,a.f.gz,a.f.tier+1);
    else if(a.k==='cfix'){ svBbRepairCity(a.ck); toast('Parede consertada.'); }
    else { const r=svBbRestoreCity(a.ck); if(r){ const u=a.ck%SV.CW, v=(a.ck/SV.CW)|0, cx=(u+SV.OX+0.5)*S, cz=(v+0.5)*S;
        try{ for(let i=0;i<4;i++) wPuff(cx+(Math.random()-0.5)*1.4,0.4+Math.random()*1.6,cz+(Math.random()-0.5)*1.4,1,0x8c8678,0.4,1.6,0.3,0.4); }catch(e){}
        toast(`${svBbGoneName(r.q).replace(/^./,c=>c.toUpperCase())} restaurada.`+(r.b&&r.b.noRoof?' O telhado não volta: cubra com Teto.':'')); svBbGhostCity(null); } }
    try{ Snd.repair?Snd.repair(0,P.pos.x,P.pos.z):Snd.place(); svNoise(P.pos.x,P.pos.z,12); }catch(e){} SVBM.info=''; SVBM.act=null; return true; }; }

/* ---------------- salvar, campanha nova e cooperativo ---------------- */
if(typeof svSaveData==='function'){ const sd=svSaveData; svSaveData=function(){ const d=sd.apply(this,arguments); try{ if(d) d.bbfl=[...SVBB.fl.values()].map(f=>[f.gx,f.gz,f.tier]); }catch(e){} return d; }; }
if(typeof svLoadApply==='function'){ const la=svLoadApply; svLoadApply=function(d){ const r=la.apply(this,arguments); try{ for(const f of (d&&d.bbfl)||[]) svBbFlPut(f[0]|0,f[1]|0,f[2]|0,false); }catch(e){ console.warn('[Bunker] continuar: pisos',e); } return r; }; }
{ const b0=svBegin; svBegin=function(){ svBbFlClear(); SVBB.up=false; SVBB.cl=null; SVBB.fall=null; SVBB.bz.clear(); SVBB.rq.clear(); svBbGhostCity(null); return b0.apply(this,arguments); }; }
if(typeof svCoRecv==='function'){
  svCoRecv('svfl',([gx,gz,t])=>{ svBbFlPut(gx|0,gz|0,t|0,false); });
  svCoRecv('svfr',([gx,gz])=>{ svBbFlDel(gx|0,gz|0,false); });
  svCoRecv('svwr',([k])=>{ svBbRestoreCity(k|0,false); });
  svCoRecv('svwh',([k])=>{ svBbRepairCity(k|0,false); }); }
if(typeof svCoLog==='function'){ const cl=svCoLog; svCoLog=function(t,a){ const L=SVCO.log, put=(k,v)=>{ L.delete(k); L.set(k,v); }, c=(a[0]|0)+','+(a[1]|0);
    if(t==='svfl'){ L.delete('G'+c); put('F'+c,[t].concat(a)); return; } if(t==='svfr'){ if(L.has('F'+c)) L.delete('F'+c); else put('G'+c,[t].concat(a)); return; }
    if(t==='svwr'){ L.delete('w'+(a[0]|0)); put('W'+(a[0]|0),[t].concat(a)); return; } if(t==='svwh') return;
    return cl.apply(this,arguments); }; }

/* ---------------- console ---------------- */
CMDS.sv_base={cheat:1,d:'sv_base · monta uma base de teste na sua frente (paredes, porta, teto, pilar, piso e escada) e dá material',f:()=>{
  for(const [id,q] of [['martelo',1],['madeira',40],['pregos',60],['sucata',30],['tijolo',30]]) svStackIn(SVB.items,{id,q});
  const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), bx=Math.floor((P.pos.x+fx*7)/S), bz=Math.floor((P.pos.z+fz*7)/S); let n=0;
  for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){ const x=bx+dx, z=bz+dz; if(!svCanPlace(x,z)) continue; if(dx===0&&dz===0){ svPlace('pillar',x,z,1); n++; continue; }
    if(dz===-1&&dx===0) { svPlace('door',x,z,1); n++; continue; } svPlace('wall',x,z,dz!==0&&dx===0?1:dx!==0&&dz===0?2:1); n++; }
  for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){ const x=bx+dx, z=bz+dz; if(!SVRF.by.has(svCellKey(x,z))&&svRfSd(x,z)>=0) try{ svRfPlace(x,z,0); }catch(e){} }
  const lx=bx+2, lz=bz; if(svCanPlace(lx,lz)) svPlace('ladder',lx,lz,3);
  for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++) if(!svBbFlWhy(bx+dx,bz+dz)) svBbFlPut(bx+dx,bz+dz,dx===0&&dz===0?2:0);
  cprint(`base de teste: ${n} peças, tetos ${SVRF.list.length}, pisos ${SVBB.fl.size}`); }};
CMDS.sv_teto={cheat:1,d:'sv_teto · sobe (ou desce) do teto mais perto, sem escada',f:()=>{ if(SVBB.up){ SVBB.up=false; P.y=0; cprint('desceu'); return; }
  let best=null, bd=1e9; for(const r of SVRF.list){ const d=Math.hypot((r.gx+0.5)*S-P.pos.x,(r.gz+0.5)*S-P.pos.z); if(d<bd){ bd=d; best=r; } } if(!best){ cprint('nenhum teto'); return; }
  P.pos.x=(best.gx+0.5)*S; P.pos.z=(best.gz+0.5)*S; P.y=0; SVBB.up=true; cprint('no teto'); }};
