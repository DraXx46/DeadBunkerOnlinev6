/* ============================================================
   AO · locais especiais ambientados
   A planta vem do 81 (svLayout: b.zones). Aqui entra o que tem dentro, da semente da cidade:
   - igreja: nave com bancos de madeira em fileiras, corredor com tapete, altar com toalha, cruz, velas,
     castiçais, púlpito, lustre; sacristia com estante e mesa; às vezes um acampamento de sobreviventes
   - delegacia: balcão da recepção, bancos de espera, mural de procurados; escritório com mesas e arquivos;
     celas com grades (portas abertas e fechadas), camas e vaso
   - bombeiros: caminhão na garagem (e às vezes uma ambulância), mangueiras, capacetes, armários de aço,
     cilindros; dormitório com camas; cozinha com mesa e cadeiras
   - hospital: recepção com balcão e fileiras de cadeiras; enfermarias com leitos, cortinas e suportes de
     soro; macas tombadas no corredor; muito sangue
   - escola: armários no pátio coberto, mural; salas com lousa, mesa do professor e carteiras em fileiras
   - mercado: gôndolas com produtos (algumas vazias), caixas, freezers, carrinhos tombados, produtos no chão;
     estoque com paletes e carrinho de carga
   - farmácia: balcão, prateleiras atrás, gôndola baixa, caixinhas de remédio no chão; estoque
   - loja de armas: vitrines de vidro, painéis de rifles na parede, alvos, caixas de munição; estoque
   Tudo instanciado por pedaço (svcMeshChunk); o que é grande tem colisão (propBoxes perto do jogador);
   nada fica na porta nem nas passagens; cartazes e pichações pintados em canvas. Sem luz nova.
   ============================================================ */
const SVLC={byChunk:new Map(),boxes:new Map(),mine:[],t:0,n:0,M:null,on:true};
/* ---------------- materiais e cartazes ---------------- */
function svLcMats(){ if(SVLC.M) return SVLC.M; const M={}; const sm=svMats();
  M.box=new THREE.BoxGeometry(1,1,1); M.cyl=new THREE.CylinderGeometry(0.5,0.5,1,12); M.sph=new THREE.SphereGeometry(0.5,12,8);
  M.paint=svLam({color:0xffffff}); M.wood=svWMat('wood'); M.metal=new THREE.MeshPhongMaterial({color:0xffffff,shininess:70,specular:0x4a4a4a});
  M.glow=new THREE.MeshBasicMaterial({color:0xffffff}); M.glass=sm.glass; M.net=sm.net;
  M.post={}; return SVLC.M=M; }
