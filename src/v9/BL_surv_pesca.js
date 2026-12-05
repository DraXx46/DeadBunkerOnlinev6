/* ================= v9 · SOBREVIVÊNCIA · PESCA (05/12) =================
   · vara de pesca (fabricar → Equipamento: madeira, fita, mola = anzol, trapos = linha; 30 usos). Usar a vara (mochila ou
     roda Q) segura a vara na primeira pessoa (`SVFI`). Mire na água do rio ou do lago (até ~10 m): clique ou E joga a linha
     (vara vai para trás e para frente, a boia voa em arco e cai com respingo e anéis). Espera 4–16 s (beliscadas falsas
     balançam a boia). Quando afunda de verdade abre a barra: a agulha corre e você tem até 3,2 s para apertar E/clique com a
     agulha na faixa verde. Peixe maior = faixa menor e agulha mais rápida. Acertou: recolhe a linha e o peixe vem
     pendurado. Errou ou demorou: escapou. Botão direito, Esc ou andar guarda a vara
   · o que vem (`SVFI_T`, lago e rio com pesos diferentes; à noite mais bagre): 5 peixes com peso sorteado (`it.w`),
     lixo (tênis, sacola, galho) e, raro, partes de corpo (olho, mão, pé: dá para comer, mas intoxica)
   · peixe: desmontar precisa de algo cortante (faca, facão ou machado, na mão ou na mochila) e dá filé pelo peso
     (~1 por 450 g). Filé cru pode fazer mal; peixe assado e ensopado no fogo
   Console: sv_pesca [vara|peixe <id> <kg>] */
const SVFI={on:false,st:'idle',t:0,it:null,tgt:null,water:0,g:null,rod:null,bob:null,line:null,lineG:null,ripples:[],fish:null,ui:null,ang:0,angV:0,wait:0,nib:0,res:null,zone:[0.4,0.6],spd:1.6,prevVm:false,hint:null,bobY:0,dip:0};
SVCATC.peixe=['#6ab8d8','≈']; SVCATN.peixe='Peixe';
const SVFI_F={
  lambari:{n:'Lambari',w:[0.05,0.3],col:0xb8c4c8,z:0.26,sp:1.5},
  tilapia:{n:'Tilápia',w:[0.3,2.0],col:0x7a8a7a,z:0.2,sp:1.7},
  traira:{n:'Traíra',w:[0.5,3.5],col:0x5a5a3a,z:0.16,sp:2.0},
  tucunare:{n:'Tucunaré',w:[0.8,5.0],col:0xb8a83a,z:0.13,sp:2.2},
  bagre:{n:'Bagre',w:[1.0,9.0],col:0x6a6460,z:0.11,sp:2.4}};
