// ---------- SRS: word cards and reviews ----------
// Cards come from the word lookup (with the sentence they were found in) or from the Words page.
// Scheduling is FSRS-7 (Free Spaced Repetition Scheduler, open algorithm by Jarrett Ye and the open-spaced-repetition project),
// written here from the fsrs-rs 7.0.0 reference code with its default parameters. FSRS-7 keeps two memory traces per card,
// a slow one (S) and a fast one (Sf), and mixes their forgetting curves; difficulty (D) changes the slow curve's pace.
// Cards and reviews live in this browser (IndexedDB) and sync to the Words and Reviews tabs of the Tsumiage sheet.
const SDB='tsumiage-srs',SDAY=864e5,SMIN=6e4,FSRS_V=7;
const FW=[0.1104,2.2395,3.9221,11.7841,6.1686,0.6457,3.6807,1.9795,0,1.3826,0.7024,0.5999,0.8146,0.6398,1,1.3207,0.6707,3.8668,0.4416,0.0934,1.8631,0.6162,1.0869,0.1567,0.0801,0.2421,0.9464,0.1433,0.7145,0,0.5667,0.3734,0.5333,0.3048];
const fClamp=d=>Math.min(10,Math.max(1,d)),fCS=S=>Math.min(36500,Math.max(1e-4,S)),fD0r=g=>FW[4]-Math.exp(FW[5]*(g-1))+1,fD0=g=>fClamp(fD0r(g));
// A card's memory as FSRS-7 sees it. Cards scheduled before FSRS-7 (v105-v108 used FSRS-5) keep their pace: their old stability
// was the number of days to 90% recall, so this finds the FSRS-7 memory with that same 90% point, with the fast trace at 0.8 of
// the slow one, the way fsrs-rs brings in cards from other schedulers. Their due dates are not changed.
function fM(q){const D=fClamp(q.D||5);if(q.v===FSRS_V||!q.S)return{S:fCS(q.S||FW[2]),Sf:fCS(q.Sf||(q.S||FW[2])*.8),D};
  let lo=Math.log(1e-4),hi=Math.log(36500);const at=x=>{const S=Math.exp(x);return{S,Sf:fCS(S*.8),D}};
  for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(fDays(at(mid),.9)<q.S)lo=mid;else hi=mid}return at((lo+hi)/2)}
// The fast trace's own curve, and the chance of recall after t days (a mix of the fast and slow curves).
function fR1(t,Sf){const dm=Math.min(.95,Math.max(.01,FW[23]*Math.pow(Sf,FW[33]-.3))),f=Math.exp(Math.min(60,Math.log(FW[25])/-dm))-1;return Math.pow(1+f*Math.max(0,t)/Sf,-dm)}
function fR(t,m){t=Math.max(0,t);const S=Math.max(1e-4,m.S),Sf=Math.max(1e-4,m.Sf),D=fClamp(m.D),r1=fR1(t,Sf),d2=-Math.min(.95,Math.max(.01,FW[24])),f2=Math.pow(FW[26],1/d2)-1,
  r2=Math.pow(1+f2*Math.exp((D-5)*(FW[32]-.3))*t/S,d2),w1=FW[27]*Math.pow(Sf,-FW[29]),w2=FW[28]*Math.pow(S,FW[30])*Math.exp((D-5)*(FW[31]-.5));return((w1*r1+w2*r2)/(w1+w2))*(1-2e-5)+1e-5}
// New stability for one trace (k=7 slow, k=15 fast) after grade g at recall chance R.
function fSet(S,D,R,g,k){const fail=FW[k+3]*(Math.pow(S+1,FW[k+4])-1)*Math.exp((1-R)*FW[k+5]),pls=Math.min(S,fail);if(g===1)return fCS(pls);
  const inc=Math.exp(FW[k]-1.5)*(11-D)*Math.pow(S,-FW[k+1])*(Math.exp((1-R)*FW[k+2])-1)*(g===2?FW[k+6]:1)*(g===4?FW[k+7]:1)+1;return fCS(Math.max(pls,S*inc))}
function fND(D,g,R){let dd=-FW[6]*(g-3);if(g===1)dd*=R+.1;const n=D+(10-D)*dd/9;return fClamp(fD0r(4)*.01+n*.99)}
// Memory after grade g, t days (fractions allowed) after the last review. New cards (no S yet) start from the defaults.
function fStep(q,t,g){if(!q.S){const S=fCS(FW[g-1]);return{S,Sf:fCS(S*.8),D:fD0(g)}}
  const m=fM(q),R=fR(t,m),S=fSet(m.S,m.D,R,g,7);let Sf=fSet(m.Sf,m.D,fR1(t,m.Sf),g,15);if(g===1)Sf=Math.min(Sf,S*.8);return{S,Sf:fCS(Sf),D:fND(m.D,g,R)}}
// Days until recall falls to the chosen retention (FSRS-7 has no closed form, so this halves the range until it finds it).
function fDays(m,r){r=Math.min(.9999,Math.max(1e-4,r));let lo=0,hi=Math.max(m.S,m.Sf,1);while(fR(hi,m)>r&&hi<36500)hi=Math.min(36500,hi*2);for(let i=0;i<50;i++){const mid=(lo+hi)/2;if(fR(mid,m)>r)lo=mid;else hi=mid}return(lo+hi)/2}
const SLS=[1,10],SRS_RL=[10];
// kf: kanji and their parts before the words that use them. an: anchor words on kanji cards. tb: Tatoeba sentences. kp: kanji buttons on word cards.
// tm: the timer on the front of review cards.
// no: where new cards come in a session: after reviews, mixed in, or before. w: FSRS parameters fitted to your reviews (srsplus.js).
const sPref=()=>{sApplyW();return Object.assign({nw:10,ret:.9,kf:1,an:1,tb:1,kp:1,au:1,tm:1,co:2,mx:0,lc:8,no:'after'},st.srs||{})};
// Decks: each word card belongs to one deck, from where it came: a word list, Jiten, or the mining deck, which takes every other
// word: from reading or watching, from a popup, the extension or the Dictionary box. Up to v598 a word with no source had its own deck, Added by you (own):
// its cards are in the mining deck now, worked out here, so nothing in a card changes. A card moved into it by hand carries wl 'own'.
// Decks only decide which new cards come up and in what order; every card you've started stays in your reviews.
// Cards brought in from another flashcard app.
const sImpd=c=>c.src==='Jiten'||c.src==='JPDB'||c.src==='WaniKani';
const sDeckOf=c=>c.wl&&c.wl!=='own'?c.wl:(c.src==='Jiten'?'jiten':c.src==='JPDB'?'jpdb':c.src==='WaniKani'?'wk':/^Genki L\d/.test(c.src||'')?'genki':'mined');
// Cards of the first deck keep 'First kanji L1' as their saved source, whatever the deck is called here.
const SDKN={first:'First kanji and vocab',genki1:'Genki I',genki2:'Genki II',genki:'Genki',quartet:'Quartet',jiten:'From Jiten',jpdb:'From JPDB',wk:'From WaniKani',mined:'Mined from reading and watching'};
// The name deck (key me): every account has it, at the top of the deck list until the student moves it, even with no cards,
// so priority words have a place to go. It's named from the first name on the Google sign-in ("Jeff's deck"), saved as the
// deck's name so it syncs and can be renamed; before a sign-in it's "My deck". Cards go in with c.wl='me', like a word list.
const SME='me';
function sDeckName(k){const n=(sPref().dkn||{})[k];if(n)return n;return sDkDef(k)}
// A deck's name before it's renamed. With starter decks (starter.js), the mining deck is there from the start, and Genki lessons added by hand sit beside Genki I and II.
const sDkDef=k=>k===SME?'My deck':gkOn()&&k==='mined'?'Vocab mining':gkOn()&&k==='genki'?'Genki lessons':SDKN[k]||(k.startsWith('f:')?k.slice(2)||'Word list':k);
// Every deck that has word cards, in priority order: the student's order first, then the rest by when they were added.
function sDeckBase(){const m=new Map([[SME,{k:SME,a:-Infinity,n:0,nw:0,lrn:0,due:0,lch:0}]]),g=gkOn();if(g)for(const k of ['mined','first','genki1','genki2'])if(!GKS[k]||gkHas(k))m.set(k,{k,a:0,n:0,nw:0,lrn:0,due:0,lch:0});
  for(const c of sLive()){if(c.t==='k')continue;const k=sDeckOf(c);let d=m.get(k);if(!d){d={k,a:c.a,n:0,nw:0,lrn:0,due:0,lch:0};m.set(k,d)}
    d.n++;if(c.a<d.a)d.a=c.a;if(c.sus||c.bur>Date.now())continue;if(c.q.st===0)d.nw++;else if(c.q.st!==2){if(c.q.due<=Date.now()+60*SMIN)d.lrn++}else if(c.q.due<=Date.now())d.due++}
  const pr=sPref(),o=pr.dko||[],off=new Set(pr.dkx||[]),ds=[...m.values()];
  // Decks the student adds later go above First kanji and the starter Genki decks, as long as those sit under Vocab mining. Under them, a word added by hand would wait months.
  const gi=g?o.findIndex(k=>GKS[k]):-1,nx=gi>o.indexOf('mined')?gi-.5:1e9;ds.forEach(d=>{d.off=off.has(d.k);const i=o.indexOf(d.k);d.i=i<0?(d.k===SME?-1:nx):i});
  return ds.sort((a,b)=>a.i-b.i||a.a-b.a)}
// A kanji card sits in the deck of the words that use it: the top deck among new words that need it (that's where it comes up),
// else the deck of the first word added that uses it. A kanji's parts follow the kanji built from them. A kanji no word uses keeps
// its own deck (a word list, From Jiten, or the mining deck). Worked out again whenever cards or deck settings change.
let sGen=0,sKjM=null,sKjK='';
function sKjDecks(){const pr=sPref(),k=sGen+'|'+(pr.dko||[]).join()+'|'+(pr.dkx||[]).join();if(sKjM&&sKjK===k)return sKjM;
  const ds=sDeckBase(),rk=new Map(ds.map((d,i)=>[d.k,d.off?1e6+i:i])),m=new Map(),best=new Map(),cs=sLive(),km=sKMap();
  for(const c of cs)if(c.t!=='k'&&c.q.st===0&&!c.sus){const d=sDeckOf(c),r=rk.get(d);for(const ch of new Set([...c.w]))if(km.has(ch)&&(!best.has(ch)||r<best.get(ch))){best.set(ch,r);m.set(ch,d)}}
  for(const c of cs.filter(c=>c.t!=='k').sort((a,b)=>a.a-b.a))for(const ch of c.w)if(km.has(ch)&&!m.has(ch))m.set(ch,sDeckOf(c));
  const kc=[...km.values()].filter(c=>c.p);for(let n=0;n<4;n++){let ch=false;for(const c of kc){const d=m.get(c.w);if(!d)continue;for(const p of c.p)if(p!==c.w&&km.has(p)&&!m.has(p)){m.set(p,d);ch=true}}if(!ch)break}
  sKjM=m;sKjK=k;return m}
const sDeckOfC=c=>c.t==='k'?(sKjDecks().get(c.w)||sDeckOf(c)):sDeckOf(c);
// Decks with their kanji cards counted in.
function sDecks(){const ds=sDeckBase(),by=new Map(ds.map(d=>[d.k,d])),off=new Set(sPref().dkx||[]);
  for(const c of sLive()){if(c.t!=='k')continue;const k=sDeckOfC(c);let d=by.get(k);if(!d){d={k,a:c.a,n:0,nw:0,lrn:0,due:0,kj:0,off:off.has(k),i:1e9};by.set(k,d);ds.push(d)}d.kj=(d.kj||0)+1}return ds}
// New cards that can come up today, in order: deck priority, then when the card was added. A kanji card follows the decks of the
// new words that use it, so it still comes before them; a kanji card no new word needs follows its own deck. Cards the student brought back with
// Unacquire (sAgain) come first, whatever their deck.
function sNewList(cs,km){const ds=sDeckBase(),rk=new Map(ds.map((d,i)=>[d.k,d.off?-1:i+1])),kr=new Map(),wr=c=>{if(sAgain(c))return 0;const r=rk.get(sDeckOf(c));return r==null?ds.length+1:r};
  const used=new Set();for(const c of cs)if(c.t!=='k'&&c.q.st===0){const r=wr(c);for(const ch of new Set([...c.w]))if(km.has(ch)){used.add(ch);if(r<0)continue;const v=kr.get(ch);if(v==null||r<v)kr.set(ch,r)}}
  for(const c of cs)if(c.t==='k'&&sAgain(c)){kr.set(c.w,0);used.add(c.w)}
  // A kanji's parts follow the kanji built from them (本 brings 木), a few levels down.
  const nk=cs.filter(c=>c.t==='k'&&c.q.st===0&&c.p);for(let n=0;n<4;n++){let ch=false;for(const k of nk){if(!used.has(k.w))continue;const r=kr.get(k.w);
    for(const p of k.p){if(p===k.w||!km.has(p))continue;if(!used.has(p)){used.add(p);ch=true}if(r!=null){const v=kr.get(p);if(v==null||r<v){kr.set(p,r);ch=true}}}}if(!ch)break}
  const out=[];for(const c of cs){if(c.q.st!==0||sLocked(c,km))continue;let r;if(c.t==='k'){r=kr.get(c.w);if(r==null)r=used.has(c.w)?-1:wr(c)}else r=wr(c);
    if(r>=0)out.push([r,c])}
  return out.sort((a,b)=>a[0]-b[0]||a[1].a-b[1].a).map(x=>x[1])}
// A leech is a card forgotten again and again. At the limit it's suspended, and again every half limit after that if you bring it back.
const sLeech=c=>{const T=sPref().lc;return !!T&&(c.q.lap||0)>=T};
const sLeechNow=(c,before)=>{const T=sPref().lc,l=c.q.lap||0;return !!T&&l>(before.lap||0)&&l>=T&&(l-T)%Math.max(1,Math.ceil(T/2))===0};
// A card missed 3 times in one day is buried until tomorrow (always on, no setting), so a hard word doesn't keep coming back all session.
// Every Again counts: on new, learning and review cards, in Review ahead and in the popup, and on another device once it has synced.
// Unburying a card by hand sets c.bur to that moment, and the count starts again from there. Returns today's misses if it's buried now, or 0.
const SMISS=3;
function sMissBury(c,now){const t0=sMid(now),from=c.bur>now?t0:Math.max(t0,c.bur||0);let n=0,k=0;
  for(const r of SR.revs.values())if(r.c===c.id&&r.g===1&&!r.undone&&!r.jt&&r.t>=t0){n++;if(r.t>=from)k++}
  if(k<SMISS)return 0;c.bur=sDayDue(now,1);return n}
const sBurNote=(c,n)=>`${c.w} is buried until tomorrow. You've missed it ${n} times today.`;
// When a card can come up next: its due date, or the end of its burying if that's later.
const sBackAt=(c,now=Date.now())=>c.bur>now?Math.max(c.bur,c.q.due||0):c.q.due;
// Whole days until the next review at the chosen retention, with a little spread so cards added together don't stay together.
// With a spread (fz), the day is the lightest one in that spread, so reviews even out across days.
function fIvl(m,fz){let n=Math.max(1,Math.round(fDays(m,sPref().ret)));if(fz&&n>=3){const f=Math.max(1,Math.round(n*.05));n=sBalance(n-f,n+f,n+Math.round((fz-.5)*2*f))}return Math.min(36500,Math.max(1,n))}
const sMid=ms=>{const d=new Date(ms);d.setHours(0,0,0,0);return d.getTime()};
const sDayDue=(now,n)=>{const d=new Date(sMid(now));d.setDate(d.getDate()+n);return d.getTime()};
// The card's next state after a grade (1 Again, 2 Hard, 3 Good, 4 Easy). Pure: returns a new state and the wait as text.
function fNext(q,g,now,fz){q=Object.assign({st:0,S:0,D:0,reps:0,lap:0,last:0,step:0,due:0},q);const o=Object.assign({},q);o.reps++;o.last=now;o.v=FSRS_V;
  const t=q.last&&q.S?(now-q.last)/SDAY:0,grad=days=>{o.st=2;o.step=0;o.ivl=days;o.due=sDayDue(now,days);o.r=sPref().ret;delete o.o},set=m=>{o.S=m.S;o.Sf=m.Sf;o.D=m.D};
  const ivls=()=>{const v=[2,3,4].map(x=>fIvl(fStep(q,t,x),fz));v[0]=Math.min(v[0],v[1]);v[1]=Math.max(v[1],v[0]+(q.st===2?1:0));v[2]=Math.max(v[2],v[1]+1);return v};
  set(fStep(q,t,g));
  if(q.st===0){o.first=now;
    if(g===1){o.st=1;o.step=0;o.due=now+SLS[0]*SMIN}else if(g===2){o.st=1;o.step=0;o.due=now+(SLS[0]+SLS[1])/2*SMIN}
    else if(g===3){o.st=1;o.step=1;o.due=now+SLS[1]*SMIN}else grad(ivls()[2])}
  else if(q.st===1||q.st===3){const steps=q.st===1?SLS:SRS_RL;
    if(g===1){o.step=0;o.due=now+steps[0]*SMIN}else if(g===2){o.due=now+(q.step===0&&steps.length>1?(steps[0]+steps[1])/2:steps[q.step]||steps[0])*SMIN}
    else if(g===3&&q.step+1<steps.length){o.step=q.step+1;o.due=now+steps[o.step]*SMIN}else{const v=ivls();grad(g===4?v[2]:Math.min(v[1],Math.max(1,fIvl(o,fz))))}}
  else{if(g===1){o.lap++;o.st=3;o.step=0;o.due=now+SRS_RL[0]*SMIN}else grad(ivls()[g-2])}
  return o}
// Retiring a card: one in review that's remembered (Hard, Good or Easy), with its next review more than 2 years off (SRET), goes to Acquired by itself (sGrade, wcGrade and
// extRows). The wait is the one for the student's target recall before it's spread over nearby days, so a higher target retires a card later. Nothing moves in bulk:
// a card with a long wait already, also one brought in, retires at its next remembered review. was: the card's schedule before the grade.
// The retired card keeps its schedule, with the wait set to those days, so it can be told from one acquired by hand (sOver).
const SRET=730,SRKEEP=9,sRet=(o,was)=>was.st===2&&was.step!==SRKEEP&&o.st===2&&fIvl(o)>SRET;
function sRetGo(c,was){if(c.sus||!sRet(c.q,was))return false;c.q.ivl=fIvl(c.q);c.q.due=sDayDue(c.q.last,c.q.ivl);c.sus=2;return true}
const sOver=c=>c.sus===2&&c.q.st===2&&(c.q.ivl||0)>SRET;
// Unacquire. A card whose next review is over 2 years off is due today, or it would be gone all that time, and that review doesn't retire it again: SRKEEP in
// step, which review cards don't use otherwise and older versions and the sheet keep. Returns whether the date moved.
// A card that was never studied comes back as new, with the same SRKEEP mark (sAgain): it comes up before other new cards, also when its deck is off.
function sUnacq(c){const far=sOver(c);c.sus=0;if(far){c.q=Object.assign({},c.q,{due:sMid(Date.now()),step:SRKEEP});delete c.q.o}else if(c.q.st===0&&!c.q.reps)c.q=Object.assign({},c.q,{step:SRKEEP});return far}
const sAgain=c=>c.q.st===0&&c.q.step===SRKEEP;
const sWait=(o,now)=>{const m=Math.round((o.due-now)/SMIN);if(o.st!==2)return m<60?Math.max(1,m)+'m':Math.round(m/60)+'h';const d=o.ivl;return d<31?d+'d':d<365?Math.round(d/30.4*10)/10+'mo':Math.round(d/365*10)/10+'y'};

