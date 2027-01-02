// ---------- Your cards: the card browser (v225) ----------
// Opens on every card, newest first. The tabs are the usual states; Filters has the rest (other states, type, deck, when added, tags,
// the order) and the Anki-style search terms. A search looks through every card, whichever tab was on. The list loads 100 more rows as
// you scroll. Tap a card for its info, or change several together from the ⋯ menu or by pressing and holding one.
// st: the states shown (none = all; one that has a tab is that tab). sort: '' = the usual order for the tab. was: the tab to go back to
// after a search. more: how many cards match the search outside the tab and filters.
const ycNewState=()=>({st:new Set(),ty:'',dk:'',add:0,tag:'',x:new Set(),sort:'',dir:1,q:'',n:100,sel:null,list:[],was:null,more:0});
let YC=ycNewState();
const YCT=[['','All'],['due','Due'],['new','New'],['lrn','Learning'],['acq','Acquired']];
const YCS={due:'Due',new:'New',lrn:'Learning',rev:'In reviews',acq:'Acquired',sus:'Suspended',bl:'Blacklisted',bur:'Buried'};
const YCX={lch:'Leeches',dup:'Duplicates',today:'Reviewed today'};
// Each order's name, then what it's called one way and the other. The first is the way it starts.
const YCSORT={due:['Due date','Soonest first','Latest first'],add:['Date added','Newest first','Oldest first'],ivl:['Interval','Shortest first','Longest first'],lap:['Times forgotten','Most first','Fewest first'],
  dif:['Difficulty','Hardest first','Easiest first'],reps:['Reviews','Most first','Fewest first'],az:['A to Z','In order','Reversed']};
const ycDir0=k=>/^(lap|dif|reps|add)$/.test(k)?-1:1,ycDirN=()=>YCSORT[YC.sort][YC.dir===ycDir0(YC.sort)?1:2];
// The tab that's on: '' is All, null when Filters has states no tab stands for.
const ycTab=()=>!YC.st.size?'':YC.st.size===1&&YCT.some(t=>t[0]&&YC.st.has(t[0]))?[...YC.st][0]:null;
const ycFn=()=>(ycTab()==null?YC.st.size:0)+(YC.ty?1:0)+(YC.dk?1:0)+(YC.add?1:0)+(YC.tag?1:0)+YC.x.size;
function ycClear(){YC.st.clear();YC.ty='';YC.dk='';YC.add=0;YC.tag='';YC.x.clear();YC.sort='';YC.was=null}
// The usual order for what's on: All and Acquired newest first, New in the order the cards come up, the rest soonest due first.
const ycUsual=()=>{const t=ycTab();return t==='new'?'nu':t==='due'||t==='lrn'||YC.st.has('rev')?'due':'add'};
const YCUS={nu:'next up first',due:'soonest due first',add:'newest first'};
// The count line says what the tab's cards are, since Learning and Acquired don't explain themselves.
const YCWH={due:' to review now',new:' not studied yet',lrn:' you just started or just forgot',acq:' you know, out of your reviews'};
// Newest first, but a word list added in one go (its cards sit seconds apart) reads from its first word, not its last.
function ycNewest(cs){const by=new Map(),at=new Map();for(const c of cs){const k=c.wl&&c.wl!==SME&&c.wl!=='mined'&&c.wl!=='own'?c.wl:'';if(!k){at.set(c,{a:c.a,i:0});continue}by.has(k)?by.get(k).push(c):by.set(k,[c])}
  let i=0;for(const g of by.values()){let b=null,l=0;for(const c of g.sort((p,q)=>p.a-q.a)){if(!b||c.a-l>36e5)b={a:0,i:++i};b.a=l=c.a;at.set(c,b)}}
  return cs.sort((p,q)=>{const x=at.get(p),y=at.get(q);return x===y?p.a-q.a:y.a-x.a||x.i-y.i})}
const ycOn=(c,n=Date.now())=>!c.sus&&!(c.bur>n);
function ycState(c,k,now){switch(k){case 'due':return ycOn(c,now)&&c.q.st!==0&&c.q.due<=now;case 'new':return !c.sus&&c.q.st===0;
  case 'lrn':return !c.sus&&(c.q.st===1||c.q.st===3);case 'rev':return !c.sus&&c.q.st!==0;case 'acq':return c.sus===2;case 'sus':return c.sus===1;
  case 'bl':return c.sus===3;case 'bur':return !c.sus&&c.bur>now}return false}
const ycTags=c=>Array.isArray(c.g)?c.g:[];
function ycAllTags(){const s=new Set();for(const c of sLive())ycTags(c).forEach(t=>s.add(t));return [...s].sort()}
function ycDupSet(cs){const m=new Map();for(const c of cs){if(c.t==='k')continue;const k=c.w+'|'+(c.r||'');m.set(k,(m.get(k)||0)+1)}return m}
// Days until a card is due (0 = due today or earlier).
const ycDays=(c,now)=>c.q.st===0?Infinity:Math.max(0,Math.round((sMid(c.q.due)-sMid(now))/SDAY));
const ycIvl=c=>c.q.st===2?(c.q.ivl||Math.max(1,Math.round((sMid(c.q.due)-sMid(c.q.last||c.q.due))/SDAY))):0;
// Search terms, like Anki's: is:due, deck:"From Jiten", tag:verbs, ivl>30, lapses>3, reps<5, due<7, added:7, rated:1. A - in front leaves matches out.
function ycParse(q){const out=[];const re=/(-?)(?:(\w+):"([^"]*)"|(\w+)(:|>=|<=|>|<|=)(\S+)|"([^"]*)"|(\S+))/g;let m;
  while((m=re.exec(q))){const neg=!!m[1];if(m[2])out.push({neg,k:m[2].toLowerCase(),op:':',v:m[3]});else if(m[4])out.push({neg,k:m[4].toLowerCase(),op:m[5],v:m[6]});
    else out.push({neg,k:'',op:'',v:m[7]!=null?m[7]:m[8]})}return out}
