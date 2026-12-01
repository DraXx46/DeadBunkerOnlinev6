/* ================= v9 · SOBREVIVÊNCIA · CARROS =================
   · modelos novos: sedã, hatch, picape e caminhão do exército. Lataria em perfil com caixas de roda, para-brisa e vidros, colunas,
     teto, para-choques, grade, faróis, lanternas, piscas, placas, retrovisores, maçanetas, vãos das portas e rodas com calota.
     Sujeira embaixo, poeira no teto, ferrugem nos queimados. Cada pedaço da cidade junta todos os carros dele em 2 desenhos
   · E na frente abre o capô (gasolina, bateria, motor, óleo; teclas 1 a 5 põem/tiram), atrás abre o porta-malas (o loot do 84),
     do lado entra. Capô e tampa abrem animados
   · carro com alarme (A4): qualquer coisa sem desarmar antes dispara. Segurar E desarma
   · dentro: ligação direta (segure W), W/S acelera e freia/ré, A/D vira, Espaço freio de mão, H buzina, L faróis, E sai.
     Câmera em terceira pessoa atrás do carro (o mouse gira em volta). Atropela zumbis, bate em parede (estraga o motor),
     gasta gasolina e óleo, carrega a bateria, o motor faz barulho e chama zumbis
   · o carro fica onde você deixou até a próxima campanha */
const SVCAR={V:null,M:null,st:new Map(),cont:new Map(),moved:new Set(),dyn:[],drive:null,near:null,zone:'',np:{x:0,z:0},nearT:0,ht:0,hc:null,hz:'',hood:null,hoodEl:null,hdT:0,lids:[],hudT:0,saved:null};
const SVCAR_PAL=[0x8a3226,0x34507a,0x9a9a94,0x3a3a3c,0x6e6a44,0xb08a3a,0x4a6a4a,0xc8c4b8,0x7a5a3a,0x2c5a6a,0x5a2a3a,0xa8a49a];
const SVCAR_BURN=[0x2a2420,0x3a2a1e,0x1c1a18];
function svCarKey(x,z){ return Math.round(x*10)+','+Math.round(z*10); }
/* sorteio fixo da cidade (modelo, cor, frente): não muda de campanha, senão o desenho do pedaço já montado ficaria errado */
function svCarSH(cx,cz){ return ((Math.floor(cx*5.1)*73856093)^(Math.floor(cz*3.3)*19349663)^Math.imul(((SV.seed|0)^0x2c1b)+91,2246822519))>>>0; }

/* ---------------- montagem dos modelos ---------------- */
const _caM=new THREE.Matrix4(), _caA=new THREE.Vector3(), _caB=new THREE.Vector3(), _caU=new THREE.Vector3(0,1,0), _caC=new THREE.Color();
function svCaPart(L,geo,col){ const g=geo.index?geo.toNonIndexed():geo; if(!g.attributes.normal) g.computeVertexNormals();
  L.push({p:Float32Array.from(g.attributes.position.array),n:Float32Array.from(g.attributes.normal.array),col}); if(g!==geo) g.dispose(); geo.dispose(); }
/* perfil lateral (z,y) extrudado na largura; taper = [y0,y1,k] estreita em cima (vidro e teto) */
function svCaExt(L,col,pts,w,bev,taper){ const sh=new THREE.Shape(); pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1])); const d=Math.max(0.01,w-2*bev);
  const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4,steps:1});
  _caM.set(0,0,-1,d/2, 0,1,0,0, 1,0,0,0, 0,0,0,1); g.applyMatrix4(_caM);
  if(taper){ const [y0,y1,k]=taper, p=g.attributes.position; for(let i=0;i<p.count;i++){ const t=clamp((p.getY(i)-y0)/(y1-y0),0,1); p.setX(i,p.getX(i)*(1-k*t)); } g.computeVertexNormals(); }
  svCaPart(L,g,col); }
