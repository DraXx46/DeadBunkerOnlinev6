/* ================= v9 · SOBREVIVÊNCIA · LUZ: LAMPARINA, LANTERNA NAS PAREDES, POSTES, FARÓIS E CLARÃO DO TIRO =================
   · luz por pixel na cidade (81 svLam): a lanterna desenha o facho certo nas paredes e no chão (antes a parede inteira acendia
     ou ficava escura, porque a luz só era calculada nos cantos). O facho termina pouco depois da primeira parede: sem sombra
     a luz atravessava a parede fina e acendia o cômodo do lado
   · postes (91): quase todos apagados; os poucos que funcionam ganham lâmpada acesa, brilho e cone de luz; alguns piscam e zumbem
   · faróis: em cada campanha uns poucos carros ficaram com o farol aceso (alguns com a bateria morrendo, piscando): lâmpadas,
     lanterna traseira, poça de luz no asfalto, facho no ar e luz de verdade nos 2 mais perto
   · clarão do tiro: cada tiro acende o lugar por um instante, mais forte e mais longe (a besta não tem clarão)
   · lamparina: fabricada (lata + trapos + óleo de cozinha, ou garrafa + trapos + óleo de motor) ou achada. Usar → mira na parede
     (vai num suporte) ou no chão e clica. E acende/apaga, segurar E guarda de volta. Acesa queima óleo por umas 8 horas do jogo;
     vazia, E enche com óleo da mochila. Usa as mesmas 6 luzes dos postes (91), então pôr várias não pesa nem recompila nada */
const SVLZ={mz:0,buzzT:0,flPrev:0,spotT:0,spots:null,lzT:0,carPct:14};   /* carPct: % dos carros com farol aceso */
const _lzV=new THREE.Vector3(), _lzD=new THREE.Vector3();

/* ---------------- geometrias e materiais compartilhados (nada disto é apagado com o pedaço do mapa) ---------------- */
function svLzShared(){ if(SVLZ.G) return SVLZ;
  const plain=g=>new THREE.BufferGeometry().copy(g);   /* não é PlaneGeometry: o svDispose do pedaço não apaga */
  const beamM=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uC:{value:new THREE.Color(0xfff0d0)},uA:{value:0},uL:{value:6.5}},
    vertexShader:'uniform float uL; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ=position.z/uL; vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader:'uniform vec3 uC; uniform float uA; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float e=pow(abs(dot(vN,vV)),1.3); float f=(1.0-clamp(vZ,0.0,1.0)); gl_FragColor=vec4(uC,uA*f*f*e); }'});
  const cone=(r,L)=>{ const g=new THREE.ConeGeometry(r,L,16,1,true); g.translate(0,-L/2,0); g.rotateX(-Math.PI/2); return g; };   /* ponta na origem, abre para +z */
  /* poça de luz do farol: clara perto do carro, some longe */
  const cv=document.createElement('canvas'); cv.width=64; cv.height=128; const c=cv.getContext('2d'); c.save(); c.translate(32,10); c.scale(0.42,1); const gr=c.createRadialGradient(0,0,2,0,0,120);
  gr.addColorStop(0,'rgba(255,240,210,1)'); gr.addColorStop(0.35,'rgba(255,225,180,.55)'); gr.addColorStop(0.75,'rgba(255,210,160,.12)'); gr.addColorStop(1,'rgba(255,200,150,0)'); c.fillStyle=gr; c.fillRect(-90,-20,180,150); c.restore();
  const poolT=new THREE.CanvasTexture(cv);
  const pool=new THREE.PlaneGeometry(3.4,8); pool.rotateX(-Math.PI/2);
  /* cone de luz embaixo do poste (na vertical) */
  const vc=new THREE.ConeGeometry(2.1,4.8,18,1,true); vc.translate(0,-2.4,0);
  SVLZ.G={bulb:new THREE.BoxGeometry(0.34,0.035,0.2),head:new THREE.BoxGeometry(0.3,0.12,0.05),tail:new THREE.BoxGeometry(0.28,0.09,0.05),pool:plain(pool),beam:cone(0.85,6.5),vcone:vc};
  SVLZ.M={bulb:[0,1,2,3,4].map(()=>new THREE.MeshBasicMaterial({color:0x8a8478})),
    glow:[0,1,2,3,4].map(()=>new THREE.SpriteMaterial({map:glowTex,color:0xffc890,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0})),
    vcone:[0,1,2,3,4].map(()=>{ const m=beamM(); m.uniforms.uC.value.setHex(0xffc890); m.uniforms.uL.value=4.8; m.vertexShader=m.vertexShader.replace('vZ=position.z/uL;','vZ=-position.y/uL;'); return m; }),
    head:[0,1].map(()=>new THREE.MeshBasicMaterial({color:0xfff2d8})), tail:[0,1].map(()=>new THREE.MeshBasicMaterial({color:0x8a1a10})),
    hglow:[0,1].map(()=>new THREE.SpriteMaterial({map:glowTex,color:0xfff0d0,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0})),
    pool:[0,1].map(()=>new THREE.MeshBasicMaterial({map:poolT,color:0xffe8c8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})),
    beam:[0,1].map(()=>beamM())};
  return SVLZ; }

