/* ================= v9 · SOBREVIVÊNCIA · CASAS NOVAS AMBIENTADAS (B5) =================
   · 6 plantas de casa com cômodos que fazem sentido (81 chama svHousePlan no fim do houseRooms, com sorteio próprio da casa:
     os sorteios da cidade continuam iguais). Tradicional (sala|cozinha, corredor, 2 quartos e banheiro), corredor central
     (o corredor sai da porta e os quartos abrem nele), integrada (sala, copa e cozinha num salão só com balcão; os sobrados usam
     esta, que deixa lugar para a escada do AA), com área de serviço (lavanderia e despensa no fundo), com copa (arco largo entre
     sala e copa, cozinha atrás) e com suíte (banheiro dentro do quarto do casal e banheiro social no fim do corredor)
   · cada casa tem um "jeito" (normal, família, idosos, saqueada, barricada, acumulador, chacina) que muda lixo, sangue, móveis
     tombados, tábuas nas janelas, pichações e quantos mortos tem
   · móveis montados em peças (o mesmo desenho por instâncias do AO): pia com armários e azulejo, fogão, geladeira (às vezes
     aberta com comida podre), balcão americano, mesa com cadeiras, cristaleira, sofá, rack com TV, estante, mesa de centro,
     abajur, planta seca, camas, criados-mudos, guarda-roupa, cômoda, baú de brinquedos, berço, escrivaninha com computador,
     cadeira de escritório, vaso, pia com espelho, banheira ou box, máquina de lavar, tanque, armário de limpeza, varal,
     despensa, aparador, cortinas, tábuas nas janelas, desenhos de criança, bilhetes, calendário, lixo, roupas e cacos
   · corpos em vários estágios (recente, inchado, escuro, esqueleto), deitados, sentados na parede, na cama ou enrolados em
     lençol, com mancha embaixo, moscas e zumbido perto. Dá para revistar (recipiente 'cadaver')
   · móveis novos que guardam coisas são recipientes do 84 (pia, fogão, criado-mudo, escrivaninha, máquina de lavar, armário
     de limpeza, lixo da casa, caixa de papelão, baú, cristaleira, despensa); nada nas faixas das portas e passagens, nem na
     escada do sobrado, nem no lugar onde o jogador pode nascer. Construir (93) não deixa pôr peça em cima de móvel grande
   · casa que desaba (AU): os móveis daqui voam em pedaços do tamanho e da cor certos e o que tinha dentro vai para o entulho
   · machado e ferramentas quebram objetos: móveis das casas, lixeiras, caçambas, tambores, galões, botijão (explode), cadeiras,
     mesas, móveis dos locais especiais e postes (o poste tomba, esmaga zumbi e fica deitado). Sai madeira, sucata, pano e o que
     tinha dentro. Salva (d.hob), passa no cooperativo ('svhs') e volta numa campanha nova
   · console: sv_casas [modelo|jeito] vai até uma casa e conta os cômodos; sv_destruir dá o machado e mostra o alvo */
const SVHS={on:true,gone:new Set(),hp:new Map(),rm:[],grp:new Map(),byChunk:new Map(),corpses:[],poles:[],fall:[],quiet:false,n:0,hintT:0,buzzT:0,fly:null,flyK:[],stat:{}};
const SVHS_PN={tradicional:'Tradicional',corredor:'Corredor central',integrada:'Integrada',servico:'Com área de serviço',copa:'Com copa',suite:'Com suíte'};
/* jeitos da casa: lixo, sangue, revirada, tábuas, pichação, mortos [mín,máx], estágio dos corpos [recente,inchado,escuro,esqueleto] */
const SVHS_TH={
  normal:{n:'Abandonada',w:3,trash:0.35,blood:0.15,wreck:0.25,boards:0,pich:0.1,dead:[0,1],st:[1,2,2,1]},
  familia:{n:'Família',w:2,trash:0.3,blood:0.2,wreck:0.2,boards:0,pich:0.15,dead:[0,2],st:[1,2,2,1],kids:1},
  idosos:{n:'Casal de idosos',w:1.4,trash:0.25,blood:0.1,wreck:0.1,boards:0,pich:0,dead:[1,2],st:[0,1,3,2],old:1},
  saqueada:{n:'Saqueada',w:2.4,trash:0.8,blood:0.3,wreck:0.85,boards:0,pich:0.35,dead:[0,1],st:[1,2,2,1],loot:1},
  barricada:{n:'Barricada',w:1,trash:0.5,blood:0.35,wreck:0.3,boards:0.85,pich:0.7,dead:[1,2],st:[1,2,2,1],surv:1},
  acumulador:{n:'Acumulador',w:0.7,trash:1.6,blood:0.1,wreck:0.4,boards:0.2,pich:0.1,dead:[0,1],st:[0,1,2,3],hoard:1},
  chacina:{n:'Chacina',w:0.6,trash:0.5,blood:1.4,wreck:0.7,boards:0.15,pich:0.5,dead:[2,4],st:[2,3,1,0]}
};

/* ---------------- móveis que guardam coisas ---------------- */
Object.assign(SVLT,{
  pia_coz:{n:'Armário da pia',m:[1.0,0.86,0.58,0x8a6a48],r:[0,3],t:1.4,L:[['pano',2,1,2],['fita',1],['lata_vazia',2],['garrafa_vazia',1.5],['vasilha',2],['trapos',1.5],['oleo_coz',0.8],['lixo',1],['agua_suja',0.6]]},
  fogao:{n:'Fogão',m:[0.6,0.88,0.6,0xe6e6e0],r:[0,2],t:1.2,L:[['vasilha',3],['comida_estragada',2],['oleo_coz',1],['lata_vazia',1]]},
  criado:{n:'Criado-mudo',m:[0.46,0.56,0.4,0x6a4a30],r:[0,2],t:1,L:[['pilhas',2.5],['analgesico',2],['bandagem',1],['chocolate',1],['jornal',1],['m:p9',0.4,3,8],['gazua',0.2],['lamparina',0.15]]},
  escrivaninha:{n:'Escrivaninha',m:[1.2,0.76,0.6,0x7a5a3a],r:[0,3],t:1.5,L:[['jornal',3],['pilhas',2],['fita',1.5],['mapa',0.5],['lixo',1.5],['m_escolar',0.3],['analgesico',0.6],['chocolate',0.8]]},
  maquina_lavar:{n:'Máquina de lavar',m:[0.6,0.86,0.6,0xe8e8e4],r:[0,2],t:1.2,L:[['trapos',3,1,3],['pano',2,1,2],['sapato',1]]},
  armario_lav:{n:'Armário de limpeza',m:[0.56,1.8,0.45,0xd8d4c8],r:[0,3],t:1.4,L:[['pano',2.5,1,2],['fita',1.5],['garrafa_vazia',2],['molas',0.8],['pregos',1,2,6],['trapos',1.5],['agua_suja',0.5],['martelo',0.12]]},
  lixeira_casa:{n:'Lixo da casa',m:[0.36,0.5,0.36,0x5a6a5a],r:[0,3],t:0.8,L:[['lixo',4,1,2],['lata_vazia',3],['comida_estragada',2],['garrafa_vazia',2],['jornal',1.5],['trapos',0.8]]},
  caixa_papelao:{n:'Caixa de papelão',m:[0.56,0.42,0.46,0xa07a4a],r:[0,3],t:1,L:[['jornal',2],['brinquedo',1.5],['sapato',1.2],['trapos',1.5],['pilhas',1],['fita',0.8],['lata_vazia',1]]},
  bau_brinq:{n:'Baú de brinquedos',m:[0.8,0.5,0.46,0x3a6aa8],r:[0,3],t:1,L:[['brinquedo',4,1,2],['pilhas',1.5],['chocolate',1],['m_escolar',0.6],['biscoito',0.6]]},
  cristaleira:{n:'Cristaleira',m:[1.0,1.8,0.42,0x5a3a22],r:[0,3],t:1.5,L:[['vasilha',3],['garrafa_vazia',2],['cerveja',0.8],['analgesico',0.6],['pilhas',0.8],['jornal',1]]},
  despensa:{n:'Prateleira da despensa',m:[1.0,1.9,0.45,0x8a8e92],model:'steel_frame_shelves_01',r:[1,4],t:1.4,L:[['feijao',3],['sardinha',3],['biscoito',2.5],['oleo_coz',1.2],['agua',1.5],['lata_vazia',1.5],['refri',0.8],['comida_estragada',1.5]]},
  cadaver:{n:'Corpo',m:[0.5,0.25,1.7,0x5a4a3a],r:[0,3],t:1.8,L:[['trapos',2],['bandagem',1.5],['analgesico',1.2],['pilhas',1],['jornal',0.8],['chocolate',0.8],['m:p9',0.6,2,8],['gazua',0.3],['mapa',0.25],['sapato',0.8],['agua',0.6],['w:m1911',0.06]]}
});
for(const k of ['pia_coz','fogao','criado','escrivaninha','maquina_lavar','armario_lav','lixeira_casa','caixa_papelao','bau_brinq','cristaleira','despensa','cadaver']) SVLT[k].L=SVLT[k].L.filter(e=>{ const id=e[0]; return id.startsWith('w:')||id.startsWith('m:')||!!SVIT[id]; });

/* ---------------- plantas (chamado pelo 81 no meio do svGen) ---------------- */
function svHsSob(b,seed){ const w=b.x1-b.x0+1, d=b.z1-b.z0+1; if(w*d<30||Math.min(w,d)<5) return false;
  let h=(b.n*2654435761)^((seed||0)*40503); h=Math.imul(h^(h>>>15),0x2c1b3c6d); h^=h>>>12; return ((h>>>0)%100)<32; }   /* a mesma conta do svSobrado (81), com a semente que está sendo gerada */
function svHousePlan(b,SK,WD,BI,GK,id,seed){ if(!SVHS.on||b.type!=='casa'||!b.door||b.side>1) return false;
  const ix0=b.x0+1, ix1=b.x1-1, iz0=b.z0+1, iz1=b.z1-1, nx=ix1-ix0+1, nz=iz1-iz0+1; if(nx<6||nz<5) return false;
  const R=svRng(((seed>>>0)^Math.imul(b.n+1,0x9E3779B1)^0x5bd1e995)>>>0), ri=(a,c)=>c<a?a:a+Math.floor(R()*(c-a+1));
  const front0=b.side===0, dxr=b.door[0]-ix0, flip=dxr>(nx-1)/2, dx=flip?nx-1-dxr:dxr;
  const AX=x=>flip?ix1-x:ix0+x, AZ=f=>front0?iz0+f:iz1-f;
  /* guarda o que o houseRooms fez (se a planta não couber, volta) */
  const keep=[]; for(let v=iz0;v<=iz1;v++) for(let u=ix0;u<=ix1;u++){ const k=id(u,v); if(BI[k]===b.n) keep.push([k,SK[k],WD[k]]); }
  for(const [k,s] of keep) if(s===SVS.wall) SK[k]=SVS.none;
  const Wc=(x,f,ax)=>{ if(x<0||x>=nx||f<0||f>=nz) return; const k=id(AX(x),AZ(f)); SK[k]=SVS.wall; WD[k]=ax; BI[k]=b.n; GK[k]=SVG.floor; };
  const Hw=(f,x0,x1)=>{ for(let x=x0;x<=x1;x++) Wc(x,f,1); }, Vw=(x,f0,f1)=>{ for(let f=f0;f<=f1;f++) Wc(x,f,2); };
  const O=(x,f)=>{ if(x<0||x>=nx||f<0||f>=nz) return; SK[id(AX(x),AZ(f))]=SVS.none; };
  const rooms=[]; const RM=(t,x0,f0,x1,f1)=>{ if(x1<x0||f1<f0) return; const a=AX(x0), c=AX(x1), p=AZ(f0), q=AZ(f1); rooms.push({t,x0:Math.min(a,c),x1:Math.max(a,c),z0:Math.min(p,q),z1:Math.max(p,q)}); };
  const P={
    tradicional:()=>{ if(nz<6) return false; const Fs=nz>=8?3:2, a=Fs, c=a+1, w2=a+2, b0=a+3, k=dx+2; if(b0>nz-1||k>nx-2) return false;
      Vw(k,0,Fs-1); O(k,ri(0,Fs-1)); Hw(a,0,nx-1); O(dx,a); O(nx-1,a);
      const bn=Math.floor(nx/2); Hw(w2,0,nx-1); Vw(bn-1,b0,nz-1); Vw(bn+1,b0,nz-1); O(ri(0,bn-2),w2); O(bn,w2); O(ri(bn+2,nx-1),w2);
      RM('sala',0,0,k-1,Fs-1); RM('cozinha',k+1,0,nx-1,Fs-1); RM('corredor',0,c,nx-1,c); RM('quarto',0,b0,bn-2,nz-1); RM('banheiro',bn,b0,bn,nz-1); RM('quarto_c',bn+2,b0,nx-1,nz-1); return true; },
    corredor:()=>{ if(nz<6) return false; const h=dx; if(h<2||h>nx-3) return false; const Fs=nz>=8?3:2, k=h+1, b0=Fs+1; if(nz-b0<3) return false;
      Vw(k,0,Fs-1); O(k,ri(0,Fs-1)); Hw(Fs,0,nx-1); O(h,Fs); Vw(h-1,b0,nz-1); Vw(h+1,b0,nz-1);
      Hw(b0+1,h+2,nx-1); O(h+1,b0); O(h+1,ri(b0+2,nz-1)); O(h-1,ri(b0,nz-1));
      RM('sala',0,0,k-1,Fs-1); RM('cozinha',k+1,0,nx-1,Fs-1); RM('corredor',h,b0,h,nz-1); RM('quarto',0,b0,h-2,nz-1); RM('banheiro',h+2,b0,nx-1,b0); RM(R()<0.5?'quarto_c':'escritorio',h+2,b0+2,nx-1,nz-1); return true; },
    integrada:(sob)=>{ const Fs=sob?nz-2:(nz>=7?nz-3:nz-2); if(Fs<3) return false; const b0=Fs+1, bn=Math.floor(nx/2);
      Hw(Fs,0,nx-1); Vw(bn-1,b0,nz-1); Vw(bn+1,b0,nz-1); O(ri(1,Math.max(1,bn-2)),Fs); O(bn,Fs); { const lo=bn+2, hi=Math.max(lo,nx-2); O(ri(lo,hi),Fs); }
      RM('sala',0,0,dx+1,Fs-1); if(Fs>=4){ const m=Math.floor(Fs/2); RM('copa',dx+2,0,nx-1,m-1); RM('cozinha',dx+2,m,nx-1,Fs-1); } else RM('cozinha',dx+2,0,nx-1,Fs-1);
      RM('quarto',0,b0,bn-2,nz-1); RM('banheiro',bn,b0,bn,nz-1); RM('quarto_c',bn+2,b0,nx-1,nz-1); b.hopen=1; return true; },
    servico:()=>{ if(nz<6) return false; const Fs=2, k=dx+2, m=Fs+1, w3=Fs+2, b0=Fs+3, j=dx; if(k>nx-2||b0>nz-1||j<1||j+3>nx-1) return false;
      Vw(k,0,Fs-1); O(k,ri(0,Fs-1)); Hw(Fs,0,nx-1); Vw(j,m,m); Vw(j+2,m,m); O(ri(0,j-1),Fs); O(j+1,Fs); O(ri(j+3,nx-1),Fs);
      Hw(w3,0,nx-1); O(ri(0,j-1),w3); Vw(j,b0,nz-1); O(j,ri(b0,nz-1));
      RM('sala',0,0,k-1,Fs-1); RM('quarto',k+1,0,nx-1,Fs-1); RM('cozinha',0,m,j-1,m); RM('banheiro',j+1,m,j+1,m); RM('escritorio',j+3,m,nx-1,m);
      RM('lavanderia',0,b0,j-1,nz-1); RM('despensa',j+1,b0,nx-1,nz-1); return true; },
    copa:()=>{ if(nz<6) return false; const Fs=nz>=8?3:2, k=dx+2, b0=Fs+1, j=dx; if(k>nx-2||j<1) return false;
      Vw(k,0,nz-1); for(let f=0;f<Fs;f++) O(k,f); Hw(Fs,0,nx-1); O(ri(k+1,nx-1),Fs); Vw(j,b0,nz-1); O(ri(0,j-1),Fs); O(j+1,Fs);
      if(nz-b0>=4){ const lw=nz-2; Hw(lw,k+1,nx-1); O(ri(k+1,nx-1),lw); RM('cozinha',k+1,b0,nx-1,lw-1); RM('lavanderia',k+1,lw+1,nx-1,nz-1); } else RM('cozinha',k+1,b0,nx-1,nz-1);
      RM('sala',0,0,k-1,Fs-1); RM('copa',k+1,0,nx-1,Fs-1); RM('quarto',0,b0,j-1,nz-1); RM('banheiro',j+1,b0,k-1,nz-1); return true; },
    suite:()=>{ if(nz<6) return false; const Fs=2, k=dx+2, c=Fs+1, b0=Fs+3; if(k>nx-2||b0>nz-1) return false; const mm=Math.ceil(nx/2); if(mm<3||mm+1>nx-2) return false;
      Vw(k,0,Fs-1); O(k,ri(0,Fs-1)); Hw(Fs,0,nx-1); O(dx,Fs); Vw(nx-2,c,c); O(nx-2,c);
      Hw(c+1,0,nx-1); Vw(mm,b0,nz-1); Vw(1,b0,nz-1); O(1,ri(b0,nz-1)); O(ri(2,mm-1),c+1); O(ri(mm+1,nx-2),c+1);
      RM('sala',0,0,k-1,Fs-1); RM('cozinha',k+1,0,nx-1,Fs-1); RM('corredor',0,c,nx-3,c); RM('banheiro',nx-1,c,nx-1,c); RM('quarto',2,b0,mm-1,nz-1); RM('banheiro',0,b0,0,nz-1); RM('quarto_c',mm+1,b0,nx-1,nz-1); return true; }
  };
  const sob=svHsSob(b,seed); let order;
  if(sob) order=['integrada']; else { const pool=['tradicional','corredor','integrada','servico','copa','suite'], wt=[1.2,1.2,0.8,1,1,1]; order=[];
    while(pool.length){ let t=R()*wt.reduce((s,x)=>s+x,0), i=0; for(;i<pool.length-1;i++){ t-=wt[i]; if(t<=0) break; } order.push(pool.splice(i,1)[0]); wt.splice(i,1); } order.push('integrada'); }
  let name=null; for(const p of order){ rooms.length=0; b.hopen=0; for(const [k] of keep) if(SK[k]===SVS.wall) SK[k]=SVS.none; if(P[p](sob)){ name=p; break; } }
  if(!name){ for(const [k,s,w] of keep){ SK[k]=s; WD[k]=w; } return false; }
  const tl=Object.keys(SVHS_TH), tw=tl.map(k=>SVHS_TH[k].w); let t=R()*tw.reduce((s,x)=>s+x,0), ti=0; for(;ti<tl.length-1;ti++){ t-=tw[ti]; if(t<=0) break; }
  b.rooms=rooms; b.hplan=name; b.theme=tl[ti]; b.hseed=Math.floor(R()*1e9); return true; }

/* ---------------- peças dos móveis (mesmo formato do AO: [geo, mat, x,y,z, sx,sy,sz, cor, ry, rx, rz], z = frente) ---------------- */
function svHsMats(){ const M=svLcMats(); if(!M.cer){ M.cer=new THREE.MeshPhongMaterial({color:0xffffff,shininess:80,specular:0x5a5a5a}); M.cone=new THREE.CylinderGeometry(0.32,0.5,1,14,1,true); M.wet=new THREE.MeshPhongMaterial({color:0xffffff,shininess:120,specular:0x8a8a8a}); }
  if(!M.hgl){ M.hgl=(M.glass||svMats().glass).clone(); M.hgl.vertexColors=false; }   /* vidro próprio: o do 81 também é usado sem cor por instância e o r128 reaproveita o programa (quebrava o desenho) */ return M; }
