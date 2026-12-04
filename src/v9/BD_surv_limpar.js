/* ================= v9 · SOBREVIVÊNCIA · LIMPAR DESTROÇOS =================
   · modo construir (B) · grupo 4 ganhou "Limpar": mire no chão e segure o clique. Uma célula com destroços (restos de parede ou cerca
     que caiu, pedaços soltos do AU, montes de escombros, toco de árvore) leva ~1,2 s; um prédio desabado ou sem telhado limpa inteiro
     (tempo pela área). Marreta ou machado na mochila/mão deixa 60% mais rápido
   · o que tinha nos montes vai para a mochila (o que não cabe fica num monte no chão), e sai um pouco de material da limpeza
   · o desenho: célula limpa (q.cl no SVWD.gone) e prédio limpo (b.svClr) ficam de fora do svWdRubble (A6) e do svDbFloor (AU) por
     embrulho; toco limpo (q.cl no SVTR.gone) o A7 pula. Pedaços do SVDB.rec dentro da área saem e o lote é refeito
   · salvar: d.bdc (células), d.bdb (prédios), d.bdt (tocos). Cooperativo: 'svcl' [tipo, chave] (0 célula, 1 prédio, 2 toco) */

const SVBD={hold:0,tgt:null,gh:null,ghK:'',snd:0};
SVBNM.clean='Limpar';
{ const g=SVBG.find(q=>q.k.includes('demo')); if(g&&!g.k.includes('clean')){ g.k.push('clean'); g.n='Demolir'; } }
SVBSLOT.length=0; for(const g of SVBG) SVBSLOT.push(...g.k);
try{ SVXBI.clean='M14 3l-3 9 M8 12h8l2 9H6z M9 16v5 M12 16v5 M15 16v5'; }catch(e){}

/* ---------------- o que está sujo ---------------- */
function svBdBldAt(x,z){ const u=x-SV.OX; if(u<0||z<0||u>=SV.CW||z>=SV.CH) return null; const bi=SV.BI[z*SV.CW+u]; if(bi<0) return null; const b=SV.bld[bi]; if(!b||b.svClr||!((b.noRoof&&b.svRub)||b.svCol)) return null; return b; }
function svBdBox(x,z,m){ m=m||0; return [x*S-m,z*S-m,x*S+S+m,z*S+S+m]; }
function svBdIn(B,x,z){ return x>B[0]&&x<B[2]&&z>B[1]&&z<B[3]; }
/* o que tem na área [x0,z0,x1,z1] */
function svBdScan(B){ let n=0; const recs=[];
  if(typeof SVDB!=='undefined'){ const k0=svWdCK(Math.floor(B[0]/S)-SV.OX-1,Math.floor(B[1]/S)-1), k1=svWdCK(Math.floor(B[2]/S)-SV.OX+1,Math.floor(B[3]/S)+1); void k0; void k1;
    for(const [key,L] of SVDB.rec) for(const R of L) if(svBdIn(B,R[1],R[3])){ recs.push([key,R]); n++; }
    for(const c of SVDB.live) if(svBdIn(B,c.p.x,c.p.z)) n++; }
  const piles=SVC.piles.filter(p=>p.type==='escombros'&&svBdIn(B,p.x,p.z)); n+=piles.length; return {n,recs,piles}; }
function svBdTarget(c){ if(!c) return null; const u=c.x-SV.OX, z=c.z; if(u<0||z<0||u>=SV.CW||z>=SV.CH) return null; const k=z*SV.CW+u;
  const b=svBdBldAt(c.x,c.z); if(b){ const R=svRoofBox(b), B=[R.X0-1.2,R.Z0-1.2,R.X1+1.2,R.Z1+1.2], cells=(b.x1-b.x0+1)*(b.z1-b.z0+1); return {kind:1,b,B,key:'b'+b.n,t:clamp(cells*0.16,4,14),n:'destroços do prédio'}; }
  const B=svBdBox(c.x,c.z,0.15), sc=svBdScan(B), g=SVWD.gone.get(k), wall=g&&!g.cl&&!g.re&&!SVBM.byCell.has(svCellKey(c.x,c.z)), tr=typeof SVTR!=='undefined'?SVTR.gone.get(k):null, stump=tr&&!tr.cl;
  if(!wall&&!stump&&!sc.n) return null;
  return {kind:stump&&!wall&&!sc.n?2:0,k,x:c.x,z:c.z,B,key:'c'+k,t:stump?2.2:1.2,wall,stump,n:stump?'toco':wall?'restos de '+(g.s===SVS.win?'janela':(SVWDK[g.kd]?SVWDK[g.kd].n:'parede').toLowerCase()):'destroços'}; }

