// ---------- Wrapped: a month or a year as a short story ----------
// One card at a time, full screen, and it only moves on a tap. It ends with a picture to share. Every month and year that's over is on Stats > Recap.
// Everything is counted from the log when it's opened, so time added later is in it. Nothing is stored but when it was shown (st.wr).
// An id is y2026 for a year, or m2026-12 for a month.
// The invite: once, on the first opening after a month or year ends (wrDue). In January only the year asks, and December waits on Recap. It waits like
// the badges do (bdBusy), it never comes on the same opening as a badge pop-up, and with a Google sign-in it waits for the first sync, so that another
// device that showed it already has said so and the numbers are complete. st.wr: {id: the day it asked, 'o'+id: the day it was first opened}, synced.
const WR_Y0=2026,WR_M0='m2027-01',WR_MIN=60; // the first year and month that ask, and the least minutes a story needs
const WR_SS='2026-12-15',WR_RS='2026-12-13'; // time per title, and characters in the readers, are kept by day since these days
const WR_MO=i=>new Date(2000,i,1).toLocaleDateString('en-US',{month:'long'}),wrN=n=>Math.round(n).toLocaleString('en-US'),wrHr=m=>wrN(m/60),
  wrD=m=>{m=Math.round(m);const h=Math.floor(m/60);return h?wrN(h)+'h'+(m%60?' '+m%60+'m':''):m+'m'},wrPl=(n,w)=>n===1?w:w+'s',
  wrDay=(d,wk)=>d.toLocaleDateString('en-US',wk?{weekday:'long',month:'long',day:'numeric'}:{month:'long',day:'numeric'}),wrCut=(t,n=44)=>{t=tagless(t);return[...t].length>n?[...t].slice(0,n-1).join('').trim()+'…':t};
function wrPer(id){const y=+id.slice(1,5);if(id[0]==='y')return{id,y,yr:true,a:new Date(y,0,1),b:new Date(y,11,31),ak:y+'-01-01',bk:y+'-12-31',pre:String(y),name:String(y),short:String(y),jp:y+'年のまとめ',prev:'y'+(y-1)};
  const m=+id.slice(6)-1,a=new Date(y,m,1),b=new Date(y,m+1,0),p=new Date(y,m-1,1);return{id,y,m,a,b,ak:key(a),bk:key(b),pre:id.slice(1),name:WR_MO(m)+' '+y,short:WR_MO(m),jp:(m+1)+'月のまとめ',prev:'m'+key(p).slice(0,7)}}
const wrRows=P=>st.days.filter(r=>r[0]>=P.ak&&r[0]<=P.bk&&(r[1]||r[2]||r[3])).map(r=>({d:r[0],k:[+r[2]||0,+r[3]||0,+r[1]||0]})),wrT=a=>a.k[0]+a.k[1]+a.k[2],wrMins=id=>wrRows(wrPer(id)).reduce((p,r)=>p+wrT(r),0);
const wrFirst=()=>st.days.reduce((p,r)=>(r[1]||r[2]||r[3])&&r[0]<p?r[0]:p,'9999');
// Words first reviewed in these days, in order. Kanji cards, words blacklisted since and reviews taken back don't count.
function wrWords(P){const a=P.a.getTime(),b=new Date(P.b.getFullYear(),P.b.getMonth(),P.b.getDate()+1).getTime(),out=[],seen=new Set();
  for(const [id,t] of sKFirst()){if(t<a||t>=b)continue;const c=SR.cards.get(id);if(!c||c.x||c.t==='k'||c.sus===3||!c.w)continue;out.push([t,c.w])}
  return out.sort((x,y)=>x[0]-y[0]).filter(([,w])=>!seen.has(w)&&seen.add(w))}
