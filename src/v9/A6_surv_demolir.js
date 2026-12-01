/* ================= v9 · SOBREVIVÊNCIA: DESTRUIR PAREDES E CERCAS, TELHADO QUE DESABA (A6) =================
   · cada parede, janela e cerca da cidade tem vida (SVWD.hp, por célula). Golpe de arma branca que não pega zumbi acerta o que estiver
     na mira: o machado é o melhor (cerca em 2 golpes, reboco em 4, tijolo e concreto bem mais); pé de cabra médio; faca quase nada
   · rachaduras nas duas faces da parede conforme a vida cai (3 estágios), lascas, poeira e um talho a cada golpe; barra de vida curta na mira
   · modo construir (B · 6): demolir usa a mesma vida (soltar o clique guarda o estrago); o machado agora derruba parede e janela (mais devagar que a marreta)
   · explosões abrem buracos; carro rápido arrebenta cerca
   · parede derrubada vira buraco: os zumbis passam por ele (o caminho é refeito) e dá para construir parede ou porta no lugar (conta como reconstruída)
   · 50% das paredes de fora de um prédio no chão: o telhado (ou os andares de cima) range, cai com poeira e tremor, machuca quem está
     dentro e deixa escombros e um monte de material para pegar. Antes disso (36%) a casa range como aviso
   · campanha nova devolve tudo; cidade nova começa limpa
   Console: sv_demolir (machado na mão e marreta na mochila), sv_telhado (derruba o telhado do prédio mais perto) */
const SVWD={quiet:false,qKeys:new Set(),hp:new Map(),gone:new Map(),wn:new Map(),warned:new Set(),cr:new Map(),mats:null,fall:[],bar:null,barT:0,hintT:0,warm:0,lastHold:0,demo:null};
/* tipos: vida, nome, som do golpe, partícula */
const SVWDK={cerca:{hp:300,n:'Cerca de madeira',sf:'wood',fx:'wood'},alambrado:{hp:420,n:'Alambrado',sf:'metal',fx:'spark'},
  p:{hp:560,n:'Parede de reboco',sf:'plaster',fx:'chip'},b:{hp:1000,n:'Parede de tijolo',sf:'brick',fx:'chip'},c:{hp:640,n:'Parede de chapa',sf:'metal',fx:'spark'},k:{hp:1300,n:'Parede de concreto',sf:'concrete',fx:'chip'}};
/* quanto cada ferramenta rende em cada material (multiplica 55 × dano da arma) */
const SVWDT={machado:{cerca:1.6,alambrado:0.7,p:1.0,b:0.6,c:0.7,k:0.4},pe_de_cabra:{cerca:1.3,alambrado:1.1,p:0.6,b:0.45,c:0.8,k:0.3},
  marreta:{cerca:1.5,alambrado:1.2,p:1.6,b:1.3,c:1.0,k:1.0},facao:{cerca:0.9,alambrado:0.15,p:0.15,b:0.05,c:0.05,k:0.03},faca:{cerca:0.3,alambrado:0.05,p:0.05,b:0.02,c:0.02,k:0.01},
  _:{cerca:0.8,alambrado:0.3,p:0.25,b:0.15,c:0.2,k:0.08},boom:{cerca:1.6,alambrado:1.0,p:1.0,b:0.8,c:1.0,k:0.6}};
const SVWD_NB=[[1,0],[-1,0],[0,1],[0,-1]];
function svWdIn(u,v){ return u>=0&&v>=0&&u<SV.CW&&v<SV.CH; }
function svWdCK(u,v){ return Math.floor(u/SV.CK)+','+Math.floor(v/SV.CK); }
function svWdHash(k){ let h=(k*2654435761)^(SV.seed||0); h=Math.imul(h^(h>>>15),0x2c1b3c6d); h^=h>>>12; return h>>>0; }
/* o que é esta célula (null = não dá para destruir) */
function svWdKind(k){ const s=SV.SK[k]; if(s===SVS.fence) return (SV.GK[k]===SVG.conc||SV.GK[k]===SVG.road)?'alambrado':'cerca';
  if(s!==SVS.wall&&s!==SVS.win) return null; const bi=SV.BI[k]; if(bi===-2||bi===-3) return null; const b=bi>=0?SV.bld[bi]:null; return b?(SVTX[b.type]||'p'):'k'; }
function svWdMax(k){ const kd=svWdKind(k); if(!kd) return 0; return SVWDK[kd].hp*(SV.SK[k]===SVS.win?0.5:1); }
function svWdName(k){ const kd=svWdKind(k); return kd?(SV.SK[k]===SVS.win?'Janela':SVWDK[kd].n):''; }
function svWdPer(k){ const bi=SV.BI[k]; if(bi<0) return false; const b=SV.bld[bi]; if(!b) return false; const u=k%SV.CW, v=(k/SV.CW)|0; return u===b.x0||u===b.x1||v===b.z0||v===b.z1; }
function svWdColW(b){ if(!b) return 0x6a6e60; const tk=SVTX[b.type]||'p'; return tk==='b'?svLight(b.col,0.55):b.col; }

/* ---------------- paredes de fora de cada prédio: quantas tinha e quantas caíram ---------------- */
function svWdWN(bi){ if(SVWD.wn.has(bi)) return SVWD.wn.get(bi); const b=SV.bld[bi]; if(!b) return 0; let n=0; const W=SV.CW;
  const cnt=(u,v)=>{ const k=v*W+u; if(SV.BI[k]!==bi) return; const s=SV.SK[k]; if(s===SVS.wall||s===SVS.win) n++; else { const g=SVWD.gone.get(k); if(g&&g.per) n++; } };
  for(let u=b.x0;u<=b.x1;u++){ cnt(u,b.z0); if(b.z1!==b.z0) cnt(u,b.z1); } for(let v=b.z0+1;v<b.z1;v++){ cnt(b.x0,v); if(b.x1!==b.x0) cnt(b.x1,v); }
  SVWD.wn.set(bi,n); return n; }
function svWdWD(bi){ let n=0; for(const g of SVWD.gone.values()) if(g.bi===bi&&g.per&&!g.re) n++; return n; }

/* ---------------- pedaços do mapa: refaz no lugar (sem buraco de um quadro) ---------------- */
function svWdRebuild(keys){ for(const key of new Set(keys)){ const c=SV.chunks.get(key); if(!c) continue; const [ci,cj]=key.split(',').map(Number); let g2=null;
    try{ g2=svBuildChunk(ci,cj); }catch(e){ console.warn('[Bunker] demolir: pedaço',e); continue; }
    g2.visible=c.g.visible; MAPG.surv.remove(c.g); try{ svDispose(c.g); }catch(e){} MAPG.surv.add(g2); SV.chunks.set(key,{g:g2}); } }
function svWdBox(u,v){ const b=svCellBoxOne(u,v), i=v*MW+u+SV.OX; if(b===undefined) CELLBOX.delete(i); else CELLBOX.set(i,b); }

