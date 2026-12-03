/* ================= v9 · SOBREVIVÊNCIA: INTERAÇÕES NA TERCEIRA PESSOA (AW) =================
   O corpo da terceira pessoa (AP) agora mostra o que o jogador está fazendo com as mãos, no estilo do Arc Raiders:
   · revistar (mochila aberta num móvel/monte): vira para o móvel, agacha se ele for baixo e as duas mãos remexem lá dentro
   · abrir/fechar porta: estica a mão até a maçaneta e empurra (ou puxa) a folha
   · porta trancada: agarra a maçaneta e chacoalha
   · pegar do chão: agacha e as mãos vão ao chão
   Com arma de fogo só a mão de apoio trabalha (a outra segura a arma). O AP chama svTpIaState/svTpIaArms */
const SVTPI={type:'',t:0,dur:0,x:0,z:0,y:1,low:0,c:null,w:0};
function svTpIaSet(type,x,z,y,dur,low){ Object.assign(SVTPI,{type,t:0,dur,x,z,y,low:low||0}); }
/* estado para o AP: peso (entra/sai suave), agachar, direção para virar */
function svTpIaState(dt){ const I=SVTPI; if(!I.type) { I.w=Math.max(0,I.w-dt*5); return null; }
  I.t+=dt; let on=true;
  if(I.type==='search'||I.type==='ground'){ on=typeof SVI!=='undefined'&&SVI.open&&(!I.c||SVI.cont===I.c); }
  else if(I.t>=I.dur) on=false;
  if(!on||P.down){ I.type=''; I.c=null; return null; }
  I.w=Math.min(1,I.w+dt*6); const face=Math.atan2(-(I.x-P.pos.x),-(I.z-P.pos.z));
  return {type:I.type,t:I.t,k:I.dur?clamp(I.t/I.dur,0,1):0,x:I.x,z:I.z,y:I.y,low:I.low*I.w,w:I.w,face}; }
