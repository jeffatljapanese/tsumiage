// Tsumiage's sign-in helper: keeps people signed in to Google without asking every hour.
// Google only renews a sign-in for a server that knows the app's client secret, so this small Worker does that one step.
//
// It has no database and stores nothing. The renewal key Google gives (the refresh token) is locked with SEAL_KEY and handed back to
// the person's own device. To renew, the device sends the locked key here, this unlocks it in memory, asks Google, and forgets it.
// Each locked key also names the device it was made for: that device signs every renewal with a key its browser won't give out,
// so a locked key copied off a device can't be used anywhere else.
//
// Secrets (put in place by .github/workflows/workers.yml, never in this repository):
//   GOOGLE_CLIENT_SECRET  the client secret of the app's Google sign-in client
//   SEAL_KEY              32 random bytes, base64. Made by the deploy job the first time. A new one makes every locked key useless,
//                         so everyone reconnects once.
// Settings: CLIENT_ID and ORIGINS, the same as in tsumiage.js.
//
// Nothing here logs. Answers never carry Google's own error text, only a short word.

const CID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com',SCOPE='https://www.googleapis.com/auth/drive.file';
const GOOGLE='https://oauth2.googleapis.com/token',AAD=new TextEncoder().encode('tsumiage-signin-1'),SKEW=5*60e3;
const enc=s=>new TextEncoder().encode(s);
const b64=u=>{let s='';new Uint8Array(u).forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const un64=s=>Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));

function sealRaw(env){try{const k=un64(String(env.SEAL_KEY||'').trim());return k.length===32?k:null}catch(e){return null}}
const ready=env=>!!(env.GOOGLE_CLIENT_SECRET&&sealRaw(env));
const aes=(env,use)=>crypto.subtle.importKey('raw',sealRaw(env),'AES-GCM',false,[use]);
async function seal(env,o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},await aes(env,'encrypt'),enc(JSON.stringify(o))));
  const out=new Uint8Array(12+c.length);out.set(iv);out.set(c,12);return b64(out)}
async function unseal(env,s){try{const u=un64(s);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12),additionalData:AAD},await aes(env,'decrypt'),u.slice(12))))}catch(e){return null}}
// The device's public key: an uncompressed P-256 point.
async function devKey(p){try{const u=un64(p);return u.length===65&&u[0]===4?await crypto.subtle.importKey('raw',u,{name:'ECDSA',namedCurve:'P-256'},false,['verify']):null}catch(e){return null}}

function cors(req,env){const o=req.headers.get('Origin')||'',list=String(env.ORIGINS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
  return(list.length?list:['https://tsumiage.atljapanese.com']).includes(o.toLowerCase())?{'Access-Control-Allow-Origin':o,'Access-Control-Allow-Headers':'Content-Type, X-Requested-With','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Max-Age':'86400','Vary':'Origin'}:{}}

async function google(env,fx,f){const body=new URLSearchParams({client_id:env.CLIENT_ID||CID,client_secret:String(env.GOOGLE_CLIENT_SECRET).trim(),...f});
  let r;try{r=await fx(GOOGLE,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body})}catch(e){return{err:'google'}}
  let j=null;try{j=await r.json()}catch(e){}if(r.ok&&j&&j.access_token)return j;
  // invalid_client: the client secret here is wrong or switched off. invalid_grant: Google no longer accepts this code or key.
  const e=String((j&&j.error)||'');return{err:e==='invalid_grant'?'gone':e==='invalid_client'||e==='unauthorized_client'?'setup':e==='redirect_uri_mismatch'?'uri':'google'}}
const okScope=j=>String(j.scope||'').split(' ').includes(SCOPE);
const answer=j=>({t:j.access_token,expires_in:Math.max(60,Math.min(86400,+j.expires_in||3600))});
const STATUS={gone:401,setup:503,uri:503,google:502};

export async function handle(req,env,fx=fetch){const h=cors(req,env),J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...h,'Content-Type':'application/json','Cache-Control':'no-store'}});
  if(!h['Access-Control-Allow-Origin'])return J({err:'origin'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  const p=new URL(req.url).pathname;
  // The app asks this first. Until both secrets are in place it says off, and the app signs in the way it always has.
  if(p==='/ready'&&req.method==='GET')return J({on:ready(env)});
  if(req.method!=='POST'||(p!=='/code'&&p!=='/renew'))return J({err:'not found'},404);
  // Another site's page can't add this header without the browser asking this Worker first, and the answer to that is no.
  if((req.headers.get('X-Requested-With')||'').toLowerCase()!=='xmlhttprequest')return J({err:'header'},403);
  if(!ready(env))return J({err:'setup'},503);
  const txt=await req.text();if(txt.length>12000)return J({err:'size'},413);
  let b=null;try{b=JSON.parse(txt)}catch(e){}if(!b||typeof b!=='object')return J({err:'body'},400);

  // First sign-in on a device: Google's one-time code for an hour's access and the locked renewal key.
  if(p==='/code'){if(typeof b.code!=='string'||!b.code||b.code.length>2000||!(await devKey(b.pub)))return J({err:'body'},400);
    // Sign-in windows opened by Google's script use the word postmessage here. Google's guide now names the page's address instead, so that is tried next.
    let j=await google(env,fx,{grant_type:'authorization_code',code:b.code,redirect_uri:'postmessage'});
    if(j.err==='uri')j=await google(env,fx,{grant_type:'authorization_code',code:b.code,redirect_uri:h['Access-Control-Allow-Origin']});
    if(j.err)return J({err:j.err},STATUS[j.err]);if(!okScope(j))return J({err:'scope'},403);
    return J({...answer(j),key:j.refresh_token?await seal(env,{r:j.refresh_token,p:b.pub}):''})}

  // Every hour after that. The signature covers the time and the locked key, so an old request can't be sent again later.
  const o=typeof b.key==='string'&&b.key.length<8000?await unseal(env,b.key):null;if(!o||!o.r||!o.p)return J({err:'gone'},401);
  const ts=+b.ts||0;let good=false;
  try{good=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},await devKey(o.p),un64(b.sig),enc('tsumiage-renew|'+ts+'|'+b.key))}catch(e){}
  if(!good)return J({err:'device'},401);
  // A device with a wrong clock is told the time and tries once more.
  if(Math.abs(Date.now()-ts)>SKEW)return J({err:'clock',now:Date.now()},409);
  const j=await google(env,fx,{grant_type:'refresh_token',refresh_token:o.r});if(j.err)return J({err:j.err},STATUS[j.err]);
  return J({...answer(j),...(j.refresh_token&&j.refresh_token!==o.r?{key:await seal(env,{r:j.refresh_token,p:o.p})}:{})})}

export default{fetch:(req,env)=>handle(req,env)};
