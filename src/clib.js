// ---------- Class library 学級文庫: the manga, books and readers Jeff picked for his class, as a tab on Titles ----------
// Jeff picks the files once, in Settings > Your class. Tsumiage's Worker keeps the list (names, Drive ids and small covers) and gives it only to him and to students
// he has approved, so nothing about it is in this code or its repository. Everyone else gets no list, and no tab. The files stay in his Google Drive, shared with each student there.
// A tap on Add: Google asks the student once per file, in its own window on just that file, since the app can only open files a person picked. Then it's a title
// like any other (st.drv and st.bc, which sync), so it's in My library on every device, and each device downloads what's read there.
// The list is kept in this browser too, so the tab is there offline. Signing out clears it (WIPEDB in main.js).
// clK: {ok: approved, wait: there is a list but this student isn't approved yet, v: the list's version, l: [{i: Drive id, n: file name, t: title, k: 'm' manga, 'b' book, 't' textbook, z: size, c: cover, p: 1 when Jeff picked the cover}], m: 1 on Jeff's own accounts}
const CLDB='tsumiage-clib',CLN={m:'Manga',b:'Books',t:'Genki and Quartet'},CLN1={m:'Manga',b:'Book',t:'Textbook'};
let clK={ok:0,wait:0,v:'',l:[]},clAt=0,clBusy=false,clCat='all',clGo='',clCov='';
function clIdb(mode,f){return wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(CLDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>no(r.error);
  r.onsuccess=()=>{const db=r.result,t=db.transaction('k',mode),q=f(t.objectStore('k'));t.oncomplete=()=>{db.close();ok(q.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}}}))}
const clSort=l=>l.slice().sort((a,b)=>'mbt'.indexOf(a.k)-'mbt'.indexOf(b.k)||a.t.localeCompare(b.t,'ja',{numeric:true}));
const clOf=id=>clK.l.find(c=>c.i===id);
// The tab is for students with a list, and for his students who wait to be approved.
const clOn=()=>clK.ok?clK.l.length>0:!!(clK.wait&&(csGet().s||(st.shc||{}).on));
const clReady=clIdb('readonly',o=>o.get('list')).then(o=>{if(o&&Array.isArray(o.l)){clK=o;clDraw()}}).catch(()=>{});
function clPut(o){clK=Object.assign({},clK,o);clK.l=clSort(clK.l);clIdb('readwrite',s=>s.put(clK,'list')).catch(()=>{});clDraw()}
function clGot(j){if(!j||!('ok' in j))return;if(!j.ok)return clPut({ok:0,wait:j.wait?1:0,v:'',l:[]});clPut(Object.assign({ok:1,wait:0,v:String(j.v||'')},Array.isArray(j.titles)?{l:j.titles}:{},'mine' in j?{m:j.mine?1:0}:{}));clCovApply()}
// A cover Jeff picked is everyone's: it goes on the title of whoever added it. cv on a Drive entry (st.drv) means they picked their own there, which stays.
function clCovApply(){const M=new Map();clK.l.forEach(c=>{const e=c.p&&c.c&&clHas(c);if(e&&e.t&&!e.cv&&!M.has(e.t))M.set(e.t,c.c)});let ch=0;
  st.bc.forEach(x=>{const c=M.get(x.t);if(c&&x.c!==c){x.c=c;ch=1}});st.finished.forEach(f=>{const c=M.get(f[2]),m=c&&meta(f);if(c&&m.c!==c){m.c=c;delete m.nc;f[3]=m;ch=1}});if(ch){save();refresh()}}
// A cover was picked for the title t (coverPick in library.js). Jeff's goes on the class library too. With several of its files there, each keeps the one it has.
function clCovPicked(t,c){const l=drvList().filter(e=>e.t===t&&clOf(e.i));if(!l.length)return;if(clK.m&&l.length===1)return clCovSet(l[0].i,c);l.forEach(e=>{e.cv=1});save()}
async function clCovSet(i,c){if(!clCovOk(c))return banner('That picture is too big for the class library. Try another one.',true);
  try{await clEdit({edit:{i,c,p:1}},l=>{const y=l.find(y=>y.i===i);if(y){y.c=c;y.p=1}});banner('Everyone in class sees this cover now.')}catch(e){banner(e&&e.auth?'Your Google sign-in expired. Pick the cover again to share it with the class.':"Couldn't share the cover with the class. Check your connection and pick it again.",true)}}