/* mãos */
function svTpIaArms(rp,parts,ia,gunOn,aP,aS,dt){ const g=rp.g; g.updateMatrixWorld(true);
  const W=new THREE.Vector3(ia.x,(ia.fy!=null?ia.fy:floorAt(ia.x,ia.z))+ia.y,ia.z), L=g.worldToLocal(W.clone());
  const d=Math.hypot(L.x,L.z), mx=0.48; if(d>mx){ L.x*=mx/d; L.z*=mx/d; } L.z=Math.max(L.z,0.22);
  const down=new THREE.Vector3(0,-1,0), side=new THREE.Vector3(1,0,0).transformDirection(g.matrixWorld), back=new THREE.Vector3(0,0,-1).transformDirection(g.matrixWorld);
  const reach=(arm,lx,ly,lz,w)=>{ if(w<0.01) return; const T=new THREE.Vector3(lx,ly,lz); g.localToWorld(T); const sx=Math.sign(arm.position.x)||1;
    const pole=down.clone().addScaledVector(side,0.7*sx).addScaledVector(back,0.4); svTpReach(rp,arm,T,pole,w); };
  const t=ia.t, w=ia.w, ez=svTpEase, kOf=(a,b,x)=>clamp((x-a)/(b-a),0,1);
  if(ia.type==='search'||ia.type==='ground'){ /* as duas mãos remexem, alternando; o tronco inclina para dentro do móvel */
    const ln=(ia.y>1.05?0.04:ia.y>0.55?0.32:0.18)*w; parts.chest.rotation.x+=ln; g.updateMatrixWorld(true); L.z=Math.min(L.z,0.38);
    for(const [arm,i] of [[aP,0],[aS,1]]){ if(gunOn&&arm===aP) continue; const sx=Math.sign(arm.position.x)||1;
      const zz=L.z+0.07*Math.sin(t*6.5+i*Math.PI)+0.03, yy=L.y+0.05*Math.sin(t*4.9+i*2.1)+0.03*Math.abs(Math.sin(t*9+i)), xx=L.x*0.5+sx*0.13+0.04*Math.sin(t*3.7+i*1.3);
      reach(arm,xx,yy,zz,w); svTpFing(arm,[0.3+0.3*Math.abs(Math.sin(t*7+i)),0.25+0.5*Math.abs(Math.sin(t*6+i)),0.3+0.5*Math.abs(Math.sin(t*6.3+i)),0.35+0.4*Math.abs(Math.sin(t*5.8+i)),0.4]); }
    return; }
  const arm=gunOn?aS:aP, sx=Math.sign(arm.position.x)||1, k=ia.k;
  if(ia.type==='door'){ /* estica, empurra e solta */
    const r=ez(kOf(0,0.35,k)), push=ez(kOf(0.3,0.7,k)), rel=ez(kOf(0.7,1,k)); const ww=w*r*(1-rel);
    parts.chest.rotation.x+=0.1*ww; g.updateMatrixWorld(true); reach(arm,sx*0.1,1.06,0.38+0.12*push,ww); svTpFing(arm,[0.2,0.15,0.2,0.25,0.3]); parts.chest.rotation.x+=0.08*push*(1-rel); return; }
  if(ia.type==='rattle'){ /* maçaneta trava: chacoalha */
    const r=ez(kOf(0,0.25,k)), rel=ez(kOf(0.8,1,k)), sh=Math.sin(t*38)*0.022*kOf(0.25,0.4,k)*(1-rel);
    reach(arm,sx*0.12,0.98+sh,0.38+sh*0.5,w*r*(1-rel)); svTpFing(arm,[0.8,0.9,0.95,0.95,0.95]); return; }
}
/* gatilhos */
/* altura de onde as mãos remexem por tipo de móvel (alto: em pé; médio: inclina; baixo: agacha) */
const SVTPI_H={geladeira:[1.1,0],guarda_roupa:[1.15,0],armario_coz:[1.2,0],banheiro:[1.15,0],armario_pol:[1.1,0],arsenal_pol:[1.1,0],armario_bomb:[1.1,0],armario_med:[1.1,0],armario_esc:[1.1,0],armario_mil:[1.1,0],
  prateleira:[1.0,0],prateleira_merc:[0.95,0],prateleira_farm:[0.95,0],prateleira_mun:[0.95,0],geladeira_bar:[1.0,0],arquivo:[0.85,0.1],
  balcao:[0.88,0.1],mesa:[0.78,0.15],vitrine:[0.9,0.1],bancada:[0.88,0.1],comoda:[0.7,0.3],cacamba:[0.95,0],cacamba_lixo:[0.95,0],porta_malas:[0.75,0.15],
  caixa_ferr:[0.25,0.9],caixote:[0.4,0.8],lixeira:[0.55,0.5]};
{ const s0=svcSearch; svcSearch=function(c){ const r=s0.apply(this,arguments); try{ if(c&&CUR==='surv'){ const H=SVTPI_H[c.type]||[0.6,0.45];
      svTpIaSet('search',c.ix!=null?(c.x+c.ix)/2:c.x,c.iz!=null?(c.z+c.iz)/2:c.z,H[0],0,H[1]); SVTPI.c=c; } }catch(e){} return r; }; }
{ const o0=svInvOpen; svInvOpen=function(cont){ const r=o0.apply(this,arguments); try{ if(CUR==='surv'&&SVI.open&&SVI.cont&&!SVTPI.type){ const c=SVI.cont;
      if(c.x!=null&&(c.virt||c.type==='chao'||SVC.piles.indexOf(c)>=0)){ svTpIaSet('ground',c.x,c.z,0.12,0,0.95); SVTPI.c=c; } } }catch(e){} return r; }; }
{ const d0=svDoorToggle; svDoorToggle=function(p){ try{ if(p&&CUR==='surv') svTpIaSet('door',(p.gx+0.5)*S,(p.gz+0.5)*S,1.0,0.6,0); }catch(e){} return d0.apply(this,arguments); }; }
if(typeof svDrRattle==='function'){ const r0=svDrRattle; svDrRattle=function(x,z){ try{ if(CUR==='surv') svTpIaSet('rattle',x,z,1.0,0.7,0); }catch(e){} return r0.apply(this,arguments); }; }
v9On('reset',()=>{ SVTPI.type=''; SVTPI.c=null; SVTPI.w=0; });
