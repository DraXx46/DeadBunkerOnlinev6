/* ==== BA — recuo realista na tela, nos braços e na retícula + indicador na retícula (pedidos de 04/12, estilo Arc Raiders) ====
   Só na Sobrevivência (primeira e terceira pessoa).

   Tela: o jogo já sobe a mira a cada tiro (P.pitch += recoil, de uma vez). Agora a CÂMERA não pula junto: ela fica um
   instante para trás e alcança a mira por mola (passando um pouco e voltando), com um giro de lado (roll), um "soco" no
   campo de visão e, na terceira pessoa, a câmera recua uns centímetros. A mira de verdade não muda (balas iguais).
   Retícula: como a câmera atrasa, a retícula é desenhada onde a arma está mirando de verdade — ela pula para cima a cada
   tiro e volta para o centro quando a câmera alcança; também abre um pouco (escala) e volta.
   Braços (primeira pessoa): o modelo das mãos/arma recua, sobe e gira por mola, por arma. Terceira pessoa: B9 (mais forte).
   O tiro usa a câmera "verdadeira" (sem o atraso nem os efeitos), então a pontaria continua exata.

   Indicador na retícula (anel fino em volta): tempo até o próximo tiro nas armas lentas (ferrolho, bomba, semiautomáticas),
   recarga (anel âmbar + "RECARREGANDO"), troca de arma, golpe de arma branca, uso de item (curativo, comer...), recarga do
   chute (arco embaixo) e munição: poucas balas = número embaixo da retícula, vazio = "VAZIO · R", sem munição nenhuma. */

const SVKA={on:true,ring:true,Lp:{x:0,v:0},Ly:{x:0,v:0},R:{x:0,v:0},F:{x:0,v:0},B:{x:0,v:0},S:{x:0,v:0},V:{b:{x:0,v:0},c:{x:0,v:0},r:{x:0,v:0},y:{x:0,v:0}},
  qT:null,pT:null,cdMax:0,rlMax:0,abMax:0,abLast:0,el:null,lastK:''};
/* rl roll (rad) · fv campo de visão (graus) · sh câmera para trás na 3ª pessoa (m) · vb/vc/vr braços na 1ª pessoa (m, rad, rad) · lag quanto da subida a câmera atrasa */
const SVKA_P={pistol:{rl:.022,fv:.9,sh:.035,vb:.05,vc:.13,vr:.045,lag:1},smg:{rl:.009,fv:.35,sh:.014,vb:.022,vc:.04,vr:.02,lag:.9},
  rifle:{rl:.013,fv:.55,sh:.022,vb:.038,vc:.065,vr:.022,lag:1},shotgun:{rl:.035,fv:1.9,sh:.065,vb:.09,vc:.19,vr:.05,lag:1},heavy:{rl:.02,fv:1.0,sh:.045,vb:.06,vc:.085,vr:.025,lag:1}};
const SVKA_ID={ptrs:{m:2},python:{m:1.4},db:{m:1.2},kar98k:{rl:.03,fv:1.4,sh:.05,vb:.08,vc:.15,vr:.035,lag:1},xbow:{m:0.35}};
function svKaProf(id){ const c=typeof svTpCls==='function'?svTpCls(id):'rifle', b=SVKA_P[c]||SVKA_P.rifle, o=SVKA_ID[id]; if(!o) return b; if(o.m){ const r={}; for(const k in b) r[k]=k==='lag'?b[k]:b[k]*o.m; return r; } return Object.assign({},b,o); }
function svKaOn(){ return SVKA.on&&CUR==='surv'&&!(typeof SVCAR!=='undefined'&&SVCAR.drive)&&!(typeof SVC2!=='undefined'&&SVC2.pas); }
/* mola até zero (passo fixo) */
function svKaSp(s,dt,w,z){ const n=Math.ceil(dt/0.008)||1, h=dt/n; for(let i=0;i<n;i++){ const a=-w*w*s.x-2*z*w*s.v; s.v+=a*h; s.x+=s.v*h; } return s.x; }
function svKaKick(s,peak,w){ s.v+=peak*w/0.52; }