const svFiEatBody=(n)=>()=>{ svNeedAdd('fome',n); svSick(); setTimeout(()=>{ try{ if(CUR==='surv'&&!P.down){ svSick(); banner('INTOXICAÇÃO','Seu corpo rejeitou o que você comeu','red'); } }catch(e){} },4500); };
Object.assign(SVIT,{
  vara_pesca:{n:'Vara de pesca',cat:'ferr',kg:0.6,st:1,d:'Use mirando a água do rio ou do lago. Quando a boia afundar, aperte E (ou clique) com a agulha na faixa verde. 30 usos.',use:{t:0,v:'Pescando'}},
  carne_peixe:{n:'Filé de peixe',cat:'comida',kg:0.25,st:8,d:'Cru pode fazer mal. Assado ou em ensopado, ótimo.',use:{t:2.4,v:'Comendo',f:()=>{ svNeedAdd('fome',8); if(Math.random()<0.4) svSick(); }}},
  peixe_assado:{n:'Peixe assado',cat:'comida',kg:0.25,st:6,d:'Na brasa, com sal de lágrima.',use:{t:2.6,v:'Comendo',f:()=>svNeedAdd('fome',28)}},
  ensopado_peixe:{n:'Ensopado de peixe',cat:'comida',kg:0.9,st:2,d:'Mata a fome e a sede. Devolve a vasilha.',use:{t:4,v:'Tomando o ensopado',f:()=>{ svNeedAdd('fome',50); svNeedAdd('sede',20); svStackIn(SVB.items,{id:'vasilha',q:1}); }}},
  tenis_molhado:{n:'Tênis encharcado',cat:'lixo',kg:0.5,st:2,d:'Pescado no rio. Ainda tem cadarço. Desmontar dá trapos.'},
  sacola_lixo:{n:'Sacola de lixo',cat:'lixo',kg:0.3,st:3,d:'Cheia de lodo. Às vezes tem algo aproveitável.'},
  galho:{n:'Galho encharcado',cat:'lixo',kg:0.6,st:4,d:'Seca e vira madeira (desmontar).'},
  olho_humano:{n:'Olho',cat:'comida',kg:0.01,st:5,d:'Um olho humano. Dá para comer. Não deveria.',use:{t:1.5,v:'Engolindo',f:svFiEatBody(4)}},
  mao_humana:{n:'Mão',cat:'comida',kg:0.4,st:2,d:'Uma mão inchada de água. Dá para comer. Vai fazer mal.',use:{t:4,v:'Comendo',f:svFiEatBody(14)}},
  pe_humano:{n:'Pé',cat:'comida',kg:0.9,st:2,d:'Um pé, ainda de meia. Dá para comer. Vai fazer muito mal.',use:{t:5,v:'Comendo',f:svFiEatBody(20)}}
});
for(const k in SVFI_F){ const F=SVFI_F[k]; SVIT[k]={n:F.n,cat:'peixe',kg:(F.w[0]+F.w[1])/2,st:1,peixe:1,d:`${F.n} (${String(F.w[0]).replace('.',',')}–${String(F.w[1]).replace('.',',')} kg). Desmonte com faca, facão ou machado para tirar os filés.`}; }
try{ Object.assign(SVAK,{carne_peixe:'fruta',peixe_assado:'fruta',ensopado_peixe:'lata',olho_humano:'remedio',mao_humana:'fruta',pe_humano:'fruta'}); }catch(e){}
Object.assign(SVDES,{tenis_molhado:{t:2,out:[['trapos',1,2]]},sacola_lixo:{t:1.5,out:[['lixo',1,2],['fita',1,1,0.2],['lata_vazia',1,1,0.4],['garrafa_vazia',1,1,0.3]]},galho:{t:1.5,out:[['madeira',1,1]]}});
SVRC.push(
  {id:'vara_pesca',cat:'Equipamento',out:['vara_pesca',1],need:[['madeira',2],['fita',1],['molas',1],[['trapos','pano'],2]],t:8,n:'Vara de pesca',d:'A mola vira anzol, os trapos viram linha.'},
  {id:'peixe_assado',cat:'Cozinha',out:['peixe_assado',1],need:[['carne_peixe',1]],t:4,fogo:1,d:'Precisa de fogo por perto: fogueira acesa ou fornalha.'},
  {id:'ensopado_peixe',cat:'Cozinha',out:['ensopado_peixe',1],need:[['carne_peixe',2],['vasilha',1],[['agua','agua_suja'],1],[['batata','tomate','cenoura'],1]],t:9,fogo:1,n:'Ensopado de peixe',d:'Precisa de fogo por perto.'});
{ const r0=svRar; svRar=function(it){ const id=it&&it.id; if(id==='vara_pesca') return 'incomum'; if(SVFI_F[id]){ const w=it.w||0, F=SVFI_F[id], f=(w-F.w[0])/(F.w[1]-F.w[0]); return id==='bagre'||id==='tucunare'?(f>0.7?'epico':'raro'):f>0.75?'raro':'incomum'; }
    if(id==='olho_humano'||id==='mao_humana'||id==='pe_humano') return 'epico'; return r0.apply(this,arguments); }; }
{ const n0=svItN; svItN=function(it){ const n=n0.apply(this,arguments); if(it&&SVFI_F[it.id]&&it.w) return n+' · '+it.w.toFixed(it.w<1?2:1).replace('.',',')+' kg'; if(it&&it.id==='vara_pesca'&&it.dur!=null) return n+' ('+it.dur+')'; return n; }; }
/* filés pelo peso; precisa de algo cortante */
function svFiCut(){ const C=['faca','facao','machado']; return (SVB.melee&&C.includes(SVB.melee.id))||SVB.items.some(i=>C.includes(i.id)); }
{ const d0=svDesOf; svDesOf=function(it){ if(it&&SVFI_F[it.id]){ const n=Math.max(1,Math.round((it.w||0.4)/0.45)); return {t:1.5+Math.min(4,n*0.4),out:[['carne_peixe',n,n]],d:'Limpa o peixe e tira os filés. Precisa de faca, facão ou machado.'}; } return d0.apply(this,arguments); }; }
{ const s0=svDesStart; svDesStart=function(it){ if(it&&SVFI_F[it.id]&&!svFiCut()){ toast('Para limpar o peixe precisa de algo cortante: faca, facão ou machado.',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; } return s0.apply(this,arguments); }; }
/* ícones */
{ const ic=svIcon; svIcon=function(it){ const id=it&&it.id, S0='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">', E='</svg>', K='stroke="#1a1612" stroke-width="2"';
    const fish=(c,b)=>`<path d="M6 24q10-12 24-8l8-6v28l-8-6q-14 4-24-8z" fill="${c}" ${K}/><path d="M14 22q8-4 14-2" stroke="${b}" stroke-width="1.5"/><circle cx="12" cy="22" r="1.6" fill="#1a1612"/><path d="M20 30q4 2 8 1" stroke="${b}" stroke-width="1.2"/>`;
    const g={vara_pesca:`<path d="M8 40L38 8" stroke="#6a4a2a" stroke-width="3"/><path d="M8 40l6-6" stroke="#1a1612" stroke-width="5"/><circle cx="14" cy="34" r="3" fill="#8a8a84" ${K}/><path d="M38 8q4 14 2 26" stroke="#d8d4c8" stroke-width="1"/><circle cx="40" cy="35" r="2.5" fill="#d8302a" stroke="#1a1612" stroke-width="1"/>`,
      lambari:fish('#c8d0d4','#8a9498'),tilapia:fish('#8a9a8a','#5a6a5a'),traira:fish('#6a6a44','#3a3a22'),tucunare:fish('#d8c040','#4a5a2a'),bagre:fish('#7a746e','#4a4440'),
      carne_peixe:`<path d="M10 30q4-14 20-14q10 0 10 8t-12 10q-14 2-18-4z" fill="#f0c0a8" ${K}/><path d="M16 28q8-6 18-6M18 32q8-4 16-4" stroke="#d8907a" stroke-width="1.5"/>`,
      peixe_assado:`<path d="M6 24q10-12 24-8l8-6v28l-8-6q-14 4-24-8z" fill="#a8642a" ${K}/><path d="M14 20l2 8M20 18l2 10M26 18l2 10" stroke="#5a3010" stroke-width="2"/>`,
      ensopado_peixe:`<path d="M8 22h32l-4 16H12z" fill="#8a8a84" ${K}/><ellipse cx="24" cy="22" rx="16" ry="4" fill="#c88a3a" ${K}/><path d="M18 21q3-2 6 0M26 22q3 1 5-1" stroke="#f0d0a0" stroke-width="1.5"/>`,
      tenis_molhado:`<path d="M6 32q0-8 6-10l6 2 4-8 10 6 8 2q4 2 4 6v2H6z" fill="#e8e4dc" ${K}/><path d="M6 34h36" stroke="#3a6ad8" stroke-width="3"/><path d="M20 22l4 2M22 19l4 2" stroke="#1a1612" stroke-width="1.5"/>`,
      sacola_lixo:`<path d="M12 18q-2 18 4 20h16q6-2 4-20z" fill="#3a3a38" ${K}/><path d="M16 18q2-8 8-8t8 8" stroke="#1a1612" stroke-width="2"/><path d="M18 28q6 2 12 0" stroke="#6a8a4a" stroke-width="1.5"/>`,
      galho:`<path d="M8 36L36 12M20 26l10 4M26 20l-2-8" stroke="#4a3420" stroke-width="4"/><path d="M8 36L36 12" stroke="#6a4a2a" stroke-width="2"/>`,
      olho_humano:`<ellipse cx="24" cy="24" rx="13" ry="12" fill="#f0ece0" ${K}/><circle cx="26" cy="23" r="5.5" fill="#5a7a9a" stroke="#1a1612" stroke-width="1.5"/><circle cx="26" cy="23" r="2.4" fill="#1a1612"/><path d="M12 28q6 4 10 2M14 18l4 2" stroke="#c83a2a" stroke-width="1"/>`,
      mao_humana:`<path d="M14 40v-12l-4-8q-1-3 2-3l4 6V10q0-3 3-3t3 3v10V8q0-3 3-3t3 3v12V11q0-3 3-3t3 3v11l1-6q1-3 3-2t1 4l-2 12q-1 10-10 10z" fill="#c8b8a0" ${K}/><path d="M16 40h12" stroke="#8a3a2a" stroke-width="3"/>`,
      pe_humano:`<path d="M12 8h10v18q8 2 14 6t2 8H12z" fill="#c8b8a0" ${K}/><path d="M12 8h10v8H12z" fill="#6a6a64"/><circle cx="34" cy="31" r="1.4" fill="#8a7a6a"/><circle cx="37" cy="34" r="1.2" fill="#8a7a6a"/>`}[id];
    if(g) return S0+g+E; return ic.apply(this,arguments); }; }
try{ SVCCX&&0; }catch(e){}

/* ---------------- o que vem da água ---------------- */
function svFiRoll(water){ const night=(typeof SVDN!=='undefined'&&SVDN.night>0.5)?1:0;
  const T=water===2?[['tilapia',30],['lambari',22],['traira',18],['tucunare',12],['bagre',8+night*10],['tenis_molhado',4],['sacola_lixo',4],['galho',5],['olho_humano',0.7],['mao_humana',0.6],['pe_humano',0.5]]
                   :[['lambari',25],['tilapia',18],['traira',15],['tucunare',8],['bagre',20+night*12],['tenis_molhado',5],['sacola_lixo',6],['galho',4],['olho_humano',0.8],['mao_humana',0.7],['pe_humano',0.6]];
  let s=0; for(const [,w] of T) s+=w; let r=Math.random()*s; let id=T[0][0]; for(const [k,w] of T){ r-=w; if(r<=0){ id=k; break; } }
  const F=SVFI_F[id]; if(F){ const w=F.w[0]+(F.w[1]-F.w[0])*Math.pow(Math.random(),1.8); return {id,w:+w.toFixed(2),f:(w-F.w[0])/(F.w[1]-F.w[0])}; } return {id,w:0,f:0}; }

/* ---------------- vara, linha e boia ---------------- */
function svFiBuild(){ if(SVFI.g) return; const g=new THREE.Group(), L=s=>svLam({color:s}); g.renderOrder=3;
  const rod=new THREE.Group(); const mk=(geo,col,x,y,z)=>{ const o=new THREE.Mesh(geo,L(col)); o.position.set(x,y,z); rod.add(o); return o; };
  const sh=new THREE.CylinderGeometry(0.006,0.016,1.7,6); sh.rotateX(Math.PI/2); sh.translate(0,0,-0.95); mk(sh,0x6a4a2a,0,0,0);
  const hd=new THREE.CylinderGeometry(0.02,0.02,0.32,8); hd.rotateX(Math.PI/2); hd.translate(0,0,0.02); mk(hd,0x2a2622,0,0,0);
  const rl=new THREE.CylinderGeometry(0.04,0.04,0.035,12); rl.rotateZ(Math.PI/2); mk(rl,0x8a8a84,0.035,-0.035,-0.1);
  for(let i=1;i<=4;i++){ const ring=new THREE.TorusGeometry(0.012,0.003,4,8); mk(ring,0xc8c8c0,0,-0.012,-0.25-i*0.34); }
  g.add(rod); MAPG.surv.add(g); SVFI.g=g; SVFI.rod=rod;
  const bob=new THREE.Group(); const top=new THREE.Mesh(new THREE.SphereGeometry(0.05,10,6,0,6.283,0,1.6),svLam({color:0xd8302a})); const bot=new THREE.Mesh(new THREE.SphereGeometry(0.05,10,6,0,6.283,1.55,1.6),svLam({color:0xf0ece0}));
  const st=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.09,4),svLam({color:0x1a1612})); st.position.y=0.07; bob.add(top,bot,st); bob.visible=false; MAPG.surv.add(bob); SVFI.bob=bob;
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(20*3),3)); const line=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xe8e4d8,transparent:true,opacity:0.85})); line.frustumCulled=false; MAPG.surv.add(line); SVFI.line=line; SVFI.lineG=lg;
  for(let i=0;i<5;i++){ const r=new THREE.Mesh(new THREE.RingGeometry(0.85,1,24),new THREE.MeshBasicMaterial({color:0xdde8ec,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide})); r.rotation.x=-Math.PI/2; r.visible=false; MAPG.surv.add(r); SVFI.ripples.push({m:r,t:9}); } }
