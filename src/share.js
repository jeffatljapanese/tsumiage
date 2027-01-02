// ---------- Sharing progress with Jeff, and Jeff's class list ----------
// A student can share a short summary of their progress, and their whole log, with Jeff. Nothing is shared until they turn it on.
// The summary goes to Tsumiage's Cloudflare Worker (cloudflare/tsumiage.js) after each sync, signed with their Google sign-in.
// The Worker keeps one row per student and deletes it the moment they stop. Only Jeff's account can read the class list.
// The whole log stays in their own Google Drive, shared view only with Jeff through Drive (tchSheet in sync.js).
const PSH_KEY=STORE+'-shc',SW_KEY=STORE+'-sw2';
const pshK=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
// Dates as text: a day n days on, and the Monday of its week.
const dayAdd=(k,n)=>{const d=new Date(k+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)},dayMon=k=>dayAdd(k,-((new Date(k+'T12:00:00Z').getUTCDay()+6)%7));
const stageOf=s=>{if(!s.kana)return 0;let i=1;for(let j=2;j<STAGES.length;j++){const g=STAGES[j];if((+s.words||0)>=g.w&&(+s.kanji||0)>=g.k)i=j;else break}return i};
// The summary, worked out from a log (this device's, or a whole sheet someone shared before summaries existed).
function cardOf(s){const m=new Map();(s.days||[]).forEach(r=>{if(+r[1]||+r[2]||+r[3])m.set(r[0],[+r[1]||0,+r[2]||0,+r[3]||0])});
  const t=today(),ks=[...m.keys()].sort(),ser=[];
  for(let d=ks.length?parse(ks[0]):new Date(t);d<=t;d.setDate(d.getDate()+1)){const v=m.get(pshK(d))||[0,0,0];ser.push({d:new Date(d),srs:v[0],lis:v[1],read:v[2]})}
  const sk=streaks(ser),m0=monday(t),wk=ser.filter(x=>pshK(x.d)>=m0),a30=ser.slice(-30),sum=(a,f)=>a.reduce((p,x)=>p+f(x),0);
  const rec=[];for(let i=13;i>=0;i--){const d=new Date(t);d.setDate(d.getDate()-i);const v=m.get(pshK(d))||[0,0,0];rec.push([pshK(d),v[1],v[2],v[0]])}
  const now=(s===st?nlSplit().now.map(e=>e[0]):(s.bc||[]).filter(b=>!b.st)).slice(0,12).map(b=>[String(b.t),String(b.y||''),+b.r||0,+b.v||0,b.u||'']);
  return{n:'',stg:stageOf(s),path:s.noPath?'off':'on',w:+s.words||0,k:+s.kanji||0,g:+s.goal||0,sk:sk.cur,best:sk.best,
    wl:sum(wk,x=>x.lis),wr:sum(wk,x=>x.read),ws:sum(wk,x=>x.srs),a30:Math.round(sum(a30,x=>x.lis+x.read+x.srs)/Math.max(1,a30.length)),
    h:Math.round((sum(ser,x=>x.lis+x.read+x.srs)/60+preOf(s))*10)/10,last:ks.length?ks[ks.length-1]:'',fin:(s.finished||[]).length,lb:0,lbn:'',rec,now}}
// The second part of the summary, x: the lesson, grammar, reviews, new words and the hours of each week, all worked out here, so no card, sentence or
// answer is sent. set is what Jeff can ask to fix (fixset.js). at is the day it was made. What this device doesn't know is left out, and the Worker keeps the last x when an older version sends none.
// les: the furthest lesson started in Textbooks (a tick, a finished drill set, or one left partway), or the next one once everything in it is done. Only
// opening a lesson doesn't count. 1-23 is Genki, 101-112 Quartet. gd: grammar points done, on their own or in their lesson's mixed set.
// miss: up to 3 points with 2 or more sentences missed and not answered right since (sr in grammar.js), as [point, sentences].
function cardGram(){const L=st.gramL||{},g=L.g||{},gx=L.gx||{},gc=(st.genkiL||{}).c||{},done=GDRILLS.map((d,i)=>!!(g[gPid(i)]||gx[d.l])),on=new Set(GDRILLS.filter((d,i)=>g[gPid(i)]).map(d=>d.l));
  Object.keys(gx).forEach(l=>on.add(+l));Object.keys(gc).forEach(l=>{if(Object.keys(gc[l]||{}).length)on.add(+l)});
  Object.entries(st.gset||{}).forEach(([k,e])=>{if(!e||!e.i||e.z)return;const n=+k.slice(1);if(k[0]==='l')on.add(n);else if(k[0]==='g'&&GDRILLS[n])on.add(GDRILLS[n].l)});
  let les=Math.max(0,...[...on].filter(l=>l>=1&&l<=23||qkHas(l)));
  if(les&&GDRILLS.every((d,i)=>d.l!==les||done[i])&&(les>100||GKI(les).every(x=>(gc[les]||{})[x.id]))){const n=les===23?101:les+1;if(n<=23||qkHas(n))les=n}
  const by={};Object.entries(L.sr||{}).forEach(([k,e])=>{const p=+k.split('.')[0];if(e&&!e.s&&GDRILLS[p])by[p]=(by[p]||0)+1});
  return{les,gd:done.filter(Boolean).length,miss:Object.entries(by).filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,3).map(([p,n])=>[+p,n])}}
