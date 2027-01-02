// ---------- Steam games (Settings > Account and data > Steam games) ----------
// Someone connects Steam once and ticks the games they study with. Tsumiage's Steam helper (cloudflare/tsumiage-steam.js) checks
// every minute whether one is being played, also while the app is closed, and keeps the new minutes until the app collects them. A sync does that
// (stmIn), puts them on the person's own days as sessions from Steam, saves the sheet, and only then tells the helper they're in (stmGot).
// st.steam: {on, g: {Steam's id for the game: {n name, t title it counts toward, c 1 Listening or 2 Reading, a 1 when ticking it added the title}}}.
// lib in it: 1 once the games that were ticked before v625 and never played went from Now to My library (nlKeep in library.js).
// b in it: Steam's number for a game when it was first ticked. It stays after unticking or disconnecting, so past hours never take in time counted since.
// st.stp: past hours someone chose to add, {Steam's id for the game: {m minutes, n name, t title}}. One entry a game, so a game's can't be added twice.
// Until the helper has a Steam key, /ready says off and none of this shows.
// During first-run setup and the import menu, #stmBox shows in Settings > Import instead of its own fold (imSteam in classup.js).
const STEAM_URL='https://tsumiage-steam.jeffdsalazar-f71.workers.dev',STM=STORE+'-steam',STMS=STORE+'-steamgo',STM_GAP=70*60e3,STM_LOOK=60*60e3;
// #steam=http://... uses another helper, for testing on localhost only (see cloudBase).
const steamBase=()=>{const h=location.hostname==='localhost'&&(location.hash.match(/steam=([^&]+)/)||[])[1];return(h?decodeURIComponent(h):STEAM_URL).replace(/\/+$/,'')};
const stmCall=(path,opt)=>cloud(path,opt,steamBase());
const stmOf=()=>st.steam&&devIsObj(st.steam)?st.steam:{},stmOn=()=>!!stmOf().on,stmG=()=>stmOf().g||{};
const stmSt=()=>{try{return JSON.parse(localStorage.getItem(STM))||{}}catch(e){return{}}},stmKeep=o=>ls.set(STM,JSON.stringify(Object.assign(stmSt(),o)));
let stmHas=!!stmSt().r,stmAt=0,stmAck=[],stmBusy='',stmMsg='',stmList=null,stmAll=false,stmQ='',stmSaid=0;
// Games ticked since the fold was opened. They stay where they are in the list, settings and all, and move up with the other ticked ones the next time it opens.
const stmHere=new Set();
const stmSet=o=>{st.steam=Object.assign({on:0,g:{}},stmOf(),o)};
// Whether the helper is set up. The last answer is kept, so Settings opens the same way offline.
async function stmReady(){if(!navigator.onLine)return;try{const r=await fetch(steamBase()+'/ready');if(r.ok){stmHas=(await r.json()).on===true;stmKeep({r:stmHas?1:0});stmDraw()}}catch(e){}}