/* cartazes: canvas pintado (procurados, alvo, avisos, pichações) */
function svLcPoster(kind){ const M=svLcMats(); if(M.post[kind]) return M.post[kind]; const cv=document.createElement('canvas'); cv.width=256; cv.height=320; const c=cv.getContext('2d');
  const paper=(col)=>{ c.fillStyle=col||'#d8d0b8'; c.fillRect(8,8,240,304); c.fillStyle='rgba(90,70,40,.18)'; for(let i=0;i<40;i++) c.fillRect(8+Math.random()*240,8+Math.random()*304,2+Math.random()*16,1+Math.random()*3);
    const g=c.createRadialGradient(128,160,60,128,160,220); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(70,50,20,.35)'); c.fillStyle=g; c.fillRect(8,8,240,304); };
  let tr=false; c.textAlign='center';
  if(kind==='procurado'){ paper(); c.fillStyle='#2a1e14'; c.font='bold 38px Georgia,serif'; c.fillText('PROCURADO',128,58); c.fillStyle='#6a5a48'; c.fillRect(48,78,160,150);
    c.fillStyle='#3a2e22'; c.beginPath(); c.arc(128,140,38,0,7); c.fill(); c.fillRect(78,180,100,48); c.fillStyle='#2a1e14'; c.font='18px Georgia,serif'; c.fillText('ROUBO · AGRESSÃO',128,256); c.font='bold 22px Georgia,serif'; c.fillText('R$ 5.000',128,288); }
  else if(kind==='alvo'){ paper('#e8e2d0'); c.fillStyle='#1a1a1a'; c.beginPath(); c.ellipse(128,150,66,96,0,0,7); c.fill(); c.beginPath(); c.arc(128,70,34,0,7); c.fill();
    c.strokeStyle='#e8e2d0'; c.lineWidth=3; for(const r of [16,32,48,64]){ c.beginPath(); c.arc(128,150,r,0,7); c.stroke(); } c.fillStyle='#c82a1e'; c.beginPath(); c.arc(128,150,8,0,7); c.fill();
    c.fillStyle='#e8e2d0'; for(let i=0;i<7;i++){ c.beginPath(); c.arc(128+(Math.random()-0.5)*80,150+(Math.random()-0.5)*90,3,0,7); c.fill(); } }
  else if(kind==='evac'){ paper('#e0d6b8'); c.fillStyle='#b02018'; c.fillRect(8,8,240,64); c.fillStyle='#fff'; c.font='bold 30px Impact,sans-serif'; c.fillText('ATENÇÃO',128,52);
    c.fillStyle='#1a1410'; c.font='bold 24px Georgia,serif'; ['EVACUAÇÃO','PELA ROTA','NORTE','','NÃO SAIA','DE CASA','À NOITE'].forEach((t,i)=>c.fillText(t,128,112+i*28)); c.font='14px Georgia,serif'; c.fillText('Defesa Civil',128,300); }
  else if(kind==='cruz'){ paper('#f0ece2'); c.fillStyle='#c8201a'; c.fillRect(103,60,50,150); c.fillRect(53,110,150,50); c.fillStyle='#1a1410'; c.font='bold 28px Impact,sans-serif'; c.fillText('TRIAGEM',128,262); c.font='16px Georgia,serif'; c.fillText('→ ALA B',128,292); }
  else if(kind==='escola'){ paper('#f2ead0'); c.fillStyle='#2a6a3a'; c.font='bold 26px Georgia,serif'; c.fillText('FEIRA DE',128,58); c.fillText('CIÊNCIAS',128,90);
    const cols=['#e8a030','#3a8ad8','#d84a3a','#5ab84a']; for(let i=0;i<4;i++){ c.fillStyle=cols[i]; c.beginPath(); c.arc(70+i*40,170+(i%2)*30,20,0,7); c.fill(); } c.fillStyle='#3a2a1a'; c.font='18px Georgia,serif'; c.fillText('sexta, 14h · quadra',128,280); }
  else if(kind==='farm'){ paper('#eef2ea'); c.fillStyle='#2a9a4a'; c.fillRect(103,50,50,130); c.fillRect(63,90,130,50); c.fillStyle='#1a2a1a'; c.font='bold 24px Georgia,serif'; c.fillText('PLANTÃO 24H',128,236); c.font='16px Georgia,serif'; c.fillText('genéricos com desconto',128,268); }
  else { tr=true; c.clearRect(0,0,256,320); const L={pich1:['DEUS NOS','ABANDONOU'],pich2:['NÃO ENTRE','INFECTADOS'],pich3:['REFÚGIO','NÃO ATIRE'],pich4:['ELES OUVEM','O BARULHO'],pich5:['SEM','REMÉDIO'],pich6:['MÃE, FUI','PRO NORTE']}[kind]||['X'];
    c.save(); c.translate(128,160); c.rotate(-0.08); c.fillStyle=kind==='pich3'||kind==='pich6'?'rgba(240,236,220,.92)':'rgba(176,22,18,.92)'; c.font='bold 52px Impact,sans-serif';
    L.forEach((t,i)=>c.fillText(t,0,-20+i*62)); c.fillStyle=c.fillStyle; for(let i=0;i<14;i++) c.fillRect(-100+Math.random()*200,-8+Math.random()*100,3,10+Math.random()*30); c.restore(); }
  const t=new THREE.CanvasTexture(cv); t.anisotropy=4; const m=svLam({map:t,transparent:tr,alphaTest:tr?0.1:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}); M.post[kind]=m; return m; }

/* ---------------- montagem: peças de caixa/cilindro no espaço do objeto ---------------- */
const _lcA=new THREE.Matrix4(), _lcB=new THREE.Matrix4(), _lcQ=new THREE.Quaternion(), _lcE=new THREE.Euler(0,0,0,'YXZ'), _lcV=new THREE.Vector3(), _lcS=new THREE.Vector3();
/* cada tipo devolve peças [geo, mat, x,y,z (no espaço do objeto: z = para a frente), sx,sy,sz, cor, ry, rx, rz] */
const SVLK_B={
  banco:(it)=>{ const L=it.L, W=0x5a3820, P=[]; P.push(['box','wood',0,0.45,0.02,L,0.06,0.44,W]); P.push(['box','wood',0,0.76,-0.19,L,0.5,0.05,W]); P.push(['box','wood',0,0.2,0.16,L-0.12,0.04,0.06,0x4a2c18]);
    for(const s of [-1,1]) P.push(['box','wood',s*(L/2-0.03),0.47,0,0.07,0.94,0.5,0x4a2c18]); if(L>3) P.push(['box','wood',0,0.22,0,0.06,0.44,0.4,0x4a2c18]); return P; },
  altar:()=>[['box','paint',0,0.5,0,2.2,1.0,0.9,0xcfc6b2],['box','paint',0,1.02,0,2.36,0.04,1.02,0xf2eee4],['box','paint',0,0.7,0.52,0.5,0.62,0.02,0x8a1a18],['box','paint',0,0.08,0,2.6,0.16,1.3,0xb8ae98]],
  cruz:()=>[['box','wood',0,2.05,0,0.16,2.3,0.1,0x3a2414],['box','wood',0,2.6,0,1.1,0.15,0.1,0x3a2414],['box','metal',0,2.6,0.055,0.18,0.18,0.02,0xc8a040]],
  pulpito:()=>[['box','wood',0,0.5,0,0.62,1.0,0.46,0x4a2c18],['box','wood',0,1.06,0.02,0.7,0.06,0.52,0x5a3820,0,-0.35],['box','paint',0,0.04,0,0.8,0.08,0.6,0x3a2414]],
  velas:(it)=>{ const P=[], n=it.n||5; for(let i=0;i<n;i++){ const a=i*2.4+it.s, r=0.08+0.1*(i%3), h=0.08+((i*37+it.s*13)%10)/40; P.push(['cyl','paint',Math.cos(a)*r,h/2,Math.sin(a)*r,0.045,h,0.045,0xeee4c8]); P.push(['sph','glow',Math.cos(a)*r,h+0.025,Math.sin(a)*r,0.03,0.05,0.03,0xffc860]); } return P; },
  tapete:(it)=>[['box','paint',0,0.008,0,it.w,0.012,it.L,0x6a1a16],['box','paint',0,0.009,0,it.w-0.18,0.012,it.L-0.18,0x8a2a20]],
  estrado:(it)=>[['box','wood',0,0.06,0,it.w,0.12,it.L,0x4a2e1a]],
  colchao:(it)=>[['box','paint',0,0.07,0,0.9,0.14,1.9,0x8a8270],['box','paint',0.05,0.16,0.25,0.86,0.05,1.1,it.c||0x3a4a5a,0.12],['box','paint',0,0.17,-0.72,0.5,0.1,0.3,0xd0c8b4]],
  balcao:(it)=>{ const L=it.L, c=it.c||0x6a5a48, P=[['box','paint',0,0.5,0,L,1.0,0.6,c],['box','paint',0,1.025,0.02,L+0.06,0.05,0.68,it.t||0x2a2622],['box','paint',0,0.06,0.31,L,0.12,0.02,0x1a1612]];
    if(it.pc) P.push(['box','paint',L*0.25,1.2,0,0.42,0.3,0.06,0x1a1c1e,0.3],['box','paint',L*0.25,1.06,-0.05,0.3,0.03,0.2,0x2a2c2e]); return P; },
  grade:(it)=>{ const L=it.L, P=[], g=it.g; P.push(['box','metal',0,2.42,0,L,0.08,0.08,0x3a3e42],['box','metal',0,0.04,0,L,0.08,0.08,0x3a3e42],['box','metal',0,1.2,0,L,0.05,0.05,0x3a3e42]);
    for(let x=-L/2+0.06;x<L/2;x+=0.14){ if(g!=null&&x>g-0.45&&x<g+0.45) continue; P.push(['cyl','metal',x,1.23,0,0.035,2.38,0.035,0x4a4e52]); }
    if(g!=null){ const a=it.op?-1.2:0, cx=g-0.45, P2=[]; for(let i=0;i<7;i++){ const d=0.07+i*0.13; P.push(['cyl','metal',cx+Math.cos(a)*d,1.23,Math.sin(-a)*d,0.035,2.3,0.035,0x4a4e52]); }
      P.push(['box','metal',cx+Math.cos(a)*0.45,2.36,Math.sin(-a)*0.45,0.9,0.06,0.06,0x3a3e42,a],['box','metal',cx+Math.cos(a)*0.45,0.1,Math.sin(-a)*0.45,0.9,0.06,0.06,0x3a3e42,a]); }
    return P; },
  parede_cela:(it)=>[['box','paint',0,1.25,0,0.2,2.5,it.L,0x8a8a84]],
  vaso:()=>[['box','paint',0,0.22,0.05,0.4,0.44,0.52,0xd8d8d2],['box','paint',0,0.6,-0.22,0.42,0.38,0.16,0xd8d8d2],['box','paint',0,0.46,0.05,0.42,0.04,0.5,0xe8e8e2]],
  leito:(it)=>{ const P=[['box','metal',0,0.55,0,0.95,0.08,2.0,0xc8ccd0],['box','paint',0,0.66,0.04,0.88,0.14,1.86,it.c||0xdde6ea],['box','paint',0,0.78,-0.7,0.6,0.1,0.34,0xf2f2ee],['box','metal',0,0.85,-1.0,0.95,0.6,0.05,0xb8bcc0],['box','metal',0,0.75,1.0,0.95,0.36,0.05,0xb8bcc0]];
    for(const sx of [-0.42,0.42]) for(const sz of [-0.92,0.92]) P.push(['cyl','metal',sx,0.27,sz,0.04,0.54,0.04,0x9a9ea2]); if(it.bl) P.push(['box','paint',0.1,0.74,0.25,0.5,0.01,0.6,0x6a0e0c]); if(it.lc) P.push(['box','paint',0.02,0.74,0.4,0.92,0.04,0.9,0xb0c4cc,0.04]); return P; },
  soro:(it)=>[['cyl','metal',0,0.9,0,0.025,1.8,0.025,0xb0b4b8],['box','metal',0,0.03,0,0.5,0.03,0.05,0x8a8e92],['box','metal',0,0.03,0,0.05,0.03,0.5,0x8a8e92],['box','metal',0,1.78,0,0.36,0.02,0.02,0xb0b4b8],['box','paint',0.15,1.6,0,0.12,0.2,0.04,it.bl?0x8a1a14:0xd8e8e0]],
  cortina:(it)=>[['box','paint',0,1.15,0,0.02,1.7,it.L,0x8ab0a4],['cyl','metal',0,2.05,0,0.02,it.L+0.1,0.02,0x9a9ea2,0,Math.PI/2]],
  maca:(it)=>{ const P=[['box','metal',0,0.62,0,0.62,0.06,1.9,0xb8bcc0],['box','paint',0,0.68,0,0.58,0.08,1.8,0xd8dcd8]]; for(const sx of [-0.27,0.27]) for(const sz of [-0.85,0.85]) P.push(['cyl','metal',sx,0.31,sz,0.03,0.6,0.03,0x8a8e92]); return P; },
  armario:(it)=>{ const P=[], n=it.n||3, c=it.c||0x5a6a78; for(let i=0;i<n;i++){ const x=(i-(n-1)/2)*0.52; P.push(['box','metal',x,0.95,0,0.5,1.9,0.5,c],['box','paint',x,1.6,0.252,0.3,0.12,0.01,0x1a1e22],['box','paint',x+0.17,1.0,0.255,0.04,0.12,0.02,0xb0b4b8]);
      if(it.op===i) P.push(['box','metal',x-0.25+0.22*Math.cos(1.1),0.95,0.25+0.22*Math.sin(1.1),0.44,1.86,0.02,c,-1.1]); } return P; },
  caminhao:(it)=>{ const R0=it.c||0xb01e18, P=[['box','paint',0,1.2,-0.2,2.36,1.6,5.0,R0],['box','paint',0,1.15,3.0,2.3,1.7,1.5,R0],['box','paint',0,1.55,3.62,2.2,0.7,0.3,0x141a20],['box','paint',0,0.48,0.2,2.4,0.3,7.3,0x2a2a2a],
      ['box','paint',0,0.52,3.82,2.3,0.22,0.14,0xc8c8c0],['box','paint',0,2.12,3.0,1.4,0.1,0.22,0xd82a1e],['box','glow',-0.5,2.14,3.0,0.3,0.08,0.18,0xff3a2a],['box','glow',0.5,2.14,3.0,0.3,0.08,0.18,0xf0f0ff],
      ['box','paint',0,1.0,-0.2,2.38,0.12,5.02,0xe8e0c8],['box','metal',0,2.1,-0.4,1.2,0.08,5.6,0xb8bcc0],['box','metal',-0.55,2.2,-0.4,0.06,0.14,5.6,0xb8bcc0],['box','metal',0.55,2.2,-0.4,0.06,0.14,5.6,0xb8bcc0]];
    for(let z=-3;z<2.4;z+=0.5) P.push(['box','metal',0,2.2,z,1.1,0.04,0.05,0xa8acb0]); for(const sx of [-1.12,1.12]) for(const sz of [-2.2,-1.0,2.9]) P.push(['cyl','paint',sx,0.48,sz,0.96,0.34,0.96,0x161616,0,0,Math.PI/2]);
    for(const sx of [-1.19,1.19]) P.push(['box','paint',sx,1.5,3.1,0.02,0.6,1.0,0x1a2026],['box','paint',sx,1.2,0.6,0.02,0.9,1.5,0x8a1410],['cyl','paint',sx*0.98,1.0,-1.6,0.6,0.25,0.6,0xc82a1e,0,0,Math.PI/2]); return P; },
  ambulancia:()=>{ const P=[['box','paint',0,1.35,-0.6,2.2,2.0,3.8,0xeeeee8],['box','paint',0,1.05,1.9,2.1,1.4,1.4,0xeeeee8],['box','paint',0,1.45,2.55,2.0,0.6,0.2,0x141a20],['box','paint',0,0.45,0.4,2.24,0.3,5.9,0x2a2a2a],
      ['box','paint',0,1.05,-0.6,2.22,0.22,3.82,0xc82a1e],['box','paint',0,2.38,1.6,1.2,0.1,0.22,0xd82a1e],['box','glow',0,2.4,1.6,0.6,0.08,0.18,0xff4a3a]];
    for(const sx of [-1.06,1.06]) for(const sz of [-1.6,1.9]) P.push(['cyl','paint',sx,0.42,sz,0.84,0.3,0.84,0x161616,0,0,Math.PI/2]); for(const sx of [-1.11,1.11]) P.push(['box','paint',sx,1.7,-0.6,0.02,0.5,0.5,0xc82a1e],['box','paint',sx,1.7,-0.6,0.02,0.16,0.5,0xeeeee8]); return P; },
  mangueira:()=>[['cyl','paint',0,1.25,0.2,0.7,0.3,0.7,0xb01e18,0,Math.PI/2],['cyl','paint',0,1.25,0.2,0.3,0.32,0.3,0x8a8e92,0,Math.PI/2],['box','metal',0,1.25,0.02,0.12,0.9,0.04,0x6a6e72],['box','metal',0.2,0.86,0.3,0.06,0.06,0.25,0xb8a040]],
  capacetes:(it)=>{ const P=[['box','wood',0,1.55,0.06,1.6,0.05,0.14,0x4a3a2a]]; for(let i=0;i<4;i++){ if((it.s+i)%5===4) continue; const x=-0.6+i*0.4; P.push(['sph','paint',x,1.72,0.14,0.32,0.22,0.36,i%2?0xd8b020:0x2a2a2a],['box','paint',x,1.62,0.14,0.36,0.03,0.42,i%2?0xc8a018:0x222222],['box','paint',x,0.95,0.12,0.42,0.9,0.18,0x3a3a2e]); } return P; },
  carteira:(it)=>{ const P=[['box','wood',0,0.72,0.12,0.62,0.04,0.46,0xa8865a],['box','metal',0,0.36,0.12,0.04,0.7,0.04,0x4a5258],['box','metal',0,0.03,0.12,0.4,0.03,0.38,0x4a5258],
      ['box','wood',0,0.44,-0.38,0.4,0.04,0.38,0xa8865a],['box','wood',0,0.68,-0.56,0.4,0.3,0.03,0xa8865a],['box','metal',0,0.22,-0.38,0.36,0.44,0.03,0x4a5258]]; if(it.b) P.push(['box','paint',0.1,0.75,0.12,0.22,0.03,0.3,it.b]); return P; },
  lousa:(it)=>[['box','paint',0,1.5,0,it.L,1.2,0.04,0x1e3a2a],['box','wood',0,1.5,-0.01,it.L+0.12,1.32,0.03,0x6a4a2a],['box','wood',0,0.88,0.05,it.L,0.04,0.1,0x6a4a2a],['box','paint',-it.L*0.2,1.75,0.025,it.L*0.35,0.01,0.01,0xe0e0d8],['box','paint',-it.L*0.25,1.6,0.025,it.L*0.25,0.01,0.01,0xe0e0d8],['box','paint',it.L*0.15,1.4,0.025,it.L*0.3,0.01,0.01,0xe0e0d8]],
  gondola:(it)=>{ const L=it.L, P=[['box','metal',0,0.08,0,L,0.16,1.0,0x8a9096],['box','metal',0,0.95,0,L,1.7,0.06,0xa8aeb4],['box','metal',0,1.82,0,L,0.06,1.0,0x8a9096]];
    for(const y of [0.5,0.95,1.4]) P.push(['box','metal',0,y,0,L,0.03,1.0,0xb8bcc0]); const R=svRng(it.s>>>0), cols=[0xc8402a,0x2a6ac8,0xe8c040,0x3a9a4a,0xe8e0d0,0x8a3a8a,0xd87a2a];
    for(const y of [0.18,0.53,0.98,1.43]) for(const sd of [-1,1]){ let x=-L/2+0.1; while(x<L/2-0.15){ const w=0.12+R()*0.18; if(R()<it.e){ x+=w+0.04; continue; } const h=0.14+R()*0.24; P.push(['box','paint',x+w/2,y+h/2,sd*(0.22+R()*0.1),w,h,0.16+R()*0.1,cols[Math.floor(R()*cols.length)]]); x+=w+0.03; } } return P; },
  caixa_reg:()=>[['box','paint',0,0.45,0,0.8,0.9,1.8,0x4a5258],['box','paint',0,0.92,0.2,0.62,0.04,1.3,0x1a1a1a],['box','paint',0.1,1.05,-0.62,0.36,0.22,0.36,0x2a2c2e],['box','paint',0.1,1.25,-0.6,0.3,0.22,0.04,0x3a6a8a,0,-0.3],['box','metal',-0.5,0.5,0,0.04,1.0,1.6,0x8a8e92]],
  carrinho:()=>[['box','net',0,0.68,0,0.54,0.42,0.86,0xc8ccd0],['box','metal',0,0.47,0,0.56,0.03,0.88,0x9a9ea2],['box','metal',0,0.95,-0.5,0.52,0.04,0.04,0xc82a1e],['cyl','metal',0,0.22,0,0.03,0.44,0.03,0x9a9ea2],['box','metal',0,0.06,0,0.5,0.03,0.8,0x9a9ea2],
    ['cyl','paint',-0.22,0.05,-0.34,0.08,0.04,0.08,0x1a1a1a,0,0,Math.PI/2],['cyl','paint',0.22,0.05,-0.34,0.08,0.04,0.08,0x1a1a1a,0,0,Math.PI/2],['cyl','paint',-0.22,0.05,0.34,0.08,0.04,0.08,0x1a1a1a,0,0,Math.PI/2],['cyl','paint',0.22,0.05,0.34,0.08,0.04,0.08,0x1a1a1a,0,0,Math.PI/2]],
  produtos:(it)=>{ const R=svRng(it.s>>>0), P=[], cols=[0xc8402a,0x2a6ac8,0xe8c040,0x3a9a4a,0xe8e0d0,0x8a3a8a,0xf0f0f0]; for(let i=0;i<(it.n||8);i++){ const w=0.08+R()*0.16, h=0.06+R()*0.2;
      P.push([R()<0.3?'cyl':'box','paint',(R()-0.5)*it.r,w/2,(R()-0.5)*it.r,w,h,0.08+R()*0.12,it.white?0xf0f0ec:cols[Math.floor(R()*cols.length)],R()*6,0,Math.PI/2]); } return P; },
  freezer:()=>[['box','paint',0,0.42,0,2.0,0.84,0.86,0xe8ecec],['box','glass',0,0.86,0,1.92,0.04,0.78,0xffffff],['box','paint',0,0.06,0.44,2.0,0.12,0.02,0x2a2a2a],['box','paint',-0.6,0.72,0,0.5,0.12,0.6,0x3a7ac8],['box','paint',0.3,0.7,0.1,0.6,0.1,0.5,0xd8d8d0]],
  palete:(it)=>{ const P=[['box','wood',0,0.07,0,1.2,0.14,1.0,0x9a7a52]]; const R=svRng(it.s>>>0); const n=1+Math.floor(R()*3); for(let i=0;i<n;i++) for(const [a,c] of [[-0.3,-0.25],[0.3,-0.25],[-0.3,0.25],[0.3,0.25]]){ if(R()<0.2) continue; P.push(['box','paint',a,0.14+0.2+i*0.4,c,0.56,0.4,0.46,R()<0.5?0xa07a4a:0x8a6a40,(R()-0.5)*0.2]); } return P; },
  vitrine:(it)=>{ const L=it.L, P=[['box','wood',0,0.4,0,L,0.8,0.6,0x3a2a1e],['box','glass',0,1.0,0,L-0.04,0.4,0.56,0xffffff],['box','metal',0,1.21,0,L,0.02,0.6,0x8a8e92],['box','paint',0,0.81,0,L-0.08,0.02,0.52,0x6a1a16]];
    for(let x=-L/2+0.4;x<L/2-0.2;x+=0.55) P.push(['box','paint',x,0.84,0,0.32,0.04,0.12,0x1a1a1a,0.3],['box','paint',x+0.08,0.86,0.06,0.06,0.04,0.1,0x2a2a2a,0.3]); return P; },
  painel_armas:(it)=>{ const P=[['box','paint',0,1.5,0,it.L,1.3,0.04,0x3a3228]]; for(let i=0;i<Math.floor(it.L/0.45);i++){ if((it.s+i)%4===3) continue; const x=-it.L/2+0.3+i*0.45;
      P.push(['box','paint',x,1.5,0.05,0.07,1.05,0.05,0x1a1816,0,0,0.15],['box','wood',x-0.06,1.12,0.05,0.09,0.32,0.06,0x5a3a20,0,0,0.15],['box','metal',x+0.02,1.62,0.08,0.04,0.12,0.04,0x2a2a2a]); } return P; },
  caixas:(it)=>{ const R=svRng(it.s>>>0), P=[]; let y=0; for(let i=0;i<(it.n||3);i++){ const w=0.45+R()*0.3, h=0.3+R()*0.25; P.push(['box','paint',(R()-0.5)*0.12,y+h/2,(R()-0.5)*0.12,w,h,w*0.8,R()<0.5?0xa07a4a:0x5a6040,(R()-0.5)*0.5]); y+=h; } return P; },
  cadeiras_espera:(it)=>{ const n=it.n||4, P=[['box','metal',0,0.36,0,n*0.56,0.05,0.08,0x5a5e62]]; for(let i=0;i<n;i++){ const x=(i-(n-1)/2)*0.56; if((it.s+i)%6===5) continue; P.push(['box','paint',x,0.44,0.02,0.5,0.05,0.46,it.c||0x2a4a7a],['box','paint',x,0.72,-0.2,0.5,0.5,0.05,it.c||0x2a4a7a,0,-0.12]); }
    for(const s of [-1,1]) P.push(['box','metal',s*(n*0.56/2-0.15),0.18,0,0.05,0.36,0.4,0x5a5e62]); return P; },
  mural:(it)=>[['box','wood',0,1.6,0,it.L,1.0,0.03,0x8a6a4a],['box','wood',0,1.6,-0.005,it.L+0.08,1.08,0.02,0x4a3424]],
  quadro_med:()=>[['box','paint',0,1.2,0,0.6,0.8,0.3,0xe8e8e0],['box','paint',0,1.2,0.155,0.5,0.7,0.01,0xc8201a]],
  mesa_simples:(it)=>[['box','wood',0,0.74,0,it.L||1.4,0.05,it.D||0.8,0x6a4a2e],...[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,c])=>['box','wood',a*((it.L||1.4)/2-0.06),0.36,c*((it.D||0.8)/2-0.06),0.06,0.72,0.06,0x5a3a22])],
  cadeira_rodas:()=>[['box','paint',0,0.5,0,0.46,0.06,0.44,0x2a3a4a],['box','paint',0,0.8,-0.22,0.46,0.56,0.04,0x2a3a4a],['cyl','metal',-0.28,0.32,-0.05,0.62,0.03,0.62,0x9a9ea2,0,0,Math.PI/2],['cyl','metal',0.28,0.32,-0.05,0.62,0.03,0.62,0x9a9ea2,0,0,Math.PI/2],
    ['cyl','paint',-0.2,0.07,0.28,0.14,0.04,0.14,0x1a1a1a,0,0,Math.PI/2],['cyl','paint',0.2,0.07,0.28,0.14,0.04,0.14,0x1a1a1a,0,0,Math.PI/2],['box','metal',0,1.02,-0.3,0.5,0.03,0.03,0x9a9ea2]],
  banco_simples:(it)=>[['box','wood',0,0.44,0,it.L,0.05,0.34,0x7a5a3a],['box','metal',-it.L/2+0.15,0.22,0,0.05,0.44,0.3,0x4a5258],['box','metal',it.L/2-0.15,0.22,0,0.05,0.44,0.3,0x4a5258]],
  bandeja:(it)=>[['box','paint',0,0.775,0,0.4,0.02,0.3,it.c||0xc8a040],['cyl','paint',0.05,0.8,0,0.14,0.04,0.14,0xe8e8e0]],
  cone:()=>[['box','paint',0,0.02,0,0.36,0.04,0.36,0xe85a1a],['cyl','paint',0,0.3,0,0.22,0.52,0.22,0xe85a1a],['cyl','paint',0,0.32,0,0.19,0.08,0.19,0xf0f0e8]],
  rolo:(it)=>[['cyl','paint',0,0.1,0,0.7,0.2,0.7,it.c||0xc8a030],['cyl','paint',0,0.1,0,0.3,0.21,0.3,0x2a2a2a]],
  latas:(it)=>{ const R=svRng(it.s>>>0), P=[]; for(let i=0;i<(it.n||5);i++){ const tip=R()<0.4; P.push(['cyl','metal',(R()-0.5)*0.6,tip?0.04:0.06,(R()-0.5)*0.6,0.08,0.12,0.08,[0xc8a040,0xa8acb0,0xc83a2a][i%3],R()*6,0,tip?Math.PI/2:0]); } return P; }
};
function svLcBuild(g,items){ const M=svLcMats(), by=new Map(), push=(geo,mat,m,col)=>{ const key=geo+'|'+mat; let a=by.get(key); if(!a) by.set(key,a={geo,mat,ms:[],cs:[]}); a.ms.push(m); a.cs.push(col); };
  for(const it of items){ const f=SVLK_B[it.k]; if(!f) continue; let parts; try{ parts=f(it); }catch(e){ continue; }
    _lcE.set(it.rx||0,it.ry||0,it.rz||0); _lcQ.setFromEuler(_lcE); _lcA.compose(_lcV.set(it.x,it.y||0,it.z),_lcQ,_lcS.set(1,1,1));
    for(const p of parts){ const [geo,mat,x,y,z,sx,sy,sz,col,ry,rx,rz]=p; _lcE.set(rx||0,ry||0,rz||0); _lcQ.setFromEuler(_lcE); _lcB.compose(_lcV.set(x,y,z),_lcQ,_lcS.set(sx,sy,sz));
      const m=new THREE.Matrix4().multiplyMatrices(_lcA,_lcB); push(geo,mat,m,col); } }
  const _c=new THREE.Color();
  for(const a of by.values()){ const im=new THREE.InstancedMesh(M[a.geo],M[a.mat],a.ms.length); a.ms.forEach((m,i)=>{ im.setMatrixAt(i,m); im.setColorAt(i,_c.setHex(a.cs[i]==null?0xffffff:a.cs[i])); });
    im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.castShadow=a.mat!=='glow'&&a.mat!=='glass'&&a.mat!=='hgl'; im.receiveShadow=a.mat!=='glow'; im.frustumCulled=false; im.matrixAutoUpdate=false; im.updateMatrix(); g.add(im); }
  /* cartazes e pichações (plano encostado na parede) */
  const posts=new Map(); for(const it of items){ if(it.k!=='cartaz') continue; let a=posts.get(it.p); if(!a) posts.set(it.p,a=[]); a.push([it.x,it.y,it.z,it.w,it.h,1,it.ry]); }
  if(posts.size){ if(!SVLC.plane){ SVLC.plane=new THREE.PlaneGeometry(1,1); } for(const [p,list] of posts) svInst(SVLC.plane,svLcPoster(p),list,g); } }

