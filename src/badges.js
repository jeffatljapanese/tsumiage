// ---------- Badges ----------
// Kinds that go up in levels. The pictures and their artists are in badgeart.js.
// st.bd holds what's been earned: {id: the day}, where the day is 0000-00-00 when it isn't known (earned before the app could tell). An id is the
// kind's letter and the level (h100). '_h', '_h2' and '_h3' mark that the page for things already done has been shown (bdMark).
// Ids no longer used stay in st.bd and are skipped (bdOk): the first title of each type (xManga, up to v473) and 1, 3 and 5 titles.
// A badge stays once it's earned, also when a count goes down later. Undoing the time or title that earned it the same day takes it back.
const bdK=n=>n>=1000?n/1000+'k':String(n),bdN=n=>n.toLocaleString('en-US');
// n: name on Stats. lv: levels. f: how a level reads. t: the same where the kind isn't shown next to it. s: the number on the badge.
// Reading and Listening levels sit between the Hours ones, so they rarely land on the same day.
const bdMed=(n,y,lv,one,many)=>({n,y,lv,f:x=>bdN(x)+' '+(x===1?one:many),t:x=>x===1?'First '+one:bdN(x)+' '+many,s:String}),bdLv=n=>'N'+(5-Math.floor(n/100));
const BADGES={
 h:{n:'Hours',lv:[1,5,10,25,50,100,150,200,250,300,400,500,750,1000,1500,2000,2500,3000,4000,5000],f:n=>bdN(n)+(n===1?' hour':' hours'),s:n=>n>=1000?bdK(n):n+'h'},
 d:{n:'Days',lv:[7,14,30,60,100,150,200,250,300,365,500,730,1000],f:n=>n===365?'1 year of days':n===730?'2 years of days':bdN(n)+' days',t:n=>bdN(n)+' days of study',s:n=>n+'d'},
 s:{n:'Streak',lv:[3,7,14,30,60,90,180,365],f:n=>n+'-day streak',s:String},
 r:{n:'Reading',lv:[5,20,40,75,125,250,500,1000],f:n=>bdN(n)+' hours',t:n=>bdN(n)+' hours of reading',s:n=>n>=1000?bdK(n):n+'h'},
 l:{n:'Listening',lv:[5,20,40,75,125,250,500,1000],f:n=>bdN(n)+' hours',t:n=>bdN(n)+' hours of listening',s:n=>n>=1000?bdK(n):n+'h'},
 f:{n:'All titles',lv:[10,15,20,25,30,40,50,75,100],f:n=>n+(n===1?' title':' titles'),t:n=>n+(n===1?' title finished':' titles finished'),s:String},
 w:{n:'Words',lv:[100,250,500,750,1000,1500,2000,2500,3000,4000,5000,6000,7000,8000,9000,10000,12500,15000,17500,20000,25000,30000],f:n=>bdN(n)+' words',s:bdK},
 k:{n:'Kanji',lv:[50,100,150,200,250,300,400,500,750,1000,1250,1500,1750,2000,2500,3000],f:n=>bdN(n)+' kanji',s:bdK},
 // Titles by medium: cards on the Finished shelf (y: their types), so a volume read in the app and a series added as one title each count once.
 M:bdMed('Manga',['Manga'],[1,10,25,50,100],'manga','manga'),N:bdMed('Novels',['Novel'],[1,3,10,25,50],'novel','novels'),
 G:bdMed('Graded readers',['Graded reader'],[1,10,25,50,100],'graded reader','graded readers'),A:bdMed('Anime series',['Anime'],[1,5,10,25,50],'anime series','anime series'),
 D:bdMed('Dorama',['Drama'],[1,3,5,10,25],'dorama','dorama'),V:bdMed('Movies',['Movie'],[1,5,10,25,50],'movie','movies'),P:bdMed('Games',['Game'],[1,3,5,10,20],'game','games'),
 Y:bdMed('YouTube and podcasts',['YouTube','Podcast'],[1,10,25,50,100],'video or podcast','videos and podcasts'),
 // Reading speed: characters a minute (bdSpeed). JLPT: how much of a level is known (bdJlpt); 25 is N5 25%, 125 is N4 25%, up to 495 for N1 95%.
 c:{n:'Speed',lv:[50,100,150,200,300,400],f:n=>n+' a minute',t:n=>n+' characters a minute',s:String},
 j:{n:'JLPT',lv:[0,1,2,3,4].flatMap(i=>[25,50,75,95].map(p=>i*100+p)),f:n=>n%100+'% of '+bdLv(n),s:n=>bdLv(n)+' '+n%100+'%'}};