/* ---------------- postes que funcionam e faróis acesos: montados por pedaço, de novo a cada campanha ---------------- */
function svCarHash(c){ return ((Math.floor(c[0]*5.1)*73856093)^(Math.floor(c[1]*3.3)*19349663)^Math.imul((SV.run|0)+7,2246822519))>>>0; }
function svLzChunk(c){ const g=c.g, Z=svLzShared(), G=Z.G, M=Z.M; if(g.userData.lz){ g.remove(g.userData.lz); } const lz=new THREE.Group(); lz.name='svluz';
  for(const p of (g.userData.lamps||[])){ const st=svLampState(p); if(!st) continue; const ry=p[3]||0;
    const b=new THREE.Mesh(G.bulb,M.bulb[st]); b.position.set(p[0],p[1]-0.085,p[2]); b.rotation.y=ry; lz.add(b);
    const s=new THREE.Sprite(M.glow[st]); s.position.set(p[0],p[1]-0.2,p[2]); s.scale.set(2.4,2.4,1); lz.add(s);
    const v=new THREE.Mesh(G.vcone,M.vcone[st]); v.position.set(p[0],p[1]-0.1,p[2]); v.frustumCulled=true; lz.add(v); }
  const cars=[];
  for(const q of (g.userData.cars||[])){ const [cx,cz,ry,Lx,Lz,Hb,burnt,mil]=q; if(burnt||mil) continue; const h=svCarHash(q); if(h%100>=SVLZ.carPct) continue;
    const sg=q[8]?q[8].f:((h>>>7)&1?1:-1), wk=(h>>>11)%3===0?1:0, yH=0.36+Hb*0.6, cg=new THREE.Group(); cg.position.set(cx,0,cz); cg.rotation.y=ry;
    for(const a of [-1,1]){ const hd=new THREE.Mesh(G.head,M.head[wk]); hd.position.set(a*(Lx/2-0.32),yH,sg*(Lz/2+0.01)); cg.add(hd);
      const tl=new THREE.Mesh(G.tail,M.tail[wk]); tl.position.set(a*(Lx/2-0.26),yH+0.05,-sg*(Lz/2+0.01)); cg.add(tl);
      const hs=new THREE.Sprite(M.hglow[wk]); hs.position.set(a*(Lx/2-0.32),yH,sg*(Lz/2+0.12)); hs.scale.set(1.1,1.1,1); cg.add(hs);
      const bm=new THREE.Mesh(G.beam,M.beam[wk]); bm.position.set(a*(Lx/2-0.32),yH,sg*(Lz/2+0.02)); bm.rotation.y=sg>0?0:Math.PI; bm.rotation.x=0.1; cg.add(bm); }
    const pl=new THREE.Mesh(G.pool,M.pool[wk]); pl.position.set(0,0.03,sg*(Lz/2+4.1)); pl.rotation.y=sg>0?0:Math.PI; pl.renderOrder=1; cg.add(pl);
    lz.add(cg); cars.push({x:cx+sg*Lz/2*Math.sin(ry),z:cz+sg*Lz/2*Math.cos(ry),dx:sg*Math.sin(ry),dz:sg*Math.cos(ry),y:yH,wk,ph:(h>>>3)%97}); }
  lz.traverse(o=>{ o.castShadow=false; o.receiveShadow=false; });
  g.add(lz); g.userData.lz=lz; g.userData.lzCars=cars; g.userData.lzRun=SV.run; }
