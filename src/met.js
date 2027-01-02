// ---------- Words you met ----------
// When you stop reading or watching, the line that says your time was saved also says how many words from your cards came up, and names three.
// It covers books, manga whose text the app has, and subtitle lines. Nothing shows while you read, and the line is about this sitting only.
// A word counts once a sitting, when it's on a page that counts as read: a paragraph you scrolled past (the ones the characters count is made of), a manga
// page that was up for 4 seconds, or a subtitle line that played, each with the timer going.
// Your cards here are the ones in your reviews: studied at least once, not acquired, suspended or blacklisted. Kanji cards and grammar words don't count.
const MT_MIN=3,MT_IN=new Set(['lrn','due','kn']);
// o: the open reader or player (rd, mg, yt, sc). The words are looked up in the background, so turning pages doesn't wait.
function mtRead(o,text){if(!o||!text||!/[ぁ-ゖァ-ヺ一-鿿]/.test(text))return;o.met=o.met||new Set();const at=Date.now(),ids=[],on=mtOn();
  o.mq=(o.mq||Promise.resolve()).then(async()=>{await SR.ready;
    for(const [,s] of mnSentences(text)){const toks=await mnTok(s);for(const [i,[,,it]] of toks.entries()){const w=dView(it).w,c=wcCard(it.e[0],w);
      if(c&&(!o.met.has(c.id)||on&&mtNew(c.id,at))&&MT_IN.has(wcStat(c))&&mnClass(it.e,w)!=='g'&&!mnPiece(s,toks,i)){o.met.add(c.id);ids.push(c.id)}}}mtKeep(ids,at).catch(()=>{})}).catch(()=>{})}
// Book reader: the paragraphs from one place to another. The last screen counts when you've read your way to it (rd.mh), and not after a jump to the end.
function mtBook(a,b){if(rd&&b>a)mtRead(rd,rd.leaves.filter(el=>+el.dataset.c>=a&&+el.dataset.c<b).map(el=>mnText(el).t).join('\n'))}
// The line, as a promise of HTML, or '' when fewer than MT_MIN words came up. It names the ones with the shortest wait between reviews, so the newest to you.
function mtLine(o){return !o||!o.met?null:(o.mq||Promise.resolve()).then(()=>{const c=[...o.met].map(id=>SR.cards.get(id)).filter(c=>c&&!c.x&&c.w),n=c.length;if(n<MT_MIN)return'';
  const t=c.sort((a,b)=>(a.q.ivl||0)-(b.q.ivl||0)||b.a-a.a).slice(0,3).map(x=>`<span lang="ja" class="nw">${esc(x.w)}</span>`);
  return `You met ${n.toLocaleString()} words from your cards${n===3?':':', like'} ${t[0]}, ${t[1]} and ${t[2]}.`}).catch(()=>'')}

