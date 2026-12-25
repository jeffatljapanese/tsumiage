// ---------- Words to know first ----------
// The words that come up most in a book, manga, subtitle file or checked file and that the student doesn't know: ten, then ten more, up to 50.
// The whole text is split the way the readers split it (mnTok), with one difference in how the dictionary is read: every place's possible words are
// gathered first, then each dictionary piece is read once, so a novel takes seconds. The words of a file are kept on this device (FWDB),
// before anything the student knows is taken out, so the list follows their cards.
// Raise the 1 when the choice of words changes. MNRV goes up when the splitting does, and the lists are counted again.
const FWV='1.'+MNRV,FWMAX=3e5; // Characters counted: two long novels. A longer file goes by its first part.
// Runs of kana that only change a word's ending. Small and drawn-out katakana count, since rough speech uses them (ざまァ).
// Counting goes on if the sheet is closed, so it works in short bursts with rests between, and full speed only while the list is on screen, waiting.
const fwRest=async last=>{const now=Date.now()-last;if(now<6)return last;const f=FWS.fast&&fwUi.box.isConnected;if(f&&now<14)return last;await new Promise(z=>setTimeout(z,f?0:12));return Date.now()};
const fwEnd=/[ぁ-ゖァィゥェォー]/,fwSoft=new Map();
function fwForms(s){let r=s.length<7?fwSoft.get(s):null;if(!r){r=dForms(s);if(s.length<7){if(fwSoft.size>4e4)fwSoft.clear();fwSoft.set(s,r)}}return r}
// What dLookup gives for every place in the sentences, as a function (sentence, place). Everything up to a word's last kanji has to stand
// in the dictionary as it is, so longer matches are only tried while some entry starts that way.
async function fwIndex(S,prog){const win=new Map(),by=new Map(),have=new Map(),put=(m,b,x)=>{let a=m.get(b);if(!a)m.set(b,a=[]);a.push(x)};let last=Date.now();
  for(const s of S){for(let i=0;i<s.length;i++){if(!dJa.test(s[i]))continue;const t=dCutJa(s.slice(i,i+14));if(!t||win.has(t))continue;const w={t,P:[],r:undefined};win.set(t,w);put(by,dBucket(dKey(t)),w);
      // Forms that begin another way than the text does (来た for 来る, 見 for 見る) are in other pieces.
      const k2=dKey(t);for(let L=1;L<=t.length&&(L===1||fwEnd.test(t[L-1]));L++)for(const c of fwForms(t.slice(0,L)))if(dKey(c.w)!==k2){const f=dHira(c.w);if(!have.has(f)){have.set(f,null);put(by,dBucket(dKey(f)),f)}}}
    last=await fwRest(last)}
  const bs=[...by.keys()];let n=0;
  for(const [bi,b] of bs.entries()){const ws=by.get(b);for(const x of bs.slice(bi+1,bi+4))dShard(x).catch(()=>{});
    const m=await dShard(b),pre=new Map(),ok=new Map();for(const k of m.keys()){const p=k.slice(0,2);let a=pre.get(p);if(!a)pre.set(p,a=[]);a.push(k)}
    for(const w of ws){if(typeof w==='string'){const e=m.get(w);if(e)have.set(w,e);continue}
      const t=w.t,h=dHira(t),k2=dKey(t),ks=pre.get(h.slice(0,2))||[];
      for(let L=1;L<=t.length;L++){if(L>1&&!fwEnd.test(t[L-1])){const p=h.slice(0,L);let o=ok.get(p);if(o===undefined)ok.set(p,o=ks.some(k=>k.startsWith(p)));if(!o)break}
        const keep=[];for(const c of fwForms(t.slice(0,L))){if(dKey(c.w)!==k2){keep.push(c);continue}const f=dHira(c.w),e=m.get(f);if(e){have.set(f,e);keep.push(c)}}
        if(keep.length)w.P.push([L,keep])}
      w.P.reverse();last=await fwRest(last)}
    if(prog)prog(++n/bs.length)}
  const got=w=>have.get(dHira(w));
  return (s,p)=>{const w=win.get(dCutJa(s.slice(p,p+14)));if(!w)return null;if(w.r===undefined){w.P.t=w.t;w.r=dJoin(w.P,got);w.P=null}return w.r}}
