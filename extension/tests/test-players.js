// Prime Video, Disney+, Hulu and HBO Max in mock pages (jsdom), marked up the way their players are known to draw: the site's own Japanese line,
// the English one, a subtitle file the student adds, its timing, and the time counted. It can't show that the live sites still look like this.
// Run: node extension/tests/test-players.js
const {world,ok,nap,until,R}=require('./world.js');
const FILES=['players.js','subs.js','addfile.js','ask.js','place.js','pop-host.js','netflix.js'];
const T=(l,b)=>`<?xml version="1.0"?><tt xmlns="http://www.w3.org/ns/ttml" xml:lang="${l}"><body><div>${b}</div></body></tt>`;
const EN=T('en','<p begin="101s" end="103s">I read [door closes]<br/>a book today.</p><p begin="105s" end="107s">Did you study?</p>'),JA=T('ja','<p begin="101s" end="104s">今日は本を<br/>読みたくなかった</p><p begin="105s" end="107.5s">もう勉強した？</p>');
const SRT='1\r\n00:00:10,000 --> 00:00:12,000\r\n今日は本を\r\n読みたくなかった\r\n\r\n2\r\n00:00:15,000 --> 00:00:17,000\r\nもう勉強した？\r\n';
const SITE={
  pv:{url:'https://www.amazon.com/gp/video/detail/B0TEST/',name:'Prime Video',html:'<div class="trailer"><video id="t"></video></div><div id="dv-web-player"><div class="webPlayerSDKContainer"><video id="v"></video><div class="atvwebplayersdk-title-text">沈黙の艦隊</div><div class="atvwebplayersdk-subtitle-text">Season 1, Ep. 3 Dive</div><div class="atvwebplayersdk-captions-overlay" id="cap"></div></div></div>',line:l=>`<div class="atvwebplayersdk-captions-region"><span class="atvwebplayersdk-captions-text">${l.join('<br>')}</span></div>`},
  dp:{url:'https://www.disneyplus.com/play/11aa-22',name:'Disney+',html:'<disney-web-player></disney-web-player><timed-text-override-region></timed-text-override-region>',line:l=>`<div class="hive-subtitle-renderer-cue-window">${l.map(x=>`<div class="hive-subtitle-renderer-line"><span>${x}</span></div>`).join('')}</div>`},
  hu:{url:'https://www.hulu.com/watch/33bb-44',name:'Hulu',html:'<video id="content-video-player"></video><div data-testid="player-metadata"><span>Shōgun</span><div>S1 E2</div></div><div class="ClosedCaption" id="cap"></div>',line:l=>`<div class="ClosedCaption__outband"><p>${l.join('<br>')}</p></div>`},
  hb:{url:'https://www.hbomax.com/video/watch/55cc-66dd',name:'HBO Max',title:'Uzumaki • HBO Max',html:'<video></video><div id="cap"></div>',line:l=>`<div class="CaptionWindow-Fuse-Web-Play__sc-1"><div class="TextCue-Fuse"><span>${l.join('<br>')}</span></div></div>`}};