function svLzSpots(){ if(SVLZ.spots) return SVLZ.spots; SVLZ.spots=[0,1].map(()=>{ const l=new THREE.SpotLight(0xfff0d0,0,28,0.52,0.6,1.5); l.userData.noBud=true; l.castShadow=false; MAPG.surv.add(l); MAPG.surv.add(l.target); l.userData.car=null; return l; }); return SVLZ.spots; }
svLzSpots();   /* criadas já: o número de luzes não muda no meio do jogo (mudar faria o jogo recompilar tudo) */
function svCarLvl(c,t){ if(!c.wk) return 0.95+0.05*Math.sin(t*2.3+c.ph); const a=Math.sin(t*0.7+c.ph)*Math.sin(t*0.29+c.ph*1.7); if(a>0.55) return 0.05; const b=Math.sin(t*21+c.ph)+Math.sin(t*13.7+c.ph*2)*0.7; return (b>1.35?0.15:0.55+0.15*Math.sin(t*3+c.ph)); }

/* ---------------- a cada quadro ---------------- */
v9On('frame',dt=>{ if(CUR!=='surv'||!SV.chunks) return; dt=Math.min(dt||0.016,0.1); const Z=svLzShared(), M=Z.M, t=G.t, n=typeof SVDN!=='undefined'?SVDN.night:0;
  /* monta o que falta (no máximo 2 pedaços por quadro) */
  let built=0; for(const c of SV.chunks.values()){ if(built>=2) break; if(!c.g.visible) continue; if(c.g.userData.lzRun!==SV.run){ try{ svLzChunk(c); }catch(e){ console.warn('[Bunker] luzes do pedaço',e); c.g.userData.lzRun=SV.run; } built++; } }
  /* postes: lâmpada, brilho e cone */
  for(let st=1;st<=4;st++){ const k=svLampLvl(st,t), on=n*k; M.bulb[st].color.setRGB(0.54+0.46*on,0.52+0.36*on,0.47+0.18*on); M.glow[st].opacity=0.8*on; M.vcone[st].uniforms.uA.value=0.045*on; }
  /* zumbido do poste piscando mais perto */
  SVLZ.buzzT-=dt; if(n>0.3&&SVLZ.buzzT<=0){ let best=null, bd=13; for(const c of SV.chunks.values()){ if(!c.g.visible||!c.g.userData.lamps) continue; for(const p of c.g.userData.lamps){ const d=Math.hypot(p[0]-P.pos.x,p[2]-P.pos.z); if(d<bd){ const st=svLampState(p); if(st>=2){ bd=d; best=st; } } } }
    if(best){ const k=svLampLvl(best,t); if(k>0.6&&SVLZ.flPrev<0.3){ try{ Snd.flashBuzz(); }catch(e){} SVLZ.buzzT=0.35; } SVLZ.flPrev=k; } else SVLZ.buzzT=0.5; }
  /* faróis */
  for(const wk of [0,1]){ const k=wk?svCarLvl({wk:1,ph:11},t):0.97, a=0.25+0.75*n; M.head[wk].color.setRGB(0.55+0.45*k,0.53+0.42*k,0.47+0.36*k); M.tail[wk].color.setRGB(0.25+0.6*k,0.04+0.06*k,0.03);
    M.hglow[wk].opacity=(0.25+0.6*n)*k; M.pool[wk].opacity=(0.06+0.5*n)*k; M.beam[wk].uniforms.uA.value=0.05*n*k*a; }
  const sp=svLzSpots(); SVLZ.spotT-=dt; if(SVLZ.spotT<=0){ SVLZ.spotT=0.3; const L=[]; for(const c of SV.chunks.values()){ if(!c.g.visible||!c.g.userData.lzCars) continue; for(const q of c.g.userData.lzCars){ const d=Math.hypot(q.x-P.pos.x,q.z-P.pos.z); if(d<55) L.push([d,q]); } }
    L.sort((a,b)=>a[0]-b[0]); sp.forEach((l,i)=>{ l.userData.car=L[i]?L[i][1]:null; }); }
  for(const l of sp){ const q=l.userData.car; if(!q){ l.intensity=0; continue; } const k=svCarLvl(q.wk?q:{wk:0,ph:q.ph},t)*(q.wk?1:1);
    l.position.set(q.x+q.dx*0.15,q.y,q.z+q.dz*0.15); l.target.position.set(q.x+q.dx*9,0,q.z+q.dz*9); l.target.updateMatrixWorld(); l.intensity=2.4*(0.3+0.7*n)*k; }
  /* clarão do tiro: forte e curto */
  if(SVLZ.mz>0){ SVLZ.mz=Math.max(0,SVLZ.mz-dt/0.12); const k=SVLZ.mz; worldFlash.distance=18; worldFlash.decay=1.5; camera.localToWorld(_lzV.set(0.1,-0.08,-0.8)); worldFlash.position.copy(_lzV); worldFlash.intensity=Math.max(worldFlash.intensity,(SVLZ.mzI||5)*k*k); }
  /* lanterna: o facho acaba logo depois da primeira parede (não atravessa para o cômodo do lado) */
  if(typeof FL!=='undefined'&&FL.on&&flashL.intensity>0){ try{ _lzD.set(0,0,-1).applyQuaternion(FL.q||camera.quaternion); const o=camera.position; const tt=rayWall({x:o.x,y:o.y,z:o.z},_lzD,32);
      const cut=Math.min(30,Math.max(tt*1.5,tt+3)); flashL.distance=cut; flashHot.distance=Math.min(24,cut); }catch(e){} }
  svLpFrame(dt); });
