{
const $=id=>document.getElementById(id), pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const hm=m=>{m=Math.round(m||0);return Math.floor(m/60)+':'+pad(m%60)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// Where the last press started. Popups close on a click outside only when the press also started outside,
// so dragging to select text and letting go past the edge doesn't close them.
let downAt=null;document.addEventListener('pointerdown',e=>{downAt=e.target},true);
const bgTap=(e,el)=>e.target===el&&(!e.detail||downAt===el);
const STORE='tsumiage-v1';
// Data saved under the app's earlier storage name moves to the current one the first time the new version opens.
try{if(!localStorage.getItem(STORE)){const ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));
  const base=ks.find(k=>/^[a-z]+-[a-z]+-v1$/.test(k)&&k!==STORE&&/"days"/.test(localStorage.getItem(k)||''));
  if(base)ks.filter(k=>k===base||k.startsWith(base+'-')).forEach(k=>{localStorage.setItem(STORE+k.slice(base.length),localStorage.getItem(k));localStorage.removeItem(k)})}}catch(e){}
// ---------- Clearing this device ----------
// Signing out clears everything of the person's from this browser, so the next account starts clean: the log and every setting, cards, reviews,
// mined words, saved books and manga. What stays holds nothing about them: the dictionary, word ranks, the manga text model, and which
// batches the extension already handed over (so none is added twice).
// It takes two steps, with a note (WIPE) that says how far it got, so closing the page halfway can't leave half behind: the settings go at once and
// the page reloads, then the databases are emptied before anything opens them (wipeP). Other open tabs reload too.
const WIPE='tsumiage-wipe',wipeGet=()=>{try{return JSON.parse(localStorage.getItem(WIPE))}catch(e){return null}};
const WIPEDB={'tsumiage-srs':[],'tsumiage-mine':['meta'],'tsumiage-sent':[],'tsumiage-vid':[],'tsumiage-books':[],'tsumiage-cover':[],'tsumiage-first':[],'tsumiage-saves':[],'tsumiage-signin':[]}; // and what each keeps
function wipeLs(keep){try{const ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));
  ks.filter(k=>(k===STORE||k.startsWith(STORE+'-'))&&k!==STORE+'-ext'&&!(keep&&keep(k))).forEach(k=>localStorage.removeItem(k));sessionStorage.clear()}catch(e){}}
// Empties a database, and leaves one that isn't there alone.
function wipeDb(name){const keep=WIPEDB[name];return new Promise(ok=>{let none=false,r;try{r=indexedDB.open(name)}catch(e){return ok(false)}r.onupgradeneeded=()=>{none=true;r.transaction.abort()};r.onerror=e=>{e.preventDefault();ok(none)};
  r.onsuccess=()=>{const db=r.result,ss=[...db.objectStoreNames].filter(s=>!keep.includes(s));if(!ss.length){db.close();return ok(true)}
    const t=db.transaction(ss,'readwrite');ss.forEach(s=>t.objectStore(s).clear());t.oncomplete=()=>{db.close();ok(true)};t.onerror=t.onabort=()=>{db.close();ok(false)}}})}
function wipeHere(m){try{localStorage.setItem(WIPE,JSON.stringify({m:m||''}))}catch(e){}wipeLs();location.reload()}
let wipeSay='';
const wipeP=(async()=>{const w=wipeGet();if(!w)return;if(!w.db){wipeLs();w.db=1;try{localStorage.setItem(WIPE,JSON.stringify(w))}catch(e){}}
  const run=async()=>{if(!wipeGet())return;const ok=await Promise.all(Object.keys(WIPEDB).map(wipeDb));try{if(self.caches)for(const k of await caches.keys())if(/^ts-tatoeba/.test(k))await caches.delete(k)}catch(e){}
    localStorage.removeItem(WIPE);wipeSay=ok.every(x=>x)?w.m||'':'Some of your data couldn\'t be cleared from this browser. To finish, clear this site\'s data in your browser\'s settings.'};
  await (navigator.locks?navigator.locks.request(WIPE,run):run())})().catch(()=>{});
let st, map=new Map(), chart='recent', log={finished:[]};

const STAGES=[
 {n:'Stage 0',name:'Fundamentals',lvl:'Kana',w:0,k:0,imm:null,tip:["Learn hiragana and katakana together, by recognition", "Practice reading kana words, then drop romaji", "Set up a Japanese keyboard on your computer and phone"]},
 {n:'Stage I',name:'Beginner',lvl:'Pre-A1 to A2 · JLPT N5-N4',w:0,k:0,imm:null,tip:["Work through Genki, one chapter at a time", "Jiten Genki deck: reviews first, then 5-10 new cards a day", "Read or listen 20-30 minutes a day outside Genki"]},
 {n:'Stage II',name:'Intermediate',lvl:'A2-B1 · JLPT N3',w:1900,k:800,imm:.5,tip:["Quartet, plus a manga for your book club", "Easy podcasts like Shun to Nihongo", "Mine 5-10 words a day: top 10,000 words you've seen 3+ times"]},
 {n:'Stage III',name:'Advanced',lvl:'B2 · JLPT N2',w:5000,k:1000,imm:.7,tip:["Light novels like Kuma Kuma Kuma Bear", "Slice-of-life anime with Japanese subs, like Flying Witch or Shirokuma Cafe", "Keep a journal and get corrections on LangCorrect"]},
 {n:'Stage IV',name:'Fluent',lvl:'C1 · JLPT N1',w:10000,k:1700,imm:.9,tip:["Anime without subs, VTubers, podcasts and news radio", "Visual novels and story games", "Regular conversation and longer writing"]},
 {n:'Stage V',name:'Native',lvl:'C2',w:20000,k:0,imm:null,tip:["Novels like Murakami, nonfiction and news", "Documentaries and variety shows", "Debates and academic writing"]},
 {n:'Stage VI',name:'Academic',lvl:'C2+',w:25000,k:0,imm:null,tip:["Classics like Mishima and Soseki", "Academic journals, historical and legal texts", "Publish articles and give presentations in Japanese"]}];

function load(){try{const raw=localStorage.getItem(STORE),s=JSON.parse(raw);if(s&&s.days){tabSaw(raw,s);delete s.tv;return Object.assign(blank(),s)}}catch(e){}return blank()}
const blank=()=>({days:[],goal:30,wgoal:null,words:0,kanji:0,kana:false,finished:[],bc:[],wH:[],kH:[],pace:false});
// Theme, Japanese labels, the dictionary popup and the word audio voice are kept on the device for a fast start, and copied into st.ui so they
// follow the Google sign-in like the other settings. Only a change made here writes st.ui, so a new device takes the sheet's.
const UIK={th:'-theme',ja:'-ja',lk:'-look',wv:'-wvoice'};
function uiPut(){const u={};for(const k in UIK){try{const v=localStorage.getItem(STORE+UIK[k]);if(v!=null)u[k]=v}catch(e){}}st.ui=u;save()}
function uiPull(){const u=st.ui;if(!u||typeof u!=='object')return;let ch=false;
  for(const k in UIK){if(u[k]==null)continue;try{if(localStorage.getItem(STORE+UIK[k])!==String(u[k])){localStorage.setItem(STORE+UIK[k],String(u[k]));ch=true}}catch(e){}}
  if(!ch)return;try{window.__theme&&window.__theme();window.__thUi&&window.__thUi();typeof draw==='function'&&draw()}catch(e){}
  try{const j=$('jaSet');if(j)j.checked=jaOn();jaApply()}catch(e){}try{$('srsLook').checked=dOn()}catch(e){}try{wvFill()}catch(e){}}
