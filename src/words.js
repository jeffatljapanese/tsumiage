// ---------- Word colors and the study popup ----------
// Like Jiten Reader: in the book reader, manga text and subtitle lines, each word is colored by where it stands in your cards
// (not in your cards, new, learning, due). Known, acquired, suspended and blacklisted words and grammar stay plain.
// Words are found by the same split the mining rules use (mine.js mnTok), and colors use the CSS Highlight API,
// so the page's own text is never changed and Yomitan or Jiten Reader still work on it (except in the book reader on Windows, see WCSPAN).
// In the manga reader the colors are boxes laid over the words (manga.js mOver).
// Blacklisted words are cards with sus 3: never reviewed and never colored, like a Jiten blacklist.
const WC={marks:[],hl:{},idx:null};
const wcOn=()=>!(st.wc&&st.wc.off);
function wcIdx(){if(WC.idx)return WC.idx;const s=new Map(),f=new Map();
  for(const c of SR.cards.values()){if(c.x||c.t==='k')continue;if(c.seq&&!s.has(+c.seq))s.set(+c.seq,c);if(c.w&&!f.has(c.w)&&!(c.seq>=JNQ))f.set(c.w,c)}return WC.idx={s,f}}
// A name has a card only when the card is for the name: one for the word 桜 says nothing about 桜さん, nor the other way round.
function wcCard(seq,w){const I=wcIdx();return seq&&I.s.get(+seq)||w&&!(seq>=JNQ)&&I.f.get(w)||null}
// nc not in your cards, new, lrn learning, due, kn studied and not due, acq acquired, sus suspended, bl blacklisted.
function wcStat(c,now=Date.now()){if(!c)return 'nc';if(c.sus===3)return 'bl';if(c.sus===2)return 'acq';if(c.sus)return 'sus';
  if(c.q.st===0)return 'new';if(c.q.st!==2)return 'lrn';return c.q.due<=now?'due':'kn'}
const WCL={new:'New',lrn:'Learning',due:'Due',kn:'Known',acq:'Acquired',sus:'Suspended',bl:'Blacklisted'},WCC={nc:1,new:1,lrn:1,due:1};
// A word with no card that is among your most common known words (when your cards live in Jiten, say) counts as known.
function wcKind(m,now){if(!wcOn())return null;let k=wcStat(wcCard(m.s,m.w),now);
  if(k==='nc'){if(m.s>=JNQ)return null;try{const r=mnRank(m.s),fl=mnFloor();if(fl&&r&&r<=fl)k='kn'}catch(e){}}return WCC[k]?k:null}
const wcCan=()=>!!(window.CSS&&CSS.highlights&&window.Highlight);
function wcH(k){if(!WC.hl[k]){WC.hl[k]=new Highlight();CSS.highlights.set('tw-'+k,WC.hl[k])}return WC.hl[k]}
// Chrome on Windows draws highlighted text a little to the side in vertical text and cuts the glyphs off,
// so there the book reader colors words with a span around each word instead (data-k holds the color).
const WCSPAN=(()=>{try{return localStorage.getItem(STORE+'-wcspan')==='1'||/win/i.test(navigator.userAgentData&&navigator.userAgentData.platform||navigator.platform||'')}catch(e){return false}})();
const wcSpanOf=(map,i,len)=>{const n=map[i]&&map[i][0],sp=n&&n.parentElement;return sp&&sp.classList.contains('twc')&&map[i][1]===0&&map[i+len-1]&&map[i+len-1][0]===n&&n.nodeValue.length===len?sp:null};
function wcPut(m,now){const k=wcKind(m,now);if(k===m.c)return;if(m.mb){m.c=k;mOvPut(m.mb);return}if(m.sp){m.c=k;if(k)m.sp.dataset.k=k;else delete m.sp.dataset.k;return}if(m.c)WC.hl[m.c].delete(m.r);m.c=k;if(k)wcH(k).add(m.r)}
function wcMark(map,i,len,it){if(!wcCan()||!map[i]||!map[i+len-1])return;try{const r=document.createRange(),a=map[i],b=map[i+len-1];r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]+1);
  const m={r,s:it.e[0],w:dView(it).w,c:null,sp:wcSpanOf(map,i,len),mb:mMb(a[0])};WC.marks.push(m);wcPut(m,Date.now())}catch(e){}}
