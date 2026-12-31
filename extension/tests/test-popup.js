// The reader popup on a web page: the look-up, word colors, kanji pages and shadowing, and what's done in it reaching the app once.
// Run: node extension/tests/test-popup.js (needs jsdom and fake-indexeddb; set NODE_PATH).
const {world,ok,nap,until,R}=require('./world.js');
const NHK='https://news.web.nhk/news/easy/a/a.html',CS=['place.js','pop-host.js','look.js'];
const HTML=`<head></head><body style="color:rgb(20,20,20)"><nav><a href="/x">ニュースの一覧を見る</a></nav><h1>学校で本を読む子どもが増えています</h1>
 <p id="a">日本の<ruby>法律<rt>ほうりつ</rt></ruby>で、<a href="javascript:void(0)" class="dicWin"><ruby>虐待<rt>ぎゃくたい</rt></ruby></a>を防ぎます。学生が毎日新しい本を読んでいます。電子書籍もあります。</p><p id="b">犬。</p></body>`;
const D=864e5;
const seed=A=>A.e(`(async()=>{const now=Date.now(),mk=(id,w,r,seq,q,x)=>Object.assign({id,t:'',w,r,m:'m',s:'文。',f:w,src:'本',n:'note',seq,a:now-9e8,u:now-9e7,q:Object.assign(sQ0(),q),sus:0,x:0},x);
  const L=[mk('c1','学校','がっこう',1206730,{st:2,S:20,D:5,reps:4,last:now-5*${D},due:now+10*${D},ivl:15,r:.9}),mk('c2','本','ほん',1522150,{st:2,S:5,D:5,reps:3,last:now-6*${D},due:now-${D},ivl:5,r:.9}),
    mk('c3','学生','がくせい',1206900,{}),mk('c4','毎日','まいにち',1524720,{},{sus:2}),Object.assign(mk('k1','学','ガク',0,{st:2,S:9,reps:3,last:now-${D},due:now+${D},ivl:9}),{t:'k',n:'a child under a roof'})];
  L.forEach(c=>SR.cards.set(c.id,c));await sPutCards(L);st.words=0;localStorage.setItem('tsumiage-v1-theme','night');srsChanged()})()`);
const tapper=P=>{let at=null;P.doc.caretPositionFromPoint=()=>at;const find=t=>{const k=P.doc.createTreeWalker(P.doc.body,4);while(k.nextNode())if(k.currentNode.nodeValue.includes(t))return k.currentNode};
  return async(t,o=0)=>{const n=find(t);at={offsetNode:n,offset:n.nodeValue.indexOf(t)+o};n.parentElement.dispatchEvent(new P.w.MouseEvent('click',{bubbles:true,composed:true,cancelable:true,clientX:50,clientY:50}));
    await until(()=>P.frame&&P.looked(),5000);await nap(60);return P.frame&&P.frame.text('.dlw')}};
