// Tsumiage shadowing Check: writes out what a student said, with Cloudflare Workers AI speech-to-text (Whisper).
// Runs as a Cloudflare Worker. The recording is sent to Workers AI and then dropped: nothing here keeps audio or text.
//
// Settings (Worker > Settings > Variables and secrets), all optional:
//   CLIENT_ID      the app's Google sign-in client id (default: Tsumiage's, same as in src/sync.js)
//   TAKE_CAP       checks per student per day (default 100)
//   DAY_MINUTES    audio minutes for everyone together per day (default 150; the free tier is about 214)
//   ORIGINS        comma-separated sites allowed to call this (default https://tsumiage.atljapanese.com)
//   TR_CAP         sentence translations per student per day (default 200)
// Bindings: Workers AI named AI, and a D1 database named DB (the one for page reading works; these tables are separate).
//
// The app sends the student's Google sign-in token and the take as a 16 kHz mono WAV file (the app converts it, so any
// browser's recording works). Students are counted under a scrambled id that changes every day, so the counts can't be tied
// to an account, and rows older than yesterday are deleted. Past any limit it answers 429 and the app says so.

const MODEL='@cf/openai/whisper-large-v3-turbo';
// /tr: the Dictionary box's Translate. One Japanese sentence (up to 300 characters) in, English out, from a Workers AI
// language model. Like speech, nothing is kept: only a per-student count for the day, under the same scrambled id.
const TR_MODEL='@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const TR_SYS='You translate Japanese into natural English for a learner. Reply with the English translation only: no notes, no romaji, no quotes.';
const DAY=()=>new Date().toISOString().slice(0,10);
const list=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const CID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com';
const seen=new Map(); // token -> {email,until}, so takes in a row don't cost two Google lookups each
// Whisper writes these on silence or noise (lines it learned from video captions). Dropped.
const GHOSTS=['ご視聴ありがとうございました','ご視聴ありがとうございます','チャンネル登録','最後までご視聴'];

async function setup(env){await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS stt_who (who TEXT, day TEXT, n INTEGER, PRIMARY KEY (who, day))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS stt_day (day TEXT PRIMARY KEY, secs REAL, n INTEGER)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS tr_who (who TEXT, day TEXT, n INTEGER, PRIMARY KEY (who, day))')])}

async function who(req,env,fx){const m=(req.headers.get('Authorization')||'').match(/^Bearer (.+)$/);if(!m)return null;const tok=m[1],c=seen.get(tok);
  if(c&&c.until>Date.now())return c.email;
  const ti=await fx('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(tok));if(!ti.ok)return null;const t=await ti.json();
  const cid=env.CLIENT_ID||CID;if(t.aud!==cid&&t.azp!==cid)return null;
  const ab=await fx('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{headers:{Authorization:'Bearer '+tok}});if(!ab.ok)return null;
  const email=String(((await ab.json()).user||{}).emailAddress||'').toLowerCase();if(!email)return null;
  seen.set(tok,{email,until:Date.now()+Math.min(600,+t.expires_in||0)*1000});if(seen.size>500)seen.delete(seen.keys().next().value);return email}

async function scramble(email,day){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('tsumiage-stt|'+day+'|'+email));
  return [...new Uint8Array(d)].slice(0,12).map(b=>b.toString(16).padStart(2,'0')).join('')}

// Seconds of audio in a 16 kHz mono 16-bit WAV, or 0 if it isn't one.
function wavSecs(buf){const v=new DataView(buf),tag=o=>String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));
  if(buf.byteLength<44||tag(0)!=='RIFF'||tag(8)!=='WAVE')return 0;let o=12,fmt=null,data=0;
  while(o+8<=buf.byteLength){const id=tag(o),len=v.getUint32(o+4,true);
    if(id==='fmt '&&len>=16)fmt={f:v.getUint16(o+8,true),ch:v.getUint16(o+10,true),sr:v.getUint32(o+12,true),bits:v.getUint16(o+22,true)};
    if(id==='data'){data=Math.min(len,buf.byteLength-o-8);break}o+=8+len+(len&1)}
  if(!fmt||fmt.f!==1||fmt.ch!==1||fmt.sr!==16000||fmt.bits!==16)return 0;return data/32000}

function b64(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}

function clean(t){t=String(t||'').replace(/\s+/g,' ').trim();for(const g of GHOSTS)t=t.split(g).join('');
  return t.replace(/^[\s、。,.!?！？]+/,'').trim()}

