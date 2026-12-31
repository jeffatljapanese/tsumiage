// ---------- kanji panel and example sentences ----------
// Kanji facts come from KANJIDIC2 and their parts from KRADFILE (both EDRDG, CC BY-SA 4.0), built into dict/kanji.json by tools/kanjidata.py.
// Stroke order diagrams are KanjiVG (Ulrich Apel, CC BY-SA 3.0), loaded from the KanjiVG project's GitHub when a kanji is opened.
// Example sentences are from Tatoeba (CC BY 2.0 FR), loaded from Tatoeba's public API; each recording has its own licence and speaker.
const KRAD='一丨丶丿乙亅二亠人儿入八冂冖冫几凵刀力勹匕匚匸十卜卩厂厶又口囗土士夂夊夕大女子宀寸小尢尸屮山巛工己巾干幺广廴廾弋弓彐彡彳心戈戶手支攴文斗斤方无日曰月木欠止歹殳毋比毛氏气水火爪父爻爿片牙牛犬玄玉瓜瓦甘生用田疋疒癶白皮皿目矛矢石示禸禾穴立竹米糸缶网羊羽老而耒耳聿肉臣自至臼舌舛舟艮色艸虍虫血行衣襾見角言谷豆豕豸貝赤走足身車辛辰辵邑酉釆里金長門阜隶隹雨青非面革韋韭音頁風飛食首香馬骨高髟鬥鬯鬲鬼魚鳥鹵鹿麥麻黃黍黑黹黽鼎鼓鼠鼻齊齒龍龜龠';
let KJD=null,kjP=null;const KJV='k5',kjSvg=new Map();
function kjLoad(){if(KJD)return Promise.resolve(KJD);return kjP||(kjP=(async()=>{let d=null;try{const v=await dIdb('readonly',o=>o.get('kanji'));if(v&&v.v===KJV)d=v.d}catch(e){}
  if(!d){const r=await fetch('dict/kanji.json?'+KJV);if(!r.ok)throw new Error('kanji '+r.status);d=(await r.json()).k;dIdb('readwrite',o=>o.put({v:KJV,d},'kanji')).catch(()=>{})}
  KJD=d;return d})().catch(e=>{kjP=null;throw e}))}
// The words that use each kanji, every one up to #30,000 and 20 at least where there are that many, from dict/kwords.json (tools/kanjiwords.py: JMdict words in the order of Jiten's
// ranks, the # on word cards). Each word's short meaning ("m") and rank ("n", in the order of m; "a" for the other anchor words) come with it, so the
// list never waits for a lookup and shows offline. If the new file can't be fetched (offline after an update), the older copy on the device still
// shows the words, without what it doesn't have.
let KJW=null,KJM={},KJN=new Map(),kjwP=null;const KJWV='w4',KJTOP=30000;
function kjwLoad(){if(KJW)return Promise.resolve(KJW);return kjwP||(kjwP=(async()=>{let v=null;try{v=await dIdb('readonly',o=>o.get('kwords'))}catch(e){}
  if(!v||v.v!==KJWV)try{const r=await fetch('dict/kwords.json?'+KJWV);if(!r.ok)throw new Error('kwords '+r.status);const j=await r.json();v={v:KJWV,d:j.k,m:j.m||{},n:j.n,a:j.a};dIdb('readwrite',o=>o.put(v,'kwords')).catch(()=>{})}catch(e){if(!v||!v.d)throw e}
  KJW=v.d;KJM=v.m||{};KJN=new Map(v.n?[...Object.keys(KJM).map((q,i)=>[q,v.n[i]]),...Object.entries(v.a||{})]:[]);return KJW})().catch(e=>{kjwP=null;throw e}))}
const kjCommon=k=>(KJW&&KJW[k]?KJW[k].split(';'):[]).filter(Boolean).map(x=>{const i=x.indexOf(',');return{w:x.slice(0,i),r:x.slice(i+1),m:KJM[x]||''}});
// A word's number, by word and reading; nothing when Jiten has no rank for it.
const kjNo=q=>KJN.get(q)?`<span class="kjno" title="Jiten frequency rank (CC BY-SA 4.0)">#${KJN.get(q).toLocaleString()}</span>`:'';
// Your cards with this kanji: 'k' known, 'l' learning (blacklisted words left out).
function kjMine(k){const m=new Map();for(const c of sLive())if(c.t!=='k'&&c.sus!==3&&c.w.includes(k)&&!m.has(c.w))m.set(c.w,kjKnown(c)?'k':'l');return m}
// One common word on its own line: the word, its reading, a short meaning (cut with … when it doesn't fit), known or learning if it's in your cards, and its number. The kanji page opens it in the dictionary;
// the card back makes it tappable like any Japanese text.
function kjCwItem(x,mine,page){const s=mine.get(x.w),w=page?`<button type="button" class="lnk kjwd" data-dw="${esc(x.w)}" lang="ja">${esc(x.w)}</button>`:`<span class="tslook" lang="ja">${esc(x.w)}</span>`;
  return `<span class="kjcw"><span class="kjcww">${w}</span><span class="kjcr" lang="ja">${x.r&&x.r!==x.w?esc(x.r):''}</span><span class="kjcmw"><span class="kjcm"${x.m?` title="${esc(x.m)}"`:''}>${esc(x.m)}</span>${s?`<i class="kjst ${s}">${s==='k'?'known':'learning'}</i>`:''}</span><span class="kjcn">${kjNo(x.w+','+x.r)}</span></span>`}