function svHsSh(c,k){ const C=svHsSh.C||(svHsSh.C=new THREE.Color()); C.setHex(c); C.multiplyScalar(k); return C.getHex(); }
/* cilindro entre dois pontos (membros dos corpos, pernas de móvel inclinadas) */
function svHsSeg(P,a,b,r,col,mat){ const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2], L=Math.hypot(dx,dy,dz)||0.01; P.push(['cyl',mat||'paint',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,L,r,col,Math.atan2(dx,dz),Math.acos(clamp(dy/L,-1,1)),0]); }
Object.assign(SVLK_B,{
  /* cozinha */
  hs_bancada:(it)=>{ const L=it.L, c=it.c, P=[['box','paint',0,0.46,-0.01,L,0.8,0.56,c],['box','paint',0,0.05,0.02,L-0.02,0.1,0.5,0x1a1612],['box','paint',0,0.885,0,L+0.02,0.05,0.62,it.t]];
    const nd=Math.max(1,Math.round(L/0.5)), dw=L/nd; for(let i=0;i<nd;i++){ const x=-L/2+dw*(i+0.5), x0=-L/2+dw*i; if(i>0) P.push(['box','paint',x0,0.46,0.272,0.012,0.7,0.01,svHsSh(c,0.55)]);
      if(it.op===i){ const a=1.15; P.push(['box','paint',x,0.46,0.265,dw-0.03,0.68,0.01,0x0e0c0a],['box','paint',x0+Math.cos(a)*dw/2,0.46,0.28+Math.sin(a)*dw/2,dw-0.02,0.7,0.02,c,-a]); }
      else P.push(['box','metal',x+(i%2?-1:1)*dw*0.32,0.7,0.285,0.02,0.12,0.02,0xb8bcc0]); }
    P.push(['box','paint',0,0.835,0.272,L,0.008,0.01,svHsSh(c,0.55)]);
    if(it.sk!=null){ const x=it.sk; P.push(['box','metal',x,0.909,0.02,0.64,0.012,0.46,0xa8acb0],['box','paint',x,0.912,0.02,0.52,0.012,0.36,0x2e3234],['cyl','metal',x,1.02,-0.24,0.035,0.24,0.035,0xc0c4c8],['box','metal',x,1.13,-0.17,0.03,0.03,0.16,0xc0c4c8]); }
    if(it.bs){ P.push(['box','paint',0,1.2,-0.302,L,0.6,0.012,it.bs]); for(let y=0.98;y<1.5;y+=0.15) P.push(['box','paint',0,y,-0.295,L,0.006,0.004,svHsSh(it.bs,0.8)]); }
    if(it.up){ const uy=1.82; P.push(['box','paint',0,uy,-0.14,L,0.68,0.34,c]); for(let i=0;i<nd;i++){ const x0=-L/2+dw*i, x=x0+dw/2; if(i>0) P.push(['box','paint',x0,uy,0.032,0.012,0.62,0.01,svHsSh(c,0.55)]);
        if(it.uo===i){ const a=1.3; P.push(['box','paint',x,uy,0.025,dw-0.03,0.62,0.01,0x0e0c0a],['box','paint',x0+Math.cos(a)*dw/2,uy,0.035+Math.sin(a)*dw/2,dw-0.02,0.64,0.02,c,-a]); }
        else P.push(['box','metal',x+(i%2?-1:1)*dw*0.32,uy-0.22,0.045,0.02,0.1,0.02,0xb8bcc0]); } }
    return P; },
  hs_loucas:(it)=>{ const R=svRng(it.s>>>0), P=[]; for(let i=0;i<(it.n||5);i++){ const x=(R()-0.5)*it.r, z=(R()-0.5)*0.3, k=R();
      if(k<0.4){ const n=1+Math.floor(R()*4); for(let j=0;j<n;j++) P.push(['cyl','cer',x,0.012+j*0.022,z,0.24,0.02,0.24,R()<0.7?0xe8e6de:0xc8d8e0]); }
      else if(k<0.6) P.push(['cyl','cer',x,0.05,z,0.08,0.1,0.08,[0xd8d0c0,0x8a3a2a,0x3a5a8a][Math.floor(R()*3)]]);
      else if(k<0.8) P.push(['cyl','metal',x,0.06,z,0.24,0.12,0.24,0x5a5a5a],['box','metal',x+0.2,0.1,z,0.18,0.02,0.03,0x2a2a2a]);
      else P.push(['cyl','paint',x,0.12,z,0.07,0.24,0.07,[0x2a5a2a,0x6a3a1a,0xd8d8d0][Math.floor(R()*3)],0,R()<0.3?Math.PI/2:0]); } return P; },
  hs_fogao:(it)=>{ const c=it.c||0xe6e6e0, P=[['box','paint',0,0.44,0,0.6,0.88,0.6,c],['box','paint',0,0.887,0,0.58,0.012,0.56,0x161616],['box','paint',0,0.42,0.301,0.52,0.42,0.012,0x2a2a28],['box','paint',0,0.44,0.307,0.36,0.22,0.004,0x0a0c0e],
      ['cyl','metal',0,0.69,0.33,0.022,0.46,0.022,0xc0c4c8,0,0,Math.PI/2],['box','paint',0,0.97,-0.28,0.6,0.18,0.04,c],['box','paint',0.1,0.894,0.05,0.22,0.004,0.16,0x3a2a14]];
    for(const [bx,bz] of [[-0.14,-0.13],[0.14,-0.13],[-0.14,0.13],[0.14,0.13]]) P.push(['cyl','metal',bx,0.9,bz,0.13,0.018,0.13,0x2a2a2a],['cyl','metal',bx,0.906,bz,0.06,0.02,0.06,0x4a4a48]);
    for(let i=0;i<4;i++) P.push(['cyl','paint',-0.21+i*0.14,0.81,0.305,0.045,0.03,0.045,0x1a1a1a,0,Math.PI/2]);
    if(it.pan) P.push(['cyl','metal',0.14,0.96,0.13,0.27,0.11,0.27,0x3a3a3a],['box','metal',0.34,0.99,0.13,0.2,0.02,0.035,0x1a1a1a],['cyl','paint',0.14,1.015,0.13,0.23,0.004,0.23,0x4a3a14]);
    return P; },
  hs_geladeira:(it)=>{ const c=it.c||0xe8e8e2, P=[['box','paint',0,0.04,0,0.66,0.08,0.62,0x1a1a1a]];
    if(!it.op){ P.push(['box','paint',0,0.92,-0.03,0.7,1.68,0.6,c],['box','paint',0,1.39,0.275,0.69,0.66,0.05,c],['box','paint',0,0.62,0.275,0.69,1.06,0.05,c],['box','paint',0,1.055,0.302,0.7,0.012,0.01,0x3a3a38],
        ['box','metal',-0.28,1.26,0.32,0.03,0.3,0.03,0xb8bcc0],['box','metal',-0.28,0.86,0.32,0.03,0.42,0.03,0xb8bcc0]);
      const R=svRng(it.s>>>0); for(let i=0;i<3+Math.floor(R()*4);i++){ const k=R(); P.push(['box','paint',0.02+R()*0.24,0.95+R()*0.6,0.302,k<0.5?0.1:0.06,k<0.5?0.13:0.06,0.004,[0xf0ecd8,0xd84a3a,0x3a8ad8,0xe8c040,0x5ab84a][Math.floor(R()*5)],0,0,(R()-0.5)*0.4]); } }
    else { const a=1.75, w=0.7; P.push(['box','paint',-0.34,0.92,-0.03,0.02,1.68,0.6,c],['box','paint',0.34,0.92,-0.03,0.02,1.68,0.6,c],['box','paint',0,1.75,-0.03,0.7,0.02,0.6,c],['box','paint',0,0.09,-0.03,0.7,0.02,0.6,c],
        ['box','paint',0,0.92,-0.32,0.68,1.68,0.02,0xc8ccc8],['box','paint',0,1.05,-0.03,0.66,0.03,0.58,0xd8dcd8]);
      for(const y of [0.42,0.72,1.32,1.55]) P.push(['box','hgl',0,y,-0.04,0.64,0.012,0.54,0xffffff]);
      const R=svRng(it.s>>>0); for(const y of [0.1,0.43,0.73,1.06,1.33]) for(let i=0;i<3;i++){ if(R()<0.35) continue; const x=-0.22+i*0.22+(R()-0.5)*0.06, k=R();
        if(k<0.5) P.push(['box','paint',x,y+0.07,-0.08+(R()-0.5)*0.2,0.14,0.12,0.12,[0x4a5a2a,0x5a4a2a,0x3a3a20,0x6a6a3a][Math.floor(R()*4)]]); else P.push(['cyl','paint',x,y+0.1,-0.1,0.08,0.2,0.08,[0x2a5a2a,0xd8d8d0,0x8a5a2a][Math.floor(R()*3)]]); }
      P.push(['box','paint',0.35-Math.cos(a)*w/2,0.92,0.28+Math.sin(a)*w/2,w,1.66,0.05,c,a],['box','paint',0.35-Math.cos(a)*(w/2)-Math.sin(a)*0.04,0.92,0.28+Math.sin(a)*w/2-Math.cos(a)*0.04,w-0.06,1.6,0.02,0xd0d4d0,a]);
      for(const y of [0.5,0.95,1.45]) P.push(['box','paint',0.35-Math.cos(a)*(w/2)-Math.sin(a)*0.09,y,0.28+Math.sin(a)*w/2-Math.cos(a)*0.09,w-0.1,0.1,0.08,0xc8ccc8,a]); }
    return P; },
  hs_lixeira:(it)=>{ const c=it.c||0x5a6a5a, P=[['cyl','paint',0,0.24,0,0.34,0.48,0.34,c],['cyl','paint',0,0.49,0,0.36,0.03,0.36,svHsSh(c,0.8),0,it.op?-0.9:0],['box','metal',0,0.03,0.17,0.12,0.03,0.08,0x2a2a2a]];
    if(it.full) P.push(['sph','paint',0.02,0.56,0,0.34,0.22,0.3,0x1a1a1c],['sph','paint',-0.32,0.12,0.18,0.32,0.24,0.28,0x22262a]); return P; },
  hs_balcao:(it)=>{ const L=it.L, c=it.c, P=[['box','paint',0,0.5,0,L,1.0,0.5,c],['box','paint',0,1.02,0.06,L+0.06,0.04,0.66,it.t],['box','paint',0,0.06,0.0,L-0.04,0.12,0.46,0x1a1612]];
    for(const s of [-1,1]){ if(it.b&&s>0) continue; const x=s*L*0.25, z=0.62; P.push(['cyl','paint',x,0.72,z,0.34,0.05,0.34,0x2a2a2a],['cyl','metal',x,0.36,z,0.05,0.7,0.05,0xa8acb0],['cyl','metal',x,0.02,z,0.34,0.03,0.34,0x8a8e92]); }
    if(it.b) P.push(['cyl','paint',L*0.25+0.3,0.18,0.7,0.34,0.05,0.34,0x2a2a2a,0,Math.PI/2],['cyl','metal',L*0.25,0.08,0.7,0.05,0.7,0.05,0xa8acb0,0,0,Math.PI/2]); return P; },
  hs_cristaleira:(it)=>{ const c=it.c||0x5a3a22, P=[['box','wood',0,0.45,0,1.0,0.9,0.42,c],['box','wood',0,1.36,-0.03,0.96,0.92,0.36,c],['box','wood',0,1.84,0,1.04,0.06,0.44,svHsSh(c,0.85)],
      ['box','paint',-0.24,0.45,0.212,0.46,0.8,0.01,svHsSh(c,0.8)],['box','paint',0.24,0.45,0.212,0.46,0.8,0.01,svHsSh(c,0.8)],['box','hgl',0,1.36,0.155,0.9,0.86,0.01,0xffffff],['box','paint',0,1.36,-0.2,0.9,0.86,0.01,0x2a1a10],['box','wood',0,1.36,0,0.92,0.02,0.32,c]];
    const R=svRng(it.s>>>0); for(const y of [0.98,1.4]) for(let i=0;i<5;i++){ if(R()<0.3) continue; const x=-0.36+i*0.18; P.push(R()<0.6?['cyl','cer',x,y+0.13,-0.12,0.22,0.24,0.02,0xe8e4da,0,Math.PI/2-0.15]:['cyl','hgl',x,y+0.09,-0.02,0.07,0.16,0.07,0xffffff]); }
    if(it.br) P.push(['box','paint',0.15,1.3,0.162,0.4,0.01,0.004,0xe8eef0,0,0,0.7],['box','paint',0.05,1.5,0.162,0.3,0.01,0.004,0xe8eef0,0,0,-0.5]); return P; },
  /* sala */
  hs_sofa:(it)=>{ const L=it.L||2.0, c=it.c, dk=svHsSh(c,0.78), P=[['box','paint',0,0.22,0.02,L,0.3,0.86,dk],['box','paint',0,0.64,-0.33,L-0.1,0.56,0.2,c,0,-0.1]];
    for(const s of [-1,1]) P.push(['box','paint',s*(L/2-0.1),0.43,0.02,0.2,0.48,0.88,c]); const n=L>1.9?3:2, cw=(L-0.4)/n, R=svRng(it.s>>>0);
    for(let i=0;i<n;i++){ const x=-L/2+0.2+cw*(i+0.5); if(it.mess&&R()<0.3){ P.push(['box','paint',x+(R()-0.5)*0.6,0.07,0.75+R()*0.4,cw-0.04,0.13,0.6,c,R()*2]); continue; } P.push(['box','paint',x,0.44,0.07,cw-0.03,0.14,0.62,c,0,0,(R()-0.5)*0.05]); }
    for(const [a,b2] of [[-1,-1],[1,-1],[-1,1],[1,1]]) P.push(['cyl','paint',a*(L/2-0.12),0.035,b2*0.33,0.06,0.07,0.06,0x1a1410]);
    if(it.torn) P.push(['box','paint',(R()-0.5)*L*0.5,0.515,0.1,0.26,0.01,0.2,0xd8d0b8]); if(it.bl) P.push(['box','paint',(R()-0.5)*L*0.4,0.52,0.08,0.45,0.006,0.38,0x4a0a08]); return P; },
  hs_rack:(it)=>{ const c=it.c||0x4a3424, P=[['box','wood',0,0.25,0,1.4,0.5,0.42,c],['box','paint',-0.35,0.25,0.212,0.6,0.38,0.006,svHsSh(c,0.7)],['box','paint',0.35,0.25,0.212,0.6,0.38,0.006,svHsSh(c,0.7)]];
    if(it.tv==='crt') P.push(['box','paint',0,0.78,-0.02,0.66,0.52,0.48,0x2a2a2c],['box','paint',0,0.79,0.225,0.56,0.42,0.012,0x10161a],['box','paint',0.22,0.58,0.226,0.08,0.03,0.01,0x3a3a3a]);
    else if(it.tv==='flat') P.push(['box','paint',0,0.95,-0.05,1.1,0.64,0.05,0x111214],['box','paint',0,0.95,-0.022,1.04,0.58,0.008,0x0a0e12],['box','paint',0,0.53,-0.05,0.32,0.04,0.2,0x111214],['box','paint',0,0.6,-0.05,0.05,0.14,0.05,0x111214]);
    if(it.tv&&it.cr){ const y=it.tv==='crt'?0.8:0.95, z=it.tv==='crt'?0.233:-0.015; P.push(['box','paint',0.05,y,z,0.4,0.008,0.004,0xd8dcd8,0,0,0.6],['box','paint',-0.08,y+0.05,z,0.3,0.008,0.004,0xd8dcd8,0,0,-0.4],['box','paint',0.1,y-0.06,z,0.22,0.008,0.004,0xd8dcd8,0,0,2.2]); }
    if(it.dvd) P.push(['box','paint',-0.35,0.06,0.0,0.4,0.06,0.3,0x1a1a1a]); return P; },
  hs_tv_chao:(it)=>[['box','paint',0,0.04,0,1.1,0.06,0.64,0x111214],['box','paint',0,0.075,0,1.0,0.008,0.56,0x0a0e12],['box','paint',0.1,0.08,0.05,0.5,0.004,0.01,0xd8dcd8,0.8],['box','paint',-0.1,0.08,-0.05,0.4,0.004,0.01,0xd8dcd8,-0.6]],
  hs_mcentro:(it)=>{ const c=it.c||0x6a4a2e, P=[['box','wood',0,0.42,0,1.0,0.05,0.56,c],['box','wood',0,0.12,0,0.9,0.03,0.48,svHsSh(c,0.85)]]; for(const [a,b2] of [[-1,-1],[1,-1],[-1,1],[1,1]]) P.push(['box','wood',a*0.45,0.21,b2*0.24,0.05,0.42,0.05,svHsSh(c,0.8)]);
    const R=svRng(it.s>>>0); if(R()<0.6) P.push(['cyl','cer',-0.25,0.49,0.05,0.08,0.09,0.08,0xd8d0c0]); if(R()<0.6) P.push(['box','paint',0.15,0.448,-0.05,0.28,0.006,0.2,[0xc84a3a,0x3a6ac8,0xe8d8b0][Math.floor(R()*3)],R()]); if(R()<0.4) P.push(['cyl','hgl',0.3,0.5,0.1,0.07,0.12,0.07,0xffffff]); return P; },
  hs_tapete:(it)=>{ const c=it.c, P=[['box','paint',0,0.006,0,it.w,0.01,it.L,c],['box','paint',0,0.007,0,it.w-0.16,0.01,it.L-0.16,svHsSh(c,1.25)],['box','paint',0,0.008,0,it.w-0.3,0.01,it.L-0.3,c]];
    if(it.dirt) P.push(['box','paint',it.w*0.15,0.009,-it.L*0.1,it.w*0.35,0.004,it.L*0.3,0x3a2a1a,0.5]); return P; },
  hs_abajur:(it)=>[['cyl','paint',0,0.02,0,0.3,0.04,0.3,0x2a2a2a],['cyl','metal',0,0.8,0,0.03,1.56,0.03,0x8a7a5a],['cone','paint',0,1.6,0,0.42,0.3,0.42,it.c||0xd8c8a0]],
  hs_planta:(it)=>{ const P=[['cyl','paint',0,0.17,0,0.36,0.34,0.36,it.c||0x8a4a2a],['cyl','paint',0,0.335,0,0.32,0.01,0.32,0x2a1e14]], R=svRng(it.s>>>0); for(let i=0;i<6;i++){ const a=R()*6.28, l=0.3+R()*0.5; svHsSeg(P,[0,0.34,0],[Math.cos(a)*l*0.4,0.34+l,Math.sin(a)*l*0.4],0.015,0x5a4a2a); } if(R()<0.4) P.push(['sph','paint',0.3,0.03,0.1,0.14,0.04,0.1,0x6a5a3a]); return P; },
  hs_aparador:(it)=>{ const c=it.c||0x5a3a22, P=[['box','wood',0,0.78,0,1.0,0.04,0.38,c],['box','wood',0,0.68,0,0.94,0.14,0.34,svHsSh(c,0.85)]]; for(const [a,b2] of [[-1,-1],[1,-1],[-1,1],[1,1]]) P.push(['box','wood',a*0.46,0.38,b2*0.15,0.04,0.76,0.04,c]);
    P.push(['cyl','cer',0.3,0.92,0,0.14,0.24,0.14,0x3a5a7a],['box','paint',-0.25,0.9,-0.08,0.18,0.2,0.02,0x2a2016,0,-0.2]); return P; },
  hs_cortina:(it)=>{ const c=it.c, P=[['cyl','metal',0,2.5,0.06,0.025,2.1,0.025,0x6a5a3a,0,0,Math.PI/2]]; for(const s of [-1,1]){ if(it.fall&&s>0){ P.push(['box','paint',s*0.8,0.03,0.35,0.5,0.04,0.7,c,0.3]); continue; } P.push(['box','paint',s*0.86,1.42,0.08,0.42,2.1,0.04,c]); for(let k=-1;k<=1;k++) P.push(['box','paint',s*0.86+k*0.13,1.42,0.105,0.04,2.08,0.02,svHsSh(c,0.8)]); } return P; },
  hs_tabuas:(it)=>{ const R=svRng(it.s>>>0), P=[]; const n=3+Math.floor(R()*2); for(let i=0;i<n;i++){ const y=1.05+i*(1.25/n)+R()*0.1, rz=(R()-0.5)*0.5; P.push(['box','wood',(R()-0.5)*0.15,y,0.05+i*0.012,2.0,0.17,0.03,[0x8a6a48,0x7a5a3a,0x9a7a52][i%3],0,0,rz]);
      for(const s of [-1,1]) P.push(['box','metal',s*0.82,y+Math.sin(rz)*s*0.82,0.068+i*0.012,0.02,0.02,0.02,0x3a3a3a]); } return P; },
  /* quartos */
  hs_cama:(it)=>{ const w=it.w, f=it.f||0x5a3a22, P=[['box','wood',0,0.17,0,w+0.06,0.2,2.06,f],['box','paint',0,0.36,0.02,w,0.18,1.96,0xd8d2c0],['box','wood',0,0.62,-1.02,w+0.12,0.88,0.06,f]];
    if(w>1.2) P.push(['box','wood',0,0.35,1.02,w+0.1,0.44,0.05,f]); const R=svRng(it.s>>>0);
    for(let i=0;i<(w>1.2?2:1);i++){ const pw=w>1.2?w/2-0.12:w-0.16, px=w>1.2?(i?1:-1)*w/4:0; P.push(['box','paint',px+(it.mess?(R()-0.5)*0.2:0),0.5,-0.78,pw,0.12,0.34,0xe8e4d8,it.mess?(R()-0.5)*0.4:0]); }
    if(it.mess){ P.push(['box','paint',0.04,0.48,0.3,w+0.02,0.05,1.2,it.c,0.1,0,0.03],['box','paint',w/2+0.04,0.26,0.4,0.04,0.42,0.9,it.c]); }
    else P.push(['box','paint',0,0.48,0.25,w+0.04,0.05,1.3,it.c],['box','paint',0,0.505,-0.38,w+0.04,0.03,0.24,0xe8e4d8]);
    if(it.bl) P.push(['box','paint',(R()-0.5)*w*0.4,0.515,(R()-0.5)*0.6,0.5,0.004,0.6,0x4a0a08,R()]); if(it.toy) P.push(['sph','paint',w*0.25,0.62,-0.6,0.22,0.26,0.18,0x8a5a3a],['sph','paint',w*0.25,0.82,-0.62,0.16,0.15,0.14,0x8a5a3a]); return P; },
  hs_criado:(it)=>{ const c=it.c||0x6a4a30, P=[['box','wood',0,0.28,0,0.46,0.56,0.4,c],['box','paint',0,0.42,0.202,0.4,0.004,0.01,svHsSh(c,0.6)],['cyl','metal',0,0.34,0.215,0.03,0.02,0.03,0xb8a060,0,Math.PI/2]];
    if(it.op) P.push(['box','wood',0,0.48,0.16,0.4,0.12,0.36,svHsSh(c,0.9)],['box','paint',0,0.53,0.16,0.36,0.004,0.32,0x1a120c]);
    if(it.lamp){ if(it.lamp===2) P.push(['cyl','cer',0.1,0.58,0.02,0.12,0.04,0.12,0xd8d0c0,0,0,Math.PI/2],['cone','paint',0.28,0.6,0.02,0.22,0.18,0.22,0xd8c8a0,0,0,Math.PI/2]);
      else P.push(['cyl','cer',-0.08,0.66,-0.02,0.12,0.2,0.12,0xd8d0c0],['cone','paint',-0.08,0.84,-0.02,0.26,0.2,0.26,0xd8c8a0]); }
    if(it.pills) P.push(['cyl','paint',0.12,0.6,0.08,0.05,0.08,0.05,0xd8701a],['cyl','paint',0.18,0.58,0.04,0.05,0.04,0.05,0xd8701a,0,Math.PI/2]); return P; },
  hs_bau:(it)=>{ const c=it.c||0x3a6aa8, P=[['box','paint',0,0.22,0,0.8,0.44,0.46,c],['box','paint',0,0.46,-0.22+Math.cos(0.5)*0.23,0.82,0.04,0.48,svHsSh(c,1.2),0,-0.5],['box','paint',0,0.22,0.232,0.5,0.1,0.004,0xe8c040]]; return P; },
  hs_brinq:(it)=>{ const R=svRng(it.s>>>0), P=[], C=[0xd84a3a,0x3a8ad8,0xe8c040,0x5ab84a,0xe87ad8,0xf0f0e8]; for(let i=0;i<(it.n||6);i++){ const x=(R()-0.5)*it.r, z=(R()-0.5)*it.r, k=R(), c=C[Math.floor(R()*C.length)];
      if(k<0.35){ const s=0.07+R()*0.05; P.push(['box','paint',x,s/2,z,s,s,s,c,R()*6]); }
      else if(k<0.5) P.push(['sph','paint',x,0.09,z,0.18,0.18,0.18,c]);
      else if(k<0.7){ P.push(['box','paint',x,0.05,z,0.2,0.07,0.1,c,R()*6]); }
      else if(k<0.85) P.push(['sph','paint',x,0.1,z,0.18,0.2,0.14,0x8a5a3a],['sph','paint',x,0.24,z,0.13,0.12,0.11,0x8a5a3a]);
      else P.push(['box','paint',x,0.004,z,0.21,0.004,0.29,0xf0ecd8,R()*6]); } return P; },
  hs_berco:(it)=>{ const c=it.c||0xe8e4d8, P=[['box','paint',0,0.32,0,0.66,0.08,1.26,c],['box','paint',0,0.4,0,0.6,0.1,1.2,0xd8e0e8]]; for(const s of [-1,1]){ P.push(['box','paint',s*0.33,0.94,0,0.04,0.04,1.3,c],['box','paint',0,0.94,s*0.63,0.7,0.04,0.04,c]); for(let z=-0.55;z<=0.56;z+=0.11) P.push(['cyl','paint',s*0.33,0.62,z,0.02,0.6,0.02,c]); }
    for(const [a,b2] of [[-1,-1],[1,-1],[-1,1],[1,1]]) P.push(['box','paint',a*0.33,0.48,b2*0.63,0.05,0.96,0.05,c]); return P; },
  hs_escrivaninha:(it)=>{ const c=it.c||0x7a5a3a, P=[['box','wood',0,0.74,0,1.2,0.04,0.6,c],['box','wood',0.38,0.36,0,0.42,0.72,0.56,svHsSh(c,0.9)],['box','wood',-0.57,0.36,0,0.04,0.72,0.56,c],['box','paint',0.38,0.5,0.282,0.38,0.006,0.01,svHsSh(c,0.6)],['box','paint',0.38,0.25,0.282,0.38,0.006,0.01,svHsSh(c,0.6)]];
    P.push(['box','paint',-0.15,0.95,-0.1,0.42,0.36,0.38,0xd8d4c4],['box','paint',-0.15,0.97,0.092,0.32,0.26,0.008,it.cr?0x1a1e22:0x10161a],['box','paint',-0.15,0.765,0.15,0.42,0.02,0.14,0xd8d4c4],['box','paint',0.15,0.76,0.12,0.06,0.02,0.1,0xd8d4c4]);
    if(it.cr) P.push(['box','paint',-0.12,0.98,0.097,0.24,0.006,0.004,0xd8dcd8,0,0,0.5]); const R=svRng(it.s>>>0); for(let i=0;i<3;i++) P.push(['box','paint',0.2+(R()-0.5)*0.4,0.762+i*0.003,(R()-0.5)*0.3,0.21,0.003,0.29,0xf0ecd8,R()*0.8]); return P; },
  hs_cad_esc:(it)=>{ const c=it.c||0x2a2a2e, P=[['box','paint',0,0.47,0,0.48,0.08,0.46,c],['box','paint',0,0.82,-0.22,0.46,0.52,0.06,c,0,-0.1],['cyl','metal',0,0.26,0,0.05,0.4,0.05,0x6a6e72]]; for(let i=0;i<5;i++){ const a=i*1.2566; P.push(['box','metal',Math.cos(a)*0.17,0.05,Math.sin(a)*0.17,0.34,0.03,0.04,0x3a3e42,-a]); } return P; },
  hs_caixa:(it)=>{ const c=0xa07a4a, P=[['box','paint',0,0.2,0,0.56,0.4,0.46,c],['box','paint',0,0.41,-0.23+0.12,0.56,0.004,0.24,svHsSh(c,0.9),0,-1.0],['box','paint',0,0.41,0.23-0.12,0.56,0.004,0.24,svHsSh(c,0.9),0,1.0],['box','paint',0,0.2,0.232,0.3,0.12,0.004,0xd8d0b8]]; return P; },
  /* banheiro */
  hs_vaso:(it)=>{ const P=[['cyl','cer',0,0.2,0.08,0.36,0.4,0.46,0xe8e8e2],['cyl','cer',0,0.41,0.1,0.4,0.03,0.5,0xf0f0ea],['cyl','paint',0,0.415,0.1,0.28,0.02,0.36,it.d?0x6a5a2a:0xb8c4c8],['box','cer',0,0.62,-0.2,0.42,0.4,0.18,0xe8e8e2],['box','cer',0,0.83,-0.2,0.44,0.03,0.2,0xf0f0ea],['box','metal',0.15,0.76,-0.105,0.05,0.02,0.02,0xb8bcc0]];
    if(it.up) P.push(['box','cer',0,0.63,-0.09,0.38,0.42,0.03,0xf0f0ea,0,-0.08]); else P.push(['cyl','cer',0,0.44,0.1,0.38,0.02,0.48,0xf0f0ea]); return P; },
  hs_pia_ban:(it)=>{ const P=[['cyl','cer',0,0.4,-0.08,0.17,0.8,0.17,0xe8e8e2],['box','cer',0,0.83,0.0,0.56,0.13,0.44,0xeeeee8],['box','paint',0,0.893,0.02,0.42,0.008,0.28,0x9aa0a0],['cyl','metal',0,0.97,-0.16,0.03,0.16,0.03,0xc0c4c8],['box','metal',0,1.04,-0.1,0.025,0.025,0.12,0xc0c4c8],
      ['box','paint',0,1.45,-0.18,0.6,0.7,0.12,0xe0e0dc],['box','metal',0,1.45,-0.118,0.52,0.6,0.008,0xc8d4d8]];
    if(it.cr) P.push(['box','paint',0.05,1.5,-0.112,0.42,0.008,0.004,0x5a6a70,0,0,0.7],['box','paint',-0.05,1.42,-0.112,0.32,0.008,0.004,0x5a6a70,0,0,-0.6],['box','paint',0.0,1.47,-0.112,0.26,0.008,0.004,0x5a6a70,0,0,2.1]);
    if(it.bl) P.push(['box','paint',0.1,0.895,0.0,0.18,0.004,0.12,0x5a0a08]); return P; },
  hs_banheira:(it)=>{ const L=it.L||1.6, P=[['box','cer',0,0.28,0,L,0.56,0.76,0xeeeee8],['box','paint',0,0.545,0.0,L-0.14,0.02,0.62,it.w?0x4a3a1e:0xd0d0c8],['cyl','metal',-L/2+0.12,0.68,-0.26,0.03,0.2,0.03,0xc0c4c8],['box','metal',-L/2+0.2,0.76,-0.26,0.14,0.025,0.025,0xc0c4c8]];
    if(it.cur) P.push(['cyl','metal',0,1.95,0.36,0.02,L,0.02,0xb8bcc0,0,0,Math.PI/2],['box','paint',L*0.3,1.2,0.38,L*0.36,1.5,0.02,it.cur]); return P; },
  hs_box:(it)=>{ const P=[['box','cer',0,0.04,0,0.9,0.08,0.9,0xe8e8e2],['box','hgl',0.45,1.05,0.05,0.012,1.9,0.8,0xffffff],['box','hgl',0.08,1.05,0.45,0.75,1.9,0.012,0xffffff],['box','metal',0.45,2.0,0.05,0.03,0.03,0.82,0xb8bcc0],
      ['cyl','metal',-0.3,1.5,-0.44,0.025,1.1,0.025,0xc0c4c8],['cyl','metal',-0.3,2.02,-0.32,0.16,0.03,0.16,0xc0c4c8],['box','metal',-0.3,2.02,-0.4,0.025,0.025,0.12,0xc0c4c8],['box','paint',0,0.081,0,0.12,0.004,0.12,0x3a3a3a]];
    if(it.br) P.push(['box','paint',0.1,1.2,0.452,0.5,0.008,0.004,0xe8eef0,0,0,0.6],['box','paint',0.0,1.0,0.452,0.4,0.008,0.004,0xe8eef0,0,0,-0.8]); return P; },
  hs_azulejo:(it)=>[['box','paint',0,it.h/2,0,it.L,it.h,0.012,it.c],['box','paint',0,it.h,0.004,it.L,0.03,0.016,svHsSh(it.c,0.8)]],
  hs_toalha:(it)=>[['cyl','metal',0,1.25,0.04,0.02,0.6,0.02,0xb8bcc0,0,0,Math.PI/2],['box','paint',0,1.0,0.06,0.5,0.5,0.03,it.c||0xd8c8a8]],
  /* área de serviço e despensa */
  hs_maquina:(it)=>[['box','paint',0,0.43,0,0.6,0.86,0.6,0xe8e8e4],['box','paint',0,0.82,0.302,0.58,0.08,0.008,0xc8ccd0],['cyl','metal',0,0.42,0.3,0.42,0.04,0.42,0xb8bcc0,0,Math.PI/2],['cyl','paint',0,0.42,0.31,0.32,0.03,0.32,0x2a3438,0,Math.PI/2],['cyl','paint',0.2,0.82,0.31,0.06,0.02,0.06,0x3a3a3a,0,Math.PI/2],['box','paint',0,0.862,0,0.6,0.004,0.6,0xd8d8d4]],
  hs_tanque:(it)=>[['box','paint',0,0.84,0,0.62,0.24,0.56,0xa8a69e],['box','paint',0,0.95,0.05,0.5,0.01,0.36,0x6a6a64],['box','paint',-0.22,0.36,-0.1,0.08,0.72,0.3,0xa8a69e],['box','paint',0.22,0.36,-0.1,0.08,0.72,0.3,0xa8a69e],['cyl','metal',0,1.1,-0.24,0.03,0.2,0.03,0xc0c4c8],['box','metal',0,1.18,-0.18,0.025,0.025,0.12,0xc0c4c8],
    ...[0,1,2,3,4].map(i=>['box','paint',0,0.965,-0.18+i*0.025,0.5,0.008,0.01,0x8a8880])],
  hs_armlav:(it)=>{ const c=it.c||0xd8d4c8, P=[['box','paint',0,0.9,0,0.56,1.8,0.45,c],['box','paint',0,0.9,0.227,0.004,1.7,0.01,svHsSh(c,0.6)],['box','metal',-0.05,1.0,0.235,0.02,0.12,0.02,0xb8bcc0],['box','metal',0.05,1.0,0.235,0.02,0.12,0.02,0xb8bcc0]];
    P.push(['cyl','paint',0.45,0.16,0.1,0.3,0.3,0.3,0x3a6ac8],['cyl','paint',0.45,0.315,0.1,0.26,0.01,0.26,0x4a4030]); svHsSeg(P,[0.4,0.05,0.1],[0.3,1.3,-0.18],0.025,0x8a6a48); return P; },
  hs_varal:(it)=>{ const P=[], R=svRng(it.s>>>0); for(const s of [-1,1]){ svHsSeg(P,[s*0.55,0,-0.35],[s*0.55,1.0,0],0.02,0xb8bcc0,'metal'); svHsSeg(P,[s*0.55,0,0.35],[s*0.55,1.0,0],0.02,0xb8bcc0,'metal'); }
    for(const z of [-0.12,0,0.12]) P.push(['cyl','metal',0,1.0,z,0.012,1.1,0.012,0xb8bcc0,0,0,Math.PI/2]); for(let i=0;i<4;i++){ if(R()<0.25) continue; P.push(['box','paint',-0.36+i*0.24,0.78,-0.12+Math.floor(R()*3)*0.12,0.22,0.42,0.012,[0xd84a3a,0x3a6ac8,0xe8e4d8,0x5a5a5a,0xe8c040][Math.floor(R()*5)]]); } return P; },
  hs_sacos:(it)=>{ const R=svRng(it.s>>>0), P=[]; for(let i=0;i<(it.n||3);i++) P.push(['box','paint',(R()-0.5)*0.6,0.12+(i>2?0.24:0),(R()-0.5)*0.4,0.42,0.24,0.62,[0xe0d8b8,0xd8c8a0,0xc8b890][i%3],R()*0.6]); return P; },
  /* bagunça */
  hs_lixo:(it)=>{ const R=svRng(it.s>>>0), P=[], r=it.r||0.8; for(let i=0;i<(it.n||7);i++){ const x=(R()-0.5)*r, z=(R()-0.5)*r, k=R();
      if(k<0.25) P.push(['sph','paint',x,0.04,z,0.1,0.08,0.1,[0xe8e4d8,0xd8d0b8,0xc8c8c0][Math.floor(R()*3)]]);
      else if(k<0.42) P.push(['cyl','metal',x,0.035,z,0.07,0.12,0.07,[0xc83a2a,0xa8acb0,0x2a6ac8,0xe8c040][Math.floor(R()*4)],R()*6,Math.PI/2]);
      else if(k<0.56) P.push(['cyl','paint',x,0.04,z,0.08,0.28,0.08,[0x2a5a2a,0x6a3a1a,0xd8d8d0,0x3a6a8a][Math.floor(R()*4)],R()*6,Math.PI/2]);
      else if(k<0.72) P.push(['sph','paint',x,0.1,z,0.36,0.22,0.3,[0x1a1a1c,0x22262a,0x3a3a40][Math.floor(R()*3)],R()*6]);
      else if(k<0.86) P.push(['box','paint',x,0.03,z,0.24,0.05,0.16,[0xc84a2a,0xe8c040,0x3a8ad8,0xd8d0b8][Math.floor(R()*4)],R()*6,0,(R()-0.5)*0.6]);
      else P.push(['box','paint',x,0.02,z,0.36,0.03,0.36,0xa07a4a,R()*6]); } return P; },
  hs_roupas:(it)=>{ const R=svRng(it.s>>>0), P=[]; for(let i=0;i<(it.n||4);i++) P.push(['box','paint',(R()-0.5)*it.r,0.02+i*0.012,(R()-0.5)*it.r,0.35+R()*0.25,0.04,0.3+R()*0.3,[0x3a4a6a,0xd84a3a,0xe8e4d8,0x2a2a2a,0x6a5a3a,0x5a7a5a][Math.floor(R()*6)],R()*6,0,(R()-0.5)*0.3]);
    if(R()<0.5) P.push(['box','paint',(R()-0.5)*it.r,0.05,(R()-0.5)*it.r,0.11,0.1,0.28,0x2a2018,R()*6]); return P; },
  hs_cacos:(it)=>{ const R=svRng(it.s>>>0), P=[]; for(let i=0;i<(it.n||8);i++) P.push(['box',it.g?'hgl':'cer',(R()-0.5)*it.r,0.006,(R()-0.5)*it.r,0.04+R()*0.1,0.008,0.03+R()*0.08,it.g?0xffffff:0xe8e4da,R()*6]); return P; },
  hs_gaveta:(it)=>[['box','wood',0,0.07,0,0.42,0.14,0.36,it.c||0x6a4a30,0,0,it.t?Math.PI/2.2:0],['box','paint',0,0.1,0,0.36,0.004,0.3,0x1a120c]],
  hs_cadeira_q:(it)=>{ const c=it.c||0x6a4a2e, P=[['box','wood',0,0.45,0,0.44,0.04,0.42,c],['box','wood',0,0.8,-0.19,0.42,0.42,0.04,c]]; for(const [a,b2] of [[-1,-1],[1,-1],[-1,1],[1,1]]) P.push(['box','wood',a*0.19,0.22,b2*0.18,0.04,0.44,0.04,svHsSh(c,0.85)]); return P; },
  hs_cabideiro:(it)=>{ const P=[['cyl','wood',0,0.9,0,0.05,1.8,0.05,0x4a3424],['cyl','wood',0,0.02,0,0.4,0.04,0.4,0x4a3424]]; for(let i=0;i<4;i++){ const a=i*1.57; svHsSeg(P,[0,1.65,0],[Math.cos(a)*0.18,1.75,Math.sin(a)*0.18],0.02,0x4a3424,'wood'); }
    P.push(['box','paint',0.12,1.25,0,0.06,0.6,0.38,it.c||0x3a3a40],['sph','paint',-0.12,1.72,0.04,0.24,0.1,0.24,0x5a4a2a]); return P; }
});
/* ---------------- corpos ----------------
   st: 0 recente (pálido), 1 inchado (esverdeado), 2 escuro e seco, 3 esqueleto com trapos. ps: 'c' de costas, 'b' de bruços,
   's' sentado na parede (origem na parede, z = para fora), 'w' enrolado em lençol. Membros por pontos (svHsSeg) */
