
// ---------- Mining rules ----------
// From the ATLJapanese mining guide: add a word once you've met it 3 times, and only inside your frequency cutoff
// (top 1k, 3k, 6k, 10k, then on up to 50k words, rolling up as you learn more). Skip grammar, old or rare words, and words past the cutoff.
// Easy loanwords, prefixes and suffixes, plain set phrases and compound verbs made of verbs you know get one tap: Master.
// The readers count each word as its sentence comes on screen (a sentence counts once, even if you read it again), and
// underline the words that are ready to add. Counts live in this browser. The cutoffs go by Jiten's ranks (dict/jiten.json), the # each word
// shows. dict/freq.json (tools/freq.py) helps split sentences, and stands in until Jiten's ranks are here.
const MNDB='tsumiage-mine',MNCUT=[1000,3000,6000,10000,15000,20000,25000,30000,40000,50000],MNRV=5;
const MN={fresh:new Set(),pc:new Map(),els:new Set(),redo:false,w:new Map(),snt:new Set(),ready:null,fq:null,fqP:null,wasei:new Set(),kw:null,hl:null,marks:[],memo:new Map(),q:Promise.resolve()};
const mnPref=()=>Object.assign({on:1,cut:'auto'},st.mine||{});
let mnDbP=null;
function mnDb(){return mnDbP||(mnDbP=wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(MNDB,1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('w',{keyPath:'id'});d.createObjectStore('snt');d.createObjectStore('meta')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})))}
const mnPut=a=>mnIdb('w','readwrite',o=>{a.forEach(r=>o.put(r))}).then(()=>tabTell('w',a)).catch(()=>{});
async function mnIdb(s,mode,fn){const db=await mnDb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
function mnLoad(){return MN.ready||(MN.ready=(async()=>{try{(await mnIdb('w','readonly',o=>o.getAll())||[]).forEach(r=>MN.w.set(r.id,r));(await mnIdb('snt','readonly',o=>o.getAllKeys())||[]).forEach(k=>MN.snt.add(k));const c=await mnIdb('meta','readonly',o=>o.get('checked'));if(c&&c.v===MNRV)c.m.forEach(([k,v])=>MN.pc.set(k,v))}catch(e){}})())}
// Word ranks: entry id to its place in the frequency list. Saved in this browser after the first download.
function mnFreq(){return MN.fqP||(MN.fqP=(async()=>{let j=null;try{j=await mnIdb('meta','readonly',o=>o.get('freq'))}catch(e){}
  if(!j||j.v!==5){const r=await fetch('dict/freq.json');if(!r.ok)throw new Error('freq '+r.status);j={v:5,d:await r.json()};mnIdb('meta','readwrite',o=>o.put(j,'freq')).catch(()=>{})}
  const m=new Map();j.d.r.forEach((s,i)=>m.set(s,i+1));MN.fq=m;MN.wasei=new Set(j.d.w||[]);return m})().catch(e=>{MN.fqP=null;throw e}))}
const mnRank=seq=>MN.fq?MN.fq.get(seq)||0:0;
// The number on the dictionary card is Jiten's rank (dict/jiten.json, tools/jiten_freq.py), so it matches jiten.moe.
// Ready to mine shows it on each word, and the cutoffs go by it. Saved in this browser after the first download, like freq.json.
// It also holds how often each spelling is used (s, see jtShare) and the ranks of kana spellings (kr, see jtNum). A copy saved before it did is
// swapped for the new one, and stays in use while that can't be fetched.
function jtFreq(){return MN.jtP||(MN.jtP=(async()=>{let j=null;try{j=await mnIdb('meta','readonly',o=>o.get('jiten'))}catch(e){}
  if(!j||j.v!==3)try{const r=await fetch('dict/jiten.json');if(!r.ok)throw new Error('jiten '+r.status);const d=await r.json();j={v:d.kr?3:2,d};mnIdb('meta','readwrite',o=>o.put(j,'jiten')).catch(()=>{})}catch(e){if(!j)throw e}
  const m=new Map(),sh=new Map(),S=j.d.s?j.d.s.split(','):[];let n=0;j.d.r.forEach((s,i)=>{n+=j.d.d[i];m.set(s,n);if(S[i])sh.set(s,S[i])});MN.js=sh;
  const K=j.d.kr?new Map():null;n=0;if(K)j.d.kr.forEach((s,i)=>{n+=j.d.kd[i];let a=K.get(s);if(!a)K.set(s,a=[]);a.push([parseInt(j.d.ki[i],36),n])});MN.jk=K;MN.jt=m;MN.memo.clear();return m})().catch(e=>{MN.jtP=null;throw e}))}
const jtRank=seq=>MN.jt?MN.jt.get(seq)||0:0;
// The ranks mining needs. A slow or missing connection doesn't hold the reader or the list up.
async function mnRanks(){try{await mnFreq()}catch(e){}await jtSoon()}
// Waits up to 2.5 seconds, once, then not again for half a minute.
const jtSoon=()=>MN.jt?0:MN.jtW||(MN.jtW=Promise.race([jtFreq().catch(()=>{}),new Promise(r=>setTimeout(r,2500))]).then(()=>{setTimeout(()=>{MN.jtW=null},3e4)}));
// Known words: everything in your cards, mastered and Jiten words included.
function mnKw(){if(MN.kw)return MN.kw;const s=new Set();for(const c of SR.cards.values())if(!c.x&&c.t!=='k')s.add(c.w);return MN.kw=s}
function mnKnownN(){return Math.max(st.words||0,mnKw().size)}
function mnCut(){const p=mnPref().cut;if(p==='none')return Infinity;if(p&&p!=='auto')return +p;const k=mnKnownN();return MNCUT.find(c=>c>k)||MNCUT[MNCUT.length-1]}
// Inside the cutoff? It goes by the # shown (n), so a word with no number is only in when there's no limit. wordfreq stands in until Jiten's numbers are here.
function mnIn(id,cut,n=jtRank(id)){if(cut===Infinity)return true;if(!MN.jt)n=mnRank(id);return !!n&&n<=cut}
const mnK=n=>n===Infinity?'no limit':n>=1000?n/1000+'k':String(n);
const mnTop=n=>{const c=MNCUT.find(c=>n<=c);return !n?'not ranked':c?'top '+mnK(c):'past the top '+mnK(MNCUT[MNCUT.length-1])};
// What kind of word an entry is, for the guide's skip and Master rules.
const MNG=new Set(['prt','aux','aux-v','aux-adj','cop','conj']),MNAF=new Set(['pref','suf','n-suf','n-pref']),MNOLD=['arch','obs','obsc','rare','dated'];
function mnClass(e,w){const ss=e[3]||[],pos=s=>s[0].split(','),misc=s=>s[1].split(',');if(!ss.length)return 'n';
  if(pos(ss[0]).every(p=>MNG.has(p)))return 'g';
  if(ss.every(s=>misc(s).some(m=>MNOLD.includes(m))))return 'o';
  const all=new Set(ss.flatMap(pos)),mm=new Set(ss.flatMap(misc));
  if(all.has('exp')&&ss.every(s=>pos(s).includes('exp'))&&!['id','proverb','yoji'].some(x=>mm.has(x)))return 'p';
  if(ss.every(s=>pos(s).every(p=>MNAF.has(p))))return 'a';
  if(!e[1].length&&e[2].length&&e[2].every(r=>/^[ァ-ヺー・]+$/.test(r[0])))return MN.wasei.has(e[0])?'w':'l';
  if(/^[\p{Script=Han}々]+[ぁ-ゖ][\p{Script=Han}々]+[ぁ-ゖ]+$/u.test(w)&&[...all].some(p=>/^v5|^v1$/.test(p)))return 'c';
  return 'n'}
// In books, manga and subtitles only words with kanji count toward mining and get the yellow mark: kana is full of names, slang and drawn-out
// sounds, which are easy to split in the wrong place. Counts made before this stay saved, but a word last met in kana isn't offered (ように
// was once counted as 陽に). It comes back the next time it's met in kanji. Any kana word can still be looked up and added by hand.
const mnKj=x=>/[\u3400-\u4dbf\u4e00-\u9fff々]/.test(x||'');
// A kanji cut out of a longer name or word (菅 in 菅原, 浦 in 三浦, 秀 in 秀一) isn't counted, marked or offered. The dictionary has few names,
// so a name falls apart into single kanji. The sign of that is a one-kanji word touching another one-kanji piece, or a kanji that's in no
// word at all. After a longer word it's a word of its own (東京駅, 映画館), and so is a counter after a number (3年, 二冊). Right before a longer
// word with nothing in front it's nearly always a piece (慎 in 慎太郎), unless it's a prefix (新製品). 下さん cut out of 木下さん counts as a piece too.
// So does a kanji with a name's ending right after it (森さん, the 美 of まゆ美ちゃん), or after one or two loose kana (さ苗えちゃん).
const mnJoin=c=>!!c&&(mnKj(c)||/[ヶヵ]/.test(c)),MNNUM=/^[一二三四五六七八九十百千万億兆〇数何幾]+$/;
const MNEND=/^(ちゃん|さん|くん|さま)$/,MNEND1=/^(様|君|氏|殿)$/;
function mnNamed(s,toks,i){let q=toks[i][0]+1,j=i+1;if(/[0-9０-９]/.test(s[q-2]||''))return false;for(let n=0;n<3;n++){const t=toks[j]&&toks[j][0]===q?toks[j]:null,x=t?s.substr(q,t[1]):'';if(MNEND.test(x)||!n&&MNEND1.test(x))return !!n||!dPos(toks[i][2].e).has('suf');
    if(!/[ぁ-ゖー]/.test(s[q]||'')||/[はがをにでとものへやか]/.test(s[q])||t&&t[1]>1||!t&&toks[j]&&toks[j][0]<q)return false;if(t)j++;q++}return false}
function mnPiece(s,toks,i){const [p,l,it]=toks[i],a=s[p-1],b=s[p+l],ka=mnJoin(a);if(!mnKj(s[p]))return false;if(l>1)return ka&&/^.さん?$/.test(s.substr(p,l));
  const L=toks[i-1],R=toks[i+1],pv=L&&L[0]+L[1]===p?L:null,nx=R&&R[0]===p+1?R:null,ps=dPos(it.e),ctr=ps.has('ctr')||ps.has('num'),num=!!(ka&&pv&&MNNUM.test(s.substr(pv[0],pv[1])));
  if(ka&&(num?!ctr:!pv||pv[1]===1)||!ka&&mnNamed(s,toks,i))return true;if(!mnJoin(b)||num||/[0-9０-９]/.test(a||''))return false;
  return !nx||nx[1]===1||!ka&&!ps.has('pref')}
// The same question about a word f in a saved or tapped sentence: is every place it stands there a piece? Null when the dictionary can't be reached.
async function mnPieceIn(s,f){if(!s||!f||!mnKj(f[0])||f.length>1&&!/^.さん?$/.test(f))return false;const at=[];for(let p=s.indexOf(f);p>=0;p=s.indexOf(f,p+1))at.push(p);
  if(!at.length||!at.every(p=>mnJoin(s[p-1])||f.length===1&&/[\u3400-\u4dbf\u4e00-\u9fff々ヶヵぁ-ゖ]/.test(s[p+1]||'')))return false;const m=dMiss,toks=await mnTok(s);if(dMiss!==m)return null;
  const own=toks.map((t,i)=>i).filter(i=>s.substr(toks[i][0],toks[i][1])===f);return own.length?own.every(i=>mnPiece(s,toks,i)):at.every(p=>mnJoin(s[p-1])||mnJoin(s[p+1]))}
// Older counts can hold such pieces, or a word its sentence isn't read as any more (同じる, from 同じように). So each word's saved sentence is read
// again before the word is offered, once (MN.pc, saved in this browser). Raise MNRV when the splitting (mnTok, mnPiece) changes, so words are read
// again. A word that fails comes back the next time
// it's met, since that meeting's sentence takes the old one's place.
const mnPk=rec=>fpHash(rec.f+'\n'+rec.s);
const mnSeen=rec=>{const o=MN.pc.get(rec.id);return !!o&&o[0]===mnPk(rec)};
async function mnGone(rec){const {s,f}=rec;if(!s||!f||!s.includes(f))return false;if(!MN.jt)return mnPieceIn(s,f);const m=dMiss,toks=await mnTok(s);if(dMiss!==m)return null;
  return toks.every(([,,it],i)=>it.e[0]!==rec.id||mnPiece(s,toks,i))}
async function mnCheck(recs){let n=0;for(const r of recs){if(mnSeen(r)||!mnKj(r.f))continue;const jt=!!MN.jt,x=await mnGone(r);if(x!==null){MN.pc.set(r.id,[mnPk(r),x,jt]);if(jt)n++}}
  if(n)mnIdb('meta','readwrite',o=>o.put({v:MNRV,m:[...MN.pc].filter(x=>x[1][2])},'checked')).catch(()=>{})}
const mnWrong=rec=>{if(!rec.f)return false;if(!mnKj(rec.f))return true;return mnSeen(rec)&&MN.pc.get(rec.id)[1]};
const mnForms=e=>[...new Set([...e[1].map(k=>k[0]),...e[2].map(r=>r[0])])].slice(0,8);
// When you have far fewer cards here than known words (your SRS lives in Jiten, say), the most common half of your known-word
// count is taken as known, so the list doesn't fill up with words like その and 使う.
function mnFloor(){const K=st.words||0,n=mnKw().size;return n<K*.5?Math.round(K*.5):0}
const mnIsKnown=rec=>{const kw=mnKw();if(rec.fs.some(f=>kw.has(f)))return true;const r=mnRank(rec.id),fl=mnFloor();return !!(fl&&r&&r<=fl)};
// The rule itself: met 3 or more times, inside the cutoff, a word worth a card, not known, not skipped, and not a piece of a name or a kana match.
// Those last two come from the saved sentence, so run mnCheck on the words first.
const mnMaybe=(rec,cut)=>!!rec&&!rec.sk&&rec.n>=3&&(rec.cl==='n'||rec.cl==='w')&&mnIn(rec.id,cut)&&!mnIsKnown(rec);
const mnGood=(rec,cut=mnCut())=>mnMaybe(rec,cut)&&!mnWrong(rec);

// Words in a piece of text, as [start, length, lookup item]. Every place a dictionary word can start is looked up, and the
// split that reads best wins: fewer, more common words, with a cost for hiragana that only spells a word normally written in
// kanji (さんが as 参賀, いるか as 海豚). Intl.Segmenter's boundaries only break ties, since it splits kana-heavy text badly.
const MNSEG=(()=>{try{return new Intl.Segmenter('ja',{granularity:'word'})}catch(e){return null}})();
// Whether an entry is one normally written in hiragana: a kana-only word, a grammar word, or one marked usually kana that has
// this hiragana spelling (ガス is usually kana, but がす is not 瓦斯).
const mnKanaFirst=(it,span)=>{const e=it.e;if(MNG.has(e[3][0]&&e[3][0][0].split(',')[0]))return 1;const hira=span&&e[2].some(r=>r[0]===span||r[0]===it.form);
  return !e[1].length&&(hira||!span)||e[3].length&&e[3][0][1].split(',').includes('uk')&&(hira||!span)?1:0};
const mnKanaToo=(it,span,r)=>{const e=it.e,p=e[3][0]?e[3][0][0].split(','):[];
  return !!(r&&r<=500&&e[2][0]&&e[2][0][0]===span&&e[2][0][1]&&p.some(x=>/^(n|adv|adj-i|adj-na|v1|v5)/.test(x))&&!p.some(x=>/^(pref|suf|n-suf|pn)$/.test(x)))};
function mnCost(it,span){let c=1+it.why.length*.05;const r=mnRank(it.e[0]);if(MN.fq)c+=r?Math.max(0,Math.log2(r/1000))*.25:1.5;
  // A word normally written in kanji, matched in plain hiragana, costs more, and much more when it's rare.
  // Not for the most common nouns, verbs and adjectives, which are often written in kana when that's their main reading
  // (とき for 時 in 寝るとき, ほう for 方, かえる for 帰る). Prefixes and pronouns keep it (おお is rarely 大, なんだ is often なのだ).
  if(/^[ぁ-ゖー]+$/.test(span)&&!mnKanaFirst(it,span)&&!mnKanaToo(it,span,r))c+=MN.fq&&(!r||r>20000)?2.3:.8;
  // ...and more again when the match is one of its less usual readings (にい for 新, in 家にいた).
  if(/^[ぁ-ゖー]+$/.test(span)&&it.e[1].length&&it.e[2][0]&&it.e[2][0][0]!==span&&it.e[2][0][0]!==it.form)c+=.8;
  // A hiragana match that's not in the frequency list at all is a rare word, often one usually in kanji (はないか, a cuttlefish).
  if(MN.fq&&!r&&/^[ぁ-ゖー]{2,}$/.test(span)&&[...dPos(it.e)].every(x=>!MNG.has(x)&&x!=='exp'&&x!=='int'))c+=1.2;
  // A lone kana that isn't grammar is rarely a word of its own (き as 葱, or ガ + キ for ガキ).
  if(/^[ぁ-ゖァ-ヺ]$/.test(span)&&!MNG.has(it.e[3][0]&&it.e[3][0][0].split(',')[0]))c+=.8;
  // A lone kana that's only a set phrase (ざ, for ずば) is nearly always a piece of a longer word.
  if(/^[ぁ-ゖァ-ヺ]$/.test(span)&&[...dPos(it.e)].every(x=>x==='exp'))c+=2;
  // Katakana and hiragana mixed (スが, from グリフィスが) is a word only when the dictionary writes it that way (サボる), or its kanji has the same ending
  // (コワい for 怖い). Small and drawn-out
  // katakana after hiragana are just a way to write the sound (まァ).
  if(/^[ぁ-ゖァ-ヺー]+$/.test(span)&&/[ぁ-ゖ]/.test(span)&&/[ァ-ヺ]/.test(span.replace(/[ァィゥェォッャュョ]/g,''))&&!it.e[1].concat(it.e[2]).some(x=>x[0]===it.form)&&
    !it.e[1].some(x=>(/[ぁ-ゖ]+$/.exec(x[0])||[])[0]===(/[ぁ-ゖ]+$/.exec(it.form)||[])[0]))c+=2.5;
  // A word written only in katakana, matched in hiragana (すか as スカ, in 何ですか), is almost never that word.
  if(/^[ぁ-ゖー]+$/.test(span)&&!it.e[1].length&&it.e[2].length&&it.e[2].every(r=>/^[ァ-ヺー・]+$/.test(r[0])))c+=1.2;
  // Set phrases cost more, except でしょう and だろう, which are grammar, and slang written only in kana (ざまぁ).
  if(it.len>=3&&[...dPos(it.e)].every(x=>x==='exp'||x==='int')&&!/^(でしょう|でしょ|だろう)$/.test(span)&&!(!it.e[1].length&&it.e[3].every(s=>s[1].split(',').includes('sl'))))c+=1.5;
  // A kanji match that isn't the entry's usual spelling (本 as 元, read もと) costs a little more than the entry spelled that way (本, ほん).
  if(/\p{Script=Han}/u.test(span)&&it.e[1].length&&it.e[1][0][0]!==span&&it.e[1][0][0]!==it.form&&!it.e[1][0][0].startsWith(span))c+=.3;return c}
// Dictionary words that share a spelling in kanji: when another one is at least 3 times higher on Jiten, it's that one (彼 is かれ, not あれ;
// 市場 is しじょう, not いちば; 達した is 達する, not 達す). Not when that word is usually written another way (とき for 秋),
// unless this one is a kana word that isn't on Jiten's list at all and the other is in its top 25,000 (彼等 is かれら, not あれら).
const mnUk=e=>!!e[3].length&&e[3][0][1].split(',').includes('uk');
function mnReading(it,span,all){if(!MN.jt||!mnKj(span))return it;const r=x=>jtRank(x.e[0])||1e9,odd=x=>!!x.e[1].length&&x.e[1][0][0]!==span&&x.e[1][0][0]!==x.form&&!x.e[1][0][0].startsWith(span),own=odd(it),un=!jtRank(it.e[0])&&mnUk(it.e);let b=it;
  for(const x of all)if(x.len===it.len&&x.why.length===it.why.length&&(x.form===it.form||/す$/.test(it.form)&&x.form===it.form+'る')&&(own||!odd(x)||un&&r(x)<=25e3)&&r(x)*3<r(it)&&r(x)<r(b))b=x;return b}
// A rare verb that's only a common word and what follows it: 同じよう is 同じ + よう, not 同じる, and 戦いで is 戦い + で, not 戦ぐ.
const mnTail=(it,span,all)=>!!it.why.length&&!!MN.jt&&mnKj(span[0])&&all.some(x=>{if(x.why.length||x.len>=it.len||!/^(よう|で|に|と)$/.test(span.slice(x.len)))return false;const a=jtRank(x.e[0]);return !!a&&a*4<(jtRank(it.e[0])||1e9)});
// lk: a ready-made lookup for a whole text (first.js), or none.
async function mnTok(s,lk){if(MN.memo.has(s))return MN.memo.get(s);const miss=dMiss,n=s.length,ends=new Set([0,n]);try{await mnFreq()}catch(e){}if(!MN.jt)jtFreq().catch(()=>{});
  if(MNSEG)for(const x of MNSEG.segment(s)){ends.add(x.index);ends.add(x.index+x.segment.length)}
  // Choices at each start: the best entry for each length. Longer set phrases cost more, so plain words win unless the phrase saves a lot.
  const ph=[],at=await Promise.all(s.split('').map(async(ch,p)=>{if(!dJa.test(s[p]))return [];let res=null;try{res=lk?lk(s,p):await dLookup(s.slice(p))}catch(e){return []}if(!res)return [];
    // のでは is almost always の + では (のではないか), so ので before は costs a little more. A word ending in で right before
    // す, しょう or した is almost always cut out of です, でしょう or でした (何ですか is 何 + です + か, not 何で + すか).
    // 彼の is 彼 + の (かれの). The dictionary also has it as an old spelling of あの and かの, and 彼の人 of あの人. 彼の地 stays かのち.
    // いいよ is いい + よ, not い + いよ (いる), いいか is いい + か, いいさ is いい + さ, and 安いのっていいよね has の + って, not 乗って.
    // Rough speech (うめえ for うまい) gives way to a pronoun spelled just that way (おめえ, you).
    const by=new Map(),all=res.all||res.items,ex=new Set(all.filter(x=>!x.why.length&&dPos(x.e).has('pn')).map(x=>x.len));
    for(const it of all){const span=s.substr(p,it.len),c=mnCost(it,span)+(it.why[0]==='casual'&&it.why.length===1&&ex.has(it.len)?1.5:0)-(ends.has(p+it.len)?.1:0)+(span==='ので'&&s[p+2]==='は'?.5:0)+(span.length>1&&/で$/.test(span)&&/^(す|しょう|した)/.test(s.slice(p+it.len))?1.5:0)+(mnTail(it,span,all)?1.5:0)+(/^彼の(?!地)/.test(span)?1.5:0)+(/^い[よかさ]$/.test(span)&&s[p-1]==='い'||/^い.$/.test(span)&&/[てで]い$/.test(s.slice(0,p))?1:0)+(span==='のって'&&s[p-1]!=='に'&&/[いよ]/.test(s[p+3]||'')?1.2:0),o=by.get(it.len);if(!o||c<o[1])by.set(it.len,[it,c])}
    ph[p]=all;return [...by.entries()].map(([len,[it,c]])=>[len,dIku(mnReading(it,s.substr(p,len),all),all,s[p-1]),c])}));
  at.forEach((l,p)=>l.forEach(o=>{if(o[0]>3&&o[2]>1&&dExp(o[1].e)&&dNoCut(s,p,o[0],ph[p],q=>at[q].map(([n,it,c])=>[n,c])))o[2]=1}));at.forEach((l,p)=>l.forEach(o=>{o[2]+=dMoshi(s,p,o[0])}));
  // Cheapest path through the text. A Japanese character left out of every word costs more than any one word.
  const best=new Array(n+1).fill(Infinity),from=new Array(n+1);best[0]=0;
  for(let p=0;p<n;p++){if(best[p]===Infinity)continue;const skip=best[p]+(dJa.test(s[p])?2.6:0);if(skip<best[p+1]){best[p+1]=skip;from[p+1]=null}
    for(const [len,it,c] of at[p]){const q=p+len;if(q<=n&&best[p]+c<best[q]){best[q]=best[p]+c;from[q]=[p,len,it]}}}
  const out=[];for(let q=n;q>0;){const f=from[q];if(f){out.push(f);q=f[0]}else q--}out.reverse();
  if(dMiss===miss)MN.memo.set(s,out);if(MN.memo.size>800)MN.memo.delete(MN.memo.keys().next().value);return out}
// Text of an element without furigana, with each character's text node and offset so words can be underlined.
function mnText(el){const map=[];let t='';const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('rt,rp')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(w.nextNode()){const n=w.currentNode;for(let i=0;i<n.nodeValue.length;i++){map.push([n,i]);t+=n.nodeValue[i]}}return{t,map}}
function mnSentences(t){const out=[];const re=/[^。！？!?\n]+[。！？!?」』）)]*/g;let m;while((m=re.exec(t)))if(dJa.test(m[0]))out.push([m.index,m[0]]);return out}
// Read an element: count its sentences (when count is true and the sentence is new) and underline words ready to add.
// When a word reaches its 3rd meeting, text already on screen is checked again so it gets its underline there too.
function mnScan(el,count,src,was){if(!el||!(mnPref().on||wcOn()))return;MN.els.add(el);const sp=count?snSpot(el):null;MN.q=MN.q.then(async()=>{await mnScan1(el,count,src,was,sp);if(MN.redo){MN.redo=false;for(const x of [...MN.els]){if(!x.isConnected){MN.els.delete(x);continue}if(x!==el)await mnScan1(x,false,src)}}}).catch(()=>{})}
async function mnScan1(el,count,src,was,sp){if(!el.isConnected)return;await mnLoad();await SR.ready;const cut=mnCut();await mnRanks();
  if(MN.hl)MN.marks=MN.marks.filter(([r,,sp,mb])=>{const n=r.startContainer;if(!n.isConnected||el.contains(n)){if(mb)mOvPut(mb);else if(sp)sp.classList.remove('mn');else MN.hl.delete(r);return false}return true});wcDrop(el);
  const span=WCSPAN&&!!el.closest('#rdr'),skip=x=>!mnKj(x);if(span)wcUnwrap(el);
  await snLoad();let {t,map}=mnText(el);const put=[],snt=[],sen=[],mine=!!mnPref().on,all=[];
  // A corrected manga bubble: words already counted from the misread text aren't counted again, only the ones the correction brought in.
  const had=new Set();if(was&&mine&&count)for(const [,s] of mnSentences(was))if(MN.snt.has(fpHash(s.replace(/\s+/g,' ').trim()))){const w=await mnTok(s);w.forEach(([,,it],i)=>{if(!mnPiece(s,w,i))had.add(it.e[0])})}
  // The misread sentences come off the cards, unless the corrected text still has them.
  if(was&&mine&&count){const now=new Set(mnSentences(t).map(x=>fpHash(x[1].replace(/\s+/g,' ').trim())));await snOff(mnSentences(was).map(x=>fpHash(x[1].replace(/\s+/g,' ').trim())).filter(h=>!now.has(h)).map(snId).filter(h=>SN.a.has(h)).map(h=>'*|'+h))}
  for(const [at,s0] of mnSentences(t)){const s=s0.replace(/\s+/g,' ').trim(),toks=await mnTok(s0),h=fpHash(s),fresh=mine&&count&&!MN.snt.has(h);all.push([at,toks,s0]);
    if(mine)await mnCheck(toks.map(([,,it])=>MN.w.get(it.e[0])).filter(r=>mnMaybe(r,cut)));
    if(fresh){MN.snt.add(h);snt.push(h);mnSntNew().add(h);const once=new Set();
      for(const [i,[p,len,it]] of toks.entries()){const e=it.e;if(once.has(e[0])||had.has(e[0])||skip(s0.substr(p,len))||mnPiece(s0,toks,i))continue;once.add(e[0]);let rec=MN.w.get(e[0]);
        if(!rec){const v=dView(it),cl=mnClass(e,v.w);if(cl==='g')continue;rec={id:e[0],n:0,w:v.w,r:v.r,m:dMeaning(v).slice(0,160),cl,fs:mnForms(e),t0:Date.now()};MN.w.set(e[0],rec)}
        const ok=mnGood(rec,cut);mnBump(rec,src);rec.t=Date.now();if(s.length>120&&rec.s)await mnCheck([rec]);
        // The title goes with the sentence it came from, so a card never names another book.
        if(s.length<=120||!rec.s||mnWrong(rec)){const o=await snOld(rec);if(o)sen.push(o);rec.s=s.slice(0,200);rec.f=s0.substr(p,len);rec.src=src||''}
        if(!ok&&mnGood(rec,cut)){MN.redo=true;MN.fresh.add(rec.id)}
        put.push(rec)}}
    // Kept with its source (sents.js). A sentence counted before that was so is picked up when it's read again.
    if(mine&&count&&!SN.a.has(snId(h))){const x=snMeet(s,s0,toks,src,sp&&sp(at));if(x)sen.push(x)}}
  const gram=(it,rec)=>(rec?rec.cl:mnClass(it.e,dView(it).w))==='g';
  if(span&&el.isConnected){const w=[];for(const [at,toks] of all)for(const [p,len,it] of toks)if(!gram(it,MN.w.get(it.e[0])))w.push([at+p,len]);wcWrap(map,w);map=mnText(el).map}
  for(const [at,toks,s0] of all)for(const [i,[p,len,it]] of toks.entries()){const rec=MN.w.get(it.e[0]);if(mine&&rec&&mnGood(rec,cut)&&!skip(t.substr(at+p,len))&&!mnPiece(s0,toks,i))mnMark(map,at+p,len,rec.id);
      if(!gram(it,rec))wcMark(map,at+p,len,it)}
  if(put.length)mnPut(put);if(sen.length)await snPut(sen).catch(()=>{});
  if(snt.length){mnIdb('snt','readwrite',o=>{snt.forEach(h=>o.put(1,h))}).catch(()=>{});tabTell('s',snt)}}
