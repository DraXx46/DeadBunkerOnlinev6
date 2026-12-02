/* ================= v9 · SOBREVIVÊNCIA · ZUMBIS QUE OUVEM, INVESTIGAM E SE JUNTAM (ETAPA 5) =================
   · cada campanha sorteia um jeito de ser dos zumbis (Errantes, Ouvido fino, Sonâmbulos, Enxame, Arrombadores, Noturnos), com
     variações pequenas. O rádio dá uma pista no começo; sv_zumbis mostra tudo (com sv_cheats 1)
   · barulho: o zumbi longe não sabe onde o jogador está, só de onde veio o som. Vai até lá (pelo caminho, contornando paredes),
     fica um tempo olhando em volta e só caça se VER alguém. Perto do tiro ele já vem direto
   · besta quase sem som; silenciador caseiro (bancada: cano, latas, trapos e fita) diminui muito o barulho e o clarão, dura 40 tiros
   · alarme de carro: alguns carros têm a luz vermelha piscando no painel. Correr encostado, bater, atirar perto (até 6 m) ou abrir
     o porta-malas dispara: sirene, faróis piscando e barulho por uns 40 s. Segurar E na porta desarma (ou desliga tocando).
     Um tiro no carro de longe (mais de 6 m) quebra o alarme
   · vidro: tiro, soco ou zumbi quebram o vidro da janela (som de vidro, cacos e barulho). Zumbi caçando entra pela janela
   · porta aberta chama a atenção de quem passa perto; abrir e fechar porta faz barulho; zumbi batendo na barricada chama outros
   · grito: às vezes o zumbi que vê o jogador grita e os de perto vêm junto (o Enxame quase sempre)
   · os zumbis se juntam onde tem movimento (onde teve barulho, briga, onde o jogador fica) e ficam por ali um tempo
   · hordas: grupos grandes atravessam a cidade pelas ruas; um tiro perto puxa a horda inteira
   · geradores: alguns prédios ainda têm gerador ligado (luz acesa, barulho, zumbis em volta). E desliga/liga, gasolina enche.
     O gerador portátil (oficina) pode ser posto em qualquer chão: ótima isca */
const SVZM={prof:null,heat:null,HC:16,HW:0,hordes:[],fields:[],alarms:new Map(),glass:new Set(),glassVer:1,gens:[],t:0,heatT:0,popT:0,hT:0,thinkT:0,
  alarmPct:10,place:null,el:null,note:null,sir:[],bfs:null};
const _zV=new THREE.Vector3(), _zD=new THREE.Vector3(), _zM=new THREE.Matrix4().makeScale(0,0,0);

/* ---------------- perfil da campanha ---------------- */
const SVZP={
  errantes:{n:'Errantes',hear:1,see:1,inv:0.55,bash:1,call:0.15,callR:22,doors:0.5,win:0.5,heat:1,hordes:2,hN:[6,11],night:1.15,
    note:'"…eles andam sem rumo pela cidade. De vez em quando passa um bando inteiro pela rua. Fiquem longe das avenidas…"'},
  ouvido:{n:'Ouvido fino',hear:1.5,see:0.8,inv:0.75,bash:1,call:0.2,callR:24,doors:0.7,win:0.4,heat:1,hordes:1,hN:[5,9],night:1.1,
    note:'"…enxergam mal, mas escutam tudo. Um tiro e a quadra inteira vem ver. Se tiver uma besta, use a besta…"'},
  sonambulos:{n:'Sonâmbulos',hear:0.7,see:0.75,inv:0.4,bash:0.7,call:0.05,callR:16,doors:0.3,win:0.25,heat:1.7,hordes:4,hN:[9,16],night:1,
    note:'"…lentos e distraídos, quase dormindo em pé. Mas andam em bandos enormes e se amontoam em qualquer lugar…"'},
  enxame:{n:'Enxame',hear:1.1,see:1.1,inv:0.7,bash:1,call:0.65,callR:32,doors:0.5,win:0.5,heat:1.2,hordes:2,hN:[6,12],night:1.15,
    note:'"…quando um te vê, ele grita. E aí vêm todos. Nunca deixem um deles gritar…"'},
  arrombadores:{n:'Arrombadores',hear:1,see:1,inv:0.6,bash:2,call:0.15,callR:22,doors:0.9,win:0.95,heat:1,hordes:2,hN:[6,11],night:1.15,
    note:'"…porta trancada não segura eles. Barricada também não. Entram até pela janela. Não confiem em parede nenhuma…"'},
  noturnos:{n:'Noturnos',hear:0.9,see:0.9,inv:0.5,bash:1.2,call:0.25,callR:24,doors:0.5,win:0.6,heat:1,hordes:2,hN:[6,11],night:1.7,noct:1,
    note:'"…de dia ficam parados, meio mortos. Quando escurece, acordam e caçam. Achem um lugar seguro antes da noite…"'}
};
function svZProfPick(force){ const R=svRng((((SV.run||SV.seed)|0)*977+31)>>>0), keys=Object.keys(SVZP); const key=force&&SVZP[force]?force:keys[Math.floor(R()*keys.length)];
  const B=SVZP[key], p=Object.assign({key},B); for(const k of ['hear','see','inv','bash','call','doors','win','heat']) p[k]=B[k]*(0.88+R()*0.24);
  p.hordes=Math.max(1,B.hordes+Math.floor(R()*3)-1); return p; }
/* o quanto vale agora (a noite muda) */
function svZK(k){ const p=SVZM.prof; if(!p||CUR!=='surv') return 1; let v=p[k]==null?1:p[k]; const n=typeof SVDN!=='undefined'?SVDN.night:0;
  if(p.noct&&(k==='hear'||k==='see'||k==='inv'||k==='call')) v*=lerp(0.65,1.55,n); else if(k==='hear'||k==='inv') v*=lerp(1,p.night,n); return v; }
{ const sk=svSeeK; svSeeK=function(){ return sk.apply(this,arguments)*(CUR==='surv'?svZK('see'):1); }; }

/* ---------------- mapa de movimento (onde os zumbis se juntam) ---------------- */
function svZHeatInit(){ SVZM.HW=Math.ceil(SV.CW*S/SVZM.HC); SVZM.heat=new Float32Array(SVZM.HW*Math.ceil(SV.CH*S/SVZM.HC));
  for(const b of SV.bld){ if(!['hospital','mercado','igreja','escola','delegacia','bombeiros','comando','farmacia'].includes(b.type)) continue; svZHeat(((b.x0+b.x1)/2+SV.OX+0.5)*S,((b.z0+b.z1)/2+0.5)*S,3); } }
function svZHi(x,z){ const i=Math.floor((x-SV.OX*S)/SVZM.HC), j=Math.floor(z/SVZM.HC); if(i<0||j<0||i>=SVZM.HW||j*SVZM.HW>=SVZM.heat.length) return -1; return i+j*SVZM.HW; }
function svZHeat(x,z,a){ if(!SVZM.heat) return; const i=svZHi(x,z); if(i>=0) SVZM.heat[i]=Math.min(12,SVZM.heat[i]+a*(SVZM.prof?SVZM.prof.heat:1)); }
/* a célula vizinha mais movimentada (se valer a pena ir) */
function svZHot(x,z){ if(!SVZM.heat) return null; const i0=svZHi(x,z); if(i0<0) return null; const here=SVZM.heat[i0], ci=i0%SVZM.HW, cj=Math.floor(i0/SVZM.HW); let best=-1, bv=here*1.25+0.4;
  for(let b=-2;b<=2;b++) for(let a=-2;a<=2;a++){ if(!a&&!b) continue; const i=ci+a, j=cj+b; if(i<0||j<0||i>=SVZM.HW) continue; const k=i+j*SVZM.HW; if(k>=SVZM.heat.length) continue; const v=SVZM.heat[k]/(Math.abs(a)+Math.abs(b)>2?1.3:1); if(v>bv){ bv=v; best=k; } }
  if(best<0) return null; return {x:SV.OX*S+(best%SVZM.HW+0.2+Math.random()*0.6)*SVZM.HC,z:(Math.floor(best/SVZM.HW)+0.2+Math.random()*0.6)*SVZM.HC}; }

/* ---------------- caminho até o barulho (busca curta em volta do ponto) ---------------- */
function svZField(x,z){ const cx=Math.floor(x/S), cz=Math.floor(z/S);
  for(const f of SVZM.fields) if(Math.abs(f.cx-cx)<=1&&Math.abs(f.cz-cz)<=1&&G.t-f.t<25&&!flowDirty) return f;
  const R=40, N=2*R+1, d=new Int16Array(N*N).fill(-1), q=new Int32Array(N*N); let h=0, n=0; const id=(x,z)=>(x-cx+R)+(z-cz+R)*N;
  d[id(cx,cz)]=0; q[n++]=id(cx,cz);
  while(h<n){ const i=q[h++], lx=i%N, lz=(i/N)|0, x0=lx+cx-R, z0=lz+cz-R, v=d[i];
    for(const [dx,dz] of N8){ const x1=x0+dx, z1=z0+dz; if(Math.abs(x1-cx)>R||Math.abs(z1-cz)>R) continue; const j=id(x1,z1); if(d[j]>=0||!canStep(x0,z0,dx,dz)) continue; d[j]=v+1; q[n++]=j; } }
  const f={cx,cz,R,N,d,t:G.t}; SVZM.fields.push(f); if(SVZM.fields.length>10) SVZM.fields.shift(); return f; }
function svZFAt(f,x,z){ const i=x-f.cx+f.R, j=z-f.cz+f.R; return (i<0||j<0||i>=f.N||j>=f.N)?-1:f.d[i+j*f.N]; }
function svZStep(z,f){ const x=Math.floor(z.pos.x/S), y=Math.floor(z.pos.z/S), here=svZFAt(f,x,y); let best=null, bv=here>=0?here:1e9;
  for(const [dx,dz] of N8){ if(!canStep(x,y,dx,dz)) continue; const v=svZFAt(f,x+dx,y+dz); if(v>=0&&v<bv){ bv=v; best=[x+dx,y+dz]; } }
  return best?{x:(best[0]+0.5)*S,z:(best[1]+0.5)*S}:null; }

