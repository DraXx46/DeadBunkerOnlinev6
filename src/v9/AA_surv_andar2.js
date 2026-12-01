/* ================= v9 · SOBREVIVÊNCIA · SEGUNDO ANDAR POR DENTRO (SOBRADOS) =================
   · o sobrado (81 svSobrado) que tem lugar para a escada ganha o andar de cima de verdade: escada de 3 células encostada numa parede
     de fora (16 degraus, corrimão), vão no forro, piso de tábua, forro de cima, parede dividindo dois quartos com porta, cama e
     móvel com coisas para achar em cada quarto, e as janelas da fachada viram vão (dá para olhar e atirar lá de cima)
   · a grade do jogo só tem um andar: o de cima é uma "camada" à parte. SVUP.on = sobrado onde o jogador está em cima (passa da
     metade da escada = em cima). Em cima valem as caixas do andar (svUpCollide), o chão é WH (embrulho de floorAt), o tiro anda pelas
     caixas 3D do andar e sai pela janela (embrulho de rayWall), e só se mexe no que é do mesmo andar (interação, recipientes, montes)
   · zumbis: os de baixo vão até o pé da escada quando você está em cima (campo de fluxo e alvo trocados) e sobem; os de cima descem
     quando você desce; ninguém bate através do piso (tzCanHit). Alguns sobrados já têm zumbi lá em cima (por campanha)
   · se o telhado cai (A6), o andar de cima cai junto: quem estiver lá em cima cai e se machuca, os móveis vão para o chão
   · salvar (A8): d.up (sobrado onde estava em cima) e d.upPiles (montes lá em cima) */
const SVUP={on:null,zc:null,near:[],nearT:0,gb:[],plans:[],msgT:-99,last:null};
const SVUPH=2.9;   /* altura do andar de cima (a mesma do 81) */

/* ---------------- planta ---------------- */
function svUpRects(x0,z0,x1,z1,h){ if(!h) return [[x0,z0,x1,z1]]; const out=[], hx0=Math.max(x0,h[0]), hx1=Math.min(x1,h[2]), hz0=Math.max(z0,h[1]), hz1=Math.min(z1,h[3]);
  if(hx0>=hx1||hz0>=hz1) return [[x0,z0,x1,z1]];
  if(hx0>x0) out.push([x0,z0,hx0,z1]); if(hx1<x1) out.push([hx1,z0,x1,z1]); if(hz0>z0) out.push([hx0,z0,hx1,hz0]); if(hz1<z1) out.push([hx0,hz1,hx1,z1]); return out; }
