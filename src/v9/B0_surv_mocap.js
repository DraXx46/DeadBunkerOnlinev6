/* ================= v9 · B0 · ANIMAÇÕES DE CAPTURA (MIXAMO) NO SARGENTO DA TERCEIRA PESSOA =================
   O Sargento já usa o esqueleto padrão do Mixamo, então as animações de captura de movimento entram direto nos ossos.
   · Arquivo `chars/sargento_anim.json` (feito por tests/dev/mixamo/convert.mjs + pack.mjs): 22 ossos do corpo
     (sem dedos), quaternions locais já no espaço do Sargento (retarget por diferença da pose T), quadril em mm.
     Cada clipe guarda a velocidade natural (`spd`, m/s medida pelo pé de apoio), quantos ciclos tem (`cyc`) e o
     quadro em que o pé esquerdo está mais à frente (`off`): todos começam na mesma fase, então dá para misturar.
   · Mistura por direção (frente/trás/esquerda/direita pela velocidade no espaço do corpo) e por marcha (andar,
     trote, corrida) usando a velocidade natural de cada clipe; agachado mistura o conjunto agachado. Uma fase só
     para todos: anda `velocidade / passada misturada` por segundo, então o pé não escorrega.
   · Camadas: pernas + quadril sempre que dá; tronco e braços só desarmado e fora de combate. Com arma/arma branca/
     item na mão, o tronco do AP fica onde estava no mundo (a coluna compensa o quadril novo) e os braços seguem o IK.
   · Volta para o procedural do AP (com mistura suave) no ar, pulando cerca/janela, deslizando, caído, golpe,
     chute, interação, animação de uso e virando parado (o AP planta os pés).
   Console: sv_mocap [0|1]. */
const SVMC={on:true,data:null,loading:false,err:null,ph:0,tI:0,wL:0,wU:0,dirW:{F:1,B:0,L:0,R:0},gw:{},crW:0,armW:0,last:null,dG:new THREE.Vector3()};
const SVMC_SET={ F:['wF','jF','rF'], B:['wB','rB'], L:['wL','rL'], R:['wR','rR'] };
const SVMC_CR={ F:'cF', B:'cB', L:'cL', R:'cR' };
/* braços desarmados andando: amp = quanto fica do balanço da captura, elb = quanto o cotovelo relaxa para a pose parada */
const SVMC_ARM={amp:0.42,elb:0.45};
function svMcLoad(){ if(SVMC.data||SVMC.loading) return; SVMC.loading=true;
  fetch('chars/sargento_anim.json').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(j=>{
    const C={}; for(const id in j.clips){ const c=j.clips[id];
      const dq=Uint8Array.from(atob(c.q),ch=>ch.charCodeAt(0)), dh=Uint8Array.from(atob(c.h),ch=>ch.charCodeAt(0));
      const q=new Int16Array(dq.buffer), h=new Int16Array(dh.buffer);
      const Lc=c.p/c.cyc; C[id]={id,n:c.n,p:c.p,spd:c.spd,cyc:c.cyc,off:c.off,Lc,stride:c.spd*Lc/j.fps,q,h}; C[id].avg=svMcAvg(q,c.p,j.use.length); }
    SVMC.data={fps:j.fps,use:j.use,clips:C,nb:j.use.length}; SVMC.armK=j.use.map(n=>/^(Left|Right)(Shoulder|Arm|ForeArm|Hand)$/.test(n)?(/ForeArm/.test(n)?2:1):0); SVMC.loading=false; console.log('[Bunker] animações de captura:',Object.keys(C).length,'clipes');
  }).catch(e=>{ SVMC.err=String(e); SVMC.loading=false; console.warn('[Bunker] animações de captura não carregaram',e); }); }