/* fora da Sobrevivência o clarão volta ao do jogo */
v9On('always',()=>{ if(CUR!=='surv'&&worldFlash.distance!==9){ worldFlash.distance=9; worldFlash.decay=2; SVLZ.mz=0; } });
v9On('fire',(s,d)=>{ if(CUR!=='surv') return; if(s&&s.id==='xbow'){ worldFlash.intensity=0; SVLZ.mz=0; return; } SVLZ.mz=1; SVLZ.mzI=(d&&d.proj)?2.4:(s&&s.sil?1.6:5.2); });

/* ---------------- lamparina ---------------- */
const SVLP={list:[],place:null,el:null,m:null,BURN:8*80};
Object.assign(SVIT,{
  lamparina:{n:'Lamparina',cat:'util',kg:0.6,st:1,d:'Lamparina a óleo. Use para pôr na parede ou no chão. E acende e apaga, segurar E guarda. Acesa, queima óleo por umas 8 horas.',use:{t:0,v:'Colocando'}},
  oleo_coz:{n:'Óleo de cozinha',cat:'util',kg:0.9,st:4,d:'Enche uma lamparina. Também serve para fazer uma.'} });
SVRC.push({id:'lamparina',cat:'Equipamento',out:['lamparina',1],need:[['lata_vazia',1],['trapos',1],['oleo_coz',1]],t:4,n:'Lamparina',d:'Lata, pavio de trapo e óleo de cozinha. Vai na parede ou no chão e ilumina o cômodo.'},
  {id:'lamparina_m',cat:'Equipamento',out:['lamparina',1],need:[['garrafa_vazia',1],['trapos',1],['oleo',1]],t:4,n:'Lamparina (óleo de motor)',d:'Garrafa, pavio de trapo e óleo de motor. Ilumina igual.'});
{ const add=(t,e)=>{ if(SVLT[t]) SVLT[t].L.push(e); }; add('armario_coz',['oleo_coz',1.4]); add('prateleira',['oleo_coz',0.8]); add('balcao',['oleo_coz',0.4]);
  add('comoda',['lamparina',0.25]); add('guarda_roupa',['lamparina',0.15]); add('estante',['lamparina',0.15]); add('caixa_ferr',['lamparina',0.2]); }
function svLpMats(){ if(SVLP.m) return SVLP.m; const V=(a)=>a.map(p=>new THREE.Vector2(p[0],p[1]));
  const m={brass:new THREE.MeshPhongMaterial({color:0x8a6a34,specular:0x7a6a4a,shininess:45}),iron:new THREE.MeshPhongMaterial({color:0x2c2a28,specular:0x3a3a3a,shininess:25}),
    glass:new THREE.MeshPhongMaterial({color:0xfff4dc,specular:0xffffff,shininess:90,transparent:true,opacity:0.24,depthWrite:false,side:THREE.DoubleSide}),
    flame:new THREE.MeshBasicMaterial({color:0xffa83a,transparent:true,opacity:0.92,depthWrite:false,blending:THREE.AdditiveBlending}),core:new THREE.MeshBasicMaterial({color:0xfff0c0}),
    soot:new THREE.MeshBasicMaterial({color:0x14100c}),ok:new THREE.MeshBasicMaterial({color:0x7aff9a,transparent:true,opacity:0.5,depthWrite:false}),bad:new THREE.MeshBasicMaterial({color:0xff5a4a,transparent:true,opacity:0.5,depthWrite:false}),
    glow:new THREE.SpriteMaterial({map:glowTex,color:0xffb860,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0.9})};
  m.G={base:new THREE.CylinderGeometry(0.075,0.09,0.03,18),tank:new THREE.LatheGeometry(V([[0,0.03],[0.07,0.03],[0.085,0.058],[0.08,0.095],[0.052,0.112],[0.033,0.122],[0,0.122]]),18),
    collar:new THREE.CylinderGeometry(0.031,0.04,0.025,14),wick:new THREE.CylinderGeometry(0.006,0.006,0.016,6),chim:new THREE.LatheGeometry(V([[0.031,0.134],[0.037,0.152],[0.057,0.19],[0.06,0.212],[0.051,0.252],[0.033,0.283],[0.03,0.312]]),18),
    cap:new THREE.CylinderGeometry(0.036,0.036,0.014,14),post:new THREE.CylinderGeometry(0.0032,0.0032,0.2,5),handle:new THREE.TorusGeometry(0.052,0.0045,6,18,Math.PI),blob:new THREE.SphereGeometry(1,10,8),
    plate:new THREE.BoxGeometry(0.07,0.16,0.012),arm:new THREE.BoxGeometry(0.014,0.014,0.21),hook:new THREE.TorusGeometry(0.011,0.0028,5,10)};
  return SVLP.m=m; }