// ----- collecting time -----
// Asked at the start of a sync, so when the app opens and every two minutes while it's open. A change here that starts another sync right after doesn't ask again.
function stmAsk(){if(!stmHas||!stmOn()||Date.now()-stmAt<55e3)return null;stmAt=Date.now();return Promise.race([stmCall('/new'),new Promise((k,no)=>setTimeout(()=>no(new Error('slow')),8e3))]).catch(()=>null)}
// A session from Steam says which rows of the helper's it holds in its id: stm-<game>-<first row>-<last row>-<day>. Rows are numbered in order,
// -b at the end: the time of day is only known roughly. So a row that comes again (the app closed before the helper heard it was saved, or another device collected it too) is known and left out.
const stmId=s=>{const m=String(s[0]).match(/^stm-(\d+)-(\d+)-(\d+)-/);return m&&{a:m[1],f:+m[2],l:+m[3],b:/-b$/.test(s[0])}};
// Minutes two stretches of time have in common.
const stmBoth=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c))/60e3;
// Time for the same title from the timer, Game text or a reader, with a known start and end. Time typed in by hand is always kept as typed.
const stmOther=(s,t)=>s[9]===t&&s[2]&&s[8]&&s[6]!=='Steam'&&s[6]!=='By hand';
// Minutes counted while playing are right to a minute or two. Time that only showed in Steam's own number can have been up to an hour earlier.
const stmSlack=b=>b?STM_LOOK:2*60e3,stmOver=(z,s)=>Math.min(s[4],stmBoth(z[2]-stmSlack((stmId(z)||{}).b),z[8],s[2],s[8]));
// The helper knows how many minutes and when it saw them, so they go right before that moment. Past midnight they're split between the days.
function stmDays(at,m){const out=[];let e=at,left=m;while(left>0){const d=new Date(e);d.setHours(0,0,0,0);const n=Math.min(left,Math.max(1,Math.round((e-d)/60e3)));out.unshift({d:key(d),s:e-n*60e3,e,m:n});left-=n;e=+d-1}return out}
// Puts what the helper sent into the log. Time that the timer or Game text already counted for the same title is taken off, so nothing counts twice.
function stmIn(j){if(!j)return;stmAck=[];if(!j.on){if(stmOn()){stmSet({on:0,g:{}});stmList=null;stmDraw();return true}return}
  // Settings is only drawn again when there's something new to say, so a list someone has open there stays open.
  if(!!j.hid!==!!stmSt().hid){stmKeep({hid:j.hid?1:0});stmDraw()}
  // The timer or Game text is on that game right now: its minutes wait on the helper until that's saved.
  const g=stmG(),busy=[st.timer&&(st.timer.t||st.timer.n),gm&&gm.lg&&gm.lg.link].filter(Boolean),by=new Map(),got=[];
  for(const r of j.rows||[]){const a=String(r[1]);if(!g[a]||busy.includes(g[a].t||g[a].n))continue;if(!by.has(a))by.set(a,[]);by.get(a).push(r)}
  for(const [a,rows] of by){const e=g[a],x=e.t&&st.bc.find(b=>b.t===e.t&&!b.st),link=x?x.t:'',s3=s=>s[3]===(e.c===1?1:2)&&(s[9]||'')===link,had=Math.max(0,...(st.ss||[]).map(s=>{const i=stmId(s);return i&&i.a===a?i.l:0})),segs=[];
    for(const [id,,at,m,ex] of rows){stmAck.push(id);if(id<=had||!(m>0))continue;
      for(const p of stmDays(at,Math.round(m))){const q=segs[segs.length-1];p.b=!ex;if(q&&q.d===p.d&&q.b===p.b&&p.s-q.e<=STM_GAP){q.s=Math.min(q.s,p.s);q.e=Math.max(q.e,p.e);q.m+=p.m;q.l=id}else segs.push(Object.assign(p,{f:id,l:id}))}}
    for(const p of segs){const dup=link?(st.ss||[]).filter(s=>stmOther(s,link)).reduce((n,s)=>n+Math.min(s[4],stmBoth(p.s-stmSlack(p.b),p.e,s[2],s[8])),0):0,m=p.m-Math.round(Math.min(p.m,dup));if(m<1)continue;
      // One sitting stays one line in History: it goes on the last Steam session for this game when that ended a little before.
      let last=(st.ss||[]).filter(s=>{const i=stmId(s);return i&&i.a===a&&s[1]===p.d}).sort((x,y)=>stmId(x).l-stmId(y).l).pop();
      if(last&&!(stmId(last).b===p.b&&s3(last)&&p.s-last[8]<=STM_GAP&&p.e>=last[2]))last=null;const id=`stm-${a}-${last?stmId(last).f:p.f}-${p.l}-${p.d.replace(/-/g,'')}${p.b?'-b':''}`;
      if(last)last[0]=id;ssLog(e.c===1?1:2,m,{d:p.d,t:link||e.t||e.n,src:'Steam',link,id,start:p.s,end:p.e});got.push([e.c===1?1:2,link||e.n,m])}}
  if(got.length){const sum=got.reduce((n,x)=>n+x[2],0),one=k=>got.every(x=>x[k]===got[0][k]);
    // Said once each time the app is opened or come back to. The few minutes at a time that come in beside the game only show in the day's total.
    if(sum>=5&&document.visibilityState==='visible'&&one(0)&&stmSaid!==upBack){stmSaid=upBack;savedNote({m:sum,cat:got[0][0],to:one(1)?got[0][1]:'',from:one(1)?'':'Steam',more:one(1)?'Counted by Steam.':''})}}
  return got.length>0}
