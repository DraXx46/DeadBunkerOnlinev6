/* ================= v9 · AI · DESEMPENHO E OPÇÕES GRÁFICAS =================
   O que pesava (medido numa cidade nova, de dia): ~4 milhões de triângulos e ~1.100 desenhos por quadro.
   - O three.js r128 cria toda malha instanciada com frustumCulled=false: nada da cidade (paredes, telhados, móveis,
     325 mil folhas de grama) era recortado fora da visão. Agora cada malha instanciada da cidade e da grama ganha uma
     esfera que cobre as instâncias (userData.gfB) e o teste de visão do three (Frustum.intersectsObject) usa essa
     esfera, com distância máxima por tipo: geral (distância de visão), grama e detalhes (móveis, entulho, objetos
     pequenos). O mesmo teste vale para o mapa de sombras: o que está fora da área da sombra não é desenhado nela.
   - Móveis Poly Haven (20–50 mil triângulos cada) não fazem sombra do sol abaixo do Ultra (ficam dentro das casas).
   - Sombra do sol: tamanho, filtro e frequência de atualização por nível (Baixa atualiza a cada 3 quadros).
   - Grama: densidade (as instâncias são embaralhadas uma vez e o "count" corta por igual) e distância com sumiço suave.
   - Luzes dinâmicas: quantas luzes de verdade ao mesmo tempo (LBUD); menos luzes = shader mais leve em tudo.
   - Limite de FPS (30/60/120/livre) e antisserrilhado (ao reabrir).
   - Cores realistas: gradação dentro do próprio shader dos materiais (CustomToneMapping), sem passo extra de tela:
     menos saturação, tom neutro, céu e neblina menos azuis.
   Tela Configurações › Vídeo refeita: predefinições Muito baixo → Ultra, recomendação pelo PC, opções que funcionam. */
const GFK=['gShadow','gView','gGrass','gDetail','gLights','gFps','gGrade','gAA'];
const GFDEF={gShadow:3,gView:2,gGrass:3,gDetail:2,gLights:3,gFps:0,gGrade:true,gAA:true,gPreset:'',gPresetV:0};
for(const k in GFDEF){ try{ CFG_DEF[k]=GFDEF[k]; }catch(e){} if(CFG[k]===undefined||typeof CFG[k]!==typeof GFDEF[k]) CFG[k]=GFDEF[k]; }
/* o loadCfg do jogo já rodou antes deste módulo e só copia as chaves que existiam: lê as nossas da gravação */
try{ const d=JSON.parse(store.get('bdm_cfg','null')); if(d&&typeof d==='object'){ for(const k in GFDEF) if(typeof d[k]===typeof GFDEF[k]) CFG[k]=d[k]; if(typeof d.grass==='boolean') CFG.grass=d.grass; } }catch(e){}
const GFP={
  muitobaixo:{n:'Muito baixo',d:'PC bem fraco ou notebook antigo',v:{quality:0.6,autoRes:true,potato:true,gShadow:0,gView:0,gGrass:0,gDetail:0,gLights:0,hdTex:false,realLight:false,flShadow:false,bloom:false,mblur:false,sharp:false,grain:false,chroma:false,gAA:false}},
  baixo:{n:'Baixo',d:'vídeo integrado (Intel, AMD Vega)',v:{quality:0.75,autoRes:true,potato:false,gShadow:1,gView:1,gGrass:1,gDetail:1,gLights:1,hdTex:false,realLight:false,flShadow:false,bloom:false,mblur:false,sharp:false,grain:false,chroma:false,gAA:false}},
  medio:{n:'Médio',d:'placa de vídeo de entrada',v:{quality:0.9,autoRes:false,potato:false,gShadow:2,gView:2,gGrass:2,gDetail:2,gLights:2,hdTex:true,realLight:true,flShadow:false,bloom:false,mblur:false,sharp:false,grain:false,chroma:false,gAA:true}},
  alto:{n:'Alto',d:'placa de vídeo boa',v:{quality:1,autoRes:false,potato:false,gShadow:3,gView:2,gGrass:3,gDetail:2,gLights:3,hdTex:true,realLight:true,flShadow:true,bloom:true,mblur:false,sharp:false,grain:false,chroma:false,gAA:true}},
  ultra:{n:'Ultra',d:'placa de vídeo forte',v:{quality:1,autoRes:false,potato:false,gShadow:4,gView:3,gGrass:3,gDetail:3,gLights:3,hdTex:true,realLight:true,flShadow:true,bloom:true,mblur:false,sharp:true,grain:false,chroma:false,gAA:true}}};
