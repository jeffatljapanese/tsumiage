// ---------- Back to where a sentence was found ----------
// A sentence saved in a reader or player keeps its spot (p on its row, sents.js), and its source under it on a card opens that spot. Kept as one short line:
//   b <file> <characters before it> [id]   a book        m <file> <page> <x> <y> [id]   a manga bubble
//   y <video> <from> <to>                  YouTube       f <size> <from> <to> <file name>  a video file, in seconds
// <file> is the fingerprint reading places go by, so a renamed copy, or the same file on another device, is found too.
// [id] is there when the app can get the file again by itself: Google Drive, Aozora or Wikipedia.
const spId=m=>/^(drv|az|wp|tdk):/.test(m.id||'')?' '+m.id:'',spS=t=>Math.round(t*10)/10,spCj=t=>(t.match(CJ)||[]).length;
// For text on screen: a function that gives the spot of its character i, or null. A subtitle line's times are read right away, before the next one comes.
function snSpot(el){try{if(!el||!el.closest)return null;let b,p;
  if(rd&&rd.meta.fp&&(b=el.closest('#rTxt [data-c]'))){const h=`b ${rd.meta.fp} `,c=+b.dataset.c,t=b===el?mnText(el).t:'',id=spId(rd.meta);return i=>h+(c+spCj(t.slice(0,i)))+id}
  if(mg&&mg.meta.fp&&(b=el.closest('#mView .mblk'))&&b._fx){p=`m ${mg.meta.fp} ${b._fx.i} ${b._fx.x.toFixed(3)} ${b._fx.y.toFixed(3)}${spId(mg.meta)}`;return()=>p}
  if(yt&&el.closest('#ytSub')){const c=yt.cues&&yt.cues[yt.ci],v=ytVid();if(!c||!v)return null;p=`y ${v} ${spS(c.s+(yt.sd||0))} ${spS(c.e+(yt.sd||0))}`;return()=>p}
  if(sc&&sc.now&&el.closest('#scSub')){const [s,e]=sc.now.map(spS);p=`f ${sc.o.file.size} ${s} ${e} ${sc.o.file.name}`;return()=>p}}catch(e){}return null}
// The spot of a looked-up word (dPoint). In a card's sentence it's that sentence's.
function snAt(p){const b=p.blk.closest&&p.blk.closest('.srvs');if(b)return b.dataset.p||'';const f=snSpot(p.blk);return f?f(p.i):''}
function spRead(p){const a=String(p||'').split(' '),n=i=>+a[i]||0,rest=i=>a.slice(i).join(' ');
  return a[0]==='b'&&a[1]?{k:'b',fp:a[1],c:n(2),id:rest(3)}:a[0]==='m'&&a[1]?{k:'m',fp:a[1],i:n(2),x:n(3),y:n(4),id:rest(5)}:a[0]==='y'&&a[1]?{k:'y',v:a[1],t:n(2),e:n(3)}:a[0]==='f'&&a[4]?{k:'f',size:n(1),t:n(2),e:n(3),name:rest(4)}:null}

// ----- a visit -----
// While you look at a spot, the timer starts paused and your own place in the book or manga stays where it was. Resume counts time like any reading,
// and your place moves only as you read on past it (vsPast). The reader lies over the card you came from, which waits as it was.
let vs=null;
const vsLab=()=>sv?'Back to review':'Back',vsLabH=()=>sv?'Back<span class="vsw"> to review</span>':'Back'; // a phone has room for Back
// A review waits while a reader or player is open over it: no keys, and no time on its timers.
const svOver=()=>!!(sv&&(rd||mg||sc||yt));
function vsOn(sp){vs={sp,t:Date.now(),sheets:[...document.querySelectorAll('.lscrim:not([hidden])')]};vs.sheets.forEach(s=>{s.hidden=true});if(sv)sv.el.inert=true;dClose()}
function vsOff(){if(!vs)return;const v=vs;vs=null;try{CSS.highlights&&CSS.highlights.delete('tsspot')}catch(e){}v.sheets.forEach(s=>{s.hidden=false});if(sv){sv.el.inert=false;sv.last=Date.now();sv.seen+=Date.now()-v.t}}
// Your place goes in at0 for the visit, and at0 is what gets saved (rMetaPut, mMetaPut, posPut), wherever you look.
const vsKeep=m=>{if(!m.at0)return m;const o=Object.assign({},m,m.at0);delete o.at0;return o};
// Your own newest place: this device's, or a newer one from another device (st.pos). Null when the file has none yet.
function vsOwn(m,k){const a=m.at0,P=m.fp&&(st.pos||{})[m.fp];return P&&(+P.t||0)>(a.pt||0)?P.p:a[k]||a.pt?a[k]||0:null}
// Once you've stopped scrolling or turning pages: did you read on past your place? It moves forward, a step at a time, with the timer running and from
// text you'd come to already. So a sentence further ahead than your place doesn't pull it along (nothing between was read), nor does a jump, and going
// back to the sentence doesn't take it back. near: how far ahead still counts as where you stopped, about what's on screen with it. step: the longest step.
// In characters for a book (k 'pos'), counted from the end of your paragraph, since places are paragraphs, and in pages for a manga ('page').
function vsPast(o,k){const m=o.meta,a=m.at0;if(!a||!vs)return;const p=m[k]||0;if(vs.from==null)vs.from=p;let own=vsOwn(m,k);if(own==null)own=vs.from;
  const bk=k==='pos',near=bk?1500:2,step=bk?RSKIP:5,nx=bk&&o.leaves.find(l=>+l.dataset.c>own),end=nx?+nx.dataset.c:own;if(p<=end+near)vs.ok=true;
  if(vs.ok&&!o.held&&!o.idle&&p>own&&p<=end+step){a[k]=vs.at=p;a.pt=m.pt=Date.now()}}