const YCIS={due:'due',new:'new',learn:'lrn',learning:'lrn',review:'rev',acquired:'acq',suspended:'sus',blacklisted:'bl',buried:'bur'};
function ycTerm(t,c,ctx){const v=t.v,num=+v,cmp=(a)=>t.op==='>'?a>num:t.op==='<'?a<num:t.op==='>='?a>=num:t.op==='<='?a<=num:a===num;
  switch(t.k){
    case '':{const s=v.toLowerCase(),h=dHira(v);return c.w.includes(v)||(h&&dHira(c.r||'').includes(h))||(c.m||'').toLowerCase().includes(s)||(c.n||'').toLowerCase().includes(s)||(c.s||'').includes(v)}
    case 'is':{const x=v.toLowerCase();if(YCIS[x])return ycState(c,YCIS[x],ctx.now);if(x==='leech')return sLeech(c);if(x==='kanji')return c.t==='k';if(x==='word')return c.t!=='k';if(x==='dup')return c.t!=='k'&&ctx.dup().get(c.w+'|'+(c.r||''))>1;return false}
    case 'deck':return sDeckName(sDeckOfC(c)).toLowerCase().includes(v.toLowerCase());
    case 'tag':return ycTags(c).some(g=>g.toLowerCase()===v.toLowerCase());
    case 'ivl':case 'interval':return t.op!==':'&&cmp(ycIvl(c));
    case 'lapses':case 'lapse':case 'lap':return t.op!==':'&&cmp(c.q.lap||0);
    case 'reps':case 'reviews':return t.op!==':'&&cmp(c.q.reps||0);
    case 'due':return c.q.st!==0&&(t.op===':'?ycDays(c,ctx.now)<=num:cmp(ycDays(c,ctx.now)));
    case 'added':return c.a>=sDayDue(ctx.now,-(Math.max(1,num)-1));
    case 'rated':return (ctx.last().get(c.id)||0)>=sDayDue(ctx.now,-(Math.max(1,num)-1));
    case 'prop':{const mm=/^(ivl|lapses|reps|due)(>=|<=|>|<|=)(-?\d+)$/.exec(v);return mm?ycTerm({k:mm[1],op:mm[2],v:mm[3]},c,ctx):false}}
  return ycTerm({k:'',v:t.k+t.op+t.v},c,ctx)}
function ycFilter(){const now=Date.now();let cs=sLive();let dupM=null,lastM=null;
  const ctx={now,dup:()=>dupM||(dupM=ycDupSet(sLive())),last:()=>{if(lastM)return lastM;lastM=new Map();for(const r of SR.revs.values()){if(r.undone)continue;if((lastM.get(r.c)||0)<r.t)lastM.set(r.c,r.t)}return lastM}};
  if(YC.st.size)cs=cs.filter(c=>[...YC.st].some(k=>ycState(c,k,now)));
  if(YC.ty)cs=cs.filter(c=>YC.ty==='k'?c.t==='k':c.t!=='k');
  if(YC.dk)cs=cs.filter(c=>sDeckOfC(c)===YC.dk);
  if(YC.add)cs=cs.filter(c=>c.a>=sDayDue(now,-(YC.add-1)));
  if(YC.tag)cs=cs.filter(c=>ycTags(c).includes(YC.tag));
  if(YC.x.has('lch'))cs=cs.filter(sLeech);
  if(YC.x.has('dup'))cs=cs.filter(c=>c.t!=='k'&&ctx.dup().get(c.w+'|'+(c.r||''))>1);
  if(YC.x.has('today'))cs=cs.filter(c=>(ctx.last().get(c.id)||0)>=sMid(now));
  const ts=ycParse(YC.q.trim()),hit=c=>ts.every(t=>ycTerm(t,c,ctx)!==t.neg);YC.more=0;
  if(ts.length){cs=cs.filter(hit);if(YC.st.size||ycFn())YC.more=sLive().filter(hit).length-cs.length}
  const us=YC.sort?'':ycUsual();if(us==='add'||YC.sort==='add'&&YC.dir<0)ycNewest(cs);
  else if(us==='nu'){const r=new Map(sNewList(sLive().filter(c=>ycOn(c,now)),sKMap()).map((c,i)=>[c.id,i])),k=c=>r.has(c.id)?r.get(c.id):1e9;cs.sort((a,b)=>k(a)-k(b)||a.a-b.a)}
  else{const so=YC.sort||us,d=YC.sort?YC.dir:1,key={due:c=>c.q.st===0?9e15:c.q.due,add:c=>c.a,ivl:ycIvl,lap:c=>c.q.lap||0,dif:c=>c.q.D||0,reps:c=>c.q.reps||0}[so];
    if(so==='az')cs.sort((a,b)=>d*(a.r||a.w).localeCompare(b.r||b.w,'ja'));else cs.sort((a,b)=>d*(key(a)-key(b))||b.a-a.a)}
  if(YC.x.has('dup'))cs.sort((a,b)=>(a.w+'|'+a.r).localeCompare(b.w+'|'+b.r,'ja')||a.a-b.a);
  return cs}
function ycWhen(c,km,now){if(c.sus===3)return 'blacklisted';if(c.sus===2)return 'acquired';if(c.sus)return 'suspended';if(c.bur>now)return 'buried';
  if(c.q.st===0)return sLocked(c,km)?'after its kanji':'new';if(c.q.due<=now)return 'due';
  if(c.q.st===2){const n=ycDays(c,now);return n<=1?'tomorrow':'in '+sWait({st:2,ivl:n},now)}return 'learning'}
