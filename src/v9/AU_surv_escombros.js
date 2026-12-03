/* ================= v9 · SOBREVIVÊNCIA: ESCOMBROS COM FÍSICA E DESABAMENTO COMPLETO (AU) =================
   · parede, janela ou cerca que cai se parte em pedaços de verdade (blocos irregulares com a pintura por fora e o miolo de tijolo,
     bloco ou concreto por dentro). Cada pedaço é um corpo rígido: gravidade, quique, atrito, giro, bate nas paredes vizinhas
     e nos outros pedaços. Quando para, congela no lugar e vira parte do cenário (todos os pedaços parados de um trecho do mapa
     viram um desenho só, para não pesar)
   · o MAIOR pedaço de cada parede guarda o que sobrou para pegar (E no pedaço). Ele brilha de leve quando você chega perto
   · as marcas de ferramenta e de bala que estavam na parede somem junto com ela (antes ficavam flutuando no ar)
   · desabamento: quando o telhado cai, a casa inteira vem abaixo: as paredes que sobraram tombam em ondas, a porta voa,
     os móveis se quebram em pedaços e o piso fica arrebentado. O que estava dentro dos móveis vai para os escombros grandes
   · campanha salva guarda onde cada pedaço parou (e qual guarda o loot)
   Console: sv_escombros (derruba a parede da mira), sv_desabar (derruba a casa mais perto) */
const SVDB={live:[],loot:[],bat:new Map(),rec:new Map(),dirty:new Set(),geo:null,mat:null,lmat:null,tex:null,colQ:[],batch:0,rb:new Set(),boomAt:null,colB:null,syncT:0,MAX:240,quiet:0};
const SVDB_CORE={p:0xb4ab9a,b:0x9a5440,c:0x6a6e72,k:0x8c8a84,cerca:0x7a5a3a,alambrado:0x6a6e72};
function svDbKey(x,z){ return svWdCK(Math.floor(x/S)-SV.OX,Math.floor(z/S)); }

/* ---------------- forma: 8 blocos irregulares (cantos puxados), cada um com os 8 cantos para a colisão ---------------- */
function svDbGeos(){ if(SVDB.geo) return SVDB.geo; const out=[];
  for(let n=0;n<8;n++){ const R=svRng(0xDB00+n*7919), g=new THREE.BoxGeometry(1,1,1), P=g.attributes.position, off={};
    for(let i=0;i<P.count;i++){ const sx=Math.sign(P.getX(i)), sy=Math.sign(P.getY(i)), sz=Math.sign(P.getZ(i)), key=sx+','+sy+','+sz;
      if(!off[key]) off[key]=[(R()-0.5)*0.3,(R()-0.5)*(sy>0?0.5:0.12),(R()-0.5)*0.1];
      const o=off[key]; P.setXYZ(i,P.getX(i)+o[0],P.getY(i)+o[1],P.getZ(i)+o[2]); }
    g.computeVertexNormals(); g.computeBoundingSphere();
    const corners=Object.keys(off).map(k=>{ const [a,b,c]=k.split(',').map(Number), o=off[k]; return new THREE.Vector3(a*0.5+o[0],b*0.5+o[1],c*0.5+o[2]); });
    out.push({g,corners}); }
  return SVDB.geo=out; }
/* textura de grão (reboco quebrado, poeira, poros) multiplicada pela cor de cada vértice */
function svDbTex(){ if(SVDB.tex) return SVDB.tex; const W=128, cv=document.createElement('canvas'); cv.width=cv.height=W; const c=cv.getContext('2d'), R=svRng(0xDB77);
  c.fillStyle='#d8d8d8'; c.fillRect(0,0,W,W); const id=c.getImageData(0,0,W,W), d=id.data;
  for(let i=0;i<W*W;i++){ const v=200+Math.floor((R()-0.5)*70); d[i*4]=d[i*4+1]=d[i*4+2]=v; } c.putImageData(id,0,0);
  for(let i=0;i<70;i++){ c.fillStyle=`rgba(40,34,28,${0.15+R()*0.35})`; c.beginPath(); c.arc(R()*W,R()*W,0.6+R()*2.2,0,6.283); c.fill(); }
  c.strokeStyle='rgba(30,26,22,.45)'; c.lineWidth=1; for(let i=0;i<6;i++){ let x=R()*W, y=R()*W; c.beginPath(); c.moveTo(x,y); for(let j=0;j<6;j++){ x+=(R()-0.5)*26; y+=(R()-0.5)*26; c.lineTo(x,y); } c.stroke(); }
  const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; try{ t.anisotropy=Math.min(4,maxAniso); }catch(e){} return SVDB.tex=t; }
function svDbMat(){ return SVDB.mat||(SVDB.mat=svLam({vertexColors:true,map:svDbTex()})); }
function svDbLootMat(){ if(SVDB.lmat) return SVDB.lmat; const m=svLam({vertexColors:true,map:svDbTex()}); if(m.emissive) m.emissive.setHex(0); return SVDB.lmat=m; }
/* faces 4 e 5 (±z local = espessura da parede) levam a pintura; o resto é o miolo quebrado */
function svDbPaint(arr,off,n,cp,cc){ const A=svDbPaint.A||(svDbPaint.A=new THREE.Color()), C=svDbPaint.C||(svDbPaint.C=new THREE.Color()); A.set(cp); C.set(cc);
  for(let i=0;i<n;i++){ const f=Math.floor(i/4), c=(f===4||f===5)?A:C, k=0.88+((i*37)%7)/50; arr[(off+i)*3]=c.r*k; arr[(off+i)*3+1]=c.g*k; arr[(off+i)*3+2]=c.b*k; } }
function svDbColGeo(v,cp,cc){ const g=svDbGeos()[v].g.clone(), n=g.attributes.position.count, a=new Float32Array(n*3); svDbPaint(a,0,n,cp,cc); g.setAttribute('color',new THREE.BufferAttribute(a,3)); return g; }

