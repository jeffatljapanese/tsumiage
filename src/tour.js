// ---------- Tour: one short card at a time, pointing at each part of the app ----------
// Today offers it once after first-run setup (the line under the next-step button), and Take the tour at the bottom of Settings starts it anytime. Skip or × ends it anytime; Esc too, and the arrow keys move between stops.
// Each stop opens its tab, then lights up that tab at the top and one thing on its page, so it's clear where the thing is. A stop whose thing isn't on screen (hidden for this student) points at its tab button instead.
// sec: the Immersion section to open, Read or Watch & listen. The student's own comes back when the tour ends.
// sel can be a list: the light then covers all of them that are on screen. x can be a function, for text that depends on this student.
const tSigned=()=>{try{return everSigned()&&!!ls.get(K.sid)}catch(e){return false}};
const tKana=()=>{const b=document.querySelector('#subnav [data-sub=kana]');return !!b&&!b.dataset.off};
const tCards=()=>{try{if(gkKana())return''}catch(e){} // the screen itself says when cards start
  return'New cards come from your top deck.'};
// Eleven stops, one idea each: what each area is for and where things live, not how to work them (the screens should show that themselves) and no study advice.
// A new feature gets a stop only if a beginner needs it in the first week.
const TOUR=[
  {tab:'today',sel:'#qs',h:'Quick start',x:()=>'The first button is always the next thing to do.'+(tKana()?" For now, that's kana.":'')},
  {tab:'today',sel:['#timer','.a-man'],h:'Your study time',x:'Study in the app is counted for you. For anything else, like a paper book, start the timer or add the time yourself. You can edit past days there too.'},
  {tab:'words',sel:'#subnav',h:'Study 勉強',x:()=>(tKana()?'Kana is hiragana and katakana. ':'')+'SRS is your flashcards. Grammar follows Genki, then Quartet. Speaking is shadowing and phrases you say from memory.'},
  {tab:'words',sel:'#p-words .stack>section:first-child',h:'Your cards 復習',x:()=>('SRS brings a word back right before you forget it. '+tCards()).trim()},
  {tab:'words',sel:'#mnCard',h:'Ready to mine 採掘',x:'Words you keep seeing while you read and watch show up here. Add the ones you want as cards.'},
  {tab:'read',sel:'#imSeg',h:'Immersion 多読多聴',x:'Free stories, articles, YouTube and podcasts, sorted by level. N6 is the easiest.'},
  {tab:'read',sec:'watch',sel:'#im-watch .imwp',h:'Watch & listen 視聴',x:()=>'Play a YouTube video or your own video file here. Add subtitles and you can tap the words. '+(st.kana?'Hands-free listening on Today plays':'Once you know kana, Hands-free listening on Today plays')+' podcasts one after another, for walks and chores.'},
  {tab:'read',sel:'#dictBtn',h:'Dictionary 辞書',x:'Look up a word or translate a sentence from any page. You can also tap words in books, manga and subtitles.'},
  {tab:'library',sel:['#libAdd','#lmode','#lnow .lempty'],h:'Titles 作品',x:()=>'What you read, watch and play. Press +\u00a0Add to find a title, or to open your own book or manga and read it in the app. Now has what you opened lately, and Library is for what you want to get to later.'+(clGet()?' The class library is there too.':'')},
  {tab:'stats',sel:'#subnav',h:'Stats 記録',x:()=>'Your stage, practice tests, badges and charts, and a recap of each month.'},
  {sel:['#sync','#gear'],h:'Settings 設定',x:()=>(tSigned()?'':'Sign in here to save your progress to your Google Drive. ')+(csGet().s&&!csShOn()?'You can share your progress with me here too. ':'')+'This tour is at the bottom if you want to see it again.'}];
