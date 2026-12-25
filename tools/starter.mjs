// Makes dict/starter.json: the Genki word index (dict/genki.json) matched to the dictionary the same way Add a word list does it.
// First step for dict/starter.json: node starter.mjs REPO REPO/index.html writes gen.json, then tools/starter.py finishes it.
// Needs puppeteer-core, @sparticuz/chromium and the test harness b.mjs (it serves the repo and runs code in the page).
import {start,sleep} from './b.mjs';import fs from 'node:fs';
const [,,repo,index]=process.argv,S=await start(repo,index),D=await S.device();
const out=await D.ev(`(async()=>{st.srs={kf:0};const g=await wlGenki();const its=g.map((e,i)=>[e,i]).sort((a,b)=>a[0][2]-b[0][2]||a[0][3]-b[0][3]||a[1]-b[1]).map(([e])=>{const w=wlClean(e[0]),r=wlClean(e[1]),b=wlBare(e[0]);return{w,r:r===w?'':r,b:b!==w?b:'',m:'',s:'',o:e[0],x:e[4]||'',l:e[2],q:e[5]||0}});
 const res=await wlAdd(its,'genki',it=>it.l);await kjLoad();
 return{res,w:sLive().sort((a,b)=>a.a-b.a).map(c=>[c.w,c.r,c.m,+c.src,c.seq,c.n,kjAny(c.w)?kjOrder(c.w).join(''):''])}})()`);
fs.writeFileSync('gen.json',JSON.stringify(out));console.log(out.res,out.w.length,D.errs);await S.stop();process.exit(0)