const BDMED=Object.keys(BADGES).filter(k=>BADGES[k].y),BDG=[['Time',['h','d','s']],['Immersion',['r','l','c']],['Titles',['f',...BDMED]],['Collection',['w','k','j']]],BDALL=Object.values(BADGES).reduce((n,k)=>n+k.lv.length,0);
const bdOk=id=>!!BADGES[id[0]]&&BADGES[id[0]].lv.includes(+id.slice(1)),bdName=id=>(BADGES[id[0]].t||BADGES[id[0]].f)(+id.slice(1));
// Kinds added later have marks of their own, so what someone has already done in them goes on a quiet page too.
const bdMark=id=>id[0]==='j'?'_h3':id[0]==='c'||BADGES[id[0]].y?'_h2':'_h';
// A colored disc with a picture and the level under it. The colors go up the same way in every kind: teal, blue, purple, pink, gold.
const BDC=['#22807a','#2b6cb0','#7a4fb0','#c93a68','#f3b82f'],BDCR='#f4ead2',BDIN='#1b1838';
const bdPin=(d,box,c,t)=>{const z=.56*100/box,o=22,W=t?Math.max(38,t.length*10.2+16):0;return `<svg class="bdpin" viewBox="0 0 100 100" aria-hidden="true"><g><circle cx="50" cy="46" r="45" fill="${BDIN}" opacity=".22"/><circle cx="50" cy="46" r="44" fill="${c===4?'#fff3c4':BDCR}"/><circle cx="50" cy="46" r="40.5" fill="${BDC[c]}"/>
  <path transform="translate(${o} ${t?o-6:o-4}) scale(${+z.toFixed(4)})" fill="${c===4?'#3a2352':'#fff6e0'}" d="${d}"/></g>${t?`<rect x="${50-W/2}" y="77" width="${W}" height="22" rx="11" fill="${BDCR}" stroke="${BDIN}" stroke-opacity=".22"/><text x="50" y="94" text-anchor="middle" font-size="17" font-weight="800" fill="#1c2f4d">${t}</text>`:''}</svg>`};
const bdArt=id=>{const k=id[0],n=+id.slice(1),t=BADGES[k].s(n);if(k==='k'){const [,d,c]=BDKJ.find(a=>a[0]===n);return bdPin(d,100,c,t)}const [,p,c]=BDL[k].filter(a=>a[0]<=n).pop();return bdPin(BDA[p],512,c,t)};
// Hours with no day: the rough total typed in under Import, and past Steam hours (st.stp, steam.js). They count in all-time hours and Hours badges only.
const preOf=s=>(+s.pre||0)+Object.values(s.stp||{}).reduce((n,p)=>n+(+(p&&p.m)||0),0)/60;
// Words and kanji known from Tsumiage's own cards: acquired, or 3+ weeks apart. The badges use these or the number in Settings, whichever is higher.
// The same known cards give each JLPT level's percent.
function bdCards(){const w=new Set(),a=[];let k=0;for(const c of SR.cards.values()){if(c.x||!(c.sus===2||!c.sus&&c.q&&c.q.st===2&&(c.q.ivl||0)>=21))continue;a.push(c);if(c.t==='k')k++;else w.add(c.w)}return{w:w.size,k,a}}
// Reading speed: the average of the last 30 days, once there are 3 hours of reading on 7 different days. It uses the sessions that count toward speed
// on Stats (rsOk in speed.js), so short ones and skimming are out. Books and manga each have their own average, and the faster one counts.
const BDCS=3*3600,BDCD=7;
function bdSpeed(){const a=(st.rs||[]).filter(r=>r[1]>=rsSince(30)&&rsOk(r)),o={};for(const y of ['b','m']){const l=a.filter(r=>r[3]===y);o[y]={s:rsSum(l,4),d:new Set(l.map(r=>r[1])).size,c:rsCpm(l)};o[y].ok=o[y].s>=BDCS&&o[y].d>=BDCD}
  return{o,v:Math.max(0,...['b','m'].filter(y=>o[y].ok).map(y=>o[y].c))}}