svMcLoad();
/* pose média de cada osso no clipe (centro do balanço): serve para diminuir o balanço dos braços sem mudar a postura */
function svMcAvg(q,p,nb){ const a=new Float32Array(nb*4); for(let k=0;k<nb;k++){ let x=0,y=0,z=0,w=0; const o=k*4;
    for(let f=0;f<p;f++){ const i=(f*nb+k)*4; let qx=q[i],qy=q[i+1],qz=q[i+2],qw=q[i+3]; if(x*qx+y*qy+z*qz+w*qw<0){ qx=-qx; qy=-qy; qz=-qz; qw=-qw; } x+=qx; y+=qy; z+=qz; w+=qw; }
    const l=Math.hypot(x,y,z,w)||1; a[o]=x/l; a[o+1]=y/l; a[o+2]=z/l; a[o+3]=w/l; } return a; }

/* ---------- amostra: soma ponderada de um clipe na fase (0..1) ---------- */
const SVMC_ACC={q:null,m:null,h:new Float32Array(3),w:0};
function svMcAccInit(nb){ if(!SVMC_ACC.q||SVMC_ACC.q.length!==nb*4){ SVMC_ACC.q=new Float32Array(nb*4); SVMC_ACC.m=new Float32Array(nb*4); } SVMC_ACC.q.fill(0); SVMC_ACC.m.fill(0); SVMC_ACC.h.fill(0); SVMC_ACC.w=0; }
function svMcAdd(c,fr,w,keep){ if(!c||w<=1e-4) return; const D=SVMC.data, nb=D.nb, p=c.p; fr=((fr%p)+p)%p; const f0=Math.floor(fr), f1=(f0+1)%p, a=fr-f0, A=SVMC_ACC.q, M=SVMC_ACC.m;
  for(let k=0;k<nb;k++){ const i0=(f0*nb+k)*4, i1=(f1*nb+k)*4; let x0=c.q[i0],y0=c.q[i0+1],z0=c.q[i0+2],w0=c.q[i0+3]; let x1=c.q[i1],y1=c.q[i1+1],z1=c.q[i1+2],w1=c.q[i1+3];
    if(x0*x1+y0*y1+z0*z1+w0*w1<0){ x1=-x1; y1=-y1; z1=-z1; w1=-w1; }
    let x=x0+(x1-x0)*a, y=y0+(y1-y0)*a, z=z0+(z1-z0)*a, ww=w0+(w1-w0)*a; const o=k*4;
    if(A[o]*x+A[o+1]*y+A[o+2]*z+A[o+3]*ww<0){ x=-x; y=-y; z=-z; ww=-ww; }
    const s=w/32767; A[o]+=x*s; A[o+1]+=y*s; A[o+2]+=z*s; A[o+3]+=ww*s;
    /* média (centro do balanço): parado = a própria pose; andando = média do clipe */
    if(keep){ x*=s; y*=s; z*=s; ww*=s; } else { x=c.avg[o]*w; y=c.avg[o+1]*w; z=c.avg[o+2]*w; ww=c.avg[o+3]*w; }
    if(M[o]*x+M[o+1]*y+M[o+2]*z+M[o+3]*ww<0){ x=-x; y=-y; z=-z; ww=-ww; } M[o]+=x; M[o+1]+=y; M[o+2]+=z; M[o+3]+=ww; }
  const H=SVMC_ACC.h; for(let j=0;j<3;j++) H[j]+=(c.h[f0*3+j]+(c.h[f1*3+j]-c.h[f0*3+j])*a)*0.001*w; SVMC_ACC.w+=w; }
function svMcAtPhase(c,ph,w){ if(c) svMcAdd(c,c.off+ph*c.Lc,w); }

/* ---------- pesos: direção e marcha ---------- */
function svMcDirs(lx,lz,dt){ const s=Math.hypot(lx,lz), W={F:0,B:0,L:0,R:0};
  if(s<0.15){ const d=SVMC.dirW; return d; }
  /* ângulo no espaço do corpo: 0 = frente, +90° = esquerda (x+ do modelo) */
  const a=Math.atan2(lx,lz), ax=[['F',0],['L',Math.PI/2],['B',Math.PI],['R',-Math.PI/2]];
  for(const [k,t] of ax){ let d=Math.abs(svTpWrap(a-t)); W[k]=Math.max(0,1-d/(Math.PI/2)); }
  /* costas-diagonal: trás + lado */
  const tot=W.F+W.B+W.L+W.R||1; const k=1-Math.exp(-dt*10), D=SVMC.dirW;
  for(const n in W){ D[n]+=(W[n]/tot-D[n])*k; } return D; }