function wrData(id){const P=wrPer(id),R=wrRows(P),k=[0,1,2].map(i=>R.reduce((p,r)=>p+r.k[i],0)),T=k[0]+k[1]+k[2],first=wrFirst(),D={id,P,k,T,days:R.length};
  // "26 of 31 days" only for someone who was here from its first day and studied at least half of it. Otherwise it's just the days.
  const span=Math.round((P.b-P.a)/864e5)+1;D.of=first<=P.ak&&R.length>=span/2?span:0;
  // More than the one before: only when it is, by an hour or more, and only against a whole month or year.
  const Q=wrPer(P.prev),q=wrMins(P.prev);D.more=first<=Q.ak&&q>0&&T-q>=60?[T-q,Q.short]:null;
  const by=new Map(R.map(r=>[r.d,r]));D.bars=[];if(P.yr)for(let m=0;m<12;m++){const x=[0,0,0];R.forEach(r=>{if(+r.d.slice(5,7)===m+1)r.k.forEach((v,i)=>x[i]+=v)});D.bars.push({k:x})}
  else for(let d=1;d<=P.b.getDate();d++){const r=by.get(P.pre+'-'+pad(d));D.bars.push({k:r?r.k:[0,0,0]})}
  D.best=R.reduce((p,r)=>!p||wrT(r)>wrT(p)?r:p,null);
  D.hi=P.yr?D.bars.reduce((p,b,i)=>wrT(b)>wrT(D.bars[p])?i:p,0):D.best?+D.best.d.slice(8)-1:-1;
  const f=st.finished.filter(x=>x[0].slice(0,P.pre.length)===P.pre&&KIND(x[1])!=='web');D.fin=f.length;D.pages=f.reduce((p,x)=>p+(+meta(x).p||0),0);
  // One tile a title, and one for all the volumes of a series, newest first.
  const tl=new Map(),kd={};[...f].sort((x,y)=>x[0]<y[0]?1:-1).forEach(x=>{const kk=KIND(x[1]),t=kk==='manga'?serOf(x[2],meta(x)):x[2],o=tl.get(kk+t)||{t,c:'',n:0,m:kk==='manga'};o.n++;o.c=o.c||meta(x).c||'';tl.set(kk+t,o);kd[kk]=(kd[kk]||0)+1});
  D.tiles=[...tl.values()];D.ser=D.tiles.filter(o=>o.m&&o.n>1).sort((x,y)=>y.n-x.n)[0]||null;
  const KN={book:'book',movie:'movie',show:'drama',game:'game'},kl=Object.entries(kd).sort((x,y)=>y[1]-x[1]).map(([kk,n])=>n+' '+(KN[kk]?wrPl(n,KN[kk]):kk));D.kinds=kl.length>1?kl.slice(0,-1).join(', ')+' and '+kl[kl.length-1]:kl[0]||'';
  D.words=wrWords(P);
  // Time per title, for years that have it from their first day.
  D.top=[];if(P.yr&&P.ak>=WR_SS){const m=new Map();(st.ss||[]).forEach(x=>{const t=x[9]||x[5];if(x[1]>=P.ak&&x[1]<=P.bk&&x[3]&&t)m.set(tagless(t),(m.get(tagless(t))||0)+x[4])});D.top=[...m.entries()].sort((x,y)=>y[1]-x[1]).slice(0,5)}
  // Characters read in the app's own readers. Left out when it's little, or when most of the reading was done elsewhere, so nobody who reads on paper sees a number that's far too small.
  {const from=P.ak<WR_RS&&!(st.rs||[]).some(r=>r[1]>=P.ak&&r[1]<WR_RS)?WR_RS:P.ak,end=key(new Date(P.b.getFullYear(),P.b.getMonth(),P.b.getDate()+1)),n=rgCh(from,end),min=(st.rs||[]).reduce((p,r)=>r[1]>=from&&r[1]<end&&!String(r[0]).endsWith('|o')?p+(+r[4]||0)/60:p,0),rd=R.reduce((p,r)=>r.d>=from?p+r.k[1]:p,0);
    D.ch=n>=(P.yr?20000:5000)&&min>=rd/4?n:0;D.chFrom=from>P.ak?from:''}
  return D}
