/* ================= v9 · SOBREVIVÊNCIA · GRAMA DE CAMPO (referência: grama do vídeo do Instagram) =================
   O que a referência faz e o que foi refeito aqui, com código nosso:
   · sem máscara de transparência: cada folha é geometria de verdade (7 vértices, 5 triângulos, afina até a ponta)
   · todo o trabalho no shader de VÉRTICE (roda por vértice, não por pixel): posição, altura, cor, vento e luz.
     O pixel só recebe a cor pronta (Lambert com luz por vértice) e a sombra do sol
   · normal das folhas = normal do terreno (para cima): o campo inteiro acende igual ao chão, sem folha preta de costas
   · base escura (oclusão), ponta clara e amarelada, manchas grandes de tom pelo mapa e variação por folha
   · rajadas de vento que andam pelo campo em ondas + tremor fino; o jogador abre a grama ao passar
   Como roda rápido: um "ladrilho" de 8×8 m com N folhas é desenhado várias vezes (InstancedMesh, 1 chamada de desenho por LOD).
   Uma textura de máscara (1 texel por célula do mapa) diz onde há grama, a altura e o quanto está seca; folha fora da
   máscara vira triângulo vazio. Longe, sobra 1/4 das folhas (as mesmas do ladrilho perto, por isso não "estala") e elas
   engrossam para cobrir. Cada ladrilho gira 90°/espelha pela posição (não repete). Densidade, distância e sombra seguem a
   opção Grama da tela Vídeo (`gGrass` do AI) e a sombra (`gShadow`). Os tufos antigos de cartão continuam como reserva
   quando a grama está desligada (Muito baixo). Console: `grama2 [0|1|info|altura x|densidade x]` */
const SVGR={on:false,ok:false,tile:8,mesh:null,mid:null,geo:null,mat:null,tex:null,gk:null,pc:-1,has:null,tx0:0,tz0:0,tw:0,th:0,
  N:0,R:0,near:20,t:0,cards:[],hK:1,dK:1,lvl:-1,sh:null,fr:new THREE.Frustum(),pm:new THREE.Matrix4(),sp:new THREE.Sphere(),m4:new THREE.Matrix4(),err:0};
/* nível → [folhas por ladrilho, raio total, fim da parte densa] */
const SVGR_U=SVGR.U={uGT:{value:0},uGM:{value:null},uGMo:{value:new THREE.Vector4()},uGCam:{value:new THREE.Vector3()},uGPl:{value:new THREE.Vector3(0,-99,0)},
  uGP:{value:new THREE.Vector4(12,20,40,50)},uGWd:{value:new THREE.Vector2(0.8,0.6)},uGK:{value:new THREE.Vector2(1,1)},uGOn:{value:0}};
const SVGR_LV=[null,[1100,30,12],[1900,42,16],[3000,56,20]];
/* tufos antigos de cartão na Sobrevivência: guardados para esconder quando a grama nova liga */
if(typeof vegBuild==='function'){ const f0=vegBuild; vegBuild=function(map,spots,kind){ const n0=VEG.chunks.length, r=f0.apply(this,arguments);
  if(map==='surv'&&(kind==='grass'||kind==='dry')) for(let i=n0;i<VEG.chunks.length;i++){ const m=VEG.chunks[i]; m.userData.svGrCard=1; SVGR.cards.push(m); m.visible=!SVGR.on; }
  return r; }; }

function svGrGeo(N){ /* folhas espalhadas por grade com sorteio (cobre por igual), ordem embaralhada: a ordem decide quem some longe */
  const T=SVGR.tile, side=Math.ceil(Math.sqrt(N)), cell=T/side, B=[];
  for(let i=0;i<side;i++) for(let j=0;j<side;j++) B.push([-T/2+(i+Math.random())*cell,-T/2+(j+Math.random())*cell]);
  for(let i=B.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; const t=B[i]; B[i]=B[j]; B[j]=t; } B.length=N;
  const LV=[0,0.3,0.62,1], pos=new Float32Array(N*7*3), ab=new Float32Array(N*7*4), idx=new (N*7>65535?Uint32Array:Uint16Array)(N*15);
  const shape=[[-.5,0],[.5,0],[-.5,1],[.5,1],[-.5,2],[.5,2],[0,3]];
  for(let b=0;b<N;b++){ const r=Math.random(), o=(b+0.5)/N;
    for(let v=0;v<7;v++){ const k=b*7+v; pos[k*3]=shape[v][0]; pos[k*3+1]=LV[shape[v][1]]; pos[k*3+2]=0; ab[k*4]=B[b][0]; ab[k*4+1]=B[b][1]; ab[k*4+2]=o; ab[k*4+3]=r; }
    const q=b*7, I=[0,1,2, 1,3,2, 2,3,4, 3,5,4, 4,5,6]; for(let t=0;t<15;t++) idx[b*15+t]=q+I[t]; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('aB',new THREE.BufferAttribute(ab,4));
  const nr=new Float32Array(N*7*3); for(let i=0;i<N*7;i++) nr[i*3+1]=1; g.setAttribute('normal',new THREE.BufferAttribute(nr,3));
  const cl=new Float32Array(N*7*3).fill(1); g.setAttribute('color',new THREE.BufferAttribute(cl,3));
  g.setIndex(new THREE.BufferAttribute(idx,1)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0.5,0),T); return g; }