// The rest of the list, behind one closed line, only when there is more.
const kjCwMore=(l,mine,page)=>l.length?`<details class="kjmore"><summary>${l.length} more word${l.length===1?'':'s'}</summary><div class="kjcws">${l.map(x=>kjCwItem(x,mine,page)).join('')}</div></details>`:'';
// Card back: the first few common words (the anchor word left out, it shows above), and the anchor word's number. Fills in once the list has loaded.
function kjCwBack(k,skip){const box=`<div class="srvcw" data-cw="${esc(k)}" data-skip="${esc(skip||'')}"></div>`;
  kjwLoad().then(()=>{document.querySelectorAll('[data-anno]').forEach(el=>{el.innerHTML=kjNo(el.dataset.anno);el.removeAttribute('data-anno')});document.querySelectorAll('.srvcw[data-cw]').forEach(el=>{if(el.dataset.done)return;el.dataset.done=1;
    const all=kjCommon(el.dataset.cw).filter(x=>x.w!==el.dataset.skip),ws=all.slice(0,6),more=all.slice(6).filter(x=>{const n=KJN.get(x.w+','+x.r);return n&&n<=KJTOP});if(!ws.length)return;const mine=kjMine(el.dataset.cw);
    el.innerHTML=`<span class="mute small">Common words</span><div class="kjcws">${ws.map(x=>kjCwItem(x,mine,0)).join('')}</div>${kjCwMore(more,mine,0)}`})}).catch(()=>{});
  return box}
const kjIs=ch=>!!(KJD&&KJD[ch]&&ch!=='々'),kjAny=s=>/[㐀-䶿一-鿿]/.test(s||'');
// A part gets its own card only if it is a jōyō kanji (KANJIDIC grades 1 to 8) with 2+ strokes, so 一 and 乙 don't. Other parts still show in the kanji panel.
const kjTeach=p=>{const x=KJD&&KJD[p];return !!x&&x[0]>=2&&x[1]>=1&&x[1]<=8};
// The parts a kanji is built from, one level down: 晴 → 青 and 日 (not 月, which is already inside 青).
function kjParts(k,all){const x=KJD&&KJD[k];if(!x)return[];const P=[...new Set([...x[8]])].filter(p=>p!==k&&(all?kjIs(p):kjTeach(p)));
  return P.filter(p=>!P.some(q=>q!==p&&(KJD[q][8]||'').includes(p)))}
// Everything to learn before a word, parts before the kanji built from them: 日本 → 日, 木, 本.
function kjOrder(w){const out=[],seen=new Set(),go=k=>{if(seen.has(k))return;seen.add(k);kjParts(k).forEach(go);out.push(k)};
  [...w].filter(kjIs).forEach(go);return out}
function kjUsedIn(k){if(!KJD||!KJD[k])return{label:'Used in',list:[]};const comps=new Set(KJD[k][8]),rank=x=>KJD[x][3]||9999+KJD[x][0];let list,label='Used in';
  const all=Object.keys(KJD).filter(x=>x!==k&&(KJD[x][3]||KJD[x][1]));
  if(comps.has(k)||KRAD.includes(k))list=all.filter(x=>KJD[x][8].includes(k));
  else{const need=[...comps];list=need.length?all.filter(x=>need.every(p=>KJD[x][8].includes(p))&&KJD[x][0]>KJD[k][0]):[]}
  return{label,list:list.sort((a,b)=>rank(a)-rank(b)).slice(0,30)}}
function kjLike(k){if(!KJD||!KJD[k])return[];const A=new Set(KJD[k][8]);if(A.size<2)return[];const s0=KJD[k][0],used=new Set(kjUsedIn(k).list),out=[];
  for(const x in KJD){if(x===k||used.has(x))continue;const v=KJD[x];if(!(v[3]||v[1])||Math.abs(v[0]-s0)>2)continue;const B=new Set(v[8]);let n=0;A.forEach(p=>{if(B.has(p))n++});
    const j=n/(A.size+B.size-n);if(j>=.5)out.push([x,j,v[3]||9999])}
  return out.sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,8).map(x=>x[0])}