// What filled the best day: a title with at least half of it, a title finished that day, or a kind of study.
function wrBestTxt(D){const d=D.best.d,T=wrT(D.best),m=new Map();(st.ss||[]).forEach(x=>{const t=x[9]||x[5];if(x[1]===d&&x[3]&&t)m.set(t,(m.get(t)||0)+x[4])});const top=[...m.entries()].sort((x,y)=>y[1]-x[1])[0],fin=st.finished.filter(x=>x[0]===d&&KIND(x[1])!=='web').map(x=>x[2]);
  if(top&&top[1]>=T/2)return `Most of it was ${esc(wrCut(top[0]))}${fin.includes(top[0])?', which you finished that day':''}.`;
  if(fin.length)return `You finished ${esc(wrCut(fin[0]))} that day.`;
  const i=D.best.k.indexOf(Math.max(...D.best.k));return D.best.k[i]>=T*.6&&D.best.k[i]<T?`Most of it was ${['listening','reading','SRS and grammar'][i]}.`:D.best.k[i]>=T?`All of it was ${['listening','reading','SRS and grammar'][i]}.`:''}
// ---------- the cards ----------
// Japanese labels (Settings) for the buttons here. They're kept out of ja.js, which would change the same words on other screens.
const WRJ={'Skip to the end':'最後へ',Next:'次へ',Back:'戻る',Done:'完了',Chart:'グラフ',Hours:'時間',Titles:'作品','New words':'新しい単語','Post to Discord':'Discordに投稿',Save:'保存',Copy:'コピー',Share:'共有','Copy as text':'文字でコピー','See December':'12月を見る',Later:'あとで','See it':'見る',Earlier:'以前'},wrL=t=>jaOn()&&WRJ[t]||t;
const wrCols=(D,cls='')=>{const mx=Math.max(1,...D.bars.map(wrT));return `<div class="wrcols${cls}" aria-hidden="true">${D.bars.map((b,i)=>`<i class="${i===D.hi?'hi':''}"><u style="height:${(wrT(b)/mx*100).toFixed(1)}%;animation-delay:${i*(D.P.yr?35:14)}ms"></u></i>`).join('')}</div>`};
const wrOf=D=>D.days+(D.of?' of '+D.of:'')+' '+wrPl(D.of||D.days,'day'),wrBig=(m,yr)=>{const h=yr?Math.round(m/60):Math.floor(m/60),r=Math.round(m)%60;return yr&&h>=10?`<span data-n="${h}">${wrN(h)}</span><small>hours</small>`:Math.floor(m/60)?`<span data-n="${Math.floor(m/60)}">${wrN(Math.floor(m/60))}</span><small>${r?'h '+r+'m':Math.floor(m/60)===1?'hour':'hours'}</small>`:`<span data-n="${Math.round(m)}">${Math.round(m)}</span><small>minutes</small>`};
// n: the number in Jeff's list of parts. f: which flat color. on: is there anything to show.
const WRC=[
 {n:1,f:1,on:()=>true,h:D=>{const mx=Math.max(...D.k),o=[0,1,2].filter(i=>D.k[i]>0);return `<span class="jp" lang="ja">${D.P.jp}</span><h3>Your ${D.P.short} in Japanese</h3><div class="wrnum">${wrBig(D.T,D.P.yr)}</div>
   <p>You studied on <b>${wrOf(D)}</b>.${D.more?` Your total is <b>${wrHr(D.more[0])} ${wrPl(Math.round(D.more[0]/60),'hour')} more</b> than ${D.more[1]}’s.`:''}</p>
   <div class="wrkinds">${o.map(i=>`<div><span>${['Listening','Reading','SRS and Grammar'][i]}</span><span>${D.k[i]>=6000?wrHr(D.k[i])+'h':wrD(D.k[i])}</span><i class="${D.k[i]===mx?'hi':''}" style="--w:${(D.k[i]/mx*100).toFixed(1)}%"></i></div>`).join('')}</div>`}},
 {n:2,f:2,on:D=>D.P.yr&&D.bars.filter(b=>wrT(b)>0).length>2,h:D=>{const im=b=>Math.round((b.k[0]+b.k[1])/wrT(b)*100),ok=D.bars.map((b,i)=>[i,b]).filter(([,b])=>wrT(b)>=120),a=ok[0],z=ok[ok.length-1],up=ok.length>1&&im(z[1])-im(a[1])>=5;
   return `<span class="jp" lang="ja">月ごとの時間</span><h3>${WR_MO(D.hi)} was your biggest month, with ${wrT(D.bars[D.hi])>=600?wrHr(wrT(D.bars[D.hi]))+' hours':wrD(wrT(D.bars[D.hi]))}</h3>${wrCols(D)}<div class="wraxis m" aria-hidden="true">${D.bars.map((b,i)=>`<span>${WR_MO(i)[0]}</span>`).join('')}</div>
   <p>${up?`In ${WR_MO(a[0])}, <b>${im(a[1])}%</b> of your time was listening and reading. By ${WR_MO(z[0])} it was <b>${im(z[1])}%</b>.`:`Listening and reading were <b>${Math.round((D.k[0]+D.k[1])/D.T*100)}%</b> of your year.`}</p>`}},
 {n:3,f:3,on:D=>D.days>1,h:D=>`<span class="jp" lang="ja">いちばん長い日</span><h3>Your best day was ${wrDay(parse(D.best.d),true)}</h3><div class="wrnum">${wrBig(wrT(D.best))}</div>${D.P.yr?'':wrCols(D)+`<div class="wraxis" aria-hidden="true"><span>${D.P.short.slice(0,3)} 1</span><span>${D.P.short.slice(0,3)} ${D.P.b.getDate()}</span></div>`}<p>${wrBestTxt(D)}</p>`},
 {n:4,f:4,on:D=>D.fin>0,h:D=>{const L=D.tiles.length,a=L>12?D.tiles.slice(0,11):D.tiles,rest=D.fin-a.reduce((p,o)=>p+o.n,0),n=L>6||L===4?4:Math.min(3,Math.max(2,L)),bk=D.tiles.some(o=>o.m)?'books and manga':'books';
   return `<span class="jp" lang="ja">完了した作品</span><h3>You finished ${wrN(D.fin)} ${wrPl(D.fin,'title')}</h3><div class="wrcov" style="--n:${n}">${a.map(o=>`<div>${coverHTML(o.t,o.c)}${o.n>1?`<em>× ${o.n}</em>`:''}</div>`).join('')}${L>12?`<div class="wrmore">+${rest}</div>`:''}</div>
   <p>${D.kinds&&D.fin>1?D.kinds+'. ':''}${D.pages?`The ${bk} add up to <b>${wrN(D.pages)} pages</b>. `:''}${D.ser?`Most read series: <b>${esc(wrCut(D.ser.t))}, ${D.ser.n} volumes</b>.`:''}</p>`}},
 {n:5,f:5,on:D=>D.top.length>1&&D.top[0][1]>=60,h:D=>`<span class="jp" lang="ja">いちばん時間を使った作品</span><h3>You spent the most time on ${esc(wrCut(D.top[0][0],30))}</h3><div class="wrrk">${D.top.map(([t,m])=>`<div><span>${esc(wrCut(t))}</span><span>${m>=600?wrHr(m)+'h':wrD(m)}</span><i style="--w:${(m/D.top[0][1]*100).toFixed(1)}%"></i></div>`).join('')}</div>`},
 {n:6,f:6,on:D=>D.words.length>2,h:D=>{const w=D.words,N=w.length,mx=18,a=N<=mx?w:Array.from({length:mx},(_,i)=>w[Math.round(i*(N-1)/(mx-1))]),z=w[N-1];
   return `<span class="jp" lang="ja">新しい単語</span><div class="wrnum"><span data-n="${N}">${wrN(N)}</span></div><h3>new words you started learning</h3><div class="wrwds" lang="ja">${a.map((x,i)=>i&&i<a.length-1?`<span>${esc(x[1])}</span>`:`<b>${esc(x[1])}</b>`).join('')}</div>
   <p>The first was <b lang="ja">${esc(w[0][1])}</b> on ${wrDay(new Date(w[0][0]))}. The last was <b lang="ja">${esc(z[1])}</b> on ${wrDay(new Date(z[0]))}.</p>`}},
 {n:9,f:5,on:D=>D.ch>0,h:D=>`<span class="jp" lang="ja">読んだ文字数</span><div class="wrnum"><span data-n="${D.ch}">${wrN(D.ch)}</span></div><h3>characters read</h3><p>In Tsumiage’s book and manga readers${D.chFrom?`, since ${wrDay(parse(D.chFrom))}`:''}.</p>`},
 {n:7,f:7,on:()=>true,sh:true,h:D=>{const t=wrTicks(D);return `<h3 class="sr-only">Share</h3><canvas class="wrpic" role="img" aria-label="The picture to share"></canvas><div class="wrtk">${t.map(([k,l])=>`<label><input type="checkbox" data-wt="${k}"${wrPref()[k]?' checked':''}><span>${wrL(l)}</span></label>`).join('')}</div>
   <div class="wrbt"><button type="button" class="go w" data-wa="post">${wrL('Post to Discord')}</button><button type="button" data-wa="save">${wrL('Save')}</button><button type="button" data-wa="copy">${wrL('Copy')}</button>${rpCan()?'<button type="button" data-wa="share">'+wrL('Share')+'</button>':''}</div>
   <div class="wrln"><button type="button" data-wa="text">${wrL('Copy as text')}</button>${D.P.yr&&wrMins('m'+D.P.y+'-12')>=WR_MIN?`<button type="button" data-wa="dec">${wrL('See December')}</button>`:''}</div><p class="wrsay" role="status"></p>`}}];