function svFiFishMesh(id){ const F=SVFI_F[id]; const g=new THREE.Group(); const col=F?F.col:0x8a8a84, s=F?0.12+0.25*Math.sqrt(SVFI.res.f||0.3)+(id==='bagre'?0.1:0):0.15;
  if(F){ const b=new THREE.Mesh(new THREE.SphereGeometry(1,10,7),svLam({color:col})); b.scale.set(s*0.32,s,s*0.45); g.add(b); const t=new THREE.Mesh(new THREE.ConeGeometry(s*0.35,s*0.4,4),svLam({color:col})); t.position.y=-s*1.1; t.rotation.z=Math.PI; t.scale.set(1,1,0.25); g.add(t); }
  else { const b=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.14,0.1),svLam({color:id==='tenis_molhado'?0xe8e4dc:id==='galho'?0x4a3420:0x3a3a38})); g.add(b); }
  MAPG.surv.add(g); return g; }
const _fiV=new THREE.Vector3(), _fiQ=new THREE.Quaternion(), _fiE=new THREE.Euler(), _fiTip=new THREE.Vector3(), _fiF=new THREE.Vector3(), _fiR=new THREE.Vector3(), _fiU=new THREE.Vector3();
function svFiRodPose(dt){ const cam=camera; cam.updateMatrixWorld(); _fiF.set(0,0,-1).applyQuaternion(cam.quaternion); _fiR.set(1,0,0).applyQuaternion(cam.quaternion); _fiU.set(0,1,0).applyQuaternion(cam.quaternion);
  const sw=Math.sin(G.t*1.3)*0.006, br=Math.sin(G.t*0.9)*0.004;
  SVFI.g.position.copy(cam.position).addScaledVector(_fiR,0.24+sw).addScaledVector(_fiU,-0.3+br).addScaledVector(_fiF,0.32);
  SVFI.angV+=((SVFI.angT||0)-SVFI.ang)*dt*60-SVFI.angV*dt*11; SVFI.ang+=SVFI.angV*dt;
  _fiE.set(0.55+SVFI.ang,-0.18,-0.12); _fiQ.setFromEuler(_fiE); SVFI.g.quaternion.copy(cam.quaternion).multiply(_fiQ);
  SVFI.g.updateMatrixWorld(true); _fiTip.set(0,0,-1.85); SVFI.rod.localToWorld(_fiTip); return _fiTip; }
