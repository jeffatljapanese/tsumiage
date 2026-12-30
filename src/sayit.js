// ---------- Phrases (named Say it before): read the English and the situation, say it in Japanese from memory, then check ----------
// The second part of Speaking: an SRS of its own, apart from the cards. The phrases (dict/say.json) are 5 for each Genki and Quartet lesson, in words
// and grammar the student has by then. A phrase opens once its lesson's grammar is done and its words are known (cvKnown), so the first ones open a
// lesson into Genki. The first time a phrase comes up it's heard and repeated, and it comes back from memory in the same session. From then on it's
// scheduled like a card (siNext): the same FSRS-7, target recall and four grades. The student decides: the same meaning in other words counts.
// Nothing here is in SR.cards or SR.revs, so phrases aren't in card counts, known words, leeches, Stats, badges or Reviews today.
// Recorded with VOICEVOX Nemo (audio/say/<number>.mp3). A phrase with the student's own detail in it is read by the device's voice.
// st.say = {q:{number:schedule (SQK)}, off:{number:[1 removed or 0 brought back, when]}, me:{field:{e,j}}, ok:1 once Your details has been seen or saved}.
// p:{number:[days said, last day, next day, first day]} is from before Dec 28, 2026, when a phrase was finished after 3 days (siMove). It all syncs with the sheet.
// The city used to be their hometown, under the same name (home), so one saved before is still there to keep or change.
// An allergy stays on this device only (SIAL), so it's never on the sheet a student can share.
const SIAL=STORE+'-sayal',SI_NEW=5,SI_MISS=3,SQK=['st','S','Sf','D','reps','lap','last','due','ivl','first','r'];
// The details a phrase can use. t: its name, l: over the box, h: an example in the empty box, no: the button for having none, p: picks show at once.
// u: only a student who filled it in gets its phrases, so nobody practices talking about a cat they don't have.
const SIF={name:{t:'Name',l:'Your name in English'},job:{t:'Job',l:'Job',h:'Like nurse or student',no:'No job'},hobby:{t:'Hobby',l:'Hobby',h:'Like cooking or games'},
  country:{t:'Country',l:"Country you're from",h:'Like Canada'},home:{t:'City',l:'City you live in',h:'Like Seattle'},known:{t:'Your city',l:'What your city is known for',h:'Like music or mountains'},
  sib:{t:'Brother or sister',l:'A brother or sister',h:'Like older brother',u:1},fam:{t:'Partner or child',l:'Your partner or child',h:'Like wife, boyfriend or son',u:1},
  pet:{t:'Pet',l:'Pet',h:'Like dog or cat',no:'No pet',u:1},petn:{t:"Pet's name",l:"Your pet's name in English",u:1},
  food:{t:'Favorite Japanese food',l:'Favorite Japanese food',h:'Like ramen'},drink:{t:'Drink',l:'A drink you like',h:'Like coffee or beer'},dislike:{t:"Food you don't like",l:"A food you don't like",h:'Like natto',no:'I eat everything'},
  allergy:{t:'Food allergy',l:'Food allergy',h:'Like peanuts',no:'No allergies',s:'This stays on this device.'},
  start:{t:'Why you study Japanese',l:'What made you want to learn Japanese?',h:'Like anime, games or family',p:1},years:{t:"How long you've studied",l:'How long have you studied Japanese?',h:'Like 6 months or 2 years'},city:{t:'Place in Japan',l:'A place in Japan you want to go to',h:'Like Kyoto or Hokkaido'}};
const SI_TP=[['You',['name','job','hobby']],['Home',['country','home','known']],['Family',['sib','fam']],['Pet',['pet','petn']],['Food',['food','drink','dislike','allergy']],['Japan',['start','years','city']]];
const SI_NM=['name','home','petn'];
const siSay=()=>{let d=st.say;if(!d||typeof d!=='object')d=st.say={};for(const k of ['p','q','off','me'])if(!d[k]||typeof d[k]!=='object')d[k]={};return d};
const siMe=f=>{if(f!=='allergy')return siSay().me[f]||null;try{return JSON.parse(localStorage.getItem(SIAL)||'null')}catch(e){return null}};
function siMeSet(f,v){if(f==='allergy'){try{v?localStorage.setItem(SIAL,JSON.stringify(v)):localStorage.removeItem(SIAL)}catch(e){}return}
  const m=siSay().me;if(v)m[f]=v;else delete m[f];save()}