// The sheet has them now, so the helper can delete them.
function stmGot(){const ids=stmAck;stmAck=[];if(ids.length)stmCall('/got',{method:'POST',body:JSON.stringify({ids})}).catch(()=>{})}
// The timer was saved for a game after Steam's time for it was already in: that much comes off the Steam session.
function stmTrim(t){if(!t[9]||!stmOther(t,t[9]))return;let left=t[4];for(const z of (st.ss||[]).filter(z=>z[6]==='Steam'&&z[9]===t[9]&&z[2]&&z[8])){const k=Math.round(Math.min(z[4],left,stmOver(z,t)));if(k<1)continue;left-=k;ssEdit(z[0],k>=z[4]?{del:1}:{m:z[4]-k})}}
// After a sync brought two devices' sessions together. sets: each side's sessions, and what both had before. Two devices that collected the same rows
// keep one session for them, and Steam time that meets the timer's for the first time gives up the shared part. Pairs that were together before are done.
function stmMeet(sets){const A=(st.ss||[]).filter(s=>s[6]==='Steam');if(!A.length)return;
  for(const x of A){const i=stmId(x);if(i&&A.some(y=>{const k=y!==x&&y[1]===x[1]&&stmId(y);return k&&k.a===i.a&&k.f<=i.f&&k.l>=i.l&&st.ss.includes(y)}))ssEdit(x[0],{del:1})}
  const ids=sets.map(a=>new Set((a||[]).map(s=>s[0]))),met=(a,b)=>ids.some(q=>q.has(a)&&q.has(b));
  for(const z of A)for(const t of st.ss.filter(s=>stmOther(s,z[9]))){if(!z[9]||!st.ss.includes(z)||met(z[0],t[0]))continue;const k=Math.round(Math.min(z[4],stmOver(z,t)));if(k>=1)ssEdit(z[0],k>=z[4]?{del:1}:{m:z[4]-k})}}

// ----- past hours -----
// Steam's number from before the tick has no dates, so it goes where the app keeps time without a day: all-time hours and Hours badges (preOf in main.js),
// and the time shown on its title. Days, streaks, averages, charts, goals and the leaderboard only go by days, so they don't change.
const stmP=()=>st.stp||{},stmPastMin=t=>t?Object.values(stmP()).reduce((n,p)=>n+(p&&p.t===t?+p.m||0:0),0):0;
const stmPSet=(a,p)=>{const o=Object.assign({},stmP());if(p)o[a]=p;else delete o[a];st.stp=o;refresh()};
const stmBase=j=>{const b=Object.assign({},stmOf().b);let ch=false;for(const [a,m] of Object.entries(j.base||{}))if(b[a]==null){b[a]=+m||0;ch=true}if(ch)stmSet({b});return ch};
// What can still be added for a game: Steam's number at the tick, less what's already on the title from the timer, by hand or an import.
function stmPastOf(a,e){const base=+(stmOf().b||{})[a]||0,t=e.t,x=t&&(st.bc.find(b=>b.t===t)||{min:Math.max(0,...st.finished.filter(f=>f[2]===t).map(f=>+(f[3]||{}).min||0))}),
  live=t?(st.ss||[]).filter(s=>s[6]==='Steam'&&s[9]===t).reduce((n,s)=>n+s[4],0):0,had=Math.min(base,Math.max(0,(+(x&&x.min)||0)-live));return{base,had,m:base-had}}
