// ---------- The line as it was spoken ----------
// + Add on a subtitle line of your own video file keeps that line's sound with its sentence, and ▶ by the sentence on the card plays it instead of the
// computer voice. The line is played once more by a second, silent player in the background and recorded as it goes, so it takes as long as the line does
// (10 to 15 KB for a usual line). A file only: YouTube's sound isn't recorded. Where a browser can't do it, or the line has no sound, nothing is kept and the
// computer voice reads the sentence as before.
// A clip has an id of its own, which its sentence carries (au on its row, sents.js). The sheet can't hold sound, so clips are small files in a folder named
// Tsumiage audio in your own Drive. Sharing with a teacher shares the sheet only, so nobody else gets them. A device that doesn't have a clip yet gets it
// when its card comes up. c in the video database: {id, b: the sound, n: 1 until it's in your Drive}.
const CL={q:Promise.resolve(),ac:null,a:null,get:new Map(),no:new Set(),dir:{}},CLMAX=20,CLDIR='application/vnd.google-apps.folder',CLUP='https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id';
const clTx=(mode,fn)=>vidTx(mode,fn,'c');
// The sound of file f from second a to second b, or null.
async function clRec(f,a,b){const mt=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));if(!mt)return null;
  const ac=CL.ac,v=document.createElement('video'),url=URL.createObjectURL(f),on=(e,ms)=>new Promise((ok,no)=>{v.addEventListener(e,ok,{once:true});v.addEventListener('error',no,{once:true});setTimeout(no,ms)});let src,t;
  try{v.preload='auto';v.playsInline=true;let w=on('loadedmetadata',15e3);v.src=url;await w;if(ac.state!=='running')await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,2e3))]);if(ac.state!=='running')return null;
    // From here its sound goes to the recorder and nowhere else.
    src=ac.createMediaElementSource(v);const out=ac.createMediaStreamDestination(),an=ac.createAnalyser(),buf=new Float32Array(an.fftSize);out.channelCount=1;src.connect(out);src.connect(an);
    w=on('seeked',15e3);v.currentTime=Math.max(0,a-.2);await w;const mr=new MediaRecorder(out.stream,{mimeType:mt,audioBitsPerSecond:32000}),ch=[],end=new Promise(ok=>{mr.onstop=ok});mr.ondataavailable=e=>ch.push(e.data);
    await v.play();mr.start();let loud=0;const till=Math.min(b+.25,a+CLMAX),stop=Date.now()+(till-a+8)*1000;
    await new Promise(ok=>{t=setInterval(()=>{an.getFloatTimeDomainData(buf);for(const x of buf)if(x>loud)loud=x;if(v.currentTime>=till||v.ended||v.paused||Date.now()>stop)ok()},25)});
    const full=v.currentTime>=till-.3||v.ended;v.pause();mr.stop();await end;return full&&loud>.002?new Blob(ch,{type:mt.split(';')[0]}):null}
  finally{clearInterval(t);v.pause();if(src)src.disconnect();v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}}
// Called as + Add saves the sentence (snAdd). One line at a time, and closing the player doesn't stop it.
function clTake(sid,p){const sp=spRead(p),f=sp&&sp.k==='f'&&sc&&sc.kind==='f'&&sc.o.file;if(!f||f.size!==sp.size||f.name!==sp.name||!(sp.e>sp.t)||!window.MediaRecorder||!window.AudioContext)return;
  try{CL.ac=CL.ac||new AudioContext();if(CL.ac.state!=='running')CL.ac.resume().catch(()=>{})}catch(e){return}
  CL.q=CL.q.then(async()=>{const has=await snTx('a','readonly',o=>o.get(sid));if(!has||has.au)return;const b=await clRec(f,sp.t,sp.e);if(!b)return;
    const id=sId('v');await clTx('readwrite',o=>o.put({id,b,n:1}));await snAu(sid,id);syncSoon()}).catch(e=>console.warn('line audio',e)).then(()=>{if(CL.ac)CL.ac.suspend().catch(()=>{})})}