// Marks in an element (or, with none, marks whose text has left the page) are taken off.
function wcDrop(el){WC.marks=WC.marks.filter(m=>{const n=m.r.startContainer;if(!n.isConnected||m.r.collapsed||el&&el.contains(n)){if(m.mb)mOvPut(m.mb);else if(m.sp)delete m.sp.dataset.k;else if(m.c)WC.hl[m.c].delete(m.r);return false}return true})}
// Word spans: put around words before marking, and taken off again before an element is read again.
function wcUnwrap(el){const sp=el.querySelectorAll('span.twc');if(!sp.length)return;sp.forEach(x=>x.replaceWith(...x.childNodes));el.normalize()}
function wcWrap(map,list){for(let j=list.length-1;j>=0;j--){const [i,len]=list[j],a=map[i],b=map[i+len-1];if(!a||!b||a[0]!==b[0])continue;
  try{let n=a[0];if(a[1]>0)n=n.splitText(a[1]);if(n.nodeValue.length>len)n.splitText(len);const sp=document.createElement('span');sp.className='twc';n.replaceWith(sp);sp.append(n)}catch(e){}}}
function wcChanged(){WC.idx=null;wcDrop(null);const now=Date.now();WC.marks.forEach(m=>wcPut(m,now))}
// Words in reviews still due now become due while you read; check once a minute.
setInterval(()=>{if(WC.marks.length)wcChanged()},60000);

// Study buttons in the popup. Grading here counts as a review, the same as on the review screen. While the popup is open only the last
// tap counts: p holds the card's schedule from before the first tap (q) and the review that tap saved (r), which is taken back first.
// p.b is when the card was buried until, before the first tap. p.rt: the last tap retired it, so the next one puts it back first. One that was unacquired
// here since then keeps that mark (k). Returns the note to show.
async function wcGrade(c,g,p){const old=p.r&&c.q.last===p.r.t?p.r:null;if(old){const k=c.q.st===2&&c.q.step;c.q=Object.assign({},p.q);if(k)c.q.step=k;c.bur=p.b;if(p.rt&&c.sus===2)c.sus=0}else{p.q=Object.assign({},c.q);p.b=c.bur||0}
  const now=Date.now(),r={id:sId('r'),c:c.id,w:c.w,t:now,g,st:c.q.st,d:0,sent:0};const was=c.q;c.q=fNext(was,g,now,Math.random());c.u=now;p.r=r;p.g=g;p.rt=sRetGo(c,was);
  SR.revs.set(r.id,r);if(old)await wcTakeBack(old);const n=g===1&&!c.sus?sMissBury(c,now):0;await sPutCards([c]);await sPutRevs([r]);srsChanged();return n?sBurNote(c,n):p.rt?'The next review would be over 2 years away, so this word is acquired now.':c.bur>now&&c.q.due<c.bur?'Next review tomorrow.':`Next review in ${sWait(c.q,now)}.`}
// A review that's already on the sheet stays there, marked as undone, the same way Undo does it on the review screen. One that a sync is
// sending right now is marked again once that sync is over.
async function wcTakeBack(r){sKPC.n=-1;if(!r.sent&&!syncing){SR.revs.delete(r.id);try{await sIdb('revs','readwrite',o=>o.delete(r.id));tabTell('x',[r.id])}catch(e){}return}
  r.undone=1;r.sent=0;await sPutRevs([r]);if(syncing){const t=setInterval(()=>{if(syncing)return;clearInterval(t);r.sent=0;sPutRevs([r]).catch(()=>{});srsChanged()},500)}}
async function wcNew(v,ctx,sus){await SR.ready;const now=Date.now(),c={id:sId('c'),t:'',w:v.w,r:v.r,m:dMeaning(v),s:ctx&&ctx.sentence||'',f:v.f||ctx&&ctx.f||'',src:ctx&&ctx.src||'',n:'',seq:v.seq||0,a:now,u:now,q:sQ0(),sus,x:0,wn:1,wl:dkIn(ctx)};
  SR.cards.set(c.id,c);await sPutCards([c]);srsChanged();return c}
// A card made only by Acquired or Blacklist, and never studied, goes away again when the button is turned off,
// so the word goes back to not being in your cards instead of turning up as a new card.
async function wcSus(c,v,ctx,sus){if(!c){await wcNew(v,ctx,sus);return}if(sus===2&&c.sus===2)sUnacq(c);else c.sus=c.sus===sus?0:sus;if(!c.sus&&c.wn&&c.q.st===0&&!c.q.reps)c.x=1;await srsSave(c)}

// The popup: one word at a time, with where it stands in your cards, its frequency rank and study buttons.
// Your status for a word, in the dictionary: the tag, then what it means for your reviews. A word with no card has none: + Add says that.
const DLK={kn:'In your reviews'};
function dYou(c,k){if(!c)return '';const d=Math.ceil((c.q.due-Date.now())/864e5);
  return {kn:d<=1?'next review tomorrow':'next review in '+d+' days',acq:'stays out of your reviews',sus:'out of your reviews for now',bl:'never colored or reviewed'}[k]||''}
