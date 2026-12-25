// ---------- Starter decks ----------
// A new account starts with four decks: the name deck, Vocab mining, Genki I and Genki II (off until the student turns it on).
// The Genki decks are lists (dict/starter.json: tools/starter.mjs, tools/starter.py), and their cards are made a few at a time as the student gets
// to them. A card for every word up front would hide all of Genki from Ready to mine, count 1,600 words as known, and make the sheet's
// Words tab long for every sync. st.srs.sd says the account has starter decks (when it started), genki1x and genki2x that one was removed;
// the order and which decks are off are the usual dko and dkx. Accounts from before this have no sd, and nothing changes for them.
// Every device makes the same card for a word: the id comes from the word, and its edit time is 1, so any edit, grade or delete wins in a sync.
const GKS={genki1:[1,12],genki2:[13,23]},GKPF=['sd','dko','dkx','genki1x','genki2x','gw'],GKV=1;
// 1: Genki I waits until the student can read kana (setup, or finishing the Kana page), the way the learning path goes: its tick is off until then (st.srs.gw),
// and turning it on by hand starts it sooner. 0: it starts right away for everyone.
const GKK=1;
let GKW=null,gkP=null,gkErr=false,gkC={g:-1},gkBusy=null,gkT=0;
const gkOn=()=>!!(st.srs&&st.srs.sd),gkHas=k=>!!GKS[k]&&gkOn()&&!st.srs[k+'x'],gkNew=c=>c.u===1&&/^[ck]g-/.test(c.id);
function gkLoad(){return gkP||(gkP=(async()=>{let v=null;try{v=await dIdb('readonly',o=>o.get('starter'))}catch(e){}let d=v&&v.v===GKV&&v.d;
    if(!d){const r=await fetch('dict/starter.json?'+GKV);if(!r.ok)throw new Error('starter '+r.status);d=(await r.json()).w;dIdb('readwrite',o=>o.put({v:GKV,d},'starter')).catch(()=>{})}
    GKW=d.map(([w,r,m,l,q,n,k],i)=>({w,r,m,l,q,n,k,i,id:'cg-'+fpHash(w+'|'+r)}));gkErr=false;return GKW})().catch(e=>{gkP=null;gkErr=true;throw e}))}
// The words of a starter deck with no card yet. A word the student already has a card for, from any deck, isn't made again, and neither is one
// whose starter card was deleted.
// Gives the card that matches a word of the list, or a false value. ok: only among cards that pass it.
function gkMatch(){const m=new Map(),add=(k,c)=>{const l=m.get(k);l?l.push(c):m.set(k,[c])},K=s=>!kjAny(s);
  for(const c of SR.cards.values())if(!c.x&&c.t!=='k'){add(c.w,c);if(c.seq)add(+c.seq,c)}
  return(x,not,ok)=>(m.get(x.w)||[]).find(c=>c!==not&&(!ok||ok(c))&&(!c.r||!x.r||c.r===x.w||dHira(c.r)===dHira(x.r)))||!!x.q&&(m.get(x.q)||[]).find(c=>c!==not&&(!ok||ok(c))&&dHira(c.r||c.w)===dHira(x.r||x.w)&&(K(c.w)||K(x.w)))}
function gkLeft(k){if(!GKW||!gkHas(k))return[];if(gkC.g!==sGen||gkC.n!==SR.cards.size){const has=gkMatch(),l=GKW.filter(x=>!SR.cards.has(x.id)&&!has(x));gkC={g:sGen,n:SR.cards.size,l}}
  const [a,b]=GKS[k];return gkC.l.filter(x=>x.l>=a&&x.l<=b)}
// Words and kanji still to come in a deck, for its row under Decks.
function gkMore(k){const l=gkLeft(k),km=sKMap(),ks=new Set();if(sPref().kf)for(const x of l)for(const ch of x.k)if(!km.has(ch))ks.add(ch);return{w:l.length,k:ks.size}}
// On a new account, once: nothing logged, no titles and no cards. Called for an empty sheet (sync) and for "this device only" (welcome screen).
async function gkStart(){await SR.ready;if(gkOn()||(st.srs||{}).dko||st.days.length||st.words||st.kana||st.finished.length||st.bc.length||SR.cards.size)return;
  st.srs=Object.assign({},st.srs,{sd:Date.now(),dko:[SME,'mined','genki1','genki2'],dkx:GKK?['genki1','genki2']:['genki2']},GKK?{gw:1}:{});save();gkSoon()}