const SVHS_SKIN=[0xc9a48a,0x8a6448,0x6a4a34,0xe0bca0,0xa87a5a];
function svHsSkin(base,st){ const C=new THREE.Color(base); if(st===0) C.lerp(new THREE.Color(0xb8b0a8),0.45); else if(st===1) C.lerp(new THREE.Color(0x6a7a48),0.55); else if(st===2) C.lerp(new THREE.Color(0x3a2a1a),0.62); else C.setHex(0xd6ccb0); return C.getHex(); }
SVLK_B.hs_corpo=(it)=>{ const st=it.st|0, sk=svHsSkin(it.sk||0xc9a48a,st), bone=st===3, P=[], R=svRng(it.s>>>0);
  const dk=k=>svHsSh(k,st===0?0.95:st===1?0.8:st===2?0.6:0.45), cl=dk(it.cl||0x3a4a6a), pn=dk(it.pn||0x2a2a30), hair=it.hr||0x2a1e14, fl=st===1?1.15:1;
  const lim=(a,b,r,c)=>{ svHsSeg(P,a,b,bone?r*0.4:r,bone?0xd6ccb0:c); if(bone) svHsSeg(P,a,b,r*0.95,svHsSh(c,0.7)); };
  const jt=(p,r,c)=>P.push(['sph','paint',p[0],p[1],p[2],r,r,r,c]);
  if(it.ps==='w'){ P.push(['cyl','paint',0,0.17,0,0.42,1.7,0.3,it.sh||0xd8d0c0,0,Math.PI/2],['sph','paint',0,0.17,0.86,0.32,0.28,0.24,it.sh||0xd8d0c0]);
    for(const z of [-0.5,0,0.45]) P.push(['cyl','paint',0,0.17,z,0.44,0.05,0.32,0x6a6a5a,0,Math.PI/2]); P.push(['box','paint',0.05,0.32,0.2,0.2,0.004,0.4,0x5a1a10]);
    for(const s of [-1,1]) P.push(['box','paint',s*0.08,0.1,-0.92,0.1,0.14,0.2,0x2a2018]); return P; }
  if(it.ps==='s'){ const lean=it.ln||0;
    P.push(['box','paint',0,0.13,0.26,0.36,0.2,0.3,pn],['box','paint',0,0.46,0.13,0.4*fl,0.5,0.22*fl,cl,0,-0.18,lean]);
    if(bone) for(let i=0;i<4;i++) P.push(['box','paint',0,0.36+i*0.08,0.25,0.32,0.025,0.02,0xd6ccb0,0,-0.18,lean]);
    const sh=[[-0.2,0.66,0.08],[0.2,0.66,0.08]], hp=[[-0.11,0.12,0.3],[0.11,0.12,0.3]], hd=it.hd===1?[0.0,0.74,0.22]:[0.12,0.84,0.12];
    jt(hd,bone?0.2:0.21,bone?0xd6ccb0:sk); if(!bone) P.push(['sph','paint',hd[0]-0.01,hd[1]+0.04,hd[2]-0.03,0.22,0.15,0.22,hair]); else P.push(['sph','paint',hd[0],hd[1]-0.02,hd[2]+0.08,0.03,0.03,0.03,0x1a1008],['box','paint',hd[0],hd[1]-0.08,hd[2]+0.07,0.1,0.04,0.06,0xd6ccb0]);
    const kn=it.kn?[[-0.13,0.42,0.6],[0.13,0.42,0.58]]:[[-0.14,0.12,0.72],[0.15,0.12,0.7]], an=it.kn?[[-0.14,0.06,0.86],[0.14,0.06,0.84]]:[[-0.15,0.07,1.1],[0.17,0.07,1.08]];
    for(let s=0;s<2;s++){ lim(hp[s],kn[s],0.14,pn); lim(kn[s],an[s],0.1,pn); P.push(['box','paint',an[s][0],0.1,an[s][2]+0.06,0.11,0.12,0.24,0x1a1612]); }
    const el=[[-0.27,0.38,0.14],[0.27,0.38,0.16]], hn=[[-0.32,0.08,0.34],[0.3,0.08,0.38]]; if(it.am===1){ el[1]=[0.2,0.4,0.36]; hn[1]=[0.02,0.5,0.4]; }
    for(let s=0;s<2;s++){ lim(sh[s],el[s],0.09,cl); lim(el[s],hn[s],0.075,bone?0xd6ccb0:sk); jt(hn[s],0.05,bone?0xd6ccb0:sk); }
    if(!bone&&st<3) P.push(['box','paint',0.04,0.5,0.25,0.18,0.18,0.004,0x4a0a08,0,-0.18]); return P; }
  /* deitado (de costas ou de bruços); corpo ao longo de z, cabeça em +z */
  const pr=it.ps==='b';
  P.push(['box','paint',0,0.11*fl,0.12,0.4*fl,0.18*fl,0.56,cl],['box','paint',0,0.1,-0.28,0.36,0.17,0.26,pn]);
  if(st===1&&!pr) P.push(['sph','paint',0,0.2,0.0,0.36,0.16,0.4,cl]);
  if(bone){ for(let i=0;i<5;i++) P.push(['box','paint',0,0.2,0.3-i*0.09,0.34,0.03,0.025,0xd6ccb0]); P.push(['box','paint',0,0.16,0.08,0.05,0.04,0.5,0xd6ccb0]); }
  const hd=[it.hx||0,0.11,0.62]; jt(hd,0.21,bone?0xd6ccb0:sk); svHsSeg(P,[0,0.1,0.42],[hd[0]*0.5,0.11,0.52],0.09,bone?0xd6ccb0:sk);
  if(!bone){ P.push(['sph','paint',hd[0],pr?0.16:0.06,0.64,0.23,0.14,0.24,hair]); if(!pr){ P.push(['sph','paint',hd[0]-0.06,0.21,0.7,0.035,0.03,0.035,st>=2?0x1a1008:0x5a4a3a],['sph','paint',hd[0]+0.06,0.21,0.7,0.035,0.03,0.035,st>=2?0x1a1008:0x5a4a3a],['box','paint',hd[0],0.19,0.74,0.08,0.02,0.02,0x3a1a14]); } }
  else P.push(['sph','paint',hd[0]-0.06,0.2,0.7,0.05,0.04,0.05,0x1a1008],['sph','paint',hd[0]+0.06,0.2,0.7,0.05,0.04,0.05,0x1a1008],['box','paint',hd[0],0.06,0.74,0.12,0.05,0.08,0xd6ccb0]);
  const am=it.am|0, sh=[[-0.21,0.1,0.34],[0.21,0.1,0.34]], hp=[[-0.11,0.09,-0.32],[0.11,0.09,-0.32]];
  const el=am===1?[[-0.47,0.06,0.44],[0.47,0.06,0.42]]:[[-0.28,0.07,0.08],[0.28,0.07,0.08]], hn=am===1?[[-0.7,0.05,0.56],[0.7,0.05,0.5]]:[[-0.3,0.06,-0.16],[0.31,0.06,-0.17]];
  if(am===2){ el[1]=[0.28,0.12,0.12]; hn[1]=[0.02,0.22,0.2]; } if(am===3){ el[0]=[-0.42,0.06,0.18]; hn[0]=[-0.62,0.05,0.0]; }
  for(let s=0;s<2;s++){ lim(sh[s],el[s],0.09,cl); lim(el[s],hn[s],0.075,bone?0xd6ccb0:sk); jt(hn[s],0.05,bone?0xd6ccb0:sk); }
  const kn=it.lg===1?[[-0.22,0.26,-0.62],[0.12,0.08,-0.74]]:[[-0.13,0.08,-0.74],[0.14,0.08,-0.74]], an=it.lg===1?[[-0.16,0.07,-0.98],[0.15,0.06,-1.12]]:[[-0.15,0.06,-1.12],[0.17,0.06,-1.12]];
  for(let s=0;s<2;s++){ lim(hp[s],kn[s],0.14,pn); lim(kn[s],an[s],0.1,pn); if(!(bone&&R()<0.5)) P.push(['box','paint',an[s][0],pr?0.06:0.12,an[s][2]-0.04,0.11,pr?0.1:0.16,pr?0.24:0.1,0x1a1612]); }
  if(st<3) for(let i=0;i<1+Math.floor(R()*2);i++) P.push(['box','paint',(R()-0.5)*0.24,0.205*fl,0.0+(R()-0.5)*0.4,0.14+R()*0.12,0.004,0.12+R()*0.14,0x4a0a08,R()]);
  if(it.sht){ P.push(['box','paint',0,0.26,-0.3,0.62,0.06,1.25,it.sht],['box','paint',0.22,0.13,-0.3,0.04,0.2,1.2,it.sht]); }
  return P; };

