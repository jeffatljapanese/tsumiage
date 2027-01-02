// Book reader: opens EPUB files, keeps them in this browser (IndexedDB), and logs reading time and characters while you read.
// Lookups come from the Yomitan browser extension, which works on the page text like any other site.
const RDB='tsumiage-books',RIDLE=300,RHOLD=180,CJ=/[0-9A-Z○◯々-〇〻ぁ-ゖゝ-ゞァ-ヺー０-９Ａ-Ｚｦ-ﾝ\p{Radical}\p{Unified_Ideograph}]/gu;
function rIdb(){return wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(RDB,2);r.onupgradeneeded=()=>{const d=r.result;['meta','file','mmeta','mfile'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'})})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function rStore(s,mode,fn){const db=await rIdb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
// Reading places sync through the sheet by a fingerprint of the file's contents, so the same file on two devices shares one place. The files themselves stay in each browser, unless one is saved to Drive (savedrive.js).
function fpHash(s){let a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822507)^(b>>>13)}return(a>>>0).toString(36)+(b>>>0).toString(36)}
async function posFresh(){try{if(window.__syncReady&&everSigned()&&tokenOk()&&navigator.onLine&&!syncing)await Promise.race([sync(),new Promise(r=>setTimeout(r,2500))])}catch(e){}}
function posPut(m,p,k){if(!m||!m.fp)return false;const a=m.at0,o=(st.pos=st.pos||{})[m.fp];if(a){if(!vs||vs.at==null||o&&(+o.t||0)>a.pt)return false;p=vs.at}if(o&&o.p===p)return false;const t=Date.now();st.pos[m.fp]={p,t,n:String(m.title||m.name||'').slice(0,60),k};m.pt=t;if(a)a.pt=t;save();return true}
function posNewer(m,cur){const P=m&&m.fp&&!m.at0&&(st.pos||{})[m.fp];return P&&(+P.t||0)>(m.pt||0)&&P.p!==cur?P:null}
function posPush(){try{if(window.__syncReady&&everSigned()&&tokenOk()&&!syncing){clearTimeout(syncTimer);sync()}}catch(e){}}
function posTip(id,txt,go){const b=document.getElementById(id);if(!b)return;b.textContent=txt;b.hidden=false;b.onclick=go?()=>{b.hidden=true;go()}:()=>{b.hidden=true};clearTimeout(b._t);b._t=go?null:setTimeout(()=>{b.hidden=true;b._t=null},5000)}
const rMetaAll=()=>rStore('meta','readonly',o=>o.getAll()),rMetaPut=m=>rStore('meta','readwrite',o=>o.put(vsKeep(m))),rFileGet=id=>rStore('file','readonly',o=>o.get(id)),
  rFilePut=f=>rStore('file','readwrite',o=>o.put(f)),rDel=async id=>{await rStore('meta','readwrite',o=>o.delete(id));await rStore('file','readwrite',o=>o.delete(id))};
// A small zip reader, so no library is needed. EPUB files are zip files; entries are stored or deflated.
async function rUnzip(buf){const v=new DataView(buf),u8=new Uint8Array(buf),td=new TextDecoder();let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('That file looks damaged.');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const files={};
  for(let i=0;i<n;i++){if(v.getUint32(p,true)!==0x02014b50)break;const nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true);
    files[td.decode(u8.subarray(p+46,p+46+nl))]={m:v.getUint16(p+10,true),cs:v.getUint32(p+20,true),off:v.getUint32(p+42,true)};p+=46+nl+xl+cl}
  const get=async name=>{const f=files[name]||files[decodeURIComponent(name)];if(!f)return null;const s=f.off+30+v.getUint16(f.off+26,true)+v.getUint16(f.off+28,true),d=u8.subarray(s,s+f.cs);
    if(f.m===0)return d.slice();if(typeof DecompressionStream==='undefined')throw new Error('This browser is too old to open EPUB files.');
    return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
  return{get,names:Object.keys(files)}}
function rRel(base,href){const out=[];(base+href.split('#')[0]).split('/').forEach(s=>{if(s==='..')out.pop();else if(s&&s!=='.')out.push(s)});return out.join('/')}
async function rEpub(buf){const z=await rUnzip(buf),td=new TextDecoder(),txt=async n=>{const d=await z.get(n);return d?td.decode(d):null},X=s=>new DOMParser().parseFromString(s,'application/xml');
  const cont=await txt('META-INF/container.xml');if(!cont)throw new Error('This file is not an EPUB.');const op=X(cont).querySelector('rootfile').getAttribute('full-path');
  const opf=X(await txt(op)),base=op.includes('/')?op.replace(/[^/]*$/,''):'',man={};
  opf.querySelectorAll('manifest > item').forEach(it=>man[it.getAttribute('id')]={h:rRel(base,it.getAttribute('href')),t:it.getAttribute('media-type')||''});
  const spine=[...opf.querySelectorAll('spine > itemref')].map(r=>man[r.getAttribute('idref')]).filter(Boolean);
  const tEl=opf.getElementsByTagNameNS('*','title')[0],sp=opf.querySelector('spine');
  return{z,txt,spine,opf,man,title:(tEl&&tEl.textContent||'').trim(),rtl:!!sp&&sp.getAttribute('page-progression-direction')==='rtl'}}
// The book's cover, as a small picture: the image the manifest marks as the cover, or the one <meta name="cover"> points to,
// or else the first picture on the book's first pages. Null when the book has none.
async function rEpubCover(bk){const items=[...bk.opf.querySelectorAll('manifest > item')],img=it=>it&&/^image\//.test(bk.man[it.getAttribute('id')].t)?bk.man[it.getAttribute('id')].h:null;
  let h=img(items.find(it=>(it.getAttribute('properties')||'').split(/\s+/).includes('cover-image')));
  if(!h){const mt=[...bk.opf.getElementsByTagNameNS('*','meta')].find(x=>x.getAttribute('name')==='cover'),c=mt&&mt.getAttribute('content');
    if(c)h=img(items.find(it=>it.getAttribute('id')===c))||img(items.find(it=>(it.getAttribute('href')||'').endsWith(c)))}
  if(!h)for(const it of bk.spine.slice(0,3)){if(!/html|xml/.test(it.t))continue;const src=await bk.txt(it.h);if(src==null)continue;
    let d=new DOMParser().parseFromString(src,'application/xhtml+xml');if(d.querySelector('parsererror'))d=new DOMParser().parseFromString(src,'text/html');
    const el=d.getElementsByTagNameNS('*','img')[0]||d.getElementsByTagNameNS('*','image')[0];
    const r=el&&(el.getAttribute('src')||el.getAttribute('href')||el.getAttributeNS('http://www.w3.org/1999/xlink','href'));if(r&&!/^[a-z]+:/i.test(r)){h=rRel(it.h.replace(/[^/]*$/,''),r);break}}
  return h?rdCover(bk.z,h):null}
// Saves a book's cover on its details once ('' when it has none), so the book list can show it.
async function rCovFill(m,bk){if(m.cov!=null)return false;let c=null;try{c=await rEpubCover(bk)}catch(e){}m.cov=c||'';return true}
// Rebuild each chapter from an allowlist of tags, so nothing in the book can run code or load anything from the internet.
const RKEEP=new Set('p div span br ruby rt rp rb h1 h2 h3 h4 h5 h6 em strong b i u s small sub sup section article blockquote ul ol li figure figcaption hr table tbody tr td th'.split(' ')),
  RDROP=new Set('script style iframe object embed link meta head title form input button video audio noscript template'.split(' ')),
  RBLK='p,div,h1,h2,h3,h4,h5,h6,li,blockquote,figure,figcaption,section,article,td,th',RMIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml'};
async function rChapter(bk,it,urls){const src=await bk.txt(it.h);if(src==null)return null;let d=new DOMParser().parseFromString(src,'application/xhtml+xml');
  if(d.querySelector('parsererror'))d=new DOMParser().parseFromString(src,'text/html');const dir=it.h.replace(/[^/]*$/,''),imgs=[];
  const cl=n=>{if(n.nodeType===3)return document.createTextNode(n.nodeValue);if(n.nodeType!==1)return null;const tg=(n.localName||'').toLowerCase();if(RDROP.has(tg))return null;
    if(tg==='img'||tg==='image'){const h=n.getAttribute('src')||n.getAttribute('href')||n.getAttributeNS('http://www.w3.org/1999/xlink','href');if(!h||/^[a-z]+:/i.test(h))return null;const im=document.createElement('img');im.alt='';imgs.push([im,rRel(dir,h)]);return im}
    const el=document.createElement(RKEEP.has(tg)?tg:tg==='svg'?'div':'span');for(const c of n.childNodes){const k=cl(c);if(k)el.append(k)}return el};
  const body=d.body||d.querySelector('body');if(!body)return null;const sec=document.createElement('section');sec.className='rch';for(const c of body.childNodes){const k=cl(c);if(k)sec.append(k)}
  for(const [im,p] of imgs){try{const b=await bk.z.get(p);if(b){const u=URL.createObjectURL(new Blob([b],{type:RMIME[(p.split('.').pop()||'').toLowerCase()]||''}));urls.push(u);im.src=u}else im.remove()}catch(e){im.remove()}}
  return sec}
function rCount(el){let n=0;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:t=>t.parentElement.closest('rt,rp')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(w.nextNode())n+=(w.currentNode.nodeValue.match(CJ)||[]).length;return n}
let rd=null;
// Light or dark page for the book and manga readers. Until you pick one, the readers follow the app's own look.
const rThGet=()=>{try{return localStorage.getItem(STORE+'-rth')||''}catch(e){return ''}};
// The reader's ⋯ menu: page layout, page color, scanning (manga) and where the time counts. A setting shows its choices side by side with the
// one in use marked, and the menu stays open while you change settings. A tap outside it or Escape closes it, and so does a button that starts something.
const rSegH=(id,label,o,cur,hid)=>`<div class="rrow" id="${id}" role="group" aria-label="${label}"${hid?' hidden':''}><span class="rrl" aria-hidden="true">${label}</span><span class="seg rsg">${o.map(([v,t,tip])=>`<button type="button" data-v="${v}" aria-pressed="${v===cur}"${tip?` title="${tip}" aria-label="${t}, ${tip.toLowerCase()}" lang="ja"`:''}>${t}</button>`).join('')}</span></div>`;
const rSegOn=(id,v)=>{const e=$(id);if(e)e.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))};
const rSegBind=(id,set)=>{$(id).onclick=e=>{const b=e.target.closest('[data-v]');if(!b||b.getAttribute('aria-pressed')==='true')return;rSegOn(id,b.dataset.v);set(b.dataset.v)}};
const rColH=id=>rSegH(id,'Page color',[['l','Light'],['d','Dark']],'');
// Full screen sits on the bar beside ⋯. On a phone it's the icon alone.
const rFsH=(id,tip)=>`<button type="button" class="rfs" id="${id}" title="${tip}" aria-label="Full screen"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><span>Full screen</span></button>`;
const rFsSay=(b,on)=>{const t=on?'Leave full screen':'Full screen',s=b.querySelector('span');b.setAttribute('aria-label',t);if(s)s.textContent=t};
function rMenuBind(wrap){const b=wrap.querySelector('.rmore'),m=wrap.querySelector('.rmenu');if(!b||!m)return;const set=on=>{m.hidden=!on;b.setAttribute('aria-expanded',on)};
  b.onclick=()=>set(m.hidden);
  wrap.addEventListener('click',e=>{if(m.hidden||e.target.closest('.rmore'))return;if(!m.contains(e.target)){set(false);const pg=wrap.querySelector('#mView,#rScr');if(pg)pg.focus({preventScroll:true});if(!e.target.closest('.rbar,.mgvn')){e.stopPropagation();e.preventDefault()}}else if(e.target.closest('button')&&!e.target.closest('.rsg,.rsw'))setTimeout(()=>set(false),0)},true);
  wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!m.hidden){e.stopPropagation();set(false);b.focus()}},true)}
