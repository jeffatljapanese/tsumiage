// Words met and looked up on the websites and Netflix (look.js, netflix.js, pop.js) reaching the app's own Met records (src/met.js), with no card or review changed.
// Run: node extension/tests/test-met.js (needs jsdom and fake-indexeddb; set NODE_PATH).
const {world,ok,nap,until,R}=require('./world.js'),D=864e5;
// A bridge whose app was closed meanwhile has no window left to post to.
for(const n of ['uncaughtException','unhandledRejection'])process.on(n,e=>{if(!/location is not defined|postMessage/.test(String(e)))ok(false,'error: '+(e&&e.stack||e))});
const NHK='https://news.web.nhk/news/easy/a/a.html',CS=['place.js','pop-host.js','look.js','read.js'];
const PAGE=`<head></head><body><p id="a">学校で本を読む子どもが増えています。友達も犬も新しい本が好きです。</p><p id="b">先生は毎日学生と話します。とても楽しい時間だそうです。</p><p id="c">猫は家の中で静かに寝ています。だれも起こしません。</p><p id="d">${'これはにほんごのながいぶんしょうです。'.repeat(8)}</p></body>`;
// known, due, learning, new, acquired; a kanji card
const seed=A=>A.e(`(async()=>{const now=Date.now(),mk=(id,w,r,seq,q,x)=>Object.assign({id,t:'',w,r,m:'m',s:'',f:'',src:'本',n:'',seq,a:now-9e8,u:now-9e7,q:Object.assign(sQ0(),q),sus:0,x:0},x),kn={st:2,S:20,D:5,reps:4,last:now-5*${D},due:now+10*${D},ivl:15,r:.9};
  const L=[mk('c1','学校','がっこう',1206730,kn),mk('c2','本','ほん',1522150,{...kn,due:now-${D}}),mk('c3','学生','がくせい',1206900,{}),mk('c4','毎日','まいにち',1524720,kn,{sus:2}),mk('c5','先生','せんせい',1387990,{...kn,st:1,due:now-9}),mk('c6','猫','ねこ',1467640,kn),Object.assign(mk('k1','学','ガク',0,kn),{t:'k'})];
  L.forEach(c=>SR.cards.set(c.id,c));await sPutCards(L);const r={id:'rv1',c:'c1',w:'学校',t:now-5*${D},g:3,st:2,d:3,sent:1};SR.revs.set(r.id,r);await sPutRevs([r]);srsChanged()})()`);
const snap=A=>A.e(`JSON.stringify([[...SR.cards.values()].map(c=>[c.id,c.u,c.q,c.sus]),[...SR.revs.values()]])`);
const met=async A=>{const o={};for(const [k,m,l] of JSON.parse(await A.e('mtAll().then(a=>JSON.stringify(a))')))o[k.slice(11)]=[m,l];return o};
const wait=async W=>{const f=W.frames.filter(f=>f.w.T)[W.frames.length-1];return (await f.w.T.XC.out(true)).mt.map(x=>x[0].slice(11)).sort().join()};
// The page: everything in the window's height, or only some of it. The clock on the screen runs fast.
function setup(vis){return(w,P)=>{const si=w.setInterval.bind(w);w.setInterval=(f,ms)=>si(f,ms===1000?30:ms);w.document.hasFocus=()=>P.focus!==false;P.vis=vis;
  w.Element.prototype.getBoundingClientRect=function(){const i=['a','b','c','d'].indexOf(this.id),v=P.vis.includes(this.id);return{top:v?i*50:5000,bottom:v?i*50+40:5040,height:40,left:0,right:9,width:9}}}}
const tapper=P=>{let at=null;P.doc.caretPositionFromPoint=()=>at;return async t=>{const k=P.doc.createTreeWalker(P.doc.body,4);while(k.nextNode())if(k.currentNode.nodeValue.includes(t))break;const n=k.currentNode;at={offsetNode:n,offset:n.nodeValue.indexOf(t)};
  n.parentElement.dispatchEvent(new P.w.MouseEvent('click',{bubbles:true,composed:true,cancelable:true,clientX:5,clientY:5}));await until(()=>P.frame&&P.looked()===t,5000);await nap(60);return P.frame.text('.dlw')}};