// due: cards that come up on each of the next 30 days, today first, with what's late in today. rn and ro: reviews in the last 30 days, and how many were
// remembered, counted like Your cards on Stats. nw: words studied for the first time last month and this month, counted like Wrapped. Last month is null when they began this month.
let cxC=null;
function cardRevs(){const now=Date.now(),t0=sMid(now),k=sGen+'|'+t0;if(cxC&&cxC.k===k)return cxC.v;const v={},due=new Array(30).fill(0);let any=false;
  for(const c of sLive()){if(c.sus||c.q.st===0)continue;any=true;const d=Math.max(0,Math.round((sMid(sBackAt(c,now))-t0)/SDAY));if(d<30)due[d]++}
  if(any)v.due=due;let first=Infinity;v.rn=v.ro=0;for(const r of SR.revs.values()){if(r.undone)continue;if(r.t<first)first=r.t;if(r.st===2&&r.t>=now-30*SDAY){v.rn++;if(r.g>1)v.ro++}}
  if(first<Infinity){const P=wrPer('m'+key(today()).slice(0,7)),Q=wrPer(P.prev);v.nw=[[Q.pre,first<P.a.getTime()?wrWords(Q).length:null],[P.pre,wrWords(P).length]]}
  cxC={k,v};return v}
// wk: minutes in each of the last 13 weeks, Monday to Sunday, this week last. It starts with the first week that has any time.
function cardX(){const m=new Map(),t=key(today()),m0=monday(today());st.days.forEach(r=>{const n=(+r[1]||0)+(+r[2]||0)+(+r[3]||0);if(n>0&&r[0]<=t){const k=monday(parse(r[0]));m.set(k,(m.get(k)||0)+n)}});
  const wk=[];if(m.size){const a=[...m.keys()].sort()[0];for(let i=12;i>=0;i--){const k=dayAdd(m0,-7*i);if(k>=a)wk.push(Math.round(m.get(k)||0))}}
  return Object.assign({at:t,wk,set:fxSet()},cardGram(),cardRevs())}
const myCard=()=>{const c=st.shc||{};return Object.assign(cardOf(st),{x:cardX(),n:c.n||'',lb:c.lb?1:0,lbn:c.lb?String(c.n||'').slice(0,24):'',sid:ls.get(K.sid)||''})};

// ----- sending your summary -----
const cloudOk=()=>!!cloudBase();
async function cardWrite(force,start){const c=st.shc;if(!c||!c.on||!c.n||!cloudOk()||!tokenOk())return;const v=myCard(),h=JSON.stringify(v);if(!force&&ls.get(PSH_KEY)===h)return;
  // A Worker from before x or its newest part (x: 2) answers with less: the summary goes again at the next sync, so the new part isn't lost while the two are updated.
  const r=await cloud('/share',{method:'PUT',body:JSON.stringify({name:c.n,card:v,start:start?1:0})});if(r&&(r.x>=2||r.removed))ls.set(PSH_KEY,h)}
// Someone who shared before there was more in it hears once (st.shc.v, synced): 2 is v600, 3 is Fix settings. It waits for the sync to end and while they study.
let cnT=0;
function cardNews(){const c=st.shc;if(!c||!c.on||c.v>=3||lbIsJeff||document.hidden||bdBusy())return;const was=c.v;c.v=3;save();
  banner(was>=2?'Jeff can now see which starter decks you have on, and ask to fix your settings.':`Jeff can now see your lesson, reviews, grammar and starter decks too, and ask to fix your settings${c.lb?'. The leaderboard shows your streak':''}.`,false,['See what',()=>setGo('sfShare')])}
