/* ==== B9 — recuo das armas na terceira pessoa (só visual, pedido 04/12) ====
   Antes o AP dava um tranco de ~1 cm e ~1° na arma: não se via. Agora cada tiro mexe o corpo inteiro, por molas:
   - arma: vai para trás no ombro (kb), o cano sobe (cl) e desvia um pouco para o lado (yw) e gira (rl), com sorteio por tiro;
   - tronco: o ombro da arma é empurrado para trás (tw) e o peito recua (ch) — a arma e as mãos vão junto (IK do AP);
   - cabeça: pisca/afasta um pouco (hd);
   - rajada: o cano vai subindo devagar enquanto atira (ac) e volta quando para.
   Mirando o recuo do cano é menor (arma apoiada), agachado menor ainda, andando um pouco maior. Não mexe na mira, nas balas
   nem na câmera: é só a animação do personagem. Vale para o próprio jogador e para os amigos no cooperativo (pelo
   rp.recoilT que o jogo já marca quando o amigo atira). As molas ficam no SVTP.J de cada avatar (o B1 troca por avatar). */

const SVK9={pend:0,on:true,last:0,g:1.65};   /* g = força geral (04/12: "mais recuo dos braços") */
/* kb m · cl rad · yw rad · rl rad · ch rad · tw rad · hd rad · ac rad por tiro (rajada) */
const SVK9_P={
  pistol:{kb:.045,cl:.20,yw:.035,rl:.06,ch:.022,tw:.035,hd:.03,ac:0},
  smg:{kb:.022,cl:.065,yw:.03,rl:.02,ch:.012,tw:.015,hd:.012,ac:.012},
  rifle:{kb:.035,cl:.09,yw:.025,rl:.022,ch:.022,tw:.026,hd:.018,ac:.01},
  shotgun:{kb:.085,cl:.24,yw:.04,rl:.05,ch:.075,tw:.06,hd:.06,ac:0},
  heavy:{kb:.06,cl:.11,yw:.025,rl:.02,ch:.045,tw:.04,hd:.03,ac:.008}};
const SVK9_ID={python:{m:1.45},db:{m:1.25},kar98k:{kb:.07,cl:.16,yw:.02,rl:.03,ch:.06,tw:.05,hd:.05,ac:0},ptrs:{kb:.12,cl:.22,yw:.02,rl:.03,ch:.11,tw:.08,hd:.08,ac:0},
  mg42:{kb:.05,cl:.075,yw:.035,rl:.02,ch:.035,tw:.03,hd:.02,ac:.012},xbow:{kb:.02,cl:.05,yw:.01,rl:.01,ch:.01,tw:.01,hd:.01,ac:0}};
function svK9Prof(w,cls){ const b=SVK9_P[cls]||SVK9_P.rifle, o=SVK9_ID[w]; if(!o) return b; if(o.m){ const r={}; for(const k in b) r[k]=b[k]*(k==='ac'?1:o.m); return r; } return Object.assign({},b,o); }
/* mola: o AP integra (svTpM) para o alvo; aqui só soma velocidade. Pico ≈ 0,52·v/w (amortecimento ~0,5) */
function svK9Kick(key,peak,w){ const J=SVTP.J; const s=J[key]||(J[key]={x:0,v:0}); s.v+=peak*(SVK9.g||1)*w/0.52; }
const SVK9_W={b:30,c:15,y:16,z:16,ch:17,tw:15,hd:18};
function svK9Shot(rp,w,cls){ const P=svK9Prof(w,cls), S=SVTP.fake||{}, ads=(rp&&rp._k9ads)||0, cr=(rp&&rp._k9cr)||0, mv=(rp&&rp._k9mv)||0;
  const kc=(1-0.35*ads)*(1-0.25*cr)*(1+0.12*mv), kb=(1-0.2*ads)*(1-0.15*cr), rs=Math.random()<0.5?-1:1, r1=0.55+Math.random()*0.45;
  svK9Kick('k9b',P.kb*kb,SVK9_W.b); svK9Kick('k9c',P.cl*kc*(0.9+Math.random()*0.2),SVK9_W.c);
  svK9Kick('k9y',P.yw*rs*r1,SVK9_W.y); svK9Kick('k9z',P.rl*(Math.random()<0.7?1:-1)*r1,SVK9_W.z);
  svK9Kick('k9ch',P.ch*kb,SVK9_W.ch); svK9Kick('k9tw',P.tw*kb,SVK9_W.tw); svK9Kick('k9hd',P.hd,SVK9_W.hd);
  const J=SVTP.J; J.k9acc=Math.min(0.16,(J.k9acc||0)+P.ac*kc); J.k9accT=0.14; }
