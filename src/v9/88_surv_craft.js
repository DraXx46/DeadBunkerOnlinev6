/* ================= v9 · SOBREVIVÊNCIA · SUCATA E FABRICAÇÃO =================
   · materiais: sucata, molas, peças de arma, pano, fita, tábuas, pregos, pólvora e cano. Saem de lixeiras (nas calçadas),
     caçambas de lixo (no comércio), carros abandonados (todos), oficina, armazém, loja de armas, delegacia e exército
   · K abre a fabricação. Sem bancada: bandagem simples, cano com fita e a própria bancada. Perto de uma bancada (até 3 m):
     armas de fogo improvisadas, munição, armas brancas, curativos melhores, mochila
   · a bancada é montada no chão à frente do jogador e fica lá a campanha toda (E nela também abre a fabricação)
   · fabricar leva tempo (como usar um item: arma abaixada, andando devagar) e tira os materiais da mochila */
// ---------------- materiais e itens novos ----------------
Object.assign(SVIT,{
  sucata:{n:'Sucata de metal',cat:'mat',kg:0.3,st:20,d:'Metal velho. Base de quase tudo na bancada.'},
  molas:{n:'Molas',cat:'mat',kg:0.05,st:20,d:'Para gatilhos e ferrolhos.'},
  pecas:{n:'Peças de arma',cat:'mat',kg:0.2,st:10,d:'Ferrolho, cão, pino. Necessárias para armas de fogo.'},
  pano:{n:'Pano',cat:'mat',kg:0.1,st:20,d:'Vira bandagem e mochila.'},
  fita:{n:'Fita adesiva',cat:'mat',kg:0.1,st:10,d:'Junta quase qualquer coisa.'},
  madeira:{n:'Tábua',cat:'mat',kg:0.8,st:10,d:'Para a bancada, cabos e construção.'},
  pregos:{n:'Pregos',cat:'mat',kg:0.01,st:40,d:'Para a bancada e o taco com pregos.'},
  polvora:{n:'Pólvora',cat:'mat',kg:0.02,st:30,d:'Para fabricar munição.'},
  cano:{n:'Cano de metal',cat:'mat',kg:0.6,st:5,d:'Vira arma branca ou cano de espingarda.'},
  bandagem_s:{n:'Bandagem simples',cat:'med',kg:0.04,d:'Fecha um ferimento e dá +10 de vida.',use:{t:2.5,v:'Enfaixando',f:()=>{ svHeal(10); try{ svCloseWound(1); }catch(e){} }}}
});
Object.assign(SVMEL,{ cano:{n:'Cano com fita',kg:0.7,dmg:1.4,reach:0.4,dur:40,d:'Improvisado, mas bate.'}, taco_pregos:{n:'Taco com pregos',kg:1.1,dmg:2.4,reach:0.45,dur:55,d:'Feito na bancada. Rasga.'} });
SVCATC.mat=['#b0a890','⚙'];
SVIT.cano_m={n:SVMEL.cano.n,cat:'melee',kg:0.7,d:`${SVMEL.cano.d} Dano ×1,4, aguenta 40 golpes.`,use:{t:0.5,v:'Empunhando',f:()=>{}}};
SVIT.taco_pregos={n:SVMEL.taco_pregos.n,cat:'melee',kg:1.1,d:`${SVMEL.taco_pregos.d} Dano ×2,4, aguenta 55 golpes.`,use:{t:0.5,v:'Empunhando',f:()=>{}}};
SVMEL.cano_m=SVMEL.cano;   // o item do cano com fita é "cano_m" (o material "cano" é outra coisa)
// ---------------- onde achar ----------------
Object.assign(SVLT,{
  lixeira:{n:'Lixeira',m:[0.6,1.0,0.6,0x3a5a3e],r:[0,3],t:1,L:[['sucata',4,1,2],['pano',3,1,2],['fita',1.5],['pregos',1.5,2,6],['molas',1.2,1,2],['madeira',1],['cano',0.4],['biscoito',0.5],['refri',0.5]]},
  cacamba_lixo:{n:'Caçamba de lixo',m:[1.8,1.3,1.1,0x2e5236],r:[1,4],t:1.6,L:[['sucata',4,1,3],['madeira',3,1,2],['pano',2,1,3],['pregos',2,3,8],['molas',1.5,1,3],['fita',1.2],['cano',0.8],['pecas',0.25]]}
});
{ const add=(t,...e)=>{ if(SVLT[t]) SVLT[t].L.push(...e); };
  add('porta_malas',['sucata',4,1,3],['molas',3,1,3],['cano',1],['fita',1.2],['pecas',0.4],['polvora',0.2,1,3]);
  add('cacamba',['pecas',1,1,2],['polvora',1,2,5],['sucata',1.5,1,3]);
  add('guarda_roupa',['pano',2.5,1,3]); add('comoda',['pano',1.5,1,2],['fita',0.6]); add('armario_coz',['fita',0.5]); add('armario_esc',['fita',1]);
  add('bancada',['sucata',3,1,3],['molas',2,1,3],['pregos',3,4,10],['fita',2],['cano',1]); add('caixa_ferr',['pregos',3,4,12],['fita',2],['molas',1.5,1,2]);
  add('caixote',['madeira',3,1,3],['pregos',1.5,3,8]); add('prateleira',['fita',1]);
  add('vitrine',['pecas',2,1,2],['polvora',1.5,2,5]); add('prateleira_mun',['polvora',2.5,3,8],['pecas',1,1,2]);
  add('armario_pol',['pecas',1.2,1,2],['polvora',0.8,2,4]); add('arsenal_pol',['pecas',1.5,1,3]);
  add('caixa_mil',['pecas',2,1,3],['polvora',2,3,8]); add('arsenal_mil',['pecas',2,2,4],['polvora',1.5,4,10]); add('armario_med',['pano',1.5,1,2]); }
