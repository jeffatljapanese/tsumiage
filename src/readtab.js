// ---------- Titles tab: files read in Tsumiage (added on this device or picked from Google Drive). Each one lives on a title card. ----------
// Drive volumes are listed in st.drv ({i: Drive file id, n: name, z: size, k: 'm' or 'b', f: fingerprint, p: pages, t: the title it belongs to, mk: its .mokuro file}),
// which syncs through the sheet, so every device sees the list. The files stay in Drive; a device downloads a volume
// the first time it's opened there and keeps it. Reading places sync by fingerprint (st.pos), so a Drive copy and a
// copy added by hand on another device share one place.
const RD_EXT=/\.(cbz|zip|epub)$/i;
function rdSeries(t){let s=String(t||'').replace(/\.(cbz|zip|epub)$/i,'').replace(/[_]+/g,' ').replace(/\s*[\[【(（][^\]】)）]*[\]】)）]\s*/g,' ').trim();
  s=s.replace(/[\s\-–:：]*(?:vol(?:ume)?\.?|v\.?|第|#)?\s*\d+(?:\.\d+)?\s*(?:巻|話)?\s*$/i,'').trim();return s||String(t||'')}
const rdNum=t=>{const m=String(t||'').replace(/\.(cbz|zip|epub)$/i,'').match(/(\d+(?:\.\d+)?)\D*$/);return m?+m[1]:0};
function drvList(){return Array.isArray(st.drv)?st.drv:(st.drv=[])}
// Called by the readers once a file's fingerprint is known, so the Drive entry carries it to other devices.
function drvNote(m,pages){if(!m||!m.drv||m.vol)return;const e=drvList().find(x=>x.i===m.drv);if(!e)return;let ch=false;
  if(m.fp&&e.f!==m.fp){e.f=m.fp;ch=true}if(pages&&e.p!==pages){e.p=pages;ch=true}if(ch)save()}
async function rdCover(z,name){try{const d=await z.get(name);if(!d)return null;const bm=await createImageBitmap(new Blob([d]));const w=150,h=Math.round(bm.height*w/bm.width),c=document.createElement('canvas');
  c.width=w;c.height=Math.min(h,240);c.getContext('2d').drawImage(bm,0,0,w,h);bm.close&&bm.close();return c.toDataURL('image/jpeg',.7)}catch(e){return null}}
const mb=n=>n?(n/1048576>=100?Math.round(n/1048576):(n/1048576).toFixed(1))+' MB':'';

// Every file belongs to a title. A file that isn't on a title yet joins the title it clearly matches, gets its own card in Now,
// or, when a title in Now has no file and could be the one, the student is asked which (once a session per file).
// Aozora stories and Wikipedia articles aren't titles; they open from Immersion > Read.
let lnAsking=false;const lnSkip=new Set();
async function readDraw(){if($('p-library').hidden||lnAsking)return;clLoad(false);const n0=rmN;
  const [ml,bl]=await Promise.all([mMetaAll().catch(()=>[]),rMetaAll().catch(()=>[]),cvReady()]),dl=drvList();
  // Two draws can start together (opening Titles, then a save): if the other one is already asking, this one waits for the answer.
  // The same when a title was removed meanwhile (rmAll draws again): what was read before that would give its file a new card.
  if(lnAsking||n0!==rmN)return;
  // Drive folders of loose pages aren't offered anymore (Google only lets the app see pages picked one by one), so old ones go.
  if(dl.some(e=>e.g)){st.drv=dl.filter(e=>!e.g);save();return refresh()}
  const all=bl.map(m=>({m,k:'b'})).concat(ml.map(m=>({m,k:'m'}))),gone=(rnFiles(all),rmSweep(all)),titles=st.bc.concat(st.finished.map(f=>({t:f[2],y:f[1]}))),taken=new Set();
  for(const x of titles){const f=lnFile(x,all,dl);if(f)taken.add(f.e?'d:'+f.e.i:f.k+':'+f.m.id)}
  // A file saved to Drive from another device, that this device has too (or whose record an open reader wrote over): they're the same file.
  for(const e of dl)if(e.o)for(const h of all)if(h.k===e.k&&h.m.id===e.o&&h.m.drv!==e.i){h.m.drv=e.i;sdMeta(e.k,e.o,m=>{m.drv=e.i}).catch(()=>{})}
  // The file of a finished series, whose volumes have the cards under Finished.
  const held=new Map(),shelf=t=>{if(!t||st.bc.some(b=>b.t===t))return false;if(!held.has(t))held.set(t,fnVols(t).length>0);return held.get(t)};
  const loose=[];
  for(const e of dl){const loc=all.find(({m})=>m.drv===e.i);if(shelf(e.t)||taken.has('d:'+e.i)||loc&&taken.has(loc.k+':'+loc.m.id))continue;loose.push({id:'d:'+e.i,e,k:e.k,n:tagless(e.n.replace(RD_EXT,''))})}
  for(const h of gone){const m=h.m;if(m.drv||/^(az|wp):/.test(m.id)||m.link==='-'||shelf(m.link)||taken.has(h.k+':'+m.id)||m.fp&&dl.some(e=>e.f===m.fp))continue;loose.push({id:h.k+':'+m.id,m,k:h.k,n:tagless(m.title||m.name||'')})}
  rdCovs(bl);let ch=false;
  // Files in Drive whose names are only numbers (001.cbz) are asked about before they get a card. Several together are one question.
  {const no=loose.filter(it=>it.e&&noName(it.e.n)&&!lnSkip.has(it.id)),l=no.filter(it=>it.k===no[0].k&&nmNum(it.e.n)),q=l.length>1?l.sort((a,b)=>rdNum(a.e.n)-rdNum(b.e.n)):no.slice(0,1);
    if(q.length){q.forEach(it=>lnSkip.add(it.id));lnAsking=true;const kind=q[0].k==='b'?'book':'manga';let a=null;try{a=await ttAsk(q[0].k,q.map(it=>it.e.n.replace(RD_EXT,'')),nmNum(q[0].e.n))}finally{lnAsking=false}
      if(a){q.forEach(it=>{const v=q.length>1?nmNum(it.e.n):a.v;it.e.n=(a.t+(v?' '+v:'')).slice(0,115)+(it.e.n.match(RD_EXT)||[''])[0]});
        const x=st.bc.find(x=>!x.st&&KIND(x.y)===kind&&lnowKey(x.t)===lnowKey(a.t)&&!lnFile(x,all,dl));if(x)q[0].e.t=x.t;save()}
      return refresh()}}
  for(const it of loose){if(n0!==rmN)return;if(!it.n)continue;
    const kind=it.k==='b'?'book':'manga',same=st.bc.filter(x=>KIND(x.y)===kind&&!lnFile(x,all,dl)&&rdCould(x,it)),exact=st.bc.find(x=>ttSame(x,it.n));
    // Two files with one name share the title. The second is on it already, and Read asks which one to open (lnWhich), so there's nothing to do.
    if(exact&&(it.e?it.e.t:it.m.link)===exact.t)continue;
    if(exact){await rdLink(it,exact.t);ch=true;continue}
    // Several volumes of one series added together (Berserk v01 to v05) get one question for the whole set.
    if(!lnSkip.has(it.id)){const sk=n=>lnowKey(rdSeries(n)),set=loose.filter(o=>o.n&&o.k===it.k&&!lnSkip.has(o.id)&&sk(o.n)===sk(it.n)&&!st.bc.some(x=>lnowKey(x.t)===lnowKey(o.n)));
      if(set.length>1){const cand=st.bc.filter(x=>KIND(x.y)===kind&&!lnFile(x,all,dl)&&set.some(o=>rdCould(x,o)));
        if(cand.length){set.forEach(o=>lnSkip.add(o.id));lnAsking=true;rdAskSet(set,cand);return}}}
    if(same.length&&!lnSkip.has(it.id)){lnSkip.add(it.id);lnAsking=true;rdAsk(it,same);return}
    st.bc.unshift({t:it.n.slice(0,120),y:it.k==='b'?'Novel':'Manga',v:0,r:0});await rdLink(it,st.bc[0].t);ch=true}
  if(ch){save();refresh()}}
// A card that names one volume (ベルセルク 04) is only offered a file with the same volume number. A file with no number,
// like a whole series in one ZIP, or another volume's number, isn't asked about it.
function rdCould(x,it){if(!isVolT(x.t))return true;const v=volOf(tagless(x.t).replace(RD_EXT,'')),f=isVolT(it.n)?volOf(it.n):null;return v!=null&&f!=null&&v===f}
// Ties a file to a title, so its card shows Read.
async function rdLink(it,t){if(it.e){it.e.t=t;save();return}it.m.link=t;await(it.k==='b'?rMetaPut(it.m):mMetaPut(it.m)).catch(()=>{})}
// Which title is this file? Titles in Now of the same kind with no file yet, most likely first, or a card of its own.
function rdAsk(it,same){const cand=same.slice().sort((a,b)=>{let p=0,q=0;try{p=qsElsewhere(a)?1:0;q=qsElsewhere(b)?1:0}catch(e){}return q-p}).slice(0,6);
  lsheet(`<h3>Which title is ${esc(it.n)}?<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">Pick its card, and Read on that card opens it.</p>
    <div class="lopt">${cand.map((x,j)=>`<button type="button" data-ak="${j}">${esc(x.t)}<small>${esc(tylOf(x))}</small></button>`).join('')}<button type="button" data-ak="new">Its own card<small>Adds ${esc(it.n)} to Now</small></button></div>`,
    async(e,close)=>{const b=e.target.closest('[data-ak]');if(!b)return;close();lnAsking=false;
      if(b.dataset.ak==='new'){st.bc.unshift({t:it.n.slice(0,120),y:it.k==='b'?'Novel':'Manga',v:0,r:0});await rdLink(it,st.bc[0].t)}else{const x=cand[+b.dataset.ak];if(x)await rdLink(it,x.t)}
      save();refresh()},()=>{lnAsking=false})}
// One question for several volumes. Picking a card puts one volume on it (the volume with its number, or else the first) and gives
// the rest their own cards; Their own cards gives every volume one. Closing it does the same as Their own cards, next time Titles draws.
function rdAskSet(set,same){const vs=set.slice().sort((a,b)=>rdNum(a.n)-rdNum(b.n)),first=vs[0],cand=same.slice().sort((a,b)=>(isVolT(a.t)?0:1)-(isVolT(b.t)?0:1)).slice(0,6),
    on=x=>vs.find(o=>isVolT(x.t)&&rdCould(x,o))||first,own=o=>({t:o.n.slice(0,120),y:o.k==='b'?'Novel':'Manga',v:0,r:0});
  lsheet(`<h3>Which title are these ${vs.length} volumes?<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">${esc(first.n)} to ${esc(vs[vs.length-1].n)}</p>
    <div class="lopt">${cand.map((x,j)=>`<button type="button" data-ak="${j}">${esc(x.t)}<small>${esc(on(x).n)} goes on it. The other ${vs.length-1===1?'volume gets its':vs.length-1+' volumes get their'} own ${vs.length-1===1?'card':'cards'}.</small></button>`).join('')}<button type="button" data-ak="new">Their own cards<small>Adds ${vs.length} cards to Now, one for each volume</small></button></div>`,
    async(e,close)=>{const b=e.target.closest('[data-ak]');if(!b)return;close();lnAsking=false;const x=b.dataset.ak==='new'?null:cand[+b.dataset.ak],put=x?on(x):null;
      if(x)await rdLink(put,x.t);
      // New cards go in volume order, first volume on top.
      for(const o of vs.slice().reverse()){if(o===put)continue;st.bc.unshift(own(o));await rdLink(o,st.bc[0].t)}
      save();refresh()},()=>{lnAsking=false})}
// Books saved before covers were kept get theirs here, one at a time, then the list redraws.
let rdCovRun=false;
async function rdCovs(bl){if(rdCovRun)return;const todo=bl.filter(m=>m.cov==null);if(!todo.length)return;rdCovRun=true;let any=false;
  try{for(const m0 of todo){try{const f=await rFileGet(m0.id);if(!f)continue;const bk=await rEpub(f.buf),c=await rEpubCover(bk).catch(()=>null);
      const m=(await rMetaAll()).find(x=>x.id===m0.id);if(!m||m.cov!=null)continue;m.cov=c||'';await rMetaPut(m);if(c)any=true}catch(e){}}}
  finally{rdCovRun=false}if(any)readDraw()}

// Drive API helpers. The app only has drive.file access, so a folder lists the pages picked in it (or all of them, when Google grants the folder).
async function drvApi(u){const r=await fetch(u,{headers:{Authorization:'Bearer '+tok.t}});if(r.status===401){tok=null;throw{auth:true}}
  if(r.status===404||r.status===403)throw new Error("Google Drive won't share that with the app anymore. Pick it again with My Google Drive, under + Add.");if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');return r}
const drvBlob=async id=>(await drvApi('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true')).blob();
// Download a Drive file with progress shown on its row, then save it like a file added by hand.
// Downloads in progress, by Drive file id. A download keeps going when you leave Titles; its card shows how far it is whenever
// it's drawn again, and another tap on Read doesn't start the file over.
const drvDl=new Map();
function drvDlRows(id){return[...document.querySelectorAll('[data-rd="d:'+id+'"]')].map(b=>b.closest('.lni,.rdrow')).filter(Boolean)}
function drvDlSay(id,msg){const d=drvDl.get(id);if(d)d.msg=msg;drvDlRows(id).forEach(r=>rdNote(r,msg))}
function drvDlDraw(){for(const [id,d] of drvDl)drvDlSay(id,d.msg)}
// A download that finishes after you moved on says so in a note with Read, instead of opening the reader over what you're doing.
// It waits for a reader, player, review or note that would cover it.
function dlReady(msg,go){if(rd||mg||sc||yt||sv||document.querySelector('.svnote,.lscrim:not([hidden])'))return void setTimeout(()=>dlReady(msg,go),2000);let el=$('dlBar');if(!el){el=document.createElement('div');el.id='dlBar';el.className='undobar';el.setAttribute('role','status');document.body.append(el)}
  el.innerHTML='<span></span><button type="button" data-go>Read</button>';el.querySelector('span').textContent=msg;noteX(el,()=>{el.hidden=true;clearTimeout(el._t)});
  el.querySelector('[data-go]').onclick=()=>{el.hidden=true;clearTimeout(el._t);go()};el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},30000)}
const curPanel=()=>{const p=document.querySelector('.panel:not([hidden])');return p?p.id:''};
async function drvFetch(e,row){const say=t=>drvDlSay(e.i,t);
  say('Downloading…');const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(e.i)+'?alt=media',{headers:{Authorization:'Bearer '+tok.t}});
  if(r.status===401){tok=null;throw{auth:true}}if(r.status===404||r.status===403)throw new Error("Google Drive won't share that file with the app anymore. Pick it again with My Google Drive, under + Add.");
  if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');
  const tot=+r.headers.get('content-length')||e.z||0;let buf;
  // A file this big can't be held in a browser's memory (it fails with "Array buffer allocation failed"), so stop before reading it.
  if(tot>VOL_MAX){try{r.body&&r.body.cancel()}catch(x){}throw new Error(`${tagless(e.n.replace(RD_EXT,''))} is ${mb(tot)}, too big to download whole in the app. One CBZ per volume works.`)}
  if(r.body&&r.body.getReader){const rd_=r.body.getReader();let u=new Uint8Array(tot||1048576),n=0,lastT=0;for(;;){const {done,value}=await rd_.read();if(done)break;
      // Straight into its place, so a big file is in memory once and not twice. It grows only when Google didn't say how big the file is.
      if(n+value.length>u.length){const w=new Uint8Array(Math.max(u.length*2,n+value.length));w.set(u);u=w}u.set(value,n);n+=value.length;
      if(Date.now()-lastT>300){lastT=Date.now();say(tot?`Downloading ${Math.min(99,Math.floor(n/tot*100))}% of ${mb(tot)}`:`Downloading ${mb(n)}`)}}
    buf=n===u.length?u.buffer:u.slice(0,n).buffer}
  else buf=await r.arrayBuffer();
  say('Opening…');const id='drv:'+e.i;
  if(e.k==='b'){const bk=await rEpub(buf);const m={id,name:e.n,title:bk.title||e.n.replace(RD_EXT,''),pos:0,total:0,sec:0,ch:0,drv:e.i,...(e.t?{link:e.t}:{}),opened:Date.now()};await rCovFill(m,bk);await rFilePut({id,buf});await rMetaPut(m)}
  else{const z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that file.');
    // A whole series in one ZIP: each volume is saved on its own, with its own text, and its reading time counts toward the series card.
    // The ZIP itself isn't kept, so it takes no extra room.
    const vols=e.o?null:mVols(z,names);if(vols){const want=Array.isArray(e.keep)?e.keep:vols.map((v,j)=>j+1);
      for(const [j,v] of vols.entries()){if(!want.includes(j+1))continue;say(`Getting volume ${j+1} of ${vols.length} ready…`);await rdVolSave(e,j,v,z)}
      return id+'#'+want[0]}
    let mk=null;if(e.mk){say('Getting the .mokuro file…');try{mk=JSON.parse(await(await drvBlob(e.mk)).text())}catch(x){}}if(!mk)mk=await mkInZip(z);
    const m={id,name:e.n,title:nmPick([mk&&mk.volume,e.n,mk&&mk.title])||e.n.replace(RD_EXT,''),page:0,pages:names.length,sec:0,ch:0,ocr:{},drv:e.i,...(e.t?{link:e.t}:{}),opened:Date.now(),cov:await rdCover(z,names[0])||''};if(mk)m.mk=mk;await mFilePut({id,buf});await mMetaPut(m)}
  return id}