// ---------- the picture ----------
// Drawn by rpDraw (recappic.js), with the month's or year's own numbers. The ticks are kept with the Recap picture's (st.rcp).
const wrPref=()=>Object.assign({wh:1,wc:1,wt:1,ww:1},st.rcp||{}),wrTicks=D=>[['wh','Hours'],['wc','Chart'],...(D.fin?[['wt','Titles']]:[]),...(D.words.length?[['ww','New words']]:[])];
function wrDraw(cv,D){const o=wrPref(),cs=getComputedStyle(document.documentElement),v=n=>(cs.getPropertyValue(n)||'').trim(),rows=[];
  if(o.wt&&D.fin){rows.push(['Finished',wrN(D.fin)+' '+wrPl(D.fin,'title')]);D.tiles.slice(0,3).forEach(t=>rows.push([wrCut(t.t),t.n>1?t.n+' volumes':'',1]))}
  if(o.ww&&D.words.length)rows.push(['New words',wrN(D.words.length)]);
  rpDraw(cv,{p:D.id,ch:o.wc},{R:{name:D.P.name,sub:''},hi:D.hi,big:o.wh?(D.P.yr&&D.T>=600?wrHr(D.T)+' hours':wrD(D.T)):'',under:o.wh?`of Japanese, ${wrOf(D)} studied`:'',rows,
    bars:D.bars.map((b,i)=>({imm:wrT(b),srs:0,lab:D.P.yr?WR_MO(i)[0]:String(i+1)})),C:{bg:v('--wf1'),card:v('--wf1'),ink:v('--wi1'),mute:v('--wi1'),line:v('--wf1'),imm:v('--wh1'),srs:v('--wh1'),serif:v('--serif')||'Georgia,serif'}})}
