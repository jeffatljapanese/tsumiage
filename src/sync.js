// ---------- Google sign-in and sync ----------
const CLIENT_ID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.file';
const K={tok:STORE+'-tok',sid:STORE+'-sid',acct:STORE+'-acct',base:STORE+'-base',local:STORE+'-local',last:STORE+'-last',rtab:STORE+'-rtab',stab:STORE+'-stab',rk:STORE+'-rk',pn:STORE+'-pn'};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const SHEETS='https://sheets.googleapis.com/v4/spreadsheets';
let tok=null,tc=null,tcWait=null,syncing=false,again=false,syncTimer=null,syncState='local',lastErr='';
try{const x=JSON.parse(ls.get(K.tok));if(x&&x.exp>Date.now()+60e3)tok=x}catch(e){}
const everSigned=()=>ls.get(K.acct)==='1';
const tokenOk=()=>tok&&tok.exp>Date.now()+30e3;

function loadGis(){return new Promise((res,rej)=>{if(window.google&&google.accounts&&google.accounts.oauth2)return res();
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>res();s.onerror=()=>rej(new Error('gis'));document.head.append(s)})}
function initTc(){if(tc||!(window.google&&google.accounts&&google.accounts.oauth2))return;
  tc=google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:SCOPE,
    callback:r=>{const w=tcWait;tcWait=null;if(r&&r.access_token){ls.del(K.rk);setTok(r.access_token,r.expires_in);w&&w.res()}else w&&w.rej(r)},
    error_callback:e=>{const w=tcWait;tcWait=null;w&&w.rej(e)}})}
loadGis().then(initTc).catch(()=>{});
// Keeps the hour of access Google gives, and renews it a few minutes before it runs out.
let tokLast=tok?tok.t:'',rkT=0;
function setTok(t,sec){tok={t,exp:Date.now()+((+sec||3600)-60)*1000};tokLast=t;ls.set(K.tok,JSON.stringify(tok));ls.set(K.acct,'1');rkFail=false;rkSoon();setTimeout(()=>{try{sdKick()}catch(e){}},1500)}
function rkSoon(){clearTimeout(rkT);if(tok&&rkHas())rkT=setTimeout(()=>{renew(true)},Math.max(5e3,tok.exp-Date.now()-5*60e3))}

// ---------- staying signed in ----------
// Google gives a page like this one an hour at a time. Tsumiage's sign-in helper (cloudflare/tsumiage-signin.js) can renew it: at sign-in it
// hands this device a renewal key, locked so only the helper can open it, and keeps no copy. The device sends the locked key back each hour,
// signed with a key of its own that the browser never gives out, so the locked key is no use on any other device.
// When the helper isn't set up or doesn't answer, everything works the older way: an hour, then Tap to reconnect.
const SIGN_URL='https://tsumiage-signin.jeffdsalazar-f71.workers.dev';
let signOn=false,signBad=0,rkP=null,rkFail=false,rkWait=0,rkOff=0;
const rkHas=()=>!!ls.get(K.rk);
// Signed in as far as anyone needs to know: there's a token, or one can be had without a tap.
const live=()=>tokenOk()||(rkHas()&&!rkFail);
function sgIdb(mode,f){return wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open('tsumiage-signin',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>no(r.error);
  r.onsuccess=()=>{const db=r.result,t=db.transaction('k',mode),q=f(t.objectStore('k'));t.oncomplete=()=>{db.close();ok(q&&q.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}}}))}
const sgB64=u=>{let s='';new Uint8Array(u).forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
// This device's own signing key. The browser keeps the private half and won't show it, not even to this page. Two tabs opening at once share the first one made.
let sgDev=null;
async function sgKey(make){if(sgDev)return sgDev;let v=await sgIdb('readonly',o=>o.get('dev'));
  if(!v&&make){const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']),n={k:kp.privateKey,p:sgB64(await crypto.subtle.exportKey('raw',kp.publicKey))};
    try{await sgIdb('readwrite',o=>o.add(n,'dev'))}catch(e){}v=await sgIdb('readonly',o=>o.get('dev'))}
  return v&&v.k&&v.p?(sgDev=v):null}
async function sgAsk(path,body){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),12e3);
  try{const r=await fetch(SIGN_URL+path,Object.assign({signal:ac.signal},body?{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'XmlHttpRequest'},body:JSON.stringify(body)}:{}));let j={};try{j=await r.json()}catch(e){}return{s:r.status,j:j||{}}}
  finally{clearTimeout(t)}}
// Asked when the app opens, so a tap on Sign in can open Google's window at once.
async function signReady(){if(signOn||!navigator.onLine)return;try{const r=await sgAsk('/ready');if(r.s===200&&r.j.on===true&&await sgKey(true))signOn=true}catch(e){}}
// A fresh hour without asking anyone. ahead: before the current one has run out. Answers true when there's a token to use.
function renew(ahead){try{const x=JSON.parse(ls.get(K.tok));if(x&&x.t&&x.t!==tokLast&&x.exp>Date.now()+6*60e3){tok=x;tokLast=x.t;rkFail=false;rkSoon()}}catch(e){} // another tab already did
  if(tok&&tok.exp>Date.now()+(ahead?6*60e3:30e3))return Promise.resolve(true);
  if(!everSigned()||!rkHas()||!navigator.onLine||Date.now()<rkWait)return Promise.resolve(tokenOk());
  return rkP||(rkP=renew1().catch(()=>{rkFail=true;return tokenOk()}).finally(()=>{rkP=null}))}
async function renew1(){const key=ls.get(K.rk),same=()=>ls.get(K.rk)===key,gone=()=>{if(same())ls.del(K.rk);return tokenOk()};
  let d=null;try{d=await sgKey()}catch(e){}if(!d)return gone();
  for(let i=0;i<3;i++){let r=null;const ts=Date.now()+rkOff;
    try{const sig=sgB64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},d.k,new TextEncoder().encode('tsumiage-renew|'+ts+'|'+key)));r=await sgAsk('/renew',{key,ts,sig})}catch(e){}
    if(!same())return tokenOk(); // signed out, or signed in again, while this was out
    if(r&&r.s===200&&r.j.t){if(r.j.key)ls.set(K.rk,r.j.key);setTok(r.j.t,r.j.expires_in);return true}
    if(r&&r.s===409&&r.j.now){rkOff=r.j.now-Date.now();continue}
    if(r&&r.s===401)return gone();
    if(r){rkFail=true;signBad=Date.now()+10*60e3;rkWait=Date.now()+60e3;return tokenOk()}
    if(i<2)await new Promise(k=>setTimeout(k,i?4e3:1500))}
  rkFail=true;signBad=Date.now()+10*60e3;rkWait=Date.now()+5e3;return tokenOk()}
// Google's sign-in window, asking for a one-time code that the helper trades for the hour of access and the locked key.
function askCode(first){const b=crypto.getRandomValues(new Uint8Array(16)),state=sgB64(b);
  return new Promise((res,rej)=>{const done=(ok,x)=>{const w=tcWait;tcWait=null;w&&(ok?w.res():w.rej(x))};tcWait={res,rej};
    google.accounts.oauth2.initCodeClient({client_id:CLIENT_ID,scope:SCOPE,ux_mode:'popup',select_account:!!first,state,...whoHint(),error_callback:e=>done(false,e),
      callback:r=>{if(!r||!r.code||r.state!==state)return done(false,r);codeIn(r.code).then(()=>done(true),e=>done(false,e))}}).requestCode()})}
async function codeIn(code){let r=null;try{r=await sgAsk('/code',{code,pub:(await sgKey()).p})}catch(e){}
  if(r&&r.s===200&&r.j.t){if(r.j.key)ls.set(K.rk,r.j.key);else ls.del(K.rk);setTok(r.j.t,r.j.expires_in);return}
  if(r&&r.j.err==='scope')throw{error:'access_denied'};
  signBad=Date.now()+10*60e3;throw{error:'helper'}} // the next tap signs in the older way
// Must be called from a tap so the Google popup is allowed.
function requestToken(first){if(!first&&live()&&rkHas()&&navigator.onLine)return renew().then(ok=>ok||askGoogle(false));return askGoogle(first)}
function askGoogle(first){if(!tc){initTc()}if(!tc){setSync('bad','Google sign-in did not load. Check your connection and try again.');return Promise.reject(new Error('gis'))}
  if(signOn&&Date.now()>signBad)return askCode(first);
  return new Promise((res,rej)=>{tcWait={res,rej};tc.requestAccessToken({prompt:first?'select_account':'',...whoHint()})})}

// ---------- One account on a device ----------
// What's saved in this browser belongs to one Google account. Reconnecting can come back with another one (Google's window lets people pick), and its
// sheet would then get this account's log. So each new sign-in is checked before it's used, and a different account is turned away until this one signs out.
const WHO=STORE+'-who';let whoP=null;
function whoGet(){try{const w=JSON.parse(ls.get(WHO));if(w&&(w.e||w.p))return w}catch(e){}
  try{const m=JSON.parse(ls.get(STORE+'-me'));if(m&&m.e&&m.s&&m.s===ls.get(K.sid))return{e:m.e,p:''}}catch(e){}return null} // from before v404
const whoHint=()=>{const w=everSigned()&&whoGet();return w&&w.e?{login_hint:w.e}:{}};
function whoOk(){if(!tok)return;const w=whoGet();if(w&&w.t===fpHash(tok.t))return;return whoP||(whoP=who1(tok.t).finally(()=>{whoP=null}))}
async function who1(t){const r=await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,permissionId)',{headers:{Authorization:'Bearer '+t}});
  if(r.status===401)return;if(!r.ok)throw new Error(r.status+' account check'); // an expired sign-in shows itself in the call this was for
  const u=((await r.json())||{}).user||{},e=String(u.emailAddress||'').toLowerCase(),p=String(u.permissionId||''),w=whoGet();
  if(w&&(w.p&&p?w.p!==p:w.e&&e&&w.e!==e)){if(tok&&tok.t===t){tok=null;ls.del(K.tok);ls.del(K.rk)}
    banner(`This browser holds the log for ${w.e||'another account'}, and you picked ${e||'a different one'}. Sign in with ${w.e||'the first one'}, or sign out in Settings, under Account and data, to switch.`,true);throw{auth:true,who:true}}
  if(e||p)ls.set(WHO,JSON.stringify({e,p,t:fpHash(t)}))}

async function api(url,opt={}){if(!tokenOk()&&!(await renew()))throw{auth:true};await whoOk();
  const r=await fetch(url,Object.assign({},opt,{headers:Object.assign({Authorization:'Bearer '+tok.t,'Content-Type':opt.type||'application/json'},opt.h)}));
  if(r.status===401){tok=null;ls.del(K.tok);if(!opt.again&&await renew())return api(url,Object.assign({},opt,{again:1}));throw{auth:true}}
  if(!r.ok){const t=await r.text();throw new Error(r.status+' '+t.slice(0,160))}
  return opt.raw?r:r.status===204?null:opt.blob?r.blob():r.json()}

let freshSheet=false,sheetChecked=false,wNew=false; // wNew: signing in from the welcome screen
async function newSheet(props){const s=await api(SHEETS,{method:'POST',body:JSON.stringify({properties:{title:'Tsumiage'},sheets:[
    {properties:{title:'Days',gridProperties:{frozenRowCount:1}}},{properties:{title:'Library',gridProperties:{frozenRowCount:1}}},{properties:{title:'Profile'}}]})});
  await api(`https://www.googleapis.com/drive/v3/files/${s.spreadsheetId}`,{method:'PATCH',body:JSON.stringify({appProperties:Object.assign({tsumiageApp:'1'},props)})});return s.spreadsheetId}
// Picks this app's sheet. Drive's drive.file permission only lists files this app created,
// so other sheets (like a personal tracker) are never visible here, whatever their name. Someone else's Tsumiage sheet, picked to import from, is
// visible too, so only sheets this account owns count.
async function ensureSheet(){let id=ls.get(K.sid);freshSheet=false;
  if(id&&sheetChecked)return id;
  const q=encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false and 'me' in owners and appProperties has { key='tsumiageApp' and value='1' }");
  const l=await api(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime&fields=files(id,name,appProperties)&pageSize=20`);
  let files=((l&&l.files)||[]).filter(f=>!(f.appProperties||{}).tsumiageReset),pick=null;const own=[...files];
  // A sheet this device already used, from before the app was named Tsumiage, is kept if it has the app's own Days and Library headers. Any other sheet (like one picked to import from) is never written to.
  if(id&&!own.some(f=>f.id===id)){try{const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Days!A1:B1&ranges=Library!A1:F1`),d=((r.valueRanges[0]||{}).values||[])[0]||[],lb=((r.valueRanges[1]||{}).values||[])[0]||[];
    if(d[0]==='Date'&&d[1]==='SRS and Grammar (min)'&&lb[0]==='Title'&&lb[5]==='Count by')own.push({id,name:'',appProperties:{}})}catch(e){if(e.auth)throw e}}
  files=own;
  if(files.length===1)pick=files[0];
  else if(files.length>1){let best=-1;for(const f of files){let n=0;try{const r=await api(`${SHEETS}/${f.id}/values/Days!A2:A`);n=(r.values||[]).length}catch(e){if(e.auth)throw e}
      if(n>best){best=n;pick=f}}}
  // The app's sheet is tagged and named Tsumiage (older sheets get renamed the first time they're found).
  if(pick){if(!(pick.appProperties&&pick.appProperties.tsumiageApp==='1')||pick.name!=='Tsumiage'){try{await api(`https://www.googleapis.com/drive/v3/files/${pick.id}`,{method:'PATCH',body:JSON.stringify({name:'Tsumiage',appProperties:{tsumiageApp:'1'}})})}catch(e){if(e.auth)throw e}}
    // A sheet made by a reset, and this device was on another one: the account was reset since, and the old sheet is gone for good.
    if(pick.id!==id){const from=+(pick.appProperties||{}).tsumiageFrom;if(id&&from)throw{reset:from};ls.del(K.base);id=pick.id}}
  else{id=await newSheet();freshSheet=true;ls.del(K.base)}
  ls.set(K.sid,id);sheetChecked=true;return id}