/* ---------------- rachaduras: decalques nas faces ---------------- */
function svWdCrackTex(st){ const W=512, H=410, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d'); c.lineCap='round'; c.lineJoin='round';
  const seg=(R,x,y,ang,len,w,dep)=>{ const n=Math.max(3,Math.round(len/10)); let px=x, py=y;
    for(let i=0;i<n;i++){ ang+=(R()-0.5)*0.85; const nx=px+Math.cos(ang)*len/n, ny=py+Math.sin(ang)*len/n, lw=w*(1-i/n*0.75);
      c.strokeStyle='rgba(238,228,206,0.2)'; c.lineWidth=lw+1.8; c.beginPath(); c.moveTo(px+0.9,py+0.9); c.lineTo(nx+0.9,ny+0.9); c.stroke();   /* borda lascada, mais clara */
      c.strokeStyle='rgba(14,11,8,0.93)'; c.lineWidth=lw; c.beginPath(); c.moveTo(px,py); c.lineTo(nx,ny); c.stroke();
      if(dep>0&&R()<0.24) seg(R,nx,ny,ang+(R()<0.5?-1:1)*(0.45+R()*0.7),len*(0.3+R()*0.35),lw*0.65,dep-1); px=nx; py=ny; } };
  const spall=(R,x,y,r)=>{ const pts=[]; const n=7+Math.floor(R()*5); for(let i=0;i<n;i++){ const a=i/n*6.283, rr=r*(0.55+R()*0.6); pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*0.8]); }
    c.fillStyle='rgba(70,58,48,0.72)'; c.beginPath(); pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b)); c.closePath(); c.fill();
    c.fillStyle='rgba(22,17,13,0.78)'; c.beginPath(); pts.forEach(([a,b],i)=>{ const qa=x+(a-x)*0.5, qb=y+(b-y)*0.5; i?c.lineTo(qa,qb):c.moveTo(qa,qb); }); c.closePath(); c.fill();
    c.strokeStyle='rgba(230,220,200,0.25)'; c.lineWidth=1.2; c.stroke(); };
  const N=[0,2,4,8];
  for(let va=0;va<2;va++){ const R=svRng(0x51C3+va*977); const ox=va*256;
    for(let s=0;s<N[3];s++){ const cx=ox+28+R()*200, cy=70+R()*270, arms=3+Math.floor(R()*3), r0=R(), rs=[]; for(let a=0;a<arms;a++) rs.push([R()*6.283,55+R()*110,1.6+R()*1.8]);
      const sp=[R()*12+10,R(),R()]; if(s>=N[st]) continue;
      for(const [a,l,w] of rs) seg(svRng((va*131+s*17+Math.floor(a*1000))>>>0),cx,cy,a,l*(st>=2?1.15:0.8),w*(st>=3?1.25:1),st);
      if(st>=3&&r0<0.8) spall(svRng((va*7+s*31)>>>0),cx+(sp[1]-0.5)*20,cy+(sp[2]-0.5)*20,sp[0]+8); }
    if(st>=2){ c.fillStyle='rgba(30,24,18,0.22)'; for(let i=0;i<(st>=3?260:110);i++){ c.beginPath(); c.arc(ox+R()*256,R()*H,0.6+R()*1.6,0,6.283); c.fill(); } } }
  const t=new THREE.CanvasTexture(cv); try{ t.anisotropy=Math.min(4,maxAniso); }catch(e){} return t; }
function svWdMats(){ if(SVWD.mats) return SVWD.mats; SVWD.mats=[1,2,3].map(st=>svLam({map:svWdCrackTex(st),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); return SVWD.mats; }
function svWdStage(f){ return f>0.8?0:f>0.55?1:f>0.3?2:3; }
function svWdCrackDel(k){ const r=SVWD.cr.get(k); if(!r) return; for(const m of r.ms){ MAPG.surv.remove(m); m.geometry.dispose(); } SVWD.cr.delete(k); }
function svWdCrackMk(k,st){ const u=k%SV.CW, v=(k/SV.CW)|0, s=SV.SK[k]; if(st<=0||(s!==SVS.wall&&s!==SVS.win)) return [];
  const X0=(u+SV.OX)*S, Z0=v*S; let L=svCellBoxOne(u,v); if(L===undefined) L=[X0,Z0,X0+S,Z0+S]; if(!Array.isArray(L[0])) L=[L];
  const strips=s===SVS.win?[[0.03,0.87],[2.43,WH-0.03]]:[[0.03,WH-0.03]], va=(svWdHash(k)&1)*0.5, M=svWdMats()[st-1], out=[];
  for(const q of L){ const lx=q[2]-q[0], lz=q[3]-q[1], ax=lx>=lz, w=ax?lx:lz; if(w<0.45) continue;
    for(const sd of [-1,1]){ const nx=ax?0:sd, nz=ax?sd:0, fx=ax?(q[0]+q[2])/2:(sd<0?q[0]:q[2]), fz=ax?(sd<0?q[1]:q[3]):(q[1]+q[3])/2;
      const a0=ax?(q[0]-X0)/S:(q[1]-Z0)/S, a1=ax?(q[2]-X0)/S:(q[3]-Z0)/S;
      for(const [y0,y1] of strips){ const geo=new THREE.PlaneGeometry(1,1), uv=geo.attributes.uv, U0=va+a0*0.5, U1=va+a1*0.5, V0=y0/WH, V1=y1/WH;
        uv.setXY(0,U0,V1); uv.setXY(1,U1,V1); uv.setXY(2,U0,V0); uv.setXY(3,U1,V0); uv.needsUpdate=true;
        const m=new THREE.Mesh(geo,M); m.position.set(fx+nx*0.006,(y0+y1)/2,fz+nz*0.006); m.rotation.y=Math.atan2(nx,nz); m.scale.set(w,y1-y0,1); m.renderOrder=2; MAPG.surv.add(m); out.push(m); } } }
  return out; }
function svWdCrackSet(k,f){ const st=svWdStage(f), r=SVWD.cr.get(k); if(r&&r.st===st) return; svWdCrackDel(k); if(st<=0) return;
  SVWD.cr.set(k,{st,ms:svWdCrackMk(k,st)});
  if(SVWD.cr.size>40){ let far=null, fd=-1; for(const kk of SVWD.cr.keys()){ const d=Math.hypot(((kk%SV.CW)+SV.OX+0.5)*S-P.pos.x,(((kk/SV.CW)|0)+0.5)*S-P.pos.z); if(d>fd){ fd=d; far=kk; } } if(far!=null&&far!==k) svWdCrackDel(far); } }
function svWdCrackRe(k){ const r=SVWD.cr.get(k); if(!r) return; const st=r.st; svWdCrackDel(k); SVWD.cr.set(k,{st,ms:svWdCrackMk(k,st)}); }
/* rachaduras que saíram de perto voltam quando o jogador chega (só as que têm vida guardada) */
function svWdCrackNear(){ let n=0; for(const [k,hp] of SVWD.hp){ if(SVWD.cr.has(k)) continue; const d=Math.hypot(((k%SV.CW)+SV.OX+0.5)*S-P.pos.x,(((k/SV.CW)|0)+0.5)*S-P.pos.z); if(d<40){ svWdCrackSet(k,hp/svWdMax(k)); if(++n>=2) return; } } }

/* ---------------- som (sintetizado, com distância e lado) ---------------- */
function svWdSp(x,z,range){ const dx=x-P.pos.x, dz=z-P.pos.z, d=Math.hypot(dx,dz); const vol=Math.pow(clamp(1-d/range,0,1),1.3); const pan=d>0.5?clamp((dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/d,-1,1)*0.8:0; return {vol,pan,d}; }
function svWdRumble(x,z,big){ const sp=svWdSp(x,z,big?110:60); if(sp.vol<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out((big?1.0:0.6)*sp.vol,sp.pan,0.35,900); if(!o) return; const t=Snd.now;
    Snd.burstTo(o,{t,type:'lowpass',freq:big?170:260,q:0.7,dur:big?2.2:0.9,gain:0.9,attack:0.01}); Snd.oscTo(o,{t,type:'sine',freq:big?52:70,freqEnd:28,dur:big?0.9:0.4,gain:0.5});
    for(let i=0;i<(big?9:5);i++) Snd.burstTo(o,{t:t+0.05+Math.random()*(big?1.4:0.6),type:'bandpass',freq:700+Math.random()*2200,q:2.2,dur:0.04+Math.random()*0.06,gain:0.25+Math.random()*0.25,attack:0.002}); }); }catch(e){} }
function svWdCreak(x,z,k){ const sp=svWdSp(x,z,55); if(sp.vol<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out(0.55*sp.vol*(k||1),sp.pan,0.4,1600); if(!o) return; const t=Snd.now;
    for(let i=0;i<3;i++){ const f=70+Math.random()*50; Snd.oscTo(o,{t:t+i*0.32,type:'sawtooth',freq:f,freqEnd:f*0.72,dur:0.38,gain:0.07,attack:0.06}); Snd.burstTo(o,{t:t+i*0.32,type:'bandpass',freq:420+Math.random()*200,q:6,dur:0.34,gain:0.14,attack:0.08}); } }); }catch(e){} }

