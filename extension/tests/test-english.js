// The blurred English line on Netflix, in a mock Netflix page (jsdom). Run: node extension/tests/test-english.js
const {world,ok,nap,until,R}=require('./world.js');
const T=(l,b)=>`<?xml version="1.0"?><tt xmlns="http://www.w3.org/ns/ttml" xmlns:ttp="http://www.w3.org/ns/ttml#parameter" ttp:tickRate="10000000" xml:lang="${l}"><body><div>${b}</div></body></tt>`;
const EN=T('en',`<p begin="0.8s" end="2.4s">I didn't want</p><p begin="2.5s" end="4.2s">to read [door closes]<br/>a book today.</p><p begin="4.9s" end="6.2s">Tom &amp; I studied.</p><p begin="7.4s" end="9s">Not this one.</p><p begin="12.1s" end="13s">[music]</p>`);
const JA=T('ja',`<p begin="1s" end="4s">今日は本を読みたくなかった</p><p begin="5s" end="7.5s">もう勉強した？</p><p begin="12s" end="14s">そうか。</p>`);
// One video: which tracks there are, and whether Netflix has the English file's address before its track is picked.
async function open(o){
  const W=world();let t=2,paused=false;const calls=[],D={W,calls,time:x=>t=x,pause:x=>{if(x!==undefined)paused=x;return paused}};
  const ja={trackId:'T1',bcp47:'ja',displayName:'日本語',rawTrackType:'SUBTITLES'},cc={trackId:'T3',bcp47:'en',rawTrackType:'CLOSEDCAPTIONS'},en={trackId:'T2',bcp47:'en',rawTrackType:'SUBTITLES'},forced={trackId:'T4',bcp47:'en',rawTrackType:'SUBTITLES',isForcedNarrative:true},pic={trackId:'T5',bcp47:'en',rawTrackType:'SUBTITLES',isImageBased:true},none={trackId:'T0',isNoneTrack:true};
  const list=o.none?[none,ja,forced,pic]:[none,ja,forced,pic,cc,en],urls=[{type:'timedtext',trackId:'T1',urls:[{url:'https://a.nflxvideo.net/ja'}]}],addr={type:'timedtext',trackId:'T2',urls:[{url:'https://a.nflxvideo.net/en'}]};
  if(o.ready)urls.push(addr);let cur=ja;D.cur=()=>cur.trackId;
  W.nflx=async u=>/nflxvideo/.test(u)?{ok:!(o.bad&&/en$/.test(u)),status:500,text:async()=>/en$/.test(u)?EN:JA}:W.fetch(u);
  const P=D.P=W.page('https://www.netflix.com/watch/81234567','<!doctype html><html><head></head><body><video></video><div class="player-timedtext"></div></body></html>',['page.js'],w=>{
    const v=w.document.querySelector('video');for(const[k,f]of Object.entries({currentTime:()=>t,paused:()=>paused,readyState:()=>4,ended:()=>false}))Object.defineProperty(v,k,{get:f});
    const player={getMovieId:()=>D.movie||81234567,getCurrentTime:()=>t*1000,getAudioTrack:()=>({bcp47:'ja'}),getTimedTextTrack:()=>cur,getTimedTextTrackList:()=>list,
      setTimedTextTrack:x=>{calls.push('set '+x.trackId);cur=x;if(x===en&&!o.never)setTimeout(()=>urls.push(addr),600)},pause:()=>{paused=true;calls.push('pause')},play:()=>{paused=false;calls.push('play')}};
    w.netflix={appContext:{state:{playerApp:{getAPI:()=>({videoPlayer:{getAllPlayerSessionIds:()=>['s1'],getVideoPlayerBySessionId:()=>player},getVideoMetadataByVideoId:()=>null}),getState:()=>({videoPlayer:{cadmiumPlayerRepository:{playersById:{s1:{a:{b:urls}}}}}})}}}};
    let files=0;w.fetch=async u=>{if(/en$/.test(u))D.files=++files;if(o.page===false)throw Error('cors');return W.nflx(u)}});
  const w=D.w=P.w;w.eval(['place.js','pop-host.js','netflix.js'].map(R).join('\n'));const S=P.root;D.q=s=>S.querySelector(s);
  D.txt=()=>{const e=D.q('.en');return !e||e.hidden?'':e.querySelector('span').innerHTML.replaceAll('<br>',' / ')};D.lift=()=>D.q('.box').style.getPropertyValue('--lift');
  D.mouse=()=>w.document.dispatchEvent(new w.MouseEvent('mousemove',{bubbles:true}));D.ja=()=>[...S.querySelectorAll('.box .ln')].map(x=>x.textContent).join('/');
  await until(()=>D.ja(),6000);return D}