// ctx: {x,y,sentence,src,f} for a tap, or null for a search from the Words page.
// A manga lookup: the popup goes beside the tapped bubble (A, its box on screen), never over it. It takes the spot that shows
// the most of it: right or left of the bubble when it fits there whole, otherwise below or above, and it scrolls inside
// if the room is short. On a phone it's the smaller look and sits in the room above or below. Anchored at the bubble's edge,
// so it grows away from the bubble when it gets taller (More, a grade). For a subtitle line (A.x is where you tapped) it goes above, near the word.
function dBeside(el,A,y,W,H){const m=10,ph=W<640;if(ph)el.classList.add('tight');const w=Math.min(ph?340:400,W-2*m);
  Object.assign(el.style,{width:w+'px',maxHeight:'none',left:'',right:'',top:'',bottom:''});const h=Math.min(el.getBoundingClientRect().height,ph?H*.5:H*.7),cap=ph?'50vh':'70vh';
  const sub=A.x!=null,cx=Math.round(Math.min(Math.max(m,(sub?A.x:A.left+A.width/2)-w/2),W-w-m)),R={r:W-A.right-2*m,l:A.left-2*m,b:H-A.bottom-2*m,a:A.top-2*m};
  const spots=[];if(sub)spots.push(['a',Math.min(h,R.a)],['b',Math.min(h,R.b)]);if(R.r>=w)spots.push(['r',h]);if(R.l>=w)spots.push(['l',h]);if(!sub)spots.push(['b',Math.min(h,R.b)],['a',Math.min(h,R.a)]);
  let [at,show]=spots.reduce((x,s)=>s[1]>x[1]+1?s:x);
  // A bubble that leaves no room anywhere (a page zoomed in): the half of the screen away from the tapped word.
  if(show<Math.min(h,120)){el.style.left=cx+'px';el.style.maxHeight=Math.round(H/2-2*m)+'px';if(y>H/2)el.style.top=m+'px';else el.style.bottom=m+'px';return}
  if(at==='r'||at==='l'){const t=Math.round(Math.min(Math.max(m,A.top),H-h-m));el.style.left=Math.round(at==='r'?A.right+m:A.left-m-w)+'px';el.style.top=t+'px';el.style.maxHeight=`min(${cap},${H-t-m}px)`}
  else{el.style.left=cx+'px';el.style.maxHeight=`min(${cap},${Math.round(R[at])}px)`;if(at==='b')el.style.top=Math.round(A.bottom+m)+'px';else el.style.bottom=Math.round(H-A.top+m)+'px'}}
// While the browser's own zoom is on (a pinch outside full screen), a popup or sheet would grow with the page and run off the screen. So it is
// laid out for the part of the page you see, as if that were the whole screen, and drawn smaller by the same amount: on screen it has its usual
// size and all of it shows. dSee gives that part (null at normal size), and dSeeAt turns a box on the page into its place on the screen.
function dSee(){const V=window.visualViewport;return V&&V.scale>1.01?{s:V.scale,x:V.offsetLeft,y:V.offsetTop,W:V.width*V.scale,H:V.height*V.scale}:null}
const dSeeAt=(Z,b)=>({left:(b.left-Z.x)*Z.s,right:(b.right-Z.x)*Z.s,top:(b.top-Z.y)*Z.s,bottom:(b.bottom-Z.y)*Z.s,width:b.width*Z.s,x:b.x==null?null:(b.x-Z.x)*Z.s});
// Puts the popup in its place: beside the bubble or subtitle line, at the bottom of a phone's screen, or by the pointer.
function dPlace(el,ctx){if(!ctx||ctx.x==null)return;const V=el.ownerDocument.defaultView||window,Z=V===window?dSee():null,S=el.style,W=Z?Z.W:V.innerWidth,H=Z?Z.H:V.innerHeight,x=Z?(ctx.x-Z.x)*Z.s:ctx.x,y=Z?(ctx.y-Z.y)*Z.s:ctx.y;
  if(el._see)Object.assign(S,{transform:'',transformOrigin:'',left:'',right:'',top:'',bottom:'',width:''});el._up=false;
  if(ctx.avoid)dBeside(el,Z?dSeeAt(Z,ctx.avoid):ctx.avoid,y,W,H);else if(W<640){el.classList.add('sheet');if(Z)Object.assign(S,{left:'0px',right:'auto',bottom:'0px',width:W+'px'})}else{const w=Math.min(420,W-16);S.maxHeight='';S.width=w+'px';const r=el.getBoundingClientRect();
    let L=x+12,Tp=y+16;if(L+w>W-8)L=Math.max(8,x-w-12);if(Tp+r.height>H-8){el._up=true;Tp=Math.max(8,y-r.height-16)}S.left=L+'px';S.top=Tp+'px'}
  el._see=Z?Z.s:0;if(!Z)return;const up=!parseFloat(S.top)&&S.bottom;let t=up?H-parseFloat(S.bottom):parseFloat(S.top);
  // The page may have been moved since, with the bubble now out of sight.
  if(ctx.avoid){const h=el.getBoundingClientRect().height,k=up?h:0;t=Math.max(8,Math.min(t-k,H-h-8))+k}
  Object.assign(S,{left:Z.x+parseFloat(S.left)/Z.s+'px',top:Z.y+t/Z.s+'px',bottom:'auto',right:'auto',transformOrigin:'0 0',transform:`scale(${1/Z.s})`+(up?' translateY(-100%)':'')})}
