// ---------- Immersion tab: Read, Watch and Listen ----------
// Read holds free texts by level (your own files live on Titles, readtab.js). Aozora Bunko works and Japanese Wikipedia
// articles are turned into a small EPUB in the browser and open in the book reader, so reading time, characters and
// page sync work as for any book. YouTube plays in YouTube's own embedded player and podcasts play from their own
// audio links; time counts toward Listening while they play. Sites whose terms don't allow showing their text here
// open in a new tab with the timer running. Tadoku picture books open in the manga reader (tdkRead), and their
// read-aloud audio plays in Listen from Tadoku's site, unchanged and credited (CC BY-NC-ND 4.0). The list of recommendations is src/catalog.json.
const IMM=__CATALOG__;
const AZ_RAW='https://raw.githubusercontent.com/aozorahack/aozorabunko_text/0984f7dc18a2270bdfd2ff99bf14fd1b3ebb4f65/';
// Every item has a JLPT level, 5 for N5 down to 1 for N1, plus 6 (N6) for titles marked below N5 or complete beginner and 0 (N0) for
// titles marked native. Levels come from what the video, playlist or site title says, except books with a Natively level (nl), which sit at the JLPT level Natively gives (L0-12 N5, L13-19 N4, L20-26 N3, L27-33 N2, L34-40 N1, L41+ N0; Tadoku books at L0 go in N6). Each section lists N6 first and N0 last, and opens the levels that fit
// the student's stage. Jeff's own picks come first in each level; the rest are extras from Tofugu and other lists.
// Tadoku books are ordered by their Natively level (nl), easiest first.
function imPref(){let p={};try{p=JSON.parse(localStorage.getItem(STORE+'-imm')||'{}')}catch(e){}return p}
function imPrefSet(o){try{localStorage.setItem(STORE+'-imm',JSON.stringify(Object.assign(imPref(),o)))}catch(e){}}
const imMine=()=>{const s=curStage();return s<=0?[6,5]:s===1?[5,4]:s===2?[3]:s===3?[2]:[1]};
const onList=t=>st.bc.some(b=>b.t===t)||(st.finished||[]).some(f=>f[2]===t);
// Finished marks: one per item, kept in this browser. A value of 0 means the student took the mark off, so it isn't set again by itself.
const imKey=x=>x.id||'t:'+x.t;
const imDoneAll=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-done')||'{}')}catch(e){return{}}};
function imDoneSet(k,on){const d=imDoneAll();d[k]=on?Date.now():0;try{localStorage.setItem(STORE+'-done',JSON.stringify(d))}catch(e){}}
function imDoneAuto(k){if(!(k in imDoneAll()))imDoneSet(k,true)}
const imIsDone=x=>!!imDoneAll()[imKey(x)];
// Sources that never end (news sites, other websites, podcast shows) get no check mark: there's nothing to finish.
// Their own videos and episodes, and every book, story and article, keep theirs.
const imOngoing=x=>!!(x&&(x.ong||x.k==='pod'));
const imCk=x=>{if(imOngoing(x))return '';const d=imIsDone(x);return `<button type="button" class="imck${d?' on':''}" data-done="${esc(imKey(x))}" aria-pressed="${d}" aria-label="${d?'Finished. Tap to take the mark off':'Mark as finished'}" title="${d?'Finished':'Mark as finished'}">✓</button>`};
const imCls=x=>!imOngoing(x)&&imIsDone(x)?' isdone':'';
const imSub=x=>`<div class="mute small">${esc(x.n||'')}</div>`;
function imRow(x,saved){const by=x.a?` <span class="mute small">${esc(x.a)}</span>`:'';
  if(x.k==='az'){const m=saved.get('az:'+x.id),P=m&&m.fp&&(st.pos||{})[m.fp];let pct=0;if(m&&m.total){let p=m.pos||0;if(P&&(+P.t||0)>(m.pt||0))p=P.p;pct=Math.min(100,Math.floor(p/m.total*100))}
    if(pct>=99)imDoneAuto(imKey(x));
    return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<div class="rdb"><b>${esc(x.t)}${by}</b><div class="mute small">Aozora Bunko · ${esc(x.n||'')}${pct?` · ${pct}% read`:''}</div>${pct?`<div class="lbar"><i style="width:${pct}%"></i></div>`:''}</div>
    <span class="rdbtn"><button type="button" class="out" data-azo="${esc(x.id)}">Read</button>${lbxFor(x.id)?`<button type="button" data-azl="${esc(lbxFor(x.id).id)}">Listen</button>`:''}</span></div>`}
  if(x.k==='tdk'){const p=tdkPos()[x.id]||{};if(p.done)imDoneAuto(x.id);const dn=imIsDone(x);
    return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<img class="tdkcv" src="${TDK+x.cv}" alt="" loading="lazy" referrerpolicy="no-referrer"><div class="rdb"><b>${esc(x.t)}</b><div class="mute small">Tadoku · ${esc(x.n)}${x.web?" · On Tadoku's site":''}${dn?' · Finished':p.o?' · Opened':''}</div></div>
    <span class="rdbtn"><button type="button" class="out" data-tdkm="${esc(x.id)}">Read</button></span></div>`}
  if(x.k==='tdka'){const b=x.b0,g='tdk:'+b.id,P=epPos()[g]||{},q=tdkPos()[b.id]||{};if(P.done||b.yv&&imDoneAll()['ytv:'+b.yv])imDoneAuto(x.id);const dn=imIsDone(x);
    return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<img class="tdkcv" src="${TDK+b.cv}" alt="" loading="lazy" referrerpolicy="no-referrer"><div class="rdb"><b>${esc(b.t)}</b><div class="mute small">Tadoku · ${esc(b.n)}${dn?' · Finished':P.t||q.l?' · Started':''}</div></div>
    <span class="rdbtn"><button type="button" class="out" data-tdkl="${esc(b.id)}"${b.yv?' title="Tadoku\'s video of the book: the pages turn as it is read"':''}>Play</button></span></div>`}
  if(x.k==='yt'){if(!x.ch&&!x.pl)return `<div class="rdrow imrow"><div class="rdb"><b>${esc(x.t)}</b>${imSub(x)}</div>
    <span class="rdbtn"><button type="button" data-ytgo="${esc(x.id)}">YouTube</button></span></div>`;
    const open=imPref().ytch===x.id;return `<div class="podshow"><button type="button" class="podh" data-ytch="${esc(x.id)}" aria-expanded="${open}"><span class="rdb"><b>${esc(x.t)}</b>${imSub(x)}</span><span class="podar" aria-hidden="true">›</span></button><div class="podeps ytvs" id="yv-${esc(x.id)}"${open?'':' hidden'}></div></div>`}
  if(x.k==='pod'){const open=imPref().pod===x.id;return `<div class="podshow${imCls(x)}"><div class="podrow">${imCk(x)}<button type="button" class="podh" data-podt="${esc(x.id)}" aria-expanded="${open}"><span class="rdb"><b>${esc(x.t)}</b>${imSub(x)}</span><span class="podar" aria-hidden="true">›</span></button></div><div class="podeps" id="pe-${esc(x.id)}"${open?'':' hidden'}></div></div>`}
  return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<div class="rdb"><b>${esc(x.t)}${by}</b>${imSub(x)}</div><span class="rdbtn"><button type="button" data-imgo="${esc(x.id)}">Open</button></span></div>`}
const WPBOX=`<div class="imwp"><b>Japanese Wikipedia</b><div class="mute small">Search for any topic. The article opens in the book reader, so time and characters count like a book.</div>
  <div class="imwpf"><input id="wpQ" type="search" placeholder="Search Wikipedia" aria-label="Search Japanese Wikipedia" enterkeyhint="search"><button type="button" id="wpGo">Search</button><button type="button" id="wpRand">Random</button></div><div id="wpRes"></div></div>`;
// Watch and Listen share one tab: videos, podcasts and read-aloud books by level. All of it counts toward Listening.
const imSec=s=>s==='listen'?'watch':s||'read';
// The level a title states, like N4, N5/N4 or N3-N4. A range sits at its harder level, before titles that state only that level.
const imStated=x=>{const m=String(x.t||'').match(/N[0-6]/g);if(!m)return null;const v=m.map(z=>+z[1]);return{hi:Math.min(...v),lo:Math.max(...v)}};
// The kinds inside a level, in the order they show after the Tadoku books and YomuJP articles: [kind, heading, one, more].
// Things a student can finish come first, and sources that never end (websites) come last.
const IM_KINDS=[['az','Aozora Bunko stories','story','stories'],['yt','YouTube channels','channel','channels'],['pod','Podcasts','show','shows'],['link','Websites','site','sites']];
const imOrd=x=>{const s=imStated(x);return s?(s.lo>s.hi?0:1):2};
async function imLevels(sec){const box=$('im-'+sec+'-lv');if(!box)return;const av=sec==='watch',list=av?IMM.watch.concat(IMM.listen):IMM[sec],mine=imMine(),openSet=imPref()['open1-'+sec];
  const saved=sec==='read'?new Map((await rMetaAll().catch(()=>[])).filter(m=>m.az).map(m=>[m.id,m])):new Map();
  const wq=$('wpQ')&&$('wpQ').value;
  const grp=imPref().grp||[],gOpen=g=>grp.includes(g)?' open':'';
  const cnt=pre=>`<span class="mute small imcnt" data-pre="${pre}">${pre}</span>`;
  // Listen also lists the Tadoku books that Tadoku reads aloud, as its videos with the pages turning. They count on the listening timer.
  const tdl=av?IMM.read.filter(x=>x.k==='tdk'&&(x.yv||!x.na&&x.au)).map(b=>({id:'tdka:'+b.id,k:'tdka',lv:b.lv,nl:b.nl,t:b.t,b0:b})):[];
  // One level open at a time: the student's first level by default, and opening another closes the one before.
  const has=lv=>list.concat(tdl).some(x=>x.lv===lv)||(sec==='read'&&lv===1),first=[6,5,4,3,2,1,0].find(lv=>mine.includes(lv)&&has(lv));
  box.innerHTML=[6,5,4,3,2,1,0].map(lv=>{const all=list.concat(tdl).filter(x=>x.lv===lv).sort((a,b)=>imOrd(a)-imOrd(b)||(b.j||0)-(a.j||0)||(a.nl??99)-(b.nl??99)),me=mine.includes(lv),open=openSet?openSet.includes(lv):lv===first;
    if(!all.length&&!(sec==='read'&&lv===1))return '';
    const isT=x=>x.k==='tdk'||x.k==='tdka',td=all.filter(isT),yj=all.filter(x=>x.g==='yomu'),pick=all.filter(x=>!isT(x)&&!x.g&&x.j),rest=all.filter(x=>!isT(x)&&!x.g&&!x.j);
    const nls=[...new Set(td.map(x=>x.nl))];
    const tdBox=td.length?`<details class="imgrp" data-g="tdk${lv}"${gOpen('tdk'+lv)}><summary><b>${sec!=='read'?'Tadoku read-aloud books':'Tadoku picture books'}</b> ${cnt(td.length+(td.length===1?' book':' books'))}</summary>
      <p class="mute small">${sec!=='read'?'Recordings of the free graded readers from NPO多言語多読, easiest first by their level on Natively.':'Free graded readers from NPO多言語多読, easiest first by their level on Natively. Tap a word on the page to look it up. The pages are unchanged and shared under <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/" target="_blank" rel="noopener">CC BY-NC-ND 4.0</a>. Recordings and videos are on <a href="https://tadoku.org/japanese/en/free-books-en/" target="_blank" rel="noopener">Tadoku\'s site</a>.'}</p>
      ${nls.map(nl=>{const b=td.filter(x=>x.nl===nl);return `<details class="imgrp sub" data-g="tdk${lv}-${nl}"${gOpen('tdk'+lv+'-'+nl)}><summary>Natively level ${nl} ${cnt(b.length+(b.length===1?' book':' books'))}</summary>${b.map(x=>imRow(x,saved)).join('')}</details>`}).join('')}</details>`:'';
    // YomuJP: only its free articles, one row each, in the site's order (newest first; the site gives no finer level).
    const yjBox=yj.length?`<details class="imgrp" data-g="yomu${lv}"${gOpen('yomu'+lv)}><summary><b>YomuJP articles</b> ${cnt(yj.length+(yj.length===1?' article':' articles'))}</summary>
      <p class="mute small">Free short articles from yomujp.com, newest first. Each opens on YomuJP.</p>${yj.map(x=>imRow(x,saved)).join('')}</details>`:'';
    // Everything else goes into one menu per kind, with the items marked as Jeff's first inside each (all is sorted that way). A kind with one item at this level stays a plain row.
    // Graded-reader libraries (さくら多読ラボ) sit with the graded readers, right after the Tadoku books and YomuJP articles.
    const grd=pick.concat(rest).filter(x=>x.gr),grBox=grd.map(x=>imRow(x,saved)).join('');
    const loose=pick.concat(rest).filter(x=>!x.gr),many=k=>loose.filter(x=>x.k===k).length>1;
    // Each kind in its place: a menu when it has more than one item here, a plain row when it has one. Kinds without a menu
    // heading (a show to add to Titles, a web novel) sit just before the websites.
    const kSet=new Set(IM_KINDS.map(z=>z[0])),other=loose.filter(x=>!kSet.has(x.k)&&!x.ong).map(x=>imRow(x,saved)).join('');
    const kBox=IM_KINDS.map(([k,h,one,more])=>{const xs=loose.filter(x=>k==='link'?x.k==='link'||!kSet.has(x.k)&&x.ong:x.k===k),g=sec+'-'+k+lv;
      const pre=k==='link'?other:'';if(!xs.length)return pre;if(!many(k))return pre+xs.map(x=>imRow(x,saved)).join('');
      return pre+`<details class="imgrp" data-g="${g}"${gOpen(g)}><summary><b>${h}</b> ${cnt(xs.length+' '+(xs.length===1?one:more))}</summary>${xs.map(x=>imRow(x,saved)).join('')}</details>`}).join('');
    return `<details class="imlvl" data-lv="${lv}"${open?' open':''}><summary><b>N${lv}</b> ${cnt((all.length+(sec==='read'&&lv===1?1:0))+' to try')}${me?' <span class="imyou">Your level</span>':''}</summary>${sec==='read'&&lv===1?WPBOX:''}${tdBox}${yjBox}${grBox}${kBox}</details>`}).join('');
  imCounts(box);
  box.querySelectorAll('details.imgrp').forEach(d=>d.ontoggle=()=>{const g=new Set(imPref().grp||[]);d.open?g.add(d.dataset.g):g.delete(d.dataset.g);if(!d.open)d.querySelectorAll('details.imgrp').forEach(z=>{g.delete(z.dataset.g);z.open=false});imPrefSet({grp:[...g]})});
  if($('wpQ')){if(wq)$('wpQ').value=wq;$('wpGo').onclick=()=>wpSearch($('wpQ').value);$('wpQ').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();wpSearch($('wpQ').value)}};$('wpRand').onclick=wpRandom}
  // Closing a level closes everything inside it too: its groups, a channel's videos, and a podcast's episodes. The level then opens clean next time.
  const shut=d=>{const p=imPref(),g=new Set(p.grp||[]),up={};d.querySelectorAll('details.imgrp').forEach(z=>{g.delete(z.dataset.g);z.open=false});up.grp=[...g];
    d.querySelectorAll('.podh[aria-expanded="true"]').forEach(b=>{b.setAttribute('aria-expanded','false');const k=b.dataset.ytch||b.dataset.podt;if(b.dataset.ytch&&p.ytch===k)up.ytch='';if(b.dataset.podt&&p.pod===k)up.pod=''});
    d.querySelectorAll('.podeps').forEach(z=>z.hidden=true);imPrefSet(up)};
  box.querySelectorAll('details.imlvl').forEach(d=>d.addEventListener('toggle',()=>{if(!d.open)shut(d)}));
  box.querySelectorAll('details.imlvl:not([open])').forEach(d=>{if(d.querySelector('details.imgrp[open],.podh[aria-expanded="true"]'))shut(d)});
  box.querySelectorAll('details.imlvl').forEach(d=>d.ontoggle=()=>{if(tourOn||!d.isConnected)return;if(d.open)box.querySelectorAll('details.imlvl[open]').forEach(z=>{if(z!==d)z.open=false});const o=[...box.querySelectorAll('details.imlvl')].filter(z=>z.open).map(z=>+z.dataset.lv);imPrefSet({['open1-'+sec]:o})});
  const pod=imPref().pod;if(sec!=='read'&&pod&&$('pe-'+pod))podEps(pod);
  const yc=imPref().ytch;if(sec!=='read'&&yc&&$('yv-'+yc))ytVids(yc);}