function svGrMat(){ const m=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide});
  const U=SVGR.U;
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U);
    sh.vertexShader=`uniform float uGT; uniform sampler2D uGM; uniform vec4 uGMo; uniform vec3 uGCam; uniform vec3 uGPl; uniform vec4 uGP; uniform vec2 uGWd; uniform vec2 uGK;
attribute vec4 aB;
float grH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float grN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(grH(i),grH(i+vec2(1,0)),f.x),mix(grH(i+vec2(0,1)),grH(i+vec2(1,1)),f.x),f.y); }
`+sh.vertexShader.replace('#include <color_vertex>',`
  mat3 gR=mat3(instanceMatrix); vec3 gTO=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
  mat3 gRT=mat3(gR[0][0],gR[1][0],gR[2][0], gR[0][1],gR[1][1],gR[2][1], gR[0][2],gR[1][2],gR[2][2]);
  vec3 gRoot=gTO+gR*vec3(aB.x,0.0,aB.y);
  vec4 gm=texture2D(uGM,(gRoot.xz-uGMo.xy)*uGMo.zw);
  float gd=distance(gRoot.xz,uGCam.xz);
  float gDen=mix(1.0,0.25,smoothstep(uGP.x,uGP.y,gd));
  float gPres=smoothstep(0.45,0.95,gm.r);
  float gLive=step(aB.z,gDen)*step(aB.w*0.999,gPres);
  float gFar=1.0-smoothstep(uGP.z,uGP.w,gd);
  float h1=grH(gRoot.xz*1.37+aB.w), h2=fract(h1*31.7+aB.w*7.3), h3=fract(h1*93.1+0.17);
  float gPatch=grN(gRoot.xz*0.045+3.1), gPatch2=grN(gRoot.xz*0.21);
  float gHt=gm.g*0.95*uGK.x*(0.55+0.75*h1*h1)*(0.7+0.55*gPatch2)*gLive*gFar*smoothstep(0.45,1.0,gm.r+0.25);
  float gW=(0.026+0.024*h2)*uGK.y*inversesqrt(gDen)*gLive;
  float gA=h3*6.2832; vec2 gRd=vec2(cos(gA),sin(gA));
  vec2 gTc=normalize(gRoot.xz-uGCam.xz+vec2(0.001)); vec2 gCr=vec2(-gTc.y,gTc.x);
  gRd=normalize(mix(gRd,gCr*sign(dot(gRd,gCr)+0.0001),0.45));
  vec2 gLean=vec2(-gRd.y,gRd.x)*(h2-0.5)*0.7+gRd*(h1-0.5)*0.25;
  vec2 gWd=uGWd; float gPh=dot(gRoot.xz,gWd)*0.16-uGT*1.35;
  float gGust=sin(gPh)*0.5+0.5; gGust=gGust*gGust*(0.55+0.45*sin(dot(gRoot.xz,vec2(-gWd.y,gWd.x))*0.05+uGT*0.31));
  float gFl=sin(uGT*5.3+h1*40.0+gRoot.x*0.9)*0.05+sin(uGT*8.1+h2*30.0)*0.025;
  vec2 gOff=gLean+gWd*(0.12+gGust*0.62)+vec2(gFl,gFl*0.6);
  vec2 gPd=gRoot.xz-uGPl.xz; float gPl=(1.0-smoothstep(0.15,1.05,length(gPd)))*step(abs(gRoot.y-uGPl.y),1.2);
  gOff+=normalize(gPd+vec2(0.0001))*gPl*1.25;
  float gT=position.y, gT2=gT*gT;
  float gLen=length(gOff); float gYk=1.0/sqrt(1.0+gLen*gLen*gT2*0.9);
  vec3 gP=gRoot+vec3(gRd.x,0.0,gRd.y)*position.x*gW*(1.0-pow(gT,1.5)*0.92)+vec3(gOff.x*gT2*gHt,gHt*gT*gYk,gOff.y*gT2*gHt);
  vec3 gNw=normalize(vec3(gOff.x*0.25,1.0,gOff.y*0.25));
  vec3 gCol=mix(vec3(0.09,0.21,0.04),vec3(0.25,0.31,0.075),clamp(gPatch*1.3-0.25+gm.b*0.5,0.0,1.0));
  gCol=mix(gCol,vec3(0.40,0.33,0.15),gm.b*0.55*h2);
  gCol*=0.82+0.36*h1;
  gCol*=mix(0.30,1.0,pow(gT,0.8));
  gCol+=vec3(0.09,0.09,0.015)*smoothstep(0.65,1.0,gT)*(0.6+0.4*gGust);
  #ifdef USE_COLOR
  vColor=gCol;
  #endif`).replace('#include <beginnormal_vertex>',`vec3 objectNormal=gRT*gNw;
  #ifdef USE_TANGENT
  vec3 objectTangent=vec3(tangent.xyz);
  #endif`).replace('#include <begin_vertex>',`vec3 transformed=gRT*(gP-gTO);`);
    /* os dois lados das folhas acendem como a frente (a normal é a do chão) */
    sh.fragmentShader=sh.fragmentShader.replace(/\?\s*vIndirectFront\s*:\s*vIndirectBack/g,'? vIndirectFront : vIndirectFront').replace(/\?\s*vLightFront\s*:\s*vLightBack/g,'? vLightFront : vLightFront'); };
  m.customProgramCacheKey=()=>'svgr1'; return m; }