// KANJIDIC writes kun readings as く.う (okurigana after the dot) and -prefixes as -; shown here as く(う), each once.
const kjKun=v=>[...new Set(String(v||'').split(/\s+/).filter(Boolean).map(x=>x.replace(/-/g,'').replace(/\.(.+)$/,'($1)')))].join(' ');
const kjRead=k=>{const x=KJD&&KJD[k];return x?[x[5],kjKun(x[6])].filter(Boolean).join('、'):''};
const kjChips=(list,cls='')=>list.map(k=>`<button type="button" class="kjc ${cls}" data-kj="${esc(k)}" lang="ja">${esc(k)}</button>`).join('');

// Stroke order from KanjiVG, drawn in the app's colors, with stroke numbers.
async function kjSvgFor(k){const cp=k.codePointAt(0).toString(16).padStart(5,'0');if(kjSvg.has(cp))return kjSvg.get(cp);
  const r=await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${cp}.svg`);if(!r.ok)throw new Error('kanjivg '+r.status);
  const t=await r.text();kjSvg.set(cp,t);return t}
function kjSvgEl(t){const doc=new DOMParser().parseFromString(t,'image/svg+xml'),s=doc.documentElement;if(!s||s.nodeName!=='svg')return null;
  s.querySelectorAll('script,foreignObject,a,image,use').forEach(n=>n.remove());s.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{if(/^on/i.test(a.name))n.removeAttribute(a.name)}));
  const el=document.importNode(s,true);el.removeAttribute('width');el.removeAttribute('height');el.setAttribute('class','kjsvg');el.setAttribute('role','img');return el}
function kjAnimate(svg){const ps=[...svg.querySelectorAll('[id^="kvg:StrokePaths"] path')];let d=0;
  ps.forEach(p=>{let L=100;try{L=p.getTotalLength()}catch(e){}p.style.transition='none';p.style.strokeDasharray=L;p.style.strokeDashoffset=L});
  svg.getBoundingClientRect();ps.forEach(p=>{const L=+p.style.strokeDasharray||100,t=Math.max(.25,L/120);p.style.transition=`stroke-dashoffset ${t}s linear ${d}s`;p.style.strokeDashoffset=0;d+=t+.08})}
const kjTop=svg=>{const top=svg.querySelector('[id^="kvg:StrokePaths"] > g');if(!top)return[];
  return [...top.children].filter(g=>g.nodeName==='g').map(g=>g.getAttribute('kvg:element')).filter(Boolean)};

// The kanji panel: opens as a sheet over whatever is on screen. Tapping a kanji inside moves the panel to it.
// Your words with this kanji: known means acquired, or reviewed and past learning. Each opens in the dictionary.
const kjKnown=c=>c.sus===2||c.q.st===2&&c.q.reps>0;
const kjWords=list=>list.map(c=>`<button type="button" class="lnk kjwd" data-dw="${esc(c.w)}">${esc(c.w)}</button>`).join('');
// from: the word it was opened from, in the popup or the dictionary. ‹ and the phone's back button go back a kanji, then to that word. × closes it all.
async function kjOpen(k,from){try{await Promise.all([kjLoad(),kjwLoad().catch(()=>{})])}catch(e){banner("The kanji list couldn't load. Check your connection and try again.",true);return}
  const up=from?dPark(from):null;if(dPop)dClose();const sh=lsheet('<div id="kjBody"></div>',null,up),box=sh.el.querySelector('#kjBody'),hist=[];
  const draw=k=>{const x=KJD[k]||[0,0,0,0,0,'','','',''],card=sFindK(k),g20=+x[11]>=5?11-x[11]:0,grade=g20?'school grade '+g20:x[1]?(x[1]<=6?'school grade '+x[1]:x[1]===8?'jōyō, secondary school':'name kanji'):'',
      rad=x[4]?KRAD[x[4]-1]:'',ui=kjUsedIn(k),like=kjLike(k),cw=kjCommon(k),cws=new Set(cw.map(x=>x.w)),mm=kjMine(k),mine=sLive().filter(c=>c.t!=='k'&&c.sus!==3&&c.w.includes(k)&&!cws.has(c.w)),knw=mine.filter(kjKnown).slice(0,16),lrn=mine.filter(c=>!kjKnown(c)).slice(0,16),parts=kjParts(k,1);
    box.innerHTML=`<h3><span>${hist.length||from?'<button type="button" class="kjback" aria-label="Back">‹</button> ':''}Kanji</span><button class="x" data-close aria-label="Close">×</button></h3>
      <div class="kjtop"><div class="kjbig" lang="ja">${esc(k)}</div><div class="kjsvgw" id="kjSvg"><span class="mute small">Loading stroke order…</span></div><button type="button" class="kjplay" id="kjAnim" aria-label="Play strokes" title="Play strokes">▶</button></div>
      <div class="kjm">${esc(x[7]||'')}</div>
      ${card&&(card.n||'').trim()?`<div class="kjmn"><span class="mute small">Mnemonic</span><pre>${esc(card.n.trim())}</pre></div>`:''}
      ${x[5]?`<div class="kjr"><span class="mute">On</span> <span lang="ja">${esc(x[5])}</span></div>`:''}${x[6]?`<div class="kjr"><span class="mute">Kun</span> <span lang="ja">${esc(kjKun(x[6]))}</span></div>`:''}
      <div class="mute small kjfx"><div>${[x[10]?'JLPT N'+x[10]:'',x[3]?'#'+x[3]+' most used':'',x[0]?x[0]+' strokes':'',rad?`radical ${rad} (${x[4]})`:'',grade,x[11]?'Kanken '+String(x[11]).replace(/^p/,'pre-'):''].filter(Boolean).map(t=>`<span>${t}</span>`).join(' ')}</div></div>
      <div class="kjsec" id="kjParts">${parts.length?`<b>Parts</b><div>${kjChips(parts)}</div>`:''}</div>
      ${cw.length?`<div class="kjsec"><b>Common words</b><div class="kjcws">${cw.slice(0,8).map(x=>kjCwItem(x,mm,1)).join('')}</div>${kjCwMore(cw.slice(8),mm,1)}</div>`:''}
      ${ui.list.length?`<div class="kjsec"><b>${ui.label}</b><div>${kjChips(ui.list)}</div></div>`:''}
      ${like.length?`<div class="kjsec"><b>Lookalikes</b><div>${kjChips(like)}</div></div>`:''}
      ${knw.length?`<div class="kjsec"><b>${cw.length?'Your other known words':'Your known words'}</b><div class="kjw" lang="ja">${kjWords(knw)}</div></div>`:''}
      ${lrn.length?`<div class="kjsec"><b>${cw.length?'Other words you\'re learning':'Words you\'re learning'}</b><div class="kjw" lang="ja">${kjWords(lrn)}</div></div>`:''}
      <div class="srsrow">${card?`<button type="button" id="kjCard">Edit kanji card</button><span class="mute small kjdk">Deck: ${esc(sDeckName(sDeckOfC(card)))}</span>`:`<button type="button" class="prim" id="kjAdd">+ Add as a card</button>`}</div>
      <p class="small kjlinks">Look it up: <a href="https://jisho.org/search/${encodeURIComponent(k)}%23kanji" target="_blank" rel="noopener">Jisho</a> · <a href="https://www.kanjidamage.com/kanji/search?utf8=%E2%9C%93&q=${encodeURIComponent(k)}" target="_blank" rel="noopener">Kanji Damage</a></p>
      <p class="mute small">KANJIDIC2 and KRADFILE (EDRDG, CC BY-SA 4.0). JLPT and Kanken levels: <a href="https://github.com/mifunetoshiro/kanjium" target="_blank" rel="noopener">Kanjium</a> (CC BY-SA 4.0); the JLPT levels are Jonathan Waller's unofficial lists. Stroke order: KanjiVG by Ulrich Apel (CC BY-SA 3.0).</p>`;
    const sv=box.querySelector('#kjSvg');kjSvgFor(k).then(t=>{if(!sv.isConnected)return;const el=kjSvgEl(t);if(!el){sv.innerHTML='';return}sv.innerHTML='';sv.append(el);
      if(!parts.length){const tp=kjTop(el).filter(p=>p!==k);if(tp.length)box.querySelector('#kjParts').innerHTML=`<b>Parts</b><div>${kjChips(tp)}</div>`}})
      .catch(()=>{if(sv.isConnected)sv.innerHTML='<span class="mute small">Stroke order couldn\'t load.</span>'});
    const a=box.querySelector('#kjAnim');a.onclick=()=>{const s=box.querySelector('.kjsvg');if(s)kjAnimate(s)};
    const ad=box.querySelector('#kjAdd');if(ad)ad.onclick=async()=>{await srsAddKanji([k],Date.now());draw(k)};
    const ed=box.querySelector('#kjCard');if(ed)ed.onclick=()=>srsEdit(card.id,true,again);
    const bk=box.querySelector('.kjback');if(bk)bk.onclick=()=>sh.el._back()||sh.close()};
  // What opened from here (Edit kanji card, a word in the dictionary) closes back to this page: same kanji, same place, cards up to date.
  const again=()=>{if(!sh.el.isConnected)return;const s=box.closest('.lsheet'),t=s.scrollTop;draw(box.querySelector('.kjbig').textContent);s.scrollTop=t};
  sh.el._again=again;sh.el._all=dictEnd;sh.el._deep=()=>hist.length;sh.el._back=()=>hist.length?(draw(hist.pop()),true):false;
  box.addEventListener('click',e=>{const dw=e.target.closest('[data-dw]');if(dw){dLookFor(dw.dataset.dw,sh.el);return}const b=e.target.closest('[data-kj]');if(b){const cur=box.querySelector('.kjbig').textContent;if(b.dataset.kj!==cur){hist.push(cur);draw(b.dataset.kj);box.closest('.lsheet').scrollTop=0}}});
  draw(k)}