// Runs after each sync.
async function cardSync(){try{await cardWrite(false)}catch(e){if(e&&e.auth&&!tokenOk())throw e;console.warn('progress summary',e)}try{lbTick()}catch(e){}try{await lbJeff();clearTimeout(cnT);cnT=setTimeout(()=>{try{cardNews()}catch(e){}},1500)}catch(e){}}
async function pshTo(){const c=st.shc||{};const n=$('pshName').value.trim().slice(0,24)||c.n;if(!n)throw{msg:'Type your name first, so Jeff knows whose progress it is.'};
  c.n=n;c.on=1;c.v=3;st.shc=c;save();
  try{await cardWrite(true,true);await tchSheet(true)}catch(e){c.on=0;st.shc=c;save();throw e}}
async function pshStop(){const c=st.shc||{};
  // Stopping deletes your summary from the Worker at once, takes you off the leaderboard and ends Jeff's view of your log.
  await cloud('/share',{method:'DELETE'});await tchSheet(false);st.shc={n:c.n};ls.del(PSH_KEY);save()}
function pshErr(e){if(e&&e.msg)return e.msg;if(e&&e.auth)return'Your Google sign-in expired. Reconnect and try again.';
  return"Couldn't change sharing. Check your connection and try again."}

// ----- Settings > Sharing -----
async function pshDraw(){const box=$('pshSet');if(!box)return;const signed=everSigned()&&!!ls.get(K.sid);$('pshOff').hidden=signed;$('pshOn').hidden=!signed;setVals();if(!signed)return;
  const c=st.shc||{};if(document.activeElement!==$('pshName'))$('pshName').value=c.n||(st.dc&&st.dc.n)||'';try{lbSetDraw()}catch(e){}
  $('pshPrev').innerHTML=swDetail(myCard(),true);
  $('pshJeff').checked=!!c.on;$('lbTick').hidden=!c.on;$('pshJeff').disabled=!cloudOk()||!tokenOk();
  $('pshWho').innerHTML=!cloudOk()?"Sharing with Jeff isn't set up yet.":!tokenOk()?'<button type="button" data-sign>Reconnect to Google</button> to change sharing.':''}
function pshSay(t){$('pshSt').textContent=t||''}
async function pshDo(f,busy,done){if(!tokenOk()){pshSay('Your Google sign-in expired. Reconnect to Google first.');return}
  const els=[...$('pshOn').querySelectorAll('button,input')];els.forEach(x=>x.disabled=true);pshSay(busy);
  try{await f();pshSay(typeof done==='function'?done():done)}catch(e){pshSay(pshErr(e))}
  els.forEach(x=>x.disabled=false);pshDraw()}
$('pshName').onchange=async()=>{const n=$('pshName').value.trim().slice(0,24),c=st.shc||{};if(!n||n===(c.n||''))return;c.n=n;st.shc=c;save();
  if(c.on&&tokenOk()){try{await cardWrite(true);if(c.lb){lbAt=0;lbLoad(true)}pshSay('Name updated.')}catch(e){pshSay(pshErr(e))}}pshDraw()};
$('pshJeff').onchange=()=>{const on=$('pshJeff').checked;$('pshJeff').checked=!on;
  // One switch for Jeff: the summary and the whole log go together. Off also takes you off the leaderboard.
  pshDo(async()=>{if(on){await pshTo();lbAt=0;lbLoad(true)}else await pshStop();try{lbDraw(true)}catch(e){}},
    on?'Sharing with Jeff…':'Stopping…',on?'Shared with Jeff.':'Stopped sharing with Jeff. Your summary was deleted.')};