function cors(req,env){const o=req.headers.get('Origin')||'',ok=(list(env.ORIGINS).length?list(env.ORIGINS):['https://tsumiage.atljapanese.com']).includes(o.toLowerCase());
  return ok?{'Access-Control-Allow-Origin':o,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Vary':'Origin'}:{}}

async function counts(env,id){const day=DAY(),u=await env.DB.prepare('SELECT n FROM stt_who WHERE who=? AND day=?').bind(id,day).first(),
  d=await env.DB.prepare('SELECT secs, n FROM stt_day WHERE day=?').bind(day).first();
  return{used:u?u.n:0,cap:+env.TAKE_CAP||100,daySecs:d?d.secs:0,dayCap:(+env.DAY_MINUTES||150)*60}}

export async function handle(req,env,fx=fetch){const h=cors(req,env),J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...h,'Content-Type':'application/json'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  if(!h['Access-Control-Allow-Origin'])return J({err:'origin'},403);
  const url=new URL(req.url);
  const email=await who(req,env,fx);if(!email)return J({err:'signin'},401);
  await setup(env);const id=await scramble(email,DAY()),c=await counts(env,id);
  if(url.pathname==='/status')return J({used:c.used,cap:c.cap,dayMinutes:Math.round(c.daySecs/60),dayCap:c.dayCap/60});
  if(url.pathname==='/tr'&&req.method==='POST'){
    let body={};try{body=await req.json()}catch(e){}const text=String(body.text||'').replace(/\s+/g,' ').trim();
    if(!text||text.length>300||!/[\u3040-\u30ff\u3400-\u9fff]/.test(text))return J({err:'text'},400);
    const day=DAY(),r=await env.DB.prepare('SELECT n FROM tr_who WHERE who=? AND day=?').bind(id,day).first(),used=r?r.n:0,cap=+env.TR_CAP||200;
    if(used>=cap)return J({err:'cap',used,cap},429);
    let out;try{out=await env.AI.run(TR_MODEL,{messages:[{role:'system',content:TR_SYS},{role:'user',content:text}],max_tokens:300,temperature:0.2})}
    catch(e){const m=String(e&&e.message||e);return /limit|quota|neuron|capacity|4006/i.test(m)?J({err:'day'},429):J({err:'tr'},502)}
    const en=String(out&&out.response||'').trim().replace(/^["“]|["”]$/g,'');if(!en)return J({err:'tr'},502);
    await env.DB.batch([env.DB.prepare('INSERT INTO tr_who (who, day, n) VALUES (?, ?, 1) ON CONFLICT(who, day) DO UPDATE SET n=n+1').bind(id,day),
      env.DB.prepare("DELETE FROM tr_who WHERE day < date(?, '-1 day')").bind(day)]);
    return J({en,used:used+1,cap})}
  if(url.pathname==='/stt'&&req.method==='POST'){
    if(c.used>=c.cap)return J({err:'cap',used:c.used,cap:c.cap},429);
    if(c.daySecs>=c.dayCap)return J({err:'day'},429);
    const len=+(req.headers.get('Content-Length')||0);if(len>1100000)return J({err:'audio'},413);
    const buf=await req.arrayBuffer();if(buf.byteLength>1100000)return J({err:'audio'},413);
    const secs=wavSecs(buf);if(!secs||secs<0.3||secs>31)return J({err:'audio'},400);
    let res;try{res=await env.AI.run(MODEL,{audio:b64(buf),language:'ja',task:'transcribe',condition_on_previous_text:false})}
    catch(e){const m=String(e&&e.message||e);return /limit|quota|neuron|capacity|4006/i.test(m)?J({err:'day'},429):J({err:'stt'},502)}
    const day=DAY();
    await env.DB.batch([env.DB.prepare('INSERT INTO stt_who (who, day, n) VALUES (?, ?, 1) ON CONFLICT(who, day) DO UPDATE SET n=n+1').bind(id,day),
      env.DB.prepare('INSERT INTO stt_day (day, secs, n) VALUES (?, ?, 1) ON CONFLICT(day) DO UPDATE SET secs=secs+excluded.secs, n=n+1').bind(day,Math.ceil(secs)),
      env.DB.prepare("DELETE FROM stt_who WHERE day < date(?, '-1 day')").bind(day)]);
    return J({text:clean(res&&res.text),used:c.used+1,cap:c.cap})}
  return J({err:'not found'},404)}

export default{fetch:(req,env)=>handle(req,env)};
