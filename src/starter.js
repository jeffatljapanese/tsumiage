// ---------- Starter decks ----------
// A new account starts with five decks: the name deck, Vocab mining, First kanji, Genki I and Genki II (off until the student turns it on).
// First kanji and the Genki decks are lists (dict/starter.json: tools/firstkanji.mjs and .py, tools/starter.mjs and .py), and their cards are made a few at
// a time as the student gets to them. A card for every word up front would hide all of Genki from Ready to mine, count 1,600 words as known, and make the
// sheet's Words tab long for every sync. st.srs.sd says the account has starter decks (when it started), first1 that they include First kanji (accounts from
// before it have none), and firstx, genki1x and genki2x that one was removed; the order and which decks are off are the usual dko and dkx.
// Accounts from before the starter decks have no sd, and nothing changes for them.
// Every device makes the same card for a word: the id comes from the word, and its edit time is next to nothing (gkApp), so any edit, grade or delete wins in a sync.
const GKS={first:[1,3],genki1:[1,12],genki2:[13,23]},GKPF=['sd','dko','dkx','first1','firstx','genki1x','genki2x','gw'],GKV=2;
// 1: First kanji and Genki I wait until the student can read kana (setup, or finishing the Kana page), the way the learning path goes: their ticks are off until
// then (st.srs.gw), and turning First kanji on by hand starts them sooner. 0: they start right away for everyone. Genki I comes after First kanji by the deck order.
const GKK=1;
let GKW=null,gkP=null,gkErr=false,gkC={g:-1},gkBusy=null,gkT=0;
const gkOn=()=>!!(st.srs&&st.srs.sd),gkHas=k=>!!GKS[k]&&gkOn()&&!st.srs[k+'x']&&(k!=='first'||!!st.srs.first1),gkApp=c=>c.u<1e9&&/^[ck]g-/.test(c.id),gkNew=c=>gkApp(c)&&!c.sus,gkAcq=c=>gkApp(c)&&c.sus===2;
// The edit time of a starter card is a small count until the student touches it: 1 as it's made, and one more each time "I know this deck" or its Undo
// changes it. An edit or a grade by the student sets the date instead, so it wins over all of these, also when it was made offline.
// Undo takes back the cards that "I know this deck" made: a deleted card with a small count (gkOut). The word counts as having no card, and gets one
// again when its turn comes, a count higher (gkU).
const gkOut=c=>!!c.x&&gkApp(c),gkU=id=>{const c=SR.cards.get(id);return c?c.u+1:1},gkGot=id=>{const c=SR.cards.get(id);return !!c&&!gkOut(c)};
function gkLoad(){return gkP||(gkP=(async()=>{let v=null;try{v=await dIdb('readonly',o=>o.get('starter'))}catch(e){}let d=v&&v.v===GKV&&v.d;
    if(!d){const r=await fetch('dict/starter.json?'+GKV);if(!r.ok)throw new Error('starter '+r.status);{const j=await r.json();d={w:j.w,f:j.f}}dIdb('readwrite',o=>o.put({v:GKV,d},'starter')).catch(()=>{})}
    // d: its deck. A First kanji card has its own kind of id (and so have its kanji cards), so a word taken out with that deck can still come up in Genki.
    GKW=[...d.f.map(x=>['first',x]),...d.w.map(x=>[x[3]<=GKS.genki1[1]?'genki1':'genki2',x])].map(([dk,[w,r,m,l,q,n,k]],i)=>({w,r,m,l,q,n,k,i,d:dk,id:(dk==='first'?'cg-f-':'cg-')+fpHash(w+'|'+r)}));gkErr=false;return GKW})().catch(e=>{gkP=null;gkErr=true;throw e}))}