/* ---------------- desenhos de criança, bilhetes, calendário, pichações ---------------- */
{ const p0=svLcPoster; svLcPoster=function(kind){ if(!String(kind).startsWith('hs_')) return p0.apply(this,arguments); const M=svLcMats(); if(M.post[kind]) return M.post[kind];
    const cv=document.createElement('canvas'); cv.width=256; cv.height=256; const c=cv.getContext('2d'); let tr=false; const R=svRng([...kind].reduce((s,ch)=>s*31+ch.charCodeAt(0),7)>>>0);
    const paper=col=>{ c.fillStyle=col||'#f2eee2'; c.fillRect(6,6,244,244); c.fillStyle='rgba(120,100,60,.15)'; for(let i=0;i<30;i++) c.fillRect(6+R()*244,6+R()*244,2+R()*14,1+R()*3); };
    const cray=(col,w)=>{ c.strokeStyle=col; c.lineWidth=w||5; c.lineCap='round'; c.lineJoin='round'; };
    if(kind.startsWith('hs_d')){ paper('#fbf8ee'); const v=+kind.slice(4)||1;
      cray('#e8b020',6); c.beginPath(); c.arc(206,46,24,0,7); c.stroke(); for(let i=0;i<8;i++){ const a=i*0.785; c.beginPath(); c.moveTo(206+Math.cos(a)*32,46+Math.sin(a)*32); c.lineTo(206+Math.cos(a)*44,46+Math.sin(a)*44); c.stroke(); }
      cray('#3a8a3a',7); c.beginPath(); c.moveTo(10,226); c.lineTo(246,222); c.stroke();
      if(v===1){ cray('#c83a2a',6); c.strokeRect(40,120,90,90); c.beginPath(); c.moveTo(32,124); c.lineTo(85,72); c.lineTo(138,124); c.stroke(); cray('#5a3a1a',5); c.strokeRect(74,160,24,50);
        const fam=[[160,0],[190,1],[218,2]]; for(const [x,k] of fam){ cray(['#2a4ac8','#d84a8a','#e87a1a'][k],5); const h=k===2?30:44; c.beginPath(); c.arc(x,222-h-12,10,0,7); c.stroke(); c.beginPath(); c.moveTo(x,222-h); c.lineTo(x,222-14); c.moveTo(x-12,222-h+12); c.lineTo(x+12,222-h+12); c.moveTo(x,222-14); c.lineTo(x-8,222); c.moveTo(x,222-14); c.lineTo(x+8,222); c.stroke(); }
        c.fillStyle='#2a4ac8'; c.font='bold 26px Comic Sans MS,cursive'; c.fillText('MINHA FAMÍLIA',20,40); }
      else if(v===2){ c.fillStyle='#2a2a2a'; c.font='bold 24px Comic Sans MS,cursive'; c.fillText('PAPAI VIROU',24,44); c.fillText('MONSTRO',50,76);
        cray('#3a7a3a',6); c.beginPath(); c.arc(110,128,22,0,7); c.stroke(); c.beginPath(); c.moveTo(110,150); c.lineTo(110,200); c.moveTo(80,165); c.lineTo(140,160); c.moveTo(110,200); c.lineTo(92,222); c.moveTo(110,200); c.lineTo(128,222); c.stroke();
        cray('#c81a1a',4); c.beginPath(); c.moveTo(100,138); c.lineTo(120,138); c.stroke(); c.fillStyle='#c81a1a'; c.beginPath(); c.arc(102,124,4,0,7); c.arc(118,124,4,0,7); c.fill(); }
      else { cray('#3a6ac8',6); for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(30+i*44,90); c.quadraticCurveTo(40+i*44,60,52+i*44,90); c.stroke(); } c.fillStyle='#d84a8a'; c.font='bold 28px Comic Sans MS,cursive'; c.fillText('TE AMO',70,160); c.fillText('MAMÃE',70,196);
        c.fillStyle='#d83a3a'; c.beginPath(); c.moveTo(196,150); c.bezierCurveTo(176,126,150,152,196,186); c.bezierCurveTo(242,152,216,126,196,150); c.fill(); } }
    else if(kind.startsWith('hs_b')){ paper('#f4efd8'); c.strokeStyle='rgba(80,120,180,.35)'; c.lineWidth=1; for(let y=40;y<250;y+=22){ c.beginPath(); c.moveTo(10,y); c.lineTo(246,y); c.stroke(); }
      const L={hs_b1:['Pedro,','se você ler isso,','fomos para a igreja.','Não fique aqui.','Te amo. — Mãe'],hs_b2:['Dia 9.','A febre não passa.','Ela não me reconhece','mais. Tranquei a','porta do quarto.'],hs_b3:['NÃO ABRA O QUARTO','DOS FUNDOS','','não importa o que','você ouvir'],hs_b4:['Remédio da vó:','8h · 14h · 20h','','farmácia fechou','faz 3 dias']}[kind]||['...'];
      c.fillStyle='#1a2a5a'; c.font='italic 21px Georgia,serif'; L.forEach((t,i)=>c.fillText(t,18,34+i*30+R()*3)); }
    else if(kind==='hs_cal'){ paper('#f6f4ee'); c.fillStyle='#b02a1e'; c.fillRect(6,6,244,46); c.fillStyle='#fff'; c.font='bold 28px Georgia,serif'; c.textAlign='center'; c.fillText('OUTUBRO',128,40);
      c.fillStyle='#2a2a2a'; c.font='15px Georgia,serif'; for(let i=0;i<31;i++){ const x=24+(i%7)*34, y=78+Math.floor(i/7)*36; c.fillText(String(i+1),x+8,y); if(i<17){ c.strokeStyle='#b02a1e'; c.lineWidth=3; c.beginPath(); c.moveTo(x-4,y-14); c.lineTo(x+20,y+6); c.moveTo(x+20,y-14); c.lineTo(x-4,y+6); c.stroke(); } }
      c.fillStyle='#b02a1e'; c.font='bold 13px Georgia,serif'; c.fillText('vacina?',24+3*34+8,78+2*36+16); }
    else { tr=true; c.clearRect(0,0,256,256); const L={hs_p1:['NÃO ABRA','MORTOS DENTRO'],hs_p2:['ELA FOI','MORDIDA'],hs_p3:['DEUS ME','PERDOE'],hs_p4:['FOMOS PRO','ABRIGO'],hs_p5:['SEM','COMIDA'],hs_p6:['DIA 23','AINDA VIVO'],hs_p7:['IIII IIII','IIII II'],hs_p8:['NÃO FAÇA','BARULHO']}[kind]||['?'];
      c.save(); c.translate(128,128); c.rotate((R()-0.5)*0.2); const red=kind!=='hs_p4'&&kind!=='hs_p6'; c.fillStyle=red?'rgba(150,16,12,.9)':'rgba(30,30,30,.85)'; c.font='bold 44px Impact,sans-serif'; c.textAlign='center';
      L.forEach((t,i)=>c.fillText(t,0,-14+i*52)); for(let i=0;i<10;i++) c.fillRect(-90+R()*180,-4+R()*70,3,8+R()*26); c.restore(); }
    const t=new THREE.CanvasTexture(cv); t.anisotropy=4; const m=svLam({map:t,transparent:tr,alphaTest:tr?0.1:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}); M.post[kind]=m; return m; }; }

/* ---------------- montar cada casa (depois de todos os svcPlace: semente da cidade + número da casa) ---------------- */
const svHsCK=(x,z)=>svCK(Math.floor(x/S)-SV.OX,Math.floor(z/S));
function svHsRect(b,r){ const W=SV.CW, id=(u,v)=>v*W+u, hw=SV.WT/2, isW=(u,v)=>{ const s=SV.SK[id(u,v)]; return s===SVS.wall||s===SVS.win; };
  const walled=L=>{ let n=0; for(const [u,v] of L) if(isW(u,v)) n++; return n>=L.length*0.5; }, L=[], Rr=[], T=[], B=[];
  for(let v=r.z0;v<=r.z1;v++){ L.push([r.x0-1,v]); Rr.push([r.x1+1,v]); } for(let u=r.x0;u<=r.x1;u++){ T.push([u,r.z0-1]); B.push([u,r.z1+1]); }
  const w=[walled(T),walled(B),walled(L),walled(Rr)], X0c=(r.x0+SV.OX)*S, X1c=(r.x1+1+SV.OX)*S, Z0c=r.z0*S, Z1c=(r.z1+1)*S;
  return {w,X0:w[2]?X0c-S/2+hw:X0c,X1:w[3]?X1c+S/2-hw:X1c,Z0:w[0]?Z0c-S/2+hw:Z0c,Z1:w[1]?Z1c+S/2-hw:Z1c}; }
function svHsFurnish(){ SVHS.grp=new Map(); SVHS.byChunk=new Map(); SVHS.corpses=[]; SVHS.n=0; SVHS.stat={}; if(!SV.bld) return 0; svHsMats();
  for(const b of SV.bld){ if(!b.hplan||!b.rooms) continue; try{ svHsHouse(b); }catch(e){ console.warn('[Bunker] casas: móveis da casa',b.n,e); } }
  return SVHS.n; }
function svHsHouse(b){ const W=SV.CW, id=(u,v)=>v*W+u, R=svRng(((b.hseed>>>0)^((SV.seed>>>0)*0x27d4eb2d))>>>0), ri=(a,c)=>a+Math.floor(R()*(c-a+1)), pk=a=>a[Math.floor(R()*a.length)], ch=p=>R()<p;
  const TH=SVHS_TH[b.theme]||SVHS_TH.normal, occ=[], keep=[], cx=u=>(u+SV.OX)*S+S/2, cz=v=>v*S+S/2, hw=SV.WT/2; let gi=0;
  const PAL={cab:pk([0x8a6a48,0xe8e4d8,0x6a7a5a,0x5a6a7a,0xb8a888,0x7a3a2a,0x4a5a6a]),top:pk([0x2a2622,0xd8d4cc,0x6a6a66,0x8a7a6a,0x3a3a38]),tile:pk([0xd8d4c8,0xb8c8d0,0xe8e0d0,0xc8d8c0,0xa8b8c8,0xe0d0c0]),
    fab:pk([0x6a4a3a,0x3a4a5a,0x5a5a3a,0x7a6a5a,0x6a3a3a,0x4a5a4a,0x8a7a62]),wood:pk([0x5a3a22,0x6a4a2e,0x4a3424,0x7a5a3a,0x8a6a48]),fr:pk([0xe8e8e2,0xe0dccc,0xb8bcc0,0xd8d0b0]),cur:pk([0x8a3a2a,0x3a5a7a,0xd8c8a0,0x5a6a4a,0x8a7aa0,0xc8a8a0])};
  if(TH.old){ PAL.fab=pk([0x6a4a5a,0x7a6a4a,0x5a6a5a]); PAL.wood=pk([0x4a2a18,0x5a3420]); }
  const isWW=(u,v)=>{ const s=SV.SK[id(u,v)]; return s===SVS.wall||s===SVS.win; };
  /* faixas livres: porta (a folha abre para dentro), passagens, onde o jogador pode nascer, escada do sobrado */
  for(let v=b.z0;v<=b.z1;v++) for(let u=b.x0;u<=b.x1;u++){ const k=id(u,v); if(SV.SK[k]!==SVS.none||SV.BI[k]!==b.n) continue;
    if(b.door&&b.door[0]===u&&b.door[1]===v){ if(b.side===0) keep.push([cx(u)-0.9,cz(v)-S/2,cx(u)+0.9,cz(v)+2.9]); else keep.push([cx(u)-0.9,cz(v)-2.9,cx(u)+0.9,cz(v)+S/2]); continue; }
    if(isWW(u-1,v)&&isWW(u+1,v)) keep.push([cx(u)-0.82,cz(v)-1.6,cx(u)+0.82,cz(v)+1.6]); if(isWW(u,v-1)&&isWW(u,v+1)) keep.push([cx(u)-1.6,cz(v)-0.82,cx(u)+1.6,cz(v)+0.82]); }
  { let u=Math.floor((b.x0+b.x1)/2), v=Math.floor((b.z0+b.z1)/2); for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){ if(!SV.SK[id(u+a,v+c)]){ u+=a; v+=c; break; } } keep.push([cx(u)-1.05,cz(v)-1.05,cx(u)+1.05,cz(v)+1.05]); b.hspawn=[cx(u),cz(v)]; }
  if(typeof SVUP!=='undefined'&&SVUP.plans) for(const L of SVUP.plans){ if(L.b!==b) continue; keep.push([L.cor[0]-0.7,L.cor[1]-0.7,L.cor[2]+0.7,L.cor[3]+0.7]); keep.push([L.B.x-1.3,L.B.z-1.3,L.B.x+1.3,L.B.z+1.3]); }
  const ov=(a,c)=>a[0]<c[2]&&a[2]>c[0]&&a[1]<c[3]&&a[3]>c[1], free=(fp,nk)=>!occ.some(q=>ov(q,fp))&&(nk||!keep.some(q=>ov(q,fp)));
  const grow=(fp,m)=>[fp[0]-m,fp[1]-m,fp[2]+m,fp[3]+m];
  /* pontos encostados na parede: [x,z,ry,fp,lado,janela atrás] */
  const spots=(r,w,d,low)=>{ const rc=r.rc, out=[];
    for(let side=0;side<4;side++){ if(!rc.w[side]) continue; const ax=side<2, A0=ax?rc.X0:rc.Z0, A1=ax?rc.X1:rc.Z1, blk=[], win=[];
      if(ax){ const v=side===0?r.z0-1:r.z1+1; for(let u=r.x0;u<=r.x1;u++){ const s=SV.SK[id(u,v)], a0=(u+SV.OX)*S, a1=a0+S; if(s===SVS.none) blk.push([a0-0.15,a1+0.15]); else if(s===SVS.win){ win.push([a0+0.1,a1-0.1]); if(!low) blk.push([a0+0.1,a1-0.1]); } } }
      else { const u=side===2?r.x0-1:r.x1+1; for(let v=r.z0;v<=r.z1;v++){ const s=SV.SK[id(u,v)], a0=v*S, a1=a0+S; if(s===SVS.none) blk.push([a0-0.15,a1+0.15]); else if(s===SVS.win){ win.push([a0+0.1,a1-0.1]); if(!low) blk.push([a0+0.1,a1-0.1]); } } }
      const wf=side===0?rc.Z0:side===1?rc.Z1:side===2?rc.X0:rc.X1, n=side===0||side===2?1:-1, ry=side===0?0:side===1?Math.PI:side===2?Math.PI/2:-Math.PI/2;
      for(let a=A0+w/2+0.03;a<=A1-w/2-0.03+1e-6;a+=0.2){ if(blk.some(q=>a+w/2>q[0]&&a-w/2<q[1])) continue; const p0=wf, p1=wf+n*d;
        const fp=ax?[a-w/2,Math.min(p0,p1),a+w/2,Math.max(p0,p1)]:[Math.min(p0,p1),a-w/2,Math.max(p0,p1),a+w/2];
        out.push({x:ax?a:(p0+p1)/2,z:ax?(p0+p1)/2:a,ry,fp,side,a,wf,nx:ax?0:n,nz:ax?n:0,win:win.some(q=>a+w/2>q[0]&&a-w/2<q[1]),corner:Math.min(a-w/2-A0,A1-a-w/2),A0,A1}); } }
    return out; };
  const dDoor=(x,z)=>b.door?Math.hypot(x-cx(b.door[0]),z-cz(b.door[1])):0;
  /* escolhe um ponto na parede; pref: 'corner' | 'mid' | 'far' | 'rand' */
  const wall=(r,o)=>{ let L=spots(r,o.w,o.d,o.low).filter(s=>free(grow(s.fp,o.gap==null?0.06:o.gap),o.nk)); if(o.side!=null) L=L.filter(s=>s.side===o.side); if(o.noWin) L=L.filter(s=>!s.win); if(o.near) L=L.filter(s=>Math.hypot(s.x-o.near[0],s.z-o.near[1])<o.near[2]);
    if(!L.length) return null; for(const s of L) s.k=o.pref==='corner'?s.corner+R()*0.4:o.pref==='mid'?-Math.min(s.a-s.A0,s.A1-s.a)+R()*0.5:o.pref==='far'?-dDoor(s.x,s.z)+R()*1.2:R(); L.sort((p,q)=>p.k-q.k);
    const s=L[0]; occ.push(grow(s.fp,o.gap==null?0.06:o.gap)); return s; };
  /* ponto no meio do cômodo */
  const mid=(r,o)=>{ const rc=r.rc, m=o.m==null?0.45:o.m; for(let i=0;i<40;i++){ const ry=o.ry!=null?o.ry:(o.free?R()*6.28:pk([0,Math.PI/2,Math.PI,-Math.PI/2])), cs=Math.abs(Math.cos(ry)), sn=Math.abs(Math.sin(ry)), hx=(o.w*cs+o.d*sn)/2, hz=(o.w*sn+o.d*cs)/2;
      const x0=rc.X0+m+hx, x1=rc.X1-m-hx, z0=rc.Z0+m+hz, z1=rc.Z1-m-hz; if(x1<x0||z1<z0) return null; const x=o.at?o.at[0]:x0+R()*(x1-x0), z=o.at?o.at[1]:z0+R()*(z1-z0), fp=[x-hx,z-hz,x+hx,z+hz];
      if(!free(grow(fp,o.gap==null?0.08:o.gap),o.nk)){ if(o.at) return null; continue; } if(!o.noOcc) occ.push(grow(fp,o.gap==null?0.08:o.gap)); return {x,z,ry,fp}; } return null; };
  /* saídas: AO (peças), 95 (Poly Haven e manchas), caixas de colisão, recipientes, grupos que quebram */
  const GRP=o=>{ const g=Object.assign({id:b.n+':'+(gi++),b:b.n,items:[],boxes:[],cs:[],hp:100,mat:'wood',col:0x6a4a30,col2:0x3a2a1a,h:0.8},o); g.max=g.hp; SVHS.grp.set(g.id,g); const k=svHsCK(g.x,g.z); let a=SVHS.byChunk.get(k); if(!a) SVHS.byChunk.set(k,a=[]); a.push(g); return g; };
  const LC=(it,g)=>{ it.nd=1; it.hs=1; if(g) it.hg=g.id; const k=svHsCK(it.x,it.z); let a=SVLC.byChunk.get(k); if(!a) SVLC.byChunk.set(k,a=[]); a.push(it); if(g) g.items.push(['l',k,it]); SVHS.n++; return it; };
  const DC=(it,g)=>{ it.nd=1; it.hs=1; if(g) it.hg=g.id; const k=svHsCK(it.x,it.z); let a=SVDC.byChunk.get(k); if(!a) SVDC.byChunk.set(k,a=[]); a.push(it); if(g) g.items.push(['d',k,it]); return it; };
  const BOX=(fp,g,sh)=>{ const m=sh==null?0.04:sh, bx=[fp[0]+m,fp[2]-m,fp[1]+m,fp[3]-m]; bx.hs=1; const k=svHsCK((fp[0]+fp[2])/2,(fp[1]+fp[3])/2); let a=SVLC.boxes.get(k); if(!a) SVLC.boxes.set(k,a=[]); a.push(bx); if(g) g.boxes.push([k,bx]); };
  const CONT=(type,x,z,ry,g,o)=>{ const T=SVLT[type], d=T.m[2], fx=Math.sin(ry), fz=Math.cos(ry), off=(o&&o.io)||d/2+0.36;
    const c=svcAdd(Object.assign({type,u:Math.floor(x/S)-SV.OX,v:Math.floor(z/S),b:b.n,room:null,x,z,ry,ix:x+fx*off,iz:z+fz*off,items:null,seen:false,nd:T.model?0:1,hc:1},o||{})); delete c.io; if(g){ g.cs.push(c); c.hg=g.id; } return c; };
  const fwd=(s,f,l)=>[s.x+Math.sin(s.ry)*f+Math.cos(s.ry)*(l||0),s.z+Math.cos(s.ry)*f-Math.sin(s.ry)*(l||0)];   /* f: para a frente do móvel; l: para a direita dele */
  const fpOf=(x,z,ry,w,d)=>{ const cs=Math.abs(Math.cos(ry)), sn=Math.abs(Math.sin(ry)), hx=(w*cs+d*sn)/2, hz=(w*sn+d*cs)/2; return [x-hx,z-hz,x+hx,z+hz]; };
  const blood=(x,z,s)=>DC({fx:'sangue',x,z,ry:R()*6.28,s,k:Math.floor(R()*5)});
  const H={b,R,ri,pk,ch,TH,PAL,occ,keep,wall,mid,GRP,LC,DC,BOX,CONT,fwd,fpOf,blood,free,grow,spots,rooms:b.rooms};
  for(const r of b.rooms) r.rc=svHsRect(b,r);
  /* cômodos maiores primeiro: os móveis grandes pegam os melhores lugares */
  const order=b.rooms.slice().sort((p,q)=>(SVHS_ORD[p.t]||5)-(SVHS_ORD[q.t]||5));
  for(const r of order){ const f=SVHS_ROOM[r.t]; if(f) try{ f(H,r); }catch(e){ console.warn('[Bunker] casas: cômodo',r.t,e); } }
  try{ svHsWindows(H); }catch(e){ console.warn('[Bunker] casas: janelas',e); }
  try{ svHsDead(H); }catch(e){ console.warn('[Bunker] casas: corpos',e); }
  for(const r of b.rooms) try{ svHsMess(H,r); }catch(e){ console.warn('[Bunker] casas: bagunça',e); }
  SVHS.stat[b.hplan]=(SVHS.stat[b.hplan]||0)+1; }