// Closing where your place now is: from here on it's a sitting like any other (the finish screen, the title's page count).
function vsDone(m,k){if(m.at0&&vs&&vs.at!=null&&vsOwn(m,k)===(m[k]||0))delete m.at0}
// The reader's part for a book: the sentence, a little in from the edge, with a light color behind it. The words are looked for first, since another
// edition of the text can have them a little further on.
function vsBook(sp,s){const L=rd.leaves;if(!L.length)return;let i=L.length-1;while(i>0&&+L[i].dataset.c>sp.c)i--;let r=null;const want=(s||'').replace(/\s/g,'').slice(0,60);
  const find=el=>{const {t,map}=mnText(el),at=[],q=[];for(let k=0;k<t.length;k++)if(!/\s/.test(t[k])){at.push(k);q.push(t[k])}const j=want?q.join('').indexOf(want):-1;return j<0?null:{el,map,a:at[j],b:at[j+want.length-1]}};
  for(let d=0;d<L.length&&!r&&want;d++)r=L[i+d]&&find(L[i+d])||d&&L[i-d]&&find(L[i-d])||null;
  if(!r){const {t,map}=mnText(L[i]);let n=sp.c-+L[i].dataset.c,a=0;while(a<t.length-1&&(n>0||!spCj(t[a]))){n-=spCj(t[a]);a++}const x=mnSentences(t).find(([p,y])=>a>=p&&a<p+y.length);if(map.length)r={el:L[i],map,a:x?x[0]:a,b:x?x[0]+x[1].length-1:a}}
  const c=$('rScr'),R=c.getBoundingClientRect();if(!r){L[i].scrollIntoView({block:'start',inline:'start'});return}
  L[i].scrollIntoView({block:'start',inline:'start'});const b=rCharAt(r.map[r.a]);if(rd.pref.v)c.scrollBy({left:b.right-(R.right-R.width*.25)});else c.scrollBy({top:b.top-(R.top+R.height*.25)});
  rd.pos=rd.p0=rd.hi=rd.meta.pos=+r.el.dataset.c;
  try{const g=document.createRange();g.setStart(...r.map[r.a]);g.setEnd(r.map[r.b][0],r.map[r.b][1]+1);CSS.highlights.set('tsspot',new Highlight(g))}catch(e){}}
// For a manga page as it's drawn: a line around the bubble.
function vsBub(w,i){const sp=vs&&vs.sp;if(!sp||sp.k!=='m'||sp.i!==i)return;let b=null,bd=.02;w.querySelectorAll('.mblk').forEach(e=>{const f=e._fx,d=f?Math.abs(f.x-sp.x)+Math.abs(f.y-sp.y):1;if(d<bd){bd=d;b=e}});if(b)b.classList.add('spot')}

// ----- video files -----
// The app never keeps a video, only the sound of lines you add (clip.js). Chrome and Edge can keep a pointer to the file you picked, so it opens again after a yes to the browser's own question.
// Elsewhere you pick the file again.
const VIDDB='tsumiage-vid';let vidP=null;
function vidDb(){return vidP||(vidP=wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(VIDDB,2);r.onupgradeneeded=()=>{const d=r.result;['h','c'].forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})})}; // c: clip.js
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})))}
async function vidTx(mode,fn,s='h'){const db=await vidDb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})}
const vidKey=(name,size)=>'f:'+name+'|'+size;
// Opens the file chooser and hands over the file. go runs only when one was picked.
async function vidPick(go){if(window.showOpenFilePicker)try{const [h]=await showOpenFilePicker({types:[{description:'Video',accept:{'video/*':['.mp4','.mkv','.webm','.m4v','.mov']}}]}),f=await h.getFile();
    vidTx('readwrite',o=>{o.put({id:vidKey(f.name,f.size),h,at:Date.now()})}).catch(()=>{});return go(f)}catch(e){if(e&&e.name==='AbortError')return}
  const i=document.createElement('input');i.type='file';i.accept='video/*,.mkv,.mp4,.m4v,.webm,.mov';i.onchange=()=>{if(i.files[0])go(i.files[0])};i.click()}
