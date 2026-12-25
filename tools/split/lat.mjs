// The splitter's choices for a sentence, in Node, with the whole dictionary in memory
import fs from 'node:fs';import {mk} from './core2.mjs';
export async function lattice(repo){const A=await mk(repo),X=A.X;const Z=X.ev('({spEdges,spOwn,spCtx,spAt,spE,spType})'),dH=X.ev('dHira'),dForms=X.ev('dForms'),dCut=X.ev('dCutJa'),dFits=X.ev('dFits'),dPos=X.dPos,te=X.ev('dTeEnd'),dJa=X.ev('dJa');
 const fc=new Map(),forms=w=>{let r=fc.get(w);if(r===undefined){r=[];const have=new Set();for(const c of dForms(w)){const es=A.M.get(dH(c.w));if(!es)continue;for(const e of es){if(c.t===-1?!dPos(e).has('vs'):c.r.length&&!dFits(e,c.t))continue;if(have.has(e[0]))continue;have.add(e[0]);r.push({e,form:c.w,len:w.length,why:c.r,sv:c.sv})}}if(fc.size>3e5)fc.clear();fc.set(w,r)}return r};
 const at=s=>p=>{const t=dCut(s.slice(p,p+14));let o=null;for(let L=t.length;L>=1;L--){const r=forms(t.slice(0,L));if(r.length){const nx=s.slice(p+L,p+17),sp=t.slice(0,L),q=r.filter(it=>!(it.why.length&&te(sp,nx,it.why)));if(q.length)o=o?o.concat(q):q}}return o};
 const spFeat=(s,e,top)=>{const [p,L,it,u]=e,O=Z.spOwn(it?s.substr(p,L):'',it,u,top);return{i:O.i,o:O.o,f:[...O.f,...Z.spAt(s,p),...Z.spCtx(s,p,p+L,O,u)]}};
 return{A,X,...Z,spFeat,at,edges:s=>Z.spEdges(s,at(s))}}