/* ---------------- corpo rígido ---------------- */
function svDbSpawn(o){ if(SVDB.live.length>=SVDB.MAX){ const c=SVDB.live.find(q=>q.touch)||(SVDB.live.length>=SVDB.MAX*1.4?SVDB.live[0]:null); if(c) svDbFreeze(c); }
  const v=o.v!=null?o.v:Math.floor(Math.random()*8), m=new THREE.Mesh(svDbColGeo(v,o.cp,o.cc),o.loot?svDbLootMat():svDbMat());
  m.castShadow=true; m.receiveShadow=true; m.scale.set(o.sx,o.sy,o.sz); m.position.set(o.x,o.y,o.z);
  m.quaternion.setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0,'YXZ')); MAPG.surv.add(m);
  const mass=Math.max(2,o.sx*o.sy*o.sz*(o.den||1800)), I=(a,b)=>1/(mass/12*(a*a+b*b));
  const c={m,v,p:m.position,q:m.quaternion,lv:new THREE.Vector3(o.vx||0,o.vy||0,o.vz||0),w:new THREE.Vector3(o.wx||0,o.wy||0,o.wz||0),im:1/mass,
    ib:new THREE.Vector3(I(o.sy,o.sz),I(o.sx,o.sz),I(o.sx,o.sy)),s:[o.sx,o.sy,o.sz],cp:o.cp,cc:o.cc,t:0,sl:0,touch:false,
    r:Math.min(o.sx,o.sy,o.sz)*0.5,R:Math.hypot(o.sx,o.sy,o.sz)*0.5,bump:0,mat:o.sf||'chip',loot:!!o.loot};
  SVDB.live.push(c); return c; }
const _dbT=new THREE.Vector3(), _dbU=new THREE.Vector3(), _dbA=new THREE.Vector3(), _dbQ=new THREE.Quaternion(), _dbW=new THREE.Quaternion();
const _cR=new THREE.Vector3(), _cV=new THREE.Vector3(), _cTg=new THREE.Vector3(), _dbUP=new THREE.Vector3(0,1,0);
function svDbInvI(c,x,out){ _dbQ.copy(c.q).conjugate(); out.copy(x).applyQuaternion(_dbQ); out.x*=c.ib.x; out.y*=c.ib.y; out.z*=c.ib.z; return out.applyQuaternion(c.q); }
function svDbDen(c,r,n){ _dbT.crossVectors(r,n); svDbInvI(c,_dbT,_dbU); _dbA.crossVectors(_dbU,r); return c.im+_dbA.dot(n); }
function svDbImp(c,r,n,j){ c.lv.addScaledVector(n,j*c.im); _dbT.crossVectors(r,n).multiplyScalar(j); svDbInvI(c,_dbT,_dbU); c.w.add(_dbU); }
function svDbVel(c,r,out){ return out.crossVectors(c.w,r).add(c.lv); }
function svDbGround(x,z){ const u=Math.floor(x/S)-SV.OX, v=Math.floor(z/S); if(u>=0&&v>=0&&u<SV.CW&&v<SV.CH&&SV.GK[v*SV.CW+u]===SVG.water) return SVRV.BED+0.05; return 0; }
function svDbStep(c,h){ c.lv.y-=9.8*h; c.p.addScaledVector(c.lv,h);
  const w=c.w; _dbW.set(w.x*h*0.5,w.y*h*0.5,w.z*h*0.5,0).multiply(c.q); c.q.set(c.q.x+_dbW.x,c.q.y+_dbW.y,c.q.z+_dbW.z,c.q.w+_dbW.w).normalize();
  const G=svDbGround(c.p.x,c.p.z), cs=svDbGeos()[c.v].corners, ct=[]; c.touch=false;
  if(c.p.y-c.R<G) for(const k of cs){ _cR.set(k.x*c.s[0],k.y*c.s[1],k.z*c.s[2]).applyQuaternion(c.q); const y=c.p.y+_cR.y; if(y<G) ct.push([_cR.x,_cR.y,_cR.z,G-y]); }
  if(ct.length){ c.touch=true; ct.sort((a,b)=>b[3]-a[3]); if(ct.length>4) ct.length=4; let hit=0;
    for(let it=0;it<3;it++) for(const a of ct){ _cR.set(a[0],a[1],a[2]); svDbVel(c,_cR,_cV); const vn=_cV.y; if(vn>=0) continue; if(it===0) hit=Math.min(hit,vn);
      const e=vn<-2.4?0.22:0, jn=-(1+e)*vn/svDbDen(c,_cR,_dbUP); svDbImp(c,_cR,_dbUP,jn);
      svDbVel(c,_cR,_cV); _cTg.set(_cV.x,0,_cV.z); const vt=_cTg.length(); if(vt<1e-4) continue; _cTg.multiplyScalar(-1/vt);
      const jt=Math.min(vt/svDbDen(c,_cR,_cTg),0.75*jn); svDbImp(c,_cR,_cTg,jt); }
    c.p.y+=ct[0][3]*0.9; c.w.multiplyScalar(Math.max(0,1-2.2*h)); c.lv.x*=Math.max(0,1-1.2*h); c.lv.z*=Math.max(0,1-1.2*h);
    if(hit<-2.2) c.bump=Math.max(c.bump,-hit); }
  svDbWalls(c); }
/* paredes da grade: empurra o pedaço para fora das caixas (só na horizontal) */
function svDbWalls(c){ if(c.p.y>WH+0.4) return; const gx=Math.floor(c.p.x/S), gz=Math.floor(c.p.z/S), rr=c.r*0.9+0.04;
  for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const x=gx+a, z=gz+b; if(!inB(x,z)) continue; const ch=grid[z][x]; if(ch==='.'||ch==='o') continue;
    const B=CELLBOX.get(z*MW+x); let L; if(B===undefined) L=[[x*S,z*S,x*S+S,z*S+S]]; else if(B===null) continue; else L=Array.isArray(B[0])?B:[B];
    for(const q of L){ const px=clamp(c.p.x,q[0],q[2]), pz=clamp(c.p.z,q[1],q[3]), dx=c.p.x-px, dz=c.p.z-pz, d=Math.hypot(dx,dz); if(d>=rr) continue;
      let nx, nz; if(d>1e-4){ nx=dx/d; nz=dz/d; } else { const l=c.p.x-q[0], r=q[2]-c.p.x, t=c.p.z-q[1], bo=q[3]-c.p.z, m=Math.min(l,r,t,bo); nx=m===l?-1:m===r?1:0; nz=nx?0:(m===t?-1:1); }
      c.p.x+=nx*(rr-d); c.p.z+=nz*(rr-d); const vn=c.lv.x*nx+c.lv.z*nz; if(vn<0){ c.lv.x-=1.35*vn*nx; c.lv.z-=1.35*vn*nz; c.w.multiplyScalar(0.8); } } } }
