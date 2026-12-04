/* ================= v9 · SOBREVIVÊNCIA · ETAPA 1: MUNDO PRÓPRIO E CIDADE =================
   O modo tem uma grade só dele, bem maior que a dos outros mapas, que ENTRA NO LUGAR da grade global quando o mapa
   'surv' é ligado (setMap) e é devolvida quando qualquer outro mapa volta. Os mapas atuais ficam intocados.
   · a cidade começa na coluna SV.OX (x ≥ 112 m): todos os mapas atuais vivem em x < 96 m, então nada deles
     (caixas de colisão, portas, máquinas) aparece dentro da cidade.
   · cidade gerada por semente (cada campanha = uma cidade): avenidas e ruas, calçadas, quarteirões; centro comercial com
     delegacia, bombeiros, hospital, mercado, farmácia, loja de armas, igreja, escola; bairros de casas com quintal e cerca;
     zona industrial (armazéns, oficina, posto); base do exército cercada num canto; parques; mata em volta.
   · desenho em pedaços de SV.CK×SV.CK células: chão pintado numa textura por pedaço e o resto em malhas instanciadas.
     Só os pedaços perto do jogador aparecem (a neblina esconde a borda); cada pedaço é montado na primeira vez que chega perto.
   · caminho dos zumbis com raio limitado (a grade é enorme).
   Grade: '.' chão livre · '#' parede/árvore · 'W' janela (bala passa no meio) · 'k' cerca/bomba (bala passa por cima) · 'c' carro. */
/* material da cidade com luz calculada em cada pixel (Phong sem brilho). O Lambert calcula a luz só nos cantos de cada face:
   numa parede grande a lanterna, a lamparina e os postes acendiam a parede inteira ou não acendiam nada. No modo batata fica o Lambert */
function svLam(o){ return (typeof CFG!=='undefined'&&CFG.potato)?new THREE.MeshLambertMaterial(o):new THREE.MeshPhongMaterial(Object.assign({specular:0x000000,shininess:2},o)); }
const SV={in:false,OX:56,CW:384,CH:384,CK:32,R:2,seed:0,gen:false,save:null,bld:[],chunks:new Map(),GK:null,SK:null,BI:null,rx:[],rz:[],isRX:null,isRZ:null,spawn:null,specials:{}};
const SVG={grass:0,road:1,side:2,floor:3,conc:4,dirt:5,forest:6,park:7,water:8};
// a cidade é sempre a mesma (desenhada por esta semente); o que muda a cada campanha é o ponto de partida, o que tem nos móveis e os zumbis
const SV_MAP_SEED=0x0D8B2611;
const SVS={none:0,wall:1,win:2,fence:3,tree:4,car:5,pump:6,water:7};
/* plantas dos locais especiais: as divisórias de sorteio do mkB saem e entra a planta do tipo (b.zones guarda os cômodos para a decoração do AO).
   Não usa sorteio: só mexe nas células de dentro, então o resto da cidade (e as gravações) continua igual. Porta sempre no lado de cima (z0). */
const SVLAY={igreja:1,delegacia:1,bombeiros:1,hospital:1,escola:1,mercado:1,farmacia:1,armas:1};
function svLayout(b,SK,WD,BI,id){ const {x0,z0,x1,z1,type}=b, w=x1-x0, d=z1-z0, mu=Math.floor((x0+x1)/2), hz=z0+Math.floor(d/2);
  for(let v=z0+1;v<z1;v++) for(let u=x0+1;u<x1;u++){ const k=id(u,v); if(SK[k]===SVS.wall) SK[k]=SVS.none; }
  const hw=(v,ua,ub,gaps)=>{ for(let u=ua;u<=ub;u++){ if(u<=x0||u>=x1||gaps.includes(u)) continue; const k=id(u,v); SK[k]=SVS.wall; WD[k]=1; } };
  const vw=(u,va,vb,gaps)=>{ for(let v=va;v<=vb;v++){ if(v<=z0||v>=z1||gaps.includes(v)) continue; const k=id(u,v); SK[k]=SVS.wall; WD[k]=2; } };
  const Z=(t,a,c,e,f)=>({t,x0:a,z0:c,x1:e,z1:f}); let zones;
  if(type==='igreja'){ hw(z1-4,x1-4,x1-1,[]); vw(x1-4,z1-3,z1-1,[z1-2]); zones=[Z('nave',x0+1,z0+1,x1-1,z1-1),Z('sacristia',x1-3,z1-3,x1-1,z1-1)]; }
  else if(type==='delegacia'){ hw(hz,x0+1,x1-1,[x0+2,mu]); vw(mu-2,hz+1,z1-1,[hz+2]); zones=[Z('recepcao',x0+1,z0+1,x1-1,hz-1),Z('escritorio',x0+1,hz+1,mu-3,z1-1),Z('celas',mu-1,hz+1,x1-1,z1-1)]; }
  else if(type==='bombeiros'){ hw(hz,x0+1,x1-1,[x0+2,x1-2,mu]); vw(mu+1,hz+1,z1-1,[]); zones=[Z('garagem',x0+1,z0+1,x1-1,hz-1),Z('dormitorio',x0+1,hz+1,mu,z1-1),Z('cozinha',mu+2,hz+1,x1-1,z1-1)]; }
  else if(type==='hospital'){ hw(hz,x0+1,x1-1,[x0+2,x1-2,mu-1,mu]); vw(mu-2,hz+1,z1-1,[hz+3]); vw(mu+1,hz+1,z1-1,[hz+3]);
    zones=[Z('recepcao',x0+1,z0+1,x1-1,hz-1),Z('enfermaria',x0+1,hz+1,mu-3,z1-1),Z('corredor',mu-1,hz+1,mu,z1-1),Z('enfermaria',mu+2,hz+1,x1-1,z1-1)]; }
  else if(type==='escola'){ const n=Math.max(2,Math.round((w-1)/7)), cut=[]; for(let i=1;i<n;i++){ let u=x0+Math.round(i*w/n); if(u===mu) u++; cut.push(u); }
    const edges=[x0].concat(cut,[x1]), gaps=[mu]; zones=[Z('patio',x0+1,z0+1,x1-1,hz-1)];
    for(let i=0;i<edges.length-1;i++){ const a=edges[i]+1, c=edges[i+1]-1; gaps.push(Math.floor((a+c)/2)); zones.push(Z('sala',a,hz+1,c,z1-1)); }
    hw(hz,x0+1,x1-1,gaps); for(const u of cut) vw(u,hz+1,z1-1,[]); }
  else if(type==='mercado'){ hw(z1-4,x0+1,x1-1,[x0+3,x1-3]); zones=[Z('loja',x0+1,z0+1,x1-1,z1-5),Z('estoque',x0+1,z1-3,x1-1,z1-1)]; }
  else { hw(z1-4,x0+1,x1-1,[x1-3]); zones=[Z('loja',x0+1,z0+1,x1-1,z1-5),Z('estoque',x0+1,z1-3,x1-1,z1-1)]; }
  b.zones=zones; b.lay=1; }
const SVT={   // tipos de prédio: nome na placa, cor da parede, cor do chão, cor do telhado
  casa:{n:'',w:[0xd8cdb4,0xa8bcb0,0xe0d2b8,0xc2a898,0xd8b890,0x9cb0c4,0xe8e2d4,0xc8a87a],f:'#6b4f36',r:0x5a3a2c},
  loja:{n:'',w:[0x8c7a6a,0x9a8f84,0x7d6f62],f:'#7d7a72',r:0x3a3634},
  bar:{n:'BAR',w:[0x6a4a3a],f:'#5a3c28',r:0x2e2622},
  escritorio:{n:'',w:[0x8a8f96,0x7c838c],f:'#7a7a76',r:0x36383c},
  delegacia:{n:'DELEGACIA',w:[0x5a6a86],f:'#8a8a84',r:0x2a3240},
  bombeiros:{n:'BOMBEIROS',w:[0x9a3a2e],f:'#7a7670',r:0x3a2220},
  hospital:{n:'HOSPITAL',w:[0xd8d6d0],f:'#a8aba8',r:0x5a5e60},
  mercado:{n:'MERCADO',w:[0xc8b890],f:'#9a968a',r:0x4a4436},
  farmacia:{n:'FARMÁCIA',w:[0xcfd8cf],f:'#a0a6a0',r:0x3e4a44},
  armas:{n:'ARMAS & CAÇA',w:[0x5c5040],f:'#6e5a44',r:0x2a241c},
  igreja:{n:'IGREJA',w:[0xe0dccc],f:'#7a6650',r:0x6a3a2a},
  escola:{n:'ESCOLA',w:[0xd6c280],f:'#8a8678',r:0x6a4030},
  posto:{n:'POSTO',w:[0xe0e0d8],f:'#8a8a86',r:0xb02a20},
  oficina:{n:'OFICINA',w:[0x6e6e6a],f:'#5e5e5a',r:0x2e2e2c},
  armazem:{n:'',w:[0x7a7e82,0x8a7a6a],f:'#666662',r:0x44484c},
  quartel:{n:'',w:[0x5e6448],f:'#6a6a5e',r:0x3a3e2c},
  arsenal:{n:'ARSENAL',w:[0x4e5440],f:'#5e5e52',r:0x2e3224},
  hangar:{n:'',w:[0x6a6e60],f:'#5e5e58',r:0x484c40},
  comando:{n:'EXÉRCITO',w:[0x5a6248],f:'#6a6a5e',r:0x34382a}
};
function svRng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }

