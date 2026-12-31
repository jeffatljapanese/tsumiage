// ---------- Sharing progress with Jeff, and Jeff's class list ----------
// A student can share a short summary of their progress, and their whole log, with Jeff. Nothing is shared until they turn it on.
// The summary goes to Tsumiage's Cloudflare Worker (cloudflare/tsumiage.js) after each sync, signed with their Google sign-in.
// The Worker keeps one row per student and deletes it the moment they stop. Only Jeff's account can read the class list.
// The whole log stays in their own Google Drive, shared view only with Jeff through Drive (tchSheet in sync.js).
const PSH_KEY=STORE+'-shc',SW_KEY=STORE+'-sw2';
const pshK=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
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
const myCard=()=>{const c=st.shc||{};return Object.assign(cardOf(st),{n:c.n||'',lb:c.lb?1:0,lbn:c.lb?String(c.n||'').slice(0,24):'',sid:ls.get(K.sid)||''})};

// ----- sending your summary -----
const cloudOk=()=>!!cloudBase();
async function cardWrite(force,start){const c=st.shc;if(!c||!c.on||!c.n||!cloudOk()||!tokenOk())return;const v=myCard(),h=JSON.stringify(v);if(!force&&ls.get(PSH_KEY)===h)return;
  await cloud('/share',{method:'PUT',body:JSON.stringify({name:c.n,card:v,start:start?1:0})});ls.set(PSH_KEY,h)}