// lixeiras nas calçadas e caçambas atrás do comércio (posições da semente da cidade)
{ const sp=svcPlace; svcPlace=function(){ const r=sp.apply(this,arguments); try{ svTrashPlace(); }catch(e){ console.warn('[Bunker] sobrevivência: lixeiras',e); } return SVC.list.length; }; }
function svTrashPlace(){ const W=SV.CW, H=SV.CH, R=svRng((SV.seed*977+31)>>>0), id=(u,v)=>v*W+u, inC=(u,v)=>u>=0&&v>=0&&u<W&&v<H;
  const wx=u=>(u+SV.OX)*S+S/2, wz=v=>v*S+S/2; const taken=new Set();
  for(let v=1;v<H-1;v++) for(let u=1;u<W-1;u++){ const k=id(u,v); if(SV.SK[k]) continue; const gk=SV.GK[k];
    if(gk===SVG.side&&R()<0.03){ // lixeira: encostada no lado de dentro da calçada (longe da rua)
      const rd=[[1,0],[-1,0],[0,1],[0,-1]].find(([a,c])=>SV.GK[id(u+a,v+c)]===SVG.road); if(!rd) continue; if(taken.has(Math.floor(u/6)+','+Math.floor(v/6))) continue; taken.add(Math.floor(u/6)+','+Math.floor(v/6));
      const ox=-rd[0]*0.55, oz=-rd[1]*0.55; svcAdd({type:'lixeira',u,v,b:-1,x:wx(u)+ox,z:wz(v)+oz,ry:rd[0]?Math.PI/2:0,ix:wx(u)+rd[0]*0.3,iz:wz(v)+rd[1]*0.3,items:null,seen:false}); }
    else if(gk===SVG.conc&&R()<0.012){ // caçamba: no concreto, encostada numa parede de prédio
      const wd=[[1,0],[-1,0],[0,1],[0,-1]].find(([a,c])=>inC(u+a,v+c)&&SV.SK[id(u+a,v+c)]===SVS.wall&&SV.BI[id(u+a,v+c)]>=0); if(!wd) continue;
      if(taken.has('c'+Math.floor(u/10)+','+Math.floor(v/10))) continue; taken.add('c'+Math.floor(u/10)+','+Math.floor(v/10));
      const off=S/2-0.6; svcAdd({type:'cacamba_lixo',u,v,b:-1,x:wx(u)+wd[0]*off,z:wz(v)+wd[1]*off,ry:wd[0]?Math.PI/2:0,ix:wx(u)-wd[0]*0.4,iz:wz(v)-wd[1]*0.4,items:null,seen:false}); } } }

/* ---------------- receitas ----------------
   out: [item, qtd] (item 'w:<arma>' = arma de fogo; 'bancada' = monta a bancada no chão) · need: [[item, qtd]] · b: precisa de bancada · t: segundos */