function svFiLine(tip,end,sag){ const a=SVFI.lineG.attributes.position; for(let i=0;i<20;i++){ const t=i/19; a.setXYZ(i,tip.x+(end.x-tip.x)*t,tip.y+(end.y-tip.y)*t-Math.sin(t*Math.PI)*sag,tip.z+(end.z-tip.z)*t); } a.needsUpdate=true; SVFI.line.visible=true; }
function svFiRipple(x,z,s){ const R=SVFI.ripples.find(r=>r.t>=1.6)||SVFI.ripples[0]; R.t=0; R.s=s||1; R.m.position.set(x,0.075,z); R.m.visible=true; }
function svFiSnd(kind,x,z){ try{ const d=Math.hypot(x-P.pos.x,z-P.pos.z), v=Math.max(0.15,1-d/22); Snd.prio(()=>{ const o=Snd.out(0.5*v,0,0.15,3000); if(!o) return; const t=Snd.now;
      if(kind==='splash'){ Snd.burstTo(o,{t,type:'lowpass',freq:1400,q:0.7,dur:0.32,gain:0.55,attack:0.005}); Snd.burstTo(o,{t:t+0.04,type:'bandpass',freq:600,q:2,dur:0.2,gain:0.35,attack:0.01}); }
      else if(kind==='plop'){ Snd.burstTo(o,{t,type:'bandpass',freq:420,q:6,dur:0.09,gain:0.6,attack:0.003}); }
      else if(kind==='reel'){ for(let i=0;i<10;i++) Snd.burstTo(o,{t:t+i*0.07,type:'highpass',freq:3800,q:1,dur:0.02,gain:0.18,attack:0.002}); }
      else if(kind==='whip'){ Snd.burstTo(o,{t,type:'bandpass',freq:1800,q:1.2,dur:0.22,gain:0.3,attack:0.05}); } }); }catch(e){} }
