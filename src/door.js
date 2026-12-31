// ---------- the front door ----------
// On tsumiage.atljapanese.com the app opens for people in the ATLJapanese Discord (cloudflare/site/worker.js). The app is saved on the device, so it asks by
// itself whether the person is still in: when it opens, when it's back online, and every 6 hours while it's open. The answer "no" locks it: the saved app goes and the
// sign-in page comes up. Nothing the person made is touched, so it's all there when they're back in. With no answer (offline) the app
// works for 30 days since the last yes. A copy with no front door, like a test on a computer, answers 404, and then none of this applies.
const DOOR=STORE+'-door',DOOROFF=30*864e5,DOORGAP=6*36e5;let doorP=null,doorT=0,doorAt=0;
function doorCover(on){let e=$('doorCov');if(!on){if(e)e.remove();return}if(e)return;
  e=document.createElement('div');e.id='doorCov';e.className='welcome';e.style.zIndex=2147483000;e.setAttribute('role','alertdialog');e.setAttribute('aria-label','Go online');
  e.innerHTML='<div class="wcard"><small>ATLJAPANESE</small><h2>Tsumiage</h2><p>Go online once to keep using Tsumiage. It checks at least every 30 days that you\'re in the ATLJapanese Discord.</p><button type="button" class="go">Try again</button></div>';
  e.querySelector('button').onclick=()=>doorAsk();document.body.append(e);e.querySelector('button').focus()}
// Never in the middle of something: the same things that hold back a new version hold this back.
function doorWhen(f){clearTimeout(doorT);if(upBusy())doorT=setTimeout(()=>doorWhen(f),5000);else f()}
function doorQuiet(){const t=+ls.get(DOOR)||0;if(t&&Date.now()-t>DOOROFF)doorWhen(()=>doorCover(true))}
async function doorShut(why){
  if(everSigned()&&live()&&localChanged())await sync().catch(()=>{});
  try{for(const k of await caches.keys())if(/^ts-\d/.test(k)){const c=await caches.open(k);await c.delete('index.html');await c.delete('./')}}catch(e){}
  // If the saved app somehow comes back, don't go around in circles.
  let n=0;try{n=+sessionStorage.getItem(DOOR)||0;sessionStorage.setItem(DOOR,Date.now())}catch(e){}
  if(Date.now()-n<60e3)return doorCover(true);location.replace('./?door='+(why==='left'||why==='discord'?why:'in'))}
function doorAsk(){if(doorP)return doorP;doorAt=Date.now();return doorP=(async()=>{let r=null,j=null;
  try{r=await fetch('auth/me',{cache:'no-store'});j=await r.json()}catch(e){}
  if(r&&r.status===404){ls.del(DOOR);doorCover(false)}
  else if(r&&r.status===200&&j&&j.in===true){ls.set(DOOR,Date.now());clearTimeout(doorT);doorCover(false)}
  else if(r&&r.status===401&&j&&j.in===false)doorWhen(()=>doorShut(j.why));
  else doorQuiet()})().finally(()=>{doorP=null})}
if(/^https?:$/.test(location.protocol)){setTimeout(doorAsk,1500);
  addEventListener('online',()=>doorAsk());
  const again=()=>{if(document.visibilityState==='visible'&&Date.now()-doorAt>DOORGAP)doorAsk()};document.addEventListener('visibilitychange',again);setInterval(again,6e5)}