/* pedaços uns nos outros: esferas pequenas (o suficiente para empilhar sem atravessar) */
function svDbPairs(){ const L=SVDB.live, n=L.length;
  for(let i=0;i<n;i++){ const a=L[i]; for(let j=i+1;j<n;j++){ const b=L[j], dx=b.p.x-a.p.x, dy=b.p.y-a.p.y, dz=b.p.z-a.p.z, rr=(a.r+b.r)*1.15; if(Math.abs(dx)>rr||Math.abs(dz)>rr||Math.abs(dy)>rr) continue;
      const d=Math.hypot(dx,dy,dz); if(d>=rr||d<1e-4) continue; const nx=dx/d, ny=dy/d, nz=dz/d, pen=rr-d, ka=a.im/(a.im+b.im), kb=1-ka;
      a.p.x-=nx*pen*ka; a.p.y-=ny*pen*ka; a.p.z-=nz*pen*ka; b.p.x+=nx*pen*kb; b.p.y+=ny*pen*kb; b.p.z+=nz*pen*kb;
      const rv=(b.lv.x-a.lv.x)*nx+(b.lv.y-a.lv.y)*ny+(b.lv.z-a.lv.z)*nz; if(rv<0){ const j=-1.2*rv/(a.im+b.im); a.lv.x-=nx*j*a.im; a.lv.y-=ny*j*a.im; a.lv.z-=nz*j*a.im; b.lv.x+=nx*j*b.im; b.lv.y+=ny*j*b.im; b.lv.z+=nz*j*b.im; a.sl=b.sl=0; } } } }
function svDbFrame(dt){ const L=SVDB.live; if(!L.length) return; const N=dt>0.025?3:2, h=dt/N;
  for(let s=0;s<N;s++){ for(const c of L) svDbStep(c,h); if(s===N-1) svDbPairs(); }
  let snd=0; for(const c of L.slice()){ c.t+=dt;
    if(c.bump>0){ if(snd<3&&c.t>0.15){ snd++; const vol=clamp(c.bump/7,0.12,0.8)*(c.R>0.5?1:0.6); try{ Snd.sample(c.mat==='wood'?'wood_break':'body_fall',{vol:vol*0.6,rate:(c.mat==='wood'?1.4:0.9)+Math.random()*0.4,x:c.p.x,z:c.p.z,range:30}); Snd.impact(c.mat==='wood'?'wood':'concrete',c.p.x,c.p.z,vol); }catch(e){} if(c.bump>3.5) try{ wPuff(c.p.x,0.2,c.p.z,1,0x8a8478,0.18+c.R*0.3,1.2,0.25,0.4); }catch(e){} } c.bump=0; }
    if(c.loot&&c.pile) svDbPileFollow(c);
    const still=c.touch&&c.lv.lengthSq()<0.02&&c.w.lengthSq()<0.08; c.sl=still?c.sl+dt:0;
    if(c.sl>0.4||c.t>7||c.p.y<-6) svDbFreeze(c); } }

/* ---------------- congelar: vira desenho fixo do trecho do mapa ---------------- */
function svDbRec(c){ return [c.v,+c.p.x.toFixed(2),+c.p.y.toFixed(3),+c.p.z.toFixed(2),+c.q.x.toFixed(4),+c.q.y.toFixed(4),+c.q.z.toFixed(4),+c.q.w.toFixed(4),+c.s[0].toFixed(2),+c.s[1].toFixed(2),+c.s[2].toFixed(2),c.cp,c.cc]; }
function svDbFreeze(c){ const i=SVDB.live.indexOf(c); if(i>=0) SVDB.live.splice(i,1); c.lv.set(0,0,0); c.w.set(0,0,0);
  if(c.loot&&c.pile&&SVC.piles.includes(c.pile)&&c.pile.items.length){ svDbPileFollow(c); if(!SVDB.loot.includes(c)) SVDB.loot.push(c); c.m.matrixAutoUpdate=false; c.m.updateMatrix(); return; }
  svDbBake(c); }
function svDbBake(c){ MAPG.surv.remove(c.m); c.m.geometry.dispose(); const key=svDbKey(c.p.x,c.p.z); let L=SVDB.rec.get(key); if(!L) SVDB.rec.set(key,L=[]); L.push(svDbRec(c)); SVDB.dirty.add(key);
  const j=SVDB.loot.indexOf(c); if(j>=0) SVDB.loot.splice(j,1); }
function svDbBatch(key){ const old=SVDB.bat.get(key); if(old){ MAPG.surv.remove(old); old.geometry.dispose(); SVDB.bat.delete(key); } const L=SVDB.rec.get(key); if(!L||!L.length) return;
  const G=svDbGeos(); let nv=0, ni=0; for(const r of L){ nv+=G[r[0]].g.attributes.position.count; ni+=G[r[0]].g.index.count; }
  const pos=new Float32Array(nv*3), nor=new Float32Array(nv*3), col=new Float32Array(nv*3), uv=new Float32Array(nv*2), idx=new (nv>65535?Uint32Array:Uint16Array)(ni);
  const M=new THREE.Matrix4(), N=new THREE.Matrix3(), q=new THREE.Quaternion(), p=new THREE.Vector3(), s=new THREE.Vector3(), t=new THREE.Vector3(); let ov=0, oi=0;
  for(const r of L){ const g=G[r[0]].g, P=g.attributes.position, Nn=g.attributes.normal, U=g.attributes.uv, I=g.index; q.set(r[4],r[5],r[6],r[7]).normalize(); p.set(r[1],r[2],r[3]); s.set(r[8],r[9],r[10]); M.compose(p,q,s); N.getNormalMatrix(M);
    for(let i=0;i<P.count;i++){ const o=ov+i; t.fromBufferAttribute(P,i).applyMatrix4(M); pos[o*3]=t.x; pos[o*3+1]=t.y; pos[o*3+2]=t.z; t.fromBufferAttribute(Nn,i).applyMatrix3(N).normalize(); nor[o*3]=t.x; nor[o*3+1]=t.y; nor[o*3+2]=t.z; uv[o*2]=U.getX(i); uv[o*2+1]=U.getY(i); }
    svDbPaint(col,ov,P.count,r[11],r[12]); for(let j=0;j<I.count;j++) idx[oi+j]=I.getX(j)+ov; ov+=P.count; oi+=I.count; }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('normal',new THREE.BufferAttribute(nor,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3)); geo.setAttribute('uv',new THREE.BufferAttribute(uv,2)); geo.setIndex(new THREE.BufferAttribute(idx,1)); geo.computeBoundingSphere();
  const m=new THREE.Mesh(geo,svDbMat()); m.castShadow=true; m.receiveShadow=true; m.matrixAutoUpdate=false; m.updateMatrix(); const c=SV.chunks&&SV.chunks.get(key); m.visible=!c||c.g.visible; MAPG.surv.add(m); SVDB.bat.set(key,m); }