// Tatoeba: a sentence with the word, i+1 first (the word is the only one you don't know yet, see ipRank in shadow.js), its English translation (hidden until you point at it or tap it) and a recording when there is one.
// Tatoeba's search answers slowly, so each word's sentences are kept on the device for 30 days (Cache Storage), and review cards
// fetch the next few cards' sentences ahead of time. A search that takes over 10 seconds gives up and offers Try again.
// The Tatoeba helper (a Cloudflare Worker, workers/tatoeba in the project files) keeps copies of sentence lists and recordings,
// so they load fast and keep playing if Tatoeba is slow or changes. When TBW is empty, or the helper doesn't answer, the app asks Tatoeba directly.
const TBW='https://tsumiage-tatoeba.jeffdsalazar-f71.workers.dev',TBAPI='https://api.tatoeba.org';
async function tbJson(path,ms){const one=async(b,t)=>{const ac=typeof AbortController!=='undefined'?new AbortController():null,to=setTimeout(()=>ac&&ac.abort(),t);
    try{const r=await fetch(b+path,ac?{signal:ac.signal}:undefined);if(!r.ok)throw new Error('tatoeba '+r.status);return await r.json()}finally{clearTimeout(to)}};
  if(TBW){try{return await one(TBW,Math.min(ms||10000,6000))}catch(e){}}return one(TBAPI,ms||10000)}
