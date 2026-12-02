/* ================= v9 · AK · ÁRVORE DE HABILIDADES (estilo Arc Raiders) =================
   · três galhos: CONDICIONAMENTO (verde, corpo e briga), MOBILIDADE (amarelo, correr, fôlego, silêncio) e SOBREVIVÊNCIA
     (vermelho, revistar, fome/sede, fabricar). 12 habilidades em cada, várias com níveis (1/3), 79 pontos no total
   · cada habilidade precisa de uma vizinha de baixo aprendida; as fileiras de cima pedem pontos gastos no galho (4, 8 e 14)
   · pontos: experiência (abates, golpe furtivo, revistar móveis, fabricar, desmontar, derrubar árvores, descobrir lugares
     importantes, sobreviver um dia) sobe de nível e cada nível dá 1 ponto; missões dão 1 ponto (a última de cada rádio dá 2);
     o item "Manual de sobrevivência" (raro em mesas, arquivos, escolas, quartéis) dá 1 ponto ao ler
   · tela: tecla U ou aba HABILIDADES; arrastar move, roda dá zoom, clique aprende, botão direito desfaz o que foi gasto
     nesta abertura. O fundo e a árvore se mexem um pouco com o mouse
   · revelar itens nos móveis demora mais (1 a 3 s; o raro demora mais) com anel de progresso e barulho de mexer
   · tudo vai no salvar (d.skl). Console: sv_xp <n>, sv_pontos <n>, sv_hab [reset] */
const SVSK={open:false,el:null,xp:0,lv:0,pts:0,sk:{},seen:null,day:-1,sw:-1,sess:{},view:null,hov:null,drag:null,mx:0,my:0,feed:[],feedEl:null,fT:0,t0:0};
const SKBR={c:{n:'CONDICIONAMENTO',c:'#5fc16a',d:'Corpo, briga e resistência'},m:{n:'MOBILIDADE',c:'#f0c23a',d:'Correr, fôlego e silêncio'},s:{n:'SOBREVIVÊNCIA',c:'#e8553e',d:'Revistar, comer, fabricar'}};
const SKGATE=[0,0,0,4,8,14];
/* posições dentro do galho (x 0–500, fileira 0–5) e quem libera (qualquer um dos pais) */
const SKSLOT=[[250,0,[]],[150,1,[0]],[350,1,[0]],[95,2,[1]],[250,2,[1,2]],[405,2,[2]],[95,3,[3]],[250,3,[4]],[405,3,[5]],[165,4,[6,7]],[335,4,[7,8]],[250,5,[9,10]]];
const SKI={
  shield:'M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z M9 12l2 2 4-4',
  fist:'M7 12V8.5a1.5 1.5 0 013 0V11 M10 10V7a1.5 1.5 0 013 0v3.5 M13 10.5V8a1.5 1.5 0 013 0v3 M16 11v-1a1.5 1.5 0 013 0v4c0 4-3 7-7 7s-6-3-6-6v-2.5a1.5 1.5 0 013 0',
  drop:'M12 3c3 4 6 7.5 6 11a6 6 0 01-12 0c0-3.5 3-7 6-11z M12 11v6 M9 14h6',
  hammer:'M4 20l9.5-9.5 M11 6.5l4-3.5 6 6-3.5 4z',
  wrench:'M14.5 5.5a4 4 0 00-5 5L4 16v4h4l5.5-5.5a4 4 0 005-5l-2.5 2.5-2.5-.5-.5-2.5z',
  virus:'M12 8a4 4 0 110 8 4 4 0 010-8z M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1',
  boot:'M8 3h5v8l5.5 2.8c1.5.8 2.5 2 2.5 3.2v2H5.5L5 15z M5 19h16 M8 7h5',
  bolt:'M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z M12.8 7.5l-2.3 4h3l-2.3 4',
  heart:'M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z M12 9v6 M9 12h6',
  knife:'M4 20l3-3 M7 17l9.5-9.5L21 3l-1.2 4.8L10 17.5z M5.5 14.5l4 4',
  bowl:'M3.5 11h17a8.5 8.5 0 01-17 0z M9 7.5c0-2 2-2 2-4 M14 7.5c0-2 2-2 2-4',
  lungs:'M12 3v9 M12 12c-1 1-3 1.2-3 1.2 M12 12c1 1 3 1.2 3 1.2 M9 7c-3 0-5 4.5-5 8.5 0 3 1 4.5 3 4.5s2-2 2-4z M15 7c3 0 5 4.5 5 8.5 0 3-1 4.5-3 4.5s-2-2-2-4z',
  run:'M14 3.5a1.6 1.6 0 110 3.2 1.6 1.6 0 010-3.2z M7.5 21l3.2-6 3 2.2V22 M10.7 15l1.3-5.5 3.7 3 3.3-.8 M12 9.5l-4 1-2.2 3',
  wind:'M3 8h11a3 3 0 10-3-3 M3 12h15a3 3 0 11-3 3 M3 16h8',
  steps:'M8 3c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5z M6 15h4v1.5a2 2 0 01-4 0z M16 7c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5z M14 19h4v.5a2 2 0 01-4 0z',
  clock:'M12 8.5v4.5l3 2 M9.5 2h5 M12 5a8 8 0 110 16 8 8 0 010-16z',
  flash:'M13 2L4.5 13.5h6.5l-1 8.5L18.5 10.5H12z',
  ear:'M8 9.5a4 4 0 118 0c0 3-3 4-3 7a3 3 0 01-5.2 2 M3 3l18 18',
  pack:'M8.5 6V5a3.5 3.5 0 017 0v1 M5 9a3 3 0 013-3h8a3 3 0 013 3v10a2 2 0 01-2 2H7a2 2 0 01-2-2z M9 13h6v4H9z',
  slide:'M15.5 4.5a1.6 1.6 0 110 3.2 1.6 1.6 0 010-3.2z M3 19.5h18 M5.5 17l5.5-3.2 4 1 4-4 M11 13.8l1.2-4.3',
  eye:'M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z M12 9a3 3 0 110 6 3 3 0 010-6z M4 4l16 16',
  battery:'M3 8h15v8H3z M18 10.5h2.5v3H18 M5.5 10.5h3v3h-3 M10 10.5h3v3h-3',
  kick:'M7 3h5v8l5.5 2.8c1.5.8 2.5 2 2.5 3.2v2H4.5L4 15z M1 9h3 M1 13h2.5 M4 19h16',
  ghost:'M6 20.5V10a6 6 0 0112 0v10.5l-2-2-2 2-2-2-2 2-2-2z M10 10.5h.01 M14 10.5h.01',
  lens:'M10 4a6 6 0 110 12 6 6 0 010-12z M14.5 14.5L20 20',
  fork:'M7 3v8 M5 3v5a2 2 0 004 0V3 M7 11v10 M16.5 3c-2 1-3 4-3 7h3v11',
  box:'M3 8l9-4 9 4-9 4z M3 8v8.5l9 4 9-4V8 M12 12v8.5',
  water:'M12 3c3 4 6 7.5 6 11a6 6 0 01-12 0c0-3.5 3-7 6-11z M9 14a3 3 0 003 3',
  med:'M4 7h16v13H4z M9 7V4h6v3 M12 10.5v6.5 M8.8 13.7h6.4',
  lock:'M6 11h12v10H6z M8 11V7a4 4 0 018 0 M12 14.5v3',
  gear:'M12 9a3 3 0 110 6 3 3 0 010-6z M12 2v3 M12 19v3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M2 12h3 M19 12h3 M4.9 19.1L7 17 M17 7l2.1-2.1',
  moon:'M20 14.5A8 8 0 119.5 4 6.5 6.5 0 0020 14.5z M15 3.5h3l-3 3h3',
  axe:'M4 20l9-9 M13.5 4c3.5 0 6.5 3 6.5 6.5l-3.3 1-4.2-4.2z',
  book:'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z M4 19V5 M8 7h7 M8 10h5',
  cycle:'M7 19H4l3-5.2 M17 19h3l-3-5.2 M12 4l-2.2 4h4.4z M9.8 8L6.6 13.6 M14.2 8l3.2 5.6 M8 19h8',
  star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'
};
/* id, galho, posição, nome, níveis, ícone, texto (r = nível), efeito por nível (texto curto) */
const SKL=[
  ['c_res','c',0,'Corpo Resistente',3,'shield','Toma menos dano de tudo.',r=>`-${r*5}% de dano recebido`],
  ['c_soco','c',1,'Punhos Pesados',3,'fist','Socos batem mais forte.',r=>`+${r*15}% de dano do soco`],
  ['c_coag','c',2,'Coagulação',2,'drop','Feridas sangram mais devagar.',r=>`-${r*20}% de sangramento`],
  ['c_golpe','c',3,'Golpe Firme',3,'hammer','Armas brancas causam mais dano.',r=>`+${r*10}% de dano corpo a corpo`],
  ['c_braco','c',4,'Braço Forte',2,'wrench','Sua arma branca gasta menos a cada golpe.',r=>`${r*25}% de chance de não gastar`],
  ['c_imune','c',5,'Sistema Imune',3,'virus','Mordidas infectam menos.',r=>`-${r*12}% de chance de infecção`],
  ['c_chute','c',6,'Chute Forte',2,'boot','O chute do Sargento derruba mais.',r=>`+${r*20}% de dano do chute`],
  ['c_furt','c',7,'Golpe Furtivo',2,'knife','Ataques em zumbis distraídos fazem mais estrago.',r=>`+${r*25}% de dano furtivo`],
  ['c_recup','c',8,'Recuperação',2,'heart','Bem alimentado, a vida volta mais rápido.',r=>`+${r*35}% de regeneração`],
  ['c_adren','c',9,'Adrenalina',1,'bolt','Levar um golpe dá um tranco de velocidade.',()=>'+15% de velocidade por 4 s depois de ferido'],
  ['c_estom','c',10,'Estômago de Ferro',2,'bowl','Água suja e comida estragada fazem menos mal.',r=>`${r*30}% de chance de não passar mal`],
  ['c_fol','c',11,'Segundo Fôlego',1,'lungs','Uma vez por dia, o golpe que mataria deixa você de pé.',()=>'fica com 15 de vida, 1× por dia'],
  ['m_pern','m',0,'Pernas Treinadas',3,'run','Corre mais rápido.',r=>`+${r*3}% de velocidade correndo`],
  ['m_fol','m',1,'Fôlego',3,'wind','Correr cansa menos.',r=>`-${r*10}% de fôlego gasto correndo`],
  ['m_agach','m',2,'Passo Leve',3,'steps','Anda mais rápido agachado.',r=>`+${r*8}% de velocidade agachado`],
  ['m_resp','m',3,'Respiração',2,'clock','O fôlego volta mais rápido.',r=>`+${r*20}% de recuperação do fôlego`],
  ['m_reflexo','m',4,'Reflexos',2,'flash','Troca de arma mais rápido.',r=>`-${r*20}% no tempo de troca`],
  ['m_sil','m',5,'Pés Silenciosos',2,'ear','Zumbis ouvem sua corrida de mais perto.',r=>`-${r*20}% da distância que ouvem`],
  ['m_mula','m',6,'Mula de Carga',3,'pack','Carrega mais peso sem ficar lento.',r=>`+${r*3} kg de carga`],
  ['m_desl','m',7,'Deslize',2,'slide','Deslizar gasta menos fôlego.',r=>`-${r*35}% de fôlego no deslize`],
  ['m_sombra','m',8,'Sombra',2,'eye','Agachado, os zumbis enxergam menos você.',r=>`-${r*15}% da visão deles`],
  ['m_econ','m',9,'Corrida Econômica',2,'battery','Correr gasta menos fome e sede.',r=>`-${r*25}% do gasto extra correndo`],
  ['m_chute','m',10,'Chute Rápido',2,'kick','O chute recarrega antes.',r=>`-${r*20}% na recarga do chute`],
  ['m_fant','m',11,'Fantasma',1,'ghost','Os zumbis demoram para notar você.',()=>'-20% da visão e -25% da audição deles'],
  ['s_olho','s',0,'Olho Clínico',3,'lens','Revista os móveis mais rápido.',r=>`-${r*12}% no tempo de revelar`],
  ['s_meta','s',1,'Metabolismo',3,'fork','A fome demora mais.',r=>`-${r*8}% de fome`],
  ['s_cata','s',2,'Catador',3,'box','Acha mais coisa nos móveis.',r=>`${r*8}% de chance de 1 item a mais`],
  ['s_camelo','s',3,'Camelo',3,'water','A sede demora mais.',r=>`-${r*8}% de sede`],
  ['s_med','s',4,'Primeiros Socorros',2,'med','Curativos curam mais e mais rápido.',r=>`+${r*20}% de cura e -${r*15}% de tempo`],
  ['s_arromba','s',5,'Arrombador',2,'lock','A gazua trabalha mais rápido.',r=>`+${r*25}% de velocidade na fechadura`],
  ['s_maos','s',6,'Mãos Habilidosas',2,'gear','Fabrica mais rápido.',r=>`-${r*15}% no tempo de fabricar`],
  ['s_sono','s',7,'Sono Reparador',1,'moon','Dormir recupera tudo.',()=>'vida cheia e menos fome ao acordar'],
  ['s_lenha','s',8,'Lenhador',2,'axe','Derruba árvores com menos golpes.',r=>`+${r*25}% de dano em árvores`],
  ['s_aprend','s',9,'Aprendiz',2,'book','Ganha mais experiência.',r=>`+${r*10}% de experiência`],
  ['s_reap','s',10,'Reaproveitar',2,'cycle','Desmonta mais rápido e às vezes sobra peça.',r=>`-${r*20}% de tempo · ${r*15}% de peça extra`],
  ['s_sorte','s',11,'Sorte de Catador',1,'star','Coisas raras aparecem mais nos móveis.',()=>'25% de chance de um item raro a mais']
].map(([id,b,slot,n,max,ic,d,fx])=>({id,b,slot,n,max,ic,d,fx}));
const SKBY={}; for(const s of SKL) SKBY[s.id]=s;
function svSk(id){ return CUR==='surv'?(SVSK.sk[id]|0):0; }
function svSkSpent(b){ let n=0; for(const s of SKL) if(!b||s.b===b) n+=SVSK.sk[s.id]|0; return n; }
function svSkNeed(lv){ return 150+60*lv; }
function svSkPar(s){ return SKSLOT[s.slot][2].map(i=>SKL.find(q=>q.b===s.b&&q.slot===i)); }
function svSkWhy(s){ const r=SVSK.sk[s.id]|0; if(r>=s.max) return 'max'; const row=SKSLOT[s.slot][1], g=SKGATE[row];
  if(g&&svSkSpent(s.b)<g) return `Gaste ${g} pontos em ${SKBR[s.b].n.toLowerCase()} (${svSkSpent(s.b)}/${g})`;
  const par=svSkPar(s); if(par.length&&!par.some(p=>(SVSK.sk[p.id]|0)>0)) return 'Aprenda uma habilidade ligada embaixo';
  if(SVSK.pts<=0) return 'Sem pontos de habilidade'; return ''; }