function svUpIn(r,x,z,m){ m=m||0; return x>r[0]-m&&x<r[2]+m&&z>r[1]-m&&z<r[3]+m; }
function svUpHash(n,k){ let h=Math.imul((n|0)+1,2654435761)^Math.imul(k+7,0x5bd1e995)^Math.imul((SV.seed|0)+3,40503); h^=h>>>15; h=Math.imul(h,2246822519); h^=h>>>13; return h>>>0; }
function svUpPlan(b){ if(!b) return null; if(b._up!==undefined) return b._up; b._up=null; if(b.type!=='casa'||!b.rooms||typeof svSobrado!=='function'||!svSobrado(b)) return null;
  const W=SV.CW, H=SV.CH, id=(u,v)=>v*W+u, inn=(u,v)=>u>=0&&v>=0&&u<W&&v<H;
  const none=(u,v)=>inn(u,v)&&SV.SK[id(u,v)]===SVS.none&&SV.BI[id(u,v)]===b.n, wallAt=(u,v)=>inn(u,v)&&(SV.SK[id(u,v)]===SVS.wall||SV.SK[id(u,v)]===SVS.win);
  const pass=(u,v)=>none(u,v)&&((wallAt(u-1,v)&&wallAt(u+1,v))||(wallAt(u,v-1)&&wallAt(u,v+1))); const [du,dv]=b.door||[-99,-99]; const cands=[];
  for(const r of b.rooms){ const opts=[]; if(r.x0===b.x0+1) opts.push({ax:'z',fix:b.x0+1,a0:r.z0,a1:r.z1,wl:-1}); if(r.x1===b.x1-1) opts.push({ax:'z',fix:b.x1-1,a0:r.z0,a1:r.z1,wl:1});
    if(r.z0===b.z0+1) opts.push({ax:'x',fix:b.z0+1,a0:r.x0,a1:r.x1,wl:-1}); if(r.z1===b.z1-1) opts.push({ax:'x',fix:b.z1-1,a0:r.x0,a1:r.x1,wl:1});
    for(const o of opts){ const wide=o.ax==='z'?r.x1-r.x0+1:r.z1-r.z0+1; if(wide<3||o.a1-o.a0+1<4) continue; const cell=a=>o.ax==='z'?[o.fix,a]:[a,o.fix];
      for(const dir of [1,-1]) for(let s0=o.a0;s0<=o.a1;s0++){ const cs=[1,2,3].map(k=>s0+dir*k); if(cs.some(c=>c<o.a0||c>o.a1)) continue; const all=[s0,...cs].map(cell);
        if(!all.every(([u,v])=>none(u,v))) continue; if(all.some(([u,v])=>Math.abs(u-du)+Math.abs(v-dv)<=2)) continue;
        let bad=false; for(const [u,v] of all) for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]) if(pass(u+a,v+c)) bad=true; if(bad) continue;
        const [tu,tv]=cell(s0+dir*4); if(tu<=b.x0||tu>=b.x1||tv<=b.z0||tv>=b.z1) continue;
        const wn=cs.some(c=>{ const [u,v]=cell(c), wu=o.ax==='z'?u+o.wl:u, wv=o.ax==='z'?v:v+o.wl; return inn(wu,wv)&&SV.SK[id(wu,wv)]===SVS.win; });
        cands.push({o,dir,s0,cells:cs.map(cell),ap:cell(s0),wn}); } } }
  if(!cands.length) return null;
  const cw=cands.filter(c=>!c.wn), pool=cw.length?cw:cands;   /* prefere parede sem janela (a escada não tampa a janela de baixo) */
  const C=pool[svUpHash(b.n,1)%pool.length], o=C.o, ins=S/2-SV.WT/2;
  const X0=(b.x0+SV.OX)*S+ins, X1=(b.x1+1+SV.OX)*S-ins, Z0=b.z0*S+ins, Z1=(b.z1+1)*S-ins, IX0=X0+SV.WT, IX1=X1-SV.WT, IZ0=Z0+SV.WT, IZ1=Z1-SV.WT, RT=WH+SVUPH;
  const A=a=>o.ax==='z'?a*S:(a+SV.OX)*S, e0=C.dir>0?A(C.s0+1):A(C.s0), e1=C.dir>0?A(C.s0+4):A(C.s0-3), sg=Math.sign(e1-e0), SW=1.4;
  const pin=o.ax==='z'?(o.wl<0?IX0:IX1):(o.wl<0?IZ0:IZ1), p0=o.wl<0?pin:pin-SW, p1=o.wl<0?pin+SW:pin, po=o.wl<0?p1:p0, pc=(p0+p1)/2;
  const lo=Math.min(e0,e1), hi=Math.max(e0,e1), cor=o.ax==='z'?[p0,lo,p1,hi]:[lo,p0,hi,p1];
  const P2=(a,p)=>o.ax==='z'?{x:p,z:a}:{x:a,z:p};
  const L={b,n:b.n,ax:o.ax,dir:C.dir,e0,e1,len:Math.abs(e1-e0),p0,p1,po,pc,cor,hole:cor.slice(),X0,X1,Z0,Z1,IX0,IX1,IZ0,IZ1,RT,cells:C.cells,ap:C.ap,
    B:P2(e0-sg*0.55,pc),T:P2(e1+sg*0.7,pc),Bc:C.ap,rooms:[],part:null,door:null,ub:[],gbx:[],rb:[],fb:[],furn:[],cont:[],wins:[]};
  /* janelas (as mesmas do desenho) */
  const CX=(X0+X1)/2, CZ=(Z0+Z1)/2, Wd=X1-X0, Dp=Z1-Z0; L.wins=svSobradoWins(b,X0,X1,Z0,Z1,CX,CZ,Wd,Dp);
  /* parede do meio: corta o lado comprido; fica fora do vão da escada */
  const longX=(IX1-IX0)>=(IZ1-IZ0), lenL=longX?IX1-IX0:IZ1-IZ0, a0L=longX?IX0:IZ0;
  const szr=[Math.min(cor[0],L.T.x-1.1),Math.min(cor[1],L.T.z-1.1),Math.max(cor[2],L.T.x+1.1),Math.max(cor[3],L.T.z+1.1)];   /* vão + lugar de chegar lá em cima */
  if(lenL>=7){ const hl=longX?[szr[0],szr[2]]:[szr[1],szr[3]]; let m=a0L+lenL/2; if(m>hl[0]-0.6&&m<hl[1]+0.6){ const m1=hl[0]-0.6, m2=hl[1]+0.6; m=(Math.abs(m1-(a0L+lenL/2))<Math.abs(m2-(a0L+lenL/2))&&m1-a0L>3)?m1:(a0L+lenL-m2>3?m2:m1); }
    if(m-a0L>2.6&&a0L+lenL-m>2.6){ const s0=longX?IZ0:IX0, s1=longX?IZ1:IX1, hs=longX?[szr[1],szr[3]]:[szr[0],szr[2]];
      let dc=(s0+s1)/2; if(dc>hs[0]-1.1&&dc<hs[1]+1.1) dc=(hs[0]-s0>s1-hs[1])?(s0+hs[0])/2:(hs[1]+s1)/2; dc=clamp(dc,s0+0.8,s1-0.8);
      L.part={longX,m,s0,s1,d0:dc-0.55,d1:dc+0.55}; L.door=longX?{x:m,z:dc}:{x:dc,z:m};
      L.rooms=longX?[[IX0,IZ0,m-0.1,IZ1],[m+0.1,IZ0,IX1,IZ1]]:[[IX0,IZ0,IX1,m-0.1],[IX0,m+0.1,IX1,IZ1]]; } }
  if(!L.rooms.length) L.rooms=[[IX0,IZ0,IX1,IZ1]];
  /* caixas de colisão de cima (2D) e de baixo (escada) */
  const T=0.1; L.ub.push([X0,Z0,X1,IZ0],[X0,IZ1,X1,Z1],[X0,Z0,IX0,Z1],[IX1,Z0,X1,Z1]);
  if(L.part){ const q=L.part; if(q.longX){ L.ub.push([q.m-0.1,q.s0,q.m+0.1,q.d0],[q.m-0.1,q.d1,q.m+0.1,q.s1]); } else { L.ub.push([q.s0,q.m-0.1,q.d0,q.m+0.1],[q.d1,q.m-0.1,q.s1,q.m+0.1]); } }
  const rail=o.ax==='z'?[po-T/2,lo,po+T/2,hi]:[lo,po-T/2,hi,po+T/2], ebot=o.ax==='z'?[p0,e0-T/2,p1,e0+T/2]:[e0-T/2,p0,e0+T/2,p1], etop=o.ax==='z'?[p0,e1-T/2,p1,e1+T/2]:[e1-T/2,p0,e1+T/2,p1];
  L.ub.push(rail,ebot); L.gbx=[rail,etop];
  /* caixas 3D para o tiro: parede de fora com o vão das janelas, parede do meio, guarda-corpo */
  const sides=[[1,0,-1,Z0,IZ0,X0,X1],[1,0,1,IZ1,Z1,X0,X1],[0,-1,0,X0,IX0,Z0,Z1],[0,1,0,IX1,X1,Z0,Z1]];
  for(const [ax,nx,nz,q0,q1,a0,a1] of sides){ const os=L.wins.filter(w=>w[0]===ax&&w[3]===nx&&w[4]===nz).map(w=>(ax?w[1]:w[2])).sort((a,c)=>a-c); let a=a0;
    const seg=(s0,s1,y0,y1)=>{ if(s1-s0<0.01) return; L.rb.push(ax?[s0,y0,q0,s1,y1,q1]:[q0,y0,s0,q1,y1,s1]); };
    for(const c of os){ seg(a,c-0.5,WH,RT); seg(c-0.5,c+0.5,WH,WH+0.925); seg(c-0.5,c+0.5,WH+2.175,RT); a=c+0.5; } seg(a,a1,WH,RT); }
  if(L.part){ const q=L.part; const add=(s0,s1,y0,y1)=>L.rb.push(q.longX?[q.m-0.1,y0,s0,q.m+0.1,y1,s1]:[s0,y0,q.m-0.1,s1,y1,q.m+0.1]); add(q.s0,q.d0,WH,RT); add(q.d1,q.s1,WH,RT); add(q.d0,q.d1,WH+2.1,RT); }
  L.rb.push(o.ax==='z'?[po-0.03,WH,lo,po+0.03,WH+1.0,hi]:[lo,WH,po-0.03,hi,WH+1.0,po+0.03]);
  /* móveis de cima: cama e um móvel com coisas por quarto, encostados na parede, longe da escada, da porta e das janelas */
  const avoid=[[cor[0]-0.7,cor[1]-0.7,cor[2]+0.7,cor[3]+0.7]]; { const t=L.T; avoid.push([t.x-1.3,t.z-1.3,t.x+1.3,t.z+1.3]); } if(L.door){ const d=L.door; avoid.push([d.x-1.2,d.z-1.2,d.x+1.2,d.z+1.2]); }
  for(const w of L.wins){ const [ax,wx,wz,nx,nz]=w; avoid.push(ax?[wx-0.8,wz-(nz<0?0:1.2),wx+0.8,wz+(nz<0?1.2:0)]:[wx-(nx<0?0:1.2),wz-0.8,wx+(nx<0?1.2:0),wz+0.8]); }
  const ov=(a,c)=>a[0]<c[2]&&a[2]>c[0]&&a[1]<c[3]&&a[3]>c[1];
  L.rooms.forEach((R0,ri)=>{ const spots=[]; for(const [side,nx,nz] of [[0,0,1],[1,0,-1],[2,1,0],[3,-1,0]]){ const along=side<2, A0=along?R0[0]:R0[1], A1=along?R0[2]:R0[3];
      for(let a=A0+0.9;a<=A1-0.9;a+=0.5) spots.push({side,nx,nz,a,w:along?R0[side===0?1:3]:R0[side===2?0:2]}); }
    const pick=(wa,dd,k)=>{ const n=spots.length; for(let i=0;i<n;i++){ const s=spots[(svUpHash(b.n,k*31+ri*7)+i*7)%n]; const along=s.side<2;
        const fp=along?[s.a-wa/2,s.nz>0?s.w:s.w-dd,s.a+wa/2,s.nz>0?s.w+dd:s.w]:[s.nx>0?s.w:s.w-dd,s.a-wa/2,s.nx>0?s.w+dd:s.w,s.a+wa/2];
        if(fp[0]<R0[0]-0.01||fp[2]>R0[2]+0.01||fp[1]<R0[1]-0.01||fp[3]>R0[3]+0.01) continue; if(avoid.some(q=>ov(q,fp))) continue; avoid.push([fp[0]-0.3,fp[1]-0.3,fp[2]+0.3,fp[3]+0.3]);
        return {fp,x:(fp[0]+fp[2])/2,z:(fp[1]+fp[3])/2,ry:along?(s.nz>0?0:Math.PI):(s.nx>0?Math.PI/2:-Math.PI/2),s}; } return null; };
    const bed=pick(1.5,2.1,ri*2+1); if(bed){ L.furn.push({k:'bed',x:bed.x,z:bed.z,ry:bed.ry,fp:bed.fp}); L.fb.push(bed.fp); }
    const ct=svUpHash(b.n,ri+40)%2?'guarda_roupa':'comoda', TT=SVLT[ct]; if(TT){ const sp=pick(TT.m[0]+0.1,TT.m[2]+0.05,ri*2+2); if(sp){ const s=sp.s, along=s.side<2;
        const ix=sp.x+(along?0:s.nx*(TT.m[2]/2+0.45)), iz=sp.z+(along?s.nz*(TT.m[2]/2+0.45):0);
        L.cont.push({type:ct,u:Math.floor(sp.x/S)-SV.OX,v:Math.floor(sp.z/S),b:b.n,room:'quarto',x:sp.x,z:sp.z,ry:sp.ry,ix,iz,items:null,seen:false,up:b.n}); L.fb.push(sp.fp); } } });
  return b._up=L; }
