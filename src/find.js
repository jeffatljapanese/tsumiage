// ---------- Dictionary search ----------
// What the Dictionary box finds, by Jisho's rules (jisho.org/docs): the word itself first, then the words that start with it. English words
// find entries by meaning. * is any number of characters, ? is one. With a space between them, every word has to match. Latin letters are romaji
// first; an English word that isn't also a word in romaji is taken as English, and quotes always are ("date").
// Taps while reading don't use this: they look up the text itself (dLookup).
// Files made by tools/search.py: dict/e/NNN.json (English, 256 pieces), dict/o/NN.json (words that start with one character, 32 pieces) and dict/forms.txt
// (every form, only for * and ? without two characters before them). Each is kept in this browser after its first download; raise DFV when they change.
const DFV='f1',dfMem=new Map(),DF_STOP=new Set('of to a an the in and or for with on by from at as be is that s e g etc esp usu'.split(' ')),DF_PG=10;
function dfFile(k,url,txt){if(!dfMem.has(k)){const p=(async()=>{let d=null;try{const v=await dIdb('readonly',o=>o.get(k));if(v&&v.v===DFV)d=v.d}catch(e){}
    if(d==null){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);d=txt?await r.text():await r.json();dIdb('readwrite',o=>o.put({v:DFV,d},k)).catch(()=>{})}return d})();
  p.catch(()=>dfMem.delete(k));dfMem.set(k,p)}return dfMem.get(k)}
function dfHash(s,n){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h%n}
const dfPiece=w=>{const i=dfHash(w.slice(0,2),256);return dfFile('e'+i,'dict/e/'+String(i).padStart(3,'0')+'.json')};
const dfWords=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').match(/[a-z0-9]+/g)||[];
const dfCom=e=>e[1].some(k=>k[1])||e[2].some(r=>r[1]);
// How frequent an entry is, for the form that matched: between Jiten's rank and wordfreq's (はし: 橋, 端, 箸). An old or irregular spelling, and a reading that isn't the main one, count for less.
function dfRank(e,h){const j=jtRank(e[0]),f=j&&mnRank(e[0]);let r=j?f?Math.sqrt(j*f):j:dfCom(e)?4e4:25e4;const k=e[1].find(x=>dHira(x[0])===h),i=k?0:e[2].findIndex(x=>dHira(x[0])===h),x=k?k[2]:i>=0?e[2][i][4]:'';
  if(/\b(ok|ik|io|oK|iK)\b/.test(x||''))r*=20;return i>0?r*4:r}
const dfScore=(e,h,n)=>Math.log10(dfRank(e,h))+.22*(h.length-n)-(dfCom(e)?.5:0);
// The entry's own spelling of a form found by its hiragana (カメラ for かめら).
const dfSpell=(e,h)=>([...e[1],...e[2]].find(x=>dHira(x[0])===h)||[h])[0];
const dfItem=(e,h)=>({e,form:dfSpell(e,h),len:h.length,why:[]});
// Forms in one piece of the dictionary that pass a test, as entries, best first.
function dfPick(m,ok,n,skip){const best=new Map();for(const [h,es] of m)if(ok(h))for(const e of es){if(skip&&skip.has(e[0]))continue;const s=dfScore(e,h,n),b=best.get(e[0]);if(!b||s<b.s)best.set(e[0],{s,h,e})}
  return[...best.values()].sort((a,b)=>a.s-b.s).map(x=>dfItem(x.e,x.h))}
// Japanese: entries for the text itself (conjugations undone), then longer words that start with it. g: the name it is in the sentence above it, shown first.
async function dfJa(t,g){const h=dHira(t),res=await dLookup(t);let full=res?res.all.filter(x=>x.len===t.length):[];if(!full.length&&t.length>14)full=(await dGet(t)).map(e=>({e,form:t,len:t.length,why:[]}));
  const key=x=>[dfCom(x.e)?0:1,x.why.length,dfRank(x.e,dHira(x.form))];
  full=full.map(x=>({x,k:key(x)})).sort((a,b)=>a.k[0]-b.k[0]||a.k[1]-b.k[1]||a.k[2]-b.k[2]).map(({x})=>Object.assign({},x,{form:dfSpell(x.e,dHira(x.form))}));
  // A name comes after the words written the same way, or first when it's far more often a name (上田). One that's nearly always a word (上手) isn't listed.
  await jnSoon();const nx=full.some(x=>x.why.length)?null:jnGet(t),nm=g||(nx&&(nx.p>-4.5||!full.length)?jnItem(t,nx,7):null);if(nm)full.splice(g||nx.p>1?0:full.length,0,nm);const have=new Set(full.map(x=>x.e[0])),raw=full.some(x=>!x.why.length)||!!nm,longer=async w=>{const k=dHira(w);
    if(k.length>1)return dfPick(await dShard(dBucket(dKey(k))),f=>f.length>k.length&&f.startsWith(k),k.length,have);
    const i=dfHash(k,32),o=await dfFile('o'+i,'dict/o/'+String(i).padStart(2,'0')+'.json');return(o[k]||'').split(' ').filter(Boolean).map(f=>({f,skip:have}))};
  let more=[],miss=false;try{more=await longer(h);if(!more.length&&full.length&&!raw)more=await longer(full[0].form)}catch(e){miss=true}
  return{full,raw,items:[...full,...more],miss,res}}