const SVHS_ORD={cozinha:1,sala:2,quarto:3,quarto_c:4,copa:4,escritorio:5,banheiro:6,lavanderia:6,despensa:7,corredor:8};
/* ---------------- cômodos ---------------- */
function svHsWallDeco(H,r,w,dep){ const L=H.spots(r,w,0.03,false).filter(s=>H.free([s.fp[0]-(s.nx?0:0),s.fp[1],s.fp[2],s.fp[3]].map((v,i)=>v),true)&&H.free(H.fpOf(...H.fwd(s,(dep||0.5)/2),s.ry,w,dep||0.5),true));
  if(!L.length) return null; const s=L[Math.floor(H.R()*L.length)]; return {x:s.x-Math.sin(s.ry)*0.0,z:s.z,ry:s.ry,s}; }
function svHsTable(H,r,big,tag){ const {R,ch,TH,PAL}=H, tw=big?1.6:1.2, td=big?0.9:0.8; const o=H.mid(r,{w:tw+1.0,d:td+1.0,m:0.2,gap:0}); if(!o) return null;
  const tip=ch(TH.wreck*0.35), g=H.GRP({n:'Mesa',mat:'wood',hp:big?120:95,x:o.x,z:o.z,fp:H.fpOf(o.x,o.z,o.ry,tw,td),h:0.78,col:PAL.wood,col2:svHsSh(PAL.wood,0.7)});
  H.LC({k:'mesa_simples',x:o.x,z:o.z,ry:o.ry,L:tw,D:td,rz:tip?Math.PI/2:0,y:tip?td/2-0.05:0},g); if(!tip) H.BOX(H.fpOf(o.x,o.z,o.ry,tw,td),g,0.06);
  if(!tip&&ch(0.7)){ H.LC({k:'hs_loucas',x:o.x,z:o.z,y:0.765,ry:o.ry,s:Math.floor(R()*1e6),n:3+Math.floor(R()*4),r:tw*0.6},g); }
  const seats=big?[[-0.45,1],[0.45,1],[-0.45,-1],[0.45,-1],[tw/2+0.3,0],[-tw/2-0.3,0]]:[[-0.3,1],[0.3,1],[-0.3,-1],[0.3,-1]];
  for(const [lx,sd] of seats){ if(ch(0.15)) continue; const c=Math.cos(o.ry), s=Math.sin(o.ry); let x, z, ry;
    if(sd){ const lz=sd*(td/2+0.28); x=o.x+c*lx+s*lz; z=o.z-s*lx+c*lz; ry=o.ry+(sd>0?Math.PI:0); } else { x=o.x+c*lx; z=o.z-s*lx; ry=o.ry+(lx>0?-Math.PI/2:Math.PI/2); }
    const over=ch(TH.wreck*0.6), gc=H.GRP({n:'Cadeira',mat:'wood',hp:40,x,z,fp:H.fpOf(x,z,0,0.46,0.46),h:0.9,col:PAL.wood,col2:svHsSh(PAL.wood,0.7)});
    H.LC({k:'hs_cadeira_q',x:x+(over?(R()-0.5)*0.6:0),z:z+(over?(R()-0.5)*0.6:0),ry:ry+(over?(R()-0.5)*1.2:(R()-0.5)*0.25),c:PAL.wood,rx:over?-Math.PI/2:0,y:over?0.21:0},gc); }
  if(ch(0.6)) H.LC({k:'hs_tapete',x:o.x,z:o.z,ry:o.ry,w:tw+1.1,L:td+1.2,c:PAL.cur,dirt:ch(0.5)});
  return o; }
function svHsTiles(H,r,col,ht){ const rc=r.rc, W=SV.CW, id=(u,v)=>v*W+u, hw=SV.WT/2;
  for(let side=0;side<4;side++){ if(!rc.w[side]) continue; const ax=side<2, A0=ax?rc.X0:rc.Z0, A1=ax?rc.X1:rc.Z1, segs=[];
    const cellsA=[]; if(ax){ const v=side===0?r.z0-1:r.z1+1; for(let u=r.x0;u<=r.x1;u++) cellsA.push([(u+SV.OX)*S,(u+SV.OX+1)*S,SV.SK[id(u,v)]]); } else { const u=side===2?r.x0-1:r.x1+1; for(let v=r.z0;v<=r.z1;v++) cellsA.push([v*S,(v+1)*S,SV.SK[id(u,v)]]); }
    const hAt=a=>{ for(const [a0,a1,s] of cellsA) if(a>=a0&&a<a1) return s===SVS.none?0:s===SVS.win?Math.min(ht,0.86):ht; return ht; };
    let a=A0, cur=hAt(A0+0.01), st=A0; for(a=A0+0.05;a<=A1;a+=0.05){ const h=a>=A1-0.01?-1:hAt(a); if(h!==cur){ if(cur>0&&a-st>0.1) segs.push([st,a,cur]); st=a; cur=h; } }
    const wf=side===0?rc.Z0:side===1?rc.Z1:side===2?rc.X0:rc.X1, n=side===0||side===2?1:-1, ry=side===0?0:side===1?Math.PI:side===2?Math.PI/2:-Math.PI/2;
    for(const [s0,s1,h] of segs){ const m=(s0+s1)/2, p=wf+n*0.008; H.LC({k:'hs_azulejo',x:ax?m:p,z:ax?p:m,ry,L:s1-s0,h,c:col}); } } }
function svHsPoster(H,r,p,w,h,y){ const L=H.spots(r,w,0.03,false).filter(s=>H.free(H.fpOf(...H.fwd(s,0.3),s.ry,w,0.6),true)); if(!L.length) return null; const s=L[Math.floor(H.R()*L.length)];
  const [x,z]=H.fwd(s,-0.012); return H.LC({k:'cartaz',p,x,y,z,w,h,ry:s.ry}); }