const PROF=['goal','wgoal','words','kanji','kana','pace','bd','wr','wH','kH','noPath','mock','dc','tl','pos','drv','pre','rsHide','kanaL','gramL','shc','sw','genkiL','shd','say','lbr','lbv','mgoal','ygoal','rgoal','rcp','srs','ui','mine','gset','steam','stp','tdy','opn','ren','rmd'];
// Things other parts of the app keep in this browser's storage (places, checkmarks, reader and menu settings), synced on the sheet's
// Profile tab as dev:<name> rows. Objects merge entry by entry, so a place saved on the phone and a checkmark made on the tablet both survive.
// keep: fields that stay on each device (Game text's port belongs to that computer's text hooker, and its lines to that session).
// Kept on each device on purpose: Jingles, Badge alerts, the right answer animation and the finishing confetti, the subtitle bar's spot (screen size), sign-in, keys for other
// sites (WaniKani, Jiten), caches, and which tab was open.
const DEV={done:{k:'-done'},tdk:{k:'-tdk'},eps:{k:'-eps'},scene:{k:'-scene'},rdr:{k:'-rdr'},mgr:{k:'-mgr'},rth:{k:'-rth'},shadow:{k:'-shadow'},
  game:{k:'-game',keep:['port','lines']},imm:{k:'-imm'},lib:{k:'-lib'},aty:{k:'-aty'},tour:{k:'-tour'},touroffer:{k:'-touroffer'},cls:{k:'-cls'},guides:{k:'-guides'},al:{k:'-al'},allang:{k:'-allang'},wkc:{k:'-wkc'},vfin:{k:'-vfin'},fan:{k:'-fan'},ytp:{k:'-ytp'},run:{k:'-run'}};