function svMcGait(list,s){ const C=SVMC.data.clips, out=list.map(()=>0); const sp=list.map(id=>C[id]?C[id].spd:1);
  if(s<=sp[0]){ out[0]=1; return out; } for(let i=0;i<list.length-1;i++){ const a=sp[i], b=sp[i+1]; if(s<=b){ const t=b-a>0.05?(s-a)/(b-a):1; out[i]=1-t; out[i+1]=t; return out; } }
  out[list.length-1]=1; return out; }

/* ---------- pose do quadro (fica em SVMC_ACC) ---------- */
function svMcPose(S,dt,armed){ const D=SVMC.data, C=D.clips; svMcAccInit(D.nb);
  /* velocidade no espaço do modelo: frente = +z, esquerda = +x */
  const lz=S.vf||0, lx=-(S.vs||0), s=Math.hypot(lx,lz);
  const dirs=svMcDirs(lx,lz,dt);
  const crT=clamp(S.cr||0,0,1); SVMC.crW+=(crT-SVMC.crW)*(1-Math.exp(-dt*9)); const cr=SVMC.crW;
  const mvT=svTpSS(0.08,0.55,s); SVMC.mv=(SVMC.mv||0)+(mvT-(SVMC.mv||0))*(1-Math.exp(-dt*8)); const mv=SVMC.mv;
  /* marcha por direção (correr com Shift empurra para a corrida) */
  const sG=S.spr?Math.max(s,3.2):s; const items=[]; let strideW=0, wsum=0;
  for(const d of ['F','B','L','R']){ const wd=dirs[d]; if(wd<1e-3) continue; const L=SVMC_SET[d], g=svMcGait(L,sG);
    L.forEach((id,i)=>{ const w=wd*g[i]*(1-cr)*mv; if(w>1e-3){ items.push([C[id],w]); strideW+=C[id].stride*w; wsum+=w; } });
    const ci=C[SVMC_CR[d]]; const wc=wd*cr*mv; if(ci&&wc>1e-3){ items.push([ci,wc]); strideW+=ci.stride*wc; wsum+=wc; } }
  /* fase única: ciclos por segundo = velocidade / passada */
  const stride=wsum>0?strideW/wsum:1.2; const f=clamp(s/Math.max(0.3,stride),0,2.6); SVMC.ph=(SVMC.ph+f*dt)%1;
  for(const [c,w] of items) svMcAtPhase(c,SVMC.ph,w);
  /* parado: respiração própria (outra com arma) */
  SVMC.tI+=dt; const iw=1-mv; if(iw>1e-3){ SVMC.armW+=((armed?1:0)-SVMC.armW)*(1-Math.exp(-dt*4));
    const iA=C.iA, iB=C.iB, cI=C.cI, ft=SVMC.tI*D.fps;
    if(iA) svMcAdd(iA,ft,iw*(1-cr)*(1-SVMC.armW),1); if(iB) svMcAdd(iB,ft,iw*(1-cr)*SVMC.armW,1); if(cI) svMcAdd(cI,ft,iw*cr,1); }
  const A=SVMC_ACC.q, M=SVMC_ACC.m; for(let k=0;k<D.nb;k++){ const o=k*4, l=Math.hypot(A[o],A[o+1],A[o+2],A[o+3])||1; A[o]/=l; A[o+1]/=l; A[o+2]/=l; A[o+3]/=l;
    const lm=Math.hypot(M[o],M[o+1],M[o+2],M[o+3])||1; M[o]/=lm; M[o+1]/=lm; M[o+2]/=lm; M[o+3]/=lm; }
  /* braços desarmados no andar normal: a captura do trote bombeia os braços como corrida. Fica ~40% do balanço em volta
     do centro e o cotovelo relaxa um pouco para a pose parada; correndo (Shift) volta ao balanço inteiro */
  const runW=svTpSS(3.5,4.4,sG)*(1-cr), amp=lerp(SVMC_ARM.amp,1,runW), rel=SVMC_ARM.elb*(1-runW)*mv, iAv=C.iA&&C.iA.avg;
  if(amp<0.999||rel>0.001){ for(let k=0;k<D.nb;k++){ const ak=SVMC.armK&&SVMC.armK[k]; if(!ak) continue; const o=k*4;
      _mcQ.set(A[o],A[o+1],A[o+2],A[o+3]); _mcQ2.set(M[o],M[o+1],M[o+2],M[o+3]); if(ak===2&&iAv&&rel>0.001) _mcQ2.slerp(_mcQ3.set(iAv[o],iAv[o+1],iAv[o+2],iAv[o+3]),rel);
      _mcQ2.slerp(_mcQ,amp); A[o]=_mcQ2.x; A[o+1]=_mcQ2.y; A[o+2]=_mcQ2.z; A[o+3]=_mcQ2.w; } }
  if(SVMC_ACC.w>0){ const H=SVMC_ACC.h; H[0]/=SVMC_ACC.w; H[1]/=SVMC_ACC.w; H[2]/=SVMC_ACC.w; }
  return SVMC_ACC; }