function svCaBox(L,col,w,h,d,x,y,z,rx){ const g=new THREE.BoxGeometry(w,h,d); if(rx) g.rotateX(rx); g.translate(x,y,z); svCaPart(L,g,col); }
function svCaBar(L,col,t,a,b){ _caA.set(a[0],a[1],a[2]); _caB.set(b[0],b[1],b[2]); const g=new THREE.BoxGeometry(t,t,_caA.distanceTo(_caB)); _caM.identity(); _caM.lookAt(_caA,_caB,_caU); _caM.setPosition((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2); g.applyMatrix4(_caM); svCaPart(L,g,col); }
function svCaCyl(L,col,r,w,x,y,z,seg){ const g=new THREE.CylinderGeometry(r,r,w,seg||14,1); g.rotateZ(Math.PI/2); g.translate(x,y,z); svCaPart(L,g,col); }
function svCaArc(pts,zc,yc,r,n){ for(let i=0;i<=n;i++){ const a=Math.PI-i/n*Math.PI; pts.push([zc+r*Math.cos(a),yc+r*Math.sin(a)]); } }
function svCaWheel(r,w){ const L=[]; svCaCyl(L,'T',r,w,0,0,0,16); svCaCyl(L,'R',r*0.62,w+0.014,0,0,0,12); svCaCyl(L,0x3a3c40,r*0.22,w+0.03,0,0,0,8); return L; }
/* frente do modelo = +z; x = lados. Os números de cada modelo já são em metros, com o chanfro de 5 cm por fora */
function svCaSedan(V){ const W=1.78, gl=V.gl, mt=V.mt; V.n='Sedã'; const b=[[-2.08,0.35]]; svCaArc(b,-1.30,0.35,0.44,7); svCaArc(b,1.30,0.35,0.44,7);
  b.push([2.05,0.35],[2.12,0.42],[2.13,0.62],[2.08,0.77],[1.88,0.83],[1.32,0.89],[0.84,0.93],[-1.10,0.96],[-1.52,0.95],[-1.92,0.92],[-2.08,0.87],[-2.13,0.66],[-2.12,0.42]);
  svCaExt(gl,'P',b,W,0.05);
  svCaExt(gl,'G',[[0.86,0.90],[0.86,0.92],[0.12,1.36],[-0.70,1.38],[-1.30,0.94],[-1.30,0.90]],1.60,0.03,[0.95,1.40,0.17]);
  svCaExt(gl,'P',[[0.14,1.355],[-0.74,1.375],[-0.74,1.42],[0.10,1.40]],1.36,0.02,[1.3,1.45,0.03]);
  for(const s of [1,-1]){ svCaBar(gl,'P',0.065,[s*0.80,0.97,0.86],[s*0.675,1.38,0.12]); svCaBar(gl,'P',0.07,[s*0.80,0.97,-0.30],[s*0.675,1.39,-0.30]); svCaBar(gl,'P',0.075,[s*0.80,0.97,-1.28],[s*0.675,1.40,-0.71]); }
  svCaBox(mt,0x141416,W-0.24,0.05,3.9,0,0.31,0); for(const z of [1.30,-1.30]) svCaBox(mt,0x0b0b0c,W-0.34,0.42,0.86,0,0.53,z);
  for(const z of [2.12,-2.12]) svCaBox(mt,'B',W-0.02,0.17,0.17,0,0.43,z);
  svCaBox(mt,0x121214,0.74,0.12,0.03,0,0.66,2.185);
  for(const s of [1,-1]){ svCaBox(mt,'L',0.34,0.10,0.04,s*0.57,0.74,2.165); svCaBox(mt,'Tl',0.34,0.11,0.04,s*0.58,0.80,-2.155); svCaBox(mt,'Ind',0.12,0.05,0.04,s*0.80,0.60,2.19);
    svCaBox(mt,0x1c1c1e,0.10,0.08,0.16,s*0.94,1.00,0.70); svCaBox(mt,'C',0.02,0.03,0.12,s*0.893,0.86,0.10); svCaBox(mt,'C',0.02,0.03,0.12,s*0.893,0.86,-0.90);
    for(const z of [0.82,-0.30,-1.24]) svCaBox(mt,0x111112,0.006,0.50,0.012,s*0.891,0.64,z); }
  svCaBox(mt,'Pl',0.40,0.11,0.015,0,0.43,2.215); svCaBox(mt,'Pl',0.40,0.11,0.015,0,0.62,-2.19);
  Object.assign(V,{wr:0.34,ww:0.22,whp:[[0.76,0.34,1.30],[-0.76,0.34,1.30],[0.76,0.34,-1.30],[-0.76,0.34,-1.30]],wb:2.6,yH:0.74,dash:[0.40,1.0,0.78],
    hood:{a:[0.88,0.985],b:[2.07,0.865],w:W-0.16},trunk:{a:[-1.12,1.015],b:[-2.06,0.955],w:W-0.16}}); }
function svCaHatch(V){ const W=1.74, gl=V.gl, mt=V.mt; V.n='Hatch'; const b=[[-1.90,0.35]]; svCaArc(b,-1.20,0.35,0.43,7); svCaArc(b,1.20,0.35,0.43,7);
  b.push([1.88,0.35],[1.94,0.42],[1.95,0.62],[1.90,0.77],[1.70,0.83],[1.22,0.88],[0.92,0.92],[-1.80,0.97],[-1.90,0.96],[-1.95,0.70],[-1.94,0.42]);
  svCaExt(gl,'P',b,W,0.05);
  svCaExt(gl,'G',[[0.94,0.90],[0.94,0.92],[0.22,1.40],[-1.42,1.42],[-1.86,0.98],[-1.86,0.90]],1.58,0.03,[0.95,1.44,0.17]);
  svCaExt(gl,'P',[[0.24,1.395],[-1.44,1.415],[-1.44,1.46],[0.20,1.44]],1.32,0.02,[1.35,1.48,0.03]);
  for(const s of [1,-1]){ svCaBar(gl,'P',0.065,[s*0.785,0.97,0.94],[s*0.665,1.40,0.23]); svCaBar(gl,'P',0.07,[s*0.785,0.97,-0.42],[s*0.66,1.42,-0.42]); svCaBar(gl,'P',0.13,[s*0.78,1.00,-1.80],[s*0.66,1.42,-1.42]); }
  svCaBox(mt,0x141416,W-0.24,0.05,3.5,0,0.31,0); for(const z of [1.20,-1.20]) svCaBox(mt,0x0b0b0c,W-0.34,0.40,0.84,0,0.53,z);
  for(const z of [1.93,-1.93]) svCaBox(mt,'B',W-0.02,0.17,0.17,0,0.43,z);
  svCaBox(mt,0x121214,0.60,0.10,0.03,0,0.66,2.0);
  for(const s of [1,-1]){ svCaBox(mt,'L',0.32,0.10,0.04,s*0.55,0.74,1.975); svCaBox(mt,'Tl',0.30,0.11,0.04,s*0.60,0.80,-1.995); svCaBox(mt,'Ind',0.10,0.05,0.04,s*0.76,0.60,2.005);
    svCaBox(mt,0x1c1c1e,0.10,0.08,0.15,s*0.92,1.00,0.80); svCaBox(mt,'C',0.02,0.03,0.12,s*0.873,0.86,-0.30);
    for(const z of [0.90,-0.55]) svCaBox(mt,0x111112,0.006,0.50,0.012,s*0.871,0.64,z); }
  svCaBox(mt,'Pl',0.40,0.11,0.015,0,0.43,2.025); svCaBox(mt,'Pl',0.40,0.11,0.015,0,0.62,-2.01);
  Object.assign(V,{wr:0.33,ww:0.21,whp:[[0.74,0.33,1.20],[-0.74,0.33,1.20],[0.74,0.33,-1.20],[-0.74,0.33,-1.20]],wb:2.4,yH:0.74,dash:[0.40,1.0,0.86],
    hood:{a:[0.96,0.975],b:[1.88,0.865],w:W-0.16},trunk:{a:[-1.44,1.47],b:[-1.93,1.0],w:W-0.18,kind:'hatch'}}); }
function svCaPickup(V){ const W=1.90, gl=V.gl, mt=V.mt; V.n='Picape'; const b=[[-2.27,0.42]]; svCaArc(b,-1.48,0.42,0.48,7); svCaArc(b,1.48,0.42,0.48,7);
  b.push([2.25,0.42],[2.30,0.52],[2.31,0.78],[2.26,0.96],[1.98,1.02],[1.28,1.07],[1.10,1.08],[-0.56,1.08],[-0.56,0.84],[-2.27,0.84],[-2.31,0.72],[-2.30,0.52]);
  svCaExt(gl,'P',b,W,0.05);
  svCaExt(gl,'G',[[1.12,1.04],[1.12,1.06],[0.48,1.60],[-0.40,1.62],[-0.53,1.08],[-0.53,1.04]],1.70,0.03,[1.1,1.64,0.15]);
  svCaExt(gl,'P',[[0.50,1.595],[-0.42,1.615],[-0.42,1.66],[0.46,1.64]],1.46,0.02,[1.55,1.68,0.03]);
  for(const s of [1,-1]){ svCaBar(gl,'P',0.07,[s*0.85,1.12,1.12],[s*0.73,1.60,0.49]); svCaBar(gl,'P',0.11,[s*0.85,1.12,-0.54],[s*0.73,1.61,-0.42]);
    svCaBox(gl,'P',0.07,0.30,1.72,s*0.915,1.04,-1.42); svCaBox(mt,0x1a1a1c,0.09,0.03,1.74,s*0.915,1.205,-1.42); }
  svCaBox(gl,'P',1.84,0.30,0.07,0,1.04,-2.29);
  svCaBox(mt,0x2a2826,1.76,0.015,1.70,0,0.895,-1.42); svCaBox(mt,0x141416,W-0.26,0.05,4.2,0,0.38,0); for(const z of [1.48,-1.48]) svCaBox(mt,0x0b0b0c,W-0.36,0.46,0.98,0,0.62,z);
  for(const z of [2.30,-2.30]) svCaBox(mt,'C',W+0.02,0.20,0.17,0,0.50,z);
  svCaBox(mt,0x101012,0.92,0.24,0.035,0,0.82,2.355); for(const y of [0.74,0.82,0.90]) svCaBox(mt,'C',0.92,0.025,0.04,0,y,2.365);
  for(const s of [1,-1]){ svCaBox(mt,'L',0.26,0.14,0.04,s*0.63,0.86,2.345); svCaBox(mt,'Ind',0.10,0.06,0.04,s*0.84,0.70,2.375); svCaBox(mt,'Tl',0.24,0.10,0.03,s*0.69,0.92,-2.34);
    svCaBox(mt,0x1c1c1e,0.12,0.14,0.20,s*1.02,1.18,1.00); svCaBox(mt,'C',0.02,0.03,0.12,s*0.953,0.98,0.35);
    for(const z of [1.05,-0.50]) svCaBox(mt,0x111112,0.006,0.55,0.012,s*0.951,0.75,z); }
  svCaBox(mt,'Pl',0.40,0.11,0.015,0,0.50,2.395); svCaBox(mt,'Pl',0.40,0.11,0.015,0,0.70,-2.37);
  Object.assign(V,{wr:0.38,ww:0.25,whp:[[0.80,0.38,1.48],[-0.80,0.38,1.48],[0.80,0.38,-1.48],[-0.80,0.38,-1.48]],wb:2.96,yH:0.86,dash:[0.42,1.14,1.07],
    hood:{a:[1.13,1.13],b:[2.24,1.01],w:W-0.18},trunk:null}); }
function svCaTruck(V){ const W=2.30, gl=V.gl, mt=V.mt; V.n='Caminhão do exército'; const b=[[-2.62,0.62]]; svCaArc(b,-1.55,0.62,0.60,7); svCaArc(b,1.75,0.62,0.60,7);
  b.push([2.60,0.62],[2.65,0.75],[2.66,1.30],[2.60,1.42],[2.00,1.48],[1.22,1.48],[1.22,1.18],[-2.62,1.18],[-2.66,1.05],[-2.65,0.75]);
  svCaExt(gl,'P',b,W,0.05);
  svCaExt(gl,'P',[[1.98,1.44],[1.88,2.25],[1.24,2.27],[1.24,1.44]],2.16,0.04);
  svCaBox(gl,'G',1.84,0.52,0.03,0,1.88,1.975,-0.123); for(const s of [1,-1]) svCaBox(gl,'G',0.03,0.44,0.48,s*1.095,1.92,1.58);
  svCaBox(gl,'P',W,0.36,3.80,0,1.36,-0.70);
  svCaBox(mt,0x5a583a,2.24,0.86,3.76,0,1.97,-0.72); svCaBox(mt,0x55533a,2.0,0.12,3.76,0,2.44,-0.72);
  for(const z of [-2.3,-1.5,-0.7,0.1,0.9]) svCaBox(mt,0x3a3a26,2.28,0.90,0.05,0,1.98,z); svCaBox(mt,0x15150f,1.9,0.75,0.02,0,1.95,-2.61);
  svCaBox(mt,0x141416,W-0.3,0.08,5.0,0,0.55,0); for(const z of [-1.55,1.75]) svCaBox(mt,0x0b0b0c,W-0.40,0.6,1.18,0,0.85,z);
  svCaBox(mt,0x1c1c1a,W+0.04,0.24,0.20,0,0.72,2.67); svCaBox(mt,0x1c1c1a,W,0.16,0.16,0,0.72,-2.66);
  svCaBox(mt,0x161612,1.30,0.46,0.04,0,1.05,2.715); for(let i=0;i<5;i++) svCaBox(mt,0x2a2c26,1.30,0.03,0.05,0,0.88+i*0.085,2.72);
  for(const s of [1,-1]){ svCaBox(mt,'L',0.22,0.20,0.05,s*0.86,1.12,2.715); svCaBox(mt,'Ind',0.12,0.07,0.04,s*0.86,0.95,2.715); svCaBox(mt,'Tl',0.18,0.10,0.04,s*0.96,0.95,-2.715);
    svCaBox(mt,0x141414,0.06,0.30,0.18,s*1.26,1.95,1.78); svCaBox(mt,0x141414,0.18,0.03,0.03,s*1.17,1.95,1.80); }
  svCaBox(mt,'Pl',0.42,0.12,0.015,0,0.72,2.78);
  Object.assign(V,{wr:0.50,ww:0.34,whp:[[0.96,0.50,1.75],[-0.96,0.50,1.75],[0.96,0.50,-1.55],[-0.96,0.50,-1.55]],wb:3.3,yH:1.12,dash:null,
    hood:{a:[2.02,1.53],b:[2.62,1.47],w:W-0.3},trunk:null}); }
function svCaCount(L){ let n=0; for(const p of L) n+=p.p.length/3; return n; }
function svCarVars(){ if(SVCAR.V) return SVCAR.V;
  const mk=(id,fn)=>{ const V={id,gl:[],mt:[],wh:null,whp:[]}; fn(V); V.wh=svCaWheel(V.wr,V.ww); let mx=0, mz=0;
    for(const p of V.gl) for(let i=0;i<p.p.length;i+=3){ mx=Math.max(mx,Math.abs(p.p[i])); mz=Math.max(mz,Math.abs(p.p[i+2])); }
    V.W=+(mx*2).toFixed(3); V.L=+(mz*2).toFixed(3); V.Hb=(V.yH-0.36)/0.6; V.ng=svCaCount(V.gl); V.nm=svCaCount(V.mt); V.nw=svCaCount(V.wh); return V; };
  SVCAR.V=[mk('sedan',svCaSedan),mk('hatch',svCaHatch),mk('picape',svCaPickup),mk('caminhao',svCaTruck)]; return SVCAR.V; }
/* o 81 chama para cada carro do pedaço: modelo, cor, frente, queimado */
function svCarVar(cx,cz,ry,mil){ const VS=svCarVars(), h=svCarSH(cx,cz), r=(h>>>3)%100, vi=mil?3:r<44?0:r<78?1:2, V=VS[vi];
  const burnt=!mil&&((h>>>11)%100)<13, f=(h>>>7)&1?1:-1, col=mil?0x4a5232:burnt?SVCAR_BURN[(h>>>15)%3]:SVCAR_PAL[(h>>>17)%SVCAR_PAL.length];
  return {vi,V,col,burnt,f,mil:!!mil,th:ry+(f>0?0:Math.PI),chr:vi===2||((h>>>21)&3)===0,key:svCarKey(cx,cz)}; }

/* ---------------- cores e junção dos desenhos ---------------- */
function svCaCol(t,car){ let hex;
  if(typeof t==='number') hex=t; else switch(t){ case 'P': hex=car.col; break; case 'G': hex=car.burnt?0x0d0b0a:0x1c252c; break; case 'B': hex=car.chr?0x84868a:0x242428; break;
    case 'C': hex=0x84868a; break; case 'L': hex=0xc8ccd0; break; case 'Tl': hex=0x7a1410; break; case 'Ind': hex=0xb86a14; break; case 'Pl': hex=0xcfcab8; break;
    case 'T': hex=0x18181a; break; case 'R': hex=0x7a7c80; break; default: hex=0x808080; }
  _caC.setHex(hex); if(car.burnt&&t!=='P'&&t!=='G'){ _caC.multiplyScalar(0.28); _caC.r+=0.04; _caC.g+=0.03; _caC.b+=0.02; } return _caC; }
function svCaNoise(x,y,z){ const v=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453; return v-Math.floor(v); }
function svCaEmit(A,L,car,c,s,cx,cz,ox,oy,oz,gy){ let j=A.n*3; gy=gy||0; const pa=A.pos, na=A.nor, ca=A.col;
  for(const p of L){ const C=svCaCol(p.col,car), r0=C.r, g0=C.g, b0=C.b, P2=p.p, N=p.n, paint=p.col==='P';
    for(let i=0;i<P2.length;i+=3,j+=3){ const x=P2[i]+ox, y=P2[i+1]+oy, z=P2[i+2]+oz; pa[j]=x*c+z*s+cx; pa[j+1]=y; pa[j+2]=-x*s+z*c+cz;
      const nx=N[i], nz=N[i+2]; na[j]=nx*c+nz*s; na[j+1]=N[i+1]; na[j+2]=-nx*s+nz*c;
      let r=r0, g=g0, b=b0;
      if(paint){ const k=0.68+0.32*Math.min(1,Math.max(0,(y+gy-0.32)/0.55)); r*=k; g*=k; b*=k;   /* barro embaixo */
        if(car.burnt){ const t=svCaNoise(x,y,z); if(t<0.45){ const k2=0.55+t; r=r*(1-k2)+0.04*k2; g=g*(1-k2)+0.035*k2; b=b*(1-k2)+0.03*k2; } else { const k2=0.35+t*0.5; r=r*(1-k2)+0.36*k2; g=g*(1-k2)+0.16*k2; b=b*(1-k2)+0.06*k2; } }   /* fuligem e ferrugem */
        else if(y+gy>1.3){ r=r*0.82+0.09; g=g*0.82+0.085; b=b*0.82+0.075; } }   /* poeira no teto */
      ca[j]=r; ca[j+1]=g; ca[j+2]=b; } }
  A.n=j/3; }
function svCarMats(){ if(SVCAR.M) return SVCAR.M; const pot=typeof CFG!=='undefined'&&CFG.potato;
  const mk=o=>pot?new THREE.MeshLambertMaterial({vertexColors:true}):new THREE.MeshPhongMaterial(Object.assign({vertexColors:true},o));
  SVCAR.M={gl:mk({shininess:70,specular:0x555a60}),mt:mk({shininess:18,specular:0x1c1c1c})}; return SVCAR.M; }   /* só estes dois: material novo no meio do jogo recompila e trava */
function svCaGeo(A){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(A.pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(A.nor,3)); g.setAttribute('color',new THREE.BufferAttribute(A.col,3)); g.computeBoundingSphere(); return g; }
function svCaBuf(n){ return {pos:new Float32Array(n*3),nor:new Float32Array(n*3),col:new Float32Array(n*3),n:0}; }
function svCarGeo(list,wheels){ let ng=0, nm=0; for(const o of list){ ng+=o.V.ng; nm+=o.V.nm+(wheels?o.V.nw*o.V.whp.length:0); }
  const G2=svCaBuf(ng), M2=svCaBuf(nm);
  for(const o of list){ const c=Math.cos(o.th), s=Math.sin(o.th); svCaEmit(G2,o.V.gl,o.car,c,s,o.cx,o.cz,0,0,0); svCaEmit(M2,o.V.mt,o.car,c,s,o.cx,o.cz,0,0,0);
    if(wheels) for(const w of o.V.whp) svCaEmit(M2,o.V.wh,o.car,c,s,o.cx,o.cz,w[0],w[1],w[2]); }
  return [svCaGeo(G2),svCaGeo(M2)]; }
/* carros parados de um pedaço: 2 desenhos (lataria e vidro com brilho; o resto fosco) */
function svCarChunk(g){ if(g.userData.carG){ g.remove(g.userData.carG); g.userData.carG.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); g.userData.carG=null; }
  const VS=svCarVars(), list=[]; for(const q of (g.userData.cars||[])){ const I=q[8]; if(I) list.push({V:VS[I.vi],car:I,th:I.th,cx:q[0],cz:q[1]}); } if(!list.length) return;
  const [ga,gb]=svCarGeo(list,true), M=svCarMats(), grp=new THREE.Group(); grp.name='svcarros';
  for(const m of [new THREE.Mesh(ga,M.gl),new THREE.Mesh(gb,M.mt)]){ m.matrixAutoUpdate=false; m.userData.svCarGeo=true; m.castShadow=false; m.receiveShadow=false; grp.add(m); }
  g.add(grp); g.userData.carG=grp; }
{ const bc0=svBuildChunk; svBuildChunk=function(){ const g=bc0.apply(this,arguments); try{ svCarChunk(g); }catch(e){ console.warn('[Bunker] carros (desenho)',e); } return g; }; }
{ const d0=svDispose; svDispose=function(g){ try{ g.traverse(o=>{ if(o.userData&&o.userData.svCarGeo&&o.geometry) o.geometry.dispose(); }); }catch(e){} return d0.apply(this,arguments); }; }