const stmHrs=m=>String(Math.round(m/6)/10);
function stmPastRow(a,name,e){const p=stmP()[a],q=e&&!p?stmPastOf(a,e):null;if(!p&&!(q&&q.base))return'';
  if(!p&&!q.m)return`<p class="mute small stmpn">All ${stmHr(q.base)} from before you ticked it is already in your log.</p>`;
  const say_=p?'In your all-time hours':`${stmHr(q.m)} from before you ticked it${q.had?`, without the ${stmHr(q.had)} already in your log`:''}. Goes into your all-time hours, not on any day.${+st.pre?` Your rough total of ${Math.round(st.pre).toLocaleString()} hours may already include it.`:''}`;
  return`<div class="stmpr"><label class="chkrow stmp"><input type="checkbox" data-stmp="${a}"${p?' checked':''}><span>${name?esc(name):p?'Past hours':'Add past hours'}<small class="mute">${say_}</small></span></label>${p?`<span class="stmh"><input data-stmh="${a}" inputmode="decimal" autocomplete="off" aria-label="Past hours in ${esc(p.n)}" value="${stmHrs(p.m)}"> hr</span>`:''}</div>`}
// Past hours of games that aren't ticked any more can still be changed or taken out.
function stmPastList(){const g=stmHas&&stmOn()?stmG():{},L=Object.entries(stmP()).filter(([a])=>!g[a]);return L.length?`<h4 class="ssub" style="margin-top:18px">Past hours</h4>${L.map(([a,p])=>`<div class="stmg">${stmPastRow(a,p.n,null)}</div>`).join('')}`:''}
function stmPastDo(a,on){const e=stmG()[a],p=stmP()[a];
  if(on&&e&&!p){const q=stmPastOf(a,e);if(q.m)stmPSet(a,{m:q.m,n:e.n,t:e.t||''})}
  else if(!on&&p){stmPSet(a,null);stmMsg=`Took ${stmHr(p.m)} back out of your all-time hours.`}stmDraw();stmFocus(`[data-stmp="${a}"]`)}
function stmPastSet(a,v){const p=stmP()[a];if(!p)return;const h=parseFloat(String(v).replace(/,/g,''));if(h===0){stmPastDo(a,false);return}
  if(h>0&&h<=1e5&&stmHrs(p.m)!==stmHrs(h*60))stmPSet(a,Object.assign({},p,{m:Math.max(1,Math.round(h*60))}));stmDraw()}
const stmFocus=q=>{const b=$('stmBox').querySelector(q);if(b)b.focus({preventScroll:true})};

// ----- connecting -----
// Steam's own sign-in page opens in place of the app and comes back to it, so no password is ever typed here. The code in the address (s) ties
// the answer to this browser and this try, and the helper has Steam confirm it before it's believed.
const STM_GO='Opening Steam…',stmShow=()=>{if(!imAt)setGo('sfSteam')};
async function stmGo(){if(!live()){connect(false);return}stmBusy=STM_GO;stmMsg='';stmDraw();const s=sgB64(crypto.getRandomValues(new Uint8Array(18)));ls.set(STMS,JSON.stringify({s,at:Date.now()}));
  for(let i=0;i<40&&syncing;i++)await new Promise(k=>setTimeout(k,150));
  imLeave();const o=location.origin,any='http://specs.openid.net/auth/2.0/identifier_select';
  stmLeave('https://steamcommunity.com/openid/login?'+new URLSearchParams({'openid.ns':'http://specs.openid.net/auth/2.0','openid.mode':'checkid_setup','openid.return_to':`${o}/?steam=${s}`,'openid.realm':o,'openid.identity':any,'openid.claimed_id':any}))}
let stmLeave=u=>{location.href=u};
// Back from Steam's page with the browser's Back, and the app is still as it was left: the button works again.
addEventListener('pageshow',e=>{if(e.persisted&&stmBusy===STM_GO){stmBusy='';ls.del(IMG);stmDraw()}});
// Back from Steam. The address is cleaned right away, so a reload or a shared link doesn't carry the answer.
async function stmBack(){let q=null;try{q=new URLSearchParams(location.search)}catch(e){}if(!q||!q.has('steam'))return;const s=q.get('steam');let w=null;try{w=JSON.parse(ls.get(STMS))}catch(e){}ls.del(STMS);
  try{history.replaceState(history.state,'',location.pathname+location.hash)}catch(e){}
  if(!everSigned()||!w||w.s!==s||Date.now()-w.at>20*60e3)return;stmHas=true;const p={};for(const [k,v] of q)if(k.startsWith('openid.'))p[k]=v;
  if(p['openid.mode']!=='id_res'){stmShow();stmMsg='Steam wasn\'t connected.';stmDraw();return}
  stmBusy='Connecting…';stmShow();stmDraw();
  try{await stmCall('/link',{method:'POST',body:JSON.stringify({p,s})});stmSet({on:1});save();stmBusy='';stmLoad()}
  catch(e){stmBusy='';stmMsg=e&&e.auth?'Your Google sign-in expired. Reconnect to Google, then connect Steam again.':/^403/.test(e&&e.message)?'Steam didn\'t confirm that sign-in. Try again.':'Couldn\'t connect Steam. Try again in a moment.';stmDraw()}}