// Saves volume j of a series ZIP on this device, with its own text, its reading time counting toward the series card. z holds its pages.
async function rdVolSave(e,j,v,z){let vk=null;try{vk=JSON.parse(new TextDecoder().decode(await z.get(v.mk)))}catch(x){}
  const pages=[];for(const n of v.names){const d=await z.get(n);if(!d)throw new Error('A page of '+v.base+' could not be read.');pages.push({name:n.split('/').pop(),arrayBuffer:async()=>d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)})}
  const vid='drv:'+e.i+'#'+(j+1),t=String((vk&&vk.volume)||v.base).slice(0,120),m={id:vid,name:e.n,title:t,page:0,pages:v.names.length,sec:0,ch:0,ocr:{},drv:e.i,vol:j+1,opened:Date.now()-j,...(e.t?{link:e.t}:{}),cov:await rdCover(z,v.names[0])||''};
  if(vk)m.mk=vk;await mFilePut({id:vid,buf:await(await mZip(pages)).arrayBuffer()});await mMetaPut(m);return vid}

// ----- A series ZIP in Google Drive, read in pieces -----
// A big series ZIP (Berserk upscaled is 7.6 GB) can't be downloaded whole in a browser: it doesn't fit in memory, and a reload starts it over.
// So the app first reads only the ZIP's table of contents (its last bytes, then the list of files, ZIP64 included for files over 4 GB),
// asks which volumes to keep, and downloads just those volumes' bytes, one volume at a time. Each volume is saved as soon as it's in,
// so a reload costs one volume at most. The volumes picked are kept on the Drive entry (e.keep, e.vt), which syncs to other devices.
// The most the app downloads into memory at once, for one file or one volume.
const VOL_MAX=1.5e9;
const DRV_MEDIA=id=>'https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true';
// e.f: the same for a ZIP picked on this device, which is read straight from the file (rZipVols in reader.js).
async function drvRange(e,a,b,prog){if(e.f)return new Uint8Array(await e.f.slice(a,b).arrayBuffer());const ac=typeof AbortController!=='undefined'?new AbortController():null;
  const r=await fetch(DRV_MEDIA(e.i),{headers:{Authorization:'Bearer '+tok.t,Range:'bytes='+a+'-'+(b-1)},signal:ac&&ac.signal});
  if(r.status===401){tok=null;throw{auth:true}}if(r.status===404||r.status===403)throw new Error("Google Drive won't share that file with the app anymore. Pick it again with My Google Drive, under + Add.");
  // Google sent the whole file, not the piece: stop at once.
  if(r.status!==206){try{ac&&ac.abort()}catch(x){}throw{norange:true}}
  const u=new Uint8Array(b-a);let n=0,lastT=0;if(r.body&&r.body.getReader){const rd_=r.body.getReader();for(;;){const {done,value}=await rd_.read();if(done)break;u.set(value.subarray(0,Math.max(0,u.length-n)),n);n+=value.length;
      if(prog&&Date.now()-lastT>300){lastT=Date.now();prog(n)}}}else{const ab=new Uint8Array(await r.arrayBuffer());u.set(ab.subarray(0,u.length));n=ab.length}
  if(n<u.length)throw new Error('The download stopped early. Tap Read to try again.');return u}