/* ---------------- tiro: mira exata, depois o atraso e os efeitos ---------------- */
{ const f0=fire; fire=function(){ if(!svKaOn()) return f0.apply(this,arguments);
    let cq=null, cp=null; if(SVKA.qT){ cq=camera.quaternion.clone(); cp=camera.position.clone(); camera.quaternion.copy(SVKA.qT); camera.position.copy(SVKA.pT); camera.updateMatrixWorld(); }
    const p0=P.pitch, y0=P.yaw, m0=(curSlot()||{}).mag; let r;
    try{ r=f0.apply(this,arguments); } finally{ if(cq){ camera.quaternion.copy(cq); camera.position.copy(cp); camera.updateMatrixWorld(); } }
    try{ const s=curSlot(); if(s&&s.mag!==m0||P.pitch!==p0){ const id=s&&s.id, Pf=svKaProf(id), ads=P.ads||0, cr=P.crouch||0, k=(1-0.4*ads)*(1-0.2*cr);
        const dp=P.pitch-p0, dy=P.yaw-y0; SVKA.Lp.x+=dp*Pf.lag; SVKA.Ly.x+=dy*Pf.lag;
        const sg=Math.random()<0.5?-1:1; svKaKick(SVKA.R,Pf.rl*k*sg*(0.6+Math.random()*0.4),20); svKaKick(SVKA.F,Pf.fv*k,18);
        if(typeof tpsLive==='function'&&tpsLive()) svKaKick(SVKA.B,Pf.sh*k,22); svKaKick(SVKA.S,0.14*k+Pf.fv*0.05,24);
        const kv=1-0.45*ads; svKaKick(SVKA.V.b,Pf.vb*kv,26); svKaKick(SVKA.V.c,Pf.vc*kv*(0.85+Math.random()*0.3),18); svKaKick(SVKA.V.r,Pf.vr*kv*(Math.random()<0.6?1:-1),18); svKaKick(SVKA.V.y,Pf.vr*0.5*kv*(Math.random()-0.5),16);
        SVKA.cdMax=Math.max(0.0001,Wp.fireCd); } }catch(e){}
    return r; }; }
/* recarga: guarda quanto ia durar */
{ const s0=startReload; startReload=function(){ const was=Wp.reloading; const r=s0.apply(this,arguments); if(!was&&Wp.reloading) SVKA.rlMax=Math.max(0.1,Wp.reloadT); return r; }; }

/* ---------------- câmera: atraso por mola + giro + campo de visão + recuo ---------------- */
const _kaQ=new THREE.Quaternion(), _kaV=new THREE.Vector3(), _kaE=new THREE.Euler();
{ const c0=v9Cam; v9Cam=function(dt){ const r=c0.apply(this,arguments);
    try{ if(!svKaOn()||Wp.scoped){ SVKA.qT=null; return r; } dt=Math.min(Math.max(dt||0.016,0.001),0.05);
      SVKA.qT=(SVKA.qT||new THREE.Quaternion()).copy(camera.quaternion); SVKA.pT=(SVKA.pT||new THREE.Vector3()).copy(camera.position);
      const lp=svKaSp(SVKA.Lp,dt,24,0.62), ly=svKaSp(SVKA.Ly,dt,22,0.65);
      const rl=svKaSp(SVKA.R,dt,20,0.45), fv=svKaSp(SVKA.F,dt,18,0.55), sh=svKaSp(SVKA.B,dt,22,0.6);
      svKaSp(SVKA.S,dt,24,0.5);
      if(Math.abs(lp)+Math.abs(ly)+Math.abs(rl)+Math.abs(sh)>1e-5){
        /* a câmera ainda não chegou onde a arma já aponta: fica para baixo/para o lado */
        camera.rotateY(-ly); camera.rotateX(-lp); camera.rotateZ(rl);
        if(sh) camera.translateZ(sh); camera.updateMatrixWorld(); }
      if(Math.abs(fv)>0.01){ camera.fov+=fv; camera.updateProjectionMatrix(); SVKA.fovAdd=fv; } else SVKA.fovAdd=0;
    }catch(e){ SVKA.qT=null; } return r; }; }

/* ---------------- braços na primeira pessoa ---------------- */
{ const u0=updateViewmodel; updateViewmodel=function(dt){ const r=u0.apply(this,arguments);
    try{ if(svKaOn()&&!(typeof tpsLive==='function'&&tpsLive())){ dt=Math.min(Math.max(dt||0.016,0.001),0.05); const V=SVKA.V;
        const b=svKaSp(V.b,dt,26,0.55), c=svKaSp(V.c,dt,17,0.42), rr=svKaSp(V.r,dt,18,0.45), yy=svKaSp(V.y,dt,16,0.5);
        if(Math.abs(b)+Math.abs(c)+Math.abs(rr)+Math.abs(yy)>1e-5){ vmRoot.position.z+=b; vmRoot.position.y-=c*0.06-b*0.15; vmRoot.rotation.x+=c; vmRoot.rotation.z+=rr; vmRoot.rotation.y+=yy; } } }catch(e){}
    return r; }; }