const SVRC=[
  {id:'bandagem_s',cat:'Cura',out:['bandagem_s',1],need:[['pano',2]],t:2.5},
  {id:'cano_m',cat:'Corpo a corpo',out:['cano_m',1],need:[['cano',1],['fita',1]],t:4},
  {id:'bancada',cat:'Construção',out:['bancada',1],need:[['madeira',4],['sucata',4],['pregos',6]],t:8,n:'Bancada de trabalho',d:'Montada no chão à sua frente. Perto dela dá para fabricar armas, munição e mais.'},
  {id:'bandagem',cat:'Cura',out:['bandagem',1],need:[['pano',3],['fita',1]],t:3,b:1},
  {id:'kit',cat:'Cura',out:['kit',1],need:[['bandagem',2],['analgesico',1],['fita',1]],t:6,b:1},
  {id:'taco_pregos',cat:'Corpo a corpo',out:['taco_pregos',1],need:[['madeira',2],['pregos',8]],t:5,b:1},
  {id:'facao',cat:'Corpo a corpo',out:['facao',1],need:[['sucata',4],['fita',2],['madeira',1]],t:7,b:1},
  {id:'machado',cat:'Corpo a corpo',out:['machado',1],need:[['sucata',5],['madeira',2],['fita',1]],t:8,b:1},
  {id:'pistola',cat:'Armas de fogo',out:['w:m1911',1],need:[['pecas',3],['molas',2],['sucata',3]],t:10,b:1,n:'Pistola improvisada'},
  {id:'revolver',cat:'Armas de fogo',out:['w:python',1],need:[['pecas',5],['molas',3],['sucata',4]],t:12,b:1,n:'Revólver improvisado'},
  {id:'escopeta',cat:'Armas de fogo',out:['w:db',1],need:[['cano',2],['pecas',3],['molas',2],['madeira',2]],t:12,b:1,n:'Espingarda de cano duplo'},
  {id:'mun_p9',cat:'Munição',out:['m:p9',10],need:[['polvora',3],['sucata',2]],t:5,b:1},
  {id:'mun_p357',cat:'Munição',out:['m:p357',6],need:[['polvora',3],['sucata',2]],t:5,b:1},
  {id:'mun_c12',cat:'Munição',out:['m:c12',5],need:[['polvora',4],['sucata',1],['pano',1]],t:5,b:1},
  {id:'mochila',cat:'Equipamento',out:['m_escolar',1],need:[['pano',8],['fita',3]],t:8,b:1,n:'Mochila improvisada'}
];
function svRcName(r){ if(r.n) return r.n; const [o]=r.out; return o.startsWith('w:')?WEAPONS[o.slice(2)].name:o.startsWith('m:')?SVAM[o.slice(2)].n:SVIT[o]?SVIT[o].n:o; }
function svRcDesc(r){ if(r.d) return r.d; const [o,q]=r.out; return (q>1?'Faz '+q+'. ':'')+svItD(o.startsWith('w:')?{id:'w',w:o.slice(2),mag:0}:{id:o,q}); }
function svHave(id){ return SVB.items.reduce((a,it)=>a+(it.id===id?(it.q||1):0),0); }
function svTakeMat(id,n){ for(const it of SVB.items.filter(q=>q.id===id)){ if(n<=0) break; const k=Math.min(n,it.q||1); it.q=(it.q||1)-k; n-=k; } SVB.items=SVB.items.filter(q=>(q.q||1)>0&&!(q.id===id&&q.q<=0)); }
const SVBN={list:[],near:null};   // bancadas montadas
function svBenchNear(){ return SVBN.list.find(b=>Math.hypot(b.x-P.pos.x,b.z-P.pos.z)<3); }
function svCanCraft(r){ if(r.b&&!svBenchNear()) return false; return r.need.every(([id,q])=>svHave(id)>=q); }

/* ---------------- fabricar (o tempo passa; usa o mesmo andamento de "usar item") ---------------- */
const SVCR={r:null};
function svCraftStart(r){ if(SVU.it||SVCR.r||P.down||!svCanCraft(r)) return false; SVCR.r=r; SVU.it={id:'_craft',q:1}; SVU.t=0; SVU.dur=r.t; SVU.label='Fabricando · '+svRcName(r); try{ Snd.repair?Snd.repair(0,P.pos.x,P.pos.z):Snd.place(); }catch(e){} return true; }
{ const uf=svUseFrame; svUseFrame=function(dt){ if(SVCR.r&&SVU.it&&SVU.it.id==='_craft'){ if(P.down||G.state==='over'){ SVU.it=null; SVCR.r=null; return; } SVU.t+=dt; Wp.swapT=Math.max(Wp.swapT,0.2); Wp.reloading=false;
      if(SVU.hotT>0){ const k=Math.min(SVU.hotT,dt), per=SVU.hot/SVU.hotT*k; P.hp=Math.min(P.maxHp,P.hp+per); SVU.hot-=per; SVU.hotT-=k; }
      if(SVU.t>=SVU.dur){ const r=SVCR.r; SVCR.r=null; SVU.it=null; svCraftDone(r); } return; } return uf.apply(this,arguments); }; }
