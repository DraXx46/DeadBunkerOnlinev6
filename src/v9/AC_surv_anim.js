/* ================= v9 · SOBREVIVÊNCIA · ANIMAÇÕES DE USAR ITEM (comer, beber, remédio, curativo e afins) =================
   · cada uso de item tem coreografia de mãos em primeira pessoa com o objeto na mão: maçã que vai sendo mordida (as mordidas
     aparecem onde a boca encostou), barra de chocolate que rasga a embalagem e diminui, biscoito tirado do pacote, lata (feijão,
     sardinha, comida estragada, ração) com colher, garrafa que destampa e esvazia, latinha que abre o lacre, caixinha com canudo,
     frasco de comprimidos, bandagem enrolando o pulso (a faixa vai cobrindo), kit de primeiros socorros que abre, lanterna trocando
     as pilhas, encher a garrafa no rio e as mãos trabalhando ao fabricar ou desmontar
   · o tempo da coreografia acompanha o tempo do uso (SVU.dur): as mordidas, colheradas e goles se repetem conforme a duração;
     a câmera acompanha (inclina para trás ao beber, olha para baixo ao enfaixar e encher, balança na mordida). Sons sintetizados
   · no inventário (89) o Sargento 3D faz o mesmo gesto: braços por IK de 2 ossos no esqueleto do GLB, cabeça inclina, objeto na mão
   · fechou o inventário (Tab) no meio do uso: a animação continua na primeira pessoa e a barra do ato aparece na tela (#svuse)
   · terceira pessoa (90) e parceiros do cooperativo: o boneco leva a mão à boca, bebe, enfaixa (bits 2–5 do V9NX = tipo da animação)
   · console: sv_anim <item> [segundos] mostra a animação sem gastar o item */
const SVAN={A:null,seq:0,camP:0,mute:0,code:0,last:0};
const SVAK={maca:'fruta',chocolate:'barra',biscoito:'pacote',feijao:'lata',sardinha:'lata',comida_estragada:'lata',racao:'lata',
  agua:'garrafa',agua_suja:'garrafa',refri:'latinha',cerveja:'latinha',suco:'caixinha',analgesico:'remedio',antibiotico:'remedio',
  bandagem:'enfaixar',bandagem_s:'enfaixar',kit:'kit',pilhas:'pilhas',garrafa_vazia:'encher',_craft:'mexer',_des:'quebrar',_desm:'quebrar'};
const SVAKC=['','fruta','barra','pacote','lata','garrafa','latinha','caixinha','remedio','enfaixar','kit','pilhas','encher','mexer'];
const SVAN_GRIP=[1.25,1.3,1.36,1.42], SVAN_APL=[1.0,1.08,1.15,1.22], SVAN_PINCH=[0.85,1.25,1.45,1.5], SVAN_POINT=[0.06,1.45,1.5,1.5],
  SVAN_OPEN=[0.25,0.22,0.2,0.2], SVAN_CUP=[0.5,0.45,0.42,0.4], SVAN_LOOSE=[0.62,0.68,0.74,0.8], SVAN_FIST=[1.45,1.5,1.52,1.52];

/* ---------------- matemática das poses ---------------- */
const svV=(x,y,z)=>new THREE.Vector3(x,y,z), svVA=a=>a.isVector3?a.clone():new THREE.Vector3(a[0],a[1],a[2]);
function svAnBasis(X,Y,Z){ return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z)); }
function svAnPose(p,q,c,th,sp){ return {p,q,c:Array.isArray(c)?c:[c,c,c,c],th:th==null?0.9:th,sp:sp||0}; }
/* mão livre: F = para onde os dedos apontam, B = para onde as costas da mão olham */
function svkF(p,F,B,c,th,sp){ const Y=svVA(F).normalize(), Z=svVA(B); Z.addScaledVector(Y,-Z.dot(Y)).normalize(); const X=new THREE.Vector3().crossVectors(Y,Z); return svAnPose(svVA(p),svAnBasis(X,Y,Z),c,th,sp); }
/* pegada de força (garrafa, lata, lanterna): o eixo do objeto (U) sai do lado do indicador; center = centro do objeto na pegada */
function svkG(side,center,U,B,r,c,th){ const X=svVA(U).normalize().multiplyScalar(side==='R'?-1:1), Z=svVA(B); Z.addScaledVector(X,-Z.dot(X)).normalize(); const Y=new THREE.Vector3().crossVectors(Z,X);
  const q=svAnBasis(X,Y,Z), off=svV(0,0.015,-(0.014+r)).applyQuaternion(q); return svAnPose(svVA(center).sub(off),q,c||SVAN_GRIP,th==null?1:th); }
/* segurando na frente da palma (maçã) */
function svkH(side,center,F,B,c,th){ const k=svkF([0,0,0],F,B,c||SVAN_APL,th==null?0.85:th); k.p=svVA(center).sub(svV(0,0.03,-0.042).applyQuaternion(k.q)); return k; }
/* apoiado na palma virada para cima (lata de comida, kit): N = para onde a palma olha, center = fundo do objeto */
function svkP(side,center,F,N,c,th){ const k=svkF([0,0,0],F,svVA(N).multiplyScalar(-1),c||SVAN_LOOSE,th==null?0.7:th); k.p=svVA(center).sub(svV(0,0.01,-0.02).applyQuaternion(k.q)); return k; }
/* pinça na ponta dos dedos (tampa, canudo, biscoito, colher) */
function svkT(side,tip,F,B,c,th){ const k=svkF([0,0,0],F,B,c||SVAN_PINCH,th==null?1.1:th); k.p=svVA(tip).sub(svV(0,0.072,-0.022).applyQuaternion(k.q)); return k; }
/* indicador esticado tocando um ponto (lacre da latinha) */
function svkI(side,tip,F,B){ const k=svkF([0,0,0],F,B,SVAN_POINT,1.2); k.p=svVA(tip).sub(svV(side==='R'?-0.021:0.021,0.094,-0.004).applyQuaternion(k.q)); return k; }
function svkTw(k,pivot,axis,ang){ const q=new THREE.Quaternion().setFromAxisAngle(svVA(axis).normalize(),ang), pv=svVA(pivot); return svAnPose(k.p.clone().sub(pv).applyQuaternion(q).add(pv),q.multiply(k.q.clone()),k.c,k.th,k.sp); }
function svkUp(k,dy,dz){ return svAnPose(k.p.clone().add(svV(0,dy||0,dz||0)),k.q.clone(),k.c,k.th,k.sp); }
function svAnLerpK(a,b,k){ if(!a||!b) return k<0.5?a:b; return svAnPose(a.p.clone().lerp(b.p,k),a.q.clone().slerp(b.q,k),a.c.map((v,i)=>lerp(v,b.c[i],k)),lerp(a.th,b.th,k),lerp(a.sp,b.sp,k)); }
function svAnKAt(keys,t){ if(!keys||!keys.length) return null; if(t<=keys[0][0]) return keys[0][1]; for(let i=1;i<keys.length;i++){ if(t<=keys[i][0]){ const a=keys[i-1], b=keys[i]; return svAnLerpK(a[1],b[1],smooth(clamp((t-a[0])/Math.max(1e-4,b[0]-a[0]),0,1))); } } return keys[keys.length-1][1]; }
function svAnSAt(keys,t,ch){ if(!keys||!keys.length) return 0; const g=k=>keys[k][1][ch]||0; if(t<=keys[0][0]) return g(0);
  for(let i=1;i<keys.length;i++){ if(t<=keys[i][0]){ const a=keys[i-1][0], b=keys[i][0]; return lerp(g(i-1),g(i),smooth(clamp((t-a)/Math.max(1e-4,b-a),0,1))); } } return g(keys.length-1); }
function svAnCAt(keys,t){ if(!keys||!keys.length) return 0; if(t<=keys[0][0]) return keys[0][1]; for(let i=1;i<keys.length;i++){ if(t<=keys[i][0]){ const a=keys[i-1], b=keys[i]; return lerp(a[1],b[1],smooth(clamp((t-a[0])/Math.max(1e-4,b[0]-a[0]),0,1))); } } return keys[keys.length-1][1]; }

