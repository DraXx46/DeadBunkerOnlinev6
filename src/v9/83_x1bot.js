/* ================= v9 · X1 · BOT QUANDO O JOGADOR ESTÁ SOZINHO =================
   · o anfitrião abre a sala do X1 e aperta Começar sem ninguém ter entrado → um bot ocupa a vaga do adversário
   · o bot é um "jogador remoto de mentira": usa o mesmo boneco, as mesmas caixas de acerto e o mesmo placar do X1,
     então tiro, faca, habilidade e granada do jogador acertam ele sem mudar nada no código do X1
   · versão simples: uma dificuldade só; pistola na 1ª rodada e Thompson nas outras; anda pela arena atrás do jogador
     (caminho pela grade, contornando pilares e caixas), para e anda de lado quando enxerga, mira com erro e recarrega
   · se um jogador de verdade aparecer na sala no meio da partida, o bot sai */
const X1BOT={on:false,peer:'x1bot',name:'Bot',hp:100,alive:false,r:-1,x:0,z:0,yaw:0,
  seeT:0,fireT:0,ammo:0,reloadT:0,strafe:1,strafeT:0,stuckT:0,pathT:0,dist:null,
  reactT:0.5,speed:3.4,strafeSpd:2.1};
const x1BotRp=()=>NET.players.get(X1BOT.peer);
function x1BotAlone(){ let ps=[]; try{ ps=NET.gr?NET.gr.peers():[]; }catch(e){}
  return !ps.some(p=>p&&p.peer&&p.peer!==NET.me); }
function x1BotGun(){ return X1.r<=1?'m1911':'thompson'; }

function x1BotStart(){
  if(X1BOT.on) return; X1BOT.on=true; X1BOT.r=-1; nameCache[X1BOT.peer]=X1BOT.name;
  const rp=makeAvatar(X1BOT.peer); rp.by=X1BOT.peer; rp.has=true;
  try{ const ks=Object.keys(CHARS).filter(k=>k!==PROG.char); const ch=ks.length?pick(ks):'recruta'; setAvatarBody(rp,ch,varKeys(ch)[0]); }catch(e){}
  NET.players.set(X1BOT.peer,rp); teamSig='';
  x1BotSpawn();
  sysLog('Ninguém entrou na sala: o Bot ocupou a vaga do adversário.');
  setTimeout(()=>{ if(X1BOT.on) banner('Contra o Bot','Nenhum amigo na sala · o Bot ocupou a vaga','gold'); },1600);
}
function x1BotStop(){ if(!X1BOT.on) return; X1BOT.on=false; X1BOT.alive=false; removeRemote(X1BOT.peer); }
function x1BotSpawn(){
  const rp=x1BotRp(); if(!rp) return; const sp=MAPS.x1.start2;
  X1BOT.x=sp[0]; X1BOT.z=sp[1]; X1BOT.yaw=Math.PI/2; X1BOT.hp=X1.cfg.hp; X1BOT.alive=true; X1BOT.r=X1.r;
  X1BOT.seeT=0; X1BOT.fireT=0.6; X1BOT.reloadT=0; X1BOT.dist=null; X1BOT.pathT=0;
  const w=x1BotGun(); if(rp.w!==w){ rp.w=w; rp.up=0; setAvatarGun(rp); } X1BOT.ammo=(WEAPONS[w]||WEAPONS.m1911).mag;
  rp.x=rp.tx=X1BOT.x; rp.z=rp.tz=X1BOT.z; rp.yaw=rp.tyaw=X1BOT.yaw; rp.ty=0; rp.pitch=0;
  rp.down=0; rp.labelDirty=true; rp.crouch=false; rp.sprinting=false; rp.moveAmt=0; rp.ads=0; rp.reloading=false;
}

/* ---- jogador acerta o bot ---- */
function x1BotHurt(dmg,part){
  if(!X1BOT.on||!X1BOT.alive||X1.ph!=='fight') return; const rp=x1BotRp(); if(!rp) return;
  X1BOT.hp-=dmg; X1BOT.seeT=Math.max(X1BOT.seeT,X1BOT.reactT*0.6);   // levar tiro faz o bot reagir mais rápido
  if(X1BOT.hp<=0){ X1BOT.hp=0; X1BOT.alive=false; rp.down=2; rp.labelDirty=true; hitmarker(true,part==='head'); x1Killed(X1BOT.peer,NET.me,part); }
}

