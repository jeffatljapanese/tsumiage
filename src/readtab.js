// ---------- Titles tab, Your files: uploaded books and manga, plus volumes picked from Google Drive ----------
// Drive volumes are listed in st.drv ({i: Drive file id, n: name, z: size, k: 'm' or 'b', f: fingerprint, p: pages, g: 1 when i is a folder of page images}),
// which syncs through the sheet, so every device sees the list. The files stay in Drive; a device downloads a volume
// the first time it's opened there and keeps it. Reading places sync by fingerprint (st.pos), so a Drive copy and a
// copy added by hand on another device share one place.
const RD_EXT=/\.(cbz|zip|epub)$/i;
function rdSeries(t){let s=String(t||'').replace(/\.(cbz|zip|epub)$/i,'').replace(/[_]+/g,' ').replace(/\s*[\[【(（][^\]】)）]*[\]】)）]\s*/g,' ').trim();
  s=s.replace(/[\s\-–:：]*(?:vol(?:ume)?\.?|v\.?|第|#)?\s*\d+(?:\.\d+)?\s*(?:巻|話)?\s*$/i,'').trim();return s||String(t||'')}
const rdNum=t=>{const m=String(t||'').replace(/\.(cbz|zip|epub)$/i,'').match(/(\d+(?:\.\d+)?)\D*$/);return m?+m[1]:0};
function drvList(){return Array.isArray(st.drv)?st.drv:(st.drv=[])}
// Called by the readers once a file's fingerprint is known, so the Drive entry carries it to other devices.
function drvNote(m,pages){if(!m||!m.drv)return;const e=drvList().find(x=>x.i===m.drv);if(!e)return;let ch=false;
  if(m.fp&&e.f!==m.fp){e.f=m.fp;ch=true}if(pages&&e.p!==pages){e.p=pages;ch=true}if(ch)save()}
async function rdCover(z,name){try{const d=await z.get(name);if(!d)return null;const bm=await createImageBitmap(new Blob([d]));const w=150,h=Math.round(bm.height*w/bm.width),c=document.createElement('canvas');
  c.width=w;c.height=Math.min(h,240);c.getContext('2d').drawImage(bm,0,0,w,h);bm.close&&bm.close();return c.toDataURL('image/jpeg',.7)}catch(e){return null}}
const mb=n=>n?(n/1048576>=100?Math.round(n/1048576):(n/1048576).toFixed(1))+' MB':'';

async function readDraw(){const box=$('rdList');if(!box||$('p-library').hidden)return;clDraw();clLoad(false);
  const [ml,bl]=await Promise.all([mMetaAll().catch(()=>[]),rMetaAll().catch(()=>[]),cvReady()]),pos=st.pos||{},drv=drvList();
  const items=[];const used=new Set();
  for(const e of drv){const L_=e.k==='b'?bl:ml,loc=L_.find(m=>m.drv===e.i)||(e.f&&L_.find(m=>!m.drv&&m.fp===e.f));if(loc)used.add(loc.id);items.push({e,m:loc,k:e.k,title:loc?tagless(loc.title||loc.name):tagless(e.n.replace(RD_EXT,''))})}
  for(const m of ml)if(!used.has(m.id))items.push({m,k:'m',title:tagless(m.title||m.name)});
  for(const m of bl)if(!used.has(m.id))items.push({m,k:'b',title:tagless(m.title||m.name)});
  $('rdFold').hidden=!items.length;$('rdHint').hidden=!!items.length;$('rdSum').textContent=items.length+(items.length===1?' file':' files');
  const groups=new Map();for(const it of items){const s=rdSeries(it.title),g=groups.get(s)||[];g.push(it);groups.set(s,g)}
  const order=[...groups.entries()].map(([s,g])=>[s,g.sort((a,b)=>rdNum(a.title)-rdNum(b.title)||mColl.compare(a.title,b.title)),Math.max(...g.map(it=>Math.max((it.m&&it.m.opened)||0,(it.m&&it.m.pt)||0,((pos[(it.m&&it.m.fp)||(it.e&&it.e.f)]||{}).t)||0)))]).sort((a,b)=>b[2]-a[2]||mColl.compare(a[0],b[0]));
  // A series with one volume shows its title once, on the row.
  box.innerHTML=order.map(([s,g])=>`<section class="card rdser">${g.length>1?`<h3>${esc(s)} <span class="mute small">${g.length} volumes</span></h3>`:''}${g.map(rdRow).join('')}</section>`).join('');
  rdCovs(bl)}
// Books saved before covers were kept get theirs here, one at a time, then the list redraws.
let rdCovRun=false;
async function rdCovs(bl){if(rdCovRun)return;const todo=bl.filter(m=>m.cov==null);if(!todo.length)return;rdCovRun=true;let any=false;
  try{for(const m0 of todo){try{const f=await rFileGet(m0.id);if(!f)continue;const bk=await rEpub(f.buf),c=await rEpubCover(bk).catch(()=>null);
      const m=(await rMetaAll()).find(x=>x.id===m0.id);if(!m||m.cov!=null)continue;m.cov=c||'';await rMetaPut(m);if(c)any=true}catch(e){}}}
  finally{rdCovRun=false}if(any)readDraw()}
function rdRow(it){const {e,m,k}=it,fp=(m&&m.fp)||(e&&e.f),P=fp&&(st.pos||{})[fp];
  let pct=0,where='';
  if(k==='m'){const pages=(m&&m.pages)||(e&&e.p)||0;let pg=m?(m.page||0):0;if(P&&(!m||(+P.t||0)>(m.pt||0)))pg=P.p;if(pages){pct=Math.min(100,Math.round((pg+1)/pages*100));where=`Page ${pg+1} of ${pages}`}}
  else{const tot=(m&&m.total)||0;let p=m?(m.pos||0):0;if(P&&(!m||(+P.t||0)>(m.pt||0)))p=P.p;if(tot){pct=Math.min(100,Math.floor(p/tot*100));where=pct+'% read'}}
  const here=!!m,src=e?(here?'In Drive, on this device':`In Drive, downloads when you open it${e.z?' ('+mb(e.z)+')':''}`):(m&&m.src?m.src+', on this device':'Added on this device');
  const id=e?'d:'+e.i:(k+':'+m.id),cov=m&&m.cov?`<img src="${m.cov}" alt="">`:`<span>${esc((it.title||'?').trim().slice(0,1))}</span>`;
  const started=!!(P||(m&&(m.page||m.pos)));
  return `<div class="rdrow" data-rdi="${esc(id)}"><div class="rdcov">${cov}</div><div class="rdb"><b>${esc(it.title)}</b>${m?cvFor(k,m):''}<div class="mute small" data-rdst>${[started?where:'',src].filter(Boolean).join(' · ')}</div>${started&&pct?`<div class="lbar"><i style="width:${pct}%"></i></div>`:''}</div>
    <span class="rdbtn"><button type="button" class="out" data-rdo="${esc(id)}">Read</button><button type="button" class="x" data-rdx="${esc(id)}" aria-label="${e&&here?'Remove the copy on this device':e?'Remove from this list':'Remove from this device'}">×</button></span></div>`}

// Drive API helpers. The app only has drive.file access, so a folder lists the pages picked in it (or all of them, when Google grants the folder).
async function drvApi(u){const r=await fetch(u,{headers:{Authorization:'Bearer '+tok.t}});if(r.status===401){tok=null;throw{auth:true}}
  if(r.status===404||r.status===403)throw new Error("Google Drive won't share that with the app anymore. Pick it again with the Google Drive button.");if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');return r}
async function drvKids(id){let out=[],pt='';do{const j=await(await drvApi('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent(`'${id}' in parents and trashed=false`)+'&fields=nextPageToken,files(id,name,mimeType,size)&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true'+(pt?'&pageToken='+encodeURIComponent(pt):''))).json();out=out.concat(j.files||[]);pt=j.nextPageToken}while(pt);return out}
const drvBlob=async id=>(await drvApi('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true')).blob();
// A folder of page images: download every page (four at a time), pack them into a CBZ like pages added by hand, and use a .mokuro file in the folder if there is one.
async function drvFolder(e,say){const kids=await drvKids(e.i),ims=kids.filter(f=>MIMG.test(f.name)).sort((a,b)=>mNat(a.name,b.name)),mkf=kids.find(f=>/\.mokuro$/i.test(f.name));
  // With drive.file, picking a folder doesn't show the app its pages. Picking the pages themselves does (rdNote offers that).
  if(!ims.length)throw Object.assign(new Error('Google only shows Tsumiage the pages you pick in this folder.'),{np:1});
  const files=new Array(ims.length);let next=0,done=0;
  const work=async()=>{while(next<ims.length){const i=next++;files[i]=new File([await drvBlob(ims[i].id)],ims[i].name);done++;say(`Downloading page ${done} of ${ims.length}`)}};
  say(`Downloading page 1 of ${ims.length}`);await Promise.all([work(),work(),work(),work()]);
  let mk=null;const mkid=(mkf&&mkf.id)||e.mk;if(mkid){try{mk=JSON.parse(await(await drvBlob(mkid)).text())}catch(x){}}
  say('Packing pages…');return{buf:await(await mZip(files)).arrayBuffer(),mk}}
// Download a Drive file with progress shown on its row, then save it like a file added by hand.
async function drvFetch(e,row){const st_=row&&row.querySelector('[data-rdst]');const say=t=>{if(st_)st_.textContent=t};
  if(e.g){const {buf,mk}=await drvFolder(e,say);say('Opening…');const id='drv:'+e.i,z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that folder.');
    const m={id,name:e.n,title:(mk&&(mk.volume||mk.title))||e.n,page:0,pages:names.length,sec:0,ch:0,ocr:{},drv:e.i,opened:Date.now(),cov:await rdCover(z,names[0])||''};if(mk)m.mk=mk;await mFilePut({id,buf});await mMetaPut(m);return}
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
    let mk=null;if(e.mk){say('Getting the .mokuro file…');try{mk=JSON.parse(await(await drvBlob(e.mk)).text())}catch(x){}}if(!mk)mk=await mkInZip(z);
    const m={id,name:e.n,title:(mk&&(mk.volume||mk.title))||e.n.replace(RD_EXT,''),page:0,pages:names.length,sec:0,ch:0,ocr:{},drv:e.i,opened:Date.now(),cov:await rdCover(z,names[0])||''};if(mk)m.mk=mk;await mFilePut({id,buf});await mMetaPut(m)}
  return id}
// A .mokuro file packed inside the CBZ or ZIP, next to the pages.
async function mkInZip(z){const n=(z.names||[]).find(n=>/\.mokuro$/i.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n));if(!n)return null;try{return JSON.parse(new TextDecoder().decode(await z.get(n)))}catch(e){return null}}

// A problem with a Drive volume shows under its row at full width. A folder whose pages the app can't see gets a button that opens it in Google's picker.
function rdNote(row,msg,folder){let n=row.querySelector('.rdnote');if(!n){n=document.createElement('div');n.className='rdnote';n.setAttribute('role','status');row.appendChild(n)}
  n.innerHTML=esc(msg)+(folder?`<button type="button" class="out" data-rdpg>Pick the pages</button><small>On a computer, click the first page, then Shift-click the last.</small>`:'');
  const b=n.querySelector('[data-rdpg]');if(b)b.onclick=ev=>{ev.stopPropagation();drvPick({parent:folder,pages:1})}}
async function rdOpen(id,btn){const row=btn&&btn.closest('.rdrow'),k=id.slice(0,1),key=id.slice(2);
  if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    // A .mokuro picked after the volume was downloaded: fetch it now so this copy gets its text.
    if(loc&&e.k==='m'&&e.mk&&!loc.mk&&tokenOk()){try{loc.mk=JSON.parse(await(await drvBlob(e.mk)).text())}catch(x){}}
    if(loc){loc.opened=Date.now();await(e.k==='b'?rMetaPut(loc):mMetaPut(loc)).catch(()=>{});e.k==='b'?rOpen(loc.id):mOpen(loc.id);return}
    if(!tokenOk()){try{await requestToken(false)}catch(x){banner('Sign in with Google to download this from your Drive.',true);return}}
    btn&&(btn.disabled=true);try{const lid=await drvFetch(e,row);e.k==='b'?rOpen(lid):mOpen(lid)}
    catch(x){const msg=x&&x.auth?'Your Google sign-in expired. Tap Read again to reconnect.':x&&x.name==='QuotaExceededError'?'This device is out of room. Remove a volume you finished and try again.':(x&&x.message)||'That file could not be downloaded.';
      const s=row&&row.querySelector('[data-rdst]');if(s)s.textContent='';if(row)rdNote(row,msg,x&&x.np?e.i:'');else banner(msg,true)}
    finally{btn&&(btn.disabled=false)}return}
  // An Aozora story or Wikipedia article goes through its own opener, which fetches it again if the saved copy doesn't open.
  if(k==='b'&&/^az:/.test(key)&&typeof azOpen==='function'&&imFind(key.slice(3))){azOpen(key.slice(3),btn);return}
  if(k==='b'&&/^wp:/.test(key)&&typeof wpOpen==='function'){wpOpen(key.slice(3));return}
  const list=await(k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),m=list.find(x=>x.id===key);if(m){m.opened=Date.now();await(k==='b'?rMetaPut(m):mMetaPut(m)).catch(()=>{})}k==='b'?rOpen(key):mOpen(key)}

async function rdRemove(id){const k=id.slice(0,1),key=id.slice(2);
  if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    if(loc){if(!confirm('Remove the copy on this device? It stays in your Google Drive and on your list, and your place is kept.'))return;await(e.k==='b'?rDel(loc.id):mDel(loc.id))}
    else{if(!confirm('Remove this from your files on all your devices? The file stays in your Google Drive.'))return;st.drv=drvList().filter(x=>x.i!==key);save()}}
  else{if(!confirm('Remove this from this device? Your logged time stays.'))return;await(k==='b'?rDel(key):mDel(key))}
  readDraw()}

// Google's file picker: open your manga or books folder and select the volumes. The app can only see files picked here.
// A file picked from a folder someone shared with you counts the same as your own. Picking a folder doesn't show the app what's in it,
// except for a folder of page images whose pages you also pick, so the class library opens Jeff's folder with folder picking off.
// o.parent opens the picker in that folder.
async function drvPick(o={}){if(!tokenOk()){if(!everSigned())return drvSignAsk(()=>drvPick(o));try{await requestToken(false)}catch(e){signErr(e);return}}
  try{await loadPicker();const P=window.google.picker,lb=(v,l)=>{try{v.setLabel(l)}catch(e){}return v};
    const b=new P.PickerBuilder().enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP);
    if(o.pages)b.addView(new P.DocsView(P.ViewId.DOCS).setParent(o.parent).setIncludeFolders(false).setMode(P.DocsViewMode.GRID)).setTitle('Select every page, and the .mokuro file if there is one');
    else if(o.parent)b.addView(new P.DocsView(P.ViewId.DOCS).setParent(o.parent).setIncludeFolders(true).setSelectFolderEnabled(false).setMode(P.DocsViewMode.LIST)).setTitle('Open a folder and select volumes, plus their .mokuro files for manga text');
    else b.addView(lb(new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST),'My Drive'))
      .addView(lb(new P.DocsView(P.ViewId.DOCS).setOwnedByMe(false).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST),'Shared with me'))
      .setTitle('Select volumes or a folder, plus their .mokuro files for manga text');
    b.setCallback(d=>{if(d[P.Response.ACTION]===P.Action.PICKED)drvPicked(d[P.Response.DOCUMENTS]||[],P)}).build().setVisible(true)}
  catch(e){banner(e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.",true)}}
function drvPicked(docs,P){const list=drvList();let add=0,skip=0,have=0,pgs=0;
        const grp=new Map(),named=[],mks=[],mine=[];
        for(const doc of docs){const id=doc[P.Document.ID],name=String(doc[P.Document.NAME]||''),size=+doc.sizeBytes||0,mt=String(doc[P.Document.MIME_TYPE]||''),par=String(doc[P.Document.PARENT_ID]||'');
          if(mt==='application/vnd.google-apps.folder'){if(list.some(x=>x.i===id)){have++;mine.push(list.find(x=>x.i===id));continue}list.unshift({i:id,n:name.slice(0,120),z:0,k:'m',g:1});add++;continue}
          if(MIMG.test(name)||/^image\//.test(mt)){if(!par){skip++;continue}const g=grp.get(par)||{z:0,ns:[]};g.z+=size;g.ns.push(name);grp.set(par,g);continue}
          if(/\.mokuro$/i.test(name)){mks.push({id,name});continue}
          if(!RD_EXT.test(name)){skip++;continue}if(list.some(x=>x.i===id)){have++;mine.push(list.find(x=>x.i===id));continue}
          list.unshift({i:id,n:name.slice(0,120),z:size,k:/\.epub$/i.test(name)?'b':'m'});add++}
        // Page images picked together become one volume: the folder they're in.
        for(const [par,g] of grp){const old=list.find(x=>x.i===par);if(old){old.z=Math.max(old.z||0,g.z);pgs+=g.ns.length;mine.push(old);continue}
          const pre=g.ns.sort(mColl.compare).reduce((a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,i)}).replace(/[\s_\-.0-9]*$/,'');
          const e={i:par,n:pre.length>1?pre:'Pages from Google Drive',z:g.z,k:'m',g:1};list.unshift(e);named.push(e);add++}
        // A .mokuro file picked with its volume goes with it, by name (vol 1.mokuro with vol 1.cbz, or with the folder of pages),
        // or by itself when one volume and one .mokuro were picked. A copy already on this device gets it the next time it's downloaded.
        let mkOff=0;{const vols=list.slice(0,add).concat(mine).filter(e=>e.k==='m'),bn=n=>lnowKey(String(n||'').replace(/\.(mokuro|cbz|zip)$/i,''));
          for(const f of mks){const k=bn(f.name),e=vols.find(e=>k&&bn(e.n)===k)||(mks.length===1&&vols.length===1?vols[0]:null);
            if(e){e.mk=f.id;if(e.g&&e.n==='Pages from Google Drive')e.n=f.name.replace(/\.mokuro$/i,'').slice(0,120)}else mkOff++}}
        // Each new book or series gets a title in Now, so it opens from its card on Titles.
        list.slice(0,add).forEach(e=>{const t=rdSeries(tagless(e.n.replace(RD_EXT,''))),k=lnowKey(t),hit=x=>{const q=lnowKey(x);return q.length>2&&(q===k||q.includes(k)||k.includes(q))};if(k.length<3||st.bc.some(b=>hit(b.t))||st.finished.some(f=>hit(f[2])))return;st.bc.unshift({t,y:e.k==='b'?'Novel':'Manga',v:0,r:0})});
        st.drv=list;save();refresh();readDraw();
        // The folder's own name, when Google lets the app see it.
        named.forEach(async e=>{try{const j=await(await drvApi('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(e.i)+'?fields=name&supportsAllDrives=true')).json();if(j.name){e.n=String(j.name).slice(0,120);save();readDraw()}}catch(x){}});
        if(pgs)document.querySelectorAll('.rdnote').forEach(n=>n.remove());
        banner([add?`Added ${add} ${add===1?'volume':'volumes'}.`:'',pgs?`Picked ${pgs} ${pgs===1?'page':'pages'}. Tap Read to open them.`:'',have?`${have} ${have===1?'was':'were'} already on your list.`:'',skip?`Skipped ${skip} that ${skip===1?"isn't":"aren't"} CBZ, ZIP, EPUB or page images.`:'',mkOff?`Couldn't tell which volume ${mkOff===1?'a .mokuro file goes':mkOff+' .mokuro files go'} with. Pick each one together with its volume.`:''].filter(Boolean).join(' ')||'Nothing was added.',!add&&!have&&!pgs)}
// Not signed in yet: say what signing in does, then go on to the picker.
function drvSignAsk(then){lsheet(`<h3>Sign in with Google<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">To open files from Google Drive, sign in with your Google account. Your log is saved there too, so it's on all your devices.</p><div class="afbtns"><button type="button" class="prim" id="dsGo">Sign in with Google</button></div>`,
  async(e,close)=>{if(e.target.id!=='dsGo')return;close();try{await requestToken(true)}catch(x){signErr(x);return}$('welcome').hidden=true;sync();then()})}

// ----- Your files on Titles: the Add a file sheet, and the class library -----
// + Add > Read a file opens this sheet. It's the one place to add a file.
const rdAddSheet=()=>lsheet(`<h3>Add a file<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">It gets a card in Now and opens in Tsumiage.</p><p class="lfmt" style="margin:2px 0 0">EPUB · CBZ · ZIP · mokuro</p><div class="afbtns"><button type="button" id="afDrv">Google Drive</button><button type="button" id="afDev">This device</button></div>${clGet()?'<button type="button" class="rdlib" id="afLib"><span><b>Class library</b><small>Books and manga from Jeff</small></span></button>':''}<p class="mute small" style="margin:8px 0 0">Files from Google Drive show on all your devices. Files from this device stay on it. For manga text, pick each volume's .mokuro file with it.</p>`,
  (e,close)=>{const t=e.target.closest('button');if(!t)return;if(t.id==='afDrv'){close();drvPick()}else if(t.id==='afDev'){close();rHome()}else if(t.id==='afLib'){close();const c=clGet();if(c)drvPick({parent:c.id})}});
// Jeff picks the folder in Settings. Tsumiage's Worker keeps it, so every student's app gets it after they sign in.
const CL_KEY=STORE+'-clib';let clAt=0,clBusy=false;
function clGet(){try{const o=JSON.parse(localStorage.getItem(CL_KEY));return o&&o.id?o:null}catch(e){return null}}
function clPut(o){try{if(o&&o.id)localStorage.setItem(CL_KEY,JSON.stringify({id:o.id,name:o.name||''}));else localStorage.removeItem(CL_KEY)}catch(e){}}
function clDraw(){const c=clGet(),r=$('rdLib');if(!r)return;r.hidden=!c;if(c)$('rdLibSub').textContent=c.name?c.name+' · books and manga from Jeff':'Books and manga from Jeff';clSetDraw()}
async function clLoad(force){let ok=false;try{ok=cloudOk()&&tokenOk()}catch(e){}if(clBusy||!ok||!navigator.onLine)return;if(!force&&Date.now()-clAt<10*60e3)return;clBusy=true;clAt=Date.now();
  try{const j=await cloud('/library');clPut(j.lib)}catch(e){if(!(e&&e.auth))clAt=0}clBusy=false;clDraw()}
$('rdLib').onclick=()=>{const c=clGet();if(c)drvPick({parent:c.id})};
// Settings > Class library (Jeff only, in the same section as the class leaderboard).
function clSetDraw(){if(!$('clSetNote'))return;const c=clGet();$('clClear').hidden=!c;$('clPick').textContent=c?'Choose another folder':'Choose a folder';
  $('clSetNote').textContent=c?`Students see a Class library row on Titles that opens ${c.name?'"'+c.name+'"':'your folder'}. Share the folder with each student in Google Drive too, since the app only opens what they can see.`
    :'Choose the Google Drive folder with books and manga for your students. They get a Class library row on Titles that opens it. Share the folder with each student in Google Drive too.'}
function clSay(t){$('clSt').textContent=t||''}
async function clSet(o){clSay('Saving…');try{const j=await cloud('/library',{method:'POST',body:JSON.stringify(o||{})});clPut(j.lib);clAt=Date.now();clSay(j.lib?'Saved. Students see it the next time they open Titles.':'Removed.')}
  catch(e){clSay(e&&e.auth?'Your Google sign-in expired. Try again.':"Couldn't save it. Check your connection and try again.")}clDraw()}
$('clPick').onclick=async()=>{if(!tokenOk()){try{await requestToken(false)}catch(e){signErr(e);return}}
  try{await loadPicker();const P=window.google.picker;
    new P.PickerBuilder().addView(new P.DocsView(P.ViewId.FOLDERS).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST)).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Choose the class library folder')
      .setCallback(d=>{if(d[P.Response.ACTION]!==P.Action.PICKED)return;const f=(d[P.Response.DOCUMENTS]||[])[0];if(f)clSet({id:f[P.Document.ID],name:String(f[P.Document.NAME]||'').slice(0,120)})}).build().setVisible(true)}
  catch(e){clSay("Google's file picker didn't open. Check your connection and try again.")}};
$('clClear').onclick=()=>{if(confirm('Remove the class library? Students stop seeing the row on Titles. The folder stays in your Google Drive.'))clSet(null)};

$('rdList')&&($('rdList').onclick=e=>{const o=e.target.closest('[data-rdo]'),x=e.target.closest('[data-rdx]');if(o)rdOpen(o.dataset.rdo,o);if(x)rdRemove(x.dataset.rdx)});