/* ---------------- objetos de mão (no espaço da mão do viewmodel) ---------------- */
const SVANM={};
function svAnM(c,o){ const k=c+JSON.stringify(o||{}); if(SVANM[k]) return SVANM[k]; const m=new THREE.MeshPhongMaterial(Object.assign({color:c,shininess:40},o||{})); SVANM[k]=m; return m; }
function svAnMesh(g,geo,mat,x,y,z,nm){ const m=new THREE.Mesh(geo,mat); m.position.set(x||0,y||0,z||0); if(nm) m.name=nm; m.frustumCulled=false; g.add(m); return m; }
const svCyl=(r0,r1,h,n,open)=>new THREE.CylinderGeometry(r0,r1,h,n||16,1,!!open), svBox=(w,h,d)=>new THREE.BoxGeometry(w,h,d), svSph=(r,a,b)=>new THREE.SphereGeometry(r,a||14,b||10);
/* objeto no próprio referencial (+y = eixo do objeto); o "mount" põe na mão */
function svAnObj(id){ const g=new THREE.Group();
  if(id==='maca'){ const a=svAnMesh(g,svSph(0.03,18,14),svAnM(0xb02a20,{shininess:80,specular:0x553333}),0,0,0,'fruta'); a.scale.set(1,0.9,1);
    svAnMesh(g,svCyl(0.0022,0.0018,0.016,6),svAnM(0x4a2e14),0.002,0.031,0); const lf=svAnMesh(g,svSph(0.007,6,4),svAnM(0x3a7a2a),0.008,0.033,0); lf.scale.set(1.4,0.35,0.7);
    for(let i=0;i<4;i++){ const b=svAnMesh(g,svSph(0.011,12,8),svAnM(0xf0e0b0,{shininess:10}),0,0,0,'b'+i); b.scale.set(1,1.15,0.4); b.visible=false; } }
  else if(id==='chocolate'){ const bar=new THREE.Group(); bar.name='bar'; g.add(bar); const bg=svBox(0.044,0.09,0.009); bg.translate(0,0.045,0); svAnMesh(bar,bg,svAnM(0x4a2818,{shininess:50}),0,-0.02,0);
    svAnMesh(g,svBox(0.047,0.05,0.012),svAnM(0xb0201a,{shininess:60}),0,0.005,0,'wl'); svAnMesh(g,svBox(0.0475,0.006,0.0125),svAnM(0xd8b040,{shininess:90}),0,0.012,0);
    svAnMesh(g,svBox(0.047,0.042,0.0118),svAnM(0xc8c8c4,{shininess:120,specular:0xffffff}),0,0.051,0,'wt'); }
  else if(id==='biscoito'){ const c=svAnMesh(g,svCyl(0.021,0.021,0.006,18),svAnM(0xc8903a,{shininess:15}),0,0,0,'ck'); c.rotation.x=Math.PI/2; for(let i=0;i<5;i++){ const d=svAnMesh(c,svSph(0.003,5,4),svAnM(0x3a2010),Math.cos(i*1.3)*0.011,0.003,Math.sin(i*1.3)*0.011); d.scale.y=0.5; } }
  else if(id==='colher'){ svAnMesh(g,svBox(0.006,0.1,0.0025),svAnM(0xc8ccd0,{shininess:140,specular:0xffffff}),0,0.02,0); const b=svAnMesh(g,svSph(0.011,10,8),svAnM(0xc8ccd0,{shininess:140,specular:0xffffff}),0,0.075,0); b.scale.set(1,1.35,0.4);
    const f=svAnMesh(g,svSph(0.0085,8,6),svAnM(0x6a2a1a,{shininess:30}),0,0.076,0.003,'food'); f.scale.set(1,1.2,0.55); f.visible=false; }
  else if(id==='agua'||id==='agua_suja'||id==='garrafa_vazia'){ const dirty=id!=='agua';
    svAnMesh(g,svCyl(0.026,0.026,0.15,18),svAnM(0xa8d0ec,{transparent:true,opacity:0.32,shininess:140,specular:0xffffff,depthWrite:false}),0,0.015,0).renderOrder=3;
    const wg=svCyl(0.0238,0.0238,0.14,16); wg.translate(0,0.07,0); const w=svAnMesh(g,wg,svAnM(dirty?0x6a5a2c:0x3a8ad0,{transparent:true,opacity:dirty?0.8:0.55,shininess:90,depthWrite:false}),0,-0.058,0,'w'); w.renderOrder=2;
    if(!dirty) svAnMesh(g,svCyl(0.0266,0.0266,0.05,18),svAnM(0x2a6ab0,{shininess:60}),0,0.0,0); else svAnMesh(g,svCyl(0.0264,0.0264,0.03,18),svAnM(0x8a8676,{shininess:10}),0,-0.005,0);
    svAnMesh(g,svCyl(0.011,0.025,0.022,16),svAnM(0xa8d0ec,{transparent:true,opacity:0.4,shininess:140,depthWrite:false}),0,0.1,0).renderOrder=3;
    svAnMesh(g,svCyl(0.011,0.011,0.012,14),svAnM(dirty?0xd8d8d0:0x1a4aa8,{shininess:60}),0,0.113,0,'cap'); }
  else if(id==='refri'||id==='cerveja'){ const beer=id==='cerveja';
    svAnMesh(g,svCyl(0.024,0.024,0.09,18),svAnM(beer?0xc8a040:0xc0201a,{shininess:100,specular:0x888888}),0,0,0); svAnMesh(g,svCyl(0.0243,0.0243,beer?0.03:0.012,18),svAnM(beer?0xece4cc:0xf0f0f0,{shininess:80}),0,0.008,0);
    svAnMesh(g,svCyl(0.021,0.024,0.006,18),svAnM(0xb8bcc0,{shininess:140,specular:0xffffff}),0,0.047,0); const tb=svAnMesh(g,svBox(0.008,0.0015,0.014),svAnM(0xd0d4d8,{shininess:140}),0,0.0505,0.004,'tab');
    const h=svAnMesh(g,svCyl(0.0055,0.0055,0.001,10),svAnM(0x0a0a0a,{shininess:0}),0,0.0503,0.011,'hole'); h.scale.z=1.4; h.visible=false; }
  else if(id==='suco'){ svAnMesh(g,svBox(0.04,0.07,0.025),svAnM(0xe8902a,{shininess:30}),0,0,0,'box'); svAnMesh(g,svBox(0.0405,0.02,0.0255),svAnM(0x3a8a3a,{shininess:30}),0,-0.012,0); svAnMesh(g,svBox(0.03,0.004,0.0256),svAnM(0xf0e8d8),0,0.02,0);
    const s=svAnMesh(g,svCyl(0.0025,0.0025,0.05,6),svAnM(0xf0f0f0,{shininess:60}),0.008,0.06,0,'st'); s.visible=false; }
  else if(id==='analgesico'||id==='antibiotico'){ const ab=id==='antibiotico';
    svAnMesh(g,svCyl(0.016,0.016,0.05,16),svAnM(ab?0xb06a20:0xe8e8e0,{shininess:90,transparent:ab,opacity:ab?0.88:1}),0,0,0); svAnMesh(g,svCyl(0.0163,0.0163,0.026,16),svAnM(0xf4f0e8,{shininess:20}),0,-0.002,0);
    svAnMesh(g,svCyl(0.017,0.017,0.012,16),svAnM(ab?0x3a7a3a:0xc8302a,{shininess:60}),0,0.031,0,'cap'); }
  else if(id==='capR'||id==='capG'||id==='capB'||id==='capW'||id==='capK'){ const c={capR:0xc8302a,capG:0x3a7a3a,capB:0x1a4aa8,capW:0xd8d8d0,capK:0x1a1a1a}[id]; svAnMesh(g,svCyl(id==='capK'?0.018:id==='capB'||id==='capW'?0.011:0.017,id==='capK'?0.018:id==='capB'||id==='capW'?0.011:0.017,0.013,14),svAnM(c,{shininess:60}),0,0,0,'cp'); }
  else if(id==='pilulas'){ for(let i=0;i<2;i++){ const p=new THREE.Group(); p.position.set(i*0.011-0.005,0,i*0.004); p.rotation.set(0.3,i*1.2,Math.PI/2); g.add(p);
      svAnMesh(p,svCyl(0.0042,0.0042,0.007,8),svAnM(0xf0f0f0,{shininess:90}),0,0.0035,0); svAnMesh(p,svCyl(0.0042,0.0042,0.007,8),svAnM(i?0x3a8ad0:0xc8302a,{shininess:90}),0,-0.0035,0); } }
  else if(id==='rolo'||id==='rolo_s'){ svAnMesh(g,svCyl(0.017,0.017,0.045,16),svAnM(id==='rolo_s'?0xb8ad94:0xeee6d4,{shininess:8}),0,0,0,'rl'); svAnMesh(g,svCyl(0.006,0.006,0.0455,10),svAnM(0x8a8070),0,0,0); }
  else if(id==='faixa'||id==='faixa_s'){ const w=svAnMesh(g,svCyl(0.0385,0.0385,0.085,18,true),svAnM(id==='faixa_s'?0xb8ad94:0xeee6d4,{shininess:6,side:THREE.DoubleSide}),0,0,0,'wrap'); w.visible=false;
    for(let i=0;i<3;i++){ const r=svAnMesh(w,new THREE.TorusGeometry(0.0388,0.0012,4,18),svAnM(id==='faixa_s'?0x9a9078:0xd0c8b4),0,-0.03+i*0.03,0); r.rotation.x=Math.PI/2+0.12; } }
  else if(id==='pacote'){ svAnMesh(g,svBox(0.065,0.09,0.024),svAnM(0xd8a030,{shininess:70}),0,0,0); svAnMesh(g,svBox(0.0655,0.022,0.0245),svAnM(0xb0201a,{shininess:70}),0,0.02,0);
    svAnMesh(g,svBox(0.066,0.012,0.0246),svAnM(0xe8c060,{shininess:90}),0,0.041,0,'top'); for(let i=0;i<3;i++) svAnMesh(g,svCyl(0.012,0.012,0.004,12),svAnM(0xc8903a),-0.018+i*0.018,-0.022,0.0125).rotation.x=Math.PI/2; }
  else if(id==='lata_feijao'||id==='lata_sardinha'||id==='lata_estragada'||id==='lata_racao'){ const k=id.slice(5);
    if(k==='racao'){ svAnMesh(g,svBox(0.07,0.1,0.03),svAnM(0x5a5a32,{shininess:20}),0,0.05,0); svAnMesh(g,svBox(0.071,0.03,0.031),svAnM(0x3a3a20),0,0.05,0); const tp=svAnMesh(g,svBox(0.06,0.004,0.022),svAnM(0x8a6a3a,{shininess:30}),0,0.099,0,'food0'); }
    else { const h=k==='sardinha'?0.028:0.07, sc=k==='sardinha'?1.5:1; const c=svAnMesh(g,svCyl(0.03,0.03,h,18),svAnM(0xa8acb0,{shininess:110,specular:0x999999}),0,h/2,0); c.scale.x=sc;
      const lb=svAnMesh(g,svCyl(0.0305,0.0305,h*0.6,18),svAnM(k==='sardinha'?0x3a5a8a:k==='estragada'?0x6a7a3a:0xa83a2a,{shininess:40}),0,h/2,0); lb.scale.x=sc;
      const fd=svAnMesh(g,svCyl(0.027,0.027,0.004,18),svAnM(k==='sardinha'?0xb8a888:k==='estragada'?0x5a6a2a:0x6a2a1a,{shininess:30}),0,h-0.006,0,'food0'); fd.scale.x=sc;
      const lid=new THREE.Group(); lid.position.set(0,h,-0.03); lid.rotation.x=-1.95; g.add(lid); const ld=svAnMesh(lid,svCyl(0.03,0.03,0.0015,18),svAnM(0xc0c4c8,{shininess:140}),0,0,0.03); ld.scale.x=sc; } }
  else if(id==='kit'){ const base=svBox(0.11,0.032,0.08); base.translate(0,0.016,0); svAnMesh(g,base,svAnM(0xc0201a,{shininess:50}),0,0,0); svAnMesh(g,svBox(0.09,0.012,0.06),svAnM(0xf4f0e8),0,0.026,0);
    const lid=new THREE.Group(); lid.name='lid'; lid.position.set(0,0.032,-0.04); g.add(lid); const lg=svBox(0.112,0.01,0.082); lg.translate(0,0.005,0.041); svAnMesh(lid,lg,svAnM(0xc8281e,{shininess:50}),0,0,0);
    svAnMesh(lid,svBox(0.028,0.0025,0.008),svAnM(0xffffff),0,0.0105,0.041); svAnMesh(lid,svBox(0.008,0.0025,0.028),svAnM(0xffffff),0,0.0105,0.041); }
  else if(id==='lanterna'){ svAnMesh(g,svCyl(0.017,0.017,0.13,14),svAnM(0x1e1e1e,{shininess:60}),0,-0.005,0); svAnMesh(g,svCyl(0.023,0.017,0.03,14),svAnM(0x2a2a2a,{shininess:80}),0,-0.085,0);
    const ln=svAnMesh(g,new THREE.CircleGeometry(0.019,14),new THREE.MeshBasicMaterial({color:0x4a4a40}),0,-0.1005,0,'lens'); ln.rotation.x=Math.PI/2; svAnMesh(g,svCyl(0.018,0.018,0.015,14),svAnM(0x2a2a2a,{shininess:80}),0,0.067,0,'cap'); }
  else if(id==='pilhas'){ for(let i=0;i<2;i++){ const b=svAnMesh(g,svCyl(0.007,0.007,0.04,10),svAnM(0x1a1a1a,{shininess:70}),i*0.015-0.0075,0,0); svAnMesh(b,svCyl(0.0071,0.0071,0.012,10),svAnM(0xc8a040,{shininess:110}),0,0.015,0); } }
  else if(id==='sucata'){ svAnMesh(g,svBox(0.05,0.04,0.035),svAnM(0x7a7e80,{shininess:70}),0,0,0); svAnMesh(g,svCyl(0.006,0.006,0.044,6),svAnM(0xa0a4a8,{shininess:120}),0.012,0,0).rotation.x=Math.PI/2; }
  else if(id==='peca'){ /* o que está sendo desmontado: 6 pedaços que saltam a cada golpe */ const q=new THREE.Group(); q.name='dq'; g.add(q); const C=[0x6e4a2a,0x7a7e80,0x5a3a20,0x8a8e90,0x6a4628,0x585c60];
    for(let i=0;i<6;i++){ const cx=((i%3)-1)*0.026, cz=(i<3?-1:1)*0.013; const m=svAnMesh(q,svBox(0.024+(i%2)*0.002,0.03+(i%3)*0.004,0.024),svAnM(C[i],{shininess:i%2?70:12}),cx,0.016+(i%3)*0.002,cz,'q'+i); m.rotation.y=(i-2.5)*0.06; m.userData.p0=m.position.clone(); }
    svAnMesh(q,svCyl(0.0035,0.0035,0.08,6),svAnM(0xa0a4a8,{shininess:120}),0,0.02,0,'qp').rotation.z=Math.PI/2; }
  else if(id==='martelo'){ svAnMesh(g,svCyl(0.0105,0.012,0.2,10),svAnM(0x7a5230,{shininess:18}),0,0.065,0); svAnMesh(g,svCyl(0.0125,0.0125,0.05,10),svAnM(0x2a2622,{shininess:10}),0,-0.01,0);
    const hd=svAnMesh(g,svBox(0.085,0.026,0.026),svAnM(0x6a6e72,{shininess:110,specular:0xcccccc}),0.008,0.168,0); svAnMesh(g,svCyl(0.016,0.016,0.012,12),svAnM(0x8a8e92,{shininess:130,specular:0xffffff}),-0.04,0.168,0).rotation.z=Math.PI/2;
    const cl=svAnMesh(g,svBox(0.04,0.01,0.022),svAnM(0x6a6e72,{shininess:110}),0.06,0.162,0); cl.rotation.z=-0.35; }
  else if(id==='pedra'){ const r=svAnMesh(g,new THREE.DodecahedronGeometry(0.03,1),svAnM(0x7d7a72,{shininess:6}),0,-0.004,0); r.scale.set(1.15,0.8,1); const pa=r.geometry.attributes.position; for(let i=0;i<pa.count;i++){ const k=1+Math.sin(pa.getX(i)*531+pa.getY(i)*917+pa.getZ(i)*373)*0.12; pa.setXYZ(i,pa.getX(i)*k,pa.getY(i)*k,pa.getZ(i)*k); } r.geometry.computeVertexNormals(); }
  else if(id==='papel'){ const p=svAnMesh(g,svBox(0.047,0.03,0.002),svAnM(0xc8c8c4,{shininess:120,specular:0xffffff}),0,0,0); p.rotation.z=0.4; }
  return g; }
/* põe o objeto na mão do jeito de cada pegada */
function svAnMount(side,obj,kind,r){ const m=new THREE.Group(); m.add(obj);
  if(kind==='grip'){ obj.rotation.z=side==='R'?Math.PI/2:-Math.PI/2; obj.position.set(0,0.015,-(0.014+(r||0.026))); }
  else if(kind==='hold') obj.position.set(0,0.03,-0.042);
  else if(kind==='palm'){ obj.rotation.x=-Math.PI/2; obj.position.set(0,0.01,-0.02); }
  else if(kind==='pinch') obj.position.set(0,0.072,-0.022);
  else if(kind==='cup') obj.position.set(0,0.012,-0.026);
  else if(kind==='wrist') obj.position.set(0,-0.05,0);
  return m; }