// A sheet over a reader or player (a kanji's page, Edit card): the same, with the shade reaching past the edges.
function dSeeSheet(s){const Z=(mg||rd||yt||sc)&&dSee(),b=s.firstElementChild,S=s.style;if(!Z&&!s._see)return;s._see=Z?Z.s:0;if(b)b.style.maxHeight=Z?Math.round(Z.H*.92)+'px':'';
  Object.assign(S,Z?{left:Z.x+'px',top:Z.y+'px',right:'auto',bottom:'auto',width:Z.W+'px',height:Z.H+'px',transformOrigin:'0 0',transform:`scale(${1/Z.s})`,boxShadow:'0 0 0 300vmax rgba(0,0,0,.6)'}:{left:'',top:'',right:'',bottom:'',width:'',height:'',transformOrigin:'',transform:'',boxShadow:''})}
// Placed again once a pinch or a move of the zoomed page has settled. Two fingers on the popup or sheet itself mean you want that bigger, so
// it's left alone until you zoom back out.
(()=>{const V=window.visualViewport;if(!V||!V.addEventListener)return;let t=0;const keep=n=>{if(!n._big)return false;if(V.scale>(n._see||1)+.01)return true;n._big=false;return false};
  const fit=()=>{const el=dPop;if(el&&!keep(el)&&!el._fix&&el._ctx&&(dSee()||el._see))dPlace(el,el._ctx);document.querySelectorAll('.lscrim:not([hidden])').forEach(s=>{if(!keep(s))dSeeSheet(s)})};
  const go=()=>{clearTimeout(t);t=setTimeout(fit,120)};V.addEventListener('resize',go);V.addEventListener('scroll',go);
  document.addEventListener('touchstart',e=>{if(e.touches.length!==2)return;const n=[...e.touches].map(t=>t.target.closest&&t.target.closest('.dlk,.lscrim'));if(n[0]&&n[0]===n[1])n[0]._big=true},{passive:true})})();
// What the popup shows for a word from Composed of, or found by its meaning in the Dictionary box. It lists three meanings, so the one that counts (sn) is among them.
function dPartV(p){const v=dView({e:p.e,form:p.form}),x=p.sn?p.e[3][p.sn]:null;if(x&&v.senses.indexOf(x)>2)v.senses=[...v.senses.slice(0,2),x,...v.senses.slice(2).filter(s=>s!==x)];return v}
// Add parts: the words in Composed of that have no card yet, in their plain form (負う for 負える). Words with any card (in reviews, acquired,
// blacklisted) are left as they are, and so are お and ご.
const dNeed=v=>!v.mk||v.mk.from?[]:v.mk.filter(p=>!/^[おご]$/.test(p.w)&&!cvSkip(p.e,p.w)).map(p=>({p,v:dPartV(p.b&&p.b!==p?p.b:p),own:dPartV(p)})).filter(x=>![x.v,x.own].some(y=>wcCard(y.seq,y.w)||srsFind(y.w,y.r)));
// Adds them as cards with the same sentence and source as + Add, and marks the phrase itself acquired. Gives back what Undo needs.
async function dAddParts(v,ctx){await SR.ready;const now=Date.now(),L=dNeed(v),cs=L.map(({p,v:x},i)=>({id:sId('c'),t:'',w:x.w,r:x.r,m:dMeaning(x),s:ctx&&ctx.sentence||'',f:p.w,src:ctx&&ctx.src||'',n:'',seq:x.seq||0,a:now+i,u:now,q:sQ0(),sus:0,x:0,wl:dkIn(ctx)}));
  if(!cs.length)return null;cs.forEach(c=>SR.cards.set(c.id,c));await sPutCards(cs);await snAdd(cs,ctx&&ctx.p);const had=new Set(SR.cards.keys());let ks=[];if(sPref().kf&&cs.some(c=>kjAny(c.w))){try{ks=await srsKanjiFor(cs)}catch(e){}}
  const kc=[...SR.cards.values()].filter(c=>!had.has(c.id)&&c.t==='k'&&ks.includes(c.w)),ph=await wcNew(v,ctx,2),w=cs.map(c=>c.w),j=w.length>1?w.slice(0,-1).join('、')+' and '+w[w.length-1]:w[0];
  return{ws:cs.map(c=>c.id),t:`Added ${j}. ${v.w} is acquired.${ks.length?` New kanji come first: ${ks.join('、')}.`:''}`,cs:[...cs,...kc,ph]}}
