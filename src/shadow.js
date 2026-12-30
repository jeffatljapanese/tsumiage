// ---------- Shadowing: listen, then record yourself saying it. The recording isn't played back (v260) ----------
// Speaking stages 1 and 2. Students shadow only what they add: words (🎙 on a word card or in a word's popup) and sentences
// (🎙 on a Tatoeba example). Words are read by the device's Japanese voice. Sentences are Tatoeba sentences recorded by
// people (CC BY 2.0 FR, each recording credited to its speaker): the ones the student added, plus i+1 sentences picked at
// random for their words, where the added word is the only word they don't know yet. The list syncs with the student's
// sheet (st.shd). Recordings stay in memory on this device and are gone when the screen closes. When the student is signed in,
// each take is also sent to be written out and checked (below), and the parts that match turn green. Time here counts toward Listening.
const SHP=STORE+'-shadow',SHTAT='/v1/sentences?lang=jpn&has_audio=yes&include=audios&is_unapproved=no&trans:lang=eng&showtrans:lang=eng';
const shPref=()=>{let o={};try{o=JSON.parse(localStorage.getItem(SHP)||'{}')}catch(e){}return Object.assign({slow:0},o)};
const shPrefSet=o=>{try{localStorage.setItem(SHP,JSON.stringify(Object.assign(shPref(),o)))}catch(e){}};
let sh=null;
const shGet=u=>tbJson(u,15000);
function shTb(s){const t=String(s&&s.text||'').trim(),au=tbPickAu(s),tr=[].concat(...((s&&s.translations)||[]).map(z=>Array.isArray(z)?z:[z])).find(z=>z&&z.lang==='eng');
  return t&&au&&tbAuUrl(au)?{j:t,en:tr?tr.text:'',au:tbAuUrl(au),by:au.author||'',id:s.id}:null}
const shShuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// ----- The shadowing list: {w:[{w,r,m,q (JMdict id),a (added),l (last shadowed),n (times)}], s:[{id,j,en,au,by,f,a,l,n}]} -----
function shD(){let d=st.shd;if(!d||typeof d!=='object')d={};if(!Array.isArray(d.w))d.w=[];if(!Array.isArray(d.s))d.s=[];st.shd=d;return d}
const shWi=(w,r)=>shD().w.findIndex(x=>x.w===w&&(x.r||'')===(r&&r!==w?r:''));
const shHasW=(w,r)=>shWi(w,r)>=0,shHasS=id=>shD().s.some(x=>String(x.id)===String(id));
function shToggleW(o){const d=shD(),r=o.r&&o.r!==o.w?o.r:'',i=shWi(o.w,r);
  if(i>=0){d.w.splice(i,1);save();shPanel();shNote(`Removed ${o.w} from shadowing`);return false}
  d.w.push({w:o.w,r,m:o.m||'',q:+o.seq||0,a:Date.now(),l:0,n:0});save();shPanel();shNote(`Added ${o.w} to your shadowing list`);return true}
function shToggleS(s){const d=shD(),i=d.s.findIndex(x=>String(x.id)===String(s.id));
  if(i>=0){d.s.splice(i,1);save();shPanel();shNote('Removed the sentence from shadowing');return false}
  d.s.push({id:s.id,j:s.j,en:s.en||'',au:s.au,by:s.by||'',f:s.f||'',a:Date.now(),l:0,n:0});save();shPanel();shNote('Added the sentence to your shadowing list');return true}
// A short note at the bottom of the screen, above popups, so adding from the dictionary or a card shows it worked.
let shNoteT=0;function shNote(t){let n=$('shNote');if(!n){n=document.createElement('div');n.id='shNote';n.className='shnote';n.setAttribute('role','status');document.body.appendChild(n)}
  n.textContent=t;n.classList.add('on');clearTimeout(shNoteT);shNoteT=setTimeout(()=>n.classList.remove('on'),2200)}
// The shadowing mic: a plain outlined microphone. It fills in once the item is on your list.
const SH_MIC_I='<svg class="shmici" width="15" height="15" viewBox="0 0 24 24" role="img" aria-label="the mic button"><rect x="9" y="2.5" width="6" height="11.5" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21.5M8.5 21.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SH_MIC='<svg class="shmic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect class="cap" x="9" y="2.5" width="6" height="11.5" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21.5M8.5 21.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
// The 🎙 button that adds or removes a word, for word cards and the word popup.
const shWBtn=(w,r)=>{const on=shHasW(w,r);return `<button type="button" class="dlsay shbtn" data-shw aria-pressed="${on}" aria-label="${on?'In shadowing. Tap to remove':'Add to shadowing'}" title="${on?'In shadowing (tap to remove)':'Add to shadowing'}">${SH_MIC}</button>`};
function shWBtnSet(b,on){if(!b)return;b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'In shadowing. Tap to remove':'Add to shadowing');b.title=on?'In shadowing (tap to remove)':'Add to shadowing'}
// Marks an item as shadowed, so the least recent come up first next time.
function shMark(it){if(!it)return;const d=shD(),now=Date.now(),x=it.k==='w'?d.w[shWi(it.w,it.rr)]:it.add?d.s.find(z=>String(z.id)===String(it.id)):it.w?d.w[shWi(it.w,it.rr)]:null;
  if(!x)return;if(it.k==='s'&&!it.add)x.ls=now;else{x.l=now;x.n=(x.n||0)+1}save()}