function svUpActive(L){ return !!L&&!L.b.noRoof; }
function svUpRamp(L,x,z){ const a=L.ax==='z'?z:x; return WH*clamp((a-L.e0)/(L.e1-L.e0),0,1); }
function svUpInside(L,x,z){ return x>L.X0&&x<L.X1&&z>L.Z0&&z<L.Z1; }
function svUpStairAt(x,z){ for(const L of SVUP.near) if(svUpIn(L.cor,x,z)) return L; return null; }
function svUpLvZ(z){ if(z.svSt) return z.root&&z.root.position.y>1.6?z.svSt.L:null; return z.svUp||null; }

/* ---------------- na geração: escada fora do caminho dos móveis e móveis de cima ---------------- */
{ const sp=svcPlace; svcPlace=function(){ const mk=[]; SVUP.plans=[];
    try{ for(const b of SV.bld){ const L=svUpPlan(b); if(!L) continue; SVUP.plans.push(L); for(const [u,v] of [L.ap,...L.cells]){ const k=v*SV.CW+u; if(SV.SK[k]===SVS.none){ SV.SK[k]=SVS.wall; mk.push(k); } } } }catch(e){ console.warn('[Bunker] sobrado: planta',e); }
    let r; try{ r=sp.apply(this,arguments); } finally{ for(const k of mk) SV.SK[k]=SVS.none; }
    try{ for(const L of SVUP.plans) for(const c of L.cont){ c.items=null; c.seen=false; SVC.list.push(c); } }catch(e){} return r; }; }

