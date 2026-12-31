// ---------- Remove, in a title's ⋯ menu ----------
// With a file here or a copy that Save to my Drive made, it asks. The same for Remove it on a finished title (tileSheet in library.js). From this device deletes only what's in this browser. Everywhere takes the title and
// its files off every device, and moves the app's own copy to the trash in the student's Google Drive, where Google keeps it for 30 days. A file they picked from
// Drive themselves, or one from the class folders, is only taken off the list: the app never trashes a file it didn't put there (e.o, and the app's own mark on the file).
// Everything can be undone for ten seconds, so files aren't deleted and nothing goes to the trash until then. What's still to do is kept in RMK, so it's done the next time the
// app is open, online and signed in. [{t: title, at, f: [[k, file id]], d: [Drive ids]}]
// st.rmd: {title: when}, synced. Another device that has files on a removed title deletes them, or they would bring the title back.
const RMK=STORE+'-rmq',RMW=10500;let rmT=0,rmOn=false,rmN=0;
const rmQ=()=>{try{const q=JSON.parse(ls.get(RMK));return Array.isArray(q)?q:[]}catch(e){return[]}},rmPut=q=>q.length?ls.set(RMK,JSON.stringify(q)):ls.del(RMK);
// Everything on a title: l, its files in this browser ({m,k}), and d, its entries in the Drive list. A file that another title uses too is left out.
// x: a title in Now or stopped, or, from Finished, {t: what to call it, fs: its entries}. A finished title's file counts as another title's when that one would
// be tied to it anyway (readDraw), and Aozora stories stay, since they aren't files the student added.
const rmAz=o=>/^(az|wp|tdk):/.test(o.m.id);
async function rmFiles(x){const F=x.fs,xs=F?F.map(finX):[x],ser=[],oth=F?st.bc.concat(st.finished.filter(f=>!F.includes(f)).map(finX)):st.bc.filter(b=>b!==x),all=[...(await rMetaAll().catch(()=>[])).map(m=>({m,k:'b'})),...(await mMetaAll().catch(()=>[])).map(m=>({m,k:'m'}))].sort((p,q)=>(q.m.opened||0)-(p.m.opened||0)),dl=drvList(),L=new Set(),E=new Set(),of=o=>all.find(a=>a.m===o.m);
  // The last of a finished series's volumes: the series's own file goes with them.
  if(F)for(const t of new Set([...all.map(o=>o.m.link),...dl.map(e=>e.t)])){const v=t&&!st.bc.some(b=>b.t===t)&&!xs.some(x=>x.t===t)?fnVols(t):[];if(v.length&&v.every(f=>F.includes(f)))ser.push(t)}
  ser.forEach(t=>xs.push({t,y:F[0][1]}));
  for(const x of xs){if(/^(manga|book)$/.test(KIND(x.y))){const f=lnFile(x,all,dl);if(f)lnTwins(x,f,all,dl).forEach(o=>o.e?E.add(o.e):L.add(of(o)))}
    all.forEach(o=>{if(o.m.link===x.t)L.add(o)});dl.forEach(e=>{if(e.t===x.t)E.add(e)})}for(const o of L){const e=sdHas(o.m);if(e)E.add(e)}for(const o of all)if(o.m.drv&&[...E].some(e=>e.i===o.m.drv))L.add(o);
  const has=t=>oth.some(b=>b.t===t),mine=t=>!t||!F&&t===x.t||!has(t);for(const o of [...L])if(!mine(o.m.link))L.delete(o);
  if(F){const c=new Set(oth.filter(b=>/^(manga|book)$/.test(KIND(b.y))).map(b=>lnFile(b,all,dl)).filter(Boolean).map(h=>h.e||h.m));for(const o of [...L])if(c.has(o.m)||rmAz(o))L.delete(o);for(const e of [...E])if(c.has(e)||e.t&&has(e.t))E.delete(e)}
  // The same file on another title: its Drive copy stays, for that title.
  const to=new Map();for(const e of [...E]){const o=all.find(o=>!L.has(o)&&o.m.link&&has(o.m.link)&&sdHas(o.m)===e),y=!o&&oth.find(b=>/^(manga|book)$/.test(KIND(b.y))&&(g=>g&&(g.e===e||g.m&&sdHas(g.m)===e))(lnFile(b,all,dl)));if(o||y){to.set(e,[o?o.m.link:y.t,o]);E.delete(e)}}
  return{l:[...L],d:[...E],to,ser,az:F?all.filter(rmAz).map(o=>o.m.link).filter(Boolean):[]}}
