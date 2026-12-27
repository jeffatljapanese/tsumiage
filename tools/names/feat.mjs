// candidates with features, joined with labels
import fs from 'node:fs';import vm from 'node:vm';const cx=vm.createContext({});vm.runInContext(fs.readFileSync('names.js','utf8')+';globalThis.X={nmCand,NMS,NMH}',cx);const {nmCand,NMS,NMH}=cx.X;
const X=JSON.parse(fs.readFileSync(process.argv[2]||'X.json')),P={};for(const f of [-1,0,1,2,3])P[f]=new Map(Object.entries(JSON.parse(fs.readFileSync('P'+f+'.json'))).map(([w,[p,k]])=>[w,{p,k}]));
// who's called by name anywhere in a work: さん after it, or a surname and given name side by side
const docs=new Map(),out=fs.createWriteStream(process.argv[3]||'F.tsv');
const R=X.map(x=>{const M=P[x.f];return nmCand(x.s,x.T,w=>M.get(w))});
const W1=fs.existsSync('W1.json')?JSON.parse(fs.readFileSync('W1.json')):null,yes=c=>!W1||c[3].reduce((x,f)=>x+(W1.w[f]||0),W1.a*c[4]+W1.b)>0;
const strong=c=>yes(c)&&(c[3].includes('hs')||c[3].includes('hh')||c[3].some(f=>/^[gs][123]$/.test(f)));
X.forEach((x,i)=>{if(x.c!=='aoz')return;let d=docs.get(x.d);if(!d)docs.set(x.d,d=new Map());for(const c of R[i])if(strong(c)){const w=x.s.substr(c[0],c[1]);d.set(w,(d.get(w)||0)+1)}});
let buf='';X.forEach((x,i)=>{const G=new Map((x.n||[]).map(g=>[g[0]+','+(g[0]+g[1]),g]));const d=docs.get(x.d);
 for(const c of R[i]){const w=x.s.substr(c[0],c[1]),g=G.get(c[0]+','+(c[0]+c[1]));if(g&&g[3]==='o')continue;if(x.c==='aoz'&&(d.get(w)||0)-(strong(c)?1:0)>0)c[3].push('cast');
  buf+=[i,x.c,x.f,g?1:0,c[0],c[1],w,c[4],c[2].k,c[3].join(' ')].join('\t')+'\n'}if(buf.length>1e6){out.write(buf);buf=''}});out.end(buf);