/* ---------------- limpar ---------------- */
function svBdPileDel(p){ const i=SVC.piles.indexOf(p); if(i>=0) SVC.piles.splice(i,1); if(p.mesh){ MAPG.surv.remove(p.mesh); try{ p.mesh.geometry.dispose(); }catch(e){} }
  const c=p.dbc; if(c&&typeof SVDB!=='undefined'){ const j=SVDB.loot.indexOf(c); if(j>=0) SVDB.loot.splice(j,1); MAPG.surv.remove(c.m); try{ c.m.geometry.dispose(); }catch(e){} } }
function svBdApply(T,me){ const keys=new Set(), out=[];
  /* pedaços soltos e parados */
  if(typeof SVDB!=='undefined'){ for(const c of SVDB.live.slice()) if(svBdIn(T.B,c.p.x,c.p.z)){ const i=SVDB.live.indexOf(c); SVDB.live.splice(i,1); MAPG.surv.remove(c.m); try{ c.m.geometry.dispose(); }catch(e){} }
    let nr=0; for(const [key,L] of SVDB.rec){ const n0=L.length; for(let i=L.length-1;i>=0;i--) if(svBdIn(T.B,L[i][1],L[i][3])) L.splice(i,1); if(L.length!==n0){ nr+=n0-L.length; try{ svDbBatch(key); }catch(e){} } }
    if(me) for(let i=0;i<Math.min(6,Math.floor(nr/3));i++) out.push([Math.random()<0.5?'tijolo':'sucata',1]); }
  /* montes de escombros: o que tem dentro vai para a mochila */
  for(const p of SVC.piles.filter(p=>p.type==='escombros'&&svBdIn(T.B,p.x,p.z))){ if(me) for(const it of p.items) out.push(it); svBdPileDel(p); }
  if(T.kind===1){ const b=T.b; b.svClr=true; keys.add(svRoofKey(b)); for(let v=b.z0-1;v<=b.z1+1;v++) for(let u=b.x0-1;u<=b.x1+1;u++){ const k=v*SV.CW+u, g=SVWD.gone.get(k); if(g&&!g.cl&&(g.bi===b.n||!g.re)){ g.cl=1; keys.add(svWdCK(u,v)); } }
    if(me){ const casa=b.type==='casa'; out.push(['tijolo',2+Math.floor(Math.random()*3)],[casa?'madeira':'sucata',2+Math.floor(Math.random()*2)]); if(Math.random()<0.6) out.push(['pregos',2+Math.floor(Math.random()*4)]); } }
  else { const u=T.x-SV.OX, v=T.z, k=T.k, g=SVWD.gone.get(k); if(g&&!g.re){ if(!g.cl&&me){ const kd=g.kd; out.push(kd==='cerca'?['madeira',1]:kd==='alambrado'?['sucata',1]:kd==='c'?['sucata',1]:['tijolo',1]); } g.cl=1; keys.add(svWdCK(u,v)); }
    const tr=typeof SVTR!=='undefined'?SVTR.gone.get(k):null; if(tr&&!tr.cl){ tr.cl=1; keys.add(svWdCK(u,v)); if(me) out.push(['madeira',1+(Math.random()<0.5?1:0)]); } }
  if(keys.size) try{ svWdRebuild([...keys]); }catch(e){ console.warn('[Bunker] limpar: pedaço',e); }
  return out; }
