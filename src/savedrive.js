// ---------- Save to my Drive ----------
// A book or manga added from this device can be copied to your own Google Drive, so your other devices open it too. Only when you press it: in the note
// after adding a file, or in a title's ⋯ menu. The copies go in a folder named Tsumiage books and manga, shared with nobody. The app may open them because
// it made them (drive.file), so no extra permission is needed. Once a copy is in, the title gets an entry in the Drive list (st.drv) like a file picked from
// Drive, with o: the file's id on the device it came from. The list syncs, Read on another device downloads it, and the place goes by the file's fingerprint.
// Big files go up in pieces (Google's resumable upload), one file at a time. What's still to go is kept in SDK, with the address Google gave for the upload, so
// a lost connection or a closed app goes on from the last piece the next time the app is open. {'m:<file id>': {k, id, t: its title, u: the address, mk: its .mokuro}}
const SDK=STORE+'-sdq',SD={run:false,msg:new Map(),miss:0,t:0,ac:null,key:'',ok:[]},SDUP='https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id';
const sdQ=()=>{try{return JSON.parse(ls.get(SDK))||{}}catch(e){return{}}},sdQPut=q=>Object.keys(q).length?ls.set(SDK,JSON.stringify(q)):ls.del(SDK);
const sdSize=m=>+(String(m.id).match(/\|(\d+)$/)||[])[1]||0,sdMb=n=>n>=1073741824?(n/1073741824).toFixed(1)+' GB':mb(n);
// The Drive entry of a file on this device, whether it was saved from here, saved from another device that has the same file, or picked from Drive.
const sdHas=m=>drvList().find(e=>e.i===m.drv||e.o&&e.o===m.id||e.f&&e.f===m.fp);
const sdCan=f=>!!f.m&&!/^(az|wp|tdk|drv):/.test(f.m.id)&&sdSize(f.m)>0&&!sdHas(f.m);
// Changes a file's record, and the copy an open reader holds, which it writes back when it closes.
async function sdMeta(k,id,fn){await rStore(k==='b'?'meta':'mmeta','readwrite',o=>{const q=o.get(id);q.onsuccess=()=>{if(q.result){fn(q.result);o.put(q.result)}};return q});const r=k==='b'?rd:mg;if(r&&r.meta.id===id)fn(r.meta)}

// ----- its place in a title's ⋯ menu, and in the note after adding -----
// fs: the title's files, as lnTwins gives them. Nothing for a file that came from Drive.
function sdOpt(fs){fs=fs||[];const q=sdQ(),go=fs.filter(f=>f.m&&q[lnId(f)]),can=fs.filter(f=>sdCan(f)&&!q[lnId(f)]),n=can.reduce((t,f)=>t+sdSize(f.m),0);
  if(go.length)return`<button data-o="sdx">Stop saving to my Drive<small>${esc(SD.msg.get(lnId(go[0]))||'Waiting to save')}</small></button>`;
  if(can.length)return`<button data-o="sd">Save to my Drive<small>Opens on your other devices at your page. Takes ${sdMb(n)} of your Google storage${can.length>1?` for ${can.length} files`:''}.</small></button>`;
  return fs.some(f=>f.m&&(sdHas(f.m)||{}).o)?'<div class="sdok">✓ Saved to my Drive<small>Opens on your other devices at your page.</small></div>':''}
// Asks Google whether the copies the app saved are still in Drive. One that was deleted there comes off the list, so nothing promises a copy that's gone.
// fs: files as {m, k}. True when something came off.
async function sdGone(fs){if(!navigator.onLine||!live())return false;let n=0;const es=new Set(fs.filter(f=>f.m).map(f=>sdHas(f.m)).filter(e=>e&&e.o));
  await Promise.all([...es].map(async e=>{let off=false;try{off=!!(await api(DRV+e.i+'?fields=trashed')).trashed}catch(x){off=/^404/.test(String(x&&x.message||''))}
    if(!off||!drvList().includes(e))return;n++;st.drv=drvList().filter(y=>y!==e);
    for(const f of fs)if(f.m&&f.m.drv===e.i){delete f.m.drv;if(e.t&&!f.m.link)f.m.link=e.t;await sdMeta(f.k,f.m.id,m=>{delete m.drv;if(e.t&&!m.link)m.link=e.t}).catch(()=>{})}}));
  if(n)save();return n>0}