const X={
  async ready(){const D=await open({ready:1});await until(()=>D.txt());
    ok(D.txt()==="I didn't want / to read / a book today.",'the English for the whole line, over two of its own, without the sounds, with nothing to press');
    const css=D.q('style').textContent;ok(/\.en span\{[^}]*filter:blur\(/.test(css)&&/\.en span:hover\{filter:none/.test(css),'blurred until the mouse is over it');
    ok(!D.calls.length&&D.ja()==='今日は本を読みたくなかった','the video plays on, and the Japanese and its track are left as they are');
    await nap(250);ok(D.lift()==='13vh','room under the line');const m=x=>x.dispatchEvent(new D.w.MouseEvent('mousemove',{bubbles:true,composed:true}));m(D.q('.en span'));await nap(2800);ok(D.lift()==='21vh','the mouse rests on it: the line stays where it is');
    D.time(8);await nap(300);ok(D.q('.box').hidden&&D.lift()==='21vh','also between two lines');m(D.w.document.body);await nap(2800);ok(D.lift()==='13vh','the mouse goes: back down');
    D.time(5.5);await nap(300);ok(D.ja()==='もう勉強した？'&&D.txt()==='Tom &amp; I studied.'&&D.files===1,"the next line's English, with no new download, and not the line after it");
    D.time(12.5);await nap(300);ok(D.ja()==='そうか。'&&!D.txt(),'a line Netflix has no English for: only the Japanese');
    D.time(2);D.movie=99;await until(()=>D.files===2,3000);await until(()=>D.txt());ok(D.files===2&&!!D.txt(),'the next episode gets its own')},
  async swap(){const D=await open({});await until(()=>D.calls.length,3000);await nap(300);ok(D.cur()==='T2'&&D.ja()==='今日は本を読みたくなかった'&&!D.txt(),'the address only comes once the track is picked: the Japanese line stays up meanwhile');
    await until(()=>D.txt(),6000);await nap(1500);ok(/a book today/.test(D.txt())&&D.cur()==='T1'&&D.calls.join()==='set T2,set T1'&&!!D.ja(),"it loads, and the student's own Japanese track is back")},
  async cors(){const D=await open({ready:1,page:false});await until(()=>D.txt());ok(/a book today/.test(D.txt()),'the page may not fetch the file: the extension does')},
  async bad(){const D=await open({ready:1,bad:1});await until(()=>/didn't load/.test(D.q('.pill').textContent),4000);const n=D.files;await nap(2500);ok(/didn't load/.test(D.q('.pill').textContent)&&!D.txt()&&!!D.ja()&&D.files===n,'it fails: a note, only the Japanese, and it does not keep trying')},
  async never(){const D=await open({never:1});await until(()=>/didn't load/.test(D.q('.pill').textContent),14000);ok(/didn't load/.test(D.q('.pill').textContent)&&D.cur()==='T1'&&!!D.ja(),'the address never comes: a note, and the Japanese track is back')},
  async none(){const D=await open({none:1});await nap(2500);ok(!D.txt()&&!D.files&&!D.q('.pill').textContent&&D.lift()!=='13vh','no English text subtitles on Netflix: nothing changes')}};
Promise.all(Object.entries(X).map(([k,f])=>f().catch(e=>ok(false,k+' '+(e&&e.stack||e))))).then(()=>process.exit());