const SVANOBJ={   /* item → [objeto e pegada na direita, objeto e pegada na esquerda, extras] */
  maca:{R:[['maca','hold']]}, chocolate:{R:[['chocolate','grip',0.008]],L:[['papel','pinch','papel']]}, biscoito:{R:[['biscoito','pinch']],L:[['pacote','grip',0.012]]},
  feijao:{R:[['colher','pinch']],L:[['lata_feijao','palm']]}, sardinha:{R:[['colher','pinch']],L:[['lata_sardinha','palm']]}, comida_estragada:{R:[['colher','pinch']],L:[['lata_estragada','palm']]}, racao:{R:[['colher','pinch']],L:[['lata_racao','palm']]},
  agua:{R:[['agua','grip',0.026]],L:[['capB','pinch','tampa']]}, agua_suja:{R:[['agua_suja','grip',0.026]],L:[['capW','pinch','tampa']]}, garrafa_vazia:{R:[['garrafa_vazia','grip',0.026]]},
  refri:{R:[['refri','grip',0.024]]}, cerveja:{R:[['cerveja','grip',0.024]]}, suco:{R:[['suco','grip',0.0125]],L:[['suco_st','pinch','canudo']]},
  analgesico:{R:[['capR','pinch','tampa'],['pilulas','cup','pilulas']],L:[['analgesico','grip',0.016]]}, antibiotico:{R:[['capG','pinch','tampa'],['pilulas','cup','pilulas']],L:[['antibiotico','grip',0.016]]},
  bandagem:{R:[['rolo','grip',0.017]],L:[['faixa','wrist']]}, bandagem_s:{R:[['rolo_s','grip',0.017]],L:[['faixa_s','wrist']]}, kit:{R:[['rolo','grip',0.017,'rolo']],L:[['kit','palm','kitbox'],['faixa','wrist']]},
  pilhas:{R:[['capK','pinch','tampa'],['pilhas','pinch','pilhas']],L:[['lanterna','grip',0.017]]}, _craft:{L:[['sucata','grip',0.02]]}, _des:{R:[['pedra','grip',0.03]],L:[['peca','palm']]}, _desm:{R:[['martelo','grip',0.0115]],L:[['peca','palm']]} };
function svAnProp(id,side){ const key='sva_'+side+'_'+id; if(HPROP[key]) return key; const D=(SVANOBJ[id]||{})[side]; if(!D) return null; const g=new THREE.Group();
  for(const [o,mt,r,nm] of D){ let obj; if(o==='suco_st'){ obj=new THREE.Group(); svAnMesh(obj,svCyl(0.0025,0.0025,0.05,6),svAnM(0xf0f0f0,{shininess:60}),0,0,0); } else obj=svAnObj(o);
    const m=svAnMount(side,obj,mt,typeof r==='number'?r:undefined); const n=typeof r==='string'?r:nm; if(n) m.name=n; g.add(m); }
  g.traverse(o=>{ o.frustumCulled=false; }); HPROP[key]=g; return key; }
/* o objeto principal (para o Sargento do inventário, sem a pegada) */
function svAnMainObj(id,side){ const D=(SVANOBJ[id]||{})[side]; if(!D) return null; const d=D.find(x=>!x[3]&&typeof x[2]!=='string')||(D[0][3]?D[0]:null); if(!d||d[0]==='suco_st'||d[1]==='wrist') return null; return {o:svAnObj(d[0]),mt:d[1]}; }

/* ---------------- sons ---------------- */
function svAnSnd(n,f){ try{ if(!Snd.ctx) return; const t=Snd.now, o=v=>Snd.out(v||0.7,0,0.08,null), B=(nd,b)=>Snd.burstTo(nd,b), O=(nd,b)=>Snd.oscTo(nd,b), R=Math.random;
  switch(n){
    case 'morde': { const nd=o(0.8); for(let i=0;i<6;i++) B(nd,{t:t+i*0.013+R()*0.006,type:'bandpass',freq:1700+R()*2600,q:3,dur:0.02,gain:0.55}); B(nd,{t,type:'lowpass',freq:520,dur:0.06,gain:0.4}); break; }
    case 'quebra': { const nd=o(0.7); B(nd,{t,type:'bandpass',freq:2600,q:6,dur:0.014,gain:0.8}); B(nd,{t:t+0.012,type:'bandpass',freq:1500,q:3,dur:0.03,gain:0.35}); break; }
    case 'morde2': { const nd=o(0.6); for(let i=0;i<4;i++) B(nd,{t:t+i*0.02+R()*0.01,type:'bandpass',freq:1100+R()*1400,q:2.5,dur:0.025,gain:0.4}); break; }
    case 'masca': { const nd=o(0.5); for(let i=0;i<3;i++){ B(nd,{t:t+i*0.2,type:'lowpass',freq:420+R()*160,dur:0.07,gain:0.32,attack:0.01}); B(nd,{t:t+i*0.2+0.02,type:'bandpass',freq:1300+R()*600,q:2,dur:0.02,gain:0.12}); } break; }
    case 'gole': { const nd=o(0.8); O(nd,{t,freq:300+R()*40,freqEnd:130,dur:0.1,gain:0.3}); B(nd,{t:t+0.04,type:'lowpass',freq:380,dur:0.09,gain:0.3}); break; }
    case 'ahh': { const nd=o(0.6); B(nd,{t,type:'lowpass',freq:680,dur:0.5,gain:0.2,attack:0.12}); B(nd,{t,type:'bandpass',freq:900,q:1.2,dur:0.35,gain:0.08,attack:0.1}); break; }
    case 'tampa': { const nd=o(0.55); for(let i=0;i<5;i++) B(nd,{t:t+i*0.028,type:'bandpass',freq:3200+R()*900,q:5,dur:0.008,gain:0.5}); break; }
    case 'lacre': { const nd=o(0.6); B(nd,{t,type:'bandpass',freq:2400,q:4,dur:0.012,gain:0.7}); B(nd,{t:t+0.01,type:'highpass',freq:3500,dur:0.25,gain:0.12,attack:0.01}); break; }
    case 'abre_lata': { try{ Snd.sample('drink_open',{vol:0.75,prio:1,wet:0.1}); }catch(e){} break; }
    case 'rasga': { const nd=o(0.6); for(let i=0;i<9;i++) B(nd,{t:t+i*0.024+R()*0.01,type:'highpass',freq:3800+R()*3000,dur:0.02,gain:0.32}); break; }
    case 'pacote': { const nd=o(0.5); for(let i=0;i<8;i++) B(nd,{t:t+R()*0.3,type:'highpass',freq:4500+R()*3500,dur:0.012,gain:0.28}); break; }
    case 'colher': { const nd=o(0.5); O(nd,{t,freq:2700,freqEnd:2550,dur:0.09,gain:0.07,type:'triangle'}); O(nd,{t,freq:4100,dur:0.05,gain:0.04,type:'triangle'}); B(nd,{t,type:'bandpass',freq:900,q:1.5,dur:0.05,gain:0.16}); break; }
    case 'canudo': { const nd=o(0.55); B(nd,{t,type:'bandpass',freq:1600,q:3,dur:0.02,gain:0.6}); O(nd,{t,freq:500,freqEnd:260,dur:0.05,gain:0.1}); break; }
    case 'sugar': { const nd=o(0.5); B(nd,{t,type:'bandpass',freq:900,q:1.5,dur:0.28,gain:0.22,attack:0.05}); B(nd,{t:t+0.12,type:'bandpass',freq:1800,q:2,dur:0.14,gain:0.12}); break; }
    case 'amassa': { const nd=o(0.5); for(let i=0;i<10;i++) B(nd,{t:t+R()*0.25,type:'bandpass',freq:2500+R()*3500,q:2,dur:0.015,gain:0.3}); break; }
    case 'chacoalha': { const nd=o(0.55); for(let i=0;i<9;i++) B(nd,{t:t+i*0.03+R()*0.015,type:'bandpass',freq:4800+R()*2400,q:6,dur:0.01,gain:0.45}); break; }
    case 'pop': { const nd=o(0.55); B(nd,{t,type:'bandpass',freq:1900,q:3,dur:0.015,gain:0.6}); O(nd,{t,freq:700,freqEnd:400,dur:0.04,gain:0.08}); break; }
    case 'engole': { const nd=o(0.7); O(nd,{t,freq:280,freqEnd:120,dur:0.12,gain:0.3}); B(nd,{t:t+0.18,type:'lowpass',freq:600,dur:0.3,gain:0.12,attack:0.06}); break; }
    case 'pano': { const nd=o(0.45); B(nd,{t,type:'bandpass',freq:1300+R()*500,q:0.8,dur:0.32,gain:0.13,attack:0.08}); break; }
    case 'rasga_pano': { const nd=o(0.65); for(let i=0;i<7;i++) B(nd,{t:t+i*0.03,type:'bandpass',freq:2000+i*300,q:1.2,dur:0.035,gain:0.32}); break; }
    case 'fita': { const nd=o(0.5); B(nd,{t,type:'highpass',freq:2500,dur:0.18,gain:0.2,attack:0.02}); break; }
    case 'kit': { const nd=o(0.6); B(nd,{t,type:'bandpass',freq:2100,q:5,dur:0.012,gain:0.6}); B(nd,{t:t+0.05,type:'bandpass',freq:1400,q:3,dur:0.03,gain:0.3}); break; }
    case 'pilha': { const nd=o(0.55); B(nd,{t,type:'bandpass',freq:3000,q:6,dur:0.01,gain:0.55}); O(nd,{t,freq:1900,dur:0.04,gain:0.05,type:'triangle'}); break; }
    case 'clique': { const nd=o(0.6); B(nd,{t,type:'bandpass',freq:2600,q:7,dur:0.01,gain:0.75}); B(nd,{t:t+0.03,type:'bandpass',freq:1800,q:5,dur:0.01,gain:0.4}); break; }
    case 'agua': { const nd=o(0.5); for(let i=0;i<5;i++){ const tt=t+i*0.06+R()*0.04; O(nd,{t:tt,freq:380+R()*500,freqEnd:700+R()*600,dur:0.04,gain:0.07}); B(nd,{t:tt,type:'bandpass',freq:600+R()*500,q:2,dur:0.05,gain:0.12}); } break; }
    case 'bate': { const nd=o(0.5); B(nd,{t,type:'bandpass',freq:1300+R()*500,q:2,dur:0.02,gain:0.45}); O(nd,{t,freq:2400+R()*600,dur:0.05,gain:0.05,type:'triangle'}); break; }
    case 'golpe': { const nd=o(0.85); if(f){ try{ Snd.sample('hammer',{vol:0.32,rate:0.92+R()*0.2,wet:0.08}); }catch(e){} O(nd,{t,freq:1900+R()*400,freqEnd:1500,dur:0.12,gain:0.07,type:'triangle'}); }
      else { B(nd,{t,type:'lowpass',freq:360,dur:0.07,gain:0.55}); B(nd,{t,type:'bandpass',freq:900+R()*300,q:1.5,dur:0.04,gain:0.3}); }
      for(let i=0;i<5;i++) B(nd,{t:t+0.008+i*0.017+R()*0.008,type:'bandpass',freq:1800+R()*2600,q:4,dur:0.012,gain:0.32});   /* lascas */
      B(nd,{t:t+0.2+R()*0.06,type:'bandpass',freq:2600+R()*900,q:6,dur:0.01,gain:0.18}); break; }
    case 'arruma': { const nd=o(0.4); B(nd,{t,type:'bandpass',freq:900,q:1,dur:0.15,gain:0.12,attack:0.03}); break; } } }catch(e){} }

/* ---------------- coreografias (tempos em segundos; d = duração do uso) ---------------- */
function svAnTL(){ const o={R:[],L:[],S:[],ev:[],cam:[],fx:{}}; o.r=(t,k)=>(o.R.push([t,k]),o); o.l=(t,k)=>(o.L.push([t,k]),o); o.s=(t,s)=>(o.S.push([t,s]),o); o.e=(t,n,a)=>(o.ev.push([t,n,a]),o); o.c=(t,v)=>(o.cam.push([t,v]),o); return o; }
function svAnFin(o,T){ const st=a=>a.sort((x,y)=>x[0]-y[0]); st(o.R); st(o.L); st(o.S); st(o.ev); st(o.cam);
  for(const K of [o.R,o.L]) if(K.length>2){ K[0][1]=svkUp(K[1][1],-0.38,0.02); K[K.length-1][1]=svkUp(K[K.length-2][1],-0.38,0.02); }
  let last={h:0,m:0,l:0,tilt:0,w:0,o:0}; for(const k of o.S){ k[1]=Object.assign({},last,k[1]); last=k[1]; }
  if(!o.S.length||o.S[0][0]>0) o.S.unshift([0,{h:0,m:0,l:0,tilt:0,w:0,o:0}]); o.S.push([T,{h:0,m:0,l:0,tilt:0,w:0,o:0}]); if(!o.cam.length) o.cam.push([0,0]); o.cam.push([T,0]); o.T=T; return o; }