/* pedaço com loot: o monte segue o pedaço (a caixinha do monte fica escondida) */
function svDbPileFollow(c){ const p=c.pile; p.x=p.ix=c.p.x; p.z=p.iz=c.p.z; if(p.mesh){ p.mesh.visible=false; p.mesh.position.set(c.p.x,p.mesh.position.y,c.p.z); } }
function svDbLink(c,pile){ if(!c||!pile) return; if(pile.dbc&&pile.dbc!==c) return; c.loot=true; c.pile=pile; pile.dbc=c; c.m.material=svDbLootMat(); svDbPileFollow(c); }

/* ---------------- uma parede vira pedaços ---------------- */
function svDbCols(kd,b){ const cp=kd==='cerca'?0x8a6a48:kd==='alambrado'?0x7a7e80:svWdColW(b); return {cp,cc:SVDB_CORE[kd]||0x9a968e}; }
function svDbWall(k,boxes,o){ const kd=o.kd; if(!kd||kd==='alambrado'||!boxes) return []; const R=Math.random, b=o.b, win=o.s===SVS.win, fence=kd==='cerca', {cp,cc}=svDbCols(kd,b);
  const out=[], col=SVDB.colB, ox=o.ox, oz=o.oz, boom=o.boom;
  for(const q of boxes){ const ax=(q[2]-q[0])>=(q[3]-q[1]), L=ax?q[2]-q[0]:q[3]-q[1], T=Math.max(0.06,ax?q[3]-q[1]:q[2]-q[0]); if(L<0.08) continue;
    const mx=(q[0]+q[2])/2, mz=(q[1]+q[3])/2, nX=ax?0:1, nZ=ax?1:0, aX=ax?1:0, aZ=ax?0:1;
    let sg=((mx-ox)*nX+(mz-oz)*nZ)>=0?1:-1; if(col&&o.sgn) sg=o.sgn*(nX?Math.sign(mx-col.cx)||1:Math.sign(mz-col.cz)||1);
    const rows=fence?[[0.02,1.12]]:win?[[0,0.9],[2.43,WH]]:(()=>{ const r=[], n=col?2+(R()<0.5?1:0):3+(R()<0.4?1:0); let y=0; for(let i=0;i<n;i++){ const y1=i===n-1?WH:y+(WH-y)/(n-i)*(0.75+R()*0.5); r.push([y,y1]); y=y1; } return r; })();
    for(const [y0,y1] of rows){ const hgt=y1-y0; let n=fence?Math.max(2,Math.round(L/0.42)):Math.max(1,Math.round(L/(col?0.85+R()*0.4:0.55+R()*0.35))); if(L<0.45) n=1;
      const cuts=[0]; for(let i=1;i<n;i++) cuts.push(i/n+(R()-0.5)*0.35/n); cuts.push(1);
      for(let i=0;i<n;i++){ const a0=cuts[i]*L, a1=cuts[i+1]*L, len=Math.max(0.08,a1-a0-0.03), mid=-L/2+(a0+a1)/2, yc=(y0+y1)/2;
        const x=mx+aX*mid, z=mz+aZ*mid, hr=yc/WH; let vx, vy, vz;
        if(boom){ let dx=x-boom.x, dz=z-boom.z; const d=Math.hypot(dx,dz)||1, f=clamp(1-d/(boom.r+3),0.2,1)*(3+R()*5); dx/=d; dz/=d; vx=dx*f+(R()-0.5); vz=dz*f+(R()-0.5); vy=1.5+R()*3.5*f/5; }
        else { const out2=col?(0.15+R()*0.5)+hr*(0.6+R()*1.4):(0.2+R()*0.5)+hr*(0.8+R()*2.0); vx=nX*sg*out2+aX*(R()-0.5)*0.8; vz=nZ*sg*out2+aZ*(R()-0.5)*0.8; vy=R()*0.7*hr; }
        const tip=(1+R()*2.4)*(0.3+hr), wx=nZ*sg*tip+(R()-0.5)*1.5, wz=-nX*sg*tip+(R()-0.5)*1.5;   /* gira para o lado que cai (eixo = cima × normal) */
        const sx=fence?Math.min(len,0.14):len, sy=fence?(i%3===0?1.1:0.95):Math.max(0.1,hgt-0.03), sz=fence?0.035:T*(0.82+R()*0.18);
        out.push(svDbSpawn({x,y:y0+sy/2+0.005,z,sx,sy,sz,ry:ax?0:Math.PI/2,cp,cc:fence?cp:cc,vx,vy,vz,wx,wy:(R()-0.5)*1.2,wz,den:fence?600:kd==='c'?900:1800,sf:fence?'wood':'chip'})); } }
    if(fence) for(const y of [0.32,0.82]) out.push(svDbSpawn({x:mx,y,z:mz,sx:L*0.95,sy:0.08,sz:0.05,ry:ax?0:Math.PI/2,cp,cc:cp,vx:nX*sg*(0.5+R()),vy:0.3,vz:nZ*sg*(0.5+R()),wx:(R()-0.5)*3,wy:(R()-0.5)*2,wz:(R()-0.5)*3,den:600,sf:'wood'}));
    if(win){ const tc=0xe8e2d4; for(const e of [-1,1]) out.push(svDbSpawn({x:mx+aX*e*(L/2-0.15),y:1.65,z:mz+aZ*e*(L/2-0.15),sx:0.07,sy:1.5,sz:0.07,cp:tc,cc:0xb8a888,vx:nX*sg*(1+R()),vy:0.5,vz:nZ*sg*(1+R()),wx:(R()-0.5)*4,wy:0,wz:(R()-0.5)*4,den:600,sf:'wood'}));
      out.push(svDbSpawn({x:mx,y:2.42,z:mz,sx:ax?L*0.9:0.1,sy:0.1,sz:ax?0.1:L*0.9,cp:tc,cc:0xb8a888,vx:nX*sg,vy:0.2,vz:nZ*sg,wx:(R()-0.5)*3,wy:0,wz:(R()-0.5)*3,den:600,sf:'wood'})); } }
  return out; }