/* ---------------- gerador ---------------- */
function svGen(seed){
  const W=SV.CW, H=SV.CH, N=W*H, R=svRng(seed), ri=(a,b)=>a+Math.floor(R()*(b-a+1)), pk=a=>a[Math.floor(R()*a.length)];
  const GK=new Uint8Array(N).fill(SVG.forest), SK=new Uint8Array(N), BI=new Int16Array(N).fill(-1), WD=new Uint8Array(N);   // WD: direção da parede/cerca (1 = corre em x, 2 = corre em z)
  const id=(u,v)=>v*W+u, inC=(u,v)=>u>=0&&v>=0&&u<W&&v<H;
  const setG=(u0,v0,u1,v1,k)=>{ for(let v=v0;v<=v1;v++) for(let u=u0;u<=u1;u++) if(inC(u,v)) GK[id(u,v)]=k; };
  const bld=[]; SV.specials={};
  const M=22;   // mata em volta da cidade
  setG(M,M,W-1-M,H-1-M,SVG.grass);
  // ---- ruas: linhas em x (correm em z) e em z (correm em x); a última faixa em x e a primeira em z são largas (base do exército no canto)
  const lines=(lo,hi,bigFirst,bigLast)=>{ const L=[]; let p=lo; let i=0;
    while(true){ const w=(i%3===0)?6:4; L.push({p,w}); const big=(bigFirst&&i===0)||(bigLast&&p+w+60>=hi-4);
      const step=big?60:ri(28,38); if(p+w+step+6>hi){ break; } p+=w+step; i++; }
    const last=L[L.length-1]; if(hi-(last.p+last.w)>8) L.push({p:hi-5,w:5}); return L; };
  const rx=lines(M,W-M,false,true), rz=lines(M,H-M,true,false);
  // ---- rio: troca uma rua leste-oeste da metade sul por um rio de 10 células (20 m) que atravessa o mapa de ponta a ponta
  { let j=-1; for(let i=Math.max(3,Math.floor(rz.length*0.6));i<rz.length-2;i++){ if(rz[i+1].p-rz[i].p>=26){ j=i; break; } }
    if(j>=0){ const r=rz[j]; r.river=true; r.p=r.p-3; r.w=10; } }
  const isRX=new Uint8Array(W), isRZ=new Uint8Array(H);
  for(const r of rx){ for(let u=r.p;u<r.p+r.w;u++) if(u>=0&&u<W) isRX[u]=1; setG(r.p,M,r.p+r.w-1,H-1-M,SVG.road); }
  for(const r of rz){ if(r.river) continue; for(let v=r.p;v<r.p+r.w;v++) if(v>=0&&v<H) isRZ[v]=1; setG(M,r.p,W-1-M,r.p+r.w-1,SVG.road); }
  for(const r of rz) if(r.river) for(let v=r.p;v<r.p+r.w;v++) for(let u=0;u<W;u++){ if(isRX[u]&&u>=M&&u<W-M) continue; GK[id(u,v)]=SVG.water; SK[id(u,v)]=SVS.water; }   // ponte onde as ruas cruzam
  // saídas de terra pela mata (duas, em lados opostos)
  { const rzs=rz.filter(r=>!r.river), a=rzs[Math.floor(rzs.length/2)], b=rx[Math.floor(rx.length/2)]; setG(0,a.p+1,M-1,a.p+a.w-2,SVG.dirt); setG(b.p+1,H-M,b.p+b.w-2,H-1,SVG.dirt); }
  // ---- quarteirões
  const blocks=[];
  for(let i=0;i+1<rx.length;i++) for(let j=0;j+1<rz.length;j++){
    const u0=rx[i].p+rx[i].w, u1=rx[i+1].p-1, v0=rz[j].p+rz[j].w, v1=rz[j+1].p-1; if(u1-u0<8||v1-v0<8) continue;
    setG(u0,v0,u1,v0,SVG.side); setG(u0,v1,u1,v1,SVG.side); setG(u0,v0,u0,v1,SVG.side); setG(u1,v0,u1,v1,SVG.side);
    const cu=(u0+u1)/2, cv=(v0+v1)/2; const d=Math.max(Math.abs(cu-W/2),Math.abs(cv-H/2))/(W/2);
    blocks.push({i,j,u0:u0+1,v0:v0+1,u1:u1-1,v1:v1-1,cu,cv,d,used:false}); }
  // ---- prédios
  const wallsOf=(b)=>{ for(let u=b.x0;u<=b.x1;u++) for(const v of [b.z0,b.z1]){ const k=id(u,v); SK[k]=SVS.wall; WD[k]=1; BI[k]=b.n; }
    for(let v=b.z0;v<=b.z1;v++) for(const u of [b.x0,b.x1]){ const k=id(u,v); SK[k]=SVS.wall; WD[k]=2; BI[k]=b.n; } };
  function mkB(type,x0,z0,x1,z1,side,doorW){
    const T=SVT[type]; const b={n:bld.length,type,x0,z0,x1,z1,col:pk(T.w),side,door:null,name:T.n}; bld.push(b);
    for(let v=z0;v<=z1;v++) for(let u=x0;u<=x1;u++){ const k=id(u,v); GK[k]=SVG.floor; BI[k]=b.n; SK[k]=SVS.none; }
    wallsOf(b);
    // janelas: a cada 3 células da parede de fora (sem cantos)
    for(let u=x0+1;u<x1;u++) for(const v of [z0,z1]){ if((u-x0)%3===2){ SK[id(u,v)]=SVS.win; } }
    for(let v=z0+1;v<z1;v++) for(const u of [x0,x1]){ if((v-z0)%3===2){ SK[id(u,v)]=SVS.win; } }
    // porta: abertura no meio do lado virado para a rua (side: 0 norte z0, 1 sul z1, 2 oeste x0, 3 leste x1)
    const dw=doorW||1, mu=Math.floor((x0+x1)/2), mv=Math.floor((z0+z1)/2); const cells=[];
    for(let k=0;k<dw;k++){ const o=k-Math.floor((dw-1)/2);
      if(side===0) cells.push([mu+o,z0]); else if(side===1) cells.push([mu+o,z1]); else if(side===2) cells.push([x0,mv+o]); else cells.push([x1,mv+o]); }
    for(const [u,v] of cells){ const k=id(u,v); SK[k]=SVS.none; GK[k]=SVG.floor; }
    b.door=cells[Math.floor(cells.length/2)];
    // divisórias internas com passagem
    const w=x1-x0, d=z1-z0;
    if(w>=10){ const sx=x0+Math.floor(w/2); for(let v=z0+1;v<z1;v++){ const k=id(sx,v); SK[k]=SVS.wall; WD[k]=2; } const g=z0+1+Math.floor(R()*(d-2)); SK[id(sx,g)]=SVS.none; if(d>12) SK[id(sx,Math.min(z1-1,g+Math.floor(d/2)))]=SVS.none; }
    if(d>=12){ const sz=z0+Math.floor(d/2); for(let u=x0+1;u<x1;u++){ const k=id(u,sz); if(SK[k]===SVS.none&&!(w>=10&&u===x0+Math.floor(w/2))) { SK[k]=SVS.wall; WD[k]=1; } } for(const gu of [x0+2,x1-2]) SK[id(gu,sz)]=SVS.none; }
    if(SVLAY[type]&&side===0) svLayout(b,SK,WD,BI,id);   /* locais especiais: planta própria (sem sorteio: o resto da cidade não muda) */
    // nada encostado do lado de fora da porta
    const [du,dv]=b.door, out=side===0?[0,-1]:side===1?[0,1]:side===2?[-1,0]:[1,0];
    for(let s=1;s<=2;s++){ const k=id(du+out[0]*s,dv+out[1]*s); if(inC(du+out[0]*s,dv+out[1]*s)&&SK[k]!==SVS.wall) SK[k]=SVS.none; }
    if(T.n) SV.specials[type]=SV.specials[type]||b;
    return b; }
  // cômodos da casa: parede paralela à frente separa a frente (sala + cozinha) do fundo (quarto + banheiro); cada metade é dividida
  // por uma parede com passagem. Os cômodos ficam em b.rooms (usados pelos móveis e pelo que tem para achar em cada um)
  function houseRooms(b){ const ix0=b.x0+1, ix1=b.x1-1, iz0=b.z0+1, iz1=b.z1-1; if(ix1-ix0<4||iz1-iz0<4) return; const front0=b.side===0;
    for(let v=iz0;v<=iz1;v++) for(let u=ix0;u<=ix1;u++){ const k=id(u,v); if(SK[k]===SVS.wall&&BI[k]===b.n) SK[k]=SVS.none; }   // tira as divisórias genéricas
    const D=iz1-iz0+1, zm=front0?iz0+Math.floor((D-1)/2):iz1-Math.floor((D-1)/2);
    const wall=(u,v,wd)=>{ const k=id(u,v); SK[k]=SVS.wall; WD[k]=wd; BI[k]=b.n; GK[k]=SVG.floor; };
    for(let u=ix0;u<=ix1;u++) wall(u,zm,1); SK[id(ri(ix0+1,ix1-1),zm)]=SVS.none;
    const fz0=front0?iz0:zm+1, fz1=front0?zm-1:iz1, bz0=front0?zm+1:iz0, bz1=front0?iz1:zm-1;
    const du=b.door?b.door[0]:Math.floor((ix0+ix1)/2); const um=ix0+Math.floor((ix1-ix0)*0.5)+(du<=ix0+Math.floor((ix1-ix0)*0.5)?1:0);
    if(fz1>=fz0){ for(let v=fz0;v<=fz1;v++) wall(um,v,2); SK[id(um,ri(fz0,fz1))]=SVS.none; }
    const salaLeft=du<um; const ub=ix1-2;
    if(bz1>=bz0){ for(let v=bz0;v<=bz1;v++) wall(ub,v,2); SK[id(ub,ri(bz0,bz1))]=SVS.none; }
    b.rooms=[{t:'sala',x0:salaLeft?ix0:um+1,x1:salaLeft?um-1:ix1,z0:fz0,z1:fz1},{t:'cozinha',x0:salaLeft?um+1:ix0,x1:salaLeft?ix1:um-1,z0:fz0,z1:fz1},
      {t:'quarto',x0:ix0,x1:ub-1,z0:bz0,z1:bz1},{t:'banheiro',x0:ub+1,x1:ix1,z0:bz0,z1:bz1}].filter(r=>r.x1>=r.x0&&r.z1>=r.z0);
    /* B5: planta nova (6 modelos) com sorteio próprio da casa; os sorteios de cima continuam gastos, então o resto da cidade não muda */
    if(typeof svHousePlan==='function') try{ svHousePlan(b,SK,WD,BI,GK,id,seed); }catch(e){ console.warn('[Bunker] casas: planta',e); } }
  const faceSide=(B,x0,z0,x1,z1)=>{ // lado do lote mais perto da calçada do quarteirão
    const ds=[z0-B.v0,B.v1-z1,x0-B.u0,B.u1-x1]; let s=0; for(let k=1;k<4;k++) if(ds[k]<ds[s]) s=k; return s; };
  const fenceRect=(x0,z0,x1,z1,gate)=>{ for(let u=x0;u<=x1;u++) for(const v of [z0,z1]){ const k=id(u,v); if(SK[k]===SVS.none){ SK[k]=SVS.fence; WD[k]=1; } }
    for(let v=z0;v<=z1;v++) for(const u of [x0,x1]){ const k=id(u,v); if(SK[k]===SVS.none){ SK[k]=SVS.fence; WD[k]=2; } }
    if(gate) for(const [u,v] of gate) SK[id(u,v)]=SVS.none; };
  const trees=(x0,z0,x1,z1,p)=>{ for(let v=z0;v<=z1;v++) for(let u=x0;u<=x1;u++){ const k=id(u,v); if(SK[k]===SVS.none&&(GK[k]===SVG.grass||GK[k]===SVG.park||GK[k]===SVG.forest)&&R()<p) SK[k]=SVS.tree; } };
  // ---- base do exército: junta os 2×2 quarteirões do canto de cima à direita (a rua entre eles vira pátio)
  const nbx=rx.length-1;
  if(nbx>=3&&rz.length>=3){ const U0=rx[nbx-2].p+rx[nbx-2].w, U1=rx[nbx].p-1, V0=rz[0].p+rz[0].w, V1=rz[2].p-1;
    for(const B of blocks) if(B.i>=nbx-2&&B.j<=1) B.used=true;
    setG(U0,V0,U1,V1,SVG.conc); for(let v=V0;v<=V1;v++) for(let u=U0;u<=U1;u++) SK[id(u,v)]=SVS.none;
    const B={u0:U0+1,v0:V0+1,u1:U1-1,v1:V1-1}; const gm=Math.floor((B.u0+B.u1)/2), gate=[]; for(let o=-2;o<=2;o++) gate.push([gm+o,B.v1]);
    fenceRect(B.u0,B.v0,B.u1,B.v1,gate);
    for(const [u,v] of [[B.u0+1,B.v0+1],[B.u1-2,B.v0+1],[B.u0+1,B.v1-2],[B.u1-2,B.v1-2],[gm-4,B.v1-2],[gm+3,B.v1-2]]) for(let a=0;a<2;a++) for(let c=0;c<2;c++){ const k=id(u+a,v+c); SK[k]=SVS.wall; WD[k]=1; BI[k]=-2; }   // torres de vigia
    const iu0=B.u0+4, iv0=B.v0+4, iu1=B.u1-4, iv1=B.v1-7, w=iu1-iu0, d=iv1-iv0;
    mkB('comando',gm-8,iv1-10,gm+8,iv1,1,2);
    mkB('arsenal',iu1-10,iv1-9,iu1,iv1,1,1);
    const hw=Math.min(26,Math.floor(w*0.4)); mkB('hangar',iu0,iv0,iu0+hw,iv0+Math.min(20,Math.floor(d*0.45)),1,4);
    for(let k=0,bx=iu0+hw+4;k<5&&bx+7<=iu1;k++,bx+=10) mkB('quartel',bx,iv0,bx+7,iv0+Math.min(20,Math.floor(d*0.45)),1,1);
    // caminhões militares no pátio
    for(let k=0;k<4;k++){ const u=iu0+2+k*4, v=iv1-4; for(const dv of [0,1]){ const kk=id(u,v+dv); if(!SK[kk]){ SK[kk]=SVS.car; WD[kk]=2; BI[kk]=-3; } } }
  }
  // ---- locais especiais no centro (mais perto do meio primeiro)
  const free=()=>blocks.filter(b=>!b.used);
  const central=free().sort((a,b)=>a.d-b.d);
  const SPECIALS=['delegacia','bombeiros','hospital','mercado','farmacia','armas','igreja','escola'];
  let si=0;
  for(const B of central){ if(si>=SPECIALS.length) break; const type=SPECIALS[si++]; B.used=true; setG(B.u0,B.v0,B.u1,B.v1,SVG.conc);
    const bw=B.u1-B.u0, bd=B.v1-B.v0; const big=type==='hospital'||type==='mercado'||type==='escola';
    const w=big?bw-2:Math.min(bw-2,ri(14,18)), d=big?bd-4:Math.min(bd-4,ri(12,16));
    const x0=B.u0+1+Math.floor((bw-2-w)/2), z0=B.v0+1; const side=0;
    mkB(type,x0,z0,x0+w,z0+d,side,type==='bombeiros'?4:type==='hospital'||type==='mercado'?2:1);
    if(!big) trees(B.u0,z0+d+2,B.u1,B.v1,0.06); }
  // ---- zona industrial (um lado da cidade) e posto
  let postoDone=false;
  for(const B of free()){ const indus=B.d>0.55&&B.cu<W*0.4&&B.cv>H*0.5; if(!indus) continue; B.used=true; setG(B.u0,B.v0,B.u1,B.v1,SVG.conc);
    const bw=B.u1-B.u0, bd=B.v1-B.v0;
    if(!postoDone){ postoDone=true; const b=mkB('posto',B.u0+2,B.v0+2,B.u0+10,B.v0+8,0,1); b.canopy={u0:B.u0+12,v0:B.v0+2,u1:Math.min(B.u1-2,B.u0+24),v1:B.v0+10};
      for(let u=b.canopy.u0+2;u<=b.canopy.u1-2;u+=4) for(const v of [b.canopy.v0+3,b.canopy.v1-3]) SK[id(u,v)]=SVS.pump;
      mkB('oficina',B.u0+2,B.v1-12,B.u0+14,B.v1-2,1,3); continue; }
    const w=Math.min(bw-6,ri(18,26)), d=Math.min(bd-6,ri(14,20)); mkB('armazem',B.u0+3,B.v0+3,B.u0+3+w,B.v0+3+d,0,3);
    fenceRect(B.u0,B.v0,B.u1,B.v1,[[Math.floor((B.u0+B.u1)/2),B.v1],[Math.floor((B.u0+B.u1)/2)+1,B.v1],[Math.floor((B.u0+B.u1)/2)-1,B.v1]]); }
  // ---- o resto: comércio perto do centro, parques salpicados, casas no resto
  for(const B of free()){ B.used=true; const bw=B.u1-B.u0, bd=B.v1-B.v0;
    if(R()<0.07){ setG(B.u0,B.v0,B.u1,B.v1,SVG.park); const mu=Math.floor((B.u0+B.u1)/2), mv=Math.floor((B.v0+B.v1)/2); setG(mu,B.v0,mu+1,B.v1,SVG.conc); setG(B.u0,mv,B.u1,mv+1,SVG.conc); trees(B.u0,B.v0,B.u1,B.v1,0.16); continue; }
    if(B.d<0.42){ // comércio: 2-3 prédios lado a lado, viradas para a rua de cima e de baixo
      setG(B.u0,B.v0,B.u1,B.v1,SVG.conc); const n=bw>34?3:2, lw=Math.floor((bw+1)/n);
      for(let k=0;k<n;k++){ const x0=B.u0+k*lw+1, x1=Math.min(B.u1-1,x0+lw-3); if(x1-x0<6) continue; const half=Math.floor(bd/2);
        mkB(R()<0.15?'bar':R()<0.5?'loja':'escritorio',x0,B.v0+1,x1,B.v0+Math.min(half-1,ri(9,13)),0,1);
        if(bd>=24) mkB(R()<0.6?'loja':'escritorio',x0,B.v1-Math.min(half-2,ri(9,12)),x1,B.v1-1,1,1); }
      continue; }
    // casas: lotes de 12-14 de largura, uma fileira virada para cada rua (cima e baixo) se couber
    const rows=bd>=24?[0,1]:[0];
    for(const row of rows){ let u=B.u0; const depth=rows.length===2?Math.floor((bd+1)/2):bd+1;
      while(u+11<=B.u1){ const lw=Math.min(ri(12,14),B.u1-u+1); if(lw<11) break;
        const lz0=row===0?B.v0:B.v1-depth+1, lz1=row===0?B.v0+depth-1:B.v1; const x0=u, x1=u+lw-1;
        // cerca do lote com portão na frente
        const front=row===0?lz0:lz1, gm=Math.floor((x0+x1)/2);
        fenceRect(x0,lz0,x1,lz1,[[gm,front],[gm+1,front]]);
        const hw=Math.min(lw-4,ri(8,10)), hd=Math.min(depth-6,ri(7,9)); const hx0=x0+Math.floor((lw-hw)/2);
        const hz0=row===0?lz0+3:lz1-3-hd;
        if(hd>=6){ const hb=mkB('casa',hx0,hz0,hx0+hw-1,hz0+hd,row===0?0:1,1); houseRooms(hb); }
        // caminho do portão até a porta
        for(let s=1;s<=3;s++){ const vv=row===0?front+s:front-s; const k=id(gm,vv); if(GK[k]===SVG.grass) GK[k]=SVG.conc; }
        trees(x0+1,lz0+1,x1-1,lz1-1,0.05);
        u+=lw; } } }
  // ---- carros parados nas ruas (perto da guia, fora dos cruzamentos)
  const car=(u,v,du,dv)=>{ const a=id(u,v), b=id(u+du,v+dv); if(!inC(u+du,v+dv)) return; if(GK[a]!==SVG.road||GK[b]!==SVG.road||SK[a]||SK[b]) return; SK[a]=SK[b]=SVS.car; WD[a]=WD[b]=du?1:2; };
  for(const r of rx) for(let v=M;v<H-M-1;v+=ri(5,11)){ if(isRZ[v]||isRZ[v+1]) continue; if(R()<0.35) car(R()<0.5?r.p:r.p+r.w-1,v,0,1); }
  for(const r of rz) if(!r.river) for(let u=M;u<W-M-1;u+=ri(5,11)){ if(isRX[u]||isRX[u+1]) continue; if(R()<0.35) car(u,R()<0.5?r.p:r.p+r.w-1,1,0); }
  // ---- mata
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=id(u,v); if(GK[k]===SVG.forest&&!SK[k]&&R()<0.11) SK[k]=SVS.tree; }
  // ---- andares: o centro tem prédios altos (só a casca sobe; por dentro continua um andar com forro)
  for(const b of bld){ const dd=Math.max(Math.abs((b.x0+b.x1)/2-W/2),Math.abs((b.z0+b.z1)/2-H/2))/(W/2); const t=b.type; let f=1;
    if(t==='escritorio') f=dd<0.18?ri(5,9):dd<0.32?ri(3,5):ri(2,3); else if(t==='loja'||t==='bar') f=dd<0.22?ri(2,4):R()<0.4?2:1;
    else if(t==='hospital') f=5; else if(t==='delegacia'||t==='escola'||t==='bombeiros'||t==='comando') f=2; else if(t==='farmacia'||t==='armas') f=dd<0.25?2:1; b.floors=f; }
  // ---- onde o jogador nasce: dentro de uma casa a meio caminho entre o centro e a borda
  Object.assign(SV,{seed,gen:true,GK,SK,BI,WD,bld,rx,rz,isRX,isRZ}); SV.chunks.forEach(c=>{ try{ MAPG.surv.remove(c.g); svDispose(c.g); }catch(e){} }); SV.chunks.clear();
  svPickSpawn(svRng(seed^0x51ed)); return SV; }
