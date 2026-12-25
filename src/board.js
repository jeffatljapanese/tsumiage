
// ---------- Class leaderboard ----------
// Students who share with Jeff can tick "Show me on the class leaderboard" in Settings > Sharing, with a name they pick.
// Tsumiage's Cloudflare Worker ranks them each time someone looks: days studied, then minutes, over the past 7 days.
// It answers with the top 10 and the asker's own spot, and only names, days and minutes. Jeff turns the board on or off in Settings.
// The class goal bar is apart from the ranking: every student who shares with Jeff counts toward it and sees it, as one total with no names.
const LBD_KEY=STORE+'-lbd2',ME_KEY=STORE+'-me',LB_TOP=10;
let lbData=null,lbBusy=false,lbAt=0,lbMine=null,lbOnNow=null;
try{lbData=JSON.parse(ls.get(LBD_KEY))}catch(e){}
// The signed-in Google account, kept with the sheet it belongs to so a switch of account is noticed.
async function meEmail(){const sid=ls.get(K.sid)||'';try{const m=JSON.parse(ls.get(ME_KEY));if(m&&m.s===sid&&m.e)return m.e}catch(e){}
  if(!tokenOk())return null;const r=await api('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)'),e=((r&&r.user&&r.user.emailAddress)||'').toLowerCase();
  if(e)ls.set(ME_KEY,JSON.stringify({s:sid,e}));return e}
let lbIsJeff=null;
async function lbJeff(){if(lbIsJeff!==null)return lbIsJeff;try{const m=await meEmail();if(m===null)return false;lbIsJeff=m===TEACHER}catch(e){return false}return lbIsJeff}
const lbFirst=n=>String(n||'').trim().split(/\s+/)[0]||'';
// Runs after each sync, so the board and the class list are fresh whenever the app is open.
function lbTick(){try{lbLoad(false)}catch(e){}try{swDraw(false)}catch(e){}}

async function lbLoad(force){if(lbBusy||!cloudOk()||!tokenOk()||!navigator.onLine)return;const c=st.shc||{};if(!c.on&&!c.lb&&!(await lbJeff()))return;
  if(!force&&Date.now()-lbAt<5*60e3)return;lbBusy=true;lbAt=Date.now();
  try{const j=await cloud('/board?today='+pshK(today()));lbOnNow=!!j.on;
    lbData={on:!!j.on,total:+j.total||0,goal:+j.goal||0,tm:+j.tm||0,at:Date.now(),rows:(j.rows||[]).map(x=>[+x[0]||0,String(x[1]||''),+x[2]||0,+x[3]||0,x[4]?1:0])};ls.set(LBD_KEY,JSON.stringify(lbData))}
  catch(e){console.warn('leaderboard',e)}
  lbBusy=false;lbDraw(true)}

function lbRow(x){const me=!!x[4];return`<li class="lbrow${me?' me':''}"><span class="lbrk">${x[0]}</span><span class="lbnm">${esc(x[1])}${me?' <em>you</em>':''}</span><span class="lbd"><b>${x[2]}</b> ${x[2]===1?'day':'days'}</span><span class="lbm">${minTxt(x[3])}</span></li>`}
async function lbDraw(noLoad){const card=$('lbCard');if(!card||!window.__syncReady)return;const signed=everSigned()&&!!ls.get(K.sid)&&cloudOk(),jeff=signed&&await lbJeff(),c=st.shc||{};
  if($('viewSet'))$('viewSet').hidden=!jeff;
  // rank: this student is on the ranking, or it's Jeff. Others who share get the card for the class goal alone.
  const d=lbData,rank=!!(jeff||c.lb),goal=!!(d&&d.goal>0&&(jeff||c.on));card.hidden=!signed||!(rank||goal);$('lbH').firstChild.textContent=rank?'Leaderboard ':'Class goal ';$('lbH').lastElementChild.textContent=rank?'番付':'クラスの目標';
  const on=d?d.on:lbOnNow;let body='',note='';
  if(jeff){$('lbOnB').hidden=on!==false;$('lbOffB').hidden=on!==true;
    $('lbSetNote').textContent=on?`On. ${d&&d.total?d.total+(d.total===1?' student is':' students are')+' on it.':'No students have opted in yet.'} Students see the top ${LB_TOP} and their own spot.`
      :'Rank students who opt in by days studied, then minutes, over the past 7 days. Students turn it on in Settings, under Sharing, and pick the name shown. Only students on it can see it.'}
  setVals();if(card.hidden)return;
  if(!rank){}
  else if(!d)note='Loading…';
  else if(!d.on)note=jeff?'Turn it on in Settings, under Your class.':"You're on the list. Jeff hasn't turned on the class leaderboard yet.";
  else if(!d.rows.length)note=jeff?'No students have opted in yet. They turn it on in Settings > Sharing.':'Nobody is on the leaderboard yet.';
  else{const top=d.rows.slice(0,LB_TOP),me=d.rows.find(x=>x[4]);
    body=`<ol class="lblist">${top.map(lbRow).join('')}${me&&!top.includes(me)?`<li class="lbgap" aria-hidden="true">⋯</li>${lbRow(me)}`:''}</ol>`;
    if(jeff&&d.rows.length>LB_TOP)note=`Students see the top ${LB_TOP} and their own spot. ${d.rows.length} students are on it.`}
  // The class goal bar: everyone who shares, together, past 7 days, toward the weekly hours Jeff sets.
  if(goal){const h=Math.round(d.tm/60),done=d.tm>=d.goal*60;
    body=`<div class="bar lbgoal"><div class="lab"><span>${rank?'Class goal':'Everyone together'}${done?' · Done':''}</span><span>${h.toLocaleString()} of ${d.goal.toLocaleString()} hours</span></div><div class="trk"><div class="fill" style="width:${Math.min(100,d.tm/(d.goal*60)*100).toFixed(1)}%"></div></div></div>`+body}
  if(jeff&&$('lbGoal')&&document.activeElement!==$('lbGoal'))$('lbGoal').value=d&&d.goal?d.goal:'';
  $('lbSub').textContent=d&&(d.on||goal)&&d.at?'Past 7 days · updated '+ago(d.at):'Past 7 days';$('lbRe').hidden=!(d&&(d.on||goal));
  $('lbBody').innerHTML=body;$('lbNote').textContent=note;$('lbNote').hidden=!note;
  if(!noLoad)lbLoad(false)}