function svBdGive(out,x,z){ const got=[]; for(const it of out){ const o=Array.isArray(it)?{id:it[0],q:it[1]}:Object.assign({},it); if(!o.id||!(o.q>0)) continue; const put=svBagAdd(o); if(put) got.push([o.id,put]); if(put<o.q){ try{ const pl=svPileAt(x,z,'chao'); svStackIn(pl.items,Object.assign({},o,{q:o.q-put})); }catch(e){} } }
  return got; }
function svBdDo(T){ const out=svBdApply(T,true), cx=(T.B[0]+T.B[2])/2, cz=(T.B[1]+T.B[3])/2, got=svBdGive(out,P.pos.x,P.pos.z);
  try{ for(let i=0;i<(T.kind===1?8:3);i++) wPuff(T.B[0]+Math.random()*(T.B[2]-T.B[0]),0.2+Math.random()*0.5,T.B[1]+Math.random()*(T.B[3]-T.B[1]),1,0x8c8678,0.35,1.4,0.3,0.4); }catch(e){}
  try{ Snd.sample('body_fall',{vol:0.5,rate:1.4,x:cx,z:cz,range:40}); svNoise(P.pos.x,P.pos.z,12); }catch(e){}
  toast('Limpo: '+T.n+(got.length?' · '+got.map(([id,q])=>q+' '+((SVIT[id]||{n:id}).n||id).toLowerCase()).join(', '):''));
  if(typeof svCoSend==='function') try{ svCoSend('svcl',[T.kind,T.kind===1?T.b.n:T.k]); }catch(e){} }

/* ---------------- modo construir: fatia Limpar ---------------- */
function svBdGhost(T){ if(!SVBD.gh){ SVBD.gh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffc24a,transparent:true,opacity:0.16,depthWrite:false})); SVBD.gh.renderOrder=5; MAPG.surv.add(SVBD.gh); }
  const g=SVBD.gh; if(!T){ g.visible=false; return; } g.visible=true; const B=T.B; g.scale.set(B[2]-B[0],0.5,B[3]-B[1]); g.position.set((B[0]+B[2])/2,0.25,(B[1]+B[3])/2); }
function svBdTool(){ return svHasTool(['marreta','machado','pe_de_cabra']); }
SVBBF.clean=function(A,gh){ gh.visible=false; SVBM.act=null; const c=svBbGroundCell(A), T=svBdTarget(c); svBdGhost(T);
  if(!T){ SVBD.hold=0; SVBD.tgt=null; return 'Limpar: olhe para o chão onde tem destroços, restos de parede, monte de escombros ou toco'; }
  if(!SVBD.tgt||SVBD.tgt.key!==T.key){ SVBD.hold=0; SVBD.tgt=T; }
  const k=svBdTool()?1.6:1, dt=Math.min(0.05,SVBD.dt||0.016);
  if(IN.fire){ SVBD.hold+=dt*k; SVBD.snd-=dt; if(SVBD.snd<=0){ SVBD.snd=0.42+Math.random()*0.2; try{ Snd.sample(Math.random()<0.5?'knife_wall_tip':'wood_break',{vol:0.35,rate:0.7+Math.random()*0.4})||Snd.step(false); }catch(e){} try{ wPuff(T.B[0]+Math.random()*(T.B[2]-T.B[0]),0.15,T.B[1]+Math.random()*(T.B[3]-T.B[1]),1,0x8c8678,0.25,1,0.25,0.3); }catch(e){} } }
  else SVBD.hold=Math.max(0,SVBD.hold-dt*2);
  if(SVBD.hold>=T.t){ SVBD.hold=0; SVBD.tgt=null; svBdDo(T); svBdGhost(null); return ''; }
  return `Limpar ${T.n}`+(SVBD.hold>0?` · ${Math.min(99,Math.round(SVBD.hold/T.t*100))}%`:` · segure o clique (${Math.round(T.t/k*10)/10} s)`)+(k>1?'':' · marreta ou machado é mais rápido'); };
v9On('frame',dt=>{ SVBD.dt=dt; if(SVBD.gh&&SVBD.gh.visible&&(!SVBM.on||CUR!=='surv'||SVBSLOT[SVBM.sel]!=='clean')) svBdGhost(null); });