const X={
  async websites(){const W=world();let A=await W.app({before:seed});const was=snap(A);
    let P=W.page(NHK,PAGE,CS,setup(['a','b'])),tap=tapper(P);await until(()=>P.frame&&P.frame.w.T&&P.frame.w.T.SR.cards.size===7);await until(()=>P.kinds()['本']);A.close();
    await until(()=>false,900);ok(await wait(W)==='c1,c2,c5','read: known, due and learning cards count; new, acquired, kanji cards and paragraphs off the screen do not ('+await wait(W)+')');
    P.focus=false;P.vis=['c'];await nap(700);ok(await wait(W)==='c1,c2,c5','another window in front: nothing');P.focus=true;await nap(500);ok(await wait(W)==='c1,c2,c5,c6','back again, it counts ('+await wait(W)+')');
    ok(await tap('猫')==='猫'&&await tap('先生')==='先生'&&await tap('学生')==='学生','three words looked up');await nap(100);const l=(await P.frame.w.T.XC.out(true)).mt;ok(l.filter(x=>x[2]).map(x=>x[0].slice(11)).sort().join()==='c5,c6','the ones in reviews are marked as looked up');
    const s=await W.send({k:'state'});ok(!s.words&&!s.revs,'the toolbar menu does not say anything is waiting');
    A=await W.app();const got=async()=>Object.keys(await met(A)).length;for(let i=0;i<60&&await got()<4;i++)await nap(100);const m=await met(A);
    ok(Object.keys(m).sort().join()==='c1,c2,c5,c6'&&m.c1[0]>0&&!m.c1[1]&&m.c5[0]>0&&m.c5[1]>0&&m.c6[1]>0,'the app has them the next time it opens: '+JSON.stringify(m));
    ok(snap(A)===was,'no card, review or due date changed');for(let i=0;i<40&&await wait(W);i++)await nap(100);ok(await wait(W)==='','and nothing waits any more');
    // The same rows again, and an earlier time from the app.
    const day=await A.e('mtKey("c1",Date.now())'),b=JSON.stringify(m);A.w.postMessage({from:'tsumiage-ext',type:'rows',mt:[[day,m.c1[0],0],[day.slice(0,11)+'nobody',5,5],['bad',1,1],7],k:{}});await nap(300);ok(JSON.stringify(await met(A))===b,'rows that come twice, for no card, or damaged change nothing');A.close()},
  async quick(){const W=world(),A=await W.app({before:seed});const P=W.page(NHK,PAGE,CS,setup(['a']));await until(()=>P.frame&&P.frame.w.T&&P.frame.w.T.SR.cards.size===7);await nap(60);P.vis=['c'];await nap(700);const w=await met(A),o=await wait(W);ok(!/c1|c2/.test(o+Object.keys(w)),'scrolled past at once: not met ('+o+')');A.close()},
  async timer(){const W=world(),A=await W.app({before:seed});await W.send({k:'timer',on:true});const P=W.page(NHK,PAGE,CS,setup(['a']));await until(()=>P.frame&&P.frame.w.T&&P.frame.w.T.SR.cards.size===7);let m={};for(let i=0;i<120&&!m.c1;i++){await nap(100);m=await met(A)}ok(m.c1&&m.c1[0]>0,"Tsumiage's own timer running (NHK opened from Immersion): it still counts, and an open app gets it by itself");A.close()},
  async old(){const W=world(),A=await W.app({before:seed});const P=W.page(NHK,PAGE,CS,setup(['a']));await until(()=>P.frame&&P.frame.w.T&&P.frame.w.T.SR.cards.size===7&&P.kinds()['本']);A.close();P.w.document.getElementById('a').textContent+='本も学校も。';await nap(1500);
    // An app from before: it says hello v:3 and answers rows without looking at mt.
    const r=await W.send({k:'rows',met:false});ok(!r.mt.length&&!Object.keys(r.k).some(k=>k[0]==='m')&&await wait(W)==='c1,c2','an older app is not given them, so they wait');
    const f=P.frame.w.T.XC;await f.met(Array.from({length:3000},(x,i)=>({k:'2026-12-01|z'+i,m:5,l:0})));await f.put('revs',[{id:'r-late',c:'c1',g:3,t:Date.now()}]);const o=await f.out(true);ok(o.r.length===1&&o.mt.length===1499,'thousands waiting do not hold up a review')},
  async netflix(){const W=world(),A=await W.app({before:seed});let t=0,paused=false;
    const P=W.page('https://www.netflix.com/watch/81234567','<!doctype html><html><head></head><body><div class="watch-video"><video></video></div></body></html>',['page.js'],w=>{const v=w.document.querySelector('video');Object.defineProperty(v,'currentTime',{get:()=>t,set:x=>t=x});Object.defineProperty(v,'paused',{get:()=>paused});Object.defineProperty(v,'readyState',{get:()=>4});
      const pl={getMovieId:()=>81234567,getCurrentTime:()=>t*1000,getAudioTrack:()=>({bcp47:'ja'}),getTimedTextTrack:()=>({trackId:'T1',bcp47:'ja',displayName:'日本語',rawTrackType:'SUBTITLES'}),pause:()=>{paused=true},play:()=>{paused=false}};
      w.netflix={appContext:{state:{playerApp:{getAPI:()=>({videoPlayer:{getAllPlayerSessionIds:()=>['s1'],getVideoPlayerBySessionId:()=>pl},getVideoMetadataByVideoId:()=>({getCurrentVideo:()=>({getTitle:()=>'X',isEpisodic:()=>false})})}),getState:()=>({videoPlayer:{a:[{type:'timedtext',trackId:'T1',urls:[{url:'https://ipv4-c001.1.oca.nflxvideo.net/?o=1'}]}]}})}}}};w.fetch=async()=>{throw Error('cors')}});
    P.w.eval(['place.js','pop-host.js','netflix.js'].map(R).join('\n'));await nap(2600);t=.5;await until(()=>P.frame&&P.frame.w.T&&P.frame.w.T.SR.cards.size===7);await nap(600);ok(!Object.keys(await met(A)).length&&await wait(W)==='','a line that has not come yet does not count');
    t=2;let m={};for(let i=0;i<200&&!m.c2;i++){await nap(100);m=await met(A)}ok(m.c2&&m.c2[0]>0&&!m.c2[1],'a line that played: 本 is met in the app');A.close()}
};
Promise.all(Object.entries(X).filter(([k])=>!process.argv[2]||k===process.argv[2]).map(([k,f])=>f().catch(e=>ok(false,k+' '+(e&&e.stack||e))))).then(()=>process.exit());
