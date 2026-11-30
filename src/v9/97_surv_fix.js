/* ================= v9 · SOBREVIVÊNCIA · SEM FACA NO COMEÇO E ESTADO DAS ARMAS ACHADAS =================
   · na cidade não existe mais "a faca de sempre": V/F só puxa uma arma branca se o Sargento tiver uma (achada ou fabricada).
     Nova arma branca: faca de cozinha (gavetas e armários de cozinha, bancada com sucata e fita)
   · arma de fogo achada vem com estado (durabilidade 0–100%), que gasta a cada tiro; muito gasta ela falha às vezes e quebrada não atira
   · o que se sabe da arma achada (estado, durabilidade e quantas balas tem no pente) só aparece depois de conferir:
     segurar R com ela na mão até a animação de conferir terminar. Arma fabricada já vem conhecida */

/* ---------------- faca só se tiver ---------------- */
SVMEL.faca={n:'Faca de cozinha',kg:0.25,dmg:1.0,reach:0,dur:80,d:'Pequena e rápida. Melhor que os punhos.'};
SVIT.faca={n:SVMEL.faca.n,cat:'melee',kg:0.25,d:`${SVMEL.faca.d} Dano ×1, aguenta 80 golpes.`,use:{t:0.5,v:'Empunhando',f:()=>{}}};
{ const add=(t,e)=>{ if(SVLT[t]) SVLT[t].L.push(e); }; add('armario_coz',['faca',1.4]); add('balcao',['faca',0.5]); add('mesa',['faca',0.25]); add('caixa_ferr',['faca',0.3]); add('zumbi',['faca',0.15]); }
SVRC.push({id:'faca',cat:'Corpo a corpo',out:['faca',1],need:[['sucata',2],['fita',1]],t:4,b:1});
{ const ic=svIcon; svIcon=function(it){ if(it&&it.id==='faca') return '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M10 38l6-6" stroke="#3a2a1a" stroke-width="5"/><path d="M16 32l20-22q2 6-4 14l-12 12z" fill="#c8ccd0" stroke="#1a1612" stroke-width="2"/></svg>'; return ic.apply(this,arguments); }; }
{ const pm=svPropMelee; svPropMelee=function(id){ if(id!=='faca') return pm.apply(this,arguments); const k='sv_faca'; if(HPROP[k]) return k; const g=new THREE.Group();
    const h=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.011,0.1,10),new THREE.MeshPhongMaterial({color:0x2a1a10,shininess:20})); g.add(h);
    const b=new THREE.Mesh(new THREE.BoxGeometry(0.028,0.17,0.003),new THREE.MeshPhongMaterial({color:0xc8ccd0,shininess:140,specular:0xffffff})); b.position.y=0.135; b.rotation.y=Math.PI/2; g.add(b);
    g.position.set(0,0.01,-0.01); g.rotation.x=-0.35; HPROP[k]=g; return k; }; }
function svNoKnife(){ return CUR==='surv'&&!SVB.melee; }
{ const dk=drawKnife; drawKnife=function(){ if(svNoKnife()){ if(!SVH._nk||G.t-SVH._nk>3){ SVH._nk=G.t; toast('Sem arma branca. Ache ou fabrique uma (faca, taco, facão…).'); } return; } return dk.apply(this,arguments); }; }
{ const cw=cycleWeapon; cycleWeapon=function(dir){ if(svNoKnife()){ if(Wp.inv.length>1) switchTo((Wp.cur+dir+Wp.inv.length)%Wp.inv.length); return; } return cw.apply(this,arguments); }; }
/* se a arma branca quebrar (ou sair da mão) com a faca puxada, volta para a arma de fogo */
v9On('frame',()=>{ if(CUR==='surv'&&Wp.knifeOut&&!SVB.melee&&Wp.inv.length&&!(typeof FIN!=='undefined'&&FIN.on)){ Wp.knifeOut=false; Wp.kAct=null; Wp.swapT=0.35; try{ setGunModel(); hudAmmo(); }catch(e){} } });
{ const ks=knifeStrike; knifeStrike=function(){ if(CUR==='surv'&&!SVB.melee) return false; return ks.apply(this,arguments); }; }