const finEq=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2],finX=f=>({t:f[2],y:f[1]});
async function rmAsk(x,cur){const F=x.fs,many=F&&F.length>1;let g=await rmFiles(x);if(await Promise.race([sdGone(g.l).catch(()=>false),new Promise(r=>setTimeout(r,2500))]))g=await rmFiles(cur()||x);
  const sv=g.d.filter(e=>e.o),pk=g.d.length-sv.length,n=new Set([...g.d,...g.l.map(o=>sdHas(o.m)||o)]).size,inD=g.l.filter(o=>sdHas(o.m)).length,s=n>1;
  if(!g.l.length&&!sv.length)return cur()&&rmAll(x,g);
  lsheet(`<h3>Remove ${esc(x.t)}?<button class="x" data-close aria-label="Close">×</button></h3>
   <div class="lopt">${g.l.length?`<button data-r="here">From this device<small>${inD===g.l.length?`Frees up space here. The ${s?'copies':'copy'} in your Google Drive ${s?'stay':'stays'}, and ${F?`${many?'the titles stay':'the title stays'} under Finished`:`Read gets ${s?'them':'it'} back`}.`
     :`${F?`The ${many?'titles stay':'title stays'} under Finished`:'The title and its time stay'}. ${inD?`Some of ${many?'their':'its'} files aren't`:s?`${many?'Their':'Its'} files aren't`:`The file isn't`} in your Google Drive, so you'd add ${s?'them':'it'} again to ${F?'reread':'keep reading'}.`}</small></button>`:''}
   <button data-r="all" class="lred">Everywhere<small>Takes the ${many?'titles and their':'title and its'} ${s?n+' files':'file'} off all your devices. ${many?'Their':'Its'} time stays in your totals.${sv.length?` The ${sv.length>1?sv.length+' copies':'copy'} saved to your Google Drive ${sv.length>1?'go':'goes'} to the trash there for 30 days.`:''}${pk?` The ${pk>1?'files':'file'} you picked from Google Drive ${pk>1?'stay':'stays'} there.`:''}</small></button></div>`,
  (e,close)=>{const b=e.target.closest('[data-r]');if(!b)return;close();const y=cur();if(!y){refresh();return banner(`${x.t} isn't on your list anymore.`)}
    if(b.dataset.r==='all')return rmFiles(y).then(g=>cur()&&rmAll(y,g));
    (async()=>{for(const o of g.l){sdStop([lnId(o)]);await(o.k==='b'?rDel(o.m.id):mDel(o.m.id)).catch(()=>{})}refresh();banner(`Removed ${s?'the files':'the file'} of ${y.t} from this device.`)})()})}
// Until the ten seconds are over, the files here only lose their title (link '-'), so Titles doesn't show them.
async function rmAll(x,g){const F=x.fs,i=F?0:st.bc.indexOf(x);if(i<0)return;const at=Date.now(),dl=drvList(),ds=g.d.map(e=>[dl.indexOf(e),e]),was=g.l.map(o=>[o,o.m.link]),relink=[...g.to].map(([e,[t,o]])=>[e.i,e.t,t,o]),q=rmQ(),tr=g.d.filter(e=>e.o).flatMap(e=>[e.i,e.mk]).filter(Boolean);
  q.push({t:x.t,at,f:g.l.map(o=>[o.k,o.m.id]),d:tr});rmPut(q);sdStop(g.l.map(lnId));
  const put=()=>Promise.all(g.l.map(o=>(o.k==='b'?rMetaPut(o.m):mMetaPut(o.m)).catch(()=>{})));g.l.forEach(o=>{o.m.link='-'});await put();
  if(F)st.finished=st.finished.filter(f=>!F.some(z=>z===f||finEq(z,f)));else{const n=st.bc.indexOf(x);if(n>=0)st.bc.splice(n,1)}rmN++;st.drv=drvList().filter(e=>!g.d.some(z=>z.i===e.i));for(const [id,,t,o] of relink){const e=drvList().find(e=>e.i===id);if(e)e.t=t;if(o&&o.m.drv!==id){o.m.drv=id;await sdMeta(o.k,o.m.id,m=>{m.drv=id}).catch(()=>{})}}
  // A finished title that's also in Now, or on the shelf twice, still has its file. So does an Aozora story.
  const T=F?[...new Set([...F.map(f=>f[2]),...g.ser])].filter(t=>!st.bc.some(b=>b.t===t)&&!st.finished.some(f=>f[2]===t)&&!g.az.includes(t)):[x.t],R=Object.assign({},st.rmd);T.forEach(t=>{R[t]=at});Object.keys(R).sort((a,b)=>R[b]-R[a]).slice(100).forEach(k=>delete R[k]);st.rmd=R;const op=(st.opn||{})[x.t];if(op&&!F){st.opn=Object.assign({},st.opn);delete st.opn[x.t]}refresh();
  undoBar(`Removed ${x.t}${F?' from Finished':''}.${tr.length&&!(navigator.onLine&&live())?" Its Drive copy goes to the trash once you're online and signed in.":''}`,()=>{rmPut(rmQ().filter(j=>j.at!==at));if(st.rmd)T.forEach(t=>delete st.rmd[t]);if(F){st.finished.push(...F.filter(z=>!st.finished.some(f=>finEq(z,f))));st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)}else if(!st.bc.some(b=>b.t===x.t))st.bc.splice(Math.min(i,st.bc.length),0,x);if(op&&!F)nlSet(x.t,op);
    for(const [j,e] of ds)if(!drvList().some(z=>z.i===e.i))drvList().splice(j<0?0:j,0,e);for(const [id,t] of relink){const e=drvList().find(e=>e.i===id);if(e){if(t)e.t=t;else delete e.t}}
    was.forEach(([o,l])=>{if(l===undefined)delete o.m.link;else o.m.link=l});put().then(refresh)});
  rmSoon(RMW)}
