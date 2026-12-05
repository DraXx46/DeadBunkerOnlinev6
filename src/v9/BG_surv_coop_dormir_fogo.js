/* ================= v9 · SOBREVIVÊNCIA · COOPERATIVO 3: DORMIR JUNTO E FOGO AMIGO =================
   Dormir junto (`SVZZ`):
   · no cooperativo, E na cama deita (câmera deitada olhando o teto, mãos somem, não anda; o mouse olha em volta). O sono só
     começa quando TODOS os jogadores da sala estão deitados numa cama. Quem está deitado vê "1/2 na cama"; quem está de pé
     recebe o aviso de que o parceiro está esperando
   · levanta com E, ao levar dano, ao cair, com zumbi chegando perto (mesma regra do `svSleepWhy`) ou se a sala acabar
   · rede: o convidado manda 'svzz' 1/0; o anfitrião conta quem está na cama, mostra a contagem pelo estado (`V9HS.svzz`) e,
     com todos deitados, manda 'svzs' (horas dormidas) e dorme junto. A hora continua vindo do anfitrião: no convidado o
     `svSleepFrame` faz a fome/sede/vida/fogueira, mas devolve o relógio (o estado do anfitrião traz a hora nova)
   Fogo amigo (`SVFF`):
   · tiro: os amigos ganham caixas de acerto próprias (cabeça/tronco/pernas pela posição do avatar, agachado mais baixo) dentro
     do `hitTargets`; o `fire` do jogo já sabe tratar caixa `userData.pvp` (manda 'x1h' como no X1). Dano do X1 × 0,7
   · golpe corpo a corpo e soco: o amigo na frente, mais perto que qualquer zumbi, leva o golpe
   · explosão sua (granada, bomba, botijão): o amigo a até 3,5 m leva o mesmo dano que você levaria
   · quem leva: `x1Hurt` no Sobrevivência vira `svFfHurt` (dano pelo `hurtPlayer`, seta de direção, às vezes ferimento de
     bala/corte que sangra; cabeça dói muito). Ligado por padrão; o anfitrião decide (`sv_fogo_amigo 0|1`, salvo em
     `bdm_sv_ff`) e a escolha vai para todos pelo `V9HS.svff`
   Console: sv_dormir_junto, sv_fogo_amigo [0|1] */

/* ---------------- dormir junto ---------------- */
const SVZZ={me:null,peers:new Map(),cnt:[0,0],cnt0:0,cool:0,el:null,chk:0,tick:0,prevCam:null,prevVm:false};
function svZzTotal(){ let n=1; for(const rp of NET.players.values()) if(rp.has) n++; return n; }
function svZzCap(s){ return s?s.charAt(0).toUpperCase()+s.slice(1):s; }
v9Css(`#svzz{position:fixed;left:50%;bottom:13vh;transform:translateX(-50%);z-index:35;pointer-events:none;text-align:center;font:600 15px Rajdhani,"Special Elite",sans-serif;color:#d8d0bc;letter-spacing:.08em;text-shadow:0 2px 6px #000;opacity:0;transition:opacity .5s ease}
#svzz.on{opacity:1}#svzz b{display:block;font-size:22px;letter-spacing:.32em;color:#efe6d0;margin-bottom:4px}#svzz .k{display:inline-block;border:1px solid #d8d0bc88;border-radius:3px;padding:0 6px;margin:0 3px;font-size:13px}
#svzz .n{display:flex;gap:8px;justify-content:center;margin:8px 0 6px}#svzz .n i{width:26px;height:10px;border-radius:2px;background:#ffffff22;border:1px solid #ffffff44}#svzz .n i.f{background:#c8a24a;border-color:#efd08a;box-shadow:0 0 8px #c8a24a88}
body.svzz-on #cross,body.svzz-on #svkr,body.svzz-on #svhint{display:none!important}
#svzzv{position:fixed;inset:0;z-index:34;pointer-events:none;opacity:0;transition:opacity 1.2s ease;background:radial-gradient(ellipse at 50% 45%,transparent 35%,rgba(0,0,0,.72) 100%)}#svzzv.on{opacity:1}`);
function svZzHud(){ let el=SVZZ.el; if(!el||!el.isConnected){ el=SVZZ.el=v9El('div',''); el.id='svzz'; document.body.appendChild(el); const v=v9El('div',''); v.id='svzzv'; document.body.appendChild(v); SVZZ.vg=v; }
  const on=!!SVZZ.me&&!SV9.sleep; el.classList.toggle('on',on); document.body.classList.toggle('svzz-on',!!SVZZ.me); if(SVZZ.vg) SVZZ.vg.classList.toggle('on',!!SVZZ.me); if(!on) return;
  const [n,t]=SVZZ.cnt, tot=Math.max(t,1), inb=Math.max(1,Math.min(n,tot));
  let bars=''; for(let i=0;i<tot;i++) bars+=`<i class="${i<inb?'f':''}"></i>`;
  const msg=inb>=tot?'Todos na cama · adormecendo…':(tot-inb===1?'Esperando o parceiro deitar':`Esperando mais ${tot-inb} deitarem`);
  const h=`<b>DEITADO</b>${msg}<div class="n">${bars}</div><span class="k">E</span> levantar`;
  if(el.innerHTML!==h) el.innerHTML=h; }