/* local: o tiro de verdade (gancho fire) · amigos: o rp.recoilT que o jogo marca */
v9On('fire',()=>{ if(CUR==='surv'&&typeof tpsLive==='function'&&tpsLive()) SVK9.pend++; });
function svK9Mine(rp){ return !!rp&&rp.peer==='_tps'; }   /* no B1 o TPS.rp é trocado pelo do amigo enquanto ele é animado */
function svK9Poll(rp,w,cls){ if(!SVK9.on) return; if(svK9Mine(rp)&&!SVTP.fake){ while(SVK9.pend>0){ SVK9.pend--; svK9Shot(rp,w,cls); } rp._k9r=rp.recoilT||0; return; }
  const r=rp.recoilT||0; if(r>(rp._k9r||0)+0.02) svK9Shot(rp,w,cls); rp._k9r=r; }

/* tronco: chamado pelo AP logo antes de medir o peito (a arma e as mãos se acertam depois pelo IK).
   Rotação no espaço do personagem (x = esquerda, y = cima, z = frente), passada para o osso do peito */
const _k9q=new THREE.Quaternion(), _k9p=new THREE.Quaternion(), _k9g=new THREE.Quaternion(), _k9e=new THREE.Euler();
/* o AP nem sempre reescreve o peito/cabeça a cada quadro: o desvio do quadro anterior é desfeito antes (senão acumula e gira) */
function svK9Apply(rp,key,bone,qLocalW){ const st=rp[key]; if(st&&bone.quaternion.equals(st.after)) bone.quaternion.premultiply(st.inv);
  if(!qLocalW){ rp[key]=null; return; }
  bone.parent.getWorldQuaternion(_k9p); const inv=_k9p.clone().invert(); const dl=inv.multiply(qLocalW).multiply(_k9p);
  bone.quaternion.premultiply(dl); rp[key]={inv:dl.clone().invert(),after:bone.quaternion.clone()}; }
function svK9Chest(rp,up,mir,cls,dt,A){ try{ rp._k9ads=A.ads||0; rp._k9cr=A.cr||0; rp._k9mv=A.mv||0; svK9Poll(rp,rp.w,cls);
    const ch=svTpM('k9ch',0,dt,SVK9_W.ch,0.5), tw=svTpM('k9tw',0,dt,SVK9_W.tw,0.48), hd=svTpM('k9hd',0,dt,SVK9_W.hd,0.5);
    const J=SVTP.J; if(J.k9accT>0) J.k9accT-=dt; else if(J.k9acc>0) J.k9acc=Math.max(0,J.k9acc-dt*0.45);
    const acc=J.k9acc||0, hdB=rp.parts&&rp.parts.head;
    if(Math.abs(ch)+Math.abs(tw)+acc<1e-4){ svK9Apply(rp,'_k9u',up,null); if(hdB) svK9Apply(rp,'_k9h',hdB,null); return; }
    rp.g.getWorldQuaternion(_k9g); const gi=_k9g.clone().invert();
    /* peito recua (topo para trás = rotação negativa no eixo da esquerda) e o ombro da arma vai para trás */
    _k9q.setFromEuler(_k9e.set(-(ch+acc*0.25),-mir*tw,mir*tw*0.3,'YXZ'));
    svK9Apply(rp,'_k9u',up,_k9g.clone().multiply(_k9q).multiply(gi));
    /* cabeça: afasta um pouco do tiro */
    if(hdB){ hdB.updateMatrixWorld(true); _k9q.setFromEuler(_k9e.set(-hd*0.8,mir*hd*0.4,0,'YXZ')); svK9Apply(rp,'_k9h',hdB,Math.abs(hd)>1e-4?_k9g.clone().multiply(_k9q).multiply(gi):null); } }catch(e){} }
/* arma: chamado pelo AP no lugar do recuo antigo (pose no espaço do personagem) */
const _k9v=new THREE.Vector3();
function svK9Gun(pose,mir,dt){ const b=svTpM('k9b',0,dt,SVK9_W.b,0.5), c=svTpM('k9c',0,dt,SVK9_W.c,0.42), y=svTpM('k9y',0,dt,SVK9_W.y,0.5), z=svTpM('k9z',0,dt,SVK9_W.z,0.5), acc=SVTP.J.k9acc||0;
  if(Math.abs(b)+Math.abs(c)+Math.abs(y)+Math.abs(z)+acc<1e-5) return;
  _k9v.set(0,0,1).applyQuaternion(pose.q); pose.p.addScaledVector(_k9v,-b); pose.p.y+=c*0.05;   /* para trás e um pouco para cima */
  pose.q.multiply(_k9q.setFromEuler(_k9e.set(-(c+acc),mir*y,mir*z,'YXZ'))); }

CMDS.sv_recuo={d:'sv_recuo [0|1|teste] · recuo das armas na terceira pessoa (teste = 5 tiros falsos)',f:a=>{ const v=a[0];
  if(v==='teste'){ let n=0; const iv=setInterval(()=>{ SVK9.pend++; if(++n>=5) clearInterval(iv); },140); cprint('5 tiros de teste.'); return; }
  if(v==='0'||v==='1') SVK9.on=v==='1'; cprint('Recuo na terceira pessoa: '+(SVK9.on?'ligado':'desligado')); }};