/* ---------------- efeitos do golpe e da queda ---------------- */
function svWdChips(kd,x,y,z,nx,nz,n){ const K=SVWDK[kd]||SVWDK.p, ex=x+nx*0.06, ez=z+nz*0.06;
  try{ if(K.fx==='wood'){ emit('wood',ex,y,ez,4+n,2.8,0.7,9); wPuff(ex,y,ez,1,0x5a4630,0.1,0.8,0.25,0.35); }
    else if(K.fx==='spark'){ emit('spark',ex,y,ez,3+n,4,0.3,6); emit('chip',ex,y,ez,2,2.4,0.4,9); wPuff(ex,y,ez,1,0x4a4642,0.08,0.6,0.3,0.35); }
    else { emit('chip',ex,y,ez,4+n,2.8,0.6,9); emit('dust',ex,y,ez,3+n,1.6,0.8,3); wPuff(ex,y,ez,2,kd==='b'?0x7a5040:0x8a847a,0.14,1.3,0.35,0.48); } }catch(e){} }
function svWdGouge(x,y,z,nx,nz){ try{ bulletHole(new THREE.Vector3(x,y,z),nx,0,nz); const m=holes[(holeI+holes.length-1)%holes.length]; m.scale.set(2.6+Math.random(),1.1,1); m.rotation.z=0; m.lookAt(x+nx,y,z+nz); m.rotateZ((Math.random()-0.5)*0.9); }catch(e){} }
function svWdBar(name,f){ let el=SVWD.bar; if(!el){ el=SVWD.bar=v9El('div',''); el.id='svwdbar'; document.body.appendChild(el); }
  el.innerHTML=`${name} · ${Math.max(0,Math.round(f*100))}%<i><b style="width:${clamp(f,0,1)*100}%"></b></i>`; el.classList.add('on'); SVWD.barT=2.4; }
v9Css(`#svwdbar{position:fixed;left:50%;top:calc(50% + 38px);transform:translateX(-50%);z-index:12;pointer-events:none;font-family:"Special Elite",monospace;color:#e8dcc0;font-size:12px;text-align:center;opacity:0;transition:opacity .25s;text-shadow:0 1px 2px #000}
#svwdbar.on{opacity:1}#svwdbar i{display:block;width:130px;height:4px;background:rgba(0,0,0,.55);margin:4px auto 0;border:1px solid rgba(255,255,255,.18)}#svwdbar i b{display:block;height:100%;background:#c9a24a}`);

/* ---------------- dano e destruição ---------------- */
function svWdHit(k,dmg,h,src){ const kd=svWdKind(k); if(!kd||dmg<=0) return false; const mx=svWdMax(k); let hp=SVWD.hp.has(k)?SVWD.hp.get(k):mx; hp-=dmg;
  if(h&&src!=='boom'){ svWdChips(kd,h.x,h.y,h.z,h.nx,h.nz,dmg>120?3:1); if(kd!=='cerca'&&kd!=='alambrado') svWdGouge(h.x+h.nx*0.004,h.y,h.z+h.nz*0.004,h.nx,h.nz);
    try{ Snd.impact(SVWDK[kd].sf,h.x,h.z,1.2); if(kd==='cerca') Snd.sample('wood_break',{vol:0.45,rate:1.3+Math.random()*0.3,x:h.x,z:h.z,range:40}); else Snd.sample(SVWDK[kd].sf==='metal'?'hit_metal':'knife_wall_tip',{vol:0.85,rate:0.62+Math.random()*0.12,x:h.x,z:h.z,range:40}); }catch(e){} }
  if(hp<=0){ svWdDestroy(k,src); if(h&&src!=='boom') svWdBar(svWdName(k)||'Parede',0); return true; }
  SVWD.hp.set(k,hp); svWdCrackSet(k,hp/mx); if(h&&src!=='boom') svWdBar(svWdName(k),hp/mx); return true; }
