// ---------- Import menu and class setup ----------
// The import menu: tick every app you used, then go through them one at a time in Settings > Import, each on its own with a bar to go on to the next.
// First-run setup shows it to anyone who can read kana, and Class setup has a button for it.
// Class setup is for Jeff's own students. Setup asks "Are you an ATLJapanese or PDXJapanese student?" After a Yes, one screen has the class folders in
// Google Drive, to open once so Drive knows them, and the switches to share with Jeff and join the leaderboard (the same as Settings > Sharing, both off
// until they're ticked). Every part can be skipped. The words on that screen are Jeff's own, so "I" and "me" are Jeff.
// What's left stays one tap away: a line on Today until it's done or hidden, and Class setup at the bottom of Settings for good.
// A wrong Yes gives nothing away: the folders are locked by their sharing in Google Drive, not here.
// The folders are the class library and the ones Jeff adds in Settings > Your class. They come from Tsumiage's Worker, so no link is in this code.
// The Discord has one place for each person: a row here for his students, and the end of the tour for everyone else (dcjEnd). Never a reminder.
// What's done is kept in one small object that syncs (DEV cls in sync.js): s student, x line hidden, d Join the Discord pressed, f:<id> a folder opened, and when each app was brought in, by its key below.
const CSK=STORE+'-cls',csGet=()=>{try{return JSON.parse(localStorage.getItem(CSK))||{}}catch(e){return{}}};
// Where Join the Discord goes. The Discord is private, and people get in through Jeff's Patreon. His students are on it already, so theirs opens the page
// where Patreon connects Discord (its steps are named in the row: check them if Patreon changes that page). Everyone else gets his membership page.
const DCJ={stu:'https://www.patreon.com/settings/apps',all:'https://www.patreon.com/cw/atljapanese/membership'};
let csUp=null; // {draw} of the screen that's open. The folders draw it again when they come in (clLoad).
function csPut(o){try{localStorage.setItem(CSK,JSON.stringify(Object.assign(csGet(),o)))}catch(e){}csOfferDraw()}

// ----- the import menu -----
// In the order they're gone through: whole time logs first, so the apps after them know the time is already in, then flashcards, then titles.
const IMA=[['csv','Spreadsheet','Your time'],['toggl','Toggl','Your time'],['jiten','Jiten','Cards, reviews and time'],['jpdb','JPDB','Cards, reviews and time'],['anki','Anki','Review time'],['wk','WaniKani','Word and kanji counts'],
  ['nat','Natively','Titles and time'],['anilist','AniList','Titles'],['mal','MyAnimeList','Titles'],['gr','Goodreads','Titles'],['ttsu','ttsu','Reading time and speed'],['mokuro','mokuro','Reading time and speed']],IMN=Object.fromEntries(IMA.map(x=>[x[0],x[1]]));
// How the menu shows them: what his students use most comes first.
const IMO=['jiten','jpdb','anki','wk','nat','anilist','mal','gr','csv','toggl','ttsu','mokuro'],IMT=new Set(['jiten','jpdb','anki','nat','ttsu','mokuro']);
// Something came in from an app (called where each import ends).
function csDone(k){csPut({[k]:Date.now()})}
// A whole time log came in, so the time in the other apps is most likely in it already: their time boxes start unticked.
const imTimed=()=>{const s=csGet();return s.csv?'csv':s.toggl?'toggl':''};
// Cards or counts came in from an app that knows them, so nobody is asked how many words they know.
const imCounted=()=>{const s=csGet();return!!(s.jiten||s.jpdb||s.wk)};
const imMenu=pick=>{const s=csGet();return`<div class="imgrid">${IMO.map(k=>{const x=IMA.find(a=>a[0]===k);return`<button type="button" data-im="${k}" aria-pressed="${pick.has(k)}"><b>${x[1]}</b><small>${s[k]?'Already in':x[2]}</small></button>`}).join('')}</div>`};
function imTap(b,pick){const k=b.dataset.im;pick.has(k)?pick.delete(k):pick.add(k);b.setAttribute('aria-pressed',pick.has(k))}
// Goes through the ticked apps over a hidden sheet, one app's steps at a time. The sheet comes back at the end, or when Settings is closed.
let imNext=null;
function imRun(sh,pick,back){const l=IMA.map(x=>x[0]).filter(k=>pick.has(k));let i=0;if(!l.length)return back();
  const go=()=>{const k=l[i],b=document.querySelector(`.srcs [data-src="${k}"]`),t=imTimed();if(b)b.click();
    $('obRetT').innerHTML=`<b>${l.length>1?`${i+1} of ${l.length}: `:''}${IMN[k]}</b>${t&&t!==k&&IMT.has(k)?`<br>Your ${t==='csv'?'spreadsheet':'Toggl'} time is already in, so ${k==='anki'?'skip this one if it covers your Anki time':'the time box starts unticked'}.`:''}`;
    $('obRetB').textContent=i<l.length-1?'Next: '+IMN[l[i+1]]:'Done';setGo('impDet');$('impSec').scrollIntoView({block:'start'})};
  imNext=()=>{if(++i<l.length)go();else closeSettings()};
  $('impSec').classList.add('one');$('obRet').hidden=false;sh.el.hidden=true;go();
  const m=new MutationObserver(()=>{if(!$('settings').hidden)return;m.disconnect();imNext=null;$('obRet').hidden=true;$('impSec').classList.remove('one');if(document.body.contains(sh.el)){sh.el.hidden=false;back()}});m.observe($('settings'),{attributes:true,attributeFilter:['hidden']})}
