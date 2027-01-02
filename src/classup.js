// ---------- Import menu and class setup ----------
// The import menu: tick every app you used, then go through them one at a time in Settings > Import, each on its own with a bar to go on to the next.
// First-run setup shows it to anyone who can read kana, and Class setup has a button for it.
// Class setup is for Jeff's own students. Setup asks "Are you an ATLJapanese or PDXJapanese student?" After a Yes, one screen has the switches to share with
// Jeff and join the leaderboard (the same as Settings > Sharing, both off until they're ticked). Every part can be skipped. The words on
// that screen are Jeff's own, so "I" and "me" are Jeff.
// What's left stays one tap away: a line on Today until it's done or hidden, and Class setup at the bottom of Settings for good.
// The class folders aren't here: Jeff shares them with each student's email in Google Drive, so there's nothing for students to set up.
// The Discord isn't here either: his students have class there, so they're in it already. Everyone else sees it once, at the end of the tour (dcjEnd). Never a reminder.
// What's done is kept in one small object that syncs (DEV cls in sync.js): s student, x line hidden, and when each app was brought in, by its key below.
const CSK=STORE+'-cls',csGet=()=>{try{return JSON.parse(localStorage.getItem(CSK))||{}}catch(e){return{}}};
// Where Join the Discord goes: the Discord is private, and people get in through Jeff's Patreon.
const DCJ='https://www.patreon.com/cw/atljapanese/membership';
let csUp=null; // {draw} of the screen that's open. The folders draw it again when they come in (clLoad).
function csPut(o){try{localStorage.setItem(CSK,JSON.stringify(Object.assign(csGet(),o)))}catch(e){}csOfferDraw()}

// ----- the import menu -----
// In the order they're gone through: whole time logs first, so the apps after them know the time is already in, then flashcards, then titles.
// Steam goes last, since its sign-in leaves the page.
const IMA=[['csv','Spreadsheet','Your time'],['toggl','Toggl','Your time'],['jiten','Jiten','Cards, reviews and time'],['jpdb','JPDB','Cards, reviews and time'],['anki','Anki','Review time'],['wk','WaniKani','Cards and counts'],
  ['nat','Natively','Titles and time'],['anilist','AniList','Titles'],['mal','MyAnimeList','Titles'],['gr','Goodreads','Titles'],['ttsu','ttsu','Reading time and speed'],['mokuro','mokuro','Reading time and speed'],['steam','Steam','Game time']],IMN=Object.fromEntries(IMA.map(x=>[x[0],x[1]]));