const rmSoon=ms=>{clearTimeout(rmT);rmT=setTimeout(rmRun,ms)};
// Deletes the files here and sends the Drive copies to the trash, for everything whose ten seconds are over. One tab at a time.
async function rmRun(){if(rmOn||!rmQ().length)return;rmOn=true;let wait=0;const upd=(at,o)=>rmPut(rmQ().map(j=>j.at===at?Object.assign({},j,o):j).filter(j=>j.f.length||j.d.length));
  const go=async()=>{for(const j of rmQ()){const left=j.at+RMW-Date.now();if(left>0){wait=Math.max(wait,left);continue}
    for(const [k,id] of j.f){const m=(await(k==='b'?rMetaAll():mMetaAll()).catch(()=>[])).find(m=>m.id===id);if(m&&m.link==='-')await(k==='b'?rDel(id):mDel(id)).catch(()=>{})}upd(j.at,{f:[]});
    if(!j.d.length)continue;if(!everSigned()||!navigator.onLine||!live()){wait=wait||60e3;continue}
    for(const id of j.d){try{const f=await api(DRV+id+'?fields=trashed,appProperties');
        // On the list again since (picked anew, or saved again), or not a file the app put there: it stays.
        if(f&&!f.trashed&&(f.appProperties||{}).tsumiageFile&&!drvList().some(e=>e.i===id||e.mk===id))await api(DRV+id,{method:'PATCH',body:JSON.stringify({trashed:true})})}
      catch(x){if(!/^404|not ?found/i.test(String(x&&x.message||x))){wait=60e3;break}}
      upd(j.at,{d:(rmQ().find(z=>z.at===j.at)||{d:[]}).d.filter(z=>z!==id)})}}};
  try{await(navigator.locks?navigator.locks.request('tsumiage-remove',go):go())}catch(e){console.warn('remove',e);wait=60e3}rmOn=false;if(wait)rmSoon(wait)}
// Files in this browser whose title was removed on another device. all: every file here ({m,k}). A little later than the tap, in case it's undone.
// Not a file opened after that, and not one that's open now. Returns the files that stay.
function rmSweep(all){const Q=new Set(rmQ().flatMap(j=>j.f.map(f=>f.join(':')))),R=st.rmd;if(Q.size)all=all.filter(({m,k})=>m.link!=='-'||!Q.has(k+':'+m.id));if(!R)return all;const now=Date.now(),off=all.filter(({m})=>m.link&&m.link!=='-'&&Object.prototype.hasOwnProperty.call(R,m.link)&&(m.opened||0)<R[m.link]&&!st.bc.some(b=>b.t===m.link)&&!sdHas(m)&&!(mg&&mg.meta.id===m.id)&&!(rd&&rd.meta.id===m.id));
  if(!off.length)return all;const go=off.filter(({m})=>now-R[m.link]>30e3);go.forEach(({m,k})=>{sdStop([lnId({m,k})]);(k==='b'?rDel(m.id):mDel(m.id)).catch(()=>{})});if(go.length<off.length)setTimeout(()=>{if(!$('p-library').hidden)refresh()},31e3);return all.filter(o=>!off.includes(o))}
addEventListener('online',()=>rmSoon(2000));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')rmSoon(2000)});rmSoon(5000);