/* ---------------- estado das armas de fogo ---------------- */
function svWLbl(c){ return c<=0?'Quebrada':c<0.25?'Muito gasta':c<0.5?'Gasta':c<0.8?'Boa':'Ótima'; }
function svWCol(c){ return c<=0?'#c8452e':c<0.25?'#d07040':c<0.5?'#d0b050':c<0.8?'#a0c070':'#70c0a0'; }
function svWInit(o,R){ if(o&&o.cond==null){ const r=R?R():Math.random(); o.cond=Math.round((0.12+r*0.83)*100)/100; } return o; }
/* sorteia o estado quando a arma aparece num móvel/chão (o sorteio do 84 só dá o pente) */
{ const si=svStackIn; svStackIn=function(list,it){ if(it&&it.id==='w') svWInit(it); return si.apply(this,arguments); }; }
/* arma fabricada: nova e conhecida */
{ const cd=svCraftDone; svCraftDone=function(r){ const old=new Set(SVB.items), res=cd.apply(this,arguments); if(r&&r.out&&String(r.out[0]).startsWith('w:')) for(const it of SVB.items) if(it.id==='w'&&!old.has(it)){ it.cond=1; it.kn=1; } return res; }; }
CMDS.sv_arma_ok={cheat:1,d:'sv_arma_ok · a arma na mão fica conhecida e nova',f:()=>{ const s=curSlot(); if(s){ s.cond=1; s.kn=1; hudAmmo(); } }};
/* durabilidade gasta a cada tiro (uma arma ótima aguenta ~500 tiros até quebrar) */
v9On('fire',s=>{ if(CUR!=='surv'||!s) return; svWInit(s); const W=WEAPONS[s.id]||{}; s.cond=Math.max(0,s.cond-(W.pellets?0.004:W.auto?0.0014:0.0022)); if(s.cond<=0){ banner((W.name||'Arma')+' quebrou','Não atira mais. Desmonte na bancada ou largue','red'); try{ Snd.sample('wood_break',{vol:0.5,rate:1.6}); }catch(e){} } });
/* muito gasta: falha às vezes (clique seco); quebrada não atira */
{ const f0=fire; fire=function(){ if(CUR==='surv'){ const s=curSlot(); if(s&&s.cond!=null&&s.cond<0.25&&s.mag>0){ const p=s.cond<=0?1:0.03+(0.25-s.cond)*0.4;
      if(Math.random()<p){ Wp.fireCd=s.cond<=0?0.5:0.4; Wp.lastShot=G.t; try{ Snd.dry?Snd.dry():Snd.ui('deny'); }catch(e){} if(s.cond>0&&(!SVH._jam||G.t-SVH._jam>4)){ SVH._jam=G.t; toast('A arma falhou. Está muito gasta.',{bad:true}); } return; } } }
    return f0.apply(this,arguments); }; }
/* conferir (segurar R até o fim da animação) revela tudo */
function svWReveal(s){ if(!s||s.kn) return; svWInit(s); s.kn=1; const W=WEAPONS[s.id]||{};
  banner(W.name||'Arma',`Estado: ${svWLbl(s.cond)} · durabilidade ${Math.round(s.cond*100)}% · munição ${s.mag|0}/${W.mag|0}`,s.cond<0.25?'red':'');
  try{ chkAmmoFlash(); }catch(e){} try{ if(SVI.open) svInvDraw(); }catch(e){} }