// The words of a starter deck with no card yet. A word the student already has a card for, from any deck, isn't made again, and neither is one
// whose starter card was deleted.
// Gives the card that matches a word of the list, or a false value. ok: only among cards that pass it.
function gkMatch(){const m=new Map(),add=(k,c)=>{const l=m.get(k);l?l.push(c):m.set(k,[c])},K=s=>!kjAny(s);
  for(const c of SR.cards.values())if(!c.x&&c.t!=='k'&&!(c.seq>=JNQ)){add(c.w,c);if(c.seq)add(+c.seq,c)}
  return(x,not,ok)=>(m.get(x.w)||[]).find(c=>c!==not&&(!ok||ok(c))&&(!c.r||!x.r||c.r===x.w||dHira(c.r)===dHira(x.r)))||!!x.q&&(m.get(x.q)||[]).find(c=>c!==not&&(!ok||ok(c))&&dHira(c.r||c.w)===dHira(x.r||x.w)&&(K(c.w)||K(x.w)))}
// An untouched card in a starter deck that's off doesn't count: with First kanji off, its words come up in Genki.
const gkIdle=c=>gkNew(c)&&!!GKS[c.wl]&&((st.srs||{}).dkx||[]).includes(c.wl);
function gkLeft(k){if(!GKW||!gkHas(k))return[];const o=((st.srs||{}).dkx||[]).join();if(gkC.g!==sGen||gkC.n!==SR.cards.size||gkC.o!==o){const has=gkMatch(),l=GKW.filter(x=>!gkGot(x.id)&&!has(x,null,c=>!gkIdle(c)));gkC={g:sGen,n:SR.cards.size,o,l}}
  return gkC.l.filter(x=>x.d===k)}
// Words and kanji still to come in a deck, for its row under Decks.
function gkMore(k){const l=gkLeft(k),km=sKMap(),ks=new Set();if(sPref().kf)for(const x of l)for(const ch of x.k)if(!km.has(ch))ks.add(ch);return{w:l.length,k:ks.size}}
// On a new account, once: nothing logged, no titles and no cards. Called for an empty sheet (sync) and for "this device only" (welcome screen).
// nw: still a new account, whatever is in it: signed in from the welcome screen seconds ago, or in its first week without decks (suMissed).
async function gkStart(nw){await SR.ready;if(gkOn()||(st.srs||{}).dko||!nw&&(st.days.length||st.words||st.kana||st.finished.length||st.bc.length||SR.cards.size))return;
  st.srs=Object.assign({},st.srs,{sd:Date.now(),first1:1,dko:[SME,'mined','first','genki1','genki2'],dkx:GKK?['first','genki1','genki2']:['genki2']},GKK?{gw:1}:{});save();gkSoon()}
// The first deck that's waiting for kana, while its tick is off.
const gkKana=()=>{const k=gkHas('first')?'first':'genki1';return gkOn()&&!!st.srs.gw&&(st.srs.dkx||[]).includes(k)?k:''};
// Used on this device without signing in, then signed in to an account that has a log already: the account's own decks hold.
async function gkMeet(R){if(!gkOn())return;try{await gkBusy}catch(e){}let r={};try{r=JSON.parse(R.prof.srs)||{}}catch(e){}
  const s=Object.assign({},st.srs);GKPF.forEach(k=>delete s[k]);st.srs=s;if(!r.sd)await gkDrop(true)}
// Takes out starter cards nobody has touched. fresh: they were never on a sheet, so they go without a trace.
async function gkDrop(fresh){await SR.ready;const un=[...SR.cards.values()].filter(c=>!c.x&&gkNew(c)),out=gkSpare(un,()=>true);if(!out.length)return;
  if(fresh){out.forEach(c=>SR.cards.delete(c.id));sGen++;await sIdb('cards','readwrite',o=>{out.forEach(c=>o.delete(c.id))});tabTell('y',out.map(c=>c.id))}
  else{const now=Date.now();out.forEach(c=>{c.x=1;c.u=now});await sPutCards(out)}srsChanged()}
