// ---------- the phone's back button ----------
// Back closes what's open inside Tsumiage, one step at a time, top first: the word popup, the tour, a sheet, a month's or year's story,
// the dictionary, Settings, then a full screen (a review, a grammar set, a player, a reader; full view first). With nothing open, back on a
// deck opened under Decks goes to the decks, back on a page inside Grammar or Kana goes up a page, like that page's own Back button, back on any tab goes to Today, and back on Today leaves the app.
// A mouse's back button and Alt+Left do the same.
// Each open step holds one entry in the browser's history ({tsd: depth}), added soon after the tap that opened
// it. Closing something with its own button takes its entry back off, so back never has to be pressed twice.
const BACK=[
  [()=>dPop&&!tourOn,()=>{if(!(dPop._back&&!dPop._fix&&dPop._back()))dClose()}],
  [()=>tourOn,()=>tourOn.end()],
  [()=>document.querySelector('.lscrim:not([hidden])'),()=>{const v=[...document.querySelectorAll('.lscrim:not([hidden])')],t=v[v.length-1];t&&!(t._back&&t._back())&&t._close&&t._close()}],
  [()=>wrS,()=>wrClose()],
  [()=>!$('dictOv').hidden,()=>dictStep()],
  [()=>!$('settings').hidden,()=>closeSettings()],
  [()=>sv&&sv.pz,()=>srsPause(false)],
  [()=>sv,()=>srsClose()],
  [()=>sh,()=>shClose()],
  [()=>kD&&!$('knDrill').hidden,()=>kD.fin?kClose():kEnd(false)],
  [()=>gFsOn(),()=>gFsEnd()],
  [()=>gm,()=>gmClose()],
  [()=>sc&&sc.w.classList.contains('ytbig'),()=>scFull()],
  [()=>sc,()=>scClose()],
  [()=>yt&&yt.w.classList.contains('ytbig'),()=>ytFull()],
  [()=>yt,()=>ytClose()],
  [()=>mg&&$('mgr').classList.contains('focus'),()=>mFocus(false)],
  [()=>mg,()=>mClose()],
  [()=>rd&&$('rdr').classList.contains('focus'),()=>rFocus(false)],
  [()=>rd,()=>rClose()],
  [()=>opWait&&!mg&&!rd&&!sc&&!yt,()=>opStop()],
  [()=>dkvOn(),()=>dkvClose()]
];
// A reader or player opened from a card's source (spot.js) lies over the review, so back closes it first.
const BKR=BACK.findIndex(x=>String(x[0])==='()=>sv'),bkL=()=>vs?[...BACK.slice(0,BKR),...BACK.slice(BKR+1),BACK[BKR]]:BACK;
const bkOn=f=>{try{return !!f()}catch(e){return false}};
const bkTab=()=>{const p=document.querySelector('.panel:not([hidden])');return p?p.id.slice(2):'today'};
// How many back steps there are now: one per open sheet and full screen, one per page up inside Grammar or Kana, and one for being on a tab other than Today.
// A sheet or popup with a ‹ of its own (kanji to kanji, a word in Composed of) holds one more for each ‹, and what waits under a sheet or the dictionary still counts.
const bkDeep=e=>1+(e&&e._deep?e._deep():0);
function bkWant(){let n=0;for(const x of BACK)if(bkOn(x[0]))n+=x===BACK[0]?bkDeep(dPop):x===BACK[2]?[...document.querySelectorAll('.lscrim:not([hidden])')].reduce((a,s)=>a+bkDeep(s),0):1;
  for(const p of dPk)n+=bkDeep(p.el);if(vs)for(const s of vs.sheets)n+=bkDeep(s);for(const r of window.dictBack?dictBack():[])n+=bkDeep(r.s)+(r.was?1:0);return n+gUps()+kUps()+(bkTab()!=='today'?1:0)}
let bkHave=(history.state&&history.state.tsd)||0,bkTapped=false;
// Taking entries off is not instant. bkGo holds where our own step back is headed until its event comes, so something opened in that moment isn't
// taken for a press of back and closed again. It counts for a second at most, in case the event never comes.
let bkGo=null;const bkOwn=()=>bkGo&&Date.now()-bkGo.t<1000;
addEventListener('pointerdown',()=>{bkTapped=true},true);addEventListener('keydown',()=>{bkTapped=true},true);
function bkSync(){if(bkOwn())return;const w=bkWant();
  // Browsers skip history entries a page adds before anyone has tapped it, so wait for the first tap.
  // One tap can add more than one (Open goes to a lesson, two pages down), so all are added at once.
  if(w>bkHave&&bkTapped)while(w>bkHave){bkHave++;history.pushState({tsd:bkHave},'')}
  else if(w<bkHave){const n=bkHave-w;bkHave=w;bkGo={d:w,t:Date.now()};history.go(-n)}}
setInterval(bkSync,300);
addEventListener('popstate',e=>{const d=(e.state&&e.state.tsd)||0,own=bkOwn()&&d>=bkGo.d;bkHave=d;bkGo=null;if(own)return;
  // Close from the top until the steps left match where history now stands (a skipped entry can mean two).
  const used=new Set();for(let i=0;i<24&&bkWant()>d;i++){
    // A reader opened from a card is still saving: what lies under it waits for its own back.
    if(vs&&[...used].some(x=>bkOn(x[0])))break;const L=bkL().find(x=>!used.has(x)&&bkOn(x[0]));
    if(L){if(L!==BACK[0]&&L!==BACK[2]&&L!==BACK[3])used.add(L);try{L[1]()}catch(err){used.add(L)}}
    // Something that closes in the background (the reader saves first) still counts until it's gone; the page and the tab wait for it.
    else if([...used].some(x=>bkOn(x[0])))break;
    else if(gUps())gUp();
    else if(kUps())kUp();
    else{if(bkTab()!=='today')show('today');break}}});