// ----- Progress tab: Jeff's class list -----
// Every student who shares with Jeff, from the Worker in one request. Only Jeff's account sees this card.
let swG=false,swRows=[],swHtml='',swBusy=false,swAt=0,swSort='n',swOpen=null,swUp=0;
try{const x=JSON.parse(ls.get(SW_KEY));if(x&&Array.isArray(x.r)){swRows=x.r.map(r=>Object.assign({},r,{gn:+r.gn||0,c:cardNorm(r.c),fix:fxNorm(r.fix)}));swUp=+x.at||0;swG=!!x.g}}catch(e){}
const minTxt=m=>{m=Math.round(m||0);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const dayTxt=k=>{if(!k)return'not yet';const d=Math.round((today()-parse(k))/864e5);return d<=0?'today':d===1?'yesterday':d<7?d+' days ago':parse(k).toLocaleDateString(undefined,{month:'short',day:'numeric'})};
// Last studied, to the minute when the Worker knows it (la, studiedAt in cloudflare/tsumiage.js): today, or up to 12 hours back over midnight. The day otherwise.
const swLast=c=>{const d=dayTxt(c.last);if(!c.last||!c.la)return d;const m=Math.max(0,Math.floor((Date.now()-Date.parse(c.la))/6e4));return d!=='today'&&m>=720||m>=1440?d:m<1?'just now':m<60?m+' min ago':Math.floor(m/60)+' h ago'};
const stgTxt=c=>c.path==='off'?'Off path':STAGES[c.stg]?STAGES[c.stg].n.replace('Stage ',''):'';
const swDay=k=>/^20\d\d-\d\d-\d\d$/.test(k)&&!isNaN(Date.parse(k));
// Numbers as numbers and text as text, whatever comes back, so the table and detail can't be fed anything else.
function cardNorm(o){o=o&&typeof o==='object'?o:{};const c={};['stg','w','k','g','sk','best','wl','wr','ws','a30','h','fin','lb'].forEach(k=>c[k]=+o[k]||0);
  ['n','path','last','up','lbn','sid'].forEach(k=>c[k]=String(o[k]==null?'':o[k]));c.la=isNaN(Date.parse(o.la))?'':String(o.la);
  c.rec=(Array.isArray(o.rec)?o.rec:[]).filter(r=>Array.isArray(r)&&swDay(r[0])).map(r=>[String(r[0]),+r[1]||0,+r[2]||0,+r[3]||0]);
  c.now=(Array.isArray(o.now)?o.now:[]).filter(Array.isArray).map(r=>[String(r[0]),String(r[1]||''),+r[2]||0,+r[3]||0,String(r[4]||'')]);
  const x=o.x&&typeof o.x==='object'?o.x:{},ns=(a,n)=>(Array.isArray(a)?a:[]).slice(0,n).map(v=>+v||0),dk=swDay(x.at);
  c.x={at:dk?x.at:'',les:+x.les||0,gd:+x.gd||0,rn:+x.rn||0,ro:+x.ro||0,wk:dk?ns(x.wk,13):[],due:dk?ns(x.due,30):[],miss:(Array.isArray(x.miss)?x.miss:[]).filter(Array.isArray).map(r=>[+r[0]||0,+r[1]||0]).slice(0,3),
    nw:(Array.isArray(x.nw)?x.nw:[]).filter(r=>Array.isArray(r)&&/^\d{4}-\d\d$/.test(r[0])).map(r=>[r[0],r[1]==null?null:+r[1]||0]).slice(0,2)};
  const s=x.set;if(dk&&s&&typeof s==='object'){const b=v=>+v?1:0,d=s.dk||{};c.x.set={ka:b(s.ka),kl:b(s.kl),jx:b(s.jx),dk:{}};FXD.forEach(k=>{if(k in d)c.x.set.dk[k]=b(d[k])})}return c}
// A summary is as old as the student's last save. These work out what it says for the day Jeff looks, so someone who went quiet doesn't keep an old week or streak.
// Past 7 days, today with them, the same days as the leaderboard (week in cloudflare/tsumiage.js): [listening, reading, SRS and grammar].
const swWk=c=>{const t=key(today()),m0=dayAdd(t,-6),L=(c.rec||[]).filter(r=>r[0]>=m0&&r[0]<=t);return[1,2,3].map(i=>L.reduce((p,r)=>p+r[i],0))},swWkT=c=>swWk(c).reduce((a,b)=>a+b,0);
// The streak, with its one rest day a week (streaks in main.js): over once the days since its last day take more than that.
// Its last day is the last one that counted (skOn), which a shorter day after it doesn't move. The same as streakOn in cloudflare/tsumiage.js.
function swSk(c,t=key(today())){if(!c.sk||!swDay(c.last))return 0;const v=new Map((c.rec||[]).map(r=>[r[0],r[1]+r[2]+r[3]])),L=v.has(c.last)?[...v.keys()].filter(d=>skOn(d,v.get(d))).sort().pop():c.last;if(!L)return 0;if(L>=t)return c.sk;let w='',used=false,run=true;
  for(let d=[...v.keys()].concat(L).filter(d=>d>=dayAdd(L,-20)).sort()[0];d<t;d=dayAdd(d,1)){const m=dayMon(d);if(m!==w){w=m;used=false}if(d===L||skOn(d,v.get(d)))run=true;else if(run){if(used){if(d>L)return 0;run=false}used=true}}return c.sk}
// Reviews waiting: what was due then, and what has come up since. Blank without cards. Past 30 days there may be more.
const swDue=c=>{const x=c.x||{};if(!x.due||!x.due.length)return'';const d=Math.max(0,Math.round((today()-parse(x.at))/864e5));return x.due.slice(0,d+1).reduce((a,b)=>a+b,0).toLocaleString()+(d>29?'+':'')};
// How often they remember, once there are 20 reviews in the 30 days.
const swRem=c=>{const x=c.x||{};return x.rn>=20?Math.round(x.ro/x.rn*100)+'%':''};
// The last 13 weeks up to this one, as [Monday, minutes].
function swWeeks(c){const x=c.x||{};if(!x.wk||!x.wk.length)return[];const a=dayMon(x.at),m0=monday(today()),L=x.wk.map((m,i)=>[dayAdd(a,-7*(x.wk.length-1-i)),m]);for(let k=dayAdd(a,7);k<=m0&&L.length<200;k=dayAdd(k,7))L.push([k,0]);return L.slice(-13)}
const swLes=l=>!l?'':l>100?'Quartet L'+(l-100):'Genki L'+l,swMiss=c=>((c.x||{}).miss||[]).filter(m=>GDRILLS[m[0]]).map(m=>gPlain(GDRILLS[m[0]].t)),swMo=k=>parse(k+'-01').toLocaleDateString('en-US',{month:'long'});
async function swLoad(force){if(swBusy||!everSigned()||!tokenOk()||!navigator.onLine||!cloudOk()||!(await lbJeff()))return;if(!force&&Date.now()-swAt<5*60e3)return;swBusy=true;swAt=Date.now();swState('Updating…');
  try{const j=await cloud('/class');swRows=(j.students||[]).map(x=>({e:String(x.email||''),f:String(x.first||''),c:cardNorm(x.card),ok:x.ok!==0,g:!!x.g,gn:+x.gn||0,fix:fxNorm(x.fix)}));swG=!!j.google;swUp=Date.now();
    swSave();lbOnNow=!!j.board;swState('')}
  catch(e){swState(e&&e.auth?'Reconnect to Google to update.':"Couldn't update. Check your connection.")}
  swBusy=false;swDraw(true)}
const swSave=()=>ls.set(SW_KEY,JSON.stringify({r:swRows,at:swUp,g:swG}));
function swState(t){if($('swSt'))$('swSt').textContent=t}
const SW_COLS=[['n','Name'],['stg','Learning stage'],['les','Lesson'],['w','Words'],['wk','Past 7 days'],['a30','Avg a day'],['sk','Streak'],['last','Last studied']];
const swVal=(c,k)=>k==='wk'?swWkT(c):k==='sk'?swSk(c):k==='les'?c.x.les:k==='last'?c.last&&c.last+c.la:k==='n'?(c.n||'').toLowerCase():c[k]||0;
// Someone who shares but isn't in the class yet: they wait at the top of the list for one tap from Jeff.
const swWait=x=>x.ok===false;
const swNew=x=>x.f&&Date.now()-Date.parse(x.f)<7*864e5;
function swDraw(noLoad){const card=$('swCard');if(!card)return;const signed=everSigned()&&cloudOk();
  if(!signed){card.hidden=true;return}
  lbJeff().then(j=>{card.hidden=!j;if(j&&!noLoad)swLoad(false)});if(card.hidden&&lbIsJeff!==true)return;
  const L=swRows;$('swEmpty').hidden=!!L.length;$('swFind').hidden=L.length<9;$('swTbl').hidden=!L.length;$('swExp').hidden=!L.length;
  const nw=L.filter(swWait).length;$('swSub').textContent=L.length?`${L.length} ${L.length===1?'student':'students'}`+(nw?` · ${nw} waiting`:'')+(swUp?' · updated '+ago(swUp):''):'';
  const q=($('swFind').value||'').trim().toLowerCase();
  let rows=L.filter(x=>!q||x.c.n.toLowerCase().includes(q));
  const dir=swSort==='n'?1:-1;rows.sort((a,b)=>{const x=swVal(a.c,swSort),y=swVal(b.c,swSort);return swWait(b)-swWait(a)||(x<y?-1:x>y?1:0)*dir});
  const html=`<thead><tr>${SW_COLS.map(([k,l])=>`<th class="sw-${k}"><button type="button" data-sws="${k}" aria-pressed="${swSort===k}">${l}</button></th>`).join('')}<th class="sw-go"></th></tr></thead><tbody>`+rows.map(x=>{const c=x.c,id=x.e;
    const nm=esc(c.n||'Someone'),no=!c.last,quiet=no?!swNew(x):(today()-parse(c.last))/864e5>=4;
    return`<tr class="swr${swOpen===id?' open':''}" data-swi="${esc(id)}" tabindex="0" aria-expanded="${swOpen===id}"><td class="sw-n"><b>${nm}</b>${swWait(x)?` <button type="button" class="swadd" data-swadd="${esc(id)}" aria-label="Approve ${nm}">Approve</button>`:swNew(x)?' <span class="swnew">New</span>':''}</td><td class="sw-stg">${esc(stgTxt(c))}</td><td class="sw-les">${swLes(c.x.les)}</td><td class="sw-w">${c.w||!no?c.w.toLocaleString():''}</td><td class="sw-wk">${no?'':minTxt(swWkT(c)).replace(/ (h|min)/g,"&nbsp;$1")}</td><td class="sw-a30">${no?'':minTxt(c.a30)}</td><td class="sw-sk">${no?'':swSk(c)?'🔥 '+swSk(c):'0'}</td><td class="sw-last${quiet?' quiet':no?' mute':''}">${swLast(c)}</td><td class="sw-go"><i aria-hidden="true"></i></td></tr>`
      +(swOpen===id?`<tr class="swd"><td colspan="9">${swDetail(c)}${swG?`<label class="chkrow"><input type="checkbox" data-swg="${esc(id)}"${x.g?' checked':''}><span>Read manga pages with Google${x.gn?`<br><small class="mute">${x.gn} ${x.gn===1?'page':'pages'} this month</small>`:''}</span></label>`:''}${fxLine(x)}<div class="acctbtns" style="margin-top:12px">${fxBtn(x)}${/^[\w-]+$/.test(c.sid)?`<a class="btnlink" href="https://docs.google.com/spreadsheets/d/${c.sid}/edit" target="_blank" rel="noopener">Open their log</a>`:''}<button type="button" data-swrm="${esc(id)}">Remove</button></div></td></tr>`:'')}).join('')+'</tbody>';
  // Only redrawn when something changed, and a row that has focus gets it back.
  if(html!==swHtml){const a=document.activeElement,f=a&&a.matches('tr.swr')?a.dataset.swi:'';$('swTbl').innerHTML=html;swHtml=html;if(f){const r=[...$('swTbl').querySelectorAll('tr.swr')].find(r=>r.dataset.swi===f);if(r)r.focus({preventScroll:true})}}}
// The detail for one person. Also used in Settings to show students exactly what they share.
function swDetail(c,self){const mx=Math.max(c.g||0,...(c.rec||[]).map(r=>r[1]+r[2]+r[3]),1);
  // One column a day: the amount on top, then SRS, reading and listening stacked in the colors Stats uses, then the weekday and date.
  const rec=c.rec||[],md=k=>parse(k).toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const bars=rec.map(r=>{const t=r[1]+r[2]+r[3],d=parse(r[0]),pt=(m,k)=>m?`<i class="${k}" style="flex:${m} 0 0"></i>`:'';return`<div class="swbar" title="${md(r[0])}: ${minTxt(r[1])} listening, ${minTxt(r[2])} reading, ${minTxt(r[3])} SRS and grammar"><div class="swcol">${t?`<b>${dur(t)}</b><div class="swst" style="height:${(t/mx*100).toFixed(1)}%">${pt(r[3],'s')}${pt(r[2],'r')}${pt(r[1],'l')}</div>`:''}</div><em><span lang="ja">${'日月火水木金土'[d.getDay()]}</span> ${d.getDate()}</em></div>`}).join('');
  const now=(c.now||[]).map(([t,y,r,v,u0])=>{const u=u0||(y?defU(y):''),unit=(!v&&r===1?W1:W)[u]||'';return`<li><b>${esc(t)}</b> <span class="mute">${esc(y)}${u==='none'||!unit?'':v?` · ${r} of ${v} ${unit}`:r?` · ${r} ${unit} so far`:''}</span>${v&&u!=='none'?`<div class="lbar"><i style="width:${Math.min(100,r/v*100)}%"></i></div>`:''}</li>`}).join('');
  const X=c.x||{},sk=swSk(c),[wl,wr,ws]=swWk(c),no=!c.last,rem=swRem(c),due=swDue(c),nw=(X.nw||[]).filter(r=>r[1]!=null).reverse(),ym=key(today()).slice(0,7);
  // Reviews, new words and grammar, each with a line or two. One with nothing to say is left out.
  const box=(h,L)=>{L=L.filter(Boolean);return L.length?`<div><b>${h}</b>${L.map(l=>`<p>${l}</p>`).join('')}</div>`:''},grp=box('Reviews',[due&&`<b>${due}</b> waiting`,rem&&`<b>${rem}</b> remembered, last 30 days`])
    +box('New words',nw.map(([k,n])=>`<b>${n.toLocaleString()}</b> in ${swMo(k)}${k===ym?' so far':''}`))
    +box('Grammar',[X.gd&&`<b>${X.gd}</b> ${X.gd===1?'point':'points'} done`,swMiss(c).length&&`Keeps missing<span class="swmiss">${swMiss(c).map(t=>`<span>${esc(t)}</span>`).join('')}</span>`]);
  // Hours in each of the last 13 weeks, so a slow drop shows. A month's name goes under its first week, and the last bar is this week so far.
  const W13=swWeeks(c),mw=Math.max(60,...W13.map(w=>w[1])),hr=m=>m?m>=570?Math.round(m/60):Math.max(.1,Math.round(m/6)/10):'';
  const wks=W13.length>1?`<div class="small swdays"><b>Hours a week</b></div><div class="swweeks" role="img" aria-label="Hours a week: ${W13.map(([k,m])=>md(k)+', '+(hr(m)||0)).join('; ')}">${W13.map(([k,m],i)=>{const last=i===W13.length-1,mo=k.slice(0,7);
    return`<div class="swbar${last?' now':''}" title="${last?'This week so far':'Week of '+md(k)}: ${minTxt(m)}"><div class="swcol">${m?`<b>${hr(m)}</b><i style="height:${(m/mw*100).toFixed(1)}%"></i>`:''}</div><em>${last?'Now':!i&&W13.length>2&&W13[1][0].slice(0,7)!==mo||i&&W13[i-1][0].slice(0,7)===mo?'':md(k).slice(0,3)}</em></div>`}).join('')}</div>`:'';
  return`<div class="swdet">
    <div class="swfacts"><span><b>${c.path==='off'?'Off':esc(STAGES[c.stg]?STAGES[c.stg].n:'')}</b>${c.path==='off'?'learning path':esc(STAGES[c.stg]?STAGES[c.stg].name:'')}</span>${X.les?`<span><b>Lesson ${chN(X.les)}</b>${chBook(X.les)}</span>`:''}${c.w||!no?`<span><b>${c.w.toLocaleString()}</b>words</span>`:''}${c.k||!no?`<span><b>${c.k.toLocaleString()}</b>kanji</span>`:''}${no?'':`<span><b>${sk}</b>day streak${c.best>sk?` (best ${c.best})`:''}</span><span><b>${minTxt(c.a30)}</b>a day, last 30 days</span>`}${c.h||!no?`<span><b>${(c.h||0).toLocaleString()}</b>hours all time</span>`:''}</div>
    ${grp?`<div class="swgrp small">${grp}</div>`:''}
    ${no?'':`<div class="swwk small"><b>Past 7 days:</b> ${minTxt(wl)} listening, ${minTxt(wr)} reading, ${minTxt(ws)} SRS and grammar${c.g?` · goal ${minTxt(c.g)} a day`:''}</div>`}
    ${rec.length&&!no?`<div class="small swdays"><b>${md(rec[0][0])} to ${md(rec[rec.length-1][0])}</b></div><div class="swbars" role="img" aria-label="Study time each day, ${md(rec[0][0])} to ${md(rec[rec.length-1][0])}">${bars}</div><div class="key swkey"><span><i class="l"></i>Listening</span><span><i class="r"></i>Reading</span><span><i class="s"></i>SRS and Grammar</span></div>`:''}
    ${wks}
    ${now?`<div class="small" style="margin-top:12px"><b>Titles under Now</b></div><ul class="swnow small">${now}</ul>`:''}
    <div class="mute small" style="margin-top:8px">${no?'Nothing logged yet':`${c.fin} ${c.fin===1?'title':'titles'} finished · last studied ${swLast(c)}`}${self?'':c.whole?' · from their whole sheet':c.up?' · updated '+ago(Date.parse(c.up)):''}</div></div>`}
$('swTbl').onclick=async e=>{if(fxTap(e))return;const s=e.target.closest('[data-sws]');if(s){swSort=s.dataset.sws;swDraw(true);return}
  const ad=e.target.closest('[data-swadd]');if(ad){const id=ad.dataset.swadd,x=swRows.find(r=>r.e===id);if(!x)return;ad.disabled=true;
    try{await cloud('/class',{method:'POST',body:JSON.stringify({add:id})});x.ok=true;swSave();swState(`Approved ${x.c.n||'this student'}.`);lbAt=0;lbLoad(true)}
    catch(err){swState(err&&err.auth?'Reconnect to Google first.':"Couldn't approve them. Check your connection.")}swHtml='';swDraw(true);return}
  const rm=e.target.closest('[data-swrm]');if(rm){const id=rm.dataset.swrm,x=swRows.find(r=>r.e===id),nm=x&&x.c.n||'this student';
    if(!confirm(`Remove ${nm} from your list? Their summary is deleted. They come back only if they turn on Share with Jeff again.`))return;
    rm.disabled=true;try{await cloud('/class?email='+encodeURIComponent(id),{method:'DELETE'});swRows=swRows.filter(r=>r.e!==id);swSave();swOpen=null;swState('Removed '+nm+'.')}
    catch(err){rm.disabled=false;swState(err&&err.auth?'Reconnect to Google first.':"Couldn't remove. Check your connection.")}swDraw(true);return}
  if(e.target.closest('a,button,label'))return;const r=e.target.closest('tr.swr');if(r){swOpen=swOpen===r.dataset.swi?null:r.dataset.swi;swDraw(true)}};
// Google page reading costs Jeff money past the free pages, so it's off for each student until he ticks it. Then it's on for them, and they can switch it off in the reader.
$('swTbl').onchange=async e=>{const t=e.target.closest('[data-swg]');if(!t)return;const id=t.dataset.swg,x=swRows.find(r=>r.e===id),on=t.checked;if(!x)return;t.disabled=true;
  try{await cloud('/students',{method:'POST',body:JSON.stringify({[on?'add':'remove']:[id]})});x.g=on;swSave();swState(`Google reading is ${on?'on':'off'} for ${x.c.n||'this student'}.`)}
  catch(err){swState(err&&err.auth?'Reconnect to Google first.':"Couldn't change it. Check your connection.")}
  swHtml='';swDraw(true)};
$('swTbl').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr.swr')){e.preventDefault();e.target.click()}};
$('swFind').oninput=()=>swDraw(true);
$('swRe').onclick=()=>{if(!tokenOk()){connect(false).then(()=>swLoad(true));return}swLoad(true)};
// Export to a sheet: a copy of the class as it is now, in a new Google Sheet in Jeff's Drive. It doesn't update by itself.
$('swExp').onclick=async()=>{if(!tokenOk()){try{await connect(false)}catch(e){return}}const b=$('swExp');b.disabled=true;swState('Making the sheet…');
  try{await swLoad(true);const d=new Date().toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
    const s=await api(SHEETS,{method:'POST',body:JSON.stringify({properties:{title:`Tsumiage class (${d})`},sheets:[
      {properties:{title:'Class',gridProperties:{frozenRowCount:1}}},{properties:{title:'Last 14 days',gridProperties:{frozenRowCount:1}}},{properties:{title:'Weeks',gridProperties:{frozenRowCount:1}}}]})});
    const cls=[['Name','Google account','Learning stage','Lesson','Known words','Known kanji','Daily goal (min)','Streak (days)','Longest streak (days)','Past 7 days listening (min)','Past 7 days reading (min)','Past 7 days SRS and grammar (min)','30-day average (min a day)','All-time hours','Reviews waiting','Remembered, last 30 days','New words this month','New words last month','Grammar points done','Keeps missing','Titles finished','Last studied','On the leaderboard','Sharing since','Updated']];
    const wks=[['Name','Week starting','Hours']],ym=key(today()).slice(0,7),lm=dayAdd(ym+'-01',-1).slice(0,7),nwIn=(c,k)=>{const r=c.x.nw.find(r=>r[0]===k);return r&&r[1]!=null?r[1]:''};
    const days=[['Name','Date','Listening (min)','Reading (min)','SRS and grammar (min)']];
    swRows.forEach(({e,f,c})=>{cls.push([c.n,e,stgTxt(c),swLes(c.x.les),c.w,c.k,c.g,swSk(c),c.best,...swWk(c),c.a30,c.h,swDue(c).replace(/,/g,''),swRem(c),nwIn(c,ym),nwIn(c,lm),c.x.gd||'',swMiss(c).join(', '),c.fin,c.last,c.lb?'Yes':'No',f.slice(0,10),c.up.slice(0,16).replace('T',' ')]);
      c.rec.forEach(r=>days.push([c.n,r[0],r[1],r[2],r[3]]));swWeeks(c).forEach(([k,m])=>wks.push([c.n,k,Math.round(m/6)/10]))});
    await api(`${SHEETS}/${s.spreadsheetId}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[{range:'Class!A1',values:cls},{range:"'Last 14 days'!A1",values:days},{range:'Weeks!A1',values:wks}]})});
    $('swSt').innerHTML=`Made "Tsumiage class (${esc(d)})" in your Drive. <a href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(s.spreadsheetId)}/edit" target="_blank" rel="noopener">Open it</a>`}
  catch(e){swState(e&&e.auth?'Your Google sign-in expired. Try again.':"Couldn't make the sheet. Check your connection and try again.")}
  b.disabled=false};
