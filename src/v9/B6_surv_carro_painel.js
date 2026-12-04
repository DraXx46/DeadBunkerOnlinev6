/* ==== B6 — painel do carro (velocímetro, saúde, gasolina) e mãos escondidas ao dirigir ====
   Pedido de 04/12: ao entrar no carro as mãos do jogador ainda apareciam e o painel era simples.

   Mãos: o 90 (terceira pessoa) liga/desliga o CINEMA.noVm toda vez que o tpsLive muda. Dentro do carro o
   tpsLive vira falso (A5/B2), então quem entrava em terceira pessoa tinha o noVm devolvido para falso e as
   mãos voltavam a ser desenhadas por cima do carro. Na saída o valor guardado também saía errado (mãos
   sumiam na primeira pessoa depois). Agora o noVm tem um valor "de base" e, dentro do carro, é sempre
   verdadeiro sem ninguém conseguir mudar a base; o 90 não mexe enquanto está no carro e a saída devolve
   a base de antes.

   Painel (estilo do HUD do AL, Rajdhani, canto de baixo à direita no lugar da arma):
   velocímetro analógico em canvas (km/h, conta-giros por dentro, marcha P R N D), saúde do carro com o
   desenho do carro visto de cima (amassados por lado, rodas, vidros, faróis, motor), gasolina em litros,
   temperatura, bateria, óleo, luzes de aviso e teclas. O passageiro (B2) usa o mesmo painel. */

const SVK6={base:false,el:null,cv:null,cx:null,nd:0,rpm:0,tIn:0,mode:'',last:{},dpr:1};
function svK6Car(){ if(CUR!=='surv') return null; return SVCAR.drive||(typeof SVC2!=='undefined'?SVC2.pas:null)||null; }

/* ---------------- mãos: noVm com base ---------------- */
try{ SVK6.base=!!CINEMA.noVm; Object.defineProperty(CINEMA,'noVm',{configurable:true,enumerable:true,
  get(){ return SVK6.base||!!svK6Car(); },
  set(v){ if(svK6Car()) return; SVK6.base=!!v; } }); }catch(e){ console.warn('[Bunker] painel do carro: noVm',e); }
{ const t0=tpsVm; tpsVm=function(){ if(svK6Car()) return; return t0.apply(this,arguments); }; }
{ const x0=svCarExit; svCarExit=function(){ const b=SVK6.base; const r=x0.apply(this,arguments); if(!SVCAR.drive) SVK6.base=b; return r; }; }
{ const x0=svC2Exit; svC2Exit=function(){ const b=SVK6.base; const r=x0.apply(this,arguments); if(!SVC2.pas) SVK6.base=b; return r; }; }

/* ---------------- números do carro ---------------- */
const SVK6_MAX={sedan:200,hatch:180,picape:180,caminhao:140};
const SVK6_TANK={sedan:50,hatch:45,picape:75,caminhao:200};
function svK6Max(D){ return D.mil?160:(SVK6_MAX[D.V.id]||180); }
/* dano por lado da lataria (0–1): soma da profundidade dos amassados */
function svK6Zones(D){ const S2=svKfS(D), hl=D.V.L/2, z={f:0,b:0,l:0,r:0,all:0};
  for(const d of S2.dn){ const lx=d[0], lz=d[2], dep=d[5]; z.all+=dep; if(lz>hl-0.95) z.f+=dep; else if(lz<-(hl-0.95)) z.b+=dep; else if(lx>0) z.l+=dep; else z.r+=dep; }
  for(const k of ['f','b','l','r']) z[k]=clamp(z[k]/0.45,0,1); z.all=clamp(z.all/1.4,0,1); return z; }
/* rodas na ordem do desenho: frente esq., frente dir., trás esq., trás dir. */
function svK6Wheels(D){ const S2=svKfS(D), F=D._fx, o=[0,0,0,0];
  if(F&&F.wheels) for(const W of F.wheels){ const k=(W.front?0:2)+(W.lx>0?0:1); o[k]=clamp((S2.wd[W.i]||0)/0.9,0,1); } else for(let i=0;i<4;i++) o[i]=clamp((S2.wd[i]||0)/0.9,0,1);
  return o; }
function svK6Health(D){ const S2=svKfS(D), z=svK6Zones(D), wd=svK6Wheels(D), wa=(wd[0]+wd[1]+wd[2]+wd[3])/4;
  const gl=((S2.gw.f||0)+(S2.gw.b||0)+(S2.gw.L?1:0)+(S2.gw.R?1:0))/4;
  if(D.burnt) return 0.08; return clamp(0.42*D.eng+0.26*(1-z.all)+0.14*(1-wa)+0.12*S2.co+0.06*(1-gl),0,1); }