// Each list's heading counts the finished marks inside it.
function imCounts(box){box.querySelectorAll('details.imlvl,details.imgrp').forEach(d=>{const el=d.querySelector(':scope>summary .imcnt');if(!el)return;const n=[...d.querySelectorAll('.imck.on')].filter(c=>!c.closest('.ytvs')).length;el.textContent=el.dataset.pre+(n?` · ${n} done`:'')})}
function imDoneTap(b){const on=b.getAttribute('aria-pressed')!=='true';imDoneSet(b.dataset.done,on);imDoneUi(b.dataset.done,on)}
function imDoneUi(k,on){
  document.querySelectorAll(`.imck[data-done="${CSS.escape(k)}"]`).forEach(c=>{c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);c.title=on?'Finished':'Mark as finished';c.setAttribute('aria-label',on?'Finished. Tap to take the mark off':'Mark as finished');const r=c.closest('.imrow,.podshow');if(r)r.classList.toggle('isdone',on);const vb=c.closest('.ytvs');if(vb)ytCount(vb)});
  document.querySelectorAll('[id^="im-"][id$="-lv"]').forEach(imCounts)}

// ---- Drawing ----
function imDraw(){if(!$('p-read')||$('p-read').hidden)return;const sec=imSec(imPref().sec);
  document.querySelectorAll('#imSeg button').forEach(b=>b.setAttribute('aria-selected',b.dataset.s===sec));
  ['read','watch'].forEach(s=>{const el=$('im-'+s);if(el)el.hidden=s!==sec});
  imLevels(sec)}
const imDrawListen=()=>imLevels(imSec('listen'));
const imFind=id=>IMM.read.concat(IMM.watch,IMM.listen).find(x=>x.id===id);
const lbxFor=azid=>IMM.listen.find(x=>x.az===azid);

// ---- YouTube: each channel or playlist opens a list of its videos with thumbnails and a finished check on each ----
// The video list comes from YouTube's own player (a hidden player loads the channel's uploads or the playlist and
// returns its video IDs, newest first for a channel). Titles come from YouTube's oEmbed answer. Both are kept for a day.
const ytLists=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-ytl')||'{}')}catch(e){return{}}};
const ytTitles=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-ytt')||'{}')}catch(e){return{}}};
function ytTitleSet(id,t){const o=ytTitles();o[id]=t;const k=Object.keys(o);if(k.length>3000)k.slice(0,500).forEach(z=>delete o[z]);try{localStorage.setItem(STORE+'-ytt',JSON.stringify(o))}catch(e){}}
const ytListOf=x=>x.pl||('UU'+x.ch.slice(2));
// A channel's uploads come newest first, so they're turned around to go in release order. Playlists keep their own order.
const ytOrd=(l,v)=>l.startsWith('UU')?v.slice().reverse():v;
const ytShown={},ytMerged={};
// A row can join several playlists (pls), and a channel row can leave out the videos of its playlists that sit at another level (ex).
const ytPlain=x=>!x.pls&&!(x.ex&&x.ex.length);
async function ytItemIds(x){if(ytPlain(x)){const l=ytListOf(x);return ytOrd(l,await ytIds(l))}let ids=[],ok=0;
  for(const l of x.pls||[ytListOf(x)]){try{ids=ids.concat(ytOrd(l,await ytIds(l)));ok++}catch(e){}}if(!ok)throw new Error('none');ids=[...new Set(ids)];
  if(x.ex)for(const l of x.ex){try{const o=new Set(await ytIds(l));ids=ids.filter(v=>!o.has(v))}catch(e){}}
  ytMerged[x.id]=ids;return ids}
function ytCount(box){const x=imFind(box.id.slice(3)),c=x&&(ytPlain(x)?(ytLists()[ytListOf(x)]||{}).v:ytMerged[x.id]),el=box.querySelector('.ytcnt');if(!c||!el)return;const n=c.filter(v=>imIsDone({id:'ytv:'+v})).length;el.textContent=c.length+' videos'+(n?` · ${n} done`:'')}
async function ytIds(list){const c=ytLists()[list];if(c&&Date.now()-c.t<864e5&&c.v.length)return c.v;
  const YT=await ytLoad();const host=document.createElement('div');host.style.cssText='position:fixed;left:-9999px;top:0;width:200px;height:120px';const inner=document.createElement('div');host.append(inner);document.body.append(host);
  try{const v=await new Promise((ok,no)=>{let p,n=0;const tm=setTimeout(()=>no(new Error('time')),15000);
      const poll=()=>{let a=null;try{a=p.getPlaylist()}catch(e){}if(a&&a.length){clearTimeout(tm);ok(a)}else if(++n<40)setTimeout(poll,350);else{clearTimeout(tm);no(new Error('empty'))}};
      p=new YT.Player(inner,{width:200,height:120,playerVars:{listType:'playlist',list,rel:0},events:{onReady:()=>{try{p.cuePlaylist({listType:'playlist',list})}catch(e){}poll()},onError:()=>{}}});host._p=p});
    const o=ytLists();o[list]={t:Date.now(),v};try{localStorage.setItem(STORE+'-ytl',JSON.stringify(o))}catch(e){}return v}
  finally{try{host._p&&host._p.destroy()}catch(e){}host.remove()}}
async function ytTitle(id){const T=ytTitles();if(T[id])return T[id];const u='https://www.youtube.com/watch?v='+id;
  for(const api of ['https://www.youtube.com/oembed?format=json&url=','https://noembed.com/embed?url=']){try{const r=await fetch(api+encodeURIComponent(u));if(r.ok){const j=await r.json();if(j&&j.title){ytTitleSet(id,j.title);return j.title}}}catch(e){}}
  return ''}
const ytvRow=(id,x)=>{const t=ytTitles()[id]||'',v={id:'ytv:'+id};return `<div class="rdrow imrow ytvrow${imCls(v)}" data-vid="${id}">${imCk(v)}<img class="ytth" src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy"><div class="rdb"><b class="ytvt">${t?esc(t):'<span class="mute">Loading the title…</span>'}</b></div>
  <span class="rdbtn"><button type="button" class="out" data-ytv="${id}" data-ytn="${esc(x.id)}">Watch</button></span></div>`};
async function ytVids(xid,more){const x=imFind(xid),box=$('yv-'+xid);if(!x||!box)return;
  if(!more){ytShown[xid]=ytShown[xid]||20;if(!box.innerHTML)box.innerHTML='<p class="mute small">Loading the videos…</p>'}else ytShown[xid]+=20;
  let ids;try{ids=await ytItemIds(x)}catch(e){box.innerHTML=`<p class="mute small">The video list didn't load from YouTube. Check your connection, or <button type="button" class="linkb" data-ytgo="${esc(x.id)}">open it on YouTube</button>.</p>`;return}
  const n=Math.min(ids.length,ytShown[xid]),shown=ids.slice(0,n),done=ids.filter(v=>imIsDone({id:'ytv:'+v})).length;
  box.innerHTML=`<p class="mute small"><span class="ytcnt">${ids.length} videos${done?` · ${done} done`:''}</span> · <button type="button" class="linkb" data-yt="${esc(x.id)}">Play all here</button> · <button type="button" class="linkb" data-ytgo="${esc(x.id)}">YouTube</button></p>`+shown.map(v=>ytvRow(v,x)).join('')+(n<ids.length?`<button type="button" class="linkb" data-ytmore="${esc(x.id)}">Show ${Math.min(20,ids.length-n)} more</button>`:'');
  const need=shown.filter(v=>!ytTitles()[v]);let i=0;const work=async()=>{while(i<need.length){const v=need[i++],t=await ytTitle(v);box.querySelectorAll(`.ytvrow[data-vid="${v}"] .ytvt`).forEach(b=>b.textContent=t||'Untitled video')}};
  await Promise.all([work(),work(),work(),work()])}

// ---- Link-outs: outOpen (outtimer.js) opens the site and starts the timer ----
// ---- Aozora Bunko: text file to EPUB ----
const xesc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function azRuby(s){s=s.replace(/｜([^｜《》]+)《([^》]+)》/g,(m,a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`);
  return s.replace(/([\p{Script=Han}々〆〇ヶ仝※]+)《([^》]+)》/gu,(m,a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`)}
// Turns Aozora's text format into XHTML: ruby and headings are kept, page breaks become breaks, other notes are dropped.
// The closing information (底本 and the people who typed and checked it) stays, as Aozora's rules ask.
function azToXhtml(raw,x){let L=raw.replace(/\r/g,'').split('\n');const head=[];let i=0;
  while(i<L.length&&L[i].trim()){head.push(L[i]);i++}
  let j=i;while(j<L.length&&!L[j].trim())j++;
  if(/^-{10,}/.test(L[j]||'')){j++;while(j<L.length&&!/^-{10,}/.test(L[j]))j++;j++}
  let end=L.findIndex((l,k)=>k>=j&&/^底本[：:]/.test(l));if(end<0)end=L.length;
  const body=L.slice(j,end),foot=L.slice(end).filter(l=>l.trim());
  const line=l=>{let s=xesc(l),h=0;const hm=s.match(/［＃「[^」]*」は(大|中|小)見出し］/);if(hm)h=hm[1]==='大'?2:hm[1]==='中'?3:4;
    if(/［＃(改ページ|改丁|改見開き|改段)］/.test(s))return '<hr/>';
    s=s.replace(/※［＃[^］]*］/g,'※').replace(/［＃[^］]*］/g,'');s=azRuby(s).replace(/[《》｜]/g,'');
    if(!s.trim())return '';return h?`<h${h}>${s.trim()}</h${h}>`:`<p>${s}</p>`};
  const out=[`<h1>${azRuby(xesc(head[0]||x.t))}</h1>`,...head.slice(1).map(h=>`<p>${azRuby(xesc(h))}</p>`),'<hr/>'];
  for(const l of body){const r=line(l);if(r)out.push(r)}
  out.push('<hr/>',...foot.map(l=>`<p>${xesc(l.replace(/［＃[^］]*］/g,''))}</p>`),
    `<p>出典：青空文庫（https://www.aozora.gr.jp/）図書カード：${xesc(x.card)}</p>`,
    '<p>このファイルは、青空文庫のテキストを Tsumiage の読書画面用に変換したものです。ルビと見出しを変換し、その他の注記を削除しました。表示できない文字は※で示しています。</p>');
  return out.join('\n')}
async function imEpub(title,xhtml,rtl,lang){const te=new TextEncoder(),f=(n,s)=>new File([te.encode(s)],n);
  const page=`<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${lang}"><head><title>${xesc(title)}</title></head><body>\n${xhtml}\n</body></html>`;
  return(await mZip([f('mimetype','application/epub+zip'),
    f('META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
    f('OEBPS/content.opf',`<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${xesc(title)}</dc:identifier><dc:title>${xesc(title)}</dc:title><dc:language>${lang}</dc:language></metadata><manifest><item id="t" href="text.xhtml" media-type="application/xhtml+xml"/></manifest><spine${rtl?' page-progression-direction="rtl"':''}><itemref idref="t"/></spine></package>`),
    f('OEBPS/text.xhtml',page)],true)).arrayBuffer()}
// Stories and articles saved by v175 to v190 were packed wrongly and don't open; those are fetched again.
async function imHave(bid){const m=(await rMetaAll().catch(()=>[])).find(x=>x.id===bid);if(!m)return null;
  try{const f=await rFileGet(bid),z=await rUnzip(f.buf);return z.names.includes('META-INF/container.xml')?m:null}catch(e){return null}}
async function imFetch(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||20000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error('HTTP '+r.status);return r}finally{clearTimeout(t)}}
async function azOpen(id,btn){const x=imFind(id);if(!x)return;const bid='az:'+id;
  const have=await imHave(bid);if(have){have.opened=Date.now();await rMetaPut(have).catch(()=>{});rOpen(bid);return}
  if(btn){btn.disabled=true;btn.textContent='Getting it…'}
  try{const buf=await(await imFetch(AZ_RAW+x.p)).arrayBuffer(),raw=new TextDecoder('shift_jis').decode(buf);
    const ep=await imEpub(x.t,azToXhtml(raw,x),true,'ja');await rFilePut({id:bid,buf:ep});
    await rMetaPut({id:bid,name:x.t,title:x.t,pos:0,total:0,sec:0,ch:0,opened:Date.now(),az:id,src:'Aozora Bunko'});rOpen(bid)}
  catch(e){banner(e&&e.name==='QuotaExceededError'?'This device is out of room. Remove a book you finished and try again.':`${x.t} couldn't be downloaded. Check your connection and try again.`,true)}
  finally{if(btn){btn.disabled=false;btn.textContent='Read'}}}

// ---- Japanese Wikipedia: an article opens in the book reader, with its credit and license at the end ----
const WP='https://ja.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&';
async function wpSearch(q){const box=$('wpRes');if(!q.trim()){box.innerHTML='';return}box.innerHTML='<p class="mute small">Searching…</p>';
  try{const j=await(await imFetch(WP+'action=opensearch&namespace=0&limit=8&search='+encodeURIComponent(q))).json(),t=j[1]||[];
    box.innerHTML=t.length?t.map(s=>`<div class="rdrow imrow"><div class="rdb"><b>${esc(s)}</b></div><span class="rdbtn"><button type="button" class="out" data-wp="${esc(s)}">Read</button></span></div>`).join(''):'<p class="mute small">No articles with that name. Try other words.</p>'}
  catch(e){box.innerHTML='<p class="mute small">Wikipedia didn\'t answer. Check your connection and try again.</p>'}}
async function wpRandom(){try{const j=await(await imFetch(WP+'action=query&list=random&rnnamespace=0&rnlimit=1')).json();const t=j.query.random[0].title;wpOpen(t)}catch(e){banner("Wikipedia didn't answer. Check your connection and try again.",true)}}
// Keeps the article's paragraphs, headings and lists. Tables, infoboxes, footnote marks, images and edit links are left out.
function wpClean(html){const d=new DOMParser().parseFromString('<div>'+html+'</div>','text/html'),root=d.body.firstChild;
  root.querySelectorAll('table,style,script,sup.reference,.mw-editsection,.navbox,.hatnote,.dablink,.reference,.references,.reflist,figure,.thumb,.gallery,.mw-empty-elt,.noprint,.sistersitebox,.metadata,img,.mwe-math-element,link,meta').forEach(n=>n.remove());
  const out=[];const walk=n=>{for(const c of [...n.children]){const tg=c.tagName.toLowerCase();
    if(/^h[2-4]$/.test(tg)){const t=c.textContent.trim();if(/^(脚注|出典|参考文献|関連項目|外部リンク|注釈)$/.test(t))return 'stop';out.push(`<${tg}>${xesc(t)}</${tg}>`)}
    else if(tg==='p'){const t=c.textContent.trim();if(t)out.push(`<p>${xesc(t)}</p>`)}
    else if(tg==='ul'||tg==='ol'){const li=[...c.children].filter(x=>x.tagName==='LI').map(x=>x.textContent.trim()).filter(Boolean);if(li.length)out.push(`<${tg}>${li.map(t=>`<li>${xesc(t)}</li>`).join('')}</${tg}>`)}
    else if(tg==='div'||tg==='section'){if(walk(c)==='stop')return 'stop'}}};
  walk(root);return out.join('\n')}
async function wpOpen(title){const bid='wp:'+title,have=await imHave(bid);if(have){have.opened=Date.now();await rMetaPut(have).catch(()=>{});rOpen(bid);return}
  banner(`Getting ${title} from Wikipedia…`,'stay');
  try{const j=await(await imFetch(WP+'action=parse&prop=text|revid&redirects=1&disableeditsection=1&disabletoc=1&page='+encodeURIComponent(title))).json();if(!j.parse)throw new Error('missing');
    const t=j.parse.title||title,url='https://ja.wikipedia.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_')),body=wpClean(j.parse.text);
    if(!body.trim())throw new Error('empty');
    const x=`<h1>${xesc(t)}</h1>\n${body}\n<hr/>\n<p>この文章は、ウィキペディア日本語版の記事「${xesc(t)}」（版番号 ${j.parse.revid||''}）をもとにしています。${xesc(url)}</p>\n<p>執筆者は記事の履歴で確認できます。${xesc('https://ja.wikipedia.org/w/index.php?title='+encodeURIComponent(t)+'&action=history')}</p>\n<p>テキストはクリエイティブ・コモンズ 表示-継承 4.0 国際（CC BY-SA 4.0）で提供されています。https://creativecommons.org/licenses/by-sa/4.0/deed.ja</p>\n<p>Tsumiage の読書画面用に、表、画像、脚注などを省いています。</p>`;
    const ep=await imEpub(t,x,false,'ja'),id='wp:'+t;await rFilePut({id,buf:ep});
    await rMetaPut({id,name:t,title:t,pos:0,total:0,sec:0,ch:0,opened:Date.now(),wp:t,src:'Wikipedia'});banner('');rOpen(id)}
  catch(e){banner(`${title} couldn't be opened from Wikipedia. Check your connection and try again.`,true)}}