// ----- The schedule -----
// A phrase's schedule is a card's (c.q in srs.js), kept as a short row in the order of SQK.
const siQ=n=>{const a=siSay().q[n];if(!a)return null;const q={step:0,v:FSRS_V};SQK.forEach((k,i)=>q[k]=a[i]||0);return q};
const siSet=(n,q)=>{siSay().q[n]=SQK.map(k=>Math.round((q[k]||0)*1e4)/1e4)};
// The next state after a grade: a card's (fNext), without the 1 and 10 minute steps. Again brings the phrase round again in the same session, and any
// other grade sets the day it comes back. A phrase just missed can come back the next day, as a card does after its step.
function siNext(q,g,now,fz){sPref();const re=q.S&&(q.st===1||q.st===3),o=fNext(Object.assign({},q,{step:0,st:g===1?q.S?q.st:0:re&&g>2?3:2}),g,now,fz);
  if(g===1)o.due=now;o.first=q.first||now;return o}
// Progress from before there was a schedule, once: a phrase said on 1, 2 or 3 days gets the schedule of a card answered Good on days that far apart, and keeps the day
// it was due. A finished one had none, so it gets its next day. One said later on a device that still has the old version counts as a Good that day.
function siMove(){const d=siSay(),at=k=>k?+parse(k)+6e4:0;let ch=false;for(const n in d.p){const x=d.p[n];if(!Array.isArray(x))continue;const L=at(x[1]);let q=siQ(n);
    if(q){if(!L||sMid(L)<=sMid(q.last))continue;q=siNext(q,3,L)}
    else if(!x[0]||!L)q={st:1,first:at(x[3])||Date.now(),due:x[2]?+parse(x[2]):0};
    else{q={first:at(x[3])||L};for(const g of [[0],[2,0],[9,7,0]][Math.min(3,x[0])-1])q=siNext(q,3,sDayDue(L,-g)+6e4);if(x[2])q.due=+parse(x[2])}
    siSet(n,q);ch=true}
  if(ch)save()}
const siGone=n=>(siSay().off[n]||[])[0]===1;
let siP=null,siD=null;
const siLoad=()=>siP||(siP=fetch('dict/say.json').then(r=>{if(!r.ok)throw new Error('say '+r.status);return r.json()}).then(j=>siD=j).catch(e=>{siP=null;throw e}));
const siPlain=s=>String(s).replace(GRB,'$1');
// The lesson your grammar has reached: the furthest one finished here, or a whole book if your learning stage is past it (Genki before Tsumiage).
function siTop(){const s=curStage();let t=s>=3?112:s>=2?23:0;for(let l=1;l<=112;l++)if((l<=23||l>100)&&l>t&&gkDr(l).length&&gkGramOK(l))t=l;return t}
const siOff=f=>{const v=siMe(f);return f==='petn'&&(siMe('pet')||{}).no?true:v?!!v.no:!!SIF[f].u};
// A phrase about something the student doesn't have is left out, and the one that stands in for it (p[7] is the first one's number) takes its place.
const siHid=p=>p[6]?siOff(p[6]):p[7]?!siSay().q[p[0]]&&!siHid(siD.p.find(x=>x[0]===p[7])):false;
const siMiss=(p,K)=>p[5].filter(([id,f])=>!cvIs(K,id,f));
function siOpen(){siMove();const t=siTop(),K=cvKnown();return siD.p.filter(p=>siSay().q[p[0]]||p[1]<=t&&!siMiss(p,K).length).filter(p=>!siHid(p)&&!siGone(p[0]))}
const siDay=n=>{const d=today();d.setDate(d.getDate()+n);return key(d)};
// The English side of a slot: {a:dog} a dog, {my:wife} my wife, {nat:American} the word for people from there, {annat:American} an American.
const siArt=s=>/^(an?|two|three|my|the) /i.test(s)||/(kids|children|[^su]s)$/i.test(s)?s:(/^[aeiou]/i.test(s)?'an ':'a ')+s;
function siEnS(p,v){return p[3].replace(/\{(?:(a|my|nat|annat):)?(.*?)\}/,(m,k,d,at)=>{const own=v&&v.j,n=own&&/nat$/.test(k||'')?(siD.n||{})[siPlain(v.j)]:'';
  let s=!own?d:n||(p[6]==='name'||p[6]==='petn'?v.e:v.t||v.e);if(k==='a'||k==='annat')s=siArt(s);else if(k==='my')s=/^(an?|my|our|the) /i.test(s)?s:'my '+s;else if(k==='nat'&&own&&!n)s='from '+s;
  return'{'+(at?s:s[0].toUpperCase()+s.slice(1))+'}'})}