const DEVN=Object.keys(DEV),PK=[...PROF,...DEVN.map(n=>'dev:'+n)],DEVK=new Map(DEVN.map(n=>[STORE+DEV[n].k,n]));
// A function, not a const: titles are drawn while the app starts, before this line has run (stmOf in steam.js).
function devIsObj(v){return v&&typeof v==='object'&&!Array.isArray(v)}
function devGet(n){let raw=null;try{raw=localStorage.getItem(STORE+DEV[n].k)}catch(e){}if(raw==null)return null;let v=raw;
  if(/^[{\[]/.test(raw))try{v=JSON.parse(raw)}catch(e){}
  if(devIsObj(v)&&DEV[n].keep){v=Object.assign({},v);DEV[n].keep.forEach(f=>delete v[f])}return v}
// A value too big for one sheet cell (50,000 characters) stays on this device rather than stop the whole sync.
const devStr=n=>{const j=JSON.stringify(devGet(n));return j.length>45000?'"__big"':j};
let devQuiet=false,devT=null;
function devSet(n,v){let raw=null;if(devIsObj(v)){const keep=DEV[n].keep;if(keep){const cur=devGet0(n);keep.forEach(f=>{if(cur&&cur[f]!==undefined)v[f]=cur[f]})}raw=JSON.stringify(v)}
  else if(v!=null)raw=typeof v==='string'?v:JSON.stringify(v);
  devQuiet=true;try{raw==null?localStorage.removeItem(STORE+DEV[n].k):localStorage.setItem(STORE+DEV[n].k,raw)}catch(e){}devQuiet=false}
function devGet0(n){try{const r=localStorage.getItem(STORE+DEV[n].k);return r&&/^{/.test(r)?JSON.parse(r):null}catch(e){return null}}
// Three-way merge of one dev value: objects entry by entry (of two places with a time, the newer; a guide finished on either device is finished), anything else as a whole. A row the sheet doesn't have yet counts as empty,
// so the first sync after the update adds what each device has instead of clearing it.
function devMerge(L,B,R){const P=x=>{try{return x===undefined?undefined:JSON.parse(x)}catch(e){return null}};let l=P(L),b=P(B),r=P(R);
  if(R===undefined||r==='__big')return l;if(l==='__big')return undefined;if(b===undefined)b=devIsObj(l)||devIsObj(r)?{}:null;
  if(devIsObj(l)||devIsObj(r)){l=devIsObj(l)?l:{};b=devIsObj(b)?b:{};r=devIsObj(r)?r:{};const J=x=>JSON.stringify(x===undefined?null:x),o={};
    for(const k of new Set([...Object.keys(l),...Object.keys(b),...Object.keys(r)])){const m=J(l[k])!==J(b[k]),v=m&&J(r[k])!==J(b[k])&&(r[k]==='done'||l[k]&&r[k]&&r[k].at>l[k].at)?r[k]:m?l[k]:r[k];if(v!==undefined)o[k]=v}return o}
  return JSON.stringify(l)!==JSON.stringify(b)?l:r}
// Settings read once when the app opens are picked up again after a sync brings in a change.
function devApplied(ns){try{if(ns.includes('lib')&&typeof libMode!=='undefined'){const o=devGet('lib')||{};libMode=/^(fin|lib|cls)$/.test(o.m)?o.m:'now';libGroup=o.g!==false}}catch(e){}
  try{if(ns.includes('aty')&&typeof atyPick!=='undefined')atyPick=devGet('aty')||'all'}catch(e){}
  try{if(ns.includes('tour')||ns.includes('touroffer')||ns.includes('cls'))tourOfferDraw();if(ns.includes('guides'))gdDraw()}catch(e){}try{if(ns.includes('wkc'))wkShow()}catch(e){}}
// A change to any of them starts a sync, the same as a change to the log.
for(const fn of ['setItem','removeItem']){const o=Storage.prototype[fn];Storage.prototype[fn]=function(k,...a){const r=o.call(this,k,...a);
  if(!devQuiet&&DEVK.has(k)&&window.__syncReady&&this===window.localStorage){clearTimeout(devT);devT=setTimeout(()=>{try{afterSave()}catch(e){}},1500)}return r}}
function proj(s){const days={};s.days.forEach(r=>{if(r[1]||r[2]||r[3])days[r[0]]=[+r[1]||0,+r[2]||0,+r[3]||0]});
  const prof={};PROF.forEach(k=>prof[k]=JSON.stringify(s[k]===undefined?null:s[k]));DEVN.forEach(n=>prof['dev:'+n]=devStr(n));
  return{days,lib:JSON.stringify({bc:s.bc||[],fin:s.finished||[]}),prof,rs:JSON.stringify(rsNorm(s.rs)),ss:JSON.stringify(ssNorm(s.ss))}}
// Reading sessions from the book and manga readers (reading speed), one row each on the sheet's Reading tab.
const rsNorm=a=>(a||[]).map(r=>[String(r[0]),String(r[1]||''),String(r[2]||''),r[3]==='m'?'m':'b',+r[4]||0,+r[5]||0,+r[6]||0,+r[7]||0]).sort((x,y)=>x[1]<y[1]?-1:x[1]>y[1]?1:x[0]<y[0]?-1:x[0]>y[0]?1:0);
const baseProj=()=>{try{const b=JSON.parse(ls.get(K.base));if(b){if(b.rs==null)b.rs='[]';if(b.ss==null)b.ss='[]';return b}}catch(e){}const o=Object.assign(proj(blank()),{days:{},lib:JSON.stringify({bc:[],fin:[]}),rs:'[]',ss:'[]'});DEVN.forEach(n=>delete o.prof['dev:'+n]);return o};
function localChanged(){const B=baseProj();tabIn();const L=proj(st);if(JSON.stringify(L.days)!==JSON.stringify(B.days))return true;if(L.lib!==B.lib||L.rs!==B.rs||L.ss!==B.ss)return true;return PK.some(k=>L.prof[k]!==(B.prof[k]===undefined&&k.startsWith('dev:')?'null':B.prof[k]))}

// ---------- Two devices at once ----------
// A device reads the sheet, adds its own changes and writes it back. When two do that at the same moment, the second write can land on the
// first without having seen it. So each write leaves a note on the Profile tab (saves): for every device, its last write that this copy
// includes. A device whose own write is missing from the note knows it was written over, and merges from the last copy both had, so its changes
// go back on the sheet. Those earlier copies are kept in this browser (pv): what each write started from, and what it wrote.
// They're kept before the write goes out. When the signal drops, a write can reach the sheet without this device hearing so, and what it
// saved would then look like another device's time and count twice. The sheet's note tells which copies it includes, so the merge starts from
// the last one that both have.
const PVDB='tsumiage-saves';
function pvIdb(mode,f){return wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(PVDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('k',{autoIncrement:true});r.onerror=()=>no(r.error);
  r.onsuccess=()=>{const db=r.result,t=db.transaction('k',mode),q=f(t.objectStore('k'));t.oncomplete=()=>{db.close();ok(q&&q.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}}}))}
// Whether a copy with the note tv includes everything in the note v. Devices not used for 80 days don't count, since old ones drop off the note.
const svHas=(tv,v)=>Object.keys(v||{}).every(k=>(tv[k]||0)>=v[k]||v[k]<Date.now()-80*864e5);
const svMine=()=>{try{return JSON.parse(ls.get(K.base)).tv||null}catch(e){return null}};
function svNote(R,write){const tv={},now=Date.now(),mine=svMine()||{},r=R&&R.tv||{};for(const k of new Set([...Object.keys(mine),...Object.keys(r)])){const n=Math.max(mine[k]||0,r[k]||0);if(n>now-90*864e5)tv[k]=n}
  if(write)tv[mnDev()]=Math.max(now,(tv[mnDev()]||0)+1);return tv}
// The sheet as it was read, in the same form as K.base.
const pvOf=R=>{const prof=Object.assign({},R.prof);PROF.forEach(k=>{if(prof[k]===undefined)prof[k]='null'});return{days:R.days,lib:JSON.stringify({bc:R.bc,fin:R.fin}),prof,rs:JSON.stringify(R.rs),ss:JSON.stringify(R.ss||[])}};
// n puts the copies in order, and says that the log saved in this browser had taken in everything in that copy. K.pn is the last one given, kept beside the
// log itself: if the browser loses its latest changes, it loses that too, and a copy with more in it than the log isn't used. 0: the log isn't saved (storage is full).
const pvSeen=()=>+ls.get(K.pn)||0;
function pvNext(){if(TAB.body==null||TAB.body!==JSON.stringify(st))return 0;const n=Math.max(Date.now(),pvSeen()+1);ls.set(K.pn,String(n));return pvSeen()===n?n:0}
async function pvAdd(id,tv,b,n){if(!tv)return;try{const now=Date.now();let ks=null;await pvIdb('readwrite',o=>{o.add({at:now,id,tv,b,n:n||0,d:mnDev()});const q=o.getAllKeys();q.onsuccess=()=>{ks=q.result;ks.slice(0,-6).forEach((k,i)=>{if(ks.length-i>16)o.delete(k);else{const g=o.get(k);g.onsuccess=()=>{if(g.result&&g.result.at<now-6e5)o.delete(k)}}})}})}catch(e){}}
// What to merge from: the newest copy that both this device and the sheet's last writer had. null means K.base, which is what it is when nothing went wrong.
// A later copy than K.base is there when a write's answer never came, or when the sheet was read and the write after it failed.
// An earlier one is needed when the sheet lacks a write this device knows of (R.over).
// A sheet last written by a version without the note says nothing, so it goes by K.base as before.
async function pvBase(id,R){let base=null;try{base=JSON.parse(ls.get(K.base))}catch(e){}const mine=base&&base.tv;if(!R.tv||!mine)return null;const has=svHas(R.tv,mine);if(!has)R.over=true;
  try{const l=((await pvIdb('readonly',o=>o.getAll()))||[]).filter(x=>x.id===id&&svHas(R.tv,x.tv)&&(x.n?x.d===mnDev()&&x.n<=pvSeen():!has));if(has)l.push({tv:mine,b:null,n:+base.n||0});
    const more=(x,y)=>svHas(x.tv,y.tv)&&!svHas(y.tv,x.tv),top=l.filter(y=>!l.some(x=>more(x,y)));return top.length?top.reduce((x,y)=>(y.n||0)>=(x.n||0)?y:x).b:null}catch(e){return null}}

async function pull(id){const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Days!A2:D&ranges=Library!A2:M&ranges=Profile!A1:B&ranges=Reading!A2:H${ssTabOk(id)?'&ranges=Sessions!A2:J':''}&valueRenderOption=UNFORMATTED_VALUE`);
  const [d,l,p,rd0,ss0]=r.valueRanges.map(v=>v.values||[]),n=[d,l,p,rd0,ss0].map(x=>x?x.length:0);let tv=null;
  try{const x=JSON.parse((p.find(x=>x[0]==='saves')||[])[1]);if(x&&x.tv)tv=x.tv}catch(e){}
  // Dates may come back as text (2026-12-11) or, if someone edited the sheet by hand, as Sheets date numbers.
  const dk=v=>{if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5);return d.toISOString().slice(0,10)}
    const t=String(v||'').trim(),m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0')}return t};
  const days={};d.forEach(x=>{const k=dk(x[0]);if(/^\d{4}-\d{2}-\d{2}$/.test(k))days[k]=[+x[1]||0,+x[2]||0,+x[3]||0]});
  const bc=[],fin=[];l.forEach(x=>{if(!x[0])return;const t=String(x[0]),y=String(x[1]||'Manga');if(x[4])fin.push([x[4]==='Date unknown'?'':dk(x[4]),y,t]);const m={};if(+x[7])m.lv=+x[7];if(+x[8])m.p=+x[8];if(x[9])m.s=String(x[9]);if(x[10]==='-')m.nc=1;else if(x[10])m.c=String(x[10]);if(+x[11])m.min=+x[11];
    if(x[4]){if(Object.keys(m).length)fin[fin.length-1].push(m)}
    else{const b={t,y,v:String(x[2])==='0'?0:(+x[2]||1),r:+x[3]||0};const u=String(x[5]||'');if(/^(vols|pages|eps|vids|ch|none)$/.test(u))b.u=u;if(x[6]==='hold'||x[6]==='drop')b.st=String(x[6]);if(m.lv)b.lv=m.lv;if(m.s)b.s=m.s;if(m.c)b.c=m.c;if(m.min)b.min=m.min;if(x[12]!==''&&x[12]!=null&&!isNaN(+x[12]))b.rt=+x[12];bc.push(b)}});
  const prof={};p.forEach(x=>{if(PK.includes(x[0]))prof[x[0]]=String(x[1]??'null')});
  const rs=rsNorm(rd0.filter(x=>x[0]).map(x=>[x[0],dk(x[1]),x[2],x[3]==='Manga'?'m':'b',Math.round((+x[4]||0)*60),x[5],x[6],x[7]]));
  const ss=ss0?ssNorm(ss0.filter(x=>x[0]&&dk(x[1])).map(x=>[x[0],dk(x[1]),+x[7]||0,SS_CAT.indexOf(String(x[3]))<0?1:SS_CAT.indexOf(String(x[3])),+x[4]||0,x[5],x[6],0,+x[8]||0,x[9]])):null;
  return{days,bc,fin,prof,rs,ss,tv,n,empty:!d.length&&!l.length&&!p.length}}

// ---------- Open in two tabs ----------
// Takes in what another tab of this browser saved since this tab last looked: a three-way merge, the same one a sync uses, from the
// last log both tabs had. Returns false when the log was cleared by signing out in another tab, so an old copy isn't written back.
const TABK=new Set([...PROF,'days','bc','finished','rs','ss','tv','timer']);
function tabIn(){let raw=null;try{raw=localStorage.getItem(STORE)}catch(e){return true}
  if(raw==null)return!(TAB.signed&&!everSigned());if(everSigned())TAB.signed=true;if(raw===TAB.seen)return true;
  let R=null;try{R=JSON.parse(raw)}catch(e){}if(!R||!R.days)return true;
  // The last copy that the other tab had too. When it lacks a save this tab has (both saved at the same moment), that save is put back.
  const tv=R.tv||{},old=Date.now()-72e6,has=v=>Object.keys(v).every(k=>(tv[k]||0)>=v[k]||v[k]<old),lost=!has(TAB.tv);if(lost)TAB.lost=true;
  let B=null;try{B=JSON.parse(((lost?TAB.log.filter(x=>has(x.tv)).pop():null)||(lost&&TAB.log[0])||{raw:TAB.seen}).raw)}catch(e){}B=Object.assign(blank(),B||{});R=Object.assign(blank(),R);
  const J=x=>JSON.stringify(x===undefined?null:x),same=TAB.body!=null&&J(st)===TAB.body,P=proj(R),O=proj(B),lb=JSON.parse(P.lib),pos=[st.pos,B.pos,R.pos],t=[st.timer,B.timer,R.timer];
  tabSaw(raw,R);
  merge({days:P.days,bc:lb.bc,fin:lb.fin,prof:P.prof,rs:JSON.parse(P.rs),ss:JSON.parse(P.ss),empty:false},O,true);
  st.pos=merge3(...pos,(x,y)=>x&&y?((+y.t||0)>(+x.t||0)?y:x):x||y);
  // What isn't on the sheet, like the running timer: whichever tab changed it.
  for(const k of new Set([...Object.keys(st),...Object.keys(R),...Object.keys(B)]))if(!TABK.has(k)&&J(st[k])===J(B[k])&&J(R[k])!==J(B[k])){if(R[k]===undefined)delete st[k];else st[k]=R[k]}
  st.timer=tabTimer(...t);if(pod&&t[0]&&t[0].pod&&st.timer&&!st.timer.src)st.timer.pod=1;TAB.draw=true;if(same){if(lost)tabLog(TAB.tv,J(st));else if(!TAB.lost)TAB.body=J(st)}return true}
// The timer: started, paused or changed in one tab, it's the same in all. Saved or cleared in one, it's gone in all, so its time isn't counted twice.
// ga and seen say when it was last in use, and move without a save, so they don't count as a change.
function tabTimer(l,b,r){const J=t=>JSON.stringify(t?Object.assign({},t,{ga:0,seen:0}):null),max=k=>Math.max(l[k]||0,r[k]||0);
  if(b&&(!l||!r))return l&&J(l)!==J(b)&&l.start!==b.start&&!l.acc?l:r&&J(r)!==J(b)&&r.start!==b.start&&!r.acc?r:null;
  const t=J(l)===J(b)?r:l;if(l&&r&&t&&J(l)===J(r)){['ga','seen'].forEach(k=>{if(max(k))l[k]=max(k)});return l}return t||null}
// Another tab saved: this one shows it. A tab in the background waits until it's looked at. Nothing is saved from here, so two tabs never keep
// answering each other, except when both saved at the same moment and this tab's save has to be put back.
function tabDraw(){if(!TAB.draw)return;TAB.draw=false;const q=quiet;TAB.quiet=quiet=true;try{refresh();if(window.posPulled)posPulled()}finally{TAB.quiet=false;quiet=q}if(TAB.body!=null)TAB.body=JSON.stringify(st)}
function tabPull(){if(!tabIn()){location.reload();return}if(TAB.lost){TAB.lost=false;save()}if(!TAB.draw)return;if(document.visibilityState==='visible')tabDraw();tLoop()}
addEventListener('storage',e=>{if(e.key===WIPE&&e.newValue&&!e.oldValue){location.reload();return}if(e.storageArea===localStorage&&(e.key===STORE||e.key===K.acct||e.key==null))tabPull()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tabPull()});
// One tab syncs at a time, so two never read and write the sheet over each other. Gives up waiting after a minute.
const tabTurn=()=>new Promise(ok=>{if(!navigator.locks)return ok(()=>{});const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);
  navigator.locks.request(STORE+'-sync',{signal:c.signal},()=>{clearTimeout(t);return new Promise(done=>ok(done))}).catch(()=>ok(()=>{}))});

// R: the sheet, or another tab's copy. B: what both had before; without it, what this browser last synced.
function merge(R,B,tab){if(!tab){B=B||baseProj();tabIn()}let L=proj(st);
  // A title got a new name on one side: the other side, and what both had, get it first (rnMerge in library.js).
  {const n=rnMerge(L,B,R);if(n){L=n.L;B=n.B;R=n.R}}
  // Grammar was reset on one side: the same goes for the other, and for what both had (gramCut).
  {const z=Math.max(gramAt(L.prof),gramAt(R.prof));if(z){const cut=X=>Object.assign({},X,{prof:gramCut(X.prof,z)}),l=gramCut(L.prof,z);R=cut(R);B=cut(B);
    if(gramAt(L.prof)<z)setTimeout(()=>{try{grCleared()}catch(e){}},0);GRMK.forEach(k=>{if(l[k]!==L.prof[k])st[k]=JSON.parse(L.prof[k]=l[k])})}}
  const days=Object.assign({},R.days),ssl=JSON.parse(L.ss),ssb=JSON.parse(B.ss),ssm=R.ss?ssNorm(mergeList(ssl,ssb,R.ss,x=>x[0],ssBoth)):null;
  // Minutes that changed on both sides: the sessions from both, each counted once by its id, plus any time that has no session.
  // A sheet without a Sessions tab yet goes by the totals. pick chooses the sessions: a day's of one kind, or a title's.
  const mins=(l,b,r,pick)=>{if(l===b)return r;if(r===b||!ssm&&l===r)return l;if(!ssm)return Math.max(0,l+r-b);
    const S=a=>a.reduce((n,x)=>pick(x)?n+x[4]:n,0),x=l-S(ssl),y=r-S(R.ss),z=b-S(ssb),rest=x===z?y:y===z||x===y?x:x+y-z;return Math.max(0,Math.round((S(ssm)+rest)*100)/100)};
  const ks=new Set([...Object.keys(L.days),...Object.keys(B.days)]);
  ks.forEach(k=>{const l=L.days[k]||[0,0,0],b=B.days[k]||[0,0,0],r=R.days[k]||[0,0,0];
    if(JSON.stringify(l)===JSON.stringify(b))return;
    const v=[0,1,2].map(i=>mins(l[i],b[i],r[i],x=>x[1]===k&&x[3]===i));if(v[0]||v[1]||v[2])days[k]=v;else delete days[k]});
  st.days=Object.keys(days).sort().map(k=>[k,...days[k],0,0]);
  if(!R.empty){const lb=JSON.parse(L.lib),bb=JSON.parse(B.lib);[st.bc,st.finished]=mergeTitles(lb,bb,{bc:R.bc,fin:R.fin},mins,pick=>{const S=a=>a.reduce((n,x)=>pick(x)?n+x[4]:n,0);return!!ssm&&S(ssl)===S(R.ss)})}
  {const P=s=>{try{return JSON.parse(s||'null')||[]}catch(e){return[]}};if(R.prof.drv!==undefined)st.drv=mergeList(P(L.prof.drv),P(B.prof.drv),P(R.prof.drv),x=>x.i,mine3)}
  PROF.forEach(k=>{if(k!=='pos'&&k!=='drv'&&k!=='gset'&&L.prof[k]===B.prof[k]&&R.prof[k]!==undefined&&R.prof[k]!==L.prof[k]){try{st[k]=JSON.parse(R.prof[k])}catch(e){}}});tidyNum(st);
  {const ch=[];DEVN.forEach(n=>{const k='dev:'+n,v=devMerge(L.prof[k],B.prof[k],R.prof[k]);if(v===undefined)return;if(JSON.stringify(v)!==L.prof[k]){devSet(n,v);ch.push(n)}});if(ch.length)devApplied(ch)}
  if(!R.empty)try{fnMerge(L,B,R)}catch(e){}
  try{uiPull()}catch(e){}
  let rp={};try{rp=JSON.parse(R.prof.pos||'null')||{}}catch(e){}st.pos=mergePos(st.pos,rp);
  // Records and groups of settings (PMERGE below): when both sides changed since the last sync, what each did is kept, entry by entry.
  // Known words and kanji are one number each: the one from the side whose history has the later day.
  const both=k=>{const l=L.prof[k],b=B.prof[k],r=R.prof[k];return r!==undefined&&l!==r&&l!==b&&r!==b},val=(S,k)=>{try{return JSON.parse(S.prof[k]||'null')}catch(e){return null}};
  for(const [k,h] of [['words','wH'],['kanji','kH']])if(both(k)){const last=S=>(val(S,h)||[]).reduce((a,p)=>p[0]>a?p[0]:a,'');if(last(R)>last(L))st[k]=val(R,k)}
  // Two devices that gave one title the same minutes on a day have the same list, so it's worked out even when both sides look alike.
  if(R.prof.tl!==undefined&&L.prof.tl!==B.prof.tl&&R.prof.tl!==B.prof.tl)try{st.tl=mergeTl(val(L,'tl'),val(B,'tl'),val(R,'tl'),mins)}catch(e){}
  for(const k in PMERGE)if(both(k))try{st[k]=PMERGE[k](val(L,k),val(B,k),val(R,k))}catch(e){}
  try{const was=JSON.stringify(st.gset);st.gset=mergeGset(st.gset,JSON.parse(R.prof.gset||'null'));if(JSON.stringify(st.gset)!==was)setTimeout(grPulled,0)}catch(e){}
  if(R.rs)st.rs=rsNorm(mergeList(JSON.parse(L.rs),JSON.parse(B.rs),R.rs,x=>x[0],mine3));
  if(ssm)st.ss=ssm;if(ssm&&!tab)try{stmMeet([ssl,ssb,R.ss])}catch(e){console.warn('steam',e)}}
// Three-way merge of a list, one title at a time: a title changed on this device keeps this device's version,
// anything else takes the sheet's version, so changes made on two devices both survive. Same keys are told apart by count.
// A title the sheet has unchanged stays the same object, so a sheet that's open on it (Titles ⋯) still points at it.
// With both(mine, sheet's, before): an item changed on both sides is worked out from the two, and one removed on either side stays removed.
// Changed on both to the very same thing, it's taken as one change. With alike(mine, sheet's, before), that decides instead.
function mergeList(L,B,R,key,both,alike){const ix=a=>{const m=new Map(),seen={};(a||[]).forEach(x=>{let k=key(x);seen[k]=(seen[k]||0)+1;m.set(k+'#'+seen[k],x)});return m};
  const l=ix(L),b=ix(B),r=ix(R),J=x=>JSON.stringify(x===undefined?null:x),out=new Map();
  // New titles from the sheet go first (new titles are added at the top), then this device's order.
  for(const [k,x] of r)if(!l.has(k)&&!b.has(k))out.set(k,x);
  for(const [k,x] of l){const same=J(x)===J(b.get(k));if(!same){if(!both||!b.has(k)&&!r.has(k))out.set(k,x);else if(r.has(k)){const y=r.get(k),z=b.get(k);out.set(k,J(y)===J(z)?x:J(y)!==J(x)?both(x,y,z):alike?alike(x,y,z):x)}}else if(r.has(k)){const y=r.get(k);out.set(k,J(y)===J(x)?x:y)}}
  // When this device didn't reorder the list since the last sync, it follows the sheet's order, so two devices settle on one.
  if(both){const seq=(m,o)=>[...m.keys()].filter(k=>o.has(k)).join('\n');if(seq(l,b)===seq(b,l))return[...[...out.keys()].filter(k=>!r.has(k)),...[...r.keys()].filter(k=>out.has(k))].map(k=>out.get(k))}
  return[...out.values()]}
// Reading places in uploaded books and manga, by file fingerprint: the newer one wins. Keeps the 150 most recent.
function mergePos(a,b){const o=Object.assign({},a||{});for(const [k,v] of Object.entries(b||{}))if(v&&(!o[k]||(+v.t||0)>(+o[k].t||0)))o[k]=v;
  const ks=Object.keys(o).sort((x,y)=>(o[y].t||0)-(o[x].t||0));ks.slice(150).forEach(k=>delete o[k]);return o}

// Three-way merge of one object: an entry changed on one side only takes that side's (a deletion too); changed on both, both() decides.
function merge3(l,b,r,both){l=devIsObj(l)?l:{};b=devIsObj(b)?b:{};r=devIsObj(r)?r:{};const J=x=>JSON.stringify(x===undefined?null:x),o={};
  for(const k of new Set([...Object.keys(r),...Object.keys(l),...Object.keys(b)])){const x=l[k],y=r[k],z=b[k];
    const v=J(x)===J(y)||J(y)===J(z)?x:J(x)===J(z)?y:both(x,y,z,k);if(v!=null)o[k]=v}return o}
const mine3=(x,y)=>x;
// Grammar (st.gramL). Finished sets (g, gx, gr) keep the best score and the latest day. A sentence to review (sr) that both devices touched
// comes back on the earlier day, so a miss on either counts. A Conjugation form (c: times, misses, right in a row, day) adds up both
// devices' answers and takes the row from the one that practiced it last, or the shorter row when that was the same day.
function mergeGram(l,b,r){const done=(x,y)=>!x||!y?x||y:Object.assign({},x.d>=y.d?x:y,{b:Math.max(x.b||0,y.b||0)});
  const form=(x,y,z)=>{if(!x||!y)return x||y;const sum=i=>z?Math.max(x[i],y[i],x[i]+y[i]-z[i]):Math.max(x[i],y[i]),s=x[3]===y[3]?Math.min(x[2],y[2]):x[3]>y[3]?x[2]:y[2];return[sum(0),sum(1),s,Math.max(x[3],y[3])]};
  return gTrim(merge3(l,b,r,(x,y,z,k)=>k==='g'||k==='gx'||k==='gr'?merge3(x,z,y,done):k==='c'?merge3(x,z,y,form):k==='sr'?merge3(x,z,y,(p,q)=>!p||!q?p||q:q.d<p.d?q:p)
    :k==='cf'?merge3(x,Object.assign({},GCF0,z),y,mine3):k==='best'?Math.max(x||0,y||0):x))}
// Reset grammar (Settings > Kana and grammar) clears drills, sentences to review, places in a set, Conjugation and lesson ticks, and
// leaves when it was done in st.gramL.rz. Merging adds up what both devices did, so without that mark a device that still has the old
// progress would bring it back: any copy older than the mark is cut down to what was done after it (gramCut) before the merge.
// Finished sets, ticks and answers only have a day, so what's kept starts the day after. prof: the copy's Profile rows, as text. all: keep nothing.
const GRMK=['gramL','genkiL','gset'],gramAt=p=>{try{return+JSON.parse(p.gramL).rz||0}catch(e){return 0}};
function gramCut(prof,z,all){if(prof.gramL===undefined)return prof;const o=Object.assign({},prof),V=k=>{try{return JSON.parse(o[k]||'null')||{}}catch(e){return{}}},day=key(new Date(z)),n=Math.floor((z-new Date(z).getTimezoneOffset()*6e4)/864e5);
  const keep=(x,f)=>{const r={};if(!all)for(const k in x||{})if(x[k]&&f(x[k]))r[k]=x[k];return r},s=V('gset'),left=keep(s,e=>e.t>z);
  if(Object.keys(left).length<Object.keys(s).length)o.gset=JSON.stringify(left);if(gramAt(o)>=z)return o;
  const L=V('gramL'),g=V('genkiL'),done=e=>e.d>day,c={},r={c:keep(L.c,e=>e[3]>n),g:keep(L.g,done),gx:keep(L.gx,done),gr:keep(L.gr,done),sr:keep(L.sr,e=>!e.s&&e.d>n+1),cf:{},rz:z};
  // Settings stay: furigana, kinds of words, and how sets are answered. Conjugation goes back to its first lesson.
  if(L.cf){if(L.cf.types)r.cf.types=L.cf.types;if(L.cf.furi!==undefined)r.cf.furi=L.cf.furi}if(L.dm)r.dm=L.dm;o.gramL=JSON.stringify(r);
  for(const l in g.c||{}){const t=keep(g.c[l],d=>d>day);if(Object.keys(t).length)c[l]=t}if(o.genkiL!=='null')o.genkiL=JSON.stringify({c});return o}
function gramReset(){const p=gramCut(proj(st).prof,Math.max(Date.now(),((st.gramL||{}).rz||0)+1),true);GRMK.forEach(k=>st[k]=JSON.parse(p[k]));save()}
// Restoring a backup from before a reset (imports.js) brings its grammar back on purpose, so it takes on the mark.
function gramBack(d){const z=(st.gramL||{}).rz;if(!z)return;d.gramL=Object.assign({},d.gramL,{rz:Math.max(z,(d.gramL||{}).rz||0)});Object.values(d.gset||{}).forEach(e=>{if(e&&!(e.t>z))e.t=z+1})}
// Lesson ticks (st.genkiL): c is {lesson: {item: day ticked}}, so a tick or untick on each device stands.
function mergeGenki(l,b,r){return merge3(l,b,r,(x,y,z,k)=>k==='c'?merge3(x,z,y,(p,q,s)=>{const o=merge3(p,s,q,(m,n)=>m||n);return Object.keys(o).length?o:null}):x)}

// Kana (st.kanaL). c: what's ticked in each group, and unmarking a group stands; wn: times written. k: a card's history, both devices' answers added up.
function mergeKana(l,b,r){const day=(m,n)=>!m||!n?m||n:m<n?m:n,most=(m,n)=>Math.max(m||0,n||0);
  const group=(p,q,s)=>p&&q?merge3(p,s,q,(m,n,o,f)=>f==='wn'?merge3(m,o,n,most):day(m,n)):null;
  const card=(p,q,s)=>{if(!p||!q)return p||q;const w=(p.l||0)>=(q.l||0)?p:q,o=Object.assign({},w);['n','f','m'].forEach(i=>o[i]=addUp(p[i],q[i],s&&s[i]));return o};
  return merge3(l,b,r,(x,y,z,k)=>k==='c'?merge3(x,z,y,group):k==='k'?merge3(x,z,y,card):k==='best'?merge3(x,z,y,(m,n)=>!m||!n?m||n:Math.min(m,n)):k==='pr'?merge3(x,z,y,mine3)
    :k==='test'&&x&&y?Object.assign({},x.d>=y.d?x:y,{best:most(x.best,y.best)}):k==='ip'?most(x,y):k==='intro'||k==='grad'||k==='all'?day(x,y):k==='dq'||k==='part'||k==='sent'?(x>y?x:y):x)}
// A count that went up on both devices: both amounts, on top of what it was. With no earlier count to go by, the higher one.
const addUp=(x,y,z)=>{x=+x||0;y=+y||0;return z==null?Math.max(x,y):Math.max(0,x+y-z)};
// The shadowing list (st.shd): words and sentences one by one, the times added up. One taken off the list on either device stays off.
function mergeShd(l,b,r){const it=(x,y,z)=>{const o=Object.assign({},y,x,{l:Math.max(x.l||0,y.l||0),n:addUp(x.n,y.n,z&&z.n)});if(x.ls||y.ls)o.ls=Math.max(x.ls||0,y.ls||0);return o},f=(k,key)=>mergeList((l||{})[k],(b||{})[k],(r||{})[k],key,it);
  return{w:f('w',x=>x.w+'|'+(x.r||'')),s:f('s',x=>String(x.id))}}
// Phrases (st.say). q: a phrase reviewed on both devices keeps the later review. off: the later of removing it and bringing it back. p: days said, from
// before there was a schedule, where the one further along is kept. me: the student's details, one at a time.
function mergeSay(l,b,r){return merge3(l,b,r,(x,y,z,k)=>k==='p'?merge3(x,z,y,(m,n)=>!m||!n?m||n:m[0]!==n[0]?(m[0]>n[0]?m:n):m[1]>=n[1]?m:n):k==='q'?merge3(x,z,y,(m,n)=>!m||!n?m||n:(m[6]!==n[6]?m[6]>n[6]:m[4]>=n[4])?m:n):k==='off'?merge3(x,z,y,(m,n)=>!m||!n?m||n:m[1]>=n[1]?m:n):k==='me'?merge3(x,z,y,mine3):x||y)}
const mergeSet=(l,b,r)=>merge3(l,b,r,mine3),mergeHist=(l,b,r)=>mergeList(l,b,r,x=>x[0],mine3).sort((x,y)=>x[0]<y[0]?-1:1);
// A session changed on both (one sitting picked up again on the other device): its minutes add up, from the earlier start to the later end.
function ssBoth(x,y,z){const o=x.slice();o[4]=addUp(x[4],y[4],z&&z[4]);o[2]=x[2]&&y[2]?Math.min(x[2],y[2]):x[2]||y[2];o[8]=Math.max(x[8],y[8]);if(z)[1,3,5,6,9].forEach(i=>{if(x[i]===z[i])o[i]=y[i]});return o}
// Reading and Finished. A title changed on both devices keeps each change: its minutes add up, and progress that went up on both goes to the
// further one. A title finished or removed on either device leaves Reading, and time logged to it on the other goes along to the shelf.
const BC_KEYS=['t','y','v','r','u','st','lv','s','c','min','rt'];
// Two devices that gave a title the same minutes have rows that look alike. The sessions tell that apart from one device's own save coming back:
// each session counts once by its id. even(pick): both sides have as many minutes in sessions, so the rest of the title's time is the same on both.
// Otherwise one side has time without a session (an old version, or a backup), nothing shows it's separate, and it's counted once.
function mergeTitles(l,b,r,mins,even){const J=JSON.stringify,find=(a,t)=>(a||[]).find(x=>x.t===t),m=x=>+(x&&x.min)||0,time=(x,y,z,t)=>mins(m(x),m(z),m(y),s=>s[9]===t);
  const title=(x,y,z)=>{const o=merge3(x,z,y,(p,q,s,k)=>k==='r'&&p>(s||0)&&q>(s||0)?Math.max(p,q):p),n=time(x,y,z,x.t);if(n)o.min=n;else delete o.min;
    const out={};BC_KEYS.concat(Object.keys(o)).forEach(k=>{if(o[k]!=null)out[k]=o[k]});return out};
  // What a shelf entry was before: itself, the same title under another date, or the title while it was in Reading.
  const was=f=>{const e=(b.fin||[]).find(z=>z[2]===f[2]&&z[1]===f[1])||null,t=find(b.bc,f[2]);return e?e[3]||{}:t?{min:t.min}:null};
  const shelf=(x,y,z)=>{const p=x[3]||{},q=y[3]||{},w=z?z[3]||{}:was(x),o=merge3(p,w,q,mine3),n=w?time(p,q,w,x[2]):Math.max(m(p),m(q));if(n)o.min=n;else delete o.min;return Object.keys(o).length?[x[0],x[1],x[2],o]:x.slice(0,3)};
  const ev=t=>even(s=>s[9]===t),bc=mergeList(l.bc,b.bc,r.bc,x=>x.t,title,(x,y,z)=>ev(x.t)?title(x,y,z):x),key=f=>f[0]+'|'+f[1]+'|'+f[2];
  let fin=mergeList(l.fin,b.fin,r.fin,key,shelf,(x,y,z)=>ev(x[2])?shelf(x,y,z||[0,0,0,was(x)||{}]):x);
  const isNew=f=>!(b.fin||[]).some(z=>z[2]===f[2]&&z[1]===f[1]),at=f=>fin.findIndex(x=>key(x)===key(f));
  for(const z of b.bc||[]){const x=find(l.bc,z.t),y=find(r.bc,z.t);if(x&&y)continue;const same=f=>f[2]===z.t&&f[1]===z.y&&isNew(f),fl=l.fin.filter(same),fr=r.fin.filter(same);
    // Finished on both, on different days: one entry, on the earlier day.
    if(!x&&!y){if(fl.length===1&&fr.length===1&&fl[0][0]!==fr[0][0]){const e=shelf(fl[0],fr[0],null);e[0]=fl[0][0]&&(!fr[0][0]||fl[0][0]<fr[0][0])?fl[0][0]:fr[0][0];fin=fin.filter(f=>key(f)!==key(fl[0])&&key(f)!==key(fr[0]));fin.push(e)}continue}
    // Finished on one while the other logged time to it.
    const f=(x?fr:fl)[0],still=x||y;if(!f||m(still)===m(z))continue;const i=at(f);if(i<0)continue;const o=Object.assign({},fin[i][3]),n=x?time(x,o,z,z.t):time(o,y,z,z.t);if(n)o.min=n;fin[i]=[f[0],f[1],f[2],o]}
  // By date. On one day: the sheet's order, then what's new here.
  const pos=new Map([...l.fin.map((f,i)=>[key(f),1e6+i]),...r.fin.map((f,i)=>[key(f),i])]);
  return[bc,fin.sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:pos.get(key(x))-pos.get(key(y))||0)]}
// Which titles got time on which day (st.tl: [day, title, minutes]): what this device added or took back goes onto the sheet's list.
function mergeTl(l,b,r,mins){const sum=a=>{const o={};(a||[]).forEach(e=>{const k=e[0]+'|'+e[1];o[k]=(o[k]||0)+e[2]});return o},x=sum(l),z=sum(b),y=sum(r),out=(r||[]).map(e=>e.slice());
  for(const k of new Set([...Object.keys(x),...Object.keys(z)])){const i=k.indexOf('|'),day=k.slice(0,i),t=k.slice(i+1);let d=mins(x[k]||0,z[k]||0,y[k]||0,s=>s[1]===day&&s[9]===t)-(y[k]||0);if(d>0)out.push([day,t,d]);
    else for(let j=out.length-1;j>=0&&d<0;j--)if(out[j][0]===day&&out[j][1]===t){const n=Math.min(-d,out[j][2]);out[j][2]-=n;d+=n}}return out.filter(e=>e[2]>0)}
const PMERGE={gramL:mergeGram,genkiL:mergeGenki,kanaL:mergeKana,shd:mergeShd,say:mergeSay,wH:mergeHist,kH:mergeHist,
  mock:(l,b,r)=>mergeList(l,b,r,x=>JSON.stringify([x.d,x.lv,x.s]),mine3),            // practice test results
  bd:(l,b,r)=>merge3(l,b,r,(x,y)=>!x||!y?x||y:x<y?x:y),                              // badges: the first day it was earned
  wr:(l,b,r)=>merge3(l,b,r,(x,y)=>!x||!y?x||y:x<y?x:y),                              // months and years already offered: the first day
  steam:(l,b,r)=>merge3(l,b,r,(x,y,z,k)=>k==='g'||k==='b'?merge3(x,z,y,mine3):x),   // Steam games ticked, one at a time
  stp:mergeSet,                                                                       // past Steam hours, one game at a time, so two devices adding the same one add it once
  tdy:mergeSet,                                                                       // titles kept on Today, one at a time
  opn:(l,b,r)=>merge3(l,b,r,nlLater),                             // when each title was last opened: the later time
  rmd:(l,b,r)=>merge3(l,b,r,(x,y)=>Math.max(x||0,y||0)),                             // titles removed everywhere: when
  rsHide:(l,b,r)=>mergeList(l,b,r,x=>x,mine3),                                       // titles left out of reading speed
  srs:mergeSet,mine:mergeSet,rcp:mergeSet,ui:mergeSet,shc:mergeSet};                 // settings, one switch at a time

// How many rows each tab has, asked once each time the app opens.
let gridP=null;
function gridRows(id){if(!gridP||gridP.id!==id){const p=api(`${SHEETS}/${id}?fields=sheets.properties`).then(r=>{const o={};((r&&r.sheets)||[]).forEach(s=>{const q=s.properties||{};if(q.gridProperties)o[q.title]=+q.gridProperties.rowCount||0});return o}).catch(e=>{gridP=null;if(e&&e.auth)throw e;return{}});gridP={id,p}}return gridP.p}
async function push(id,tv,R,L,pn){const days=st.days.filter(r=>r[1]||r[2]||r[3]).map(r=>[r[0],r[1],r[2],r[3]]);
  const lib=[...st.bc.map(b=>[b.t,b.y,b.v,b.r,'',b.u||'',b.st||'',b.lv||'','',b.s||'',b.c||'',b.min||'',b.rt!=null?b.rt:'']),...st.finished.map(f=>{const m=f[3]||{};return[f[2],f[1],'','',f[0]||'Date unknown','','',m.lv||'',m.p||'',m.s||'',m.c||(m.nc?'-':''),m.min||'','']})];
  const LP=proj(st).prof,prof=PK.map(k=>[k,LP[k]]);
  const rs=rsNorm(st.rs).map(r=>[r[0],r[1],r[2],r[3]==='m'?'Manga':'Book',Math.round(r[4]/60*100)/100,r[5],r[6]||'',r[7]||'',r[4]>=60&&r[5]?Math.round(r[5]/(r[4]/60)):'']);
  const ssOn=ssTabOk(id),sr=ssOn?ssNorm(st.ss).map(x=>[x[0],x[1],x[2]?ssClock(x[2]):'',SS_CAT[x[3]],x[4],x[5],x[6],x[2]||'',x[8]||'',x[9]]):[];
  prof.push(['saves',JSON.stringify({tv})]);
  // Rows the sheet has beyond these are emptied in the same write, and 200 more in case another device made a list longer a moment ago.
  // Emptied afterwards, they could be ones another device had just added. Never past the last row the tab has (gridRows).
  const n=R?R.n:[0,0,0,0,0],g=await gridRows(id),pad=(a,t,i,w,h=1)=>{const to=Math.max(n[i],Math.min(Math.max(a.length,n[i])+200,(g[t]||0)-h));while(a.length<to)a.push(Array(w).fill(''))};
  pad(days,'Days',0,4);pad(lib,'Library',1,13);pad(prof,'Profile',2,2,0);pad(rs,'Reading',3,9);if(ssOn)pad(sr,'Sessions',4,10);
  if(pn)await pvAdd(id,tv,L,pn);
  await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[
    {range:'Days!A1',values:[['Date','SRS and Grammar (min)','Listening (min)','Reading (min)'],...days]},
    {range:'Library!A1',values:[['Title','Type','Total','Progress','Finished on','Count by','Status','Level','Pages','Series','Cover','Minutes','Episode minutes'],...lib]},
    {range:'Profile!A1',values:prof},
    {range:'Reading!A1',values:[['Session','Date','Title','Type','Minutes','Characters','Pages','Pages with text','Characters per minute'],...rs]},
    ...(ssOn?[{range:'Sessions!A1',values:[['Session','Date','Start','Activity','Minutes','Title','Source','Start (ms)','End (ms)','Counts toward'],...sr]}]:[])]})});}

// Sheets made before reading speed have no Reading tab, so it's added the first time this device syncs with them.
// Sessions (Stats > History) get a Sessions tab the same way.
async function ensureReadTab(id){if(ls.get(K.rtab)===id&&ls.get(K.stab)===id)return;const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title);
  const add=['Reading','Sessions'].filter(t=>!have.includes(t)).map(title=>({addSheet:{properties:{title,gridProperties:{frozenRowCount:1}}}}));
  if(add.length)await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:add})});
  ls.set(K.rtab,id);ls.set(K.stab,id)}
const ssTabOk=id=>ls.get(K.stab)===id;
let inSync=false;
async function sync(){if(!everSigned()){setSync('local');return}
  if(!tokenOk()){if(rkHas()&&navigator.onLine){if(!rkFail)setSync('busy','Saving…');await renew()}
    if(!tokenOk()){setSync('warn',rkHas()&&!navigator.onLine?'Offline':'Tap to reconnect');return}}
  if(!navigator.onLine){setSync('warn','Offline');return}
  if(syncing){again=true;return}syncing=true;setSync('busy','Saving…');const turnOver=await tabTurn();
  try{const stmP=stmAsk();const had=ls.get(K.sid),rs=had?wasReset(had):Promise.resolve();rs.catch(()=>{});if(!sheetChecked)await rs;const id=await ensureSheet();if(!had)await oldHere(id);
    // A new account: its starter decks and setup come first, before the rest of the first save.
    if(freshSheet){inSync=true;try{await gkStart(wNew)}finally{inSync=false}setTimeout(maybeSetup,0,true)}
    await ensureReadTab(id);try{await srsTabs(id)}catch(e){ls.del(SK2.tab)}const R=freshSheet?null:await pull(id);await rs;if(R&&!R.empty&&!ls.get(K.base))await gkMeet(R);
    if(R){const over=await pvBase(id,R);inSync=true;merge(R,over);quiet=true;refresh();quiet=false;inSync=false;if(window.posPulled)posPulled()}
    {const m=suMissed();if(!R||R.empty||m){inSync=true;try{await gkStart(m)}finally{inSync=false}}}
    setTimeout(maybeSetup,0,!!(R&&R.empty));
    // Steam time goes in after the sheet's, so what another device already collected is known.
    if(stmP){const j=await stmP;inSync=quiet=true;try{if(stmIn(j))refresh()}catch(e){stmAck=[];console.warn('steam',e)}finally{inSync=quiet=false}}
    let L=proj(st),tv=svNote(R),n=pvNext();
    const same=R&&JSON.stringify(L.days)===JSON.stringify(R.days)&&L.rs===JSON.stringify(R.rs)&&(!R.ss||L.ss===JSON.stringify(R.ss))&&L.lib===JSON.stringify({bc:R.bc,fin:R.fin})&&PK.every(k=>R.prof[k]===L.prof[k]);
    if(!same){tv=svNote(R,true);if(R)await pvAdd(id,R.tv||{},pvOf(R),n);await gridRows(id);L=proj(st);n=pvNext();await push(id,tv,R,L,n)}
    // What this device last had is kept too, before the new one takes its place. After a write, it was kept already (push).
    const was=baseProj(),w=was.tv;if(w&&!was.pv&&JSON.stringify(w)!==JSON.stringify(tv))await pvAdd(id,w,was,was.n);
    ls.set(K.base,JSON.stringify(Object.assign({},L,{tv,n},!same&&n?{pv:1}:{})));stmGot();try{await srsSync(id)}catch(e){if(e&&e.auth)throw e;console.warn('cards sync',e)}try{await mnSync(id)}catch(e){if(e&&e.auth)throw e;console.warn('mining sync',e)}try{await snSync(id)}catch(e){if(e&&e.auth)throw e;console.warn('sentences sync',e)}try{await clSync()}catch(e){if(e&&e.auth)throw e;console.warn('line audio sync',e)}try{await subFileSync(id)}catch(e){if(e&&e.auth)throw e;console.warn('subtitles sync',e)}try{await mFxSync(id)}catch(e){if(e&&e.auth)throw e;console.warn('text fixes sync',e)}try{await mtSync(id)}catch(e){if(e&&e.auth)throw e;console.warn('met words sync',e)}await cardSync();ls.set(K.last,String(Date.now()));setSync('ok','Saved');acct();try{srsMeName()}catch(e){}}
  catch(e){inSync=false;gridP=null;if(/Reading|Sessions/.test(String(e&&e.message))){ls.del(K.rtab);ls.del(K.stab)}if(e&&e.reset)resetSeen(e.reset);else if(e&&e.auth)setSync('warn','Tap to reconnect');else if(!navigator.onLine)setSync('warn','Offline');else{lastErr=String(e&&e.message||e);setSync('bad','Sync problem')}}
  turnOver();syncing=false;if(again){again=false;sync()}}

function afterSave(){if(inSync||!everSigned())return;if(!localChanged())return;
  if(!live()){setSync('warn','Tap to reconnect');return}
  clearTimeout(syncTimer);syncTimer=setTimeout(sync,1200);setSync('busy','Saving…')}

function setSync(state,txt){syncState=state;const b=$('sync');if(!b)return;
  b.className='sync '+state;const gr=$('gear');if(gr)gr.dataset.sync=state;b.querySelector('span').textContent=state==='local'?'Not signed in':txt||'';try{setVals()}catch(e){}
  b.title=state==='bad'&&lastErr?lastErr:'';b.setAttribute('aria-label','Sync: '+(state==='local'?'not signed in':txt||state));
  const rb=$('rebar');if(rb){const show=state==='warn'&&everSigned()&&!(rkHas()&&!navigator.onLine);rb.hidden=!show;if(show)$('rebarTxt').textContent=localChanged()?'Your Google sign-in expired, so your latest changes are only on this device.':'Your Google sign-in expired. Reconnect to get changes from your other devices.'}acct()}

// Before v404, signing out left cards and mined words in the browser. The first time an account signs in where some are left, it's asked about them,
// so they don't go into its sheet unseen.
async function oldHere(id){const was=(ls.get(SK2.tab)||'').split('|')[0];if(!was||was===id)return;await SR.ready;await mnLoad();const n=sLive().length,m=MN.w.size;if(!n&&!m)return;
  if(!confirm(`This browser still has ${cnt(n,'card')} and ${cnt(m,'mined word')} from an account that signed out here before.\n\nOK: remove them from this browser. What that account saved stays in its own sheet.\n\nCancel: add them to the account you just signed in to.`))return;
  await wipeDb('tsumiage-srs');await wipeDb('tsumiage-mine');await wipeDb('tsumiage-sent');await wipeDb('tsumiage-vid');await wipeDb('tsumiage-met');const keep=new Set([STORE,WHO,...Object.values(K),...['-setup','-touroffer','-cls','-devid',...Object.values(UIK)].map(k=>STORE+k)]);
  wipeLs(k=>keep.has(k));location.reload();return new Promise(()=>{})}
const cnt=(n,w)=>n.toLocaleString()+' '+w+(n===1?'':'s');
// ---------- Reset ----------
// Resetting puts the account's sheet in the Drive trash, marked with when (tsumiageReset), and starts an empty one (tsumiageFrom). Then this device is
// cleared and signed out. A new sheet, rather than emptying the old one, means a device that's still open, or offline for a month, can't write its
// old copy back: it's still on the old sheet, sees the mark (or finds that sheet gone and the new one in its place) and clears itself.
// Sharing with the teacher stops first, since the summary is on Tsumiage's server and not in the sheet.
async function wasReset(id){let f=null;try{f=await api(`${DRV}${id}?fields=trashed,appProperties`)}catch(e){if(!/^404/.test(String(e&&e.message)))throw e}
  const at=+((f&&f.appProperties)||{}).tsumiageReset;if(at)throw{reset:at}}
async function resetSheet(){const id=ls.get(K.sid),at=String(Date.now()),mark=x=>api(DRV+x,{method:'PATCH',body:JSON.stringify({name:'Tsumiage (reset '+key(today())+')',trashed:true,appProperties:{tsumiageApp:'reset',tsumiageReset:at}})});
  if((st.shc||{}).on){await cloud('/share',{method:'DELETE'});await tchSheet(false)}
  if(stmOn())await stmCall('/link',{method:'DELETE'});
  await clTrash();
  const q=encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false and 'me' in owners and appProperties has { key='tsumiageApp' and value='1' }"),l=await api(`${DRV.slice(0,-1)}?q=${q}&fields=files(id)&pageSize=100`);
  for(const f of(l&&l.files)||[])if(f.id!==id)await mark(f.id);
  await newSheet({tsumiageFrom:at});if(id)await mark(id)}
async function resetAsk(){const b=$('rsGo'),signed=everSigned();if(b.disabled)return;say('exSt','');
  if(signed&&(!live()||!navigator.onLine)){say('exSt',navigator.onLine?'Your Google sign-in expired. Reconnect first, so your sheet is reset too.':"You're offline. Your sheet can be reset once you're back online.",true);return}
  let f=0;b.disabled=true;b.textContent='Checking…';
  try{if(signed){await syncDone();if(syncState!=='ok'){say('exSt',"Couldn't reach your sheet, so nothing was reset. Try again in a moment.",true);return}}await SR.ready;await mnLoad();f=await filesHere()}finally{b.disabled=false;b.textContent='Reset account'}
  const B={data:st,cards:sLive(),reviews:[...SR.revs.values()],mined:[...MN.w.values()]},c=bkSaysC(B),jeff=signed&&lbIsJeff===true;
  const sh=lsheet(`<h3>Reset your account?<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0 0 6px">This erases everything, and you start over:</p>
    <ul class="rslist"><li>${bkSays(B)}</li>${c.length?`<li>${listed(c)}</li>`:''}<li>Your settings, badges, and kana and grammar progress</li>${f?`<li>${f===1?'1 book or manga file':f+' book and manga files'} saved in this browser</li>`:''}</ul>
    ${signed?`<p class="mute small" style="margin:0 0 12px">You'll be signed out, and your other devices clear themselves when they're next online.${(st.shc||{}).on?' Sharing with Jeff stops.':''}${stmOn()?' Steam is disconnected.':''} Your sheet and recorded lines go to the trash in your Google Drive, and Google deletes them for good after 30 days.${drvList().some(e=>e.o)?' Books and manga you saved to your Drive stay there.':''}${jeff?' Your class list and class settings stay.':''}</p>`:''}
    <div class="acctbtns"><button type="button" id="rsBk">Download a backup</button></div><p id="rsSt" class="mute small" style="margin:6px 0 0" role="status"></p>
    <label class="chkrow"><input type="checkbox" id="rsOk" data-nofocus><span>I have a backup, or I don't need one</span></label>
    <div class="obnav"><button type="button" data-close>Cancel</button><button type="button" class="danger" id="rsDo" disabled>Reset account</button></div>`,async e=>{const t=e.target;
      if(t.id==='rsOk')$('rsDo').disabled=!t.checked;
      if(t.id==='rsBk'){t.disabled=true;try{await bkSave();say('rsSt','Backup downloaded. You can restore it after you sign in again.')}catch(x){say('rsSt',"Couldn't make the backup. Try again.",true)}t.disabled=false}
      if(t.id==='rsDo'){[...sh.el.querySelectorAll('button,input')].forEach(x=>x.disabled=true);t.textContent='Resetting…';
        const end=Date.now()+20e3;while(syncing&&Date.now()<end)await new Promise(r=>setTimeout(r,150));syncing=true;const over=await tabTurn();
        try{if(signed)await resetSheet()}catch(x){console.warn('reset',x);over();syncing=false;[...sh.el.querySelectorAll('button,input')].forEach(y=>y.disabled=false);t.textContent='Reset account';
          say('rsSt',x&&x.auth?'Your Google sign-in expired. Close this, reconnect, and try again.':"Couldn't finish, so nothing in this browser was erased. Check your connection and try again.",true);return}
        wipeHere(signed?'Your account was reset. Sign in to start again.':'Everything was erased. You can start again.')}});}
$('rsGo').onclick=resetAsk;
// This device finds out that the account was reset on another one. With nothing unsaved it clears itself. Otherwise it stops syncing and asks first.
let resetAt=0,resetBusy=false,resetTold=false;
async function resetSeen(at){resetAt=at;setSync('bad','Account reset');if(resetBusy)return;resetBusy=true;try{const un=await unsaved(),day=new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric'});
    if(!un.length){wipeHere(`Your account was reset on another device on ${day}, so this one was cleared too. Sign in to start again.`);return}
    if(resetTold||document.querySelector('.lscrim'))return;resetTold=true;
    lsheet(`<h3>Your account was reset<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0 0 10px">It was reset on another device on ${day}. This device still has things that never reached your sheet: ${listed(un)}.</p>
      <p style="margin:0">To keep them, download a backup first. You can restore it after you sign in again.</p><p id="rsSt" class="mute small" style="margin:6px 0 0" role="status"></p>
      <div class="obnav"><button type="button" id="rsBk">Save a backup</button><button type="button" class="danger" id="rsClr">Clear this device</button></div>`,async e=>{
        if(e.target.id==='rsBk'){try{await bkSave();say('rsSt','Backup downloaded.')}catch(x){say('rsSt',"Couldn't make the backup. Try again.",true)}}
        if(e.target.id==='rsClr')wipeHere('This device was cleared. Sign in to start again.')})}
  finally{resetBusy=false}}
// What this device has that its account's sheet doesn't yet, in words. Empty when everything is saved.
async function unsaved(){const out=[];await SR.ready;await mnLoad();const id=ls.get(K.sid)||'',at=k=>+ls.get(k)||0,add=(n,w)=>{if(n)out.push(cnt(n,w))};
  if(localChanged())out.push('changes to your log or settings');if(DEVN.some(n=>devStr(n)==='"__big"'))out.push('a list too long for your sheet');
  add([...SR.cards.values()].filter(c=>(+c.u||0)>at(OKC)).length,'card');add([...SR.revs.values()].filter(r=>!r.sent).length,'review');
  add([...MN.w.values()].filter(r=>r.ns||ls.get(STORE+'-mntab')!==id).length,'mined word');add(await snUnsent(),'sentence');add(await clUnsent(),'recorded line');add(Object.values(mFxAll()).filter(f=>f.u>at(OKF)).length,'manga text fix'.replace('fix','correction'));
  let B={};try{B=JSON.parse(ls.get(SUBB+id)||'{}')||{}}catch(e){}add(Object.entries(subAll()).filter(([v,o])=>+o.at!==B[v]).length,'subtitle file');
  if(st.timer&&(!st.timer.pod||st.timer.start||st.timer.acc>=6e4))out.push('the timer that\'s running');return out}
const listed=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
// Saves what's here and waits until it's done, a minute at most.
async function syncDone(){const end=Date.now()+60e3,nap=()=>new Promise(r=>setTimeout(r,150));clearTimeout(syncTimer);while(syncing&&Date.now()<end)await nap();
  await Promise.race([sync(),new Promise(r=>setTimeout(r,Math.max(0,end-Date.now())))]);while((syncing||again)&&Date.now()<end)await nap()}
// Books and manga the person added here. Their files are only in this browser.
// off: only those with no copy in Google Drive.
async function filesHere(off){try{const [a,b]=await Promise.all([rMetaAll(),mMetaAll()]);return[...a,...b].filter(m=>!/^(az|wp|tdk):/.test(m.id)&&!(off&&sdHas(m))).length}catch(e){return 0}}
async function connect(first){try{await requestToken(first);$('welcome').hidden=true;await sync();pshDraw();if(first&&!syncing)maybeSetup()}catch(e){signErr(e)}}
function signErr(e){if(e&&(e.type==='popup_closed'||e.error==='access_denied'))banner('Sign-in was canceled. Your log is still saved on this device.',true);
    else if(e&&e.type==='popup_failed_to_open')banner('Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.',true);
    else if(!(e&&e.message==='gis'))banner('Could not sign in. Try again in a moment.',true)}
// Sharing with the teacher is all or nothing: the progress summary (share.js) and the whole log sheet, view only, go together.
// Uses Drive permissions on the app's own files, which drive.file allows.
const TEACHER='jeffatljapanese@gmail.com',DRV='https://www.googleapis.com/drive/v3/files/';
// Tsumiage's Cloudflare Worker (cloudflare/tsumiage.js): sharing with Jeff and the class leaderboard go through it. Empty hides those parts.
// #cloud=https://... in the address uses another Worker, for testing on localhost only: on the live site, a link like that could hand the person's Google sign-in to someone else.
const CLOUD_URL='https://tsumiage.jeffdsalazar-f71.workers.dev';
const cloudBase=()=>{const h=location.hostname==='localhost'&&(location.hash.match(/cloud=([^&]+)/)||[])[1];return(h?decodeURIComponent(h):CLOUD_URL).replace(/\/+$/,'')};
async function cloud(path,opt={},base=cloudBase()){if(!tokenOk()&&!(await renew()))throw{auth:true};await whoOk();
  const r=await fetch(base+path,Object.assign({},opt,{headers:{Authorization:'Bearer '+tok.t,'Content-Type':'application/json'}}));let j={};try{j=await r.json()}catch(e){}
  if(r.status===401)throw{auth:true};if(!r.ok)throw new Error(r.status+' '+(j.err||''));return j}
// The teacher's own sheet has nothing to share or stop sharing: it's theirs already.
async function tchSheet(on){const id=ls.get(K.sid);if(!id)return;const r=await api(`${DRV}${id}/permissions?fields=permissions(id,emailAddress,role)`),p=((r&&r.permissions)||[]).find(p=>(p.emailAddress||'').toLowerCase()===TEACHER);if(p&&p.role==='owner')return;
  if(on&&!p)await api(`${DRV}${id}/permissions?sendNotificationEmail=false`,{method:'POST',body:JSON.stringify({role:'reader',type:'user',emailAddress:TEACHER})});
  else if(!on&&p)await api(`${DRV}${id}/permissions/${p.id}`,{method:'DELETE'})}
// Settings save the moment they change. A short "Saved" note confirms it, so nobody looks for a Save button.
// The note sits at the top of the screen, above Settings, so a phone keyboard can't cover it, and it stays up for its moment
// when Settings closes right after a change (a typed number saves when you leave the box, which a tap on × does).
// Sharing, imports and backups show their own messages, so they're left out.
let setSavedT=0;
$('settings').addEventListener('change',e=>{const t=e.target;if(!t.matches('input,select')||t.type==='file'||t.id==='setQ')return;
  if(t.closest('#pshSet,#viewSet,#dataSet,#extSet,#instSet')||e.composedPath().includes($('stmBox')))return; // a Steam tick redraws its row, so it's no longer in the page here
  const m=$('setSaved');m.hidden=false;clearTimeout(setSavedT);setSavedT=setTimeout(()=>{m.hidden=true},1800)});
// Settings is one fold per area, all closed when it opens. setGo opens it at one place: that fold (and any it sits in) open, scrolled to.
function openSettings(){sqClear();$('srsRsSt').textContent=$('mnResetSt').textContent='';document.querySelectorAll('#settings .setfold,#settings .how').forEach(d=>{d.open=false});acct();try{srsSetFill();sSetMore()}catch(e){}$('settings').hidden=false;$('settings').querySelector('.scard').scrollTop=0;$('setClose').focus();$('ytSet').hidden=matchMedia('(any-pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;pshDraw(true);try{clSetDraw();clLoad(false)}catch(e){}try{stmDraw()}catch(e){}setVals()}
function setGo(id){openSettings();const t=$(id);if(!t)return;for(let d=t;d;d=d.parentElement)if(d.matches('.setfold'))d.open=true;t.scrollIntoView({block:'start'})}
// One fold open at a time: opening one closes the others beside it, never the one it sits in. What's inside a closed fold stays as it was left.
// The name that was pressed keeps its place on screen when a fold above it closes, unless Settings is already at its top.
$('settings').addEventListener('click',e=>{const s=e.target.closest('summary'),d=s&&s.parentElement;if(!d)return;if(sqWas){if(d.matches('.sarea'))e.preventDefault();return}if(d.open)return;e.preventDefault();
  const y=s.getBoundingClientRect().top,up=d.parentElement.closest('details'),c=$('settings').querySelector('.scard'),a=document.activeElement;
  const o=[...c.querySelectorAll('details[open]')].filter(x=>x.parentElement.closest('details')===up);
  // Leaving a box saves what was typed in it, so leave it before its fold closes.
  if(a&&o.some(x=>x.contains(a)))a.blur();
  o.forEach(x=>{x.open=false});d.open=true;setVals();mvRide(()=>{c.scrollTop+=s.getBoundingClientRect().top-y})});
// The line under each closed fold's name: what's set in it now. Drawn whenever Settings is open and something in it may have changed.
const SETV={
  sfRev:()=>{const p=sPref();return`${p.nw} new a day, ${p.mx?p.mx+(+p.mx===1?' review':' reviews'):'no review limit'}, ${Math.round(p.ret*100)}% recall`},
  sfKanji:()=>sPref().kf?'New words wait for their kanji':"New words don't wait for their kanji",
  sfGoal:()=>{const h=wGoalH(),r=+st.rgoal||0;return[dGoal()?dGoal()+' min a day':'',h?wGoalV()+(h===1?' hour':' hours')+' a week':'',r?r.toLocaleString('en-US')+' characters a week':''].filter(Boolean).join(', ')||'No goals set'},
  sfLook:()=>{const on=i=>{const b=document.querySelector(`#${i} [aria-pressed=true]`);return b?b.textContent:''};return[on('thStyle'),on('thTime').toLowerCase(),gWinOn('jing')?'':'jingles off',gWinOn('bal')?'':'badge alerts off',gWinOn('anim')?'':'animations off'].filter(Boolean).join(', ')},
  sfKana:()=>`Kana tab ${$('kanaTabSet').checked?'shown':'hidden'}`,
  sfRead:()=>['Dictionary popup '+(dOn()?'on':'off'),mnSay1()].filter(Boolean).join(', '),
  sfSteam:()=>{if(!stmOn())return'Not connected';const n=Object.keys(stmG()).length,s=stmSt();return s.hid&&n?['Steam is hiding your games',1]:n?`${n} ${n===1?'game':'games'} ticked`:'Connected, no games ticked yet'},
  extSet:()=>$('extOn').hidden?'Not on in this browser':'On in this browser',
  sfLevel:()=>{const w=+st.words||0;return`${w.toLocaleString()} ${w===1?'word':'words'}, ${(+st.kanji||0).toLocaleString()} kanji, learning path ${st.noPath?'hidden':'shown'}`},
  sfShare:()=>{if(!everSigned()||!ls.get(K.sid))return'Sign in to share';const c=st.shc||{};return c.on?'Shared with Jeff'+(c.lb?', on the leaderboard':''):'Not shared'},
  viewSet:()=>{const d=lbData,on=d?d.on:lbOnNow;return[on==null?'':'Leaderboard '+(on?'on':'off'),d&&d.goal?`goal ${d.goal.toLocaleString()} ${d.goal===1?'hour':'hours'} a week`:'',clK.ok&&clK.l.length?`${clK.l.length} in the library`:''].filter(Boolean).join(', ')||'Leaderboard, goal and library'},
  sfAcct:()=>{const last=+ls.get(K.last)||0;return!everSigned()?'Not signed in, saved on this device only':!live()?['Sign-in expired, reconnect to sync',1]:syncState==='bad'?['Sync problem',1]:syncState==='warn'?'Offline, will sync later':syncState==='busy'?'Saving…':'Synced'+(last?' '+ago(last):'')}};
function setVals(){const s=$('settings');if(!s||s.hidden)return;try{mnSetFill()}catch(e){}
  for(const k in SETV){let v='';try{v=SETV[k]()}catch(e){}const[t,bad]=Array.isArray(v)?v:[v],el=$(k).querySelector('.sval');if(el.textContent!==t)el.textContent=t;el.classList.toggle('bad',!!bad)}}
['change','click'].forEach(n=>$('settings').addEventListener(n,()=>setTimeout(setVals,0)));
// Search in Settings. Every word typed has to start a word in the setting, its explanation, or the name of the area or fold it's in. Matches stay where they are in the
// page, each under its area's name, and the rest gets the class sqh, so what the app itself hides on this device or account (hidden) is never brought up.
// sqWas: the folds that were open and how far down it was before the search, put back when the box is emptied. null: no search.
let sqWas=null;
const sqSkip='[hidden],.ipan,ol,pre,.pshwhat>:not(summary)';
const sqTxt=n=>n.nodeType===3?n.data:n.nodeType!==1||n.matches(sqSkip)?'':(n.matches('select,input')?(n.getAttribute('aria-label')||'')+' ':'')+[...n.childNodes].map(sqTxt).join(n.matches('span,b')?'':' ');
// A setting is its label with what follows it, up to the next one.
function sqUnits(box){const out=[];let h=null,u=null;for(const e of box.children){if(e.matches('summary'))continue;
    if(e.matches('h4.ssub')){h=e;u=null;continue}
    if(e.matches('.setfold')){out.push({h,els:[e],fold:e});u=null;continue}
    if(!u||e.matches('.srsl,.chkrow,.throw,.srsfit,#wvRow,#kvRow,[data-sq]'))out.push(u={h,els:[e]});else u.els.push(e)}
  return out}
function sqBox(box,name,ws){let any=false,deep=false;const hs=new Map();
  for(const u of sqUnits(box)){const nm=name+' '+(u.h?sqTxt(u.h):'');let r;
    if(u.fold){const sm=u.fold.querySelector('summary'),big=sqUnits(u.fold).length>1,t=sm.querySelector('span'),lab=big?t.firstChild.data:sqTxt(sm);
      r=u.fold.hidden?[false,false]:sqBox(u.fold,nm+' '+lab,ws);u.fold.open=r[1];
      if(!r[0]&&!u.fold.hidden&&sqHit(nm+' '+sqTxt(sm),ws))r=[true,false],u.fold.querySelectorAll('.sqh').forEach(e=>e.classList.remove('sqh'))}
    else{const own=u.els.map(sqTxt).join(' ');r=[!!own.trim()&&sqHit(nm+' '+own,ws),false];r[1]=r[0]&&!sqHit(nm,ws)}
    u.els.forEach(e=>e.classList.toggle('sqh',!r[0]));if(u.h)hs.set(u.h,hs.get(u.h)||r[0]);any=any||r[0];deep=deep||r[1]}
  hs.forEach((on,h)=>h.classList.toggle('sqh',!on));return[any,deep]}
const sqWords=s=>s.toLowerCase().replace(/[\u2018\u2019]/g,"'").split(/\s+/).filter(Boolean).map(w=>w.length<4||/ss$/.test(w)?w:w.replace(/(ch|sh|x|ss)es$/,'$1').replace(/s$/,''));
function sqHit(t,ws){t=t.toLowerCase().replace(/[\u2018\u2019]/g,"'");return ws.every(w=>{for(let i=t.indexOf(w);i>=0;i=t.indexOf(w,i+1))if(!i||!/[a-z0-9]/.test(w[0])||!/[a-z0-9]/.test(t[i-1]))return true;return false})}
function sqClear(){const c=$('settings').querySelector('.scard');$('setQ').value='';$('setNo').hidden=true;if(!sqWas)return;const w=sqWas;sqWas=null;c.classList.remove('sq');
  c.querySelectorAll('.sqh').forEach(e=>e.classList.remove('sqh'));c.querySelectorAll('.sarea>summary').forEach(s=>s.removeAttribute('tabindex'));c.querySelectorAll('details').forEach(d=>{d.open=w.open.has(d)});setVals();c.scrollTop=w.top}
$('setQ').oninput=()=>{const c=$('settings').querySelector('.scard'),q=$('setQ').value.trim(),ws=sqWords(q);if(!ws.length)return sqClear();
  if(!sqWas){sqWas={open:new Set(c.querySelectorAll('details[open]')),top:c.scrollTop};c.classList.add('sq');c.querySelectorAll('.sarea>summary').forEach(s=>{s.tabIndex=-1})}
  let any=false;for(const a of c.querySelectorAll(':scope>.sarea,:scope>.setend')){const nm=a.matches('.sarea')?sqTxt(a.querySelector('h3')):'';let on=false;
    if(!a.hidden)for(const s of a.matches('.sarea')?a.querySelectorAll(':scope>.sset'):[a]){const r=!s.hidden&&sqBox(s,nm,ws)[0];if(s!==a)s.classList.toggle('sqh',!r);on=on||r}
    a.classList.toggle('sqh',!on);if(a.matches('.sarea'))a.open=on;any=any||on}
  $('setNo').hidden=any;$('setNo').textContent=any?'':'No settings match that.';c.scrollTop=0};
// Enter puts a phone's keyboard away. Esc empties the box first, and closes Settings the next time.
$('setQ').onkeydown=e=>{if(e.key==='Enter')e.target.blur();else if(e.key==='Escape'&&e.target.value){e.preventDefault();e.stopPropagation();sqClear()}};
function closeSettings(){$('settings').hidden=true}
$('sync').onclick=()=>{resetTold=false;if(!everSigned())setGo('sfAcct');else if(!live())connect(false);else{setSync('busy','Saving…');sync()}};
$('gear').onclick=()=>{openSettings();tourAuto('set')};
// The SRS tab's Review settings link opens Settings at Reviews, so review settings are one tap from where you review.
$('srsSetGo').onclick=()=>setGo('sfRev');$('setClose').onclick=closeSettings;
$('settings').onclick=e=>{if(bgTap(e,$('settings')))closeSettings()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!$('settings').hidden&&!document.querySelector('.lscrim:not([hidden])')){e.stopImmediatePropagation();closeSettings()}});
$('wSign').onclick=()=>{wNew=true;connect(true)};
$('wLocal').onclick=()=>{ls.set(K.local,'1');$('welcome').hidden=true;gkStart();maybeSetup(true)};
$('aSign').onclick=()=>connect(!everSigned());
// The same button where signing in is the next step: Sharing, and the imports that read from Drive.
document.addEventListener('click',async e=>{const b=e.target.closest('[data-sign]');if(!b||b.disabled)return;b.disabled=true;await connect(!everSigned());b.disabled=false;if(!tokenOk())return;pshDraw();const p=b.closest('#csvPrev,#mkPickSt');if(p)p.textContent=''});
$('rebarGo').onclick=()=>connect(false);
$('aSync').onclick=()=>{resetTold=false;if(!live())connect(false);else sync()};
// Signing out forgets this device's keys. It doesn't cancel the access at Google, because Google can only cancel it for every device at once.
// First everything is saved to the sheet. Anything that couldn't be is named, so nothing is lost without a word.
$('aOut').onclick=async()=>{const b=$('aOut');if(b.disabled)return;b.disabled=true;b.textContent='Checking…';let un=[],f=0,o=0;
  try{if(live()&&navigator.onLine){await syncDone();await rmRun()}un=await unsaved();f=await filesHere();o=await filesHere(true)}catch(e){un=['your latest changes']}finally{b.disabled=false;b.textContent='Sign out'}
  const files=f?`\n\n${f===1?'The book or manga file':'The '+f+' book and manga files'} saved in this browser will be removed too. ${o===f?`You'd add ${f===1?'it':'them'} again.`:(o?`${o===1?`1 isn't`:`${o} aren't`} in your Google Drive, so you'd add ${o===1?'it':'them'} again. `:'')+`${o?'The rest':f===1?'It':'They'} can be opened from your Drive once you sign in again.`}`:'',
    con=[['-jx','Jiten'],['-wk','WaniKani']].filter(x=>ls.get(STORE+x[0])).map(x=>x[1]),more=files+(con.length?`\n\nYou'd connect ${listed(con)} again too.`:'');
  if(!confirm(un.length?`Sign out and lose what isn't saved?\n\nNot in your Google Sheet yet: ${listed(un)}. If you sign out now, that's gone for good.\n\nTo keep it, press Cancel, then ${un.length===1&&/^the timer/.test(un[0])?'save the timer':!navigator.onLine?'sign out once you\'re online':live()?'press Sync now':'press Reconnect to Google'}.${more}`
    :`Sign out?\n\nEverything is saved in your Google Sheet. This browser's copy will be cleared: your log, cards, reviews and mined words.${more}`))return;
  try{if(tok&&window.google&&!signOn&&!rkHas())google.accounts.oauth2.revoke(tok.t,()=>{})}catch(e){}
  wipeHere()};