// ----- i+1: how many words in a sentence you don't know yet, besides the target word. Shared with the Tatoeba example on cards. -----
// Words are split the way the comprehension score splits them (JMdict, longest match, conjugations undone); particles and other
// grammar words don't count. Known means a word card that has passed learning, or one marked Acquired.
async function ipSplit(texts){await mnRanks();const need=new Map();
  for(const s of texts)for(let i=0;i<s.length;i++){if(!dJa.test(s[i]))continue;const P=dPrep(s.slice(i,i+17));if(!P)continue;
    for(const [,cs] of P)for(const c of cs){const f=dHira(c.w),b=dBucket(dKey(c.w));let x=need.get(b);if(!x)need.set(b,x=new Set());x.add(f)}}
  const have=new Map(),bs=[...need.keys()];
  const work=async()=>{while(bs.length){const b=bs.pop();let m=null;try{m=await dShard(b)}catch(e){}if(m)for(const f of need.get(b)){const v=m.get(f);if(v)have.set(f,v)}}};
  await Promise.all([work(),work(),work(),work()]);const look=w=>have.get(dHira(w));
  return texts.map(s=>cvSplit(s,look).filter(it=>!cvSkip(it.e,it.s)).map(it=>[it.e[0],it.form]))}
// Sets s.u (other words you don't know) and s.hit (the target word was found) on each sentence. t: {w,r,seq}. getText reads a sentence's text.
// Splitting a sentence downloads dictionary pieces, so only the first o.max sentences (shortest, or o.pre order) are checked and the rest go last.
// If the dictionary is slow, it gives up after o.ms and leaves the list as it was.
async function ipRank(list,t,getText,o){o=o||{};if(!list.length)return list;const K=cvKnown(),tf=new Set([t.w,t.r].filter(Boolean).map(dHira)),q=+t.seq||+t.q||0;
  const pick=list.slice().sort(o.pre||((a,b)=>getText(a).length-getText(b).length)).slice(0,o.max||12);let ws;
  try{ws=await Promise.race([ipSplit(pick.map(getText)),new Promise(ok=>setTimeout(()=>ok(null),o.ms||6000))])}catch(e){ws=null}if(!ws)return list;
  for(const s of list){s.u=99;s.hit=undefined}
  pick.forEach((s,k)=>{let u=0,hit=false;for(const [id,f] of ws[k]){if(q&&id===q||tf.has(dHira(f))){hit=true;continue}if(!(K.ids.has(id)||K.forms.has(dHira(f))))u++}s.u=u;s.hit=hit});return list}
// Best first: i+1 sentences in random order, then the ones closest to it.
const ipOrder=(list,also)=>shShuf(list).sort((a,b)=>(a.u||0)-(b.u||0)||(also?also(a,b):0));
const ipNo=s=>s.u!=null&&s.u<99&&s.u>0;

// ----- What a session holds -----
function shWords(){const d=shD();if(!d.w.length)return{items:[],note:'empty'};
  const pick=shShuf(d.w.slice().sort((a,b)=>(a.l||0)-(b.l||0)||(a.a||0)-(b.a||0)).slice(0,10));
  return{items:pick.map(x=>({k:'w',j:x.w,r:x.r,rr:x.r,w:x.w,say:x.r||x.w,en:x.m})),note:''}}
// The part of a verb or adjective that stays the same (食べる → 食べ), for finding it in a sentence.
const shStem=w=>w.length>=2&&/[一-鿿]/.test(w)&&/[ぁ-ん]$/.test(w)?w.replace(/[ぁ-ん]+$/,''):'';
async function shOneFor(x,taken){const tries=[x.w,shStem(x.w)].filter(Boolean);
  for(const q of tries){let j;try{j=await shGet(SHTAT+'&sort=random&limit=40&q='+encodeURIComponent(q))}catch(e){continue}
    let l=(j.data||[]).map(shTb).filter(s=>s&&[...s.j].length<=45&&!taken.has(String(s.id))&&[x.w,q,x.r].some(f=>f&&s.j.includes(f)));if(!l.length)continue;
    await ipRank(l,{w:x.w,r:x.r,seq:x.q},s=>s.j,{max:10,ms:12000});l=ipOrder(l.filter(s=>s.hit!==false||s.j.includes(x.w)),(a,b)=>a.j.length-b.j.length);if(!l.length)continue;
    const s=l[0];return Object.assign(s,{k:'s',w:x.w,rr:x.r,f:[x.w,q,x.r].find(f=>f&&s.j.includes(f))||''})}
  return null}
async function shSents(){const d=shD();if(!d.w.length&&!d.s.length)return{items:[],note:'empty'};
  const own=d.s.slice().sort((a,b)=>(a.l||0)-(b.l||0)).slice(0,d.w.length?4:10).map(x=>({k:'s',add:1,j:x.j,en:x.en,au:x.au,by:x.by,id:x.id,f:x.f}));
  const taken=new Set(own.map(x=>String(x.id))),ws=shShuf(d.w.slice().sort((a,b)=>(a.ls||0)-(b.ls||0)).slice(0,16)),got=[];
  for(let i=0;i<ws.length&&own.length+got.length<10;i+=5){const r=await Promise.all(ws.slice(i,i+5).map(x=>shOneFor(x,taken).catch(()=>null)));
    for(const s of r)if(s&&own.length+got.length<10&&!taken.has(String(s.id))){taken.add(String(s.id));got.push(s)}}
  const items=shShuf(own.concat(got));
  return{items,note:items.length?'':'Tatoeba has no recorded sentences with your shadowing words yet. Add more words, or add a sentence with the mic button on a Tatoeba example.'}}