const GFPO=['muitobaixo','baixo','medio','alto','ultra'];
const SVGF={cam:new THREE.Vector3(),far:{gen:160,grass:45,detail:60},dens:1,shN:1,shK:'',fr:0,last:0,tagT:0,gpu:''};
const GF_VIEW=[70,110,160,240], GF_GRASS=[[0,0],[0.35,28],[0.6,42],[1,62]], GF_DET=[30,45,65,110], GF_LCAP=[[2,2],[4,3],[7,6],[10,9]];
const GF_SH=[null,{sz:1024,soft:false,ext:30,n:3},{sz:2048,soft:false,ext:40,n:2},{sz:2048,soft:true,ext:48,n:1},{sz:4096,soft:true,ext:58,n:1}];

/* ---------------- recorte por visão e distância ---------------- */
const _gfS=new THREE.Sphere(), _gfM=new THREE.Matrix4(), _gfV=new THREE.Vector3(), _gfBox=new THREE.Box3();
{ const io=THREE.Frustum.prototype.intersectsObject;
  THREE.Frustum.prototype.intersectsObject=function(o){ const b=o.userData&&o.userData.gfB; if(!b) return io.call(this,o);
    _gfS.copy(b).applyMatrix4(o.matrixWorld); const far=SVGF.far[b.cat]; if(far!=null&&_gfS.center.distanceTo(SVGF.cam)-_gfS.radius>far) return false;
    return this.intersectsSphere(_gfS); }; }
function gfTris(g){ return g.index?g.index.count/3:(g.attributes.position?g.attributes.position.count/3:0); }
function gfTag(o){ if(o.userData.gfB!==undefined) return; const g=o.geometry; if(!g||!g.attributes||!g.attributes.position){ o.userData.gfB=null; return; }
  if(!g.boundingSphere) g.computeBoundingSphere(); const gs=g.boundingSphere, tris=gfTris(g); let sp, rMax=gs.radius;
  if(o.isInstancedMesh){ const n=o.count; if(!n){ o.userData.gfB=null; return; } _gfBox.makeEmpty(); let sMax=0; const a=o.instanceMatrix.array;
    for(let i=0;i<n;i++){ _gfM.fromArray(a,i*16); _gfV.copy(gs.center).applyMatrix4(_gfM); _gfBox.expandByPoint(_gfV); const s=Math.max(Math.hypot(a[i*16],a[i*16+1],a[i*16+2]),Math.hypot(a[i*16+4],a[i*16+5],a[i*16+6]),Math.hypot(a[i*16+8],a[i*16+9],a[i*16+10])); if(s>sMax) sMax=s; }
    sp=new THREE.Sphere(); _gfBox.getBoundingSphere(sp); rMax=gs.radius*sMax; sp.radius+=rMax; }
  else sp=gs.clone();
  sp.cat=o.userData.grm?'grass':(tris>1500||rMax<0.7)?'detail':'gen';
  if(sp.cat==='detail'&&o.castShadow){ o.userData.gfCS=true; o.castShadow=CFG.gShadow>=4; }
  o.userData.gfB=sp; o.frustumCulled=true;
  if(o.userData.grm&&o.isInstancedMesh) gfShuffle(o); }
/* embaralha as folhas uma vez: cortar o count tira folhas por igual no pedaço todo */
function gfShuffle(im){ const n=im.count, a=im.instanceMatrix.array, c=im.instanceColor&&im.instanceColor.array;
  for(let i=n-1;i>0;i--){ const j=(Math.random()*(i+1))|0; if(i===j) continue; for(let k=0;k<16;k++){ const t=a[i*16+k]; a[i*16+k]=a[j*16+k]; a[j*16+k]=t; } if(c) for(let k=0;k<3;k++){ const t=c[i*3+k]; c[i*3+k]=c[j*3+k]; c[j*3+k]=t; } }
  im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.userData.gfN=n; im.count=Math.max(0,Math.round(n*SVGF.dens)); }
