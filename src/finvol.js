// ---------- Finishing a volume or a book in the readers ----------
// Save on the last page: the results on a full screen, with confetti and a jingle, and it's logged. One volume or one book moves to Finished with today's date. A volume of a
// series adds one to the series, which stays in Reading until its last volume, and gets its own card on the Finished shelf. Save in the last few pages asks first, since many
// volumes end with ads or credits. The reading time is saved the same as always, and each has its own Undo.
// A Genki or Quartet reading asks on its last page too (fnTb): it can open there, so being there doesn't say it's read.
// What has been finished is kept as {key: date}, so nothing counts twice. It syncs entry by entry (DEV in sync.js), so two devices agree.
// A series volume's key is the series and the volume's number: the same volume counts once whichever file or device it's read from.
// Anything else goes by the file's fingerprint, as reading places do. A series volume's date is followed by the name on its shelf card,
// and by the series when the key isn't the series's, so the shelf and the series can be matched up again.
const FNK=STORE+'-vfin',FN_KEEP=1000;
const fnAll=()=>{try{return JSON.parse(localStorage.getItem(FNK)||'{}')||{}}catch(e){return{}}};
// It has to fit in one cell of the sheet (45,000 characters, devStr in sync.js), so the oldest go first past that.
function fnPut(o){const ks=Object.keys(o).sort((a,b)=>o[a]<o[b]?-1:1);let left=ks.length,len=JSON.stringify(o).length;for(const k of ks){if(left<=FN_KEEP&&len<=44000)break;len-=k.length+o[k].length+6;left--;delete o[k]}try{localStorage.setItem(FNK,JSON.stringify(o))}catch(e){}}
// A name without its brackets, so Berserk v04 (2004) (Digital) still reads as volume 4. A number alone in brackets, like (3), is a volume number.
const fnName=t=>tagless(String(t||'')).replace(RD_EXT,'').normalize('NFKC').replace(/\s*[\[【(]([^\]】)]*)[\]】)]\s*/g,(m,x)=>/^\s*\d{1,3}\s*$/.test(x)?' '+x.trim()+' ':' ').trim();
const fnNumOf=t=>{const m=fnName(t).match(/(\d+(?:\.\d+)?)\D*$/);return m&&+m[1]>0&&+m[1]<500?+m[1]:null};
// The volume number a file holds, or null. In a series ZIP it's the number in the volume's name, or its place in the ZIP when the names don't give each its own.
function fnNum(m){if(!m.vol)return isVolT(fnName(m.title))||/^(?:第|v|vol(?:ume)?\.?)?\s*\d{1,3}\s*巻?$/i.test(fnName(m.title))?fnNumOf(m.title):null;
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
// ---------- A series volume's card on the Finished shelf ----------
// A volume's name without its number: Berserk v04 (2004), ベルセルク 第04巻 and ベルセルク (4) give Berserk and ベルセルク.
const fnBase=t=>fnName(t).replace(/[\s_\-.,#]*(?:第|vol(?:ume)?s?\.?|v\.?)?\s*\d+(?:\.\d+)?\s*[巻卷集]?\D{0,3}$/i,'').trim(),fnSame=t=>norm(t);
const fnRec=v=>String(v||'').split('\t');
// The names this volume's series can go by: the one in the file's name, and the title it's on.
const fnBases=(x,m)=>[fnBase(tagless(m.title||'')),...ttNames(x).map(t=>isVolT(fnName(t))?fnBase(t):fnName(t))].map(fnSame).filter(Boolean);
// Shelf entries that are volumes of the same series, those named like the file first.
function fnSibs(x,m){const bs=fnBases(x,m),of=f=>{const s=fnSame(fnBase(f[2])),t=meta(f).s?fnSame(fnName(meta(f).s)):'';return bs.findIndex(b=>b===s||b===t)};
  return st.finished.filter(f=>f[1]===x.y&&fnNumOf(f[2])!=null&&fnBase(f[2])!==fnName(f[2])).map(f=>[of(f),f]).filter(([i])=>i>=0).sort((a,b)=>a[0]-b[0]).map(([,f])=>f)}
// The card this volume has already, from here or added as a title of its own, or null.
function fnCard(x,m,kind){const r=fnRec(fnAll()[fnKey(x,m,kind)])[1],n=fnNum(m);return r&&st.finished.find(f=>f[1]===x.y&&f[2]===r)||n!=null&&fnSibs(x,m).find(f=>fnNumOf(f[2])===n)||fnByName(x,m,kind)}
// A file whose name has no number of its own is matched by its name. Two different files can share a name (they count as two volumes),
// so a card that's on record for another file stays that file's.
function fnByName(x,m,kind){const own=tagless(m.title||'').replace(RD_EXT,'').trim(),n=fnNum(m);if(n!=null&&fnNumOf(own)===n)return null;
  const t=fnTitle(x,m).t,nm=fnSame(own),cs=st.finished.filter(f=>f[1]===x.y&&(f[2]===t||nm&&fnSame(tagless(f[2]))===nm)),key=fnKey(x,m,kind),
    took=Object.entries(fnAll()).filter(([k])=>k!==key&&!k.endsWith(fnFile(m))).map(([,v])=>fnRec(v)).filter(r=>r[1]&&cs.some(f=>f[2]===r[1]));
  return cs.length>took.length&&(cs.find(f=>!took.some(r=>r[1]===f[2]&&r[0]===f[0]))||cs[0])||null}
// The card's name is written like the volumes of this series already on the shelf (ベルセルク 3, so ベルセルク 4), or else as the series and the number.
// A file whose name has no number of its own keeps its name.
function fnTitle(x,m){const n=fnNum(m),own=tagless(m.title||'').replace(RD_EXT,'').trim();if(gkOf(own))return{t:own.slice(0,120),s:x.t};const nm=fnName(own),sib=fnSibs(x,m)[0],sr=isVolT(fnName(x.t))?fnBase(x.t):fnName(x.t);
  if(n==null||fnNumOf(own)!==n)return{t:(nm&&fnSame(nm)!==fnSame(sr)?nm:n!=null?sr+' '+n:nm||x.t).slice(0,120),s:sr};
  const p=sib&&sib[2].match(/^(.*?)(\d+)(\D{0,3})$/);if(p)return{t:p[1]+(p[2][0]==='0'?String(n).padStart(p[2].length,'0'):n)+p[3],s:meta(sib).s};
  const b=fnBase(own);return{t:((/^(第|v|vol(ume)?s?\.?|#)?$/i.test(b)?sr:b)+' '+n).slice(0,120)}}
// Puts the volume on the shelf, with its own cover and pages. Its reading time stays with the series.
function fnAdd(x,m,o,d){const {t,s}=fnTitle(x,m),v={};if(/^data:image\//.test(m.cov||'')&&m.cov.length<45000)v.c=m.cov;if(x.lv)v.lv=x.lv;if(o.k==='m'&&m.pages>0)v.p=m.pages;if(s)v.s=s;
  const fe=[d,x.y,t,...(Object.keys(v).length?[v]:[])];st.finished.push(fe);st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return fe}
// The cards a series's volumes got, lowest number first. With any, the series gets no card of its own when it's finished (libMove in library.js).
const fnShelf=x=>fnVols(x.t).filter(f=>f[1]===x.y);
// The same by the series's name alone. The series's file (all of it in one ZIP, say) stays tied to that name once the series is finished,
// so while these are on the shelf, the file isn't given a new card in Now (readDraw).
function fnVols(t){if(isVolT(fnName(t)))return[];const p=fnSer(t),ts=new Set(Object.entries(fnAll()).filter(([k,v])=>k.startsWith(p)||fnRec(v)[2]===t).map(([,v])=>fnRec(v)[1]).filter(Boolean));
  return st.finished.filter(f=>ts.has(f[2])).sort((a,b)=>(fnNumOf(a[2])||0)-(fnNumOf(b[2])||0))}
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
// The textbook a reading is from (gkOf, gkTb in genki.js), or null. A Quartet lesson's file holds two readings, and its second can be one page long.
const fnTb=(m,x)=>gkOf(tagless(m.title||m.name||''))||x&&gkTb(x)||null;
// Called by both readers once they've closed. w: from fnManga or fnBook. o: {m minutes saved, to the title they went to, d the day, k 'm' or 'b'}.
function fnClose(m,w,o){const x=o.to?st.bc.find(b=>b.t===o.to&&!b.st):null,note=()=>savedNote({m:o.m,met:o.met,cat:2,to:o.to,from:o.to?'':o.k==='m'?m.title||m.name||'':tagless(m.title||m.name||''),undo:()=>ssBack(o.d,2,o.m,o.to)});
  if(!w.at||/^wp:/.test(m.id||''))return note();const tb=fnTb(m,x),two=!!tb&&(tb===GKB.q1||tb===GKB.q2);
  const kind=x?fnKind(x,m):'',had=x?fnHad(x,m,kind):!!fnAll()[fnFile(m)],
    // Counted, but never put on the shelf: finished before volumes got cards, or added with +1 volume. Save on its last page gives it one.
    need=had&&fnVol(kind,m)&&!fnRec(fnAll()[fnKey(x,m,kind)])[1]&&!fnCard(x,m,kind);if(tb?!w.arr&&(had&&!need||!o.m):m.fno===w.pg&&!w.arr||had&&!need&&!w.arr)return note();
  // A textbook reading: asked on its last page after a minute of reading there, or after reading on to it. So Not yet is asked again the next time you
  // read there, and a quick look isn't. Quartet asks only on the last page, since the page before it can be the first reading.
  if(w.at==='end'){if(!tb)return fnGo(m,w,o,x,kind,had)}
  else if(two||had&&!need||m.fno===w.pg||kind!=='one'&&!fnVol(kind,m))return note();
  // The note about words to mine waits for the answer, and for the results after a yes.
  let yes=false,go=null;if(tb)fnEnd=new Promise(z=>go=z);lsheet(`<h3>Finished ${two?'both readings':'this '+(tb?'reading':o.k==='m'?'volume':'book')}?<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0"><span lang="ja">${esc(tagless(m.title||m.name))}</span><br>You stopped at ${w.where}.</p>
    <div class="lopt"><button type="button" class="prim" data-fn="1">Yes, I finished ${two?'both':'it'}</button><button type="button" data-fn="0">Not yet</button></div>`,
    (e,close)=>{const b=e.target.closest('[data-fn]');if(!b)return;yes=b.dataset.fn==='1';close()},
    ()=>{const y=yes&&st.bc.find(b=>b.t===o.to&&!b.st);if(go)fnEnd=null;if(y)fnGo(m,w,o,y,fnKind(y,m),fnHad(y,m,fnKind(y,m)));else if(yes&&!x)fnGo(m,w,o,null,'',!!fnAll()[fnFile(m)]);else{fnNo(m,w,o);note()}
      if(go)fnEnd?fnEnd.then(go):go()})}
// Does this file get a volume's card? Any volume of a series does. With a series that isn't tracked by volumes, the file has to have a number.
const fnVol=(kind,m)=>kind==='ser'||kind==='keep'&&fnNum(m)!=null;
const fnNo=(m,w,o)=>{m.fno=w.pg;(o.k==='m'?mMetaPut(m):rMetaPut(m)).catch(()=>{})};
// Logs it and celebrates.
function fnGo(m,w,o,x,kind,had){const name=tagless(m.title||m.name||'').replace(RD_EXT,''),all=fnAll(),key0=x?fnKey(x,m,kind):fnFile(m),was=all[key0],day=key(today()),vol=!!x&&fnVol(kind,m);let line='',mv=null,add=0,old=null,at=-1,card=null,made=false;
  if(kind==='ser'&&!had){fnTrim(x,all);x.r=(x.r||0)+1;add=1}
  if(vol){card=fnCard(x,m,kind);if(!card){card=fnAdd(x,m,o,fnRec(was)[0]||day);made=true}}
  all[key0]=[fnRec(was)[0]||day,...(vol?[card[2],...(kind==='keep'?[x.t]:[])]:[])].join('\t');fnPut(all);
  if(vol){const n=kind==='ser'&&!gkTb(x)?`${x.t}: ${x.r}${x.v?` of ${x.v} volumes`:x.r===1?' volume so far':' volumes so far'}.`:'';
    if(add&&x.v&&x.r>=x.v){at=st.bc.indexOf(x);mv=libMove(at);line=`That was the last volume of ${x.t}. It's under Finished now.`}
    else line=[made?"It's under Finished now.":'',had?made?'It was counted before, so the count stays the same.':'You finished it before, so it isn\'t counted again.':made?'':'It was under Finished already.',n].filter(Boolean).join(' ')}
  else if(kind==='one'){at=st.bc.indexOf(x);
    // Read again: it's on the shelf already, so it goes back there and its time joins the time it had.
    old=had&&st.finished.find(f=>f[1]===x.y&&lnowKey(f[2])===lnowKey(x.t));
    if(old){st.bc.splice(at,1);if(x.min)(old[3]=old[3]||{}).min=(old[3].min||0)+x.min;line="You finished it before, so it isn't counted again. It's back under Finished."}
    else{mv=libMove(at);line="It's under Finished now."}}
  if(x)refresh();
  // Undo puts the title, its count and its finish date back. It looks titles up by name, since a sync can swap in the sheet's copy.
  const now=fe=>st.finished.find(f=>f===fe)||st.finished.find(f=>f[2]===fe[2]&&f[1]===fe[1]&&f[0]===fe[0]),off=fe=>{const i=st.finished.indexOf(now(fe));if(i>=0)st.finished.splice(i,1)};
  const undo=()=>{const a=fnAll();if(was)a[key0]=was;else delete a[key0];fnPut(a);
    if(add){const y=mv?x:st.bc.find(b=>b.t===x.t);if(y)y.r=Math.max(0,(y.r||0)-1)}
    if(vol){if(made)off(card);if(mv&&!(made&&mv===card)&&x.min){const f=now(mv);if(f&&f[3])f[3].min=Math.max(0,(f[3].min||0)-x.min)}}
    else if(mv)off(mv);
    if(old&&x.min)old[3].min=Math.max(0,(old[3].min||0)-x.min);
    if((mv||old)&&!st.bc.some(b=>b.t===x.t))st.bc.splice(Math.min(at,st.bc.length),0,x);fnNo(m,w,o);if(x)refresh()};
  // The time just saved, taken back off. When the title has left Reading, it comes off the title there too.
  const back=()=>{const f=(mv||old)&&!st.bc.some(b=>b.t===x.t)&&now(mv||old);if(f&&f[3]&&f[3].min){f[3].min=Math.max(0,f[3].min-o.m);x.min=Math.max(0,(x.min||0)-o.m)}ssBack(o.d,2,o.m,o.to)};
  // One file is the whole title: the shelf entry (or the title, after an Undo) has all its time.
  if(kind==='one')o.own=()=>{const f=(mv||old)&&now(mv||old);return f&&f[3]&&f[3].min||0};
  fnShow(m,name,line,o,undo,back,!!x,fnNext(m,o.k,x))}
// ----- The next volume, for a button on the results -----
// Volume 5 after volume 4, from the files on this device, the volumes in the Drive list, or the same series ZIP. Same kind of file and the same series:
// the name without its number, or the title card they share. {n, m: its details on this device, e: its Drive entry, v: its place in the ZIP}.
// Null for a file with no number, when no file of the next number is here (a later one isn't offered in its place), and when it's finished already.
async function fnNext(m,k,x){const n=fnNum(m);if(n==null)return null;const ml=await(k==='m'?mMetaAll():rMetaAll()).catch(()=>[]),is=z=>z!=null&&z>n&&z<=n+1,c=[],b=fnSame(fnBase(tagless(m.title||m.name||''))),
    same=(name,link)=>b&&fnSame(fnBase(tagless(name||'')))===b||!!link&&link===m.link&&!isVolT(fnName(link)),dl=drvList();
  if(m.vol){const e=dl.find(e=>e.i===m.drv);((e&&e.vt)||[]).forEach((t,j)=>{const z=fnNum(Object.assign({},m,{vol:j+1,title:t}));if(is(z))c.push({n:z,e,v:j+1,m:ml.find(o=>o.drv===e.i&&o.vol===j+1)})})}
  for(const o of ml)if(o.id!==m.id&&!o.vol&&!/^(az|wp|tdk):/.test(o.id)&&is(fnNum(o))&&same(o.title||o.name,o.link))c.push({n:fnNum(o),m:o});
  for(const e of dl){if(e.k!==k||e.i===m.drv||e.vt||!same(e.n,e.t))continue;const z=fnNum({title:tagless(e.n)});if(is(z))c.push({n:z,e,m:ml.find(o=>o.drv===e.i||e.f&&o.fp===e.f)})}
  const o=c.sort((p,q)=>p.n-q.n||!q.m-!p.m).filter(o=>o.m||navigator.onLine)[0];if(!o)return null;
  const y=x||{t:tagless(m.title||m.name||''),y:k==='m'?'Manga':'Novel'};return fnSibs(y,m).some(f=>fnNumOf(f[2])===o.n)?null:o}
// The button beside Close. A volume that's here opens. One that's in Drive downloads first, with how far it is on the button, and then waits for another tap.
// Closing the results while it downloads leaves the usual note that it's ready.
function fnNextBtn(foot,nx,k,close){const b=document.createElement('button');b.type='button';b.className='prim fnnx';foot.append(b);foot.classList.add('two');foot.querySelector('[data-close]').classList.remove('prim');let busy=false,bad=false;
  const vn=nx.v&&gkOf(((nx.m||{}).title)||'')||nx.v&&gkTb({t:nx.e.t||nx.e.n,y:'Manga'})?gkLes((nx.m&&nx.m.title)||(nx.e.vt||[])[nx.v-1]):'',nm=vn||'volume '+nx.n;
  const say=()=>{const m=nx.m,P=m&&m.fp&&(st.pos||{})[m.fp],on=m&&(m.page||m.pos||m.sec||P&&P.p);b.innerHTML=m?`<span>${on?'Keep reading':'Start'} ${nm}</span>`:`<span>Download ${nm}</span>${bad?'<small>It stopped. Tap to try again.</small>':nx.e.z&&!nx.v?`<small>${mb(nx.e.z)}</small>`:''}`};
  const wait=async()=>{busy=true;b.disabled=true;for(;;){const d=drvDl.get(nx.e.i);if(!d)break;const p=(d.msg.match(/\d+%/)||[])[0];b.innerHTML=`<span>Downloading ${nm}</span><small>${p||'Starting…'}</small>`;await new Promise(r=>setTimeout(r,300))}
    busy=false;if(!b.isConnected)return;b.disabled=false;const l=await(k==='m'?mMetaAll():rMetaAll()).catch(()=>[]);nx.m=l.find(o=>o.drv===nx.e.i&&(!nx.v||o.vol===nx.v));bad=!nx.m;say();if(nx.m){const n=$('dlBar');if(n)n.hidden=true}};
  say();if(!nx.m&&drvDl.has(nx.e.i))wait();
  b.onclick=async()=>{if(busy)return;const m=nx.m;if(m){m.opened=Date.now();(k==='m'?mMetaPut(m):rMetaPut(m)).catch(()=>{});close();k==='m'?mOpen(m.id):rOpen(m.id);return}
    busy=true;b.disabled=true;if(nx.v){const e=nx.e;e.keep=[...new Set([...(e.keep||[]),nx.v])].sort((p,q)=>p-q);save()}
    const go=rdOpen('d:'+nx.e.i,null,true);for(let i=0;i<40&&!drvDl.has(nx.e.i)&&await Promise.race([go.then(()=>0),new Promise(r=>setTimeout(()=>r(1),250))]););wait()}}
// ----- The results: a full screen with the time spent on this file and how much of it you knew at the start and know now -----
// Time comes from the sessions kept for this file (their title is the file's name), so each volume of a series has its own.
// A title that's one file also counts time added to it another way (own: the title's own minutes).
const fnSess=m=>{const t=String(m.title||m.name||'').slice(0,160);return t?(st.ss||[]).filter(s=>s[3]===2&&s[5]===t):[]};
const fnMin=(m,own)=>Math.max(fnSess(m).reduce((n,s)=>n+s[4],0),own||0);
const fnStart=m=>{const l=fnSess(m).map(s=>s[2]||new Date(s[1]+'T00:00').getTime()).filter(x=>x>0);return l.length?Math.min(...l):0};
// How much of its words you know now, and knew when you started: {now, was}. Null when there's no text to count (a manga needs it on half its pages)
// or no cards yet. was is null when the number didn't go up. Counts the words first if this file has no list yet.
async function fnKnow(m,k){await cvReady();if(!cvHas())return null;const j=cvOf(k,m);if(!j||k==='m'&&j.pg<(m.pages||0)/2)return null;
  let v=cvMem.get(j.key);if(!v||v.v!==CVV||v.sig!==j.sig){const t=await j.get();if(!t||t.replace(/\s/g,'').length<100)return null;v=Object.assign(await cvWords(t),{sig:j.sig,t:j.t,k,pg:j.pg});cvSave(j.key,v)}
  const now=cvScore(v),t0=fnStart(m),was=t0?cvScore(v,cvKnownAt(t0)):null;return now?{now:Math.floor(now.p),was:was&&Math.floor(was.p)<Math.floor(now.p)?Math.floor(was.p):null}:null}
// Resolves once the results are closed. The note about words ready to mine (mine.js) waits for it.
let fnEnd=null;
// o.own(): the title's own minutes, for a title that's one file.
function fnShow(m,name,line,o,undo,back,can,next){document.querySelectorAll('.svnote').forEach(e=>e.remove());const t=x=>x>=60?hm(x)+' hr':x+' min',move=gWinOn('anim')&&!calm;let left=o.m>0,done;
  fnEnd=new Promise(z=>done=z);const r=lsheet(`<div class="rbody"><div class="sepic"><div class="sesun"></div>${coverHTML(name,m.cov)}</div>
    <h2 class="seh">Finished <span lang="ja">${esc(name)}</span></h2>
    <div class="sen"><div id="fnT" hidden><b></b><span></span></div><div id="fnK" hidden><b></b><span>of its words known</span></div></div>
    <div class="rgain" id="fnG" hidden><i></i><i></i><small></small></div>
    <p class="rsay">${line?esc(line)+' ':''}<span id="fnS">${left?`${t(o.m)} saved just now.`:'Less than a minute, so no time was added.'}</span></p>
    <p class="rsay" id="fnM" hidden></p>
    ${bdRow(!gWinOn('jing'))}
    <p class="rsay">${can?'<button type="button" class="lnk" data-fn="fin">Undo finishing</button>':''}${left?`<button type="button" class="lnk" data-fn="min">Undo the ${t(o.m)}</button>`:''}</p></div>
    <div class="rfoot"><button type="button" class="prim" data-close>Close</button></div>`,
    (e,close)=>{const b=e.target.closest('[data-fn]');if(!b)return;
      if(b.dataset.fn==='fin'){undo();close();savedNote({m:left?o.m:0,cat:2,to:o.to,only:!left,more:`${name} isn't marked finished.`,undo:back})}
      else{left=false;back();b.remove();time();S('#fnM').hidden=true;S('#fnS').textContent=`Took the ${t(o.m)} back off.`}},()=>{done();fnEnd=null});
  const el=r.el.firstChild,S=q=>el.querySelector(q);el.classList.add('fnres');el.setAttribute('aria-label',`Finished ${name}`);if(move)el.classList.add('fnmv');el.tabIndex=-1;el.focus({preventScroll:true});
  // Numbers count up once, unless motion is off.
  const up=(b,to,fmt)=>{const again=b._to!==undefined;b._to=to;b.textContent=fmt(to);if(!move||again)return;const t0=performance.now();(function f(n){if(!b.isConnected||b._to!==to)return;const p=Math.min(1,Math.max(0,(n-t0)/1200));b.textContent=fmt(Math.round(to*(1-(1-p)**3)));if(p<1)requestAnimationFrame(f)})(t0)};
  function time(){const n=Math.round(fnMin(m,o.own&&o.own())),x=S('#fnT'),b=x.querySelector('b');x.hidden=!n;up(b,n,n>=60?hm:String);x.querySelector('span').textContent=n>=60?'hours':n===1?'minute':'minutes'}
  if(next)next.then(nx=>{if(nx&&el.isConnected)fnNextBtn(S('.rfoot'),nx,o.k,()=>r.close())}).catch(()=>{});
  if(o.m>0&&o.met)o.met.then(h=>{if(h&&left&&el.isConnected){S('#fnM').innerHTML=h;S('#fnM').hidden=false}});
  time();fnKnow(m,o.k).then(k=>{if(!k||!el.isConnected)return;S('#fnK').hidden=false;up(S('#fnK b'),k.now,n=>n+'%');const g=S('#fnG');if(k.was==null)return;
    g.hidden=false;g.children[0].style.width=k.was+'%';g.children[1].style.width=k.now-k.was+'%';g.children[2].textContent=`${k.was}% at the start`;g.children[2].style.left=Math.min(82,Math.max(18,k.was))+'%'}).catch(()=>{});
  jingle('book');if(move)setTimeout(()=>confetti(center(),140,1.6),30)}
// Two devices can finish different volumes of one series before either syncs, or one can log time to the series while the other finishes
// a volume. The title merge keeps one device's copy of it, so its count is worked out again here: the volumes added by hand
// (merged the same way) plus the volumes on record from both.
function fnMerge(L,B,R){const P=s=>{try{const o=JSON.parse(s||'null');return o==='__big'?null:o||{}}catch(e){return null}},l=P(L.prof['dev:vfin']),b=P(B.prof['dev:vfin']),r=R.prof['dev:vfin']===undefined?b:P(R.prof['dev:vfin']);if(!l||!b||!r)return;
  fnMerge1(l,b,r,L,B,R);
  const now=fnAll(),n=(o,p)=>Object.keys(o).filter(k=>k.startsWith(p)).length,lb=JSON.parse(L.lib).bc,bb=JSON.parse(B.lib).bc;
  for(const x of st.bc){if(uOf(x)!=='vols')continue;const p=fnSer(x.t),c=n(now,p),f=a=>a.find(y=>y.t===x.t&&uOf(y)==='vols'),y=f(lb),z=f(bb),w=f(R.bc);if(!y||!z||!w||!c&&!n(l,p)&&!n(r,p))continue;
    const hl=(y.r||0)-n(l,p),hb=(z.r||0)-n(b,p),hr=(w.r||0)-n(r,p),v=Math.max(0,(hl!==hb?hl:hr)+c);x.r=x.v?Math.min(x.v,v):v}}
// The same volume finished on two devices before either synced gives two cards when the days or the names differ. The one on record stays.
function fnMerge1(l,b,r,L,B,R){const all=fnAll(),bf=JSON.parse(B.lib).fin,at=(a,v)=>{const [d,t]=fnRec(v);return t&&a.find(f=>f[0]===d&&f[2]===t&&!bf.some(g=>g[0]===d&&g[1]===f[1]&&g[2]===t))},lf=JSON.parse(L.lib).fin;
  for(const k of Object.keys(all)){if(l[k]===r[k]||fnRec(b[k])[1])continue;const x=at(lf,l[k]),y=at(R.fin,r[k]);if(!x||!y||x[1]!==y[1])continue;const no=all[k]===l[k]?y:x;
    const i=st.finished.findIndex(f=>f[0]===no[0]&&f[1]===no[1]&&f[2]===no[2]);if(i>=0)st.finished.splice(i,1)}}
