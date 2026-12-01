/* ================= v9 · SOBREVIVÊNCIA: SALVAR E CONTINUAR A CAMPANHA (A8) =================
   · salva sozinho a cada 45 s jogando, ao pausar, ao voltar para o menu e ao fechar a página (localStorage 'sv_save1'); console sv_salvar
   · o que volta: posição, vida, fome/sede, ferimentos/infecção, hora e dia, mochila, arma branca, armas de fogo (estado e pente),
     recipientes já abertos (o que sobrou dentro), montes no chão, peças construídas (material, vida, portas abertas, caixas),
     portas das casas (trancadas/abertas/arrombadas), paredes e cercas derrubadas, rachaduras, telhados caídos, árvores derrubadas e
     troncos, estado dos carros (gasolina, bateria, motor, óleo, ligação direta), vidros quebrados, alarmes desligados, bancadas,
     lamparinas e o mapa já explorado. O sorteio da campanha (SV.run) é o mesmo, então loot, perfil dos zumbis e portas batem
   · morreu: o jogo salvo é apagado (a campanha acaba). Carros que você dirigiu voltam para a vaga de origem (com o estado salvo)
   · no menu, o cartão da Sobrevivência pergunta: continuar ou começar outra. Console sv_continuar, sv_apagar_save */
const SVSV={key:'sv_save1',ver:1,pend:null,t:0,carP:null,alP:null,conP:null,el:null,busy:false};
function svSvClean(k,v){ if(k&&k[0]==='_') return undefined; if(v&&typeof v==='object'&&(v.isObject3D||v.isMaterial||v.isTexture||v.isBufferGeometry||v instanceof Map||v instanceof Set)) return undefined; return v; }
function svSvCK(c){ if(c.car) return 'car:'+c.car; const x=c._car0?c._car0.x:c.x, z=c._car0?c._car0.z:c.z; return c.type+':'+Math.round(x*10)+','+Math.round(z*10); }
function svSvRle(a){ const out=[]; let cur=0, n=0; for(let i=0;i<a.length;i++){ const b=a[i]?1:0; if(b===cur) n++; else { out.push(n.toString(36)); cur=b; n=1; } } out.push(n.toString(36)); return out.join(','); }
function svSvUnrle(s,len){ const a=new Uint8Array(len); let i=0, cur=0; for(const t of String(s||'').split(',')){ const n=parseInt(t,36)||0; if(cur) a.fill(1,i,Math.min(len,i+n)); i+=n; cur^=1; } return a; }
function svSaveGet(){ try{ const s=localStorage.getItem(SVSV.key); if(!s) return null; const d=JSON.parse(s); return d&&d.v===SVSV.ver?d:null; }catch(e){ return null; } }
function svSaveDel(){ try{ localStorage.removeItem(SVSV.key); }catch(e){} }
function svSaveData(){ const d={v:SVSV.ver,t:Date.now(),seed:SV.seed,run:SV.run,day:SVDN.day,h:SVDN.h,
    p:{x:+P.pos.x.toFixed(2),z:+P.pos.z.toFixed(2),yaw:+P.yaw.toFixed(3),hp:Math.max(1,Math.round(P.hp))},el:Math.max(0,G.t-(SVP.t0||G.t)),killed:SVP.killed|0,
    needs:{f:SVN.fome,s:SVN.sede},w:{wounds:SVW.wounds.slice(),inf:SVW.inf,infected:!!SVW.infected},
    bag:{items:SVB.items,pack:SVB.pack,melee:SVB.melee},wp:{inv:Wp.inv.map(s=>({id:s.id,lvl:s.lvl|0,mag:s.mag|0,cond:s.cond,kn:s.kn?1:0,sil:s.sil|0})),cur:Wp.cur|0},
    cont:SVC.list.filter(c=>c.items).map(c=>[svSvCK(c),c.items,c.seen?1:0]),
    piles:SVC.piles.filter(p=>!p.keep&&p.items&&p.items.length).map(p=>[+p.x.toFixed(2),+p.z.toFixed(2),p.type,p.items]),
    pcs:SVBM.pieces.filter(p=>!p.city).map(p=>({t:p.t,gx:p.gx,gz:p.gz,ax:p.ax,tier:p.tier,hp:Math.round(p.hp),max:p.max,open:p.open?1:0,items:p.pile?p.pile.items:null})),
    cdoor:SVBM.pieces.filter(p=>p.city).map(p=>[p.gx,p.gz,p.open?1:0,p.locked?1:0,Math.round(p.hp),p.max]),
    wd:{gone:[...SVWD.gone.values()].map(q=>q.k),hp:[...SVWD.hp].map(([k,h])=>[k,Math.round(h)]),fall:SV.bld.filter(b=>b.noRoof).map(b=>b.n)},
    tr:{gone:[...SVTR.gone.keys()],hp:[...SVTR.hp].map(([k,h])=>[k,Math.round(h)]),logs:SVTR.logs.filter(L=>!L.cut).map(L=>[L.k,L.dx,L.dz,Math.round(L.hp)])},
    car:[...SVCAR.st.values()].map(D=>[D.key,+D.fuel.toFixed(3),+D.bat.toFixed(3),+D.eng.toFixed(3),+D.oil.toFixed(3),D.hot?1:0]),
    glass:typeof SVZM!=='undefined'?[...SVZM.glass]:[],alarm:typeof SVZM!=='undefined'?[...SVZM.alarms.values()].filter(A=>A.st!=='armed').map(A=>A.key):[],
    bench:SVBN.list.map(b=>[+b.x.toFixed(2),+b.z.toFixed(2),+b.ry.toFixed(3)]),
    lamps:typeof SVLP!=='undefined'?SVLP.list.map(o=>({x:o.x,y:o.y,z:o.z,ry:o.ry,wall:o.wall?1:0,fuel:o.fuel,on:o.on?1:0})):[],
    map:SVMAP.rev?svSvRle(SVMAP.rev):''};
  /* o que ainda está na mão (sem parar no meio de uma ação) */
  try{ if(SVCAR.drive) d.p.car=1; }catch(e){}
  return d; }
