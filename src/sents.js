// ---------- Every sentence a word was met in ----------
// The readers save each sentence once, with the words in it (by JMdict id) and where it came from. A word's sentences are looked up by that id, in Ready
// to mine and on its card alike, so + Add has nothing to copy and a word already in your cards goes on collecting. A sentence is saved when
// at least one word in it is waiting to be mined or is a card in your reviews. A novel comes to about 0.7 MB, so there's no limit.
// Saved sentences are only ever added. Taking one off a card leaves a mark (the word and the sentence's fingerprint), and a sentence you type belongs to its
// card under an id of its own. So no device ever undoes another's: two that add at once both keep theirs, and one taken off stays off everywhere.
// a: {id, s, src, t: when, k: whose it is, at: [start, length] for each of k, p: where it was found (spot.js), au: its sound (clip.js), o: 1 for a typed one, z: 1 until it's on the sheet}. r: {id, t, z}, the marks.
const SNDB='tsumiage-sent',SN={a:new Set(),r:new Set(),k:new Set(),c:new Map(),g:0,ready:null,on:false};
let snDbP=null;
function snDb(){return snDbP||(snDbP=wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(SNDB,1);r.onupgradeneeded=()=>{const d=r.result,a=d.createObjectStore('a',{keyPath:'id'}),x=d.createObjectStore('r',{keyPath:'id'});
  a.createIndex('k','k',{multiEntry:true});a.createIndex('z','z');x.createIndex('z','z')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})))}
async function snTx(s,mode,fn){const db=await snDb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})}
function snLoad(){return SN.ready||(SN.ready=(async()=>{try{(await snTx('a','readonly',o=>o.getAllKeys())||[]).forEach(k=>SN.a.add(k));(await snTx('r','readonly',o=>o.getAllKeys())||[]).forEach(k=>SN.r.add(k));
  // Which words and cards have any, so a card without them is drawn at once.
  await snTx('a','readonly',o=>{o.index('k').openKeyCursor(null,'nextunique').onsuccess=e=>{const c=e.target.result;if(c){SN.k.add(c.key);c.continue()}}})}catch(e){}await mnLoad();SN.on=true})())}
SR.ready.then(()=>sIdle(()=>snLoad()));
const snFresh=()=>{SN.c.clear();SN.g++};
// Saves sentences. One that's here already gains the words it didn't have. far: they came from the sheet or another tab's save.
async function snPut(list,far){if(!list.length)return;await snLoad();
  // The same sentence can come twice in one go (for two of its words), so those come together first.
  const by=new Map();for(const n of list){const l=by.get(n.id);if(l)snJoin(l,n);else by.set(n.id,Object.assign({},n,{k:[...n.k],at:[...n.at]}))}list=[...by.values()];
  await snTx('a','readwrite',o=>{for(const n of list)o.get(n.id).onsuccess=e=>{const l=e.target.result;if(!l){o.put(far?n:Object.assign({},n,{z:1}));return}
    const ch=snJoin(l,n);
    if(far&&l.z&&l.k.length===n.k.length&&(l.src||'')===(n.src||'')&&(l.p||'')===(n.p||'')&&(l.au||'')===(n.au||''))delete l.z;else if(!ch)return;else if(!far)l.z=1;o.put(l)}});
  const ks=list.map(n=>[n.id,...n.k]);snKeys(ks);tabTell('na',ks)}