/* mira: primeiro ponto de água à frente (2–10 m), um pouco adiante se der */
function svFiAim(){ const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); let first=null, kind=0;
  for(let d=1.5;d<=10;d+=0.5){ const x=P.pos.x+fx*d, z=P.pos.z+fz*d, k=svFoWaterAt(x,z); if(k){ first=d; kind=k; break; } }
  if(first==null) return null; let d=first; for(let e=first;e<=Math.min(first+4,10.5);e+=0.5){ const x=P.pos.x+fx*e, z=P.pos.z+fz*e; if(svFoWaterAt(x,z)) d=e; else break; }
  d=Math.max(first+0.6,Math.min(d,first+2.6)); const x=P.pos.x+fx*d, z=P.pos.z+fz*d; if(!svFoWaterAt(x,z)) return {x:P.pos.x+fx*(first+0.4),z:P.pos.z+fz*(first+0.4),water:kind}; return {x,z,water:kind}; }

/* ---------------- estados ---------------- */
v9Css(`#svfi{position:fixed;left:50%;bottom:20vh;transform:translateX(-50%);z-index:36;pointer-events:none;text-align:center;font:600 14px Rajdhani,"Special Elite",sans-serif;color:#e8e0cc;letter-spacing:.1em;text-shadow:0 2px 5px #000}
#svfi .bar{position:relative;width:340px;height:18px;margin:8px auto 4px;background:rgba(10,14,16,.72);border:1px solid #e8e0cc66;border-radius:3px;overflow:hidden}
#svfi .zn{position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#3a9a4a,#6ad87a,#3a9a4a);box-shadow:0 0 12px #6ad87a99}
#svfi .nd{position:absolute;top:-3px;bottom:-3px;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 8px #fff}
#svfi .tm{height:3px;background:#e8a040;margin:0 auto;width:340px;transform-origin:left}
#svfi b{display:block;font-size:24px;letter-spacing:.3em;color:#ffe08a}#svfi.ok b{color:#7aef8a}#svfi.bad b{color:#ef6a5a}
#svfih{position:fixed;left:50%;bottom:13vh;transform:translateX(-50%);z-index:35;pointer-events:none;font:600 14px Rajdhani,sans-serif;color:#d8d0bc;letter-spacing:.08em;text-shadow:0 2px 5px #000;text-align:center}
#svfih .k{display:inline-block;border:1px solid #d8d0bc88;border-radius:3px;padding:0 6px;margin:0 3px;font-size:12px}`);
function svFiHint(h){ let el=SVFI.hint; if(!el||!el.isConnected){ el=SVFI.hint=v9El('div',''); el.id='svfih'; document.body.appendChild(el); } if(el.innerHTML!==h) el.innerHTML=h; el.style.display=h?'':'none'; }
function svFiUi(on){ let el=SVFI.ui; if(!el||!el.isConnected){ el=SVFI.ui=v9El('div',''); el.id='svfi'; el.innerHTML='<b></b><div class="bar"><div class="zn"></div><div class="nd"></div></div><div class="tm"></div><span class="tx"></span>'; document.body.appendChild(el); } el.style.display=on?'':'none'; return el; }
function svFiStart(it){ if(SVFI.on) return; if(CUR!=='surv'||G.state!=='playing'||P.down) return; if(typeof SVCAR!=='undefined'&&SVCAR.drive) return;
  try{ if(typeof SVI!=='undefined'&&SVI.open) setTimeout(()=>{ try{ svInvClose(); }catch(e){} },0); }catch(e){}
  svFiBuild(); SVFI.on=true; SVFI.it=it; SVFI.st='idle'; SVFI.t=0; SVFI.ang=-0.8; SVFI.angV=0; SVFI.angT=0; SVFI.prevVm=!!CINEMA.noVm; CINEMA.noVm=true; SVFI.g.visible=true; SVFI.bob.visible=false; SVFI.line.visible=false; IN.ads=false; IN.fire=false;
  try{ Snd.ui('tick'); }catch(e){} }