// A clip, from this device or from your Drive. null when neither has it.
function clipGet(id){if(!CL.get.has(id))CL.get.set(id,(async()=>{const l=await clTx('readonly',o=>o.get(id));if(l)return l.b;if(CL.no.has(id)||!everSigned()||!tokenOk()||!navigator.onLine)return null;
    const q=encodeURIComponent(`name='${id.replace(/[^\w-]/g,'')}' and trashed=false`),r=await api(`${DRV.slice(0,-1)}?q=${q}&fields=files(id,mimeType)&pageSize=1`),f=((r&&r.files)||[])[0];if(!f){CL.no.add(id);return null}
    const b=new Blob([await api(`${DRV}${f.id}?alt=media`,{blob:1})],{type:f.mimeType||'audio/webm'});await clTx('readwrite',o=>o.put({id,b}));return b})().catch(()=>null).finally(()=>CL.get.delete(id)));return CL.get.get(id)}
// ▶ by a sentence. t is its text, for the computer voice.
async function clPlay(id,t){const n=CL.n=(CL.n||0)+1,b=id&&await clipGet(id);if(n!==CL.n)return;if(!b)return dSay(t);clHush();try{const v=vvA;vvA=null;if(v)v.pause();speechSynthesis.cancel()}catch(e){}
  const a=CL.a=new Audio(URL.createObjectURL(b)),off=()=>URL.revokeObjectURL(a.src);a.onended=off;try{await a.play()}catch(e){off();if(CL.a===a&&e.name!=='AbortError')dSay(t)}}
const clHush=()=>{if(CL.a){CL.a.pause();CL.a=null}};

// ----- your Drive -----
// A folder the app makes in your Drive, found again by its tag. One deleted or renamed there is no trouble: the tag stays, and a deleted one is made again.
async function drvDir(tag,name){if(CL.dir[tag])return CL.dir[tag];const q=encodeURIComponent(`mimeType='${CLDIR}' and trashed=false and 'me' in owners and appProperties has { key='tsumiageApp' and value='${tag}' }`),r=await api(`${DRV.slice(0,-1)}?q=${q}&orderBy=createdTime&fields=files(id)&pageSize=1`),f=((r&&r.files)||[])[0];
  return CL.dir[tag]=(f||await api(DRV.slice(0,-1),{method:'POST',body:JSON.stringify({name,mimeType:CLDIR,appProperties:{tsumiageApp:tag}})})).id}
async function clSync(){const l=(await clTx('readonly',o=>o.getAll())||[]).filter(c=>c.n);for(const c of l){const B='ts'+c.id,dir=await drvDir('audio','Tsumiage audio'),
    body=new Blob([`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:c.id,parents:[dir]})}\r\n--${B}\r\nContent-Type: ${c.b.type}\r\n\r\n`,c.b,`\r\n--${B}--`]);
    // A folder deleted in Drive is made again next time.
    try{await api(CLUP,{method:'POST',body,type:'multipart/related; boundary='+B})}catch(e){CL.dir={};throw e}
    await clTx('readwrite',o=>o.put({id:c.id,b:c.b}))}}
// An account reset puts the folder in the trash with the sheet.
async function clTrash(){const q=encodeURIComponent(`mimeType='${CLDIR}' and trashed=false and 'me' in owners and appProperties has { key='tsumiageApp' and value='audio' }`),r=await api(`${DRV.slice(0,-1)}?q=${q}&fields=files(id)&pageSize=100`);
  for(const f of(r&&r.files)||[])await api(DRV+f.id,{method:'PATCH',body:JSON.stringify({trashed:true})})}
const clUnsent=async()=>{try{return(await clTx('readonly',o=>o.getAll())||[]).filter(c=>c.n).length}catch(e){return 0}};
// For a backup (every clip your sentences have, six at a time from Drive when this device lacks them), and back from one.
async function clAll(a){const ids=[...new Set(a.map(r=>r.au).filter(Boolean))],out=[];const one=async()=>{for(let id;id=ids.pop();){const b=await clipGet(id);if(b)out.push({id,t:b.type,b:await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)})})}};
  await Promise.all([1,2,3,4,5,6].map(one));return out}
async function clBack(l){for(const c of Array.isArray(l)?l:[])try{if(!c||!/^[\w-]+$/.test(c.id)||!/^audio\/\w+$/.test(c.t)||await clipGet(c.id))continue;
    await clTx('readwrite',o=>o.put({id:c.id,b:new Blob([Uint8Array.from(atob(c.b),x=>x.charCodeAt(0))],{type:c.t}),n:1}))}catch(e){}}
