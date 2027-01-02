
// ---- Video player: a video file with Japanese subtitles you can tap to look words up, and the English blurred under them ----
// The subtitles come from the file itself (mkv.js) or from a subtitle file the student adds, which goes to its place by its language.
// Scene loop is an optional mode inside it: one short scene worked through the listening guide's steps.
// Pick a scene (about 2 minutes), watch it with no subtitles, with Japanese subtitles, line by line saying each line aloud,
// with no subtitles again, then the whole episode with no subtitles. Time counts toward Listening while it plays.
const SCP=STORE+'-scene',SCLEN=[60,120,180];
const SCST=[['Pick a scene','場面'],['No subtitles','字幕なし'],['Japanese subtitles','日本語字幕'],['Line by line','一文ずつ'],['No subtitles again','もう一度'],['Whole episode','全部']];
const scAll=()=>{try{return JSON.parse(localStorage.getItem(SCP)||'{}')}catch(e){return{}}};
function scStore(k,o){const a=scAll();a[k]=Object.assign(a[k]||{},o,{at:Date.now()});const ks=Object.keys(a).filter(z=>z!=='_');
  if(ks.length>60)ks.sort((p,q)=>a[p].at-a[q].at).slice(0,ks.length-60).forEach(z=>delete a[z]);try{localStorage.setItem(SCP,JSON.stringify(a))}catch(e){}}
const scClock=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
let sc=null;

