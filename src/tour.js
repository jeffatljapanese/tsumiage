// ---------- Tours: short cards, one at a time, each pointing at the thing it's about ----------
// The first one (Today) starts right after setup, or from the line under the next-step button. Every tab, Settings and the video player has its own, which
// starts by itself the first time that place is opened. Take the tour at the bottom of Settings starts all of them over: Today's at once, the others as they're opened. × or Esc ends one anytime, and it
// doesn't come back by itself. The arrow keys move between stops.
// A stop says only what's true of the thing it lights, so a feature that isn't on screen is opened for its stop (env) or gets its stop where it does show.
// What's been seen is kept in -tour and syncs: {today: when, study: when, …}, with the k of stops that came later. r is when Take the tour was last pressed: what was
// seen before that, on any device, doesn't count anymore (1, from before v624, is older than any r). Someone who took the tour from before there were several
// has a plain 1 there, and gets none of these by themselves.
// A stop: tab and sec, where it is. sel, what to light (a list covers all of them that are on screen). if, whether this student has it at all.
// env, what has to be open for it (TENV). at, done just before it shows. alt and ax: what to light and say when env wouldn't open.
// k: it shows once its thing is there, by itself if the rest of its tour was seen before that.
const tSigned=()=>{try{return everSigned()&&!!ls.get(K.sid)}catch(e){return false}};
const tKana=()=>{const b=document.querySelector('#subnav [data-sub=kana]');return !!b&&!b.dataset.off};
const tVis=t=>!!t&&!t.hidden&&t.getClientRects().length>0&&t.getBoundingClientRect().width>0&&t.checkVisibility();
const tSee=q=>[...document.querySelectorAll(q)].some(tVis);
const tFirst=()=>[...document.querySelectorAll('#lnow .fwk,#lnow .cvp')].find(b=>/words/i.test(b.textContent)&&tVis(b));
const tSet=id=>()=>setGo(id);
const TOURS={
  today:{n:'Today',tab:'today',stops:[
    {sel:['#qs .qsmain','#qs'],one:1,h:'Quick start',x:()=>'The first button is always the next thing to do.'+((qsItems()[0]||{}).id==='kana'?" For now, that's kana.":'')},
    {k:'pod',sel:'#qs .qspod',if:()=>tSee('#qs .qspod'),h:'Passive listening',x:'One tap plays podcasts at your level, starting from N5. For walks, gym, and chores.'},
    {sel:'.a-hero',h:'Today and this week',x:"How much you've studied, day by day. You can change your goals here too."},
    {sel:['#timer','.a-man'],h:'Your study time',x:'Time you study in the app gets counted for you. For anything else, like a paper book, use the timer or add the time yourself.'},
    {sel:'#dictBtn',h:'Dictionary 辞書',x:'Tap this to look up any word, or say it with the mic. You can translate full sentences too.'},
    // On a phone the Saved button hides itself when all is well, so there's nothing to point at and the stop is left out.
    {sel:'#sync',if:()=>tVis($('sync')),h:'Saving',x:()=>tSigned()?'Your progress saves automatically to your Google Drive.':'Your progress saves automatically. Sign in here to use it on all your devices.'},
    {sel:'#gear',h:'Settings 設定',x:'Change your goals, your reviews and how the app looks. You can take the tour again here too.'},
    {sel:['.nav [data-tab=study]','.nav [data-tab=read]','.nav [data-tab=library]','.nav [data-tab=stats]'],h:'The other tabs',x:"Study, Immersion, Titles and Stats have their own short tours. You'll see each one the first time you open the tab."}]},
  kana:{n:'Kana',tab:'kana',stops:[
    {sel:'#knBody>:first-child',h:'Kana かな',x:"Start here. You'll learn hiragana and katakana one column at a time."}]},
  study:{n:'Study',tab:'words',stops:[
    {tab:'words',sel:'#p-words .stack>section:first-child',h:'SRS 復習',x:'These are your flashcards. SRS shows you a word right before you forget it.'},
    {tab:'words',sel:'#mnCard',h:'Ready to mine 採掘',x:'Words you keep seeing in your immersion show up here. Add the ones you want to learn.'},
    {tab:'words',sel:'#srsDeckFold',h:'Decks',x:'Your cards are sorted into decks. New cards come from the top one first.'},
    {tab:'words',sel:'#srsCardsFold',h:'Your cards',x:'You can search and edit all your cards here.'},
    {tab:'grammar',sel:'#grBody .gkhero',h:'Textbooks 教科書',x:'Pick your Genki or Quartet lesson. Each one has grammar practice and readings, and Genki has listening too.'},
    {tab:'grammar',sel:'#grBody .grhero',h:'Conjugation',x:'Practice verb and adjective forms. You can pick which lesson it goes up to.'},
    {tab:'shadow',sel:'#p-shadow .stack>section:nth-child(1)',h:'Shadowing',x:()=>'Listen to a word or sentence, then record yourself.'+(tSigned()?" The app checks what you said and marks anything that didn't match in red.":'')},
    {tab:'shadow',sel:'#p-shadow .stack>section:nth-child(2)',h:'Phrases',x:()=>'Read the English, then say it in Japanese from memory.'+(tSigned()?' The app checks these too.':'')+' If you fill in your details, some of the phrases will be about you.'}]},
  read:{n:'Immersion',tab:'read',stops:[
    {sec:'read',sel:'#im-read .imsec',h:'Free reading 読む',x:'Free books, stories and articles by level. N6 is the easiest.'},
    {sec:'read',env:'manga',sel:'#mgr',alt:'#im-read .imsec',h:'Manga reader',x:'This is the manga reader. You can open your own manga in it too.',ax:'Picture books open in the manga reader. You can open your own manga in it too.'},
    {sec:'read',env:'book',sel:'#rdr',alt:'#im-read .imsec',h:'Ebook reader',x:'This is the ebook reader. It works with your own books and remembers your page.',ax:'Stories open in the ebook reader. It works with your own books and remembers your page.'},
    {sec:'read',env:'book',at:tWord,sel:['.dlk','#rdr'],one:1,alt:'#im-read .imsec',h:'Tap a word',x:()=>"Tap a word to look it up. "+(tNew?'Press':"If it's new to you, press")+" + Add to make a card, and it'll keep the sentence.",ax:"Tap a word in a book to look it up. Press + Add to make a card, and it'll keep the sentence."},
    {sec:'read',sel:'#im-read .gmcard',h:'Game text',x:"If you play games in Japanese, the text can show up here so you can look up words. You'll need YomiNinja on a computer."},
    {sec:'watch',sel:'#im-watch .imsec',h:'Watch & listen 視聴',x:'YouTube channels and podcasts by level.'},
    {sec:'watch',sel:'#im-watch .imwp',h:'Play a video',x:'Paste a YouTube link or open a video file you have.'}]},
  library:{n:'Titles',tab:'library',stops:[
    {sel:'#lmode',h:'Titles 作品',x:"Everything you read, watch and play. Now is what you opened lately, My library is for later, and Finished is what you're done with."},
    {k:'cls',if:()=>clK.ok&&clOn(),sel:'#lmode [data-mode=cls]',h:'Class library 学級文庫',x:"Books and manga for class are in here. Tap one to add it to My library on all your devices."},
    {sel:['#libAdd','#lnow .lempty button'],one:1,h:'Add a title',x:'Add a show, book, manga or game to keep track of it.'},
    {env:'add',sel:'#lfiles',alt:'#libAdd',h:'Your own books and manga',x:'If you have an EPUB or a manga ZIP, add it here and read it in the app.'},
    {k:'fw',if:()=>!!tFirst(),sel:tFirst,h:'Words to know first',x:"These are the words that come up most in this book that you don't know yet."}]},
  stats:{n:'Stats',tab:'progress',stops:[
    {tab:'progress',sel:'#stageCard',h:()=>st.noPath?'Words and kanji':'Learning stage',x:()=>st.noPath?'How many words and kanji you know.':'This is where you are on the learning path. It goes by how many words and kanji you know.'},
    {tab:'progress',sel:'#stageCard [data-gdo=""]',h:'Guides',x:"I wrote these guides on how to study. They're in the order you'll need them."},
    {tab:'progress',sel:'#testCard',h:'Practice tests',x:'Save your JLPT practice test scores here.'},
    {tab:'progress',sel:'#badgeCard',h:'Badges',x:'You get badges for things like study time, streaks and words.'},
    {tab:'progress',k:'lb',if:()=>!$('lbCard').hidden,sel:'#lbCard',h:'Leaderboard',x:'See how everyone in class did over the past 7 days.'},
    {tab:'charts',sel:'#p-charts .stack>section:first-child',h:'Time 時間',x:'Your averages and charts.'},
    {tab:'hist',sel:'#p-hist>.card',h:'History 履歴',x:"Everything you've logged. If something's wrong, you can fix it here."},
    {tab:'recap',sel:'#p-recap .stack',h:'Recap 振り返り',x:'A summary of each month and year. You can share it as a picture.'}]},
  set:{n:'Settings',stops:[
    {k:'share',if:()=>!!csGet().s&&cloudOk(),at:tSet('sfShare'),sel:'#sfShare',h:'Sharing',x:'Share your progress with me here. You can join the class leaderboard too.'},
    {if:()=>!$('extSet').hidden,at:tSet('extSet'),sel:'#extSet',h:'Browser extension',x:'This counts your time on Netflix, YouTube and other sites. On most of them, you can tap the words too.'},
    {k:'steam',if:()=>!$('stmSet').hidden,at:tSet('sfSteam'),sel:'#sfSteam',h:'Steam games',x:()=>"Connect your Steam account and it'll log your time in the games you pick."+(stmPc()?' They get a Play button in Titles too.':'')},
    {at:tSet('impDet'),sel:'#impDet',h:'Import',x:"If you've used Jiten, JPDB, Anki or WaniKani, you can bring your history in here."},
    {at:tSet('sfLook'),sel:'#sfLook',h:'Theme and sound',x:'Change how the app looks. You can turn off the sounds and badge alerts here too.'}]},
  video:{n:'Video player',stops:[
    {sel:['#scLn','#scSubM'],one:1,h:'Subtitles',x:'Tap a word in the Japanese subtitles to look it up. The English stays blurred until you point at it or tap it.'},
    {sel:'#scLoop',h:'Scene loop',x:'Work through one short scene in 5 steps. You watch it without subtitles first.'}]}};
