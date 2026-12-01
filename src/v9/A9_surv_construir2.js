/* ================= v9 · SOBREVIVÊNCIA · CONSTRUÇÃO 7b–7e (PEÇAS NOVAS) =================
   · a barra do modo construir (B) ganhou grupos: 1 estrutura · 2 defesa · 3 base · 4 demolir. Apertar o número de novo passa para a
     próxima peça do grupo; a roda do mouse passa por todas
   · 7b janela: parede com venezianas, E abre e fecha (abre devagar). Aberta deixa atirar e passar pulando (espaço) e o zumbi que está
     caçando entra por ela; fechada é uma parede mais fraca. Em metal vira grade: aberta deixa atirar, mas ninguém passa.
     Portão: na altura da cerca, E abre e fecha, fechado dá para pular como a cerca (a cerca construída também dá agora)
   · 7c teto: cobre uma célula (madeira, telha de metal ou laje). Precisa de apoio: parede do lado (da cidade ou sua) ou outro teto
     até 3 células do apoio. Mire para cima para escolher. Serve para cobrir a casa que perdeu o telhado: tiro e granada batem nele e
     dá para dormir embaixo. Se o apoio cai, o teto desaba (poeira, machuca quem está embaixo, metade do material fica no chão)
   · 7d defesas: estacas (precisa de faca, facão ou machado para apontar) furam quem empurra; arame farpado com latas deixa passar
     devagar, corta e chacoalha as latas (o rádio avisa de que lado veio o barulho)
   · 7e base: fogueira (E põe lenha e acende; segure E para ferver a água do rio; ilumina, solta fumaça e faísca, a luz chama zumbis
     à noite, queima quem pisa) e cama improvisada (E dorme até de manhã, ou 4 h de dia: precisa de teto, sem zumbi perto e sem
     sangrar; volta vida, gasta fome e sede, a fogueira queima e o jogo salva)
   · tudo entra no salvar (A8): estado da fogueira em pcs[].x, tetos em d.roofs, última vez que dormiu em d.sleep */

/* ---------------- peças ---------------- */
Object.assign(SVPC,{
  win:{n:'Janela',hp:[200,520,1250],cost:[[['madeira',4],['pregos',4]],[['sucata',5],['pregos',2]],[['tijolo',6],['sucata',2]]]},
  gate:{n:'Portão',hp:[150,380,850],cost:[[['madeira',3],['pregos',3],['sucata',1]],[['sucata',5],['pregos',1]],[['tijolo',4],['sucata',3]]],low:1},
  roof:{n:'Teto',hp:[300,700,1600],cost:[[['madeira',4],['pregos',6]],[['sucata',5],['pregos',3]],[['tijolo',5],['sucata',2]]]},
  spike:{n:'Estacas',hp:[170,420],cost:[[['madeira',3]],[['sucata',4]]],low:1,tool:['faca','facao','machado'],gh:[S,1.1,0.95]},
  wire:{n:'Arame farpado',hp:[130],cost:[[['sucata',3],['pregos',2],['lata_vazia',2]]],pn:'Arame farpado com latas',gh:[S,0.65,1.3]},
  fire:{n:'Fogueira',hp:[90],cost:[[['madeira',2],['sucata',1]]],pn:'Fogueira',gh:[1.1,0.5,1.1]},
  bed:{n:'Cama',hp:[110],cost:[[['madeira',3],[['trapos','pano'],4],['pregos',2]]],pn:'Cama improvisada',gh:[1.9,0.55,0.95]}
});
const SVPC9=new Set(['win','gate','roof','spike','wire','fire','bed']);
const SVBG=[{n:'Estrutura',k:['wall','door','win','fence','gate','barr','roof']},{n:'Defesa',k:['spike','wire']},{n:'Base',k:['box','fire','bed']},{n:'Demolir',k:['demo']}];
const SVBNM={wall:'Parede',door:'Porta',win:'Janela',fence:'Cerca',gate:'Portão',barr:'Barricada',roof:'Teto',spike:'Estacas',wire:'Arame',box:'Caixa',fire:'Fogueira',bed:'Cama',demo:'Demolir'};
SVBSLOT.length=0; for(const g of SVBG) SVBSLOT.push(...g.k);
SVBM.sel=0; SVBM.gsel=[0,0,0,0];
const SV9={wm:null,nw:0,anim:new Set(),tick:0,ht:0,hp:null,boil:null,sleep:null,lastSleep:null,ratMsg:-99,burnMsg:-99,el:null,fab:null,flm:null};
const SV9BOIL=4;
const SVRF={list:[],by:new Map(),dirty:false,fall:[],gh:null,rot:0};
const N4=[[1,0],[-1,0],[0,1],[0,-1]];
try{ SVIT.lata_vazia.d+=' No arame farpado (construir), viram alarme.'; SVIT.agua_suja.d+=' Fervida na fogueira vira água boa.'; SVIT.trapos.d+=' Vai na cama improvisada e acende a fogueira.'; }catch(e){}

/* ---------------- barra do modo construir em grupos ---------------- */
function svBuildGrpOf(sel){ const t=SVBSLOT[sel]; return Math.max(0,SVBG.findIndex(g=>g.k.includes(t))); }
function svBuildPick(i){ if(i<0||i>=SVBG.length) return; const g=svBuildGrpOf(SVBM.sel), G0=SVBG[i];
  if(g===i){ const j=(G0.k.indexOf(SVBSLOT[SVBM.sel])+1)%G0.k.length; SVBM.gsel[i]=j; SVBM.sel=SVBSLOT.indexOf(G0.k[j]); return; }
  SVBM.sel=SVBSLOT.indexOf(G0.k[Math.min(SVBM.gsel[i]||0,G0.k.length-1)]); }
function svBuildCycle(d){ SVBM.sel=(SVBM.sel+d+SVBSLOT.length)%SVBSLOT.length; const gi=svBuildGrpOf(SVBM.sel); SVBM.gsel[gi]=SVBG[gi].k.indexOf(SVBSLOT[SVBM.sel]); }
v9Css(`#svbuild .bb{flex-wrap:wrap;justify-content:center;max-width:94vw}#svbuild .bs{width:84px}#svbuild .bk{max-width:92vw;text-align:center}#svbuild .sv-btabs{gap:4px}#svbuild .sv-bt{padding:3px 10px;background:rgba(8,8,10,.6);border:1px solid rgba(255,255,255,.08);color:#8a8070;font-size:11px;letter-spacing:.05em}
#svbuild .sv-bt i{font-style:normal;color:#c9a24a;margin-right:5px}#svbuild .sv-bt.on{color:#efe6d2;border-color:rgba(201,162,74,.6);background:rgba(40,32,14,.8)}`);
function svBuildHud(){ let el=SVBM.hud; if(!el){ el=SVBM.hud=v9El('div',''); el.id='svbuild'; document.body.appendChild(el); }
  el.style.display=SVBM.on&&CUR==='surv'?'':'none'; if(!SVBM.on) return;
  const cur=SVBSLOT[SVBM.sel], gi=svBuildGrpOf(SVBM.sel), t=svHasTool(['martelo']);
  el.innerHTML=`<div class="bi">${SVBM.info||''}</div><div class="bb sv-btabs">${SVBG.map((g,i)=>`<div class="sv-bt${i===gi?' on':''}"><i>${i+1}</i>${g.n}</div>`).join('')}</div>
    <div class="bb">${SVBG[gi].k.map(k=>`<div class="bs${k===cur?' on':''}"><b>${SVBNM[k]}</b></div>`).join('')}</div>
    <div class="bk">CONSTRUIR · clique: construir · 1-4: grupo (de novo: próxima peça) · roda: peça · R: girar · E: melhorar/consertar · B: sair${t?` · martelo ${Math.round(t.dur/SVIT.martelo.dur*100)}%`:''}</div>`; }
/* custo com alternativa (ex.: trapos ou pano) */
svCostTxt=function(cost){ return cost.map(([id,q])=>{ const h=svHave(id), n=Array.isArray(id)?id.map(k=>(SVIT[k]||{n:k}).n.toLowerCase()).join(' ou '):svItN({id,q}).toLowerCase();
  return `<span style="color:${h>=q?'#c8bba6':'#e8743a'}">${q} ${n}</span>`; }).join(' · '); };