// Runs after each sync.
async function cardSync(){try{await cardWrite(false)}catch(e){if(e&&e.auth&&!tokenOk())throw e;console.warn('progress summary',e)}try{lbTick()}catch(e){}}
async function pshTo(){const c=st.shc||{};const n=$('pshName').value.trim().slice(0,24)||c.n;if(!n)throw{msg:'Type your name first, so Jeff knows whose progress it is.'};
  c.n=n;c.on=1;st.shc=c;save();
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
try{const x=JSON.parse(ls.get(SW_KEY));if(x&&Array.isArray(x.r)){swRows=x.r.map(r=>Object.assign({},r,{gn:+r.gn||0}));swUp=+x.at||0;swG=!!x.g}}catch(e){}
const minTxt=m=>{m=Math.round(m||0);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const dayTxt=k=>{if(!k)return'never';const d=Math.round((today()-parse(k))/864e5);return d<=0?'today':d===1?'yesterday':d<7?d+' days ago':parse(k).toLocaleDateString(undefined,{month:'short',day:'numeric'})};
const stgTxt=c=>c.path==='off'?'Off path':STAGES[c.stg]?STAGES[c.stg].n.replace('Stage ',''):'';
// Numbers as numbers and text as text, whatever comes back, so the table and detail can't be fed anything else.
function cardNorm(o){o=o&&typeof o==='object'?o:{};const c={};['stg','w','k','g','sk','best','wl','wr','ws','a30','h','fin','lb'].forEach(k=>c[k]=+o[k]||0);
  ['n','path','last','up','lbn','sid'].forEach(k=>c[k]=String(o[k]==null?'':o[k]));
  c.rec=(Array.isArray(o.rec)?o.rec:[]).filter(Array.isArray).map(r=>[String(r[0]),+r[1]||0,+r[2]||0,+r[3]||0]);
  c.now=(Array.isArray(o.now)?o.now:[]).filter(Array.isArray).map(r=>[String(r[0]),String(r[1]||''),+r[2]||0,+r[3]||0,String(r[4]||'')]);return c}
async function swLoad(force){if(swBusy||!everSigned()||!tokenOk()||!navigator.onLine||!cloudOk()||!(await lbJeff()))return;if(!force&&Date.now()-swAt<5*60e3)return;swBusy=true;swAt=Date.now();swState('Updating…');
  try{const j=await cloud('/class');swRows=(j.students||[]).map(x=>({e:String(x.email||''),f:String(x.first||''),c:cardNorm(x.card),ok:x.ok!==0,g:!!x.g,gn:+x.gn||0}));swG=!!j.google;swUp=Date.now();
    swSave();lbOnNow=!!j.board;swState('')}
  catch(e){swState(e&&e.auth?'Reconnect to Google to update.':"Couldn't update. Check your connection.")}
  swBusy=false;swDraw(true)}
const swSave=()=>ls.set(SW_KEY,JSON.stringify({r:swRows,at:swUp,g:swG}));
function swState(t){if($('swSt'))$('swSt').textContent=t}
const SW_COLS=[['n','Name'],['stg','Learning stage'],['w','Words'],['wk','This week'],['a30','Avg a day'],['sk','Streak'],['last','Last studied']];
const swVal=(c,k)=>k==='wk'?c.wl+c.wr:k==='last'?c.last||'':k==='n'?(c.n||'').toLowerCase():c[k]||0;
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
  const html=`<thead><tr>${SW_COLS.map(([k,l])=>`<th class="sw-${k}"><button type="button" data-sws="${k}" aria-pressed="${swSort===k}">${l}</button></th>`).join('')}</tr></thead><tbody>`+rows.map(x=>{const c=x.c,id=x.e;
    const nm=esc(c.n||'Someone'),quiet=!c.last||(today()-parse(c.last))/864e5>=4;
    return`<tr class="swr${swOpen===id?' open':''}" data-swi="${esc(id)}" tabindex="0" aria-expanded="${swOpen===id}"><td class="sw-n"><b>${nm}</b>${swWait(x)?` <button type="button" class="swadd" data-swadd="${esc(id)}" aria-label="Add ${nm} to the class">Add to class</button>`:swNew(x)?' <span class="swnew">New</span>':''}</td><td class="sw-stg">${esc(stgTxt(c))}</td><td class="sw-w">${c.w.toLocaleString()}</td><td class="sw-wk">${minTxt(c.wl+c.wr).replace(/ (h|min)/g,"&nbsp;$1")}</td><td class="sw-a30">${minTxt(c.a30)}</td><td class="sw-sk">${c.sk?'🔥 '+c.sk:'0'}</td><td class="sw-last${quiet?' quiet':''}">${dayTxt(c.last)}</td></tr>`
      +(swOpen===id?`<tr class="swd"><td colspan="7">${swDetail(c)}${swG?`<label class="chkrow"><input type="checkbox" data-swg="${esc(id)}"${x.g?' checked':''}><span>Read manga pages with Google${x.gn?`<br><small class="mute">${x.gn} ${x.gn===1?'page':'pages'} this month</small>`:''}</span></label>`:''}<div class="acctbtns" style="margin-top:12px">${/^[\w-]+$/.test(c.sid)?`<a class="btnlink" href="https://docs.google.com/spreadsheets/d/${c.sid}/edit" target="_blank" rel="noopener">Open their log</a>`:''}<button type="button" data-swrm="${esc(id)}">Remove</button></div></td></tr>`:'')}).join('')+'</tbody>';
  // Only redrawn when something changed, so a row that has focus keeps it.
  if(html!==swHtml){$('swTbl').innerHTML=html;swHtml=html}}
// The detail for one person. Also used in Settings to show students exactly what they share.
function swDetail(c,self){const mx=Math.max(c.g||0,...(c.rec||[]).map(r=>r[1]+r[2]+r[3]),1);
  // One column a day: the amount on top, then SRS, reading and listening stacked in the colors Stats uses, then the weekday and date.
  const rec=c.rec||[],md=k=>parse(k).toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const bars=rec.map(r=>{const t=r[1]+r[2]+r[3],d=parse(r[0]),pt=(m,k)=>m?`<i class="${k}" style="flex:${m} 0 0"></i>`:'';return`<div class="swbar" title="${md(r[0])}: ${minTxt(r[1])} listening, ${minTxt(r[2])} reading, ${minTxt(r[3])} SRS and grammar"><div class="swcol">${t?`<b>${dur(t)}</b><div class="swst" style="height:${(t/mx*100).toFixed(1)}%">${pt(r[3],'s')}${pt(r[2],'r')}${pt(r[1],'l')}</div>`:''}</div><em><span lang="ja">${'日月火水木金土'[d.getDay()]}</span> ${d.getDate()}</em></div>`}).join('');
  const now=(c.now||[]).map(([t,y,r,v,u0])=>{const u=u0||(y?defU(y):''),unit=(!v&&r===1?W1:W)[u]||'';return`<li><b>${esc(t)}</b> <span class="mute">${esc(y)}${u==='none'||!unit?'':v?` · ${r} of ${v} ${unit}`:r?` · ${r} ${unit} so far`:''}</span>${v&&u!=='none'?`<div class="lbar"><i style="width:${Math.min(100,r/v*100)}%"></i></div>`:''}</li>`}).join('');
  return`<div class="swdet">
    <div class="swfacts"><span><b>${c.path==='off'?'Off':esc(STAGES[c.stg]?STAGES[c.stg].n:'')}</b>${c.path==='off'?'learning path':esc(STAGES[c.stg]?STAGES[c.stg].name:'')}</span><span><b>${c.w.toLocaleString()}</b>words</span><span><b>${c.k.toLocaleString()}</b>kanji</span><span><b>${c.sk}</b>day streak${c.best>c.sk?` (best ${c.best})`:''}</span><span><b>${minTxt(c.a30)}</b>a day, last 30 days</span><span><b>${(c.h||0).toLocaleString()}</b>hours all time</span></div>
    <div class="swwk small"><b>This week:</b> ${minTxt(c.wl)} listening, ${minTxt(c.wr)} reading, ${minTxt(c.ws)} SRS and grammar${c.g?` · goal ${minTxt(c.g)} a day`:''}</div>
    ${rec.length?`<div class="small swdays"><b>${md(rec[0][0])} to ${md(rec[rec.length-1][0])}</b></div><div class="swbars" role="img" aria-label="Study time each day, ${md(rec[0][0])} to ${md(rec[rec.length-1][0])}">${bars}</div><div class="key swkey"><span><i class="l"></i>Listening</span><span><i class="r"></i>Reading</span><span><i class="s"></i>SRS and Grammar</span></div>`:''}
    ${now?`<div class="small" style="margin-top:12px"><b>Titles under Now</b></div><ul class="swnow small">${now}</ul>`:''}
    <div class="mute small" style="margin-top:8px">${c.fin} ${c.fin===1?'title':'titles'} finished · last studied ${dayTxt(c.last)}${self?'':c.whole?' · from their whole sheet':c.up?' · updated '+ago(Date.parse(c.up)):''}</div></div>`}
$('swTbl').onclick=async e=>{const s=e.target.closest('[data-sws]');if(s){swSort=s.dataset.sws;swDraw(true);return}
  const ad=e.target.closest('[data-swadd]');if(ad){const id=ad.dataset.swadd,x=swRows.find(r=>r.e===id);if(!x)return;ad.disabled=true;
    try{await cloud('/class',{method:'POST',body:JSON.stringify({add:id})});x.ok=true;swSave();swState(`Added ${x.c.n||'this student'} to the class.`);lbAt=0;lbLoad(true)}
    catch(err){swState(err&&err.auth?'Reconnect to Google first.':"Couldn't add them. Check your connection.")}swHtml='';swDraw(true);return}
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
      {properties:{title:'Class',gridProperties:{frozenRowCount:1}}},{properties:{title:'Last 14 days',gridProperties:{frozenRowCount:1}}}]})});
    const cls=[['Name','Google account','Learning stage','Known words','Known kanji','Daily goal (min)','Streak (days)','Longest streak (days)','This week listening (min)','This week reading (min)','This week SRS and grammar (min)','30-day average (min a day)','All-time hours','Titles finished','Last studied','On the leaderboard','Sharing since','Updated']];
    const days=[['Name','Date','Listening (min)','Reading (min)','SRS and grammar (min)']];
    swRows.forEach(({e,f,c})=>{cls.push([c.n,e,stgTxt(c),c.w,c.k,c.g,c.sk,c.best,c.wl,c.wr,c.ws,c.a30,c.h,c.fin,c.last,c.lb?'Yes':'No',f.slice(0,10),c.up.slice(0,16).replace('T',' ')]);
      c.rec.forEach(r=>days.push([c.n,r[0],r[1],r[2],r[3]]))});
    await api(`${SHEETS}/${s.spreadsheetId}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[{range:'Class!A1',values:cls},{range:"'Last 14 days'!A1",values:days}]})});
    $('swSt').innerHTML=`Made "Tsumiage class (${esc(d)})" in your Drive. <a href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(s.spreadsheetId)}/edit" target="_blank" rel="noopener">Open it</a>`}
  catch(e){swState(e&&e.auth?'Your Google sign-in expired. Try again.':"Couldn't make the sheet. Check your connection and try again.")}
  b.disabled=false};
