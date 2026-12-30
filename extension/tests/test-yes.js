// The page that asks first (welcome.html): nothing runs on any site until its button is pressed, and everything does after. Run: node extension/tests/test-yes.js
const {world,popup,ok,nap,R}=require('./test-sites.js'),{JSDOM}=require('jsdom');
const OTH='https://www.asahi.com/a.html',M=JSON.parse(R('manifest.json'));
async function page(W){const d=new JSDOM(R('welcome.html').replace(/<script.*<\/script>/g,''),{runScripts:'outside-only',url:'https://x.test/'});d.window.chrome=W.chrome;d.window.eval(R('welcome.js'));await nap(20);
  const $=i=>d.window.document.getElementById(i);return{$,press:async()=>{$('go').click();await nap(50)}}}
(async()=>{
  ok(!('content_scripts' in M)&&M.description.length<=132,'the manifest starts nothing on any site, and its description fits the store');
  // ---- a new install ----
  let W=world(OTH,{agreed:0});W.app=1;W.update();await nap(40);
  ok(W.opened.join()==='chrome-extension://x/welcome.html'&&!Object.keys(W.reg).length&&!W.inj.length,'installed: the page opens, and nothing runs, not even on an open Tsumiage page');
  W.update();W.startup();await nap(40);ok(W.opened.length===1&&!Object.keys(W.reg).length,'updated and started again without a yes: it stays off, and the page does not open by itself again');
  let p=await popup(W);ok(!p.rows().length&&p.$('all').hidden&&/extension is off/.test(p.$('wait').textContent),'the toolbar menu says it is off and shows no switches');
  p.$('open').click();ok(W.opened.length===2,'and its button leads to the page');
  const r=await W.send({k:'siteOn',kind:'look',host:'www.asahi.com',origin:'https://www.asahi.com',tab:7});ok(!r.ok&&!Object.keys(W.reg).length,'a site cannot be turned on before the yes');
  let w=await page(W);ok(!w.$('ask').hidden&&w.$('done').hidden,'the page asks');
  W.regBad=1;await w.press();ok(!w.$('err').hidden&&!w.$('go').disabled&&!W.store.agreed,'if the browser refuses, it says so and can be pressed again');
  W.regBad=0;await w.press();const ids=Object.keys(W.reg).sort().join();
  ok(ids==='bridge,look,nf,nf-page,pl,pl-page,read,tadoku,watch,yt-embed,yt-page'&&W.store.agreed>0,'pressed: everything is registered ('+ids+')');
  ok(w.$('ask').hidden&&!w.$('done').hidden&&w.$('h').textContent==='Tsumiage is on','and the page says it is on');
  ok(W.inj.join()==='bridge.js'&&W.into===9,'an open Tsumiage page gets the bridge at once');
  ok(W.reg['yt-embed'].world==='MAIN'&&W.reg['yt-embed'].runAt==='document_start'&&W.reg.watch.allFrames&&W.reg.look.runAt==='document_idle'&&Object.values(W.reg).every(x=>x.persistAcrossSessions),'each in its place, and kept when the browser closes');
  const F=require('fs'),X=require('path');ok(Object.values(W.reg).every(x=>x.js.every(f=>F.existsSync(X.join(__dirname,'..',f)))),'every file is there');
  p=await popup(W);ok(p.rows().length>1&&!p.$('all').hidden,'the toolbar menu has its switches');
  w=await page(W);ok(w.$('ask').hidden,'opened again, the page does not ask twice');
  // ---- later ----
  W.reg={};W.update();await nap(40);ok(Object.keys(W.reg).length===11&&W.opened.length===2,'after an update it is all put back, with no page');
  W.reg={};W.startup();await nap(40);ok(Object.keys(W.reg).length===11,'and when it went missing, at the next start');
  // ---- someone who had 1.8.0 ----
  W=world(OTH,{agreed:0,looks:[{host:'www.asahi.com',origin:'https://www.asahi.com'}],q:{w:[],t:{},s:{a:{sid:'a',d:'2026-12-30',start:1,end:Date.now(),sec:600,src:'x',ch:'x',t:'x'}},p:{},r:{},out:{}}});W.perms.add('https://www.asahi.com/*');W.reg={'look-www.asahi.com':{id:'look-www.asahi.com'}};
  W.update();await nap(40);ok(!Object.keys(W.reg).length&&W.opened.length===1&&W.store.q.s.a.sec===600&&W.store.looks.length===1,'updated from 1.8.0: off until the yes, with the minutes and the added sites kept');
  w=await page(W);await w.press();ok(W.reg['look-www.asahi.com']&&Object.keys(W.reg).length===12,'and the added sites are back after it');
})();