// ponto de partida: uma casa qualquer entre o centro e a borda (sorteada a cada campanha; a cidade é a mesma)
function svPickSpawn(R){ R=R||Math.random; const W=SV.CW, H=SV.CH, id=(u,v)=>v*W+u;
  const casas=SV.bld.filter(b=>{ if(b.type!=='casa') return false; const r=Math.hypot((b.x0+b.x1)/2-W/2,(b.z0+b.z1)/2-H/2)/(W/2); return r>0.25&&r<0.8; });
  const home=casas[Math.floor(R()*casas.length)]||SV.bld[0];
  SV.spawn={u:Math.floor((home.x0+home.x1)/2)+0.5, v:Math.floor((home.z0+home.z1)/2)+0.5, home};
  for(const [du,dv] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){ const k=id(Math.floor(SV.spawn.u)+du,Math.floor(SV.spawn.v)+dv); if(!SV.SK[k]){ SV.spawn.u=Math.floor(SV.spawn.u)+du+0.5; SV.spawn.v=Math.floor(SV.spawn.v)+dv+0.5; break; } }
  const wx=u=>(u+SV.OX)*S, wz=v=>v*S;
  MAPS.surv.start=[wx(SV.spawn.u),wz(SV.spawn.v)]; MAPS.surv.start2=[wx(SV.spawn.u)+0.8,wz(SV.spawn.v)]; MAPS.surv.menu={x:wx(SV.spawn.u),z:wz(SV.spawn.v),yaw:0}; return SV.spawn; }
MAPS.surv={name:'Sobrevivência',start:[0,0],start2:[0,0],room:'SO',menu:{x:0,z:0,yaw:0},fog:0x8c949e,fogD:0.0135,bg:0x8c949e,sky:'farm'};
MAPG.surv=new THREE.Group(); scene.add(MAPG.surv); MAPG.surv.visible=false;
OUTR.add('SO');

/* ---------------- troca de grade ---------------- */
function svSwapIn(){ if(SV.in) return; if(!SV.gen) svGen(SV_MAP_SEED);
  // altura = a maior entre a cidade e a grade normal: o reinício das portas/janelas dos outros mapas escreve nas linhas deles
  // (sempre em colunas < 48, que aqui são a faixa vazia antes da cidade), então essas linhas precisam existir
  const W=SV.OX+SV.CW, H=Math.max(SV.CH,MH);
  SV.save={MW,MH,grid:grid.splice(0),roomOf:roomOf.splice(0),FH,CH,RAMPC,indoor,propCell,flow};
  MW=W; MH=H;
  for(let z=0;z<H;z++){ const row=new Array(W).fill('#'), rr=new Array(W).fill(null);
    if(z<SV.CH) for(let u=0;u<SV.CW;u++){ const k=z*SV.CW+u, s=SV.SK[k], x=u+SV.OX;
      row[x]=s===SVS.none?'.':s===SVS.win?'W':s===SVS.fence||s===SVS.pump?'k':s===SVS.car?'c':'#';
      rr[x]=(SV.GK[k]===SVG.floor&&SV.BI[k]>=0)?'SB'+SV.BI[k]:'SO'; }
    grid.push(row); roomOf.push(rr); }
  FH=new Float32Array(W*H); CH=new Float32Array(W*H).fill(WH); RAMPC=new Int16Array(W*H).fill(-1); propCell=new Uint8Array(W*H);
  indoor=new Uint8Array(W*H); for(let z=0;z<H;z++) for(let x=0;x<W;x++){ const r=roomOf[z][x]; if(r&&!OUTR.has(r)) indoor[z*W+x]=1; }
  flow=new Int16Array(W*H).fill(-1); flowDirty=true; flowCell=-1;
  try{ for(const rp of NET.players.values()) rp.flow=new Int16Array(W*H).fill(-1); }catch(e){}
  try{ svCellBoxesIn(); }catch(e){ console.warn('[Bunker] sobrevivência: colisão fina',e); }
  SV.in=true; }
function svSwapOut(){ if(!SV.in) return; try{ svCellBoxesOut(); }catch(e){} const s=SV.save; MW=s.MW; MH=s.MH; grid.splice(0); roomOf.splice(0); for(const r of s.grid) grid.push(r); for(const r of s.roomOf) roomOf.push(r);
  FH=s.FH; CH=s.CH; RAMPC=s.RAMPC; indoor=s.indoor; propCell=s.propCell; flow=s.flow; flowDirty=true; flowCell=-1;
  try{ for(const rp of NET.players.values()) rp.flow=new Int16Array(MW*MH).fill(-1); }catch(e){}
  SV.save=null; SV.in=false; }
{ const sm0=setMap; setMap=function(k){ try{ if(k==='surv') svSwapIn(); else if(SV.in) svSwapOut(); }catch(e){ console.warn('[Bunker] sobrevivência: troca de grade',e); }
    const r=sm0.apply(this,arguments); try{ svSky(k==='surv'); }catch(e){} return r; }; }