const SVHS_ROOM={
  cozinha:(H,r)=>{ const {R,ch,PAL,TH}=H, rc=r.rc; let s=null, L=0;
    for(const l of [3.0,2.6,2.2,1.8,1.5,1.2]){ s=H.wall(r,{w:l,d:0.64,low:1,pref:'corner'}); if(s){ L=l; break; } }
    if(s){ const nd=Math.max(1,Math.round(L/0.5)), sk=(L/2-0.55)*(ch(0.5)?1:-1);
      const g=H.GRP({n:'Pia e armários',mat:'wood',hp:Math.round(200+L*30),x:s.x,z:s.z,fp:s.fp,h:0.9,col:PAL.cab,col2:PAL.top});
      H.LC({k:'hs_bancada',x:s.x,z:s.z,ry:s.ry,L,c:PAL.cab,t:PAL.top,sk,bs:s.win?0:PAL.tile,up:!s.win&&L>=1.5,op:ch(0.2+TH.wreck*0.5)?Math.floor(R()*nd):null,uo:ch(0.15+TH.wreck*0.5)?Math.floor(R()*nd):null},g); H.BOX(s.fp,g);
      { const [px,pz]=H.fwd(s,0,sk); H.CONT('pia_coz',px,pz,s.ry,g,{room:'cozinha'}); }
      if(L>=2.2){ const [ax,az]=H.fwd(s,0,-sk*0.9); H.CONT('armario_coz',ax,az,s.ry,g,{room:'cozinha'}); }
      if(ch(0.85)){ const [lx,lz]=H.fwd(s,0.02,sk+(sk>0?-0.55:0.55)*(L>1.5?1:0)); H.LC({k:'hs_loucas',x:lx,y:0.91,z:lz,ry:s.ry,s:Math.floor(R()*1e6),n:3+Math.floor(R()*4),r:0.5},g); }
      if(L>=1.8&&ch(0.55)){ const [mx,mz]=H.fwd(s,-0.05,-sk); H.DC({m:'hv_microwave',x:mx,y:0.91,z:mz,ry:s.ry,h:0.3},g); }
      r.pia=s; }
    { const f=H.wall(r,{w:0.62,d:0.64,low:1,pref:'corner',near:s?[s.x,s.z,L/2+1.6]:null})||H.wall(r,{w:0.62,d:0.64,low:1,pref:'rand'});
      if(f){ const g=H.GRP({n:'Fogão',mat:'metal',hp:150,x:f.x,z:f.z,fp:f.fp,h:0.9,col:0xe6e6e0,col2:0x2a2a2a}); H.LC({k:'hs_fogao',x:f.x,z:f.z,ry:f.ry,c:ch(0.3)?0xb8bcc0:0xe6e6e0,pan:ch(0.5)},g); H.BOX(f.fp,g); H.CONT('fogao',f.x,f.z,f.ry,g,{room:'cozinha'}); } }
    { const f=H.wall(r,{w:0.76,d:0.72,pref:'corner'}); if(f){ const op=ch(0.18+(TH.loot?0.45:0)), g=H.GRP({n:'Geladeira',mat:'metal',hp:230,x:f.x,z:f.z,fp:f.fp,h:1.75,col:PAL.fr,col2:0x3a3a3a});
        H.LC({k:'hs_geladeira',x:f.x,z:f.z,ry:f.ry,c:PAL.fr,op,s:Math.floor(R()*1e6)},g); H.BOX(f.fp,g); H.CONT('geladeira',f.x,f.z,f.ry,g,{room:'cozinha',io:0.75});
        if(op){ const [px,pz]=H.fwd(f,0.6); H.DC({fx:'sangue',x:px,z:pz,ry:R()*6,s:0.9,k:Math.floor(R()*5)}); }
        if(ch(0.4)){ H.LC({k:'cartaz',p:ch(0.5)?'hs_cal':'hs_b'+(1+Math.floor(R()*4)),...(()=>{ const [x,z]=H.fwd(f,0.375,0.08); return {x,z}; })(),y:1.45,w:0.2,h:0.2,ry:f.ry}); } } }
    /* cozinha aberta (integrada): balcão americano na divisa com a sala */
    for(let side=0;side<4;side++){ if(rc.w[side]||r.bal) continue; const ax=side<2, A0=ax?rc.X0:rc.Z0, A1=ax?rc.X1:rc.Z1, Lb=Math.min(2.4,A1-A0-1.5); if(Lb<1.2) continue;
      const edge=side===0?rc.Z0:side===1?rc.Z1:side===2?rc.X0:rc.X1, n=side===0||side===2?1:-1, p=edge+n*0.5;
      for(const off of [0,0.6,-0.6,1.0,-1.0]){ const m=(A0+A1)/2+off, fp=ax?[m-Lb/2,p-0.36,m+Lb/2,p+0.36]:[p-0.36,m-Lb/2,p+0.36,m+Lb/2]; if(!H.free(H.grow(fp,0.1))) continue; H.occ.push(H.grow(fp,0.1));
        const x=ax?m:p, z=ax?p:m, ry=side===0?Math.PI:side===1?0:side===2?-Math.PI/2:Math.PI/2;
        const g=H.GRP({n:'Balcão',mat:'wood',hp:170,x,z,fp,h:1.0,col:PAL.cab,col2:PAL.top}); H.LC({k:'hs_balcao',x,z,ry,L:Lb,c:PAL.cab,t:PAL.top,b:ch(TH.wreck)},g); H.BOX(fp,g); H.CONT('armario_coz',x,z,ry+Math.PI,g,{room:'cozinha'}); r.bal=1; break; } }
    { const f=H.wall(r,{w:0.42,d:0.42,low:1,pref:'corner'}); if(f){ const g=H.GRP({n:'Lixeira',mat:'soft',hp:30,x:f.x,z:f.z,fp:f.fp,h:0.5,col:0x5a6a5a,col2:0x1a1a1c}); const full=ch(0.5+TH.trash*0.3);
        H.LC({k:'hs_lixeira',x:f.x,z:f.z,ry:f.ry,c:ch(0.5)?0x5a6a5a:0xc8c8c0,op:ch(0.4),full},g); H.CONT('lixeira_casa',f.x,f.z,f.ry,g,{room:'cozinha'}); if(full){ const [x,z]=H.fwd(f,0.55); H.LC({k:'hs_lixo',x,z,ry:0,s:Math.floor(R()*1e6),n:5,r:0.7}); } } }
    if(!H.rooms.some(q=>q.t==='copa')&&(rc.X1-rc.X0)*(rc.Z1-rc.Z0)>15) svHsTable(H,r,false,'cozinha');
    if(ch(0.5+TH.wreck*0.4)){ const o=H.mid(r,{w:0.7,d:0.7,noOcc:1,nk:1}); if(o) H.LC({k:'hs_cacos',x:o.x,z:o.z,ry:0,s:Math.floor(R()*1e6),n:10,r:0.8}); } },
  copa:(H,r)=>{ const {R,ch,PAL,TH}=H; svHsTable(H,r,true,'copa');
    const s=H.wall(r,{w:1.05,d:0.45,pref:'mid'}); if(s){ const g=H.GRP({n:'Cristaleira',mat:'wood',hp:150,x:s.x,z:s.z,fp:s.fp,h:1.8,col:PAL.wood,col2:0xc8d4d8}); H.LC({k:'hs_cristaleira',x:s.x,z:s.z,ry:s.ry,c:PAL.wood,s:Math.floor(R()*1e6),br:ch(TH.wreck)},g); H.BOX(s.fp,g); H.CONT('cristaleira',s.x,s.z,s.ry,g,{room:'copa'}); }
    const q=svHsWallDeco(H,r,0.8); if(q){ const [x,z]=H.fwd(q.s,-0.0); H.DC({m:'fancy_picture_frame_01',x,y:1.35,z,ry:q.ry,h:0.7,rz:ch(TH.wreck)?0.25:0}); } },
  sala:(H,r)=>{ const {R,ch,PAL,TH}=H, rc=r.rc, A=(rc.X1-rc.X0)*(rc.Z1-rc.Z0);
    { const o=H.mid(r,{w:Math.min(2.6,(rc.X1-rc.X0)*0.55),d:Math.min(2.0,(rc.Z1-rc.Z0)*0.55),noOcc:1,nk:1,ry:0,m:0.6}); if(o&&ch(0.75)) H.LC({k:'hs_tapete',x:o.x,z:o.z,ry:0,w:o.fp[2]-o.fp[0],L:o.fp[3]-o.fp[1],c:PAL.cur,dirt:ch(0.4+TH.trash*0.3)}); }
    const s=H.wall(r,{w:2.1,d:0.92,low:1,pref:'far'});
    if(s){ const g=H.GRP({n:'Sofá',mat:'soft',hp:150,x:s.x,z:s.z,fp:s.fp,h:0.9,col:PAL.fab,col2:svHsSh(PAL.fab,0.7)});
      if(ch(0.3)&&typeof svPhOk==='function'&&svPhOk('Sofa_01')) H.DC({m:'Sofa_01',x:s.x,z:s.z,ry:s.ry,w:2.0,h:0.9,d:0.9},g); else H.LC({k:'hs_sofa',x:s.x,z:s.z,ry:s.ry,L:2.0,c:PAL.fab,s:Math.floor(R()*1e6),mess:TH.wreck>0.5,torn:ch(TH.wreck),bl:ch(TH.blood*0.4)},g);
      H.BOX(s.fp,g); r.sofa=s;
      const [tx,tz]=H.fwd(s,0.46+0.62); const t=H.mid(r,{at:[tx,tz],w:1.0,d:0.56,ry:s.ry,m:0.05,gap:0.05});
      if(t){ const tip=ch(TH.wreck*0.4), gt=H.GRP({n:'Mesa de centro',mat:'wood',hp:60,x:t.x,z:t.z,fp:t.fp,h:0.45,col:PAL.wood,col2:svHsSh(PAL.wood,0.7)}); H.LC({k:'hs_mcentro',x:t.x,z:t.z,ry:s.ry+(tip?0.5:0),c:PAL.wood,s:Math.floor(R()*1e6),rz:tip?Math.PI/2:0,y:tip?0.28:0},gt); }
      const opp=s.side^1; const tv=H.wall(r,{w:1.45,d:0.46,low:1,side:opp,pref:'mid'})||H.wall(r,{w:1.45,d:0.46,low:1,pref:'rand'});
      if(tv){ const fall=ch(TH.wreck*0.45), kind=TH.old||ch(0.35)?'crt':'flat', g2=H.GRP({n:'Rack e TV',mat:'wood',hp:110,x:tv.x,z:tv.z,fp:tv.fp,h:0.9,col:PAL.wood,col2:0x111214});
        H.LC({k:'hs_rack',x:tv.x,z:tv.z,ry:tv.ry,c:PAL.wood,tv:fall?null:kind,cr:ch(0.35+TH.wreck*0.4),dvd:ch(0.5)},g2); H.BOX(tv.fp,g2);
        if(fall&&kind==='flat'){ const [x,z]=H.fwd(tv,0.75); H.LC({k:'hs_tv_chao',x,z,ry:tv.ry+(R()-0.5)*0.6},g2); } } }
    { const f=H.wall(r,{w:0.92,d:0.9,low:1,pref:'corner'}); if(f){ const g=H.GRP({n:'Poltrona',mat:'soft',hp:90,x:f.x,z:f.z,fp:f.fp,h:0.95,col:PAL.fab,col2:svHsSh(PAL.fab,0.7)}); const over=ch(TH.wreck*0.35);
        if(!over&&ch(0.5)&&typeof svPhOk==='function'&&svPhOk('ArmChair_01')) H.DC({m:'ArmChair_01',x:f.x,z:f.z,ry:f.ry,h:1.0},g); else H.LC({k:'hs_sofa',x:f.x,z:f.z,ry:f.ry+(over?0.4:0),L:0.95,c:TH.old?0x6a4a5a:PAL.fab,s:Math.floor(R()*1e6),rx:over?-Math.PI/2:0,y:over?0.45:0},g);
        if(!over) H.BOX(f.fp,g); r.chair=f; } }
    { const f=H.wall(r,{w:1.36,d:0.46,pref:'rand'}); if(f){ const g=H.GRP({n:'Estante',mat:'wood',hp:130,x:f.x,z:f.z,fp:f.fp,h:1.9,col:0x6a4a30,col2:0x3a2a1a}); H.BOX(f.fp,g); H.CONT('estante',f.x,f.z,f.ry,g,{room:'sala'});
        if(TH.loot||ch(0.25)){ const [x,z]=H.fwd(f,0.6); H.LC({k:'hs_lixo',x,z,ry:0,s:Math.floor(R()*1e6),n:6,r:0.9}); H.DC({m:'hv_books',x:x+0.2,z,ry:R()*6,h:0.2}); } } }
    if(ch(0.4)){ const f=H.wall(r,{w:1.06,d:0.52,low:1,pref:'rand'}); if(f){ const g=H.GRP({n:'Cômoda',mat:'wood',hp:110,x:f.x,z:f.z,fp:f.fp,h:0.85,col:0x7a5a3a,col2:0x3a2a1a}); H.BOX(f.fp,g); H.CONT('comoda',f.x,f.z,f.ry,g,{room:'sala'}); } }
    if(ch(0.7)){ const f=H.wall(r,{w:0.42,d:0.42,low:1,pref:'corner'}); if(f){ const tip=ch(TH.wreck*0.5), g=H.GRP({n:'Abajur',mat:'metal',hp:25,x:f.x,z:f.z,fp:f.fp,h:1.7,col:0x8a7a5a,col2:0xd8c8a0});
        H.LC({k:'hs_abajur',x:f.x,z:f.z,ry:f.ry,c:PAL.cur===0x8a3a2a?0xd8c8a0:0xe8dcc0,rz:tip?Math.PI/2:0,y:tip?0.2:0},g); } }
    if(ch(0.6)){ const f=H.wall(r,{w:0.4,d:0.4,low:1,pref:'corner'}); if(f){ const g=H.GRP({n:'Vaso de planta',mat:'cer',hp:20,x:f.x,z:f.z,fp:f.fp,h:0.6,col:0x8a4a2a,col2:0x5a4a2a}); H.LC({k:'hs_planta',x:f.x,z:f.z,ry:0,s:Math.floor(R()*1e6),c:ch(0.5)?0x8a4a2a:0xd8d0c0},g); } }
    if(TH.old&&ch(0.6)){ const f=H.wall(r,{w:0.52,d:0.46,pref:'corner'}); if(f){ const g=H.GRP({n:'Relógio',mat:'wood',hp:80,x:f.x,z:f.z,fp:f.fp,h:2,col:0x4a2a18,col2:0xc8a040}); H.DC({m:'vintage_grandfather_clock_01',x:f.x,z:f.z,ry:f.ry,h:2.0},g); H.BOX(f.fp,g); } }
    for(let i=0;i<1+(ch(0.5)?1:0);i++){ const q=svHsWallDeco(H,r,0.8); if(q) H.DC({m:'fancy_picture_frame_01',x:q.x,y:1.35+(H.R()-0.5)*0.2,z:q.z,ry:q.ry,h:0.7,rz:ch(TH.wreck*0.6)?(H.R()-0.5)*0.6:0}); }
    if(TH.surv){ const o=H.mid(r,{w:1.0,d:2.0,m:0.4}); if(o){ H.LC({k:'colchao',x:o.x,z:o.z,ry:o.ry,c:PAL.fab}); H.LC({k:'latas',x:o.x+0.8,z:o.z,s:Math.floor(R()*1e6),n:6}); H.DC({m:'Lantern_01',x:o.x-0.7,z:o.z+0.3,ry:R()*6,h:0.3}); } } },
  quarto:(H,r)=>{ const {R,ch,PAL,TH}=H; const kid=r.t==='quarto_c', fam=!!(TH.kids||kid&&ch(0.6)), bw=kid?0.9:1.4;
    const blank=kid&&fam?H.pk([0x3a6ac8,0xd84a8a,0x4ab86a,0xe8a030]):H.pk([0x8a3a2a,0x3a4a6a,0xd8d0c0,0x5a6a4a,0x7a6a8a,0xc8b8a0]);
    const s=H.wall(r,{w:bw+0.26,d:2.12,low:1,pref:'mid',gap:0.1})||H.wall(r,{w:bw+0.26,d:2.12,low:1,pref:'rand',gap:0.02});
    if(s){ const g=H.GRP({n:'Cama',mat:'wood',hp:kid?110:150,x:s.x,z:s.z,fp:s.fp,h:0.9,col:PAL.wood,col2:blank}); H.LC({k:'hs_cama',x:s.x,z:s.z,ry:s.ry,w:bw,c:blank,f:PAL.wood,s:Math.floor(R()*1e6),mess:ch(0.4+TH.wreck*0.5),bl:ch(TH.blood*0.5),toy:kid&&fam&&ch(0.6)},g); H.BOX(s.fp,g); r.bed={s,w:bw};
      for(const sd of kid?[H.pk([-1,1])]:[-1,1]){ const [x,z]=H.fwd(s,-0.86,sd*(bw/2+0.13+0.26)), fp=H.fpOf(x,z,s.ry,0.46,0.4); if(!H.free(H.grow(fp,0.04))) continue; H.occ.push(H.grow(fp,0.04));
        const gn=H.GRP({n:'Criado-mudo',mat:'wood',hp:55,x,z,fp,h:0.56,col:PAL.wood,col2:svHsSh(PAL.wood,0.6)}); H.LC({k:'hs_criado',x,z,ry:s.ry,c:PAL.wood,lamp:ch(0.7)?(ch(TH.wreck*0.5)?2:1):0,op:ch(0.25+TH.wreck*0.5),pills:!!TH.old&&ch(0.7)},gn); H.CONT('criado',x,z,s.ry,gn,{room:r.t}); } }
    if(kid&&fam){ const f=H.wall(r,{w:0.82,d:0.48,low:1,pref:'rand'}); if(f){ const g=H.GRP({n:'Baú de brinquedos',mat:'wood',hp:60,x:f.x,z:f.z,fp:f.fp,h:0.5,col:0x3a6aa8,col2:0xe8c040}); H.LC({k:'hs_bau',x:f.x,z:f.z,ry:f.ry,c:H.pk([0x3a6aa8,0xd84a3a,0x4ab86a])},g); H.CONT('bau_brinq',f.x,f.z,f.ry,g,{room:r.t}); }
      for(let i=0;i<1+Math.floor(R()*2);i++){ const o=H.mid(r,{w:1.0,d:1.0,noOcc:1,nk:1}); if(o) H.LC({k:'hs_brinq',x:o.x,z:o.z,ry:0,s:Math.floor(R()*1e6),n:4+Math.floor(R()*5),r:0.9}); }
      if(TH.kids&&ch(0.35)){ const f2=H.wall(r,{w:0.72,d:1.32,low:1,pref:'corner'}); if(f2){ const g=H.GRP({n:'Berço',mat:'wood',hp:60,x:f2.x,z:f2.z,fp:f2.fp,h:1,col:0xe8e4d8,col2:0xd8e0e8}); H.LC({k:'hs_berco',x:f2.x,z:f2.z,ry:f2.ry},g); H.BOX(f2.fp,g); } }
      for(let i=0;i<1+Math.floor(R()*2);i++) svHsPoster(H,r,'hs_d'+(1+Math.floor(R()*3)),0.5,0.5,1.25+R()*0.3); }
    else if(kid){ for(let i=0;i<1+Math.floor(R()*3);i++){ const f=H.wall(r,{w:0.58,d:0.48,low:1,pref:'corner',gap:0.02}); if(!f) break; const g=H.GRP({n:'Caixa de papelão',mat:'soft',hp:18,x:f.x,z:f.z,fp:f.fp,h:0.42,col:0xa07a4a,col2:0x8a6a40}); H.LC({k:'hs_caixa',x:f.x,z:f.z,ry:f.ry+(R()-0.5)*0.3},g); H.CONT('caixa_papelao',f.x,f.z,f.ry,g,{room:r.t}); } }
    { const f=H.wall(r,{w:1.36,d:0.6,pref:'rand'}); if(f){ const g=H.GRP({n:'Guarda-roupa',mat:'wood',hp:200,x:f.x,z:f.z,fp:f.fp,h:2,col:0x5a3e28,col2:0x2a1a10}); H.BOX(f.fp,g); H.CONT('guarda_roupa',f.x,f.z,f.ry,g,{room:r.t});
        if(ch(0.3+TH.wreck*0.5)){ const [x,z]=H.fwd(f,0.7); H.LC({k:'hs_roupas',x,z,ry:0,s:Math.floor(R()*1e6),n:4+Math.floor(R()*4),r:1.0}); } } }
    if(!kid||ch(0.5)){ const f=H.wall(r,{w:1.06,d:0.54,low:1,pref:'rand'}); if(f){ const g=H.GRP({n:'Cômoda',mat:'wood',hp:110,x:f.x,z:f.z,fp:f.fp,h:0.85,col:0x7a5a3a,col2:0x3a2a1a}); H.BOX(f.fp,g); H.CONT('comoda',f.x,f.z,f.ry,g,{room:r.t});
        if(ch(TH.wreck*0.7)){ const [x,z]=H.fwd(f,0.6,(R()-0.5)*0.6); H.LC({k:'hs_gaveta',x,z,ry:f.ry+(R()-0.5),c:0x7a5a3a,t:ch(0.3)}); } } }
    if(!kid&&ch(0.6)){ const q=svHsWallDeco(H,r,0.7); if(q) H.DC({m:'ornate_mirror_01',x:q.x,y:1.0,z:q.z,ry:q.ry,h:1.0}); }
    if(ch(0.5)&&r.bed){ const [x,z]=H.fwd(r.bed.s,0,(bw/2+0.6)*(ch(0.5)?1:-1)); H.LC({k:'hs_tapete',x,z,ry:r.bed.s.ry,w:0.8,L:1.5,c:PAL.cur}); }
    if(ch(0.3+TH.wreck*0.4)){ const o=H.mid(r,{w:1,d:1,noOcc:1,nk:1}); if(o) H.LC({k:'hs_roupas',x:o.x,z:o.z,ry:0,s:Math.floor(R()*1e6),n:3+Math.floor(R()*3),r:0.9}); } },
  escritorio:(H,r)=>{ const {R,ch,PAL,TH}=H; const s=H.wall(r,{w:1.24,d:0.64,low:1,pref:'mid'});
    if(s){ const g=H.GRP({n:'Escrivaninha',mat:'wood',hp:120,x:s.x,z:s.z,fp:s.fp,h:0.76,col:PAL.wood,col2:0xd8d4c4}); H.LC({k:'hs_escrivaninha',x:s.x,z:s.z,ry:s.ry,c:PAL.wood,cr:ch(0.4+TH.wreck*0.4),s:Math.floor(R()*1e6)},g); H.BOX(s.fp,g); H.CONT('escrivaninha',s.x,s.z,s.ry,g,{room:'escritorio'});
      const [cx,cz]=H.fwd(s,0.62,-0.1); const c=H.mid(r,{at:[cx,cz],w:0.5,d:0.5,ry:s.ry,m:0.05,gap:0.02}); if(c){ const tip=ch(TH.wreck*0.5), gc=H.GRP({n:'Cadeira',mat:'metal',hp:45,x:c.x,z:c.z,fp:c.fp,h:1,col:0x2a2a2e,col2:0x6a6e72}); H.LC({k:'hs_cad_esc',x:c.x,z:c.z,ry:s.ry+Math.PI+(R()-0.5)*0.8,rz:tip?Math.PI/2:0,y:tip?0.24:0},gc); } }
    { const f=H.wall(r,{w:1.36,d:0.46,pref:'rand'}); if(f){ const g=H.GRP({n:'Estante',mat:'wood',hp:130,x:f.x,z:f.z,fp:f.fp,h:1.9,col:0x6a4a30,col2:0x3a2a1a}); H.BOX(f.fp,g); H.CONT('estante',f.x,f.z,f.ry,g,{room:'escritorio'}); } }
    for(let i=0;i<1+Math.floor(R()*2);i++){ const f=H.wall(r,{w:0.58,d:0.48,low:1,pref:'corner',gap:0.02}); if(!f) break; const g=H.GRP({n:'Caixa de papelão',mat:'soft',hp:18,x:f.x,z:f.z,fp:f.fp,h:0.42,col:0xa07a4a,col2:0x8a6a40}); H.LC({k:'hs_caixa',x:f.x,z:f.z,ry:f.ry+(R()-0.5)*0.3},g); H.CONT('caixa_papelao',f.x,f.z,f.ry,g,{room:'escritorio'}); }
    for(let i=0;i<6;i++){ const o=H.mid(r,{w:0.3,d:0.3,noOcc:1,nk:1,m:0.3}); if(o) H.DC({fx:'papel',x:o.x,z:o.z,ry:R()*6}); } },
  banheiro:(H,r)=>{ const {R,ch,PAL,TH}=H; svHsTiles(H,r,PAL.tile,1.5);
    { const f=H.wall(r,{w:0.46,d:0.74,low:1,pref:'corner'}); if(f){ const g=H.GRP({n:'Vaso sanitário',mat:'cer',hp:70,x:f.x,z:f.z,fp:f.fp,h:0.85,col:0xe8e8e2,col2:0xc8c8c0}); H.LC({k:'hs_vaso',x:f.x,z:f.z,ry:f.ry,up:ch(0.5),d:ch(0.5+TH.trash*0.3)},g); H.BOX(f.fp,g); } }
    { const f=H.wall(r,{w:0.62,d:0.5,pref:'rand'}); if(f){ const g=H.GRP({n:'Pia',mat:'cer',hp:80,x:f.x,z:f.z,fp:f.fp,h:1.8,col:0xe8e8e2,col2:0xc8d4d8}); H.LC({k:'hs_pia_ban',x:f.x,z:f.z,ry:f.ry,cr:ch(0.35+TH.wreck*0.45),bl:ch(TH.blood)},g); H.BOX([f.fp[0]+(f.nx?0:0.12),f.fp[1]+(f.nz?0:0.12),f.fp[2]-(f.nx?0:0.12),f.fp[3]-(f.nz?0:0.12)],g); H.CONT('banheiro',f.x,f.z,f.ry,g,{room:'banheiro',io:0.62}); } }
    let tub=null; if(ch(0.55)) tub=H.wall(r,{w:1.66,d:0.8,low:1,pref:'corner'});
    if(tub){ const g=H.GRP({n:'Banheira',mat:'cer',hp:160,x:tub.x,z:tub.z,fp:tub.fp,h:0.56,col:0xeeeee8,col2:0xc8c8c0}); H.LC({k:'hs_banheira',x:tub.x,z:tub.z,ry:tub.ry,w:ch(0.45),cur:ch(0.5)?PAL.cur:0},g); H.BOX(tub.fp,g); r.tub=tub; }
    else { const f=H.wall(r,{w:0.94,d:0.94,pref:'corner'}); if(f){ const g=H.GRP({n:'Box',mat:'glass',hp:45,x:f.x,z:f.z,fp:f.fp,h:2,col:0xc8d8e0,col2:0xe8e8e2}); H.LC({k:'hs_box',x:f.x,z:f.z,ry:f.ry,br:ch(TH.wreck*0.6)},g); H.BOX(f.fp,g); } }
    { const q=svHsWallDeco(H,r,0.6); if(q) H.LC({k:'hs_toalha',x:q.x,z:q.z,ry:q.ry,c:H.pk([0xd8c8a8,0x3a6ac8,0xc84a5a,0xe8e4d8])}); }
    if(ch(0.5)){ const o=H.mid(r,{w:0.6,d:0.9,noOcc:1,nk:1,m:0.3}); if(o) H.LC({k:'hs_tapete',x:o.x,z:o.z,ry:o.ry,w:0.6,L:0.9,c:PAL.cur}); } },
  lavanderia:(H,r)=>{ const {R,ch,PAL,TH}=H; svHsTiles(H,r,0xd8d4c8,1.2);
    { const f=H.wall(r,{w:0.62,d:0.64,low:1,pref:'corner'}); if(f){ const g=H.GRP({n:'Máquina de lavar',mat:'metal',hp:120,x:f.x,z:f.z,fp:f.fp,h:0.86,col:0xe8e8e4,col2:0x2a3438}); H.LC({k:'hs_maquina',x:f.x,z:f.z,ry:f.ry},g); H.BOX(f.fp,g); H.CONT('maquina_lavar',f.x,f.z,f.ry,g,{room:'lavanderia'}); } }
    { const f=H.wall(r,{w:0.64,d:0.6,low:1,pref:'corner'}); if(f){ const g=H.GRP({n:'Tanque',mat:'cer',hp:140,x:f.x,z:f.z,fp:f.fp,h:0.96,col:0xa8a69e,col2:0x6a6a64}); H.LC({k:'hs_tanque',x:f.x,z:f.z,ry:f.ry},g); H.BOX(f.fp,g); } }
    { const f=H.wall(r,{w:0.96,d:0.47,pref:'rand'}); if(f){ const [x,z]=H.fwd(f,0,-0.2), g=H.GRP({n:'Armário de limpeza',mat:'wood',hp:110,x:f.x,z:f.z,fp:f.fp,h:1.8,col:0xd8d4c8,col2:0x3a6ac8}); H.LC({k:'hs_armlav',x,z,ry:f.ry},g); H.BOX(H.fpOf(x,z,f.ry,0.56,0.45),g); H.CONT('armario_lav',x,z,f.ry,g,{room:'lavanderia'}); } }
    if(ch(0.55)){ const o=H.mid(r,{w:1.2,d:0.8,m:0.3}); if(o){ const g=H.GRP({n:'Varal',mat:'metal',hp:30,x:o.x,z:o.z,fp:o.fp,h:1,col:0xb8bcc0,col2:0x3a6ac8}); H.LC({k:'hs_varal',x:o.x,z:o.z,ry:o.ry,s:Math.floor(R()*1e6)},g); } } },
  despensa:(H,r)=>{ const {R,ch,TH}=H; for(let i=0;i<3;i++){ const f=H.wall(r,{w:1.06,d:0.47,pref:i?'rand':'corner',gap:0.04}); if(!f) break; const g=H.GRP({n:'Prateleira',mat:'metal',hp:150,x:f.x,z:f.z,fp:f.fp,h:1.9,col:0x8a8e92,col2:0x5a5e62}); H.BOX(f.fp,g); H.CONT('despensa',f.x,f.z,f.ry,g,{room:'despensa'}); }
    { const o=H.mid(r,{w:0.9,d:0.8,m:0.3}); if(o){ const g=H.GRP({n:'Sacos',mat:'soft',hp:30,x:o.x,z:o.z,fp:o.fp,h:0.5,col:0xd8c8a0,col2:0xc8b890}); H.LC({k:'hs_sacos',x:o.x,z:o.z,ry:o.ry,s:Math.floor(R()*1e6),n:2+Math.floor(R()*3)},g); } }
    { const f=H.wall(r,{w:0.58,d:0.48,low:1,pref:'corner',gap:0.02}); if(f){ const g=H.GRP({n:'Caixa de papelão',mat:'soft',hp:18,x:f.x,z:f.z,fp:f.fp,h:0.42,col:0xa07a4a,col2:0x8a6a40}); H.LC({k:'hs_caixa',x:f.x,z:f.z,ry:f.ry},g); H.CONT('caixa_papelao',f.x,f.z,f.ry,g,{room:'despensa'}); } }
    if(TH.loot||ch(0.4)){ const o=H.mid(r,{w:1,d:1,noOcc:1,nk:1}); if(o) H.LC({k:'produtos',x:o.x,z:o.z,s:Math.floor(R()*1e6),n:6+Math.floor(R()*6),r:1.0}); } },
  corredor:(H,r)=>{ const {R,ch,PAL,TH}=H, rc=r.rc, lx=rc.X1-rc.X0>rc.Z1-rc.Z0;
    { const o=H.mid(r,{w:lx?Math.min(4,rc.X1-rc.X0-1.2):0.9,d:lx?0.9:Math.min(4,rc.Z1-rc.Z0-1.2),noOcc:1,nk:1,ry:0,m:0.3}); if(o&&ch(0.6)) H.LC({k:'hs_tapete',x:o.x,z:o.z,ry:0,w:o.fp[2]-o.fp[0],L:o.fp[3]-o.fp[1],c:PAL.cur,dirt:ch(0.5)}); }
    if(ch(0.6)){ const f=H.wall(r,{w:1.02,d:0.4,low:1,pref:'rand'}); if(f){ const g=H.GRP({n:'Aparador',mat:'wood',hp:60,x:f.x,z:f.z,fp:f.fp,h:0.8,col:PAL.wood,col2:0x3a5a7a}); H.LC({k:'hs_aparador',x:f.x,z:f.z,ry:f.ry,c:PAL.wood},g); H.BOX(f.fp,g); } }
    if(ch(0.3)){ const f=H.wall(r,{w:0.5,d:0.5,pref:'corner'}); if(f){ const g=H.GRP({n:'Cabideiro',mat:'wood',hp:25,x:f.x,z:f.z,fp:f.fp,h:1.8,col:0x4a3424,col2:0x3a3a40}); H.LC({k:'hs_cabideiro',x:f.x,z:f.z,ry:f.ry,c:H.pk([0x3a3a40,0x6a4a2a,0x2a3a5a])},g); } }
    for(let i=0;i<ri2(H,1,2);i++){ const q=svHsWallDeco(H,r,0.7); if(q) H.DC({m:'fancy_picture_frame_01',x:q.x,y:1.4,z:q.z,ry:q.ry,h:0.6,rz:ch(TH.wreck*0.5)?0.3:0}); } }
};
SVHS_ROOM.quarto_c=SVHS_ROOM.quarto;
function ri2(H,a,c){ return a+Math.floor(H.R()*(c-a+1)); }

/* ---------------- janelas: cortinas ou tábuas pregadas ---------------- */
function svHsWindows(H){ const {b,R,ch,TH,PAL}=H, W=SV.CW, id=(u,v)=>v*W+u, done=new Set();
  for(const r of b.rooms){ const rc=r.rc; for(let side=0;side<4;side++){ if(!rc.w[side]) continue; const ax=side<2;
      const wf=side===0?rc.Z0:side===1?rc.Z1:side===2?rc.X0:rc.X1, n=side===0||side===2?1:-1, ry=side===0?0:side===1?Math.PI:side===2?Math.PI/2:-Math.PI/2;
      const cells=[]; if(ax){ const v=side===0?r.z0-1:r.z1+1; for(let u=r.x0;u<=r.x1;u++) cells.push([u,v]); } else { const u=side===2?r.x0-1:r.x1+1; for(let v=r.z0;v<=r.z1;v++) cells.push([u,v]); }
      for(const [u,v] of cells){ const k=id(u,v); if(SV.SK[k]!==SVS.win||done.has(k)) continue; done.add(k);
        const a=ax?(u+SV.OX)*S+S/2:v*S+S/2, p=wf+n*0.012, x=ax?a:p, z=ax?p:a;
        if(ch(TH.boards)){ const fp=ax?[a-1.0,Math.min(p,p+n*0.12),a+1.0,Math.max(p,p+n*0.12)]:[Math.min(p,p+n*0.12),a-1.0,Math.max(p,p+n*0.12),a+1.0];
          const g=H.GRP({n:'Tábuas',mat:'wood',hp:60,x,z,fp,h:2.3,col:0x8a6a48,col2:0x5a4228}); H.LC({k:'hs_tabuas',x,z,ry,s:Math.floor(R()*1e6)},g); }
        else if(ch(0.6)) H.LC({k:'hs_cortina',x,z,ry,c:PAL.cur,fall:ch(0.12+TH.wreck*0.35)}); } } } }

/* ---------------- mortos ---------------- */
function svHsDead(H){ const {b,R,ri,pk,ch,TH,PAL}=H; let n=ri(TH.dead[0],TH.dead[1]); if(TH===SVHS_TH.normal&&ch(0.45)) n=0; if(!n) return;
  const stage=()=>{ const w=TH.st, t0=w.reduce((s,x)=>s+x,0); let t=R()*t0; for(let i=0;i<4;i++){ t-=w[i]; if(t<=0) return i; } return 3; };
  const outfit=()=>({sk:pk(SVHS_SKIN),cl:pk([0x3a4a6a,0x6a2a2a,0x2a4a3a,0xb8b0a0,0x4a4a52,0x7a5a8a,0x8a7a5a,0x2a2a30]),pn:pk([0x2a2a30,0x3a3a5a,0x4a3a2a,0x5a5a62,0x6a5a4a]),hr:TH.old?pk([0xb8b8b0,0xd8d8d0,0x8a8a88]):pk([0x2a1e14,0x4a3020,0x1a1612,0x8a6a3a,0x6a4a2a])});
  const door=b.door?[(b.door[0]+SV.OX)*S+S/2,b.door[1]*S+S/2]:null;
  const add=(it,cx,cz,crY,io)=>{ const st=it.st; H.LC(Object.assign({k:'hs_corpo',s:Math.floor(R()*1e6)},it));
    if(st<3&&it.ps!=='w') H.blood(cx,cz,it.y?0.9:1.5+R()*1.2); if(st<3&&it.ps!=='w'&&ch(0.5)) H.blood(cx+(R()-0.5)*0.8,cz+(R()-0.5)*0.8,0.6+R()*0.6);
    H.CONT('cadaver',cx,cz,crY,null,{room:'corpo',io:io==null?0.55:io}); SVHS.corpses.push({x:cx,z:cz,y:it.y||0,st,b:b.n});
    /* rastro de sangue até a porta (arrastado) */
    if(st<2&&door&&ch(TH.blood*0.35)){ const dx=door[0]-cx, dz=door[1]-cz, L=Math.hypot(dx,dz); if(L>2&&L<14){ for(let s=1.0;s<Math.min(L-1.5,7);s+=0.55){ const f=s/L; H.DC({fx:'sangue',x:cx+dx*f+(R()-0.5)*0.15,z:cz+dz*f+(R()-0.5)*0.15,ry:Math.atan2(dx,dz)+(R()-0.5)*0.4,s:0.45+R()*0.2,k:Math.floor(R()*5)}); } } } };
  const beds=b.rooms.filter(r=>r.bed), rooms=b.rooms.filter(r=>r.t!=='banheiro'||r.tub);
  for(let i=0;i<n;i++){ const st=stage(), o=outfit(); let k=R(), placed=false;
    /* na cama (mais comum nos idosos), às vezes enrolado no lençol */
    if(!placed&&beds.length&&k<(TH.old?0.75:0.35)){ const r=beds.splice(Math.floor(R()*beds.length),1)[0], s=r.bed.s, bw=r.bed.w, l=bw>1.2?(R()<0.5?-0.33:0.33):0;
      const [x,z]=H.fwd(s,-0.08,l); add(Object.assign({ps:ch(TH.old?0.35:0.15)?'w':'c',st,x,z,y:0.45,ry:s.ry+Math.PI,am:ch(0.5)?2:0,sht:ch(0.45)?pk([0xd8d0c0,0xc8d0d8,0xd8c0c0]):0,hx:(R()-0.5)*0.12},o),x,z,s.ry+Math.PI/2,0.3); placed=true; }
    /* sentado encostado na parede */
    const shuf=rooms.slice().sort(()=>R()-0.5);
    if(!placed&&k<0.62) for(const r of shuf){ const s=H.wall(r,{w:0.7,d:1.2,low:1,pref:'rand',gap:0.02}); if(!s) continue; const [x,z]=H.fwd(s,-0.6);
        add(Object.assign({ps:'s',st,x,z,ry:s.ry,am:ch(0.3)?1:0,kn:ch(0.4),hd:ch(0.5)?1:0,ln:(R()-0.5)*0.25},o),...H.fwd(s,-0.1),s.ry,0.6); placed=true; break; }
    /* caído no chão (de costas, de bruços ou enrolado num lençol) */
    if(!placed) for(const r of shuf){ let m=null, ry=0; for(let t=0;t<4&&!m;t++){ ry=(t<2?Math.floor(R()*4)*Math.PI/2:0)+(R()-0.5)*0.5; m=H.mid(r,{w:0.8,d:2.0,ry,m:0.15,gap:0.02}); } if(!m) continue; const ps=ch(TH===SVHS_TH.chacina?0.1:0.2)?'w':(ch(0.5)?'b':'c');
        add(Object.assign({ps,st,x:m.x,z:m.z,ry,am:ri(0,3),lg:ch(0.4)?1:0,hx:(R()-0.5)*0.16},o),m.x,m.z,ry+Math.PI/2,0.45); placed=true; break; } }
  /* banheira com água escura e sangue (chacina/barricada) */
  for(const r of b.rooms){ if(r.tub&&ch(TH.blood*0.3)) H.blood(...H.fwd(r.tub,0.7),0.7); } }