// A phrase with the student's own details in it, ready to show.
// %ポートランド% is the city in a phrase about something else there. It's the student's own once they've filled in the phrase's own box, so Portland's coffee is never said of Boise.
const siTown=(s,v,en)=>s.replace(/%(.*?)%/,(m,d,at)=>{const c=siMe('home');return!(v&&v.j)?d:c&&c.j?(en?c.t||c.e:c.j):en?(at?'my':'My')+' city':'うちの町[まち]'});
function siItem(p,m){const f=p[6],v=f?siMe(f):null,j=siTown(v&&v.j?p[2].replace(/\{.*?\}/,'{'+v.j+'}'):p[2],v),e=siTown(siEnS(p,v),v,true),J=j.replace(/[{}]/g,'');
  return{k:'p',p,m,f,own:!!(v&&v.j),jr:j,e,s:p[4],fz:Math.random(),j:siPlain(J),say:v&&v.j?siPlain(J):'',au:v&&v.j?'':'audio/say/'+p[0]+'.mp3',en:''}}
// What's due now, and the new ones left for today.
function siDue(){const now=Date.now(),o=siOpen(),t0=sMid(now),left=SI_NEW-Object.keys(siSay().q).filter(n=>siQ(n).first>=t0).length;
  return{o,due:o.filter(p=>{const q=siQ(p[0]);return q&&q.due<=now}),nw:o.filter(p=>!siSay().q[p[0]]).slice(0,Math.max(0,left))}}
// The day the next ones come up, once today's are done.
function siDayNext(){const o=siOpen(),tm=siDay(1),n=o.filter(p=>siQ(p[0])).map(p=>key(new Date(siQ(p[0]).due))).sort()[0];return o.some(p=>!siQ(p[0]))||n&&n<tm?tm:n}
const siWhen=()=>{const d=siDayNext();return d?`More on ${parse(d).toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})}.`:'More phrases open as you finish lessons.'};
// m: h hear it and repeat, r from memory.
function siPick(){const d=siDue();return[...shShuf(d.due).map(p=>siItem(p,'r')),...d.nw.map(p=>siItem(p,'h')),...d.nw.map(p=>siItem(p,'r'))]}
// Review ahead: the 5 due soonest. The grades count, as in Review ahead for cards.
const siAhead=()=>siOpen().filter(p=>siQ(p[0])).sort((a,b)=>siQ(a[0]).due-siQ(b[0]).due).slice(0,5).map(p=>siItem(p,'r'));

// ----- The button on Speaking -----
async function siPanel(){const b=$('shSay'),n=$('shYn');if(!b)return;
  try{await siLoad();await SR.ready;const d=siDue();n.textContent=d.o.length?[d.due.length?`${d.due.length} due`:'',d.nw.length?`${d.nw.length} new`:''].filter(Boolean).join(' · ')||'None due today':'None open yet'}catch(e){n.textContent=''}
  const g=siD?siD.p.filter(p=>siGone(p[0])).length:0;$('shOff').hidden=!g;$('shOff').textContent=`Removed phrases (${g})`}
if($('shSay')){$('shSay').onclick=()=>shOpen({kind:'p'});$('shMe').onclick=()=>siBox();$('shOff').onclick=()=>siOffs()}

// ----- The practice screen, in Shadowing's own (shOpen) -----
async function siStart(ahead){const tok=sh.tok;$('shN').textContent='Phrases';$('shC').innerHTML='<p class="mute">Getting your phrases…</p>';siFoot('');
  try{await siLoad();await SR.ready}catch(e){if(sh&&tok===sh.tok){$('shC').innerHTML='<p class="mute">The phrases didn\'t load. Check your connection and try again.</p>'}return}
  if(!sh||tok!==sh.tok)return;if(!siSay().ok&&!ahead&&siOpen().length){siAsk();return}
  sh.items=ahead?siAhead():siPick();sh.takes=[];sh.heard=[];sh.i=0;sh.done=new Set();sh.face=0;siDraw();if(sh.items[0]&&sh.items[0].m==='h')shListen()}
