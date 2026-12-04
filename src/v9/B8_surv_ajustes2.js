/* ==== B8 — pedidos de 04/12 à tarde ====
   1. Lanterna na terceira pessoa: a luz saía da câmera, que fica atrás do personagem (iluminava as costas dele e jogava a
      sombra do corpo para a frente). Agora sai do peito, um pouco à frente da arma, e aponta para onde a mira aponta.
   2. Lamparina ilumina até ~20 m (antes 11 m com queda forte).
   3. E com arma branca na mão: a pose parada segurando a arma (HQ idle) contava como "ocupado" quando havia arma de fogo na
      mochila de armas (o 87 só liberava com Wp.inv vazio), então E não abria nada. Pose parada nunca conta como ocupado.
   4. Zumbi morto se decompõe antes de sumir: escurece, murcha, escorre um líquido escuro, sobem moscas/poeira e ele derrete
      no chão (~2,2 s) em vez de sumir de uma vez.
   5. Salvar tudo ao sair: além do que o A8 e os módulos já guardavam, agora entram a posição dos carros que você tirou da
      vaga (antes voltavam para a vaga), onde estava cada zumbi (dormindo, andando e acordados), as hordas e o clima. */

const SVK8={dk:[],force:0,carQ:null,_v:new THREE.Vector3(),_f:new THREE.Vector3(),_r:new THREE.Vector3()};

/* ---------------- 1. lanterna na terceira pessoa ---------------- */
{ const u0=updateFlash; updateFlash=function(dt){ const r=u0.apply(this,arguments);
    try{ if(flashL.intensity>0&&typeof tpsLive==='function'&&tpsLive()&&TPS.eye&&!(typeof V9CAM!=='undefined'&&V9CAM.fn)){
        const f=SVK8._f.set(0,0,-1).applyQuaternion(camera.quaternion); const fh=Math.hypot(f.x,f.z)||1, fx=f.x/fh, fz=f.z/fh;
        const side=(typeof TPS.sh==='number'?(TPS.sh>=0?1:-1):1), rx=-fz*side, rz=fx*side;   /* lado da arma */
        const o=SVK8._v.copy(TPS.eye); o.x+=fx*0.72+rx*0.16; o.z+=fz*0.72+rz*0.16; o.y-=0.28;
        flashL.position.copy(o); flashHot.position.copy(o);
        /* aponta para o mesmo ponto da mira (a câmera olha por cima do ombro) */
        const t=SVK8._r.copy(camera.position).addScaledVector(f,14); flashL.target.position.copy(t); flashL.target.updateMatrixWorld(); flashHot.target.position.copy(t); flashHot.target.updateMatrixWorld(); } }catch(e){}
    return r; }; }

/* ---------------- 2. lamparina mais forte ---------------- */
{ const a0=svDnApply; svDnApply=function(){ const r=a0.apply(this,arguments);
    try{ if(SVDN.pool) SVDN.pool.forEach((l,i)=>{ const q=SVDN.lamps[i]; if(q&&q.k==='lamp'){ l.distance=24; l.decay=1.15; l.intensity=(q.L.I||0)*1.3; } else if(l.decay!==2) l.decay=2; }); }catch(e){}
    return r; }; }

/* ---------------- 3. E com arma branca na mão ---------------- */
{ const b0=busy; busy=function(){ if(CUR==='surv'&&HFX.on&&HQS.q&&HQS.q.idle){ HFX.on=false; try{ return b0.apply(this,arguments); } finally{ HFX.on=true; } } return b0.apply(this,arguments); }; }

/* ---------------- 4. decomposição do zumbi ---------------- */
const SVDK_DARK=new THREE.Color(0x1d140c);
/* quando o corpo some sozinho: ragdoll (60) no fim do ZRAG.life, os outros em 4,5 s (estado 'dying') */
function svDkEnd(z){ return z._zr?ZRAG.life-0.9:4.5; }   /* ragdoll: antes do afundar do 60 */
function svDkOn(){ return G.state==='playing'&&!SVK8.force; }
/* o fim natural do corpo passa pela decomposição; limpeza do mapa (campanha nova, troca de mapa) tira na hora */
{ const r0=removeZombie; removeZombie=function(z){
    if(z&&!z._dkDone&&z.state==='dying'&&z.root&&svDkOn()&&(z.t||0)>=svDkEnd(z)-0.05&&zombies.includes(z)){ if(!z._dk) svDkStart(z); return; }
    return r0.apply(this,arguments); }; }
