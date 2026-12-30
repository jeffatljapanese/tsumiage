// ---------- The end of reviews: a results screen ----------
// It takes the place of the one line "Done for now". Everything on it is about this sitting: cards and minutes, the words that just reached 3+ weeks
// apart ("leveled up"), and the percent of due cards remembered, worked out as on Stats. The line about limits, or about a card that's still to come,
// stays under them. Close is where it was, so there's no extra tap. Closing early with × shows no results.
// Once a day, when nothing is left for today, the sun from the app icon rises and a short jingle plays. The day is kept in FANK, which syncs, so
// clearing a few more cards later, or on another device, stays quiet. The jingle goes by Jingles in Settings, like the others.
const FANK=STORE+'-fan',SE_UP=21,SE_MAX=8;
// Called with a card before it's graded: was it already 3+ weeks apart when this sitting first saw it? A card missed today keeps its old interval while
// it's relearned, so getting it back isn't leveling up.
function seSeen(c){if(!sv.was.has(c.id))sv.was.set(c.id,(c.q.ivl||0)>=SE_UP)}
const seUps=()=>[...sv.was].filter(x=>!x[1]).map(x=>SR.cards.get(x[0])).filter(c=>c&&!c.sus&&c.q.st===2&&(c.q.ivl||0)>=SE_UP);
const seRuby=c=>{const a=sAlign(c.w,c.r||'');return a?a.map(x=>x.r?`<ruby>${esc(x.t)}<rt>${esc(x.r)}</rt></ruby>`:esc(x.t)).join(''):esc(c.w)};
// The percent waits for 5 due cards. With fewer, one miss would read as 50%.
function sePct(){const d=sv.rv.filter(r=>r.st===2);return d.length>=5?`You remembered ${Math.round(d.filter(r=>r.g>1).length/d.length*100)}% of due cards.`:''}
function sEnd(msg,left){const n=sv.n,ms=sv.ms,ups=seUps(),k=ups.length,day=key(today()),was=(()=>{try{return localStorage.getItem(FANK)}catch(e){return null}})();
  const fan=!left&&(sv.fan||was!==day);if(fan&&!sv.fan){sv.fan=true;try{localStorage.setItem(FANK,day)}catch(e){}}
  const sec=ms<SMIN,t=sec?Math.max(1,Math.round(ms/1000)):Math.round(ms/SMIN),what=ups.every(c=>c.t!=='k')?'word':ups.every(c=>c.t==='k')?'kanji':'card',pl=(w,x)=>w==='kanji'||x===1?w:w+'s',pc=sePct(),rn=runSay();
  // The minutes go in now, so a badge they earn, or the words above, is on this screen and not on one of its own.
  // With a lesson's words done too, its jingle plays in place of this one (jingle.js: the bigger one).
  lpDone(calm?0:1.2);srsCommit(true);badges();save();const bdg=bdRow(!(fan&&gWinOn('jing')));
  const box=$('srvC');box.scrollTop=0;box.innerHTML=`<div class="sebox${calm?'':' play'}" style="--e:${k?1.8+Math.min(k,SE_MAX)*.12:1.3}s">${fan?'<div class="sepic" aria-hidden="true"><div class="sesun"></div></div>':''}
    <h2 class="seh" role="status">${left?'Done for now':'Done for today'}</h2>
    <div class="sen"><div><b id="seA">${n.toLocaleString()}</b><span>${pl('card',n)}</span></div><div><b id="seB">${t.toLocaleString()}</b><span>${pl(sec?'second':'minute',t)}</span></div></div>
    ${k?`<div class="seup"><h3>${k} ${pl(what,k)} leveled up</h3><p class="mute">Now 3+ weeks until ${k===1?'it comes':'they come'} up again.</p><ul>${ups.slice(0,SE_MAX).map((c,i)=>`<li lang="ja" style="--i:${i}">${seRuby(c)}</li>`).join('')}${k>SE_MAX?`<li class="mute small" style="--i:${SE_MAX}">and ${k-SE_MAX} more</li>`:''}</ul></div>`:''}
    ${bdg}
    ${pc||rn||msg?`<p class="mute seend">${[pc,rn,esc(msg)].filter(Boolean).join('<br>')}</p>`:''}</div>`;
  if(fan)jingle('reviews',calm?0:1.2);
  if(calm)return;
  // The numbers count up. A tap anywhere on the results skips to the end.
  const el=box.firstChild,a=$('seA'),b=$('seB'),put=p=>{a.textContent=Math.round(n*p).toLocaleString();b.textContent=Math.round(t*p).toLocaleString()},t0=performance.now();let on=true;
  const f=now=>{if(!on||!el.isConnected)return;const p=Math.min(1,Math.max(0,(now-t0)/1100));put(1-(1-p)**2);if(p<1)requestAnimationFrame(f);else on=false};
  el.onclick=()=>{on=false;put(1);el.classList.remove('play')};put(0);requestAnimationFrame(f)}