// The ZIP's table of contents: {size, cd (where the list starts), ents:[{n name, m method, cs packed size, o where its header starts}]}.
async function drvZipIndex(e){let size=+e.z||0;if(!size){try{size=+(await(await drvApi('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(e.i)+'?fields=size&supportsAllDrives=true')).json()).size||0}catch(x){if(x&&x.auth)throw x}}
  if(!size)return null;const L=Math.min(size,65557+20),t0=size-L,tail=await drvRange(e,t0,size),dv=new DataView(tail.buffer);
  let q=tail.length-22;while(q>=0&&dv.getUint32(q,true)!==0x06054b50)q--;if(q<0)return null;
  let cnt=dv.getUint16(q+10,true),cs=dv.getUint32(q+12,true),co=dv.getUint32(q+16,true);
  if(cnt===0xFFFF||cs===0xFFFFFFFF||co===0xFFFFFFFF){const lq=q-20;if(lq<0||dv.getUint32(lq,true)!==0x07064b50)return null;const ro=Number(dv.getBigUint64(lq+8,true));
    let rv;if(ro>=t0)rv=new DataView(tail.buffer,ro-t0,56);else rv=new DataView((await drvRange(e,ro,ro+56)).buffer);if(rv.getUint32(0,true)!==0x06064b50)return null;
    cnt=Number(rv.getBigUint64(32,true));cs=Number(rv.getBigUint64(40,true));co=Number(rv.getBigUint64(48,true))}
  const cd=co>=t0&&co+cs<=size?tail.subarray(co-t0,co-t0+cs):await drvRange(e,co,co+cs),cv=new DataView(cd.buffer,cd.byteOffset,cd.byteLength),td=new TextDecoder(),ents=[];
  for(let p=0;p+46<=cd.length&&cv.getUint32(p,true)===0x02014b50;){const nl=cv.getUint16(p+28,true),xl=cv.getUint16(p+30,true),cl=cv.getUint16(p+32,true);
    let c=cv.getUint32(p+20,true),us=cv.getUint32(p+24,true),o=cv.getUint32(p+42,true);const n=td.decode(cd.subarray(p+46,p+46+nl));
    // ZIP64: the sizes and place that didn't fit in 32 bits are in the 0x0001 extra field, in this order.
    for(let x=p+46+nl;x+4<=p+46+nl+xl;){const id=cv.getUint16(x,true),sz=cv.getUint16(x+2,true);if(id===1){let y=x+4;if(us===0xFFFFFFFF){us=Number(cv.getBigUint64(y,true));y+=8}if(c===0xFFFFFFFF){c=Number(cv.getBigUint64(y,true));y+=8}if(o===0xFFFFFFFF){o=Number(cv.getBigUint64(y,true))}break}x+=4+sz}
    ents.push({n,m:cv.getUint16(p+10,true),cs:c,o});p+=46+nl+xl+cl}
  return{size,cd:co,ents}}
// Downloads the bytes of one volume (its pages and .mokuro) and returns a reader like rUnzip's for them.
async function drvVolZip(e,ix,v,prog){const want=new Set(v.names.concat(v.mk?[v.mk]:[])),by=ix.ents.slice().sort((a,b)=>a.o-b.o),end=new Map();
  by.forEach((x,i)=>end.set(x,i+1<by.length?by[i+1].o:ix.cd));const mine=by.filter(x=>want.has(x.n));if(!mine.length)throw new Error('No page images were found in that volume.');
  // A volume's files can sit in more than one place in the ZIP (some tools put every .mokuro file together, apart from the pages),
  // so each stretch of the volume's own files is fetched on its own, never the other volumes' bytes between them.
  const runs=[];for(const x of mine){const r=runs[runs.length-1];if(r&&x.o-r.b<1048576)r.b=Math.max(r.b,end.get(x));else runs.push({a:x.o,b:end.get(x)})}
  const tot=runs.reduce((t,r)=>t+r.b-r.a,0);if(runs.some(r=>r.b-r.a>VOL_MAX))throw new Error(v.base+(e.f?' is too big to open in the app.':' is too big to download in the app.'));
  let done=0;for(const r of runs){r.u=await drvRange(e,r.a,r.b,n=>prog&&prog(done+n,tot));r.dv=new DataView(r.u.buffer);done+=r.b-r.a}
  const map=new Map(mine.map(x=>[x.n,x]));
  const get=async name=>{const x=map.get(name);if(!x)return null;const r=runs.find(r=>x.o>=r.a&&x.o<r.b),u=r.u,dv=r.dv,h=x.o-r.a;if(dv.getUint32(h,true)!==0x04034b50)throw new Error('That ZIP file looks damaged.');
    const s=h+30+dv.getUint16(h+26,true)+dv.getUint16(h+28,true),d=u.subarray(s,s+x.cs);if(x.m===0)return d;// saving copies it once; no extra copy here
    return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
  return{get,names:[...want]}}
// Which volumes to keep: a tick for each, Keep N volumes. Closing it keeps nothing new. done(list of volume numbers, or null).
function rdKeepSheet(name,titles,pre,done){const on=new Set(pre||[]);let ok=false;
  const sh=lsheet(`<h3>Which volumes of ${esc(name)}?<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">Only the volumes you tick download and stay on this device. You can change them later from Read.</p>
    <button type="button" class="textbtn" id="kvAll" style="color:var(--pur);margin:6px 0 0"></button><div class="kvl">${titles.map((t,j)=>`<label class="chkrow"><input type="checkbox" value="${j+1}"${on.has(j+1)?' checked':''}><span>${esc(tagless(t))}</span></label>`).join('')}</div>
    <div class="afbtns"><button type="button" class="prim" id="kvGo"></button></div>`,
    (ev,close)=>{if(ev.target.id==='kvAll'){const all=on.size<titles.length;sh.el.querySelectorAll('.kvl input').forEach(i=>{i.checked=all;all?on.add(+i.value):on.delete(+i.value)});upd();return}
      if(ev.target.id==='kvGo'&&on.size){ok=true;close();done([...on].sort((a,b)=>a-b))}},()=>{if(!ok)done(null)});
  const go=sh.el.querySelector('#kvGo'),all=sh.el.querySelector('#kvAll'),upd=()=>{go.disabled=!on.size;go.textContent=on.size?`Keep ${on.size} ${on.size===1?'volume':'volumes'}`:'Tick a volume';all.textContent=on.size===titles.length?'Clear all':'Select all'};
  sh.el.addEventListener('change',ev=>{const i=ev.target;if(!i||i.type!=='checkbox')return;i.checked?on.add(+i.value):on.delete(+i.value);upd()});upd();return sh}
// Gets the volumes in e.keep that aren't on this device yet, one at a time, then shows the list of volumes.
async function rdSerGet(e,ix,vols,from,row){const have=new Set((await mMetaAll().catch(()=>[])).filter(m=>m.drv===e.i&&m.vol).map(m=>m.vol)),todo=e.keep.filter(n=>!have.has(n)&&vols[n-1]);
  drvDl.set(e.i,{msg:'Downloading…'});
  try{for(const [k,n] of todo.entries()){const v=vols[n-1],pre=todo.length>1?`Volume ${k+1} of ${todo.length}: `:'';drvDlSay(e.i,pre+'Downloading…');
      const z=await drvVolZip(e,ix,v,(got,tot)=>drvDlSay(e.i,`${pre}${Math.min(99,Math.floor(got/tot*100))}% of ${mb(tot)}`));drvDlSay(e.i,pre+'Opening…');await rdVolSave(e,n-1,v,z)}
    drvDl.delete(e.i);drvDlRows(e.i).forEach(r=>r.querySelectorAll('.rdnote').forEach(n=>n.remove()));
    const show=async()=>rdVolSheet(e,(await mMetaAll()).filter(m=>m.drv===e.i&&m.vol));
    if(curPanel()===from&&!rd&&!mg&&!document.querySelector('.lscrim'))show();else dlReady(tagless(e.n.replace(RD_EXT,''))+' is downloaded.',show)}
  catch(x){drvDl.delete(e.i);const msg=x&&x.auth?'Your Google sign-in expired. Tap Read again to reconnect.':x&&x.name==='QuotaExceededError'?'This device is out of room. Remove a volume you finished and try again.':(x&&x.message)||'That file could not be downloaded.';
    const rows=drvDlRows(e.i);rows.forEach(r=>rdNote(r,msg));if(!rows.length||curPanel()!==from)banner(msg,true)}}
// Read on a series card, or a ZIP not opened yet: read its table of contents; a series asks which volumes, then gets them.
// Returns false when the file isn't a series (or Google won't send pieces), so the whole file downloads as before.
async function rdSerOpen(e,row,from,list){const vl=list.filter(m=>m.drv===e.i&&m.vol);
  if(vl.length&&!Array.isArray(e.keep)){e.keep=vl.map(m=>m.vol).sort((a,b)=>a-b);save()}
  if(Array.isArray(e.keep)){for(const m of vl)if(!e.keep.includes(m.vol))await mDel(m.id).catch(()=>{});
    const kept=vl.filter(m=>e.keep.includes(m.vol));if(kept.length&&e.keep.every(n=>kept.some(m=>m.vol===n))){rdVolSheet(e,kept);return true}}
  else if(vl.length){rdVolSheet(e,vl);return true}
  if(!tokenOk()){try{await requestToken(false)}catch(x){banner('Sign in with Google to download this from your Drive.',true);return true}}
  if(row)rdNote(row,'Reading the list of volumes…');let ix=null;
  try{ix=await drvZipIndex(e)}catch(x){if(x&&x.norange){if(row)row.querySelectorAll('.rdnote').forEach(n=>n.remove());return false}
    const msg=x&&x.auth?'Your Google sign-in expired. Tap Read again to reconnect.':(x&&x.message)||'That file could not be read.';if(row)rdNote(row,msg);else banner(msg,true);return true}
  if(row)row.querySelectorAll('.rdnote').forEach(n=>n.remove());if(!ix)return false;
  const z0={names:ix.ents.map(x=>x.n)},vols=mVols(z0,mNames(z0));
  if(!vols){if(ix.size>VOL_MAX){const msg=`${tagless(e.n)} is ${mb(ix.size)}, too big to open in the app. One CBZ per volume works.`;if(row)rdNote(row,msg);else banner(msg,true);return true}return false}
  const vt=vols.map(v=>v.base.slice(0,120));if(JSON.stringify(e.vt)!==JSON.stringify(vt)){e.vt=vt;save()}
  if(!Array.isArray(e.keep)||!e.keep.length){rdKeepSheet(tagless(e.n.replace(RD_EXT,'')),vt,[],keep=>{if(!keep)return;e.keep=keep;save();rdSerGet(e,ix,vols,curPanel(),row)});return true}
  rdSerGet(e,ix,vols,from,row);return true}
// Volumes in a series ZIP: folders of pages that each have their own .mokuro file, which is how mokuro lays out a series
// (第1巻/ with 第1巻.mokuro beside it, or the .mokuro inside the folder). A ZIP with fewer than two of those opens as one volume, as before,
// so a single volume with a folder per chapter isn't split.
function mVols(z,names){const dir=n=>n.includes('/')?n.slice(0,n.lastIndexOf('/')):'',by=new Map();for(const n of names){const d=dir(n);if(!by.has(d))by.set(d,[]);by.get(d).push(n)}
  if(by.size<2)return null;const mks=(z.names||[]).filter(n=>/\.mokuro$/i.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n));
  const vs=[...by.keys()].sort(mNat).map(d=>({d,names:by.get(d),base:d.split('/').pop(),mk:mks.find(m=>m.replace(/\.mokuro$/i,'')===d)||mks.find(m=>dir(m)===d)||null}));
  return vs.filter(v=>v.mk).length>=2?vs:null}
// A series ZIP's volumes, from its title card: pick one to read.
function rdVolSheet(e,l){l=l.slice().sort((a,b)=>a.vol-b.vol);const last=l.slice().sort((a,b)=>(b.opened||0)-(a.opened||0))[0];
  lsheet(`<h3>${esc(tagless(e.n.replace(RD_EXT,'')))}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">${l.length} volumes</p>
    <div class="lopt">${l.map(m=>`<button type="button" data-vo="${esc(m.id)}"${m===last&&(m.page||m.sec)?' class="prim"':''}>${esc(tagless(m.title||''))}<small>${m.page||m.sec?`Page ${(m.page||0)+1} of ${m.pages}`:`${m.pages} pages`}</small></button>`).join('')}</div>${Array.isArray(e.vt)&&e.vt.length>1?'<button type="button" class="textbtn" id="vsCh" style="color:var(--pur)">Change volumes</button>':''}`,
    async(ev,close)=>{if(ev.target.id==='vsCh'){close();rdKeepSheet(tagless(e.n.replace(RD_EXT,'')),e.vt,e.keep||l.map(m=>m.vol),async keep=>{if(!keep)return;e.keep=keep;save();
        for(const m of l)if(!keep.includes(m.vol))await mDel(m.id).catch(()=>{});refresh();rdOpen('d:'+e.i,null)});return}
      const b=ev.target.closest('[data-vo]');if(!b)return;close();const m=l.find(x=>x.id===b.dataset.vo);if(m){m.opened=Date.now();await mMetaPut(m).catch(()=>{})}mOpen(b.dataset.vo)})}
// A volume of a series ZIP (drv:<file>#2) goes through its Drive file, which opens the list of volumes.
const rdVolId=id=>{const v=/^m:drv:(.+)#\d+$/.exec(id);return v?'d:'+v[1]:id};
// A .mokuro file packed inside the CBZ or ZIP, next to the pages.
async function mkInZip(z){const n=(z.names||[]).find(n=>/\.mokuro$/i.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n));if(!n)return null;try{return JSON.parse(new TextDecoder().decode(await z.get(n)))}catch(e){return null}}

// A download's progress or problem shows under its title card at full width.
function rdNote(row,msg){let n=row.querySelector('.rdnote');if(!n){n=document.createElement('div');n.className='rdnote';n.setAttribute('role','status');row.appendChild(n)}n.textContent=msg}
// wait: from the results of a finished volume. The download ends with a note, and never opens the volume by itself.
async function rdOpen(id,btn,wait){id=rdVolId(id);const row=btn&&btn.closest('.lni,.rdrow'),k=id.slice(0,1),key=id.slice(2);
  if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    // Already downloading: show how far it is, and let it carry on.
    if(drvDl.has(e.i)){drvDlSay(e.i,drvDl.get(e.i).msg);if(!row)banner(drvDl.get(e.i).msg);return}
    // A series ZIP (or a manga ZIP not opened here yet): its volumes, picked and downloaded one by one. A file saved from a device opens as it did there.
    if(e.k==='m'&&!e.o&&(!loc||loc.vol)&&await rdSerOpen(e,row,wait?'-':curPanel(),list))return;
    // A .mokuro picked after the volume was downloaded: fetch it now so this copy gets its text.
    if(loc&&e.k==='m'&&e.mk&&!loc.mk&&tokenOk()){try{loc.mk=JSON.parse(await(await drvBlob(e.mk)).text())}catch(x){}}
    if(loc){loc.opened=Date.now();await(e.k==='b'?rMetaPut(loc):mMetaPut(loc)).catch(()=>{});e.k==='b'?rOpen(loc.id):mOpen(loc.id);return}
    // Already downloading: show how far it is, and let it carry on.
    if(drvDl.has(e.i)){drvDlSay(e.i,drvDl.get(e.i).msg);if(!row)banner(drvDl.get(e.i).msg);return}
    if(!tokenOk()){try{await requestToken(false)}catch(x){banner('Sign in with Google to download this from your Drive.',true);return}}
    const from=wait?'-':curPanel(),open=async lid=>{if(e.k==='m'&&/#\d+$/.test(lid)){rdVolSheet(e,(await mMetaAll()).filter(m=>m.drv===e.i&&m.vol));return}e.k==='b'?rOpen(lid):mOpen(lid)};drvDl.set(e.i,{msg:'Downloading…'});
    try{const lid=await drvFetch(e,row);drvDl.delete(e.i);drvDlRows(e.i).forEach(r=>r.querySelectorAll('.rdnote').forEach(n=>n.remove()));
      // Still where you tapped Read, with nothing else open: it opens. Moved on: a note says it's ready.
      if(curPanel()===from&&!rd&&!mg&&!document.querySelector('.lscrim'))open(lid);else dlReady(tagless(e.n.replace(RD_EXT,''))+' is downloaded.',()=>open(lid))}
    catch(x){drvDl.delete(e.i);const msg=x&&x.auth?'Your Google sign-in expired. Tap Read again to reconnect.':x&&x.name==='QuotaExceededError'?'This device is out of room. Remove a volume you finished and try again.':(x&&x.message)||'That file could not be downloaded.';
      const rows=drvDlRows(e.i);rows.forEach(r=>rdNote(r,msg));if(!rows.length||curPanel()!==from)banner(msg,true)}
    return}
  // An Aozora story or Wikipedia article goes through its own opener, which fetches it again if the saved copy doesn't open.
  if(k==='b'&&/^az:/.test(key)&&typeof azOpen==='function'&&imFind(key.slice(3))){azOpen(key.slice(3),btn);return}
  if(k==='b'&&/^wp:/.test(key)&&typeof wpOpen==='function'){wpOpen(key.slice(3));return}
  const list=await(k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),m=list.find(x=>x.id===key);if(m){m.opened=Date.now();await(k==='b'?rMetaPut(m):mMetaPut(m)).catch(()=>{})}k==='b'?rOpen(key):mOpen(key)}

// Google's file picker: open your manga or books folder and select the volumes. The app can only see files picked here.
// A file picked from a folder someone shared with you counts the same as your own. Folders can be opened but not picked,
// since picking a folder doesn't show the app what's in it.
// o.parent opens the picker in that folder.
async function drvPick(o={}){if(!tokenOk()){if(!everSigned())return drvSignAsk(()=>drvPick(o));try{await requestToken(false)}catch(e){signErr(e);return}}
  try{await loadPicker();const P=window.google.picker,lb=(v,l)=>{try{v.setLabel(l)}catch(e){}return v};
    const b=new P.PickerBuilder().enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP);
    // o.find: a search for one file by name, from a Read button in Grammar.
    if(o.find)b.addView(new P.DocsView(P.ViewId.DOCS).setQuery(o.find).setMode(P.DocsViewMode.LIST)).setTitle('Select '+o.find);
    else if(o.parent)b.addView(new P.DocsView(P.ViewId.DOCS).setParent(o.parent).setIncludeFolders(true).setSelectFolderEnabled(false).setMode(P.DocsViewMode.LIST)).setTitle('Open a folder and select volumes, plus their .mokuro files for manga text');
    else b.addView(lb(new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(false).setMode(P.DocsViewMode.LIST),'My Drive'))
      .addView(lb(new P.DocsView(P.ViewId.DOCS).setOwnedByMe(false).setIncludeFolders(true).setSelectFolderEnabled(false).setMode(P.DocsViewMode.LIST),'Shared with me'))
      .setTitle('Select volumes, plus their .mokuro files for manga text');
    b.setCallback(d=>{if(d[P.Response.ACTION]===P.Action.PICKED)drvPicked(d[P.Response.DOCUMENTS]||[],P,o)}).build().setVisible(true)}
  catch(e){banner(e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.",true)}}
// Picked volumes join the Drive list. Each gets its title card through readDraw: picked from a card's Add file, it joins that card.
// Only files are taken (CBZ, ZIP, EPUB, and .mokuro with its volume); folders and loose page images aren't, since Google only lets
// the app see the pages picked one by one.
function drvPicked(docs,P,o={}){const list=drvList();let add=0,skip=0,have=0;
        const mks=[],mine=[],fresh=[];
        for(const doc of docs){const id=doc[P.Document.ID],name=String(doc[P.Document.NAME]||''),size=+doc.sizeBytes||0,mt=String(doc[P.Document.MIME_TYPE]||'');
          if(/\.mokuro$/i.test(name)){mks.push({id,name});continue}
          if(mt==='application/vnd.google-apps.folder'||!RD_EXT.test(name)){skip++;continue}
          const old=list.find(x=>x.i===id);if(old){have++;mine.push(old);continue}
          const e={i:id,n:name.slice(0,120),z:size,k:/\.epub$/i.test(name)?'b':'m'};list.unshift(e);fresh.push(e);add++}
        // A .mokuro file picked with its volume goes with it, by name (vol 1.mokuro with vol 1.cbz), or by itself when one volume
        // and one .mokuro were picked. A copy already on this device gets it the next time it's opened.
        let mkOff=0;{const vols=fresh.concat(mine).filter(e=>e.k==='m'),bn=n=>lnowKey(String(n||'').replace(/\.(mokuro|cbz|zip)$/i,''));
          for(const f of mks){const k=bn(f.name),e=vols.find(e=>k&&bn(e.n)===k)||(mks.length===1&&vols.length===1?vols[0]:null);if(e)e.mk=f.id;else mkOff++}}
        // From a card's Add file: one volume joins that card.
        const one=fresh.concat(mine);if(o.title&&one.length===1&&st.bc.some(b=>b.t===o.title)){const e=one[0];e.t=o.title;if(noName(e.n))e.n=nmVol(o.title,nmNum(e.n)).slice(0,115)+e.n.match(RD_EXT)[0]}
        st.drv=list;save();refresh();if(o.then){o.then();return}
        banner([add?`Added ${add} ${add===1?'volume':'volumes'}.`:'',have?`${have} ${have===1?'was':'were'} already on Titles.`:'',skip?`Skipped ${skip} that ${skip===1?"isn't a CBZ, ZIP or EPUB file":"aren't CBZ, ZIP or EPUB files"}.`:'',mkOff?`Couldn't tell which volume ${mkOff===1?'a .mokuro file goes':mkOff+' .mokuro files go'} with. Pick each one together with its volume.`:''].filter(Boolean).join(' ')||'Nothing was added.',(!add&&!have)||(skip||mkOff?'stay':false))}
// Not signed in yet: say what signing in does, then go on to the picker.
function drvSignAsk(then,why='To open files from Google Drive, sign in with your Google account.'){lsheet(`<h3>Sign in with Google<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">${why} Your log is saved there too, so it's on all your devices.</p><div class="afbtns"><button type="button" class="prim" id="dsGo">Sign in with Google</button></div>`,
  async(e,close)=>{if(e.target.id!=='dsGo')return;close();try{await requestToken(true)}catch(x){signErr(x);return}$('welcome').hidden=true;sync();then()})}

// ----- The Add a file sheet, and the class library -----
// The file row at the bottom of + Add: Class library (when Jeff has set one), My Google Drive, This device. Each file gets a card in Now and opens in Tsumiage.
const rdFileRow=()=>`<div id="lfiles"><p class="mute small" style="margin:16px 0 0"><b>Or read a file</b> in Tsumiage</p><p class="lfmt" style="margin:2px 0 0">EPUB · CBZ · ZIP · mokuro</p><div class="afbtns afb3">${clGet()?'<button type="button" id="afLib">Class library</button>':''}<button type="button" id="afDrv">My Google Drive</button><button type="button" id="afDev">This device</button></div><p class="mute small" style="margin:4px 0 0">For manga text, pick each volume's .mokuro file with it.</p>${rDropOn()?'<p class="mute small" style="margin:4px 0 0">Or drag files and folders here.</p>':''}</div>`;
// Runs a file row button; true if it was one. The chooser opens in the same tap, which phones need.
function rdFileGo(t,close){if(!t||!/^af(Lib|Drv|Dev)$/.test(t.id))return false;close();if(t.id==='afDrv')drvPick();else if(t.id==='afDev')rDevPick();else{const c=clGet();if(c)drvPick({parent:c.id})}return true}
// Jeff picks the folder in Settings. Tsumiage's Worker keeps it, so every student's app gets it after they sign in.
const CL_KEY=STORE+'-clib';let clAt=0,clBusy=false,clErr=false;
// The folders new students open once in Class setup (classup.js), like the Genki readers. Kept and fetched with the class library.
const CF_KEY=STORE+'-cfold',CF_MAX=8,cfClean=a=>(Array.isArray(a)?a:[]).filter(x=>x&&/^[\w-]{10,120}$/.test(x.id)).slice(0,CF_MAX).map(x=>({id:x.id,name:String(x.name||'Folder').slice(0,120)}));
function cfGet(){try{return cfClean(JSON.parse(localStorage.getItem(CF_KEY)))}catch(e){return[]}}
function cfPut(a){try{const l=cfClean(a);l.length?localStorage.setItem(CF_KEY,JSON.stringify(l)):localStorage.removeItem(CF_KEY)}catch(e){}}
function clGet(){try{const o=JSON.parse(localStorage.getItem(CL_KEY));return o&&o.id?o:null}catch(e){return null}}
function clPut(o){try{if(o&&o.id)localStorage.setItem(CL_KEY,JSON.stringify({id:o.id,name:o.name||''}));else localStorage.removeItem(CL_KEY)}catch(e){}}
function clDraw(){clSetDraw()}
async function clLoad(force){let ok=false;try{ok=cloudOk()&&tokenOk()}catch(e){}if(clBusy||!ok||!navigator.onLine)return;if(!force&&Date.now()-clAt<10*60e3)return;clBusy=true;clAt=Date.now();
  try{const j=await cloud('/library');clPut(j.lib);cfPut(j.folders);clErr=false}catch(e){clErr=true;if(!(e&&e.auth))clAt=0}clBusy=false;clDraw();try{if(csUp)csUp.draw();csOfferDraw()}catch(e){}}
// Settings > Your class (Jeff only, with the class leaderboard).
function clSetDraw(){if(!$('clSetNote'))return;setVals();const c=clGet();$('clClear').hidden=!c;$('clPick').textContent=c?'Choose another folder':'Choose a folder';
  $('clSetNote').textContent=c?`Students see Class library under + Add, which opens ${c.name?'"'+c.name+'"':'your folder'}. Share the folder with each student in Google Drive too, since the app only opens what they can see.`
    :'Choose the Google Drive folder with books and manga for your students. They see it under + Add. Share the folder with each student in Google Drive too.';
  cfDraw()}
function cfDraw(){const l=cfGet(),u=$('cfList');u.hidden=!l.length;u.innerHTML=l.map(f=>`<li><input data-cfn="${esc(f.id)}" value="${esc(f.name)}" maxlength="60" aria-label="Name students see" style="flex:1;min-width:0"><button type="button" data-cfx="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">Remove</button></li>`).join('');$('cfPick').disabled=l.length>=CF_MAX}
function cfSay(t){$('cfSt').textContent=t||''}
async function cfSet(l){cfSay('Saving…');try{const j=await cloud('/library',{method:'POST',body:JSON.stringify({folders:cfClean(l)})});if(!Array.isArray(j.folders))throw new Error('old');cfPut(j.folders);cfSay('Saved')}
  catch(e){cfSay(e&&e.auth?'Your Google sign-in expired. Try again.':"Couldn't save it. Check your connection and try again.")}cfDraw()}
$('cfList').onclick=e=>{const b=e.target.closest('[data-cfx]');if(b)cfSet(cfGet().filter(f=>f.id!==b.dataset.cfx))};
// The name students see can be changed. The folder in Google Drive keeps its own.
$('cfList').onchange=e=>{const i=e.target.closest('[data-cfn]'),n=i&&i.value.trim();if(!i)return;if(n)cfSet(cfGet().map(f=>f.id===i.dataset.cfn?{id:f.id,name:n}:f));else cfDraw()};
$('cfPick').onclick=()=>folderPick('Choose folders for class setup',true,cfSay,l=>cfSet([...cfGet(),...l.filter(f=>!cfGet().some(x=>x.id===f.id))]));
function clSay(t){$('clSt').textContent=t||''}
async function clSet(o){clSay('Saving…');try{const j=await cloud('/library',{method:'POST',body:JSON.stringify(o||{})});clPut(j.lib);clAt=Date.now();clSay(j.lib?'Saved. Students see it the next time they open Titles.':'Removed.')}
  catch(e){clSay(e&&e.auth?'Your Google sign-in expired. Try again.':"Couldn't save it. Check your connection and try again.")}clDraw()}
// Google's own folder chooser, for one folder or several.
async function folderPick(title,many,say,then){if(!tokenOk()){try{await requestToken(false)}catch(e){signErr(e);return}}
  try{await loadPicker();const P=window.google.picker,b=new P.PickerBuilder().addView(new P.DocsView(P.ViewId.FOLDERS).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST)).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle(title);
    if(many)b.enableFeature(P.Feature.MULTISELECT_ENABLED);
    b.setCallback(d=>{if(d[P.Response.ACTION]!==P.Action.PICKED)return;const l=(d[P.Response.DOCUMENTS]||[]).map(f=>({id:f[P.Document.ID],name:String(f[P.Document.NAME]||'').slice(0,120)}));if(l.length)then(l)}).build().setVisible(true)}
  catch(e){say("Google's file picker didn't open. Check your connection and try again.")}}
$('clPick').onclick=()=>folderPick('Choose the class library folder',false,clSay,l=>clSet(l[0]));
$('clClear').onclick=()=>{if(confirm('Remove the class library? Students stop seeing the row on Titles. The folder stays in your Google Drive.'))clSet(null)};