function ycRow(c,km,now){const on=YC.sel&&YC.sel.has(c.id),w=ycWhen(c,km,now);
  return `<button type="button" class="srsc${YC.sel?' ycsel':''}${on?' on':''}" data-c="${esc(c.id)}"${YC.sel?` role="checkbox" aria-checked="${on}"`:''}>${YC.sel?'<i class="ycbox" aria-hidden="true"></i>':''}<span class="srscw" lang="ja">${c.t==='k'?'<i class="srsk">字</i>':''}<b>${esc(c.w)}</b>${c.r&&c.r!==c.w?` <span class="mute">${esc(c.r)}</span>`:''}</span><span class="srscm">${esc(c.m||'')}${ycTags(c).length?` <span class="yctag">${ycTags(c).map(esc).join(' · ')}</span>`:''}</span><span class="srscd small yc-${w==='due'?'due':/^(acquired|suspended|blacklisted|buried)$/.test(w)?'off':'n'}">${w}</span></button>`}
function ycChipsHtml(){const ch=[];if(ycTab()==null)YC.st.forEach(k=>ch.push(['st',k,YCS[k]]));if(YC.ty)ch.push(['ty','',YC.ty==='k'?'Kanji':'Words']);if(YC.dk)ch.push(['dk','',sDeckName(YC.dk)]);
  if(YC.add)ch.push(['add','',YC.add===1?'Added today':`Added in the last ${YC.add} days`]);if(YC.tag)ch.push(['tag','','Tag: '+YC.tag]);YC.x.forEach(k=>ch.push(['x',k,YCX[k]]));
  if(YC.sort)ch.push(['sort','',YCSORT[YC.sort][0]+': '+ycDirN().toLowerCase()]);
  return ch.map(([g,k,t])=>`<button type="button" class="ycchip" data-ycrm="${g}" data-k="${esc(k)}" aria-label="Remove filter ${esc(t)}">${esc(t)} <span aria-hidden="true">×</span></button>`).join('')}
// With nothing to show: what that means on this tab.
const YCNO={due:'Nothing is due right now.',new:'No new cards are waiting.',lrn:'No cards are in learning right now.',acq:'No acquired cards yet.'};
function ycNone(){const t=ycTab();if(!sLive().length)return 'No cards yet. Tap a word in a book, manga or subtitle line, or look one up in the dictionary at the top, and press + Add. Or add a word list under Decks.';
  return YC.q.trim()?YC.more?'':'None of your cards match this search.':t&&!ycFn()?YCNO[t]:'No cards match these filters.'}
// A search that a tab or filter is hiding cards from says so, with one tap to see them.
function ycMoreRow(n){const w=[ycTab()?YCS[ycTab()]:'',ycFn()?'your filters':''].filter(Boolean).join(' and ');
  return `<p class="ycout"><span>${n?`${YC.more.toLocaleString()} more ${YC.more===1?'card matches':'cards match'} outside ${w}.`:`No matches in ${w}, but ${YC.more.toLocaleString()} of your other cards ${YC.more===1?'does':'do'}.`}</span> <button type="button" class="linkbtn" data-ycall>Show ${YC.more===1?'it':'them'}</button></p>`}
function ycDraw(keep){const box=$('srsList');if(!box)return;const now=Date.now(),km=sKMap();
  if(!keep)YC.n=100;YC.list=ycFilter();const cs=YC.list,f=v=>v.toLocaleString();
  const ch=$('ycChips'),t=ycTab(),nf=ycFn()+(YC.sort?1:0);ch.innerHTML=ycChipsHtml();ch.hidden=!ch.innerHTML;$('ycFn').textContent=nf?` (${nf})`:'';$('ycFilt').classList.toggle('on',!!nf);
  $('ycTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t)));
  $('ycCount').innerHTML=ycCountHtml(cs,t);
  const gk=gkRows(cs),no=cs.length||gk?'':ycNone();ycList(box,cs,gk,no,km,now,()=>ycDraw(true));
  ycBulkBar()}
// What the list shows, in words: how many cards, and in what order.
function ycCountHtml(cs,t){const f=v=>v.toLocaleString();return `${f(cs.length)} card${cs.length===1?'':'s'}${t&&cs.length?`<span>${YCWH[t]}</span>`:YC.sort||cs.length<2?'':`<span>, ${ycUsual()==='add'&&/^(genki|f:)/.test(YC.dk)?'in list order':YCUS[ycUsual()]}</span>`}`}
// The rows themselves, for Your cards and for a deck opened under Decks. 100 more load as the end comes near.
function ycList(box,cs,gk,no,km,now,again){const S=YC,f=v=>v.toLocaleString(),a=document.activeElement,at=a&&box.contains(a)&&a.dataset.c;
  box.innerHTML=(YC.more?ycMoreRow(cs.length||gk):'')+(cs.length?cs.slice(0,YC.n).map(c=>ycRow(c,km,now)).join('')+(cs.length>YC.n?`<div class="ycmore"><button type="button" class="linkbtn" data-ycmore>Show more (${f(cs.length-YC.n)} left)</button></div>`:''):no?`<p class="mute">${no}</p>`:'')+gk;
  if(at){const r=[...box.querySelectorAll('[data-c]')].find(x=>x.dataset.c===at);if(r)r.focus({preventScroll:true})} // the row the keyboard is on
  const b=box.querySelector('[data-ycmore]'),m=b&&b.parentNode;if(m&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();S.n+=100;again()}},{rootMargin:'400px'});io.observe(m)}}
// ----- a deck opened under Decks: its name, its cards, and Due, New, Learning or Acquired to show only those (v599) -----
// It has its own list state (DV), so Your cards keeps its search and filters. dkvIn lends that state to the functions Your cards uses.
let DV=null;const dkvIn=fn=>{const o=YC;YC=DV;try{return fn()}finally{YC=o}},dkvOn=()=>!!DV&&!$('p-words').hidden&&$('srsDeckFold').open;
// Closing it takes its step off the browser's history (back.js), and the browser would then scroll to where the page was a moment after opening: 'manual' stops that.
function dkvOpen(k){history.scrollRestoration='manual';DV=Object.assign(ycNewState(),{dk:k,dv:1,y:scrollY});if(ycS!==YC)ycSelOff();gkShown=100;dkvDraw();const v=$('dkView'),t=v.getBoundingClientRect().top;
  $('dkBack').focus({preventScroll:true});if(t<100||t>innerHeight/2)v.scrollIntoView({block:'start'})}
