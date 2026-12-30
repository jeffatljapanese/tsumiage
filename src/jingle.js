// ---------- Jingles ----------
// Every jingle is a recording by Andy Rhode (rhodesmas on Freesound), made on a Korg M1, CC BY 4.0. The credit is on the About page. None is made in code.
// The files are in sfx/. sw.js saves them with the app, so they play offline. Nothing is read or decoded until a jingle is about to play.
// All playing goes through here:
//   jingle(name, wait)  plays one, after `wait` seconds. The names are in JING below, smallest moment first. When two come together, the bigger one plays.
//   jWake(name)         phones only let a page make sound from a tap: call it in a tap that comes before the jingle, and the file is read ahead too.
//   jHush()             fades out the one that's playing, or cancels one that's still waiting.
// To change which sound a moment gets, change its file here. The files are all equally loud (-18 LUFS), and the number is how loud each one plays.
const JING={mark:['level-up-02',.18],run:['level-up-02',.4],run10:['win-01',.55],revenge:['success-02',.55],right:['level-up-02',.4],badge:['win-01',.8],best:['win-02',.8],reviews:['success-02',.9],lesson:['win-02',.9],book:['win-02',.9],kana:['intro-01',.9],wrapped:['intro-01',.9]},JORD=Object.keys(JING);
// The one place that looks at Settings: Jingles, kept on this device.
const jOn=()=>gWinOn('jing');
let jAC=null,jCur=null,jNow='',jTok=0;const jBuf={};
function jLoad(name){const f=JING[name][0];return jBuf[f]=jBuf[f]||fetch(`sfx/${f}.mp3`).then(r=>{if(!r.ok)throw new Error('jingle '+r.status);return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>{const p=jAC.decodeAudioData(b,ok,no);if(p&&p.catch)p.catch(no)})).catch(e=>{delete jBuf[f];throw e})}
function jWake(name){if(!jOn())return null;try{jAC=jAC||new (window.AudioContext||window.webkitAudioContext)();if(jAC.state!=='running'){const p=jAC.resume();if(p&&p.catch)p.catch(()=>{})}jLoad(name).catch(()=>{});return jAC}catch(e){return null}}
function jHush(){jTok++;jNow='';if(!jCur)return;const {s,g}=jCur;jCur=null;try{g.gain.setTargetAtTime(0,jAC.currentTime,.03);s.stop(jAC.currentTime+.2)}catch(e){}}
async function jingle(name,wait=0){if(JORD.indexOf(jNow)>JORD.indexOf(name))return;jHush();const x=jWake(name),my=jTok,t0=performance.now();if(!x)return;jNow=name;const end=()=>{if(my===jTok)jNow=''};
  try{const b=await jLoad(name);if(x.state!=='running')await Promise.race([x.resume(),new Promise(ok=>setTimeout(ok,400))]);
    // Too late to belong to what's on the screen (a slow first load, or a browser that wants another tap): no jingle at all.
    const late=(performance.now()-t0)/1000;if(my!==jTok)return;if(x.state!=='running'||late>wait+1)return end();
    const s=x.createBufferSource(),g=x.createGain();s.buffer=b;g.gain.value=JING[name][1];s.connect(g);g.connect(x.destination);const me=jCur={s,g};s.onended=()=>{if(jCur===me)jCur=null;end()};s.start(x.currentTime+Math.max(0,wait-late))}catch(e){end()}}
// A badge's pop-up comes on its own a moment after a save, not from a tap. So with one waiting, any tap before it gets the sound ready.
addEventListener('pointerup',()=>{if(BDQ.length)jWake('badge')},true);