v9On('frame',()=>{ if(CUR!=='surv'||!VMA.on||VMA.kind!=='check'||!VMA.slot||VMA.slot.kn) return; if(VMA.ta>=VMA.len*0.88) svWReveal(VMA.slot); });
/* HUD: pente desconhecido mostra "?" e o nome leva o estado quando conhecido */
{ const ha=hudAmmo; hudAmmo=function(){ const r=ha.apply(this,arguments); try{ if(CUR==='surv'&&!Wp.knifeOut){ const s=curSlot(); if(s&&!svUnarmed()){ svWInit(s); const m=$('#mag'), n=$('#wname');
        if(!s.kn){ if(m) m.textContent='?'; if(n&&!/·/.test(n.textContent)) n.textContent+=' · ?'; }
        else if(n&&s.cond<0.5&&!/·/.test(n.textContent)){ n.textContent+=' · '+svWLbl(s.cond); n.style.color=svWCol(s.cond); } } } }catch(e){} return r; }; }
v9On('fire',()=>{ if(CUR==='surv') try{ const s=curSlot(); if(s&&!s.kn) $('#mag').textContent='?'; }catch(e){} });
/* mochila, dica e painel: o que não foi conferido fica "?" */
{ const d0=svItD; svItD=function(it){ if(it&&it.id==='w'){ svWInit(it); const W=WEAPONS[it.w]||{}, c=SVCAL[it.w]; const kind=W.pellets?'Espingarda':W.auto?'Automática':'Semiautomática', cal=c?SVAM[c].n.replace('Munição ','').replace('Cartuchos ',''):'—';
      return it.kn?`${kind} · ${svWLbl(it.cond)} (${Math.round(it.cond*100)}%) · pente ${it.mag|0}/${W.mag} · usa ${cal}`:`${kind} · usa ${cal} · estado e munição desconhecidos (segure R com ela na mão para conferir)`; } return d0.apply(this,arguments); }; }
{ const sc=svCell; svCell=function(it){ let h=sc.apply(this,arguments); if(it&&it.id==='w'&&!it.kn&&it.rv===undefined) h=h.replace(/<span class="sv2q">[^<]*<\/span>/,'<span class="sv2q">?/'+((WEAPONS[it.w]||{}).mag|0)+'</span>'); return h; }; }
{ const th=svTipHtml; svTipHtml=function(it){ let h=th.apply(this,arguments); if(it&&it.id==='w'){ svWInit(it); const W=WEAPONS[it.w]||{};
      if(!it.kn) h=h.replace(/(<span>Pente<\/span><b>)[^<]*(<\/b>)/,'$1? / '+W.mag+'$2').replace(/(<div class="tr"><span>Pente)/,'<div class="tr"><span>Estado</span><b style="color:#d0b050">? (segure R para conferir)</b></div>$1');
      else h=h.replace(/(<div class="tr"><span>Pente)/,`<div class="tr"><span>Estado</span><b style="color:${svWCol(it.cond)}">${svWLbl(it.cond)}</b></div><div class="tr"><span>Durabilidade</span><b>${Math.round(it.cond*100)}%</b></div>$1`); } return h; }; }
/* recarregar com a arma desconhecida: o pente fica conhecido? Não: só a conferida mostra tudo. Mas ao esvaziar o pente, o "?" vira 0 */
v9On('frame',()=>{ if(CUR!=='surv') return; const s=curSlot(); if(s&&!s.kn&&s.mag<=0&&!svUnarmed()){ const m=$('#mag'); if(m&&m.textContent==='?') m.textContent='0'; } });