// Underlines use the CSS Highlight API, so the page's own text is never changed.
function mnMark(map,i,len,id){try{if(!window.CSS||!CSS.highlights||!window.Highlight||!map[i]||!map[i+len-1])return;if(!MN.hl){MN.hl=new Highlight();CSS.highlights.set('tsmine',MN.hl)}
  const r=document.createRange(),a=map[i],b=map[i+len-1];r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]+1);const mb=mMb(a[0]),sp=wcSpanOf(map,i,len);if(mb)mOvPut(mb);else if(sp)sp.classList.add('mn');else MN.hl.add(r);MN.marks.push([r,id,sp,mb])}catch(e){}}
function mnUnmark(id){if(!MN.hl)return;MN.marks=MN.marks.filter(([r,x,sp,mb])=>{if(id==null||x===id||!r.startContainer.isConnected){if(mb)mOvPut(mb);else if(sp)sp.classList.remove('mn');else MN.hl.delete(r);return false}return true})}
const mnClear=()=>{mnUnmark(null);MN.els.clear();wcDrop(null)};
// After a book, manga or video closes: if words reached their 3rd meeting there, say how many are ready to mine, with a way to the list. Results for a finished volume come first.
function mnAfter(){if(!mnPref().on)return;MN.q=MN.q.then(async()=>{await mnCheck([...MN.fresh].map(id=>MN.w.get(id)).filter(Boolean));const n=[...MN.fresh].filter(id=>mnGood(MN.w.get(id))).length;MN.fresh.clear();if(!n)return;if(fnEnd)fnEnd.then(()=>mnSay(n));else mnSay(n)}).catch(()=>{})}
function mnSay(n){document.querySelectorAll('.mnnote').forEach(x=>x.remove());const el=document.createElement('div');el.className='svnote mnnote';el.setAttribute('role','status');
  el.innerHTML=`<span>${n} new word${n===1?'':'s'} ready to mine</span><button type="button" class="prim">See them</button><button type="button" class="x" aria-label="Close">×</button>`;
  const go=()=>{clearTimeout(t);el.remove()},t=setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),700)},12000);
  el.querySelector('.prim').onclick=()=>{go();show('words');const f=$('mnFold');if(f)f.open=true;setTimeout(()=>{const c=$('mnCard');if(c)c.scrollIntoView({block:'start',behavior:'smooth'})},50)};el.querySelector('.x').onclick=go;noteSwipe(el,go);
  document.body.append(el)}