// The app can be open in two tabs of one browser, each with its own copy of the log in memory. Before a tab saves, it takes in what the
// others saved since it last looked (tabIn in sync.js), so nobody's changes are written over. seen: the saved log as this tab last read
// or wrote it. body: the same without tv. tv: for each tab, its last save that this copy includes. log: the copies of the last 15 seconds, in case
// another tab saved at the same moment without having seen them.
const TAB={id:Math.random().toString(36).slice(2,8),seen:null,body:null,tv:{},log:[],draw:false,quiet:false,lost:false,signed:false};
function tabLog(tv,raw){const l=TAB.log,now=Date.now();l.push({at:now,tv,raw});while(l.length>1&&l[1].at<now-15000)l.shift()}
function tabSaw(raw,s){const tv=s.tv||{};TAB.seen=raw;TAB.body=null;TAB.tv=Object.assign({},TAB.tv);for(const k in tv)TAB.tv[k]=Math.max(TAB.tv[k]||0,tv[k]);tabLog(tv,raw)}
function save(){if(TAB.quiet)return;{const w=wipeGet();if(w&&!w.db)return}if(window.__syncReady&&!tabIn())return;
  try{const body=JSON.stringify(st);if(body!==TAB.body||localStorage.getItem(STORE)==null){const now=Date.now(),n=Math.max(now,(TAB.tv[TAB.id]||0)+1),tv={};
    for(const [k,t] of Object.entries(TAB.tv))if(t>now-864e5)tv[k]=t;tv[TAB.id]=n;const raw=body.slice(0,-1)+',"tv":'+JSON.stringify(tv)+'}';
    localStorage.setItem(STORE,raw);TAB.seen=raw;TAB.body=body;TAB.tv=tv;tabLog(tv,raw)}}catch(e){}
  if(window.__syncReady)afterSave()}
// New students see a simpler app: Charts shows up after 14 days with study, records after 7.
function trim(){const n=st.days.filter(r=>r[1]||r[2]||r[3]).length,pc=$('p-charts');if(pc)pc.classList.toggle('few',n<14);const rc=$('recCard');if(rc)rc.hidden=n<7;const hb=document.querySelector('#subnav [data-sub=hist]');if(hb)hb.dataset.off=(st.ss||[]).length?'':'1';try{kanaNav()}catch(e){}}
function refresh(){try{filmFix()}catch(e){}st.days.sort((a,b)=>a[0]<b[0]?-1:1);map=new Map(st.days.map(r=>[r[0],r.slice(1)]));log.finished=st.finished;years();fill();stats();goal();stage();bookclub();badges();recap();share();mockDraw();dcShow();records();speedCard();if(!$('p-charts').hidden)heatmap();save();draw();drawAll();trim();try{if(!$('p-shadow').hidden)shPanel()}catch(e){}try{swDraw(true)}catch(e){}try{lbDraw(true).catch(()=>{})}catch(e){}try{qsDraw()}catch(e){}try{insRefresh()}catch(e){}}

function toMin(s){s=String(s??'').trim().toLowerCase();if(!s)return 0;let m;
  if(m=s.match(/^(\d+):(\d{1,2})$/))return +m[1]*60+ +m[2];
  if(m=s.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*m?)?$/))return Math.round(+m[1]*60+(m[2]?+m[2]:0));
  if(m=s.match(/^(\d+)\s*m(in)?$/))return +m[1];
  if(/^\d+(\.\d+)?$/.test(s))return Math.round(+s);return NaN}
function series(){const t=today();const keys=[...map.keys()].sort();const start=keys.length?parse(keys[0]):t;const out=[];
  for(let d=new Date(start);d<=t;d.setDate(d.getDate()+1)){const v=map.get(key(d))||[0,0,0,0,0];out.push({d:new Date(d),srs:v[0],lis:v[1],read:v[2]})}return out}
let acat=1;const ANM=['SRS & Grammar','Listening','Reading'];
// The Add time card shows the day's totals on its three kind buttons. The box below them only ever holds new time, so a redraw leaves it alone.
function fill(){const v=map.get($('date').value)||[];document.querySelectorAll('#aSeg [data-ac]').forEach(b=>{b.querySelector('small').textContent=hm(v[+b.dataset.ac]||0)});aSum()}
// Under Time to add: how to type it, or, once there's a time in the box, the sum it makes.
function aSum(){const m=toMin($('fA').value),v=(map.get($('date').value)||[])[acat]||0;$('aSum').textContent=m>0?`${hm(v)} + ${hm(m)} = ${hm(v+m)}`:'Minutes or hours: 45, 1:30 or 1.5h';
  // The main button says what it will do, and stays quiet until there's a time to add. Clear shows only when there's something to clear, in a place kept for it.
  const g=$('go'),c=$('aClr');g.textContent=m>0?`Add ${hm(m)} to ${ANM[acat]}`:'Add time';g.classList.toggle('quiet',!(m>0));if(c)c.classList.toggle('off',!$('fA').value.trim())}
const tot=x=>x.lis+x.read+x.srs, imm=x=>x.lis+x.read;
function stats(){const s=series();
  const sk=streaks(s);st._streak=sk.cur;st._best=sk.best;
  const avg=n=>{const a=s.slice(-n);return a.reduce((p,x)=>p+tot(x),0)/Math.max(1,a.length)};
  $('k-7').textContent=hm(avg(7));$('k-30').textContent=hm(avg(30));$('k-365').textContent=hm(avg(365));
  $('k-all').textContent=Math.round(s.reduce((p,x)=>p+tot(x),0)/60+preOf(st));{const none=!s.some(x=>tot(x)>0)&&!preOf(st);$('avEmpty').hidden=!none;$('avFigs').hidden=none}const ph=$('preH');if(ph&&document.activeElement!==ph)ph.value=st.pre||''}

const monday=d=>{const x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return key(x)};
// Streak: days in a row with any study logged (listening, reading, SRS or grammar). One day off per Mon-Sun week is a rest day and doesn't break it.
// Today doesn't count against you until it's over. from and to are the first and last day of the longest one.
function streaks(s){const walk=a=>{let best=0,run=0,wk='',used=false,f0=null,from=null,to=null;a.forEach(x=>{const w=monday(x.d);if(w!==wk){wk=w;used=false}
    if(tot(x)>0){if(!run++)f0=x.d}else if(run>0&&!used)used=true;else run=0;if(run>best){best=run;from=f0;to=x.d}});return{run,best,from,to}};
  const last=s[s.length-1],a=last&&tot(last)>0?s:s.slice(0,-1),r=walk(a);return{cur:r.run,best:r.best,from:r.from,to:r.to}}
function week(){const s=series(),m0=monday(today());const wk=s.filter(x=>key(x.d)>=m0);return{list:wk,mins:wk.reduce((p,x)=>p+tot(x),0),days:wk.filter(x=>tot(x)>0).length,lis:wk.reduce((p,x)=>p+x.lis,0),read:wk.reduce((p,x)=>p+x.read,0),srs:wk.reduce((p,x)=>p+x.srs,0),start:m0}}
// ---------- badges ----------
const BADGES=[
 ['h','Hours','#7c9cff',[1,5,10,25,50,100,150,200,250,300,400,500,750,1000,1500,2000,2500,3000,4000,5000],n=>n+(n===1?' hour':' hours'),n=>n>=1000?n/1000+'k':n+'h'],
 ['d','Days logged','#4ade80',[7,14,30,60,100,150,200,250,300,365,500,730,1000],n=>n===365?'1 year of days':n===730?'2 years of days':n+' days',n=>n+'d'],
 ['s','Streak','#fbbf24',[3,7,14,30,60,90,180,365],n=>n+'-day streak',n=>String(n)],
 ['w','Words','#c084fc',[100,250,500,1000,1500,2000,2500,3000,4000,5000,6000,7000,8000,9000,10000,12500,15000,17500,20000,25000,30000],n=>n.toLocaleString()+' words',n=>n>=1000?n/1000+'k':String(n)],
 ['k','Kanji','#c95a55',[50,100,250,500,750,1000,1250,1500,1750,2000,2500,3000],n=>n.toLocaleString()+' kanji',n=>n>=1000?n/1000+'k':String(n)],
 ['f','Titles finished','#fde68a',[1,5,10,25,50,100],n=>n+(n===1?' title':' titles'),n=>String(n)]];