/* ---------------- paredes finas (81): colisão com várias caixas, tiro e móveis encostados ---------------- */
{ const cp=cellPush; cellPush=function(p,r,x,z){ const b=CELLBOX.get(z*MW+x); if(b&&Array.isArray(b[0])){ for(const q of b) pushOutBox(p,r,q[0],q[1],q[2],q[3]); return; } return cp.apply(this,arguments); }; }
/* tiro: a grade diz "parede" na célula inteira; na cidade a bala só para se acertar a parede fina de verdade */
function svRayBox(ox,oz,dx,dz,q){ let t0=-Infinity, t1=Infinity, nx=0, nz=0;
  if(Math.abs(dx)<1e-9){ if(ox<q[0]||ox>q[2]) return null; } else { let a=(q[0]-ox)/dx, b=(q[2]-ox)/dx, n=-Math.sign(dx); if(a>b){ const s=a; a=b; b=s; } if(a>t0){ t0=a; nx=n; nz=0; } t1=Math.min(t1,b); }
  if(Math.abs(dz)<1e-9){ if(oz<q[1]||oz>q[3]) return null; } else { let a=(q[1]-oz)/dz, b=(q[3]-oz)/dz, n=-Math.sign(dz); if(a>b){ const s=a; a=b; b=s; } if(a>t0){ t0=a; nx=0; nz=n; } t1=Math.min(t1,b); }
  if(t1<Math.max(0,t0)) return null; return [Math.max(0,t0),nx,nz]; }
{ const rw=rayWall; rayWall=function(o,d,max){ if(CUR!=='surv') return rw.apply(this,arguments);
    let base=0, oo=o, left=max;
    for(let it=0;it<10;it++){ const t=rw.call(this,oo,d,left); if(RH.kind!=='wall') return base+t;
      const hx=oo.x+d.x*t, hz=oo.z+d.z*t, cx=Math.floor((hx+d.x*1e-3)/S), cz=Math.floor((hz+d.z*1e-3)/S), B=CELLBOX.get(cz*MW+cx);
      if(B===undefined||B===null) return base+t;
      const L=Array.isArray(B[0])?B:[B]; let best=null; for(const q of L){ const r=svRayBox(hx,hz,d.x,d.z,q); if(r&&(!best||r[0]<best[0])) best=r; }
      const X0=cx*S, Z0=cz*S; const ex=Math.abs(d.x)>1e-9?((d.x>0?X0+S:X0)-hx)/d.x:Infinity, ez=Math.abs(d.z)>1e-9?((d.z>0?Z0+S:Z0)-hz)/d.z:Infinity, te=Math.max(0,Math.min(ex,ez));
      if(best&&best[0]<=te+1e-4){ const tt=base+t+best[0]; if(tt>max) break; RH.kind='wall'; RH.nx=best[1]; RH.nz=best[2]; RH.ny=0; return tt; }
      const adv=t+te+0.002; base+=adv; left=max-base; if(left<=0) break; oo={x:oo.x+d.x*adv,y:oo.y+d.y*adv,z:oo.z+d.z*adv}; }
    RH.kind='none'; return max; }; }
/* móveis, quadros e recipientes que encostavam na face da parede grossa: andam até a face da parede fina */
function svWallShift(){ const W=SV.CW, H=SV.CH, sh=(S-SV.WT)/2;
  /* para que lado fica a parede em que o móvel encosta: recipiente, do ponto de pegar para o móvel; decoração, o contrário de para onde ela olha */
  const shiftOf=(o,a,c)=>{ if(!a&&!c) return null; const u=Math.floor(o.x/S)-SV.OX, v=Math.floor(o.z/S); if(u<0||v<0||u>=W||v>=H) return null; const k=v*W+u; if(SV.SK[k]!==SVS.none||SV.BI[k]<0) return null;
    if(!svIsBW(u+a,v+c)) return null; const X0=(u+SV.OX)*S, Z0=v*S; const dist=a>0?X0+S-o.x:a<0?o.x-X0:c>0?Z0+S-o.z:o.z-Z0; if(dist>1.15) return null; return [a*sh,c*sh]; };
  const dirOf=(dx,dz)=>Math.abs(dx)>Math.abs(dz)?[Math.sign(dx),0]:Math.abs(dz)>1e-3?[0,Math.sign(dz)]:[0,0];
  const deco=[]; for(const L of SVDC.byChunk.values()) for(const it of L) deco.push(it);
  const onTop=it=>it.y>0.1&&!/frame|mirror/.test(it.m||'');
  const bases=[]; for(const c of SVC.list) if(c.b>=0) bases.push({o:c,d:shiftOf(c,...dirOf(c.x-c.ix,c.z-c.iz)),keys:[['x','z'],['ix','iz']]});
  for(const it of deco){ if(!(it.m||it.fx==='vaso'||it.fx==='pia'||it.fx==='banheira')||onTop(it)) continue; bases.push({o:it,d:shiftOf(it,...dirOf(-Math.sin(it.ry||0),-Math.cos(it.ry||0))),keys:[['x','z']]}); }
  /* o que fica em cima (rádio, garrafas, micro-ondas, lampião) segue o móvel de baixo */
  const follow=[]; for(const it of deco){ if(!onTop(it)) continue; let best=null, bd=0.35; for(const B of bases){ if(!B.d) continue; const dd=Math.hypot(B.o.x-it.x,B.o.z-it.z); if(dd<bd){ bd=dd; best=B; } } if(best) follow.push([it,best.d]); }
  let n=0; for(const B of bases) if(B.d){ n++; for(const [kx,kz] of B.keys){ if(B.o[kx]!=null) B.o[kx]+=B.d[0]; if(B.o[kz]!=null) B.o[kz]+=B.d[1]; } }
  for(const [it,d] of follow){ it.x+=d[0]; it.z+=d[1]; } return n; }
{ const sp=svcPlace; svcPlace=function(){ const r=sp.apply(this,arguments); try{ svWallShift(); }catch(e){ console.warn('[Bunker] sobrevivência: móveis nas paredes finas',e); } return r; }; }