// JLPT: the words and kanji of each level (dict/jlpt.json, tools/jlpt.py), loaded once there's a known card, then kept on the device. A word is known when
// a known card is for its dictionary entry, or has its spelling when the card has no entry. A kanji is known when its own card is, or a known word is written with it.
const BDJV='l1';let BDJ=null,bdJp=null,bdJw=false,bdJt=0;
function bdJload(){return BDJ?Promise.resolve(BDJ):bdJp||(bdJp=(async()=>{let v=null;try{v=await dIdb('readonly',o=>o.get('jlpt'))}catch(e){}
  if(!v||v.v!==BDJV){const r=await fetch('dict/jlpt.json?'+BDJV);if(!r.ok)throw new Error('jlpt '+r.status);const d=await r.json();v={v:BDJV,w:d.w,k:d.k};dIdb('readwrite',o=>o.put(v,'jlpt')).catch(()=>{})}
  const id=new Map(),sp=new Map(),kj=new Map(),n=[];v.w.forEach((s,i)=>{const l=s.split('|');n[i]=l.length+[...v.k[i]].length;l.forEach((x,j)=>{const [q,...f]=x.split(' '),o=i*1e4+j;q.split(',').forEach(y=>id.set(parseInt(y,36),o));f.forEach(y=>{if(!sp.has(y))sp.set(y,o)})})});
  v.k.forEach((s,i)=>{for(const c of s)kj.set(c,i)});return BDJ={id,sp,kj,n}})().catch(e=>{bdJp=null;throw e}))}
function bdJlpt(a){if(!BDJ)return null;const w=new Set(),k=new Set();for(const c of a){for(const x of c.w)if(BDJ.kj.has(x))k.add(x);if(c.t==='k')continue;const o=c.seq?BDJ.id.get(+c.seq):BDJ.sp.get(c.w);if(o!=null)w.add(o)}
  const g=BDJ.n.map(()=>0);for(const o of w)g[Math.floor(o/1e4)]++;for(const x of k)g[BDJ.kj.get(x)]++;return g.map((x,i)=>({k:x,n:BDJ.n[i],p:Math.floor(x/BDJ.n[i]*100)}))}
// Loads the levels, then takes in what they earn as quietly as the rest of opening. Until that's done, the page for things already done waits for it (bdShow).
function bdJgo(){if(BDJ||bdJw||bdJp||Date.now()-bdJt<6e4)return;bdJt=Date.now();bdJw=true;setTimeout(()=>{bdJw=false},9000);bdJload().then(()=>{const q=quiet;quiet=true;try{badges();save()}finally{quiet=q}}).catch(()=>{}).finally(()=>{bdJw=false;bdWait()})}
function badgeVals(){const s=series(),m=f=>s.reduce((p,x)=>p+f(x),0)/60,c=bdCards(),y={},x=bdSpeed();for(const k of BDMED)y[k]=st.finished.filter(f=>BADGES[k].y.includes(f[1])&&!finTb(f)).length;if(c.a.length)bdJgo();
  return{...y,c:x.v,cs:x.o,j:bdJlpt(c.a),h:m(tot)+preOf(st),r:m(x=>x.read),l:m(x=>x.lis),d:st.days.filter(r=>r[1]+r[2]+r[3]>0).length,s:st._best||0,w:Math.max(st.words||0,c.w),k:Math.max(st.kanji||0,c.k),f:st.finished.length}}