// After cards change: the known-word list is rebuilt and words now known lose their underline.
function mnKnownChanged(){MN.kw=null;if(!MN.marks.length)return;const gone=new Set();for(const [,id] of MN.marks){const rec=MN.w.get(id);if(rec&&!mnGood(rec))gone.add(id)}gone.forEach(mnUnmark);try{if(!$('p-words').hidden)mnDraw()}catch(e){}}
// Book reader: the paragraphs on screen. Manga: the text boxes on a page. Subtitles: the line showing.
function mnBook(){if(!rd||!(mnPref().on||wcOn()))return;const mine=!!mnPref().on;const sc=$('rScr'),R=sc.getBoundingClientRect(),live=!rd.held&&!rd.idle,src=rd.meta.title||rd.meta.name;let any=false;
  for(const el of rd.leaves){const b=el.getBoundingClientRect(),vis=rd.pref.v?(b.left<R.right&&b.right>R.left):(b.bottom>R.top&&b.top<R.bottom);if(!vis){if(any)break;continue}any=true;
    if(live&&mine&&el._mn!=='c'){el._mn='c';mnScan(el,true,src)}else if(!el._mn){el._mn='m';mnScan(el,false,src)}}}
function mnManga(i,count){if(!mg||!(mnPref().on||wcOn()))return;document.querySelectorAll(`#mView .mpg[data-i="${i}"] .mblk`).forEach(el=>mnScan(el,count&&!mg.held&&!mg.idle,mg.meta.title||mg.meta.name,el._fx&&el._fx.f?mFxWas(el._fx):''))}
function mnSub(){const el=$('ytSub');if(!el||!yt)return;MN.q=MN.q.then(()=>{mnClear()});mnScan(el,true,ytName())}