// Recordings. Since 2026 Tatoeba's API gives each recording's address as /v1/audio/ID/file, but Tatoeba serves the files at
// /v1/audios/ID/file (with an s), so the address it gives answers "not found" and ▶ played nothing. The app now tries, in order:
// the helper, the /audios/ address, the address Tatoeba gave, and Tatoeba's older address by sentence number.
// Only recordings their speaker lets others reuse are kept (Tatoeba refuses the rest outside its own site).
const tbPickAu=s=>(s&&s.audios||[]).find(a=>a&&a.license&&(a.download_url||a.id))||null;
function tbAuUrls(u,sid){const out=[],m=/\/audios?\/(\d+)\/file/.exec(u||'');
  if(m){if(TBW)out.push(TBW+'/audio/'+m[1]+(sid?'?s='+encodeURIComponent(sid):''));out.push(TBAPI+'/v1/audios/'+m[1]+'/file')}
  if(u)out.push(u);if(m&&sid)out.push('https://audio.tatoeba.org/sentences/jpn/'+encodeURIComponent(sid)+'.mp3');return [...new Set(out)]}
const tbAuUrl=au=>au?au.download_url||(au.id?TBAPI+'/v1/audios/'+au.id+'/file':''):'';
// Plays the first address that works, on one audio player made during the tap, so phones allow the later tries.
// The address that worked is tried first next time. fail() runs when none plays. Returns a stop function.
const tbAuOk=new Map();
function tbAuPlay(a,urls,o){o=o||{};let i=0,tok=0,t=0,fin=0;const k=urls[0],pref=tbAuOk.get(k);if(pref)urls=[pref,...urls.filter(x=>x!==pref)];
  const quit=()=>{fin=1;clearTimeout(t);a.onerror=a.onplaying=null};
  const next=()=>{if(fin)return;clearTimeout(t);if(i>=urls.length){quit();o.fail&&o.fail();return}
    const u=urls[i++],my=++tok,skip=()=>{if(my===tok&&!fin)next()};
    a.onerror=skip;a.onplaying=()=>{if(my!==tok)return;clearTimeout(t);tbAuOk.set(k,u);a.onerror=null};
    a.src=u;if(o.rate){a.defaultPlaybackRate=o.rate;a.playbackRate=o.rate}try{a.currentTime=0}catch(e){}
    t=setTimeout(skip,8000);
    let p;try{p=a.play()}catch(e){skip();return}
    if(p&&p.catch)p.catch(e=>{if(my!==tok||fin)return;if(e&&e.name==='NotAllowedError'){quit();o.fail&&o.fail();return}skip()})};
  next();return()=>{quit();try{a.pause()}catch(e){}}}
