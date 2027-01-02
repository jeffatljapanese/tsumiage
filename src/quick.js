// ---------- Quick start (top of Today) ----------
// In place of a splash screen: what to do next, picked from the student's own state.
// Order: the next kana step (while learning kana), due cards, small covers of what they're playing, watching and reading (qcList; or something
// to read), and a podcast to put on while running, cooking or cleaning (podGo in immersion.js). While the podcast player is open, it has the
// controls and the button goes. The first button is the one main action; the others are quieter. No pop-up, nothing to dismiss.
// Add time is the card below, so it gets no button up here.
const qsTimerOn=()=>!!(st.timer&&(st.timer.start||st.timer.acc||st.timer.dn));
// A title read in Tsumiage's reader on another device (its place syncs by file, with the file's name) but with no file here
// and no copy in the Drive list: the tap says so and offers to add the file, rather than starting a timer.
// The same check marks the title's card on the Titles tab. One volume only matches its own file (ベルセルク 04 isn't ベルセルク 41).
// A file named nothing like its title (ベルセルク 05 on Berserk) is known from the reading sessions, which keep the file's name and its title. They're in the
// sheet and in a backup, so this still works after a restore, when the Drive list is another account's and stays behind.
const qsRead=x=>new Set((st.ss||[]).filter(s=>s[9]===x.t&&/^(Manga|Book) reader$/.test(s[6])).map(s=>s[5].slice(0,60)));
const qsPos=x=>{if(!/^(manga|book)$/.test(KIND(x.y)))return[];const ns=ttNames(x).map(t=>[lnowKey(t),isVolT(t)]),rd=qsRead(x);
  return Object.values(st.pos||{}).filter(P=>{const n=String((P&&P.n)||''),kp=lnowKey(n);return n&&rd.has(n)||kp.length>2&&ns.some(([kt,vt])=>kt.length>2&&(kp===kt||!vt&&(kp.includes(kt)||kt.includes(kp))))}).sort((a,b)=>(+b.t||0)-(+a.t||0))};
const qsElsewhere=x=>qsPos(x).length>0;
// The name of the file that matched, so the sheet can say which one.
const qsElseName=x=>{const P=qsPos(x)[0];return P?String(P.n||''):''};
// What a tap does on such a title, from its cover on Today or the Add file button on its Titles card: add the file here, or just time it.
function qsMiss(t){lsheet(`<h3>${esc(t.t)} isn't on this device<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0 0 12px">${(n=>n?`You read ${esc(n)} in Tsumiage on another device or in another browser`:'You read it in Tsumiage on another device')(qsElseName(t))}, and the file stays where you added it. Add the file here to keep reading from your place. Or press Save to my Drive in its ⋯ menu on the other device, and it opens here too.</p><div class="share2"><button type="button" class="prim" data-m="drv">My Google Drive</button><button type="button" data-m="dev">This device</button><button type="button" data-m="tm">Just time it</button></div>`,
  (e,close)=>{const m=e.target.closest('[data-m]');if(!m)return;close();const v=m.dataset.m;if(v==='drv')drvPick({title:t.t});else if(v==='dev')rDevPick(t.t);else{if($('timer').offsetParent===null)show('today');setTimeout(()=>qsTime(t),0)}})}
// ---- The covers ----
// Up to three, always in this order: a game, something to watch, something to read. Each is the one used last of its kind, so there's nothing to set up.
// Show on Today (Titles ⋯) keeps a title there: those come first, whatever their kind, and the rest fills with the kinds not there yet.
// st.tdy: {title: when it was turned on}. Only three fit, so the three turned on last count. Podcasts have Passive listening instead.
const QC_MAX=3,qcKind=y=>{const k=KIND(y);return y==='Podcast'?-1:k==='game'?0:k==='manga'||k==='book'?2:1};
const qcPins=()=>{const P=st.tdy||{};return st.bc.filter(x=>!x.st&&P[x.t]&&qcKind(x.y)>=0).sort((a,b)=>P[b.t]-P[a.t]).slice(0,QC_MAX)};
// When each title was last used, from its sessions, and for a book or manga its newest place in the reader. Time with no session only has a day.
function qcUsed(){const m=new Map(),put=(t,at)=>{if(t&&at>(m.get(t)||0))m.set(t,at)};
  (st.tl||[]).forEach(e=>put(e[1],parse(e[0]).getTime()));(st.ss||[]).forEach(s=>put(s[9]||s[5],s[8]||s[2]||parse(s[1]).getTime()));if(qsTimerOn())put(st.timer.t,Infinity);
  return x=>Math.max(m.get(x.t)||0,+(qsPos(x)[0]||{}).t||0)}
// Only titles in Now (nlSplit in library.js), which come with the last used first.
function qcList(){const pin=qcPins(),now=nlSplit().now.map(([x,i])=>({x,i,k:qcKind(x.y)})).filter(o=>o.k>=0),out=now.filter(o=>pin.includes(o.x));
  now.filter(o=>!pin.includes(o.x)).forEach(o=>{if(out.length<QC_MAX&&!out.some(z=>z.k===o.k))out.push(o)});
  return out.sort((a,b)=>a.k-b.k||a.i-b.i)}