// The lookup popup: one line on what the guide says about this word. Its Acquire button is in the popup itself (words.js).
const MNSAY={g:'Grammar word. Learn it with your grammar, not as a card.',o:'Old or rare word. Skip it.',l:'Loanword. Press Acquire if you know the English.',a:'Prefix or suffix. Press Acquire.',
  p:'Set phrase. If its parts already tell you the meaning, press Acquire.',c:'Compound verb. Press Acquire if you know both verbs.'};
async function mnHint(box,it,v,full,ctx){if(!mnPref().on||!box)return;await mnLoad();await SR.ready;const cut=mnCut();await mnRanks();const piece=!!ctx&&await mnPieceIn(ctx.sentence,ctx.f);if(!box.isConnected)return;
  const e=it.e,cl=mnClass(e,v.w),rec=MN.w.get(e[0])||{id:e[0],n:0,w:v.w,r:v.r,m:dMeaning(v).slice(0,160),cl,fs:mnForms(e)};if(mnIsKnown(rec))return;
  const num=MN.jt?jtNum(e,v.w):mnRank(e[0]),inCut=mnIn(e[0],cut,num),seen=`Seen ${rec.n} time${rec.n===1?'':'s'}`,top=mnTop(num),Top=top[0].toUpperCase()+top.slice(1),kana=!!(ctx&&ctx.f&&!mnKj(ctx.f));let txt,good=false;
  if(!full&&!'lapc'.includes(cl))return;
  if(MNSAY[cl])txt=MNSAY[cl];
  else if(!ctx)return; // The popup already shows the frequency rank.
  else if(piece)txt='Looks like part of a longer name or word here, so it isn\'t counted.';
  else if(!inCut)txt=`${kana&&!rec.n?Top:seen+' · '+top}. Outside your top ${mnK(cut)}, so skip it for now.`;
  else if(rec.n<3)txt=kana?`${Top}. Kana words aren't counted, so add it if it's useful to you.`:`${seen} · ${top}. Add it once you've seen it 3 times.`;
  else{good=true;txt=`${seen} · ${top}. Good one to add.`+(mnAddedToday()>=10?' You have added 10 today already.':'')}
  if(cl==='w'&&inCut&&!piece)txt='Made-in-Japan English, so it needs a card. '+txt;
  box.className='dlmn'+(good?' good':'');box.textContent=txt;
}
async function mnMaster(rec,v,ctx){await SR.ready;const now=Date.now(),c={id:sId('c'),t:'',w:v?v.w:rec.w,r:v?v.r:rec.r,m:v?dMeaning(v):rec.m,s:ctx&&ctx.sentence||rec.s||'',f:ctx&&ctx.f||rec.f||'',src:ctx&&ctx.src||rec.src||'',n:'',seq:rec.id||0,a:now,u:now,q:sQ0(),sus:2,x:0};
  SR.cards.set(c.id,c);await sPutCards([c]);banner(`Marked ${c.w} as acquired.`);srsChanged()}
