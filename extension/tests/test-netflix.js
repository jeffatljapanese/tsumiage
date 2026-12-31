// Runs the extension's Netflix scripts in a mock Netflix page (jsdom) with a mock chrome API.
const {world,ok,nap:sleep,until,R}=require('./world.js');
const W=world(),store=W.store,storage=W.worker.chrome.storage;
(async()=>{
  let v0;const P=W.page('https://www.netflix.com/watch/81234567','<!doctype html><html><head></head><body><div class="watch-video"><video></video><div class="player-timedtext"></div></div></body></html>',['page.js'],w=>{
  const v=w.document.querySelector('video');let t=0,paused=false;Object.defineProperty(v,'currentTime',{get:()=>t,set:x=>t=x});Object.defineProperty(v,'paused',{get:()=>paused});Object.defineProperty(v,'readyState',{get:()=>4});Object.defineProperty(v,'ended',{get:()=>false});
  const calls=[];
  const player={getMovieId:()=>81234567,getCurrentTime:()=>t*1000,getAudioTrack:()=>({bcp47:'ja'}),getTimedTextTrack:()=>({trackId:'T1',bcp47:'ja',displayName:'日本語',rawTrackType:'SUBTITLES'}),
    pause:()=>{paused=true;calls.push('pause')},play:()=>{paused=false;calls.push('play')}};
  w.netflix={appContext:{state:{playerApp:{getAPI:()=>({videoPlayer:{getAllPlayerSessionIds:()=>['s1'],getVideoPlayerBySessionId:()=>player},
    getVideoMetadataByVideoId:()=>({getCurrentVideo:()=>({getTitle:()=>'Midnight Diner',isEpisodic:()=>true,getSeason:()=>({_season:{seq:1}}),getEpisodeNumber:()=>3,getEpisodeTitle:()=>'Ochazuke'})})}),
    getState:()=>({videoPlayer:{cadmiumPlayerRepository:{playersById:{s1:{a:{b:[{type:'timedtext',trackId:'T1',urls:[{url:'https://ipv4-c001.1.oca.nflxvideo.net/?o=1'}]}]}}}}}})}}}};
  // The page's own fetch of the subtitle file fails (as if blocked), so the background fallback is used.
  w.fetch=async()=>{throw new Error('cors')};
    v0={v,calls,time:x=>{t=x}};
  });
  const w=P.w,{v,calls,time}=v0;
  w.eval(['place.js','pop-host.js','netflix.js'].map(R).join('\n'));const SR=P.root;
  await sleep(2600);await until(()=>w.document.getElementById('tsumiage-nf'));
  const host=w.document.getElementById('tsumiage-nf');ok(!!host,'overlay is added to the page');
  time(2);await sleep(300);const q=sel=>SR.querySelector(sel);
  ok(q('.box') && !q('.box').hidden,'a subtitle shows at 2.0 s');
  const txt=[...SR.querySelectorAll('.box .ln')].map(l=>l.textContent);console.log('  lines:',JSON.stringify(txt));
  ok(txt[0]==='（健太）今日きょうは'&&txt[1]==='本を読よみたくなかった','two lines, with furigana in ruby');
  ok(SR.querySelectorAll('.box rt').length===2,'ruby from style refs and inline attributes');
  ok(!!w.document.querySelector('style') && w.document.head.textContent.includes('player-timedtext'),"Netflix's own subtitles are hidden");
  // Tap 読 (in みたくなかった) and expect 読む with its conjugation.
  const sp=[...SR.querySelectorAll('.box .c')].find(x=>x.textContent==='読');
  sp.dispatchEvent(new w.MouseEvent('click',{bubbles:true,composed:true,button:0}));
  await sleep(1500);
  await until(()=>P.frame&&P.frame.$('.dlw'));const F=P.frame,shown=()=>!P.el.classList.contains('off');ok(shown(),'the reader popup opens');
  console.log('  first entry:',F.text('.dlw'),'|',F.text('.dlr'),'|',F.text('.dlst'));
  ok(F.text('.dlw')==='読む'&&/past/.test(F.text('.dlst')),'読みたくなかった looks up 読む');
  const hl=[...SR.querySelectorAll('.c.hl')].map(x=>x.textContent).join('');console.log('  marked:',hl);ok(hl==='読みたくなかった','the whole conjugated word is marked');
  ok(calls.includes('pause'),'the video pauses on a tap');
  ok(!SR.querySelector('.c[data-k]'),'no word colors before the cards have come over');
  await F.press('[data-do=add]');ok(/New/.test(F.text('.dlst')),'+ Add: the word is New');
  const o=await F.w.T.XC.out(),c=o.c.find(x=>x.t!=='k');console.log('  saved:',JSON.stringify(c).slice(0,200));ok(c&&c.w==='読む'&&o.c.filter(x=>x.t!=='k').length===1,'word waits for the app');
  ok(c.s==='（健太）今日は本を読みたくなかった','sentence is the whole subtitle without furigana');
  ok(c.src==='Midnight Diner S1E3 Ochazuke','source is the show and episode');
  // The app comes up and goes again: colors.
  const A=await W.app();await until(()=>SR.querySelector('.c[data-k]'));
  const cols=k=>[...SR.querySelectorAll(`.c[data-k=${k}]`)].map(x=>x.textContent).join('');console.log('  new:',cols('new'),'| not in cards:',cols('nc'));
  ok(cols('new')==='読みたくなかった'&&/本/.test(cols('nc')),'word colors on the line: new, and not in the cards');
  ok(A.e("srsFind('読む','よむ').src")==='Midnight Diner S1E3 Ochazuke','the card is in the app');A.close();
  // Close with a click on the video: the click is swallowed and the video plays again.
  let netflixSaw=0;v.addEventListener('click',()=>netflixSaw++);
  v.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true}));
  v.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await sleep(100);
  ok(!shown()&&!SR.querySelector('.c.hl'),'a tap outside closes the popup');ok(netflixSaw===0,"Netflix doesn't see that tap");ok(calls[calls.length-1]==='play','the video plays again');
  // Second cue at 5 s, by clock time (00:00:05.000).
  time(5.5);await sleep(300);const l2=[...SR.querySelectorAll('.box .ln')].map(l=>l.textContent);console.log('  at 5.5 s:',JSON.stringify(l2));ok(l2[0]==='もう勉強べんきょうした？','second cue shows');
  time(8);await sleep(300);ok(q('.box').hidden,'nothing shows between cues');
  // Watch time: playing with Japanese audio counts.
  time(2);await sleep(3200);w.document.dispatchEvent(new w.MouseEvent('mousemove',{bubbles:true}));await sleep(1100);const pl=q('.pill').textContent;console.log('  clock:',pl);ok(/^積Listening \d:\d\dPauseSaveMidnight Diner/.test(pl),'the clock: time and show');
  w.document.dispatchEvent(new w.Event('visibilitychange'));Object.defineProperty(w.document,'hidden',{get:()=>true,configurable:true});w.dispatchEvent(new w.Event('pagehide'));await sleep(200);
  console.log('  sessions:',JSON.stringify(store.q.s));const ps=Object.values(store.q.s||{}),secs=ps.reduce((a,b)=>a+b.sec,0);
  ok(secs>=3&&ps.length===1&&ps[0].t==='Midnight Diner'&&ps[0].src==='Netflix'&&ps[0].start>0,'watch seconds are kept as a session for the show, with its start time');
  // Shift + point looks up without pausing.
  Object.defineProperty(w.document,'hidden',{get:()=>false,configurable:true});
  const n0=calls.length;const sp2=[...SR.querySelectorAll('.box .c')].find(x=>x.textContent==='今');
  sp2.dispatchEvent(new w.MouseEvent('mousemove',{bubbles:true,composed:true,shiftKey:true}));await sleep(1200);
  await until(()=>F.$('.dlw'));console.log('  hover entry:',F.text('.dlw'));ok(shown()&&F.text('.dlw')==='今日','Shift + point looks up 今日, as the app splits the line');ok(!calls.slice(n0).includes('pause'),'Shift + point does not pause');
  // Furigana off.
  await storage.local.set({set:{look:true,log:true,furi:false,pause:true}});await sleep(300);ok(SR.querySelectorAll('.box rt').length===0,'Furigana switch hides furigana');
  await storage.local.set({set:{look:false,log:true,furi:false,pause:true}});await sleep(300);ok(q('.box').hidden&&!w.document.head.textContent.includes('player-timedtext'),"Lookups off gives Netflix's own subtitles back");
  process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