async function stmOff(){if(!confirm('Disconnect Steam?\n\nNew time in your games stops counting, and Tsumiage deletes your Steam ID and the games you ticked. Time already in your log stays.'))return;
  stmBusy='Disconnecting…';stmDraw();try{await stmCall('/link',{method:'DELETE'});stmSet({on:0,g:{}});save();stmList=null;stmMsg='Steam is disconnected.'}catch(e){stmMsg='Couldn\'t disconnect. Check your connection and try again.'}stmBusy='';stmDraw()}

// ----- Settings -----
// Which games have Japanese, by Steam's id: 2 with Japanese voices, 1 without, 0 Steam doesn't list it, -1 Steam gives no languages for the game. Nothing here for one not asked yet.
// The helper takes 300 at a time, and they go in the list's order, so the latest played are asked first.
const stmJa=new Map(),STM_JA=5e3;
async function stmJaGet(ids){for(let i=0;i<ids.length;i+=300){const j=await stmCall('/ja',{method:'POST',body:JSON.stringify({apps:ids.slice(i,i+300)})});const vo=new Set(j.vo||[]);for(const [a,v] of Object.entries(j.ja||{}))stmJa.set(+a,vo.has(+a)?2:v)}}
// What a game starts as when it's ticked: Listening with Japanese voices, Reading without, or when Steam hasn't said. It can be switched right there.
const stmStart=a=>stmJa.get(+a)===2?1:2;
// The games, straight from Steam each time the fold opens.
let stmLoading=false;
async function stmLoad(){if(stmLoading||!stmOn())return;stmLoading=true;stmMsg='';stmDraw();
  try{const j=await stmCall('/games');if(!j.on){stmSet({on:0,g:{}});save();stmList=null}
    else{stmKeep({hid:j.hid?1:0});if(stmBase(j))save();
      // The helper has the last word on what's ticked, for example after a tick that got there but whose answer didn't come back.
      // One that isn't known here yet has its languages asked first, for what it starts as.
      const miss=(j.apps||[]).filter(a=>!stmG()[a]&&!stmJa.has(a));if(miss.length)await Promise.race([stmJaGet(miss).catch(()=>{}),new Promise(k=>setTimeout(k,STM_JA))]);
      const g=stmG(),n={};for(const a of j.apps||[]){const x=(j.games||[]).find(y=>y[0]===a);n[a]=g[a]||{n:x?x[1]:'Steam game '+a,t:stmTitle(x?x[1]:''),c:stmStart(a)}}if(JSON.stringify(n)!==JSON.stringify(g)){stmSet({g:n});save()}
      // The list waits a few seconds for the languages, so it doesn't change order under someone's finger. What comes later, or while a list
      // is already showing, is used the next time it opens. Without any answer it's the plain list, latest played first.
      const ids=(j.games||[]).map(x=>x[0]).filter(a=>!stmJa.has(a)),ask=ids.length&&stmJaGet(ids).catch(()=>{});
      if(ask&&!(stmList&&stmList.games.length))await Promise.race([ask,new Promise(k=>setTimeout(k,STM_JA))]);
      if(stmOn()){j.ja=new Map(stmJa);stmList=j}}}
  catch(e){stmMsg=e&&e.auth?'Your Google sign-in expired. Reconnect to Google to see your games.':/ day$/.test(e&&e.message)?'That\'s a lot of changes for one day. Try again tomorrow.':'Couldn\'t reach Steam. Try again in a moment.'}
  stmLoading=false;stmDraw()}