const gkKana=()=>gkOn()&&!!st.srs.gw&&(st.srs.dkx||[]).includes('genki1');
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
const gkReady=()=>gkOn()&&(!everSigned()||ls.get(SK2.rows+ls.get(K.sid))!=null);
// Still waiting for the first cards.
const gkWait=()=>Object.keys(GKS).some(k=>gkHas(k)&&!(sPref().dkx||[]).includes(k)&&(!GKW||gkLeft(k).length));
// Keeps new cards ready in each Genki deck that's on: twice the daily number, and at least 20, so there's enough for a day offline.
// Kanji-first holds words back until their kanji are open, so it counts the cards that can come up now.
function gkOpen(k){const now=Date.now();let n=0;for(const c of sNewList(sLive().filter(c=>!c.sus&&!(c.bur>now)),sKMap()))if(sDeckOfC(c)===k)n++;return n}
function gkSoon(){if(!gkOn())return;clearTimeout(gkT);gkT=setTimeout(gkFill,200)}
function gkFill(){return gkBusy||(gkBusy=gkFill1().catch(e=>{console.warn('starter decks',e);try{if(!sLive().length)srsDraw()}catch(x){}}).finally(()=>{gkBusy=null}))}
async function gkFill1(){await SR.ready;if(!gkReady())return;
  if(st.srs.gw&&(st.kana||!gkKana())){const s=Object.assign({},st.srs,{dkx:(st.srs.dkx||[]).filter(k=>k!=='genki1')});delete s.gw;st.srs=s;save();srsDraw()}
  // A card another device made while it was offline, for a deck removed since or a word that has another card by now.
  {const un=[...SR.cards.values()].filter(c=>!c.x&&gkNew(c));if(un.length){const has=gkMatch(),out=gkSpare(un,c=>!gkHas(c.wl)||c.t!=='k'&&has({w:c.w,r:c.r,q:c.seq},c));if(out.length){const now=Date.now();out.forEach(c=>{c.x=1;c.u=now});await sPutCards(out);srsChanged()}}}
  // One deck at a time, the top one first: the next gets cards once this one has none left to make.
  const need=Math.max(20,sPref().nw*2),on=sDeckBase().filter(d=>gkHas(d.k)&&!d.off).map(d=>d.k);
  if(!on.some(k=>gkOpen(k)<need))return;await gkLoad();const kf=sPref().kf;if(kf)await kjLoad();if(!gkReady())return;const put=[];
  for(const k of on){const l=gkLeft(k);while(l.length&&gkOpen(k)<need){for(const x of l.splice(0,10)){
        const c={id:x.id,t:'',w:x.w,r:x.r,m:x.m,s:'',f:'',src:'Genki L'+x.l,n:x.n,seq:x.q,a:st.srs.sd-(GKW.length-x.i)*1000,u:1,q:sQ0(),sus:0,x:0,wl:k};SR.cards.set(c.id,c);put.push(c);
        if(kf&&x.k){const acc=[];await srsAddKanji(kjOrder(c.w),c.a,acc,true);acc.forEach(y=>{y.wl=k});put.push(...acc)}}
      sGen++}
    if(l.length)break}
  if(put.length){await sPutCards(put);srsChanged()}}
// A starter deck in Your cards: under its cards, the words still to come, to look at. They aren't cards yet, so there's nothing to select or edit.
const GKROW=c=>c.map(x=>`<div class="srsc"><span class="srscw" lang="ja"><b>${esc(x.w)}</b>${x.r&&x.r!==x.w?` <span class="mute">${esc(x.r)}</span>`:''}</span><span class="srscm">${esc(x.m)}</span></div>`).join('');
let gkShown=100;$('srsList').addEventListener('click',e=>{if(e.target.closest('[data-gkmore]')){gkShown+=100;ycDraw(true)}});
function gkRows(cs){if(!YC.dk||YC.st.size||YC.ty==='k'||YC.add||YC.tag||YC.x.size||YC.sel||cs.length>YC.n)return'';const s=YC.q.trim().toLowerCase(),h=dHira(YC.q.trim()),
    l=gkLeft(YC.dk).filter(x=>!s||x.w.includes(YC.q.trim())||dHira(x.r).includes(h)||x.m.toLowerCase().includes(s));if(!l.length)return'';
  return`<p class="mute small gkh">${l.length.toLocaleString()} more word${l.length===1?'':'s'} to come</p>`+GKROW(l.slice(0,gkShown))+(l.length>gkShown?`<div class="ycmore"><button type="button" class="linkbtn" data-gkmore>Show more (${(l.length-gkShown).toLocaleString()} left)</button></div>`:'')}