// Pressed. Signs in first if needed, and checks that everything fits before anything is sent.
async function sdGo(fs){if($('banner').querySelector('.bna'))banner('');if(!tokenOk()){if(!everSigned())return drvSignAsk(()=>sdGo(fs),'To save files to your Google Drive, sign in with your Google account.');try{await requestToken(false)}catch(e){signErr(e);return}}
  fs=fs.filter(sdCan);const big=fs.filter(f=>sdSize(f.m)>VOL_MAX);
  if(big.length)banner(`${tagless(big[0].m.title)} is ${sdMb(sdSize(big[0].m))}, too big to open from your Drive. One CBZ per volume works.`,true);fs=fs.filter(f=>!big.includes(f));if(!fs.length)return;
  const n=fs.reduce((t,f)=>t+sdSize(f.m),0);let s=null;try{s=((await api('https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usage)'))||{}).storageQuota}catch(e){}
  const free=s&&+s.limit?Math.max(0,s.limit-s.usage):Infinity;if(free<n){banner(`Your Google storage has ${sdMb(free)||'no space'} left, and this needs ${sdMb(n)}. Nothing was saved.`,true);return}
  const q=sdQ();for(const f of fs){const id=lnId(f);if(!q[id])q[id]={k:f.k,id:f.m.id,t:f.m.link||''}}sdQPut(q);SD.miss=0;sdDraw();sdKick()}
async function sdStop(ids){const q=sdQ(),off=ids.filter(id=>q[id]);if(!off.length)return;const js=off.map(id=>q[id]);off.forEach(id=>{delete q[id];SD.msg.delete(id)});sdQPut(q);if(off.includes(SD.key)&&SD.ac)SD.ac.abort();sdDraw();
  // What had gone up so far is thrown away.
  for(const j of js){if(j.u)fetch(j.u,{method:'DELETE'}).catch(()=>{});if(j.mk)api(DRV+j.mk,{method:'PATCH',body:JSON.stringify({trashed:true})}).catch(()=>{})}}

// ----- progress, on the title's card -----
const sdRows=(id,N)=>[...(N||$('lnow')).querySelectorAll('[data-rd]')].filter(b=>b.dataset.rd===id||b._fs&&b._fs[1].some(f=>lnId(f)===id)).map(b=>b.closest('.lni')).filter(Boolean);
// On the card it's short enough for one line. The ⋯ menu has all of it.
const sdShort=t=>t.replace('to your Drive','to Drive').replace(/(\d%) of .*$/,'$1').replace(/ to finish saving.*$/,m=>/^Reconnect/.test(t)?' to save':'');
// N: cards being drawn aside (lnShow), or the ones on the page.
function sdSay(id,t,N){SD.msg.set(id,t);sdRows(id,N).forEach(r=>{rdNote(r,sdShort(t));r.querySelector('.rdnote').dataset.sd=id})}
function sdDraw(N){const q=sdQ();(N||$('lnow')).querySelectorAll('.rdnote[data-sd]').forEach(n=>{if(!q[n.dataset.sd])n.remove()});for(const id in q)sdSay(id,SD.msg.get(id)||'Waiting to save to your Drive',N)}