const stmN=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s™®:：・!！\-–~～]/g,'');
// A title that's already in Titles under the same name.
const stmTitle=n=>{const x=n&&st.bc.find(b=>!b.st&&ttNames(b).some(t=>stmN(t)===stmN(n)));return x?x.t:''};
async function stmTick(a,on){const x=stmList&&stmList.games.find(y=>y[0]===a),g=Object.assign({},stmG()),e=g[a],name=x?x[1]:e?e.n:'';stmBusy=String(a);stmMsg='';stmDraw();
  if(on&&!e)stmHere.add(a);
  try{const j=await stmCall('/tick',{method:'POST',body:JSON.stringify({app:a,on:on?1:0})});stmBase(j);const G=Object.assign({},stmG());
    if(on){let t=stmTitle(name),n=0;if(!t&&!onList(name)){st.bc.unshift({t:name,y:'Game',v:0,r:0});t=name;n=1}G[a]=Object.assign({n:name,t,c:stmStart(a)},n?{a:1}:{})}
    // A title that ticking added goes again if it was never used.
    else{delete G[a];if(e&&e.a&&!stmP()[a]){const i=st.bc.findIndex(b=>b.t===e.t&&b.y==='Game'&&!b.min&&!b.r&&!b.st);if(i>=0)st.bc.splice(i,1)}}
    stmSet({g:G});refresh()}
  catch(e){const m=String(e&&e.message);stmMsg=/hidden/.test(m)?'':/many/.test(m)?'That\'s the most games you can tick. Untick one first.':e&&e.auth?'Your Google sign-in expired. Reconnect to Google first.':'Couldn\'t save that. Try again in a moment.';if(/hidden/.test(m)){stmKeep({hid:1});if(stmList)stmList.hid=true}}
  stmBusy='';stmDraw();stmFocus(`[data-stm="${a}"]`)}
const stmHr=m=>m<1?'Not played yet':m<60?m+' min':(m<600?Math.round(m/6)/10:Math.round(m/60)).toLocaleString()+' hr';
// A game's cover from Steam's own pictures, by its number: the tall one of Steam's library, or with wide the one from the store page, which every game has.
// Steam's own answer (stmArtGet, through the helper) has the address. Without it, older games have theirs at one that follows from the number.
const stmApp=t=>+(Object.entries(stmG()).find(([,g])=>g&&g.t===t)||Object.entries(stmP()).find(([,p])=>p&&p.t===t)||[0])[0]||0,stmArt=new Map();
async function stmArtGet(ts){const ids=[...new Set(ts.map(stmApp))].filter(a=>a&&!stmArt.has(a));
  for(let i=0;i<ids.length;i+=50)try{const l=ids.slice(i,i+50),j=await Promise.race([stmCall('/art',{method:'POST',body:JSON.stringify({apps:l})}),new Promise((k,no)=>setTimeout(()=>no(new Error('slow')),8e3))]);if(j&&j.art)l.forEach(a=>stmArt.set(a,j.art[a]||['','']))}catch(e){return}}
async function stmCover(t,wide){const a=stmApp(t);if(!a)return'';const k=wide?1:0,u=(stmArt.get(a)||[])[k],f=wide?'header':'library_600x900';
  for(const x of [u,`https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${a}/${f}.jpg`,`https://cdn.cloudflare.steamstatic.com/steam/apps/${a}/${f}.jpg`])if(x&&await imgOK(x))return x;return''}