// ----- The Speaking tab: Shadowing (words, sentences) and Phrases (sayit.js) -----
function shPanel(){siPanel();const d=shD(),wn=$('shWn'),sn=$('shSn'),l=$('shList');if(!wn)return;
  wn.textContent=d.w.length?`${d.w.length} added`:'None yet';sn.textContent=d.s.length?`i+1 · ${d.s.length} added`:'i+1, with your words';
  $('shWords').disabled=!d.w.length;$('shSents').disabled=!d.w.length&&!d.s.length;
  l.innerHTML=(d.w.length?`<div class="shchips" lang="ja">${d.w.map((x,i)=>`<span class="shchip">${esc(x.w)}${x.r?`<small>${esc(x.r)}</small>`:''}<button type="button" data-rmw="${i}" aria-label="Remove ${esc(x.w)}">×</button></span>`).join('')}</div>`:'')+
    (d.s.length?`<ul class="shsl">${d.s.map((x,i)=>`<li><span lang="ja">${esc(x.j)}</span><button type="button" data-rms="${i}" aria-label="Remove this sentence">×</button></li>`).join('')}</ul>`:'');
  if($('shListCard'))$('shListCard').hidden=!d.w.length&&!d.s.length}
if($('shList')){$('shList').onclick=e=>{const d=shD(),w=e.target.closest('[data-rmw]'),s=e.target.closest('[data-rms]');
    if(w){d.w.splice(+w.dataset.rmw,1);save();shPanel()}else if(s){d.s.splice(+s.dataset.rms,1);save();shPanel()}};
  $('shWords').onclick=()=>shOpen({kind:'w'});$('shSents').onclick=()=>shOpen({kind:'s'})}