function lbSay(t){['lbSt','lbSt2'].forEach(i=>{if($(i))$(i).textContent=t||''})}
async function lbSet(on){if(!tokenOk()){try{await connect(false)}catch(e){return}}lbSay(on?'Turning on…':'Turning off…');
  try{await cloud('/board',{method:'POST',body:JSON.stringify({on})});lbOnNow=on;await lbLoad(true);lbSay(on?'Turned on.':'Turned off.')}
  catch(e){lbSay("Couldn't change it. Check your connection and try again.")}lbDraw(true)}
$('lbGoal').onchange=async()=>{const raw=$('lbGoal').value.trim(),h=raw?Math.round(+raw):0;if(!(h>=0&&h<=10000)){lbSay('Type a number of hours, or leave it blank.');return}
  if(!tokenOk()){try{await connect(false)}catch(e){return}}lbSay('Saving…');
  try{await cloud('/goal',{method:'POST',body:JSON.stringify({h})});await lbLoad(true);lbSay(h?`Class goal set to ${h} hours a week.`:'Class goal turned off.')}
  catch(e){lbSay("Couldn't save it. Check your connection and try again.")}lbDraw(true)};
$('lbOnB').onclick=()=>lbSet(true);
$('lbOffB').onclick=()=>{if(confirm('Turn off the class leaderboard? Students stop seeing it. Their choice to be on it is kept for when you turn it back on.'))lbSet(false)};
$('lbRe').onclick=async()=>{if(!tokenOk()){try{await connect(false)}catch(e){return}}await lbLoad(true)};

// ----- Settings: the leaderboard tick, shown once sharing with Jeff is on -----
function lbSetDraw(){const c=st.shc||{};$('lbOn').checked=!!c.lb;$('lbNameRow').hidden=!c.lb;
  if(document.activeElement!==$('lbName'))$('lbName').value=c.lbn||lbFirst(c.n||$('pshName').value)}
$('lbOn').onchange=()=>{const on=$('lbOn').checked;$('lbOn').checked=!on;
  const name=($('lbName').value.trim()||lbFirst($('pshName').value)).slice(0,24);
  pshDo(async()=>{const c=st.shc||{};
    if(on){if(!name)throw{msg:'Type your name first.'};if(!c.on)throw{msg:'Share with Jeff first.'};c.lb=1;c.lbn=c.lbn||name}else c.lb=0;
    st.shc=c;save();try{await cardWrite(true)}catch(e){c.lb=on?0:1;st.shc=c;save();throw e}
    lbAt=0;try{await lbLoad(true)}catch(e){}},
    on?'Adding you…':'Taking you off…',on?"You're on the class leaderboard.":"You're off the class leaderboard.")};
$('lbName').onchange=async()=>{const n=$('lbName').value.trim().slice(0,24),c=st.shc||{};if(!n||n===(c.lbn||''))return;c.lbn=n;st.shc=c;save();
  if(c.on&&tokenOk()){try{await cardWrite(true);lbAt=0;lbLoad(true);pshSay('Leaderboard name updated.')}catch(e){pshSay(pshErr(e))}}};
