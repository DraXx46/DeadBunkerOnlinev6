/* ================= v9 · SOBREVIVÊNCIA · FLORESTA GRANDE E LAGOS (05/12) =================
   · a cidade continua igual (mesma semente, mesmas células): o `svGen` embrulhado gera a cidade com 384 linhas e depois
     estica o mapa para o SUL em `SVFO.EXT` linhas (400 m de mata). Como só entram linhas no fim, todos os índices
     `v*CW+u` antigos continuam valendo (gravações, paredes, árvores, mapa)
   · a mata nova: árvores mais densas, clareiras de capim (bom lugar para plantar), pedras, cogumelos, a estrada de terra
     do sul continua como trilha até o lago grande, que tem um píer de madeira para pescar
   · lagos (`SVFO.lakes`, máscara `SVFO.mask`: 1 água, 2 margem, 3 píer): a célula de lago é `SVG.water` (encher garrafa,
     mapa azul, não constrói) com `SVS.lake` (bloqueia, sem a margem de concreto do rio). O chão NÃO abre: o `svGroundTex`
     embrulhado pinta lama por baixo, e a água é uma malha própria por pedaço com borda arredondada (campo suavizado
     `aw` por vértice, `svLakeMat`: ondinhas, fresnel, espuma na beira, mais escuro no fundo), juncos, vitórias-régias e pedras
   · zumbis: o `svPopInit` continua contando só a cidade; a mata ganha uns poucos errantes
   Console: sv_floresta [ir|lago] */