function clDraw(){try{clSetDraw();libDraw(true)}catch(e){}}
// Asked when Titles or Settings opens, at most every 10 minutes. The Worker sends the list only when it has changed.
async function clLoad(force){await clReady;let ok=false;try{ok=cloudOk()&&tokenOk()}catch(e){}if(clBusy||!ok||!navigator.onLine)return;if(!force&&Date.now()-clAt<10*60e3)return;clBusy=true;clAt=Date.now();
  try{const j=await cloud('/library?v='+encodeURIComponent(clK.v));clGot(Object.assign({mine:0},j));if(j.mine)setTimeout(clCovers,2500)}catch(e){if(!(e&&e.auth))clAt=0}clBusy=false;try{if(csUp)csUp.draw();csOfferDraw()}catch(e){}}

// ----- the tab -----
const clHas=c=>drvList().find(e=>e.i===c.i);
// Which tab a title is on: 'now', 'lib', 'fin' (also a series whose volumes are finished), or ''.
function clAt1(){const S=nlSplit();return t=>S.now.some(x=>x[0].t===t)?'now':S.lib.some(x=>x[0].t===t)?'lib':st.finished.some(f=>f[2]===t)||fnVols(t).length?'fin':''}
function clSee(t){const w=clAt1()(t);if(w!=='now'&&w!=='lib')return clShow();lnOrd=null;nlGo(w);const i=st.bc.findIndex(b=>b.t===t),el=$('lnow').querySelector(`.lni[data-li="${i}"]`);if(!el)return;(el.querySelector('[data-rd]')||el.querySelector('[data-m]')).focus({preventScroll:true});el.scrollIntoView({block:'center'})}
function clHtml(){if(!clK.ok){const on=(st.shc||{}).on;return`<div class="pempty lempty"><b>Not open yet</b><span>${on?"It opens once I approve you.":'Share your progress with me first. It opens once I approve you.'}</span>${on?'':'<button type="button" class="prim" data-cls>Class setup</button>'}</div>`}
  // A title that was added says which tab it's on, and its button goes there. Reading starts from its own card, so nothing opens from here.
  const at=clAt1();
  const ks=['all',...Object.keys(CLN).filter(k=>clK.l.some(c=>c.k===k))];if(!ks.includes(clCat))clCat='all';
  return(ks.length>2?`<div class="lchips nlcats">${ks.map(k=>`<button type="button" data-ck="${k}" aria-pressed="${k===clCat}">${k==='all'?'All':CLN[k]}</button>`).join('')}</div>`:'')
  +clK.l.map(c=>{const e=clHas(c),on=e&&e.t?at(e.t):'';return`<div class="lni" data-nl data-ci="${esc(c.i)}"${clCat!=='all'&&c.k!==clCat?' data-nx':''}>${coverHTML(c.t,c.c)}<div class="lnb"><div class="lnh"><b>${esc(c.t)}</b>${clK.m?`<button type="button" class="x" data-ccv="${esc(c.i)}" aria-label="Change the cover of ${esc(c.t)}">⋯</button>`:''}</div>
    <div class="mute small">${CLN1[c.k]||''}</div><div style="height:12px"></div>
    <div class="lstep">${e?on==='fin'?'<span class="small mute">Finished</span>':on?`<button type="button" class="lplus" data-see="${esc(e.t)}">See it in ${on==='now'?'Now':'My library'}</button>`:'':`<button type="button" class="lplus" data-cla="${esc(c.i)}" aria-label="Add ${esc(c.t)} to My library"${clGo===c.i?' disabled':''}>Add</button>`}</div></div></div>`}).join('')}
function clShow(){const L=$('lcls');if($('lm-cls').hidden)return;const N=document.createElement('div');N.innerHTML=clHtml();for(const [id,d] of drvDl)drvDlRows(id,N).forEach(r=>rdNote(r,d.msg));
  const a=[...L.children],b=[...N.children];b.forEach((n,i)=>a[i]?lnMorph(a[i],n):L.append(n));a.slice(b.length).forEach(x=>x.remove())}
$('lcls').onclick=e=>{let b=e.target.closest('button');if(b&&b.dataset.ccv){const c=clOf(b.dataset.ccv);if(c)coverPick([[null,c.k==='b'?'Novel':'Manga',c.t,{}]],x=>{const e=clHas(c);if(e)delete e.cv;clCovSet(c.i,x)});return}if(!b){const c=e.target.closest('.lni');if(c)b=c.querySelector('[data-see],[data-cla]')}if(!b||b.disabled)return;
  if(b.dataset.ck){clCat=b.dataset.ck;return clShow()}if('cls' in b.dataset)return csOpen();if(b.dataset.see)return clSee(b.dataset.see);const c=clOf(b.dataset.cla);if(c)clAdd(c)};
