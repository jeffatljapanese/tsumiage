// The toolbar popup, turning a site on (also when the browser closes the popup while it asks), and tap lookups on a
// page marked up like NHK News Web Easy. Run: node extension/tests/test-sites.js (needs jsdom and fake-indexeddb; set NODE_PATH).
const X=require('./world.js'),{JSDOM}=require('jsdom'),fs=require('fs'),path=require('path'),vm=require('vm');
const E=path.join(__dirname,'..'),R=f=>fs.readFileSync(path.join(E,f),'utf8'),nap=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const J=x=>x===undefined?x:JSON.parse(JSON.stringify(x));
// agreed: the student has said yes on welcome.html (test-yes.js is about what happens before that).
function world(url,store={}){if(!('agreed' in store))store.agreed=1;
  const L=[],W={store,reg:{},perms:new Set(),inj:[],ask:null,scriptOk:true,L,opened:[]};let onMsg,onAdd;const onInst=[],onUp=[];
  const local={get:async k=>{const o={};for(const x of [].concat(k))if(x in store)o[x]=J(store[x]);return o},
    set:async o=>{const c={};for(const[k,v]of Object.entries(o)){store[k]=J(v);c[k]={newValue:J(v)}}L.forEach(f=>f(c,'local'))},remove:async k=>{delete store[k]}};
  const send=m=>new Promise(r=>{if(!onMsg(J(m),{id:'x'},v=>r(J(v))))r(null)});
  W.chrome={runtime:{id:'x',getURL:f=>'chrome-extension://x/'+f,sendMessage:send,onMessage:{addListener:f=>onMsg=f},onInstalled:{addListener:f=>onInst.push(f)},onStartup:{addListener:f=>onUp.push(f)}},storage:{local,onChanged:{addListener:f=>L.push(f)}},
    tabs:{query:async o=>o.url?(W.app?[{id:9}]:[]):[{id:7,url}],create(o){W.opened.push(o.url)},onRemoved:{addListener(){}}},
    permissions:{contains:async o=>W.perms.has(o.origins[0]),remove:async o=>W.perms.delete(o.origins[0]),onAdded:{addListener:f=>onAdd=f},
      request:o=>W.ask(o.origins[0],()=>{W.perms.add(o.origins[0]);onAdd({origins:o.origins})})},
    offscreen:{},scripting:{getRegisteredContentScripts:async()=>Object.values(W.reg),unregisterContentScripts:async o=>{for(const i of o.ids)if(!W.reg[i])throw Error('none');for(const i of o.ids)delete W.reg[i]},registerContentScripts:async a=>{if(W.regBad)throw Error('no');for(const x of a)if(W.reg[x.id])throw Error('Duplicate script ID');for(const x of a)W.reg[x.id]=J(x)},
      executeScript:async o=>{if(!W.scriptOk)throw Error('no');if(o.func)return[{result:W.inj.length>0}];W.inj.push(o.files);W.into=o.target.tabId;return[{}]}}};
  W.fetch=async u=>{const f=path.join(E,'..',new URL(u).pathname);return{ok:W.net!==false&&fs.existsSync(f),status:404,json:async()=>JSON.parse(fs.readFileSync(f,'utf8'))}};
  const c={chrome:W.chrome,fetch:W.fetch,indexedDB:new X.FDB.IDBFactory(),IDBRequest:X.FDB.IDBRequest,setTimeout,console,URL,importScripts:(...l)=>l.forEach(f=>vm.runInContext(R(f),c))};c.self=c;vm.createContext(c);vm.runInContext(R('background.js'),c);
  W.update=()=>onInst.forEach(f=>f({reason:'update'}));W.startup=()=>onUp.forEach(f=>f());W.send=send;return W}
async function popup(W){const d=new JSDOM(R('popup.html').replace(/<script.*<\/script>/g,''),{runScripts:'outside-only',url:'https://x.test/'});d.window.chrome=W.chrome;d.window.eval(R('scripts.js')+'\n'+R('popup.js'));await nap(30);
  const $=id=>d.window.document.getElementById(id);
  return{$,d,flip:async(id,v)=>{$(id).checked=v;$(id).dispatchEvent(new d.window.Event('change'));await nap(40)},rows:()=>[...d.window.document.querySelectorAll('main>.row,#nf>.row')].filter(r=>!r.closest('[hidden]')).map(r=>r.textContent.trim())}}