/* ---------------- estado de cada carro (por campanha) ---------------- */
function svCarAlarm(D){ return (typeof SVZM!=='undefined'&&SVZM.alarms)?SVZM.alarms.get(D.key)||null:null; }
function svCarSt(q){ const I=q[8]; let D=SVCAR.st.get(I.key); if(D) return D; const h=svCarHash(q), V=I.V;
  D={key:I.key,q,I,V,x:q[0],z:q[1],h:I.th,mil:I.mil,burnt:I.burnt,dyn:false,g:null,cont:SVCAR.cont.get(I.key)||null,
    fuel:I.burnt?0:Math.min(1,((h>>>4)%100<30?0:0.04+((h>>>9)%55)/100)*(I.mil?1.6:1)), bat:I.burnt?0:((h>>>15)%100<38?0.03:0.35+((h>>>18)%65)/100),
    eng:I.burnt?0:0.3+((h>>>21)%70)/100, oil:I.burnt?0:0.15+((h>>>25)%85)/100, hot:false,run:false,v:0,steer:0,crank:0,lights:false,spin:0,brk:false};
  if(!D.cont){ const fx=Math.sin(D.h), fz=Math.cos(D.h), r=V.L/2+0.5, x=D.x-fx*r, z=D.z-fz*r;   /* carro sem porta-malas no 84 (encostado em tudo): cria um */
    D.cont={type:I.mil?'cacamba':'porta_malas',u:Math.floor(D.x/S)-SV.OX,v:Math.floor(D.z/S),b:-1,x:D.x,z:D.z,ry:0,ix:x,iz:z,items:null,seen:false,car:I.key}; D.cont._car0={x:D.x,z:D.z,ix:x,iz:z,u:D.cont.u,v:D.cont.v}; SVC.list.push(D.cont); SVCAR.cont.set(I.key,D.cont); }
  SVCAR.st.set(I.key,D); return D; }
/* porta-malas do 84: sai da busca de móveis (o E do carro cuida dele) */
function svCarLinkConts(){ SVCAR.cont=new Map(); for(const c of SVC.list){ if(c.type!=='porta_malas'&&c.type!=='cacamba') continue; const key=svCarKey(c.x,c.z); SVCAR.cont.set(key,c); c.car=key;
    c._car0={x:c.x,z:c.z,ix:c.ix,iz:c.iz,u:c.u,v:c.v}; const L=SVC.byChunk.get(svCK(c.u,c.v)); if(L){ const i=L.indexOf(c); if(i>=0) L.splice(i,1); } } }
{ const p0=svcPlace; svcPlace=function(){ const r=p0.apply(this,arguments); try{ svCarLinkConts(); }catch(e){ console.warn('[Bunker] carros: porta-malas',e); } return r; }; }