// Two copies of a sentence, put together in l: every word of both, and the earlier date. True when l changed.
function snJoin(l,n){let ch=snFrom(l,n);n.k.forEach((k,i)=>{if(!l.k.includes(k)){l.k.push(k);l.at.push(n.at[i]);ch=true}});if(n.au&&!l.au){l.au=n.au;ch=true}if(n.t<l.t){l.t=n.t;ch=true}return ch}
// The source, and the spot that goes with it: a sentence met in two places keeps the first one's.
function snFrom(l,n){let ch=false;if(!l.src&&n.src){l.src=n.src;delete l.p;ch=true}if(n.p&&!l.p&&(l.src||'')===(n.src||'')){l.p=n.p;ch=true}return ch}
// A card added from a tapped word: its sentence is saved with the spot, since the readers may not have saved it (a word in kana, a page just opened).
async function snAdd(cs,p){cs=cs.filter(c=>c.s);if(!p||!cs.length)return;try{const s=cs[0].s,id=snId(fpHash(s));clTake(id,p);await snLoad();await snPut([{id,s,src:cs[0].src||'',t:Date.now(),k:cs.map(c=>c.id),at:cs.map(c=>[s.indexOf(c.f||c.w),(c.f||c.w).length]),p}])}catch(e){}}
// Its sound, once recorded.
async function snAu(id,au){await snTx('a','readwrite',o=>{o.get(id).onsuccess=e=>{const r=e.target.result;if(r&&!r.au){r.au=au;r.z=1;o.put(r)}}});snKeys([[id]]);tabTell('na',[[id]])}
function snKeys(l){l.forEach(([id,...k])=>{SN.a.add(id);k.forEach(x=>SN.k.add(x))});snFresh()}
async function snOff(ids,far){ids=[...new Set(ids)].filter(i=>!SN.r.has(i));if(!ids.length)return;const t=Date.now();await snTx('r','readwrite',o=>{ids.forEach(id=>o.put(far?{id,t}:{id,t,z:1}))});ids.forEach(i=>SN.r.add(i));snFresh();tabTell('nr',ids)}
// Told by another tab (srs.js, tabCh).
async function snTab(k,a){if(!SN.ready)return;await snLoad();if(k==='na')return snKeys(a);a.forEach(i=>SN.r.add(i));snFresh()}

// Is a word worth keeping sentences for? A card in your reviews, or a word that could still be mined.
const snWant=(c,rec)=>c?c.sus<2:!rec.sk&&(rec.cl==='n'||rec.cl==='w')&&!mnIsKnown(rec);
// The id for a sentence, from its fingerprint. One taken off as misread (Fix text) and then put back (Undo fix) gets a new one.
const snId=h=>{while(SN.r.has('*|'+h))h+='~';return h};
// The reader's part, for one sentence on screen: s0 as split, s tidied, toks its words (mine.js mnScan1). Gives back the sentence to save, or null.
// Words count as they do for mining: with kanji, and not a piece of a name. A word written in kana counts only when it's a kana card of yours.
function snMeet(s,s0,toks,src,p){const k=[],at=[];let want=false;
  toks.forEach(([p,l,it],i)=>{const id=it.e[0],f=s0.substr(p,l);if(k.includes(id))return;const v=dView(it),c=wcCard(id,v.w);if(mnKj(f)?mnPiece(s0,toks,i):!(c&&!mnKj(c.w)))return;
    const rec=MN.w.get(id),cl=rec?rec.cl:mnClass(it.e,v.w);if(cl==='g'||cl==='m'&&!c)return;const q=s===s0?p:s.indexOf(f);if(q<0)return;k.push(id);at.push([q,l]);if(c&&!c.seq){k.push(c.id);at.push([q,l])}
    if(!want&&snWant(c,rec||{id,cl,fs:mnForms(it.e)}))want=true});
  return want?Object.assign({id:snId(fpHash(s)),s,src:src||'',t:Date.now(),k,at},p?{p}:{}):null}
// A word's own record keeps only its latest sentence (rec.s). One from before every sentence was saved goes in here before it's replaced.
async function snOld(rec){if(!rec||!rec.s||!snWant(wcCard(rec.id,rec.w),rec)||!mnKj(rec.f)||!rec.s.includes(rec.f))return null;const id=fpHash(rec.s);if(SN.a.has(id))return null;await mnCheck([rec]);return mnWrong(rec)?null:{id,s:rec.s,src:rec.src||'',t:rec.t||rec.t0||1,k:[rec.id],at:[[rec.s.indexOf(rec.f),rec.f.length]]}}

// Two copies of a sentence can differ in brackets and marks at the ends (a tapped word's and the reader's).
const snNorm=s=>s.replace(/[\s「」『』（）()。、．，・…‥！？!?〜~ー―-]/g,'')||s;
// A very long sentence shows the part around the word, cut at commas.
function snCut(s,f){if(s.length<=120)return s;const i=Math.max(0,s.indexOf(f)),e=i+f.length;let a=0,b=s.length;
  for(let j=i-1;j>0;j--)if(/[、，]/.test(s[j-1])&&i-j<=60)a=j;if(i-a>60)a=Math.max(0,i-60);for(let j=e;j<s.length;j++)if(/[、，]/.test(s[j])&&j-e<=60)b=j+1;if(b-e>60)b=Math.min(s.length,e+60);
  return (a?'…':'')+s.slice(a,b)+(b<s.length?'…':'')}