// How the menu shows them: what his students use most comes first.
const IMO=['jiten','jpdb','anki','wk','nat','steam','anilist','mal','gr','csv','toggl','ttsu','mokuro'],IMT=new Set(['jiten','jpdb','anki','nat','ttsu','mokuro']);
// Steam needs a Google sign-in and its helper, the same as in Settings, so it's only offered when it can be connected.
const imHas=k=>k!=='steam'||everSigned()&&stmHas;
// Something came in from an app (called where each import ends).
function csDone(k){csPut({[k]:Date.now()})}
// A whole time log came in, so the time in the other apps is most likely in it already: their time boxes start unticked.
const imTimed=()=>{const s=csGet();return s.csv?'csv':s.toggl?'toggl':''};
// Cards or counts came in from an app that knows them, so nobody is asked how many words they know.
const imCounted=()=>{const s=csGet();return!!(s.jiten||s.jpdb||s.wk)};
// A Jiten backup made without word readings brings known words but no kanji, so the kanji are still asked.
const imNoKanji=()=>{const s=csGet();return!!(s.jiten&&!s.wk&&st.words&&!st.kanji)};
const imMenu=pick=>{const s=csGet();return`<div class="imgrid">${IMO.filter(imHas).map(k=>{const x=IMA.find(a=>a[0]===k);return`<button type="button" data-im="${k}" aria-pressed="${pick.has(k)}"><b>${x[1]}</b><small>${k==='steam'&&stmOn()?'Connected':s[k]?'Already in':x[2]}</small></button>`}).join('')}</div>`};
function imTap(b,pick){const k=b.dataset.im;pick.has(k)?pick.delete(k):pick.add(k);b.setAttribute('aria-pressed',pick.has(k))}
// Goes through the ticked apps over a hidden sheet, one app's steps at a time. The sheet comes back at the end, or when Settings is closed.
// Steam's part of Settings moves in here while it's its turn. Its sign-in opens in place of the app, so what's ticked and how far it got is kept (imLeave)
// and the same spot opens again on the way back (imBack), also when someone comes back without signing in. su: this is first-run setup, not the menu on its own.
let imNext=null,imAt=null;const IMG=STORE+'-imgo',IMG_MAX=20*60e3;
function imSteam(on){const b=$('stmBox'),to=$(on?'imStm':'sfSteam');if(b.parentElement!==to)to.append(b);if(on)stmOpen()}
const imLeave=()=>{if(imAt)ls.set(IMG,JSON.stringify(Object.assign({at:Date.now()},imAt)))};
function imBack(){let m=null;try{m=JSON.parse(ls.get(IMG))}catch(e){}ls.del(IMG);if(!m||!everSigned()||!stmHas||!(Date.now()-m.at<IMG_MAX)||!Array.isArray(m.l)||m.l[m.i]!=='steam')return;if(m.su)maybeSetup(false,m);else imOpen(m)}
function imRun(sh,pick,back,o={}){const l=o.l||IMA.map(x=>x[0]).filter(k=>pick.has(k)&&imHas(k));let i=o.i||0;if(!l.length)return back();
  const go=()=>{const k=l[i],b=document.querySelector(`.srcs [data-src="${k}"]`),t=imTimed();imAt={l,i,su:o.su?1:0};if(b)b.click();else document.querySelectorAll('.ipan').forEach(p=>{p.hidden=p.dataset.src!==k});
    $('obRetT').innerHTML=`<b>${l.length>1?`${i+1} of ${l.length}: `:''}${IMN[k]}</b>${t&&t!==k&&IMT.has(k)?`<br>Your ${t==='csv'?'spreadsheet':'Toggl'} time is already in, so ${k==='anki'?'skip this one if it covers your Anki time':'the time box starts unticked'}.`:''}`;
    $('obRetB').textContent=i<l.length-1?'Next: '+IMN[l[i+1]]:'Done';setGo('impDet');imSteam(k==='steam');$('impSec').scrollIntoView({block:'start'})};
  imNext=()=>{if(++i<l.length)go();else closeSettings()};
  $('impSec').classList.add('one');$('obRet').hidden=false;sh.el.hidden=true;go();
  const m=new MutationObserver(()=>{if(!$('settings').hidden)return;m.disconnect();imNext=imAt=null;$('obRet').hidden=true;$('impSec').classList.remove('one');
    if($('stmBox').parentElement===$('imStm')){imSteam(false);document.querySelector('.srcs button').click()}
    if(document.body.contains(sh.el)){sh.el.hidden=false;back()}});m.observe($('settings'),{attributes:true,attributeFilter:['hidden']})}
$('obRetB').onclick=()=>imNext?imNext():closeSettings();
// The menu on its own, from Class setup. at: back from Steam's sign-in (imBack).
function imOpen(at){const pick=new Set(),sh=lsheet('<div id="imBox"></div>',e=>{const b=e.target.closest('[data-im],#imGo');if(!b)return;if(b.id==='imGo')imRun(sh,pick,()=>sh.close());else{imTap(b,pick);sh.el.querySelector('#imGo').disabled=!pick.size}});
  sh.el.querySelector('#imBox').innerHTML=`<h3>What do you want to bring in?<button class="x" data-close aria-label="Close">×</button></h3>${imMenu(pick)}<div class="obnav"><button type="button" class="prim" id="imGo" disabled>Next</button></div>`;
  if(at)imRun(sh,pick,()=>sh.close(),at)}

// ----- class setup -----
const csSigned=()=>everSigned()&&!!ls.get(K.sid);
const csShOn=()=>!!(st.shc||{}).on;
const csLeft=()=>csSigned()?cloudOk()&&!csShOn()?1:0:1;
// What's typed in the name box, kept while the screen draws itself again, and the line under the switches.
let csNm=null,csSt='',csBusy=false;
const csHtml=()=>csSigned()?csShare()
  :'<p class="small csp">Sign in with Google to share your progress with me and join the class leaderboard.</p><button type="button" class="cssign" data-css>Sign in with Google</button>';
// During first-run setup, someone who just chose Use without signing in isn't asked to sign in again, so this step is left out. It waits in the line on Today.
const csStep=()=>csSigned()?cloudOk():everSigned();
// Sharing with Jeff and the leaderboard: the switches from Settings > Sharing (share.js, board.js), on this screen.
function csShare(){if(!cloudOk())return'';const c=st.shc||{},on=!!c.on,nm=csNm??(c.n||(st.dc&&st.dc.n)||''),dis=csBusy?' disabled':'';
  return`<h4 class="csh">Share with me</h4>
    <label class="obh" for="csN" style="margin-top:6px">Your name</label><input id="csN" data-nofocus autocomplete="name" maxlength="24" placeholder="First name" value="${esc(nm)}"${dis}>
    <label class="chkrow"><input type="checkbox" data-csh="j"${on?' checked':''}${dis}><span>Share my progress<small class="mute">I'll see your stats and your whole log.</small></span></label>
    <label class="chkrow${on?'':' csdim'}"><input type="checkbox" data-csh="l"${on&&c.lb?' checked':''}${on?dis:' disabled'}><span>Join the class leaderboard<small class="mute">${on?'Other students see your name, days studied, time and streak.':'You need to share your progress first.'}</small></span></label>
    <p class="small csp" role="status">${esc(csSt)}</p>`}