const wrBlob=async D=>{const cv=document.createElement('canvas');try{await document.fonts.load('800 60px "Shippori Mincho"','12月')}catch(e){}wrDraw(cv,D);return new Promise(r=>cv.toBlob(r,'image/png'))};
function wrText(D){return[`My ${D.P.name} in Japanese`,`⏱️ ${D.P.yr&&D.T>=600?wrHr(D.T)+' hours':wrD(D.T)}: listening ${wrD(D.k[0])}, reading ${wrD(D.k[1])}, SRS and grammar ${wrD(D.k[2])}`,`📅 Studied on ${wrOf(D)}`,D.fin?`📚 Finished ${D.fin} ${wrPl(D.fin,'title')} (${D.kinds})`:'',D.ser?`Most read: ${D.ser.t}, ${D.ser.n} volumes`:'',D.words.length?`🆕 ${wrN(D.words.length)} new ${wrPl(D.words.length,'word')}`:''].filter(Boolean).join('\n')}
// Posts the picture to the student's Discord link. With no link yet, the setup under Share on Recap opens, and its Post button posts the picture.
let wrPend='';
async function wrPost(id,say){const c=st.dc||{},D=wrData(id);wrPend='';say('Posting…');try{const b=await wrBlob(D),fd=new FormData();fd.append('payload_json',JSON.stringify({username:(c.n||'Tsumiage').slice(0,80),allowed_mentions:{parse:[]}}));fd.append('files[0]',new File([b],wrFile(D),{type:'image/png'}));
    const r=await fetch(c.u,{method:'POST',body:fd});say(r.ok?'Posted to Discord ✓':r.status===404?'That Discord link no longer works. Ask your teacher for the new one.':'Discord said no ('+r.status+'). Try again in a minute.')}catch(e){say("Couldn't reach Discord. Check your connection.")}}
