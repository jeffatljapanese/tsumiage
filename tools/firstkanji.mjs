// Matches the words of tools/firstkanji.json to the dictionary, the way Add a word list does it. First step for the First kanji deck in dict/starter.json:
// node firstkanji.mjs REPO REPO/index.html writes gen.json, then tools/firstkanji.py finishes it. Needs the same harness as tools/starter.mjs.
import {start} from './b.mjs';import fs from 'node:fs';
const [,,repo,index]=process.argv,S=await start(repo,index),D=await S.device(),src=JSON.parse(fs.readFileSync(repo+'/tools/firstkanji.json','utf8'));
const L=src.levels.map(x=>x.w.split(',').map(y=>y.split(' ')));
const out=await D.ev(`(async()=>{st.srs={kf:0};await kjLoad();const its=${JSON.stringify(L)}.flatMap((l,i)=>l.map(e=>{const w=wlClean(e[0]),r=wlClean(e[1]),b=wlBare(e[0]);return{w,r:r===w?'':r,b:b!==w?b:'',m:'',s:'',o:e[0],x:'',l:i+1,q:0}}));
 const res=await wlAdd(its,'genki',it=>it.l);
 return{res,w:sLive().sort((a,b)=>a.a-b.a).map(c=>[c.w,c.r,c.m,+c.src,c.seq,c.n,kjAny(c.w)?kjOrder(c.w).join(''):'']),kj:${JSON.stringify(src.levels.map(x=>x.k))}.map(s=>[...s].map(k=>[k,KJD[k]?KJD[k][0]:0,KJD[k]?KJD[k][3]:0,KJD[k]?kjOrder(k).join(''):'']))}})()`);
fs.writeFileSync('gen.json',JSON.stringify(out));console.log(JSON.stringify(out.res),out.w.length,D.errs);
await S.stop();process.exit(0)