/* ---- caminho até o jogador: busca em largura na grade da arena ---- */
function x1BotPath(){
  const W=MW, tx=Math.floor(P.pos.x/S), tz=Math.floor(P.pos.z/S);
  const d=X1BOT.dist&&X1BOT.dist.length===W*MH?X1BOT.dist.fill(-1):(X1BOT.dist=new Int16Array(W*MH).fill(-1));
  if(at(tx,tz)!=='.') return; const q=[tx+tz*W]; d[q[0]]=0;
  for(let h=0;h<q.length;h++){ const i=q[h], x=i%W, z=(i/W)|0;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, nz=z+dz; if(nz<=X1_START||nz>=X1_END||at(nx,nz)!=='.') continue; const j=nx+nz*W; if(d[j]>=0) continue; d[j]=d[i]+1; q.push(j); } }
}
function x1BotNext(){   // centro da próxima casa no caminho (diagonal só se as duas laterais estiverem livres)
  const d=X1BOT.dist; if(!d) return null; const W=MW, x=Math.floor(X1BOT.x/S), z=Math.floor(X1BOT.z/S), here=d[x+z*W];
  let best=null, bv=here<0?1e9:here;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){ const nx=x+dx, nz=z+dz; if(!inB(nx,nz)) continue; const v=d[nx+nz*W]; if(v<0) continue;
    if(dx&&dz&&(at(x+dx,z)!=='.'||at(x,z+dz)!=='.')) continue; const vv=v+(dx&&dz?0.4:0); if(vv<bv){ bv=vv; best=[cx(nx),cx(nz)]; } }
  return best;
}
function x1BotMove(mx,mz,spd,dt){ const L=Math.hypot(mx,mz); if(L<1e-4) return 0; const p={x:X1BOT.x+mx/L*spd*dt,z:X1BOT.z+mz/L*spd*dt};
  collide(p,0.32,solidIn,true); const moved=Math.hypot(p.x-X1BOT.x,p.z-X1BOT.z); X1BOT.x=p.x; X1BOT.z=p.z; return moved/(spd*dt); }

/* ---- o bot enxerga o jogador? (da altura dos olhos dele até a câmera do jogador) ---- */
function x1BotSees(){ const o=new THREE.Vector3(X1BOT.x,floorAt(X1BOT.x,X1BOT.z)+1.55,X1BOT.z), t=camera.position;
  const dv=new THREE.Vector3(t.x-o.x,t.y-o.y,t.z-o.z), L=dv.length(); if(L<0.5) return true; dv.multiplyScalar(1/L); return rayWall(o,dv,L)>=L-0.25; }

/* ---- tiro do bot: chance de acerto cai com a distância, com o jogador correndo ou agachado ---- */
function x1BotShoot(rp,dist){
  const w=rp.w, d=WEAPONS[w]||WEAPONS.m1911;
  let pHit=clamp(0.52-dist*0.013,0.12,0.52); if((P.moveAmt||0)>0.5) pHit*=0.72; if(P.crouch>0.5) pHit*=0.85; if(P.y>0.3) pHit*=0.7; if(d.auto) pHit*=0.75;   // rajada espalha mais
  const hit=Math.random()<pHit, aim=rp.tyaw;
  if(!hit){ rp.yaw=aim+rand(-0.06,0.06); rp.pitch+=rand(-0.03,0.03); }
  remoteShot(rp); rp.yaw=aim; X1BOT.ammo--;
  if(!hit) return; const r=Math.random(), part=r<0.12?'head':r<0.27?'legs':'body';
  let dmg=d.dmg*X1_DMG.body*(d.pellets?Math.min(d.pellets,4):1); if(d.range) dmg*=clamp(1.25-dist/d.range,0.25,1);
  if(part==='head') dmg*=X1_DMG.head; else if(part==='legs') dmg*=X1_DMG.legs;
  x1Hurt(dmg,part,X1BOT.peer);
}