const wrFile=D=>`tsumiage-${D.P.name.toLowerCase().replace(/\s+/g,'-')}.png`;
// ---------- the story ----------
let wrS=null;
async function wrOpen(id){if(wrS)return;wrS={id};const w=st.wr=st.wr||{},new_=!w['o'+id];if(new_){w['o'+id]=key(today());jingle('wrapped');save()}
  try{await SR.ready}catch(e){}if(!wrS)return;const D=wrData(id),el=document.createElement('div');el.className='wrst';el.tabIndex=-1;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Your '+D.P.name+' in Japanese');
  const back=document.activeElement;Object.assign(wrS,{D,el,i:0,L:WRC.filter(c=>c.on(D)),back});el.innerHTML='<span class="wrprb" aria-hidden="true">0</span><div class="wrin"></div>';fsTop().append(el);document.documentElement.classList.add('wrlock');
  el.addEventListener('click',wrClick);el.addEventListener('keydown',wrKey);el.addEventListener('change',e=>{const k=e.target.dataset.wt;if(k){st.rcp=Object.assign({},st.rcp,{[k]:e.target.checked?1:0});save();wrDraw(el.querySelector('canvas'),D)}});
  let x0=null,y0=0;el.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null;y0=e.touches[0].clientY},{passive:true});
  el.addEventListener('touchend',e=>{if(x0===null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>56&&Math.abs(dx)>2*Math.abs(dy)){e.preventDefault();wrStep(dx<0?1:-1)}});
  wrS.rs=()=>{if(wrS&&wrS.el)wrFit()};addEventListener('resize',wrS.rs);wrShow(true);el.focus({preventScroll:true});if(document.fonts)document.fonts.ready.then(wrS.rs)}