/* ---------------- ouvir: o barulho vira investigação ---------------- */
/* kind vazio = barulho do jogador (tiro, porta, revistar...); com nome (alarme, vidro, gerador, bater, grito) = barulho de outra coisa */
function svZInv(z,x,y,o){ if(!z||z.dead||!z.svIdle||z.state!=='inside') return; o=o||{}; if(z.svH!=null&&!o.keepH) svZHLeave(z);
  if(z.svInv&&z.svInv.pri>(o.pri||0)&&Math.hypot(z.svInv.x-x,z.svInv.z-y)>4) return;
  z.svInv={x:x+rand(-1.6,1.6),z:y+rand(-1.6,1.6),f:svZField(x,y),lin:o.lin!=null?o.lin:rand(15,40),spd:o.spd||1,pri:o.pri||0,t:0,mv:0,px:z.pos.x,pz:z.pos.z}; z.svLin=null; z.svPause=false;
  if(Math.random()<0.4) try{ zvoice(z,'groan',0.45); }catch(e){} }
svNoise=function(x,z,r,kind){ if(CUR!=='surv') return; r*=svZK('hear'); svZHeat(x,z,r/22);
  const own=!kind, near=Math.min(r*0.3,14), pri=kind==='alarme'?3:kind==='grito'?2:own?2:1, hz=new Set();
  for(const H of SVZM.hordes){ if(Math.hypot(H.x-x,H.z-z)<r*1.3&&!(H.inv&&H.inv.pri>pri)){ H.path=[[x,z]]; H.pi=0; H.wait=0; H.inv={pri}; hz.add(H.id); } }   /* a horda vai junta */
  for(const q of zombies){ if(q.dead||q.state!=='inside') continue; const d=Math.hypot(q.pos.x-x,q.pos.z-z); if(d>=r) continue;
    if(own&&d<near) svAlert(q); else if(q.svIdle&&!(q.svH!=null&&hz.has(q.svH))) svZInv(q,x,z,{pri,lin:kind==='gerador'?rand(40,90):undefined}); }
  for(const p of SVP.pop){ if(p.h!=null&&hz.has(p.h)) continue; if(Math.hypot(p.x-x,p.z-z)<r*1.2){ p.tx=x+rand(-4,4); p.tz=z+rand(-4,4); p.h=null; } } };
/* tiro: quanto barulho */
function svShotNoise(s){ const id=s&&s.id; if(id==='xbow') return 7; let r=(id==='ptrs'||id==='db'||id==='trench'||id==='mg42')?75:55; if(s&&s.sil>0) r*=0.26; return r; }
/* grito: o zumbi que viu o jogador chama os de perto */
{ const a0=svAlert; svAlert=function(z){ const was=!!(z&&!z.dead&&z.svIdle); const r=a0.apply(this,arguments);
    if(was&&!z.svIdle&&CUR==='surv'){ z.svInv=z.svLin=null; if(z.svH!=null) svZHLeave(z); if(!SVZM.calling&&!(z.svCallT>G.t)&&Math.random()<svZK('call')) svZCall(z); } return r; }; }
function svZCall(z){ SVZM.calling=true; try{ try{ zvoice(z,'sprint',1.3); }catch(e){} const R=SVZM.prof?SVZM.prof.callR:22, x=z.pos.x, y=z.pos.z; svZHeat(x,y,1.5);
    for(const q of zombies){ if(q===z||q.dead||!q.svIdle||q.state!=='inside') continue; const d=Math.hypot(q.pos.x-x,q.pos.z-y); if(d>R) continue; q.svCallT=G.t+20;
      if(d<R*0.4) svAlert(q); else svZInv(q,x,y,{pri:2,spd:1.4,lin:rand(8,16)}); }
    for(const p of SVP.pop) if(Math.hypot(p.x-x,p.z-y)<R){ p.tx=x+rand(-3,3); p.tz=y+rand(-3,3); } } finally{ SVZM.calling=false; } }

/* ---------------- cérebro de quem não está caçando ---------------- */
function svZThink(z){ if(z.svInv||z.svLin||z.svH!=null) return; const P0=SVZM.prof||{doors:0.5};
  /* porta aberta perto: vai ver */
  if(Math.random()<P0.doors*0.4&&typeof SVBM!=='undefined'){ let best=null, bd=15; for(const p of SVBM.pieces){ if(p.t!=='door'||!p.open||p===z.svDoorSeen) continue; const cx=(p.gx+0.5)*S, cz=(p.gz+0.5)*S, d=Math.hypot(cx-z.pos.x,cz-z.pos.z); if(d<bd){ bd=d; best=p; } }
    if(best){ const cx=(best.gx+0.5)*S, cz=(best.gz+0.5)*S, ax=best.ax===1; const s=ax?Math.sign(cz-z.pos.z)||1:Math.sign(cx-z.pos.x)||1;   /* atravessa a porta */
      z.svDoorSeen=best; svZInv(z,cx+(ax?0:s*2.2),cz+(ax?s*2.2:0),{spd:0.55,lin:rand(6,14)}); return; } }
  /* onde tem movimento */
  if(Math.random()<0.35*(P0.heat||1)){ const h=svZHot(z.pos.x,z.pos.z); if(h) svZInv(z,h.x,h.z,{spd:0.45,lin:rand(25,70)}); } }
function svZMove(z,tx,tz,dt,spd){ const d=moveToward(z,tx,tz,dt*(z.stagT>0?0.2:1),spd); collide(z.pos,z.kind==='brute'?0.4:0.32,solidIn,true); return d; }
function svZIdleFrame(z,dt){ z.t+=dt; z.moving=false; z.attackT=0;
  if(z.flashT>0){ z.flashT-=dt; if(z.flashT<=0) z.mats.forEach(m=>m.emissive.setHex(0)); }
  z.groanT=(z.groanT||rand(3,8))-dt; if(z.groanT<=0){ z.groanT=rand(5,11); try{ zvoice(z,'groan',0.3); }catch(e){} }
  const I=z.svInv;
  if(I){ I.t+=dt; const d=Math.hypot(I.x-z.pos.x,I.z-z.pos.z); const fv=I.f?svZFAt(I.f,Math.floor(z.pos.x/S),Math.floor(z.pos.z/S)):-1;
    if(d<1.4||(fv>=0&&fv<=1&&d<2.6)||I.t>70){ z.svInv=null; z.svLin={x:z.pos.x,z:z.pos.z,t:I.lin}; z.svWT=0; }
    else { let tx=I.x, tz=I.z; if(!(d<7&&losClear(z.pos,I))&&I.f){ const n=svZStep(z,I.f); if(n){ tx=n.x; tz=n.z; } }
      svZMove(z,tx,tz,dt,Math.max(0.5,z.speed*svZK('inv')*I.spd));
      I.mv+=dt; if(I.mv>2.5){ const m=Math.hypot(z.pos.x-I.px,z.pos.z-I.pz); I.mv=0; I.px=z.pos.x; I.pz=z.pos.z; if(m<0.5){ I.stk=(I.stk||0)+1; if(I.stk>=2){ z.svInv=null; z.svLin={x:z.pos.x,z:z.pos.z,t:I.lin*0.5}; } } else I.stk=0; } } }
  else if(z.svLin){ const L=z.svLin; L.t-=dt; if(L.t<=0){ z.svLin=null; }
    else { z.svWT=(z.svWT||0)-dt; if(!z.svW||z.svWT<=0){ z.svWT=rand(2.5,7); z.svPause=Math.random()<0.5; const a=Math.random()*6.283, r=rand(1,4.5); z.svW={x:L.x+Math.cos(a)*r,z:L.z+Math.sin(a)*r}; if(Math.random()<0.15) try{ zvoice(z,'groan',0.35); }catch(e){} }
      if(!z.svPause){ const sx=z.pos.x, sz=z.pos.z; const dd=svZMove(z,z.svW.x,z.svW.z,dt,z.speed*0.28); if(dd<0.5||Math.hypot(z.pos.x-sx,z.pos.z-sz)<0.0004) z.svPause=true; } } }
  else if(z.svH!=null){ const H=svZHById(z.svH); if(!H){ z.svH=null; } else { const tx=H.x+(z.svHo?z.svHo[0]:0), tz=H.z+(z.svHo?z.svHo[1]:0), d=Math.hypot(tx-z.pos.x,tz-z.pos.z);
      if(d>26){ const x=H.x, y=H.z; svZHLeave(z); svZInv(z,x,y,{spd:0.7}); }
      else if(d>0.8) svZMove(z,tx,tz,dt,d>3?Math.max(H.spd*1.3,z.speed*0.5):H.spd*1.05); } }
  collide(z.pos,z.kind==='brute'?0.4:0.32,solidIn,true); zKnock(z,dt); zAnimLod(z,dt); }
{ const uz=updateZombie; updateZombie=function(z,dt){ if(CUR!=='surv'||z.dead) return uz.apply(this,arguments);
    if(z.svWin&&z.state==='inside'){ svZWinFrame(z,dt); return; }
    if(z.win&&z.win.svFake&&z.state==='inside'){ z.win=null; z.noProp=1; }
    if(z.state==='inside'){
      if(!z.svIdle){ z._svCh=1; if(z.svLost===0) z.svLK={x:P.pos.x,z:P.pos.z}; }
      else if(z._svCh){ z._svCh=0; if(z.svLK) svZInv(z,z.svLK.x,z.svLK.z,{spd:0.65,lin:rand(18,40)}); }
      if(z.svIdle){ z.svDT=(z.svDT==null?rand(1,6):z.svDT)-dt; if(z.svDT<=0){ z.svDT=rand(4,9); svZThink(z); }
        if(z.svInv||z.svLin||z.svH!=null){ svZIdleFrame(z,dt); return; } } }
    return uz.apply(this,arguments); }; }