// Play on a Steam game's card in Titles, where books and manga have Read. Steam's own link starts the game, or offers to install it. Only on a computer:
// an iPad can call itself a Mac and an Android tablet a Linux computer, so touch counts too. Functions, since Titles is drawn while the app starts.
function stmPc(){const u=navigator.userAgent,n=navigator.maxTouchPoints||0;return/Windows NT/.test(u)||/Macintosh/.test(u)&&n<2||/X11; Linux/.test(u)&&!(n>0&&matchMedia('(pointer: coarse)').matches)}
function stmPlayB(x){const a=KIND(x.y)==='game'&&stmPc()&&stmApp(x.t);return a?`<button type="button" class="prim" data-pl="${a}" aria-label="Play ${esc(x.t)} in Steam">Play</button>`:''}
// The browser hands the link to Steam and the app stays as it is. Steam counts the time, so no timer starts. The game goes to Now, as a book does with Read.
function stmPlay(t){const a=stmApp(t);if(!a)return;const l=document.createElement('a');l.href='steam://rungameid/'+a;l.hidden=true;document.body.append(l);l.click();l.remove();nlOpen(t)}
const stmJaOf=a=>{const v=stmList&&stmList.ja&&stmList.ja.get(+a);return v==null?-1:v};
function stmRow(a,name,m,e){const dis=stmBusy===String(a)?' disabled':'';return`<div class="stmg"><label class="chkrow"><input type="checkbox" data-stm="${a}"${!e===!!dis?' checked':''}${dis}><span>${esc(name)}${m==null?'':`<small class="mute">${stmHr(m)}${['',' · Japanese',' · Japanese voices'][stmJaOf(a)]||''}</small>`}</span></label>${e?`<div class="stmo">
    <div class="seg" role="group" aria-label="What ${esc(name)} counts as">${[2,1].map(c=>`<button type="button" data-stmc="${a}|${c}" aria-pressed="${(e.c===1?1:2)===c}">${SS_CAT[c]}</button>`).join('')}</div>
    <label class="srsl">Counts toward<select data-stmt="${a}">${nlTitles().map(b=>`<option value="${esc(b.t)}"${b.t===e.t?' selected':''}>${esc(b.t)}</option>`).join('')}<option value=""${st.bc.some(b=>b.t===e.t&&!b.st)?'':' selected'}>No specific title</option></select></label>${stmPastRow(a,'',e)}</div>`:''}</div>`}