// The switch in a title's ⋯ menu. A fourth one takes the place of the one turned on longest ago.
const qcFull=()=>{const p=qcPins();return p.length===QC_MAX?p[QC_MAX-1]:null};
const qcOpt=x=>{if(qcKind(x.y)<0)return'';const f=qcFull();return qcPins().includes(x)?'<button data-o="tdy">Stop keeping it on Today<small>Today goes back to what you used last</small></button>'
  :`<button data-o="tdy">Show on Today<small>${f?`Three fit, so it takes the place of ${esc(f.t)}`:'Keeps it there until you turn this off'}</small></button>`};
function qcToggle(x){const on=!qcPins().includes(x),f=on?qcFull():null,P={};st.bc.forEach(b=>{const v=(st.tdy||{})[b.t];if(v&&b!==x&&b!==f)P[b.t]=v});if(on)P[x.t]=Math.max(Date.now(),...Object.values(P).map(v=>v+1));
  st.tdy=P;refresh();banner(on?`${x.t} stays on Today${f?`, in place of ${f.t}`:''}.`:`Today goes back to what you used last.`)}
function qsItems(){const out=[];
  // Kana, only while it's still on the student's Study menu.
  if(!st.kana&&subOn('kana')){const q=kQuick();if(q)out.push({id:'kana',t:q.t,s:q.s})}
  // The same label as the Study tab's SRS button (sGoLabel in srs.js).
  try{const g=sGoLabel(srsCounts());if(g.n)out.push({id:'srs',t:g.t,s:g.s})}catch(e){}
  const cv=qcList();cv.forEach(({x,i})=>{const el=$('lnow').querySelector(`.lni[data-li="${i}"] [data-rd]`);
    // The line under the title says what the tap does. Read only when it opens the title's file; with no file it only times it.
    const on=qsTimerOn()&&st.timer.t===x.t,miss=!el&&!on&&qsElsewhere(x);
    out.push({id:'title',x,t:x.t,s:el?'Read':miss?'Add file':on?st.timer.start?'Timer running':'Timer paused':'Start timer',rd:el?el.dataset.rd:'',miss})});
  if(!cv.length&&st.kana)out.push({id:'find',t:'Find something to read',s:'Books and videos by level'});
  const p=pod?null:podPick();if(p)out.push({id:'pod',ic:1,t:'Passive listening',s:podTitle(p.x)});
  return out}
const QS_HP='<svg class="qshp" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="2.5" y="13.5" width="5" height="7.5" rx="2" fill="currentColor"/><rect x="16.5" y="13.5" width="5" height="7.5" rx="2" fill="currentColor"/></svg>';
function qsDraw(){gkSoon();const box=$('qs');if(!box)return;const it=qsItems();box._it=it;const nc=it.filter(x=>x.id==='title').length;let c=0;
  const h=it.map((x,n)=>x.id==='title'?`${c++?'':`<div class="qcs" style="--n:${nc}">`}<button type="button" class="qsb qc" data-q="${n}"><span class="qcv" aria-hidden="true">${coverHTML(x.t,x.x.c)}</span><span class="qcb"><b>${esc(tagless(x.t))}</b><small>${esc(x.s)}</small></span></button>${c===nc?'</div>':''}`
    :`<button type="button" class="qsb${n?x.ic?' qspod':'':' prim qsmain'}" data-q="${n}">${n?`<span class="qst">${x.ic?QS_HP:''}${esc(x.t)}</span>${x.ic?`<small class="qst mute">${esc(x.s)}</small>`:''}`:`<b class="qst">${x.ic?QS_HP:''}${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}`}</button>`).join('');
  if(box._h!==h){box._h=h;box.innerHTML=h}box.hidden=!it.length}
$('qs').onclick=async e=>{const b=e.target.closest('[data-q]');if(!b)return;const x=($('qs')._it||[])[+b.dataset.q];if(!x)return;
  if(x.id==='kana'){kV={v:'home'};show('kana');return}
  if(x.id==='srs'){tHold=Date.now();show('words');try{await SR.ready}catch(e){}$('srsGo').click();return}
  if(x.id==='find'){imPrefSet({sec:'read'});show('read');return}
  if(x.id==='pod'){podGo(b);return}
  if(x.id==='title'){const t=st.bc.find(b=>b.t===x.t&&!b.st);if(!t)return;
    if(x.rd){rdOpen(x.rd,null);return}
    if(x.miss){qsMiss(t);return}
    qsTime(t)}};
function qsTime(t){
    const tm=$('timer');tm.scrollIntoView({behavior:'smooth',block:'center'});
    if(qsTimerOn()){if(st.timer.t!==t.t)banner(st.timer.start?'Your timer is already running. Save it first.':'Your timer is paused. Save it first.');pop(tm);return}
    const k=KIND(t.y);setCat(k==='manga'||k==='book'||k==='game'?2:1);st.timer={acc:0,start:Date.now(),cat:tcat,t:t.t};save();tLoop();pop(tm)}
// Cards load from this browser's storage after the first draw, so draw again once they're in.
SR.ready.then(()=>setTimeout(()=>{try{qsDraw()}catch(e){}},0));