function wrClose(){const s=wrS;if(!s)return;wrS=null;jHush();document.documentElement.classList.remove('wrlock');if(!s.el)return;removeEventListener('resize',s.rs);s.el.remove();try{wrRecap()}catch(e){}try{const b=s.back&&s.back.isConnected?s.back:s.D&&document.querySelector(`[data-wrid="${s.D.id}"]`);b&&b.focus({preventScroll:true})}catch(e){}}
function wrShow(play){const s=wrS,{el,D,L,i}=s,c=L[i],last=i===L.length-1,q=el.querySelector('.wrin');el.dataset.f=c.f;el.classList.toggle('play',!!play&&!calm);
  q.innerHTML=`<div class="wrpg" aria-hidden="true">${L.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div>
    <div class="wrhd"><span>${D.P.name}</span><span class="sr-only" role="status">Card ${i+1} of ${L.length}</span><button type="button" class="wrx" data-ws="x" aria-label="Close">×</button></div>
    <div class="wrbd${c.sh?' sh':''}"><div class="wrc">${c.h(D)}</div></div>
    <div class="wrft">${i?`<button type="button" data-ws="-1">${wrL('Back')}</button>`:L.length>2?`<button type="button" data-ws="99">${wrL('Skip to the end')}</button>`:''}${last?`<button type="button" class="n" data-ws="x">${wrL('Done')}</button>`:`<button type="button" class="n" data-ws="1">${wrL('Next')}</button>`}</div>
    <button type="button" class="wrar l" data-ws="-1" aria-label="Back"${i?'':' disabled'}>‹</button><button type="button" class="wrar r" data-ws="1" aria-label="Next"${last?' disabled':''}>›</button>`;
  const b=q.querySelector('.wrbd');b.onscroll=()=>b.classList.toggle('more',b.scrollHeight-b.scrollTop-b.clientHeight>6);wrFit();
  if(c.sh){const cv=q.querySelector('canvas');wrDraw(cv,D);(document.fonts?document.fonts.load('800 60px "Shippori Mincho"','12月').catch(()=>{}):Promise.resolve()).then(()=>{if(cv.isConnected){wrDraw(cv,D);wrFit()}})}
  // The number counts up. A tap goes on to the next card, so nobody waits for it.
  const nu=q.querySelector('.wrnum [data-n]');if(!nu||!play||calm)return;const N=+nu.dataset.n,t0=performance.now(),f=t=>{if(!nu.isConnected)return;const p=Math.min(1,Math.max(0,(t-t0)/700));nu.textContent=wrN(N*(1-(1-p)**3));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
// Phones can enlarge all text without the page knowing, so that's measured: --k undoes it for type that's huge already, --kh lets headings grow by a third at
// most. Then a number that's still wider than its card shrinks until it fits, however long it is.
function wrFit(){const s=wrS;if(!s||!s.el)return;const z=Math.max(1,s.el.querySelector('.wrprb').offsetHeight/100);s.el.style.setProperty('--k',1/z);s.el.style.setProperty('--kh',Math.min(1,1.3/z));
  s.el.querySelectorAll('.wrnum').forEach(e=>{const n=e.querySelector('[data-n]'),was=n&&n.textContent;if(n)n.textContent=wrN(+n.dataset.n);e.style.removeProperty('--fit');for(let i=0,f=1;i<4&&e.scrollWidth>e.clientWidth;i++){f*=e.clientWidth/e.scrollWidth*.985;e.style.setProperty('--fit',f)}if(n)n.textContent=was});
  const b=s.el.querySelector('.wrbd');if(b&&b.onscroll)b.onscroll()}
function wrStep(d,kb){const s=wrS,i=Math.max(0,Math.min(s.L.length-1,s.i+d));if(i===s.i)return;s.i=i;wrShow(true);const f=kb&&s.el.querySelector(d<0?'.wrft [data-ws="-1"]':'.wrft .n')||(kb?s.el.querySelector('.wrft .n'):s.el);f.focus({preventScroll:true})}
function wrClick(e){const s=wrS;if(!s)return;const b=e.target.closest('[data-ws]'),a=e.target.closest('[data-wa]');if(b){const d=b.dataset.ws;return d==='x'?wrClose():wrStep(+d,e.detail===0)}if(a)return wrAct(a);
  if(s.L[s.i].sh||!e.target.closest('.wrbd')||String(getSelection()))return;wrStep(e.clientX<innerWidth/3?-1:1)}
function wrKey(e){const s=wrS;if(!s)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();wrClose()}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();wrStep(e.key==='ArrowRight'?1:-1,true)}
  else if(e.key==='Tab'){const f=[...s.el.querySelectorAll('button:not(:disabled),input')].filter(x=>x.offsetParent),i=f.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}}
async function wrAct(b){const s=wrS,D=s.D,m=s.el.querySelector('.wrsay'),say=t=>{if(m.isConnected)m.textContent=t},a=b.dataset.wa;
  if(a==='dec'){wrClose();return wrOpen('m'+D.P.y+'-12')}
  if(a==='text'){const t=wrText(D);return void(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>say('Copied. Paste it in Discord.'),()=>say(copyOld(t)?'Copied. Paste it in Discord.':'Could not copy. Your browser blocked it.'))}
  if(a==='post'){if(DC_RE.test((st.dc||{}).u||'')){b.disabled=true;await wrPost(D.id,say);b.disabled=false;return}
    wrPend=D.id;wrClose();show('recap');$('dcBtn').onclick();$('shareMsg').textContent=`Paste your posting link once, and your ${D.P.name} picture gets posted.`;$('shareCard').scrollIntoView({block:'center'});return}
  const cv=s.el.querySelector('canvas'),bl=new Promise(r=>cv.toBlob(r,'image/png'));rpOut(a,bl,wrFile(D),say)}
// ---------- the invite ----------
let wrUp=Date.now(),wrIdle=0,wrTm=0,wrHush=false,wrBd=false;
// Whose turn it is: last year in January and February, else last month from February on.
function wrDue(){const t=today(),y=t.getFullYear(),m=t.getMonth(),w=st.wr||{},yi='y'+(y-1);if(m<2&&y-1>=WR_Y0&&!w[yi]&&wrMins(yi)>=WR_MIN)return yi;if(!m)return null;
  const id='m'+y+'-'+pad(m);return id>=WR_M0&&!w[id]&&wrMins(id)>=WR_MIN?id:null}
