/* ================= v9 · SOBREVIVÊNCIA · MODELOS NOVOS DAS ARMAS BRANCAS =================
   Troca os bastões de caixa/cilindro por modelos de verdade, feitos aqui com perfil torneado, extrusão e texturas pintadas na hora:
   · taco: perfil de taco de beisebol (pomo, cabo fino, barril), veio da madeira e fita no cabo; com pregos: pregos atravessados, tortos, com cabeça
   · pé de cabra: barra sextavada, gancho curvo com unha rachada, ponta chata do outro lado, tinta vermelha gasta mostrando o ferro
   · machado de incêndio: cabo de madeira com fita, cabeça vermelha com fio polido e esporão atrás
   · facão: lâmina curva com dorso, fio claro, cabo preto com rebites e guarda
   · cano com fita: cano de ferro enferrujado, rosca e luva na ponta, fita prateada no cabo
   · faca de cozinha: lâmina com fio, cabo com três rebites
   Mesmo encaixe de antes (cabo ao longo de +y a partir do punho), então as animações do 87 continuam batendo certo.
   Com arma de fogo na mão, V/F mostra a arma branca equipada no lugar da faca */
const SVM3={tex:{},mat:{}};
function svM3Canvas(key,w,h,draw){ if(SVM3.tex[key]) return SVM3.tex[key]; const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const c=cv.getContext('2d'); draw(c,w,h);
  const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return SVM3.tex[key]=t; }