/* ---------------- perto do carro: capô, porta, porta-malas ---------------- */
function svCarNearFrame(){ SVCAR.near=null; if(CUR!=='surv'||!SV.chunks||SVCAR.drive||G.state!=='playing') return; const px=P.pos.x, pz=P.pos.z; let best=null, bd=1.25, bl=null;
  const test=(x,z,h,W,L,it)=>{ const dx=px-x, dz=pz-z; if(Math.abs(dx)>5||Math.abs(dz)>5) return; const c=Math.cos(h), s=Math.sin(h), lx=dx*c-dz*s, lz=dx*s+dz*c;
    const d=Math.hypot(Math.max(0,Math.abs(lx)-W/2),Math.max(0,Math.abs(lz)-L/2)); if(d<bd){ bd=d; best=it; bl=[lx,lz,W,L,x,z,h]; } };
  const ci=Math.floor((Math.floor(px/S)-SV.OX)/SV.CK), cj=Math.floor(Math.floor(pz/S)/SV.CK);
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const c=SV.chunks.get((ci+a)+','+(cj+b)); if(!c) continue; for(const q of (c.g.userData.cars||[])){ const I=q[8]; if(I) test(q[0],q[1],I.th,I.V.W,I.V.L,q); } }
  for(const D of SVCAR.dyn) test(D.x,D.z,D.h,D.V.W,D.V.L,D);
  if(!best) return; const D=Array.isArray(best)?svCarSt(best):best, [lx,lz,W,L,x,z,h]=bl;
  SVCAR.near=D; SVCAR.zone=lz>L/2-0.6?'hood':lz<-(L/2-0.6)?'trunk':'door';
  const qx=clamp(lx,-W/2,W/2), qz=clamp(lz,-L/2,L/2), c=Math.cos(h), s=Math.sin(h); SVCAR.np.x=x+qx*c+qz*s; SVCAR.np.z=z-qx*s+qz*c; }
function svCarText(){ const D=SVCAR.near; if(!D) return ''; const zn=SVCAR.zone, A=svCarAlarm(D), arm=A&&(A.st==='armed'||A.st==='ring');
  let act='';
  if(zn==='hood') act=D.burnt?'':`${PRESS} para abrir o capô`;
  else if(zn==='trunk'){ const c=D.cont, nm=D.mil||D.V.id==='picape'?'a caçamba':'o porta-malas'; act=c?`${PRESS} para abrir ${nm}`+(c.seen&&c.items?` · ${c.items.length?c.items.length+(c.items.length>1?' itens':' item'):'vazio'}`:''):''; }
  else act=D.burnt?'':`${PRESS} para entrar ${D.mil?'no caminhão':'no carro'}`;
  if(D.burnt&&!act) return zn==='door'?'Carro queimado: não dá para usar':'Carro queimado: o motor derreteu';
  if(arm){ const k=SVCAR.ht>0.25&&SVCAR.ht<90?` · ${Math.min(99,Math.round((SVCAR.ht-0.25)/2.6*100))}%`:''; const a2=act?` · ${act}`+(A.st==='armed'?' (dispara!)':''):'';
    return (A.st==='ring'?`${HOLD} para arrancar o fio da sirene`:`${HOLD} para desarmar o alarme (luz vermelha no painel)`)+k+a2; }
  return act; }
function svCarHold(dt){ const D=SVCAR.near; if(!D||SVCAR.ht>=90) return;
  if(SVCAR.ht===0){ SVCAR.hc=D; SVCAR.hz=SVCAR.zone; const A=svCarAlarm(D); if(!(A&&(A.st==='armed'||A.st==='ring'))){ SVCAR.ht=99; svCarAct(D,SVCAR.zone); return; } }
  SVCAR.ht+=dt; if(SVCAR.ht>0.25&&Math.random()<dt*5) try{ Snd.ui('tick'); }catch(e){}
  if(SVCAR.ht>=2.85){ SVCAR.ht=99; const A=svCarAlarm(SVCAR.hc||D); if(A){ const was=A.st==='ring'; svZAlarmStop(A,'off'); toast(was?'Você arrancou o fio da sirene.':'Alarme desarmado.'); try{ Snd.sample('rl_lever',{vol:0.6})||Snd.place(); }catch(e){} } } }
function svCarAct(D,zone){ const A=svCarAlarm(D);
  if(A&&A.st==='armed'&&!D.burnt) svZAlarmTrigger(A,zone==='hood'?'Abriu o capô e o alarme disparou!':zone==='trunk'?'Abriu o porta-malas e o alarme disparou!':'Abriu a porta e o alarme disparou!');
  if(zone==='trunk'){ if(D.cont){ try{ Snd.sample('door_metal',{vol:0.35,rate:1.3}); }catch(e){} svcSearch(D.cont); } return; }
  if(D.burnt){ toast('Carro queimado.',{bad:true}); return; }
  if(zone==='hood') svHoodOpen(D); else svCarEnter(D); }
const SVCARI={get x(){ return SVCAR.near?SVCAR.np.x:-1e6; }, get z(){ return SVCAR.near?SVCAR.np.z:-1e6; }, r:1.9, hold:true,
  enabled:()=>CUR==='surv'&&!!SVCAR.near&&!SVCAR.drive&&!SVCAR.hood&&G.state==='playing'&&!(typeof SVI!=='undefined'&&SVI.open)&&!(typeof SVZM!=='undefined'&&SVZM.place),
  text:()=>svCarText(), holdUse:dt=>svCarHold(dt)};
interacts.push(SVCARI);
try{ SVZAI.enabled=()=>false; }catch(e){}   /* o E do alarme do A4 agora é o do carro */

/* ---------------- capô ---------------- */
function svHoodActs(D){ const g=svHave('gasolina'), gv=svHave('garrafa_vazia'), bt=svHave('bateria'), pc=svHave('pecas'), sc=svHave('sucata'), ol=svHave('oleo'), tool=svHasTool(['martelo','marreta','pe_de_cabra']);
  const pct=v=>Math.round(v*100)+'%', snd=n=>{ try{ Snd.sample(n,{vol:0.6})||Snd.place(); }catch(e){} }, noise=()=>{ try{ svNoise(D.x,D.z,6); }catch(e){} };
  return [
    {n:'Pôr gasolina',d:g?`galão na mochila: ${g} · +35%`:'precisa de um galão de gasolina',ok:g>0&&D.fuel<0.99,f:()=>{ svTakeMat('gasolina',1); D.fuel=Math.min(1,D.fuel+0.35); snd('metal_jerrycan'); noise(); toast('Tanque: '+pct(D.fuel)); }},
    {n:'Tirar gasolina',d:gv>=3?'mangueira e 3 garrafas vazias viram um galão (−35%)':'precisa de 3 garrafas vazias',ok:gv>=3&&D.fuel>=0.35,f:()=>{ svTakeMat('garrafa_vazia',3); D.fuel=Math.max(0,D.fuel-0.35); svStackIn(SVB.items,{id:'gasolina',q:1}); snd('metal_jerrycan'); toast('Encheu um galão. Tanque: '+pct(D.fuel)); }},
    {n:'Trocar a bateria',d:bt?`bateria na mochila: ${bt}`:'precisa de uma bateria de carro',ok:bt>0&&D.bat<0.95,f:()=>{ const it=SVB.items.find(q=>q.id==='bateria'), ch=it&&it.ch!=null?it.ch:1; svTakeMat('bateria',1); D.bat=ch; snd('rl_lever'); toast('Bateria trocada: '+pct(D.bat)); }},
    {n:'Consertar o motor',d:'1 peça, 2 sucatas e martelo ou pé de cabra · +25%',ok:pc>=1&&sc>=2&&!!tool&&D.eng<0.99,f:()=>{ svTakeMat('pecas',1); svTakeMat('sucata',2); try{ svToolUse(['martelo','marreta','pe_de_cabra']); }catch(e){} D.eng=Math.min(1,D.eng+0.25); snd('hammer'); noise(); toast('Motor: '+pct(D.eng)); }},
    {n:'Pôr óleo',d:ol?`óleo na mochila: ${ol}`:'precisa de óleo de motor',ok:ol>0&&D.oil<0.95,f:()=>{ svTakeMat('oleo',1); D.oil=1; snd('metal_jerrycan'); toast('Óleo trocado.'); }},
    {n:'Tirar a bateria',d:D.bat>0.15?`leva a bateria (${pct(D.bat)}): serve em outro carro`:'bateria sem carga',ok:D.bat>0.15,f:()=>{ const put=svBagAdd({id:'bateria',q:1,ch:D.bat}); if(!put){ toast('A mochila está cheia.',{bad:true}); return; } D.bat=0; D.run=false; snd('rl_lever'); toast('Tirou a bateria.'); }} ]; }
function svHoodOpen(D){ svHoodClose(); SVCAR.hood=D; const el=v9El('div','sv-hood',''); el.id='svhood'; document.body.appendChild(el); SVCAR.hoodEl=el; svHoodDraw(); try{ Snd.sample('door_metal',{vol:0.4,rate:1.25})||Snd.place(); }catch(e){} }
function svHoodClose(){ if(!SVCAR.hood) return; SVCAR.hood=null; if(SVCAR.hoodEl) SVCAR.hoodEl.remove(); SVCAR.hoodEl=null; }
function svHoodDraw(){ const D=SVCAR.hood, el=SVCAR.hoodEl; if(!D||!el) return; const bar=(n,v,c)=>`<div class="sv-hr"><span>${n}</span><i><b style="width:${Math.round(clamp(v,0,1)*100)}%;background:${c}"></b></i><em>${Math.round(clamp(v,0,1)*100)}%</em></div>`;
  const A=svHoodActs(D); el.innerHTML=`<h4>${D.V.n} · capô aberto</h4>${bar('Gasolina',D.fuel,'#d8a030')}${bar('Bateria',D.bat,'#5aa0d8')}${bar('Motor',D.eng,'#7ac860')}${bar('Óleo',D.oil,'#a08060')}`+
    `<div class="sv-ha">${A.map((a,i)=>`<div class="${a.ok?'':'no'}"><kbd>${i+1}</kbd>${a.n}<small>${a.d}</small></div>`).join('')}</div><p>E fecha · ${D.hot?'ligação direta já feita':'para ligar sem chave: entre e segure W'}</p>`; }