// Hours with no day: the rough total typed in under Import, and past Steam hours (st.stp, steam.js). They count in all-time hours and Hours badges only.
const preOf=s=>(+s.pre||0)+Object.values(s.stp||{}).reduce((n,p)=>n+(+(p&&p.m)||0),0)/60;
function badgeVals(){const s=series();return{h:s.reduce((p,x)=>p+tot(x),0)/60+preOf(st),d:st.days.filter(r=>r[1]+r[2]+r[3]>0).length,s:st._best||0,w:st.words||0,k:st.kanji||0,f:st.finished.length}}
let quiet=true,freshB=new Set();
function badges(){const v=badgeVals();st.bd=st.bd||{};if(quiet)freshB=new Set();const earned=[];
  BADGES.forEach(([c,,,lv])=>lv.forEach(n=>{if(v[c]>=n)earned.push(c+n)}));
  const nw=earned.filter(id=>!st.bd[id]);nw.forEach(id=>st.bd[id]=quiet?'0000-00-00':key(today()));
  if(nw.length&&!quiet){freshB=new Set(nw);const names=nw.map(id=>{const g=BADGES.find(b=>b[0]===id[0]);return g[4](+id.slice(1))});
    banner('New badge'+(names.length>1?'s':'')+': '+names.join(', '));setTimeout(()=>{const r=$('badges').getBoundingClientRect();confetti(r.width&&r.top<innerHeight?r:center(),120,1.5)},250)}
  if($('bdSum')){let g=0,n=0;BADGES.forEach(([c,,,lv])=>{n+=lv.length;g+=lv.filter(x=>v[c]>=x).length});$('bdSum').textContent=g+' of '+n}
  $('badges').innerHTML=(BADGES.map(([c,name,col,lv,fmt,short])=>{const got=lv.filter(n=>v[c]>=n),nx=lv.find(n=>v[c]<n),shown=got.slice(-3);
    return `<div class="bgrp" style="--mc:${col}"><h4>${name}<em>${got.length} of ${lv.length}</em></h4><div class="bgs">${shown.map(n=>`<div class="medal${freshB.has(c+n)?' new':''}"><i>${short(n)}</i><b>${fmt(n)}</b></div>`).join('')}${nx?`<div class="medal next" style="--p:${Math.min(100,v[c]/nx*100).toFixed(0)}%"><i><span>${Math.floor(Math.min(99,v[c]/nx*100))}%</span></i><b>Next: ${fmt(nx)}</b></div>`:''}</div></div>`}).join(''))}
// ---------- pace ----------
function rateOf(h){if(!h||h.length<2)return null;h=[...h].sort((a,b)=>a[0]<b[0]?-1:1);const L=h[h.length-1],end=parse(L[0]);const from=new Date(end);from.setDate(from.getDate()-90);
  let a=h[0];for(const p of h){if(parse(p[0])<=from)a=p}const days=(end-parse(a[0]))/864e5;if(days<14)return null;const r=(L[1]-a[1])/days;return r>0?r:null}
function snap(arr,v){const k=key(today());arr=arr||[];const i=arr.findIndex(p=>p[0]===k);if(i>=0)arr[i][1]=v;else arr.push([k,v]);return arr}
function pace(i){const el=$('pace');$('paceOn').checked=!!st.pace;el.hidden=!st.pace;if(!st.pace)return;const nx=STAGES[i+1];
  if(i<1||!nx){el.textContent=i<1?'Pace shows from Stage I.':'Top stage.';return}
  const tw=i===1&&(st.words<1100||st.kanji<500)?1100:nx.w,tk=i===1&&(st.words<1100||st.kanji<500)?500:nx.k,label=tw===1100?'Genki I':nx.n;
  const wr=rateOf(st.wH),kr=rateOf(st.kH),needW=Math.max(0,tw-st.words),needK=Math.max(0,tk-st.kanji);
  if(!wr&&needW){el.textContent='Pace shows after two weeks of word counts.';el.title='';return}
  let d=needW?needW/wr:0;if(needK&&kr)d=Math.max(d,needK/kr);
  const mo=Math.max(1,Math.round(d/30.4)),when=new Date(today().getTime()+d*864e5).toLocaleDateString('en-US',{month:'short',year:'numeric'});
  el.textContent=d<1?`You're at ${label}.`:`${label} in about ${mo} month${mo===1?'':'s'}, around ${when}`;
  el.title=d<1?'':`At ${Math.round(wr*30.4)} words`+(kr?` and ${Math.round(kr*30.4)} kanji`:'')+' a month'}
$('knSet').onclick=()=>setGo('sfLevel');
$('paceOn').onchange=()=>{st.pace=$('paceOn').checked;refresh()};
// ---------- recap ----------
function recap(){if(!$('recap'))return;const s=series(),t=today(),mk=(y,mo)=>{const a=s.filter(x=>x.d.getFullYear()===y&&x.d.getMonth()===mo);const f=st.finished.filter(r=>r[0].slice(0,7)===y+'-'+String(mo+1).padStart(2,'0')).length;
    return{mins:a.reduce((p,x)=>p+tot(x),0),days:a.filter(x=>tot(x)>0).length,lis:a.reduce((p,x)=>p+x.lis,0),read:a.reduce((p,x)=>p+x.read,0),srs:a.reduce((p,x)=>p+x.srs,0),f}};
  const p1=new Date(t.getFullYear(),t.getMonth()-1,1),p2=new Date(t.getFullYear(),t.getMonth()-2,1),A=mk(p1.getFullYear(),p1.getMonth()),B=mk(p2.getFullYear(),p2.getMonth()),C=mk(t.getFullYear(),t.getMonth());
  const nm=d=>d.toLocaleDateString('en-US',{month:'long'}),hr=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?(r?`${h}h ${r}m`:`${h}h`):`${r}m`},dd=n=>n+(n===1?' day':' days');
  if(!A.mins&&!C.mins){$('recap').innerHTML='';return}
  const ch=B.mins?Math.round((A.mins-B.mins)/B.mins*100):null;
  $('recap').innerHTML=`<p class="recap1"><b>${nm(p1)}:</b> ${A.mins?`${hr(A.mins)} on ${dd(A.days)}`:'nothing logged'}${ch!==null&&A.mins?`, <span class="${ch>=0?'up':'down'}">${ch===0?'same as':Math.abs(ch)+'% '+(ch>0?'more than':'less than')}</span> ${nm(p2)}`:''}. ${nm(t)} so far: ${C.mins?hr(C.mins):'nothing yet'}.</p>`}
