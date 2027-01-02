// ---------- Library: reading now, shelf, stats, search-and-add ----------
// st.bc: [{t,y,v,r,u?,st?('hold'|'drop'),c?,lv?,s?}]  st: stopped for now, from a version before Library held stopped titles. nlKeep takes it off and puts the title in Library.  st.finished: [date,type,title,meta?{c,lv,p,s}]
const KIND=y=>y==='Manga'?'manga':y==='Anime'?'anime':y==='Movie'?'movie':y==='Drama'?'show':y==='Game'?'game':y==='YouTube'||y==='Podcast'?'web':'book';
const KN={manga:'Manga',book:'Books',anime:'Anime series',movie:'Movies',show:'Dorama',game:'Games',web:'YouTube and podcasts'};
// File names often start with the author or group in brackets, like [三浦建太郎] ベルセルク 04. Shown without it.
// A title that is in 【】 itself, like 【推しの子】 1, keeps it: only a number would be left.
const tagless=t=>{const s=String(t??'').replace(/^(?:\s*[\[［【(（][^\]］】)）]{1,40}[\]］】)）])+\s*/,'').trim();return s&&!(/^\s*【/.test(t)&&NUMT.test(s))?s:String(t??'')};
// A name that is only a number (001, 第1巻, v01) or says nothing (page_001, IMG_0001, scans), so it can't be a title. nmNum: its volume number, or 0.
const NUMT=/^(?:第|v|vol(?:ume)?\.?|#)?[\s_-]*(?:[0-9０-９]{1,3}|[0０][0-9０-９]+)[\s_-]*[巻話]?$/i,NOT_T=/^(?:pages?|p|images?|img|pics?|scans?|raws?|new folder|jpe?g|png|webp|manga|comics?|downloads?|documents|漫画|マンガ|コミック)[\s_\-\d]*$/i;
const noName=t=>{const s=tagless(String(t||'').replace(RD_EXT,'')).trim();return!s||NUMT.test(s)||NOT_T.test(s)||s.includes('\uFFFD')};
const nmNum=t=>{const s=tagless(String(t||'').replace(RD_EXT,'')).trim().normalize('NFKC'),n=NUMT.test(s)?+s.replace(/\D/g,''):0;return n<500?n:0};
// A file or folder name as a title: 僕らの食卓 (1)【電子限定カラー収録】 is 僕らの食卓 1.
const nmTidy=t=>{const s=String(t||'').replace(RD_EXT,'').trim(),u=s.replace(/(\S)\s*【[^】]*(?:】|$)/g,'$1 ').replace(/\s*[(（]\s*0*(\d{1,3})\s*[)）]\s*$/,' $1').trim();return u||s};
const nmVol=(t,n)=>n&&!isVolT(t)?t+' '+n:t;
// The title of a manga from the names around it, the most exact first (its .mokuro file's, the file's, its folders'). A name that is only a volume
// number is added to the first one that is a title. Empty when none of them is.
function nmPick(names){const c=names.filter(Boolean).map(nmTidy),i=c.findIndex(x=>!noName(x));return i<0?'':nmVol(c[i],c.slice(0,i).map(nmNum).find(Boolean)).slice(0,120)}
// The folders every one of these paths is in, the closest to the files first.
function nmDirs(ps){const a=ps.map(p=>p.split('/').slice(0,-1));if(!a.length)return[];let i=0;while(i<a[0].length&&a.every(x=>x[i]===a[0][i]))i++;return a[0].slice(0,i).reverse()}
const TYPES=['Manga','Novel','Graded reader','Anime','Drama','Movie','YouTube','Podcast','Game'];
// How each stored type reads on screen. Stored names stay the same so old data and the sheet still match.
const TYL={Anime:'Anime series',Drama:'Dorama'},tyl=y=>TYL[y]||y;
// The type as a title's own card says it: the books from Grammar are Textbook (gkTb in genki.js).
const tylOf=x=>gkTb(x)?'Textbook':tyl(x.y);
// The same for a finished reading: it's under Books on the shelf and in Wrapped, and it isn't counted for the Manga badge.
const finTb=f=>!!gkTb({t:f[2],y:f[1]}),finKind=f=>finTb(f)?'book':KIND(f[1]);
// Shows the type picker with on-screen names; the value stays the stored type.
const tyOpts=sel=>TYPES.map(t=>`<option value="${t}"${t===sel?' selected':''}>${tyl(t)}</option>`).join('');
// Anime films belong under Movies. Titles that say so are moved at once; the rest are checked against AniList's format once each (see animeRefile).
const FILMRE=/劇場版|映画|ムービー|\bthe movie\b|\bfilm\b/i;
function filmFix(){let n=0;st.finished.forEach(f=>{if(f[1]==='Anime'&&FILMRE.test(f[2])){f[1]='Movie';n++}});st.bc.forEach(b=>{if(b.y==='Anime'&&FILMRE.test(b.t)){b.y='Movie';b.u='none';n++}});return n}
let afRun=false;
async function animeRefile(){if(afRun)return;const K=STORE+'-afmt';let done={};try{done=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
  const todo=st.finished.filter(f=>f[1]==='Anime'&&!done[f[2]]);if(!todo.length)return;afRun=true;let moved=0;
  for(const f of todo){const t=String(f[2]).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'').trim();
    try{const r=await alOnce(t,'ANIME'),nq=norm(t),h=r.find(x=>(x.names||[x.t]).some(n=>norm(n)===nq));if(h&&h.y==='Movie'&&f[1]==='Anime'){f[1]='Movie';moved++}done[f[2]]=1}catch(e){break}
    try{localStorage.setItem(K,JSON.stringify(done))}catch(e){}}
  afRun=false;if(moved){save();refresh()}}
// 'none' is for movies and games: no count, the title just collects logged time.
const W={pages:'pages',eps:'episodes',vols:'volumes',vids:'videos',ch:'chapters',none:'time'},W1={pages:'page',eps:'episode',vols:'volume',vids:'video',ch:'chapter',none:'time'};
const ULAB=k=>k==='none'?"Nothing, just log time":W[k];
// What each kind of title can be tracked by. A single book or manga volume: pages or chapters. A series: volumes or chapters. Shows: episodes. YouTube: videos. Movies and games: just time.
function unitsFor(y,one){const b=y==='Manga'||y==='Novel'||y==='Graded reader'?(one?['pages','ch']:['vols','ch']):y==='Anime'||y==='Drama'||y==='Podcast'?['eps']:y==='YouTube'?['vids']:[];return [...b,'none']}
// Episodes and videos can carry a runtime, so tapping + also logs that much listening time today. Anime 24 min and dramas 45 min by default; 0 turns it off.
const rtOf=x=>{const u=uOf(x);if(u!=='eps'&&u!=='vids')return 0;return x.rt!=null?x.rt:x.y==='Anime'?24:x.y==='Drama'?45:0};
function addToday(cat,m){if(!m)return;const d=key(today());let r=st.days.find(z=>z[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}r[cat+1]=Math.max(0,(r[cat+1]||0)+m);if($('date').value===d)fill()}
const isOne=x=>uOf(x)!=='vols'&&(x.y!=='Manga'||!!x.s||uOf(x)==='pages'||volOf(x.t)!=null);
const GB_KEY='AIzaSyCCXt6Xjm0HlYOPYdyxxlqJsWhN9GiFn2Y';// same restricted key as the picker; allowed for Picker and Books APIs on this site only
const meta=f=>f[3]||{};
// Levels (Natively's) are hidden: they only came from repeated imports, so most titles would never have one. Stored levels are kept; set LV=true to show them again.
const LV=false;
// A title that names one volume, like ベルセルク 04 or うずまき 第01巻 (a file's name usually does). A series name that only has digits inside, like 20世紀少年, doesn't count.
function isVolT(t){const s=tagless(String(t||'')).replace(/\.(cbz|zip|epub)$/i,'').trim(),b=rdSeries(s);return /\d\s*巻?$/.test(s)&&!!b&&b!==s}
// Series art (AniList's picture is the first volume's cover), which is wrong for a later volume.
const serArt=c=>/anilist\.co\//i.test(String(c||''));
const serOf=(t,m)=>(m&&m.s)||String(t).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'').replace(/[\s　]*[(（]?\s*(?:第\s*)?\d+\s*[)）]?\s*(巻|<完>|＜完＞)?\s*$/,'').trim()||t;
// Edition words dropped when looking up a series cover: DRAGON BALL 完全版 is still DRAGON BALL.
const edBase=s=>String(s).replace(/[\s　]*(完全版|新装版|愛蔵版|文庫版|ワイド版|カラー版|デラックス版|豪華版)[\s　]*/g,' ').trim();
let libMode='now',libFilt='all',libGroup=true;
try{const o=JSON.parse(localStorage.getItem(STORE+'-lib')||'{}');if(/^(fin|lib|cls)$/.test(o.m))libMode=o.m;if(o.g===false)libGroup=false}catch(e){}
const libSave=()=>{try{localStorage.setItem(STORE+'-lib',JSON.stringify({m:libMode,g:libGroup}))}catch(e){}};
function hue(s){let h=0;for(const c of String(s))h=(h*31+c.codePointAt(0))%360;return h}
// Book covers: Amazon by ISBN-10 (sharper, and it has most Japanese editions). Google Books sends a gray 128x184 "no image" picture instead of an error, so that one is hidden.
function isbn10(i){i=String(i||'').replace(/[^0-9X]/gi,'').toUpperCase();if(i.length===10)return i;if(i.length!==13||!i.startsWith('978'))return null;const b=i.slice(3,12);let s=0;for(let k=0;k<9;k++)s+=(10-k)*+b[k];const c=(11-s%11)%11;return b+(c===10?'X':String(c))}
const amz=i=>{const t=isbn10(i);return t?`https://m.media-amazon.com/images/P/${t}.09._SCLZZZZZZZ_.jpg`:null};
function fixC(c){const m=String(c||'').match(/books\.google\.com\/books\/content\?vid=ISBN([0-9X]{10,13})/i);return m&&amz(m[1])||c}
function coverHTML(t,c,lv,extra){c=fixC(c);return `<div class="lcv"><div class="lgen" style="background:hsl(${hue(t)} 36% 30%)"><span>${esc(t)}</span></div>${c?`<img src="${esc(c)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="window.__lcf&amp;&amp;__lcf(this.src);this.remove()" onload="if(this.naturalWidth<10||(this.naturalWidth===128&amp;&amp;this.naturalHeight===184&amp;&amp;this.src.includes('books.google'))){window.__lcf&amp;&amp;__lcf(this.src);this.remove()}">`:''}${LV&&lv?`<span class="llv">Lv ${lv}</span>`:''}${extra||''}</div>`}
// Full screen in the readers. Chrome on Android puts a notice of its own over any page in its full screen ("To exit full screen, drag from the top..."), for ten
// seconds or longer, and again after about every ten minutes of reading. A page can't close it or shorten it. The installed app has no address bar to hide,
// so there a reader fills the app's window and leaves the browser's full screen alone: Android's own bars stay, in the color of the page, and nothing lies over
// it. Tablets can call themselves a Linux computer, so touch counts too. Samsung's browser and Firefox go full screen as before.
const fsWin=()=>{const u=navigator.userAgent;return opApp&&!/Firefox|SamsungBrowser/.test(u)&&(/Android/.test(u)||/X11; Linux/.test(u)&&navigator.maxTouchPoints>0&&matchMedia('(pointer: coarse)').matches)};
const fsNow=()=>!!document.fullscreenElement||!!document.documentElement.dataset.fill;
// c is the color for Android's bars, or '' to leave.
function fsFill(c){const D=document.documentElement.dataset,was=!!D.fill;if(!c&&!was)return;if(c)D.fill=c;else delete D.fill;window.__theme();if(was!==!!c)document.dispatchEvent(new Event('tsfill'))}
// Where a popup or sheet goes: the page, or the video when only that is full screen, since nothing outside it shows then.
function fsTop(){const f=document.fullscreenElement;return f&&f!==document.documentElement?f:document.body}
// _all: what ×, a tap outside and Escape do instead of closing just this sheet (a kanji's page closes the whole dictionary, dictEnd in srs.js).
function lsheet(html,onclick,onclose){const s=document.createElement('div');s.className='lscrim';s.innerHTML=`<div class="lsheet" role="dialog" aria-modal="true">${html}</div>`;
  const close=()=>{const down=s.isConnected?mvDown(s):null;if(down)down();s.remove();document.removeEventListener('keydown',esck);onclose&&onclose()},end=()=>s._all?s._all():close(),esck=e=>{if(e.key!=='Escape')return;const v=[...document.querySelectorAll('.lscrim:not([hidden])')];if(v[v.length-1]===s)end()};document.addEventListener('keydown',esck);
  s.onclick=e=>{if(e.target===s&&s._up>performance.now())return;if(bgTap(e,s)||e.target.closest('[data-close]'))return end();if(e.target===s)return;onclick&&onclick(e,close)};s._close=close;fsTop().append(s);dSeeSheet(s);mvUp(s);const f=s.querySelector('input,button.prim');if(f&&f.tagName==='INPUT'&&!f.hasAttribute('data-nofocus')&&!tourOn)setTimeout(()=>f.focus(),30);return{el:s,close}}
const lt=m=>{banner(m)};
// ---------- now ----------
// Logging time against a title: the "What was it?" picker under Add time. The time added counts toward the title (x.min), and "Now at" moves its progress.
function ttlFill(){const sel=$('fT');if(!sel)return;const now=nlPicks();$('ttlRow').hidden=!now.length;
  let want=sel.value?sel.selectedOptions[0].textContent:null;
  sel.innerHTML='<option value="">No specific title</option>'+now.map(([x,i])=>`<option value="${i}">${esc(x.t)}</option>`).join('');
  const hit=now.find(([x])=>x.t===want);sel.value=hit?String(hit[1]):'';ttlShow()}
function ttlShow(){const sel=$('fT'),x=sel.value?st.bc[+sel.value]:null;const u=x&&uOf(x);$('ttlP').hidden=!x||u==='none';if(!x||u==='none')return;$('fTr').placeholder=String(x.r);$('fTu').textContent=x.v?`of ${x.v} ${W[u]}`:W[u]}
// Which titles got time on which day, so lowering a day's time can take it back off them. Kept for 90 days.
function tlAdd(d,t,m){if(!(m>0)||!t)return;(st.tl=st.tl||[]).push([d,t,m]);const cut=key(new Date(today().getTime()-90*864e5));st.tl=st.tl.filter(e=>e[0]>=cut)}
// v: the day's new totals. Each kind that goes down comes off the day's latest sessions of that kind (ssTrim does that part), and a title loses only what
// its own sessions lose. Time with no session (before Dec 16 2026) has no kind, so it stays on its title. dry: only says what would come off.
function tlBack(d,v,dry){const was=dayV(d),ss=st.ss||[],by={};
  for(let c=0;c<3;c++){let left=was[c]-v[c];for(let i=ss.length-1;i>=0&&left>0;i--){const s=ss[i];if(s[1]!==d||s[3]!==c)continue;const k=Math.min(left,s[4]);left-=k;if(s[9])by[s[9]]=(by[s[9]]||0)+k}}
  const out=Object.entries(by).map(([t,m])=>{const x=st.bc.find(b=>b.t===t);return[t,x?Math.min(m,x.min||0,(st.tl||[]).reduce((n,e)=>e[0]===d&&e[1]===t?n+e[2]:n,0)):0]}).filter(e=>e[1]>0);
  if(!dry)out.forEach(([t,m])=>ssUnlink([0,d,0,0,m,'','',0,0,t]));return out}
function ttlApply(delta){const sel=$('fT');if(!sel||!sel.value)return null;const x=st.bc[+sel.value];if(!x)return null;
  if(delta>0){x.min=(x.min||0)+delta;tlAdd($('date').value,x.t,delta)}const pv=parseInt($('fTr').value,10);if(pv>=0)x.r=x.v?Math.min(x.v,pv):pv;$('fTr').value='';sel.value='';ttlShow();return x}
// First-run setup for a brand-new student, after the welcome screen. One sheet, one to three steps:
// a. can they read hiragana and katakana, a daily goal, and whether they're one of Jeff's students. "Not yet" (or no answer) to kana leaves out step t, so Today opens on Start kana;
// i. only after "Yes" to kana: the import menu (classup.js). It comes before t, since an import fills in t;
// c. only for his students who are signed in: Class setup (classup.js), sharing and the leaderboard;
// t. only after "Yes" to kana: what they're reading or watching now, known words and kanji, each only if the imports didn't bring it.
// Titles already finished can still be added on Titles, and imports stay in Settings. The tour doesn't start by itself: Today offers it once (tour.js).
// When it opens: as soon as sync knows the account is new (sync.js), not once the first save is done, which takes half a minute on a slow connection.
// '-setup' in this browser: 0, a new account that still has to be asked, whatever it logged in the meantime; 2, answered. (1, from before v602, only said that
// it had opened.) Closed or cut off by a reload before the kana question is answered, it comes back the next time the app opens. The answer to the student
// question syncs (cls), so another device doesn't ask again. While something else is open, it waits for that to close.
// suMissed: everything logged is from the last week. Before v602, time logged during the first save meant no setup and no starter decks, so an account
// that young gets what it doesn't have yet.
const suMissed=()=>!!st.days.length&&st.days.every(r=>r[0]>=key(new Date(today().getTime()-7*864e5)));
const SUK=STORE+'-setup';let suUp=false,suT=0;
function suBusy(){try{const a=document.activeElement;return !!(sv||upOpen()||sh||pod||tourOn||gFsOn()||!$('p-kana').hidden&&kV.v!=='home'||!$('settings').hidden||!$('welcome').hidden||!$('dictOv').hidden||a&&a.matches('input,textarea,select')||document.querySelector('.lscrim,.wrst,.kncheer,.picker-dialog'))}catch(e){return true}}
// at: back from Steam's sign-in, in the middle of the imports (imBack in classup.js). The first questions are answered by then.
function maybeSetup(nw,at){clearTimeout(suT);const k=ls.get(SUK);if(nw&&k!=='2')ls.set(SUK,'0');
  if(suUp||!at&&(k==='2'||csGet().s!=null||!nw&&k!=='0'&&!suMissed()&&(st.days.length||st.words||st.kana||st.finished.length||st.bc.length)))return;
  if(!at&&suBusy()){suT=setTimeout(maybeSetup,1000);return}
  suUp=true;try{localStorage.setItem(STORE+'-touroffer','1')}catch(e){}
  // Steps: a, first questions; i, the import menu (can read kana); c, class setup (Jeff's students); t, titles and counts, only what the imports didn't bring.
  let step=at?'i':'a',kana=at?true:st.kana||null,goal=st.goal||30,stu=at&&csGet().s!=null?!!csGet().s:null,ask=null;const pick=new Set();
  const need=()=>{const w=!st.words&&!imCounted();return{t:!st.bc.some(x=>!x.st),w,k:w||imNoKanji()}};
  const flow=()=>{const n=need();return['a',...(kana?['i']:[]),...(stu&&(step==='c'||csStep())?['c']:[]),...(kana&&(step==='t'||n.t||n.k)?['t']:[])]},nth=()=>{const f=flow(),i=f.indexOf(step);return f.length>1?`Step ${i+1} of ${f.length}`:''},last=()=>flow().at(-1)===step;
  // The end: straight into the tour.
  const end=()=>{sh.close();try{localStorage.removeItem(STORE+'-touroffer')}catch(e){}tourOfferDraw();refresh();if(!ls.get(STORE+'-tour'))setTimeout(()=>tourStart('today',{first:true}),250)};
  const go=d=>{keep();const n=flow()[flow().indexOf(step)+d];if(!n)return end();step=n;if(n==='t')ask=need();csUp=stu&&step!=='t'?{draw}:null;sh.el.querySelector('.lsheet').scrollTop=0;draw()};
  const bring=o=>imRun(sh,pick,()=>{pick.clear();go(1)},Object.assign({su:1},o));
  const sh=lsheet('<div id="ob"></div>',e=>{const s=sh.el,b=e.target.closest('button');if(!e.target.closest('button,a,input'))return;if(step==='c'&&csTap(e,draw)||!b)return;
    if(b.dataset.im){imTap(b,pick);return navDraw()}
    if(b.dataset.kana){kana=b.dataset.kana==='1';return draw()}
    if(b.dataset.stu){stu=b.dataset.stu==='1';if(stu){csUp={draw};clLoad(true)}return draw()}
    if(b.dataset.g){goal=+b.dataset.g;s.querySelectorAll('[data-g]').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
    if(b.id==='obAdd')return libAddSearch();
    if(b.id==='obBack')return go(-1);
    if(b.id==='obNext'){if(step==='i'&&pick.size)return bring();go(1)}},
    // Closing with × keeps what was answered. Once the kana question is, setup doesn't open again. The tour's offer is then on Today.
    ()=>{keep();csUp=null;refresh();tourOfferDraw()});
  const num=id=>{const i=sh.el.querySelector(id);return i?Math.max(0,parseInt(i.value.replace(/,/g,''),10)||0):null};
  // Save what's chosen or typed on the current step before moving on.
  function keep(){if(step==='a'){if(kana!==null){st.kana=kana;ls.set(SUK,'2')}st.goal=goal;if(stu!==null)csPut({s:stu?1:0});refresh()}
    if(step==='t'){const w=num('#suW'),j=num('#suJ');if(w){st.words=w;st.wH=snap(st.wH,w)}if(j){st.kanji=j;st.kH=snap(st.kH,j)}refresh()}}
  // The main button says Skip while there's nothing on the step to keep. On the first step it waits for both Yes or No answers.
  const nextTxt=()=>step==='i'?pick.size?`Next: ${IMN[IMA.map(x=>x[0]).find(k=>pick.has(k))]}`:'Skip':step==='c'?csShOn()?'Next':'Skip':step==='t'?st.bc.some(x=>!x.st)&&ask.t||num('#suW')||num('#suJ')?'Next':'Skip':'Next';
  function navDraw(){const b=sh.el.querySelector('#obNext');if(!b)return;b.textContent=nextTxt();b.className=/^Skip/.test(b.textContent)?'obskip':'prim';b.disabled=step==='a'&&(kana===null||stu===null)}
  csWire(sh.el);
  function draw(){const el=sh.el.querySelector('#ob'),n=nth(),hd=t=>`<h3>${t}<button class="x" data-close aria-label="Close">×</button></h3>${n?`<p class="mute small" style="margin:-6px 0 10px">${n}</p>`:''}`,
      nav=`<div class="obnav">${step!=='a'?'<button id="obBack">Back</button>':''}<button class="prim" id="obNext"></button></div>`;
    if(step==='a')el.innerHTML=hd('Welcome to Tsumiage')+`<b>Can you read hiragana and katakana?</b><div class="lopt" id="suK" style="margin:6px 0 14px"><button data-kana="1" aria-pressed="${kana===true}">Yes</button><button data-kana="0" aria-pressed="${kana===false}">Not yet</button></div>
      <b style="display:block" id="suGh">How many minutes a day do you want to study?</b><p class="mute small" style="margin:2px 0 6px">20 to 30 is enough to start.</p>
      <div class="lopt" id="suG" role="group" aria-labelledby="suGh">${[20,30,45,60,90,120].map(n=>`<button data-g="${n}" aria-pressed="${n===goal}" aria-label="${n} minutes">${n}</button>`).join('')}</div>
      <b style="display:block;margin-top:16px">Are you an ATLJapanese or PDXJapanese student?</b><div class="lopt" id="suS" style="margin:6px 0 0"><button data-stu="1" aria-pressed="${stu===true}">Yes</button><button data-stu="0" aria-pressed="${stu===false}">No</button></div>`+nav;
    if(step==='i')el.innerHTML=hd('What do you want to bring in?')+`<p class="mute small" style="margin:0 0 10px">Tick everything you use.</p>`+imMenu(pick)+nav;
    if(step==='c')el.innerHTML=hd('Class setup')+csHtml()+nav;
    if(step==='t'){const now=st.bc.filter(x=>!x.st),Q=`About how many ${ask.w?'words and kanji':'kanji'} do you know?`,
      W=`${ask.t?`<b style="display:block;margin-top:16px">${Q}</b>`:''}<p class="mute small" style="margin:2px 0 6px">Leave ${ask.w?'these':'it'} blank if you're not sure.</p>
      <div class="lform2">${ask.w?`<label>Words<input id="suW" data-nofocus inputmode="numeric" placeholder="0" value="${st.words||''}"></label>`:''}<label>Kanji<input id="suJ" data-nofocus inputmode="numeric" placeholder="0" value="${st.kanji||''}"></label></div>`;
      el.innerHTML=hd(ask.t?'What are you reading or watching now?':Q)+(ask.t?`${now.length?`<ul class="oblist">${now.slice(0,8).map(x=>`<li>${esc(x.t)} <span class="mute small">· ${esc(tylOf(x))}</span></li>`).join('')}${now.length>8?`<li class="mute small">and ${now.length-8} more</li>`:''}</ul>`:''}
      <button id="obAdd" style="width:100%">${now.length?'Add another':'Add a title'}</button>`:'')+(ask.k?W:'')+nav;
      el.querySelectorAll('#suW,#suJ').forEach(i=>i.oninput=navDraw)}
    navDraw()}
  // Titles added from step t redraw the list.
  new MutationObserver(()=>{if(step==='t'&&!sh.el.hidden&&document.body.contains(sh.el))draw()}).observe($('lnow'),{childList:true});
  if(at)csUp=stu?{draw}:null;draw();if(at)bring({l:at.l,i:at.i})}
// Rough hours from before Tsumiage (Settings > Account and data > Import). Counts toward all-time hours and Hours badges only.
$('preH').onchange=()=>{st.pre=Math.max(0,parseInt($('preH').value.replace(/,/g,''),10)||0);$('preH').value=st.pre||'';refresh()};
$('fT').onchange=()=>{$('fTr').value='';ttlShow()};
// The time shown on a title: what was logged to it, and past Steam hours that count toward it.
const lnMin=x=>(x.min||0)+stmPastMin(x.t);
// ---- Now and Library ----
// Now has the titles opened, or given time, in the last NL_DAYS days, the last one first. Library has the rest: what was added for later or uploaded and not
// opened yet, and what hasn't been opened for longer than that. Nothing in a title says which one it's in. It's worked out from when it was last used, so a title moves
// by itself and an older version of the app still has the same list. Show on Today keeps a title in Now.
// st.opn: {title: when it was last opened, or started by hand}. A minus time is when it was moved to Library by hand,
// which holds until it's used after that. '' is when the line about titles that moved back was closed. It syncs, and the later time wins, minus or not.
const NL_DAYS=30;
// Worked out once per draw: many places ask, and it goes through every session.
let nlMemo=null;
function nlUse(){if(nlMemo)return nlMemo;Promise.resolve().then(()=>{nlMemo=null});const u=qcUsed(),O=st.opn||{},D=new Map();drvList().forEach(e=>{const P=e.t&&e.f&&(st.pos||{})[e.f];if(P)D.set(e.t,Math.max(D.get(e.t)||0,+P.t||0))});const M=new Map();return nlMemo=x=>{let v=M.get(x);if(v===undefined){const o=+O[x.t]||0;v=Math.max(u(x),o,D.get(x.t)||0);if(o<0&&v<=-o)v=0;M.set(x,v)}return v}}
const nlDay=(t,n)=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()+n);return d.getTime()};
const nlLater=(x,y)=>Math.abs(x||0)>=Math.abs(y||0)?x:y;
// Both lists, as [title, its place in st.bc, when it was last used, or 0 when it never was or was moved to Library by hand].
function nlSplit(){const u=nlUse(),cut=nlDay(today(),-NL_DAYS),pin=qcPins(),now=[],lib=[];st.bc.forEach((x,i)=>{const t=x.st?0:u(x);(t>=cut||pin.includes(x)?now:lib).push([x,i,t])});
  now.sort((a,b)=>a[2]===b[2]?a[1]-b[1]:b[2]-a[2]);return{now,lib}}
// For the menus that ask which title: Now first, then Library.
const nlPicks=()=>{const s=nlSplit();return s.now.concat(s.lib)},nlTitles=()=>nlPicks().map(e=>e[0]);
function nlSet(t,at){nlMemo=null;st.opn=Object.assign({},st.opn,{[t]:at||Date.now()})}
// A title was opened: it goes to the top of Now. The cards only change places when a title is opened or Titles is, never under a finger on +1.
let lnOrd=null;
function nlOpen(t){if(!t)return;const had=+(st.opn||{})[t]||0;if(Date.now()-had<6e5)return;nlSet(t);lnOrd=null;save();if(!$('p-library').hidden)lnShow()}
// The type picked over Library's cards, with the same buttons as Finished. Back to All when that type is gone, or when something is added.
let nlCat='all';const nlKind=x=>gkTb(x)?'book':KIND(x.y);
// Shows the tab a title was just added to.
function nlGo(m){nlCat='all';if(libMode===m)return;libMode=m;libSave();if(!$('p-library').hidden)libDraw()}
// When a title was last used is kept in st.opn too, since sessions and days are only kept for so long. One with progress or time but no date, from before
// this was kept, counts as used today. Names that aren't titles anymore go after a while.
function nlKeep(){const O=st.opn||{},u=nlUse(),now=Date.now(),N=Object.assign({},O);let ch=0;
  st.bc.forEach(x=>{if(x.st){delete x.st;N[x.t]=-now;ch=1;return}const had=+O[x.t]||0,t=Math.min(u(x),now);if(t&&t>had+(had>0?864e5:0)){N[x.t]=t;ch=1}else if(!had&&!t&&(x.min||x.r)){N[x.t]=now;ch=1}});
  for(const k in N)if(k&&Math.abs(N[k])<now-90*864e5&&!st.bc.some(x=>x.t===k)){delete N[k];ch=1}
  // Ticking a Steam game used to put it in Now as if it had been opened. Those that were never played or given time go to My library, once: what's put in Now by hand after that stays.
  if(stmOn()&&!stmOf().lib){const pin=qcPins(),q=qcUsed();Object.values(stmG()).forEach(g=>{const x=g.a&&st.bc.find(b=>b.t===g.t);if(x&&!x.min&&!x.r&&!pin.includes(x)&&+N[x.t]>0&&!q(x))N[x.t]=-now});stmSet({lib:1});ch=1}
  if(ch){st.opn=N;nlMemo=null}return ch}
// Titles that went back to Library since the line about it was closed.
const nlBack=lib=>{const seen=+(st.opn||{})['']||0;return lib.filter(e=>e[2]&&nlDay(e[2],NL_DAYS+1)>seen)};
// How far a title got: 3 of 12 episodes. Empty when nothing is counted.
const lnAt=x=>{const u=uOf(x);return u==='none'?'':x.v?`${x.r} of ${x.v} ${W[u]}`:x.r?`${x.r} ${x.r===1?W1[u]:W[u]}`:''};
function bookclub(){nlMemo=null;ttlFill();
  // Manga volumes added from a file used to count volumes, which showed "+1 volume" on a single volume. They count pages now, like a volume added from search.
  {let ch=0;st.bc.forEach(x=>{if(x.y==='Manga'&&!x.u&&!x.v&&!x.r&&isVolT(x.t)){x.u='pages';ch=1}});if(nlKeep())ch=1;if(ch)save()}
  lnShow();libDraw(true);lnowRead();readDraw()}
// The cards under Now, drawn so nothing on the page moves unless it has to. Each draw makes the whole list aside, with the Read buttons, scores and
// notes already in it from the files found last time (lnGot), and then only what's different is changed on the cards that are there (lnMorph).
// So a save, a sync or coming back to the tab leaves every other card, its cover and the scroll where they were.
// wr: from lnowRead, which has just read the files. Only then may what's in a file change the title (its cover, its page).
let lnGot=null,lnSeq=0;
function lnShow(wr){const N=document.createElement('div'),L=$('lnow');L.dataset.m=libMode;N.innerHTML=lnHtml();
  // The very first draw waits for the files, so the list comes up once, whole. Not longer than a second and a half.
  if(!lnGot&&!L._w){L._w=1;L.style.visibility='hidden';setTimeout(()=>{L.style.visibility=''},1500)}
  if(lnGot){if(lnDeco(N,lnGot.all,lnGot.mn,wr))return true;L.style.visibility=''}
  for(const [id,d] of drvDl)drvDlRows(id,N).forEach(r=>rdNote(r,d.msg));sdDraw(N);
  const key=e=>e.dataset.li?'t:'+(st.bc[+e.dataset.li]||{}).t:e.className,old=new Map();for(const e of L.children){const k=e._k;if(!old.has(k))old.set(k,e)}
  let at=L.firstElementChild;for(const e of [...N.children]){const k=key(e),h=old.get(k);old.delete(k);if(h){if(h===at)at=at.nextElementSibling;else L.insertBefore(h,at);lnMorph(h,e)}else{e._k=k;L.insertBefore(e,at)}}
  while(at){const x=at;at=at.nextElementSibling;x.remove()}
  const ea=L.querySelector('[data-libadd]');if(ea)ea.onclick=()=>$('libAdd').onclick()}
// Makes o the same as n, touching only what differs. A score still being counted keeps its number.
function lnMorph(o,n){if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName)return void o.replaceWith(n);
  if(o.nodeType!==1){if(o.data!==n.data)o.data=n.data;return}
  if(n.dataset.cvw&&n.dataset.cvw===o.dataset.cvw)return;
  for(const a of [...o.attributes])if(!n.hasAttribute(a.name))o.removeAttribute(a.name);for(const a of n.attributes)if(o.getAttribute(a.name)!==a.value)o.setAttribute(a.name,a.value);
  if(o.nodeName==='BUTTON'){o._f=n._f;o._fs=n._fs}
  const a=[...o.childNodes],b=[...n.childNodes];b.forEach((c,i)=>a[i]?lnMorph(a[i],c):o.append(c));a.slice(b.length).forEach(c=>c.remove())}
