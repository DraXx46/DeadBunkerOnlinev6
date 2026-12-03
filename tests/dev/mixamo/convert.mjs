// Converte FBX do Mixamo (sem skin) para o esqueleto do Sargento: retarget por delta de rotação no espaço do personagem.
import fs from 'fs';
globalThis.self=globalThis; globalThis.window=globalThis;
globalThis.document={createElementNS:()=>({style:{}}),createElement:()=>({style:{},getContext:()=>null})};
const THREE=await import((process.env.THREE_DIR||'/tmp/fbxtool/node_modules/three')+'/build/three.module.js');
const {FBXLoader}=await import((process.env.THREE_DIR||'/tmp/fbxtool/node_modules/three')+'/examples/jsm/loaders/FBXLoader.js');
const {GLTFLoader}=await import((process.env.THREE_DIR||'/tmp/fbxtool/node_modules/three')+'/examples/jsm/loaders/GLTFLoader.js');
const [,,srcDir,restFbx,outFile]=process.argv;
const nm=n=>n.replace(/^mixamorig:?/,'');
const ab=f=>{const b=fs.readFileSync(f); return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
// alvo
const gl=await new Promise((ok,er)=>new GLTFLoader().parse(ab(new URL('../../../BunkerDosMortos/chars/sargento.glb',import.meta.url).pathname),'',ok,er));
let sm; gl.scene.traverse(o=>{if(o.isSkinnedMesh&&!sm)sm=o;});
const TB=sm.skeleton.bones.map(b=>nm(b.name)); const TI={}; TB.forEach((n,i)=>TI[n]=i);
const TW=sm.skeleton.boneInverses.map(m=>m.clone().invert());
const TWq=TW.map(m=>{const p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(); m.decompose(p,q,s); return q;});
const TWp=TW.map(m=>new THREE.Vector3().setFromMatrixPosition(m));
const TPar=sm.skeleton.bones.map(b=>TB.indexOf(nm(b.parent&&b.parent.isBone?b.parent.name:'')));
// fonte: descanso (pose T) do X Bot
function loadF(f){ return new FBXLoader().parse(ab(f),''); }
function boneMap(obj){ const M={}; obj.traverse(o=>{ if(o.isBone) M[nm(o.name)]=o; }); return M; }
const rest=loadF(restFbx); const RB=boneMap(rest); if(rest.animations[0]){ const mx=new THREE.AnimationMixer(rest); mx.clipAction(rest.animations[0]).play(); mx.setTime(0); } rest.updateMatrixWorld(true);
const hipsParentInv=o=>new THREE.Matrix4().copy(o.Hips.parent.matrixWorld).invert();
function charSpace(B){ const inv=new THREE.Matrix4(); const Q={}, Pp={}; for(const k in B){ const m=new THREE.Matrix4().multiplyMatrices(inv,B[k].matrixWorld); const p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(); m.decompose(p,q,s); Q[k]=q; Pp[k]=p; } return {Q,P:Pp}; }
const SR=charSpace(RB);
const sHip=SR.P.Hips.y, tHip=TWp[TI.Hips].y, scale=tHip/sHip;
console.log('escala',scale.toFixed(5),'quadril fonte',sHip.toFixed(2),'alvo',tHip.toFixed(3));
const FPS=30;
const out={fps:FPS,bones:TB,clips:{}};
const use=TB.filter(n=>SR.Q[n]&&!/(Thumb|Index|Middle|Ring|Pinky)[1-4]$|_End$|^headfront$/.test(n));
out.use=use;
for(const f of fs.readdirSync(srcDir).filter(f=>f.endsWith('.fbx'))){
  const obj=loadF(srcDir+'/'+f); const B=boneMap(obj); const clip=obj.animations[0];
  const mixer=new THREE.AnimationMixer(obj); const act=mixer.clipAction(clip); act.play();
  const N=Math.max(2,Math.round(clip.duration*FPS)); const key=f.replace('.fbx','');
  const Q=new Float32Array(N*use.length*4), H=new Float32Array(N*3); const FL=[], FR=[];
  for(let fi=0;fi<N;fi++){ mixer.setTime(fi/FPS); obj.updateMatrixWorld(true); const S=charSpace(B);
    const Wt={};
    for(const n of TB){ const ti=TI[n]; if(S.Q[n]&&SR.Q[n]){ // delta no espaço do personagem
        const d=S.Q[n].clone().multiply(SR.Q[n].clone().invert()); Wt[n]=d.multiply(TWq[ti]); } }
    use.forEach((n,k)=>{ const ti=TI[n], p=TPar[ti]; let par=new THREE.Quaternion();
      if(p>=0){ let pp=p; while(pp>=0&&!Wt[TB[pp]]) pp=TPar[pp]; par=pp>=0?Wt[TB[pp]].clone():new THREE.Quaternion(); }
      // ossos-pais sem dado (não deve acontecer na cadeia principal)
      const loc=par.invert().multiply(Wt[n]); Q.set([loc.x,loc.y,loc.z,loc.w],(fi*use.length+k)*4); });
    const hp=S.P.Hips.clone().sub(SR.P.Hips).multiplyScalar(scale); H.set([hp.x,hp.y,hp.z],fi*3); FL.push(S.P.LeftFoot.clone().multiplyScalar(scale)); FR.push(S.P.RightFoot.clone().multiplyScalar(scale));
  }
  // continuidade dos quaternions (sem salto de sinal)
  for(let k=0;k<use.length;k++) for(let fi=1;fi<N;fi++){ const a=((fi-1)*use.length+k)*4, b=(fi*use.length+k)*4; if(Q[a]*Q[b]+Q[a+1]*Q[b+1]+Q[a+2]*Q[b+2]+Q[a+3]*Q[b+3]<0) for(let j=0;j<4;j++) Q[b+j]=-Q[b+j]; }
  // período: último quadro igual ao primeiro?
  let dq=0; for(let k=0;k<use.length;k++){ const a=k*4, b=((N-1)*use.length+k)*4; dq=Math.max(dq,1-Math.abs(Q[a]*Q[b]+Q[a+1]*Q[b+1]+Q[a+2]*Q[b+2]+Q[a+3]*Q[b+3])); }
  const P=dq<2e-4?N-1:N;
  // velocidade natural: pé de apoio (o mais baixo) anda para trás na velocidade do corpo
  const vs=[], vd=new THREE.Vector3(); const mL=Math.min(...FL.map(v=>v.y)), mR=Math.min(...FR.map(v=>v.y));
  for(let fi=0;fi<P;fi++){ const f2=(fi+1)%N; for(const [A,m] of [[FL,mL],[FR,mR]]){ if(A[fi].y>m+0.03||A[f2].y>m+0.03) continue; const v=A[f2].clone().sub(A[fi]).multiplyScalar(FPS); v.y=0; vs.push(v.length()); vd.add(v); } }
  if(!vs.length) vs.push(0);
  vs.sort((a,b)=>a-b); const idle=/Idle/.test(key); const tr=vs.slice(Math.floor(vs.length*0.15),Math.ceil(vs.length*0.85)); const spd=idle?0:tr.reduce((a,b)=>a+b,0)/Math.max(1,tr.length); const dir=vd.lengthSq()>1e-8?vd.clone().negate().normalize():new THREE.Vector3(0,0,1);
  // ciclos e fase: esquerdo à frente no sentido do movimento
  const sig=[]; for(let fi=0;fi<P;fi++) sig.push(FL[fi].clone().sub(FR[fi]).dot(dir));
  let zc=0; for(let fi=0;fi<P;fi++){ const a=sig[fi], b=sig[(fi+1)%P]; if(a<0&&b>=0) zc++; }
  const cyc=idle?1:Math.max(1,zc); const Lc=P/cyc; let off=0, best=-1e9; for(let fi=0;fi<Math.ceil(Lc);fi++) if(sig[fi]>best){ best=sig[fi]; off=fi; }
  if(idle) off=0;
  out.clips[key]={n:N,p:P,spd:+spd.toFixed(3),dir:[+dir.x.toFixed(3),+dir.z.toFixed(3)],cyc,off,q:Array.from(Q,v=>Math.round(v*10000)/10000),h:Array.from(H,v=>Math.round(v*1000)/1000)};
  console.log('  ->',key,'P',P,'spd',spd.toFixed(2),'dir',dir.x.toFixed(2),dir.z.toFixed(2),'cyc',cyc,'off',off);
  console.log(key,N,'quadros', 'dur',clip.duration.toFixed(2),'h y min/max',Math.min(...H.filter((_,i)=>i%3==1)).toFixed(3),Math.max(...H.filter((_,i)=>i%3==1)).toFixed(3),'xz',Math.max(...H.filter((_,i)=>i%3!=1).map(Math.abs)).toFixed(3));
}
fs.writeFileSync(outFile,JSON.stringify(out));
console.log('ok',outFile,(fs.statSync(outFile).size/1024).toFixed(0)+' KB','ossos',use.length);