function svAnBuild(kind,id,d,it){ const o=svAnTL(), T=d+0.42, A0=d;
  const lowR=c=>svkF([0.16,-0.52,-0.3],[-0.15,0.9,-0.4],[0.3,-0.35,-0.9],c||SVAN_LOOSE,0.6), lowL=c=>svkF([-0.16,-0.52,-0.3],[0.15,0.9,-0.4],[-0.3,-0.35,-0.9],c||SVAN_LOOSE,0.6);
  if(kind==='fruta'){ const F=[-0.25,0.8,-0.5], Bk=[0.35,-0.45,-0.82]; const hold=svkH('R',[0.075,-0.085,-0.3],F,Bk), hold2=svkH('R',[0.08,-0.095,-0.29],F,Bk), bite=svkH('R',[0.005,-0.05,-0.14],[-0.1,0.85,-0.5],[0.15,-0.5,-0.85]);
    const low=svkH('R',[0.13,-0.47,-0.3],F,Bk); o.r(0,low).r(0.36,hold).s(0.36,{h:1}); const n=Math.max(1,Math.floor((d-0.5)/0.62)), sp=(d-0.5)/n;
    for(let i=0;i<n;i++){ const tb=0.42+i*sp; o.r(tb,hold).r(tb+0.15,bite).r(tb+0.21,bite).r(tb+0.36,hold2).e(tb+0.15,'morde').e(tb+0.15,'bite',i).e(tb+0.38,'masca').s(tb,{m:0}).s(tb+0.15,{m:1}).s(tb+0.21,{m:1}).s(tb+0.36,{m:0}).c(tb+0.08,0).c(tb+0.16,-0.022).c(tb+0.32,0); }
    o.r(A0,hold2).r(T,low).s(A0,{h:1,m:0}); o.fx.bites=n; }
  else if(kind==='barra'){ const U=[-0.05,1,0.15], Bk=[1,0,-0.2], c0=[0.035,-0.14,-0.3]; const hold=svkG('R',c0,U,Bk,0.008), low=svkG('R',[0.12,-0.48,-0.3],U,Bk,0.008), bite=svkG('R',[0.0,-0.118,-0.155],[0,0.75,0.66],[1,0,0],0.008);
    const top=svVA(c0).add(svVA(U).normalize().multiplyScalar(0.07)); const pin=svkT('L',top.clone().add(svV(-0.004,0.004,0)),[0.7,0.35,-0.6],[-0.45,0.25,-0.85]), pull=svkT('L',[-0.07,-0.02,-0.27],[0.5,0.75,-0.45],[-0.6,0.1,-0.8]);
    o.r(0,low).r(0.3,hold).l(0,lowL(SVAN_PINCH)).l(0.26,svkUp(pin,-0.04,0.02)).l(0.4,pin).l(0.56,pull).l(0.84,lowL(SVAN_PINCH)).e(0.43,'rasga').e(0.43,'tear').e(0.84,'papel_off').s(0.3,{h:1,l:1}).s(0.6,{l:0});
    const t0=0.62, n=Math.max(1,Math.floor((d-t0)/0.6)), sp=(d-t0)/n; for(let i=0;i<n;i++){ const tb=t0+i*sp; o.r(tb,hold).r(tb+0.15,bite).r(tb+0.2,bite).r(tb+0.36,hold).e(tb+0.15,'quebra').e(tb+0.17,'morde2').e(tb+0.15,'bite',i).e(tb+0.38,'masca').s(tb,{m:0}).s(tb+0.15,{m:1}).s(tb+0.2,{m:1}).s(tb+0.36,{m:0}).c(tb+0.08,0).c(tb+0.16,-0.018).c(tb+0.3,0); }
    o.r(A0,hold).r(T,low).s(A0,{h:1}); o.fx.bites=n; }
  else if(kind==='pacote'){ const LU=[0.15,1,0.2], LB=[-1,0,0.15], lc=[-0.075,-0.17,-0.33]; const lh=svkG('L',lc,LU,LB,0.012), ltop=svVA(lc).add(svVA(LU).normalize().multiplyScalar(0.05));
    const reach=svkT('R',ltop.clone().add(svV(0.008,0.006,0)),[-0.75,0.15,-0.6],[0.2,0.95,-0.2]), above=svkUp(reach,0.035,0.02); const F=[-0.3,0.85,-0.42], Bk=[0.3,-0.25,-0.92];
    const hold=svkT('R',[0.045,-0.112,-0.3],F,Bk), bite=svkT('R',[0.0,-0.07,-0.13],[-0.15,0.9,-0.4],[0.15,-0.35,-0.92]), low=svkT('R',[0.14,-0.5,-0.3],F,Bk);
    o.l(0,svkG('L',[-0.15,-0.5,-0.3],LU,LB,0.012)).l(0.3,lh).e(0.28,'pacote').r(0,low).r(0.32,above).s(0.3,{l:1,h:0.6}); let t=0.32, ck=0, b=0; const n=Math.max(1,Math.floor((d-0.75)/0.55));
    for(let i=0;i<n;i++){ if(i%2===0){ o.r(t+0.12,reach).e(t+0.12,'pacote').e(t+0.18,'ck',ck++).r(t+0.24,above).r(t+0.42,hold).s(t+0.12,{h:0.6,m:0}).s(t+0.42,{h:1}); t+=0.42; }
      o.r(t+0.14,bite).r(t+0.19,bite).r(t+0.34,hold).e(t+0.14,'morde2').e(t+0.14,'bite',b++).e(t+0.36,'masca').s(t+0.14,{m:1}).s(t+0.19,{m:1}).s(t+0.34,{m:0}).c(t+0.07,0).c(t+0.15,-0.016).c(t+0.3,0); t+=Math.max(0.42,(d-0.4-t)/Math.max(1,n-i)); }
    o.r(A0,hold).r(T,low).l(A0,lh).l(T,svkG('L',[-0.15,-0.5,-0.3],LU,LB,0.012)).s(A0,{l:1,h:1}); o.fx.bites=b; o.fx.cks=ck; }
  else if(kind==='lata'){ const fl=id==='sardinha', rc=id==='racao', h=rc?0.1:fl?0.028:0.07; const N=svV(0.05,1,0.35).normalize(), lc=svV(-0.055,-0.175,-0.38);
    const lh=svkP('L',lc,[0.3,0.25,-0.92],N), lup=svkP('L',lc.clone().add(svV(0,0.015,0.01)),[0.3,0.25,-0.92],N), top=lc.clone().addScaledVector(N,h-0.008);
    const S0=(bowl,F,Bk)=>{ const k=svkF([0,0,0],F,Bk,[0.6,0.9,1.4,1.45],1.15); k.p=svVA(bowl).sub(svV(0,0.072+0.075,-0.022).applyQuaternion(k.q)); return k; };
    const scoop=S0(top,[-0.55,-0.5,-0.67],[0.35,0.8,-0.48]), lift=S0([0.035,-0.06,-0.36],[-0.35,0.55,-0.76],[0.2,0.9,0.4]), mouth=S0([-0.005,-0.068,-0.095],[-0.6,0.5,0.62],[0.35,0.75,-0.55]), low=S0([0.14,-0.38,-0.3],[-0.35,0.55,-0.76],[0.2,0.9,0.4]);
    o.l(0,svkP('L',svV(-0.15,-0.55,-0.3),[0.3,0.25,-0.92],N)).l(0.32,lh).r(0,low).r(0.34,lift).s(0.32,{l:1,h:0.7}); if(rc) o.e(0.25,'rasga'); const n=Math.max(1,Math.floor((d-0.55)/0.82)), sp=(d-0.5)/n;
    for(let i=0;i<n;i++){ const t0=0.45+i*sp; o.r(t0,lift).r(t0+0.18,scoop).e(t0+0.18,'colher').e(t0+0.22,'food',1).r(t0+0.38,lift).r(t0+0.55,mouth).r(t0+0.6,mouth).e(t0+0.57,'food',0).e(t0+0.6,'masca').r(t0+0.78,lift).l(t0+0.38,lh).l(t0+0.55,lup).l(t0+0.75,lh)
      .s(t0+0.18,{h:0.7,m:0}).s(t0+0.38,{h:1}).s(t0+0.55,{m:1}).s(t0+0.6,{m:1}).s(t0+0.78,{m:0}).c(t0+0.5,0).c(t0+0.57,-0.015).c(t0+0.7,0); }
    o.r(A0,lift).r(T,low).l(A0,lh).l(T,svkP('L',svV(-0.15,-0.55,-0.3),[0.3,0.25,-0.92],N)).s(A0,{l:1,h:0.7}); }
  else if(kind==='garrafa'||kind==='latinha'){ const can=kind==='latinha', r=can?0.024:0.026, ht=can?0.045:0.113; const c0=can?[0.065,-0.1,-0.29]:[0.07,-0.1,-0.3], U=can?[0,1,0.28]:[0,1,0.12], Bk=[1,0,can?-0.1:-0.2];
    const hold=svkG('R',c0,U,Bk,r), low=svkG('R',[0.13,-0.5,-0.3],U,Bk,r), top=svVA(c0).add(svVA(U).normalize().multiplyScalar(ht));
    const dr=Ud=>{ const u=svVA(Ud).normalize(), nk=svV(0.025,-0.088,can?-0.092:-0.085); return svkG('R',nk.clone().addScaledVector(u,-ht),u,[1,-0.25,0.05],r); };
    o.r(0,low).r(0.3,hold).s(0.3,{h:1}); let t1;
    if(!can){ const cap=top.clone().add(svV(0,0.012,0)); const lc=svkT('L',cap.clone().add(svV(-0.01,0,0.005)),[0.55,0.75,-0.35],[-0.75,0.3,-0.55]); const tw=a=>svkTw(lc,cap,U,a);
      o.l(0,lowL(SVAN_PINCH)).l(0.3,svkUp(lc,0.04,0.02)).l(0.42,lc).l(0.52,tw(0.55)).l(0.6,lc).l(0.7,tw(0.55)).l(0.9,svkT('L',[-0.1,-0.05,-0.3],[0.3,0.6,-0.74],[-0.4,0.5,-0.77])).l(1.15,lowL(SVAN_PINCH))
        .e(0.47,'tampa').e(0.66,'tampa').e(0.74,'cap').e(1.15,'tampa_off').s(0.3,{l:1}).s(0.9,{l:0}); t1=0.85; }
    else { const tip=top.clone().add(svV(0,0.004,0.012)); const li=svkI('L',tip,[0.55,-0.35,-0.76],[-0.25,0.85,-0.45]);
      o.l(0,lowL(SVAN_POINT)).l(0.3,svkUp(li,0.03,0.02)).l(0.42,li).l(0.5,svkUp(li,0.03,0.03)).l(0.76,lowL(SVAN_POINT)).e(0.43,'abre_lata').e(0.43,'tab').s(0.3,{l:1}).s(0.55,{l:0}); t1=0.55; }
    const ds=t1+0.25, de=Math.max(ds+0.3,A0-0.1); o.r(t1,hold).r(ds,dr(can?[0.02,-0.38,0.92]:[0.03,-0.42,0.91])).r(de,dr(can?[0.02,-0.75,0.66]:[0.03,-0.72,0.69])).r(A0+0.1,hold).r(T,low)
      .s(t1,{h:1,m:0,tilt:0}).s(ds,{m:1,tilt:1}).s(de,{m:1,tilt:1}).s(A0+0.1,{m:0,tilt:0,h:1}).c(t1,0).c(ds,0.085).c(de,0.15).c(A0+0.15,0);
    const gp=can?0.38:0.42; for(let t=ds+0.12;t<de-0.05;t+=gp) o.e(t,'gole'); o.e(A0+0.04,'ahh'); o.fx.drink=[ds+0.05,de]; }
  else if(kind==='caixinha'){ const c0=[0.06,-0.105,-0.29], U=[0,1,0.25], Bk=[1,0,-0.15], hold=svkG('R',c0,U,Bk,0.0125), low=svkG('R',[0.13,-0.5,-0.3],U,Bk,0.0125);
    const top=svVA(c0).add(svVA(U).normalize().multiplyScalar(0.035)).add(svV(0.008,0,0)), lt=svkT('L',top.clone().addScaledVector(svVA(U).normalize(),0.055).add(svV(-0.012,0,0)),[0.9,0.2,-0.4],[0,0.3,0.95]);
    const tip=svV(0,-0.066,-0.066), Ud=svV(0,0.62,0.78).normalize(), dr=svkG('R',tip.clone().addScaledVector(Ud,-0.08),Ud,[1,0,0],0.0125);
    o.r(0,low).r(0.28,hold).l(0,lowL(SVAN_PINCH)).l(0.28,svkUp(lt,0.03,0)).l(0.4,lt).l(0.47,svkUp(lt,-0.022,0)).e(0.47,'canudo').e(0.47,'st').l(0.7,lowL(SVAN_PINCH)).s(0.28,{h:1,l:1}).s(0.6,{l:0});
    const de=Math.max(0.9,A0-0.08); o.r(0.52,hold).r(0.68,dr).r(de,svkUp(dr,0.005,0)).r(A0+0.12,hold).r(T,low).s(0.52,{m:0}).s(0.68,{m:1}).s(de,{m:1}).s(A0+0.12,{m:0}).c(0.6,0).c(0.72,0.04).c(de,0.05).c(A0+0.15,0);
    for(let t=0.74;t<de;t+=0.34) o.e(t,'sugar'); o.e(A0+0.02,'amassa').e(A0+0.02,'crumple'); o.fx.drink=[0.7,de]; }
  else if(kind==='remedio'){ const lc=[-0.05,-0.16,-0.3], LU=[0.1,1,0.2], LB=[-1,0,0.1], lh=svkG('L',lc,LU,LB,0.016), cap=svVA(lc).add(svVA(LU).normalize().multiplyScalar(0.037));
    const rc=svkT('R',cap.clone().add(svV(0.01,0,0.005)),[-0.55,0.7,-0.45],[0.75,0.25,-0.6]), cup=svkP('R',[0.03,-0.19,-0.29],[-0.3,0.3,-0.9],[-0.15,1,0.3],SVAN_CUP,0.5), pour=svkG('L',[0.0,-0.13,-0.29],[0.75,-0.35,0.1],[-0.3,0.9,0.2],0.016);
    const mouth=svkP('R',[0.0,-0.088,-0.13],[-0.2,0.6,-0.75],[0,0.5,0.86],SVAN_CUP,0.5), t9=Math.max(1.0,A0-0.4);
    o.l(0,svkG('L',[-0.15,-0.5,-0.3],LU,LB,0.016)).l(0.28,lh).r(0,lowR(SVAN_PINCH)).r(0.3,svkUp(rc,0.03,0.02)).r(0.38,rc).r(0.46,svkTw(rc,cap,LU,0.6)).e(0.42,'pop').e(0.47,'cap').r(0.6,cup).e(0.6,'cap_off')
      .l(0.52,lh).l(0.68,pour).e(0.66,'chacoalha').e(0.72,'pills',1).l(0.84,lh).l(1.05,svkG('L',[-0.15,-0.5,-0.3],LU,LB,0.016)).r(0.78,cup).r(t9,mouth).e(t9,'pills',0).e(t9+0.12,'engole').r(Math.min(A0+0.1,t9+0.25),mouth).r(T,lowR(SVAN_CUP))
      .s(0.28,{l:1,h:0.6}).s(0.84,{l:1}).s(1.0,{l:0}).s(0.78,{h:0.8,m:0}).s(t9,{m:1}).s(t9+0.2,{m:0.6}).c(t9-0.1,0).c(t9+0.05,0.07).c(t9+0.3,0); }
  else if(kind==='enfaixar'||kind==='kit'){ const kit=kind==='kit'; const LF=svV(0.85,0.15,-0.5), lp=svV(-0.005,-0.2,-0.34), Lp=svkF(lp,LF,[0,1,0.15],SVAN_OPEN,0.4);
    const wq=Lp.q, Ay=svV(0,1,0).applyQuaternion(wq).normalize(), wc=Lp.p.clone().addScaledVector(Ay,-0.05); const u=svV(0,1,0).addScaledVector(Ay,-Ay.y).normalize(), v=new THREE.Vector3().crossVectors(Ay,u);
    const orb=ph=>{ const rad=u.clone().multiplyScalar(Math.cos(ph)).addScaledVector(v,Math.sin(ph)); let k=svkG('R',wc.clone().addScaledVector(rad,0.068),Ay,rad,0.017); if(svV(0,-1,0).applyQuaternion(k.q).y>0.15) k=svkG('R',wc.clone().addScaledVector(rad,0.068),Ay.clone().negate(),rad,0.017); return k; };   /* o antebraço nunca vem de cima */
    let o0, o1=A0-0.35;
    if(kit){ const kc=svV(-0.04,-0.21,-0.33), kN=[0,1,0.3], kh=svkP('L',kc,[0.4,0.2,-0.9],kN,SVAN_LOOSE,0.7), lidF=kc.clone().add(svV(0,0.04,0.045));
      o.l(0,svkP('L',svV(-0.15,-0.55,-0.3),[0.4,0.2,-0.9],kN)).l(0.32,kh).r(0,lowR(SVAN_PINCH)).r(0.34,svkT('R',lidF.clone().add(svV(0.01,0.0,0.01)),[-0.4,0.05,-0.9],[0.1,0.99,0.1])).r(0.62,svkT('R',lidF.clone().add(svV(0.0,0.07,-0.04)),[-0.3,0.5,-0.8],[0.2,0.85,0.45]))
        .e(0.4,'kit').e(0.42,'lid',1).r(0.85,svkT('R',kc.clone().add(svV(0.0,0.03,0.0)),[-0.5,0.1,-0.86],[0.1,0.99,0.1])).e(0.85,'arruma').e(0.92,'roll',1).r(1.15,orb(0)).l(1.05,kh).l(1.4,svkP('L',svV(-0.15,-0.55,-0.3),[0.4,0.2,-0.9],kN)).e(1.4,'kitbox',0)
        .l(1.42,svkF(svV(-0.15,-0.55,-0.32),LF,[0,1,0.15],SVAN_OPEN,0.4)).l(1.85,Lp).s(0.32,{l:1,h:0.6}).s(1.1,{l:1,h:0.6}).s(1.4,{l:0,h:0.3}).s(1.85,{o:0}).s(2.0,{o:1}); o0=2.0; }
    else { o.l(0,svkF(svV(-0.15,-0.55,-0.32),LF,[0,1,0.15],SVAN_OPEN,0.4)).l(0.36,Lp).r(0,lowR(SVAN_GRIP)).r(0.38,orb(0)).s(0.3,{o:0}).s(0.45,{o:1}); o0=0.45; }
    o1=Math.max(o0+0.6,o1); o.fx.orb={o0,o1,per:0.52,orb}; o.r(o0,orb(0)).r(o1,orb(0)).l(o1+0.3,Lp);
    for(let t=o0;t<o1-0.1;t+=0.52) o.e(t,'pano'); o.e(o1+0.05,'rasga_pano').e(o1+0.25,'fita').e(o1+0.25,'tapa').r(o1+0.2,svkT('R',wc.clone().add(svV(0.01,0.045,0.0)),[-0.5,0.1,-0.86],[0.1,0.99,0.1])).r(o1+0.3,svkT('R',wc.clone().add(svV(0.01,0.035,0.0)),[-0.5,0.1,-0.86],[0.1,0.99,0.1]))
      .e(o1+0.22,'roll',0).r(T,lowR(SVAN_OPEN)).l(T,svkF(svV(-0.15,-0.55,-0.32),LF,[0,1,0.15],SVAN_OPEN,0.4)).s(o1,{o:1}).s(o1+0.3,{o:0.6}).c(0.25,0).c(kit?0.6:0.5,0.13).c(A0,0.13).c(T,0); o.fx.wrap=[o0,o1]; }
  else if(kind==='pilhas'){ const lc=[-0.045,-0.16,-0.31], LU=[0.1,1,0.25], LB=[-1,0,0.1], lh=svkG('L',lc,LU,LB,0.017), tail=svVA(lc).add(svVA(LU).normalize().multiplyScalar(0.068));
    const rc=svkT('R',tail.clone().add(svV(0.01,0.01,0.005)),[-0.55,0.7,-0.45],[0.75,0.25,-0.6]), tw=a=>svkTw(rc,tail,LU,a), away=svkT('R',[0.1,-0.25,-0.3],[-0.3,0.5,-0.8],[0.2,0.6,0.77]);
    const ins=svkT('R',tail.clone().add(svV(0,0.03,0)),[-0.25,-0.75,-0.6],[0.15,0.6,-0.78]); const s=Math.max(1,A0/1.8);
    o.l(0,svkG('L',[-0.15,-0.5,-0.3],LU,LB,0.017)).l(0.28,lh).r(0,lowR(SVAN_PINCH)).r(0.3,svkUp(rc,0.03,0.02)).r(0.38,rc).r(0.46,tw(0.6)).r(0.52,rc).r(0.6,tw(0.6)).e(0.42,'tampa').e(0.56,'tampa').e(0.64,'cap')
      .r(0.8*s,away).e(0.8*s,'pilhas',1).r(0.98*s,ins).r(1.08*s,svkUp(ins,-0.022,0)).e(1.06*s,'pilha').e(1.12*s,'pilha').e(1.12*s,'pilhas',0).e(1.16*s,'cap_on').r(1.2*s,rc).r(1.3*s,tw(0.6)).r(1.36*s,rc).r(1.44*s,tw(0.6)).e(1.26*s,'tampa').e(1.4*s,'tampa')
      .r(1.55*s,away).e(1.62*s,'clique').e(1.62*s,'lens').l(1.5*s,lh).l(1.62*s,svkTw(lh,lh.p,[1,0,0],-0.25)).r(T,lowR(SVAN_PINCH)).l(A0,svkTw(lh,lh.p,[1,0,0],-0.25)).l(T,svkG('L',[-0.15,-0.5,-0.3],LU,LB,0.017))
      .s(0.28,{l:1,w:0.6}).s(A0,{l:1,w:0.6}).c(0.2,0).c(0.45,0.1).c(A0,0.1).c(T,0); }
  else if(kind==='encher'){ const U=svV(0,-0.55,-0.83).normalize(), c0=svV(0.04,-0.27,-0.42), hold=svkG('R',c0,U,[-1,0,0],0.026), low=svkG('R',[0.12,-0.55,-0.4],U,[-1,0,0],0.026);
    o.r(0,low).r(0.45,hold).r(A0-0.15,svkUp(hold,0.005,0)).r(A0+0.15,svkG('R',[0.06,-0.17,-0.32],[0,1,0.1],[1,0,-0.2],0.026)).r(T,low).s(0.4,{w:1}).s(A0,{w:1}).c(0.15,0).c(0.5,0.24).c(A0,0.24).c(T,0);
    for(let t=0.5;t<A0-0.15;t+=0.26) o.e(t,'agua'); o.fx.fill=[0.5,A0-0.15]; }
  else if(kind==='quebrar'){ /* desmontar: a peça apoiada na palma esquerda, a direita bate com o martelo (ou com uma pedra) e os pedaços saltam */
    const ham=id==='_desm', N=svV(0.05,1,0.3).normalize(), lc=svV(ham?-0.045:-0.01,-0.17,-0.4), LF=[0.3,0.25,-0.92], lh=svkP('L',lc,LF,N), ldn=svkP('L',lc.clone().add(svV(0,-0.012,0)),LF,N), top=lc.clone().addScaledVector(N,0.036);
    let up,hit,bnc; if(ham){ const U=svV(-0.866,0.204,-0.458), tg=top.clone().add(svV(0,0.013,0)), hs=tg.clone().addScaledVector(U,-0.165);
      hit=svkG('R',hs,U,[0.3,0.9,0.25],0.0115); bnc=svkG('R',hs.clone().add(svV(0.006,0.02,0.004)),svV(-0.8,0.32,-0.5),[0.3,0.9,0.25],0.0115); up=svkG('R',[0.115,-0.085,-0.27],svV(-0.2,0.92,0.33),[0.9,-0.05,0.45],0.0115); }
    else { /* pedra no punho: a manga tem que sair para a direita e para baixo (costas da mão calculadas a partir disso) */ const D=svV(-0.42,0.5,-0.76).normalize(), Bf=U=>D.clone().cross(U), U1=svV(-0.866,0.204,-0.458), U2=svV(-0.8,0.32,-0.5).normalize();
      hit=svkG('R',top.clone().add(svV(0.034,0.034,0.012)),U1,Bf(U1),0.03,SVAN_FIST); bnc=svkG('R',top.clone().add(svV(0.04,0.06,0.016)),U2,Bf(U2),0.03,SVAN_FIST); up=svkG('R',[0.11,-0.045,-0.335],svV(-0.2,0.92,0.33),[0.9,-0.05,0.45],0.03,SVAN_FIST); }
    const lowL=svkP('L',[-0.15,-0.52,-0.32],LF,N); o.l(0,lowL).l(0.3,lh).r(0,lowR(SVAN_FIST)).r(0.34,up).s(0.3,{w:1}).c(0.2,0).c(0.42,0.13);
    const n=Math.max(2,Math.floor((A0-0.5)/0.5)), sp=(A0-0.5)/n; o.fx.qh=[];
    for(let i=0;i<n;i++){ const tb=0.45+i*sp, th=tb+Math.min(0.24,sp*0.48); o.r(tb,up).r(th-0.07,svAnLerpK(up,hit,0.55)).r(th,hit).r(th+0.06,bnc).r(Math.min(tb+sp-0.02,th+0.24),up).l(th,ldn).l(th+0.09,lh).e(th,'golpe',ham?1:0).c(th-0.01,0.13).c(th+0.02,0.155).c(th+0.12,0.13);
      const a=Math.floor(i*6/n), b=Math.floor((i+1)*6/n); for(let k=a;k<b;k++) o.fx.qh[k]=th; }
    o.r(A0,up).l(A0,lh).l(T,lowL).r(T,lowR(SVAN_FIST)).s(A0,{w:1}).c(A0,0.13).c(T,0); }
  else { /* mexer: fabricar */ const lc=[-0.05,-0.2,-0.33], lh=svkG('L',lc,[0.2,1,0.1],[-1,0,0.1],0.02), up=svkF([0.035,-0.13,-0.31],[-0.6,0.25,-0.75],[0.2,0.95,0.15],SVAN_FIST,1.1), dn=svkF([0.02,-0.17,-0.315],[-0.6,0.1,-0.78],[0.2,0.97,0.0],SVAN_FIST,1.1);
    o.l(0,svkG('L',[-0.15,-0.5,-0.3],[0.2,1,0.1],[-1,0,0.1],0.02)).l(0.3,lh).r(0,lowR(SVAN_FIST)).r(0.32,up).l(A0,lh).l(T,svkG('L',[-0.15,-0.5,-0.3],[0.2,1,0.1],[-1,0,0.1],0.02)).r(T,lowR(SVAN_FIST)).s(0.3,{w:1}).s(A0,{w:1}).c(0.2,0).c(0.45,0.12).c(A0,0.12).c(T,0);
    for(let t=0.45;t<A0-0.1;t+=0.42){ o.r(t,up).r(t+0.12,dn).r(t+0.3,up).e(t+0.12,'bate'); } o.r(A0,up); }
  return svAnFin(o,T); }