function svSkAvail(s){ const w=svSkWhy(s); return !w; }
function svSkOpenable(s){ const w=svSkWhy(s); return !w||w==='Sem pontos de habilidade'; }

/* ---------------- experiência, níveis e pontos ---------------- */
function svSkXp(n,why){ if(CUR!=='surv'||!(n>0)) return; if(typeof SVSV!=='undefined'&&SVSV.busy) return;
  const dk=(typeof SVMW!=='undefined'&&typeof SVDF!=='undefined'&&SVDF[SVMW.diff])?SVDF[SVMW.diff].pts:1;
  n=Math.round(n*(1+0.1*svSk('s_aprend'))*Math.max(0.8,Math.min(2.4,dk))); SVSK.xp+=n; svSkFeed('+'+n+' XP',why);
  while(SVSK.xp>=svSkNeed(SVSK.lv)){ SVSK.xp-=svSkNeed(SVSK.lv); SVSK.lv++; SVSK.pts++; svSkLevelUp(); }
  if(SVSK.open) svSkDraw(); svSkHud(); }
function svSkGive(n,why){ if(CUR!=='surv'||!(n>0)) return; SVSK.pts+=n; svSkFeed('+'+n+(n>1?' PONTOS':' PONTO'),why,true);
  try{ banner(n>1?n+' pontos de habilidade':'Ponto de habilidade',why+' · U abre a árvore',''); }catch(e){} svSkChime(1); if(SVSK.open) svSkDraw(); svSkHud(); }
function svSkLevelUp(){ try{ banner('Nível '+(SVSK.lv+1),'+1 ponto de habilidade · U abre a árvore',''); }catch(e){} svSkChime(2); svSkFeed('NÍVEL '+(SVSK.lv+1),'+1 ponto de habilidade',true); }
function svSkChime(k){ try{ if(!Snd.ctx) return; const t=Snd.now, nd=Snd.out(0.55,0,0.18,null); const N=k===2?[523,659,784,1047]:k===1?[587,880,1175]:[740,988];
  N.forEach((f,i)=>{ Snd.oscTo(nd,{t:t+i*0.075,freq:f,dur:0.55-i*0.06,gain:0.07,type:'triangle',attack:0.006}); Snd.oscTo(nd,{t:t+i*0.075,freq:f*2.01,dur:0.3,gain:0.018,type:'sine',attack:0.004}); });
  Snd.burstTo(nd,{t,type:'highpass',freq:5200,dur:0.35,gain:0.05,attack:0.01}); }catch(e){} }
/* lista no canto: "+10 XP · Abate" (junta os iguais) */
v9Css(`#sv-xpf{position:fixed;right:22px;bottom:150px;z-index:14;display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none;font:12px "Special Elite",monospace}
#sv-xpf .sk-fl{display:flex;gap:8px;align-items:baseline;padding:3px 10px 3px 14px;background:linear-gradient(90deg,transparent,rgba(8,8,10,.62) 30%);color:#d8ccb2;animation:skFl .35s cubic-bezier(.2,1.4,.4,1);transition:opacity .6s,transform .6s}
#sv-xpf .sk-fl b{color:#f2d27a;font-weight:normal;letter-spacing:.06em}#sv-xpf .sk-fl.sk-big b{color:#fff2b8;text-shadow:0 0 8px rgba(255,210,100,.8)}#sv-xpf .sk-fl.sk-out{opacity:0;transform:translateX(16px)}
@keyframes skFl{from{opacity:0;transform:translateX(22px)}to{opacity:1;transform:none}}
#sv-xpb{position:fixed;right:22px;bottom:136px;z-index:14;width:180px;height:3px;background:rgba(0,0,0,.5);pointer-events:none;opacity:0;transition:opacity .5s}#sv-xpb i{display:block;height:100%;background:linear-gradient(90deg,#b8902e,#f2d27a);transition:width .4s}
#sv-xpb span{position:absolute;right:0;bottom:6px;font:10px "Special Elite",monospace;color:#c8b88a;letter-spacing:.12em;white-space:nowrap}`);
function svSkFeed(a,why,big){ const F=SVSK.feed, now=performance.now(); const L=F.find(q=>q.why===why&&!q.big&&!big&&now-q.t<1600&&q.el);
  if(L){ L.n+=parseInt(a.replace(/\D/g,''))||0; L.c++; L.t=now; L.el.innerHTML=`<b>+${L.n} XP</b><span>${why}${L.c>1?' ×'+L.c:''}</span>`; svSkXpbShow(); return; }
  let box=SVSK.feedEl; if(!box||!box.isConnected){ box=SVSK.feedEl=v9El('div',''); box.id='sv-xpf'; document.body.appendChild(box); }
  const el=document.createElement('div'); el.className='sk-fl'+(big?' sk-big':''); el.innerHTML=`<b>${a}</b><span>${why||''}</span>`; box.appendChild(el);
  F.push({why,big,n:parseInt(a.replace(/\D/g,''))||0,c:1,t:now,el}); while(F.length>5){ const o=F.shift(); if(o.el) o.el.remove(); } svSkXpbShow(); }
v9On('always',()=>{ const F=SVSK.feed, now=performance.now(); for(let i=F.length-1;i>=0;i--){ const q=F[i], life=q.big?5200:3200;
    if(now-q.t>life&&q.el&&!q.el.classList.contains('sk-out')) q.el.classList.add('sk-out'); if(now-q.t>life+700){ if(q.el) q.el.remove(); F.splice(i,1); } }
  if(SVSK.xbT&&now>SVSK.xbT){ SVSK.xbT=0; const b=document.getElementById('sv-xpb'); if(b) b.style.opacity=0; }
  if(CUR!=='surv'&&SVSK.feedEl){ SVSK.feedEl.remove(); SVSK.feedEl=null; SVSK.feed.length=0; } });
function svSkXpbShow(){ let b=document.getElementById('sv-xpb'); if(!b){ b=v9El('div','','<i></i><span></span>'); b.id='sv-xpb'; document.body.appendChild(b); }
  b.firstChild.style.width=(SVSK.xp/svSkNeed(SVSK.lv)*100).toFixed(1)+'%'; b.lastChild.textContent=`NÍVEL ${SVSK.lv+1} · ${SVSK.xp}/${svSkNeed(SVSK.lv)}`+(SVSK.pts?` · ${SVSK.pts} PONTO${SVSK.pts>1?'S':''} (U)`:'');
  b.style.opacity=CUR==='surv'&&G.state==='playing'?1:0; SVSK.xbT=performance.now()+4200; }
function svSkHud(){ try{ svTabsSync(); }catch(e){} }

