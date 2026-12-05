/* ================= v9 · SOBREVIVÊNCIA: ZUMBI COM MODELO 3D DA MESHY (BE) =================
   Só troca o VISUAL dos zumbis da Sobrevivência pelo modelo "Zumbi comum" feito na Meshy (chars/zumbi_comum.glb,
   10 mil triângulos, textura 1024). Animações, IA, tiros, hitbox, rastejar, cabeça que estoura, ragdoll: tudo igual.
   · o zumbi continua montado com as peças de sempre (quadril, tronco, peito, pescoço, cabeça, ombro, cotovelo, coxa,
     joelho) e o jogo continua animando essas peças; elas só não são mais desenhadas (continuam valendo para o tiro).
   · cada osso do modelo copia a rotação da peça correspondente. O modelo foi riggado em pose A; cada osso recebe uma
     correção fixa para que a peça "parada" (braço caído, perna reta, tronco em pé) case com o osso.
   · peça escondida pelo jogo (cabeça que estoura, pernas que caem) encolhe o osso dela e tudo que vem depois.
   · enfeites de tipo continuam aparecendo por cima do modelo: dinamites do homem-bomba, bolhas do gordo, couraça do
     blindado, bolhas de gás e a bolsa do cuspidor. Brutamontes e gordo usam o mesmo modelo, só maior/mais largo.
   · cachorro, chefes e o sósia continuam como antes. Fora da Sobrevivência nada muda.
   · console: sv_zmodelo [0|1] liga/desliga (vale para os zumbis que nascerem depois). */
const ZM3D={on:true,url:'chars/zumbi_comum.glb',data:null,loading:false,fail:false,hid:new WeakSet(),err:0};
const _zmQ=new THREE.Quaternion(), _zmQ2=new THREE.Quaternion(), _zmV=new THREE.Vector3(), _zmUp=new THREE.Vector3(0,1,0), _zmDn=new THREE.Vector3(0,-1,0);

function zm3dLoad(){ if(ZM3D.data||ZM3D.loading||ZM3D.fail||!THREE.GLTFLoader) return; ZM3D.loading=true;
  new THREE.GLTFLoader().load(ZM3D.url,gl=>{ try{ ZM3D.data=zm3dPrep(gl); console.log('[Bunker] zumbi 3D pronto:',ZM3D.data.n,'ossos'); }catch(e){ ZM3D.fail=true; console.warn('[Bunker] zumbi 3D',e); } ZM3D.loading=false; },
    null,e=>{ ZM3D.fail=true; ZM3D.loading=false; console.warn('[Bunker] zumbi 3D não carregou',e); }); }