function mnAddedToday(){const t0=sMid(Date.now());let n=0;for(const c of SR.cards.values())if(!c.x&&c.t!=='k'&&!c.sus&&c.a>=t0&&c.src!=='Jiten'&&!c.id.startsWith('cg-'))n++;return n}

// Words page: the words ready to add, most met first; words that use kanji you know come before others met as often.
// Each shows its Jiten number, and a tag when it has a kanji that's in none of your cards. No tag while mnFloor stands in for your word list,
// since then your cards don't show which kanji you know.
let mnMore=false,mnDrawN=0;
// A word's Jiten # beside its count, here and in Words to know first.
const mnNo=id=>MN.jt?` <span class="mnn"${jtRank(id)?` title="Jiten frequency rank">#${jtRank(id).toLocaleString()}`:'>not ranked'}</span>`:'';
async function mnDraw(){const turn=++mnDrawN;const box=$('mnList');if(!box)return;const pr=mnPref();$('mnOn').checked=!!pr.on;$('mnCut').value=pr.cut||'auto';
  const cut=mnCut();$('mnCutNow').textContent=pr.cut==='auto'||!pr.cut?`Auto is top ${mnK(cut)} for you now, from ${mnKnownN().toLocaleString()} known words.`:'';
  if(!pr.on){box.innerHTML='<p class="mute small">Word counting is off.</p>';$('mnHead').textContent='';$('mnSum').textContent='Word counting is off';return}
  await mnLoad();await SR.ready;await mnRanks();
  const may=[...MN.w.values()].filter(r=>mnMaybe(r,cut));if(!box.children.length&&may.filter(r=>!mnSeen(r)).length>60)box.innerHTML='<p class="mute small">Checking your words…</p>';
  await mnCheck(may);if(turn!==mnDrawN)return;
  if(may.length&&!MN.jt)jtFreq().then(()=>{if(turn===mnDrawN)mnDraw()}).catch(()=>{});
  const kk=new Set();for(const w of mnKw())for(const ch of w)if(/\p{Script=Han}/u.test(ch))kk.add(ch);
  const kn=rec=>{const h=[...rec.w].filter(ch=>/\p{Script=Han}/u.test(ch));return h.length&&h.every(ch=>kk.has(ch))?1:0};
  const kc=new Set(kk),fl=mnFloor();for(const c of SR.cards.values())if(!c.x&&c.t==='k')kc.add(c.w);
  const nk=rec=>!fl&&[...(mnKj(rec.w)?rec.w:rec.f||'')].some(ch=>mnKj(ch)&&ch!=='々'&&!kc.has(ch));
  const list=may.filter(r=>mnGood(r,cut)).sort((a,b)=>b.n-a.n||kn(b)-kn(a)||(jtRank(a.id)||1e9)-(jtRank(b.id)||1e9)),today=mnAddedToday();
  $('mnHead').textContent=`${list.length} word${list.length===1?'':'s'} ready. Added today: ${today}. The guide says 5 to 10 new words a day.`;
  $('mnSum').textContent=list.length?`${list.length.toLocaleString()} word${list.length===1?'':'s'} ready · ${today} added today`:'No words ready yet';
  $('mnFloor').hidden=!fl;if(fl)$('mnFloor').textContent=`You have fewer cards here than known words, so the ${fl.toLocaleString()} most common words count as known. Import your Jiten words in Settings and Tsumiage goes by your own list.`;
  if(!list.length){box.innerHTML=`<p class="mute small">${MN.w.size?'Nothing yet. Words with kanji show up here once you have seen them 3 times in immersion.':'Read a book, manga or subtitles here, and words with kanji you meet 3 times show up in this list.'}</p>`;return}
  const show=mnMore?list.slice(0,200):list.slice(0,12),sn=new Map(await Promise.all(show.map(async r=>[r.id,(await snList(r).catch(()=>[])).reverse()])));if(turn!==mnDrawN)return;
  const open=new Set([...box.querySelectorAll('.mnr details[open]')].map(d=>d.closest('.mnr').dataset.id));
  box.innerHTML=show.map(r=>`<div class="mnr" data-id="${r.id}"><div class="mnw"><b lang="ja">${esc(r.w)}</b>${r.r&&r.r!==r.w?` <span class="mute" lang="ja">${esc(r.r)}</span>`:''} <span class="mnn">${r.n}×</span>${mnNo(r.id)}${nk(r)?'<span class="mnkk">new kanji</span>':''}</div>
    <div class="mnm small">${esc(r.m)}</div>${(l=>l.length?snRow(l[0],r.w)+(l.length>1?`<details class="snmo small"${open.has(String(r.id))?' open':''}><summary>${l.length-1} more sentence${l.length===2?'':'s'}</summary>${l.slice(1,51).map(x=>snRow(x,r.w)).join('')}${l.length>51?`<p class="mute">The newest 51 of ${l.length.toLocaleString()}. The card gets them all.</p>`:''}</details>`:''):'')(sn.get(r.id))}
    <div class="mnb"><button type="button" class="out" data-mn="add">+ Add</button><button type="button" data-mn="ms">Acquire</button><button type="button" data-mn="sk" aria-label="Skip ${esc(r.w)}">Skip</button></div></div>`).join('')+
    (list.length>show.length?`<button type="button" class="lnk" id="mnMoreB">Show ${Math.min(200,list.length)-show.length} more</button>`:'')}