// The cards of both tabs are drawn, and the page shows the ones of the tab that's open (data-m), so Read, downloads and covers work the same in both.
function lnHtml(){const {now,lib}=nlSplit(),back=nlBack(lib),any=now.length+lib.length;if($('p-library').hidden)lnOrd=null;
  // Cards stay in the order they had when Titles was opened. What came to Now since goes first.
  if(lnOrd){const at=e=>lnOrd.indexOf(e[0].t);now.sort((a,b)=>at(a)-at(b)||b[2]-a[2])}else lnOrd=now.map(e=>e[0].t);
  const kinds=['all',...Object.keys(KN).filter(k=>lib.some(([x])=>nlKind(x)===k))];if(!kinds.includes(nlCat))nlCat='all';
  const card=lb=>([x,i])=>{const u=uOf(x),B=gkTb(x),at=B&&gkAt(B);return `<div class="lni" data-li="${i}"${lb?' data-nl':''}${lb&&nlCat!=='all'&&nlKind(x)!==nlCat?' data-nx':''}>${coverHTML(x.t,x.c,x.lv)}<div class="lnb"><div class="lnh"><b>${esc(tagless(x.t))}</b><button class="x" data-m="${i}" aria-label="More options for ${esc(x.t)}">⋯</button></div>
    <div class="mute small">${B?`Textbook${at?` · <span class="lvat">${esc(at)}</span>`:''}${lnMin(x)?` · ${hm(lnMin(x))} logged`:''}`:esc(tyl(x.y))}${B?'':u==='none'?(lnMin(x)?` · ${hm(lnMin(x))} logged`:lb?'':' · log time to it on the Today tab'):`${x.v?` · ${x.r} of ${x.v} ${W[u]}`:x.r?` · ${x.r} ${x.r===1?W1[u]:W[u]} so far`:''}${lnMin(x)?` · ${hm(lnMin(x))} logged`:''}`}</div>${u!=='none'&&x.v?`<div class="lbar"><i style="width:${Math.min(100,x.r/x.v*100)}%"></i></div>`:'<div style="height:12px"></div>'}
    <div class="lstep">${stmPlayB(x)}${lb?`<button class="lplus nlgo" data-go="${i}" aria-label="Move ${esc(x.t)} to Now">${x.min||x.r?'Pick back up':'Start'}</button>`:u==='pages'&&x.v&&x.r>=x.v?`<button class="lplus" data-d="${i}" aria-label="Mark ${esc(x.t)} finished">Mark finished</button>`:B||u==='none'||u==='pages'?'':`<button class="lplus" data-a="1" data-i="${i}" aria-label="One more ${W1[u]} of ${esc(x.t)}">+1 ${W1[u]}</button>`}</div></div></div>`},add='<button type="button" class="prim" data-libadd>+ Add a title</button></div>';
  return(back.length?`<div class="nlback small"><span>${back.length===1?`<span lang="ja">${esc(tagless(back[0][0].t))}</span> moved back to My library. It hasn't been opened in ${NL_DAYS} days.`:`${back.length} titles moved back to My library. They haven't been opened in ${NL_DAYS} days.`}</span><button type="button" data-nlu>Undo</button><button type="button" class="x" data-nlx aria-label="Close">×</button></div>`:'')
  +(kinds.length>2?`<div class="lchips nlcats">${kinds.map(k=>`<button type="button" data-nk="${k}" aria-pressed="${k===nlCat}">${k==='all'?'All':KN[k]}</button>`).join('')}</div>`:'')
  +now.map(card(0)).join('')+lib.map(card(1)).join('')
  +(libMode==='lib'?lib.length?'':any?'<div class="pempty nle"><b>Nothing in My library</b><span>Titles you save for later and books you upload go here.</span></div>':'<div class="pempty lempty"><b>Nothing in My library</b><span>Titles you save for later and books you upload go here.</span>'+add
   :now.length?'':lib.length?'<div class="pempty nle"><b>Nothing opened lately</b><span>Start something from My library and it shows up here.</span><button type="button" data-nll>Open My library</button></div>':'<div class="pempty lempty"><b>What are you reading or watching?</b><span>Add a show, book, manga or game to track it here.</span>'+add)}