/* modelo: lampião de vidro (base, tanque de latão, pavio, chaminé de vidro, tampa, alça e duas hastes). Na parede vai pendurado num suporte */
function svLpModel(wall){ const m=svLpMats(), G=m.G, g=new THREE.Group(), L=new THREE.Group(); g.add(L);
  const add=(geo,mat,x,y,z,sx,sy,sz,par)=>{ const o=new THREE.Mesh(geo,mat); o.position.set(x,y,z); if(sx) o.scale.set(sx,sy,sz); (par||L).add(o); return o; };
  add(G.base,m.brass,0,0.015,0); add(G.tank,m.brass,0,0,0); add(G.collar,m.brass,0,0.132,0); add(G.wick,m.soot,0,0.148,0);
  const ch=add(G.chim,m.glass,0,0,0); ch.renderOrder=3; add(G.cap,m.iron,0,0.318,0); for(const a of [-1,1]) add(G.post,m.iron,a*0.066,0.222,0);
  add(G.handle,m.iron,0,0.33,0); const fl=add(G.blob,m.flame,0,0.172,0,0.013,0.036,0.013); fl.renderOrder=4; const co=add(G.blob,m.core,0,0.162,0,0.006,0.016,0.006);
  const gl=new THREE.Sprite(m.glow); gl.position.set(0,0.175,0); gl.scale.set(0.55,0.55,1); L.add(gl);
  if(wall){ add(G.plate,m.iron,0,0,0.006,0,0,0,g); add(G.arm,m.iron,0,0.05,0.105,0,0,0,g); add(G.hook,m.iron,0,0.036,0.19,0,0,0,g); L.position.set(0,0.035-0.38,0.19); }
  g.userData={L,fl,co,gl}; g.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.receiveShadow=false; } }); return g; }
function svLpGhostSet(g,ok){ const m=svLpMats(); g.traverse(o=>{ if(o.isMesh) o.material=ok?m.ok:m.bad; }); g.userData.gl.visible=false; }
/* onde vai: parede (a da casa ou a construída; janela não) ou chão livre, até 2,6 m à frente */
function svLpAim(){ const o=camera.position, d=_lzD.set(0,0,-1).applyQuaternion(camera.quaternion); const t=rayWall({x:o.x,y:o.y,z:o.z},d,2.6); if(t>=2.6||RH.kind==='none') return null;
  const hx=o.x+d.x*t, hy=o.y+d.y*t, hz=o.z+d.z*t;
  if(RH.kind==='wall'){ const nx=RH.nx, nz=RH.nz; if(!nx&&!nz) return null; const cx=Math.floor((hx-nx*0.05)/S), cz=Math.floor((hz-nz*0.05)/S), u=cx-SV.OX, k=cz*SV.CW+u;
    const s=(u>=0&&cz>=0&&u<SV.CW&&cz<SV.CH)?SV.SK[k]:-1; const ok=s===SVS.wall||(s===SVS.none&&at(cx,cz)==='#');
    return {wall:true,ok,x:hx+nx*0.004,y:clamp(hy,1.2,2.55),z:hz+nz*0.004,ry:Math.atan2(nx,nz),why:s===SVS.win?'Na janela não dá.':ok?'':'Aqui não dá.'}; }
  if(RH.kind==='floor'){ const cx=Math.floor(hx/S), cz=Math.floor(hz/S); let ok=at(cx,cz)==='.'; const u=cx-SV.OX;
    if(!ok&&typeof svIsBW==='function'&&svIsBW(u,cz)){ const B=svWallBoxes(u,cz)||[]; ok=!B.some(q=>hx>q[0]-0.14&&hx<q[2]+0.14&&hz>q[1]-0.14&&hz<q[3]+0.14); }
    if(ok&&typeof propBoxes!=='undefined') for(const b of propBoxes){ if(b.on!==false&&hx>b.x0&&hx<b.x1&&hz>b.z0&&hz<b.z1){ ok=false; break; } }
    return {wall:false,ok,x:hx,y:Math.max(0,hy),z:hz,ry:P.yaw,why:ok?'':'Aqui não dá.'}; }
  return null; }