(function mnBind(){const box=$('mnList');if(!box)return;
  box.onclick=async e=>{if(e.target.id==='mnMoreB'){mnMore=true;return mnDraw()}const b=e.target.closest('[data-mn]');if(!b)return;const rec=MN.w.get(+b.closest('.mnr').dataset.id);if(!rec)return;
    if(b.dataset.mn==='add')await srsAdd({w:rec.w,r:rec.r,m:rec.m,s:rec.s||'',f:rec.f||'',src:rec.src||'',seq:rec.id});
    else if(b.dataset.mn==='ms')await mnMaster(rec);
    else{rec.sk=1;mnTouch(rec);mnPut([rec]);mnUnmark(rec.id)}
    mnDraw()};
  $('mnOn').onchange=e=>{st.mine=Object.assign({},st.mine,{on:e.target.checked?1:0});save();if(!e.target.checked)mnClear();mnDraw()};
  $('mnCut').onchange=e=>{st.mine=Object.assign({},st.mine,{cut:e.target.value});save();MN.kw=null;mnClear();mnDraw()};
  $('mnReset').onclick=async()=>{if(!confirm('Clear your skipped words, so they can come back to this list?'))return;await mnLoad();const ch=[];MN.w.forEach(r=>{if(r.sk){delete r.sk;mnTouch(r);ch.push(r)}});
    if(ch.length)await mnPut(ch);banner(ch.length?`${ch.length} skipped word${ch.length===1?'':'s'} can come back.`:'No skipped words.');mnDraw()}})();