const bdHas=(k,n,v)=>k==='j'?!!v.j&&v.j[Math.floor(n/100)].p>=n%100:v[k]>=n;
function bdEarned(v){const a=[];for(const c in BADGES)for(const n of BADGES[c].lv)if(bdHas(c,n,v))a.push(c+n);return a}
// Up to v473 the first title of each type was a badge of its own. Its day carries over to the first level of its medium, once.
function bdCarry(bd){if(bd._c)return;for(const k of BDMED){const d=BADGES[k].y.map(y=>bd['x'+y]).filter(Boolean).sort()[0];if(d&&!bd[k+1])bd[k+1]=d}bd._c='0000-00-00'}
// Called on every redraw. New badges go in line (BDQ) and wait there; nothing shows from here while something is open.
// quiet: the app is opening, or a sync brought something in. On opening the first time with these badges, what's already done goes on one quiet page.
function badges(){const v=badgeVals(),bd=st.bd=st.bd||{},on=new Set(bdEarned(v)),day=key(today());bdCarry(bd);const nw=[...on].filter(id=>!bd[id]),past=id=>quiet&&!bd[bdMark(id)],P=nw.filter(past),N=nw.filter(id=>!past(id));
  for(const id in bd)if(bd[id]===day&&bdOk(id)&&!on.has(id)&&!/^[wkcj]/.test(id)){delete bd[id];bdDrop([id])}
  P.forEach(id=>{bd[id]='0000-00-00'});N.forEach(id=>{bd[id]=day});if(P.length)bdAdd(P,true);if(N.length){bdAdd(N,false);N.forEach(id=>{const m=bdMark(id);bd[m]=bd[m]||'0000-00-00'})}
  bdDraw(v)}
const bdGot=k=>BADGES[k].lv.filter(n=>(st.bd||{})[k+n]);
// The next badge of a kind, and how far along it is. For JLPT, the one that's closest: someone reading at N3 may have no N5 cards at all.
// When that's in another level than the badge shown, it says Next, so the count isn't read as the shown badge's.
function bdUpto(k,v,g){const K=BADGES[k];if(k!=='j'){const nx=K.lv.find(n=>!g.includes(n)&&n>(g[g.length-1]||0)),now=Math.floor(v[k]);return{nx,w:nx?Math.min(100,v[k]/nx*100):100,s:nx?`${bdN(Math.min(now,nx))} of ${bdN(nx)}`:bdN(now)}}
  const j=v.j||[0,0,0,0,0].map(()=>({p:0})),p=n=>j[Math.floor(n/100)].p/(n%100),nx=K.lv.filter(n=>!g.includes(n)).sort((a,b)=>p(b)-p(a)||a-b)[0];if(!nx)return{w:100,s:'All of them'};
  return{nx,w:Math.min(100,p(nx)*100),s:v.j&&g.length&&bdLv(g[g.length-1])!==bdLv(nx)?`Next: ${bdLv(nx)} ${nx%100}%<br>Now: ${Math.min(j[Math.floor(nx/100)].p,nx%100)}%`:v.j||!SR.cards.size?`${bdLv(nx)}: ${Math.min(j[Math.floor(nx/100)].p,nx%100)}% of ${nx%100}%`:'\u00a0'}}