// ----- what's opened for a stop, and put away after it -----
// The two readers open on a free picture book and a free story, as a visit (spot.js): no time counts and nobody's place moves. A book that wasn't on this device before is taken off again (tDrop).
const TMB='tdk5509',TST='az637',tDrop=new Set();
const TENV={
  add:{on:async()=>{libAddSearch({files:true});tSheet=[...document.querySelectorAll('.lscrim')].pop();await tNap(mvOn()?240:30)},off:async()=>{const s=tSheet;tSheet=null;if(s&&s._close)s._close()}},
  manga:{on:async()=>{const x=imFind(TMB),id='tdk:'+x.pid;if(!(await mMetaAll().catch(()=>[])).some(m=>m.id===id))tDrop.add(id);await tdkRead(TMB,{tour:1,i:5});if(!mg)throw new Error('no')},off:()=>mClose()},
  book:{on:async()=>{const id='az:'+TST;if(!await imHave(id))tDrop.add(id);vsWant={id,sp:{tour:1}};try{await azOpen(TST)}finally{vsWant=null}
    for(let n=0;n<100&&(opN||rd&&!rd.leaves.length);n++)await tNap(100); // azOpen doesn't wait for the page itself
    if(!rd||!rd.leaves.length){if(rd)await rClose();throw new Error('no')}},off:()=>rClose()}};