// ---------- Mining sync ----------
// The sheet's Mining tab has one row per word met in immersion, and the Seen tab lists the sentences already counted (as short
// fingerprints, many to a cell), so a sentence read on the phone isn't counted again on the tablet. Each device keeps its own count
// of each word (nd), and a word's count is their sum: two devices counting at once never lose each other's counts. Skips and the
// example sentence go by the newer change. The whole tab is read when the app comes back on screen, and otherwise at most every 5 minutes; changed words are written to their own rows.
const MNH=['ID','Word','Reading','Meaning','Kind','Forms','First seen','Last seen','Sentence','Word in sentence','Source','Skipped','Counts by device','Updated','Counts by title'];
const mnDev=()=>{let d='';try{d=localStorage.getItem(STORE+'-devid')||''}catch(e){}if(!d){d=Math.random().toString(36).slice(2,10);try{localStorage.setItem(STORE+'-devid',d)}catch(e){}}return d};
const mnSum=nd=>Object.values(nd||{}).reduce((a,b)=>a+(+b||0),0);
function mnNd(rec){if(!rec.nd)rec.nd={[mnDev()]:rec.n||0};return rec.nd}
function mnTouch(rec){rec.u=Date.now();rec.ns=1}
function mnBump(rec,src){const nd=mnNd(rec),me=mnDev();nd[me]=(nd[me]||0)+1;rec.n=mnSum(nd);if(src)mnTitleBump(rec,me,src);mnTouch(rec)}
// Counts by title, for "seen in" on word cards: each device keeps its own count for each title (td), and a title's count is
// their sum, as for the word's own count. Started in v323, so earlier meetings aren't split by title. Up to 30 titles a device.
function mnTitleBump(rec,me,src){src=String(src).slice(0,120);const td=rec.td||(rec.td={}),m=td[me]||(td[me]={});m[src]=(m[src]||0)+1;
  const ks=Object.keys(m);if(ks.length>30){ks.sort((a,b)=>m[a]-m[b]);for(const k of ks.slice(0,ks.length-30))if(k!==src)delete m[k]}}
function mnTitles(rec){const o={};for(const m of Object.values((rec&&rec.td)||{}))for(const [t,c] of Object.entries(m||{}))o[t]=(o[t]||0)+(+c||0);
  return Object.entries(o).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}
function mnSntNew(){return MN.sntNew||(MN.sntNew=new Set())}
const mnRow=r=>[r.id,r.w||'',r.r||'',r.m||'',r.cl||'',JSON.stringify(r.fs||[]),r.t0?new Date(r.t0).toISOString():'',r.t?new Date(r.t).toISOString():'',r.s||'',r.f||'',r.src||'',r.sk?1:'',JSON.stringify(mnNd(r)),r.u||0,r.td?JSON.stringify(r.td):''];
function mnUnrow(x){let fs=[],nd={};try{fs=JSON.parse(x[5]||'[]')}catch(e){}try{nd=JSON.parse(x[12]||'{}')||{}}catch(e){}let td=null;try{td=x[14]?JSON.parse(x[14]):null}catch(e){}const T=v=>{if(!v)return 0;if(typeof v==='number')return v;const t=Date.parse(v);return isNaN(t)?0:t};
  const r={id:+x[0],w:String(x[1]||''),r:String(x[2]||''),m:String(x[3]||''),cl:String(x[4]||''),fs,t0:T(x[6]),t:T(x[7]),s:String(x[8]||''),f:String(x[9]||''),src:String(x[10]||''),nd,u:+x[13]||0};
  if(td&&typeof td==='object')r.td=td;if(+x[11])r.sk=1;r.n=mnSum(nd);return r}