function svM3Rng(s){ return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
function svM3Mats(){ if(SVM3.mat.wood) return SVM3.mat; const P=(o)=>new THREE.MeshPhongMaterial(o);
  const wood=(key,base,dark,seed)=>svM3Canvas(key,64,256,(c,w,h)=>{ const R=svM3Rng(seed); c.fillStyle=base; c.fillRect(0,0,w,h);
    for(let i=0;i<46;i++){ const x=R()*w; c.strokeStyle=`rgba(${dark},${0.08+R()*0.22})`; c.lineWidth=0.6+R()*1.8; c.beginPath(); c.moveTo(x,0); for(let y=0;y<=h;y+=16) c.lineTo(x+Math.sin(y*0.05+i)*2.5+(R()-0.5)*1.5,y); c.stroke(); }
    for(let i=0;i<5;i++){ const x=R()*w, y=R()*h; c.strokeStyle=`rgba(${dark},0.35)`; c.lineWidth=1; for(let k=1;k<4;k++){ c.beginPath(); c.ellipse(x,y,k*1.6,k*5,0,0,6.28); c.stroke(); } }
    for(let i=0;i<30;i++){ c.fillStyle=`rgba(20,12,6,${R()*0.25})`; c.fillRect(R()*w,R()*h,1+R()*3,1+R()*8); } });
  const paint=(key,col,seed)=>svM3Canvas(key,128,128,(c,w,h)=>{ const R=svM3Rng(seed); c.fillStyle='#5a5a58'; c.fillRect(0,0,w,h);
    c.fillStyle=col; c.fillRect(0,0,w,h); for(let i=0;i<70;i++){ const x=R()*w, y=R()*h, r=1+R()*(i<12?9:3); c.fillStyle=`rgba(${110+R()*40|0},${105+R()*30|0},${100+R()*30|0},${0.6+R()*0.4})`; c.beginPath(); c.ellipse(x,y,r,r*(0.3+R()),R()*3,0,6.28); c.fill(); }
    for(let i=0;i<40;i++){ c.strokeStyle=`rgba(200,200,195,${0.2+R()*0.4})`; c.lineWidth=0.5; c.beginPath(); const x=R()*w, y=R()*h; c.moveTo(x,y); c.lineTo(x+(R()-0.5)*20,y+(R()-0.5)*6); c.stroke(); }
    for(let i=0;i<25;i++){ c.fillStyle=`rgba(70,30,12,${0.2+R()*0.3})`; c.beginPath(); c.arc(R()*w,R()*h,1+R()*3,0,6.28); c.fill(); } });
  const metal=svM3Canvas('metal',64,128,(c,w,h)=>{ const R=svM3Rng(7); const g=c.createLinearGradient(0,0,w,0); g.addColorStop(0,'#8a8e92'); g.addColorStop(0.5,'#d4d8dc'); g.addColorStop(1,'#7a7e82'); c.fillStyle=g; c.fillRect(0,0,w,h);
    for(let i=0;i<120;i++){ c.strokeStyle=`rgba(${R()<0.5?255:40},${R()<0.5?255:40},${R()<0.5?255:40},${R()*0.12})`; c.beginPath(); const y=R()*h; c.moveTo(0,y); c.lineTo(w,y+(R()-0.5)*3); c.stroke(); }
    for(let i=0;i<10;i++){ c.fillStyle=`rgba(90,50,30,${R()*0.35})`; c.beginPath(); c.arc(R()*w,R()*h,1+R()*4,0,6.28); c.fill(); } });
  const rust=svM3Canvas('rust',64,256,(c,w,h)=>{ const R=svM3Rng(11); c.fillStyle='#5e5a54'; c.fillRect(0,0,w,h);
    for(let i=0;i<160;i++){ c.fillStyle=`rgba(${120+R()*60|0},${55+R()*30|0},${20+R()*20|0},${0.15+R()*0.5})`; c.beginPath(); c.ellipse(R()*w,R()*h,1+R()*6,1+R()*10,R()*3,0,6.28); c.fill(); }
    for(let i=0;i<20;i++){ c.strokeStyle='rgba(180,180,175,0.25)'; c.beginPath(); const y=R()*h; c.moveTo(0,y); c.lineTo(w,y); c.stroke(); } });
  const tape=(key,a,b)=>svM3Canvas(key,32,128,(c,w,h)=>{ const R=svM3Rng(3); c.fillStyle=a; c.fillRect(0,0,w,h); for(let y=-20;y<h+20;y+=9){ c.strokeStyle=b; c.lineWidth=1.4; c.beginPath(); c.moveTo(0,y); c.lineTo(w,y+12); c.stroke(); }
    for(let i=0;i<40;i++){ c.fillStyle=`rgba(0,0,0,${R()*0.15})`; c.fillRect(R()*w,R()*h,2,2); } });
  const blood=svM3Canvas('blood',64,256,(c,w,h)=>{ const R=svM3Rng(23); c.clearRect(0,0,w,h); for(let i=0;i<26;i++){ c.fillStyle=`rgba(${70+R()*40|0},6,4,${0.35+R()*0.5})`; c.beginPath(); c.ellipse(R()*w,h*0.45+R()*h*0.55,1+R()*5,2+R()*9,R(),0,6.28); c.fill(); } });
  Object.assign(SVM3.mat,{
    wood:P({map:wood('wood','#b48654','60,35,15',5),shininess:18}), woodD:P({map:wood('woodD','#7a5434','40,22,10',9),shininess:14}),
    tapeB:P({map:tape('tapeB','#1e1e1e','#2c2c2c'),shininess:8}), tapeS:P({map:tape('tapeS','#9a9c9e','#7a7c7e'),shininess:40,specular:0x666666}),
    red:P({map:paint('red','#a81c16',13),shininess:45}), redA:P({map:paint('redA','#b8221a',17),shininess:60}),
    steel:P({map:metal,shininess:120,specular:0xcccccc}), edge:P({color:0xdfe4e8,shininess:180,specular:0xffffff}),
    dark:P({color:0x2a2a2c,shininess:70,specular:0x444444}), rust:P({map:rust,shininess:20}), grip:P({color:0x141414,shininess:22}),
    brass:P({color:0xb8913a,shininess:110,specular:0xffe0a0}), nail:P({color:0x9a9a96,shininess:90,specular:0x999999}),
    blood:new THREE.MeshPhongMaterial({map:blood,transparent:true,depthWrite:false,shininess:60,polygonOffset:true,polygonOffsetFactor:-2}) });
  return SVM3.mat; }
function svM3Lathe(pts,seg){ return new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg||18); }
function svM3Extrude(pts,depth,bevel){ const sh=new THREE.Shape(); sh.moveTo(pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++){ const p=pts[i]; if(p.length===4) sh.quadraticCurveTo(p[0],p[1],p[2],p[3]); else sh.lineTo(p[0],p[1]); }
  const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:bevel>0,bevelThickness:bevel||0,bevelSize:bevel||0,bevelSegments:2,curveSegments:12}); g.translate(0,0,-depth/2); return g; }