/* ---------------- desenho ---------------- */
function svPcTint(m,col){ const mm=m.clone(); if(col!=null) mm.color=new THREE.Color(col); if(m.onBeforeCompile){ mm.onBeforeCompile=m.onBeforeCompile; mm.customProgramCacheKey=m.customProgramCacheKey; } mm.userData.svOwn=1; return mm; }
function svPcDark(c){ return (((c>>16&255)*0.7)<<16)|(((c>>8&255)*0.7)<<8)|((c&255)*0.7); }
function svPcFab(){ return SV9.fab||(SV9.fab=svLam({color:0xffffff})); }
function svFlameM(i){ if(!SV9.flm) SV9.flm=[[0xff6a14,0.55],[0xff8a24,0.55],[0xffa834,0.5],[0xffe08a,0.85]].map(([c,o])=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); return SV9.flm[i]; }
function svPcMesh(p){ const M=svMats(), g=new THREE.Group(), ig=new THREE.Group(); g.add(ig); if(p.ax!==1&&p.t!=='roof') ig.rotation.y=Math.PI/2;   /* tudo é montado correndo em x e girado */
  const T=p.tier|0, L=S, H=WH, wood=M.woodT, brick=M.wallT.b||M.wall, metalW=M.wallT.c||M.metal;
  const B=(w,h,d,m,x,y,z,col,par,sh)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),svPcTint(m,col)); o.position.set(x,y,z); o.castShadow=sh!==false; o.receiveShadow=true; (par||ig).add(o); return o; };
  const C=(rt,rb,h,seg,m,x,y,z,col,par)=>{ const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),svPcTint(m,col)); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; (par||ig).add(o); return o; };
  const piv=(x,y,z,par)=>{ const q=new THREE.Group(); q.position.set(x,y,z); (par||ig).add(q); return q; };
  if(p.t==='win'){ const mat=T===0?wood:T===1?metalW:brick, tc=T===0?0xb08a62:T===1?0x9aa0a4:0xd8b8a0, th=T===2?0.32:0.16, ow=1.3, y0=0.9, y1=2.4, jw=(L-ow)/2;
    B(L,y0,th,mat,0,y0/2,0,tc); B(L,H-y1,th,mat,0,y1+(H-y1)/2,0,tc); for(const s of [-1,1]) B(jw,y1-y0,th,mat,s*(ow/2+jw/2),(y0+y1)/2,0,tc);
    B(ow+0.16,0.06,th+0.14,wood,0,y0+0.03,0,0x7a5a3a);   /* peitoril */
    if(T===0){ for(const y of [0.45,2.8]) for(const s of [-1,1]) B(L,0.1,0.05,wood,0,y,s*(th/2+0.02),0x8a6a48); for(const s of [-1,1]) B(ow+0.1,0.08,0.05,wood,0,y1+0.04,s*(th/2+0.02),0x7a5a3a); }
    if(T===1){ for(let i=0;i<6;i++) C(0.022,0.022,y1-y0,6,M.metal,-ow/2+ow/7*(i+1),(y0+y1)/2,0,0x3e4244); for(const y of [y0+0.25,y1-0.25]) B(ow,0.05,0.05,M.metal,0,y,0,0x3e4244);
      for(const s of [-1,1]) B(0.1,H,th+0.04,M.metal,s*(L/2-0.05),H/2,0,0x6a6e70); }
    if(T===2) for(const s of [-1,1]) B(ow+0.34,0.14,0.04,M.flat,0,y1+0.07,s*(th/2+0.01),0xb8b0a4);   /* verga */
    p.leaves=[]; const lw=ow/2-0.02, lh=y1-y0-0.06, lc=T===0?0x5a7a5a:T===1?0x5a6064:0x6a3a26, lm=T===1?M.metal:wood;
    for(const s of [-1,1]){ const q=piv(s*ow/2,(y0+y1)/2,th/2+0.03); B(lw,lh,0.04,lm,-s*lw/2,0,0,lc,q); B(0.05,lh,0.05,lm,-s*0.03,0,0.01,svPcDark(lc),q);
      for(let i=0;i<6;i++) B(lw-0.1,0.035,0.02,lm,-s*lw/2,-lh/2+0.16+i*(lh-0.32)/5,0.03,svPcDark(lc),q,false);
      q.userData.s=s; p.leaves.push(q); } }
  else if(p.t==='gate'){ const tc=T===0?0xa07a52:T===1?0x8a9094:0xd8b8a0, ph=T===2?1.5:1.35, pw=T===2?0.38:0.14;
    for(const s of [-1,1]) B(pw,ph,pw,T===2?brick:T===0?wood:M.metal,s*(L/2-pw/2),ph/2,0,tc);
    if(T===2) for(const s of [-1,1]) B(pw+0.06,0.08,pw+0.06,M.flat,s*(L/2-pw/2),ph+0.04,0,0xb8b0a4);
    const lw=L-pw*2-0.04, q=piv(-L/2+pw+0.02,0,0); p.leaf=q;
    if(T===0){ for(const y of [0.3,0.95]) B(lw,0.09,0.05,wood,lw/2,y,-0.03,0x8a6a48,q); for(let i=0;i<5;i++) B(0.15,1.05,0.03,wood,0.1+i*(lw-0.2)/4,0.6,0.02,[0x9a7a52,0xa88860,0x8a6a48,0x9a7a52,0xa08058][i],q);
      const br=B(Math.hypot(lw-0.1,0.6),0.08,0.035,wood,lw/2,0.62,-0.07,0x7a5a3a,q); br.rotation.z=Math.atan2(0.6,lw-0.1); B(0.04,0.12,0.06,M.metal,lw-0.05,0.75,0.05,0x3a3a3a,q); }
    else { const fc=T===1?0x7a7e80:0x2e2e30; for(const y of [0.12,1.15]) B(lw,0.05,0.05,M.metal,lw/2,y,0,fc,q); for(const x of [0.03,lw-0.03]) B(0.05,1.08,0.05,M.metal,x,0.63,0,fc,q);
      if(T===1) B(lw-0.06,1.0,0.015,M.net,lw/2,0.63,0,null,q,false); else { for(let i=1;i<9;i++) C(0.015,0.015,1.0,5,M.metal,i*lw/9,0.63,0,fc,q); B(lw,0.04,0.04,M.metal,lw/2,0.9,0,fc,q); } } }
  else if(p.t==='spike'){ const sm=T===0?wood:M.metal, sc=T===0?0x8a6a44:0x6a4636; const bm=C(0.09,0.09,L-0.1,7,T===0?M.trunk:M.metal,0,0.55,0,T===0?0x5a4028:0x4e5254); bm.rotation.z=Math.PI/2;
    for(let i=0;i<4;i++){ const x=-0.72+i*0.48; for(const s of [-1,1]){ const st=piv(x+s*0.05,0.55,0); st.rotation.x=s*0.78; st.rotation.z=i%2?0.07:-0.07;
        C(0.032,0.045,1.5,6,sm,0,0,0,sc,st); for(const e of [1,-1]){ const tip=new THREE.Mesh(new THREE.ConeGeometry(0.034,0.22,6),svPcTint(sm,T===0?0xc8b088:0x8a8e90)); tip.position.y=e*0.86; if(e<0) tip.rotation.x=Math.PI; tip.castShadow=true; st.add(tip); } } } }
  else if(p.t==='wire'){ for(const x of [-0.88,0,0.88]) C(0.032,0.04,0.78,5,wood,x,0.38,0,0x6a5038);
    const pts=[], turns=11, R=0.29, n=turns*14; for(let i=0;i<=n;i++){ const a=i/14*Math.PI*2, u=i/n; pts.push(new THREE.Vector3(-0.95+1.9*u,0.33+Math.sin(a)*R,Math.cos(a)*R)); }
    const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),n,0.008,4,false),svPcTint(M.metal,0x8a8478)); tube.castShadow=true; ig.add(tube);
    for(const y of [0.14,0.6]) B(1.9,0.014,0.014,M.metal,0,y,0,0x7a746a,null,false);
    p.cans=[]; for(let i=0;i<4;i++){ const q=piv(-0.66+i*0.44,0.6,i%2?0.02:-0.02); C(0.034,0.034,0.11,8,M.metal,0,-0.13,0,[0xb8b0a0,0xa83a2a,0xc8c0a8,0x3a6a9a][i],q); B(0.004,0.08,0.004,M.metal,0,-0.04,0,0x6a6a6a,q,false); q.rotation.x=i%2?0.12:-0.1; p.cans.push(q); } }
  else if(p.t==='fire'){ const ico=new THREE.IcosahedronGeometry(1,0); for(let i=0;i<9;i++){ const a=i/9*Math.PI*2, r=0.42; const st=new THREE.Mesh(ico,svPcTint(M.dark,[0x6a6660,0x5a5650,0x7a746a][i%3])); st.scale.set(0.13,0.09,0.11); st.position.set(Math.cos(a)*r,0.06,Math.sin(a)*r); st.rotation.y=a*1.7; st.castShadow=true; st.receiveShadow=true; ig.add(st); }
    const up=new THREE.Vector3(0,1,0); for(let i=0;i<5;i++){ const a=i/5*Math.PI*2+0.3, b=new THREE.Vector3(Math.cos(a)*0.34,0.03,Math.sin(a)*0.34), t=new THREE.Vector3(Math.cos(a+2)*0.03,0.5,Math.sin(a+2)*0.03), dv=t.clone().sub(b), len=dv.length();
      const lg=C(0.038,0.05,len,6,M.trunk,0,0,0,[0x4a3220,0x5a3a24,0x3a2618][i%3]); lg.position.copy(b).addScaledVector(dv,0.5); lg.quaternion.setFromUnitVectors(up,dv.normalize()); }
    const em=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.3,0.04,12),new THREE.MeshBasicMaterial({color:0x1a120c})); em.position.y=0.025; ig.add(em); p.ember=em;
    const fl=piv(0,0.08,0), fg=new THREE.ConeGeometry(0.15,0.5,7,1,true); fg.translate(0,0.25,0); p.flame=fl; fl.visible=false;
    for(let i=0;i<3;i++){ const c=new THREE.Mesh(fg,svFlameM(i)); c.position.set(Math.cos(i*2.1)*0.08,0,Math.sin(i*2.1)*0.08); c.userData.ph=i*1.9; fl.add(c); }
    const core=new THREE.Mesh(fg,svFlameM(3)); core.scale.set(0.55,0.6,0.55); core.userData.ph=5; core.userData.core=1; fl.add(core); }
  else if(p.t==='bed'){ for(const x of [-0.75,0,0.75]) for(const z of [-0.36,0.36]) B(0.22,0.1,0.22,brick,x,0.05,z,0x9a5a3a);
    for(let i=0;i<5;i++) B(1.9,0.05,0.16,wood,0,0.125,-0.38+i*0.19,[0x9a7a52,0x8a6a48,0xa88860,0x8a6a48,0x9a7a52][i]);
    B(1.8,0.16,0.86,svPcFab(),0,0.23,0,0x6a6a58); B(0.42,0.1,0.6,svPcFab(),-0.64,0.36,0,0xb8b0a0); B(1.05,0.05,0.9,svPcFab(),0.3,0.335,0,0x5a3a2a); B(0.08,0.06,0.9,svPcFab(),-0.2,0.34,0,0x4a2e22); }
  else if(p.t==='roof'){ const y=H;
    if(T===0){ for(const z of [-0.7,0.7]) B(2.0,0.16,0.12,wood,0,y-0.08,z,0x6a4a30); for(let i=0;i<8;i++) B(0.25,0.05,2.02,wood,-0.875+i*0.25,y+0.025,0,[0x9a7650,0x8a6a48,0xa88860,0x7a5a3a][i%4]); }
    else if(T===1){ for(const z of [-0.7,0.7]) B(2.0,0.14,0.1,M.metal,0,y-0.07,z,0x5a5e60); for(let i=0;i<10;i++) B(0.2,0.035,2.04,M.metal,-0.9+i*0.2,y+0.018+(i%2)*0.02,0,i%2?0x8a8e90:0x7a7e80); }
    else { B(2.02,0.2,2.02,M.flat,0,y+0.1,0,0xb8b0a4); B(2.02,0.03,2.02,M.dark,0,y-0.015,0,0x8a847a); } }
  g.position.set((p.gx+0.5)*S,0,(p.gz+0.5)*S); return g; }
{ const pm=svPieceMesh; svPieceMesh=function(p){ if(p&&SVPC9.has(p.t)) return svPcMesh(p); return pm.apply(this,arguments); }; }