function svCraftDone(r){ if(!r.need.every(([id,q])=>svHave(id)>=q)){ toast('Faltou material.',{bad:true}); return; } if(r.b&&!svBenchNear()){ toast('Precisa ficar perto da bancada.',{bad:true}); return; }
  for(const [id,q] of r.need) svTakeMat(id,q); const [o,q]=r.out;
  if(o==='bancada'){ svBenchPlace(); }
  else if(o.startsWith('w:')) svStackIn(SVB.items,{id:'w',w:o.slice(2),mag:0,q:1});
  else svStackIn(SVB.items,{id:o,q});
  try{ Snd.ammoBox(); }catch(e){} toast('Fabricado: '+svRcName(r)); try{ svAmmoSync(); }catch(e){} svCraftDraw(); if(typeof SVI!=='undefined'&&SVI.open) svInvDraw(); }

/* ---------------- bancada no mundo ---------------- */
function svBenchMesh(){ const g=new THREE.Group(), M=svMats(), wood=M.woodT, Mt=c=>new THREE.MeshLambertMaterial({color:c});
  const box=(w,h,d,m,x,y,z)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); g.add(o); return o; };
  box(1.8,0.1,0.8,wood,0,0.92,0); for(const [x,z] of [[-0.8,-0.32],[0.8,-0.32],[-0.8,0.32],[0.8,0.32]]) box(0.09,0.9,0.09,wood,x,0.45,z);
  box(1.7,0.05,0.7,wood,0,0.25,0); box(1.8,0.6,0.04,wood,0,1.27,-0.38);   // prateleira de baixo e painel de trás
  box(0.22,0.14,0.18,Mt(0x2a3a5a),-0.6,1.04,0.1); box(0.05,0.05,0.3,Mt(0x8a8a8a),-0.6,1.06,0.25);   // morsa
  box(0.35,0.08,0.06,Mt(0x8a2a1a),0.3,0.99,0.1); box(0.06,0.18,0.06,Mt(0x5a3a22),0.5,1.06,-0.1);    // ferramentas
  for(let i=0;i<4;i++) box(0.04,0.25,0.02,Mt(0x777777),-0.4+i*0.22,1.3,-0.35);
  return g; }
function svBenchPlace(){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let x=P.pos.x+fx*1.6, z=P.pos.z+fz*1.6;
  if(at(Math.floor(x/S),Math.floor(z/S))!=='.'){ x=P.pos.x+fx*0.9; z=P.pos.z+fz*0.9; }
  const b={x,z,ry:Math.atan2(fx,fz)}; b.mesh=svBenchMesh(); b.mesh.position.set(x,0,z); b.mesh.rotation.y=b.ry; MAPG.surv.add(b.mesh);
  b.it={x,z,r:1.9,enabled:()=>CUR==='surv'&&SVBN.list.includes(b)&&!(typeof SVI!=='undefined'&&SVI.open)&&!SVCR.open,text:()=>`${PRESS} para usar a bancada`,use:()=>svCraftOpen()}; interacts.push(b.it);
  SVBN.list.push(b); banner('Bancada montada','Perto dela, K mostra as receitas de armas, munição e mais',''); }
function svBenchClear(){ for(const b of SVBN.list){ MAPG.surv.remove(b.mesh); const i=interacts.indexOf(b.it); if(i>=0) interacts.splice(i,1); } SVBN.list=[]; }