try{self.caches&&['ts-tatoeba','ts-tatoeba-2'].forEach(k=>caches.delete(k).catch(()=>{}))}catch(e){}
const tbMem=new Map(),tbRk=new Map(),tbWait=new Map(),TBC='ts-tatoeba-3',TBK=w=>'https://tsumiage.atljapanese.com/__tb/'+encodeURIComponent(w),TBDAY=30*864e5;
// What's asked for is in quotes, so Tatoeba looks for the word as it's written; | is or. Without quotes it finds the word's characters anywhere in a sentence:
// 574 sentences for びっしり, one of them with the word in it, and the app gets 40 of them at random.
const tbAsk=l=>l.map(x=>'"'+x.replace(/["\\]/g,'')+'"').join(' | ');
// short: the 40 shortest instead of 40 at random.
async function tbFetch(q,short){const j=await tbJson(`/v1/sentences?lang=jpn&q=${encodeURIComponent(q)}&sort=${short?'words':'random'}&limit=40&trans:lang=eng&include=audios`,10000);
  return (j.data||[]).map(s=>{const tr=[].concat(...(s.translations||[]).map(t=>Array.isArray(t)?t:[t])).find(t=>t&&t.lang==='eng'),au=tbPickAu(s);
    return tr?{id:s.id,text:s.text,en:tr.text,audio:tbAuUrl(au),by:au&&au.author||'',lic:au&&au.license||''}:null}).filter(Boolean).filter(s=>s.text.length<120)}
async function tbStored(w){try{if(!self.caches)return null;const c=await caches.open(TBC),r=await c.match(TBK(w));if(!r)return null;const o=await r.json();return o&&Date.now()-o.t<(o.l.length?TBDAY:TBDAY/10)?o.l:null}catch(e){return null}}
async function tbStore(w,l){try{if(!self.caches)return;const c=await caches.open(TBC);await c.put(TBK(w),new Response(JSON.stringify({t:Date.now(),l}),{headers:{'Content-Type':'application/json'}}))}catch(e){}}
function tbGet(q,short){const w=short?q+' short':q;if(tbMem.has(w))return Promise.resolve(tbMem.get(w));if(tbWait.has(w))return tbWait.get(w);
  const p=(async()=>{let list=await tbStored(w);if(!list){list=await tbFetch(q,short);tbStore(w,list)}
    tbMem.set(w,list);return list})();
  tbWait.set(w,p);p.then(()=>tbWait.delete(w),()=>tbWait.delete(w));return p}
// A sentence can have the word's characters without having the word (日本 for 本, 生き甲斐 for 甲斐), so each one is checked before it's shown: the card's word has to
// be in it, in any form, as a word of its own.
// Where the word could be, going by its spelling alone: [start, length] of its longest form there (食べた for 食べる).
function tbForm(w,e,t){let k=-1;for(let i=0;i<w.length;i++)if(kjAny(w[i])||/[々ヶァ-ヺー]/.test(w[i]))k=i;const h=w.slice(0,k+1)||w[0],out=[];
  for(let p=t.indexOf(h);p>=0;p=t.indexOf(h,p+1))for(let l=Math.min(t.length-p,w.length+8);l>=h.length;l--){const x=t.substr(p,l);if(l===1&&w.length>1&&!kjAny(x))break;if(x===w||dDeinflect(x).some(c=>c.w===w&&c.r.length&&(!e||dFits(e,c.t)))){out.push([p,l]);break}}
  return out}
// Where it is, going by the split the word colors use. One kanji next to another kanji or a number is only that word when it's a suffix or a counter (健康的, 100円).
// Otherwise the word has to start and end where the split has a cut (嫌い, which the split takes from 嫌う; 二人, cut as 二 + 人), or stand in a set phrase
// (気になる) or after お (お土産). A word in hiragana alone counts only as the split reads it: おい isn't in においがする, nor あぶる in あぶれた. Null when it isn't there. When the dictionary can't be reached, or takes longer than ms, the spelling decides, as long as a word in kanji
// alone has no other kanji touching it.
async function tbAt(c,e,t,ms){const w=c.w,f=tbForm(w,e,t),miss=dMiss,kj=i=>kjAny(t[i]),num=i=>/[0-9０-９]/.test(t[i]||'');if(!f.length&&!e)return null;
  const ok=f.filter(([p,l])=>!(kj(p-1)&&kj(p)&&(l===1||l<3&&!/[ぁ-ん]$/.test(w)))&&!(kj(p+l)&&kj(p+l-1)&&l<3)&&!(num(p)&&num(p-1)));
  let ts=null;try{ts=await Promise.race([mnTok(t),new Promise(r=>setTimeout(()=>r(null),ms))])}catch(x){}if(!ts||dMiss!==miss)return ok[0]||null;
  const x=ts.find(([p,l,it],i)=>{const id=!!e&&it.e[0]===e[0],n=num(p-1),near=l===1&&kj(p)&&(n||kj(p-1)||kj(p+1));if(!id&&it.form!==w||mnPiece(t,ts,i)||l===1&&w.length>1&&!kj(p))return false;
    return !near||id&&it.form===w&&(n||[...dPos(it.e)].some(y=>/suf$|^ctr$/.test(y)))});if(x)return x.slice(0,2);
  const cut=i=>!ts.some(([q,n])=>q<i&&q+n>i);const kn=!/[^ぁ-んー]/.test(w);
  return ok.find(([p,l])=>cut(p)&&cut(p+l)&&!(kn&&ts.some(([q,n])=>q===p&&n===l))||ts.some(([q,n,it])=>q<=p&&q+n>=p+l&&(!kn&&dPos(it.e).has('exp')||l>1&&q===p-1&&n===l+1&&/[おご御]/.test(t[q]))))||null}
// The word's dictionary entry, or null when it takes longer than ms.
const tbEn=(c,ms)=>Promise.race([sEntry(c).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),ms))]);
// The sentences of a list that have it, with s.at set. Recorded and short ones are looked at first, the ones where the word touches another kanji last.
// It stops at 12, or at 6 once 24 have been looked at, since each one downloads pieces of the dictionary.
async function tbWith(list,c,end){let e=null;const left=()=>Math.max(50,end-Date.now());e=await tbEn(c,left()/2);const far=s=>{const i=s.text.indexOf(c.w);return i>=0&&(kjAny(s.text[i-1])||kjAny(s.text[i+c.w.length]))&&kjAny(c.w)?1:0};
  const l=list.map(s=>[far(s),s]).sort((a,b)=>a[0]-b[0]||tbPre(a[1],b[1])).map(x=>x[1]),out=[];
  for(let i=0;i<l.length&&out.length<(i<24?12:6);i+=12){const at=await Promise.all(l.slice(i,i+12).map(s=>tbAt(c,e,s.text,left())));at.forEach((a,k)=>{if(a)out.push(Object.assign({},l[i+k],{at:a}))})}
  return out.slice(0,12)}