// Of these untouched cards, the words to take out, and the kanji cards no other word uses.
function gkSpare(un,f){const ws=new Set(un.filter(c=>c.t!=='k'&&f(c))),used=new Set();for(const c of SR.cards.values())if(!c.x&&!ws.has(c)&&!(c.t==='k'&&gkNew(c)))for(const ch of c.w+(c.p||''))used.add(ch);
  // A part stays while a kanji card that stays is built from it.
  const ks=un.filter(c=>c.t==='k');for(let n=0;n<4;n++)for(const c of ks)if(used.has(c.w))for(const p of c.p||'')used.add(p);
  return[...ws,...ks.filter(c=>f(c)&&!used.has(c.w))]}
// Signed in, cards wait until this device has read the account's cards, so none is made twice.
const gkIn=()=>!everSigned()||ls.get(SK2.rows+ls.get(K.sid))!=null,gkReady=()=>gkOn()&&gkIn();
// Still waiting for the first cards.
const gkWait=()=>Object.keys(GKS).some(k=>gkHas(k)&&!(sPref().dkx||[]).includes(k)&&(!GKW||gkLeft(k).length));
// Keeps new cards ready in each Genki deck that's on: twice the daily number, and at least 20, so there's enough for a day offline.
// Kanji-first holds words back until their kanji are open, so it counts the cards that can come up now.
function gkOpen(k){const now=Date.now();let n=0;for(const c of sNewList(sLive().filter(c=>!c.sus&&!(c.bur>now)),sKMap()))if(sDeckOfC(c)===k)n++;return n}
function gkSoon(){if(!gkOn())return;clearTimeout(gkT);gkT=setTimeout(gkFill,200)}
function gkFill(){return gkBusy||(gkBusy=gkFill1().catch(e=>{console.warn('starter decks',e);try{if(!sLive().length)srsDraw()}catch(x){}}).finally(()=>{gkBusy=null}))}
const gkCard=x=>({id:x.id,t:'',w:x.w,r:x.r,m:x.m,s:'',f:'',src:(x.d==='first'?'First kanji L':'Genki L')+x.l,n:x.n,seq:x.q,a:st.srs.sd-(GKW.length-x.i)*1000,u:gkU(x.id),q:sQ0(),sus:0,x:0,wl:x.d});
async function gkFill1(){await SR.ready;if(!gkReady())return;
  if(st.srs.gw&&(st.kana||!gkKana())){const s=Object.assign({},st.srs,{dkx:(st.srs.dkx||[]).filter(k=>k!=='genki1'&&k!=='first')});delete s.gw;st.srs=s;save();srsDraw()}
  // A card another device made while it was offline, for a deck removed since, or for a word or kanji that has another card by now. Of two untouched
  // starter cards, the one in a deck that's on stays, and then the First kanji one. A word acquired with "I know this deck" gives way the same way to a
  // card the student made for it meanwhile on a device that was offline. For a kanji, only a card they've started counts, and a new one goes.
  {const un=[...SR.cards.values()].filter(c=>!c.x&&(gkNew(c)||gkAcq(c)));if(un.length){const has=gkMatch(),rk=c=>!gkNew(c)?c.t==='k'&&gkFresh(c)?-.1:gkAcq(c)?-.5:-1:(gkIdle(c)?2:0)+(c.wl==='first'?0:1),kt=new Map(),
      out=gkSpare(un,c=>gkAcq(c)?c.t!=='k'&&has({w:c.w,r:c.r,q:c.seq},c,o=>!gkApp(o)):!gkHas(c.wl)||c.t!=='k'&&has({w:c.w,r:c.r,q:c.seq},c,o=>(!gkNew(o)||gkHas(o.wl))&&rk(o)<rk(c)));
    {const go=new Set(out);for(const c of SR.cards.values())if(!c.x&&c.t==='k'&&!go.has(c)){const o=kt.get(c.w);if(!o){kt.set(c.w,c);continue}const [a,b]=rk(c)<rk(o)||rk(c)===rk(o)&&c.id<o.id?[c,o]:[o,c];kt.set(c.w,a);if(gkNew(b)||gkAcq(b)||gkAcq(a)&&gkFresh(b))out.push(b)}}
    if(out.length){const now=Date.now();out.forEach(c=>{c.x=1;c.u=now});await sPutCards(out);srsChanged()}}}
  // One deck at a time, the top one first (First kanji before Genki I): the next gets cards once this one has none left to make.
  const need=Math.max(20,sPref().nw*2),on=sDeckBase().filter(d=>gkHas(d.k)&&!d.off).map(d=>d.k);
  if(!on.some(k=>gkOpen(k)<need))return;await gkLoad();const kf=sPref().kf;if(kf)await kjLoad();if(!gkReady())return;const put=[];
  for(const k of on){const l=gkLeft(k);while(l.length&&gkOpen(k)<need){for(const x of l.splice(0,10)){
        const c=gkCard(x);SR.cards.set(c.id,c);put.push(c);
        if(kf&&x.k){const acc=[];await srsAddKanji(k==='first'?[...x.k]:kjOrder(c.w),c.a,acc,k==='first'?'kg-f-':'kg-');acc.forEach(y=>{y.wl=k});put.push(...acc)}}
      sGen++}
    if(l.length)break}
  if(put.length){await sPutCards(put);srsChanged()}}
