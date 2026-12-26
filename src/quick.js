// ---------- Quick start (top of Today) ----------
// In place of a splash screen: up to four buttons for what to do next, picked from the student's own state.
// Order: the next kana step (while learning kana), due cards, the title they're on (or something to read), and a podcast to put on
// while running, cooking or cleaning (podGo in immersion.js). While the podcast player is open, it has the controls and the button goes.
// The first is the one main action; the others are quieter. No pop-up, nothing to dismiss.
// Add time is the card below, so it gets no button up here.
const QS_VERB=y=>y==='Manga'||y==='Novel'||y==='Graded reader'?'Keep reading':y==='Podcast'?'Keep listening':y==='Game'?'Keep playing':'Keep watching';
const qsTimerOn=()=>!!(st.timer&&(st.timer.start||st.timer.acc||st.timer.dn));
// A title read in Tsumiage's reader on another device (its place syncs by file, with the file's name) but with no file here
// and no copy in the Drive list: the tap says so and offers to add the file, rather than starting a timer.
// The same check marks the title's card on the Titles tab. One volume only matches its own file (ベルセルク 04 isn't ベルセルク 41).
const qsElsewhere=x=>{if(!/^(manga|book)$/.test(KIND(x.y)))return false;const kt=lnowKey(x.t),vt=isVolT(x.t);if(kt.length<3)return false;
  return Object.values(st.pos||{}).some(P=>{const kp=lnowKey((P&&P.n)||'');return kp.length>2&&(kp===kt||!vt&&(kp.includes(kt)||kt.includes(kp)))})};
// The name of the file that matched, so the sheet can say which one.
const qsElseName=x=>{const kt=lnowKey(x.t),vt=isVolT(x.t),P=Object.values(st.pos||{}).filter(P=>{const kp=lnowKey((P&&P.n)||'');return kp.length>2&&(kp===kt||!vt&&(kp.includes(kt)||kt.includes(kp)))}).sort((a,b)=>(+b.t||0)-(+a.t||0))[0];return P?String(P.n||''):''};
// What a tap does on such a title, from Today's top button or the Add file button on its Titles card: add the file here, or just time it.
function qsMiss(t){lsheet(`<h3>${esc(t.t)} isn't on this device<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0 0 12px">${(n=>n?`You read ${esc(n)} in Tsumiage on another device or in another browser`:'You read it in Tsumiage on another device')(qsElseName(t))}, and the file stays where you added it. Add the file here to keep reading from your place. A file added from Google Drive opens on every device you sign in on.</p><div class="share2"><button type="button" class="prim" data-m="drv">My Google Drive</button><button type="button" data-m="dev">This device</button><button type="button" data-m="tm">Just time it</button></div>`,
  (e,close)=>{const m=e.target.closest('[data-m]');if(!m)return;close();const v=m.dataset.m;if(v==='drv')drvPick({title:t.t});else if(v==='dev')rDevPick();else{if($('timer').offsetParent===null)show('today');setTimeout(()=>qsTime(t),0)}})}
function qsItems(){const out=[];
  // Kana, only while it's still on the student's Study menu.
  if(!st.kana&&subOn('kana')){const q=kQuick();if(q)out.push({id:'kana',t:q.t,s:q.s})}
  // The same label as the Study tab's SRS button (sGoLabel in srs.js).
  try{const g=sGoLabel(srsCounts());if(g.n)out.push({id:'srs',t:g.t,s:g.s})}catch(e){}
  const i=st.bc.findIndex(x=>!x.st);
  if(i>=0){const x=st.bc[i],el=$('lnow').querySelector(`.lni[data-li="${i}"] [data-rd]`);
    // "Keep reading" only when the tap opens the title's file. With no file it only times it, so the label says so.
    const on=qsTimerOn()&&st.timer.t===x.t,pz=on&&!st.timer.start,k=KIND(x.y),rd=k==='manga'||k==='book'||k==='game',miss=!el&&!on&&qsElsewhere(x);
    out.push({id:'title',t:el||miss?`${QS_VERB(x.y)} ${x.t}`:on?`${pz?'Timer paused':'Timer running'}: ${x.t}`:`Start timer: ${x.t}`,s:el?'Opens the reader':miss?'The file isn\'t on this device':on?'':rd?'Counts as Reading':'Counts as Listening',i,rd:el?el.dataset.rd:'',miss})}
  else if(st.kana)out.push({id:'find',t:'Find something to read',s:'Books and videos by level'});
  const p=pod?null:podPick();
  if(p){const j=out.findIndex(x=>x.id==='title'&&!x.rd&&!x.miss&&!qsTimerOn()&&st.bc[x.i].t===p.x.t);if(j>=0)out.splice(j,1);
    out.push({id:'pod',ic:1,t:'Hands-free listening',s:podTitle(p.x)})}
  return out}
const QS_HP='<svg class="qshp" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="2.5" y="13.5" width="5" height="7.5" rx="2" fill="currentColor"/><rect x="16.5" y="13.5" width="5" height="7.5" rx="2" fill="currentColor"/></svg>';
function qsDraw(){gkSoon();const box=$('qs');if(!box)return;const it=qsItems();box._it=it;
  const h=it.map((x,n)=>`<button type="button" class="qsb${n?x.ic?' qspod':'':' prim qsmain'}" data-q="${n}">${n?`<span class="qst">${x.ic?QS_HP:''}${esc(x.t)}</span>${x.ic?`<small class="qst mute">${esc(x.s)}</small>`:''}`:`<b class="qst">${x.ic?QS_HP:''}${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}`}</button>`).join('');
  if(box._h!==h){box._h=h;box.innerHTML=h}box.hidden=!it.length}
$('qs').onclick=async e=>{const b=e.target.closest('[data-q]');if(!b)return;const x=($('qs')._it||[])[+b.dataset.q];if(!x)return;
  if(x.id==='kana'){kV={v:'home'};show('kana');return}
  if(x.id==='srs'){show('words');try{await SR.ready}catch(e){}$('srsGo').click();return}
  if(x.id==='find'){show('read');return}
  if(x.id==='pod'){podGo(b);return}
  if(x.id==='title'){const t=st.bc[x.i];if(!t)return;
    if(x.rd){rdOpen(x.rd,null);return}
    if(x.miss){qsMiss(t);return}
    qsTime(t)}};
function qsTime(t){
    const tm=$('timer');tm.scrollIntoView({behavior:'smooth',block:'center'});
    if(qsTimerOn()){if(st.timer.t!==t.t)banner(st.timer.start?'Your timer is already running. Save it first.':'Your timer is paused. Save it first.');pop(tm);return}
    const k=KIND(t.y);setCat(k==='manga'||k==='book'||k==='game'?2:1);st.timer={acc:0,start:Date.now(),cat:tcat,t:t.t};save();tLoop();pop(tm)}
// Cards load from this browser's storage after the first draw, so draw again once they're in.
SR.ready.then(()=>setTimeout(()=>{try{qsDraw()}catch(e){}},0));