const siFoot=h=>{const f=sh.el.querySelector('.shf');f.innerHTML=h;f.onclick=e=>{const b=e.target.closest('[data-si]');if(b)siGo(b.dataset.si)};f.hidden=!h;f.style.display=h?'':'none'};
const siSlot=(t,f,ja)=>{const m=/^([^{]*)\{(.*?)\}(.*)$/.exec(t),h=s=>ja?gRuby(s):esc(s);return m?`${h(m[1])}<button type="button" class="siown" data-siown="${f}" aria-label="Change: ${esc(SIF[f].t)}">${h(m[2])}</button>${h(m[3])}`:h(t)};
function siDraw(){if(!sh)return;const c=$('shC');c.scrollTop=0;if(!sh.items.length){siNone();return}
  if(sh.i>=sh.items.length){const said=sh.said||new Set();$('shN').textContent='Done';
    c.innerHTML=`<div class="srvdone"><b>${said.size?`You said ${said.size} from memory`:'End of the list'}</b><p class="mute">${siWhen()}</p></div>`;siFoot('<button type="button" class="prim srvshow" data-si="end">Close</button>');return}
  const it=sh.items[sh.i],hear=it.m==='h',back=hear||sh.face===1,say='<div class="sisay"><div id="shH" aria-live="polite"></div><p class="shmsg" id="shS" aria-live="polite"></p></div>';$('shN').textContent=`${sh.i+1} / ${sh.items.length} · Phrases`;
  c.innerHTML=`<p class="mute sis">${esc(it.s)} <span class="siys">You say:</span></p><div class="sie${back?' sm':''}">“${siSlot(it.e,it.f)}”</div>`+(back
    ?`<div class="siln"></div><div class="srvs sij" lang="ja" id="siJ">${siSlot(it.jr,it.f,true)}</div>${say}<div class="shbtns sibt"><button type="button" id="shL">▶ Listen</button><button type="button" id="shR">● Record</button></div>`:`${say}<div class="shbtns sibt one"><button type="button" id="shR">● Record</button></div>`)
    +`<div class="shmeter" aria-hidden="true"><i id="shM"></i></div><div class="sirow">${back?`<label class="sisl"><input type="checkbox" id="shSlow" ${shPref().slow?'checked':''}> Slow</label>`:''}<button type="button" class="lnk sioff" id="siX">Don't show this phrase</button></div>`;$('siX').onclick=siDrop;
  siFoot(hear?'<button type="button" class="prim srvshow" data-si="next">Next</button>':back?siGrades(it)
    :'<button type="button" class="prim srvshow" data-si="show">Show answer</button>');
  if($('shL'))$('shL').onclick=()=>{shAc();const was=sh.playing==='m';shStopAll();if(was)shUi();else shListen()};$('shR').onclick=()=>{shAc();shRec()};
  if($('shSlow'))$('shSlow').onchange=e=>shPrefSet({slow:e.target.checked?1:0});
  siMsg();sttDraw();shUi()}
// The four grades, with when each one brings the phrase back. Missed 3 times in a session, it waits until tomorrow (a card does too, sMissBury).
const siRow=n=>siQ(n)||{st:0,first:Date.now()},siLast=it=>(it.miss||0)+1>=SI_MISS;
const siGrades=it=>{const now=Date.now(),q=siRow(it.p[0]);return`<div class="srvg">${['Again','Hard','Good','Easy'].map((t,i)=>`<button type="button" class="g${i+1}" data-si="g${i+1}"><span class="iv">${i?sWait(siNext(q,i+1,now,it.fz),now):siLast(it)?'1d':'today'}</span><b>${t}</b></button>`).join('')}</div>`};
// The line over the buttons: what to do now. On a new phrase, what was heard takes its place.
const siSeen=()=>sh.items.slice(0,sh.i).some(q=>q.p===sh.items[sh.i].p);
function siMsg(t){const s=$('shS');if(!s)return;const it=sh.items[sh.i];s.textContent=t||(!it?'':it.m==='h'?sh.heard[sh.i]?'':'Listen, then record yourself.':sh.face===1?'Other words with the same meaning count too.':(siSeen()?'You just practiced this one. ':'')+'Say it in Japanese, then check it.')}
// After a take is checked: the parts of the sentence that matched are green, the rest is red with a wavy line under it, and what was heard is under the sentence.
function siHeard(){const box=$('shH'),J=$('siJ'),it=sh.items[sh.i];if(!box||!it)return;let h=sh.heard[sh.i];
  // A detail changed since the take: the marks belong to the old sentence.
  if(h&&h.ms&&h.ms.map(g=>g.s).join('')!==it.j)h=sh.heard[sh.i]=null;
  if(J){J.innerHTML=siSlot(it.jr,it.f,true);if(h&&h.ms)siMark(J,h.ms)}
  const p=t=>`<p class="mute">${t}</p>`,all=h&&h.ms&&h.ok>=h.n;
  box.innerHTML=!h?'':h.wait?p('Checking…'):h.err?p(esc(h.err)):!h.ms?p("Couldn't make out words in that recording. Try again a little closer to the microphone."):(all?p('It all matched.'):'')+(all&&!h.extra?'':p(`Heard: <span lang="ja">${esc(h.text)}</span>`));
  if(J&&h&&h.ms)J.scrollIntoView({block:'nearest'})}
// The marks go on the letters themselves, so the readings over the kanji and the student's own word stay as they were.
function siMark(J,ms){const st=ms.flatMap(g=>[...g.s].flatMap(c=>Array(c.length).fill(g.bad?'shno':g.k?'shok':''))),w=document.createTreeWalker(J,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentNode.closest('rt')?2:1}),ns=[];while(w.nextNode())ns.push(w.currentNode);let i=0;
  for(const n of ns){const t=n.data,f=document.createDocumentFragment();for(let a=0;a<t.length;){let b=a+1;while(b<t.length&&st[i+b]===st[i+a])b++;const c=st[i+a],x=c?document.createElement('span'):null;if(x){x.className=c;x.textContent=t.slice(a,b)}f.append(x||t.slice(a,b));a=b}i+=t.length;n.replaceWith(f)}}