function svM3Model(id){ const M=svM3Mats(), g=new THREE.Group(); const add=(geo,mat,x,y,z,rx,ry,rz,s)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x||0,y||0,z||0); m.rotation.set(rx||0,ry||0,rz||0); if(s) m.scale.set(...s); g.add(m); return m; };
  if(id==='taco'||id==='taco_pregos'){
    const prof=[[0,-0.075],[0.021,-0.074],[0.024,-0.066],[0.019,-0.058],[0.012,-0.052],[0.0115,0.05],[0.013,0.14],[0.018,0.24],[0.026,0.33],[0.032,0.42],[0.034,0.5],[0.033,0.545],[0.026,0.556],[0,0.558]];
    add(svM3Lathe(prof,20),M.wood); add(new THREE.CylinderGeometry(0.0128,0.0128,0.12,14,1,true),M.tapeB,0,-0.005,0);
    if(id==='taco_pregos'){ const R=svM3Rng(31); add(new THREE.CylinderGeometry(0.0342,0.0332,0.2,20,1,true),M.blood,0,0.45,0);
      for(let i=0;i<14;i++){ const y=0.36+R()*0.17, a=R()*6.28, r=0.031+ (y-0.36)*0.02, L=0.05+R()*0.03, bend=(R()-0.5)*0.6;
        const n=add(new THREE.CylinderGeometry(0.0022,0.0018,L,5),M.nail,Math.cos(a)*(r+L/2-0.01),y,Math.sin(a)*(r+L/2-0.01)); n.rotation.z=Math.PI/2; n.rotation.y=-a; n.rotation.x=bend;
        const hd=add(new THREE.CylinderGeometry(0.0045,0.0045,0.0015,8),M.nail,Math.cos(a)*(r-0.003),y,Math.sin(a)*(r-0.003)); hd.rotation.z=Math.PI/2; hd.rotation.y=-a; } } }
  else if(id==='pe_de_cabra'){
    const path=new THREE.CurvePath(); path.add(new THREE.LineCurve3(new THREE.Vector3(0,-0.07,0),new THREE.Vector3(0,0.5,0)));
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,0.5,0),new THREE.Vector3(0,0.585,0),new THREE.Vector3(0.05,0.575,0)));
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.05,0.575,0),new THREE.Vector3(0.075,0.565,0),new THREE.Vector3(0.078,0.54,0)));
    add(new THREE.TubeGeometry(path,60,0.0095,6,false),M.red);
    for(const s of [-1,1]){ const cl=add(svM3Extrude([[0,0],[0.007,0],[0.003,-0.03],[0,-0.03]],0.006,0.0008),M.steel,0.074,0.545,s*0.004); cl.rotation.z=0.1; }
    const ch=add(svM3Extrude([[-0.0095,0],[0.0095,0],[0.004,-0.045],[-0.004,-0.045]],0.009,0.001),M.steel,0,-0.07,0); ch.rotation.y=Math.PI/2; ch.rotation.z=0.18;
    add(new THREE.CylinderGeometry(0.0098,0.0098,0.09,6,1,true),M.dark,0,0.02,0); }
  else if(id==='machado'){
    add(svM3Lathe([[0,-0.08],[0.017,-0.079],[0.019,-0.07],[0.016,-0.05],[0.0145,0.1],[0.0135,0.3],[0.0145,0.44],[0.016,0.52],[0.015,0.545],[0,0.548]],14),M.woodD,0,0,0,0,0,0,[1,1,0.72]);
    add(new THREE.CylinderGeometry(0.0172,0.0168,0.13,14,1,true),M.tapeB,0,-0.015,0,0,0,0,[1,1,0.74]);
    const head=svM3Extrude([[-0.03,0.035],[0.02,0.03],[0.07,0.06],[0.11,0.07,0.12,0.0],[0.11,-0.07,0.07,-0.06],[0.02,-0.03],[-0.03,-0.035]],0.022,0.003);
    add(head,M.redA,0,0.49,0);
    add(svM3Extrude([[0.097,0.05],[0.114,0.055,0.122,0.0],[0.114,-0.055,0.097,-0.05],[0.107,-0.02],[0.109,0.0],[0.107,0.02]],0.012,0.001),M.edge,0,0.49,0);
    add(svM3Extrude([[-0.03,0.022],[-0.1,0.004],[-0.105,0],[-0.1,-0.004],[-0.03,-0.022]],0.016,0.002),M.redA,0,0.49,0);
    add(new THREE.BoxGeometry(0.03,0.075,0.028),M.dark,0,0.49,0); }
  else if(id==='facao'){
    add(svM3Extrude([[-0.014,-0.075],[0.014,-0.075],[0.016,-0.02],[0.013,0.05],[-0.013,0.05],[-0.016,-0.02]],0.02,0.004),M.grip,0,0,0,0,Math.PI/2,0);
    for(const y of [-0.04,0.0,0.035]) add(new THREE.CylinderGeometry(0.004,0.004,0.03,8),M.brass,0,y,0,Math.PI/2,0,0);
    add(new THREE.BoxGeometry(0.008,0.012,0.05),M.dark,0,0.058,0.004);
    const bl=svM3Extrude([[-0.014,0.06],[0.016,0.06],[0.022,0.2],[0.03,0.36,0.012,0.44],[-0.008,0.43],[-0.016,0.3],[-0.014,0.06]],0.0035,0.0008); add(bl,M.steel,0,0,0,0,Math.PI/2,0);
    add(svM3Extrude([[0.014,0.07],[0.02,0.07],[0.026,0.2],[0.034,0.36,0.014,0.445],[0.011,0.43],[0.024,0.34,0.019,0.2]],0.0042,0.0004),M.edge,0,0,0,0,Math.PI/2,0); }
  else if(id==='cano'||id==='cano_m'){
    add(new THREE.CylinderGeometry(0.016,0.016,0.6,16,1,true),M.rust,0,0.22,0); add(new THREE.CylinderGeometry(0.011,0.011,0.6,12,1,true),M.dark,0,0.22,0).material.side=THREE.BackSide;
    add(new THREE.CylinderGeometry(0.021,0.021,0.055,16),M.rust,0,0.52,0); for(let i=0;i<4;i++) add(new THREE.TorusGeometry(0.0163,0.0012,4,16),M.steel,0,0.44+i*0.008,0,Math.PI/2,0,0);
    add(new THREE.CylinderGeometry(0.0175,0.0175,0.15,14,1,true),M.tapeS,0,-0.01,0); add(new THREE.RingGeometry(0.011,0.016,16),M.rust,0,-0.08,0,Math.PI/2,0,0); }
  else if(id==='faca'){
    add(svM3Extrude([[-0.012,-0.06],[0.012,-0.06],[0.013,0.035],[-0.013,0.035]],0.018,0.003),M.woodD,0,0,0,0,Math.PI/2,0);
    for(const y of [-0.035,-0.008,0.02]) add(new THREE.CylinderGeometry(0.0035,0.0035,0.026,8),M.brass,0,y,0,Math.PI/2,0,0);
    add(svM3Extrude([[-0.012,0.036],[0.014,0.036],[0.014,0.15,0.0,0.215],[-0.012,0.16]],0.0022,0.0006),M.steel,0,0,0,0,Math.PI/2,0);
    add(svM3Extrude([[0.012,0.04],[0.016,0.04],[0.016,0.15,0.001,0.216],[0.0,0.205],[0.011,0.15]],0.0026,0.0003),M.edge,0,0,0,0,Math.PI/2,0); }
  else return null;
  g.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.frustumCulled=false; } }); return g; }