async function open(id,o={}){
  const S=SITE[id],W=o.W||world(),D={W,t:o.t==null?1:o.t,paused:false,calls:[],files:[],prop:0};const store=W.store;
  const P=D.P=W.page(S.url,`<!doctype html><html><head><title>${o.title||S.title||S.name}</title></head><body>${S.html}${o.more||''}</body></html>`,o.noPage||!['pv','dp'].includes(id)?[]:['players-page.js'],(w,P)=>{
    w.TextDecoder=TextDecoder;w.Response=class{constructor(f){this.f=f}async arrayBuffer(){return this.f.buf}};
    w.Element.prototype.getBoundingClientRect=function(){const big=!o.shut&&!/trailer/.test(this.parentElement&&this.parentElement.className||'');return big?{width:1280,height:720,left:0,top:0,right:1280,bottom:720}:{width:0,height:0,left:0,top:0,right:0,bottom:0}};
    if(id==='dp'){const el=w.document.querySelector('disney-web-player'),r=el.attachShadow({mode:'open'});const v=w.document.createElement('video');r.append(v);
      el.mediaPlayer={timeline:{get info(){return{playheadPositionMs:(D.t+600)*1000}}},pause(){D.paused=true;D.calls.push('api pause')},play(){D.paused=false;D.calls.push('api play')}};
      const r2=w.document.querySelector('timed-text-override-region').attachShadow({mode:'open'});r2.innerHTML='<div id="cap"></div>';D.cap=r2.querySelector('#cap')}
    else D.cap=w.document.getElementById('cap');
    const vs=id==='dp'?[w.document.querySelector('disney-web-player').shadowRoot.querySelector('video')]:[...w.document.querySelectorAll('video')];D.v=vs[vs.length-1];
    for(const v of vs)for(const[k,f]of Object.entries({currentTime:()=>D.t,paused:()=>v===D.v?D.paused:true,readyState:()=>4,ended:()=>false,muted:()=>false}))Object.defineProperty(v,k,{get:f});
    D.v.pause=()=>{D.paused=true;D.calls.push('pause')};D.v.play=async()=>{D.paused=false;D.calls.push('play')};
    const answer={'x':{timedTextUrls:{result:{subtitleUrls:[{url:'https://cf.test/en-cc',languageCode:'en-us',type:'Sdh'},{url:'https://cf.test/en',languageCode:'en-us',type:'Subtitle'},{url:'https://cf.test/ja',languageCode:'ja-jp',type:'Sdh'},{url:'https://cf.test/fr',languageCode:'fr-fr'}]}}}};
    w.fetch=async u=>{const s=String(u);D.files.push(s);if(/PlaybackResources/.test(s)){const t=JSON.stringify(/OTHER/.test(s)?{timedTextUrls:{result:{subtitleUrls:[{url:'https://cf.test/other',languageCode:'ja-jp'}]}}}:answer);return{ok:true,clone:()=>({text:async()=>t}),json:async()=>JSON.parse(t)}}
      if(/playerExperience/.test(s)){const t=JSON.stringify({data:{playerExperience:{title:'Loki',subtitle:'S1:E1 Glorious Purpose'}}});return{ok:true,clone:()=>({text:async()=>t})}}
      if(/cf\.test/.test(s))return{ok:!o.bad,status:403,text:async()=>/en$/.test(s)?EN:/ja$/.test(s)?JA:T('ja','<p begin="1s" end="2s">ちがう話だ</p>')};return W.fetch(u)};
  });
  const w=D.w=P.w;D.root=null;
  if(id==='pv'&&!o.noPage&&!o.quiet){await w.fetch('https://atv-ps.amazon.com/playback/prs/GetVodPlaybackResources?titleId=GOOD');await w.fetch('https://atv-ps.amazon.com/playback/prs/GetVodPlaybackResources?titleId=OTHER')}
  if(id==='dp')await w.fetch('https://disney.api.edge.bamgrid.com/explore/v1.4/playerExperience/11aa');
  const listen=[];w.chrome.runtime.onMessage.addListener=f=>listen.push(f);D.msg=m=>new Promise(r=>{let hit=0;listen.forEach(f=>f(m,{},x=>{hit=1;r(x)}));setTimeout(()=>hit||r(undefined),20)});
  const as=w.Element.prototype.attachShadow;D.asks=()=>[...w.document.querySelectorAll('div')].filter(e=>e.dataset&&e.dataset.ch&&e.shadowRoot).map(e=>e.shadowRoot);
  w.eval(FILES.map(R).join('\n'));
  const host=()=>w.document.getElementById('tsumiage-nf')||(function f(r){for(const e of r.querySelectorAll('*')){if(e.id==='tsumiage-nf')return e;if(e.shadowRoot){const x=f(e.shadowRoot);if(x)return x}}})(w.document);
  D.host=host;await until(host);const S0=()=>host().shadowRoot;D.q=s=>S0().querySelector(s);D.qa=s=>[...S0().querySelectorAll(s)];
  D.ja=()=>D.q('.box').hidden?'':D.qa('.box .ln').map(x=>x.textContent).join('/');D.en=()=>{const e=D.q('.en');return !e||e.hidden?'':e.querySelector('span').innerHTML.replaceAll('<br>',' / ')};
  D.say=(...l)=>{D.cap.innerHTML=l.length?S.line(l):''};D.mouse=(y=0,x=9)=>w.document.dispatchEvent(new w.MouseEvent('mousemove',{bubbles:true,clientY:y,clientX:x}));D.noB=()=>D.q('.pill').hidden||D.q('.sbo').hidden;
  D.pt=(t,el,x)=>{const e=new w.MouseEvent(t,{bubbles:t==='pointermove',composed:true,clientY:500,clientX:x});Object.defineProperty(e,'pointerType',{value:'mouse'});el.dispatchEvent(e)};D.note=()=>D.q('.pill').hidden?'':D.q('.pill').textContent;
  D.press=async s=>{const b=typeof s==='string'?D.q(s):s;b.dispatchEvent(new w.MouseEvent('click',{bubbles:true,composed:true,cancelable:true}));await nap(60)};
  D.file=(name,text)=>{const buf=text instanceof Uint8Array?text:new TextEncoder().encode(text);return{name,size:buf.length,buf}};
  D.add=async(name,text)=>{const f=D.file(name,text),inp=D.q('input[type=file]');Object.defineProperty(inp,'files',{value:[f],configurable:true});Object.defineProperty(inp,'value',{value:'',writable:true,configurable:true});inp.dispatchEvent(new w.Event('change'));await nap(250)};
  D.drop=async f=>{for(const t of['dragover','drop']){const e=new w.Event(t,{bubbles:true,cancelable:true});e.dataTransfer={types:['Files'],files:[f]};w.document.body.dispatchEvent(e);D.took=e.defaultPrevented}await nap(250)};
  D.key=k=>{const e=new w.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,composed:true});w.document.body.dispatchEvent(e);return e.defaultPrevented};
  D.hid=()=>{const r=id==='dp'?w.document.querySelector('timed-text-override-region').shadowRoot:w.document;return[...r.querySelectorAll('style')].some(s=>/opacity:0!important/.test(s.textContent))};
  await nap(id==='pv'&&o.quiet?300:1200);return D}