// Add: a file this account has opened before (on another device, or removed since) needs no window. Any other goes through Google's, on that one file.
async function clAdd(c){if(clGo)return;if(!navigator.onLine)return banner("You're offline. Add it once you're back online.",true);clGo=c.i;clShow();let own=false;
  try{if(!tokenOk())await requestToken(false);const r=await fetch(DRV+encodeURIComponent(c.i)+'?fields=id,trashed&supportsAllDrives=true',{headers:{Authorization:'Bearer '+tok.t}});
    if(r.status===401){tok=null;throw{auth:true}}if(r.ok)own=!(await r.json()).trashed;else if(r.status!==404&&r.status!==403)throw new Error('Drive '+r.status)}
  catch(x){clGo='';clShow();return banner(x instanceof Error?"Couldn't reach Google Drive. Try again in a moment.":'Your Google sign-in expired. Tap Add again to reconnect.',true)}
  clGo='';clShow();if(own)return clIn(c);
  drvPick({file:c.i,say:`Tap ${c.t}, then Select`,docs:l=>{if(l.some(d=>d.id===c.i))clIn(c);else clNone(c)},no:()=>clNone(c)})}
// Google leaves a file that isn't shared with this account out of its window and doesn't tell the app, so closing it without a pick explains that.
async function clNone(c){let m='';try{m=await meEmail()||''}catch(e){}
  lsheet(`<h3>${esc(c.t)} wasn't added<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0 0 10px">If Google's window was empty, I haven't shared my files with your Google account yet. Message me this address on Discord:</p>
    <p style="margin:0 0 14px;user-select:all;overflow-wrap:anywhere"><b>${esc(m||'the Google account you signed in with')}</b></p><div class="afbtns"><button type="button" class="prim" id="clRe">Try again</button></div>`,(e,close)=>{if(e.target.id==='clRe'){close();clAdd(c)}})}
// Into My library: the same entry and card a file picked from Drive gets. A series asks first which volumes, and closing that adds nothing (rdSerOpen in readtab.js).
// Nothing opens, so it goes to Now only once it's read. My library goes back to All: with Games picked there, the new title would be hidden.
// A title read here before, and removed since, would still count as used lately. It starts in My library too, and keeps its file if that hasn't been deleted yet (link '-', remove.js).
async function clIn(c){const row=()=>$('lcls').querySelector(`[data-ci="${CSS.escape(c.i)}"] .lnb`);if(clHas(c))return rdOpen('d:'+c.i,row(),true);
  const e={i:c.i,n:c.n.slice(0,120),z:c.z||0,k:c.k==='b'?'b':'m'},put=async()=>{clGo='';if(clHas(c))return;nlCat='all';
    const y=c.k==='b'?'Novel':'Manga',x=st.bc.find(b=>KIND(b.y)===KIND(y)&&ttSame(b,c.t));if(!x){st.bc.unshift({t:c.t,y,v:0,r:0,...(c.c?{c:c.c}:{})});nlMemo=null;if(nlUse()(st.bc[0])>0)nlSet(c.t,-Date.now())}else if(!x.c&&c.c)x.c=c.c;
    e.t=x?x.t:c.t;if(x&&x.c&&x.c!==c.c)e.cv=1;drvList().unshift(e);if(st.rmd&&st.rmd[e.t]){st.rmd=Object.assign({},st.rmd);delete st.rmd[e.t]}save();refresh();clShow();
    const bk=e.k==='b';for(const m of await(bk?rMetaAll():mMetaAll()).catch(()=>[]))if(m.drv===c.i&&m.link==='-'){m.link=e.t;await(bk?rMetaPut(m):mMetaPut(m)).catch(()=>{})}};
  clGo=c.i;clShow();try{await rdOpen('d:'+c.i,row(),true,{e,put})}finally{if(clGo===c.i)clGo='';clShow()}}
// A file Drive no longer gives this student.
const drvNo=id=>clOf(id)?"I'm not sharing this one with your Google account right now. Message me on Discord and I'll fix it.":"Google Drive won't share that file with the app anymore. Pick it again with My Google Drive, under + Add.";

// ----- Settings > Your class (Jeff only) -----
function clSay(t){$('clSt').textContent=t||''}
const clErr=e=>clSay(e&&e.auth?'Your Google sign-in expired. Try again.':"Couldn't save it. Check your connection and try again.");
function clSetDraw(){const B=$('clList');if(!B)return;setVals();const l=clK.ok?clK.l:[];$('clAll').hidden=!l.length;$('clAllN').textContent=l.length===1?'1 title':l.length+' titles';if(B.contains(document.activeElement)&&document.activeElement.nodeName==='INPUT')return;
  B.innerHTML=l.map(c=>`<div class="clrow"><input value="${esc(c.t)}" data-ct="${esc(c.i)}" maxlength="120" aria-label="Title"><span class="mute small">${CLN1[c.k]||''}</span><button type="button" class="x" data-cx="${esc(c.i)}" aria-label="Take ${esc(c.t)} out">×</button></div>`).join('')}