// A word's sentences: as the card writes it, then, when fewer than three have it, its other endings (tbStem), then, when none has it, its other spellings.
async function tbFor(c,ms,short){const end=Date.now()+ms;let l=await tbWith(await tbGet(tbAsk([c.w]),short),c,end);
  const more=async q=>{if(!q.length)return;let m;try{m=await tbWith(await tbGet(tbAsk(q),short),c,Math.max(end,Date.now()+1500))}catch(e){if(l.length)return;throw e}l=l.concat(m.filter(s=>!l.some(x=>x.id===s.id))).slice(0,12)};
  if(l.length>2)return l;const e=await tbEn(c,1000),w=c.w;
  // One kanji is looked for with a particle after it, since most sentences with 学 have 学校 or 大学.
  await more(w.length===1&&kjAny(w)?['が','を','は','に','の'].map(p=>w+p):[tbStem(w,e)].filter(Boolean));
  // にこにこ for ニコニコ, からみつく for 絡みつく.
  if(!l.length&&e)await more([...new Set([...e[1],...e[2]].map(f=>f[0]).filter(f=>f!==w&&f.length>1).slice(0,4).map(f=>tbStem(f,e)||f))]);
  return l}
// The part of a verb or adjective that doesn't change (食べる → 食べ, つまずく → つまず, 愛する → 愛), or '' when there's none. One hiragana alone (the な of なる) is in
// nearly every sentence, so it isn't searched.
function tbStem(w,e){if(w.length<2||!/[ぁ-ん]$/.test(w)||e&&![...dPos(e)].some(p=>/^(v[1-5kszn]|vs-|adj-i)/.test(p)))return '';
  const h=/[^ぁ-ん][すく]る$|...[すく]る$/.test(w)?w.slice(0,-2):w.slice(0,-1);return h.length>1||kjAny(h)?h:''}
const tbPre=(a,b)=>(b.audio?1:0)-(a.audio?1:0)||a.text.length-b.text.length;
// Sentences for a card, best first (see ipRank). The order is kept for the session, so a card shows its sentence at once the next time.
const tbRkW=new Map();
function tbReady(c,ms){const k=c.w+'|'+(c.r||'');if(tbRk.has(k))return Promise.resolve(tbRk.get(k));if(tbRkW.has(k))return tbRkW.get(k);
  const p=(async()=>{const l=await tbFor(c,Math.max(ms||0,4000));if(l.length)await ipRank(l,c,s=>s.text,{pre:tbPre,ms:ms||3500});const out=ipOrder(l,tbPre);tbRk.set(k,out);return out})();
  tbRkW.set(k,p);p.then(()=>tbRkW.delete(k),()=>tbRkW.delete(k));return p}
// Only the i+1 sentences for a card, for Suggest a sentence in Edit card (sents.js). When there are none among the usual ones, the shortest on Tatoeba are looked at
// too. The longest comes first, since it says the most about the word. It throws when the words around it couldn't be looked up, so nothing passes for i+1 unchecked.
async function tbI1(c){const only=async l=>{if(!l.length)return l;l=l.map(s=>Object.assign({},s,{u:null}));const miss=dMiss;await ipRank(l,c,s=>s.text,{pre:tbPre,ms:8000});
    if(dMiss!==miss||l.some(s=>s.u==null))throw new Error('dictionary');return l.filter(s=>s.u===0)};
  let l=await only(await tbReady(c,6000));if(!l.length)l=await only(await tbFor(c,6000,1));return l.sort((a,b)=>b.text.length-a.text.length)}