// Opening: from a video file on this device.
function scFile(f){if(!f)return;if(f.type&&!/^video\//.test(f.type)&&!/\.(mkv|mp4|m4v|webm|mov)$/i.test(f.name)){banner('Pick a video file, like an MP4, MKV or WebM.',true);return}
  scOpen({file:f,name:f.name.replace(/\.[^.]+$/,'')})}
// A video file of the student's own counts toward the title in Now that its file name contains (葬送のフリーレン 03.mkv
// counts toward 葬送のフリーレン). One in Library goes to Now once it gets time. A file name is no title, so none is added.
function scNowHit(o){if(!o.name)return null;const k=lnowKey(o.name),has=b=>ttNames(b).some(t=>{const q=lnowKey(t);return q.length>1&&k.includes(q)});
  const b=st.bc.filter(b=>!b.st).find(has)||st.bc.find(b=>b.st&&has(b));if(b&&b.st&&o.sp)return null;if(b&&b.st){delete b.st;refresh()}return b||null}
function scOpen(o){if(sc)scClose();if(typeof ytClose==='function')ytClose();if(o.sp)vsOn(o.sp);
  const k=o.key||'f:'+o.file.name+'|'+o.file.size,saved=scAll()[k]||{},lg=lgNew(o.name,o.link||(st.bc.find(b=>!b.st&&o.add&&ttNames(b).includes(o.add))||scNowHit(o)||{}).t);lg.vid=true;lg.src='Video player';
  const w=document.createElement('div');w.id='scw';w.setAttribute('role','dialog');w.setAttribute('aria-label','Video player');
  w.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="scRec"></button><button type="button" class="prim" id="scX" aria-label="${o.sp?vsLab():'Save your watching time and close the player'}">${o.sp?vsLabH():'Save'}</button><select id="scLink" aria-label="Count watching time toward">${lgOpts(lg,o.add,'YouTube')}</select></span><b class="rttl">${esc(o.name)}</b></div>
    <div class="ytbox scbox"><div class="ytfr" id="scFr"><video id="scV" playsinline controls controlslist="nofullscreen" preload="auto"></video><button type="button" class="ytfsx" id="scFsX" aria-label="Leave full screen">×</button></div>
    <div id="scLn" class="ytsub" hidden><div id="scSub" class="tslook" lang="ja"></div><div id="scEn" lang="en" hidden></div></div>
    <div class="ytctl"><div class="ytgrp"><details class="ytmenu" id="scSubM"><summary class="btnl">Subtitles</summary><div class="ytpop" id="scSubP"></div></details><button type="button" id="scLoop" title="Work through one short scene in 5 steps">Scene loop</button></div><button type="button" id="scFs" title="Full screen with the subtitle line (F)">Full screen</button></div><div id="scC"></div></div>`;
  document.body.append(w);
  sc=Object.assign({o,k,w,lg,step:-1,len:saved.len||120,cues:null,en:null,done:saved.done||[],s:null,e:null,mode:null,stopAt:null,li:0,shown:-1,ready:false,title:o.name,
    fj:null,fe:null,mk:null,look:0,tm:{},mks:{},pj:saved.pj||'',pe:saved.pe||''},scFiles(subAll()[k]));
  // Pick up an unfinished scene, or start where the last finished one ended, or where the video was.
  const cur=saved.cur;if(cur&&cur.s!=null){sc.s=cur.s;sc.e=cur.e;sc.resume=cur.step||0}if(o.t>1)sc.at=o.t;else if(!sc.resume&&sc.done.length)sc.at=sc.done[sc.done.length-1][1];
  $('scX').onclick=scClose;$('scFs').onclick=$('scFsX').onclick=scFull;$('scLink').onchange=e=>lgPick(lg,e.target,o.add,'YouTube');
  if(!o.sp)tfOpen(lg,{kd:'video',name:o.name,live:()=>w.isConnected,sel:()=>w.querySelector('#scLink'),link:()=>lg.link,draw:()=>{w.querySelector('#scLink').innerHTML=lgOpts(lg,o.add,'YouTube')},
    hold:()=>{const on=scPlaying();if(on)scPause();return()=>{if(on&&sc&&sc.w===w)scPlay()}},set(t){lg.link=t;lg.got=tfMove(lg.got,{link:t});this.draw();opSave()}});
  sc.tick=setInterval(scPoll,100);sc.sec=setInterval(()=>{let pos=null,rate=1;try{if(scPlaying()){pos=scT();rate=sc.p.playbackRate||1}}catch(e){}lgTick(lg,pos,rate);scRecSay()},1000);$('scRec').onclick=()=>{if(!sc||!sc.ready)return;if(scPlaying())scPause();else scPlay();scBtn();scRecSay()};
  sc.kd=e=>{if(!sc||document.querySelector('.lscrim')||/^(INPUT|SELECT|TEXTAREA)$/.test((e.target||{}).tagName||''))return;
    if(e.key==='Escape'){const m=$('scSubM');if(m.open){e.preventDefault();m.open=false;return}const big=w.classList.contains('ytbig');if(big&&dPop)return;e.preventDefault();big?scFull():scClose()}else if(e.key==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();scFull()}else if(e.key===' '&&e.target.tagName!=='BUTTON'){const b=w.querySelector('#scC .scmain');if(b){e.preventDefault();b.click()}else if(sc.step<0&&e.target.tagName!=='VIDEO'&&sc.ready){e.preventDefault();scPlaying()?scPause():scPlay()}}
    else if(sc.step===3&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();scLine(e.key==='ArrowRight'?1:-1)}};
  document.addEventListener('keydown',sc.kd);
  w.addEventListener('click',e=>{const m=$('scSubM');if(m.open&&!m.contains(e.target))m.open=false});
  // Pointing at the lines, Japanese or English, pauses, and moving off them plays on. A mouse only on its way to the buttons under them doesn't count.
  $('scLn').onpointerenter=e=>{if(e.pointerType!=='mouse'||!sc)return;clearTimeout(sc.hT);if(!sc.hp&&ytHovOn())sc.hT=setTimeout(()=>{if(sc&&!dPop&&$('scSub').textContent+$('scEn').textContent&&scPlaying()){sc.hp=true;scPause()}},150)};
  $('scLn').onpointerleave=e=>{if(e.pointerType!=='mouse'||!sc)return;clearTimeout(sc.hT);if(sc.hp)sc.hT=setTimeout(()=>{if(sc&&sc.hp&&!dPop){sc.hp=false;scPlay()}},250)};
  $('scLoop').onclick=()=>scGo(0);$('scSubM').ontoggle=()=>{if($('scSubM').open)$('scSubP').scrollIntoView({block:'nearest'})};$('scSubP').onclick=scSubTap;$('scSubP').onchange=scSubSet;$('scEn').onclick=e=>{if(e.target.closest('span'))$('scEn').classList.toggle('on')};
  // The shift saved before belonged to the file, wherever that file now goes.
  sc.tm={off:sc.fe&&sc.fe.mv?0:saved.off||0,offv:saved.offv||0,offe:saved.offe!=null?saved.offe:sc.fe&&sc.fe.mv&&saved.off||0,offev:saved.offev||0};scPick();scVideo();
  scDraw();if(!o.sp)tourAuto('video')}

// ----- Where the lines come from -----
// What's kept for a video is the files the student added: a Japanese one, and an English one in en. One saved as Japanese before the player told
// the two apart goes to its place here (mv), and there the video's own English comes first, since it's in time with the video.
function scFiles(r){let fj=null,fe=null;if(r){if(r.cues&&r.cues.length){if(subLang(r.cues)!=='en')fj={name:r.name,cues:r.cues};else if(!r.en)fe={name:r.name,cues:r.cues,mv:1}}if(r.en&&r.en.cues)fe=r.en}return{fj,fe}}
const scLang=t=>{const g=/^ja|^jp/i.test(t.lang)?'ja':/^en/i.test(t.lang)?'en':/^(und|mis|mul|zxx)?$/i.test(t.lang)?'':'x',c=t.cues.length>4?subLang(t.cues):'';return c==='ja'?'ja':c==='x'?'x':c==='en'?(g==='x'?'x':'en'):g};
// The video's own tracks in one language, the fullest one first: not one with only signs or songs, a commentary, or the one with sounds written out when there's a plain one.
function scTracks(l){if(!sc.mk)return[];const T=sc.mk.tr.filter(t=>t.cues.length&&scLang(t)===l),most=Math.max(0,...T.map(t=>t.cues.length)),
  bad=t=>(t.comm||/comment|解説/i.test(t.name)?8:0)+(t.forced||SUBSIGN.test(t.name)||/forced/i.test(t.name)?4:0)+(t.cues.length<most*.4?4:0)+(t.hi||/sdh|\bcc\b|hearing/i.test(t.name)?1:0)+(/dub/i.test(t.name)?1:0)-(t.def?.1:0);
  return T.map(t=>[bad(t),t]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
// The two lines on screen: what the student picked, or else their own file, or else the video's.
function scPick(){const was=sc.cues,one=(p,f,T,mv)=>{if(p==='0')return null;const t=T.find(x=>'v'+x.n===p);if(t)return[t.cues,t.name,'v'+t.n];if(f&&(p==='f'||!mv||!T.length))return[f.cues,f.name,'f'];return T[0]?[T[0].cues,T[0].name,'v'+T[0].n]:null};
  const j=one(sc.pj,sc.fj,scTracks('ja')),e=one((scAll()._||{}).noEn?'0':sc.pe,sc.fe,scTracks('en'),sc.fe&&sc.fe.mv);
  sc.cues=j&&j[0];sc.jn=j?j[2]:'0';sc.en=e&&e[0];sc.in=e?e[2]:'0';scOffs();
  if(was!==sc.cues)sc.now=null;scNote();scMenu();scLnSay()}
// Reading what's inside the file, once the video is ready to play.
async function scInside(){const me=sc,on=()=>sc===me;me.look=1;scNote();const up=()=>{if(on())scPick()};
  try{const M=await mkOpen(me.o.file);if(!on())return;if(M){me.mk=M;const o={alive:on,up,busy:()=>scPlaying()&&me.p.readyState<3},T=M.tr.filter(t=>t.kind!=='pic'&&t.kind!=='no'),near=T.filter(t=>scLang(t)!=='x'),far=T.filter(t=>!near.includes(t));
      if(near.length)await mkRead(M,near,o);if(far.length&&on()&&!scTracks('ja').length)await mkRead(M,far,o)}}catch(e){console.warn('subtitles in the file',e)}
  if(on()){me.look=0;scPick()}}
// The Subtitles menu: a line for each language, a file, and the timing.
function scMenu(){const P=$('scSubP');if(!P)return;const opt=(l,f,id)=>{const T=scTracks(l),o=T.map((t,i)=>['v'+t.n,'From the video'+(T.length>1?(t.name?': '+t.name:' '+(i+1)):'')]);if(f)o.push(['f',f.name]);if(o.length)o.push(['0','Off']);else o.push(['0',sc.look?'Looking…':'None']);
    return o.map(([v,t])=>`<option value="${v}"${v===id?' selected':''}>${esc(t)}</option>`).join('')};
  const time=(l,on)=>on?`<div class="scoff"><span>Timing</span><button type="button" data-off="-0.5" data-l="${l}" title="Show the lines earlier" aria-label="${LN[l]}, half a second earlier">−</button><span class="scofn" data-l="${l}">${scOffT(l)}</span><button type="button" data-off="0.5" data-l="${l}" title="Show the lines later" aria-label="${LN[l]}, half a second later">+</button>${subMkB(scMk(l),l,LN[l]+', line up')}</div>`:'',LN={j:'Japanese',e:'English'},h=`<div class="scsl"><span>Japanese</span><select data-l="j" aria-label="Japanese subtitles">${opt('ja',sc.fj,sc.jn)}</select>${scAddF('j')}</div>${time('j',sc.cues)}<div class="scsl"><span>English</span><select data-l="e" aria-label="English subtitles">${opt('en',sc.fe,sc.in)}</select>${scAddF('e')}</div>${time('e',sc.en)}${sc.cues||sc.en?`<p class="mute small submkt">${subMkT(Object.keys(scMk('j')).length?scMk('j'):scMk('e'))}</p>`:''}`;
  if(P._h!==h){P._h=h;P.innerHTML=h}}
// l: the line it's for, j or e.
const scAddF=l=>`<label class="btnl" title="Add ${l==='j'?'a Japanese':'an English'} subtitle file">Add file<input type="file" data-subf="${l}" aria-label="Add ${l==='j'?'a Japanese':'an English'} subtitle file" accept="${SUBACC}" hidden></label>`;
// Each language has its own shift, one for a file the student added and one for the video's own lines: two files can be off by different amounts.
const scTk=l=>l==='j'?sc.jn==='f'?'off':'offv':sc.in==='f'?'offe':'offev',scOffT=l=>{const n=sc.tm[scTk(l)];return(n>0?'+':'')+n.toFixed(1)+' s'};
function scOffs(){sc.off=sc.tm[scTk('j')];sc.eo=sc.tm[scTk('e')]}
// The two clicks that line it up (subMark), kept for the track or file on now: another one starts afresh.
function scMk(l){const c=l==='j'?sc.jn:sc.in,a=sc.mks;if(!a[l]||a[l].c!==c)a[l]={c,m:{}};return a[l].m}
function scSubTap(e){const b=e.target.closest('[data-off],[data-mk]');if(!b)return;const l=b.dataset.l,k=scTk(l),d=b.dataset.mk?subMark(scMk(l),b.dataset.mk,scT(),sc.tm[k]):Math.round((sc.tm[k]+ +b.dataset.off)*10)/10;
  if(d!=null){sc.tm[k]=d;scStore(sc.k,{[k]:d});scOffs()}const P=$('scSubP');P.querySelector(`.scofn[data-l=${l}]`).textContent=scOffT(l);if(b.dataset.mk)subMkSay(P,l,scMk(l));P._h=''}
function scSubSet(e){const s=e.target;if(s.dataset.subf!=null){scSubAdd(s);return}const l=s.dataset.l,v=s.value;if(l==='j'){sc.pj=v;scStore(sc.k,{pj:v})}
  // English off stays off for the next videos too, until it's picked again.
  else if(l==='e'){if(v!=='0'){sc.pe=v;scStore(sc.k,{pe:v})}scStore('_',{noEn:v==='0'?1:0})}scPick();if(l==='j'&&sc.step>=0)scDraw()}
async function scSubAdd(f){const file=f.files[0],me=sc;f.value='';if(!file||!sc)return;let cues=[];try{cues=subTidy(subParse(await subText(file)))}catch(e){}if(sc!==me)return;
  if(!cues.length){banner("That file has no subtitle lines Tsumiage can read. Use an .srt, .vtt or .ass file.",true);return}
  // It goes on the line it was added to, unless it's plainly in the other language.
  const to=f.dataset.subf,is=subLang(cues),en=is==='en'||is!=='ja'&&to==='e';if(en!==(to==='e'))banner(en?"That file is in English, so it's on the English line.":"That file is in Japanese, so it's on the Japanese line.");if(en){sc.fe={name:file.name,cues};sc.pe='f'}else{sc.fj={name:file.name,cues};sc.pj='f'}
  // A new file starts at its own timing. The shift was for the one before it.
  sc.tm[en?'offe':'off']=0;delete sc.mks[en?'e':'j'];scStore(sc.k,{off:sc.tm.off,offe:sc.tm.offe,...(en?{pe:'f'}:{pj:'f'})});if(en)scStore('_',{noEn:0});subSave(sc.k,Object.assign(sc.fj?{name:sc.fj.name,cues:sc.fj.cues}:{name:'',cues:[]},sc.fe?{en:sc.fe}:{}));
  scPick();if(!en&&sc.s!=null)scSetStart(sc.s);scDraw()}
// The one line of help under the buttons.
function scNote(){const n=$('scNt');if(!n)return;const shut=sc.mk&&sc.mk.tr.filter(t=>/^(ja)?$/.test(scLang(t))&&/pic|no/.test(t.kind)),pic=shut&&shut.some(t=>t.kind==='pic');
  const h=sc.cues?(sc.step<0?'<span>Tap a word in the subtitles to look it up.</span>':''):sc.pj==='0'?'':sc.look?'<span>Looking for subtitles in the video…</span>':`<span>${shut&&shut.length?`The subtitles in this video are ${pic?'pictures':"in a format Tsumiage can't read"}, so words can't be tapped. Add a Japanese subtitle file (.srt, .vtt or .ass) instead.`:'Add Japanese subtitles (.srt, .vtt or .ass) to tap words.'}</span> ${scAddF('j')}`;
  if(n._h!==h){n._h=h;n.innerHTML=h}}
// Full screen with the subtitle line over the video. The browser's own button shows the video alone, so it's hidden where the browser allows that.
// A phone turns sideways for a wide video, as that button did.
function scFull(){vFull(sc,()=>{try{if(sc&&Math.min(screen.width,screen.height)<600&&sc.p.videoWidth>sc.p.videoHeight)screen.orientation.lock('landscape').catch(()=>{})}catch(e){}})}
// The timer pill at the top: the same one every reader and player has.
function scRecSay(){if(sc)recPill($('scRec'),{sec:sc.lg.sec,on:sc.lg.on,verb:'watching',to:'Listening'})}
function scClose(){if(!sc)return;if(sc.fsOn&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});dictAway();clearInterval(sc.tick);clearInterval(sc.sec);document.removeEventListener('keydown',sc.kd);lgCommit(sc.lg,true);const met=mtLine(sc),lg=sc.lg,sm=Math.round(lg.done/60),sd=key(today());
  try{sc.p.pause();sc.p.removeAttribute('src');sc.p.load()}catch(e){}if(sc.url)URL.revokeObjectURL(sc.url);
  if(typeof dClose==='function')dClose();sc.w.remove();sc=null;const v=vs;vsOff();opSave();if(!v||sm)savedNote({m:sm,cat:lg.cat||1,to:lg.link||'',from:lg.link?'':lg.name||'',met,got:lg.got,undo:()=>ssBack(sd,lg.cat||1,sm,lg.link)})}

// The player, behind one set of calls.
function scVideo(){const v=$('scV');sc.p=v;sc.url=URL.createObjectURL(sc.o.file);v.src=sc.url;
  v.onloadedmetadata=()=>{if(!sc)return;const first=!sc.ready;sc.ready=true;const a=sc.at||sc.s;if(a&&first)v.currentTime=Math.min(a,v.duration||a);if(first)scInside();scDraw()};
  v.onplay=()=>{sc.lp=sc.hp=false;sc.lg.on=true;scBtn()};v.onpause=()=>{sc.lg.on=false;lgCommit(sc.lg,false);scBtn()};v.onended=()=>{sc.lg.on=false;scBtn()};
  v.onerror=()=>{const n=$('scMsg');if(n)n.textContent="This browser can't play that file. MP4 (H.264) plays almost everywhere. Some MKV files only play in Chrome or Edge."}}
const scT=()=>{try{return sc.p.currentTime||0}catch(e){return 0}};
const scDur=()=>{try{return sc.p.duration||0}catch(e){return 0}};
const scPlaying=()=>{try{return !sc.p.paused&&!sc.p.ended}catch(e){return false}};
function scSeek(t){try{sc.p.currentTime=Math.max(0,t)}catch(e){}}
function scPlay(){try{const r=sc.p.play();r&&r.catch&&r.catch(()=>{})}catch(e){}}
function scPause(){try{sc.p.pause()}catch(e){}}
// Subtitle lines, with the timing nudge applied.
function scCue(t){const c=sc.cues;if(!c)return -1;let i=-1;for(let k=0;k<c.length;k++){if(c[k].s+sc.off>t)break;if(t<c[k].e+sc.off)i=k}return i}
// The last line before this moment.
function scCueB(t){const c=sc.cues;let i=-1;while(i+1<c.length&&c[i+1].s+sc.off<=t)i++;return i}
// The English that goes with a Japanese line: what shares enough time with it, since the two are never cut in exactly the same places. With no line, what's being said now.
function scEnOf(t,cu){const d=sc.eo,L=sc.en;let l;if(cu){const [b,e]=cu,by=c=>Math.min(c.e+d,e)-Math.max(c.s+d,b);l=L.filter(c=>by(c)>=Math.min(.5,(c.e-c.s)/2,(e-b)/2));if(!l.length)l=L.filter(c=>by(c)>0).sort((x,y)=>by(y)-by(x)).slice(0,1)}
  else l=L.filter(c=>c.s+d<=t&&t<c.e+d);
  return [...new Set(l.map(c=>c.t.replace(/\n(?=\s*[-–—♪])/g,'\r').replace(/\n/g,' ').replace(/\r/g,'\n')))].join('\n')}
const scUse=()=>sc.step<0||sc.step===2||sc.step===3;
function scLnSay(){const L=$('scLn');if(!L)return;L.hidden=!(sc.cues&&scUse()||sc.en&&sc.step<0);$('scSub').hidden=!sc.cues;$('scEn').hidden=!(sc.en&&sc.step<0)}
function scLines(){if(sc.s==null)return[];if(sc.cues){const L=sc.cues.filter(c=>c.e+sc.off>sc.s+.3&&c.s+sc.off<sc.e-.3).map(c=>({s:c.s+sc.off,e:c.e+sc.off,t:c.t}));if(L.length)return L}
  const out=[];for(let t=sc.s;t<sc.e-.5;t+=5)out.push({s:t,e:Math.min(sc.e,t+5),t:''});return out}
function scSetStart(t){const c=sc.cues;let s=t;if(c){const i=c.findIndex(x=>x.e+sc.off>t);if(i>=0&&c[i].s+sc.off<t+4)s=c[i].s+sc.off-.3}
  s=Math.max(0,s);let e=s+sc.len;if(c){const j=c.findIndex(x=>x.s+sc.off<e&&x.e+sc.off>e);if(j>=0&&c[j].e+sc.off-e<15)e=c[j].e+sc.off+.3}
  const d=scDur();if(d&&e>d)e=d;sc.s=s;sc.e=e;sc.resume=0;scStore(sc.k,{cur:{s,e,step:0}})}

// Play the scene (it stops at the end and goes back to the start), one line, or the whole video.
function scRun(mode){if(sc.s==null&&mode!=='free')return;if(scPlaying()&&sc.mode===mode&&mode!=='line'){scPause();return}
  sc.mode=mode;if(mode==='scene'){const t=scT();if(t<sc.s-.5||t>=sc.e-.3)scSeek(sc.s);sc.stopAt=sc.e}
  else if(mode==='line'){const L=scLines()[sc.li];if(!L)return;scSeek(L.s-.15);sc.stopAt=L.e+.25}
  else if(mode==='free'){if(sc.step===5&&!sc.whole){sc.whole=1;scSeek(0)}sc.stopAt=null}
  scPlay();scBtn()}
function scPoll(){if(!sc||!sc.ready)return;const t=scT(),on=scPlaying();
  if(on&&sc.stopAt!=null&&t>=sc.stopAt-.05){scPause();if(sc.mode==='scene')scSeek(sc.s);sc.stopAt=null;sc.mode=null;scBtn()}
  // Subtitles show when just playing the video, and in the Scene loop steps that use them: the scene with subtitles, and line by line.
  // Between lines the last one stays, dimmed, so it can still be tapped.
  const el=$('scSub');if(!el)return;let txt='',old=false,cu=null,pr=null;
  if((sc.step===2||sc.step<0)&&sc.cues){const i=scCue(t);if(i>=0){txt=sc.cues[i].t;cu=[sc.cues[i].s+sc.off,sc.cues[i].e+sc.off]}else{old=true;const b=sc.cues[scCueB(t)];txt=b?b.t:'';if(b)pr=[b.s+sc.off,b.e+sc.off]}}
  else if(sc.step===3){const L=scLines()[sc.li];txt=L?L.t:'';if(L)cu=[L.s,L.e]}
  $('scLn').classList.toggle('old',old);
  if(sc.en&&sc.step<0){const en=$('scEn'),now=cu?'':scEnOf(t),q=scEnOf(t,cu)||pr&&!now&&scEnOf(t,pr)||'';if(en._t!==q){en._t=q;en.classList.remove('on');en.innerHTML=q?`<span title="Point at it or tap to show the English">${esc(q)}</span>`:''}en.classList.toggle('now',!!now)}
  if(cu||pr)sc.now=cu||pr;if(txt!==el.textContent){el.textContent=txt;if(on&&cu)mtRead(sc,txt);if(txt&&typeof mnScan==='function'){MN.q=MN.q.then(()=>{mnClear()});mnScan(el,true,sc.title)}}
  if(sc.step===0){const r=$('scNow');if(r)r.textContent=scClock(t)}}
function scBtn(){if(!sc)return;scRecSay();const on=scPlaying();sc.w.querySelectorAll('[data-run]').forEach(b=>{const m=b.dataset.run,me=on&&(sc.mode===m||m==='free'&&!sc.mode);
  b.textContent=me&&m!=='line'?'Pause':b.dataset.l})}

// One step on screen at a time.
function scGo(n){scPause();sc.mode=null;sc.stopAt=null;sc.step=n;sc.whole=0;if(n===3)sc.li=Math.min(sc.li,Math.max(0,scLines().length-1));
  if(n>=1&&n<=4){scSeek(sc.s);scStore(sc.k,{cur:{s:sc.s,e:sc.e,step:n}})}$('scSub').textContent='';scDraw()}
function scDraw(){if(!sc)return;const c=$('scC'),n=sc.step,[en,ja]=SCST[Math.max(0,n)],dots=SCST.slice(1).map((_,i)=>`<i class="${i+1<n?'did':i+1===n?'now':''}"></i>`).join('');
  const head=n>0?`<div class="schd"><span class="scdots" aria-hidden="true">${dots}</span><span class="mute small">Scene loop · Step ${n} of 5</span><button type="button" class="linkb scout" id="scOut">Leave Scene loop</button></div>`:'';
  const play=(l,m)=>`<button type="button" class="prim scmain" data-run="${m}" data-l="${l}">${l}</button>`;
  const span=sc.s!=null?`${scClock(sc.s)} to ${scClock(sc.e)}`:'';let body='',nav='';
  $('scSubM').hidden=n===1||n>3;$('scLoop').hidden=n>=0;scLnSay();
  if(n<0)body='';
  else if(n===0){
    body=`<p>Work through one short scene in 5 steps. Play the video and tap <b>Start here</b> where you want it to begin.</p>
      <div class="scrow"><button type="button" class="prim" id="scStart">Start here</button><span class="mute small">at <span id="scNow">${scClock(scT())}</span></span></div>
      <div class="lseg sclen" role="tablist" aria-label="Scene length">${SCLEN.map(x=>`<button type="button" data-len="${x}" aria-selected="${sc.len===x}">${x/60} min</button>`).join('')}</div>
      ${span?`<p class="scspan">Scene: <b>${span}</b> <button type="button" class="linkb" id="scSee">Watch from there</button></p>`:''}
      ${sc.done.length?`<p class="mute small">Scenes done in this video: ${sc.done.length}</p>`:''}`;
    nav=`<button type="button" id="scOut">Leave Scene loop</button>${sc.resume&&span?`<button type="button" id="scRes">Back to step ${sc.resume}</button>`:''}<button type="button" class="prim" id="scNext"${span?'':' disabled'}>Next</button>`}
  else if(n===1)body=`<p>Watch the scene with no subtitles. Guess what's happening and what people are saying.</p><div class="scrow">${play('Play scene','scene')}</div>`;
  else if(n===2)body=`<p>Watch it again with Japanese subtitles. Tap a word you don't know to look it up.</p><div class="scrow">${play('Play scene','scene')}</div>`;
  else if(n===3){const L=scLines(),i=Math.min(sc.li,L.length-1),word=sc.cues&&L.length&&L[0].t?'Line':'Part';
    body=`<p>Play one line at a time and say it out loud after it. If a line has one new word, tap the word and press + Add to save it with the line.</p>
      ${word==='Part'?'<p class="mute small">With no subtitle file, the scene plays in 5-second parts.</p>':''}
      <div class="scrow scline"><button type="button" id="scPrev" aria-label="Back one ${word.toLowerCase()}"${i<=0?' disabled':''}>‹ Back</button>${play('Play '+word.toLowerCase(),'line')}<button type="button" id="scNxl" aria-label="Next ${word.toLowerCase()}"${i>=L.length-1?' disabled':''}>Next ›</button></div>
      <p class="mute small" id="scCount">${word} ${i+1} of ${L.length}</p>`}
  else if(n===4)body=`<p>Watch it once more with no subtitles. Notice what you catch now that you missed the first time.</p><div class="scrow">${play('Play scene','scene')}</div>`;
  else if(n===5)body=`<p>Now watch the whole episode with no subtitles. Tap Done when you finish, or any time you want to stop.</p><div class="scrow">${play('Play from the start','free')}</div>`;
  if(n>0)nav=`<button type="button" id="scBack">Back</button><button type="button" class="prim" id="scNext">${n===5?'Done':'Next'}</button>`;
  c.innerHTML=`${head}${n<0?'':`<h3 class="sch">${n?'':'Scene loop · '}${en} <span class="jp">${ja}</span></h3>`}${n===0||n===2||n<0?'<p class="mute small scnt" id="scNt"></p>':''}${body}<p class="mute small" id="scMsg" role="status">${sc.ready?'':'Loading the video…'}</p>${nav?`<div class="scnav">${nav}</div>`:''}`;
  scWire();scNote();scMenu();scBtn()}
function scWire(){const c=$('scC');
  c.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.run){if(b.dataset.run==='line'){sc.mode=null;scRun('line')}else scRun(b.dataset.run);return}
    if(b.dataset.len){sc.len=+b.dataset.len;scStore(sc.k,{len:sc.len});if(sc.s!=null)scSetStart(sc.s);scDraw();return}
    switch(b.id){
      case'scStart':if(!sc.ready)return;scSetStart(scT());scPause();scDraw();break;
      case'scSee':scSeek(sc.s);scPlay();break;
      case'scRes':scGo(sc.resume);break;
      case'scNext':if(sc.step===5)scDone();else scGo(sc.step+1);break;
      case'scBack':scGo(sc.step-1);break;
      case'scOut':scGo(-1);break;
      case'scPrev':scLine(-1);break;case'scNxl':scLine(1);break}};
  c.onchange=e=>{if(e.target.dataset.subf!=null)scSubAdd(e.target)}}
function scLine(d){const L=scLines(),i=Math.max(0,Math.min(L.length-1,sc.li+d));if(i===sc.li&&d)return;sc.li=i;scDraw();scRun('line')}
function scDone(){scPause();const a=sc.done.concat([[Math.round(sc.s),Math.round(sc.e)]]).slice(-200);sc.done=a;const next=sc.e;
  scStore(sc.k,{done:a,cur:null});const all=scAll();scStore('_',{n:((all._||{}).n||0)+1});lgCommit(sc.lg,false);
  sc.step=0;sc.s=null;sc.e=null;sc.resume=0;sc.li=0;$('scSub').textContent='';scSeek(next);scDraw();
  const m=$('scMsg');if(m)m.textContent=`Scene done. The next one starts at ${scClock(next)}. Tap Start here, or close the player to stop.`}
if($('scF')){$('scF').onchange=e=>{const f=e.target.files[0];e.target.value='';scFile(f)};$('scF').onclick=e=>{if(window.showOpenFilePicker){e.preventDefault();vidPick(scFile)}}}
