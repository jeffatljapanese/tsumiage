// ---------- Badges ----------
// Eight kinds that go up in levels, and one for the first title you finish of each type. The pictures and their artists are in badgeart.js.
// st.bd holds what's been earned: {id: the day}, where the day is 0000-00-00 when it isn't known (earned before the app could tell). An id is the
// kind's letter and the level (h100), or x and the title's type (xManga). '_h' marks that the page for things already done has been shown.
// A badge stays once it's earned, also when a count goes down later. Undoing the time or title that earned it the same day takes it back.
const bdK=n=>n>=1000?n/1000+'k':String(n),bdN=n=>n.toLocaleString('en-US');
// n: name on Stats. lv: levels. f: how a level reads. t: the same where the kind isn't shown next to it. s: the number on the badge.
// Reading and Listening levels sit between the Hours ones, so they rarely land on the same day.
const BADGES={
 h:{n:'Hours',lv:[1,5,10,25,50,100,150,200,250,300,400,500,750,1000,1500,2000,2500,3000,4000,5000],f:n=>bdN(n)+(n===1?' hour':' hours'),s:n=>n>=1000?bdK(n):n+'h'},
 d:{n:'Days',lv:[7,14,30,60,100,150,200,250,300,365,500,730,1000],f:n=>n===365?'1 year of days':n===730?'2 years of days':bdN(n)+' days',t:n=>bdN(n)+' days of study',s:n=>n+'d'},
 s:{n:'Streak',lv:[3,7,14,30,60,90,180,365],f:n=>n+'-day streak',s:String},
 r:{n:'Reading',lv:[5,20,40,75,125,250,500,1000],f:n=>bdN(n)+' hours',t:n=>bdN(n)+' hours of reading',s:n=>n>=1000?bdK(n):n+'h'},
 l:{n:'Listening',lv:[5,20,40,75,125,250,500,1000],f:n=>bdN(n)+' hours',t:n=>bdN(n)+' hours of listening',s:n=>n>=1000?bdK(n):n+'h'},
 f:{n:'Titles',lv:[1,3,5,10,15,20,25,30,40,50,75,100],f:n=>n+(n===1?' title':' titles'),t:n=>n+(n===1?' title finished':' titles finished'),s:String},
 w:{n:'Words',lv:[100,250,500,750,1000,1500,2000,2500,3000,4000,5000,6000,7000,8000,9000,10000,12500,15000,17500,20000,25000,30000],f:n=>bdN(n)+' words',s:bdK},
 k:{n:'Kanji',lv:[50,100,150,200,250,300,400,500,750,1000,1250,1500,1750,2000,2500,3000],f:n=>bdN(n)+' kanji',s:bdK}};
const BDG=[['Time',['h','d','s']],['Immersion',['r','l','f']],['Collection',['w','k','x']]],BDX=Object.keys(BDX1),BDALL=Object.values(BADGES).reduce((n,k)=>n+k.lv.length,BDX.length);
const bdXN=y=>tyl(y).replace('Dorama','Drama');
const bdName=id=>id[0]==='x'?'First '+({YouTube:'YouTube title'}[id.slice(1)]||bdXN(id.slice(1)).toLowerCase()):(BADGES[id[0]].t||BADGES[id[0]].f)(+id.slice(1));
// A colored disc with a picture and the level under it. The colors go up the same way in every kind: teal, blue, purple, pink, gold.
const BDC=['#22807a','#2b6cb0','#7a4fb0','#c93a68','#f3b82f'],BDCR='#f4ead2',BDIN='#1b1838';
const bdPin=(d,box,c,t)=>{const z=.56*100/box,o=22,W=t?Math.max(38,t.length*10.2+16):0;return `<svg class="bdpin" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="46" r="45" fill="${BDIN}" opacity=".22"/><circle cx="50" cy="46" r="44" fill="${c===4?'#fff3c4':BDCR}"/><circle cx="50" cy="46" r="40.5" fill="${BDC[c]}"/>
  <path transform="translate(${o} ${t?o-6:o-4}) scale(${+z.toFixed(4)})" fill="${c===4?'#3a2352':'#fff6e0'}" d="${d}"/>${t?`<rect x="${50-W/2}" y="77" width="${W}" height="22" rx="11" fill="${BDCR}" stroke="${BDIN}" stroke-opacity=".22"/><text x="50" y="94" text-anchor="middle" font-size="17" font-weight="800" fill="#1c2f4d">${t}</text>`:''}</svg>`};