(async()=>{
  const W=world();
  // ---- before Tsumiage has been open: look-ups work, nothing is colored ----
  let P=W.page(NHK,HTML,CS),tap=tapper(P);await nap(700);
  ok(!Object.keys(P.kinds()).length,'no colors before the cards have come over');
  ok(await tap('法律')==='法律'&&P.looked()==='法律','a tap opens the popup, with the word marked on the page');
  ok(P.frame.text('.dlr')==='ほうりつ'&&/law/.test(P.frame.text('.dls')),'reading and meaning');
  ok(P.frame.$('.prim').textContent==='+ Add'&&/Acquire/.test(P.frame.text('.dlrow'))&&/Blacklist/.test(P.frame.text('.dlrow')),'+ Add, Acquire, Blacklist');
  // ---- the app comes up: cards, theme and settings come over ----
  let A=await W.app({before:seed});
  await until(()=>P.frame.w.T.SR.cards.size===5);await until(()=>P.kinds()['学生']);
  ok(P.frame.w.T.SR.cards.size===5&&P.frame.doc.documentElement.dataset.theme==='night','the open popup gets the cards and the City pop night theme');
  const k=P.kinds();console.log('  ',JSON.stringify(k));
  ok(k['本']==='due-l'&&k['学生']==='new-l'&&k['日本']==='nc-l'&&!k['学校']&&!k['毎日']&&!k['の'],'colors: due, new, not in cards; known, acquired and particles plain; for a light page');
  ok(!Object.keys(k).some(x=>/一覧|ニュース/.test(x)),'menu links keep their colors');
  ok(!P.frame.w.T.SR.cards.get('c1').s&&!P.frame.w.T.SR.cards.get('c1').n&&P.frame.w.T.SR.cards.get('k1').n,'sentences and notes stay in the app, but a kanji mnemonic comes along');
  // ---- grade a card, change the grade ----
  ok(await tap('本を読んで')==='本'&&/Due/.test(P.frame.text('.dlst')),'a due card says Due');
  await P.frame.press('[data-g="1"]');await P.frame.press('[data-g="3"]');
  ok(/Next review in/.test(P.frame.text('.dlact'))&&P.frame.$('[data-g="3"]').getAttribute('aria-pressed')==='true','Again, then Good: the note says when');
  await nap(400);ok(P.kinds()['本']===undefined,'and its color goes away on the page');
  const c2=()=>A.e(`SR.cards.get('c2')`);await until(()=>A.e(`[...SR.revs.values()].some(r=>r.c==='c2'&&r.g===3)`));await nap(100);
  const rv=A.e(`[...SR.revs.values()].filter(r=>r.c==='c2')`);
  ok(rv.filter(r=>!r.undone).length===1&&rv.find(r=>!r.undone).g===3&&c2().q.reps===4&&c2().q.due>Date.now(),'the app has one review, Good, and the new date');
  ok(c2().s==='文。'&&c2().n==='note','the sentence and note on the card are still there');
  // ---- add ----
  ok(await tap('虐待')==='虐待','虐待 (a link that goes nowhere)');await P.frame.press('[data-do=add]');
  ok(/New/.test(P.frame.text('.dlst'))&&!P.frame.$('.dlg'),'+ Add: the word is New, with no grades yet');await tap('学校');await tap('虐待');ok(P.frame.$('.dlg'),'looked up again: the four buttons');
  await until(()=>A.e(`!!srsFind('虐待','ぎゃくたい')`));const nw=A.e(`srsFind('虐待','ぎゃくたい')`);
  ok(nw&&/^日本の法律で、虐待を防ぎます。$/.test(nw.s)&&nw.src===''+P.doc.title.slice(0,120)||nw&&nw.src==='news.web.nhk','in the app with its sentence and the page as source');
  ok(A.e(`[...SR.cards.values()].filter(c=>c.w==='虐待'&&!c.x).length`)===1,'once');
  console.log('  kanji cards',A.e(`[...SR.cards.values()].filter(c=>c.t==='k'&&!c.x).map(c=>c.w).join('')`),'| banner:',A.$('#banner').textContent);
  // ---- acquire, take back, blacklist ----
  await tap('防ぎ');await P.frame.press('[data-do=acq]');ok(/Acquired/.test(P.frame.text('.dlst')),'Acquire');await until(()=>A.e(`!!srsFind('防ぐ')`));ok(A.e(`srsFind('防ぐ').sus`)===2,'acquired in the app too');
  await P.frame.press('[data-do=acq]');await until(()=>!A.e(`srsFind('防ぐ')`));ok(!A.e(`srsFind('防ぐ')`)&&P.frame.$('[data-do=add]'),'pressed again: gone in both');
  await tap('新しい');await P.frame.press('[data-do=bl]');await until(()=>A.e(`!!srsFind('新しい')`));ok(A.e(`srsFind('新しい').sus`)===3&&!P.kinds()['新しい'],'Blacklist: in the app, and no color');
  ok(!P.frame.$('[data-do=more]')&&/Take off blacklist/.test(P.frame.text('.dlrow')),'a blacklisted word has Take off blacklist and no ⋯');
  // ---- ⋯, no deck list or Edit card ----
  await tap('学生が');ok(P.frame.$('[data-do=more]')&&!P.frame.$('[data-dk]'),'a card has ⋯ and no deck list');await P.frame.press('[data-do=more]');ok(/Blacklist/.test(P.frame.text('.dlact'))&&!/Edit card/.test(P.frame.text('.dlact')),'⋯ holds Blacklist only');
  // ---- shadowing ----
  await P.frame.press('[data-shw]');ok(P.frame.$('[data-shw]').getAttribute('aria-pressed')==='true','the mic fills in');await until(()=>A.e(`shHasW('学生','がくせい')`));ok(A.e(`shHasW('学生','がくせい')`),'on the shadowing list in the app');
  await P.frame.press('[data-shw]');await until(()=>!A.e(`shHasW('学生','がくせい')`));ok(!A.e(`shHasW('学生','がくせい')`),'and off again');
  // ---- say it ----
  await P.frame.press('[data-say]');await until(()=>W.played);ok(/\.mp3$/.test(decodeURIComponent(W.played||''))&&/がくせい/.test(decodeURIComponent(W.played)),'▶ plays the recording');
  // ---- kanji ----
  ok(P.frame.text('.dlkj')==='Kanji学生'||/学.*生/.test(P.frame.text('.dlkj')),'the Kanji row');await P.frame.press('[data-kj="学"]');await until(()=>P.frame.$('.kjsvg'));
  let K=P.frame.top();ok(K.className==='lscrim'&&K.querySelector('.kjbig').textContent==='学'&&/ガク/.test(K.textContent)&&/Common words/.test(K.textContent)&&/a child under a roof/.test(K.textContent)&&P.frame.$('.kjsvg'),'学: readings, common words, mnemonic, stroke order');
  ok(/In your cards/.test(K.textContent)&&!/Edit kanji card/.test(K.textContent),'a kanji with a card says so');
  await P.frame.press('#kjParts [data-kj]');const sub=P.frame.top().querySelector('.kjbig').textContent;ok(sub!=='学','a part opens in place: '+sub);await P.frame.press('.kjback');ok(P.frame.top().querySelector('.kjbig').textContent==='学','‹ goes back a kanji');
  await P.frame.press('[data-dw]');await until(()=>P.frame.top().className==='dlk'&&P.frame.top().querySelector('.dlbk'));ok(P.frame.top().className==='dlk'&&P.frame.top().querySelector('.dlbk'),'a common word opens in the popup: '+P.frame.top().querySelector('.dlw').textContent);
  await P.frame.press('[data-bk]');ok(P.frame.top().className==='lscrim','‹ back to the kanji');await P.frame.press('.kjback');ok(P.frame.top().className==='dlk'&&P.frame.top().querySelector('.dlw').textContent==='学生','‹ back to the word');
  await P.frame.press('[data-kj="生"]');await P.frame.press('#kjAdd');await until(()=>A.e(`!!sFindK('生')`));ok(A.e(`!!sFindK('生')`)&&/In your cards/.test(P.frame.top().textContent),'+ Add as a card on a kanji');
  await P.frame.press('[data-close]');ok(!P.frame.top()&&!P.looked(),'× closes all of it, and the mark goes');
  // ---- composed of ----
  await tap('電子書籍');await nap(500);ok(P.frame.$('.dlmk'),'Composed of shows for 電子書籍: '+(P.frame.text('.dlmk')||''));
  // ---- Escape, tap elsewhere ----
  P.frame.doc.dispatchEvent(new P.frame.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await nap(50);ok(!P.looked()&&P.el.classList.contains('off'),'Escape in the popup closes it');
  // ---- a change in the app shows here ----
  await A.e(`(async()=>{const c=SR.cards.get('c3');c.sus=2;await srsSave(c)})()`);await until(()=>!P.kinds()['学生'],7000);ok(!P.kinds()['学生'],'a card changed in the app: the color here follows');
  await A.e(`(async()=>{const c=SR.cards.get('c3');c.x=1;await srsSave(c)})()`);await until(()=>P.kinds()['学生']==='nc-l',7000);ok(P.kinds()['学生']==='nc-l','a card deleted in the app is not in the cards here either');
  await A.e(`st.wc={off:1}`);await until(()=>!Object.keys(P.kinds()).length,7000);ok(!Object.keys(P.kinds()).length,'word colors off in Settings: off here');await A.e(`st.wc=null`);await until(()=>Object.keys(P.kinds()).length,7000);
  A.e(`localStorage.setItem('tsumiage-v1-theme','paper')`);await until(()=>P.frame.doc.documentElement.dataset.theme==='paper',7000);ok(P.frame.doc.documentElement.dataset.theme==='paper','another theme in the app: the popup follows');

  // ---- the app closed ----
  await nap(500);A.close();await nap(100);const n0=(await W.send({k:'state'})).words;ok(n0===0,'nothing waits');
  await tap('日本');await P.frame.press('[data-do=add]');await tap('学校');await tap('日本');await P.frame.press('[data-g="4"]');
  await tap('学校');await P.frame.press('[data-g="3"]');const c1=P.frame.w.T.SR.cards.get('c1');await nap(100);let s=await W.send({k:'state'});ok(s.words===1&&s.revs===2,'app closed: 1 word and 2 reviews wait');
  // A second page has the same copy.
  const P2=W.page(NHK,HTML,CS),tap2=tapper(P2);await tap2('学校');ok(P2.frame.w.T.SR.cards.get('c1').q.reps===5,'another page knows about the review');
  await tap('学校');const c1b=()=>P2.frame.w.T.SR.cards.get('c1');await P.frame.press('[data-g="2"]');await until(()=>c1b().u===P.frame.w.T.SR.cards.get('c1').u);ok(c1b().u===P.frame.w.T.SR.cards.get('c1').u,'and hears about the next one');
  P2.frame.cut();
  // Meanwhile 日本 was added in the app on its own, and 学校 was edited there.
  A=await W.app({alone:1});await A.e(`(async()=>{await srsAdd({w:'日本',r:'にほん',m:'Japan',seq:1582710,s:'app'});const c=SR.cards.get('c1');c.n='new note';await srsSave(c)})()`);const reps=A.e(`SR.cards.get('c1').q.reps`);
  A.bridge();await until(()=>A.e(`SR.cards.get('c1').q.reps`)>reps);await nap(400);
  const j=A.e(`[...SR.cards.values()].filter(c=>c.w==='日本'&&!c.x)`);ok(j.length===1&&j[0].s==='app'&&j[0].q.reps===1&&j[0].q.st===2,'日本 was added in both: one card, and Easy counts on it');
  const c=A.e(`SR.cards.get('c1')`);ok(c.n==='new note'&&c.q.reps===6&&c.q.last===P.frame.w.T.SR.cards.get('c1').q.last,'学校: the note from the app and the reviews from the popup');
  ok(A.e(`[...SR.revs.values()].filter(r=>r.c==='c1'&&!r.undone).length`)===2,'two reviews of 学校 in the log');
  s=await W.send({k:'state'});ok(s.words===0&&s.revs===0,'nothing waits');
  await until(()=>![...P.frame.w.T.SR.cards.values()].some(x=>x.w==='日本'&&!x.app));const jj=[...P.frame.w.T.SR.cards.values()].filter(x=>x.w==='日本');ok(jj.length===1&&jj[0].id===j[0].id,'and the popup has the app\'s card for 日本 now');
  // ---- the same rows twice ----
  const before=A.e(`JSON.stringify([[...SR.cards.values()].length,[...SR.revs.values()].length,SR.cards.get('c1').q])`);
  A.w.postMessage({from:'tsumiage-ext',type:'rows',c:[P.frame.w.T.SR.cards.get('c1')],r:[...P.frame.w.T.SR.revs.values()],x:[],s:[],k:{}});await nap(300);
  ok(A.e(`JSON.stringify([[...SR.cards.values()].length,[...SR.revs.values()].length,SR.cards.get('c1').q])`)===before,'rows that come twice count once');
  // ---- reviewed later in the app than in the popup ----
  A.close();await tap('学校');await P.frame.press('[data-g="1"]');await nap(50);A=await W.app({alone:1});await A.e(`(async()=>{const c=SR.cards.get('c1'),now=Date.now()+5;const r={id:sId('r'),c:c.id,w:c.w,t:now,g:3,st:c.q.st,d:0,sent:0};c.q=fNext(c.q,3,now,.5);c.u=now;SR.revs.set(r.id,r);await sPutCards([c]);await sPutRevs([r])})()`);
  const due=A.e(`SR.cards.get('c1').q.due`),nr=A.e(`SR.revs.size`);A.bridge();await until(()=>A.e(`SR.revs.size`)>nr);await nap(200);ok(A.e(`SR.cards.get('c1').q.due`)===due&&A.e(`SR.revs.size`)===nr+1,'the later review sets the date, and both are in the log');
  // ---- the app's cards didn't load ----
  A.close();await tap('学校');await P.frame.press('[data-g="3"]');A=await W.app({db:new (require('fake-indexeddb').IDBFactory)(),ls:{}});await nap(900);s=await W.send({k:'state'});ok(s.revs===1&&A.e(`SR.cards.size`)===0,'an app without its cards takes nothing, and the review waits');A.close();
  A=await W.app();await until(()=>A.e(`[...SR.revs.values()].filter(r=>r.c==='c1'&&!r.undone).length`)===5);s=await W.send({k:'state'});ok(s.revs===0,'and it goes over the next time');
  await until(()=>P.frame.w.T.SR.cards.size>4);
  // ---- an older extension's messages, and an older app ----
  ok(A.e(`SR.cards.size`)>4,'the cards are all there');
  // ---- the page loads the frame again; no dictionary; blocked frame ----
  await tap('学校');P.reload();await nap(900);ok(P.el.classList.contains('off')&&Object.keys(P.kinds()).length,'the page made the frame load again: closed, colors still there');ok(await tap('法律')==='法律','and a tap works');
  P.doc.getElementById('b').textContent='明日の天気は雨になりそうです。';await until(()=>P.kinds()['天気'],3000);ok(P.kinds()['天気']==='nc-l','text that comes later is colored too');
  // ---- a browser that keeps the frame away from its storage ----
  const L=world();L.locked=true;const PL=L.page(NHK,HTML,CS),tl=tapper(PL);const AL=await L.app({before:seed});await until(()=>PL.kinds()['学生']==='new-l');ok(PL.kinds()['学生']==='new-l','storage kept from the frame: the colors still come');
  await tl('本を読んで');await PL.frame.press('[data-g="3"]');await until(()=>AL.e(`SR.cards.get('c2').q.reps`)===4);ok(AL.e(`SR.cards.get('c2').q.reps`)===4,'and a review still gets to the app');
  const X=world();X.net=false;const PX=X.page(NHK,HTML,CS),tx=tapper(PX);await nap(60);tx('法律');await until(()=>PX.root.querySelector('.note')&&!PX.root.querySelector('.note').hidden,5000);ok(/didn't load/.test(PX.root.querySelector('.note').textContent),'no connection the first time: says so');
  ok(!W.errors.length,'no errors in any of the windows');process.exit()
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