/* ---------------- grade, colisão e máscara (arame, estacas, fogueira) ---------------- */
function svPcMask(){ if(!SV9.wm||SV9.wm.length!==MW*MH){ SV9.wm=new Uint8Array(MW*MH); SV9.nw=0; for(const p of SVBM.pieces) if(p.t==='wire'||p.t==='spike'||p.t==='fire'){ SV9.wm[p.gz*MW+p.gx]=p.t==='wire'?1:p.t==='spike'?2:3; if(p.t==='wire') SV9.nw++; } } return SV9.wm; }
{ const pg=svPieceGrid; svPieceGrid=function(p,on){ if(!p||!SVPC9.has(p.t)) return pg.apply(this,arguments);
    const i=p.gz*MW+p.gx;
    if(p.t==='roof'){ indoor[i]=on?1:(p.in0|0); return; }
    const X0=p.gx*S, Z0=p.gz*S, cx=X0+S/2, cz=Z0+S/2, ax=p.ax===1; let ch='.', th=0;
    if(on){ if(p.t==='win'){ ch=p.open?'W':'#'; th=p.tier===2?0.2:0.14; } else if(p.t==='gate'){ ch=p.open?'.':'k'; th=0.12; } else if(p.t==='spike'){ ch='k'; th=0.45; } }
    grid[p.gz][p.gx]=ch; if(th) CELLBOX.set(i,ax?[X0,cz-th,X0+S,cz+th]:[cx-th,Z0,cx+th,Z0+S]); else CELLBOX.delete(i); flowDirty=true;
    const W=svPcMask(), v=on?(p.t==='wire'?1:p.t==='spike'?2:p.t==='fire'?3:0):0; if(W[i]===1&&v!==1) SV9.nw--; if(v===1&&W[i]!==1) SV9.nw++; W[i]=v;
    if(p.t==='bed'){ if(p.box){ p.box.on=false; const k=propBoxes.indexOf(p.box); if(k>=0) propBoxes.splice(k,1); p.box=null; }
      if(on){ const hl=0.95, hw=0.48; p.box={x0:cx-(ax?hl:hw),x1:cx+(ax?hl:hw),z0:cz-(ax?hw:hl),z1:cz+(ax?hw:hl),on:true,svBed:1}; propBoxes.push(p.box); } }
    if((p.t==='win'||p.t==='gate')&&p.mesh) svDoorPose(p,!p.svAnim); }; }
/* abre devagar (a porta do 93 continua como era) */
{ const dp=svDoorPose; svDoorPose=function(p,now){ if(!p||(p.t!=='win'&&p.t!=='gate')) return dp.apply(this,arguments); p.oaT=p.open?1:0; if((now&&!p.svAnim)||p.oa==null){ p.oa=p.oaT; svPcPose(p); SV9.anim.delete(p); } else SV9.anim.add(p); }; }
function svPcPose(p){ const a=p.oa||0; if(p.leaves) for(const q of p.leaves) q.rotation.y=q.userData.s*2.7*a; if(p.leaf) p.leaf.rotation.y=-1.65*a; }
{ const dt0=svDoorToggle; svDoorToggle=function(p){ if(p&&(p.t==='win'||p.t==='gate')){ p.svAnim=1; try{ return dt0.apply(this,arguments); } finally{ p.svAnim=0; } } return dt0.apply(this,arguments); }; }
function svPcNoBash(p){ return p.t==='wire'||p.t==='fire'||p.t==='bed'||(p.t==='gate'&&p.open); }