// ----- sending -----
function sdKick(){if(SD.run||!everSigned()||!navigator.onLine||!live()||!Object.keys(sdQ()).length)return;clearTimeout(SD.t);sdRun()}
async function sdRun(){if(SD.run)return;SD.run=true;let again=0;
  // One tab sends at a time. Another tab waits its turn, and by then there's usually nothing left.
  const go=async()=>{for(;;){const q=sdQ(),id=Object.keys(q)[0];if(!id)return;again=await sdOne(id,q[id]);if(again)return}};
  try{await(navigator.locks?navigator.locks.request('tsumiage-savedrive',go):go())}catch(e){console.warn('save to Drive',e);again=60e3}
  SD.run=false;sdDraw();if(again)SD.t=setTimeout(sdKick,again);else sdTold()}
// Sends one file. Gives 0 when it's settled (saved, stopped, or it can't be), or how long to wait before going on.
async function sdOne(id,j){const keep=o=>{const q=sdQ();if(q[id]){Object.assign(q[id],o);sdQPut(q)}},there=()=>!!sdQ()[id],drop=msg=>{const q=sdQ();delete q[id];sdQPut(q);SD.msg.delete(id);if(msg)banner(msg,true);return 0};
  const get=async()=>(await(j.k==='b'?rMetaAll():mMetaAll())).find(m=>m.id===j.id);SD.key=id;SD.ac=new AbortController();let name='';
  try{let m=await get();if(!m||sdHas(m))return drop();name=tagless(m.title||m.name);sdSay(id,'Saving to your Drive…');
    const f=await sdFile(j.k,m);if(!f)return drop();const tag=fpHash(id);
    // Already there from before (its last answer got lost, or its entry was removed): that copy is used.
    let did=!j.u&&await sdFind(tag,f.b.size);
    if(!did){if(f.mk&&!j.mk){j.mk=await sdSend(f.mk,f.n.replace(RD_EXT,'')+'.mokuro',tag+'k','',()=>{},()=>{});keep({mk:j.mk})}
      if(!there())return 0;did=await sdSend(f.b,f.n,tag,j.u,u=>{j.u=u;keep({u})},(at,n)=>{SD.miss=0;if(there())sdSay(id,`Saving to your Drive, ${Math.min(99,Math.floor(at/n*100))}% of ${sdMb(n)}`)})}
    else if(f.mk&&!j.mk)j.mk=await sdFind(tag+'k',f.mk.size)||await sdSend(f.mk,f.n.replace(RD_EXT,'')+'.mokuro',tag+'k','',()=>{},()=>{});
    // Read again: its title or page can have changed while it was going up.
    m=await get();if(!there()||!m){api(DRV+did,{method:'PATCH',body:JSON.stringify({trashed:true})}).catch(()=>{});return drop()}
    const e={i:did,n:f.n,z:f.b.size,k:j.k,o:j.id};if(m.link||j.t)e.t=m.link||j.t;if(m.fp)e.f=m.fp;if(m.pages)e.p=m.pages;if(j.mk)e.mk=j.mk;
    drvList().unshift(e);save();await sdMeta(j.k,j.id,x=>{x.drv=did}).catch(()=>{});SD.ok.push(name);drop();SD.miss=0;refresh();return 0}
  catch(x){CL.dir={};if(!there())return 0;const s=String(x&&x.message||x);
    if(x&&x.auth){sdSay(id,'Reconnect to Google to finish saving to your Drive');return 60e3}
    if(/storage ?quota/i.test(s))return drop(`Your Google storage is full, so ${name} wasn't saved to your Drive.`);
    if(!navigator.onLine){sdSay(id,'Waiting for a connection to finish saving');return 60e3}
    // Something else, like a dropped connection or Google being busy: a longer wait each time, and it gives up after eight tries in a row that got nowhere.
    console.warn('save to Drive',x);if(++SD.miss>7){SD.miss=0;return drop(`${name} couldn't be saved to your Drive. Try again later.`)}
    sdSay(id,'Waiting for a connection to finish saving');return Math.min(60e3,2e3*2**SD.miss)}
  finally{SD.key='';SD.ac=null}}
