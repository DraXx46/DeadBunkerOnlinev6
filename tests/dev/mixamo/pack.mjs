import fs from 'fs';
const A=JSON.parse(fs.readFileSync(process.argv[2]));
const map={'Standard Walk':'wF','Walking Backwards':'wB','Left Strafe Walking':'wL','Right Strafe Walking':'wR','Jogging':'jF','Standard Run':'rF','Running Backward':'rB','Left Strafe':'rL','Right Strafe':'rR','Crouch Walk Forward':'cF','Crouch Walk Back':'cB','Crouch Walk Left':'cL','Crouch Walk Right':'cR','Crouch Idle':'cI','Idle':'iA','Breathing Idle':'iB'};
const out={v:1,fps:A.fps,use:A.use,clips:{}};
for(const [k,c] of Object.entries(A.clips)){ const id=map[k]; if(!id){ console.log('sem id',k); continue; }
  const q=new Int16Array(c.q.length); c.q.forEach((v,i)=>q[i]=Math.round(Math.max(-1,Math.min(1,v))*32767));
  const h=new Int16Array(c.h.length); c.h.forEach((v,i)=>h[i]=Math.round(v*1000));
  out.clips[id]={src:k,n:c.n,p:c.p,spd:c.spd,cyc:c.cyc,off:c.off,q:Buffer.from(q.buffer).toString('base64'),h:Buffer.from(h.buffer).toString('base64')}; }
fs.writeFileSync(process.argv[3],JSON.stringify(out)); console.log((fs.statSync(process.argv[3]).size/1024).toFixed(0),'KB',Object.keys(out.clips).length,'clips');
