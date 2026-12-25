// The app's own word splitter, run in Node against the repo's dictionary files.
import fs from 'node:fs';import vm from 'node:vm';
export function core(repo){const src=f=>fs.readFileSync(repo+'/src/'+f,'utf8');
 const nop=()=>{};const stub=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k==='then'?undefined:stub,apply:()=>stub,set:()=>true,has:()=>true});
 const fetch=async u=>{const f=repo+'/'+u.split('?')[0];return{ok:true,json:async()=>JSON.parse(fs.readFileSync(f,'utf8')),text:async()=>fs.readFileSync(f,'utf8')}};
 const look=src('lookup.js').replace('dMem.size>160','dMem.size>9999').replaceAll("__APPV__","1").replace(/dIdb\('readonly'[^;]*?\)\);|XX/,m=>m);
 const mine=src('mine.js');
 const cx=vm.createContext({console,Intl,atob,fetch,setTimeout,clearTimeout,document:stub,window:stub,localStorage:stub,indexedDB:{open(){throw new Error('no')}},addEventListener:nop,$:()=>null,st:{},STORE:'x',SR:{cards:new Map(),ready:Promise.resolve()},wipeP:Promise.resolve(),location:stub,navigator:{onLine:true},NodeFilter:stub,CSS:stub,innerHeight:900,innerWidth:900});
 const spl=fs.existsSync(repo+'/src/split.js')?'const SPDATA='+JSON.stringify(src('split.txt').split('\n').slice(0,2))+';\n'+src('split.js'):'';
 vm.runInContext(look+'\n'+mine+'\n'+spl+'\n;globalThis.X={mnPiece:typeof mnPiece!=="undefined"?mnPiece:0,mnPieceIn:typeof mnPieceIn!=="undefined"?mnPieceIn:0,mnTok,mnClass,dView,mnFreq,jtFreq,mnRank,jtRank,dPos,MN,mnForms,ev:c=>eval(c)}',cx);return cx.X}