const SVFO={EXT:200,H0:384,mask:null,lakes:[],pier:null,trail:[],mat:null,sh:null,reedM:null,rockG:null,padG:null};
SVS.lake=8;
function svFoIn(u,v){ return u>=0&&v>=0&&u<SV.CW&&v<SV.CH; }
function svFoM(u,v){ return svFoIn(u,v)&&SVFO.mask?SVFO.mask[v*SV.CW+u]:0; }
{ const g0=svGen; svGen=function(seed){ SV.CH=SVFO.H0; const r=g0.apply(this,arguments); try{ svFoExtend(seed); }catch(e){ console.warn('[Bunker] floresta',e); } return r; }; }
function svFoExtend(seed){ const W=SV.CW, H0=SVFO.H0, H=H0+SVFO.EXT, N=W*H, R=svRng(((seed>>>0)^0x7A11F0E5)>>>0), ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  const GK=new Uint8Array(N), SK=new Uint8Array(N), BI=new Int16Array(N).fill(-1), WD=new Uint8Array(N), MK=new Uint8Array(N);
  GK.set(SV.GK); SK.set(SV.SK); BI.set(SV.BI); WD.set(SV.WD); const id=(u,v)=>v*W+u, inC=(u,v)=>u>=0&&v>=0&&u<W&&v<H;
  for(let v=H0;v<H;v++) for(let u=0;u<W;u++) GK[id(u,v)]=SVG.forest;
  /* trilha: continua a estrada de terra que sai da cidade para o sul */
  let tu=-1, tw=0; for(let u=0;u<W;u++){ if(GK[id(u,H0-1)]===SVG.dirt){ if(tu<0) tu=u; tw++; } } if(tu<0){ tu=Math.floor(W/2); tw=3; }
  /* lagos: o grande no fim da trilha e outros espalhados (bolhas de 3–4 círculos) */
  const lakes=[]; const mkLake=(cu,cv,r)=>{ const L={cu,cv,r,c:[]}; const n=ri(3,4); for(let i=0;i<n;i++){ const a=R()*6.283, d=i?r*(0.35+R()*0.45):0; L.c.push([cu+Math.cos(a)*d,cv+Math.sin(a)*d*0.8,r*(i?0.55+R()*0.35:1)]); } lakes.push(L); return L; };
  let cu=tu+tw/2, cv=H0+4; const endV=H0+ri(110,140); const trail=[];
  while(cv<endV){ cv+=1; cu+=(R()-0.5)*1.6+(Math.sin(cv*0.07)*0.5); cu=clamp(cu,30,W-30); trail.push([cu,cv]); }
  const big=mkLake(cu+ri(-4,4),endV+15,ri(13,16));
  for(let i=0,tries=0;i<6&&tries<200;tries++){ const lu=ri(30,W-30), lv=ri(H0+26,H-24), lr=ri(6,11);
    if(lakes.some(L=>Math.hypot(L.cu-lu,L.cv-lv)<L.r+lr+18)) continue; if(trail.some(([a,b])=>Math.hypot(a-lu,b-lv)<lr+6)) continue; mkLake(lu,lv,lr); i++; }
  const inLake=(u,v)=>{ for(const L of lakes) for(const [x,z,r] of L.c){ const dx=u+0.5-x, dz=(v+0.5-z)*1.15; if(dx*dx+dz*dz<r*r) return L; } return null; };
  for(let v=H0;v<H;v++) for(let u=0;u<W;u++){ if(inLake(u,v)){ const k=id(u,v); MK[k]=1; GK[k]=SVG.water; SK[k]=SVS.lake; } }
  for(let v=H0;v<H;v++) for(let u=0;u<W;u++){ const k=id(u,v); if(MK[k]) continue; let s=false; for(let a=-2;a<=2&&!s;a++) for(let c=-2;c<=2;c++){ if(inC(u+a,v+c)&&MK[id(u+a,v+c)]===1){ s=true; break; } } if(s){ MK[k]=2; GK[k]=SVG.grass; } }
  /* trilha de terra (3 células) até a margem do lago grande */
  for(const [a,b] of trail){ for(let d=-1;d<=1;d++){ const u=Math.round(a)+d, v=b; if(!inC(u,v)) continue; const k=id(u,v); if(MK[k]===1) continue; GK[k]=SVG.dirt; } }
  /* píer: da margem mais perto da trilha para dentro do lago grande */
  let pier=null; { const pu=Math.round(cu); let pv=-1; for(let v=endV;v<H;v++){ if(MK[id(pu,v)]===1){ pv=v; break; } }
    if(pv>0){ pier={u0:pu,u1:pu,v0:pv-1,v1:Math.min(H-2,pv+7)}; for(let v=pier.v0;v<=pier.v1;v++){ const k=id(pu,v); MK[k]=3; SK[k]=SVS.none; GK[k]=SVG.water; } } }
  /* clareiras de capim (para plantar) */
  for(let i=0;i<9;i++){ const lu=ri(20,W-20), lv=ri(H0+10,H-12), lr=ri(5,9); for(let v=lv-lr;v<=lv+lr;v++) for(let u=lu-lr;u<=lu+lr;u++){ if(!inC(u,v)||v<H0) continue; const k=id(u,v); if(MK[k]||GK[k]!==SVG.forest) continue; if(Math.hypot(u-lu,(v-lv)*1.2)<lr-R()*1.5) GK[k]=SVG.grass; } }
  /* árvores: mata fechada, menos nas clareiras, nada na trilha/margem/píer */
  for(let v=H0;v<H;v++) for(let u=0;u<W;u++){ const k=id(u,v); if(MK[k]||SK[k]) continue; const g=GK[k]; const edge=Math.min(u,W-1-u,H-1-v);
    const p=g===SVG.forest?(edge<6?0.3:0.16):g===SVG.grass?0.025:0; if(p&&R()<p) SK[k]=SVS.tree; }
  for(const [a,b] of trail) for(let d=-1;d<=1;d++){ const k=id(Math.round(a)+d,b); if(SK[k]===SVS.tree) SK[k]=SVS.none; }
  Object.assign(SV,{GK,SK,BI,WD}); SV.CH=H; SVFO.mask=MK; SVFO.lakes=lakes; SVFO.pier=pier; SVFO.trail=trail; SVFO.big=big; }
/* zumbis: a cidade conta como antes; a mata ganha poucos */
{ const p0=svPopInit; svPopInit=function(){ const H=SV.CH; SV.CH=SVFO.H0; let r; try{ r=p0.apply(this,arguments); } finally{ SV.CH=H; }
    try{ if(H>SVFO.H0){ const R=svRng(((SV.run||SV.seed)*13+77)>>>0), W=SV.CW; let n=0; for(let t=0;t<400&&n<14;t++){ const u=Math.floor(R()*W), v=SVFO.H0+8+Math.floor(R()*(H-SVFO.H0-10)), k=v*W+u; if(SV.SK[k]||SVFO.mask[k]) continue; SVP.pop.push({x:(u+SV.OX)*S+S/2,z:v*S+S/2,tx:null,tz:null}); n++; } } }catch(e){}
    return r; }; }