// ----- I know this deck: for a student who finished a book or a list before they came here -----
// Every word of the deck they haven't started is acquired, with its kanji. In a starter deck that's its own new cards, a card for each word still to come, and
// the untouched card for the same word in another starter deck if there is one. A word they're studying, mined, suspended, blacklisted or deleted stays as it
// is, and so does one they brought back with Unacquire. Every deck has it but Vocab mining and the name deck: words go there because the student doesn't know them.
const gkFresh=c=>!c.x&&!c.sus&&c.q.st===0&&!c.q.reps&&!sAgain(c);
// The decks with something left to acquire. Once a deck has nothing, its button goes.
function gkCan(){const s=new Set(Object.keys(GKS).filter(k=>gkLeft(k).length));for(const c of SR.cards.values())if(gkFresh(c))s.add(sDeckOfC(c));s.delete('mined');s.delete(SME);return s}
// w: word cards to acquire. mk: words that need a card first. k, mkk: the same for their kanji. Without kanji-first, only kanji cards that are there already.
async function gkKnowList(k){await SR.ready;if(gkHas(k))await gkLoad();await kjLoad();try{await gkBusy}catch(e){}
  const has=gkMatch(),ok=c=>gkFresh(c)&&(sDeckOf(c)===k||gkNew(c)),w=new Set(sLive().filter(c=>c.t!=='k'&&gkFresh(c)&&sDeckOf(c)===k)),mk=[];
  for(const x of gkHas(k)?GKW:[]){if(x.d!==k||has(x,null,c=>!ok(c)))continue;const c=has(x,null,ok);if(c)w.add(c);else if(!gkGot(x.id))mk.push(x)}
  const km=sKMap(),ks=new Set(),kc=new Set(sLive().filter(c=>c.t==='k'&&gkFresh(c)&&sDeckOfC(c)===k)),mkk=[],gk=k==='first'?'kg-f-':'kg-';
  for(const x of [...w,...mk])for(const ch of k==='first'&&x.k?x.k:kjOrder(x.w))ks.add(ch);
  for(const ch of ks){const c=km.get(ch);if(c){if(gkFresh(c))kc.add(c)}else if(sPref().kf&&KJD[ch]&&!gkGot(gk+ch))mkk.push(ch)}
  return{w:[...w],mk,k:[...kc],mkk,gk,nw:w.size+mk.length,nk:kc.size+mkk.length}}