/* ---------------- casas: nada tapando portas e passagens ----------------
   o sofá, a cama, a poltrona, o relógio, a mesa, a banheira (os que têm colisão) às vezes ficavam na frente de uma passagem entre
   cômodos ou da porta: a casa parecia sem porta ou com o corredor fechado. Aqui marca as passagens (célula livre com parede dos dois
   lados) e a porta, mais a célula de cada lado na direção de quem passa, e tira o móvel cuja caixa invade a faixa de 1,3 m do meio */
function svDecorFoot(it){ let hw=0.4, hd=0.4;
  if(it.m&&svPhOk(it.m)){ const f=svPhFit(it.m), [sx,,sz]=svPhScale(it); const w=f.size.x*sx/2, d=f.size.z*sz/2, cs=Math.abs(Math.cos(it.ry||0)), sn=Math.abs(Math.sin(it.ry||0)); hw=w*cs+d*sn; hd=w*sn+d*cs; }
  else if(it.fx==='banheira'){ const cs=Math.abs(Math.cos(it.ry)); hw=cs>0.5?0.85:0.4; hd=cs>0.5?0.4:0.85; }
  return [it.x-hw*0.9,it.x+hw*0.9,it.z-hd*0.9,it.z+hd*0.9]; }
function svClearLanes(){ const W=SV.CW, H=SV.CH, id=(u,v)=>v*W+u, isW=(u,v)=>u>=0&&v>=0&&u<W&&v<H&&(SV.SK[id(u,v)]===SVS.wall||SV.SK[id(u,v)]===SVS.win);
  const lanes=[]; const wx=u=>(u+SV.OX)*S+S/2, wz=v=>v*S+S/2;
  const lane=(u,v,ax)=>{ if(u<0||v<0||u>=W||v>=H||SV.SK[id(u,v)]!==SVS.none) return; const cx=wx(u), cz=wz(v), h=0.65;
    lanes.push(ax==='z'?[cx-h,cx+h,cz-S/2,cz+S/2]:[cx-S/2,cx+S/2,cz-h,cz+h]); };
  for(const b of SV.bld){ if(!b.rooms&&b.type!=='casa') continue;
    for(let v=b.z0;v<=b.z1;v++) for(let u=b.x0;u<=b.x1;u++){ if(SV.SK[id(u,v)]!==SVS.none) continue; const door=b.door&&b.door[0]===u&&b.door[1]===v;
      const ew=isW(u-1,v)&&isW(u+1,v), ns=isW(u,v-1)&&isW(u,v+1);
      const r=door?3:1;   /* a porta da rua: o caminho de fora (barris, pedras) também fica livre */
      if(ew||door&&(b.side<2)) for(let s=-r;s<=r;s++) lane(u,v+s,'z');
      if(ns||door&&(b.side>=2)) for(let s=-r;s<=r;s++) lane(u+s,v,'x'); } }
  return lanes; }