$('obRetB').onclick=()=>imNext?imNext():closeSettings();
// The menu on its own, from Class setup.
function imOpen(){const pick=new Set(),sh=lsheet('<div id="imBox"></div>',e=>{const b=e.target.closest('[data-im],#imGo');if(!b)return;if(b.id==='imGo')imRun(sh,pick,()=>sh.close());else{imTap(b,pick);sh.el.querySelector('#imGo').disabled=!pick.size}});
  sh.el.querySelector('#imBox').innerHTML=`<h3>What do you want to bring in?<button class="x" data-close aria-label="Close">×</button></h3>${imMenu(pick)}<div class="obnav"><button type="button" class="prim" id="imGo" disabled>Next</button></div>`}

// ----- class setup -----
const csFolders=()=>{const l=clGet(),f=cfGet().filter(x=>!l||x.id!==l.id);return[...(l?[{id:l.id,name:'Class library',lib:1}]:[]),...f]};
const csSigned=()=>everSigned()&&!!ls.get(K.sid);
// Signed in, asked, and Jeff has no folders set: that part isn't shown.
const csNoF=()=>csSigned()&&!clBusy&&!clErr&&!!clAt&&!csFolders().length;
const csShOn=()=>!!(st.shc||{}).on;
const csLeft=()=>{const s=csGet();return csSigned()?csFolders().filter(f=>!s['f:'+f.id]).length+(cloudOk()&&!csShOn()?1:0):1};
const csAny=()=>{const s=csGet();return csShOn()||!!s.d||csFolders().some(f=>s['f:'+f.id])};
// What's typed in the name box, kept while the screen draws itself again, and the line under the switches.
let csNm=null,csSt='',csBusy=false;
const csDisc=()=>`<ul class="cslist"><li><div><b>Join the Discord</b><small class="mute">On Patreon, press Discord, Connect, then Join server. Skip this if you're already in it.</small></div>${csGet().d?'<span class="csok" role="img" aria-label="Done">✓</span>':''}<a class="btnlink" href="${DCJ.stu}" target="_blank" rel="noopener" data-csd>Open</a></li></ul>`;
function csHtml(){const s=csGet(),F=csFolders();
  if(!csSigned())return csDisc()+'<p class="small csp">Sign in with Google to open the class folders and share your progress with me.</p><button type="button" class="cssign" data-css>Sign in with Google</button>';
  return csDisc()+(csNoF()?'':'<h4 class="csh">Class folders</h4>'
      +(!F.length?`<p class="mute small csp">${clErr&&!clBusy?"The folders didn't load. Check your connection and try again.":'Looking for the class folders…'}</p>`
      :`<p class="mute small csp">Open each one once. If Google says you need access, press Request access and I'll add you.</p><ul class="cslist">${F.map(f=>`<li><div><b>${esc(f.name)}</b>${f.lib?'<small class="mute">Books and manga</small>':''}</div>${s['f:'+f.id]?'<span class="csok" role="img" aria-label="Done">✓</span>':''}<a class="btnlink" href="https://drive.google.com/drive/folders/${esc(f.id)}" target="_blank" rel="noopener" data-csf="${esc(f.id)}">Open</a></li>`).join('')}</ul>`))
    +csShare()}
// Sharing with Jeff and the leaderboard: the switches from Settings > Sharing (share.js, board.js), on this screen.
function csShare(){if(!cloudOk())return'';const c=st.shc||{},on=!!c.on,nm=csNm??(c.n||(st.dc&&st.dc.n)||''),dis=csBusy?' disabled':'';
  return`<h4 class="csh">Share with me</h4>
    <label class="obh" for="csN" style="margin-top:6px">Your name</label><input id="csN" data-nofocus autocomplete="name" maxlength="24" placeholder="First name" value="${esc(nm)}"${dis}>
    <label class="chkrow"><input type="checkbox" data-csh="j"${on?' checked':''}${dis}><span>Share my progress<small class="mute">I'll see your stats and your whole log.</small></span></label>
    <label class="chkrow${on?'':' csdim'}"><input type="checkbox" data-csh="l"${on&&c.lb?' checked':''}${on?dis:' disabled'}><span>Join the class leaderboard<small class="mute">${on?'Other students see your name, days and minutes.':'You need to share your progress first.'}</small></span></label>
    <p class="small csp" role="status">${esc(csSt)}</p>`}