/* ---------------- colocar: interações de cada peça ---------------- */
{ const p0=svPlace; svPlace=function(t,gx,gz,ax){ const p=p0.apply(this,arguments); if(p&&SVPC9.has(t)) try{ svPcInit(p); }catch(e){ console.warn('[Bunker] peça',e); } return p; }; }
function svPcInit(p){ const live=()=>CUR==='surv'&&SVBM.pieces.includes(p)&&!SVBM.on;
  if(p.t==='win'||p.t==='gate'){ if(p.oa==null) p.oa=p.open?1:0; p.it={get x(){ return (p.gx+0.5)*S; }, get z(){ return (p.gz+0.5)*S; }, r:1.9, enabled:live,
      text:()=>`${PRESS} para ${p.open?'fechar':'abrir'} ${p.t==='win'?(p.tier===1?'a janela (grade)':'a janela'):'o portão'}`, use:()=>svDoorToggle(p)}; interacts.push(p.it); }
  else if(p.t==='fire'){ p.svx=p.svx||{f:0,on:0}; p.it={get x(){ return (p.gx+0.5)*S; }, get z(){ return (p.gz+0.5)*S; }, r:1.6, enabled:live, text:()=>svFireText(p),
      get hold(){ return !!(p.svx.on&&svHave('agua_suja')>0); }, use:()=>svFireTap(p), holdUse:dt=>{ SV9.hp=p; SV9.ht+=dt; if(SV9.ht>0.35) svFireBoil(p,dt); }}; interacts.push(p.it); svPcRefresh(p); }
  else if(p.t==='bed'){ p.it={get x(){ return (p.gx+0.5)*S; }, get z(){ return (p.gz+0.5)*S; }, r:1.7, enabled:live,
      text:()=>{ const w=svSleepWhy(p); return w?'Cama · '+w:`${PRESS} para dormir`+(SVDN.h>=19||SVDN.h<5?' até de manhã':' umas 4 horas'); }, use:()=>svSleep(p)}; interacts.push(p.it); }
  if(p.t==='fire'||p.t==='wire') p.ph=Math.random()*6; }

/* ---------------- pular a cerca, o portão e a janela que você construiu ---------------- */
function svPcVault(){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), ax=Math.abs(fx)>Math.abs(fz)?'x':'z', sg=ax==='x'?Math.sign(fx):Math.sign(fz); if(Math.abs(ax==='x'?fx:fz)<0.6) return undefined;
  for(const d of [0.5,0.9,1.3,1.7]){ const cx=Math.floor((P.pos.x+(ax==='x'?sg*d:0))/S), cz=Math.floor((P.pos.z+(ax==='z'?sg*d:0))/S), c=at(cx,cz), p=SVBM.byCell.get(svCellKey(cx,cz));
    if(!p){ if(c==='.') continue; return undefined; } if(c==='.') continue;
    if(ax!==(p.ax===1?'z':'x')) return null;   /* de lado para a peça */
    const line=ax==='x'?cx*S+S/2:cz*S+S/2, side=(ax==='x'?P.pos.x:P.pos.z)<line?-1:1; if(side!==-sg) return null;
    const fence=p.t==='fence'||(p.t==='gate'&&!p.open), win=p.t==='win'&&p.open&&p.tier!==1; if(!fence&&!win){ if(p.t==='win'&&p.open) toast('A grade não deixa passar.'); return null; }
    const keep=ax==='x'?clamp(P.pos.z,cz*S+(win?0.45:0.35),cz*S+S-(win?0.45:0.35)):clamp(P.pos.x,cx*S+(win?0.45:0.35),cx*S+S-(win?0.45:0.35)), L=win?1.15:0.95, tgt=line+sg*L, tx=ax==='x'?tgt:keep, tz=ax==='z'?tgt:keep, lx=Math.floor(tx/S), lz=Math.floor(tz/S);
    if(!(lx===cx&&lz===cz)&&!walkable(lx,lz)) return null; if(typeof propCell!=='undefined'&&propCell[lz*MW+lx]) return null;
    const ms=win?0.6:0.55; return {ax,sg,chain:fence&&p.tier===1,line,a:{x:P.pos.x,z:P.pos.z},m:{x:ax==='x'?line-sg*ms:keep,z:ax==='z'?line-sg*ms:keep},b:{x:tx,z:tz},win:win?1:0}; }
  return undefined; }
{ const vf=svVaultFind; svVaultFind=function(){ if(CUR==='surv'&&SVBM.pieces.length){ let r; try{ r=svPcVault(); }catch(e){ r=undefined; } if(r!==undefined) return r; } return vf.apply(this,arguments); }; }

/* ---------------- zumbi entra pela janela aberta que você construiu ---------------- */
function svPcWinFind(z){ const cx=Math.floor(z.pos.x/S), cz=Math.floor(z.pos.z/S); let best=null, bd=1e9;
  for(const p of SVBM.pieces){ if(p.t!=='win'||!p.open||p.tier===1||Math.abs(p.gx-cx)>3||Math.abs(p.gz-cz)>3) continue;
    const wx=(p.gx+0.5)*S, wz=(p.gz+0.5)*S, nx=p.ax===1?0:1, nz=p.ax===1?1:0;
    const sz=Math.sign((z.pos.x-wx)*nx+(z.pos.z-wz)*nz), sp=Math.sign((P.pos.x-wx)*nx+(P.pos.z-wz)*nz); if(!sz||sz===sp) continue; if(Math.hypot(P.pos.x-wx,P.pos.z-wz)>18) continue;
    const land={x:wx-sz*nx*1.05,z:wz-sz*nz*1.05}, face={x:wx+sz*nx*0.62,z:wz+sz*nz*0.62}, out={x:wx+sz*nx*1.3,z:wz+sz*nz*1.3};
    if(!walkable(Math.floor(land.x/S),Math.floor(land.z/S))||!walkable(Math.floor(out.x/S),Math.floor(out.z/S))) continue;
    const d=Math.hypot(face.x-z.pos.x,face.z-z.pos.z); if(d<bd){ bd=d; best={k:-1,piece:p,x:wx,z:wz,nx,nz,sz,land,face,t:0,bang:0}; } }
  return best; }
if(typeof svZWinFind==='function'){ const wf=svZWinFind; svZWinFind=function(z){ let r=null; try{ r=wf.apply(this,arguments); }catch(e){} if(r&&SVBM.byCell.has(svCellKey(Math.floor(r.x/S),Math.floor(r.z/S)))) r=null;
    const m=SVBM.pieces.length?svPcWinFind(z):null; if(m&&(!r||Math.hypot(m.face.x-z.pos.x,m.face.z-z.pos.z)<Math.hypot(r.face.x-z.pos.x,r.face.z-z.pos.z))) return m; return r; }; }
if(typeof svZWinFrame==='function'){ const wf=svZWinFrame; svZWinFrame=function(z,dt){ const W=z.svWin; if(!W||!W.piece) return wf.apply(this,arguments); const p=W.piece;
    if(!SVBM.pieces.includes(p)||!p.open||p.tier===1||(p.oa||0)<0.6&&W.t>1.5){ z.svWin=null; return; }
    W.t+=dt; z.t+=dt; z.moving=false; if(z.flashT>0){ z.flashT-=dt; if(z.flashT<=0) z.mats.forEach(m=>m.emissive.setHex(0)); } if(W.t>7||P.down){ z.svWin=null; return; }
    const d=Math.hypot(W.face.x-z.pos.x,W.face.z-z.pos.z);
    if(d>0.3&&W.t<4){ moveToward(z,W.face.x,W.face.z,dt,z.speed*(z.gaitK||1)); collide(z.pos,0.3,solidIn,true); }
    else { z.yaw=angLerp(z.yaw,Math.atan2(-W.sz*W.nx,-W.sz*W.nz),dt*8); z.svWin=null; z.win={land:W.land,occupant:z,svFake:true}; z.from={x:z.pos.x,z:z.pos.z}; z.state='climb'; z.t=0; z.attackT=0; try{ zvoice(z,'attack',0.6); }catch(e){} }
    zKnock(z,dt); zAnimLod(z,dt); }; }
/* tiro pela janela que você construiu não quebra "vidro" */
if(typeof svZRayWin==='function'){ const rw=svZRayWin; svZRayWin=function(o,d,max,cb){ return rw.call(this,o,d,max,(k,x,z,t)=>{ if(SVBM.byCell.has(svCellKey(Math.floor(x/S),Math.floor(z/S)))) return; cb(k,x,z,t); }); }; }