let tSheet=null;const tNap=ms=>new Promise(r=>setTimeout(r,ms));
// Opens the word popup on a word of the story, as a tap there would. One with no card yet, so + Add is there (tNew), the most common one on the page, since the popup says to skip rare ones; when the student has them all, a common one.
let tNew=true;
async function tWord(live=()=>!!tourOn){tNew=true;if(!rd)return;const R=$('rScr').getBoundingClientRect(),el=tourOn&&tourOn.el,has=v=>!!(wcCard(v.seq,v.w)||srsFind(v.w,v.r));
  const see=(map,i)=>{const b=map[i]&&rCharAt(map[i]),x=b?b.left+b.width/2:0,y=b?b.top+b.height/2:0;return b&&x>R.left&&x<R.right&&y>R.top&&y<R.bottom?[x,y]:null};
  // The tour lies over the page, so it steps aside while the word under this spot is read.
  const tap=async([x,y])=>{if(el)el.style.pointerEvents='none';let p;try{p=dAt(x,y,{type:'click'})}finally{if(el)el.style.pointerEvents=''}await p;return dPop};
  const first=[],rest=[],nice=['子供','冬','雪','森'];
  for(const {t,map} of rd.leaves.slice(0,12).map(mnText)){let i=0;if(!see(map,0)&&!see(map,t.length-1))continue;
    for(const w of await dSplitText(t).catch(()=>[])){const at=i;i+=w.s.length;if(!w.e||w.nm||cvSkip(w.e,w.s)||w.s.length<2&&!/[\u3400-\u9fff]/.test(w.s))continue;const p=see(map,at);if(!p)continue;
      const g=nice.indexOf(w.s);if(g>=0)first.push([g,p]);if(!has(dView(w)))rest.push([(jtRank(w.e[0])||1e6)+(/[\u3400-\u9fff]/.test(w.s)?0:5000),p])}}
  const by=l=>l.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  // live: false once the student has moved on to another stop. The popup can read the spot as a longer word than the split did, so it has the last say.
  for(const p of by(rest).slice(0,6)){if(!live())return;const d=await tap(p);if(live()&&d&&d.querySelector('[data-do=add]'))return;if(d){dClose();dLast=null}}
  if(!live())return;tNew=false;const p=by(first)[0]||by(rest)[0];if(p&&await tap(p)&&!live()){dClose();dLast=null}}