const gkSays=l=>[l.nw&&`${l.nw.toLocaleString()} word${l.nw===1?'':'s'}`,l.nk&&`${l.nk.toLocaleString()} kanji`].filter(Boolean).join(' and ');
async function gkKnow(k){const l=await gkKnowList(k);if(!l.nw&&!l.nk)return;const log=[],put=[],acc=[],bd=new Set(Object.keys(st.bd||{})),acq=(c,was)=>{c.sus=2;c.u=(+c.u||0)+1;log.push([c.id,c.u,was]);put.push(c)};
  // Cards made here go in the map in the same step as they're acquired, so a sync in between never sees them as new.
  if(l.mkk.length)await srsAddKanji(l.mkk,(st.srs||{}).sd||Date.now(),acc,l.gk,c=>{c.wl=k;acq(c,null)});
  for(const c of [...l.w,...l.k])acq(c,JSON.parse(JSON.stringify(c)));
  for(const x of l.mk){const c=gkCard(x);SR.cards.set(c.id,c);acq(c,null)}
  await sPutCards(put);ls.del(OKC);srsChanged();
  ycUndoShow(`Acquired ${gkSays(l)}. They stay out of your reviews.`,null,async()=>{const put=[];
    // Anything that has changed since stays.
    for(const [id,u,was] of log){const c=SR.cards.get(id);if(!c||c.u!==u)continue;const n=Object.assign({},was||c,was?{}:{sus:0,x:1},{u:u+1});SR.cards.set(id,n);put.push(n)}
    // Word, kanji and JLPT badges stay when a count goes down, so the ones this brought go here. They wait to show until the Undo bar is gone.
    const b=Object.keys(st.bd||{}).filter(i=>/^[wkj]\d/.test(i)&&!bd.has(i));b.forEach(i=>{delete st.bd[i]});bdDrop(b);await sPutCards(put);ls.del(OKC);srsChanged();if(b.length)refresh()})}
async function gkKnowAsk(k){if(!gkIn())return banner('Your cards are still loading. Try again in a moment.');
  let l;try{l=await gkKnowList(k)}catch(e){return banner("Couldn't load the words. Check your connection.")}if(!l.nw&&!l.nk)return srsDraw();
  ycSheet(`<h3>${esc(sDeckName(k))}: do you know this deck?<button class="x" data-close aria-label="Close">×</button></h3>
    <p style="margin:0">${gkSays(l)} you haven't started will be marked as known. They won't come up in your reviews.</p>
    <p class="mute small" style="margin:12px 0 0">Words you're studying stay as they are. To study one of these again later, find it in Your cards and tap Unacquire.</p>
    <div class="obnav"><button type="button" data-close>Cancel</button><button type="button" class="prim" id="gkYes">Yes, I know it</button></div>`,(e,close)=>{const b=e.target.closest('#gkYes');if(!b||b.disabled)return;b.disabled=true;
      gkKnow(k).catch(x=>{console.warn('know deck',x);banner("Couldn't save that. Try again.",true)}).then(close)})}
$('wlLists').addEventListener('click',e=>{const b=e.target.closest('[data-gkk]');if(b)gkKnowAsk(b.dataset.gkk)});
// A starter deck opened under Decks, or picked in Filters: under its cards, the words still to come, to look at. They aren't cards yet, so there's nothing to select or edit.
const GKROW=c=>c.map(x=>`<div class="srsc"><span class="srscw" lang="ja"><b>${esc(x.w)}</b>${x.r&&x.r!==x.w?` <span class="mute">${esc(x.r)}</span>`:''}</span><span class="srscm">${esc(x.m)}</span></div>`).join('');
let gkShown=100;$('srsList').addEventListener('click',e=>{if(e.target.closest('[data-gkmore]')){gkShown+=100;ycDraw(true)}});
function gkRows(cs){if(!YC.dk||YC.st.size&&!(YC.dv&&ycTab()==='new')||YC.ty==='k'||YC.add||YC.tag||YC.x.size||YC.sel||cs.length>YC.n)return'';const s=YC.q.trim().toLowerCase(),h=dHira(YC.q.trim()),
    l=gkLeft(YC.dk).filter(x=>!s||x.w.includes(YC.q.trim())||dHira(x.r).includes(h)||x.m.toLowerCase().includes(s));if(!l.length)return'';
  return`<p class="mute small gkh">${l.length.toLocaleString()} more word${l.length===1?'':'s'} to come</p>`+GKROW(l.slice(0,gkShown))+(l.length>gkShown?`<div class="ycmore"><button type="button" class="linkbtn" data-gkmore>Show more (${(l.length-gkShown).toLocaleString()} left)</button></div>`:'')}