// Fetch ahead for the next review cards, a couple at a time, so their sentences are ready when the answer shows.
let tbQ=[],tbOn=0;function tbAhead(cs){if(!cs||!cs.length)return;tbQ=cs.filter(c=>c&&c.t!=='k'&&!(snGot(c)||(c.s?[1]:[])).length&&!tbRk.has(c.w+'|'+(c.r||''))).slice(0,6);while(tbOn<2&&tbQ.length)tbRun()}
function tbRun(){const c=tbQ.shift();if(!c)return;tbOn++;tbReady(c,6000).catch(()=>{}).finally(()=>{tbOn--;if(tbQ.length)tbRun()})}
// ▶ on an example: the recording, or the device's Japanese voice when there is none or it doesn't play, with a short note saying so.
let tbA=null,tbStop=null;
function tbSay(host,s){const n=host.querySelector('.tbnote'),say=m=>{if(n){n.textContent=m;n.hidden=!m}};say('');const v=()=>'speechSynthesis' in window&&(typeof shVoiceOk!=='function'||shVoiceOk());
  if(tbStop)tbStop();try{speechSynthesis.cancel()}catch(e){}
  if(!s.audio){if(v()){dSay(s.text);say("There's no recording of this sentence, so your device read it.")}else say("There's no recording of this sentence, and this device has no Japanese voice to read it.");return}
  if(!tbA)tbA=new Audio();
  tbStop=tbAuPlay(tbA,tbAuUrls(s.audio,s.id),{fail:()=>{if(v()){dDevSay(s.text);say("Tatoeba's recording didn't play, so your device read it.")}else say("Tatoeba's recording didn't play. Try again later.")}})}
// The Tatoeba box on the answer side. It has the same place and form as a card's own sentence (sSentBox in srs.js): the sentence with ▶ at its right, then where it's from.
// inReview: the one shown is the card's sentence (sv.sx), so it gets its furigana the same way and stays when the card is drawn again.
function tbBox(host,c,inReview){const w=c.w,msg=t=>{host.classList.add('no');host.innerHTML=`<div class="snline"><div class="mute small">${t}</div></div>`};let i=0,list=[];
  const one=()=>{const s=list[i%list.length],o=inReview&&sv.sx&&sv.sx.tb===s?sv.sx:null,x=o||sTbX(s),was=o&&host.querySelector('.srvst0'),sh=shHasS(s.id),pl=s.audio?'Play recording':"Play with your device's voice";if(inReview)sv.sx=x;host.classList.remove('no');
    host.innerHTML=`<div class="srvs tbj tslook" lang="ja" data-src="${esc(x.src)}"><span class="srvst0">${was?was.innerHTML:sHl(x.s,x.f,w)}</span></div><button type="button" class="dlsay srvsp" data-tb="play" aria-label="${pl}" title="${pl}">▶</button>
      <div class="snline"><div class="snsrc mute small">Tatoeba example</div>${list.length>1?'<button type="button" class="lnk" data-tb="next">Another</button>':''}</div>${s.audio?`<button type="button" class="dlsay shbtn" data-tb="sh" aria-pressed="${sh}" aria-label="${sh?'In shadowing. Tap to remove':'Add to shadowing'}" title="${sh?'In shadowing (tap to remove)':'Add to shadowing'}">${SH_MIC}</button>`:''}
      <div class="tbt"><div class="tbnote mute small" role="status" hidden></div><div class="tbe" tabindex="0" title="Point at it or tap to show the English">${esc(s.en)}</div>
      <div class="tbm mute"><a href="https://tatoeba.org/en/sentences/show/${encodeURIComponent(s.id)}" target="_blank" rel="noopener">Tatoeba #${esc(String(s.id))}</a> · CC BY 2.0 FR${s.audio&&s.by?` · recording by ${esc(s.by)}${s.lic?' ('+esc(s.lic)+')':''}`:''}</div></div>`;
    if(inReview)sSent(c,x,true)};
  host.onclick=e=>{const b=e.target.closest('[data-tb]');if(b){e.stopPropagation();if(b.dataset.tb==='next'){i++;one()}else if(b.dataset.tb==='sh'){const s=list[i%list.length];shToggleS({id:s.id,j:s.text,en:s.en,au:s.audio,by:s.by,f:s.text.substr(...s.at)});one()}else{const s=list[i%list.length];tbSay(host,s)}return}
    const en=e.target.closest('.tbe');if(en)en.classList.toggle('on')};
  const got=l=>{if(!host.isConnected)return;list=l;if(!l.length){msg(`Tatoeba has no sentence with <span lang="ja">${esc(w)}</span> and an English translation.`);return}i=Math.max(0,inReview&&sv.sx&&sv.sx.tb?l.indexOf(sv.sx.tb):0);one()},l=tbRk.get(w+'|'+(c.r||''));
  // Nearly always here already (tbAhead), and then it's drawn with the rest of the answer. While it isn't, the box keeps its room, so the meanings don't jump.
  if(l)return got(l);
  const go=()=>{msg('Loading…');host.classList.remove('no');tbReady(c,1500).then(got).catch(()=>{if(!host.isConnected)return;msg(`Tatoeba didn't answer in time. <button type="button" class="lnk" data-tbr>Try again</button> · <a href="https://tatoeba.org/en/sentences/search?from=jpn&to=eng&query=${encodeURIComponent(w)}" target="_blank" rel="noopener">Search Tatoeba</a>`);
    host.querySelector('[data-tbr]').onclick=e=>{e.stopPropagation();go()}})};
  go()}