/* ---------------- janela: zumbi caçando entra pela janela ---------------- */
function svZWinFind(z){ const cx=Math.floor(z.pos.x/S), cz=Math.floor(z.pos.z/S); let best=null, bd=1e9;
  for(let dz=-3;dz<=3;dz++) for(let dx=-3;dx<=3;dx++){ const x=cx+dx, y=cz+dz; if(at(x,y)!=='W') continue; const u=x-SV.OX; if(u<0||u>=SV.CW||y<0||y>=SV.CH) continue; const k=y*SV.CW+u;
    const wx=(x+0.5)*S, wz=(y+0.5)*S, ax=SV.WD[k]===1, nx=ax?0:1, nz=ax?1:0;
    const sz=Math.sign((z.pos.x-wx)*nx+(z.pos.z-wz)*nz), sp=Math.sign((P.pos.x-wx)*nx+(P.pos.z-wz)*nz); if(!sz||sz===sp) continue;
    if(Math.hypot(P.pos.x-wx,P.pos.z-wz)>18) continue; const thin=SV.BI[k]>=0, L=thin?1.05:1.8;
    const land={x:wx-sz*nx*L,z:wz-sz*nz*L}, face={x:wx+sz*nx*(thin?0.62:1.35),z:wz+sz*nz*(thin?0.62:1.35)}, out={x:wx+sz*nx*(thin?1.3:1.5),z:wz+sz*nz*(thin?1.3:1.5)};
    if(!walkable(Math.floor(land.x/S),Math.floor(land.z/S))||!walkable(Math.floor(out.x/S),Math.floor(out.z/S))) continue;
    const d=Math.hypot(face.x-z.pos.x,face.z-z.pos.z); if(d<bd){ bd=d; best={k,x:wx,z:wz,nx,nz,sz,land,face,t:0,bang:0}; } }
  return best; }
function svZWinFrame(z,dt){ const W=z.svWin; W.t+=dt; z.t+=dt; z.moving=false;
  if(z.flashT>0){ z.flashT-=dt; if(z.flashT<=0) z.mats.forEach(m=>m.emissive.setHex(0)); }
  if(W.t>7||P.down){ z.svWin=null; return; }
  const d=Math.hypot(W.face.x-z.pos.x,W.face.z-z.pos.z);
  if(d>0.3&&W.t<4){ moveToward(z,W.face.x,W.face.z,dt,z.speed*(z.gaitK||1)); collide(z.pos,0.3,solidIn,true); }
  else { z.yaw=angLerp(z.yaw,Math.atan2(-W.sz*W.nx,-W.sz*W.nz),dt*8);
    if(!SVZM.glass.has(W.k)){ z.attackT=Math.max(z.attackT||0,0.3); W.bang+=dt; if(W.bang>0.75) svZGlassBreak(W.k,W.x,W.z,'zumbi'); }
    else { z.svWin=null; z.win={land:W.land,occupant:z,svFake:true}; z.from={x:z.pos.x,z:z.pos.z}; z.state='climb'; z.t=0; z.attackT=0; try{ zvoice(z,'attack',0.6); }catch(e){} } }
  zKnock(z,dt); zAnimLod(z,dt); }
function svZWinTick(dt){ const P0=SVZM.prof; if(!P0) return;
  for(const z of zombies){ if(z.dead||z.svIdle||z.state!=='inside'||z.svWin||z.svBash) continue; const dp=Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z); if(dp>24||dp<1.5) continue;
    if(z.svWinOK==null) z.svWinOK=Math.random()<P0.win; if(!z.svWinOK) continue;
    const mv=z._wx==null?1:Math.hypot(z.pos.x-z._wx,z.pos.z-z._wz); z._wx=z.pos.x; z._wz=z.pos.z; z._wst=mv<0.25?(z._wst||0)+0.4:0;
    const cx=Math.floor(z.pos.x/S), cz=Math.floor(z.pos.z/S), fv=flow[cx+cz*MW], st=Math.max(Math.abs(cx-Math.floor(P.pos.x/S)),Math.abs(cz-Math.floor(P.pos.z/S)));
    if(!(z._wst>=1.2||fv<0||fv>st*1.8+6)) continue; const W=svZWinFind(z); if(W) z.svWin=W; } }

/* ---------------- vidro ---------------- */
PM.glass=new THREE.MeshBasicMaterial({color:0xd8ecf4,fog:false}); PMK.glass=1;
function svZGlassSnd(x,z,vol){ try{ const sp=svZSp(x,z,55); if(sp.v<0.02) return; Snd.prio(()=>{ const o=Snd.out((vol||1)*sp.v,sp.pan,0.3,null); if(!o) return; const t=Snd.now;
    Snd.burstTo(o,{t,type:'highpass',freq:2800,dur:0.22,gain:0.55,attack:0.002}); Snd.burstTo(o,{t,type:'bandpass',freq:500,q:1.5,dur:0.08,gain:0.45});
    for(let i=0;i<9;i++){ const tt=t+0.03+Math.random()*0.55*Math.pow(Math.random(),0.6); Snd.oscTo(o,{t:tt,type:'sine',freq:2600+Math.random()*4200,dur:0.03+Math.random()*0.09,gain:0.05+Math.random()*0.07,attack:0.001}); Snd.burstTo(o,{t:tt,type:'bandpass',freq:5000+Math.random()*3000,q:6,dur:0.025,gain:0.18}); } }); }catch(e){} }
function svZGlassBreak(k,x,z,who){ if(SVZM.glass.has(k)) return false; SVZM.glass.add(k); SVZM.glassVer++; svZGlassApply(true);
  svZGlassSnd(x,z); try{ for(const s of [-1,1]) emit('glass',x,1.5,z,10,3.2,1.1,9); }catch(e){}
  svNoise(x,z,26,who==='jogador'?undefined:'vidro'); return true; }
function svZGlassApply(all){ if(!SV.chunks) return; for(const c of SV.chunks.values()){ const G2=c.g.userData.glass; if(!G2||(!all&&!c.g.visible)) continue; if(G2.ver===SVZM.glassVer) continue; G2.ver=SVZM.glassVer;
    const m=G2.m; if(!G2.hid) G2.hid=new Map(); let ch=false;
    for(let i=0;i<G2.k.length;i++){ const br=SVZM.glass.has(G2.k[i]); if(br&&!G2.hid.has(i)){ const M0=new THREE.Matrix4(); m.getMatrixAt(i,M0); G2.hid.set(i,M0); m.setMatrixAt(i,_zM); ch=true; } else if(!br&&G2.hid.has(i)){ m.setMatrixAt(i,G2.hid.get(i)); G2.hid.delete(i); ch=true; } }
    if(ch) m.instanceMatrix.needsUpdate=true; } }
/* cruza janelas no caminho da bala */
function svZRayWin(o,d,max,cb){ let last=-1; for(let t=0.4;t<max;t+=0.3){ const x=o.x+d.x*t, y=o.y+d.y*t, z=o.z+d.z*t, cx=Math.floor(x/S), cz=Math.floor(z/S); if(at(cx,cz)!=='W'||y<0.9||y>2.4) continue;
    const u=cx-SV.OX, k=cz*SV.CW+u; if(k===last||u<0||u>=SV.CW) continue; last=k; cb(k,(cx+0.5)*S,(cz+0.5)*S,t); } }