const bdArt=id=>{const k=id[0],n=+id.slice(1);if(k==='x')return bdPin(BDA[BDX1[id.slice(1)]],512,0);const t=BADGES[k].s(n);if(k==='k'){const [,d,c]=BDKJ.find(a=>a[0]===n);return bdPin(d,100,c,t)}const [,p,c]=BDL[k].filter(a=>a[0]<=n).pop();return bdPin(BDA[p],512,c,t)};
// Hours with no day: the rough total typed in under Import, and past Steam hours (st.stp, steam.js). They count in all-time hours and Hours badges only.
const preOf=s=>(+s.pre||0)+Object.values(s.stp||{}).reduce((n,p)=>n+(+(p&&p.m)||0),0)/60;
// Words and kanji known from Tsumiage's own cards: acquired, or 3+ weeks apart. The badges use these or the number in Settings, whichever is higher.
function bdCards(){const w=new Set();let k=0;for(const c of SR.cards.values()){if(c.x||!(c.sus===2||!c.sus&&c.q&&c.q.st===2&&(c.q.ivl||0)>=21))continue;if(c.t==='k')k++;else w.add(c.w)}return{w:w.size,k}}
function badgeVals(){const s=series(),m=f=>s.reduce((p,x)=>p+f(x),0)/60,c=bdCards();return{h:m(tot)+preOf(st),r:m(x=>x.read),l:m(x=>x.lis),d:st.days.filter(r=>r[1]+r[2]+r[3]>0).length,s:st._best||0,w:Math.max(st.words||0,c.w),k:Math.max(st.kanji||0,c.k),f:st.finished.length}}
function bdEarned(v){const a=[];for(const c in BADGES)for(const n of BADGES[c].lv)if(v[c]>=n)a.push(c+n);for(const y of BDX)if(st.finished.some(f=>f[1]===y))a.push('x'+y);return a}
// Called on every redraw. New badges go in line (BDQ) and wait there; nothing shows from here while something is open.
// quiet: the app is opening, or a sync brought something in. On opening the first time with these badges, what's already done goes on one quiet page.
function badges(){const v=badgeVals(),bd=st.bd=st.bd||{},on=new Set(bdEarned(v)),day=key(today()),nw=[...on].filter(id=>!bd[id]),past=quiet&&!bd._h;
  for(const id in bd)if(bd[id]===day&&!on.has(id)&&!/^[wk]/.test(id)&&id!=='_h'){delete bd[id];bdDrop([id])}
  nw.forEach(id=>{bd[id]=past?'0000-00-00':day});if(nw.length){bdAdd(nw,past);if(!past)bd._h=bd._h||'0000-00-00'}
  bdDraw(v)}
const bdGot=k=>k==='x'?BDX.filter(y=>(st.bd||{})['x'+y]):BADGES[k].lv.filter(n=>(st.bd||{})[k+n]);
function bdDraw(v){const box=$('badges');if(!box)return;v=v||badgeVals();let sum=0;
  const tile=k=>{const g=bdGot(k);sum+=g.length;if(k==='x')return `<button type="button" class="bdt${g.length?'':' no'}" data-bd="x">${bdArt('x'+(g.length?g[g.length-1]:'Manga'))}<b>Firsts</b><span class="bdb"><i style="width:${g.length/BDX.length*100}%"></i></span><small>${g.length} of ${BDX.length}</small></button>`;
    const K=BADGES[k],nx=K.lv.find(n=>!g.includes(n)&&n>(g[g.length-1]||0)),now=Math.floor(v[k]);
    return `<button type="button" class="bdt${g.length?'':' no'}" data-bd="${k}">${bdArt(k+(g[g.length-1]||K.lv[0]))}<b>${K.n}</b><span class="bdb"><i style="width:${nx?Math.min(100,v[k]/nx*100).toFixed(0):100}%"></i></span><small>${nx?`${bdN(Math.min(now,nx))} of ${bdN(nx)}`:bdN(now)}</small></button>`};
  box.innerHTML=BDG.map(([n,a])=>`<div class="bdg"><h4>${n}</h4><div class="bdr">${a.map(tile).join('')}</div></div>`).join('');if($('bdSum'))$('bdSum').textContent=`${sum} of ${BDALL}`}