function svWdDestroy(k,src){ if(SVWD.gone.has(k)) return false; const kd=svWdKind(k); if(!kd) return false;
  const u=k%SV.CW, v=(k/SV.CW)|0, x=u+SV.OX, s=SV.SK[k], bi=SV.BI[k], b=bi>=0?SV.bld[bi]:null, per=svWdPer(k);
  if(b&&per) svWdWN(bi);   /* conta as paredes do prédio antes de tirar esta */
  SVWD.gone.set(k,{k,s,ch:grid[v][x],bi,per,kd,re:false,src});
  if(s===SVS.win&&b&&b.type==='casa') (SV.rmR||(SV.rmR=new Map())).set(k,1);   /* a veneziana gastava um sorteio */
  SV.SK[k]=SVS.none; grid[v][x]='.'; CELLBOX.delete(v*MW+x); flowDirty=true; SVWD.hp.delete(k); svWdCrackDel(k);
  const keys=[svWdCK(u,v)]; for(const [a,c] of SVWD_NB){ const uu=u+a, vv=v+c; if(!svWdIn(uu,vv)) continue; const kk=vv*SV.CW+uu, ss=SV.SK[kk];
    if(ss===SVS.wall||ss===SVS.win||ss===SVS.fence){ svWdBox(uu,vv); if(SVWD.cr.has(kk)) svWdCrackRe(kk); } keys.push(svWdCK(uu,vv)); }
  if(b&&b.door) keys.push(svWdCK(b.door[0],b.door[1]));
  if(SVWD.quiet){ for(const q of keys) SVWD.qKeys.add(q); return true; }   /* carregando o jogo salvo: sem efeito, o pedaço é refeito no fim */
  svWdRebuild(keys);
  /* poeira, lascas e o barulho da parede indo ao chão */
  const cx=(x+0.5)*S, cz=(v+0.5)*S, fence=kd==='cerca'||kd==='alambrado';
  try{ for(let i=0;i<(fence?3:7);i++){ const t=(i/(fence?2:6))-0.5, ax=SV.WD[k]!==2; const px=cx+(ax?t*S:0), pz=cz+(ax?0:t*S);
      wPuff(px,fence?0.5:0.4+Math.random()*1.6,pz,1,kd==='b'?0x7a5a4a:kd==='cerca'?0x6a5640:0x8c8678,fence?0.3:0.55,fence?1.2:2.2,0.35,0.5); }
    if(fence) emit(kd==='cerca'?'wood':'spark',cx,0.6,cz,10,3,0.8,9); else { emit('chip',cx,1.2,cz,16,3.4,0.9,9); emit('dust',cx,1.0,cz,12,2,1.4,2); } }catch(e){}
  try{ if(fence) Snd.sample(kd==='cerca'?'wood_break':'hit_metal',{vol:1,rate:kd==='cerca'?0.85:0.6,x:cx,z:cz,range:60}); else { svWdRumble(cx,cz,false); Snd.sample('body_fall',{vol:0.9,rate:0.55,x:cx,z:cz,range:60}); if(kd==='p') Snd.sample('wood_break',{vol:0.6,rate:0.7,x:cx,z:cz,range:50}); } }catch(e){}
  { const sp=svWdSp(cx,cz,30); if(sp.vol>0.05) try{ shake((fence?0.12:0.3)*sp.vol); }catch(e){} }
  try{ svNoise(cx,cz,fence?22:34,'bater'); }catch(e){}   /* um estrondo desses chama os zumbis para ver o que foi */
  /* o que sobra para pegar (no modo construir vai direto para a mochila) */
  if(src!=='demo'&&src!=='restore'){ const R=svRng(svWdHash(k)^0x9e37), out=[];
    if(kd==='cerca') out.push(['madeira',1+(R()<0.5?1:0)],['pregos',1+Math.floor(R()*2)]); else if(kd==='alambrado') out.push(['sucata',1+(R()<0.4?1:0)]);
    else if(kd==='p'){ out.push(['madeira',1]); if(R()<0.5) out.push(['tijolo',1]); if(R()<0.4) out.push(['pregos',2]); } else if(kd==='b') out.push(['tijolo',2+Math.floor(R()*2)]); else if(kd==='c') out.push(['sucata',2]); else out.push(['tijolo',1+(R()<0.5?1:0)]);
    if(s===SVS.win&&R()<0.5) out.push(['sucata',1]);
    try{ const pl=svPileAt(cx,cz,'escombros'); for(const [id,q] of out) svStackIn(pl.items,{id,q}); }catch(e){} }
  if(b&&per&&!b.noRoof) svWdCheckRoof(bi);
  return true; }
function svWdCheckRoof(bi){ const b=SV.bld[bi]; if(!b||b.noRoof) return; const n=svWdWN(bi); if(!n) return; const r=svWdWD(bi)/n;
  const cx=((b.x0+b.x1+1)/2+SV.OX)*S, cz=(b.z0+b.z1+1)/2*S;
  if(r>=0.5){ svRoofFall(bi); return; }
  if(r>=0.36&&!SVWD.warned.has(bi)){ SVWD.warned.add(bi); svWdCreak(cx,cz,1.3); try{ for(let i=0;i<4;i++) wPuff(cx+(Math.random()-0.5)*(b.x1-b.x0)*S*0.7,WH-0.1,cz+(Math.random()-0.5)*(b.z1-b.z0)*S*0.7,1,0x9a9488,0.18,1.6,-0.25,0.45); }catch(e){}
    if(Math.hypot(cx-P.pos.x,cz-P.pos.z)<30) toast('A estrutura está rangendo: mais umas paredes e o telhado vem abaixo.',{bad:true}); } }

/* ---------------- o telhado desaba ---------------- */
function svRoofBox(b){ const ins=S/2-SV.WT/2, X0=(b.x0+SV.OX)*S+ins, X1=(b.x1+1+SV.OX)*S-ins, Z0=b.z0*S+ins, Z1=(b.z1+1)*S-ins; return {X0,X1,Z0,Z1,CX:(X0+X1)/2,CZ:(Z0+Z1)/2}; }
function svRoofKey(b){ return Math.floor(((b.x0+b.x1)/2)/SV.CK)+','+Math.floor(((b.z0+b.z1)/2)/SV.CK); }
function svRoofGroup(b){ const c=SV.chunks.get(svRoofKey(b)); const sl=c&&c.g.userData.roofs&&c.g.userData.roofs[b.n]; if(!sl) return null;
  const M=svMats(), g=new THREE.Group(), tk=['p','b','c','k'];
  const spec=[...tk.map(t=>[M.box,M.wallT[t]]),...tk.map(t=>[M.gable,M.wallT[t]]),[M.box,M.trim],[M.box,M.roofT],[M.box,M.flat],[M.box,M.metal],[M.box,M.fglass],[M.box,M.woodT]];
  sl.forEach((L,i)=>{ if(!L.length) return; const m=svInst(spec[i][0],spec[i][1],L,g); if(m){ m.frustumCulled=false; m.castShadow=true; } }); return g.children.length?g:null; }
function svBldInside(b,x,z,m){ const R=svRoofBox(b); m=m||0; return x>R.X0-m&&x<R.X1+m&&z>R.Z0-m&&z<R.Z1+m; }
function svRoofFall(bi,quick){ const b=SV.bld[bi]; if(!b||b.noRoof) return false; const g=svRoofGroup(b), key=svRoofKey(b), RB=svRoofBox(b);
  b.noRoof=true; b.svRub=false; SVWD.fallenAny=true;
  for(let v=b.z0;v<=b.z1;v++) for(let u=b.x0;u<=b.x1;u++){ const k=v*SV.CW+u; if(SV.BI[k]===bi&&SV.GK[k]===SVG.floor) indoor[v*MW+u+SV.OX]=0; }   /* sem teto: tiro e granada saem para o céu */
  svWdRebuild([key]);
  const fl=Math.max(1,b.floors|0), tall=b.type!=='casa'&&fl>1, TOP=WH+(fl-1)*3.2;
  if(!g){ b.svRub=true; svWdRebuild([key]); return true; }
  /* para que lado tomba: o lado com mais paredes no chão */
  let sx=0, sz=0; for(const q of SVWD.gone.values()){ if(q.bi!==bi||!q.per) continue; sx+=((q.k%SV.CW)+SV.OX+0.5)*S-RB.CX; sz+=(((q.k/SV.CW)|0)+0.5)*S-RB.CZ; } const sl=Math.hypot(sx,sz)||1;
  const pv=new THREE.Group(); pv.position.set(RB.CX,WH,RB.CZ); g.position.set(-RB.CX,-WH,-RB.CZ); pv.add(g); MAPG.surv.add(pv);
  const F={b,bi,pv,g,key,RB,t:0,ph:0,t0:quick?0.25:1.35,y:0,vy:0,drop:WH-(b.type==='casa'?0.35:0.3),tall,sink:tall?TOP-WH+1.2:0.4,tx:sx/sl,tz:sz/sl,th:tall?0.05:0.13,dT:0,cT:0}; SVWD.fall.push(F);
  svWdCreak(RB.CX,RB.CZ,1.6); svWdRumble(RB.CX,RB.CZ,false);
  if(svBldInside(b,P.pos.x,P.pos.z,0.2)) banner('O TETO ESTÁ CEDENDO','Saia daí agora','red'); else if(Math.hypot(RB.CX-P.pos.x,RB.CZ-P.pos.z)<45) toast(tall?'O prédio está desabando!':'O telhado está desabando!',{bad:true});
  return true; }
