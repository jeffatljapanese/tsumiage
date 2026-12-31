
// ---------- Tsumiage extension (in extension/) ----------
// The extension keeps words saved on Netflix and time watched on Netflix, YouTube, Crunchyroll, Twitch and sites the
// student adds until this app is open, then its bridge script hands them over here. Only messages from this same window count. Each batch has a token, so a batch sent twice is added once.
const EXT_SEEN=STORE+'-ext';
function extPost(o){window.postMessage(Object.assign({from:'tsumiage-app'},o),location.origin)}
const extCards=()=>{const a=[];for(const c of SR.cards.values())if(!c.x&&c.t!=='k')a.push(c.w+'|'+(c.r||''));return a};
function extSeen(tok){try{const a=JSON.parse(localStorage.getItem(EXT_SEEN)||'[]');if(a.includes(tok))return true;a.push(tok);localStorage.setItem(EXT_SEEN,JSON.stringify(a.slice(-60)))}catch(e){}return false}
const extNorm=s=>String(s||'').toLowerCase().replace(/[\s:：・'’!！?？.,、。\-–—]/g,'');
// A title in Now with the same name.
const extMatch=t=>{const b=t&&st.bc.find(x=>!x.st&&extNorm(x.t)===extNorm(t));return b?b.t:''};
// Pages opened from Immersion on the reading websites, the last 20 on this device: {h site, n name, at, last, got}. The extension knows only the site,
// so its time there gets the name of the page last opened on it, up to when the student has been off that site for 30 minutes.
const EXT_OP=STORE+'-exop';
function extOps(f){let a=[];try{a=JSON.parse(localStorage.getItem(EXT_OP)||'[]')}catch(e){}if(!Array.isArray(a))a=[];if(f){f(a);try{localStorage.setItem(EXT_OP,JSON.stringify(a.slice(-20)))}catch(e){}}return a}
function extOpened(h,n){const now=Date.now();extOps(a=>a.push({h,n,at:now,last:now}))}
function extNamed(o){const h=outReadSite(String(o.src||'')),end=+o.end||0;if(!h||!end)return null;let r=null;
  extOps(a=>{r=a.filter(x=>x.h===h&&x.at<=end).pop()||null;if(!r)return;if(r.sid!==o.sid&&Math.max(+o.start||0,r.at)-r.last>SS_GAP){r=null;return}r.sid=o.sid;r.got=1;r.last=Math.max(r.last,end)});return r}
// Back from such a page and the extension added nothing (its Count reading time is off, or it couldn't read the page): one note, so the time isn't lost unseen.
// The extension hands over whole minutes, so the first 2 minutes don't count as nothing.
function extBack(){const due=()=>{const r=extOps().pop();return r&&!r.got&&!r.said&&!document.hidden&&!outOn()&&Date.now()-r.at>12e4&&Date.now()-r.at<108e5?r:null};
  if(due())setTimeout(()=>{const r=due();if(!r)return;extOps(a=>{const x=a.pop();x.said=1;a.push(x)});
    banner(`The extension added no time for ${r.n}.`,false,['Add time',()=>{show('today');$('manFold').open=true;setDate(today());setAcat(2);$('fA').focus()}])},8000)}
addEventListener('focus',extBack);document.addEventListener('visibilitychange',extBack);
async function extTake(m){await SR.ready;const tok=String(m.tok||'').slice(0,40);if(!tok)return;
  if(extSeen(tok)){extPost({type:'ack',tok,cards:extCards()});return}
  const cut=(s,n)=>String(s==null?'':s).slice(0,n),now=Date.now(),added=[];let mins=0,rds=0;
  for(const o of (Array.isArray(m.w)?m.w:[]).slice(0,200)){if(!o||typeof o.w!=='string'||!o.w)continue;const w=cut(o.w,40),r=cut(o.r,40);if(srsFind(w,r))continue;
    const c={id:sId('c'),t:'',w,r,m:cut(o.m,500),s:cut(o.s,200),f:cut(o.f,40),src:cut(o.src,120),n:'',seq:+o.seq||0,a:now+added.length,u:now,q:sQ0(),sus:0,x:0};SR.cards.set(c.id,c);added.push(c)}
  if(added.length){await sPutCards(added);if(sPref().kf){try{await srsKanjiFor(added)}catch(e){}}}
  // Watch time counts as Listening and time on the reading websites (cat 2) as Reading, as a session, and toward a title on the Titles tab when the names match.
  // Older extension versions send minutes by day and show (m.t); newer ones send sessions (m.s).
  for(const o of (Array.isArray(m.t)?m.t:[]).slice(0,400)){if(!o||!/^\d{4}-\d\d-\d\d$/.test(o.d))continue;const n=Math.round(+o.m||0);if(!(n>0&&n<=1440))continue;
    ssLog(1,n,{d:o.d,t:cut(o.t,120),src:'Netflix',link:extMatch(o.t),past:o.d!==key(today())});mins+=n}
  for(const o of (Array.isArray(m.s)?m.s:[]).slice(0,400)){if(!o||!/^\d{4}-\d\d-\d\d$/.test(o.d))continue;const n=Math.round(+o.m||0);if(!(n>0&&n<=1440))continue;
    const start=+o.start||0,end=+o.end||0,okT=start>0&&end>=start&&end-start<2*864e5;
    const rd=o.cat===2,p=rd&&okT?extNamed(o):null,t=p?p.n:o.t;
    ssLog(rd?2:1,n,{d:o.d,id:cut(o.sid,30)+(p?'.'+p.at.toString(36):'')||undefined,t:cut(t,120),src:cut(o.src,60),link:extMatch(t),start:okT?(p?Math.max(start,Math.min(p.at,end)):start):0,end:okT?end:0,past:!okT});if(rd)rds+=n;else mins+=n}
  if(mins||rds)refresh();const wd=added.length?added.length+(added.length===1?' word':' words'):'';
  const also=[mins&&rds?`${rds} min of Reading`:'',wd?`${wd} to review`:''].filter(Boolean).join(' and ');
  if(added.length||mins||rds)srsChanged();if(mins||rds)savedNote({m:mins||rds,cat:mins?1:2,from:'the extension',more:also?`Also ${also}.`:''});else if(wd)banner(`From the extension: ${wd}.`)
  extPost({type:'ack',tok,cards:extCards()})}
// Since 1.5.0 the extension's popup is the reader popup, so it goes by a copy of the cards. While this app is open it sends what changed (extCopy), and
// takes what was done in the popup (extRows): cards added, reviews, Acquire and Blacklist, reviews taken back, and the shadowing list. They come
// as rows with their own ids, the way another device's would, so a row that comes twice counts once.
const EX={v:1,h:null,r:new Set(),p:'',g:-1,busy:0};
const extStamp=c=>[c.u,c.q&&c.q.due||0,c.bur||0].join('|');
function extPref(){const met=[];for(const r of MN.w.values())if(r.n>0)met.push([r.id,r.n]);let th='auto',vo='mix';try{th=localStorage.getItem(STORE+'-theme')||'auto'}catch(e){}try{vo=wvPref()}catch(e){}
  return{st:{words:st.words||0,mine:st.mine||null,srs:st.srs||null,wc:st.wc||null,shd:{w:shD().w,s:[]}},theme:th,voice:vo,met}}
// The cards the extension doesn't have, or has in an older version, without their sentences and notes (a kanji card keeps its mnemonic).
async function extCopy(){if(!EX.h||EX.busy)return;EX.busy=1;try{await SR.ready;await mnLoad();const first=!EX.r.size&&!EX.p,p=extPref(),ps=JSON.stringify(p);if(!first&&sGen===EX.g&&ps===EX.p)return;
  const c=[],r=[],t0=sMid(Date.now())-864e5;for(const x of SR.cards.values()){if(x.x)continue;const s=extStamp(x);if(EX.h.get(x.id)===s)continue;EX.h.set(x.id,s);const o={id:x.id,w:x.w,r:x.r,u:x.u,a:x.a,q:x.q,sus:x.sus};
      for(const k of ['t','seq','src','bur','wn','wl','p'])if(x[k])o[k]=x[k];if(x.t==='k'&&x.n)o.n=x.n;c.push(o)}
  const del=[...EX.h.keys()].filter(i=>{const x=SR.cards.get(i);return !x||x.x});del.forEach(i=>EX.h.delete(i));
  for(const x of SR.revs.values())if(x.t>=t0&&!x.undone&&!x.jt&&!EX.r.has(x.id)){EX.r.add(x.id);r.push(x)}
  const np=ps!==EX.p;EX.g=sGen;EX.p=ps;if(!first&&!np&&!c.length&&!del.length&&!r.length)return;
  const N=2000,big=c.length>N;let i=0;do{const last=i+N>=c.length;extPost({type:'copy',c:c.slice(i,i+N),big,last,...(last?{del,r,...(np?{pref:p}:{})}:{})});i+=N}while(i<c.length)}finally{EX.busy=0}}
// Whether the app's own timer is in use, running or paused. The extension doesn't count reading time meanwhile, so nothing counts twice.
function extTimer(){const on=outOn()?1:0,now=Date.now();if(on===EX.tm&&!(on&&now-EX.tmAt>6e4))return;EX.tm=on;EX.tmAt=now;extPost({type:'timer',on:!!on})}
setInterval(()=>{extCopy().catch(()=>{});extTimer()},4000);document.addEventListener('visibilitychange',()=>{if(document.hidden){extCopy().catch(()=>{});extTimer()}});
const extNum=(v,d=0)=>typeof v==='number'&&isFinite(v)?v:d;
const extQ=q=>Object.assign(sQ0(),Object.fromEntries(Object.entries(q||{}).filter(([k,v])=>/^[A-Za-z]{1,5}$/.test(k)&&(typeof v==='number'&&isFinite(v)||k==='o'&&Array.isArray(v)&&v.every(x=>typeof x==='number')))));
async function extRows(m){await SR.ready;const L=k=>Array.isArray(m[k])?m[k]:[],cs=L('c').filter(c=>c&&typeof c.id==='string'&&c.id&&c.id.length<=80&&typeof c.w==='string'&&c.w);
  // The cards here didn't load: nothing is taken, and the extension keeps it for the next time.
  if(!SR.cards.size&&(cs.some(c=>c.app)||L('mt').length))return;
  const cut=(s,n)=>String(s==null?'':s).slice(0,n),put=new Map(),rv=[],okd=new Set(L('r').filter(x=>x&&x.g>1&&x.st===2).map(x=>x.c+'|'+x.t)),gone=[],same=EX.same||(EX.same=new Map());let words=0,revs=0;WC.idx=null;
  for(const c of cs){const l=SR.cards.get(c.id),q=extQ(c.q),u=extNum(c.u);
    if(l){if(l.x)continue;
      // Changed on both sides: the schedule comes from the later review, and the rest from the later change.
      const nq=q.last>(l.q.last||0)||q.last===(l.q.last||0)&&u>l.u,nu=u>l.u;if(!nq&&!nu)continue;
      const was=l.q,un=nu&&l.sus===2&&!extNum(c.sus);if(nq)l.q=q;if(nu){l.sus=extNum(c.sus);l.bur=extNum(c.bur);if(c.x&&l.wn&&l.q.st===0&&!l.q.reps)l.x=1}l.u=nq&&nu?u:Math.max(Date.now(),l.u+1);
      // The popup's reviews don't retire cards, so it's done here. A retired card's answer changed to Again in the popup brings the card back,
      // and one unacquired there gets its date here (un).
      if(q.last>(was.last||0)){const s=l.sus;if(s===2&&q.st!==2&&was.st===2&&was.ivl>SRET)l.sus=0;else if(okd.has(l.id+'|'+q.last))sRetGo(l,was);if(l.sus!==s)l.u=Math.max(Date.now(),l.u+1)}
      else if(un&&(l.sus=2,sUnacq(l)))l.u=Math.max(Date.now(),l.u+1);
      put.set(l.id,l);continue}
    if(c.x){gone.push(c.id);continue}if(c.app)continue;
    // A card for the same word was made here meanwhile: this one keeps its place, and gets the reviews and Acquire or Blacklist from the other.
    const d=c.t==='k'?sFindK(c.w):wcCard(extNum(c.seq),c.w)||srsFind(c.w,cut(c.r,40));
    if(d){same.set(c.id,d.id);gone.push(c.id);if(extNum(c.sus)&&!d.sus){d.sus=extNum(c.sus);d.u=Math.max(Date.now(),d.u+1);put.set(d.id,d)}continue}
    const o={id:c.id,t:c.t==='k'?'k':'',w:cut(c.w,40),r:cut(c.r,60),m:cut(c.m,500),s:cut(c.s,200),f:cut(c.f,40),src:cut(c.src,120),n:'',seq:extNum(c.seq),a:extNum(c.a,Date.now()),u,q,sus:extNum(c.sus),x:0};
    if(c.bur)o.bur=extNum(c.bur);if(c.wn)o.wn=1;if(c.wl)o.wl=cut(c.wl,60);if(o.t==='k'){o.p=cut(c.p,40);o.an=cut(c.an,200)}SR.cards.set(o.id,o);put.set(o.id,o);WC.idx=null;if(o.t!=='k'&&!o.sus)words++}
  for(const x of L('r').filter(x=>x&&typeof x.id==='string'&&/^r[\w.-]{3,60}$/.test(x.id)&&[1,2,3,4].includes(x.g)&&extNum(x.t)>0).sort((a,b)=>a.t-b.t)){if(SR.revs.has(x.id))continue;
    const to=same.get(x.c),c=SR.cards.get(to||x.c);if(!c||c.x)continue;const o={id:x.id,c:c.id,w:c.w,t:x.t,g:x.g,st:to?c.q.st:extNum(x.st),d:0,sent:0};
    if(to&&x.t>(c.q.last||0)){const was=c.q;c.q=fNext(was,x.g,x.t,Math.random());sRetGo(c,was);c.u=Math.max(x.t,c.u+1);put.set(c.id,c)}
    SR.revs.set(o.id,o);rv.push(o);revs++}
  await sPutRevs(rv);await sPutCards([...put.values()]);
  // Words met and looked up on Netflix and the websites (met.js). A card made there may have another id here (same).
  if(mtOn())await mtPut(L('mt').filter(x=>Array.isArray(x)&&/^\d{4}-\d\d-\d\d\|./.test(x[0])).map(([k,a,b])=>{const i=String(k).slice(11);return{k:k.slice(0,11)+(same.get(i)||i),m:extNum(a),l:extNum(b)}}).filter(r=>(r.m>0||r.l>0)&&SR.cards.has(r.k.slice(11))));
  for(const i of L('x')){const r=SR.revs.get(i);if(r&&!r.undone&&!r.jt)await wcTakeBack(r)}
  for(const o of L('s'))if(o&&typeof o.w==='string'&&o.w&&!!o.on!==shHasW(o.w,o.r||''))shToggleW({w:cut(o.w,40),r:cut(o.r,40),m:cut(o.m,500),seq:extNum(o.seq)});
  if(put.size||rv.length||L('x').length)srsChanged();
  const n=(k,w)=>k?k+' '+w+(k===1?'':'s'):'',t=[n(words,'word'),n(revs,'review')].filter(Boolean).join(' and ');if(t)banner(`From the extension: ${t}.`);
  extPost({type:'rowsOk',keys:m.k&&typeof m.k==='object'?m.k:{},gone})}
window.addEventListener('message',e=>{if(e.source!==window||e.origin!==location.origin)return;const m=e.data;if(!m||m.from!=='tsumiage-ext')return;
  if(m.type==='ping'){$('extOn').hidden=false;$('extDl').textContent='Download again';EX.v=+m.v||1;setVals()}
  if(m.type==='ping'){SR.ready.then(()=>extPost({type:'hello',v:4,cards:EX.v>1?[]:extCards()}));EX.tm=-1;extTimer();extBack()}else if(m.type==='items')extTake(m).catch(()=>{});
  else if(m.type==='rows')EX.q=(EX.q||Promise.resolve()).then(()=>extRows(m)).catch(()=>{});
  else if(m.type==='have'&&m.have&&typeof m.have==='object'){EX.h=new Map(Object.entries(m.have));EX.r.clear();EX.p='';extCopy().catch(()=>{})}});
SR.ready.then(()=>extPost({type:'hello',v:4,cards:extCards()}));

// Phones and tablets can't load the extension, so Settings shows it only on computers.
if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent)))$('extSet').hidden=true;
