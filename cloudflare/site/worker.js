// Tsumiage's front door. It runs in front of the whole site on Cloudflare Pages: every request comes here first.
// The app opens for people in the ATLJapanese Discord server. They sign in with Discord once on each device.
//
// How it knows: Discord says who signed in (the "identify" permission: ID and username, nothing else), and a bot in the server
// says whether that person is a member. The device then keeps a signed cookie with their Discord ID and the time of the last check.
// The check is made again about once a day, when the app is opened. Nothing about anyone is stored here, except for up to 10 minutes
// when a sign-in comes back in another browser than it started in (an installed app on an iPhone can do that): then a code is shown to type in the app.
//
// Open without signing in: this page, About, Privacy, the icons, the service worker, and what the browser extension loads
// (dictionary files and word recordings, all under open licenses). Everything else needs the cookie.
//
// Bindings: ASSETS (the site's files), VOICES (R2, the word recordings), DB (D1, the codes).
// Settings: GUILD_ID, CLIENT_ID, ORIGINS. Secrets: DISCORD_SECRET, DISCORD_BOT, DOOR_KEY (32 random bytes, base64; a new one signs everyone out).

const MIN=60e3,HOUR=36e5,DAY=864e5;
const CHECK=20*HOUR;   // ask Discord again after this long
const LATE=7*DAY;      // how long people stay in while Discord doesn't answer
const KEEP=37*DAY;     // a cookie not checked for this long opens nothing: 30 days offline, and those 7
const LOGIN=10*MIN;    // time to finish a sign-in
const TRIES=5;         // tries at a code
const API='https://discord.com/api/v10',ASK='https://discord.com/oauth2/authorize';
const SES='__Host-tsdoor',PRE='__Host-tsin';
const JOIN='https://www.patreon.com/cw/atljapanese/membership';

const OPEN=[/^\/(about|privacy)(\.html)?$/,/^\/manifest\.webmanifest$/,/^\/sw\.js$/,/^\/icons\/(icon-192|icon-512|icon-maskable-512|apple-touch-icon)\.png$/,
  /^\/dict\/b\/\d{3}\.json$/,/^\/dict\/(freq|jiten|jmnames|kanji|kwords)\.json$/,/^\/audio\/(v\.txt|voices\.json)$/];
const isOpen=p=>OPEN.some(r=>r.test(p));