function svRoofLand(F){ const b=F.b, R=F.RB, d=Math.hypot(R.CX-P.pos.x,R.CZ-P.pos.z);
  try{ Snd.sample('expl_big',{vol:F.tall?1:0.75,rate:F.tall?0.42:0.5,x:R.CX,z:R.CZ,range:120}); Snd.sample('wood_break',{vol:1,rate:0.62,x:R.CX,z:R.CZ,range:80}); Snd.sample('body_fall',{vol:1,rate:0.45,x:R.CX,z:R.CZ,range:80}); }catch(e){}
  svWdRumble(R.CX,R.CZ,true);
  try{ shake(clamp((F.tall?1.2:0.85)*(1-d/(F.tall?70:45)),0,1.1)); }catch(e){}
  try{ const Wd=R.X1-R.X0, Dp=R.Z1-R.Z0, n=Math.min(34,Math.round(Wd*Dp/5)+10); for(let i=0;i<n;i++){ const ed=i%3===0, px=ed?(Math.random()<0.5?R.X0:R.X1):R.X0+Math.random()*Wd, pz=ed?R.Z0+Math.random()*Dp:(Math.random()<0.5?R.Z0:R.Z1);
      const qx=ed?px:px, qz=ed?pz:(i%2?R.Z0+Math.random()*Dp:pz); wPuff(qx,0.6+Math.random()*1.8,qz,1,b.type==='casa'?0x8a8070:0x9a968e,0.9+Math.random()*0.6,2.4+Math.random()*1.4,0.55,0.55); }
    for(let i=0;i<6;i++){ const px=R.X0+Math.random()*Wd, pz=R.Z0+Math.random()*Dp; emit('dust',px,1.2,pz,10,3.2,1.6,1.5); emit('chip',px,1.6,pz,8,4,1.0,9); if(b.type==='casa') emit('wood',px,1.4,pz,5,3.4,1.0,9); } }catch(e){}
  try{ svNoise(R.CX,R.CZ,F.tall?160:110,'bater'); }catch(e){}
  /* quem estava embaixo */
  if(svBldInside(b,P.pos.x,P.pos.z,0)&&G.state==='playing'){ try{ hurtPlayer(F.tall?70:32); }catch(e){} try{ if(typeof SVW!=='undefined'){ SVW.wounds.push('arr'); if(F.tall) SVW.wounds.push('arr'); svWoundHud(); } }catch(e){} banner('O TETO CAIU EM VOCÊ','Ferido pelos escombros','red'); }
  for(const z of zombies.slice()){ if(z.dead||!svBldInside(b,z.pos.x,z.pos.z,0)) continue; try{ damageZombie(z,F.tall?2400:900,'body','fall',new THREE.Vector3(z.pos.x,1,z.pos.z)); }catch(e){} }
  /* material para pegar no meio dos escombros */
  try{ const Rr=svRng(svWdHash(F.bi*7919+3)), pl=svPileAt(R.CX,R.CZ,'escombros');
    const L=b.type==='casa'?[['madeira',3+Math.floor(Rr()*3)],['pregos',4+Math.floor(Rr()*5)],['tijolo',1+Math.floor(Rr()*2)],['sucata',Rr()<0.5?1:0]]:[['tijolo',3+Math.floor(Rr()*4)],['sucata',2+Math.floor(Rr()*3)],['cano',Rr()<0.4?1:0],['madeira',1]];
    for(const [id,q] of L) if(q>0&&SVIT[id]) svStackIn(pl.items,{id,q}); }catch(e){}
  b.svRub=true; svWdRebuild([F.key]); }
function svRoofFrame(dt){ for(const F of SVWD.fall.slice()){ F.t+=dt; const pv=F.pv, R=F.RB;
    if(F.ph===0){ const k=F.t/F.t0; pv.rotation.x=Math.sin(F.t*41)*0.004*k; pv.rotation.z=Math.cos(F.t*37)*0.004*k; pv.position.y=WH-0.06*k*k;
      F.dT-=dt; if(F.dT<=0){ F.dT=0.12; try{ wPuff(R.X0+Math.random()*(R.X1-R.X0),WH-0.05,R.Z0+Math.random()*(R.Z1-R.Z0),1,0x9a9488,0.16,1.4,-0.3,0.45); }catch(e){} }
      F.cT-=dt; if(F.cT<=0){ F.cT=0.55; svWdCreak(R.CX,R.CZ,1); }
      if(F.t>=F.t0){ F.ph=1; F.t=0; } }
    else if(F.ph===1){ F.vy+=9.8*dt; F.y-=F.vy*dt; const k=clamp(-F.y/F.drop,0,1); pv.position.y=WH-0.06+F.y; pv.rotation.x=F.tz*F.th*k; pv.rotation.z=-F.tx*F.th*k;
      if(-F.y>=F.drop){ F.ph=2; F.t=0; try{ svRoofLand(F); }catch(e){ console.warn('[Bunker] telhado',e); } } }
    else { const dur=F.tall?2.2:1.2, k=clamp(F.t/dur,0,1); pv.position.y-=dt*F.sink/dur; pv.scale.y=1-0.85*k*k; pv.scale.x=pv.scale.z=1+0.04*k;   /* amassa e afunda no meio da poeira */ if(F.tall&&Math.random()<dt*6) try{ wPuff(R.X0+Math.random()*(R.X1-R.X0),0.8+Math.random()*2,R.Z0+Math.random()*(R.Z1-R.Z0),1,0x9a968e,1.1,2.6,0.6,0.5); }catch(e){}
      if(F.t>=dur){ MAPG.surv.remove(pv); pv.traverse(o=>{ if(o.isInstancedMesh) o.dispose&&o.dispose(); }); SVWD.fall.splice(SVWD.fall.indexOf(F),1); } } } }