// ---- Logging time for the YouTube player and podcasts ----
// Time counts only while something is playing. Whole minutes go to Listening as they build up; on close, 30 seconds or more rounds up.
function lgNew(name,link){return{name,link:link||null,sec:0,done:0,on:false,got:{}}}
function lgCommit(lg,final){if(!lg)return;const left=lg.sec-lg.done,m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;lg.done+=m*60;
  ssLog(lg.cat||1,m,{t:lg.name,src:lg.src||'',link:lg.link});ssGot(lg.got,ssPut);refresh();opSave()}
// Audio that plays while the book or manga reader is counting counts as Reading there, so it isn't counted twice.
// Once the reader pauses (you seem away, you paused it, or you're on another tab or the phone is locked), the audio counts as Listening.
const rdLive=o=>!!o&&!o.held&&!o.idle&&document.visibilityState==='visible';
const rdOpenNow=()=>rdLive(rd)||rdLive(mg);
// Listening keeps counting while it plays in the background (another tab, another app, a locked phone). Browsers slow timers down
// there, so this goes by the clock, and while something plays it can't count more than the video or audio actually moved on.
function lgTick(lg,pos,rate){if(!lg)return;const now=Date.now(),gap=lg.at?Math.max(0,(now-lg.at)/1000):1,mv=pos!=null&&lg.pos!=null?(pos-lg.pos)/(rate||1):null;lg.at=now;lg.pos=pos;
  if(!lg.on||lg.aud&&rdOpenNow())return;lg.sec+=Math.min(gap,mv>0?mv+1.5:1.5);if(lg.sec-lg.done>=60)lgCommit(lg,false)}
function lgOpts(lg,addName,y){const now=nlTitles();return `<option value="">Don't count toward a title</option>`+tfOpts(lg)+now.map(b=>`<option value="${esc(b.t)}"${b.t===lg.link?' selected':''}>${esc(b.t)}</option>`).join('')+(addName&&!now.some(b=>b.t===addName)?`<option value="+add">Add “${esc(addName)}” to Titles as ${esc(y)}</option>`:'')}
function lgPick(lg,sel,addName,y){let v=sel.value;if(tfTap(lg,v))return;if(v==='+add'){if(!onList(addName))st.bc.unshift({t:addName,y,v:0,r:0});v=addName;nlSet(v);refresh();banner(`Added ${addName} to Titles.`)}lg.link=v||null;sel.innerHTML=lgOpts(lg,addName,y)}
const lgClock=s=>Math.floor(s/60)+':'+pad(s%60);

// ---- YouTube: the official embedded player (IFrame Player API) ----
let ytApi=null,yt=null;
const ytName=()=>yt.cur&&yt.cur.ok&&yt.cur.t||yt.name||'YouTube';
function ytLoad(){if(ytApi)return ytApi;ytApi=new Promise((ok,no)=>{if(window.YT&&window.YT.Player)return ok(window.YT);const prev=window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady=()=>{prev&&prev();ok(window.YT)};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytApi=null;no(new Error('load'))};document.head.append(s)});return ytApi}
function ytParse(u){u=String(u||'').trim();let m=u.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/);const l=u.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
  if(m)return{v:m[1],list:l&&l[1]};if(l)return{list:l[1]};if(/^[A-Za-z0-9_-]{11}$/.test(u))return{v:u};return null}
async function ytOpen(o,name,addName){ytClose();if(o.sp)vsOn(o.sp);const lg=lgNew(name,(st.bc.find(b=>!b.st&&addName&&ttNames(b).includes(addName))||{}).t);lg.vid=true;lg.src='YouTube';lg.save=!lg.link;
  const w=document.createElement('div');w.id='ytw';w.setAttribute('role','dialog');w.setAttribute('aria-label','YouTube player');
  w.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="ytRec"></button><button type="button" class="prim" id="ytX" aria-label="${o.sp?vsLab():'Save your watching time and close the player'}">${o.sp?vsLabH():'Save'}</button><select id="ytLink" aria-label="Save to Titles">${ytLinkOpts(lg)}</select></span><b class="rttl" id="ytT">${esc(name)}</b></div>
    <div class="ytbox"><div class="ytfr" id="ytFr"><div id="ytP"></div><div id="ytBar" class="ytbar" hidden title="Drag to move. Drag the corner to resize."><span class="ytbarr" aria-hidden="true"></span></div><div id="ytSub" class="ytsub" lang="ja"></div><button type="button" class="ytfsx" id="ytFsX" aria-label="Leave full screen">×</button><p class="ytst" id="ytSt" role="status">Loading the player…</p></div>
    <div class="ytctl"><div class="ytgrp" id="ytLines" role="group" aria-label="Subtitle lines" hidden><span class="ytseg"><button type="button" id="ytSubPrev" hidden title="Start of this line, or the one before (Shift ←)" aria-label="Back a line">‹ Back</button><button type="button" id="ytSubNext" hidden title="Next line (Shift →)" aria-label="Next line">Next ›</button></span><button type="button" id="ytLoop" hidden aria-pressed="false" title="Play this line over and over (L)">Loop</button></div>
      <div class="ytgrp" role="group" aria-label="Player setup"><button type="button" id="ytFs" title="Full screen with the subtitle line (F)">Full screen</button><button type="button" id="ytBarB" aria-pressed="false" title="A black bar to cover subtitles burned into the video (B)">Black bar</button>
      <label class="btnl" id="ytSubAdd">Add subtitles<input type="file" id="ytSubF" accept="${SUBACC}" hidden></label><details class="ytmenu" id="ytSubM" hidden><summary class="btnl">Subtitles</summary><div class="ytpop"><div id="ytMk"></div></div></details></div></div>
    <div class="mute small ytnote"><span id="ytSubNote"></span> <details class="ytkeys"><summary>Keyboard shortcuts</summary><span class="mute small ytkeyl">Space play or pause · ← → 5 seconds · Shift ← → back or next line · R replay the line · L loop it · V hide the line · B black bar · Z X move the subtitles earlier or later · [ ] slower or faster · M mute · F full screen. Click outside the video first.</span></details></div>
      <button type="button" id="ytSubX" class="ytrm" hidden>Remove subtitles</button></div>`;
  document.body.append(w);yt={lg,w,o,name,add:addName,fin0:JSON.stringify(st.finished),yp0:ypAll(),t:setInterval(ytTick,1000),sub:setInterval(subTick,200),kd:ytKey};
  $('ytX').onclick=()=>ytClose();$('ytRec').onclick=ytHold;$('ytFs').onclick=ytFull;$('ytFsX').onclick=ytFull;subBind();ybBind();subUi();document.addEventListener('keydown',ytKey);$('ytLink').onchange=e=>{const v=e.target.value;if(tfTap(lg,v))return;lg.save=v==='+vid';lg.link=lg.save?null:v||null;e.target.innerHTML=ytLinkOpts(lg)};
  if(!o.sp)tfOpen(lg,{kd:'',live:()=>w.isConnected,sel:()=>w.querySelector('#ytLink'),link:()=>lg.link,draw:()=>{w.querySelector('#ytLink').innerHTML=ytLinkOpts(lg)},hold:()=>{let on=false;try{on=yt.p.getPlayerState()===1;if(on)yt.p.pauseVideo()}catch(e){}return()=>{if(on&&yt&&yt.w===w)try{yt.p.playVideo()}catch(e){}}},
    set(t){lg.save=false;lg.link=t;lg.got=tfMove(lg.got,{link:t});this.draw();opSave()}});
  try{const YT=await ytLoad();if(!yt||yt.w!==w)return;const pv={rel:0,playsinline:1,fs:0,iv_load_policy:3,hl:'ja',cc_lang_pref:'ja',cc_load_policy:1};if(o.t>1)pv.start=Math.floor(o.t);if(o.list&&!o.v){pv.listType='playlist';pv.list=o.list}else if(o.list)pv.list=o.list;if(o.ids&&o.ids.length)pv.playlist=o.ids.join(',');
    yt.p=new YT.Player('ytP',{width:'100%',height:'100%',videoId:o.v||undefined,playerVars:pv,events:{onReady:()=>{if(yt)yt.ready=true;ytSay();ycPost({type:'ping'})},onStateChange:e=>{lg.on=e.data===1||e.data===2&&!!yt&&!!(yt.hp||yt.lp);if(yt)yt.look=lg.on&&e.data!==1;if(e.data===1&&yt)yt.lp=false;if(e.data===0||e.data===2)lgCommit(lg,false);if(e.data===0){try{const v=yt.p.getVideoData().video_id;if(v){if(yt&&yt.cur&&yt.cur.v===v)yt.cur.end=true;imDoneSet('ytv:'+v,true);imDoneUi('ytv:'+v,true)}}catch(_){}}ytSay()},onError:()=>{const v=ytVid();$('ytSt').innerHTML="YouTube can't play this here. The owner may have turned off playing on other sites."+(/^[\w-]{11}$/.test(v)?` <a href="https://www.youtube.com/watch?v=${v}" target="_blank" rel="noopener">Watch it on YouTube</a>`:'')}}})}
  catch(e){$('ytSt').textContent="The YouTube player didn't load. Check your connection and try again."}}
// The timer in the player's top bar counts while the video plays, and also while it's stopped for a word: pointing at the line
// or an open lookup from the line. That pause counts for up to 3 minutes, so a popup left open doesn't run the timer on.
function ytTick(){if(!yt)return;const lg=yt.lg;const c=yt.cur;if(c&&!c.ok){try{const d=yt.p.getVideoData();if(d&&d.video_id===c.v&&d.title){c.t=lg.name=d.title;c.ch=d.author||c.ch;c.ok=1;$('ytT').textContent=d.title}}catch(e){}}let s=-1;try{s=yt.p&&yt.p.getPlayerState?yt.p.getPlayerState():-1}catch(e){}
  const look=s!==1&&(yt.hp&&yt.inSub||!!dPop&&dPop===yt.subPop&&dPop.isConnected);yt.lk=look?(yt.lk||0)+1:0;yt.look=look&&yt.lk<=180;lg.on=s===1||yt.look;let pos=null,rate=1;try{if(s===1){pos=yt.p.getCurrentTime();rate=yt.p.getPlaybackRate()||1}}catch(e){}lgTick(lg,pos,rate);if(c){if(s===1){let d=0;try{d=yt.p.getDuration()||0}catch(e){}ytSeen(c,pos,rate,d)}else c.pos=null}ytSay()}
function ytSay(){if(!yt)return;recPill($('ytRec'),{sec:yt.lg.sec,on:yt.lg.on,verb:'watching',to:'Listening'});const el=$('ytSt');if(!el||/can't|didn't/.test(el.textContent)&&!yt.lg.on)return;
  // Only loading and errors show over the video. Pauses need no notice: the timer pill shows when it stops.
  if(yt.ready)el.textContent=''}
// Pause on the timer pauses the video. While the video is stopped for a word, it stops that time from counting. Resume plays.
function ytHold(){if(!yt||!yt.p)return;let s=-1;try{s=yt.p.getPlayerState()}catch(e){}try{if(s===1)yt.p.pauseVideo();else if(yt.look){yt.lk=999;yt.look=false;yt.lg.on=false}else yt.p.playVideo()}catch(e){}ytSay()}
// Titles: a video you finish goes on the shelf on its own, with its channel as the series, like a manga volume. The shelf groups a channel's videos.
// Finished means you got to the end, or near enough that only the outro was left (5% of the video, from 10 seconds to 2 minutes), and watched
// at least half of it, so skipping to the end doesn't count. A video you stop partway keeps what you watched, so it can be finished another day.
// Kept as {video: [which hundredths were watched, as hex, seconds, date]}. It syncs entry by entry (DEV in sync.js).
const YPK=STORE+'-ytp',ypAll=()=>{try{return JSON.parse(localStorage.getItem(YPK)||'{}')||{}}catch(e){return{}}};
function ypPut(o){const ks=Object.keys(o);if(ks.length>150)ks.sort((a,b)=>o[a][2]<o[b][2]?-1:1).slice(0,ks.length-150).forEach(k=>delete o[k]);try{localStorage.setItem(YPK,JSON.stringify(o))}catch(e){}}
const ypHex=b=>{let h='';for(let i=0;i<100;i+=4)h+=(b[i]*8+b[i+1]*4+b[i+2]*2+b[i+3]).toString(16);return h},ypBits=h=>Array.from({length:100},(_,i)=>(parseInt(String(h||'')[i>>2]||'0',16)||0)>>(3-i%4)&1);
const ytOutro=d=>Math.min(120,Math.max(5*d/100,Math.min(10,d/5)));
// Once a second while it plays: which part of the video just went by. A jump isn't watching.
function ytSeen(c,pos,rate,d){const now=Date.now(),was=c.pos,gap=c.at?(now-c.at)/1000:1;c.at=now;c.pos=pos;let id='';try{id=(yt.p.getVideoData()||{}).video_id}catch(e){}if(id&&id!==c.v||!(d>0)||pos==null)return;c.d=d;
  if(was!=null&&pos>was&&pos-was<=gap*rate+2)for(let i=Math.floor(was/d*100);i<=Math.min(99,Math.floor(pos/d*100));i++)c.b[i]=1;
  if(d-pos<=ytOutro(d))c.end=true}
const ytFin=c=>!!c.end&&(c.d>0?c.b.reduce((p,x)=>p+x,0)>=50:yt.lg.sec-c.s0>=60);
// The video's entry on the shelf. Its number isn't in the sheet, so on another device it's known by its picture's address, or its title and channel.
const ytShelf=c=>st.finished.find(f=>{const m=meta(f);return f[1]==='YouTube'&&(m.v===c.v||String(m.c||'').includes('/vi/'+c.v+'/')||f[2]===c.t&&(m.s||'')===c.ch)});
// Stopped partway: what was watched is kept. Also run when the page is closed or put away, so nothing is lost there.
function ytKeep(){const c=yt&&yt.cur;if(!c||!yt.lg.save||ytShelf(c))return false;const sec=c.sec0+Math.round(yt.lg.sec-c.s0);if(sec<5||sec===c.sec0)return false;const a=ypAll();a[c.v]=[ypHex(c.b),sec,key(today())];ypPut(a);return true}
addEventListener('pagehide',ytKeep);document.addEventListener('visibilitychange',()=>{if(document.hidden)ytKeep()});
function ytLinkOpts(lg){const now=nlTitles();return `<option value="+vid"${lg.save?' selected':''}>Add to Titles when I finish it</option><option value=""${!lg.save&&!lg.link?' selected':''}>Don't add to Titles</option>`+tfOpts(lg)+now.map(b=>`<option value="${esc(b.t)}"${!lg.save&&b.t===lg.link?' selected':''}>${esc(b.t)}</option>`).join('')}
// The video now in the player: its title goes on the bar and on the time it logs. The one before is saved to Titles first.
function ytNow(v){let d={};try{d=yt.p.getVideoData()||{}}catch(e){}if(yt.cur&&yt.cur.v!==v)ytRec();const t=d.title||(yt.cur?'':yt.name)||'YouTube video';
  lgCommit(yt.lg,false);yt.lg.name=t;const k=ypAll()[v]||[];yt.cur={v,t,ch:d.author||'',s0:yt.lg.sec,ok:!!d.title,b:ypBits(k[0]),sec0:+k[1]||0};const b=$('ytT');if(b)b.textContent=t}
// Leaving a video. Its minutes are in Listening either way. Finished: it goes on the shelf, with its time from other days too.
// A video that's on the shelf already gets the new minutes, and the new date when it's finished again.
// yt.lvs: how each video's own time follows the level picked on the saved note (1 is all of it).
function ytRec(){const c=yt&&yt.cur;if(!c||!yt.lg.save)return;const f=ytShelf(c),fin=ytFin(c),new0=yt.lg.sec-c.s0,sec=new0+(f?0:c.sec0),min=Math.round(sec/60),d=key(today()),L=yt.lvs=yt.lvs||[];
  const shelf=was=>L.push(k=>{const e=ytShelf(c);if(e){const m=meta(e);m.min=was==null?Math.max(1,Math.round((c.sec0+new0*k)/60)):was+Math.round(new0*k/60);e[3]=m}});
  if(!fin&&!f){if(ytKeep())L.push(k=>{const a=ypAll(),w=a[c.v];if(w){w[1]=c.sec0+Math.round(new0*k);ypPut(a)}});return}
  if(f){if(!fin&&min<1)return;const m=meta(f);shelf(m.min||0);m.min=(m.min||0)+min;if(fin&&f[0]<d)f[0]=d;f[3]=m;yt.dirty=true;if(!fin)return}
  else{const m={v:c.v,min:Math.max(1,min),c:'https://i.ytimg.com/vi/'+c.v+'/mqdefault.jpg'};if(c.ch)m.s=c.ch;st.finished.push([d,'YouTube',c.t,m]);shelf()}
  st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);{const a=ypAll();if(a[c.v]){delete a[c.v];ypPut(a)}}yt.saved=(yt.saved||0)+1;yt.savedT=c.t}