// ----- The practice screen -----
function shOpen(o){if(sh)shClose();const el=document.createElement('div');el.className='srv shv';el.setAttribute('role','dialog');el.setAttribute('aria-label',o.kind==='p'?'Phrases':'Shadowing');
  el.innerHTML=`<div class="srvbar"><button type="button" class="srvx" aria-label="Close">×</button><span class="srvn" id="shN"></span><span class="srvt" id="shT">0:00</span></div>
    <div class="srvc" id="shC"></div>
    <div class="srvf shf"><div class="shbtns"><button type="button" id="shL">▶ Listen</button><button type="button" class="prim" id="shR">● Record</button></div>
      <div class="shopts"><button type="button" class="shnav" id="shB" aria-label="Back">‹</button><label><input type="checkbox" id="shSlow"> Slow</label><button type="button" class="shnav" id="shF" aria-label="Next">›</button></div></div>`;
  document.body.append(el);
  sh=Object.assign({el,kind:'w',items:[],i:0,takes:[],heard:[],done:new Set(),ms:0,cm:0,last:Date.now(),tok:0,ma:new Audio(),ya:new Audio(),note:''},o);
  $('shSlow').checked=!!shPref().slow;$('shSlow').onchange=e=>shPrefSet({slow:e.target.checked?1:0});
  el.querySelector('.srvx').onclick=shClose;
  $('shL').onclick=()=>{shAc();const was=sh.playing==='m';shStopAll();if(was)shUi();else shListen()};$('shR').onclick=()=>{shAc();shRec()};
  $('shB').onclick=()=>shMove(-1);$('shF').onclick=()=>shMove(1);
  el.addEventListener('pointerdown',()=>{if(sh)sh.last=Date.now()});
  sh.kd=e=>{if(!sh||document.querySelector('.lscrim'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();shClose()}else if(sh.kind==='p')siKey(e);else if(e.key==='ArrowRight')shMove(1);else if(e.key==='ArrowLeft')shMove(-1)};
  document.addEventListener('keydown',sh.kd,true);
  sh.tick=setInterval(()=>{if(!sh)return;const now=Date.now();if(document.visibilityState==='visible'&&(now-sh.last<90e3||sh.rec||sh.playing)){sh.ms+=1000;if(sh.ms-sh.cm*6e4>=12e4)shCommit(false)}
    const s=Math.floor(sh.ms/1000);$('shT').textContent=Math.floor(s/60)+':'+pad(s%60)},1000);
  shLoad()}
// Minutes go to Listening, a whole minute at a time while the screen is open and in use.
function shCommit(final){if(!sh)return;const left=sh.ms-sh.cm*6e4,m=Math.floor(left/6e4)+(final&&left%6e4>=3e4?1:0);if(m<1)return;sh.cm+=m;
  ssLog(1,m,{src:sh.kind==='p'?'Phrases':'Shadowing'});refresh()}
function shClose(){if(!sh)return;shStopAll();shCommit(true);clearInterval(sh.tick);document.removeEventListener('keydown',sh.kd,true);sh.takes.forEach(t=>t&&URL.revokeObjectURL(t.url));
  try{if(sh.ac)sh.ac.close()}catch(e){}const n=sh.done.size,el=sh.el,p=sh.kind==='p';sh=null;el.remove();shPanel();if(n&&!p)banner(`You shadowed ${n} ${n===1?'item':'items'}.`)}
async function shLoad(){const tok=++sh.tok;sh.items=[];sh.takes=[];sh.heard=[];sh.i=0;sh.done=new Set();sh.note='';
  if(sh.kind==='p'){shWire();siStart();return}
  if(sh.kind==='w'){Object.assign(sh,shWords());shDraw();return}
  $('shN').textContent='Sentences';$('shC').innerHTML='<p class="mute">Finding i+1 sentences for your words…</p>';shWire();shUi();
  try{const r=await shSents();if(!sh||tok!==sh.tok)return;sh.items=r.items;sh.note=r.note}
  catch(e){if(!sh||tok!==sh.tok)return;sh.note="Tatoeba didn't answer. Check your connection and try again."}
  shDraw()}
function shWire(){const c=$('shC');c.onclick=e=>{const own=e.target.closest('[data-siown]');if(own){if(!sh.rec&&!sh.wait)siChange(own.dataset.siown);return}const en=e.target.closest('.tbe');if(en){en.classList.toggle('on');return}
  if(e.target.closest('[data-shrm]')){shRemove();return}
  if(e.target.closest('[data-shmore]')){shStopAll();shLoad();return}if(e.target.closest('[data-shend]'))shClose()}}
// Takes the current word or added sentence off the list, and out of this session.
function shRemove(){const it=sh.items[sh.i];if(!it)return;shStopAll();const d=shD();
  if(it.k==='w'){const i=shWi(it.w,it.rr);if(i>=0)d.w.splice(i,1)}else if(it.add){const i=d.s.findIndex(x=>String(x.id)===String(it.id));if(i>=0)d.s.splice(i,1)}
  save();const t=sh.takes[sh.i];if(t)URL.revokeObjectURL(t.url);sh.items.splice(sh.i,1);sh.takes.splice(sh.i,1);sh.heard.splice(sh.i,1);
  sh.done=new Set([...sh.done].filter(x=>x!==sh.i).map(x=>x>sh.i?x-1:x));banner('Taken off your shadowing list.');shDraw()}
function shDraw(){if(!sh)return;if(sh.kind==='p'){siDraw();return}const c=$('shC'),S=sh.kind==='s';shWire();
  if(!sh.items.length){$('shN').textContent=S?'Sentences':'Words';
    c.innerHTML=sh.note==='empty'?`<div class="srvdone"><b>Nothing to shadow yet</b><p class="mute">Add words with ${SH_MIC_I} on a word card or in a word's popup.${S?' Then this finds sentences where your word is the only new word (i+1). You can also add a sentence with '+SH_MIC_I+' on a Tatoeba example.':''}</p><div class="srsrow" style="justify-content:center"><button type="button" data-shend>Close</button></div></div>`
      :`<p class="mute">${esc(sh.note||'Nothing to shadow here yet.')}</p>`+(S&&/answer/.test(sh.note)?'<button type="button" data-shmore>Try again</button>':'');shUi();return}
  if(sh.i>=sh.items.length){$('shN').textContent='Done';const n=sh.done.size;
    c.innerHTML=`<div class="srvdone"><b>${n?`You shadowed ${n} of ${sh.items.length}`:'End of the list'}</b><p class="mute">Shadowing works best a few minutes at a time, every day.</p>
      <div class="srsrow" style="justify-content:center"><button type="button" class="prim" data-shmore>${S?'More sentences':'Again'}</button><button type="button" data-shend>Close</button></div></div>`;shUi();return}
  const it=sh.items[sh.i];$('shN').textContent=`${sh.i+1} / ${sh.items.length} · `+(S?'Sentences':'Words');
  const big=S?`<div class="srvs shs" lang="ja" id="shJ">${it.f?sHl(it.j,it.f,it.f):esc(it.j)}</div>`:`<div class="srvw" lang="ja" id="shJ">${esc(it.j)}</div>${it.r?`<div class="kjrd" lang="ja" id="shK">${esc(it.r)}</div>`:''}`;
  const en=it.en?(S?`<div class="tbe" tabindex="0" title="Tap to show the English">${esc(it.en)}</div>`:`<div class="srvm">${esc(it.en)}</div>`):'';
  const ip=S&&!it.add&&ipNo(it)?`<p class="mute small">Not i+1: it has ${it.u} other new ${it.u===1?'word':'words'}. Tatoeba had nothing closer.</p>`:'';
  const cr=it.id?`<div class="mute small"><a href="https://tatoeba.org/en/sentences/show/${encodeURIComponent(it.id)}" target="_blank" rel="noopener">Tatoeba #${esc(String(it.id))}</a> · CC BY 2.0 FR${it.by?' · recorded by '+esc(it.by):''}</div>`:'';
  const rm=it.k==='w'||it.add?'<button type="button" class="lnk shrm" data-shrm>Remove from shadowing</button>':'';
  c.innerHTML=big+en+ip+`<div class="shmeter" aria-hidden="true"><i id="shM"></i></div><div class="shhd" id="shH" aria-live="polite"></div><p class="shmsg" id="shS" aria-live="polite"></p>`+cr+rm;
  shMsg();sttDraw();shUi()}
function shMsg(t){if(sh&&sh.kind==='p'){siMsg(t);return}const s=$('shS');if(!s)return;if(t){s.textContent=t;return}const it=sh.items[sh.i];
  s.textContent=sh.takes[sh.i]?(sttBase()&&!sttSigned()?'Sign in with Google in Settings, under Account and data, to see which parts matched. ':'')+'Record again as often as you like.':'Listen, then record yourself.';
  if(it&&!it.au&&!shVoiceOk())s.textContent="This device has no Japanese voice, so words can't play here. Sentences use people's recordings and still work."}
function shUi(){if(!sh)return;if(sh.kind==='p'){siUi();return}const has=sh.i<sh.items.length&&sh.items.length>0,busy=!!(sh.rec||sh.wait);
  $('shL').disabled=!has||busy;$('shL').textContent=sh.playing==='m'?'■ Stop':'▶ Listen';const mt=$('shM');if(mt)mt.parentNode.classList.toggle('on',!!sh.rec);
  $('shR').disabled=!has||!!sh.wait;$('shR').textContent=sh.rec?'■ Stop':'● Record';$('shR').classList.toggle('shon',!!sh.rec);
  $('shB').disabled=sh.i<=0||busy;$('shF').disabled=!has||busy}
function shMove(d){if(!sh||sh.rec||sh.wait)return;const n=Math.max(0,Math.min(sh.items.length,sh.i+d));if(n===sh.i)return;shStopAll();sh.i=n;shDraw()}

// ----- Sound: the original (a recording, or the device's Japanese voice), the microphone, and your take -----
// The audio player is made during a tap, so phones let it play. Your take isn't played back (v260): shPlayTake has no caller.
function shAc(){if(!sh)return null;try{if(!sh.ac)sh.ac=new(window.AudioContext||window.webkitAudioContext)();if(sh.ac.state!=='running')sh.ac.resume().catch(()=>{})}catch(e){}return sh.ac||null}
const shVoiceOk=()=>{try{const vs=speechSynthesis.getVoices();return !vs.length||vs.some(v=>/^ja/i.test(v.lang))}catch(e){return false}};
// A word with a VOICEVOX recording plays the recording, like the dictionary's ▶; the device voice is only for words without one.
function shModel(it){if(!it.au&&it.say&&typeof vvHas==='function'&&vvHas(it.say))it=Object.assign({},it,{au:vvUrl(vvKey(it.say))});return new Promise(ok=>{if(!sh)return ok(0);const t0=Date.now(),slow=shPref().slow;let fin=0;
  const end=()=>{if(fin)return;fin=1;if(sh&&sh.stopM===stop)sh.stopM=null;ok((Date.now()-t0)/1000)};let stop=end;
  // A Tatoeba sentence's recording goes through tbAuPlay (kanji.js), which tries the other addresses. When none plays, the device's voice reads it.
  if(it.au&&it.id){const a=sh.ma;a.onended=end;try{a.preservesPitch=true}catch(e){}
    const st=tbAuPlay(a,tbAuUrls(it.au,it.id),{rate:slow?.75:1,fail:()=>{if(fin||!sh)return;a.onended=null;
      if('speechSynthesis' in window&&shVoiceOk()){shMsg("Tatoeba's recording didn't play, so your device read it.");speak()}else{shMsg("Tatoeba's recording didn't play. Try again later.");end()}}});
    stop=()=>{st();end()};sh.stopM=stop;return}
  if(it.au){const a=sh.ma;a.onended=a.onerror=end;if(a.src!==it.au)a.src=it.au;try{a.currentTime=0}catch(e){}a.playbackRate=slow?.75:1;try{a.preservesPitch=true}catch(e){}
    stop=()=>{a.pause();end()};sh.stopM=stop;a.play().catch(end);return}
  speak();
  function speak(){
  if(!('speechSynthesis' in window)){banner("This browser can't play the word. Try Sentences instead.",true);return end()}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(it.say?dSpeak(it.say):it.j),v=speechSynthesis.getVoices().find(x=>/^ja/i.test(x.lang));u.lang='ja-JP';if(v)u.voice=v;u.rate=slow?.6:.85;
  // Some browsers never fire the end event, so a timer ends it after a fair guess at the length.
  const cap=setTimeout(end,Math.max(2500,[...(it.say||it.j)].length*(slow?420:300)+1500));u.onend=u.onerror=()=>{clearTimeout(cap);end()};
  stop=()=>{clearTimeout(cap);speechSynthesis.cancel();end()};sh.stopM=stop;speechSynthesis.speak(u)}})}
// Stops whatever is playing or recording. Anything waiting on it sees the change and lets go.
function shStopAll(){if(!sh)return;const f=sh.stopM,y=sh.stopY;sh.stopM=sh.stopY=null;sh.wait=false;sh.playing=null;try{sh.ya.pause()}catch(e){}
  if(sh.rec){sh.rec.drop=true;shRecEnd()}if(f)f();if(y)y()}
async function shListen(){if(!sh)return;const it=sh.items[sh.i];if(!it)return;sh.playing='m';shUi();await shModel(it);if(sh&&sh.playing==='m'){sh.playing=null;shUi()}}
function shBeep(){try{const x=shAc(),o=x.createOscillator(),g=x.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,x.currentTime);g.gain.exponentialRampToValueAtTime(.15,x.currentTime+.02);
  g.gain.exponentialRampToValueAtTime(.0001,x.currentTime+.14);o.connect(g).connect(x.destination);o.start();o.stop(x.currentTime+.16)}catch(e){}}