// Undo takes the whole press back. A card you've studied since stays.
async function dUndoParts(u){const now=Date.now(),l=u.cs.map(c=>SR.cards.get(c.id)).filter(c=>c&&!c.x&&!c.q.reps&&c.q.st===0);l.forEach(c=>{c.x=1;c.u=now});await sPutCards(l);srsChanged()}
// The deck a word went to, under the popup's buttons right after + Add (or Add parts), as a list to pick another from. For any other card it's under ⋯.
// Genki and Quartet decks hold their book's own words, so they aren't in the list, except when the word already sits in one.
const dkBook=k=>!!GKS[k]||k==='genki'||k==='quartet';
// Every word you add from here starts in the mining deck. One from reading or watching is there by its source, and one from the Dictionary box, with
// no source, is put there (wl), so a device still on v598 or older shows it there too.
const dkIn=ctx=>ctx&&ctx.src?'':'mined';
// The deck a card's source puts it in by itself, with no wl.
const dkOwn=c=>sMined(c)?'mined':'';
function dkRow(cs,add){const c=cs[0],at=sDeckOf(c),off=new Set(sPref().dkx||[]),ks=sDeckBase().map(d=>d.k).filter(k=>k===at||!dkBook(k));for(const k of [!c.src||sMined(c)?'mined':'',at])if(k&&!ks.includes(k))ks.push(k);
  return `<label class="dldk"><span>${add?'Added to':'Deck'}</span><select data-dk>${ks.map(k=>`<option value="${esc(k)}"${k===at?' selected':''}>${esc(sDeckName(k))}${off.has(k)?' (new cards off)':''}</option>`).join('')}<option value="+">New deck…</option></select></label>`}
// Back in the deck it would be in by itself, a word has no wl again, as if it had never moved. Kanji cards follow their words.
async function dkPut(cs,k){const now=Date.now();cs.forEach(c=>{c.wl=k===dkOwn(c)?'':k;c.u=now});await sPutCards(cs);srsChanged()}
function dkNew(cs,after){const sh=lsheet(`<h3>New deck<button class="x" data-close aria-label="Close">×</button></h3><label class="srsl">Name<input id="dkNm" maxlength="60" autocomplete="off" enterkeyhint="done"></label>
    <div class="srsrow"><button type="button" class="prim" id="dkOk">Save</button></div>`,null,after),q=sh.el.querySelector('#dkNm');
  // A name another deck has already means that deck.
  const ok=async()=>{const v=q.value.trim();if(!v)return q.focus();const d=sDeckBase().find(d=>!dkBook(d.k)&&sDeckName(d.k).toLowerCase()===v.toLowerCase());await dkPut(cs,d?d.k:'f:'+v);sh.close()};
  sh.el.querySelector('#dkOk').onclick=ok;q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();ok()}}}
// The # for a word as it's written on the card: for kana, the rank of that kana (ありがとう #178), not of its kanji (#47,387). 0 when Jiten's list
// doesn't have it. jtRank stays the rank of the kanji (or of a word that has none), which the search order goes by.
function jtNum(e,w){const n=jtRank(e[0]);if(!MN.jk||!e[1].length||e[1].some(k=>k[0]===w))return n;const r=e[2].findIndex(x=>x[0]===w),i=r<0?e[2].findIndex(x=>dHira(x[0])===dHira(w)):r,x=(MN.jk.get(e[0])||[]).find(x=>x[0]===i);return x?x[1]:0}
// How often each spelling of an entry is used, most used first, as [spelling, percent]. An estimate in steps of 5 (100 is 97.5 and up), worked out
// from Jiten's list by tools/jiten_freq.py. Empty for a word with one spelling, or where the list can't tell.
function jtShare(e){const s=MN.js&&MN.js.get(e[0])||'',fs=[...e[1],...e[2]],out=[];for(let i=0;i<s.length;i+=2){const f=fs[parseInt(s[i],36)];if(f)out.push([f[0],parseInt(s[i+1],36)*5])}return out}
// The kanji spelling of a word shown in kana (菅 for すげ): the most used one, or else the dictionary's first that isn't old or irregular.
// Only shown: cards and lookups keep the kana.
function dKanji(e,w){if(!e[1].length||e[1].some(k=>k[0]===w))return '';const r=e[2].find(x=>x[0]===w)||e[2].find(x=>dHira(x[0])===dHira(w)),ks=e[1].filter(k=>!r||!r[2]||r[2].includes(k[0])),top=jtShare(e).find(([f])=>ks.some(k=>k[0]===f));
  return top?top[0]:((ks.find(k=>!/[io]K/.test(k[2]))||ks[0]||e[1][0])[0])}