const wrSynced=()=>!everSigned()||Date.now()-(+ls.get(K.last)||0)<6e5;
// For the badges (bdBusy): they wait while an invite is on its way, for 25 seconds at most, and after it until something new is earned or the app is opened again.
const wrHolds=()=>!!wrS||wrHush||!wrBd&&Date.now()-wrUp<25e3&&!!wrDue();
const wrTyping=()=>{const a=document.activeElement;return!!a&&(a.isContentEditable||/^(TEXTAREA|SELECT)$/.test(a.tagName)||a.tagName==='INPUT'&&!/^(checkbox|radio|button)$/.test(a.type))};
function wrWait(){if(wrTm||wrBd||!wrDue())return;wrTm=setInterval(()=>{if(wrBd){clearInterval(wrTm);wrTm=0;return}if(bdOpenNow()||wrS||wrTyping()||!wrSynced()){wrIdle=0;return}if(++wrIdle<5)return;clearInterval(wrTm);wrTm=0;wrIdle=0;wrAsk()},300)}
function wrAsk(){const id=wrDue();if(!id)return;const P=wrPer(id),w=st.wr=st.wr||{},d=key(today());w[id]=d;
  // A year that asks in February takes January's turn too, so there's one invite and not two.
  if(P.yr&&today().getMonth()===1)w['m'+today().getFullYear()+'-01']=d;save();wrHush=true;
  const r=lsheet(`<span class="jp" lang="ja">${P.jp}</span><h3>Your ${P.short} is ready</h3><p>A few cards to tap through. Close it any time.</p><div><button type="button" data-close>${wrL('Later')}</button><button type="button" class="go" data-wo>${wrL('See it')}</button></div><small>It stays on Stats &gt; Recap.</small>`,(e,close)=>{if(e.target.closest('[data-wo]')){close();wrOpen(id)}});
  const el=r.el.firstChild;el.classList.add('wrinv');el.setAttribute('aria-label',`Your ${P.short} is ready`);el.tabIndex=-1;el.focus({preventScroll:true})}
SR.ready.catch(()=>{}).then(()=>setTimeout(wrWait,0));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){wrUp=Date.now();wrHush=wrBd=false;wrWait()}});
// ---------- Stats > Recap ----------
// This month and this year so far, then every month and year that's over and has an hour in it, newest first. Each opens its story.
function wrRecap(){const box=$('wrList');if(!box)return;const t=today(),y=t.getFullYear(),m0='m'+key(t).slice(0,7),y0='y'+y,sum=new Map();st.days.forEach(r=>{const n=(+r[1]||0)+(+r[2]||0)+(+r[3]||0);if(!n)return;for(const id of ['m'+r[0].slice(0,7),'y'+r[0].slice(0,4)])sum.set(id,(sum.get(id)||0)+n)});
  const hrs=(id,n)=>id[0]==='y'&&n>=600?wrHr(n)+' hours':wrD(n),now=[m0,y0].filter((id,i)=>sum.get(id)&&!(i&&sum.get(id)===sum.get(m0))).map(id=>`${wrPer(id).short} so far: <b>${hrs(id,sum.get(id))}</b>.`).join(' ');
  const end=id=>id[0]==='y'?id.slice(1)+'-13':id.slice(1),L=[...sum.keys()].filter(id=>id!==m0&&id!==y0&&end(id)<key(t)&&sum.get(id)>=WR_MIN).sort((a,b)=>end(a)<end(b)?1:-1),last=String(y-1);
  const row=id=>{const P=wrPer(id);return `<button type="button" class="wrrow" data-wrid="${id}"><b>${P.yr||P.y===y||P.y===y-1&&id>='m'+last?P.short:P.name}</b><span>${hrs(id,sum.get(id))}</span></button>`};
  box.innerHTML=(now?`<p class="wrnow">${now}</p>`:'')+(L.length?`<div>${L.slice(0,6).map(row).join('')}</div>${L.length>6?`<details class="wrold"><summary>${wrL('Earlier')}</summary>${L.slice(6).map(row).join('')}</details>`:''}`:'<p class="mute small">Your first recap is ready when a month ends.</p>')}
$('wrList').addEventListener('click',e=>{const b=e.target.closest('[data-wrid]');if(b)wrOpen(b.dataset.wrid)});