// ---------- Words met and looked up, kept by day ----------
// To find out whether a word you meet while reading or watching is easier to remember at its next review (how: tsumiage/patches/met-words/README.md in
// the project files). For each day, a card from your reviews gets the time it was first met (m, counted as above) and the time it was first looked up
// there (l), in whole minutes since 1970. It only watches: no card, review or due date is read from it or changed by it.
// MT_ALL: false keeps them only on Jeff's account (TEACHER in sync.js), true on everyone's.
const MT_ALL=true,MTDB='tsumiage-met',MTK={tab:STORE+'-mettab',rows:STORE+'-metrows-'},MTH=['Day','Word cards met while reading and watching (card:first met:first looked up)'];
const mtOn=()=>MT_ALL||everSigned()&&(whoGet()||{}).e===TEACHER,mtKey=(id,at)=>key(new Date(at))+'|'+id;
// Already kept this day, so a page read again costs nothing.
const mtHad=new Set(),mtNew=(id,at)=>!mtHad.has(mtKey(id,at));
let mtDbP=null;
function mtDb(){return mtDbP||(mtDbP=wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(MTDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('d',{keyPath:'k'}).createIndex('z','z');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})))}
async function mtTx(mode,fn){const db=await mtDb();return new Promise((ok,no)=>{const t=db.transaction('d',mode),q=fn(t.objectStore('d'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})}
// Puts records in. One that's here already keeps the earlier time of each, so any order, and the same one twice, comes to the same. z: not on the sheet yet.
const mtMin=(a,b)=>a&&b?Math.min(a,b):a||b||0;
function mtPut(rs,sent){return mtTx('readwrite',o=>{for(const r of rs)o.get(r.k).onsuccess=e=>{const l=e.target.result,n={k:r.k,m:mtMin(l&&l.m,r.m),l:mtMin(l&&l.l,r.l)};if(l&&l.m===n.m&&l.l===n.l)return;if(!sent||l&&l.z)n.z=1;o.put(n)}})}
async function mtKeep(ids,at,look){if(!ids.length||!mtOn())return;const t=Math.floor(at/6e4),ks=[...new Set(ids)].map(id=>mtKey(id,at));await mtPut(ks.map(k=>({k,m:look?0:t,l:look?t:0})));if(!look)ks.forEach(k=>mtHad.add(k))}
// A lookup in the book reader, manga, a subtitle line or Game text (dGo in lookup.js): the word the popup opens on, when it has a card in your reviews.
function mtLook(res,blk){try{const it=res.items[0];if(!mtOn()||tourOn||!it||it.nm||!blk.closest('#rTxt,#mView .mblk,#ytSub,#scSub,.gml'))return;const v=(it.sn?dPartV:dView)(it);let c=wcCard(v.seq,v.w);
  if(!c){c=srsFind(v.w,v.r);if(c&&c.seq&&jnIs(it.e)!==c.seq>=JNQ)c=null}if(c&&MT_IN.has(wcStat(c)))mtKeep([c.id],Date.now(),true).catch(()=>{})}catch(e){}}
// The sheet's Met tab only grows, like Reviews: each row is a day and what a device added to it since its last sync, as card:met:looked up. Two devices, or a
// row sent twice when the connection dropped, come together in mtPut. A version of the app from before the tab leaves it alone.
const mtCell=r=>`${r.k.slice(11)}:${r.m?r.m.toString(36):''}:${r.l?r.l.toString(36):''}`;
function mtUncell(d,s){const m=/^(.+):([0-9a-z]*):([0-9a-z]*)$/.exec(s),a=m&&parseInt(m[2]||0,36),b=m&&parseInt(m[3]||0,36);return m&&(a||b)?{k:d+'|'+m[1],m:a,l:b}:null}
let mtAt=0,mtAtId='';
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')mtAt=0});
async function mtSync(id){if(!mtOn())return;
  if(ls.get(MTK.tab)!==id){const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`);
    if(!((r&&r.sheets)||[]).some(s=>s.properties&&s.properties.title==='Met')){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:[{addSheet:{properties:{title:'Met',gridProperties:{frozenRowCount:1,columnCount:2}}}}]})});ls.del(MTK.rows+id)}
    // A sheet this browser hasn't been on yet gets everything the browser has.
    await mtTx('readwrite',o=>{o.openCursor().onsuccess=e=>{const c=e.target.result;if(!c)return;if(!c.value.z)c.update(Object.assign(c.value,{z:1}));c.continue()}});
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[{range:'Met!A1',values:[MTH]}]})});ls.set(MTK.tab,id)}
  // What other devices added, every 5 minutes at most.
  if(mtAtId!==id||Date.now()-mtAt>3e5){const from=+ls.get(MTK.rows+id)||0,r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Met!A${from+2}:B&valueRenderOption=UNFORMATTED_VALUE`),v=r.valueRanges[0].values||[],got=[];
    for(const x of v){const d=String(x[0]||'');if(/^\d{4}-\d\d-\d\d$/.test(d))for(const s of String(x[1]||'').split(' ')){const n=mtUncell(d,s);if(n)got.push(n)}}
    for(let i=0;i<got.length;i+=5000)await mtPut(got.slice(i,i+5000),true);ls.set(MTK.rows+id,String(from+v.length));mtAt=Date.now();mtAtId=id}
  // What this one has that isn't there yet. A cell holds 50,000 characters, so a long day goes in several rows.
  await SR.ready;const out=(await mtTx('readonly',o=>o.index('z').getAll(1))||[]).filter(r=>SR.cards.has(r.k.slice(11))),by=new Map(),rows=[];for(const r of out){const d=r.k.slice(0,10);if(!by.has(d))by.set(d,[]);by.get(d).push(r)}
  for(const [d,l] of by)for(let i=0;i<l.length;i+=800)rows.push([d,l.slice(i,i+800).map(mtCell).join(' ')]);
  if(rows.length){await api(`${SHEETS}/${id}/values/Met!A1:B:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:rows})});
    // Sent, unless it was looked up meanwhile.
    await mtTx('readwrite',o=>{out.forEach(r=>{o.get(r.k).onsuccess=e=>{const c=e.target.result;if(c&&c.m===r.m&&c.l===r.l){delete c.z;o.put(c)}}})})}}
// For a backup, and back from one.
const mtAll=async()=>{try{return(await mtTx('readonly',o=>o.getAll())||[]).map(r=>[r.k,r.m,r.l])}catch(e){return[]}};
async function mtBack(a){const l=(Array.isArray(a)?a:[]).filter(x=>Array.isArray(x)&&/^\d{4}-\d\d-\d\d\|[\w-]+$/.test(x[0])&&(+x[1]>0||+x[2]>0)).map(x=>({k:x[0],m:+x[1]||0,l:+x[2]||0}));for(let i=0;i<l.length;i+=5000)await mtPut(l.slice(i,i+5000))}