// ---------- share ----------
// Share covers the last 7 days, today included, not the calendar week.
function last7(){const e0=today(),s0=new Date(e0);s0.setDate(s0.getDate()-6);const a=key(s0),b=key(e0),wk=series().filter(x=>{const k=key(x.d);return k>=a&&k<=b});
  return{mins:wk.reduce((p,x)=>p+tot(x),0),days:wk.filter(x=>tot(x)>0).length,lis:wk.reduce((p,x)=>p+x.lis,0),read:wk.reduce((p,x)=>p+x.read,0),srs:wk.reduce((p,x)=>p+x.srs,0),start:a,s0,e0}}
function shareText(){const w=last7(),s0=w.s0,e0=w.e0;const f=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const cut=t=>{t=String(t).trim();return t.length>24?t.slice(0,23).trim()+'…':t},fa=st.finished.filter(r=>r[0]>=w.start),fin=fa.slice(0,2).map(r=>cut(r[2])),nb=Object.entries(st.bd||{}).filter(([,d])=>d>=w.start).map(([id])=>BADGES.find(b=>b[0]===id[0])[4](+id.slice(1)));
  const i=curStage();return [`My last 7 days in Japanese (${f(s0)} to ${f(e0)})`,`⏱ ${hm(w.mins)} total · ${w.days} of 7 days`,`🎧 Listening ${hm(w.lis)} · 📖 Reading ${hm(w.read)} · 🧠 SRS and Grammar ${hm(w.srs)}`,
    fa.length?`✅ Finished ${fa.length}: `+fin.join(', ')+(fa.length>2?`, and ${fa.length-2} more`:''):'',nb.length?'🏅 New badges: '+nb.join(', '):'',
    i>=1?`📈 ${STAGES[i].n} · ${(st.words||0).toLocaleString()} words · ${(st.kanji||0).toLocaleString()} kanji`:''].filter(Boolean).join('\n')}
function share(){$('sharePrev').textContent=shareText()}
$('shareBtn').onclick=async()=>{const t=shareText();let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
  if(!ok){const ta=document.createElement('textarea');ta.value=t;document.body.append(ta);ta.select();try{ok=document.execCommand('copy')}catch(e){}ta.remove()}
  $('shareMsg').textContent=ok?'Copied your week. Paste it in Discord.':'Could not copy. Open Preview my week and copy it from there.';if(ok)pop($('shareBtn'))};
// ---------- timer ----------
let tick=null,tcat='1';const tEl=()=>st.timer||{acc:0,start:0,cat:tcat};
const segs=[...document.querySelectorAll('.seg button[data-cat]')];function setCat(c){tcat=String(c);segs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===tcat))}
function tElapsed(){const t=tEl();return t.acc+(t.start?Date.now()-t.start:0)}
function tShow(){const ms=tElapsed(),s=Math.floor(ms/1000),h=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60;$('tClock').textContent=(h?h+':'+pad(mm):mm)+':'+pad(ss);
  const t=tEl();$('timer').classList.toggle('run',!!t.start);if(t.start||ms){if(!tShow.o){$('tmFold').open=true;tShow.o=1}}else tShow.o=0;$('tGo').textContent=t.start?'Pause':ms?'Resume':'Start';$('tStop').disabled=!ms;setCat(t.cat);$('tHint').textContent=t.pod?(t.start?'Timing your podcast. It stops when the episode pauses.':'Podcast paused. Tap Save on the player to save its time.'):t.start?(t.t||t.n?'Timing '+(t.t||t.n)+'. ':'Running. ')+'It keeps counting if your screen locks.':ms?'Paused.':'Start it when your episode, chapter or reviews begin.'}
function tLoop(){clearInterval(tick);if(tEl().start)tick=setInterval(tShow,1000);tShow();try{qsDraw()}catch(e){}try{outDraw()}catch(e){}}
$('tGo').onclick=()=>{if(st.timer&&st.timer.pod&&pod){pod.a.paused?pod.a.play().catch(()=>{}):pod.a.pause();return}const t=tEl();if(t.start){t.acc+=Date.now()-t.start;t.start=0}else t.start=Date.now();t.cat=tcat;st.timer=t;save();tLoop()};
segs.forEach(b=>b.onclick=()=>{setCat(b.dataset.cat);if(st.timer){st.timer.cat=tcat;save()}});
// Stop and save. A timer started without a title asks which title the time was for, when titles are in Now (SRS and
// Grammar time never asks). The timer is paused, not cleared, while the question is open, so leaving the app then loses
// nothing; closing the question saves the time with no title. tAfter runs once the time is saved (the top bar's Save uses it).
let tAfter=null;
$('tStop').onclick=()=>{if(st.timer&&st.timer.pod&&pod){pod.a.pause();podSave();$('status').textContent='Saved your listening time.';return}
  const t=tEl(),mins=Math.round(tElapsed()/60000),cat=+t.cat,L=st.bc.map((b,i)=>[b,i]).filter(([b])=>!b.st);
  if(mins>=1&&st.timer&&!t.t&&cat!==0&&L.length){if(t.start){t.acc+=Date.now()-t.start;t.start=0}save();tLoop();tAsk(L,mins,cat);return}
  tDone()};
function tAsk(L,mins,cat){let done=false;const fin=x=>{if(done)return;done=true;if(st.timer){if(x)st.timer.t=x;tDone()}};
  lsheet(`<h3>Which title was this for?<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0 0 10px">${hm(mins)} of ${['SRS and Grammar','Listening','Reading'][cat]}</p>
    <div class="lopt">${L.map(([b,i])=>`<button type="button" data-ti="${i}">${esc(b.t)}<small>${esc(tyl(b.y))}</small></button>`).join('')}<button type="button" data-ti="">No specific title<small>Saves the time to the day only</small></button></div>`,
    (e,close)=>{const b=e.target.closest('[data-ti]');if(!b)return;const x=b.dataset.ti===''?'':(st.bc[+b.dataset.ti]||{}).t||'';fin(x);close()},()=>fin(''))}
function tDone(){const mins=Math.round(tElapsed()/60000),cat=+tEl().cat,tt=tEl().t,after=tAfter;tAfter=null;ssNext={d:key(today()),start:Date.now()-tElapsed(),n:tEl().n,src:tEl().src};st.timer=null;tLoop();
  if(mins<1){ssNext=null;save();$('status').textContent='Less than a minute, so nothing was added.';if(after)after(mins,cat,tt);return}
  setDate(today());$('fT').value='';if(tt){const o=[...$('fT').options].find(o=>o.value&&(st.bc[+o.value]||{}).t===tt);if(o)$('fT').value=o.value}ttlShow();addTime(cat,mins);if(after)after(mins,cat,tt)}
// A blank or 0 daily or weekly goal turns it off (stored as 0). Missing (older saves, older sheets) still means the default.
const dGoal=()=>{const g=st.goal;return g==null?30:+g||0},
  // The weekly goal follows the daily one, at five days of it, until the student types their own (st.wgoal, in hours; 0 is off).
  wGoalD=()=>dGoal()*5/60,wGoalH=()=>{const g=st.wgoal;return g==null?wGoalD():+g||0};
