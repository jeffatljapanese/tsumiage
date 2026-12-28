// names in tagged text the list was not made from: precision and recall of name spans, live vs new. node corp.mjs REPO CORPUS N OFFSET
import fs from 'node:fs';import {mk} from './core2.mjs';const [,,repo,c,n,off='0',v]=process.argv;const b=await mk(repo);const X=JSON.parse(fs.readFileSync('X.json')).filter(x=>c.split(',').includes(x.c)).filter((x,i)=>i%7===+off%7).slice(0,+n);
let tp=0,fp=0,fn=0;const bad=[],folk=b.X.ev('typeof jnFolk==="function"?jnFolk:null');let fh=0,ff=0;
for(const x of X){const T=await b.X.mnTok(x.s,b.lk),N=T.filter(t=>t[2].nm),G=x.n||[];for(const t of N){const o=G.some(g=>g[0]<t[0]+t[1]&&g[0]+g[1]>t[0]);o?tp++:fp++;if(!o)bad.push(x.s.slice(Math.max(0,t[0]-8),t[0])+'【'+x.s.substr(t[0],t[1])+'】'+x.s.slice(t[0]+t[1],t[0]+t[1]+6))}
 for(const g of G)if(!N.some(t=>g[0]<t[0]+t[1]&&g[0]+g[1]>t[0]))fn++;
 if(folk)for(const [a,l] of folk(x.s,T)){const o=G.some(g=>g[0]<a+l&&g[0]+g[1]>a);fh++;if(!o){ff++;if(v)console.log('folk',x.s.slice(Math.max(0,a-8),a)+'【'+x.s.substr(a,l)+'】'+x.s.slice(a+l,a+l+6))}}}
console.log(repo.split('/').pop(),c,X.length,'found',tp,'false',fp,'missed',fn,'full',fh,'full false',ff);process.exit(0)