const enc=s=>new TextEncoder().encode(s);
const b64=u=>{let s='';new Uint8Array(u).forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const un64=s=>Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

const rawKey=env=>{try{const k=un64(String(env.DOOR_KEY||'').trim());return k.length===32?k:null}catch(e){return null}};
const ready=env=>!!(rawKey(env)&&env.DISCORD_SECRET&&env.DISCORD_BOT&&env.GUILD_ID&&env.CLIENT_ID);
const hmac=env=>crypto.subtle.importKey('raw',rawKey(env),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
// Each kind of token is signed with its own name in front, so one can't stand in for another.
async function sign(env,kind,o){const b=b64(enc(JSON.stringify(o)));return b+'.'+b64(await crypto.subtle.sign('HMAC',await hmac(env),enc(kind+'|'+b)))}
async function open(env,kind,s){try{const[b,m,x]=String(s||'').split('.');if(!b||!m||x!==undefined)return null;
  return await crypto.subtle.verify('HMAC',await hmac(env),un64(m),enc(kind+'|'+b))?JSON.parse(new TextDecoder().decode(un64(b))):null}catch(e){return null}}
const mark=async(env,s)=>b64(await crypto.subtle.sign('HMAC',await hmac(env),enc(s)));

const cookie=(req,n)=>{for(const c of(req.headers.get('Cookie')||'').split(';')){const i=c.indexOf('=');if(c.slice(0,i).trim()===n)return c.slice(i+1).trim()}return ''};
const setC=(n,v,age)=>`${n}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const sesC=async(env,o)=>setC(SES,await sign(env,'door',o),400*DAY/1000);

// ---------- Discord ----------
const UA='DiscordBot (https://tsumiage.atljapanese.com, 1)';
async function api(fx,url,opt={}){try{const r=await fx(url,{...opt,headers:{'User-Agent':UA,...opt.headers},signal:AbortSignal.timeout(6000)});let j=null;try{j=await r.json()}catch(e){}return{s:r.status,j}}catch(e){return{s:0,j:null}}}
// Is this person in the server? 'yes', 'no', or '?' when Discord doesn't say. Only "no such member" counts as no: if the bot is
// taken out of the server or its token stops working, that's '?', so the whole class isn't locked out at once.
async function member(env,fx,u){const r=await api(fx,`${API}/guilds/${env.GUILD_ID}/members/${encodeURIComponent(u)}`,{headers:{Authorization:'Bot '+String(env.DISCORD_BOT).trim()}});
  if(r.s===200&&r.j&&r.j.user&&String(r.j.user.id)===String(u))return 'yes';
  return r.s===404&&r.j&&(r.j.code===10007||r.j.code===10013)?'no':'?'}

// ---------- who is asking ----------
// The cookie: u = Discord ID, c = last time Discord said yes, f = when Discord first didn't answer, x = Discord said no.
const read=async(req,env)=>{const o=await open(env,'door',cookie(req,SES));return o&&typeof o.u==='string'&&o.c>0?o:null};
const inside=(o,t)=>!!o&&!o.x&&t-o.c<=KEEP;
// For opening the app: asks Discord again when the last check is old. {in, why, set}
async function check(req,env,fx,t){const o=await read(req,env);if(!o)return{in:false,why:''};
  if(!o.x&&t-o.c<CHECK)return{in:true};
  const m=await member(env,fx,o.u);
  if(m==='yes')return{in:true,set:await sesC(env,{u:o.u,c:t})};
  if(m==='no')return{in:false,why:'left',set:await sesC(env,{u:o.u,c:o.c,x:1})};
  if(o.x)return{in:false,why:'left'};
  const f=o.f||t;if(t-f<=LATE&&t-o.c<=KEEP)return{in:true,set:o.f?undefined:await sesC(env,{...o,f})};
  return{in:false,why:'discord'}}

// ---------- answers ----------
const json=(o,s,set)=>{const h=new Headers({'Content-Type':'application/json','Cache-Control':'no-store'});if(set)h.append('Set-Cookie',set);return new Response(JSON.stringify(o),{status:s,headers:h})};
const go=(to,...set)=>{const h=new Headers({Location:to,'Cache-Control':'no-store'});set.forEach(c=>h.append('Set-Cookie',c));return new Response(null,{status:303,headers:h})};
// The door page is marked, so the app's service worker never saves it as the app.
function page(body,s,...set){const h=new Headers({'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Tsumiage':'door','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; manifest-src 'self'; form-action 'self' https://discord.com; base-uri 'none'; frame-ancestors 'none'"});
  set.forEach(c=>h.append('Set-Cookie',c));return new Response(HEAD+body+'</main></body></html>',{status:s,headers:h})}
const HEAD=`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1b2149">
<title>Tsumiage</title>
<meta name="description" content="Flashcards, grammar, reading and listening for people in the ATLJapanese Discord.">
<link rel="icon" href="/icons/icon-192.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Tsumiage">
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:20px;background:#000;color:#f7f5f0;font:16px/1.55 "Hiragino Kaku Gothic ProN","Yu Gothic UI",Meiryo,system-ui,sans-serif}
main{width:100%;max-width:420px;background:#161616;border:1px solid #2a2a2a;border-radius:16px;padding:28px 24px}
small{font-size:11px;font-weight:700;letter-spacing:.18em;color:#9db2ff}
h1{font:800 28px/1.15 "Hiragino Mincho ProN","Yu Mincho",Georgia,serif;margin:4px 0 12px}
p{margin:0 0 12px}.m{font-size:14px;color:#a3a3a3}a{color:#9db2ff}
.b,button{display:grid;place-items:center;width:100%;min-height:50px;margin:16px 0;padding:0 16px;border-radius:8px;border:1px solid #c3cfff;background:#c3cfff;color:#12183a;font:inherit;font-size:17px;font-weight:700;line-height:1.2;text-decoration:none;cursor:pointer}
.b:focus-visible,button:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #9db2ff;outline-offset:3px}
.n{padding:12px 14px;border-radius:8px;background:#2a2412;color:#fbdc8a}
summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:#9db2ff;font-size:14px}
form{display:flex;gap:8px;margin:0 0 12px}form button{width:auto;min-height:48px;margin:0}
input{flex:1;min-width:0;min-height:48px;padding:0 12px;border:1px solid #404040;border-radius:8px;background:#0a0a0a;color:inherit;font:inherit;font-size:20px;letter-spacing:.15em}
.c{font-size:40px;font-weight:700;letter-spacing:.12em;text-align:center;margin:16px 0}
</style>
</head>
<body><main><small>ATLJAPANESE</small><h1>Tsumiage</h1>
`;
const NOTE={cancel:'You canceled the Discord sign-in.',old:'That sign-in ran out of time. Try again.',discord:'Discord isn’t answering right now. Try again in a few minutes.',
  left:'Tsumiage is locked because you’re not in the ATLJapanese Discord anymore. If you signed in with Google, your study log is still in your Google Drive.',
  code:'That code didn’t work. Check it, or sign in again.'};
function door(o={}){const n=o.html||(NOTE[o.why]?esc(NOTE[o.why]):'');return page(`${n?`<p class="n" role="status">${n}</p>`:''}
<p>Flashcards, grammar, reading and listening in one place, for people in the ATLJapanese Discord.</p>
<a class="b" href="/auth/in${o.other?'?other=1':''}">${o.other?'Use another Discord account':'Sign in with Discord'}</a>
<p class="m">You do this once on each device. Tsumiage sees your Discord username and checks that you’re in the server.</p>
<p class="m">Inside, you can sign in with Google to save your study log to a sheet in your own Google Drive.</p>
<details${o.why==='code'?' open':''}><summary>Have a code?</summary><form method="post" action="/auth/code"><input name="code" inputmode="numeric" autocomplete="off" maxlength="7" pattern="[0-9 ]*" required aria-label="6-digit code"><button>Open</button></form></details>
<p class="m">Not in the Discord yet? <a href="${JOIN}">Join on Patreon</a>.</p>
<p class="m" style="margin:0"><a href="/about.html">About</a> · <a href="/privacy.html">Privacy</a></p>`,o.s||200,...(o.set||[]))}
const shut=()=>page('<p class="n" role="status">Tsumiage can’t check sign-ins right now. Try again later.</p>',503);

// ---------- files ----------
// Pages keeps index.html at / and about.html at /about, and would answer the longer addresses with a redirect, which a service worker can't use for a page.
const PRETTY={'/index.html':'/','/about.html':'/about','/privacy.html':'/privacy'};
async function file(req,env,p,priv,set){const h=new Headers(req.headers);['Cookie','Range','If-Range'].forEach(k=>h.delete(k));
  const r=await env.ASSETS.fetch(new Request(new URL(PRETTY[p]||p,req.url),{method:req.method,headers:h,redirect:'manual'})),o=new Headers(r.headers);
  if(priv){o.set('Cache-Control','private, max-age=0, must-revalidate');o.set('Vary','Cookie');o.delete('Access-Control-Allow-Origin')}
  if(set)o.append('Set-Cookie',set);
  // Phones ask for audio in pieces, and the site's files come whole.
  if(/\.mp3$/.test(p)&&r.status===200&&req.method==='GET'){const b=await r.arrayBuffer(),n=b.byteLength;o.set('Accept-Ranges','bytes');o.delete('Content-Encoding');
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range')||'');
    if(m&&(m[1]||m[2])){let a=m[1]?+m[1]:Math.max(0,n-m[2]),z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
      if(a>z){o.set('Content-Range','bytes */'+n);return new Response(null,{status:416,headers:o})}
      o.set('Content-Range',`bytes ${a}-${z}/${n}`);o.set('Content-Length',String(z-a+1));return new Response(b.slice(a,z+1),{status:206,headers:o})}
    return new Response(b,{status:200,headers:o})}
  return new Response(r.body,{status:r.status,headers:o})}

// The word recordings: /audio/v/たべる.mp3 is metan/たべる.mp3 in the bucket. The same as cloudflare/tsumiage-voices.js.
async function voice(req,env,k){const cors={'Access-Control-Allow-Origin':'*'},o=await env.VOICES.get('metan/'+k,{range:req.headers,onlyIf:req.headers});if(!o)return new Response('Not found',{status:404,headers:cors});
  const h=new Headers(cors);o.writeHttpMetadata(h);h.set('Content-Type','audio/mpeg');h.set('Cache-Control','public, max-age=31536000, immutable');h.set('ETag',o.httpEtag);h.set('Accept-Ranges','bytes');
  if(!('body' in o))return new Response(null,{status:304,headers:h});
  let s=200;if(req.headers.has('Range')&&o.range){const r=o.range,n=o.size,a=r.suffix!=null?Math.max(0,n-r.suffix):(r.offset||0),z=r.suffix!=null?n-1:(r.length!=null?Math.min(n,a+r.length)-1:n-1);
    h.set('Content-Range',`bytes ${a}-${z}/${n}`);h.set('Content-Length',String(z-a+1));s=206}else h.set('Content-Length',String(o.size));
  return new Response(req.method==='HEAD'?null:o.body,{status:s,headers:h})}

// ---------- sign-in ----------
let made=false;
async function codes(env){if(!made){await env.DB.prepare('CREATE TABLE IF NOT EXISTS door_code (s TEXT PRIMARY KEY, c TEXT, u TEXT, n INTEGER, at INTEGER)').run();made=true}return env.DB}
async function auth(req,env,fx,t,u,p){
  const sites=String(env.ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean),site=sites.includes(u.origin)?u.origin:sites[0]||u.origin,back=site+'/auth/back';
  if(p==='/auth/me'&&req.method==='GET'){const w=await check(req,env,fx,t);return json(w.in?{in:true}:{in:false,why:w.why},w.in?200:401,w.set)}

  if(p==='/auth/in'&&req.method==='GET'){if(site!==u.origin)return go(site+'/auth/in');
    const s=await sign(env,'in',{r:b64(crypto.getRandomValues(new Uint8Array(16))),t}),q=new URLSearchParams({response_type:'code',client_id:env.CLIENT_ID,scope:'identify',redirect_uri:back,state:s});
    // Someone who has allowed it before goes straight through, unless they want another account.
    if(!u.searchParams.has('other'))q.set('prompt','none');
    return go(ASK+'?'+q,setC(PRE,s,LOGIN/1000))}

  if(p==='/auth/back'&&req.method==='GET'){const off=setC(PRE,'',0),st=u.searchParams.get('state')||'',o=await open(env,'in',st),here=!!st&&cookie(req,PRE)===st;
    if(!o||!(t-o.t<=LOGIN))return door({why:'old',set:[off]});
    const code=u.searchParams.get('code');if(!code)return door({why:'cancel',set:[off]});
    const tk=await api(fx,API+'/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.CLIENT_ID,client_secret:String(env.DISCORD_SECRET).trim(),grant_type:'authorization_code',code,redirect_uri:back})});
    if(!tk.j||!tk.j.access_token)return door({why:tk.s>=400&&tk.s<429?'old':'discord',set:[off]});
    const me=await api(fx,API+'/users/@me',{headers:{Authorization:'Bearer '+tk.j.access_token}});
    // Who it is was all that was needed, so the access is given back at once.
    await api(fx,API+'/oauth2/token/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.CLIENT_ID,client_secret:String(env.DISCORD_SECRET).trim(),token:tk.j.access_token})});
    const id=me.j&&/^\d{5,25}$/.test(me.j.id)?me.j.id:'';if(!id)return door({why:'discord',set:[off]});
    const m=await member(env,fx,id);if(m==='?')return door({why:'discord',set:[off]});
    if(m==='no')return door({other:true,html:`<b>${esc(me.j.username||'That account')}</b> isn’t in the ATLJapanese Discord. Join first, or use the account you have there.`,set:[off]});
    if(here)return go('/',await sesC(env,{u:id,c:t}),off);
    // It came back in another browser than it started in. That one gets in with a code typed there, not with the link, so a link sent by someone else opens nothing for them.
    const n=String(crypto.getRandomValues(new Uint32Array(1))[0]%1e6).padStart(6,'0'),db=await codes(env);
    await db.batch([db.prepare('DELETE FROM door_code WHERE at<?').bind(t-LOGIN),db.prepare('INSERT OR REPLACE INTO door_code (s,c,u,n,at) VALUES (?,?,?,0,?)').bind(await mark(env,'s|'+st),await mark(env,'c|'+st+'|'+n),id,t)]);
    return page(`<p>Go back to Tsumiage where you pressed Sign in, press <b>Have a code?</b> and type this:</p><p class="c">${n.slice(0,3)} ${n.slice(3)}</p><p class="m">It works for 10 minutes. Only type it in the Tsumiage you just came from, and don’t send it to anyone.</p>
<p class="m" style="margin:0">If you started in this browser, <a href="/auth/in">sign in here again</a>.</p>`,200)}

  if(p==='/auth/code'&&req.method==='POST'){const st=cookie(req,PRE),o=await open(env,'in',st);if(!o||!(t-o.t<=LOGIN))return door({why:'old'});
    const txt=await req.text(),n=txt.length<200?(new URLSearchParams(txt).get('code')||'').replace(/\D/g,''):'',db=await codes(env),s=await mark(env,'s|'+st);
    const r=await db.prepare('UPDATE door_code SET n=n+1 WHERE s=? AND n<? AND at>=? RETURNING c,u').bind(s,TRIES,t-LOGIN).first();
    if(!r||r.c!==await mark(env,'c|'+st+'|'+n))return door({why:'code'});
    // Used once: only the request that removes the row gets in.
    const d=await db.prepare('DELETE FROM door_code WHERE s=? RETURNING u').bind(s).first();if(!d)return door({why:'code'});
    return go('/',await sesC(env,{u:d.u,c:t}),setC(PRE,'',0))}
  return new Response('Not found',{status:404})}

export async function handle(req,env,fx=fetch,t=Date.now()){const u=new URL(req.url),p=u.pathname,get=req.method==='GET'||req.method==='HEAD';
  // What the extension loads and the pages Google and Chrome's store read work even if the sign-in isn't set up.
  if(get){const v=/^\/audio\/v\/([^/]+\.mp3)$/.exec(p);if(v){let k;try{k=decodeURIComponent(v[1])}catch(e){return new Response('Not found',{status:404})}return voice(req,env,k)}
    if(isOpen(p))return file(req,env,p,false)}
  if(!ready(env))return p.startsWith('/auth/')?json({err:'setup'},503):shut();
  if(p.startsWith('/auth/'))return auth(req,env,fx,t,u,p);
  if(!get)return new Response('Not allowed',{status:405});
  // A page being opened by a person gets the door as an ordinary page. A script or service worker asking for the same address gets a 401,
  // so an older version of the app's service worker can't save the door as the app.
  const nav=req.headers.get('Sec-Fetch-Mode')==='navigate',no=(why,set)=>door({why,s:nav?200:401,set:set?[set]:[]});
  if(p==='/'||p==='/index.html'){const w=await check(req,env,fx,t);if(w.in)return file(req,env,p,true,w.set);
    const q=u.searchParams.get('door');return no(w.why||(q==='left'||q==='discord'?q:''),w.set)}
  if(inside(await read(req,env),t))return file(req,env,p,true);
  return nav?no(''):json({err:'sign in'},401)}

export default{fetch:(req,env)=>handle(req,env)};