function svSave(manual){ if(CUR!=='surv'||SV.dead||!SV.gen||SVSV.busy||G.state==='over'||G.state==='menu') return false; if(P.down||P.hp<=0) return false;
  let s; try{ s=JSON.stringify(svSaveData(),svSvClean); }catch(e){ console.warn('[Bunker] salvar',e); if(manual) toast('Não deu para salvar.',{bad:true}); return false; }
  try{ localStorage.setItem(SVSV.key,s); }catch(e){ console.warn('[Bunker] salvar: espaço',e); if(manual) toast('Sem espaço para salvar no navegador.',{bad:true}); return false; }
  SVSV.t=0; svSaveMark(manual); return true; }
function svSaveMark(manual){ let el=SVSV.el; if(!el){ el=SVSV.el=v9El('div',''); el.id='svsaved'; document.body.appendChild(el); }
  el.textContent=manual?'Jogo salvo':'Salvo'; el.classList.add('on'); clearTimeout(SVSV.mt); SVSV.mt=setTimeout(()=>el.classList.remove('on'),1600); }
v9Css(`#svsaved{position:fixed;right:18px;bottom:16px;z-index:14;pointer-events:none;font-family:"Special Elite",monospace;font-size:12px;color:#c9a24a;opacity:0;transition:opacity .4s;letter-spacing:.08em;text-shadow:0 1px 2px #000}
#svsaved.on{opacity:.9}#svsaved::before{content:"";display:inline-block;width:9px;height:9px;margin-right:6px;border:2px solid #c9a24a;border-top-color:transparent;border-radius:50%;vertical-align:-1px;animation:svsvr .9s linear infinite}
@keyframes svsvr{to{transform:rotate(360deg)}}
#svsave{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,5,4,.72);font-family:"Special Elite",monospace}
#svsave .sv-sb{width:min(420px,92vw);background:linear-gradient(160deg,rgba(60,46,22,.96),rgba(18,13,8,.97));border:1px solid #8a6a2a;padding:18px 18px 14px;color:#e8dcc0;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#svsave h3{margin:0 0 4px;font-size:18px;color:#ffd24a;font-weight:normal}#svsave p{margin:0 0 14px;font-size:13px;color:#b8ab92;line-height:1.4}
#svsave button{display:block;width:100%;margin:6px 0;padding:10px 12px;font:inherit;font-size:14px;text-align:left;color:#efe6d2;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14);cursor:pointer}
#svsave button:hover{border-color:#c9a24a;background:rgba(90,70,30,.5)}#svsave button small{display:block;font-size:11px;color:#9a8e76;margin-top:2px}#svsave button.sv-x{text-align:center;color:#9a8e76}`);

