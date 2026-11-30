/* ================= v9 · SOBREVIVÊNCIA · PULAR CERCA COM ANIMAÇÃO =================
   · espaço perto de uma cerca (olhando para ela, até 1,5 m) faz o Sargento pular: chega, agarra, sobe, passa por cima e cai do outro lado
   · cerca de ripas: 1,2 s; alambrado (mais alto): 2,4 s
   · a câmera acompanha (abaixa olhando a cerca, inclina ao passar a perna, tranco ao cair); sem arma as duas mãos agarram a cerca,
     com arma ela abaixa e volta depois. Durante o pulo não dá para atirar, bater, usar item nem abrir o inventário
   · se do outro lado não tiver chão livre, não pula (volta ao pulo normal) */
const SVV={on:false,t:0,dur:1.2,a:null,b:null,h:1.1,ax:'z',roll:1,landed:false,gunWas:true};
{ const F=HFF, R0=[0.12,-0.15,-0.31,-1.25,-0.2,0.35,F,1.1,0], L0=[-0.12,-0.15,-0.31,-1.25,0.2,-0.35,F,1.1,0];
  const RG=[0.2,-0.3,-0.48,-1.95,-0.05,0.15,F,1.25,0], LG=[-0.2,-0.3,-0.48,-1.95,0.05,-0.15,F,1.25,0];
  const RP=[0.2,-0.44,-0.3,-2.35,-0.05,0.1,F,1.25,0], LP=[-0.2,-0.44,-0.3,-2.35,0.05,-0.1,F,1.25,0];
  const RL=[0.26,-0.34,-0.22,-1.6,-0.3,0.5,F,1.0,0], LL=[-0.26,-0.36,-0.24,-1.6,0.3,-0.5,F,1.0,0];
  for(const [key,dur] of [['svpular',1.2],['svpular2',2.4]]) HQ[key+'.a']={sv:1,dur,fx:'none',
    R:[[0,R0],[0.18,RG],[0.3,RG],[0.55,RP],[0.72,RP],[0.86,RL],[1,R0]],
    L:[[0,L0],[0.2,LG],[0.32,LG],[0.57,LP],[0.7,LP],[0.84,LL],[1,L0]]}; }
function svVaultFind(){ if(CUR!=='surv') return null; const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw); const ax=Math.abs(fx)>Math.abs(fz)?'x':'z', sg=ax==='x'?Math.sign(fx):Math.sign(fz);
  if(Math.abs(ax==='x'?fx:fz)<0.6) return null;   /* de lado para a cerca não pula */
  for(const d of [0.5,0.9,1.3]){ const cx=Math.floor((P.pos.x+(ax==='x'?sg*d:0))/S), cz=Math.floor((P.pos.z+(ax==='z'?sg*d:0))/S); const c=at(cx,cz);
    if(c!=='k'&&c!=='.') return null; if(c!=='k') continue; const u=cx-SV.OX, v=cz; if(u<0||v<0||u>=SV.CW||v>=SV.CH||SV.SK[v*SV.CW+u]!==SVS.fence) return null;
    const k=v*SV.CW+u, chain=SV.GK[k]===SVG.conc||SV.GK[k]===SVG.road; const line=ax==='x'?cx*S+S/2:cz*S+S/2;
    const side=(ax==='x'?P.pos.x:P.pos.z)<line?-1:1; if(side!==-sg) return null;
    const keep=ax==='x'?clamp(P.pos.z,cz*S+0.35,cz*S+S-0.35):clamp(P.pos.x,cx*S+0.35,cx*S+S-0.35);
    const tgt=line+sg*0.95; const tx=ax==='x'?tgt:keep, tz=ax==='z'?tgt:keep; const lx=Math.floor(tx/S), lz=Math.floor(tz/S);
    const lc=at(lx,lz); if((lc!=='.'&&!(lx===cx&&lz===cz))||(typeof propCell!=='undefined'&&propCell[lz*MW+lx])) return null;   /* cai na metade de lá da própria célula da cerca ou numa célula livre */
    const sx=ax==='x'?line-sg*0.55:keep, sz=ax==='z'?line-sg*0.55:keep;
    return {ax,sg,chain,line,a:{x:P.pos.x,z:P.pos.z},m:{x:sx,z:sz},b:{x:tx,z:tz}}; }
  return null; }
function svVaultStart(f){ Object.assign(SVV,{on:true,t:0,dur:f.chain?2.4:1.2,h:f.chain?1.4:1.1,a:f.a,m:f.m,b:f.b,ax:f.ax,roll:Math.random()<0.5?-1:1,landed:false,grunt:false});
  IN.edges.delete('jump'); P.vy=0; Wp.reloading=false; IN.ads=false; try{ if(typeof INS!=='undefined') INS.on=false; if(VMA.on) vmaStop(true); }catch(e){}
  if(svUnarmed()){ SVH.cd=SVV.dur; SVH.dur=SVV.dur; SVH.hit=true; SVH.hitAt=1e9; SVH.t=0; SVH.style='pular'; SVH.idle=false; svHandsPlay(f.chain?'svpular2':'svpular'); }
  else { SVV.gunWas=vmRoot.visible; vmRoot.visible=false; Wp.knifeOut=false; }
  try{ Snd.sample(f.chain?'door_metal':'wood_break',{vol:0.18,rate:f.chain?1.8:2.2}); }catch(e){} }