/* ---------------- início, tempo e fim ---------------- */
function svAnKind(it){ return it?SVAK[it.id]||null:null; }
function svAnStart(it,kind,dur,preview){ const id=it.id; const A={it:preview?null:it,id,kind,dur,t:0,done:false,seq:++SVAN.seq,tl:svAnBuild(kind,id,dur,it),fill0:id==='agua'&&it.fill!=null?it.fill:1,bites:[],ev:0};
  A.T=A.tl.T; const kR=svAnProp(id,'R'), kL=svAnProp(id,'L'); A.q={svu:1,dur:A.T,fx:'none',props:{R:kR,L:kL},R:[[0,null],[1,null]],L:[[0,null],[1,null]]}; HQ['svu.a']=A.q;
  SVAN.A=A; try{ hfxStart('svu',false); HFX.t=0; HFX.light.intensity=0; }catch(e){ console.warn('[Bunker] animação de uso',e); }
  for(const g of [HQS.prop.R,HQS.prop.L]) if(g) svAnState(g,A,0,true); return A; }
function svAnEnd(){ const A=SVAN.A; SVAN.A=null; SVAN.code=0; if(A&&HQS.q===A.q&&HFX.on){ HFX.on=false; if(HFX.g){ HFX.g.visible=false; HFX.g.position.set(0,0,0); HFX.g.rotation.set(0,0,0); } try{ hqProp('R',null); hqProp('L',null); }catch(e){} HFX.down=0; }
  if(A&&A.strip) A.strip.visible=false; }