/* ---------------- bagunça: lixo, papéis, sangue, roupas, cacos, gavetas, pichações, bilhetes ---------------- */
function svHsMess(H,r){ const {b,R,ri,pk,ch,TH,PAL}=H, rc=r.rc, area=Math.max(1,(rc.X1-rc.X0)*(rc.Z1-rc.Z0)), seed=()=>Math.floor(R()*1e6);
  const spot=(w,occ)=>H.mid(r,{w,d:w,free:true,m:0.25,gap:0.02,noOcc:!occ});
  /* montinhos de lixo */
  let nt=Math.round(TH.trash*area/9+(R()-0.3)); if(r.t==='corredor') nt=Math.min(nt,1);
  for(let i=0;i<nt;i++){ const o=spot(0.8); if(o) H.LC({k:'hs_lixo',x:o.x,z:o.z,ry:0,s:seed(),n:4+Math.floor(R()*6),r:0.6+R()*0.5}); }
  /* papéis espalhados */
  const np=Math.round((TH.trash+TH.wreck)*area/8*R()); for(let i=0;i<np;i++){ const o=spot(0.3); if(o) H.DC({fx:'papel',x:o.x,z:o.z,ry:R()*6}); }
  /* sangue */
  if(ch(TH.blood*0.6)){ const nb=1+Math.floor(R()*(TH.blood>1?4:2)); for(let i=0;i<nb;i++){ const o=spot(0.5); if(o) H.blood(o.x,o.z,0.6+R()*1.6); } }
  /* gavetas puxadas e jogadas na frente dos móveis (casa revirada) */
  if(ch(TH.wreck)){ for(const c of SVC.list){ if(c.b!==b.n||!c.hc||c.type==='cadaver') continue; if(c.x<rc.X0||c.x>rc.X1||c.z<rc.Z0||c.z>rc.Z1) continue; if(!ch(0.35)) continue;
      const x=c.x+Math.sin(c.ry)*0.75+(R()-0.5)*0.4, z=c.z+Math.cos(c.ry)*0.75+(R()-0.5)*0.4; if(!H.free([x-0.25,z-0.25,x+0.25,z+0.25],false)) continue; H.LC({k:'hs_gaveta',x,z,ry:R()*6.28,t:ch(0.4)});
      if(ch(0.6)) H.LC({k:'hs_roupas',x:x+(R()-0.5)*0.5,z:z+(R()-0.5)*0.5,ry:0,s:seed(),n:2+Math.floor(R()*3),r:0.6}); } }
  /* por cômodo */
  if((r.t==='quarto'||r.t==='quarto_c')&&ch(0.35+TH.wreck*0.5)){ const o=spot(1.0); if(o) H.LC({k:'hs_roupas',x:o.x,z:o.z,ry:0,s:seed(),n:3+Math.floor(R()*4),r:1.0}); }
  if((r.t==='cozinha'||r.t==='copa')&&ch(0.25+TH.wreck*0.5)){ const o=spot(0.8); if(o) H.LC({k:'hs_cacos',x:o.x,z:o.z,ry:0,s:seed(),n:8+Math.floor(R()*8),r:0.8}); }
  if(TH.kids&&r.t==='quarto'){ for(let i=0;i<ri(1,3);i++) svHsPoster(H,r,'hs_d'+ri(1,3),0.42,0.42,1.2+R()*0.3); const o=spot(1.0); if(o) H.LC({k:'hs_brinq',x:o.x,z:o.z,ry:0,s:seed(),n:4+Math.floor(R()*4),r:0.9}); }
  /* pichação grande (sala, corredor) e bilhetes */
  if((r.t==='sala'||r.t==='corredor')&&ch(TH.pich)) svHsPoster(H,r,'hs_p'+ri(1,8),1.5,1.5,1.55);
  if(TH.surv&&r.t!=='banheiro'&&ch(0.4)) svHsPoster(H,r,'hs_p'+pk([6,7,5,8]),1.2,1.2,1.5);
  if(ch(TH.old?0.3:0.1)) svHsPoster(H,r,TH.old?'hs_b4':'hs_b'+ri(1,3),0.3,0.38,1.4);
  /* acumulador: pilhas de caixas e sacos encostados nas paredes (as caixas guardam coisas) */
  if(TH.hoard&&r.t!=='banheiro'){ const nc=Math.round(area/6); for(let i=0;i<nc;i++){ const s=H.wall(r,{w:0.6,d:0.5,low:1,pref:'rand',gap:0.03}); if(!s) break;
      const g=H.GRP({n:'Caixas',mat:'soft',hp:30,x:s.x,z:s.z,fp:s.fp,h:0.8,col:0xa07a4a,col2:0x6a4a2a}); H.LC({k:'hs_caixa',x:s.x,z:s.z,ry:s.ry+(R()-0.5)*0.3},g);
      if(ch(0.6)) H.LC({k:'hs_caixa',x:s.x,y:0.4,z:s.z,ry:s.ry+(R()-0.5)*0.5},g); H.BOX(s.fp,g); H.CONT('caixa_papelao',s.x,s.z,s.ry,g,{room:r.t}); }
    for(let i=0;i<Math.round(area/10);i++){ const o=spot(0.8,true); if(o) H.LC({k:'hs_sacos',x:o.x,z:o.z,ry:R()*6,s:seed(),n:2+Math.floor(R()*3)}); } }
  /* barricada: latas de comida vazias de quem ficou aqui */
  if(TH.surv&&ch(0.35)){ const o=spot(0.5); if(o) H.LC({k:'latas',x:o.x,z:o.z,ry:R()*6,s:seed(),n:4+Math.floor(R()*4)}); } }

/* ================= montar depois dos móveis da cidade ================= */
SVHS.dirtyB=new Set(); SVHS.pdir=new Map(); SVHS.qk=null;
{ const sp=svcPlace; svcPlace=function(){ const r=sp.apply(this,arguments); try{ svHsFurnish(); SVHS.dirty=false; SVHS.dirtyB.clear(); }catch(e){ console.warn('[Bunker] casas: móveis',e); } return r; }; }

/* ================= quebrar objetos com machado e ferramentas ================= */
/* quanto cada arma rende por material (madeira, estofado, metal, louça, vidro, poste) */
const SVHST={
  machado:{wood:1.3,soft:1.2,metal:0.45,cer:0.8,glass:1,pole:0.4}, marreta:{wood:1.0,soft:0.8,metal:1.0,cer:1.4,glass:1.2,pole:0.6},
  pe_de_cabra:{wood:0.7,soft:0.6,metal:0.7,cer:0.9,glass:1,pole:0.25}, cano:{wood:0.5,soft:0.5,metal:0.45,cer:0.7,glass:1,pole:0.15},
  taco:{wood:0.55,soft:0.6,metal:0.3,cer:0.7,glass:1,pole:0.1}, taco_pregos:{wood:0.65,soft:0.8,metal:0.3,cer:0.7,glass:1,pole:0.1},
  facao:{wood:0.7,soft:1.1,metal:0.15,cer:0.3,glass:0.8,pole:0.05}, faca:{wood:0.25,soft:0.8,metal:0.05,cer:0.1,glass:0.6,pole:0}};
/* objetos soltos da cidade (95/96): modelo → nome, vida, material, raio, altura, cor; boom = explode */
const SVHS_DM={Barrel_01:{n:'Tambor',hp:110,mat:'metal',r:0.33,h:0.95,col:0x3a5a3e},barrel_03:{n:'Tambor',hp:110,mat:'metal',r:0.33,h:0.95,col:0x6a3a2a},
  metal_jerrycan:{n:'Galão',hp:40,mat:'metal',r:0.22,h:0.45,col:0x8a2a1e},propane_tank:{n:'Botijão de gás',hp:60,mat:'metal',r:0.2,h:0.6,col:0x3a5a8a,boom:1},
  hand_truck:{n:'Carrinho de carga',hp:80,mat:'metal',r:0.3,h:1.2,col:0xb83a2a},WoodenChair_01:{n:'Cadeira',hp:35,mat:'wood',r:0.28,h:0.9,col:0x6a4a2e},
  WoodenTable_01:{n:'Mesa',hp:90,mat:'wood',r:0.55,h:0.78,col:0x6a4a2e},ArmChair_01:{n:'Poltrona',hp:70,mat:'soft',r:0.42,h:0.9,col:0x6a3a3a},
  Sofa_01:{n:'Sofá',hp:120,mat:'soft',r:0.7,h:0.9,col:0x5a4a3a},old_tyre:{n:'Pneu',hp:60,mat:'soft',r:0.38,h:0.3,col:0x1a1a1a},old_bed_frame:{n:'Cama velha',hp:90,mat:'metal',r:0.7,h:0.6,col:0x5a4a3a}};
/* móveis dos locais especiais (AO) com colisão */
const SVHS_LN={banco:'Banco',balcao:'Balcão',leito:'Leito',maca:'Maca',armario:'Armário',carteira:'Carteira',gondola:'Gôndola',palete:'Palete',vitrine:'Vitrine',painel_armas:'Painel de armas',
  caixas:'Caixas',cadeiras_espera:'Cadeiras',mesa_simples:'Mesa',banco_simples:'Banco',estrado:'Estrado',lousa:'Lousa',mural:'Mural',colchao:'Colchão'};
const SVHS_LM=/gondola|vitrine|maca|leito|armario|cadeiras_espera|painel_armas/;
const SVHS_CX=new Set(['porta_malas','cacamba','zumbi','chao','caixa_dev','bancada','cadaver']);   /* recipientes que não quebram */
const SVHS_CT={lixeira:{hp:60,mat:'metal'},cacamba_lixo:{hp:420,mat:'metal'},arsenal_pol:{hp:600,mat:'metal'},arsenal_mil:{hp:700,mat:'metal'},vitrine:{hp:160,mat:'glass'},geladeira:{hp:230,mat:'metal'},geladeira_bar:{hp:200,mat:'metal'}};
const SVHS_DROP={wood:[['madeira',1,2,1],['pregos',1,3,0.7]],soft:[['pano',1,2,0.9],['molas',1,1,0.35]],metal:[['sucata',1,2,0.9],['molas',1,1,0.25],['cano',1,1,0.15]],cer:[],glass:[],pole:[['sucata',2,3,1],['cano',1,1,0.8]]};
function svHsFp(x,z,ry,w,d){ const cs=Math.abs(Math.cos(ry||0)), sn=Math.abs(Math.sin(ry||0)), hx=(w*cs+d*sn)/2, hz=(w*sn+d*cs)/2; return [x-hx,z-hz,x+hx,z+hz]; }
const svHsR10=v=>Math.round(v*10);
/* alvos (cada um com uma chave que serve para salvar e para o cooperativo) */
function svHsTG(g){ return {k:'g:'+g.id,t:'g',g,n:g.n,mat:g.mat,max:g.max,fp:g.fp,h:g.h,x:g.x,z:g.z,col:g.col,col2:g.col2}; }
function svHsTC(c){ const T=SVLT[c.type]; if(!T||!T.m) return null; const [w,h,d,col]=T.m, sp=SVHS_CT[c.type]||{hp:Math.round(clamp(60+w*h*d*110,50,380)),mat:/metal|geladeira|arsenal|armario_pol|armario_mil|caixa_mil|armario_bomb|armario_med|prateleira|arquivo|caixa_ferr/.test(c.type)?'metal':'wood'};
  return {k:'c:'+svSvCK(c),t:'c',c,n:T.n,mat:sp.mat,max:sp.hp,fp:svHsFp(c.x,c.z,c.ry,w,d),h,x:c.x,z:c.z,col:col||0x6a4a30,col2:svHsSh(col||0x6a4a30,0.7)}; }
function svHsTD(it,ck){ const sp=SVHS_DM[it.m]; return {k:'d:'+ck+'|'+svHsR10(it.x)+','+svHsR10(it.z)+'|'+it.m,t:'d',it,ck,n:sp.n,mat:sp.mat,max:sp.hp,fp:[it.x-sp.r,it.z-sp.r,it.x+sp.r,it.z+sp.r],h:sp.h,x:it.x,z:it.z,col:sp.col,col2:svHsSh(sp.col,0.7),boom:sp.boom}; }
function svHsTL(it,ck){ const cb=it.cb, fp=[cb[0],cb[2],cb[1],cb[3]], a=(fp[2]-fp[0])*(fp[3]-fp[1]), mat=it.k==='colchao'?'soft':SVHS_LM.test(it.k)?'metal':'wood';
  return {k:'l:'+ck+'|'+svHsR10(it.x)+','+svHsR10(it.z)+'|'+it.k,t:'l',it,ck,n:SVHS_LN[it.k]||'Móvel',mat,max:Math.round(clamp(60+a*70,60,400)),fp,h:1,x:it.x,z:it.z,col:mat==='metal'?0x8a8e92:0x6a4a30,col2:mat==='metal'?0x5a5e62:0x4a3220}; }
function svHsPoleAt(u,v){ if(u<1||v<1||u>=SV.CW-1||v>=SV.CH-1) return null; const k=v*SV.CW+u; if(SV.GK[k]!==SVG.side||(u+v)%12!==0||SV.SK[k]!==SVS.none||(SV.poleGone&&SV.poleGone.has(k))) return null;
  const rd=[[1,0],[-1,0],[0,1],[0,-1]].find(([a,c])=>SV.GK[(v+c)*SV.CW+u+a]===SVG.road); if(!rd) return null; const x=(u+SV.OX)*S+S/2+rd[0]*0.7, z=v*S+S/2+rd[1]*0.7;
  return {k:'p:'+k,t:'p',cell:k,rd,n:'Poste',mat:'pole',max:260,fp:[x-0.2,z-0.2,x+0.2,z+0.2],h:5.2,x,z,col:0x6a6e70,col2:0x4a4e50}; }
function svHsTargets(x,z){ const out=[], cu=Math.floor(x/S)-SV.OX, cv=Math.floor(z/S), ci=Math.floor(cu/SV.CK), cj=Math.floor(cv/SV.CK);
  for(let a=-1;a<=1;a++) for(let c=-1;c<=1;c++){ const ck=(ci+a)+','+(cj+c);
    for(const g of SVHS.byChunk.get(ck)||[]) if(!g.dead) out.push(svHsTG(g));
    for(const q of SVC.byChunk.get(ck)||[]){ if(q.hc||q.hg||q.up||q.car||q._car0||SVHS_CX.has(q.type)) continue; const T=svHsTC(q); if(T) out.push(T); }
    for(const it of SVDC.byChunk.get(ck)||[]) if(it.m&&!it.hg&&!it.hs&&SVHS_DM[it.m]) out.push(svHsTD(it,ck));
    for(const it of SVLC.byChunk.get(ck)||[]) if(it.cb&&!it.hs&&!/grade|cela|caminhao/.test(it.k)) out.push(svHsTL(it,ck)); }
  for(let v=cv-3;v<=cv+3;v++) for(let u=cu-3;u<=cu+3;u++){ const T=svHsPoleAt(u,v); if(T) out.push(T); }
  return out; }
/* o que está na mira (para na primeira parede) */
function svHsAim(reach){ if(typeof SVUP!=='undefined'&&SVUP.on) return null; const L=svHsTargets(P.pos.x,P.pos.z); if(!L.length) return null; const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
  for(let d=0.2;d<=reach;d+=0.06){ const x=P.pos.x+fx*d, z=P.pos.z+fz*d, gx=Math.floor(x/S), gz=Math.floor(z/S); if(!inB(gx,gz)) return null;
    for(const T of L){ const f=T.fp; if(x>=f[0]-0.04&&x<=f[2]+0.04&&z>=f[1]-0.04&&z<=f[3]+0.04){ T.hx=x; T.hz=z; T.d=d; return T; } }
    const c=grid[gz][gx]; if(c==='.'||c==='o') continue; const B=CELLBOX.get(gz*MW+gx); if(B===undefined) return null; if(B===null) continue; const Q=Array.isArray(B[0])?B:[B];
    for(const q of Q) if(x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3]) return null; }
  return null; }
function svHsFind(key){ const t=key[0], rest=key.slice(2);
  if(t==='g'){ const g=SVHS.grp.get(rest); return g&&!g.dead?svHsTG(g):null; }
  if(t==='c'){ const c=SVC.list.find(q=>!q.hc&&svSvCK(q)===rest); return c?svHsTC(c):null; }
  if(t==='d'||t==='l'){ const [ck,xz,m]=rest.split('|'), L=(t==='d'?SVDC:SVLC).byChunk.get(ck)||[]; for(const it of L){ if((t==='d'?it.m:it.k)!==m||svHsR10(it.x)+','+svHsR10(it.z)!==xz) continue; if(t==='d'&&SVHS_DM[it.m]) return svHsTD(it,ck); if(t==='l'&&it.cb) return svHsTL(it,ck); } return null; }
  if(t==='p'){ const k=+rest; return svHsPoleAt(k%SV.CW,(k/SV.CW)|0); }
  return null; }
function svHsCRemove(c){ try{ if(typeof SVI!=='undefined'&&SVI.open&&SVI.cont===c) svInvClose(); }catch(e){}
  const i=SVC.list.indexOf(c); if(i>=0) SVC.list.splice(i,1); const L=SVC.byChunk.get(svCK(c.u,c.v)); if(L){ const j=L.indexOf(c); if(j>=0) L.splice(j,1); } if(SVC.near===c) SVC.near=null; }
function svHsRebuild(keys){ if(!keys.size) return; if(SVHS.qk){ for(const k of keys) SVHS.qk.add(k); return; } try{ svWdRebuild([...keys]); }catch(e){ console.warn('[Bunker] casas: pedaço',e); } }

/* ---------------- som e efeito do golpe ---------------- */
function svHsHitFx(T,x,y,z,big){ const m=T.mat; try{
  if(m==='wood'){ emit('wood',x,y,z,big?12:6,3,0.7,9); Snd.impact('wood',x,z,1.2); if(big) Snd.sample('wood_break',{vol:0.9,rate:0.9+Math.random()*0.2,x,z,range:45}); }
  else if(m==='metal'||m==='pole'){ emit('spark',x,y,z,big?12:6,4,0.35,9); Snd.impact('metal',x,z,1.1); Snd.sample(big?'door_metal':'hit_metal',{vol:0.8,rate:(big?0.7:0.8)+Math.random()*0.3,x,z,range:45}); }
  else if(m==='soft'){ emit('dust',x,y,z,big?8:4,1.5,0.8,2); Snd.sample(big?'cloth':'hit_punch',{vol:0.6,rate:0.7,x,z,range:20}); }
  else if(m==='glass'){ emit('glass',x,y,z,big?16:8,3,0.6,9); if(big) svZGlassSnd(x,z,0.9); else Snd.impact('metal',x,z,0.5); }
  else { emit('chip',x,y,z,big?14:8,3,0.6,9); Snd.impact('wood',x,z,1); if(big) svZGlassSnd(x,z,0.6); } }catch(e){} }
function svHsDebris(T,cap){ const fp=T.fp, w=Math.max(0.15,fp[2]-fp[0]), d=Math.max(0.15,fp[3]-fp[1]), h=T.h||0.8, R=Math.random, wood=T.mat==='wood'||T.mat==='soft';
  let n=clamp(Math.round(w*d*h*5)+2,2,6); if(cap) n=Math.min(n,cap); if(T.mat==='glass') n=1;
  for(let i=0;i<n;i++) try{ svDbSpawn({x:T.x+(R()-0.5)*w*0.6,y:0.15+R()*h*0.7,z:T.z+(R()-0.5)*d*0.6,sx:clamp(w*(0.25+R()*0.35),0.08,0.9),sy:clamp(h*(0.12+R()*0.25),0.05,0.5),sz:clamp(d*(0.3+R()*0.4),0.08,0.8),
    ry:R()*6.28,rx:(R()-0.5)*0.8,cp:i%2?T.col2:T.col,cc:svHsSh(T.col,0.7),vx:(R()-0.5)*2.6,vy:1.2+R()*2.2,vz:(R()-0.5)*2.6,wx:(R()-0.5)*6,wy:(R()-0.5)*5,wz:(R()-0.5)*6,den:wood?600:T.mat==='metal'?2400:1500,sf:wood?'wood':'chip'}); }catch(e){ break; } }

