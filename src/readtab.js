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
async function readDraw(){if($('p-library').hidden||lnAsking)return;clLoad(false);
  const [ml,bl]=await Promise.all([mMetaAll().catch(()=>[]),rMetaAll().catch(()=>[]),cvReady()]),dl=drvList();
  // Two draws can start together (opening Titles, then a save): if the other one is already asking, this one waits for the answer.
  if(lnAsking)return;
  // Drive folders of loose pages aren't offered anymore (Google only lets the app see pages picked one by one), so old ones go.
  if(dl.some(e=>e.g)){st.drv=dl.filter(e=>!e.g);save();return refresh()}
  const all=bl.map(m=>({m,k:'b'})).concat(ml.map(m=>({m,k:'m'}))),titles=st.bc.concat(st.finished.map(f=>({t:f[2],y:f[1]}))),taken=new Set();
  for(const x of titles){const f=lnFile(x,all,dl);if(f)taken.add(f.e?'d:'+f.e.i:f.k+':'+f.m.id)}
  const loose=[];
  for(const e of dl){const loc=all.find(({m})=>m.drv===e.i);if(taken.has('d:'+e.i)||loc&&taken.has(loc.k+':'+loc.m.id))continue;loose.push({id:'d:'+e.i,e,k:e.k,n:tagless(e.n.replace(RD_EXT,''))})}
  for(const h of all){const m=h.m;if(m.drv||/^(az|wp):/.test(m.id)||m.link==='-'||taken.has(h.k+':'+m.id)||m.fp&&dl.some(e=>e.f===m.fp))continue;loose.push({id:h.k+':'+m.id,m,k:h.k,n:tagless(m.title||m.name||'')})}
  rdCovs(bl);let ch=false;
  for(const it of loose){if(!it.n)continue;
    const kind=it.k==='b'?'book':'manga',same=st.bc.filter(x=>KIND(x.y)===kind&&!lnFile(x,all,dl)&&rdCould(x,it)),exact=st.bc.find(x=>lnowKey(x.t)===lnowKey(it.n));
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
    <div class="lopt">${cand.map((x,j)=>`<button type="button" data-ak="${j}">${esc(x.t)}<small>${esc(tyl(x.y))}</small></button>`).join('')}<button type="button" data-ak="new">Its own card<small>Adds ${esc(it.n)} to Now</small></button></div>`,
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
  if(r.status===404||r.status===403)throw new Error("Google Drive won't share that with the app anymore. Pick it again with the Google Drive button.");if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');return r}
const drvBlob=async id=>(await drvApi('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true')).blob();
// Download a Drive file with progress shown on its row, then save it like a file added by hand.
// Downloads in progress, by Drive file id. A download keeps going when you leave Titles; its card shows how far it is whenever
// it's drawn again, and another tap on Read doesn't start the file over.
const drvDl=new Map();
function drvDlRows(id){return[...document.querySelectorAll('[data-rd="d:'+id+'"]')].map(b=>b.closest('.lni,.rdrow')).filter(Boolean)}
function drvDlSay(id,msg){const d=drvDl.get(id);if(d)d.msg=msg;drvDlRows(id).forEach(r=>rdNote(r,msg))}
function drvDlDraw(){for(const [id,d] of drvDl)drvDlSay(id,d.msg)}
// A download that finishes after you moved on says so in a note with Read, instead of opening the reader over what you're doing.
function dlReady(msg,go){let el=$('dlBar');if(!el){el=document.createElement('div');el.id='dlBar';el.className='undobar';el.setAttribute('role','status');document.body.append(el)}
  el.innerHTML='<span></span><button type="button" data-go>Read</button>';el.querySelector('span').textContent=msg;noteX(el,()=>{el.hidden=true;clearTimeout(el._t)});
  el.querySelector('[data-go]').onclick=()=>{el.hidden=true;clearTimeout(el._t);go()};el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},30000)}
const curPanel=()=>{const p=document.querySelector('.panel:not([hidden])');return p?p.id:''};
async function drvFetch(e,row){const say=t=>drvDlSay(e.i,t);
  say('Downloading…');const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(e.i)+'?alt=media',{headers:{Authorization:'Bearer '+tok.t}});
  if(r.status===401){tok=null;throw{auth:true}}if(r.status===404||r.status===403)throw new Error("Google Drive won't share that file with the app anymore. Pick it again with the Google Drive button.");
  if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');
  const tot=+r.headers.get('content-length')||e.z||0;let buf;
  if(r.body&&r.body.getReader){const rd_=r.body.getReader(),parts=[];let n=0,lastT=0;for(;;){const {done,value}=await rd_.read();if(done)break;parts.push(value);n+=value.length;
      if(Date.now()-lastT>300){lastT=Date.now();say(tot?`Downloading ${Math.min(99,Math.floor(n/tot*100))}% of ${mb(tot)}`:`Downloading ${mb(n)}`)}}
    const u=new Uint8Array(n);let o=0;for(const p of parts){u.set(p,o);o+=p.length}buf=u.buffer}
  else buf=await r.arrayBuffer();
  say('Opening…');const id='drv:'+e.i;
  if(e.k==='b'){const bk=await rEpub(buf);const m={id,name:e.n,title:bk.title||e.n.replace(RD_EXT,''),pos:0,total:0,sec:0,ch:0,drv:e.i,opened:Date.now()};await rCovFill(m,bk);await rFilePut({id,buf});await rMetaPut(m)}
  else{const z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that file.');
    // A whole series in one ZIP: each volume is saved on its own, with its own text, and its reading time counts toward the series card.
    // The ZIP itself isn't kept, so it takes no extra room.
    const vols=mVols(z,names);if(vols){
      for(const [j,v] of vols.entries()){say(`Getting volume ${j+1} of ${vols.length} ready…`);let vk=null;try{vk=JSON.parse(new TextDecoder().decode(await z.get(v.mk)))}catch(x){}
        const pages=[];for(const n of v.names){const d=await z.get(n);pages.push({name:n.split('/').pop(),arrayBuffer:async()=>d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)})}
        const vid=id+'#'+(j+1),t=String((vk&&vk.volume)||v.base).slice(0,120),m={id:vid,name:e.n,title:t,page:0,pages:v.names.length,sec:0,ch:0,ocr:{},drv:e.i,vol:j+1,opened:Date.now()-j,...(e.t?{link:e.t}:{}),cov:await rdCover(z,v.names[0])||''};
        if(vk)m.mk=vk;await mFilePut({id:vid,buf:await(await mZip(pages)).arrayBuffer()});await mMetaPut(m)}
      return id+'#1'}
    let mk=null;if(e.mk){say('Getting the .mokuro file…');try{mk=JSON.parse(await(await drvBlob(e.mk)).text())}catch(x){}}if(!mk)mk=await mkInZip(z);
    const m={id,name:e.n,title:(mk&&(mk.volume||mk.title))||e.n.replace(RD_EXT,''),page:0,pages:names.length,sec:0,ch:0,ocr:{},drv:e.i,opened:Date.now(),cov:await rdCover(z,names[0])||''};if(mk)m.mk=mk;await mFilePut({id,buf});await mMetaPut(m)}
  return id}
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
    <div class="lopt">${l.map(m=>`<button type="button" data-vo="${esc(m.id)}"${m===last&&(m.page||m.sec)?' class="prim"':''}>${esc(tagless(m.title||''))}<small>${m.page||m.sec?`Page ${(m.page||0)+1} of ${m.pages}`:`${m.pages} pages`}${m.mk?' · has text':''}</small></button>`).join('')}</div>`,
    async(ev,close)=>{const b=ev.target.closest('[data-vo]');if(!b)return;close();const m=l.find(x=>x.id===b.dataset.vo);if(m){m.opened=Date.now();await mMetaPut(m).catch(()=>{})}mOpen(b.dataset.vo)})}