/* no punho do Sargento (87): troca o modelo antigo pelo novo, com o mesmo encaixe */
{ const pm=svPropMelee; svPropMelee=function(id){ const k='sv3_'+id; if(HPROP[k]) return k; const g=svM3Model(id); if(!g) return pm.apply(this,arguments);
    const w=new THREE.Group(); w.add(g); w.position.set(0,0.01,-0.01); w.rotation.x=-0.35; HPROP[k]=w; return k; }; }
/* com arma de fogo na mão, V/F mostra a arma branca equipada no lugar da faca */
{ const sk=setKnifeModel; setKnifeModel=function(){ const r=sk.apply(this,arguments); try{ if(CUR==='surv'&&SVB.melee&&knifeModel){ const g=svM3Model(SVB.melee.id); if(g){
        knifeModel.traverse(o=>{ if(o.isMesh) o.visible=false; }); g.rotation.x=-Math.PI/2; g.position.z=0.03; knifeModel.add(g); } } }catch(e){ console.warn('[Bunker] modelo da arma branca',e); } return r; }; }
{ const dk=drawKnife; drawKnife=function(){ const was=Wp.knifeOut; const r=dk.apply(this,arguments); if(!was&&Wp.knifeOut&&CUR==='surv') try{ setKnifeModel(); }catch(e){} return r; }; }
/* ícone 3D no inventário: o Sargento do painel (89) usa o mesmo modelo */
CMDS.sv_arma3d={cheat:1,d:'sv_arma3d <id> · empunha uma arma branca (taco, taco_pregos, pe_de_cabra, machado, facao, cano_m, faca)',f:a=>{ const id=a[0]||'machado'; if(!SVMEL[id]){ cprint('não existe'); return; } SVB.melee={id,q:1,dur:SVMEL[id].dur}; try{ hudAmmo(); }catch(e){} cprint('empunhando '+id); }};