// One kind: every level, and the day it was earned when that's known.
function bdOpen(k){const v=badgeVals(),bd=st.bd||{},when=d=>{if(!d||d<'1000')return'';const x=parse(d);return x.toLocaleDateString('en-US',x.getFullYear()===today().getFullYear()?{month:'short',day:'numeric'}:{month:'short',day:'numeric',year:'numeric'})};
  // A first title's day is on the shelf already.
  const first=y=>st.finished.filter(f=>f[1]===y).map(f=>f[0]).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)).sort()[0]||bd['x'+y];
  const li=(id,t,d)=>`<li class="${bd[id]?'':'no'}">${bdArt(id)}<span>${t}</span>${bd[id]?`<small>${when(d)}</small>`:'<span class="sr">Not yet</span>'}</li>`;
  lsheet(`<h3>${k==='x'?'First of each type':BADGES[k].n}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0">${k==='x'?`${bdGot('x').length} of ${BDX.length}`:BADGES[k].f(Math.floor(v[k])).replace(/^1 year of days$/,'365 days').replace(/^2 years of days$/,'730 days')+(k==='s'?', your longest':k==='w'||k==='k'?' known':' so far')}</p>
    <ul class="bdl">${k==='x'?BDX.map(y=>li('x'+y,bdXN(y),first(y))).join(''):BADGES[k].lv.map(n=>li(k+n,BADGES[k].f(n),bd[k+n])).join('')}</ul>`)}
// ---------- Showing a new badge ----------
// It never interrupts: with a reader, player, review, drill or timer going, or a sheet open, new badges wait. They show once you're back on a normal
// page, which is when you've saved your time or closed your reviews, or the next time the app opens. The end of reviews and of a book show them on
// their own results instead (bdRow). The line is kept on the device, so closing the app doesn't lose it.
const BDQK=STORE+'-bq';let BDQ=(()=>{try{return JSON.parse(localStorage.getItem(BDQK))||[]}catch(e){return[]}})(),bdT=0,bdIdle=0,bdUp=Date.now();
const bdKeep=()=>{try{BDQ.length?localStorage.setItem(BDQK,JSON.stringify(BDQ)):localStorage.removeItem(BDQK)}catch(e){}};
function bdDrop(ids){BDQ=BDQ.filter(q=>!ids.includes(q[0]));bdKeep()}
// Badge alerts off (Settings > Theme, language and sound): nothing goes in line, so turning them back on doesn't bring old ones up. They're still kept in st.bd for Stats.
function bdClear(){BDQ=[];bdKeep()}
function bdAdd(ids,past){if(!gWinOn('bal')){if(st.bd)st.bd._h=st.bd._h||'0000-00-00';bdClear();return}for(const id of ids)if(!BDQ.some(q=>q[0]===id))BDQ.push([id,past?1:0]);bdKeep();bdWait();if(!quiet)setTimeout(()=>bdShow(),250)}
function bdBusy(){try{return document.visibilityState!=='visible'||Date.now()-bdUp<2500||!!(sv||rd||mg||sc||sh||yt||gm||opN||opWait||tourOn||syncing||document.fullscreenElement||st.timer&&st.timer.start||pod&&!pod.a.paused||gFsOn()||!$('p-kana').hidden&&kV.v!=='home'||
  !$('settings').hidden||!$('welcome').hidden||document.querySelector('.lscrim:not([hidden]),.dlk,.kncheer')||!$('dictOv').hidden)}catch(e){return true}}
// After something closes it waits until nothing has been open for a second, since a reader can still be on its way to its results.
function bdWait(){if(!bdT&&BDQ.length)bdT=setInterval(()=>{if(!BDQ.length){clearInterval(bdT);bdT=0;return}bdIdle=bdBusy()?0:bdIdle+1;if(bdIdle>=4)bdShow()},300)}
// The ones to picture: the highest of each kind, the rarest kinds first. The rest are counted.
function bdTop(ids){const m=new Map();for(const id of ids){const k=id[0]==='x'?id:id[0],o=m.get(k);if(!o||+id.slice(1)>+o.slice(1))m.set(k,id)}
  const far=id=>id[0]==='x'?.3:BADGES[id[0]].lv.indexOf(+id.slice(1))/BADGES[id[0]].lv.length;return[...m.values()].sort((a,b)=>far(b)-far(a))}