/* ---------------- desenho (pelo pedaço do centro do prédio, como o telhado) ---------------- */
function svUpDraw(g,L){ const M=svMats(), b=L.b, tk=SVTX[b.type]||'p', colW=tk==='b'?svLight(b.col,0.55):b.col, on=svUpActive(L), walls=[], wood=[], trim=[], dark=[];
  /* escada: degraus maciços (lateral na cor da parede) com piso de tábua */
  const N=16, st=(L.e1-L.e0)/N, P3=(a,y,p,la,h,lp)=>L.ax==='z'?[p,y,a,lp,h,la,0]:[a,y,p,la,h,lp,0];
  for(let i=0;i<N;i++){ const a=L.e0+st*(i+0.5), top=WH*(i+1)/N; walls.push([...P3(a,top/2,L.pc,Math.abs(st)+0.002,top,L.p1-L.p0),colW]); wood.push([...P3(a,top+0.02,L.pc,Math.abs(st)+0.03,0.04,L.p1-L.p0+0.04),0x7a5a3a]); }
  /* corrimão de baixo (inclinado) e balaústres */
  const RL=Math.hypot(L.len,WH), ang=Math.asin(WH/RL), sg=Math.sign(L.e1-L.e0), am=(L.e0+L.e1)/2;
  { const it=P3(am,WH/2+0.92,L.po,RL,0.06,0.07); it.push(0x5a3a22); if(L.ax==='z'){ it.push(-sg*ang,0); } else { it.push(0,sg*ang); } wood.push(it); }
  for(let i=0;i<=N;i+=2){ const a=L.e0+st*i, top=WH*i/N; wood.push([...P3(a,top+0.46,L.po,0.05,0.92,0.05),0x6a4a2a]); }
  if(on){ /* piso de cima e forro de cima */
    for(const q of svUpRects(L.IX0,L.IZ0,L.IX1,L.IZ1,L.hole)) wood.push([(q[0]+q[2])/2,WH-0.005,(q[1]+q[3])/2,q[2]-q[0],0.05,q[3]-q[1],0,0x8a6a48]);
    trim.push([(L.IX0+L.IX1)/2,L.RT-0.04,(L.IZ0+L.IZ1)/2,L.IX1-L.IX0,0.06,L.IZ1-L.IZ0,0]);
    /* guarda-corpo do vão */
    const lo=Math.min(L.e0,L.e1), hi=Math.max(L.e0,L.e1);
    wood.push([...P3((lo+hi)/2,WH+0.98,L.po,hi-lo,0.06,0.07),0x5a3a22]); wood.push([...P3(L.e0,WH+0.98,L.pc,0.07,0.06,L.p1-L.p0),0x5a3a22]);
    for(let a=lo;a<=hi+0.01;a+=0.5) wood.push([...P3(a,WH+0.5,L.po,0.04,0.96,0.04),0x6a4a2a]); for(let p=L.p0;p<=L.p1+0.01;p+=0.47) wood.push([...P3(L.e0,WH+0.5,p,0.04,0.96,0.04),0x6a4a2a]);
    /* parede do meio com porta */
    if(L.part){ const q=L.part, hh=SVUPH; const add=(s0,s1,y0,y1)=>{ const m=(s0+s1)/2; walls.push(q.longX?[q.m,(y0+y1)/2,m,0.2,y1-y0,s1-s0,0,colW]:[m,(y0+y1)/2,q.m,s1-s0,y1-y0,0.2,0,colW]); };
      add(q.s0,q.d0,WH,WH+hh); add(q.d1,q.s1,WH,WH+hh); add(q.d0,q.d1,WH+2.1,WH+hh); trim.push(q.longX?[q.m,WH+2.08,(q.d0+q.d1)/2,0.26,0.06,q.d1-q.d0,0]:[(q.d0+q.d1)/2,WH+2.08,q.m,q.d1-q.d0,0.06,0.26,0]); }
    /* rodapé de cima */
    for(const [x,z,sx,sz] of [[(L.IX0+L.IX1)/2,L.IZ0+0.02,L.IX1-L.IX0,0.04],[(L.IX0+L.IX1)/2,L.IZ1-0.02,L.IX1-L.IX0,0.04],[L.IX0+0.02,(L.IZ0+L.IZ1)/2,0.04,L.IZ1-L.IZ0],[L.IX1-0.02,(L.IZ0+L.IZ1)/2,0.04,L.IZ1-L.IZ0]]) dark.push([x,WH+0.1,z,sx,0.1,sz,0]); }
  for(const [k,list] of [[tk,walls]]) svInst(M.box,M.wallT[k],list,g); svInst(M.box,M.woodT,wood,g); svInst(M.box,M.trim,trim,g); svInst(M.box,M.dark,dark,g);
  /* móveis: em cima (ou caídos no chão, se o telhado caiu) */
  const y=on?WH+0.02:0, items=[], fall=[];
  for(const f of L.furn){ if(f.k==='bed'){ if(svPhOk('GothicBed_01')) items.push({m:'GothicBed_01',x:f.x,y,z:f.z,ry:f.ry,w:1.5,h:1.15,d:2.1}); else fall.push([f.x,y+0.3,f.z,f.fp[2]-f.fp[0],0.6,f.fp[3]-f.fp[1],0,0x6a5a4a]); } }
  for(const c of L.cont){ const TT=SVLT[c.type]; if(!TT) continue; const rot=Math.abs(Math.sin(c.ry))>0.5; if(TT.model&&svPhOk(TT.model)) items.push({m:TT.model,x:c.x,y,z:c.z,ry:c.ry,w:TT.m[0],h:TT.m[1],d:TT.m[2]});
    else fall.push([c.x,y+TT.m[1]/2,c.z,rot?TT.m[2]:TT.m[0],TT.m[1],rot?TT.m[0]:TT.m[2],0,TT.m[3]]); }
  if(items.length) try{ svPhChunk(g,items); }catch(e){} if(fall.length) svInst(M.box,M.woodT,fall,g); }
if(typeof svBuildChunk==='function'){ const bc=svBuildChunk; svBuildChunk=function(ci,cj){ const g=bc.apply(this,arguments); try{ const n=SV.CK, u0=ci*n, v0=cj*n;
      for(const L of SVUP.plans){ const b=L.b, cu=(b.x0+b.x1)/2, cv=(b.z0+b.z1)/2; if(cu<u0||cu>=u0+n||cv<v0||cv>=v0+n) continue; svUpDraw(g,L); } }catch(e){ console.warn('[Bunker] sobrado: desenho',e); } return g; }; }

