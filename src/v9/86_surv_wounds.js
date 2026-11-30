/* ================= v9 · SOBREVIVÊNCIA · ETAPA 4: FERIMENTOS, INFECÇÃO E ARMAS BRANCAS =================
   · golpe de zumbi pode virar ferimento: arranhão (sangra devagar) ou mordida (sangra muito e pode infectar)
   · sangramento tira vida até ser tratado: bandagem fecha um ferimento, kit fecha todos
   · infecção (só pela mordida): sobe aos poucos; febre embaça a tela e cansa; chegando a 100, mata. Antibiótico cura
   · armas brancas achadas na cidade (taco, pé de cabra, facão, machado): ficam no lugar da faca, batem mais forte e mais longe,
     e gastam a cada golpe acertado até quebrar (aí volta a faca)
   · ataque furtivo: golpe corpo a corpo num zumbi que ainda não viu você dá dano triplo
   · o desenho na mão ainda é o da faca (o modelo de cada arma branca fica para depois); o nome e o desgaste aparecem no HUD */
const SVW={wounds:[],inf:0,infected:false,bleedFx:0,cause:'',el:null,warned:{}};
// arranhão sangra 0,35/s; mordida 0,8/s
const SVWK={arr:{n:'Arranhão',bleed:0.35},mor:{n:'Mordida',bleed:0.8}};
// armas brancas: dano (× faca), alcance extra (m), golpes até quebrar
const SVMEL={
  taco:{n:'Taco de beisebol',kg:1.0,dmg:1.6,reach:0.45,dur:60,d:'Bate forte e alcança mais que a faca.'},
  pe_de_cabra:{n:'Pé de cabra',kg:1.6,dmg:2.0,reach:0.3,dur:110,d:'Pesado e quase não gasta.'},
  facao:{n:'Facão',kg:0.7,dmg:2.2,reach:0.25,dur:70,d:'Corta fundo.'},
  machado:{n:'Machado de incêndio',kg:2.4,dmg:3.0,reach:0.4,dur:45,d:'Derruba quase qualquer zumbi num golpe; gasta rápido.'}
};
for(const k in SVMEL){ const M=SVMEL[k]; SVIT[k]={n:M.n,cat:'melee',kg:M.kg,d:`${M.d} Dano ×${String(M.dmg).replace('.',',')}, aguenta ${M.dur} golpes.`,use:{t:0.5,v:'Empunhando',f:()=>{}}}; }
SVIT.antibiotico={n:'Antibiótico',cat:'med',kg:0.03,d:'Cura a infecção.',use:{t:1.4,v:'Tomando',f:()=>svCureInf()}};
SVIT.bandagem.d='Fecha um ferimento e dá +20 de vida.'; SVIT.bandagem.use.f=()=>{ svHeal(20); svCloseWound(1); };
SVIT.kit.d='Fecha todos os ferimentos e dá +60 de vida.'; SVIT.kit.use.f=()=>{ svHeal(60); svCloseWound(99); };
SVCATC.melee=['#d0a070','⚒']; try{ SVVERB.melee='empunhar'; }catch(e){}
// onde achar
{ const add=(t,e)=>{ if(SVLT[t]) SVLT[t].L.push(e); };
  add('guarda_roupa',['taco',0.5]); add('armario_esc',['taco',0.8]); add('prateleira',['taco',0.25]);
  add('armario_bomb',['machado',2.2]); add('caixote',['machado',0.3]); add('caixote',['pe_de_cabra',0.8]);
  add('bancada',['pe_de_cabra',1.6]); add('caixa_ferr',['pe_de_cabra',1.2]); add('porta_malas',['pe_de_cabra',0.6]); add('porta_malas',['taco',0.3]);
  add('vitrine',['facao',1.2]); add('armario_mil',['facao',1]); add('caixa_mil',['facao',0.4]);
  add('armario_med',['antibiotico',0.9]); add('prateleira_farm',['antibiotico',1.1]); add('armario_bomb',['antibiotico',0.3]); add('armario_mil',['antibiotico',0.4]); }
