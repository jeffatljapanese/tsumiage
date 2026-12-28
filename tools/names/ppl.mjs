// full names from JMnedict in plain sentences. node ppl.mjs REPO N seed [v]
import fs from 'node:fs';import {mk} from './core2.mjs';const [,,repo,n0,sd='1',v]=process.argv,N=+n0;const P=JSON.parse(fs.readFileSync('people.json','utf8'));let z=+sd;const rnd=()=>(z=(z*1103515245+12345)&0x7fffffff)/0x7fffffff;
const b=await mk(repo),S=[x=>x+'は有名だ。',x=>x+'の本を読んだ。',x=>'これは'+x+'が作った。',x=>'監督　'+x,x=>x];const q={both:0,sur:0,giv:0,n:0},bad=[],why={};
const jn=b.X.jn;for(let i=0;i<N;i++){const [w,c,r]=P[Math.floor(rnd()*P.length)];const k=Math.floor(rnd()*S.length),s=S[k](w),o=s.indexOf(w);const T=await b.X.mnTok(s,b.lk);q.n++;
 const g=T.filter(t=>t[0]>=o&&t[0]+t[1]<=o+w.length),cov=g.reduce((a,t)=>a+t[1],0)===w.length&&g.every(t=>t[2].nm);const got=g.map(t=>b.X.dView(t[2]).r).join('').replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96));
 const all=cov&&r.includes(got);if(all)q.both++;else{const y=cov?'reading':g.length?'part':'nothing';why[y]=(why[y]||0)+1;bad.push(y+' '+s+' '+r+' > '+T.map(t=>s.substr(t[0],t[1])+(t[2].nm?'*':'')+b.X.dView(t[2]).r).join('|'))}}
console.log(repo.split('/').pop(),q.both+'/'+q.n,why);if(v)console.log(bad.slice(0,+v).join('\n'));process.exit(0)