// ----- which words are worth learning -----
// Names are the trouble: a novel's hero is often the word it repeats most that isn't in a student's cards. The dictionary has few names, but plenty
// of names look like words (青木 is a shrub, 清 is "pure"). What gives one away: さん or 君 after it, お before it (お杉), furigana the dictionary
// doesn't have for it (清 read きよ), standing nearly always beside the same other kanji (面 in 二十面相), or a word that can be a name (dict/names.json)
// turning up far too often and never described (この, 大きな). Words past Jiten's 50,000 are left out: made up for the story, or too rare to be worth a card.
const FWR=5e4,FWHON=/^(さん|ちゃん|くん|さま|様|君|氏|殿|嬢)/,FWNUM=/^[一二三四五六七八九十百千万億〇零数何幾両半]+$/,
  // Kanji spellings of grammar, and words that lean on the one before them.
  FWGR=new Set('事 為 様 方 者 物 所 処 内 訳 筈 通り 通 程 位 迄 等 共 頃 儘 毎 的 化 風 又 但し 或 或る 及び 尚 其 其の 此 此の 是 彼の 我 吾 有る 在る 居る 無い 成る 於 於て 就て 就いて 呉れる 下さる 致す 御座る 出来る 仕舞う 貰う 云う 言う 相違ない 違いない 上 中 下 間 時 度 目 分 他 外 元 本 手 子 人 日 年 月 回 屋 家'.split(' '));
let fwNmP=null;
const fwNames=()=>fwNmP||(fwNmP=fetch('dict/names.json').then(r=>{if(!r.ok)throw new Error('names '+r.status);return r.json()}).then(j=>({a:new Set(j.a.split(',')),n:new Set(j.n.split(','))})).catch(e=>{fwNmP=null;throw e}));
// Romaji of a kana reading, only to tell that an English meaning is the word's own sound (Kyoto, Izu, Meiji): a proper noun.
const fwRo=(()=>{const m={きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',にゃ:'nya',にゅ:'nyu',にょ:'nyo',ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',じゃ:'ja',じゅ:'ju',じょ:'jo',びゃ:'bya',びゅ:'byu',びょ:'byo',ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo'},K=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や ゆ よ','らりるれろ','わ   を','がぎぐげご','ざじずぜぞ','だぢづでど','ばびぶべぼ','ぱぴぷぺぽ'],C=['','k','s','t','n','h','m','y','r','w','g','z','d','b','p'];
  K.forEach((r,i)=>[...r].forEach((k,j)=>{if(k!==' ')m[k]=C[i]+'aiueo'[j]}));Object.assign(m,{し:'shi',ち:'chi',つ:'tsu',ふ:'fu',じ:'ji',ぢ:'ji',づ:'zu',を:'o',ん:'n'});
  const flat=s=>s.replace(/[āâ]/g,'a').replace(/[ūû]/g,'u').replace(/[ōô]/g,'o').replace(/[ēê]/g,'e').replace(/[īî]/g,'i').replace(/m(?=[bpm])/g,'n').replace(/ou|oo/g,'o').replace(/uu/g,'u').replace(/[^a-z]/g,'');
  return{kana(s){let o='';s=dHira(s);for(let i=0;i<s.length;i++){if(s[i]==='っ'){const n=m[s.slice(i+1,i+3)]||m[s[i+1]]||'';o+=n[0]||'';continue}const t=m[s.slice(i,i+2)];if(t){o+=t;i++}else o+=m[s[i]]||''}return flat(o)},flat}})();