/* máscara: r = tem grama, g = altura, b = seca; 1 texel por célula da Sobrevivência */
function svGrMask(){ const W=SV.CW, H=SV.CH, d=SVGR.texD&&SVGR.texD.length===W*H*4?SVGR.texD:(SVGR.texD=new Uint8Array(W*H*4));
  const R=svRng((SV.seed*7919+5)>>>0), sk=SV.SK, gk=SV.GK, bad=new Set([SVS.wall,SVS.win,SVS.car,SVS.pump,SVS.water].filter(x=>x!=null));
  for(let v=0;v<H;v++) for(let u=0;u<W;u++){ const k=v*W+u, g=gk[k], o=k*4; let r=0,h=0,b=0;
    if(!bad.has(sk[k])){ if(g===SVG.grass){ r=255; h=150+R()*60; b=40+R()*70; } else if(g===SVG.park){ r=255; h=105+R()*40; b=10+R()*40; } else if(g===SVG.forest){ r=255; h=170+R()*70; b=90+R()*90; } }
    d[o]=r; d[o+1]=h; d[o+2]=b; d[o+3]=255; }
  try{ for(const p of SVBM.pieces){ const u=p.gx-SV.OX, v=p.gz; if(u>=0&&v>=0&&u<W&&v<H) d[(v*W+u)*4]=0; } }catch(e){}
  if(!SVGR.tex||SVGR.tex.image.width!==W){ if(SVGR.tex) SVGR.tex.dispose(); SVGR.tex=new THREE.DataTexture(d,W,H,THREE.RGBAFormat); SVGR.tex.magFilter=THREE.LinearFilter; SVGR.tex.minFilter=THREE.LinearFilter; SVGR.tex.generateMipmaps=false; SVGR.U.uGM.value=SVGR.tex; }
  SVGR.tex.needsUpdate=true;
  const x0=SV.OX*S, z0=0; if(SVGR.U) SVGR.U.uGMo.value.set(x0,z0,1/(W*S),1/(H*S));
  /* ladrilhos com alguma grama (para pular os vazios sem perguntar ao shader) */
  const T=SVGR.tile; SVGR.tx0=Math.floor(x0/T); SVGR.tz0=0; SVGR.tw=Math.ceil(W*S/T)+1; SVGR.th=Math.ceil(H*S/T)+1; const has=SVGR.has=new Uint8Array(SVGR.tw*SVGR.th);
  for(let v=0;v<H;v++) for(let u=0;u<W;u++) if(d[(v*W+u)*4]){ const x=(u+SV.OX)*S, z=v*S; for(const [dx,dz] of [[-1,-1],[S+1,-1],[-1,S+1],[S+1,S+1]]){ const i=Math.floor((x+dx)/T)-SVGR.tx0, j=Math.floor((z+dz)/T)-SVGR.tz0; if(i>=0&&j>=0&&i<SVGR.tw&&j<SVGR.th) has[j*SVGR.tw+i]=1; } }
  SVGR.gk=gk; SVGR.pc=SVBM.pieces.length; }