v9On('frame',dt=>{ dt=Math.min(0.1,dt||0.016); if(CUR!=='surv'){ if(SVAN.A) svAnEnd(); return; }
  const A=SVAN.A; if(SVU.it&&(!A||A.it!==SVU.it)&&G.state==='playing'&&!P.down){ const k=svAnKind(SVU.it); if(A) svAnEnd(); if(k) svAnStart(SVU.it,k,Math.max(0.6,SVU.dur||1)); }
  const B=SVAN.A; if(!B) { SVAN.camP=lerp(SVAN.camP,0,Math.min(1,dt*8)); return; } if(P.down||G.state==='over'){ svAnEnd(); return; }
  if(B.it&&!B.done){ if(SVU.it===B.it) B.t=Math.max(B.t,SVU.t); else { B.done=true; if((SVU.t||0)<B.dur-0.02) B.t=Math.max(B.t,B.T-0.42); else B.t=Math.max(B.t,B.dur); } }
  else B.t+=dt; SVAN.code=B.it&&!B.done?(B.kind==='quebrar'?15:SVAKC.indexOf(B.kind)):0; if(B.t>=B.T){ svAnEnd(); return; }
  /* eventos: sons e estado dos objetos */ const E=B.tl.ev; while(B.ev<E.length&&E[B.ev][0]<=B.t){ const [,n,a]=E[B.ev++]; svAnEvt(B,n,a); }
  SVAN.camP=svAnCAt(B.tl.cam,B.t); if(B.it&&HQS.q!==B.q&&!SVI.open&&HFX&&!HFX.on){ try{ hfxStart('svu',false); }catch(e){} } });
function svAnEvt(A,n,a){ if(n==='golpe'){ svAnSnd(n,a); return; } if(n==='bite'&&HQS.q===A.q&&HQS.prop.R){ /* mordida onde a boca encostou: ponto da maçã mais perto da câmera */ const f=HQS.prop.R.getObjectByName('fruta'); if(f){ HFX.g.updateMatrixWorld(true); const c=f.worldToLocal(svV(0,0,0)).normalize(); c.x+=(Math.random()-0.5)*0.5+(a%2?0.25:-0.25); c.y+=0.5+(Math.random()-0.5)*0.3; A.bites[a]=c.normalize(); } }
  if(SVANSND.has(n)) svAnSnd(n); }
const SVANSND=new Set(['morde','quebra','morde2','masca','gole','ahh','tampa','abre_lata','rasga','pacote','colher','canudo','sugar','amassa','chacoalha','pop','engole','pano','rasga_pano','fita','kit','pilha','clique','agua','bate','arruma','golpe']);
/* estado de cada objeto no tempo t (vale para a primeira pessoa e para o Sargento do inventário) */
function svAnLastEv(A,n,t,def){ let v=def; for(const e of A.tl.ev){ if(e[0]>t) break; if(e[1]===n) v=e[2]===undefined?1:e[2]; } return v; }
function svAnCount(A,n,t){ let c=0; for(const e of A.tl.ev){ if(e[0]>t) break; if(e[1]===n) c++; } return c; }
function svAnState(root,A,t,fp){ const nm=root.userData.svn||(root.userData.svn={}); const by=n=>nm[n]!==undefined?nm[n]:(nm[n]=root.getObjectByName(n)||null); const fx=A.tl.fx;
  const f=by('fruta'); if(f){ const nb=svAnCount(A,'bite',t); f.scale.set(1-nb*0.05,0.9-nb*0.05,1-nb*0.05); for(let i=0;i<4;i++){ const b=by('b'+i); if(!b) continue; b.visible=i<nb; if(i<nb){ const nrm=A.bites[i]||svV(Math.sin(i*1.7)*0.4,0.35,0.85).normalize(); b.position.copy(nrm).multiplyScalar(0.0285*(1-nb*0.05)); b.quaternion.setFromUnitVectors(svV(0,0,1),nrm); } } }
  const bar=by('bar'); if(bar){ const nb=svAnCount(A,'bite',t); bar.scale.y=Math.max(0.3,1-nb*0.28); const wt=by('wt'); if(wt) wt.visible=svAnCount(A,'tear',t)===0; }
  const pp=by('papel'); if(pp) pp.visible=svAnCount(A,'tear',t)>0&&svAnCount(A,'papel_off',t)===0;
  const ck=by('ck'); if(ck){ const nck=svAnCount(A,'ck',t), nb=svAnCount(A,'bite',t); const inCk=nb-(nck-1)*2; ck.visible=nck>0&&inCk<2; const s=inCk<=0?1:0.6; ck.scale.set(s,1,s); }
  const top=by('top'); if(top) top.visible=t<0.3;
  const food=by('food'); if(food) food.visible=svAnLastEv(A,'food',t,0)===1;
  const w=by('w'); if(w){ let fl=A.fill0; if(fx.drink) fl=A.fill0*(1-clamp((t-fx.drink[0])/Math.max(0.1,fx.drink[1]-fx.drink[0]),0,1)); if(fx.fill) fl=clamp((t-fx.fill[0])/Math.max(0.1,fx.fill[1]-fx.fill[0]),0,1); w.visible=fl>0.01; w.scale.y=Math.max(0.01,fl); }
  const cap=by('cap'); if(cap) cap.visible=A.kind==='pilhas'?(svAnCount(A,'cap',t)===0||svAnCount(A,'cap_on',t)>0):svAnCount(A,'cap',t)===0;
  const tp=by('tampa'); if(tp) tp.visible=A.kind==='pilhas'?(svAnCount(A,'cap',t)>0&&svAnCount(A,'cap_on',t)===0):(svAnCount(A,'cap',t)>0&&svAnCount(A,A.kind==='remedio'?'cap_off':'tampa_off',t)===0);
  const tab=by('tab'), hole=by('hole'); if(tab){ const op=svAnCount(A,'tab',t)>0; tab.rotation.x=op?-1.1:0; if(hole) hole.visible=op; }
  const st=by('st'); if(st) st.visible=svAnCount(A,'st',t)>0; const cn=by('canudo'); if(cn) cn.visible=svAnCount(A,'st',t)===0;
  const box=by('box'); if(box){ const k=svAnCount(A,'crumple',t)>0?0.72:1; box.scale.set(k,1,1); }
  const pl=by('pilulas'); if(pl) pl.visible=svAnLastEv(A,'pills',t,0)===1;
  const rl=by('rolo'); if(rl&&A.kind==='kit') rl.visible=svAnLastEv(A,'roll',t,0)===1; const rl2=by('rl'); if(rl2&&fx.wrap){ const k=1-0.35*clamp((t-fx.wrap[0])/(fx.wrap[1]-fx.wrap[0]),0,1); rl2.scale.set(k,1,k); }
  if(A.kind==='enfaixar'&&rl2) rl2.parent.visible=svAnLastEv(A,'roll',t,1)===1;
  const wr=by('wrap'); if(wr&&fx.wrap){ const k=clamp((t-fx.wrap[0])/(fx.wrap[1]-fx.wrap[0]),0,1); wr.visible=k>0.02; wr.scale.set(1,Math.max(0.02,k),1); wr.position.y=0.0425*(1-k); }
  const kb=by('kitbox'); if(kb) kb.visible=svAnLastEv(A,'kitbox',t,1)===1; const lid=by('lid'); if(lid) lid.rotation.x=-1.9*smooth(clamp((t-0.42)/0.28,0,1));
  const dq=by('dq'); if(dq&&fx.qh){ let shake=0; for(let i=0;i<6;i++){ const m=by('q'+i); if(!m) continue; const th=fx.qh[i]; const dt=th==null?-1:t-th;
      if(dt<0){ m.visible=true; m.position.copy(m.userData.p0); m.rotation.x=0; m.rotation.z=0; } else { m.visible=dt<0.55; const a=i*2.39+1; m.position.set(m.userData.p0.x+Math.cos(a)*dt*0.32,m.userData.p0.y+dt*0.5-dt*dt*2.6,m.userData.p0.z+Math.sin(a)*dt*0.22); m.rotation.x=dt*14; m.rotation.z=dt*9; } }
    for(const th of fx.qh){ if(th!=null&&t>=th&&t<th+0.12) shake=1-(t-th)/0.12; } dq.position.set(Math.sin(t*90)*0.0025*shake,-0.003*shake,0); const qp=by('qp'); if(qp) qp.visible=fx.qh[5]==null||t<fx.qh[5]; }
  const ph=by('pilhas'); if(ph) ph.visible=svAnLastEv(A,'pilhas',t,0)===1; const ln=by('lens'); if(ln){ const on=svAnCount(A,'lens',t)>0; ln.material.color.setHex(on?0xfff4c8:0x4a4a40); } }