// All of a word's sentences, for a card or for a word in Ready to mine, as {s, f (the word as written there), src, p, t, ids (where each copy is kept), full}.
// First the one the card was made with, then the rest in the order you met them.
async function snList(c){await snLoad();const got=[];if(c.t!=='k')for(const k of snOwn(c))if(SN.k.has(k))try{got.push(...(await snTx('a','readonly',o=>o.index('k').getAll(k))||[]).map(r=>[r,r.k.indexOf(k)]))}catch(e){}return snMake(c,got)}
// Whose sentences a card shows: its word's (a card with no dictionary id goes by how it's written) and its own.
function snOwn(c){const card='q' in c;let seq=card?c.seq:c.id;if(card&&!seq&&c.t!=='k')for(const r of MN.w.values())if(r.w===c.w){seq=r.id;break}return card?[seq,c.id].filter(Boolean):[seq]}
function snMake(c,got){const card='q' in c,own=snOwn(c),rec=c.t==='k'?null:MN.w.get(own[0]),by=new Map(),out=[];
  const off=id=>SN.r.has('*|'+id)||own.some(k=>SN.r.has(k+'|'+id)),add=(s,f,src,t,id,typed,sure,p,au)=>{if(!s||(typed?SN.r.has(id):off(id)))return;const n=snNorm(s),z=out[0];let o=by.get(n);
    if(!o&&z&&z.first&&Math.min(n.length,z.n.length)>7&&(n.includes(z.n)||z.n.includes(n)))o=z;
    if(o){o.ids.push([id,typed]);if(typed||!o.typed&&(!o.src||!o.sure))if(typed||src){o.src=src;o.p=p;o.sure=1}if(p&&!o.p&&o.src===src)o.p=p;if(au&&!o.au)o.au=au;if(typed){o.typed=1;o.f=f||o.f}if(sure&&o.t)o.t=t;return}
    o={s:snCut(s,f||c.w),full:s,f,src,p,au,t,n,ids:[[id,typed]],typed,own,sure,first:!out.length&&t===0};by.set(n,o);out.push(o)};
  if(card)add(c.s,c.f,c.src||'',0,fpHash(c.s||''));if(rec&&rec.s&&!mnWrong(rec))add(rec.s,rec.f,rec.src||'',rec.t||1,fpHash(rec.s));
  got.sort((a,b)=>a[0].t-b[0].t||(a[0].id<b[0].id?-1:1));for(const [r,i] of got){const [p,l]=r.at[i]||[-1,0];add(r.s,p<0?'':r.s.substr(p,l),r.src||'',r.t,r.id,r.o,1,r.p,r.au)}
  return out.sort((a,b)=>a.t-b.t)}
// A card's sentences, kept while nothing changes. snGot gives them only if they're here already.
const snGot=c=>{if(c.t==='k')return c.s?[{s:c.s,f:c.f,src:'',t:0,ids:[]}]:[];const h=SN.c.get(c.id);return h&&h.u===c.u?h.l:SN.on&&!snOwn(c).some(k=>SN.k.has(k))?snMake(c,[]):null};
async function snOf(c){const h=snGot(c);if(h)return h;const g=SN.g,u=c.u,l=await snList(c);if(g===SN.g){if(SN.c.size>60)SN.c.clear();SN.c.set(c.id,{u,l})}return l}
// The next sentence for a card: the one after the last it was reviewed with (c.sn), and from the last back to the first.
const snKey=x=>[x.t,x.ids[0]?x.ids[0][0]:''];
function snNext(c,l){if(!l.length)return null;const n=c.sn;if(!n)return l[0];const i=l.findIndex(x=>x.ids.some(y=>y[0]===n[1]));if(i>=0)return l[(i+1)%l.length];return l.find(x=>x.t>n[0])||l[0]}
// Where a sentence is from. A card's own source is a word list or Jiten when it wasn't mined.
// With a spot, it's a button that opens it there (spot.js).
const snSrc=x=>x&&x.src?x.p?`<button type="button" class="sngo small" data-p="${esc(x.p)}" data-s="${esc(x.full||x.s)}" title="Open ${esc(x.src)} at this sentence"><span class="snsrc">${esc(x.src)}</span></button>`:`<div class="snsrc mute small" title="${esc(x.src)}">${esc(x.src)}</div>`:'';
const snRow=(x,w)=>`<div class="snr"><div lang="ja">${sHl(x.s,x.f||'',w)}</div>${snSrc(x)}</div>`;