const bdNext=id=>{if(id[0]==='x')return `${bdGot('x').length} of ${BDX.length} firsts`;const K=BADGES[id[0]],n=K.lv.find(x=>x>+id.slice(1));return n?'Next: '+K.f(n):'That\'s the last one'};
function bdTake(f){const a=BDQ.filter(f).filter(q=>(st.bd||{})[q[0]]);BDQ=BDQ.filter(q=>!f(q));bdKeep();return a}
function bdShow(){if(!BDQ.length||bdBusy())return;const old=BDQ.some(q=>q[1]),seen=(st.bd||{})._h;
  // Another device has shown the page for things already done, so this one doesn't.
  if(old&&seen){bdTake(q=>q[1]);if(!BDQ.length)return}
  const a=bdTake(()=>true).map(q=>q[0]);if(!a.length)return;st.bd._h=st.bd._h||'0000-00-00';save();const past=old&&!seen||a.length>6,top=bdTop(a),sh=top.slice(0,3),more=a.length-sh.length,one=a.length===1||sh.length===1&&!past;
  const r=lsheet(`<div class="bdrays" aria-hidden="true"></div><p class="bdjp" lang="ja">${past?'これまでの分':'バッジ獲得'}</p>
    <div class="bdgot n${sh.length}">${sh.map((id,i)=>`<div style="--i:${i}">${bdArt(id)}${sh.length>1?`<b>${bdName(id)}</b>`:''}</div>`).join('')}</div>
    <h2>${past?'New badges for what you’ve already done':one?bdName(sh[0]):`${a.length} new badges`}</h2><p class="mute small">${one&&!past?bdNext(sh[0]):more?`${more} more on the Stats tab`:'They’re all on the Stats tab'}</p>
    <button type="button" class="prim" data-close>Close</button>`,null,()=>bdHush());
  const el=r.el.firstChild;el.classList.add('bdpop');if(!calm&&!past)el.classList.add('mv');el.setAttribute('aria-label',one?'New badge: '+bdName(sh[0]):a.length+' new badges');el.tabIndex=-1;el.focus({preventScroll:true});
  if(past)return;bdSound(sh.length);setTimeout(()=>{if(el.isConnected)confetti(el.querySelector('.bdgot').getBoundingClientRect(),110,1.5)},330+(sh.length-1)*300)}
// For a results screen: the new badges as one row, or nothing. ring: no other sound is playing there, so the badge's own can.
function bdRow(ring){if(!BDQ.some(q=>!q[1]))return'';const a=bdTake(q=>!q[1]).map(q=>q[0]);if(!a.length)return'';const t=bdTop(a),o=t.slice(1,3).map(bdName),m=a.length-1-o.length;if(ring)bdSound(1);
  return `<div class="bdnb">${bdArt(t[0])}<span><b>New badge: ${bdName(t[0])}</b><small>${o.length?'And '+o.join(', ').replace(/^First/,'first').replace(/, First/,', first')+(m>0?`, and ${m} more`:''):m>0?`And ${m} more on the Stats tab`:bdNext(t[0])}</small></span></div>`}
// ---------- The badge sound ----------
// The only place that asks for it. The badge jingle comes with the other jingles (jingle.js), which go by Jingles in Settings. Until that's in, a badge is silent.
function bdSound(){if(typeof jingle==='function')jingle('badge')}
function bdHush(){if(typeof jHush==='function')jHush()}
(()=>{$('badges').onclick=e=>{const b=e.target.closest('[data-bd]');if(b)bdOpen(b.dataset.bd)};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){bdUp=Date.now();bdWait()}});
  // Cards load a moment after the rest. What they earn then was earned before, so it's taken in quietly like the rest of opening.
  SR.ready.then(()=>{const q=quiet;quiet=true;try{badges();save()}finally{quiet=q}bdWait()}).catch(()=>{})})();