/* o 60 afunda o corpo congelado no fim: durante a decomposição o corpo derrete no lugar */
{ const d0=zDeathPose; zDeathPose=function(z){ const r=d0.apply(this,arguments); try{ if(z._dk&&z._zr&&z._zr.frozen&&z.g&&z.root) z.g.position.y=-z.root.position.y; }catch(e){} return r; }; }
function svDkStart(z){ const D=z._dk={t:0,map:CUR,x:z.pos.x,z:z.pos.z,c:(z.mats||[]).map(m=>m&&m.color?m.color.clone():null),pool:false,fl:0};
  try{ Snd.flesh(z.pos.x,z.pos.z); }catch(e){} }
function svDkTick(z,dt){ const D=z._dk, T=2.2; D.t+=dt; const p=Math.min(1,D.t/T), e=p*p*(3-2*p);
  /* cor: carne escurece e fica marrom */
  (z.mats||[]).forEach((m,i)=>{ const c=D.c[i]; if(c&&m.color){ m.color.copy(c).lerp(SVDK_DARK,Math.min(1,e*1.4)*0.92); } if(m.emissive) m.emissive.multiplyScalar(0.9); });
  /* murcha e derrete no chão */
  /* o corpo caído já é baixo: murcha até a metade e só no fim (últimos 20%) afunda de vez no líquido */
  const e1=Math.min(1,p/0.8), m1=e1*e1*(3-2*e1), e2=p>0.8?(p-0.8)/0.2:0;
  const sy=Math.max(0.02,(1-0.5*m1)*(1-e2*0.96)), sxz=1+0.12*m1+0.1*e2; const G0=z.g, s0=D.s0||(D.s0=G0.scale.clone());   /* a raiz fica na origem do mundo: escala no grupo do corpo (origem no chão, embaixo dele) */
  G0.scale.set(s0.x*sxz,s0.y*sy,s0.z*sxz);
  /* líquido escuro e moscas/poeira */
  if(!D.pool&&D.t>0.15){ D.pool=true; try{ bloodPool(D.x,D.z,1.3+Math.random()*0.6); }catch(e2){} }
  /* respingos pequenos do líquido saindo (poucos: as partículas do jogo são cubinhos) */
  D.fl-=dt; if(D.fl<=0&&p<0.8){ D.fl=0.3; try{ emit('blood',D.x+(Math.random()-0.5)*0.8,0.08,D.z+(Math.random()-0.5)*0.8,1,0.35,0.45); }catch(e2){} }
  if(p>=1){ z._dkDone=true; removeZombie(z); } }
v9On('frame',dt=>{ for(const z of zombies.slice()){ if(!z._dk) continue; if(z._dk.map!==CUR||G.state==='menu'){ z._dkDone=true; removeZombie(z); continue; } if(G.state!=='playing') continue; try{ svDkTick(z,Math.min(dt||0.016,0.05)); }catch(e){ z._dkDone=true; removeZombie(z); } } });
/* limpezas em massa tiram na hora */
{ const f0=svPopInit; svPopInit=function(){ SVK8.force++; try{ return f0.apply(this,arguments); } finally{ SVK8.force--; } }; }
{ const f0=svBegin; svBegin=function(){ SVK8.force++; try{ return f0.apply(this,arguments); } finally{ SVK8.force--; } }; }
{ const s0=setMap; setMap=function(){ SVK8.force++; try{ return s0.apply(this,arguments); } finally{ SVK8.force--; } }; }