/* ---------------- carregar ---------------- */
function svLoadGame(){ const d=svSaveGet(); if(!d){ toast('Nenhuma campanha salva.',{bad:true}); return false; }
  if(NET.mode){ toast('A Sobrevivência por enquanto é só no solo.',{bad:true}); return false; }
  SVSV.pend=d; SV.nextRun=d.run; try{ svEnter(false); }catch(e){ console.warn('[Bunker] continuar',e); SVSV.pend=null; SV.nextRun=null; return false; } return true; }
function svBenchAt(x,z,ry){ const b={x,z,ry}; b.mesh=svBenchMesh(); b.mesh.position.set(x,0,z); b.mesh.rotation.y=ry; MAPG.surv.add(b.mesh);
  b.it={x,z,r:1.9,enabled:()=>CUR==='surv'&&SVBN.list.includes(b)&&!(typeof SVI!=='undefined'&&SVI.open)&&!SVCR.open,text:()=>`${PRESS} para usar a bancada`,use:()=>svCraftOpen()}; interacts.push(b.it); SVBN.list.push(b); return b; }
function svLoadApply(d){ SVSV.busy=true;
  try{ SVDN.day=d.day|0||1; SVDN.h=+d.h||7; }catch(e){}
  try{ SVN.fome=d.needs.f; SVN.sede=d.needs.s; SVN.warn={}; svNeedHud(); }catch(e){}
  try{ SVW.wounds=(d.w.wounds||[]).slice(); SVW.inf=d.w.inf||0; SVW.infected=!!d.w.infected; SVW.warned={}; svWoundHud(); }catch(e){}
  try{ SVP.killed=d.killed|0; SVP.t0=G.t-(d.el||0); }catch(e){}
  /* mundo: paredes, telhados, árvores (sem efeito nem barulho) */
  try{ SVWD.quiet=true; for(const k of d.wd.gone||[]) svWdDestroy(k,'restore'); }catch(e){ console.warn('[Bunker] continuar: paredes',e); } finally{ SVWD.quiet=false; }
  try{ for(const [k,h] of d.wd.hp||[]) if(!SVWD.gone.has(k)&&svWdKind(k)) SVWD.hp.set(k,h); for(const bi of d.wd.fall||[]){ const b=SV.bld[bi]; if(!b) continue; b.noRoof=true; b.svRub=true; SVWD.fallenAny=true;
      for(let v=b.z0;v<=b.z1;v++) for(let u=b.x0;u<=b.x1;u++){ const k=v*SV.CW+u; if(SV.BI[k]===bi&&SV.GK[k]===SVG.floor) indoor[v*MW+u+SV.OX]=0; } SVWD.qKeys.add(svRoofKey(b)); } }catch(e){ console.warn('[Bunker] continuar: telhados',e); }
  try{ SVTR.quiet=true; const lg=new Map((d.tr.logs||[]).map(a=>[a[0],a])); for(const k of d.tr.gone||[]){ const L=lg.get(k); svTrFell(k,L?[L[1],L[2]]:[1,0]); }
    for(const F of SVTR.fall.slice()){ F.th=F.te; F.pv.rotation.set(F.dz*F.th,0,-F.dx*F.th); svTrLand(F); } SVTR.fall=[];
    for(const L of SVTR.logs.slice()){ const a=lg.get(L.k); if(!a) svTrLogDrop(L); else L.hp=a[3]; } for(const [k,h] of d.tr.hp||[]) if(SV.SK[k]===SVS.tree) SVTR.hp.set(k,h); }catch(e){ console.warn('[Bunker] continuar: árvores',e); } finally{ SVTR.quiet=false; }
  try{ for(const key of SVWD.qKeys){ const c=SV.chunks.get(key); if(!c) continue; MAPG.surv.remove(c.g); try{ svDispose(c.g); }catch(e){} SV.chunks.delete(key); } SVWD.qKeys.clear(); flowDirty=true; }catch(e){}
  /* jogador */
  try{ P.pos.set(d.p.x,0,d.p.z); P.y=0; P.vy=0; P.yaw=d.p.yaw||0; P.pitch=0; P.hp=Math.min(P.maxHp||P.hp,d.p.hp||P.hp); resetMotion(); }catch(e){}
  try{ svChunksFrame(true); }catch(e){}
  /* peças: portas das casas e o que você construiu */
  try{ const cd=new Map((d.cdoor||[]).map(a=>[a[0]+','+a[1],a])); SVBM.silent=true;
    for(const p of SVBM.pieces.filter(q=>q.city)){ const a=cd.get(p.gx+','+p.gz); if(!a){ svRemovePiece(p,false); continue; }
      p.open=!!a[2]; p.locked=!!a[3]; p.max=a[5]||p.max; p.hp=a[4]; if(p.locked) SVHD.locked.add(p.b); else SVHD.locked.delete(p.b); svPieceGrid(p,true); svDoorPose(p,true); try{ svDoorIt(p); svPieceTint(p); }catch(e){} }
    for(const o of d.pcs||[]){ if(SVBM.byCell.has(svCellKey(o.gx,o.gz))||!inB(o.gx,o.gz)) continue; const p=svPlace(o.t,o.gx,o.gz,o.ax); p.tier=o.tier|0; p.max=o.max||p.max; p.hp=o.hp; p.open=!!o.open;
      if(p.tier>0) svPieceRedraw(p); svPieceGrid(p,true); if(p.t==='door') svDoorPose(p,true); svPieceTint(p); if(p.pile&&o.items) p.pile.items=o.items; } }catch(e){ console.warn('[Bunker] continuar: peças',e); } finally{ SVBM.silent=false; }
  /* mochila e armas */
  try{ SVB.items=d.bag.items||[]; SVB.pack=d.bag.pack||null; SVB.melee=d.bag.melee||null; SVU.it=null; SVU.t=0; }catch(e){}
  try{ Wp.inv=[]; Wp.cur=0; for(const s of d.wp.inv||[]){ if(!WEAPONS[s.id]) continue; giveWeapon(s.id,s.lvl|0); const w=Wp.inv[Wp.inv.length-1]; w.mag=s.mag|0; if(s.cond!=null) w.cond=s.cond; if(s.kn) w.kn=1; if(s.sil) w.sil=s.sil; }
    Wp.cur=Math.min(Math.max(0,d.wp.cur|0),Math.max(0,Wp.inv.length-1)); Wp.knifeOut=false; Wp.reloading=false; setGunModel(); svAmmoSync(); hudAmmo(); }catch(e){ console.warn('[Bunker] continuar: armas',e); }
  try{ svHandsHud(); }catch(e){}
  /* recipientes e montes */
  try{ SVSV.conP=new Map((d.cont||[]).map(a=>[a[0],a])); for(const c of SVC.list){ const a=SVSV.conP.get(svSvCK(c)); if(a){ c.items=a[1]; c.seen=!!a[2]; SVSV.conP.delete(a[0]); } } }catch(e){}
  try{ for(const [x,z,type,items] of d.piles||[]){ const p=svPileAt(x,z,SVLT[type]?type:'chao'); for(const it of items) p.items.push(it); } }catch(e){}
  /* carros, vidros, alarmes */
  try{ SVSV.carP=new Map((d.car||[]).map(a=>[a[0],a])); for(const D of SVCAR.st.values()) svSvCarSet(D); }catch(e){}
  try{ if(typeof SVZM!=='undefined'){ SVZM.glass=new Set(d.glass||[]); SVZM.glassVer++; try{ svZGlassApply(true); }catch(e){} SVSV.alP=new Set(d.alarm||[]); for(const A of SVZM.alarms.values()) if(SVSV.alP.has(A.key)){ svZAlarmStop(A,'off'); SVSV.alP.delete(A.key); } } }catch(e){}
  /* bancadas e lamparinas */
  try{ for(const [x,z,ry] of d.bench||[]) svBenchAt(x,z,ry); }catch(e){ console.warn('[Bunker] continuar: bancada',e); }
  try{ if(typeof SVLP!=='undefined') for(const o of d.lamps||[]) svLpAdd({x:o.x,y:o.y,z:o.z,ry:o.ry,wall:!!o.wall,fuel:o.fuel,on:!!o.on}); }catch(e){ console.warn('[Bunker] continuar: lamparinas',e); }
  /* mapa já explorado */
  try{ if(d.map&&SVMAP.rev){ const W=SV.CW, H=SV.CH, P2=SVMAP.PX; SVMAP.rev=svSvUnrle(d.map,W*H); const c=SVMAP.fog.getContext('2d'); c.save(); c.globalCompositeOperation='destination-out'; c.fillStyle='#000';
      for(let v=0;v<H;v++){ let u=0; while(u<W){ if(!SVMAP.rev[v*W+u]){ u++; continue; } const u0=u; while(u<W&&SVMAP.rev[v*W+u]) u++; c.fillRect(u0*P2,v*P2,(u-u0)*P2,P2); } } c.restore(); SVMAP.last=-1; svReveal(true); } }catch(e){ console.warn('[Bunker] continuar: mapa',e); }
  SVSV.busy=false; SVSV.t=0;
  const hh=Math.floor(SVDN.h), mm=Math.floor((SVDN.h-hh)*60); banner('CAMPANHA CONTINUADA',`Dia ${SVDN.day} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} · ${SVP.killed} zumbis abatidos`,'gold'); }