function gfTagTree(root){ root.traverse(o=>{ if(o.isMesh&&!o.isSkinnedMesh&&o.userData.gfB===undefined) gfTag(o); }); }
if(typeof svBuildChunk==='function'){ const f0=svBuildChunk; svBuildChunk=function(){ const g=f0.apply(this,arguments); try{ if(g) gfTagTree(g); }catch(e){ console.warn('[Bunker] recorte',e); } return g; }; }
v9On('always',dt=>{ SVGF.cam.copy(camera.position); if(camera.parent&&camera.parent!==scene) camera.getWorldPosition(SVGF.cam);
  SVGF.tagT-=dt||0.016; if(SVGF.tagT>0) return; SVGF.tagT=0.5;
  try{ if(typeof GRM!=='undefined') for(const m of GRM.meshes) if(m.userData.gfB===undefined) gfTag(m); }catch(e){} });
/* sumiço suave da grama perto do limite de distância (sem "estalo") */
if(typeof grmMat==='function'){ const f0=grmMat; grmMat=function(dry){ const m=f0.apply(this,arguments), ob=m.onBeforeCompile;
  m.onBeforeCompile=function(sh){ ob.call(this,sh); sh.uniforms.uGFar=SVGF.uFar||(SVGF.uFar={value:45});
    sh.vertexShader=sh.vertexShader.replace('uniform float uGT;','uniform float uGT; uniform float uGFar;').replace('#include <project_vertex>',`#ifdef USE_INSTANCING
      { vec3 wp=(modelMatrix*vec4(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2],1.0)).xyz; float fd=distance(wp,cameraPosition); transformed.y*=clamp((uGFar-fd)/(uGFar*0.22+0.01),0.0,1.0); }
      #endif
      #include <project_vertex>`); };
  m.customProgramCacheKey=()=>'grm2'+(dry?1:0); gfFrontLit(m,'grm2'+(dry?1:0)); return m; }; }
/* folhas com os dois lados acesos como a frente: o Lambert de dois lados acendia o verso como se olhasse para o chão
   (só a luz ambiente de baixo) e metade das folhas e dos tufos ficava preta */
function gfFrontLit(m,key){ if(m.userData.gfFL) return; m.userData.gfFL=1; const ob=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){ if(ob) ob.call(this,sh,r); sh.fragmentShader=sh.fragmentShader.replace(/\?\s*vIndirectFront\s*:\s*vIndirectBack/g,'? vIndirectFront : vIndirectFront').replace(/\?\s*vLightFront\s*:\s*vLightBack/g,'? vLightFront : vLightFront'); };
  const ck=m.customProgramCacheKey; m.customProgramCacheKey=function(){ return (ck?ck.call(this):'')+'|fl'+(key||''); }; m.needsUpdate=true; }
if(typeof vegMats==='function'){ const f0=vegMats; vegMats=function(){ const M=f0.apply(this,arguments); try{ for(const k of ['grass','dry','leaf']) if(M[k]) gfFrontLit(M[k],'veg'+k); }catch(e){} return M; }; }

/* ---------------- aplicar cada opção ---------------- */
function gfView(){ const far=GF_VIEW[CFG.gView]||160; SVGF.far.gen=far; if(typeof SV!=='undefined') SV.R=CFG.gView<=0?1:2; }
function gfGrass(){ const [dn,far]=GF_GRASS[CFG.gGrass]||GF_GRASS[3]; SVGF.dens=dn; SVGF.far.grass=far; if(SVGF.uFar) SVGF.uFar.value=far;
  const want=CFG.gGrass>0; if(CFG.grass!==want){ CFG.grass=want; try{ grmApply(); }catch(e){} }
  try{ for(const m of GRM.meshes) if(m.userData.gfN!=null) m.count=Math.round(m.userData.gfN*dn); }catch(e){} }
function gfDetail(){ SVGF.far.detail=GF_DET[CFG.gDetail]||65;
  const cs=CFG.gShadow>=4; try{ MAPG.surv.traverse(o=>{ if(o.userData.gfCS) o.castShadow=cs; }); }catch(e){} }