async function vidGet(id){try{const r=await vidTx('readonly',o=>o.get(id));if(!r)return null;const q={mode:'read'};if(r.h.queryPermission&&await r.h.queryPermission(q)!=='granted'&&await r.h.requestPermission(q)!=='granted')return null;return await r.h.getFile()}catch(e){return null}}

// ----- a tap on the source -----
let vsWant=null,vsBusy=false;
const vsTake=id=>{const w=vsWant;vsWant=null;return w&&w.id===id?w:null};
async function vsGo(p,src,s){const sp=spRead(p);if(!sp||vsBusy||rd||mg||sc||yt)return;vsBusy=true;sp.s=s;const name=esc(src||'');
  const say=(t,b='')=>lsheet(`<h3><span lang="ja">${name}</span><button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">${t}</p>${b}`,(e,close)=>{const f=e.target.closest('[data-vs]');if(f)(vs1||(()=>{}))(close,f)});let vs1=null;
  try{if(sp.k==='y')return ytOpen({v:sp.v,t:sp.t,sp},src||'YouTube video');
    if(sp.k==='f'){const id=vidKey(sp.name,sp.size),go=f=>scOpen({kind:'f',file:f,name:f.name.replace(/\.[^.]+$/,''),key:f.size===sp.size?id:'',t:sp.t,sp}),f=await vidGet(id);if(f)return go(f);
      say(`Tsumiage doesn't keep video files. Choose <span lang="ja">${esc(sp.name)}</span> again and it opens at ${scClock(sp.t)}.`,'<div class="afbtns"><button type="button" class="prim" data-vs>Choose video</button></div>');vs1=close=>{vidPick(f=>{close();go(f)})};return}
    const get=async()=>(await(sp.k==='b'?rMetaAll():mMetaAll()).catch(()=>[])),open=id=>sp.k==='b'?rOpen(id,sp):mOpen(id,sp),l=await get(),m=l.find(m=>m.fp===sp.fp)||sp.id&&l.find(m=>m.id===sp.id);
    if(m&&!/^(az|wp):/.test(m.id))return open(m.id);
    const w=/^(az|wp):(.+)$/.exec(sp.id);if(w){vsWant={id:sp.id,sp};if(w[1]==='az'&&!imFind(w[2])){vsWant=null;return say("This story isn't in Tsumiage's list anymore.")}await(w[1]==='az'?azOpen(w[2]):wpOpen(w[2]));vsWant=null;return}
    if(/^tdk:/.test(sp.id)){const x=IMM.read.find(x=>x.k==='tdk'&&'tdk:'+x.pid===sp.id);if(x)return await tdkRead(x.id,sp)}
    const e=drvList().find(e=>e.f===sp.fp||'drv:'+e.i===sp.id);
    if(!e)return say(/^drv:.+#/.test(sp.id)?"This volume isn't on this device. Tap Read on its card in Titles to download it, then tap the source again.":"This file isn't on this device. Add it on the Titles tab, then tap the source again.");
    const sh=say("It's in your Google Drive, and not on this device yet.",`<div class="rdrow vsdl"><div class="afbtns"><button type="button" class="prim" data-vs data-rd="d:${esc(e.i)}">Download${e.z?' '+mb(e.z):''}</button></div></div>`);
    vs1=async(close,b)=>{if(drvDl.has(e.i))return;const row=b.closest('.rdrow');if(!tokenOk())try{await requestToken(false)}catch(x){rdNote(row,'Sign in with Google to download this from your Drive.');return}
      b.disabled=true;drvDl.set(e.i,{msg:'Downloading…'});
      try{const id=await drvFetch(e,row);drvDl.delete(e.i);if(sh.el.isConnected){close();/#\d+$/.test(id)?rdOpen('d:'+e.i,null):open(id)}}
      catch(x){drvDl.delete(e.i);b.disabled=false;rdNote(row,x&&x.auth?'Your Google sign-in expired. Tap Download again to reconnect.':x&&x.name==='QuotaExceededError'?'This device is out of room. Remove a file you finished and try again.':(x&&x.message)||'That file could not be downloaded.')}}}
  finally{vsBusy=false}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.sngo');if(!b)return;e.stopPropagation();vsGo(b.dataset.p,b.textContent,b.dataset.s)});