function svDbBiggest(L){ let best=null, bv=0; for(const c of L){ const v=c.s[0]*c.s[1]*c.s[2]; if(v>bv){ bv=v; best=c; } } return best; }

/* embrulha a destruição: guarda as caixas da parede antes de sumir, solta os pedaços, liga o loot ao maior, limpa as marcas */
{ const d0=svWdDestroy; svWdDestroy=function(k,src){ if(CUR!=='surv'||SVWD.quiet||SVWD.gone.has(k)) return d0.apply(this,arguments);
    const kd=svWdKind(k); if(!kd) return d0.apply(this,arguments);
    const u=k%SV.CW, v=(k/SV.CW)|0, x=u+SV.OX, s=SV.SK[k], bi=SV.BI[k], b=bi>=0?SV.bld[bi]:null; let boxes=null;
    try{ boxes=svCellBoxOne(u,v); if(boxes===undefined) boxes=[[x*S,v*S,x*S+S,v*S+S]]; else if(!Array.isArray(boxes[0])) boxes=[boxes];
      if(s===SVS.fence){ const ax=SV.WD[k]!==2, cx=(x+0.5)*S, cz=(v+0.5)*S; boxes=[ax?[x*S,cz-0.06,x*S+S,cz+0.06]:[cx-0.06,v*S,cx+0.06,v*S+S]]; } }catch(e){ boxes=null; }
    const pl0=new Map(SVC.piles.map(p=>[p,p.items.length]));
    const r=d0.apply(this,arguments); if(!r) return r;
    try{ svDbHoles(x,v); }catch(e){}
    try{ const q=SVWD.gone.get(k); if(q) q.deb=true; const B=SVDB.boomAt&&G.t-SVDB.boomAt.t<0.2?SVDB.boomAt:null, col=SVDB.colB;
      const L=svDbWall(k,boxes,{kd,s,b,ox:col?col.cx:P.pos.x,oz:col?col.cz:P.pos.z,boom:B,sgn:col?(SV.BI[k]===col.bi&&svWdPer(k)?(Math.random()<0.4?1:-1):(Math.random()<0.5?1:-1)):0});
      if(!col){ const big=svDbBiggest(L); let pile=null; for(const p of SVC.piles) if(p.type==='escombros'&&(!pl0.has(p)||pl0.get(p)<p.items.length)){ pile=p; break; } if(big){ big.m.scale.multiplyScalar(1.12); big.s=big.s.map(a=>a*1.12); big.R*=1.12; big.r*=1.12; if(pile) svDbLink(big,pile); } }
      else col.big.push(...L.filter(c=>c.s[0]*c.s[1]>0.25)); }catch(e){ console.warn('[Bunker] escombros: pedaços',e); }
    return r; }; }
/* marcas de bala e de ferramenta dentro da célula que caiu */
function svDbHoles(gx,gz){ const X0=gx*S-0.06, X1=gx*S+S+0.06, Z0=gz*S-0.06, Z1=gz*S+S+0.06; for(const m of holes){ if(!m.visible) continue; const p=m.position; if(p.x>X0&&p.x<X1&&p.z>Z0&&p.z<Z1&&p.y<WH+0.1) m.visible=false; } }
/* a explosão diz de onde veio o empurrão */
{ const ex=explode; explode=function(p,radius){ if(CUR==='surv'&&p) SVDB.boomAt={x:p.x,z:p.z,r:radius||3,t:G.t}; return ex.apply(this,arguments); }; }
/* os escombros antigos (desenho fixo por sorteio) não aparecem onde já tem pedaço de verdade */
{ const r0=svWdRubble; svWdRubble=function(g,ci,cj){ const tmp=[]; for(const q of SVWD.gone.values()) if(q.deb&&!q.re){ q.re=true; tmp.push(q); } try{ return r0.apply(this,arguments); } finally{ for(const q of tmp) q.re=false; } }; }
/* refazer pedaços do mapa em lote (o desabamento derruba dezenas de paredes) */
{ const rb=svWdRebuild; svWdRebuild=function(keys){ if(SVDB.batch){ for(const k of keys) SVDB.rb.add(k); return; } return rb.apply(this,arguments); }; }
function svDbFlush(){ if(!SVDB.rb.size) return; const keys=[...SVDB.rb]; SVDB.rb.clear(); svWdRebuild(keys); }