const X={
  async 'Prime Video, its own Japanese'(){const D=await open('pv',{t:31.2});
    ok(!D.ja()&&!D.hid()&&!D.asks().length,'nothing on yet: the site is left alone');
    D.say('今日は本を','読みたくなかった');await until(()=>D.ja());ok(D.ja()==='今日は本を/読みたくなかった'&&D.hid(),'its line shows as ours in two lines, and its own is hidden');
    await until(()=>D.en());ok(D.en()==='I read / a book today.','its English for the line, though the video is 70 s off from the file (an ad), from the right one of two videos');
    ok(!D.files.some(f=>/en-cc|fr$/.test(f)),'the plain English is used, and no other file is downloaded');
    await D.press(D.qa('.box .c').find(x=>x.textContent==='読'));await until(()=>D.P.frame&&D.P.frame.$('.dlw'));ok(D.P.frame.text('.dlw')==='読む'&&D.calls.join()==='pause','a tap pauses and looks up 読む');
    await D.P.frame.press('[data-do=add]');const c=(await D.P.frame.w.T.XC.out()).c.find(x=>x.t!=='k');ok(c&&c.src==='沈黙の艦隊 S1E3 Dive'&&c.s==='今日は本を読みたくなかった','+ Add keeps the line, the show and the episode');
    D.v.dispatchEvent(new D.w.MouseEvent('pointerdown',{bubbles:true}));D.v.dispatchEvent(new D.w.MouseEvent('click',{bubbles:true}));await nap(150);ok(D.calls.join()==='pause,play','a tap outside plays on');
    D.t=35;D.say('もう勉強した？');await nap(300);ok(D.ja()==='もう勉強した？'&&D.en()==='Did you study?','the next line and its English');
    D.say('OK!');await nap(300);ok(D.ja()==='OK!'&&D.hid(),'a short line with no Japanese stays ours');
    D.mouse();await nap(200);ok(D.noB(),'no Add subtitles button while its own Japanese is on');
    D.say();await nap(300);ok(!D.ja(),'between lines nothing shows');
    D.say('Did you study already?');await nap(300);ok(!D.ja()&&!D.hid(),'switched to English subtitles: the site has its own back');
    D.say('你已经学习了吗');await nap(300);ok(!D.ja()&&!D.hid(),'Chinese is left alone')},
  async 'Prime Video, its line outside the overlay'(){const D=await open('pv');const c=D.w.document.createElement('div');D.w.document.querySelector('.webPlayerSDKContainer').append(c);D.cap=c;D.say('地球の70%は海だ');await until(()=>D.ja());await nap(150);
    const see=()=>{for(let e=c.querySelector('.atvwebplayersdk-captions-text');e;e=e.parentElement)if(D.w.getComputedStyle(e).opacity==='0')return false;return true};
    ok(D.ja()==='地球の70%は海だ'&&!see()&&D.w.getComputedStyle(D.v).opacity!=='0',"not doubled: the site's own line can't be seen, and the video can");D.say('Did you study already?');await nap(300);ok(see()&&!D.ja(),'in English it is back')},
  async 'A player that keeps the mouse to itself'(){const D=await open('hb');D.w.document.addEventListener('mousemove',e=>e.stopImmediatePropagation(),true);const el=D.w.document.querySelector('video');await nap(200);ok(D.noB(),'no button while it plays and the mouse rests');
    el.dispatchEvent(new D.w.MouseEvent('mousemove',{bubbles:true,clientY:400}));await nap(200);ok(!D.noB(),'the button comes with the mouse all the same');await nap(3200);ok(D.noB(),'and goes');D.paused=true;await nap(200);ok(!D.noB(),'and it is there while the video is paused')},
  async 'HBO Max, its own Japanese, on www.hbomax.com'(){const D=await open('hb',{title:'Gator • HBO Max',more:'<div class="meta"><div><h2>It\'s Florida, Man.</h2></div><div><span>S1 E1:</span>  <span>Gator</span></div></div><ul><li><div>Other</div><div>S1 E2: Saucy</div></li></ul>'});D.say('しかも実話だ');await until(()=>D.ja());await nap(1200);ok(D.ja()==='しかも実話だ'&&D.hid(),'its line is ours, and its own is hidden');
    const r=await D.msg({k:'show'});ok(r&&r.name==="It's Florida, Man.",'the show is named, not the episode: '+(r&&r.name));
    const m=JSON.parse(R('manifest.json')).host_permissions,sc=R('scripts.js');ok(['www.hbomax.com','hbomax.com','play.hbomax.com'].every(h=>m.includes('https://'+h+'/*')&&sc.includes("'https://"+h+"/*'")),'it runs on each address HBO Max uses')},
  async 'Prime Video without its files'(){for(const o of [{noPage:1},{bad:1}]){const D=await open('pv',o);D.say('もう勉強した？');await until(()=>D.ja());await nap(600);ok(D.ja()==='もう勉強した？'&&!D.en()&&!D.note(),(o.bad?'the files are refused':'the page part is missing')+': the Japanese still shows, with no English and no note')}},
  async 'Prime Video, player closed'(){const D=await open('pv',{shut:1});D.say('もう勉強した？');D.mouse();await nap(500);ok(!D.ja()&&D.noB()&&!D.hid(),'a show page with a trailer: nothing');const f=D.file('a.srt',SRT);await D.drop(f);ok(!D.took,'and a file dropped there is not taken')},
  async 'Add a file, on Hulu'(){const W=world();let D=await open('hu',{W,t:10.5});D.mouse();await nap(200);ok(!D.noB()&&D.q('.sbo').textContent==='Add subtitles','the button comes with the mouse');
    D.say('I read a book today.');await nap(300);ok(!D.ja()&&!D.hid(),"the site's English stays the site's");
    await D.add('x.srt','hello');ok(/no subtitle lines Tsumiage can read/.test(D.note()),'not a subtitle file: says so');await D.add('en.srt',SRT.replace(/[^\x00-\x7f]+/g,'Hi'));ok(/no Japanese in that file/.test(D.note())&&!D.ja(),'no Japanese in it: says so');
    await D.add('Shogun 02.srt',SRT);ok(D.ja()==='今日は本を/読みたくなかった'&&D.hid()&&/Added 2 lines from Shogun 02\.srt/.test(D.note()),'added: the line shows, tappable');
    await until(()=>D.en());ok(D.en()==='I read a book today.',"and the site's own English is under it, blurred");
    await D.press('.sbo');ok(!D.q('.sbx').hidden&&D.q('.sbx b').textContent==='Shogun 02.srt'&&D.q('output').textContent==='File’s timing','the button opens its name and timing');
    await D.press('[data-d="1"]');ok(D.q('output').textContent==='1.0 s later'&&!D.ja(),'+1: a second later, so the line is not up yet');D.t=11.2;await nap(200);ok(!!D.ja(),'and then it is');
    await D.press('[data-d="-.1"]');ok(D.key('z')&&D.q('output').textContent==='0.8 s later','− .1 and Z');ok(D.key('x')&&!D.key('c'),'X, and no other key');await D.press('[data-d="-1"]');ok(D.q('output').textContent==='0.1 s earlier','earlier than the file');
    await nap(600);const k=Object.keys(W.store).find(x=>/^sub\|/.test(x));ok(k==='sub|hu|33bb-44'&&W.store[k].d===-.1&&W.store[k].c.length===2,'the file and its timing are kept for that video');
    await D.press(D.qa('.box .c').find(x=>x.textContent==='読')||D.qa('.box .c')[0]);D.w.close();
    D=await open('hu',{W,t:15.5});await until(()=>D.ja());ok(D.ja()==='もう勉強した？','opened again: it is there without adding it');
    D.w.history.pushState({},'','/watch/other');await nap(1300);ok(!D.ja()&&!D.hid(),'another video: not there');D.w.history.pushState({},'','/watch/33bb-44');await until(()=>D.ja(),3000);ok(!!D.ja(),'and back');
    D.mouse();await nap(150);await D.press('.sbo');await D.press('[data-a=gone]');ok(!D.ja()&&!D.hid()&&!Object.keys(W.store).some(x=>/^sub\|/.test(x))&&!W.store.subs.length&&D.q('.sbo').textContent==='Add subtitles','Remove: gone, and the site has its own back')},
  async 'The clock keeps out of the way'(){const W=world({ans:{'Hulu|Shōgun':{ja:1,name:'Shōgun',src:'Hulu',at:1}}}),D=await open('hu',{W,t:10.5}),P=()=>D.q('.pill');D.mouse(400);await nap(200);ok(!P().hidden&&!D.noB()&&D.q('.rec').hidden&&D.q('.lab').hidden,'no lines yet: a move anywhere brings Add subtitles, without the clock');
    await D.add('a.srt',SRT);ok(!D.noB()&&/Press Subtitles & timing/.test(D.note()),'the note after adding has the button beside it');await nap(7200);D.mouse(400,5);await nap(300);ok(P().hidden,'with lines on, a move in the middle brings nothing');D.paused=true;await nap(300);ok(P().hidden,'nor does pausing');D.paused=false;
    D.mouse(60,8);ok(!P().hidden,'near the top it is there at once');await nap(1100);ok(!D.q('.rec').hidden&&D.q('.sbo').textContent==='Subtitles & timing','with the clock and Subtitles & timing in it');D.mouse(400,8);await nap(900);ok(P().hidden,'away from it, it goes');
    D.mouse(60,9);await D.press('.sbo');D.mouse(400,9);await nap(900);ok(!P().hidden&&!D.q('.sbx').hidden,'open, it stays while the mouse is elsewhere');await D.press('.sbo');await nap(900);D.mouse(400,10);await nap(700);ok(P().hidden&&D.q('.sbx').hidden,'closed, it goes')},
  async 'Pointing at the lines pauses'(){const W=world(),D=await open('hu',{W,t:10.5}),n=()=>D.calls.join();await D.add('a.srt',SRT);const box=D.q('.box');
    D.pt('pointermove',box,1);await nap(60);D.pt('pointerleave',box,2);await nap(400);ok(!n(),'passing over them does nothing');
    D.pt('pointermove',box,3);await nap(250);ok(n()==='pause','stopping on them pauses');D.pt('pointermove',box,4);await nap(250);ok(n()==='pause','once');D.pt('pointerleave',box,5);await nap(100);D.pt('pointermove',box,6);await nap(400);ok(n()==='pause','off and back on, as from the Japanese to the English: still paused');
    D.pt('pointerleave',box,7);await nap(350);ok(n()==='pause,play','off them: plays on');
    D.pt('pointermove',box,8);await nap(250);await D.press(D.qa('.box .c').find(x=>x.textContent==='読'));await until(()=>D.P.frame&&D.P.frame.$('.dlw'));D.pt('pointerleave',box,9);await nap(400);ok(n()==='pause,play,pause','with a word open it stays paused off the line');D.v.dispatchEvent(new D.w.MouseEvent('pointerdown',{bubbles:true}));D.v.dispatchEvent(new D.w.MouseEvent('click',{bubbles:true}));await nap(200);ok(n()==='pause,play,pause,play','and plays once it closes');
    D.paused=true;D.pt('pointermove',box,10);await nap(250);D.pt('pointerleave',box,11);await nap(350);ok(n()==='pause,play,pause,play','a video paused by hand stays paused');D.paused=false;
    await W.worker.chrome.storage.local.set({set:{hover:false}});await nap(100);D.pt('pointermove',box,12);await nap(250);ok(n()==='pause,play,pause,play','switched off in the menu: nothing')},
  async 'I hear it and I see it'(){for(const[name,at,heard,seen,want,says]of[['lines too late',0,7,10.4,-3.4,'3.4 s earlier'],['lines too early',0,12.5,10.2,2.3,'2.3 s later']])for(const first of['h','s']){
      const W=world(),D=await open('hu',{W,t:at}),click=async b=>{D.t=b==='h'?heard:seen;await D.press(`[data-m=${b}]`)},on=b=>D.q(`[data-m=${b}]`).getAttribute('aria-pressed')==='true',n=name+(first==='h'?', heard first':', seen first')+': ';
      await D.add('a.srt',SRT);D.mouse();await nap(150);await D.press('.sbo');await click(first);ok(on(first)&&D.q('output').textContent==='File’s timing'&&/^Now click/.test(D.q('.sbx p').textContent),n+'one click moves nothing, and the next one is named');
      D.paused=true;await nap(80);D.paused=false;await click(first==='h'?'s':'h');ok(D.q('output').textContent===says&&!on('h')&&!on('s'),n+'the second lines them up: '+D.q('output').textContent);
      D.t=10+want+.1;await nap(200);ok(!!D.ja(),n+'the line is up when it is said');D.t=10+want-.3;await nap(200);ok(!D.ja(),n+'and not before');
      await nap(400);const k=Object.keys(W.store).find(x=>/^sub\|/.test(x));ok(W.store[k].d===want,n+'kept with the file')}
    const D=await open('dp',{t:3});await D.add('loki.srt',SRT.replace('00:00:10','00:10:10').replace('00:00:12','00:10:12'));D.mouse();await nap(150);await D.press('.sbo');D.t=10.3;await D.press('[data-m=s]');await D.press('[data-d="1"]');D.t=5.3;await D.press('[data-m=h]');ok(D.q('output').textContent==='5.0 s earlier',"a small step in between doesn't matter, on the player's own clock: "+D.q('output').textContent);
    await D.press('[data-m=h]');await D.add('b.srt',SRT);ok(D.q('[data-m=h]').getAttribute('aria-pressed')==='false','another file starts afresh')},
  async 'other files, and a drop'(){const D=await open('hb',{t:10.5});const f=D.file('a.ass','[Events]\nDialogue: 0,0:00:10.00,0:00:12.00,Default,,0,0,0,,{\\an8}もう\\N勉強した？\n');await D.drop(f);ok(D.took&&D.ja()==='もう/勉強した？','an .ass file dropped on the video');
    const sj=Uint8Array.from([...Buffer.from('1\n00:00:10,000 --> 00:00:12,000\n'),0x82,0xa9,0x82,0xc8,0x0a]);await D.add('sj.srt',sj);ok(D.ja()==='かな','an older file in Shift_JIS');
    await D.add('b.vtt','WEBVTT\n\n00:10.000 --> 00:12.000\n<b>はい</b>\n');ok(D.ja()==='はい','a .vtt file takes its place');
    const e=new D.w.Event('dragover',{bubbles:true,cancelable:true});e.dataTransfer={types:['text/plain'],files:[]};D.w.document.body.dispatchEvent(e);ok(!e.defaultPrevented,'dragging something else is left alone')},
  async 'only 20 files are kept'(){const W=world();for(let i=0;i<20;i++){W.store['sub|hu|'+i]={n:'x',d:0,c:[]}}W.store.subs=[...Array(20).keys()].map(i=>'hu|'+i);const D=await open('hu',{W,t:10.5});await D.add('a.srt',SRT);const n=Object.keys(W.store).filter(k=>/^sub\|/.test(k));ok(n.length===20&&!n.includes('sub|hu|0')&&W.store.subs.length===20,'the oldest one goes')},
  async 'Disney+'(){const D=await open('dp',{t:3});D.say('もう','勉強した？');await until(()=>D.ja());ok(D.ja()==='もう/勉強した？'&&D.hid(),'its line inside a shadow root, and its own hidden there');
    await D.press(D.qa('.box .c')[2]);await until(()=>D.calls.length);ok(D.calls[0]==='api pause',"pauses through the site's own player");
    D.say();await nap(100);await D.add('loki.srt',SRT.replace('00:00:10','00:10:02').replace('00:00:12','00:10:05'));ok(D.ja()==='今日は本を/読みたくなかった',"a file goes by the player's clock, not the video element's");
    ok(JSON.stringify(await D.msg({k:'show'}))==='{"key":"Disney+|Loki","name":"Loki"}','the toolbar menu can ask which show it is');
    const fs=D.w.document.querySelector('disney-web-player');Object.defineProperty(D.w.document,'fullscreenElement',{get:()=>fs,configurable:true});D.w.document.dispatchEvent(new D.w.Event('fullscreenchange'));ok(D.host().getRootNode()===fs.shadowRoot,'full screen on an element with a shadow root: ours is inside it')},
  async 'time'(){const W=world();let D=await open('hb',{W,t:10.5});const sec=o=>Object.values(o||{}).reduce((a,b)=>a+(Array.isArray(b)?b.reduce((x,y)=>x+y.sec,0):b.sec),0),q=()=>W.store.q||{};
    D.say('Hello there my friend');await nap(2500);D.w.dispatchEvent(new D.w.Event('pagehide'));await nap(100);ok(!sec(q().s)&&!sec(q().p),'English lines and no answer: nothing is counted, and nobody is asked');
    D.say('もう勉強した？');await nap(6500);ok(sec(q().p)>=5&&!sec(q().s),'Japanese lines: the time waits for an answer');
    await D.msg({k:'ask',key:'HBO Max|Uzumaki',name:'Uzumaki'});const a=D.asks()[0];ok(a&&a.querySelector('b').textContent==='Is Uzumaki in Japanese?','the question, once');a.querySelector('.y').click();await nap(150);ok(sec(q().s)>=5&&Object.values(q().s)[0].t==='Uzumaki'&&Object.values(q().s)[0].src==='HBO Max','Yes: it counts, under the show');
    D.say('Hello there my friend');await nap(2300);D.mouse();await nap(1100);ok(/Listening \d:\d\dPauseSave(Add subtitles)?Uzumaki/.test(D.note()),'after a Yes it counts with English subtitles too, and the clock shows');
    const b=sec(q().s);await W.worker.chrome.storage.local.set({tm:Date.now()});await nap(200);D.w.dispatchEvent(new D.w.Event('pagehide'));await nap(80);const c=sec(q().s);await nap(2200);D.w.dispatchEvent(new D.w.Event('pagehide'));await nap(80);ok(sec(q().s)-c<=1&&c>=b,"not while Tsumiage's own timer runs");
    await W.worker.chrome.storage.local.set({tm:0,ans:{'HBO Max|Uzumaki':{ja:0,name:'Uzumaki',src:'HBO Max',at:1}}});await nap(1200);D.w.dispatchEvent(new D.w.Event('pagehide'));await nap(80);const d=sec(q().s);D.say('もう勉強した？');await nap(2200);D.w.dispatchEvent(new D.w.Event('pagehide'));await nap(80);ok(sec(q().s)===d,'No: nothing is counted')}};
const only=process.argv[2];
Promise.all(Object.entries(X).filter(([k])=>!only||k.includes(only)).map(async([k,f])=>{const l=console.log;try{await f()}catch(e){ok(false,k+': '+(e&&e.stack||e))}})).then(()=>process.exit());