/* chão: lago não abre (o 81 descartava a água); por baixo é lama */
{ const t0=svGroundTex; svGroundTex=function(u0,v0){ const r=t0.apply(this,arguments); try{ if(!SVFO.mask) return r; const n=SV.CK, W=SV.CW; let any=false;
    for(let v=v0;v<v0+n&&v<SV.CH;v++) for(let u=u0;u<u0+n&&u<W;u++) if(SVFO.mask[v*W+u]){ any=true; break; } if(!any) return r;
    const [t,tt]=r, c=t.image.getContext('2d'), tc=tt.image.getContext('2d'), PX=t.image.width/n, R=svRng((u0*733+v0*977)>>>0);
    for(let v=v0;v<v0+n&&v<SV.CH;v++) for(let u=u0;u<u0+n&&u<W;u++){ const m=SVFO.mask[v*W+u]; if(!m) continue; const x=(u-u0)*PX, y=(v-v0)*PX;
      tc.fillStyle=m===2?'rgb(40,0,0)':'rgb(120,0,0)'; tc.fillRect(u-u0,v-v0,1,1);
      c.fillStyle=m===2?'#3e4028':'#2a2c1e'; c.fillRect(x,y,PX,PX); for(let i=0;i<3;i++){ c.globalAlpha=0.15+R()*0.2; c.fillStyle=R()<0.5?'#1e2016':'#4a4630'; const s=1+R()*4; c.fillRect(x+R()*PX,y+R()*PX,s,s); } c.globalAlpha=1; }
    t.needsUpdate=true; tt.needsUpdate=true; }catch(e){ console.warn('[Bunker] chão do lago',e); } return r; }; }
/* o tipo 6 (terra) vale para a lama do lago; a água do 81 só descarta acima de 6,5 */