/* ---------------- menu de fabricação (K) ---------------- */
SVCR.open=false; SVCR.el=null; SVCR.sel=null;
v9Css(`#svcraft{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(4,4,6,.62);font-family:"Special Elite",monospace;color:#e8dcc0}
#svcraft .sccw{width:min(980px,95vw);height:min(620px,90vh);display:flex;flex-direction:column;background:linear-gradient(180deg,#1c1a17,#141210);border:1px solid #5a4e38;box-shadow:0 20px 60px rgba(0,0,0,.7)}
#svcraft .scch{display:flex;justify-content:space-between;align-items:baseline;padding:14px 18px;border-bottom:1px solid #3a3226}
#svcraft .scch b{font:700 20px "Stardos Stencil",Impact,sans-serif;letter-spacing:.16em}#svcraft .scch span{font-size:12px;color:#a8987a}
#svcraft .sccb{flex:1;display:flex;min-height:0}#svcraft .sccl{width:44%;overflow-y:auto;border-right:1px solid #3a3226;padding:6px 0}
#svcraft .sccg{padding:10px 16px 4px;font-size:11px;letter-spacing:.16em;color:#9a8a6a}
#svcraft .sccr{display:flex;align-items:center;gap:10px;padding:7px 16px;cursor:pointer;border-left:3px solid transparent}
#svcraft .sccr:hover{background:rgba(255,255,255,.04)}#svcraft .sccr.scsel{background:rgba(201,162,74,.12);border-left-color:#c9a24a}
#svcraft .sccr .scic{width:34px;height:34px;flex:none}#svcraft .sccr .scnm{flex:1}#svcraft .sccr.scno .scnm{color:#7a6e5a}#svcraft .sccr .sclk{font-size:11px;color:#c8452e}
#svcraft .sccr .scok{font-size:11px;color:#9ac86a}
#svcraft .sccd{flex:1;padding:18px 22px;display:flex;flex-direction:column;gap:12px;overflow-y:auto}
#svcraft .sccd h4{margin:0;font:700 22px "Stardos Stencil",Impact,sans-serif;letter-spacing:.06em;color:#f2e6c8}
#svcraft .sccd .scds{color:#c8bba6;font-size:14px;line-height:1.45}#svcraft .scneed{display:flex;flex-direction:column;gap:6px}
#svcraft .scnr{display:flex;align-items:center;gap:10px;padding:6px 8px;background:rgba(0,0,0,.25);border:1px solid #2e281e}
#svcraft .scnr .scic{width:30px;height:30px}#svcraft .scnr .scnm{flex:1}#svcraft .scnr .schv{color:#9ac86a}#svcraft .scnr.scbad .schv{color:#e8743a}
#svcraft .scgo{margin-top:auto;display:flex;gap:12px;align-items:center}
#svcraft button.svb{all:unset;font:15px "Special Elite",monospace;background:#c9a24a;color:#1a140c;padding:10px 22px;cursor:pointer;letter-spacing:.08em}
#svcraft button.svb[disabled]{background:#3a3226;color:#7a6e5a;cursor:default}#svcraft .scpb{flex:1;height:8px;background:#0e0c0a;border:1px solid #3a3226}#svcraft .scpb i{display:block;height:100%;width:0;background:#c9a24a}
#svcraft .scbn{font-size:12px;padding:4px 8px;border:1px solid #5a4e38;color:#c8bba6}#svcraft .scbn.scon{border-color:#9ac86a;color:#9ac86a}`);
function svCraftOpen(){ if(CUR!=='surv'||G.state!=='playing') return; if(typeof SVI!=='undefined'&&SVI.open) svInvClose(true); if(SVCR.open) return svCraftClose();
  SVCR.open=true; SVCR.t0=performance.now(); const el=v9El('div',''); el.id='svcraft'; document.body.appendChild(el); SVCR.el=el; if(document.pointerLockElement) document.exitPointerLock();
  el.addEventListener('mousedown',e=>{ if(e.target===el) svCraftClose(); }); IN.fire=false; IN.ads=false; if(!SVCR.sel) SVCR.sel=SVRC[0].id; svCraftDraw(); try{ Snd.ui('tab'); }catch(e){} }
