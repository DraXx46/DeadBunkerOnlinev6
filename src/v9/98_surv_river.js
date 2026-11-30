/* ================= v9 · SOBREVIVÊNCIA · RIO DE VERDADE =================
   · o chão abre no rio (81 descarta o pedaço de água do chão) e embaixo ficam: o fundo de lama, a água meio transparente
     correndo para o leste (mais rápida no meio, mais lenta perto das margens), espuma nas margens e nos pilares, e o
     reflexo do céu que muda com a hora (dia e noite do 91)
   · a ponte ganha laje com espessura, viga lateral e pilares dentro da água; a laje faz sombra na água
   · a margem de concreto desce até o fundo */
const SVRV={Y:-0.42,BED:-1.35,mat:null,bed:null};
function svRiverMat(){ if(SVRV.mat) return SVRV.mat; const D=SVM.det;
  const m=new THREE.MeshPhongMaterial({color:0x2c4a50,specular:0xb8c8cc,shininess:110,transparent:true,opacity:0.78,depthWrite:false});
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{svTime:SVM.time,svGlint:SVM.glint,svN:{value:D?D[0]:null},svSky:{value:new THREE.Color(0x8c949e)}}); SVRV.sh=sh;
    sh.vertexShader='varying vec3 svWP; varying vec2 svRV;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n svWP=(modelMatrix*vec4(transformed,1.0)).xyz; svRV=uv;');
    sh.fragmentShader='uniform sampler2D svN; uniform float svTime,svGlint; uniform vec3 svSky;\nvarying vec3 svWP; varying vec2 svRV;\n'+sh.fragmentShader
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        /* correnteza: duas camadas de ondinhas andando para o leste, mais depressa no meio do rio */
        float across=svRV.y; float sp=0.35+0.65*sin(clamp(across,0.0,1.0)*3.14159);
        vec2 w=svWP.xz; vec2 f1=w*vec2(0.09,0.16)+vec2(-svTime*0.06*sp,0.0), f2=w*vec2(0.21,0.13)+vec2(-svTime*0.11*sp,svTime*0.013);
        float h0=texture2D(svN,f1).r*0.6+texture2D(svN,f2).r*0.4; float hx=texture2D(svN,f1+vec2(0.012,0.0)).r*0.6+texture2D(svN,f2+vec2(0.012,0.0)).r*0.4; float hz=texture2D(svN,f1+vec2(0.0,0.012)).r*0.6+texture2D(svN,f2+vec2(0.0,0.012)).r*0.4;
        vec3 wn=normalize(vec3((h0-hx)*6.0,1.0,(h0-hz)*6.0)); normal=normalize((viewMatrix*vec4(wn,0.0)).xyz);
        float svH=h0;`)
      .replace('#include <dithering_fragment>',`#include <dithering_fragment>
        /* fresnel: de cima vê o fundo, de lado vira espelho do céu; espuma nas margens; brilho do sol nas cristas */
        vec3 vd=normalize(cameraPosition-svWP); float fr=pow(1.0-max(dot(vd,vec3(0.0,1.0,0.0)),0.0),3.0);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,svSky*0.85,fr*0.55);
        float edge=min(svRV.y,1.0-svRV.y); float foam=smoothstep(0.09,0.0,edge)*smoothstep(0.45,0.75,svH+0.25*sin(svWP.x*1.7-svTime*1.3));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.78,0.8,0.76),foam*0.55);
        gl_FragColor.rgb+=vec3(1.0,0.95,0.82)*pow(max(0.0,svH-0.58)*2.4,3.0)*svGlint*0.6;
        gl_FragColor.a=clamp(mix(0.62,0.96,fr)+foam*0.3,0.0,1.0);`);
  };
  m.customProgramCacheKey=()=>'svriver'; return SVRV.mat=m; }
function svBedMat(){ if(SVRV.bed) return SVRV.bed; const D=SVM.det; let map=null;
  if(D&&D[2]){ map=D[2].clone(); map.wrapS=map.wrapT=THREE.RepeatWrapping; map.repeat.set(24,3); map.needsUpdate=true; }
  return SVRV.bed=new THREE.MeshLambertMaterial({color:0x4a4430,map}); }
/* o céu refletido segue a cor da neblina (dia, pôr do sol, noite) */
v9On('frame',()=>{ if(CUR==='surv'&&SVRV.sh&&scene.fog) SVRV.sh.uniforms.svSky.value.copy(scene.fog.color); });
function svRiverChunk(g,ci,cj){ if(!SV.rz) return; const n=SV.CK, u0=ci*n, v0=cj*n, W=SV.CW;
  for(const r of SV.rz){ if(!r.river) continue; const a=Math.max(r.p,v0), b=Math.min(r.p+r.w,v0+n); if(b<=a) continue;
    const X0=(u0+SV.OX)*S, X1=(Math.min(u0+n,W)+SV.OX)*S, Z0=a*S, Z1=b*S, RZ0=r.p*S, RZ1=(r.p+r.w)*S;
    /* água: um plano por pedaço; o uv.y vai de uma margem (0) à outra (1) para a correnteza e a espuma */
    const geo=new THREE.PlaneGeometry(X1-X0,Z1-Z0,1,1); geo.rotateX(-Math.PI/2); const uv=geo.attributes.uv, pos=geo.attributes.position;
    for(let i=0;i<uv.count;i++){ const wz=pos.getZ(i)+(Z0+Z1)/2; uv.setXY(i,uv.getX(i),(wz-RZ0)/(RZ1-RZ0)); } uv.needsUpdate=true;
    const wm=new THREE.Mesh(geo,svRiverMat()); wm.position.set((X0+X1)/2,SVRV.Y,(Z0+Z1)/2); wm.receiveShadow=true; wm.renderOrder=2; wm.userData.svOwn=true; g.add(wm);
    const bg=new THREE.PlaneGeometry(X1-X0,Z1-Z0); bg.rotateX(-Math.PI/2); const bm=new THREE.Mesh(bg,svBedMat()); bm.position.set((X0+X1)/2,SVRV.BED,(Z0+Z1)/2); bm.receiveShadow=true; bm.userData.svOwn=true; g.add(bm);
    /* pontes: laje grossa com viga, e pilares na água a cada 3 células */
    const M=svMats(), deck=[], fasc=[], pil=[];
    for(let v=a;v<b;v++) for(let u=u0;u<Math.min(u0+n,W);u++){ const k=v*W+u; if(SV.GK[k]!==SVG.road) continue; const x=(u+SV.OX)*S+S/2, z=v*S+S/2;
      deck.push([x,-0.28,z,S,0.5,S,0,0x8a8a84]);
      for(const s of [-1,1]){ const uu=u+s; if(uu<0||uu>=W||SV.GK[v*W+uu]!==SVG.water) continue; fasc.push([x+s*(S/2-0.05),-0.45,z,0.12,0.75,S,0,0x7a7a74]);
        if((v-r.p)%3===1&&v>r.p&&v<r.p+r.w-1) pil.push([x+s*(S/2-0.5),(SVRV.BED-0.3)/2,z,0.8,-SVRV.BED-0.3,0.8,0,0x7e7e78]); } }
    const n0=g.children.length; svInst(M.box,M.wallT.k,deck,g); svInst(M.box,M.wallT.k,fasc,g); svInst(M.box,M.wallT.k,pil,g);
    for(let i=n0;i<g.children.length;i++){ g.children[i].castShadow=true; g.children[i].receiveShadow=true; } } }
{ const bc=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc.apply(this,arguments); try{ svRiverChunk(g,ci,cj); }catch(e){ console.warn('[Bunker] sobrevivência: rio',e); } return g; }; }