// Merge another device's title counts in: per device and title, the larger count. Returns whether anything changed.
function mnTdMerge(L,td){if(!td||typeof td!=='object')return false;let ch=false;for(const [d,m] of Object.entries(td)){if(!m||typeof m!=='object')continue;const mine=(L.td||(L.td={}))[d]||(L.td[d]={});
  for(const [t,c] of Object.entries(m))if((+c||0)>(mine[t]||0)){mine[t]=+c;ch=true}}return ch}
// Whether this browser has title counts the sheet's row lacks, so the row needs writing.
function mnTdAhead(td,R){for(const [d,m] of Object.entries(td||{}))for(const [t,c] of Object.entries(m||{}))if(c>(+((R||{})[d]||{})[t]||0))return true;return false}
let mnPullAt=0,mnRows=null,mnRowsId='';
// Coming back to the app reads the tab again, so words counted on another device show up right away.
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')mnPullAt=0});
async function mnSync(id){await mnLoad();const MK={tab:STORE+'-mntab',seen:STORE+'-seenrows-'};
  if(ls.get(MK.tab)!==id){const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title),add=['Mining','Seen'].filter(t=>!have.includes(t));
    if(add.length){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:add.map(t=>({addSheet:{properties:{title:t,gridProperties:{frozenRowCount:1}}}}))})});
      await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:add.map(t=>({range:t+'!A1',values:[t==='Mining'?MNH:['Sentences already counted']]}))})});ls.del(MK.seen+id)}
    ls.set(MK.tab,id);mnRows=null}
  // Sheets made before v323 have 14 headings; the Counts by title column gets its heading once.
  if(ls.get(STORE+'-mnhdr-'+id)!=='15'){await api(`${SHEETS}/${id}/values/Mining!O1?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values:[['Counts by title']]})});ls.set(STORE+'-mnhdr-'+id,'15')}
  // Sentences counted here but not on the sheet yet (marked 1 in this browser; 2 once sent).
  if(!MN.sntScan){MN.sntScan=1;try{const db=await mnDb();await new Promise((ok,no)=>{const q=db.transaction('snt').objectStore('snt').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return ok();if(c.value!==2)mnSntNew().add(c.key);c.continue()};q.onerror=()=>no(q.error)})}catch(e){}}
  await snLoad();const me=mnDev(),put=[],old=[],now=Date.now();let changed=false;
  if(!mnRows||mnRowsId!==id||now-mnPullAt>5*60e3){const from=+ls.get(MK.seen+id)||0;
    const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Mining!A2:O&ranges=Seen!A${from+2}:A&valueRenderOption=UNFORMATTED_VALUE`);const [mv,sv]=r.valueRanges.map(v=>v.values||[]);
    mnRows=new Map();mnRowsId=id;mnPullAt=now;
    mv.forEach((x,i)=>{if(!x[0])return;const R=mnUnrow(x);if(!R.id)return;const row=i+2;let L=MN.w.get(R.id);
      if(mnRows.has(R.id)){const A=MN.w.get(R.id);if(A){const nd=mnNd(A);for(const [d,c] of Object.entries(R.nd))if((+c||0)>(nd[d]||0)){nd[d]=+c;A.n=mnSum(nd);A.ns=1;put.push(A);changed=true}if(mnTdMerge(A,R.td)){A.ns=1;put.push(A)}}return}
      mnRows.set(R.id,row);
      if(!L){MN.w.set(R.id,R);put.push(R);changed=true;return}
      const nd=mnNd(L),was=JSON.stringify(nd);let mine=false;
      for(const [d,c] of Object.entries(R.nd))if((+c||0)>(nd[d]||0))nd[d]=+c;
      for(const [d,c] of Object.entries(nd))if(c>(+R.nd[d]||0))mine=true;
      const tdWas=JSON.stringify(L.td||null);mnTdMerge(L,R.td);if(mnTdAhead(L.td,R.td))mine=true;const tdCh=JSON.stringify(L.td||null)!==tdWas;
      const took=R.u>(L.u||0);
      if(took&&R.s&&R.s!==L.s)old.push(Object.assign({},L));
      if(took){for(const k of ['w','r','m','cl','fs','s','f','src','t'])if(R[k]!==undefined&&R[k]!=='')L[k]=R[k];if(R.s)L.src=R.src||'';if(R.sk)L.sk=1;else delete L.sk;L.u=R.u;if(L.ns&&!mine)delete L.ns}
      else if((L.u||0)>R.u)mine=true;
      L.t0=Math.min(L.t0||Infinity,R.t0||Infinity);if(!isFinite(L.t0))delete L.t0;
      L.n=mnSum(nd);if(mine)L.ns=1;if(mine||tdCh||JSON.stringify(nd)!==was||took){put.push(L);if(JSON.stringify(nd)!==was||took)changed=true}});
    // Sentences other devices counted.
    const got=[];sv.forEach(x=>String(x[0]||'').split(' ').forEach(h=>{if(h&&!MN.snt.has(h)){MN.snt.add(h);got.push(h)}}));
    if(got.length)await mnIdb('snt','readwrite',o=>{got.forEach(h=>o.put(2,h))}).catch(()=>{});
    ls.set(MK.seen+id,String(from+sv.length))}
  // Words to write: changed here since the last write, or new here (no row yet). Words seen before this version get a row too.
  const out=[...MN.w.values()].filter(r=>r.ns||!mnRows.has(r.id));
  const upd=out.filter(r=>mnRows.has(r.id)),add=out.filter(r=>!mnRows.has(r.id));
  for(let i=0;i<upd.length;i+=1000){const part=upd.slice(i,i+1000);
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:part.map(r=>({range:`Mining!A${mnRows.get(r.id)}`,values:[mnRow(r)]}))})});
    part.forEach(r=>{delete r.ns;put.push(r)})}
  for(let i=0;i<add.length;i+=2000){const part=add.slice(i,i+2000);
    const j=await api(`${SHEETS}/${id}/values/Mining!A1:O:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:part.map(mnRow)})});
    const m=String(j&&j.updates&&j.updates.updatedRange||'').match(/!A(\d+)/),r0=m?+m[1]:0;part.forEach((r,k)=>{if(r0)mnRows.set(r.id,r0+k);delete r.ns;put.push(r)});if(!r0)mnRows=null}
  const ns=[...mnSntNew()];
  for(let i=0;i<ns.length;i+=3000){const part=ns.slice(i,i+3000);
    await api(`${SHEETS}/${id}/values/Seen!A1:A:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:[[part.join(' ')]]})});
    await mnIdb('snt','readwrite',o=>{part.forEach(h=>o.put(2,h))}).catch(()=>{});part.forEach(h=>MN.sntNew.delete(h))}
  if(old.length){const sen=[];for(const r of old){const o=await snOld(r);if(o)sen.push(o)}await snPut(sen)}
  if(put.length){const u=[...new Set(put)];for(let i=0;i<u.length;i+=5000)await mnPut(u.slice(i,i+5000))}
  if(changed){MN.kw=null;try{mnKnownChanged()}catch(e){}try{mnDraw()}catch(e){}}}
