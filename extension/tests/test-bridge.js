// Loads the built app in jsdom, runs the extension's bridge with a mock chrome API, and checks that saved
// words and watch time from the extension land in the app (cards, Days, Titles).
const fs=require('fs'),{JSDOM,VirtualConsole}=require('jsdom');require('fake-indexeddb/auto');
const path0=require('path'),EXT=path0.resolve(__dirname,'..'),REPO=path0.resolve(__dirname,'../..');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const store={};const listeners=[];
const storage={local:{get:async k=>({[k]:store[k]&&JSON.parse(JSON.stringify(store[k]))}),set:async o=>{for(const[k,v]of Object.entries(o)){store[k]=JSON.parse(JSON.stringify(v));listeners.forEach(f=>f({[k]:{newValue:v}},'local'))}}},onChanged:{addListener:f=>listeners.push(f)}};
let bgHandler=null;const bgCtx={chrome:{runtime:{id:'ext',onMessage:{addListener:f=>bgHandler=f}},storage},indexedDB,fetch:async()=>({ok:false}),URL,JSON,Promise,console,setTimeout,Date,Math,Object,Array,String,Number,Error,Map,Set,WeakSet,IDBRequest,importScripts:(...l)=>l.forEach(f=>require('vm').runInContext(fs.readFileSync(EXT+'/'+f,'utf8'),bgCtx))};bgCtx.self=bgCtx;
require('vm').createContext(bgCtx);require('vm').runInContext(fs.readFileSync(EXT+'/background.js','utf8'),bgCtx);
const send=m=>new Promise(res=>{const r=bgHandler(m,{id:'ext'},res);if(r!==true)res(undefined)});
(async()=>{
  const today=new Date(),dk=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
  // Words that were saved with 1.4.0 and still wait after the update.
  store.q={w:[{id:'a1',w:'読む',r:'よむ',m:'to read',s:'本を読みたくなかった',f:'読みたくなかった',src:'Midnight Diner S1E3',seq:0,a:1},{id:'a2',w:'勉強',r:'べんきょう',m:'study',s:'もう勉強した？',f:'勉強',src:'Midnight Diner S1E3',seq:0,a:2}],t:{},s:{},p:{},r:{},out:{},known:['本|ほん'],last:0,lastN:''};
  await send({k:'addTime',d:dk,t:'Midnight Diner',sec:1500});await send({k:'addTime',d:'2026-12-12',t:'Other show',sec:90});await send({k:'addTime',d:dk,t:'Short',sec:40});
  console.log('  state before:',JSON.stringify(await send({k:'state'})));
  const vc=new VirtualConsole();vc.on('jsdomError',e=>{console.log('  page error:',e.message.slice(0,200))});
  const html=fs.readFileSync(REPO+'/index.html','utf8');
  // Start with one title on the Titles tab, so watch time can count toward it.
  const seed={days:[],bc:[{t:'Midnight Diner',y:'TV',v:0,r:0}],finished:[]};
  const dom=new JSDOM(html,{url:'https://tsumiage.atljapanese.com/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){w.indexedDB=indexedDB;w.IDBKeyRange=IDBKeyRange;w.localStorage.setItem('tsumiage-v1',JSON.stringify(seed));w.matchMedia=w.matchMedia||(()=>({matches:false,addEventListener(){},addListener(){}}));
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:0}):()=>{}});w.scrollTo=()=>{};w.ResizeObserver=w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};w.requestIdleCallback=f=>setTimeout(f,1);}});
  const w=dom.window;await sleep(1500);
  console.log('  app loaded:',w.eval('typeof srsFind'),w.eval('typeof extTake'),w.eval('typeof extPost'),w.eval('typeof sId'),w.eval('typeof kanaNav'),w.eval('typeof SR'),w.eval('typeof st'),html.includes('extTake'));
  w.postMessage=(data,origin)=>setTimeout(()=>w.dispatchEvent(new w.MessageEvent('message',{data,origin:'https://tsumiage.atljapanese.com',source:w})),0);
  w.chrome={runtime:{id:'ext',sendMessage:send},storage};
  // One left over from before an update has lost its id. The new one takes over, and a second new one doesn't start.
  const B=fs.readFileSync(EXT+'/bridge.js','utf8'),old={};w.__tsumiageBridge=old;w.eval(B);ok(w.__tsumiageBridge===w.chrome.runtime,'a bridge left over from before the update is replaced');
  let pings=0;const pm=w.postMessage;w.postMessage=(d,o)=>{if(d.type==='ping')pings++;pm(d,o)};w.eval(B);ok(!pings,'one that works is not started twice');w.postMessage=pm;
  await sleep(2000);
  const all=await new Promise((ok,no)=>{const r=w.indexedDB.open('tsumiage-srs',1);r.onsuccess=()=>{const t=r.result.transaction('cards','readonly').objectStore('cards').getAll();t.onsuccess=()=>ok(t.result)};r.onerror=no});
  const cards=all.filter(c=>c.t!=='k').sort((a,b)=>a.a-b.a).map(c=>c.w+'|'+c.r+'|'+c.s+'|'+c.src);console.log('  cards:',JSON.stringify(cards));
  ok(cards.length===2&&cards[0].startsWith('読む|よむ|本を読みたくなかった|Midnight Diner'),'both words became cards with sentence and source');
  console.log('  kanji cards:',all.filter(c=>c.t==='k').map(c=>c.w).join(''));
  const S=JSON.parse(w.localStorage.getItem('tsumiage-v1'));const days=JSON.stringify(S.days);console.log('  days:',days);
  ok(S.days.find(r=>r[0]===dk)[2]===25,'25 min of listening today');
  ok(S.days.find(r=>r[0]==='2026-12-12')[2]===1,'1 min on the other day');
  console.log('  titles:',JSON.stringify(S.bc));ok(S.bc[0].min===25,'the 25 min count toward Midnight Diner');
  console.log('  banner:',w.document.getElementById('banner').textContent);
  const st2=await send({k:'state'});console.log('  state after:',JSON.stringify(st2));
  ok(st2.words===0&&st2.mins===0,'nothing waiting after the app takes it (the 30 s and 40 s leftovers wait)');
  ok(JSON.stringify(store.q.t)==='{"2026-12-12|Other show":30,"'+dk+'|Short":40}','leftover seconds stay in the queue');
  ok(!('known' in store.q),'the old list of known words is gone');
  const h=(await send({k:'have'})).have;ok(cards.length===2&&all.every(c=>h[c.id]),'the extension has a copy of the cards');
  // The same batch delivered twice is added once.
  const before=JSON.stringify(JSON.parse(w.localStorage.getItem('tsumiage-v1')).days);w.postMessage({from:'tsumiage-ext',type:'items',tok:JSON.parse(w.localStorage.getItem('tsumiage-v1-ext'))[0],w:[],t:[{id:'a',d:dk,t:'x',m:5}]},'https://tsumiage.atljapanese.com');
  await sleep(300);ok(JSON.stringify(JSON.parse(w.localStorage.getItem('tsumiage-v1')).days)===before,'a repeated batch is ignored');
  // Messages from another window (like an embedded YouTube player) are ignored.
  process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