// The microphone opens only while you speak: phones play sound quietly while it is open, so it is closed again before anything plays.
async function shMic(say=shMsg,b='Record'){const md=navigator.mediaDevices;
  try{return await md.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
  catch(e){let er=e;if(er&&(er.name==='OverconstrainedError'||er.name==='TypeError'))try{return await md.getUserMedia({audio:true})}catch(e2){er=e2}
    const n=er&&er.name||'';
    say(n==='NotAllowedError'||n==='SecurityError'?'Tsumiage isn\'t allowed to use the microphone. Allow it for this site in your browser\'s settings, then tap '+b+' again.'
      :n==='NotFoundError'?'No microphone was found. Connect one, or pick one in your device\'s sound settings.'
      :n==='NotReadableError'||n==='AbortError'?'Another app or tab is using the microphone. Close it there, then tap '+b+' again.'
      :`The microphone didn't start (${n||'unknown error'}). Tap ${b} to try again.`);return null}}
// Record only records: Listen plays the original. The last take's marks go first, and it stops on its own (15 seconds at most).
async function shRec(){if(!sh)return;if(sh.rec){shRecEnd();return}if(sh.wait)return;const i=sh.i,it=sh.items[i];if(!it)return;shStopAll();
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){shMsg("This browser can't record. Try Chrome, Edge, Firefox or Safari.");return}
  sh.wait=true;shUi();const live=()=>sh&&sh.wait&&sh.i===i;
  sh.heard[i]=null;sttDraw();
  const stream=await shMic();if(!stream){if(sh){sh.wait=false;shUi()}return}
  if(!live()){stream.getTracks().forEach(t=>t.stop());return}
  shBeep();await new Promise(r=>setTimeout(r,200));if(!live()){stream.getTracks().forEach(t=>t.stop());return}
  shRecStart(stream,i,15);if(sh&&sh.rec)shMsg('Say it now.')}