// ----- what's been seen -----
const TK=STORE+'-tour';
function tGet(){let v=null;try{v=localStorage.getItem(TK)}catch(e){}if(!v)return{};try{const o=JSON.parse(v);if(o&&typeof o==='object')return o}catch(e){}return{old:1}}
const tSeen=(o,k)=>!!o[k]&&+o[k]>=(+o.r||0);
function tPut(ks,o=tGet()){ks.forEach(k=>{o[k]=Math.max(Date.now(),+o.r||0)});try{localStorage.setItem(TK,JSON.stringify(o));localStorage.removeItem(STORE+'-touroffer')}catch(e){}}
let tourOn=null,tDue='',tT=0,tHold=0; // tHold: when a Quick start button went on to the reviews, which the Study tour must not cover
const tPlace=t=>['today','read','library','set','video'].includes(t)?t:GRP.study.includes(t)?tKana()&&!st.kana?'kana':'study':GRP.stats.includes(t)?'stats':'';
// Which tour this place still owes the student: all of it, or only the stops whose thing wasn't there before.
function tOwed(t){const o=tGet(),id=tPlace(t);if(!id||tSeen(o,'old')||!o.today)return null;if(!tSeen(o,id))return{id};const only=TOURS[id].stops.filter(s=>s.k&&!tSeen(o,s.k));return only.length?{id,only}:null}
function tBusy(id){try{const a=document.activeElement;return !!(tourOn||Date.now()-tHold<8000||document.visibilityState!=='visible'||sv||sh||pod||yt||gm||rd||mg||opN||opWait||id!=='video'&&sc||gFsOn()||!$('p-kana').hidden&&kV.v!=='home'||kD&&!$('knDrill').hidden
  ||id!=='set'&&!$('settings').hidden||!$('welcome').hidden||!$('dictOv').hidden||id!=='video'&&st.timer&&st.timer.start||a&&a.matches('input,textarea,select')||document.querySelector('.lscrim,.wrst,.kncheer,.picker-dialog,.bdpop'))}catch(e){return true}}