/* ---------------- primeira pessoa: aplica a pose nas mãos do viewmodel ---------------- */
function svAnApply(h,p){ if(!p){ h.visible=false; return; } h.visible=true; h.position.copy(p.p); h.quaternion.copy(p.q); const U=h.userData, sx=U.sx||1;
  for(let i=0;i<4;i++){ const c=p.c[i]; for(let k=0;k<3;k++) U.fingers[i][k].rotation.x=-c*[1,0.92,0.72][k]; if(U.fingers[i].root) U.fingers[i].root.rotation.z=(i-1.5)*p.sp*0.5*sx; }
  if(U.thumb){ U.thumb.rotation.set(-0.7-p.th*0.5,0,0.75*sx*(1-p.th*0.45)); if(U.thumbSegs&&U.thumbSegs[1]) U.thumbSegs[1].rotation.x=-0.5-p.th*0.6; } }
function svAnFP(dt){ const A=SVAN.A; if(!A||HQS.q!==A.q||!HFX.g){ HFX.on=false; if(HFX.g) HFX.g.visible=false; try{ hqProp('R',null); hqProp('L',null); }catch(e){} return; }
  if(P.down||G.state!=='playing'){ svAnEnd(); return; } const t=A.t; HFX.t=t; HFX.dur=A.T; HFX.g.visible=true; HFX.light.intensity=0; for(const q of HFX.parts){ if(q.life>0){ q.life=0; q.s.visible=false; } }
  const {R,L}=HFX.hands; let pr=svAnKAt(A.tl.R,t); const pl=svAnKAt(A.tl.L,t); const O=A.tl.fx.orb;
  if(O&&t>O.o0-0.15&&t<O.o1+0.15){ const k=smooth(clamp((t-(O.o0-0.15))/0.15,0,1))*(1-smooth(clamp((t-O.o1)/0.15,0,1))); const ph=(t-O.o0)/O.per*Math.PI*2; if(k>0) pr=svAnLerpK(pr,O.orb(ph),k); svAnStrip(A,pr,pl,k,ph); } else if(A.strip) A.strip.visible=false;
  svAnApply(R,pr); svAnApply(L,pl);
  /* balanço ao andar e respiração */ const mv=Math.min(1,P.moveAmt||0), b=P.bobT||0; HFX.g.position.set(Math.cos(b)*0.008*mv,-Math.abs(Math.sin(b))*0.01*mv+Math.sin(G.t*1.7)*0.0012,0); HFX.g.rotation.set(0,0,Math.sin(b)*0.012*mv);
  for(const g of [HQS.prop.R,HQS.prop.L]) if(g) svAnState(g,A,t,true);
  HFX.down=smooth(clamp(t/0.25,0,1))*(1-smooth(clamp((t-(A.T-0.3))/0.3,0,1))); }
/* a tira da bandagem: do rolo até o pulso */
function svAnStrip(A,pr,pl,k,ph){ if(!SVAN.strip){ const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),svAnM(0xeee6d4,{shininess:6})); m.frustumCulled=false; HFX.g.add(m); SVAN.strip=m; } A.strip=SVAN.strip;
  const s=A.strip; s.material=svAnM(A.id==='bandagem_s'?0xb8ad94:0xeee6d4,{shininess:6}); if(!pr||!pl||k<0.3||svAnLastEv(A,'roll',A.t,1)!==1){ s.visible=false; return; } const a=pr.p.clone().add(svV(0,0.015,-0.031).applyQuaternion(pr.q)), Ay=svV(0,1,0).applyQuaternion(pl.q), b=pl.p.clone().addScaledVector(Ay,-0.05);
  const rad=a.clone().sub(b); rad.addScaledVector(Ay,-rad.dot(Ay)).normalize(); b.addScaledVector(rad,0.038); const d=a.clone().sub(b), len=d.length(); s.visible=len>0.005; s.position.copy(a).add(b).multiplyScalar(0.5);
  s.quaternion.setFromUnitVectors(svV(0,1,0),d.normalize()); s.scale.set(0.022,len,0.0015); }
{ const f0=hfxFrame; hfxFrame=function(dt){ if(HFX.on&&HQS.q&&HQS.q.svu) return svAnFP(dt); return f0.apply(this,arguments); }; }
{ const hb=svHandBob; svHandBob=function(dt){ if(HFX.on&&HQS.q&&HQS.q.svu) return; return hb.apply(this,arguments); }; }
/* câmera: inclina para trás ao beber, olha para baixo ao enfaixar/encher, balança na mordida (só na primeira pessoa) */
{ const vc=v9Cam; v9Cam=function(dt){ const r=vc.apply(this,arguments); try{ if(CUR==='surv'&&G.state==='playing'&&Math.abs(SVAN.camP)>0.0005&&!(typeof tpsLive==='function'&&tpsLive())&&!(typeof V9CAM!=='undefined'&&V9CAM.fn)) camera.rotation.x+=SVAN.camP*(SVAN.camP>0&&SVAN.A&&(SVAN.A.kind==='enfaixar'||SVAN.A.kind==='kit'||SVAN.A.kind==='encher'||SVAN.A.kind==='mexer'||SVAN.A.kind==='quebrar'||SVAN.A.kind==='pilhas')?-1:1); }catch(e){} return r; }; }
/* os sons padrão do 84 (gole genérico / tique) dão lugar aos da animação */
{ const us=svUseStart; svUseStart=function(it){ const k=svAnKind(it); if(!k) return us.apply(this,arguments); const g0=Snd.gulp, u0=Snd.ui; Snd.gulp=function(){}; Snd.ui=function(n){ if(n==='tick') return; return u0.apply(this,arguments); };
    try{ return us.apply(this,arguments); } finally{ Snd.gulp=g0; Snd.ui=u0; } }; }
v9On('reset',()=>{ if(SVAN.A) svAnEnd(); SVAN.camP=0; });

/* ---------------- barra do ato na tela (o inventário fechou, ou o uso começou pela roda/menu) ---------------- */
v9Css(`#svuse{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:58;width:min(320px,80vw);padding:8px 12px 10px;background:rgba(10,10,12,.74);border:1px solid rgba(255,255,255,.12);border-radius:3px;font:13px "Special Elite",monospace;color:#e8e2d4;pointer-events:none;opacity:0;transition:opacity .18s}
#svuse.sv-on{opacity:1}#svuse .sv-ut{display:flex;align-items:center;gap:8px;margin-bottom:6px}#svuse .sv-ui{width:28px;height:28px;flex:0 0 28px;position:relative}#svuse .sv-ui svg,#svuse .sv-ui img{width:28px;height:28px;display:block}
#svuse .sv-up{margin-left:auto;color:#a8a090;font-size:11px}#svuse .sv-ub{height:7px;background:#0e0c0a;border:1px solid #3a3226;overflow:hidden}#svuse .sv-ub i{display:block;height:100%;width:0;background:linear-gradient(90deg,#a8822e,#e0b450)}
#svuse.sv-ok .sv-ub i{background:#6ab04a}body.svpanel #svuse{opacity:0!important}`);
const SVUH={el:null,it:null,okT:0};
v9On('always',dt=>{ const on=CUR==='surv'&&G.state==='playing'&&!!SVU.it&&!SVI.open&&!(typeof SVCR!=='undefined'&&SVCR.open);
  if(!SVUH.el){ if(!on) return; const el=v9El('div',''); el.id='svuse'; el.innerHTML='<div class="sv-ut"><div class="sv-ui"></div><b class="sv-ul"></b><span class="sv-up"></span></div><div class="sv-ub"><i></i></div>'; document.body.appendChild(el); SVUH.el=el; }
  const el=SVUH.el; if(on){ if(SVUH.it!==SVU.it){ SVUH.it=SVU.it; el.classList.remove('sv-ok'); const id=SVU.it.id; let ic=''; try{ ic=svIcon(id[0]==='_'?{id:'martelo',q:1}:SVU.it); }catch(e){} el.querySelector('.sv-ui').innerHTML=ic; el.querySelector('.sv-ul').textContent=SVU.label||'Usando'; }
    const k=clamp(SVU.t/Math.max(0.01,SVU.dur),0,1); el.querySelector('.sv-ub i').style.width=(k*100).toFixed(1)+'%'; el.querySelector('.sv-up').textContent=Math.max(0,SVU.dur-SVU.t).toFixed(1).replace('.',',')+' s'; el.classList.add('sv-on'); SVUH.okT=0.45; }
  else if(SVUH.it){ const done=(SVU.t||0)>=(SVU.dur||1)-0.02; SVUH.it=null; if(done&&CUR==='surv'&&G.state==='playing'){ el.classList.add('sv-ok'); el.querySelector('.sv-ub i').style.width='100%'; el.querySelector('.sv-up').textContent='pronto'; } else SVUH.okT=0; }
  else if(SVUH.okT>0){ SVUH.okT-=dt||0.016; if(SVUH.okT<=0||G.state!=='playing') el.classList.remove('sv-on'); } else if(el.classList.contains('sv-on')) el.classList.remove('sv-on'); });

/* ---------------- o Sargento do inventário faz o mesmo gesto ---------------- */
const SVAI={B:null,rest:null,props:{},w:0,dirty:false,sign:{},yaw:0,lt:0};
function svAiBones(){ if(SVAI.B) return SVAI.B; if(!SVCH.model) return null; let sm=null; SVCH.model.traverse(o=>{ if(o.isSkinnedMesh&&!sm) sm=o; }); if(!sm) return null; const B={};
  for(const b of sm.skeleton.bones) B[b.name.replace(/^mixamorig:?/,'')]=b; if(!B.RightArm||!B.LeftArm||!B.Head) return null; SVAI.B=B; SVAI.rest=new Map(); for(const b of sm.skeleton.bones) SVAI.rest.set(b,b.quaternion.clone()); return B; }
const _sai=[0,1,2,3,4,5].map(()=>new THREE.Vector3()), _saq=[0,1,2].map(()=>new THREE.Quaternion());
function svAiW(o,v){ return v.setFromMatrixPosition(o.matrixWorld); }
function svAiAim(b,child,T){ b.updateMatrixWorld(true); const p=svAiW(b,new THREE.Vector3()), c=svAiW(child,new THREE.Vector3()); const d=c.sub(p).normalize(), t=T.clone().sub(p).normalize(); if(d.dot(t)>0.99999) return;
  const q=new THREE.Quaternion().setFromUnitVectors(d,t), bw=b.getWorldQuaternion(new THREE.Quaternion()), pw=b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pw.invert().multiply(q.multiply(bw))); b.updateMatrixWorld(true); }
function svAiIK(side,T,pole){ const B=SVAI.B, a=B[side+'Arm'], f=B[side+'ForeArm'], h=B[side+'Hand']; if(!a||!f||!h) return; const S=svAiW(a,new THREE.Vector3()), E=svAiW(f,new THREE.Vector3()), H=svAiW(h,new THREE.Vector3());
  const l1=S.distanceTo(E), l2=E.distanceTo(H), d=T.clone().sub(S); const L=clamp(d.length(),Math.abs(l1-l2)+1e-3,(l1+l2)*0.998); d.normalize();
  const ax=(l1*l1-l2*l2+L*L)/(2*L), hh=Math.sqrt(Math.max(0,l1*l1-ax*ax)); const pd=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(); svAiAim(a,f,S.clone().addScaledVector(d,ax).addScaledVector(pd,hh)); svAiAim(f,h,S.clone().addScaledVector(d,L)); }
/* dedos fechando na direção do polegar (o sinal é descoberto uma vez por mão) */
function svAiCurl(side,k){ const B=SVAI.B, h=B[side+'Hand']; if(!h||k<0.01) return; const ix=B[side+'HandIndex1'], pk=B[side+'HandPinky1'], th=B[side+'HandThumb2']; if(!ix||!pk||!th) return;
  const across=svAiW(pk,new THREE.Vector3()).sub(svAiW(ix,new THREE.Vector3())).normalize(); if(SVAI.sign[side]==null){ const tip=B[side+'HandMiddle4']||B[side+'HandMiddle3']; const m1=B[side+'HandMiddle1']; if(!tip||!m1){ SVAI.sign[side]=1; } else { const t0=svAiW(tip,new THREE.Vector3()).distanceTo(svAiW(th,new THREE.Vector3())); const r0=m1.quaternion.clone(); m1.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(svAiLocalAxis(m1,across),0.6)); m1.updateMatrixWorld(true); const t1=svAiW(tip,new THREE.Vector3()).distanceTo(svAiW(th,new THREE.Vector3())); m1.quaternion.copy(r0); m1.updateMatrixWorld(true); SVAI.sign[side]=t1<t0?1:-1; } }
  for(const f of ['Index','Middle','Ring','Pinky']) for(let s=1;s<=3;s++){ const b=B[side+'Hand'+f+s]; if(!b) continue; b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(svAiLocalAxis(b,across),SVAI.sign[side]*k*(s===1?0.9:1.1))); b.updateMatrixWorld(true); } }
