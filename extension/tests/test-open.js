// A reading page opened from Immersion with the extension here: the app's timer stays off, and the extension's time comes in under the page's name.
// Run: node extension/tests/test-open.js
const {world,ok,nap,R}=require('./world.js'),{JSDOM}=require('jsdom');
const TXT='<p>'+'これはにほんごのながいぶんしょうです。まいにちすこしずつよみます。'.repeat(5)+'</p>';
// A page with read.js in it, and a clock of its own: every tick is one second.
async function page(W,url,html=TXT){const S={focus:true,hidden:false},d=new JSDOM(`<!doctype html><html><body>${html}</body></html>`,{url,runScripts:'outside-only'}),w=d.window;let tick=null;
  w.Date=class extends Date{constructor(...a){super(...(a.length?a:[W.now]))}static now(){return W.now}};w.setInterval=f=>{tick=f;return 1};w.clearInterval=()=>{tick=null};
  Object.defineProperty(w.document,'hidden',{get:()=>S.hidden});w.document.hasFocus=()=>S.focus;
  w.chrome={runtime:{id:'x',getManifest:()=>JSON.parse(R('manifest.json')),sendMessage:m=>W.send(m)},storage:W.worker.chrome.storage};w.eval(R('scripts.js')+'\n'+R('read.js'));
  S.run=async(n,act=20)=>{for(let i=0;i<n;i++){if(act&&i%act===0)w.dispatchEvent(new w.Event('scroll'));W.now+=1000;if(tick)tick();if(i%30===29)await nap(8)}await nap(60)};
  S.leave=async()=>{w.dispatchEvent(new w.Event('pagehide'));tick=null;await nap(60)};await nap(30);return S}
const Y='https://yomujp.com/n1_yukionna/',Y2='https://yomujp.com/n1_naraken/';
async function setup(o={}){const W=world(o.store);W.now=Date.now();const A=await W.app(o.app||{});A.opened=[];A.w.open=u=>{A.opened.push(u);return null};await nap(300);
  A.ses=()=>A.e(`JSON.stringify((st.ss||[]).map(s=>[s[3],s[4],s[5],s[6],s[9]]))`);A.day=()=>A.e('dayV(key(today()))[2]');A.go=(u,n,c=2)=>A.e(`outOpen(${JSON.stringify(u)},${c},${JSON.stringify(n)})`);A.note=()=>A.$('#banner').textContent;A.op=()=>JSON.parse(A.w.localStorage.getItem('tsumiage-v1-exop')||'[]');return{W,A}}
