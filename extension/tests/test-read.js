// Reading time (read.js), the Netflix clock's hand-over rules, and the way into the app. Run: node extension/tests/test-read.js
const {world,ok,nap,until,R}=require('./world.js'),{JSDOM}=require('jsdom');
const TXT='<p>'+'これはにほんごのながいぶんしょうです。まいにちすこしずつよみます。'.repeat(5)+'</p>';
// A page with a clock of its own, so minutes pass at once: every tick is one second.
function page(W,url,html=TXT){const S={now:W.now,focus:true,hidden:false,pills:[]};
  const d=new JSDOM(`<!doctype html><html><body>${html}</body></html>`,{url,runScripts:'outside-only'}),w=d.window;let tick=null;
  w.Date=class extends Date{constructor(...a){super(...(a.length?a:[W.now]))}static now(){return W.now}};w.setInterval=f=>{tick=f;return 1};w.clearInterval=()=>{tick=null};
  Object.defineProperty(w.document,'hidden',{get:()=>S.hidden});w.document.hasFocus=()=>S.focus;
  const sh=w.Element.prototype.attachShadow;w.Element.prototype.attachShadow=function(){return S.root=sh.call(this,{mode:'open'})};
  w.chrome={runtime:{id:'x',getManifest:()=>JSON.parse(R('manifest.json')),sendMessage:m=>W.send(m)},storage:W.worker.chrome.storage};w.eval(R('scripts.js')+'\n'+R('read.js'));
  S.w=w;S.act=(t='scroll')=>w.dispatchEvent(new w.Event(t));S.run=async(n,o={})=>{for(let i=0;i<n;i++){if(o.act&&i%o.act===0)S.act();W.now+=1000;if(tick)tick();if(i%30===29)await nap(3)}await nap(25)};
  S.text=()=>{const p=S.root.querySelector('.pill');return p.hidden?'':p.querySelector('span').textContent};S.leave=async()=>{w.dispatchEvent(new w.Event('pagehide'));tick=null;await nap(25)};return nap(25).then(()=>S)}