/* branco → laranja → vermelho */
function svK6Col(d){ d=clamp(d,0,1); const A=[233,244,241], B=[240,160,96], C=[255,90,70];
  const m=(p,q,t)=>p.map((v,i)=>Math.round(v+(q[i]-v)*t)); const c=d<0.5?m(A,B,d/0.5):m(B,C,(d-0.5)/0.5); return `rgb(${c[0]},${c[1]},${c[2]})`; }
function svK6Gear(D){ const F=D._fx; if(!D.run||!F) return {sel:'P',n:''}; if(F.gear<0) return {sel:'R',n:''}; if(F.gear===0) return {sel:'N',n:''}; return {sel:'D',n:String(F.gear)}; }

/* ---------------- ícones (traço 24×24, mesmo jeito dos do AL) ---------------- */
const SVK6I={
  motor:'<path d="M4 10h3l2-2h5l2 2h2v2h2v4h-2v2h-3l-2 2H9l-2-2H4z"/><path d="M2 12v4M9 5h5"/>',
  bat:'<rect x="3" y="7" width="18" height="12" rx="1"/><path d="M7 7V5h3v2M14 7V5h3v2M7 13h3M15.5 11.5v3M14 13h3"/>',
  oleo:'<path d="M3 13l4-2h6l8-3-6 8H5z"/><path d="M19 13c0 1.5 1 2 1 3a1 1 0 0 1-2 0c0-1 1-1.5 1-3z"/>',
  temp:'<path d="M12 3v11"/><circle cx="12" cy="17" r="3"/><path d="M15 6h3M15 9h3M15 12h3M4 20c2-1 4 1 6 0M14 20c2-1 4 1 6 0"/>',
  gas:'<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3 20h13M7 8h5"/><path d="M14 9h2l2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  freio:'<circle cx="12" cy="12" r="6"/><path d="M5 6a9 9 0 0 0 0 12M19 6a9 9 0 0 1 0 12M12 9v3M12 14.5v.5"/>',
  abs:'<circle cx="12" cy="12" r="6"/><path d="M5 6a9 9 0 0 0 0 12M19 6a9 9 0 0 1 0 12"/><text x="12" y="14.2" font-size="5.5" text-anchor="middle" stroke="none" fill="currentColor" font-weight="700">ABS</text>',
  farol:'<path d="M10 6c-4 0-6 3-6 6s2 6 6 6c1.5 0 2-2 2-6s-.5-6-2-6z"/><path d="M15 8h6M15 12h6M15 16h6"/>',
  fogo:'<path d="M12 21c-4 0-6-3-6-6 0-4 4-5 4-10 3 2 4 4 4 6 1-1 1-2 1-3 2 2 3 4 3 7 0 3-2 6-6 6z"/>',
  roda:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>'};
function svK6Ico(k){ return `<svg viewBox="0 0 24 24">${SVK6I[k]||''}</svg>`; }

/* ---------------- desenho do carro visto de cima ---------------- */
function svK6CarSvg(){ return `<svg class="svk-car" viewBox="0 0 60 112">
  <rect class="w0" x="3" y="18" width="7" height="19" rx="2"/><rect class="w1" x="50" y="18" width="7" height="19" rx="2"/>
  <rect class="w2" x="3" y="75" width="7" height="19" rx="2"/><rect class="w3" x="50" y="75" width="7" height="19" rx="2"/>
  <path class="zf" d="M12 30V14q0-9 9-10h18q9 1 9 10v16z"/>
  <path class="zb" d="M12 84v12q0 8 8 9h20q8-1 8-9V84z"/>
  <path class="zl" d="M9 31h6v52H9z"/><path class="zr" d="M45 31h6v52h-6z"/>
  <path class="roof" d="M16 43h28v28H16z"/>
  <path class="gf" d="M15 31h30l-2 11H17z"/><path class="gb" d="M17 73h26l2 9H15z"/>
  <path class="gl" d="M15.5 44h1.6v26h-1.6z"/><path class="gr" d="M42.9 44h1.6v26h-1.6z"/>
  <rect class="hl0" x="14" y="5" width="7" height="3" rx="1"/><rect class="hl1" x="39" y="5" width="7" height="3" rx="1"/>
  <rect class="tl0" x="14" y="104" width="7" height="2.4" rx="1"/><rect class="tl1" x="39" y="104" width="7" height="2.4" rx="1"/>
  <path class="eng" d="M24 16h12v8H24z"/>
  <path class="out" d="M12 14q0-9 9-10h18q9 1 9 10v82q0 8-8 9H20q-8-1-8-9z"/></svg>`; }

/* ---------------- montagem do painel ---------------- */
function svK6Build(){ let el=document.getElementById('svkhud'); if(el) return el;
  el=v9El('div','',''); el.id='svkhud';
  el.innerHTML=`<div class="svk-warn"></div>
  <div class="svk-st"><span class="svk-stt"></span><i class="svk-stb"><b></b></i></div>
  <div class="svk-main">
    <div class="svk-side">
      <div class="svk-nm"><i></i><span class="svk-car-n"></span><small class="svk-who"></small></div>
      <div class="svk-hrow">${svK6CarSvg()}<div class="svk-hcol">
        <div class="svk-lb">SAÚDE DO CARRO<b class="svk-hp-n"></b></div>
        <div class="svk-hp"><i class="g"></i><i class="f"></i><i class="s"></i></div>
        <div class="svk-dm"></div>
        <div class="svk-lb svk-gl">${svK6Ico('gas')}GASOLINA<b class="svk-fu-n"></b></div>
        <div class="svk-fu"><i class="f"></i><span><em>0</em><em>½</em><em>1</em></span></div>
        <div class="svk-mini">
          <span class="svk-m svk-tp">${svK6Ico('temp')}<u><b></b><i></i></u><em></em></span>
          <span class="svk-m svk-bt">${svK6Ico('bat')}<u><b></b></u><em></em></span>
          <span class="svk-m svk-ol">${svK6Ico('oleo')}<u><b></b></u><em></em></span>
        </div></div></div>
    </div>
    <div class="svk-dial"><canvas></canvas></div>
  </div>
  <div class="svk-co"></div>
  <div class="svk-keys"></div>`;
  document.body.appendChild(el); SVK6.el=el; SVK6.gh=null; SVK6.cv=el.querySelector('canvas'); SVK6.cx=SVK6.cv.getContext('2d'); SVK6.last={}; SVK6.tIn=G.t; SVK6.nd=0; SVK6.rpm=0;
  el.classList.add('in'); setTimeout(()=>{ try{ el.classList.remove('in'); }catch(e){} },420);
  return el; }
function svK6Remove(){ const el=document.getElementById('svkhud'); if(el) el.remove(); SVK6.el=SVK6.cv=SVK6.cx=null; SVK6.mode=''; }
/* só mexe no DOM quando muda */
function svK6Set(sel,prop,val){ const L=SVK6.last, k=sel+'|'+prop; if(L[k]===val) return; L[k]=val; const n=SVK6.el&&SVK6.el.querySelector(sel); if(!n) return;
  if(prop==='html') n.innerHTML=val; else if(prop==='text') n.textContent=val; else if(prop==='cls') n.className=val; else if(prop.startsWith('--')) n.style.setProperty(prop,val); else n.style[prop]=val; }

/* ---------------- velocímetro em canvas ---------------- */
const SVK6_A0=Math.PI*0.75, SVK6_SW=Math.PI*1.5;
function svK6Dial(D,dt){ const cv=SVK6.cv, c=SVK6.cx; if(!cv||!c) return;
  const css=cv.clientWidth||216, dpr=Math.min(2,window.devicePixelRatio||1), px=Math.round(css*dpr); if(cv.width!==px){ cv.width=cv.height=px; }
  const F=D._fx, mx=svK6Max(D), kmh=Math.abs(D.v||0)*3.6;
  SVK6.nd+=(Math.min(kmh,mx*1.04)-SVK6.nd)*Math.min(1,dt*9);
  const red=F&&F.sp?F.sp.red:6000, rmax=Math.ceil(red/1000+0.6)*1000, rpm=F&&D.run?F.rpm:0; SVK6.rpm+=(rpm-SVK6.rpm)*Math.min(1,dt*12);
  c.setTransform(px/216,0,0,px/216,0,0); c.clearRect(0,0,216,216); const X=108, Y=108;
  /* fundo */
  let g=c.createRadialGradient(X,Y-20,10,X,Y,104); g.addColorStop(0,'rgba(22,28,30,.78)'); g.addColorStop(1,'rgba(6,8,9,.82)');
  c.fillStyle=g; c.beginPath(); c.arc(X,Y,104,0,Math.PI*2); c.fill();
  c.strokeStyle='rgba(233,244,241,.16)'; c.lineWidth=1; c.beginPath(); c.arc(X,Y,103.5,0,Math.PI*2); c.stroke();
  /* faixa da velocidade */
  const fr=clamp(SVK6.nd/mx,0,1), a1=SVK6_A0+SVK6_SW*fr;
  c.lineCap='butt'; c.lineWidth=7; c.strokeStyle='rgba(255,255,255,.07)'; c.beginPath(); c.arc(X,Y,90,SVK6_A0,SVK6_A0+SVK6_SW); c.stroke();
  if(fr>0.002){ const gg=c.createLinearGradient(20,190,196,20); gg.addColorStop(0,'rgba(98,210,198,.25)'); gg.addColorStop(0.7,'rgba(98,210,198,.95)'); gg.addColorStop(1,fr>0.85?'#ff7a5a':'#bff4ec');
    c.strokeStyle=gg; c.shadowColor='rgba(98,210,198,.55)'; c.shadowBlur=8; c.beginPath(); c.arc(X,Y,90,SVK6_A0,a1); c.stroke(); c.shadowBlur=0; }
  /* marcas e números */
  const step=mx>=180?20:20, minor=step/4; c.textAlign='center'; c.textBaseline='middle';
  for(let v=0;v<=mx+0.01;v+=minor){ const a=SVK6_A0+SVK6_SW*(v/mx), maj=Math.abs(v%step)<0.01, mid=!maj&&Math.abs(v%(step/2))<0.01, r0=maj?73:mid?77:79, cs=Math.cos(a), sn=Math.sin(a);
    c.strokeStyle=v<=SVK6.nd+0.5?'rgba(233,244,241,.95)':maj?'rgba(233,244,241,.6)':'rgba(233,244,241,.28)'; c.lineWidth=maj?2:1;
    c.beginPath(); c.moveTo(X+cs*r0,Y+sn*r0); c.lineTo(X+cs*84,Y+sn*84); c.stroke();
    if(maj){ c.fillStyle=v<=SVK6.nd+0.5?'#eef3f1':'rgba(233,244,241,.55)'; c.font='600 12px Rajdhani, "Arial Narrow", sans-serif'; c.fillText(String(v),X+cs*61,Y+sn*61); } }
  /* conta-giros por dentro */
  if(F&&F.sp){ const rr=47, rf=clamp(SVK6.rpm/rmax,0,1), rl=red/rmax, n=24;
    for(let i=0;i<n;i++){ const t0=i/n, t1=(i+0.72)/n, a0=SVK6_A0+SVK6_SW*t0, a2=SVK6_A0+SVK6_SW*t1, on=t0<rf, zr=t0>=rl;
      c.strokeStyle=on?(zr?'#ff5a46':t0>rl-0.12?'#f0c060':'rgba(233,244,241,.85)'):(zr?'rgba(255,90,70,.28)':'rgba(255,255,255,.09)'); c.lineWidth=4; c.beginPath(); c.arc(X,Y,rr,a0,a2); c.stroke(); }
    c.fillStyle='rgba(233,244,241,.45)'; c.font='600 9px Rajdhani, sans-serif'; c.fillText('×1000 RPM',X,Y+36); }
  /* ponteiro */
  const an=SVK6_A0+SVK6_SW*fr, cs=Math.cos(an), sn=Math.sin(an), nx=-sn, ny=cs;
  c.save(); c.shadowColor='rgba(255,140,90,.7)'; c.shadowBlur=10; c.fillStyle='#ff8a5a';
  c.beginPath(); c.moveTo(X+cs*88,Y+sn*88); c.lineTo(X+nx*3.2+cs*14,Y+ny*3.2+sn*14); c.lineTo(X-nx*3.2+cs*14,Y-ny*3.2+sn*14); c.closePath(); c.fill(); c.restore();
  /* velocidade em números */
  c.fillStyle='#eef3f1'; c.font='700 34px Rajdhani, "Arial Narrow", sans-serif'; c.fillText(String(Math.round(kmh)).padStart(3,'0'),X,Y);
  c.fillStyle='rgba(233,244,241,.55)'; c.font='600 11px Rajdhani, sans-serif'; c.fillText('KM/H',X,Y+20);
  /* marcha P R N D */
  const gr=svK6Gear(D), L=['P','R','N','D']; c.font='700 13px Rajdhani, sans-serif';
  for(let i=0;i<4;i++){ const x=X-27+i*18, y=Y+60, on=L[i]===gr.sel; if(on){ c.fillStyle=L[i]==='R'?'#f0a060':'rgba(233,244,241,.95)'; c.fillRect(x-7,y-8,14,16); c.fillStyle='#0d1112'; } else c.fillStyle='rgba(233,244,241,.35)'; c.fillText(L[i],x,y+0.5); }
  if(gr.n){ c.fillStyle='#62d2c6'; c.font='700 11px Rajdhani, sans-serif'; c.fillText(gr.n,X+44,Y+57); }
  /* tremedeira com o motor ruim */
  if(D.run&&D.eng<0.3) SVK6.cv.style.translate=`${(Math.random()-0.5)*1.4}px ${(Math.random()-0.5)*1.4}px`; else if(SVK6.cv.style.translate) SVK6.cv.style.translate=''; }

/* ---------------- texto e barras (a cada 0,12 s) ---------------- */
function svK6Panel(D,pas){ const el=svK6Build(), F=D._fx||(typeof svKfInit==='function'?svKfInit(D):null), S2=svKfS(D), z=svK6Zones(D), wd=svK6Wheels(D);
  svK6Set('.svk-car-n','text',D.V.n||'Carro');
  /* passageiro / motorista */
  let who=''; if(pas){ const drv=svC2Occ(D).find(o=>o.seat===0); who=drv?'Passageiro · '+svC2Name(drv.rp)+' dirige':'Passageiro · sem motorista'; }
  svK6Set('.svk-who','text',who);
  let co=''; try{ if(svCo()){ const o=svC2Occ(D).filter(q=>q.seat>0&&(!pas||q.seat!==SVC2.seat)).map(q=>svC2Name(q.rp)); if(o.length) co=`JUNTO: ${o.join(', ')} · ${o.length+1}/${svC2Seats(D)} lugares`; } }catch(e){}
  svK6Set('.svk-co','text',co);
  /* saúde */
  const hp=svK6Health(D), hpP=Math.round(hp*100); svK6Set('.svk-hp-n','text',hpP+'%'); svK6Set('.svk-hp .f','width',hpP+'%');
  /* rastro branco do dano: fica um pouco e desce devagar */
  const gh=SVK6.gh==null?hp:SVK6.gh; if(hp<gh-0.002){ SVK6.ghT=(SVK6.ghT||0)+1; if(SVK6.ghT>5) SVK6.gh=Math.max(hp,gh-0.04); } else { SVK6.gh=hp; SVK6.ghT=0; }
  svK6Set('.svk-hp .g','width',Math.round(SVK6.gh*100)+'%');
  svK6Set('.svk-side','cls','svk-side'+(hp<0.3?' low':'')+(F&&F.burn>0?' fire':''));
  /* desenho do carro */
  const set=(c,d)=>svK6Set('.svk-car .'+c,'fill',svK6Col(d));
  set('zf',Math.max(z.f,F&&F.burn>0?1:0)); set('zb',z.b); set('zl',z.l); set('zr',z.r); for(let i=0;i<4;i++) set('w'+i,wd[i]);
  set('eng',1-D.eng); set('roof',z.all*0.5);
  const gl=(c,v)=>svK6Set('.svk-car .'+c,'fill',v>=0.99?'rgba(255,90,70,.75)':v>0.01?'rgba(240,160,96,.6)':'rgba(140,200,220,.35)');
  gl('gf',S2.gw.f||0); gl('gb',S2.gw.b||0); gl('gl',S2.gw.L?1:0); gl('gr',S2.gw.R?1:0);
  const on=D.lights&&D.bat>0;
  for(const [c,bit,lit] of [['hl0',1,on],['hl1',2,on],['tl0',4,D.brk&&D.bat>0],['tl1',8,D.brk&&D.bat>0]]){ const br=S2.lt&bit; svK6Set('.svk-car .'+c,'fill',br?'#ff5a46':lit?(c[0]==='h'?'#fff6c8':'#ff4030'):'rgba(233,244,241,.3)'); }
  /* lista de danos */
  const dm=[]; if(D.eng<0.35) dm.push(['motor',D.eng<0.15?'MOTOR QUASE MORTO':'MOTOR RUIM']); if(S2.co<0.6) dm.push(['temp','RADIADOR VAZANDO']);
  if(wd.some(v=>v>0.38)) dm.push(['roda','RODA TORTA']); if(S2.gw.L||S2.gw.R||S2.gw.f>0.6) dm.push(['','VIDRO QUEBRADO']); if(S2.lt&3) dm.push(['farol','FAROL QUEBRADO']);
  svK6Set('.svk-dm','html',dm.slice(0,2).map(d=>`<span>${d[0]?svK6Ico(d[0]):''}${d[1]}</span>`).join(''));
  /* gasolina */
  const tank=SVK6_TANK[D.V.id]||50, fu=clamp(D.fuel,0,1); svK6Set('.svk-fu-n','text',`${Math.round(fu*tank)} L`); svK6Set('.svk-fu .f','width',(fu*100).toFixed(1)+'%');
  svK6Set('.svk-gl','cls','svk-lb svk-gl'+(fu<0.12?' lo':'')); svK6Set('.svk-fu','cls','svk-fu'+(fu<0.12?' lo':''));
  /* temperatura, bateria, óleo */
  const tp=S2.tp||22, tf=clamp((tp-40)/(130-40),0,1); svK6Set('.svk-tp u b','width',(tf*100).toFixed(1)+'%'); svK6Set('.svk-tp em','text',Math.round(tp)+'°');
  svK6Set('.svk-tp','cls','svk-m svk-tp'+(tp>112?' bad':tp>100?' lo':''));
  svK6Set('.svk-bt u b','width',Math.round(clamp(D.bat,0,1)*100)+'%'); svK6Set('.svk-bt em','text',Math.round(clamp(D.bat,0,1)*100)+'%'); svK6Set('.svk-bt','cls','svk-m svk-bt'+(D.bat<0.15?' bad':D.bat<0.3?' lo':''));
  svK6Set('.svk-ol u b','width',Math.round(clamp(D.oil,0,1)*100)+'%'); svK6Set('.svk-ol em','text',Math.round(clamp(D.oil,0,1)*100)+'%'); svK6Set('.svk-ol','cls','svk-m svk-ol'+(D.oil<0.12?' bad':D.oil<0.3?' lo':''));
  /* luzes de aviso (só as acesas) */
  const W=[]; if(F&&F.burn>0) W.push(['fogo','bad','FOGO']); if(D.eng<0.35) W.push(['motor',D.eng<0.15?'bad':'lo','MOTOR']); if(tp>105) W.push(['temp',tp>115?'bad':'lo','TEMP.']);
  if(D.oil<0.15) W.push(['oleo','bad','ÓLEO']); if(D.bat<0.15) W.push(['bat','bad','BATERIA']); if(fu<0.12) W.push(['gas','lo','RESERVA']);
  if(!pas&&F&&F.hb>0) W.push(['freio','bad','FREIO DE MÃO']); if(!pas&&F&&F.abs&&F.brk>0.5) W.push(['abs','lo','ABS']); if(on) W.push(['farol','ok','FARÓIS']);
  svK6Set('.svk-warn','html',W.map(w=>`<span class="${w[1]}" title="${w[2]}">${svK6Ico(w[0])}</span>`).join(''));
  /* linha de estado */
  let st='', pr=-1, stc='';
  if(pas){ st=''; }
  else if(F&&F.burn>0){ st='O CARRO ESTÁ PEGANDO FOGO · E SAI'; stc='bad'; }
  else if(D.run){ st=F&&F.wspin>0.4?'PATINANDO':''; }
  else if(F&&F.crank>0){ if(D.hot) st='DANDO PARTIDA…'; else { pr=Math.min(0.99,F.crank/2.6); st='LIGAÇÃO DIRETA'; } }
  else st=D.hot?'<b class="k">W</b> LIGA O MOTOR':'SEGURE <b class="k">W</b> PARA A LIGAÇÃO DIRETA';
  svK6Set('.svk-st','cls','svk-st'+(st?' on':'')+(stc?' '+stc:'')+(pr>=0?' pr':'')); svK6Set('.svk-stt','html',st+(pr>=0?` <em>${Math.round(pr*100)}%</em>`:'')); svK6Set('.svk-stb b','width',(Math.max(0,pr)*100).toFixed(0)+'%');
  /* teclas */
  const K=(k,t)=>`<span><b class="k">${k}</b>${t}</span>`;
  svK6Set('.svk-keys','html',pas?K('E','SAIR')+K('MOUSE','OLHAR'):K('W','ACELERAR')+K('S','FREAR / RÉ')+K('A D','VIRAR')+K('ESPAÇO','FREIO DE MÃO')+K('H','BUZINA')+K('L','FARÓIS')+K('C','CÂMERA')+K('E','SAIR'));
  svK6Set('.svk-keys','opacity',G.t-SVK6.tIn<7?'1':''); }

/* ---------------- troca as funções do A5/AX/B2 ---------------- */
svCarHud=function(on){ if(!on){ if(SVK6.mode==='drv') svK6Remove(); return; } SVK6.mode='drv'; svK6Build(); svCarHudDraw(); };
svCarHudDraw=function(){ const D=SVCAR.drive; if(!D||SVK6.mode!=='drv') return; try{ svK6Panel(D,false); }catch(e){ console.warn('[Bunker] painel do carro',e); } };
svC2HudDraw=function(){ const D=SVC2.pas; try{ const o=document.getElementById('svc2hud'); if(o) o.remove(); SVC2.hud=null; }catch(e){}
  if(!D){ if(SVK6.mode==='pas') svK6Remove(); return; } if(SVK6.mode!=='pas'){ svK6Remove(); SVK6.mode='pas'; } svK6Build(); try{ svK6Panel(D,true); }catch(e){ console.warn('[Bunker] painel do passageiro',e); } };

v9On('frame',dt=>{ const D=svK6Car(); if(!D){ if(SVK6.el) svK6Remove(); return; } if(!SVK6.el) return; try{ svK6Dial(D,Math.min(dt||0.016,0.1)); }catch(e){} });
v9On('always',()=>{ const on=!!svK6Car(); if(on!==SVK6.bodyOn){ SVK6.bodyOn=on; document.body.classList.toggle('svk-in',on); } });

v9Css(`
#svkhud{position:fixed;right:26px;bottom:22px;z-index:13;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;gap:7px;font-family:"Rajdhani","Barlow Condensed","Arial Narrow",system-ui,sans-serif;color:#eef3f1;--ac:#62d2c6;--hc:#e9f4f1;--dim:rgba(233,244,241,.55);--bg:rgba(10,13,14,.55);translate:var(--svx-x,0) var(--svx-y,0)}
#svkhud.in{animation:svkIn .42s cubic-bezier(.2,1.1,.4,1)}@keyframes svkIn{from{opacity:0;transform:translateY(18px) scale(.97)}}
#svkhud svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#svkhud .svk-main{display:flex;align-items:flex-end;gap:10px}
#svkhud .svk-dial{width:216px;height:216px;border-radius:50%;box-shadow:0 10px 30px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.4)}#svkhud .svk-dial canvas{width:216px;height:216px;display:block}
#svkhud .svk-side{width:262px;padding:8px 11px 10px 12px;background:linear-gradient(270deg,rgba(10,13,14,.66),rgba(10,13,14,.3) 85%,rgba(10,13,14,.12));border-right:2px solid var(--ac);box-sizing:border-box}
#svkhud .svk-side.low{border-right-color:#ff5a46}#svkhud .svk-side.fire{animation:svkFire .5s infinite alternate}@keyframes svkFire{to{box-shadow:inset 0 0 26px rgba(255,90,40,.35)}}
#svkhud .svk-nm{display:flex;align-items:center;gap:7px;font-weight:700;font-size:14px;line-height:1;letter-spacing:.16em;text-transform:uppercase;margin-bottom:8px;white-space:nowrap}
#svkhud .svk-nm>i{width:7px;height:7px;border-radius:50%;background:var(--ac);box-shadow:0 0 6px var(--ac);flex:none}#svkhud .svk-nm small{margin-left:auto;font-weight:600;font-size:10px;line-height:1;letter-spacing:.1em;color:#9fd0ff;overflow:hidden;text-overflow:ellipsis}
#svkhud .svk-hrow{display:flex;gap:11px;align-items:stretch}
#svkhud .svk-car{width:52px;height:96px;flex:none;stroke:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
#svkhud .svk-car *{transition:fill .35s}#svkhud .svk-car .out{fill:none;stroke:rgba(233,244,241,.55);stroke-width:1.2}
#svkhud .svk-car .roof{opacity:.35}#svkhud .svk-car .eng{opacity:.9}
#svkhud .svk-hcol{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
#svkhud .svk-lb{display:flex;align-items:center;gap:5px;font-weight:600;font-size:11px;line-height:1;letter-spacing:.14em;color:var(--dim)}#svkhud .svk-lb svg{width:13px;height:13px}
#svkhud .svk-lb b{margin-left:auto;font-weight:700;font-size:16px;line-height:1;letter-spacing:.04em;color:var(--hc);font-variant-numeric:tabular-nums}
#svkhud .svk-hp{position:relative;height:8px;background:rgba(255,255,255,.1);overflow:hidden}
#svkhud .svk-hp i{position:absolute;left:0;top:0;bottom:0}#svkhud .svk-hp .g{background:rgba(255,255,255,.7);transition:width .5s ease .35s}
#svkhud .svk-hp .f{background:linear-gradient(90deg,#cfe9e4,var(--hc));box-shadow:0 0 8px rgba(200,240,232,.35);transition:width .2s}
#svkhud .svk-hp .s{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),rgba(8,10,11,.85) calc(10% - 2px) 10%)}
#svkhud .low .svk-hp .f{background:linear-gradient(90deg,#b8241a,#ff5a46);animation:svkBlink .9s infinite}
#svkhud .svk-dm{display:flex;flex-wrap:wrap;gap:3px;min-height:4px}#svkhud .svk-dm span{display:flex;align-items:center;gap:3px;padding:2px 5px;font-weight:700;font-size:9px;line-height:1;letter-spacing:.12em;color:#f0a060;border:1px solid rgba(240,160,96,.35);background:rgba(240,160,96,.08)}#svkhud .svk-dm svg{width:10px;height:10px}
#svkhud .svk-gl{margin-top:3px}#svkhud .svk-gl.lo{color:#f0a060;animation:svkBlink 1.1s infinite}
#svkhud .svk-fu{position:relative;height:12px;background:rgba(255,255,255,.08);border:1px solid rgba(233,244,241,.16);box-sizing:border-box}
#svkhud .svk-fu .f{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#c88a30,#f0c060);transition:width .3s}
#svkhud .svk-fu.lo .f{background:linear-gradient(90deg,#b8241a,#f0a060)}
#svkhud .svk-fu span{position:absolute;inset:0;display:flex;justify-content:space-between;align-items:center;padding:0 3px;font-weight:700;font-size:9px;line-height:1;color:rgba(13,17,18,.75);mix-blend-mode:normal}
#svkhud .svk-fu span em{font-style:normal;text-shadow:0 0 2px rgba(255,255,255,.3)}
#svkhud .svk-fu::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 1px),rgba(8,10,11,.55) calc(25% - 1px) 25%)}
#svkhud .svk-mini{display:flex;gap:6px;margin-top:4px}
#svkhud .svk-m{flex:1;display:flex;align-items:center;gap:3px;min-width:0;color:var(--dim)}#svkhud .svk-m svg{width:12px;height:12px;flex:none}
#svkhud .svk-m u{position:relative;flex:1;height:3px;background:rgba(255,255,255,.1);text-decoration:none}#svkhud .svk-m u b{position:absolute;left:0;top:0;bottom:0;background:#d8e4e0;transition:width .3s}
#svkhud .svk-tp u i{position:absolute;left:66%;top:-2px;bottom:-2px;width:1px;background:rgba(255,90,70,.6)}
#svkhud .svk-m em{font-weight:700;font-size:10px;line-height:1;font-style:normal;color:var(--hc);font-variant-numeric:tabular-nums}
#svkhud .svk-m.lo{color:#f0a060}#svkhud .svk-m.lo u b{background:#f0a060}#svkhud .svk-m.bad{color:#ff5a46;animation:svkBlink 1s infinite}#svkhud .svk-m.bad u b{background:#ff5a46}
#svkhud .svk-warn{display:flex;gap:5px;min-height:24px;margin-right:6px}
#svkhud .svk-warn span{width:24px;height:24px;display:flex;align-items:center;justify-content:center;background:var(--bg);border:1px solid rgba(233,244,241,.14);animation:svkWIn .25s ease-out}
#svkhud .svk-warn svg{width:16px;height:16px}#svkhud .svk-warn .ok{color:#7ae08a;border-color:rgba(122,224,138,.35)}
#svkhud .svk-warn .lo{color:#f0b040;border-color:rgba(240,176,64,.45)}#svkhud .svk-warn .bad{color:#ff5a46;border-color:rgba(255,90,70,.5);box-shadow:0 0 8px rgba(255,90,70,.35);animation:svkWIn .25s ease-out,svkBlink 1s .25s infinite}
@keyframes svkWIn{from{opacity:0;transform:scale(.6)}}@keyframes svkBlink{50%{opacity:.45}}
#svkhud .svk-st{display:none;align-items:center;gap:8px;padding:5px 10px;background:var(--bg);border:1px solid rgba(233,244,241,.16);font-weight:700;font-size:12px;line-height:1;letter-spacing:.16em;color:#f0d890}
#svkhud .svk-st.on{display:flex;animation:svhIn .3s ease-out}#svkhud .svk-st.bad{color:#ff5a46;border-color:rgba(255,90,70,.5);animation:svkBlink .8s infinite}
#svkhud .svk-st em{font-style:normal;color:var(--hc);font-variant-numeric:tabular-nums}
#svkhud .svk-stb{display:none;width:90px;height:4px;background:rgba(255,255,255,.12)}#svkhud .svk-st.pr .svk-stb{display:block}#svkhud .svk-stb b{display:block;height:100%;background:#f0d890;transition:width .12s}
#svkhud .k{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;background:rgba(233,244,241,.92);color:#0d1112;font-weight:800;font-size:10px;line-height:1;border-radius:2px;letter-spacing:.04em;margin:0 2px}
#svkhud .svk-co{font-weight:700;font-size:11px;line-height:1;letter-spacing:.12em;color:#9fd0ff;min-height:0}#svkhud .svk-co:empty{display:none}
#svkhud .svk-keys{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px 10px;max-width:490px;font-weight:600;font-size:10px;line-height:1;letter-spacing:.12em;color:var(--dim);opacity:.38;transition:opacity 1.2s}
#svkhud .svk-keys span{display:flex;align-items:center;gap:3px}
/* enquanto está no carro, some o que é da arma e da mira */
body.svk-in #svh .svh-r,body.svk-in #br,body.svk-in #wname,body.svk-in #ammo,body.svk-in #bl,body.svk-in #svhint,body.svk-in #cross,body.svk-in #sv-xpf,body.svk-in #sv-xpb,body.svk-in #svcarhud,body.svk-in #svc2hud{display:none!important}
body.svk-in #toasts{bottom:calc(330px + env(safe-area-inset-bottom,0px))}
@media (max-width:900px){#svkhud{transform:scale(.82);transform-origin:right bottom}}
@media (max-width:640px){#svkhud{transform:scale(.66);transform-origin:right bottom}#svkhud .svk-keys{display:none}}
@media (max-height:620px){#svkhud{transform:scale(.74);transform-origin:right bottom}}`);

/* ---------------- console ---------------- */
CMDS.sv_painel={d:'sv_painel · estado do painel do carro (saúde, lados amassados, mãos escondidas)',f:()=>{ const D=svK6Car(); if(!D){ cprint('Entre num carro primeiro.','err'); return; } const z=svK6Zones(D), w=svK6Wheels(D);
  cprint(`${D.V.n} · saúde ${Math.round(svK6Health(D)*100)}% · motor ${Math.round(D.eng*100)}% · lataria F${Math.round(z.f*100)} T${Math.round(z.b*100)} E${Math.round(z.l*100)} D${Math.round(z.r*100)} · rodas ${w.map(v=>Math.round(v*100)).join('/')} · mãos escondidas: ${CINEMA.noVm?'sim':'NÃO'} (base ${SVK6.base})`); }};