/* ---------------- arame: deixa lento (jogador e zumbi) ---------------- */
{ const k0=v9SpeedK; v9SpeedK=function(){ let k=k0(); if(CUR==='surv'&&SV9.nw>0&&SV9.wm){ const cx=Math.floor(P.pos.x/S), cz=Math.floor(P.pos.z/S); if(cx>=0&&cz>=0&&cx<MW&&cz<MH&&SV9.wm[cz*MW+cx]===1) k*=0.4; } return k; }; }
{ const mt=moveToward; moveToward=function(z,tx,tz,dt,spd){ if(SV9.nw>0&&CUR==='surv'&&SV9.wm&&z&&z.pos){ const cx=Math.floor(z.pos.x/S), cz=Math.floor(z.pos.z/S); if(cx>=0&&cz>=0&&cx<MW&&cz<MH&&SV9.wm[cz*MW+cx]===1) spd*=0.3; } return mt.call(this,z,tx,tz,dt,spd); }; }
function svPcSp(x,z,range){ const dx=x-P.pos.x, dz=z-P.pos.z, d=Math.hypot(dx,dz); return {vol:Math.pow(clamp(1-d/range,0,1),1.3),pan:d>0.5?clamp((dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/d,-1,1)*0.8:0,d}; }
function svPcDir(x,z){ const dx=x-P.pos.x, dz=z-P.pos.z, f=-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz, r=Math.cos(P.yaw)*dx-Math.sin(P.yaw)*dz; return Math.abs(f)>=Math.abs(r)?(f>0?'à sua frente':'atrás de você'):(r>0?'à sua direita':'à sua esquerda'); }
function svPcRattle(p,who){ if(G.t-(p.ratT||-9)<0.45) return; p.ratT=G.t; p.rat=1.3; const x=(p.gx+0.5)*S, z=(p.gz+0.5)*S, sp=svPcSp(x,z,70);
  if(sp.vol>0.02) try{ Snd.prio(()=>{ const o=Snd.out(0.6*sp.vol,sp.pan,0.3,9000); if(!o) return; const t=Snd.now; for(let i=0;i<5;i++){ const f=1500+Math.random()*1900; Snd.oscTo(o,{t:t+i*0.045+Math.random()*0.03,type:'triangle',freq:f,freqEnd:f*0.93,dur:0.07,gain:0.1}); }
    Snd.burstTo(o,{t,type:'highpass',freq:3500,q:0.7,dur:0.12,gain:0.12,attack:0.002}); }); }catch(e){}
  if(who==='z'&&sp.d>9&&G.t-SV9.ratMsg>8){ SV9.ratMsg=G.t; toast('Latas chacoalhando no arame, '+svPcDir(x,z)+'.'); } }

/* ---------------- fogueira ---------------- */
function svFireFuelIt(){ if(svHave('madeira')>0) return ['madeira',1.5]; for(const k of ['jornal','lixo','trapos']) if(svHave(k)>0) return [k,0.35]; return null; }
function svFireHrs(f){ return f<1?Math.max(1,Math.round(f*60))+' min':f.toFixed(1).replace('.',',')+' h'; }
function svFireText(p){ const X=p.svx, hr=X.f>0.02?` · ${svFireHrs(X.f)} de fogo`:'';
  if(X.on){ const w=svHave('agua_suja'); return `${PRESS}: pôr lenha${hr}`+(w?` · segure: ferver a água do rio (${w})`+(SV9.boil&&SV9.boil.p===p?` ${Math.round(SV9.boil.t/SV9BOIL*100)}%`:''):''); }
  if(X.f>0.02) return `${PRESS} para acender a fogueira${hr}`;
  return svFireFuelIt()?`${PRESS} para pôr lenha na fogueira`:'Fogueira apagada · precisa de madeira, jornal ou trapos'; }
function svFireSnd(x,z,big){ const sp=svPcSp(x,z,26); if(sp.vol<0.03) return; try{ Snd.prio(()=>{ const o=Snd.out((big?0.7:0.4)*sp.vol,sp.pan,0.25,big?3000:7000); if(!o) return; const t=Snd.now;
    if(big){ Snd.burstTo(o,{t,type:'lowpass',freq:600,q:0.6,dur:0.9,gain:0.6,attack:0.15}); Snd.burstTo(o,{t:t+0.05,type:'bandpass',freq:1400,q:0.8,dur:0.6,gain:0.25,attack:0.1}); }
    else for(let i=0;i<1+(Math.random()*3|0);i++) Snd.burstTo(o,{t:t+Math.random()*0.12,type:'bandpass',freq:1200+Math.random()*3400,q:2.5,dur:0.015+Math.random()*0.035,gain:0.3+Math.random()*0.3,attack:0.001}); }); }catch(e){} }
function svFireTap(p){ const X=p.svx, x=(p.gx+0.5)*S, z=(p.gz+0.5)*S;
  if(!X.on&&X.f>0.02){ X.on=1; svFireSnd(x,z,true); try{ emit('spark',x,0.3,z,8,1.6,0.6,-2); }catch(e){} toast('Fogueira acesa.'); svPcRefresh(p); return; }
  const f=svFireFuelIt(); if(!f){ toast('Precisa de madeira (ou jornal, papel, trapos) para a fogueira.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  if(X.f>=5.5){ toast('A fogueira já está cheia de lenha.'); return; }
  svTakeMat(f[0],1); X.f=Math.min(6,X.f+f[1]); try{ Snd.sample('body_fall',{vol:0.2,rate:1.7,x,z,range:20}); }catch(e){} if(X.on) try{ emit('spark',x,0.4,z,6,1.4,0.6,-2); }catch(e){}
  toast(X.on?`Lenha na fogueira · ${svFireHrs(X.f)} de fogo`:`Lenha na fogueira · ${PRESS} de novo para acender`); svPcRefresh(p); }
function svFireBoil(p,dt){ if(!p.svx.on||svHave('agua_suja')<=0){ SV9.boil=null; return; } const B=SV9.boil&&SV9.boil.p===p?SV9.boil:(SV9.boil={p,t:0}); B.t+=dt; const x=(p.gx+0.5)*S, z=(p.gz+0.5)*S;
  if(Math.random()<dt*5){ const sp=svPcSp(x,z,14); if(sp.vol>0.05) try{ Snd.prio(()=>{ const o=Snd.out(0.35*sp.vol,sp.pan,0.2,2400); if(!o) return; Snd.burstTo(o,{t:Snd.now,type:'bandpass',freq:300+Math.random()*500,q:6,dur:0.05,gain:0.4,attack:0.004}); }); }catch(e){} }
  if(Math.random()<dt*2) try{ wPuff(x,0.9,z,1,0xd8d8d8,0.35,1.6,0.9,0.3); }catch(e){}
  if(B.t>=SV9BOIL){ B.t=0; svTakeMat('agua_suja',1); svStackIn(SVB.items,{id:'agua',q:1,fill:1}); toast('Água fervida: agora dá para beber sem passar mal.'); try{ Snd.ui('tick'); }catch(e){} } }
function svPcRefresh(p){ if(p.t!=='fire'||!p.mesh) return; const on=!!(p.svx&&p.svx.on); if(p.flame) p.flame.visible=on; if(p.ember) p.ember.material.color.setHex(on?0xff5a18:p.svx&&p.svx.f>0.02?0x2a1a10:0x1a120c); }
function svFireFrame(p,dt,near){ const X=p.svx; if(!X) return; const x=(p.gx+0.5)*S, z=(p.gz+0.5)*S;
  if(X.on){ X.f-=dt*((typeof SVDN!=='undefined'&&SVDN.rate)||1/80); if(X.f<=0){ X.f=0; X.on=0; svPcRefresh(p); if(Math.hypot(x-P.pos.x,z-P.pos.z)<20) toast('A fogueira apagou.'); try{ wPuff(x,0.4,z,3,0x6a6460,0.6,2.5,0.7,0.4); }catch(e){} return; } }
  if(!X.on) return; const t=G.t+p.ph; X.fl=1.5*(0.78+0.12*Math.sin(t*13.1)+0.07*Math.sin(t*7.3+1.7)+0.06*Math.random());
  if(near){ if(p.flame) for(const c of p.flame.children){ const ph=c.userData.ph, k=c.userData.core?0.6:1; c.scale.y=k*(0.75+0.35*Math.abs(Math.sin(t*8.7+ph))+0.15*Math.sin(t*21+ph*3)); c.scale.x=c.scale.z=(c.userData.core?0.55:1)*(0.9+0.12*Math.sin(t*11+ph)); c.rotation.y=t*(1.2+ph*0.1); }
    if(p.ember) p.ember.material.color.setRGB(1,0.3+0.08*Math.sin(t*5),0.08);
    p.cr=(p.cr||0)-dt; if(p.cr<=0){ p.cr=0.08+Math.random()*0.3; svFireSnd(x,z,false); }
    p.sm=(p.sm||0)-dt; if(p.sm<=0){ p.sm=0.35+Math.random()*0.25; try{ wPuff(x+(Math.random()-0.5)*0.2,1.1,z+(Math.random()-0.5)*0.2,1,0x5a5650,0.5+Math.random()*0.3,3.2,0.75,0.28); }catch(e){} if(Math.random()<0.4) try{ emit('spark',x,0.5,z,1+(Math.random()*2|0),1.1,0.7,-2); }catch(e){} } }
  /* a luz chama zumbis à noite */
  p.nz=(p.nz||0)-dt; if(p.nz<=0){ p.nz=14+Math.random()*8; if(typeof SVDN!=='undefined'&&SVDN.night>0.4) try{ svNoise(x,z,45,'gerador'); }catch(e){} } }
if(typeof svDnExtra==='function'){ const dx0=svDnExtra; svDnExtra=function(list,px,pz){ dx0.apply(this,arguments); if(CUR!=='surv') return;
    for(const p of SVBM.pieces){ if(p.t!=='fire'||!p.svx||!p.svx.on) continue; const x=(p.gx+0.5)*S, z=(p.gz+0.5)*S, d=Math.hypot(x-px,z-pz); if(d<55) list.push({d:d*0.45,k:'x',x,y:0.9,z,col:0xff8a3a,dist:13,I:()=>p.svx.fl||1.4}); } }; }

/* ---------------- dormir ---------------- */
function svSleepWhy(p){ const i=p.gz*MW+p.gx; if(!indoor[i]) return 'precisa de um teto em cima para dormir (construir · Teto)';
  if(typeof SVW!=='undefined'&&SVW.wounds&&SVW.wounds.length) return 'trate os ferimentos antes (está sangrando)';
  if(SVN.fome<12||SVN.sede<12) return 'com '+(SVN.fome<SVN.sede?'fome':'sede')+' demais para dormir';
  for(const z of zombies){ if(z.dead) continue; const d=Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z); if(d<12||(d<30&&!z.svIdle)) return 'não dá para dormir com zumbi por perto'; }
  const now=SVDN.day*24+SVDN.h; if(SV9.lastSleep!=null&&now-SV9.lastSleep<6&&now>=SV9.lastSleep) return 'você não está com sono (dormiu há pouco)'; return ''; }
v9Css(`#svsleep{position:fixed;inset:0;z-index:40;background:#000;opacity:0;pointer-events:none;transition:opacity 1.1s ease;display:flex;align-items:center;justify-content:center;font:16px "Special Elite",monospace;color:#8a8070;letter-spacing:.2em}`);
function svSleep(p){ const why=svSleepWhy(p); if(why){ toast(why.charAt(0).toUpperCase()+why.slice(1)+'.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  const h=SVDN.h, H=(h>=19||h<5)?Math.round(((7-h+24)%24)*2)/2||8:4; SV9.sleep={t:0,H,done:false,p};
  let el=SV9.el; if(!el){ el=SV9.el=v9El('div','','dormindo…'); el.id='svsleep'; document.body.appendChild(el); } el.style.display='flex'; requestAnimationFrame(()=>{ el.style.opacity='1'; }); try{ Snd.ui('back'); }catch(e){} }
function svSleepFrame(dt){ const Z=SV9.sleep; if(!Z) return; Z.t+=dt; P.vx=P.vz=0;
  if(Z.t>=1.25&&!Z.done){ Z.done=true; const H=Z.H, sec=H*80; SVDN.h+=H; while(SVDN.h>=24){ SVDN.h-=24; SVDN.day++; }
    SVN.fome=Math.max(5,SVN.fome-sec*SVNR.fome*0.5); SVN.sede=Math.max(5,SVN.sede-sec*SVNR.sede*0.6); try{ svNeedHud(); }catch(e){}
    P.hp=Math.min(P.maxHp||P.hp,P.hp+(P.maxHp||100)*0.45); if(typeof SVW!=='undefined'&&SVW.infected&&typeof SVINF_RATE!=='undefined') SVW.inf=Math.min(97,SVW.inf+SVINF_RATE*sec*0.6);
    for(const q of SVBM.pieces){ if(q.t==='fire'&&q.svx&&q.svx.on){ q.svx.f-=H; if(q.svx.f<=0){ q.svx.f=0; q.svx.on=0; } svPcRefresh(q); } const r=SVROT[q.tier]||0; if(r>0&&!q.city) q.hp=Math.max(1,q.hp-q.max*r/100*H); try{ svPieceTint(q); }catch(e){} }
    for(const q of SVRF.list){ const r=SVROT[q.tier]||0; if(r>0) q.hp=Math.max(1,q.hp-q.max*r/100*H); try{ svPieceTint(q); }catch(e){} }
    SV9.lastSleep=SVDN.day*24+SVDN.h; const hh=Math.floor(SVDN.h), mm=Math.floor((SVDN.h-hh)*60);
    banner(SVDN.h<11?'BOM DIA':'VOCÊ DESCANSOU',`Dormiu ${String(H).replace('.',',')} h · dia ${SVDN.day}, ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`,'');
    try{ if(typeof svSave==='function') svSave(true); }catch(e){} }
  if(Z.t>=2.3&&SV9.el) SV9.el.style.opacity='0';
  if(Z.t>=3.5){ SV9.sleep=null; if(SV9.el) SV9.el.style.display='none'; } }

/* ---------------- teto ---------------- */
function svRfRay(max){ const o=camera.position, d=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion); if(d.y<0.06) return null; const t=(WH-o.y)/d.y; if(t<0.3||t>max) return null;
  return {x:Math.floor((o.x+d.x*t)/S),z:Math.floor((o.z+d.z*t)/S),t}; }
function svRfSupport(x,z){ for(const [dx,dz] of [[0,0],...N4]){ const c=at(x+dx,z+dz); if(c==='#'||c==='W'){ const u=x+dx-SV.OX, v=z+dz; if(u>=0&&v>=0&&u<SV.CW&&v<SV.CH&&SV.SK[v*SV.CW+u]===SVS.tree) continue; return true; }
    const p=SVBM.byCell.get(svCellKey(x+dx,z+dz)); if(p&&(p.t==='wall'||p.t==='door'||p.t==='win'||p.t==='barr')) return true; } return false; }
function svRfSolve(){ const sd=new Map(), q=[]; for(const r of SVRF.list) if(svRfSupport(r.gx,r.gz)){ sd.set(r,0); q.push(r); }
  for(let qi=0;qi<q.length;qi++){ const r=q[qi], d=sd.get(r); if(d>=3) continue; for(const [dx,dz] of N4){ const o=SVRF.by.get(svCellKey(r.gx+dx,r.gz+dz)); if(o&&!sd.has(o)){ sd.set(o,d+1); q.push(o); } } }
  for(const r of SVRF.list) r.sd=sd.has(r)?sd.get(r):null; return sd; }
function svRfSd(x,z){ if(svRfSupport(x,z)) return 0; let b=9; for(const [dx,dz] of N4){ const o=SVRF.by.get(svCellKey(x+dx,z+dz)); if(o&&o.sd!=null&&o.sd<b) b=o.sd; } return b+1<=3?b+1:-1; }
function svRfWhy(x,z,sd){ if(!inB(x,z)) return 'fora do mapa'; const u=x-SV.OX; if(u<0||u>=SV.CW||z<0||z>=SV.CH) return 'fora da cidade'; const k=z*SV.CW+u;
  if(SV.GK[k]===SVG.water) return 'em cima da água não dá'; if(SV.SK[k]===SVS.tree) return 'a árvore está no caminho'; if(indoor[z*MW+x]) return 'aqui já tem teto';
  if(sd<0) return 'sem apoio: precisa de parede do lado ou de outro teto perto (até 3)'; return ''; }
function svRfGhost(){ if(SVRF.gh) return SVRF.gh; const m=new THREE.Mesh(new THREE.BoxGeometry(S,0.12,S),new THREE.MeshBasicMaterial({color:0x6aff8a,transparent:true,opacity:0.3,depthWrite:false})); m.renderOrder=5; MAPG.surv.add(m); SVRF.gh=m; return m; }
function svRfFrame(A){ const gh=svRfGhost(); SVBM.act=null; let a=svRfRay(7); if(!a&&A&&inB(A.bx,A.bz)) a={x:A.bx,z:A.bz,t:2.4};
  if(!a){ gh.visible=false; return 'Teto: olhe para cima, para onde quer cobrir'; }
  const ex=SVRF.by.get(svCellKey(a.x,a.z)), C=SVPC.roof;
  if(ex){ gh.visible=false; if(ex.hp<ex.max-1){ const cost=C.cost[ex.tier].map(([id,q])=>[id,Math.max(1,Math.ceil(q/2))]); SVBM.act={k:'fix',p:ex,cost}; return `Teto de ${SVTIER[ex.tier]} · ${Math.ceil(ex.hp)}/${ex.max} · E: consertar (${svCostTxt(cost)})`; }
    if(ex.tier<C.cost.length-1){ const cost=C.cost[ex.tier+1]; SVBM.act={k:'up',p:ex,cost}; return `Teto de ${SVTIER[ex.tier]} · E: melhorar para ${ex.tier+1===2?'laje':'telha de metal'} (${svCostTxt(cost)})`; }
    return 'Teto de laje · no máximo'; }
  const sd=svRfSd(a.x,a.z), why=svRfWhy(a.x,a.z,sd), ok=!why&&svCostOk(C.cost[0]);
  gh.visible=true; gh.position.set((a.x+0.5)*S,WH+0.06,(a.z+0.5)*S); gh.material.color.setHex(ok?0x6aff8a:0xff5a4a);
  if(IN.edges.has('fire')){ if(ok&&svHasTool(['martelo'])){ svCostTake(C.cost[0]); svToolUse(['martelo']); svRfPlace(a.x,a.z,0); try{ svNoise(P.pos.x,P.pos.z,10); }catch(e){} } else try{ Snd.ui('deny'); }catch(e){} }
  return `Teto de madeira · ${svCostTxt(C.cost[0])}`+(why?' · '+why:''); }
function svRfPlace(x,z,tier,hp){ const D=SVPC.roof, i=z*MW+x, r={t:'roof',tier,gx:x,gz:z,ax:1,hp:hp!=null?hp:D.hp[tier],max:D.hp[tier],in0:indoor[i]|0,open:false};
  SVRF.list.push(r); SVRF.by.set(svCellKey(x,z),r); indoor[i]=1; svPieceRedraw(r); svPieceTint(r); SVRF.dirty=true;
  if(!SVBM.silent) try{ Snd.repair?Snd.repair(0,(x+0.5)*S,(z+0.5)*S):Snd.place(); }catch(e){} return r; }
function svRfDrop(r){ const i=SVRF.list.indexOf(r); if(i<0) return false; SVRF.list.splice(i,1); SVRF.by.delete(svCellKey(r.gx,r.gz)); indoor[r.gz*MW+r.gx]=r.in0|0; return true; }
function svRfRemove(r,refund){ if(!svRfDrop(r)) return; if(r.mesh){ MAPG.surv.remove(r.mesh); r.mesh.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); r.mesh=null; }
  if(refund) for(const [id,q] of SVPC.roof.cost[Math.min(r.tier,2)]){ const n=Math.floor(q/2); if(n>0) svStackIn(SVB.items,{id:Array.isArray(id)?id[0]:id,q:n}); } SVRF.dirty=true; }
function svRfFall(r){ if(!svRfDrop(r)) return; const x=(r.gx+0.5)*S, z=(r.gz+0.5)*S; SVRF.fall.push({r,vy:0,rx:(Math.random()-0.5)*1.2,rz:(Math.random()-0.5)*1.2});
  try{ svWdCreak&&svWdCreak(x,z,0.8); }catch(e){} SVRF.dirty=true; }
function svRfFallFrame(dt){ for(const F of SVRF.fall.slice()){ const m=F.r.mesh; if(!m){ SVRF.fall.splice(SVRF.fall.indexOf(F),1); continue; } F.vy+=14*dt; m.position.y-=F.vy*dt; m.rotation.x+=F.rx*dt; m.rotation.z+=F.rz*dt;
    if(m.position.y<=-(WH-0.25)){ SVRF.fall.splice(SVRF.fall.indexOf(F),1); const r=F.r, x=(r.gx+0.5)*S, z=(r.gz+0.5)*S; MAPG.surv.remove(m); m.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); r.mesh=null;
      try{ Snd.sample(r.tier===0?'wood_break':'hit_metal',{vol:0.9,x,z,range:45}); }catch(e){} try{ wPuff(x,0.4,z,5,0x8a8274,1.1,2.4,0.5,0.45); emit(r.tier===0?'wood':'dust',x,0.4,z,12,3,0.8,9); }catch(e){}
      if(Math.hypot(P.pos.x-x,P.pos.z-z)<1.3&&G.state==='playing'){ try{ hurtPlayer(r.tier===2?38:16); }catch(e){} }
      for(const q of zombies) if(!q.dead&&Math.hypot(q.pos.x-x,q.pos.z-z)<1.3) try{ damageZombie(q,r.tier===2?400:120,'body','fall',new THREE.Vector3(q.pos.x,1,q.pos.z)); }catch(e){}
      try{ const pl=svPileAt(x,z); for(const [id,q] of SVPC.roof.cost[Math.min(r.tier,2)]){ const n=Math.floor(q/2); if(n>0) pl.items.push({id:Array.isArray(id)?id[0]:id,q:n}); } }catch(e){}
      if(Math.hypot(P.pos.x-x,P.pos.z-z)<30) toast('Um teto desabou: ficou sem apoio.',{bad:true}); try{ svNoise(x,z,22,'bater'); }catch(e){} } } }
function svRfCheck(){ SVRF.dirty=false; if(!SVRF.list.length) return; const sd=svRfSolve(); for(const r of SVRF.list.slice()) if(!sd.has(r)) svRfFall(r); }
function svRfClear(restore){ for(const F of SVRF.fall){ if(F.r.mesh){ try{ MAPG.surv.remove(F.r.mesh); }catch(e){} } } SVRF.fall=[];
  for(const r of SVRF.list.slice()){ if(restore) svRfRemove(r,false); else { if(r.mesh) try{ MAPG.surv.remove(r.mesh); }catch(e){} } } SVRF.list=[]; SVRF.by.clear(); if(SVRF.gh) SVRF.gh.visible=false; }
/* teto sai pelo mesmo caminho das outras peças (demolir, quebrar) */
{ const rm=svRemovePiece; svRemovePiece=function(p,refund){ if(p&&p.t==='roof'){ svRfRemove(p,refund); return; } const r=rm.apply(this,arguments); if(CUR==='surv') SVRF.dirty=true; return r; }; }
{ const a0=svAim; svAim=function(){ const A=a0.apply(this,arguments); try{ if(SVBM.on&&SVBSLOT[SVBM.sel]==='demo'&&SVRF.list.length){ const a=svRfRay(4.5); const r=a&&SVRF.by.get(svCellKey(a.x,a.z)); if(r&&(!A.hit||A.hit.d>a.t)) A.hit={kind:'piece',p:r,x:a.x,z:a.z,d:a.t}; } }catch(e){} return A; }; }
if(typeof svWdDestroy==='function'){ const wd=svWdDestroy; svWdDestroy=function(){ const r=wd.apply(this,arguments); SVRF.dirty=true; return r; }; }
if(typeof svTrFell==='function'){ const tf=svTrFell; svTrFell=function(){ const r=tf.apply(this,arguments); SVRF.dirty=true; return r; }; }
if(typeof svCityRemove==='function'){ const cr=svCityRemove; svCityRemove=function(){ const r=cr.apply(this,arguments); SVRF.dirty=true; return r; }; }
/* ao ficar sem o modo construir, o fantasma do teto some */
{ const bt=svBuildToggle; svBuildToggle=function(){ const r=bt.apply(this,arguments); if(!SVBM.on&&SVRF.gh) SVRF.gh.visible=false; return r; }; }

/* ---------------- quadro a quadro ---------------- */
v9On('frame',dt=>{ if(CUR!=='surv') return; dt=Math.min(dt||0.016,0.1);
  if(SVRF.gh&&(!SVBM.on||SVBSLOT[SVBM.sel]!=='roof')) SVRF.gh.visible=false;
  if(SVRF.dirty) svRfCheck(); if(SVRF.fall.length) svRfFallFrame(dt);
  svSleepFrame(dt);
  if(G.state!=='playing') return;
  /* janelas e portões abrindo devagar */
  for(const p of SV9.anim){ const k=p.oaT>p.oa?3.2:4.2; p.oa=p.oaT>p.oa?Math.min(p.oaT,p.oa+dt*k):Math.max(p.oaT,p.oa-dt*k); svPcPose(p); if(p.oa===p.oaT||!SVBM.pieces.includes(p)) SV9.anim.delete(p); }
  /* fogueira: tocar E põe lenha, segurar ferve a água */
  if(SV9.hp&&!IN.use){ const p=SV9.hp; if(SV9.ht>0&&SV9.ht<=0.35&&SVBM.pieces.includes(p)) svFireTap(p); SV9.ht=0; SV9.hp=null; SV9.boil=null; }
  /* tetos apodrecem e enferrujam como as peças */
  SVRF.rot+=dt; if(SVRF.rot>3&&SVRF.list.length){ const hr=SVRF.rot*((typeof SVDN!=='undefined'&&SVDN.rate)||1/80); SVRF.rot=0; for(const r of SVRF.list.slice()){ const k=SVROT[r.tier]||0; if(k>0){ r.hp-=r.max*k/100*hr; if(r.hp<=0) svRfFall(r); else svPieceTint(r); } } }
  if(!SVBM.pieces.length) return;
  for(const p of SVBM.pieces){ if(p.t==='fire') svFireFrame(p,dt,Math.hypot((p.gx+0.5)*S-P.pos.x,(p.gz+0.5)*S-P.pos.z)<40);
    else if(p.t==='wire'&&p.rat>0){ p.rat-=dt; const t=G.t*24; for(let i=0;i<p.cans.length;i++) p.cans[i].rotation.x=Math.sin(t+i*1.7)*0.5*Math.min(1,p.rat); } }
  /* arame, estacas e fogo machucam (a cada 0,5 s) */
  SV9.tick-=dt; if(SV9.tick>0) return; SV9.tick=0.5; const W=svPcMask();
  { const cx=Math.floor(P.pos.x/S), cz=Math.floor(P.pos.z/S), m=inB(cx,cz)?W[cz*MW+cx]:0, mv=(P.moveAmt||0)>0.15;
    if(m===1&&mv&&!P.down){ try{ hurtPlayer(1.5); }catch(e){} const p=SVBM.byCell.get(svCellKey(cx,cz)); if(p) svPcRattle(p,'p'); if(Math.random()<0.05&&typeof SVW!=='undefined'){ SVW.wounds.push('arr'); try{ svWoundHud(); }catch(e){} toast('O arame cortou você.',{bad:true}); } }
    if(m===3){ const p=SVBM.byCell.get(svCellKey(cx,cz)); if(p&&p.svx&&p.svx.on&&Math.hypot(P.pos.x-(cx+0.5)*S,P.pos.z-(cz+0.5)*S)<0.55&&P.y<0.3){ try{ hurtPlayer(4); }catch(e){} if(G.t-SV9.burnMsg>3){ SV9.burnMsg=G.t; toast('Você está pisando no fogo!',{bad:true}); } } }
    for(const [dx,dz] of [[0,0],...N4]){ const x=cx+dx, z=cz+dz; if(!inB(x,z)||W[z*MW+x]!==2) continue; const p=SVBM.byCell.get(svCellKey(x,z)); if(!p) continue; const dl=p.ax===1?Math.abs(P.pos.z-(z+0.5)*S):Math.abs(P.pos.x-(x+0.5)*S), al=p.ax===1?Math.abs(P.pos.x-(x+0.5)*S):Math.abs(P.pos.z-(z+0.5)*S);
      if(dl<0.86&&al<1.05&&mv){ try{ hurtPlayer(3); }catch(e){} if(G.t-SV9.burnMsg>3){ SV9.burnMsg=G.t; toast('As estacas furam!',{bad:true}); } } } }
  for(const z of zombies){ if(z.dead||z.state!=='inside') continue; const cx=Math.floor(z.pos.x/S), cz=Math.floor(z.pos.z/S); if(Math.abs(cx-Math.floor(P.pos.x/S))>30||Math.abs(cz-Math.floor(P.pos.z/S))>30) continue;
    for(const [dx,dz] of [[0,0],...N4]){ const x=cx+dx, y=cz+dz; if(!inB(x,y)) continue; const m=W[y*MW+x]; if(!m) continue; if((m===1||m===3)&&(dx||dz)) continue; const p=SVBM.byCell.get(svCellKey(x,y)); if(!p) continue;
      const hp=new THREE.Vector3(z.pos.x,1,z.pos.z);
      if(m===1){ try{ damageZombie(z,6,'body','wire',hp); }catch(e){} svPcRattle(p,'z'); svDamagePiece(p,2); break; }
      if(m===3){ if(p.svx&&p.svx.on&&Math.hypot(z.pos.x-(x+0.5)*S,z.pos.z-(y+0.5)*S)<0.6) try{ damageZombie(z,14,'body','fire',hp); }catch(e){} break; }
      if(m===2){ const dl=p.ax===1?Math.abs(z.pos.z-(y+0.5)*S):Math.abs(z.pos.x-(x+0.5)*S), al=p.ax===1?Math.abs(z.pos.x-(x+0.5)*S):Math.abs(z.pos.z-(y+0.5)*S);
        if(dl<0.95&&al<1.1){ try{ damageZombie(z,p.tier===1?20:14,'body','spike',hp); }catch(e){} try{ emit('blood',z.pos.x,0.9,z.pos.z,3,1.2,0.5,9); }catch(e){} svDamagePiece(p,3); break; } } } } });

/* ---------------- campanha nova / mapa novo ---------------- */
{ const b0=svBegin; svBegin=function(){ svRfClear(true); SV9.anim.clear(); SV9.sleep=null; SV9.lastSleep=null; SV9.boil=null; SV9.hp=null; if(SV9.el){ SV9.el.style.display='none'; SV9.el.style.opacity='0'; } const r=b0.apply(this,arguments); SV9.wm=null; svPcMask(); return r; }; }
if(typeof svGen==='function'){ const g0=svGen; svGen=function(){ svRfClear(false); SV9.wm=null; return g0.apply(this,arguments); }; }

/* ---------------- salvar (A8) ---------------- */
if(typeof svSaveData==='function'){ const sd0=svSaveData; svSaveData=function(){ const d=sd0.apply(this,arguments); if(!d) return d;
    try{ const L=SVBM.pieces.filter(p=>!p.city); (d.pcs||[]).forEach((o,i)=>{ const p=L[i]; if(p&&p.svx) o.x={f:+p.svx.f.toFixed(3),on:p.svx.on?1:0}; }); d.roofs=SVRF.list.map(r=>[r.gx,r.gz,r.tier,Math.round(r.hp)]); d.sleep=SV9.lastSleep; }catch(e){ console.warn('[Bunker] salvar: construção',e); } return d; }; }
if(typeof svLoadApply==='function'){ const la=svLoadApply; svLoadApply=function(d){ const r=la.apply(this,arguments);
    try{ for(const o of (d&&d.pcs)||[]){ if(!o.x) continue; const p=SVBM.byCell.get(svCellKey(o.gx,o.gz)); if(p&&p.t===o.t&&p.svx){ p.svx.f=o.x.f||0; p.svx.on=o.x.on?1:0; svPcRefresh(p); } }
      SVBM.silent=true; for(const a of (d&&d.roofs)||[]){ const [x,z,t,hp]=a; if(!inB(x,z)||SVRF.by.has(svCellKey(x,z))) continue; const q=svRfPlace(x,z,Math.min(2,t|0),hp); if(q.tier>0) svPieceRedraw(q); svPieceTint(q); }
      SV9.lastSleep=d&&d.sleep!=null?d.sleep:null; SVRF.dirty=true; }catch(e){ console.warn('[Bunker] continuar: construção',e); } finally{ SVBM.silent=false; } return r; }; }

/* ---------------- console ---------------- */
{ const c0=CMDS.sv_construir&&CMDS.sv_construir.f; if(c0) CMDS.sv_construir.f=a=>{ c0(a); for(const [id,q] of [['lata_vazia',6],['trapos',8],['jornal',3]]) svStackIn(SVB.items,{id,q}); cprint('também latas, trapos e jornal (arame, cama e fogueira)'); }; }
CMDS.sv_tetos={cheat:1,d:'sv_tetos · quantos tetos você construiu e o apoio de cada um',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } svRfSolve(); cprint(`${SVRF.list.length} tetos · `+SVRF.list.map(r=>`${r.gx},${r.gz}:${r.sd==null?'sem apoio':r.sd}`).join(' ')); }};