function svFiEnd(){ if(!SVFI.on) return; SVFI.on=false; CINEMA.noVm=SVFI.prevVm; if(SVFI.g) SVFI.g.visible=false; if(SVFI.bob) SVFI.bob.visible=false; if(SVFI.line) SVFI.line.visible=false; if(SVFI.fish){ MAPG.surv.remove(SVFI.fish); SVFI.fish=null; } svFiUi(false); svFiHint(''); SVFI.st='idle'; }
function svFiCast(){ const a=svFiAim(); if(!a){ toast('Mire na água do rio ou do lago (mais perto).',{bad:true}); try{ Snd.ui('deny'); }catch(e){} return; }
  SVFI.tgt=a; SVFI.water=a.water; SVFI.st='cast'; SVFI.t=0; SVFI.angT=-1.0; svFiSnd('whip',P.pos.x,P.pos.z); }
function svFiPress(){ if(!SVFI.on) return; const s=SVFI.st;
  if(s==='idle') return svFiCast();
  if(s==='wait'){ SVFI.st='back'; SVFI.t=0; SVFI.res=null; toast('Recolheu cedo demais.'); return; }
  if(s==='bite'){ const p=SVFI.pos, [a,b]=SVFI.zone, ok=p>=a-0.015&&p<=b+0.015; const el=svFiUi(true); el.className=ok?'ok':'bad'; el.querySelector('b').textContent=ok?'FISGOU!':'ESCAPOU';
    if(ok){ SVFI.st='reel'; SVFI.t=0; svFiSnd('reel',P.pos.x,P.pos.z); SVFI.fish=svFiFishMesh(SVFI.res.id); } else { SVFI.st='back'; SVFI.t=0; svFiUse(false); }
    setTimeout(()=>{ if(SVFI.st!=='bite') svFiUi(false); },700); } }
function svFiUse(ok){ const it=SVFI.it; if(!it) return; it.dur=(it.dur==null?30:it.dur)-1; if(it.dur<=0){ const i=SVB.items.indexOf(it); if(i>=0) SVB.items.splice(i,1); banner('A vara quebrou','A linha arrebentou de vez','red'); SVFI.it=null; } }
function svFiGive(){ const r=SVFI.res; if(!r) return; const it={id:r.id,q:1}; if(r.w) it.w=r.w; if(svBagAdd(it)<1){ try{ const p=svPileAt(P.pos.x,P.pos.z); p.items.push(it); }catch(e){} toast('A mochila está cheia: ficou no chão.',{bad:true}); }
  const F=SVFI_F[r.id], nm=SVIT[r.id].n; if(F) banner(r.f>0.75?'QUE PEIXE!':'PEGOU',`${nm} · ${r.w.toFixed(r.w<1?2:1).replace('.',',')} kg`,r.f>0.75?'gold':''); else if(r.id.endsWith('_humano')||r.id.endsWith('_humana')) banner('O QUE É ISSO…',`Veio ${nm.toLowerCase()} no anzol`,'red'); else toast(`Veio ${nm.toLowerCase()}.`);
  try{ svSkXp(F?8+Math.round(r.f*10):3,'pesca'); }catch(e){} try{ Snd.puGet(); }catch(e){} svFiUse(true); try{ if(typeof SVI!=='undefined'&&SVI.open) svInvDraw(); }catch(e){} }