/* ---------------- retícula: vai para onde a arma aponta + indicador ---------------- */
const SVKA_RAD={cd:20,rl:27,ab:34};
function svKaArc(r){ return 2*Math.PI*r; }
function svKaBuild(){ let el=document.getElementById('svkr'); if(el) return el; el=v9El('div','',''); el.id='svkr';
  const c=(cls,r,w)=>`<circle class="${cls}" cx="70" cy="70" r="${r}" stroke-width="${w}" fill="none" transform="rotate(-90 70 70)"/>`;
  el.innerHTML=`<svg viewBox="0 0 140 140" width="140" height="140">${c('trk cd',SVKA_RAD.cd,2)}${c('arc cd',SVKA_RAD.cd,2)}${c('trk rl',SVKA_RAD.rl,3)}${c('arc rl',SVKA_RAD.rl,3)}${c('arc ab',SVKA_RAD.ab,2)}</svg><div class="svkr-l"></div>`;
  document.body.appendChild(el); SVKA.el=el; return el; }
function svKaSet(el,sel,frac,show,total){ const n=el.querySelector(sel); if(!n) return; const L=total, v=show?Math.max(0,Math.min(1,frac)):0;
  const key=show?Math.round(v*200):-1; if(n._k===key) return; n._k=key; n.style.opacity=show?'1':'0'; n.setAttribute('stroke-dasharray',`${(v*L).toFixed(1)} ${L.toFixed(1)}`); }