/* ---------------- desenho: limpo fica de fora ---------------- */
{ const wr=svWdRubble; svWdRubble=function(g,ci,cj){ const flip=[], bf=[]; for(const q of SVWD.gone.values()) if(q.cl&&!q.re){ q.re=true; flip.push(q); } for(const b of SV.bld) if(b.svClr&&b.svRub){ b.svRub=false; bf.push(b); }
    try{ return wr.apply(this,arguments); } finally{ for(const q of flip) q.re=false; for(const b of bf) b.svRub=true; } }; }
if(typeof svDbFloor==='function'){ const df=svDbFloor; svDbFloor=function(g,ci,cj){ const bf=[]; for(const b of SV.bld) if(b.svClr&&b.svCol){ b.svCol=false; bf.push(b); } try{ return df.apply(this,arguments); } finally{ for(const b of bf) b.svCol=true; } }; }
/* passo: prédio limpo volta a soar como chão */
if(typeof svFsSurf==='function'){ const fs=svFsSurf; svFsSurf=function(x,z){ const r=fs.apply(this,arguments); if(r==='gravel'&&CUR==='surv'){ const u=Math.floor(x/S)-SV.OX, v=Math.floor(z/S); if(u>=0&&v>=0&&u<SV.CW&&v<SV.CH){ const bi=SV.BI[v*SV.CW+u], b=bi>=0?SV.bld[bi]:null; if(b&&b.svClr) return 'concrete'; } } return r; }; }

/* ---------------- salvar, campanha nova, cooperativo ---------------- */
if(typeof svSaveData==='function'){ const sd=svSaveData; svSaveData=function(){ const d=sd.apply(this,arguments); try{ if(d){ d.bdc=[...SVWD.gone.values()].filter(q=>q.cl).map(q=>q.k); d.bdb=SV.bld.filter(b=>b.svClr).map(b=>b.n); d.bdt=typeof SVTR!=='undefined'?[...SVTR.gone.values()].filter(q=>q.cl).map(q=>q.k):[]; } }catch(e){} return d; }; }
if(typeof svLoadApply==='function'){ const la=svLoadApply; svLoadApply=function(d){ const r=la.apply(this,arguments); try{ const keys=new Set();
      for(const k of (d&&d.bdc)||[]){ const q=SVWD.gone.get(k); if(q){ q.cl=1; keys.add(svWdCK(k%SV.CW,(k/SV.CW)|0)); } }
      for(const n of (d&&d.bdb)||[]){ const b=SV.bld[n]; if(b){ b.svClr=true; keys.add(svRoofKey(b)); } }
      for(const k of (d&&d.bdt)||[]){ const q=typeof SVTR!=='undefined'?SVTR.gone.get(k):null; if(q){ q.cl=1; keys.add(svWdCK(k%SV.CW,(k/SV.CW)|0)); } }
      if(keys.size) svWdRebuild([...keys]); }catch(e){ console.warn('[Bunker] continuar: limpeza',e); } return r; }; }
{ const b0=svBegin; svBegin=function(){ SVBD.hold=0; SVBD.tgt=null; svBdGhost(null); try{ if(SV.bld) for(const b of SV.bld) b.svClr=false; }catch(e){} return b0.apply(this,arguments); }; }
if(typeof svCoRecv==='function') svCoRecv('svcl',([kind,key])=>{ kind=kind|0; key=key|0; let T=null;
  if(kind===1){ const b=SV.bld[key]; if(!b||b.svClr) return; const R=svRoofBox(b); T={kind:1,b,B:[R.X0-1.2,R.Z0-1.2,R.X1+1.2,R.Z1+1.2]}; }
  else { const u=key%SV.CW, v=(key/SV.CW)|0; T={kind,k:key,x:u+SV.OX,z:v,B:svBdBox(u+SV.OX,v,0.15)}; }
  svBdApply(T,false); });
if(typeof svCoLog==='function'){ const cl=svCoLog; svCoLog=function(t,a){ if(t==='svcl'){ const L=SVCO.log, k='L'+(a[0]|0)+':'+(a[1]|0); L.delete(k); L.set(k,[t].concat(a)); return; } return cl.apply(this,arguments); }; }