addEventListener('keydown',e=>{ if(!SVCAR.hood||CUR!=='surv') return; const m=/^(?:Digit|Numpad)([1-6])$/.exec(e.code);
  if(m){ e.preventDefault(); e.stopImmediatePropagation(); const a=svHoodActs(SVCAR.hood)[+m[1]-1]; if(a&&a.ok){ a.f(); svHoodDraw(); } else { try{ Snd.ui('deny'); }catch(err){} } return; }
  if(e.code==='KeyE'&&!e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); svHoodClose(); } },true);

/* ---------------- capô e tampa abrindo ---------------- */
function svCarLidMake(D,kind){ const V=D.V, T=kind==='hood'?V.hood:V.trunk; if(!T) return null; const M=svCarMats(), g=new THREE.Group(); g.position.set(D.x,0,D.z); g.rotation.y=D.h;
  const [az,ay]=T.a, [bz,by]=T.b, dz=bz-az, dy=by-ay, len=Math.hypot(dz,dy), r0=-Math.atan2(dy,dz), lp=[], bq=[];
  svCaBox(bq,0x141416,T.w-0.06,0.03,len-0.05,0,0,len/2);   /* vão escuro */
  if(kind==='hood'){ svCaBox(bq,0x4a4c50,0.62,0.15,Math.min(0.5,len*0.5),0,0.08,len*0.52); svCaBox(bq,0x1a1a1c,0.22,0.17,0.15,T.w*0.3,0.09,len*0.3); svCaBox(bq,0x9a1a14,0.05,0.03,0.05,T.w*0.3+0.06,0.19,len*0.3);
    svCaBox(bq,0xb89a30,0.1,0.08,0.1,-T.w*0.3,0.05,len*0.25); svCaCyl(bq,0x2a2a2c,0.05,0.5,0,0.12,len*0.78,8); }
  else svCaBox(bq,0x2a2a2c,0.5,0.05,0.5,0,0.03,len*0.5);   /* estepe */
  if(T.kind==='hatch'){ svCaBox(lp,'G',T.w-0.1,0.035,len*0.68,0,0,len*0.36); svCaBox(lp,'P',T.w,0.04,len*0.3,0,0,len*0.84); } else svCaBox(lp,'P',T.w,0.04,len,0,0,len/2);
  const mk=(L,mat)=>{ const A=svCaBuf(svCaCount(L)); svCaEmit(A,L,D.I,1,0,0,0,0,0,0,ay); return new THREE.Mesh(svCaGeo(A),mat); };
  const bp=new THREE.Group(); bp.position.set(0,ay+0.004,az); bp.rotation.x=r0; bp.add(mk(bq,M.mt)); g.add(bp);
  const pv=new THREE.Group(); pv.position.set(0,ay+0.02,az); pv.rotation.x=r0; pv.add(mk(lp,M.gl)); g.add(pv);
  g.traverse(o=>{ o.castShadow=false; o.receiveShadow=false; }); MAPG.surv.add(g);
  return {id:D.key+'|'+kind,D,kind,K:0,g,pv,r0,sg:dz>0?-1:1,amp:T.kind==='hatch'?1.2:1.1}; }
function svCarLids(dt){ const want=new Set(); if(SVCAR.hood&&SVCAR.hood.V.hood) want.add(SVCAR.hood.key+'|hood');
  try{ if(SVI.open&&SVI.cont&&SVI.cont.car){ const D=SVCAR.st.get(SVI.cont.car); if(D&&D.V.trunk&&!D.burnt) want.add(D.key+'|trunk'); } }catch(e){}
  for(const k of want) if(!SVCAR.lids.some(l=>l.id===k)){ const i=k.lastIndexOf('|'), D=SVCAR.st.get(k.slice(0,i)); if(D){ const l=svCarLidMake(D,k.slice(i+1)); if(l) SVCAR.lids.push(l); } }
  for(const l of SVCAR.lids.slice()){ const on=want.has(l.id); l.K=clamp(l.K+(on?dt*2.2:-dt*2.8),0,1); const k=l.K, e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    l.pv.rotation.x=l.r0+l.sg*e*l.amp; l.g.position.set(l.D.x,0,l.D.z); l.g.rotation.y=l.D.h;
    if(!on&&l.K<=0){ MAPG.surv.remove(l.g); l.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); SVCAR.lids.splice(SVCAR.lids.indexOf(l),1); } } }

/* ---------------- carro solto (depois de entrar a primeira vez) ---------------- */
function svCarChunkDrop(key){ const c=SV.chunks.get(key); if(!c) return; MAPG.surv.remove(c.g); try{ svDispose(c.g); }catch(e){} SV.chunks.delete(key); }
function svCarDynMesh(D){ const V=D.V, M=svCarMats(), [ga,gb]=svCarGeo([{V,car:D.I,th:0,cx:0,cz:0}],false), g=new THREE.Group(); g.name='svcarro';
  g.add(new THREE.Mesh(ga,M.gl),new THREE.Mesh(gb,M.mt)); const W2=svCaBuf(V.nw); svCaEmit(W2,V.wh,D.I,1,0,0,0,0,0,0); const wg=svCaGeo(W2); D.wheels=[];
  for(const p of V.whp){ const pv=new THREE.Group(); pv.position.set(p[0],p[1],p[2]); const m=new THREE.Mesh(wg,M.mt); pv.add(m); g.add(pv); D.wheels.push({pv,m,front:p[2]>0}); }
  const hm=new THREE.SpriteMaterial({map:glowTex,color:0xfff0c8,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}), tm=new THREE.SpriteMaterial({map:glowTex,color:0xff2a14,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0});
  for(const s of [1,-1]){ const a=new THREE.Sprite(hm); a.position.set(s*(V.W/2-0.32),V.yH,V.L/2+0.12); a.scale.set(1.3,1.3,1); g.add(a); const b=new THREE.Sprite(tm); b.position.set(s*(V.W/2-0.3),V.yH+0.05,-V.L/2-0.08); b.scale.set(0.8,0.8,1); g.add(b); }
  D.hlM=hm; D.tlM=tm; g.position.set(D.x,0,D.z); g.rotation.y=D.h; g.traverse(o=>{ o.castShadow=false; o.receiveShadow=false; }); MAPG.surv.add(g); D.g=g; }
function svCarAlarmVis(D){ const A=svCarAlarm(D); if(!A||!D.g||typeof svZMats!=='function') return; const M=svZMats(), V=D.V; const led=new THREE.Mesh(M.ledGeo,M.led); if(V.dash) led.position.set(V.dash[0],V.dash[1],V.dash[2]); else led.position.set(0.4,V.yH+0.5,V.L/2-1); D.g.add(led);
  const lg=new THREE.Sprite(M.ledG); lg.position.copy(led.position); lg.position.y+=0.02; lg.scale.set(0.28,0.28,1); D.g.add(lg); const fl=[];
  for(const a of [-1,1]) for(const e of [1,-1]){ const s=new THREE.Sprite(e===1?M.fl:M.fr); s.position.set(a*(V.W/2-0.3),V.yH,e*(V.L/2+0.1)); s.scale.set(1.4,1.4,1); s.visible=A.st==='ring'; D.g.add(s); fl.push(s); }
  A.led=led; A.lg=lg; A.fl=fl; led.visible=lg.visible=A.st==='armed'; }
/* tira o carro da grade (células, colisão e desenho do pedaço) e passa a desenhar ele sozinho */
function svCarDetach(D){ const q=D.q, along=Math.abs(Math.sin(q[2]))>0.5, cells=along?[[q[0]-S/2,q[1]],[q[0]+S/2,q[1]]]:[[q[0],q[1]-S/2],[q[0],q[1]+S/2]], ck=new Set(); D.cells=[];
  for(const [x,z] of cells){ const gx=Math.floor(x/S), gz=Math.floor(z/S), u=gx-SV.OX; if(u<0||u>=SV.CW||gz<0||gz>=SV.CH) continue; const k=gz*SV.CW+u; if(SV.SK[k]!==SVS.car) continue;
    D.cells.push({gx,gz,k,box:CELLBOX.get(gz*MW+gx)}); SV.SK[k]=SVS.none; if(SV.in){ grid[gz][gx]='.'; CELLBOX.delete(gz*MW+gx); } ck.add(Math.floor(u/SV.CK)+','+Math.floor(gz/SV.CK)); }
  flowDirty=true; SVCAR.moved.add(D.key); for(const key of ck) svCarChunkDrop(key); try{ svChunksFrame(true); }catch(e){}
  D.dyn=true; svCarDynMesh(D); SVCAR.dyn.push(D); svCarAlarmVis(D); return true; }
function svCarFree(D){ if(D.g){ MAPG.surv.remove(D.g); D.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); D.g=null; } for(const m of [D.hlM,D.tlM]) if(m) m.dispose(); }
/* nova campanha: tudo volta para o lugar */
function svCarRestore(){ const ck=new Set(); svHoodClose(); if(SVCAR.drive) svCarExit(true);
  for(const D of SVCAR.dyn){ svCarFree(D); for(const c of (D.cells||[])){ SV.SK[c.k]=SVS.car; if(SV.in){ grid[c.gz][c.gx]='c'; if(c.box!==undefined) CELLBOX.set(c.gz*MW+c.gx,c.box); } ck.add(Math.floor((c.gx-SV.OX)/SV.CK)+','+Math.floor(c.gz/SV.CK)); } }
  for(const c of SVCAR.cont.values()) if(c._car0) Object.assign(c,c._car0);
  for(const l of SVCAR.lids){ MAPG.surv.remove(l.g); } SVCAR.lids=[];
  for(const key of ck) svCarChunkDrop(key); SVCAR.dyn=[]; SVCAR.moved.clear(); SVCAR.st.clear(); SVCAR.near=null; flowDirty=true; if(ck.size&&SV.in) try{ svChunksFrame(true); }catch(e){} }
{ const b0=svBegin; svBegin=function(){ try{ svCarRestore(); }catch(e){ console.warn('[Bunker] carros: reinício',e); } return b0.apply(this,arguments); }; }
{ const g0=svGen; svGen=function(){ try{ svHoodClose(); if(SVCAR.drive) svCarExit(true); for(const D of SVCAR.dyn) svCarFree(D); for(const l of SVCAR.lids) MAPG.surv.remove(l.g); }catch(e){}
    SVCAR.dyn=[]; SVCAR.lids=[]; SVCAR.moved.clear(); SVCAR.st.clear(); SVCAR.near=null; return g0.apply(this,arguments); }; }