function stmDraw(){const f=$('stmSet');if(!f)return;f.hidden=!(everSigned()&&(stmHas||Object.keys(stmP()).length));if(f.hidden)return;setVals();const box=$('stmBox'),S=stmSt(),say_=`<p class="small" role="status" style="margin:10px 0 0">${esc(stmMsg)}</p>`,word=/\D/.test(stmBusy)?stmBusy:'';
  if(document.activeElement&&document.activeElement.id==='stmFind')return; // someone is typing in Find
  if(!stmHas){box.innerHTML=stmPastList();return}
  if(!stmOn()){box.innerHTML=`<p class="small" style="margin:0 0 12px">Tick the Steam games you study with, and the time you play goes into your log by itself.</p>
    <div class="acctbtns"><button type="button" class="prim" id="stmGo"${word?' disabled':''}>${esc(word||'Connect Steam')}</button></div>${stmMsg?say_:''}
    <p class="mute small" style="margin:12px 0 0">You sign in on Steam's own page, so Tsumiage never sees your password. While you play a game you ticked, your time shows up in Tsumiage within a few minutes. Your Steam profile and game details have to be public.</p>${stmPastList()}`;return}
  const g=stmG(),L=stmList?stmList.games:[],hid=stmList?stmList.hid:!!S.hid,on=Object.keys(g).map(Number).filter(a=>!(stmHere.has(a)&&L.some(y=>y[0]===a))),mins_=a=>{const x=L.find(y=>y[0]===a);return x?x[2]:null},rest=L.filter(x=>!on.includes(x[0]));
  box.innerHTML=`<p class="small" style="margin:0">${stmList&&stmList.name?`Connected as <b>${esc(stmList.name)}</b>`:'Connected'}</p>
    ${hid?`<div class="stmhid small"><b>Steam is hiding your games.</b> In Steam's privacy settings, set My profile and Game details to Public, and untick the box that keeps your total playtime private.<div class="acctbtns" style="margin-top:10px"><a class="btnlink" href="https://steamcommunity.com/my/edit/settings" target="_blank" rel="noopener">Open Steam</a><button type="button" id="stmRe">Check again</button></div></div>`:''}
    <div id="stmOnL">${on.map(a=>stmRow(a,g[a].n,mins_(a),g[a])).join('')}</div>
    ${rest.length?`<h4 class="ssub" style="margin-top:18px">${on.length?'More games':'Tick the games that count'}</h4>${L.length>8?`<input id="stmFind" type="search" placeholder="Find a game" aria-label="Find a game" value="${esc(stmQ)}">`:''}<div id="stmRest"></div>`:stmLoading?'<p class="mute small">Getting your games from Steam…</p>':''}
    ${stmPastList()}${stmMsg?say_:''}<p class="mute small" style="margin:14px 0 0">A free game shows up here after you've played it once. Time counts from when you tick a game. The whole time a game is open counts, and you can change a session under Stats &gt; History.</p>
    <button type="button" class="textbtn" id="stmOff"${word?' disabled':''}>${esc(word||'Disconnect Steam')}</button>`;stmRest()}
// The rest of the games: the ones with Japanese, then the ones Steam lists without it, then the ones it gives no languages for. The latest played first in
// each, eight in all until Find or Show all, and the ones just ticked. One plain list when nothing is known about any of them.
function stmRest(){const el=$('stmRest');if(!el)return;const g=stmG(),q=stmN(stmQ),all=stmList.games.filter(x=>(!g[x[0]]||stmHere.has(x[0]))&&(!q||stmN(x[1]).includes(q))),known=stmList.games.some(x=>stmJaOf(x[0])>=0),at=x=>known?[2,1,0,0][stmJaOf(x[0])+1]:0;
  all.sort((x,y)=>at(x)-at(y));const show=stmAll||q?all.slice(0,q?40:1e4):all.filter((x,i)=>i<8||stmHere.has(x[0]));
  el.innerHTML=show.map((x,i)=>(at(x)&&(!i||at(show[i-1])!==at(x))?`<h4 class="ssub stmh4">${at(x)===1?'No Japanese listed':'Languages unknown'}</h4>`:'')+stmRow(x[0],x[1],x[2],g[x[0]])).join('')+(!all.length?'<p class="mute small">No game matches.</p>':show.length<all.length&&!q?`<button type="button" class="textbtn stmmore" id="stmAllB">Show all ${all.length.toLocaleString()}</button>`:'')}
// The fold, or the import menu's Steam step, was opened.
function stmOpen(){stmQ='';stmAll=false;stmHere.clear();stmDraw();if(stmOn()&&!stmBusy)stmLoad()}
if($('sfSteam')){
  $('sfSteam').addEventListener('toggle',e=>{if(e.target!==$('sfSteam'))return;if($('sfSteam').open)stmOpen()});
  $('stmBox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='stmGo')stmGo();else if(b.id==='stmOff')stmOff();else if(b.id==='stmRe')stmLoad();else if(b.id==='stmAllB'){stmAll=true;stmRest()}
    else if(b.dataset.stmc){const [a,c]=b.dataset.stmc.split('|'),g=Object.assign({},stmG());if(!g[a])return;g[a]=Object.assign({},g[a],{c:+c});stmSet({g});save();stmDraw()}});
  $('stmBox').addEventListener('change',e=>{const t=e.target;if(t.dataset.stm)stmTick(+t.dataset.stm,t.checked);else if(t.dataset.stmp){stmMsg='';stmPastDo(t.dataset.stmp,t.checked)}else if(t.dataset.stmh){stmMsg='';stmPastSet(t.dataset.stmh,t.value)}else if(t.dataset.stmt){const a=t.dataset.stmt,g=Object.assign({},stmG());if(!g[a])return;g[a]=Object.assign({},g[a],{t:t.value});delete g[a].a;stmSet({g});const p=stmP()[a];if(p)stmPSet(a,Object.assign({},p,{t:t.value}));else save();stmDraw();stmFocus(`[data-stmt="${a}"]`)}});
  $('stmBox').addEventListener('input',e=>{if(e.target.id==='stmFind'){stmQ=e.target.value;stmRest()}})}
setTimeout(()=>{imBack();stmBack();stmReady().then(()=>{if(everSigned()&&stmHas&&stmOn()&&!stmAt&&!syncing)sync()})},0);