// ----- the list in Edit card -----
// Changes wait for Save, like the rest of the sheet. Changing a sentence's words or source takes the old one off and adds yours.
function snEdit(box,c){let L=[],n=0,ready=false,S=null,si=0,busy=false,msg='';const N=[];
  const ed=(x,i)=>`<div class="snr sned" data-i="${i}"><textarea lang="ja" rows="${Math.min(6,Math.max(2,Math.ceil(((x.nw?x.nw.s:x.full)||'').length/20)))}" aria-label="Sentence" placeholder="Sentence with ${esc(c.w)}">${esc(x.nw?x.nw.s:x.full)}</textarea><input aria-label="Source" placeholder="Source (book, manga, video)" maxlength="120" value="${esc(x.nw?x.nw.src:x.src)}"><div class="snact small">${x.sg&&S.length>1?'<button type="button" class="lnk" data-sn="next">Another</button>':''}<button type="button" class="lnk" data-sn="no">Cancel</button></div></div>`;
  const row=(x,i)=>x.ed?ed(x,i):x.x?`<div class="snr snx" data-i="${i}"><div lang="ja"><s>${esc(x.s)}</s></div><div class="snact small mute"><span>Deleted when you save</span><button type="button" class="lnk" data-sn="back">Keep it</button></div></div>`
    :`<div class="snr" data-i="${i}"><div lang="ja">${sHl(x.s,x.f||'',c.w)}</div><div class="snact small mute"><span title="${esc(x.src)}">${esc(x.src)}</span><button type="button" class="lnk" data-sn="ed">Edit</button><button type="button" class="lnk" data-sn="del">Delete</button></div></div>`;
  const keep=()=>box.querySelectorAll('.sned').forEach(r=>{const x=at(r);x.nw={s:r.querySelector('textarea').value,src:r.querySelector('input').value}}),at=r=>{const i=r.closest('[data-i]').dataset.i;return i[0]==='n'?N[+i.slice(1)]:L[+i]};
  const draw=()=>{box.innerHTML=`${L.slice(0,n).map(row).join('')}${L.length>n?`<button type="button" class="lnk small snadd" data-sn="more">Show ${Math.min(50,L.length-n)} more</button>`:''}${N.map((x,i)=>x.gone?'':ed(x,'n'+i)).join('')}<div class="snadds"><button type="button" class="lnk small snadd" data-sn="add">+ Add a sentence</button><button type="button" class="lnk small snadd" data-sn="sug">Suggest a sentence</button></div><div class="snmsg mute small" role="status"></div>`;more()};
  // The link goes while a new box is still empty, so there's one empty box at a time, and comes back with the first letter typed.
  // Suggest a sentence is there while the card has none, typed or kept. Another goes once you change the sentence, so it can't write over your words.
  const more=()=>{const q=s=>box.querySelector(s),v=[...box.querySelectorAll('.sned')].filter(r=>r.dataset.i[0]==='n').map(r=>r.querySelector('textarea').value.trim()),none=L.every(x=>x.x)&&!v.some(Boolean);
    q('[data-sn="add"]').hidden=v.includes('');q('[data-sn="sug"]').hidden=!none||busy||!!S&&!S.length;q('.snmsg').innerHTML=!none?'':busy?'Looking on Tatoeba…':msg;
    box.querySelectorAll('[data-sn="next"]').forEach(b=>{b.hidden=b.closest('.sned').querySelector('textarea').value!==at(b).sg})};
  // An i+1 sentence from Tatoeba (tbI1 in kanji.js), in the box for you to save, change or cancel. Its number is the source, which Tatoeba's license asks for.
  const put=x=>{const s=S[si++%S.length];if(!x){x=N.find(y=>!y.gone);if(!x)N.push(x={ed:1})}Object.assign(x,{full:s.text,src:'Tatoeba #'+s.id,sg:s.text,nw:null});draw();const b=box.querySelector('[data-sn="next"]');if(b)b.focus()};
  const suggest=async()=>{if(!S){busy=true;msg='';more();try{const l=await tbI1(c),had=new Set(L.map(x=>snNorm(x.full)));S=l.filter(s=>!had.has(snNorm(s.text)));
      if(!S.length)msg=`Couldn't find an i+1 sentence for <span lang="ja">${esc(c.w)}</span> on Tatoeba.`}catch(e){msg="Couldn't load a sentence. Check your connection and try again."}
      busy=false;if(!box.isConnected)return;keep();more()}
    // Unless you started typing one meanwhile.
    if(S&&S.length&&!box.querySelector('[data-sn="sug"]').hidden)put()};
  box.oninput=more;
  box.onclick=e=>{const b=e.target.closest('[data-sn]');if(!b)return;keep();const d=b.dataset.sn;if(d==='sug')return void suggest();if(d==='next')return put(at(b));
    if(d==='more')n+=50;else if(d==='add')N.push({full:'',src:'',ed:1});else{const x=at(b);if(d==='ed')x.ed=1;else if(d==='del')x.x=1;else if(d==='back')x.x=0;else if(N.includes(x))x.gone=1;else{x.ed=0;x.nw=null}}
    draw();const f=d==='add'?[...box.querySelectorAll('.sned textarea')].pop():d==='ed'?box.querySelector(`[data-i="${L.indexOf(at(b))}"] textarea`):null;if(f){f.focus();f.setSelectionRange(f.value.length,f.value.length)}};
  const P=snOf(c).then(l=>{L=l.map(x=>Object.assign({},x));n=l.length>4?3:4;ready=true;draw()}).catch(()=>{});
  return{ready:P,async save(){if(!ready)return;keep();const off=[],put=[],now=Date.now(),took=x=>x.ids.forEach(([id,typed])=>{if(typed)off.push(id);x.own.forEach(k=>off.push(k+'|'+(typed?fpHash(x.full):id)))});
    const mk=async(s,src,i,p,au)=>{const f=await snForm(c,s);put.push({id:sId('o')+i,s,src,t:now+i,k:[c.id],at:[f?[s.indexOf(f),f.length]:[-1,0]],o:1,...(p?{p}:{}),...(au?{au}:{})});return{s,f}};
    let first=null;for(const [i,x] of L.entries()){const w=x.ed&&x.nw,s=w?w.s.trim():'',src=w?w.src.trim():'';
      if(x.x||w&&!s)took(x);else if(w&&(s!==x.full||src!==x.src)){took(x);const m=await mk(s,src,put.length,x.p,x.au);put[put.length-1].t=x.t||c.a||1;first=first||m}else first=first||{s:x.full,f:x.f}}
    for(const x of N){const s=((x.nw||{}).s||'').trim();if(x.gone||!s||L.some(y=>!y.x&&!y.ed&&snNorm(y.full)===snNorm(s)))continue;const m=await mk(s,x.nw.src.trim(),put.length);first=first||m}
    if(!off.length&&!put.length)return;await snPut(put);await snOff(off);
    // The card's own row keeps the first one, for the search box, the CSV file and older versions of the app.
    if(c.s&&off.length||!c.s&&put.length&&!L.length){c.s=first?first.s:'';c.f=first?first.f:''}}}}