// Nothing to do: either no phrase is open yet, or today's are done.
function siNone(){const o=siOpen(),c=$('shC');$('shN').textContent='Phrases';
  if(!o.length){const t=siTop(),K=cvKnown(),p=siD.p.find(x=>!siHid(x)&&(x[1]>t||siMiss(x,K).length)),l=p?p[1]:1,w=[...new Map(siD.p.filter(x=>x[1]===l).flatMap(x=>siMiss(x,K)).map(x=>[x[0],x[1]])).values()].slice(0,5);
    c.innerHTML=`<div class="srvdone"><b>Phrases open as you study</b><p class="mute">The next ones open with ${l>100?'Quartet':'Genki'} lesson ${l>100?l-100:l}, once you ${[l>t?'finish its grammar drills':'',w.length?'know the words in them':''].filter(Boolean).join(' and ')}.</p>${w.length?`<p class="mute" lang="ja">${w.map(esc).join('、')}</p>`:''}</div>`;
    siFoot('<button type="button" class="prim srvshow" data-si="end">Close</button>');return}
  c.innerHTML=`<div class="srvdone"><b>That's all for today</b><p class="mute">${siWhen()}</p></div>`;
  siFoot('<div class="sigr"><button type="button" data-si="ahead">Review ahead</button><button type="button" class="prim" data-si="end">Close</button></div>')}
function siGo(a){if(!sh||sh.kind!=='p')return;const it=sh.items[sh.i];
  if(a==='end'){shClose();return}if(a==='ahead'){siStart(true);return}if(a==='skip'||a==='start'){const b=$('shC').querySelector('.siform');if(a==='start'&&b&&!b._ok())return;if(a==='skip'&&b)b._keep();siSay().ok=1;save();siStart();return}
  if(!it||sh.rec||sh.wait)return;
  if(a==='show'){if(sh.face===1)return;shAc();sh.face=1;siDraw();shListen();return}
  shStopAll();const n=it.p[0],now=Date.now(),g=+a[1];
  if(a==='next'){if(!siQ(n)){siSet(n,{st:1,first:now,due:now});save()}}
  else if(g){const q=siNext(siRow(n),g,now,it.fz);if(g>1)(sh.said=sh.said||new Set()).add(n);else if(siLast(it))q.due=sDayDue(now,1);else sh.items.push(Object.assign({},it,{miss:(it.miss||0)+1,fz:Math.random()}));siSet(n,q);save()}
  sh.i++;siTurn()}
// rm: a phrase was just removed. The next one says where it went until the student moves on.
const siTurn=rm=>{sh.face=0;siDraw();if(rm&&$('siX'))$('siX').parentNode.insertAdjacentHTML('beforebegin','<p class="mute small sirm" role="status">Removed. It\'s in Removed phrases if you want it back.</p>');if(sh.i<sh.items.length&&sh.items[sh.i].m==='h')shListen()};
// ----- Phrases the student doesn't want -----
// One taken out keeps its schedule, so it picks up where it was when it's brought back.
function siDrop(){const it=sh&&sh.items[sh.i];if(!it||sh.rec||sh.wait)return;shStopAll();siSay().off[it.p[0]]=[1,Date.now()];save();
  const keep=(q,i)=>i<sh.i||q.p!==it.p;sh.takes=sh.takes.filter((x,i)=>keep(sh.items[i],i));sh.heard=[];sh.items=sh.items.filter(keep);siTurn(1)}
function siOffs(){const li=()=>siD.p.filter(p=>siGone(p[0])).map(p=>{const i=siItem(p,'r');return`<li><div><span lang="ja">${gRuby(i.jr.replace(/[{}]/g,''))}</span><p class="mute small">${esc(i.e.replace(/[{}]/g,''))}</p></div><button type="button" data-back="${p[0]}">Bring back</button></li>`}).join('');
  const s=lsheet(`<h3>Removed phrases <button type="button" data-close aria-label="Close">×</button></h3><ul class="silist">${li()}</ul>`,(e,close)=>{const b=e.target.closest('[data-back]');if(!b)return;siSay().off[b.dataset.back]=[0,Date.now()];save();siPanel();const h=li();h?s.el.querySelector('.silist').innerHTML=h:close()})}
