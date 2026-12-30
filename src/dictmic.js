// ----- Search by voice: the microphone beside the Dictionary box -----
// Say a word or a sentence in Japanese. It's written out by the same service as Speaking's check (sttWav and STT_URL in shadow.js),
// goes in the box, and is searched like typed text. It stops when you go quiet, or on a second tap. 15 seconds at most.
let dv=null,dvSaid='';
const DV_STOP='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
function dvMsg(t){const p=$('dvS');t=t||'';if(p.textContent!==t)p.textContent=t;p.hidden=!t}
function dvUi(){const b=$('dvB'),on=!!(dv&&dv.mr),l=on?'Stop':'Search by voice';b.innerHTML=on?DV_STOP:SH_MIC.replaceAll('"18"','"22"');b.classList.toggle('on',on);b.disabled=!!dv&&!on;b.setAttribute('aria-label',l);b.title=l}
// Lets go of the microphone. Nothing is sent when it was dropped.
function dvOff(r){clearInterval(r.iv);try{if(r.mr&&r.mr.state!=='inactive')r.mr.stop()}catch(e){}if(r.stream)r.stream.getTracks().forEach(t=>t.stop())}
function dvDrop(){const r=dv;if(!r)return;dv=null;r.drop=1;dvOff(r);try{r.ac.close()}catch(e){}dvUi();dvMsg()}
async function dvGo(){if(dv){if(dv.mr)dvOff(dv);return}
  const no=trStop('The microphone','search by voice');if(no)return dvMsg(no);
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder)return dvMsg("This browser can't record. Try Chrome, Edge, Firefox or Safari.");
  // The audio context is made during the tap, so phones let it run.
  const r=dv={q:$('srsQ').value,parts:[],spoke:0,quiet:0,floor:0,n:0,zero:0};try{r.ac=new(window.AudioContext||window.webkitAudioContext)();r.ac.resume().catch(()=>{})}catch(e){}
  const end=t=>{if(dv!==r)return;dvDrop();dvMsg(t)};
  dvMsg();dvUi();const stream=await shMic(t=>{if(dv===r)end(t)},'the microphone');if(!stream)return;
  if(dv!==r){stream.getTracks().forEach(t=>t.stop());return}
  r.stream=stream;let mr;try{mr=new MediaRecorder(stream);mr.ondataavailable=e=>{if(e.data&&e.data.size)r.parts.push(e.data)};mr.onstop=()=>{dvOff(r);if(!r.drop)dvSend(r,mr,end)};mr.start(250)}catch(e){return end("This browser can't record.")}
  r.mr=mr;r.t0=Date.now();dvUi();dvMsg('Listening. Say a word or a sentence in Japanese.');
  let an=null,buf=null;try{const src=r.ac.createMediaStreamSource(stream);an=r.ac.createAnalyser();an.fftSize=1024;src.connect(an);buf=new Float32Array(an.fftSize)}catch(e){an=null}
  // Quiet is measured as in Speaking. A level of exactly 0 means it can't be read (yet), and then a second tap ends it.
  let prev=Date.now();r.iv=setInterval(()=>{const now=Date.now(),dt=now-prev;prev=now;if(dv!==r)return;if($('dictOv').hidden||document.hidden)return dvDrop();
    if(now-r.t0>15e3)return dvOff(r);if(!an)return;
    an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;const lvl=Math.sqrt(s/buf.length);
    if(!lvl&&!r.spoke){r.zero+=dt;if(r.zero>2500)dvMsg("Listening. Tap ■ when you're done.");return}
    if(++r.n<=6)r.floor=Math.max(r.floor,Math.min(lvl,.03));
    if(lvl>Math.max(.02,r.floor*2.5)){r.spoke+=dt;r.quiet=0}else if(r.spoke>150){r.quiet+=dt;if(r.quiet>1200)dvOff(r)}else if(now-r.t0>7e3)end("I didn't hear anything. Tap the microphone to try again.")},50)}
const DV_ERR="That didn't go through. Tap the microphone to try again.";
async function dvSend(r,mr,end){if(dv!==r)return;r.mr=null;dvUi();dvMsg('Writing it down…');let text='';
  try{const ab=await new Blob(r.parts,{type:mr.mimeType||'audio/webm'}).arrayBuffer(),au=await new Promise((ok,no)=>{const p=r.ac.decodeAudioData(ab,ok,no);if(p&&p.then)p.then(ok,no)});if(dv!==r)return;
    const c=new AbortController(),to=setTimeout(()=>c.abort(),20e3);let x,j={};
    try{x=await fetch(sttBase()+'/stt',{method:'POST',headers:{Authorization:'Bearer '+tok.t,'Content-Type':'audio/wav'},body:sttWav(au),signal:c.signal});try{j=await x.json()}catch(e){}}finally{clearTimeout(to)}
    if(x.status!==200||typeof j.text!=='string')return end(x.status===401?'Reconnect to Google in Settings, under Account and data, to search by voice.':j.err==='cap'?"You've used today's recordings, here and in Speaking. They come back tomorrow.":j.err==='day'?'Voice search is full for today. It comes back tomorrow.':DV_ERR);
    text=j.text.replace(/\s+/g,dJa.test(j.text)?'':' ').replace(/[。．.、,\s]+$/,'').trim()}
  catch(e){return end(DV_ERR)}
  const q=$('srsQ');if(dv!==r)return;if(q.value!==r.q||$('dictOv').hidden)return dvDrop();
  if(!text)return end("I couldn't make out any words. Tap the microphone to try again.");
  dvDrop();dvSaid=q.value=text;q.dispatchEvent(new Event('input'))}
// Speech can't tell 橋 from 箸, so a word that was said gets a link to every word with the same sounds, when there are others.
async function dvAlt(q){if(!q||q!==dvSaid||!STT_KJ.test(q)||q.length>12)return null;
  try{const k=(await sttSegs([q]))[0].map(x=>x.k).join('');if(!k||STT_KJ.test(k))return null;
    const n=new Set((await dfJa(k)).full.map(x=>x.e[0]));return n.size>1?{q:k,t:`More words that sound like ${k}`}:null}catch(e){return null}}
$('dvB').onclick=dvGo;dvUi();$('srsQ').addEventListener('input',()=>{if(dv)dvDrop();else dvMsg()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)dvDrop()});