v9Css(`#svlphint{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:30;font:13px "Special Elite",monospace;color:#efe6d2;background:rgba(0,0,0,.55);padding:6px 14px;border:1px solid rgba(201,162,74,.4);pointer-events:none;text-align:center}
#svlphint b{color:#e0b85a;font-weight:normal}#svlphint i{display:block;font-style:normal;font-size:11px;color:#ff8a70;min-height:14px}`);
function svLpPlaceStart(it){ if(CUR!=='surv'||SVLP.place) return; if(typeof SVI!=='undefined'&&SVI.open) setTimeout(()=>{ try{ svInvClose(); }catch(e){} },0);
  SVLP.place={it,g:null,wall:null,aim:null}; let el=SVLP.el; if(!el){ el=SVLP.el=v9El('div',''); el.id='svlphint'; document.body.appendChild(el); } el.style.display=''; try{ Snd.ui('tick'); }catch(e){} }
function svLpPlaceEnd(){ const p=SVLP.place; if(!p) return; if(p.g) MAPG.surv.remove(p.g); SVLP.place=null; if(SVLP.el) SVLP.el.style.display='none'; }
function svLpPlaceTick(){ const p=SVLP.place; if(!p) return; if(CUR!=='surv'||G.state!=='playing'||P.down||SVB.items.indexOf(p.it)<0){ svLpPlaceEnd(); return; }
  const a=svLpAim(); p.aim=a; if(a&&(p.wall!==a.wall||!p.g)){ if(p.g) MAPG.surv.remove(p.g); p.g=svLpModel(a.wall); p.wall=a.wall; MAPG.surv.add(p.g); p.okWas=null; }
  if(p.g){ p.g.visible=!!a; if(a){ p.g.position.set(a.x,a.y,a.z); p.g.rotation.y=a.ry; if(p.okWas!==a.ok){ svLpGhostSet(p.g,a.ok); p.okWas=a.ok; } } }
  if(SVLP.el) SVLP.el.innerHTML=`<b>Clique</b> ou <b>E</b>: pôr a lamparina ${a?(a.wall?'na parede':'no chão'):''} · <b>botão direito</b>: cancelar<i>${a?a.why:'Mire numa parede ou no chão, mais perto.'}</i>`; }
function svLpPlaceDo(){ const p=SVLP.place; if(!p) return; const a=p.aim; if(!a||!a.ok){ try{ Snd.ui('deny'); }catch(e){} return; }
  const it=p.it, i=SVB.items.indexOf(it); if(i<0){ svLpPlaceEnd(); return; } const fuel=it.fuel!=null?it.fuel:1; if((it.q||1)>1) it.q--; else SVB.items.splice(i,1);
  svLpPlaceEnd(); svLpAdd({x:a.x,y:a.y,z:a.z,ry:a.ry,wall:a.wall,fuel,on:fuel>0}); try{ Snd.place(); }catch(e){} if(fuel>0) try{ Snd.flashSwitch(true); }catch(e){} }