// Phones, or any touch: a tap in the middle of the page shows or hides the reader's bars.
const rTapBars=e=>e.pointerType==='touch'||matchMedia('(max-width:760px)').matches;
function rTheme(wrap,id,set){let t=rThGet();if(set){t=set;try{localStorage.setItem(STORE+'-rth',t)}catch(e){}}
  wrap.classList.toggle('rlight',t==='l');wrap.classList.toggle('rdark',t==='d');rSegOn(id,(t?t==='l':/^(day|paper|cday)$/.test(document.documentElement.dataset.theme||''))?'l':'d');
  if(wrap.id==='rdr'&&document.documentElement.dataset.fill)fsFill(getComputedStyle(wrap).backgroundColor)}
const rPref=()=>{let p={};try{p=JSON.parse(localStorage.getItem(STORE+'-rdr')||'{}')}catch(e){}return{fs:p.fs||22,v:p.v!==false}},rPrefSet=p=>{try{localStorage.setItem(STORE+'-rdr',JSON.stringify(p))}catch(e){}};
const rClock=s=>{s=Math.floor(s);return Math.floor(s/3600)?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60):Math.floor(s/60)+':'+pad(s%60)};
// Reading time goes to today's Reading total and, if linked, to the title. Whole minutes are added as they build up; leftovers of 30 seconds or more round up when you close.
function rCommit(final){if(!rd)return;rsNote(rd);const left=rd.sec-rd.done-(final?0:RHOLD),m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;rd.done+=m*60;
  ssLog(2,m,{t:rd.meta.title||rd.meta.name||'',src:'Book reader',link:rd.meta.link});rd.got=ssGot(rd.got||{},ssPut);refresh();opSave()}
// One timer pill for every reader and player: a dot, what is being logged, the time, and Pause or Resume. Save sits right after it.
// On a phone the words hide, so the pill is the dot, the time and Pause.
function recPill(el,p){if(!el)return;const off=!p.on,w=off?p.off||'Paused':'Logging '+p.verb+' time';el.classList.toggle('off',off);
  const h=`<i class="dot"></i><span>${w}</span><b>${rClock(p.sec)}</b><span class="rrk">${off?'Resume':'Pause'}</span>`;if(el._h!==h){el._h=h;el.innerHTML=h}
  el.title=off?w:`${w}. It goes to ${p.to} on your Today page`;el.setAttribute('aria-label',off?w+'. Resume':w+'. Pause')}