function ago(t){const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+(m===1?' minute ago':' minutes ago'):Math.round(m/60)<24?Math.round(m/60)+' hours ago':new Date(t).toLocaleDateString()}
function acct(){const s=ls.get(K.sid),signed=everSigned(),fresh=live(),last=+ls.get(K.last)||0;
  $('aSign').hidden=signed&&fresh;$('aSign').textContent=signed?'Reconnect to Google':'Sign in with Google';
  $('aSync').hidden=!(signed&&fresh&&(syncState==='bad'||syncState==='warn'));
  $('aOut').hidden=$('acctSheet').hidden=!signed;$('aSheet').hidden=!s;if(s)$('aSheet').href='https://docs.google.com/spreadsheets/d/'+s+'/edit';
  const w=signed&&whoGet(),wt=w&&w.e?(fresh?'Signed in as ':'Last signed in as ')+w.e:'';$('acctWho').textContent=wt;$('acctWho').hidden=!wt; // from this device only, so it shows offline too
  $('acctTxt').textContent=!signed?'Not signed in. Your log is saved on this device only. Sign in to save it to your Google Drive and use it on other devices.'
    :!fresh?'Your Google sign-in expired. Reconnect to keep syncing. Nothing is lost, and anything you log now will sync after you reconnect.'
    :resetAt?'Your account was reset on another device, and this one still has changes that were never saved. Tap Sync now to see your choices.'
    :syncState==='bad'?'The last sync failed. Tap Sync now to try again.'
    :syncState==='warn'?'You\'re offline. Anything you log will sync when you\'re back online.'
    :syncState==='busy'?'Saving to your Google Drive…'
    :'Saved to your Google Drive'+(last?', '+ago(last):'')+'. Syncs across your devices.';setVals()}