let bdMore=false;
function bdDraw(v){const box=$('badges');if(!box)return;v=v||badgeVals();let sum=0;
  const tile=k=>{const g=bdGot(k),u=bdUpto(k,v,g);
    return `<button type="button" class="bdt${g.length?'':' no'}" data-bd="${k}">${bdArt(k+(g[g.length-1]||(k==='j'&&u.nx)||BADGES[k].lv[0]))}<b>${BADGES[k].n}</b><span class="bdb"><i style="width:${u.w.toFixed(0)}%"></i></span><small>${u.s}</small></button>`};
  // Titles shows the media with something finished. The others wait behind one button, so a new student isn't met by a wall of gray.
  const hid=BDMED.filter(k=>!v[k]&&!bdGot(k).length),show=a=>a.filter(k=>bdMore||!hid.includes(k));for(const k in BADGES)sum+=bdGot(k).length;
  const had=document.activeElement&&document.activeElement.id==='bdMore';
  box.innerHTML=BDG.map(([n,a])=>`<div class="bdg"><h4>${n}</h4><div class="bdr">${show(a).map(tile).join('')}</div>${n==='Titles'&&hid.length?`<button type="button" id="bdMore" aria-expanded="${bdMore}">${bdMore?'Fewer kinds':`${hid.length} more ${hid.length===1?'kind':'kinds'}`}</button>`:''}</div>`).join('');if(had&&$('bdMore'))$('bdMore').focus({preventScroll:true});if($('bdSum'))$('bdSum').textContent=`${sum} of ${BDALL}`}
// Under a badge on its sheet, only what the badge itself doesn't say: a speed is a minute's worth, and 365 days is a year.
const bdSay=(k,n)=>k==='c'||k==='d'&&(n===365||n===730);
// One kind: every level, and the day it was earned when that's known.
function bdOpen(k){const K=BADGES[k],v=badgeVals(),bd=st.bd||{},when=d=>{if(!d||d<'1000')return'';const x=parse(d);return x.toLocaleDateString('en-US',x.getFullYear()===today().getFullYear()?{month:'short',day:'numeric'}:{month:'short',day:'numeric',year:'numeric'})};
  // A first title's day is on the shelf already.
  const day=(id,n)=>K.y&&n===1&&st.finished.filter(f=>K.y.includes(f[1])&&!finTb(f)).map(f=>f[0]).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)).sort()[0]||bd[id];
  const li=n=>`<li class="${bd[k+n]?'':'no'}">${bdArt(k+n)}<span${bdSay(k,n)?'':' class="sr"'}>${K.f(n)}</span>${bd[k+n]?`<small>${when(day(k+n,n))}</small>`:'<span class="sr">Not yet</span>'}</li>`,ul=(a,c='')=>`<ul class="bdl${c}">${a.map(li).join('')}</ul>`,note=t=>`<p class="mute small bdnt">${t}</p>`;
  let top,body=ul(K.lv);
  if(k==='c'){const T=x=>x.ok?`${bdN(x.c)} a minute`:'not enough yet',o=v.cs,h=x=>`${hm(Math.round(x.s/60))} on ${x.d} ${x.d===1?'day':'days'}`;top=`Last 30 days. Books: ${T(o.b)}. Manga: ${T(o.m)}.`;
    body+=note(`Your average in characters a minute, in the app’s reader. It takes 3 hours of reading on 7 different days, in books or in manga. So far: ${h(o.b)} for books, ${h(o.m)} for manga. Sessions under 5 minutes and skimming don’t count. A badge you’ve earned stays, even when a harder book slows you down.`)}
  else if(k==='j'){top='How much of each level you know';const w=v.j||BDJ&&BDJ.n.map(n=>({k:0,n,p:0}));
    body=[0,1,2,3,4].map(i=>`<section class="bdjl"><h4>N${5-i}${w?` <b>${w[i].p}%</b><span>${bdN(w[i].k)} of ${bdN(w[i].n)}</span>`:''}</h4>${ul(K.lv.slice(i*4,i*4+4),' j4')}</section>`).join('')+note('Words and kanji together. A word is known when its card is acquired or its reviews are 3 weeks or more apart. A kanji is known when its own card is, or when you know a word written with it. Only cards in Tsumiage count.')
     +note('There’s no official JLPT list. These levels are Jonathan Waller’s.')}
  else top=K.f(Math.floor(v[k])).replace(/^1 year of days$/,'365 days').replace(/^2 years of days$/,'730 days')+(k==='s'?', your longest':k==='w'||k==='k'?' known':K.y?' finished':' so far');
  return lsheet(`<h3>${K.n}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">${top}</p>${body}`)}