/* ---------------- colisão do carro ---------------- */
function svCarCellSolid(x,z){ const gx=Math.floor(x/S), gz=Math.floor(z/S); if(!inB(gx,gz)) return true; const ch=grid[gz][gx]; if(ch==='.'||ch==='o') return false;
  const b=CELLBOX.get(gz*MW+gx); if(b===undefined) return true; if(b===null) return false; const L=Array.isArray(b[0])?b:[b];
  for(const q of L) if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]) return true; return false; }
function svCarIn(D,x,z,m){ const c=Math.cos(D.h), s=Math.sin(D.h), dx=x-D.x, dz=z-D.z, lx=dx*c-dz*s, lz=dx*s+dz*c; return Math.abs(lx)<D.V.W/2+m&&Math.abs(lz)<D.V.L/2+m; }
function svCarSolid(x,z,r,ign){ for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]) if(svCarCellSolid(x+a,z+b)) return true;
  for(const b of propBoxes) if(b.on&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r) return true; for(const D of SVCAR.dyn) if(D!==ign&&svCarIn(D,x,z,r)) return true; return false; }
const SVCAR_PTS=[[-1,1],[1,1],[0,1],[-0.5,1],[0.5,1],[-1,-1],[1,-1],[0,-1],[-0.5,-1],[0.5,-1],[-1,0.5],[1,0.5],[-1,0],[1,0],[-1,-0.5],[1,-0.5]];
function svCarHitAt(D,x,z,h){ const c=Math.cos(h), s=Math.sin(h), hw=D.V.W/2-0.04, hl=D.V.L/2-0.04;
  for(const [a,b] of SVCAR_PTS){ const lx=a*hw, lz=b*hl, wx=x+lx*c+lz*s, wz=z-lx*s+lz*c; if(svCarCellSolid(wx,wz)) return [b,null];
    for(const O of SVCAR.dyn) if(O!==D&&Math.abs(O.x-x)<7&&Math.abs(O.z-z)<7&&svCarIn(O,wx,wz,0)) return [b,O]; }
  for(const O of SVCAR.dyn){ if(O===D||Math.abs(O.x-x)>7||Math.abs(O.z-z)>7) continue; const oc=Math.cos(O.h), os=Math.sin(O.h);   /* canto do outro dentro deste */
    for(const [a,b] of [[-1,1],[1,1],[-1,-1],[1,-1]]){ const lx=a*O.V.W/2, lz=b*O.V.L/2, wx=O.x+lx*oc+lz*os, wz=O.z-lx*os+lz*oc, dx=wx-x, dz=wz-z, qx=dx*c-dz*s, qz=dx*s+dz*c; if(Math.abs(qx)<hw&&Math.abs(qz)<hl) return [qz>0?1:-1,O]; } }
  return null; }
function svCarCrash(D,hit){ const sp=Math.abs(D.v), O=hit&&hit[1];
  if(sp>3){ const k=Math.min(1,(sp-3)/14); D.eng=Math.max(0,D.eng-k*0.14); try{ Snd.sample('hit_metal',{vol:0.6+k*0.7,rate:0.7}); Snd.impact('metal',D.x,D.z,1+k); }catch(e){} try{ shake(0.15+k*0.6); }catch(e){}
    try{ svNoise(D.x,D.z,18+sp*2.2); }catch(e){} for(const X of [D,O]){ if(!X) continue; const A=svCarAlarm(X); if(A&&A.st==='armed') svZAlarmTrigger(A,'A batida disparou o alarme!'); }
    if(O){ O.v=(O.v||0)+D.v*0.35; }   /* empurra o outro carro um pouco */
    if(sp>9) toast('Batida forte! O motor sentiu.',{bad:true}); D.v=-D.v*0.22; }
  else D.v=0; }

/* ---------------- dirigir ---------------- */
function svCarEnter(D){ if(SVCAR.drive) return; svHoodClose(); try{ if(SVI.open) svInvClose(true); }catch(e){}
  if(!D.dyn&&!svCarDetach(D)) return;
  SVCAR.drive=D; Object.assign(D,{v:0,steer:0,crank:0,camH:D.h,off:0,offT:0,camD:0,needRel:!!(keys.KeyW||keys.ArrowUp),nT:0,ckT:0,brk:false});
  SVCAR.saved={noVm:!!CINEMA.noVm}; CINEMA.noVm=true; V9CAM.fn=svCarCam; P.pitch=-0.05; P.yaw=D.h+Math.PI; D.lastYaw=P.yaw; P.pos.set(D.x,0,D.z); P.vx=P.vz=0;
  document.body.classList.add('sv-dirige'); svCarHud(true); try{ Snd.sample('door_metal',{vol:0.5,rate:1.1})||Snd.place(); }catch(e){}
  toast(D.hot?'W liga o motor · E sai':'Sem chave: segure W para fazer a ligação direta · E sai'); }
function svCarExit(force){ const D=SVCAR.drive; if(!D) return; if(!force&&Math.abs(D.v)>2.2){ toast('Pare o carro antes de sair.',{bad:true}); return; }
  let spot=null; const c=Math.cos(D.h), s=Math.sin(D.h), W=D.V.W, L=D.V.L;
  if(CUR==='surv'&&SV.in) for(const [lx,lz] of [[W/2+0.6,0.3],[-W/2-0.6,0.3],[W/2+0.6,-0.7],[-W/2-0.6,-0.7],[W/2+0.6,0.9],[-W/2-0.6,0.9],[0,L/2+0.8],[0,-L/2-0.8]]){ const x=D.x+lx*c+lz*s, z=D.z-lx*s+lz*c; if(!svCarSolid(x,z,0.38,null)){ spot={x,z}; break; } }
  if(!spot&&!force){ toast('Não tem espaço para abrir a porta.',{bad:true}); return; }
  SVCAR.drive=null; D.run=false; D.v=0; D.steer=0; D.lights=false; D.brk=false; try{ Snd.busEngine(0,0); }catch(e){} if(V9CAM.fn===svCarCam) V9CAM.fn=null; CINEMA.noVm=SVCAR.saved?SVCAR.saved.noVm:false;
  document.body.classList.remove('sv-dirige'); svCarHud(false);
  if(spot){ P.pos.set(spot.x,0,spot.z); P.vx=P.vz=0; P.yaw=D.h+Math.PI; P.pitch=0; } flowDirty=true; svCarPark(D); try{ svCarPose(D); }catch(e){}
  if(!force) try{ Snd.sample('door_metal',{vol:0.5})||Snd.place(); }catch(e){} }
/* porta-malas e alarme acompanham o carro */
function svCarPark(D){ const c=D.cont; if(c){ const fx=Math.sin(D.h), fz=Math.cos(D.h), r=D.V.L/2+0.5; c.x=D.x; c.z=D.z; c.ix=D.x-fx*r; c.iz=D.z-fz*r; c.u=Math.floor(D.x/S)-SV.OX; c.v=Math.floor(D.z/S); }
  const A=svCarAlarm(D); if(A){ A.x=D.x; A.z=D.z; A.ry=D.h; } }
function svCarCrankSnd(){ try{ Snd.prio(()=>{ const o=Snd.out(0.75,0,0.08,1800); if(!o) return; const t=Snd.now;
    for(let i=0;i<3;i++){ Snd.burstTo(o,{t:t+i*0.11,type:'bandpass',freq:150+Math.random()*40,q:2.5,dur:0.085,gain:0.5,attack:0.005}); Snd.oscTo(o,{t:t+i*0.11,type:'sawtooth',freq:60,freqEnd:46,dur:0.08,gain:0.1}); } }); }catch(e){} }