/* ---------------- água do lago ---------------- */
function svLakeMat(){ if(SVFO.mat) return SVFO.mat; const D=SVM.det;
  const m=new THREE.MeshPhongMaterial({color:0x2a4a52,specular:0xc0d0d4,shininess:120,transparent:true,depthWrite:false});
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{svTime:SVM.time,svGlint:SVM.glint,svN:{value:D?D[0]:null},svSky:{value:new THREE.Color(0x8c949e)}}); SVFO.sh=sh;
    sh.vertexShader='attribute float aw; varying float vAw; varying vec3 svWP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vAw=aw; svWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='uniform sampler2D svN; uniform float svTime,svGlint; uniform vec3 svSky; varying float vAw; varying vec3 svWP;\n'+sh.fragmentShader
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 w=svWP.xz; vec2 f1=w*0.07+vec2(svTime*0.012,svTime*0.008), f2=w*0.16+vec2(-svTime*0.021,svTime*0.016);
        float h0=texture2D(svN,f1).r*0.55+texture2D(svN,f2).r*0.45; float hx=texture2D(svN,f1+vec2(0.01,0.0)).r*0.55+texture2D(svN,f2+vec2(0.01,0.0)).r*0.45; float hz=texture2D(svN,f1+vec2(0.0,0.01)).r*0.55+texture2D(svN,f2+vec2(0.0,0.01)).r*0.45;
        vec3 wn=normalize(vec3((h0-hx)*3.2,1.0,(h0-hz)*3.2)); normal=normalize((viewMatrix*vec4(wn,0.0)).xyz); float svH=h0;`)
      .replace('#include <dithering_fragment>',`#include <dithering_fragment>
        vec3 vd=normalize(cameraPosition-svWP); float fr=pow(1.0-max(dot(vd,vec3(0.0,1.0,0.0)),0.0),3.0);
        float dp=clamp((vAw-0.5)*2.2,0.0,1.0), edge=smoothstep(0.3,0.5,vAw);
        gl_FragColor.rgb=mix(gl_FragColor.rgb*mix(1.2,0.5,dp),svSky*0.85,fr*0.6);
        float foam=(1.0-smoothstep(0.5,0.62,vAw))*edge*smoothstep(0.45,0.7,svH+0.2*sin(svWP.x*1.3+svTime*0.7));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.72,0.74,0.68),foam*0.45);
        gl_FragColor.rgb+=vec3(1.0,0.95,0.82)*pow(max(0.0,svH-0.6)*2.4,3.0)*svGlint*0.5;
        gl_FragColor.a=edge*clamp(mix(0.5,0.95,max(fr,dp)),0.0,1.0);`); };
  m.customProgramCacheKey=()=>'svlake'; return SVFO.mat=m; }
v9On('frame',()=>{ if(CUR==='surv'&&SVFO.sh&&scene.fog) SVFO.sh.uniforms.svSky.value.copy(scene.fog.color); });
/* campo da água suavizado (0 seco · 1 fundo) na posição em células */
function svFoField(x,z){ let s=0, w=0; const u0=Math.floor(x-1.5), v0=Math.floor(z-1.5);
  for(let v=v0;v<=v0+3;v++) for(let u=u0;u<=u0+3;u++){ const dx=u+0.5-x, dz=v+0.5-z, g=Math.exp(-(dx*dx+dz*dz)/1.1); const m=svFoM(u,v); s+=g*(m===1||m===3?1:0); w+=g; } return w?s/w:0; }
function svFoMats(){ if(SVFO.reedM) return; SVFO.reedM=svLam({color:0xffffff}); SVFO.rockM=svLam({color:0xffffff}); SVFO.padM=svLam({color:0xffffff,side:THREE.DoubleSide});
  SVFO.rockG=new THREE.DodecahedronGeometry(1,0); SVFO.padG=new THREE.CylinderGeometry(1,1,0.02,9,1); SVFO.padG.translate(0,0,0); SVFO.capG=new THREE.SphereGeometry(1,8,5,0,6.283,0,1.6); SVFO.boxG=new THREE.BoxGeometry(1,1,1); }
function svFoChunk(g,ci,cj){ if(!SVFO.mask) return; const n=SV.CK, u0=ci*n, v0=cj*n, W=SV.CW, H=SV.CH; if(v0+n<SVFO.H0-2) return; svFoMats();
  const R=svRng((ci*7919+cj*104729+11)>>>0), wx=u=>(u+SV.OX)*S, wz=v=>v*S;
  /* água: quadrados de 1 m em volta das células de lago, com o campo por vértice */
  const pos=[], aw=[], idx=[]; const SUB=2, st=S/SUB; const vmap=new Map(); const vert=(x,z)=>{ const key=x+','+z; let i=vmap.get(key); if(i!=null) return i; i=pos.length/3; pos.push(x,0.05,z); aw.push(svFoField(x/S-SV.OX,z/S)); vmap.set(key,i); return i; };
  for(let v=v0;v<Math.min(v0+n,H);v++) for(let u=u0;u<Math.min(u0+n,W);u++){ let near=false; for(let a=-1;a<=1&&!near;a++) for(let c=-1;c<=1;c++){ const m=svFoM(u+a,v+c); if(m===1||m===3){ near=true; break; } } if(!near) continue;
    for(let j=0;j<SUB;j++) for(let i=0;i<SUB;i++){ const x0=wx(u)+i*st, z0=wz(v)+j*st; const a=vert(x0,z0), b=vert(x0+st,z0), c=vert(x0,z0+st), d=vert(x0+st,z0+st); idx.push(a,c,b,b,c,d); } }
  if(idx.length){ const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('aw',new THREE.Float32BufferAttribute(aw,1)); geo.setIndex(idx); geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,svLakeMat()); m.renderOrder=2; m.receiveShadow=true; m.userData.svOwn=true; m.userData.svLake=1; g.add(m); }
  /* margem: juncos, pedras; água: vitórias-régias; píer de tábuas; mata: pedras e cogumelos */
  const reeds=[], rocks=[], pads=[], caps=[], stems=[], deck=[];
  for(let v=v0;v<Math.min(v0+n,H);v++) for(let u=u0;u<Math.min(u0+n,W);u++){ const k=v*W+u, m=SVFO.mask[k], x=wx(u)+S/2, z=wz(v)+S/2;
    if(m===2){ let wet=0; for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]) if(svFoM(u+a,v+c)===1) wet++;
      if(wet&&R()<0.75){ const cx=x+(R()-0.5)*1.4, cz=z+(R()-0.5)*1.4, nn=5+Math.floor(R()*7); for(let i=0;i<nn;i++){ const h=0.7+R()*0.9; reeds.push([cx+(R()-0.5)*0.6,h/2,cz+(R()-0.5)*0.6,0.035,h,0.035,R()*6,[0x5a7a32,0x6a8a3a,0x7a8a42,0x8a8a4a][Math.floor(R()*4)],(R()-0.5)*0.25,(R()-0.5)*0.25]); }
        if(R()<0.4) reeds.push([cx,0.9+R()*0.4,cz,0.06,0.18,0.06,0,0x5a3a22]); }
      if(R()<0.22){ const s=0.18+R()*0.4; rocks.push([x+(R()-0.5)*1.6,s*0.35,z+(R()-0.5)*1.6,s*1.3,s*0.7,s,R()*6,[0x6a6a64,0x7a7a72,0x5a5c56][Math.floor(R()*3)],R()*0.4,R()*0.4]); } }
    else if(m===1){ const f=svFoField(u+0.5,v+0.5); if(f<0.85&&R()<0.18){ const s=0.25+R()*0.3; pads.push([x+(R()-0.5)*1.6,0.065,z+(R()-0.5)*1.6,s,1,s,R()*6,R()<0.15?0x3a5226:0x2a4220]); if(R()<0.15) caps.push([pads[pads.length-1][0],0.1,pads[pads.length-1][2],0.08,0.06,0.08,0,0xf0e8f0]); } }
    else if(m===3){ for(let i=0;i<4;i++) deck.push([x,0.1,z-S/2+S/8+i*S/4,S,0.08,S/4-0.04,0,[0x7a5a3a,0x6a4a30,0x8a6a48][(u+v+i)%3]]);
      if(v%2===0){ deck.push([x-S/2+0.08,0.3,z,0.1,0.5,0.1,0,0x5a3e28]); deck.push([x+S/2-0.08,0.3,z,0.1,0.5,0.1,0,0x5a3e28]); } }
    else if(v>=SVFO.H0&&SV.GK[k]===SVG.forest&&!SV.SK[k]){ if(R()<0.06){ const s=0.12+R()*0.35; rocks.push([x+(R()-0.5)*1.6,s*0.3,z+(R()-0.5)*1.6,s*1.2,s*0.6,s,R()*6,[0x6a6a64,0x5a5c56,0x6e6a5e][Math.floor(R()*3)],R()*0.5,R()*0.5]); }
      if(R()<0.04){ const cx=x+(R()-0.5)*1.6, cz=z+(R()-0.5)*1.6, nn=1+Math.floor(R()*4), col=R()<0.3?0xc83a2a:R()<0.5?0xd8c8a8:0x9a7a52; for(let i=0;i<nn;i++){ const h=0.05+R()*0.07, ox=cx+(R()-0.5)*0.3, oz=cz+(R()-0.5)*0.3; stems.push([ox,h/2,oz,0.015,h,0.015,0,0xe8e0d0]); caps.push([ox,h,oz,0.05+R()*0.03,0.04,0.05+R()*0.03,0,col]); } } } }
  svInst(SVFO.boxG,SVFO.reedM,reeds,g); svInst(SVFO.rockG,SVFO.rockM,rocks,g); svInst(SVFO.padG,SVFO.padM,pads,g); svInst(SVFO.capG,SVFO.padM,caps,g); svInst(SVFO.boxG,SVFO.reedM,stems,g); svInst(SVFO.boxG,SVFO.rockM,deck,g);
  for(const c of g.children) if(c.isInstancedMesh&&(c.material===SVFO.rockM)) { c.castShadow=true; c.receiveShadow=true; } }
{ const bc=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc.apply(this,arguments); try{ svFoChunk(g,ci,cj); }catch(e){ console.warn('[Bunker] floresta: pedaço',e); } return g; }; }
/* passos: píer é madeira */
if(typeof svFsSurf==='function'){ const f0=svFsSurf; svFsSurf=function(x,z){ try{ const u=Math.floor(x/S)-SV.OX, v=Math.floor(z/S); if(svFoM(u,v)===3) return 'wood'; }catch(e){} return f0.apply(this,arguments); }; }
/* água por perto (encher garrafa, pescar) */
function svFoWaterAt(x,z){ const u=Math.floor(x/S)-SV.OX, v=Math.floor(z/S); if(!svFoIn(u,v)) return 0; const k=v*SV.CW+u; if(SVFO.mask&&SVFO.mask[k]===1) return 2; if(SV.SK[k]===SVS.water) return 1; return 0; }
CMDS.sv_floresta={cheat:1,d:'sv_floresta [ir|lago] · mata nova do sul: tamanho, lagos; ir = vai até a trilha, lago = vai ao píer',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  cprint(`mapa ${SV.CW}×${SV.CH} células · lagos ${SVFO.lakes.length} · píer ${SVFO.pier?'sim':'não'}`,'ok');
  const go=(u,v)=>{ P.pos.set((u+SV.OX)*S+S/2,0,v*S+S/2); try{ resetMotion(); svChunksFrame(true); }catch(e){} };
  if(a[0]==='ir'&&SVFO.trail.length){ const t=SVFO.trail[Math.floor(SVFO.trail.length/3)]; go(Math.round(t[0]),t[1]); }
  if(a[0]==='lago'&&SVFO.pier){ const p=SVFO.pier; go(p.u0+1,p.v0); P.yaw=Math.PI; } }};