/* ---------------- escombros desenhados junto com o pedaço (sorteio fixo por célula) ---------------- */
function svWdRubble(g,ci,cj){ const n=SV.CK, u0=ci*n, v0=cj*n; if(!SVWD.gone.size&&!SVWD.fallenAny) return; const M=svMats();
  const W={p:[],b:[],c:[],k:[]}, wood=[], metal=[], roofs=[], flats=[];
  for(const q of SVWD.gone.values()){ const u=q.k%SV.CW, v=(q.k/SV.CW)|0; if(u<u0||u>=u0+n||v<v0||v>=v0+n||q.re) continue; if(SVBM.byCell.has(svCellKey(u+SV.OX,v))) continue;
    const R=svRng(svWdHash(q.k)), x=(u+SV.OX+0.5)*S, z=(v+0.5)*S, ax=SV.WD[q.k]!==2, along=(a,c)=>ax?[x+a,z+c]:[x+c,z+a];
    if(q.kd==='cerca'){ const wc=0x8a6a48; for(let i=0;i<4;i++){ const [px,pz]=along((R()-0.5)*1.6,(R()-0.5)*0.7), ry=(ax?Math.PI/2:0)+(R()-0.5)*0.9; wood.push([px,0.03+i*0.012,pz,0.05,0.04,0.7+R()*0.6,ry,wc,(R()-0.5)*0.1,0]); }
      wood.push([x,0.15,z,0.12,0.3,0.12,R()*3,wc,(R()-0.5)*0.3,(R()-0.5)*0.3]); }
    else if(q.kd==='alambrado'){ for(let i=0;i<3;i++){ const [px,pz]=along((R()-0.5)*1.4,(R()-0.5)*0.6); metal.push([px,0.04,pz,0.06,0.06,1.0+R()*0.6,(ax?Math.PI/2:0)+(R()-0.5)*0.8,null,(R()-0.5)*0.08,0]); } }
    else { const b=q.bi>=0?SV.bld[q.bi]:null, tk=b?(SVTX[b.type]||'p'):'k', col=svWdColW(b); for(let i=0;i<6;i++){ const [px,pz]=along((R()-0.5)*1.7,(R()-0.5)*0.9), sz=0.16+R()*0.34;
        W[tk].push([px,sz*0.3,pz,sz*(1+R()),sz*0.6,sz*(0.8+R()*0.6),R()*6,col,(R()-0.5)*0.7,(R()-0.5)*0.7]); }
      if(tk==='p'){ for(let i=0;i<2;i++){ const [px,pz]=along((R()-0.5)*1.4,(R()-0.5)*0.6); wood.push([px,0.05,pz,0.09,0.05,1.2+R()*0.8,(ax?Math.PI/2:0)+(R()-0.5)*1.2,0x7a5a3a,(R()-0.5)*0.2,0]); } } } }
  for(const b of SV.bld){ if(!b.noRoof||!b.svRub) continue; const cu=(b.x0+b.x1)/2, cv=(b.z0+b.z1)/2; if(cu<u0||cu>=u0+n||cv<v0||cv>=v0+n) continue;
    const R=svRng(svWdHash(b.n*7919+11)), RB=svRoofBox(b), Wd=RB.X1-RB.X0-1.2, Dp=RB.Z1-RB.Z0-1.2, pt=()=>[RB.X0+0.6+R()*Wd,RB.Z0+0.6+R()*Dp], T=SVT[b.type], tk=SVTX[b.type]||'p', col=svWdColW(b);
    if(b.type==='casa'){ const nn=Math.round(clamp(Wd*Dp/7,6,16)); for(let i=0;i<nn;i++){ const [px,pz]=pt(), sx=0.9+R()*1.0, sz=0.6+R()*0.8, rx=(R()-0.5)*0.7, rz=(R()-0.5)*0.7; roofs.push([px,0.12+Math.abs(rx+rz)*0.35,pz,sx,0.12,sz,R()*6,T.r,rx,rz]); }
      for(let i=0;i<nn;i++){ const [px,pz]=pt(); wood.push([px,0.07+R()*0.2,pz,0.12,0.07,1.5+R()*1.2,R()*6,0x6e5034,(R()-0.5)*0.5,(R()-0.5)*0.3]); }
      for(let i=0;i<4;i++){ const [px,pz]=pt(), s=0.4+R()*0.4; W[tk].push([px,s*0.3,pz,s*1.4,s*0.6,s,R()*6,col,(R()-0.5)*0.8,(R()-0.5)*0.8]); } }
    else { const fl=Math.max(1,b.floors|0), nn=Math.round(clamp(Wd*Dp/9,5,14)*Math.min(2,0.7+fl*0.3)); for(let i=0;i<nn;i++){ const [px,pz]=pt(), sx=1.2+R()*1.6, sz=1.0+R()*1.4, rx=(R()-0.5)*0.55, rz=(R()-0.5)*0.55; flats.push([px,0.18+Math.abs(rx+rz)*0.5,pz,sx,0.28,sz,R()*6,svLight(T.r,0.35),rx,rz]); }
      for(let i=0;i<nn;i++){ const [px,pz]=pt(); metal.push([px,0.2+R()*0.5,pz,0.035,0.035,1.4+R()*1.6,R()*6,null,(R()-0.5)*1.2,(R()-0.5)*0.4]); }
      for(let i=0;i<Math.min(10,fl*3);i++){ const [px,pz]=pt(), s=0.5+R()*0.6; W[tk].push([px,s*0.35,pz,s*1.5,s*0.7,s*1.1,R()*6,col,(R()-0.5)*0.6,(R()-0.5)*0.6]); } } }
  const add=(geo,mat,L)=>{ if(!L.length) return; const m=svInst(geo,mat,L,g); if(m){ m.frustumCulled=false; m.receiveShadow=true; } };
  for(const t in W) add(M.box,M.wallT[t],W[t]); add(M.box,M.woodT,wood); add(M.box,M.metal,metal); add(M.box,M.roofT,roofs); add(M.box,M.flat,flats); }
{ const bc=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc.apply(this,arguments); try{ svWdRubble(g,ci,cj); }catch(e){ console.warn('[Bunker] escombros',e); } return g; }; }
SVLT.escombros={n:'Escombros',m:[0.9,0.22,0.7,0x6a625a],r:[0,0],t:0,L:[]};

/* ---------------- golpe na parede / cerca ---------------- */
function svWdAim(reach){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let px=P.pos.x, pz=P.pos.z;
  for(let d=0.25;d<=reach;d+=0.08){ const x=P.pos.x+fx*d, z=P.pos.z+fz*d, gx=Math.floor(x/S), gz=Math.floor(z/S); if(!inB(gx,gz)) return null;
    const c=grid[gz][gx]; if(c==='.'||c==='o'){ px=x; pz=z; continue; }
    const B=CELLBOX.get(gz*MW+gx); let hb=null; if(B===undefined) hb=[gx*S,gz*S,gx*S+S,gz*S+S]; else if(B!==null){ const L=Array.isArray(B[0])?B:[B]; for(const q of L) if(x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3]){ hb=q; break; } }
    if(!hb){ px=x; pz=z; continue; }
    const u=gx-SV.OX; if(u<0||u>=SV.CW||gz>=SV.CH) return null; if(SVBM.byCell.has(svCellKey(gx,gz))) return null; const k=gz*SV.CW+u, kd=svWdKind(k); if(!kd) return null;
    let nx=px<hb[0]?-1:px>hb[2]?1:0, nz=nx?0:(pz<hb[1]?-1:pz>hb[3]?1:0); if(!nx&&!nz){ if(Math.abs(fx)>Math.abs(fz)) nx=fx>0?-1:1; else nz=fz>0?-1:1; }
    return {k,kd,d,x:nx<0?hb[0]:nx>0?hb[2]:x,y:SV.SK[k]===SVS.win?0.75:1.15+Math.random()*0.3,z:nz<0?hb[1]:nz>0?hb[3]:z,nx,nz}; }
  return null; }
{ const s0=svStrike; svStrike=function(){ if(CUR!=='surv') return s0.apply(this,arguments);
    const M=SVB.melee?SVMEL[SVB.melee.id]:null, reach=(M?1.75+M.reach:SVPUNCH.reach)+0.1; let pre=null; try{ pre=svWdAim(reach); }catch(e){}
    const glass0=pre&&SV.SK[pre.k]===SVS.win&&typeof SVZM!=='undefined'&&!SVZM.glass.has(pre.k);
    const r=s0.apply(this,arguments); if(r||!pre) return r;
    try{ if(typeof svPieceAhead==='function'&&svPieceAhead(2.3)) return r; if(glass0) return r;   /* a porta (95) ou o vidro (A4) já levaram este golpe */
      const id=SVB.melee?SVB.melee.id:null, T=id?(SVWDT[id]||SVWDT._):null, mul=T?T[pre.kd]:(pre.kd==='cerca'?1:0), base=M?55*M.dmg:10, dmg=base*mul;
      if(dmg<=0){ try{ Snd.sample('hit_punch',{vol:0.7,rate:0.7}); Snd.impact(SVWDK[pre.kd].sf,pre.x,pre.z,0.6); shake(0.06); }catch(e){} if(G.t>SVWD.hintT){ SVWD.hintT=G.t+20; toast('Com a mão não dá. Machado, pé de cabra ou marreta (B · 6).'); } return true; }
      svWdHit(pre.k,dmg,pre,'melee'); try{ svNoise(P.pos.x,P.pos.z,18); }catch(e){} shake(M?0.12:0.06);
      if(mul<0.2&&G.t>SVWD.hintT){ SVWD.hintT=G.t+20; toast('Isso mal arranha. Um machado ou uma marreta (B · 6) derrubam.'); }
      if(M&&SVB.melee){ SVB.melee.dur-=(pre.kd==='b'||pre.kd==='k')?2:1; if(SVB.melee.dur<=0){ const nm=M.n; SVB.melee=null; banner(nm+' quebrou','Voltou para os punhos','red'); try{ Snd.sample('wood_break',{vol:0.9}); }catch(e){} } try{ svHandsHud(); }catch(e){} } }catch(e){ console.warn('[Bunker] golpe na parede',e); }
    return true; }; }