function svSvCarSet(D){ const P2=SVSV.carP; if(!P2||!D) return; const a=P2.get(D.key); if(!a) return; D.fuel=a[1]; D.bat=a[2]; D.eng=a[3]; D.oil=a[4]; D.hot=!!a[5]; P2.delete(D.key); }
{ const c0=svCarSt; svCarSt=function(q){ const D=c0.apply(this,arguments); if(SVSV.carP&&SVSV.carP.size) svSvCarSet(D); return D; }; }
if(typeof svZAlarmChunk==='function'){ const a0=svZAlarmChunk; svZAlarmChunk=function(c){ const r=a0.apply(this,arguments); if(SVSV.alP&&SVSV.alP.size) for(const A of SVZM.alarms.values()) if(SVSV.alP.has(A.key)){ svZAlarmStop(A,'off'); SVSV.alP.delete(A.key); } return r; }; }
{ const s0=svcSearch; svcSearch=function(c){ if(c&&!c.items&&SVSV.conP&&SVSV.conP.size){ const a=SVSV.conP.get(svSvCK(c)); if(a){ c.items=a[1]; c.seen=true; SVSV.conP.delete(a[0]); } } return s0.apply(this,arguments); }; }
{ const b0=svBegin; svBegin=function(){ const r=b0.apply(this,arguments); const d=SVSV.pend; SVSV.pend=null; SVSV.carP=SVSV.alP=SVSV.conP=null;
    if(d) try{ svLoadApply(d); }catch(e){ SVSV.busy=false; console.warn('[Bunker] continuar a campanha',e); toast('O jogo salvo não carregou inteiro.',{bad:true}); }
    else svSaveDel();   /* campanha nova: a salva antiga sai */
    SVSV.t=0; return r; }; }

