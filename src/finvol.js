// ---------- Finishing a volume or a book in the readers ----------
// Save on the last page: a small celebration, and it's logged. One volume or one book moves to Finished with today's date. A volume of a
// series adds one to the series, which stays in Reading until its last volume. Save in the last few pages asks first, since many
// volumes end with ads or credits. The reading time is saved the same as always, and each has its own Undo.
// What has been finished is kept as {key: date}, so nothing counts twice. It syncs entry by entry (DEV in sync.js), so two devices agree.
// A series volume's key is the series and the volume's number: the same volume counts once whichever file or device it's read from.
// Anything else goes by the file's fingerprint, as reading places do.
const FNK=STORE+'-vfin',FN_KEEP=1000,FN_NOTES=[[523.25,0],[659.25,.13],[783.99,.26],[1046.5,.39]];
const fnAll=()=>{try{return JSON.parse(localStorage.getItem(FNK)||'{}')||{}}catch(e){return{}}};
function fnPut(o){const ks=Object.keys(o);if(ks.length>FN_KEEP)ks.sort((a,b)=>o[a]<o[b]?-1:1).slice(0,ks.length-FN_KEEP).forEach(k=>delete o[k]);try{localStorage.setItem(FNK,JSON.stringify(o))}catch(e){}}
// A name without its brackets, so Berserk v04 (2004) (Digital) still reads as volume 4. A number alone in brackets, like (3), is a volume number.
const fnName=t=>tagless(String(t||'')).replace(RD_EXT,'').normalize('NFKC').replace(/\s*[\[【(]([^\]】)]*)[\]】)]\s*/g,(m,x)=>/^\s*\d{1,3}\s*$/.test(x)?' '+x.trim()+' ':' ').trim();
const fnNumOf=t=>{const m=fnName(t).match(/(\d+(?:\.\d+)?)\D*$/);return m&&+m[1]>0&&+m[1]<500?+m[1]:null};
// The volume number a file holds, or null. In a series ZIP it's the number in the volume's name, or its place in the ZIP when the names don't give each its own.
function fnNum(m){if(!m.vol)return isVolT(fnName(m.title))?fnNumOf(m.title):null;
  const e=drvList().find(e=>e.i===m.drv),vt=(e&&Array.isArray(e.vt)&&e.vt)||[],ns=vt.map(fnNumOf);
  if(!vt.length)return fnNumOf(m.title)||m.vol;return ns.includes(null)||new Set(ns).size<ns.length?m.vol:ns[m.vol-1]||m.vol}
// What finishing this file does to its title: 'ser' one more volume, 'one' the title itself is finished, 'keep' the title stays as it is
// (a volume of a series that's tracked by chapters, pages or time, so there are no volumes to add to).
function fnKind(x,m){const n=fnNum(m),xv=isVolT(fnName(x.t));
  if(xv)return n==null||n===fnNumOf(x.t)?'one':'keep';
  if(uOf(x)==='vols')return x.v>1||x.r>0||n!=null?'ser':'one';
  return n!=null?'keep':'one'}
const fnSer=t=>fpHash(String(t))+'#',fnFile=m=>'f#'+(m.fp||m.id);
const fnKey=(x,m,kind)=>kind==='ser'?fnSer(x.t)+(fnNum(m)??fnFile(m)):fnFile(m);
// Counted before? For a series, volumes added by hand (+1 volume) are taken to be the lowest numbers not on record,
// so with 3 volumes added by hand, volume 4 is new and volume 2 isn't.
function fnHad(x,m,kind){const all=fnAll();if(kind==='ser')fnTrim(x,all);if(all[fnKey(x,m,kind)])return true;
  if(kind==='one')return st.finished.some(f=>f[1]===x.y&&lnowKey(f[2])===lnowKey(x.t));if(kind!=='ser')return false;
  const p=fnSer(x.t),nums=new Set(Object.keys(all).filter(k=>k.startsWith(p)).map(k=>k.slice(p.length))),n=fnNum(m);if(n==null)return false;
  for(let left=(x.r||0)-nums.size,i=1;left>0;i++)if(!nums.has(String(i))){if(i===n)return true;left--}return false}
// The count was lowered by hand (or the title was added again from zero): volumes on record past the count aren't counted anymore.
function fnTrim(x,all){const p=fnSer(x.t),ks=Object.keys(all).filter(k=>k.startsWith(p));if(ks.length<=(x.r||0))return;
  ks.sort((a,b)=>(parseFloat(a.slice(p.length))||1e9)-(parseFloat(b.slice(p.length))||1e9)).slice(x.r||0).forEach(k=>delete all[k])}