// After a recording from memory, the answer comes up and plays.
function siTook(){if(sh&&sh.kind==='p'&&sh.face===0&&sh.items[sh.i]&&sh.items[sh.i].m==='r'){sh.face=1;siDraw();shListen()}}
function siUi(){const busy=!!(sh.rec||sh.wait),L=$('shL'),R=$('shR'),mt=$('shM');if(mt)mt.parentNode.classList.toggle('on',!!sh.rec);
  if(L){L.disabled=busy;L.textContent=sh.playing==='m'?'■ Stop':'▶ Listen'}if(R){R.disabled=!!sh.wait;R.textContent=sh.rec?'■ Stop':'● Record';R.classList.toggle('shon',!!sh.rec)}
  sh.el.querySelectorAll('.shf button').forEach(b=>b.disabled=busy)}
function siKey(e){const it=sh.items[sh.i];if(!it||e.target.closest&&e.target.closest('input,button,a'))return;const back=it.m==='h'||sh.face===1;
  if(e.key===' '||e.key==='Enter'){e.preventDefault();if(it.m==='h')siGo('next');else siGo(back?'g3':'show')}else if(back&&it.m==='r'&&/^[1-4]$/.test(e.key))siGo('g'+e.key)}

// ----- Your details: type it in English, pick the Japanese -----
const siN=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.,'’]/g,'').replace(/^(an?|the|my) /,'').replace(/\s+/g,' ').trim();
const siKata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
// 食[た]べ歩[ある]き: the reading goes over the kanji, and kana both share at the ends stay outside.
function siRuby(w,r){if(!r||w===r||!/[々㐀-鿿]/.test(w))return w;let a=0,b=0;while(a<w.length&&!/[々㐀-鿿]/.test(w[a])&&dHira(w[a])===dHira(r[a]||''))a++;while(b<w.length-a&&!/[々㐀-鿿]/.test(w[w.length-1-b])&&dHira(w[w.length-1-b])===dHira(r[r.length-1-b]||''))b++;
  const m=w.slice(a,w.length-b),q=r.slice(a,r.length-b),z=t=>w.slice(0,a)+t+w.slice(w.length-b);if(/^[々㐀-鿿]+$/.test(m))return z(m+'['+q+']');
  // Kana between two kanji parts (折り紙): split the reading there.
  const k=/^([々㐀-鿿]+)([ぁ-ん]+)([々㐀-鿿]+)$/.exec(m),at=k?q.indexOf(k[2],1):-1;return at>0?z(k[1]+'['+q.slice(0,at)+']'+k[2]+k[3]+'['+q.slice(at+k[2].length)+']'):w}
// How it reads in the English line: an engineer, a dog.
const siEn=(f,e)=>(f==='job'||f==='pet')&&!/^(an?|two|three|my|the) /i.test(e)?(/^[aeiou]/i.test(e)?'an ':'a ')+e:e;
function siOwn(f,q){const l=f==='petn'?[...siD.d.petn,...siD.d.name]:siD.d[f]||[],n=siN(q);if(!n)return[];const ex=[],pre=[],inn=[];for(const x of l){const k=siN(x[0]),to=k===n?ex:k.startsWith(n)?pre:(' '+k).includes(' '+n)?inn:null;if(to)x.slice(1).forEach(j=>{if(![...ex,...pre,...inn].some(o=>o.j===j&&siN(o.e)===k))to.push({e:x[0],j,x:k===n})})}return[...ex,...pre,...inn].slice(0,6)}
// What the list doesn't have: Japanese typed as is, a name or place in romaji, or the dictionary's words for it.
async function siMore(f,q){const t=q.trim(),nm=SI_NM.includes(f);if(dJa.test(t))return[{e:t,j:nm?siKata(t):t,own:1}];if(f==='years')return[];
  if(nm){const k=dRomaji(t);return k?[{e:t,j:siKata(k),own:1}]:[]}
  // Only a word whose meaning is exactly what was typed (strawberry, not strawberry spoon), one or many.
  const n=siN(t),ns=[...new Set([n,n.replace(/ies$/,'y'),n.replace(/(?:es|s)$/,''),n.replace(/s$/,'')])].filter(Boolean),is=g=>ns.includes(siN(g.replace(/\([^)]*\)/g,'')));
  try{const out=[],ids=[];for(const k of ns){const r=await dfEn(k);if(r.whole)for(const x of r.ids.slice(0,25))if(!ids.some(y=>y.s===x.s))ids.push(Object.assign(x,{ws:r.ws}))}for(const x of ids){if(out.length>3)break;let e=null;for(const es of (await dShard(x.b)).values())if(e=es.find(y=>y[0]===x.s))break;if(!e||!e[3].slice(0,2).some(z=>/^n/.test(z[0]||'')&&z[2].split('; ').some(is)))continue;const i=dfEnItem(e,x.ws);if(i&&!out.some(o=>siPlain(o.j)===i.form))out.push({e:t,j:siRuby(i.form,(e[2][0]||[''])[0])})}return out}catch(e){return[]}}