const fwProper=v=>v.senses.some(s=>{const g=String(s[2]).split(/[ ;,(]/)[0];return /^[A-ZŌŪĀ]/.test(g)&&fwRo.flat(g.toLowerCase())===fwRo.kana(v.r)});
// The words of a whole text, most often seen first: [{id, n: times seen, w, r, m, fs, s: the first good sentence, f: the word as written there}].
// rb: the text's furigana, as [where in the text, how many kanji, how they're read].
async function fwScan(text,rb,prog){await Promise.all([mnFreq(),jtFreq()]);const NM=await fwNames(),SS=mnSentences(String(text).slice(0,FWMAX)),S=SS.map(x=>x[1]),miss=dMiss,lk=await fwIndex(S,p=>prog&&prog(p*.55)),W=new Map(),hits=new Map();
  const RB=new Map((rb||[]).map(x=>[x[0],x]));let k=0,N=0,last=Date.now();const add=(m,x)=>m.set(x,(m.get(x)||0)+1);
  for(const [at,s] of SS){const T=await mnTok(s,lk);N+=T.length;for(let i=0;i<T.length;i++){const [p,l,it]=T[i],f=s.substr(p,l);if(!mnKj(f)||mnPiece(s,T,i)||/[ァ-ヺー]/.test(f[0])&&/[ァ-ヺー]/.test(s[p-1]||''))continue;const id=it.e[0];let x=W.get(id);
      if(x===undefined){const r=jtRank(id),v=dView(it),cl=mnClass(it.e,v.w);x=r&&r<=FWR&&(cl==='n'||cl==='w')&&!dPos(it.e).has('num')?{id,r,n:0,f:new Map(),L:new Map(),R:new Map(),h:0,o:0,d:0,k:0,e:0,g:0,s:[],rb:new Map()}:null;W.set(id,x)}
      if(!x)continue;x.n++;add(x.f,f);const a=s[p-1]||'',b=s[p+l]||'',B=T[i-1]&&T[i-1][0]+T[i-1][1]===p?T[i-1]:null,D=T[i+1]&&T[i+1][0]===p+l?T[i+1]:null;
      // Beside a whole word (時計塔, 看護婦長) it's a word of its own. Beside a lone kanji, a number or a name it may be a piece.
      const bit=t=>{if(!t||t[1]===1)return true;const w=s.substr(t[0],t[1]);return FWNUM.test(w)||NM.n.has(w)||NM.a.has(w)};
      if(mnJoin(a)&&bit(B))add(x.L,a);if(mnJoin(b)&&!FWHON.test(b)&&bit(D))add(x.R,b);if(FWHON.test(s.slice(p+l)))x.h++;if(a==='お')x.o++;if(dJa.test(a))x.g++;if(/[ァ-ヺー]/.test(a))x.k++;
      if(B){const w=s.substr(B[0],B[1]),q=String(B[2].e[3][0]&&B[2].e[3][0][0]);if(/^(の|な|この|その|あの|どの|こんな|そんな|あんな)$/.test(w)||/^(v|adj-i|adj-pn)/.test(q))x.d++;if(!/(^|,)(prt|cop|conj|aux|aux-v|aux-adj|adv|pn|int|exp|v[^,]*|adj-[^,]*)(,|$)/.test(q))x.e++}else if(dJa.test(a)||D&&mnKj(b)&&dPos(it.e).has('pref'))x.e++;
      if(x.s.length<3&&(!x.s.length||s.length<x.s[0][0].length||x.s[0][0].length<8)){const t=s.replace(/\s+/g,' ').trim();if(!x.s.length||x.s[0][0].length>80||x.s[0][0].length<8)x.s.unshift([t,f])}
      const y=RB.get(at+p);if(y&&y[1]===(/^[\p{Script=Han}々]+/u.exec(f)||[''])[0].length)add(x.rb,dHira(y[2]));
      if(!hits.has(f+id)){const all=(lk(s,p)||{}).all||[];
        // お笑いになる is 笑う said politely, not comedy (お笑い).
        hits.set(f+id,[it,all.filter(y=>y.len===l&&y.e[0]!==id).concat(/^[お御]/.test(f)?((lk(s,p+1)||{}).all||[]).filter(y=>y.len===l-1&&y.why.length<2).map(y=>Object.assign({},y,{why:['o']})):[])])}}
    k++;if(prog&&k%40===0)prog(.55+.45*k/S.length);last=await fwRest(last)}
  if(dMiss!==miss)throw new Error('dict');
  const top=m=>Math.max(0,...m.values()),out=[];
  for(const x of W.values()){if(!x||x.n<3)continue;const f=[...x.f].sort((a,b)=>b[1]-a[1])[0][0],[it0,alt]=hits.get(f+x.id),it=fwPick(x,f,it0,alt,NM.n.has(f)||NM.a.has(f)),v=dView(it||it0),why=it?fwOut(x,f,it,alt,v,NM,N,top):'read another way';if(fwScan.log)fwScan.log(x,f,v,why);if(why)continue;
    const g=x.s[0];out.push({id:it.e[0],n:x.n,w:v.w,r:v.r,m:dMeaning(v).slice(0,160),fs:fwFs(it.e,v.w),s:g[0].length>120?'':g[0],f:g[1]})}
  return{v:FWV,n:S.length,w:out.sort((a,b)=>b.n-a.n),at:Date.now()}}
// Which dictionary word it is, when several are written this way: the one the furigana reads, else the one usually written just so (常 is つね, not
// 永久's rarer とわ). Null when the furigana has a reading the dictionary doesn't: a name, or the writer's own.
const fwUsual=e=>e[1].length?e[1][0][0]:'';
function fwPick(x,f,it,alt,nm){const l=[it,...alt.filter(y=>y.why.length===it.why.length&&jtRank(y.e[0]))],odd=y=>fwUsual(y.e)!==f&&fwUsual(y.e)!==y.form;
  // One odd reading in many (性質 as たち, once) says nothing about the rest, unless the word can be a name.
  if(x.rb.size){const base=(/^[\p{Script=Han}々]+/u.exec(f)||[''])[0],[r,c]=[...x.rb].sort((a,b)=>b[1]-a[1])[0],y=l.find(y=>y.e[2].some(z=>dHira(z[0])===r||(base!==f||base.length===1)&&dHira(z[0]).startsWith(r)));
    if(y)return y;if(nm||c>=x.n*.2)return null}
  return odd(it)&&l.filter(y=>!odd(y)).sort((a,b)=>jtRank(a.e[0])-jtRank(b.e[0]))[0]||it}
// The spellings a card for it could have. お座敷 is known to someone who knows 座敷.
const fwFs=(e,w)=>{const fs=mnForms(e);if(/^[お御]./.test(w))fs.push(w.slice(1));if(/(さま|様)$/.test(w))fs.push(w.replace(/(さま|様)$/,'さん'));if(/^(大き|小さ|可笑し|おかし)な$/.test(w))fs.push(w.slice(0,-1)+'い');return fs};
// Why a word is left out, or ''.
function fwOut(x,f,it,alt,v,NM,N,top){const one=[...f].length===1,n=x.n,nm=NM.n.has(f),r0=jtRank(it.e[0]);
  if(FWGR.has(f)||FWGR.has(v.w)||FWNUM.test(f))return 'grammar';if(one&&x.r>4e4)return 'rare';if(NM.a.has(f)||fwProper(v))return 'name';
  if(top(x.L)>=n*.6||top(x.R)>=n*.6)return 'piece';if(one&&x.k>=n*.4)return 'piece';
  if(x.h>=n*.5||nm&&x.h>1&&x.h>=n*.06||nm&&x.o>=n*.5)return 'called';
  if(nm&&n>=12&&x.d<n*.1&&n>N*.08/x.r*(one?60:200))return 'too often';
  // A piece of a much more common word (見 for 見る). Not 行った, where the split already told 行う from 行く (dIku).
  if(!x.rb.size&&!dIkuOne(it.e)&&alt.some(y=>{const r=jtRank(y.e[0]);return r&&r*2<r0}))return 'another word';
  // Endings, counters and prefixes on another word (たんば老, 大事件).
  if(one&&(x.e>=n*.5||x.d<n*.05&&x.g>=n*.8&&dPos(it.e).has('n-suf')))return 'ending';return ''}
// ----- the list -----
const FWDB='tsumiage-first',FWS={run:new Map(),fast:false};let fwDbP=null;
function fwDb(){return fwDbP||(fwDbP=wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(FWDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('t');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})))}
async function fwTx(mode,fn){const db=await fwDb();return new Promise((ok,no)=>{const t=db.transaction('t',mode),q=fn(t.objectStore('t'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})}
// A book's text the way the reader shows it, a line for each paragraph, with its furigana.
async function fwBook(id){const f=await rFileGet(id);if(!f)return null;const bk=await rEpub(f.buf),rb=[];let t='';
  for(const it of bk.spine){if(!/html|xml/.test(it.t))continue;const src=await bk.txt(it.h);if(src==null)continue;let d=new DOMParser().parseFromString(src,'application/xhtml+xml');if(d.querySelector('parsererror'))d=new DOMParser().parseFromString(src,'text/html');
    const body=d.body||d.querySelector('body');if(!body)continue;
    for(const el of body.querySelectorAll(RBLK)){if(el.querySelector(RBLK))continue;const go=n=>{if(n.nodeType===3){t+=n.nodeValue;return}if(n.nodeType!==1)return;const g=(n.localName||'').toLowerCase();if(g==='rt'||g==='rp'||RDROP.has(g))return;const a=t.length;n.childNodes.forEach(go);
        if(g==='ruby')rb.push([a,t.length-a,[...n.getElementsByTagName('rt')].map(x=>x.textContent).join('').trim()])};
      go(el);t+='\n'}}
  return{t,rb}}
// The words of one text, from this device or counted now. Counting twice at once is shared. The last 40 texts are kept.
function fwGet(j,prog){let r=FWS.run.get(j.key);if(r){if(prog)r.say.add(prog);return r.p}r={say:new Set(prog?[prog]:[])};FWS.run.set(j.key,r);
  r.p=(async()=>{let v=null;try{v=await fwTx('readonly',o=>o.get(j.key))}catch(e){}if(v&&v.v===FWV&&v.sig===j.sig)return v;
    const x=j.k==='b'?await fwBook(j.id):{t:await j.get(),rb:[]};if(!x)throw new Error('gone');v=Object.assign(await fwScan(x.t,x.rb,p=>r.say.forEach(f=>f(p))),{sig:j.sig});
    fwTx('readwrite',o=>{o.put(v,j.key);o.getAllKeys().onsuccess=e=>{if(e.target.result.length>40)o.openCursor().onsuccess=c=>{const q=c.target.result;if(!q)return;(FWS.old=FWS.old||[]).push([q.value.at,q.key]);q.continue()}}}).then(()=>{const l=FWS.old;FWS.old=null;if(l)return fwTx('readwrite',o=>{l.sort((a,b)=>a[0]-b[0]).slice(0,l.length-40).forEach(k=>o.delete(k[1]))})}).catch(()=>{});return v})();
  r.p.catch(()=>{}).then(()=>FWS.run.delete(j.key));return r.p}
// Of those, the ones to show: not in your cards (reviews, acquired or blacklisted), not skipped in Ready to mine, not common enough to be known already.
async function fwLeft(v){await SR.ready;await mnLoad();try{await mnFreq()}catch(e){}return v.w.filter(x=>!mnIsKnown(x)&&!((MN.w.get(x.id)||{}).sk)).slice(0,50)}
let fwUi=null;
async function fwDraw(box,j){const u=fwUi={box,j,n:10,done:new Map(),l:null};FWS.fast=true;box.innerHTML='<h4 class="cvh">Words to know first</h4><p class="mute small fwsay" role="status">Finding the words…</p>';
  try{u.v=await fwGet(j,p=>{const s=box.querySelector('.fwsay');if(s)s.textContent=`Finding the words… ${Math.min(99,Math.round(p*100))}%`});u.l=await fwLeft(u.v)}
  catch(e){const s=box.querySelector('.fwsay');if(s)s.textContent=navigator.onLine?"The words couldn't be read this time. Close this and try again.":'This needs an internet connection the first time.';return}finally{FWS.fast=false}
  await jtSoon();fwShow(u);if(!MN.jt)jtFreq().then(()=>{if(fwUi===u&&u.box.isConnected&&!u.busy)fwShow(u)}).catch(()=>{})}
function fwShow(u){const l=u.l.slice(0,u.n),todo=l.filter(x=>!u.done.has(x.id)),more=Math.min(10,u.l.length-l.length);
  u.box.innerHTML=`<h4 class="cvh">Words to know first</h4>${!l.length?`<p class="mute small">Nothing to learn first. The words that come up most here are ones you know.</p>`:`<p class="mute small" style="margin:0">The words you'd meet most that you don't know yet.</p>
    <div class="fwl">${l.map(x=>`<div class="fwr" data-id="${x.id}"><div class="fww"><b lang="ja" class="tslook">${esc(x.w)}</b>${x.r!==x.w?` <span class="mute" lang="ja">${esc(x.r)}</span>`:''} <span class="fwn"><span class="mnn">${x.n}×</span>${mnNo(x.id)}</span><div class="fwm small">${esc(x.m.replace(/^1\. (.*?) 2\. .*$/,"$1"))}</div></div>${u.done.has(x.id)?'<span class="fwok small">Added</span>':`<button type="button" class="lnk small" data-fw="ms" aria-label="Acquire ${esc(x.w)}">Acquire</button><button type="button" class="out" data-fw="add" aria-label="Add ${esc(x.w)}">+ Add</button>`}</div>`).join('')}</div>
    ${u.last?`<p class="fwun small" role="status">${esc(u.last.t)} <button type="button" class="lnk" data-fw="undo">Undo</button></p>`:''}<div class="afbtns">${more>0?`<button type="button" data-fw="more">${more} more</button>`:''}${todo.length>1?`<button type="button" class="prim" data-fw="all">Add ${todo.length===l.length?'all '+l.length:'the other '+todo.length}</button>`:''}</div>`}`}
// Adds words as cards in the order they're listed, each with the first good sentence it has in the text, which is one you'd meet early on.
async function fwAdd(l,t){await SR.ready;const now=Date.now(),cs=l.map((x,i)=>({id:sId('c'),t:'',w:x.w,r:x.r,m:x.m,s:x.s||'',f:x.f||'',src:t||'',n:'',seq:x.id,a:now+i,u:now,q:sQ0(),sus:0,x:0})),had=new Set(SR.cards.keys());
  cs.forEach(c=>SR.cards.set(c.id,c));await sPutCards(cs);let ks=[];if(sPref().kf&&cs.some(c=>kjAny(c.w))){try{ks=await srsKanjiFor(cs)}catch(e){}}srsChanged();
  return cs.concat([...SR.cards.values()].filter(c=>!had.has(c.id)&&c.t==='k'&&ks.includes(c.w)))}
async function fwTap(e){const b=e.target.closest('[data-fw]'),u=fwUi;if(!b||!u||!u.l||u.busy)return;const d=b.dataset.fw,row=b.closest('.fwr'),x=row&&u.l.find(x=>x.id===+row.dataset.id);
  if(d==='more'){const k=u.n;u.n+=10;u.last=null;fwShow(u);const r=u.box.querySelectorAll('.fwr')[k];if(r)r.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  u.busy=true;try{
    if(d==='undo'){const z=u.last;u.last=null;await dUndoParts(z);z.l.forEach(y=>u.done.delete(y.id));if(z.was)u.l=z.was}
    else if(d==='ms'){const t=Date.now(),was=u.l.slice();await mnMaster(x);u.l=u.l.filter(y=>y!==x);const add=(await fwLeft(u.v)).find(y=>!u.l.includes(y)&&!u.done.has(y.id));if(add)u.l.push(add);
      u.last={t:`${x.w} is acquired.`,l:[],was,cs:[...SR.cards.values()].filter(c=>c.w===x.w&&c.a>=t&&c.sus===2)}}
    else{const l=d==='all'?u.l.slice(0,u.n).filter(y=>!u.done.has(y.id)):[x],cs=await fwAdd(l,u.j.t);l.forEach(y=>u.done.set(y.id,1));u.last={t:`Added ${l.length===1?l[0].w:l.length+' words'}.`,l,cs}}}
  finally{u.busy=false}fwShow(u)}
// ----- where it shows -----
// On a title's card until it's started (the first 2% or first pages), then only behind the score.
const fwNew=m=>m.total?(m.pos||0)<m.total*.02:m.pages?(m.page||0)<3:!(m.pos||m.sec);
const fwLink=(j,m)=>fwNew(m)?` <button type="button" class="lnk small fwk" data-cvk="${esc(j.key)}">Words to know first</button>`:'';