function svCarHorn(D){ try{ Snd.prio(()=>{ const o=Snd.out(0.9,0,0.25,2600); if(!o) return; const t=Snd.now; for(const f of [404,508]) Snd.oscTo(o,{t,type:'square',freq:f,dur:0.55,gain:0.16,attack:0.01}); }); }catch(e){} try{ svNoise(D.x,D.z,55); }catch(e){} }
function svCarDrive(D,dt){ const gy=IN.my||0, gx=IN.mx||0, thr=(keys.KeyW||keys.ArrowUp||gy<-0.35)?1:0, brk=(keys.KeyS||keys.ArrowDown||gy>0.35)?1:0, hb=!!keys.Space;
  let st=((keys.KeyA||keys.ArrowLeft)?1:0)-((keys.KeyD||keys.ArrowRight)?1:0); if(Math.abs(gx)>0.2) st=-gx;
  if(!thr) D.needRel=false;
  /* partida: ligação direta na primeira vez (2,6 s), depois só a chave virada (0,75 s) */
  if(!D.run){ if(thr&&!D.needRel){ const need=D.hot?0.75:2.6; if(D.crank===0){ svCarCrankSnd(); D.ckT=0.34; } D.crank+=dt; D.ckT-=dt; if(D.ckT<=0){ D.ckT=0.34; svCarCrankSnd(); }
      if(D.crank>=need){ D.crank=0; D.needRel=true; const why=D.bat<0.08?'A bateria está descarregada.':D.eng<=0.02?'O motor está quebrado.':D.fuel<=0.002?'O tanque está vazio.':null; const first=!D.hot; D.hot=true; D.bat=Math.max(0,D.bat-0.04);
        if(why){ toast(why+(first?' Pelo menos a ligação direta ficou feita.':''),{bad:true}); try{ Snd.ui('deny'); }catch(e){} }
        else { D.run=true; try{ Snd.sample('car_start',{vol:0.75,rate:1.3,prio:true}); }catch(e){} try{ svNoise(D.x,D.z,30,'motor'); }catch(e){} toast('O motor pegou!'); } } }
    else D.crank=0; }
  const eK=0.4+0.6*D.eng, vmax=(D.mil?14:D.V.id==='picape'?17.5:19.5)*eK, vrev=-5.5, v=D.v; let a=0;
  if(D.run){ if(thr) a+=v<-0.2?11:(D.mil?4.2:6.2)*eK*Math.max(0.12,1-v/vmax); if(brk){ if(v>0.3) a-=12; else a-=4.5*Math.max(0,1-v/vrev); } }
  else if(brk) a-=Math.sign(v)*12;
  if(!thr&&!(brk&&D.run&&v<=0.3)) a-=Math.sign(v)*(0.9+Math.abs(v)*0.06);   /* atrito e freio motor */
  if(hb) a-=Math.sign(v)*9;
  const v1=v+a*dt; D.v=clamp(v!==0&&Math.sign(v1)!==Math.sign(v)?0:v1,vrev,vmax*1.05); D.brk=hb||(brk&&D.v>0.3);
  const maxS=lerp(0.58,0.16,clamp(Math.abs(D.v)/20,0,1)); D.steer+=clamp(st*maxS-D.steer,-3*dt,3*dt);
  /* gasto */
  if(D.run){ D.fuel=Math.max(0,D.fuel-dt*(0.0004+thr*0.0026)*(D.mil?1.4:1)); D.oil=Math.max(0,D.oil-dt*0.0003); D.bat=Math.min(1,D.bat+dt*0.004); if(D.oil<0.04) D.eng=Math.max(0,D.eng-dt*0.006);
    if(D.fuel<=0){ D.run=false; toast('Acabou a gasolina.',{bad:true}); } else if(D.eng<=0){ D.run=false; toast('O motor morreu.',{bad:true}); }
    D.nT-=dt; if(D.nT<=0){ D.nT=1.5; try{ svNoise(D.x,D.z,14+Math.abs(D.v)*1.5,'motor'); }catch(e){} } }
  if(D.lights){ if(!D.run) D.bat=Math.max(0,D.bat-dt*0.002); if(D.bat<=0) D.lights=false; }
  const rpm=clamp(0.12+Math.abs(D.v)/Math.max(6,vmax)*0.8+(D.run&&thr?0.12:0),0,1); try{ Snd.busEngine(D.run&&G.state==='playing'?0.9:0,rpm); }catch(e){}
  /* andar em passos curtos, parando na primeira batida */
  const dist=D.v*dt, n=Math.max(1,Math.ceil(Math.abs(dist)/0.2)), dh=D.v*Math.tan(D.steer)/D.V.wb*dt*(hb&&Math.abs(D.v)>5?1.4:1);
  for(let i=0;i<n;i++){ const h1=D.h+dh/n, x1=D.x+Math.sin(h1)*dist/n, z1=D.z+Math.cos(h1)*dist/n, hit=svCarHitAt(D,x1,z1,h1);
    if(hit){ if(!svCarHitAt(D,D.x,D.z,h1)) D.h=h1; svCarCrash(D,hit); break; } D.x=x1; D.z=z1; D.h=h1; D.spin+=dist/n/D.V.wr; }
  svCarPark(D); P.pos.set(D.x,0,D.z); }
/* zumbis: atropelados ou empurrados para fora da lataria (também com o carro parado) */
function svCarZombies(D){ const c=Math.cos(D.h), s=Math.sin(D.h), hw=D.V.W/2+0.32, hl=D.V.L/2+0.32, sp=Math.abs(D.v), mine=D===SVCAR.drive;
  for(const z of zombies){ if(z.dead||z.state!=='inside') continue; const dx=z.pos.x-D.x, dz=z.pos.z-D.z; if(Math.abs(dx)>hl+1||Math.abs(dz)>hl+1) continue;
    const lx=dx*c-dz*s, lz=dx*s+dz*c; if(Math.abs(lx)>=hw||Math.abs(lz)>=hl) continue;
    if(mine&&sp>3.2&&!(z._svCarT>G.t-0.5)){ z._svCarT=G.t; const sg=Math.sign(D.v), fx=Math.sin(D.h)*sg, fz=Math.cos(D.h)*sg, side=lx>0?1:-1, rx=c*side, rz=-s*side;
      try{ damageZombie(z,sp*sp*7+sp*18,'body','carro',{x:z.pos.x,y:1.0,z:z.pos.z}); }catch(e){}
      z.kbx=(z.kbx||0)+fx*sp*0.8+rx*sp*0.35; z.kbz=(z.kbz||0)+fz*sp*0.8+rz*sp*0.35; z.stagT=Math.max(z.stagT||0,1.4);
      try{ emit('blood',z.pos.x,1.0,z.pos.z,10,3,0.7); Snd.sample('gore_splat',{vol:0.9,x:z.pos.x,z:z.pos.z,range:30}); Snd.sample('hit_metal',{vol:0.35,rate:0.8}); }catch(e){}
      try{ shake(0.12); }catch(e){} D.v*=z.kind==='brute'?0.55:0.86; D.eng=Math.max(0,D.eng-0.006); }
    const px=hw-Math.abs(lx), pz=hl-Math.abs(lz); let nx=lx, nz=lz; if(px<pz) nx=(lx<0?-1:1)*hw; else nz=(lz<0?-1:1)*hl; z.pos.x=D.x+nx*c+nz*s; z.pos.z=D.z-nx*s+nz*c; } }
function svCarPushP(){ for(const D of SVCAR.dyn){ const r=0.36, c=Math.cos(D.h), s=Math.sin(D.h), dx=P.pos.x-D.x, dz=P.pos.z-D.z, lx=dx*c-dz*s, lz=dx*s+dz*c, hw=D.V.W/2+r, hl=D.V.L/2+r;
    if(Math.abs(lx)>=hw||Math.abs(lz)>=hl) continue; let nx=lx, nz=lz; if(hw-Math.abs(lx)<hl-Math.abs(lz)) nx=(lx<0?-1:1)*hw; else nz=(lz<0?-1:1)*hl; P.pos.x=D.x+nx*c+nz*s; P.pos.z=D.z-nx*s+nz*c; } }
function svCarPose(D){ if(!D.g) return; D.g.position.set(D.x,0,D.z); D.g.rotation.y=D.h; for(const w of (D.wheels||[])){ w.m.rotation.x=D.spin; w.pv.rotation.y=w.front?D.steer:0; }
  const n=typeof SVDN!=='undefined'?SVDN.night||0:0.5, on=D.lights&&D.bat>0; if(D.hlM) D.hlM.opacity=on?0.3+0.6*n:0; if(D.tlM) D.tlM.opacity=D.brk&&D.bat>0?0.95:on?0.35:0; }
/* câmera atrás do carro: segue a direção com atraso, o mouse gira em volta e volta sozinho andando */
const _carT=new THREE.Vector3(), _carD=new THREE.Vector3();
function svCarCam(dt){ const D=SVCAR.drive; if(!D) return; dt=Math.min(dt||0.016,0.1);
  const dy=P.yaw-D.lastYaw; if(Math.abs(dy)>1e-5){ D.off+=dy; D.offT=G.t; } else if(G.t-(D.offT||0)>1.6&&Math.abs(D.v)>1.5) D.off*=Math.exp(-dt*1.8);
  while(D.off>Math.PI) D.off-=Math.PI*2; while(D.off<-Math.PI) D.off+=Math.PI*2;
  D.camH=angLerp(D.camH,D.h,1-Math.exp(-dt*(2.5+Math.abs(D.v)*0.15))); P.pitch=clamp(P.pitch,-0.9,0.4);
  const a=D.camH+D.off, el=clamp(0.3-P.pitch*0.7,0.04,1.0), dist=(D.mil?8.4:6.2)+Math.abs(D.v)*0.06;
  _carT.set(D.x,D.mil?1.9:1.25,D.z); _carD.set(-Math.sin(a)*Math.cos(el),Math.sin(el),-Math.cos(a)*Math.cos(el));
  let d=dist; try{ const t=rayWall(_carT,_carD,dist+0.3); if(t<dist+0.2) d=Math.max(1.2,t-0.3); }catch(e){} D.camD=D.camD?lerp(D.camD,d,d<D.camD?1:Math.min(1,dt*3)):d;
  camera.position.copy(_carT).addScaledVector(_carD,D.camD); if(camera.position.y<0.4) camera.position.y=0.4;
  camera.lookAt(_carT.x+Math.sin(a)*1.5,_carT.y+0.2,_carT.z+Math.cos(a)*1.5); P.yaw=a+Math.PI; D.lastYaw=P.yaw;
  if(camera.fov!==CHEAT.fov){ camera.fov=CHEAT.fov; camera.updateProjectionMatrix(); } try{ skyG.position.copy(camera.position); }catch(e){} }
function svCarHud(on){ let el=document.getElementById('svcarhud'); if(!on){ if(el) el.remove(); return; } if(!el){ el=v9El('div','sv-carhud',''); el.id='svcarhud'; document.body.appendChild(el); } svCarHudDraw(); }
function svCarHudDraw(){ const D=SVCAR.drive, el=document.getElementById('svcarhud'); if(!D||!el) return;
  const bar=(n,v,c)=>`<span class="sv-cb"><i>${n}</i><u><b style="width:${Math.round(clamp(v,0,1)*100)}%;background:${c}"></b></u></span>`;
  const st=D.run?(D.lights?'faróis acesos':''):D.crank>0?(D.hot?'Dando partida…':`Ligação direta… ${Math.min(99,Math.round(D.crank/2.6*100))}%`):(D.hot?'Motor desligado · W liga':'Segure W para fazer a ligação direta');
  el.innerHTML=`<b>${Math.round(Math.abs(D.v)*3.6)}<small>km/h</small></b><div>${bar('Gasolina',D.fuel,'#d8a030')}${bar('Motor',D.eng,'#7ac860')}${bar('Bateria',D.bat,'#5aa0d8')}</div>`+
    `<p>${st}</p><em>W/S acelera e freia · A/D vira · Espaço freio de mão · H buzina · L faróis · E sai</em>`; }