// One box: what's typed, and what it can be in Japanese under it. An exact match is picked at once, and a tap changes it.
// box: it's on the Your details sheet, where an empty box offers No pet and the like, and shows what can be picked once it's tapped.
function siField(f,cur,lb,box){const F=SIF[f],w=document.createElement('div');w.className='sifl';w.innerHTML=`<label>${esc(lb||(cur&&cur.no?F.no:F.l))}<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40"${F.h?` placeholder="${esc(F.h)}"`:''} value="${esc(cur&&cur.t||'')}"></label>${box&&F.s?`<p class="mute small siwhy">${F.s}</p>`:''}<div class="siops" role="group"></div><p class="mute small siwhy" aria-live="polite"></p>`;
  const inp=w.querySelector('input'),ops=w.querySelector('.siops'),why=w.querySelector('.siwhy:last-child');let list=[],pick=cur&&cur.j?{e:cur.t||cur.e,j:cur.j}:null,tok=0,none=!!(box&&F.no&&cur&&cur.no);
  const draw=()=>{ops.innerHTML=(box&&F.no&&!inp.value.trim()?`<button type="button" class="siop" data-none aria-pressed="${none}">${F.no}</button>`:'')+list.map((o,i)=>`<button type="button" class="siop" data-i="${i}" aria-pressed="${!!pick&&pick.j===o.j}"><span lang="ja">${gRuby(o.j)}</span>${o.own||siN(o.e)===siN(inp.value)?'':`<small>${esc(o.e)}</small>`}</button>`).join('');
    if(box&&document.activeElement===inp)w.scrollIntoView({block:'nearest'})};
  const look=async first=>{const q=inp.value,my=++tok;why.textContent='';if(!q.trim()){pick=null;list=SI_NM.includes(f)||first==='box'&&!F.p?[]:siD.d[f].filter((x,i,a)=>a.findIndex(y=>y[1]===x[1])===i).slice(0,8).map(x=>({e:x[0],j:x[1]}));draw();return}
    list=siOwn(f,q);const ex=list.filter(o=>o.x);if(first!==true)pick=ex[0]||null;else if(pick&&!list.some(o=>o.j===pick.j))list.unshift(pick);draw();
    if(!ex.length&&!(first===true&&pick)){await new Promise(r=>setTimeout(r,350));if(my!==tok)return;const m=list.length&&(f==='sib'||f==='fam')?[]:await siMore(f,q);if(my!==tok)return;for(const o of m)if(!list.some(y=>y.j===o.j))list.push(o);draw();
      if(!list.length)why.textContent=SI_NM.includes(f)?'Not on the list. Type it how it sounds, like maikeru, or ask your teacher.':'Nothing found. Try another word, or type it in Japanese.'}};
  inp.oninput=()=>{none=false;look()};if(box)inp.onfocus=()=>{if(!inp.value.trim()&&!none&&!list.length)look()};
  ops.onclick=e=>{if(e.target.closest('[data-none]')){none=!none;pick=null;look('box');return}const b=e.target.closest('[data-i]');if(!b)return;pick=list[+b.dataset.i];if(box&&!inp.value.trim())list=[pick];if(!pick.own)inp.value=pick.e;tok++;why.textContent='';draw()};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!pick&&list.length)ops.firstElementChild.click()}};
  w._box=()=>look('box');look(cur&&cur.t?true:undefined);
  // The value, null when it's empty, or undefined when something is typed but nothing is picked.
  w._val=()=>{const q=inp.value.trim(),D=w.closest('details');if(D&&q&&!pick)D.open=true;if(none)return{no:1};if(!q&&!pick)return null;if(!pick){why.textContent=list.length?'Tap the one you want, or clear the box.':'Clear the box, or try another word.';inp.focus();return undefined}
    const e=dJa.test(q)&&pick.own?siPlain(pick.j):pick.own||f==='name'?q||pick.e:pick.e;return{t:pick.own?q:pick.e,e:siEn(f,e),j:pick.j}};
  // What's picked so far, or undefined: an empty box, or something typed with nothing picked.
  w._got=()=>none||pick?w._val():undefined;
  w._now=()=>none?F.no:inp.value.trim();
  return w}