/* ---------------- desabamento: a casa inteira vem abaixo ---------------- */
function svDbInB(b,x,z,m){ const R=svRoofBox(b); m=m==null?0.35:m; return x>R.X0-m&&x<R.X1+m&&z>R.Z0-m&&z<R.Z1+m; }
/* tira móveis, decoração e recipientes do prédio; spawn = solta pedaços e junta o que havia dentro */
function svDbPurge(b,spawn){ const bi=b.n, keys=new Set(), pool=[], R=Math.random; let n=0;
  const piece=(x,y,z,w,h,d,col,wood)=>{ if(!spawn||n>=34) return; n++; const sp=svDbSpawn({x:x+(R()-0.5)*0.3,y:y+0.3,z:z+(R()-0.5)*0.3,sx:w,sy:h,sz:d,ry:R()*6.28,rx:(R()-0.5)*0.6,cp:col,cc:new THREE.Color(col).multiplyScalar(0.7).getHex(),
    vx:(R()-0.5)*2.4,vy:1+R()*2.2,vz:(R()-0.5)*2.4,wx:(R()-0.5)*5,wy:(R()-0.5)*4,wz:(R()-0.5)*5,den:wood?650:1200,sf:wood?'wood':'chip'}); return sp; };
  const breakUp=(x,z,w,h,d,col,wood)=>{ const parts=1+Math.floor(R()*2)+(w*h*d>0.5?1:0); for(let i=0;i<parts;i++){ const f=1/parts; piece(x,h*(i+0.5)*f,z,Math.max(0.12,w*(0.5+R()*0.5)),Math.max(0.08,h*f*(0.8+R()*0.3)),Math.max(0.1,d*(0.6+R()*0.4)),col,wood); } };
  for(const c of SVC.list.slice()){ if(c.b!==bi) continue; const T=SVLT[c.type];
    if(spawn){ if(!c.items) c.items=svRoll(c.type); for(const it of c.items){ it.rv=0; pool.push(it); } if(T&&T.m&&!c.nd) breakUp(c.x,c.z,T.m[0],T.m[1],T.m[2],T.m[3],!/metal|prateleira|armario_pol|arsenal|geladeira/.test(c.type)); }
    try{ if(typeof SVI!=='undefined'&&SVI.open&&SVI.cont===c) svInvClose(); }catch(e){}
    SVC.list.splice(SVC.list.indexOf(c),1); const ck=svCK(c.u,c.v), L=SVC.byChunk.get(ck); if(L){ const i=L.indexOf(c); if(i>=0) L.splice(i,1); } keys.add(ck); if(SVC.near===c) SVC.near=null; }
  const maps=[SVDC.byChunk]; if(typeof SVLC!=='undefined') maps.push(SVLC.byChunk);
  for(const M of maps) for(const [k,L] of M){ let ch=false; const keep=[]; for(const it of L){ if(it.x!=null&&svDbInB(b,it.x,it.z,0.1)){ ch=true; if(spawn&&(it.box||it.cb)&&!it.fx&&!it.nd) breakUp(it.x,it.z,0.5+R()*0.6,0.4+R()*0.5,0.4+R()*0.4,[0x6a4a30,0x7a5a3a,0x5a4a3a,0x8a7a62][n%4],true); } else keep.push(it); } if(ch){ M.set(k,keep); keys.add(k); } }
  if(typeof SVLC!=='undefined') for(const [k,L] of SVLC.boxes){ const keep=L.filter(f=>!svDbInB(b,(f[0]+f[1])/2,(f[2]+f[3])/2,0.1)); if(keep.length!==L.length) SVLC.boxes.set(k,keep); }
  return {keys,pool}; }
function svDbCollapse(bi){ const b=SV.bld[bi]; if(!b||b.svCol) return; b.svCol=true; const RB=svRoofBox(b), cells=[], R=Math.random;
  for(let v=b.z0;v<=b.z1;v++) for(let u=b.x0;u<=b.x1;u++){ const k=v*SV.CW+u; if(SV.BI[k]!==bi) continue; const s=SV.SK[k]; if((s===SVS.wall||s===SVS.win)&&svWdKind(k)) cells.push(k); }
  /* ondas a partir de um canto: as paredes tombam em sequência */
  const ex=RB.X0+R()*(RB.X1-RB.X0), ez=RB.Z0+R()*(RB.Z1-RB.Z0), dk=k=>Math.hypot(((k%SV.CW)+SV.OX+0.5)*S-ex,(((k/SV.CW)|0)+0.5)*S-ez); cells.sort((a,c)=>dk(a)-dk(c));
  const W=4, waves=[]; for(let i=0;i<W;i++) waves.push(cells.slice(Math.floor(i*cells.length/W),Math.floor((i+1)*cells.length/W)));
  const col={bi,b,cx:RB.CX,cz:RB.CZ,big:[],pool:[],waves,wi:0,t:0}; SVDB.colQ.push(col);
  /* porta da casa voa */
  try{ for(const p of SVBM.pieces.slice()){ if(!(p.city&&p.b===bi)&&!svDbInB(b,(p.gx+0.5)*S,(p.gz+0.5)*S,0.4)) continue; if(p.t!=='door'&&p.t!=='win') continue; const ax=p.ax===1, x=(p.gx+0.5)*S, z=(p.gz+0.5)*S;
      SVBM.silent=true; try{ svRemovePiece(p,false); } finally{ SVBM.silent=false; }
      svDbSpawn({x,y:1.15,z,sx:ax?1.1:0.06,sy:2.2,sz:ax?0.06:1.1,cp:0x8a6a48,cc:0x6a4a2a,vx:(x-RB.CX)*0.4,vy:1.5,vz:(z-RB.CZ)*0.4,wx:(R()-0.5)*4,wy:(R()-0.5)*3,wz:(R()-0.5)*4,den:500,sf:'wood'}); } }catch(e){ console.warn('[Bunker] desabar: porta',e); }
  /* móveis e o que tinha dentro */
  try{ const {keys,pool}=svDbPurge(b,true); col.pool.push(...pool); for(const k of keys) SVDB.rb.add(k); }catch(e){ console.warn('[Bunker] desabar: móveis',e); }
  /* o piso arrebenta: tábuas e lajotas pulam */
  try{ const wood=b.type==='casa'; for(let i=0;i<10;i++){ const x=RB.X0+0.5+R()*(RB.X1-RB.X0-1), z=RB.Z0+0.5+R()*(RB.Z1-RB.Z0-1);
      svDbSpawn({x,y:0.12,z,sx:wood?0.16:0.5+R()*0.3,sy:0.05,sz:wood?0.9+R()*0.7:0.4+R()*0.3,ry:R()*6.28,cp:wood?0x7a5634:0x9a958c,cc:wood?0x5a3e26:0x6a665e,vx:(R()-0.5)*1.5,vy:1.5+R()*2.5,vz:(R()-0.5)*1.5,wx:(R()-0.5)*8,wy:(R()-0.5)*4,wz:(R()-0.5)*8,den:wood?650:1600,sf:wood?'wood':'chip'}); } }catch(e){}
  return col; }