// The card on Today shows today, or a past day of this week picked in the week row. wkPick is [that day, the day it was picked on]:
// a new day, another tab, or time added to today brings today back.
let wkPick=null;
const wGoalV=()=>{const h=wGoalH();return h?String(Math.round(h*100)/100):''};
function goal(){const g=dGoal();$('gMin').value=g||'';goalDay();
  const W=week(),wh=wGoalH(),wg=wh*60;$('wGoal').value=wGoalV();{const n=$('wGoalN');n.hidden=st.wgoal!=null||!wh;n.textContent=n.hidden?'':'The weekly goal is five days of your daily goal, so two days off are fine. You can type your own.'}
  $('wkBar').hidden=!wg;$('wkBar').innerHTML=wg?`<div class="lab"><span>${+st.rgoal?'Study time this week':'This week'}</span><span>${hm(W.mins)} of ${hm(wg)}</span></div><div class="trk"><div class="fill" data-w="${Math.min(100,W.mins/wg*100)}" style="background:#4ade80"></div></div>`:'';
}
const wkDay=()=>{const tk=key(today());if(wkPick&&(wkPick[1]!==tk||wkPick[0]>=tk||wkPick[0]<monday(today())))wkPick=null;return wkPick?wkPick[0]:tk};
function goalDay(){const g=dGoal(),tk=key(today()),dk=wkDay(),past=dk!==tk,v=dayV(dk),mn=v[0]+v[1]+v[2],wd=parse(dk).toLocaleDateString('en-US',{weekday:'long'});
  $('gNow').textContent=hm(mn);$('gOf').textContent=past?wd:'today';$('ring').closest('.hero').classList.toggle('past',past);
  $('ring').style.strokeDashoffset=g?(477.5*(1-Math.min(1,mn/g))).toFixed(1):'477.5';
  // Past days are measured against the goal set now; older goals aren't saved.
  $('gSub').textContent=past&&!mn?'Nothing logged on '+wd:!g?'No daily goal':mn>=g?'Daily goal met'+(past?' on '+wd:''):past?`${hm(g-mn)} under goal on ${wd}`:`${hm(g-mn)} to go today`;
  $('gKinds').innerHTML=past&&mn?[1,2,0].map(c=>`<span><span>${esc(ANM[c])}</span> <b>${hm(v[c])}</b></span>`).join(' '):'';
  // With no daily goal, any day with time logged shows as a full square. Redrawing keeps the keyboard on the square it was on.
  const w=$('week'),f=w.contains(document.activeElement)?document.activeElement.dataset.wk:'',m0=parse(monday(today()));w.innerHTML=[0,1,2,3,4,5,6].map(i=>{const d=new Date(m0);d.setDate(d.getDate()+i);const k=key(d),t=dayV(k).reduce((a,b)=>a+b,0),
      n=d.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})+(t?': '+hm(t):''),ch='月火水木金土日'[i],cl=`${t>0&&t>=g?'on':t>0?'some':''}${k===tk?' today':''}`;
    return k>tk?`<span class="future" title="${n}">${ch}</span>`:`<button type="button" class="${cl}" data-wk="${k}" title="${n}" aria-label="${n}${t?g&&t>=g?', daily goal met':'':', nothing logged'}"${k===tk?' aria-current="date"':''} aria-pressed="${k===dk}">${ch}</button>`}).join('');
  if(f){const b=w.querySelector(`[data-wk="${f}"]`);if(b)b.focus({preventScroll:true})}}
$('week').onclick=e=>{const b=e.target.closest('[data-wk]');if(!b)return;wkPick=[b.dataset.wk,key(today())];goalDay()};
function curStage(){if(!st.kana)return 0;let i=1;for(let j=2;j<STAGES.length;j++){const s=STAGES[j];if(st.words>=s.w&&st.kanji>=s.k)i=j;else break}return i}
function stage(){const np=!!st.noPath;$('stageCard').classList.toggle('nopath',np);$('stH').textContent=np?'Words and kanji':'Learning stage';$('pathSet').checked=!np;
  const i=curStage(),s=STAGES[i],nx=STAGES[i+1];
  $('stNum').textContent=s.n.replace('Stage ','');$('stName').textContent=s.name;$('stLvl').textContent=s.lvl;
  $('ladder').innerHTML=STAGES.map((_,j)=>`<span class="${j<i?'on':j===i?'cur':''}"></span>`).join('');
  const bar=(l,n,g)=>`<div class="bar"><div class="lab"><span>${l}</span><span>${n.toLocaleString()} / ${g.toLocaleString()}</span></div><div class="trk"><div class="fill" data-w="${Math.min(100,n/g*100)}"></div></div></div>`;
  let b='';
  if(i===0)b='<p class="next">Stage I starts once you can read kana.</p><button type="button" class="prim" onclick="show(\'kana\')">Learn kana</button>';
  else if(i===1){const g1=st.words<1100||st.kanji<500,to=g1?'Genki I':'Stage II';b=bar('Words to '+to,st.words,g1?1100:1900)+bar('Kanji to '+to,st.kanji,g1?500:800)}
  else if(nx){b=bar('Words to '+nx.n,st.words,nx.w)+(nx.k?bar('Kanji to '+nx.n,st.kanji,nx.k):'')}
  else b='<p class="next">Top stage.</p>';
  $('stBars').innerHTML=b;try{srsLAShow()}catch(e){}$('stTip').innerHTML=s.tip.map(t=>`<li>${esc(t)}</li>`).join('');
  const a=series().slice(-30),T=a.reduce((p,x)=>p+tot(x),0),I=a.reduce((p,x)=>p+imm(x),0),pct=T?Math.round(I/T*100):0;
  const tg=s.imm||(i<2?null:STAGES[Math.min(4,i)].imm);
  $('share').innerHTML=`<div class="lab"><span>Immersion, 30 days</span><span>${pct}%${tg?` <span class="mute">· goal ${tg*100}%</span>`:''}</span></div><div class="trk"><div class="fill" data-w="${pct}" style="background:#7c9cff"></div>${tg?`<div class="tgt" style="left:${tg*100}%" title="Goal"></div>`:''}</div>`;
  $('share').title=tg?`${s.n} goal: about ${tg*100}% of study time on reading and listening`:'Share of your time spent reading and listening';
  pace(i);
  $('nWords').value=st.words||'';$('nKanji').value=st.kanji||'';
  requestAnimationFrame(()=>document.querySelectorAll('.fill').forEach(f=>f.style.width=f.dataset.w+'%'))}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function pop(el,cls='pop'){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),800)}
function floatAt(r,text,color){const f=document.createElement('div');f.className='floater';f.textContent=text;if(color)f.style.color=color;
  f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top-8)+'px';document.body.append(f);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!calm)f.style.transform='translate(-50%,-48px)';f.style.opacity='0'}));setTimeout(()=>f.remove(),1100)}
function confetti(r,n=70,spread=1){if(calm)return;if(!r||!r.width)r=center();let c=document.getElementById('fx');if(!c){c=document.createElement('canvas');c.id='fx';document.body.append(c)}
  const dpr=devicePixelRatio||1;c.width=innerWidth*dpr;c.height=innerHeight*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);
  const cols=['#7c9cff','#7c9cff','#fbbf24','#fde68a','#fb923c','#f472b6'],x0=r.left+r.width/2,y0=r.top+r.height/2;
  const ps=Array.from({length:n},()=>{const a=-Math.PI/2+(Math.random()-.5)*Math.PI*spread,v=4+Math.random()*7;return{x:x0,y:y0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:4+Math.random()*5,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[Math.random()*cols.length|0]}});
  const t0=performance.now();(function step(t){const k=(t-t0)/1400;g.clearRect(0,0,innerWidth,innerHeight);if(k>=1){c.remove();return}
    g.globalAlpha=1-k*k;ps.forEach(p=>{p.vy+=.22;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);g.restore()});requestAnimationFrame(step)})(t0)}