/* ---------------- chão, colisão e nível ---------------- */
{ const f0=floorAt; floorAt=function(x,z){ if(CUR==='surv'&&SVUP.near.length&&!SVUP.zc){ const L=svUpStairAt(x,z); if(L) return svUpRamp(L,x,z); if(SVUP.on&&svUpInside(SVUP.on,x,z)) return WH; } return f0(x,z); }; }
function svUpCollide(p,r,L){ for(const q of L.ub) pushOutBox(p,r,q[0],q[1],q[2],q[3]); for(const q of L.fb) pushOutBox(p,r,q[0],q[1],q[2],q[3]); if(p!==P.pos){ const c=L.cor; pushOutBox(p,r,c[0],c[1],c[2],c[3]); }   /* zumbi não anda por cima do vão (desce pela escada) */
  p.x=clamp(p.x,L.IX0+r,L.IX1-r); p.z=clamp(p.z,L.IZ0+r,L.IZ1-r); }
{ const c0=collide; collide=function(p,r,solid,props){ if(CUR==='surv'&&SVUP.near.length){ const L=p===P.pos?SVUP.on:(SVUP.zc&&p===SVUP.zc.pos?svUpLvZ(SVUP.zc):null); if(L){ svUpCollide(p,r,L); return; } } return c0.apply(this,arguments); }; }
/* ninguém bate através do piso */
{ const tc=tzCanHit; tzCanHit=function(z,T){ if(CUR==='surv'&&T&&T.key==='me'&&(SVUP.on||z.svUp||z.svSt)&&svUpLvZ(z)!==SVUP.on) return false; return tc.apply(this,arguments); }; }
/* o empurrão entre jogador e zumbi também só no mesmo andar */
{ const up=updatePlayer; updatePlayer=function(dt){ if(CUR!=='surv'||!SVUP.near.length) return up.apply(this,arguments); const hid=[];
    for(const z of zombies){ if(z.state==='inside'&&!z.dead&&svUpLvZ(z)!==SVUP.on){ z.state='svUpHid'; hid.push(z); } } try{ return up.apply(this,arguments); } finally{ for(const z of hid) if(z.state==='svUpHid') z.state='inside'; } }; }
{ const ss=svStrike; svStrike=function(){ if(CUR!=='surv'||!SVUP.near.length) return ss.apply(this,arguments); const hid=[];
    for(const z of zombies){ if(z.state==='inside'&&!z.dead&&svUpLvZ(z)!==SVUP.on){ z.state='rise'; hid.push(z); } } try{ return ss.apply(this,arguments); } finally{ for(const z of hid) if(z.state==='rise') z.state='inside'; } }; }
/* não dá para construir na escada */
{ const cp=svCanPlace; svCanPlace=function(x,z){ if(CUR==='surv') for(const L of SVUP.plans){ const u=x-SV.OX; if((L.ap[0]===u&&L.ap[1]===z)||L.cells.some(c=>c[0]===u&&c[1]===z)) return false; if(SVUP.on===L&&svUpInside(L,(x+0.5)*S,(z+0.5)*S)) return false; } return cp.apply(this,arguments); }; }

/* ---------------- tiro e luz lá em cima ---------------- */
function svUpBox3(o,d,B){ let t0=-1e9, t1=1e9, ax=-1, sgn=0; for(let i=0;i<3;i++){ const oo=i===0?o.x:i===1?o.y:o.z, dd=i===0?d.x:i===1?d.y:d.z, lo=B[i], hi=B[i+3];
    if(Math.abs(dd)<1e-9){ if(oo<lo||oo>hi) return null; continue; } let a=(lo-oo)/dd, c=(hi-oo)/dd, s=-1; if(a>c){ const t=a; a=c; c=t; s=1; } if(a>t0){ t0=a; ax=i; sgn=dd>0?-1:1; } if(c<t1) t1=c; if(t0>t1) return null; }
  if(t0<0) return null; return {t:t0,ax,sgn}; }
function svUpRay(L,o,d,max,rw){ let best=max, kind='none', nx=0, ny=0, nz=0;
  if(d.y<-1e-4){ const t=(o.y-(WH+0.02))/(-d.y); if(t>=0&&t<best){ const x=o.x+d.x*t, z=o.z+d.z*t; if(svUpInside(L,x,z)&&!svUpIn(L.hole,x,z)){ best=t; kind='floor'; ny=1; } } }
  if(d.y>1e-4){ const t=(L.RT-0.07-o.y)/d.y; if(t>=0&&t<best){ const x=o.x+d.x*t, z=o.z+d.z*t; if(svUpInside(L,x,z)){ best=t; kind='ceil'; ny=-1; } } }
  for(const B of L.rb){ const r=svUpBox3(o,d,B); if(r&&r.t<best){ best=r.t; if(r.ax===1){ kind=r.sgn>0?'floor':'ceil'; ny=r.sgn; nx=nz=0; } else { kind='wall'; ny=0; nx=r.ax===0?r.sgn:0; nz=r.ax===2?r.sgn:0; } } }
  /* onde o raio sai do sobrado (pela janela ou pelo vão da escada) */
  let tout=1e9; for(const [oo,dd,lo,hi] of [[o.x,d.x,L.X0,L.X1],[o.z,d.z,L.Z0,L.Z1]]){ if(Math.abs(dd)<1e-9) continue; const t=((dd>0?hi:lo)-oo)/dd; if(t<tout) tout=t; }
  let thole=1e9; if(d.y<-1e-4){ const t=(o.y-(WH+0.02))/(-d.y), x=o.x+d.x*t, z=o.z+d.z*t; if(t>=0&&svUpIn(L.hole,x,z)) thole=t; }
  if(best<=Math.min(tout,thole)){ RH.kind=kind; RH.c='#'; RH.nx=nx; RH.ny=ny; RH.nz=nz; return best; }
  if(thole<tout){ /* desceu pelo vão: bate no degrau ou segue no térreo */ for(let t=thole;t<Math.min(max,thole+8);t+=0.08){ const x=o.x+d.x*t, y=o.y+d.y*t, z=o.z+d.z*t;
      if(svUpIn(L.cor,x,z)){ if(y<=svUpRamp(L,x,z)+0.02){ RH.kind='floor'; RH.c='.'; RH.nx=RH.nz=0; RH.ny=1; return t; } } else { const rest=rw.call(this,{x,y,z},d,max-t); return t+rest; } }
    RH.kind='none'; return max; }
  /* saiu pela janela: anda até sair das células do prédio e segue o raio normal */
  const b=L.b, bx0=(b.x0+SV.OX)*S, bx1=(b.x1+1+SV.OX)*S, bz0=b.z0*S, bz1=(b.z1+1)*S; let t2=tout; for(let i=0;i<40;i++){ const x=o.x+d.x*t2, z=o.z+d.z*t2; if(x<bx0||x>bx1||z<bz0||z>bz1) break; t2+=0.08; }
  if(t2>=max){ RH.kind='none'; return max; } const q={x:o.x+d.x*t2,y:o.y+d.y*t2,z:o.z+d.z*t2}; return t2+rw.call(this,q,d,max-t2); }
{ const rw=rayWall; rayWall=function(o,d,max){ if(CUR==='surv'&&SVUP.on&&o&&o.y>WH-0.3&&svUpInside(SVUP.on,o.x,o.z)) return svUpRay(SVUP.on,o,d,max,rw); return rw.apply(this,arguments); }; }
{ const cf=computeFlow; computeFlow=function(){ if(CUR==='surv'&&SVUP.on){ const c=SVUP.on.Bc; computeFlowAt(flow,c[0]+SV.OX,c[1]); flowCell=Math.floor(P.pos.x/S)+Math.floor(P.pos.z/S)*MW; flowDirty=false; return; } return cf.apply(this,arguments); }; }