/* ---------------- arma na mão também serve de ferramenta (machado e pé de cabra) ---------------- */
{ const h0=svHasTool; svHasTool=function(ids){ const r=h0.apply(this,arguments); if(r||CUR!=='surv'||!SVB.melee||!ids||!ids.includes(SVB.melee.id)) return r; return SVB.melee; }; }
{ const u0=svToolUse; svToolUse=function(ids){ const t=svHasTool(ids); if(t&&t===SVB.melee&&!SVB.items.includes(t)){ const D=SVMEL[t.id]; t.dur=(t.dur==null?(D?D.dur:10):t.dur)-1;
      if(t.dur<=0){ SVB.melee=null; banner((D?D.n:'Ferramenta')+' quebrou','Voltou para os punhos','red'); try{ Snd.sample('wood_break',{vol:0.8}); }catch(e){} } try{ svHandsHud(); }catch(e){} return true; }
    return u0.apply(this,arguments); }; }

/* ---------------- modo construir: demolir usa a vida da parede ---------------- */
{ const d0=svCityDemo; svCityDemo=function(h){ if(!h||h.kind!=='city') return null; const u=h.x-SV.OX, v=h.z; if(u<0||v<0||u>=SV.CW||v>=SV.CH) return null; const k=v*SV.CW+u, kd=svWdKind(k); if(!kd) return null;
    const o=d0.apply(this,arguments)||{k,u,v,n:svWdName(k).toLowerCase(),gives:kd==='c'?[['sucata',2]]:[['tijolo',1+Math.floor(Math.random()*2)]]}; const s=SV.SK[k];
    if(s===SVS.wall||s===SVS.win){ const mar=svHasTool(['marreta']); o.tool=mar?['marreta']:['marreta','machado']; const hard=kd==='b'?1.3:kd==='k'?1.8:kd==='c'?1.1:1;
      o.t=(s===SVS.win?(mar?3.5:5.5):(mar?5:8.5))*(mar?Math.max(1,hard*0.8):hard); if(kd==='c'&&!o.gives.some(q=>q[0]==='sucata')) o.gives=[['sucata',2]]; }
    o.n=svWdName(k).toLowerCase(); const mx=svWdMax(k), hp=SVWD.hp.has(k)?SVWD.hp.get(k):mx; o.mx=mx; o.hp0=hp; o.t*=Math.max(0.08,hp/mx); return o; }; }
{ const r0=svCityRemove; svCityRemove=function(o){ if(!o||o.k==null) return r0.apply(this,arguments); svWdDestroy(o.k,'demo'); }; }
/* segurar o clique racha a parede aos poucos; soltar guarda o estrago */
function svWdDemoFrame(){ const o=SVBM.on&&SVBM.sel!=null&&SVBSLOT[SVBM.sel]==='demo'?SVBM.demoCity:null, h=SVBM.hold||0;
  if(o&&h>0&&o.k!=null&&!SVWD.gone.has(o.k)){ const f=clamp((o.hp0*(1-h/o.t))/o.mx,0,1); svWdCrackSet(o.k,f); if(Math.random()<0.25){ const A=svWdAim(3.4); if(A&&A.k===o.k) svWdChips(A.kd,A.x,A.y,A.z,A.nx,A.nz,0); }
    SVWD.demo={k:o.k,hp:o.hp0*(1-h/o.t)}; }
  else if(SVWD.demo&&h<=0){ const D=SVWD.demo; SVWD.demo=null; if(!SVWD.gone.has(D.k)&&D.hp>0){ SVWD.hp.set(D.k,D.hp); svWdCrackSet(D.k,D.hp/svWdMax(D.k)); } } }

/* ---------------- explosões e carros ---------------- */
{ const ex=explode; explode=function(p,radius){ const r=ex.apply(this,arguments); if(CUR==='surv'&&p&&SV.gen) try{ const R=(radius||3)+1.5, gx0=Math.floor((p.x-R)/S), gx1=Math.floor((p.x+R)/S), gz0=Math.floor((p.z-R)/S), gz1=Math.floor((p.z+R)/S);
      for(let gz=gz0;gz<=gz1;gz++) for(let gx=gx0;gx<=gx1;gx++){ const u=gx-SV.OX; if(!svWdIn(u,gz)) continue; const k=gz*SV.CW+u, kd=svWdKind(k); if(!kd) continue; const d=Math.hypot((gx+0.5)*S-p.x,(gz+0.5)*S-p.z); if(d>=R) continue;
        svWdHit(k,1600*(1-d/R)*SVWDT.boom[kd],null,'boom'); } }catch(e){ console.warn('[Bunker] explosão na parede',e); } return r; }; }
if(typeof svCarHitAt==='function'){ const h0=svCarHitAt; svCarHitAt=function(D,x,z,h){ if(CUR==='surv'&&D&&Math.abs(D.v||0)>5) try{ const c=Math.cos(h), s=Math.sin(h), hw=D.V.W/2, hl=D.V.L/2;
      for(const [a,b] of SVCAR_PTS){ const lx=a*hw, lz=b*hl, wx=x+lx*c+lz*s, wz=z-lx*s+lz*c, gx=Math.floor(wx/S), gz=Math.floor(wz/S), u=gx-SV.OX; if(!svWdIn(u,gz)) continue; const k=gz*SV.CW+u;
        if(SV.SK[k]!==SVS.fence) continue; if(!svCarCellSolid(wx,wz)) continue; svWdDestroy(k,'carro'); D.v*=0.82; try{ shake(0.25); }catch(e){} } }catch(e){ console.warn('[Bunker] carro na cerca',e); }
    return h0.apply(this,arguments); }; }