const center=()=>({left:innerWidth/2-1,top:innerHeight*.45,width:2,height:2});
const defU=y=>y==='Anime'||y==='Drama'||y==='Podcast'?'eps':y==='YouTube'?'vids':y==='Novel'||y==='Graded reader'?'pages':y==='Movie'||y==='Game'?'none':'vols',uOf=b=>b.u||defU(b.y),unit=b=>uOf(b);
const UW={vols:'volumes',pages:'pages',eps:'episodes',vids:'videos'};
/*LIBRARY*/
// Typing the five-day number goes back to following the daily goal.
$('wGoal').onchange=()=>{const raw=$('wGoal').value.trim(),v=parseFloat(raw);
  if(!raw||v===0){st.wgoal=0;refresh()}else if(v>0&&v<=100){st.wgoal=Math.abs(v-wGoalD())<.01?null:Math.round(v*4)/4;refresh()}else $('wGoal').value=wGoalV()};
// Goals: month and year bars and the goal boxes stay folded until this is pressed.
$('gEdit').onclick=()=>{const b=$('gBox'),o=b.hidden;b.hidden=!o;$('gEdit').setAttribute('aria-expanded',o);$('gEdit').textContent=o?'Done':'Goals';$('gEdit').closest('.hero').classList.toggle('gopen',o)};
$('avGo').onclick=()=>show('today');
$('gMin').onchange=()=>{const raw=$('gMin').value.trim(),v=parseInt(raw,10);if(!raw||v===0){st.goal=0;refresh()}else if(v>0&&v<=600){st.goal=v;refresh()}else $('gMin').value=dGoal()||''};
$('nWords').onchange=()=>{st.words=Math.max(0,parseInt($('nWords').value.replace(/,/g,''),10)||0);st.wH=snap(st.wH,st.words);refresh()};
$('nKanji').onchange=()=>{st.kanji=Math.max(0,parseInt($('nKanji').value.replace(/,/g,''),10)||0);st.kH=snap(st.kH,st.kanji);refresh()};

// Theme: a style (City pop, Paper, Classic) and a time (Automatic, Day, Night). Stored as one theme name, as before. Classic night keeps the old name 'classic'.
{const TS=v=>/classic|cday/.test(v)?'classic':/paper|pnight/.test(v)?'paper':'pop',TT=v=>/^auto/.test(v)?'auto':/^(night|pnight|classic)$/.test(v)?'night':'day',
  NM=(s,t)=>s==='classic'?{auto:'autoclassic',day:'cday',night:'classic'}[t]:s==='paper'?{auto:'autopaper',day:'paper',night:'pnight'}[t]:t;
  const cur=()=>{let c='auto';try{c=localStorage.getItem(STORE+'-theme')||'auto'}catch(e){}return c},
    ui=()=>{const c=cur();document.querySelectorAll('#thStyle [data-ts]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.ts===TS(c)));document.querySelectorAll('#thTime [data-tt]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tt===TT(c)))},
    set=v=>{try{localStorage.setItem(STORE+'-theme',v)}catch(e){}window.__theme&&window.__theme();ui();typeof draw==='function'&&draw();uiPut()};
  window.__thUi=()=>{lastT=TT(cur());ui()};
  let lastT=TT(cur());ui();
  $('thStyle').onclick=e=>{const b=e.target.closest('[data-ts]');if(b)set(NM(b.dataset.ts,lastT))};
  $('thTime').onclick=e=>{const b=e.target.closest('[data-tt]');if(!b)return;lastT=b.dataset.tt;set(NM(TS(cur()),lastT))}}
$('pathSet').onchange=()=>{st.noPath=!$('pathSet').checked;refresh()};
// Notes can be closed: each has a × (noteX), and on a touch screen a sideways swipe closes it too (noteSwipe).
function noteX(el,close){const b=document.createElement('button');b.type='button';b.className='notex';b.setAttribute('aria-label','Close');b.title='Close';b.textContent='×';b.onclick=e=>{e.stopPropagation();close()};el.append(b);noteSwipe(el,close);return b}
function noteSwipe(el,close){if(el._sw)return;el._sw=1;let x0=null,dx=0;const reset=()=>{x0=null;el.style.translate='';el.style.opacity=''};
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||e.target.closest('button,a,input'))return;x0=e.clientX;dx=0});
  el.addEventListener('pointermove',e=>{if(x0===null)return;dx=e.clientX-x0;el.style.translate=dx+'px 0';el.style.opacity=String(Math.max(.2,1-Math.abs(dx)/240))});
  el.addEventListener('pointerup',()=>{if(x0===null)return;const far=Math.abs(dx)>70;reset();if(far)close()});el.addEventListener('pointercancel',reset)}
// The note at the top of the page stays until it's closed or another note replaces it.
// Over a reader or player the note lies on top of it (.over) and goes by itself, since the page it normally sits on is covered.
var bnT=0;
function banner(t,bad){const b=$('banner'),ov=!!t&&!!document.querySelector('#ytw,#scw,#mgr,#rdr');clearTimeout(bnT);b.classList.toggle('over',ov);if(ov)bnT=setTimeout(()=>banner(''),bad?7000:3500);let s=b.querySelector('.bnt');if(!s){b.textContent='';s=document.createElement('span');s.className='bnt';b.append(s);noteX(b,()=>banner(''))}
  s.textContent=t||'';b.classList.toggle('on',!!t);b.classList.toggle('bad',!!bad)}
/*CHARTS*/
let imp=null,impJ=null,impWords=0,impHist=null,impKanji=0,impKHist=null;
// Jiten backup: known words, kanji counted from known words' written forms, and optionally past review time for history.
// The direct Jiten connection never adds time; time going forward comes from the timer or what students enter.
const KJ=/[㐀-䶿一-鿿豈-﫿]/g;
function weekly(per,base,final){const ks=Object.keys(per).sort();if(!ks.length)return null;const pts=[];let cum=base;const end=today();
  for(let d=parse(ks[0]),n=0;d<=end;d.setDate(d.getDate()+1),n++){cum+=per[key(d)]||0;if(n%7===0)pts.push([key(d),cum])}if(pts.length&&pts[pts.length-1][0]===key(end))pts.pop();pts.push([key(end),final]);return pts}
function impTimeRows(){if(!imp||!imp.length)return[];const est=$('impEst').checked;const timed=imp.filter(x=>x.ms>0),tr=timed.reduce((p,x)=>p+x.r,0),tms=timed.reduce((p,x)=>p+x.ms,0),spr=tr?tms/1000/tr:6;
  return imp.map(x=>[x.d,x.ms>0?x.ms/60000:(est?x.r*spr/60:0)]).filter(r=>r[1]>=0.5)}
function impSummary(){const useT=$('impTime').checked;$('impTimeOpts').hidden=!useT;if(!useT||!imp||!imp.length){$('impTimeTxt').textContent='';return}
  const timed=imp.filter(x=>x.ms>0),un=imp.filter(x=>!x.ms&&x.r>0),tr=timed.reduce((p,x)=>p+x.r,0),tms=timed.reduce((p,x)=>p+x.ms,0),spr=tr?tms/1000/tr:6;
  $('impEstTxt').textContent=`Estimate time for days Jiten didn't time (${un.length} ${un.length===1?"day":"days"}, often reviews imported from JPDB or Anki), at your average of ${spr.toFixed(1)} seconds per review`;
  const rows=impTimeRows(),hrs=rows.reduce((p,r)=>p+r[1],0)/60;
  $('impTimeTxt').textContent=`Jiten has ${hrs.toFixed(1)} hours of reviews from ${fmtD(imp[0].d)} to ${fmtD(imp[imp.length-1].d)}. `+netMsg(rows.map(([d,m])=>[d,[m,null,null]]),$('impRep').checked)}