function svFiFrame(dt){ if(!SVFI.on) return; dt=Math.min(dt||0.016,0.05);
  if(CUR!=='surv'||G.state!=='playing'||P.down||!SVFI.it&&SVFI.st==='idle'||(SVFI.it&&!SVB.items.includes(SVFI.it)&&SVFI.st==='idle')){ svFiEnd(); return; }
  const tip=svFiRodPose(dt); SVFI.t+=dt; const s=SVFI.st, T=SVFI.tgt, b=SVFI.bob;
  for(const R of SVFI.ripples){ if(R.t>=1.6){ R.m.visible=false; continue; } R.t+=dt; const k=R.t/1.6; R.m.scale.setScalar((0.08+k*0.6)*(R.s||1)); R.m.material.opacity=(1-k)*0.5; }
  if(s==='idle'){ SVFI.angT=0; b.visible=false; SVFI.line.visible=false; const a=svFiAim(); svFiHint(a?`<span class="k">Clique</span>ou<span class="k">E</span>jogar a linha · <span class="k">Botão direito</span>guardar`:`Mire na água (rio ou lago) · <span class="k">Botão direito</span>guardar a vara`); return; }
  svFiHint(s==='wait'?`Espere a boia afundar… <span class="k">E</span>recolher`:'');
  if(s==='cast'){ if(SVFI.t<0.32) SVFI.angT=-1.0; else SVFI.angT=0.35; if(SVFI.t>=0.42){ SVFI.st='fly'; SVFI.t=0; SVFI.from=tip.clone(); b.visible=true; } SVFI.line.visible=false; return; }
  if(s==='fly'){ const k=Math.min(1,SVFI.t/0.7), F=SVFI.from; SVFI.angT=0.15; b.position.set(F.x+(T.x-F.x)*k,F.y+(0.06-F.y)*k+Math.sin(k*Math.PI)*2.2,F.z+(T.z-F.z)*k); svFiLine(tip,b.position,0.05);
    if(k>=1){ SVFI.st='wait'; SVFI.t=0; SVFI.wait=4+Math.random()*12; SVFI.nib=1.2+Math.random()*2; svFiRipple(T.x,T.z,1.2); svFiSnd('splash',T.x,T.z); try{ svNoise(T.x,T.z,6,'bater'); }catch(e){} } return; }
  const bobbing=Math.sin(G.t*2.1)*0.012; SVFI.dip=Math.max(0,SVFI.dip-dt*0.5);
  if(s==='wait'){ SVFI.angT=0.05; SVFI.nib-=dt; if(SVFI.nib<=0){ SVFI.nib=1.5+Math.random()*3; SVFI.dip=0.03+Math.random()*0.03; svFiRipple(T.x,T.z,0.5); svFiSnd('plop',T.x,T.z); }
    if(SVFI.t>=SVFI.wait){ SVFI.st='bite'; SVFI.t=0; SVFI.res=svFiRoll(SVFI.water); const F=SVFI_F[SVFI.res.id]; const zw=F?F.z*(1-0.35*SVFI.res.f):0.3, z0=0.12+Math.random()*(0.76-zw);
      SVFI.zone=[z0,z0+zw]; SVFI.spd=F?F.sp*(1+0.4*SVFI.res.f):1.2; SVFI.ph=Math.random()*6; SVFI.dip=0.14; svFiRipple(T.x,T.z,1.4); svFiSnd('splash',T.x,T.z);
      const el=svFiUi(true); el.className=''; el.querySelector('b').textContent='AGORA!'; const zn=el.querySelector('.zn'); zn.style.left=(z0*100)+'%'; zn.style.width=(zw*100)+'%';
      el.querySelector('.tx').textContent=F&&SVFI.res.f>0.6?'Algo grande puxando!':'Puxou!'; try{ padRumble(0.6,0.3,220); }catch(e){} shake(0.05); } }
  if(s==='bite'){ SVFI.angT=0.25+Math.sin(G.t*24)*0.04; SVFI.dip=0.1+Math.abs(Math.sin(G.t*9))*0.06; const p=0.5+0.5*Math.sin(SVFI.ph+SVFI.t*SVFI.spd*Math.PI*2*0.5); SVFI.pos=p;
    const el=SVFI.ui; el.querySelector('.nd').style.left=(p*100)+'%'; el.querySelector('.tm').style.transform=`scaleX(${Math.max(0,1-SVFI.t/3.2)})`; if(Math.random()<dt*6) svFiRipple(T.x+(Math.random()-0.5)*0.3,T.z+(Math.random()-0.5)*0.3,0.6);
    if(SVFI.t>=3.2){ el.className='bad'; el.querySelector('b').textContent='ESCAPOU'; SVFI.st='back'; SVFI.t=0; svFiUse(false); setTimeout(()=>svFiUi(false),700); } }
  if(s==='wait'||s==='bite'){ b.position.set(T.x,0.06+bobbing-SVFI.dip,T.z); svFiLine(tip,b.position,0.18); return; }
  if(s==='reel'||s==='back'){ const dur=s==='reel'?1.1+(SVFI.res&&SVFI.res.w?Math.min(1.2,SVFI.res.w*0.12):0):0.6, k=Math.min(1,SVFI.t/dur); SVFI.angT=0.6*(1-k)+(s==='reel'?Math.sin(G.t*18)*0.05:0);
    const hx=T.x+(tip.x-T.x)*k, hz=T.z+(tip.z-T.z)*k, hy=0.06+(tip.y-0.3-0.06)*k*k+Math.sin(k*Math.PI)*0.6; b.position.set(hx,hy,hz); svFiLine(tip,b.position,0.04);
    if(SVFI.fish){ SVFI.fish.position.set(hx,hy-0.25,hz); SVFI.fish.rotation.z=Math.sin(G.t*14)*0.5*(1-k*0.5); SVFI.fish.rotation.y=G.t*2; if(k<0.3&&Math.random()<dt*10) svFiRipple(hx,hz,0.5); }
    if(k>=1){ if(s==='reel') svFiGive(); if(SVFI.fish){ MAPG.surv.remove(SVFI.fish); SVFI.fish=null; } SVFI.st='idle'; SVFI.t=0; b.visible=false; SVFI.line.visible=false; if(!SVFI.it) svFiEnd(); } } }