// ---------- install ----------
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('aInstall').hidden=false;$('instSet').hidden=false});
$('aInstall').onclick=async()=>{if(!deferred)return;deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;$('aInstall').hidden=true;$('instSet').hidden=$('iosTip').hidden&&$('ffTip').hidden};
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
$('iosTip').hidden=!(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!standalone);
// Safari erases what a page saved when it isn't opened for a week. An app on the Home Screen is spared, and so is anyone who signed in, since their sheet has it all.
$('safWeek').hidden=!!standalone||!(/iphone|ipad|ipod/i.test(navigator.userAgent)||/^((?!Chrom|Android|Edg|OPR|Firefox).)*Safari/.test(navigator.userAgent));
// Asks the browser to keep what's saved here (books, manga, cards) when the device runs low on room. Firefox would ask the person, so it's left out there.
try{if(!/Firefox/.test(navigator.userAgent)&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
// Firefox on Android never offers the Install button, but its own menu installs the app.
$('ffTip').hidden=!(/Android/.test(navigator.userAgent)&&/Firefox\//.test(navigator.userAgent)&&!standalone);
if(!$('iosTip').hidden||!$('ffTip').hidden)$('instSet').hidden=false;
// ---------- updates ----------
// A new version loads on its own when the app is opened or brought back (within 20 seconds of that), unless something is open
// that a reload would cut into: a review, drill or Conjugation, the book or manga reader (also while it's still opening), a video or scene, shadowing, a kana lesson or test,
// Game text, half-typed text, the small timer window, Google's sign-in, Settings or a sheet, a note with Undo, a sync, or a download from Google Drive.
// Then the New version toast stays, and it loads the next time the app comes back, or sooner once the app is at rest:
// While the app stays in view it looks for a new version every 15 minutes (UPLOOK; the look itself is about 1 KB), without a note. A look that failed is tried again after 2 minutes. A new version that's
// waiting loads once nothing is open and nobody has touched the app for a minute (upRest). The page comes back on the same tab, at the same place, with the
// same folds open (upGo, upBackTo). WHAT A RELOAD WOULD LOSE goes in upBusy when it's something being done, in upRest when it's only something left on the page.
// A new version that another tab loads takes over every open tab. A tab with something open doesn't reload then either (upNow): it waits the same way.
// A page that was reloaded with a manga, book or video open brings it back by itself (reopen.js). Until it's touched, and in the first 10 seconds,
// the new version may load under it: it comes back once more at the same place. Without this, one reload kept the old version.
let upWait=null,upNow=false,upMine=false,upBack=Date.now(),upT=0,upUse=false;const upAt=Date.now();
for(const e of ['pointerdown','keydown','wheel'])addEventListener(e,()=>{upUse=true},{capture:true,passive:true});
function upOpen(){const o=rd||mg||sc||yt;return !!(o||opN||opWait)&&(upUse||Date.now()-upAt>1e4||!(opWait||o&&o===opOwn))}
function upBusy(){try{return !!(tourOn||sv||upOpen()||sh||pod||gm||outWin||outPend||tcWait||syncing||lnAsking||upTyped()||(typeof drvDl!=='undefined'&&(drvDl.size||clCov||clGo))||(typeof gFsOn==='function'&&gFsOn())||(!$('p-kana').hidden&&kV.v!=='home')||!$('settings').hidden||document.querySelector('.lscrim,.wrst,.svnote:not(.mnnote)'))}catch(e){return true}}
const upDo=()=>{if(upNow)upGo();else if(upWait)upWait.postMessage('skip')};
const UPLOOK=15*6e4,UPREST=6e4;
// upAct: the last touch, key, mouse move or scroll, and the last thing the page fetched or saved, so work that goes on by itself counts too. upNet: what's still being fetched.
let upAct=Date.now(),upNet=0,upLast=Date.now(),upSoft=false,upXY='';
for(const e of ['pointerdown','pointerup','keydown','wheel','touchmove','scroll','input'])addEventListener(e,()=>{upAct=Date.now()},{capture:true,passive:true});
// Browsers also send a mouse move when the page changes under a mouse that's lying still.
addEventListener('pointermove',e=>{const p=e.screenX+','+e.screenY;if(p!==upXY){upXY=p;upAct=Date.now()}},{capture:true,passive:true});
{const f=window.fetch;if(f)window.fetch=function(...a){upNet++;upAct=Date.now();const p=f.apply(this,a),d=()=>{upNet--;upAct=Date.now()};p.then(d,d);return p};
  const D=window.IDBDatabase&&IDBDatabase.prototype;if(D){const t=D.transaction;D.transaction=function(...a){if(a[1]==='readwrite')upAct=Date.now();return t.apply(this,a)}}}
// Fields someone changed and that are still on the page that way: half-typed text (in upBusy), and with all, a menu or a tick too. upTx: what each held before.
const upTx=new WeakMap(),upFld=t=>t&&t.matches&&t.matches('input,select,textarea'),upChk=t=>/^(checkbox|radio)$/.test(t.type),upVal=t=>upChk(t)?t.checked:t.value;
addEventListener('focusin',e=>{const t=e.target;if(upFld(t)&&!upTx.has(t))upTx.set(t,upVal(t))},true);
addEventListener('input',e=>{const t=e.target;if(upFld(t)&&!upTx.has(t))upTx.set(t,upChk(t)?!t.checked:'')},true);
const upSeen=e=>e.getClientRects().length>0;
function upTyped(all){for(const e of document.querySelectorAll(all?'input,select,textarea':'input:not([type=checkbox],[type=radio],[type=date]),textarea'))if(upTx.has(e)&&upVal(e)!==upTx.get(e)&&e.type!=='range'&&upSeen(e))return true;return false}
const upSound=()=>[...document.querySelectorAll('audio,video'),vvE,CL.a].some(a=>a&&!a.paused&&!a.ended)||!!(window.speechSynthesis&&speechSynthesis.speaking);
// Everything saved: the log in this browser, and in the sheet while Google can be reached.
function upSaved(){if(TAB.body!==JSON.stringify(st)){save();if(TAB.body!==JSON.stringify(st))return false}return!(everSigned()&&tokenOk()&&localChanged())}
// At rest: in view, online, untouched for a minute, and nothing on the page that a reload wouldn't bring back. bkWant (back.js) counts all that back would close.
function upRest(){try{return document.visibilityState==='visible'&&navigator.onLine&&!upNet&&Date.now()-upAct>=UPREST&&!upBusy()&&!upTyped(true)&&bkWant()<=(bkTab()==='today'?0:1)
  &&!(st.timer&&st.timer.start||document.fullscreenElement||SD.run||dv||imp||csv||jp||tg||nat||tt||wkPick||hiFind||hiDays!==21||mnMore||swOpen||gkShown>100||YC.sel||YC.q||YC.n>100||ycFn()||YC.sort||$('date').value!==key(today()))
  &&!$('banner').classList.contains('on')&&![...document.querySelectorAll('.undobar,.dlk,.kncheer,.svlv,#welcome')].some(upSeen)&&!upSound()&&upSaved()}catch(e){return false}}
// Whether a new version may load now: soon after opening or coming back unless something is open, later only at rest. more: the moment the new version needs to take over.
const upCan=(more=0)=>Date.now()-upBack<=20000+more?!upBusy():upRest();
// Reloads, and leaves a note for the page that comes next: the tab, how far down, which folds were open, and the filters.
const UPK=STORE+'-upb',upKey=d=>d.id||(d.querySelector('summary')||d).textContent.trim().slice(0,80),upFolds=()=>[...document.querySelectorAll('.panel:not([hidden]) details')];
function upGo(){try{sessionStorage.setItem(UPK,JSON.stringify({at:Date.now(),t:bkTab(),y:Math.round(scrollY),f:upFolds().filter(d=>d.open).map(upKey),c:upFolds().filter(d=>d.id&&!d.open).map(d=>d.id),lf:libFilt,nc:nlCat,ir:inRange}))}catch(e){}location.reload()}
function upBackTo(){let r=null;try{r=JSON.parse(sessionStorage.getItem(UPK));sessionStorage.removeItem(UPK)}catch(e){}if(!r||Date.now()-r.at>6e4)return;
  libFilt=r.lf;nlCat=r.nc;inRange=r.ir;show(r.t);
  // What's drawn a little later is waited for, up to 5 seconds or the first touch.
  const did=new Set(),end=Date.now()+5000,go=()=>{if(upUse||Date.now()>end||bkTab()!==r.t)return;
    for(const d of upFolds()){const k=upKey(d);if(did.has(k))continue;if(r.f.includes(k)){did.add(k);d.open=true}else if(r.c.includes(k)){did.add(k);d.open=false}}
    if(Math.abs(scrollY-r.y)>1)scrollTo(0,r.y);setTimeout(go,100)};setTimeout(go,0)}

function upToast(){$('toastTxt').textContent='New version ready';$('toast').hidden=false;$('toastBtn').onclick=()=>{upMine=true;upDo()};if(!$('toast').querySelector('.notex'))noteX($('toast'),()=>{$('toast').hidden=true})}
// first: the app was just saved for offline use, on someone's first visit. A tab in view that someone is using waits, also when another tab loaded the new version.
function upTook(first){if(upMine||(first||document.visibilityState!=='visible'?!upBusy():upCan(5000))){upGo();return true}if(!first){upNow=true;upToast();upTry()}return false}
function upTry(){if(!(upWait||upNow)||document.visibilityState!=='visible'||Date.now()-upBack>20000)return false;clearTimeout(upT);if(upBusy()){upT=setTimeout(upTry,2000);return false}upDo();return true}
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').then(reg=>{
  const ask=w=>{upWait=w;upNow=false;if(!upTry()&&!upSoft)upToast()},look=soft=>{upLast=Date.now();upSoft=soft;reg.update().catch(()=>{upLast=Date.now()-UPLOOK+12e4})};
  if(reg.waiting&&navigator.serviceWorker.controller)ask(reg.waiting);
  reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ask(w)})});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){upBack=Date.now();upTry();look(false)}});
  setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine&&Date.now()-upLast>=UPLOOK)look(true)},30e3)}).catch(()=>{});
  setInterval(()=>{if((upWait||upNow)&&Date.now()-upBack>25000&&upRest())upDo()},5000);
  let reloaded=false,had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded)return;reloaded=upTook(!had);had=true})}