/* ---------------- som posicional próprio (sirene e gerador ficam tocando enquanto o jogador anda) ---------------- */
function svZSp(x,z,range){ const dx=x-P.pos.x, dz=z-P.pos.z, d=Math.hypot(dx,dz)||0.001, k=clamp(1-d/range,0,1); let v=Math.pow(k,1.4);
  if(d>2.5&&v>0&&!losClear({x:P.pos.x,z:P.pos.z},{x,z})) v*=0.55; const side=(dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/d; return {d,v,pan:clamp(side*1.05,-1,1)*Math.min(1,d/2)}; }

/* ---------------- silenciador e besta ---------------- */
Object.assign(SVIT,{
  silenciador:{n:'Silenciador caseiro',cat:'util',kg:0.35,st:1,d:'Cano, latas e trapos. Use com uma pistola, submetralhadora ou fuzil na mão: o tiro faz bem menos barulho e quase não clareia. Dura uns 40 tiros.',
    use:{t:2.6,v:'Rosqueando o silenciador',f:()=>{ const s=Wp.inv[Wp.cur]; if(!s||!SVSILOK.has(s.id)){ svBagAdd({id:'silenciador',q:1}); toast('Precisa estar com a arma na mão.',{bad:true}); return; } s.sil=40; toast('Silenciador na '+WEAPONS[s.id].name+' · 40 tiros'); try{ Snd.sample('rl_mag_in',{vol:0.6,rate:1.3})||Snd.place(); }catch(e){} }}},
  gerador:{n:'Gerador portátil',cat:'util',kg:22,st:1,d:'Use para pôr no chão. Ligado faz luz e MUITO barulho: os zumbis vêm ver (boa isca). Gasta gasolina.',use:{t:0,v:'Colocando'}}
});
const SVSILOK=new Set(['m1911','mp40','thompson','ppsh','stg44','kar98k','garand','bar']);
SVCAL.xbow='vir'; SVAM.vir={n:'Virotes',kg:0.03}; SVSTKM.vir=24; SVWKG.xbow=2.6;
SVRC.push({id:'silenciador',cat:'Armas de fogo',out:['silenciador',1],need:[['cano',1],['lata_vazia',2],['trapos',2],['fita',1]],t:8,b:1,n:'Silenciador caseiro',d:'Cano com latas e trapos por dentro. Na pistola, submetralhadora ou fuzil: bem menos barulho. Uns 40 tiros.'},
  {id:'besta',cat:'Armas de fogo',out:['w:xbow',1],need:[['madeira',3],['molas',2],['fita',1],['trapos',1]],t:12,b:1,n:'Besta',d:'Quase não faz barulho. Virote é fácil de fazer.'},
  {id:'virotes',cat:'Armas de fogo',out:['m:vir',4],need:[['madeira',1],['pregos',2]],t:4,n:'Virotes (4)',d:'Madeira e prego. Para a besta.'});
{ const add=(t,e)=>{ if(SVLT[t]) SVLT[t].L.push(e); }; add('vitrine',['w:xbow',0.9]); add('prateleira_mun',['m:vir',1,4,10]); add('bancada',['m:vir',0.6,2,6]); add('caixa_ferr',['silenciador',0.08]);
  add('armario_pol',['silenciador',0.15]); add('caixa_mil',['silenciador',0.25]); add('bancada',['gerador',0.18]); add('caixote',['gerador',0.06]); add('armario_mil',['m:vir',0.3,3,8]); }
{ const wx=svWX; svWX=function(a,b){ const r=wx.apply(this,arguments); if(a&&a.sil>0) r.sil=a.sil; return r; }; }
{ const us=svUseStart; svUseStart=function(it){ if(it&&it.id==='silenciador'){ const s=Wp.inv[Wp.cur]; if(!s||!SVSILOK.has(s.id)){ toast('Ponha na mão uma pistola, submetralhadora ou fuzil (espingarda, revólver e metralhadora não aceitam).',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; } }
    if(it&&it.id==='gerador'){ svZPlaceStart(it); return; } return us.apply(this,arguments); }; }
{ const sh=Snd.shot; Snd.shot=function(){ if(CUR==='surv'){ const s=curSlot(); if(s&&s.sil>0){ svZSilSnd(); return; } } return sh.apply(this,arguments); }; }
function svZSilSnd(){ try{ Snd.prio(()=>{ const o=Snd.out(0.85,0,0.12,null); if(!o) return; const t=Snd.now; Snd.burstTo(o,{t,type:'bandpass',freq:1000,freqEnd:420,q:1.2,dur:0.09,gain:0.6,attack:0.002});
    Snd.burstTo(o,{t,type:'highpass',freq:4500,dur:0.035,gain:0.22}); Snd.oscTo(o,{t,type:'triangle',freq:170,freqEnd:60,dur:0.08,gain:0.3}); Snd.burstTo(o,{t:t+0.045,type:'bandpass',freq:2700,q:5,dur:0.03,gain:0.32}); }); }catch(e){} }
v9On('fire',(s,d)=>{ if(CUR!=='surv'||!s) return;
  if(s.sil>0){ Wp.flashT=0; s.sil--; if(s.sil<=0){ s.sil=0; toast('O silenciador se desfez.',{bad:true}); } }
  /* janelas no caminho e carro com alarme */
  try{ const o=camera.position; _zD.set(0,0,-1).applyQuaternion(camera.quaternion); const t=rayWall({x:o.x,y:o.y,z:o.z},_zD,90);
    if(!d||!d.proj) svZRayWin(o,_zD,Math.min(t,90),(k,x,z)=>svZGlassBreak(k,x,z,'jogador'));
    svZAlarmShot(o,_zD,Math.min(t,90)); }catch(e){} });
/* silenciador na arma (modelo da mão) */
let _zSilG=null, _zSilM=null;
v9On('always',()=>{ if(typeof gunModel==='undefined') return; const s=CUR==='surv'?curSlot():null, want=!!(s&&s.sil>0&&gunModel&&gunModel.userData&&gunModel.userData.muzzlePt);
  const has=gunModel&&gunModel.userData&&gunModel.userData.svSil; if(want===!!has) return;
  if(has){ gunModel.remove(gunModel.userData.svSil); gunModel.userData.svSil=null; return; }
  if(!_zSilG){ _zSilG=new THREE.CylinderGeometry(1,1,1,14); _zSilM=new THREE.MeshPhongMaterial({color:0x2a2c2e,specular:0x555555,shininess:30}); }
  const mp=new THREE.Vector3().fromArray(gunModel.userData.muzzlePt), ax=Math.abs(mp.x)>Math.abs(mp.z)&&Math.abs(mp.x)>Math.abs(mp.y)?'x':Math.abs(mp.y)>Math.abs(mp.z)?'y':'z', sg=Math.sign(mp[ax])||1;
  const L=Math.max(0.05,mp.length()*0.42), r=L*0.17, m=new THREE.Mesh(_zSilG,_zSilM); m.scale.set(r,L,r); m.position.copy(mp); m.position[ax]+=sg*L*0.45;
  if(ax==='z') m.rotation.x=Math.PI/2; else if(ax==='x') m.rotation.z=Math.PI/2; m.renderOrder=gunModel.renderOrder||0; m.traverse(q=>{ q.layers.mask=gunModel.layers.mask; }); gunModel.add(m); gunModel.userData.svSil=m; });
{ const th=svTipHtml; svTipHtml=function(it){ let h=th.apply(this,arguments); if(it&&it.id==='w'&&it.sil>0) h+=`<div class="td" style="color:#9ac8a0">Silenciador: ${it.sil} tiros</div>`; if(it&&it.id==='w'&&it.w==='xbow') h+=`<div class="td" style="color:#9ac8a0">Quase sem barulho</div>`; return h; }; }

/* ---------------- alarme de carro ---------------- */
function svZAlarmIs(q){ if(q[6]||q[7]) return false; const h=(svCarHash(q)^0x5bd1e995)>>>0; return ((h>>>5)%100)<SVZM.alarmPct; }
function svZMats(){ if(SVZM.M) return SVZM.M; SVZM.M={led:new THREE.MeshBasicMaterial({color:0xff2010}),ledG:new THREE.SpriteMaterial({map:glowTex,color:0xff3020,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0.8}),
    fl:new THREE.SpriteMaterial({map:glowTex,color:0xfff0c8,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0.95}),fr:new THREE.SpriteMaterial({map:glowTex,color:0xff4a20,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0.95}),
    ledGeo:new THREE.BoxGeometry(0.035,0.02,0.035)}; return SVZM.M; }
function svZAlarmChunk(c){ const g=c.g, M=svZMats(); if(g.userData.za) g.remove(g.userData.za); const grp=new THREE.Group(); grp.name='svalarme';
  for(const q of (g.userData.cars||[])){ if(!svZAlarmIs(q)) continue; const [cx,cz,ry,Lx,Lz,Hb]=q, key=Math.round(cx*10)+','+Math.round(cz*10); let A=SVZM.alarms.get(key);
    if(!A){ const h=svCarHash(q); A={key,x:cx,z:cz,ry,Lx,Lz,Hb,sg:q[8]?q[8].f:((h>>>13)&1?1:-1),st:'armed',t:0,dis:0,nT:0}; SVZM.alarms.set(key,A); }
    const cg=new THREE.Group(); cg.position.set(cx,0,cz); cg.rotation.y=ry;
    const cab=Math.abs(ry)>0.1?-0.15:0.15;   /* a cabine do 81 fica um pouco deslocada */
    const led=new THREE.Mesh(M.ledGeo,M.led), dsh=q[8]&&q[8].V&&q[8].V.dash; if(dsh) led.position.set(A.sg*dsh[0],dsh[1],A.sg*dsh[2]); else led.position.set(-0.42,0.36+Hb+0.012,cab+A.sg*1.07); cg.add(led);   /* no painel, atrás do para-brisa (A5) */
    const lg=new THREE.Sprite(M.ledG); lg.position.copy(led.position); lg.position.y+=0.02; lg.scale.set(0.28,0.28,1); cg.add(lg);
    const fl=[]; for(const a of [-1,1]) for(const e of [1,-1]){ const s=new THREE.Sprite(e===1?M.fl:M.fr); s.position.set(a*(Lx/2-0.3),0.36+Hb*0.6,e*A.sg*(Lz/2+0.1)); s.scale.set(1.4,1.4,1); s.visible=false; cg.add(s); fl.push(s); }
    A.led=led; A.lg=lg; A.fl=fl; led.visible=lg.visible=A.st==='armed'; grp.add(cg); }
  g.add(grp); g.userData.za=grp; g.userData.zaRun=SV.run; }
/* distância do ponto até a lataria (no espaço do carro) */
function svZCarD(A,x,z){ const c=Math.cos(A.ry), s=Math.sin(A.ry), dx=x-A.x, dz=z-A.z, lx=dx*c-dz*s, lz=dx*s+dz*c; const ex=Math.max(0,Math.abs(lx)-A.Lx/2), ez=Math.max(0,Math.abs(lz)-A.Lz/2); return Math.hypot(ex,ez); }
function svZAlarmTrigger(A,why){ if(!A||A.st!=='armed') return false; A.st='ring'; A.t=0; A.nT=0; if(A.led){ A.led.visible=A.lg.visible=false; } svZHeat(A.x,A.z,4);
  if(Math.hypot(A.x-P.pos.x,A.z-P.pos.z)<40) toast(why||'O alarme do carro disparou!',{bad:true}); return true; }
function svZAlarmStop(A,st){ A.st=st||'off'; A.t=0; if(A.fl) for(const s of A.fl) s.visible=false; if(A.led){ A.led.visible=A.lg.visible=false; } svZSirenOff(A); }
function svZAlarmShot(o,d,max){ for(const A of SVZM.alarms.values()){ if(A.st==='off'||A.st==='dead') continue; const dp=Math.hypot(A.x-P.pos.x,A.z-P.pos.z); if(dp>max+4) continue;
    /* raio contra a caixa do carro, no espaço dele */
    const c=Math.cos(A.ry), s=Math.sin(A.ry), ox=o.x-A.x, oz=o.z-A.z, lx=ox*c-oz*s, lz=ox*s+oz*c, dx=d.x*c-d.z*s, dz=d.x*s+d.z*c;
    let t0=0, t1=max; const slab=(p,v,h)=>{ if(Math.abs(v)<1e-6){ if(Math.abs(p)>h){ t0=1e9; } return; } let a=(-h-p)/v, b=(h-p)/v; if(a>b){ const q=a; a=b; b=q; } t0=Math.max(t0,a); t1=Math.min(t1,b); };
    slab(lx,dx,A.Lx/2); slab(lz,dz,A.Lz/2); const hit=t0<=t1&&t0<max&&o.y+d.y*t0<1.7&&o.y+d.y*t0>0.2;
    if(hit){ try{ Snd.sample('hit_metal',{vol:0.6,x:o.x+d.x*t0,z:o.z+d.z*t0,range:30}); }catch(e){} if(dp>6){ const was=A.st==='ring'; svZAlarmStop(A,'dead'); toast(was?'Você calou o alarme com um tiro.':'Alarme do carro quebrado.'); } else svZAlarmTrigger(A,'Você acertou o carro e o alarme disparou!'); }
    else if(dp<6&&A.st==='armed') svZAlarmTrigger(A,'O tiro perto disparou o alarme do carro!'); } }
/* sirene sintetizada (não tem som pronto): sobe e desce, dois tons, bipe rápido; uma volta a cada 12 s */
function svZSirenOn(A){ if(A.snd||SVZM.sir.length>=2) return; const ctx=Snd.ctx; if(!ctx) return; let out=null; try{ out=Snd.prio(()=>Snd.out(1,0,0.3,null)); }catch(e){} if(!out) return;
  const o1=ctx.createOscillator(), o2=ctx.createOscillator(), lp=ctx.createBiquadFilter(), g=ctx.createGain(), p=ctx.createStereoPanner?ctx.createStereoPanner():null;
  o1.type='square'; o2.type='sawtooth'; lp.type='lowpass'; lp.frequency.value=2400; g.gain.value=0; o1.connect(lp); o2.connect(lp); lp.connect(g); if(p){ g.connect(p); p.connect(out); } else g.connect(out);
  o1.start(); o2.start(); A.snd={o1,o2,g,p,lp}; SVZM.sir.push(A); }
function svZSirenOff(A){ const S2=A.snd; if(!S2) return; A.snd=null; const i=SVZM.sir.indexOf(A); if(i>=0) SVZM.sir.splice(i,1); try{ const t=Snd.now; S2.g.gain.setTargetAtTime(0,t,0.05); S2.o1.stop(t+0.3); S2.o2.stop(t+0.3); }catch(e){} }
function svZSirenFrame(A){ const S2=A.snd; if(!S2) return; const t=A.t, ph=t%12, now=Snd.now; let f, amp=1;
  if(ph<4) f=520+900*((t*1.6)%1); else if(ph<8) f=(Math.floor(t*2.6)%2)?1250:780; else { f=1000+300*Math.sin(t*30); amp=(Math.floor(t*9)%2)?1:0.2; }
  const sp=svZSp(A.x,A.z,140), v=(G.state==='playing'?1:0)*sp.v*0.11*amp; try{ S2.o1.frequency.setTargetAtTime(f,now,0.008); S2.o2.frequency.setTargetAtTime(f*1.006,now,0.008); S2.g.gain.setTargetAtTime(v,now,0.03); if(S2.p) S2.p.pan.setTargetAtTime(sp.pan,now,0.05); S2.lp.frequency.setTargetAtTime(900+2400*sp.v,now,0.1); }catch(e){} }
/* E perto da porta: desarma (ou desliga tocando) */
const SVZAI={A:null,get x(){ return this.A?P.pos.x-Math.sin(P.yaw)*0.05:-1e6; }, get z(){ return this.A?P.pos.z-Math.cos(P.yaw)*0.05:-1e6; }, r:2.2, hold:true,
  enabled:()=>CUR==='surv'&&!!SVZAI.A&&!(typeof SVI!=='undefined'&&SVI.open)&&!SVZM.place,
  text:()=>{ const A=SVZAI.A; if(!A) return ''; const k=A.dis>0?` · ${Math.min(99,Math.round(A.dis/2.6*100))}%`:''; const c=svZTrunk(A), tr=c?` · ${PRESS} abre o porta-malas`+(A.st==='armed'&&!c.items?' (dispara!)':''):'';
    return A.st==='ring'?`${HOLD} para arrancar o fio da sirene${k}${tr}`:`${HOLD} para desarmar o alarme do carro (luz vermelha piscando)${k}${tr}`; },
  holdUse:dt=>{ const A=SVZAI.A; if(!A) return; A.dis+=dt; A.disT=G.t; if(Math.random()<dt*5) try{ Snd.ui('tick'); }catch(e){}
    if(A.dis>=2.6){ A.dis=-1e9; const was=A.st==='ring'; svZAlarmStop(A,'off'); toast(was?'Você arrancou o fio da sirene.':'Alarme desarmado.'); try{ Snd.sample('rl_lever',{vol:0.6})||Snd.place(); }catch(e){} } } };
interacts.push(SVZAI);
function svZAlarmFrame(dt){ const M=svZMats(), t=G.t; M.ledG.opacity=(t%1.3)<0.14?0.95:0.12; M.led.color.setHex((t%1.3)<0.14?0xff2a10:0x3a0804);
  const fon=(t*2.6)%1<0.55; M.fl.opacity=M.fr.opacity=fon?0.95:0; let near=null, nd=3.2;
  for(const A of SVZM.alarms.values()){ const d=Math.hypot(A.x-P.pos.x,A.z-P.pos.z);
    if(A.st==='armed'){ if(d<12){ const cd=svZCarD(A,P.pos.x,P.pos.z); if(P.sprinting&&cd<0.9) svZAlarmTrigger(A,'Você esbarrou no carro correndo e o alarme disparou!'); if(cd<1.6&&cd<nd){ nd=cd; near=A; } } }
    else if(A.st==='ring'){ A.t+=dt; if(A.fl) for(const s of A.fl) s.visible=true; A.nT-=dt; if(A.nT<=0){ A.nT=1.6; svNoise(A.x,A.z,80,'alarme'); }
      if(d<150) svZSirenOn(A); else svZSirenOff(A); svZSirenFrame(A); if(d<12&&svZCarD(A,P.pos.x,P.pos.z)<1.6&&svZCarD(A,P.pos.x,P.pos.z)<nd){ nd=0; near=A; }
      if(A.t>40){ svZAlarmStop(A,Math.random()<0.5?'armed':'off'); if(A.st==='armed'&&A.led) A.led.visible=A.lg.visible=true; if(d<60) toast('O alarme do carro parou.'); } }
    if(A.dis&&!IN.use){ if(A.dis>0&&A.dis<0.25){ const c=svZTrunk(A); if(c) svcSearch(c); } A.dis=0; } }
  /* só olhando para o carro (para não tapar a porta ou o móvel do lado) */
  if(near){ const q=svZCarPt(near,P.pos.x,P.pos.z), dx=q.x-P.pos.x, dz=q.z-P.pos.z, d=Math.hypot(dx,dz); if(d>0.45&&(-dx*Math.sin(P.yaw)-dz*Math.cos(P.yaw))/d<0.3) near=null; }
  SVZAI.A=near; }
/* o porta-malas (ponto de revistar) deste carro, se o jogador está nele */
function svZTrunk(A){ const c=typeof SVC!=='undefined'?SVC.near:null; return c&&c.type==='porta_malas'&&Math.hypot(c.x-A.x,c.z-A.z)<0.6?c:null; }
/* ponto da lataria mais perto do jogador (o E aparece olhando para o carro) */
function svZCarPt(A,x,z){ const c=Math.cos(A.ry), s=Math.sin(A.ry), dx=x-A.x, dz=z-A.z; const lx=clamp(dx*c-dz*s,-A.Lx/2,A.Lx/2), lz=clamp(dx*s+dz*c,-A.Lz/2,A.Lz/2); return {x:A.x+lx*c+lz*s,z:A.z-lx*s+lz*c}; }
/* abrir o porta-malas de carro com alarme */
{ const cs=svcSearch; svcSearch=function(c){ if(CUR==='surv'&&c&&c.type==='porta_malas'&&!c.items){ for(const A of SVZM.alarms.values()) if(A.st==='armed'&&svZCarD(A,c.x,c.z)<2.2){ svZAlarmTrigger(A,'Abriu o porta-malas e o alarme disparou!'); break; } } return cs.apply(this,arguments); }; }
/* soco ou golpe na janela ou no carro */
{ const s0=svStrike; svStrike=function(){ const r=s0.apply(this,arguments); if(r||CUR!=='surv') return r;
    try{ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), M=SVB.melee?SVMEL[SVB.melee.id]:null, reach=M?1.75+M.reach:1.6;
      svZRayWin({x:P.pos.x,y:1.6,z:P.pos.z},{x:fx,y:0,z:fz},reach+0.2,(k,x,z)=>{ svZGlassBreak(k,x,z,'jogador'); });
      for(const A of SVZM.alarms.values()){ if(A.st!=='armed'&&A.st!=='ring') continue; const px=P.pos.x+fx*reach*0.8, pz=P.pos.z+fz*reach*0.8; if(svZCarD(A,px,pz)<0.35){ try{ Snd.sample('hit_metal',{vol:0.8}); }catch(e){} svZAlarmTrigger(A,'Bateu no carro e o alarme disparou!'); break; } } }catch(e){} return r; }; }

/* ---------------- hordas ---------------- */
function svZHById(id){ for(const H of SVZM.hordes) if(H.id===id) return H; return null; }
function svZHLeave(z){ z.svH=null; z.svHo=null; }
function svZRoadOk(u,v){ if(u<0||v<0||u>=SV.CW||v>=SV.CH) return false; const k=v*SV.CW+u; return SV.GK[k]===SVG.road&&SV.SK[k]===SVS.none; }
/* caminho pelas ruas (busca em largura na grade da cidade; uma vez por trecho) */
function svZRoute(u0,v0,u1,v1){ const W=SV.CW, H=SV.CH; if(!SVZM.bfs) SVZM.bfs=new Int32Array(W*H); const prev=SVZM.bfs; prev.fill(-1); const s=v0*W+u0, e=v1*W+u1; prev[s]=s; const q=[s]; let h=0, ok=false;
  while(h<q.length){ const i=q[h++]; if(i===e){ ok=true; break; } const u=i%W, v=(i/W)|0; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const uu=u+a, vv=v+b; if(!svZRoadOk(uu,vv)) continue; const j=vv*W+uu; if(prev[j]>=0) continue; prev[j]=i; q.push(j); } }
  if(!ok) return null; const pts=[]; let i=e, n=0; while(i!==s){ if(n++%5===0) pts.push([((i%W)+SV.OX+0.5)*S,(((i/W)|0)+0.5)*S]); i=prev[i]; } return pts.reverse(); }