/* fontes de experiência */
v9On('kill',()=>{ if(CUR==='surv') svSkXp(10,'Abate'); });
{ const a0=applyHit; applyHit=function(z,dmg,part,src){ if(CUR==='surv'&&z&&!z.dead&&dmg>0){
    if(src==='knife'){ const mel=typeof SVB!=='undefined'&&SVB.melee; dmg*=mel?1+0.1*svSk('c_golpe'):1+0.15*svSk('c_soco'); if(z.svIdle) dmg*=1+0.25*svSk('c_furt'); }
    else if(src==='gun'&&typeof SVKK!=='undefined'&&SVKK.t>=0) dmg*=1+0.2*svSk('c_chute');
    arguments[1]=dmg; const sneak=!!z.svIdle; const r=a0.apply(this,arguments);
    if(r&&z.dead&&(src==='knife'||src==='gun'&&typeof SVKK!=='undefined'&&SVKK.t>=0)) svSkXp(sneak?15:5,sneak?'Abate furtivo':'Corpo a corpo'); return r; }
  return a0.apply(this,arguments); }; }
{ const s0=svcSearch; svcSearch=function(c){ const fresh=c&&!c.items; const r=s0.apply(this,arguments);
    if(fresh&&CUR==='surv'&&!(typeof SVSV!=='undefined'&&SVSV.busy)&&c.items){ svSkXp(4,'Revistou');
      try{ const R=Math.random; if(c.type!=='zumbi'&&c.type!=='chao'&&R()<0.08*svSk('s_cata')){ const ex=svRoll(c.type)[0]; if(ex){ ex.rv=0; c.items.push(ex); } }
        if(c.type!=='chao'&&svSk('s_sorte')&&R()<0.25){ const ord={comum:0,incomum:1,raro:2,epico:3,lend:4}; let best=null, bs=-1; for(let i=0;i<5;i++) for(const it of svRoll(c.type)){ const v=ord[svRar(it)]|0; if(v>bs){ bs=v; best=it; } }
          if(best&&bs>=1){ best.rv=0; c.items.push(best); } } }catch(e){} }
    return r; }; }
{ const c0=svCraftDone; svCraftDone=function(){ const r=c0.apply(this,arguments); svSkXp(8,'Fabricou'); return r; }; }
{ const d0=svDesDone; svDesDone=function(){ const R=SVDS.r, ok=!!SVDS.it; const r=d0.apply(this,arguments); if(ok){ svSkXp(3,'Desmontou');
    try{ const k=svSk('s_reap'); if(k&&R&&R.out&&R.out[0]&&Math.random()<0.15*k){ const id=R.out[0][0], o={id,q:1}; if(svBagAdd(o)<1) svStackIn(svPileAt(P.pos.x,P.pos.z).items,o); toast('Sobrou uma peça: '+svItN(o)); } }catch(e){} } return r; }; }
{ const f0=svTrFell; svTrFell=function(){ const r=f0.apply(this,arguments); if(r&&!(typeof SVTR!=='undefined'&&SVTR.quiet)) svSkXp(12,'Árvore derrubada'); return r; }; }
{ const m0=svMsClaim; svMsClaim=function(m){ const was=m&&SVMS.st.done[m.id]; const r=m0.apply(this,arguments);
    if(m&&!was&&SVMS.st.done[m.id]){ const last=!SVMSL.some(q=>q.g===m.g&&!SVMS.st.done[q.id]); setTimeout(()=>{ svSkXp(60,'Missão'); svSkGive(last?2:1,'Missão concluída'); },900); } return r; }; }