function svLpAdd(o){ const g=svLpModel(o.wall); g.position.set(o.x,o.y,o.z); g.rotation.y=o.ry; MAPG.surv.add(g); o.g=g; o.ph=Math.random()*20; o.ht=0; o.I=0;
  g.updateMatrixWorld(true); g.userData.fl.getWorldPosition(_lzV); const nx=Math.sin(o.ry), nz=Math.cos(o.ry); o.lx=_lzV.x+(o.wall?nx*0.08:0); o.ly=_lzV.y+0.05; o.lz=_lzV.z+(o.wall?nz*0.08:0);
  const ix=o.wall?o.x+nx*0.3:o.x, iz=o.wall?o.z+nz*0.3:o.z;
  o.it={x:ix,z:iz,r:1.8,hold:true,enabled:()=>CUR==='surv'&&SVLP.list.includes(o)&&!SVLP.place&&!(typeof SVI!=='undefined'&&SVI.open),
    text:()=>{ if(o.ht>0.25) return `Guardando a lamparina… ${Math.min(100,Math.round((o.ht-0.25)/0.45*100))}%`; const oil=svLpOil();
      return (o.fuel<=0?(oil?`${PRESS} para encher a lamparina (${SVIT[oil.id].n})`:'Lamparina sem óleo'):`${PRESS} para ${o.on?'apagar':'acender'} a lamparina · óleo ${Math.ceil(o.fuel*100)}%`)+` · ${HOLD} para guardar`; },
    holdUse:dt=>{ o.ht+=dt; if(o.ht>=0.7&&!o.took){ o.took=1; svLpTake(o); } }};
  interacts.push(o.it); SVLP.list.push(o); try{ SVDN.lampT=0; }catch(e){} return o; }