const until=async f=>{for(let i=0;i<200;i++){if(f())return true;await nap(20)}return false};
const X={
  async name(){const{W,A}=await setup();A.go(Y,'雪女');ok(A.opened[0]===Y&&!A.e('st.timer')&&A.$('#runBar').hidden,'opened, and the app\'s timer is off');ok(/extension counts your reading there, and it saves by itself/.test(A.note()),'the note: '+A.note());
    const P=await page(W,Y);await P.run(600);P.focus=false;await P.run(300);P.focus=true;P.hidden=true;await P.run(300);P.hidden=false;await P.leave();await until(()=>A.day()>=10);
    ok(A.day()===10&&A.ses()===JSON.stringify([[2,10,'雪女','yomujp.com','']]),'10 min reading, 10 min in another window or tab: 10 min of Reading, once, as 雪女: '+A.ses());
    A.go(Y2,'奈良県');const Q=await page(W,Y2);await Q.run(300);await Q.leave();await until(()=>A.day()>=15);ok(A.day()===15&&A.ses()===JSON.stringify([[2,10,'雪女','yomujp.com',''],[2,5,'奈良県','yomujp.com','']]),'the next article in the same sitting has its own name: '+A.ses());
    W.now+=40*60e3;const Z=await page(W,'https://yomujp.com/other/');await Z.run(120);await Z.leave();await until(()=>A.day()>=17);ok(/\[2,2,"yomujp.com","yomujp.com",""\]/.test(A.ses()),'opened by hand 40 min later: the site\'s name: '+A.ses());
    ok(A.e(`(st.ss||[]).reduce((a,s)=>a+s[4],0)`)===A.day(),'History and the day agree');ok(!W.errors.length,'no errors')},
  async title(){const{W,A}=await setup({app:{st:{days:[],bc:[{t:'くまクマ熊ベアー (web novel)',y:'Novel',min:3},{t:'Yotsuba',y:'Manga',min:0}],finished:[]}}});A.go('https://ncode.syosetu.com/n4185ci/','くまクマ熊ベアー (web novel)');const P=await page(W,'https://ncode.syosetu.com/n4185ci/1/');await P.run(180);await P.leave();await until(()=>A.day()>=3);
    ok(A.e('st.bc[0].min')===6&&A.e('st.bc[1].min')===0,'a page whose name is a title in Now counts toward it')},
  async nhk(){const{W,A}=await setup();A.go('https://www3.nhk.or.jp/news/easy/','NHK News Web Easy');const P=await page(W,'https://news.web.nhk/news/easy/ne1/ne1.html');await P.run(120);await P.leave();await until(()=>A.day()>=2);ok(A.day()===2&&A.op()[0].got===1&&/NHK News Web Easy/.test(A.ses()),'NHK\'s old address goes to its new one: still the same page: '+A.ses())},
  async busy(){const{W,A}=await setup();for(const[t,n]of[[`{acc:0,start:Date.now(),cat:'2',n:'x',src:'y'}`,'running'],[`{acc:60000,start:0,cat:'2'}`,'paused']]){A.e(`st.timer=${t};save();tLoop();extTimer()`);await nap(80);A.go(Y,'雪女');const h=A.$('#osH');ok(A.e('!!st.timer')&&h&&new RegExp('timer is '+n).test(h.textContent)&&!A.op().length,'a timer already '+n+' stays the one');A.$('.lscrim')._close();
      const P=await page(W,Y);await P.run(180);await P.leave();await nap(200);ok(A.day()===0,'and the extension adds nothing');A.e('st.timer=null;save();tLoop()')}
    A.go(Y,'雪女');await nap(80);ok(W.store.tm===0,'once it\'s saved, the extension hears so at the tap');const P=await page(W,Y);await P.run(120);await P.leave();await until(()=>A.day()>=2);ok(A.day()===2,'and counts')},
  async others(){const{A}=await setup();for(const[u,c,n]of[['https://drive.google.com/file/d/abc/view',2,'a PDF in Drive'],['https://yomujp.com/x.pdf',2,'a PDF on a reading site'],['https://yomujp.com/a/',1,'a listening link'],['https://tadoku.org/japanese/book/1/',2,'Tadoku'],['https://notyomujp.com/',2,'another site']]){A.e('outNoPop=true;st.timer=null');A.go(u,'n',c);const s=A.$('.lscrim');ok(A.e('!!(st.timer&&st.timer.start)'),n+': the app\'s timer runs');if(s)s._close()}
    A.e('st.timer=null');A.go('https://www.youtube.com/channel/x','Y',1);ok(!A.e('st.timer')&&/as Listening/.test(A.note()),'YouTube as before')},
  async none(){const{A}=await setup({app:{alone:true}});A.e('outNoPop=true');A.go(Y,'雪女');ok(A.e('st.timer.n')==='雪女'&&!A.op().length,'no extension (phones too): the app\'s timer starts as before')},
  // Count reading time off in the extension: nothing comes, and coming back says so once.
  async off(){const{W,A}=await setup({store:{set:{read:false}}});A.go(Y,'雪女');const P=await page(W,Y);await P.run(300);await P.leave();ok(A.day()===0,'counting is off in the extension');const back=()=>A.w.dispatchEvent(new A.w.Event('focus'));
    back();await nap(8200);ok(!/no time/.test(A.note()),'back within 2 minutes: no note');A.w.localStorage.setItem('tsumiage-v1-exop',JSON.stringify(A.op().map(x=>Object.assign(x,{at:x.at-3e5,last:x.last-3e5}))));
    back();back();await nap(8300);ok(/The extension added no time for 雪女\./.test(A.note()),'back later: '+A.note());A.$('#banner .bna').click();await nap(400);ok(A.e('acat')===2&&A.$('#manFold').open&&!A.$('#p-today').hidden,'Add time opens on Reading');A.e('banner("")');back();await nap(8200);ok(!/no time/.test(A.note()),'said once')},
  async quiet(){const{W,A}=await setup();A.go(Y,'雪女');const P=await page(W,Y);await P.run(300);await P.leave();await until(()=>A.day()>=5);A.w.localStorage.setItem('tsumiage-v1-exop',JSON.stringify(A.op().map(x=>Object.assign(x,{at:x.at-3e5}))));A.e('banner("")');A.w.dispatchEvent(new A.w.Event('focus'));await nap(8300);ok(!/no time/.test(A.note()),'time came in: no note')},
  // The app closed while reading: the time waits, and has the name when it's opened again.
  async closed(){const{W,A}=await setup();A.go(Y,'雪女');await nap(1500);A.close();W.worker.chrome.storage.onChanged.l.length=0;const P=await page(W,Y);await P.run(420);await P.leave();const B=await W.app({});await nap(500);ok(B.e('dayV(key(today()))[2]')===7&&B.e('st.ss[0][5]')==='雪女','read with Tsumiage closed: 7 min as 雪女 when it opens')}
};
(async()=>{const only=process.argv[2];for(const k in X)if(!only||k===only){console.log(k);await X[k]()}process.exit()})().catch(e=>{console.error(e);process.exit(1)});