// Back to the decks, where they were on the screen.
function dkvClose(){if(!DV)return;const {dk,y}=DV;DV=null;ycSelOff();dkvDraw();const b=[...$('wlLists').querySelectorAll('[data-dks]')].find(x=>x.dataset.dks===dk);if(b)b.focus({preventScroll:true});scrollTo(0,y);setTimeout(()=>{if(!DV)history.scrollRestoration='auto'},1500)}
function dkvDraw(){const v=$('dkView');v.hidden=!DV;$('dkAll').hidden=!!DV;if(!DV){$('dkList').innerHTML='';return}
  const k=DV.dk,d=sDecks().find(d=>d.k===k);if(!d){DV=null;ycSelOff();return dkvDraw()} // its last card went somewhere else
  $('dkvN').textContent=sDeckName(k);$('dkvS').textContent=sDkCounts(d);
  const L=$('dkvL'),lp=lpDecks().has(k);L.hidden=!lp;if(lp){L.open=lpOpen.has(k);L.querySelector('summary').textContent=k==='first'?'Levels':'Lessons';L.querySelector('.dklp').innerHTML=L.open?lpHtml(k):''}
  dkvIn(()=>{const now=Date.now(),t=ycTab();$('dkvT').querySelectorAll('button').forEach(b=>{const on=b.dataset.t===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    const cs=YC.list=ycFilter(),gk=gkRows(cs);$('dkvC').innerHTML=ycCountHtml(cs,t);$('dkvH').hidden=!cs.length;ycList($('dkList'),cs,gk,cs.length||gk?'':t?YCNO[t]:'No cards in this deck yet.',sKMap(),now,dkvDraw)});if(DV.sel&&!d.n&&!d.kj)ycSelOff();ycBulkBar()}
// ----- select cards and act on them together -----
// ycS is the list being ticked: Your cards (YC) or the opened deck (DV), one at a time.
let ycS=YC;const ycSelDraw=()=>ycS===DV?dkvDraw():ycDraw(true);
function ycSelStart(id,S=YC){if(ycS!==S&&ycS.sel)ycSelEnd();ycS=S;S.sel=new Set(id?[id]:[]);ycSelDraw()}
function ycSelEnd(){ycS.sel=null;ycSelDraw()}
function ycSelOff(){if(ycS===YC)return;ycS.sel=null;ycS=YC;ycBulkBar()} // the opened deck is closing
function ycBulkBar(){const b=$('ycBulk');if(!b)return;const on=!!ycS.sel&&!$('p-words').hidden&&(ycS===YC||dkvOn());b.hidden=!on;document.body.classList.toggle('ycbulking',on);$('ycMenu').hidden=!!YC.sel;$('dkvSel').hidden=!!(DV&&DV.sel);if(!on)return;
  const n=ycS.sel.size,cs=ycSelCards(),allSus=n&&cs.every(c=>c.sus===1),allAcq=n&&cs.every(c=>c.sus===2);
  $('ycBn').textContent=n?`${n.toLocaleString()} ticked`:'Tick the cards to change';const all=$('ycAll');all.hidden=ycS.list.every(c=>ycS.sel.has(c.id));all.textContent=`Tick all ${ycS.list.length.toLocaleString()}`;
  $('ycBSus').textContent=allSus?'Unsuspend':'Suspend';$('ycBAcq').textContent=allAcq?'Unacquire':'Acquire';
  b.querySelectorAll('[data-yb]').forEach(x=>x.disabled=!n);document.body.style.setProperty('--ycb',b.offsetHeight+'px')}
// Sheets opened from Your cards take the keyboard with them, and give it back to the card or button they came from.
function ycSheet(html,click){const a=document.activeElement,id=a&&a.dataset&&a.dataset.c,L=a&&a.closest&&a.closest('.srslist')||$('srsList'),sh=lsheet(html,click,()=>setTimeout(()=>{if(document.activeElement!==document.body||document.querySelector('.lscrim:not([hidden])'))return;
    const b=a&&a.isConnected&&a!==document.body?a:id&&[...L.querySelectorAll('[data-c]')].find(x=>x.dataset.c===id);if(b)b.focus({preventScroll:true})}));
  const s=sh.el.querySelector('.lsheet');s.tabIndex=-1;s.focus({preventScroll:true});return sh}
// The ⋯ menu: what's needed now and then, each with what it does.
function ycMenu(){ycSheet(`<h3>Your cards<button class="x" data-close aria-label="Close">×</button></h3><div class="ycacts ycmenu">
    <button type="button" data-ym="sel"${YC.list.length?'':' disabled'}><b>Change several cards</b><small>Tick cards, then suspend, acquire, move, tag or delete them together. Pressing and holding a card does this too.</small></button>
    <button type="button" data-ym="del"><b>Recently deleted</b><small>Bring back a card you deleted.</small></button></div>`,
    (e,close)=>{const b=e.target.closest('[data-ym]');if(!b)return;close();if(b.dataset.ym==='sel'){ycSelStart();$('srsCardsFold').scrollIntoView({block:'start'})}else ycDeleted()})}
let ycUndoT=0;
async function ycApply(cs,fn,msg){if(!cs.length)return;const before=cs.map(c=>JSON.parse(JSON.stringify(c))),now=Date.now();
  cs.forEach(c=>{fn(c);c.u=now});await sPutCards(cs);srsChanged();ycUndoShow(msg,before);
  // Ticks stay for another action while every ticked card is still on show. Otherwise they all come off, so the next action can't reach a card out of sight.
  if(ycS.sel&&ycS.sel.size){const on=new Set(ycS.list.map(c=>c.id));if([...ycS.sel].some(id=>!on.has(id))){ycS.sel=new Set();ycSelDraw()}}}
// undo: what Undo does, where putting the cards back as they were (before) isn't enough.
function ycUndoShow(msg,before,undo){const u=$('ycUndo');u.querySelector('span').textContent=msg;u.hidden=false;clearTimeout(ycUndoT);ycUndoT=setTimeout(()=>u.hidden=true,9000);
  u.querySelector('button').onclick=async()=>{u.hidden=true;if(undo)return undo();const now=Date.now();before.forEach(c=>{c.u=now;SR.cards.set(c.id,c)});await sPutCards(before);srsChanged()}}
const ycN=(n,w)=>`${n.toLocaleString()} card${n===1?'':'s'}${w?' '+w:''}`;
// Every ticked card, also ones a later search doesn't show, so what's done matches the number ticked.
const ycSelCards=()=>sLive().filter(c=>ycS.sel&&ycS.sel.has(c.id));
// One place for each action, used by the bottom bar (many cards) and by a card's info sheet (one card).
const YCA={
  sus:cs=>{const un=cs.every(c=>c.sus===1);return ycApply(cs,c=>{c.sus=un?0:1},un?`Unsuspended ${ycN(cs.length)}.`:`Suspended ${ycN(cs.length)}. ${cs.length===1?'It stays':'They stay'} out of your reviews until you unsuspend ${cs.length===1?'it':'them'}.`)},
  acq:cs=>{const un=cs.every(c=>c.sus===2),far=un?cs.filter(sOver).length:0;return ycApply(cs,c=>{if(un)sUnacq(c);else c.sus=2},un?`Unacquired ${ycN(cs.length)}.${!far?'':cs.length===1?" It's due today.":` ${far.toLocaleString()} ${far===1?'is':'are'} due today.`}`:`Acquired ${ycN(cs.length)}. ${cs.length===1?'It stays':'They stay'} out of your reviews.`)},
  bury:cs=>{const un=cs.every(c=>c.bur>Date.now()),t=sDayDue(Date.now(),1);return ycApply(cs,c=>{c.bur=un?Date.now():t},un?`Unburied ${ycN(cs.length)}.`:`Buried ${ycN(cs.length)} until tomorrow.`)},
  bl:cs=>{const un=cs.every(c=>c.sus===3);return ycApply(cs,c=>{c.sus=un?0:3},un?`Took ${ycN(cs.length)} off the blacklist.`:`Blacklisted ${ycN(cs.length)}. ${cs.length===1?'It stays':'They stay'} out of your reviews and your stats.`)},
  reset:cs=>confirm(`Start ${ycN(cs.length)} over as new? ${cs.length===1?'Its':'Their'} review history stays.`)&&ycApply(cs,sFresh,`${ycN(cs.length)} started over as new.`),
  clear:cs=>ycApply(cs,c=>{c.q=Object.assign({},c.q,{lap:0})},`Cleared times forgotten on ${ycN(cs.length)}.`),
  del:cs=>confirm(`Delete ${ycN(cs.length)}? You can bring them back from Recently deleted.`)&&ycApply(cs,c=>{c.x=1},`Deleted ${ycN(cs.length)}.`)};
function ycMove(cs){const ws=cs.filter(c=>c.t!=='k'),ds=sDeckBase();
  const sh=ycSheet(`<h3>Move to deck<button class="x" data-close aria-label="Close">×</button></h3>
    ${ws.length<cs.length?`<p class="mute small">Kanji cards follow the decks of the words that use them, so ${ycN(cs.length-ws.length)} ${cs.length-ws.length===1?'stays where it is':'stay where they are'}.</p>`:''}
    ${!ws.length?'':`<div class="ycpick">${ds.map(d=>`<button type="button" data-mv="${esc(d.k)}">${esc(sDeckName(d.k))}</button>`).join('')}</div>
    <label class="srsl">Or a new deck<input id="ycNewDk" maxlength="60" placeholder="Deck name" data-nofocus></label><button type="button" id="ycNewDkOk">Move to the new deck</button>`}`,
    (e,close)=>{const b=e.target.closest('[data-mv]');if(b){close();go(b.dataset.mv)}});
  const go=k=>ycApply(ws,c=>{c.wl=k},`Moved ${ycN(ws.length)} to ${sDeckName(k)}.`);
  if(ws.length)sh.el.querySelector('#ycNewDkOk').onclick=()=>{const v=sh.el.querySelector('#ycNewDk').value.trim();if(!v)return;sh.close();go('f:'+v)}}
function ycDue(cs){const sh=ycSheet(`<h3>Set due date<button class="x" data-close aria-label="Close">×</button></h3>
    <label class="srsl">Days from today: 0 is today, 7 is a week, 60-90 picks a day in that range<input id="ycDays" inputmode="numeric" placeholder="7" data-nofocus></label>
    <label class="chkrow"><input type="checkbox" id="ycKeep"><span>Keep each card's interval (only the date moves)</span></label>
    <p class="mute small">New and learning cards become review cards due on that day.</p>
    <div class="srsrow"><button type="button" class="prim" id="ycDueOk">Set the date</button></div>`);
  sh.el.querySelector('#ycDueOk').onclick=()=>{const m=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(sh.el.querySelector('#ycDays').value);if(!m)return;const a=+m[1],b=m[2]?+m[2]:a,lo=Math.min(a,b),hi=Math.max(a,b),keep=sh.el.querySelector('#ycKeep').checked,now=Date.now();sh.close();
    ycApply(cs,c=>{const n=lo+Math.floor(Math.random()*(hi-lo+1)),q=Object.assign({},c.q);q.due=sDayDue(now,n);
      if(q.st!==2){q.st=2;q.step=0;q.ivl=Math.max(1,n);q.S=q.S||Math.max(1,n);q.D=q.D||5;q.last=q.last||now;q.reps=q.reps||0}else if(!keep){q.ivl=Math.max(1,n)}q.r=sPref().ret;delete q.o;c.q=q;c.bur=c.bur&&now},
      `Set ${ycN(cs.length)} due ${lo===hi?(lo===0?'today':lo===1?'tomorrow':'in '+lo+' days'):'in '+lo+' to '+hi+' days'}.`)}}
function ycTag(cs,rm){const have=[...new Set(cs.flatMap(ycTags))].sort(),all=ycAllTags();
  const sh=ycSheet(`<h3>${rm?'Remove a tag':'Add a tag'}<button class="x" data-close aria-label="Close">×</button></h3>
    ${(rm?have:all).length?`<div class="ycpick">${(rm?have:all).map(t=>`<button type="button" data-tg="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:rm?'<p class="mute small">These cards have no tags.</p>':''}
    ${rm?'':`<label class="srsl">New tag<input id="ycTagIn" maxlength="30" placeholder="verbs, food, N3…" data-nofocus></label><button type="button" id="ycTagOk">Add the tag</button>`}`,
    (e,close)=>{const b=e.target.closest('[data-tg]');if(b){close();go(b.dataset.tg)}});
  const go=t=>{t=t.trim().replace(/\s+/g,'-');if(!t)return;ycApply(cs,c=>{const g=ycTags(c).filter(x=>x!==t);if(!rm)g.push(t);c.g=g},rm?`Removed ${t} from ${ycN(cs.length)}.`:`Tagged ${ycN(cs.length)} ${t}.`)};
  const ok=sh.el.querySelector('#ycTagOk');if(ok)ok.onclick=()=>{const v=sh.el.querySelector('#ycTagIn').value;sh.close();go(v)}}
// bar: opened from the bar under ticked cards, which has Move itself.
function ycMoreSheet(cs,after,bar){const one=cs.length===1,c=cs[0],now=Date.now(),bur=cs.every(x=>x.bur>now);
  ycSheet(`<h3>${one?esc(c.w):ycN(cs.length)}<button class="x" data-close aria-label="Close">×</button></h3><div class="ycacts">
    ${bar||c.t==='k'?'':'<button type="button" data-ya="move">Move to deck</button>'}<button type="button" data-ya="due">Set due date</button><button type="button" data-ya="bury">${bur?'Unbury':'Bury until tomorrow'}</button>
    <button type="button" data-ya="tag">Add a tag</button>${cs.some(x=>ycTags(x).length)?'<button type="button" data-ya="untag">Remove a tag</button>':''}
    ${cs.some(x=>x.q.lap)?'<button type="button" data-ya="clear">Clear times forgotten</button>':''}<button type="button" data-ya="reset">Start over</button>${bar||c.t==='k'?'':`<button type="button" data-ya="bl" title="Blacklist: you never want to study this word. It leaves your reviews and your stats.">${c.sus===3?'Take off blacklist':'Blacklist'}</button>`}<button type="button" class="danger" data-ya="del">Delete</button></div>`,
    (e,close)=>{const b=e.target.closest('[data-ya]');if(!b)return;close();const a=b.dataset.ya;
      const p=a==='move'?ycMove(cs):a==='due'?ycDue(cs):a==='tag'?ycTag(cs):a==='untag'?ycTag(cs,1):YCA[a](cs);Promise.resolve(p).then(()=>after&&after(a))})}
// ----- a card's info: the card as it looks in review, its deck and next review, what you can do with it, then the rest under Details -----
function ycNext(c,dt,now=Date.now()){const w=ycWhen(c,sKMap(),now),at=sBackAt(c,now),n=ycDays(c,now);if(c.sus)return "None, it's "+w;if(w==='buried')return 'Buried until '+dt(c.bur)+(c.q.st!==0&&sMid(at)>sMid(c.bur)?', due '+dt(at):'');
  if(c.q.st===0)return w==='new'?'New, not started yet':'New, comes after its kanji';if(w==='due')return sMid(at)<sMid(now)?'Due since '+dt(at):'Due now';return w==='learning'?(sMid(at)===sMid(now)?'Later today':dt(at)):`${dt(at)}, ${n<=1?'tomorrow':`in ${n} days`}`}
async function ycInfo(id){const c=SR.cards.get(id);if(!c)return;const sx=snNext(c,await snOf(c)),q=c.q,now=Date.now(),dt=t=>t?new Date(t).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'}):'',r1=x=>Math.round(x*10)/10;
  let rt='';try{if(q.st===2&&q.S&&q.last)rt=Math.round(fR((now-q.last)/SDAY,fM(q))*100)+'%'}catch(e){}
  const fx=a=>`<div class="ycfacts">${a.map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>`,rows=[['Interval',ycIvl(c)?sWait({st:2,ivl:ycIvl(c)},now):''],['Stability',q.S?r1(q.S)+' days':''],
    ['Difficulty',q.D?r1(q.D)+' of 10':''],['Recall now',rt],['Reviews',String(q.reps||0)],['Times forgotten',String(q.lap||0)],['Added',dt(c.a)],['First studied',dt(q.first)],['Last review',dt(q.last)],
    ['Tags',ycTags(c).join(', ')]].filter(x=>x[1]);
  const sh=ycSheet(`<h3>${c.t==='k'?'Kanji card':'Card'}<button class="x" data-close aria-label="Close">×</button></h3>
    <div class="ycprev">${sTop(c,sx,true)}<div class="ycback" id="ycBack">${sBack(c,sx)}</div></div>
    ${fx([['Deck',sDeckName(sDeckOfC(c))],['Next review',ycNext(c,dt,now)]])}
    ${sLeech(c)?'<p class="mute small">This card is a leech: you have forgotten it many times.</p>':''}
    <div class="srsrow ycinfoacts"><button type="button" class="prim" data-yi="edit">Edit</button><button type="button" data-yi="sus">${c.sus===1?'Unsuspend':'Suspend'}</button><button type="button" data-yi="acq">${c.sus===2?'Unacquire':'Acquire'}</button><button type="button" data-yi="more" aria-label="More actions">More</button></div>
    <p class="mute small ycwhy">${c.sus===1?"Suspended: it's paused until you unsuspend it.":c.sus===2?"Acquired: you know it, so it stays out of your reviews.":c.sus===3?'Blacklisted: a word you never want to study. More can take it off the blacklist.':'Suspend pauses it. Acquire is for a word you already know. Both take it out of your reviews.'}</p>
    <details class="srsmore ycdet"><summary>Details</summary>${fx(rows)}<p class="mute small">Interval is the gap between reviews. Stability is about how long you'd remember it with a 90% chance. Difficulty goes up when you forget it and down when it's easy.</p></details>
    ${sHist(c,1)}`,
    (e,close)=>{const b=e.target.closest('[data-yi]');if(!b)return;const a=b.dataset.yi;
      if(a==='edit'){close();srsEdit(id);return}if(a==='more'){close();ycMoreSheet([c],()=>{});return}close();YCA[a]([c])});
  const back=sh.el.querySelector('#ycBack');back.querySelectorAll('[data-ed]').forEach(x=>{const t=x.previousSibling;if(t&&t.nodeType===3)t.data=t.data.replace(/\s*·\s*$/,'');x.remove()});sBackWire(back,c,false)}
// ----- cards you deleted, newest first, to bring back -----
function ycDeleted(){const cs=[...SR.cards.values()].filter(c=>c.x&&!gkOut(c)).sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,200);
  const sh=ycSheet(`<h3>Recently deleted<button class="x" data-close aria-label="Close">×</button></h3>
    ${cs.length?`<p class="mute small">Your latest ${cs.length===200?'200 ':''}deleted cards. Restore one to put it back where it was, with its schedule and history.</p><div class="ycdel">${cs.map(c=>`<div class="ycdr"><span lang="ja"><b>${esc(c.w)}</b> <span class="mute small">${esc((c.m||'').slice(0,40))}</span></span><button type="button" data-rs="${esc(c.id)}">Restore</button></div>`).join('')}</div>`:'<p class="mute small">No deleted cards.</p>'}`,
    async e=>{const b=e.target.closest('[data-rs]');if(!b)return;const c=SR.cards.get(b.dataset.rs);if(!c)return;c.x=0;c.u=Date.now();await sPutCards([c]);srsChanged();b.textContent='Restored';b.disabled=true})}
function ycHelp(){ycSheet(`<h3>Search terms<button class="x" data-close aria-label="Close">×</button></h3>
  <p class="mute small">Type a word, reading or meaning, or any of these. Put a space between terms to combine them, and - in front to leave matches out.</p>
  <table class="ychelp">${[['is:due','due now'],['is:new · is:learning · is:review','by state'],['is:acquired · is:suspended · is:buried','out of reviews'],['is:leech · is:kanji · is:dup','leeches, kanji, duplicates'],
    ['deck:"From Jiten"','in a deck'],['tag:verbs','with a tag'],['ivl>30','interval over 30 days'],['lapses>3','forgotten more than 3 times'],['reps<5','fewer than 5 reviews'],['due<7','due within a week'],['added:7','added in the last 7 days'],['rated:1','reviewed today'],['-is:kanji','leave kanji out']]
    .map(([a,b])=>`<tr><td><code>${esc(a)}</code></td><td>${esc(b)}</td></tr>`).join('')}</table>`)}
function ycFilters(){const ds=sDecks(),tags=ycAllTags(),ch=(g,k,t,on)=>`<button type="button" class="ycf${on?' on':''}" data-g="${g}" data-k="${esc(k)}" aria-pressed="${on}">${esc(t)}</button>`;
  const body=()=>`<h3>Filters<button class="x" data-close aria-label="Close">×</button></h3>
    <p class="ycfh">State</p><div class="ycfs">${Object.entries(YCS).map(([k,t])=>ch('st',k,t,YC.st.has(k))).join('')}</div><p class="mute small ycwhy">Acquired: words you know. Suspended: paused. Blacklisted: never study. Buried: back tomorrow.</p>
    <p class="ycfh">Type</p><div class="ycfs">${ch('ty','','Words and kanji',!YC.ty)}${ch('ty','w','Words',YC.ty==='w')}${ch('ty','k','Kanji',YC.ty==='k')}</div>
    <p class="ycfh">Also</p><div class="ycfs">${Object.entries(YCX).map(([k,t])=>ch('x',k,t,YC.x.has(k))).join('')}</div><p class="mute small ycwhy">Leeches: cards you keep forgetting. Duplicates: words you have twice.</p>
    <div class="ycfg"><label class="srsl">Deck<select id="ycDk"><option value="">All decks</option>${ds.map(d=>`<option value="${esc(d.k)}"${d.k===YC.dk?' selected':''}>${esc(sDeckName(d.k))}</option>`).join('')}</select></label>
    <label class="srsl">Added<select id="ycAdd">${[[0,'Any time'],[1,'Today'],[7,'In the last 7 days'],[30,'In the last 30 days']].map(([v,t])=>`<option value="${v}"${YC.add===v?' selected':''}>${t}</option>`).join('')}</select></label>
    ${tags.length?`<label class="srsl">Tag<select id="ycTg"><option value="">Any tag</option>${tags.map(t=>`<option${t===YC.tag?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`:''}
    <label class="srsl">Sort by<select id="ycSort"><option value="">Usual order</option>${Object.entries(YCSORT).map(([k,v])=>`<option value="${k}"${YC.sort===k?' selected':''}>${v[0]}</option>`).join('')}</select></label></div>
    ${YC.sort?`<div class="ycfs">${[1,2].map(n=>{const d=n===1?ycDir0(YC.sort):-ycDir0(YC.sort);return ch('dir',d,YCSORT[YC.sort][n],YC.dir===d)}).join('')}</div>`:''}
    <p class="small ycht"><button type="button" class="linkbtn" id="ycHelp">Search terms</button> <span class="mute">for the search box, like ivl&gt;30</span></p>
    <div class="srsrow ycstick"><button type="button" class="prim" data-close id="ycFc"></button><button type="button" id="ycClr">Clear all</button></div>`;
  const sh=ycSheet(body(),(e)=>{const b=e.target.closest('[data-g]');if(!b)return;const g=b.dataset.g,k=b.dataset.k;
    if(g==='st'){YC.was=null;YC.st.has(k)?YC.st.delete(k):YC.st.add(k)}else if(g==='ty')YC.ty=k;else if(g==='dir')YC.dir=+k;else if(g==='x'){YC.x.has(k)?YC.x.delete(k):YC.x.add(k)}redraw()});
  const wire=()=>{const E=s=>sh.el.querySelector(s);E('#ycDk').onchange=e=>{YC.dk=e.target.value;redraw()};E('#ycAdd').onchange=e=>{YC.add=+e.target.value;redraw()};
    if(E('#ycTg'))E('#ycTg').onchange=e=>{YC.tag=e.target.value;redraw()};E('#ycSort').onchange=e=>{YC.sort=e.target.value;YC.dir=ycDir0(YC.sort);redraw()};E('#ycHelp').onclick=ycHelp;E('#ycClr').onclick=()=>{ycClear();redraw()};
    E('#ycFc').textContent=YC.list.length?`Show ${ycN(YC.list.length)}`:'No cards match'};
  const redraw=()=>{const y=sh.el.querySelector('.lsheet').scrollTop,a=document.activeElement,at=a&&sh.el.contains(a)?a.id?'#'+a.id:a.dataset.g?`[data-g="${a.dataset.g}"][data-k="${a.dataset.k}"]`:'':'';ycDraw();sh.el.querySelector('.lsheet').innerHTML=body();sh.el.querySelector('.lsheet').scrollTop=y;wire();const f=at&&sh.el.querySelector(at);if(f)f.focus({preventScroll:true})};wire()}
(function ycBind(){if(!$('srsList'))return;
  $('dkBack').onclick=dkvClose;$('dkvT').onclick=e=>{const b=e.target.closest('[data-t]');if(!b||!DV)return;DV.st=new Set(b.dataset.t?[b.dataset.t]:[]);DV.n=100;dkvDraw()};
  $('dkvL').addEventListener('toggle',()=>{if(!DV)return;const o=$('dkvL').open;if(o===lpOpen.has(DV.dk))return;o?lpOpen.add(DV.dk):lpOpen.delete(DV.dk);dkvDraw()});
  $('dkList').onclick=e=>{const t=e.target;if(t.closest('[data-ycmore]')){DV.n+=100;dkvDraw();return}if(t.closest('[data-gkmore]')){gkShown+=100;dkvDraw();return}dkTap(e)};$('dkvSel').onclick=()=>ycSelStart('',DV);$('srsDeckFold').addEventListener('toggle',()=>ycBulkBar());
  let qt;$('srsFind').oninput=e=>{clearTimeout(qt);qt=setTimeout(()=>{YC.q=e.target.value;
    // Typing always looks through every card, so the tab goes to All. Clearing the search goes back to the tab that was on.
    if(YC.q.trim()){const t=ycTab();if(t){YC.was=t;YC.st.clear()}}else if(YC.was){YC.st=new Set([YC.was]);YC.was=null}ycDraw()},200)};
  $('ycTabs').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;YC.st=new Set(b.dataset.t?[b.dataset.t]:[]);YC.was=null;ycDraw()};
  $('ycFilt').onclick=ycFilters;$('ycMenu').onclick=ycMenu;
  $('ycChips').onclick=e=>{const b=e.target.closest('[data-ycrm]');if(!b)return;const g=b.dataset.ycrm,k=b.dataset.k;
    if(g==='st')YC.st.delete(k);else if(g==='x')YC.x.delete(k);else if(g==='add')YC.add=0;else YC[g]='';ycDraw()};
  // Press and hold a card to start selecting. Gives back what a tap on a card does: ticks it while selecting, else opens it. S: the list's state.
  const wire=(L,S)=>{let ht=0,hx=0,hy=0,held=false;
  L.addEventListener('pointerdown',e=>{held=false;const b=e.target.closest('[data-c]');if(!b||S().sel)return;hx=e.clientX;hy=e.clientY;clearTimeout(ht);ht=setTimeout(()=>{held=true;ycSelStart(b.dataset.c,S());try{navigator.vibrate&&navigator.vibrate(15)}catch(x){}},500)});
  L.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-hx)+Math.abs(e.clientY-hy)>10)clearTimeout(ht)});['pointerup','pointercancel','pointerleave'].forEach(t=>L.addEventListener(t,()=>clearTimeout(ht)));
  L.addEventListener('contextmenu',e=>{if(e.target.closest('[data-c]')&&(held||S().sel))e.preventDefault()});
  return e=>{const b=e.target.closest('[data-c]');if(!b)return;const s=S().sel;
    if(held){held=false;return}if(s){const id=b.dataset.c;s.has(id)?s.delete(id):s.add(id);const on=s.has(id);b.classList.toggle('on',on);b.setAttribute('aria-checked',on);ycBulkBar();return}ycInfo(b.dataset.c)}};
  const L=$('srsList'),ycTap=wire(L,()=>YC),dkTap=wire($('dkList'),()=>DV);
  L.onclick=e=>{if(e.target.closest('[data-ycall]')){ycClear();ycDraw();return}if(e.target.closest('[data-ycmore]')){YC.n+=100;ycDraw(true);return}ycTap(e)};
  $('ycAll').onclick=()=>{ycS.list.forEach(c=>ycS.sel.add(c.id));ycSelDraw()};$('ycBX').onclick=ycSelEnd;
  const done=()=>{if(!ycS.sel)return;ycS.sel=new Set([...ycS.sel].filter(id=>{const c=SR.cards.get(id);return c&&!c.x}));ycBulkBar()};
  $('ycBulk').addEventListener('click',async e=>{const b=e.target.closest('[data-yb]');if(!b||!ycS.sel||!ycS.sel.size)return;const a=b.dataset.yb,cs=ycSelCards();
    if(a==='more'){ycMoreSheet(cs,()=>done(),1);return}if(a==='move'){ycMove(cs);return}await YCA[a](cs);done()})})();