function svLpOil(){ return SVB.items.find(q=>q.id==='oleo_coz')||SVB.items.find(q=>q.id==='oleo'); }
function svLpToggle(o){ if(o.fuel<=0){ const oil=svLpOil(); if(!oil){ toast('Sem óleo: precisa de óleo de cozinha ou de motor.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
    if((oil.q||1)>1) oil.q--; else SVB.items.splice(SVB.items.indexOf(oil),1); o.fuel=1; o.on=true; toast('Encheu a lamparina ('+SVIT[oil.id].n+').'); try{ Snd.gulp(); }catch(e){} }
  else { o.on=!o.on; } try{ Snd.flashSwitch(o.on); }catch(e){} try{ SVDN.lampT=0; }catch(e){} }
function svLpTake(o){ const put=svBagAdd({id:'lamparina',q:1,fuel:o.fuel}); if(!put){ toast('A mochila está cheia.',{bad:true}); return; }
  svLpRemove(o); toast('Guardou a lamparina.'); try{ Snd.place(); }catch(e){} }
function svLpRemove(o){ MAPG.surv.remove(o.g); const i=interacts.indexOf(o.it); if(i>=0) interacts.splice(i,1); const j=SVLP.list.indexOf(o); if(j>=0) SVLP.list.splice(j,1); try{ SVDN.lampT=0; }catch(e){} }
function svLpFrame(dt){ svLpPlaceTick(); const t=G.t;
  for(const o of SVLP.list){ if(o.ht>0&&!IN.use){ if(o.ht<0.25&&!o.took) svLpToggle(o); o.ht=0; o.took=0; }
    if(o.on){ o.fuel-=dt/SVLP.BURN; if(o.fuel<=0){ o.fuel=0; o.on=false; if(Math.hypot(o.x-P.pos.x,o.z-P.pos.z)<25) toast('A lamparina apagou: acabou o óleo.'); try{ SVDN.lampT=0; }catch(e){} } }
    const f=0.86+0.08*Math.sin(t*9.1+o.ph)+0.05*Math.sin(t*23.7+o.ph*2)+0.03*Math.sin(t*41+o.ph*3), low=o.fuel<0.08?0.45+0.55*o.fuel/0.08:1; o.I=o.on?1.35*f*low:0;
    const U=o.g.userData; U.fl.visible=U.co.visible=U.gl.visible=o.on; if(o.on){ U.fl.scale.set(0.013*(0.9+0.15*f),0.036*f*low,0.013*(0.9+0.15*f)); U.gl.material.opacity=0.9; const s=0.5+0.12*f; U.gl.scale.set(s,s,1); } } }
/* usar a lamparina (inventário, roda, menu) = pôr no mundo */
{ const us=svUseStart; svUseStart=function(it){ if(it&&it.id==='lamparina'){ svLpPlaceStart(it); return; } return us.apply(this,arguments); }; }
/* mira de pôr: clique põe, botão direito/Esc cancela; E também põe; nada de tiro ou soco enquanto mira */
addEventListener('mousedown',e=>{ if(!SVLP.place) return; if(typeof SVI!=='undefined'&&SVI.open) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.button===2) svLpPlaceEnd(); else if(e.button===0) svLpPlaceDo(); },true);
addEventListener('keydown',e=>{ if(!SVLP.place||e.repeat) return; if(e.code==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); svLpPlaceEnd(); } else if(e.code==='KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); svLpPlaceDo(); } },true);
{ const up=updatePlayer; updatePlayer=function(dt){ if(SVLP.place){ IN.fire=false; IN.edges.delete('fire'); IN.edges.delete('knife'); IN.edges.delete('use'); } return up.apply(this,arguments); }; }
{ const a0=svAttack; svAttack=function(){ if(SVLP.place) return; return a0.apply(this,arguments); }; }
/* campanha nova: as lamparinas da anterior somem */
{ const b0=svBegin; svBegin=function(){ for(const o of SVLP.list.slice()) svLpRemove(o); svLpPlaceEnd(); return b0.apply(this,arguments); }; }
v9On('reset',()=>svLpPlaceEnd());
/* dica e painel: quanto óleo tem */
{ const th=svTipHtml; svTipHtml=function(it){ let h=th.apply(this,arguments); if(it&&it.id==='lamparina') h+=`<div class="td" style="color:#e0b070">Óleo: ${Math.ceil((it.fuel!=null?it.fuel:1)*100)}%</div>`; return h; }; }
/* ícones: renderizados do próprio modelo 3D (img/icons); o desenho em SVG fica de reserva */
try{ SVICO.add('lamparina'); SVICO.add('oleo_coz'); }catch(e){}
/* ícones: desenho próprio enquanto não tem o pintado */
{ const ic=svIcon; svIcon=function(it){ const id=it&&it.id; const S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">';
    if(id==='lamparina'&&!(typeof SVICO!=='undefined'&&SVICO.has('lamparina'))) return S0+'<defs><radialGradient id="lpg" cx="50%" cy="45%" r="50%"><stop offset="0" stop-color="#fff2c0"/><stop offset=".4" stop-color="#ffb040" stop-opacity=".7"/><stop offset="1" stop-color="#ff8a20" stop-opacity="0"/></radialGradient></defs>'
      +'<circle cx="24" cy="22" r="14" fill="url(#lpg)"/><path d="M17 8a7 7 0 0 1 14 0" fill="none" stroke="#2c2a28" stroke-width="1.6"/><rect x="18" y="8" width="12" height="3" rx="1" fill="#3a3632"/>'
      +'<path d="M20 11q-4 6-4 11t4 9h8q4-4 4-9t-4-11z" fill="rgba(255,244,220,.28)" stroke="#e8dcc0" stroke-width="1.2"/><path d="M24 17q-2.5 4 0 8q2.5-4 0-8z" fill="#ffc050"/><path d="M15 12v20M33 12v20" stroke="#2c2a28" stroke-width="1.2"/>'
      +'<path d="M19 31h10l5 5-1 5H15l-1-5z" fill="#9a7a3e" stroke="#4a3a1e" stroke-width="1.2"/><rect x="13" y="41" width="22" height="3" rx="1" fill="#6a5228"/>'+'</svg>';
    if(id==='oleo_coz'&&!(typeof SVICO!=='undefined'&&SVICO.has('oleo_coz'))) return S0+'<path d="M20 5h8v5l3 4v27q0 3-3 3H20q-3 0-3-3V14l3-4z" fill="rgba(230,190,60,.85)" stroke="#5a4a1a" stroke-width="1.4"/><rect x="19.5" y="3" width="9" height="4" rx="1" fill="#c8302a"/>'
      +'<rect x="17.5" y="21" width="13" height="11" fill="#f2ead2" stroke="#5a4a1a" stroke-width="1"/><path d="M21 28q3-5 6 0" fill="none" stroke="#c8a030" stroke-width="1.6"/><path d="M21 13l1 4" stroke="rgba(255,255,255,.6)" stroke-width="1.5"/></svg>';
    return ic.apply(this,arguments); }; }
CMDS.sv_lamparina={cheat:1,d:'sv_lamparina · ganha 2 lamparinas e óleo',f:()=>{ svBagAdd({id:'lamparina',q:1}); svBagAdd({id:'lamparina',q:1,fuel:0.05}); svBagAdd({id:'oleo_coz',q:2}); cprint('ok'); }};
CMDS.sv_luzes={cheat:1,d:'sv_luzes · postes e faróis acesos por perto',f:()=>{ let p=0,c=0; for(const ch of SV.chunks.values()){ if(!ch.g.visible) continue; for(const q of ch.g.userData.lamps||[]) if(svLampState(q)) p++; c+=(ch.g.userData.lzCars||[]).length; } cprint(`postes funcionando: ${p} · carros com farol: ${c} · lamparinas: ${SVLP.list.length}`); }};