async function clPost(b){if(!tokenOk())await requestToken(false);return cloud('/library',{method:'POST',body:JSON.stringify(Object.assign({v:clK.v},b))})}
// One change. The Worker sends the whole list back only when this device's copy was behind; otherwise f makes the same change here.
async function clEdit(b,f){const j=await clPost(b);if(!j.titles){const l=clK.l.map(c=>Object.assign({},c));clGot({ok:1,v:j.v,titles:f(l)||l})}else clGot(j)}
$('clPick').onclick=()=>drvPick({say:'Select the files for your class',docs:clPicked});
async function clPicked(docs){const l=[];let mk=0,skip=0;for(const d of docs){const n=String(d.name||'');if(/\.mokuro$/i.test(n))mk++;else if(!RD_EXT.test(n))skip++;
    else l.push({i:d.id,n:n.slice(0,120),t:tagless(nmTidy(n)).slice(0,120),z:+d.sizeBytes||0,k:/\.epub$/i.test(n)?'b':Object.values(GKB).some(B=>n.normalize('NFC').startsWith(B.n))?'t':'m'})}
  const no=(mk?` Skipped ${mk} .mokuro ${mk===1?'file':'files'}. Put ${mk===1?'it':'each one'} inside the ZIP so students get the text.`:'')+(skip?` Skipped ${skip} that ${skip===1?"isn't":"aren't"} EPUB, CBZ or ZIP.`:'');
  if(!l.length)return clSay('Nothing was added.'+no);clSay('Saving…');const was=clK.l.length;try{clGot(await clPost({add:l}))}catch(e){return clErr(e)}
  const n=clK.l.length-was;await clCovers();clSay((n?`Added ${n} ${n===1?'title':'titles'}.`:'Those were already there.')+no)}
// Small covers, made here on Jeff's device: the one his own title has, or the first page of volume 1, or one looked up by name. Only the picture goes to the Worker.
async function clCover(c){const x=st.bc.find(b=>b.c&&drvList().some(e=>e.i===c.i&&e.t===b.t));if(x&&clCovOk(x.c))return x.c;let p=null;const e={i:c.i,z:c.z};
  try{if(c.k==='b'){if(c.z<15e7)p=await rEpubCover(await rEpub(await(await drvBlob(c.i)).arrayBuffer()))}
    else{const ix=await drvZipIndex(e);if(ix){const z0={names:ix.ents.map(x=>x.n)},ns=mNames(z0),vs=mVols(z0,ns),f=vs?vs[0].names[0]:ns[0];if(f)p=await rdCover(await drvVolZip(e,ix,{names:[f],mk:null,base:c.t}),f)}}}catch(x){if(x&&x.auth)throw x}
  if(!p||!clCovOk(p))p=await coverFor([null,c.k==='b'?'Novel':'Manga',c.t.replace(/\s*[(（][^)）]*[)）]\s*$/,'')||c.t,{}]).catch(()=>null);return p&&clCovOk(p)?p:null}
const clCovOk=p=>/^data:image\/(jpeg|png|webp);base64,/.test(p)&&p.length<45000||/^https:\/\//.test(p)&&p.length<500;
const clNo=new Set();
// One after the other, also for titles added while it's at work. What's left when the app closes is made the next time Titles or Settings opens on his device (mine, in clLoad),
// and one that doesn't work out is tried again then.
async function clCovers(){if(clCov)return;const left=()=>clK.l.filter(c=>!c.c&&!clNo.has(c.i)),todo=left().length;if(!todo)return;let n=0;
  try{for(let c;c=left()[0];){clCov=c.i;clSay(`Getting covers, ${++n} of ${n-1+left().length}`);clNo.add(c.i);
    try{const p=await clCover(c);if(p&&clOf(c.i))await clEdit({edit:{i:c.i,c:p}},l=>{const y=l.find(y=>y.i===c.i);if(y)y.c=p})}catch(e){if(e&&e.auth)throw e;console.warn('cover',e)}}}
  catch(e){console.warn('covers',e)}clCov='';clSay('')}
$('clList').addEventListener('change',e=>{const i=e.target.dataset.ct,c=i&&clOf(i);if(!c)return;const t=e.target.value.trim();if(!t||t===c.t){e.target.value=c.t;return}clSay('Saving…');clEdit({edit:{i,t}},l=>{const y=l.find(y=>y.i===i);if(y)y.t=t}).then(()=>clSay('Saved.'),clErr)});
$('clList').addEventListener('click',e=>{const b=e.target.closest('[data-cx]'),c=b&&clOf(b.dataset.cx);if(!c||!confirm(`Take ${c.t} out of the class library? Students who added it keep it. The file stays in your Google Drive.`))return;clSay('Saving…');clEdit({del:c.i},l=>l.filter(y=>y.i!==c.i)).then(()=>clSay('Taken out.'),clErr)});