function gfLights(){ try{ if(LBUD.on){ LBUD.map=null; lbudScan(true); } }catch(e){} }
{ const f0=lbudCaps; lbudCaps=function(){ if(CFG.potato) return f0.apply(this,arguments); return GF_LCAP[CFG.gLights]||GF_LCAP[3]; }; }
/* sombra do sol */
function gfShadowParams(){ const L=typeof SVL!=='undefined'&&SVL.sun; if(!L||!L.castShadow) return; const q=GF_SH[CFG.gShadow]; if(!q) return;
  const key=q.sz+'|'+q.soft+'|'+q.ext; SVGF.shN=q.n; if(SVGF.shK===key) return; SVGF.shK=key;
  if(L.shadow.mapSize.x!==q.sz){ L.shadow.mapSize.set(q.sz,q.sz); if(L.shadow.map){ L.shadow.map.dispose(); L.shadow.map=null; } }
  const c=L.shadow.camera; c.left=-q.ext; c.right=q.ext; c.top=q.ext; c.bottom=-q.ext; c.updateProjectionMatrix();
  const ty=q.soft?THREE.PCFSoftShadowMap:THREE.PCFShadowMap; if(renderer.shadowMap.type!==ty){ renderer.shadowMap.type=ty; try{ v9MatsDirty(); }catch(e){} } }
if(typeof svDnShadow==='function'){ const f0=svDnShadow; svDnShadow=function(on){ on=!!on&&CFG.gShadow>0; const was=SVDN.shadow; const r=f0.call(this,on); if(on&&!was) SVGF.shK=''; if(on) gfShadowParams(); return r; }; }
function gfShadow(){ SVGF.shK=''; if(typeof SVDN!=='undefined'&&CUR==='surv'){ const want=CFG.gShadow>0&&!CFG.potato; if(SVDN.shadow!==want) svDnShadow(want); else gfShadowParams(); } }
v9On('always',()=>{ const thr=CUR==='surv'&&SVGF.shN>1&&renderer.shadowMap.enabled;
  if(!thr){ if(!renderer.shadowMap.autoUpdate) renderer.shadowMap.autoUpdate=true; return; }
  renderer.shadowMap.autoUpdate=false; SVGF.fr=(SVGF.fr+1)%SVGF.shN; if(SVGF.fr===0) renderer.shadowMap.needsUpdate=true; });