// Titles in Reading now that have a book or manga saved in this browser get a Read button that opens it in the reader.
// Anything else saved in this browser is listed under them with its own Read button.
// Titles compared loosely: case, spaces and marks ignored, and Volume 4, Vol. 4 and v04 all read the same.
const lnowKey=t=>tagless(t).toLowerCase().replace(/\.(cbz|zip|epub)$/,'').replace(/(?:volume|vol\.?|第|v|#)?\s*0*(\d+)\s*巻?/g,'v$1').replace(/[^0-9a-z\u3040-\u30ff\u3400-\u9fff]/g,'');
// One title, one file. A link set when the file was added (e.t on a Drive volume, m.link on a file on this device) wins,
// then names are matched loosely (one volume only matches its own file: ベルセルク 04 isn't ベルセルク 41).
// all: files on this device as {m,k}; dl: the Drive list. Returns {k,m} for a file here, {k:'d',e} for a Drive volume, or null.
function lnFile(x,all,dl){const ns=ttNames(x).map(t=>[lnowKey(t),isVolT(t)]),near=s=>{const k=lnowKey(s||'');return k.length>2&&ns.some(([kt,vt])=>kt.length>2&&(k===kt||!vt&&(k.includes(kt)||kt.includes(k))))};
  let h=all.find(({m})=>m.link===x.t);if(h)return h;
  const le=dl.find(e=>e.t===x.t);if(le){h=all.find(({m})=>m.drv===le.i);return h||{k:'d',e:le}}
  h=all.find(({m})=>!m.link&&!(m.drv&&dl.some(e=>e.i===m.drv&&e.t))&&near(m.title||m.name));if(h)return h;
  const e=dl.find(e=>!e.t&&!e.g&&near(e.n));return e?{k:'d',e}:null}
// Files with the same name share one title. f: the one lnFile found. The rest are the others tied to the title, here or in Drive.
const lnSame=(t,n)=>lnowKey(t)===lnowKey(n)||t===String(n).slice(0,120);
function lnTwins(x,f,all,dl){const l=all.filter(o=>o.m!==f.m&&!o.m.drv&&o.m.link===x.t&&ttSame(x,tagless(o.m.title||o.m.name||'')));
  const e=dl.filter(e=>e.t===x.t&&e!==f.e&&!(f.m&&f.m.drv===e.i)&&ttSame(x,tagless(e.n.replace(RD_EXT,'')))).map(e=>{const h=all.find(o=>o.m.drv===e.i&&!o.m.vol);return h||{k:'d',e}});return[f,...l,...e]}
const lnId=f=>f.e?'d:'+f.e.i:f.k+':'+f.m.id;
// Read on a title with more than one file asks which one. What tells them apart: the length, the size, the place and when it was last open.
function lnWhich(x,fs){const row=f=>{if(f.e)return[f.e.n,['In Google Drive',mb(f.e.z)]];const m=f.m,z=+(String(m.id).match(/\|(\d+)$/)||[])[1];
    return[m.name||m.title,[f.k==='b'?'Book':m.pages?m.pages+' pages':'Manga',mb(z),f.k==='b'?(m.total&&m.pos?Math.min(100,Math.floor(m.pos/m.total*100))+'% read':''):m.page?'on page '+(m.page+1):'',m.opened?'opened '+ago(m.opened):'']]};
  lsheet(`<h3>Which file?<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0"><span lang="ja">${esc(x.t)}</span> has ${fs.length} files with the same name.</p>
    <div class="lopt">${fs.map((f,j)=>{const [n,d]=row(f);return `<button type="button" data-wf="${j}">${esc(n)}<small>${esc(d.filter(Boolean).join(' · '))}</small></button>`}).join('')}</div>`,
    (e,close)=>{const b=e.target.closest('[data-wf]');if(!b)return;close();const i=st.bc.indexOf(x)<0?st.bc.findIndex(y=>y.t===x.t):st.bc.indexOf(x);rdOpen(lnId(fs[+b.dataset.wf]),$('lnow').querySelector(`.lni[data-li="${i}"] [data-rd]`))})}
// The volume and page a manga series is at: the newest place saved in the reader for one of its files, on any device (places sync, st.pos).
// Its files are the ones tied to it (a Drive file, a ZIP's volumes by name, a file on this device) or named like it. mn: the manga on this device.
// Null when that volume is already counted as finished, or the file has no volume number.
function lnVol(x,mn){if(gkTb(x)||KIND(x.y)!=='manga'||uOf(x)!=='vols'||isVolT(x.t))return null;const n60=s=>String(s||'').slice(0,60),c=qsPos(x).map(P=>({P,m:{title:P.n}}));
  const at=(P,m)=>{if(P&&P.k!=='b')c.push({P,m})},pos=st.pos||{},all=Object.values(pos);
  drvList().filter(e=>e.t===x.t).forEach(e=>{if(e.f)at(pos[e.f],{title:e.n});if(Array.isArray(e.vt))e.vt.forEach((n,i)=>all.filter(P=>P&&P.n===n60(n)).forEach(P=>at(P,{title:n,drv:e.i,vol:i+1})))});
  mn.filter(m=>m.link===x.t&&m.fp).forEach(m=>at(pos[m.fp],m));
  // The same place can be found twice, by name and in its ZIP. The ZIP's volume number wins.
  c.sort((a,b)=>(+b.P.t||0)-(+a.P.t||0)||(b.m.vol?1:0)-(a.m.vol?1:0));const h=c[0];if(!h)return null;
  const n=fnNum(h.m);return n==null||fnHad(x,h.m,'ser')?null:{n,p:(+h.P.p||0)+1}}
async function lnowRead(){const my=++lnSeq;let bk=[],mn=[];try{bk=await rMetaAll()}catch(e){}try{mn=await mMetaAll()}catch(e){}try{await cvReady()}catch(e){}
  const all=bk.map(m=>({m,k:'b'})).concat(mn.map(m=>({m,k:'m'}))).sort((p,q)=>(q.m.opened||0)-(p.m.opened||0));
  rnFiles(all);{const l=rmSweep(all);if(l.length<all.length)all.splice(0,all.length,...l)}
  // Another draw began meanwhile, and it reads the files again itself.
  if(my!==lnSeq)return;
  lnGot={all,mn};if(lnShow(true)){refresh();return}
  // Kept for the next draw: the files that are on a card, and of the rest only what tells where a series is.
  const on=new Set();$('lnow').querySelectorAll('[data-rd]').forEach(b=>(b._f||[]).forEach(f=>f.m&&on.add(f.m)));lnGot={all:all.filter(f=>on.has(f.m)),mn:mn.map(m=>({id:m.id,name:m.name,title:m.title,link:m.link,fp:m.fp,vol:m.vol,drv:m.drv}))};
  try{qsDraw()}catch(e){}
  try{sdKick()}catch(e){}
  if(!$('p-library').hidden)fwReach().catch(()=>{});
  if(!nowCovRun)setTimeout(nowCovers,2000)}
// What the files add to the cards in N. all: the files as {m,k}, mn: the manga. True when a title's page moved on (only with wr), so it's all drawn again.
function lnDeco(N,all,mn,wr){let redo=false;const cards=N.querySelectorAll('.lni[data-li]');cards.forEach(el=>{const x=st.bc[+el.dataset.li];if(!x)return;
    // One volume only matches its own file (ベルセルク 04 isn't ベルセルク 41).
    const dl0=(typeof drvList==='function'?drvList():[]),hit=lnFile(x,all,dl0);if(!hit||!hit.m)return;
    const b=document.createElement('button');b.type='button';b.className='prim lread';b.dataset.rd=hit.k+':'+hit.m.id;b.textContent='Read';b.title='Open '+(hit.m.title||hit.m.name)+' in the reader';{const fs=lnTwins(x,hit,all,dl0);if(fs.length>1)b._fs=[x,fs];b._f=fs}
    const s=el.querySelector('.lstep');if(s)s.prepend(b);
    // No cover saved for the title: use the file's own cover (its first page, or the EPUB's cover). A title that names one volume
    // also swaps series art for it, since that shows volume 1. It's saved to the title (a small picture, about 15 KB),
    // so the title shows it on every device, and on the shelf once it's finished. A cover picked by hand from elsewhere stays.
    {const cv=el.querySelector('.lcv'),fc=hit.m.cov;if(fc&&/^data:image\//.test(fc)&&fc.length<45000&&cv&&(!x.c||isVolT(x.t)&&serArt(x.c))){if(wr){x.c=fc;save()}cv.outerHTML=coverHTML(x.t,fc,x.lv)}}
    // How many of its words the student knows, under the title.
    // The counter is still at 0 but the reader knows how far they are: show that instead of "0 pages so far".
    // A manga volume counted in pages takes its page from the reader (its bar moves, and Mark finished shows on the last page).
    {const m=hit.m,p=(m.page||0)+1;if(wr&&hit.k==='m'&&uOf(x)==='pages'&&m.pages&&(m.page||m.sec)&&(p>(x.r||0)||!x.v)){if(!x.v)x.v=m.pages;x.r=Math.min(x.v,Math.max(x.r||0,p));redo=true}}
    {const mt=el.querySelector('.lnb > .mute.small'),u=uOf(x),m=hit.m;if(mt&&!x.r&&u!=='none'&&!gkTb(x)){const pr=hit.k==='b'?(m.total?Math.min(100,Math.floor((m.pos||0)/m.total*100))+'% read in the reader':''):(m.pages?`Page ${(m.page||0)+1} of ${m.pages} in the reader`:'');
      if(pr&&(m.pos||m.page))mt.textContent=`${tyl(x.y)} · ${pr}${lnMin(x)?` · ${hm(lnMin(x))} logged`:''}`}}
    const cv=cvFor(hit.k,hit.m),mt=el.querySelector('.lnb > .mute.small');if(cv&&mt&&!el.querySelector('.cvp'))mt.insertAdjacentHTML('afterend',`<div>${cv}</div>`)});
  // Titles with no file on this device can still match a volume in the Drive list; Read downloads it first.
  const dl=(typeof drvList==='function'?drvList():[]);cards.forEach(el=>{if(el.querySelector('[data-rd]'))return;const x=st.bc[+el.dataset.li];if(!x)return;
    const f=lnFile(x,[],dl),e=f&&f.e;if(!e)return;
    const b=document.createElement('button');b.type='button';b.className='prim lread';b.dataset.rd='d:'+e.i;b.textContent='Read';b.title='Open '+e.n;{const fs=lnTwins(x,f,[],dl);if(fs.length>1)b._fs=[x,fs]}const s=el.querySelector('.lstep');if(s)s.prepend(b)});
  // A manga series says which volume and page they're on, after its count of finished volumes.
  cards.forEach(el=>{const x=st.bc[+el.dataset.li],mt=el.querySelector('.lnb > .mute.small');if(!x||!mt||el.querySelector('.lvat'))return;let v=null;try{v=lnVol(x,mn)}catch(e){}if(!v)return;
    mt.innerHTML=`${esc(tyl(x.y))}${lnAt(x)?` · ${lnAt(x)}${x.v?'':' so far'}`:''} · <span class="lvat" style="white-space:nowrap">on volume ${+v.n}, page ${+v.p}</span>${lnMin(x)?` · ${hm(lnMin(x))} logged`:''}`});
  // Still no Read button, but read in Tsumiage on another device (the same check as its cover on Today): say so quietly, with Add file.
  // A title with no file anywhere, like a paper copy, gets nothing, since a file was never part of it.
  cards.forEach(el=>{if(el.querySelector('[data-rd],[data-af]'))return;const i=+el.dataset.li,x=st.bc[i];if(!x)return;let miss=false;try{miss=qsElsewhere(x)}catch(e){}if(!miss)return;
    const s=el.querySelector('.lstep');if(!s)return;s.insertAdjacentHTML('afterbegin',`<button type="button" class="laf" data-af="${i}" aria-label="Add the file for ${esc(x.t)}">Add file</button><span class="small mute">Not on this device</span>`)});return redo}
// Books, manga and games in Titles with no cover and no file on this device: look one up once per session. A title that names one volume only
// takes that volume's cover (Google Books, shown through Amazon), never series art; if none is found it keeps its colored box
// until its file is opened on a device.
// Games from Steam come first, a few at a time, since their picture needs no search. Each cover is saved and shown within a few seconds, so closing the app keeps what was found.
// A sync can put other title objects in st.bc meanwhile, so the title is found again by its name. A search that failed or took too long is tried again after NOWAGAIN.
let nowCovRun=false;const nowTried=new Map(),NOWAGAIN=5*6e4,NOWMAX=25e3;
async function nowCovers(){if(nowCovRun||$('p-library').hidden||!navigator.onLine)return;const todo=st.bc.filter(x=>!x.st&&!x.c&&!(nowTried.get(x.t)>Date.now())&&['manga','book','game'].includes(KIND(x.y))).map(x=>({t:x.t,y:x.y,s:x.s,g:KIND(x.y)==='game'}));if(!todo.length)return;
  nowCovRun=true;let any=false,at=Date.now();const show=end=>{if(any&&(end||Date.now()-at>3e3)){any=false;at=Date.now();save();refresh()}},
    one=async x=>{const c=await Promise.race([coverFor([null,x.y,x.t,x.s?{s:x.s}:{}],{vol:!x.g&&isVolT(x.t)}).catch(()=>undefined),new Promise(k=>setTimeout(k,NOWMAX))]);nowTried.set(x.t,c===undefined||!c&&x.g&&stmApp(x.t)?Date.now()+NOWAGAIN:Infinity);
      const y=c&&st.bc.find(b=>b.t===x.t&&b.y===x.y);if(y&&!y.c){y.c=c;any=true}show()};
  try{const sg=todo.filter(x=>x.g&&stmApp(x.t)),q=sg.slice();if(sg.length){await stmArtGet(sg.map(x=>x.t));await Promise.all([0,1,2,3].map(async()=>{for(let x;x=q.shift();)await one(x)}));show(true)}
    for(const x of todo.filter(x=>!sg.includes(x)).sort((a,b)=>b.g-a.g))await one(x)}finally{nowCovRun=false;show(true)}}
// Moves title i from Reading now to the shelf. Returns its shelf entry.
// A series whose volumes have cards of their own (fnShelf in finvol.js) gets no card, so nothing counts twice: its time goes on its last volume's card.
function libMove(i,d){const x=st.bc.splice(i,1)[0],m={},vs=fnShelf(x);
  if(vs.length){const fe=vs[vs.length-1];if(x.min)(fe[3]=fe[3]||{}).min=(meta(fe).min||0)+x.min;return fe}
  if(x.c)m.c=x.c;if(x.min)m.min=x.min;if(x.lv)m.lv=x.lv;if(x.s)m.s=x.s;if(uOf(x)==='pages')m.p=x.v;
  const fe=[d||key(today()),x.y,x.t,...(Object.keys(m).length?[m]:[])];st.finished.push(fe);st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return fe}
function libFinish(i,d,pre){const snap=pre||libSnap(),x=st.bc[i],vn=fnShelf(x).length,fe=libMove(i,d);refresh();if(vn)undoBar(`Finished ${x.t}. ${vn===1?'The volume':`The ${vn} volumes`} you finished ${vn===1?'is':'are'} under Finished.`,snap);else undoBar(d?`Finished ${x.t}. It's under Finished now.`:`Finished ${x.t} today. It's under Finished now.`,snap,['Change date',()=>{const i=st.finished.indexOf(fe);if(i>=0)tileSheet([i])}]);setTimeout(()=>confetti(center(),140,1.6),30)}
$('lnow').onclick=e=>{let b=e.target.closest('button');
  // A tap on the card itself (cover, title or the line under it) does what its Read or Add file button does.
  if(!b&&!e.target.closest('input,select,textarea,a,details')){const c=e.target.closest('.lni[data-li]');if(c)b=c.querySelector('[data-rd],[data-af]')}
  if(!b)return;
  if(b.dataset.rd){if(b._fs)lnWhich(...b._fs);else rdOpen(b.dataset.rd,b);return}
  if(b.dataset.af){const x=st.bc[+b.dataset.af];if(x)qsMiss(x);return}
  if(b.dataset.pl){const c=b.closest('.lni'),x=c&&st.bc[+c.dataset.li];if(x)stmPlay(x.t);return}
  if(b.dataset.go){const x=st.bc[+b.dataset.go],t=x&&x.t,was=(st.opn||{})[t];if(!x)return;nlSet(t);refresh();undoBar(`${t} is under Now.`,()=>{const O=Object.assign({},st.opn);if(was)O[t]=was;else delete O[t];st.opn=O});return}
  if(b.dataset.nk){nlCat=b.dataset.nk;return lnShow()}
  if('nll' in b.dataset){nlGo('lib');return}
  if('nlu' in b.dataset||'nlx' in b.dataset){if('nlu' in b.dataset)nlBack(nlSplit().lib).forEach(e=>nlSet(e[0].t));nlSet('');refresh();return}
  if(b.dataset.a){const i=+b.dataset.i,x=st.bc[i],rc=b.getBoundingClientRect(),pre=libSnap(),before=x.r;x.r=Math.max(0,x.v?Math.min(x.v,x.r+ +b.dataset.a):x.r+ +b.dataset.a);const step=x.r-before,rt=rtOf(x);if(step>0)nlSet(x.t);
    if(step&&rt){if(step>0)ssLog(1,step*rt,{t:x.t,src:'Episode button',link:x.t});else{addToday(1,step*rt);ssTrim(key(today()),1,-step*rt);x.min=Math.max(0,(x.min||0)+step*rt)}}
    if(x.v&&x.r>=x.v)return libFinish(i,null,pre);if(step>0){floatAt(rc,rt?'+'+hm(rt):'+1','#7c9cff');confetti(rc,12,.8)}}
  else if(b.dataset.d)return libFinish(+b.dataset.d);
  else if(b.dataset.m)return libMore(+b.dataset.m);
  refresh()};
$('lnow').onchange=e=>{const t=e.target.closest('[data-pg]');if(!t)return;const i=+t.dataset.pg,x=st.bc[i],v=parseInt(t.value,10);if(!(v>=0))return refresh();const before=x.r,pre=libSnap();x.r=x.v?Math.min(x.v,v):v;if(x.v&&x.r>=x.v)return libFinish(i,null,pre);if(x.r>before)floatAt(t.getBoundingClientRect(),'+'+(x.r-before)+' pages','#7c9cff');refresh()};
// Undo for finishing, removing or stopping: a bar at the bottom for 10 seconds that puts the library back how it was.
// snap is that library (libSnap), or a function that takes back just what was done.
function libSnap(){return JSON.stringify({bc:st.bc,fin:st.finished})}
function undoBar(msg,snap,extra){let el=$('undoBar');if(!el){el=document.createElement('div');el.id='undoBar';el.className='undobar';el.setAttribute('role','status');document.body.append(el)}
  el.innerHTML=`<span></span>${extra?`<button type="button" data-x>${esc(extra[0])}</button>`:''}<button type="button" data-u>Undo</button>`;noteX(el,()=>{el.hidden=true;clearTimeout(el._t)});if(extra)el.querySelector('[data-x]').onclick=()=>{el.hidden=true;extra[1]()};el.querySelector('span').textContent=msg;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},10000);
  el.querySelector('[data-u]').onclick=()=>{if(typeof snap==='function'){el.hidden=true;snap();return refresh()}const o=JSON.parse(snap);st.bc=o.bc;st.finished=o.fin;el.hidden=true;banner('');refresh()}}
// ---------- Changing a title ----------
// A title's name is what its time, sessions, reading speed, files, Show on Today, Steam game and counted volumes are kept under, so a new name goes
// to all of them. st.ren keeps {old name: [new name, when]}. It syncs, and every sync brings what still has the old name over first (rnMerge), so a
// device that logged time to the old name meanwhile loses nothing. Files saved on another device follow when its Titles tab is drawn (rnFiles).
// Not changed: cards on the shelf, and the source on cards already mined.
const rnHas=(R,t)=>!!R&&Object.prototype.hasOwnProperty.call(R,t);
function rnTo(R,t){const seen=new Set();while(rnHas(R,t)&&!seen.has(t)){seen.add(t);t=R[t][0]}return t}
// Every name a title has had, so a file, show or video that is still named the old way is known. A bare number (001) says nothing, so it's left out.
function ttNames(x){const R=st.ren,l=[x.t];if(R)for(const k in R)if(k!==x.t&&!noName(k)&&rnTo(R,k)===x.t)l.push(k);return l}
const ttSame=(x,n)=>ttNames(x).some(t=>lnSame(t,n));
const rnFile=(a,n)=>noName(n)||lnSame(a,tagless(String(n).replace(RD_EXT,'')));
// What's kept under a title's name, in one object. rnDo changes the names in it.
const RNK=['tl','rs','ss','drv','tdy','opn','rsHide','steam','stp'];
function rnDo(S,R,fin){const n=t=>rnTo(R,t),A=x=>Array.isArray(x)?x:[];
  for(const x of [...S.bc]){const t=n(x.t);if(t===x.t)continue;const y=S.bc.find(b=>b!==x&&b.t===t&&KIND(b.y)===KIND(x.y));if(!y){x.t=t;continue}
    if(x.min)y.min=(y.min||0)+x.min;if(uOf(y)===uOf(x)){y.r=Math.max(y.r||0,x.r||0);if(!y.v&&x.v)y.v=x.v}if(!y.c&&x.c)y.c=x.c;if(!x.st)delete y.st;S.bc.splice(S.bc.indexOf(x),1)}
  if(fin)S.fin.forEach(f=>{if(fin(f))f[2]=n(f[2])});
  A(S.ss).forEach(s=>{const t=n(s[9]);if(t!==s[9]){if(s[5]===s[9])s[5]=t;s[9]=t}});A(S.tl).forEach(e=>{e[1]=n(e[1])});A(S.rs).forEach(r=>{r[2]=n(r[2])});
  // A ZIP of several volumes keeps its file name, and so does a textbook's before its first Read, which is what Read in Grammar looks for (gkRead).
  A(S.drv).forEach(e=>{if(!e.t)return;const t=n(e.t);if(t===e.t)return;if(!e.vt&&!Object.values(GKB).some(B=>String(e.n).normalize('NFC').startsWith(B.n))&&rnFile(e.t,e.n))e.n=t.slice(0,115)+(e.n.match(RD_EXT)||[''])[0];e.t=t});
  for(const f of ['tdy','opn'])if(devIsObj(S[f])){const o={};for(const k in S[f])o[n(k)]=nlLater(S[f][k],o[n(k)]);S[f]=o}if(Array.isArray(S.rsHide))S.rsHide=[...new Set(S.rsHide.map(n))];
  for(const g of [devIsObj(S.steam)&&S.steam.g,S.stp])for(const k in devIsObj(g)?g:{})if(g[k]&&g[k].t)g[k].t=n(g[k].t);
  // Finished volumes of a series (finvol.js) are kept under a key made from its name.
  if(devIsObj(S.vfin)){const ps=Object.keys(R).map(a=>[fnSer(a),fnSer(n(a))]),o={};for(const [k,v] of Object.entries(S.vfin)){const p=ps.find(p=>k.startsWith(p[0])),r=fnRec(v);if(r[2])r[2]=n(r[2]);o[p?p[1]+k.slice(p[0].length):k]=r.join('\t')}S.vfin=o}
  return S}
const rnPack=()=>{const S={bc:st.bc,fin:st.finished,vfin:fnAll()};RNK.forEach(k=>{S[k]=st[k]});return S};
function rnSet(S){st.bc=S.bc;st.finished=S.fin;RNK.forEach(k=>{if(S[k]===undefined)delete st[k];else st[k]=S[k]});if(JSON.stringify(S.vfin)!==JSON.stringify(fnAll()))devSet('vfin',S.vfin)}
// This device's log, and what is open or remembered here: the timer, a reader or player that counts time toward the title, and Game text's pick.
function rnHere(R,fin){rnSet(rnDo(rnPack(),R,fin));const n=t=>rnTo(R,t);if(st.timer&&st.timer.t)st.timer.t=n(st.timer.t);
  for(const o of [mg,rd])if(o&&o.meta.link)o.meta.link=n(o.meta.link);for(const o of [gm,sc,yt,pod])if(o&&o.lg&&o.lg.link)o.lg.link=n(o.lg.link);
  const g=gmPref().link;if(g&&n(g)!==g)gmSave({link:n(g)})}
// Before a merge: this device, the sheet (R) and what both had (B) all get the new names, so each title is matched with itself.
// Renamed on two devices, the later name stays and the earlier one leads to it. Returns the copies to merge.
function rnMerge(L,B,R){const P=X=>{try{return JSON.parse(X.prof.ren||'null')||{}}catch(e){return{}}},l=P(L),b=P(B),r=R.prof.ren===undefined?b:P(R),lost=[];
  const M=merge3(l,b,r,(x,y)=>{if(!x||!y)return x||y;const [w,z]=x[1]>=y[1]?[x,y]:[y,x];if(w[0]!==z[0])lost.push([z[0],w]);return w});
  lost.forEach(([k,w])=>{if(!rnHas(M,k)&&k!==w[0])M[k]=w});if(!Object.keys(M).length){if(st.ren)delete st.ren;return null}
  const lb=JSON.parse(B.lib),fin=f=>lb.bc.some(x=>x.t===f[2]&&x.y===f[1])&&!lb.fin.some(z=>z[2]===f[2]&&z[1]===f[1]);
  const copy=(X,arr)=>{const J=s=>JSON.parse(JSON.stringify(s)),p=Object.assign({},X.prof),V=k=>{try{return JSON.parse(p[k])}catch(e){return undefined}},lib=arr?{bc:J(X.bc||[]),fin:J(X.fin||[])}:JSON.parse(X.lib),a=x=>x==null?x:arr?J(x):JSON.parse(x);
    const S={bc:lib.bc,fin:lib.fin,rs:a(X.rs),ss:a(X.ss),vfin:V('dev:vfin')},ks=['tl','drv','tdy','opn','rsHide','steam','stp'].filter(k=>p[k]!==undefined);ks.forEach(k=>{S[k]=V(k)});rnDo(S,M,fin);
    ks.forEach(k=>{p[k]=JSON.stringify(S[k]===undefined?null:S[k])});if(devIsObj(S.vfin))p['dev:vfin']=JSON.stringify(S.vfin);p.ren=JSON.stringify(M);
    const o=Object.assign({},X,{prof:p,rs:arr?S.rs:JSON.stringify(rsNorm(S.rs)),ss:arr||S.ss==null?S.ss:JSON.stringify(ssNorm(S.ss))});if(arr){o.bc=S.bc;o.fin=S.fin}else o.lib=JSON.stringify({bc:S.bc,fin:S.fin});return o};
  rnHere(M,fin);st.ren=M;return{L:proj(st),B:copy(B),R:copy(R,true)}}
// Files saved here whose title got a new name on another device. all: every file here, as {m,k}.
function rnFiles(all){const R=st.ren;if(!R)return;for(const {m,k} of all){if(!m.link||!rnHas(R,m.link)||st.bc.some(b=>b.t===m.link))continue;rnMeta(m,m.link,rnTo(R,m.link));(k==='b'?rMetaPut(m):mMetaPut(m)).catch(()=>{})}}
// A file that was named like its title takes the new name too, and so does its reading place. A file set to Reading only stays apart from the title.
function rnMeta(m,a,t){const f=rnFile(a,m.title||m.name||'')&&(isVolT(t)||!isVolT(m.title||''));if(!m.nolink)m.link=t;if(f&&(m.fp||noName(m.title))){m.title=t;const P=(st.pos||{})[m.fp];if(P&&rnFile(a,P.n)){P.n=t.slice(0,60);P.t=(+P.t||0)+1}}}
async function ttName(x,t){const a=x.t,kd=KIND(x.y),J=JSON.stringify,all=/^(manga|book)$/.test(kd)?[...(await rMetaAll().catch(()=>[])).map(m=>({m,k:'b'})),...(await mMetaAll().catch(()=>[])).map(m=>({m,k:'m'}))]:[];
  if(!st.bc.includes(x)&&!(x=st.bc.find(b=>b.t===a)))return;const dl=drvList(),f=all.length||dl.length?lnFile(x,all,dl):null,own=f&&/^(manga|book)$/.test(kd)?lnTwins(x,f,all,dl):[],y=st.bc.find(b=>b!==x&&b.t===t),fs=all.filter(o=>o.m.link===a||own.some(q=>q.m===o.m));
  // A file matched by its name only is tied to the title now, since the names stop matching.
  own.forEach(o=>{const e=o.e||o.m&&o.m.drv&&dl.find(e=>e.i===o.m.drv);if(e&&!e.t)e.t=a});
  const metas=fs.map(({m,k})=>({m,k,was:[m.link,m.title,((st.pos||{})[m.fp]||{}).n]})),was=J(rnPack()),old=J(st.ren||{});
  const R=Object.assign({},st.ren);delete R[t];R[a]=[t,Date.now()];Object.keys(R).sort((p,q)=>R[q][1]-R[p][1]).slice(150).forEach(k=>delete R[k]);
  rnHere({[a]:R[a]});metas.forEach(({m})=>rnMeta(m,a,t));st.ren=R;const put=()=>Promise.all(metas.map(({m,k})=>(k==='b'?rMetaPut(m):mMetaPut(m)).catch(()=>{}))),now=J(rnPack());
  await put();refresh();if(y)return banner(`${a} is now part of ${t}.`);
  // Undo puts back exactly what was there. With something changed since, like a sync, the names go back the same way they came.
  undoBar(`${a} is now ${t}.`,()=>{const seen=(()=>{try{return rnHas(JSON.parse(baseProj().prof.ren||'null')||{},a)}catch(e){return false}})();
    if(J(rnPack())===now){rnSet(JSON.parse(was));const n=o=>o===t?a:o;if(st.timer&&st.timer.t)st.timer.t=n(st.timer.t);for(const o of [gm,sc,yt,pod])if(o&&o.lg)o.lg.link=n(o.lg.link);const g=gmPref().link;if(g===t)gmSave({link:a})}else rnHere({[t]:[a,Date.now()]});
    st.ren=JSON.parse(old);if(seen)st.ren[t]=[a,Date.now()];if(!Object.keys(st.ren).length)delete st.ren;
    metas.forEach(({m,was:[l,ti,n]})=>{if(l===undefined)delete m.link;else m.link=l;m.title=ti;const P=(st.pos||{})[m.fp];if(P&&n!==undefined&&P.n!==n){P.n=n;P.t=(+P.t||0)+1}});put().then(refresh)})}
// The Change the title sheet. Two cards can't share a name, since time is kept by it: the same kind can be put together, another kind can't.
async function ttEdit(x){const kd=KIND(x.y),k=kd==='book'?'b':kd==='manga'?'m':'',a=x.t,r=await ttAsk(k,[a],nmNum(a)>1?nmNum(a):0,'card',t=>{const y=t!==a&&st.bc.find(b=>b!==x&&b.t===t);if(!y)return'';
    if(KIND(y.y)!==kd)return`You already have a title with this name (${tyl(y.y)}). Add a word to tell them apart.`;return confirm(`${t} is already in Titles. Put the two together?\n\nTheir time adds up. This can't be undone.`)?'':' '});
  if(!r)return;const t=(r.t+(r.v?' '+r.v:'')).slice(0,120);if(t!==a)return ttName(x,t)}
// Edit sheet: changes save as you make them. Switching what you track by clears the numbers, since 241 pages isn't 241 volumes.
// A manga volume read in the app has no boxes to fill in: the reader keeps its page and how many there are. An EPUB keeps them, since it has no pages to go by.
function libMore(i){let x=st.bc[i];const fb=$('lnow').querySelector(`.lni[data-li="${i}"] [data-rd]`),fid=fb&&fb.dataset.rd,own=!!fid&&x.y==='Manga'&&uOf(x)==='pages',
    // fs: its files on this device. sent: its file is only in Drive, and the app put it there.
    fs=(fb&&fb._f)||[],sent=!fs.length&&drvList().some(e=>'d:'+e.i===fid&&e.o);
  // A sync can swap in the sheet's copy of the title while this is open. Find it again by name, so Remove, Finished and edits act on the
  // title shown here and never on another one. Null when it's gone (removed on another device).
  const cur=()=>{if(!st.bc.includes(x)){const y=st.bc.find(b=>b.t===x.t);if(!y)return null;x=y}return x};
  const sh=lsheet(`<h3>${esc(x.t)}<button class="x" data-close aria-label="Close">×</button></h3>
   <div class="lform2"${own?' hidden':''}><label id="erl">done<input id="er" inputmode="numeric"></label><label id="evl">Out of<input id="ev" inputmode="numeric"></label><label id="ertl" style="grid-column:1/-1">Minutes per episode<input id="ert" inputmode="numeric"><small class="mute" style="display:block;font-weight:400">Tapping + also adds this much listening time to today. Use 0 to turn that off.</small></label>
   <label>Track progress by<select id="eu"></select></label><label>Type<select id="ey">${tyOpts()}</select></label></div>
   <p class="mute small" id="esv" style="margin:6px 0 0;min-height:1.2em"${own?' hidden':''}></p>
   <div class="lopt"><button data-o="name">Change the title<small>Its time${fid?', your place and the file stay':' stays'} with it</small></button><button data-o="cover">${x.c?'Change the cover':'Find a cover'}<small>Search, or paste a link, image address or ISBN</small></button><button data-o="done">I finished it<small>Moves it to Finished</small></button>${qcOpt(x)}${rsHas(x.t)?rsOpt(x.t):''}${sdOpt(fs)}${nlSplit().now.some(e=>e[0]===x)?'<button data-o="lib">Move to My library<small>Keeps how far you got. Pick it back up anytime.</small></button>':''}<button data-o="rm" class="lred">Remove<small>${fs.some(f=>f.m)?'From this device, or everywhere':!fid?'Deletes it completely, like you never added it':sent?'Takes it off all your devices':'Takes it off your list. The file in your Google Drive stays.'}</small></button></div>`,
  (e,close)=>{const b=e.target.closest('[data-o]');if(!b)return;const o=b.dataset.o;close();
    if(!cur()){refresh();banner(`${x.t} isn't on your list anymore.`);return}
    if(o==='cover')return coverPick([[null,x.y,x.t,x.s?{s:x.s}:{}]],c=>{if(cur()){x.c=c;clCovPicked(x.t,c)}});
    if(o==='done')return libFinish(st.bc.indexOf(x));
    if(o==='rs')return rsToggle(x.t);
    if(o==='tdy')return qcToggle(x);
    if(o==='sd')return void sdGo(fs);if(o==='sdx')return void sdStop(fs.map(lnId));
    if(o==='name')return ttEdit(x);
    if(o==='rm')return void rmAsk(x,cur);
    if(o==='lib'){const t=x.t,was=(st.opn||{})[t],pin=(st.tdy||{})[t];nlSet(t,-Date.now());if(pin){st.tdy=Object.assign({},st.tdy);delete st.tdy[t]}refresh();
      undoBar(`Moved ${t} to My library.`,()=>{const O=Object.assign({},st.opn);if(was)O[t]=was;else delete O[t];st.opn=O;if(pin)st.tdy=Object.assign({},st.tdy,{[t]:pin})})}},
  // Closed with a number typed and the box never left (back, Escape, some phones' ×): it saves too, before anything the tap goes on to do.
  ()=>{if(typed)typed.onchange()});
  if(sh.el.querySelector('.sdok'))sdGone(fs).then(y=>{const o=y&&sh.el.isConnected&&sh.el.querySelector('.sdok');if(o)o.outerHTML=sdOpt(fs)}).catch(()=>{});
  let typed=null;sh.el.addEventListener('input',e=>{typed=e.target.tagName==='INPUT'?e.target:null});sh.el.addEventListener('change',()=>{typed=null});
  const q=id=>sh.el.querySelector(id),open=()=>x.y==='YouTube'||x.y==='Podcast';
  const paint=()=>{const u=uOf(x),none=u==='none',opts=unitsFor(x.y,isOne(x));if(!opts.includes(u))opts.unshift(u);q('#eu').innerHTML=opts.map(k=>`<option value="${k}">${ULAB(k)}</option>`).join('');q('#eu').value=u;q('#ey').value=x.y;q('#erl').hidden=q('#evl').hidden=none;
    q('#erl').firstChild.textContent=(W[u][0].toUpperCase()+W[u].slice(1))+' done';q('#evl').firstChild.textContent='Out of'+(open()?' (optional)':'');q('#er').value=x.r;q('#ev').value=x.v||'';const eps=u==='eps'||u==='vids';q('#ertl').hidden=!eps;if(eps){q('#ertl').firstChild.textContent=u==='vids'?'Minutes per video':'Minutes per episode';q('#ert').value=rtOf(x)}};
  const saved=()=>{refresh();q('#esv').textContent='Saved.'};
  q('#eu').onchange=()=>{if(!cur())return;const nu=q('#eu').value;if(nu===uOf(x))return;if(nu===defU(x.y))delete x.u;else x.u=nu;x.r=0;x.v=0;paint();saved();if(nu!=='none')q('#ev').focus()};
  q('#ey').onchange=()=>{if(!cur())return;const old=uOf(x),one=isOne(x);x.y=q('#ey').value;const ok=unitsFor(x.y,one);if(!ok.includes(uOf(x))){const nu=ok[0];if(nu===defU(x.y))delete x.u;else x.u=nu}if(uOf(x)!==old){x.r=0;x.v=0}paint();saved()};
  q('#ev').onchange=()=>{if(!cur())return;const t=q('#ev').value.trim(),v=parseInt(t,10);if(v>0)x.v=v;else if(!t)x.v=0;else return paint();if(x.v&&x.r>x.v)x.r=x.v;paint();saved()};
  q('#ert').onchange=()=>{if(!cur())return;const v=parseInt(q('#ert').value,10);if(!(v>=0)||v>600)return paint();x.rt=v;paint();saved()};
  q('#er').onchange=()=>{if(!cur())return;const r=parseInt(q('#er').value,10);if(!(r>=0))return paint();const was=x.r;x.r=x.v?Math.min(x.v,r):r;if(x.r>was)nlSet(x.t);paint();saved()};
  paint()}
// ---------- shelf ----------
function libItems(){const out=[];st.finished.forEach((f,i)=>{const m=meta(f),k=finKind(f);if(libFilt!=='all'&&k!==libFilt)return;out.push({i,d:f[0],y:f[1],t:f[2],k,c:m.c,lv:m.lv,p:m.p,s:k==='manga'?serOf(f[2],m):finTb(f)?m.s||null:k==='web'&&f[1]==='YouTube'&&m.s?m.s:null,n:1})});
  if(!libGroup)return out;const g=new Map();out.forEach(x=>{const key=x.s?x.d.slice(0,4)+'|'+x.s:'i'+x.i;const e=g.get(key);if(!e){g.set(key,{...x,t:x.s||x.t,ids:[x.i],lvs:x.lv?[x.lv]:[]});return}
    e.n++;e.ids.push(x.i);if(x.lv)e.lvs.push(x.lv);if(x.d>e.d)e.d=x.d;if(!e.c&&x.c)e.c=x.c;e.p=(e.p||0)+(x.p||0)});
  return [...g.values()].map(e=>({...e,lv:e.lvs.length?Math.round(e.lvs.reduce((a,b)=>a+b,0)/e.lvs.length):0}))}
function drawShelf(){const items=libItems().sort((a,b)=>a.d<b.d?1:-1),by={};items.forEach(x=>{const y=/^\d{4}/.test(x.d)?x.d.slice(0,4):'';(by[y]=by[y]||[]).push(x)});
  const kinds=['all',...Object.keys(KN).filter(k=>st.finished.some(f=>finKind(f)===k))];if(!covRun&&!$('p-library').hidden&&st.finished.some(needsCover))setTimeout(findCovers,800);if(!afRun&&!$('p-library').hidden)setTimeout(animeRefile,3000);if(!$('p-library').hidden)setTimeout(checkCovers,1500);
  const h=`<div class="lchips">${kinds.map(k=>`<button data-f="${k}" aria-pressed="${libFilt===k}">${k==='all'?'All':KN[k]}</button>`).join('')}${st.finished.some(f=>(KIND(f[1])==='manga'||f[1]==='YouTube')&&(libFilt==='all'||finKind(f)===libFilt))?`<label><input type="checkbox" id="lgrp"${libGroup?' checked':''}>Group by series and channel</label>`:''}</div>`
   +`<p class="small mute lfind" id="lfindMsg">${covRun?'Finding covers…':''}</p>`
   +(Object.keys(by).sort().reverse().map(y=>`<div class="lyr"><b>${y||'Date unknown'}</b><span class="mute small">${by[y].reduce((p,x)=>p+x.n,0)} finished</span></div><div class="lgrid">${by[y].map(x=>`<button class="ltile" data-ids="${(x.ids||[x.i]).join(',')}" aria-label="${esc(x.t)}">${coverHTML(x.t,x.c,x.lv,x.n>1?`<span class="lstk">${x.n} ${x.k==='web'?'videos':'vols'}</span>`:'')}<span class="lcap">${esc(x.t)}</span></button>`).join('')}</div>`).join('')||'<p class="mute small">Nothing finished yet. When you finish something it shows up here.</p>');
  // The same shelf as before stays as it is, so its covers don't load again.
  if($('lv-shelf')._h!==h){$('lv-shelf')._h=h;$('lv-shelf').innerHTML=h}}
$('lv-shelf').onclick=e=>{const f=e.target.closest('[data-f]');if(f){libFilt=f.dataset.f;return drawShelf()}
  const t=e.target.closest('.ltile');if(t)tileSheet(t.dataset.ids.split(',').map(Number))};
$('lv-shelf').onchange=e=>{if(e.target.id==='lgrp'){libGroup=e.target.checked;libSave();drawShelf()}};
function tileSheet(ids){const fs=ids.map(i=>st.finished[i]).filter(Boolean);if(!fs.length)return;const one=fs.length===1,f=fs[0],m=meta(f),vw=f[1]==='YouTube'?'videos':finTb(f)?'readings':'volumes';
  // What Remove takes off the shelf. A sync can swap in the sheet's copies while this is open, so they're found again by date, type and name.
  const rx=()=>{const l=fs.map(z=>st.finished.find(f=>f===z)||st.finished.find(f=>finEq(z,f))).filter(Boolean);return l.length?{t:one?f[2]:`${fs.length} ${vw} of ${f[1]==='YouTube'?m.s||f[2]:serOf(f[2],m)}`,fs:l}:null};
  const sh=lsheet(`<h3>${esc(one?f[2]:f[1]==='YouTube'?m.s||f[2]:serOf(f[2],m))}<button class="x" data-close aria-label="Close">×</button></h3>
   <div class="lhead">${coverHTML(f[2],m.c,m.lv)}<div class="small mute">${esc(tylOf({t:f[2],y:f[1]}))}${LV&&m.lv?` · level ${m.lv}`:''}${m.p?` · ${m.p} pages`:''}${(()=>{const mn=fs.reduce((t,x)=>t+(meta(x).min||0),0)+[...new Set(fs.map(x=>x[2]))].reduce((t,n)=>t+stmPastMin(n),0);return mn?` · ${hm(mn)} logged`:''})()}<br>${one?(f[0]?'Finished '+esc(finLabel(f[0]).replace(/^Sometime/,'sometime')):'Finished, date unknown'):fs.length+' '+vw}</div></div>
   ${one?`${dpick('td',f[0])}<div class="lform2"><label>Type<select id="ty">${tyOpts(f[1])}</select></label></div><button id="tsv" style="width:100%;margin-top:10px">Save changes</button>`
     :`<ul class="lvols">${fs.map(x=>`<li>${esc(x[2])}<span class="mute small">${esc(finLabel(x[0]))}</span></li>`).join('')}</ul>`}
   <div class="lopt"><button data-o="cover">${m.c?'Change the cover':'Find a cover'}<small>Search, or paste a link, image address or ISBN</small></button>${one&&rsHas(f[2])?rsOpt(f[2]):''}<button data-o="rm" class="lred">Remove it<small>${one?'Deletes this finished title':'Deletes all '+fs.length+' '+vw}</small></button></div>`,
  (e,close)=>{const s=e.target.closest('.lsheet');
    if(e.target.id==='tsv'){f[0]=dpickVal(s.querySelector('#td'));f[1]=s.querySelector('#ty').value;st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);close();return refresh()}
    const b=e.target.closest('[data-o]');if(!b)return;
    if(b.dataset.o==='rs'){close();return rsToggle(f[2])}
    if(b.dataset.o==='rm'){close();const x=rx();return x?void rmAsk(x,rx):refresh()}
    if(b.dataset.o==='cover'){close();coverPick(fs)}});dpickInit(document);
  if(fs.some(f=>/^(manga|book)$/.test(KIND(f[1]))))rmFiles(rx()).then(g=>{const s=sh.el.querySelector('[data-o=rm] small');if(s)s.textContent=g.l.length?'From this device, or everywhere':'Takes '+(one?'it':'them')+' off all your devices'}).catch(()=>{})}
async function coverPick(fs,onSet){const f=fs[0],k=KIND(f[1]),q=String(f[2]).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'');const sh=lsheet(`<h3>Pick a cover<button class="x" data-close aria-label="Close">×</button></h3><input id="cq" value="${esc(q)}" aria-label="Search for a cover">
   <div class="lform2" style="grid-template-columns:1fr auto;margin-top:10px"><input id="cl" placeholder="Or paste an Amazon link, ISBN, or image address" aria-label="Amazon link, ISBN, or image address"><button id="clgo">Use it</button></div><p class="small" style="margin:8px 0 0"><a id="cgi" href="#" target="_blank" rel="noopener" style="color:var(--pur)">Search Google Images</a>${k==='game'?' · <a id="cbl" href="#" target="_blank" rel="noopener" style="color:var(--pur)">Search Backloggd</a>':''}</p><p id="clmsg" class="mute small" style="margin:4px 0 0">On Google Images, right-click the picture you want (or press and hold on a phone), choose Copy image address, and paste it above.</p>
   <div id="cr" class="lcovs"><p class="mute small">Searching…</p></div>`,
  (e,close)=>{const set=c=>{if(onSet)onSet(c);else fs.forEach(x=>{const m=meta(x);m.c=c;delete m.nc;x[3]=m});if(!onSet)[...new Set(fs.map(x=>x[2]))].forEach(t=>clCovPicked(t,c));close();refresh()};
    if(e.target.id==='clgo'){const v=sh.el.querySelector('#cl').value.trim(),m=v.match(/\/(?:dp|gp\/product|ASIN)\/([0-9A-Z]{10})/i)||v.replace(/[-\s]/g,'').match(/^([0-9X]{10}|97[89][0-9]{10}|B0[0-9A-Z]{8})$/i),c=m&&(/^B0/i.test(m[1])?`https://m.media-amazon.com/images/P/${m[1].toUpperCase()}.09._SCLZZZZZZZ_.jpg`:amz(m[1]))||(!/amazon\./i.test(v)&&/^https?:\/\/\S+$/i.test(v)&&!/^https?:\/\/(www\.)?google\./i.test(v)?v.replace(/^http:/i,'https:'):null);
      // Google Images often copies the picture itself (a data: address) instead of a link. Shrink it so it fits in a sheet cell.
      if(/^data:image\//i.test(v)){const im=new Image();im.onload=()=>{const w=Math.min(300,im.naturalWidth),h=Math.round(im.naturalHeight*w/im.naturalWidth),cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);let q=.85,d=cv.toDataURL('image/jpeg',q);while(d.length>45000&&q>.4){q-=.15;d=cv.toDataURL('image/jpeg',q)}set(d)};im.onerror=()=>{sh.el.querySelector('#clmsg').textContent="Couldn't read that picture. Open the full image and copy its address instead."};im.src=v;return}
      if(!c){sh.el.querySelector('#clmsg').textContent=/^https:\/\/(www\.)?google\./i.test(v)?"That's a link to the Google page, not the picture. Open the image, then right-click it and choose Copy image address.":'Paste an Amazon link, a 10 or 13 digit ISBN, or an image address.';return}
      const im=new Image();im.referrerPolicy='no-referrer';im.onload=()=>{if(im.naturalWidth<10)sh.el.querySelector('#clmsg').textContent="Amazon doesn't have a picture for that one. Try the image address instead.";else set(c)};im.onerror=()=>{sh.el.querySelector('#clmsg').textContent="Couldn't load that picture. Some sites block their images from being shown elsewhere, so try another result."};im.src=c;sh.el.querySelector('#clmsg').textContent='Checking…';return}
    const b=e.target.closest('[data-c]');if(!b)return;set(b.dataset.c)});
  // Volume covers from Google Books (shown through Amazon by ISBN), then the series cover from AniList, then Wikipedia. A result whose picture doesn't load is dropped.
  let seq=0;const run=async()=>{const v=sh.el.querySelector('#cq').value.trim(),my=++seq;const r=sh.el.querySelector('#cr');if(!v){r.innerHTML='';return}r.innerHTML='<p class="mute small">Searching…</p>';
    const ser=serOf(v),at=k==='anime'?'ANIME':k==='manga'||k==='book'?'MANGA':null,books=k==='manga'||k==='book';
    const vid=k==='movie'||k==='show'||k==='anime';const vn=k==='game'?await vnSearch(v).catch(()=>[]):[];const [gb,al,wd,itm,itv]=await Promise.all([books?gbSearch(v).catch(()=>[]):[],k==='show'||k==='game'?[]:alSearch(edBase(ser),at).catch(()=>[]),k==='manga'||k==='anime'?[]:(k==='game'?gmSearch:wdSearch)(v).catch(()=>[]),vid?itSearch(v,'movie').catch(()=>[]):[],vid?itSearch(v,'tvSeason').catch(()=>[]):[]]);if(my!==seq)return;
    const seen=new Set(),hits=[...vn,...gb.map(h=>({...h,sub:[h.sub,'Google Books'].filter(Boolean).join(' · ')})),...al.map(h=>({...h,sub:[h.sub,'AniList'].filter(Boolean).join(' · ')})),...(f[1]==='Drama'?[...itv,...itm]:[...itm,...itv]).map(h=>({...h,sub:h.sub+' · Apple TV'})),...wd].filter(h=>h.c&&!seen.has(h.c)&&seen.add(h.c));
    r.innerHTML=hits.length?hits.map(h=>`<button data-c="${esc(h.c)}" aria-label="${esc(h.t)}"><div class="lcv"><img src="${esc(h.c)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('button').remove()" onload="if(this.naturalWidth<10||(this.naturalWidth===128&amp;&amp;this.naturalHeight===184&amp;&amp;this.src.includes('books.google')))this.closest('button').remove()"></div><span class="lcap">${esc(h.t)}<br><span class="mute">${esc(h.sub||'')}</span></span></button>`).join(''):'<p class="mute small">No covers found. Try the Japanese title, or paste an Amazon link.</p>'};
  // Google Images opens in a new tab with the search box's words, plus 表紙 (cover) for books and manga or ポスター (poster) for movies and shows.
  const gi=()=>{const v=sh.el.querySelector('#cq').value.trim(),add=k==='manga'||k==='book'?' 表紙':k==='movie'||k==='show'||k==='anime'?' ポスター':'';sh.el.querySelector('#cgi').href='https://www.google.com/search?tbm=isch&q='+encodeURIComponent(v+add);const bl=sh.el.querySelector('#cbl');if(bl)bl.href='https://www.backloggd.com/search/games/'+encodeURIComponent(v)};gi();sh.el.querySelector('#cq').addEventListener('input',gi);
  let tm;sh.el.querySelector('#cq').oninput=()=>{clearTimeout(tm);tm=setTimeout(run,450)};run()}
const badCov=new Set();let covRun=false;
window.__lcf=src=>{if(badCov.has(src))return;badCov.add(src);clearTimeout(window.__lcfT);window.__lcfT=setTimeout(()=>findCovers(),1500)};
const imgOK=u=>new Promise(r=>{if(!u)return r(false);const i=new Image();i.referrerPolicy='no-referrer';const t=setTimeout(()=>r(false),8000);i.onload=()=>{clearTimeout(t);r(i.naturalWidth>=10&&!(i.naturalWidth===128&&i.naturalHeight===184&&u.includes('books.google')))};i.onerror=()=>{clearTimeout(t);r(false)};i.src=u});
// finGm: finished games from Steam that were looked up this session. Ones marked as having no cover (nc) before Steam's pictures were used get another look.
const covFailed=new WeakSet(),finGm=new Set();const needsCover=f=>{if(covFailed.has(f))return false;const m=meta(f);return (!m.c&&(!m.nc||KIND(f[1])==='game'&&!finGm.has(f[2])&&stmApp(f[2])>0))||(m.c&&badCov.has(fixC(m.c)))};
// A search hit only counts if it has the series name and, when the title has a volume number, the same number. (Before Dec 2026 the finder also took the top two hits, which gave ハピネス 8 an English self-help cover.)
const volOf=t=>{const m=String(t).normalize('NFKC').match(/(\d+)\D*$/);return m?+m[1]:null};
function sameBook(hitT,title,ser){const h=norm(hitT),s=norm(ser);if(!s||!h.includes(s))return false;const v=volOf(title);if(v===null||ser===title)return true;return(h.slice(h.indexOf(s)+s.length).match(/\d+/g)||[]).map(Number).includes(v)}
// One-time check of covers saved by the old finder: look up the cover's ISBN and drop it if that book isn't this title.
async function checkCovers(){try{if(!localStorage.getItem(STORE+'-covchk4')){localStorage.setItem(STORE+'-covchk4','1');let n=0;st.finished.forEach(f=>{const m=meta(f);if(m.nc){delete m.nc;f[3]=m;n++}});if(n){save();setTimeout(findCovers,500)}}if(localStorage.getItem(STORE+'-covchk2'))return;localStorage.setItem(STORE+'-covchk2','1')}catch(e){return}
  const seen=new Map();let dropped=0;
  for(const f of st.finished){const k=KIND(f[1]);if(k!=='manga'&&k!=='book')continue;const m=meta(f);if(!m.c)continue;const c=fixC(m.c);
    let q=null;const a=c.match(/images\/P\/([0-9X]{10})\./i),g=c.match(/books\.google\.[a-z.]+\/books\/(?:content|publisher\/content)\?[^"]*\bid=([\w-]+)/i);
    if(a)q='q=isbn:'+a[1];else if(g)q='id:'+g[1];else continue;
    if(!seen.has(q)){let t=null;try{const r=await fetch(q.startsWith('id:')?'https://www.googleapis.com/books/v1/volumes/'+q.slice(3)+(GB_KEY?'?key='+GB_KEY:''):'https://www.googleapis.com/books/v1/volumes?'+q+(GB_KEY?'&key='+GB_KEY:''));if(r.ok){const j=await r.json(),v=j.volumeInfo||(j.items&&j.items[0]&&j.items[0].volumeInfo);if(v)t=[v.title,v.subtitle].filter(Boolean).join(' ')}}catch(e){}seen.set(q,t);await new Promise(r=>setTimeout(r,250))}
    const t=seen.get(q);if(!t)continue;const title=String(f[2]),ser=k==='manga'?serOf(title,m):title;
    if(!sameBook(t,title,ser)&&!norm(title).includes(norm(t))){delete m.c;delete m.nc;f[3]=m;dropped++}}
  if(dropped){save();refresh();setTimeout(findCovers,500)}}
// Returns a cover URL, null when every search worked and found nothing, or undefined when a search failed (rate limit, offline) so it gets tried again later.
let alLast=0,alMemo=new Map();
async function alOnce(q,type){const k=type+'|'+norm(q);if(alMemo.has(k))return alMemo.get(k);const w=alLast+2200-Date.now();if(w>0)await new Promise(r=>setTimeout(r,w));alLast=Date.now();const r=await alSearch(q,type);alMemo.set(k,r);return r}
async function coverFor(f,o){o=o||{};const k=KIND(f[1]),title=String(f[2]).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'').replace(/[(（]\s*(\d+)\s*[)）]/g,' $1').replace(/\s+/g,' ').trim(),ser=k==='manga'?serOf(f[2],meta(f)):title,tries=[];let err=false;
  // A game ticked from Steam has its picture there.
  if(k==='game'){const c=await stmCover(f[2]);if(c)return c}
  // ベルセルク 04 is searched as ベルセルク 4, which is how the book's own title reads.
  if(k==='book'||k==='manga'){try{const vn=volOf(title),r=await gbSearch(k==='manga'&&vn!=null&&ser!==title?ser+' '+vn:title),exact=r.filter(h=>sameBook(h.t,title,ser));for(const h of exact){if(h.isbn)tries.push(amz(h.isbn));if(h.thumb)tries.push(h.thumb)}}catch(e){err=true}}
  for(const u of [...new Set(tries.filter(Boolean))])if(await imgOK(u))return u;
  if(o.vol)return err?undefined:null;
  if(k==='manga'||k==='anime'||k==='book'){try{const q=k==='manga'?edBase(ser):ser,r=await alOnce(q,k==='anime'?'ANIME':'MANGA'),nq=norm(q),same=x=>(x.names||[x.t]).some(n=>norm(n)===nq);const h=r.find(same)||(k!=='book'&&r[0]&&(x=>(x.names||[x.t]).some(n=>norm(n).includes(nq)))(r[0])&&r[0]);if(h&&h.c&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k==='game'){try{const r=await vnSearch(title),h=r.find(x=>x.c&&[x.t,x.alt].some(n=>n&&norm(n)===norm(title)));if(h&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k==='movie'||k==='show'){try{const r=await itSearch(title,k==='show'?'tvSeason':'movie'),h=r.find(x=>norm(x.t)===norm(title))||r.find(x=>norm(x.t).includes(norm(title)));if(h&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k==='movie'){try{const r=await alOnce(title,'ANIME'),nq=norm(title),h=r.find(x=>(x.names||[x.t]).some(n=>norm(n)===nq));if(h&&h.c&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k!=='manga'&&k!=='anime'){try{const r=k==='game'?(await gmSearch(title)).filter(h=>h.n>2):await wdSearch(title);for(const h of r)if(h.c&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k==='game'){const c=await stmCover(f[2],1);if(c)return c}
  return err?undefined:null}
async function findCovers(){if(covRun)return;const todo=st.finished.filter(needsCover);if(!todo.length)return;covRun=true;const cache=new Map();let found=0,n=0,fails=0;
  const say=t=>{const e=$('lfindMsg');if(e)e.textContent=t};
  if(todo.some(f=>KIND(f[1])==='game'))await stmArtGet(todo.filter(f=>KIND(f[1])==='game').map(f=>f[2]));
  for(let f of todo){n++;say(`Finding covers… ${n} of ${todo.length}`);const k=KIND(f[1]),ck=k+'|'+f[2];
    if(!cache.has(ck))cache.set(ck,await coverFor(f));finGm.add(f[2]);const c=cache.get(ck);if(!st.finished.includes(f))f=st.finished.find(g=>finEq(g,f));if(!f)continue;const m=meta(f);if(c){m.c=c;delete m.nc;found++}else if(c===null){delete m.c;m.nc=1}else{delete m.c;cache.delete(ck);covFailed.add(f);fails++}f[3]=m;
    if(n%8===0){save();if(!$('p-library').hidden)drawShelf()}}
  covRun=false;say(fails?`Couldn't reach the cover search for ${fails} ${fails===1?'title':'titles'}. They'll be tried again next time you open the app.`:'');save();refresh()}
// ---------- stats and year ----------
// Finish dates can be a day (2024-05-03), a month (2024-05), a year (2024) or unknown (''). Unknown counts in all-time totals only,
// a year counts in that year but no month, a month counts in that month but never toward a single day.
function finLabel(d){if(!d)return'Date unknown';if(/^\d{4}$/.test(d))return'Sometime in '+d;if(/^\d{4}-\d{2}$/.test(d))return new Date(+d.slice(0,4),+d.slice(5,7)-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});return parse(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
const finMo=d=>/^\d{4}-\d{2}/.test(d||'')?+d.slice(5,7)-1:-1;
function dpick(id,val,blank){val=val||'';const mode=/^\d{4}-\d{2}-\d{2}$/.test(val)?'day':/^\d{4}-\d{2}$/.test(val)?'month':/^\d{4}$/.test(val)?'year':val===''&&blank?blank:'none';
  const ty=today().getFullYear(),y0=+(val.slice(0,4))||ty,ys=[];for(let y=ty;y>=Math.min(1970,y0);y--)ys.push(y);const mo=finMo(val);
  return `<div class="dpick" id="${id}" data-mode="${mode}"><span class="small mute">Finished on</span><div class="lchips">${[['day','Day'],['month','Month'],['year','Year only'],['none','Date unknown']].map(([k,l])=>`<button type="button" data-dm="${k}" aria-pressed="${k===mode}">${l}</button>`).join('')}</div>
   <div class="dpin"><input type="date" data-dp="day" value="${mode==='day'?esc(val):''}" aria-label="Day finished"><select data-dp="mo" aria-label="Month finished">${Array.from({length:12},(_,i)=>`<option value="${i}"${i===(mo>=0?mo:today().getMonth())?' selected':''}>${new Date(2026,i,1).toLocaleDateString('en-US',{month:'long'})}</option>`).join('')}</select><select data-dp="yr" aria-label="Year finished">${ys.map(y=>`<option${y===y0?' selected':''}>${y}</option>`).join('')}</select></div>
   <p class="small mute dpnote"></p></div>`}
function dpickShow(el){const m=el.dataset.mode,q=s=>el.querySelector(s);q('[data-dp=day]').hidden=m!=='day';q('[data-dp=mo]').hidden=m!=='month';q('[data-dp=yr]').hidden=m!=='month'&&m!=='year';
  el.querySelectorAll('[data-dm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dm===m));
  q('.dpnote').textContent=m==='day'?'Leave it blank if you don\'t know the date.':m==='month'?'Counts in that month, but not on any one day.':m==='year'?'Counts in that year, but not in any month.':'Counts in your totals, but not in any year or month.'}
function dpickVal(el){if(!el)return'';const m=el.dataset.mode,q=s=>el.querySelector(s).value;if(m==='day'){const v=q('[data-dp=day]');return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:''}
  if(m==='month')return q('[data-dp=yr]')+'-'+String(+q('[data-dp=mo]')+1).padStart(2,'0');if(m==='year')return q('[data-dp=yr]');return''}
document.addEventListener('click',e=>{const b=e.target.closest('.dpick [data-dm]');if(!b)return;const el=b.closest('.dpick');el.dataset.mode=b.dataset.dm;dpickShow(el)});
const dpickInit=root=>root.querySelectorAll('.dpick').forEach(dpickShow);
function copyOld(t){const x=document.createElement('textarea');x.value=t;x.setAttribute('readonly','');x.style.cssText='position:fixed;opacity:0;top:0';document.body.append(x);x.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}x.remove();return ok}
function libDraw(drawn){const c=clOn();document.querySelector('#lmode [data-mode=cls]').hidden=!c;
  // Class library was open and its list is gone, or isn't read yet: Now shows, and the tab is remembered.
  const m=libMode==='cls'&&!c?'now':libMode;$('lm-now').hidden=m==='fin'||m==='cls';if(!$('lm-now').hidden&&!drawn)lnShow();$('lm-fin').hidden=m!=='fin';$('lm-cls').hidden=m!=='cls';clShow();document.querySelectorAll('#lmode button').forEach(b=>b.setAttribute('aria-selected',b.dataset.mode===m));drawShelf()}
document.querySelectorAll('#lmode button').forEach(b=>b.onclick=()=>{libMode=b.dataset.mode;libSave();lnOrd=null;libDraw()});
// ---------- search ----------
async function alSearch(q,type){const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:'query($q:String,$t:MediaType){Page(perPage:8){media(search:$q,type:$t,sort:SEARCH_MATCH){type format episodes duration volumes countryOfOrigin title{native romaji english} synonyms coverImage{large}}}}',variables:{q,t:type||null}})});
  if(!r.ok)throw new Error('anilist '+r.status);const j=await r.json();if(j.errors&&!j.data)throw new Error('anilist');return((j.data&&j.data.Page&&j.data.Page.media)||[]).filter(m=>!m.countryOfOrigin||m.countryOfOrigin==='JP').map(m=>{const y=m.type==='ANIME'?(m.format==='MOVIE'?'Movie':'Anime'):m.format==='NOVEL'?'Novel':'Manga';
    return{t:m.title.native||m.title.romaji,names:[m.title.native,m.title.romaji,m.title.english,...(m.synonyms||[])].filter(Boolean),y,c:m.coverImage&&m.coverImage.large,src:'AniList',series:m.type==='MANGA'&&m.format!=='ONE_SHOT',eps:m.episodes,dur:m.duration,vols:m.volumes,len:y==='Movie'&&!(m.episodes>1)&&m.duration||0,sub:[y==='Movie'?'Anime film':y,m.episodes?m.episodes+' episodes':m.volumes?m.volumes+' volumes':''].filter(Boolean).join(' · ')}})}
// ---------- sites that are busy ----------
// Wikipedia and Wikidata take about 200 requests a minute from one person, both counted together, and then refuse until the minute is up. AniList and
// Apple take fewer. LK.n counts the refusals, so a long list (finlist.js) can tell "not there" from "couldn't ask", and LK.w is the wait a site asked for.
// A refusal can reach the app as a plain network error. That counts for Wikipedia, and for the others once they have answered.
const LK={n:0,w:0,up:{}};
async function lkFetch(k,u,o){const hit=w=>{LK.n++;LK.w=Math.max(LK.w,w||0)};let r;try{r=await fetch(u,o)}catch(e){if(k==='wiki'||LK.up[k])hit();throw e}
  if(r.status===429||r.status===503||k==='apple'&&r.status===403){hit(+(r.headers.get('Retry-After')||0)*1000);throw new Error(k+' '+r.status)}LK.up[k]=1;return r}
const wdPic=async o=>{if(o.en)try{const p=await(await lkFetch('wiki','https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(o.en))).json();o.c=p.thumbnail&&p.thumbnail.source}catch(e){}};
// np: no covers, which take a request each. mt: the name Wikidata found it by.
async function wdSearch(q,np){const s=await(await lkFetch('wiki','https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&language=ja&uselang=ja&type=item&limit=7&search='+encodeURIComponent(q))).json();const ids=(s.search||[]).map(x=>x.id),mt=Object.fromEntries((s.search||[]).map(x=>[x.id,(x.match||{}).text]));if(!ids.length)return[];
  const e=await(await lkFetch('wiki','https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=sitelinks|descriptions|labels&sitefilter=enwiki&languages=en|ja&ids='+ids.join('|'))).json();
  const out=[];for(const id of ids){const it=e.entities[id]||{},d=((it.descriptions||{}).en||{}).value||'',lab=((it.labels||{}).ja||{}).value||'';if(!lab)continue;
    const y=/video game|visual novel/i.test(d)?'Game':/film|movie/i.test(d)?'Movie':/television|tv series|drama/i.test(d)?'Drama':/novel|book/i.test(d)?'Novel':null;if(!y)continue;
    out.push({id,t:lab,mt:mt[id],y,sub:d,en:((it.sitelinks||{}).enwiki||{}).title,src:'Wikipedia'})}
  if(!np)await Promise.all(out.map(wdPic));return out}
// ---------- near matches ----------
// Wikidata's lookup only finds the start of an exact name, and it files a film made from a novel under the novel. So the same
// words also go to Wikipedia's own full-text search: the English one for romaji and English, the Japanese one for Japanese and
// for romaji turned into kana. What each page is comes from its Japanese categories, and only pages whose name is close to
// what was typed are kept.
const NM_JA=/[\u3040-\u30ff\u4e00-\u9fff]/,NM_LV={};['アカサタナハマヤラワガザダバパャ','イキシチニヒミリギジビピィ','ウクスツヌフムユルグズブプュゥ','エケセテネヘメレゲゼデベペェ','オコソトノホモヨロゴゾドボポョォ'].forEach((r,i)=>[...r].forEach(c=>NM_LV[c]='アイウエオ'[i]));
// A name as a bare key, so spelling differences drop out: punctuation, spaces, small kana marks, long vowels, は and わ, si and shi.
const nmLat=s=>s.replace(/m(?=[bp])/g,'n').replace(/n'/g,'n').replace(/sy(?=[auo])/g,'sh').replace(/ty(?=[auo])|cch|tch/g,'ch').replace(/[zj]y|zi|di/g,x=>x[1]==='i'?'ji':'j').replace(/si/g,'shi').replace(/ti/g,'chi').replace(/tu/g,'tsu').replace(/dzu|du/g,'zu').replace(/hu/g,'fu').replace(/o[uo]+/g,'o').replace(/uu+/g,'u').replace(/aa+/g,'a').replace(/ii+/g,'i').replace(/ee+/g,'e');
const nmBase=s=>String(s||'').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase();
const nmKey=s=>nmLat(dHira(nmBase(s)).replace(/[1-9](?![0-9])/g,(d,i,t)=>/[0-9]/.test(t[i-1]||'')?d:'一二三四五六七八九'[d-1]).replace(/[^\p{L}\p{N}']/gu,'').replace(/ー/g,'')).replace(/'/g,'').replace(/は/g,'わ').replace(/を/g,'お').replace(/づ/g,'ず').replace(/ぢ/g,'じ').replace(/([おこそとのほもよろごぞどぼぽょ])[うお]/g,'$1').replace(/([うくすつぬふむゆるぐずぶぷゅ])う/g,'$1').replace(/([あかさたなはまやらわがざだばぱゃ])あ/g,'$1').replace(/([いきしちにひみりぎじびぴ])い/g,'$1').replace(/([えけせてねへめれげぜでべぺ])え/g,'$1');
function nmOff(a,b){if(a===b)return 0;if(Math.abs(a.length-b.length)>1)return 2;let i=0;while(i<a.length&&a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)?1:2}
// How close a title is to the search: 3 the same name, 2 the search is part of it, 1 every word of the search is in it somewhere, 0 not close.
function nmScore(q,names,lead){const k=nmKey(q),ka=!NM_JA.test(q)&&dRomaji(q),kk=ka?nmKey(ka):'',N=names.filter(Boolean),L=(lead||'').split(/[()（）;；:：]/),P=N.concat(L,L.map(x=>x.replace(/^.*[\u3040-\u30ff\u4e00-\u9fff][^,]*,/,''))).map(nmKey).filter(Boolean);if(!k)return 0;
  if(P.some(p=>p===k||p===kk||k.length>6&&nmOff(p,k)<2))return 3;const all=nmKey(lead||''),has=x=>x&&x.length>2&&(P.some(p=>p.includes(x))||all.includes(x));if(has(k)||has(kk))return 2;
  const ws=nmBase(q).split(/[^\p{L}\p{N}']+/u).filter(Boolean);if(ws.length<2)return 0;const T=nmBase(N.concat(lead||'').join(' ')).split(/[^\p{L}\p{N}']+/u).map(nmKey).filter(Boolean),tj=T.join('');
  return ws.every(w=>{w=nmKey(w);return T.includes(w)||w.length>3&&tj.includes(w)||w.length>4&&T.some(t=>nmOff(t,w)<2)})?1:0}
const nmBare=t=>String(t||'').replace(/\s*[(（][^)）]*(映画|ドラマ|小説|アニメ|漫画|ゲーム|曖昧さ回避|作品|film|series|novel|manga|TV|game|\d{4})[^)）]*[)）]\s*$/i,'').trim();
// What a Japanese Wikipedia page covers, from its categories. One page often covers a novel and its film.
function nmKinds(cats){const o={},yr=(k,c)=>{const m=c.match(/^(\d{4})年の/);(o[k]=o[k]||new Set());if(m)o[k].add(m[1])};
  for(const c of cats){if(/監督|俳優|脚本家|プロデューサー|人物|会社|音楽|映画祭|映画賞|シリーズの|の登場|テレビ小説/.test(c))continue;
    if(/映画(作品)?$/.test(c))yr('Movie',c);else if(/ドラマ(作品)?$|のテレビドラマ/.test(c))yr('Drama',c);else if(/小説$|小説作品$|ライトノベル$/.test(c))yr('Novel',c);else if(/ゲーム(ソフト|作品)?$|用ソフト$/.test(c))yr('Game',c)}return o}
const NM_LBL={Movie:'Film',Drama:'Drama',Novel:'Novel',Game:'Game'},NM_EN={movie:'japanese film',show:'japanese drama',book:'japanese novel',game:'japanese game',all:'japanese'},NM_JP={movie:' 映画',show:' ドラマ',book:' 小説',game:' ゲーム',all:''};
// The same name first, then Japanese works, then the shortest name (a film before its sequels).
const nmSort=(a,b)=>(b.n>2)-(a.n>2)||b.jp-a.jp||nmKey(a.t).length-nmKey(b.t).length;
async function nmApi(l,p){const r=await lkFetch('wiki',`https://${l}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&`+new URLSearchParams(p));if(!r.ok)throw new Error('wikipedia '+r.status);return(await r.json()).query||{}}
const nmFind=(l,q,prop,o)=>nmApi(l,{generator:'search',gsrlimit:8,gsrsearch:q,prop:'extracts|pageprops|'+prop,ppprop:'wikibase_item',exintro:1,explaintext:1,exchars:300,exlimit:20,...o}).then(x=>(x.pages||[]).sort((a,b)=>a.index-b.index));
const NM_CAT={cllimit:500,clshow:'!hidden'},NM_PIC={piprop:'thumbnail',pithumbsize:400,pilicense:'any'};
async function nearSearch(q,f){const kind=NM_EN[f]?f:'all',out=new Map(),ja=NM_JA.test(q),same=new Set();
  // A drama made from a manga can sit inside the manga's page with nothing there to say so. When a page with the same name turns up
  // but not as the type picked, its Japanese title is looked up on Wikidata, which lists the drama on its own.
  const end=async()=>{const ok=ATYOK[f]||[];if(!ja&&same.size&&ok.length&&![...out.values()].some(h=>h.n>2&&ok.includes(h.y))){const t=[...same][0];
      for(const h of await wdSearch(t).catch(()=>[]))if(ok.includes(h.y)&&nmKey(h.t)===nmKey(t))out.set(nmKey(h.t)+h.y,{...h,wid:h.id,n:3,jp:true})}return[...out.values()].sort(nmSort)};
  const put=(t,id,n,cats,lead,en,c)=>{if(t&&n>2)same.add(t);const K=nmKinds(cats);if(en){const w=(en.match(/\b(?:is|was) (?:an?|the) ([^.]*?)(?:directed|written|based|starring|by|produced|\.|$)/)||[])[1]||'';if(/\bfilm\b/.test(w))K.Movie=K.Movie||new Set();else if(/television (drama|series)|TV (drama|series)|dorama/i.test(w)&&!/anime/i.test(w))K.Drama=K.Drama||new Set();else if(/\bnovel/.test(w)&&!/visual/.test(w))K.Novel=K.Novel||new Set();else if(/video game|visual novel/.test(w))K.Game=K.Game||new Set()}
    const jp=en?/Japanese/.test(en):/日本|松竹|東宝|東映|大映|日活|角川/.test(cats.join()+lead),ey=en&&(en.match(/\b(?:is|was) an? (\d{4})\b/)||[])[1];
    for(const y in K){const ys=[...K[y]].sort(),k=(t?nmKey(t):id)+y;if(!ys.length&&ey&&y==='Movie')ys.push(ey);const o=out.get(k);if(o&&o.n>=n){o.c=o.c||c;continue}out.set(k,{wid:id,t,y,n,jp,c:c||(o&&o.c)||'',src:'Wikipedia',sub:[NM_LBL[y],ys.slice(0,3).join(', ')].filter(Boolean).join(' · ')})}};
  const fromJa=ps=>ps.forEach(p=>{const lead=(p.extract||'').split(/は、|である|。/)[0].slice(0,120),t=nmBare(p.title),n=nmScore(q,[t],lead);if(n)put(t,(p.pageprops||{}).wikibase_item,n,(p.categories||[]).map(c=>c.title.replace(/^[^:]+:/,'')),p.extract||'','',(p.thumbnail||{}).source)});
  if(ja){fromJa(await nmFind('ja',q+NM_JP[kind],'categories|pageimages',{...NM_CAT,...NM_PIC}));return end()}
  const z=()=>[],hira=dRomaji(q),kata=hira&&q.trim().split(/\s+/).map(w=>(dRomaji(w)||'').replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).replace(/([ァ-ヺ])([アイウオエ])/g,(m,a,b)=>NM_LV[a]===b?a+'ー':m)).join(' ');
  const eq=q.trim().split(/\s+/).map(w=>/^[a-z]{2,}wa$/i.test(w)?`(${w} OR "${w.slice(0,-2)} wa")`:/^[a-z]+$/i.test(w)&&nmLat(w.toLowerCase())!==w.toLowerCase()&&/o[uo]|uu|aa|ii|sy|ty/i.test(w)?`(${w} OR ${nmLat(w.toLowerCase())})`:w).join(' ');
  // The words as typed, and again with other romaji spellings added. Kept apart, because a changed English word (you, yo) can push the right page out.
  const enF=x=>nmFind('en',x+' '+NM_EN[kind],'langlinks|pageimages',{lllang:'ja',lllimit:20,...NM_PIC}).catch(z),typed=q.trim().split(/\s+/).join(' ');
  const [e1,e2,h,k]=await Promise.all([enF(typed),eq===typed?[]:enF(eq),...[hira,kata].map(x=>x?nmFind('ja',x+NM_JP[kind],'categories|pageimages',{...NM_CAT,...NM_PIC}).catch(z):[])]);
  const en=[...e1,...e2.filter(p=>!e1.some(o=>o.title===p.title))];
  // English pages: the Japanese title is the linked page's, or the one in the first line. The Japanese page says what else it covers.
  const E=en.map(p=>{const x=p.extract||'',lead=x.split(/ (?:is|was) (?:an?|the) /)[0].slice(0,250),m=lead.match(/[(;]\s*(?:Japanese:\s*)?([^,;()]*[\u3040-\u30ff\u4e00-\u9fff][^,;()]*)/),ll=((p.langlinks||[])[0]||{}).title||'',lt=ll.includes('#')?'':ll,own=m&&m[1].replace(/（[^）]*）/g,'').trim();return{p,x,own,lt:lt||!ll&&own,t:nmBare(lt)||own,n:nmScore(q,[nmBare(p.title),nmBare(lt),own],lead)}}).filter(e=>e.n&&(e.t&&NM_JA.test(e.t+(e.own||''))||!/Japan/.test(e.x)));
  const J=E.some(e=>e.lt)?await nmApi('ja',{titles:E.map(e=>e.lt).filter(Boolean).join('|'),prop:'categories',...NM_CAT}).catch(()=>({})):{},go=t=>{for(const m of [...(J.normalized||[]),...(J.redirects||[])])if(m.from===t)t=m.to;return t};
  E.forEach(e=>{const p=(J.pages||[]).find(x=>x.title===go(e.lt));put(e.t,(e.p.pageprops||{}).wikibase_item,e.n,((p||{}).categories||[]).map(c=>c.title.replace(/^[^:]+:/,'')),'',e.x,(e.p.thumbnail||{}).source)});
  fromJa(h);fromJa(k);return end()}
// Adds the near matches to what the other sources found: each goes above the first result that is less close to the search,
// so a search that already works keeps its first results. Works from other countries go after the Japanese ones that match.
function nmMerge(q,all,near){const w=new Map(near.map(h=>[h.wid+h.y,h]));all=all.map(h=>{const o=h.id&&w.get(h.id+h.y);return Object.assign(h,{n:Math.max(o?o.n:0,nmScore(q,[h.t,...(h.names||[])])),fo:!!o&&!o.jp},o&&!h.c&&o.c?{c:o.c}:{})});
  const out=all.filter(h=>!h.fo),fo=all.filter(h=>h.fo);
  for(const h of near){if(!h.t||all.some(a=>a.y===h.y&&(a.id&&a.id===h.wid||nmKey(a.t)===nmKey(h.t)&&(a.c||!h.c))))continue;if(!h.jp){fo.push(h);continue}let i=out.findIndex(a=>!near.includes(a)&&(a.n<Math.min(h.n,2)||a.n<h.n&&h.n>2));
    // A game goes under a manga, show or film that's just as close: one piece is the manga before a game of it.
    if(h.gm&&i>=0)out.forEach((a,j)=>{if(a.y!=='Game'&&a.n>=h.n)i=Math.max(i,j+1)});i<0?out.push(h):out.splice(i,0,h)}
  let k=out.length;while(k&&!out[k-1].n)k--;out.splice(k,0,...fo);return out}
// Under All, the closest names come first, and titles that are just as close keep the order they had. A source that gives only the
// Japanese title can't be compared with an English or romaji search, so a title another source matched counts there too: with
// attack on titan, 進撃の巨人 1 is as close as Attack on Titan 1. A podcast, or a film, show or book from another country, never counts as
// the very name (totoro is となりのトトロ before a podcast called totoro), and neither does a longer title than one that matched
// (berserk is ベルセルク before ベルセルク 黄金時代篇). Among titles just as close, games come after the rest, then other countries.
function nmClose(q,all,near){const far=h=>h.fo||h.wid&&!h.jp,cap=h=>h.y==='Podcast'||far(h)&&h.y!=='Game',T=[],J=[];
  for(const h of all.concat(near))if(h.n>2&&h.y!=='Podcast'&&NM_JA.test(h.t)){const k=nmKey(h.t);T.push(k);if(!far(h))J.push(k)}
  const n=h=>{const k=nmKey(h.t),m=Math.max(h.n||0,h.alt?gmScore(q,[h.alt]):0);if(m>2||T.some(t=>k===t||t.length>2&&k.startsWith(t)&&k.length===t.length+1))return cap(h)||(h.wid||h.id)&&J.some(t=>t.length>2&&t!==k&&k.includes(t))?2:3;return T.some(t=>t.length>1&&k.includes(t))?2:m};
  return all.map((h,i)=>[n(h),far(h)?2:h.y==='Game'?1:0,i,h]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]||a[2]-b[2]).map(x=>x[3])}
// ---------- games ----------
// Games are looked up in two places at once. Wikidata's full search, limited to games, looks at every name and short name a game has
// (BotW, RDR2). Wikipedia's search-box lookup knows other ways to write a name and forgives a missing or extra space (Silk Song,
// eldenring). A game with no Japanese name on file keeps its usual one: games from elsewhere are often sold in Japan under it.
const GM_IS='haswbstatement:P31=Q7889|P31=Q7058673',GM_NO=/soundtrack|album|music|competition|tournament|championship|character|universe|expansion|film|community|company|console|event|list of/i,GM_ROM=['ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv','xvi'];
// Hades II and hades 2 are the same name.
const gmNum=s=>nmBase(s).replace(/\b[ivx]+\b/g,m=>{const i=GM_ROM.indexOf(m);return i<0?m:String(i+2)}),gmDig=s=>(s.match(/\d+/g)||[]).map(Number);
// As nmScore, but the number in a name counts: Persona 4 isn't close to persona 5, and dark souls isn't quite Dark Souls II.
function gmScore(q,names){q=gmNum(q);const d=gmDig(q);let n=0;for(const x of names){if(!x)continue;const y=gmNum(x),e=gmDig(y);if(d.some(v=>!e.includes(v)))continue;n=Math.max(n,Math.min(nmScore(q,[y]),d.length===e.length?3:2))}return n}
async function gmSearch(q){const wd=async p=>{const r=await fetch('https://www.wikidata.org/w/api.php?format=json&origin=*&'+new URLSearchParams(p));if(!r.ok)throw new Error('wikidata '+r.status);return r.json()};let bad=null;const no=e=>{bad=e;return{}};
  const [a,b]=await Promise.all([wd({action:'query',list:'search',srprop:'',srlimit:12,srsearch:q.replace(/[^\p{L}\p{N}']+/gu,' ').trim()+' '+GM_IS}).catch(no),
    nmApi(NM_JA.test(q)?'ja':'en',{generator:'prefixsearch',gpssearch:q,gpsprofile:'fuzzy',gpslimit:6,prop:'pageprops',ppprop:'wikibase_item'}).catch(no)]);
  const own=((a.query||{}).search||[]).map(x=>x.title),wp=(b.pages||[]).sort((x,y)=>x.index-y.index),wid=p=>(p.pageprops||{}).wikibase_item,aka={};
  for(const r of b.redirects||[]){const p=wp.find(x=>x.title===r.to);if(p&&wid(p))(aka[wid(p)]=aka[wid(p)]||[]).push(r.from)}
  const ids=[...new Set(own.concat(wp.map(wid)))].filter(Boolean).slice(0,18);if(!ids.length){if(bad)throw bad;return[]}
  const E=(await wd({action:'wbgetentities',ids:ids.join('|'),props:'labels|aliases|descriptions|sitelinks',languages:'ja|en|mul',sitefilter:'enwiki|jawiki'})).entities||{},out=[];
  ids.forEach((id,i)=>{const it=E[id]||{},L=l=>((it.labels||{})[l]||{}).value||'',S=l=>nmBare(((it.sitelinks||{})[l]||{}).title),d=((it.descriptions||{}).en||{}).value||'';if(!own.includes(id)&&(!/\bgames?\b|visual novel/i.test(d)||GM_NO.test(d)))return;
    const t=L('ja')||S('jawiki')||L('mul')||L('en')||S('enwiki'),n=gmScore(q,[L('ja'),L('mul'),L('en'),S('jawiki'),S('enwiki'),...Object.values(it.aliases||{}).flat().map(x=>x.value),...(aka[id]||[])]);
    if(t&&n)out.push({id,wid:id,t,y:'Game',sub:d||'Game',n,i,en:((it.sitelinks||{}).enwiki||{}).title,jp:!(it.sitelinks||{}).enwiki&&NM_JA.test(t),c:'',src:'Wikipedia'})});
  const en=out.filter(h=>h.en);if(en.length){const x=await nmApi('en',{titles:en.map(h=>h.en).join('|'),prop:'pageimages|extracts|categories',clcategories:'Category:Video games developed in Japan',cllimit:50,exintro:1,explaintext:1,exchars:300,exlimit:20,pilimit:20,...NM_PIC}).catch(()=>({}));
    for(const h of en){const p=(x.pages||[]).find(p=>p.title===h.en);if(p){h.c=(p.thumbnail||{}).source||'';h.jp=!!p.categories||/Japan/.test(p.extract||'')}}}
  return out.sort(gmSort)}
// The closest name first, then Japanese games, then each source's own order (Wikidata puts well-known games first).
const gmSort=(a,b)=>b.n-a.n||!!b.jp-!!a.jp||(a.i||0)-(b.i||0);
// Everything found with Games picked, each game once.
function gmMerge(q,gm,near,vn){const out=[];gm.concat(near.filter(h=>h.t&&h.y==='Game'),vn.map(h=>({...h,n:gmScore(q,[h.t,h.alt])}))).forEach((h,i)=>{const o=out.find(a=>a.wid&&a.wid===h.wid||nmKey(gmNum(a.t))===nmKey(gmNum(h.t)));if(o){o.c=o.c||h.c;return}out.push({...h,i})});return out.sort(gmSort)}
// ---------- IMDb links ----------
// A pasted IMDb link holds a number for the title. Wikidata lists those numbers next to the Japanese titles, so the number is
// looked up there. Nothing is sent to IMDb. An episode's link gives its series.
const IM_RE=/(?:^|[^a-z0-9])(tt|nm|co|ls)(\d{7,10})(?!\d)/i,imIs=q=>/imdb\.com/i.test(q)||/^tt\d{7,10}$/i.test(q);
const IM_FILM=['Q11424','Q20650540','Q202866','Q506240','Q24862','Q24869','Q93204','Q29168811'],IM_ANI=['Q63952888','Q100269041','Q220898','Q1047299'],IM_EP=['Q21191270','Q1983062','Q102364578'],IM_SEA=['Q3464665','Q100269041'];
async function imdbFind(q){const m=q.match(IM_RE);if(!m||m[1].toLowerCase()!=='tt')return{msg:m&&/nm/i.test(m[1])?'That IMDb link is for a person. Paste the link to the film or show.':'Paste the link to the film or show\'s own IMDb page.'};
  const wd=async p=>{const r=await fetch('https://www.wikidata.org/w/api.php?format=json&origin=*&'+new URLSearchParams(p));if(!r.ok)throw new Error('wikidata '+r.status);return r.json()};
  const s=await wd({action:'query',list:'search',srsearch:'haswbstatement:P345=tt'+m[2],srlimit:3});let id=((s.query&&s.query.search||[])[0]||{}).title;
  if(!id)return{msg:'Couldn\'t find that IMDb page. Search for the title instead, or add it yourself.'};
  const val=(it,p)=>((it.claims||{})[p]||[]).filter(c=>c.rank!=='deprecated').map(c=>((c.mainsnak||{}).datavalue||{}).value).filter(Boolean);let it,k;
  for(let i=0;i<3;i++){it=((await wd({action:'wbgetentities',ids:id,props:'labels|descriptions|sitelinks|claims',languages:'ja|en',sitefilter:'enwiki|jawiki'})).entities||{})[id]||{};k=val(it,'P31').map(v=>v.id);
    const up=k.some(x=>IM_EP.includes(x)||IM_SEA.includes(x))&&(val(it,'P179')[0]||val(it,'P361')[0]);if(!up||!up.id)break;id=up.id}
  const lab=(o,l)=>((it[o]||{})[l]||{}).value||'',site=l=>((it.sitelinks||{})[l]||{}).title||'',t=lab('labels','ja')||nmBare(site('jawiki'))||(val(it,'P1476').find(v=>v.language==='ja')||{}).text||lab('labels','en')||nmBare(site('enwiki'));
  if(!t)return{msg:'Couldn\'t find that IMDb page. Search for the title instead, or add it yourself.'};
  const d=lab('descriptions','en'),has=a=>k.some(x=>a.includes(x)),y=has(IM_ANI)?'Anime':has(IM_FILM)?'Movie':/video game|visual novel/i.test(d)?'Game':/\banime\b(?!.*\bfilm)/i.test(d)?'Anime':/\bfilm\b/i.test(d)?'Movie':'Drama';
  // Posters: AniList for anime, Wikipedia for the rest, then Apple. Only a result with the same name is used.
  const z=()=>[],same=a=>a.find(h=>h.y===y&&nmKey(h.t)===nmKey(t))||{},en=site('enwiki'),[al,wp,ap]=await Promise.all([y==='Anime'||y==='Movie'?alSearch(t,'ANIME').catch(z):[],
    en?nmApi('en',{titles:en,prop:'pageimages',...NM_PIC}).then(x=>((((x.pages||[])[0]||{}).thumbnail)||{}).source||'').catch(()=>''):'',y==='Movie'?itSearch(t,'movie').catch(z):y==='Drama'?itSearch(t,'tvSeason').catch(z):[]]);
  const a=same(al),yr=(((val(it,'P577')[0]||val(it,'P580')[0]||{}).time||'').match(/\d{4}/)||[])[0];
  return{hit:{wid:id,t,y,c:(y==='Anime'?a.c||wp:wp||a.c)||same(ap).c||'',src:'Wikipedia',eps:a.eps,sub:[{Movie:'Film',Drama:'Drama',Anime:'Anime',Game:'Game'}[y],yr].filter(Boolean).join(' · ')}}}
// ---------- how long a film is ----------
// For Add its time in Add a title. AniList and Apple give the length with the search result. For the rest it's in the box of facts on
// the film's Japanese Wikipedia page, which has the length as shown in Japan, or else on its Wikidata page (P2047), or its English page.
// A page can cover several films (a remake, sequels), so a length only counts when it's the one for the film's year. 0 when nothing is
// sure, and the person types it.
const FL_UNIT={Q7727:1,Q11574:1/60,Q25235:60},FL_KIND=[...IM_FILM,'Q226730','Q229390','Q17517379','Q455315','Q20667187'],flMin=n=>n>=1&&n<=900?Math.round(n):0;
// The lengths in a page's source, each with the years its film came out in: [[minutes, [years]]].
function flBoxes(tx){tx=String(tx||'').normalize('NFKC').replace(/<!--[\s\S]*?-->/g,'').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,'');const out=[];
  for(const b of tx.split(/\{\{\s*(?=Infobox|基礎情報)/i).slice(1)){const m=b.match(/\|\s*(?:上映時間|runtime)\s*=([\s\S]*?)(?=\n\s*\||\n\s*\}\})/i);if(!m)continue;
    const v=m[1],h=v.match(/(\d)\s*(?:時間|hours?|h\b)\s*(?:(\d{1,2})\s*(?:分|min|m\b))?/i),d=v.match(/duration\s*\|(?:[^}]*?h\s*=\s*(\d))?[^}]*?m\s*=\s*(\d{1,3})/i),n=v.match(/(\d{1,3})(?:\.\d+)?\s*(?:分|min)/i);
    const len=flMin(d?(+d[1]||0)*60+ +d[2]:h?+h[1]*60+(+h[2]||0):n?+n[1]:0),y=(b.match(/\|\s*(?:公開|released)\s*=([\s\S]*?)(?=\n\s*\||\n\s*\}\})/i)||[])[1]||'';
    if(len)out.push([len,[...new Set(y.match(/(?:18|19|20)\d\d/g)||[])]])}
  return out}
// own: the page is the film's own, so its one length counts even when the years don't line up.
function flPick(bs,ys,own){const one=a=>new Set(a.map(b=>b[0])).size===1?a[0][0]:0,near=bs.filter(b=>b[1].some(y=>ys.includes(y)));if(near.length)return one(near);
  return bs.length&&(!ys.length||bs.length===1&&(own||!bs[0][1].length))?one(bs):0}
async function filmLen(h){if(h.len>0)return{m:flMin(h.len),src:h.src};const id=h.wid||h.id;if(!/^Q\d+$/.test(id||''))return{m:0};
  const it=((await(await lkFetch('wiki','https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims|sitelinks&sitefilter=jawiki|enwiki&ids='+id)).json()).entities||{})[id]||{},C=p=>((it.claims||{})[p]||[]).filter(c=>c.rank!=='deprecated'&&(c.mainsnak||{}).datavalue),V=c=>c.mainsnak.datavalue.value;
  const film=C('P31').some(c=>FL_KIND.includes(V(c).id)),said=String(h.sub||'').match(/(?:18|19|20)\d\d/g)||[],came=film?C('P577').map(c=>(String(V(c).time).match(/\d{4}/)||[])[0]).filter(Boolean):[],ys=came.length?came:said;
  const a=film?C('P2047'):[],pf=a.filter(c=>c.rank==='preferred'),pl=a.filter(c=>!c.qualifiers),wd=(pf.length?pf:pl.length?pl:a).map(c=>flMin(+V(c).amount*(FL_UNIT[String(V(c).unit).split('/').pop()]||0))).find(x=>x);
  let err=null;for(const l of ['ja','en']){const t=((it.sitelinks||{})[l+'wiki']||{}).title,p=t&&((await nmApi(l,{titles:t,prop:'revisions',rvprop:'content',rvslots:'main'}).catch(e=>{err=e;return{}})).pages||[])[0],
      m=p?flPick(flBoxes((((p.revisions||[])[0]||{}).slots||{main:{}}).main.content),ys,film):0;if(m)return{m,src:'Wikipedia'};if(l==='ja'&&wd)return{m:wd,src:'Wikidata'}}
  if(err)throw err;return{m:0}}
// A dorama's episodes and one episode's length: [[episodes, minutes, [years it aired]]], from the boxes on its Wikipedia page. One box can hold
// several seasons, numbered (放送回数1, 放送回数2).
function tvBoxes(tx){tx=String(tx||'').normalize('NFKC').replace(/<!--[\s\S]*?-->/g,'').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,'');const out=[];
  for(const b of tx.split(/\{\{\s*(?=Infobox|基礎情報)/i).slice(1)){if(!/^(?:基礎情報[ _]*テレビ番組|Infobox television)\s*(?:\||\n)/i.test(b))continue;
    const F=(k,n)=>((b.match(new RegExp('\\|\\s*(?:'+k+')'+n+'\\s*=([\\s\\S]*?)(?=\\n\\s*\\||\\n\\s*\\}\\})','i'))||[])[1]||''),num=v=>[...new Set((v.replace(/\([^)]*\)/g,'').match(/\d+/g)||[]).map(Number))].filter(x=>x);
    for(const n of ['','1','2','3','4','5','6','7','8','9']){const e=num(F('放送回数|回数|話数|num_episodes',n).split(/[+＋]/)[0]),d=num(F('放送分|runtime',n))[0]||0;
      if(e.length===1&&e[0]<2000)out.push([e[0],d>=3&&d<=240?d:0,[...new Set(F('放送期間|放送開始|first_aired',n).match(/(?:19|20)\d\d/g)||[])]])}}
  return out}
// Of those, the one for the year the title says, or the only one.
function tvPick(bs,ys){const near=bs.filter(b=>b[2].some(y=>ys.includes(y)));return near.length===1?near[0]:bs.length===1&&(!ys.length||!bs[0][2].length)?bs[0]:null}
async function tvLen(h){const t=String(h.t||'').normalize('NFKC').trim();let id=h.wid||h.id,sub=h.sub;
  if(!/^Q\d+$/.test(id||'')){const l=(await wdSearch(t,1)).filter(x=>x.y==='Drama'&&nmKey(x.t)===nmKey(t));if(l.length!==1)return null;id=l[0].id;sub=l[0].sub}
  const it=((await(await lkFetch('wiki','https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims|sitelinks&sitefilter=jawiki|enwiki&ids='+id)).json()).entities||{})[id]||{},V=p=>((it.claims||{})[p]||[]).filter(c=>c.rank!=='deprecated'&&(c.mainsnak||{}).datavalue).map(c=>c.mainsnak.datavalue.value);
  const ys=String(sub||'').match(/(?:19|20)\d\d/g)||[],E=V('P1113').map(v=>+v.amount).filter(x=>x>0),D=V('P2047').map(v=>Math.round(+v.amount*(FL_UNIT[String(v.unit).split('/').pop()]||0))).filter(x=>x>=3&&x<=240);
  for(const l of ['ja','en']){const s=((it.sitelinks||{})[l+'wiki']||{}).title;if(!s)continue;const p=((await nmApi(l,{titles:s,prop:'revisions',rvprop:'content',rvslots:'main'}).catch(()=>({}))).pages||[])[0],
      b=p&&tvPick(tvBoxes((((p.revisions||[])[0]||{}).slots||{main:{}}).main.content),ys);if(b)return{e:b[0],d:b[1]||D[0]||0,src:'Wikipedia'}}
  return E.length===1?{e:E[0],d:D[0]||0,src:'Wikidata'}:null}
const tvSay=x=>({m:x.e*(x.d||45),how:`${x.e} episode${x.e===1?'':'s'} × ${x.d?x.d:'about 45'} min, from ${x.src}`});
// How long a whole show is: its episodes times one episode's length, counted like Add finished titles as a list does (finlist.js): AniList for an
// anime, Wikipedia for a drama, then Apple TV's episode count and about 45 minutes each. A looked-up show only counts when its name is the same, or the same with a season after it. 0 when it isn't found.
async function showLen(h,y){const t=String(h.t||'').normalize('NFKC').trim(),own=nmKey(t);if(!own)return{m:0};let e=0,d=0;
  if(y==='Anime'){if(h.dur){e=h.eps;d=h.dur}else{const m=(await alSearch(h.t,'ANIME')).find(x=>x.y==='Anime'&&x.names.some(n=>nmKey(n)===own));if(m){e=m.eps;d=m.dur||24}}
    return e?{m:e*d,how:`${e} episode${e===1?'':'s'} × ${d} min, from AniList`}:{m:0}}
  e=h.tn||0;if(!e){const w=await tvLen(h).catch(()=>null);if(w)return tvSay(w);const x=(await itSearch(t,'tvSeason')).find(x=>{const n=x.t.normalize('NFKC');return x.tn&&(nmKey(n)===own||n.startsWith(t)&&/^[^\p{L}\p{N}]/u.test(n.slice(t.length)))});if(x)e=x.tn}
  return e?{m:e*45,how:`${e} episode${e===1?'':'s'} × about 45 min, from Apple TV`}:{m:0}}
// ---------- how many volumes a series has ----------
// AniList has no count for a series that's still running, so the number out so far comes from the box of facts on its Japanese Wikipedia page
// (巻数 = 既刊43巻). Only a page with the same name counts, and only its own box, not a spin-off's. Null when nothing is sure (a series in parts,
// each numbered from 1), and the person types it. run: it's still going.
function mvBox(tx,y,own){tx=String(tx||'').normalize('NFKC').replace(/<!--[\s\S]*?-->/g,'').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,'');const F=(b,k)=>((b.match(new RegExp('\\|\\s*'+k+'\\s*=([\\s\\S]*?)(?=\\n\\s*\\||\\n\\s*\\}\\})'))||[])[1]||'').trim();
  for(const b of tx.split(/\{\{\s*(?=Infobox)/i)){if(!new RegExp('^Infobox animanga/'+(y==='Novel'?'Novel':'Manga')+'\\b','i').test(b))continue;const t=F(b,'タイトル').replace(/<[^>]*>|'{2,}/g,'');if(t&&nmKey(t)!==own)continue;
    const v=F(b,'巻数'),m=v.match(/(\d{1,3})\s*巻/);if(!m||!+m[1]||/第\s*[\d一二三四五]+\s*[部期]/.test(v))return null;return{n:+m[1],run:/既刊\s*$/.test(v.slice(0,m.index))}}
  return null}
async function serVols(h){const b=String(h.t||'').trim(),own=nmKey(b);if(!own||!NM_JA.test(b)&&!/^[\x20-\x7e]+$/.test(b))return null;const ts=[...new Set([b,b.normalize('NFKC')])].flatMap(t=>[t+' (漫画)',t]).filter(t=>!/[|#<>[\]{}]/.test(t));if(!ts.length)return null;
  const q=await nmApi('ja',{titles:ts.join('|'),prop:'revisions',rvprop:'content',rvslots:'main',rvsection:0}),ps=(q.pages||[]).filter(p=>p.revisions&&nmKey(nmBare(p.title))===own).sort((a,b)=>/漫画/.test(b.title)-/漫画/.test(a.title));
  for(const p of ps){const r=mvBox((((p.revisions[0]||{}).slots||{}).main||{}).content,h.y,own);if(r)return r}return null}
// Movie and TV posters from the Apple TV / iTunes store in Japan (no key needed). Wikipedia's API leaves out most posters, since they aren't free images.
async function itSearch(q,ent){const j=await(await fetch('https://itunes.apple.com/search?media='+(ent==='tvSeason'?'tvShow':'movie')+'&entity='+ent+'&limit=8&country=jp&lang=ja_jp&term='+encodeURIComponent(q))).json();
  return(j.results||[]).map(x=>({t:ent==='tvSeason'?x.collectionName:x.trackName,y:ent==='tvSeason'?'Drama':'Movie',c:(x.artworkUrl100||'').replace(/\/\d+x\d+bb\./,'/600x600bb.'),src:'Apple TV',len:ent==='movie'?Math.round((x.trackTimeMillis||0)/60000):0,tn:ent==='tvSeason'&&x.trackCount||0,sub:[ent==='tvSeason'?'TV':'Movie',(x.releaseDate||'').slice(0,4)].filter(Boolean).join(' · ')})).filter(x=>x.t&&x.c)}
// Visual novels from VNDB (free, no key). Only covers VNDB rates as safe are used.
async function vnSearch(q){const r=await fetch('https://api.vndb.org/kana/vn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filters:['search','=',q],fields:'title,alttitle,olang,released,image.url,image.sexual,image.violence',results:8,sort:'searchrank'})});if(!r.ok)throw new Error('vndb');const j=await r.json();
  return(j.results||[]).map(v=>({t:v.alttitle||v.title,alt:v.title,jp:v.olang==='ja',y:'Game',c:v.image&&v.image.sexual<1&&v.image.violence<2?v.image.url:'',src:'VNDB',sub:['Visual novel',(v.released||'').slice(0,4),v.alttitle&&v.alttitle!==v.title?v.title:''].filter(Boolean).join(' · ')})).filter(x=>x.t)}
async function podSearch(q){const j=await(await fetch('https://itunes.apple.com/search?media=podcast&entity=podcast&limit=5&country=jp&term='+encodeURIComponent(q))).json();
  return(j.results||[]).map(x=>({t:x.collectionName,y:'Podcast',c:x.artworkUrl600||x.artworkUrl100,eps:x.trackCount||0,src:'Apple Podcasts',sub:['Podcast',x.trackCount?x.trackCount+' episodes':'',x.artistName].filter(Boolean).join(' · ')}))}
async function ytLookup(u){const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(u));if(!r.ok)return[];const j=await r.json();
  return[{t:j.author_name||j.title,y:'YouTube',c:j.thumbnail_url,src:'YouTube',sub:'YouTube channel · from the video "'+(j.title||'')+'"'},{t:j.title,y:'YouTube',c:j.thumbnail_url,src:'YouTube',sub:'Just this video · '+(j.author_name||'')}]}
async function gbSearch(q){const r=await fetch('https://www.googleapis.com/books/v1/volumes?maxResults=8&printType=books&q='+encodeURIComponent(q)+(GB_KEY?'&key='+GB_KEY:''));if(!r.ok)throw new Error('books '+r.status);const j=await r.json();
  return(j.items||[]).map(it=>{const v=it.volumeInfo||{},ids=v.industryIdentifiers||[],isbn=(ids.find(i=>i.type==='ISBN_13')||ids[0]||{}).identifier,comic=(v.categories||[]).some(c=>/comic|graphic|manga/i.test(c));
    return{t:[v.title,v.subtitle].filter(Boolean).join(' '),y:comic?'Manga':'Novel',c:amz(isbn)||(v.imageLinks&&(v.imageLinks.thumbnail||'').replace('http:','https:')),thumb:v.imageLinks&&(v.imageLinks.thumbnail||'').replace('http:','https:'),isbn,pages:v.pageCount||0,src:'Google Books',one:true,sub:[comic?'Manga volume':'Book',v.pageCount?v.pageCount+' pages':'',(v.authors||[])[0]].filter(Boolean).join(' · ')}}).filter(x=>x.t)}
// Type chips in Add a title: search only the sources for that type, and show only that type. The last choice is remembered.
const ATY=[['all','All'],['manga','Manga'],['book','Books'],['anime','Anime series'],['movie','Movies'],['show','Dorama'],['game','Games'],['web','YouTube and podcasts']];
const ATYOK={manga:['Manga'],book:['Novel','Graded reader'],anime:['Anime'],movie:['Movie'],show:['Drama'],game:['Game'],web:['YouTube','Podcast']},ATYDEF={manga:'Manga',book:'Novel',anime:'Anime',movie:'Movie',show:'Drama',game:'Game',web:'YouTube'};
let atyPick='all';try{atyPick=localStorage.getItem(STORE+'-aty')||'all'}catch(e){}
// + Add is one sheet: search for a title to track (time logged to something read or watched anywhere), or, under it, read a file
// in Tsumiage (it gets a card in Now too), and last, add finished titles as a list. Both hide while a search shows results.
$('libAdd').onclick=()=>libAddSearch({files:true});
// The search itself. f: a chip's key, or 'series' (anime and dorama). live: false once the answer isn't wanted anymore, and then it gives null. bad: AniList didn't answer.
async function ttSearch(q,f,live=()=>true){const yt=/(?:youtube\.com\/|youtu\.be\/)/i.test(q),on=(...ks)=>f==='all'||ks.includes(f)||f==='series'&&(ks.includes('anime')||ks.includes('show')),z=()=>[];
  // AniList didn't answer: the note under an empty search says so, not that the title doesn't exist.
  let alBad=false;const az=()=>{alBad=true;return[]};
  const gmP=!yt&&on('game')?gmSearch(q).catch(z):[];
  // With Games picked, the page search is only needed when no game has the name typed.
  const nearP=yt||!on('book','movie','show','game')?[]:f==='game'?gmP.then(g=>g.some(h=>h.n>2)?[]:nearSearch(q,f)).catch(z):nearSearch(q,f==='series'?'show':f).catch(z);
  const parts=yt?[await ytLookup(q).catch(z)]:await Promise.all([
    on('manga','book')?alSearch(q,f==='all'?null:'MANGA').catch(az):on('anime','movie')?alSearch(q,'ANIME').catch(az):[],
    on('manga','book')?gbSearch(q).catch(z):[],on('web')?podSearch(q).catch(z):[],on('book','movie','show')?wdSearch(q).catch(z):[],
    on('movie')?itSearch(q,'movie').catch(z):[],on('show')?itSearch(q,'tvSeason').catch(z):[],on('game')?vnSearch(q).catch(z):[]]);
  let near=await nearP;const gm=await gmP;if(!live())return null;
  // Romaji or English search: if any source found the Japanese title, look that up in Google Books too, so the Japanese edition shows.
  const JPS=/[\u3040-\u30ff\u4e00-\u9fff]/;if(!yt&&!JPS.test(q)&&on('manga','book')){const jt=[...new Set(parts.flat().map(h=>h.t).filter(t=>t&&JPS.test(t)))].slice(0,2);
    if(jt.length){const more=await Promise.all(jt.map(t=>gbSearch(t).catch(z)));if(!live())return null;parts.push(...more)}}
  let all=parts.flat();
  // Under All, the closest games join the near matches, in place of the ones Wikidata's own lookup gave.
  if(f==='all'&&gm.length){all=all.filter(h=>h.y!=='Game'||h.src!=='Wikipedia');near=gm.filter(h=>h.n>1).slice(0,3).map(h=>({...h,gm:true})).concat(near.filter(h=>!gm.some(g=>g.wid===h.wid&&h.y==='Game')))}
  const seen=new Set();all=all.filter(h=>{const k=(h.t||'').replace(/\s+/g,'')+'|'+(h.isbn||h.src);if(seen.has(k))return false;seen.add(k);return true});
  // Japanese titles first, then titles that contain the words searched for, then the rest, keeping each source's own order.
  const qw=q.toLowerCase().split(/\s+/).filter(w=>w.length>2);const sc=h=>(JPS.test(h.t||'')?2:0)+(qw.some(w=>(h.t||'').toLowerCase().includes(w))?1:0);
  all=all.map((h,i)=>[h,i]).sort((a,b)=>sc(b[0])-sc(a[0])||a[1]-b[1]).map(x=>x[0]);if(!yt)all=f==='game'?gmMerge(q,gm,near,all):nmMerge(q,all,near);if(!yt&&f==='all')all=nmClose(q,all,near);
  return{hits:all.filter(h=>yt||f==='all'||(f==='series'?['Anime','Drama']:ATYOK[f]||[]).includes(h.y)),bad:alBad}}
// o.pick: from a player's title menu (addhere.js). A tap on a result hands it over, and the type picked doesn't become + Add's own. o.q: filled in. o.then: once it's closed.
function libAddSearch(o={}){let own=o.ty||'all',man=false;const ty=()=>o.pick?own:atyPick;const sh=lsheet(`<h3>${o.files?'Add':'Track a title'}<button class="x" data-close aria-label="Close">×</button></h3><div class="lchips" id="aty" style="margin:0 0 10px">${ATY.map(([k,l])=>`<button data-ty="${k}" aria-pressed="${k===ty()}">${l}</button>`).join('')}</div><input id="lq" placeholder="Search manga, books, anime, movies, dorama, games, podcasts" autocomplete="off" aria-label="Search for a title"><p class="mute small" style="margin:6px 0 0">For a YouTube channel, paste a link to one of its videos. For a film or show, an IMDb link works too.</p><div id="lrs" aria-live="polite"></div><button class="textbtn" id="lman" style="margin-top:10px;color:var(--pur)">Can't find it? Add it yourself</button>${o.files?rdFileRow()+'<button type="button" class="textbtn" id="lfin" style="margin-top:14px;color:var(--pur)">Add finished titles as a list</button>':''}`,
  (e,close)=>{if(o.files&&rdFileGo(e.target.closest('button'),close))return;if(e.target.id==='lfin'){close();return flOpen()}const tb=e.target.closest('[data-ty]');if(tb){own=tb.dataset.ty;if(!o.pick){atyPick=own;try{localStorage.setItem(STORE+'-aty',own)}catch(e){}}sh.el.querySelectorAll('[data-ty]').forEach(b=>b.setAttribute('aria-pressed',b===tb));sh.el.querySelector('#lq').focus();return run()}
    if(e.target.id==='lman'){const v=sh.el.querySelector('#lq').value.trim();man=true;close();return addPick({t:imIs(v)?'':v,y:ATYDEF[ty()]||'Manga',src:'',manual:true},o)}const b=e.target.closest('.lres');if(b){const h=hits[+b.dataset.i];close();if(o.pick)o.pick(h);else addPick(h)}},()=>{if(o.then&&!man)o.then()});
  let hits=[],tm,seq=0;const rs=sh.el.querySelector('#lrs');
  const show=none=>{rs.innerHTML=hits.length?hits.map((h,i)=>`<button class="lres" data-i="${i}">${coverHTML(h.t,h.c)}<span><b>${esc(h.t)}</b><span class="lsrc">${h.src}</span><br><span class="mute small">${esc(h.sub||h.y)}</span></span></button>`).join(''):none};
  const run=async()=>{const q=sh.el.querySelector('#lq').value.trim(),my=++seq,lf=sh.el.querySelector('#lfiles'),lfin=sh.el.querySelector('#lfin');if(lf)lf.hidden=q.length>=2;if(lfin)lfin.hidden=q.length>=2;if(q.length<2){rs.innerHTML='';hits=[];return}rs.innerHTML='<p class="mute small">Searching…</p>';
    const im=imIs(q);if(im){let r;try{r=await imdbFind(q)}catch(e){r={msg:'Couldn\'t look up that link. Check your connection and try again.'}}if(my!==seq)return;hits=r.hit?[r.hit]:[];return show(`<p class="mute small">${esc(r.msg||'')}</p>`)}
    const yt=/(?:youtube\.com\/|youtu\.be\/)/i.test(q),f=ty(),JPS=/[\u3040-\u30ff\u4e00-\u9fff]/,r=await ttSearch(q,f,()=>my===seq);if(!r)return;hits=r.hits;const alBad=r.bad;
    show(yt?`<p class="mute small">YouTube didn't give a title for that link. Try another video from the same channel, or add it yourself.</p>`:alBad?`<p class="mute small">The search isn't answering right now. Try again in a minute, or add it yourself.</p>`:`<p class="mute small">Nothing found${f==='all'?'':' under '+ATY.find(x=>x[0]===f)[1]}. ${!JPS.test(q)?'Try the Japanese title':f==='all'?'Check the spelling':'Try All'}, or add it yourself.</p>`)};
  sh.el.querySelector('#lq').oninput=()=>{clearTimeout(tm);tm=setTimeout(run,450)};if(o.q){sh.el.querySelector('#lq').value=o.q;run()}}
// o.pick, o.then: for a player, as in libAddSearch. The title goes into Now, so there's no choice of finished.
function addPick(h,o={}){const done=o.pick;let stt='now',scope=h.one?'one':'series';const isSeriesManga=h.y==='Manga'&&!h.one&&!h.manual;
  const sh=lsheet(`<h3>${h.manual?'Add it yourself':esc(h.t)}<button class="x" data-close aria-label="Close">×</button></h3>
   ${h.manual?`<input id="at" placeholder="Title" value="${esc(h.t||'')}" aria-label="Title" style="margin-bottom:10px">`:`<div class="lhead">${coverHTML(h.t,h.c)}<div class="small mute">${esc(h.sub||h.y)}<br>From ${esc(h.src)}</div></div>`}
   <div class="lform2"><label>Type<select id="ay">${tyOpts(h.y)}</select></label></div>
   <div class="lopt" id="ao1"${done?' hidden':''}><button data-s="now" aria-pressed="true">Reading or watching it now</button><button data-s="lib" aria-pressed="false">Save it for later<small>Goes to My library</small></button><button data-s="done" aria-pressed="false">I finished it</button></div>
   <div class="lopt" id="ao2"${isSeriesManga?'':' hidden'}><button data-c="series" aria-pressed="true">The whole series<small id="aovn">Count volumes${h.vols?', '+h.vols+' in all':''}</small></button><button data-c="one" aria-pressed="false">One volume<small>Count pages in that volume</small></button></div>
   <div id="adp" hidden>${dpick('ad','','day')}
     <label class="chkrow"><input type="checkbox" id="atc"><span>Add its time</span></label>
     <div id="atb" class="atb" hidden><input id="atl" placeholder="1:30" autocomplete="off" aria-label="How long it is" aria-describedby="ath atn"><p class="small mute" id="ath"></p><p class="small mute" id="atn" aria-live="polite"></p></div></div>
   <div class="lform2" id="aw"></div>
   <button class="prim" id="ago" style="width:100%;margin-top:14px">Add</button>`,
  (e,close)=>{const s=sh.el;const b=e.target.closest('[data-s],[data-c]');if(b){if(b.dataset.s)stt=b.dataset.s;if(b.dataset.c)scope=b.dataset.c;return upd()}
    if(e.target.id!=='ago')return;const t=h.manual?s.querySelector('#at').value.trim():h.t,y=s.querySelector('#ay').value;if(!t){s.querySelector('#at').focus();return}
    const vol=s.querySelector('#avn'),title=scope==='one'&&isSeriesManga?`${t} ${parseInt(vol&&vol.value,10)||1}`:t;
    if(stt==='done'){const d=dpickVal(s.querySelector('#ad')),m={};if(h.c)m.c=h.c;const p=parseInt((s.querySelector('#ap')||{}).value,10);if(p>0)m.p=p;if(isSeriesManga&&scope==='series')m.s=t;
      const mins=s.querySelector('#atc').checked?atRead():0;if(mins==null)return;if(mins)m.min=mins;
      const fe=[d,y,title,...(Object.keys(m).length?[m]:[])];st.finished.push(fe);st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);close();if(!mins)banner(`Added ${title} to Finished.`);
      // Its time: on the title, and with an exact day in that day's log too, as a session of its own. Undo takes back the title and the time.
      else{const c=atCat(y),ss=atDay(d)?ssLog(c,mins,{d,t:title,src:'By hand',past:true}):null;banner('');
        undoBar(`Added ${title} to Finished${ss?`, and ${hm(mins)} of ${ANM[c]} on ${finLabel(d)}`:` with ${hm(mins)}`}.`,()=>{let i=st.finished.indexOf(fe);if(i<0)i=st.finished.findIndex(f=>f[2]===title&&f[1]===fe[1]&&f[0]===fe[0]);if(i>=0)st.finished.splice(i,1);if(ss)ssEdit(ss[0],{del:1})})}
      refresh();return confetti(center(),60,1.2)}
    const u=s.querySelector('#au').value,open=y==='YouTube'||y==='Podcast'||u==='none',v=parseInt(s.querySelector('#av').value,10)||0;if(!(v>0)&&!open){s.querySelector('#av').classList.add('bad');s.querySelector('#av').focus();return}
    const it={t:title,y,v,r:0};if(u!==defU(y))it.u=u;if(h.c)it.c=h.c;if(h.lv)it.lv=h.lv;if(isSeriesManga&&scope==='one')it.s=t;{const b=done&&st.bc.find(b=>b.t===title);if(b)delete b.st;else st.bc.unshift(it)}if(stt==='now')nlSet(title);close();banner(`Added ${title} to ${stt==='now'?'Now':'My library'}.`);if(!done)nlGo(stt);refresh();if(done)done(title)},o.then);
  // Add its time: off until it's ticked. A film's or show's length is looked up the first time, and typed over or typed in if it isn't found.
  const Q=i=>sh.el.querySelector(i),AT='Minutes or hours: 45, 1:30 or 1.5h',atCat=y=>['book','manga','game'].includes(KIND(y))?2:1,atDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=key(today());let atGot={},atAuto='',atY='';
  const atSay=(t,bad)=>{Q('#ath').textContent=t;Q('#ath').classList.toggle('err',!!bad);Q('#atl').classList.toggle('bad',!!bad)};
  const atNote=()=>{const y=Q('#ay').value,d=dpickVal(Q('#ad')),c=atCat(y),v=dayV(d),on=[1,2,0].filter(i=>v[i]);
    Q('#atn').textContent=!atDay(d)?d>key(today())?'That day hasn\'t come yet, so the time shows on the title only.':'With no exact day, the time shows on the title only.'
      :`Counts as ${ANM[c]} on ${finLabel(d)}.${on.length?` That day already has ${on.map(i=>hm(v[i])+' of '+ANM[i]).join(' and ')}.${v[c]?' If that was this title, it would count twice.':''}`:''}`;Q('#atn').classList.toggle('mute',!(atDay(d)&&v[c]))};
  // The time typed, or null when it can't be used (the box says why).
  const atRead=()=>{const raw=Q('#atl').value.trim(),m=toMin(raw),d=dpickVal(Q('#ad'));if(m>0&&!(m>1440&&atDay(d)))return m;
    atSay(!raw?'Type how long it is, or untick Add its time.':m>1440?'That\'s more than one day. Pick Month or Year only to keep it on the title.':`Could not read "${raw}". Try 45, 1:30 or 1.5h.`,true);Q('#atl').focus();return null};
  const atShow=()=>{try{Q('#ago').scrollIntoView({block:'nearest'})}catch(e){}};// the Add button stays in view under it
  const atOpen=async()=>{const on=Q('#atc').checked,l=Q('#atl');Q('#atb').hidden=!on;if(!on)return;atNote();atShow();const y=Q('#ay').value,film=y==='Movie'&&(h.len||h.wid||h.id),show=!h.manual&&(y==='Anime'||y==='Drama');
    if(atAuto&&l.value===atAuto&&atY!==y)l.value=atAuto='';atY=y;if(!film&&!show){atSay(AT);if(!l.value)l.focus();return}
    if(l.value)return;if(!atGot[y]){atSay('Looking up its length…');atGot[y]=(film?filmLen(h):showLen(h,y)).catch(()=>({m:0,off:true}))}const g=await atGot[y];if(g.off)atGot[y]=null;if(!sh.el.isConnected||l.value||Q('#ay').value!==y)return;
    if(g.m){l.value=atAuto=hm(g.m);atSay(g.how?`${g.how}. You can change it.`:`Its length on ${g.src}. You can change it.`)}else atSay(`Couldn't find its length. ${AT}`);atShow()};
  Q('#atc').onchange=atOpen;Q('#atl').oninput=()=>atSay(AT);Q('#ad').addEventListener('change',atNote);Q('#ad').addEventListener('click',()=>setTimeout(atNote,0));
  const upd=()=>{const s=sh.el,y=s.querySelector('#ay').value;s.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===stt));s.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===scope));
    s.querySelector('#ao2').hidden=!(isSeriesManga&&y==='Manga');const one=scope==='one'&&isSeriesManga;
    // Divisible parts by type: manga series and light novel series count volumes; one book or volume counts pages; anime, dramas and podcasts count episodes; YouTube counts videos; movies and games only collect time.
    const u=one||h.one&&(h.pages||y==='Manga'||y==='Novel'||y==='Graded reader')?'pages':y==='Manga'||(y==='Novel'&&h.series&&!h.one)?'vols':defU(y),len=one?'':u==='pages'?(h.pages||''):u==='eps'?(h.eps||''):u==='vids'?'':(h.vols||'');
    s.querySelector('#aw').innerHTML=(one?`<label>Which volume?<input id="avn" inputmode="numeric" value="1"></label>`:'')+(stt==='done'?`${u==='pages'?`<label>Pages (optional)<input id="ap" inputmode="numeric" value="${len}"></label>`:''}`
      :`<label>Track progress by<select id="au">${(o=>(o.includes(u)?o:[u,...o]))(unitsFor(y,u!=='vols')).map(k=>`<option value="${k}"${k===u?' selected':''}>${ULAB(k)}</option>`).join('')}</select></label><label id="avl"${u==='none'?' hidden':''}>${y==='YouTube'||y==='Podcast'?'Total (optional)':`How many ${W[u]}?`}<input id="av" inputmode="numeric" value="${y==='YouTube'||y==='Podcast'?'':len}"></label>`);
    const au=s.querySelector('#au');if(au)au.onchange=()=>{s.querySelector('#avl').hidden=au.value==='none';if(!(y==='YouTube'||y==='Podcast')&&au.value!=='none')s.querySelector('#av').previousSibling.textContent='How many '+W[au.value]+'?'};
    s.querySelector('#adp').hidden=stt!=='done';s.querySelector('#ago').textContent=stt==='done'?'Add to Finished':stt==='lib'?'Add to My library':'Add to Now'};
  sh.el.querySelector('#ay').onchange=()=>{upd();atOpen()};dpickInit(sh.el);upd();
  // A series with no count yet: looked up once, and put in the box unless a number was typed there first.
  if(h.series&&!h.vols&&!h.one&&(h.y==='Manga'||h.y==='Novel'))serVols(h).then(r=>{if(!r||!sh.el.isConnected)return;h.vols=r.n;const o=sh.el.querySelector('#aovn'),v=sh.el.querySelector('#av'),u=sh.el.querySelector('#au');if(o)o.textContent=`Count volumes, ${r.n} ${r.run?'so far':'in all'}`;if(v&&!v.value&&u&&u.value==='vols'){v.value=r.n;v.classList.remove('bad')}}).catch(()=>{})}

// Practice tests: scores typed as "got / out of" per section. Real JLPT scores are scaled, so the estimate converts each
// section's percentage to the exam's 0-60 (or 0-120) scale and compares it with the pass marks. It is a rough guide only.
const MOCK={N1:{pass:100,sec:[['Vocabulary and grammar',60],['Reading',60],['Listening',60]]},N2:{pass:90,sec:[['Vocabulary and grammar',60],['Reading',60],['Listening',60]]},
  N3:{pass:95,sec:[['Vocabulary and grammar',60],['Reading',60],['Listening',60]]},N4:{pass:90,sec:[['Vocabulary, grammar and reading',120],['Listening',60]]},N5:{pass:80,sec:[['Vocabulary, grammar and reading',120],['Listening',60]]}};
function mockEst(x){const L=MOCK[x.lv];if(!L)return null;const sc=L.sec.map(([n,mx],i)=>{const g=x.s[i]||[0,0];return g[1]>0?Math.round(g[0]/g[1]*mx):null});
  if(sc.some(v=>v==null))return null;const tot=sc.reduce((a,b)=>a+b,0);const low=sc.map((v,i)=>v<Math.round(L.sec[i][1]*19/60));
  const ok=tot>=L.pass&&!low.some(Boolean);return{sc,tot,low,ok,close:!ok&&tot>=L.pass-12&&!low.some(Boolean)}}
function mockDraw(){const el=$('mockList');if(!el)return;const a=(st.mock||[]).slice().sort((p,q)=>p.d<q.d?1:-1);
  if(!a.length){el.innerHTML='<p class="mute small" style="margin:0">No results yet.</p>';return}
  const last=a[0].lv,trend=a.filter(x=>x.lv===last).slice(0,8).reverse().map(mockEst).filter(Boolean);
  let svg='';if(trend.length>1){const W=280,H=60,mx=180,px=i=>8+i*(W-16)/(trend.length-1),vs=trend.map(e=>e.tot).concat(MOCK[last].pass),lo=Math.max(0,Math.min(...vs)-10),hi=Math.min(180,Math.max(...vs)+10),py=v=>H-6-((v-lo)/(hi-lo||1))*(H-12),pl=py(MOCK[last].pass);
    svg=`<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${last} practice test trend"><line x1="0" x2="${W}" y1="${pl}" y2="${pl}" stroke="var(--line2)" stroke-dasharray="3 3"/><polyline fill="none" stroke="var(--acc)" stroke-width="2" points="${trend.map((e,i)=>px(i)+','+py(e.tot)).join(' ')}"/>${trend.map((e,i)=>`<circle cx="${px(i)}" cy="${py(e.tot)}" r="3" fill="var(--acc)"/>`).join('')}</svg><p class="mute small" style="margin:2px 0 8px">${last} over time. Dashed line: pass mark (${MOCK[last].pass}).</p>`}
  const row=x=>{const e=mockEst(x),L=MOCK[x.lv],when=parse(x.d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
    const tag=!e?'':e.ok?'Passing range':e.close?'Close':'Below passing';
    const secs=L.sec.map(([n],i)=>{const g=x.s[i]||[0,0];return `${n} ${g[0]}/${g[1]}${e&&e.low[i]?' (under the section minimum)':''}`}).join(' · ');
    return `<div class="mockrow"><div><b>${x.lv}</b> <span class="mute small">${when}</span>${e?` <span class="mtag${e.ok?' ok':''}">${tag}, about ${e.tot}/180</span>`:''}<br><span class="mute small">${esc(secs)}</span></div><button type="button" class="x" data-mdel="${st.mock.indexOf(x)}" aria-label="Remove this result">×</button></div>`};
  el.innerHTML=svg+a.slice(0,6).map(row).join('')+
    '<p class="mute small" style="margin:8px 0 0">Estimates are rough. The JLPT scales its scores, so a practice test percentage only approximates the result.</p>';
  el.querySelectorAll('[data-mdel]').forEach(b=>b.onclick=()=>{if(!confirm('Remove this result?'))return;st.mock.splice(+b.dataset.mdel,1);refresh()})}
function mockOpen(lvP){const lv0=lvP||((st.mock||[]).slice(-1)[0]||{}).lv||'N3';
  const secs=lv=>MOCK[lv].sec.map(([n],i)=>`<label>${n}<span style="display:flex;gap:6px;align-items:center"><input data-g="${i}" inputmode="numeric" aria-label="${n} points" style="width:5em"> of <input data-o="${i}" inputmode="numeric" aria-label="${n} possible" style="width:5em"></span></label>`).join('');
  const sh=lsheet(`<h3>Add a practice test<button class="x" data-close aria-label="Close">×</button></h3>
    <div class="lform2"><label>Date<input type="date" id="mD" value="${key(today())}"></label><label>Level<select id="mL">${Object.keys(MOCK).map(k=>`<option${k===lv0?' selected':''}>${k}</option>`).join('')}</select></label></div>
    <p class="mute small" style="margin:10px 0 6px">Type each section as points you got, out of points possible. Most practice tests show this on the answer page.</p>
    <div id="mS" style="display:grid;gap:8px">${secs(lv0)}</div><p id="mE" class="small" style="color:var(--red);margin:8px 0 0"></p><button class="prim" id="mSave" style="margin-top:12px;width:100%">Save</button>
`,
    (e,close)=>{if(e.target.id!=='mSave')return;const lv=sh.el.querySelector('#mL').value,d=sh.el.querySelector('#mD').value,n=MOCK[lv].sec.length,s=[];
      for(let i=0;i<n;i++){const g=parseFloat(sh.el.querySelector(`[data-g="${i}"]`).value),o=parseFloat(sh.el.querySelector(`[data-o="${i}"]`).value);
        if(!(o>0)||!(g>=0)||g>o){sh.el.querySelector('#mE').textContent='Check '+MOCK[lv].sec[i][0]+': points got should be between 0 and points possible.';return}s.push([g,o])}
      if(!d){sh.el.querySelector('#mE').textContent='Pick a date.';return}
      (st.mock=st.mock||[]).push({d,lv,s});close();refresh();banner('Saved your '+lv+' practice test.');if(typeof gkAfterMock==='function')gkAfterMock()});
  sh.el.querySelector('#mL').onchange=e=>{sh.el.querySelector('#mS').innerHTML=secs(e.target.value)}};
if($('mockAdd'))$('mockAdd').onclick=()=>mockOpen();
