// ---------- Back where you left off ----------
// A phone closes an app in the background when it needs the memory, and then the app starts over when you come back to it. So while a manga, a book
// or a video is open, a short record of it is kept in this browser (never synced): which file, your place, and the timer so far. When the app starts
// and finds one, it opens the same thing at the same place, with the timer carrying on from where it was. The time away isn't counted, since the
// record holds seconds, not a start time. Closing the reader or player yourself takes the record off.
// Not reopened: after OPMAX (by then you're likely back for something else, like the day's reviews), a file that's gone or can't be read, and one that
// brought the page down right after it was reopened (c), so a bad file can't keep the app from starting. Then the app starts as usual, and any time
// read that wasn't in the day's total yet is added to the day it was read.
const OPK=STORE+'-open',OPMAX=4*36e5,OPSET=3000;
// One record per browser. A tab takes back its own (the id lasts through a reload or a tab the browser put away). The installed app starts as a new
// tab after Android closed it, so it takes the app's record too, unless another window of the app still has the reader open.
const opT=(()=>{let t=null;try{t=sessionStorage.getItem(STORE+'-tabid');if(!t)sessionStorage.setItem(STORE+'-tabid',t=Math.random().toString(36).slice(2))}catch(e){}return t||String(Math.random())})();
const opApp=['standalone','fullscreen','minimal-ui'].some(m=>matchMedia(`(display-mode: ${m})`).matches)||navigator.standalone===true;
const opGet=()=>{try{const r=JSON.parse(localStorage.getItem(OPK));return r&&r.k?r:null}catch(e){return null}},opPut=r=>{try{localStorage.setItem(OPK,JSON.stringify(r))}catch(e){}},
  opClear=()=>{const r=opGet();if(r&&r.tab===opT)try{localStorage.removeItem(OPK)}catch(e){}};
// opN: a book or manga is being opened right now. opWait: the record being reopened. Both hold back a new version of the app (upBusy in sync.js).
// opOwn: what came back by itself, until something else is opened.
// opIn: what is being opened, so a second tap on Read doesn't open a second reader over the first. One that was stopped (×, r.x) doesn't count,
// and once the reader is there, that's what counts.
const opIn=new Set(),opTwo=()=>!!(mg||rd)||[...opIn].some(o=>!o.x);
let opN=0,opWait=null,opOwn=null,opLast=null,opAt=0,opC=0,opLeft=0;
// What's open, as a record. A visit from a card's source (spot.js) isn't kept: the review under it is gone too.
function opNow(){const o=mg||rd||sc||yt;if(!o||vs)return null;const g=o.lg||o,r={sec:g.sec,done:g.done,mt:[...(o.met||[])]};
  if(mg||rd){Object.assign(r,{id:o.meta.id,n:tagless(o.meta.title||o.meta.name||''),link:o.meta.link||'',held:o.held,sid:o.sid,d0:o.d0,p0:o.p0,hb:$(mg?'mgr':'rdr').classList.contains('hb'),got:o.got||{}});
    if(mg)return Object.assign(r,{k:'m',p:mg.meta.page||0,an:mg.pref.scroll&&mg.anc?{i:mg.anc.i,o:mg.anc.o}:null,ch:mg.ch,tp:mg.tp,vw:[...mg.viewed],ct:[...mg.counted]});
    rMark();const a=rd.an;return Object.assign(r,{k:'b',p:rd.pos,an:a?{l:rd.leaves.indexOf(a.el),i:a.i,d:a.d}:null,ch:rd.chs,hi:rd.hi,pg:rd.pgA})}
  Object.assign(r,{n:o.title||o.name||'',ln:g.name,link:g.link||'',got:g.got});
  if(sc)return Object.assign(r,{k:'f',f:sc.o.file.name,z:sc.o.file.size,key:sc.k},{t:sc.ready?scT():sc.at||0});
  // Before the first play YouTube gives 0, so the place it was opened at still holds.
  let s=-1;try{s=yt.p.getPlayerState()}catch(e){}let t=yt.o.t||0;if(s!==-1&&s!==5)try{t=yt.p.getCurrentTime()||t}catch(e){}const v=yt.cur&&yt.cur.v||ytVid()||yt.o.v||'',l=[yt.o.v,...(yt.o.ids||[])],i=l.indexOf(v);
  return Object.assign(r,{k:'y',v,list:yt.o.list||'',ids:i<0?[]:l.slice(i+1),add:yt.add,save:g.save,t})}
// Keeps the record in step with what's open. Runs every few seconds, when time is added to the log, when the app goes to the background, and on closing.
function opSave(){if(opWait)return;try{const o=vs?null:mg||rd||sc||yt,now=Date.now(),away=document.visibilityState!=='visible';
    if(!o){if(opLast){opLast=null;opClear()}return}
    if(o!==opLast){opLast=o;opAt=now;opC=0}
    if(away||now-opAt>60e3)opC=0;
    // A file that brings the page down as it opens leaves no record, so it isn't reopened.
    if(!away&&!opC&&now-opAt<OPSET)return;const r=opNow();if(!r)return;
    if(!away)opLeft=now;opPut(Object.assign(r,{tab:opT,app:opApp?1:0,c:opC,at:opLeft||now,d:key(today())}))}catch(e){}}