function svDbColFrame(dt){ for(const col of SVDB.colQ.slice()){ col.t+=dt;
    while(col.wi<col.waves.length&&col.t>=col.wi*0.34){ const wave=col.waves[col.wi++]; SVDB.batch=1; SVDB.colB=col; const sm=Snd.sample, rm=svWdRumble, sh=shake;
      Snd.sample=()=>null; svWdRumble=()=>{}; shake=()=>{};
      try{ for(const k of wave) if(!SVWD.gone.has(k)) svWdDestroy(k,'demo'); }catch(e){ console.warn('[Bunker] desabar: paredes',e); }
      finally{ Snd.sample=sm; svWdRumble=rm; shake=sh; SVDB.batch=0; SVDB.colB=null; }
      svDbFlush(); try{ svWdRumble(col.cx,col.cz,col.wi===1); Snd.sample(col.wi%2?'wood_break':'body_fall',{vol:1,rate:0.5+Math.random()*0.2,x:col.cx,z:col.cz,range:90}); const d=Math.hypot(col.cx-P.pos.x,col.cz-P.pos.z); shake(clamp(0.6*(1-d/50),0,0.6)); }catch(e){} }
    if(col.wi>=col.waves.length&&col.t>col.waves.length*0.34+0.9&&!col.done){ col.done=true; svDbColLoot(col); SVDB.colQ.splice(SVDB.colQ.indexOf(col),1); } } }
/* o que estava dentro vai para 1 a 3 escombros grandes (laje que cai por cima) */
function svDbColLoot(col){ const b=col.b, RB=svRoofBox(b), R=Math.random, pool=col.pool.filter(it=>it&&it.id);
  const add=(id,q)=>{ if(q>0&&SVIT[id]) pool.push({id,q,rv:0}); }; add('tijolo',2+Math.floor(R()*4)); add('madeira',b.type==='casa'?2+Math.floor(R()*3):1); add('pregos',2+Math.floor(R()*5)); if(R()<0.5) add('sucata',1+Math.floor(R()*2));
  const n=clamp(Math.ceil(pool.length/9),1,3), tk=SVTX[b.type]||'p', {cp,cc}=svDbCols(tk,b);
  for(let i=0;i<n;i++){ const x=RB.X0+0.9+R()*Math.max(0.1,RB.X1-RB.X0-1.8), z=RB.Z0+0.9+R()*Math.max(0.1,RB.Z1-RB.Z0-1.8);
    const c=svDbSpawn({x,y:WH+0.6+i*0.8,z,sx:1.3+R()*0.4,sy:0.3,sz:1.0+R()*0.3,ry:R()*6.28,rx:(R()-0.5)*0.5,rz:(R()-0.5)*0.5,cp:(SVT[b.type]||{}).r||cp,cc,vx:(R()-0.5),vy:0,vz:(R()-0.5),wx:(R()-0.5)*2,wy:(R()-0.5)*2,wz:(R()-0.5)*2,den:1600});
    let pile=null; try{ pile=svPileAt(x+(i?0.01*i:0),z,'escombros'); }catch(e){} if(!pile) continue; if(pile.dbc&&pile.dbc!==c){ pile=null; continue; }
    const share=pool.slice(Math.floor(i*pool.length/n),Math.floor((i+1)*pool.length/n)); for(const it of share) svStackIn(pile.items,it); svDbLink(c,pile); } }
/* o telhado chega no chão → começa o desabamento; o monte do meio vai para os escombros grandes */
{ const l0=svRoofLand; svRoofLand=function(F){ const r=l0.apply(this,arguments); if(CUR!=='surv'||!F||!F.b) return r;
    try{ const R=F.RB, mid=SVC.piles.find(p=>p.type==='escombros'&&!p.dbc&&Math.hypot(p.x-R.CX,p.z-R.CZ)<0.3); const col=svDbCollapse(F.bi);
      if(col&&mid){ col.pool.push(...mid.items); mid.items=[]; try{ svPileClean(); }catch(e){} } }catch(e){ console.warn('[Bunker] desabar',e); } return r; }; }
{ const f0=svRoofFall; svRoofFall=function(bi,quick){ const r=f0.apply(this,arguments); try{ const b=SV.bld[bi]; if(r&&b&&b.svRub&&!SVWD.fall.some(F=>F.b===b)) svDbCollapse(bi); }catch(e){} return r; }; }

/* ---------------- piso arrebentado (desenho fixo do pedaço do mapa) ---------------- */
function svDbFloor(g,ci,cj){ const n=SV.CK, u0=ci*n, v0=cj*n, M=svMats(), dirt=[], wood=[], flat=[];
  for(const b of SV.bld){ if(!b.svCol) continue; const cu=(b.x0+b.x1)/2, cv=(b.z0+b.z1)/2; if(cu<u0||cu>=u0+n||cv<v0||cv>=v0+n) continue;
    const R=svRng(svWdHash(b.n*104729+5)), RB=svRoofBox(b), W=RB.X1-RB.X0, D=RB.Z1-RB.Z0, casa=b.type==='casa';
    dirt.push([RB.CX,0.012,RB.CZ,W,0.02,D,0,0x3e352c]);
    const st=0.85; for(let x=RB.X0+st/2;x<RB.X1;x+=st) for(let z=RB.Z0+st/2;z<RB.Z1;z+=st){ if(R()<0.38) continue; const rx=(R()-0.5)*0.5, rz=(R()-0.5)*0.5, sx=st*(0.7+R()*0.35), sz=st*(0.6+R()*0.35);
      (casa?wood:flat).push([x+(R()-0.5)*0.2,0.04+Math.abs(rx+rz)*0.18,z+(R()-0.5)*0.2,sx,0.05,sz,R()*0.6-0.3,casa?[0x7a5634,0x6a4a2c,0x8a6640][Math.floor(R()*3)]:[0x9a958c,0x8a857c,0xa8a296][Math.floor(R()*3)],rx,rz]); } }
  const add=(geo,mat,L)=>{ if(!L.length) return; const m=svInst(geo,mat,L,g); if(m){ m.frustumCulled=false; m.receiveShadow=true; } };
  add(M.box,M.flat,dirt); add(M.box,M.woodT,wood); add(M.box,M.flat,flat); }
{ const bc=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc.apply(this,arguments); try{ if(SV.bld&&SV.bld.some(b=>b.svCol)) svDbFloor(g,ci,cj); }catch(e){ console.warn('[Bunker] piso arrebentado',e); } return g; }; }