// Every detail a phrase can use, by topic, one topic open at a time. The same before the first phrases and in Your details.
function siForm(){const w=document.createElement('div');w.className='siform';const fs=[],add=(to,f)=>{const x=siField(f,siMe(f),SIF[f].l,true);if(!(siMe(f)||{}).t)x._box();to.append(x);fs.push([f,x])};
  SI_TP.forEach(([t,l],i)=>{const d=document.createElement('details');d.className='fold sitp';d.open=!i;d.innerHTML=`<summary><span>${t}<small></small></span></summary><div class="sitb"></div>`;const at=fs.length;l.forEach(f=>add(d.lastChild,f));
    // Closed, a topic says what's in it.
    const say=()=>{d.querySelector('small').textContent=d.open?'':fs.slice(at,at+l.length).map(([,x])=>x._now()).filter(Boolean).join(', ')||'Not filled in'};say();
    d.addEventListener('toggle',()=>{say();if(!d.open)return;w.querySelectorAll('.sitp').forEach(o=>{if(o!==d)o.open=false});mvRide(()=>{d.scrollIntoView({block:'nearest'});d.firstChild.scrollIntoView({block:'nearest'})})});w.append(d)});
  w._ok=()=>{const v=[];for(const [f,x] of fs){const y=x._val();if(y===undefined)return false;v.push([f,y])}for(const [f,y] of v)siMeSet(f,y);return true};
  w._keep=()=>fs.forEach(([f,x])=>{const y=x._got();if(y)siMeSet(f,y)});return w}
// Who sees them: they're in the student's own sheet, which only Jeff can open, and only while they share with him (tchSheet).
const SI_WHO="Other students can't see them. If you share your log with Jeff, he can.",SI_HOW='Some phrases are about you. Type in English and pick the Japanese.';
// Asked once, the first time Phrases opens, unless Your details was saved before that. An empty box keeps the name or place the phrase was written with.
// Skip keeps what's been picked.
function siAsk(){const c=$('shC');$('shN').textContent='Phrases';c.innerHTML='<h2 class="sih">Your details</h2><p class="mute sihp">'+SI_HOW+' Fill in as many as you like. You can change them later in Your details.</p><p class="mute sihp">'+SI_WHO+'</p>';c.append(siForm());c.scrollTop=0;
  siFoot('<div class="sigr"><button type="button" data-si="skip">Skip</button><button type="button" class="prim" data-si="start">Start</button></div>')}
async function siBox(){try{await siLoad()}catch(e){banner("Your details didn't load. Check your connection.",true);return}const s=lsheet('<h3>Your details <button type="button" data-close aria-label="Close">×</button></h3><p class="mute small">'+SI_HOW+' Fill in as many as you like. '+SI_WHO+'</p><div id="siB"></div><div class="srsrow sisv"><button type="button" class="prim" data-sisave>Save</button></div>',
  (e,close)=>{if(e.target.closest('[data-sisave]')&&fm._ok()){siSay().ok=1;save();close();banner('Saved.')}}),fm=siForm();s.el.querySelector('#siB').append(fm)}
// The underlined word in a phrase: change just that one.
function siChange(f){const F=SIF[f],v=siMe(f);shStopAll();shUi();const s=lsheet(`<h3>${esc(F.t)} <button type="button" data-close aria-label="Close">×</button></h3>${F.s?`<p class="mute small">${F.s}</p>`:''}<div id="siB"></div><div class="srsrow">${F.no?`<button type="button" data-sino>${F.no}</button>`:''}<button type="button" class="prim" data-sisave>Save</button></div>`,(e,close)=>{
    const no=e.target.closest('[data-sino]');if(!no&&!e.target.closest('[data-sisave]'))return;const y=no?{no:1}:fl._val();if(y===undefined)return;siMeSet(f,y);close();if(!sh||sh.kind!=='p')return;
    // The phrases still to come in this session change too. With No pet, or an emptied box, they go.
    const at=sh.items[sh.i];sh.items=sh.items.filter((q,i)=>i<sh.i||q.f!==f||!siHid(q.p)).map((q,i)=>i>=sh.i&&(q.f===f||f==='home'&&/%/.test(q.p[2]))?Object.assign(siItem(q.p,q.m),{miss:q.miss}):q);if(!sh.items[sh.i]||sh.items[sh.i].p!==at.p)sh.face=0;siDraw()}),fl=siField(f,v&&v.t?v:null);
  s.el.querySelector('#siB').append(fl)}