function rRecPill(o,el){recPill(el,{sec:o.sec,on:!(o.held||o.idle),verb:'reading',to:'Reading',off:o.held?'Paused':'Paused, you seemed away'})}
// After Save in any reader or player: what was saved, for a few seconds, with Undo. o: {m minutes, cat (1 Listening, 2 Reading),
// to (the title it counted for), from, more (a second sentence), only (just that sentence), undo}. Under a minute, nothing was added, so there is nothing to undo.
// got: what this save added, by session (ssGot). Listening then gets one more row, with Focused picked: how closely it was listened to (LVS). lv: more to
// change along with it. It shows from 3 minutes, when the three come to different times.
const LVS=[['Focused',1],['Half listening',.5],['Background',.25]];
// The note about words ready to mine sits above this one, however many lines it has.
function noteStack(){const a=document.querySelector('.svnote:not(.mnnote)'),b=document.querySelector('.mnnote');if(a&&b)b.style.bottom=innerHeight-a.getBoundingClientRect().top+8+'px'}
function savedNote(o){document.querySelectorAll('.svnote').forEach(e=>e.remove());const m=Math.round(o.m||0),cat=['SRS and Grammar','Listening','Reading'][o.cat]||'Listening',T=n=>n>=60?hm(n)+' hr':n+' min';
  const say=n=>`Saved ${T(n)} of ${cat}${o.to?' to '+o.to:o.from?' from '+o.from:''}.`,end=o.more?' '+o.more:'',t=o.only?o.more:(m>0?say(m):'Less than a minute, so no time was added.')+end;let now=m,row=null;
  const el=document.createElement('div');el.className='svnote';el.setAttribute('role','status');const sp=document.createElement('span'),tx=document.createTextNode(t);sp.append(tx);el.append(sp);
  // The words you met (met.js) come a moment later, and the note stays up longer for them.
  if(m>0&&o.met)o.met.then(h=>{if(!h||!el.isConnected||el._undone||el.classList.contains('out'))return;sp.insertAdjacentHTML('beforeend',' '+h);fade(9000);noteStack()});
  const fade=ms=>{clearTimeout(el._a);clearTimeout(el._b);el._a=setTimeout(()=>el.classList.add('out'),ms);el._b=setTimeout(()=>el.remove(),ms+700)};
  if(m>0&&o.undo){const b=document.createElement('button');b.type='button';b.textContent='Undo';
    b.onclick=()=>{b.remove();if(row){level(1);row.remove()}el._undone=1;o.undo();lvSaid();sp.textContent=`Took the ${T(took)} back off.`;fade(2000)};el.append(b)}
  const L={got:o.got,now:{},gone:{}},level=f=>{took=now;now=ssLevel(L,f);if(o.lv)o.lv(f)};let took=m;
  if(o.cat===1&&m>2&&o.undo&&ssSum(o.got)===m){row=document.createElement('div');row.className='svlv';
    row.innerHTML=`<p>How closely did you listen?</p><div class="seg" role="group" aria-label="How closely did you listen?">${LVS.map(([n,f])=>`<button type="button" data-lv="${f}" aria-pressed="${f===1}">${n}<small>${T(Math.max(1,Math.round(m*f)))}</small></button>`).join('')}</div>`;
    row.onclick=e=>{const b=e.target.closest('[data-lv]');if(!b||el.classList.contains('out')||b.getAttribute('aria-pressed')==='true')return;row.querySelectorAll('[data-lv]').forEach(x=>x.setAttribute('aria-pressed',x===b));
      level(+b.dataset.lv);tx.data=say(now)+end;lvSaid();refresh();fade(6000)};el.classList.add('lv');el.append(row)}
  noteX(el,()=>{clearTimeout(el._a);clearTimeout(el._b);el.remove()});document.body.append(el);
  if(!row){fade(m>0&&o.undo?6000:3500);return}
  // Saved from the small timer window or another tab: the note waits until someone's looking. Above the podcast player when another one is starting.
  const go=()=>{if(document.hidden)return;document.removeEventListener('visibilitychange',go);if(el.isConnected&&!el._undone)fade(9000)};document.addEventListener('visibilitychange',go);go();setTimeout(noteLift)}
function noteLift(){const n=document.querySelector('.svnote:not(.mnnote)'),b=$('podbar');if(n&&b)n.style.bottom=innerHeight-b.getBoundingClientRect().top+8+'px'}
// What the page already said about the full time no longer holds once a lower level is picked.
function lvSaid(){if(/^Added /.test($('status').textContent))aSay('');const g=dGoal(),v=dayV(key(today()));if(/^Daily goal met/.test($('banner').textContent)&&v[0]+v[1]+v[2]<g)banner('')}
// Speed shows after 3 minutes of logged time, since the first minutes swing a lot. It is characters moved past, per logged minute.
function rStatus(){if(!rd)return;const ch=rd.chs,pg=Math.round(rd.pgA),at=rd.lv==null?rd.pos:rd.lv,pct=rd.meta.total?Math.min(100,Math.floor(at/rd.meta.total*100)):0,sp=rd.sec>=180?Math.round(ch/(rd.sec/60)):0;
  rRecPill(rd,$('rRec'));$('rPg').style.width=pct+'%';
  $('rStx').textContent=(rd.idle?'Paused after 5 minutes with no scrolling or mouse movement, and those 3 minutes were taken off. Scroll or press Resume to go on. · ':'')+
    `${pct}% · ${ch.toLocaleString()} characters · ${pg} page${pg===1?'':'s'}`+(sp?` · ${sp.toLocaleString()} a minute`:'')}
// Your place on the page: the first whole line showing, as its paragraph, the character it starts with and how far it sits from the page's
// edge. A new text size, full screen, 横書き / 縦書き or a resized window puts that line back where it was. rd.anS is the scroll position it
// belongs to, so the same place is used again until you scroll, and switching back and forth never moves you.
const rChars=el=>mnText(el).map.filter(([n,i])=>/\S/.test(n.nodeValue[i]));
const rCharAt=([n,i])=>{const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);return r.getBoundingClientRect()};
const rOff=()=>{const sc=$('rScr');return rd.pref.v?sc.scrollLeft:sc.scrollTop};
function rPlace(){const sc=$('rScr'),R=sc.getBoundingClientRect(),v=rd.pref.v,gap=b=>v?R.right-b.right:b.top-R.top;
  const past=el=>{const b=el.getBoundingClientRect();return v?b.left>=R.right:b.bottom<=R.top},L=rd.leaves;let a=0,z=L.length;while(a<z){const k=a+z>>1;if(past(L[k]))a=k+1;else z=k}
  for(;a<L.length;a++){const el=L[a];if(past(el))continue;const b=el.getBoundingClientRect(),m=rChars(el);if(!m.length)return{el,i:-1,d:gap(b)};
    let lo=0,hi=m.length;while(lo<hi){const k=lo+hi>>1;if(gap(rCharAt(m[k]))>=-1)hi=k;else lo=k+1}
    if(lo<m.length)return{el,i:lo,d:Math.max(0,gap(rCharAt(m[lo])))}}return null}
function rMark(){if(!rd||!rd.leaves.length||!$('rScr'))return;const o=rOff();if(!rd.an||!rd.an.el.isConnected||Math.abs(o-rd.anS)>2){rd.an=rPlace();rd.anS=rd.sp=o}}
function rKeep(){if(!rd||!rd.an||!rd.an.el.isConnected||!$('rScr'))return;const sc=$('rScr'),R=sc.getBoundingClientRect(),a=rd.an,v=rd.pref.v,m=a.i<0?[]:rChars(a.el),b=m[a.i]?rCharAt(m[a.i]):a.el.getBoundingClientRect();
  rd.reb=true;if(v)sc.scrollLeft+=b.right-R.right+a.d;else sc.scrollTop+=b.top-R.top-a.d;rd.anS=rd.sp=rOff()}