// The JLPT sheet opens at once, and fills in its counts when the levels are here.
async function bdOpenJ(){const r=bdOpen('j');if(BDJ)return;try{await bdJload()}catch(e){const p=r.el.querySelector('.lsheet>p');if(p)p.textContent='Couldn’t load the level lists. Check your connection and open this again.';return}
  if(r.el.isConnected){badges();const n=bdOpen('j');r.el.replaceWith(n.el);r.close()}}
// ---------- Showing a new badge ----------
// It never interrupts: with a reader, player, review, drill or timer going, or a sheet open, new badges wait. They show once you're back on a normal
// page, which is when you've saved your time or closed your reviews, or the next time the app opens. The end of reviews and of a book show them on
// their own results instead (bdRow). The line is kept on the device, so closing the app doesn't lose it.
const BDQK=STORE+'-bq';let BDQ=(()=>{try{return JSON.parse(localStorage.getItem(BDQK))||[]}catch(e){return[]}})(),bdT=0,bdIdle=0,bdUp=Date.now();
const bdKeep=()=>{try{BDQ.length?localStorage.setItem(BDQK,JSON.stringify(BDQ)):localStorage.removeItem(BDQK)}catch(e){}};
function bdDrop(ids){BDQ=BDQ.filter(q=>!ids.includes(q[0]));bdKeep()}
// Badge alerts off (Settings > Theme and sound): nothing goes in line, so turning them back on doesn't bring old ones up. They're still kept in st.bd for Stats.
function bdClear(){BDQ=[];bdKeep()}
function bdAdd(ids,past){if(!gWinOn('bal')){if(st.bd)for(const m of ['_h',...ids.map(bdMark)])st.bd[m]=st.bd[m]||'0000-00-00';bdClear();return}for(const id of ids)if(!BDQ.some(q=>q[0]===id))BDQ.push([id,past?1:0]);bdKeep();bdWait();if(!quiet)wrHush=false;if(!quiet)setTimeout(()=>bdShow(),250)}
// What's open right now. A saved note that asks how closely someone listened counts too, since the answer can change the hours. bdBusy also counts a month's or year's invite (wrapped.js), so the two never come together.
const bdBusy=()=>bdOpenNow()||wrHolds();
function bdOpenNow(){try{return document.visibilityState!=='visible'||Date.now()-bdUp<2500||!!(sv||rd||mg||sc||sh||yt||gm||opN||opWait||tourOn||syncing||document.fullscreenElement||st.timer&&st.timer.start||pod&&(!pod.a.paused||(podT()||{}).dn)||gFsOn()||!$('p-kana').hidden&&kV.v!=='home'||
  !$('settings').hidden||!$('welcome').hidden||document.querySelector('.lscrim:not([hidden]),.dlk,.kncheer,.svlv,#undoBar:not([hidden]),#ycUndo:not([hidden])')||!$('dictOv').hidden)}catch(e){return true}}
// After something closes it waits until nothing has been open for a second, since a reader can still be on its way to its results.
function bdWait(){if(!bdT&&BDQ.length)bdT=setInterval(()=>{if(!BDQ.length){clearInterval(bdT);bdT=0;return}bdIdle=bdBusy()?0:bdIdle+1;if(bdIdle>=4)bdShow()},300)}
// The ones to picture: the highest of each kind, the rarest kinds first. The rest are counted.
function bdTop(ids){const m=new Map();for(const id of ids){const k=id[0],o=m.get(k);if(!o||+id.slice(1)>+o.slice(1))m.set(k,id)}
  const far=id=>BADGES[id[0]].y&&id.slice(1)==='1'?.3:BADGES[id[0]].lv.indexOf(+id.slice(1))/BADGES[id[0]].lv.length;return[...m.values()].sort((a,b)=>far(b)-far(a))}
