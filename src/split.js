// ---------- Splitting text into words ----------
// The one splitter behind the popup, word colors, mining, words to know first, the comprehension score, the dictionary box, card furigana and shadowing.
// Every place a dictionary word can start gives its choices (dJoin's lat), and the split that reads best as a whole wins. How well it reads is a
// sum of learned weights: how likely each word is by itself, and how well it goes with the word before it. The weights were learned from about 100,000
// sentences split by people, or by two trained splitters that agree, by tools/split/ (see its README), and stand in src/split.txt.
// To change how text is split, add sentences there and train again. Don't add rules for single words here.
const spType=c=>!c?'^':/[ぁ-ゖ]/.test(c)?'H':/[ァ-ヺーｦ-ﾟ]/.test(c)?'K':/[\u3400-\u4dbf\u4e00-\u9fff々〆ヶ豈-﫿]/.test(c)?'C':/[0-9０-９]/.test(c)?'D':/[A-Za-zＡ-Ｚａ-ｚ]/.test(c)?'L':/[。！？!?…‥]/.test(c)?'.':/[、，,]/.test(c)?',':/[「『（(【〈《“"]/.test(c)?'(':/[」』）)】〉》”]/.test(c)?')':'P';
const SPT='^HKCDL.,()P',spTC=new Map();
function spCode(c){if(!c)return 0;let t=spTC.get(c);if(t===undefined)spTC.set(c,t=SPT.indexOf(spType(c)));return t}
// The character beside a choice: itself, or just its kind for kanji and katakana.
const spSide=(c,t)=>t===2||t===3?t:c?c.charCodeAt(0):0;
const SPG=['prt','cop','aux-v','aux-adj','aux','conj','pn','adj-pn','exp','int','adj-i','adj-ix'],SPGR=new Set(['prt','cop','aux-v','aux-adj','aux','conj','pn','adj-pn','p']);
const spEM=new WeakMap();
// What the splitter wants to know about a dictionary entry.
function spE(e){const v=(MN.fq?1:0)+(MN.jt?2:0);let x=spEM.get(e);if(x&&x.v===v)return x;const ps=String(e[3][0]&&e[3][0][0]||'').split(','),mi=String(e[3][0]&&e[3][0][1]||'').split(','),all=dPos(e);
  let g=ps.find(p=>SPG.includes(p));if(!g)g=ps.find(p=>/^v/.test(p)&&p!=='vs'&&p!=='vt'&&p!=='vi')?'v':ps[0]==='adj-na'?'na':ps[0]==='n'||ps[0]==='vs'||ps[0]==='adj-no'?'n':/^adv/.test(ps[0])?'adv':/suf/.test(ps[0])?'suf':/pref/.test(ps[0])?'pref':ps[0]==='ctr'||ps[0]==='num'?ps[0]:'o';
  if(g==='adj-ix')g='adj-i';const b=r=>r?Math.min(9,Math.floor(Math.log2(r/125+1))):10;
  const f0=e[1].length?e[1][0][0]:e[2][0]?e[2][0][0]:'';
  x={v,g,fq:b(mnRank(e[0])),jt:b(jtRank(e[0])),uk:mi.includes('uk'),com:e[1].some(k=>k[1])||e[2].some(r=>r[1]),old:e[3].every(s=>/(^|,)(arch|obs|obsc|rare|dated|dial)(,|$)/.test(s[1])),
    kata:!e[1].length&&e[2].every(r=>/^[ァ-ヺー・]+$/.test(r[0])),f0,kan:e[1].length>0,exp:[...all].every(p=>p==='exp'||p==='int')&&all.has('exp')};spEM.set(e,x);return x}
const spScr=w=>/^[ぁ-ゖー]+$/.test(w)?'h':/^[ァ-ヺー]+$/.test(w)?'k':/[\u3400-\u4dbf\u4e00-\u9fff々]/.test(w)?'c':'m';
const spR=it=>it.e[3][0]&&SPGR.has(spE(it.e).g)?0:Math.min(jtRank(it.e[0])||1e6,mnRank(it.e[0])||1e6);
// The choices for a sentence: [start, length, item or null, group]. at(p): what dJoin gives at p. A run the dictionary doesn't have can stand as one unknown word.
function spEdges(s,at){const n=s.length,E=[];
  for(let p=0;p<n;p++){const c=s[p];if(!dJa.test(c)){const t=spType(c);E.push([p,1,null,'x'+t+(t==='P'||t==='('?c:'')]);continue}
    const all=at(p);if(all){const by=new Map();for(const it of all){let a=by.get(it.len);if(!a)by.set(it.len,a=[]);a.push(it)}
      for(const [len,a] of by){if(a.length>10)a.sort((x,y)=>spR(x)-spR(y)).length=10;for(const it of a)E.push([p,len,it,''])}}
    const t=spType(c);E.push([p,1,null,'u'+t]);
    if(t==='K'||t==='C'){let q=p+1;while(q<n&&spType(s[q])===t)q++;if(t==='K'){if(q-p>1)E.push([p,q-p,null,'uKK'])}else for(let k=2;k<=4&&p+k<=q;k++)E.push([p,k,null,'uC'+k])}}
  return E}
const spB=x=>x<7?x:x<10?7:8;
// What a choice is judged by, as short names that each have a weight. By itself (spOwn: f; i: what it is to the word before it, o: to the word after it, each
// fine and coarse), by the characters around it (spCtx), and by where it starts (spAt, the same for all choices there).
function spOwn(w,it,u,top){if(!it)return{f:['u'+u],ha:spH('v'+u),i:[u,u.slice(0,2)],o:[u,u.slice(0,2)]};
  const f=[],L=w.length,x=spE(it.e),W=it.why,n=W.length,g=it.sv?'vs':n&&x.g!=='adj-i'&&x.g!=='exp'?'v':x.g,sc=spScr(w),end=n?W[n-1]:'',l=spB(L),gr=SPGR.has(g),id=it.e[0],l4=L<4?L:4;
  f.push('g'+g+sc+l,'q'+x.fq+sc+l4,'j'+x.jt+sc+l4,'G'+g+x.jt,'i'+id+(n?'+':'='),'w'+w,'I'+id+it.form);
  if(n){f.push('n'+Math.min(n,4),'Y'+W.slice(-2).join(),'T'+end+w.slice(-2));for(const y of W)f.push('y'+y)}
  if(!(it.e[1].some(k=>k[0]===it.form)||it.e[2].some(r=>r[0]===it.form)))f.push('k'+sc);if(x.kata&&sc==='h')f.push('kh');
  if(sc==='h'){if(x.kan&&!x.uk&&!gr)f.push('K'+l4+x.fq);if(it.e[2][0]&&it.e[2][0][0]!==it.form)f.push('r'+g)}
  else if(sc==='c'){if(x.f0!==it.form)f.push('s'+(it.e[1].findIndex(k=>k[0]===it.form)>1?2:1));if(x.uk)f.push('su')}
  if(x.old)f.push('o'+sc);if(x.com)f.push('m'+sc);if(x.exp)f.push('x'+(L<8?L:8));
  const cw=(gr||sc==='h'&&L<=4||L===1)&&top.has(w)?'w'+w:'',ci=g+(n?'~':''),co=g+(end?':'+end:'');
  return{f,i:[cw||ci+sc,ci],o:[cw||co+(g==='n'||g==='suf'?sc:''),co],id,n,ha:spH('a'+id),hz:spH('z'+id),ht:spH(n?'t'+end:'n0'),he:n?spH('e'+end):0,one:sc==='c'&&L===1,nn:sc==='c'&&!n&&g==='n'}}
function spCtx(s,p,q,O,u){const ta=spCode(s[p-1]),tz=spCode(s[q]),za=spSide(s[p-1],ta),zz=spSide(s[q],tz);if(!O.id)return u[0]==='u'?[spMix(O.ha,ta*16+tz)]:[];
  const f=[spMix(O.ha,za),spMix(O.hz,zz),spMix(O.ht,O.n?s.charCodeAt(q)||0:tz)];if(O.n)f.push(spMix(O.he,za));if(O.one)f.push(spMix(SP1,ta*16+tz));if(O.nn)f.push(spMix(SPN,ta*16+tz));return f}
const spK=c=>{const t=spType(c);return t==='H'||t==='.'||t==='^'?c||'':t};
function spAt(s,p){const c=s[p];if(!dJa.test(c))return[];const a=spK(s[p-1]),k=spK(c);return['b'+spType(s[p-1])+spType(c),'c'+a+'_'+k,'d'+spK(s[p-2])+a+'_'+k,'e'+a+'_'+k+spK(s[p+1])]}
// The weights: src/split.txt, put in by build.py. One byte each, in slots picked by a hash of the feature's name.
let spW=null,spTop=null,spM=0,spOV=0;const spOC=new Map();
function spLoad(){const [top,b]=SPDATA,a=atob(b),w=new Int8Array(a.length);for(let i=0;i<a.length;i++)w[i]=a.charCodeAt(i);spTop=new Set(top.split(' '));spM=w.length-1;spW=w}
function spH(s,h=0x811c9dc5){for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,0x5bd1e995);return h^h>>>13}
const spSum=f=>{let x=0;for(const k of f)x+=spW[(typeof k==='number'?k:spH(k))&spM];return x};
// A choice by itself is worked out once and kept, until the word ranks it leans on arrive.
function spKeep(w,it,u){const v=(MN.fq?1:0)+(MN.jt?2:0);if(v!==spOV||spOC.size>3e4){spOC.clear();spOV=v}const key=it?it.e[0]+w+' '+it.form+' '+it.why.join():u;let O=spOC.get(key);
  if(!O){O=spOwn(w,it,u,spTop);O.x=spSum(O.f)-(spPhr(it)?SPPH:0);O.ik=O.i.join(' ');O.ok=O.o.join(' ');O.i=O.i.map(z=>spH('<'+z));O.o=O.o.map(z=>spH('>'+z));O.f=null;spOC.set(key,O)}return O}
// Two hashes made into one.
function spMix(a,b){let h=Math.imul(a,0x9E3779B1)^(b+0x7F4A7C15+(a<<6)+(a>>>2)|0);h^=h>>>16;h=Math.imul(h,0x85EBCA6B);return h^h>>>13}
const SP1=spH('1'),SPN=spH('N');
// How well two neighbours go together, o: what the first is to the next, i: what the second is to the one before. The last ones worked out are kept.
const spPK=new Int32Array(65536),spPV=new Int16Array(65536).fill(-32768);
function spPair(o,i){const k=Math.imul(o[0]^Math.imul(o[1],31),0x01000193)^i[0]^Math.imul(i[1],131),n=(k^k>>>16)&65535;if(spPK[n]===k&&spPV[n]!==-32768)return spPV[n];
  spPK[n]=k;return spPV[n]=spW[spMix(o[0],i[0])&spM]+spW[spMix(o[0],i[1])&spM]+spW[spMix(o[1],i[0])&spM]+spW[spMix(o[1],i[1])&spM]}
// Set phrases in kanji stay in pieces when their words are cut right (血 + の + 海, その + 時), so 海 and 時 are met as words of their own. When the pieces
// would read badly, the phrase stands (もしもの事). SPPH is how much better a phrase has to read. Phrases that end in a verb (気がする) stand as they are.
const SPPH=40,spPhr=it=>it&&it.len>2&&!it.why.length&&/[\u3400-\u4dbf\u4e00-\u9fff々]/.test(it.form)&&[...dPos(it.e)].every(x=>x==='exp'||x==='int');
// The best split of s, as [start, length, item]. at(p): the choices at p. Text that's in no word is left out.
// Choices that look the same to the next word share one place in G, where only the best of them is kept.
function spSplit(s,at){if(!spW)spLoad();const n=s.length,E=spEdges(s,at),st=Array.from({length:n},()=>[]),G=Array.from({length:n+1},()=>new Map()),N=E.length,bk=new Int32Array(N).fill(-1);
  E.forEach((e,i)=>st[e[0]].push(i));G[0].set(0,{v:0,i:-1});
  for(let p=0;p<n;p++){const prev=[...G[p].values()];if(!prev.length)continue;const seen=new Map();
    const xa=spSum(spAt(s,p));for(const i of st[p]){const [,L,it,u]=E[i],O=spKeep(it?s.substr(p,L):'',it,u),x=O.x+xa+spSum(spCtx(s,p,p+L,O,u));
      let b=seen.get(O.ik);if(!b){b={v:-Infinity,i:-1};for(const g of prev){const v=p?g.v+spPair(g.o,O.i):0;if(v>b.v){b.v=v;b.i=g.i}}seen.set(O.ik,b)}
      const v=b.v+x,to=G[p+L],g=to.get(O.ok);bk[i]=b.i;if(!g)to.set(O.ok,{v,i,o:O.o});else if(v>g.v){g.v=v;g.i=i}}}
  let b=-1,m=-Infinity;for(const g of G[n].values())if(g.v>m){m=g.v;b=g.i}
  const out=[];for(let i=b;i>=0;i=bk[i]){const [q,L,it]=E[i];if(it)out.push([q,L,s[q]==='行'?dIku(it,at(q),s[q-1]):it])}return out.reverse()}