// dia nublado: céu liso sem estrelas nem lua, luz ambiente forte e um sol baixo (só neste mapa)
const SVL={sun:null,sky:null};
function svSky(on){ if(!SVL.sun){ SVL.sun=new THREE.DirectionalLight(0xfff0dc,0.75); SVL.sun.position.set(-0.6,1,0.35); MAPG.surv.add(SVL.sun); MAPG.surv.add(SVL.sun.target); }
  if(typeof skyMat!=='undefined'&&skyMat){ if(on){ if(!SVL.sky) SVL.sky={map:skyMat.map,col:skyMat.color?skyMat.color.getHex():null}; skyMat.map=null; if(skyMat.color) skyMat.color.setHex(0x9aa4b0); skyMat.needsUpdate=true; }
    else if(SVL.sky){ if(skyMat.color&&SVL.sky.col!=null) skyMat.color.setHex(SVL.sky.col); SVL.sky=null; skyMat.needsUpdate=true; } }
  if(on&&typeof skyStars!=='undefined'&&skyStars) skyStars.visible=false;   // fora daqui o setMap normal já decide
  if(typeof skyMoon!=='undefined'&&skyMoon) skyMoon.visible=!on; }
{ const ul0=updateLights; updateLights=function(dt){ const r=ul0.apply(this,arguments); if(CUR==='surv'&&hemi){ hemi.color.setHex(0xd4dae4); hemi.groundColor.setHex(0x5a5040); hemi.intensity=1.35; if(SVL.sun) SVL.sun.position.set(P.pos.x-60,100,P.pos.z+35), SVL.sun.target.position.set(P.pos.x,0,P.pos.z); } return r; }; }
// caminho dos zumbis: na cidade, busca só até ~140 m do alvo
{ const cf0=computeFlowAt; computeFlowAt=function(arr,px,pz){ if(!SV.in) return cf0.apply(this,arguments);
    arr.fill(-1); if(!inB(px,pz)) return; const q=[px+pz*MW]; arr[q[0]]=0; let h=0; const LIM=70;
    while(h<q.length){ const i=q[h++], d=arr[i]; if(d>=LIM) continue; const x=i%MW, z=(i/MW)|0;
      for(const [dx,dz] of N8){ if(!canStep(x,z,dx,dz)) continue; const j=(x+dx)+(z+dz)*MW; if(arr[j]<0){ arr[j]=d+1; q.push(j); } } } }; }
// sem rodadas na cidade
{ const sr0=startRound; startRound=function(r){ if(CUR==='surv'){ G.round=Math.max(1,r|0); G.toSpawn=0; return; } return sr0.apply(this,arguments); }; }

/* ---------------- desenho em pedaços ----------------
   Texturas de verdade (Poly Haven, já carregadas pelo jogo em PH.tex) projetadas pela posição no mundo: a parede comprida não estica
   a textura e as malhas instanciadas não precisam de UV própria. A cor de cada instância tinge a textura.
   · paredes: reboco (casas, hospital), tijolo (escola, delegacia, bar…), zinco ondulado (armazéns, hangar), concreto (exército, mercado)
   · casas com telhado de duas águas em ardósia e oitão na cor da parede; os outros prédios com laje, platibanda e caixas no telhado
   · janelas com vidro na face de fora, peitoril e cruz; porta com verga; cercas de madeira (mourão, travessas e ripas) nos lotes e
     alambrado nas áreas de concreto; carros com rodas e cabine; árvores com copa em vários volumes; postes nas calçadas
   · chão: a pintura de cada pedaço ganha textura de detalhe por tipo (asfalto, calçada de placas, terra/grama, taco de madeira,
     piso de cerâmica, concreto), escolhida por um segundo mapa de tipos */
const SVM={};
const SVTX={casa:'p',loja:'p',bar:'b',escritorio:'k',delegacia:'b',bombeiros:'b',hospital:'p',mercado:'k',farmacia:'p',armas:'b',igreja:'p',escola:'b',posto:'p',oficina:'c',armazem:'c',quartel:'k',arsenal:'k',hangar:'c',comando:'k'};
// [textura, escala, ganho, quanto a textura pesa sobre a cor de cada prédio]
const SVTXN={p:['damaged_plaster',0.32,1.7,0.5],b:['castle_brick_07',0.42,1.9,0.9],c:['corrugated_iron_02',0.4,1.8,0.8],k:['cracked_concrete_wall',0.3,1.7,0.65],
  roof:['roof_slates_02',0.45,1.9,0.85],wood:['raw_plank_wall',0.6,1.7,0.7],flat:['cracked_concrete_wall',0.25,1.4,0.7]};
// material com textura projetada pelo mundo (três planos: chão/teto pelo xz, paredes pelo zy ou xy)
function svWMat(key,o){ const T=(typeof PH!=='undefined'&&PH.tex)?PH.tex[SVTXN[key][0]]:null; o=o||{}; const m=svLam(Object.assign({color:0xffffff},o.mat||{}));
  if(!T||!T.map) return m; const sc=SVTXN[key][1], gain=SVTXN[key][2].toFixed(2), mx=SVTXN[key][3].toFixed(2);
  m.onBeforeCompile=sh=>{ sh.uniforms.svMap={value:T.map};
    sh.vertexShader='varying vec3 svWP;\nvarying vec3 svWN;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 svp=vec4(transformed,1.0); vec3 svn=objectNormal;
      #ifdef USE_INSTANCING
        svp=instanceMatrix*svp; svn=mat3(instanceMatrix)*svn;
      #endif
      svp=modelMatrix*svp; svWP=svp.xyz; svWN=normalize(mat3(modelMatrix)*svn);`);
    sh.fragmentShader='uniform sampler2D svMap;\nvarying vec3 svWP;\nvarying vec3 svWN;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      vec3 svA=abs(svWN); vec2 svUV=svA.y>0.6?svWP.xz:(svA.x>svA.z?vec2(svWP.z,svWP.y):svWP.xy);
      diffuseColor.rgb*=mix(vec3(1.0),texture2D(svMap,svUV*${sc.toFixed(3)}).rgb*${gain},${mx});`); };
  m.customProgramCacheKey=()=>'svw_'+key; return m; }