const kept=W=>Object.values((W.store.q||{}).s||{}),secs=W=>kept(W).reduce((a,b)=>a+b.sec,0);
const NHK='https://news.web.nhk/news/easy/ne1/ne1.html';
const mk=()=>{const W=world();W.now=new Date(2026,11,30,10,0,0).getTime();return W};
const X={
  async counts(){const W=mk(),P=await page(W,NHK);await P.run(68,{act:20});await P.run(2,{act:1});ok(P.text()==='Reading 1:10','the clock runs: '+P.text());await P.run(5);ok(P.text()==='','it goes away when nothing moves for 3 seconds');
    await P.leave();const k=kept(W);ok(k.length===1&&k[0].sec===75&&k[0].cat===2&&k[0].t==='NHK News Web Easy'&&k[0].src==='news.web.nhk','kept as Reading under the site\'s name, to the second: '+JSON.stringify(k.map(x=>[x.t,x.sec,x.cat])));
    const Q=await page(W,'https://news.web.nhk/news/easy/ne2/ne2.html');await Q.run(5,{act:1});ok(Q.text()==='Reading 1:20'&&(await Q.leave(),kept(W).length===1&&secs(W)===80),'the next article goes on with the same sitting');
    W.now+=31*60e3;const Z=await page(W,NHK);await Z.run(4,{act:1});ok(Z.text()==='Reading 0:04'&&(await Z.leave(),kept(W).length===2),'after more than 30 minutes, a new one')},
  async stops(){const W=mk(),P=await page(W,NHK);P.act();await P.run(400);await P.leave();ok(secs(W)>=119&&secs(W)<=121,'left open: it stops 2 minutes after the last move ('+secs(W)+' s)');
    const a=secs(W),B=await page(W,NHK);B.focus=false;await B.run(20,{act:5});B.focus=true;B.hidden=true;await B.run(20,{act:5});B.hidden=false;ok((await B.leave(),secs(W)===a),'another window or tab in front: not counted');
    const V=await page(W,NHK,TXT+'<video></video>');const v=V.w.document.querySelector('video');let play=true;for(const[k,f]of Object.entries({paused:()=>!play,ended:()=>false,muted:()=>false,readyState:()=>4}))Object.defineProperty(v,k,{get:f});
    await V.run(20,{act:5});play=false;await V.run(10,{act:5});await V.leave();ok(secs(W)===a+10,'a video playing on the page: not counted as reading')},
  async other(){const W=mk(),L=W.worker.chrome.storage.local;let P=await page(W,NHK,'<p>Short. すこしだけ。</p>');await P.run(20,{act:5});await P.leave();ok(!secs(W),'hardly any Japanese on the page: not counted');
    P=await page(W,'https://www.asahi.com/a.html');await P.run(20,{act:5});await P.leave();ok(!secs(W),'a site nobody turned on: not counted');
    await L.set({looks:[{host:'www.asahi.com',origin:'https://www.asahi.com'}]});P=await page(W,'https://www.asahi.com/a.html');await P.run(20,{act:5});await P.leave();ok(kept(W).length===1&&kept(W)[0].t==='asahi.com','a site with lookups turned on: counted under its address');
    const a=secs(W);P=await page(W,NHK);await P.run(5,{act:5});await L.set({set:{read:false}});await nap(20);await P.run(20,{act:5});ok(P.text()===''&&(await P.leave(),secs(W)===a+5),'Count reading time off: it stops at once and keeps what was read')},
  async timer(){const W=mk(),P=await page(W,NHK);W.now=Date.now();await W.send({k:'timer',on:true});await nap(20);await P.run(30,{act:5});ok(P.text()===''&&!secs(W),"Tsumiage's own timer is in use: not counted");
    await W.send({k:'timer',on:false});await nap(20);await P.run(10,{act:5});await P.leave();ok(secs(W)===10,'the timer is saved: it counts again');
    await W.send({k:'timer',on:true});W.now+=7*3600e3;const Q=await page(W,NHK);await Q.run(10,{act:5});await Q.leave();ok(secs(W)===20,'a timer nobody has heard from for 6 hours does not block it for good')},
  async app(){const W=mk();W.now=Date.now()-20*60e3;const P=await page(W,NHK);await P.run(185,{act:20});await P.leave();
    const d=new Date(W.now),dk=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');await W.send({k:'watch',p:{sid:'nf1',d:dk,start:W.now-300e3,end:W.now,sec:300,src:'Netflix',ch:'Midnight Diner',name:'Midnight Diner',t:'Midnight Diner',lang:'ja'}});
    const old=await W.send({k:'take'});ok(old.s.length===1&&old.s[0].src==='Netflix'&&kept(W).some(x=>x.cat===2&&x.sec===185),'an older app gets the video time only; reading waits');await W.send({k:'ack',tok:old.tok});
    await W.send({k:'watch',p:{sid:'nf2',d:dk,start:W.now-120e3,end:W.now,sec:120,src:'Netflix',ch:'Midnight Diner',name:'Midnight Diner',t:'Midnight Diner',lang:'ja'}});
    const A=await W.app(),day=()=>JSON.parse(JSON.stringify(A.e(`st.days.find(r=>r[0]==='${dk}')||[]`)));await until(()=>day()[3]>=3,6000);const r=day();
    ok(r[2]===2&&r[3]===3&&!r[1],'in the app: 3 min of Reading and 2 of Listening, each on its own ('+JSON.stringify(r)+')');
    const ss=JSON.parse(JSON.stringify(A.e('st.ss')));ok(ss.some(x=>x[3]===2&&x[4]===3&&x[5]==='NHK News Web Easy')&&ss.some(x=>x[3]===1&&x[4]===2&&x[5]==='Midnight Diner'),'both in History, with their names');
    console.log('  note:',A.$('.svnote')&&A.$('.svnote').textContent);await nap(300);A.bridge();await nap(1500);ok(day()[3]===3&&day()[2]===2,'handed over once, also when the bridge starts again');
    ok(!+W.store.tm,'no timer running in the app');A.e("st.timer={acc:0,start:Date.now(),cat:'2',n:'x'}");await until(()=>+W.store.tm,6000);ok(+W.store.tm>0,'the app says when its own timer starts');A.e('st.timer=null');await until(()=>!+W.store.tm,6000);ok(!+W.store.tm,'and when it is done');A.close()}};
Promise.all(Object.entries(X).map(([k,f])=>f().catch(e=>ok(false,k+' '+(e&&e.stack||e))))).then(()=>process.exit());