// Called when a place is opened (show in main.js, the gear, the video player). Waits a moment, so what the same tap opens next comes first.
function tourAuto(t){try{clearTimeout(tT);tDue='';if(tourOn||!tOwed(t))return;tDue=t;tT=setTimeout(()=>{tDue='';const w=tOwed(t),here=t==='set'?!$('settings').hidden:t==='video'?!!sc:bkTab()===t;
    if(w&&here&&!tBusy(w.id)){const only=w.only&&w.only.filter(s=>s.if());if(!only||only.length)tourStart(w.id,{only})}gdDraw()},450)}catch(e){}}
// ----- a tour -----
function tourStart(id,o={}){if(tourOn)return;const T=TOURS[id],back=document.querySelector('.panel:not([hidden])'),was=back?back.id.slice(2):'today',top=scrollY,sec=imSec(imPref().sec),gv=gV,lm=libMode,
    subs=Object.keys(GRP).map(g=>[STORE+'-sub-'+g,ls.get(STORE+'-sub-'+g)]);let i=0,seq=0,env='',want='',envQ=Promise.resolve(),over=false,tgt=null,tick=0,ended=false;
  if(id==='set'){if($('settings').hidden)openSettings()}else if(id!=='video')try{if(!$('settings').hidden)closeSettings()}catch(e){}
  const el=document.createElement('div');el.className='tour';el.innerHTML='<div class="tdim" aria-hidden="true"><div class="tspot"></div></div><div class="ttab" aria-hidden="true" hidden></div><div class="ttab" aria-hidden="true" hidden></div><div class="tcard" role="dialog" aria-modal="true" aria-labelledby="tH" aria-describedby="tX"></div>';
  const dim=el.querySelector('.tdim'),tabs=[...el.querySelectorAll('.ttab')],spot=el.querySelector('.tspot'),card=el.querySelector('.tcard');
  // Taking the tour's own step off the browser's history (back.js) would otherwise scroll the page back to where the first stop was.
  const hs=history.scrollRestoration;history.scrollRestoration='manual';
  tourOn={end,el};clearTimeout(tT);tDue='';document.body.append(el);
  // Grammar and Titles start at their first page. Both go back to where they were.
  if(id==='study')gV={v:'home'};if(id==='library'&&libMode!=='now'){libMode='now'}
  if(T.tab)show(T.tab);if(id==='library')libDraw();
  const stops=(o.only||T.stops).filter(s=>(o.only||!s.if||s.if())&&(!s.tab||subOn(s.tab)));
  const secGo=x=>{if(x&&imSec(imPref().sec)!==x){imPrefSet({sec:x});imDraw()}};
  // One thing at a time, in order: what the stop before had open is put away before the next opens. If the student has moved on meanwhile, it isn't opened.
  const envTo=w=>{want=w;return envQ=envQ.then(async()=>{if(w===env||w!==want)return;if(env){const e=env;env='';try{await TENV[e].off()}catch(x){}}if(w&&w===want){try{await TENV[w].on();env=w}catch(x){}}})};
  const unpop=()=>{if(dPop){dClose();dLast=null}};
  const clean=async()=>{for(const k of [...tDrop]){tDrop.delete(k);try{await(k.startsWith('az:')?rDel(k):mDel(k))}catch(e){}}};
  async function end(){if(ended)return;ended=true;seq++;clearInterval(tick);el.remove();removeEventListener('resize',place);removeEventListener('keydown',key,true);removeEventListener('click',tap,true);unpop();
    tPut([id,...stops.filter(s=>s.k).map(s=>s.k)]);
    // Something still on its way (a book downloading) doesn't hold the student up: the page comes back first, and that's closed once it's here.
    const slow=env!==want;if(slow)restore();await envTo('');await clean();if(!slow)restore();tourOn=null;tourOfferDraw();if(slow)try{imDraw()}catch(e){}
    setTimeout(()=>{if(!tourOn&&!dkvOn())history.scrollRestoration=hs},1500);
    if(o.first)csGet().s?banner("You're all set. Good luck!"):dcjEnd()}
  // The pages the tour opened don't become the ones those tabs open next time.
  function restore(){if(id==='study')gV=gv;if(id==='library')libMode=lm;
    if(id==='set')openSettings();else if(id!=='video'){secGo(sec);subs.forEach(([k,v])=>v==null?ls.del(k):ls.set(k,v));show(was);hold(o.first||id==='today'?0:top)}}
  // The browser can still scroll the page as the tour's step, or Settings', comes off its history. For a second the page is kept in place, unless the student moves it.
  function hold(y){const go=()=>{if(Math.abs(scrollY-y)>1)scrollTo(0,y)},ev=['wheel','touchstart','pointerdown','keydown'],off=()=>{removeEventListener('scroll',go);ev.forEach(k=>removeEventListener(k,off,true))};
    scrollTo(0,y);addEventListener('scroll',go);ev.forEach(k=>addEventListener(k,off,{capture:true,passive:true}));setTimeout(off,1000)}
  // Returns the things to light up. If none of them is on screen for this student, it points at the stop's tab button instead.
  function target(s){const miss=s.env&&env!==s.env,sel=miss&&s.alt?s.alt:s.sel;let t=(typeof sel==='function'?[sel()]:[].concat(sel).flatMap(q=>[...document.querySelectorAll(q)])).filter(tVis);if(s.one)t=t.slice(0,1);
    if(!t.length){const tb=s.tab||T.tab,nb=tb?document.querySelector(`.nav [data-tab="${grpOf(tb)||tb}"]`):null;t=nb&&tVis(nb)?[nb]:[]}
    over=t.some(x=>x.closest('#settings,.lscrim,#dictOv,#mgr,#rdr,#scw,.dlk'));return t.length?t:null}
  function box(){const rs=tgt.map(t=>t.getBoundingClientRect());const l=Math.min(...rs.map(r=>r.left)),t=Math.min(...rs.map(r=>r.top)),r=Math.max(...rs.map(r=>r.right)),b=Math.max(...rs.map(r=>r.bottom));return{left:l,top:t,right:r,bottom:b,width:r-l,height:b-t}}
  const inTop=()=>tgt.some(t=>t.closest('.top')&&!t.closest('.nav')),inNav=()=>tgt.some(t=>t.closest('.nav'));
  const val=v=>typeof v==='function'?v():v;
  function draw(s,wait){const last=i===stops.length-1,x=s.ax&&!wait&&env!==s.env?s.ax:val(s.x);
    card.innerHTML=`<div class="thd"><span class="mute small">${stops.length>1?`${i+1} of ${stops.length}`:''}</span><button type="button" class="x" data-t="x" aria-label="Close the tour">×</button></div>
      <h3 id="tH">${esc(val(s.h))}</h3><p id="tX">${wait?'Opening…':esc(x)}</p>
      <div class="tnav"><span></span>${i?'<button type="button" data-t="b">Back</button>':''}<button type="button" class="prim" data-t="n">${last?'Done':'Next'}</button></div>`;
    card.querySelector('[data-t=n]').focus({preventScroll:true})}
  async function go(n){i=n;const s=stops[i],my=++seq,w=s.env||'';unpop();
    if(w!==env||w!==want){let done=false;const say=()=>{if(done||my!==seq)return;tgt=null;draw(s,!!w);place()};if(w)say();else setTimeout(say,200);await envTo(w);done=true;if(my!==seq)return}
    if(s.tab||T.tab){const t=s.tab||T.tab;if(bkTab()!==t){show(t);await tNap(40);if(my!==seq)return}}if(s.sec&&imSec(imPref().sec)!==s.sec){secGo(s.sec);await tNap(40);if(my!==seq)return}
    if(s.at&&env===w){if(w){tgt=target(s);draw(s);place()}try{await s.at(()=>my===seq&&!ended)}catch(e){}if(my!==seq)return}
    tgt=target(s);draw(s);aim();place();
    // What's drawn a little later can move things, so it's brought into view once more.
    setTimeout(()=>{if(my===seq&&el.isConnected){tgt=target(s);aim();place()}},320)}
  // A tall target starts just under the sticky header, so its heading stays in view and the card sits over its lower part. A short one sits in the top part of the screen, leaving room for the card below.
  function aim(){if(!tgt)return;const r=box(),tall=r.height>innerHeight*.45;
    if(over){const c=tgt[0].closest('.scard,.lsheet,.wcard');if(c)tgt[0].scrollIntoView({block:tall?'start':'center'})}
    // The switch over the page (Read and Watch & listen) stays in view with it when they're close enough.
    else if(!inTop()&&!inNav()){const w=swOf(),q=w&&w.getBoundingClientRect(),top=q&&r.top>q.top&&r.top-q.top<innerHeight*.4?q.top:r.top;scrollBy(0,top-(headB()+(tall||top<r.top?10:24)))}else scrollTo(0,0)}
  // The switch between the parts of the tab that's open, when the stop isn't about the switch itself.
  function swOf(){return !tgt||over?null:['#subnav','#imSeg','#lmode'].map(q=>document.querySelector(q)).find(w=>w&&tVis(w)&&!tgt.some(t=>w.contains(t)||t.contains(w)))||null}
  // Light up the target and put the card below it, or above it when there's no room below. With no room either side, the card sits at the bottom, over the target's lower part.
  function place(){if(!el.isConnected)return;if(tgt&&tgt.some(t=>!t.isConnected))tgt=target(stops[i]);const vw=innerWidth,vh=innerHeight,cw=Math.min(400,vw-24);card.style.width=cw+'px';tabLit();
    if(!tgt){spot.style.opacity=0;dim.classList.add('tnone');card.style.left=(vw-cw)/2+'px';card.style.top=Math.max(12,(vh-card.offsetHeight)/2)+'px';return}
    dim.classList.remove('tnone');
    const r=box(),pad=6,top=Math.max(over||inTop()||inNav()?4:headB()+2,r.top-pad),bot=Math.min(vh-4,r.bottom+pad),h=bot-top;spot.style.opacity=1;
    Object.assign(spot.style,{left:Math.max(4,r.left-pad)+'px',top:top+'px',width:Math.min(vw-8,r.width+pad*2)+'px',height:Math.max(0,h)+'px'});
    const ch=card.offsetHeight,below=vh-bot-12,above=top-12;let y;
    const x=Math.max(12,Math.min(vw-cw-12,r.left+r.width/2-cw/2));
    // Never over the tabs or the switch: with no room between them and what's lit, the card goes over its lower part.
    const hit=y=>over||inNav()?null:[document.querySelector('.nav'),swOf()].map(n=>n&&n.getBoundingClientRect()).find(q=>q&&q.width>0&&y<q.bottom+4&&y+ch>q.top-4&&x<q.right&&x+cw>q.left),hits=y=>!!hit(y);
    let dn=bot+10;for(let k=0;k<2;k++){const q=hit(dn);if(q)dn=q.bottom+10}
    if(below>=ch&&dn+ch<=vh-4)y=dn;else if(above>=ch&&!hits(top-10-ch))y=top-10-ch;else y=vh-ch-12;
    card.style.top=Math.max(12,Math.min(vh-ch-12,y))+'px';card.style.left=x+'px'}
  // The stop's tab at the top, and the side of the switch it's on: more holes in the dark, with the same line around them. Not when the stop is about the header or the tabs themselves, or something open over the page.
  function tabLit(){const on=tgt&&!over&&!inTop()&&!inNav(),w=on&&swOf(),hb=headB(),top=document.querySelector('.top');let d='';
    [on?document.querySelector('.nav [aria-selected=true]'):null,w?w.querySelector('[aria-selected=true]'):null].forEach((b,k)=>{const q=b&&b.getBoundingClientRect(),ok=!!q&&q.width>0&&q.bottom>0&&(top&&top.contains(b)||q.top>=hb-2),t=tabs[k];t.hidden=!ok;if(!ok)return;
      const x=Math.max(4,q.left),y=Math.max(4,q.top),w=Math.min(innerWidth-4,q.right)-x,h=q.bottom-y,r=Math.min(8,h/2);Object.assign(t.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
      d+=`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${2*r-w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2*r-h}a${r} ${r} 0 0 1 ${r} ${-r}Z`});
    dim.style.clipPath=d?`path(evenodd,"M0 0H${innerWidth}V${innerHeight}H0Z${d}")`:''}
  // Bottom of the sticky header and tab bar, so the light never runs under them.
  function headB(){const n=document.querySelector('.top');if(!n)return 0;const b=n.getBoundingClientRect().bottom;return b>0?b:0}
  const next=()=>{i<stops.length-1?go(i+1):end()};
  // Keys and taps stay with the tour: a reader or the word popup under it has its own for the same keys, and a tap outside the popup would close it.
  function key(e){if(e.ctrlKey||e.metaKey||e.altKey)return;e.stopPropagation();if(e.key==='Escape'){e.preventDefault();end()}else if(e.key==='ArrowRight'){e.preventDefault();next()}else if(e.key==='ArrowLeft'){e.preventDefault();if(i)go(i-1)}
    else if(e.key==='Tab'){e.preventDefault();const b=[...card.querySelectorAll('button')],k=b.indexOf(document.activeElement);b[(k+(e.shiftKey?-1:1)+b.length)%b.length].focus()}}
  function tap(e){if(!el.contains(e.target))return;e.stopPropagation();const b=e.target.closest('[data-t]');if(!b)return;const a=b.dataset.t;if(a==='x')end();else if(a==='b')go(i-1);else next()}
  tick=setInterval(place,250);addEventListener('resize',place);addEventListener('keydown',key,true);addEventListener('click',tap,true);stops.length?go(0):end()}
// Take the tour in Settings: every tour starts over. Today's counts as seen from the press, so the others still come if it's cut off.
if($('tourGo'))$('tourGo').onclick=()=>{tPut(['today'],{r:Date.now()});tourStart('today')};
// The one-time offer on Today: shown after setup until the tour runs or the × hides it.
function tourOfferDraw(){const o=$('tourOff');if(!o)return;let on=false;try{on=localStorage.getItem(STORE+'-touroffer')==='1'&&!localStorage.getItem(TK)}catch(e){}o.hidden=!on;try{csOfferDraw()}catch(e){}try{gdDraw()}catch(e){}}
if($('tourOffGo')){$('tourOffGo').onclick=()=>{try{localStorage.removeItem(STORE+'-touroffer')}catch(e){}tourOfferDraw();tourStart('today',{first:true})};$('tourOffX').onclick=()=>{try{localStorage.removeItem(STORE+'-touroffer')}catch(e){}tourOfferDraw()};tourOfferDraw()}