// Records until you stop, or until you go quiet for a moment after speaking.
// If the level meter can't read the microphone on this device, it records until you tap Stop.
function shRecStart(stream,i,maxS){let mr;try{mr=new MediaRecorder(stream)}catch(e){stream.getTracks().forEach(t=>t.stop());sh.wait=false;shUi();shMsg("This browser can't record.");return}
  const r={mr,stream,i,parts:[],t0:Date.now(),auto:maxS>0,max:maxS,spoke:0,quiet:0,floor:0,n:0,zero:0};sh.rec=r;sh.wait=false;shUi();
  mr.ondataavailable=e=>{if(e.data&&e.data.size)r.parts.push(e.data)};
  mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(!r.drop&&sh)shTake(r,mr)};
  try{mr.start(250)}catch(e){sh.rec=null;stream.getTracks().forEach(t=>t.stop());shUi();shMsg("This browser can't record.");return}
  let an=null,buf=null;const ac=shAc();try{const src=ac.createMediaStreamSource(stream);an=ac.createAnalyser();an.fftSize=1024;src.connect(an);buf=new Float32Array(an.fftSize);r.src=src}catch(e){}
  if(!an&&r.auto){r.auto=false;r.max=15}
  let prev=Date.now();const loop=()=>{if(!sh||sh.rec!==r)return;const now=Date.now(),dt=now-prev;prev=now;let lvl=0;
    if(an){an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;lvl=Math.sqrt(s/buf.length)}
    const m=$('shM');if(m)m.style.width=Math.min(100,lvl*400)+'%';
    if(an&&lvl===0){r.zero+=dt;if(r.auto&&r.zero>1200&&!r.spoke){r.auto=false;r.max=15;shMsg('Recording. Tap Stop when you\'re done.')}}else r.zero=0;
    if(r.auto){r.n++;if(r.n<=12)r.floor=Math.max(r.floor,Math.min(lvl,.03));const thr=Math.max(.02,r.floor*2.5);
      if(lvl>thr){r.spoke+=dt;r.quiet=0}else if(r.spoke>250)r.quiet+=dt;
      if(r.spoke>250&&r.quiet>900){shRecEnd();return}}
    if(r.max&&now-r.t0>r.max*1000){shRecEnd();return}
    if(now-r.t0>30000){shRecEnd();return}
    requestAnimationFrame(loop)};requestAnimationFrame(loop)}
function shRecEnd(){if(!sh||!sh.rec)return;const r=sh.rec;sh.rec=null;try{if(r.src)r.src.disconnect()}catch(e){}
  try{if(r.mr.state!=='inactive')r.mr.stop();else r.stream.getTracks().forEach(t=>t.stop())}catch(e){r.stream.getTracks().forEach(t=>t.stop())}
  const m=$('shM');if(m)m.style.width='0';if(sh.stopM)sh.stopM();shUi();if(!r.drop)shMsg('…')}
// Keeps the take, checks that the microphone picked something up, and has it checked when the student is signed in.
async function shTake(r,mr){const b=new Blob(r.parts,{type:mr.mimeType||(r.parts[0]&&r.parts[0].type)||'audio/webm'});
  if(!b.size||Date.now()-r.t0<400){shMsg('That was too short. Tap Record and try again.');return}
  let buf=null,pk=-1;const ac=shAc();
  try{const ab=await b.arrayBuffer();buf=await new Promise((ok,no)=>{const p=ac.decodeAudioData(ab,ok,no);if(p&&p.then)p.then(ok,no)})}catch(e){}
  if(!sh)return;
  if(buf){pk=0;for(let c=0;c<buf.numberOfChannels;c++){const a=buf.getChannelData(c);for(let k=0;k<a.length;k+=2){const v=Math.abs(a[k]);if(v>pk)pk=v}}}
  const old=sh.takes[r.i];if(old)URL.revokeObjectURL(old.url);
  sh.takes[r.i]={url:URL.createObjectURL(b),buf,gain:pk>.01?Math.min(6,Math.max(1,.8/pk)):1};
  if(pk>=0&&pk<.01){if(sh.i===r.i){shUi();shMsg('The recording came out silent, so the microphone may be muted or the wrong one. Check your browser\'s microphone setting for this site, then tap Record again.')}return}
  sh.done.add(r.i);shMark(sh.items[r.i]);if(sttOn()&&buf)sttCheck(r.i,buf);if(sh.i===r.i){shUi();shMsg();siTook()}}