function svZRoadNear(x,z){ const u0=Math.floor(x/S)-SV.OX, v0=Math.floor(z/S); for(let r=0;r<12;r++) for(let a=-r;a<=r;a++) for(const [u,v] of [[u0+a,v0-r],[u0+a,v0+r],[u0-r,v0+a],[u0+r,v0+a]]) if(svZRoadOk(u,v)) return [u,v]; return null; }
function svZHordeInit(R){ SVZM.hordes=[]; const P0=SVZM.prof; if(!P0) return; const W=SV.CW, H=SV.CH; let id=1;
  /* estilo DayZ: poucas hordas pequenas e, as vezes (40%), uma horda grande a mais; nao mexe no perfil */
  const nH=P0.hordes+(R()<0.4?1:0), big=nH>P0.hordes;
  for(let n=0;n<nH;n++){ let u=0, v=0, ok=false; for(let t=0;t<400&&!ok;t++){ u=Math.floor(R()*W); v=Math.floor(R()*H); ok=svZRoadOk(u,v)&&Math.hypot(u-SV.spawn.u,v-SV.spawn.v)>70; } if(!ok) continue;
    const hN=(big&&n===nH-1)?[26,40]:P0.hN;
    const N=hN[0]+Math.floor(R()*(hN[1]-hN[0]+1)), x=(u+SV.OX+0.5)*S, z=(v+0.5)*S, Hd={id:id++,x,z,path:[],pi:0,wait:R()*40,spd:0.55+R()*0.3,n:N,warn:false,gT:0,inv:null,cnt:N}; SVZM.hordes.push(Hd);
    const rr=Math.sqrt(N)*1.5; for(let i=0;i<N;i++){ const a=R()*6.283, r=Math.sqrt(R())*rr; SVP.pop.push({x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,tx:null,tz:null,h:Hd.id,ho:[Math.cos(a)*r,Math.sin(a)*r]}); } } }
