// Tsumiage shadowing Check: writes out what a student said, with Cloudflare Workers AI speech-to-text (Whisper).
// Runs as a Cloudflare Worker. The recording is sent to Workers AI and then dropped: nothing here keeps audio or text.
//
// Settings (Worker > Settings > Variables and secrets), all optional:
//   CLIENT_ID      the app's Google sign-in client id (default: Tsumiage's, same as in src/sync.js)
//   TAKE_CAP       checks per student per day (default 100)
//   DAY_MINUTES    audio minutes for everyone together per day (default 150; the free tier is about 214)
//   ORIGINS        comma-separated sites allowed to call this (default https://tsumiage.atljapanese.com)
//   TR_CAP         sentence translations per student per day (default 200)
//   AI_DAY         Workers AI units (neurons) for everyone together per day, speech and translations in one count (default 9500).
//                  Cloudflare gives 10,000 a day free. This stays under that, so it costs nothing on the paid Workers plan either.
// Bindings: Workers AI named AI, and a D1 database named DB (the one for page reading works; these tables are separate).
//
// The app sends the student's Google sign-in token and the take as a 16 kHz mono WAV file (the app converts it, so any
// browser's recording works). Students are counted under a scrambled id that changes every day. It's mixed with a random value
// made that day and deleted with the counts, so nobody can work the id out from an email address afterwards. Rows older than
// yesterday are deleted. Past any limit it answers 429 and the app says so.
// Every limit is counted before the AI is asked, in one step each, so requests sent at the same moment can't slip past one together.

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

// What Workers AI counts, in neurons: per minute of audio, and per token in and out (developers.cloudflare.com/workers-ai/platform/pricing, Dec 26, 2026).
const N_MIN=46.63,N_IN=.026668,N_OUT=.204805,TR_MAX=300;
// The most one translation can use: 3 tokens a letter, the instructions, and the longest answer allowed.
const trMost=s=>Math.ceil((150+s.length*3)*N_IN+TR_MAX*N_OUT);
// What it did use, by the model's own count. Without that, by the answer's length.
function trUsed(out,en,most){const u=out&&out.usage||{},i=+u.prompt_tokens,o=+u.completion_tokens;return Math.min(most,Math.ceil(i>0&&o>0?i*N_IN+o*N_OUT:most-TR_MAX*N_OUT+en.length/2*N_OUT))}