// ---------- start ----------
addEventListener('online',()=>{rkWait=0;signReady();sync()});
// When Google sign-in has run out, the first tap anywhere in the app reconnects, so other devices' changes come in.
// Not a tap on the New version toast: its Refresh reloads the page, which would cut that sign-in off and ask again after the reload.
let tapTry=0;document.addEventListener('click',e=>{if(!everSigned()||live()||rkP||tcWait||Date.now()-tapTry<60e3)return;if(e.target.closest('#sync,#aSync,#aSign,#rebar,#toast'))return;tapTry=Date.now();connect(false)},true);
function syncAway(){if(everSigned()&&tokenOk()&&localChanged()&&!syncing){clearTimeout(syncTimer);sync()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')syncAway()});
addEventListener('focus',()=>{if(everSigned()&&!syncing)sync()});
setInterval(()=>{if(document.visibilityState==='visible'&&everSigned()&&(tokenOk()||rkHas())&&!syncing)sync()},120000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&everSigned())sync()});
if(!everSigned()&&ls.get(K.local)!=='1'&&!st.days.length)$('welcome').hidden=false;
setSync(everSigned()?(live()?'busy':'warn'):'local',everSigned()?(live()?'Saving…':'Tap to reconnect'):'');
signReady();rkSoon();
wipeP.then(()=>{if(wipeSay){$('wNote').textContent=wipeSay;$('wNote').hidden=false}});
if(everSigned())sync();else if(ls.get(K.local)==='1')setTimeout(maybeSetup,600);
window.__syncReady=true;
upBackTo();opStart();