// chão: pintura do pedaço × detalhe por tipo
function svGroundMat(map,typ){ const D=SVM.det; const m=svLam({map});
  if(!D) return m;
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{svTime:SVM.time,svGlint:SVM.glint,svTy:{value:typ},svD0:{value:D[0]},svD1:{value:D[1]},svD2:{value:D[2]},svD3:{value:D[3]},svD4:{value:D[4]},svD5:{value:D[5]}});
    sh.vertexShader='varying vec3 svWP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n svWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='uniform sampler2D svTy,svD0,svD1,svD2,svD3,svD4,svD5; uniform float svTime,svGlint;\nvarying vec3 svWP;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      vec4 texelColor=texture2D(map,vUv); float ty=floor(texture2D(svTy,vUv).r*12.75+0.5); vec2 w=svWP.xz; vec3 d;
      if(ty>6.5) discard;   /* rio: o chão abre e a água de verdade (98) fica mais embaixo */
      if(ty<0.5) d=texture2D(svD0,w*0.23).rgb*1.9;            // asfalto
      else if(ty<1.5) d=texture2D(svD1,w*0.5).rgb*1.7;        // calçada de placas
      else if(ty<2.5) d=mix(vec3(1.0),texture2D(svD2,w*0.21).rgb*2.0,0.6);   // grama / mata / parque
      else if(ty<3.5) d=texture2D(svD3,w*0.42).rgb*1.55;      // taco de madeira (casas)
      else if(ty<4.5) d=texture2D(svD4,w*0.38).rgb*1.05;      // cerâmica (comércio)
      else if(ty<5.5) d=texture2D(svD5,w*0.2).rgb*1.15;       // concreto
      else if(ty<6.5) d=texture2D(svD2,w*0.25).rgb*1.9;       // terra
      else { vec2 q=w*0.07+vec2(svTime*0.018,svTime*0.011); float n=texture2D(svD0,q).r*0.6+texture2D(svD0,w*0.13-vec2(svTime*0.012,0.0)).r*0.4;   // água: correnteza e brilho
        d=vec3(0.55+n*0.4); d+=vec3(0.9,0.85,0.7)*pow(max(0.0,n-0.55)*2.2,3.0)*svGlint; }
      vec3 base=texelColor.rgb; float own=(ty>2.5&&ty<4.5)?0.75:0.0;   // madeira e cerâmica: a cor da própria textura manda
      diffuseColor.rgb*=mix(base*d*1.15,d*0.62,own);`); };
  m.customProgramCacheKey=()=>'svground'; return m; }
SVM.time={value:0}; SVM.glint={value:1};
function svMats(){ if(SVM.wall) return SVM;
  SVM.box=new THREE.BoxGeometry(1,1,1); SVM.cyl=new THREE.CylinderGeometry(0.22,0.32,1,7); SVM.ico=new THREE.IcosahedronGeometry(1,1);
  SVM.wheel=new THREE.CylinderGeometry(0.34,0.34,0.24,12); SVM.wheel.rotateZ(Math.PI/2);
  { const g=new THREE.BufferGeometry(); const v=[-0.5,0,-0.5, 0.5,0,-0.5, 0,1,-0.5,  0.5,0,0.5, -0.5,0,0.5, 0,1,0.5];   // oitão: prisma triangular (base 1, altura 1, fundo 1)
    const idx=[0,2,1, 3,5,4]; g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setIndex(idx); g.computeVertexNormals(); SVM.gable=g; }
  SVM.wallT={}; for(const k of ['p','b','c','k']) SVM.wallT[k]=svWMat(k);
  SVM.wall=SVM.wallT.p; SVM.roofT=svWMat('roof'); SVM.flat=svWMat('flat'); SVM.woodT=svWMat('wood');
  SVM.glass=new THREE.MeshPhongMaterial({color:0x8aa4b8,emissive:0x05080c,specular:0xc8d8e8,shininess:110,transparent:true,opacity:0.22,depthWrite:false});
  SVM.fglass=new THREE.MeshPhongMaterial({color:0x1e2a36,emissive:0x060a0e,specular:0x8aa0b8,shininess:120});   // vidro das fachadas dos andares de cima (opaco, reflete)
  SVM.trim=svLam({color:0xe6e0d2}); SVM.dark=svLam({color:0x2a2622});
  SVM.metal=svLam({color:0x7a7e80});
  { const cv=document.createElement('canvas'); cv.width=cv.height=64; const c=cv.getContext('2d'); c.strokeStyle='rgba(170,176,178,1)'; c.lineWidth=2;
    for(let i=-64;i<128;i+=8){ c.beginPath(); c.moveTo(i,0); c.lineTo(i+64,64); c.stroke(); c.beginPath(); c.moveTo(i+64,0); c.lineTo(i,64); c.stroke(); }
    const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(4,2.6);
    SVM.net=svLam({map:t,transparent:true,alphaTest:0.3,side:THREE.DoubleSide}); }
  SVM.trunk=svLam({color:0x4a3626}); SVM.leaf=svLam({color:0xffffff,flatShading:true});
  SVM.car=new THREE.MeshPhongMaterial({color:0xffffff,shininess:40,specular:0x333333}); SVM.carTop=new THREE.MeshPhongMaterial({color:0x14181c,shininess:80,specular:0x6a7a88});
  SVM.tire=svLam({color:0x161616}); SVM.lampHead=svLam({color:0x2a2a28,emissive:0x4a4430});
  SVM.roof=SVM.flat; SVM.pump=svLam({color:0xc83a2a});
  // detalhe do chão: asfalto, placas, terra/grama, madeira, cerâmica, concreto
  try{ const L=new THREE.TextureLoader(); const ld=f=>{ const t=L.load(f); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=Math.min(8,maxAniso); return t; }; const ph=n=>PH.tex[n]&&PH.tex[n].map;
    SVM.det=[ld('img/tex/stone_11.jpg'),ld('img/tex/floor_12.jpg'),ph('forrest_ground_01')||ld('img/tex/wall_14.jpg'),ph('old_wood_floor')||ld('img/tex/metal_03.jpg'),ph('worn_tile_floor')||ld('img/tex/floor_12.jpg'),ph('cracked_concrete_wall')||ld('img/tex/stone_11.jpg')]; }catch(e){ SVM.det=null; }
  return SVM; }
function svDispose(g){ g.traverse(o=>{ if(o.isInstancedMesh) o.dispose&&o.dispose(); if(o.material&&o.material.map&&o.material.map.isCanvasTexture&&o.userData.svOwn){ o.material.map.dispose(); o.material.dispose(); } if(o.geometry&&o.geometry.isPlaneGeometry) o.geometry.dispose(); }); }
const _svO=new THREE.Object3D(), _svC=new THREE.Color();
// lista: [x,y,z, sx,sy,sz, ry, cor, rx, rz]
function svInst(geo,mat,list,g){ if(!list.length) return; const m=new THREE.InstancedMesh(geo,mat,list.length);
  list.forEach((it,i)=>{ _svO.position.set(it[0],it[1],it[2]); _svO.rotation.set(it[8]||0,it[6]||0,it[9]||0); _svO.scale.set(it[3],it[4],it[5]); _svO.updateMatrix(); m.setMatrixAt(i,_svO.matrix); if(it[7]!=null) m.setColorAt(i,_svC.setHex(it[7])); });
  m.instanceMatrix.needsUpdate=true; if(m.instanceColor) m.instanceColor.needsUpdate=true; m.matrixAutoUpdate=false; m.updateMatrix(); g.add(m); return m; }
const SVGTY=k=>k===SVG.water?7:k===SVG.road?0:k===SVG.side?1:(k===SVG.grass||k===SVG.park||k===SVG.forest)?2:k===SVG.conc?5:k===SVG.dirt?6:4;
function svGroundTex(u0,v0){ const n=SV.CK, PX=8, W=SV.CW; const cv=document.createElement('canvas'); cv.width=cv.height=n*PX; const c=cv.getContext('2d');
  const tv=document.createElement('canvas'); tv.width=tv.height=n; const tc=tv.getContext('2d');
  const R=svRng((SV.seed^(u0*73856093)^(v0*19349663))>>>0);
  const col=(k,b)=>k===SVG.road?'#3a3b3e':k===SVG.side?'#8e8a82':k===SVG.grass?'#475232':k===SVG.park?'#4a5834':k===SVG.conc?'#7a7a74':k===SVG.dirt?'#6a5a40':k===SVG.forest?'#3a4628':k===SVG.water?'#1a2c34':k===SVG.floor?(b>=0&&SV.bld[b]?SVT[SV.bld[b].type].f:'#6b4f36'):'#333';
  for(let v=0;v<n;v++) for(let u=0;u<n;u++){ const gu=u0+u, gv=v0+v; if(gu>=W||gv>=SV.CH) continue; const k=gv*W+gu, gk=SV.GK[k]; c.fillStyle=col(gk,SV.BI[k]); c.fillRect(u*PX,v*PX,PX,PX);
    let ty=SVGTY(gk); if(gk===SVG.floor){ const b=SV.bld[SV.BI[k]]; ty=b&&b.type==='casa'?3:b&&(b.type==='armazem'||b.type==='hangar'||b.type==='oficina'||SVTX[b.type]==='k')?5:4; }
    tc.fillStyle=`rgb(${ty*20},0,0)`; tc.fillRect(u,v,1,1); }
  // manchas e variação (sujeira, desgaste)
  for(let i=0;i<n*n*0.5;i++){ c.globalAlpha=R()*0.12; c.fillStyle=R()<0.6?'#000':'#fff'; const s=2+R()*10; c.fillRect(R()*n*PX,R()*n*PX,s,s); } c.globalAlpha=1;
  // faixas no meio das ruas (tracejado) e faixa branca na borda, fora dos cruzamentos
  c.fillStyle='#c9b24a';
  for(const r of SV.rx){ const mid=r.p+r.w/2; if(mid<u0||mid>u0+n) continue; const x=(mid-u0)*PX-1; for(let v=0;v<n;v++){ const gv=v0+v; if(gv<22||gv>=SV.CH-22||SV.isRZ[gv]||SV.GK[gv*W+Math.floor(mid)]!==SVG.road) continue; if(gv%3!==0) c.fillRect(x,v*PX,2,PX); } }
  for(const r of SV.rz){ const mid=r.p+r.w/2; if(mid<v0||mid>v0+n) continue; const y=(mid-v0)*PX-1; for(let u=0;u<n;u++){ const gu=u0+u; if(gu<22||gu>=SV.CW-22||SV.isRX[gu]||SV.GK[Math.floor(mid)*W+gu]!==SVG.road) continue; if(gu%3!==0) c.fillRect(u*PX,y,PX,2); } }
  const t=new THREE.CanvasTexture(cv); t.anisotropy=Math.min(4,maxAniso);
  const tt=new THREE.CanvasTexture(tv); tt.magFilter=tt.minFilter=THREE.NearestFilter; tt.generateMipmaps=false;
  return [t,tt]; }
function svSign(text,col){ const cv=document.createElement('canvas'); cv.width=512; cv.height=112; const c=cv.getContext('2d');
  c.fillStyle='#14110e'; c.fillRect(0,0,512,112); c.strokeStyle=col; c.lineWidth=6; c.strokeRect(6,6,500,100);
  c.fillStyle='#efe6d2'; c.font='bold 58px Impact, "Stardos Stencil", sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(text,256,60);
  const t=new THREE.CanvasTexture(cv); return new THREE.Mesh(new THREE.PlaneGeometry(4.4,0.96),svLam({map:t,emissive:0x1a1612,side:THREE.DoubleSide})); }
const svLight=(h,f)=>{ const c=new THREE.Color(h); const w=new THREE.Color(0xffffff); return c.lerp(w,f).getHex(); };
/* paredes finas (30 cm) no meio da célula: cada célula de parede de prédio vira um pilar no centro com braços até as vizinhas
   que também são parede (ou até a borda, quando a parede termina numa passagem/porta, para a abertura ter a largura de uma célula).
   O mesmo desenho serve de colisão (svCellBoxesIn) e de tiro (97). Paredes sem prédio (torres) continuam cheias */
SV.WT=0.3;
function svIsBW(u,v){ if(u<0||v<0||u>=SV.CW||v>=SV.CH) return false; const k=v*SV.CW+u, s=SV.SK[k]; return (s===SVS.wall||s===SVS.win)&&SV.BI[k]>=0; }
function svWallBoxes(u,v){ const k=v*SV.CW+u; if(!svIsBW(u,v)) return null; const T=SV.WT, h=T/2, X0=(u+SV.OX)*S, Z0=v*S, cx=X0+S/2, cz=Z0+S/2;
  const free=(a,c)=>{ const uu=u+a, vv=v+c; return uu>=0&&vv>=0&&uu<SV.CW&&vv<SV.CH&&SV.SK[vv*SV.CW+uu]===SVS.none&&SV.BI[vv*SV.CW+uu]===SV.BI[k]; };   /* passagem ou porta do próprio prédio (para fora não estica) */
  const con=(a,c)=>svIsBW(u+a,v+c)||(free(a,c)&&svIsBW(u-a,v-c));
  let E=con(1,0), Wst=con(-1,0), N=con(0,-1), So=con(0,1);
  if(!E&&!Wst&&!N&&!So){ if(SV.WD[k]===2){ N=So=true; } else { E=Wst=true; } }
  const out=[]; if(E||Wst) out.push([Wst?X0:cx-h,cz-h,E?X0+S:cx+h,cz+h]);
  if(N||So){ const a=N?Z0:cz-h, b=So?Z0+S:cz+h; if(E||Wst){ if(N) out.push([cx-h,Z0,cx+h,cz-h]); if(So) out.push([cx-h,cz+h,cx+h,Z0+S]); } else out.push([cx-h,a,cx+h,b]); }
  return out; }
/* sobrado: algumas casas grandes ganham o andar de cima por fora (fachada com janelas e venezianas; por dentro o forro fecha).
   A escolha vem da semente da cidade e do número da casa (não gasta sorteio do pedaço) */
function svSobrado(b){ if(!b||b.type!=='casa') return false; const w=b.x1-b.x0+1, d=b.z1-b.z0+1; if(w*d<30||Math.min(w,d)<5) return false;
  let h=(b.n*2654435761)^((SV.seed||0)*40503); h=Math.imul(h^(h>>>15),0x2c1b3c6d); h^=h>>>12; return ((h>>>0)%100)<32; }
/* janelas do andar de cima (mesma conta para o desenho e para o andar de dentro do AA): [ax, wx, wz, nx, nz, cor da veneziana ou -1] */
function svSobradoWins(b,X0,X1,Z0,Z1,CX,CZ,Wd,Dp){ const out=[]; let h=(b.n*7919)>>>0; const sh=[0x3a5a3a,0x5a3a2a,0x2a3a5a,0x6a5a3a][(b.n*7)%4];
  for(const [ax,len,fx,fz,nx,nz] of [[1,Wd,CX,Z0,0,-1],[1,Wd,CX,Z1,0,1],[0,Dp,X0,CZ,-1,0],[0,Dp,X1,CZ,1,0]]){ const n=Math.max(1,Math.floor((len-1.2)/2.6));
    for(let i=0;i<n;i++){ h=(Math.imul(h^(h>>>13),0x5bd1e995)+i)>>>0; if(n>2&&(h%7)===0) continue; const o=-len/2+(i+0.5)*len/n;
      out.push([ax,fx+(ax?o:0),fz+(ax?0:o),nx,nz,(h>>>4)%3?sh:-1,o]); } }
  return out; }
/* open: o andar de cima tem o lado de dentro (AA): as janelas viram vão de verdade (parede em pedaços, sem vidro escuro) */
function svSobradoDraw(b,X0,X1,Z0,Z1,CX,CZ,Wd,Dp,UP,W,col,trim,fglass,wood,open){ const y0=WH, ym=y0+UP/2, WN=svSobradoWins(b,X0,X1,Z0,Z1,CX,CZ,Wd,Dp);
  const sides=[[CX,Z0+0.15,Wd,1,0,-1],[CX,Z1-0.15,Wd,1,0,1],[X0+0.15,CZ,Dp-0.6,0,-1,0],[X1-0.15,CZ,Dp-0.6,0,1,0]];
  for(const [px,pz,len,ax,nx,nz] of sides){ if(!open){ W.push([px,ym,pz,ax?len:0.3,UP,ax?0.3:len,0,col]); continue; }
    const os=WN.filter(w=>w[0]===ax&&w[3]===nx&&w[4]===nz).map(w=>w[6]).sort((a,c)=>a-c); let a=-len/2; const sill=0.925, top=2.175, hw=0.5;
    const seg=(a0,a1,yb,yt)=>{ if(a1-a0<0.01||yt-yb<0.01) return; const m=(a0+a1)/2; W.push([px+(ax?m:0),y0+(yb+yt)/2,pz+(ax?0:m),ax?a1-a0:0.3,yt-yb,ax?0.3:a1-a0,0,col]); };
    for(const o of os){ seg(a,o-hw,0,UP); seg(o-hw,o+hw,0,sill); seg(o-hw,o+hw,top,UP); a=o+hw; } seg(a,len/2,0,UP); }
  if(!open) trim.push([CX,y0+0.06,CZ,Wd+0.14,0.14,Dp+0.14,0]);   /* faixa entre os andares */
  else for(const [x,z,sx,sz] of [[CX,Z0+0.115,Wd+0.14,0.37],[CX,Z1-0.115,Wd+0.14,0.37],[X0+0.115,CZ,0.37,Dp+0.14],[X1-0.115,CZ,0.37,Dp+0.14]]) trim.push([x,y0+0.06,z,sx,0.14,sz,0]);   /* AA: só a volta (por dentro tem piso e o vão da escada) */
  for(const [ax,wx0,wz0,nx,nz,shc] of WN){ const wx=wx0+nx*0.03, wz=wz0+nz*0.03, y=y0+1.55;
    if(!open) fglass.push([wx,y,wz,ax?1.0:0.05,1.25,ax?0.05:1.0,0]);
    trim.push([wx+nx*0.02,y-0.68,wz+nz*0.02,ax?1.24:0.16,0.07,ax?0.16:1.24,0]); trim.push([wx+nx*0.01,y+0.66,wz+nz*0.01,ax?1.16:0.08,0.08,ax?0.08:1.16,0]);
    for(const e of [-1,1]) trim.push([wx+(ax?e*0.55:0)+nx*0.01,y,wz+(ax?0:e*0.55)+nz*0.01,ax?0.07:0.07,1.3,ax?0.07:0.07,0]);
    if(!open) trim.push([wx+nx*0.01,y,wz+nz*0.01,ax?0.05:0.06,1.25,ax?0.06:0.05,0]);
    if(shc>=0) for(const e of [-1,1]) wood.push([wx+(ax?e*0.8:0)+nx*0.04,y,wz+(ax?0:e*0.8)+nz*0.04,ax?0.42:0.05,1.36,ax?0.05:0.42,0,shc]); } }
function svBuildChunk(ci,cj){ const M=svMats(), n=SV.CK, u0=ci*n, v0=cj*n, W=SV.CW, H=SV.CH, g=new THREE.Group();
  const wx=u=>(u+SV.OX)*S+S/2, wz=v=>v*S+S/2, K=(u,v)=>v*W+u, inC=(u,v)=>u>=0&&v>=0&&u<W&&v<H;
  // chão
  const [gt,gty]=svGroundTex(u0,v0); const gm=new THREE.Mesh(new THREE.PlaneGeometry(n*S,n*S),svGroundMat(gt,gty)); gm.userData.svOwn=true;
  gm.rotation.x=-Math.PI/2; gm.position.set((u0+SV.OX)*S+n*S/2,0,v0*S+n*S/2); g.add(gm);
  const walls={p:[],b:[],c:[],k:[]}, glass=[], glassK=[], fglass=[], trim=[], dark=[], wood=[], metal=[], net=[], trunk=[], leaf=[], cars=[], carsM=[], tops=[], tires=[], roofs=[], flats=[], gables={p:[],b:[],c:[],k:[]}, pumps=[], lamps=[];
  const R=svRng((SV.seed*31+ci*977+cj*131)>>>0);
  const bOf=k=>{ const b=SV.BI[k]; return b>=0?SV.bld[b]:null; };
  const NB=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let v=v0;v<Math.min(v0+n,H);v++) for(let u=u0;u<Math.min(u0+n,W);u++){ const k=K(u,v), s=SV.SK[k]; const x=wx(u), z=wz(v);
    if(s===SVS.water){ for(const [a,c] of NB){ if(!inC(u+a,v+c)) continue; const g2=SV.GK[K(u+a,v+c)]; if(g2===SVG.water||g2===SVG.road) continue;   // margem de concreto
        walls.k.push([x+a*(S/2-0.15),-0.3,z+c*(S/2-0.15),a?0.3:S,2.0,a?S:0.3,0,0x8a8a84]); } continue; }   /* margem de concreto desce até o fundo do rio */
    if(!s&&SV.GK[k]===SVG.road) for(const [a,c] of NB){ if(!inC(u+a,v+c)||SV.GK[K(u+a,v+c)]!==SVG.water) continue;   // ponte: guarda-corpo e meio-fio
        const ex=x+a*(S/2-0.08), ez=z+c*(S/2-0.08); metal.push([ex,1.05,ez,a?0.08:S,0.08,a?S:0.08,0]); metal.push([ex,0.55,ez,a?0.06:S,0.06,a?S:0.06,0]); metal.push([ex,0.55,ez,0.08,1.1,0.08,0]); walls.k.push([ex,0.12,ez,a?0.25:S,0.24,a?S:0.25,0,0x9a9a94]); }
    if(!s){ if(SV.rmR&&SV.rmR.has(k)) for(let i=SV.rmR.get(k);i>0;i--) R();   /* A6: célula destruída gasta os sorteios que gastava (o resto do pedaço não muda) */
      // postes nas calçadas (sem colisão), a cada 12 células, do lado da rua
      if(SV.GK[k]===SVG.side&&(u+v)%12===0&&!(SV.poleGone&&SV.poleGone.has(k))){   /* B5: poste derrubado não volta */ const rd=[[1,0],[-1,0],[0,1],[0,-1]].find(([a,c])=>inC(u+a,v+c)&&SV.GK[K(u+a,v+c)]===SVG.road);
        if(rd){ const px=x+rd[0]*0.7, pz=z+rd[1]*0.7; metal.push([px,2.6,pz,0.12,5.2,0.12,0]); metal.push([px+rd[0]*0.6,5.15,pz+rd[1]*0.6,rd[0]?1.3:0.08,0.08,rd[1]?1.3:0.08,0]); lamps.push([px+rd[0]*1.15,5.05,pz+rd[1]*1.15,0.45,0.14,0.3,rd[0]?0:Math.PI/2]); } }
      continue; }
    const b=bOf(k), tk=b?SVTX[b.type]||'p':'k', colW=b?(tk==='b'?svLight(b.col,0.55):b.col):0x6a6e60;
    const thin=b&&svIsBW(u,v)?svWallBoxes(u,v):null;
    /* calçadinha de cimento na metade de fora das paredes externas (a parede fina fica no meio da célula) */
    if(thin){ const X0=x-S/2, Z0=z-S/2, hw=SV.WT/2; if(v===b.z0) walls.k.push([x,0.03,Z0+(S/2-hw)/2,S,0.06,S/2-hw,0,0x8a8680]); if(v===b.z1) walls.k.push([x,0.03,Z0+S-(S/2-hw)/2,S,0.06,S/2-hw,0,0x8a8680]);
      if(u===b.x0) walls.k.push([X0+(S/2-hw)/2,0.03,z,S/2-hw,0.06,S,0,0x8a8680]); if(u===b.x1) walls.k.push([X0+S-(S/2-hw)/2,0.03,z,S/2-hw,0.06,S,0,0x8a8680]); }
    if(s===SVS.wall&&thin) for(const q of thin) walls[tk].push([(q[0]+q[2])/2,WH/2,(q[1]+q[3])/2,q[2]-q[0],WH,q[3]-q[1],0,colW]);
    else if(s===SVS.win&&thin){ const alongX=SV.WD[k]===1, T=SV.WT;
      for(const q of thin){ const qx=(q[0]+q[2])/2, qz=(q[1]+q[3])/2, sx=q[2]-q[0], sz=q[3]-q[1]; walls[tk].push([qx,0.45,qz,sx,0.9,sz,0,colW]); walls[tk].push([qx,2.8,qz,sx,0.8,sz,0,colW]); }
      let ox=0, oz=0; if(alongX){ oz=(inC(u,v-1)&&SV.BI[K(u,v-1)]!==SV.BI[k])?-1:1; } else { ox=(inC(u-1,v)&&SV.BI[K(u-1,v)]!==SV.BI[k])?-1:1; }
      const L=S-0.3; glass.push([x,1.65,z,alongX?L:0.04,1.48,alongX?0.04:L,0]); glassK.push(k);
      for(const sd of [1,-1]){ const fx=x+ox*sd*(T/2), fz=z+oz*sd*(T/2);
        trim.push([fx+ox*sd*0.05,0.88,fz+oz*sd*0.05,alongX?S-0.1:(sd>0?0.22:0.16),0.07,alongX?(sd>0?0.22:0.16):S-0.1,0]);   /* peitoril (fora mais largo) */
        trim.push([fx+ox*sd*0.02,2.42,fz+oz*sd*0.02,alongX?S-0.2:0.06,0.1,alongX?0.06:S-0.2,0]);   /* verga */
        for(const e of [-1,1]) trim.push([fx+ox*sd*0.02+(alongX?e*(S/2-0.15):0),1.65,fz+oz*sd*0.02+(alongX?0:e*(S/2-0.15)),0.07,1.5,0.07,0]);   /* batentes */ }
      trim.push([x,1.65,z,alongX?0.05:0.06,1.48,alongX?0.06:0.05,0]); trim.push([x,1.65,z,alongX?L:0.06,0.05,alongX?0.06:L,0]);   /* cruz no meio do vidro */
      if(b&&b.type==='casa'&&R()<0.6){ const sc=[0x3a5a3a,0x5a3a2a,0x2a3a5a,0x6a5a3a][(b.n*7)%4]; for(const sd of [-1,1]) wood.push([x+ox*(T/2+0.06)+(alongX?sd*(S/2+0.25):0),1.65,z+oz*(T/2+0.06)+(alongX?0:sd*(S/2+0.25)),alongX?0.48:0.05,1.6,alongX?0.05:0.48,0,sc]); } }   /* venezianas */
    else if(s===SVS.wall) walls[tk].push([x,WH/2,z,S,WH,S,0,colW]);
    else if(s===SVS.win){ const alongX=SV.WD[k]===1; const ry=alongX?0:Math.PI/2;   /* janela de parede cheia (sem prédio) */
      walls[tk].push([x,0.45,z,S,0.9,S,0,colW]); walls[tk].push([x,2.8,z,S,0.8,S,0,colW]);
      // lado de fora: a célula vizinha que não é do prédio
      let ox=0, oz=0; if(alongX){ oz=(inC(u,v-1)&&SV.BI[K(u,v-1)]!==SV.BI[k])?-1:1; } else { ox=(inC(u-1,v)&&SV.BI[K(u-1,v)]!==SV.BI[k])?-1:1; }
      const fx=x+ox*(S/2-0.12), fz=z+oz*(S/2-0.12);
      glass.push([fx,1.65,fz,alongX?S-0.3:0.05,1.48,alongX?0.05:S-0.3,0]); glassK.push(k);
      trim.push([x+ox*(S/2+0.03),0.88,z+oz*(S/2+0.03),alongX?S-0.1:0.3,0.08,alongX?0.3:S-0.1,0]);            // peitoril
      trim.push([x+ox*(S/2+0.01),2.42,z+oz*(S/2+0.01),alongX?S-0.2:0.08,0.1,alongX?0.08:S-0.2,0]);          // verga
      trim.push([fx+ox*0.03,1.65,fz+oz*0.03,alongX?0.06:0.06,1.48,0.06,0]); trim.push([fx+ox*0.03,1.65,fz+oz*0.03,alongX?S-0.3:0.06,0.06,alongX?0.06:S-0.3,0]);   // cruz
      // face de dentro: vidro, moldura e peitoril também (a parede da grade tem 2 m; sem isso a janela vira um túnel escuro visto de dentro)
      const ix=x-ox*(S/2-0.12), iz=z-oz*(S/2-0.12); glass.push([ix,1.65,iz,alongX?S-0.3:0.05,1.48,alongX?0.05:S-0.3,0]); glassK.push(k);
      trim.push([x-ox*(S/2+0.03),0.88,z-oz*(S/2+0.03),alongX?S-0.1:0.22,0.06,alongX?0.22:S-0.1,0]); trim.push([x-ox*(S/2+0.01),2.42,z-oz*(S/2+0.01),alongX?S-0.2:0.06,0.08,alongX?0.06:S-0.2,0]);
      for(const sd of [-1,1]) trim.push([ix-ox*0.03+(alongX?sd*(S/2-0.15):0),1.65,iz-oz*0.03+(alongX?0:sd*(S/2-0.15)),alongX?0.06:0.06,1.5,alongX?0.06:0.06,0]);
      trim.push([ix-ox*0.03,1.65,iz-oz*0.03,0.05,1.48,0.05,0]);
      if(b&&b.type==='casa'&&R()<0.6){ const sc=[0x3a5a3a,0x5a3a2a,0x2a3a5a,0x6a5a3a][(b.n*7)%4]; for(const sd of [-1,1]) wood.push([x+ox*(S/2+0.06)+(alongX?sd*(S/2+0.25):0),1.65,z+oz*(S/2+0.06)+(alongX?0:sd*(S/2+0.25)),alongX?0.48:0.05,1.6,alongX?0.05:0.48,0,sc]); } }   // venezianas
    else if(s===SVS.fence){ const chain=SV.GK[k]===SVG.conc||SV.GK[k]===SVG.road;
      /* cerca liga com as vizinhas (cantos e encontros em T fechados; antes o canto ficava com um lado só) */
      const fc=(a,c)=>(inC(u+a,v+c)&&(SV.SK[K(u+a,v+c)]===SVS.fence||SV.SK[K(u+a,v+c)]===SVS.wall||SV.SK[K(u+a,v+c)]===SVS.win))||svBbCityExt(u,v,a,c);   /* BB: liga também com a peça construída do lado */
      let arms=NB.filter(([a,c])=>fc(a,c)); if(!arms.length) arms=SV.WD[k]===2?[[0,1],[0,-1]]:[[1,0],[-1,0]];
      if(chain){ metal.push([x,0.68,z,0.07,1.36,0.07,0]);
        for(const [a,c] of arms){ const hx=x+a*S/4, hz=z+c*S/4; metal.push([hx,1.33,hz,a?S/2:0.04,0.04,a?0.04:S/2,0]); net.push([hx,0.68,hz,a?S/2:0.01,1.3,a?0.01:S/2,0]); } }
      else { const wc=[0xd8d2c4,0x8a6a48,0xbab4a6][(u*13+v*7)%3]===0x8a6a48?0x8a6a48:0xe0dacc;
        wood.push([x,0.55,z,0.12,1.1,0.12,0,wc]);
        for(const [a,c] of arms){ const hx=x+a*S/4, hz=z+c*S/4; for(const y of [0.32,0.82]) wood.push([hx,y,hz,a?S/2:0.05,0.08,a?0.05:S/2,0,wc]);
          for(let p=0;p<2;p++){ const o=S/8+p*S/4; wood.push([x+a*o,0.5,z+c*o,a?0.13:0.03,1.0,a?0.03:0.13,0,wc]); } } } }
    else if(s===SVS.tree){ const t0=trunk.length, l0=leaf.length, h=2.6+R()*2.0, r=1.3+R()*1.1; trunk.push([x,h/2,z,1,h,1,0]); const gc=[0x3c5a2a,0x4a6230,0x34502a,0x56602e][Math.floor(R()*4)];
      leaf.push([x,h+r*0.45,z,r,r*1.05,r,R()*6,gc]); for(let q=0;q<2;q++){ const a=R()*6.28, d=r*0.55; leaf.push([x+Math.cos(a)*d,h+r*(0.1+R()*0.4),z+Math.sin(a)*d,r*0.7,r*0.7,r*0.7,R()*6,svLight(gc,0.08*q)]); }
      (g.userData.trees||(g.userData.trees={}))[k]={t:trunk.slice(t0),l:leaf.slice(l0),h,r}; }   /* A7: a árvore que cai usa o mesmo desenho */
    else if(s===SVS.car){ const along=SV.WD[k]===1; const kn=along?k+1:k+W; if(along?(u+1>=W||SV.SK[kn]!==SVS.car):(v+1>=H||SV.SK[kn]!==SVS.car)) continue;
      const cx=along?x+S/2:x, cz=along?z:z+S/2, ry=along?Math.PI/2:0, mil=SV.BI[k]===-3;
      if(typeof svCarVar==='function'){ const I=svCarVar(cx,cz,ry,mil); carsM.push([cx,cz,ry,I.V.W,I.V.L,I.V.Hb,I.burnt?1:0,mil?1:0,I]); continue; }   /* modelos novos (A5) */
      const cc=mil?0x4a5232:[0x6a2a22,0x2a3a5a,0x8a8a86,0x2a2a2a,0x5a5a3a,0x9a7a3a,0x3a4a3a,0xb0aca0][Math.floor(R()*8)];
      const burnt=!mil&&R()<0.15, Lx=mil?2.3:1.85, Lz=mil?5.4:4.3, Hb=mil?1.1:0.72; carsM.push([cx,cz,ry,Lx,Lz,Hb,burnt?1:0,mil?1:0]); cars.push([cx,0.36+Hb/2,cz,Lx,Hb,Lz,ry,burnt?[0x1c1a18,0x2a2420,0x3a2a1e][Math.floor(R()*3)]:cc]);   /* alguns carros queimados */
      if(mil){ tops.push([cx+(along?1.6:0),1.62,cz+(along?0:-1.6),Lx-0.1,0.95,1.5,ry]); cars.push([cx+(along?-0.6:0),1.75,cz+(along?0:0.6),Lx,1.4,3.2,ry,0x3e4630]); }
      else { tops.push([cx+(along?-0.15:0),1.02+0.26,cz+(along?0:0.15),Lx-0.22,0.55,2.0,ry]); if(R()<0.35) dark.push([cx,0.55,cz,Lx+0.02,0.08,Lz+0.02,ry]); }
      for(const a of [-1,1]) for(const c of [-1,1]){ const wx2=a*(Lx/2-0.12), wz2=c*(Lz/2-0.75); tires.push([cx+(along?wz2:wx2),0.34,cz+(along?wx2:wz2),1,1,1,ry]); } }
    else if(s===SVS.pump){ pumps.push([x,0.7,z,0.6,1.4,0.9,0]); metal.push([x,1.5,z,0.66,0.2,0.96,0]); } }
  // portas: verga em cima da abertura e soleira
  for(const b of SV.bld){ if(!b.door||b.noRoof) continue; const [du,dv]=b.door; if(du<u0||du>=u0+n||dv<v0||dv>=v0+n) continue; const tk=SVTX[b.type]||'p', colW=tk==='b'?svLight(b.col,0.55):b.col;   /* AU: casa desabada não tem verga */
    const gone=k=>typeof SVWD!=='undefined'&&SVWD.gone.has(k);   /* parede derrubada não é vão de porta (a verga ficava comprida, flutuando) */
    const alongX=b.side<2; let a0=alongX?du:dv, a1=a0; const free=q=>alongX?(SV.SK[K(q,dv)]===SVS.none&&!gone(K(q,dv))&&q>b.x0&&q<b.x1):(SV.SK[K(du,q)]===SVS.none&&!gone(K(du,q))&&q>b.z0&&q<b.z1);
    while(free(a0-1)) a0--; while(free(a1+1)) a1++; const dw=a1-a0+1, mid=(a0+a1)/2, x=alongX?wx(mid):wx(du), z=alongX?wz(dv):wz(mid);   // largura da abertura medida na própria parede
    const T=SV.WT, sx=alongX?S*dw:T, sz=alongX?T:S*dw; walls[tk].push([x,2.3+(WH-2.3)/2,z,sx,WH-2.3,sz,0,colW]);
    trim.push([x,2.28,z,alongX?sx:T+0.06,0.08,alongX?T+0.06:sz,0]); dark.push([x,0.02,z,alongX?sx:T+0.1,0.04,alongX?T+0.1:sz,0]); }
  // telhados (pelo pedaço onde fica o centro do prédio)
  for(const b of SV.bld){ const cu=(b.x0+b.x1)/2, cv=(b.z0+b.z1)/2; if(cu<u0||cu>=u0+n||cv<v0||cv>=v0+n) continue;
    const RA=[walls.p,walls.b,walls.c,walls.k,gables.p,gables.b,gables.c,gables.k,trim,roofs,flats,metal,fglass,wood], rL=RA.map(q=>q.length);   /* A6: o que este prédio põe em cima (telhado, forro, andares) */
    const T=SVT[b.type], ins=S/2-SV.WT/2, X0=(b.x0+SV.OX)*S+ins, X1=(b.x1+1+SV.OX)*S-ins, Z0=b.z0*S+ins, Z1=(b.z1+1)*S-ins, CX=(X0+X1)/2, CZ=(Z0+Z1)/2, Wd=X1-X0, Dp=Z1-Z0, tk=SVTX[b.type]||'p', colW=tk==='b'?svLight(b.col,0.55):b.col;
    if(b.type==='casa'){ const ridgeX=Wd>=Dp, span=ridgeX?Dp:Wd, len=(ridgeX?Wd:Dp)+0.7, a=0.5, half=span/2+0.45, rise=(span/2)*Math.tan(a), sl=half/Math.cos(a), UP=svSobrado(b)?2.9:0, RT=WH+UP;
      const UPL=UP&&typeof svUpPlan==='function'?svUpPlan(b):null;   /* AA: andar de cima por dentro (escada, piso, quartos) */
      if(UP) svSobradoDraw(b,X0,X1,Z0,Z1,CX,CZ,Wd,Dp,UP,walls[tk],colW,trim,fglass,wood,!!UPL);   /* sobrado: andar de cima por fora (fachada com janelas) */
      gables[tk].push([CX,RT,CZ,span,rise,ridgeX?Wd:Dp,ridgeX?Math.PI/2:0,colW]);
      if(UPL) for(const q of svUpRects(X0+0.01,Z0+0.01,X1-0.01,Z1-0.01,UPL.hole)) trim.push([(q[0]+q[2])/2,WH-0.03,(q[1]+q[3])/2,q[2]-q[0],0.06,q[3]-q[1],0]);   /* forro com o vão da escada */
      else trim.push([CX,WH-0.03,CZ,Wd-0.02,0.06,Dp-0.02,0]);   // forro: por dentro não se vê o vão do telhado (nem o céu pelos oitões)
      for(const sd of [-1,1]){ const off=sd*Math.cos(a)*sl/2, y=RT+rise-Math.sin(a)*sl/2+0.06;
        if(ridgeX) roofs.push([CX,y,CZ+off,len,0.14,sl,0,T.r,sd*a,0]); else roofs.push([CX+off,y,CZ,sl,0.14,len,0,T.r,0,-sd*a]); }
      if(R()<0.55){ const chx=CX+(ridgeX?Wd*0.25:span*0.18), chz=CZ+(ridgeX?span*0.18:Dp*0.25); walls.b.push([chx,RT+rise*0.8,chz,0.7,rise*1.3,0.7,0,0xd0c8b8]); } }   // chaminé
    else { const fl=Math.max(1,b.floors|0), FH2=3.2, TOP=WH+(fl-1)*FH2;
      flats.push([CX,WH+0.15,CZ,Wd+0.3,0.3,Dp+0.3,0,svLight(T.r,0.35)]);   // forro do térreo (e laje, se for de um andar)
      if(fl>1){ const hh=TOP-WH; for(const [px,pz,sx,sz] of [[CX,Z0+0.15,Wd,0.3],[CX,Z1-0.15,Wd,0.3],[X0+0.15,CZ,0.3,Dp],[X1-0.15,CZ,0.3,Dp]]) walls[tk].push([px,WH+hh/2+0.15,pz,sx,hh,sz,0,colW]);
        for(let f=1;f<fl;f++){ const y=WH+(f-1)*FH2+1.75; trim.push([CX,WH+(f-1)*FH2+0.2,CZ,Wd+0.12,0.16,Dp+0.12,0]);   // faixa entre andares
          for(const [px,pz,len,ax] of [[CX,Z0-0.02,Wd-1.2,1],[CX,Z1+0.02,Wd-1.2,1],[X0-0.02,CZ,Dp-1.2,0],[X1+0.02,CZ,Dp-1.2,0]]){ fglass.push([px,y,pz,ax?len:0.06,1.5,ax?0.06:len,0]);
            const nm=Math.max(1,Math.floor(len/2.2)); for(let m=0;m<=nm;m++){ const o=-len/2+m*len/nm; trim.push([px+(ax?o:0),y,pz+(ax?0:o),ax?0.1:0.09,1.56,ax?0.09:0.1,0]); }
            trim.push([px,y-0.8,pz,ax?len:0.1,0.07,ax?0.1:len,0]); trim.push([px,y+0.8,pz,ax?len:0.1,0.07,ax?0.1:len,0]); } }
        flats.push([CX,TOP+0.15,CZ,Wd+0.3,0.3,Dp+0.3,0,svLight(T.r,0.35)]); }
      for(const [px,pz,sx,sz] of [[CX,Z0-0.05,Wd+0.3,0.2],[CX,Z1+0.05,Wd+0.3,0.2],[X0-0.05,CZ,0.2,Dp+0.3],[X1+0.05,CZ,0.2,Dp+0.3]]) walls[tk].push([px,TOP+0.5,pz,sx,0.7,sz,0,colW]);   // platibanda
      const na=Math.min(4,Math.floor(Wd*Dp/120)); for(let i=0;i<na;i++) metal.push([X0+2+R()*(Wd-4),TOP+0.75,Z0+2+R()*(Dp-4),1.4,0.9,1.0,0]);   // caixas de ar e de água
      if(fl>=5) metal.push([CX,TOP+2.6,CZ,0.12,5,0.12,0]);   // antena
      if(b.type==='igreja'){ walls.p.push([CX,WH+3,Z0+1.2,2.4,6,2.4,0,colW]); trim.push([CX,WH+6.9,Z0+1.2,0.18,1.6,0.18,0]); trim.push([CX,WH+7.2,Z0+1.2,0.9,0.16,0.18,0]); } }   // torre e cruz
    { const sl=RA.map((q,i)=>q.slice(rL[i])); (g.userData.roofs||(g.userData.roofs={}))[b.n]=sl; if(b.noRoof) RA.forEach((q,i)=>{ q.length=rL[i]; }); }   /* A6: telhado que caiu não é desenhado (os sorteios acima continuam iguais) */
    if(b.canopy){ const C=b.canopy; flats.push([((C.u0+C.u1)/2+SV.OX)*S+S/2,4.2,(C.v0+C.v1)/2*S+S/2,(C.u1-C.u0+1)*S,0.35,(C.v1-C.v0+1)*S,0,0xd8d8d0]);
      for(const [a,c] of [[C.u0,C.v0],[C.u1,C.v0],[C.u0,C.v1],[C.u1,C.v1]]) metal.push([wx(a),2.1,wz(c),0.25,4.2,0.25,0]); }
    if(b.name&&b.door){ const sg=svSign(b.name,'#'+new THREE.Color(T.w[0]).getHexString()); const [du,dv]=b.door; const side=b.side, off=SV.WT/2+0.06;
      sg.position.set(wx(du)+(side===2?-off:side===3?off:0),WH-0.55,wz(dv)+(side===0?-off:side===1?off:0)); sg.rotation.y=side===0?Math.PI:side===1?0:side===2?-Math.PI/2:Math.PI/2; g.add(sg); } }
  for(const k in walls){ svInst(M.box,M.wallT[k],walls[k],g); svInst(M.gable,M.wallT[k],gables[k],g); }
  { const gm=svInst(M.box,M.glass,glass,g); if(gm) g.userData.glass={m:gm,k:glassK}; }   /* glassK: célula de cada vidro (o A4 quebra) */ svInst(M.box,M.fglass,fglass,g); svInst(M.box,M.trim,trim,g); svInst(M.box,M.dark,dark,g); svInst(M.box,M.woodT,wood,g); svInst(M.box,M.metal,metal,g); svInst(M.box,M.net,net,g);
  svInst(M.cyl,M.trunk,trunk,g); svInst(M.ico,M.leaf,leaf,g); svInst(M.box,M.car,cars,g); svInst(M.box,M.carTop,tops,g); svInst(M.wheel,M.tire,tires,g);
  svInst(M.box,M.roofT,roofs,g); svInst(M.box,M.flat,flats,g); svInst(M.box,M.pump,pumps,g); svInst(M.box,M.lampHead,lamps,g);
  g.userData.lamps=lamps.map(l=>[l[0],l[1],l[2],l[6]]);
  g.userData.cars=carsM;   /* faróis acesos (A3) */   // o dia e noite (91) acende luzes nos postes mais perto
  return g; }
/* colisão do tamanho real: cerca é uma faixa fina no meio da célula (dá para pular), árvore é o tronco, carro é a lataria.
   O CELLBOX do jogo é indexado pela grade; a da cidade tem outra largura, então as caixas dos outros mapas saem enquanto ela está ligada. */
/* caixa de colisão de uma célula da cidade (undefined = sem caixa fina: célula livre ou cheia, conforme a grade). O A6 usa ao derrubar e devolver paredes */
function svCellBoxOne(u,v){ const W=SV.CW, H=SV.CH, k=v*W+u, s=SV.SK[k]; if((s===SVS.wall||s===SVS.win)&&SV.BI[k]>=0){ const q=svWallBoxes(u,v); return q?(q.length===1?q[0]:q):undefined; }   /* parede fina: uma ou mais caixas (cantos e encontros em T) */
  if(s!==SVS.fence&&s!==SVS.tree&&s!==SVS.car&&s!==SVS.pump) return undefined; const x=u+SV.OX, X0=x*S, Z0=v*S, cx=X0+S/2, cz=Z0+S/2;
  if(s===SVS.fence){ const fc=(a,c)=>{ const uu=u+a, vv=v+c; if(uu<0||vv<0||uu>=W||vv>=H) return false; const q=SV.SK[vv*W+uu]; return q===SVS.fence||q===SVS.wall||q===SVS.win||svBbCityExt(u,v,a,c); };
    const E=fc(1,0), Wn=fc(-1,0), N=fc(0,-1), So=fc(0,1), L=[];
    if(E||Wn) L.push([Wn?X0:cx-0.1,cz-0.1,E?X0+S:cx+0.1,cz+0.1]); if(N||So) L.push([cx-0.1,N?Z0:cz-0.1,cx+0.1,So?Z0+S:cz+0.1]);
    if(!L.length){ const alongX=SV.WD[k]!==2; L.push(alongX?[X0,cz-0.1,X0+S,cz+0.1]:[cx-0.1,Z0,cx+0.1,Z0+S]); }
    return L.length===1?L[0]:L; }
  if(s===SVS.tree) return [cx-0.35,cz-0.35,cx+0.35,cz+0.35];
  if(s===SVS.pump) return [cx-0.35,cz-0.5,cx+0.35,cz+0.5];
  const along=SV.WD[k]===1, mil=SV.BI[k]===-3, hw=mil?1.18:0.96; return along?[X0,cz-hw,X0+S,cz+hw]:[cx-hw,Z0,cx+hw,Z0+S]; }
function svCellBoxesIn(){ SV.cbSave=new Map(CELLBOX); CELLBOX.clear(); const W=SV.CW, H=SV.CH;
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const b=svCellBoxOne(u,v); if(b!==undefined) CELLBOX.set(v*MW+u+SV.OX,b); } }
function svCellBoxesOut(){ CELLBOX.clear(); if(SV.cbSave) for(const [k,b] of SV.cbSave) CELLBOX.set(k,b); SV.cbSave=null; }
function svChunksFrame(all){ if(CUR!=='surv'||!SV.gen) return; const n=SV.CK, pu=Math.floor(P.pos.x/S)-SV.OX, pv=Math.floor(P.pos.z/S);
  const pci=Math.floor(pu/n), pcj=Math.floor(pv/n), NC=Math.ceil(SV.CW/n), NR=Math.ceil(SV.CH/n), R=SV.R; let built=0; const want=[];
  for(let dj=-R;dj<=R;dj++) for(let di=-R;di<=R;di++){ const ci=pci+di, cj=pcj+dj; if(ci<0||cj<0||ci>=NC||cj>=NR) continue; want.push([ci,cj,Math.abs(di)+Math.abs(dj)]); }
  want.sort((a,b)=>a[2]-b[2]); const on=new Set();
  /* no máximo um pedaço novo por quadro (e nenhum longe se o quadro anterior já foi lento): montar dois de uma vez travava a tela */
  for(const [ci,cj,dd] of want){ const key=ci+','+cj; on.add(key); let c=SV.chunks.get(key);
    if(!c){ if(!(all&&dd<=1)&&(built>=1||(dd>1&&(SV.lastDt||0)>0.05&&performance.now()-(SV.lbT||0)<300))) continue; SV.lbT=performance.now(); c={g:svBuildChunk(ci,cj)}; SV.chunks.set(key,c); MAPG.surv.add(c.g); built++; }
    c.g.visible=true; }
  for(const [key,c] of SV.chunks) if(!on.has(key)) c.g.visible=false; }
v9On('frame',dt=>{ SV.lastDt=dt||0; try{ svChunksFrame(); }catch(e){ console.warn('[Bunker] sobrevivência: pedaços',e); } });

/* ---------------- entrar / sair (etapa 1: pelo console) ---------------- */
function svStart(){ SV.run=SV.nextRun!=null?SV.nextRun>>>0:(Math.random()*4294967296)>>>0; SV.nextRun=null;   /* A8: continuar a campanha salva usa o mesmo sorteio */
  try{ svPickSpawn(svRng(SV.run)); }catch(e){} for(const z of zombies.slice()) removeZombie(z); G.toSpawn=0; G.round=1; G.rooms=new Set(['SO']);
  const [x,z]=MAPS.surv.start; P.pos.set(x,0,z); P.y=0; P.vy=0; P.yaw=0; try{ resetMotion(); }catch(e){} flowDirty=true; svChunksFrame(true);
  try{ svBegin(); }catch(e){ console.warn('[Bunker] sobrevivência: início',e); } }
function svEnter(newCity){ if(NET.mode){ try{ toast('A Sobrevivência por enquanto é só no solo (o cooperativo vem depois).',{bad:true}); }catch(e){} return; }
  if(newCity) SV.gen=false; try{ closeConsole(); }catch(e){} setMap('surv'); startGame(); }   // o startGame da sobrevivência (82_surv_mode) cuida do resto
CMDS.sobrevivencia={d:'sobrevivencia [nova] · entra na cidade do modo Sobrevivência (etapa 1: explorar) · "nova" sorteia outra cidade',f:a=>{ svEnter(a[0]==='nova'); }};
CMDS.sv_ir={cheat:1,d:'sv_ir <delegacia|bombeiros|hospital|mercado|farmacia|armas|igreja|escola|posto|oficina|comando|arsenal|casa> · vai até o local na cidade',f:a=>{
  if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro (comando sobrevivencia).','err'); return; } const t=String(a[0]||'').toLowerCase();
  const b=t==='casa'?SV.spawn.home:SV.bld.find(q=>q.type===t); if(!b){ cprint('Locais: '+Object.keys(SV.specials).concat(['posto','oficina','comando','arsenal','casa']).join(', '),'err'); return; }
  const [du,dv]=b.door, side=b.side, o=side===0?[0,-2.5]:side===1?[0,2.5]:side===2?[-2.5,0]:[2.5,0];
  P.pos.set((du+SV.OX)*S+S/2+o[0]*S/2.5*1.2,0,dv*S+S/2+o[1]*S/2.5*1.2); P.y=0; P.yaw=side===0?0:side===1?Math.PI:side===2?-Math.PI/2:Math.PI/2; try{ resetMotion(); }catch(e){} flowDirty=true; cprint('na porta: '+t); }};
/* mapa da cidade inteira (depuração; a base do item Mapa da etapa 2) */
function svDrawMap(c,px){ const W=SV.CW, H=SV.CH; c.canvas.width=W*px; c.canvas.height=H*px;
  const col=(g,s,b)=>s===SVS.wall||s===SVS.win?(b>=0&&SV.bld[b]&&SVT[SV.bld[b].type].n?'#c8452e':'#2a2622'):s===SVS.fence?'#8a7a5a':s===SVS.tree?'#24361c':s===SVS.car?'#9a9a90':s===SVS.pump?'#c8452e':
    g===SVG.road?'#55565a':g===SVG.side?'#8a867e':g===SVG.grass?'#4d5a36':g===SVG.park?'#557040':g===SVG.conc?'#6e6e6a':g===SVG.dirt?'#6a5a40':g===SVG.forest?'#33402a':g===SVG.water?'#2a4a5a':'#a08a6a';
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=v*W+u; c.fillStyle=col(SV.GK[k],SV.SK[k],SV.BI[k]); c.fillRect(u*px,v*px,px,px); }
  c.font=`bold ${Math.max(10,px*5)}px sans-serif`; c.textAlign='center'; c.fillStyle='#fff'; c.strokeStyle='#000'; c.lineWidth=3;
  for(const b of SV.bld){ const T=SVT[b.type]; if(!T.n) continue; const x=(b.x0+b.x1)/2*px, y=(b.z0+b.z1)/2*px; c.strokeText(T.n,x,y); c.fillText(T.n,x,y); }
  const u=P.pos.x/S-SV.OX, v=P.pos.z/S; if(CUR==='surv'){ c.fillStyle='#ffdc3a'; c.beginPath(); c.arc(u*px,v*px,px*2.5,0,7); c.fill(); } }
CMDS.sv_mapa={d:'sv_mapa · mostra a cidade inteira (depuração)',f:()=>{ if(!SV.gen) svGen(SV_MAP_SEED); let el=document.getElementById('svmap'); if(el){ el.remove(); return; }
  el=document.createElement('canvas'); el.id='svmap'; el.style.cssText='position:fixed;inset:0;margin:auto;max-width:96vmin;max-height:96vmin;z-index:9999;border:2px solid #c9a24a;background:#000;image-rendering:pixelated';
  svDrawMap(el.getContext('2d'),3); el.onclick=()=>el.remove(); document.body.appendChild(el); cprint('Cidade nº '+(SV.seed%100000)+': '+SV.bld.length+' prédios. Clique no mapa para fechar.'); }};