/* ---------------- cores realistas (dentro do shader, sem passo extra) ---------------- */
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping( vec3 color ) {
  float e=abs(toneMappingExposure); vec3 c=color*e;
  if(toneMappingExposure<0.0){ const mat3 IM=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777)); const mat3 OM=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));
    c=OM*RRTAndODTFit(IM*(c/0.6)); }
  c=max(c,vec3(0.0)); float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,0.74);
  c*=vec3(1.0,0.99,0.965); c=mix(c,c*c*(3.0-2.0*min(c,vec3(1.0))),0.10);
  return saturate(c); }`);
function gfGradeOn(){ return CUR==='surv'&&!!CFG.gGrade; }
function gfGrade(){ if(!gfGradeOn()){ if(renderer.toneMapping===THREE.CustomToneMapping){ try{ v9ApplyGfx(true); }catch(e){} } return; }
  const ex=CFG.realLight?-1.2:1; const ch=renderer.toneMapping!==THREE.CustomToneMapping; renderer.toneMapping=THREE.CustomToneMapping; renderer.toneMappingExposure=ex; if(ch) try{ v9MatsDirty(); }catch(e){} }
if(typeof v9ApplyGfx==='function'){ const f0=v9ApplyGfx; v9ApplyGfx=function(force){ const r=f0.apply(this,arguments); if(gfGradeOn()){ const ex=CFG.realLight?-1.2:1; if(renderer.toneMapping!==THREE.CustomToneMapping){ renderer.toneMapping=THREE.CustomToneMapping; try{ v9MatsDirty(); }catch(e){} } renderer.toneMappingExposure=ex; } if(force) try{ gfDetail(); }catch(e){} return r; }; }
/* céu, neblina e luz ambiente menos azuis (a tabela do 91 é lida a cada quadro) */
if(typeof SVDNK!=='undefined'){ const c=new THREE.Color(), dz=(h,k)=>{ c.setHex(h); const l=c.r*0.2126+c.g*0.7152+c.b*0.0722; c.r+=(l-c.r)*k; c.g+=(l-c.g)*k; c.b+=(l-c.b)*k; return c.getHex(); };
  for(const row of SVDNK) for(const j of [1,2,3,4,8]) row[j]=dz(row[j],j===1?0.38:0.3); }

/* neblina no limite da distância de visão (o fim dos pedaços some na névoa) */
if(typeof svDnApply==='function'){ const f0=svDnApply; svDnApply=function(){ const r=f0.apply(this,arguments); try{ if(scene.fog&&scene.fog.isFogExp2){ const mn=1.9/(SVGF.far.gen||160); if(scene.fog.density<mn) scene.fog.density=mn; } }catch(e){} return r; }; }
/* ---------------- limite de FPS ---------------- */
if(typeof frame==='function'){ const f0=frame; let last=0; frame=function(now){ const cap=CFG.gFps|0; if(cap>0&&last&&now-last<1000/cap-1.5){ requestAnimationFrame(frame); return; } last=now; return f0.apply(this,arguments); }; }

/* ---------------- troca de mapa e opções ---------------- */
function gfApplyAll(){ gfView(); gfGrass(); gfDetail(); gfShadow(); gfGrade(); }
{ const f0=setMap; setMap=function(k){ const r=f0.apply(this,arguments); try{ gfView(); gfGrade(); }catch(e){} return r; }; }
{ const f0=applyCfg; applyCfg=function(path){ const r=f0.apply(this,arguments); try{
    if(!path){ gfApplyAll(); gfLights(); }
    else if(path==='gView') gfView(); else if(path==='gGrass') gfGrass(); else if(path==='gDetail') gfDetail();
    else if(path==='gShadow'){ gfShadow(); gfDetail(); } else if(path==='gLights') gfLights(); else if(path==='gGrade'||path==='realLight'||path==='potato') gfGrade();
    else if(path==='grass'){ CFG.gGrass=CFG.grass?(CFG.gGrass||2):0; gfGrass(); }
    if(path&&path!=='gPreset'&&path!=='gPresetV') CFG.gPreset=gfMatch(); }catch(e){ console.warn('[Bunker] gráficos',e); } return r; }; }
function gfMatch(){ for(const id of GFPO){ const v=GFP[id].v; let ok=true; for(const k in v) if(CFG[k]!==v[k]){ ok=false; break; } if(ok) return id; } return ''; }
function gfPreset(id,quiet){ const P0=GFP[id]; if(!P0) return; const aa0=CFG.gAA, pot0=CFG.potato; Object.assign(CFG,P0.v); CFG.gPreset=id; CFG.grass=CFG.gGrass>0;
  applyCfg(); try{ if(pot0!==CFG.potato) applyPotatoQuiet(); }catch(e){} saveCfg(); try{ syncSettings(); }catch(e){}
  if(!quiet){ try{ toast('Gráficos: '+P0.n+(aa0!==CFG.gAA?' · o antisserrilhado muda quando reabrir o jogo':'')); }catch(e){} } }
function applyPotatoQuiet(){ try{ if(LBUD.on){ LBUD.map=null; lbudScan(true); } }catch(e){} PERF.dyn=1; renderer.setPixelRatio(prTarget()); resize(); }
/* recomendação pelo nome da placa de vídeo */
function gfGpu(){ if(SVGF.gpu) return SVGF.gpu; let s=''; try{ const gl=renderer.getContext(), x=gl.getExtension('WEBGL_debug_renderer_info'); s=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER); }catch(e){} SVGF.gpu=String(s||''); return SVGF.gpu; }
function gfRecommend(){ const g=gfGpu(); const mem=navigator.deviceMemory||8, cpu=navigator.hardwareConcurrency||4;
  if(/swiftshader|llvmpipe|software|basic render/i.test(g)) return 'muitobaixo';
  if(isTouch||mem<=4||cpu<=2) return 'muitobaixo';
  if(/intel|uhd|iris|hd graphics|mali|adreno|powervr|vega [0-9]\b|radeon\(tm\) graphics|radeon graphics/i.test(g)) return 'baixo';
  if(/rtx|rx ?[67][0-9]{3}|radeon pro|apple m[2-9]|arc a7/i.test(g)) return 'alto';
  if(/gtx 16|gtx 10[6-8]|rx ?5[6-9]0|apple m1/i.test(g)) return 'medio';
  return 'medio'; }
/* primeira vez nesta versão: ajusta para o PC (o jogo estava pesado com tudo no máximo) */
v9On('always',()=>{ if(CFG.gPresetV>=1||!renderer) return; CFG.gPresetV=1; const id=gfRecommend(); gfPreset(id,true);
  setTimeout(()=>{ try{ toast('Gráficos ajustados para este PC: '+GFP[id].n+' (mude em Configurações › Vídeo)'); }catch(e){} },2500); });

/* ---------------- tela Configurações › Vídeo ---------------- */
v9Css(`#settings .gf-sec{margin:16px 0 6px;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#a99c8f}
#settings .gf-pre{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:6px 0 4px}
#settings .gf-pre button{all:unset;cursor:pointer;box-sizing:border-box;padding:10px 6px;text-align:center;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.25);font-size:13px;color:#e9e2d2}
#settings .gf-pre button small{display:block;font-size:10px;color:#8f8676;margin-top:3px;line-height:1.25}
#settings .gf-pre button:hover{border-color:rgba(255,255,255,.35)}#settings .gf-pre button.on{border-color:#c9a24a;background:rgba(120,90,30,.35)}
#settings .gf-pre button.rec::after{content:'recomendado';display:block;font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#c9a24a;margin-top:3px}
#settings .gf-note{font-size:11px;color:#8f8676;margin:2px 0 8px}
#settings .gf-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05)}
#settings .gf-row>span{font-size:13px;color:#e9e2d2}#settings .gf-row>span small{display:block;font-size:10.5px;color:#8f8676;margin-top:2px}
#settings .gf-seg{display:flex;flex-wrap:wrap;gap:3px;justify-content:flex-end}
#settings .gf-seg button{all:unset;cursor:pointer;padding:5px 9px;font-size:12px;color:#cfc6b4;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.2)}
#settings .gf-seg button:hover{border-color:rgba(255,255,255,.3)}#settings .gf-seg button.on{color:#14110e;background:#c9a24a;border-color:#c9a24a}
@media (max-width:620px){#settings .gf-pre{grid-template-columns:repeat(3,1fr)}#settings .gf-row{flex-direction:column;align-items:flex-start}}`);
const GF_UI=[
  ['sec','Tela'],['mv','fov'],['mv','quality'],['mv','bright'],
  ['seg','gFps','Limite de FPS','Segurar em 60 deixa o notebook mais frio e o quadro mais estável',[[0,'Livre'],[30,'30'],[60,'60'],[120,'120']]],
  ['mv','autoRes'],['seg','gAA','Antisserrilhado','Bordas lisas. Pesa em telas grandes · muda ao reabrir o jogo',[[false,'Desligado'],[true,'Ligado']]],
  ['sec','Qualidade do mundo'],
  ['seg','gView','Distância de visão','Quanto longe a cidade é desenhada (com neblina no limite) · pesa muito',[[0,'Curta'],[1,'Média'],[2,'Longa'],[3,'Máxima']]],
  ['seg','gShadow','Sombras do sol','Tamanho e suavidade das sombras · pesa muito',[[0,'Desligadas'],[1,'Baixa'],[2,'Média'],[3,'Alta'],[4,'Ultra']]],
  ['seg','gGrass','Grama','Folhas de grama balançando no vento · pesa médio',[[0,'Desligada'],[1,'Pouca'],[2,'Média'],[3,'Densa']]],
  ['seg','gDetail','Detalhes de objetos','Até onde aparecem móveis, entulho e objetos pequenos',[[0,'Baixo'],[1,'Médio'],[2,'Alto'],[3,'Ultra']]],
  ['seg','gLights','Luzes dinâmicas','Postes, lamparinas, faróis e tiros acesos ao mesmo tempo · pesa médio',[[0,'2'],[1,'4'],[2,'7'],[3,'10']]],
  ['mv','hdTex'],['mv','realLight'],['mv','flShadow'],
  ['sec','Efeitos'],
  ['seg','gGrade','Cores realistas','Cores neutras de filme na Sobrevivência · não pesa',[[false,'Desligado'],[true,'Ligado']]],
  ['mv','bloom'],['mv','mblur'],['mv','mblurAmt'],['mv','sharp'],['mv','grain'],['mv','chroma'],
  ['sec','Câmera e tela'],['mv','bob'],['mv','shakeAmt'],['mv','hitm'],['mv','fps'],['mv','potato'],['fs']];
function gfBuildUI(){ const pane=document.querySelector('#settings .setp[data-st="video"]'); if(!pane||pane.dataset.gf) return; pane.dataset.gf='1';
  const old={}; for(const el of pane.querySelectorAll('[data-k]')){ const box=el.tagName==='INPUT'?el.closest('label'):el; old[el.dataset.k]=box; }
  const fs=pane.querySelector('#fs'), fsRow=fs?fs.closest('.row'):null; const frag=document.createDocumentFragment();
  const sec=t=>{ const p=v9El('p','gf-sec'); p.textContent=t; frag.appendChild(p); };
  sec('Predefinição'); const pre=v9El('div','gf-pre'); pre.id='gf-pre'; const rec=gfRecommend();
  for(const id of GFPO){ const b=v9El('button',id===rec?'rec':''); b.type='button'; b.dataset.gp=id; b.innerHTML=GFP[id].n+'<small>'+GFP[id].d+'</small>'; b.addEventListener('click',()=>{ try{ Snd.ui('tab'); }catch(e){} gfPreset(id); }); pre.appendChild(b); }
  frag.appendChild(pre); const note=v9El('p','gf-note'); note.id='gf-note'; frag.appendChild(note);
  for(const it of GF_UI){ if(it[0]==='sec') sec(it[1]);
    else if(it[0]==='mv'){ const el=old[it[1]]; if(el) frag.appendChild(el); }
    else if(it[0]==='fs'){ if(fsRow) frag.appendChild(fsRow); }
    else if(it[0]==='seg'){ const [,k,t,h,opts]=it; const row=v9El('div','gf-row'); row.innerHTML='<span>'+t+'<small>'+h+'</small></span>'; const sg=v9El('div','gf-seg');
      for(const [v,l] of opts){ const b=v9El('button',''); b.type='button'; b.textContent=l; b.dataset.gk=k; b.dataset.gv=JSON.stringify(v); b.addEventListener('click',()=>{ try{ Snd.ui('tab'); }catch(e){} cfgSet(k,v); if(k==='gAA') try{ toast('O antisserrilhado muda quando reabrir o jogo'); }catch(e){} }); sg.appendChild(b); }
      row.appendChild(sg); frag.appendChild(row); } }
  /* o que sobrou (opções de outros módulos, ex.: grama densa antiga) sai da tela: a grama agora é a linha "Grama" */
  for(const k in old){ const el=old[k]; if(el&&!frag.contains(el)&&el.parentNode===pane) el.remove(); }
  pane.textContent=''; pane.appendChild(frag); gfSyncUI(); }
function gfSyncUI(){ const pane=document.querySelector('#settings .setp[data-st="video"]'); if(!pane) return;
  for(const b of pane.querySelectorAll('[data-gk]')){ let v; try{ v=JSON.parse(b.dataset.gv); }catch(e){ v=null; } b.classList.toggle('on',CFG[b.dataset.gk]===v); }
  const cur=gfMatch(); for(const b of pane.querySelectorAll('[data-gp]')) b.classList.toggle('on',b.dataset.gp===cur);
  const n=document.getElementById('gf-note'); if(n){ const g=gfGpu(); n.textContent=(cur?'Usando '+GFP[cur].n+'.':'Personalizado.')+' Recomendado para este PC: '+GFP[gfRecommend()].n+(g?' · '+g.replace(/^ANGLE \(|\)$/g,'').slice(0,70):''); } }
{ const f0=syncSettings; syncSettings=function(){ const r=f0.apply(this,arguments); try{ gfBuildUI(); gfSyncUI(); }catch(e){ console.warn('[Bunker] tela de vídeo',e); } return r; }; }
try{ gfBuildUI(); }catch(e){}
try{ gfApplyAll(); }catch(e){}
CMDS.graficos={d:'graficos [muitobaixo|baixo|medio|alto|ultra] · mostra ou troca a predefinição gráfica',f:a=>{ if(a[0]&&GFP[a[0]]){ gfPreset(a[0]); return; }
  try{ cprint('Predefinição: '+(gfMatch()||'personalizado')+' · recomendado: '+gfRecommend()+' · placa: '+gfGpu()+' · '+GFK.map(k=>k+'='+CFG[k]).join(' ')); }catch(e){} }};