// The spelling a word is usually written in, when that isn't the one shown (ありがとう for 有難う). Only when it's clearly the most used:
// three in five or more, and at least twice the next one. Close ones, like きれい and 綺麗, get nothing.
const dUsual=(e,w)=>{const [a,b]=jtShare(e);return a&&a[0]!==w&&a[1]>=60&&a[1]>=2*(b?b[1]:0)?a[0]:''};
// The part of speech stands once beside the # when it's the same for every meaning listed. When it changes, it comes after each meaning.
const dPosOne=l=>{const p=l.map(s=>dPosTxt(s[0]));return p.every(x=>x===p[0])?p[0]||'':''};
// A dictionary word that is a place (宮崎, the city and prefecture), beside a name spelled the same.
const DPLACE=/^[A-ZŌŪ].*\((?=.*\b(?:city|prefecture|town|village|ward|region|district|area|island|province|river|lake|mountain|country|capital|station)\b)/;
function dShow(res,ctx,host){dClose();const el=document.createElement('div');el.className='dlk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Dictionary');el.lang='ja';
  let views=res.items.map(it=>Object.assign((it.sn?dPartV:dView)(it),{why:it.why,sv:it.sv,it}));const back=[];let ix=0,more=false,note='',undo=null,busy=false,just='';const gr=new Map(),grOf=c=>{const p=c&&gr.get(c.id);return p&&p.r&&c.q.last===p.r.t?p.g:0},rtd=c=>grOf(c)>0&&gr.get(c.id).rt;
  const card=v=>{const c=wcCard(v.seq,v.w);if(c)return c;const f=srsFind(v.w,v.r);return f&&f.seq&&jnIs(v.it.e)!==f.seq>=JNQ?null:f};
  // The cards the deck list is for: the words Add parts just added, the word + Add just added, or with ⋯ open the word that's showing.
  const dkCs=c=>undo?undo.ws.map(i=>SR.cards.get(i)).filter(x=>x&&!x.x):c&&(more||c.id===just)?[c]:[];
  // Cards + Add and Add parts made in this popup: no grades until the word is looked up again, so a new card doesn't look like it has to be graded.
  const fresh=new Set();
  const draw=()=>{if(el._fix)return;const v=views[ix],c=card(v),dk=dkCs(c),ad=!undo&&!!c&&c.id===just,nt=note?`<div class="dlnote" role="status">${esc(note)}</div>`:'',k=wcStat(c),r=jtNum(v.it.e,v.w),kj=dKanji(v.it.e,v.w),how=v.it.nm&&v.reads.length>1&&v.w!==v.r?`<span class="dlhow">Can also be <span lang="ja">${esc(v.reads.slice(1,4).join('、'))}</span></span>`:'',us=v.it.nm?'':dUsual(v.it.e,v.w),why=[...(v.why||[]),...(v.sv?['with する']:[])].join(' · ');
    const need=c?[]:dNeed(v),sn=v.senses.slice(0,3),ps=dPosOne(sn),pr=(x,on)=>`aria-pressed="${on?'true':'false'}"`;
    // After a tap, Also lists only other dictionary entries for the same text, not shorter pieces of it.
    const alt=views.map((x,i)=>i).filter(i=>i!==ix&&(!ctx||views[i].it.len===views[0].it.len));
    // JMdict's and Jiten's credit is on the About page.
    const lk=(ctx&&ctx.fix?'<button type="button" class="lnk" data-fx="go">Fix text</button>':'')+trLink(el,ctx);
    el.innerHTML=`<button type="button" class="dlkx" aria-label="Close">×</button>
      <div class="dlh">${back.length?`<button type="button" class="dlbk" data-bk lang="en" aria-label="Back to ${esc(back[back.length-1].views[back[back.length-1].ix].w)}">‹</button>`:''}<b class="dlw">${esc(v.w)}</b>${v.r!==v.w?`<span class="dlr">${esc(v.r)}</span>`:''}${kj?`<span class="dlr">${esc(kj)}</span>`:''}<button type="button" class="dlsay" data-say="${esc(v.r)}" aria-label="Say it">▶</button>${shWBtn(v.w,v.r)}</div>
      <div class="dlst" lang="en">${c?`<span class="dltag t-${k}">${DLK[k]||WCL[k]}</span>`:''}${dYou(c,k)?`<span class="dlyou">${dYou(c,k)}</span>`:''}${ps?`<span class="dlps">${esc(ps)}</span>`:''}${r?`<span class="dlfq" title="Jiten frequency rank: ${r.toLocaleString()}">#${r.toLocaleString()}</span>`:''}${how}${why?`<span class="dlx">${esc(why)}</span>`:''}</div>
      ${us?`<div class="dlus" lang="en">Usually written <span lang="ja">${esc(us)}</span></div>`:''}
      <ol class="dls" lang="en">${sn.map(s=>{const pt=ps?'':dPosTxt(s[0]),mt=s[1].split(',').map(x=>x==='uk'&&us?'':DMISC[x]).filter(Boolean).join(', ');return `<li>${esc(s[2])}${pt?` <i>${esc(pt)}</i>`:''}${mt?` <em class="dlm">${esc(mt)}</em>`:''}</li>`}).join('')}</ol>
      ${v.mk&&v.mk.length?`<div class="dlmk"><span class="mute small" lang="en">${v.mk.from?'From':'Composed of'}</span><span class="dlmks">${v.mk.map((p,i)=>`<button type="button" class="dlmp" data-mk="${i}"><b>${esc(p.w)}</b>${dHira(p.r)!==dHira(p.w)?` <span class="dlmr">${esc(p.r)}</span>`:''} <span class="dlmg" lang="en">${esc(p.g)}${p.fw?`, from <span lang="ja">${esc(p.fw)}</span>`:''}</span></button>`).join('')}</span></div>`:''}
      ${kjAny(v.w)?`<div class="dlkj"><span class="mute small" lang="en">Kanji</span>${kjChips([...new Set([...v.w])].filter(ch=>kjAny(ch)))}</div>`:''}
      ${c?'':'<div class="dlmn" lang="en"></div>'}
      ${alt.length?`<div class="dlalt"><span class="mute small" lang="en">Also</span>${alt.map(i=>{const x=views[i],dup=views.filter(y=>y.w===x.w).length>1;return `<button type="button" class="lnk" data-v="${i}">${esc(x.w)}${dup&&x.r!==x.w?` <span class="small">${esc(x.r)}</span>`:''}${dup&&(x.it.nm||v.it.nm)?` <span class="small" lang="en">${x.it.nm?'name':DPLACE.test(x.senses[0]&&x.senses[0][2]||'')?'place':'word'}</span>`:''}</button>`}).join('')}</div>`:''}
      <div class="dlact" lang="en">${c&&!fresh.has(c.id)&&k!=='bl'&&(k!=='acq'||rtd(c))?`<div class="dlg">${['Again','Hard','Good','Easy'].map((t,i)=>`<button type="button" class="g${i+1}" data-g="${i+1}" aria-pressed="${grOf(c)===i+1}">${t}</button>`).join('')}</div>`:''}
        <div class="dlrow">${c?'':'<button type="button" class="prim" data-do="add">+ Add</button>'+(need.length?`<button type="button" data-do="parts" title="${esc(`Adds ${need.map(x=>x.v.w).join('、')} to your cards and marks ${v.w} acquired`)}">Add parts</button>`:'')}<button type="button" data-do="acq" ${pr(0,k==='acq')} title="${k==='acq'?'Acquired. Tap to put it back in your reviews.':'Acquire: you understand it without studying it, so it stays out of reviews.'}">${k==='acq'?'Acquired':'Acquire'}</button>${k==='bl'?'<button type="button" data-do="bl">Take off blacklist</button>':''}${c?`<button type="button" data-do="more" aria-expanded="${more}" aria-label="More">⋯</button>`:'<button type="button" data-do="bl" title="Never color or review this word">Blacklist</button>'}</div>
        ${c&&more?`<div class="dlrow"><button type="button" data-do="ed" title="Also suspends it, starts it over or deletes it">Edit card</button>${k==='bl'?'':'<button type="button" data-do="bl" title="Never color or review this word">Blacklist</button>'}</div>`:''}
        ${undo?`<div class="dlnote" role="status">${esc(undo.t)} <button type="button" class="lnk" data-do="unparts">Undo</button></div>`:ad?'':nt}
        ${dk.length?dkRow(dk,ad):''}${ad?nt:''}</div>
      ${trOutH(el)}${lk?`<div class="dlf" lang="en">${lk}</div>`:''}`;note='';
    // Composed of (srs.js): looked up once for each word shown, then the popup is placed again with the row in it.
    if(!v.mk){v.mk=[];sMadeOf(v).then(m=>{if(!m||!m.length)return;v.mk=m;if(el.isConnected&&views[ix]===v&&!el._fix){draw();dRoom(el,ctx)}}).catch(()=>{})}
    const mb=el.querySelector('.dlmn');if(mb&&!(ctx&&ctx.noMine))mnHint(mb,v.it,v,true,ctx).catch(()=>{})};
  draw();if(!MN.fq)mnFreq().then(()=>{if(el.isConnected)draw()}).catch(()=>{});if(!MN.jt)jtFreq().then(()=>{if(el.isConnected){draw();dRoom(el,ctx)}}).catch(()=>{});
  (host||fsTop()).append(el);dPop=el;
  // For sheets opened from here (dPark) and the back button: draw again, how many ‹ steps there are, and take one.
  const up=()=>{const b=back.pop();undo=null;views=b.views;ix=b.ix;more=false;draw();el.scrollTop=0;dRoom(el,ctx)};
  el._draw=()=>{draw();dRoom(el,ctx)};el._deep=()=>back.length;el._back=()=>back.length?(up(),true):false;
  el._ctx=ctx;dPlace(el,ctx);
  // The popup got a line taller: placed again, with the deck in view.
  const dkSee=()=>{draw();dRoom(el,ctx);const o=el.querySelector('.dldk');if(o&&o.scrollIntoView)o.scrollIntoView({block:'nearest'})};
  el.onchange=async e=>{const s=e.target.closest('[data-dk]');if(!s)return;e.stopPropagation();const cs=dkCs(card(views[ix]));if(!cs.length)return;if(s.value!=='+')return dkPut(cs,s.value);const re=dPark(el);dkNew(cs,()=>re&&re())};
  el.onclick=async e=>{e.stopPropagation();if(e.target.closest('.dlkx'))return dClose();const s=e.target.closest('[data-say]');if(s)return dSay(s.dataset.say);
    const sw=e.target.closest('[data-shw]');if(sw){const v=views[ix];return shWBtnSet(sw,shToggleW({w:v.w,r:v.r,m:dMeaning(v),seq:v.seq}))}
    if(e.target.closest('[data-fx=go]'))return mFxOpen(el,ctx,draw);if(el._fix)return;if(e.target.closest('[data-tr]'))return trTap(el,ctx,draw);
    const kj=e.target.closest('[data-kj]');if(kj)return kjOpen(kj.dataset.kj,el);
    // A word in Composed of opens in this same popup, and ‹ goes back. The buttons then act on the word that's showing.
    const mk=e.target.closest('[data-mk]');if(mk){const p=views[ix].mk[+mk.dataset.mk];back.push({views,ix});undo=null;const nv=dPartV(p);
      views=[Object.assign(nv,{why:[],it:{e:p.e,form:p.form,len:p.w.length,why:[]},f:p.w})];ix=0;more=false;draw();el.scrollTop=0;dRoom(el,ctx);const b=el.querySelector('.dlbk');if(b)b.focus({preventScroll:true});return}
    if(e.target.closest('[data-bk]'))return up();
    const a=e.target.closest('[data-v]');if(a){ix=+a.dataset.v;more=false;return draw()}
    const v=views[ix],c=card(v),g=e.target.closest('[data-g]');
    if(g&&c){if(grOf(c)===+g.dataset.g)return;const p=gr.get(c.id)||{};gr.set(c.id,p);note=await wcGrade(c,+g.dataset.g,p);return draw()}
    const b=e.target.closest('[data-do]');if(!b||busy)return;const d=b.dataset.do;
    if(d==='parts'){busy=true;try{undo=await dAddParts(v,ctx);if(undo)undo.ws.forEach(i=>fresh.add(i))}finally{busy=false}return dkSee()}
    if(d==='unparts'){const u=undo;undo=null;busy=true;try{await dUndoParts(u)}finally{busy=false}note='Taken back.';draw();return dRoom(el,ctx)}
    // A word with no card has no ⋯: Blacklist would be alone in it, so it stands beside Acquire. ⋯ starts closed once the word has a card.
    if(d!=='more'){undo=null;if(!c||d==='bl')more=false}
    if(d==='more'){more=!more;draw();return dRoom(el,ctx)}
    if(d==='add'){busy=true;try{just=(await srsAdd({w:v.w,r:v.r,m:dMeaning(v),s:ctx&&ctx.sentence||'',f:v.f||ctx&&ctx.f||'',src:ctx&&ctx.src||'',seq:v.seq,p:ctx&&ctx.p,wl:dkIn(ctx),
      // The popup says where it went, so there's no note at the top as well, unless the popup was closed meanwhile.
      say:(t,ks)=>{if(!el.isConnected)banner(t);else if(ks.length)note=`${ks.length>1?'New kanji come':'A new kanji comes'} first: ${ks.join('、')}.`}})).id;fresh.add(just)}finally{busy=false}return dkSee()}
    if(d==='acq'){await wcSus(c,v,ctx,2);const n=card(v);note=!n?'Taken back.':wcStat(n)==='acq'?'':'Back in your reviews.';return draw()}
    if(d==='bl'){await wcSus(c,v,ctx,3);note=wcStat(card(v))==='bl'?'':'Taken off the blacklist.';return draw()}
    if(!c)return;
    if(d==='ed')srsEdit(c.id,false,dPark(el))};
  return el}