/* ---------------- quando salvar ---------------- */
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing'||SV.dead) return; SVSV.t+=Math.min(dt||0.016,0.1); if(SVSV.t>=45) svSave(false); });
{ let st=null; v9On('always',()=>{ if(CUR!=='surv'){ st=G.state; return; } if(st==='playing'&&G.state==='paused') svSave(false); st=G.state; }); }
addEventListener('beforeunload',()=>{ try{ svSave(false); }catch(e){} });
addEventListener('visibilitychange',()=>{ if(document.hidden) try{ svSave(false); }catch(e){} });
{ const sm=setMap; setMap=function(k){ if(CUR==='surv'&&k!=='surv') try{ svSave(false); }catch(e){} return sm.apply(this,arguments); }; }
{ const go=gameOver; gameOver=function(){ if(CUR==='surv'){ svSaveDel(); SVSV.t=-1e9; } return go.apply(this,arguments); }; }

/* ---------------- menu: continuar ou começar outra ---------------- */
function svSaveAgo(t){ const m=Math.max(0,Math.round((Date.now()-t)/60000)); return m<1?'agora há pouco':m<60?`há ${m} min`:m<1440?`há ${Math.round(m/60)} h`:`há ${Math.round(m/1440)} dias`; }
function svSaveAsk(){ const d=svSaveGet(); if(!d) return false; let el=document.getElementById('svsave'); if(el) el.remove(); el=document.createElement('div'); el.id='svsave';
  const hh=Math.floor(d.h||0), mm=Math.floor(((d.h||0)-hh)*60), nIt=(d.bag&&d.bag.items||[]).length;
  el.innerHTML=`<div class="sv-sb"><h3>Sobrevivência</h3><p>Você tem uma campanha em andamento.</p>
    <button type="button" data-a="c">Continuar campanha<small>Dia ${d.day||1} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} · ${d.killed|0} zumbis abatidos · ${nIt} itens na mochila · salvo ${svSaveAgo(d.t)}</small></button>
    <button type="button" data-a="n">Começar outra campanha<small>A campanha salva será perdida</small></button>
    <button type="button" class="sv-x" data-a="x">Cancelar</button></div>`;
  el.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b&&e.target!==el) return; const a=b?b.dataset.a:'x'; el.remove(); try{ Snd.ui(a==='x'?'back':'click'); }catch(_){}
    if(a==='c') svLoadGame(); else if(a==='n'){ svSaveDel(); svEnter(true); } });
  document.body.appendChild(el); return true; }
function svSaveHookCard(){ const b=document.querySelector('.mapc[data-map="surv"]'); if(!b||b._svsv) return !!b; b._svsv=1;
  b.addEventListener('click',e=>{ if(!svSaveGet()) return; if((typeof inParty==='function'&&inParty())||($('#mp-online')&&$('#mp-online').checked)) return; e.stopImmediatePropagation(); e.preventDefault(); svSaveAsk(); },true); return true; }
{ let n=0; const iv=setInterval(()=>{ try{ if(svSaveHookCard()||++n>40) clearInterval(iv); }catch(e){ clearInterval(iv); } },500); }
CMDS.sv_salvar={d:'sv_salvar · salva a campanha da Sobrevivência agora',f:()=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } { const ok=svSave(true); cprint(ok?'campanha salva':'não deu para salvar agora',ok?'ok':'err'); } }};
CMDS.sv_continuar={d:'sv_continuar · continua a campanha salva da Sobrevivência',f:()=>{ try{ closeConsole(); }catch(e){} svLoadGame(); }};
CMDS.sv_apagar_save={d:'sv_apagar_save · apaga a campanha salva da Sobrevivência',f:()=>{ svSaveDel(); cprint('campanha salva apagada'); }};