// armas brancas não empilham (cada uma tem o próprio desgaste)
{ const si=svStackIn; svStackIn=function(list,it){ if(SVMEL[it.id]){ if(it.dur==null) it.dur=SVMEL[it.id].dur; for(let k=1;k<(it.q||1);k++) list.push({id:it.id,q:1,dur:SVMEL[it.id].dur}); it.q=1; list.push(it); return it; } return si.apply(this,arguments); }; }

/* ---------------- arma branca na mão ---------------- */
// empunhar: o item sai da mochila e a arma branca de antes volta para ela
{ const us=svUseStart; svUseStart=function(it){ if(it&&SVMEL[it.id]){ svMeleeEquip(it); return; } return us.apply(this,arguments); }; }
function svMeleeEquip(it){ const i=SVB.items.indexOf(it); if(i<0) return; SVB.items.splice(i,1); if(SVB.melee) SVB.items.push(SVB.melee); SVB.melee=it;
  if(it.dur==null) it.dur=SVMEL[it.id].dur; try{ Snd.kdraw&&Snd.kdraw(); }catch(e){ try{ Snd.place(); }catch(_){} } try{ hudAmmo(); }catch(e){} if(SVI.open) svInvDraw(); }
function svMeleeStow(){ if(!SVB.melee) return; const it=SVB.melee; SVB.melee=null; if(svFits(it)<1){ svPileAt(P.pos.x,P.pos.z).items.push(it); toast('A mochila está cheia: ficou no chão.'); } else SVB.items.push(it); try{ hudAmmo(); }catch(e){} }
function svMel(){ return CUR==='surv'&&SVB.melee?SVMEL[SVB.melee.id]:null; }
{ const kd=knifeDamage; knifeDamage=function(heavy,z){ let d=kd.apply(this,arguments); if(CUR!=='surv') return d; const M=svMel(); if(M) d*=M.dmg;
    if(z&&z.svIdle&&!z.dead){ d*=3; z._svSneak=1; } return d; }; }
{ const ks=knifeStrike; knifeStrike=function(heavy,range,cone){ const M=svMel(); const r=ks.call(this,heavy,range+(M?M.reach:0),cone);
    if(r&&M&&SVB.melee){ SVB.melee.dur-=heavy?2:1; if(SVB.melee.dur<=0){ const n=SVMEL[SVB.melee.id].n; SVB.melee=null; banner(n+' quebrou','Voltou para a faca','red'); try{ Snd.sample('wood_break',{vol:0.9})||Snd.deny(); }catch(e){} } try{ hudAmmo(); }catch(e){} }
    if(r&&CUR==='surv') for(const z of zombies) if(z._svSneak){ z._svSneak=0; if(z.dead) try{ popPoints('furtivo',true); }catch(e){} }
    return r; }; }
{ const ha=hudAmmo; hudAmmo=function(){ const r=ha.apply(this,arguments); if(CUR==='surv'&&Wp.knifeOut&&SVB.melee){ const M=SVMEL[SVB.melee.id], el=$('#wname'); if(el){ el.textContent=M.n+' · '+Math.max(0,Math.round(SVB.melee.dur/M.dur*100))+'%'; el.style.color='#d0a070'; } } return r; }; }
// painel: linha da arma branca em "NA MÃO" (clique guarda na mochila)
{ const dr=svInvDraw; svInvDraw=function(){ const r=dr.apply(this,arguments); const el=SVI.el; if(!el) return r; const secs=el.querySelectorAll('.sv-sec'); const at=secs[1]; if(!at) return r;
    const row=document.createElement('div'); row.className='sv-it sv-hand';
    if(SVB.melee){ const M=SVMEL[SVB.melee.id]; row.innerHTML=`<span class="sv-g" style="color:${SVCATC.melee[0]}">${SVCATC.melee[1]}</span><span class="sv-nm">${M.n}</span><span class="sv-q">${Math.max(0,Math.round(SVB.melee.dur/M.dur*100))}%</span><span class="sv-w">faca</span>`;
      row.onmouseenter=()=>{ SVI.hover={w:'m',i:0,it:SVB.melee}; const f=el.querySelector('.sv-ft'); if(f) f.innerHTML=`<b>${M.n}</b> · ${SVIT[SVB.melee.id].d}<br><span style="color:#8a7e6a">fica no lugar da faca (F/V) · clique: guardar na mochila</span>`; };
      row.onmousedown=e=>{ e.preventDefault(); e.stopPropagation(); svMeleeStow(); svInvDraw(); }; }
    else row.innerHTML=`<span class="sv-g" style="color:#8a7e6a">${SVCATC.melee[1]}</span><span class="sv-nm" style="color:#8a7e6a">Faca (sem arma branca)</span><span class="sv-q"></span><span class="sv-w"></span>`;
    at.parentNode.insertBefore(row,at); return r; }; }