/* ---------------- limpar tudo (campanha nova / cidade nova) ---------------- */
function svDbClear(){ for(const c of SVDB.live.concat(SVDB.loot)){ MAPG.surv.remove(c.m); c.m.geometry.dispose(); } SVDB.live=[]; SVDB.loot=[];
  for(const m of SVDB.bat.values()){ MAPG.surv.remove(m); m.geometry.dispose(); } SVDB.bat.clear(); SVDB.rec.clear(); SVDB.dirty.clear(); SVDB.colQ=[]; SVDB.rb.clear(); SVDB.batch=0; SVDB.colB=null;
  if(SV.bld) for(const b of SV.bld) b.svCol=false; }
{ const r0=svWdRestore; svWdRestore=function(){ try{ svDbClear(); }catch(e){} return r0.apply(this,arguments); }; }
{ const g0=svGen; svGen=function(){ try{ svDbClear(); }catch(e){} return g0.apply(this,arguments); }; }

/* ---------------- salvar e continuar ---------------- */
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments);
    try{ for(const c of SVDB.live.slice()) svDbFreeze(c); d.deb=[...SVDB.rec].map(([k,L])=>[k,L]); d.debL=SVDB.loot.map(c=>svDbRec(c)); d.debK=[...SVWD.gone.values()].filter(q=>q.deb).map(q=>q.k); d.debC=SV.bld.filter(b=>b.svCol).map(b=>b.n); }catch(e){ console.warn('[Bunker] salvar escombros',e); }
    return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments);
    try{ const keys=new Set(); for(const k of (d&&d.debK)||[]){ const q=SVWD.gone.get(k); if(q){ q.deb=true; keys.add(svWdCK(k%SV.CW,(k/SV.CW)|0)); } }
      const cb=new Set((d&&d.debC)||SV.bld.filter(b=>b.noRoof).map(b=>b.n)); for(const b of SV.bld){ if(!b.noRoof||!cb.has(b.n)) continue; b.svCol=true; const P2=svDbPurge(b,false); for(const k of P2.keys) keys.add(k); keys.add(svRoofKey(b)); }
      for(const [k,L] of (d&&d.deb)||[]){ SVDB.rec.set(k,L); SVDB.dirty.add(k); }
      for(const r2 of (d&&d.debL)||[]){ const c=svDbSpawn({v:r2[0],x:r2[1],y:r2[2],z:r2[3],sx:r2[8],sy:r2[9],sz:r2[10],cp:r2[11],cc:r2[12]}); c.q.set(r2[4],r2[5],r2[6],r2[7]).normalize(); SVDB.live.splice(SVDB.live.indexOf(c),1);
        const pile=SVC.piles.find(p=>p.type==='escombros'&&!p.dbc&&Math.hypot(p.x-r2[1],p.z-r2[3])<0.6); if(pile){ svDbLink(c,pile); c.m.matrixAutoUpdate=false; c.m.updateMatrix(); SVDB.loot.push(c); } else svDbBake(c); }
      if(keys.size) svWdRebuild([...keys]); }catch(e){ console.warn('[Bunker] continuar: escombros',e); }
    return r; }; }

/* ---------------- quadro ---------------- */
v9On('frame',dt=>{ if(CUR!=='surv'||!SV.gen) return; dt=Math.min(dt||0.016,0.05);
  try{ if(SVDB.colQ.length) svDbColFrame(dt); }catch(e){ console.warn('[Bunker] desabar: quadro',e); }
  try{ svDbFrame(dt); }catch(e){ console.warn('[Bunker] escombros: física',e); SVDB.live.slice().forEach(svDbFreeze); }
  if(SVDB.dirty.size){ const k=SVDB.dirty.values().next().value; SVDB.dirty.delete(k); try{ svDbBatch(k); }catch(e){ console.warn('[Bunker] escombros: lote',e); } }
  /* loot: pedaço brilha de leve quando você está perto; vazio = vira cenário */
  let near=false; for(const c of SVDB.loot.slice()){ if(!c.pile||!SVC.piles.includes(c.pile)||!c.pile.items.length){ c.loot=false; if(c.pile) c.pile.dbc=null; c.pile=null; svDbBake(c); continue; }
    if(Math.hypot(c.p.x-P.pos.x,c.p.z-P.pos.z)<7) near=true; }
  for(const c of SVDB.live) if(c.loot&&c.pile&&Math.hypot(c.p.x-P.pos.x,c.p.z-P.pos.z)<7) near=true;
  const lm=SVDB.lmat; if(lm&&lm.emissive){ const k=near?0.5+0.5*Math.sin(G.t*3.2):0; lm.emissive.setRGB(0.16*k,0.11*k,0.03*k); }
  SVDB.syncT-=dt; if(SVDB.syncT<=0){ SVDB.syncT=0.5; for(const [k,m] of SVDB.bat){ const c=SV.chunks.get(k); m.visible=!!c&&c.g.visible; } for(const c of SVDB.loot){ const ch=SV.chunks.get(svDbKey(c.p.x,c.p.z)); c.m.visible=!!ch&&ch.g.visible; } } });
v9On('always',()=>{ if(CUR!=='surv'&&(SVDB.live.length||SVDB.bat.size||SVDB.loot.length)&&!SV.in) try{ svDbClear(); }catch(e){} });

/* ---------------- console ---------------- */
CMDS.sv_escombros={cheat:1,d:'sv_escombros · derruba a parede, janela ou cerca da mira (teste da física dos pedaços)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  const A=svWdAim(6); if(!A){ cprint('mire numa parede, janela ou cerca a até 6 m','err'); return; } svWdDestroy(A.k,'melee'); cprint(`caiu: ${SVDB.live.length} pedaços soltos`); }};
CMDS.sv_desabar={cheat:1,d:'sv_desabar · derruba a casa mais perto inteira (telhado, paredes, móveis e piso)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  let best=null, bd=1e9; for(const b of SV.bld){ if(b.noRoof) continue; const R=svRoofBox(b), d=Math.hypot(R.CX-P.pos.x,R.CZ-P.pos.z); if(d<bd){ bd=d; best=b; } }
  if(!best){ cprint('nenhum prédio de pé por perto','err'); return; } svRoofFall(best.n); cprint(`desabando: ${best.type} a ${Math.round(bd)} m`); }};