// The last few pages: 5% of a volume, from 2 to 10 pages. In a book, 5% of its characters, up to about 10 printed pages.
const fnZone=n=>Math.min(10,Math.max(2,Math.ceil(n*.05)),Math.floor(n/4)),fnZoneCh=n=>Math.min(6000,Math.max(n*.05,Math.min(600,n*.2)));
// Where a reader is as it closes. at: 'end' on the last page, 'near' in the last few, or ''. arr: this sitting read its way there,
// and didn't just open there. pg: the place, so Not yet and Undo aren't asked about again until you move. where: the place in words.
function fnManga(){const n=mg.names.length,z=fnZone(n),i=mSpread().slice(-1)[0]||0,p=mg.meta.page||0;
  return{at:n<2?'':i>=n-1?'end':i>=n-1-z?'near':'',arr:p-(mg.p0||0)>z||mg.viewed.size>=n/2,pg:p,where:`page ${i+1} of ${n}`}}
function fnBook(){const sc=$('rScr'),T=rd.meta.total||0,none={at:''};if(!sc||!rd.leaves.length||!T||!sc.clientHeight)return none;
  const v=rd.pref.v,max=v?sc.scrollWidth-sc.clientWidth:sc.scrollHeight-sc.clientHeight,z=fnZoneCh(T),R=sc.getBoundingClientRect();let e=0;
  // e: how many characters come before the far edge of the page. A paragraph that runs past the edge counts from its start.
  for(let k=rd.leaves.length-1;k>=0;k--){const el=rd.leaves[k],b=el.getBoundingClientRect();if(v?b.right<=R.left:b.top>=R.bottom)continue;e=+el.dataset.c+((v?b.left>=R.left-2:b.bottom<=R.bottom+2)?rCount(el):0);break}
  return{at:Math.abs(rOff())>=max-8||e>=T?'end':T-e<=z?'near':'',arr:rd.pos-(rd.p0||0)>z||rd.chs>=T/2,pg:rd.pos,where:`${Math.min(99,Math.floor(e/T*100))}%`}}
// Called by both readers once they've closed. w: from fnManga or fnBook. o: {m minutes saved, to the title they went to, d the day, k 'm' or 'b'}.
function fnClose(m,w,o){const x=o.to?st.bc.find(b=>b.t===o.to&&!b.st):null,note=()=>savedNote({m:o.m,cat:2,to:o.to,from:o.to?'':o.k==='m'?m.title||m.name||'':tagless(m.title||m.name||''),undo:()=>ssBack(o.d,2,o.m,o.to)});
  if(!w.at||/^wp:/.test(m.id||''))return note();
  const kind=x?fnKind(x,m):'',had=x?fnHad(x,m,kind):!!fnAll()[fnFile(m)];if(!w.arr&&(had||m.fno===w.pg))return note();
  if(w.at==='end')return fnGo(m,w,o,x,kind,had);
  if(had||m.fno===w.pg||kind!=='one'&&kind!=='ser')return note();
  let yes=false;lsheet(`<h3>Finished this ${o.k==='m'?'volume':'book'}?<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0"><span lang="ja">${esc(tagless(m.title||m.name))}</span><br>You stopped at ${w.where}.</p>
    <div class="lopt"><button type="button" class="prim" data-fn="1">Yes, I finished it</button><button type="button" data-fn="0">Not yet</button></div>`,
    (e,close)=>{const b=e.target.closest('[data-fn]');if(!b)return;yes=b.dataset.fn==='1';close()},
    ()=>{const y=yes&&st.bc.find(b=>b.t===o.to&&!b.st);if(y)fnGo(m,w,o,y,fnKind(y,m),fnHad(y,m,fnKind(y,m)));else{fnNo(m,w,o);note()}})}