function svZHordeTick(dt){ for(const H of SVZM.hordes.slice()){
    if(H.wait>0){ H.wait-=dt; }
    else if(!H.path.length||H.pi>=H.path.length){ H.path=[]; H.pi=0; if(H.inv){ H.inv=null; H.wait=20+Math.random()*40; continue; }
      const st=svZRoadNear(H.x,H.z); if(st){ for(let t=0;t<14;t++){ const a=Math.random()*6.283, r=50+Math.random()*90, u=Math.floor(st[0]+Math.cos(a)*r), v=Math.floor(st[1]+Math.sin(a)*r); if(!svZRoadOk(u,v)) continue; const p=svZRoute(st[0],st[1],u,v); if(p&&p.length>2){ H.path=p; break; } } }
      if(!H.path.length) H.wait=10; }
    else { const [tx,tz]=H.path[H.pi], dx=tx-H.x, dz=tz-H.z, d=Math.hypot(dx,dz), s=Math.min(d,H.spd*(H.inv?2.1:1)*dt); if(d<0.6) H.pi++; else { H.x+=dx/d*s; H.z+=dz/d*s; } }
    for(const p of SVP.pop) if(p.h===H.id){ p.tx=H.x+p.ho[0]; p.tz=H.z+p.ho[1]; }
    /* aviso e gemidos */
    const dp=Math.hypot(H.x-P.pos.x,H.z-P.pos.z); if(dp<75&&!H.warn){ H.warn=true; toast('Você ouve uma horda passando por perto…',{bad:true}); } else if(dp>130) H.warn=false;
    H.gT-=dt; if(dp<85&&H.gT<=0){ H.gT=1.2+Math.random()*2.2; try{ Snd.zvoice('groan',H.x+rand(-7,7),H.z+rand(-7,7),1.1,rand(0.78,1.05),95); }catch(e){} } } }
function svZHordeCount(){ const c=new Map(); for(const p of SVP.pop) if(p.h!=null) c.set(p.h,(c.get(p.h)||0)+1); for(const z of zombies) if(!z.dead&&z.svH!=null) c.set(z.svH,(c.get(z.svH)||0)+1);
  for(const H of SVZM.hordes){ H.cnt=c.get(H.id)||0; } SVZM.hordes=SVZM.hordes.filter(H=>H.cnt>=3); }
{ const sf=svSpawnFrom; svSpawnFrom=function(p){ const z=sf.apply(this,arguments); if(z&&p.h!=null&&svZHById(p.h)){ z.svH=p.h; z.svHo=p.ho; } return z; }; }
{ const po=svPopOf; svPopOf=function(z){ const r=po.apply(this,arguments); if(z.svH!=null&&z.svIdle){ r.h=z.svH; r.ho=z.svHo; } else if(z.svInv){ r.tx=z.svInv.x; r.tz=z.svInv.z; } return r; }; }

/* ---------------- geradores ---------------- */
function svZGenMats(){ if(SVZM.GM) return SVZM.GM; const ph=(c,s)=>new THREE.MeshPhongMaterial({color:c,specular:s||0x222222,shininess:30});
  SVZM.GM={body:ph(0xb8a020,0x443a10),frame:ph(0x1c1c1e,0x444444),eng:ph(0x3a3c40,0x555555),tank:ph(0xa02818,0x442010),bulbOn:new THREE.MeshBasicMaterial({color:0xfff4d8}),bulbOff:ph(0x8a8678),
    glow:new THREE.SpriteMaterial({map:glowTex,color:0xfff0c8,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0.9}),box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,12)}; return SVZM.GM; }
function svZGenModel(){ const M=svZGenMats(), g=new THREE.Group(), B=new THREE.Group(); g.add(B); const box=(m,sx,sy,sz,x,y,z,par)=>{ const o=new THREE.Mesh(M.box,m); o.scale.set(sx,sy,sz); o.position.set(x,y,z); (par||B).add(o); return o; };
  const cyl=(m,r,h,x,y,z,rx,rz,par)=>{ const o=new THREE.Mesh(M.cyl,m); o.scale.set(r,h,r); o.position.set(x,y,z); o.rotation.set(rx||0,0,rz||0); (par||B).add(o); return o; };
  for(const a of [-1,1]) for(const c of [-1,1]){ cyl(M.frame,0.018,0.5,a*0.36,0.25,c*0.24); } for(const c of [-1,1]){ cyl(M.frame,0.018,0.72,0,0.5,c*0.24,0,Math.PI/2); cyl(M.frame,0.018,0.72,0,0.02,c*0.24,0,Math.PI/2); }
  box(M.eng,0.34,0.3,0.36,-0.1,0.2,0); box(M.body,0.3,0.26,0.38,0.2,0.18,0); box(M.tank,0.42,0.12,0.3,0,0.42,0); cyl(M.frame,0.035,0.04,0.12,0.5,0); cyl(M.eng,0.05,0.22,-0.32,0.25,0.1,0,Math.PI/2);
  box(M.frame,0.12,0.08,0.02,0.2,0.2,0.2); cyl(M.frame,0.012,1.3,0.32,0.95,-0.2);   /* haste da lâmpada */
  const bulb=new THREE.Mesh(M.box,M.bulbOff); bulb.scale.set(0.16,0.1,0.12); bulb.position.set(0.32,1.62,-0.2); g.add(bulb); const gl=new THREE.Sprite(M.glow); gl.position.set(0.32,1.6,-0.2); gl.scale.set(1.6,1.6,1); g.add(gl);
  g.userData={B,bulb,gl}; g.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.receiveShadow=false; } }); return g; }
function svZGenAdd(o){ const g=svZGenModel(); g.position.set(o.x,0,o.z); g.rotation.y=o.ry||0; MAPG.surv.add(g); o.g=g; o.ht=0; o.nT=Math.random()*3;
  o.it={x:o.x,z:o.z,r:2,hold:true,enabled:()=>CUR==='surv'&&SVZM.gens.includes(o)&&!SVZM.place&&!(typeof SVI!=='undefined'&&SVI.open),
    text:()=>{ if(o.ht>0.25&&!o.on&&!o.world) return `Guardando o gerador… ${Math.min(100,Math.round((o.ht-0.25)/0.6*100))}%`; const gas=SVB.items.find(q=>q.id==='gasolina');
      const tk=`tanque ${Math.ceil(o.fuel*100)}%`; let s=o.on?`${PRESS} para desligar o gerador · ${tk}`:o.fuel>0?`${PRESS} para ligar o gerador (barulho!) · ${tk}`:gas?`${PRESS} para encher o gerador com gasolina`:'Gerador sem gasolina';
      return s+(!o.on&&!o.world?` · ${HOLD} para guardar`:''); },
    holdUse:dt=>{ o.ht+=dt; if(o.ht>=0.85&&!o.took&&!o.on&&!o.world){ o.took=1; const put=svBagAdd({id:'gerador',q:1,fuel:o.fuel}); if(!put){ toast('A mochila está cheia.',{bad:true}); return; } svZGenRemove(o); toast('Guardou o gerador.'); } }};
  g.updateMatrixWorld(true); g.userData.bulb.getWorldPosition(_zV); o.lx=_zV.x; o.ly=_zV.y-0.15; o.lz=_zV.z;
  interacts.push(o.it); SVZM.gens.push(o); return o; }