const bdNext=id=>{const K=BADGES[id[0]],n=K.lv.find(x=>x>+id.slice(1));return n?'Next: '+K.f(n):'That\'s the last one'};
function bdTake(f){const a=BDQ.filter(f).filter(q=>bdOk(q[0])&&(st.bd||{})[q[0]]);BDQ=BDQ.filter(q=>!f(q));bdKeep();return a}
function bdShow(){if(!BDQ.length||bdBusy())return;const was=q=>q[1]&&(st.bd||{})[bdMark(q[0])];if(BDQ.some(q=>q[1])&&bdJw)return;
  // Another device has shown the page for things already done, so this one doesn't.
  if(BDQ.some(was)){bdTake(was);if(!BDQ.length)return}const old=BDQ.some(q=>q[1]);
  const a=bdTake(()=>true).map(q=>q[0]);if(!a.length)return;wrBd=true;for(const m of ['_h',...a.map(bdMark)])st.bd[m]=st.bd[m]||'0000-00-00';save();const past=old||a.length>6,top=bdTop(a),sh=top.slice(0,3),more=a.length-sh.length,one=a.length===1||sh.length===1&&!past;
  const r=lsheet(`<div class="bdrays" aria-hidden="true"></div><p class="bdjp" lang="ja">${past?'これまでの分':'バッジ獲得'}</p>
    <div class="bdgot n${sh.length}">${sh.map((id,i)=>`<div style="--i:${i}">${bdArt(id)}${sh.length>1?`<b>${bdName(id)}</b>`:''}</div>`).join('')}</div>
    <h2>${past?'New badges for what you’ve already done':one?bdName(sh[0]):`${a.length} new badges`}</h2><p class="mute small">${one&&!past?bdNext(sh[0]):more?`${more} more on the Stats tab`:'They’re all on the Stats tab'}</p>
    <button type="button" class="prim" data-close>Close</button>`,null,()=>bdHush());
  const el=r.el.firstChild;el.classList.add('bdpop');if(!calm&&!past)el.classList.add('mv');el.setAttribute('aria-label',one?'New badge: '+bdName(sh[0]):a.length+' new badges');el.tabIndex=-1;el.focus({preventScroll:true});
  if(past)return;bdSound(sh.length);setTimeout(()=>{if(el.isConnected)confetti(el.querySelector('.bdgot').getBoundingClientRect(),110,1.5)},330+(sh.length-1)*300)}
// For a results screen: the new badges as one row, or nothing. ring: no other sound is playing there, so the badge's own can.
function bdRow(ring){if(!BDQ.some(q=>!q[1]))return'';const a=bdTake(q=>!q[1]).map(q=>q[0]);if(!a.length)return'';const t=bdTop(a),o=t.slice(1,3).map(bdName),m=a.length-1-o.length;if(ring)bdSound(1);
  return `<div class="bdnb">${bdArt(t[0])}<span><b>New badge: ${bdName(t[0])}</b><small>${o.length?'And '+o.join(', ').replace(/^First/,'first').replace(/, First/g,', first')+(m>0?`, and ${m} more`:''):m>0?`And ${m} more on the Stats tab`:bdNext(t[0])}</small></span></div>`}
// ---------- The badge sound ----------
// The only place that asks for it. The badge jingle is with the others (jingle.js), which go by Jingles in Settings.
function bdSound(){if(typeof jingle==='function')jingle('badge')}
function bdHush(){if(typeof jHush==='function')jHush()}
(()=>{$('badges').onclick=e=>{const b=e.target.closest('[data-bd]');if(b)return b.dataset.bd==='j'?bdOpenJ():bdOpen(b.dataset.bd);if(e.target.closest('#bdMore')){bdMore=!bdMore;bdDraw()}};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){bdUp=Date.now();bdWait()}});
  // Cards load a moment after the rest. What they earn then was earned before, so it's taken in quietly like the rest of opening.
  SR.ready.then(()=>{const q=quiet;quiet=true;try{badges();save()}finally{quiet=q}bdWait()}).catch(()=>{})})();