/* ---------------- ferimentos ---------------- */
{ const hp0=hurtPlayer; hurtPlayer=function(amt,z){ const before=P.hp; const r=hp0.apply(this,arguments);
    if(CUR==='surv'&&z&&z.pos&&P.hp<before&&P.hp>0&&!P.down){ const x=Math.random(); const kind=x<0.08?'mor':x<0.3?'arr':null;   // 8% mordida, 22% arranhão
      if(kind){ SVW.wounds.push(kind); const W=SVWK[kind]; banner(kind==='mor'?'Você foi mordido':'Arranhão',kind==='mor'?'Sangrando muito · use uma bandagem':'Sangrando · use uma bandagem','red');
        if(kind==='mor'&&!SVW.infected&&Math.random()<0.3){ SVW.infected=true; SVW.inf=Math.max(SVW.inf,1); }
        svWoundHud(); } }
    return r; }; }
function svCloseWound(n){ if(!SVW.wounds.length) return; SVW.wounds.sort((a,b)=>(b==='mor')-(a==='mor')); SVW.wounds.splice(0,n); svWoundHud(); }
function svCureInf(){ if(!SVW.infected&&SVW.inf<=0){ toast('Você não está infectado.'); return; } SVW.infected=false; SVW.inf=0; SVW.warned={}; banner('A febre baixou','A infecção foi curada',''); svWoundHud(); }
function svBleed(){ return SVW.wounds.reduce((s,k)=>s+SVWK[k].bleed,0); }
v9Css(`#svwound{position:fixed;left:50%;bottom:58px;transform:translateX(calc(-50% - 230px));z-index:12;pointer-events:none;font:11px "Special Elite",monospace;display:flex;gap:10px;letter-spacing:.06em}
#svwound .bl{color:#ff5a46;animation:svblink 1.2s infinite}#svwound .in{color:#9ad05a}#svfever{position:fixed;inset:0;pointer-events:none;z-index:9;opacity:0;transition:opacity 1.5s;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 40%,rgba(70,90,20,.55) 100%);backdrop-filter:blur(0px)}`);
function svWoundHud(){ const on=CUR==='surv'&&(G.state==='playing'||G.state==='paused');
  if(!SVW.el){ if(!on) return; SVW.el=v9El('div',''); SVW.el.id='svwound'; document.body.appendChild(SVW.el); SVW.fv=v9El('div',''); SVW.fv.id='svfever'; document.body.appendChild(SVW.fv); }
  SVW.el.style.display=on?'':'none'; if(!on){ SVW.fv.style.opacity=0; return; }
  const a=SVW.wounds.filter(k=>k==='arr').length, m=SVW.wounds.filter(k=>k==='mor').length; let h='';
  if(a||m) h+=`<span class="bl">SANGRANDO${m?' · '+m+(m>1?' mordidas':' mordida'):''}${a?' · '+a+(a>1?' arranhões':' arranhão'):''}</span>`;
  if(SVW.infected&&SVW.inf>=15) h+=`<span class="in">INFECTADO ${Math.round(SVW.inf)}%</span>`;
  SVW.el.innerHTML=h; const fev=SVW.infected?clamp((SVW.inf-25)/60,0,1):0; SVW.fv.style.opacity=fev; SVW.fv.style.backdropFilter=`blur(${(fev*1.6).toFixed(2)}px)`; }