function svZGenRemove(o){ MAPG.surv.remove(o.g); const i=interacts.indexOf(o.it); if(i>=0) interacts.splice(i,1); const j=SVZM.gens.indexOf(o); if(j>=0) SVZM.gens.splice(j,1); if(o.snd){ try{ o.snd.stop(0.2); }catch(e){} o.snd=null; } }
function svZGenToggle(o){ if(o.on){ o.on=false; try{ Snd.sample('rl_lever',{vol:0.6,rate:0.7}); }catch(e){} return; }
  if(o.fuel<=0){ const gas=SVB.items.find(q=>q.id==='gasolina'); if(!gas){ toast('Sem gasolina.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; } if((gas.q||1)>1) gas.q--; else SVB.items.splice(SVB.items.indexOf(gas),1); o.fuel=1; toast('Encheu o gerador.'); try{ Snd.gulp(); }catch(e){} return; }
  o.on=true; o.nT=0; try{ Snd.sample('car_start',{vol:0.7,rate:1.35,x:o.x,z:o.z,range:40}); }catch(e){} }
function svZGenFrame(dt){ const t=G.t, M=svZGenMats();
  for(const o of SVZM.gens){ if(o.ht>0&&!IN.use){ if(o.ht<0.25&&!o.took) svZGenToggle(o); o.ht=0; o.took=0; }
    const d=Math.hypot(o.x-P.pos.x,o.z-P.pos.z);
    if(o.on){ o.fuel-=dt/o.burn; if(o.fuel<=0){ o.fuel=0; o.on=false; if(d<40) toast('O gerador parou: acabou a gasolina.'); }
      o.nT-=dt; if(o.nT<=0){ o.nT=4; svNoise(o.x,o.z,46,'gerador'); svZHeat(o.x,o.z,0.8); }
      const U=o.g.userData; U.B.position.set(rand(-1,1)*0.004,rand(0,1)*0.004,rand(-1,1)*0.004); }
    const U=o.g.userData; U.bulb.material=o.on?M.bulbOn:M.bulbOff; U.gl.visible=o.on;
    /* som: a gravação do gerador em volta, com o volume pela distância */
    if(o.on&&d<60&&G.state==='playing'){ if(!o.snd||o.snd.dead){ try{ o.snd=Snd.sample('generator',{loop:true,vol:1,prio:true}); if(o.snd) o.snd.g.gain.value=0; }catch(e){} } if(o.snd){ const sp=svZSp(o.x,o.z,60); try{ o.snd.g.gain.setTargetAtTime(sp.v*0.9,Snd.now,0.1); }catch(e){} } }
    else if(o.snd){ try{ o.snd.stop(0.3); }catch(e){} o.snd=null; } } }
/* alguns prédios ainda com gerador ligado */
function svZGenWorld(R){ const types=['posto','hospital','mercado','oficina','delegacia','bombeiros','quartel','armazem'], L=SV.bld.filter(b=>types.includes(b.type)); const n=Math.min(L.length,2+Math.floor(R()*2));
  for(let i=0;i<n;i++){ const b=L.splice(Math.floor(R()*L.length),1)[0]; if(!b) break; if(Math.hypot((b.x0+b.x1)/2-SV.spawn.u,(b.z0+b.z1)/2-SV.spawn.v)<30) continue;
    let pos=null; for(let t=0;t<40&&!pos;t++){ const u=b.x0+1+Math.floor(R()*Math.max(1,b.x1-b.x0-1)), v=b.z0+1+Math.floor(R()*Math.max(1,b.z1-b.z0-1)), x=u+SV.OX; if(walkable(x,v)&&SV.BI[v*SV.CW+u]===b.n) pos={x:(x+0.5)*S,z:(v+0.5)*S}; }
    if(!pos) continue; svZGenAdd({x:pos.x,z:pos.z,ry:R()*6.28,fuel:0.35+R()*0.65,on:true,world:true,burn:900,b,bx:((b.x0+b.x1)/2+SV.OX+0.5)*S,bz:((b.z0+b.z1)/2+0.5)*S}); svZHeat(pos.x,pos.z,5); } }
/* luzes: as 6 dos postes (91) também servem para o gerador, o prédio dele e o alarme piscando */
function svDnExtra(list,px,pz){ if(CUR!=='surv') return;
  for(const o of SVZM.gens){ if(!o.on) continue; const d=Math.hypot(o.x-px,o.z-pz); if(d>60) continue; list.push({d:d*0.6,k:'x',x:o.lx,y:o.ly,z:o.lz,col:0xfff0d0,dist:15,I:()=>1.7*(0.96+0.04*Math.sin(G.t*40))});
    if(o.world&&o.bx!=null){ const db=Math.hypot(o.bx-px,o.bz-pz); if(db<70) list.push({d:db*0.7,k:'x',x:o.bx,y:2.5,z:o.bz,col:0xffe0b0,dist:20,I:()=>1.3*(0.93+0.07*Math.sin(G.t*31))}); } }
  for(const A of SVZM.alarms.values()){ if(A.st!=='ring') continue; const d=Math.hypot(A.x-px,A.z-pz); if(d<55) list.push({d:d*0.5,k:'x',x:A.x,y:1.2,z:A.z,col:0xffe6c0,dist:11,I:()=>((G.t*2.6)%1<0.55?1.8:0)}); } }
/* pôr o gerador: mesma mira da lamparina, só no chão */
function svZPlaceStart(it){ if(CUR!=='surv'||SVZM.place) return; if(typeof SVI!=='undefined'&&SVI.open) setTimeout(()=>{ try{ svInvClose(); }catch(e){} },0);
  const g=svZGenModel(); g.traverse(o=>{ if(o.isMesh) o.material=svLpMats().ok; }); g.userData.gl.visible=false; MAPG.surv.add(g); SVZM.place={it,g,aim:null};
  let el=SVZM.el; if(!el){ el=SVZM.el=v9El('div',''); el.id='svlphint'; el.className='svzph'; document.body.appendChild(el); } el.style.display=''; }
function svZPlaceEnd(){ const p=SVZM.place; if(!p) return; MAPG.surv.remove(p.g); SVZM.place=null; if(SVZM.el) SVZM.el.style.display='none'; }
function svZPlaceTick(){ const p=SVZM.place; if(!p) return; if(CUR!=='surv'||G.state!=='playing'||P.down||SVB.items.indexOf(p.it)<0){ svZPlaceEnd(); return; }
  let a=svLpAim(); if(a&&a.wall) a=null; if(a&&a.ok&&Math.hypot(a.x-P.pos.x,a.z-P.pos.z)<0.9) a=Object.assign({},a,{ok:false,why:'Muito perto de você.'}); p.aim=a; p.g.visible=!!a;
  if(a){ p.g.position.set(a.x,a.y,a.z); p.g.rotation.y=P.yaw; if(p.okWas!==a.ok){ const m=svLpMats(); p.g.traverse(o=>{ if(o.isMesh) o.material=a.ok?m.ok:m.bad; }); p.okWas=a.ok; } }
  if(SVZM.el) SVZM.el.innerHTML=`<b>Clique</b> ou <b>E</b>: pôr o gerador no chão · <b>botão direito</b>: cancelar<i>${a?a.why:'Mire no chão, mais perto.'}</i>`; }
function svZPlaceDo(){ const p=SVZM.place; if(!p) return; const a=p.aim; if(!a||!a.ok){ try{ Snd.ui('deny'); }catch(e){} return; } const it=p.it, i=SVB.items.indexOf(it); if(i<0){ svZPlaceEnd(); return; }
  const fuel=it.fuel!=null?it.fuel:0.5; if((it.q||1)>1) it.q--; else SVB.items.splice(i,1); svZPlaceEnd(); svZGenAdd({x:a.x,z:a.z,ry:P.yaw,fuel,on:false,world:false,burn:600}); try{ Snd.place(); }catch(e){} toast('E liga o gerador. Ele faz muito barulho.'); }
addEventListener('mousedown',e=>{ if(!SVZM.place||(typeof SVI!=='undefined'&&SVI.open)) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.button===2) svZPlaceEnd(); else if(e.button===0) svZPlaceDo(); },true);
addEventListener('keydown',e=>{ if(!SVZM.place||e.repeat) return; if(e.code==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); svZPlaceEnd(); } else if(e.code==='KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); svZPlaceDo(); } },true);
{ const up=updatePlayer; updatePlayer=function(dt){ if(SVZM.place){ IN.fire=false; IN.edges.delete('fire'); IN.edges.delete('knife'); IN.edges.delete('use'); } return up.apply(this,arguments); }; }
{ const a0=svAttack; svAttack=function(){ if(SVZM.place) return; return a0.apply(this,arguments); }; }
{ const th=svTipHtml; svTipHtml=function(it){ let h=th.apply(this,arguments); if(it&&it.id==='gerador') h+=`<div class="td" style="color:#e0b070">Gasolina: ${Math.ceil((it.fuel!=null?it.fuel:0.5)*100)}%</div>`; return h; }; }

/* ---------------- rádio: a pista do começo ---------------- */
v9Css(`#svznote{position:fixed;left:22px;bottom:118px;z-index:14;max-width:min(440px,70vw);padding:10px 14px 11px;background:rgba(10,9,7,.78);border:1px solid rgba(201,162,74,.35);border-left:3px solid #c9a24a;
  font:13px/1.45 "Special Elite",monospace;color:#e8dcc0;pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity .8s,transform .8s}
#svznote.on{opacity:1;transform:none}#svznote b{display:block;font:700 11px "Stardos Stencil",Impact;letter-spacing:.18em;color:#c9a24a;margin-bottom:4px}`);
function svZNote(){ const p=SVZM.prof; if(!p) return; let el=SVZM.note; if(!el){ el=SVZM.note=v9El('div',''); el.id='svznote'; document.body.appendChild(el); }
  el.innerHTML=`<b>RÁDIO · CHIADO</b>${p.note}`; el.classList.add('on'); try{ Snd.comms&&Snd.comms(true); }catch(e){} clearTimeout(SVZM.noteT); SVZM.noteT=setTimeout(()=>el.classList.remove('on'),14000); }

/* ---------------- a cada quadro ---------------- */
v9On('frame',dt=>{ if(CUR!=='surv'||!SV.chunks) return; dt=Math.min(dt||0.016,0.1); SVZM.t+=dt;
  /* alarmes: monta o que falta nos pedaços à vista */
  let built=0; for(const c of SV.chunks.values()){ if(built>=2) break; if(!c.g.visible) continue; if(c.g.userData.zaRun!==SV.run){ try{ svZAlarmChunk(c); }catch(e){ console.warn('[Bunker] alarme',e); c.g.userData.zaRun=SV.run; } built++; } }
  svZGlassApply(false);
  if(G.state!=='playing'){ for(const A of SVZM.sir) svZSirenFrame(A); return; }
  try{ svZAlarmFrame(dt); }catch(e){ console.warn('[Bunker] alarme',e); }
  try{ svZGenFrame(dt); }catch(e){ console.warn('[Bunker] gerador',e); }
  svZPlaceTick();
  SVZM.hT-=dt; if(SVZM.hT<=0){ SVZM.hT=0.25; try{ svZHordeTick(0.25); }catch(e){ console.warn('[Bunker] horda',e); } }
  SVZM.thinkT-=dt; if(SVZM.thinkT<=0){ SVZM.thinkT=0.4; try{ svZWinTick(0.4); }catch(e){} }
  /* movimento: esfria devagar; onde o jogador fica esquenta um pouco; os que dormem vão aos poucos para onde tem movimento */
  SVZM.heatT-=dt; if(SVZM.heatT<=0&&SVZM.heat){ SVZM.heatT=2; const k=Math.exp(-2/360); for(let i=0;i<SVZM.heat.length;i++) SVZM.heat[i]*=k; svZHeat(P.pos.x,P.pos.z,0.025);
    const n=Math.ceil(SVP.pop.length*0.02); for(let i=0;i<n;i++){ const p=SVP.pop[Math.floor(Math.random()*SVP.pop.length)]; if(!p||p.tx!=null||p.h!=null) continue; const h=svZHot(p.x,p.z); if(h){ p.tx=h.x; p.tz=h.z; } }
    svZHordeCount(); } });
v9On('always',()=>{ if(CUR!=='surv'){ for(const A of SVZM.sir.slice()) svZSirenOff(A); for(const o of SVZM.gens) if(o.snd){ try{ o.snd.stop(0.2); }catch(e){} o.snd=null; } if(SVZM.place) svZPlaceEnd(); } });
v9On('reset',()=>svZPlaceEnd());
{ const dz0=damageZombie; damageZombie=function(z){ const r=dz0.apply(this,arguments); if(CUR==='surv'&&z&&z.dead&&!z._svzH){ z._svzH=1; svZHeat(z.pos.x,z.pos.z,0.4); } return r; }; }
/* portas fazem barulho */
{ const dt0=svDoorToggle; svDoorToggle=function(p){ const r=dt0.apply(this,arguments); if(CUR==='surv') try{ svNoise(P.pos.x,P.pos.z,P.crouch>0.5?4:9); }catch(e){} return r; }; }
/* campanha nova */
{ const b0=svBegin; svBegin=function(){ for(const A of SVZM.sir.slice()) svZSirenOff(A); for(const o of SVZM.gens.slice()) svZGenRemove(o); svZPlaceEnd();
    SVZM.alarms=new Map(); SVZM.glass=new Set(); SVZM.glassVer++; SVZM.fields=[]; SVZM.hordes=[];
    const r=b0.apply(this,arguments);
    try{ SVZM.prof=svZProfPick(SVZM.force); svZHeatInit(); const R=svRng((((SV.run||1)|0)*131+977)>>>0); svZHordeInit(R); svZGenWorld(R); svZGlassApply(true); }catch(e){ console.warn('[Bunker] zumbis da campanha',e); }
    clearTimeout(SVZM.noteT0); SVZM.noteT0=setTimeout(()=>{ if(CUR==='surv'&&G.state==='playing') svZNote(); },6500); return r; }; }
/* ícones (desenho) */
{ const ic=svIcon; svIcon=function(it){ const id=it&&it.id, S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">';
    if(id==='silenciador') return S0+'<rect x="6" y="19" width="30" height="10" rx="3" fill="#2a2c2e" stroke="#9a9ea2" stroke-width="1.4"/><path d="M12 19v10M18 19v10M24 19v10M30 19v10" stroke="#55585c" stroke-width="1.2"/><rect x="36" y="21" width="6" height="6" fill="#6a6e72" stroke="#1a1612" stroke-width="1.2"/><path d="M8 24h26" stroke="#c8452e" stroke-width="1" opacity=".5"/></svg>';
    if(id==='gerador') return S0+'<rect x="7" y="20" width="34" height="18" rx="2" fill="#b8a020" stroke="#1a1612" stroke-width="2"/><rect x="9" y="22" width="14" height="14" fill="#3a3c40" stroke="#1a1612" stroke-width="1.2"/><rect x="12" y="14" width="22" height="6" rx="2" fill="#a02818" stroke="#1a1612" stroke-width="1.6"/><path d="M5 40h38M7 38v4M41 38v4M38 20V6" stroke="#1c1c1e" stroke-width="2.4"/><rect x="34" y="3" width="8" height="5" fill="#fff4d8" stroke="#1a1612" stroke-width="1.2"/><circle cx="31" cy="29" r="4" fill="#1a1612"/></svg>';
    if(id==='m:vir') return S0+'<path d="M8 38L38 8M12 40L40 12M6 34L34 6" stroke="#9a7048" stroke-width="2.6"/><path d="M38 8l3-3M40 12l3-3M34 6l3-3" stroke="#c8ccd0" stroke-width="3"/><path d="M8 38l-3 1 1-3M12 40l-3 1 1-3M6 34l-3 1 1-3" stroke="#c8452e" stroke-width="2"/></svg>';
    if(id==='w'&&it.w==='xbow') return S0+'<path d="M6 26h30" stroke="#6a4a2a" stroke-width="4"/><path d="M28 10q8 16 0 32" fill="none" stroke="#2a2c2e" stroke-width="3"/><path d="M28 10L18 26l10 16" fill="none" stroke="#c8c2b4" stroke-width="1"/><path d="M14 26l-4 8h5l3-8" fill="#4a3a26" stroke="#1a1612" stroke-width="1.2"/><path d="M36 26h6" stroke="#c8ccd0" stroke-width="2"/></svg>';
    return ic.apply(this,arguments); }; }

/* ---------------- console ---------------- */
CMDS.sv_zumbis={cheat:1,d:'sv_zumbis · como são os zumbis desta campanha, hordas, alarmes e geradores',f:()=>{ const p=SVZM.prof; if(!p){ cprint('Entre na Sobrevivência primeiro.','dim'); return; }
  cprint(`Perfil: ${p.n} (${p.key}) · ouvido ${p.hear.toFixed(2)} · visão ${p.see.toFixed(2)} · investiga ${p.inv.toFixed(2)} · arromba ${p.bash.toFixed(2)} · grito ${(p.call*100|0)}% · portas ${(p.doors*100|0)}% · janelas ${(p.win*100|0)}%`);
  for(const H of SVZM.hordes) cprint(`  horda ${H.id}: ${H.cnt} zumbis a ${Math.round(Math.hypot(H.x-P.pos.x,H.z-P.pos.z))} m${H.wait>0?' (parada)':''}`);
  const al=[...SVZM.alarms.values()]; cprint(`alarmes vistos: ${al.length} (${al.filter(a=>a.st==='armed').length} armados, ${al.filter(a=>a.st==='ring').length} tocando) · geradores: ${SVZM.gens.length} (${SVZM.gens.filter(o=>o.on).length} ligados) · vidros quebrados: ${SVZM.glass.size}`);
  const inv=zombies.filter(z=>!z.dead&&z.svInv).length, lin=zombies.filter(z=>!z.dead&&z.svLin).length, ch=zombies.filter(z=>!z.dead&&!z.svIdle).length; cprint(`zumbis por perto: ${zombies.filter(z=>!z.dead).length} · investigando ${inv} · olhando em volta ${lin} · caçando ${ch}`); }};
CMDS.sv_perfil={cheat:1,d:'sv_perfil <errantes|ouvido|sonambulos|enxame|arrombadores|noturnos> · muda o jeito dos zumbis (vale já; "auto" volta ao sorteio)',f:a=>{ const k=String(a[0]||''); if(k==='auto'){ SVZM.force=null; } else if(!SVZP[k]){ err('Use: '+Object.keys(SVZP).join(', ')); return; } else SVZM.force=k;
  if(CUR==='surv'){ SVZM.prof=svZProfPick(SVZM.force); cprint('Agora: '+SVZM.prof.n); svZNote(); } else cprint('Vale na próxima campanha.'); }};
CMDS.sv_horda={cheat:1,d:'sv_horda · vai para perto da horda mais próxima',f:()=>{ let b=null, bd=1e9; for(const H of SVZM.hordes){ const d=Math.hypot(H.x-P.pos.x,H.z-P.pos.z); if(d<bd){ bd=d; b=H; } } if(!b){ err('Nenhuma horda.'); return; }
  const st=svZRoadNear(b.x+30,b.z)||svZRoadNear(b.x,b.z); if(st){ P.pos.set((st[0]+SV.OX+0.5)*S,0,(st[1]+0.5)*S); flowDirty=true; } cprint('ok'); }};
CMDS.sv_alarme={cheat:1,d:'sv_alarme · vai até o carro com alarme mais perto',f:()=>{ let b=null, bd=1e9; for(const c of SV.chunks.values()) for(const q of (c.g.userData.cars||[])){ if(!svZAlarmIs(q)) continue; const d=Math.hypot(q[0]-P.pos.x,q[1]-P.pos.z); if(d<bd){ bd=d; b=q; } }
  if(!b){ err('Nenhum carro com alarme por perto (ande mais).'); return; } const ry=b[2], ox=Math.cos(ry)*2.6, oz=-Math.sin(ry)*2.6; let x=b[0]+ox, z=b[1]+oz; if(!walkable(Math.floor(x/S),Math.floor(z/S))){ x=b[0]-ox; z=b[1]-oz; }
  P.pos.set(x,0,z); P.yaw=Math.atan2(-(b[0]-x),-(b[1]-z)); flowDirty=true; cprint('ok'); }};
CMDS.sv_gerador={cheat:1,d:'sv_gerador · ganha um gerador portátil e gasolina',f:()=>{ svBagAdd({id:'gerador',q:1,fuel:0.5}); svBagAdd({id:'gasolina',q:1}); cprint('ok'); }};
CMDS.sv_silenciador={cheat:1,d:'sv_silenciador · ganha um silenciador, uma besta e virotes',f:()=>{ svBagAdd({id:'silenciador',q:1}); svStackIn(SVB.items,{id:'w',w:'xbow',mag:1,q:1,cond:1,kn:1}); svBagAdd({id:'m:vir',q:12}); cprint('ok'); }};
/* ---------------- o jogador também passa pela janela de vidro quebrado (espaço, como pular a cerca) ---------------- */
function svZWinVault(){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), ax=Math.abs(fx)>Math.abs(fz)?'x':'z', sg=ax==='x'?Math.sign(fx):Math.sign(fz); if(Math.abs(ax==='x'?fx:fz)<0.6) return null;
  for(const d of [0.5,0.9,1.3,1.7]){ const cx=Math.floor((P.pos.x+(ax==='x'?sg*d:0))/S), cz=Math.floor((P.pos.z+(ax==='z'?sg*d:0))/S), c=at(cx,cz); if(c==='.') continue; if(c!=='W') return null;
    const u=cx-SV.OX, k=cz*SV.CW+u; if(u<0||u>=SV.CW||cz<0||cz>=SV.CH) return null; if((ax==='z')!==(SV.WD[k]===1)) return null;
    const line=ax==='x'?cx*S+S/2:cz*S+S/2, side=(ax==='x'?P.pos.x:P.pos.z)<line?-1:1; if(side!==-sg) return null;
    if(!SVZM.glass.has(k)){ toast('O vidro está inteiro: quebre com um golpe ou um tiro para passar.'); return null; }
    const thin=SV.BI[k]>=0, keep=ax==='x'?clamp(P.pos.z,cz*S+0.45,cz*S+S-0.45):clamp(P.pos.x,cx*S+0.45,cx*S+S-0.45), L=thin?1.15:1.85, tgt=line+sg*L, tx=ax==='x'?tgt:keep, tz=ax==='z'?tgt:keep;
    if(!walkable(Math.floor(tx/S),Math.floor(tz/S))||(typeof propCell!=='undefined'&&propCell[Math.floor(tz/S)*MW+Math.floor(tx/S)])) return null;
    const ms=thin?0.6:1.35; return {ax,sg,chain:false,line,a:{x:P.pos.x,z:P.pos.z},m:{x:ax==='x'?line-sg*ms:keep,z:ax==='z'?line-sg*ms:keep},b:{x:tx,z:tz},win:1}; }
  return null; }
{ const vf=svVaultFind; svVaultFind=function(){ const r=vf.apply(this,arguments); if(r||CUR!=='surv') return r; try{ return svZWinVault(); }catch(e){ return null; } }; }