const fnNo=(m,w,o)=>{m.fno=w.pg;(o.k==='m'?mMetaPut(m):rMetaPut(m)).catch(()=>{})};
// Logs it and celebrates.
function fnGo(m,w,o,x,kind,had){const name=tagless(m.title||m.name||'').replace(RD_EXT,''),all=fnAll(),key0=x?fnKey(x,m,kind):fnFile(m),was=all[key0];let line='',mv=null,add=0,old=null,at=-1;
  if(kind==='ser'&&!had){fnTrim(x,all);x.r=(x.r||0)+1;add=1}
  all[key0]=was||key(today());fnPut(all);
  if(kind==='ser'){if(add&&x.v&&x.r>=x.v){at=st.bc.indexOf(x);mv=libMove(at);line=`That was the last volume. ${x.t} is on your shelf.`}
    else line=(had?'You finished it before, so it isn\'t counted again. ':'')+`${x.t}: ${x.r}${x.v?` of ${x.v} volumes`:x.r===1?' volume so far':' volumes so far'}.`}
  else if(kind==='one'){at=st.bc.indexOf(x);
    // Read again: it's on the shelf already, so it goes back there and its time joins the time it had.
    old=had&&st.finished.find(f=>f[1]===x.y&&lnowKey(f[2])===lnowKey(x.t));
    if(old){st.bc.splice(at,1);if(x.min)(old[3]=old[3]||{}).min=(old[3].min||0)+x.min;line="You finished it before, so it isn't counted again. It's back on your shelf."}
    else{mv=libMove(at);line="It's on your shelf."}}
  if(x)refresh();
  // Undo puts the title, its count and its finish date back. It looks titles up by name, since a sync can swap in the sheet's copy.
  const undo=()=>{const a=fnAll();if(!was)delete a[key0];fnPut(a);
    if(add){const y=mv?x:st.bc.find(b=>b.t===x.t);if(y)y.r=Math.max(0,(y.r||0)-1)}
    if(mv){let i=st.finished.indexOf(mv);if(i<0)i=st.finished.findIndex(f=>f[2]===mv[2]&&f[1]===mv[1]&&f[0]===mv[0]);if(i>=0)st.finished.splice(i,1)}
    if(old&&x.min)old[3].min=Math.max(0,(old[3].min||0)-x.min);
    if((mv||old)&&!st.bc.some(b=>b.t===x.t))st.bc.splice(Math.min(at,st.bc.length),0,x);fnNo(m,w,o);if(x)refresh()};
  // The time just saved, taken back off. When the title has left Reading, it comes off the title there too.
  const back=()=>{const f=(mv||old)&&!st.bc.some(b=>b.t===x.t)&&(mv||old);if(f&&f[3]&&f[3].min){f[3].min=Math.max(0,f[3].min-o.m);x.min=Math.max(0,(x.min||0)-o.m)}ssBack(o.d,2,o.m,o.to)};
  fnNote(name,line,o,undo,back,!!x)}
// The note: what was finished on top, the reading time under it, each with its own Undo. It stays 10 seconds, or until it's closed.
function fnNote(name,line,o,undo,back,can){document.querySelectorAll('.svnote').forEach(e=>e.remove());const t=o.m>=60?hm(o.m)+' hr':o.m+' min',el=document.createElement('div');el.className='svnote fnnote';el.setAttribute('role','status');
  el.innerHTML=`<div class="fnr"><span><b>Finished <span lang="ja">${esc(name)}</span></b>${line?`<small>${esc(line)}</small>`:''}</span>${can?'<button type="button" aria-label="Undo finishing it">Undo</button>':''}</div>
    <div class="fnr fn2"><span>${o.m>0?`Saved ${t} of Reading${o.to?' to '+esc(o.to):''}.`:'Less than a minute, so no time was added.'}</span>${o.m>0?'<button type="button" aria-label="Undo the reading time">Undo</button>':''}</div>`;
  let a,b;const stop=()=>{clearTimeout(a);clearTimeout(b)},fade=ms=>{stop();a=setTimeout(()=>el.classList.add('out'),ms);b=setTimeout(()=>el.remove(),ms+700)};
  el.querySelectorAll('.fnr').forEach((r,i)=>{const u=r.querySelector('button');if(u)u.onclick=()=>{u.remove();i?back():undo();r.querySelector('span').textContent=i?`Took the ${t} back off.`:`${name} isn't marked finished.`;fade(el.querySelector('.fnr button')?10000:2000)}});
  noteX(el,()=>{stop();el.remove()});document.body.append(el);document.body.style.setProperty('--fnh',el.offsetHeight+'px');fade(10000);
  if(gWinOn('fsnd'))gChime(FN_NOTES);
  if(gWinOn('fanim')&&!calm){el.classList.add('fnin');setTimeout(()=>confetti(center(),140,1.6),30)}}
// Two devices can finish different volumes of one series before either syncs, or one can log time to the series while the other finishes
// a volume. The title merge keeps one device's copy of it, so its count is worked out again here: the volumes added by hand
// (merged the same way) plus the volumes on record from both.
function fnMerge(L,B,R){const P=s=>{try{const o=JSON.parse(s||'null');return o==='__big'?null:o||{}}catch(e){return null}},l=P(L.prof['dev:vfin']),b=P(B.prof['dev:vfin']),r=R.prof['dev:vfin']===undefined?b:P(R.prof['dev:vfin']);if(!l||!b||!r)return;
  const now=fnAll(),n=(o,p)=>Object.keys(o).filter(k=>k.startsWith(p)).length,lb=JSON.parse(L.lib).bc,bb=JSON.parse(B.lib).bc;
  for(const x of st.bc){if(uOf(x)!=='vols')continue;const p=fnSer(x.t),c=n(now,p),f=a=>a.find(y=>y.t===x.t&&uOf(y)==='vols'),y=f(lb),z=f(bb),w=f(R.bc);if(!y||!z||!w||!c&&!n(l,p)&&!n(r,p))continue;
    const hl=(y.r||0)-n(l,p),hb=(z.r||0)-n(b,p),hr=(w.r||0)-n(r,p),v=Math.max(0,(hl!==hb?hl:hr)+c);x.r=x.v?Math.min(x.v,v):v}}