/* ---------------- onde pôr: plantas por tipo ---------------- */
function svLcPlace(){ SVLC.byChunk=new Map(); SVLC.boxes=new Map(); SVLC.n=0; if(!SV.bld) return 0;
  const W=SV.CW, H=SV.CH, id=(u,v)=>v*W+u, wx=u=>(u+SV.OX)*S+S/2, wz=v=>v*S+S/2, ST=S-0.15-S/2;   /* do meio da célula livre até a face da parede: S/2 + (S-WT)/2 */
  const FACE=S/2+(S-SV.WT)/2;
  for(const b of SV.bld){ if(!b.lay||!b.zones) continue;
    const R=svRng((SV.seed*977+b.n*7919+13)>>>0), ri=(a,c)=>a+Math.floor(R()*(c-a+1)), pick=a=>a[Math.floor(R()*a.length)];
    const isWall=(u,v)=>u>=0&&v>=0&&u<W&&v<H&&SV.SK[id(u,v)]===SVS.wall, isWW=(u,v)=>u>=0&&v>=0&&u<W&&v<H&&(SV.SK[id(u,v)]===SVS.wall||SV.SK[id(u,v)]===SVS.win);
    const free=(u,v)=>u>=0&&v>=0&&u<W&&v<H&&SV.SK[id(u,v)]===SVS.none&&SV.BI[id(u,v)]===b.n;
    /* faixas que ficam livres: porta (e 3 células para dentro) e passagens nas divisórias */
    const lanes=[]; for(let u=b.x0;u<=b.x1;u++) if(free(u,b.z0)) lanes.push([wx(u)-0.75,wx(u)+0.75,wz(b.z0)-1,wz(b.z0)+S*3.6]);
    for(let v=b.z0+1;v<b.z1;v++) for(let u=b.x0+1;u<b.x1;u++){ if(!free(u,v)) continue; if(isWW(u-1,v)&&isWW(u+1,v)) lanes.push([wx(u)-0.7,wx(u)+0.7,wz(v)-S*1.6,wz(v)+S*1.6]); if(isWW(u,v-1)&&isWW(u,v+1)) lanes.push([wx(u)-S*1.6,wx(u)+S*1.6,wz(v)-0.7,wz(v)+0.7]); }
    /* recipientes do 84 (o móvel desenhado) */
    const conts=SVC.list.filter(c=>c.b===b.n).map(c=>{ const T=SVLT[c.type], w=(T&&T.m?T.m[0]:1)/2+0.12, d=(T&&T.m?T.m[2]:0.6)/2+0.12, rot=Math.abs(Math.sin(c.ry||0))>0.5; return rot?[c.x-d,c.x+d,c.z-w,c.z+w]:[c.x-w,c.x+w,c.z-d,c.z+d]; });
    const occ=[]; const hit=(a,l)=>a[0]<l[1]&&a[1]>l[0]&&a[2]<l[3]&&a[3]>l[2];
    const foot=(x,z,hw,hd,ry)=>{ const c=Math.abs(Math.cos(ry||0)), s=Math.abs(Math.sin(ry||0)); const ex=hw*c+hd*s, ez=hw*s+hd*c; return [x-ex,x+ex,z-ez,z+ez]; };
    const out=[];
    /* it: objeto; fp: [meia largura, meia profundidade] (no espaço do objeto); col: tem colisão; keep: pode ficar nas faixas (tapete, cartaz) */
    const put=(it,fp,col,keep)=>{ if(fp){ const f=foot(it.x,it.z,fp[0],fp[1],it.ry); if(!keep&&(lanes.some(l=>hit(f,l))||conts.some(l=>hit(f,l))||occ.some(l=>hit(f,l)))) return null; occ.push(f); if(col) it.cb=f; } out.push(it); return it; };
    const ph=(m,x,z,ry,h,col,extra,fp)=>{ if(!svPhOk(m)) return null; const it=Object.assign({ph:m,m,x,z,ry,h},extra||{}); if(fp===undefined){ try{ const f=svPhFit(m), s=it.w&&it.d?null:h/f.size.y; fp=s?[f.size.x*s/2,f.size.z*s/2]:[it.w/2,it.d/2]; }catch(e){ fp=[0.4,0.4]; } } return put(it,fp,col); };
    const fx95=(kind,x,z)=>out.push({fx:kind,x,z,ry:R()*6.28,s:0.8+R()*1.4,k:Math.floor(R()*5)});
    /* limites do cômodo no mundo (da face de uma parede à da outra) */
    const zb=z=>({X0:wx(z.x0)-FACE,X1:wx(z.x1)+FACE,Z0:wz(z.z0)-FACE,Z1:wz(z.z1)+FACE});
    /* pontos de parede (sem janela) de um cômodo: {x,z (na face), nx,nz (para dentro), ry} */
    const wallSpots=z=>{ const L=[]; const add=(u,v,a,c)=>{ if(!free(u,v)||!isWall(u+a,v+c)) return; L.push({x:wx(u)+a*FACE,z:wz(v)+c*FACE,nx:-a,nz:-c,ry:Math.atan2(-a,-c),u,v}); };
      for(let u=z.x0;u<=z.x1;u++){ add(u,z.z0,0,-1); add(u,z.z1,0,1); } for(let v=z.z0;v<=z.z1;v++){ add(z.x0,v,-1,0); add(z.x1,v,1,0); } for(let i=L.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [L[i],L[j]]=[L[j],L[i]]; } return L; };
    const onWall=(z,k,depth,fp,col,extra)=>{ for(const s of wallSpots(z)){ const it=Object.assign({k,x:s.x+s.nx*(depth/2+0.02),z:s.z+s.nz*(depth/2+0.02),ry:s.ry},extra||{}); if(put(it,fp,col)) return it; } return null; };
    const onWallPh=(z,m,h,depth,col,extra)=>{ if(!svPhOk(m)) return null; for(const s of wallSpots(z)){ const it=ph(m,s.x+s.nx*(depth/2+0.04),s.z+s.nz*(depth/2+0.04),s.ry,h,col,extra); if(it) return it; } return null; };
    const poster=(z,p,n,y)=>{ let k=0; for(const s of wallSpots(z)){ if(k>=n) break; if(occ.some(f=>f[4]==='p'&&Math.hypot((f[0]+f[1])/2-s.x,(f[2]+f[3])/2-s.z)<2.2)) continue; const pk=typeof p==='function'?p():p, big=pk.startsWith('pich');
        out.push({k:'cartaz',p:pk,x:s.x+s.nx*0.03,y:y||(big?1.55:1.5),z:s.z+s.nz*0.03,ry:s.ry,w:big?2.0:0.5,h:big?2.5:0.62}); const f=[s.x-0.5,s.x+0.5,s.z-0.5,s.z+0.5]; f[4]='p'; occ.push(f); k++; } };
    const mural=(z,ps)=>{ const m=onWall(z,'mural',0.04,[0.95,0.1],0,{L:1.8}); if(!m) return; const tx=Math.cos(m.ry), tz=-Math.sin(m.ry), nx=Math.sin(m.ry), nz=Math.cos(m.ry);
      ps.forEach((p,i)=>out.push({k:'cartaz',p,x:m.x+tx*(i-1)*0.58+nx*0.035,y:1.62+(i%2?0.06:-0.04),z:m.z+tz*(i-1)*0.58+nz*0.035,ry:m.ry,w:0.48,h:0.6})); };
    const clutter=(z,pBlood,pPaper)=>{ for(let v=z.z0;v<=z.z1;v++) for(let u=z.x0;u<=z.x1;u++){ if(!free(u,v)) continue; if(R()<pBlood) fx95('sangue',wx(u)+(R()-0.5)*1.4,wz(v)+(R()-0.5)*1.4); if(R()<pPaper) fx95('papel',wx(u)+(R()-0.5)*1.6,wz(v)+(R()-0.5)*1.6); } };
    const lights=(z,m,step,y,h)=>{ if(!svPhOk(m)) return; const B=zb(z); for(let x=B.X0+step/2;x<B.X1;x+=step) for(let zz=B.Z0+step/2;zz<B.Z1;zz+=step){ if(R()<0.12) continue; const brk=R()<0.15, fl=m==='mounted_fluorescent_lights'; out.push(Object.assign({ph:m,m,x,z:zz,y:brk?y-(fl?0.55:0.25):y,ry:fl?(z.x1-z.x0>z.z1-z.z0?0:Math.PI/2):R()*6,h,rz:brk?(fl?0.45:0.2):0},fl?{w:1.25,d:0.32}:{})); } };
    const cx=wx(Math.floor((b.x0+b.x1)/2)), Zone=t=>b.zones.filter(z=>z.t===t);
    let dsum=0, dn=0; for(let u=b.x0;u<=b.x1;u++) if(free(u,b.z0)){ dsum+=wx(u); dn++; } const dcx=dn?dsum/dn:cx;
    /* grade de coisas no meio de um cômodo grande, deixando o caminho da porta livre */
    const grid=(z,sx,sz,mx,mz,f,keep)=>{ const B=zb(z); for(let zz=B.Z0+mz;zz<=B.Z1-mz;zz+=sz) for(let x=B.X0+mx;x<=B.X1-mx;x+=sx){ if(!keep&&Math.abs(x-dcx)<1.8) continue; f(x,zz); } };
    const T=b.type;
    if(T==='igreja'){ const N=Zone('nave')[0], sac=Zone('sacristia')[0], B=zb(N), sx=wx(b.x1-4)-SV.WT/2, sz=wz(b.z1-4)-SV.WT/2;
      /* altar no fundo, no meio do corredor */
      const az=B.Z1-1.7; out.push({k:'estrado',x:cx,z:B.Z1-1.75,w:Math.min(8,(sx-B.X0)-0.6),L:3.5});
      put({k:'altar',x:cx,z:az,ry:Math.PI},[1.3,0.65],1,1); put({k:'cruz',x:cx,z:B.Z1-0.06,ry:Math.PI},null,0,1);
      put({k:'velas',x:cx-0.7,y:1.04,z:az,s:1,n:4},null,0,1); put({k:'velas',x:cx+0.7,y:1.04,z:az,s:5,n:3},null,0,1);
      for(const s of [-1,1]) put({k:'velas',x:cx+s*1.9,z:B.Z1-0.8,s:s+3,n:9},null,0,1);
      ph('brass_candleholders',cx,az+0.1,0,0.45,0,{y:1.04},null); put({k:'pulpito',x:cx-2.7,z:B.Z1-3.1,ry:Math.PI+0.3},[0.4,0.35],1,1);
      /* tapete do corredor da porta até o altar */
      if((B.Z1-3.4)-(B.Z0+2.2)>2) out.push({k:'tapete',x:cx,z:(B.Z0+2.2+B.Z1-3.4)/2,w:1.5,L:(B.Z1-3.4)-(B.Z0+2.2)});
      if(svPhOk('Chandelier_01')) for(const f of [0.32,0.66]) out.push({ph:'Chandelier_01',m:'Chandelier_01',x:cx,z:B.Z0+(B.Z1-B.Z0)*f,y:WH-1.05,ry:0,h:1.0});
      /* bancos: dois blocos, cada um dividido em bancos de até 4,6 m; algumas fileiras mexidas */
      for(let z=B.Z0+3.3;z<B.Z1-4.2;z+=1.15){ for(const side of [-1,1]){ const a=side<0?B.X0+1.3:cx+1.05, c=side<0?cx-1.05:(z>sz-0.4?sx-0.6:B.X1-1.3); const span=c-a; if(span<1.2) continue;
          const n=Math.ceil(span/5.4), L=(span-(n-1)*0.9)/n; for(let i=0;i<n;i++){ const x=a+L/2+i*(L+0.9), mess=R(); const it={k:'banco',x:x+(mess<0.15?(R()-0.5)*0.5:0),z:z+(mess<0.15?(R()-0.5)*0.4:0),ry:mess<0.15?(R()-0.5)*0.5:0,L};
            if(mess>0.95){ it.rx=-Math.PI/2; it.y=0.2; it.z+=0.35; } put(it,[L/2,0.3],1); } } }
      /* sacristia */
      if(sac){ onWallPh(sac,'wooden_bookshelf_worn',1.9,0.42,1); const B2=zb(sac); ph('WoodenTable_01',(B2.X0+B2.X1)/2,(B2.Z0+B2.Z1)/2,R()*0.4,0.78,1); ph('WoodenChair_01',(B2.X0+B2.X1)/2+0.8,(B2.Z0+B2.Z1)/2,-Math.PI/2,0.95,0); ph('hv_books',(B2.X0+B2.X1)/2-0.2,(B2.Z0+B2.Z1)/2,R()*6,0.2,0,{y:0.78},null); onWallPh(sac,'GothicCabinet_01',1.9,0.6,1); }
      /* acampamento de sobreviventes num canto */
      if(R()<0.55){ const x0=B.X0+1.0, z0=B.Z1-1.4; for(let i=0;i<3;i++) put({k:'colchao',x:x0+0.55+i*1.05,z:z0-0.4,ry:(R()-0.5)*0.3,c:pick([0x3a4a5a,0x5a3a2a,0x3a5a3a])},[0.5,1.0],0,1); ph('Lantern_01',x0+3.4,z0-1.0,0,0.32,0); put({k:'latas',x:x0+3.3,z:z0-0.1,s:ri(1,99),n:6},null,0,1); put({k:'velas',x:x0+3.6,z:z0-0.4,s:7,n:5},null,0,1); }
      poster(N,()=>pick(['pich1','pich3','pich6']),1); clutter(N,0.04,0.06); }
    else if(T==='delegacia'){ const RC=Zone('recepcao')[0], OF=Zone('escritorio')[0], CE=Zone('celas')[0];
      if(RC){ const B=zb(RC); const L=Math.min(5,B.X1-(cx+1.4)-1.2); if(L>1.5) put({k:'balcao',x:cx+1.4+L/2,z:B.Z0+3.4,ry:0,L,c:0x4a5a6a,pc:1},[L/2,0.35],1);
        ph('metal_office_desk',cx+1.4+L/2,B.Z0+5.0,Math.PI,0.78,1); ph('WoodenChair_01',cx+1.4+L/2,B.Z0+4.3,Math.PI,0.95,0);
        put({k:'cadeiras_espera',x:B.X0+0.45,z:B.Z0+3.6,ry:Math.PI/2,n:5,c:0x3a3e44,s:ri(0,9)},[1.4,0.3],1); mural(RC,['procurado','evac','procurado']);
        grid(RC,3.0,2.8,2.6,6.6,(x,z)=>{ if(R()<0.25) return; const r=(R()-0.5)*0.4; if(!ph('metal_office_desk',x,z,r+(R()<0.5?0:Math.PI),0.78,1)) return; ph('WoodenChair_01',x+(R()-0.5)*0.3,z+0.8,Math.PI+(R()-0.5)*0.8,0.95,0); if(R()<0.5) ph('hv_binder',x,z,R()*6,0.3,0,{y:0.78},null); });
        lights(RC,'mounted_fluorescent_lights',5.2,WH-0.12,0.1); clutter(RC,0.03,0.12); }
      if(OF){ for(let i=0;i<2;i++){ const B=zb(OF), x=B.X0+1.6+i*2.6, z=(B.Z0+B.Z1)/2+(i?1:-1)*0.6; if(x>B.X1-1) break; ph('metal_office_desk',x,z,Math.PI*(i%2),0.78,1); ph('WoodenChair_01',x,z+(i%2?-0.75:0.75),i%2?0:Math.PI,0.95,0); ph('hv_binder',x+0.2,z,R()*6,0.3,0,{y:0.78},null); }
        onWallPh(OF,'GothicCabinet_01',1.9,0.6,1); ph('hv_pistol',zb(OF).X0+1.5,(zb(OF).Z0+zb(OF).Z1)/2-0.6,R()*6,0.12,0,{y:0.79},null); ph('ammo_box',zb(OF).X1-0.6,zb(OF).Z1-0.6,R()*6,0.3,0); clutter(OF,0.03,0.18); }
      if(CE){ const B=zb(CE), bz=B.Z1-3.3, cw=3.2, n=Math.max(1,Math.floor((B.X1-B.X0-0.4)/cw)), x0=B.X1-n*cw;
        for(let i=0;i<n;i++){ const a=x0+i*cw, m=a+cw/2, op=R()<0.4, g=0.2+R()*0.3;
          put({k:'grade',x:m,z:bz,ry:0,L:cw-0.2,g:(g-0.5)*cw*0.6,op},null,0,1); const gx=m+(g-0.5)*cw*0.6; if(!op){ SVLC_box(m,bz,cw,0.12); } else { SVLC_box(a+((gx-0.45)-a)/2,bz,(gx-0.45)-a,0.12); SVLC_box((gx+0.45)+(a+cw-(gx+0.45))/2,bz,a+cw-(gx+0.45),0.12); }
          if(i>0||a-B.X0>0.3) { put({k:'parede_cela',x:a,z:(bz+B.Z1)/2,L:B.Z1-bz},null,0,1); SVLC_box(a,(bz+B.Z1)/2,0.2,B.Z1-bz); }
          if(svPhOk('old_bed_frame')) out.push({ph:'old_bed_frame',m:'old_bed_frame',x:a+0.75,z:B.Z1-1.3,ry:0,h:0.8});
          put({k:'vaso',x:a+cw-0.45,z:B.Z1-0.4,ry:Math.PI},null,0,1); if(R()<0.6) fx95('sangue',m+(R()-0.5),B.Z1-1.5); }
        if(x0-B.X0>1.4){ put({k:'armario',x:B.X0+0.3,z:B.Z0+1.6,ry:Math.PI/2,n:3,c:0x4a5560,op:ri(-1,2)},[0.8,0.3],1); }
        lights(CE,'mounted_fluorescent_lights',5.4,WH-0.12,0.1); poster(CE,'pich4',1); clutter(CE,0.06,0.1); } }
    else if(T==='bombeiros'){ const GA=Zone('garagem')[0], DO=Zone('dormitorio')[0], CO=Zone('cozinha')[0];
      if(GA){ const B=zb(GA); const tl=B.X0+1.6, len=Math.min(7.6,B.Z1-B.Z0-0.8);
        if(len>6.4){ put({k:'caminhao',x:tl,z:B.Z0+0.4+3.7,ry:Math.PI},[1.25,3.75],1); }
        if(B.X1-(cx+S*1.6)>3.4&&R()<0.65) put({k:'ambulancia',x:B.X1-1.6,z:B.Z0+0.4+3.0,ry:Math.PI},[1.15,3.0],1);
        for(let i=0;i<2;i++) onWall(GA,'mangueira',0.5,[0.45,0.3],0); onWall(GA,'capacetes',0.3,[0.85,0.2],0,{s:ri(0,9)}); onWall(GA,'armario',0.5,[0.8,0.3],1,{n:3,c:0x8a2a22,op:ri(-1,2)});
        for(let i=0;i<3;i++){ const s=wallSpots(GA)[0]; if(s) ph(pick(['propane_tank','metal_jerrycan','old_tyre']),s.x+s.nx*0.45,s.z+s.nz*0.45,R()*6,0.55,0); }
        grid(GA,3.4,3.0,5.0,2.4,(x,z)=>{ const q=R(); if(q<0.3) put({k:'cone',x,z,ry:R()*6,rz:R()<0.3?Math.PI/2:0,y:0},null,0,1); else if(q<0.55) put({k:'rolo',x,z,c:pick([0xc8a030,0xb02a1e,0xd8d8d0])},[0.36,0.36],0); else if(q<0.7) ph('propane_tank',x,z,R()*6,0.9,1); else if(q<0.8) put({k:'maca',x,z,ry:R()*6},[0.35,1.0],1); });
        lights(GA,'caged_hanging_light',4.6,WH-0.5,0.45); poster(GA,'evac',1); clutter(GA,0.02,0.05); }
      if(DO){ for(let i=0;i<4;i++) onWallPh(DO,'old_bed_frame',0.8,1.9,1); onWall(DO,'armario',0.5,[0.8,0.3],1,{n:3,c:0x5a6a78,op:ri(-1,2)}); const B=zb(DO); put({k:'colchao',x:(B.X0+B.X1)/2,z:(B.Z0+B.Z1)/2,ry:R()*0.6},[0.5,1.0],0); clutter(DO,0.05,0.08); }
      if(CO){ const B=zb(CO), x=(B.X0+B.X1)/2, z=(B.Z0+B.Z1)/2; put({k:'mesa_simples',x,z,ry:0,L:2.2,D:0.9},[1.15,0.5],1);
        for(const s of [-0.7,0.7]) for(const sd of [-1,1]) ph('WoodenChair_01',x+s,z+sd*0.75,sd>0?Math.PI:0+(R()-0.5)*0.4,0.95,0); ph('hv_bottles',x+0.3,z,R()*6,0.28,0,{y:0.77},null);
        const bc=onWall(CO,'balcao',0.6,[1.1,0.35],1,{L:2.2,c:0x6a6258}); if(bc) ph('hv_microwave',bc.x,bc.z,bc.ry+Math.PI,0.3,0,{y:1.05},null); clutter(CO,0.03,0.06); } }
    else if(T==='hospital'){ const RC=Zone('recepcao')[0], CO=Zone('corredor')[0];
      if(RC){ const B=zb(RC); const L=Math.min(4.4,B.X1-(cx+2)-1.4); if(L>1.5) put({k:'balcao',x:cx+2.4+L/2,z:B.Z0+3.8,ry:0,L,c:0xe8e8e0,t:0x8aa4b0,pc:1},[L/2,0.35],1);
        for(let r=0;r<3;r++) put({k:'cadeiras_espera',x:B.X0+2.6,z:B.Z0+3.0+r*1.3,ry:0,n:5,c:0x3a6a8a,s:ri(0,9)},[1.45,0.3],1);
        { const tp=R()<0.5; put({k:'maca',x:cx-2.4,z:B.Z1-1.4,ry:0.7+R(),rz:tp?Math.PI/2:0,y:tp?0.32:0},[0.35,1.0],1); } poster(RC,()=>pick(['cruz','pich2','evac']),3);
        grid(RC,4.2,3.4,4.4,8.2,(x,z)=>{ const q=R(); if(q<0.45){ put({k:'leito',x,z,ry:Math.PI/2*(R()<0.5?1:-1)+(R()-0.5)*0.3,bl:R()<0.5,lc:1,c:0xdde6ea},[1.0,0.5],1)&&R()<0.7&&put({k:'soro',x:x+0.7,z:z-0.7,bl:R()<0.4},null,0,1); }
          else if(q<0.6) put({k:'cadeira_rodas',x,z,ry:R()*6.28},[0.4,0.4],1); else if(q<0.8) put({k:'caixas',x,z,s:ri(1,1e6),n:ri(2,4)},[0.45,0.4],1); else if(q<0.9) put({k:'cortina',x,z,ry:R()*3,L:1.9},null,0,1); }); lights(RC,'mounted_fluorescent_lights',5.2,WH-0.12,0.1); clutter(RC,0.1,0.12); }
      for(const E of Zone('enfermaria')){ const B=zb(E); for(const sd of [-1,1]){ const xw=sd<0?B.X0:B.X1; for(let z=B.Z0+1.4;z<B.Z1-1.1;z+=2.4){ const x=xw-sd*1.05;
            const bl=R()<0.35; if(!put({k:'leito',x,z,ry:sd<0?Math.PI/2:-Math.PI/2,bl,lc:R()<0.6,c:pick([0xdde6ea,0xc8d8c8,0xe8e0d0])},[1.0,0.5],1)) continue;
            if(R()<0.7) put({k:'soro',x:x+sd*0.2,z:z+0.75,bl},null,0,1); if(R()<0.6) put({k:'cortina',x:x-sd*0.15,z:z+1.2,ry:Math.PI/2,L:1.9},null,0,1); } }
        onWall(E,'quadro_med',0.3,[0.3,0.15],0); clutter(E,0.14,0.08); lights(E,'mounted_fluorescent_lights',5.2,WH-0.12,0.1);
        if(svPhOk('industrial_microscope')&&R()<0.5){ const s=wallSpots(E)[0]; if(s){ const t=put({k:'mesa_simples',x:s.x+s.nx*0.45,z:s.z+s.nz*0.45,ry:s.ry,L:1.4,D:0.7},[0.7,0.36],1); if(t){ ph('industrial_microscope',t.x,t.z,t.ry,0.4,0,{y:0.77},null); ph('chemistry_set',t.x+0.4,t.z,t.ry,0.3,0,{y:0.77},null); } } } }
      if(CO){ const B=zb(CO); put({k:'maca',x:(B.X0+B.X1)/2+0.3,z:(B.Z0+B.Z1)/2,ry:0.2,rz:Math.PI/2,y:0.32},null,0,1); put({k:'soro',x:B.X0+0.4,z:B.Z1-1.0,rz:1.4,y:0.27,bl:1},null,0,1); clutter(CO,0.25,0.1); } }
    else if(T==='escola'){ const PA=Zone('patio')[0];
      if(PA){ for(let i=0;i<4;i++) onWall(PA,'armario',0.5,[1.3,0.3],1,{n:5,c:pick([0x3a6ab0,0xc84a2a,0x3a8a4a]),op:ri(-1,4)}); mural(PA,['escola','evac','escola']);
        grid(PA,4.4,2.9,3.6,4.4,(x,z)=>{ if(R()<0.2) return; const t=put({k:'mesa_simples',x,z,ry:0,L:2.6,D:0.8},[1.35,0.45],1); if(!t) return; for(const sd of [-1,1]){ const tip=R()<0.12; put({k:'banco_simples',x:x+(R()-0.5)*0.2,z:z+sd*0.72,ry:(R()-0.5)*0.15,rx:tip?sd*Math.PI/2:0,y:tip?0.17:0,L:2.4},null,0,1); }
          for(let i=0;i<3;i++) if(R()<0.4) put({k:'bandeja',x:x+(R()-0.5)*2,z:z+(R()-0.5)*0.4,ry:R()*0.6,c:pick([0xc8a040,0x3a8ad8,0xd84a3a])},null,0,1); }); poster(PA,()=>pick(['pich4','pich6']),1);
        ph('GothicCabinet_01',zb(PA).X1-0.4,zb(PA).Z0+1.2,-Math.PI/2,1.9,1); lights(PA,'mounted_fluorescent_lights',5.4,WH-0.12,0.1); clutter(PA,0.03,0.2); }
      for(const C of Zone('sala')){ const B=zb(C), w=B.X1-B.X0; { let bx=null, bd=1e9; for(let u=C.x0;u<C.x1;u++) if(isWall(u,C.z1+1)&&isWall(u+1,C.z1+1)){ const xx=(wx(u)+wx(u+1))/2, dd=Math.abs(xx-(B.X0+B.X1)/2); if(dd<bd){ bd=dd; bx=xx; } }
          if(bx!=null) put({k:'lousa',x:bx,z:B.Z1-0.03,ry:Math.PI,L:3.0},null,0,1); }
        ph('metal_office_desk',(B.X0+B.X1)/2+0.6,B.Z1-1.6,Math.PI,0.78,1); ph('WoodenChair_01',(B.X0+B.X1)/2+0.6,B.Z1-0.95,Math.PI,0.95,0); ph('hv_books',(B.X0+B.X1)/2+0.3,B.Z1-1.6,R()*6,0.2,0,{y:0.78},null);
        const nc=Math.max(1,Math.floor((w-1.4)/1.35)), x0=(B.X0+B.X1)/2-(nc-1)*1.35/2;
        for(let z=B.Z0+2.4;z<B.Z1-3.0;z+=1.3) for(let i=0;i<nc;i++){ const m=R(); const it={k:'carteira',x:x0+i*1.35+(m<0.25?(R()-0.5)*0.4:0),z:z+(m<0.25?(R()-0.5)*0.4:0),ry:(m<0.25?(R()-0.5)*0.9:0),b:R()<0.3?pick([0xc84a2a,0x3a6ab0,0xe8c040]):0};
          if(m>0.93){ it.rx=Math.PI/2; it.y=0.35; } put(it,[0.33,0.5],1); }
        poster(C,()=>pick(['escola','pich6']),1); clutter(C,0.03,0.3); lights(C,'mounted_fluorescent_lights',5.2,WH-0.12,0.1); } }
    else if(T==='mercado'){ const LJ=Zone('loja')[0], ES=Zone('estoque')[0];
      if(LJ){ const B=zb(LJ), dx0=cx-1.6, dx1=cx+S+1.6;   /* porta de 2 células: corredor do meio livre */
        for(const s of [-1,1]){ const x=s<0?dx0-1.4:dx1+1.4; put({k:'caixa_reg',x,z:B.Z0+3.0,ry:s<0?0:Math.PI},[0.45,0.95],1); }
        for(let x=B.X0+2.8;x<B.X1-2.2;x+=3.1){ if(x>dx0-0.8&&x<dx1+0.8) continue; for(let z=B.Z0+6.0;z<B.Z1-1.8;){ const L=Math.min(7.5,B.Z1-1.8-z); if(L<2) break;
            put({k:'gondola',x,z:z+L/2,ry:Math.PI/2,L,s:ri(1,1e6),e:0.25+R()*0.5},[L/2,0.55],1);
            if(R()<0.5) put({k:'produtos',x:x+(R()<0.5?-1:1)*1.1,z:z+R()*L,s:ri(1,1e6),n:ri(4,12),r:1.4},null,0,1); z+=L+1.8; } }
        for(let i=0;i<3;i++) onWall(LJ,'freezer',0.86,[1.0,0.45],1);
        for(let i=0;i<4;i++){ const tip=R()<0.45; put({k:'carrinho',x:B.X0+1.2+R()*(B.X1-B.X0-2.4),z:B.Z0+1.4+R()*3.4,ry:R()*6.28,rz:tip?Math.PI/2:0,y:tip?0.3:0},[0.35,0.5],0); }
        poster(LJ,()=>pick(['pich5','pich2','evac']),2); lights(LJ,'mounted_fluorescent_lights',5.2,WH-0.12,0.1); clutter(LJ,0.03,0.08); }
      if(ES){ const B=zb(ES); for(let x=B.X0+1.0;x<B.X1-1.0;x+=1.6){ if(R()<0.3) continue; put({k:'palete',x,z:B.Z1-0.7,s:ri(1,1e6)},[0.62,0.52],1); }
        ph('hand_truck',B.X0+2,B.Z0+0.9,R()*6,1.2,0); ph('Barrel_01',B.X1-0.6,B.Z0+0.7,0,1.0,1); lights(ES,'caged_hanging_light',4.4,WH-0.5,0.45); clutter(ES,0.02,0.04); } }
    else if(T==='farmacia'||T==='armas'){ const LJ=Zone('loja')[0], ES=Zone('estoque')[0], arm=T==='armas';
      if(LJ){ const B=zb(LJ), gapX=wx(b.x1-3), L=Math.max(1.5,(gapX-1.4)-(B.X0+0.4));
        if(arm){ put({k:'vitrine',x:B.X0+0.4+L/2,z:B.Z1-1.9,ry:Math.PI,L},[L/2,0.35],1); put({k:'vitrine',x:B.X0+0.75,z:B.Z1-1.9-2.2,ry:Math.PI/2,L:2.6},[1.3,0.35],1);
          grid(LJ,4.0,3.2,2.8,3.4,(x,z)=>{ if(z>B.Z1-4.4) return; const q=R(); if(q<0.5) put({k:'vitrine',x,z,ry:R()<0.5?0:Math.PI/2,L:2.2},[1.1,0.35],1); else if(q<0.8) put({k:'caixas',x,z,s:ri(1,1e6),n:ri(1,3)},[0.45,0.4],1); });
          for(let i=0;i<3;i++) onWall(LJ,'painel_armas',0.06,[1.4,0.12],0,{L:2.8,s:ri(0,9)}); poster(LJ,'alvo',3); for(let i=0;i<3;i++){ const s=wallSpots(LJ)[0]; if(s) ph('ammo_box',s.x+s.nx*0.4,s.z+s.nz*0.4,R()*6,0.3,0); } }
        else { put({k:'balcao',x:B.X0+0.4+L/2,z:B.Z1-1.9,ry:Math.PI,L,c:0xe8ece4,t:0x2a8a4a,pc:1},[L/2,0.35],1);
          grid(LJ,4.2,2.6,2.4,3.2,(x,z)=>{ if(z>B.Z1-4.2) return; put({k:'gondola',x,z,ry:0,L:3.0,s:ri(1,1e6),e:0.3+R()*0.5},[1.5,0.55],1); });
          for(let i=0;i<3;i++) put({k:'produtos',x:B.X0+1+R()*(B.X1-B.X0-2),z:B.Z0+1.5+R()*(B.Z1-B.Z0-4),s:ri(1,1e6),n:ri(5,12),r:1.2,white:1},null,0,1); poster(LJ,()=>pick(['farm','pich5']),2); }
        lights(LJ,'mounted_fluorescent_lights',5.2,WH-0.12,0.1); clutter(LJ,0.04,0.1); }
      if(ES){ const B=zb(ES); for(let i=0;i<3;i++) onWallPh(ES,'steel_frame_shelves_01',1.9,0.5,1); for(let i=0;i<3;i++) put({k:'caixas',x:B.X0+1+R()*(B.X1-B.X0-2),z:B.Z0+0.8+R()*(B.Z1-B.Z0-1.6),s:ri(1,1e6),n:ri(1,3)},[0.4,0.35],1);
        if(arm) ph('ammo_box',(B.X0+B.X1)/2,B.Z1-0.6,R()*6,0.3,0); lights(ES,'caged_hanging_light',4.2,WH-0.5,0.45); } }
    /* guarda por pedaço */
    for(const it of out){ const u=Math.floor(it.x/S)-SV.OX, v=Math.floor(it.z/S), k=svCK(u,v);
      if(it.fx||it.ph){ let a=SVDC.byChunk.get(k); if(!a) SVDC.byChunk.set(k,a=[]); if(it.ph){ const o=Object.assign({},it); delete o.ph; if(it.cb) o.box=1; delete o.cb; a.push(o); } else a.push(it); continue; }
      let a=SVLC.byChunk.get(k); if(!a) SVLC.byChunk.set(k,a=[]); a.push(it); if(it.cb){ let bx=SVLC.boxes.get(k); if(!bx) SVLC.boxes.set(k,bx=[]); bx.push(it.cb); } SVLC.n++; }
    for(const bx of SVLC._pend||[]){ const u=Math.floor(((bx[0]+bx[1])/2)/S)-SV.OX, v=Math.floor(((bx[2]+bx[3])/2)/S), k=svCK(u,v); let a=SVLC.boxes.get(k); if(!a) SVLC.boxes.set(k,a=[]); a.push(bx); } SVLC._pend=[]; }
  return SVLC.n; }