/* ---------- quando usar ---------- */
function svMcWants(rp,S){ if(!SVMC.on||!SVMC.data||!S) return {leg:0,up:0};
  const p=rp.parts; if(!p||!p.mx||!p.mxBones) return {leg:0,up:0};
  let leg=1; if(S.down||S.vault||S.slide>=0||S.mel||S.kn>0||S.air||(S.ia&&S.ia.w>0.05)) leg=0;
  const mine=rp.peer==='_tps'; if(mine&&typeof SVKK!=='undefined'&&SVKK.t>=0&&SVKK.t<=(SVKK.T||1)) leg=0; if(!mine&&rp.svKt!=null) leg=0;
  if(SVTP.landT!=null&&SVTP.landT<0.35) leg=0;
  /* virando parado: o AP planta os pés */
  if((S.spd||0)<0.35&&(SVTP.aStep>0||Math.abs(svTpWrap((SVTP.aF==null?SVTP.F:SVTP.aF)-SVTP.F))>0.06)) leg=0;
  const cls=S.cls||'none'; let up=leg&&cls==='none'&&!S.cmb&&!S.use&&!(rp.svAk>0.05)&&!(mine&&typeof SVH!=='undefined'&&SVH.fists)?1:0;
  return {leg,up}; }

/* ---------- aplica nos ossos (depois do AP) ---------- */
const _mcQ=new THREE.Quaternion(), _mcQ2=new THREE.Quaternion(), _mcQ3=new THREE.Quaternion(), _mcHw=new THREE.Quaternion(), _mcSw=new THREE.Quaternion(), _mcV=new THREE.Vector3(), _mcP0=new THREE.Vector3(), _mcP1=new THREE.Vector3();
function svMcApply(rp){ const S=SVTP.S; if(!S) return; let dt=SVMC.last!=null?SVTP.t-SVMC.last:1/60; if(!(dt>0)) dt=0; dt=Math.min(dt,0.05); SVMC.last=SVTP.t;   /* o osso é montado 2× por quadro: a 2ª vez repete a pose sem avançar */
  const W=svMcWants(rp,S); const kL=1-Math.exp(-dt*(W.leg>SVMC.wL?7:12)), kU=1-Math.exp(-dt*(W.up>SVMC.wU?6:12));
  SVMC.wL+=(W.leg-SVMC.wL)*kL; SVMC.wU+=(Math.min(W.up*(1-SVMC.crW),SVMC.wL)-SVMC.wU)*kU;   /* agachado: os braços da captura seguram uma tocha, fica o do AP */
  const wL=SVMC.wL, wU=SVMC.wU; if(wL<0.003){ SVMC.ph=(SVMC.ph+dt*1.2)%1; SVMC.dG.set(0,0,0); return; }
  const p=rp.parts, B=p.mxBones, Dm=MXC.data[p.cid]; if(!Dm) return; const I=Dm.idx, D=SVMC.data;
  if(!SVMC.bi||SVMC.bcid!==p.cid){ SVMC.bi=D.use.map(n=>I[n]); SVMC.bcid=p.cid; }
  const armed=(S.cls||'none')!=='none';
  const A=svMcPose(S,dt,armed).q, H=SVMC_ACC.h;
  const iH=I.Hips, iS=I.Spine, hb=B[iH], sb=B[iS], s2=B[I.Spine2!=null?I.Spine2:iS];
  /* onde o peito estava (antes da captura): a arma e as mãos seguem o peito que aparece */
  s2.getWorldPosition(_mcP0);
  /* mundo da coluna antes (para manter o tronco do AP onde está) */
  _mcSw.copy(hb.quaternion).multiply(sb.quaternion);
  const isLeg=n=>/^(Hips|LeftUpLeg|LeftLeg|LeftFoot|LeftToeBase|RightUpLeg|RightLeg|RightFoot|RightToeBase)$/.test(n);
  const isUp=n=>/^(Spine|Spine1|Spine2|LeftShoulder|LeftArm|LeftForeArm|LeftHand|RightShoulder|RightArm|RightForeArm|RightHand)$/.test(n);
  for(let k=0;k<D.nb;k++){ const n=D.use[k], bi=SVMC.bi[k]; if(bi==null) continue; const w=isLeg(n)?wL:isUp(n)?wU:0; if(w<0.003) continue;
    const o=k*4; _mcQ.set(A[o],A[o+1],A[o+2],A[o+3]); B[bi].quaternion.slerp(_mcQ,w); }
  /* quadril: posição do descanso + desvio da captura */
  const hr=Dm.lp[iH]; _mcV.set(hr.x+H[0],hr.y+H[1],hr.z+H[2]); hb.position.lerp(_mcV,wL);
  /* tronco do AP: a coluna compensa o quadril novo na parte que não é captura */
  if(wU<0.999){ _mcQ2.copy(hb.quaternion).invert().multiply(_mcSw); sb.quaternion.slerp(_mcQ2,1-wU); }
  /* quanto o peito andou (no espaço do boneco): o AP soma isso na arma/objeto da mão, senão a arma fica onde o peito do AP estaria e os braços esticam */
  hb.updateMatrixWorld(true); s2.getWorldPosition(_mcP1); rp.g.worldToLocal(_mcP0); rp.g.worldToLocal(_mcP1); SVMC.dG.subVectors(_mcP1,_mcP0);
}
{ const bp0=svTpBonesPost; svTpBonesPost=function(rp){ bp0.apply(this,arguments); try{ if(SVTP.on&&typeof TPS!=='undefined'&&rp===TPS.rp) svMcApply(rp); }catch(e){ if(!SVMC.warned){ SVMC.warned=1; console.warn('[Bunker] animações de captura',e); } } }; }
v9On('reset',()=>{ SVMC.wL=0; SVMC.wU=0; SVMC.dG.set(0,0,0); SVMC.last=null; SVMC.ph=0; });
CMDS.sv_mocap={cheat:0,d:'sv_mocap [0|1] · animações de captura (Mixamo) no Sargento da terceira pessoa',f:a=>{ if(a[0]!=null) SVMC.on=a[0]!=='0'; cprint('captura: '+(SVMC.on?'ligada':'desligada')+(SVMC.data?' · '+Object.keys(SVMC.data.clips).length+' clipes':SVMC.err?' · erro '+SVMC.err:' · carregando')); }};
