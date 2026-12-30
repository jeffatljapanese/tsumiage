// The parts the tests share: the extension's worker, pages with its scripts in them, the popup's frame, and the Tsumiage app, each in a window
// of its own with a stand-in for the browser's extension API. Needs jsdom and fake-indexeddb (set NODE_PATH).
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path'),vm=require('vm'),FDB=require('fake-indexeddb');
const EXT=path.resolve(__dirname,'..'),REPO=path.resolve(__dirname,'../..'),R=f=>fs.readFileSync(path.join(EXT,f),'utf8'),nap=ms=>new Promise(r=>setTimeout(r,ms));
const J=x=>x===undefined?x:JSON.parse(JSON.stringify(x));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const until=async(f,ms=6000)=>{for(let i=0;i<ms/20;i++){let v;try{v=f()}catch(e){}if(v)return v;await nap(20)}return null};
const ev=()=>{const l=[];return{l,addListener:f=>l.push(f),fire:(...a)=>l.forEach(f=>f(...a))}};
function world(store={}){
  const W={store,frames:[],pages:[],net:true,idb:new FDB.IDBFactory(),errors:[]};let onMsg;const changed=ev(),bus=new Set();
  const noise=n=>{const v=new VirtualConsole();v.on('jsdomError',e=>{if(!/Not implemented|Could not load/.test(e.message)){W.errors.push(n+': '+e.message);console.log('  '+n+' error:',e.message.slice(0,300))}});v.on('error',e=>console.log('  '+n,e));return v};
  const local={get:async k=>{const o={};for(const x of [].concat(k))if(x in store)o[x]=J(store[x]);return o},set:async o=>{const c={};for(const[k,v]of Object.entries(o)){store[k]=J(v);c[k]={newValue:J(v)}}changed.fire(c,'local')},remove:async k=>{delete store[k]}};
  W.send=m=>new Promise(r=>{if(!onMsg(J(m),{id:'x',tab:{id:7},frameId:0},v=>r(J(v))))r(null)});
  const storage={local,onChanged:changed};
  W.BC=class{constructor(n){this.n=n;bus.add(this)}postMessage(d){for(const b of bus)if(b!==this&&b.n===this.n&&b.onmessage)setTimeout(()=>b.onmessage({data:J(d)}),0)}close(){bus.delete(this)}};
  W.fetch=async u=>{const p=new URL(u,'https://tsumiage.atljapanese.com/').pathname,f=path.join(REPO,decodeURIComponent(p));
    if(!W.net)throw new TypeError('Failed to fetch');if(/\/kanjivg\//.test(p))return{ok:true,text:async()=>'<svg xmlns="http://www.w3.org/2000/svg"><g id="kvg:StrokePaths_1"><path d="M1,1L9,9"/></g></svg>'};
    if(!fs.existsSync(f)||!fs.statSync(f).isFile())return{ok:false,status:404,json:async()=>null,text:async()=>''};return{ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(f,'utf8')),text:async()=>fs.readFileSync(f,'utf8')}};
  W.nflx=async u=>/nflxvideo\.net/.test(u)?{ok:true,text:async()=>fs.readFileSync(path.join(__dirname,'sample.ttml'),'utf8')}:W.fetch(u);
  const env={indexedDB:W.idb,IDBRequest:FDB.IDBRequest,BroadcastChannel:W.BC};
  const c={chrome:{runtime:{id:'x',onMessage:{addListener:f=>onMsg=f}},storage,tabs:{onRemoved:ev(),sendMessage:async()=>{}}},fetch:u=>W.nflx(u),setTimeout,clearTimeout,console,URL,...env,importScripts:(...l)=>l.forEach(f=>vm.runInContext(R(f),c))};c.self=c;
  vm.createContext(c);vm.runInContext(R('background.js'),c);W.worker=c;
  // The popup's frame, as the browser would open it when a page's script sets its address.
  function frame(page,hash){
    const d=new JSDOM(R('pop.html').replace(/<script src.*<\/script>|<link.*>/g,''),{url:'https://ext.test/pop.html#'+hash,runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:noise('popup')}),w=d.window;
    Object.assign(w,env,W.locked?{indexedDB:{open(){throw Error('SecurityError')}}}:{},{fetch:u=>W.fetch(u),SpeechSynthesisUtterance:function(){},speechSynthesis:{cancel(){},speak(){}}});
    w.Audio=function(){return{paused:true,load(){},pause(){},play(){W.played=this.src;return Promise.resolve()}}};
    const connect=(id,o)=>{const a={onMessage:ev(),onDisconnect:ev()},b={name:o.name,onMessage:ev(),onDisconnect:ev()};let live=true;
      a.postMessage=m=>{if(!live)throw Error('gone');setTimeout(()=>live&&b.onMessage.fire(J(m)),0)};b.postMessage=m=>{if(!live)throw Error('gone');setTimeout(()=>live&&a.onMessage.fire(J(m)),0)};
      F.cut=()=>{live=false;b.onDisconnect.fire();w.close()};setTimeout(()=>page.connect.fire(b),0);return a};
    const F={d,w,doc:w.document,page,$:s=>w.document.querySelector(s),text:s=>{const e=w.document.querySelector(s);return e?e.textContent.replace(/\s+/g,' ').trim():null}};
    w.chrome={runtime:{id:'x',sendMessage:m=>W.send(m)},storage,tabs:{getCurrent:async()=>({id:7}),connect}};
    // The popup shows what's on top (pop.css does this with :has).
    F.top=()=>[...w.document.querySelectorAll('body>.dlk,body>.lscrim')].pop();
    F.press=async s=>{const e=typeof s==='string'?F.top().querySelector(s):s;if(!e)throw Error('nothing to press: '+s);e.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));await nap(120)};
    W.frames.push(F);w.eval(R('cards.js')+'\n'+R('core.js')+'\n'+R('pop.js')+'\nwindow.T={SR,XC,MN,get dMem(){return dMem},eval:s=>eval(s)}');return F}
  // A page with content scripts in it.
  W.page=(url,html,files,before)=>{const d=new JSDOM(html,{url,runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:noise('page')}),w=d.window,P={d,w,doc:w.document,connect:ev(),frame:null};
    w.chrome={runtime:{id:'x',getManifest:()=>JSON.parse(R('manifest.json')),getURL:f=>'https://ext.test/'+f,sendMessage:m=>W.send(m),onConnect:P.connect,onMessage:ev()},storage};
    const set=Object.getOwnPropertyDescriptor(w.HTMLIFrameElement.prototype,'src').set;
    Object.defineProperty(w.HTMLIFrameElement.prototype,'src',{set(v){this._s=v;P.el=this;if(/pop\.html/.test(v))setTimeout(()=>{if(P.block)return;if(P.frame)P.frame.cut&&P.frame.cut();P.frame=frame(P,v.split('#')[1])},0)},get(){return this._s}});
    P.reload=()=>{P.frame.cut();P.frame=frame(P,P.el._s.split('#')[1])};
    const as=w.Element.prototype.attachShadow;w.Element.prototype.attachShadow=function(o){return P.root=as.call(this,Object.assign({},o,{mode:'open'}))};
    // Colors: which words are in which highlight.
    const H=P.colors=new Map();w.Highlight=class extends Set{constructor(...a){super(a)}};w.CSS={highlights:H};
    P.kinds=()=>{const o={};for(const[k,s]of H)if(k!=='tsumiage-look')for(const r of s)o[r.toString()]=k.replace('tsumiage-','');return o};P.looked=()=>[...(H.get('tsumiage-look')||[])].map(r=>r.toString()).join();
    w.IntersectionObserver=class{constructor(f){this.f=f}observe(t){setTimeout(()=>this.f([{isIntersecting:true,target:t}]),0)}unobserve(){}disconnect(){}};
    w.Range.prototype.getBoundingClientRect=()=>({width:0});if(before)before(w,P);w.eval(['scripts.js',...files].map(R).join('\n'));W.pages.push(P);return P};
  // The app on the Tsumiage site, with the extension's bridge in it. db: the app's own database, kept between visits.
  W.app=async(o={})=>{const db=o.db||(W.appDb=W.appDb||new FDB.IDBFactory()),ls=o.ls||(W.appLs=W.appLs||{});
    // A way in to the app's own names, which are inside one block.
    const html=fs.readFileSync(REPO+'/index.html','utf8'),at=html.lastIndexOf('}\n</script>');
    const dom=new JSDOM(html.slice(0,at)+'window.__t=c=>eval(c);'+html.slice(at),{url:'https://tsumiage.atljapanese.com/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:noise('app'),beforeParse(w){w.indexedDB=db;w.IDBKeyRange=FDB.IDBKeyRange;w.fetch=u=>W.fetch(u);w.BroadcastChannel=class{postMessage(){}};
      for(const[k,v]of Object.entries(Object.assign({'tsumiage-v1':JSON.stringify(o.st||{days:[],bc:[],finished:[]})},ls)))w.localStorage.setItem(k,v);w.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:0}):()=>{}});w.scrollTo=()=>{};w.ResizeObserver=w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};w.requestIdleCallback=f=>setTimeout(f,1)}});
    const w=dom.window,A={w,$:s=>w.document.querySelector(s),e:s=>w.__t(s)};await until(()=>w.__t('!!SR.ready'));await A.e('SR.ready');await nap(300);
    if(o.before)await o.before(A);
    w.postMessage=d=>setTimeout(()=>w.dispatchEvent(new w.MessageEvent('message',{data:J(d),origin:'https://tsumiage.atljapanese.com',source:w})),0);
    A.bridge=()=>{w.chrome={runtime:{id:'x',sendMessage:m=>W.send(m)},storage};w.eval(o.bridge||R('bridge.js'))};if(!o.alone)A.bridge();
    A.close=()=>{for(let i=0;i<w.localStorage.length;i++)ls[w.localStorage.key(i)]=w.localStorage.getItem(w.localStorage.key(i));const i=changed.l.length;changed.l.splice(1);w.close()};return A};
  return W}
module.exports={world,ok,nap,until,R,J,EXT,REPO,FDB};