function svDecorUnblock(){ const lanes=svClearLanes(); let n=0; const hit=(a,l)=>a[0]<l[1]&&a[1]>l[0]&&a[2]<l[3]&&a[3]>l[2];
  for(const [k,L] of SVDC.byChunk){ const drop=new Set();
    for(const it of L) if(it.box&&lanes.some(l=>hit(svDecorFoot(it),l))) drop.add(it);
    if(!drop.size) continue; n+=drop.size;
    /* o que estava em cima do móvel tirado (rádio, garrafas) e as cadeiras da mesa vão junto */
    for(const it of L) if(!drop.has(it)&&!it.box&&it.m) for(const d of drop) if(Math.hypot(it.x-d.x,it.z-d.z)<1.1&&(it.y>0.1||it.m==='WoodenChair_01')) drop.add(it);
    SVDC.byChunk.set(k,L.filter(it=>!drop.has(it))); }
  SVDC.unblocked=n; return n; }
{ const sp=svcPlace; svcPlace=function(){ const r=sp.apply(this,arguments); try{ svDecorUnblock(); }catch(e){ console.warn('[Bunker] sobrevivência: móveis nas passagens',e); } return r; }; }
/* recipientes (sem colisão, mas o móvel desenhado tapava a passagem por baixo dos olhos): também saem da faixa */
{ const sp=svcPlace; svcPlace=function(){ const r=sp.apply(this,arguments); try{ const lanes=svClearLanes(); const bad=new Set();
      for(const c of SVC.list){ if(c.b<0) continue; const T=SVLT[c.type]; if(!T||!T.m) continue; const w=T.m[0]/2, d=T.m[2]/2, rot=Math.abs(Math.sin(c.ry||0))>0.5; const hw=rot?d:w, hd=rot?w:d;
        const a=[c.x-hw*0.85,c.x+hw*0.85,c.z-hd*0.85,c.z+hd*0.85]; if(lanes.some(l=>a[0]<l[1]&&a[1]>l[0]&&a[2]<l[3]&&a[3]>l[2])) bad.add(c); }
      if(bad.size){ SVC.list=SVC.list.filter(c=>!bad.has(c)); for(const [k,L] of SVDC.byChunk) SVDC.byChunk.set(k,L.filter(it=>!((it.y||0)>0.1&&[...bad].some(c=>Math.hypot(it.x-c.x,it.z-c.z)<0.6)))); for(const [k,L] of SVC.byChunk) SVC.byChunk.set(k,L.filter(c=>!bad.has(c))); } SVC.unblocked=bad.size; }catch(e){ console.warn('[Bunker] sobrevivência: recipientes nas passagens',e); } return r; }; }
/* a porta da casa de partida aguenta mais (os zumbis do começo não derrubam antes de o jogador ver) */
{ const b0=svBegin; svBegin=function(){ const r=b0.apply(this,arguments); try{ const h=SV.spawn&&SV.spawn.home; if(h&&h.door){ const p=SVBM.byCell.get((h.door[0]+SV.OX)+','+h.door[1]); if(p){ p.max=p.hp=900; p.locked=false; p.open=false; } } }catch(e){} return r; }; }
/* parede da cidade derrubada: as vizinhas refazem a colisão fina (o braço que ia até ela some ou passa a ir até a borda) */
{ const cr=svCityRemove; svCityRemove=function(o){ const r=cr.apply(this,arguments); try{ for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){ const u=o.u+a, v=o.v+c; if(!svIsBW(u,v)) continue; const q=svWallBoxes(u,v); if(q) CELLBOX.set(v*MW+u+SV.OX,q.length===1?q[0]:q); } }catch(e){} return r; }; }