const NHK='https://news.web.nhk/news/easy/a/a.html',OTH='https://www.asahi.com/a.html',O='https://www.asahi.com/*';
if(require.main!==module)module.exports={world,popup,ok,nap,R,E};else (async()=>{
  // ---- the menu, by page ----
  let W=world(NHK,{copyAt:1}),p=await popup(W);
  ok(p.rows().join('|')==='Tap words to look them up|Count video as Listening|Count reading time'&&p.$('read').checked&&p.$('here').textContent==='news.web.nhk','NHK: its three switches');
  ok(p.$('lkHere').checked&&!p.$('ctHere').checked&&p.$('wait').hidden,'an Immersion website: lookups on from the start, nothing waiting');
  await p.flip('lkHere',false);ok(W.store.lookOff[0]==='news.web.nhk'&&!p.$('lkHere').checked,'and it can be turned off');await p.flip('lkHere',true);ok(!W.store.lookOff.length&&!W.perms.size,'and on again, with no question from the browser');
  p=await popup(world('https://ncode.syosetu.com/n4185ci/'));ok(p.$('lkHere').checked,'a page under a listed site too');
  p=await popup(world('https://notnote.com/'));ok(!p.$('lkHere').checked,'a site whose name only ends alike is not listed');
  W=world(NHK,{looks:[{host:'news.web.nhk',origin:'https://news.web.nhk'}]});W.update();await nap(30);ok(!W.store.looks.length,'turned on by hand before: the update moves it to the list');
  W=world(NHK);p=await popup(W);ok(!p.$('wait').hidden&&/cards aren't here yet/.test(p.$('wait').textContent)&&p.$('open'),'no copy of the cards yet: the menu says so');
  W=world(NHK);W.app=1;W.update();await nap(30);ok(W.into===9&&W.inj.join()==='bridge.js','Tsumiage open during the update: its page gets the bridge');
  W=world(OTH);p=await popup(W);ok(!p.$('lkHere').checked&&p.$('rdRow').hidden,'any other site starts off');
  // ---- turning lookups on ----
  W.ask=async(o,yes)=>{yes();return true};await p.flip('lkHere',true);
  ok(W.reg['look-www.asahi.com']&&W.store.looks.length===1&&W.inj.length===1&&p.$('lkHere').checked&&!p.$('rdRow').hidden&&p.$('tip').hidden,'allowed with the popup open: on, put in the page once');
  await p.flip('lkHere',false);ok(!W.store.looks.length&&!W.reg['look-www.asahi.com']&&!W.perms.size,'off: gone, and the permission is given back');
  W=world(OTH);p=await popup(W);W.ask=(o,yes)=>{setTimeout(yes,20);return new Promise(()=>{})};await p.flip('lkHere',true);await nap(60);
  ok(W.reg['look-www.asahi.com']&&W.store.looks.length===1&&W.inj.length===1&&!W.store.ask,'the browser closes the popup while it asks: still on');
  W=world(OTH);p=await popup(W);W.ask=async()=>false;await p.flip('lkHere',true);ok(!p.$('lkHere').checked&&!W.store.looks&&!W.store.ask,'refused: stays off');
  W=world(OTH);p=await popup(W);W.ask=async(o,yes)=>{yes();return true};W.scriptOk=false;await p.flip('lkHere',true);ok(p.$('tip').textContent==='Reload the page to start.','page refuses the script: says to reload');
  // ---- both switches share the permission; update; Remove ----
  W=world(OTH);p=await popup(W);W.ask=async(o,yes)=>{yes();return true};await p.flip('lkHere',true);await p.flip('ctHere',true);await p.flip('ctHere',false);
  ok(W.perms.has(O)&&W.reg['look-www.asahi.com']&&!W.reg['site-www.asahi.com'],'count off keeps the permission lookups use');
  W.reg={};W.store.set={log:false};W.update();await nap(30);ok(W.reg['look-www.asahi.com'],'after an update the site is put back');
  ok(W.store.set.yt===false&&W.store.set.tw===false,'an old "count nothing" becomes each site off');
  p=await popup(W);p.d.window.document.querySelector('[data-kind=look]').click();await nap(40);ok(!W.store.looks.length&&!p.$('lkHere').checked,'Remove under All settings turns it off');
  // ---- other pages ----
  p=await popup(world('https://www.netflix.com/watch/1'));ok(p.rows().join('|')==='Tap words to look them up|Furigana|Pause on tap|Pause while I point at the subtitles|Count video as Listening','Netflix: its five switches');
  // Prime Video, Disney+, Hulu and HBO Max: the switch is for the show that's playing.
  W=world('https://www.hulu.com/watch/1');W.chrome.tabs.sendMessage=async(id,m)=>m.k==='show'?{key:'Hulu|Shōgun',name:'Shōgun'}:null;p=await popup(W);
  ok(p.rows().join('|')==='Tap words to look them up|Furigana|Pause on tap|Pause while I point at the subtitles|Count Shōgun as Listening'&&p.$('here').textContent==='Hulu'&&!p.$('ctHere').checked,'Hulu: the same switches, with the show by name');
  await p.flip('ctHere',true);ok(W.store.ans['Hulu|Shōgun'].ja===1&&p.$('ctHere').checked,'counted from the menu');await p.flip('ctHere',false);ok(W.store.ans['Hulu|Shōgun'].ja===0,'and not');
  W=world('https://www.hulu.com/hub/home');W.chrome.tabs.sendMessage=async()=>{throw Error('no receiver')};p=await popup(W);ok(p.rows().length===4,'nothing playing: no switch for a show');
  W=world('https://www.hulu.com/watch/1',{sites:[{host:'www.hulu.com',origin:'https://www.hulu.com'}]});p=await popup(W);ok(p.$('ctHere').checked&&p.rows()[4]==='Count video as Listening','added by hand before: it keeps that switch');
  p=await popup(world('https://www.amazon.com/dp/B0'));ok(p.rows().length===2&&!p.$('lkRow').hidden,"Amazon's shop is like any other site");p=await popup(world('https://www.amazon.com/gp/video/detail/B0'));ok(p.$('here').textContent==='Prime Video','its video pages are Prime Video');
  W=world('https://www.youtube.com/watch?v=1');p=await popup(W);await p.flip('ctHere',false);ok(W.store.set.yt===false&&!p.$('yt').checked&&W.store.set.log,'YouTube: its switch, the same one as under All settings');
  p=await popup(world('chrome://extensions/'));ok(!p.rows().length&&!p.$('tip').hidden,'not a web page: one line');
  W=world(OTH);W.store.q={w:[{id:'a',w:'犬',r:'いぬ'}],t:{},s:{},p:{},r:{},out:{},last:0,lastN:''};p=await popup(W);ok(!p.$('wait').hidden&&/1 word will/.test(p.$('wait').textContent),'a waiting word shows');

  // ---- lookups on a page marked up like NHK Easy ----
  const Z=X.world(),until=X.until,P=Z.page(NHK,`<body><div class="tools"><a href="#" id="tog">漢字の読み方を消す</a><a href="javascript:void(0)" id="aud">ニュースを聞く</a></div>
   <div id="js-article-body"><p><span class="colorL">日本</span>の<ruby>法律<rt>ほうりつ</rt></ruby>で、<a href="javascript:void(0)" class="dicWin" id="w"><ruby><span class="under">虐待</span><rt>ぎゃくたい</rt></ruby></a>を<ruby>防<rt>ふせ</rt></ruby>ぎます。</p>
   <p><x-word><span>学校</span></x-word>で<a href="https://example.com/" id="real">学生</a>が読みます。</p></div></body>`,['place.js','pop-host.js','look.js']);
  const d=P.doc,w=P.w;let at=null;d.caretPositionFromPoint=()=>at;const host=d.getElementById('tsumiage-look');
  const find=t=>{const k=d.createTreeWalker(d.body,4);while(k.nextNode())if(k.currentNode.nodeValue.includes(t))return k.currentNode};
  const tap=async t=>{const n=find(t);at={offsetNode:n,offset:n.nodeValue.indexOf(t)};n.parentElement.dispatchEvent(new w.MouseEvent('click',{bubbles:true,composed:true,cancelable:true,clientX:50,clientY:50}));await until(()=>P.looked(),900);
    const r=P.looked()?P.frame.text('.dlw'):'';d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await nap(30);return r};
  await nap(400);ok(await tap('法律')==='法律','a word with furigana');ok(await tap('日本')==='日本','a colored name');
  ok(await tap('虐待')==='虐待','an underlined word (a link that goes nowhere)');ok(await tap('学校')==='学校','a word another extension wrapped');
  ok(await tap('学生')==='','a link that goes somewhere is left alone');ok(await tap('漢字')===''&&await tap('ニュース')==='','NHK\'s own buttons are left alone');
  d.addEventListener('click',e=>e.stopImmediatePropagation(),true);ok(await tap('法律')==='法律','another script stops the click: still looked up');
  host.remove();P.frame.cut();ok(await (async()=>{setTimeout(()=>P.reload(),20);return tap('日本')})()==='日本'&&host.isConnected,'the page dropped the popup: it comes back');
  // Text that comes in after the page has loaded, on a page that changes something all the time (and cards that are already here).
  const tick=setInterval(()=>d.body.setAttribute('data-t',d.body.appendChild(d.createElement('i')).remove()||Date.now()),50),A=await Z.app();const late=d.createElement('p');late.textContent='明日の天気は雨になりそうです。';d.body.append(late);
  await until(()=>P.kinds()['天気'],8000);clearInterval(tick);ok(P.kinds()['天気']==='nc-l','text that comes in later is colored, also when the page never stands still');A.close();
  await Z.worker.chrome.storage.local.set({lookOff:['news.web.nhk']});await nap(20);ok(await tap('法律')==='','turned off: the open page stops too');
  process.exit()
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