let tourOn=null;
function tourStart(first){if(tourOn)return;let i=0;const back=document.querySelector('.panel:not([hidden])'),was=back?back.id.slice(2):'today',subs=Object.keys(GRP).map(g=>[STORE+'-sub-'+g,ls.get(STORE+'-sub-'+g)]),sec=imSec(imPref().sec);
  try{if(!$('settings').hidden)closeSettings()}catch(e){}
  const el=document.createElement('div');el.className='tour';el.innerHTML='<div class="tdim" aria-hidden="true"><div class="tspot"></div></div><div class="ttab" aria-hidden="true" hidden></div><div class="tcard" role="dialog" aria-modal="true" aria-labelledby="tH" aria-describedby="tX"></div>';document.body.append(el);
  const dim=el.querySelector('.tdim'),tab=el.querySelector('.ttab'),spot=el.querySelector('.tspot'),card=el.querySelector('.tcard');let tgt=null;
  function end(){el.remove();removeEventListener('resize',place);removeEventListener('keydown',key,true);tourOn=null;try{localStorage.setItem(STORE+'-tour','1');localStorage.removeItem(STORE+'-touroffer')}catch(e){}tourOfferDraw();
    // The Study and Stats pages the tour opened don't become the ones those tabs open next time.
    subs.forEach(([k,v])=>v==null?ls.del(k):ls.set(k,v));secGo(sec);show(was);scrollTo(0,0);if(first)csGet().s?banner("You're all set. Good luck!"):dcjEnd()}
  const secGo=x=>{if(imSec(imPref().sec)!==x){imPrefSet({sec:x});imDraw()}};
  const vis=t=>t&&!t.hidden&&t.getClientRects().length&&t.getBoundingClientRect().width>0&&t.checkVisibility();
  // Returns the things to light up. If none of them is on screen for this student, it points at the stop's tab button instead.
  function target(s){if(s.tab==='read')secGo(s.sec||sec);if(s.tab)show(s.tab);let t=[].concat(s.sel).flatMap(q=>[...document.querySelectorAll(q)]).filter(vis);
    if(!t.length){const nb=s.tab?document.querySelector(`.nav [data-tab="${s.tab}"]`):null;t=nb?[nb]:[]}return t.length?t:null}
  function box(){const rs=tgt.map(t=>t.getBoundingClientRect());const l=Math.min(...rs.map(r=>r.left)),t=Math.min(...rs.map(r=>r.top)),r=Math.max(...rs.map(r=>r.right)),b=Math.max(...rs.map(r=>r.bottom));return{left:l,top:t,right:r,bottom:b,width:r-l,height:b-t}}
  const inTop=()=>tgt.some(t=>t.closest('.top')),inNav=()=>tgt.some(t=>t.closest('.nav'));
  function go(n){i=n;const s=TOUR[i];tgt=target(s);const last=i===TOUR.length-1;
    card.innerHTML=`<div class="thd"><span class="mute small">${i+1} of ${TOUR.length}</span><button type="button" class="x" data-t="x" aria-label="Close the tour">×</button></div>
      <h3 id="tH">${esc(s.h)}</h3><p id="tX">${esc(typeof s.x==='function'?s.x():s.x)}</p>
      <div class="tnav"><span></span>${i?'<button type="button" data-t="b">Back</button>':''}<button type="button" class="prim" data-t="n">${last?'Done':'Next'}</button></div>`;
    // A tall card (like Stage) starts just under the sticky header, so its heading stays in view and the tour card sits over its lower part.
    // A tall target starts just under the sticky header, so its heading stays in view and the card sits over its lower part. A short one sits in the top part of the screen, leaving room for the card below.
    if(tgt&&!inTop()&&!inNav()){const r=box();scrollBy(0,r.top-(headB()+(r.height>innerHeight*.45?10:24)))}else scrollTo(0,0);
    requestAnimationFrame(()=>{place();card.querySelector('[data-t=n]').focus({preventScroll:true})})}
  // Light up the target and put the card below it, or above it when there's no room below. With no room either side, the card sits at the bottom, over the target's lower part.
  function place(){const vw=innerWidth,vh=innerHeight,cw=Math.min(400,vw-24);card.style.width=cw+'px';tabLit();
    if(!tgt){spot.style.opacity=0;card.style.left=(vw-cw)/2+'px';card.style.top=Math.max(12,(vh-card.offsetHeight)/2)+'px';return}
    const r=box(),pad=6,top=Math.max(inTop()||inNav()?4:headB()+2,r.top-pad),bot=Math.min(vh-4,r.bottom+pad),h=bot-top;spot.style.opacity=1;
    Object.assign(spot.style,{left:Math.max(4,r.left-pad)+'px',top:top+'px',width:Math.min(vw-8,r.width+pad*2)+'px',height:Math.max(0,h)+'px'});
    const ch=card.offsetHeight,below=vh-bot-12,above=top-12;let y;
    if(below>=ch)y=bot+10;else if(above>=ch)y=top-10-ch;else y=vh-ch-12;
    card.style.top=Math.max(12,Math.min(vh-ch-12,y))+'px';card.style.left=Math.max(12,Math.min(vw-cw-12,r.left+r.width/2-cw/2))+'px'}
  // The stop's tab at the top: a second hole in the dark, with the same line around it. Not when the stop is about the header or the tabs themselves.
  function tabLit(){const b=tgt&&!inTop()&&!inNav()&&TOUR[i].tab?document.querySelector('.nav [aria-selected=true]'):null,q=b&&b.getBoundingClientRect(),on=!!q&&q.width>0&&q.bottom>0;tab.hidden=!on;if(!on){dim.style.clipPath='';return}
    const x=Math.max(4,q.left),y=Math.max(4,q.top),w=Math.min(innerWidth-4,q.right)-x,h=q.bottom-y,r=8;Object.assign(tab.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    dim.style.clipPath=`path(evenodd,"M0 0H${innerWidth}V${innerHeight}H0ZM${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${2*r-w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2*r-h}a${r} ${r} 0 0 1 ${r} ${-r}Z")`}
  // Bottom of the sticky header and tab bar, so the light never runs under them.
  function headB(){const n=document.querySelector('.top');if(!n)return 0;const b=n.getBoundingClientRect().bottom;return b>0?b:0}
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end()}else if(e.key==='ArrowRight'){e.preventDefault();i<TOUR.length-1?go(i+1):end()}else if(e.key==='ArrowLeft'&&i){e.preventDefault();go(i-1)}}
  card.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;const a=b.dataset.t;if(a==='x')return end();if(a==='b')return go(i-1);i<TOUR.length-1?go(i+1):end()};
  addEventListener('resize',place);addEventListener('keydown',key,true);tourOn={end};go(0)}
if($('tourGo'))$('tourGo').onclick=()=>tourStart();
// The one-time offer on Today: shown after setup until the tour runs or the × hides it.
function tourOfferDraw(){const o=$('tourOff');if(!o)return;let on=false;try{on=localStorage.getItem(STORE+'-touroffer')==='1'&&!localStorage.getItem(STORE+'-tour')}catch(e){}o.hidden=!on;try{csOfferDraw()}catch(e){}try{gdDraw()}catch(e){}}
if($('tourOffGo')){$('tourOffGo').onclick=()=>{try{localStorage.removeItem(STORE+'-touroffer')}catch(e){}tourOfferDraw();tourStart(true)};$('tourOffX').onclick=()=>{try{localStorage.removeItem(STORE+'-touroffer')}catch(e){}tourOfferDraw()};tourOfferDraw()}