function svZzSend(v){ if(!svCo()) return; if(NET.mode==='client') try{ netAct(['svzz',v?1:0]); }catch(e){} }
function svZzLie(p){ if(SVZZ.me){ svZzUp(''); return; } if(SV9.sleep||P.down) return;
  const why=svSleepWhy(p); if(why){ toast(svZzCap(why)+'.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  if(SVZZ.cool>0){ try{ Snd.ui('deny'); }catch(e){} return; }
  SVZZ.me={p,x:P.pos.x,z:P.pos.z,t:0,slept:false};
  SVZZ.prevVm=!!CINEMA.noVm; CINEMA.noVm=true; SVZZ.prevCam=V9CAM.fn; V9CAM.fn=svZzCam; P.pitch=0.95; IN.ads=false; IN.fire=false;
  if(NET.mode==='host'){ SVZZ.cnt=[svZzCountHost(),svZzTotal()]; } else SVZZ.cnt=[Math.max(1,SVZZ.cnt[0]+1),Math.max(2,SVZZ.cnt[1]||2)];
  svZzSend(1); svZzHud(); try{ Snd.sample('cloth',{vol:0.5})||Snd.ui('back'); }catch(e){} }
function svZzUp(msg){ const Z=SVZZ.me; if(!Z) return; SVZZ.me=null;
  if(V9CAM.fn===svZzCam) V9CAM.fn=SVZZ.prevCam||null; SVZZ.prevCam=null; CINEMA.noVm=SVZZ.prevVm; P.pitch=0; P.vx=P.vz=0;
  svZzSend(0); svZzHud(); if(msg) toast(msg,{bad:true}); }
const _zzE=new THREE.Euler(0,0,0,'YXZ');
function svZzCam(dt){ const Z=SVZZ.me; if(!Z) return; const p=Z.p, cx=(p.gx+0.5)*S, cz=(p.gz+0.5)*S; Z.t+=Math.min(dt||0.016,0.1);
  P.pitch=clamp(P.pitch,-0.15,1.45); const br=Math.sin(Z.t*1.55)*0.01, rise=Math.min(1,Z.t*2.2);
  camera.position.set(lerp(Z.x,cx,rise),lerp(1.6,0.74,rise)+br,lerp(Z.z,cz,rise));
  _zzE.set(P.pitch+br*0.6,P.yaw,0.04); camera.quaternion.setFromEuler(_zzE); }
/* deitado: não anda, não atira, E levanta, terceira pessoa desliga */
{ const u0=updatePlayer; updatePlayer=function(dt){ const Z=SVZZ.me; if(!Z||CUR!=='surv') return u0.apply(this,arguments);
    const ks=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','ControlLeft','ControlRight'], sv={};
    for(const k of ks){ sv[k]=keys[k]; keys[k]=false; } IN.edges.delete('jump');
    try{ return u0.apply(this,arguments); } finally { for(const k of ks) keys[k]=sv[k]; P.pos.x=Z.x; P.pos.z=Z.z; P.vx=P.vz=0; P.y=0; P.vy=0; P.moveAmt=0; P.sprinting=false; P.crouch=0; IN.fire=false; IN.ads=false; } }; }
{ const w0=updateWeapons; updateWeapons=function(dt){ if(SVZZ.me&&CUR==='surv'){ try{ worldFlash.intensity=Math.max(0,worldFlash.intensity-dt*40); }catch(e){} return; } return w0.apply(this,arguments); }; }
{ const i0=updateInteract; updateInteract=function(dt){ if(SVZZ.me&&CUR==='surv'){ curInteract=null; setPrompt(''); if(IN.edges.has('use')&&!SV9.sleep&&SVZZ.me.t>0.4) svZzUp(''); return; } return i0.apply(this,arguments); }; }
{ const t0=tpsLive; tpsLive=function(){ if(SVZZ.me&&CUR==='surv') return false; return t0.apply(this,arguments); }; }
{ const h0=hurtPlayer; hurtPlayer=function(amt){ if(SVZZ.me&&amt>0&&!SV9.sleep) svZzUp('Você foi atacado e levantou da cama!'); return h0.apply(this,arguments); }; }
/* E na cama: no cooperativo deita em vez de dormir sozinho (o AB recusava) */
{ const sl=svSleep; svSleep=function(p){ if(svCo()) return svZzLie(p); return sl.apply(this,arguments); }; }
/* o anfitrião conta quem está deitado */
function svZzCountHost(){ let n=SVZZ.me?1:0; for(const rp of NET.players.values()){ if(!rp.has||rp.down) continue; if(SVZZ.peers.get(String(rp.peer))) n++; } return n; }
V9NET.act.svzz=(peer,a)=>{ if(!svCo()||NET.mode!=='host') return; const on=(+a[2]|0)===1; SVZZ.peers.set(String(peer),on?1:0);
  if(on&&!SVZZ.me){ try{ toast(`${nameOf(peer)} deitou na cama e está esperando você (${svZzCountHost()}/${svZzTotal()}).`); }catch(e){} } };
V9HS.get.svzz=()=>(NET.mode==='host'&&CUR==='surv'&&G.state==='playing')?SVZZ.cnt.slice():0;
V9HS.set.svzz=o=>{ if(NET.mode!=='client') return; if(!Array.isArray(o)){ SVZZ.cnt=[0,0]; return; } const n=o[0]|0, t=o[1]|0;
  if(n>SVZZ.cnt0&&!SVZZ.me&&n<t&&CUR==='surv'&&G.state==='playing') try{ toast(`Seu parceiro deitou na cama e está esperando você (${n}/${t}).`); }catch(e){}
  SVZZ.cnt0=n; SVZZ.cnt=[n,t]; };
/* horas de sono: as mesmas do svSleep */
function svZzHours(){ const h=SVDN.h; return (h>=19||h<5)?Math.round(((7-h+24)%24)*2)/2||8:4; }
function svZzDo(H){ const Z=SVZZ.me; if(!Z) return; Z.slept=true; SV9.sleep={t:0,H,done:false,p:Z.p,zz:1};
  let el=SV9.el; if(!el){ el=SV9.el=v9El('div','','dormindo…'); el.id='svsleep'; document.body.appendChild(el); } el.style.display='flex'; requestAnimationFrame(()=>{ el.style.opacity='1'; }); svZzHud(); }
V9NET.ev.svzs=e=>{ if(!svCo()||NET.mode!=='client') return; const H=clamp(+e[3]||4,1,12); if(SVZZ.me) svZzDo(H); SVZZ.cool=6; };
/* convidado: o relógio é do anfitrião (sem isto o dia andava duas vezes e voltava) */
{ const sf=svSleepFrame; svSleepFrame=function(dt){ const Z=SV9.sleep; if(!(Z&&Z.zz&&NET.mode==='client'&&svCo())) return sf.apply(this,arguments);
    const h=SVDN.h, d=SVDN.day, was=Z.done; const r=sf.apply(this,arguments); if(!was&&Z.done){ SVDN.h=h; SVDN.day=d; } return r; }; }
v9On('frame',dt=>{ dt=Math.min(dt||0.016,0.1); if(SVZZ.cool>0) SVZZ.cool-=dt;
  if(CUR!=='surv'||!NET.mode){ if(SVZZ.me) svZzUp(''); SVZZ.peers.clear(); SVZZ.cnt=[0,0]; SVZZ.cnt0=0; return; }
  const Z=SVZZ.me;
  if(Z){ if(Z.slept&&!SV9.sleep){ svZzUp(''); return; }
    if(P.down||G.state==='dying'){ svZzUp(''); return; }
    SVZZ.chk-=dt; if(SVZZ.chk<=0&&!Z.slept){ SVZZ.chk=0.5;
      for(const z of zombies){ if(z.dead) continue; const d=Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z); if(d<12||(d<30&&!z.svIdle)){ svZzUp('Um zumbi chegou perto: você levantou.'); return; } }
      if(typeof SVW!=='undefined'&&SVW.wounds&&SVW.wounds.length){ svZzUp('Você está sangrando: trate os ferimentos antes.'); return; } } }
  if(NET.mode==='host'&&G.state==='playing'){ SVZZ.tick-=dt; if(SVZZ.tick<=0){ SVZZ.tick=0.3;
      for(const k of Array.from(SVZZ.peers.keys())) if(!NET.players.has(k)&&!Array.from(NET.players.values()).some(rp=>String(rp.peer)===k)) SVZZ.peers.delete(k);
      const n=svZzCountHost(), t=svZzTotal(); SVZZ.cnt=[n,t];
      if(SVZZ.me&&!SVZZ.me.slept&&!SV9.sleep&&n>=t&&SVZZ.cool<=0&&SVZZ.me.t>1.2){ const H=svZzHours(); try{ pushEv(['svzs','',H]); }catch(e){} svZzDo(H); SVZZ.peers.clear(); SVZZ.cool=6; } } }
  svZzHud(); });
v9On('reset',()=>{ if(SVZZ.me) svZzUp(''); SVZZ.peers.clear(); SVZZ.cnt=[0,0]; });
CMDS.sv_dormir_junto={d:'sv_dormir_junto · cooperativo: quem está deitado',f:()=>{ cprint(`deitado: ${SVZZ.me?'sim':'não'} · na cama ${SVZZ.cnt[0]}/${SVZZ.cnt[1]} · anfitrião vê: ${Array.from(SVZZ.peers.entries()).map(([k,v])=>k+'='+v).join(', ')||'ninguém'}`,'ok'); }};

/* ---------------- fogo amigo ---------------- */
const SVFF={on:true,hb:new Map(),msgT:0,hitT:0};
try{ const v=localStorage.getItem('bdm_sv_ff'); if(v!=null) SVFF.on=v!=='0'; }catch(e){}
function svFf(){ return svCo()&&SVFF.on; }
V9HS.get.svff=()=>(NET.mode==='host'&&CUR==='surv')?(SVFF.on?1:2):0;
V9HS.set.svff=o=>{ if(NET.mode!=='client') return; if(o===1) SVFF.on=true; else if(o===2) SVFF.on=false; };
/* ferimentos de arma: sangram como os do zumbi (sem infecção) */
try{ Object.assign(SVWK,{bal:{n:'Ferimento de bala',bleed:0.7},cor:{n:'Corte',bleed:0.45}}); }catch(e){}
const SVFF_M=new THREE.MeshBasicMaterial({visible:false});
function svFfBoxes(rp){ let H=SVFF.hb.get(rp);
  if(!H){ const mk=(geo,part)=>{ const m=new THREE.Mesh(geo,SVFF_M); m.userData.pvp=rp; m.userData.part=part; m.userData.svff=1; m.frustumCulled=false; scene.add(m); return m; };
    H={head:mk(new THREE.SphereGeometry(0.14,8,6),'head'),body:mk(new THREE.BoxGeometry(0.5,0.62,0.34),'body'),legs:mk(new THREE.BoxGeometry(0.42,0.82,0.3),'legs')}; SVFF.hb.set(rp,H); }
  const g=rp.g, y=g?g.position.y:0, ry=g?g.rotation.y:0, cr=rp.crouch?0.72:1, x=rp.x, z=rp.z;
  H.legs.position.set(x,y+0.41*cr,z); H.legs.scale.set(1,cr,1); H.body.position.set(x,y+(0.82+0.31)*cr,z); H.head.position.set(x,y+1.55*cr+(rp.crouch?0.08:0),z);
  for(const k of ['head','body','legs']){ const m=H[k]; m.rotation.set(0,ry,0); m.updateMatrixWorld(true); }
  return H; }
function svFfClean(){ for(const [rp,H] of SVFF.hb){ let live=false; for(const q of NET.players.values()) if(q===rp){ live=true; break; } if(live&&CUR==='surv'&&NET.mode) continue;
    for(const k of ['head','body','legs']){ scene.remove(H[k]); H[k].geometry.dispose(); } SVFF.hb.delete(rp); } }
function svFfCan(rp){ return rp&&rp.has&&rp.x!=null&&!rp.down&&rp.g&&rp.g.visible; }
{ const h0=hitTargets; hitTargets=function(){ const a=h0.apply(this,arguments); if(SVFF.hb.size) try{ svFfClean(); }catch(e){} if(!svFf()||G.state!=='playing') return a;
    try{ for(const rp of NET.players.values()){ if(!svFfCan(rp)) continue; const H=svFfBoxes(rp); a.push(H.head,H.body,H.legs); } }catch(e){ console.warn('[Bunker] fogo amigo',e); }
    return a; }; }
/* quem atira fica sabendo */
{ const s0=x1SendHit; x1SendHit=function(peer,dmg,part){ if(CUR==='surv'&&NET.mode){ if(!SVFF.on) return; const now=performance.now(); if(now-SVFF.msgT>2500){ SVFF.msgT=now; try{ toast(`Fogo amigo! Você acertou ${nameOf(peer)}${part==='head'?' na cabeça':''}.`,{bad:true}); }catch(e){} } }
    return s0.apply(this,arguments); }; }
/* quem leva */
function svFfHurt(dmg,part,from){ if(!SVFF.on||CUR!=='surv'||G.state!=='playing'||P.down) return;
  dmg=Math.max(0,+dmg||0)*0.7; if(dmg<=0) return; const before=P.hp; hurtPlayer(dmg,null);
  if(P.hp<before&&P.hp>0&&!P.down&&typeof SVW!=='undefined'&&part!=='head'&&Math.random()<0.55){ SVW.wounds.push(dmg>=16?'bal':'cor'); try{ svWoundHud(); }catch(e){} }
  let rp=null; for(const q of NET.players.values()) if(String(q.peer)===String(from)) rp=q;
  if(rp&&rp.x!=null) try{ svxDmgDir(rp.x,rp.z); }catch(e){}
  const now=performance.now(); if(now-SVFF.hitT>2200){ SVFF.hitT=now; try{ toast(`Fogo amigo: ${nameOf(from)} te acertou${part==='head'?' na cabeça':''}!`,{bad:true}); }catch(e){} }
  if(part==='head') try{ v9Flash('#600',0.35,0.5); }catch(e){} }
{ const xh=x1Hurt; x1Hurt=function(dmg,part,from){ if(CUR==='surv'&&NET.mode) return svFfHurt(dmg,part,from); return xh.apply(this,arguments); }; }
/* golpe: o amigo na frente, mais perto que qualquer zumbi */
function svFfMeleeTarget(reach){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let best=null, bd=reach;
  for(const rp of NET.players.values()){ if(!svFfCan(rp)) continue; const dx=rp.x-P.pos.x, dz=rp.z-P.pos.z, d=Math.hypot(dx,dz); if(d<bd&&(dx*fx+dz*fz)/(d||1)>0.5){ best=rp; bd=d; } }
  if(!best) return null; for(const z of zlist()){ if(z.dead||z.predDead||z.state==='rise') continue; const dx=z.pos.x-P.pos.x, dz=z.pos.z-P.pos.z, d=Math.hypot(dx,dz); if(d<bd&&(dx*fx+dz*fz)/(d||1)>0.45) return null; }
  try{ const o=new THREE.Vector3(P.pos.x,1.2,P.pos.z), dir=new THREE.Vector3(best.x-P.pos.x,0,best.z-P.pos.z).normalize(); if(rayWall(o,dir,bd)<bd-0.25) return null; }catch(e){}
  return best; }
{ const s0=svStrike; svStrike=function(){ if(!svFf()||SVH.wOnly) return s0.apply(this,arguments);
    const M=SVB.melee?SVMEL[SVB.melee.id]:null, reach=M?1.75+M.reach:SVPUNCH.reach, rp=svFfMeleeTarget(reach); if(!rp) return s0.apply(this,arguments);
    const dmg=M?Math.min(45,55*M.dmg*0.4):5; x1SendHit(rp.peer,dmg,'body'); hitmarker(false,false); shake(M?0.12:0.06);
    try{ M&&(M===SVMEL.facao||M===SVMEL.machado)?Snd.stab(true):Snd.sample('hit_punch',{vol:M?1:0.8,rate:M?0.75:1})||Snd.stab(false); }catch(e){}
    if(M&&SVB.melee){ SVB.melee.dur-=1; if(SVB.melee.dur<=0){ const n=M.n; SVB.melee=null; banner(n+' quebrou','Voltou para os punhos','red'); } try{ svHandsHud(); }catch(e){} }
    return true; }; }
/* explosão sua: o amigo perto leva o mesmo que você levaria */
{ const e0=explode; explode=function(p,radius,dmg,src,selfDmg,color,shooter){ const r=e0.apply(this,arguments);
    if(selfDmg&&!shooter&&svFf()&&p) try{ for(const rp of NET.players.values()){ if(!svFfCan(rp)) continue; const dx=rp.x-p.x, dz=rp.z-p.z, d=Math.hypot(dx,dz); if(d>=3.5) continue;
        const o=new THREE.Vector3(p.x,(p.y||0)+0.3,p.z), dir=new THREE.Vector3(dx,1.1-o.y,dz), L=dir.length()||1; dir.multiplyScalar(1/L); if(rayWall(o,dir,L)<L-0.3) continue;
        x1SendHit(rp.peer,Math.round((20+45*(1-d/3.5))/0.7),'body'); } }catch(e){ console.warn('[Bunker] fogo amigo explosão',e); }
    return r; }; }
v9On('reset',()=>{ try{ svFfClean(); }catch(e){} });
CMDS.sv_fogo_amigo={d:'sv_fogo_amigo [0|1] · cooperativo: tiro, golpe e explosão machucam o amigo (o anfitrião decide)',f:a=>{
  if(a&&a[0]!=null){ if(NET.mode==='client'){ cprint('Só o anfitrião muda o fogo amigo.','err'); return; } SVFF.on=a[0]!=='0'; try{ localStorage.setItem('bdm_sv_ff',SVFF.on?'1':'0'); }catch(e){} }
  cprint('Fogo amigo: '+(SVFF.on?'LIGADO':'desligado')+` · caixas de acerto: ${SVFF.hb.size}`,'ok'); }};