$('impFile').onchange=async()=>{$('impPrev').classList.remove('err');const f=$('impFile').files[0];imp=null;impWords=impKanji=0;$('impOpts').hidden=true;$('impStatus').textContent='';if(!f)return;$('impPrev').textContent='Reading file…';
  impJ=null;try{const j=JSON.parse(await f.text());if(!Array.isArray(j.cards))throw 0;impJ=j;
    const ra=Array.isArray(j.reviewActivity)?j.reviewActivity:[];
    imp=ra.filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.d)).map(x=>({d:x.d,r:+x.r||0,ms:+x.ms||0})).filter(x=>x.r>0||x.ms>0).sort((a,b)=>a.d<b.d?-1:1);
    const known=j.cards.filter(c=>c&&(+c.s===2||+c.s===5));impWords=known.length;
    const when=c=>{let l=c.l;if(typeof l==='string'){try{l=JSON.parse(l)}catch(e){l=[]}}const t=(Array.isArray(l)&&l.length&&l[0].dt)||+c.ca||0;return t?key(new Date(t*1000)):null};
    // words: a day with a mass import (300+) counts as words already known before tracking
    const per={};known.forEach(c=>{const k=when(c);if(k)per[k]=(per[k]||0)+1});const big=Object.keys(per).filter(k=>per[k]>300);let base=0;big.forEach(k=>{base+=per[k];delete per[k]});
    impHist=impWords?weekly(per,base,impWords):null;
    const hasText=known.some(c=>typeof c.t==='string'&&c.t);const kf=new Map();
    if(hasText)known.forEach(c=>{const d=when(c)||'';(String(c.t||'').match(KJ)||[]).forEach(ch=>{if(!kf.has(ch)||(d&&d<kf.get(ch)))kf.set(ch,d)})});
    impKanji=kf.size;const kper={};let kbase=0;kf.forEach(d=>{if(!d||big.includes(d))kbase++;else kper[d]=(kper[d]||0)+1});impKHist=impKanji?weekly(kper,kbase,impKanji):null;
    $('impWtxt').textContent=`Update my known words to ${impWords.toLocaleString()}`+(st.words?` (now ${st.words.toLocaleString()})`:'');$('impW').parentElement.hidden=!impWords;$('impW').checked=!!impWords;
    $('impKtxt').textContent=`Update my kanji to ${impKanji.toLocaleString()}`+(st.kanji?` (now ${st.kanji.toLocaleString()})`:'')+'. A kanji counts once a known word uses it.';$('impK').parentElement.hidden=!impKanji;$('impK').checked=!!impKanji;
    // The cards themselves, with their schedules, go to Study > SRS (the same import as the one there).
    const nowS=Date.now()/1000,cards=j.cards.filter(c=>c&&+c.s!==4),due=cards.filter(c=>[1,2,3].includes(+c.s)&&+c.du&&+c.du<=nowS).length;
    $('impCtxt').textContent=`Add my ${cards.length.toLocaleString()} Jiten cards to Study > SRS with their review schedules`+(due?` (${due.toLocaleString()} due now)`:'');$('impC').parentElement.hidden=!cards.length;$('impC').checked=!!cards.length;$('impCk').parentElement.hidden=!cards.length;
    $('impNoK').hidden=hasText||!impWords;$('impTime').parentElement.hidden=!imp.length;
    $('impPrev').textContent=impWords||imp.length||cards.length?'':'This backup has no known words or reviews in it yet.';$('impOpts').hidden=!impWords&&!imp.length&&!cards.length;impSummary()}
  catch(e){$('impPrev').classList.add('err');$('impPrev').textContent="That doesn't look like a Jiten Complete Backup. On Jiten, choose Export, then Complete Backup, and pick the .json it downloads."}};
['impEst','impRep','impTime'].forEach(id=>$(id).onchange=impSummary);
$('impGo').onclick=async()=>{const w=$('impW').checked&&impWords,k=$('impK').checked&&impKanji,t=$('impTime').checked&&imp&&imp.length,c=!$('impC').parentElement.hidden&&$('impC').checked&&impJ;if(!w&&!k&&!t&&!c){$('impStatus').textContent='Nothing checked.';return}
  let cr=null;if(c){const say=x=>$('impStatus').textContent=x;say('Adding your cards…');try{cr=await srsJiten(impJ,say)}catch(e){say("The cards couldn't be added. Try again.");return}
    if($('impCk').checked){say('Marking the kanji in words you know…');try{cr.kk=await srsKanjiKnown()}catch(e){}}}
  const res=t?mergeDays(impTimeRows().map(([d,m])=>[d,[m,null,null]]),$('impRep').checked):null;
  if(w){st.words=impWords;st.wH=impHist||snap(st.wH,impWords)}if(k){st.kanji=impKanji;st.kH=impKHist||snap(st.kH,impKanji)}refresh();
  $('impStatus').textContent='Done: '+[cr&&`${(cr.add+cr.upd).toLocaleString()} cards added or updated in Study > SRS`+(cr.same?` (${cr.same.toLocaleString()} already up to date)`:''),cr&&cr.kk&&`${cr.kk.toLocaleString()} kanji from words you know marked as known`,w&&'known words updated',k&&'kanji updated',res&&doneMsg(res)].filter(Boolean).join(', ')+'.'+(cr?' '+sRetMsg(cr):'');confetti($('impGo').getBoundingClientRect(),40,1);impSummary()};
