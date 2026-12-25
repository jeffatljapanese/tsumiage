// mnTok and cvSplit with the whole dictionary in memory
import fs from 'node:fs';import {core} from './core.mjs';
let M=null;export async function mk(repo){const X=core(repo);await X.mnFreq();await X.jtFreq();const src=f=>fs.readFileSync(repo+'/src/'+f,'utf8'),srs=src('srs.js');X.ev('0,eval')('var esc=s=>s;'+src('cover.js').split('// The word list for a text:')[0]+'\n'+srs.slice(srs.indexOf('const sKj='),srs.indexOf('// i+1, as on Jiten'))+'\n;globalThis.Y={cvSplit,sFuri};');const Y=X.ev('Y');
 if(!M){M=new Map();const f=X.ev('dIndex');for(let b=0;b<1024;b++)for(const [k,v] of f(JSON.parse(fs.readFileSync(`${repo}/dict/b/${String(b).padStart(3,'0')}.json`)))){const o=M.get(k);if(o){for(const e of v)if(!o.some(x=>x[0]===e[0]))o.push(e)}else M.set(k,v.slice())}}
 const dH=X.ev('dHira'),dPrep=X.ev('dPrep'),dJoin=X.ev('dJoin'),got=w=>M.get(dH(w)),pc=new Map(),lk=(s,p)=>{const k=s.slice(p,p+17);let r=pc.get(k);if(r===undefined){const P=dPrep(k);r=P&&dJoin(P,got);if(pc.size>2e4)pc.clear();pc.set(k,r)}return r};
 X.ev("globalThis").__M=M;
 return{X,Y,M,lk,m:async s=>(await X.mnTok(s,lk)).map(([p,l,it])=>[p,l,it]),c:async s=>Y.cvSplit(s,got),
  ms:async s=>(await X.mnTok(s,lk)).map(([p,l])=>s.substr(p,l)).join('|'),cs:async s=>Y.cvSplit(s,got).map(x=>x.s).join('|')}}