/* recompensa da missão mostra os pontos */
{ const d0=svMsDraw; svMsDraw=function(){ const r=d0.apply(this,arguments); try{ const el=SVMS.el, m=svMsBy(SVMS.sel); const rw=el&&el.querySelector('.sv4rw'); if(rw&&m&&!rw.querySelector('.sk-rwp')){ const last=SVMSL.filter(q=>q.g===m.g).pop()===m;
      const d=document.createElement('div'); d.className='sv4ri sk-rwp'; d.title='Ponto de habilidade'; d.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="#f2d27a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${SKI.star}"/></svg><span>+${last?2:1}</span>`; rw.appendChild(d); } }catch(e){} return r; }; }
/* lugares importantes descobertos e dias */
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing'||!SV.bld||!SVMAP.rev) return; SVSK.vT=(SVSK.vT||0)-Math.min(0.1,dt||0.016); if(SVSK.vT>0) return; SVSK.vT=1;
  const quiet=!SVSK.seen; if(quiet) SVSK.seen=[];
  SV.bld.forEach((b,i)=>{ const T=SVT[b.type]; if(!T||!T.n||SVSK.seen.includes(i)) return; const cu=Math.floor((b.x0+b.x1)/2), cv=Math.floor((b.z0+b.z1)/2); if(!SVMAP.rev[cv*SV.CW+cu]) return;
    SVSK.seen.push(i); if(!quiet){ svSkXp(40,'Descobriu: '+T.n.charAt(0)+T.n.slice(1).toLowerCase()); try{ if(typeof SVMP!=='undefined') SVMP.dirty=true; }catch(e){} } });
  const d=SVDN.day|0; if(SVSK.day<0) SVSK.day=d; else if(d>SVSK.day){ for(let k=SVSK.day;k<d;k++) svSkXp(100,'Sobreviveu ao dia '+(k+1)); SVSK.day=d; } });

/* ---------------- manual de sobrevivência ---------------- */
SVIT.manual={n:'Manual de sobrevivência',cat:'util',kg:0.3,d:'Guia gasto, cheio de anotações de quem já passou pelo pior. Ler dá 1 ponto de habilidade.',use:{t:6,v:'Lendo',f:()=>svSkGive(1,'Manual lido')}};
{ const add=(t,w)=>{ if(SVLT[t]) SVLT[t].L.push(['manual',w]); }; add('mesa',0.22); add('arquivo',0.3); add('armario_esc',0.35); add('comoda',0.1); add('armario_mil',0.3); add('armario_bomb',0.25); add('armario_pol',0.2); add('caixote',0.08); add('porta_malas',0.06); }
{ const ic=svIcon; svIcon=function(it){ const id=it&&(Array.isArray(it.id)?it.id[0]:it.id); if(id==='manual'&&!(typeof SVICO!=='undefined'&&SVICO.has&&SVICO.has('manual')))
    return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linejoin="round"><path d="M10 9h24a3 3 0 013 3v28H13a3 3 0 01-3-3z" fill="#7a3a26" stroke="#1a1612" stroke-width="2"/><path d="M13 37h24" stroke="#e8dcc0" stroke-width="2"/><rect x="15" y="14" width="17" height="9" fill="#e8dcc0" stroke="#1a1612" stroke-width="1.5"/><path d="M18 18.5h11" stroke="#7a3a26" stroke-width="1.5"/><path d="M23.5 26l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#f2d27a" stroke="#1a1612" stroke-width="1"/></svg>`;
  return ic.apply(this,arguments); }; }
{ const r0=svRar; svRar=function(it){ if(it&&it.id==='manual') return 'raro'; return r0.apply(this,arguments); }; }

/* ---------------- efeitos das habilidades ---------------- */
{ const h0=hurtPlayer; hurtPlayer=function(amt,z){ if(CUR!=='surv') return h0.apply(this,arguments); const k=svSk('c_res'); if(k) arguments[0]=amt*(1-0.05*k);
    const inf0=typeof SVW!=='undefined'&&SVW.infected, hp0=P.hp; const r=h0.apply(this,arguments);
    if(typeof SVW!=='undefined'&&!inf0&&SVW.infected&&Math.random()<0.12*svSk('c_imune')){ SVW.infected=false; SVW.inf=0; setTimeout(()=>{ try{ toast('O corpo resistiu: a mordida não infeccionou.'); }catch(e){} },1800); try{ svWoundHud(); }catch(e){} }
    if(P.hp<hp0&&svSk('c_adren')) SVSK.adr=G.t+4; return r; }; }
{ const b0=svBleed; svBleed=function(){ return b0.apply(this,arguments)*(1-0.2*svSk('c_coag')); }; }
{ const r0=svRegenK; svRegenK=function(){ return r0.apply(this,arguments)*(1+0.35*svSk('c_recup')); }; }
{ const s0=svSick; svSick=function(){ const k=svSk('c_estom'); if(k&&Math.random()<0.3*k){ toast('Seu estômago aguentou.'); return; } return s0.apply(this,arguments); }; }
{ const d0=v9BeforeDeath; v9BeforeDeath=function(){ if(CUR==='surv'&&svSk('c_fol')&&SVSK.sw!==(SVDN.day|0)&&!P.down){ SVSK.sw=SVDN.day|0; P.hp=15; P.lastHit=G.t;
      try{ banner('Segundo fôlego','Você se levantou na última hora · volta amanhã','gold'); v9Flash('#f0e0a0',0.35,1.2); Snd.heart(); }catch(e){} return true; } return d0.apply(this,arguments); }; }
{ const k0=knifeStrike; knifeStrike=function(){ const m=CUR==='surv'&&typeof SVB!=='undefined'?SVB.melee:null, d=m?m.dur:0; const r=k0.apply(this,arguments);
    if(m&&SVB.melee===m&&m.dur<d&&Math.random()<0.25*svSk('c_braco')) m.dur=d; return r; }; }
{ const s0=svStrike; svStrike=function(){ const m=CUR==='surv'&&typeof SVB!=='undefined'?SVB.melee:null, d=m?m.dur:0; const r=s0.apply(this,arguments);
    if(m&&SVB.melee===m&&m.dur<d&&Math.random()<0.25*svSk('c_braco')) m.dur=d; return r; }; }
{ const s0=v9SpeedK; v9SpeedK=function(){ let k=s0.apply(this,arguments); if(CUR!=='surv') return k;
    if(SPRINT.on) k*=1+0.03*svSk('m_pern'); if(P.crouch>0.5) k*=1+0.08*svSk('m_agach'); if(SVSK.adr&&G.t<SVSK.adr) k*=1.15; return k; }; }
v9On('always',dt=>{ if(CUR!=='surv'||G.state!=='playing') return; dt=Math.min(dt||0.016,0.1);
  if(SPRINT.on){ const k=svSk('m_fol'); if(k) SPRINT.st=Math.min(1,SPRINT.st+dt/6.5*0.1*k); }
  else if(SPRINT.rest<=0&&SPRINT.st<1){ const k=svSk('m_resp'); if(k) SPRINT.st=Math.min(1,SPRINT.st+dt/4*0.2*k); }
  const rf=svSk('m_reflexo'); if(rf&&Wp.swapT>0&&!(typeof SVU!=='undefined'&&SVU.it)) Wp.swapT=Math.max(0,Wp.swapT-dt*0.2*rf);
  const kc=svSk('m_chute'); if(kc&&typeof AB!=='undefined'&&AB.cd>0) AB.cd=Math.max(0,AB.cd-dt*0.2*kc*1.444); });
v9On('frame',dt=>{ if(CUR!=='surv'||G.state!=='playing'||P.down||CHEAT.god) return; dt=Math.min(dt||0.016,0.1); const run=P.sprinting?1.7:1, ec=P.sprinting?0.7*0.25*svSk('m_econ'):0;
  SVN.fome=Math.min(100,SVN.fome+SVNR.fome*dt*(run*0.08*svSk('s_meta')+ec)); SVN.sede=Math.min(100,SVN.sede+SVNR.sede*dt*(run*0.08*svSk('s_camelo')+ec));
  const ar=svSk('s_arromba'); if(ar&&IN.use&&typeof SVBM!=='undefined') for(const p of SVBM.pieces) if(p.pickT>0&&p.locked) p.pickT+=dt*0.25*ar; });
{ const c0=svLoadCap; svLoadCap=function(){ return c0.apply(this,arguments)+3*svSk('m_mula'); }; }
{ const s0=sldStart; sldStart=function(){ const st=SPRINT.st; const r=s0.apply(this,arguments); const k=svSk('m_desl'); if(r&&k&&SPRINT.st<st) SPRINT.st=Math.min(1,SPRINT.st+(st-SPRINT.st)*0.35*k); return r; }; }
{ const s0=svSeeK; svSeeK=function(){ let k=s0.apply(this,arguments); if(CUR!=='surv') return k; if(P.crouch>0.5) k*=1-0.15*svSk('m_sombra'); if(svSk('m_fant')) k*=0.8; return k; }; }
{ const s0=svSenses; svSenses=function(dt){ const hr=(1-0.2*svSk('m_sil'))*(svSk('m_fant')?0.75:1); if(NET.mode||hr>=1||!P.sprinting) return s0.apply(this,arguments);
    P.sprinting=false; let r; try{ r=s0.apply(this,arguments); } finally{ P.sprinting=true; }
    const R=13*hr; for(const z of zombies){ if(z.dead||!z.svIdle||z.state!=='inside'||z.svAwT!==0.3) continue; if(Math.hypot(z.pos.x-P.pos.x,z.pos.z-P.pos.z)<R) svAlert(z); } return r; }; }
{ const h0=svHeal; svHeal=function(n){ return h0.call(this,CUR==='surv'?n*(1+0.2*svSk('s_med')):n); }; }
{ const u0=svUseStart; svUseStart=function(it){ const r=u0.apply(this,arguments); try{ if(SVU.it===it&&SVU.t===0&&svItCat(it)==='med') SVU.dur*=1-0.15*svSk('s_med'); }catch(e){} return r; }; }
{ const c0=svCraftStart; svCraftStart=function(){ const r=c0.apply(this,arguments); if(r&&SVU.it&&SVU.it.id==='_craft') SVU.dur*=1-0.15*svSk('s_maos'); return r; }; }
{ const d0=svDesStart; svDesStart=function(){ const r=d0.apply(this,arguments); if(SVU.it&&(SVU.it.id==='_des'||SVU.it.id==='_desm')&&SVU.t===0) SVU.dur*=1-0.2*svSk('s_reap'); return r; }; }
{ const s0=svSleepFrame; svSleepFrame=function(dt){ const Z=SV9.sleep, was=Z&&Z.done; const r=s0.apply(this,arguments);
    if(Z&&!was&&Z.done&&svSk('s_sono')){ P.hp=P.maxHp||P.hp; SVN.fome=Math.min(100,SVN.fome+10); SVN.sede=Math.min(100,SVN.sede+10); try{ svNeedHud(); }catch(e){} } return r; }; }
const SVTRT0=Object.assign({},SVTRT);
function svSkApply(){ const k=1+0.25*svSk('s_lenha'); for(const id in SVTRT0) SVTRT[id]=SVTRT0[id]*k; }

/* ---------------- revelar itens: mais devagar, raro demora mais, anel de progresso e barulho ---------------- */
const SKRV={comum:0,incomum:0.25,raro:0.55,epico:0.9,lend:1.3};
svRevTime=function(){ const c=SVI.cont, T=SVLT[c.type], it=c.items.find(q=>q.rv===0.5); const rk=it?(SKRV[svRar(it)]||0):0;
  return (0.85+0.4*Math.min(2,(T&&T.t)||1)+rk)*(1-0.12*svSk('s_olho')); };
v9Css(`#svinv .sv2sl.sv2rev::before{border:none;width:46px;height:46px;margin:-23px 0 0 -23px;animation:none;background:conic-gradient(#e0b450 calc(var(--skp,0)*360deg),rgba(255,255,255,.08) 0);
  -webkit-mask:radial-gradient(circle,transparent 58%,#000 61%,#000 70%,transparent 73%);mask:radial-gradient(circle,transparent 58%,#000 61%,#000 70%,transparent 73%);filter:drop-shadow(0 0 4px rgba(224,180,80,.6))}
#svinv .sv2sl.sv2rev::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,240,200,.09) 50%,transparent 70%);background-size:220% 100%;animation:skScan 1.1s linear infinite;pointer-events:none}
@keyframes skScan{from{background-position:120% 0}to{background-position:-120% 0}}`);
v9On('always',dt=>{ if(typeof SVI==='undefined'||!SVI.open||!SVI.cont||!SVI.el) return; const c=SVI.cont; if(!c.items||!c.items.some(q=>q.rv===0.5)) return;
  const k=Math.min(1,SVI.revT/Math.max(0.05,svRevTime())); const e=SVI.el.querySelector('.sv2rev'); if(e) e.style.setProperty('--skp',k.toFixed(3));
  SVSK.rsT=(SVSK.rsT||0)-Math.min(0.1,dt||0.016); if(SVSK.rsT<=0){ SVSK.rsT=0.16+Math.random()*0.2; svSkRustle(c.type); } });
function svSkRustle(type){ try{ if(!Snd.ctx) return; const t=Snd.now, nd=Snd.out(0.32,0,0.05,null), R=Math.random; const metal=/pol|mil|arsenal|bomb|med|arquivo|caixa|bancada|vitrine|ferr|geladeira/.test(type||'');
  Snd.burstTo(nd,{t,type:'bandpass',freq:(metal?2400:1300)+R()*900,q:metal?3:1.2,dur:0.05+R()*0.07,gain:0.12+R()*0.08,attack:0.006});
  if(R()<0.35) Snd.burstTo(nd,{t:t+0.04,type:'lowpass',freq:metal?900:420,dur:0.05,gain:0.12,attack:0.003}); if(metal&&R()<0.25) Snd.oscTo(nd,{t:t+0.02,freq:1800+R()*1600,dur:0.06,gain:0.012,type:'sine'}); }catch(e){} }

/* ---------------- tela da árvore ---------------- */
const SKW=1500, SKH=1130, SKCX=[230,750,1270], SKRY=[930,800,670,540,410,265];
function svSkPos(s){ const bi=s.b==='c'?0:s.b==='m'?1:2, [x,row]=SKSLOT[s.slot], tilt=bi===0?-0.24:bi===2?0.24:0, y=SKRY[row];
  return [SKCX[bi]+(x-250)*(bi===1?1:0.96)+(930-y)*tilt, y]; }
v9Css(`#svsk{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 60%,rgba(18,20,24,.95),rgba(3,4,5,.985));font-family:"Special Elite",monospace;color:#e8dcc0;perspective:1400px}
#svsk .sk-w{position:absolute;inset:0;display:block;background:linear-gradient(180deg,#1a1916,#121110);transform-style:preserve-3d;animation:skIn .35s cubic-bezier(.2,1.1,.3,1)}
@keyframes skIn{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1}}
#svsk .sk-side{position:absolute;left:0;top:0;bottom:0;z-index:3;width:290px;box-sizing:border-box;border-right:1px solid rgba(90,78,56,.6);padding:70px 20px 18px;background:linear-gradient(90deg,rgba(14,13,11,.94),rgba(14,13,11,.82));backdrop-filter:blur(4px);display:flex;flex-direction:column;gap:12px;overflow-y:auto}
#svsk .sk-h{font:700 22px "Stardos Stencil",Impact,sans-serif;letter-spacing:.16em;color:#f2e6c8}
#svsk .sk-lv{display:flex;align-items:center;gap:12px}#svsk .sk-ring{width:62px;height:62px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font:700 22px "Stardos Stencil",Impact,sans-serif;color:#f2e6c8;background:radial-gradient(#141210 60%,transparent 61%),conic-gradient(#e0b450 var(--p),#2e281e 0);box-shadow:0 0 18px rgba(224,180,80,.18)}
#svsk .sk-lv small{display:block;font-size:10px;letter-spacing:.16em;color:#9a8a6a}#svsk .sk-lv b{font-weight:normal;font-size:13px;color:#e8dcc0}
#svsk .sk-pts{padding:10px 12px;border:1px solid #5a4e38;background:rgba(224,180,80,.07);display:flex;align-items:center;justify-content:space-between}#svsk .sk-pts span{font-size:10px;letter-spacing:.16em;color:#c9a24a}
#svsk .sk-pts b{font:700 30px "Stardos Stencil",Impact,sans-serif;color:#f2d27a;text-shadow:0 0 12px rgba(242,210,122,.45)}#svsk .sk-pts.sk-z b{color:#6a5e4a;text-shadow:none}#svsk .sk-pts.sk-bump b{animation:skBump .4s}
@keyframes skBump{40%{transform:scale(1.35)}}
#svsk .sk-br{display:flex;flex-direction:column;gap:3px;font-size:11px;letter-spacing:.1em}#svsk .sk-br div{display:flex;justify-content:space-between}#svsk .sk-br i{display:block;height:3px;background:#2a241c}#svsk .sk-br i em{display:block;height:100%;transition:width .4s}
#svsk .sk-k{font-size:10px;letter-spacing:.16em;color:#9a8a6a;margin-top:4px}#svsk .sk-how{font-size:11.5px;line-height:1.55;color:#b8ab92}#svsk .sk-how b{color:#e0c27a;font-weight:normal}
#svsk .sk-view{position:absolute;inset:0;overflow:hidden;cursor:grab;background:radial-gradient(ellipse at 50% 85%,#1a1814,#0b0b0a 70%)}#svsk .sk-view.sk-pan{cursor:grabbing}
#svsk .sk-bg{position:absolute;inset:-40px;background:radial-gradient(circle at 50% 70%,rgba(224,180,80,.06),transparent 55%),repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 48px),repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 48px);transition:transform .2s ease-out;pointer-events:none}
#svsk .sk-dust{position:absolute;inset:0;pointer-events:none;overflow:hidden}#svsk .sk-dust i{position:absolute;width:2px;height:2px;border-radius:50%;background:rgba(255,230,180,.35);animation:skDust linear infinite}
@keyframes skDust{from{transform:translateY(0);opacity:0}15%{opacity:1}to{transform:translateY(-320px);opacity:0}}
#svsk svg.sk-svg{position:absolute;left:0;top:0;overflow:visible;transform-origin:0 0}
#svsk .sk-ln{fill:none;stroke:#3a352c;stroke-width:4;stroke-linecap:round}#svsk .sk-ln.sk-av{stroke:#5a5040;stroke-dasharray:7 8}#svsk .sk-ln.sk-on{stroke:var(--bc);stroke-width:5;filter:drop-shadow(0 0 5px var(--bc))}
#svsk .sk-ln.sk-fl{stroke-dasharray:400;stroke-dashoffset:400;animation:skLine .6s ease-out forwards}@keyframes skLine{to{stroke-dashoffset:0}}
#svsk .sk-n{cursor:pointer;transform-box:fill-box;transform-origin:center;transition:transform .15s}#svsk .sk-n:hover{transform:scale(1.08)}
#svsk .sk-n .sk-o{fill:#17160f;stroke:#4e4838;stroke-width:3}#svsk .sk-n .sk-i{fill:none;stroke:#80776a;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#svsk .sk-n .sk-pip{fill:#2a261e}#svsk .sk-n .sk-pip.on{fill:var(--bc)}
#svsk .sk-n.sk-can .sk-o{stroke:var(--bc);stroke-dasharray:6 5;animation:skDash 3s linear infinite}#svsk .sk-n.sk-can .sk-i{stroke:#d8ccb2}@keyframes skDash{to{stroke-dashoffset:-44}}
#svsk .sk-n.sk-ok .sk-o{fill:color-mix(in srgb,var(--bc) 22%,#141210);stroke:var(--bc)}#svsk .sk-n.sk-ok .sk-i{stroke:#fff6dc}#svsk .sk-n.sk-ok{filter:drop-shadow(0 0 9px color-mix(in srgb,var(--bc) 70%,transparent))}
#svsk .sk-n.sk-ok.sk-can .sk-o{stroke-dasharray:none;animation:skGlow 1.6s ease-in-out infinite}@keyframes skGlow{50%{stroke-width:5}}
#svsk .sk-n.sk-max .sk-o{fill:color-mix(in srgb,var(--bc) 45%,#141210)}
#svsk .sk-n.sk-cap .sk-o{stroke-width:4}#svsk .sk-n.sk-pop{animation:skPop .5s cubic-bezier(.2,1.8,.4,1)}@keyframes skPop{30%{transform:scale(1.32)}}
#svsk .sk-burst{fill:none;stroke:var(--bc);stroke-width:3;transform-box:fill-box;transform-origin:center;animation:skBurst .7s ease-out forwards;pointer-events:none}@keyframes skBurst{from{transform:scale(.6);opacity:1}to{transform:scale(2.6);opacity:0;stroke-width:.5}}
#svsk .sk-spark{fill:var(--bc);pointer-events:none;animation:skSpark .7s ease-out forwards}@keyframes skSpark{to{transform:translate(var(--dx),var(--dy));opacity:0}}
#svsk .sk-bt{font:700 30px "Stardos Stencil",Impact,sans-serif;letter-spacing:.2em;text-anchor:middle;fill:var(--bc);opacity:.9}#svsk .sk-bd{font:14px "Special Elite",monospace;text-anchor:middle;fill:#8a7e6a;letter-spacing:.1em}
#svsk .sk-gate{font:12px "Special Elite",monospace;text-anchor:middle;fill:#6a604c;letter-spacing:.1em}#svsk .sk-gate.ok{fill:var(--bc);opacity:.7}
#svsk .sk-hub{fill:#16150f;stroke:#e0b450;stroke-width:3}#svsk .sk-hubt{font:700 34px "Stardos Stencil",Impact,sans-serif;text-anchor:middle;fill:#f2e6c8}
#svsk .sk-tip{position:absolute;z-index:3;width:270px;padding:12px 14px 12px;background:linear-gradient(180deg,rgba(26,24,20,.97),rgba(16,15,13,.97));border:1px solid var(--bc);box-shadow:0 10px 30px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.6);pointer-events:none;opacity:0;transform:translateY(6px);transition:opacity .12s,transform .12s}
#svsk .sk-tip.on{opacity:1;transform:none}#svsk .sk-tip .sk-tk{font-size:10px;letter-spacing:.18em;color:var(--bc)}#svsk .sk-tip h5{margin:3px 0 4px;font:700 19px "Stardos Stencil",Impact,sans-serif;letter-spacing:.04em;color:#f2e6c8}
#svsk .sk-tip p{margin:0 0 8px;font-size:12.5px;line-height:1.45;color:#c8bba6}#svsk .sk-tip .sk-tr{display:flex;justify-content:space-between;gap:10px;font-size:11.5px;padding:3px 0;border-top:1px solid #2e281e;color:#a89a80}
#svsk .sk-tip .sk-tr b{font-weight:normal;color:#e8dcc0;text-align:right}#svsk .sk-tip .sk-tr.nx b{color:var(--bc)}#svsk .sk-tip .sk-ta{margin-top:8px;font-size:11px;letter-spacing:.08em;color:#e0b450}#svsk .sk-tip .sk-ta.no{color:#c86a4a}
#svsk .sk-hint{position:absolute;left:12px;bottom:10px;z-index:2;font-size:11px;color:#7a6e5a;letter-spacing:.06em;pointer-events:none}
#svsk .sk-zm{position:absolute;right:12px;bottom:10px;z-index:2;display:flex;gap:4px}#svsk .sk-zm button{all:unset;cursor:pointer;width:28px;height:28px;text-align:center;line-height:28px;border:1px solid #3a3226;color:#c8bba6;background:rgba(10,10,10,.6)}#svsk .sk-zm button:hover{color:#f2e6c8;border-color:#5a4e38}`);
function svSkOpen(){ if(CUR!=='surv'||G.state!=='playing') return; try{ if(typeof SVI!=='undefined'&&SVI.open) svInvClose(true); }catch(e){} try{ svCraftClose(true); }catch(e){} try{ svMsClose(true); }catch(e){} try{ svMapClose(); }catch(e){} if(SVSK.open) return;
  SVSK.open=true; SVSK.t0=performance.now(); SVSK.sess={}; SVSK.hov=null; const el=v9El('div',''); el.id='svsk'; document.body.appendChild(el); SVSK.el=el; if(document.pointerLockElement) document.exitPointerLock();
  el.addEventListener('mousedown',e=>{ if(e.target===el) svSkClose(); }); el.addEventListener('contextmenu',e=>e.preventDefault()); IN.fire=false; IN.ads=false; svSkBuild(); try{ svIS('info'); }catch(e){} svSkChime(0); }
function svSkClose(quiet){ if(!SVSK.open) return; const ev=window.event; if(ev&&ev.type==='keydown'&&(ev.code==='Escape'||ev.key==='Escape')&&typeof SVLK!=='undefined'){ SVLK.escT=performance.now(); SVLK.held=true; }
  SVSK.open=false; SVSK.drag=null; if(SVSK.el) SVSK.el.remove(); SVSK.el=null; svSkApply(); if(!quiet){ try{ svIS('fechar'); }catch(e){} if(G.state==='playing'&&!isTouch) try{ requestLock(); }catch(e){} } }
function svSkArea(){ const v=SVSK.el&&SVSK.el.querySelector('.sk-view'); if(!v) return null; const w=v.clientWidth, h=v.clientHeight, l=w>760?290:0, r=w>1100?350:0; return {x0:l,x1:w-r,y0:64,y1:h-36,w,h}; }
function svSkFit(b){ const A=svSkArea(); if(!A) return; const aw=A.x1-A.x0, ah=A.y1-A.y0; let bx0=0,bx1=SKW,by0=0,by1=SKH;
  if(b){ const L=SKL.filter(q=>q.b===b).map(svSkPos); bx0=Math.min(...L.map(q=>q[0]))-120; bx1=Math.max(...L.map(q=>q[0]))+120; by0=Math.min(...L.map(q=>q[1]))-130; by1=Math.max(...L.map(q=>q[1]))+90; }
  const k0=Math.min(aw/SKW,ah/SKH)*0.97, k=Math.min(aw/(bx1-bx0),ah/(by1-by0))*0.97; SVSK.view={k,x:A.x0+(aw-(bx1-bx0)*k)/2-bx0*k,y:A.y0+(ah-(by1-by0)*k)/2-by0*k,k0}; svSkXf(); }
function svSkFocus(b){ const s=SVSK.el&&SVSK.el.querySelector('.sk-svg'); if(s){ s.classList.add('sk-anim'); clearTimeout(SVSK.anT); SVSK.anT=setTimeout(()=>s.classList.remove('sk-anim'),520); } svSkFit(b); SVSK.focus=b||null; try{ svIS('menu'); }catch(e){} }
function svSkXf(){ const V=SVSK.view, s=SVSK.el&&SVSK.el.querySelector('.sk-svg'); if(!V||!s) return; s.style.transform=`translate(${V.x.toFixed(1)}px,${V.y.toFixed(1)}px) scale(${V.k.toFixed(4)})`; }
function svSkBuild(){ const el=SVSK.el; if(!el) return; let L='', N='', T='';
  /* linhas: centro até as raízes, depois pai → filho */
  for(const b of ['c','m','s']){ const r=SKL.find(s=>s.b===b&&s.slot===0), [x,y]=svSkPos(r); L+=`<path class="sk-ln" data-l="hub:${r.id}" style="--bc:${SKBR[b].c}" d="M750 1060 Q ${(750+x)/2} ${1040} ${x} ${y+34}"/>`; }
  for(const s of SKL){ const [x,y]=svSkPos(s); for(const p of svSkPar(s)){ const [px,py]=svSkPos(p); L+=`<path class="sk-ln" data-l="${p.id}:${s.id}" style="--bc:${SKBR[s.b].c}" d="M${px} ${py-34} C ${px} ${(py+y)/2}, ${x} ${(py+y)/2}, ${x} ${y+34}"/>`; } }
  for(const s of SKL){ const [x,y]=svSkPos(s), cap=s.slot===11, R=cap?40:33, c=SKBR[s.b].c; let pips='';
    for(let i=0;i<s.max;i++){ const px=x+(i-(s.max-1)/2)*14; pips+=`<rect class="sk-pip" data-i="${i}" x="${px-5}" y="${y+R+6}" width="10" height="6" rx="1.5"/>`; }
    const sc=cap?1.55:1.3; N+=`<g class="sk-n${cap?' sk-cap':''}" data-id="${s.id}" style="--bc:${c}">${cap?`<polygon class="sk-o" points="${[0,1,2,3,4,5].map(i=>{ const a=Math.PI/3*i+Math.PI/6; return (x+Math.cos(a)*R).toFixed(1)+','+(y+Math.sin(a)*R).toFixed(1); }).join(' ')}"/>`:`<circle class="sk-o" cx="${x}" cy="${y}" r="${R}"/>`}
      <path class="sk-i" transform="translate(${x-12*sc} ${y-12*sc}) scale(${sc})" d="${SKI[s.ic]}"/>${pips}</g>`; }
  /* nomes dos galhos e portões */
  for(const b of ['c','m','s']){ const r=SKL.find(s=>s.b===b&&s.slot===0), [x,y]=svSkPos(r); const cp=SKL.find(s=>s.b===b&&s.slot===11), [tx0,ty]=svSkPos(cp), tx=tx0+(b==='c'?95:b==='s'?-95:0); T+=`<text class="sk-bt" style="--bc:${SKBR[b].c}" x="${tx}" y="${ty-78}">${SKBR[b].n}</text><text class="sk-bd" x="${tx}" y="${ty-56}">${SKBR[b].d}</text>`;
    for(const row of [3,4,5]){ const ss=SKL.filter(s=>s.b===b&&SKSLOT[s.slot][1]===row), xs=ss.map(s=>svSkPos(s)[0]), y0=SKRY[row]+(row===5?62:56); const gx=xs.reduce((a,q)=>a+q,0)/xs.length;
      T+=`<text class="sk-gate" data-g="${b}${row}" style="--bc:${SKBR[b].c}" x="${gx}" y="${y0+ (row===5?6:0)}">${SKGATE[row]} pontos no galho</text>`; } }
  let dust=''; for(let i=0;i<26;i++) dust+=`<i style="left:${(Math.random()*100).toFixed(1)}%;top:${(60+Math.random()*50).toFixed(1)}%;animation-duration:${(7+Math.random()*9).toFixed(1)}s;animation-delay:${(-Math.random()*12).toFixed(1)}s"></i>`;
  el.innerHTML=`<div class="sk-w"><div class="sk-side"></div><div class="sk-view"><div class="sk-bg"></div><div class="sk-dust">${dust}</div><svg class="sk-svg" width="${SKW}" height="${SKH}" viewBox="0 0 ${SKW} ${SKH}">
    <g class="sk-L">${L}</g><g class="sk-F">${L.replace(/class="sk-ln"/g,'class="sk-fw"')}</g><g>${T}</g><circle class="sk-hub" cx="750" cy="1060" r="44"/><text class="sk-hubt" x="750" y="1072">${SVSK.lv+1}</text><g class="sk-N">${N}</g><g class="sk-fx"></g></svg>
    <div class="sk-tip"></div><div class="sk-hint">clique: ver · <b>segure</b>: aprender · botão direito: desfazer · arraste: mover · roda: zoom · 1 2 3: galhos · 0: tudo</div><div class="sk-zm"><button type="button" data-z="-">−</button><button type="button" data-z="0">⤢</button><button type="button" data-z="+">+</button></div></div><div class="sk-det"></div></div>`;
  const view=el.querySelector('.sk-view'), W=el.querySelector('.sk-w');
  W.addEventListener('mousedown',e=>e.stopPropagation());
  view.addEventListener('mousedown',e=>{ const z=e.target.closest('[data-z]'); if(z){ svSkZoom(z.dataset.z==='0'?0:z.dataset.z==='+'?1.25:0.8); return; }
    if(e.button===2){ const n=e.target.closest('.sk-n'); if(n) svSkUndo(n.dataset.id); return; } if(e.button!==0) return;
    const nn=e.target.closest('.sk-n'); SVSK.drag={x:e.clientX,y:e.clientY,vx:SVSK.view.x,vy:SVSK.view.y,moved:false,n:nn}; if(nn) svSkHoldStart(nn.dataset.id); });
  view.addEventListener('wheel',e=>{ e.preventDefault(); e.stopPropagation(); const r=view.getBoundingClientRect(); svSkZoom(e.deltaY<0?1.12:0.89,e.clientX-r.left,e.clientY-r.top); },{passive:false});
  view.addEventListener('mouseover',e=>{ const n=e.target.closest('.sk-n'); if(n&&n.dataset.id!==SVSK.hov){ SVSK.hov=n.dataset.id; svSkTip(); try{ svIS('hover'); }catch(_){} } });
  view.addEventListener('mouseout',e=>{ const n=e.target.closest('.sk-n'); if(n&&!(e.relatedTarget&&n.contains(e.relatedTarget))){ SVSK.hov=null; svSkTip(); } });
  view.addEventListener('dblclick',()=>svSkZoom(0));
  el.querySelector('.sk-side').addEventListener('click',e=>{ const r=e.target.closest('[data-fb]'); if(r) svSkFocus(SVSK.focus===r.dataset.fb?null:r.dataset.fb); });
  const det=el.querySelector('.sk-det'); det.addEventListener('mousedown',e=>{ e.stopPropagation(); const b=e.target.closest('[data-hold]'); if(b&&e.button===0) svSkHoldStart(b.dataset.hold,true); const u=e.target.closest('[data-undo]'); if(u) svSkUndo(u.dataset.undo); });
  if(!SVSK.raf) SVSK.raf=requestAnimationFrame(svSkLoop);
  svSkFit(); svSkDraw(); }
addEventListener('mousemove',e=>{ if(!SVSK.open||!SVSK.el) return; SVSK.mx=e.clientX/innerWidth-0.5; SVSK.my=e.clientY/innerHeight-0.5; const D=SVSK.drag;
  if(D){ const dx=e.clientX-D.x, dy=e.clientY-D.y; if(!D.moved&&Math.hypot(dx,dy)>5){ D.moved=true; SVSK.hold=null; SVSK.el.querySelector('.sk-view').classList.add('sk-pan'); } if(D.moved){ SVSK.view.x=D.vx+dx; SVSK.view.y=D.vy+dy; svSkClamp(); svSkXf(); } }
  const W=SVSK.el.querySelector('.sk-w'), bg=SVSK.el.querySelector('.sk-bg'); if(W) W.style.transform=`rotateY(${(SVSK.mx*2.2).toFixed(2)}deg) rotateX(${(-SVSK.my*1.6).toFixed(2)}deg)`; if(bg) bg.style.transform=`translate(${(-SVSK.mx*26).toFixed(1)}px,${(-SVSK.my*20).toFixed(1)}px)`;
  if(SVSK.hov) svSkTipPos(e); },true);
addEventListener('mouseup',e=>{ const H=SVSK.hold; SVSK.hold=null; const D=SVSK.drag; if(!D) return; SVSK.drag=null; if(SVSK.el){ const v=SVSK.el.querySelector('.sk-view'); if(v) v.classList.remove('sk-pan'); } if(!D.moved&&D.n&&e.button===0&&!(H&&H.n)){ SVSK.sel=D.n.dataset.id; try{ svIS('hover'); }catch(_){} svSkDraw(); } },true);
function svSkClamp(){ const V=SVSK.view, v=SVSK.el&&SVSK.el.querySelector('.sk-view'); if(!V||!v) return; const w=v.clientWidth, h=v.clientHeight, m=120;
  V.x=Math.min(w-m,Math.max(m-SKW*V.k,V.x)); V.y=Math.min(h-m,Math.max(m-SKH*V.k,V.y)); }
function svSkZoom(f,cx,cy){ const V=SVSK.view, v=SVSK.el&&SVSK.el.querySelector('.sk-view'); if(!V||!v) return; if(!f){ svSkFocus(null); return; } if(cx==null){ cx=v.clientWidth/2; cy=v.clientHeight/2; }
  const k=Math.max(V.k0*0.85,Math.min(V.k0*2.6,V.k*f)), q=k/V.k; V.x=cx-(cx-V.x)*q; V.y=cy-(cy-V.y)*q; V.k=k; svSkClamp(); svSkXf(); }
function svSkDraw(){ const el=SVSK.el; if(!el) return; const side=el.querySelector('.sk-side'); if(!side) return; const need=svSkNeed(SVSK.lv), p=Math.round(SVSK.xp/need*100);
  const br=['c','m','s'].map(b=>{ const n=svSkSpent(b), mx=SKL.filter(s=>s.b===b).reduce((a,s)=>a+s.max,0); return `<div class="sk-fb${SVSK.focus===b?' on':''}" data-fb="${b}" style="--bc:${SKBR[b].c}"><div><span style="color:${SKBR[b].c}"><u>${'cms'.indexOf(b)+1}</u>${SKBR[b].n}</span><span>${n}/${mx}</span></div><i><em style="width:${n/mx*100}%;background:${SKBR[b].c}"></em></i></div>`; }).join('');
  const act=SKL.filter(q=>(SVSK.sk[q.id]|0)>0).map(q=>`<div class="sk-ef" style="--bc:${SKBR[q.b].c}"><span>${q.n}</span><b>${q.fx(SVSK.sk[q.id]|0)}</b></div>`).join('')||'<div class="sk-ef"><span>Nenhuma habilidade aprendida ainda.</span></div>';
  const h=`<div class="sk-h">HABILIDADES</div><div class="sk-lv"><div class="sk-ring" style="--p:${p}%">${SVSK.lv+1}</div><div><small>NÍVEL</small><b>${SVSK.xp} / ${need} XP</b><small style="margin-top:3px">próximo ponto em ${need-SVSK.xp} XP</small></div></div>
    <div class="sk-pts${SVSK.pts?'':' sk-z'}"><span>PONTOS<br>DISPONÍVEIS</span><b>${SVSK.pts}</b></div><div class="sk-br">${br}</div>
    <div class="sk-k">EFEITOS ATIVOS</div><div class="sk-efs">${act}</div><div class="sk-k">COMO GANHAR PONTOS</div><div class="sk-how"><b>Nível:</b> cada nível dá 1 ponto. Experiência por abates (mais no corpo a corpo e furtivo), revistar móveis, fabricar, desmontar, derrubar árvores, <b>descobrir lugares</b> (os "?" do mapa) e <b>sobreviver cada dia</b>.<br><b>Missões:</b> 1 ponto cada; a última de cada rádio dá 2.<br><b>Manual de sobrevivência:</b> ler dá 1 ponto.</div>`;
  if(side._h!==h){ const bump=side._pts!=null&&side._pts!==SVSK.pts; side._h=h; side.innerHTML=h; side._pts=SVSK.pts; if(bump){ const b=side.querySelector('.sk-pts'); if(b) b.classList.add('sk-bump'); } }
  for(const g of el.querySelectorAll('.sk-n')){ const s=SKBY[g.dataset.id], r=SVSK.sk[s.id]|0; g.classList.toggle('sk-ok',r>0); g.classList.toggle('sk-max',r>=s.max); g.classList.toggle('sk-can',r<s.max&&svSkAvail(s));
    for(const pp of g.querySelectorAll('.sk-pip')) pp.classList.toggle('on',+pp.dataset.i<r); }
  for(const l of el.querySelectorAll('.sk-ln')){ const [a,b]=l.dataset.l.split(':'), cs=SKBY[b], on=a==='hub'?(SVSK.sk[b]|0)>0:(SVSK.sk[a]|0)>0&&(SVSK.sk[b]|0)>0, av=!on&&(a==='hub'||(SVSK.sk[a]|0)>0)&&svSkOpenable(cs);
    if(on&&!l.classList.contains('sk-on')&&l._was!=null){ l.classList.add('sk-fl'); setTimeout(()=>l.classList.remove('sk-fl'),700); } l._was=1; l.classList.toggle('sk-on',on); l.classList.toggle('sk-av',av); }
  for(const t of el.querySelectorAll('.sk-gate')){ const b=t.dataset.g[0], row=+t.dataset.g[1]; t.classList.toggle('ok',svSkSpent(b)>=SKGATE[row]); }
  const hb=el.querySelector('.sk-hubt'); if(hb) hb.textContent=SVSK.lv+1; svSkTip(); }
function svSkTip(){ const el=SVSK.el; if(!el) return; try{ svSkDet(); }catch(e){ console.warn('[Bunker] habilidades: painel',e); } const tp=el.querySelector('.sk-tip'); if(!tp) return; if(el.querySelector('.sk-det')&&el.querySelector('.sk-det').offsetWidth){ tp.classList.remove('on'); return; } const s=SVSK.hov&&SKBY[SVSK.hov]; if(!s){ tp.classList.remove('on'); return; }
  const r=SVSK.sk[s.id]|0, why=svSkWhy(s), B=SKBR[s.b]; tp.style.setProperty('--bc',B.c);
  let rows=''; if(r>0) rows+=`<div class="sk-tr"><span>Agora (${r}/${s.max})</span><b>${s.fx(r)}</b></div>`; if(r<s.max) rows+=`<div class="sk-tr nx"><span>${r?'Próximo':'Nível 1'} (${r+1}/${s.max})</span><b>${s.fx(r+1)}</b></div>`;
  const act=why==='max'?'<div class="sk-ta">✓ COMPLETA</div>':!why?'<div class="sk-ta">CLIQUE PARA APRENDER · 1 PONTO</div>':`<div class="sk-ta no">${why}</div>`;
  const und=(SVSK.sess[s.id]|0)>0?'<div class="sk-ta" style="color:#9a8a6a">botão direito: desfazer</div>':'';
  tp.innerHTML=`<div class="sk-tk">${B.n}${s.slot===11?' · FINAL':''}</div><h5>${s.n}</h5><p>${s.d}</p>${rows}${act}${und}`; tp.classList.add('on'); }
function svSkTipPos(e){ const el=SVSK.el, tp=el&&el.querySelector('.sk-tip'), v=el&&el.querySelector('.sk-view'); if(!tp||!v) return; const r=v.getBoundingClientRect();
  let x=e.clientX-r.left+22, y=e.clientY-r.top+16; if(x+280>r.width) x=e.clientX-r.left-292; if(y+tp.offsetHeight+10>r.height) y=r.height-tp.offsetHeight-10; tp.style.left=Math.max(6,x)+'px'; tp.style.top=Math.max(6,y)+'px'; }
function svSkLearn(id){ const s=SKBY[id]; if(!s) return; const why=svSkWhy(s); if(why){ try{ svIS('negado'); }catch(e){} const g=SVSK.el&&SVSK.el.querySelector(`.sk-n[data-id="${id}"]`); if(g){ g.classList.remove('sk-pop'); void g.getBBox(); }
    if(why!=='max') svSkShake(); return; }
  SVSK.sk[id]=(SVSK.sk[id]|0)+1; SVSK.pts--; SVSK.sess[id]=(SVSK.sess[id]|0)+1; svSkApply(); svSkFx(s); svSkChime(SVSK.sk[id]>=s.max?2:1); try{ Snd.ui('unlock'); }catch(e){} svSkDraw(); }
function svSkUndo(id){ const s=SKBY[id]; if(!s||!(SVSK.sess[id]>0)) return; const r=SVSK.sk[id]|0;
  /* não desfaz se deixaria outra aprendida sem apoio ou sem os pontos do galho */
  const test=Object.assign({},SVSK.sk); test[id]=r-1; const sp=b=>SKL.reduce((a,q)=>a+(q.b===b?test[q.id]|0:0),0);
  for(const q of SKL){ if(!(test[q.id]>0)||q.slot===0) continue; const row=SKSLOT[q.slot][1]; if(SKGATE[row]&&sp(q.b)-(test[q.id]|0)<SKGATE[row]){ svSkShake(); try{ svIS('negado'); }catch(e){} return; }
    if(!svSkPar(q).some(p=>(test[p.id]|0)>0)){ svSkShake(); try{ svIS('negado'); }catch(e){} return; } }
  SVSK.sk[id]=r-1; if(!SVSK.sk[id]) delete SVSK.sk[id]; SVSK.sess[id]--; SVSK.pts++; svSkApply(); try{ svIS('soltar','plastico'); }catch(e){} svSkDraw(); }
function svSkShake(){ const W=SVSK.el&&SVSK.el.querySelector('.sk-tip'); if(!W) return; W.animate([{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(5px)'},{transform:'translateX(-3px)'},{transform:'none'}],{duration:260}); }
function svSkFx(s){ const el=SVSK.el; if(!el) return; const g=el.querySelector(`.sk-n[data-id="${s.id}"]`), fx=el.querySelector('.sk-fx'); const [x,y]=svSkPos(s), c=SKBR[s.b].c;
  if(g){ g.classList.remove('sk-pop'); void g.getBBox(); g.classList.add('sk-pop'); }
  if(fx){ const ns='http://www.w3.org/2000/svg'; const add=(tag,a)=>{ const e=document.createElementNS(ns,tag); for(const k in a) e.setAttribute(k,a[k]); fx.appendChild(e); setTimeout(()=>e.remove(),800); return e; };
    for(const d of [0,120]) setTimeout(()=>add('circle',{class:'sk-burst',cx:x,cy:y,r:36,style:`--bc:${c}`}),d);
    for(let i=0;i<14;i++){ const a=Math.random()*Math.PI*2, v=50+Math.random()*60; add('circle',{class:'sk-spark',cx:x,cy:y,r:2+Math.random()*2.5,style:`--bc:${c};--dx:${(Math.cos(a)*v).toFixed(1)}px;--dy:${(Math.sin(a)*v).toFixed(1)}px`}); } } }
/* ---------------- tela cheia: painel de detalhes, segurar para aprender, caminho destacado, galhos em foco ---------------- */
const SK_HOLD=520;
v9Css(`#svsk .sk-hint b{color:#e0c27a;font-weight:normal}#svsk .sk-hint{left:306px;bottom:12px}#svsk .sk-zm{right:366px;bottom:12px}
@media (max-width:1100px){#svsk .sk-det{display:none}#svsk .sk-zm{right:12px}}@media (max-width:760px){#svsk .sk-side{display:none}#svsk .sk-hint{left:12px}}
#svsk svg.sk-svg.sk-anim{transition:transform .5s cubic-bezier(.2,.9,.25,1)}
#svsk .sk-fw{fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-dasharray:2 30;opacity:0;pointer-events:none;animation:skFlow 1.6s linear infinite}#svsk .sk-fw.on{opacity:.55}
@keyframes skFlow{to{stroke-dashoffset:-64}}
#svsk svg.sk-hl.sk-hov .sk-n:not(.sk-hp){opacity:.62}#svsk svg.sk-hl.sk-hov .sk-ln:not(.sk-lp){opacity:.5}#svsk .sk-br .sk-fb{display:block}#svsk .sk-br .sk-fb>div{display:flex;justify-content:space-between;margin-bottom:3px}#svsk .sk-ln.sk-lp{stroke:color-mix(in srgb,var(--bc) 70%,#fff);stroke-width:6;opacity:1;filter:drop-shadow(0 0 6px var(--bc))}
#svsk .sk-n.sk-sel .sk-o{stroke:#fff;stroke-width:4}#svsk .sk-ring2{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;pointer-events:none;filter:drop-shadow(0 0 6px #fff)}
#svsk .sk-fb{cursor:pointer;padding:5px 7px;margin:0 -7px;border:1px solid transparent;transition:background .15s,border-color .15s}#svsk .sk-fb:hover{background:rgba(255,255,255,.04)}#svsk .sk-fb.on{border-color:var(--bc);background:color-mix(in srgb,var(--bc) 10%,transparent)}
#svsk .sk-fb u{text-decoration:none;display:inline-block;width:15px;height:15px;line-height:15px;text-align:center;margin-right:6px;border:1px solid currentColor;font-size:10px}
#svsk .sk-efs{display:flex;flex-direction:column;gap:3px;max-height:190px;overflow-y:auto}#svsk .sk-ef{display:flex;justify-content:space-between;gap:8px;font-size:11px;padding:3px 0 3px 7px;border-left:2px solid var(--bc,#3a3226);color:#a89a80}#svsk .sk-ef b{font-weight:normal;color:#e8dcc0;text-align:right}
#svsk .sk-det{position:absolute;right:0;top:0;bottom:0;z-index:3;width:350px;box-sizing:border-box;padding:70px 22px 18px;border-left:1px solid rgba(90,78,56,.6);background:linear-gradient(270deg,rgba(14,13,11,.95),rgba(14,13,11,.84));backdrop-filter:blur(4px);overflow-y:auto;--bc:#e0b450}
#svsk .sd-e{margin-top:40%;text-align:center;font-size:12px;color:#7a6e5a;line-height:1.6}#svsk .sd-e svg{width:46px;height:46px;stroke:#4a4234;fill:none;stroke-width:1.4;display:block;margin:0 auto 10px}
#svsk .sd-k{font-size:10px;letter-spacing:.2em;color:var(--bc)}#svsk .sd-hd{display:flex;gap:14px;align-items:center;margin:8px 0 10px;animation:svxPan .25s ease-out}
#svsk .sd-ic{width:74px;height:74px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid var(--bc);border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--bc) 22%,#14120f),#0e0d0b 70%);box-shadow:0 0 22px color-mix(in srgb,var(--bc) 35%,transparent)}
#svsk .sd-ic.cap{border-radius:14px;transform:rotate(45deg)}#svsk .sd-ic.cap svg{transform:rotate(-45deg)}#svsk .sd-ic svg{width:40px;height:40px;fill:none;stroke:#fff6dc;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#svsk .sd-ic.no{border-color:#4a4234;box-shadow:none;background:#11100e}#svsk .sd-ic.no svg{stroke:#6a604c}
#svsk .sd-hd h3{margin:0;font:700 24px/1.05 "Stardos Stencil",Impact,sans-serif;letter-spacing:.03em;color:#f2e6c8}#svsk .sd-pp{display:flex;gap:4px;margin-top:7px}#svsk .sd-pp i{width:18px;height:6px;background:#2a261e}#svsk .sd-pp i.on{background:var(--bc);box-shadow:0 0 6px var(--bc)}
#svsk .sd-d{font-size:13px;line-height:1.5;color:#c8bba6;margin:0 0 12px}
#svsk .sd-h{font-size:10px;letter-spacing:.2em;color:#8a7e6a;margin:12px 0 5px}
#svsk .sd-lv{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:5px 8px;border-left:2px solid #2e281e;color:#7a6e5a;margin-bottom:2px}#svsk .sd-lv b{font-weight:normal;text-align:right}
#svsk .sd-lv.on{border-color:var(--bc);color:#c8bba6;background:color-mix(in srgb,var(--bc) 8%,transparent)}#svsk .sd-lv.on b{color:#f2e6c8}#svsk .sd-lv.nx{border-color:color-mix(in srgb,var(--bc) 50%,#2e281e);color:#a89a80}#svsk .sd-lv.nx b{color:var(--bc)}
#svsk .sd-rq{display:flex;gap:8px;align-items:baseline;font-size:12px;padding:3px 0;color:#c86a4a}#svsk .sd-rq.ok{color:#8ab070}#svsk .sd-rq i{font-style:normal;width:14px;flex:none}
#svsk .sd-go{position:relative;display:block;width:100%;margin-top:16px;padding:13px 10px;box-sizing:border-box;border:1px solid var(--bc);background:rgba(0,0,0,.35);color:#f2e6c8;font:700 14px "Stardos Stencil",Impact,sans-serif;letter-spacing:.14em;text-align:center;cursor:pointer;overflow:hidden;user-select:none}
#svsk .sd-go em{position:absolute;left:0;top:0;bottom:0;width:0;background:color-mix(in srgb,var(--bc) 55%,transparent)}#svsk .sd-go span{position:relative}#svsk .sd-go:hover{background:color-mix(in srgb,var(--bc) 12%,rgba(0,0,0,.35))}
#svsk .sd-go.no{border-color:#4a3a30;color:#8a6a5a;cursor:not-allowed}#svsk .sd-go.max{border-color:var(--bc);color:var(--bc);cursor:default}
#svsk .sd-un{display:block;width:100%;margin-top:6px;padding:7px;box-sizing:border-box;border:1px solid #3a3226;background:none;color:#a89a80;font:12px "Special Elite",monospace;cursor:pointer}#svsk .sd-un:hover{color:#f2e6c8;border-color:#5a4e38}
#svsk .sd-kb{margin-top:10px;font-size:10.5px;color:#6a604c;letter-spacing:.06em;text-align:center}`);
function svSkHoldStart(id,btn){ const s=SKBY[id]; if(!s) return; SVSK.sel=id; SVSK.hold={id,t0:performance.now(),n:0,btn:!!btn}; svSkDraw(); }
function svSkAnc(id){ const out=new Set([id]); const go=q=>{ if(q.slot===0) return; for(const p of svSkPar(q)){ if(p&&!out.has(p.id)){ out.add(p.id); go(p); } } }; const s=SKBY[id]; if(s) go(s); return out; }
function svSkLoop(){ SVSK.raf=0; if(!SVSK.open||!SVSK.el) return; SVSK.raf=requestAnimationFrame(svSkLoop); const H=SVSK.hold, el=SVSK.el, fx=el.querySelector('.sk-fx');
  let ring=el.querySelector('.sk-ring2'); const btn=el.querySelector('.sd-go em');
  if(H){ const s=SKBY[H.id], k=Math.min(1,(performance.now()-H.t0)/SK_HOLD), why=svSkWhy(s);
    if(why){ if(k>=1&&!H.n){ H.n=-1; svSkLearn(H.id); } if(ring) ring.remove(); if(btn) btn.style.width='0'; return; }
    const [x,y]=svSkPos(s), R=(s.slot===11?40:33)+9, C=2*Math.PI*R;
    if(!ring&&fx){ ring=document.createElementNS('http://www.w3.org/2000/svg','circle'); ring.setAttribute('class','sk-ring2'); fx.appendChild(ring); }
    if(ring){ ring.setAttribute('cx',x); ring.setAttribute('cy',y); ring.setAttribute('r',R); ring.style.stroke=SKBR[s.b].c; ring.setAttribute('stroke-dasharray',`${(C*k).toFixed(1)} ${C.toFixed(1)}`); ring.setAttribute('transform',`rotate(-90 ${x} ${y})`); }
    if(btn) btn.style.width=(k*100).toFixed(1)+'%';
    if(k>=1){ svSkLearn(H.id); SVSK.hold=null; } }   /* um nível por vez: solta e segura de novo */
  else { if(ring) ring.remove(); if(btn) btn.style.width='0'; } }
function svSkDet(){ const el=SVSK.el, det=el&&el.querySelector('.sk-det'); if(!det) return; const id=SVSK.hov||SVSK.sel, s=id&&SKBY[id], svg=el.querySelector('.sk-svg');
  if(svg){ svg.classList.toggle('sk-hl',!!s); svg.classList.toggle('sk-hov',!!SVSK.hov); const A=s?svSkAnc(s.id):null;
    for(const g of el.querySelectorAll('.sk-n')){ g.classList.toggle('sk-hp',!!A&&A.has(g.dataset.id)); g.classList.toggle('sk-sel',g.dataset.id===SVSK.sel); }
    for(const l of el.querySelectorAll('.sk-ln')){ const [a,b]=l.dataset.l.split(':'); l.classList.toggle('sk-lp',!!A&&A.has(b)&&(a==='hub'||A.has(a))); }
    for(const f of el.querySelectorAll('.sk-fw')){ const [a,b]=f.dataset.l.split(':'); f.classList.toggle('on',a==='hub'?(SVSK.sk[b]|0)>0:(SVSK.sk[a]|0)>0&&(SVSK.sk[b]|0)>0); } }
  if(!s){ const h='<div class="sd-e"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5 M12 16h.01"/></svg>Passe o mouse ou clique numa habilidade para ver os detalhes.<br><br>Segure o clique (ou o botão aqui) para aprender.</div>'; if(det._h!==h){ det._h=h; det.innerHTML=h; } return; }
  const r=SVSK.sk[s.id]|0, why=svSkWhy(s), B=SKBR[s.b], row=SKSLOT[s.slot][1], gate=SKGATE[row]||0, sp=svSkSpent(s.b), par=s.slot===0?[]:svSkPar(s).filter(Boolean), pOk=!par.length||par.some(p=>(SVSK.sk[p.id]|0)>0);
  let lv=''; for(let i=1;i<=s.max;i++) lv+=`<div class="sd-lv${i<=r?' on':i===r+1?' nx':''}"><span>Nível ${i}</span><b>${s.fx(i)}</b></div>`;
  let rq=''; if(par.length) rq+=`<div class="sd-rq${pOk?' ok':''}"><i>${pOk?'✓':'✗'}</i><span>${par.length>1?'Uma destas: ':'Antes: '}${par.map(p=>p.n).join(' ou ')}</span></div>`; else rq+=`<div class="sd-rq ok"><i>✓</i><span>Raiz do galho</span></div>`;
  if(gate) rq+=`<div class="sd-rq${sp>=gate?' ok':''}"><i>${sp>=gate?'✓':'✗'}</i><span>${gate} pontos gastos em ${B.n.toLowerCase()} (tem ${sp})</span></div>`;
  if(r<s.max) rq+=`<div class="sd-rq${SVSK.pts>0?' ok':''}"><i>${SVSK.pts>0?'✓':'✗'}</i><span>1 ponto de habilidade (tem ${SVSK.pts})</span></div>`;
  const go=why==='max'?`<div class="sd-go max"><span>✓ COMPLETA</span></div>`:!why?`<div class="sd-go" data-hold="${s.id}"><em></em><span>SEGURE PARA APRENDER</span></div>`:`<div class="sd-go no"><span>${why.toUpperCase()}</span></div>`;
  const un=(SVSK.sess[s.id]|0)>0?`<button type="button" class="sd-un" data-undo="${s.id}">Desfazer (botão direito)</button>`:'';
  const h=`<div class="sd-k">${B.n}${s.slot===11?' · HABILIDADE FINAL':''} · FILEIRA ${row+1}</div><div class="sd-hd"><div class="sd-ic${s.slot===11?' cap':''}${r?'':' no'}"><svg viewBox="0 0 24 24"><path d="${SKI[s.ic]}"/></svg></div><div><h3>${s.n}</h3><div class="sd-pp">${Array.from({length:s.max},(_,i)=>`<i class="${i<r?'on':''}"></i>`).join('')}</div></div></div>
    <p class="sd-d">${s.d}</p><div class="sd-h">NÍVEIS</div>${lv}<div class="sd-h">REQUISITOS</div>${rq}${go}${un}<div class="sd-kb">Espaço ou E segurado também aprende a selecionada</div>`;
  det.style.setProperty('--bc',B.c); if(det._h!==h){ det._h=h; det.innerHTML=h; } }
/* teclado: 1 2 3 galhos, 0 tudo, Espaço/E segurado aprende a selecionada, setas/WASD movem */
addEventListener('keydown',e=>{ if(!SVSK.open||CUR!=='surv') return; const c=e.code;
  if(/^Digit[0-3]$/.test(c)||/^Numpad[0-3]$/.test(c)){ e.preventDefault(); e.stopImmediatePropagation(); if(e.repeat) return; const n=+c.slice(-1); svSkFocus(n?'cms'[n-1]:null); return; }
  if((c==='Space'||c==='KeyE')&&SVSK.sel){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat&&!SVSK.hold) svSkHoldStart(SVSK.sel,true); return; }
  const mv={ArrowLeft:[1,0],KeyA:[1,0],ArrowRight:[-1,0],KeyD:[-1,0],ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1]}[c];
  if(mv&&SVSK.view){ e.preventDefault(); e.stopImmediatePropagation(); SVSK.view.x+=mv[0]*60; SVSK.view.y+=mv[1]*60; svSkClamp(); svSkXf(); } },true);
addEventListener('keyup',e=>{ if(SVSK.open&&(e.code==='Space'||e.code==='KeyE')&&SVSK.hold&&SVSK.hold.btn) SVSK.hold=null; },true);
/* abas: HABILIDADES vira a 4ª */
svTabsSync=function(){ const sk=SVSK.open, on=CUR==='surv'&&G.state==='playing'&&((typeof SVI!=='undefined'&&SVI.open)||SVCR.open||SVMS.open||sk); let el=document.getElementById('sv-tabs');
  document.body.classList.toggle('sv-tabon',!!on); if(!on){ if(el) el.remove(); return; } const cur=sk?'h':SVMS.open?'m':SVCR.open?'c':'i', ready=svMsReady().length>0;
  const tb=(k,n,key,ex)=>`<button type="button" class="sv-tb${cur===k?' sv-on':''}" data-t="${k}">${n}<small>${key}</small>${ex||''}</button>`;
  const h=tb('i','INVENTÁRIO','Tab')+tb('c','FABRICAR','K')+tb('m','MISSÕES','J',ready?'<span class="sv-dot"></span>':'')+tb('h','HABILIDADES','U',SVSK.pts>0?`<span class="sv-dot sk-dotn">${SVSK.pts}</span>`:'');
  if(!el){ el=v9El('div',''); el.id='sv-tabs'; document.body.appendChild(el); el.addEventListener('mousedown',e=>{ e.stopPropagation(); const b=e.target.closest('.sv-tb'); if(b){ try{ svIS('menu'); }catch(_){} svTabGo(b.dataset.t); } }); }
  if(el.dataset.h!==h){ el.dataset.h=h; el.innerHTML=h; } };
v9Css(`#sv-tabs .sv-tb .sv-dot.sk-dotn{width:auto;height:auto;min-width:15px;padding:0 3px;border-radius:8px;font-size:10px;line-height:15px;text-align:center;color:#1a140c;vertical-align:1px}`);
{ const g0=svTabGo; svTabGo=function(t){ if(t==='h'){ if(!SVSK.open) svSkOpen(); return; } if(SVSK.open) svSkClose(true); return g0.apply(this,arguments); }; }
{ const w=f0=>function(){ if(SVSK.open&&CUR==='surv') svSkClose(true); return f0.apply(this,arguments); }; svInvOpen=w(svInvOpen); svCraftOpen=w(svCraftOpen); svMsOpen=w(svMsOpen); }   /* embrulha pelo nome: as funções não ficam em window */
addEventListener('keydown',e=>{ if(CUR!=='surv') return; const typing=(typeof CON!=='undefined'&&CON.open)||(typeof CHAT!=='undefined'&&CHAT.open); if(typing) return;
  if(SVSK.open){ if(e.code==='Escape'||e.code==='KeyU'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat&&performance.now()-SVSK.t0>200) svSkClose(); return; }
    if(e.code==='Tab'||e.code==='KeyI'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat){ svSkClose(true); svInvOpen(null); } return; }
    if(e.code==='KeyK'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat){ svSkClose(true); svCraftOpen(); } return; }
    if(e.code==='KeyJ'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat){ svSkClose(true); svMsOpen(); } return; } return; }
  if(e.code==='KeyU'&&!e.repeat&&G.state==='playing'&&!P.down&&!(typeof RISK!=='undefined'&&RISK.open)){ const other=(typeof SVI!=='undefined'&&SVI.open)||SVCR.open||SVMS.open; e.preventDefault(); e.stopImmediatePropagation();
    if(other){ try{ if(SVI.open) svInvClose(true); }catch(_){} try{ svCraftClose(true); }catch(_){} try{ svMsClose(true); }catch(_){} } svSkOpen(); } },true);