function zm3dPrep(gl){ let sm=null; gl.scene.traverse(o=>{ if(o.isSkinnedMesh&&!sm) sm=o; }); if(!sm) throw new Error('GLB sem malha com esqueleto');
  gl.scene.updateMatrixWorld(true);
  const sk=sm.skeleton, bones=sk.bones, n=bones.length, names=bones.map(b=>b.name.replace(/^mixamorig:?/,''));
  const idx={}; names.forEach((nm,i)=>idx[nm]=i);
  const par=bones.map(b=>bones.indexOf(b.parent));
  const restW=sk.boneInverses.map(m=>new THREE.Matrix4().copy(m).invert());
  const rp=[], rq=[], lp=[], lq=[];
  for(let i=0;i<n;i++){ const p=new THREE.Vector3(), q=new THREE.Quaternion(), s=new THREE.Vector3(); restW[i].decompose(p,q,s); rp.push(p); rq.push(q);
    const L=par[i]>=0?new THREE.Matrix4().copy(restW[par[i]]).invert().multiply(restW[i]):restW[i].clone(); const p2=new THREE.Vector3(), q2=new THREE.Quaternion(), s2=new THREE.Vector3(); L.decompose(p2,q2,s2); lp.push(p2); lq.push(q2); }
  // ordem pai → filho
  const depth=i=>{ let d=0; for(let p=par[i];p>=0;p=par[p]) d++; return d; }; const order=[...Array(n).keys()].sort((a,b)=>depth(a)-depth(b));
  // no jogo a perna/braço "L" fica em x<0; o lado do Mixamo que cai em x<0 vira o L do jogo
  const sideL=(idx.LeftArm!=null&&rp[idx.LeftArm].x<0)?'Left':'Right', sideR=sideL==='Left'?'Right':'Left';
  const map=[]; const put=(bn,key,child,dir)=>{ const i=idx[bn], c=idx[child]; if(i==null) return; let C=new THREE.Quaternion();
    if(dir&&c!=null){ _zmV.copy(rp[c]).sub(rp[i]); if(_zmV.lengthSq()>1e-8) C.setFromUnitVectors(_zmV.normalize(),dir); } map[i]={key,C}; };
  put('Hips','hips',null,null);
  put('Spine','spine','Spine1',_zmUp); put('Spine1','spine','Spine2',_zmUp); put('Spine2','chest','Neck',_zmUp);
  put('Neck','neckP','Head',_zmUp); put('Head','headP','HeadTop_End',_zmUp);
  for(const [side,g] of [[sideL,'L'],[sideR,'R']]){
    put(side+'Arm','arm'+g+'.sh',side+'ForeArm',_zmDn); put(side+'ForeArm','arm'+g+'.el',side+'Hand',_zmDn);
    put(side+'UpLeg','leg'+g+'.th',side+'Leg',_zmDn); put(side+'Leg','leg'+g+'.kn',side+'Foot',_zmDn); }
  const tex=sm.material&&sm.material.map; if(tex){ tex.encoding=THREE.LinearEncoding; tex.needsUpdate=true; try{ tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); }catch(e){} }
  const geo=sm.geometry; geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0.9,0),1.7);   // a pose muda; esfera folgada para não sumir na borda da tela
  const hipY=idx.Hips!=null?rp[idx.Hips].y:0.95;
  return {n,names,par,order,rp,rq,lp,lq,map,inv:sk.boneInverses,bind:sm.matrixWorld.clone(),geo,tex,s:hipY>0.3?0.95/hipY:1}; }

/* ---------- quais zumbis usam o modelo ---------- */
function zm3dWants(z){ return ZM3D.on&&CUR==='surv'&&!!ZM3D.data&&z&&z.g&&z.hips&&z.kind!=='dog'&&z.kind!=='mega'&&z.kind!=='dopple'&&!z.dopple&&!z.boss&&z.bossKi==null; }
/* enfeite de tipo que fica à mostra por cima do modelo (dinamites/fita do homem-bomba, bolhas do gordo) */
function zm3dKeep(z,o){ const m=o.material; if(!m) return false; const extra=(z.mats||[]).indexOf(m); if(extra>=4) return true;
  return z.kind==='bomber'&&m.color&&m.color.getHex()===0x2a2a24; }

/* esconde as peças desenhadas (antes de virarem a malha única do zSkin) e põe o modelo no lugar */
{ const zs0=zSkin; zSkin=function(z){ try{ if(zm3dWants(z)&&!z._zm) zm3dAttach(z); }catch(e){ if(!ZM3D.err++) console.warn('[Bunker] zumbi 3D',e); } return zs0.apply(this,arguments); }; }
function zm3dAttach(z){ const D=ZM3D.data, g=z.g;
  g.traverse(o=>{ if(o.isMesh&&!o.isSkinnedMesh&&!zm3dKeep(z,o)){ o.visible=false; ZM3D.hid.add(o); } });
  const rig=new THREE.Group(); rig.name='zmRig'; rig.scale.setScalar(D.s); g.add(rig);
  const bones=[]; for(let i=0;i<D.n;i++){ const b=new THREE.Bone(); b.position.copy(D.rp[i]); b.quaternion.copy(D.rq[i]); rig.add(b); bones.push(b); }
  const skel=new THREE.Skeleton(bones,D.inv);
  const mat=new THREE.MeshPhongMaterial({map:D.tex,skinning:true,shininess:6,specular:0x141414});
  const sm=new THREE.SkinnedMesh(D.geo,mat); sm.castShadow=true; rig.add(sm); sm.bind(skel,D.bind);
  (z.mats||(z.mats=[])).push(mat);
  // peça → objeto do jogo (o peito separado pelo 60_zrag, se existir, entra na hora)
  z._zm={rig,sm,skel,bones,obj:new Array(D.n),q:new Array(D.n),p:new Array(D.n),hide:new Uint8Array(D.n)};
  for(let i=0;i<D.n;i++){ z._zm.q[i]=new THREE.Quaternion(); z._zm.p[i]=new THREE.Vector3(); }
  zm3dPose(z); }