// While you scroll, the percentage and the thin bar follow the page, at most once a frame, found the same way as your place so the number
// doesn't change when you stop. Only what's shown moves: characters, pages and your saved place wait until you stop (rPos), and so do screen readers.
function rLive(){if(!rd)return;rd.fr=0;if(!rd.leaves.length||!$('rScr'))return;const o=rOff(),a=rd.an&&rd.an.el.isConnected&&Math.abs(o-rd.anS)<=2?rd.an:rPlace();if(a){if(rd.lv==null)$('rStx').setAttribute('aria-live','off');rd.lv=+a.el.dataset.c;rStatus();mPeekHold($('rdr'),rd)}}
function rPos(){if(!rd)return;const sc=$('rScr');cancelAnimationFrame(rd.fr);rd.fr=0;rd.lv=null;$('rStx').removeAttribute('aria-live');rMark();const best=rd.an&&rd.an.el;
  if(best){rd.pos=+best.dataset.c;if(rd.pos>rd.hi){const d=rd.pos-rd.hi;if(d<=RSKIP&&!rd.held&&!rd.idle){rd.chs+=d;mtBook(rd.hi,rd.pos);rd.mh=rd.pos}rd.hi=rd.pos}rd.meta.pos=rd.pos;vsPast(rd,'pos');clearTimeout(rd.ps);rd.ps=setTimeout(()=>rMetaPut(rd&&rd.meta).catch(()=>{}),1500);clearTimeout(rd.pn);rd.pn=setTimeout(()=>rPosWrite(),6000)}
  // Pages are screens of text moved forward through while logging. A jump of more than a few screens is a skip, not reading.
  const off=rd.pref.v?Math.abs(sc.scrollLeft):sc.scrollTop,pgs=rd.pref.v?sc.clientWidth:sc.clientHeight;if(rd.dHi==null||rd.reb){rd.dHi=off;rd.reb=false}else if(off>rd.dHi){if(off-rd.dHi<=pgs*4&&!rd.held&&!rd.idle)rd.pgA+=(off-rd.dHi)/pgs;rd.dHi=off}
  rStatus();mnBook()}
function rPosWrite(now){if(!rd)return;clearTimeout(rd.pn);if(posPut(rd.meta,rd.pos,'b')){rMetaPut(rd.meta).catch(()=>{});const j=$('rJump');if(j&&!j._t)j.hidden=true;if(now)posPush()}}
function rPosCheck(){if(!rd||!rd.leaves.length)return;const P=posNewer(rd.meta,rd.pos);if(!P)return;
  posTip('rJump','Your other device is further along. Go there',()=>{rd.pos=rd.p0=rd.hi=rd.meta.pos=P.p;rd.reb=true;rd.meta.pt=P.t;const at=[...rd.leaves].reverse().find(el=>+el.dataset.c<=P.p);if(at)at.scrollIntoView({block:'start',inline:'start'});rMetaPut(rd.meta).catch(()=>{})})}