// * and ?: the pattern covers the whole word. With two plain characters first, one piece of the dictionary is enough.
const dfRe=(t,open)=>new RegExp('^'+t.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*+/g,'.*').replace(/\?/g,'.')+(open?'':'$'),'u'),dfHasW=t=>/[*?]/.test(t);
async function dfForms(){const t=await dfFile('forms','dict/forms.txt',true);if(dfForms.t!==t){let p=0;dfForms.l=t.split('\n').map(x=>{const m=/^([0-9a-z]+)([A-J])(.*)$/.exec(x);p+=parseInt(m[1],36);return[p,74-m[2].charCodeAt(0),m[3].split(' ')]});dfForms.t=t}return dfForms.l}
// Entries where every test passes on some form: [id, form, score], best first. The first test names the form.
async function dfScan(tests){const out=[];for(const [s,p,fs] of await dfForms()){const f=fs.find(tests[0]);if(!f||!tests.every(t=>fs.some(t)))continue;out.push([s,f,p*.5+.1*f.length+.4*fs.indexOf(f)])}return out.sort((a,b)=>a[2]-b[2])}
async function dfWild(t){const h=dHira(t);if(!h.replace(/[*?]/g,''))return[];const re=dfRe(h);
  if(/^[^*?]{2}/.test(h))return dfPick(await dShard(dBucket(dKey(h))),f=>re.test(f),0);return(await dfScan([f=>re.test(f)])).map(([s,f])=>({s,f}))}
// English: ids of the entries whose meanings have every word (or a longer word that starts with it), best first. whole: each word is there as typed.
async function dfEn(q){const all=dfWords(q.replace(/[*?]/g,m=>m==='*'?'9star9':'9any9')).map(w=>w.replace(/9star9/g,'*').replace(/9any9/g,'?').replace(/^\*+|\*+$/g,'')).filter(Boolean);
  let ws=all.map((w,i)=>({w,to:all[i-1]==='to'}));const few=ws.filter(x=>!DF_STOP.has(x.w)),only=!few.length;ws=only?ws.slice(0,1):few;if(!ws.length||ws.some(x=>/^.?[*?]/.test(x.w)))return{ids:[],ws:[]};
  let acc=null,whole=true;for(const {w,to} of ws){const m=await dfPiece(w),re=dfHasW(w)?dfRe(w,true):null,hit=new Map();let any=false;
    for(const k in m){const same=k===w;if(!same&&(only||w.length<2||!(re?re.test(k):k.startsWith(w))))continue;const l=m[k];if(same)any=true;
      for(let i=0;i<l.length;i+=9){const s=parseInt(l.slice(i,i+5),36),x=parseInt(l.slice(i+7,i+9),36),v=(x>>1)*(same||re?1:.4)*(x&1&&!to?.75:1),o=hit.get(s);if(!o||v>o.v)hit.set(s,{v,b:parseInt(l.slice(i+5,i+7),36),to:x&1||o&&o.to});else if(x&1)o.to=1}}
    if(to&&[...hit.values()].some(x=>x.to))for(const [s,x] of hit)if(!x.to)hit.delete(s);if(!any)whole=false;
    if(!acc)acc=hit;else for(const [s,x] of acc){const y=hit.get(s);if(y)x.v+=y.v;else acc.delete(s)}}
  return{ids:[...acc].map(([s,x])=>({s,b:x.b,v:x.v})).sort((a,b)=>b.v-a.v),ws:ws.map(x=>x.w),whole:whole&&acc.size>0}}