v9On('frame',dt=>{ try{ svFiFrame(dt); }catch(e){ console.warn('[Bunker] pesca',e); svFiEnd(); } });
v9On('always',()=>{ if(CUR!=='surv'&&SVFI.on) svFiEnd(); });
/* entrada: usar a vara; clique/E pescam; botão direito/Esc guardam; andar com a linha na água recolhe */
{ const us=svUseStart; svUseStart=function(it){ if(it&&it.id==='vara_pesca'){ svFiStart(it); return; } return us.apply(this,arguments); }; }
addEventListener('mousedown',e=>{ if(!SVFI.on||(typeof SVI!=='undefined'&&SVI.open)) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.button===2){ if(SVFI.st==='idle') svFiEnd(); else { SVFI.st='back'; SVFI.t=0; svFiUi(false); } } else if(e.button===0) svFiPress(); },true);
addEventListener('keydown',e=>{ if(!SVFI.on||e.repeat) return; if(e.code==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); svFiEnd(); } else if(e.code==='KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); svFiPress(); } },true);
{ const up=updatePlayer; updatePlayer=function(dt){ if(!SVFI.on||CUR!=='surv') return up.apply(this,arguments); IN.fire=false; IN.edges.delete('fire'); IN.edges.delete('use'); IN.edges.delete('knife'); IN.edges.delete('reload');
    if(SVFI.st==='idle') return up.apply(this,arguments); const ks=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'], mv=ks.some(k=>keys[k]);
    if(mv&&(SVFI.st==='wait'||SVFI.st==='bite')){ SVFI.st='back'; SVFI.t=0; svFiUi(false); } const sv={}; for(const k of ks){ sv[k]=keys[k]; keys[k]=false; } try{ return up.apply(this,arguments); } finally{ for(const k of ks) keys[k]=sv[k]; } }; }
{ const w0=updateWeapons; updateWeapons=function(dt){ if(SVFI.on&&CUR==='surv') return; return w0.apply(this,arguments); }; }
{ const a0=svAttack; svAttack=function(){ if(SVFI.on) return; return a0.apply(this,arguments); }; }
{ const t0=tpsLive; tpsLive=function(){ if(SVFI.on&&CUR==='surv') return false; return t0.apply(this,arguments); }; }
{ const h0=hurtPlayer; hurtPlayer=function(amt){ if(SVFI.on&&amt>0&&SVFI.st!=='idle'){ SVFI.st='back'; SVFI.t=0; svFiUi(false); } return h0.apply(this,arguments); }; }
CMDS.sv_pesca={cheat:1,d:'sv_pesca [vara|peixe <id> <kg>] · vara = dá vara + faca; peixe = um peixe na mochila',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  if(a[0]==='vara'){ svBagAdd({id:'vara_pesca',q:1,dur:30}); svBagAdd({id:'faca',q:1}); cprint('vara e faca na mochila'); return; }
  if(a[0]==='peixe'){ const id=SVFI_F[a[1]]?a[1]:'traira', w=parseFloat(a[2])||1.5; svBagAdd({id,q:1,w}); cprint(id+' '+w+' kg'); return; }
  cprint(`pescando: ${SVFI.on?SVFI.st:'não'} · água à frente: ${svFiAim()?'sim':'não'}`,'ok'); }};