/* ---------------- zumbis: subir, descer e andar lá em cima ---------------- */
function svUpStairGo(z,L,dir){ z.svSt={L,dir,k:dir>0?0:1}; z.svUp=null; z.svWin=null; z.svBash=null; }
function svUpStairFrame(z,dt){ const Q=z.svSt, L=Q.L; z.t+=dt; z.moving=true; if(z.flashT>0){ z.flashT-=dt; if(z.flashT<=0) z.mats.forEach(m=>m.emissive.setHex(0)); }
  const me=TG.find(t=>t.key==='me'), dP=me?Math.hypot(me.x-z.pos.x,me.z-z.pos.z):99, dy=Math.abs((z.root?z.root.position.y:0)-(P.base||0));
  if(me&&dP<1.35&&dy<1.0&&!P.down){ z.moving=false; z.yaw=angLerp(z.yaw,Math.atan2(me.x-z.pos.x,me.z-z.pos.z),dt*10); zombieAttack(z,dt,me,dP,1.7); }
  else { z.attackT=0; Q.k+=Q.dir*(z.speed||1.2)*0.75*(z.stagT>0?0.2:1)/L.len*dt; }
  const k=clamp(Q.k,0,1), a=L.e0+(L.e1-L.e0)*k; if(L.ax==='z'){ z.pos.x=L.pc; z.pos.z=a; } else { z.pos.x=a; z.pos.z=L.pc; }
  if(z.moving){ const fa=(L.e1-L.e0)*Q.dir; z.yaw=angLerp(z.yaw,L.ax==='z'?Math.atan2(0,fa):Math.atan2(fa,0),dt*8); }
  if(z.root) z.root.position.y=WH*k;
  if(Q.k>=1){ z.svSt=null; z.svUp=L; z.pos.set(L.T.x,0,L.T.z); if(z.root) z.root.position.y=WH; }
  else if(Q.k<=0){ z.svSt=null; z.svUp=null; z.pos.set(L.B.x,0,L.B.z); if(z.root) z.root.position.y=0; }
  zKnock(z,dt); zAnimLod(z,dt); }
function svUpWay(L,a,b){ const q=L.part; if(!q) return b; const sa=(q.longX?a.x:a.z)<q.m, sb=(q.longX?b.x:b.z)<q.m; if(sa===sb) return b; const d=L.door, da=Math.hypot(d.x-a.x,d.z-a.z);
  if(da<0.45) return q.longX?{x:q.m+(sb?-0.6:0.6),z:d.z}:{x:d.x,z:q.m+(sb?-0.6:0.6)}; return d; }
function svUpZFrame(z,dt,L){ z.t+=dt; z.moving=false; z.svWin=null; z.svBash=null; if(z.flashT>0){ z.flashT-=dt; if(z.flashT<=0) z.mats.forEach(m=>m.emissive.setHex(0)); }
  z.groanT-=dt; if(z.groanT<=0){ z.groanT=rand(2.5,6.5); try{ zvoice(z,'groan',0.55); }catch(e){} }
  const me=TG.find(t=>t.key==='me');
  if(SVUP.on===L&&me&&!P.down){ const dx=P.pos.x-z.pos.x, dz=P.pos.z-z.pos.z, d=Math.hypot(dx,dz), reach=z.kind==='brute'?1.4:1.2;
    if(d<reach||(z.attackT>0&&z.attackT<1&&d<reach+0.7)){ z.yaw=angLerp(z.yaw,Math.atan2(dx,dz),dt*10); zombieAttack(z,dt,me,d,reach+0.4); }
    else { z.attackT=0; z.hitDone=false; const w=svUpWay(L,z.pos,P.pos); moveToward(z,w.x,w.z,dt*(z.stagT>0?0.2:z.gunSlow>0?0.8:1),z.crawl?0.8:z.speed*(z.gaitK||1)); } }
  else { z.attackT=0; const w=svUpWay(L,z.pos,L.T), d=moveToward(z,w.x,w.z,dt,z.speed*0.85); if(w===L.T&&d<0.45){ svUpStairGo(z,L,-1); return; } }
  SVUP.zc=z; try{ collide(z.pos,z.kind==='brute'?0.4:0.32,solidIn,false); } finally{ SVUP.zc=null; } if(z.root) z.root.position.y=WH;
  zKnock(z,dt); zAnimLod(z,dt); }
{ const uz=updateZombie; updateZombie=function(z,dt){ if(CUR!=='surv'||(!SVUP.near.length&&!z.svUp&&!z.svSt)) return uz.apply(this,arguments);
    if(z.svSt&&!z.dead&&z.state==='inside'){ svUpStairFrame(z,dt); return; }
    if(z.svUp){ const L=z.svUp; if(!svUpActive(L)){ z.svUp=null; if(z.root) z.root.position.y=0; return uz.apply(this,arguments); }
      if(!z.dead&&z.state==='inside'&&!z.svIdle){ svUpZFrame(z,dt,L); return; }
      SVUP.zc=z; try{ return uz.apply(this,arguments); } finally{ SVUP.zc=null; if(z.root) z.root.position.y=WH; } }
    const PL=SVUP.on; if(PL&&!z.dead&&!z.svIdle&&z.state==='inside'){ const B=PL.B; if(Math.hypot(z.pos.x-B.x,z.pos.z-B.z)<0.7){ svUpStairGo(z,PL,1); return; }
      const me=TG.find(t=>t.key==='me'); if(me){ const ox=me.x, oz=me.z; me.x=B.x; me.z=B.z; SVUP.zc=z; try{ return uz.apply(this,arguments); } finally{ me.x=ox; me.z=oz; SVUP.zc=null; } } }
    SVUP.zc=z; try{ return uz.apply(this,arguments); } finally{ SVUP.zc=null; } }; }