setInterval(()=>{if(document.visibilityState==='visible')opSave()},5000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='hidden')return;opLeft=Date.now();if(opWait&&opWait.c){opWait.c=0;opPut(opWait)}opSave()});
addEventListener('pagehide',opSave);
let opCh=null;try{opCh=new BroadcastChannel(OPK);opCh.onmessage=e=>{const d=e.data||{};if(d.ask&&d.ask===opT&&(mg||rd||sc||yt))opCh.postMessage({yes:opT});if(d.yes&&opCh._w)opCh._w(d.yes)}}catch(e){}
const opElse=t=>new Promise(ok=>{if(!opCh)return ok(false);const f=setTimeout(()=>{opCh._w=null;ok(false)},250);opCh._w=y=>{if(y===t){clearTimeout(f);opCh._w=null;ok(true)}};opCh.postMessage({ask:t})});
// Not reopened. The time read since the last whole minutes went to the log is added, on its own day, and to the file's own total.
async function opDrop(r){try{localStorage.removeItem(OPK)}catch(e){}const left=r.sec-r.done,m=Math.floor(left/60)+(left%60>=30?1:0),bk=r.k==='m'||r.k==='b';
  if(m>0){ssLog(bk?2:1,m,{t:bk?r.n:r.ln||r.n,src:r.k==='m'?'Manga reader':r.k==='b'?'Book reader':r.k==='y'?'YouTube':'Video player',link:r.link,d:r.d});refresh()}
  if(bk&&r.sec>0)try{const x=(await(r.k==='m'?mMetaAll():rMetaAll())).find(x=>x.id===r.id);if(x){x.sec=(x.sec||0)+r.sec;x.ch=(x.ch||0)+(r.ch||0);await(r.k==='m'?mMetaPut(x):rMetaPut(x))}}catch(e){}}
// While a big file loads: its name, and × or back to stop.
function opCover(r){const w=document.createElement('div');w.id='opcv';w.setAttribute('role','status');w.innerHTML=`<p>Opening <b lang="ja">${esc(r.n)}</b>…</p><button type="button" class="x" aria-label="Stop opening">×</button>`;w.querySelector('button').onclick=opStop;document.body.append(w)}
function opStop(){const r=opWait;if(!r)return;r.x=1;opDone();opDrop(r)}
function opDone(){opWait=null;const w=$('opcv');if(w)w.remove()}
const opLg=(lg,r)=>{lg.sec=r.sec||0;lg.done=r.done||0;lg.got=r.got||{};lg.link=st.bc.some(b=>b.t===r.link&&!b.st)?r.link:null;if(r.ln)lg.name=r.ln};
// on: the reader took the timer over, so closing it has logged the time.
async function opStart(){const r=opGet();if(!r||r.tab!==opT&&!(r.app&&opApp))return;const old=Date.now()-(r.at||0)>OPMAX||r.c;
  if(!old){opWait=r;opCover(r)}if(r.tab!==opT&&await opElse(r.tab)){if(!old&&!r.x)opDone();return}
  if(old){await opDrop(r);return}if(r.x)return;const slow=setTimeout(()=>{if(!mg&&!rd)opStop()},30e3);
  try{
    // Counted before it opens: if the page goes down with it, the next start leaves it closed.
    r.tab=opT;r.app=opApp?1:0;r.c=document.visibilityState==='visible'?1:0;opPut(r);
    if(r.k==='m')await mOpen(r.id,null,r);else if(r.k==='b')await rOpen(r.id,null,r);
    else if(r.k==='f'){if(await opVid(r))return}
    else if(navigator.onLine){if(r.k!=='s'&&(r.v||r.list)){ytOpen({v:r.v,list:r.list,ids:r.ids,t:r.t},r.n,r.add);opLg(yt.lg,r);yt.lg.save=!!r.save;$('ytLink').innerHTML=ytLinkOpts(yt.lg)}}}
  catch(e){console.warn('reopen',e);if(!mg&&$('mgr'))$('mgr').remove()}finally{clearTimeout(slow)}
  if(r.x)return;const o=mg||rd||sc||yt;opDone();if(!o){r.on?opClear():await opDrop(r);return}if(r.mt&&r.mt.length)o.met=new Set([...r.mt,...(o.met||[])]);opOwn=opLast=o;opAt=opLeft=Date.now();opC=r.c;opSave()}
// A video file isn't kept by the app. Where the browser still lets it open the file, it opens. Otherwise that takes a tap, so a sheet asks, once.
async function opVid(r){const id=vidKey(r.f,r.z);let h=null,f=null;try{h=((await vidTx('readonly',o=>o.get(id)))||{}).h;if(h&&(!h.queryPermission||await h.queryPermission({mode:'read'})==='granted'))f=await h.getFile()}catch(e){if(e&&e.name==='NotFoundError')return false}
  if(r.x)return true;const go=(f,keep)=>{scOpen({kind:'f',file:f,name:f.name.replace(/\.[^.]+$/,''),key:f.size===r.z?r.key:'',t:f.size===r.z?r.t:0});if(keep)opLg(sc.lg,r);else sc.lg.link=r.link&&st.bc.some(b=>b.t===r.link&&!b.st)?r.link:sc.lg.link;$('scLink').innerHTML=lgOpts(sc.lg)};
  if(f){go(f,true);return false}opDone();await opDrop(r);
  lsheet(`<h3>Keep watching?<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0 0 4px"><span lang="ja">${esc(r.n)}</span> was at ${scClock(r.t)}.</p><p class="mute small" style="margin:0">${h?'Your browser may ask before it opens the file again.':"Tsumiage doesn't keep video files, so choose it again."}</p><div class="afbtns"><button type="button" class="prim" data-op>${h?'Open video':'Choose video'}</button></div>`,
    async(e,close)=>{if(!e.target.closest('[data-op]'))return;const f=h&&await vidGet(id);if(f){close();go(f)}else vidPick(f=>{close();go(f)})});return true}