/*IMPORTS*/
function setDate(d){const t=today();if(d>t)d=t;$('date').value=key(d);fill()}
$('prev').onclick=()=>{const d=parse($('date').value);d.setDate(d.getDate()-1);setDate(d)};
$('next').onclick=()=>{const d=parse($('date').value);d.setDate(d.getDate()+1);setDate(d)};
$('date').onchange=()=>{if($('date').value)setDate(parse($('date').value))};
// Add time: pick a kind, and the time in the box is added to that day's total. Edit totals sets the day's totals themselves.
const AEX=['Jiten reviews, Genki or Quartet study','Anime, dramas, movies, podcasts, YouTube','Graded readers, manga, novels, games'];
function setAcat(c){acat=c;document.querySelectorAll('#aSeg [data-ac]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ac===c));$('aEx').textContent=AEX[c];aSum()}
$('aSeg').onclick=e=>{const b=e.target.closest('[data-ac]');if(b)setAcat(+b.dataset.ac)};setAcat(1);
[1,5,10,30].forEach(n=>{const b=document.createElement('button');b.type='button';b.textContent='+'+n+'m';b.onclick=()=>{const v=toMin($('fA').value);$('fA').value=hm((isNaN(v)?0:v)+n);aSay('')};$('aChips').append(b)});
{const x=document.createElement('button');x.type='button';x.id='aClr';x.className='off';x.textContent='Clear';x.onclick=()=>{$('fA').value='';aSay('');$('aChips').firstChild.focus()};$('aChips').append(x)}
function aSay(t,bad){const s=$('status');s.textContent=t;s.classList.toggle('err',!!bad);$('fA').classList.toggle('bad',!!bad);aSum()}
$('form').onsubmit=e=>{e.preventDefault();const raw=$('fA').value,m=toMin(raw);
  if(isNaN(m)||!(m>0)){aSay(raw.trim()&&isNaN(m)?'Could not read "'+raw+'". Try 45, 1:30 or 1.5h.':'Type how long first, like 20.',true);$('fA').focus();return}
  $('fA').value='';addTime(acat,m)};
$('fA').addEventListener('input',()=>aSay(''));
const dayV=d=>{const r=st.days.find(x=>x[0]===d);return r?[+r[1]||0,+r[2]||0,+r[3]||0]:[0,0,0]};
function addTime(cat,mins){const d=$('date').value,v=dayV(d);v[cat]+=mins;const tsel=$('fT').value?(st.bc[+$('fT').value]||{}).t:'';
  dayPut(d,v,tsel,()=>{const tx=ttlApply(mins);return ()=>{if(tx&&tx.v&&tx.r>=tx.v)banner(`That's the end of ${tx.t}. Mark it finished with the Finished button in Library.`);
    aSay(`Added ${hm(mins)} to ${ANM[cat]}, now ${hm(v[cat])} ${d===key(today())?'today':'on '+parse(d).toLocaleDateString('en-US',{month:'short',day:'numeric'})}.`)}})}
// Sets a day's three totals, keeps its sessions in step and celebrates a goal.
function dayPut(d,v,tsel,mid){const r=st.days.find(x=>x[0]===d),was3=dayV(d),was=was3[0]+was3[1]+was3[2],now=v[0]+v[1]+v[2],g=dGoal();if(r)r.splice(1,5,...v,0,0);else st.days.push([d,...v,0,0]);
  if(d===key(today()))wkPick=null;ssForm(d,was3,v,tsel);const say=mid&&mid();
  // Written to this device's storage before anything redraws, so the time is kept even if a redraw fails or the page reloads.
  // The redraw and the effects can't stop what called this, like the timer's question closing.
  save();try{refresh();if(say)say();
  const gb=$('go');if(now>was){pop(gb,'flash');floatAt(gb.getBoundingClientRect(),'+'+hm(now-was))}
  if(d===key(today())){pop($('ring').closest('.ringwrap'));if(g&&was<g&&now>=g){const rr=$('ring').getBoundingClientRect();setTimeout(()=>confetti(rr,90,1.4),150);banner('Daily goal met. 🎉')}else if(now>was)confetti(gb.getBoundingClientRect(),18,.7)}}catch(e){setTimeout(()=>{throw e})}}
$('aFix').onclick=()=>{const d=$('date').value,was=dayV(d),sm=a=>a[0]+a[1]+a[2],dn=d===key(today())?'today':parse(d).toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const sh=lsheet(`<h3>Edit totals for ${dn}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0 0 6px">What you type here replaces the totals saved for this day.</p>
    ${[1,2,0].map(c=>`<div class="field"><label for="cx${c}">${esc(ANM[c])}</label><input id="cx${c}" value="${was[c]?hm(was[c]):''}" placeholder="0:00"></div>`).join('')}
    <p class="small" id="cxP" style="margin:6px 0 0" aria-live="polite"></p><div class="save"><button type="button" class="go" data-cx>Save totals</button></div>`,
    (e,close)=>{if(!e.target.closest('[data-cx]'))return;const v=rd(),bad=v.findIndex(isNaN);if(bad>=0){$('cxP').textContent='Could not read "'+$('cx'+bad).value+'". Try 45, 1:30 or 1.5h.';$('cx'+bad).focus();return}
      close();let back=[];dayPut(d,v,'',()=>{const n=sm(was)-sm(v);back=n>0?tlBack(d,n):[]});aSay(`Totals saved for ${dn}.`);if(back.length)banner('Took '+back.map(([t,mm])=>hm(mm)+' back off '+t).join(' and ')+'.')},()=>$('aFix').focus());
  sh.el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();sh.el.querySelector('[data-cx]').click()}});
  const rd=()=>[0,1,2].map(c=>toMin($('cx'+c).value));
  [0,1,2].forEach(c=>$('cx'+c).addEventListener('input',()=>{const v=rd(),n=v.some(isNaN)?0:sm(was)-sm(v),b=n>0?tlBack(d,n,true):[];$('cxP').textContent=b.length?'Saving takes '+b.map(([t,m])=>hm(m)+' back off '+t).join(' and ')+'.':''}))};
$('chSel').onchange=()=>{chart=$('chSel').value;$('yr').hidden=chart!=='year';$('rsSel').hidden=chart!=='speed'&&chart!=='chars';draw()};
$('yr').onchange=()=>draw();
const tabs=[...document.querySelectorAll('.nav button')];
// Study holds Kana, Words, Grammar, Shadowing and Tests (practice tests, v204; scores also on Progress); Stats holds Progress, Time (data-sub charts: averages, reading speed, charts), Recap (your year and sharing) and History (v205). Finished-title stats sit under Titles > Finished and the year in review on Progress (v199). Each part keeps its own panel (p-kana, p-words…), so show('words') still works.
// A part marked data-off (Kana after Stage 0, History with no sessions; Time hides its charts before 14 logged days) isn't offered. The switcher shows only when a group has two or more parts.
const GRP={study:['kana','words','grammar','shadow','tests'],stats:['progress','charts','recap','hist']};
const grpOf=t=>Object.keys(GRP).find(g=>GRP[g].includes(t));
const subOn=t=>{const b=document.querySelector('#subnav [data-sub='+t+']');return !!b&&!b.dataset.off};
function subPick(g){let last='';try{last=localStorage.getItem(STORE+'-sub-'+g)||''}catch(e){}return GRP[g].includes(last)&&subOn(last)?last:GRP[g].find(subOn)||GRP[g][0]}
function subSync(t){const g=grpOf(t),sn=$('subnav');if(!sn)return;const on=g?GRP[g].filter(subOn):[];
  sn.querySelectorAll('button').forEach(b=>{b.hidden=!on.includes(b.dataset.sub);b.setAttribute('aria-selected',b.dataset.sub===t)});sn.hidden=on.length<2;
  sn.setAttribute('aria-label',g==='study'?'Study':'Stats')}
function show(t){if(t==='tstats'){try{libMode='fin';libSave()}catch(e){}t='library'}if(t==='year')t='recap';if(GRP[t])t=subPick(t);else{const g=grpOf(t);if(g&&!subOn(t))t=subPick(g)}
  const g=grpOf(t);if(g)try{localStorage.setItem(STORE+'-sub-'+g,t)}catch(e){}
  tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===(g||t)));subSync(t);document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!=='p-'+t);if(wkPick){wkPick=null;goalDay()}if(t==='today')try{qsDraw()}catch(e){}try{runBar()}catch(e){}try{gFsSync()}catch(e){}try{localStorage.setItem(STORE+'-tab',t)}catch(e){};if(t==='charts')requestAnimationFrame(()=>{try{inDraw()}catch(e){}draw();drawAll();heatmap()});if(t==='hist')histDraw();if(t==='library'){libDraw();setTimeout(()=>{try{readDraw()}catch(e){}},0)}if(t==='recap')try{drawLYear()}catch(e){}if(t==='read')setTimeout(()=>imDraw(),0);if(t==='kana')setTimeout(()=>knDraw(),0);if(t==='grammar')setTimeout(()=>{try{grDraw()}catch(e){}},0);if(t==='progress')setTimeout(()=>{try{swDraw()}catch(e){}try{lbDraw()}catch(e){}},0);if(t==='shadow')setTimeout(()=>{try{shPanel()}catch(e){}},0);if(t==='words')setTimeout(()=>{try{srsDraw()}catch(e){}try{mnDraw()}catch(e){}},0);scrollTo(0,0)}
tabs.forEach(b=>b.onclick=()=>show(b.dataset.tab));
$('subnav').onclick=e=>{const b=e.target.closest('[data-sub]');if(b)show(b.dataset.sub)};
st=load();setDate(today());try{const t=localStorage.getItem(STORE+'-tab');if(t)show(t)}catch(e){}
new ResizeObserver(draw).observe($('svg'));if($('svg2'))new ResizeObserver(drawAll).observe($('svg2'));
try{podTimerFix()}catch(e){}quiet=true;refresh();quiet=false;tLoop();jaInit();
/*SYNC*/
}