// ----- Check: each take written out by speech-to-text, with the parts that match the sentence in green -----
// Automatic for signed-in students. Each take is made into a small WAV file and sent to the Cloudflare Worker in
// cloudflare/tsumiage-stt.js (Cloudflare Workers AI, Whisper), which sends back the text and keeps nothing. The sentence and
// what was heard are both turned into kana with the dictionary, so 食べる and たべる count as the same. Needs Google sign-in,
// because the Worker counts checks per student for its daily limit.
const STT_URL='https://tsumiage-stt.jeffdsalazar-f71.workers.dev';
const sttBase=()=>{const h=location.hostname==='localhost'&&(location.hash.match(/stturl=([^&]+)/)||[])[1];return(h?decodeURIComponent(h):STT_URL).replace(/\/$/,'')};
const sttSigned=()=>typeof everSigned==='function'&&everSigned()&&tokenOk();
const sttOn=()=>!!sttBase()&&sttSigned();
// Your take as 16 kHz mono WAV, the format speech-to-text reads best, turned up if it came out quiet. 30 seconds at most.
function sttWav(buf){const sr=buf.sampleRate,n=Math.min(buf.length,Math.floor(sr*30)),ch=buf.numberOfChannels,mono=new Float32Array(n);
  for(let c=0;c<ch;c++){const a=buf.getChannelData(c);for(let i=0;i<n;i++)mono[i]+=a[i]/ch}
  let pk=0;for(let i=0;i<n;i++){const x=Math.abs(mono[i]);if(x>pk)pk=x}const g=pk>.01?Math.min(8,.9/pk):1;
  const k=sr/16000,m=Math.floor(n/k),v=new DataView(new ArrayBuffer(44+m*2)),w=(o,t)=>{for(let i=0;i<4;i++)v.setUint8(o+i,t.charCodeAt(i))};
  for(let i=0;i<m;i++){const a=Math.floor(i*k),b=Math.max(a+1,Math.floor((i+1)*k));let s=0,c=0;for(let j=a;j<b&&j<n;j++,c++)s+=mono[j];
    const x=Math.max(-1,Math.min(1,(c?s/c:0)*g));v.setInt16(44+i*2,x<0?x*32768:x*32767,true)}
  w(0,'RIFF');v.setUint32(4,36+m*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,m*2,true);
  return new Blob([v.buffer],{type:'audio/wav'})}
const STT_ERR="The check didn't answer this time. Record again to try once more.";
async function sttCheck(i,buf){const it=sh.items[i];if(!it)return;const me=sh,tk=sh.takes[i];sh.heard[i]={wait:1};if(sh.i===i)sttDraw();let h;
  try{const r=await fetch(sttBase()+'/stt',{method:'POST',headers:{Authorization:'Bearer '+tok.t,'Content-Type':'audio/wav'},body:sttWav(buf)});let j={};try{j=await r.json()}catch(e){}
    if(r.status===200&&typeof j.text==='string'){h={text:j.text.trim()};if(h.text)Object.assign(h,await sttDiff(it,h.text))}
    else h={err:r.status===401?'Reconnect to Google in Settings, under Account and data, to see which parts matched.':j.err==='cap'?"You've used today's checks. They come back tomorrow.":j.err==='day'?'Checks are full for today. They come back tomorrow.':STT_ERR}}
  catch(e){h={err:STT_ERR}}
  if(sh!==me||me.takes[i]!==tk)return;sh.heard[i]=h;if(sh.i===i)sttDraw()}

// Kana for comparing: hiragana, plain letters and digits, kanji left as they are, punctuation and spaces dropped.
const STT_KJ=/[々〆ヶ一-鿿㐀-䶿豈-﫿]/;
const sttNorm=t=>dHira(String(t||'').normalize('NFKC')).toLowerCase().replace(/[^ぁ-ゖーa-z0-9々〆ヶ一-鿿㐀-䶿豈-﫿]/g,'');
// One dictionary match as pieces to mark: the kanji part with its reading, then each kana after it on its own, so only the
// sounds that differ get underlined (食べました → 食 た, べ, ま, し, た). null if unsure of the reading.
function sttPieces(it){const s=it.s,each=t=>[...t].map(c=>({s:c,k:sttNorm(c)}));if(!STT_KJ.test(s))return each(s);
  const e=it.e,f=it.form,kf=(e[1].find(k=>dHira(k[0])===dHira(f))||[])[0],r=(kf&&e[2].find(x=>!x[3]&&(!x[2]||x[2].includes(kf))))||e[2][0];if(!r)return null;
  let last=-1;for(let i=0;i<f.length;i++)if(STT_KJ.test(f[i]))last=i;if(last<0)return null;const R=dHira(r[0]),head=last+1,tail=dHira(f.slice(head));
  if(s.slice(0,head)!==f.slice(0,head)||STT_KJ.test(s.slice(head))||!R.endsWith(tail))return null;
  return[{s:s.slice(0,head),k:sttNorm(R.slice(0,R.length-tail.length))},...each(s.slice(head))]}
// Numbers in digits as kanji (10分 → 十分), so they read the same as a sentence written with kanji numbers.
function sttKanjiNum(d){const D='〇一二三四五六七八九',U=['','十','百','千'],g4=n=>{let o='';for(let p=3;p>=0;p--){const x=Math.floor(n/10**p)%10;if(x)o+=(x===1&&p?'':D[x])+U[p]}return o};
  let n=+d;if(!isFinite(n)||d.length>8)return d;if(!n)return D[0];const hi=Math.floor(n/1e4),lo=n%1e4;return(hi?g4(hi)+'万':'')+g4(lo)}
const sttNums=t=>t.normalize('NFKC').replace(/\d+/g,sttKanjiNum);
// Each text as pieces in order, covering all of it: [{s: as written, k: its kana}].
async function sttSegs(texts){await mnRanks();const need=new Map();
  for(const s of texts)for(let i=0;i<s.length;i++){if(!dJa.test(s[i]))continue;const P=dPrep(s.slice(i,i+17));if(!P)continue;
    for(const [,cs] of P)for(const c of cs){const f=dHira(c.w),b=dBucket(dKey(c.w));let x=need.get(b);if(!x)need.set(b,x=new Set());x.add(f)}}
  const have=new Map(),bs=[...need.keys()];
  const work=async()=>{while(bs.length){const b=bs.pop();let m=null;try{m=await dShard(b)}catch(e){}if(m)for(const f of need.get(b)){const v=m.get(f);if(v)have.set(f,v)}}};
  await Promise.all([work(),work(),work(),work()]);const look=w=>have.get(dHira(w));
  return texts.map(t=>{const out=[],one=q=>out.push({s:t[q],k:sttNorm(t[q])});let p=0;
    for(const it of cvSplit(t,look)){const at=t.indexOf(it.s,p);if(at<0)continue;for(let q=p;q<at;q++)one(q);
      const ps=sttPieces(it);if(ps)out.push(...ps);else for(let q=at;q<at+it.s.length;q++)one(q);p=at+it.s.length}
    for(let q=p;q<t.length;q++)one(q);return out})}