// A switch was tapped. It goes through the same code as Settings, which reads the name from the box there.
async function csShDo(k,on,draw){if(csBusy)return;const nm=(csNm??$('csN')?.value??'').trim().slice(0,24);if(on&&!nm){csSt='Type your name first.';draw();$('csN')&&$('csN').focus();return}
  csBusy=true;csSt=on?'Just a second…':'Turning it off…';draw();
  try{if(!tokenOk())await requestToken(false);if(nm)$('pshName').value=nm;
    if(k==='j'){if(on){await pshTo();lbAt=0;lbLoad(true);csPut({s:1})}else await pshStop()}
    else{const c=st.shc||{},was=c.lb;c.lb=on?1:0;st.shc=c;save();try{await cardWrite(true)}catch(e){c.lb=was;st.shc=c;save();throw e}lbAt=0;await lbLoad(true).catch(()=>{})}
    csSt=k==='j'?on?'Thanks! Shared.':'Stopped sharing. Your summary was deleted.':on?lbData&&lbData.wait?"You're on the list. It shows up on Stats once I approve you.":lbOnNow===false?"You're on the list. It shows up on Stats once I turn it on.":"You're on it. It's on Stats.":"You're off the leaderboard."}
  catch(e){csSt=pshErr(e)}
  csBusy=false;pshDraw();draw()}
// The name was changed after sharing was on: it's sent on, as in Settings.
async function csName(i){csNm=i.value;const v=i.value.trim().slice(0,24),c=st.shc||{};if(!c.on||!v||v===c.n)return;c.n=v;st.shc=c;save();pshDraw();try{await cardWrite(true);if(c.lb){lbAt=0;lbLoad(true)}}catch(e){}}
// Typing in the name box, for the sheet this screen is on.
function csWire(el){el.addEventListener('input',e=>{if(e.target.id==='csN')csNm=e.target.value});el.addEventListener('change',e=>{if(e.target.id==='csN')csName(e.target)});csSt='';csNm=null}
// Taps on the screen above. True if it was one of its own.
function csTap(e,draw){const b=e.target.closest('[data-css],[data-csh]');if(!b)return false;
  if(b.dataset.csh)setTimeout(()=>csShDo(b.dataset.csh,b.checked,draw),0);
  else csSign(b,draw);return true}
async function csSign(b,draw){b.disabled=true;try{await requestToken(true);$('welcome').hidden=true;await sync();await clLoad(true)}catch(e){signErr(e)}draw()}
// The same screen on its own, from Today or from the bottom of Settings.
function csOpen(){if(!$('settings').hidden)closeSettings();
  const sh=lsheet('<div id="csBox"></div>',(e,close)=>{if(e.target.closest('[data-csim]')){close();return imOpen()}csTap(e,draw)},()=>{csUp=null;csOfferDraw()});
  function draw(){const el=sh.el.querySelector('#csBox');if(el)el.innerHTML=`<h3>Class setup<button class="x" data-close aria-label="Close">×</button></h3>${csHtml()}<p class="small" style="margin:14px 0 0"><button type="button" class="linkbtn" data-csim>Bring in from another app</button></p>`}
  csWire(sh.el);csUp={draw};clLoad(true);draw()}
// The end of the first tour for anyone who isn't his student: the good luck line and the Discord, once.
function dcjEnd(){lsheet(`<h3>You're all set. Good luck!<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0 0 14px">If you want to study with other people, you can join my Discord through Patreon.</p>
  <div class="obnav"><button type="button" class="obskip" data-close>No thanks</button><a class="btnlink prim" href="${DCJ}" target="_blank" rel="noopener" data-dcj>Join the Discord</a></div>`,(e,close)=>{if(e.target.closest('[data-dcj]'))setTimeout(close,0)})}
// The line on Today, one line at a time: the tour's offer goes first.
function csOfferDraw(){const o=$('csOff');if(!o)return;const s=csGet();let on=false;try{on=!!s.s&&!s.x&&$('tourOff').hidden&&!csUp&&csLeft()>0}catch(e){}o.hidden=!on}
$('csOffGo').onclick=()=>csOpen();$('csOffX').onclick=()=>{csPut({x:1});banner('Class setup is at the bottom of Settings if you need it.')};$('csGo').onclick=()=>csOpen();