function ytClose(toScene){if(!yt)return;dictAway();clearInterval(yt.t);clearInterval(yt.sub);clearTimeout(yt.ot);if(yt.ro)yt.ro.disconnect();document.removeEventListener('keydown',yt.kd);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  lgCommit(yt.lg,true);ytRec();const met=mtLine(yt),n=yt.saved,ch=n||yt.dirty,yp0=yt.yp0,nt=yt.savedT,lvs=yt.lvs||[],lg=yt.lg,fin0=yt.fin0,m=Math.round(lg.done/60),d=key(today());try{yt.p&&yt.p.destroy()}catch(e){}yt.w.remove();yt=null;if(ch)refresh();else save();
  const v=vs;vsOff();opSave();if(!toScene&&!v||m>0||n)savedNote({m,cat:lg.cat||1,to:lg.link||(n===1?nt:''),more:n>1?`${n} videos are under Finished.`:n?`${lg.link?nt:'It'} is under Finished.`:'',met,got:lg.got,lv:f=>lvs.forEach(x=>x(f)),undo:()=>{if(ch){const yv=f=>f[1]==='YouTube';st.finished=st.finished.filter(f=>!yv(f)).concat(JSON.parse(fin0).filter(yv)).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)}ypPut(yp0);ssBack(d,lg.cat||1,m,lg.link)}});if(!v)mnAfter()}
// Player keys follow mpv's, with JitenMPV's line keys. YouTube's frame keeps the keyboard after a click on the video, so these work once the page has it back.
function ytPaused(){try{return yt.p.getPlayerState()!==1}catch(e){return true}}
function ytKey(e){if(!yt||!yt.p||!yt.p.getCurrentTime||e.metaKey||e.altKey||document.querySelector('.lscrim'))return;const tg=(e.target&&e.target.tagName)||'';
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(tg)||(e.target&&e.target.isContentEditable))return;const k=e.key.length===1?e.key.toLowerCase():e.key,P=yt.p,stop=()=>{e.preventDefault();e.stopPropagation()};
  if(e.ctrlKey&&!/^Arrow(Left|Right)$/.test(k))return;
  if(k===' '){if(tg==='BUTTON'||tg==='SUMMARY')return;stop();ytPaused()?P.playVideo():P.pauseVideo()}
  else if(k==='ArrowLeft'||k==='ArrowRight'){stop();const d=k==='ArrowRight'?1:-1;if((e.shiftKey||e.ctrlKey)&&yt.cues)yt.go(d);else P.seekTo(Math.max(0,P.getCurrentTime()+d*5),true)}
  else if(k==='r'){if(yt.cues){stop();yt.go(0)}}
  else if(k==='l'){if(yt.cues){stop();ytLoop()}}
  else if(k==='v'){if(yt.cues){stop();const el=$('ytSub');el.classList.toggle('off');banner(el.classList.contains('off')?'Subtitle line hidden. Press V to show it.':'Subtitle line showing.')}}
  else if(k==='z'||k==='x'){if(yt.cues){stop();subDelay(k==='x'?.1:-.1)}}
  else if(k==='b'){stop();ybToggle()}
  else if(k==='['||k===']'){stop();ytRate(k===']'?1:-1)}
  else if(k==='Backspace'){stop();ytRate(0)}
  else if(k==='m'){stop();try{P.isMuted()?P.unMute():P.mute()}catch(_){}}
  else if(k==='f'){stop();ytFull()}
  else if(k==='Escape'&&yt.w.classList.contains('ytbig')&&!dPop){stop();ytFull()}}
// YouTube only plays at its own speeds (0.25× to 2×), so [ and ] step through them. 0 goes back to normal speed.
function ytRate(d){try{const P=yt.p,rs=(P.getAvailablePlaybackRates&&P.getAvailablePlaybackRates())||[.25,.5,.75,1,1.25,1.5,1.75,2];let n=1;
  if(d){const i=rs.indexOf(P.getPlaybackRate());n=rs[Math.max(0,Math.min(rs.length-1,(i<0?rs.indexOf(1):i)+d))]}P.setPlaybackRate(n);banner(`Speed ${n}×`)}catch(e){}}
function ytLoop(){if(!yt||!yt.cues)return;yt.loop=!yt.loop;yt.li=yt.loop?yt.ci:-1;const b=$('ytLoop');b.setAttribute('aria-pressed',yt.loop);b.classList.toggle('prim',yt.loop);
  banner(yt.loop?'Looping this line. Press L or Loop again to stop.':'Stopped looping.')}
// Lining the subtitles up with two clicks, like VLC's: I hear it when a line is spoken, I see it when that same line shows, in either order. The lines move by
// the difference. Both go by the video's own clock, so pausing, going back or another speed in between changes nothing. m holds the clicks of one
// set of lines, h for heard and s for seen. s is the time in the subtitle file, so a nudge in between doesn't matter either. Gives the new shift once both are there.
// A click on the same button again takes the place of the one before.
function subMark(m,b,t,off){m[b]=b==='s'?t-off:t;if(m.h==null||m.s==null)return null;const d=Math.round((m.h-m.s)*10)/10||0;delete m.h;delete m.s;return d}
const SUBMK={h:['I hear it','Tap when you hear a line'],s:['I see it','Tap when that same line shows']};
const subMkB=(m,l,n)=>`<span class="submk" role="group" aria-label="${n}">${['h','s'].map(b=>`<button type="button"${m[b]!=null?' class="prim"':''} data-mk="${b}" data-l="${l}" aria-pressed="${m[b]!=null}" title="${SUBMK[b][1]}">${SUBMK[b][0]}</button>`).join('')}</span>`;
const subMkT=m=>m.h!=null?'Now tap “I see it” when that line shows.':m.s!=null?'Now tap “I hear it” when it’s spoken.':'Too early or late? Tap both for the same line.';
// After a click the buttons stay where they are and only change their look: a menu closes when the button clicked is gone.
function subMkSay(n,l,m){n.querySelectorAll(`[data-mk][data-l="${l}"]`).forEach(b=>{const on=m[b.dataset.mk]!=null;b.setAttribute('aria-pressed',on);b.classList.toggle('prim',on)});n.querySelector('.submkt').textContent=subMkT(m)}
// Moves the subtitles against the video, like mpv's Z and X, and keeps the change with the subtitle file.
function subDelay(d){if(yt)subAt((yt.sd||0)+d)}
function subAt(n){yt.sd=Math.round(n*10)/10;const v=ytVid(),s=subAll()[v];if(s)subSave(v,Object.assign(s,{d:yt.sd}));yt.ci=-2;subTick(true);
  banner(yt.sd?`Subtitles ${Math.abs(yt.sd).toFixed(1)} s ${yt.sd>0?'later':'earlier'}.`:'Subtitles back on their own timing.')}
// Full screen: the video and the subtitle line fill the player, and the whole page goes full screen, so notes, the popup and sheets show over it.
// Phones that can't do that get the player filling the screen, with an × to leave.
// The same for YouTube (o is yt) and for video files (o is sc, scene.js).
function vFull(o,then){if(!o)return;const w=o.w,R=document.documentElement;if(w.classList.contains('ytbig')){vSmall(o);o.fsOn=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});return}
  w.classList.add('ytbig');vBar(o);if(R.requestFullscreen&&!document.fullscreenElement)R.requestFullscreen().then(()=>{o.fsOn=true;then&&then()}).catch(()=>{})}
// In full screen, pointing near the top brings the top bar over the video: the timer, with the subtitles and their timing in a menu beside it. It goes
// again once the mouse is away from it and the menu is closed. The strip at the very top (vtop) is for YouTube, whose frame keeps the mouse's moves to itself.
// The menu is the one from under the video. It goes back there afterwards.
function vBar(o){if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;const w=o.w,m=w.querySelector('.ytmenu'),b=w.querySelector('.rrec'),at=document.createComment(''),box=document.createElement('span'),hot=document.createElement('div');
  m.open=false;m.before(at);box.className='ytctl vbm';const add=w.querySelector('#ytSubAdd');if(add&&add.parentNode!==m.querySelector('.ytpop'))box.append(add);box.append(m);b.after(box);hot.className='vtop';w.querySelector('.ytfr').append(hot);
  let t=0;const see=e=>{if(e.pointerType!=='mouse')return;const on=e.clientY<56&&e.target.tagName!=='IFRAME'||e.target.closest&&e.target.closest('.rbar');clearTimeout(t);if(on)w.classList.add('peek');else t=setTimeout(go,500)},
    go=()=>{if(m.open||w.querySelector('.rbar select:focus')){t=setTimeout(go,500);return}w.classList.remove('peek')};
  for(const k of['pointermove','pointerover'])w.addEventListener(k,see);
  o.bar=()=>{clearTimeout(t);for(const k of['pointermove','pointerover'])w.removeEventListener(k,see);w.classList.remove('peek');m.open=false;hot.remove();at.replaceWith(...box.childNodes);box.remove();o.bar=null}}
function vSmall(o){o.w.classList.remove('ytbig');if(o.bar)o.bar()}
function ytFull(){vFull(yt)}
document.addEventListener('fullscreenchange',()=>{for(const o of [yt,sc])if(o&&o.fsOn&&!document.fullscreenElement){o.fsOn=false;vSmall(o)}});

// ---- Podcasts: episodes from Apple's public podcast directory, played from the podcast's own audio link ----
const PCACHE=STORE+'-pods',pc={};
function podCache(){try{return JSON.parse(localStorage.getItem(PCACHE)||'{}')}catch(e){return{}}}
function podCacheSet(id,v){const c=podCache();c[id]=v;try{localStorage.setItem(PCACHE,JSON.stringify(c))}catch(e){}}
// Apple's directory answers plain requests from browsers on most devices; JSONP is the fallback it documents.
function itJsonp(u){return new Promise((ok,no)=>{const cb='__it'+Date.now()+Math.floor(Math.random()*1e4),s=document.createElement('script');const done=v=>{delete window[cb];s.remove();clearTimeout(t)};
  const t=setTimeout(()=>{done();no(new Error('timeout'))},15000);window[cb]=j=>{done();ok(j)};s.onerror=()=>{done();no(new Error('load'))};s.src=u+'&callback='+cb;document.head.append(s)})}
