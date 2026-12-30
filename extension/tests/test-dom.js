// Fallback: Netflix's player can't be read, so the extension mirrors the subtitles Netflix draws on screen.
// Also: an English track leaves Netflix alone, and picture subtitles give a note.
const {world,ok,nap:sleep,until}=require('./world.js');
const W=world();
const page=netflix=>{const P=W.page('https://www.netflix.com/watch/1','<!doctype html><html><head></head><body><video></video><div class="player-timedtext"><div class="player-timedtext-text-container"><span style="font-size:12px">きょう</span></div><div class="player-timedtext-text-container"><span style="font-size:30px">今日は</span><br><span style="font-size:30px">寒いね</span></div></div></body></html>',['page.js','place.js','pop-host.js','netflix.js'],w=>{if(netflix)w.netflix=netflix});P.sr=()=>P.root;return P};
const nf=sub=>({appContext:{state:{playerApp:{getAPI:()=>({videoPlayer:{getAllPlayerSessionIds:()=>['s'],getVideoPlayerBySessionId:()=>({getMovieId:()=>1,getCurrentTime:()=>0,getAudioTrack:()=>({bcp47:'en'}),getTimedTextTrack:()=>sub})}}),getState:()=>({})}}}});
(async()=>{
  // 1. No Netflix player to read.
  let P=page(null);await sleep(10500);
  let lines=[...P.sr().querySelectorAll('.box .ln')].map(l=>l.textContent);console.log('  mirrored:',JSON.stringify(lines));
  ok(JSON.stringify(lines)==='["今日は","寒いね"]','screen subtitles are mirrored, furigana left out');
  ok(P.w.document.head.textContent.includes('player-timedtext'),"Netflix's own copy is hidden");
  const sp=[...P.sr().querySelectorAll('.box .c')].find(x=>x.textContent==='寒');sp.dispatchEvent(new P.w.MouseEvent('click',{bubbles:true,composed:true,button:0}));await until(()=>P.frame&&P.frame.$('.dlw'));
  console.log('  lookup:',P.frame.text('.dlw'));ok(P.frame.text('.dlw')==='寒い','tapping 寒 looks up 寒い');
  P.w.close();
  // 2. English subtitles: nothing changes.
  P=page(nf({trackId:'E',bcp47:'en',displayName:'English'}));await sleep(2500);
  ok(P.sr().querySelector('.box').hidden&&!P.w.document.head.textContent.includes('player-timedtext'),'English subtitles are left alone');P.w.close();
  // 3. Picture subtitles.
  P=page(nf({trackId:'J',bcp47:'ja',displayName:'日本語',isImageBased:true}));await sleep(2500);
  console.log('  note:',P.sr().querySelector('.pill').textContent);ok(/pictures/.test(P.sr().querySelector('.pill').textContent),'picture subtitles get a note');
  process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