function svVaultEnd(){ SVV.on=false; P.y=0; P.vy=0; P.pos.x=SVV.b.x; P.pos.z=SVV.b.z;
  if(!svUnarmed()){ vmRoot.visible=true; Wp.swapT=Math.max(Wp.swapT,0.4); try{ Snd.place(); }catch(e){} } flowDirty=true; }
const svEase=u=>u<0.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
function svVaultTick(dt){ SVV.t+=dt; const k=Math.min(1,SVV.t/SVV.dur), A=SVV.a, M=SVV.m, B=SVV.b; let x,z,y;
  /* 0–0.25 chega e agarra · 0.25–0.6 sobe até a cerca · 0.6–0.85 passa por cima · 0.85–1 cai do outro lado */
  const O={x:M.x+(B.x-M.x)*0.37,z:M.z+(B.z-M.z)*0.37}, L={x:O.x+(B.x-O.x)*0.85,z:O.z+(B.z-O.z)*0.85}, top=SVV.h-0.62;
  if(k<0.25){ const u=svEase(k/0.25); x=lerp(A.x,M.x,u); z=lerp(A.z,M.z,u); y=0.04*u; }
  else if(k<0.6){ const u=svEase((k-0.25)/0.35); x=lerp(M.x,O.x,u); z=lerp(M.z,O.z,u); y=lerp(0.04,top,u); }
  else if(k<0.85){ const u=svEase((k-0.6)/0.25); x=lerp(O.x,L.x,u); z=lerp(O.z,L.z,u); y=top+Math.sin(u*Math.PI)*0.12-u*0.1; }
  else { const u=(k-0.85)/0.15; x=lerp(L.x,B.x,u); z=lerp(L.z,B.z,u); y=(top-0.1)*(1-u*u); }
  if(!SVV.grunt&&k>0.3){ SVV.grunt=true; try{ Snd.sample(SVV.h>1.2?'door_metal':'wood_break',{vol:0.14,rate:SVV.h>1.2?2.2:2.6}); }catch(e){} }
  P.pos.x=x; P.pos.z=z; P.y=Math.max(0,y); P.vy=0;
  if(k>=1){ if(!SVV.landed){ SVV.landed=true; try{ Snd.sample('jump_land',{vol:0.6})||Snd.step(); }catch(e){} shake(0.1); } svVaultEnd(); } }
/* entrada: espaço perto da cerca começa o pulo (no lugar do pulo alto de antes) */
{ const up0=updatePlayer; updatePlayer=function(dt){
    if(CUR==='surv'&&!SVV.on&&IN.edges.has('jump')&&P.y<=0.001&&P.crouch<0.5&&!P.down&&G.state==='playing'&&!(typeof SVU!=='undefined'&&SVU.it)&&!(typeof SVI!=='undefined'&&SVI.open)){ const f=svVaultFind(); if(f) svVaultStart(f); }
    const r=up0.apply(this,arguments);
    if(SVV.on){ if(CUR!=='surv'||P.down||G.state!=='playing'){ SVV.on=false; P.y=0; vmRoot.visible=true; } else svVaultTick(Math.min(dt||0.016,0.05)); }
    return r; }; }
/* câmera: olha para a cerca subindo, inclina passando a perna, tranco na queda */
{ const vc=v9Cam; v9Cam=function(dt){ const r=vc.apply(this,arguments); if(SVV.on&&CUR==='surv'){ const k=Math.min(1,SVV.t/SVV.dur);
      const look=Math.sin(Math.min(1,k/0.6)*Math.PI*0.5)*(1-smooth(clamp((k-0.55)/0.3,0,1)));
      const over=Math.sin(clamp((k-0.5)/0.4,0,1)*Math.PI); const land=k>0.85?Math.sin((k-0.85)/0.15*Math.PI):0;
      camera.rotation.x-=look*0.32+land*0.08; camera.rotation.z+=over*0.09*SVV.roll; camera.position.y-=land*0.12; } return r; }; }
/* bloqueios durante o pulo */
{ const a0=svAttack; svAttack=function(){ if(SVV.on) return; return a0.apply(this,arguments); }; }
{ const f0=fire; fire=function(){ if(SVV.on&&CUR==='surv') return; return f0.apply(this,arguments); }; }
{ const b0=busy; busy=function(){ if(SVV.on&&CUR==='surv') return true; return b0.apply(this,arguments); }; }
v9On('reset',()=>{ if(SVV.on){ SVV.on=false; P.y=0; try{ vmRoot.visible=true; }catch(e){} } });
CMDS.sv_pular={cheat:1,d:'sv_pular · pula a cerca à frente (teste da animação)',f:()=>{ const f=svVaultFind(); if(f){ svVaultStart(f); cprint('pulando ('+(f.chain?'alambrado':'ripas')+')'); } else cprint('sem cerca à frente'); }};
