// ---------- word lookup ----------
// Tap (or Shift + point, on a computer) at a word in the book reader, manga text, subtitle lines or anywhere marked .tslook,
// and a popup shows the dictionary entry, with a button to add the word as a review card.
// Dictionary: JMdict (EDRDG, Creative Commons Attribution-ShareAlike 4.0), built into dict/b/NNN.json by tools/jmdict.py.
// The app downloads only the pieces it needs and keeps them in this browser.
const DN=1024,DDB='tsumiage-dict',DVER='j1',DZONE='#rTxt,#mView .mblk,#ytSub,#srv .srvs,.tslook';
const dHira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const dKey=s=>{s=dHira(s);return s.length>=2?s.slice(0,2):s};
// FNV-1a over UTF-16 code units, the same rule as bucket() in tools/jmdict.py.
function dBucket(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h%DN}
let dDbP=null;const dMem=new Map(),dWait=new Map();let dMiss=0; // dMiss counts dictionary pieces that couldn't be fetched (offline).
function dDb(){return dDbP||(dDbP=new Promise((ok,no)=>{const r=indexedDB.open(DDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function dIdb(mode,fn){const db=await dDb();return new Promise((ok,no)=>{const t=db.transaction('b',mode),q=fn(t.objectStore('b'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
function dIndex(list){const m=new Map();for(const e of list){const fs=new Set([...e[1].map(k=>k[0]),...e[2].map(r=>r[0])]);for(const f of fs){const k=dHira(f);let a=m.get(k);if(!a)m.set(k,a=[]);if(!a.includes(e))a.push(e)}}return m}
// At most 8 pieces download at a time, the newest request first. Checking example sentences for the next review cards can ask for 300 at once, and on a phone
// a word's voice, or a word you tap, then waited until nearly all of them were in.
const dQ=[];let dQn=0;
function dLine(f){return new Promise((ok,no)=>{dQ.push(()=>f().then(ok,no).finally(()=>{dQn--;dNextQ()}));dNextQ()})}
function dNextQ(){while(dQn<8&&dQ.length){dQn++;dQ.pop()()}}
// One shard: from memory, then this browser's saved copy, then the site.
function dShard(i){if(dMem.has(i))return Promise.resolve(dMem.get(i));if(dWait.has(i))return dWait.get(i);
  const p=(async()=>{let list=null;try{const v=await dIdb('readonly',o=>o.get(i));if(v&&v.v===DVER)list=v.d}catch(e){}
    if(!list){list=await dLine(async()=>{const r=await fetch('dict/b/'+String(i).padStart(3,'0')+'.json');if(!r.ok)throw new Error('dict '+r.status);return r.json()});dIdb('readwrite',o=>o.put({v:DVER,d:list},i)).catch(()=>{})}
    const m=dIndex(list);dMem.set(i,m);if(dMem.size>160)dMem.delete(dMem.keys().next().value);dWait.delete(i);return m})();
  p.catch(()=>{dMiss++;dWait.delete(i)});dWait.set(i,p);return p}
async function dGet(form){const m=await dShard(dBucket(dKey(form)));return m.get(dHira(form))||[]}
// Entries by JMdict id (a Jiten backup names its words this way): dict/seq.txt says which shard holds each id.
let dSeqP=null;
function dSeqIdx(){return dSeqP||(dSeqP=(async()=>{const r=await fetch('dict/seq.txt');if(!r.ok)throw new Error('seq '+r.status);const m=new Map();let p=0;
  for(const x of (await r.text()).split(',')){if(x.length<3)continue;p+=parseInt(x.slice(0,-2),36);m.set(p,parseInt(x.slice(-2),36))}return m})().catch(e=>{dSeqP=null;throw e}))}
async function dBySeq(ids){const ix=await dSeqIdx(),by=new Map(),out=new Map();for(const id of new Set(ids)){const b=ix.get(id);if(b==null)continue;let a=by.get(b);if(!a)by.set(b,a=new Set());a.add(id)}
  const bs=[...by.keys()];for(let i=0;i<bs.length;i+=8)await Promise.all(bs.slice(i,i+8).map(async b=>{const want=by.get(b),m=await dShard(b);
    for(const es of m.values())for(const e of es)if(want.has(e[0])&&!out.has(e[0]))out.set(e[0],e)}));return out}
// A Jiten word: its JMdict id and the index of the form (kanji forms first, then kana), as Jiten numbers them.
function dJitenForm(e,ri){const K=e[1].map(k=>k[0]),fs=[...K,...e[2].map(r=>r[0])],t=fs[ri]||fs[0];if(!t)return null;
  return{w:t,r:ri<K.length||!fs[ri]?dView({e,form:t}).r:t}}

// Romaji typed into the dictionary, as hiragana (Hepburn or the kunrei/wāpuro spellings). Null when it isn't romaji.
const DRO=(()=>{const m={},V='aiueo',K={'':'あいうえお',k:'かきくけこ',s:'さしすせそ',t:'たちつてと',n:'なにぬねの',h:'はひふへほ',m:'まみむめも',r:'らりるれろ',g:'がぎぐげご',z:'ざじずぜぞ',d:'だぢづでど',b:'ばびぶべぼ',p:'ぱぴぷぺぽ'};
  for(const c in K)for(let i=0;i<5;i++)m[c+V[i]]=K[c][i];for(let i=0;i<5;i++)m['l'+V[i]]=K.r[i];
  Object.assign(m,{ya:'や',yu:'ゆ',yo:'よ',wa:'わ',wo:'を',wi:'うぃ',we:'うぇ',shi:'し',chi:'ち',tsu:'つ',fu:'ふ',ji:'じ',si:'し',ti:'ち',tu:'つ',hu:'ふ',zi:'じ',di:'ぢ',du:'づ',dzu:'づ',
    fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',vu:'ゔ',va:'ゔぁ',vi:'ゔぃ',ve:'ゔぇ',vo:'ゔぉ',she:'しぇ',je:'じぇ',che:'ちぇ',tsa:'つぁ',thi:'てぃ',dhi:'でぃ',
    xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',xtsu:'っ',xtu:'っ',ltsu:'っ',ltu:'っ'});
  const Y={k:'き',s:'し',t:'ち',n:'に',h:'ひ',m:'み',r:'り',g:'ぎ',z:'じ',d:'ぢ',b:'び',p:'ぴ',sh:'し',ch:'ち',j:'じ',c:'ち'},S={a:'ゃ',u:'ゅ',o:'ょ'};
  for(const c in Y)for(const v in S)m[c+(c.length>1||c==='j'?'':'y')+v]=Y[c]+S[v];for(const v in S)m['jy'+v]=m['zy'+v]='じ'+S[v],m['cy'+v]='ち'+S[v],m['ly'+v]='り'+S[v];return m})();
function dRomaji(t){let s=String(t||'').trim().toLowerCase().normalize('NFC');if(!s||!/^[a-zāīūēôâîûêō' -]+$/.test(s)||!/[aiueoāīūēôâîûêō]/.test(s))return null;
  s=s.replace(/[āâ]/g,'aa').replace(/[īî]/g,'ii').replace(/[ūû]/g,'uu').replace(/[ēê]/g,'ee').replace(/[ōô]/g,'ou').replace(/\s+/g,'');let o='',i=0;
  while(i<s.length){const c=s[i],n=s[i+1];
    if(c==='-'){o+='ー';i++;continue}if(c==="'"){i++;continue}
    if(c==='n'&&n==="'"){o+='ん';i+=2;continue}
    if(c==='n'&&n==='n'){o+='ん';i+=/[aiueoy]/.test(s[i+2]||'')?1:2;continue}
    if(c==='n'&&(!n||!/[aiueoy]/.test(n))){o+='ん';i++;continue}
    if(c===n&&/[bcdfghjklmpqrstvwxyz]/.test(c)){o+='っ';i++;continue}
    if(c==='t'&&n==='c'){o+='っ';i++;continue}
    let hit='';for(const L of [4,3,2,1]){const k=s.slice(i,i+L);if(DRO[k]){hit=k;break}}
    if(!hit)return null;o+=DRO[hit];i+=hit.length}
  return o}

// Deinflection: turns a conjugated form back into dictionary forms, each with the word class it must have.
// Written for Tsumiage from the rules of Japanese conjugation. T = what the form is, so rules can chain (食べなかった → 食べない → 食べる).
const T={V1:1,V5:2,VK:4,VS:8,ADJ:16,TE:32,MASU:64,TERM:128,ALL:255,COP:256};
const DITA='have done (humble)';
const DR=(()=>{const R=[],add=(i,o,a,b,why)=>R.push([i,o,a,b,why]);
  // Godan endings: a-row (negative), i-row (stem), e-row, o-row, te, ta.
  const G={'う':['わ','い','え','お','って','った'],'く':['か','き','け','こ','いて','いた'],'ぐ':['が','ぎ','げ','ご','いで','いだ'],'す':['さ','し','せ','そ','して','した'],
    'つ':['た','ち','て','と','って','った'],'ぬ':['な','に','ね','の','んで','んだ'],'ぶ':['ば','び','べ','ぼ','んで','んだ'],'む':['ま','み','め','も','んで','んだ'],'る':['ら','り','れ','ろ','って','った']};
  const NEG=[['ない',T.ADJ,'negative'],['ず',T.TERM,'negative'],['ずに',T.TERM,'without'],['ぬ',T.TERM,'negative'],['ん',T.TERM,'negative'],['なきゃ',T.TERM,'must'],['なくちゃ',T.TERM,'must']],
    STEM=[['ます',T.MASU,'polite'],['たい',T.ADJ,'want to'],['ながら',T.TERM,'while'],['そう',T.TERM,'looks like'],['すぎる',T.V1,'too much'],['なさい',T.TERM,'command'],['かた',T.TERM,'way of'],['やがる',T.V5,'rude']];
  for(const [end,[a,i,e,o,te,ta]] of Object.entries(G)){
    NEG.forEach(([x,t,w])=>add(a+x,end,t,T.V5,w));add(a+'れる',end,T.V1,T.V5,'passive');add(a+'せる',end,T.V1,T.V5,'causative');add(a+'せられる',end,T.V1,T.V5,'causative passive');
    if(end!=='す')add(a+'される',end,T.V1,T.V5,'causative passive');
    STEM.forEach(([x,t,w])=>add(i+x,end,t,T.V5,w));
    add(e+'る',end,T.V1,T.V5,'potential');add(e+'ば',end,T.TERM,T.V5,'if');add(e,end,T.TERM,T.V5,'command');add(o+'う',end,T.TERM,T.V5,"let's");
    add(te,end,T.TE,T.V5,'te');add(ta,end,T.TERM,T.V5,'past');add(i,end,T.TERM,T.V5,'stem')}
  // 行く is the one godan verb with って/った for く.
  for(const s of ['い','行','逝','往']){add(s+'って',s+'く',T.TE,T.V5,'te');add(s+'った',s+'く',T.TERM,T.V5,'past')}
  // Ichidan: drop る.
  NEG.forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  [['られる',T.V1,'passive / can'],['れる',T.V1,'can'],['させる',T.V1,'causative'],['させられる',T.V1,'causative passive']].forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  STEM.forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  // The bare stem (食べに行く, 読み始める). Tried only on the text itself, not on forms already undone.
  add('','る',T.TERM,T.V1,'stem');
  [['れば',T.TERM,'if'],['ろ',T.TERM,'command'],['よ',T.TERM,'command'],['よう',T.TERM,"let's"],['て',T.TE,'te'],['た',T.TERM,'past']].forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  // する and 来る.
  const irr=(base,t,forms)=>forms.forEach(([x,ty,w])=>add(x,base,ty,t,w));
  const suru=[['しない',T.ADJ,'negative'],['せず',T.TERM,'negative'],['せずに',T.TERM,'without'],['しなきゃ',T.TERM,'must'],['される',T.V1,'passive'],['させる',T.V1,'causative'],['させられる',T.V1,'causative passive'],
    ['して',T.TE,'te'],['した',T.TERM,'past'],['しよう',T.TERM,"let's"],['すれば',T.TERM,'if'],['しろ',T.TERM,'command'],['せよ',T.TERM,'command'],['せん',T.TERM,'negative'],...STEM.map(([x,t,w])=>['し'+x,t,w])];
  irr('する',T.VS,[...suru,['し',T.TERM,'stem']]);
  for(const [k,c,i] of [['く','こ','き'],['来','来','来']])irr(k+'る',T.VK,[[c+'ない',T.ADJ,'negative'],[c+'ず',T.TERM,'negative'],[c+'なきゃ',T.TERM,'must'],[c+'られる',T.V1,'passive / can'],[c+'れる',T.V1,'can'],[c+'させる',T.V1,'causative'],
    [i+'て',T.TE,'te'],[i+'た',T.TERM,'past'],[c+'よう',T.TERM,"let's"],[k+'れば',T.TERM,'if'],[c+'い',T.TERM,'command'],...STEM.map(([x,t,w])=>[i+x,t,w])]);
  // Honorific verbs whose stem ends in い.
  for(const s of ['くださ','なさ','いらっしゃ','おっしゃ','ござ','下さ','仰'])
    {add(s+'います',s+'る',T.MASU,T.V5,'polite');add(s+'い',s+'る',T.TERM,T.V5,'command')}
  // Polite ます forms.
  [['ました','past'],['ません','negative'],['ませんでした','past negative'],['ましょう',"let's"],['ませ','command']].forEach(([x,w])=>add(x,'ます',T.TERM,T.MASU,w));add('まして','ます',T.TE,T.MASU,'te');
  // After the past and te forms.
  add('たら','た',T.TERM,T.TERM,'if');add('だら','だ',T.TERM,T.TERM,'if');add('たり','た',T.TERM,T.TERM,'-tari');add('だり','だ',T.TERM,T.TERM,'-tari');
  add('ても','て',T.TERM,T.TE,'even if');add('でも','で',T.TERM,T.TE,'even if');add('ては','て',T.TERM,T.TE,'te wa');add('では','で',T.TERM,T.TE,'te wa');
  [['いる',T.V1,'-ing'],['る',T.V1,'-ing'],['おく',T.V5,'in advance'],['しまう',T.V5,'completely'],['ある',T.V5,'done'],['みる',T.V1,'try'],['いく',T.V5,'going'],['くる',T.VK,'coming'],
   ['くれる',T.V1,'for me'],['あげる',T.V1,'for someone'],['もらう',T.V5,'have done'],['ください',T.TERM,'please'],['ほしい',T.ADJ,'want done'],['いただく',T.V5,DITA]].forEach(([x,t,w])=>{add('て'+x,'て',t,T.TE,w);add('で'+x,'で',t,T.TE,w)});
  [['ちゃう','て'],['じゃう','で'],['ちまう','て'],['じまう','で']].forEach(([x,y])=>add(x,y,T.V5,T.TE,'completely'));add('とく','て',T.V5,T.TE,'in advance');add('どく','で',T.V5,T.TE,'in advance');
  // い-adjectives.
  [['くない',T.ADJ,'negative'],['かった',T.TERM,'past'],['くて',T.TE,'te'],['ければ',T.TERM,'if'],['く',T.TERM,'adverb'],['さ',T.TERM,'-ness'],['そう',T.TERM,'looks'],
   ['すぎる',T.V1,'too'],['くありません',T.TERM,'negative'],['かろう',T.TERM,'probably'],['きゃ',T.TERM,'if']].forEach(([x,t,w])=>add(x,'い',t,T.ADJ,w));
  // Rough speech: ねえ for ない (知らねえ), んない for らない (わかんない), and ざまァねえ for ざまはない.
  for(const x of ['ねえ','ねぇ','ねェ','ねー'])add(x,'ない',T.ADJ,T.ADJ,'casual');
  for(const x of ['ァない','ぁない','あない'])add(x,'はない',T.ADJ,T.ADJ,'casual');
  add('んない','らない',T.ADJ,T.ADJ,'casual');
  // すげえ for すごい, うるせえ for うるさい, 痛え for 痛い, 行きてえ for 行きたい.
  for(const [e,k] of Object.entries({'け':'かこ','げ':'がご','せ':'さそ','て':'たと','で':'だど','ね':'の','べ':'ばぼ','め':'まも','れ':'らろ','え':'よわ'}))for(const v of k)for(const x of 'えェぇー')add(e+x,v+'い',T.ADJ,T.ADJ,'casual');
  for(const x of 'えェぇ')add(x,'い',T.ADJ,T.ADJ,'casual');
  for(const x of ['て','で'])add(x+'やがる',x,T.V5,T.TE,'rude');
  // More rough and everyday speech: 出してった and 出してく for 〜ていった and 〜ていく, 知っとる for 〜ておる, 何してんの, 見んな, 見らんない, 行きゃ and すりゃ for 行けば and すれば,
  // 行ったって, 着な, 言っちゃ, なさそう.
  for(const [x,y,z] of [['て','と','ちゃ'],['で','ど','じゃ']]){add(x+'く',x,T.V5,T.TE,'going');add(x+'って',x,T.TE,T.TE,'going');add(x+'った',x,T.TERM,T.TE,'going');add(y+'る',x,T.V5,T.TE,'-ing');add(x+'ん',x,T.TERM,T.TE,'-ing');add(z,x,T.TERM,T.TE,'te wa')}
  add('んな','る',T.TERM,T.V1|T.V5,"don't");add('すんな','する',T.TERM,T.VS,"don't");add('すん','する',T.TERM,T.VS,'casual');add('くんな','くる',T.TERM,T.VK,"don't");add('来んな','来る',T.TERM,T.VK,"don't");
  for(const x of 'らしく')add(x+'んない',x+'れない',T.ADJ,T.ADJ,'casual');add('たろう','た',T.TERM,T.TERM,'probably');add('たって','た',T.TERM,T.TERM,'even if');add('だって','だ',T.TERM,T.TERM,'even if');
  for(const [x,y] of ['けき','げぎ','せし','てち','べび','めみ','れり','ねに'])add(y+'ゃ',x+'ば',T.TERM,T.TERM,'if');add('や','えば',T.TERM,T.TERM,'if');
  for(const [end,[,i]] of Object.entries(G))add(i+'な',end,T.TERM,T.V5,'command');add('な','る',T.TERM,T.V1,'command');add('しな','する',T.TERM,T.VS,'command');
  add('でした','です',T.TERM,T.COP,'past');add('だった','だ',T.TERM,T.COP,'past');
  add('くって','い',T.TE,T.ADJ,'te');add('くだすって','くださる',T.TE,T.V5,'te');add('くだすった','くださる',T.TERM,T.V5,'past');add('いらして','いらっしゃる',T.TE,T.V5,'te');add('いらした','いらっしゃる',T.TERM,T.V5,'past');
  add('てらっしゃる','て',T.V5,T.TE,'-ing');add('でらっしゃる','で',T.V5,T.TE,'-ing');
  for(const x of ['な','よ'])add(x+'さそう',x+'い',T.TERM,T.ADJ,'looks');
  return R})();
// A drawn-out あ or え written small (ざまァみろ, てめェ) is looked up at full size too. Only after a character that ends in the same sound,
// so ファ and チェ stay as they are. A ー drawn out after hiragana (かるーい, 飲んだー) is left out.
const dLongA=s=>s.replace(/([あかさたなはまやらわがざだばぱゃ])[ぁァ]/g,'$1あ').replace(/([えけせてねへめれげぜでべぺ])[ぇェ]/g,'$1え').replace(/([ぁ-ゖ])ー+(?![ァ-ヺ])/g,'$1');
// Rules grouped by the last character they match, in their original order, so each form checks only the rules that can apply.
const DRG=(()=>{const g=new Map(),e=DR.filter(r=>!r[0]);for(const r of DR){if(!r[0])continue;const k=r[0].slice(-1);if(!g.has(k))g.set(k,DR.filter(x=>!x[0]||x[0].slice(-1)===k))}return{g,e}})();
function dDeinflect(s){const out=[{w:s,t:T.ALL,r:[]}],seen=new Set([s+'|'+T.ALL]),la=dLongA(s);if(la!==s){out.push({w:la,t:T.ALL,r:[]});seen.add(la+'|'+T.ALL)}
  for(let i=0;i<out.length&&out.length<400;i++){const c=out[i];if(c.r.length>=6)continue;
    for(const [inS,outS,a,b,why] of DRG.g.get(c.w.slice(-1))||DRG.e){if(!(c.t&a)||!c.w.endsWith(inS)||!inS&&i)continue;const w=c.w.slice(0,c.w.length-inS.length)+outS;
      if(!w||w===outS&&inS.length<2&&outS.length<2)continue;const k=w+'|'+b;if(seen.has(k))continue;seen.add(k);out.push({w,t:b,r:[why,...c.r]})}}
  return out}
const dPosM=new WeakMap(),dPos=e=>{let p=dPosM.get(e);if(!p)dPosM.set(e,p=new Set(e[3].flatMap(s=>s[0].split(','))));return p};
// です and だ, for でした, でしたら, だったり.
const DESU=1628500,DADA=2089020;
function dFits(e,t){const p=dPos(e),has=f=>[...p].some(f);
  if(t&T.V1&&has(x=>x==='v1'||x==='v1-s'))return true;if(t&T.V5&&(has(x=>/^v5/.test(x))||e[0]===1270350))return true;if(t&T.VK&&p.has('vk'))return true;
  if(t&T.VS&&has(x=>x==='vs-i'||x==='vs-s'))return true;if(t&T.ADJ&&has(x=>x==='adj-i'||x==='adj-ix'))return true;return !!(t&T.COP)&&(e[0]===DESU||e[0]===DADA)}
const dJa=/[々-〇぀-ヿ㐀-鿿豈-﫿ｦ-ﾟー]/;
// All entries for text starting at its first character, longest match first.
// The forms to look up for text starting at its first character: for each length, longest first, the text and what its
// conjugations undo to. dLookup fetches them; the comprehension score (cover.js) fetches many at once and uses dJoin itself.
// The text up to the first character that can't be in a word.
const dCutJa=t=>{const cut=t.search(/[^々-〇぀-ヿ㐀-鿿豈-﫿０-ｚー々〆ヶ0-9A-Za-z]/);return cut>=0?t.slice(0,cut):t};
// Noun + する: 勉強した → 勉強する → 勉強 (a noun that takes suru).
function dForms(s){const cs=dDeinflect(s);cs.filter(c=>c.t===T.VS&&c.w.endsWith('する')&&c.w.length>2).forEach(c=>cs.push({w:c.w.slice(0,-2),t:-1,r:c.r,sv:1}));return cs}
function dPrep(text,max){const t=text.slice(0,(max||14)+3);text=dCutJa(text.slice(0,max||14));if(!text||!dJa.test(text[0]))return null;const P=[];P.t=t;
  for(let L=text.length;L>=1;L--)P.push([L,dForms(text.slice(0,L))]);
  return P}
// A て form keeps to itself when the word after it only looks like its ending. 帰っていいよ is 帰って + いい, not 帰ってい(る) + いよ. The same goes for
// いつも and いらっしゃる, for よい, よく, よかった, よろしい and よこす (使ってよい isn't 使ってよ + い, and これでよかった has no 出よ), and for ありがとう (来てくれてありがとう isn't
// 来てくれてあり + が + とう). 限ってもしも is 限って + もしも. 食べていただけだ is 食べていた + だけ, never 食べていただけ(る). s: the text matched, nx: what follows, r: how it was undone.
function dTeEnd(s,nx,r){const e=r.slice(-2).join();
  return e==='-ing,stem'?/^(い|つ[もかの]|ら[っッ]しゃ)/.test(nx):e==='-ing,command'&&/[てで]よ$/.test(s)||s==='でよ'?/^(い|か[っろ]|く|こ[さしすせそ]|さ|し|ろし|り)/.test(nx):e==='done,stem'?nx[0]==='が':e==='te,even if'?/^しも(?!べ)/.test(nx):r.includes(DITA)&&/いただけ[よな]?$/.test(s)}
// got(form) gives the entries for one form, and P.t is the text looked at. All matching entries, longest first, each at its longest. lat has every entry at
// every length, for the splitter (split.js), which weighs 限って against 限っても by what comes after.
function dJoin(P,got){const out=[],have=new Set(),lat=[],t=P.t||'';
  for(const [L,cs] of P){const hv=new Set();for(const c of cs){const es=got(c.w);if(!es||!es.length)continue;if(c.r.length&&t&&dTeEnd(t.slice(0,L),t.slice(L),c.r))continue;
    for(const e of es){if(c.t===-1?!dPos(e).has('vs'):c.r.length&&!dFits(e,c.t))continue;const it={e,form:c.w,len:L,why:c.r,sv:c.sv};if(!hv.has(e[0])){hv.add(e[0]);lat.push(it)}if(have.has(e[0]))continue;have.add(e[0]);out.push(it)}}}
  if(!out.length)return null;
  const com=e=>e[1].some(k=>k[1])||e[2].some(r=>r[1]);
  out.sort((a,b)=>b.len-a.len||(com(b.e)-com(a.e))||a.why.length-b.why.length);return{len:out[0].len,items:out.slice(0,8),all:out,lat}}
async function dLookup(text){const P=dPrep(text);if(!P)return null;const m=new Map();
  for(const [,cs] of P){const got=await Promise.all(cs.map(c=>dGet(c.w).catch(()=>[])));cs.forEach((c,i)=>m.set(c.w,got[i]))}
  return dJoin(P,w=>m.get(w))}
// What to show and save for one entry, given the spelling that matched.
function dView(it){const e=it.e,f=dHira(it.form),byK=e[1].find(k=>dHira(k[0])===f),uk=e[3].length&&e[3][0][1].split(',').includes('uk');
  let w=byK?byK[0]:null,reads=e[2].filter(r=>!r[3]&&(!w||!r[2]||r[2].includes(w))).map(r=>r[0]);
  if(!w){const r=e[2].find(x=>dHira(x[0])===f)||e[2][0];reads=[r[0]];w=uk||!e[1].length?it.form:(e[1].find(k=>!r[2]||r[2].includes(k[0]))||e[1][0])[0]}
  const ok=s=>(!s[3]||s[3].includes(w)||!byK&&!e[1].length)&&(!s[4]||s[4].includes(reads[0]));
  const senses=e[3].filter(ok);return{w,r:reads[0]||w,reads,senses:senses.length?senses:e[3],alt:[...e[1].map(k=>k[0]),...e[2].map(r=>r[0])].filter(x=>x!==w&&x!==reads[0]).slice(0,4),com:e[1].some(k=>k[1])||e[2].some(r=>r[1]),seq:e[0]}}
const DPOS={n:'noun',v1:'ru-verb',vk:'kuru verb','vs':'suru noun','vs-i':'suru verb','vs-s':'suru verb','adj-i':'i-adjective','adj-ix':'i-adjective','adj-na':'na-adjective','adj-no':'no-adjective',
  'adj-pn':'pre-noun','adj-t':'taru adjective','adj-f':'prenominal',adv:'adverb','adv-to':'adverb (to)',exp:'expression',int:'interjection',prt:'particle',conj:'conjunction',pn:'pronoun',ctr:'counter',
  pref:'prefix',suf:'suffix','n-suf':'suffix','n-pref':'prefix',num:'number',cop:'copula','aux-v':'auxiliary verb','aux-adj':'auxiliary adjective',aux:'auxiliary',vt:'transitive',vi:'intransitive'};
const DMISC={uk:'usually kana',col:'colloquial',sl:'slang','net-sl':'internet slang','m-sl':'manga slang',hon:'honorific',hum:'humble',pol:'polite',arch:'archaic',obs:'obsolete',obsc:'obscure',
  abbr:'abbreviation',id:'idiom',yoji:'four-kanji idiom',proverb:'proverb','on-mim':'onomatopoeia',vulg:'vulgar',derog:'derogatory',fem:'feminine',male:'masculine',chn:'children',joc:'joking',form:'formal',dated:'dated',rare:'rare',poet:'poetic',fam:'familiar'};
const dPosTxt=p=>[...new Set(p.split(',').map(x=>/^v5/.test(x)?'u-verb':DPOS[x]).filter(Boolean))].join(', ');
const dMeaning=v=>v.senses.slice(0,3).map((s,i)=>(v.senses.length>1?(i+1)+'. ':'')+s[2]).join(' ');

// Text from the tapped character onward, skipping furigana, as a list of [node, offset] so the word can be marked.
function dPoint(x,y,D=document){let n,o;if(D.caretPositionFromPoint){const p=D.caretPositionFromPoint(x,y);if(!p)return null;n=p.offsetNode;o=p.offset}
  else if(D.caretRangeFromPoint){const r=D.caretRangeFromPoint(x,y);if(!r)return null;n=r.startContainer;o=r.startOffset}else return null;
  if(!n||n.nodeType!==3||n.parentElement.closest('rt,rp'))return null;
  // The caret lands between characters; use the character under the pointer.
  if(o>=n.nodeValue.length)o=n.nodeValue.length-1;if(o<0)return null;
  try{const r=D.createRange();r.setStart(n,o);r.setEnd(n,o+1);const b=r.getBoundingClientRect();if(b.width&&!(x>=b.left-2&&x<=b.right+2&&y>=b.top-2&&y<=b.bottom+2)){if(o>0){r.setStart(n,o-1);r.setEnd(n,o);const c=r.getBoundingClientRect();if(x>=c.left-2&&x<=c.right+2&&y>=c.top-2&&y<=c.bottom+2)o--;else return null}else return null}}catch(e){}
  const zone=n.parentElement.closest(DZONE);if(!zone)return null;const blk=n.parentElement.closest(zone.id==='rTxt'?'p,div,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,figcaption':'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,.mblk,.ytsub,.srvs,.tslook')||zone;
  const map=[];let full='',i0=-1;const w=D.createTreeWalker(blk,NodeFilter.SHOW_TEXT,{acceptNode:t=>t.parentElement.closest('rt,rp')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(w.nextNode()){const t=w.currentNode;if(t.parentElement.closest('.srvsp,.srvi1'))continue;if(t===n)i0=full.length+o;for(let i=0;i<t.nodeValue.length;i++){map.push([t,i]);full+=t.nodeValue[i]}}
  return i0<0?null:dCut({full,all:map,blk},i0)}
// The same spot, starting from character i of its block instead.
const dCut=(P,i)=>Object.assign({},P,{i,txt:P.full.slice(i,i+80),map:P.all.slice(i,i+80),before:P.full.slice(0,i)});
// 行った and 行って are written the same for 行く (いった) and 行う (おこなった). The character before decides: 行う right after を (調査を行った), 行く anywhere
// else (学校に行った). it: the item picked so far, all: every match there, bef: the character before. Used by the word split (mnTok: mining, word
// colors, the popup), card furigana (sFuri), the comprehension score and word lists. 調査を行ってきた isn't 行ってくる either.
const DIKU=1578850,DOKONAU=1589060,dIkuOne=e=>e[0]===DIKU||e[0]===DOKONAU;
function dIku(it,all,bef){if(!it||!(bef==='を'?/^行([うくる]|ってくる)$/:/^行[うくる]$/).test(it.form)||!all.some(x=>x.len===it.len&&x.e[0]===DIKU))return it;
  const id=bef==='を'?DOKONAU:DIKU;return all.find(x=>x.len===it.len&&x.e[0]===id)||it}
// The word around the tapped character, from the same split the word colors use, so a tap anywhere in a word finds the whole word.
async function dWord(p){try{for(const [at,s] of mnSentences(p.full)){if(p.i<at||p.i>=at+s.length)continue;
  const miss=dMiss,T=await mnTok(s);for(const [q,len,it] of T)if(p.i>=at+q&&p.i<at+q+len)return{i:at+q,len,it,also:it.nm?null:jnAlso(s,T,q,len),grp:it.nm?jnGrp(T,it):null};if(dMiss!==miss)return null;const no=dName(s,p.i-at,T,at),l=no?null:jnLone(s,T,p.i-at);if(l)l.i+=at;return no||l}}catch(e){}return null}
// Two or more kanji or katakana in a row that the split left out are a name, or another word the dictionary doesn't have (グリフィス). A piece of it that
// happens to look like a word (グリフ, glyph) isn't what's written there. Gives the whole run, with no: true.
const DNUM=/^[一二三四五六七八九十百千万億何数半]+[秒分時日月年週世紀人名個本枚匹頭羽階回度歩倍円隻両発台冊軒件点着杯体話巻章歳才]/;
function dName(s,i,T,at){const t=spType(s[i]);if(t!=='K'&&t!=='C')return null;const has=k=>T.some(([q,l])=>k>=q&&k<q+l),in_=k=>s[k]&&spType(s[k])===t&&!has(k);
  let a=i,b=i+1;while(in_(a-1))a--;while(in_(b))b++;
  // 十秒 is a number and its counter, and each opens as itself.
  return b-a>1&&!DNUM.test(s.slice(a,b))?{i:at+a,len:b-a,no:true}:null}
// Put the word that the split found first, with its own length.
// A name comes first where it reads as one, with the word after it. Where the word is the likelier one, the name comes second.
function dPrefer(res,w){if(!w)return res;if(!res){if(!w.it.nm)return res;res={items:[],all:[]}}if(w.lone&&res.items.length)return Object.assign({},res,{items:[...res.items,w.it].slice(0,8)});const all=res.all||res.items,top=all.find(it=>it.e[0]===w.it.e[0]&&it.len===w.len)||w.it;
  return Object.assign({},res,{len:w.len,items:[top,...(w.also?[w.also]:[]),...res.items.filter(it=>it.e[0]!==top.e[0])].slice(0,8)})}
// What Fix text picks: the word plus any hiragana right after it that belong to no word of their own (the ぐ of 抗ぐ, misread from 捥ぐ).
// With no word there (any), all the characters around the spot that belong to no word. Gives where it starts and how long it is.
async function dLoose(p,len,any){let a=p.i,b=p.i+len;try{for(const [at,s] of mnSentences(p.full)){if(a<at||a>=at+s.length)continue;const own=new Set(),end=at+s.length;
    for(const [q,l,it] of await mnTok(s))if(l>1||/^(prt|cop|conj)/.test(it.e[3][0]&&it.e[3][0][0]))for(let k=0;k<l;k++)own.add(at+q+k);
    const free=k=>(any?dJa:/[ぁ-ゖ]/).test(p.full[k])&&!own.has(k);while(b<end&&free(b))b++;while(any&&a>at&&free(a-1))a--}}catch(x){}return[a,b-a]}
// The sentence the word sits in, for its card.
function dSentence(p,len,max){const b=p.before,a=p.txt,s=b.search(/[^。！？!?\n」』]*$/),head=b.slice(s<0?0:s).replace(/^[\s「『（(]+/,'');
  const m=a.slice(len).match(/^[^。！？!?\n]*[。！？!?]?[」』]?/),tail=m?m[0]:'';return(head+a.slice(0,len)+tail).replace(/\s+/g,' ').trim().slice(0,max||200)}
// Translate, in the Dictionary box, in the word popup over manga, books and subtitles, and by the sentence on a card's answer side (sTrGo in srs.js). A tap sends the text, to the speech-check service's /tr
// (Cloudflare Workers AI), signed in with Google like the shadowing check. Answers are kept for this visit. A card's own sentence is the one
// thing that's sent without a tap (trAuto below).
const trMem=new Map();
// Why it can't be asked right now, or ''.
const trStop=(n='Translate',to='translate')=>!navigator.onLine?n+' needs an internet connection.':!tokenOk()?(everSigned()?'Reconnect to':'Sign in with')+` Google in Settings, under Account and data, to ${to}.`:'';
const trHtml=r=>r.en?`<p class="dtren" lang="en">${esc(r.en)}</p><p class="mute small">Machine translation. It can be wrong.</p>`:`<p class="mute small">${esc(r.msg)}</p>`;
async function trAsk(v){const m=trMem.get(v);if(m)return{en:m};const no=trStop();if(no)return{msg:no};
  try{const r=await fetch(sttBase()+'/tr',{method:'POST',headers:{Authorization:'Bearer '+tok.t,'Content-Type':'application/json'},body:JSON.stringify({text:v})});let j={};try{j=await r.json()}catch(e){}
    if(r.status===200&&j.en){trMem.set(v,j.en);return{en:j.en}}
    const msg=r.status===401?'Reconnect to Google in Settings, under Account and data, to translate.':j.err==='cap'?"You've used today's translations. They come back tomorrow.":j.err==='day'?'Translations are full for today. They come back tomorrow.':j.err==='text'?'Translate takes up to 300 characters of Japanese.':'';if(msg)return{msg}}catch(e){}
  return{msg:"Translate didn't answer this time. Tap to try again."}}
// A review card's own sentence gets its English by itself, blurred like a Tatoeba one's. It's asked for while the card is on its front (and for the next card), so
// it's there on the flip, and it's kept on this device, so each sentence is asked for once. At most 100 a day go out this way, which leaves half of the service's 200
// for taps. After a miss (the day is full, no answer) it waits 10 minutes. When it can't ask, the card has its Translate link.
const TRC='ts-tr-1',TRA=100,trRun=new Map();let trHold=0;
const trUrl=v=>'https://tr.local/'+fpHash(v),trDay=()=>{const [d,n]=String(localStorage.getItem(STORE+'-trday')||'').split('|');return d===new Date().toISOString().slice(0,10)?+n||0:0};
async function trKept(v){try{const r=self.caches&&await (await caches.open(TRC)).match(trUrl(v)),o=r&&await r.json();if(o&&o.v===v&&o.en){trMem.set(v,o.en);return o.en}}catch(e){}return ''}
async function trKeep(v,en){try{if(self.caches)await (await caches.open(TRC)).put(trUrl(v),new Response(JSON.stringify({v,en}),{headers:{'Content-Type':'application/json'}}))}catch(e){}}
const trCan=()=>!trStop()&&Date.now()>=trHold&&trDay()<TRA;
function trAuto(v){if(trMem.has(v))return Promise.resolve(trMem.get(v));if(trRun.has(v))return trRun.get(v);
  const p=(async()=>{const k=await trKept(v);if(k||!trCan())return k;try{localStorage.setItem(STORE+'-trday',new Date().toISOString().slice(0,10)+'|'+(trDay()+1))}catch(e){}
    const r=await trAsk(v);if(r.en){trKeep(v,r.en);return r.en}trHold=Date.now()+6e5;return ''})();trRun.set(v,p);p.finally(()=>trRun.delete(v));return p}
// The popup's part of it: a Translate link beside Fix text, and the English above the bottom line. ctx.tr is the text: the whole
// bubble, the sentence in a book, or the subtitle line. The popup is placed again as it grows, so it doesn't run over that text.
const trLink=(el,ctx)=>ctx&&ctx.tr&&!(el._tr&&el._tr.on)?`<button type="button" class="lnk" data-tr title="${esc(ctx.trT||'Translate the sentence')}">Translate</button>`:'';
const trOutH=el=>el._tr?`<div class="dltr" lang="en" role="status">${trHtml(el._tr)}</div>`:'';
async function trTap(el,ctx,draw){const put=r=>{if(!el.isConnected||el._fix&&!r.en)return;el._tr=r;if(el._fix)return;draw();dRoom(el,ctx);const o=el.querySelector('.dltr');if(o&&o.scrollIntoView)o.scrollIntoView({block:'nearest'})};
  const m=trMem.get(ctx.tr);if(!m)put({msg:'Translating…',on:!trStop()});const r=await trAsk(ctx.tr);put(Object.assign(r,{on:!!r.en}))}
// Keeps a popup that got taller on the screen and off what was tapped: beside its bubble, or growing away from the pointer.
function dRoom(el,ctx){if(!ctx||ctx.x==null)return;const H=innerHeight;if(ctx.avoid||dSee()||el._see)return dPlace(el,ctx);if(el.classList.contains('sheet'))return;
  if(el._up){el.style.top='auto';el.style.bottom=Math.round(H-ctx.y+16)+'px';el.style.maxHeight=`min(70vh,520px,${Math.max(120,Math.round(ctx.y-24))}px)`}
  else el.style.maxHeight=`min(70vh,520px,${Math.max(120,Math.round(H-8-(parseFloat(el.style.top)||0)))}px)`}
let dPop=null,dLast=null,dHW=null;
// A sheet opened from the popup (a kanji's page, Edit card) lies over it. The popup is set aside while the sheet is open, so taps, Escape and
// Back act on the sheet. When the sheet closes, the function this gives back brings the popup back as it was, with its cards' news.
const dPk=[];
function dPark(el){const re=()=>{if(el.isConnected&&el._draw)el._draw()};if(!el||dPop!==el)return el?re:null;const p={el,l:dLast};dPk.push(p);dPop=null;dLast=null;
  return ()=>{const i=dPk.indexOf(p);if(i<0)return;dPk.splice(i,1);if(!el.isConnected)return;if(dPop)dClose();dPop=el;dLast=p.l;if(el._mk)el._mk();re();if(yt||sc)dShield()}}
function dMark(p,len){try{const mb=mMb(p.map[0][0]);dUnlook();const D=p.map[0][0].ownerDocument||document,V=D.defaultView||window;if(mb||V.CSS&&V.CSS.highlights&&V.Highlight){const r=D.createRange(),e=p.map[Math.min(len,p.map.length)-1];r.setStart(p.map[0][0],p.map[0][1]);r.setEnd(e[0],e[1]+1);if(mb){mLook={mb,r};mOvPut(mb)}else{V.CSS.highlights.set('tslook',new V.Highlight(r));dHW=V}}}catch(e){}}
const dUnlook=()=>{if(mLook){mOvPut(mLook.mb);mLook=null}};
// A lookup on a video's subtitle line pauses it (yt.lp, sc.lp). Once the popup is closed, whichever way, the video plays on. One that was already
// paused stays paused. The wait leaves time for a tap on another word (dBusy) or a sheet opened from the popup, and with a mouse still on the
// line, moving off it is what plays it (ytOut).
let dVT=0,dBusy=0;
function dVidOn(){clearTimeout(dVT);dVT=setTimeout(()=>{if(dPop||dPk.length||dBusy||rd||mg||!$('dictOv').hidden||document.querySelector('.lscrim:not([hidden])'))return;
  if(sc){if(sc.lp){sc.lp=false;scPlay()}}else if(yt&&yt.lp&&!yt.inSub){yt.hp=yt.lp=false;yt.subPop=null;try{yt.p.playVideo()}catch(e){}}},250)}
function dClose(){dUnlook();if(dPop){if(dPop._off)dPop._off();if(yt&&dPop===yt.subPop)yt.inPop=false;dPop.remove();dPop=null;if(yt&&yt.lp||sc&&sc.lp)dVidOn()}try{CSS.highlights&&CSS.highlights.delete('tslook')}catch(e){}try{if(dHW&&dHW!==window&&!dHW.closed)dHW.CSS.highlights.delete('tslook')}catch(e){}
  // The cover over a video stays a moment, so the rest of the tap that closed the popup doesn't reach the video.
  document.querySelectorAll('.dshield').forEach(s=>setTimeout(()=>{if(!dPop)s.remove()},400))}
// A click on the video lets go of selected subtitle text, like a click anywhere else on the page. YouTube's frame keeps the click to itself,
// so what shows it is the page losing the keyboard to that frame.
function dSubOff(){const s=getSelection(),n=s&&(s+'')&&s.anchorNode,p=n&&(n.nodeType===1?n:n.parentElement);if(p&&p.closest('#ytSub,#scSub'))s.removeAllRanges()}
addEventListener('blur',()=>setTimeout(()=>{const a=document.activeElement;if(a&&a.tagName==='IFRAME'&&a.closest('#ytFr,#scFr'))dSubOff()},0));
// A tap on a YouTube video goes into YouTube's own frame, which the page never hears about. While the popup is open, a
// clear cover lies over the video (under the subtitle line and the player's buttons), so a tap there closes the popup
// and never reaches the video itself.
function dShield(){document.querySelectorAll('#ytFr>iframe,#scFr>iframe').forEach(f=>{const n=f.nextElementSibling;if(n&&n.classList.contains('dshield'))return;
  const c=document.createElement('div');c.className='dshield';c.setAttribute('aria-hidden','true');
  c.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();dClose();dLast=null;dSubOff()});
  c.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});f.after(c)})}
// Device voices read a word's hiragana reading like a sentence, so a は, へ or を in it can come out as the particle (はくい as "wakui").
// A kana-only word with one of those is spoken in katakana, which voices read sound by sound. Set phrases ending in particle は (こんにちは, では) keep "wa".
function dSpeak(t){t=String(t||'').trim();if(!/^[ぁ-ゖァ-ヺー]+$/.test(t)||!/[はへを]/.test(t))return t;
  const wa=/(にち|ばん|で|と|に|て)は$/.test(t),k=t.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));return wa?k.slice(0,-1)+'ワ':k}
// VOICEVOX recordings, one mp3 per kana reading. 四国めたん (VOICEVOX:四国めたん) is in audio/v.
// Other voices (VOICEVOX Nemo) are too big for this site, so they live in the voices bucket at <base><voice>/<reading>.mp3.
// audio/voices.json gives the bucket's address and the voices. Every voice has the same readings, so audio/v.txt is the one list the app
// downloads. The recording job records 四国めたん last, so a reading is only in that list once every voice has it (tools/voicevox_make.py).
// Settings > Reviews > Word audio picks a voice or Mix (any of the four voices, at random each time). A word with no recording,
// or whose file can't play, uses the device's Japanese voice.
let vvSet=null,vvP=null,vvA=null,wvX=[],wvXP=null;
const WV_K='-wvoice',wvPref=()=>{try{return localStorage.getItem(STORE+WV_K)||'mix'}catch(e){return 'mix'}};
function wvLoad(){return wvXP||(wvXP=fetch('audio/voices.json').then(r=>r.ok?r.json():null).then(c=>{const b=c&&c.base;
  wvX=b?(c.voices||[]).map(v=>({id:v.id,name:v.name,base:b+encodeURIComponent(v.id)+'/'})):[];wvFill();return wvX}).catch(()=>{wvXP=null;return []}))}
function vvLoad(){wvLoad();return vvP||(vvP=fetch('audio/v.txt').then(r=>r.ok?r.text():'').then(t=>vvSet=new Set(t.split('\n').filter(Boolean))).catch(()=>{vvP=null;return null}))}
const vvKey=t=>dHira(String(t||'').trim());
// The address of the recording to play for reading k, or '' when there is none.
function wvPick(k){if(!vvSet||!vvSet.has(k))return '';const p=wvPref(),f=encodeURIComponent(k)+'.mp3',all=[...wvX.map(v=>v.base+f),'audio/v/'+f];
  if(p==='mix')return all[Math.floor(Math.random()*all.length)];const i=wvX.findIndex(v=>v.id===p);return all[i<0?all.length-1:i]}
const vvUrl=k=>wvPick(k)||'audio/v/'+encodeURIComponent(k)+'.mp3';
// Is there a recording for this reading? (Kana only, hiragana or katakana.)
const vvHas=t=>{const k=vvKey(t);return !!(vvSet&&/^[ぁ-ゖゔー]+$/.test(k)&&vvSet.has(k))};
// Recordings fetched ahead for the review cards coming up (about 4 KB each), so a word is already here when its card turns. Each one keeps the voice that was
// picked for it. With Mix, a recording is used once and another pick is fetched for the next ▶. g: {p: the voice setting, u: address, b: the sound, q: its download}
const vvG=new Map();
async function vvAhead(ts){try{await Promise.all([vvLoad(),wvLoad()])}catch(e){}await Promise.all(ts.filter(vvHas).map(t=>{const k=vvKey(t),p=wvPref(),o=vvG.get(k);if(o&&o.p===p)return o.q;
  const g={p,u:vvUrl(k),b:null};vvG.delete(k);vvG.set(k,g);if(vvG.size>16)vvG.delete(vvG.keys().next().value);
  return g.q=fetch(g.u,{priority:'high'}).then(async r=>{if(!r.ok)throw 0;g.b=await r.blob()}).catch(()=>{if(vvG.get(k)===g)vvG.delete(k)})}))}
// iPhones only let a page play sound from a tap, and they remember it for each player. So every recording goes through one player, and the first tap
// anywhere in the app readies it. A sound that comes later, like the next kana in Play all or a card that turns by itself, can then play too.
let vvE=null,vvU='';const vvEl=()=>vvE||(vvE=new Audio());
{const T=['click','touchend'],f=()=>{T.forEach(t=>removeEventListener(t,f,true));try{const e=vvEl();if(e.paused)e.load()}catch(e){}};T.forEach(t=>addEventListener(t,f,true))}
function vvSrc(u){const e=vvEl(),o=vvU;vvU=/^blob:/.test(u)?u:'';e.src=u;if(o)URL.revokeObjectURL(o);return e}
// Plays the recording, or calls fall() when there is none or it can't play.
// One still on its way plays when it lands, unless something else has started or the card has changed (vvA, a mark for the play that's on).
function vvPlay(t,fall){if(!vvHas(t)){fall&&fall();return null}try{if(vvA)vvA.pause();try{speechSynthesis.cancel()}catch(e){}
  const k=vvKey(t),g=vvG.get(k),a=vvA={pause(){vvEl().pause()}},go=u=>{if(vvA!==a)return;const p=vvSrc(u).play();if(p&&p.catch)p.catch(()=>{if(vvA===a)fall&&fall()})};
  if(!g||g.p!==wvPref()){go(vvUrl(k));return a}
  const got=()=>{if(vvA===a)go(g.b?URL.createObjectURL(g.b):g.u)};
  if(g.p==='mix'){vvG.delete(k);if(sv)g.q.then(()=>{if(sv)vvAhead([t])})}
  if(g.b)got();else g.q.then(got);return a}catch(e){fall&&fall();return null}}
function dDevSay(t){try{if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(dSpeak(t));u.lang='ja-JP';u.rate=.9;const v=typeof kBestVoice==='function'&&kBestVoice();if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
// Waits for the list of recordings when it hasn't loaded yet, so an early tap still gets the VOICEVOX recording.
let vvN=0;const dSay=t=>{clHush();const n=++vvN,go=()=>{if(n===vvN)vvPlay(t,()=>dDevSay(t))};if(vvSet)go();else{const p=vvLoad();p?p.then(go):dDevSay(t)}};
// Stops whatever a card is playing or still loading: the word, its sentence as you heard it, a Tatoeba recording, the device's voice. Called as reviews
// move to another card or close. vvA is let go of, since pausing a recording that is still loading would otherwise bring in the device's voice.
function dHush(){vvN++;CL.n=(CL.n||0)+1;clHush();const a=vvA;vvA=null;try{if(a)a.pause();if(tbStop)tbStop();speechSynthesis.cancel()}catch(e){}}
// Settings > Reviews > Word audio. The row shows once a second voice has recordings; until then every word plays in 四国めたん.
function wvFill(){const s=$('wvSet'),row=$('wvRow');if(!s||!row)return;row.hidden=!wvX.length;if(!wvX.length)return;const p=wvPref();
  s.innerHTML=[['mix','Mix'],['metan','Woman 1'],...wvX.map(v=>[v.id,v.name])].map(([v,n])=>`<option value="${esc(v)}"${v===p?' selected':''}>${esc(n)}</option>`).join('')}
(()=>{const s=$('wvSet'),b=$('wvTry');if(s)s.onchange=()=>{try{localStorage.setItem(STORE+WV_K,s.value)}catch(e){}uiPut();dSay('ありがとう')};
  if(b)b.onclick=()=>dSay('ありがとう')})();
setTimeout(vvLoad,1500);
// A word tapped in a card's sentence keeps that sentence's source.
function dSrc(p){try{const b=p&&p.blk.closest&&p.blk.closest('.srvs');if(b)return b.dataset.src||'';if(rd)return rd.meta.title||rd.meta.name;if(mg)return mg.meta.title||mg.meta.name;if(yt)return ytName();if(sc)return sc.title;if(gm)return gm.title}catch(e){}return ''}
// The popup itself, dShow, is in words.js.
// The subtitle line's box, for a popup that stays clear of all its lines: above it, or below or beside it when there's more room (dBeside).
// On a phone with the video at the top, the popup already opens at the bottom of the screen, away from the line.
function dSubBox(el,x){const b=el.getBoundingClientRect(),Z=dSee();return (Z?Z.W:innerWidth)<640&&(Z?dSeeAt(Z,b).bottom<Z.H*.4:b.bottom<innerHeight*.4)?null:{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,x}}
function dOn(){try{return localStorage.getItem(STORE+'-look')!=='0'}catch(e){return true}}
function dAt(x,y,ev,D){dBusy++;return dGo(dPoint(x,y,D),x,y,ev&&ev.type==='click').finally(()=>{dBusy--;if(yt&&yt.lp||sc&&sc.lp)dVidOn()})}
async function dGo(p,x,y,tap){if(!p||!dJa.test(p.txt[0]||''))return false;const w=await dWord(p);if(w&&w.i!==p.i)p=dCut(p,w.i);const key0=p.map[0];if(dLast&&dLast.n===key0[0]&&dLast.o===key0[1]&&dPop)return true;
  dLast={n:key0[0],o:key0[1]};let res=null;try{res=await dLookup(p.txt)}catch(e){banner("The dictionary couldn't load. Check your connection and try again.",true);return true}
  if(w&&w.no&&res&&res.len<w.len)res=null;
  const mb=p.blk.closest&&p.blk.closest('#mView .mblk'),fix=async(len,any)=>{const [i,n]=await dLoose(p,len,any);return{fx:mb._fx,i,len:n}};
  // The second and third clicks of a double or triple click selected text, so the first one opens nothing.
  if(tap&&(getSelection()+'').length){dLast=null;return true}
  // What Translate in the popup sends: the whole bubble, the subtitle line, or the sentence in a book.
  const ln=mb||p.blk.closest&&p.blk.closest('#ytSub,#scSub'),bk=!ln&&p.blk.closest&&p.blk.closest('#rTxt'),trC=n=>ln?{tr:p.full.replace(/\s+/g,mb?'':' ').trim(),trT:mb?'Translate the whole bubble':'Translate the subtitle line'}:bk?{tr:dSentence(p,n,300)}:{};
  // A misread in manga often isn't a word at all, and neither is a name. A tap on it still offers Fix text and Translate.
  if(!res&&!(w&&w.it&&w.it.nm)){dClose();if(tap&&mb&&mb._fx)mFxNone(p.full,{x,y,avoid:mb.getBoundingClientRect(),fix:await fix(1,true),...trC(1)});return true}if(w&&w.it)jnPrinted(p,w,mb);res=dPrefer(res,w&&!w.no?w:null);dMark(p,res.len);
  // A lookup on the YouTube line pauses the video. yt.lp remembers that the lookup (or pointing at the line) paused it, so
  // moving the mouse off the line and popup plays it again (immersion.js, ytOut).
  const ys=yt&&yt.p&&p.blk.closest('#ytSub');if(ys){try{yt.lp=yt.lp||yt.hp||!ytPaused();yt.p.pauseVideo();yt.hp=false}catch(e){}}
  if(sc&&p.blk.closest('#scSub')){sc.lp=sc.lp||sc.hp||scPlaying();sc.hp=false;scPause()}
  dShow(res,{x,y,sentence:dSentence(p,res.len),src:dSrc(p),p:snAt(p),f:p.txt.slice(0,res.len),avoid:mb?mb.getBoundingClientRect():ln?dSubBox(ln,x):null,fix:mb&&mb._fx?await fix(res.len):null,...trC(res.len)},p.blk.ownerDocument!==document?p.blk.ownerDocument.body:undefined);{const el=dPop;if(el)el._mk=()=>dMark(p,res.len)}mtLook(res,p.blk);if(!tap&&!ys)dPeek(p,res.len);if(ys)ytPopWatch();if(yt||sc)dShield();return true}
// A popup opened by holding Shift and pointing is only a peek: it closes by itself once the mouse has left both the word and the popup.
// The wait starts over while the mouse is on its way to the popup. A click inside the popup keeps it open like a clicked one.
// (The YouTube line has its own version of this, ytPopWatch, which also starts the video again.)
let dPkT=0;
function dPeek(p,len){const el=dPop;if(!el)return;clearTimeout(dPkT);dPkT=0;const r=document.createRange();try{const z=p.map[Math.min(len,p.map.length)-1];r.setStart(p.map[0][0],p.map[0][1]);r.setEnd(z[0],z[1]+1)}catch(e){return}
  el._pk=r;el._pd=1e9;el.addEventListener('pointerdown',()=>{el._pk=null;clearTimeout(dPkT);dPkT=0})}
const dFar=(b,x,y)=>Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom));
function dPeekAt(x,y){const el=dPop;if(!el||!el._pk||el._fix)return;const d=dFar(el.getBoundingClientRect(),x,y),on=d<1||[...el._pk.getClientRects()].some(b=>dFar(b,x,y)<=6),to=d<el._pd-1;el._pd=d;
  if(on||to){clearTimeout(dPkT);dPkT=0}if(!on&&!dPkT)dPkT=setTimeout(()=>{dPkT=0;if(dPop===el&&el._pk&&!el._fix){dClose();dLast=null}},450)}
document.addEventListener('mousemove',e=>dPeekAt(e.clientX,e.clientY),{passive:true});
document.addEventListener('mouseout',e=>{if(!e.relatedTarget&&dPop&&dPop._pk)dPeekAt(-999,-999)});
// Taps: capture first, so the manga reader's page turn doesn't also happen. A tap off a word closes the popup.
document.addEventListener('click',e=>{
  // A popup open in the floating game window closes, and the click still does what it was for here.
  if(dPop&&dPop.ownerDocument!==document){dClose();dLast=null}
  // While Fix text is open, a tap on the page doesn't turn it or throw away what's typed.
  if(dPop&&dPop._fix&&!dPop.contains(e.target)&&e.target.closest&&e.target.closest('#mView')){e.stopPropagation();e.preventDefault();return}
  if(dPop&&!dPop.contains(e.target)&&!(e.detail&&downAt&&dPop.contains(downAt))){const z=e.target.closest&&e.target.closest(DZONE);dClose();dLast=null;if((!z||!dOn())&&!(e.target.closest&&e.target.closest('#srv .srvbar,#srv .srvf,.lscrim'))){e.stopPropagation();e.preventDefault();return}}
  if(!dOn()||e.button!==0||!e.target.closest||!e.target.closest(DZONE)||(getSelection()+'').length)return;
  const p=dPoint(e.clientX,e.clientY);if(!p||!dJa.test(p.txt[0]||''))return;e.stopPropagation();e.preventDefault();dAt(e.clientX,e.clientY,e)},true);
// On a computer, holding Shift while pointing looks words up without clicking.
let dHov=0;document.addEventListener('mousemove',e=>{if(!e.shiftKey||dPop&&dPop._fix||!dOn()||!e.target.closest||!e.target.closest(DZONE))return;const now=Date.now();if(now-dHov<120)return;dHov=now;dAt(e.clientX,e.clientY,e)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dPop){e.stopPropagation();if(!dPop._fix)dClose();else if(!e.isComposing&&e.keyCode!==229)dPop._fix()}},true);