// Long vowels written either way count as the same sound: こー = こう = こお, へー = へい = へえ, かー = かあ.
const STT_V={};'あかさたなはまやらわがざだばぱぁゃゎ|いきしちにひみりぎじぢびぴぃ|うくすつぬふむゆるぐずづぶぷぅゅ|えけせてねへめれげぜでべぺぇ|おこそとのほもよろをごぞどぼぽぉょ'.split('|').forEach((r,v)=>{for(const c of r)STT_V[c]='aiueo'[v]});
const STT_LONG={a:'あ',i:'い',u:'う',e:'い',o:'う'};
function sttLong(ch){const out=ch.slice();for(let i=1;i<out.length;i++){const v=STT_V[out[i-1]];if(!v)continue;
    if(out[i]==='ー'||v==='o'&&out[i]==='お'||v==='e'&&out[i]==='え')out[i]=STT_LONG[v]}return out}
// Longest common run of sounds, so each sound in the sentence is either heard or not.
function sttAlign(a,b){a=a.slice(0,240);b=b.slice(0,240);const n=a.length,m=b.length,L=Array.from({length:n+1},()=>new Int16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=a[i]===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const ma=new Uint8Array(n),mb=new Uint8Array(m);for(let i=0,j=0;i<n&&j<m;){if(a[i]===b[j]){ma[i]=mb[j]=1;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  return{ma,mb}}
const sttRuns=g=>g.reduce((n,x,i)=>n+(x.bad&&!(i&&g[i-1].bad)?1:0),0);
// A word on its own in pieces: the kanji part with its reading, and the kana around it one by one (食べる: 食 た, べ, る).
function sttWord(it){const s=it.j,r=dHira(it.r||s),each=t=>[...t].map(c=>({s:c,k:sttNorm(c)}));if(!STT_KJ.test(s))return each(s);
  let a=0,b=s.length;while(!STT_KJ.test(s[a]))a++;while(!STT_KJ.test(s[b-1]))b--;const x=dHira(s.slice(0,a)),y=dHira(s.slice(b));
  return r.length>x.length+y.length&&r.startsWith(x)&&r.endsWith(y)?[...each(s.slice(0,a)),{s:s.slice(a,b),k:sttNorm(r.slice(x.length,r.length-y.length))},...each(s.slice(b))]:[{s,k:sttNorm(r)}]}
// Marks each piece of the sentence (ms) and of what was heard (hs) that has a sound the other doesn't.
async function sttDiff(it,text){const W=it.k==='w';if(!/[0-9０-９]/.test(it.j))text=sttNums(text);const got=await sttSegs(W?[text]:[text,it.j]),hs=got[0];
  const ms=W?sttWord(it):got[1],R=W&&it.r?[...it.r].map(c=>({s:c,k:sttNorm(c)})):null;
  const flat=g=>{const ch=[],own=[];g.forEach((x,i)=>{x.bad=0;for(const c of x.k){ch.push(c);own.push(i)}});return{ch:sttLong(ch),own}},A=flat(ms),B=flat(hs),al=sttAlign(A.ch,B.ch);
  A.own.forEach((x,i)=>{if(i>=al.ma.length||!al.ma[i])ms[x].bad=1});B.own.forEach((x,i)=>{if(i>=al.mb.length||!al.mb[i])hs[x].bad=1});
  // The reading under a word has the same sounds, so it gets the same marks, one kana at a time.
  if(R){let i=0;for(const x of R)for(const c of x.k){if(i>=al.ma.length||!al.ma[i])x.bad=1;i++}}
  return{ms,R,hs,miss:sttRuns(ms),extra:sttRuns(hs),n:A.ch.length,ok:A.own.filter((x,i)=>i<al.ma.length&&al.ma[i]).length}}
function sttHtml(segs,t,f){const at=f?t.indexOf(f):-1;let p=0;
  return segs.map(g=>{const a=p;p+=g.s.length;let x=esc(g.s);if(g.k)x=`<span class="${g.bad?'shno':'shok'}">${x}</span>`;return at>=0&&a<at+f.length&&p>at?`<b class="shtg">${x}</b>`:x}).join('')}
// After a take: the parts of the sentence that matched turn green, the target word too, and the rest turns red with a wavy line under it.
// Under it, what was heard when something didn't match.
function sttDraw(){if(!sh)return;if(sh.kind==='p'){siHeard();return}const box=$('shH');if(!box)return;const it=sh.items[sh.i],h=sh.heard[sh.i],p=t=>`<p class="mute small">${t}</p>`;
  for(const [e,g,f] of [[$('shJ'),h&&h.ms,it&&it.k==='s'?it.f:''],[$('shK'),h&&h.R,'']]){if(!e)continue;if(e.dataset.o==null)e.dataset.o=e.innerHTML;e.innerHTML=g?sttHtml(g,g.map(x=>x.s).join(''),f):e.dataset.o}
  if(!h||!it){box.innerHTML='';return}
  if(h.wait||h.err){box.innerHTML=p(h.wait?'Checking…':esc(h.err));return}
  if(!h.text||!h.ms){box.innerHTML=p("Couldn't make out words in that recording. Try again a little closer to the microphone.");return}
  const all=h.ok>=h.n;box.innerHTML=(all?p('It all matched.'):'')+(all&&!h.extra?'':p(`Heard: <span lang="ja">${esc(h.text)}</span>`));if($('shJ'))$('shJ').scrollIntoView({block:'nearest'})}