/* população: alguns sobrados já têm zumbi lá em cima (sorteio da campanha) */
function svUpSpot(L,R){ const R0=L.rooms[Math.floor(R()*L.rooms.length)]; for(let i=0;i<12;i++){ const x=R0[0]+0.6+R()*(R0[2]-R0[0]-1.2), z=R0[1]+0.6+R()*(R0[3]-R0[1]-1.2); if(svUpIn(L.hole,x,z,0.6)||L.fb.some(q=>svUpIn(q,x,z,0.4))) continue; return {x,z}; } return {x:L.T.x,z:L.T.z}; }
{ const pi=svPopInit; svPopInit=function(){ const r=pi.apply(this,arguments); try{ const R=svRng(((SV.run||SV.seed)*31+977)>>>0); for(const L of SVUP.plans){ if(R()<0.45){ const n=R()<0.3?2:1; for(let i=0;i<n;i++){ const p=svUpSpot(L,R); SVP.pop.push({x:p.x,z:p.z,tx:null,tz:null,up:L.n}); } } } }catch(e){ console.warn('[Bunker] sobrado: zumbis',e); } return r; }; }
{ const sf=svSpawnFrom; svSpawnFrom=function(p){ const z=sf.apply(this,arguments); if(z&&p&&p.up!=null){ const L=SVUP.plans.find(q=>q.n===p.up); if(L&&svUpActive(L)){ z.svUp=L; z.svW=null; if(z.root) z.root.position.y=WH; } } return z; }; }
{ const po=svPopOf; svPopOf=function(z){ const r=po.apply(this,arguments); if(z&&z.svUp){ r.up=z.svUp.n; r.tx=r.tz=null; } else if(z&&z.svSt){ r.x=z.svSt.L.B.x; r.z=z.svSt.L.B.z; } return r; }; }

/* ---------------- o que dá para pegar e usar: só no mesmo andar ---------------- */
function svUpOkAt(x,z,up){ const lv=SVUP.on; if(up!=null) return !!lv&&lv.n===up; return !(lv&&svUpInside(lv,x,z)); }
{ const nf=svcNearFrame; svcNearFrame=function(){ nf.apply(this,arguments); if(CUR!=='surv'||!SVUP.near.length||G.state!=='playing') return; const lv=SVUP.on, cur=SVC.near;
    if(cur&&svUpOkAt(cur.ix,cur.iz,cur.up)&&!lv) return; const px=P.pos.x, pz=P.pos.z, fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let best=null, bs=1e9;
    const test=c=>{ if(!svUpOkAt(c.ix,c.iz,c.up)) return; const dx=c.ix-px, dz=c.iz-pz, d=Math.hypot(dx,dz); if(d>1.7) return; const dot=(dx*fx+dz*fz)/(d||1); if(d>0.7&&dot<0.25) return; const s=d-dot*0.6; if(s<bs){ bs=s; best=c; } };
    if(lv){ for(const c of lv.cont) test(c); } else { const pu=Math.floor(px/S)-SV.OX, pv=Math.floor(pz/S); for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const Lc=SVC.byChunk.get((Math.floor(pu/SV.CK)+a)+','+(Math.floor(pv/SV.CK)+b)); if(Lc) for(const c of Lc) test(c); } }
    for(const p of SVC.piles) if(p.items.length) test(p);
    if(best!==cur) SVC.searchT=0; SVC.near=best; }; }
{ const pa=svPileAt; svPileAt=function(x,z,type){ if(CUR!=='surv'||!SVUP.near.length) return pa.apply(this,arguments); const L=SVUP.on&&svUpInside(SVUP.on,x,z)?SVUP.on:null, up=L?L.n:null;
    let p=SVC.piles.find(q=>(q.up==null?null:q.up)===up&&Math.hypot(q.x-x,q.z-z)<1.2&&q.items.length<24); if(p) return p;
    const T=SVLT[type||'chao']; p={type:type||'chao',pile:true,x,z,ix:x,iz:z,ry:Math.random()*6,items:[],seen:true}; if(up!=null) p.up=up;
    const m=new THREE.Mesh(new THREE.BoxGeometry(T.m[0],T.m[1],T.m[2]),svLam({color:T.m[3]})); m.position.set(x,T.m[1]/2+(up!=null?WH+0.02:0),z); m.rotation.y=p.ry; MAPG.surv.add(m); p.mesh=m;
    SVC.piles.push(p); return p; }; }
{ const ui=updateInteract; updateInteract=function(dt){ if(CUR!=='surv'||!SVUP.near.length) return ui.apply(this,arguments); const hid=[];
    for(let i=interacts.length-1;i>=0;i--){ const o=interacts[i]; if(o===SVCI) continue; let x, z; try{ x=o.x; z=o.z; }catch(e){ continue; } if(typeof x!=='number') continue; if(!svUpOkAt(x,z,o.svUp)){ hid.push([i,o]); interacts.splice(i,1); } }
    try{ return ui.apply(this,arguments); } finally{ for(let k=hid.length-1;k>=0;k--) interacts.splice(hid[k][0],0,hid[k][1]); } }; }