// A switch was tapped. It goes through the same code as Settings, which reads the name from the box there.
async function csShDo(k,on,draw){if(csBusy)return;const nm=(csNm??$('csN')?.value??'').trim().slice(0,24);if(on&&!nm){csSt='Type your name first.';draw();$('csN')&&$('csN').focus();return}
  csBusy=true;csSt=on?'Just a second…':'Turning it off…';draw();
  try{if(!tokenOk())await requestToken(false);if(nm)$('pshName').value=nm;
    if(k==='j'){if(on){await pshTo();lbAt=0;lbLoad(true);csPut({s:1})}else await pshStop()}
    else{const c=st.shc||{},was=c.lb;c.lb=on?1:0;st.shc=c;save();try{await cardWrite(true)}catch(e){c.lb=was;st.shc=c;save();throw e}lbAt=0;await lbLoad(true).catch(()=>{})}
    lbMine=null;csSt=k==='j'?on?'Thanks! Shared.':'Stopped sharing. Your summary was deleted.':on?lbData&&lbData.wait?"You're on the list. It shows up on Stats once I add you to the class.":lbOnNow===false?"You're on the list. It shows up on Stats once I turn it on.":"You're on it. It's on Stats.":"You're off the leaderboard."}
  catch(e){csSt=pshErr(e)}
  csBusy=false;pshDraw();draw()}
// The name was changed after sharing was on: it's sent on, as in Settings.
async function csName(i){csNm=i.value;const v=i.value.trim().slice(0,24),c=st.shc||{};if(!c.on||!v||v===c.n)return;c.n=v;st.shc=c;save();pshDraw();try{await cardWrite(true);if(c.lb){lbAt=0;lbLoad(true)}}catch(e){}}
// Typing in the name box, for the sheet this screen is on.
function csWire(el){el.addEventListener('input',e=>{if(e.target.id==='csN')csNm=e.target.value});el.addEventListener('change',e=>{if(e.target.id==='csN')csName(e.target)});csSt='';csNm=null}
// Taps on the screen above. True if it was one of its own.
function csTap(e,draw){const b=e.target.closest('[data-csf],[data-css],[data-csh],[data-csd]');if(!b)return false;
  if(b.dataset.csh)setTimeout(()=>csShDo(b.dataset.csh,b.checked,draw),0);
  else if('csd' in b.dataset){csPut({d:Date.now()});setTimeout(draw,0)}
  else if(b.dataset.csf){csPut({s:1,['f:'+b.dataset.csf]:Date.now()});setTimeout(draw,0)}
  else csSign(b,draw);return true}
async function csSign(b,draw){b.disabled=true;try{await requestToken(true);$('welcome').hidden=true;await sync();await clLoad(true)}catch(e){signErr(e)}draw()}
// The same screen on its own, from Today or from the bottom of Settings.
function csOpen(){if(!$('settings').hidden)closeSettings();
  const sh=lsheet('<div id="csBox"></div>',(e,close)=>{if(e.target.closest('[data-csim]')){close();return imOpen()}csTap(e,draw)},()=>{csUp=null;csOfferDraw()});
  function draw(){const el=sh.el.querySelector('#csBox');if(el)el.innerHTML=`<h3>Class setup<button class="x" data-close aria-label="Close">×</button></h3>${csHtml()}<p class="small" style="margin:14px 0 0"><button type="button" class="linkbtn" data-csim>Bring in from another app</button></p><div class="obnav"><button type="button" class="prim" data-close>Done</button></div>`}
  csWire(sh.el);csUp={draw};clLoad(true);draw()}
// The end of the first tour for anyone who isn't his student: the good luck line and the Discord, once.
function dcjEnd(){lsheet(`<h3>You're all set. Good luck!<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0 0 14px">If you want to study with other people, you can join my Discord through Patreon.</p>
  <div class="obnav"><button type="button" class="obskip" data-close>No thanks</button><a class="btnlink prim" href="${DCJ.all}" target="_blank" rel="noopener" data-dcj>Join the Discord</a></div>`,(e,close)=>{if(e.target.closest('[data-dcj]'))setTimeout(close,0)})}
// The line on Today, one line at a time: the tour's offer goes first.
function csOfferDraw(){const o=$('csOff');if(!o)return;const s=csGet();let on=false;try{on=!!s.s&&!s.x&&$('tourOff').hidden&&!csUp&&csLeft()>0}catch(e){}o.hidden=!on}
$('csOffGo').onclick=()=>csOpen();$('csOffX').onclick=()=>{csPut({x:1});banner('Class setup is at the bottom of Settings if you need it.')};$('csGo').onclick=()=>csOpen();