function svWoundsReset(){ SVW.wounds=[]; SVW.inf=0; SVW.infected=false; SVW.warned={}; SVW.cause=''; SVB.melee=null; svWoundHud(); }
{ const b0=svBegin; svBegin=function(){ svWoundsReset(); return b0.apply(this,arguments); }; }
// a infecção leva ~14 min do começo até matar; antibiótico cura em qualquer ponto
const SVINF_RATE=100/(14*60);
v9On('frame',dt=>{ if(CUR!=='surv'){ if(SVW.el) svWoundHud(); return; } if(G.state!=='playing'||P.down) return; dt=Math.min(dt||0.016,0.1);
  const b=svBleed(); if(b>0){ P.hp-=b*dt; P.lastHit=G.t; SVW.bleedFx-=dt; if(SVW.bleedFx<=0){ SVW.bleedFx=3.2; try{ v9Flash('#5a0000',0.18,0.9); }catch(e){} }
    if(P.hp<=0){ SVW.cause='sangrando'; P.hp=0.5; hurtPlayer(5); } }
  if(SVW.infected&&!CHEAT.god){ SVW.inf=Math.min(100,SVW.inf+SVINF_RATE*dt);
    for(const [lv,t,s] of [[15,'Você está com febre','A mordida infeccionou · procure antibiótico (hospital, farmácia)'],[60,'A febre piorou','Está ficando difícil enxergar'],[85,'Você está morrendo','Só um antibiótico salva agora']])
      if(SVW.inf>=lv&&!SVW.warned[lv]){ SVW.warned[lv]=1; banner(t,s,'red'); }
    if(SVW.inf>=60){ P.hp=Math.min(P.hp,P.maxHp*(1-(SVW.inf-60)/50)); }   // a febre alta derruba o teto da vida
    try{ SVN.sede=Math.max(0,SVN.sede-dt*SVNR.sede*0.8*(SVW.inf/100)); }catch(e){}   // febre dá sede
    if(SVW.inf>=100){ SVW.cause='a infecção'; P.hp=0.5; hurtPlayer(5); } }
  SVW.hudT=(SVW.hudT||0)-dt; if(SVW.hudT<=0){ SVW.hudT=0.5; svWoundHud(); } });
v9On('always',()=>{ const on=CUR==='surv'&&(G.state==='playing'||G.state==='paused'); if(SVW.el&&!on&&SVW.el.style.display!=='none'){ SVW.el.style.display='none'; SVW.fv.style.opacity=0; } });
// causa da morte na tela final
{ const go=gameOver; gameOver=function(){ const surv=CUR==='surv'; const cause=SVW.cause||(surv&&typeof SVN!=='undefined'&&(SVN.fome<=0||SVN.sede<=0)?(SVN.sede<=0?'de sede':'de fome'):''); const r=go.apply(this,arguments);
    if(surv){ try{ svWoundHud(); }catch(e){} if(cause){ const t0=Date.now(), iv=setInterval(()=>{ const el=$('#overtitle'); if(el&&/campanha acabou/.test(el.textContent)&&!/Morreu /.test(el.textContent)){ el.innerHTML=el.innerHTML.replace('Você morreu.','Você morreu '+(cause==='sangrando'?'sangrando':cause==='a infecção'?'da infecção':cause)+'.'); clearInterval(iv); } if(Date.now()-t0>10000) clearInterval(iv); },150); } }
    return r; }; }
CMDS.sv_ferir={cheat:1,d:'sv_ferir <arr|mor|inf> · arranhão, mordida ou infecção (teste)',f:a=>{ const k=String(a[0]||'arr'); if(k==='inf'){ SVW.infected=true; SVW.inf=Math.max(SVW.inf,+a[1]||20); } else if(SVWK[k]) SVW.wounds.push(k); svWoundHud(); cprint('ferimentos: '+SVW.wounds.join(', ')+' · infecção '+Math.round(SVW.inf)); }};