async function itGet(q){const u='https://itunes.apple.com/'+q;try{return await(await imFetch(u,12000)).json()}catch(e){return itJsonp(u)}}
// LibriVox audiobooks list their chapters in catalog.json and play from archive.org, in order.
const ARCH='https://archive.org/download/';
const podTitle=x=>x.az?(imFind(x.az)||x).t:x.t;
async function podLoad(x,force){if(x.eps)return{at:Date.now(),st:1,n:x.t,by:x.by||'',art:'',ap:'',eps:x.eps.map(([t,u,s])=>({t,u:ARCH+u,s,d:0,g:ARCH+u}))};const c=podCache()[x.id];if(c&&c.o&&!force&&Date.now()-c.at<12*3600e3)return c;
  let cid=x.ap;
  if(!cid){const j=await itGet('search?media=podcast&entity=podcast&limit=15&term='+encodeURIComponent(x.q||x.t)),m=(x.m||[]).map(s=>s.toLowerCase()),xx=(x.x||[]).map(s=>s.toLowerCase());
    const hit=(j.results||[]).find(s=>{const n=String(s.collectionName||'').toLowerCase();return m.every(k=>n.includes(k))&&!xx.some(k=>n.includes(k))});if(!hit)throw new Error('notfound');cid=hit.collectionId}
  const j=await itGet(`lookup?id=${cid}&media=podcast&entity=podcastEpisode&limit=200`),r=j.results||[],show=r.find(s=>s.wrapperType==='track'||s.kind==='podcast')||{};
  const eps=r.filter(s=>s.wrapperType==='podcastEpisode'&&s.episodeUrl).map(s=>({t:String(s.trackName||'').slice(0,200),d:Date.parse(s.releaseDate)||0,u:s.episodeUrl,s:Math.round((s.trackTimeMillis||0)/1000),g:String(s.episodeGuid||s.trackId||s.episodeUrl)})).sort((a,b)=>a.d-b.d);
  if(!eps.length)throw new Error('noeps');
  let all=false;if(x.ef){const f=eps.filter(e=>e.t.toUpperCase().includes(x.ef));if(f.length)eps.splice(0,eps.length,...f);else all=true}
  const v={at:Date.now(),o:1,tot:+show.trackCount||0,all,n:show.collectionName||x.t,by:show.artistName||'',art:show.artworkUrl100||'',ap:show.collectionViewUrl||'',eps};podCacheSet(x.id,v);return v}