// Storage.
let sDbP=null;const SR={cards:new Map(),revs:new Map(),ready:null};
function sDb(){return sDbP||(sDbP=wipeP.then(()=>new Promise((ok,no)=>{const r=indexedDB.open(SDB,1);r.onupgradeneeded=()=>{const d=r.result;['cards','revs'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'})})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})))}
async function sIdb(s,mode,fn){const db=await sDb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
const sPutCards=a=>(sGen++,a.length)?sIdb('cards','readwrite',o=>{a.forEach(c=>o.put(c))}).then(()=>tabTell('c',a)):Promise.resolve(),sPutRevs=a=>a.length?sIdb('revs','readwrite',o=>{a.forEach(r=>o.put(r))}).then(()=>tabTell('r',a)):Promise.resolve();
// Cards, reviews and mined words are kept one by one in this browser's database, with a copy in memory in each open tab. A tab that saves one
// tells the others (tabTell), so none of them goes on from an old copy and saves it over the newer one.
let tabCh=null,tabHT=0;try{tabCh=new BroadcastChannel(STORE)}catch(e){}
const tabTell=(k,a)=>{if(tabCh)try{tabCh.postMessage({k,a})}catch(e){}};
if(tabCh)tabCh.onmessage=async e=>{const {k,a}=e.data||{};if(!Array.isArray(a))return;
  if(k==='na'||k==='nr'){await snTab(k,a);try{mnDraw()}catch(e){}return}
  if(k==='w'||k==='s'){if(!MN.ready)return;await mnLoad();if(k==='s')a.forEach(h=>MN.snt.add(h));else a.forEach(r=>{const l=MN.w.get(r.id);if(!l)MN.w.set(r.id,r);else{Object.keys(l).forEach(x=>{if(!(x in r))delete l[x]});Object.assign(l,r)}})}
  else{await SR.ready;if(k==='c')a.forEach(c=>{const l=SR.cards.get(c.id);if(!l||!(l.u>c.u))SR.cards.set(c.id,c)});else if(k==='r')a.forEach(r=>SR.revs.set(r.id,r));else if(k==='x')a.forEach(i=>SR.revs.delete(i));else if(k==='y')a.forEach(i=>SR.cards.delete(i));sGen++}
  clearTimeout(tabHT);tabHT=setTimeout(()=>{sPaceC=null;sKPC.n=-1;srsChanged(true);try{MN.kw=null;mnDraw()}catch(e){}},300)};
SR.ready=(async()=>{try{(await sIdb('cards','readonly',o=>o.getAll())||[]).forEach(c=>SR.cards.set(c.id,c));(await sIdb('revs','readonly',o=>o.getAll())||[]).forEach(r=>SR.revs.set(r.id,r));
    // Saved only over the same copy, so a card another tab has just graded isn't put back.
    const a=sRateFill(SR.cards.values());if(a.length)sIdb('cards','readwrite',o=>{a.forEach(c=>{o.get(c.id).onsuccess=e=>{const l=e.target.result;if(l&&l.u===c.u)o.put(c)}})}).catch(()=>{})}catch(e){}setTimeout(()=>{try{srsBadge();if(!$('p-words').hidden)srsDraw()}catch(e){}srsLAShow()},0)})();
const sId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sLive=()=>[...SR.cards.values()].filter(c=>!c.x);
function srsFind(w,r){for(const c of SR.cards.values())if(!c.x&&c.t!=='k'&&c.w===w&&(c.r===r||!r))return c;return null}
// The same, for words from another app: a kana word can come with its reading, or without one, on either side.
const sRk=(w,r)=>w+'|'+dHira(r||w);
function sFindIn(w,r){const c=srsFind(w,r);if(c)return c;const k=sRk(w,r);let no=null;for(const c of SR.cards.values())if(!c.x&&c.t!=='k'&&c.w===w){if(sRk(w,c.r)===k)return c;if(!c.r)no=c}return no}
function sFindK(k){for(const c of SR.cards.values())if(!c.x&&c.t==='k'&&c.w===k)return c;return null}
const sKMap=()=>{const m=new Map();for(const c of SR.cards.values())if(!c.x&&c.t==='k')m.set(c.w,c);return m};
// A new card waits until each kanji card it builds on is open: out of learning and first studied 3 or more days ago
// (or suspended or Acquired). A card with no reviews kept here (brought in from elsewhere) needs an interval of 3 days instead. One brought in without
// its reviews (WaniKani) goes by the day it was first studied there, so its first review here doesn't hold back the words that use it.
const SK_OPEN=3;let sKPC={n:-1,f:null};
function sKFirst(){if(sKPC.n!==SR.revs.size){const f=new Map();for(const r of SR.revs.values()){if(r.undone)continue;const t=f.get(r.c);if(t==null||r.t<t)f.set(r.c,r.t)}sKPC={n:SR.revs.size,f}}return sKPC.f}
function sKOpen(k,now){if(k.sus)return true;const q=k.q;if(q.st!==2)return false;const t=sKFirst().get(k.id);
  if(t!=null)return Math.round((sMid(now||Date.now())-sMid(q.first?Math.min(t,q.first):t))/SDAY)>=SK_OPEN;
  return (q.ivl||Math.max(1,Math.round((sMid(q.due)-sMid(q.last||Date.now()))/SDAY)))>=SK_OPEN}
function sLocked(c,km,now){const need=c.t==='k'?[...(c.p||'')]:[...new Set([...c.w])];
  return need.some(ch=>{if(c.t==='k'&&ch===c.w)return false;const k=km.get(ch);return k&&k!==c&&!sKOpen(k,now)})}
// Your cards on Stats. Each word card is counted once: in reviews, acquired (out of reviews), new, or suspended. No total line: the Stage card holds the one words-you-know number (v204).
// Long-term is part of learned. Kanji cards are counted apart. Known words on Stats is the student's own total and stays separate.
function srsStats(){let l=0,lt=0,a=0,n=0,p=0,k=0;for(const c of sLive()){if(c.sus===3)continue;if(c.t==='k'){if(!c.sus)k++;continue}
  if(c.sus===2)a++;else if(c.sus)p++;else if(c.q.reps>0){l++;if(c.q.st===2&&(c.q.ivl||0)>=21)lt++}else n++}return{l,lt,a,n,p,k}}
function srsLAShow(){try{const box=$('wcCard');if(!box)return;const x=srsStats(),f=v=>v.toLocaleString(),all=x.l+x.a+x.n+x.p;
  const t0=sMid(Date.now()),rv=[...SR.revs.values()].filter(r=>!r.undone),td=rv.filter(r=>!r.jt&&r.t>=t0).length,m30=rv.filter(r=>r.st===2&&r.t>=Date.now()-30*SDAY);
  box.hidden=!(all||td);if(box.hidden)return;
  const row=(v,h,t,t2)=>`<div class="wcrow"><b>${f(v)}</b><div><b>${h}</b><span>${t}</span>${t2?`<span>${t2}</span>`:''}</div></div>`;
  $('wcList').innerHTML=row(x.l,'In reviews','Words you study.',x.lt?`${f(x.lt)} come up 3+ weeks apart.`:'')
    +row(x.a,'Acquired','Words you know. Out of reviews.')
    +(x.n?row(x.n,'New','Not studied yet.'):'')
    +(x.p?row(x.p,'Suspended','Paused. They don\'t come up.'):'');
  if($('srsFc')&&$('srsFc').open)srsForecast();
  $('wcToday').textContent=(td?`${td} review${td===1?'':'s'} today. `:'')+(m30.length>=20?`You remembered ${Math.round(m30.filter(r=>r.g>1).length/m30.length*100)}% of due cards in the last 30 days. Your target is ${Math.round(sPref().ret*100)}%.`:'')}catch(e){}}
let sSyncT=null;function srsChanged(far){sGen++;srsLAShow();try{srsBadge();if(!$('p-words').hidden)srsDraw()}catch(e){}try{mnKnownChanged()}catch(e){}try{wcChanged()}catch(e){}
  if(far!==true)syncSoon()}
function syncSoon(){try{if(window.__syncReady&&everSigned()&&tokenOk()){clearTimeout(sSyncT);sSyncT=setTimeout(()=>{if(!syncing)sync();else again=true},2000)}}catch(e){}}
const sQ0=()=>({st:0,S:0,D:0,reps:0,lap:0,last:0,step:0,due:0});
async function srsAdd(o){await SR.ready;const now=Date.now(),c={id:sId('c'),t:'',w:o.w,r:o.r||'',m:o.m||'',s:o.s||'',f:o.f||'',src:o.src||'',n:'',seq:o.seq||0,a:now,u:now,q:sQ0(),sus:0,x:0};if(o.wl)c.wl=o.wl;
  SR.cards.set(c.id,c);await sPutCards([c]);await snAdd([c],o.p);let ks=[];if(sPref().kf&&kjAny(c.w)){try{ks=await srsKanjiFor([c])}catch(e){}}
  (o.say||banner)(`Added ${c.w} to ${o.wl?sDeckName(o.wl):'your cards'}.`+(ks.length?` Its kanji come first: ${ks.join('、')}.`:''),ks);srsChanged();return c}
// Kanji cards, made in learning order and dated just before the first card that needs them, so they come up first.
// each: called for every card as it's made.
async function srsAddKanji(list,before,acc,gk,each){await SR.ready;try{await kjLoad()}catch(e){return[]}const km=sKMap(),out=[],now=Date.now();let i=list.length;
  for(const k of list){i--;if(km.has(k)||!KJD[k]||gk&&gkGot(gk+k))continue;const x=KJD[k],an=x[9]||'';
    const c={id:gk?gk+k:sId('k'),t:'k',w:k,r:kjRead(k),m:x[7]||'',s:'',f:'',src:'',n:'',seq:0,p:kjParts(k).join(''),an:an?an.join('|'):'',a:before-1-i,u:gk?gkU(gk+k):now,q:sQ0(),sus:0,x:0};if(each)each(c);
    SR.cards.set(c.id,c);km.set(k,c);out.push(c)}
  if(acc)acc.push(...out);else if(out.length){await sPutCards(out);srsChanged()}return out.map(c=>c.w)}
// Saves once at the end, so a long word list doesn't redraw the page for every kanji. New kanji cards share the word's list (c.wl).
async function srsKanjiFor(cards){await kjLoad();const got=[],acc=[];for(const c of cards.filter(c=>c.t!=='k'&&c.q.st===0&&!c.x).sort((a,b)=>a.a-b.a)){const n=acc.length;got.push(...await srsAddKanji(kjOrder(c.w),c.a,acc));if(c.wl)for(let i=n;i<acc.length;i++)acc[i].wl=c.wl}
  if(acc.length){await sPutCards(acc);srsChanged()}return got}
// Kanji you already know from your words: every kanji (and the kanji it's built from) in a word you know (Acquired, or reviewed
// and past learning) gets a kanji card marked Acquired, so it never comes up and never holds a word back. A kanji card you've
// already started keeps its schedule. Asked when bringing in cards from another app.
async function srsKanjiKnown(){await kjLoad();const km=sKMap(),now=Date.now(),put=[],ks=new Set();
  for(const c of sLive())if(c.t!=='k'&&c.sus!==3&&kjKnown(c))for(const k of kjOrder(c.w))ks.add(k);
  for(const k of ks){if(!KJD[k])continue;let c=km.get(k);
    if(c){if(!c.sus&&c.q.st===0&&!c.q.reps&&!sAgain(c)){c.sus=2;c.u=now;put.push(c)}continue}
    const x=KJD[k],an=x[9]||'';c={id:sId('k'),t:'k',w:k,r:kjRead(k),m:x[7]||'',s:'',f:'',src:'',n:'',seq:0,p:kjParts(k).join(''),an:an?an.join('|'):'',a:now,u:now,q:sQ0(),sus:2,x:0};
    SR.cards.set(c.id,c);km.set(k,c);put.push(c)}
  if(put.length){await sPutCards(put);srsChanged()}return put.length}
async function srsKanjiAll(){if(!sPref().kf)return[];const cs=sLive().filter(c=>c.t!=='k'&&c.q.st===0&&kjAny(c.w));if(!cs.length)return[];try{return await srsKanjiFor(cs)}catch(e){return[]}}
// A new target recall applies to a card the next time it's graded, as on Jiten. Changing it moves no due dates.
// So review cards can sit at different rates, and each one keeps the rate its date was set for (q.r). It's set wherever a review date is:
// a grade, a Jiten import, Set due date. A card without one (from before v409, or written to the sheet by an older version) gets the
// setting it was made under, which was the same for every card then, because changing it used to move them all.
function sRateFill(cs,r=sPref().ret){const out=[];for(const c of cs)if(c.q&&c.q.st===2&&!(c.q.r>0)){c.q.r=r;out.push(c)}return out}
// ----- Reschedule all cards: moves every review card's date to the target recall set now -----
// Each card keeps its own schedule in proportion: the wait since its last review is stretched or shrunk by how much longer the card takes to
// fall to the new rate than to the one its date was set for. So dates that came from Jiten keep Jiten's spacing (a full recompute with
// Tsumiage's model pulled many Jiten cards earlier, v218-v220). Always worked out from the date before the first reschedule (q.o: its rate
// and due date), so going to another rate and back lands on the same dates. A card already at the rate stays as it is, and so do new,
// learning, suspended and acquired cards. due and aft: cards due now, before and after, counted like the SRS tab does before the daily limit.
function sReschPlan(now=Date.now()){const ret=sPref().ret,mv=[];let n=0,due=0,aft=0;
  for(const c of sLive()){const q=c.q;if(c.sus||q.st!==2)continue;n++;let d=q.due,o=q.o;
    if((q.r||ret)!==ret){const f=q.o||[q.r,q.due];
      if(f[0]===ret){d=f[1];o=null}
      else if(q.last&&q.due&&q.S>0){const m=fM(q),a=fDays(m,f[0]),b=fDays(m,ret),w=Math.max(1,(sMid(f[1])-sMid(q.last))/SDAY);if(a>0&&b>0){d=sDayDue(q.last,Math.min(36500,Math.max(1,Math.round(w*b/a))));o=f}}
      mv.push([c,d,o])}
    if(!(c.bur>now)){if(q.due<=now)due++;if(d<=now)aft++}}
  return{ret,n,mv,due,aft}}
// The edit time moves only a little past the card's own (by the minutes since Dec 24, 2026, as milliseconds), not to now. So the other devices take
// the new dates, but a card graded on one that was offline keeps that newer grade.
async function sReschGo(){await SR.ready;const p=sReschPlan(),up=Math.max(1,Math.round((Date.now()-1798070400000)/6e4)),put=[];
  for(const [c,d,o] of p.mv){const q=Object.assign({},c.q,{due:d,r:p.ret});if(o)q.o=o;else delete q.o;if(q.last)q.ivl=Math.max(1,Math.round((sMid(d)-sMid(q.last))/SDAY));c.q=q;c.u=(+c.u||0)+up;put.push(c)}
  if(put.length){await sPutCards(put);ls.del(OKC);srsChanged()}return p}
// Settings > Reviews: Reschedule shows when some cards are set for another rate, and Fit once there are enough reviews to fit to.
async function sSetMore(){await SR.ready;$('srsRs').hidden=!sReschPlan().mv.length;const on=Array.isArray(st.srs&&st.srs.w);
  $('srsFitBox').hidden=!on&&!(SR.revs.size>1000&&sFitData().reduce((a,h)=>a+h.length-1,0)>=1000)}
async function sReschAsk(){await SR.ready;const p=sReschPlan(),f=v=>v.toLocaleString(),N=v=>f(v)+' card'+(v===1?'':'s'),pc=Math.round(p.ret*100)+'%',mx=sPref().mx,out=$('srsRsSt');out.textContent='';
  if(!p.mv.length)return sSetMore();
  lsheet(`<h3>Reschedule all cards<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0">${N(p.mv.length)} will get new dates for ${pc} recall.</p>
    <div class="fcnums rsnums"><div><b>${f(p.due)}</b><span>due now</span></div><div><b>${f(p.aft)}</b><span>due after</span></div></div>
    <p class="mute small" style="margin:12px 0 0">${mx?`Both counts are before your limit of ${f(mx)} review${mx===1?'':'s'} a day. `:''}Each card keeps its own spacing. New, learning, suspended and acquired cards don't change.</p>
    <div class="obnav"><button type="button" data-close>Cancel</button><button type="button" class="prim" id="rsYes">Reschedule</button></div>`,async(e,close)=>{const b=e.target.closest('#rsYes');if(!b||b.disabled)return;b.disabled=true;
      try{const r=await sReschGo();out.textContent=`Moved ${N(r.mv.length)}. ${f(r.aft)} due now.`;sSetMore()}catch(x){out.textContent="Couldn't save the new dates. Try again."}close()})}
// A new leech limit applies at once. Lower: cards already forgotten that many times are suspended now (only ones the old limit
// hadn't reached, so a leech you brought back stays back). Higher or off: leeches the old limit suspended, now under the new one, come back.
async function sLeechResched(was,now){if(was===now)return 0;await SR.ready;const put=[],t=Date.now();
  for(const c of sLive()){const l=c.q.lap||0;
    if(now&&(!was||now<was)&&!c.sus&&l>=now&&(!was||l<was)){c.sus=1;c.u=t;put.push(c)}
    else if(was&&(!now||now>was)&&c.sus===1&&l>=was&&(!now||l<now)){c.sus=0;c.u=t;put.push(c)}}
  if(put.length){await sPutCards(put);srsChanged()}return put.length}
// Card display options (anchor word, Tatoeba, kanji buttons, audio) redraw the card you're looking at if its back is showing.
function sRedrawCard(){try{if(sv&&sv.card&&sv.show){sv.show=false;sShow(1)}}catch(e){}}
// What the import says about target recall.
const sRetMsg=r=>r.ret?`Target recall is now ${r.ret}%, the rate Jiten scheduled your cards for. You can change it under Settings > Reviews.`:`Jiten's backup doesn't include its target recall, so Tsumiage uses ${Math.round(sPref().ret*100)}%. If Jiten used another rate, set it under Settings > Reviews.`;
async function srsSave(c){c.u=Date.now();SR.cards.set(c.id,c);await sPutCards([c]);srsChanged()}

// Today's queue: cards in learning that are due, then reviews, then new cards up to the daily limit.
// Reviews done today of cards that were already in review (learning steps don't count toward the daily review limit).
const sRevToday=now=>{const t0=sMid(now);let n=0;for(const r of SR.revs.values())if(!r.undone&&!r.jt&&!r.ah&&r.st===2&&r.t>=t0)n++;return n};
function srsCounts(now=Date.now()){const on=sLive().filter(c=>!c.sus),cs=on.filter(c=>!(c.bur>now)),t0=sMid(now),tk=key(today()),km=sKMap(),pr=sPref();
  const lrn=cs.filter(c=>(c.q.st===1||c.q.st===3)),rev=cs.filter(c=>c.q.st===2&&c.q.due<=now),nwToday=on.filter(c=>c.q.first&&c.q.first>=t0).length,nw=cs.filter(c=>c.q.st===0),nwOpen=sNewList(cs,km);
  const left=Math.max(0,pr.nw-nwToday),rl=pr.mx?Math.max(0,pr.mx-sRevToday(now)):Infinity;
  return{lrnDue:lrn.filter(c=>c.q.due<=now).length,lrn:lrn.length,rev:Math.min(rev.length,rl),revAll:rev.length,nw:Math.min(left,nwOpen.length),nwAll:nw.length,nwOpen,kanji:cs.filter(c=>c.t==='k').length,nwToday,total:cs.length,
    mature:cs.filter(c=>c.q.st===2&&(c.q.ivl||0)>=21).length,tk}}
function srsNextCard(now=Date.now(),ahead=false){const cs=sLive().filter(c=>!c.sus&&!(c.bur>now));
  const l=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now).sort((a,b)=>a.q.due-b.q.due);if(l.length)return l[0];
  const k=srsCounts(now),no=sPref().no,rev=()=>k.rev>0?sRevOrder(cs.filter(c=>c.q.st===2&&c.q.due<=now),now,k)[0]||null:null,nw=()=>k.nw>0&&k.nwOpen.length?k.nwOpen[0]:null;
  let pick;if(no==='before')pick=nw()||rev();else if(no==='mix'){const a=rev(),b=nw();pick=a&&b?(Math.random()<k.nw/(k.nw+k.rev)?b:a):a||b}else pick=rev()||nw();
  if(pick)return pick;
  if(ahead){const la=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now+20*SMIN).sort((a,b)=>a.q.due-b.q.due);if(la.length)return la[0]}
  return null}
// The SRS button's label, the same on Today and on the Study tab: reviews only in the title, with the time for all of
// today's cards at your pace; cards still learning and new cards on the small line under it.
// After three or more whole days without a review, the button offers a first set of 20 cards and keeps the full count on the line under it.
// It lasts for that day; the next day the button is back to the full count. Piles under 30 are shown whole. Reviews brought in from Jiten don't count here.
const SBK_N=20,SBK_MIN=30,SBK_DAYS=3;
function sBackSet(k,now=Date.now()){if(k.rev+k.lrnDue+k.nw<SBK_MIN)return 0;const t0=sMid(now);let p=0;for(const r of SR.revs.values())if(!r.undone&&!r.jt&&r.t<t0&&r.t>p)p=r.t;
  return p&&Math.round((t0-sMid(p))/SDAY)-1>=SBK_DAYS?SBK_N:0}
const sTodayAny=()=>{const t0=sMid(Date.now());for(const r of SR.revs.values())if(!r.undone&&!r.jt&&r.t>=t0)return true;return false};
function sGoLabel(k){const n=k.rev+k.lrnDue+k.nw,bk=sBackSet(k);if(bk)return{n,t:`${sTodayAny()?`Review ${bk} more`:`Start with ${bk}`} cards · about ${sMinutes(bk)}`,s:`${n.toLocaleString()} due in all`};return{n,t:(k.rev?`Review ${k.rev} card${k.rev===1?'':'s'}`:`Study ${n} card${n===1?'':'s'}`)+` · about ${sMinutes(n)}`,
  s:[k.lrnDue?`${k.lrnDue} learning`:'',k.nw?`${k.nw} new`:''].filter(Boolean).join(' · ')}}
function srsBadge(){const k=srsCounts(),n=k.lrnDue+k.rev+k.nw;document.querySelectorAll('.srsb').forEach(b=>{b.textContent=n>99?'99+':n;b.hidden=!n;b.setAttribute('aria-label',n+' card'+(n===1?'':'s')+' due');b.title=n+' card'+(n===1?'':'s')+' due'})
  gkSoon();
  // Today's Review button shows the same counts, so it redraws with the badge (a changed limit shows at once there too).
  try{const t=$('p-today');if(t&&!t.hidden)qsDraw()}catch(e){}}

// Review screen.
let sv=null;
function sHl(s,f,w){const e=esc(s);for(const x of [f,w])if(x&&s.includes(x)){const i=s.indexOf(x);return esc(s.slice(0,i))+'<b>'+esc(x)+'</b>'+esc(s.slice(i+x.length))}return e}
function srsCommit(final){if(!sv)return;const left=sv.ms-sv.done*SMIN,m=Math.floor(left/SMIN)+(final&&left%SMIN>=30e3?1:0);if(m<1)return;sv.done+=m;
  ssLog(0,m,{src:'Word reviews'});refresh()}
function srsClose(){if(!sv)return;coOff();runSave();dHush();jHush();vvG.clear();lpDone(0);srsCommit(true);clearInterval(sv.tick);sTmOff();const sm=sv.done,sd=sv.d0;
  // Like the other timers: on close, say how much time went to SRS and Grammar this session. Undo only while it's still the same day.
  savedNote({m:sm,cat:0,undo:sd===key(today())?()=>ssBack(sd,0,sm,''):null});document.removeEventListener('keydown',sv.kd,true);sv.el.remove();sv=null;dClose();srsChanged();fwReach().catch(()=>{})}
// lim: how many cards this set holds (sBackSet), or 0 for everything due.
function srsReview(pq,lim){if(sv)return;const el=document.createElement('div');el.id='srv';el.className='srv';el.setAttribute('role','dialog');el.setAttribute('aria-label','Review');
  el.innerHTML=`<div class="srvbar"><button type="button" class="srvx" aria-label="Close reviews">×</button><span class="srvn" id="srvN"></span><span class="srvix" id="srvI" aria-label="Card position"></span><button type="button" class="rrec" id="srvPz"></button><button type="button" id="srvU" disabled>Undo</button></div>
    <div class="srvp" aria-hidden="true"><i id="srvP"></i><span id="srvMk"></span></div><p class="srvmsg" id="srvM" role="status" hidden></p><div class="srvcoa"><div class="srvco" id="srvCo" role="status" hidden></div></div><div class="srvc" id="srvC"></div><div class="srvf" id="srvF"></div>`;document.body.append(el);
  sv={el,card:null,show:false,ms:0,done:0,d0:key(today()),last:Date.now(),seen:Date.now(),undo:null,n:0,kn:0,rv:[],was:new Map(),fan:false,pq:Array.isArray(pq)?pq.slice():null,lim:lim||0,ids:new Set(),rt:new Set(),run:0,top:0,rs:0,co:null,cu:0,lit:null,mkd:false};
  sv.tick=setInterval(()=>{if(!sv)return;const now=Date.now();if(document.visibilityState==='visible'&&now-sv.last<SAWAY&&!sv.pz&&!svOver()){sv.ms+=1000;if(sv.ms-sv.done*SMIN>=SMIN*2)srsCommit(false)};srvSay()},1000);
  srvSay();
  const act=()=>{if(!sv)return;const n=Date.now(),aw=n-sv.last>=SAWAY;sv.last=n;if(aw){sv.wk=n;srvSay()}};el.addEventListener('pointerdown',act);
  sv.kd=e=>{if(!sv||svOver()||!$('dictOv').hidden||document.querySelector('.lscrim:not([hidden]),.shv')||e.key==='Enter'&&e.target.matches&&e.target.matches('.sngo:focus-visible'))return;act();if(e.target.closest&&e.target.closest('input,textarea,select'))return;
    // P pauses and goes on. With Ctrl or Cmd it's still print.
    const pk=(e.key==='p'||e.key==='P')&&!e.metaKey&&!e.ctrlKey&&!e.altKey;
    // Paused: P, Space, Enter or Escape goes on. Held down, the key that did it doesn't turn the card too.
    if(sv.pz){if(e.target===sv.el.querySelector('.srvx')&&e.key!=='Escape'&&!pk)return;if(pk||[' ','Enter','Escape'].includes(e.key)){e.preventDefault();if(!e.repeat){srsPause(false);sv.rk=e.key}}return}
    if(e.repeat&&sv.rk===e.key){e.preventDefault();return}sv.rk='';
    // After "Paused, you seemed away" it only wakes the clock, like a tap on the pill.
    if(pk){e.preventDefault();if(!e.repeat&&!(Date.now()-sv.wk<1e3))srsPause(true);return}
    if((e.key===' '||e.key==='Enter')&&e.target===$('srvPz')&&!e.target.disabled)return;
    // Space and Enter on the sentence's Translate link are for the link.
    if((e.key===' '||e.key==='Enter')&&e.target.closest&&e.target.closest('.sntr'))return;
    if(e.key==='Escape'){if(dPop)return;e.preventDefault();srsClose();return}
    if(!sv.show&&(e.key===' '||e.key==='Enter')){e.preventDefault();sShow();return}
    if(sv.show&&/^[1-4]$/.test(e.key)){e.preventDefault();sGrade(+e.key);return}if(sv.show&&(e.key===' '||e.key==='Enter')){e.preventDefault();sGrade(sv.sg||3);return}
    if(e.key==='z'||e.key==='u')sUndo();
    // R plays the word again once the answer shows (on the front it would give the reading away).
    if((e.key==='r'||e.key==='R')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&sv.show){const b=$('srvC').querySelector('[data-say]');if(b){e.preventDefault();dSay(b.dataset.say)}}};document.addEventListener('keydown',sv.kd,true);
  el.querySelector('.srvx').onclick=srsClose;$('srvU').onclick=sUndo;$('srvPz').onclick=()=>{if(sv.pz||!(Date.now()-sv.wk<1e3))srsPause(!sv.pz)};sSwipe($('srvC'));lpSnap();sNext()}
// The time in the bar is the same pill as every timer in the app (recPill). After 90 seconds with no tap or key it says so, and any tap goes on:
// one on the pill then only wakes it (sv.wk).
const SAWAY=90e3;
function srvSay(){const aw=!sv.pz&&Date.now()-sv.last>=SAWAY;recPill($('srvPz'),{sec:sv.ms/1000,on:!sv.pz&&!aw,verb:OUT_VERB[0],to:OUT_CAT[0],off:aw?'Paused, you seemed away':'Paused'})}
// Pause, from that pill. Study time and the card's timer stop, the sound stops, and the card is covered so nobody can think about it with
// the clock stopped. Resume goes on with the same card from the same moment. The wait doesn't count as time spent on the card (sv.seen) either.
// The whole minutes so far are saved as it pauses, since that's when a phone may close the app.
function srsPause(on){if(!sv||!!sv.pz===!!on||on&&!sv.card)return;const now=Date.now();if(on&&sv.tm)sTmAdd();
  if(!on)sv.seen+=now-Math.max(sv.pz,sv.seen);sv.last=now;sv.pz=on?now:0;sv.el.classList.toggle('pz',!!on);srvSay();$('srvC').inert=!!on;$('srvF').inert=!!on||!!sv.wait;$('srvU').inert=!!on;
  if(!on){sv.el.querySelector('.srvcv').remove();$('srvPz').blur();return}
  dHush();jHush();coOff();dClose();srsCommit(false);const d=document.createElement('div');d.className='srvcv';d.innerHTML='<b role="status">Paused</b><button type="button" class="prim">Resume</button>';sv.el.append(d);const g=d.querySelector('button');g.onclick=()=>srsPause(false);g.focus({preventScroll:true})}
// The next card of a set of 20: once 20 different cards have come up, only the ones still in learning come back, then the set ends (sv.full).
function sSetNext(now){sv.full=false;const c=srsNextCard(now,true);if(!sv.lim||!c)return c;if(!sv.ids.has(c.id)&&sv.ids.size>=sv.lim){
    const l=sSetLeft(now).filter(x=>x.q.due<=now+20*SMIN).sort((a,b)=>a.q.due-b.q.due)[0];if(l)return l;sv.full=true;return null}
  sv.ids.add(c.id);return c}
const sSetLeft=now=>[...sv.ids].map(i=>SR.cards.get(i)).filter(c=>c&&!c.x&&!c.sus&&!(c.bur>now)&&(c.q.st===1||c.q.st===3));
function sNext(){if(!sv)return;dHush();jHush();dClose();sTmOff();const now=Date.now(),c=sv.pq?(sv.pq.shift()||null):sSetNext(now),k=srsCounts(now);sv.card=c;sv.show=false;sv.seen=now;sv.fz=Math.random();if(!c)coOff();
  sHead(k);if(!c&&(sv.pq||sv.full||!sv.n))lpDone(.2);
  if(!c&&sv.pq){$('srvC').innerHTML=`<div class="srvdone"><b>Done</b><p class="mute">You reviewed ${sv.n} card${sv.n===1?'':'s'} ahead.</p>${seGrad()}</div>`;
    $('srvF').innerHTML=`<button type="button" class="prim" id="srvEnd">Close</button>`;$('srvEnd').onclick=srsClose;return}
  if(!c&&sv.full){const n=k.rev+k.lrnDue+k.nw;$('srvC').innerHTML=`<div class="srvdone"><b>That's ${sv.lim} cards</b><p class="mute">${n.toLocaleString()} more ${n===1?'is':'are'} waiting. Stop here or keep going.</p>${seGrad()}</div>`;
    $('srvF').innerHTML=`<div class="srvset"><button type="button" id="srvEnd">Close</button><button type="button" class="prim" id="srvMore">${n>sv.lim?sv.lim+' more':'Keep going'}</button></div>`;
    $('srvEnd').onclick=srsClose;$('srvMore').onclick=()=>{if(n<=sv.lim)sv.lim=0;sv.ids.clear();sv.n0=sv.n+sv.kn;sNext()};return}
  // A card from WaniKani can be in learning with its next review a day or two away: that one isn't part of today.
  if(!c){const tdy=Math.max(sDayDue(now,1),now+60*SMIN),later=sLive().filter(x=>!x.sus&&!(x.bur>now)&&(x.q.st===1||x.q.st===3)&&x.q.due<tdy).sort((a,b)=>a.q.due-b.q.due)[0];
    const msg=later?`A card in learning comes back ${new Date(later.q.due).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`:k.revAll>k.rev?`You've reached today's review limit. ${k.revAll-k.rev} more wait until tomorrow.`:k.nwAll&&!k.nw?"You've reached today's new cards. You can change the number in Review settings.":'';
    if(sv.n)sEnd(msg,!!later);else $('srvC').innerHTML=`<div class="srvdone"><b>Nothing to review</b><p class="mute">${msg}</p></div>`;
    $('srvF').innerHTML=`<button type="button" class="prim" id="srvEnd">Close</button>`;$('srvEnd').onclick=srsClose;return}
  sFront(c);coGo()}
// The timer on the front of a review card (sPref().tm, on unless turned off; never on new cards). The times are the same for everyone, about how long
// you could think about a word in a conversation before the pause gets awkward: Good up to 5 seconds, Hard up to 8, then the card flips by itself.
// The grade for the moment it flipped (sv.sg) is marked on the answer side, and Space or Enter picks it. Any other grade can still be picked.
// Only time you can see the card counts: it waits while the app is hidden or a popup or sheet is open over the card.
const STMG=5e3,STMX=8e3,STMN=['','Again','Hard','Good'],sTmG=t=>t<STMG?3:t<STMX?2:1;
function sTmOff(){if(sv&&sv.tm){clearInterval(sv.tm.i);sv.tm=null}}
function sTmAdd(){const m=sv.tm,n=performance.now(),on=!sv.pz&&!(sv.cu>n)&&document.visibilityState==='visible'&&!dPop&&!svOver()&&!document.querySelector('.lscrim,.shv');if(on&&m.on)m.t+=Math.min(300,n-m.at);m.at=n;m.on=on}
function sTmDraw(){const m=sv.tm,b=$('srvTm');if(!m||!b)return;const g=sTmG(m.t),l=STMX-m.t;b.className='srvtm g'+g;b.firstChild.textContent=STMN[g];
  b.querySelector('i').style.transform=`scaleX(${Math.max(0,m.rm?Math.ceil(l/1e3)*1e3:l)/STMX})`}
function sTmGo(c){sTmOff();sv.sg=0;if(!sPref().tm||c.q.st===0)return;$('srvF').firstChild.insertAdjacentHTML('afterbegin','<div class="srvtm" id="srvTm" aria-hidden="true"><span></span><div><i></i></div></div>');
  sv.tm={t:0,at:performance.now(),on:true,rm:matchMedia('(prefers-reduced-motion:reduce)').matches,i:setInterval(()=>{if(!sv||!sv.tm)return;sTmAdd();if(sv.tm.t<STMX){sTmDraw();return}
    // A tap or key meant for Show answer can land just after the card flips by itself, so grades wait a moment.
    sv.hold=Date.now()+700;sShow()},100)};sTmDraw()}
// A card shows one sentence: its own, or a Tatoeba one when it has none. It's in one box (.snbox) right under the word, the same on both sides and for both kinds,
// so neither the word nor the sentence moves when the card turns over. The box only grows downward on the answer side. ▶ would give the reading away, so on the
// front its room is kept but it isn't shown. Also used by the card's info in Your cards.
// x: which of the card's sentences (snNext in sents.js), or a Tatoeba one (sTbX).
const sSay=(c,x)=>c.t==='k'?'':`<button type="button" class="dlsay srvsp" data-say="${esc(x.s)}"${x.au?` data-au="${esc(x.au)}"`:''} aria-label="Play the sentence" title="${x.au?'Play the line from the video':'Play the sentence'}">▶</button>`;
// The English goes under the sentence by itself, blurred (sTrPut), and this link is only for when that can't be asked for. What's sent is the sentence as it's shown here.
const sTr=x=>`<button type="button" class="lnk sntr" lang="en" data-tx="${esc(x.s)}" title="Translate the sentence">Translate</button>`;
// The Tatoeba one gets its buttons, English and license on the answer side (tbBox).
const sSentBox=(c,x)=>x?`<div class="snbox"><div class="srvs" lang="ja" data-src="${esc(x.src||'')}"${x.p?` data-p="${esc(x.p)}"`:''}><span class="srvst0">${sHl(x.s,x.f,c.w)}</span></div>${sSay(c,x)}${x.tb?'<div class="snline"><div class="snsrc mute small">Tatoeba example</div></div>':`<div class="snline${x.src?'':' ns'}">${snSrc(x)}${sTr(x)}</div><div class="sntro" role="status"></div>`}</div>`:'';
// The top of a card: the word with its own ▶ and mic, which also keep their room on the front (sBeside), and under it the sentence.
const sTop=(c,x,show)=>{const rd=c.t!=='k'&&c.r&&c.r!==c.w&&!sRuns(c)?c.r:'';
  return `<div class="srvtop"><div class="srvw${c.t==='k'?' kj':''}" lang="ja">${sWd(c,show)}</div>${c.t==='k'?'':`<div class="srvr" lang="ja">${rd?`<span class="srvrd">${esc(rd)}</span>`:''}<button type="button" class="dlsay" aria-label="Say it" title="Play (R)" data-say="${esc(c.r||c.w)}">▶</button>${shWBtn(c.w,c.r)}</div>`}</div>${sSentBox(c,x)}`};
function sTrPut(el){const b=el.querySelector('.sntr');if(!b)return;const o=el.querySelector('.sntro'),v=b.dataset.tx,off=()=>{b.classList.remove('done');o.classList.remove('wait');o.innerHTML=''},
    show=en=>{b.classList.add('done');o.classList.remove('wait');o.innerHTML=`<div class="tbe" tabindex="0" title="Point at it or tap to show the English" lang="en">${esc(en)}</div><div class="tbm mute">Machine translation. It can be wrong.</div>`;o.firstChild.onclick=e=>{e.stopPropagation();e.currentTarget.classList.toggle('on')}};
  if(trMem.has(v))return show(trMem.get(v));if(!trCan()){trKept(v).then(en=>{if(en&&o.isConnected&&!o.innerHTML)show(en)});return}
  // Not here yet: its lines keep their room, so the meanings stay where they are when it comes.
  b.classList.add('done');o.classList.add('wait');o.innerHTML='<p class="mute small">Translating…</p>';Promise.race([trAuto(v),new Promise(r=>setTimeout(r,8000))]).then(en=>{if(o.isConnected)en?show(en):off()})}
async function sTrGo(b,key){if(b.getAttribute('aria-disabled'))return;const o=b.closest('.snbox').querySelector('.sntro'),v=b.dataset.tx,put=r=>{o.innerHTML=trHtml(r);if(o.scrollIntoView)o.scrollIntoView({block:'nearest'})};
  // A click leaves the keyboard with the card, so Space still grades it. From the keyboard, a key held on the link doesn't grade the card once the link is gone.
  if(!key)b.blur();if(!trMem.has(v)&&!trStop()){b.setAttribute('aria-disabled','true');put({msg:'Translating…'})}
  const r=await trAsk(v);if(r.en)trKeep(v,r.en);if(!o.isConnected)return;b.removeAttribute('aria-disabled');b.classList.toggle('done',!!r.en);if(r.en&&key&&sv)sv.hold=Date.now()+700;put(r)}
// A card's sentences are nearly always here already (sUpcoming's are fetched ahead). When they aren't, the card waits for them a moment.
// A word card with no sentence of its own gets the Tatoeba one it shows on the back, when that's i+1 (every other word in it is one you know) and it's here
// already. One that comes later stays on the back, so nothing shows up on the front while you're thinking. Only the first card of a session, which nothing was
// fetched ahead for, waits for it, a second at most.
const sTbX=s=>({s:s.text,f:s.text.substr(...s.at),src:'Tatoeba #'+s.id,tb:s,ids:[]});
const sTbTop=c=>{const s=c.t!=='k'&&sPref().tb&&(tbRk.get(c.w+'|'+(c.r||''))||[])[0];return s&&s.u===0?sTbX(s):null};
function sFront(c){const go=(l,late)=>{const x=snNext(c,l);if(!x&&!late&&!sv.tw&&!(sv.n+sv.kn)&&c.t!=='k'&&sPref().tb&&!tbRk.has(c.w+'|'+(c.r||''))&&navigator.onLine!==false){sv.tw=1;sv.wait=sv.wait||1;$('srvF').inert=true;const me=sv;if(sPref().au)vvAhead([c.r||c.w]);
      Promise.race([tbReady(c,4000).catch(()=>{}),new Promise(r=>setTimeout(r,1000))]).then(()=>{if(sv===me&&sv.card===c&&sv.wait)go(l,1)});return}
    const w=sv.wait;sv.wait=0;sv.tw=1;sv.sx=x||sTbTop(c);sFront1(c);if(w===2)sShow()},l=snGot(c);if(l)return go(l);sv.wait=1;$('srvF').inert=true;const me=sv,ok=l=>{if(sv===me&&sv.card===c&&sv.wait)go(l)};snOf(c).then(ok,()=>ok(c.s?[{s:c.s,f:c.f,src:sMined(c)?c.src:'',t:0,ids:[]}]:[]))}
// The word on a card. On the answer side its reading is furigana, over the kanji it belongs to. When it can be split in more than one way (物の怪) or can't
// be split (大人 is one piece anyway, １人), it goes over the whole word. The front has the same empty space over the kanji, so the word stays where it is when
// the answer shows. A reading that isn't plain kana (two readings, or a note typed there) and a long word that can't be split keep their line under the word.
const sRuns=c=>{const w=c.w||'',r=(c.r||'').trim();if(!sKj.test(w)||!/^[ぁ-ゖァ-ヺー]+$/.test(r))return null;const j=a=>a&&a.map(x=>x.r).join('|'),a=sAlign(w,r);return a&&j(a)===j(sAlign(w,r,1))?a:[...w].length<=7?[{t:w,r}]:null};
const sWd=(c,show)=>{const a=c.t==='k'?null:sRuns(c);return a?a.map(x=>x.r?`<ruby>${esc(x.t)}<rt>${show?esc(x.r):'&nbsp;'}</rt></ruby>`:esc(x.t)).join(''):esc(c.w)};
function sFront1(c){const x=sv.sx;$('srvF').inert=!!sv.pz;sv.el.classList.remove('back');const tag=(c.t==='k'?'<span class="srvtag k">Kanji</span>':'')+(c.q.st===0?'<span class="srvtag b">New</span>':c.q.st===2?'':'<span class="srvtag r">Learning</span>');
  $('srvC').innerHTML=`<div class="srvtags">${tag}</div>${sTop(c,x)}<div class="srvback" id="srvB" hidden></div>`;sBeside($('srvC'));
  $('srvF').innerHTML=`<div class="srvfw"><button type="button" class="prim srvshow" id="srvS">Show answer</button>${sKnBtns(c)}</div>`;$('srvS').onclick=()=>sShow();$('srvK').onclick=()=>sKnown();if($('srvBl'))$('srvBl').onclick=sBlack;
  // The voices of this card and the next ones come first. Looking up example sentences downloads hundreds of dictionary pieces, and a voice asked for after
  // those waited behind them, 5 seconds or more on a slow phone connection.
  const vo=l=>sPref().au?vvAhead(l.filter(x=>x.t!=='k').map(x=>x.r||x.w)):0,v0=vo([c]);
  setTimeout(async()=>{try{if(!sv||sv.card!==c)return;const up=(sv.pq?sv.pq.slice(0,5):sUpcoming(5)).filter(x=>x!==c),v1=vo(up),ls=await Promise.all(up.map(snOf)),nx=up[0]&&snNext(up[0],ls[0]);if(nx&&sv&&sv.card===c)trAuto(nx.s).catch(()=>{});await Promise.race([Promise.all([v0,v1]),new Promise(r=>setTimeout(r,4e3))]);if(sPref().tb&&sv&&sv.card===c)tbAhead([c,...up])}catch(e){}},50);
  if(x&&!x.tb)trAuto(x.s).catch(()=>{});if(x&&c.t!=='k')sSent(c,x,false);sTmGo(c)}
// The card's sentence, redrawn once its words have been looked up: furigana over the kanji, and the i+1 tag.
// On the front the card's own word has no furigana, so it doesn't give the answer away; it gets it when the answer shows.
async function sSent(c,x,show){let html=null,y=false;const v=Object.assign({},c,{s:x.s,f:x.f});try{[html,y]=await Promise.all([sFuri(v,show).catch(()=>null),sI1(v).catch(()=>false)])}catch(e){}
  const el=sv&&sv.card===c&&sv.sx===x&&$('srvC').querySelector('.srvst0');if(!el)return;if(html)el.innerHTML=html;
  if(y&&!el.querySelector('.srvi1'))el.insertAdjacentHTML('beforeend',' <span class="srvi1" lang="en" title="Every other word in this sentence is one you know">i+1</span>')}
// Furigana: the sentence is split into words the same way as in mining, and each word's kanji get the reading of the
// dictionary entry it matched (a best guess: 私 could be わたし or わたくし; a name gets its likely reading, and neither does a kanji whose
// reading can't be told from the word before it).
const sKj=/[\p{Script=Han}々〆ヶ]/u;
function sAlign(f,r,g){const runs=f.match(/[\p{Script=Han}々〆ヶ]+|[^\p{Script=Han}々〆ヶ]+/gu)||[];if(!runs.some(x=>sKj.test(x)))return null;
  const m=new RegExp('^'+runs.map(x=>sKj.test(x)?g?'(.+)':'(.+?)':dHira(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$','u').exec(dHira(r));if(!m)return null;
  let i=1,at=0;return runs.map(x=>{const o={at,t:x,r:sKj.test(x)?m[i++]:null};at+=x.length;return o})}
// Two neighbouring pieces that are one dictionary word get that word's reading (二人 is ふたり, 食べ方 is たべかた).
async function sFuJoin(s,toks){try{if(!MN.jt)await jtFreq()}catch(e){}const out=[];for(const t of toks){const o=out[out.length-1],[p,l,it]=t;
    if(o&&!o[2].nm&&!it.nm&&o[0]+o[1]===p&&sKj.test(s[p])&&(sKj.test(s[p-1])||o[2].why.includes('stem')))try{const n=o[1]+l,w=s.substr(o[0],n),res=await dLookup(w),x=((res&&(res.all||res.items))||[]).find(x=>x.len===n&&!x.why.length&&dView(x).w===w&&jtRank(x.e[0]));
      if(x){out[out.length-1]=[o[0],n,x];continue}}catch(e){}
    out.push(t)}return out}
// One kanji right after a number or another word often has its own reading: 10人 にん, アメリカ人 じん, 三時 じ. Returns that
// reading, '' for one that can't be told (会議中 ちゅう but 日本中 じゅう), which gets no furigana, or null for all others.
const SFNUM={人:'にん',月:'がつ',年:'ねん',時:'じ',日:'にち',週:'しゅう',間:'かん',分:'',本:'',匹:'',杯:'',階:'',軒:'',足:'',家:'',方:'',行:'',手:'',目:'め',
  '日1':'','日2':'か','日3':'か','日4':'か','日5':'か','日6':'か','日7':'か','日8':'か','日9':'か','日10':'か','日14':'か','日20':'か','日24':'か'},
  SFSUF={人:'じん',方:'がた',都:'と',中:'',家:'',後:'ご',間:'かん',上:'じょう',下:'',内:'ない',外:'がい',側:'がわ',町:'',村:'',山:'',川:'',手:'',物:'',者:'しゃ',所:''};
function sFuFix(s,p,k){if([...k].length!==1)return null;const nx=s.slice(0,p),n=/[0-9０-９]+$/.exec(nx),kn=/[一二三四五六七八九十百千何]+$/.exec(nx);
  if(n||kn){const d=n?n[0].replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)):'';if(n&&k+d in SFNUM)return SFNUM[k+d];if(k in SFNUM)return SFNUM[k]}
  if(k==='間'&&/[年月日週時分]$/.test(nx))return 'かん';
  return /[\p{Script=Han}々ァ-ヺー]$/u.test(nx)&&k in SFSUF?SFSUF[k]:null}
// 来る changes its reading with its ending: くる, きた, こない.
const sKuru=x=>/^来(た|て|ま|そ|に|な[がさ]|ちゃ|とく)/.test(x)?'き':/^来(な|ら|よ|い|さ|ず|ぬ)/.test(x)?'こ':'く';
async function sFuri(c,show){const s=c.s,t=c.f&&s.includes(c.f)?c.f:s.includes(c.w)?c.w:'',ti=t?s.indexOf(t):-1,te=ti+t.length,toks=await sFuJoin(s,await mnTok(s)),units=[];
  const pf=(a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i};
  for(const [p,l,it0] of toks){const span=s.substr(p,l);if(!sKj.test(span))continue;let it=it0;
    if(it.nm){const g=sAlign(span,dView(it).r);if(g)for(const x of g)if(x.r)units.push({a:p+x.at,b:p+x.at+x.t.length,r:x.r});continue}
    // (五時に is cut as 五 + 時に, so the kana after the kanji is left off first.)
    const k1=/[0-9０-９一二三四五六七八九十百千何]$/.test(s.slice(0,p))&&/^.[にはもの]$/.test(span)?span[0]:span,fx=sFuFix(s,p,k1);if(fx!=null){if(fx)units.push({a:p,b:p+k1.length,r:fx});continue}
    // The word is the one the split picked, so a card and the popup read it the same way. For a conjugated word, an entry that keeps more of the
    // word's spelling still wins (開けて is 開ける, not 開く). 行った goes by the character before it (dIku), or by the card's own word when that's 行く or 行う.
    try{const res=await dLookup(span),all=((res&&(res.all||res.items))||[]).filter(x=>x.len===l);
      for(const x of all){const a=pf(span,dView(x).w),b=pf(span,dView(it).w);if(a>b)it=x}it=dIku(it,all,ti>=0&&p>=ti&&p<te&&/^行[うく]$/.test(c.w)?c.w==='行う'?'を':'':s[p-1])}catch(e){}
    const v=dView(it),f=v.w,segs=f==='来る'?[{at:0,t:'来',r:sKuru(span)}]:sAlign(f,v.r);if(!segs)continue;const pre=pf(span,f);
    for(const g of segs)if(g.r&&g.at+g.t.length<=pre&&dHira(g.r)!==g.t)units.push({a:p+g.at,b:p+g.at+g.t.length,r:g.r})}
  // Text from a to b, with the furigana units inside it (a unit that crosses the bold word's edge gets none).
  const part=(a,b,rt)=>{let o='',i=a;for(const u of units){if(u.a<i||u.b>b)continue;o+=esc(s.slice(i,u.a))+(rt?`<ruby>${esc(s.slice(u.a,u.b))}<rt>${esc(u.r)}</rt></ruby>`:esc(s.slice(u.a,u.b)));i=u.b}return o+esc(s.slice(i,b))};
  return ti<0?part(0,s.length,1):part(0,ti,1)+'<b>'+part(ti,te,show)+'</b>'+part(te,s.length,1)}
// i+1, as on Jiten: the card's word is the only word in its sentence you don't know yet. Known: a word card you've studied,
// acquired or blacklisted (or, when you have far fewer cards than known words, the most common words, as in mining).
// Grammar words (particles, endings) don't count, and neither do names and anything else the dictionary doesn't have.
async function sI1(c){const at=c.s.indexOf(c.f&&c.s.includes(c.f)?c.f:c.w);if(at<0)return false;const tl=(c.f&&c.s.includes(c.f)?c.f:c.w).length;
  const known=new Set();for(const x of sLive())if(x.t!=='k'&&(x.sus>=2||x.q.st>0))known.add(x.w);const fl=mnFloor();
  const toks=await mnTok(c.s);if(!toks.some(([p,l])=>p<at+tl&&p+l>at))return false;
  for(const [p,l,it] of toks){if(p<at+tl&&p+l>at)continue;const e=it.e;if(it.nm||[...dPos(e)].every(x=>MNG.has(x)))continue;
    if(mnForms(e).some(f=>known.has(f)))continue;const r=mnRank(e[0]);if(fl&&r&&r<=fl)continue;return false}
  return true}
// The next cards a review session will likely show, for fetching their example sentences ahead of time.
function sUpcoming(n,now=Date.now()){const cs=sLive().filter(c=>!c.sus&&!(c.bur>now)),k=srsCounts(now);
  const l=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now+5*SMIN).sort((a,b)=>a.q.due-b.q.due);
  const r=k.rev?sRevOrder(cs.filter(c=>c.q.st===2&&c.q.due<=now),now,k).slice(0,k.rev):[];
  return [...l,...r,...k.nwOpen.slice(0,k.nw)].filter(c=>c.t!=='k').slice(0,n)}
function sShow(quiet){if(!sv||!sv.card||sv.show)return;if(sv.wait){sv.wait=2;return}if(sv.tm){sTmAdd();sv.sg=sTmG(sv.tm.t);sTmOff()}sv.cu=0;$('srvCo').classList.add('up');if(!quiet)jHush();sv.show=true;const c=sv.card,now=Date.now(),b=$('srvB');
  b.hidden=false;sv.el.classList.add('back');b.innerHTML=sBack(c,sv.sx);$('srvC').querySelector('.srvw').innerHTML=sWd(c,true);sBackWire(b,c,true);if(sv.sx&&!sv.sx.tb&&c.t!=='k')sSent(c,sv.sx,true);
  const L=['Again','Hard','Good','Easy'],H=['<small class="swh">← swipe</small>','','<small class="swh">swipe →</small>',''];
  $('srvF').innerHTML=`<div class="srvfw"><div class="srvg">${L.map((t,i)=>`<button type="button" data-g="${i+1}" class="g${i+1}${sv.sg===i+1?' sug':''}">${sIv(c.q,i+1,now,sv.fz)}<b>${t}</b>${sv.sg===i+1?'<span class="sr-only">suggested</span>':''}${H[i]}</button>`).join('')}</div>${sKnBtns(c)}</div>`;
  $('srvF').onclick=e=>{if(e.target.closest('#srvK')){sKnown();return}if(e.target.closest('#srvBl')){sBlack();return}const x=e.target.closest('[data-g]');if(x)sGrade(+x.dataset.g)};
  if(!quiet&&!sv.pz&&sPref().au&&c.t!=='k')dSay(c.r||c.w)}
// What a grade button says: the wait, or Acquired when that grade retires the card.
const sIv=(q,g,now,fz)=>{const o=fNext(q,g,now,fz);return sRet(o,q)?'<span class="iv aq">Acquired</span>':`<span class="iv">${sWait(o,now)}</span>`};
// Cards left in a set of 20, with the one showing and the ones that come back.
function sSetToGo(){const now=Date.now(),l=new Set(sSetLeft(now).map(c=>c.id));if(sv.card)l.add(sv.card.id);return sv.full?0:sv.lim-sv.ids.size+l.size}
// Header counts and the thin progress bar. Learning cards that are due count as due. On a phone the counts go on two or three lines, each one whole.
function sHead(k){$('srvPz').disabled=!sv.card;if(!sv.card)srsPause(false);const set=sv&&sv.lim&&!sv.pq?sSetToGo():0;$('srvN').innerHTML=sv&&(sv.full||set)?'':sv&&sv.pq?`<i>Review ahead ·</i> <i><span class="g">${sv.pq.length+(sv.card?1:0)}</span> left</i>`:`<i><span class="b">${k.nw}</span> new ·</i> ${k.lrnDue?`<i><span class="g">${k.lrnDue}</span> learning ·</i> `:''}<i><span class="g">${k.rev}</span> review${k.rev===1?'':'s'}</i>`;
  const done=sv.n+sv.kn-(sv.n0||0),left=sv.left=set?set:sv.full?0:sv&&sv.pq?sv.pq.length+(sv.card?1:0):k.nw+k.lrnDue+k.rev,p=done+left?done/(done+left):0;$('srvP').style.width=Math.round(p*1000)/10+'%';mkDraw(done,left);
  // Which card this is out of the session so far, like Jiten's 1 / 10. Cards you miss come back, so the total can grow.
  const ix=$('srvI');if(ix){ix.innerHTML=left&&sv.card?`<b>${done+1}</b> / ${done+left}`:'';ix.title=left&&sv.card?`Card ${done+1} of ${done+left} so far`:''}}
// "Acquired": the student understands the word without study, or it was retired (sRetGo), so it leaves reviews (sus 2, like a Jiten Mastered word).
// Acquired words are their own count on the Words page; they don't change the known-words number on Stats.
const sKnBtn='<button type="button" class="srvkn" id="srvK" title="Acquire: you understand it without studying it, so it leaves your reviews.">Acquire</button>';
// Blacklist, like Jiten's: a word you never want to study (a name, a word from a bad subtitle). It leaves reviews, isn't counted
// in your stats and isn't colored or suggested for mining (sus 3, as for words blacklisted in Jiten). Word cards only. Undo brings it back.
const sKnBtns=c=>`<div class="srvkr">${sKnBtn}${c&&c.t!=='k'?'<button type="button" class="srvkn" id="srvBl" title="Blacklist: you never want to study this word. It leaves your reviews and your stats.">Blacklist</button>':''}</div>`;
// A card's source shows only when it was mined from something you read or watched, not for Jiten or word list imports. A mined word moved to
// another deck keeps it: it has its sentence, and its source isn't the name of the list it's in.
const sMined=c=>!!(c&&c.src&&!sImpd(c)&&!/^(Genki L|First kanji L|Quartet I{1,2} L)\d/.test(c.src)&&(!c.wl||c.s&&c.wl!=='f:'+c.src));
async function sKnown(bl){if(!sv||!sv.card)return;const c=sv.card,before=JSON.parse(JSON.stringify(c));c.sus=bl?3:2;c.u=Date.now();
  sv.undo={before,known:1};sv.kn++;$('srvU').disabled=false;$('srvF').onclick=null;await sPutCards([c]);srsChanged();sNext();
  if(!sv)return;const m=$('srvM');m.textContent=`${bl?'Blacklisted':'Acquired'} ${c.w}. Undo brings it back.`;m.hidden=false}
const sBlack=()=>sKnown(true);
// Swipe the answer side: left for Again, right for Good. Tap the card (not a word to look up) to show the answer.
function sSwipe(el){let x0=0,y0=0,dx=0,on=false,drag=false,pid=null;const W=()=>Math.max(60,Math.min(110,el.clientWidth*.28));
  const skip=t=>t.closest('button,a,input,textarea,select,label,summary,.srvs,.tslook,.srvkj,.srvan,.srvcw,.kjchip');
  el.addEventListener('pointerdown',e=>{if(!sv||!sv.card||e.button>0)return;x0=e.clientX;y0=e.clientY;dx=0;on=true;drag=false;pid=e.pointerId});
  el.addEventListener('pointermove',e=>{if(!on||e.pointerId!==pid)return;const ddx=e.clientX-x0,ddy=e.clientY-y0;
    if(!drag){if(!sv.show||Math.abs(ddx)<12||Math.abs(ddx)<Math.abs(ddy)*1.4){if(Math.abs(ddy)>12)on=false;return}drag=true;try{el.setPointerCapture(pid)}catch(_){}el.classList.add('drag')}
    dx=ddx;el.style.transform=`translateX(${dx}px) rotate(${dx/40}deg)`;el.classList.toggle('to1',dx<-W());el.classList.toggle('to3',dx>W())});
  const end=e=>{if(!on||e.pointerId!==pid)return;on=false;const was=drag,go=was&&sv&&sv.show&&!(Date.now()<sv.hold)&&Math.abs(dx)>W();drag=false;if(go)sFly(el,dx);el.classList.remove('drag','to1','to3');el.style.transform='';
    if(was){if(go)sGrade(dx<0?1:3,true);return}
    if(e.type==='pointerup'&&sv&&sv.card&&!sv.show&&!dPop&&!skip(e.target)&&!(window.getSelection&&String(getSelection()).length)){sShow();sEatClick()}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}
// A swiped card keeps going off its side on a sheet of its own, over the next card, which is in the middle and ready right away.
function sFly(el,dx){const w=document.createElement('div'),g=el.cloneNode(false),st=el.scrollTop,r=dx/40;w.className='srvfly';w.setAttribute('aria-hidden','true');
  w.style.cssText=`left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px`;g.removeAttribute('id');g.classList.remove('to1','to3');
  g.append(...el.childNodes);for(const x of g.querySelectorAll('[id]'))x.removeAttribute('id');w.append(g);el.after(w);g.scrollTop=st;
  // The empty card is put back in the middle without its slide.
  el.style.transition='none';el.style.transform='';void el.offsetWidth;el.style.transition='';
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){w.remove();return}
  g.animate([{transform:g.style.transform||'none'},{transform:`translateX(${dx<0?-110:110}%) rotate(${r}deg)`}],{duration:180,easing:'ease-out',fill:'forwards'});setTimeout(()=>w.remove(),200)}
// A card graded with a button or a key goes off the same way, just before the next one is drawn: Again to the left, the others to the right.
function sOff(g){const el=$('srvC');if(el&&gWinOn('anim')&&!matchMedia('(prefers-reduced-motion:reduce)').matches)sFly(el,g===1?-60:60)}
// The tap that turns a card over also sends a click once the finger lifts, and by then the back of the card is under it.
// That click would land on the example sentence and open the dictionary, so the one click right after a flip is dropped.
function sEatClick(){const t0=Date.now(),f=e=>{document.removeEventListener('click',f,true);if(Date.now()-t0<600){e.stopPropagation();e.preventDefault()}};
  document.addEventListener('click',f,true);setTimeout(()=>document.removeEventListener('click',f,true),700)}
// Review ahead (sv.pq) answers count like any review, as in Anki: the card's schedule moves (an early review grows its
// interval a little less, since less time has passed) and the answer goes in the review log, so Stats and sync see it.
// It's marked ah, so it doesn't use up Reviews a day, which is for cards that are due. A miss comes back at the end of the set.
// While a grade is being saved (sv.gr), sv.card is still the card just graded. Another grade in that moment does nothing, and Undo waits for the next card (sv.un).
// off: a swipe has already taken the card away.
async function sGrade(g,off){if(!sv||!sv.card||!sv.show||sv.gr||Date.now()<sv.hold)return;const S=sv;S.gr=true;const c=sv.card,now=Date.now(),before=JSON.parse(JSON.stringify(c));if(!sv.pq){seSeen(c);if(sv.left<3)jWake('reviews');else if(c.q.st===0)jWake('lesson')}
  const r={id:sId('r'),c:c.id,w:c.w,t:now,g,st:c.q.st,d:Math.min(120,Math.round((now-sv.seen)/1000)),sent:0};if(sv.pq)r.ah=1;
  c.q=fNext(c.q,g,now,sv.fz);if(sv.sx&&!sv.sx.tb&&c.t!=='k')c.sn=snKey(sv.sx);c.u=now;SR.revs.set(r.id,r);sv.n++;sv.rv.push(r);$('srvU').disabled=false;$('srvF').onclick=null;
  // A note stays up at least 6 seconds, so answering the next card quickly doesn't take it away unread.
  const m=$('srvM'),note=t=>{m.textContent=t;m.hidden=false;sv.mt=now};if(!(now-sv.mt<6e3))m.hidden=true;
  if(sLeechNow(c,before.q)){c.sus=1;note(`You've forgotten ${c.w} ${c.q.lap} times, so it's suspended for now. It's under Leeches in Your cards, where you can edit it and bring it back.`)}
  else if(g===1){const n=sMissBury(c,now);if(n)note(sBurNote(c,n))}
  else if(sRetGo(c,before.q))sv.rt.add(c.id);
  const co=coGrade(c,g,before.q,r);sv.undo={before,r,co,again:!!(sv.pq&&g===1&&ycOn(c,now))};if(sv.undo.again)sv.pq.push(c);
  try{await sPutCards([c]);await sPutRevs([r])}catch(e){S.gr=false;throw e}srsChanged();const nx=sv&&(sv.pq?sv.pq[0]:srsNextCard(Date.now(),true));if(nx&&!snGot(nx))await snOf(nx).catch(()=>{});
  if(sv!==S)return;S.gr=false;if(!off)sOff(g);sNext();if(S.un){S.un=false;sUndo()}}
async function sUndo(){if(!sv||!sv.undo)return;if(sv.gr){sv.un=true;return}const S=sv;S.gr=true;try{await sUndo1()}finally{S.gr=false}}
async function sUndo1(){sv.el.querySelectorAll('.srvfly').forEach(w=>w.remove());dHush();jHush();coUndo(sv.undo.co);sv.full=false;const {before,r,known,again}=sv.undo;sv.undo=null;$('srvU').disabled=true;$('srvM').hidden=true;before.u=Date.now();SR.cards.set(before.id,before);
  if(known){if(sv.pq&&sv.card)sv.pq.unshift(sv.card);await sPutCards([before]);sv.kn=Math.max(0,sv.kn-1);srsChanged();
    sv.card=before;sv.show=false;sv.seen=Date.now();sHead(srsCounts());sFront(before);return}
  // In Review ahead, the card already showing goes back to the front of the set, and a miss's repeat comes off the end.
  if(sv.pq){if(sv.card)sv.pq.unshift(sv.card);if(again){const i=sv.pq.map(x=>x.id).lastIndexOf(before.id);if(i>=0)sv.pq.splice(i,1)}}
  sv.rt.delete(before.id);sv.rv=sv.rv.filter(x=>x!==r);SR.revs.delete(r.id);await sPutCards([before]);try{await sIdb('revs','readwrite',o=>o.delete(r.id));tabTell('x',[r.id])}catch(e){}
  // A review already on the sheet stays there; it's marked as undone so stats can skip it.
  if(r.sent){r.undone=1;r.sent=0;SR.revs.set(r.id,r);await sPutRevs([r])}sKPC.n=-1;
  sv.n=Math.max(0,sv.n-1);srsChanged();sv.card=before;sv.show=false;sv.seen=Date.now();
  sHead(srsCounts());
  sFront(before)}

// A kanji card's anchor word can go into your cards with one tap (+ Add), into the name deck ("Jeff's deck", SME).
// Once it's a card in any deck, the button reads "In your cards". A tap on the word itself still looks it up.
const sAnHas=w=>sLive().some(c=>c.t!=='k'&&c.w===w);
const sAnBtn=an=>!an[0]?'':sAnHas(an[0])?' <span class="mute small srvanin">In your cards</span>':` <button type="button" class="lnk srvanadd" data-anadd>+ Add</button>`;
async function sAnAdd(btn,an){const [w,r,g]=an;if(!w||sAnHas(w))return;btn.disabled=true;let m=g||'',seq=0;
  try{const es=await dGet(w),e=es.find(e=>e[1].some(k=>k[0]===w)&&e[2].some(x=>x[0]===r))||es.find(e=>e[1].some(k=>k[0]===w));if(e){seq=e[0];m=dMeaning({senses:e[3]})||m}}catch(x){}
  await srsAdd({w,r:r||'',m,seq,wl:SME});btn.outerHTML='<span class="mute small srvanin">In your cards</span>'}
// A kanji card's readings: On and Kun each on their own line, as in the kanji panel, and a line only breaks between readings.
// The card's saved text (ゾク ショク、つづ(く) つづ(ける)) stays as it is; one you typed that isn't on readings then kun readings shows as you wrote it.
function sKjRd(r){const ps=String(r||'').trim().split(/\s*、\s*/).map(x=>x.split(/\s+/).filter(Boolean)),on=a=>a.length&&a.every(x=>/^-?[ァ-ヺー]+$/.test(x)),kun=a=>a.some(x=>/[ぁ-ゖ]/.test(x))&&a.every(x=>/^[ぁ-ゖァ-ヺー]+(\([ぁ-ゖー]+\))?$/.test(x));
  const [a,b]=ps,rows=ps.length===2&&on(a)&&kun(b)?[['On',a],['Kun',b]]:ps.length===1&&on(a)?[['On',a]]:ps.length===1&&kun(a)?[['Kun',a]]:null;
  return rows?`<div class="kjrd kjrl">${rows.map(([t,l])=>`<div><span class="kjrt">${t}</span> ${l.map(x=>`<span class="kjr1" lang="ja">${esc(x)}</span>`).join(' ')}</div>`).join('')}</div>`:`<div class="srvr kjrd" lang="ja">${esc(r)}</div>`}
// The answer side, shared by reviews and a card's info in Your cards. Everything under the line starts on one left edge (.srvbk). The card's own sentence
// or its Tatoeba one is above that line, under the word (sTop).
function sBack(c,x){const pr=sPref();if(x&&x.tb)x=null;
  if(c.t==='k'){const an=(c.an||'').split('|'),parts=[...(c.p||'')];
    return `<div class="srvbk"><div class="srvm">${esc(c.m)}</div>${sKjRd(c.r)}
      ${pr.an&&an[0]?`<div class="srvan"><span class="mute small">Anchor word</span> <span class="tslook" lang="ja"><b>${esc(an[0])}</b></span>${an[1]&&an[1]!==an[0]?` <span lang="ja">${esc(an[1])}</span>`:''} <button type="button" class="dlsay" data-say="${esc(an[1]||an[0])}" aria-label="Say it" title="Play (R)">▶</button><span class="mute"> ${esc(an[2]||'')}</span> <span data-anno="${esc(an[0]+','+(an[1]||an[0]))}"></span>${sAnBtn(an)}</div>`:''}
      ${parts.length?`<div class="srvkj"><span class="mute small">Parts</span> ${kjChips(parts)}</div>`:''}
      ${kjCwBack(c.w,pr.an?an[0]:"")}
      ${c.n?`<div class="srvnote"><span class="mute small">Note:</span> ${esc(c.n)}</div>`:''}
      <div class="srvsrc mute small"><button type="button" class="lnk" data-kj="${esc(c.w)}">Stroke order and more</button> · <button type="button" class="lnk" data-ed>Edit card</button></div></div>`}
  const ks=[...new Set([...c.w])].filter(ch=>/[\u3400-\u4dbf\u4e00-\u9fff]/.test(ch));
  return `<div class="srvbk"><div class="srvmeta" lang="en" hidden></div><div class="srvm">${esc(c.m)}</div>${c.n?`<div class="srvnote"><span class="mute small">Note:</span> ${esc(c.n)}</div>`:''}
    ${pr.kp&&ks.length?`<div class="srvkj"><span class="mute small">Kanji</span> ${sKjRows(ks)}</div><div class="srvmn" data-mn="${esc(ks.join(''))}">${sMnHtml(ks)}</div>`:''}
    <details class="srvmo"${pr.mo?' open':''} hidden><summary>More</summary><div class="srvcmp" hidden></div><div class="srvcmp srvuse" hidden></div><div class="srvseen" hidden></div></details>
    <div class="srvsrc mute small">${sMined(c)&&!x?'Mined from '+esc(c.src)+' · ':''}<button type="button" class="lnk" data-ed>Edit card</button></div></div>`}
// ▶ and the mic go beside the word when it leaves room for them inside the column, else under it. The word itself stays in the middle, so it doesn't move when
// the card turns over. On a phone the mic is at the left edge and ▶ at the right (head.html). Their place is set on the front already, so they never push the sentence.
function sBeside(el){const w=el.querySelector('.srvw'),r=el.querySelector('.srvr'),k=r&&r.querySelectorAll('.dlsay');if(!w||!r||r.querySelector('.srvrd'))return;const n=w.getBoundingClientRect().width,W=Math.min(520,r.parentElement.clientWidth),a=k[0].getBoundingClientRect();
  if(W/2-n/2<(innerWidth<=640?a.width+12:k[k.length-1].getBoundingClientRect().right-a.left+16))return;r.style.setProperty('--ww',n/parseFloat(getComputedStyle(w).fontSize)+'em');r.classList.add('sd')}
// The kanji in a word card, each with its meaning, JLPT level and strokes (KANJIDIC2; levels from Kanjium, unofficial).
// Plain buttons until the kanji data has loaded; a tap opens the kanji's page either way.
function sKjRows(ks){if(!KJD)return kjChips(ks);return ks.map(k=>{const x=KJD[k];if(!x)return kjChips([k]);const m=String(x[7]||'').split('; ').slice(0,2).join('; ');
  return `<span class="srvkjr">${kjChips([k])}<span class="srvkjt"><span>${esc(m)}</span><span class="mute">${[x[10]?'JLPT N'+x[10]:'',x[0]?x[0]+' strokes':''].filter(Boolean).join(' · ')}</span></span></span>`}).join('')}
// Your mnemonics for the kanji in a word card: the notes on those kanji's own cards (typed, or from Jiten). They stay hidden behind a
// button until you ask, and are hidden again on the next card. No notes, no button.
function sMnHtml(ks,open){const l=ks.map(k=>[k,((sFindK(k)||{}).n||'').trim()]).filter(x=>x[1]);
  return l.length?`<button type="button" class="srvmnb" data-mnb aria-expanded="${!!open}">Mnemonics</button><div class="srvmnl"${open?'':' hidden'}>${l.map(([k,n])=>`<div><b lang="ja">${esc(k)}</b><pre>${esc(n)}</pre></div>`).join('')}</div>`:''}
function sMnTog(b){const l=b.nextElementSibling,o=l.hidden;l.hidden=!o;b.setAttribute('aria-expanded',o);if(o)l.scrollIntoView({block:'nearest'})}
// A kanji card edited from the review screen: the word card behind it shows the note as it is now.
function sMnRe(){const m=sv&&sv.el.querySelector('.srvmn'),b=m&&m.querySelector('[data-mnb]');if(m)m.innerHTML=sMnHtml([...m.dataset.mn],b&&b.getAttribute('aria-expanded')==='true')}
// The answer side of a word card with no sentence of its own: the Tatoeba box under the word, the one from the front or a new one. Switched off in Settings
// while the card is up, it goes.
function sTbPut(el,c,inReview){const own=!!el.querySelector('.srvs')&&!el.querySelector('.snbox.tb')&&!(inReview&&sv.sx&&sv.sx.tb);let h=el.querySelector('.snbox');if(c.t==='k'||own)return;
  if(!sPref().tb){if(h)h.remove();if(inReview)sv.sx=null;return}
  if(!h){h=document.createElement('div');h.className='snbox';el.querySelector('.srvtop').after(h)}h.classList.add('tb');tbBox(h,c,inReview)}
function sBackWire(b,c,inReview){const el=b.parentElement,rr=el.querySelector('.srvr');if(!inReview)sBeside(el);sTbPut(el,c,inReview);const sp=el.querySelector('.srvsp');if(sp&&!sp.dataset.tb){const au=sp.dataset.au;if(au)clipGet(au);sp.onclick=e=>{e.stopPropagation();au?clPlay(au,sp.dataset.say):dSay(sp.dataset.say)}}
  const tr=el.querySelector('.sntr');sTrPut(el);if(tr)tr.onclick=e=>{e.stopPropagation();sTrGo(tr,!e.detail)};
  const ck=e=>{const mb=e.target.closest('[data-mnb]');if(mb){sMnTog(mb);return}const ad=e.target.closest('[data-anadd]');if(ad){sAnAdd(ad,(c.an||'').split('|'));return}const s=e.target.closest('[data-say]');if(s){dSay(s.dataset.say);return}const sw=e.target.closest('[data-shw]');if(sw){shWBtnSet(sw,shToggleW({w:c.w,r:c.r,m:c.m,seq:c.seq}));return}const k=e.target.closest('[data-kj]');if(k){kjOpen(k.dataset.kj);return}
    if(e.target.closest('[data-ed]'))srsEdit(c.id,inReview)};b.onclick=ck;if(rr)rr.onclick=ck;if(c.t!=='k'){sFill(b,c);const kj=b.querySelector('.srvkj');if(kj&&!KJD)kjLoad().then(()=>{if(!kj.isConnected)return;const ks=[...kj.querySelectorAll('[data-kj]')].map(x=>x.dataset.kj);kj.innerHTML='<span class="mute small">Kanji</span> '+sKjRows(ks)}).catch(()=>{})}
  const mo=b.querySelector('.srvmo');if(!mo)return;
  // More holds what you can do without while grading: Composed of, Common phrases and Seen in. Left open or closed, it stays that way on the next cards, and that syncs with the card settings.
  mo.querySelector('summary').onclick=()=>{const o=mo.open?0:1;st.srs=Object.assign({},st.srs,{mo:o});save()}}
// More shows only once there's something in it.
const sMoShow=x=>{const m=x.closest('.srvmo');if(m)m.hidden=false};
// A word card's dictionary entry: by its JMdict id, or else by the word and its reading. Kept for the session, not on the card.
const sEC=new Map();
async function sEntry(c){if(c.seq>=JNQ)return null;const k=c.seq+'|'+c.w+'|'+c.r;if(sEC.has(k))return sEC.get(k);let e=null;
  try{if(c.seq)e=(await dBySeq([c.seq])).get(c.seq)||null}catch(x){}
  if(!e)try{const es=await dGet(c.w),rd=dHira(c.r||'');e=es.find(x=>x[1].some(f=>f[0]===c.w)&&(!rd||x[2].some(r=>dHira(r[0])===rd)))||es.find(x=>x[1].some(f=>f[0]===c.w))||es.find(x=>!x[1].length&&x[2].some(r=>r[0]===c.w))||null}catch(x){}
  sEC.set(k,e);return e}
// Composed of: a word with kanji, split into the fewest dictionary words that spell it exactly (お祝い: お + 祝い), each with its
// first meaning. The parts' readings must also join up to the word's own reading (手紙, てがみ: て + かみ), so 公平 (こうへい) isn't
// shown as 公 (きみ) + 平 (ひら). One kanji with its Chinese-style reading (公, こう) is a piece of a word, not a word, unless it's a
// prefix or suffix, or a common word like 本 or 駅 beside a part that isn't such a piece. A part in plain hiragana must be a prefix or suffix too (お, ご, さん), so 見つける doesn't split into 見 + つける,
// and one that is written in hiragana (sKaf): the い of 高い isn't 医, and the に of 本当に isn't 似. A part that comes twice (甲斐甲斐しい) is listed once.
// Words that don't split this way show nothing.
const SRNK={'か':'が','き':'ぎ','く':'ぐ','け':'げ','こ':'ご','さ':'ざ','し':'じ','す':'ず','せ':'ぜ','そ':'ぞ','た':'だ','ち':'ぢじ','つ':'づず','て':'で','と':'ど','は':'ばぱ','ひ':'びぴ','ふ':'ぶぷ','へ':'べぺ','ほ':'ぼぽ'};
// How much of reading r, from place at, this part's reading x covers: x itself, or x with its first sound voiced after another part.
const sRd=(r,at,x,first)=>r.startsWith(x,at)||!first&&(SRNK[x[0]]||'').includes(r[at]||'-')&&r.startsWith(x.slice(1),at+1);
// Whether entry e can be the hiragana piece x at the end (or start) of a word. Either that prefix or suffix is normally written in hiragana (しい, さん, お), and
// isn't one of the few that are nearly always a coincidence (SKNO), or the word is also written with the piece's kanji (own: 思いだす, 思い出す).
const SKNO=/^(?![おごどげら]$).$|^(なる|なす|なう|づく|だて|っぱ|りん|たん|ちん|うん|どう)$/,sAfs=(s,end)=>(end?/(^|,)(n-)?suf(,|$)/:/(^|,)(n-)?pref(,|$)/).test(s[0]);
const sKaf=(e,x,end,own)=>e[3].some(s=>sAfs(s,end)&&(!e[1].length||s[1].split(',').includes('uk')))&&!SKNO.test(x)||!/^(み|め|あい|つ|だて)$/.test(x)&&e[1].some(k=>own.some(f=>end?f.endsWith(k[0]):f.startsWith(k[0])));
// Its meaning as a prefix or suffix (しい: -ish, not shh!; すぎる: too much, not to pass by), or -1 when its first meaning is the one that fits.
const SKM1=/^(する|もの|もん|こと|やる|やすい|とも|かける|あて|どん)$/,SKM2=/^(かき|とり|さし|あら|のべ|うぶ|にせ|ふる|さら|たち|のら|ほそ|くせ|す|たたき|とおる|つかい|つづき)$/;
// がた is "about" after a time of day (夕がた), and makes a plural after people (貴方がた).
const sKsn=(ss,e,x,end,w)=>{if(x==='がた'&&/^[夕朝明暮今]/.test(w))return ss.findIndex(s=>/^around/.test(s[2]));const i=ss.findIndex(s=>sAfs(s,end));return i>0&&(/^(どん|まる)$/.test(x)?!end:SKM2.test(x)||!SKM1.test(x)&&(!e[1].length||e[3].some(s=>sAfs(s,end)&&s[1].split(',').includes('uk'))))?i:-1};
const SKON=x=>String(x[5]||'').split(' ').filter(Boolean).map(dHira);
async function sParts(w,r,pop){r=dHira(r||'');if(!r||!sKj.test(w)||[...w].length<2||[...w].length>10)return null;const n=w.length,pick=new Map();let own=[];
  try{own=(await dGet(w)).filter(e=>e[1].some(x=>x[0]===w)&&e[2].some(x=>dHira(x[0])===r)).flatMap(e=>e[1].map(x=>x[0])).filter(x=>x!==w)}catch(e){}
  let KJ={};try{KJ=await kjLoad()||{}}catch(e){}
  // Every way to read w from a to b as one dictionary word: [entry, reading], best entry first.
  const ways=async(a,b)=>{const k=a+'|'+b;if(pick.has(k))return pick.get(k);const sub=w.slice(a,b),kana=/^[ぁ-ゖー]+$/.test(sub);let out=[];
    try{const af=e=>[...dPos(e)].some(x=>a===0&&/pref/.test(x)||b===n&&/suf/.test(x)),gr=e=>[...dPos(e)].every(x=>MNG.has(x)),
        afOn=e=>b===n&&af(e)||a===0&&e[3][0][0].split(',').every(x=>/pref/.test(x)),on=new Set([...sub].length===1&&KJ[sub]?SKON(KJ[sub]):[]);
      const sc=e=>(e[1].some(x=>x[1])||e[2].some(x=>x[1])?0:2)+(e[1].some(x=>x[0]===sub)?0:1);
      for(const e of (await dGet(sub)).filter(e=>!gr(e)&&(e[1].some(x=>x[0]===sub)||e[2].some(x=>x[0]===sub))&&(kana?af(e)&&(pop||sKaf(e,sub,b===n,own)):[...dPos(e)].some(x=>!MNAF.has(x))||af(e))).sort((x,y)=>sc(x)-sc(y)))
        for(const x of e[1].some(k=>k[0]===sub)?e[2]:[[sub]]){const h=dHira(x[0]);if(x[2]&&!x[2].includes(sub)||on.has(h)&&!afOn(e)&&!(x[1]&&e[1].some(k=>k[0]===sub&&k[1])&&![...dPos(e)].some(p=>/pref/.test(p))))continue;out.push([e,h,on.has(h)&&!af(e)])}}catch(e){}
    pick.set(k,out);return out};
  // best[a]: for each place in the reading reached with w up to a, the fewest parts that got there.
  const best=Array.from({length:n+1},()=>new Map());best[0].set(0,[]);
  for(let a=0;a<n;a++)for(const [at,ps] of best[a])for(let b=a+1;b<=n;b++){if(a===0&&b===n)continue;
    for(const [e,h,sj] of await ways(a,b)){if(!sRd(r,at,h,a===0)||sj&&ps.some(p=>p[4]))continue;const q=at+h.length,o=best[b].get(q);if(!o||o.length>ps.length+1)best[b].set(q,[...ps,[a,b,e,h,sj]])}}
  const P=best[n].get(r.length);if(!P||P.length<2||P.length>4)return null;
  // After a verb's stem, 込む, 合う and 過ぎる have a meaning of their own (飛び込む: to go into), as in the popup (sSuf). 通り過ぎる is just 通る and 過ぎる.
  const [la,,le]=P[P.length-1],pw=w.slice(P[P.length-2][0],la);let sn=-1;if(/^(込む|合う|過ぎる)$/.test(w.slice(la))&&pw!=='通り')for(const c of dDeinflect(pw))if(c.r.join()==='stem'&&(await dGet(c.w)).some(x=>dFits(x,c.t)&&x[1].some(k=>k[0]===c.w))){sn=sSuf({form:w.slice(la),e:le});break}
  // 人人 is just 人, which the Kanji row shows already.
  const U=P.filter(([a,b,e],i)=>P.findIndex(q=>q[2]===e||w.slice(q[0],q[1])===w.slice(a,b))===i);if(U.length<2&&U[0][1]-U[0][0]<2)return null;
  return U.map(([a,b,e,h])=>{const sub=w.slice(a,b),v=dView({e,form:sub}),segs=sKj.test(sub)?sAlign(sub,h):null,k=!/^[ぁ-ゖー]+$/.test(sub)||sub==='すぎる'&&pw==='通り'?-1:sKsn(v.senses,e,sub,b===n,w),g=String((e===le&&sn>0?e[3][sn]:v.senses[k<0?0:k]||e[3][0])[2]).split('; ').slice(0,2).join('; ');
    return{w:sub,g,e,h,ruby:segs?segs.map(x=>x.r&&dHira(x.r)!==x.t?`<ruby>${esc(x.t)}<rt>${esc(x.r)}</rt></ruby>`:esc(x.t)).join(''):esc(sub)}})}
// The everyday words that are nearly always written in kana but sound like several others.
const MKK={'する':'為る','なる':'成る','ない':'無い','ある':'有る','いる':'居る','くる':'来る','いく':'行く','みる':'見る','いう':'言う','できる':'出来る','やる':'遣る','もの':'物','こと':'事','うち':'内','ところ':'所','わけ':'訳'};
// Composed of, in the word popup: the words inside a compound or a phrase (手に負える: 手 + 負える). Compounds split the way Composed of splits them.
// A phrase also has particles between its words, which are left out, and words in some form (痛くない, from 痛い). The readings must still join
// up to the phrase's own reading, and there must be at least two words. A word in kana counts only in a phrase, and only when it's clear which
// word it is: another spelling of the phrase says so (気をつける, 気を付ける), or it's normally written in kana (する, なる, ない).
const MKP=new Set(['に','を','が','は','の','も','と','で','へ','や','から','まで','より','でも','にも','とも','には','では']),MKC=x=>/^(v\d|vk|vs-|adj-|n$|adv|pn|num|ctr)/.test(x);
// A kanji that begins or ends a longer word as a prefix or suffix counts in that reading, though the kanji alone is usually another word: 者 (しゃ) in
// 巡礼者, not もの. This gives the number of its meaning there, or -1. That is its first meaning, which has to be one as a prefix or suffix, or for MKS its
// first as only that (生 in 高校生: student, not life). The word beside it must be longer than one character, and the reading unchanged (隠れ家 is
// かくれが, so not 家 か: -ist). Left out where the meaning says nothing about the word (所: counter for places; MKX: 紙, newspaper).
const MKX=new Set(['紙し','大たい','公こう','行こう','束そく','子す','家や','丸がん','柱ちゅう']),MKS=new Set(['生せい','名めい','証しょう','端たん','杯はい']);
const sAfx=(p,i,ps,r)=>{const end=i>0,x=p.w+p.h;if(i&&i<ps.length-1||[...p.w].length>1||[...ps[end?i-1:1].w].length<2||MKX.has(x)||!(end?r.endsWith(p.h):r.startsWith(p.h)))return -1;
  const f=x=>end?/^(n-)?suf$/.test(x):/^(n-)?pref$/.test(x),k=MKS.has(x)?p.e[3].findIndex(s=>s[0].split(',').every(f)):p.e[3][0][0].split(',').some(f)?0:-1;return k<0||/^counter/.test(p.e[3][k][2])?-1:k};
// Kana pieces that only sound like another word (ません in 構いません isn't 増す, して in 一貫して isn't 仕手: doer) are passed over, so the
// piece is read as something else (一貫 + する) or the phrase isn't split. SCPH: phrases where that happens to a piece that's right in others (余計なお世話 has no なお: still).
const SCPX=/^(ません<ます|まして|(きます|きたり)<きる|して|でき|くり|くれ|ける|すが|まっか|もうひ|べろ|べん|やられる|らく|さら|あげて|うる|ええ|になって<になう|かして<かす|がっ(て|たり)<がる|かり<かりる|しかり<しかる|しに<しぬ|だけ<だく|たって<たる|でない<でる|とって<とう|とし<とする|にせよ<にせる|くらい<くらう|ければ<ける|しい<しいる|じさん<じす|ぶった<ぶつ|よって<よう|わかった<わかつ|いけない<いける|たし<たす|あそばせ<あそばす|かけられる<かける)$/,
  SCPH=/^(余計なお|よけいなお|見境なし|しくしく|身につまさ|良きにつけ|尾羽うち|メンチを|ハッパを|始めまし|うらやま死刑|ご免あそば|ご無理ごも)/;
async function sMade(v,e){const w=v.w,r=dHira(v.r||''),n=w.length;if(!e||!sKj.test(w)||n<2||n>16||!r||SCPH.test(w))return null;const G=(e,form)=>{const x=dView({e,form});return String((x.senses[0]||e[3][0])[2]).split('; ').slice(0,2).join('; ')},exp=dPos(e).has('exp'),
    // A reading that isn't one of the entry's usual ones (来る as きる in 出来る) is a coincidence, not that word.
    usual=async(e,h,f)=>{const c=e=>e[2].filter(x=>x[1]).map(x=>dHira(x[0])),m=c(e);if(m.length)return m.includes(h);return !(await dGet(f)).some(x=>x[0]!==e[0]&&x[1].some(k=>k[0]===f&&k[1])&&c(x).length&&![...dPos(x)].every(p=>MNAF.has(p)))},
    comp=async()=>{const ps=await sParts(w,v.r,true);if(!ps)return null;const q=ps.filter(p=>sKj.test(p.w)||/[ァ-ヺ]/.test(p.w)||/^[おご]$/.test(p.w));
      const one=p=>[...p.w].length===1&&sKj.test(p.w);if(q.length<2||q.some(p=>one(p)&&[...dPos(p.e)].every(x=>MNAF.has(x)||x==='int'))&&!exp&&n===2)return null;
      // Two kanji with Chinese-style readings (加減, 計上) are one word; the Kanji row shows what they mean.
      let KJ={};try{KJ=await kjLoad()||{}}catch(x){}const on=p=>one(p)&&KJ[p.w]&&SKON(KJ[p.w]).some(o=>o===p.h);if(q.some((p,i)=>i&&on(p)&&on(q[i-1])))return null;
      for(const p of q)if(!await usual(p.e,p.h,p.w)){const k=n>2?sAfx(p,ps.indexOf(p),ps,r):-1;if(k<0)return null;p.k=k}const vb=[...dPos(e)].some(x=>/^v\d|^vk/.test(x)),out=[];
      // In a compound verb the first piece is a verb too: 飛び in 飛び込む is 飛ぶ, not the noun.
      for(const p of q){let o={w:p.w,r:p.h,e:p.e,g:p.g,form:p.w,why:[]};if(p.k>0){o.sn=p.k;o.g=String(p.e[3][p.k][2]).split('; ').slice(0,2).join('; ')}if(vb&&p!==q[q.length-1])for(const c of dDeinflect(p.w).filter(c=>c.r.join()==='stem')){
          const x=(await dGet(c.w)).find(x=>dFits(x,c.t)&&x[1].some(k=>k[0]===c.w&&k[1])&&x[2].some(y=>dDeinflect(p.h).some(d=>d.r.join()==='stem'&&d.w===dHira(y[0]))));if(x){o={w:p.w,r:p.h,e:x,g:G(x,c.w),form:c.w,why:c.r};break}}out.push(o)}
      return uniq(out)},
    // The same word twice (闇から闇) is listed once, and one word alone isn't a split.
    uniq=l=>{const o=l.filter((p,i)=>l.findIndex(q=>q.e[0]===p.e[0]||q.w===p.w)===i);return o.length>1?o:null};
  if(!exp){const q=await comp();if(q)return q}
  const last=s=>{let k=-1;for(let i=0;i<s.length;i++)if(sKj.test(s[i]))k=i;return k+1},com=e=>e[1].some(k=>k[1])||e[2].some(x=>x[1]),uk=e=>!e[1].length||e[3].some(s=>s[1].split(',').includes('uk')),memo=new Map();
  // Which entry a kana form stands for, or null when it isn't clear.
  const pick=(es,form,a,b)=>{const by=es.filter(x=>x[1].some(k=>sKj.test(k[0])&&e[1].some(p=>p[0].includes(k[0].slice(0,last(k[0])))&&!w.includes(k[0].slice(0,last(k[0]))))));const at=x=>e[1].findIndex(p=>x[1].some(k=>sKj.test(k[0])&&p[0].includes(k[0].slice(0,last(k[0])))));if(by.length)return by.sort((x,y)=>at(x)-at(y))[0];
    const k=MKK[form];if(k)return es.find(x=>x[1].some(y=>y[0]===k)&&com(x))||null;
    const c=es.filter(com);return c.length===1&&(uk(c[0])||[...dPos(c[0])].some(x=>/^(v\d|adj-)/.test(x)))?c[0]:null};
  // Every way to read w from a to b as one word: [entry, reading here, dictionary form, its reading, forms, cost].
  const ways=async(a,b)=>{const k=a+'|'+b;if(memo.has(k))return memo.get(k);const s=w.slice(a,b),kj=sKj.test(s),out=[];memo.set(k,out);const ok=e=>[...dPos(e)].some(MKC);
    const cs=dDeinflect(s).filter(c=>c.t!==T.TERM||!c.r.length).filter(c=>c.r.length<4);
    for(const c of cs){let es=[];try{es=await dGet(c.w)}catch(x){}es=es.filter(e=>ok(e)&&(!c.r.length||dFits(e,c.t)));if(!es.length)continue;const cost=c.r.length?(c.r[c.r.length-1]==='stem'?1.4:1.25):exp&&dPos(es[0]).has('exp')?2.2:1;
      if(!kj){if(s.length<2||SCPX.test(c.r.length?s+'<'+c.w:s))continue;const e=pick(es.filter(e=>e[2].some(x=>x[0]===c.w)),c.w,a,b);if(e&&!(s==='あり'&&e[3][0][2]==='ant'))out.push([e,dHira(s),c.w,dHira(c.w),c.r,cost+.3]);continue}
      const L=last(c.w);if(!L||s.slice(0,L)!==c.w.slice(0,L))continue;
      for(const e of es){const f=e[1].find(k=>k[0]===c.w);if(!f)continue;for(const x of e[2]){if(x[2]&&!x[2].includes(c.w)||x[3])continue;const h=dHira(x[0]),t=dHira(c.w.slice(L));if(!h.endsWith(t))continue;const lone=[...c.w].length===1;if(lone&&!(f[1]&&x[1])||!await usual(e,h,c.w))continue;
        const st=h.slice(0,h.length-t.length);for(const q of e[3][0][0].split(',').includes('vk')?['く','こ','き']:[st])out.push([e,q+dHira(s.slice(L)),c.w,h,c.r,cost+(f[1]?0:.1)+(x[1]?0:.1)])}}}
    return out};
  const S=Array.from({length:n+1},()=>new Map());S[0].set('0|0',{at:0,c:0,k:0,p:0,ps:[]});
  // Kept apart by how far the reading got and whether there are two words yet.
  const put=(b,q,x)=>{const k=q+'|'+Math.min(x.k,2),o=S[b].get(k);if(!o||x.c<o.c)S[b].set(k,Object.assign(x,{at:q}))},kata=/[ァ-ヺー]/;
  for(let a=0;a<n;a++)for(const x of S[a].values()){const at=x.at;for(let b=a+1;b<=n;b++){if(!a&&b===n||b<n&&kata.test(w[b-1])&&kata.test(w[b]))continue;const s=w.slice(a,b);
      if(x.k&&MKP.has(s)&&r.startsWith(s,at))put(b,at+s.length,{c:x.c+.3,k:x.k,p:1,ps:x.ps});
      if(b===a+1&&/^[おご御]$/.test(s)&&(s!=='御'?r[at]===s:/[おご]/.test(r[at]||'')))put(b,at+1,{c:x.c+.5,k:x.k,p:x.p,ps:x.ps});
      for(const [e,h,f,fr,why,c] of await ways(a,b)){if(!sRd(r,at,h,!a))continue;put(b,at+h.length,{c:x.c+c,k:x.k+1,p:x.p,ps:[...x.ps,{w:s,r:h,e,form:f,fr,why}]})}}}
  const P=S[n].get(r.length+'|2');if(!P||P.k>5)return exp?comp():null;
  // Not a phrase: only a verb's stem or て form before another verb (食べ歩く, 見て取る).
  if(!exp&&!P.p&&(!P.ps.some(p=>p.why.length)||P.ps.some((p,i)=>!sKj.test(p.w)||p.why.length&&(i===P.ps.length-1||!/^(stem|te)$/.test(p.why.join())))))return null;
  return uniq(P.ps.map(p=>Object.assign(p,{g:G(p.e,p.form)})))}
// A verb whose entry says "to be able to" and that is another verb's "can" form: 負える, from 負う.
async function sFrom(w,r,e){if(!e||!/^to be able to/.test((e[3][0]||[])[2]||'')||!/[えけげせてねべめれ]る$/.test(w))return null;r=dHira(r||'');
  for(const c of dDeinflect(w).filter(c=>c.r.join()==='potential'))for(const x of await dGet(c.w))if(dFits(x,c.t)&&x[1].some(k=>k[0]===c.w)){const h=x[2].map(y=>dHira(y[0])).find(h=>h.slice(0,-1)===r.slice(0,-2)&&h.slice(-1)===c.w.slice(-1));if(h)return{w:c.w,r:h,e:x,form:c.w,why:[],g:String(x[3][0][2]).split('; ').slice(0,2).join('; ')}}return null}
// The popup's row for one word: what it's made of, or for a "can" form like 負える the verb it comes from. fw is the plain form to name after a part.
// After a verb's stem, a word like 込む or 方 has a meaning of its own (飛び込む: to go into; 書き方: way of), which the dictionary marks as a suffix.
// A few verbs mostly keep their plain meaning there (立ち上がる, 持ち上げる), so those stay as they are.
const MKB=new Set(['上がる','上げる','付く','付ける','掛かる','掛ける']);
const sSuf=p=>MKB.has(p.form)?-1:p.e[3].findIndex((s,i)=>s[0].split(',').some(x=>/^(aux-v|suf|n-suf)$/.test(x))&&i&&(s[0]!==p.e[3][0][0]||/^too /.test(s[2])));
async function sMadeOf(v){if(v.it.nm)return null;const e=v.it.e,m=await sMade(v,e);if(m){m.forEach((p,i)=>{const a=m[i-1],k=a&&a.form!==a.w&&a.why&&a.why[a.why.length-1]==='stem'?sSuf(p):-1;if(k>0){p.sn=k;p.g=String(p.e[3][k][2]).split('; ').slice(0,2).join('; ')}});for(const p of m){const f=p.form!==p.w?null:await sFrom(p.w,p.r,p.e);p.fw=p.form!==p.w?p.form:f?f.w:'';p.b=f||p}return m}
  const f=await sFrom(v.w,v.r,e);return f?Object.assign([f],{from:true}):null}
// A card's Composed of: its own split, and for a phrase, which that one can't split at its particles (気に病む: 気 + 病む), the popup's.
async function sCmp(c,e){const ps=await sParts(c.w,c.r);if(ps||!c.r||!dPos(e).has('exp'))return ps;
  const m=await sMadeOf({w:c.w,r:c.r,it:{e}});if(!m||m.from)return null;
  return m.map(p=>({w:p.w,g:p.g,fw:p.fw,ruby:sKj.test(p.w)?(sAlign(p.w,p.r)||[{t:p.w}]).map(x=>x.r&&dHira(x.r)!==x.t?`<ruby>${esc(x.t)}<rt>${esc(x.r)}</rt></ruby>`:esc(x.t)).join(''):esc(p.w)}))}
// The answer side's dictionary extras, filled in once the entry has loaded: the part of speech, Jiten's frequency rank (the same number
// as the dictionary box) and the meanings with their tags.
// JMdict's "See also" links for each sense (dict/xref.json, tools/xref.py), loaded once and saved in this browser like the dictionary.
let SXR=null,sxrP=null;const SXRV='x1';
function sXref(){if(SXR)return Promise.resolve(SXR);return sxrP||(sxrP=(async()=>{let d=null;try{const v=await dIdb('readonly',o=>o.get('xref'));if(v&&v.v===SXRV)d=v.d}catch(e){}
  if(!d){const r=await fetch('dict/xref.json');if(!r.ok)throw new Error('xref '+r.status);d=(await r.json()).x;dIdb('readwrite',o=>o.put({v:SXRV,d},'xref')).catch(()=>{})}
  SXR=d;return d})().catch(e=>{sxrP=null;throw e}))}
// Common phrases: up to three phrases a noun is often in, with their particles (電話: 電話をかける), from the dictionary's own phrases, most frequent
// first (dict/usedwith.json, tools/usedwith.py). Kept in this browser like the links above.
let SUW=null,suwP=null;const SUWV='u1';
function sUsed(){if(SUW)return Promise.resolve(SUW);return suwP||(suwP=(async()=>{let d=null;try{const v=await dIdb('readonly',o=>o.get('usedwith'));if(v&&v.v===SUWV)d=v.d}catch(e){}
  if(!d){const r=await fetch('dict/usedwith.json');if(!r.ok)throw new Error('usedwith '+r.status);d=(await r.json()).n;dIdb('readwrite',o=>o.put({v:SUWV,d},'usedwith')).catch(()=>{})}
  SUW=d;return d})().catch(e=>{suwP=null;throw e}))}
// One phrase as the card's word is written and read (丸で囲む on 丸, not 円で囲む), with furigana and its first meaning.
function sUseHtml(c,e){const at=(l,x)=>l.find(y=>y[0].startsWith(x)),kj=sKj.test(c.w),hr=dHira(c.r||c.w);const k=(!kj&&e[3][0][1].split(',').includes('uk')&&at(e[2],c.w)||at(e[1],c.w)||e[1][0]||e[2][0])[0];
  const r=(e[2].find(x=>dHira(x[0]).startsWith(hr)&&(!x[2]||x[2].includes(k)))||e[2][0])[0],g=String(e[3][0][2]).split('; ')[0];
  const t=sKj.test(k)?(sAlign(k,r)||[{t:k}]).map(x=>x.r&&dHira(x.r)!==x.t?`<ruby>${esc(x.t)}<rt>${esc(x.r)}</rt></ruby>`:esc(x.t)).join(''):esc(k);
  return `<span class="srvcp"><span class="tslook" lang="ja">${t}</span> <span class="srvcg">${esc(g)}</span></span>`}
// "祝い・1" is 祝い, sense 1; "祝い・いわい" names the reading too. Shown as the word with its sense number, tap to look it up.
const sXrHtml=t=>{const p=String(t).split('・'),k=/^\d+$/.test(p[p.length-1])?p.pop():'';return `<span class="srvxr"><span class="tslook" lang="ja">${esc(p[0])}</span>${k?`<sup>${esc(k)}</sup>`:''}</span>`};
async function sFill(b,c){const e=await sEntry(c);if(!e||!b.isConnected)return;try{if(!MN.jt)await jtFreq()}catch(x){}let X=null;try{X=(await sXref())[e[0]]||null}catch(x){}if(!b.isConnected)return;
  const sa=s=>{const i=e[3].indexOf(s),l=X?X.filter(x=>x[0]===i):[];return l.length?`<div class="srvsa2">See also ${l.map(x=>sXrHtml(x[1])).join(' ')}</div>`:''};
  const meta=b.querySelector('.srvmeta'),r=jtNum(e,c.w),v=dView({e,form:c.w}),pos=v.senses[0]?dPosTxt(v.senses[0][0]):'';
  if(meta&&(r||pos)){meta.innerHTML=`${pos?`<span class="srvpos">${esc(pos)}</span>`:''}${r?`<span class="srvfq" title="Jiten frequency rank (CC BY-SA 4.0)">#${r.toLocaleString()}</span>`:''}`;meta.hidden=false}
  // The meanings as a numbered list with their tags, when the card's meaning is still the dictionary's own text.
  // A meaning you wrote or edited stays as you wrote it.
  const mEl=b.querySelector('.srvm'),n=x=>String(x||'').replace(/\s+/g,' ').trim();
  if(mEl&&v.senses.length&&(!c.m||[dMeaning(v),dMeaning({senses:e[3]})].some(x=>n(x)===n(c.m)))){// The first meaning's types are at the top. A later meaning gets a line with its own only when one of them hasn't been named yet.
    const had=new Set(pos.split(', '));mEl.innerHTML=`<ol class="srvsn${v.senses.length===1?' one':''}">${v.senses.slice(0,5).map((s,i)=>{const q=dPosTxt(s[0]),l=q.split(', '),pt=l.some(y=>!had.has(y))?q:'';l.forEach(y=>had.add(y));
      const tg=s[1].split(',').map(x=>DMISC[x]).filter(Boolean);return `${pt?`<li class="srvpt"><span>${esc(pt)}</span></li>`:''}<li value="${i+1}">${esc(s[2])}${tg.map(t=>` <span class="srvtg">${esc(t)}</span>`).join('')}${sa(s)}</li>`}).join('')}</ol>`;mEl.classList.add('msl')}
  // A meaning you wrote keeps its text, with the entry's links on one line under it.
  // Only the links of the senses it says, or of the first one, so 犬 (dog) doesn't get the links of its "informer" sense.
  else if(mEl&&X){const w=x=>String(x||'').toLowerCase().replace(/\([^)]*\)/g,'').split(/[;,/]/).map(y=>y.trim().replace(/^(?:to|an?|the) /,'')).filter(Boolean),m=new Set(w(c.m)),k=e[3].map((s,i)=>i).filter(i=>w(e[3][i][2]).some(y=>m.has(y))),l=X.filter(x=>(k.length?k:[0]).includes(x[0]));
    if(l.length)mEl.insertAdjacentHTML('afterend',`<div class="srvsa2">See also ${[...new Set(l.map(x=>x[1]))].slice(0,6).map(sXrHtml).join(' ')}</div>`)}
  // Where you've met the word in Tsumiage's readers and subtitles, most first, like Jiten's list (counted by title since v323).
  const sn=b.querySelector('.srvseen');if(sn)mnLoad().then(()=>{const ts=mnTitles(MN.w.get(e[0]));if(!ts.length||!sn.isConnected)return;
    const row=x=>`<span class="srvst"><span class="mute">×${x[1]}</span> ${esc(x[0])}</span>`;
    sn.innerHTML=`<span class="mute small">Seen in</span><span class="srvsts">${ts.slice(0,3).map(row).join('')}</span>${ts.length>3?`<button type="button" class="lnk small" data-seenall>View all ${ts.length}</button>`:''}`;sn.hidden=false;sMoShow(sn);
    const all=sn.querySelector('[data-seenall]');if(all)all.onclick=ev=>{ev.stopPropagation();sn.querySelector('.srvsts').innerHTML=ts.map(row).join('');all.remove()}}).catch(()=>{});
  // The phrases themselves are looked up only once More is open, so they don't hold up the next card's voice.
  const us=b.querySelector('.srvuse'),mo=us&&us.closest('.srvmo');if(us)sUsed().then(d=>{const ids=d[e[0]];if(!ids||!us.isConnected)return;let on=0;
    const go=()=>{if(!mo.open||on)return;on=1;dBySeq(ids).then(m=>{const l=ids.map(i=>m.get(i)).filter(Boolean);if(!l.length||!us.isConnected)return;
      us.innerHTML=`<span class="mute small">Common phrases</span><span class="srvcps">${l.map(x=>sUseHtml(c,x)).join('')}</span>`;us.hidden=false}).catch(()=>{on=0})};
    sMoShow(us);mo.addEventListener('toggle',go);go()}).catch(()=>{});
  const cp=b.querySelector('.srvcmp');if(cp)sCmp(c,e).then(ps=>{if(!ps||!cp.isConnected)return;
    cp.innerHTML=`<span class="mute small">Composed of</span><span class="srvcps">${ps.map(x=>`<span class="srvcp"><span class="tslook" lang="ja">${x.ruby}</span> <span class="srvcg">${esc(x.g)}${x.fw?`, from <span lang="ja">${esc(x.fw)}</span>`:''}</span></span>`).join('')}</span>`;cp.hidden=false;sMoShow(cp)}).catch(()=>{})}

// Start a card over as new: its schedule goes, its review history stays, and it isn't buried any more.
function sFresh(c){c.q=sQ0();c.bur=c.bur&&Date.now()}
// A card's review history, newest first. Edit card opened from a review or a word shows the schedule with it; from Your cards
// (bare) that's already in the card's Details.
function sHist(c,bare){const L=['Again','Hard','Good','Easy'],rs=[...SR.revs.values()].filter(r=>r.c===c.id&&!r.undone).sort((a,b)=>b.t-a.t),q=c.q,dt=t=>new Date(t).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'});
  // Jiten reviews come in with the backup. A card brought over before they were kept says so, with how to add them.
  const im=rs.filter(r=>r.jt),nj=im.length,ap=[...new Set(im.map(r=>r.jp?'JPDB':'Jiten'))].join(' and '),jt=nj?`<p class="mute small">${nj===rs.length?'All':`${nj} of`} these ${nj===1&&rs.length===1?'is':'are'} from ${ap}.</p>`
    :(c.src==='Jiten'||c.jw)&&q.reps>rs.length?`<p class="mute small">${(q.reps-rs.length).toLocaleString()} review${q.reps-rs.length===1?' was':'s were'} done in Jiten. To see them here, bring in your Jiten backup again under Settings, Account and data, Import, Jiten. Your cards keep their schedules.</p>`:'';
  const f=!bare&&(q.st===2||q.S)?`<div class="sehf"><div><span>Next review</span><b>${q.st===0?'Not yet':dt(sBackAt(c))}</b></div><div><span>Stability</span><b>${q.S?Math.round(q.S*10)/10+' days':'Not yet'}</b></div><div><span>Difficulty</span><b>${q.D?Math.round(q.D*10)/10+' of 10':'Not yet'}</b></div><div><span>First studied</span><b>${q.first?dt(q.first):'Not here'}</b></div></div>
    <p class="mute small">Stability is about how long you'd remember it with a 90% chance. Difficulty goes up when you forget it and down when it's easy.</p>`:'';
  return `<details class="srsmore sehist"><summary>Review history${rs.length?` (${rs.length})`:''}</summary>${f}
    ${rs.length?`<table class="sehtab"><tr><th>Date</th><th>Answer</th><th>Time</th></tr>${rs.slice(0,100).map(r=>`<tr><td>${dt(r.t)}</td><td class="g${r.g}">${L[r.g-1]||''}</td><td>${r.d?r.d+'s':''}${r.jt?` <span class="mute small">${r.jp?'JPDB':'Jiten'}</span>`:''}</td></tr>`).join('')}</table>${rs.length>100?`<p class="mute small">Showing the latest 100 of ${rs.length}.</p>`:''}`:'<p class="mute small">No reviews here yet.</p>'}${jt}</details>`}

// After Edit card, the review screen keeps the sentence it was showing, or the next one if that's gone.
async function sSentAgain(c){const l=await snOf(c);if(!sv||sv.card!==c)return;const o=sv.sx,x=o&&l.find(y=>y.ids.some(i=>o.ids.some(j=>j[0]===i[0])))||snNext(c,l)||sTbTop(c),b=$('srvC').querySelector('.snbox');if(b)b.remove();sv.sx=x;
  const h=sSentBox(c,x);if(h)$('srvB').insertAdjacentHTML('beforebegin',h)}
// Edit a card.
// after: runs once it closes, whichever way, to show what it was opened from again.
// From Your cards it only edits: the sheet it came from has everything else. From a review or the word popup it leaves out what's already there.
function srsEdit(id,inReview,after){const c=SR.cards.get(id);if(!c){after&&after();return}if(dPop)dClose();const list=!inReview&&!after,rev=!inReview||sv&&sv.card&&sv.card.id===c.id;
  const sh=lsheet(`<h3>${c.t==='k'?'Edit kanji card':'Edit card'}<button class="x" data-close aria-label="Close">×</button></h3>
    <label class="srsl">${c.t==='k'?'Kanji':'Word'}<input id="seW" data-nofocus lang="ja" value="${esc(c.w)}"></label><label class="srsl">Reading<input id="seR" lang="ja" value="${esc(c.r)}"></label>
    <label class="srsl">Meaning<textarea id="seM" rows="3">${esc(c.m)}</textarea></label>${c.t!=='k'?'<div class="srsl">Sentences<div id="seSn" class="snl"></div></div>':!c.s?'':`<label class="srsl">Sentence<textarea id="seS" lang="ja" rows="2">${esc(c.s)}</textarea></label>`}
    <label class="srsl">Notes (a mnemonic, a hint)<textarea id="seN" rows="2">${esc(c.n||'')}</textarea></label>
    <p class="mute small">${c.sus===3?'Blacklisted: it stays out of your reviews and your stats.':c.sus===2?'Acquired: it stays out of your reviews.':c.sus?"Suspended: it's paused until you unsuspend it.":c.q.st===0?'New, not studied yet.':`Reviewed ${c.q.reps} time${c.q.reps===1?'':'s'}, forgotten ${c.q.lap}. ${c.q.st===2?'Next review '+new Date(sBackAt(c)).toLocaleDateString()+'.':'In learning.'}`}${sMined(c)?' Mined from '+esc(c.src)+'.':''}${' Deck: '+esc(sDeckName(sDeckOfC(c)))+'.'}${sLeech(c)?' This card is a leech.':''}</p>
    ${sHist(c,list)}
    <div class="srsrow"><button type="button" class="prim" id="seOk">Save</button>${list?'':`${!inReview&&c.sus>1?'':`<button type="button" id="seSus">${c.sus===3?'Take off blacklist':c.sus===2?'Unacquire':c.sus?'Unsuspend':'Suspend'}</button>`}${c.sus||rev?'':'<button type="button" id="seKn" title="You understand it without studying it, so it leaves your reviews.">Acquire</button>'}${c.sus||rev||c.t==='k'?'':'<button type="button" id="seBl" title="You never want to study this word. It leaves your reviews and your stats.">Blacklist</button>'}<button type="button" id="seRe">Start over</button><button type="button" class="danger" id="seDel">Delete</button>`}</div>`,null,after);
  const E=s=>sh.el.querySelector(s),sn=E('#seSn')&&snEdit(E('#seSn'),c),done=async()=>{await srsSave(c);sh.close();if(inReview&&sv&&sv.card&&sv.card.id===c.id){if(c.x||c.sus)sNext();else{await sSentAgain(c);sv.show=false;sShow(1)}}else if(c.t==='k')sMnRe()};
  E('#seOk').onclick=async()=>{E('#seOk').disabled=true;c.w=E('#seW').value.trim()||c.w;c.r=E('#seR').value.trim();c.m=E('#seM').value.trim();if(E('#seS'))c.s=E('#seS').value.trim();c.n=E('#seN').value.trim();if(sn)await sn.save();done()};
  if(list)return;const su=E('#seSus');if(su)su.onclick=()=>{if(c.sus===2)sUnacq(c);else c.sus=c.sus?0:1;done()};
  const kn=E('#seKn');if(kn)kn.onclick=()=>{c.sus=2;done()};const bl=E('#seBl');if(bl)bl.onclick=()=>{c.sus=3;done()};
  E('#seRe').onclick=()=>{if(confirm('Start this card over as new? Its review history stays.')){sFresh(c);done()}};
  E('#seDel').onclick=()=>{if(confirm(`Delete the card for ${c.w}?`)){c.x=1;done()}}}

// Jiten import: words and kanji from a Jiten Complete Backup, keeping each card's schedule (state, stability, difficulty,
// due date, last review). Jiten's backup names words by JMdict id and form number; the word itself is written too when the backup
// was made with "Include word readings" ticked, and otherwise is found from the id. Meanings come from Tsumiage's own dictionary.
// Mastered words come in as Acquired (sus 2: never reviewed); Blacklisted words come in blacklisted (sus 3: never reviewed or colored).
const sJt=v=>v?(+v<1e12?+v*1000:+v):0;
function sJq(x){const logs=Array.isArray(x.l)?x.l:[],st=+x.s,first=logs.reduce((m,l)=>Math.min(m,sJt(l.dt)||m),Infinity),q=sQ0();
  if(st===0&&!logs.length)return q;
  q.st=st===1?1:st===3?3:st===0?0:2;q.step=+x.sp||0;q.due=sJt(x.du)||Date.now();q.last=sJt(x.lr)||(logs.length?Math.max(...logs.map(l=>sJt(l.dt))):0);
  q.reps=logs.length||(q.st?1:0);q.lap=logs.filter(l=>+l.r===1&&+l.s===2).length;q.first=isFinite(first)?first:q.last;
  if(+x.st>0){q.S=+x.st;q.D=fClamp(+x.d||5);if(+x.sf>0){q.Sf=+x.sf;q.v=FSRS_V}}
  else if(q.st){q.S=Math.max(1,q.last?(q.due-q.last)/SDAY:30);q.D=5}
  if(st===0){q.st=0;q.due=0}if(q.st===2)q.ivl=Math.max(1,Math.round((sMid(q.due)-sMid(q.last||Date.now()))/SDAY));return q}
async function srsJiten(j,say){await SR.ready;const cards=Array.isArray(j.cards)?j.cards:null,kc=Array.isArray(j.kanjiCards)?j.kanjiCards:[];if(!cards&&!kc.length)throw new Error('not a backup');
  const now=Date.now(),put=[],dated=[],res={add:0,upd:0,same:0,noText:0,byId:0,black:0,kan:0,sent:0,notes:0},byId=new Map();
  // Backups made without "Include word readings" carry only Jiten's word ids, which are JMdict ids: find the words in the dictionary.
  let ids=new Map();const bare=(cards||[]).filter(x=>x&&!(typeof x.t==='string'&&x.t.trim())&&+x.w>0);
  if(bare.length){if(say)say(`Looking up ${bare.length.toLocaleString()} words in the dictionary…`);try{ids=await dBySeq(bare.map(x=>+x.w))}catch(e){}}
  // A card already here keeps its schedule (and anything changed here, like Acquired or Suspended) unless Jiten has a newer review,
  // so bringing in the same backup again only adds the review history.
  const take=(c,x)=>{const q=sJq(x),st=+x.s,sus=st===4?3:st===5?2:st===6?1:0;
    if(c.id&&SR.cards.has(c.id)&&(q.last||0)<=(c.q.last||0)){
      // Same last review, so nothing was studied here since: put back Jiten's schedule if it was changed here (a target recall
      // change before v221 recomputed Jiten's dates), and keep what was set here, like Acquired or Suspended.
      if(q.last&&q.last===c.q.last&&q.st===c.q.st&&(q.due!==c.q.due||q.S!==c.q.S)){c.q=Object.assign({},c.q,{due:q.due,ivl:q.ivl,S:q.S,D:q.D,Sf:q.Sf,v:q.v});delete c.q.o;dated.push(c);c.u=now;res.back=(res.back||0)+1;return true}
      res.same++;return false}c.q=q;dated.push(c);c.sus=sus;c.u=now;return true};
  // Each review done in Jiten goes into the card's history, marked jt, and syncs on the Reviews tab like any other review. Ids come from the card,
  // the time and the answer, so the same backup brought in twice adds nothing twice.
  // Jiten can hold reviews it took over from JPDB. Ones that also came in here from JPDB's own file are left out.
  const jpd=sRevAt(r=>r.jp);
  const revs=[],rid=new Set(),logs=(c,x)=>{for(const l of (Array.isArray(x.l)?x.l:[])){const t=sJt(l.dt),g=+l.r;if(!t||!(g>=1&&g<=4)||jpd.has(c.id+Math.round(t/1000)))continue;
    let id='j'+c.id+'.'+t+'.'+g;while(rid.has(id))id+='+';rid.add(id);const st=l.s==null?-1:+l.s;
    revs.push({id,c:c.id,w:c.w,t,g,st:st>=0&&st<=3?st:-1,d:Math.min(120,Math.round((+l.d||0)/1000)),jt:1,sent:0})}};
  for(const x of cards||[]){if(!x)continue;if(+x.s===4)res.black++;let w=typeof x.t==='string'?x.t.trim():'',r=typeof x.k==='string'?x.k.trim():'';
    if(!w){const e=ids.get(+x.w),f=e&&dJitenForm(e,+x.r||0);if(!f){res.noText++;continue}w=f.w;r=f.r;res.byId++}let c=sFindIn(w,r);
    if(c){if(take(c,x)){put.push(c);res.upd++}}
    else{c={id:sId('c'),t:'',w,r,m:'',s:'',f:'',src:'Jiten',n:'',seq:+x.w||0,a:sJt(x.ca)||now,u:now,q:sQ0(),sus:0,x:0,jw:+x.w||0};take(c,x);SR.cards.set(c.id,c);put.push(c);res.add++}
    logs(c,x);
    if(x.w)byId.set(x.w+':'+(+x.r||0),c),byId.has(String(x.w))||byId.set(String(x.w),c)}
  try{if(kc.length)await kjLoad()}catch(e){}
  for(const x of kc){if(!x||typeof x.c!=='string'||!x.c||+x.s===4)continue;const k=x.c;let c=sFindK(k);
    if(c){if(take(c,x)){put.push(c);res.kan++}logs(c,x);continue}
    const d=(KJD&&KJD[k])||null,an=d&&d[9]||'';
    c={id:sId('k'),t:'k',w:k,r:d?kjRead(k):'',m:d?d[7]||'':'',s:'',f:'',src:'Jiten',n:'',seq:0,p:d?kjParts(k).join(''):'',an:an?an.join('|'):'',a:sJt(x.ca)||now,u:now,q:sQ0(),sus:0,x:0};
    take(c,x);SR.cards.set(c.id,c);put.push(c);res.kan++;logs(c,x)}
  // The user's own sentences (the word is marked with **) and notes, for the words that came in.
  const seen=new Set();
  for(const x of (Array.isArray(j.customSentences)?j.customSentences:[]).slice().sort((a,b)=>(+a.o||0)-(+b.o||0))){if(!x||typeof x.s!=='string')continue;
    const c=byId.get(x.w+':'+(+x.r||0))||byId.get(String(x.w));if(!c||seen.has(c.id)||c.s)continue;seen.add(c.id);
    const m=x.s.match(/\*\*(.+?)\*\*/);c.s=x.s.replace(/\*\*/g,'').trim();c.f=m?m[1]:'';if(x.src&&!c.src.includes(x.src))c.src=String(x.src);c.u=now;if(!put.includes(c))put.push(c);res.sent++}
  for(const x of (Array.isArray(j.customMeanings)?j.customMeanings:[])){if(!x||typeof x.m!=='string')continue;const c=byId.get(String(x.w));if(!c||c.n)continue;c.n=x.m.trim();c.u=now;if(!put.includes(c))put.push(c);res.notes++}
  for(const x of (Array.isArray(j.kanjiNotes)?j.kanjiNotes:[])){if(!x||!x.c)continue;const c=sFindK(x.c);if(!c||c.n)continue;c.n=[x.k,x.m].filter(Boolean).join(' · ');if(!c.n)continue;c.u=now;if(!put.includes(c))put.push(c);res.notes++}
  // Jiten's backup doesn't say what target recall it used, but its due dates do: the recall each review card is scheduled for,
  // in Tsumiage's own memory model, sits close to that target. The middle value becomes Tsumiage's setting, so the due dates
  // that came in and the ones Tsumiage sets from now on aim for the same thing. Too few review cards: keep the setting as it is.
  {const rs=[];for(const x of cards||[]){if(!x||+x.s!==2||!(+x.st>0))continue;const q=sJq(x);const t=(q.due-q.last)/SDAY;if(q.st===2&&t>=1)rs.push(fR(t,fM(q)))}
    if(rs.length>=30){rs.sort((a,b)=>a-b);const v=Math.max(70,Math.min(97,Math.round(rs[rs.length>>1]*100)));res.ret=v;st.srs=Object.assign({},st.srs,{ret:v/100});save()}else res.ret=0}
  dated.forEach(c=>{delete c.q.r});sRateFill(dated);
  await sPutCards(put);
  const nr=revs.filter(r=>!SR.revs.has(r.id));res.logs=nr.length;res.logsAll=revs.length;
  if(revs.length){if(say)say(`Adding ${revs.length.toLocaleString()} Jiten reviews to your card histories…`);revs.forEach(r=>{const o=SR.revs.get(r.id);if(o)r.sent=o.sent;SR.revs.set(r.id,r)});
    for(let i=0;i<revs.length;i+=5000)await sPutRevs(revs.slice(i,i+5000))}
  srsChanged();
  const need=put.filter(c=>c.t!=='k'&&!c.m);if(need.length)srsMeanings(need,say).catch(()=>{});
  return res}
// The reviews already here, by card and second, to tell when the same review comes in from two apps.
function sRevAt(f){const s=new Set();for(const r of SR.revs.values())if(!r.undone&&f(r))s.add(r.c+Math.round(r.t/1000));return s}
// JPDB import: words and kanji from JPDB's review export (reviews.json). The file has each card's reviews and no schedule, so the reviews are
// played back through FSRS to work out where each card stands now. The same steps as Jiten's own JPDB import, so dates won't match JPDB's exactly.
// JPDB's word ids are JMdict ids, like Jiten's. Its grades: nothing, something (or fail) = Again; hard = Hard; okay (or pass) = Good;
// easy, and known (marked as known the first time it came up) = Easy. Never forget brings a word in as Acquired.
const JPG={nothing:1,something:1,fail:1,forgot:1,unknown:1,again:1,hard:2,okay:3,ok:3,good:3,pass:3,easy:4,known:4,'never-forget':5};
function sJpq(rv){const q=sQ0();let m=null;for(const r of rv){const g=Math.min(4,r.g);if(q.st===2&&g===1)q.lap++;m=fStep(m?Object.assign({},q,m):q,q.last&&m?(r.t-q.last)/SDAY:0,g);
    Object.assign(q,m);q.v=FSRS_V;if(!q.first)q.first=r.t;q.last=r.t;q.reps++;q.st=g===1?(q.st>=2?3:1):2}
  if(q.st===2){q.ivl=fIvl(q);q.due=sDayDue(q.last,q.ivl);q.r=sPref().ret}else if(q.st)q.due=q.last+SRS_RL[0]*SMIN;return q}
// What's in the file: one entry per word and kanji, with its reviews oldest first. The Japanese to English cards count first;
// a word or kanji studied only the other way round comes in from there.
function sJpRead(j){const out=[],seen=new Set(),arr=k=>Array.isArray(j[k])?j[k]:[],one=(x,k)=>{if(!x)return;const w=String((k?x.character||x.kanji||x.spelling:x.spelling)||'').trim(),r=k?'':String(x.reading||'').trim();if(!w)return;
    const rv=(Array.isArray(x.reviews)?x.reviews:[]).map(l=>({t:sJt(l&&l.timestamp),g:JPG[String(l&&l.grade||'').toLowerCase()]||0})).filter(l=>l.t&&l.g).sort((a,b)=>a.t-b.t),id=k?'k'+w:sRk(w,r);
    if(!rv.length||seen.has(id))return;seen.add(id);out.push({k,w,r,vid:+x.vid||0,rv})};
  arr('cards_vocabulary_jp_en').forEach(x=>one(x,0));arr('cards_vocabulary_en_jp').forEach(x=>one(x,0));arr('cards_kanji_char_keyword').forEach(x=>one(x,1));arr('cards_kanji_keyword_char').forEach(x=>one(x,1));return out}
async function srsJpdb(j,say){await SR.ready;const list=sJpRead(j),now=Date.now(),put=[],revs=[],res={add:0,upd:0,same:0,kan:0,acq:0,logs:0};if(!list.length)return res;
  if(list.some(x=>x.k))try{await kjLoad()}catch(e){}
  const by=new Map(),no=new Map(),any=new Map(),at=sRevAt(()=>true),key=x=>x.k?'k'+x.w:sRk(x.w,x.r);
  for(const c of sLive()){const k=c.t==='k'?'k'+c.w:sRk(c.w,c.r);if(!by.has(k))by.set(k,c);if(c.t!=='k'){if(!c.r)no.set(c.w,c);if(!any.has(c.w))any.set(c.w,c)}}
  let n=0;for(const x of list){if(!(++n%400)){if(say)say(`Working out your schedule: ${n.toLocaleString()} of ${list.length.toLocaleString()} cards.`);await new Promise(r=>setTimeout(r,0))}
    let c=by.get(key(x))||(x.k?null:x.r?no.get(x.w):any.get(x.w))||null;const old=!!c,d=x.k&&KJD&&KJD[x.w]||null;
    if(!c){const an=d&&d[9]||'';c={id:sId(x.k?'k':'c'),t:x.k?'k':'',w:x.w,r:x.k?(d?kjRead(x.w):''):x.r,m:d?d[7]||'':'',s:'',f:'',src:'JPDB',n:'',seq:x.vid,a:x.rv[0].t,u:now,q:sQ0(),sus:0,x:0};if(x.k){c.p=d?kjParts(x.w).join(''):'';c.an=an?an.join('|'):''}
      SR.cards.set(c.id,c);by.set(key(x),c)}
    // A card already here keeps its schedule unless JPDB has the newer review.
    const last=x.rv[x.rv.length-1];if(old&&last.t<=(c.q.last||0))res.same++;
    else{c.q=sJpq(x.rv);if(last.g===5){c.sus=2;res.acq++}c.u=now;put.push(c);x.k?res.kan++:old?res.upd++:res.add++}
    // Reviews go into the card's history and sync like any other. The id comes from the card, the time and the answer, so the same file twice adds nothing twice.
    let st=0;for(const l of x.rv){const g=Math.min(4,l.g),id='p'+c.id+'.'+l.t+'.'+g;if(!at.has(c.id+Math.round(l.t/1000))){at.add(c.id+Math.round(l.t/1000));revs.push({id,c:c.id,w:c.w,t:l.t,g,st,d:0,jt:1,jp:1,sent:0})}st=g===1?(st>=2?3:1):2}}
  await sPutCards(put);res.logs=revs.length;revs.forEach(r=>SR.revs.set(r.id,r));if(revs.length&&say)say(`Adding ${revs.length.toLocaleString()} reviews to your card histories…`);
  for(let i=0;i<revs.length;i+=5000)await sPutRevs(revs.slice(i,i+5000));srsChanged();
  const need=put.filter(c=>c.t!=='k'&&!c.m);if(need.length)srsMeanings(need,say).catch(()=>{});return res}
// WaniKani: a one-time move for a student who's done with it. Every kanji and word they've started comes in at its WaniKani stage, due when it was due there.
// Apprentice (stages 1 to 4) is learning, Guru to Enlightened are reviews, Burned is Acquired. Radicals and lessons not done yet stay out.
// list: {k: kanji, w, rs: its readings (the main one first), n: stage, due, iv: the stage's wait in ms, first: lesson done, burn}. Times in ms.
// WaniKani doesn't give out past reviews, so the last one is worked out: the due date less the stage's wait. That wait is the card's stability.
const sWkQ=x=>{const q=sQ0(),d=x.n===9?x.burn||x.first:x.due||Date.now();q.st=x.n<5?1:2;q.step=q.st===1?SLS.length-1:0;q.last=x.n===9?d:d-x.iv;q.due=x.n===9?d+x.iv:d;
  q.S=x.iv/SDAY;q.D=5;q.reps=x.n;q.first=Math.min(x.first||q.last,q.last);if(q.st===2)q.ivl=Math.max(1,Math.round((sMid(q.due)-sMid(q.last))/SDAY));return q};
async function srsWk(list){await SR.ready;await kjLoad();await gkLoad();while(gkBusy)await gkBusy;let done;gkBusy=new Promise(r=>{done=r});
  try{const now=Date.now(),s=Object.assign({},st.srs),moved=s.wkm,put=new Set(),km=sKMap(),by=new Map(),first=gkHas('first'),L=GKW.filter(x=>x.d==='first'),kana=(c,rs)=>!c.r||!rs.length||rs.includes(dHira(c.r));
    for(const c of sLive())if(c.t!=='k'){const l=by.get(c.w);l?l.push(c):by.set(c.w,[c])}
    const miss=new Map();for(const r of SR.revs.values())if(r.g===1&&!r.undone&&r.t>(miss.get(r.c)||0))miss.set(r.c,r.t);
    // A card already studied here keeps its schedule if it's suspended or acquired, was missed here since, or isn't due sooner than on WaniKani. After the
    // move, whichever was reviewed last holds, so doing it twice changes nothing.
    const keep=(c,x,q)=>c.sus||(c.q.st||c.q.reps)&&(c.q.last===q.last||(moved?c.q.last>q.last:(miss.get(c.id)||0)>q.last||x.n<9&&c.q.st===2&&c.q.due>=q.due)),
      take=(c,x)=>{const q=sWkQ(x),o=c.q;if(!c.x&&keep(c,x,q))return;if(!c.x&&o.first){q.first=Math.min(q.first,o.first);q.reps=Math.max(q.reps,o.reps||0);q.lap=o.lap||0}
        if(q.st===2)q.r=sPref().ret;c.q=q;c.sus=x.n===9?2:0;c.x=0;c.bur=c.bur&&now;c.u=now;SR.cards.set(c.id,c);put.add(c)},
      kanji=(k,id,a)=>{const j=KJD[k],an=j[9]||'';return{id,t:'k',w:k,r:kjRead(k),m:j[7]||'',s:'',f:'',src:first?'':'WaniKani',n:'',seq:0,p:kjParts(k).join(''),an:an?an.join('|'):'',a,u:now,q:sQ0(),sus:0,x:0,wl:first?'first':'wk'}},
      had=(id,f)=>SR.cards.get(id)||f(id),started=new Set(list.filter(x=>x.k).map(x=>x.w)),has=gkMatch();
    for(const x of list){if(x.k){if(!kjIs(x.w))continue;const c=km.get(x.w)||had((first?'kg-f-':'kw-')+x.w,id=>kanji(x.w,id,x.first||now));km.set(x.w,c);take(c,x);continue}
      const rs=x.rs.map(dHira),l=(by.get(x.w)||[]).filter(c=>kana(c,rs)),g=L.find(y=>y.w===x.w&&kana(y,rs));
      let c=l.find(c=>dHira(c.r||'')===rs[0])||l[0]||g&&has(g);
      if(!c)c=g&&first?had(g.id,id=>({id,t:'',w:g.w,r:g.r,m:g.m,s:'',f:'',src:'First kanji L'+g.l,n:g.n,seq:g.q,a:x.first||now,u:now,q:sQ0(),sus:0,x:0,wl:'first'}))
        :had('cw-'+fpHash(x.w+'|'+(rs[0]||'')),id=>({id,t:'',w:x.w,r:x.rs[0]||'',m:g?g.m:'',s:'',f:'',src:'WaniKani',n:'',seq:g?g.q:0,a:x.first||now,u:now,q:sQ0(),sus:0,x:0,wl:'wk'}));
      take(c,x)}
    // The parts Tsumiage teaches before a kanji (弓 before 引): once the kanji itself is started they're no use as new cards, so they come in Acquired.
    // A part that's a word still to come in First kanji stays new.
    const later=new Set(first?L.flatMap(x=>[...x.w]):[]);
    for(const k of started)if(kjIs(k))for(const p of kjOrder(k)){if(started.has(p)||later.has(p))continue;let c=km.get(p);if(c&&(c.sus||c.q.st||c.q.reps||sAgain(c)))continue;
      if(!c)c=had((first?'kg-f-':'kw-')+p,id=>kanji(p,id,now));c.sus=2;c.x=0;c.u=now;SR.cards.set(c.id,c);km.set(p,c);put.add(c)}
    await sPutCards([...put]);
    // What's left of the deck goes on from here, so its tick goes on. Someone who's done with WaniKani can read kana.
    if(first)s.dkx=(s.dkx||[]).filter(k=>k!=='first'&&!(s.gw&&k==='genki1'));delete s.gw;s.wkm=now;st.srs=s;save();
    const need=[...put].filter(c=>c.t!=='k'&&!c.m);if(need.length)srsMeanings(need).catch(()=>{});return put.size}
  finally{gkBusy=null;done();srsChanged();gkSoon()}}
// Fills in meanings from the dictionary, a few words at a time, saving as it goes.
// Words the dictionary has no entry for are listed on this device (per dictionary version), so opening the app
// doesn't look them up again every time.
const SMF=STORE+'-mfill';
function sMissGet(){try{const o=JSON.parse(localStorage.getItem(SMF)||'null');if(o&&o.v===DVER)return new Set(o.ids)}catch(e){}return new Set()}
function sMissAdd(ids){if(!ids.length)return;const s=sMissGet();ids.forEach(i=>s.add(i));try{localStorage.setItem(SMF,JSON.stringify({v:DVER,ids:[...s]}))}catch(e){}}
async function srsMeanings(list,say){let done=0,batch=[];const miss=[];const one=async c=>{try{const es=await dGet(c.w),rk=dHira(c.r||'');
    const vs=es.map(e=>dView({e,form:c.w})),v=vs.find(v=>c.seq&&v.seq===c.seq)||vs.find(v=>!rk||v.reads.some(x=>dHira(x)===rk))||vs[0];
    if(v&&!c.m){c.m=dMeaning(v);c.seq=c.seq||v.seq;if(!c.r)c.r=v.r;c.u=Date.now();batch.push(c)}else if(!v)miss.push(c.id)}catch(e){}done++};
  for(let i=0;i<list.length;i+=8){await Promise.all(list.slice(i,i+8).map(one));
    if(batch.length>=100||i+8>=list.length){const b=batch;batch=[];await sPutCards(b);if(say)say(`Adding meanings: ${done.toLocaleString()} of ${list.length.toLocaleString()} words.`)}}
  sMissAdd(miss);if(say)say(`Meanings added for ${done.toLocaleString()} words.`);if(batch.length||list.length>miss.length)srsChanged()}
// Brings kanji cards in line with the current kanji data: anchor words only where a common word exists, and no card of its own
// for a part that isn't jōyō, unless it was studied already, came from Jiten, or is a kanji in one of your words.
// The edit time moves by one, not to now (as in sReschGo): a card graded on another device since this one last synced keeps that grade.
async function srsKanjiFix(){const ks=sLive().filter(c=>c.t==='k');if(!ks.length)return true;try{await kjLoad()}catch(e){return false}
  const inWords=new Set(sLive().filter(c=>c.t!=='k').flatMap(c=>[...c.w])),put=[];
  for(const c of ks){const x=KJD[c.w];if(!x)continue;const an=x[9]?x[9].join('|'):'';let ch=false;
    if(!sImpd(c)&&c.q.st===0&&!c.q.reps&&!kjTeach(c.w)&&!inWords.has(c.w)){c.x=1;ch=true}
    else{if(c.an!==an){c.an=an;ch=true}const p=kjParts(c.w).join('');if(c.p!==p){c.p=p;ch=true}}
    if(ch){c.u=(+c.u||0)+1;put.push(c)}}
  if(put.length){await sPutCards(put);ls.del(OKC);srsChanged()}return true}
let sJfill=0;
// Clean-up jobs wait until the first screen is up and the phone is idle. The kanji clean-up runs once per kanji data version.
const sIdle=f=>setTimeout(()=>'requestIdleCallback' in window?requestIdleCallback(f,{timeout:10000}):f(),3000);
function srsJitenWire(){if(!sJfill){sJfill=1;SR.ready.then(()=>sIdle(()=>{const KF=STORE+'-kfix';if(localStorage.getItem(KF)!==String(KJV))srsKanjiFix().then(ok=>{if(ok)try{localStorage.setItem(KF,String(KJV))}catch(e){}}).catch(()=>{});
  const miss=sMissGet(),need=sLive().filter(c=>c.t!=='k'&&!c.m&&sImpd(c)&&!miss.has(c.id));if(need.length)srsMeanings(need).catch(()=>{})}))}}

// Words page.
// Deck rows: name (a tap opens the deck, dkvOpen in cards.js), counts, new cards on or off, move up or down, and for word lists, remove the unstarted cards.
// Lessons inside a book deck: each with a bar and a percentage, folded at the top of the opened deck. No decks of their own, so nothing more to set.
// A word counts once it has been started, or is known already (acquired). It's out of the lesson's whole word list, and a card from any deck
// counts for it, because a word the student has elsewhere gets no second card. Blacklisted and deleted words are left out; kanji cards aren't counted.
const LPS=/^(?:Genki|First kanji|Quartet I{1,2}) L(\d+)$/,lpL=c=>{const m=c.t==='k'||sImpd(c)?null:LPS.exec(c.src||'');return m?+m[1]:0},lpOn=c=>c.sus===2||c.q.st!==0||c.q.reps>0,lpOpen=new Set(),
  lpBook=k=>gkHas(k)||k==='genki'; // decks whose words are in dict/starter.json
// Only book decks: a lesson word moved to the name deck, or in a file of the student's own, doesn't give that deck lessons.
function lpDecks(){const s=new Set(Object.keys(GKS).filter(gkHas));for(const c of sLive())if(lpL(c)){const k=sDeckOf(c);if(k!==SME&&k!=='mined'&&k!=='jiten'&&k!=='jpdb'&&!k.startsWith('f:'))s.add(k)}return s}
// [lesson, words started, words] for each lesson of a deck. A starter deck goes by its word list. In a list added by hand, a lesson is the words
// that were added, with the ones that already had a card in another deck.
function lpRows(k){const m=new Map(),put=(l,on)=>{const v=m.get(l)||[0,0];v[1]++;if(on)v[0]++;m.set(l,v)},g=GKW&&lpBook(k)?gkMatch():null;
  if(gkHas(k)){if(g)for(const x of GKW){if(x.d!==k)continue;const c=g(x);if(c?c.sus===3&&!g(x,null,c=>c.sus!==3):gkGot(x.id))continue;put(x.l,!!g(x,null,lpOn))}}
  else{for(const c of sLive()){const l=sDeckOf(c)===k&&lpL(c);if(l&&c.sus!==3)put(l,lpOn(c))}
    if(g)for(const x of GKW){if(x.d==='first'||!m.has(x.l))continue;const c=g(x,null,c=>c.sus!==3);if(c&&!g(x,null,c=>sDeckOf(c)===k))put(x.l,!!g(x,null,lpOn))}}
  return[...m].sort((a,b)=>a[0]-b[0]).map(([l,v])=>[l,...v])}
// A lesson's vocabulary is done when its bar above gets to 100%: every word started, or known already. The jingle for it plays once the reviews end or are
// closed, never between two cards. lpSnap notes the lessons already done as reviews start, so a lesson counts once, on the day its last word was started.
function lpFull(){const s=new Set();for(const k of lpDecks())for(const [l,a,n] of lpRows(k))if(a===n)s.add(k+' '+l);return s}
function lpSnap(){const me=sv,go=()=>{if(sv===me&&!me.n&&!me.kn)me.les=lpFull()};if(GKW||![...lpDecks()].some(lpBook))go();else gkLoad().then(go).catch(()=>{})}
function lpDone(wait){if(!sv||!sv.les||!sv.n&&!sv.kn)return;let any=false;for(const x of lpFull())if(!sv.les.has(x)){sv.les.add(x);any=true}if(any)jingle('lesson',wait)}
// Rounded down, so 100% means every word; one started word is at least 1%.
const lpPct=(a,n)=>a?Math.max(1,Math.floor(a/n*100)):0;
function lpHtml(k){if(!GKW&&!gkErr&&lpBook(k)){gkLoad().catch(()=>{}).then(sDkDraw);return'<p class="mute small">Loading…</p>'}
  const r=lpRows(k);if(!r.length)return`<p class="mute small">${gkErr?"Couldn't load the words. Check your connection.":'No words here yet.'}</p>`;
  return`<p class="mute small">Words you've started or already know</p><ul class="lpl">${r.map(([l,a,n])=>{const p=lpPct(a,n),t=`${a} of ${n} word${n===1?'':'s'}`;
    return`<li title="${t}"><span>${k==='first'?'Level':'Lesson'} ${l}</span><span class="trk" role="img" aria-label="${t}"><i class="fill" style="width:${p}%"></i></span><b>${p}%</b></li>`}).join('')}</ul>`}
const sDkCounts=d=>{const f=v=>v.toLocaleString(),g=gkHas(d.k)&&GKW?gkMore(d.k):{w:0,k:0},n=(d.n||0)+g.w;
  return gkHas(d.k)&&!GKW?gkErr?"Couldn't load the words. Check your connection.":'Loading…':`${f(n)} word${n===1?'':'s'} · ${f((d.kj||0)+g.k)} kanji · ${f((d.nw||0)+g.w)} new · ${f((d.due||0)+(d.lrn||0))} due`};
function sDkDraw(){const el=$('wlLists');if(!el)return;if(!GKW&&!gkErr&&Object.keys(GKS).some(gkHas))gkLoad().catch(()=>{}).then(sDkDraw);
  const ds=sDecks(),kn=gkCan();
  // Every row is laid out the same: name (it opens the deck) with a ⋯ for its other actions, one line of counts (always the same four), then the
  // new-cards tick with the order arrows. An arrow that can't move is hidden, not greyed, so it doesn't read as a button.
  el.innerHTML=ds.length?ds.map((d,i)=>{const nm=esc(sDeckName(d.k)),k=esc(d.k),g=gkHas(d.k)&&GKW?gkMore(d.k):{w:0,k:0},n=(d.n||0)+g.w,nw=(d.nw||0)+g.w,rm=(d.k==='genki'||d.k==='quartet'||d.k.startsWith('f:')||GKS[d.k])&&nw;
    return `<div class="dkrow${d.off?' off':''}"><div class="dkt"><button type="button" class="dkn" data-dks="${k}">${nm}</button><button type="button" class="dkmore" data-dkx="${k}" aria-label="More for ${nm}" aria-expanded="false">⋯</button></div>
      <div class="dkst mute small">${sDkCounts(d)}</div>
      <div class="dkctl"><label class="chkrow"><input type="checkbox" data-dko="${k}"${d.off?'':' checked'}><span>Study new cards</span></label>
        <span class="dkmvs"><button type="button" class="dkmv" data-dkm="-1" data-dk="${k}" aria-label="Move ${nm} up"${i?'':' disabled'}>↑</button><button type="button" class="dkmv" data-dkm="1" data-dk="${k}" aria-label="Move ${nm} down"${i<ds.length-1?'':' disabled'}>↓</button></span></div>
      <div class="dkacts" hidden>${kn.has(d.k)?`<button type="button" data-gkk="${k}">I know this deck</button>`:''}<button type="button" data-dkr="${k}">Rename</button>${rm?`<button type="button" data-wlrm="${k}">Remove ${nw===n?'list':'unstarted'}</button>`:''}</div></div>`}).join('')
    :'<p class="mute small">No decks yet. Your decks show up here as you add cards: each word list is a deck, and so are words you mine, words from Jiten and words you add yourself.</p>';
  if(YC.dk&&!ds.some(d=>d.k===YC.dk))YC.dk='';dkvDraw()}
async function srsMeName(){try{if(!tokenOk()||(sPref().dkn||{})[SME])return;
  const r=await api('https://www.googleapis.com/drive/v3/about?fields=user(displayName)'),f=lbFirst(r&&r.user&&r.user.displayName);
  if(f&&!(sPref().dkn||{})[SME])sDkSet({dkn:Object.assign({},sPref().dkn,{[SME]:f+"'s deck"})})}catch(e){}}
function sDkSet(o){st.srs=Object.assign({},st.srs,o);save();srsDraw();srsBadge()}
// Settings > Reviews shows the saved values. Settings fills them each time it opens (openSettings), from
// any tab, and the SRS page fills them when it draws, so they never show blank because the SRS page hasn't drawn yet.
function srsSetFill(){const pr=sPref();$('srsNw').value=pr.nw;$('srsMx').value=pr.mx||0;$('srsLc').value=pr.lc||0;$('srsRet').value=Math.round(pr.ret*100);$('srsNo').value=pr.no||'after';$('srsCo').value=+pr.co||0;sFitShow();$('srsLook').checked=dOn();$('ytHov').checked=ytHovOn();['kf','an','tb','kp','au','tm'].forEach(k=>{const e=$('srsO-'+k);if(e)e.checked=!!pr[k]})}
function srsDraw(){const p=$('p-words');if(!p||p.hidden)return;const k=srsCounts(),pr=sPref();
  // The button counts reviews only (cards already learned, up to Reviews a day). New cards and cards still in their learning
  // steps are counted on the line under it, and the minutes cover all of them.
  {const n=k.rev+k.lrnDue+k.nw,g=$('srsGo'),gl=sGoLabel(k);g.innerHTML=n?`<b>${esc(gl.t)}</b>${gl.s?`<small>${esc(gl.s)}</small>`:''}`:'No reviews due right now.';g.classList.toggle('prim',!!n);g.classList.toggle('off',!n);g.disabled=!n;$('srsHelp').hidden=k.total>0;
  // No cards at all: the one thing to do is add some, so that takes the place of the review buttons until there's a card.
  // Still learning kana (kn): only the line that says when cards start. Settings and adding words from books can wait.
  const kn=!sLive().length&&!!gkKana()&&gkHas(gkKana()),w=!sLive().length&&(gkWait()||kn),z=!sLive().length&&!w;if(kn)$('srsHelp').hidden=true;if(w)g.innerHTML=kn?'Your first cards come once you can read kana.':gkErr?"Couldn't load your first words. Check your connection.":'Getting your first words…';$('srsZero').hidden=!z;g.hidden=z;$('srsMore').hidden=z||kn;$('srsMoreGo').hidden=!sLive().some(c=>c.q.st!==0)}srsSetFill();
  $('srsToday').textContent=((k.nw?'':k.nwAll?(k.nwOpen.length?'No new cards left today.':'No new cards can come up right now. Their decks may be off.'):'')+((()=>{const cu=sCatchUp(k);return cu?' '+cu:k.revAll>k.rev?` ${k.revAll-k.rev} due review${k.revAll-k.rev===1?' is':'s are'} over today's limit and will wait until tomorrow.`:''})())).trim();
  ycDraw(true);try{sDkDraw()}catch(e){}}
function srsCsv(){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',rows=[['Word','Reading','Meaning','Sentence','Source','Notes'],...sLive().map(c=>[c.w,c.r,c.m,c.s,c.src,c.n])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));a.download='tsumiage-cards.csv';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
(function srsBind(){const p=$('p-words');if(!p)return;
  // Wide screens show the three boxes side by side and open one under the row, so opening one closes the others there. Narrower screens can have all three open.
  {const W=matchMedia('(min-width:1100px)'),F=[...p.querySelectorAll('.wide3>details.fold')],one=k=>{if(W.matches&&k&&k.open)F.forEach(f=>{if(f!==k)f.open=false})};
    F.forEach(f=>f.addEventListener('toggle',()=>one(f)));const fit=()=>one(F.find(f=>f.open));if(W.addEventListener)W.addEventListener('change',fit)}
  $('srsGo').onclick=async()=>{await SR.ready;await gkFill();await srsKanjiAll();srsReview(null,sBackSet(srsCounts()))};
  $('wlLists').addEventListener('click',e=>{const x=e.target.closest('[data-dkx]');if(!x)return;const a=x.closest('.dkrow').querySelector('.dkacts'),open=a.hidden;a.hidden=!open;x.setAttribute('aria-expanded',String(open))});
  $('wlLists').addEventListener('click',e=>{const s=e.target.closest('[data-dks]');if(s){dkvOpen(s.dataset.dks);return}
    const m=e.target.closest('[data-dkm]');if(m){const ks=sDecks().map(d=>d.k),i=ks.indexOf(m.dataset.dk),j=i+ +m.dataset.dkm;if(i<0||j<0||j>=ks.length)return;[ks[i],ks[j]]=[ks[j],ks[i]];sDkSet({dko:ks});
      const b=[...$('wlLists').querySelectorAll('[data-dkm]')].find(x=>x.dataset.dk===m.dataset.dk&&x.dataset.dkm===m.dataset.dkm);if(b&&!b.disabled)b.focus()}});
  $('wlLists').addEventListener('click',e=>{const r=e.target.closest('[data-dkr]');if(!r)return;const k=r.dataset.dkr,row=r.closest('.dkrow'),hd=row.querySelector('.dkt');row.querySelector('.dkacts').hidden=true;
    hd.innerHTML=`<input class="dkin" aria-label="Deck name" maxlength="60" value="${esc(sDeckName(k))}"><button type="button" class="prim" data-dkok>Save</button>`;
    const inp=hd.querySelector('input'),ok=()=>{const v=inp.value.trim(),n=Object.assign({},sPref().dkn||{});if(v&&v!==sDkDef(k))n[k]=v;else delete n[k];sDkSet({dkn:n})};
    inp.focus();inp.select();inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();srsDraw()}};hd.querySelector('[data-dkok]').onclick=ok});
  $('wlLists').addEventListener('change',e=>{const c=e.target.closest('[data-dko]');if(!c)return;const off=new Set(sPref().dkx||[]);c.checked?off.delete(c.dataset.dko):off.add(c.dataset.dko);sDkSet({dkx:[...off]})});
  // Opened from a sheet (a word on a kanji's page), the sheet waits, hidden, with what the dictionary was showing before. ‹ in the
  // dictionary's heading and the phone's back button (dictStep) put both back, one step at a time. × closes all of it at once (dictEnd).
  // Like sheets, it lies over the readers and players (.dictov), and what was opened last is on top.
  const from=[],ovAt=on=>{const o=$('dictOv'),t=on?fsTop():document.body;if(on?o.hidden:o.parentNode!==t)t.append(o)};
  window.dictBack=()=>from;
  // Everything that's part of looking a word up: the dictionary, the kanji pages under it and the popup they came from. What it was opened over
  // (a reader, a player, a review, another sheet) stays as it was.
  window.dictEnd=()=>{while(from.length||!$('dictOv').hidden)dShut(true);[...document.querySelectorAll('.lscrim:not([hidden])')].reverse().forEach(s=>{if(s._all===dictEnd)s._close()});
    if(dPop){dClose();dLast=null}};
  // Closing a reader or player closes what was opened over it: the dictionary, sheets and the popup.
  window.dictAway=()=>{while(from.length||!$('dictOv').hidden)dShut(true);[...document.querySelectorAll('.lscrim:not([hidden])')].reverse().forEach(s=>s._close&&s._close());if(dPop)dClose()};
  window.dLookFor=(w,s)=>{const o=$('dictOv'),q=$('srsQ'),R=$('srsRes');if(s){from.push({s,was:!o.hidden,q:q.value,n:[...R.childNodes],w:wrow.innerHTML,wh:wrow.hidden,tr:$('srsTr').hidden?'':trText});R.replaceChildren();s.hidden=true;$('dictBk').hidden=false}
    ovAt(true);o.hidden=false;q.value=w;q.dispatchEvent(new Event('input'))};
  const dOpen=()=>{jtFreq().catch(()=>{});mnFreq().catch(()=>{});ovAt(true);$('dictOv').hidden=false;const q=$('srsQ');q.focus();q.select()},dShut=all=>{const r=from.pop();$('dictBk').hidden=!from.length;if(!r){$('dictOv').hidden=true;ovAt(false);dClose();return}
    clearTimeout(lt2);ln++;if(dPop)dClose();$('srsQ').value=r.q;$('srsRes').replaceChildren(...r.n);wrow.innerHTML=r.w;wrow.hidden=r.wh;if(r.tr)trShow(r.tr);else $('srsTr').hidden=true;
    if(!r.was){$('dictOv').hidden=true;ovAt(false)}if(r.s.isConnected){r.s.hidden=false;if(r.s._again&&!all)r.s._again()}};window.dictStep=()=>dShut();
  $('dictBtn').onclick=dOpen;$('dictClose').onclick=()=>dictEnd();$('dictBk').onclick=()=>dShut();$('dictOv').addEventListener('click',e=>{if(bgTap(e,$('dictOv')))dictEnd()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dictOv').hidden&&!document.querySelector('.lscrim:not([hidden])')){e.stopImmediatePropagation();if(dPop)dClose();else dictEnd()}});
  // Text in Japanese with more than one word also gets a row of its words under the box (the same split as reading stats
  // and shadowing, conjugations undone). A tap on a word shows its entry; particles and other grammar words are quieter.
  let lt2,ln=0;const wrow=$('srsWords');
  // What a search finds is in find.js. The first answer replaces the old one when it's ready, so nothing flickers while you type.
  const boxShow=async(q,n,g)=>{const out=$('srsRes'),wait=setTimeout(()=>{if(n===ln)out.innerHTML='<p class="mute small">Searching…</p>'},700);let R=null,page;
    try{if(!MN.jt||!MN.fq)await Promise.race([Promise.all([jtFreq(),mnFreq()]).catch(()=>{}),new Promise(ok=>setTimeout(ok,1500))]);R=await dfFind(q,g);page=await dfPage(R);if(!page.length&&R.miss)throw 0}
    catch(x){if(n===ln)out.innerHTML='<p class="mute small">The dictionary couldn\'t load. Check your connection.</p>';return}finally{clearTimeout(wait)}if(n!==ln)return;
    const kv=R.kana,ja=kv?`<span lang="ja">${esc(kv)}</span>`:'',p=document.createElement('p');p.className='mute small dlrom';
    if(!page.length){p.innerHTML=`No match${kv?' for '+ja:''}. Try Japanese, romaji or an English word.`;out.replaceChildren(p);return}
    p.innerHTML=kv?`Looking up ${ja} `:'';p.hidden=!kv;out.replaceChildren(p);dfList(out,R,page);
    Promise.resolve(R.alt||dvAlt(q)).then(a=>{if(!a||!p.isConnected)return;const b=document.createElement('button');b.type='button';b.className='lnk';b.textContent=a.t;b.onclick=()=>{const s=$('srsQ');s.value=a.q;s.dispatchEvent(new Event('input'))};p.append(b);p.hidden=false});return R};
  wrow.onclick=e=>{const b=e.target.closest('[data-dw]');if(!b)return;wrow.querySelectorAll('[data-dw]').forEach(x=>x.classList.toggle('on',x===b));boxShow(b.dataset.dw,ln,b.dataset.nk?jnAs(b.dataset.dw,+b.dataset.nk,b.dataset.nr):null)};
  // Tapping back into the box selects what's in it, so the next word types over it. A second tap, once the box is in
  // use, places the cursor as usual. Done after the tap ends, since phones move the cursor on the tap itself.
  {const q=$('srsQ');let fresh=false;const all=()=>{if(document.activeElement===q&&q.value)q.select()};
    q.addEventListener('pointerdown',()=>{fresh=document.activeElement!==q});
    q.addEventListener('click',()=>{if(fresh){fresh=false;all()}});
    q.addEventListener('focus',()=>setTimeout(()=>{if(!fresh)all()},0))}
  $('srsQ').oninput=e=>{clearTimeout(lt2);lt2=setTimeout(async()=>{const v=e.target.value.trim(),n=++ln,out=$('srsRes');wrow.hidden=true;wrow.innerHTML='';$('srsTr').hidden=true;if(!v){out.innerHTML='';return}
    const R=await boxShow(v,n);if(n!==ln||!R||R.kana||R.many||!dJa.test(v))return;
    let ws=[];try{ws=(await dSplitText(v)).filter(it=>it.s)}catch(x){}if(n!==ln||ws.length<2)return;
    wrow.innerHTML=ws.map((it,i)=>`<button type="button" class="dw${cvSkip(it.e,it.s)?' dwq':''}${i===0&&v.startsWith(it.s)?' on':''}" data-dw="${esc(it.s)}"${it.nm?` data-nk="${it.k}" data-nr="${esc(it.e[2][0][0])}"`:''}>${esc(it.s)}</button>`).join('');wrow.hidden=false;trShow(v);
    // The card under a sentence is its first word. A name there (上田さんが来た) shows as the name, as its button does.
    if(ws[0].nm&&v.startsWith(ws[0].s))boxShow(ws[0].s,n,ws[0])},300)};
  // Translate: a sentence (two words or more) gets a Translate link (trAsk in lookup.js).
  const trBox=$('srsTr'),trOut=$('srsTrOut');let trText='';
  function trShow(v){trText=v;trBox.hidden=false;const m=trMem.get(v);$('srsTrGo').hidden=!!m;trOut.innerHTML=m?trHtml({en:m}):''}
  $('srsTrGo').onclick=async()=>{const v=trText;if(!v)return;const no=trStop();if(no){trOut.innerHTML=trHtml({msg:no});return}
    $('srsTrGo').hidden=true;trOut.innerHTML=trHtml({msg:'Translating…'});const r=await trAsk(v);if(trText!==v)return;$('srsTrGo').hidden=!!r.en;trOut.innerHTML=trHtml(r)};
  $('srsNw').onchange=e=>{const v=Math.max(0,Math.min(200,Math.round(+e.target.value||0)));st.srs=Object.assign({},st.srs,{nw:v});save();srsDraw();srsBadge()};
  $('srsMx').onchange=e=>{const v=Math.max(0,Math.min(9999,Math.round(+e.target.value||0)));sDkSet({mx:v})};
  $('srsCo').onchange=e=>{st.srs=Object.assign({},st.srs,{co:+e.target.value});save()};
  $('srsLc').onchange=async e=>{const v=Math.max(0,Math.min(99,Math.round(+e.target.value||0))),was=sPref().lc||0;sDkSet({lc:v});await sLeechResched(was,v);srsDraw();srsBadge()};
  $('srsRet').onchange=e=>{const v=Math.max(70,Math.min(97,Math.round(+e.target.value||90)));e.target.value=v;st.srs=Object.assign({},st.srs,{ret:v/100});save();$('srsRsSt').textContent='';srsDraw();sRedrawCard();sSetMore()};$('srsRs').onclick=sReschAsk;
  $('ytHov').onchange=e=>{try{localStorage.setItem(STORE+'-hover',e.target.checked?'1':'0')}catch(x){}uiPut()};
  $('srsLook').onchange=e=>{try{localStorage.setItem(STORE+'-look',e.target.checked?'1':'0')}catch(x){}uiPut()};
  $('srsCsv').onclick=srsCsv;srsJitenWire();
  $('srsNo').onchange=e=>sDkSet({no:e.target.value});$('srsFit').onclick=sFitGo;$('srsFitOff').onclick=()=>{const o=Object.assign({},st.srs);delete o.w;delete o.wd;st.srs=o;save();sApplyW();sFitShow();$('srsFitSt').textContent='Back to the default schedule.';srsDraw();sSetMore()};
  $('srsZeroGo').onclick=()=>$('wlOpen').click();$('srsMoreGo').onclick=async()=>{await SR.ready;srsMore()};$('srsFc').ontoggle=()=>{if($('srsFc').open)srsForecast()};
  ['kf','an','tb','kp','au','tm'].forEach(k=>{const e=$('srsO-'+k);if(e)e.onchange=async()=>{st.srs=Object.assign({},st.srs,{[k]:e.checked?1:0});save();if(k==='kf'&&e.checked){const ks=await srsKanjiAll();if(ks.length)banner(`Added ${ks.length} kanji card${ks.length===1?'':'s'} to learn before your words.`)}srsDraw();srsBadge();sRedrawCard()}})})();
setInterval(()=>{try{srsBadge()}catch(e){}},60e3);

// Sync: the sheet's Words tab holds one row per card (the newer edit of each card wins), and the Reviews tab is an append-only log.
const SWH=['ID','Word','Reading','Meaning','Sentence','Word in sentence','Source','Notes','Added','State','Due','Stability','Difficulty','Reviews','Lapses','Last review','Step','First studied','Suspended','Deleted','Updated','JMdict','Type','Parts','Anchor','Fast stability','List','Tags and bury'],
  SRH=['ID','Card','Word','Time','Grade','State before','Seconds','Undone','From'],SSTN=['new','learning','review','relearning'];
const sIso=ms=>ms?new Date(ms).toISOString():'',sMs=v=>{if(!v)return 0;if(typeof v==='number')return v;const t=Date.parse(v);return isNaN(t)?0:t};
// The last cell: tags, buried until, the target recall the date was set for (r), and the sentence it was last reviewed with (s), with the rate and date from before a reschedule (o). i: the card it belongs to, because an older version
// writes the rows without it. Empty parts are left out.
const sXtra=c=>{const g=ycTags(c),r=c.q.st===2&&c.q.r||0;if(!g.length&&!c.bur&&!r&&!c.sn)return '';const o={i:c.id};if(g.length)o.g=g;if(c.bur)o.b=c.bur;if(r)o.r=r;if(r&&c.q.o)o.o=c.q.o;if(c.sn)o.s=c.sn;return JSON.stringify(o)};
const sRow=c=>[c.id,c.w,c.r,c.m,c.s,c.f||'',c.src||'',c.n||'',sIso(c.a),SSTN[c.q.st]||'new',sIso(c.q.due),c.q.S?Math.round(c.q.S*1000)/1000:'',c.q.D?Math.round(c.q.D*1000)/1000:'',c.q.reps||0,c.q.lap||0,sIso(c.q.last),c.q.step||0,sIso(c.q.first),c.sus||'',c.x?1:'',c.u,c.seq||'',c.t==='k'?'kanji':'word',c.p||'',c.an||'',c.q.Sf?Math.round(c.q.Sf*1000)/1000:'',c.wl||'',sXtra(c)];
function sUnrow(x){const st0=SSTN.indexOf(String(x[9]||'new'));const c={id:String(x[0]),w:String(x[1]||''),r:String(x[2]||''),m:String(x[3]||''),s:String(x[4]||''),f:String(x[5]||''),src:String(x[6]||''),n:String(x[7]||''),a:sMs(x[8]),
  q:{st:st0<0?0:st0,due:sMs(x[10]),S:+x[11]||0,D:+x[12]||0,reps:+x[13]||0,lap:+x[14]||0,last:sMs(x[15]),step:+x[16]||0,first:sMs(x[17])||0,Sf:+x[25]||0},sus:Math.min(3,+x[18]||0),x:+x[19]?1:0,u:+x[20]||0,seq:+x[21]||0,t:x[22]==='kanji'?'k':'',p:String(x[23]||''),an:String(x[24]||''),wl:String(x[26]||'')};
  if(c.q.Sf)c.q.v=FSRS_V;
  try{const o=x[27]?JSON.parse(x[27]):null;if(o&&o.i===c.id){if(Array.isArray(o.g)&&o.g.length)c.g=o.g.map(String);if(+o.b)c.bur=+o.b;if(Array.isArray(o.s)&&o.s.length===2)c.sn=o.s;if(+o.r>0&&+o.r<1){c.q.r=+o.r;if(Array.isArray(o.o)&&+o.o[0]>0&&+o.o[1]>0)c.q.o=[+o.o[0],+o.o[1]]}}}catch(e){}
  if(c.q.st===2&&c.q.last&&c.q.due)c.q.ivl=Math.max(1,Math.round((sMid(c.q.due)-sMid(c.q.last))/SDAY));return c}
// OKC: when the cards last went to the sheet, so signing out can tell which haven't.
const OKC=STORE+'-okc',SK2={tab:STORE+'-srstab',rows:STORE+'-srsrows-'};
async function srsTabs(id){if(ls.get(SK2.tab)===id+'|9')return;const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title);
  const add=['Words','Reviews'].filter(t=>!have.includes(t));
  if(add.length){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:add.map(t=>({addSheet:{properties:{title:t,gridProperties:{frozenRowCount:1}}}}))})});
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:add.map(t=>({range:t+'!A1',values:[t==='Words'?SWH:SRH]}))})});ls.del(SK2.rows+id)}
  // Older Reviews tabs have 8 columns; the 9th (From) marks reviews brought in from Jiten.
  if(!add.includes('Reviews'))await api(`${SHEETS}/${id}/values/Reviews!I1?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values:[['From']]})});
  ls.set(SK2.tab,id+'|9')}
// Before v283, reviews brought in from Jiten stayed on the device that imported them. The first sync after that sends them,
// after reading the whole Reviews tab once, so a review another device already sent isn't sent twice.
const SJT=STORE+'-jtsync';
async function srsSync(id){await SR.ready;const t0=Date.now();
  const jtMove=ls.get(SJT)!==id;
  if(jtMove){const fix=[];for(const r of SR.revs.values())if(r.jt&&r.sent){r.sent=0;fix.push(r)}for(let i=0;i<fix.length;i+=5000)await sPutRevs(fix.slice(i,i+5000));ls.del(SK2.rows+id)}
  const from=+ls.get(SK2.rows+id)||0;
  const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Words!A2:AB&ranges=Reviews!A${from+2}:I&valueRenderOption=UNFORMATTED_VALUE`);
  const [wv,rv]=r.valueRanges.map(v=>v.values||[]);
  // Cards: the newer edit wins, card by card.
  const remote=new Map();wv.forEach(x=>{if(x[0])remote.set(String(x[0]),sUnrow(x))});const got=[];
  for(const [k,c] of remote){const l=SR.cards.get(k);if(!l||c.u>l.u){SR.cards.set(k,c);got.push(c)}
    // The same version of a card has one date and one rate: what the sheet says holds.
    else if(c.u===l.u&&c.q.r&&Math.abs(c.q.last-l.q.last)<1000&&(c.q.due!==l.q.due||c.q.r!==l.q.r)){SR.cards.set(k,c);got.push(c)}}
  // Rows without a rate (an older version wrote them) get one here, and go back to the sheet with it.
  const bare=sRateFill(got).length>0;
  if(got.length)await sPutCards(got);
  const push=bare||[...SR.cards.values()].some(c=>{const x=remote.get(c.id);return !x||x.u<c.u||(x.u===c.u&&c.q.st===2&&c.q.r&&!x.q.r)});
  if(push){const rows=[...SR.cards.values()].sort((a,b)=>a.a-b.a).map(sRow);
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[{range:'Words!A1',values:[SWH,...rows]}]})});
    await api(`${SHEETS}/${id}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges:[`Words!A${rows.length+2}:AB`]})})}
  // Reviews: read the rows added since last time, then add this device's new ones at the end.
  const newR=[];rv.forEach(x=>{if(!x[0])return;const k=String(x[0]),l=SR.revs.get(k);if(l){if(+x[7]){if(!l.undone||!l.sent){l.undone=1;l.sent=1;newR.push(l)}}else if(!l.sent&&!l.undone){l.sent=1;newR.push(l)}return}
    const o={id:k,c:String(x[1]||''),w:String(x[2]||''),t:sMs(x[3]),g:+x[4]||0,st:SSTN.indexOf(String(x[5])),d:+x[6]||0,undone:+x[7]?1:0,sent:1};if(x[8]==='Jiten')o.jt=1;else if(x[8]==='JPDB')o.jt=o.jp=1;else if(x[8]==='Review ahead')o.ah=1;if(o.st<0&&!(o.jt&&(x[5]===''||x[5]==null)))o.st=0;SR.revs.set(k,o);newR.push(o)});
  ls.set(SK2.rows+id,String(from+rv.length));gkSoon();
  const out=[...SR.revs.values()].filter(x=>!x.sent).sort((a,b)=>a.t-b.t);
  // Sent 5,000 at a time, so a big Jiten history goes in pieces and a piece that went stays marked as sent.
  for(let i=0;i<out.length;i+=5000){const part=out.slice(i,i+5000);
    await api(`${SHEETS}/${id}/values/Reviews!A1:I:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:part.map(x=>[x.id,x.c,x.w,sIso(x.t),x.g,x.st>=0?SSTN[x.st]||'new':'',x.d||0,x.undone?1:'',x.jt?x.jp?'JPDB':'Jiten':x.ah?'Review ahead':''])})});
    part.forEach(x=>{x.sent=1});await sPutRevs(part);newR.push(...part)}
  if(newR.length)await sPutRevs(newR);if(jtMove)ls.set(SJT,id);ls.set(OKC,String(t0));if(got.length||newR.length){sPaceC=null;srsChanged()}}
