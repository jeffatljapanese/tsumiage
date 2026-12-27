// how often a name shows right and an ordinary word shows as one, through the app's own code. node blind.mjs REPO FILE [even|odd|all] [v]
import fs from 'node:fs';import {mk} from './core2.mjs';const [,,repo,file,half='all',v]=process.argv;const b=await mk(repo);const H=x=>x.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)),J=b.X.jn;
const R={},add=(k,q)=>{(R[k]=R[k]||{})[q]=(R[k][q]||0)+1};const bad=[],fp=[],ord={M:0,N:0},also={M:0,N:0};
const L=fs.readFileSync(file,'utf8').trim().split('\n').map((l,i)=>[i,l]).filter(([i])=>half==='all'||(half==='even')===(i%2===0));
for(const [i,l] of L){const [c,t]=l.split('\t');let s='',p=0;const G=[];for(const m of t.matchAll(/\[([^|\]]+)\|([^|\]]+)\|([sgp])\]/g)){s+=t.slice(p,m.index);G.push([s.length,m[1].length,m[2],m[3]]);s+=m[1];p=m.index+m[0].length}s+=t.slice(p);
 const T=await b.X.mnTok(s,b.lk);
 for(const [p,n,r,k] of G){const x=T.find(t=>t[0]<=p&&t[0]+t[1]>p),w=s.substr(p,n);let q;
  if(!x)q='nothing opens';else{const V=b.X.dView(x[2]),same=x[0]===p&&x[1]===n,proper=/^[A-Z]/.test(V.senses[0][2]);
   if(same&&(x[2].nm||proper))q=H(V.r)===H(r)?'right':V.reads.some(y=>H(y)===H(r))?'name, other reading first':'name, reading missing';else if(same)q=J&&J.jnAlso(s,T,p,n)?'word first, name second':'shown as a word';else q=x[2].nm?'other cut':'shown as a word'}
  add(c+' '+(k==='p'?'place':'person'),q);if(q!=='right')bad.push(c+k+' '+q+': '+s.slice(Math.max(0,p-6),p)+'【'+w+'|'+r+'】'+s.slice(p+n,p+n+6)+(x?' > '+s.substr(x[0],x[1])+' '+b.X.dView(x[2]).r:''))}
 for(const t of T){const f=s.substr(t[0],t[1]),g=G.some(g=>g[0]<t[0]+t[1]&&g[0]+g[1]>t[0]);if(g||!/[一-鿿々ァ-ヺ]/.test(f))continue;ord[c]++;if(t[2].nm)fp.push(c+' '+s.slice(Math.max(0,t[0]-6),t[0])+'【'+f+'】'+s.slice(t[0]+t[1],t[0]+t[1]+6));else if(J&&J.jnAlso(s,T,t[0],t[1]))also[c]++}}
for(const k in R){const t=Object.values(R[k]).reduce((a,b)=>a+b);console.log(k,t,Object.entries(R[k]).sort((a,b)=>b[1]-a[1]).map(([q,n])=>q+' '+n+' ('+Math.round(100*n/t)+')').join(', '))}
console.log('ordinary words with kanji or katakana',ord,'shown as a name',fp.length,'name offered second',also);if(v){console.log(bad.join('\n'));console.log('FP\n'+fp.join('\n'))}process.exit(0)