try{ const i=KB_ACT.findIndex(a=>a[0]==='KeyJ'); KB_ACT.splice(i+1,0,['KeyU','Habilidades (Sobrevivência)']); kbRender(); }catch(e){}
{ const np=v9NoPause; v9NoPause=function(){ return SVSK.open||np.apply(this,arguments); }; }
{ const go=gameOver; gameOver=function(){ if(CUR==='surv') svSkClose(true); return go.apply(this,arguments); }; }
{ const sm=setMap; setMap=function(k){ if(k!=='surv') svSkClose(true); return sm.apply(this,arguments); }; }
addEventListener('resize',()=>{ if(SVSK.open) svSkFit(); });
v9On('always',()=>{ const h=document.getElementById('svhint'); if(h&&CUR==='surv'&&h._sv===6){ h._sv=7; h.textContent='M · mapa   Tab · mochila   K · fabricar   J · missões   U · habilidades   B · construir   Q · roda   O · câmera'; } });

/* ---------------- campanha: começar, salvar e carregar ---------------- */
function svSkFresh(){ Object.assign(SVSK,{xp:0,lv:0,pts:0,sk:{},seen:null,day:-1,sw:-1,adr:0}); svSkApply(); }
{ const b0=svBegin; svBegin=function(){ svSkFresh(); svSkClose(true); return b0.apply(this,arguments); }; }
{ const s0=svSaveData; svSaveData=function(){ const d=s0.apply(this,arguments); try{ if(d) d.skl={xp:SVSK.xp,lv:SVSK.lv,pts:SVSK.pts,sk:SVSK.sk,seen:SVSK.seen,day:SVSK.day,sw:SVSK.sw}; }catch(e){} return d; }; }
{ const l0=svLoadApply; svLoadApply=function(d){ const r=l0.apply(this,arguments); try{ const k=d&&d.skl; if(k){ SVSK.xp=k.xp|0; SVSK.lv=k.lv|0; SVSK.pts=k.pts|0; SVSK.sk={}; for(const id in (k.sk||{})) if(SKBY[id]) SVSK.sk[id]=Math.min(SKBY[id].max,k.sk[id]|0);
      SVSK.seen=Array.isArray(k.seen)?k.seen.slice():null; SVSK.day=k.day!=null?k.day:-1; SVSK.sw=k.sw!=null?k.sw:-1; } svSkApply(); }catch(e){ console.warn('[Bunker] habilidades: carregar',e); } return r; }; }