function svGrLevel(){ return (typeof CFG==='undefined'||CFG.potato||!CFG.grass)?0:Math.max(0,Math.min(3,CFG.gGrass==null?3:CFG.gGrass)); }
function svGrBuild(lv){ const L=SVGR_LV[lv]; SVGR.N=L[0]; SVGR.R=L[1]; SVGR.near=L[2];
  if(SVGR.mesh){ SVGR.mesh.parent&&SVGR.mesh.parent.remove(SVGR.mesh); SVGR.mid.parent&&SVGR.mid.parent.remove(SVGR.mid); SVGR.geo.dispose(); SVGR.geoM.dispose(); }
  if(!SVGR.mat) SVGR.mat=svGrMat();
  SVGR.geo=svGrGeo(SVGR.N); const gm=SVGR.geoM=new THREE.BufferGeometry(); for(const k in SVGR.geo.attributes) gm.setAttribute(k,SVGR.geo.attributes[k]); gm.setIndex(SVGR.geo.index); gm.setDrawRange(0,Math.ceil(SVGR.N/4)*15); gm.boundingSphere=SVGR.geo.boundingSphere;
  const T=SVGR.tile, span=Math.ceil(SVGR.R/T)*2+3, cap=span*span;
  const mk=(g)=>{ const m=new THREE.InstancedMesh(g,SVGR.mat,cap); m.frustumCulled=false; m.castShadow=false; m.count=0; m.userData.svgr=1; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); MAPG.surv.add(m); return m; };
  SVGR.mesh=mk(SVGR.geo); SVGR.mid=mk(gm); SVGR.lvl=lv;
  const P=SVGR.U.uGP.value; P.set(SVGR.near-5,SVGR.near+1,SVGR.R*0.78,SVGR.R); svGrShadow(); }
function svGrShadow(){ const on=(CFG.gShadow||0)>=2; if(SVGR.sh===on) return; SVGR.sh=on; for(const m of [SVGR.mesh,SVGR.mid]) if(m) m.receiveShadow=on; if(SVGR.mat) SVGR.mat.needsUpdate=true; }
function svGrSetOn(on){ SVGR.on=on; SVGR.U.uGOn.value=on?1:0; for(const m of SVGR.cards) m.visible=!on; if(SVGR.mesh){ SVGR.mesh.visible=on; SVGR.mid.visible=on; }
  /* as folhas do 76 não nascem nesses tufos (o 76 pula os marcados com svGrCard) */ }