// The first meaning that has the words, and the form it belongs to. ph: the words as one phrase.
const dfHas=(g,w)=>g.some(dfHasW(w)?(r=>x=>r.test(x))(dfRe(w,true)):w.length<2?x=>x===w:x=>x.startsWith(w));
function dfSense(e,ws,ph){let n=-1,top=0;e[3].forEach((s,i)=>{const g=dfWords(s[2]);if(ph){if(n<0&&s[2].split('; ').some(x=>(' '+dfWords(x).join(' ')+' ').includes(' '+ph+' ')))n=i;return}const c=ws.filter(w=>dfHas(g,w)).length+ws.filter(w=>g.includes(w)).length*.5;if(c>top){top=c;n=i}});return n}
function dfEnItem(e,ws,ph){const n=dfSense(e,ws,ph);if(n<0)return null;const s=e[3][n],uk=/\buk\b/.test(s[1])&&!s[3]&&!s[4];return{e,form:s[3]?s[3][0]:s[4]?s[4][0]:e[1].length&&!uk?(e[1].find(k=>k[1])||e[1][0])[0]:e[2][0][0],len:0,why:[],sn:n}}
// Several words, at least one of them Japanese: 日 sunlight, 上 あげる.
async function dfMany(T){const ja=T.filter(t=>dJa.test(t)).map(dHira),en=T.filter(t=>!dJa.test(t)),ws=en.flatMap(dfWords),tests=ja.map(t=>{const re=dfHasW(t)?dfRe(t):null;return re?f=>re.test(f):f=>f.startsWith(t)}),long=ja.findIndex(t=>/^[^*?]{2}/.test(t));
  const first=long<0?0:long;tests.unshift(...tests.splice(first,1));const same=e=>ja.filter(t=>[...e[1],...e[2]].some(x=>dHira(x[0])===t)).length;
  if(long>=0){const l=dfPick(await dShard(dBucket(dKey(ja[long]))),tests[0],ja[long].length).filter(x=>{const fs=[...x.e[1],...x.e[2]].map(y=>dHira(y[0])),g=x.e[3].flatMap(s=>dfWords(s[2]));return tests.every(t=>fs.some(t))&&ws.every(w=>dfHas(g,w))});
    return l.map((x,i)=>({x:ws.length?Object.assign(x,{sn:Math.max(0,dfSense(x.e,ws))}):x,i,n:same(x.e)})).sort((a,b)=>b.n-a.n||a.i-b.i).map(o=>o.x)}
  const l=await dfScan(tests);if(!ws.length){const ex=([s,f])=>ja.includes(f)?0:1;return l.map((x,i)=>[x,i]).sort((a,b)=>ex(a[0])-ex(b[0])||a[1]-b[1]).map(([[s,f]])=>({s,f}))}
  const r=await dfEn(en.join(' ')),by=new Map(r.ids.map(x=>[x.s,x]));return l.filter(x=>by.has(x[0])).sort((a,b)=>(ja.includes(a[1])?0:1)-(ja.includes(b[1])?0:1)||by.get(b[0]).v-by.get(a[0]).v).map(([s,f])=>({s,f,ws}))}
// The whole search. items: found entries, best first, some still to be fetched (dfLoad). kana: what romaji was read as. alt: the other way to
// read Latin letters, when it finds something too. part: nothing matched the whole text, so this is the first word in it.
async function dfFind(q,g){const v=q.replace(/＊/g,'*').replace(/？/g,'?').replace(/[“”„＂]/g,'"').replace(/[　\s]+/g,' ').trim(),quoted=/^"[^"]*"?$/.test(v),T=(v.match(/"[^"]*"?|[^\s"]+/g)||[]).map(x=>x.replace(/"/g,'').trim()).filter(Boolean),isJa=T.some(t=>dJa.test(t));
  const en=async(x,ph)=>{const r=await dfEn(x);return{items:r.ids.map(o=>({s:o.s,b:o.b,ws:r.ws,ph})),whole:r.whole}},none={items:[]},first=r=>({items:r.res?r.res.all.filter(x=>x.len===r.res.len):[],part:true});if(!T.length)return none;
  if(isJa){const t=T.join(''),plain=v.length<=40&&!/[。、！!,.]/.test(v);
    if(plain&&T.length>1){const l=await dfMany(T);if(l.length)return{items:l,many:true}}
    if(plain&&T.length===1&&dfHasW(t)){const l=await dfWild(t);if(l.length||!/^[^*?]+\?+$/.test(t))return{items:l,many:true}}
    const r=await dfJa(T.length>1?T[0]:t.replace(/[*?]+$/,''),g);if(r.items.length&&T.length===1)return r;return first(r)}
  const w=T.join(' '),W=dfWords(w);if(quoted)return en(w,W.length>1?W.join(' '):'');
  const wild=dfHasW(w),kv=wild?(/[aiueo]/i.test(w)&&T.length===1?(p=>p.every((x,i)=>x!=null)?p.join(''):null)(w.split(/([*?])/).map(x=>/[*?]/.test(x)||!x?x:dRomaji(x))):null):dRomaji(w);
  const J=async()=>wild?{items:await dfWild(kv)}:dfJa(kv),tag=(r,alt)=>Object.assign(r,{kana:kv,alt});
  // A word in romaji: shown at once, and the English link comes when there is something to find.
  if(kv&&!wild&&T.length===1&&(await dGet(kv)).length)return tag(await J(),en(w).then(r=>r.whole?{q:'"'+w+'"',t:`Search for “${w}” in English`}:null,()=>null));
  let E=none,off=null;try{E=await en(w)}catch(e){off=e}
  if(E.whole){if(kv)E.alt=J().then(r=>(T.length>1?r.full&&r.full.length:r.items.length)?{q:kv,t:`Look up ${kv} instead`}:null,()=>null);return E}
  if(kv){const r=await J();if(r.items.length&&(T.length<2||wild||r.full.length||!E.items.length))return tag(r,E.items.length?{q:'"'+w+'"',t:`Search for “${w}” in English`}:null);
    if(E.items.length)return E;if(r.res)return tag(first(r))}
  if(off&&!E.items.length)throw off;return Object.assign(E,{kana:kv})}