CMDS.sv_xp={cheat:1,d:'sv_xp <n> · dá experiência (Sobrevivência)',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } svSkXp(+a[0]||200,'Console'); cprint(`nível ${SVSK.lv+1} · ${SVSK.xp}/${svSkNeed(SVSK.lv)} XP · ${SVSK.pts} pontos`); }};
CMDS.sv_pontos={cheat:1,d:'sv_pontos <n> · dá pontos de habilidade',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; } svSkGive(+a[0]||5,'Console'); }};
CMDS.sv_hab={cheat:1,d:'sv_hab [reset] · lista as habilidades aprendidas; reset devolve os pontos',f:a=>{ if(CUR!=='surv'){ cprint('Entre na sobrevivência primeiro.','err'); return; }
  if(a[0]==='reset'){ SVSK.pts+=svSkSpent(); SVSK.sk={}; svSkApply(); if(SVSK.open) svSkDraw(); cprint('Pontos devolvidos: '+SVSK.pts); return; }
  const L=SKL.filter(s=>SVSK.sk[s.id]).map(s=>`${s.n} ${SVSK.sk[s.id]}/${s.max}`); cprint(L.length?L.join(' · '):'Nenhuma habilidade aprendida.'); cprint(`nível ${SVSK.lv+1} · ${SVSK.pts} pontos livres`); }};