/* ---------------- reconstruir no buraco com o modo construir ---------------- */
function svWdGoneAt(gx,gz){ const u=gx-SV.OX; if(!svWdIn(u,gz)) return null; return SVWD.gone.get(gz*SV.CW+u)||null; }
{ const p0=svPlace; svPlace=function(t,gx,gz,ax){ const q=CUR==='surv'?svWdGoneAt(gx,gz):null; if(q&&(t==='wall'||t==='door'||t==='fence'||t==='barr'||t==='win'||t==='gate'||t==='spike')) ax=SV.WD[q.k]===1?1:2;   /* no buraco a peça entra alinhada com a parede */
    const p=p0.call(this,t,gx,gz,ax); if(q&&(t==='wall'||t==='door'||t==='win')&&!q.re){ q.re=true; if(!SVBM.silent) toast('Buraco fechado: a parede conta de novo para o telhado aguentar.'); try{ svWdRebuild([svWdCK(gx-SV.OX,gz)]); }catch(e){} } return p; }; }
{ const rm=svRemovePiece; svRemovePiece=function(p,refund){ const r=rm.apply(this,arguments); if(p&&CUR==='surv'){ const q=svWdGoneAt(p.gx,p.gz); if(q&&q.re&&!SVBM.pieces.some(o=>o.gx===p.gx&&o.gz===p.gz)){ q.re=false; if(q.bi>=0&&q.per) try{ svWdCheckRoof(q.bi); }catch(e){} try{ svWdRebuild([svWdCK(p.gx-SV.OX,p.gz)]); }catch(e){} } } return r; }; }

/* ---------------- campanha nova: tudo de volta; cidade nova: limpa ---------------- */
function svWdRestore(){ const keys=new Set();
  for(const F of SVWD.fall){ MAPG.surv.remove(F.pv); F.pv.traverse(o=>{ if(o.isInstancedMesh) o.dispose&&o.dispose(); }); } SVWD.fall=[];
  for(const k of [...SVWD.cr.keys()]) svWdCrackDel(k);
  if(SV.gen&&SV.SK){ for(const q of SVWD.gone.values()){ const u=q.k%SV.CW, v=(q.k/SV.CW)|0, x=u+SV.OX; SV.SK[q.k]=q.s; if(SV.in&&grid[v]) grid[v][x]=q.ch; keys.add(svWdCK(u,v)); for(const [a,c] of SVWD_NB) if(svWdIn(u+a,v+c)) keys.add(svWdCK(u+a,v+c)); const b=q.bi>=0?SV.bld[q.bi]:null; if(b&&b.door) keys.add(svWdCK(b.door[0],b.door[1])); }
    if(SV.in) for(const q of SVWD.gone.values()){ const u=q.k%SV.CW, v=(q.k/SV.CW)|0; svWdBox(u,v); for(const [a,c] of SVWD_NB){ const uu=u+a, vv=v+c; if(!svWdIn(uu,vv)) continue; const ss=SV.SK[vv*SV.CW+uu]; if(ss===SVS.wall||ss===SVS.win||ss===SVS.fence) svWdBox(uu,vv); } }
    for(const b of SV.bld){ if(!b.noRoof) continue; b.noRoof=false; b.svRub=false; keys.add(svRoofKey(b)); if(SV.in) for(let v=b.z0;v<=b.z1;v++) for(let u=b.x0;u<=b.x1;u++){ const k=v*SV.CW+u; if(SV.BI[k]===b.n&&SV.GK[k]===SVG.floor) indoor[v*MW+u+SV.OX]=1; } } }
  SVWD.gone.clear(); SVWD.hp.clear(); SVWD.wn.clear(); SVWD.warned.clear(); SVWD.demo=null; if(SV.rmR) SV.rmR.clear(); flowDirty=true;
  for(const key of keys){ const c=SV.chunks.get(key); if(!c) continue; MAPG.surv.remove(c.g); try{ svDispose(c.g); }catch(e){} SV.chunks.delete(key); }
  if(keys.size) try{ svChunksFrame(true); }catch(e){} }
{ const b0=svBegin; svBegin=function(){ const r=b0.apply(this,arguments); try{ svWdRestore(); }catch(e){ console.warn('[Bunker] demolir: devolver',e); } return r; }; }
{ const g0=svGen; svGen=function(){ for(const F of SVWD.fall){ try{ MAPG.surv.remove(F.pv); }catch(e){} } SVWD.fall=[]; for(const k of [...SVWD.cr.keys()]) svWdCrackDel(k);
    SVWD.gone.clear(); SVWD.hp.clear(); SVWD.wn.clear(); SVWD.warned.clear(); SVWD.demo=null; SV.rmR=new Map(); return g0.apply(this,arguments); }; }

/* ---------------- quadro ---------------- */
v9On('frame',dt=>{ if(CUR!=='surv'||!SV.gen) return; dt=Math.min(dt||0.016,0.1);
  /* aquece o material das rachaduras na primeira vez (escondido embaixo do chão) para não travar no primeiro golpe */
  if(SVWD.warm<3){ if(!SVWD.wm){ SVWD.wm=svWdMats().map(M=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(0.1,0.1),M); m.position.set(P.pos.x,-30,P.pos.z); m.frustumCulled=false; MAPG.surv.add(m); return m; }); } SVWD.warm++; if(SVWD.warm>=3){ for(const m of SVWD.wm){ MAPG.surv.remove(m); m.geometry.dispose(); } SVWD.wm=null; } }
  SVWD.fallenAny=SV.bld.some(b=>b.noRoof);
  if(SVWD.fall.length) svRoofFrame(dt);
  try{ svWdDemoFrame(); }catch(e){}
  if(SVWD.barT>0){ SVWD.barT-=dt; if(SVWD.barT<=0&&SVWD.bar) SVWD.bar.classList.remove('on'); }
  SVWD.nT=(SVWD.nT||0)-dt; if(SVWD.nT<=0){ SVWD.nT=0.5; svWdCrackNear(); } });
v9On('always',()=>{ if(CUR!=='surv'&&SVWD.bar) SVWD.bar.classList.remove('on'); });

/* ---------------- console ---------------- */
CMDS.sv_demolir={cheat:1,d:'sv_demolir · machado na mão e marreta na mochila (testar destruir paredes e cercas)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  if(SVB.melee&&SVB.melee.id!=='machado') svBagAdd(SVB.melee); SVB.melee={id:'machado',dur:SVMEL.machado.dur}; svStackIn(SVB.items,{id:'marreta',q:1}); if(!svHasTool(['martelo'])) svStackIn(SVB.items,{id:'martelo',q:1}); try{ svHandsHud(); }catch(e){}
  cprint('machado na mão, marreta e martelo na mochila · golpeie uma parede ou cerca, ou B · 6 para demolir'); }};
CMDS.sv_telhado={cheat:1,d:'sv_telhado · derruba o telhado do prédio mais perto (teste)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  let best=null, bd=1e9; for(const b of SV.bld){ if(b.noRoof) continue; const R=svRoofBox(b), d=Math.hypot(R.CX-P.pos.x,R.CZ-P.pos.z); if(d<bd){ bd=d; best=b; } }
  if(!best){ cprint('nenhum prédio com telhado por perto','err'); return; } svRoofFall(best.n); cprint(`telhado caindo: ${best.type} a ${Math.round(bd)} m`); }};