/* ---------------- quadro a quadro ---------------- */
function svUpNear(){ SVUP.nearT=0.5; const px=P.pos.x, pz=P.pos.z, near=SVUP.plans.filter(L=>svUpActive(L)&&Math.abs((L.X0+L.X1)/2-px)<80&&Math.abs((L.Z0+L.Z1)/2-pz)<80);
  const keep=new Set(near); for(const b of SVUP.gb){ if(!keep.has(b.L)){ b.on=false; const i=propBoxes.indexOf(b); if(i>=0) propBoxes.splice(i,1); } } SVUP.gb=SVUP.gb.filter(b=>keep.has(b.L));
  for(const L of near) if(!SVUP.gb.some(b=>b.L===L)) for(const q of L.gbx){ const b={x0:q[0],z0:q[1],x1:q[2],z1:q[3],on:true,L,svUp:1}; propBoxes.push(b); SVUP.gb.push(b); }
  SVUP.near=near; }
function svUpGrid(on){ for(const L of SVUP.plans){ const [u,v]=L.cells[2], x=u+SV.OX; if(!inB(x,v)) continue; grid[v][x]=on&&svUpActive(L)?'#':'.'; } flowDirty=true; }
v9On('frame',dt=>{ if(CUR!=='surv'){ if(SVUP.gb.length){ for(const b of SVUP.gb){ const i=propBoxes.indexOf(b); if(i>=0) propBoxes.splice(i,1); } SVUP.gb=[]; } SVUP.near=[]; SVUP.on=null; return; }
  SVUP.nearT-=dt||0.016; if(SVUP.nearT<=0) svUpNear();
  /* o telhado caiu: o andar de cima vem junto */
  for(const L of SVUP.plans){ if(!L.b.noRoof||L.fell) continue; L.fell=true; const [u,v]=L.cells[2]; if(inB(u+SV.OX,v)) grid[v][u+SV.OX]='.'; flowDirty=true;
    for(const c of L.cont) c.up=null; for(const p of SVC.piles) if(p.up===L.n){ p.up=null; if(p.mesh) p.mesh.position.y-=WH+0.02; }
    for(const z of zombies) if(z.svUp===L||(z.svSt&&z.svSt.L===L)){ z.svUp=null; z.svSt=null; if(z.root) z.root.position.y=0; try{ damageZombie(z,140,'body','fall',new THREE.Vector3(z.pos.x,1,z.pos.z)); }catch(e){} }
    if(SVUP.on===L){ SVUP.on=null; flowDirty=true; try{ hurtPlayer(30); }catch(e){} try{ if(typeof SVW!=='undefined'){ SVW.wounds.push('arr'); svWoundHud(); } }catch(e){} banner('O ANDAR DE CIMA CAIU','Você caiu junto com o piso','red'); } }
  if(G.state!=='playing') return;
  /* nível do jogador: na escada, passou da metade = em cima */
  const L=svUpStairAt(P.pos.x,P.pos.z); let on=SVUP.on;
  if(L) on=svUpRamp(L,P.pos.x,P.pos.z)>1.6?L:null; else if(on&&(!svUpActive(on)||!svUpInside(on,P.pos.x,P.pos.z))) on=null;
  if(on!==SVUP.on){ SVUP.on=on; flowDirty=true; if(on&&G.t-SVUP.msgT>40&&!on.seen){ on.seen=true; SVUP.msgT=G.t; toast('Andar de cima.'); } } });
{ const b0=svBegin; svBegin=function(){ SVUP.on=null; SVUP.near=[]; for(const b of SVUP.gb){ const i=propBoxes.indexOf(b); if(i>=0) propBoxes.splice(i,1); } SVUP.gb=[];
    for(const L of SVUP.plans){ L.fell=false; L.seen=false; for(const c of L.cont) c.up=L.n; } const r=b0.apply(this,arguments); try{ svUpGrid(true); }catch(e){} return r; }; }

/* ---------------- salvar (A8) ---------------- */
if(typeof svSaveData==='function'){ const sd0=svSaveData; svSaveData=function(){ const d=sd0.apply(this,arguments); if(!d) return d;
    try{ d.up=SVUP.on?SVUP.on.n:null; d.upPiles=SVC.piles.filter(p=>p.up!=null&&p.items.length).map(p=>[Math.round(p.x*10),Math.round(p.z*10),p.up]); }catch(e){} return d; }; }
if(typeof svLoadApply==='function'){ const la=svLoadApply; svLoadApply=function(d){ const r=la.apply(this,arguments);
    try{ for(const [x,z,up] of (d&&d.upPiles)||[]){ const p=SVC.piles.find(q=>q.up==null&&Math.round(q.x*10)===x&&Math.round(q.z*10)===z); if(p){ p.up=up; if(p.mesh) p.mesh.position.y+=WH+0.02; } }
      if(d&&d.up!=null){ const L=SVUP.plans.find(q=>q.n===d.up); if(L&&svUpActive(L)&&svUpInside(L,P.pos.x,P.pos.z)){ SVUP.on=L; svUpNear(); flowDirty=true; } } }catch(e){ console.warn('[Bunker] continuar: andar de cima',e); } return r; }; }

/* ---------------- console ---------------- */
CMDS.sv_sobrado={cheat:1,d:'sv_sobrado · vai até o pé da escada do sobrado mais perto (andar de cima por dentro)',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  let best=null, bd=1e9; for(const L of SVUP.plans){ if(!svUpActive(L)) continue; const d=Math.hypot(L.B.x-P.pos.x,L.B.z-P.pos.z); if(d<bd){ bd=d; best=L; } } if(!best){ cprint('nenhum sobrado com escada nesta cidade','err'); return; }
  const fa=best.e1-best.e0; P.pos.set(best.B.x-(best.ax==='x'?Math.sign(fa)*0.4:0),0,best.B.z-(best.ax==='z'?Math.sign(fa)*0.4:0)); P.yaw=best.ax==='z'?(fa>0?Math.PI:0):(fa>0?-Math.PI/2:Math.PI/2); P.pitch=0.1; P.y=0; P.vy=0; try{ resetMotion(); }catch(e){} SVUP.on=null; flowDirty=true; svUpNear();
  cprint(`sobrado ${best.n} · ${SVUP.plans.length} sobrados com escada na cidade`); }};
