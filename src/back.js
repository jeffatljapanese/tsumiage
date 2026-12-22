// ---------- the phone's back button ----------
// Back closes what's open inside Tsumiage, one step at a time, top first: the word popup, the tour, a sheet,
// the dictionary, Settings, then a full screen (a review, a grammar set, a player, a reader; full view first). With nothing open, back on any
// tab goes to Today, and back on Today leaves the app, as in other apps.
// Each open step holds one entry in the browser's history ({tsd: depth}), added soon after the tap that opened
// it. Closing something with its own button takes its entry back off, so back never has to be pressed twice.
const BACK=[
  [()=>dPop,()=>dClose()],
  [()=>tourOn,()=>tourOn.end()],
  [()=>document.querySelector('.lscrim:not([hidden])'),()=>{const v=[...document.querySelectorAll('.lscrim:not([hidden])')],t=v[v.length-1];t&&t._close&&t._close()}],
  [()=>!$('dictOv').hidden,()=>$('dictClose').click()],
  [()=>!$('settings').hidden,()=>closeSettings()],
  [()=>sv,()=>srsClose()],
  [()=>sh,()=>shClose()],
  [()=>kD&&!$('knDrill').hidden,()=>kD.fin?kClose():kEnd(false)],
  [()=>gFsOn(),()=>gFsEnd()],
  [()=>gm,()=>gmClose()],
  [()=>sc,()=>scClose()],
  [()=>yt&&yt.w.classList.contains('ytbig'),()=>ytFull()],
  [()=>yt,()=>ytClose()],
  [()=>mg&&$('mgr').classList.contains('focus'),()=>mFocus(false)],
  [()=>mg,()=>mClose()],
  [()=>rd&&$('rdr').classList.contains('focus'),()=>rFocus(false)],
  [()=>rd,()=>rClose()]
];
const bkOn=f=>{try{return !!f()}catch(e){return false}};
const bkTab=()=>{const p=document.querySelector('.panel:not([hidden])');return p?p.id.slice(2):'today'};
// How many back steps there are now: one per open sheet and full screen, and one for being on a tab other than Today.
function bkWant(){let n=0;for(const [o] of BACK)if(bkOn(o))n+=o===BACK[2][0]?document.querySelectorAll('.lscrim:not([hidden])').length:1;return n+(bkTab()!=='today'?1:0)}
let bkHave=(history.state&&history.state.tsd)||0,bkTapped=false;
addEventListener('pointerdown',()=>{bkTapped=true},true);addEventListener('keydown',()=>{bkTapped=true},true);
function bkSync(){const w=bkWant();
  // Browsers skip history entries a page adds before anyone has tapped it, so wait for the first tap.
  if(w>bkHave&&bkTapped){bkHave++;history.pushState({tsd:bkHave},'')}
  else if(w<bkHave){const n=bkHave-w;bkHave=w;history.go(-n)}}
setInterval(bkSync,300);
addEventListener('popstate',e=>{const d=(e.state&&e.state.tsd)||0;bkHave=d;
  // Close from the top until the steps left match where history now stands (a skipped entry can mean two).
  const used=new Set();for(let i=0;i<8&&bkWant()>d;i++){const L=BACK.find(x=>!used.has(x)&&bkOn(x[0]));
    if(L){if(L!==BACK[2])used.add(L);try{L[1]()}catch(err){used.add(L)}}
    // Something that closes in the background (the reader saves first) still counts until it's gone; the tab waits for it.
    else{if(![...used].some(x=>bkOn(x[0]))&&bkTab()!=='today')show('today');break}}});