// One note when everything pressed is in. Not over a book, manga or video that's open.
function sdTold(){const l=SD.ok;SD.ok=[];if(!l.length||rd||mg||sc||yt)return;banner(`Saved ${l.length>1?l.length+' files':l[0]} to your Drive. ${l.length>1?'They open':'It opens'} on your other devices at your page.`)}
// The file as a blob, which the browser can keep outside this page's memory, and its text when that isn't in the file already.
// n: a name the other device will read the same title from (001.cbz becomes ぼくらの食卓 1.cbz).
async function sdFile(k,m){let r=await(k==='b'?rFileGet:mFileGet)(m.id);if(!r)return null;let mk=null;
  if(k==='m'&&m.mk&&!(await rUnzip(r.buf)).names.some(n=>/\.mokuro$/i.test(n)))mk=new Blob([JSON.stringify(m.mk)],{type:'application/json'});
  const ext=(String(m.name).match(RD_EXT)||[k==='b'?'.epub':'.cbz'])[0],b=new Blob([r.buf],{type:k==='b'?'application/epub+zip':'application/zip'});r=null;
  const same=k==='b'?!noName(m.name):nmPick([m.mk&&m.mk.volume,m.name,m.mk&&m.mk.title])===m.title;return{b,mk,n:(same?m.name.replace(RD_EXT,''):m.title).slice(0,112)+ext}}
async function sdFind(tag,size){const q=encodeURIComponent(`trashed=false and 'me' in owners and appProperties has { key='tsumiageFile' and value='${tag}' }`),r=await api(`${DRV.slice(0,-1)}?q=${q}&fields=files(id,size)&pageSize=10`),f=((r&&r.files)||[]).find(f=>+f.size===size);return f?f.id:''}
// Sends a blob in pieces and gives its Drive id. u: the address of an upload that was begun before. The pieces grow while the connection is quick, so the
// number on the card keeps moving and a dropped connection costs little.
async function sdSend(b,name,tag,u,keep,prog){const n=b.size,sig=SD.ac.signal,got=r=>{const m=/(\d+)\s*$/.exec(r.headers.get('range')||'');return m?+m[1]+1:0},put=(range,body)=>fetch(u,{method:'PUT',headers:{'Content-Range':`bytes ${range}/${n}`},body,signal:sig});
  const bad=async r=>{const t=(await r.text().catch(()=>'')).slice(0,600);if(r.status<500&&r.status!==408&&r.status!==429)keep('');return new Error(r.status+' '+t)};let off=0,step=1048576,stuck=0;
  // How much Google has. An upload it no longer knows (they last a week) begins again.
  if(u){const r=await put('*');if(r.ok)return(await r.json()).id;if(r.status===308)off=got(r);else if(r.status>=500)throw await bad(r);else u=''}
  if(!u){const dir=await drvDir('files','Tsumiage books and manga'),r=await api(SDUP,{method:'POST',raw:1,h:{'X-Upload-Content-Type':b.type,'X-Upload-Content-Length':String(n)},body:JSON.stringify({name,parents:[dir],appProperties:{tsumiageFile:tag}})});
    u=r.headers.get('location');if(!u)throw new Error('no upload address');keep(u)}
  for(;;){prog(off,n);const end=Math.min(n,off+step),t=Date.now(),r=await put(off+'-'+(end-1),b.slice(off,end));if(r.ok)return(await r.json()).id;if(r.status!==308)throw await bad(r);
    const at=r.headers.get('range')?got(r):end;if(at<=off&&++stuck>4)throw new Error('stuck');if(at>off)stuck=0;off=at;const ms=Date.now()-t;if(ms<1500&&step<16777216)step*=2;else if(ms>6e3&&step>262144)step/=2}}
addEventListener('online',()=>setTimeout(sdKick,1500));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(sdKick,1500)});setTimeout(sdKick,4000);