const _grQ=new THREE.Quaternion(), _grV=new THREE.Vector3(), _grS=new THREE.Vector3(1,1,1), _grY=new THREE.Vector3(0,1,0);
function svGrFrame(dt){ const lv=svGrLevel(); const want=CUR==='surv'&&lv>0&&typeof SV!=='undefined'&&!!SV.GK;
  if(!want){ if(SVGR.on) svGrSetOn(false); return; }
  if(SVGR.gk!==SV.GK||!SVGR.tex||(typeof SVBM!=='undefined'&&SVBM.pieces.length!==SVGR.pc)){ if(!SVGR.mat){ SVGR.mat=svGrMat(); } svGrMask(); }
  if(lv!==SVGR.lvl) svGrBuild(lv);
  if(!SVGR.on) svGrSetOn(true); svGrShadow();
  const U=SVGR.U; SVGR.t+=Math.min(dt||0.016,0.1); U.uGT.value=SVGR.t;
  const cp=(typeof SVGF!=='undefined'&&SVGF.cam)?SVGF.cam:camera.position; U.uGCam.value.copy(cp);
  U.uGPl.value.set(P.pos.x,(P.y||0)+floorAt(P.pos.x,P.pos.z),P.pos.z);
  U.uGK.value.set(SVGR.hK,SVGR.dK);
  /* ladrilhos visíveis: perto = todas as folhas, longe = 1/4 */
  camera.updateMatrixWorld(); SVGR.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse); SVGR.fr.setFromProjectionMatrix(SVGR.pm);
  const T=SVGR.tile, R=SVGR.R, ci=Math.floor(cp.x/T), cj=Math.floor(cp.z/T), n=Math.ceil(R/T)+1, sw=SVGR.near+T*0.72, A=SVGR.mesh.instanceMatrix.array, B=SVGR.mid.instanceMatrix.array, sp=SVGR.sp;
  let na=0, nb=0;
  for(let j=cj-n;j<=cj+n;j++) for(let i=ci-n;i<=ci+n;i++){ const ti=i-SVGR.tx0, tj=j-SVGR.tz0; if(ti<0||tj<0||ti>=SVGR.tw||tj>=SVGR.th||!SVGR.has[tj*SVGR.tw+ti]) continue;
    const x=i*T+T/2, z=j*T+T/2, d=Math.hypot(x-cp.x,z-cp.z); if(d>R+T*0.72) continue;
    sp.center.set(x,0.5,z); sp.radius=T*0.75+0.8; if(!SVGR.fr.intersectsSphere(sp)) continue;
    const hsh=((i*73856093)^(j*19349663))>>>0, rot=(hsh&3)*Math.PI/2, mir=(hsh>>2)&1;
    _grQ.setFromAxisAngle(_grY,rot); _grS.set(mir?-1:1,1,1); _grV.set(x,0,z); SVGR.m4.compose(_grV,_grQ,_grS);
    if(d<sw){ SVGR.m4.toArray(A,na*16); na++; } else { SVGR.m4.toArray(B,nb*16); nb++; } }
  SVGR.mesh.count=na; SVGR.mid.count=nb; SVGR.mesh.instanceMatrix.needsUpdate=true; SVGR.mid.instanceMatrix.needsUpdate=true; }
v9On('always',dt=>{ if(SVGR.err>3) return; try{ svGrFrame(dt); }catch(e){ SVGR.err++; console.warn('[Bunker] grama de campo',e); } });

CMDS.grama2={d:'grama2 0/1 · grama de campo da Sobrevivência · grama2 info · grama2 altura 1 · grama2 largura 1',f:a=>{
  if(a[0]==='altura'){ SVGR.hK=+a[1]||1; return; } if(a[0]==='largura'){ SVGR.dK=+a[1]||1; return; }
  if(a[0]==='0'||a[0]==='1'){ CFG.grass=a[0]==='1'; if(CFG.grass&&!CFG.gGrass) CFG.gGrass=2; try{ grmApply(); }catch(e){} }
  try{ cprint('Grama de campo: '+(SVGR.on?'ligada':'desligada')+' · nível '+SVGR.lvl+' · '+SVGR.N+' folhas por ladrilho · ladrilhos perto '+(SVGR.mesh?SVGR.mesh.count:0)+' longe '+(SVGR.mid?SVGR.mid.count:0)); }catch(e){} }};

/* chão embaixo da grama escurece (sombra/oclusão das folhas): sem o chão claro aparecendo entre as folhas, o campo parece
   um tapete cheio como na referência, sem precisar de mais folhas */
if(typeof svGroundMat==='function'){ const f0=svGroundMat; svGroundMat=function(){ const m=f0.apply(this,arguments), ob=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){ if(ob) ob.call(this,sh,r); sh.uniforms.uGM=SVGR.U.uGM; sh.uniforms.uGMo=SVGR.U.uGMo; sh.uniforms.uGOn=SVGR.U.uGOn;
    if(sh.vertexShader.indexOf('svWP')<0) sh.vertexShader='varying vec3 svWP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n svWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    if(sh.fragmentShader.indexOf('varying vec3 svWP')<0) sh.fragmentShader='varying vec3 svWP;\n'+sh.fragmentShader;
    sh.fragmentShader='uniform sampler2D uGM; uniform vec4 uGMo; uniform float uGOn;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(uGOn>0.5){ vec4 gmk=texture2D(uGM,(svWP.xz-uGMo.xy)*uGMo.zw); float gk=smoothstep(0.35,0.95,gmk.r);
        vec3 gBase=mix(vec3(0.085,0.13,0.04),vec3(0.17,0.16,0.06),gmk.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,gBase*(0.75+0.5*diffuseColor.g),gk*0.85); }`); };
  return m; }; }