// Fetches what's needed to show some of the results. Gives the ones that can be shown, each entry once (seen: ids shown so far).
async function dfLoad(l,seen){let miss=false;const got=await Promise.all(l.map(async x=>{if(x.e)return x;try{
    if(x.f){const m=await dShard(dBucket(dKey(x.f))),es=(m.get(x.f)||[]).filter(e=>x.s?e[0]===x.s:!x.skip.has(e[0]));if(!es.length)return null;const e=es.sort((a,b)=>dfRank(a,x.f)-dfRank(b,x.f))[0],it=dfItem(e,x.f);if(x.ws)it.sn=Math.max(0,dfSense(e,x.ws));return it}
    const m=await dShard(x.b);for(const es of m.values()){const e=es.find(e=>e[0]===x.s);if(e)return dfEnItem(e,x.ws,x.ph)}return null}catch(e){miss=true;return null}}));
  return{miss,items:got.filter(x=>x&&!seen.has(x.e[0])&&seen.add(x.e[0]))}}
// The next page of results: at least one if there is one, though a phrase in quotes can leave most of them out.
async function dfPage(R){R.at=R.at||0;R.seen=R.seen||new Set();const out=[];let miss=!!R.miss;while(R.at<R.items.length&&out.length<DF_PG){const l=R.items.slice(R.at,R.at+DF_PG-out.length);R.at+=l.length;const r=await dfLoad(l,R.seen);miss=miss||r.miss;out.push(...r.items);if(r.miss)break}R.miss=miss;return out}
// The list in the box: one entry open at a time, in its place in the list, the first one to begin with. A tap on another opens it there.
function dfList(host,R,page){const box=document.createElement('div');box.className='dres';let on=null;
  const cell=it=>{const c=document.createElement('div');c.className='drc';c._it=it;return c},shut=c=>{const v=(c._it.sn?dPartV:dView)(c._it),s=c._it.sn?c._it.e[3][c._it.sn]:v.senses[0],kj=dKanji(c._it.e,v.w);
      c.innerHTML=`<button type="button" class="drw" aria-expanded="false"><b lang="ja">${esc(v.w)}</b>${v.r!==v.w||kj?`<span class="dlr" lang="ja">${esc(kj||v.r)}</span>`:''}<span class="drm" lang="en">${esc(s[2])}</span></button>`},
    show=c=>{on=c;c.innerHTML='';const el=dShow({items:[c._it],all:[c._it],len:c._it.len},null,c);el.classList.add('inline');el.setAttribute('role','group');dPop=null;return el};
  const more=document.createElement('button');more.type='button';more.className='lnk drmore';more.textContent='Show more';
  const note=document.createElement('p');note.className='mute small';note.textContent='Some words couldn\'t load. Check your connection.';
  const add=l=>{const cs=l.map(it=>{const c=cell(it);box.append(c);if(on)shut(c);else show(c);return c});more.hidden=R.at>=R.items.length;note.hidden=!R.miss;box.append(more,note);return cs};
  add(page);host.append(box);
  box.addEventListener('click',e=>{const b=e.target.closest('.drw');if(b){const c=b.parentNode,s=box.closest('.dictcard'),y=c.getBoundingClientRect().top;if(on)shut(on);const el=show(c);
      if(s)s.scrollTop+=c.getBoundingClientRect().top-y;if(!e.detail){el.tabIndex=-1;el.focus({preventScroll:true})}if(el.getBoundingClientRect().bottom>innerHeight-16||el.getBoundingClientRect().top<0)el.scrollIntoView({block:'nearest'})}});
  more.onclick=async()=>{if(more.disabled)return;more.disabled=true;R.miss=false;const l=await dfPage(R);more.disabled=false;const cs=add(l);const b=cs[0]&&cs[0].querySelector('.drw');if(b)b.focus({preventScroll:true})};
  return box}