function svAiLocalAxis(b,wAxis){ const pw=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); return wAxis.clone().applyQuaternion(pw).normalize(); }
function svAiRot(b,axis,ang){ if(!b||Math.abs(ang)<1e-4) return; b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(svAiLocalAxis(b,axis),ang)); b.updateMatrixWorld(true); }
function svAiProp(side,id){ const k=side+id; if(SVAI.props[k]!==undefined) return SVAI.props[k]; const mo=svAnMainObj(id,side); if(!mo){ SVAI.props[k]=null; return null; } const g=new THREE.Group(); g.add(mo.o); g.scale.setScalar(1.55); g.visible=false; g.traverse(o=>{ o.frustumCulled=false; }); SVCH.scene.add(g); SVAI.props[k]={g,mt:mo.mt}; return SVAI.props[k]; }
function svAiTick(){ const A=SVAN.A, B=svAiBones(); if(!B) return; const want=A&&SVI.open?1:0; const now=performance.now(), dt=Math.min(0.1,(now-(SVAI.lt||now))/1000)||0.016; SVAI.lt=now; SVAI.w=lerp(SVAI.w,want,Math.min(1,dt*7)); if(want&&SVAI.w<0.02) SVAI.w=0.02;
  for(const k in SVAI.props){ const p=SVAI.props[k]; if(p) p.g.visible=false; } if(SVAI.w<0.005&&!want){ if(SVAI.dirty){ for(const [b,q] of SVAI.rest) b.quaternion.copy(q); SVAI.dirty=false; } return; }
  SVAI.dirty=true; for(const [b,q] of SVAI.rest) b.quaternion.copy(q);
  const g=SVCH.model; if(A) g.rotation.y=lerp(g.rotation.y,0.42,SVAI.w); g.updateMatrixWorld(true); if(!A) return;
  const t=A.t, S=A.tl.S, ch=n=>svAnSAt(S,t,n), h=ch('h'), m=ch('m'), l=ch('l'), tilt=ch('tilt'), w=ch('w'), o=ch('o');
  const W=n=>svAiW(B[n],new THREE.Vector3()); const sp=W('Spine2'), hd=W('Head'), top=B.HeadTop_End?W('HeadTop_End'):hd.clone().add(svV(0,0.2,0)), up=svV(0,1,0), side=W('RightArm').sub(W('LeftArm')).normalize(), fw=new THREE.Vector3().crossVectors(up,side).normalize();
  const hh=top.distanceTo(hd), mouth=hd.clone().addScaledVector(up,hh*0.32).addScaledVector(fw,hh*0.5);
  /* poses de cada osso, mais tarde misturadas com o repouso pelo peso */ const keep=new Map(); const save=(...bs)=>{ for(const n of bs){ const b=B[n]; if(b) keep.set(b,b.quaternion.clone()); } };
  const wHead=Math.max(tilt,w,l*0.6,m*0.5); if(wHead>0.01){ svAiRot(B.Spine2,side,0.12*w+0.04*l-0.08*tilt); svAiRot(B.Neck,side,0.22*w+0.12*l+0.06*m-0.3*tilt); svAiRot(B.Head,side,0.18*w+0.1*l+0.05*m-0.22*tilt); }
  save('Spine2','Neck','Head'); g.updateMatrixWorld(true);
  const wL=Math.max(l,o,w); if(wL>0.01){ let T=sp.clone().addScaledVector(fw,0.3).addScaledVector(side,-0.08).addScaledVector(up,-0.2), pole=side.clone().multiplyScalar(-0.6).addScaledVector(up,-1);
    if(o>0) T.lerp(sp.clone().addScaledVector(fw,0.3).addScaledVector(side,0.05).addScaledVector(up,-0.14),o); if(w>0) T.lerp(sp.clone().addScaledVector(fw,0.34).addScaledVector(side,-0.07).addScaledVector(up,-0.26),w);
    svAiIK('Left',T,pole); svAiCurl('Left',0.7); }
  save('LeftArm','LeftForeArm','LeftHand','LeftHandIndex1','LeftHandIndex2','LeftHandIndex3','LeftHandMiddle1','LeftHandMiddle2','LeftHandMiddle3','LeftHandRing1','LeftHandRing2','LeftHandRing3','LeftHandPinky1','LeftHandPinky2','LeftHandPinky3'); g.updateMatrixWorld(true);
  const wR=Math.max(h,m,tilt,w,o); if(wR>0.01){ let T=sp.clone().addScaledVector(fw,0.3).addScaledVector(side,0.1).addScaledVector(up,-0.1), pole=side.clone().multiplyScalar(0.6).addScaledVector(up,-1);
    T.lerp(mouth.clone().addScaledVector(fw,0.09).addScaledVector(side,0.02).addScaledVector(up,-0.03),m); if(tilt>0){ T.lerp(mouth.clone().addScaledVector(fw,0.12).addScaledVector(side,0.03),tilt); pole.lerp(side.clone().addScaledVector(up,0.4),tilt*0.8); }
    if(w>0) T.lerp(sp.clone().addScaledVector(fw,0.34).addScaledVector(side,0.06).addScaledVector(up,-0.22+Math.max(0,Math.sin(t*15))*0.04*w),w);
    if(o>0){ const lh=W('LeftHand'), lf=W('LeftForeArm'), ax=lh.clone().sub(lf).normalize(), mid=lf.lerp(lh,0.8); const u=up.clone().addScaledVector(ax,-up.dot(ax)).normalize(), v=new THREE.Vector3().crossVectors(ax,u), ph=t/0.52*Math.PI*2;
      T.lerp(mid.addScaledVector(u,Math.cos(ph)*0.1).addScaledVector(v,Math.sin(ph)*0.1),o); }
    svAiIK('Right',T,pole); svAiCurl('Right',0.8); }
  save('RightArm','RightForeArm','RightHand','RightHandIndex1','RightHandIndex2','RightHandIndex3','RightHandMiddle1','RightHandMiddle2','RightHandMiddle3','RightHandRing1','RightHandRing2','RightHandRing3','RightHandPinky1','RightHandPinky2','RightHandPinky3');
  /* mistura com o repouso */ const k=SVAI.w; for(const [b,q] of SVAI.rest){ const p=keep.get(b); b.quaternion.copy(q); if(p) b.quaternion.slerp(p,k); } g.updateMatrixWorld(true);
  /* objetos na mão (entre o polegar e os dedos) */
  const hand=(sd,wt)=>{ const pr=svAiProp(sd==='Right'?'R':'L',A.id); if(!pr||wt*k<0.25) return; const hb=B[sd+'Hand'], mb=B[sd+'HandMiddle1'], tb=B[sd+'HandThumb2']; if(!hb||!mb||!tb) return; const p0=W(sd+'Hand'), p1=svAiW(mb,new THREE.Vector3()), pt=svAiW(tb,new THREE.Vector3());
    pr.g.position.copy(p0).lerp(p1,0.75).lerp(pt,0.35); const dir=p1.clone().sub(p0).normalize(); let U=pr.mt==='palm'?up.clone():pr.mt==='grip'?up.clone().lerp(dir,0.15).normalize():dir.clone();
    if(sd==='Right'&&tilt>0.05&&(A.kind==='garrafa'||A.kind==='latinha')){ U.lerp(mouth.clone().sub(pr.g.position).normalize(),tilt).normalize(); } pr.g.quaternion.setFromUnitVectors(svV(0,1,0),U); pr.g.visible=true; svAnState(pr.g,A,t,false); };
  hand('Right',wR); hand('Left',wL); }
{ const cv=svCharView; svCharView=function(on){ const r=cv.apply(this,arguments); try{ if(SVCH.r&&!SVCH.r._svan){ SVCH.r._svan=1; const r0=SVCH.r.render.bind(SVCH.r); SVCH.r.render=function(s,c){ try{ svAiTick(); }catch(e){ if(!SVAI.err){ SVAI.err=1; console.warn('[Bunker] animação do Sargento',e); } } return r0(s,c); }; } }catch(e){} return r; }; }

/* ---------------- terceira pessoa e parceiros do cooperativo ---------------- */
v9On('frame',()=>{ if(CUR==='surv'&&NET.mode&&SVAN.code) V9NX|=(SVAN.code&15)<<2; });
function svAnAvatar(rp,dt){ if(CUR!=='surv'||!rp||!rp.parts) return; const mine=typeof TPS!=='undefined'&&rp===TPS.rp&&rp.peer==='_tps'; let code=mine?SVAN.code:(((rp.v9x|0)>>2)&15); if(code>=SVAKC.length&&code!==15) code=0;   /* 14 = chute (AD), 15 = desmontar */
  rp.svAk=lerp(rp.svAk||0,code?1:0,1-Math.exp(-dt*8)); if(code) rp.svAc=code; const k=rp.svAk;
  if(k<0.01){ if(rp._svGun!=null){ if(rp.gunH) rp.gunH.visible=rp._svGun; rp._svGun=null; } return; } if(rp._svGun==null&&rp.gunH) rp._svGun=rp.gunH.visible; if(rp.gunH) rp.gunH.visible=!!rp._svGun&&k<0.25;
  const kind=rp.svAc===15?'quebrar':SVAKC[rp.svAc]||'fruta', P2=rp.parts, t=(rp.animT||0), cyc=Math.max(0,Math.sin(t*2.4)); const aR=P2.armR, aL=P2.armL, fR=aR&&aR.userData.fo, fL=aL&&aL.userData.fo;
  let r=[-0.55,0,-0.3], rf=-2.1+cyc*0.35, l=null, lf=0, hd=0;
  if(kind==='garrafa'||kind==='latinha'||kind==='caixinha'){ r=[-1.25,0,-0.45]; rf=-1.75; hd=-0.3; }
  else if(kind==='lata'){ r=[-0.5-cyc*0.25,0,-0.35]; rf=-1.8-cyc*0.5; l=[-0.85,0,0.35]; lf=-1.3; hd=0.15; }
  else if(kind==='pacote'||kind==='remedio'){ l=[-0.85,0,0.3]; lf=-1.25; hd=0.1; }
  else if(kind==='enfaixar'||kind==='kit'){ l=[-1.0,0,0.75]; lf=-1.2; r=[-0.9+Math.sin(t*12)*0.15,0,-0.55+Math.cos(t*12)*0.15]; rf=-1.3; hd=0.35; }
  else if(kind==='pilhas'||kind==='mexer'||kind==='encher'){ l=[-0.95,0,0.3]; lf=-1.0; r=[-0.95+Math.max(0,Math.sin(t*14))*0.2,0,-0.3]; rf=-1.0; hd=0.4; }
  else if(kind==='quebrar'){ const sw=Math.max(0,Math.sin(t*8)); l=[-0.9,0,0.3]; lf=-1.05; r=[-1.55+Math.pow(sw,3)*0.95,0,-0.35]; rf=-1.2+sw*0.5; hd=0.45; }
  if(aR){ aR.rotation.x=lerp(aR.rotation.x,r[0],k); aR.rotation.z=lerp(aR.rotation.z,r[2],k); } if(fR) fR.rotation.x=lerp(fR.rotation.x,rf,k);
  if(l&&aL){ aL.rotation.x=lerp(aL.rotation.x,l[0],k); aL.rotation.z=lerp(aL.rotation.z,l[2],k); if(fL) fL.rotation.x=lerp(fL.rotation.x,lf,k); } if(P2.head) P2.head.rotation.x+=hd*k; }
{ const a0=animAvatar; animAvatar=function(rp,dt){ const r=a0.apply(this,arguments); try{ svAnAvatar(rp,dt||0.016); }catch(e){} return r; }; }

/* ---------------- console ---------------- */
CMDS.sv_anim={d:'sv_anim <item> [segundos] · mostra a animação de usar o item sem gastar (ids: '+Object.keys(SVAK).filter(k=>k[0]!=='_').join(', ')+', _craft, _des)',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  const id=String(a[0]||'maca'), k=SVAK[id]; if(!k){ cprint('ids: '+Object.keys(SVAK).join(', '),'err'); return; } const d=parseFloat(a[1])||((SVIT[id]&&SVIT[id].use&&SVIT[id].use.t)||2.5); if(SVAN.A) svAnEnd(); svAnStart({id,q:1},k,Math.max(0.8,d),true); cprint('animação: '+id+' ('+k+', '+d+' s)'); }};