function x1BotFrame(dt){
  if(!X1BOT.on||!x1Live()) return; const rp=x1BotRp(); if(!rp) return;
  for(const o of NET.players.values()) if(o!==rp&&o.has){ sysLog('Um jogador entrou: o Bot saiu da partida.'); x1BotStop(); return; }
  if(X1.r!==X1BOT.r&&X1.ph==='buy') x1BotSpawn();
  rp.moveAmt=0; rp.sprinting=false;
  if(!X1BOT.alive||X1.ph!=='fight'||!X1.alive){ rp.ads=0; rp.tx=X1BOT.x; rp.tz=X1BOT.z; return; }
  const dx=P.pos.x-X1BOT.x, dz=P.pos.z-X1BOT.z, dist=Math.hypot(dx,dz), sees=x1BotSees();
  if((X1BOT.pathT-=dt)<=0){ X1BOT.pathT=0.4; x1BotPath(); }
  if(X1BOT.reloadT>0){ X1BOT.reloadT-=dt; if(X1BOT.reloadT<=0){ X1BOT.ammo=(WEAPONS[rp.w]||WEAPONS.m1911).mag; rp.reloading=false; } }
  else if(X1BOT.ammo<=0){ X1BOT.reloadT=(WEAPONS[rp.w]||WEAPONS.m1911).reload*1.1; rp.reloading=true; }
  if(sees){
    X1BOT.seeT+=dt;
    const eye=floorAt(X1BOT.x,X1BOT.z)+1.55; rp.tyaw=Math.atan2(-dx,-dz); rp.pitch=Math.atan2(camera.position.y-eye,Math.max(0.5,dist)); rp.ads=1;
    // anda de lado e troca de lado de vez em quando; se estiver longe, também chega mais perto
    if((X1BOT.strafeT-=dt)<=0){ X1BOT.strafeT=rand(0.7,1.6); X1BOT.strafe=Math.random()<0.5?-1:1; }
    let mx=-dz/Math.max(dist,0.01)*X1BOT.strafe, mz=dx/Math.max(dist,0.01)*X1BOT.strafe;
    if(dist>16){ mx+=dx/dist*1.2; mz+=dz/dist*1.2; }
    const k=x1BotMove(mx,mz,X1BOT.strafeSpd,dt); if(k<0.3) X1BOT.strafe*=-1; rp.moveAmt=0.45;
    X1BOT.fireT-=dt;
    if(X1BOT.seeT>=X1BOT.reactT&&X1BOT.reloadT<=0&&X1BOT.ammo>0&&X1BOT.fireT<=0&&dist<38){
      const d=WEAPONS[rp.w]||WEAPONS.m1911; X1BOT.fireT=Math.max(60/(d.rpm||300),d.auto?0.15:0.3)*rand(1,1.3)+(d.auto&&Math.random()<0.22?rand(0.35,0.6):0);   // o bot atira mais devagar que a arma permite e solta o gatilho de vez em quando
      x1BotShoot(rp,dist); }
  } else {
    X1BOT.seeT=Math.max(0,X1BOT.seeT-dt*2); rp.ads=0;
    const n=x1BotNext(), tx=n?n[0]:P.pos.x, tz=n?n[1]:P.pos.z, mx=tx-X1BOT.x, mz=tz-X1BOT.z;
    if(Math.hypot(mx,mz)>0.05){ rp.tyaw=Math.atan2(-mx,-mz); const k=x1BotMove(mx,mz,X1BOT.speed,dt); rp.moveAmt=1; rp.sprinting=true;
      X1BOT.stuckT=k<0.25?X1BOT.stuckT+dt:0; if(X1BOT.stuckT>0.6){ X1BOT.stuckT=0; x1BotMove(rand(-1,1),rand(-1,1),X1BOT.speed,0.15); } }
    rp.pitch=0;
  }
  rp.tx=X1BOT.x; rp.tz=X1BOT.z; rp.ty=0;
}

/* ---- ganchos no X1 ---- */
{ const b0=x1Begin; x1Begin=function(){ const r=b0.apply(this,arguments); try{ if(NET.mode==='host'&&x1BotAlone()) x1BotStart(); }catch(e){ console.warn('[Bunker v9] bot X1',e); } return r; }; }
{ const f0=x1Finish; x1Finish=function(){ try{ x1BotStop(); }catch(e){} return f0.apply(this,arguments); }; }
{ const l0=leaveNet; leaveNet=function(){ try{ x1BotStop(); }catch(e){} return l0.apply(this,arguments); }; }
// a rede apaga quem não está na lista de presença da sala; o bot nunca está lá, então só sai quando o bot é desligado
{ const r0=removeRemote; removeRemote=function(peer){ if(peer===X1BOT.peer&&X1BOT.on) return; return r0.apply(this,arguments); }; }
// dano do jogador no bot não vai pela rede: é aplicado aqui mesmo
{ const s0=x1SendHit; x1SendHit=function(peer,dmg,part){ if(peer===X1BOT.peer&&X1BOT.on){ x1BotHurt(Math.round(clamp(dmg,0,999)),part); return; } return s0.apply(this,arguments); }; }
v9On('frame',dt=>x1BotFrame(dt));
v9On('always',()=>{ if(X1BOT.on&&!x1Live()) x1BotStop(); });