let made=false;
async function setup(env){if(made)return;await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS stt_who (who TEXT, day TEXT, n INTEGER, PRIMARY KEY (who, day))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS stt_salt (day TEXT PRIMARY KEY, v TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS stt_day (day TEXT PRIMARY KEY, secs REAL, n INTEGER)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS tr_who (who TEXT, day TEXT, n INTEGER, PRIMARY KEY (who, day))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS ai_day (day TEXT PRIMARY KEY, n INTEGER)')]);made=true}

// Adds x to a day's count only while it stays within the limit, in one step. True when it was added.
const one=(env,sql,...a)=>env.DB.prepare(sql).bind(...a).first().then(r=>!!r);
const takeWho=(env,t,id,day,cap)=>cap<1?false:one(env,`INSERT INTO ${t} (who, day, n) VALUES (?, ?, 1) ON CONFLICT(who, day) DO UPDATE SET n=n+1 WHERE n<? RETURNING n`,id,day,cap);
const takeAi=(env,day,x)=>{const cap=+env.AI_DAY||9500;return x>cap?false:one(env,'INSERT INTO ai_day (day, n) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET n=n+excluded.n WHERE n+excluded.n<=? RETURNING n',day,x,cap)};
const takeSecs=(env,day,s,cap)=>s>cap?false:one(env,'INSERT INTO stt_day (day, secs, n) VALUES (?, ?, 1) ON CONFLICT(day) DO UPDATE SET secs=secs+excluded.secs, n=n+1 WHERE secs+excluded.secs<=? RETURNING n',day,s,cap);
// Gives back what wasn't used.
const backWho=(env,t,id,day)=>env.DB.prepare(`UPDATE ${t} SET n=n-1 WHERE who=? AND day=? AND n>0`).bind(id,day);
const backAi=(env,day,x)=>env.DB.prepare('UPDATE ai_day SET n=max(0,n-?) WHERE day=?').bind(x,day);
const backSecs=(env,day,s)=>env.DB.prepare('UPDATE stt_day SET secs=max(0,secs-?), n=max(0,n-1) WHERE day=?').bind(s,day);
const old=(env,t,day)=>env.DB.prepare(`DELETE FROM ${t} WHERE day < date(?, '-1 day')`).bind(day);

async function who(req,env,fx){const m=(req.headers.get('Authorization')||'').match(/^Bearer (.+)$/);if(!m)return null;const tok=m[1],c=seen.get(tok);
  if(c&&c.until>Date.now())return c.email;
  const ti=await fx('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(tok));if(!ti.ok)return null;const t=await ti.json();
  const cid=env.CLIENT_ID||CID;if(t.aud!==cid&&t.azp!==cid)return null;
  const ab=await fx('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{headers:{Authorization:'Bearer '+tok}});if(!ab.ok)return null;
  const email=String(((await ab.json()).user||{}).emailAddress||'').toLowerCase();if(!email)return null;
  seen.set(tok,{email,until:Date.now()+Math.min(600,+t.expires_in||0)*1000});if(seen.size>500)seen.delete(seen.keys().next().value);return email}

async function salt(env,day){const get=()=>env.DB.prepare('SELECT v FROM stt_salt WHERE day=?').bind(day).first();let r=await get();
  if(!r){const v=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join('');
    await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO stt_salt (day, v) VALUES (?, ?)').bind(day,v),...['stt_salt','stt_who','tr_who'].map(t=>env.DB.prepare(`DELETE FROM ${t} WHERE day < date(?, '-1 day')`).bind(day))]);r=await get()}
  return r.v}
async function scramble(env,email,day){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('tsumiage-stt|'+day+'|'+email+'|'+await salt(env,day)));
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
  await setup(env);const id=await scramble(env,email,DAY()),c=await counts(env,id);
  if(url.pathname==='/status')return J({used:c.used,cap:c.cap,dayMinutes:Math.round(c.daySecs/60),dayCap:c.dayCap/60});
  if(url.pathname==='/tr'&&req.method==='POST'){
    let body={};try{body=await req.json()}catch(e){}const text=String(body.text||'').replace(/\s+/g,' ').trim();
    if(!text||text.length>300||!/[\u3040-\u30ff\u3400-\u9fff]/.test(text))return J({err:'text'},400);
    const day=DAY(),cap=+env.TR_CAP||200,most=trMost(text);
    if(!(await takeWho(env,'tr_who',id,day,cap)))return J({err:'cap',used:cap,cap},429);
    if(!(await takeAi(env,day,most))){await backWho(env,'tr_who',id,day).run();return J({err:'day'},429)}
    const undo=()=>env.DB.batch([backWho(env,'tr_who',id,day),backAi(env,day,most)]);
    let out;try{out=await env.AI.run(TR_MODEL,{messages:[{role:'system',content:TR_SYS},{role:'user',content:text}],max_tokens:TR_MAX,temperature:0.2})}
    catch(e){await undo();const m=String(e&&e.message||e);return /limit|quota|neuron|capacity|4006/i.test(m)?J({err:'day'},429):J({err:'tr'},502)}
    const en=String(out&&out.response||'').trim().replace(/^["“]|["”]$/g,'');
    // An empty answer doesn't count for the student, but what the AI used for it does count for the day.
    const less=backAi(env,day,most-trUsed(out,en,most));if(!en){await env.DB.batch([backWho(env,'tr_who',id,day),less]);return J({err:'tr'},502)}
    await env.DB.batch([less,old(env,'tr_who',day),old(env,'ai_day',day)]);
    const r=await env.DB.prepare('SELECT n FROM tr_who WHERE who=? AND day=?').bind(id,day).first();return J({en,used:r?r.n:1,cap})}
  if(url.pathname==='/stt'&&req.method==='POST'){
    if(c.used>=c.cap)return J({err:'cap',used:c.used,cap:c.cap},429);
    if(c.daySecs>=c.dayCap)return J({err:'day'},429);
    const len=+(req.headers.get('Content-Length')||0);if(len>1100000)return J({err:'audio'},413);
    const buf=await req.arrayBuffer();if(buf.byteLength>1100000)return J({err:'audio'},413);
    const secs=wavSecs(buf);if(!secs||secs<0.3||secs>31)return J({err:'audio'},400);
    const day=DAY(),s=Math.ceil(secs),ai=Math.ceil(s/60*N_MIN);
    if(!(await takeWho(env,'stt_who',id,day,c.cap)))return J({err:'cap',used:c.cap,cap:c.cap},429);
    if(!(await takeSecs(env,day,s,c.dayCap))){await backWho(env,'stt_who',id,day).run();return J({err:'day'},429)}
    if(!(await takeAi(env,day,ai))){await env.DB.batch([backWho(env,'stt_who',id,day),backSecs(env,day,s)]);return J({err:'day'},429)}
    let res;try{res=await env.AI.run(MODEL,{audio:b64(buf),language:'ja',task:'transcribe',condition_on_previous_text:false})}
    catch(e){await env.DB.batch([backWho(env,'stt_who',id,day),backSecs(env,day,s),backAi(env,day,ai)]);const m=String(e&&e.message||e);return /limit|quota|neuron|capacity|4006/i.test(m)?J({err:'day'},429):J({err:'stt'},502)}
    await env.DB.batch([old(env,'stt_who',day),old(env,'ai_day',day)]);
    const u=await env.DB.prepare('SELECT n FROM stt_who WHERE who=? AND day=?').bind(id,day).first();return J({text:clean(res&&res.text),used:u?u.n:1,cap:c.cap})}
  return J({err:'not found'},404)}

export default{fetch:(req,env)=>handle(req,env)};