async function rClose(){if(!rd)return;vsDone(rd.meta,'pos');const w=rd.meta.at0?null:fnBook();if(w&&w.at==='end'&&rd.mh===rd.hi&&!rd.held)mtBook(rd.hi,1e9);const met=mtLine(rd);dictAway();clearInterval(rd.tick);rCommit(true);rPosWrite(true);const m=rd.meta,s=rd.sec,added=Math.round(rd.done/60),lk=m.link&&st.bc.some(b=>b.t===m.link&&!b.st)?m.link:'';
  m.sec=(m.sec||0)+s;m.ch=(m.ch||0)+rd.chs;rsNote(rd);
  await rMetaPut(m).catch(()=>{});mnClear();rd.urls.forEach(u=>URL.revokeObjectURL(u));['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.removeEventListener(ev,rd.act));fsFill('');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});$('rdr').remove();rd=null;wcDrop(null);const v=vs;vsOff();opSave();if(!v||added)fnClose(m,w||{at:''},{m:added,to:lk,d:key(today()),k:'b',met});if(!v)mnAfter()}
// Full screen (F): fills the screen (the whole page, so popups and sheets show over the reader) and hides the bars. They come back when the pointer reaches the top or bottom edge.
function rFocus(on){const w=$('rdr');if(!w||!rd)return;on=on===undefined?!w.classList.contains('focus'):on;rMark();
  w.classList.toggle('focus',on);w.classList.remove('peek');rFsSay($('rFs'),on);rd.reb=true;
  if(on&&fsWin()){rd.fsOn=false;fsFill(getComputedStyle(w).backgroundColor)}else if(on){rd.fsOn=false;const R=document.documentElement;if(R.requestFullscreen&&!document.fullscreenElement)R.requestFullscreen().then(()=>{if(rd)rd.fsOn=true}).catch(()=>{})}else{rd.fsOn=false;fsFill('');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
  rKeep();$('rScr').focus({preventScroll:true})}
// Opening a saved book or manga puts its title in Now on the Titles tab if it isn't there (back from Library,
// or added again), and the reader counts the time toward it. Not when the student picked "Reading only" for this file,
// and not for a Wikipedia article.
function rNowLink(m,y){if(m.at0)return false;if(m.link&&st.bc.some(b=>b.t===m.link&&!b.st))return false;if(m.nolink||!m.title||/^wp:/.test(m.id||''))return false;
  const t=tagless(m.title),k=lnowKey(t);if(!k)return false;
  const e=m.drv&&drvList().find(e=>e.i===m.drv&&e.t);
  let b=e&&st.bc.find(b=>b.t===e.t)||st.bc.find(b=>!b.st&&ttNames(b).some(n=>n===m.title||lnowKey(n)===k))||st.bc.find(b=>!b.st&&ttNames(b).some(n=>!isVolT(n)&&(n.includes(m.title)||m.title.includes(n))))||st.bc.find(b=>b.st&&ttNames(b).some(n=>lnowKey(n)===k));
  // One manga volume counts pages (the reader fills them in), not volumes.
  if(!b){b={t,y,v:0,r:0};if(y==='Manga'&&isVolT(t)){b.u='pages';if(m.pages)b.v=m.pages}st.bc.unshift(b)}else if(b.st)delete b.st;m.link=b.t;refresh();return true}
function rLinkOpts(m,none){const now=nlTitles();const has=now.some(b=>b.t===m.link);
  return `<option value="">${none||"Don't count toward a title"}</option>`+tfOpts(m)+now.map(b=>`<option value="${esc(b.t)}"${b.t===m.link?' selected':''}>${esc(b.t)}</option>`).join('')+(m.title&&!now.some(b=>b.t===m.title)&&!tfRaw(m)?`<option value="+add">Add “${esc(m.title)}” to Titles</option>`:'')+(m.link&&!has?`<option value="${esc(m.link)}" selected>${esc(m.link)}</option>`:'')}
// op: the record of a book that was open when the app was closed in the background (reopen.js). It opens at its own line, with its timer going on.
async function rOpen(id,sp,op){if(opTwo())return;const o=op||{};opIn.add(o);opN++;try{await rOpen1(id,sp,op)}finally{opN--;opIn.delete(o)}}
async function rOpen1(id,sp,op){const w=vsTake(id);if(w)sp=w.sp;if(sp)posFresh();else if(!op)await posFresh();const m=(await rMetaAll()).find(x=>x.id===id),f=await rFileGet(id);if(op&&(op.x||!m||!f))return;if(op){m.pos=op.p||0;m.pt=Math.max(m.pt||0,op.at||0)}if(!m||!f){banner('That book is no longer saved in this browser. Open the file again.','stay');return}
  if(sp){m.at0={pos:m.pos||0,pt:m.pt};vsOn(sp)}
  const pref=rPref(),wrap=document.createElement('div');wrap.id='rdr';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Book reader');
  // Top: the timer, Save and where the time counts (the same group in every reader and player), then the book and how the page looks. Bottom: progress.
  wrap.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="rRec"></button><button type="button" class="prim" id="rX" aria-label="${sp?vsLab():'Save your reading time and close the book'}">${sp?vsLabH():'Save'}</button></span><b class="rttl" lang="ja">${esc(tagless(m.title||m.name))}</b>
    <span class="rtools"><button type="button" id="rSm" aria-label="Smaller text" title="Smaller text">A−</button><button type="button" id="rLg" aria-label="Larger text" title="Larger text">A+</button>${rFsH('rFs','Full screen (F)')}<button type="button" class="rmore" aria-label="More reader options" title="More reader options" aria-haspopup="true" aria-expanded="false">⋯</button>
    <div class="rmenu" hidden>${rSegH('rDir','Direction',[['v','縦書き','Vertical text'],['h','横書き','Horizontal text']],pref.v?'v':'h')}${rColH('rTh')}<label class="rmlink">Counts toward<select id="rLink" aria-label="Count reading time toward">${rLinkOpts(m,'Reading only')}</select></label></div></span></div>
    <div class="rscr${pref.v?' v':''}" id="rScr" tabindex="0"><div class="rtxt" id="rTxt" style="--rf:${pref.fs}px"><p class="mute">Opening…</p></div></div>
    <div class="rst" id="rSt"><i class="rpg" aria-hidden="true"><i id="rPg"></i></i><span id="rStx" role="status"></span></div><button type="button" class="posjump" id="rJump" hidden></button>`;
  document.body.append(wrap);rd={meta:m,pref,urls:[],leaves:[],sec:0,done:0,pos:m.pos||0,p0:m.pos||0,idle:false,held:!!sp,last:Date.now(),sid:'b'+Date.now(),d0:key(today()),chs:0,hi:m.pos||0,pgA:0,dHi:null};opIn.clear();
  if(op)op.on=1,Object.assign(rd,{sec:op.sec,done:op.done,held:!!op.held,chs:op.ch||0,hi:Math.max(op.hi||0,rd.pos),pgA:op.pg||0,p0:op.p0||0,sid:op.sid,d0:op.d0,got:op.got||{}});
  if(rNowLink(m,'Novel'))$('rLink').innerHTML=rLinkOpts(m,'Reading only');if(!m.at0)nlOpen(m.link);
  // Closed again, or stopped with × (op.x), before the book was ready: the rest of the opening stops here.
  const me=rd,off=()=>rd!==me||!!(op&&op.x)&&(rd=null,wrap.remove(),me.urls.forEach(u=>URL.revokeObjectURL(u)),true);
  try{const bk=await rEpub(f.buf),tx=$('rTxt');if(off())return;tx.innerHTML='';for(const it of bk.spine){if(!/html|xml/.test(it.t))continue;const s=await rChapter(bk,it,me.urls);if(off()){me.urls.forEach(u=>URL.revokeObjectURL(u));return}if(s)tx.append(s)}
    let c=0;rd.leaves=[...tx.querySelectorAll(RBLK)].filter(el=>!el.querySelector(RBLK)&&(el.textContent.trim()||el.querySelector('img')));
    for(const el of rd.leaves){el.dataset.c=c;c+=rCount(el)}m.total=c;await rCovFill(m,bk);if(off())return;if(!m.fp)m.fp='b'+fpHash((bk.title||'')+'|'+c+'|'+rd.leaves.length);drvNote(m);
    const P=posNewer(m,rd.pos);if(P&&P.p<=c){rd.pos=rd.p0=rd.hi=m.pos=P.p;m.pt=P.t;posTip('rJump','Picked up where you stopped on your other device.')}await rMetaPut(m).catch(()=>{});if(off())return;
    const at=[...rd.leaves].reverse().find(el=>+el.dataset.c<=rd.pos);if(sp&&!sp.tour)vsBook(sp,sp.s);else if(at&&rd.pos>0)at.scrollIntoView({block:'start',inline:'start'});
    if(op&&op.an&&rd.pos===op.p&&rd.leaves[op.an.l]){const a={el:rd.leaves[op.an.l],i:op.an.i,d:op.an.d},t0=rd.last,put=()=>{if(rd&&a.el.isConnected&&rd.last===t0){rd.an=a;rKeep()}};rStatus();put();
      // Pictures before your line take up their room once they load, and the bars settle at their height, which would push the line along.
      const im=[...tx.querySelectorAll('img')].filter(i=>!i.complete&&a.el.compareDocumentPosition(i)&2);Promise.all(im.map(i=>new Promise(k=>{i.onload=i.onerror=k}))).then(put);setTimeout(put,400)}rMark();setTimeout(()=>{if(rd)mnBook()},800)}
  catch(e){if(off())return;if(op){rd.urls.forEach(u=>URL.revokeObjectURL(u));wrap.remove();rd=null;op.on=0;return}$('rTxt').innerHTML=`<p>${esc(e.message||'This book could not be opened.')}</p>`}
  const sc=$('rScr');sc.focus();let st0;sc.addEventListener('scroll',()=>{if(rd){rd.sp=rOff();if(!rd.fr)rd.fr=requestAnimationFrame(rLive)}clearTimeout(st0);st0=setTimeout(rPos,250)});
  sc.addEventListener('wheel',e=>{if(rd&&rd.pref.v&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){sc.scrollLeft-=e.deltaY;e.preventDefault()}},{passive:false});
  // Keys work while the page has focus, not while typing in a box or with a card editor open.
  rd.act=e=>{if(!rd)return;const tg=e.target,typing=tg&&(/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)||tg.isContentEditable);
    if(e.type==='keydown'&&!typing&&!document.querySelector('.lscrim')&&(tg===document.body||$('rdr').contains(tg))&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const pg=rd.pref.v?sc.clientWidth*.9:sc.clientHeight*.9,f=['ArrowLeft','PageDown',' '].includes(e.key)?1:['ArrowRight','PageUp'].includes(e.key)?-1:0;
      if(f&&!(e.key===' '&&!rd.pref.v)&&tg.tagName!=='BUTTON'){e.preventDefault();rd.pref.v?sc.scrollBy({left:-f*pg}):sc.scrollBy({top:f*pg})}
      if(e.key==='f'||e.key==='F'){e.preventDefault();rFocus()}else if(e.key==='Escape'&&!dPop){if(wrap.classList.contains('focus'))rFocus(false);else rClose()}}
    mPeek(wrap,rd,e);
    rd.last=Date.now();if(rd.idle){rd.idle=false;rStatus()}};
  ['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,rd.act,{passive:ev!=='keydown'}));
  rd.tick=setInterval(()=>{if(!rd)return;const live=document.visibilityState==='visible'&&!rd.held;if(live&&Date.now()-rd.last>RIDLE*1000){if(!rd.idle){rd.idle=true;rd.sec=Math.max(rd.done,rd.sec-RHOLD);rStatus()}return}
    if(live){rd.sec++;if(rd.sec-rd.done>=60+RHOLD)rCommit(false);rStatus()}},1000);
  $('rX').onclick=rClose;rMenuBind(wrap);$('rFs').onclick=()=>rFocus();document.addEventListener('fullscreenchange',()=>{if(rd&&!document.fullscreenElement&&wrap.classList.contains('focus')&&rd.fsOn)rFocus(false)});rTheme(wrap,'rTh');rSegBind('rTh',v=>rTheme(wrap,'rTh',v));$('rRec').onclick=()=>{if(rd.idle){rd.idle=false;rd.last=Date.now()}else rd.held=!rd.held;rStatus()};
  const fs=d=>{rd.pref.fs=Math.max(14,Math.min(40,rd.pref.fs+d));rMark();$('rTxt').style.setProperty('--rf',rd.pref.fs+'px');rKeep();rPrefSet(rd.pref)};$('rSm').onclick=()=>fs(-2);$('rLg').onclick=()=>fs(2);
  rSegBind('rDir',x=>{rMark();rd.pref.v=x==='v';rPrefSet(rd.pref);sc.classList.toggle('v',rd.pref.v);rKeep()});
  // The window changing size (full screen too, a moment after the switch) lays the page out again.
  const rz=()=>{if(!wrap.isConnected)return removeEventListener('resize',rz);if(rd&&rd.sp!=null&&Math.abs(rd.sp-rd.anS)>2)return;rKeep()};addEventListener('resize',rz);
  rTfOpen(rd,wrap,'Novel',()=>rLinkOpts(m,'Reading only'),'#rLink',rMetaPut);
  $('rLink').onchange=e=>{let v=e.target.value;if(tfTap(m,v))return;if(v==='+add'){const t=tagless(m.title);st.bc.unshift({t,y:'Novel',v:0,r:0});v=t;nlSet(t);refresh();banner(`Added ${t} to Titles.`)}m.link=v||null;m.nolink=!v;rMetaPut(m).catch(()=>{});$('rLink').innerHTML=rLinkOpts(m,'Reading only')};
  rStatus()}
// One chooser takes every kind of file (EPUB, CBZ, ZIP, page images, .mokuro). Phones hide files the accept list doesn't name,
// so it lists the comic-book types too, and application/octet-stream for pickers that don't know .cbz.
const R_ACC='.epub,.cbz,.zip,.mokuro,application/epub+zip,application/zip,application/x-zip-compressed,application/x-cbz,application/vnd.comicbook+zip,application/octet-stream,image/jpeg,image/png,image/webp,image/gif,image/avif';
// This device (in + Add > Read a file, and on a card's Add file) opens the device's file chooser straight away. Any number of files can be
// picked at once. Page images picked together, with their .mokuro file, make one volume. Files stay in this browser.
// t: the title whose Add file was pressed. The file joins that card, as one picked from Google Drive does.
function rDevPick(t){let i=$('rDevIn');if(!i){i=document.createElement('input');i.type='file';i.id='rDevIn';i.multiple=true;i.hidden=true;
    i.accept=R_ACC;i.onchange=()=>{const fs=[...i.files];i.value='';if(fs.length)rFilesIn(fs,i._t)};document.body.append(i)}
  i._t=typeof t==='string'?t:'';i.click()}
// Dragging files and folders from the computer onto Titles (its + Add sheet can be open) adds them too. Drops of files anywhere else do nothing,
// where Chrome would leave the app to open the file. Something dragged from a web page, or from the app itself, isn't a file from the computer.
const rDropOn=()=>!matchMedia('(pointer:coarse)').matches;
{let own=false,off=0;const files=e=>{const t=e.dataTransfer?[...e.dataTransfer.types]:[];return!own&&t.includes('Files')&&!t.includes('text/html')&&!(e.target.closest&&e.target.closest('input[type=file]'))},
    ok=()=>!lnAsking&&!$('p-library').hidden&&!document.querySelector('#ytw,#scw,#mgr,#rdr')&&[...document.querySelectorAll('.lscrim:not([hidden])')].every(s=>s.querySelector('#lfiles')),
    mark=on=>{clearTimeout(off);document.body.classList.toggle('dropin',on);if(on)off=setTimeout(()=>mark(false),400)};
  document.addEventListener('dragstart',()=>{own=true});document.addEventListener('dragend',()=>{own=false});
  document.addEventListener('dragover',e=>{if(!files(e))return;e.preventDefault();const y=ok();e.dataTransfer.dropEffect=y?'copy':'none';mark(y)});
  document.addEventListener('drop',async e=>{if(!files(e))return;e.preventDefault();mark(false);if(!ok())return;
    // The entries have to be taken before the first wait: the browser empties the drop after that.
    const es=[...e.dataTransfer.items].map(i=>i.kind==='file'&&i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),fs=[...e.dataTransfer.files],path=new Map();
    document.querySelectorAll('.lscrim').forEach(s=>s._close&&s._close());
    if(es.some(x=>x.isDirectory)){banner('Looking through the folder…','stay');fs.length=0;
      const walk=async x=>{if(/^(\.|__MACOSX$)/.test(x.name))return;if(x.isFile){const f=await new Promise((k,no)=>x.file(k,no));fs.push(f);const p=x.fullPath.replace(/^\//,'');if(p.includes('/'))path.set(f,p);return}
        const rd=x.createReader();for(;;){const l=await new Promise((k,no)=>rd.readEntries(k,no));if(!l.length)break;for(const y of l)await walk(y)}};
      try{for(const x of es)await walk(x)}catch(x){banner("That folder couldn't be read.",true);return}banner('')}
    if(fs.length||path.size||es.length)rFilesIn(fs,'',path)})}
// The volumes in dropped folders. l: page images as {f, p: path}. Folders inside a folder are volumes of their own, unless the pages also sit beside them or
// they look like chapters (第1話, ch 3, or only a number with fewer than 100 pages), which make one volume together.
function rSets(l){const d=nmDirs(l.map(x=>x.p)).length,sub=new Map(),here=[];for(const x of l){const a=x.p.split('/');if(a.length-1===d)here.push(x);else{if(!sub.has(a[d]))sub.set(a[d],[]);sub.get(a[d]).push(x)}}
  const ch=[...sub].filter(([n,v])=>/\d\s*話|^(ch|chap|chapter|ep|episode)[\s._-]*\d/i.test(n)||noName(n)&&!/^(第|v)|巻/i.test(n)&&v.length<100).length;
  return sub.size<2||here.length>1||ch*2>=sub.size?[l]:[...sub.values()].flatMap(rSets)}
// The volumes in a ZIP picked on this device, as jobs for rFilesIn, or null for a ZIP that is one volume. Only its table of contents is read here, and later
// one volume at a time. Volumes are folders with their own .mokuro file (mVols, the same as a series ZIP in Drive), folders named as volumes, or CBZ and EPUB
// files packed together. Chapters stay together, and so does a textbook from Grammar, which is one title.
async function rZipVols(f,at){const src={f,z:f.size},base=at.split('/').pop();if(Object.values(GKB).some(B=>base.normalize('NFC').startsWith(B.n)))return null;
  let ix=null;try{ix=await drvZipIndex(src)}catch(x){}if(!ix)return null;const all=ix.ents.map(x=>x.n).filter(n=>!/(^|\/)(__MACOSX|\.)/.test(n)),names=mNames({names:all}),P=n=>at+'/'+n;
  const zv=v=>{const dirs=nmDirs(v.names.map(P));return{k:'m',zv:[src,ix,v],dirs,at:dirs.slice().reverse().join('/'),nm:dirs[0]}};
  if(!names.length){const l=all.filter(n=>/\.(cbz|zip|epub)$/i.test(n)).sort(mNat);return l.length?l.map(n=>({k:/\.epub$/i.test(n)?'b':'m',zf:[src,ix,n],nm:n.split('/').pop(),at:P(n).replace(RD_EXT,''),dirs:nmDirs([P(n)]),mk:all.find(m=>/\.mokuro$/i.test(m)&&m.replace(/\.mokuro$/i,'')===n.replace(RD_EXT,''))})):null}
  const vs=mVols({names:all},names);if(vs)return vs.map(zv);
  const sets=rSets(names.map(n=>({p:P(n),n}))).map(l=>({names:l.map(x=>x.n),base:nmDirs(l.map(x=>x.p))[0],mk:null}));if(sets.length<2)return null;
  const no=sets.map(s=>nmNum(s.base)||(isVolT(s.base)?volOf(tagless(s.base)):0));
  return new Set(no).size===no.length&&!no.includes(0)&&(sets.every(s=>/第?\s*\d+\s*巻|(^|[^a-z])v(ol(ume)?)?[.\s_-]*\d/i.test(s.base.normalize('NFKC')))||names.length/sets.length>=80)?sets.map(zv):null}
// Every EPUB, CBZ and ZIP picked is added, one after another so only one is in memory at a time, and loose page images make one volume.
// Each gets a card in Reading now with Read on it. Only a file added from a card's Add file opens by itself.
// to: the title whose Add file was pressed. path: where each file sits in the folders that were dropped.
async function rFilesIn(fs,to,path){const P=f=>path&&path.get(f)||f.name,is=re=>fs.filter(f=>re.test(f.name)).sort((a,b)=>mNat(P(a),P(b))),ims=is(MIMG),mks=is(/\.mokuro$/i),up=p=>p.replace(/\/?[^/]*$/,''),
    jobs=is(/\.epub$/i).map(f=>({k:'b',f})).concat(is(/\.(cbz|zip)$/i).map(f=>({k:'m',f,at:P(f).replace(RD_EXT,''),dirs:nmDirs([P(f)])}))),loose=ims.filter(f=>P(f)===f.name),packed=ims.filter(f=>P(f)!==f.name),tops=new Map();
  if(loose.length)jobs.push({k:'m',ims:loose,dirs:[],at:''});for(const f of packed){const t=P(f).split('/')[0];if(!tops.has(t))tops.set(t,[]);tops.get(t).push({f,p:P(f)})}
  for(const l of [...tops.values()].flatMap(rSets)){const dirs=nmDirs(l.map(x=>x.p));jobs.push({k:'m',ims:l.map(x=>x.f),dirs,at:dirs.slice().reverse().join('/')})}
  if(!jobs.length){banner(fs.some(f=>P(f)!==f.name)||!fs.length?'No books or manga pages were found in that folder.':"That isn't a file the app can open. Pick an EPUB, a CBZ or ZIP, or page images.",true);return}
  const skip=fs.filter(f=>P(f)===f.name).length-loose.length-mks.filter(f=>P(f)===f.name).length-jobs.filter(j=>j.f&&P(j.f)===j.f.name).length;
  // A ZIP of several volumes is taken apart, like a folder of them.
  for(const j of jobs.filter(j=>j.f&&j.k==='m')){const l=await rZipVols(j.f,j.at);if(l)jobs.splice(jobs.indexOf(j),1,...l)}
  // A .mokuro file goes with the volume of the same name, or else with the page images, or with the only volume picked.
  let off=0;{const key=p=>lnowKey(p.split('/').pop()),vs=jobs.filter(j=>j.k==='m');for(const f of mks){const p=P(f).replace(/\.mokuro$/i,''),j=vs.find(j=>j.at===p)||vs.find(j=>!j.mf&&j.at&&key(j.at)===key(p))||vs.find(j=>j.ims&&!j.mf&&(j.at===up(p)||!j.at))||(vs.length===1&&!vs[0].mf?vs[0]:null);if(j)j.mf=f;else off++}}
  const N=jobs.length,got=[],bad=[],nm=j=>j.nm||(j.f?j.f.name:j.dirs[0]||'the page images');lnAsking=true;
  try{for(const [i,j] of jobs.entries()){if(N>1||j.ims)banner(N>1?`Adding ${i+1} of ${N}…`:`Packing ${j.ims.length} pages…`,'stay');
      try{if(j.zv||j.zf)await rZipGet(j);got.push(await(j.k==='b'?rAddBook(j):rAddManga(j)))}
      catch(x){const full=x&&x.name==='QuotaExceededError';bad.push([nm(j),full?'This browser is out of room. Remove a book or manga and try again.':(x&&x.message)||'That file could not be opened.']);if(full){bad.push(...jobs.slice(i+1).map(j=>[nm(j),'']));break}}}
    banner('');const card=to&&got.length===1&&st.bc.find(b=>b.t===to&&KIND(b.y)===(got[0].k==='b'?'book':'manga'));
    if(card)rName(got[0],nmVol(card.t,got[0].v));else await rAskNames(got);
    const seen=await rCards(got,card);refresh();
    const lb=new Set(nlSplit().lib.map(e=>e[0].t)),to2=got.some(g=>lb.has(g.m.link))?'My library':'Now',ts=got.map(g=>tagless(g.m.title)),nw=got.length-seen,q=l=>l.length<2?l[0]:l.slice(0,-1).join(', ')+' and '+l[l.length-1];
    const msg=[nw?nw===1&&got.length===1?`Added ${ts[0]} to ${to2}.`:`Added ${nw} ${nw===1?'title':'titles'} to ${to2}.`:'',seen?got.length===1?`${ts[0]} is already on Titles.`:`${seen} ${seen===1?'was':'were'} already on Titles.`:'',
      bad.length?N===1?bad[0][1]:`Couldn't add ${q(bad.map(b=>b[0]))}.${bad.length===1||!bad[bad.length-1][1]||/out of room/.test(bad[bad.length-1][1])?' '+(bad.find(b=>/out of room/.test(b[1]))||bad[0])[1]:''}`:'',skip&&got.length?`Skipped ${skip} that ${skip===1?"isn't a CBZ, ZIP or EPUB file":"aren't CBZ, ZIP or EPUB files"}.`:'',off?`Couldn't tell which volume ${off===1?'a .mokuro file goes':off+' .mokuro files go'} with. Pick each one together with its volume.`:''].filter(Boolean).join(' ');
    if(nw&&!card)nlGo(to2==='Now'?'now':'lib');
    if(card&&!bad.length){(got[0].k==='b'?rOpen:mOpen)(got[0].m.id);return}
    const sv=got.filter(sdCan),z=sv.reduce((t,g)=>t+sdSize(g.m),0);banner(msg,!got.length||(bad.length||skip||off?'stay':false),nw&&sv.length&&z?[`Save to my Drive (${sdMb(z)})`,()=>sdGo(sv)]:null)}
  finally{lnAsking=false;readDraw()}}
// Reads one volume out of its ZIP: its pages and .mokuro file, or the CBZ or EPUB packed in it.
async function rZipGet(j){const one=(n,z)=>({name:n.split('/').pop(),arrayBuffer:async()=>{const d=await z.get(n);if(!d)throw new Error('A page of '+j.nm+' could not be read.');return d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)},text:async()=>new TextDecoder().decode(await z.get(n))});
  if(j.zv){const [s,ix,v]=j.zv,z=await drvVolZip(s,ix,v);j.ims=v.names.map(n=>one(n,z));j.as=nmPick(j.dirs).replace(/[\\/:*?"<>|]/g,' ');if(v.mk&&!j.mf)j.mf=one(v.mk,z);return}
  const [s,ix,n]=j.zf,z=await drvVolZip(s,ix,{names:[n],mk:j.mk,base:j.nm});j.f=new File([await z.get(n)],j.nm);if(j.mk&&!j.mf)j.mf=one(j.mk,z)}
// Both save the file in this browser and give {m: its record, k, v: the volume number in a name that is only a number, no: there's no title in it, old}.
async function rAddBook({f}){const buf=await f.arrayBuffer(),bk=await rEpub(buf),id=f.name+'|'+f.size,old=(await rMetaAll().catch(()=>[])).find(x=>x.id===id),base=f.name.replace(RD_EXT,'');
  const m=old||{id,name:f.name,title:bk.title||base,pos:0,total:0,sec:0,ch:0};m.opened=Date.now();await rCovFill(m,bk);await rFilePut({id,buf});await rMetaPut(m);
  return{m,k:'b',f:base,v:nmNum(base),w:'file',no:!old&&!bk.title&&noName(base),old:!!old}}
async function rAddManga({f,ims,mf,dirs,as}){
  // Loose pages are named by what their names share (すうとタイちゃん_1.jpg, _2.jpg… make すうとタイちゃん). Their numbers are pages, not volumes.
  const pre=ims&&ims.map(f=>f.name.replace(/\.[^.]+$/,'')).reduce((a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,i)}).replace(/[\s_\-.(（0-9０-９]*$/,'');
  const zf=f||new File([await mZip(ims)],(as||(mf?mf.name.replace(/\.mokuro$/i,''):dirs[0]||(pre.length>1?pre:ims[0].name.replace(/\.[^.]+$/,''))))+'.cbz');
  const buf=await zf.arrayBuffer(),z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that file.');
  let mk=null;if(mf){try{mk=JSON.parse(await mf.text())}catch(x){throw new Error("That .mokuro file couldn't be read.")}}else mk=await mkInZip(z);
  const id=zf.name+'|'+zf.size,old=(await mMetaAll().catch(()=>[])).find(x=>x.id===id),base=zf.name.replace(RD_EXT,''),t=nmPick([mk&&mk.volume,...(ims?dirs:[base]),mk&&mk.title,...(ims?[mf&&base,pre.length>1&&pre]:[...nmDirs(names),...dirs])]);
  const m=old||{id,name:zf.name,title:t||base,page:0,pages:names.length,sec:0,ch:0,ocr:{}};if(mk)m.mk=mk;m.opened=Date.now();if(!m.cov)m.cov=await rdCover(z,names[0])||'';
  await mFilePut({id,buf});await mMetaPut(m);return{m,k:'m',f:base,v:ims&&!dirs[0]?0:nmNum(base),w:ims?dirs[0]?'folder':'':'file',no:!old&&!t,old:!!old}}
const rName=(g,t)=>{if(g.no)g.m.title=t.slice(0,120)};
// Files with no title in them. Volumes picked together (001.cbz to 005.cbz) are asked about once. Closing the question keeps the number as the title.
async function rAskNames(got){const no=got.filter(g=>g.no),set=no.filter(g=>g.k==='m'&&g.v);
  for(const l of [...(set.length>1?[set]:[]),...no.filter(g=>set.length<2||!set.includes(g)).map(g=>[g])]){const a=await ttAsk(l[0].k,l.map(g=>g.f),l[0].v,l[0].w);if(a)l.forEach(g=>rName(g,a.v||l.length>1?a.t+' '+(l.length>1?g.v:a.v):a.t))}}
// Puts each file on a card in Reading now: the one its card was picked for, one named like it that has no file yet, or a new one, in volume order with
// the first on top. Returns how many were there already.
async function rCards(got,card){let seen=0;const all=(await rMetaAll().catch(()=>[])).map(m=>({m,k:'b'})).concat((await mMetaAll().catch(()=>[])).map(m=>({m,k:'m'}))),dl=drvList();
  for(const g of got.slice().reverse()){const {m,k}=g,t=tagless(m.title).slice(0,120),kd=k==='b'?'book':'manga',mine=st.bc.filter(x=>KIND(x.y)===kd),on=m.link&&mine.find(x=>x.t===m.link);
    if(on&&!card){if(on.st)delete on.st;else if(g.old)seen++;continue}
    const h={m:{title:m.title,name:m.name},k};let x=card||mine.find(x=>ttSame(x,t))||mine.find(x=>!x.st&&rdCould(x,{n:t})&&lnFile(x,[h],[])&&!lnFile(x,all.filter(o=>o.m.id!==m.id),dl));
    if(!x)st.bc.unshift(x={t,y:k==='b'?'Novel':'Manga',v:0,r:0});delete x.st;delete m.nolink;m.link=x.t;const a=all.find(o=>o.m.id===m.id);if(a)a.m=m;await(k==='b'?rMetaPut(m):mMetaPut(m)).catch(()=>{})}
  save();return seen}
// What is this manga called? names: the files' names. Resolves to {t: the title, v: the volume or 0}, or null when it's closed.
// w: 'file' or 'folder', or '' for loose pages. 'card': a title's own ⋯ menu (ttEdit), filled in with the name it has, unless that's only a number.
// check(title): what's wrong with it, shown under the box, or ''. A space keeps the sheet open with nothing said.
// Titles in Reading now with no file yet are listed until something is typed, then what AniList and Google Books have by that name.
async function ttAsk(k,names,v,w='file',check){const bk=k==='b',set=names.length>1,card=w==='card',was=card?names[0]:'',bare=!card||!!k&&noName(was),kd=bk?'book':'manga',all=(await(bk?rMetaAll():mMetaAll()).catch(()=>[])).map(m=>({m,k})),now=(bare?st.bc:[]).filter(x=>!x.st&&KIND(x.y)===kd&&!noName(x.t)&&!lnFile(x,all,drvList())&&(!set||!isVolT(x.t))).slice(0,4).map(x=>({t:x.t,c:x.c,sub:'On Titles'}));
  return new Promise(res=>{let out=null,hits=now,tm,seq=0;const q=i=>sh.el.querySelector(i);
    const sh=lsheet(`<h3>${card?'Change the title':`What ${set?`are these ${names.length} volumes`:`is this ${kd}`} called?`}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0 0 10px"${card?' hidden':''}>${card?'':!w?'The page images only have numbers for names.':`The ${w}${set?'s are':' is'} named ${esc(names[0])}${set?' to '+esc(names[names.length-1]):''}.`}</p>
      <input id="nt" placeholder="Title" aria-label="Title" autocomplete="off" maxlength="120" value="${bare?'':esc(was)}"><p class="small" id="nw" role="alert" style="margin:6px 0 0;color:var(--red)" hidden></p><div id="nr" aria-live="polite"></div>${set||!bare?'':`<div class="lform2" style="margin-top:10px"><label>Volume (optional)<input id="nv" inputmode="numeric" value="${v||''}"></label></div>`}<button class="prim" id="ngo" style="width:100%;margin-top:14px">Save</button>`,
      (e,close)=>{const b=e.target.closest('[data-n]');if(b){const h=hits[+b.dataset.n];seq++;clearTimeout(tm);q('#nt').value=bare||!isVolT(was)?h.t:nmVol(h.t,volOf(was));if(q('#nv')&&isVolT(h.t))q('#nv').value='';hits=[];draw();return q('#ngo').focus()}
        if(e.target.id!=='ngo')return;const t=q('#nt').value.trim();if(!t){q('#nt').classList.add('bad');return q('#nt').focus()}const v=q('#nv')&&!(card&&t===was)?parseInt(q('#nv').value.normalize('NFKC'),10)||0:0,no=check?check(v?t+' '+v:t):'';if(no){q('#nw').textContent=no;q('#nw').hidden=!no.trim();return}out={t,v};close()},()=>res(out));
    const draw=()=>{q('#nr').innerHTML=hits.map((h,i)=>`<button type="button" class="lres" data-n="${i}">${coverHTML(h.t,h.c)}<span><b lang="ja">${esc(h.t)}</b><br><span class="mute small">${esc(h.sub||'')}</span></span></button>`).join('')};draw();
    const find=async()=>{const s=q('#nt').value.trim(),my=++seq;if(s.length<2){hits=s?[]:now;return draw()}if(!k)return;const z=()=>[];let l=(await alSearch(s,'MANGA').catch(z)).filter(h=>KIND(h.y)===kd);if(!l.length)l=(await gbSearch(s).catch(z)).filter(h=>KIND(h.y)===kd);
      if(my!==seq||!sh.el.isConnected)return;hits=l.slice(0,4);draw()};
    if(card&&!bare)setTimeout(()=>q('#nt')&&q('#nt').select(),40);q('#nt').oninput=()=>{q('#nt').classList.remove('bad');q('#nw').hidden=true;clearTimeout(tm);tm=setTimeout(find,450)};q('#nt').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();q('#ngo').click()}}})}
if($('jrCopy'))$('jrCopy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText($('jrMeta').textContent);ok=true}catch(e){}$('jrMsg').textContent=ok?'Copied.':'Select the text above and copy it.'};

window.addEventListener('pagehide',()=>{if(rd){rCommit(true);rPosWrite(true);rMetaPut(rd.meta).catch(()=>{})}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(rd){rsNote(rd);rPosWrite(true)}if(mg){rsNote(mg);mPosWrite(true)}}});
window.posPulled=()=>{rPosCheck();if(mg)mPosCheck();readDraw()};