function svKaHide(){ const el=SVKA.el; if(el&&el.style.display!=='none') el.style.display='none'; const c=document.getElementById('cross'); if(c&&c.style.translate){ c.style.translate=''; c.style.scale=''; } }
v9On('frame',()=>{ if(!svKaOn()||G.state!=='playing'){ svKaHide(); return; }
  const open=(typeof SVI!=='undefined'&&SVI.open)||(typeof SVCR!=='undefined'&&SVCR.open)||Wp.scoped||document.body.classList.contains('v9insp');
  if(open){ svKaHide(); return; }
  const el=svKaBuild(); if(el.style.display==='none') el.style.display='';
  /* onde a arma aponta de verdade, na tela */
  let ox=0, oy=0; try{ if(SVKA.qT){ _kaV.set(0,0,-30).applyQuaternion(SVKA.qT).add(SVKA.pT); camera.updateMatrixWorld(); _kaV.project(camera); if(_kaV.z<1){ ox=_kaV.x*innerWidth/2; oy=-_kaV.y*innerHeight/2; } } }catch(e){}
  ox=Math.max(-90,Math.min(90,ox)); oy=Math.max(-90,Math.min(90,oy));
  const sc=1+Math.max(0,SVKA.S.x);
  const cr=document.getElementById('cross'); if(cr){ cr.style.translate=`${ox.toFixed(1)}px ${oy.toFixed(1)}px`; cr.style.scale=sc.toFixed(3); }
  el.style.translate=`${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
  if(!SVKA.ring){ el.style.opacity='0'; return; } el.style.opacity='';
  /* estado */
  const s=curSlot(), un=typeof svUnarmed==='function'&&svUnarmed(), gun=!!s&&!Wp.knifeOut&&!un; let d=null; try{ d=gun?wstat(s):null; }catch(e){}
  const cdOn=gun&&Wp.fireCd>0.02&&SVKA.cdMax>=0.2&&!Wp.reloading, cdF=cdOn?1-Wp.fireCd/SVKA.cdMax:0;
  const rlOn=gun&&Wp.reloading, rlF=rlOn?1-Wp.reloadT/Math.max(SVKA.rlMax,Wp.reloadT,0.1):0;
  const swOn=Wp.swapT>0.01, swF=swOn?1-Wp.swapT/0.45:0;
  const meOn=!gun&&typeof SVH!=='undefined'&&SVH.cd>0.02&&SVH.dur>0.25, meF=meOn?1-SVH.cd/SVH.dur:0;
  const useOn=typeof SVU!=='undefined'&&!!SVU.it&&SVU.dur>0, useF=useOn?SVU.t/SVU.dur:0;
  if(typeof AB!=='undefined'){ if(AB.cd>SVKA.abLast+0.5) SVKA.abMax=AB.cd; SVKA.abLast=AB.cd; } const abOn=typeof AB!=='undefined'&&AB.cd>0.05&&SVKA.abMax>0, abF=abOn?1-AB.cd/SVKA.abMax:0;
  /* anel de dentro: tempo do próximo tiro / golpe; anel de fora: recarga / troca / uso */
  svKaSet(el,'.arc.cd',cdOn?cdF:meF,cdOn||meOn,svKaArc(SVKA_RAD.cd)); svKaSet(el,'.trk.cd',1,cdOn||meOn,svKaArc(SVKA_RAD.cd));
  const outOn=rlOn||swOn||useOn, outF=rlOn?rlF:useOn?useF:swF;
  svKaSet(el,'.arc.rl',outF,outOn,svKaArc(SVKA_RAD.rl)); svKaSet(el,'.trk.rl',1,outOn,svKaArc(SVKA_RAD.rl));
  /* chute: arco curto embaixo (100°) */
  { const n=el.querySelector('.arc.ab'), L=svKaArc(SVKA_RAD.ab), seg=L*100/360; const key=abOn?Math.round(abF*100):-1; if(n._k!==key){ n._k=key; n.style.opacity=abOn?'1':'0'; n.setAttribute('stroke-dasharray',`${(seg*abF).toFixed(1)} ${L.toFixed(1)}`); n.setAttribute('transform',`rotate(${90-50} 70 70)`); } }
  el.classList.toggle('rl',rlOn); el.classList.toggle('use',useOn&&!rlOn);
  /* texto embaixo: recarga, uso, munição */
  let txt='', cls='';
  if(rlOn){ txt='RECARREGANDO'; cls='a'; }
  else if(useOn){ txt=String(SVU.label||'').split('·').pop().trim().toUpperCase().slice(0,22); cls='u'; }
  else if(gun&&d&&!d.sprite){ const low=Math.max(1,Math.ceil(d.mag*0.25));
    if(s.mag<=0){ txt=s.reserve>0?'VAZIO · <b>R</b>':'SEM MUNIÇÃO'; cls='r'; }
    else if(s.mag<=low){ txt=String(s.mag); cls='a n'; } }
  const k=txt+'|'+cls; if(k!==SVKA.lastK){ SVKA.lastK=k; const l=el.querySelector('.svkr-l'); l.innerHTML=txt; l.className='svkr-l '+cls; } });
v9On('reset',()=>{ for(const s of [SVKA.Lp,SVKA.Ly,SVKA.R,SVKA.F,SVKA.B,SVKA.S,SVKA.V.b,SVKA.V.c,SVKA.V.r,SVKA.V.y]){ s.x=0; s.v=0; } SVKA.qT=null; });
v9Css(`
#svkr{position:fixed;left:50%;top:50%;width:140px;height:140px;margin:-70px 0 0 -70px;pointer-events:none;z-index:7;transition:opacity .2s}
#svkr svg{position:absolute;inset:0;overflow:visible}
#svkr circle{transition:opacity .18s;stroke-linecap:round}
#svkr .trk{stroke:rgba(233,244,241,.16)}#svkr .arc{stroke:rgba(240,246,244,.92);filter:drop-shadow(0 0 2px rgba(0,0,0,.7))}
#svkr .arc.rl{stroke:#f0c060}#svkr.use .arc.rl{stroke:#7ae0b0}#svkr .arc.ab{stroke:rgba(159,208,255,.85)}
#svkr .svkr-l{position:absolute;left:0;right:0;top:108px;text-align:center;font-family:"Rajdhani","Barlow Condensed","Arial Narrow",sans-serif;font-weight:700;font-size:11px;letter-spacing:.18em;color:#f0c060;text-shadow:0 1px 2px #000,0 0 4px rgba(0,0,0,.8)}
#svkr .svkr-l.n{font-size:15px;letter-spacing:.04em;top:104px}#svkr .svkr-l.r{color:#ff6a50;animation:svkrB .8s infinite}#svkr .svkr-l.u{color:#7ae0b0}
#svkr .svkr-l b{display:inline-block;min-width:14px;height:14px;line-height:14px;background:rgba(240,246,244,.92);color:#111;border-radius:2px;letter-spacing:0;font-size:10px}
@keyframes svkrB{50%{opacity:.45}}
body.sv-dirige #svkr{display:none!important}`);

CMDS.sv_retícula={d:'sv_reticula [0|1] · indicador na retícula (anel de tiro/recarga, munição)',f:a=>{ if(a[0]==='0'||a[0]==='1') SVKA.ring=a[0]==='1'; cprint('Indicador na retícula: '+(SVKA.ring?'ligado':'desligado')); }};
CMDS.sv_reticula=CMDS['sv_retícula'];
CMDS.sv_recuo_tela={d:'sv_recuo_tela [0|1] · recuo na tela/retícula/braços',f:a=>{ if(a[0]==='0'||a[0]==='1') SVKA.on=a[0]==='1'; cprint('Recuo na tela: '+(SVKA.on?'ligado':'desligado')); }};