// How the card's word is written in a sentence you typed (走った for 走る).
async function snForm(c,s){if(s.includes(c.w))return c.w;try{for(const [p,l,it] of await mnTok(s))if(it.e[0]===c.seq||mnForms(it.e).includes(c.w))return s.substr(p,l);
    // A card for 行う finds its 行った after も or は too (検査も行った).
    if(/^行[うく]$/.test(c.w))for(const [p,l,it] of await mnTok(s))if(dIkuOne(it.e))return s.substr(p,l)}catch(e){}return ''}

// ----- sync -----
// The sheet's Sentences tab is a log that only grows, like Reviews: a row for each sentence, and a row for each mark. Each device reads the rows added since
// it last looked. A sentence two devices saved has two rows, which come together as one.
const SNH=['ID','Sentence','Source','Words','Added','Kind','Spot','Audio'],SNK={tab:STORE+'-sntab3',rows:STORE+'-snrows-'};
const snCell=r=>[r.id,r.s,r.src||'',r.k.map((k,i)=>[k,...r.at[i]].join(':')).join(' '),sIso(r.t),r.o?'typed':'',r.p||'',r.au||''];
function snUncell(x){const k=[],at=[];String(x[3]||'').split(' ').forEach(w=>{const [a,p,l]=w.split(':');if(!a)return;k.push(/^\d+$/.test(a)?+a:a);at.push([+p,+l||0])});const r={id:String(x[0]),s:String(x[1]||''),src:String(x[2]||''),t:sMs(x[4])||1,k,at};if(x[5]==='typed')r.o=1;if(x[6])r.p=String(x[6]);if(x[7])r.au=String(x[7]);return r}
async function snSync(id){await snLoad();
  if(ls.get(SNK.tab)!==id){const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`);
    if(!((r&&r.sheets)||[]).some(s=>s.properties&&s.properties.title==='Sentences')){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:[{addSheet:{properties:{title:'Sentences',gridProperties:{frozenRowCount:1}}}}]})});ls.del(SNK.rows+id)}
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[{range:'Sentences!A1',values:[SNH]}]})});ls.set(SNK.tab,id)}
  // Read 5,000 rows at a time, so a new device's first look doesn't come as one huge answer. The place is kept after each.
  let from=+ls.get(SNK.rows+id)||0,rows=0;if(!from){const r=await api(`${SHEETS}/${id}?fields=sheets.properties(title,gridProperties.rowCount)`);rows=(((r&&r.sheets)||[]).map(s=>s.properties||{}).find(p=>p.title==='Sentences')||{gridProperties:{}}).gridProperties.rowCount||0}
  for(;;){const to=rows>from+5001?from+5001:'',r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Sentences!A${from+2}:H${to}&valueRenderOption=UNFORMATTED_VALUE`),v=r.valueRanges[0].values||[];
    const add=new Map(),off=[];for(const x of v){if(!x[0])continue;if(x[5]==='removed'){off.push(String(x[0]));continue}const n=snUncell(x);if(!n.s||!n.k.length)continue;const l=add.get(n.id);
      if(l)snJoin(l,n);else add.set(n.id,n)}
    if(add.size)await snPut([...add.values()],true);if(off.length)await snOff(off,true);from+=v.length;ls.set(SNK.rows+id,String(from));if(!to||v.length<5000)break}
  const send=async(s,row)=>{const l=await snTx(s,'readonly',o=>o.index('z').getAll(1))||[];for(let i=0;i<l.length;i+=2000){const part=l.slice(i,i+2000);
    await api(`${SHEETS}/${id}/values/Sentences!A1:H:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:part.map(row)})});
    // Sent, unless it gained a word meanwhile.
    await snTx(s,'readwrite',o=>{part.forEach(p=>{o.get(p.id).onsuccess=e=>{const c=e.target.result;if(c&&(!c.k||c.k.length===p.k.length&&(c.p||'')===(p.p||'')&&(c.au||'')===(p.au||''))){delete c.z;o.put(c)}}})})}};
  await send('a',snCell);await send('r',x=>[x.id,'','','',sIso(x.t),'removed'])}
// Not on the sheet yet, for the question before signing out.
const snUnsent=async()=>{try{return(await snTx('a','readonly',o=>o.index('z').count())||0)+(await snTx('r','readonly',o=>o.index('z').count())||0)}catch(e){return 0}};
// For a backup, and back from one. Sentences taken off since the backup stay off.
async function snAll(){await snLoad();const no=r=>{const c=Object.assign({},r);delete c.z;return c};return{a:(await snTx('a','readonly',o=>o.getAll())||[]).map(no),r:[...SN.r]}}
async function snBack(b){const x=b.sents;if(!x)return;await snLoad();const a=(Array.isArray(x.a)?x.a:[]).filter(r=>r&&typeof r.id==='string'&&typeof r.s==='string'&&r.s&&Array.isArray(r.k)&&r.k.length&&Array.isArray(r.at)&&r.at.length===r.k.length);
  for(let i=0;i<a.length;i+=5000)await snPut(a.slice(i,i+5000));await snOff((Array.isArray(x.r)?x.r:[]).filter(i=>typeof i==='string'&&i))}