addEventListener('keydown',e=>{ const D=SVCAR.drive; if(!D||CUR!=='surv'||G.state!=='playing'||e.repeat) return; if((typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open)) return;
  if(e.code==='KeyH'){ e.preventDefault(); e.stopImmediatePropagation(); svCarHorn(D); }
  else if(e.code==='KeyL'){ e.preventDefault(); e.stopImmediatePropagation(); if(D.bat<=0.01){ toast('Sem bateria.',{bad:true}); return; } D.lights=!D.lights; try{ Snd.ui('tick'); }catch(err){} } },true);

/* ---------------- o resto do jogo enquanto dirige ---------------- */
{ const u0=updatePlayer; updatePlayer=function(dt){ const D=SVCAR.drive;
    if(!D||CUR!=='surv'){ const r=u0.apply(this,arguments); if(CUR==='surv'&&SVCAR.dyn.length) try{ svCarPushP(); }catch(e){} return r; }
    const ks=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','ControlLeft','ControlRight'], sv={};
    for(const k of ks){ sv[k]=keys[k]; keys[k]=false; } const mx=IN.mx, my=IN.my; IN.mx=0; IN.my=0; IN.edges.delete('jump');
    try{ return u0.apply(this,arguments); } finally { for(const k of ks) keys[k]=sv[k]; IN.mx=mx; IN.my=my; P.pos.set(D.x,0,D.z); P.vx=P.vz=0; P.y=0; P.vy=0; P.moveAmt=0; P.sprinting=false; P.crouch=0; IN.fire=false; IN.ads=false; } }; }
{ const w0=updateWeapons; updateWeapons=function(dt){ if(SVCAR.drive&&CUR==='surv'){ try{ worldFlash.intensity=Math.max(0,worldFlash.intensity-dt*40); }catch(e){} return; } return w0.apply(this,arguments); }; }
{ const i0=updateInteract; updateInteract=function(dt){ if(SVCAR.drive&&CUR==='surv'){ curInteract=null; setPrompt(''); if(IN.edges.has('use')) svCarExit(false); return; } return i0.apply(this,arguments); }; }
try{ const t0=tpsLive; tpsLive=function(){ return !SVCAR.drive&&t0.apply(this,arguments); }; }catch(e){}

v9On('frame',dt=>{ if(CUR!=='surv') return; dt=Math.min(dt||0.016,0.1);
  SVCAR.nearT-=dt; if(SVCAR.nearT<=0){ SVCAR.nearT=0.1; try{ svCarNearFrame(); }catch(e){ console.warn('[Bunker] carros: perto',e); SVCAR.near=null; } }
  if(!IN.use&&SVCAR.ht>0){ const hc=SVCAR.hc, hz=SVCAR.hz, t=SVCAR.ht; SVCAR.ht=0; SVCAR.hc=null; if(t<0.25&&hc) try{ svCarAct(hc,hz); }catch(e){ console.warn('[Bunker] carros',e); } }
  if(SVCAR.hood){ const D=SVCAR.hood; if(Math.hypot(D.x-P.pos.x,D.z-P.pos.z)>D.V.L/2+2.2||G.state!=='playing') svHoodClose(); else { SVCAR.hdT-=dt; if(SVCAR.hdT<=0){ SVCAR.hdT=0.5; svHoodDraw(); } } }
  const D=SVCAR.drive; if(D){ try{ svCarDrive(D,dt); }catch(e){ console.warn('[Bunker] carro: direção',e); } }
  for(const O of SVCAR.dyn){ try{ if(O!==D&&Math.abs(O.v||0)>0.05){ O.v*=Math.exp(-dt*3); const x1=O.x+Math.sin(O.h)*O.v*dt, z1=O.z+Math.cos(O.h)*O.v*dt; if(!svCarHitAt(O,x1,z1,O.h)){ O.x=x1; O.z=z1; svCarPark(O); } else O.v=0; }
      svCarZombies(O); svCarPose(O); }catch(e){} }
  try{ svCarLids(dt); }catch(e){}
  /* faróis do carro que você dirige: usa a primeira luz do A3 (o número de luzes não muda) */
  if(D&&D.lights&&D.bat>0&&typeof svLzSpots==='function'){ const sp=svLzSpots(), l=sp&&sp[0]; if(l){ const fx=Math.sin(D.h), fz=Math.cos(D.h), n=typeof SVDN!=='undefined'?SVDN.night||0:0.5;
      l.userData.car=null; l.position.set(D.x+fx*(D.V.L/2+0.1),D.V.yH+0.05,D.z+fz*(D.V.L/2+0.1)); l.target.position.set(D.x+fx*14,0,D.z+fz*14); l.target.updateMatrixWorld(); l.intensity=2.8*(0.35+0.65*n); } }
  if(D){ SVCAR.hudT-=dt; if(SVCAR.hudT<=0){ SVCAR.hudT=0.12; svCarHudDraw(); } } });
v9On('always',()=>{ const D=SVCAR.drive; if(!D) return; if(CUR!=='surv'||P.down||G.state==='dying'||G.state==='over'||G.state==='menu'||!SV.in){ try{ svCarExit(true); }catch(e){ SVCAR.drive=null; } return; }
  if(G.state!=='playing') try{ Snd.busEngine(0,0); }catch(e){} });

v9Css(`#svhood{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) translateX(250px);width:310px;padding:14px 16px;background:rgba(14,13,11,.93);border:1px solid rgba(200,180,140,.25);border-radius:6px;color:#e8dcc0;font:13px/1.35 system-ui,sans-serif;z-index:40;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#svhood h4{margin:0 0 8px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#c8a860}
.sv-hr{display:flex;align-items:center;gap:8px;margin:4px 0}.sv-hr span{width:64px;color:#bfb49a}.sv-hr i{flex:1;height:7px;background:rgba(255,255,255,.08);border-radius:4px;overflow:hidden}.sv-hr b{display:block;height:100%}.sv-hr em{width:38px;text-align:right;font-style:normal}
.sv-ha{margin-top:10px;border-top:1px solid rgba(255,255,255,.08);padding-top:6px}.sv-ha div{margin:6px 0}.sv-ha div.no{opacity:.42}
.sv-ha kbd{display:inline-block;min-width:16px;padding:0 4px;margin-right:8px;border:1px solid rgba(255,255,255,.3);border-radius:3px;text-align:center;font:11px monospace}.sv-ha small{display:block;margin-left:30px;color:#9a8f78;font-size:11px}
#svhood p{margin:8px 0 0;font-size:11px;color:#8a8070}
#svcarhud{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);min-width:300px;padding:7px 14px 6px;background:rgba(12,11,10,.8);border:1px solid rgba(200,180,140,.2);border-radius:6px;color:#e8dcc0;font:12px system-ui,sans-serif;text-align:center;z-index:30;pointer-events:none}
#svcarhud>b{font-size:24px;font-weight:700;line-height:1}#svcarhud>b small{font-size:11px;margin-left:4px;color:#a89a7a;font-weight:400}
#svcarhud>div{display:flex;gap:12px;justify-content:center;margin:6px 0 2px}.sv-cb{display:flex;align-items:center;gap:5px}.sv-cb i{font-style:normal;color:#a89a7a;font-size:11px}.sv-cb u{display:block;width:60px;height:6px;background:rgba(255,255,255,.1);border-radius:3px;overflow:hidden}.sv-cb b{display:block;height:100%}
#svcarhud p{margin:4px 0;color:#d8b860;min-height:14px}#svcarhud em{display:block;font-style:normal;font-size:11px;color:#8a8070}
body.sv-dirige #cross{display:none!important}
@media (max-width:760px){#svhood{transform:translate(-50%,-50%);width:86vw}#svcarhud{min-width:0;width:92vw}}
@media (max-height:560px){#svhood{font-size:11px;padding:8px 12px;max-height:94vh;overflow:hidden}#svhood .sv-ha small{display:none}#svhood .sv-ha div{margin:3px 0}#svcarhud{bottom:56px}#svcarhud em{display:none}}`);

/* ---------------- console ---------------- */
CMDS.sv_carro={cheat:1,d:'sv_carro [entrar] · vai até o carro bom mais perto (tanque, bateria, motor e óleo cheios, sem alarme)',f:a=>{ if(CUR!=='surv'){ cprint('Entre na Sobrevivência primeiro.','err'); return; }
  let best=null, bd=1e9; for(const c of SV.chunks.values()) for(const q of (c.g.userData.cars||[])){ const I=q[8]; if(!I||I.burnt||I.mil) continue; const d=Math.hypot(q[0]-P.pos.x,q[1]-P.pos.z); if(d<bd){ bd=d; best=q; } }
  let D=best?svCarSt(best):null; for(const O of SVCAR.dyn){ const d=Math.hypot(O.x-P.pos.x,O.z-P.pos.z); if(d<bd&&!O.burnt){ bd=d; D=O; } }
  if(!D){ cprint('Nenhum carro por perto (ande um pouco).','err'); return; } Object.assign(D,{fuel:1,bat:1,eng:1,oil:1,hot:true}); const A=svCarAlarm(D); if(A&&A.st!=='off') svZAlarmStop(A,'off');
  const c=Math.cos(D.h), s=Math.sin(D.h), lx=D.V.W/2+0.8; P.pos.set(D.x+lx*c,0,D.z-lx*s); P.yaw=Math.atan2(P.pos.x-D.x,P.pos.z-D.z); flowDirty=true;
  if(a[0]==='entrar'){ svCarEnter(D); cprint('dentro do carro: W liga'); } else cprint(D.V.n+' pronto: aperte E na porta'); }};