/* caixa de colisão solta (grades, paredes das celas) */
function SVLC_box(x,z,w,d){ (SVLC._pend=SVLC._pend||[]).push([x-w/2,x+w/2,z-d/2,z+d/2]); }
{ const sp=svcPlace; svcPlace=function(){ const r=sp.apply(this,arguments); try{ SVLC._pend=[]; svLcPlace(); }catch(e){ console.warn('[Bunker] sobrevivência: locais especiais',e); } return r; }; }
/* desenho junto com os móveis do pedaço */
{ const mc=svcMeshChunk; svcMeshChunk=function(g,ci,cj){ const r=mc.apply(this,arguments); try{ const L=SVLC.byChunk.get(ci+','+cj); if(L&&L.length&&SVLC.on) svLcBuild(g,L); }catch(e){ console.warn('[Bunker] locais especiais: desenho',e); } return r; }; }
/* colisão perto do jogador */
v9On('frame',dt=>{ const clear=()=>{ for(const b of SVLC.mine){ const i=propBoxes.indexOf(b); if(i>=0) propBoxes.splice(i,1); } SVLC.mine=[]; };
  if(CUR!=='surv'){ if(SVLC.mine.length) clear(); return; } SVLC.t-=dt||0.016; if(SVLC.t>0) return; SVLC.t=0.4; clear(); if(!SVLC.on||typeof SVUP!=='undefined'&&SVUP.on) return;
  const ci=Math.floor((Math.floor(P.pos.x/S)-SV.OX)/SV.CK), cj=Math.floor(Math.floor(P.pos.z/S)/SV.CK);
  for(let a=-1;a<=1;a++) for(let c=-1;c<=1;c++){ const L=SVLC.boxes.get((ci+a)+','+(cj+c)); if(!L) continue;
    for(const f of L){ if(Math.abs((f[0]+f[1])/2-P.pos.x)>16||Math.abs((f[2]+f[3])/2-P.pos.z)>16) continue; const b={x0:f[0],x1:f[1],z0:f[2],z1:f[3],on:true}; propBoxes.push(b); SVLC.mine.push(b); } } });
CMDS.sv_locais={d:'sv_locais [tipo] · vai até um local especial e conta o que tem dentro (igreja, delegacia, bombeiros, hospital, escola, mercado, farmacia, armas)',f:a=>{ const t=a&&a[0]; const b=t?SV.bld.find(q=>q.type===t):null;
  if(t&&!b){ cprint('não tem: '+t,'err'); return; } if(b){ const u=Math.floor((b.x0+b.x1)/2), v=b.z0-1; P.pos.x=(u+SV.OX)*S+S/2; P.pos.z=v*S+S/2; P.yaw=Math.PI; }
  cprint('objetos montados: '+SVLC.n+' · caixas: '+[...SVLC.boxes.values()].reduce((s,a)=>s+a.length,0)); }};