/* ---------------- 5. salvar tudo ---------------- */
const svK8R2=v=>Math.round(v*100)/100;
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments);
    try{ /* carros fora da vaga */ d.carpos=SVCAR.dyn.filter(D=>D&&D.key&&!D.rem).map(D=>[D.key,svK8R2(D.x),svK8R2(D.z),Math.round(D.h*1000)/1000]); }catch(e){}
    try{ /* zumbis: os que dormem + os acordados (voltam a dormir onde estavam) */
      const pop=SVP.pop.map(p=>Object.assign({},p)); for(const z of zombies){ if(z.dead||z.state==='dying'||z.svFake) continue; try{ pop.push(svPopOf(z)); }catch(e){} }
      d.zpop=pop.map(p=>{ const o={x:svK8R2(p.x),z:svK8R2(p.z)}; if(p.tx!=null){ o.tx=svK8R2(p.tx); o.tz=svK8R2(p.tz); } if(p.h!=null){ o.h=p.h; o.ho=p.ho?[svK8R2(p.ho[0]),svK8R2(p.ho[1])]:null; } if(p.up!=null) o.up=p.up; return o; });
      if(typeof SVZM!=='undefined'&&SVZM.hordes) d.zh=SVZM.hordes.map(H=>({id:H.id,x:svK8R2(H.x),z:svK8R2(H.z),spd:H.spd,n:H.n,wait:svK8R2(H.wait||0)})); }catch(e){ console.warn('[Bunker] salvar zumbis',e); }
    try{ if(typeof SVCL!=='undefined') d.cl=[SVCL.k,SVCL.auto?1:0]; }catch(e){}
    return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments);
    try{ if(Array.isArray(d.zpop)){ SVK8.force++; try{ for(const z of zombies.slice()) removeZombie(z); } finally{ SVK8.force--; }
        SVP.pop=d.zpop.map(p=>({x:+p.x,z:+p.z,tx:p.tx!=null?+p.tx:null,tz:p.tz!=null?+p.tz:null,...(p.h!=null?{h:p.h,ho:p.ho}:{}),...(p.up!=null?{up:p.up}:{})}));
        if(Array.isArray(d.zh)&&typeof SVZM!=='undefined') SVZM.hordes=d.zh.map(H=>({id:H.id,x:+H.x,z:+H.z,path:[],pi:0,wait:+H.wait||0,spd:+H.spd||0.6,n:H.n|0,warn:false,gT:0,inv:null,cnt:H.n|0}));
        try{ svZHordeCount(); }catch(e){} } }catch(e){ console.warn('[Bunker] carregar zumbis',e); }
    try{ if(Array.isArray(d.cl)&&typeof svClSet==='function'){ svClSet(d.cl[0]); SVCL.auto=!!d.cl[1]; } }catch(e){}
    try{ if(Array.isArray(d.carpos)&&d.carpos.length) SVK8.carQ=d.carpos.slice(); }catch(e){}
    return r; }; }
/* carros: a cidade precisa estar montada para tirar o carro da vaga; feito nos primeiros quadros */
function svK8CarPlace(a){ const D=svC2D(a[0]); if(!D||D===SVCAR.drive) return true; if(!D.dyn&&!svCarDetach(D)) return false;
  D.x=+a[1]; D.z=+a[2]; D.h=+a[3]; D.v=0; D.run=false; D.lights=false; D.brk=false; try{ svC2Settle(D); }catch(e){ try{ svCarPose(D); }catch(e2){} } return true; }
v9On('frame',()=>{ const Q=SVK8.carQ; if(!Q||CUR!=='surv'||!SV.in) return; SVK8.carQ=null; for(const a of Q){ try{ svK8CarPlace(a); }catch(e){ console.warn('[Bunker] carro salvo',e); } } });
v9On('reset',()=>{ SVK8.carQ=null; });

CMDS.sv_decompor={cheat:1,d:'sv_decompor · mata o zumbi mais perto e pula direto para a decomposição',f:()=>{ let b=null, bd=1e9; for(const z of zombies){ if(z.dead||z.state==='dying') continue; const d=Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z); if(d<bd){ bd=d; b=z; } }
  if(!b){ cprint('Nenhum zumbi por perto.','err'); return; } try{ applyHit(b,99999,'gun',b.pos.clone?b.pos.clone():b.pos); }catch(e){} setTimeout(()=>{ if(zombies.includes(b)){ b.t=svDkEnd(b); removeZombie(b); } },1200); cprint('Zumbi morto; decomposição em 1,2 s.'); }};