/* ---------------- quebrar ---------------- */
/* src: 'me' (eu quebrei: solta o que tinha dentro e manda para os outros) · 'net' (outro jogador) · 'load' (jogo salvo, sem efeito) */
function svHsBreak(T,src){ const quiet=src==='load', mine=src==='me', keys=new Set(), pool=[];
  if(T.t==='p') return svHsPoleFall(T,src);
  if(T.t==='g'){ const g=T.g; if(g.dead) return false; g.dead=true; SVHS.dirty=true; SVHS.dirtyB.add(g.b);
    for(const [kind,k,it] of g.items){ const L=(kind==='l'?SVLC:SVDC).byChunk.get(k); if(L){ const i=L.indexOf(it); if(i>=0) L.splice(i,1); } keys.add(k); }
    for(const [k,bx] of g.boxes){ const L=SVLC.boxes.get(k); if(L){ const i=L.indexOf(bx); if(i>=0) L.splice(i,1); } }
    for(const c of g.cs){ if(!SVC.list.includes(c)) continue; if(mine){ if(!c.items) c.items=svRoll(c.type); pool.push(...c.items); } svHsCRemove(c); keys.add(svCK(c.u,c.v)); } }
  else if(T.t==='c'){ const c=T.c; if(!SVC.list.includes(c)) return false; if(mine){ if(!c.items) c.items=svRoll(c.type); pool.push(...c.items); } svHsCRemove(c); keys.add(svCK(c.u,c.v)); SVHS.rm.push({t:'c',c}); }
  else { const M=(T.t==='d'?SVDC:SVLC).byChunk, L=M.get(T.ck)||[], i=L.indexOf(T.it); if(i<0) return false; L.splice(i,1); keys.add(T.ck); let bk=null, bx=null;
    if(T.t==='l'&&T.it.cb) for(const [k2,B] of SVLC.boxes){ const j=B.indexOf(T.it.cb); if(j>=0){ B.splice(j,1); bk=k2; bx=T.it.cb; break; } }
    SVHS.rm.push({t:T.t,k:T.ck,it:T.it,bk,bx}); }
  SVHS.gone.add(T.k); SVHS.hp.delete(T.k); svHsRebuild(keys);
  if(quiet) return true;
  svHsDebris(T); svHsHitFx(T,T.x,Math.min(1,(T.h||0.8)*0.6),T.z,true); try{ wPuff(T.x,0.4,T.z,2,0x6a6050,0.4,1.4,0.3,0.45); }catch(e){}
  try{ svNoise(T.x,T.z,T.boom?60:24,'bater'); }catch(e){}
  if(T.boom){ try{ explode({x:T.x,y:0.4,z:T.z},4.2,240,'gren',true); }catch(e){ console.warn('[Bunker] botijão',e); } }
  if(mine){ const drop=[], R=Math.random, vol=(T.fp[2]-T.fp[0])*(T.fp[3]-T.fp[1])*(T.h||0.8);
    for(const [id,a,b,p] of SVHS_DROP[T.mat]||[]){ if(!SVIT[id]||R()>p) continue; drop.push({id,q:a+Math.floor(R()*(b-a+1))+(vol>0.6&&p>=0.9?1:0),rv:0}); }
    for(const it of pool) if(it&&it.id){ it.rv=0; drop.push(it); }
    if(drop.length) try{ const pl=svPileAt(T.x,T.z,'escombros'); for(const it of drop) svStackIn(pl.items,it); }catch(e){ console.warn('[Bunker] casas: entulho',e); }
    try{ svCoSend('svhs',[T.k]); }catch(e){} }
  return true; }

/* ---------------- poste que tomba ---------------- */
function svHsPoleFall(T,src,dir){ const k=T.cell; if(SV.poleGone&&SV.poleGone.has(k)) return false; (SV.poleGone||(SV.poleGone=new Set())).add(k);
  let dx, dz; if(dir){ dx=dir[0]; dz=dir[1]; } else { dx=T.x-P.pos.x; dz=T.z-P.pos.z; } const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
  SVHS.gone.add(T.k); SVHS.hp.delete(T.k); SVHS.pdir.set(k,[Math.round(dx*100)/100,Math.round(dz*100)/100]);
  const u=k%SV.CW, v=(k/SV.CW)|0; svHsRebuild(new Set([svCK(u,v)]));
  const M=svMats(), pv=new THREE.Group(), rd=T.rd, PM=SVHS.pm||(SVHS.pm={m:M.metal.clone(),l:M.lampHead.clone()}); for(const q of [PM.m,PM.l]) q.vertexColors=false;   /* materiais próprios: o r128 reaproveita o programa com cor por instância */ pv.position.set(T.x,0,T.z);
  const add=(geo,mat,x,y,z,sx,sy,sz)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; pv.add(m); };
  add(M.box,PM.m,0,2.6,0,0.12,5.2,0.12); add(M.box,PM.m,rd[0]*0.6,5.15,rd[1]*0.6,rd[0]?1.3:0.08,0.08,rd[1]?1.3:0.08); add(M.box,PM.l,rd[0]*1.15,5.05,rd[1]*1.15,rd[0]?0.45:0.3,0.14,rd[0]?0.3:0.45);
  MAPG.surv.add(pv); const F={k,pv,dx,dz,ax:new THREE.Vector3(dz,0,-dx),th:0.02,w:0.12,te:Math.PI/2-0.025,ph:0,x:T.x,z:T.z,src};
  if(src==='load'){ F.th=F.te; F.ph=2; pv.quaternion.setFromAxisAngle(F.ax,F.th); SVHS.poles.push(F); return true; }
  SVHS.fall.push(F); try{ svWdCreak(T.x,T.z,1.1); Snd.sample('door_metal',{vol:0.9,rate:0.55,x:T.x,z:T.z,range:60}); emit('spark',T.x,0.6,T.z,14,4,0.5,9); }catch(e){}
  if(src==='me'){ try{ svCoSend('svhs',[T.k,Math.round(dx*100),Math.round(dz*100)]); }catch(e){} if(Math.hypot(T.x-P.pos.x,T.z-P.pos.z)<20) toast('O poste está caindo!'); }
  return true; }
function svHsPoleLand(F){ const {x,z,dx,dz}=F, tx=x+dx*5.2, tz=z+dz*5.2, d=Math.hypot(tx-P.pos.x,tz-P.pos.z);
  try{ Snd.sample('hit_metal',{vol:1,rate:0.5,x:tx,z:tz,range:70}); Snd.sample('body_fall',{vol:0.9,rate:0.6,x:tx,z:tz,range:70}); Snd.impact('metal',tx,tz,1.6); svZGlassSnd(x+dx*5,z+dz*5,1); }catch(e){}
  try{ shake(clamp(0.45*(1-d/28),0,0.45)); emit('spark',tx,0.3,tz,20,5,0.6,9); emit('glass',tx,0.2,tz,10,3,0.6,9); for(let i=0;i<5;i++){ const t=1+Math.random()*4; wPuff(x+dx*t,0.2,z+dz*t,1,0x7a7266,0.35,1.5,0.3,0.45); } }catch(e){}
  try{ svNoise(tx,tz,45,'bater'); }catch(e){}
  if(F.src==='load') return; const under=(px,pz)=>{ const qx=px-x, qz=pz-z, al=qx*dx+qz*dz, lat=Math.abs(qx*dz-qz*dx); return al>0.3&&al<5.6&&lat<0.7; };
  for(const zz of zombies.slice()){ if(zz.dead||!under(zz.pos.x,zz.pos.z)) continue; try{ damageZombie(zz,400,'body','fall',new THREE.Vector3(zz.pos.x,1,zz.pos.z)); }catch(e){} }
  if(F.src==='me'||F.src==='net') if(under(P.pos.x,P.pos.z)&&G.state==='playing'){ try{ hurtPlayer(25); }catch(e){} toast('O poste caiu em cima de você!',{bad:true}); } }
function svHsPoleFrame(dt){ for(const F of SVHS.fall.slice()){
    if(F.ph===0){ F.w+=(2.6*Math.sin(F.th)+0.3)*dt; F.th+=F.w*dt; if(F.th>=F.te){ F.th=F.te; F.w=-F.w*0.12; F.ph=1; try{ svHsPoleLand(F); }catch(e){ console.warn('[Bunker] poste',e); } } }
    else { F.w+=3.4*dt; F.th=Math.min(F.te,F.th+F.w*dt); if(F.th>=F.te&&F.w>0){ F.th=F.te; SVHS.fall.splice(SVHS.fall.indexOf(F),1); SVHS.poles.push(F); } }
    F.pv.quaternion.setFromAxisAngle(F.ax,F.th); } }

/* ---------------- golpe: o objeto na frente vem antes da parede de trás ---------------- */
{ const s0=svStrike; svStrike=function(){ if(CUR!=='surv'||!SVHS.on) return s0.apply(this,arguments);
    const M=SVB.melee?SVMEL[SVB.melee.id]:null, reach=(M?1.75+M.reach:SVPUNCH.reach)+0.1; let T=null; try{ T=svHsAim(reach); }catch(e){ console.warn('[Bunker] casas: mira',e); }
    let r; if(T){ const a=svWdAim, b=svTrAim, c=svTrLogAim; svWdAim=()=>null; svTrAim=()=>null; svTrLogAim=()=>null; try{ r=s0.apply(this,arguments); } finally{ svWdAim=a; svTrAim=b; svTrLogAim=c; } }
    else r=s0.apply(this,arguments);
    if(r||!T) return r;
    try{ const id=SVB.melee?SVB.melee.id:null, tb=id?(SVHST[id]||{wood:0.4,soft:0.4,metal:0.25,cer:0.4,glass:0.8,pole:0.1}):null; let dmg=0;
      if(M) dmg=55*M.dmg*(tb[T.mat]||0); else if((T.mat==='soft'||T.mat==='glass'||T.mat==='wood')&&T.max<=45) dmg=SVPUNCH.dmg*0.6;
      const hx=T.hx, hz=T.hz, hy=clamp((T.h||0.8)*0.6,0.3,1.2);
      if(dmg<=0){ try{ Snd.sample('hit_punch',{vol:0.6,rate:0.7}); Snd.impact(T.mat==='metal'||T.mat==='pole'?'metal':'wood',hx,hz,0.5); shake(0.05); }catch(e){}
        if(G.t>(SVHS.hintT||0)){ SVHS.hintT=G.t+15; toast(M?`${M.n} não dá conta disso. Um machado ou uma marreta quebram.`:'Com a mão não dá. Um machado ou uma marreta quebram.'); } return true; }
      let hp=SVHS.hp.has(T.k)?SVHS.hp.get(T.k):T.max; hp-=dmg; svHsHitFx(T,hx,hy,hz,false); try{ svNoise(P.pos.x,P.pos.z,16); }catch(e){} shake(0.09);
      if(hp<=0){ try{ svWdBar(T.n,0); }catch(e){} svHsBreak(T,'me'); } else { SVHS.hp.set(T.k,hp); try{ svWdBar(T.n,hp/T.max); }catch(e){} }
      if(tb&&(tb[T.mat]||0)<0.3&&G.t>(SVHS.hintT||0)){ SVHS.hintT=G.t+20; toast('Isso mal arranha. Um machado ou uma marreta rendem mais.'); }
      if(M&&SVB.melee){ SVB.melee.dur-=1; if(SVB.melee.dur<=0){ const nm=M.n; SVB.melee=null; banner(nm+' quebrou','Voltou para os punhos','red'); try{ Snd.sample('wood_break',{vol:0.9}); }catch(e){} } try{ svHandsHud(); }catch(e){} } }catch(e){ console.warn('[Bunker] casas: golpe',e); }
    return true; }; }

/* ---------------- casa que desaba: os móveis daqui voam em pedaços certos ---------------- */
{ const p0=svDbPurge; svDbPurge=function(b,spawn){ try{ let n=0; for(const g of SVHS.grp.values()){ if(g.b!==b.n||g.dead) continue; const T=svHsTG(g); g.dead=true; SVHS.dirty=true; SVHS.dirtyB.add(b.n);
      if(spawn&&n<36&&(g.h>=0.5||(g.fp[2]-g.fp[0])*(g.fp[3]-g.fp[1])>0.3)){ const c=Math.min(2,36-n); svHsDebris(T,c); n+=c; } } }catch(e){ console.warn('[Bunker] casas: desabar',e); }
    return p0.apply(this,arguments); }; }

/* ---------------- construir: não deixa pôr peça em cima de móvel grande ---------------- */
function svHsBlocks(gx,gz){ const x0=gx*S+0.3, x1=gx*S+S-0.3, z0=gz*S+0.3, z1=gz*S+S-0.3, cu=gx-SV.OX, ci=Math.floor(cu/SV.CK), cj=Math.floor(gz/SV.CK);
  for(let a=-1;a<=1;a++) for(let c=-1;c<=1;c++) for(const g of SVHS.byChunk.get((ci+a)+','+(cj+c))||[]){ if(g.dead||g.h<0.5) continue; const f=g.fp; if(f[0]<x1&&f[2]>x0&&f[1]<z1&&f[3]>z0) return g; }
  return null; }
{ const c0=svCanPlace; svCanPlace=function(x,z){ const r=c0.apply(this,arguments); if(!r||CUR!=='surv'||!SVHS.on) return r; try{ const g=svHsBlocks(x,z); if(g){ SVHS.blk=g; SVHS.blkT=G.t; return false; } }catch(e){} return r; }; }
/* aviso do porquê (o 93 só diz "sem espaço aqui") */
v9On('frame',()=>{ if(CUR!=='surv'||!SVHS.blk) return; if(G.t-SVHS.blkT>0.3){ SVHS.blk=null; return; } if(G.t>(SVHS.blkHint||0)&&IN.fire){ SVHS.blkHint=G.t+6; toast(`${SVHS.blk.n} no caminho. Quebre com o machado para construir aqui.`); } });

/* ---------------- campanha nova / cidade nova ---------------- */
function svHsRefurnish(){ if(!SVHS.dirty) return; SVHS.dirty=false; const bs=SVHS.dirtyB, keys=new Set();
  const addB=()=>{ for(const g of SVHS.grp.values()) if(bs.has(g.b)) for(const q of g.items) keys.add(q[1]); for(const c of SVC.list) if(c.hc&&bs.has(c.b)) keys.add(svCK(c.u,c.v)); };
  addB(); for(const c of SVC.list.slice()) if(c.hc) svHsCRemove(c);
  for(const M of [SVLC.byChunk,SVDC.byChunk]) for(const [k,L] of M){ const keep=L.filter(it=>!it.hs); if(keep.length!==L.length) M.set(k,keep); }
  for(const [k,L] of SVLC.boxes){ const keep=L.filter(b=>!b.hs); if(keep.length!==L.length) SVLC.boxes.set(k,keep); }
  svHsFurnish(); addB(); SVHS.dirtyB=new Set(); for(const k of [...SVHS.gone]) if(k[0]==='g') SVHS.gone.delete(k);
  svHsDrop(keys); }
function svHsDrop(keys){ for(const key of keys){ const c=SV.chunks.get(key); if(!c) continue; MAPG.surv.remove(c.g); try{ svDispose(c.g); }catch(e){} SV.chunks.delete(key); } if(keys.size) try{ svChunksFrame(true); }catch(e){} }
function svHsClearPoles(){ for(const F of SVHS.fall.concat(SVHS.poles)){ MAPG.surv.remove(F.pv); } SVHS.fall=[]; SVHS.poles=[]; }
function svHsRestore(){ const keys=new Set();
  for(const q of SVHS.rm){ if(q.t==='c'){ q.c.items=null; q.c.seen=false; svcAdd(q.c); keys.add(svCK(q.c.u,q.c.v)); continue; }
    const M=(q.t==='d'?SVDC:SVLC).byChunk; let a=M.get(q.k); if(!a) M.set(q.k,a=[]); a.push(q.it); keys.add(q.k); if(q.bx){ let b=SVLC.boxes.get(q.bk); if(!b) SVLC.boxes.set(q.bk,b=[]); b.push(q.bx); } }
  SVHS.rm=[]; if(SV.poleGone){ for(const k of SV.poleGone) keys.add(svCK(k%SV.CW,(k/SV.CW)|0)); SV.poleGone.clear(); } svHsClearPoles();
  SVHS.gone.clear(); SVHS.hp.clear(); SVHS.pdir.clear(); svHsDrop(keys); }
/* depois que o A6 devolve as paredes (a planta dos móveis depende delas) e antes do jogo salvo ser aplicado (A8) */
{ const r0=svWdRestore; svWdRestore=function(){ const r=r0.apply(this,arguments); try{ svHsRestore(); svHsRefurnish(); }catch(e){ console.warn('[Bunker] casas: devolver',e); } return r; }; }
{ const g0=svGen; svGen=function(){ try{ svHsClearPoles(); SVHS.rm=[]; SVHS.gone.clear(); SVHS.hp.clear(); SVHS.pdir.clear(); if(SV.poleGone) SV.poleGone.clear(); SVHS.dirty=false; SVHS.dirtyB.clear(); }catch(e){} return g0.apply(this,arguments); }; }

/* ---------------- salvar e continuar ---------------- */
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ if(d&&SVHS.gone.size){ d.hob=[...SVHS.gone]; d.hpd=[...SVHS.pdir]; } }catch(e){ console.warn('[Bunker] salvar casas',e); } return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments);
    try{ if(d&&d.hob&&d.hob.length){ SVHS.qk=new Set(); const pd=new Map(d.hpd||[]);
        for(const key of d.hob){ const T=svHsFind(key); if(!T) continue; if(T.t==='p') svHsPoleFall(T,'load',pd.get(T.cell)||[0,1]); else svHsBreak(T,'load'); }
        const ks=SVHS.qk; SVHS.qk=null; svHsRebuild(ks); } }catch(e){ SVHS.qk=null; console.warn('[Bunker] continuar: casas',e); }
    return r; }; }

/* ---------------- cooperativo ---------------- */
svCoRecv('svhs',a=>{ const T=svHsFind(String(a[0])); if(!T) return; if(T.t==='p') svHsPoleFall(T,'net',[(+a[1]||0)/100,(+a[2]||100)/100]); else svHsBreak(T,'net'); });
{ const l0=svCoLog; svCoLog=function(t,a){ if(t==='svhs'){ const L=SVCO.log, k='h'+a[0]; L.delete(k); L.set(k,[t].concat(a)); return; } return l0.apply(this,arguments); }; }
{ const w0=svMwLogWorld; svMwLogWorld=function(){ const r=w0.apply(this,arguments); try{ for(const k of SVHS.gone){ if(k[0]==='p'){ const q=SVHS.pdir.get(+k.slice(2))||[0,1]; svCoLog('svhs',[k,Math.round(q[0]*100),Math.round(q[1]*100)]); } else svCoLog('svhs',[k]); } }catch(e){} return r; }; }

/* ---------------- moscas e zumbido perto dos corpos ---------------- */
function svHsFlyInit(){ if(SVHS.fly) return SVHS.fly; const N=54, g=new THREE.BufferGeometry(), pos=new Float32Array(N*3); g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.PointsMaterial({color:0x0c0c0c,size:0.035,sizeAttenuation:true}); const p=new THREE.Points(g,m); p.frustumCulled=false; p.visible=false; MAPG.surv.add(p);
  const ph=[]; for(let i=0;i<N;i++) ph.push([Math.random()*6.28,1.4+Math.random()*2.2,0.2+Math.random()*0.35,Math.random()*6.28,(Math.random()<0.5?-1:1)]); SVHS.fly={p,pos,ph,N,near:[],t:0}; return SVHS.fly; }
v9On('frame',dt=>{ if(CUR!=='surv'||!SV.gen) return; dt=Math.min(dt||0.016,0.1);
  if(SVHS.fall.length) try{ svHsPoleFrame(dt); }catch(e){ console.warn('[Bunker] poste',e); }
  const F=svHsFlyInit(); F.t-=dt; if(F.t<=0){ F.t=0.5; F.near=SVHS.corpses.filter(c=>c.st<3&&Math.abs(c.x-P.pos.x)<14&&Math.abs(c.z-P.pos.z)<14&&SVC.list.some(q=>q.type==='cadaver'&&Math.abs(q.x-c.x)<0.05&&Math.abs(q.z-c.z)<0.05)).sort((a,b)=>Math.hypot(a.x-P.pos.x,a.z-P.pos.z)-Math.hypot(b.x-P.pos.x,b.z-P.pos.z)).slice(0,3); }
  const up=typeof SVUP!=='undefined'&&SVUP.on; if(!F.near.length||up){ F.p.visible=false; return; } F.p.visible=true; const T=G.t, n=F.near.length;
  for(let i=0;i<F.N;i++){ const c=F.near[i%n], q=F.ph[i], a=q[0]+T*q[1]*q[4], r=q[2]+0.18*Math.sin(T*1.7+q[3]); F.pos[i*3]=c.x+Math.cos(a)*r+Math.sin(T*5+i)*0.03; F.pos[i*3+1]=c.y+0.25+0.3*Math.abs(Math.sin(T*1.3+q[3]))+Math.sin(T*9+i)*0.02; F.pos[i*3+2]=c.z+Math.sin(a)*r; }
  F.p.geometry.attributes.position.needsUpdate=true;
  SVHS.buzzT-=dt; if(SVHS.buzzT<=0){ SVHS.buzzT=1.1+Math.random()*0.5; const c=F.near[0]; if(Math.hypot(c.x-P.pos.x,c.z-P.pos.z)<7) try{ const sp=svWdSp(c.x,c.z,9); if(sp.vol>0.03) Snd.prio(()=>{ const o=Snd.out(0.3*sp.vol,sp.pan,0.3,2600); if(!o) return; const t=Snd.now;
      for(let i=0;i<3;i++) Snd.oscTo(o,{t:t+i*0.33+Math.random()*0.2,type:'sawtooth',freq:180+Math.random()*70,dur:0.35+Math.random()*0.45,gain:0.03,attack:0.08}); }); }catch(e){} } });

/* ---------------- console ---------------- */
CMDS.sv_casas={cheat:1,d:'sv_casas [modelo|jeito] · vai até uma casa nova (tradicional, corredor, integrada, servico, copa, suite · normal, familia, idosos, saqueada, barricada, acumulador, chacina) e conta o que tem',f:a=>{
  if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } const t=String(a[0]||'').toLowerCase(), L=SV.bld.filter(b=>b.hplan&&(!t||b.hplan===t||b.theme===t));
  cprint('plantas: '+Object.entries(SVHS.stat).map(([k,v])=>SVHS_PN[k]+' '+v).join(' · ')+' · objetos: '+SVHS.n+' · móveis que quebram: '+SVHS.grp.size+' · corpos: '+SVHS.corpses.length);
  if(!t) return; if(!L.length){ cprint('nenhuma casa assim','err'); return; } const b=L.sort((p,q)=>Math.hypot((p.x0+SV.OX)*S-P.pos.x,p.z0*S-P.pos.z)-Math.hypot((q.x0+SV.OX)*S-P.pos.x,q.z0*S-P.pos.z))[0];
  const [du,dv]=b.door, o=b.side===0?[0,-1]:[0,1]; P.pos.set((du+SV.OX)*S+S/2,0,dv*S+S/2+o[1]*1.6); P.y=0; P.yaw=b.side===0?Math.PI:0; try{ resetMotion(); }catch(e){} flowDirty=true;
  cprint(`${SVHS_PN[b.hplan]} · ${(SVHS_TH[b.theme]||{}).n} · cômodos: ${b.rooms.map(r=>r.t).join(', ')}`); }};
CMDS.sv_destruir={cheat:1,d:'sv_destruir · machado na mão e diz o que está na mira (móveis, lixeiras, tambores, postes quebram)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  if(SVB.melee&&SVB.melee.id!=='machado') svBagAdd(SVB.melee); SVB.melee={id:'machado',dur:SVMEL.machado.dur}; try{ svHandsHud(); }catch(e){}
  const T=svHsAim(3.2); cprint(T?`na mira: ${T.n} (${T.mat}, vida ${Math.round(SVHS.hp.has(T.k)?SVHS.hp.get(T.k):T.max)}/${T.max})`:'nada que quebre na mira · quebrados: '+SVHS.gone.size); }};