function zm3dObj(z,key){ if(key==='chest') return z._chestP||z.spine; const k=key.split('.'); return k[1]?(z[k[0]]&&z[k[0]][k[1]]):z[k[0]]; }
/* rotação da peça no espaço do zumbi (z.g); devolve false se ela (ou um pai dela) está escondida */
function zm3dGroupQ(o,g,out){ out.identity(); let vis=true; for(let p=o;p&&p!==g;p=p.parent){ out.premultiply(p.quaternion); if(!p.visible) vis=false; } return vis; }

function zm3dPose(z){ const D=ZM3D.data, M=z._zm; if(!D||!M) return; const g=z.g;
  for(const i of D.order){ const pi=D.par[i], mp=D.map[i]; let hidden=pi>=0?M.hide[pi]:0;
    if(mp){ const o=zm3dObj(z,mp.key); if(o){ if(!zm3dGroupQ(o,g,_zmQ)) hidden=1; M.q[i].copy(_zmQ).multiply(mp.C).multiply(D.rq[i]); }
      else if(pi>=0) M.q[i].copy(M.q[pi]).multiply(D.lq[i]); else M.q[i].copy(D.rq[i]); }
    else if(pi>=0) M.q[i].copy(M.q[pi]).multiply(D.lq[i]); else M.q[i].copy(D.rq[i]);
    if(pi>=0) M.p[i].copy(D.lp[i]).applyQuaternion(M.q[pi]).add(M.p[pi]);
    else { M.p[i].copy(D.rp[i]); const h=z.hips; if(h) M.p[i].add(_zmV.set(h.position.x,h.position.y-0.95,h.position.z).multiplyScalar(1/D.s)); }
    M.hide[i]=hidden; const b=M.bones[i]; b.position.copy(M.p[i]); b.quaternion.copy(M.q[i]); b.scale.setScalar(hidden?1e-4:1); } }

/* a pose é copiada depois de toda a animação do quadro (ragdoll e suavizador inclusos), antes de desenhar */
v9On('always',()=>{ if(CUR!=='surv') return; for(const z of zombies){ if(!z._zm||!z.g) continue;
  try{ if(z.g.visible!==false) zm3dPose(z); }catch(e){ if(!ZM3D.err++) console.warn('[Bunker] zumbi 3D (pose)',e); } } });
/* zumbi que nasceu antes do modelo terminar de carregar: refaz a malha única com o modelo */
v9On('always',()=>{ if(CUR!=='surv'||!ZM3D.data) return; let k=0; for(const z of zombies){ if(z._zm||z.dead||!zm3dWants(z)) continue;
  try{ zUnskin(z); zSkin(z); }catch(e){ if(!ZM3D.err++) console.warn('[Bunker] zumbi 3D (troca)',e); } if(++k>=4) break; } });
zm3dLoad();

/* pernas que caem (rastejante) continuam aparecendo no chão */
{ const cb0=cloneBare; cloneBare=function(o){ const c=cb0.apply(this,arguments); try{ let had=false; o.traverse(n=>{ if(ZM3D.hid.has(n)) had=true; }); if(had) c.traverse(n=>{ if(n.isMesh) n.visible=true; }); }catch(e){} return c; }; }

CMDS.sv_zmodelo={d:'sv_zmodelo [0|1] · zumbis da Sobrevivência com o modelo 3D novo (vale para os que nascerem depois)',f:a=>{ ZM3D.on=a[0]==null?!ZM3D.on:a[0]!=='0'; cprint('Modelo 3D dos zumbis: '+(ZM3D.on?'ligado':'desligado')+(ZM3D.data?'':' (ainda carregando)')); }};