// A volume of a series ZIP (drv:<file>#2) goes through its Drive file, which opens the list of volumes.
const rdVolId=id=>{const v=/^m:drv:(.+)#\d+$/.exec(id);return v?'d:'+v[1]:id};
// A .mokuro file packed inside the CBZ or ZIP, next to the pages.
async function mkInZip(z){const n=(z.names||[]).find(n=>/\.mokuro$/i.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n));if(!n)return null;try{return JSON.parse(new TextDecoder().decode(await z.get(n)))}catch(e){return null}}

// A download's progress or problem shows under its title card at full width.
function rdNote(row,msg){let n=row.querySelector('.rdnote');if(!n){n=document.createElement('div');n.className='rdnote';n.setAttribute('role','status');row.appendChild(n)}n.textContent=msg}
async function rdOpen(id,btn){id=rdVolId(id);const row=btn&&btn.closest('.lni,.rdrow'),k=id.slice(0,1),key=id.slice(2);
  if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    {const vl=list.filter(m=>m.drv===e.i&&m.vol);if(vl.length){rdVolSheet(e,vl);return}}
    // A .mokuro picked after the volume was downloaded: fetch it now so this copy gets its text.
    if(loc&&e.k==='m'&&e.mk&&!loc.mk&&tokenOk()){try{loc.mk=JSON.parse(await(await drvBlob(e.mk)).text())}catch(x){}}
    if(loc){loc.opened=Date.now();await(e.k==='b'?rMetaPut(loc):mMetaPut(loc)).catch(()=>{});e.k==='b'?rOpen(loc.id):mOpen(loc.id);return}
    // Already downloading: show how far it is, and let it carry on.
    if(drvDl.has(e.i)){drvDlSay(e.i,drvDl.get(e.i).msg);if(!row)banner(drvDl.get(e.i).msg);return}
    if(!tokenOk()){try{await requestToken(false)}catch(x){banner('Sign in with Google to download this from your Drive.',true);return}}
    const from=curPanel(),open=async lid=>{if(e.k==='m'&&/#\d+$/.test(lid)){rdVolSheet(e,(await mMetaAll()).filter(m=>m.drv===e.i&&m.vol));return}e.k==='b'?rOpen(lid):mOpen(lid)};drvDl.set(e.i,{msg:'Downloading…'});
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

// Takes a file off its title: a Drive volume leaves the list on every device (the file stays in Drive), and the copy on this device is deleted.
async function rdDrop(id){id=rdVolId(id);const k=id.slice(0,1),key=id.slice(2);
  if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    for(const m of list.filter(m=>m.drv===e.i&&m.vol))await mDel(m.id).catch(()=>{});
    if(loc)await(e.k==='b'?rDel(loc.id):mDel(loc.id)).catch(()=>{});st.drv=drvList().filter(x=>x.i!==key);save();return}
  await(k==='b'?rDel(key):mDel(key)).catch(()=>{})}

// Google's file picker: open your manga or books folder and select the volumes. The app can only see files picked here.
// A file picked from a folder someone shared with you counts the same as your own. Folders can be opened but not picked,
// since picking a folder doesn't show the app what's in it.
// o.parent opens the picker in that folder.
async function drvPick(o={}){if(!tokenOk()){if(!everSigned())return drvSignAsk(()=>drvPick(o));try{await requestToken(false)}catch(e){signErr(e);return}}
  try{await loadPicker();const P=window.google.picker,lb=(v,l)=>{try{v.setLabel(l)}catch(e){}return v};
    const b=new P.PickerBuilder().enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP);
    if(o.parent)b.addView(new P.DocsView(P.ViewId.DOCS).setParent(o.parent).setIncludeFolders(true).setSelectFolderEnabled(false).setMode(P.DocsViewMode.LIST)).setTitle('Open a folder and select volumes, plus their .mokuro files for manga text');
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
        const one=fresh.concat(mine);if(o.title&&one.length===1&&st.bc.some(b=>b.t===o.title))one[0].t=o.title;
        st.drv=list;save();refresh();
        banner([add?`Added ${add} ${add===1?'volume':'volumes'}.`:'',have?`${have} ${have===1?'was':'were'} already on Titles.`:'',skip?`Skipped ${skip} that ${skip===1?"isn't a CBZ, ZIP or EPUB file":"aren't CBZ, ZIP or EPUB files"}.`:'',mkOff?`Couldn't tell which volume ${mkOff===1?'a .mokuro file goes':mkOff+' .mokuro files go'} with. Pick each one together with its volume.`:''].filter(Boolean).join(' ')||'Nothing was added.',!add&&!have)}
// Not signed in yet: say what signing in does, then go on to the picker.
function drvSignAsk(then){lsheet(`<h3>Sign in with Google<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">To open files from Google Drive, sign in with your Google account. Your log is saved there too, so it's on all your devices.</p><div class="afbtns"><button type="button" class="prim" id="dsGo">Sign in with Google</button></div>`,
  async(e,close)=>{if(e.target.id!=='dsGo')return;close();try{await requestToken(true)}catch(x){signErr(x);return}$('welcome').hidden=true;sync();then()})}

// ----- The Add a file sheet, and the class library -----
// + Add > Read a file opens this sheet. It's the one place to add a file.
const rdAddSheet=()=>lsheet(`<h3>Add a file<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">It gets a card in Now and opens in Tsumiage.</p><p class="lfmt" style="margin:2px 0 0">EPUB · CBZ · ZIP · mokuro</p>${clGet()?'<button type="button" class="rdlib" id="afLib"><span><b>Class library</b><small>Books and manga from Jeff</small></span></button>':''}<div class="afbtns"><button type="button" id="afDrv">My Google Drive</button><button type="button" id="afDev">This device</button></div><p class="mute small" style="margin:8px 0 0">Files from ${clGet()?'the Class library and ':''}Google Drive show on all your devices. Files from this device stay on it. For manga text, pick each volume's .mokuro file with it.</p>`,
  (e,close)=>{const t=e.target.closest('button');if(!t)return;if(t.id==='afDrv'){close();drvPick()}else if(t.id==='afDev'){close();rDevPick()}else if(t.id==='afLib'){close();const c=clGet();if(c)drvPick({parent:c.id})}});
// Jeff picks the folder in Settings. Tsumiage's Worker keeps it, so every student's app gets it after they sign in.
const CL_KEY=STORE+'-clib';let clAt=0,clBusy=false;
function clGet(){try{const o=JSON.parse(localStorage.getItem(CL_KEY));return o&&o.id?o:null}catch(e){return null}}
function clPut(o){try{if(o&&o.id)localStorage.setItem(CL_KEY,JSON.stringify({id:o.id,name:o.name||''}));else localStorage.removeItem(CL_KEY)}catch(e){}}
function clDraw(){clSetDraw()}
async function clLoad(force){let ok=false;try{ok=cloudOk()&&tokenOk()}catch(e){}if(clBusy||!ok||!navigator.onLine)return;if(!force&&Date.now()-clAt<10*60e3)return;clBusy=true;clAt=Date.now();
  try{const j=await cloud('/library');clPut(j.lib)}catch(e){if(!(e&&e.auth))clAt=0}clBusy=false;clDraw()}
// Settings > Class library (Jeff only, in the same section as the class leaderboard).
function clSetDraw(){if(!$('clSetNote'))return;const c=clGet();$('clClear').hidden=!c;$('clPick').textContent=c?'Choose another folder':'Choose a folder';
  $('clSetNote').textContent=c?`Students see Class library under + Add > Read a file, which opens ${c.name?'"'+c.name+'"':'your folder'}. Share the folder with each student in Google Drive too, since the app only opens what they can see.`
    :'Choose the Google Drive folder with books and manga for your students. They see it under + Add > Read a file. Share the folder with each student in Google Drive too.'}
function clSay(t){$('clSt').textContent=t||''}
async function clSet(o){clSay('Saving…');try{const j=await cloud('/library',{method:'POST',body:JSON.stringify(o||{})});clPut(j.lib);clAt=Date.now();clSay(j.lib?'Saved. Students see it the next time they open Titles.':'Removed.')}
  catch(e){clSay(e&&e.auth?'Your Google sign-in expired. Try again.':"Couldn't save it. Check your connection and try again.")}clDraw()}
$('clPick').onclick=async()=>{if(!tokenOk()){try{await requestToken(false)}catch(e){signErr(e);return}}
  try{await loadPicker();const P=window.google.picker;
    new P.PickerBuilder().addView(new P.DocsView(P.ViewId.FOLDERS).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST)).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Choose the class library folder')
      .setCallback(d=>{if(d[P.Response.ACTION]!==P.Action.PICKED)return;const f=(d[P.Response.DOCUMENTS]||[])[0];if(f)clSet({id:f[P.Document.ID],name:String(f[P.Document.NAME]||'').slice(0,120)})}).build().setVisible(true)}
  catch(e){clSay("Google's file picker didn't open. Check your connection and try again.")}};
$('clClear').onclick=()=>{if(confirm('Remove the class library? Students stop seeing the row on Titles. The folder stays in your Google Drive.'))clSet(null)};


