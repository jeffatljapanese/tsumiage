// node dump.mjs OUT PART OF set[:max[:agree]] ... : sentences as numbers for the trainer
import fs from 'node:fs';import {lattice} from './lat.mjs';import {allow} from './allow.mjs';const [,,out,part,of,...sets]=process.argv;
const Z=await lattice('/home/claude/tsumiage'),top=new Set(JSON.parse(fs.readFileSync('top.json')));
const HC=new Map(),H=s=>{let h=HC.get(s);if(h===undefined){h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,0x5bd1e995);h^=h>>>13;h>>>=0;if(HC.size>4e5)HC.clear();HC.set(s,h)}return h};
let buf=new Uint32Array(1<<22),k=0;const fd=fs.openSync(out,'w');const flush=()=>{fs.writeSync(fd,Buffer.from(buf.buffer,0,k*4));k=0};let n=0,bad=0,skip=0;
for(const S of sets){const [name,max,ag]=S.split(':');const g=JSON.parse(fs.readFileSync('g_'+name+'.json')),t=JSON.parse(fs.readFileSync('t_'+name+'.json')),N=g.length,step=max&&+max<N?N/+max:1;let c=0;
 for(let j=0;Math.floor(j*step)<N;j++){if(j%of!=part)continue;const i=Math.floor(j*step),o=g[i];if(o.s.length>120)continue;if(ag){const a=new Set(t[i][1]),b=t[i][0];if(b.length!==a.size||!b.every(x=>a.has(x[0]))){skip++;continue}}
  const E=Z.edges(o.s),ok=allow(o,E,t[i]);if(!ok){bad++;continue}n++;c++;if(k>buf.length-200000)flush();
  buf[k++]=o.s.length;buf[k++]=E.length;E.forEach((e,x)=>{const F=spF(o.s,e);buf[k++]=e[0]|(e[0]+e[1])<<8|ok[x]<<16|F.f.length<<20;for(const z of F.o)buf[k++]=H('>'+z);for(const z of F.i)buf[k++]=H('<'+z);for(const z of F.f)buf[k++]=typeof z==='number'?z:H(z)})}
 if(part==0)console.log(name,c*of)}
function spF(s,e){return Z.spFeat(s,e,top)}
flush();fs.closeSync(fd);console.log('part',part,n,'no way',bad,'not agreed',skip);process.exit(0)