function svCraftClose(quiet){ if(!SVCR.open) return; SVCR.open=false; if(SVCR.el) SVCR.el.remove(); SVCR.el=null; if(!quiet&&G.state==='playing'&&!isTouch) try{ requestLock(); }catch(e){} }
function svCraftDraw(){ const el=SVCR.el; if(!el) return; const bench=!!svBenchNear(); const cats=[...new Set(SVRC.map(r=>r.cat))];
  const ic=id=>typeof svIcon==='function'?svIcon(typeof id==='string'&&id.startsWith('w:')?{id:'w',w:id.slice(2)}:{id}):'';
  let L=''; for(const c of cats){ L+=`<div class="sccg">${c.toUpperCase()}</div>`; for(const r of SVRC.filter(q=>q.cat===c)){ const ok=svCanCraft(r), mat=r.need.every(([id,q])=>svHave(id)>=q);
    L+=`<div class="sccr${r.id===SVCR.sel?' scsel':''}${ok?'':' scno'}" data-r="${r.id}"><div class="scic">${ic(r.out[0])}</div><span class="scnm">${svRcName(r)}</span>${r.b&&!bench?'<span class="sclk">bancada</span>':mat?'<span class="scok">pronto</span>':''}</div>`; } }
  const r=SVRC.find(q=>q.id===SVCR.sel)||SVRC[0]; const busy=!!SVCR.r;
  const need=r.need.map(([id,q])=>{ const h=svHave(id); return `<div class="scnr${h<q?' scbad':''}"><div class="scic">${ic(id)}</div><span class="scnm">${svItN({id,q})}</span><span class="schv">${h} / ${q}</span></div>`; }).join('');
  el.innerHTML=`<div class="sccw"><div class="scch"><b>FABRICAÇÃO</b><span class="scbn${bench?' scon':''}">${bench?'bancada por perto':'sem bancada por perto'}</span><span>K ou Esc fecha · o tempo não para</span></div>
    <div class="sccb"><div class="sccl">${L}</div><div class="sccd"><h4>${svRcName(r)}${r.out[1]>1?' ×'+r.out[1]:''}</h4><div class="scds">${svRcDesc(r)}</div>
      <div class="sccg" style="padding:0">PRECISA DE</div><div class="scneed">${need}</div>${r.b?`<div class="scds" style="font-size:12px;color:${bench?'#9ac86a':'#e8743a'}">${bench?'Bancada por perto.':'Precisa de uma bancada a até 3 m.'}</div>`:''}
      <div class="scgo"><button type="button" class="svb" ${svCanCraft(r)&&!busy?'':'disabled'}>${busy?'FABRICANDO…':'FABRICAR'}</button><div class="scpb"><i style="width:${busy?Math.round(SVU.t/SVU.dur*100):0}%"></i></div><span style="font-size:12px;color:#8a7e6a">${r.t} s</span></div></div></div></div>`;
  for(const row of el.querySelectorAll('.sccr')) row.onmousedown=e=>{ e.stopPropagation(); SVCR.sel=row.dataset.r; svCraftDraw(); try{ Snd.ui('tick'); }catch(_){} };
  el.querySelector('button.svb').onclick=e=>{ e.stopPropagation(); if(svCraftStart(r)) svCraftDraw(); };
  el.querySelector('.sccw').addEventListener('mousedown',e=>e.stopPropagation()); }
v9On('frame',()=>{ if(!SVCR.open||!SVCR.el) return; const b=SVCR.el.querySelector('.scpb i'); if(b&&SVCR.r) b.style.width=Math.round(SVU.t/SVU.dur*100)+'%'; });
addEventListener('keydown',e=>{ if(CUR!=='surv') return; const typing=(typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open); if(typing) return;
  if(SVCR.open&&(e.code==='Escape'||e.code==='KeyK'||e.code==='Tab')){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat&&performance.now()-SVCR.t0>200) svCraftClose(e.code==='Tab'); if(e.code==='Tab') try{ svInvOpen(null); }catch(_){} return; }
  if(e.code==='KeyK'&&!e.repeat&&G.state==='playing'&&!P.down){ e.preventDefault(); e.stopImmediatePropagation(); try{ svMapClose(); }catch(_){} svCraftOpen(); } },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyM'); KB_ACT.splice(i+1,0,['KeyK','Fabricação (Sobrevivência)']); kbRender(); }catch(e){}
{ const np=v9NoPause; v9NoPause=function(){ return SVCR.open||np.apply(this,arguments); }; }
{ const b0=svBegin; svBegin=function(){ svBenchClear(); SVCR.r=null; svCraftClose(true); return b0.apply(this,arguments); }; }
{ const go=gameOver; gameOver=function(){ if(CUR==='surv'){ svCraftClose(true); SVCR.r=null; } return go.apply(this,arguments); }; }
{ const sm=setMap; setMap=function(k){ if(k!=='surv') svCraftClose(true); return sm.apply(this,arguments); }; }
CMDS.sv_materiais={cheat:1,d:'sv_materiais · enche a mochila de materiais (teste da fabricação)',f:()=>{ for(const [id,q] of [['sucata',20],['molas',10],['pecas',8],['pano',12],['fita',6],['madeira',8],['pregos',30],['polvora',15],['cano',3]]) svStackIn(SVB.items,{id,q}); cprint('materiais na mochila'); }};