const epPos=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-eps')||'{}')}catch(e){return{}}};
function epPosSet(g,o){const p=epPos();p[g]=Object.assign(p[g]||{},o,{at:Date.now()});const k=Object.keys(p);if(k.length>400)k.sort((a,b)=>p[a].at-p[b].at).slice(0,k.length-400).forEach(z=>delete p[z]);try{localStorage.setItem(STORE+'-eps',JSON.stringify(p))}catch(e){}}
// Episodes go in release order, oldest first. The list shows 20 past the last one played, and more on request.
const podShown={};
async function podEps(id,force,more){const x=imFind(id),box=$('pe-'+id);if(!x||!box)return;if(!more)box.innerHTML='<p class="mute small">Getting episodes…</p>';
  try{const v=await podLoad(x,force),P=epPos();pc[id]=v;
    box.classList.toggle('long',!!v.st);
    let last=-1;v.eps.forEach((e,i)=>{const p=P[e.g];if(p&&(p.t||p.done))last=i});
    const n=v.st?v.eps.length:Math.min(v.eps.length,more?(podShown[id]||20)+20:Math.max(podShown[id]||0,20,last+11));podShown[id]=n;
    box.innerHTML=(v.all?`<p class="mute small">The episode titles don't name a level, so this shows them all.</p>`:'')+`<p class="mute small">${esc(v.by)}${v.ap?` · <a href="${esc(v.ap)}" target="_blank" rel="noopener" data-out="1" data-on="${esc(x.t)}">Apple Podcasts</a>`:''}${x.u?` · <a href="${esc(x.u)}" target="_blank" rel="noopener" data-out="1" data-on="${esc(x.t)}">${v.st?'Recording page':'Show page'}</a>`:''}${x.az?` · <button type="button" class="linkb" data-azo="${esc(x.az)}">Read the text</button>`:''}</p>`+(v.tot>v.eps.length||v.eps.length>=200?`<p class="mute small">Apple's podcast directory lists only the latest ${v.eps.length} episodes, so this starts with the oldest of those. Earlier ones are in podcast apps.</p>`:'')+v.eps.slice(0,n).map((e,i)=>{const p=P[e.g]||{},done=p.done,pct=!done&&e.s&&p.t?Math.min(99,Math.round(p.t/e.s*100)):0;
      return `<div class="rdrow imrow"><div class="rdb"><b>${esc(e.t)}</b><div class="mute small">${[e.d?new Date(e.d).toLocaleDateString():'',e.s?Math.round(e.s/60)+' min':''].filter(Boolean).join(' · ')}${done?' · Played':pct?` · ${pct}% played`:''}</div></div><span class="rdbtn"><button type="button" class="out" data-ep="${esc(id)}|${i}">Play</button></span></div>`}).join('')+(n<v.eps.length?`<button type="button" class="linkb" data-pemore="${esc(id)}">Show ${Math.min(20,v.eps.length-n)} more</button>`:'')}
  catch(e){box.innerHTML=`<p class="mute small">The episode list didn't load${e&&e.message==='notfound'?" because Apple's podcast directory didn't find this show":''}.${x.u?` You can listen on the <a href="${esc(x.u)}" target="_blank" rel="noopener" data-out="1" data-on="${esc(x.t)}">show's page</a>, and the timer starts when you open it.`:''} <button type="button" class="linkb" data-podr="${esc(id)}">Try again</button></p>`}}
let pod=null;
// One audio element plays the whole session. A locked phone won't let a page start a new one, but it lets the one already playing go on to
// the next episode. o.a: an element a tap has already started (podGo). o.go: hands-free, so one episode follows another, as chapters always do.
function podPlay(id,i,link,o={}){const v=pc[id],x=imFind(id);if(!v||!v.eps[i])return;const e=v.eps[i],tt=podTitle(x),ty=x.k==='tdk'?'Graded reader':x.az?'Novel':'Podcast';
  if(pod&&pod.e.g===e.g){podToggle();return}const hop=pod&&pod.hop;podClose();if(podT()&&!podT().start&&!hop)podSave();podTake();
  const bar=document.createElement('div');bar.id='podbar';bar.setAttribute('role','region');bar.setAttribute('aria-label','Podcast player');
  const show=v.n||x.t;const lg=lgNew(show,link!==undefined?link:(st.bc.find(b=>!b.st&&ttNames(b).some(n=>n===tt||n===show))||o.go&&st.bc.find(b=>podOf(b)===x)||{}).t);lg.aud=true;lg.src=ty==='Graded reader'?ty:'Podcast';
  // Hands-free picks the show, so its player has the level, and Easier and Harder to change it.
  const lv=o.go?x.lv:0;
  // Top row: the timer, Save and where the time counts (the same group in every reader and player), then the episode. Bottom row: playing.
  bar.innerHTML=`<div class="pbrow"><span class="rsess"><button type="button" class="rrec" id="pbRec"></button><button type="button" class="prim" id="pbX" aria-label="Save your listening time and close the player">Save</button><select id="pbLink" aria-label="Count listening time toward">${lgOpts(lg,tt,ty)}</select></span>
    <div class="pbt${lv?' pblv':''}"><b id="pbT"></b><span class="mute small" id="pbSt" role="status"></span>${lv?`<button type="button" id="pbEz">Easier</button><button type="button" id="pbHd">Harder</button>`:''}</div></div>
    <div class="pbrow2"><button type="button" id="pbPlay" aria-label="Play">▶</button><button type="button" id="pbBack" aria-label="Back 15 seconds">−15</button><button type="button" id="pbFwd" aria-label="Forward 30 seconds">+30</button><input type="range" id="pbSeek" min="0" max="1" value="0" aria-label="Position"><button type="button" id="pbRate" aria-label="Playback speed">1×</button></div>`;
  document.body.append(bar);document.body.classList.add('haspod');
  const a=o.a||new Audio();a.preload='metadata';
  const P=pod={a,v,id,lg,bar,lv,go:!!(o.go||v.st),touch:Date.now(),heard:0,skip:0,t:setInterval(()=>{podSync();podSay();if(podOn()){epPosSet(P.e.g,{t:Math.floor(a.currentTime)});P.stuck=0;if(++P.heard===60)podLast()}
    else if(P.go&&!a.paused&&!a.error&&!P.rt&&++P.stuck>=30){P.stuck=0;podRetry()}},1000)};
  const mine=f=>()=>{if(pod===P)f()},upd=mine(()=>{podSync();podSay()});a.onplay=a.onpause=a.onwaiting=upd;a.onplaying=mine(()=>{clearTimeout(P.rt);P.rt=0;P.msg='';P.down=P.bad=P.skip=0;podSync();podSay()});
  a.onended=mine(()=>{epPosSet(P.e.g,{done:1,t:0});if(P.heard>=30)podLast();podSync();podSay();if(P.go)podNext()});
  a.onloadedmetadata=mine(()=>{if(isFinite(a.duration))$('pbSeek').max=Math.floor(a.duration);if(P.at&&Math.abs(a.currentTime-P.at)>2)a.currentTime=P.at;P.at=0});
  a.onerror=mine(()=>{podSync();if(P.go)podRetry();else P.msg="This episode didn't load. The podcast's host may be down. Try another episode or the show's page.";podSay()});
  const by=n=>()=>{a.currentTime=Math.max(0,a.currentTime+n)};
  $('pbPlay').onclick=podToggle;$('pbRec').onclick=()=>{const t=podT();if(t&&t.start)podPause();else{podTake();podResume();podSync()}};$('pbBack').onclick=by(-15);$('pbFwd').onclick=by(30);
  // The default rate too, since a new episode starts at that one.
  const rates=[1,1.25,0.75,0.9];$('pbRate').onclick=()=>{const r=rates[(rates.indexOf(a.playbackRate)+1)%rates.length];a.defaultPlaybackRate=a.playbackRate=r;$('pbRate').textContent=r+'×'};$('pbRate').textContent=a.defaultPlaybackRate+'×';
  if(lv)for(const [b,n] of [['pbEz',lv+1],['pbHd',lv-1]]){$(b).disabled=!podShows(n).length;$(b).onclick=()=>podLevel(n)}
  $('pbSeek').oninput=ev=>{a.currentTime=+ev.target.value};
  // The bar follows the episode again as soon as it's let go of.
  $('pbSeek').onpointerdown=()=>{P.drag=1;for(const k of ['pointerup','pointercancel'])addEventListener(k,()=>{P.drag=0},{once:true})};$('pbSeek').onchange=()=>{P.drag=0};
  $('pbX').onclick=podClose;$('pbLink').onchange=ev=>{lgPick(lg,ev.target,tt,ty);podRelink()};
  tfOpen(lg,{kd:'',live:()=>pod===P,sel:()=>$('pbLink'),link:()=>lg.link,draw:()=>{$('pbLink').innerHTML=lgOpts(lg,tt,ty)},set(t){lg.link=t;this.draw();podRelink()}});
  // Headphone buttons and the lock screen. They count as a sign that someone is listening.
  if('mediaSession' in navigator)for(const [k,f] of [['play',podResume],['pause',podPause],['seekbackward',by(-15)],['seekforward',by(30)],['nexttrack',P.go?()=>podNext(true):null]])
    try{navigator.mediaSession.setActionHandler(k,f&&(()=>{if(pod!==P)return;P.touch=Date.now();f()}))}catch(err){}
  podLock(P);podSet(i,true);qsDraw();
  // The note on the show before this one, clear of the player's buttons.
  setTimeout(noteLift)}
// Puts an episode in the player, at the place it was left, and plays it if asked to.
function podSet(i,play){const P=pod,{a,v}=P,e=P.e=v.eps[i];P.i=i;P.msg='';P.down=P.bad=P.stuck=0;clearTimeout(P.rt);P.rt=0;$('pbT').textContent=e.t;$('pbSeek').max=e.s||1;
  if('mediaSession' in navigator)try{navigator.mediaSession.metadata=new MediaMetadata({title:e.t,artist:P.lg.name,artwork:v.art?[{src:v.art,sizes:'100x100'}]:[]})}catch(err){}
  podSrc();if(P.heard>=60)podLast();if(play)a.play().catch(()=>{});podSay()}
function podSrc(){const p=epPos()[pod.e.g];pod.at=p&&!p.done&&p.t||0;pod.a.src=pod.e.u;if(pod.at)pod.a.currentTime=pod.at}
// Sound is coming out right now. Not while an episode loads or the signal is gone, so the timer only counts what was heard.
const podOn=()=>!!pod&&!pod.a.paused&&!pod.a.ended&&!pod.a.error&&pod.a.readyState>2;
function podPause(){clearTimeout(pod.rt);pod.rt=0;pod.a.pause();podSay()}
function podResume(){const a=pod.a;clearTimeout(pod.rt);pod.rt=0;pod.down=0;pod.msg='';if(a.error)podSrc();a.play().catch(()=>{});podSay()}
function podToggle(){pod.a.paused||pod.a.error&&!pod.rt?podResume():podPause()}
// ---- Hands-free: for a run, a workout or chores ----
// The next episode: the next one not played yet. Chapters just go in order.
function podAfter(v,i){if(v.st)return i+1<v.eps.length?i+1:-1;const P=epPos(),open=k=>k!==i&&!(P[v.eps[k].g]||{}).done,ks=v.eps.map((e,k)=>k);const n=ks.find(k=>k>i&&open(k));return n!==undefined?n:ks.findIndex(open)}
// After PODMAX with no tap and no press on the headphones, the episode that's playing is the last one, so audio left on in an empty room stops counting.
const PODMAX=2*36e5;
document.addEventListener('pointerdown',()=>{if(pod)pod.touch=Date.now()},true);
function podNext(asked){const P=pod,n=podAfter(P.v,P.i);
  if(n<0){if(!asked){P.msg='That was the last episode.';podSay()}return}
  if(asked&&P.a.currentTime&&!P.a.ended)epPosSet(P.e.g,{t:Math.floor(P.a.currentTime)});
  const idle=!asked&&Date.now()-P.touch>PODMAX;podSet(n,!idle);if(idle){P.msg='Stopped after 2 hours without a tap. Press ▶ to go on.';podSay()}}
// The signal dropped, or an episode won't load. It tries again from the same place until there's a signal, for up to 15 minutes. When the episode's
// host answers and the episode still won't play three times, the episode itself is the problem, and the next one plays.
function podRetry(){const P=pod,e=P.e,stop=m=>{P.a.pause();P.rt=0;P.msg=m;podSync();podSay()};P.down=P.down||Date.now();clearTimeout(P.rt);
  if(Date.now()-P.down>15*6e4)return stop('No signal for 15 minutes. Press ▶ to try again.');
  P.msg="No signal. It goes on when the signal is back.";podSay();
  P.rt=setTimeout(async()=>{let up=true;const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{await fetch(e.u.replace(/^http:/,'https:'),{method:'HEAD',mode:'no-cors',cache:'no-store',signal:c.signal})}catch(x){up=false}clearTimeout(t);
    if(pod!==P||P.e!==e||!P.rt)return;P.rt=0;if(!up)return podRetry();
    if(++P.bad>3){const n=podAfter(P.v,P.i);if(n<0||++P.skip>3)return stop("The episodes aren't loading. The podcast's host may be down.");const k=P.skip;podSet(n,true);P.skip=k;return}
    podSrc();P.a.play().catch(()=>{});podSync()},P.bad||P.down<Date.now()-1000?4000:1000)}
// The show and episode heard last (a minute or more), kept with the Immersion settings, which sync. end: shows with nothing left to play.
// by: the show heard last at each level, for Easier and Harder. tk: the podcasts on Titles at the time, so one added since comes first.
function podLastSet(o){const l=imPref().last||{};imPrefSet({last:Object.assign({},l,{at:Date.now(),tk:podTitles()},o)})}
const podBy=()=>{const x=imFind(pod.id);return Object.assign({},(imPref().last||{}).by,{[x.lv]:{s:pod.id,g:pod.e.g}})};
function podLast(){const x=imFind(pod.id);if(x&&IMM.listen.includes(x))podLastSet({s:pod.id,g:pod.e.g,by:podBy()})}
// The show in the catalog that a podcast on Titles is, if any. Titles has Apple's name for it, which can say more than the catalog's
// (YUYUの日本語Podcast【Japanese Podcast】) or less. nm: other names it goes by. m and x: words its name has and doesn't have, as in podLoad.
const podKey=s=>lnowKey(String(s).normalize('NFKC'));
function podOf(b){if(b.y!=='Podcast')return null;const L=IMM.listen.filter(x=>x.k==='pod'&&!x.eps),names=x=>[x.t,...(x.nm||[])].map(podKey);
  for(const n of ttNames(b)){const k=podKey(n),low=n.toLowerCase(),has=w=>low.includes(w.toLowerCase());if(!k)continue;
    const hit=L.find(x=>names(x).includes(k))||L.find(x=>!(x.x||[]).some(has)&&(names(x).some(z=>k.includes(z))||x.m&&x.m.every(has)&&names(x).some(z=>z.includes(k))));if(hit)return hit}
  return null}
// Podcasts on Titles that the app can play, the newest first.
const podTitles=()=>[...new Set(st.bc.filter(b=>!b.st).map(podOf).filter(Boolean).map(x=>x.id))];
// What it picks at each JLPT level when the student hasn't picked a show. Everyone starts at N5, however many words they know: nobody can look a word
// up on a run, and reading runs ahead of listening. Easier and Harder in the player change the level. If a show doesn't load, the next one plays.
const POD_GO={5:['shun','sakuratips','teppeib'],4:['teppei','sayuri','noriko'],3:['miku','smalltalk'],2:['teppeinoriko','yuyu','realjp'],1:['4989','yuru','coten']};
// The shows at a level, in the order to try them: the one heard last there, the ones on Titles, then the picks.
function podShows(n){const l=imPref().last||{},end=l.end||[],b=(l.by||{})[n];return [...new Set([b&&b.s,...podTitles().filter(k=>imFind(k).lv===n),...(POD_GO[n]||[])])].filter(k=>k&&!end.includes(k)&&imFind(k))}
let podOld;
// What Hands-free plays: whatever the student chose last, which is a podcast added to Titles since they last listened, or the last show they
// heard. With neither, a new pick at the level of the last show, or N5.
function podPick(){const l=imPref().last||{},end=l.end||[],T=podTitles().filter(k=>!end.includes(k));
  // Heard before the app kept the last show: the one whose episode has the newest place on this device.
  if(!l.at&&podOld===undefined){podOld=null;const P=epPos(),c=podCache();let at=0;for(const k in c)if(imFind(k))for(const e of c[k].eps||[]){const p=P[e.g];if(p&&(p.done||p.t>=60)&&p.at>at){at=p.at;podOld={s:k,g:e.g}}}}
  const h=l.at?l:podOld||{},old=h.s&&!end.includes(h.s)&&imFind(h.s)?h.s:'',tk=l.tk||(T.includes(old)?T:[]),s=T.find(k=>!tk.includes(k)&&k!==old)||old||T[0];
  if(!s&&!st.kana)return null;
  let n=(imFind(s||end[end.length-1])||{}).lv||5,ids=podShows(n);while(!ids.length&&n>1)ids=podShows(--n);
  return s?{x:imFind(s),g:s===h.s?h.g:'',ids:[s,...ids.filter(k=>k!==s)]}:ids.length?{x:imFind(ids[0]),ids}:null}
// Where to go on in a show: the episode given, or the one heard last on this device, if it isn't finished. Otherwise the next one.
function podAt(v,g){const P=epPos();let k=g?v.eps.findIndex(e=>e.g===g):-1;if(k<0){let at=0;v.eps.forEach((e,i)=>{const p=P[e.g];if(p&&(p.done||p.t>=60)&&p.at>at){at=p.at;k=i}})}
  return k>=0&&!(P[v.eps[k].g]||{}).done?k:podAfter(v,k)}
// The first of these shows that loads and has something left to play. An older copy of an episode list is fine when the new one doesn't come.
// must: the show the student was on. If its list doesn't come, that's the connection, and another show wouldn't be what they want.
async function podFirst(ids,g,must){for(const id of ids){let v;
    try{v=await podLoad(imFind(id))}catch(e){v=podCache()[id];if(!v){if(id===must||!/^(notfound|noeps)$/.test(e&&e.message))return null;continue}}
    const i=podAt(v,g(id));if(i<0){podLastSet({s:'',g:'',end:[...new Set([...((imPref().last||{}).end||[]),id])]});continue}
    pc[id]=v;return{id,i}}
  return null}
// A tenth of a second of silence. A phone only lets a page play sound from a tap, and the episode list can take a moment to come,
// so the tap starts this and the episode takes its place.
const HUSH='data:audio/wav;base64,UklGRkMDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YR8DAACA'+'gICA'.repeat(266);
let podGoing=false;
async function podGo(b){if(podGoing)return;const p=podPick();if(!p)return;if(navigator.onLine===false){banner('Podcasts play from the internet, and there\'s no connection right now.',true);return}
  podGoing=true;const a=new Audio(HUSH);a.play().catch(()=>{});if(b){b.disabled=true;b.setAttribute('aria-busy','true')}
  try{const h=await podFirst(p.ids,id=>id===p.x.id&&p.g,p.g&&p.x.id);if(h)podPlay(h.id,h.i,undefined,{a,go:1});else banner("The podcast didn't load. Check your connection and try again.",true)}
  finally{podGoing=false;if(b){b.disabled=false;b.removeAttribute('aria-busy')}qsDraw()}}
// Easier and Harder in the player: a show at another level, at the place it was left. The choice is kept right away, not after a minute like the last show.
// The show that was playing keeps its place, and its time is saved to it. If the new one doesn't load, it goes on.
async function podLevel(n){const P=pod;if(podGoing||!P)return;const ids=podShows(n),up=n<P.lv;if(!ids.length)return;
  if(navigator.onLine===false){banner('Podcasts play from the internet, and there\'s no connection right now.',true);return}
  const by=podBy(),was=!P.a.paused||!!P.rt;podGoing=true;podPause();P.msg='Loading…';podSay();
  try{const h=await podFirst(ids,id=>(by[n]||{}).s===id&&by[n].g);if(pod!==P)return;P.msg='';
    if(!h){banner("The podcast didn't load. Check your connection and try again.",true);if(was&&P.a.paused)podResume();else podSay();return}
    P.hop=1;podPlay(h.id,h.i,undefined,{a:P.a,go:1});podLastSet({s:h.id,g:pod.e.g,by:Object.assign(by,{[n]:{s:h.id,g:pod.e.g}})});
    // The buttons are new ones. A keyboard stays on the one it pressed.
    const b=$(up?'pbHd':'pbEz');(b.disabled?$('pbPlay'):b).focus({preventScroll:true})}
  finally{podGoing=false}}
function podSay(){if(!pod)return;const {a,lg}=pod;$('pbPlay').textContent=a.paused?'▶':'❚❚';$('pbPlay').setAttribute('aria-label',a.paused?'Play':'Pause');
  const s=$('pbSeek');if(!pod.drag)s.value=Math.floor(a.currentTime||0);
  const t=podT();recPill($('pbRec'),{sec:t?Math.floor(tFull()/1000):0,on:!!(t&&t.start),verb:'listening',to:'Listening',off:!a.paused&&rdOpenNow()?'Counting as Reading in the book':!a.paused&&!podTimerFree()?(st.timer.start?'Your timer is running':'Your timer is paused'):!a.paused&&!podOn()?'Waiting':t&&t.dn?'Paused, time saved':'Paused'});
  const m=pod.msg||(!a.paused&&!podOn()&&!a.ended?'Loading…':`${lgClock(Math.floor(a.currentTime||0))}${isFinite(a.duration)?' of '+lgClock(Math.floor(a.duration)):''}`),w=pod.lv&&!pod.msg?`N${pod.lv} · ${m}`:m;if($('pbSt').textContent!==w)$('pbSt').textContent=w}
// A Tadoku book plays in Listen as Tadoku's own YouTube video of it (NPO多言語多読's channel), where the pages turn as it is
// read. It plays in the YouTube player, so it counts as Listening, on phones too. A book with no video plays its recording instead.
function tdkListen(id){const x=imFind(id);if(!x)return;if(x.yv){tdkPosSet(x.id,{l:Date.now()});ytOpen({v:x.yv},x.t);return}if(!x.au)return;pc[id]={n:x.t,by:'NPO多言語多読',art:TDK+x.cv,eps:[{t:x.t,u:TDK+x.au,g:'tdk:'+x.id,s:0,d:0}]};podPlay(id,0)}
async function azListen(id,btn){const x=imFind(id);if(!x)return;try{const v=await podLoad(x);pc[id]=v;const P=epPos();let i=v.eps.findIndex(e=>!(P[e.g]||{}).done);podPlay(id,i<0?0:i)}catch(e){banner("The recording didn't load. Check your connection and try again.",true)}}
function podClose(){if(!pod)return;clearInterval(pod.t);clearTimeout(pod.rt);pod.a.pause();if(pod.heard>=60)podLast();if(!pod.a.ended&&pod.a.currentTime)epPosSet(pod.e.g,{t:Math.floor(pod.a.currentTime)});
  // Easier or Harder within the first minute: that time goes on with the next show, so nothing is lost to rounding.
  {const t=podT();if(pod.hop&&t&&!t.dn&&tFull()<6e4){if(t.start)podHalt(t)}else podSave()}if(pod.free)pod.free();pod.a.removeAttribute('src');pod.bar.remove();document.body.classList.remove('haspod');pod=null;qsDraw();if(!$('p-read').hidden&&(imPref().sec||'read')==='listen')imDrawListen()}
addEventListener('pagehide',()=>{let t=pod&&podT();if(t){if(t.start){podHalt(t);podBank();t=podT()}if(t){t.shut=1;save()}}if(yt)lgCommit(yt.lg,true)});
// Podcasts run the Today timer, so it shows while an episode plays. It goes by the clock, so it keeps counting if the screen locks,
// and pausing saves the time to Listening (and the linked title), in whole minutes, so an episode can go on on another device. Every pause
// adds to the same entry. The note with Undo comes once, when the player closes or another episode starts, for the whole session.
// If the student's timer is running for something else, it's left alone and the podcast isn't counted twice. One that was left
// paused is saved first (podTake), to the title it was timing, so the podcast's time counts.
const podT=()=>st.timer&&st.timer.pod?st.timer:null;
const podTimerFree=()=>{const t=st.timer;return !t||!(t.start||t.acc)||!!t.pod};
function podTake(){const t=st.timer;if(podTimerFree()||t.start)return;const m=Math.round(t.acc/60000),c=+t.cat,nm=t.n||t.t||'',lk=t.t&&st.bc.some(b=>b.t===t.t&&!b.st)?t.t:'',d=key(today());st.timer=null;
  if(m<1){save();tLoop();return}
  ssLog(c,m,{t:nm,src:t.src||'Timer',link:t.t});const got=ssGot({},ssPut);tLoop();refresh();savedNote({m,cat:c,to:lk,from:lk?'':nm,got,undo:()=>ssBack(d,c,m,lk)});
  // The note sits above the player, clear of its buttons.
  setTimeout(noteLift)}
function podSync(){if(!pod)return;const want=podOn()&&!rdOpenNow(),d=key(today());let t=podT();
  if(want){if(!podTimerFree())return;
    // Past midnight: what was heard before it stays on the day it was heard.
    if(t&&t.start&&t.d&&t.d!==d){podHalt(t);podBank();t=podT()}
    if(!t)t=st.timer={acc:0,start:0,cat:'1',pod:1};t.t=pod.lg.link||undefined;t.nm=pod.lg.name;t.sr=pod.lg.src;t.seen=Date.now();delete t.shut;
    if(t.start){if(!pod.hb||Date.now()-pod.hb>15000){pod.hb=Date.now();save()}return}t.d=d;t.start=Date.now()}
  else{if(!t||!t.start)return;podHalt(t);podBank()}
  save();tLoop();
  // Paused from the lock screen or headphones: on to the sheet now, since a phone can freeze a page that's gone silent.
  if(!want&&document.hidden)syncAway()}
function podHalt(t){t.acc+=Date.now()-t.start;t.start=0;t.seen=Date.now()}
// Moves the timer's whole minutes to Listening. end: the session is over, so what's left is rounded too. It keeps adding to the same entry
// in History, unless that one ended over half an hour before or was changed there since. dn: what's saved so far. got: in which entries.
function podBank(end){const t=podT();if(!t)return;const m=end?Math.round(t.acc/6e4):Math.floor(t.acc/6e4);if(m<1){if(end)t.acc=0;return}
  t.acc=end?0:t.acc-m*6e4;t.dn=(t.dn||0)+m*6e4;const at=t.seen||Date.now(),d=t.d||key(new Date(at)),lk=podLk(t),s=(st.ss||[]).find(x=>x[0]===t.ls);
  ssLog(1,m,{t:podNm(t),src:podSr(t),link:lk,d,end:at,id:s&&s[1]===d&&s[3]===1&&(s[9]||'')===lk&&at-s[8]<=SS_GAP?s[0]:undefined});
  t.got=ssGot(t.got||{},ssPut);if(ssPut)t.ls=ssPut[0];if(!end)refresh()}
const podNm=t=>t.nm||pod&&pod.lg.name||t.t||'',podSr=t=>t.sr||pod&&pod.lg.src||'Podcast',podLk=t=>t.t&&st.bc.some(b=>b.t===t.t&&!b.st)?t.t:'';
// Another title picked in the player: the minutes already saved move to it.
function podRelink(){const t=podT();if(!t)return;const was=t.t||'',got=t.got||{};t.t=pod.lg.link||undefined;
  if(was!==(t.t||'')&&ssSum(got)){t.got={};delete t.ls;for(const id in got){const s=(st.ss||[]).find(x=>x[0]===id);if(!s)continue;const m=Math.min(got[id],s[4]),all=m===s[4],c=s[3],o={t:podNm(t),src:podSr(t),link:podLk(t),d:s[1],start:all?s[2]:0,end:s[8]};
      ssTake({[id]:m});ssLog(c,m,o);ssGot(t.got,ssPut);if(ssPut)t.ls=ssPut[0]}refresh()}
  else save();
  tShow()}
function podSave(more){const t=podT();if(!t)return;if(t.start)podHalt(t);podBank(true);st.timer=null;const got=t.got||{},lk=podLk(t);
  tLoop();refresh();savedNote({m:ssSum(got),cat:1,to:lk,from:lk?'':podNm(t),more,got,undo:()=>{ssTake(got);refresh()}})}
// The app was closed with the player open: the timer stops where the episode was last heard, and what wasn't saved yet goes to the day it was heard on.
// If it was heard in the last 20 seconds and its tab didn't close, another tab is still playing it, so it's left alone and checked again.
// Paused in a tab that's still open (that tab holds a lock), it's left alone too.
function podTimerFix(){const t=podT();if(!t||pod)return;const at=t.seen||t.start;
  if(t.start&&!t.shut&&Date.now()-at<20000){setTimeout(podTimerFix,20000);return}
  if(t.start){t.acc+=Math.max(0,at-t.start);t.start=0;t.shut=1}
  if(t.shut||!navigator.locks)setTimeout(podLeft);else navigator.locks.request(PODL,{ifAvailable:true},l=>{if(l)podLeft()}).catch(podLeft)}
// The same note as Save, for the whole session. On a later day it shows only if there was something left to save, and says where that went.
function podLeft(){const t=podT();if(!t||pod||t.start)return;const now=key(today()),d=t.d||now,n=Math.round(t.acc/6e4);
  if(!(n||t.dn)||d!==now&&!n){podBank(true);st.timer=null;save();tLoop();return}
  podSave(d===now?'':`It counts for ${parse(d).toLocaleDateString('en-US',{weekday:'long'})}, when you listened.`)}
// Held for as long as this tab has the player open. The browser lets go of it if the tab goes away.
const PODL=STORE+'-pod';
function podLock(P){if(navigator.locks)navigator.locks.request(PODL,()=>new Promise(ok=>{P.free=ok;if(pod!==P)ok()})).catch(()=>{})}

// ---- Tadoku picture books, read in the manga reader ----
const TDK='https://tadoku.org/japanese/wp-content/uploads/';
const tdkPos=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-tdk')||'{}')}catch(e){return{}}};
function tdkPosSet(id,o){const p=tdkPos();p[id]=Object.assign(p[id]||{},o);try{localStorage.setItem(STORE+'-tdk',JSON.stringify(p))}catch(e){}}
// Read opens the book in the manga reader. Each book is one ZIP in the app's own storage (the voices bucket, at tadoku/<page id>.zip): Tadoku's pages, unchanged, and a .mokuro
// with the text and where each character is, so words can be tapped. Made from Tadoku's e-book PDFs, which NPO多言語多読 shares under CC BY-NC-ND 4.0.
// Only the book that's opened downloads (1 to 3 MB), and it stays on the device. It gets no card on Titles: its time is named after the book, as it was when Read opened
// Tadoku's site, and Save on the last page checks it off here (m.tdk, mClose in manga.js).
const tdkUrl=x=>`https://tadoku.org/japanese/book/${x.pid}/`;
const tdkRow=id=>{const b=document.querySelector(`[data-tdkm="${CSS.escape(id)}"]`);return b&&b.closest('.imrow')},tdkSay=(id,t)=>{const r=tdkRow(id);if(!r)return;if(t)rdNote(r,t);else r.querySelectorAll('.rdnote').forEach(n=>n.remove())};
let tdkOn='';
async function tdkRead(id,sp){const x=imFind(id);if(!x)return;
  // A few books carry other terms (x.web), so they open on Tadoku's own site with the timer: the book page on a computer, the PDF on a phone.
  if(x.web){tdkPosSet(x.id,{o:Date.now()});outOpen(x.pdf&&!outCan()&&!extHere?TDK+x.pdf:tdkUrl(x),2,x.t);imDraw();return}
  if(tdkOn||opTwo())return;const key='tdk:'+x.pid,from=curPanel();tdkOn=id;
  let old=null;
  try{let m=(await mMetaAll().catch(()=>[])).find(m=>m.id===key);if(m&&!await mFileGet(key).catch(()=>null))m=null;
    if(m&&(m.r||1)<(x.r||1)){old=m;m=null} // x.r: the book's text was made again since this device saved it, so download it again (the place is kept in st.pos)
    if(!m){tdkSay(id,'Downloading…');const c=await fetch('audio/voices.json').then(r=>r.json()),r=await fetch(c.base+'tadoku/'+x.pid+'.zip',{cache:'no-cache'});if(!r.ok)throw new Error('get');
      const all=+r.headers.get('Content-Length')||0,rd_=r.body.getReader(),got=[];let n=0;for(;;){const {done,value}=await rd_.read();if(done)break;got.push(value);n+=value.length;if(all)tdkSay(id,`Downloading ${Math.min(99,Math.floor(n/all*100))}% of ${mb(all)}`)}
      const buf=await new Blob(got).arrayBuffer(),z=await rUnzip(buf),names=mNames(z),mk=await mkInZip(z);if(!names.length||!mk)throw new Error('get');
      m={id:key,name:x.t,title:x.t,page:0,pages:names.length,sec:0,ch:0,ocr:{},mk,tdk:x.id,r:x.r||1,nolink:true,opened:Date.now(),cov:''};await mFilePut({id:key,buf});await mMetaPut(m)}
    tdkSay(id,'');if(!sp&&(curPanel()!==from||rd||mg||document.querySelector('.lscrim'))){dlReady(x.t+' is downloaded.',()=>tdkOpen(x,m));return}await tdkOpen(x,m,sp)}
  catch(e){if(old&&!mg){tdkSay(id,'');return await tdkOpen(x,old,sp)} // no connection: the copy that's here still opens
    if(sp&&sp.tour)return;const t=e&&e.name==='QuotaExceededError'?'This device is out of room. Remove a file you finished and try again.':"The book didn't download. Check your connection and tap Read again.";if(tdkRow(id)&&curPanel()===from)tdkSay(id,t);else banner(t,true)}
  finally{tdkOn=''}}
async function tdkOpen(x,m,sp){if(!sp||!sp.tour)tdkPosSet(x.id,{o:Date.now()});imDraw();if(!sp||!sp.tour){m.opened=Date.now();await mMetaPut(m).catch(()=>{})}return mOpen(m.id,sp)}

// ---- Subtitle files under the YouTube player, shown as page text so pop-up dictionaries can read them ----
const SUBS=STORE+'-subs';
const subAll=()=>{try{return JSON.parse(localStorage.getItem(SUBS)||'{}')}catch(e){return{}}};
function subSave(v,o){const a=subAll();if(o)a[v]=Object.assign(o,{at:Date.now()});else delete a[v];const k=Object.keys(a);if(k.length>8)k.sort((p,q)=>a[p].at-a[q].at).slice(0,k.length-8).forEach(z=>delete a[z]);
  try{localStorage.setItem(SUBS,JSON.stringify(a))}catch(e){try{localStorage.setItem(SUBS,JSON.stringify({[v]:a[v]}))}catch(e2){}}}
// Subtitle files sync on the sheet's Subtitles tab, one row per video: the video, when the file was added or changed, its name,
// then the file in pieces of up to 45,000 characters (a sheet cell holds 50,000). Each sync reads only the first two columns and
// fetches a whole row only when that video's file changed on another device. A file removed on one device is removed on the others.
const SUBB=STORE+'-subbase-';
async function subFileSync(id){if(ls.get(STORE+'-subtab')!==id){const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title);
    if(!have.includes('Subtitles')){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:[{addSheet:{properties:{title:'Subtitles',gridProperties:{frozenRowCount:1,columnCount:30}}}}]})});
      await api(`${SHEETS}/${id}/values/Subtitles!A1?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values:[['Video','Changed','File','Subtitles (in pieces)']]})});ls.del(SUBB+id)}
    ls.set(STORE+'-subtab',id)}
  const r=await api(`${SHEETS}/${id}/values/Subtitles!A2:B?valueRenderOption=UNFORMATTED_VALUE`),rv=(r&&r.values)||[];
  const R={},row={};rv.forEach((x,i)=>{if(x[0]){R[String(x[0])]=+x[1]||0;row[String(x[0])]=i+2}});
  let B={};try{B=JSON.parse(ls.get(SUBB+id)||'{}')||{}}catch(e){}
  const a=subAll(),L={};for(const v in a)L[v]=+a[v].at||0;
  const take=[],drop=[];let push=false;
  for(const v of new Set([...Object.keys(L),...Object.keys(B),...Object.keys(R)])){const l=L[v],b=B[v],rr=R[v];
    if(l!==undefined&&l!==b){if(rr!==l)push=true}
    else if(l!==undefined){if(rr===undefined)drop.push(v);else if(rr!==l)take.push(v)}
    else if(rr!==undefined){if(b===undefined||rr!==b)take.push(v);else push=true}}
  let ch=false;
  for(const v of drop){delete a[v];ch=true}
  if(take.length){const g=await api(`${SHEETS}/${id}/values:batchGet?${take.map(v=>'ranges='+encodeURIComponent(`Subtitles!A${row[v]}:AD${row[v]}`)).join('&')}&valueRenderOption=UNFORMATTED_VALUE`);
    (g.valueRanges||[]).forEach((x,i)=>{const y=(x.values||[])[0]||[];try{const o=JSON.parse(y.slice(3).join(''));if(o&&Array.isArray(o.cues)){o.at=+y[1]||Date.now();a[take[i]]=o;ch=true}}catch(e){}})}
  const k=Object.keys(a);if(k.length>8){k.sort((p,q)=>a[p].at-a[q].at).slice(0,k.length-8).forEach(z=>delete a[z]);push=true;ch=true}
  if(ch){try{localStorage.setItem(SUBS,JSON.stringify(a))}catch(e){}if(yt){yt.vid='';try{subTick(true)}catch(e){}}}
  if(push){const rows=Object.entries(a).sort((p,q)=>q[1].at-p[1].at).map(([v,o])=>{const j=JSON.stringify(Object.assign({},o,{at:undefined})),p=[];for(let i=0;i<j.length;i+=45000)p.push(j.slice(i,i+45000));
      return p.length>26?null:[v,o.at,o.name||'',...p]}).filter(Boolean);
    await api(`${SHEETS}/${id}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges:['Subtitles!A2:AD']})});
    if(rows.length)await api(`${SHEETS}/${id}/values/Subtitles!A2?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values:rows})})}
  const nb={};for(const v in a)nb[v]=+a[v].at||0;ls.set(SUBB+id,JSON.stringify(nb))}
const subTime=s=>{const m=String(s).trim().match(/^(?:(\d+):)?(\d+):(\d+)(?:[.,](\d+))?/);return m?(+m[1]||0)*3600+(+m[2])*60+(+m[3])+(m[4]?+('0.'+m[4]):0):NaN};
// Phones gray out files whose type they don't know, like .ass, so the chooser takes plain and unknown files too. subParse says when one isn't subtitles.
const SUBACC='.srt,.vtt,.ass,.ssa,application/x-subrip,text/vtt,text/plain,application/octet-stream';
function subParse(txt){txt=String(txt).replace(/^﻿/,'').replace(/\r/g,'');const out=[];
  if(/^Dialogue:/m.test(txt)){for(const l of txt.split('\n')){if(!/^Dialogue:/.test(l))continue;const f=l.slice(9).split(',');if(f.length<10)continue;
      const t=f.slice(9).join(',').replace(/\{[^}]*\}/g,'').replace(/\\N/gi,'\n').replace(/\\h/g,' ').trim();const s=subTime(f[1]),e=subTime(f[2]);if(t&&s<e)out.push({s,e,t})}}
  else for(const b of txt.split(/\n\s*\n/)){const L=b.split('\n'),i=L.findIndex(l=>l.includes('-->'));if(i<0)continue;const [a,z]=L[i].split('-->'),s=subTime(a),e=subTime(z);
      const t=L.slice(i+1).join('\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').trim();if(t&&s<e)out.push({s,e,t})}
  return out.sort((p,q)=>p.s-q.s)}
const ytVid=()=>{try{return yt.p.getVideoData().video_id||yt.o.v||''}catch(e){return yt&&yt.o.v||''}};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-dsub]');if(!a)return;const v=yt?ytVid():'';
  a.href=/^[A-Za-z0-9_-]{11}$/.test(v)?'https://downsub.com/?url='+encodeURIComponent('https://www.youtube.com/watch?v='+v):'https://downsub.com/'});
function subBind(){const f=$('ytSubF'),m=$('ytSubM');yt.w.addEventListener('click',e=>{if(m.open&&!m.contains(e.target))m.open=false});f.onchange=async()=>{const file=f.files[0];f.value='';m.open=false;if(!file||!yt)return;let cues=[];
    try{cues=subParse(await file.text())}catch(e){}
    if(!cues.length){banner("That file has no subtitle lines Tsumiage can read. Use an .srt, .vtt or .ass file.",true);return}
    const v=ytVid();yt.cues=cues;yt.subSrc='file';yt.ci=-1;yt.sd=0;yt.subName=file.name;if(v)subSave(v,{name:file.name,cues});subUi();subTick(true);ycHide();banner(`Added ${cues.length} subtitle lines from ${file.name}.`)};
  $('ytMk').onclick=e=>{const b=e.target.closest('[data-mk]');if(!b||!yt||!yt.cues||!yt.p||!yt.p.getCurrentTime)return;const d=subMark(ytMarks(),b.dataset.mk,yt.p.getCurrentTime(),yt.sd||0);if(d!=null)subAt(d);subMkSay($('ytMk'),'',ytMarks())};
  $('ytSubX').onclick=()=>{$('ytSubM').open=false;const v=ytVid();if(v)subSave(v,null);const c=yt.yc&&yt.yc.v===v?yt.yc:null;yt.cues=c?c.cues:null;yt.subSrc=c?'yt':'';yt.subName=c?c.name:'';yt.sd=0;yt.ci=-1;$('ytSub').textContent='';subUi();ycHide();
    if(yt.ccOff){yt.ccOff=false;try{yt.p.loadModule('captions')}catch(e){}}};
  // ‹ Back goes to the start of the line on screen, or the one before when the line has just started, like JitenMPV.
  const go=d=>{if(!yt||!yt.cues||!yt.p)return;const c=yt.cues,sd=yt.sd||0,t=yt.p.getCurrentTime()-sd;let i=yt.ci;if(i<0){i=c.findIndex(x=>x.s>t)-1;if(i<-1)i=c.length-1}
    if(d<0&&i>=0&&t-c[i].s>1.2)d=0;i=Math.max(0,Math.min(c.length-1,i+d));yt.p.seekTo(Math.max(0,c[i].s+sd),true);if(yt.loop)yt.li=i;yt.ci=-1;yt.p.playVideo();subTick(true)};yt.go=go;
  $('ytSubPrev').onclick=()=>go(-1);$('ytSubNext').onclick=()=>go(1);$('ytLoop').onclick=ytLoop;
  const sub=$('ytSub');sub.onpointerenter=e=>{if(e.pointerType!=='mouse'||!yt)return;yt.inSub=true;ytOutStop();if(!dPop&&ytHovOn()&&yt.p&&yt.lg.on&&!ytPaused()){yt.hp=true;yt.p.pauseVideo()}};
  sub.onpointerleave=e=>{if(e.pointerType!=='mouse'||!yt)return;yt.inSub=false;if(yt.hp||yt.lp||(dPop&&dPop===yt.subPop))ytOut()}}
// With a mouse, moving off the subtitle line and its dictionary popup closes the popup and plays on, when pointing at
// the line or a lookup paused the video. A short wait lets the pointer cross the gap between the line and the popup.
// A video paused by hand stays paused; only the popup closes.
function ytPopWatch(){if(!yt||!dPop)return;const el=dPop;yt.subPop=el;yt.inPop=false;
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&yt&&yt.subPop===el){yt.inPop=true;ytOutStop()}});
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&yt&&yt.subPop===el){yt.inPop=false;ytOut()}})}
function ytOutStop(){if(yt&&yt.ot){clearTimeout(yt.ot);yt.ot=0}}
function ytOut(){if(!yt)return;ytOutStop();yt.ot=setTimeout(()=>{if(!yt)return;yt.ot=0;// The popup's deck list opens past its edge, so picking from it isn't moving off the popup.
  if(yt.inSub||yt.inPop||document.querySelector('.lscrim,.dlk [data-dk]:focus'))return;
  const go=yt.hp||yt.lp;if(dPop&&dPop===yt.subPop){dClose();dLast=null}yt.subPop=null;yt.inPop=false;yt.hp=yt.lp=false;if(go){try{yt.p.playVideo()}catch(e){}}},250)}
// The clicks belong to the lines on now, so another file or video starts afresh.
function ytMarks(){if(yt.mkOf!==yt.cues){yt.mkOf=yt.cues;yt.mks={}}return yt.mks}
function ytMkDraw(){const n=$('ytMk');n.hidden=!yt.cues;n.innerHTML=yt.cues?subMkB(ytMarks(),'','Line up the subtitles')+`<p class="mute small submkt">${subMkT(ytMarks())}</p>`:''}
function subUi(){const on=!!(yt&&yt.cues);if(yt)ytMkDraw();['ytLines','ytSubPrev','ytSubNext','ytLoop'].forEach(i=>$(i).hidden=!on);
  // With subtitles on, changing or removing them sits in one Subtitles menu; with none, Add subtitles is a plain button.
  const m=$('ytSubM'),pop=m.querySelector('.ytpop'),add=$('ytSubAdd'),x=$('ytSubX');m.hidden=!on;x.hidden=!on;if(on){pop.append(add,x)}else{m.open=false;m.before(add)}if(!on&&yt&&yt.loop){yt.loop=false;$('ytLoop').setAttribute('aria-pressed','false');$('ytLoop').classList.remove('prim')}
  add.firstChild.textContent=on?'Use a file':'Add subtitles';
  $('ytSubNote').innerHTML=on?`${esc(yt.subName)} · ${yt.cues.length} line${yt.cues.length===1?'':'s'}. Tap a word in the line to look it up. `+cvSubs():ycNote()}
// What the note under the player says when no lines are loaded yet.
function ycNote(){if(yt&&yt.ext)return yt.ycNone?"YouTube has no Japanese captions for this video. You can add a subtitle file (.srt, .vtt or .ass).":"Waiting for the video's Japanese captions. They show here once the video plays.";
  // Phones can't run the extension, so they get the step that works there: a subtitle file the student saves from a site like DownSub.
  // The DownSub link opens with this video's address already in DownSub's box (it reads ?url=), set when tapped so a playlist gives the video playing now.
  if(matchMedia('(hover:none) and (pointer:coarse)').matches)return `On a phone, Tsumiage can't read YouTube's captions. To tap words, <a href="https://downsub.com/" target="_blank" rel="noopener" data-dsub>open this video on DownSub</a>, tap SRT next to Japanese, then come back and tap Add subtitles.`;
  return "To tap the video's own Japanese captions, add the Tsumiage extension from Settings, under Browser extension (Chrome, Edge or Brave on a computer). Or add a subtitle file (.srt, .vtt or .ass)."}
// How many of the subtitles' words the student knows, kept by video.
function cvSubs(){const v=ytVid(),c=yt&&yt.cues;if(!v||!c)return '';cvReady().then(()=>{const n=$('ytSubNote');if(n&&!n.querySelector('.cvp')&&yt&&yt.cues===c)n.insertAdjacentHTML('beforeend',cvTag({key:'y:'+v,sig:'y'+c.length,t:yt.title||yt.subName,k:'y',get:async()=>c.map(x=>x.t).join('\n')}))});return ''}
function subTick(force){if(!yt||!yt.p||!yt.p.getCurrentTime)return;const v=ytVid();
  if(v&&v!==yt.vid){yt.vid=v;ytNow(v);const s=subAll()[v],c=yt.yc&&yt.yc.v===v?yt.yc:null;yt.cues=s?s.cues:c?c.cues:null;yt.subSrc=s?'file':c?'yt':'';yt.subName=s?s.name:c?c.name:'';yt.sd=s&&s.d||0;yt.ci=-1;yt.ycTry=0;yt.ycNone=false;$('ytSub').textContent='';
    if(yt.ccOff){yt.ccOff=false;try{yt.p.loadModule('captions')}catch(e){}}subUi();ycHide();ybLoad()}
  if(yt.ext&&!(yt.yc&&yt.yc.v===v&&!yt.yc.asr)&&!ytPaused())ycPick();
  if(!yt.cues)return;
  // The app's line takes the place of YouTube's own captions, so the line isn't shown twice. With the extension, it hides
  // YouTube's caption box (YouTube keeps downloading captions, so the next video's still come through). Without it, the
  // player's caption part is switched off.
  if(!yt.ext&&!yt.ccOff){yt.ccOff=true;try{yt.p.unloadModule('captions')}catch(e){}}
  const t=yt.p.getCurrentTime()-(yt.sd||0),c=yt.cues;let i=-1;for(let k=0;k<c.length;k++){if(c[k].s>t)break;if(t<c[k].e)i=k}
  if(yt.loop&&!ytPaused()){if(yt.li<0&&i>=0)yt.li=i;const L=c[yt.li];if(L){if(t<L.s-2||t>L.e+2)yt.li=i;else if(t>=L.e+.05){yt.p.seekTo(Math.max(0,L.s+(yt.sd||0)),true);return}}}
  const el=$('ytSub');if(i<0){el.classList.add('old');return}el.classList.remove('old');if(i!==yt.ci||force){yt.ci=i;el.textContent=c[i].t;mnSub()}}

// ---- The video's own captions, through the Tsumiage extension (extension/youtube.js) ----
// YouTube doesn't let other sites read a video's captions, and its player keeps them inside its own frame. With the
// extension, the player hands over each Japanese caption file it downloads. Only messages from this player's own frame count.
const YC_ORIGIN=/^https:\/\/www\.youtube(-nocookie)?\.com$/;
function ycFrame(){try{return yt.p.getIframe()}catch(e){return null}}
function ycPost(o){const f=ycFrame();if(!f||!f.contentWindow)return;let to;try{to=new URL(f.src).origin}catch(e){return}if(!YC_ORIGIN.test(to))return;
  try{f.contentWindow.postMessage(Object.assign({from:'tsumiage-app'},o),to)}catch(e){}}
function ycHide(){if(yt&&yt.ext)ycPost({type:'cc',hide:!!yt.cues})}
// Turns on the video's Japanese captions in the player, so it downloads them: ones a person made first, auto captions if
// that's all there is. These player calls aren't in YouTube's documented list, so any failure is quiet.
function ycPick(){if(!yt||yt.ycNone||yt.ycTry>40)return;yt.ycTry++;try{const P=yt.p,L=P.getOption('captions','tracklist')||[];
  if(!L.length){if(yt.ycTry>=40){yt.ycNone=true;subUi()}return}const cur=P.getOption('captions','track')||{};
  const j=L.filter(t=>/^ja\b/i.test(t.languageCode||'')),want=j.find(t=>t.kind!=='asr')||j[0];
  if(!want){yt.ycNone=true;subUi();return}
  if(/^ja\b/i.test(cur.languageCode||'')&&!cur.translationLanguage&&(cur.kind||'')===(want.kind||''))return;
  if(yt.ycTry%5===1)P.setOption('captions','track',want)}catch(e){}}
function ycTake(m){const v=ytVid();if(!yt||String(m.v)!==v||!/^ja\b/i.test(String(m.lang||''))||m.tl)return;
  const cues=[];for(const c of Array.isArray(m.cues)?m.cues.slice(0,20000):[]){if(!c||typeof c.t!=='string')continue;const s=+c.s,e=+c.e,t=c.t.slice(0,400).trim();if(t&&s>=0&&e>s)cues.push({s,e,t})}
  if(!cues.length)return;const asr=m.kind==='asr';
  if(yt.yc&&yt.yc.v===v&&!yt.yc.asr&&asr)return;
  yt.yc={v,asr,cues,name:asr?'YouTube auto captions':"YouTube's Japanese captions"};yt.ycNone=false;
  if(yt.subSrc==='file')return;
  yt.cues=cues;yt.subSrc='yt';yt.subName=yt.yc.name;yt.sd=0;yt.ci=-1;subUi();subTick(true);ycHide()}
addEventListener('message',e=>{if(!yt||!YC_ORIGIN.test(e.origin))return;const f=ycFrame();if(!f||e.source!==f.contentWindow)return;const m=e.data;
  if(!m||typeof m!=='object'||m.from!=='tsumiage-yt')return;
  if(m.type==='hello'){if(!yt.ext){yt.ext=true;if(yt.ccOff){yt.ccOff=false;try{yt.p.loadModule('captions')}catch(_){}}subUi()}ycHide()}
  else if(m.type==='subs'){yt.ext=true;ycTake(m)}});

// ---- A black bar over subtitles burned into the video, like a strip of tape on the screen ----
// It's placed as a share of the picture (YouTube's 16:9 frame), so it stays over the same spot in full screen.
// Each video keeps its own bar; a new video from the same channel starts with that channel's last bar.
const YBAR=STORE+'-ybar',YB0={on:1,x:.1,y:.8,w:.8,h:.13};
const ybAll=()=>{try{return JSON.parse(localStorage.getItem(YBAR)||'{}')}catch(e){return{}}};
function ybKeys(){let d={};try{d=yt.p.getVideoData()||{}}catch(e){}const v=ytVid();return[v&&'v:'+v,d.author&&'c:'+d.author].filter(Boolean)}
function ybSave(){if(!yt||!yt.bar)return;const a=ybAll(),at=Date.now();for(const k of ybKeys())a[k]=Object.assign({},yt.bar,{at});
  const ks=Object.keys(a);if(ks.length>400)ks.sort((p,q)=>a[p].at-a[q].at).slice(0,ks.length-400).forEach(z=>delete a[z]);try{localStorage.setItem(YBAR,JSON.stringify(a))}catch(e){}}
function ybLoad(){if(!yt)return;const a=ybAll(),k=ybKeys(),b=k.map(z=>a[z]).find(Boolean);yt.bar=b?{on:b.on,x:b.x,y:b.y,w:b.w,h:b.h}:null;ybDraw()}
// The picture's box inside the frame, for a 16:9 video.
function ybPic(){const r=$('ytFr').getBoundingClientRect();let w=r.width,h=w*9/16;if(h>r.height){h=r.height;w=h*16/9}return{l:(r.width-w)/2,t:(r.height-h)/2,w,h}}
function ybDraw(){if(!yt)return;const el=$('ytBar'),b=yt.bar,on=!!(b&&b.on);el.hidden=!on;const k=$('ytBarB');k.setAttribute('aria-pressed',on);k.classList.toggle('prim',on);if(!on)return;
  const p=ybPic();Object.assign(el.style,{left:p.l+b.x*p.w+'px',top:p.t+b.y*p.h+'px',width:b.w*p.w+'px',height:b.h*p.h+'px'})}
function ybToggle(){if(!yt)return;const b=yt.bar||Object.assign({},YB0);b.on=yt.bar&&yt.bar.on?0:1;yt.bar=b;ybDraw();ybSave();
  banner(b.on?'Black bar on. Drag it over the burned-in subtitles, and drag its corner to resize.':'Black bar off.')}
function ybBind(){const el=$('ytBar');el.onpointerdown=e=>{if(!yt||!yt.bar||e.button>0)return;e.preventDefault();const rs=e.target.classList.contains('ytbarr'),p=ybPic(),b0=Object.assign({},yt.bar),x0=e.clientX,y0=e.clientY;
    el.setPointerCapture(e.pointerId);el.classList.add('drag');
    const mv=ev=>{const dx=(ev.clientX-x0)/p.w,dy=(ev.clientY-y0)/p.h,b=yt.bar,c=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
      if(rs){b.w=c(b0.w+dx,.05,1-b0.x);b.h=c(b0.h+dy,.03,1-b0.y)}else{b.x=c(b0.x+dx,0,1-b0.w);b.y=c(b0.y+dy,0,1-b0.h)}ybDraw()};
    const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.classList.remove('drag');ybSave()};
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)};
  $('ytBarB').onclick=ybToggle;if(window.ResizeObserver){yt.ro=new ResizeObserver(()=>ybDraw());yt.ro.observe($('ytFr'))}}

// ---- Events ----
if($('p-read')){
  $('imSeg').onclick=e=>{const b=e.target.closest('button[data-s]');if(!b)return;imPrefSet({sec:b.dataset.s});imDraw()};
  $('ytGo').onclick=()=>{const o=ytParse($('ytQ').value);if(!o){banner('Paste a YouTube video or playlist link, like https://www.youtube.com/watch?v=…',true);return}$('ytQ').value='';ytOpen(o,'YouTube video')};
  $('ytQ').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('ytGo').click()}};
  $('p-read').addEventListener('click',e=>{const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
    if(d.done!==undefined)imDoneTap(t);else if(d.azo)azOpen(d.azo,t);else if(d.wp)wpOpen(d.wp);
    else if(d.imgo){const x=imFind(d.imgo);if(x)outOpen(x.u,x.c,x.t)}
    else if(d.yt){const x=imFind(d.yt);if(x){if(ytPlain(x)&&x.pl)ytOpen({list:x.pl},x.t,x.t);else ytItemIds(x).then(v=>{if(v&&v.length)ytOpen({v:v[0],ids:v.slice(1,150)},x.t,x.t)}).catch(()=>{})}}
    else if(d.ytch){const open=imPref().ytch===d.ytch?'':d.ytch;imPrefSet({ytch:open});document.querySelectorAll('[data-ytch]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.ytch===open));document.querySelectorAll('.ytvs').forEach(b=>b.hidden=b.id!=='yv-'+open);if(open)ytVids(open)}
    else if(d.ytmore)ytVids(d.ytmore,true);
    else if(d.ytv){const x=imFind(d.ytn),row=t.closest('.ytvrow'),tt=row&&row.querySelector('.ytvt').textContent;ytOpen({v:d.ytv},tt&&!/Loading/.test(tt)?tt:(x?x.t:'YouTube video'),x?x.t:undefined)}
    else if(d.ytgo){const x=imFind(d.ytgo);if(x)outOpen(x.u||'https://www.youtube.com/channel/'+x.ch,1,x.t)}
    else if(d.podt){const open=imPref().pod===d.podt?'':d.podt;imPrefSet({pod:open});document.querySelectorAll('[data-podt]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.podt===open));document.querySelectorAll('.podeps:not(.ytvs)').forEach(b=>b.hidden=b.id!=='pe-'+open);if(open)podEps(open)}
    else if(d.podr)podEps(d.podr,true);
    else if(d.pemore)podEps(d.pemore,false,true);
    else if(d.tdkm)tdkRead(d.tdkm);else if(d.tdkl)tdkListen(d.tdkl);else if(d.azl)azListen(d.azl,t);
    else if(d.ep){const [id,i]=d.ep.split('|');podPlay(id,+i)}});
}
