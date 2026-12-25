// Tsumiage's Cloudflare Worker: Google page reading for approved students, and the class (what students share with Jeff, the leaderboard, and the class library folder).
// One Worker and one D1 database for both, so Cloudflare is set up once.
//
// Settings (Worker > Settings > Variables and secrets):
//   VISION_KEY  (secret)  Google Cloud API key, limited to the Cloud Vision API. Only page reading needs it.
//   CLIENT_ID             the app's Google sign-in client id (default: Tsumiage's, same as in src/sync.js)
//   ADMINS                comma-separated Google accounts that approve page reading and see the class (default: the teacher in src/sync.js)
//   PAGE_CAP              pages per student per month (default 100)
//   DAY_CAP               pages for everyone together per day, the hard stop on spending (default 300)
//   ORIGINS               comma-separated sites allowed to call this (default https://tsumiage.atljapanese.com)
// Binding: a D1 database named DB. The tables are made on the first request.
//
// The app sends the student's Google sign-in token. This checks it was made for Tsumiage and reads the account's
// email from Google before anything else. Nothing is answered without that.

const MONTH=()=>new Date().toISOString().slice(0,7),DAY=()=>new Date().toISOString().slice(0,10);
const list=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const CID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com',TEACHER='jeffatljapanese@gmail.com';
const seen=new Map(); // token -> {email,until}, so a page doesn't cost two Google lookups

async function setup(env){await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS students (email TEXT PRIMARY KEY, added TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS usage (email TEXT, month TEXT, n INTEGER, PRIMARY KEY (email, month))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, n INTEGER)')])}

async function who(req,env,fx){const m=(req.headers.get('Authorization')||'').match(/^Bearer (.+)$/);if(!m)return null;const tok=m[1],c=seen.get(tok);
  if(c&&c.until>Date.now())return c.email;
  const ti=await fx('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(tok));if(!ti.ok)return null;const t=await ti.json();
  const cid=env.CLIENT_ID||CID;if(t.aud!==cid&&t.azp!==cid)return null;
  const ab=await fx('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{headers:{Authorization:'Bearer '+tok}});if(!ab.ok)return null;
  const email=String(((await ab.json()).user||{}).emailAddress||'').toLowerCase();if(!email)return null;
  seen.set(tok,{email,until:Date.now()+Math.min(600,+t.expires_in||0)*1000});if(seen.size>500)seen.delete(seen.keys().next().value);return email}

async function state(env,email){const admin=list(env.ADMINS||TEACHER).includes(email);
  const ok=admin||!!(await env.DB.prepare('SELECT 1 FROM students WHERE email=?').bind(email).first());
  const u=await env.DB.prepare('SELECT n FROM usage WHERE email=? AND month=?').bind(email,MONTH()).first(),d=await env.DB.prepare('SELECT n FROM daily WHERE day=?').bind(DAY()).first();
  return{admin,approved:ok,used:u?u.n:0,cap:+env.PAGE_CAP||100,dayUsed:d?d.n:0,dayCap:+env.DAY_CAP||300}}

// Vision's answer -> one box per text block, as fractions of the page, the way the app keeps bubbles.
function boxes(ann){const pg=((ann.fullTextAnnotation||{}).pages||[])[0];if(!pg)return[];const W=pg.width||1,H=pg.height||1,out=[];
  for(const b of pg.blocks||[]){const vs=((b.boundingBox||{}).vertices||[]).map(v=>({x:v.x||0,y:v.y||0}));if(vs.length<4)continue;
    const xs=vs.map(v=>v.x),ys=vs.map(v=>v.y),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);let t='',sy=[];
    for(const p of b.paragraphs||[])for(const w of p.words||[])for(const s of w.symbols||[]){t+=s.text||'';const sv=((s.boundingBox||{}).vertices||[]);if(sv.length)sy.push(sv[0])}
    t=t.trim();if(!t)continue;
    // Vertical when the letters move down more than across from one to the next.
    let dx=0,dy=0;for(let i=1;i<sy.length;i++){dx+=Math.abs((sy[i].x||0)-(sy[i-1].x||0));dy+=Math.abs((sy[i].y||0)-(sy[i-1].y||0))}
    out.push({x:x0/W,y:y0/H,w:(x1-x0)/W,h:(y1-y0)/H,v:sy.length>1?dy>dx:(y1-y0)>(x1-x0),t})}
  return out}

function cors(req,env){const o=req.headers.get('Origin')||'',ok=(list(env.ORIGINS).length?list(env.ORIGINS):['https://tsumiage.atljapanese.com']).includes(o.toLowerCase());
  return ok?{'Access-Control-Allow-Origin':o,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, PUT, DELETE, OPTIONS','Vary':'Origin'}:{}}

// ---------- The class: what students share with Jeff, and the leaderboard ----------
// A student who ticks "Share with Jeff" sends their progress summary here after each sync. Only the admin accounts can read the class list.
// Unticking deletes their row at once. The leaderboard is worked out from those rows each time someone looks, so it is always current.
const CARD_N=['stg','w','k','g','sk','best','wl','wr','ws','a30','h','fin','lb'],CARD_S={n:40,path:8,last:10,up:30,lbn:24,sid:80};
const num=x=>{x=+x;return isFinite(x)?Math.max(-1e9,Math.min(1e9,x)):0},str=(x,n)=>String(x==null?'':x).slice(0,n);
// Keeps only the fields the app shows, with the right types and sizes, so a row can't grow or carry anything else.
function cleanCard(c){c=c&&typeof c==='object'?c:{};const o={};CARD_N.forEach(k=>o[k]=num(c[k]));Object.entries(CARD_S).forEach(([k,n])=>o[k]=str(c[k],n));
  o.lb=o.lb?1:0;if(!o.lb)o.lbn='';if(o.sid&&!/^[\w-]+$/.test(o.sid))o.sid='';
  o.rec=(Array.isArray(c.rec)?c.rec:[]).slice(-14).filter(r=>Array.isArray(r)&&/^\d{4}-\d\d-\d\d$/.test(String(r[0]))).map(r=>[String(r[0]),num(r[1]),num(r[2]),num(r[3])]);
  o.now=(Array.isArray(c.now)?c.now:[]).slice(0,12).filter(Array.isArray).map(r=>[str(r[0],200),str(r[1],20),num(r[2]),num(r[3]),str(r[4],12)]);
  return o}
const ymd=d=>d.toISOString().slice(0,10);
// The asker's own date, so "past 7 days" matches their calendar. Kept within a day of the server's.
function dayOf(s){const t=Date.now();if(/^\d{4}-\d\d-\d\d$/.test(s||'')){const d=Date.parse(s+'T12:00:00Z');if(Math.abs(d-t)<36*36e5)return s}return ymd(new Date(t))}
function week(card,today){const end=today,f=new Date(Date.parse(today+'T12:00:00Z')-6*864e5),start=ymd(f);let d=0,m=0;
  (card.rec||[]).forEach(r=>{if(r[0]>=start&&r[0]<=end){const x=(+r[1]||0)+(+r[2]||0)+(+r[3]||0);if(x>0){d++;m+=x}}});return{d,m:Math.round(m)}}
const BOARD_TOP=10;
async function classSetup(env){await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS shares (email TEXT PRIMARY KEY, name TEXT, card TEXT, lb INTEGER, first TEXT, up TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS removed (email TEXT PRIMARY KEY, at TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)')])}
async function boardOn(env){const r=await env.DB.prepare("SELECT v FROM settings WHERE k='board'").first();return!!(r&&r.v==='1')}

// The class goal: hours a week for everyone who shares with Jeff, together. Jeff sets it; 0 or blank turns the bar off.
async function goalGet(env){const r=await env.DB.prepare("SELECT v FROM settings WHERE k='goal'").first();return Math.max(0,Math.min(10000,+(r&&r.v)||0))}

async function libGet(env){const r=await env.DB.prepare("SELECT v FROM settings WHERE k='lib'").first();try{const o=JSON.parse((r&&r.v)||'null');return o&&o.id?{id:String(o.id),name:String(o.name||'')}:null}catch(e){return null}}

async function classRoutes(req,env,url,email,admin,J){const p=url.pathname,m=req.method;
  if(p==='/share'){
    if(m==='PUT'){const b=await req.json().catch(()=>null);if(!b||typeof b!=='object'||JSON.stringify(b).length>40000)return J({err:'card'},400);
      const name=str(b.name,40).trim();if(!name)return J({err:'name'},400);
      // Jeff took this student off his list: they come back only when they tick Share with Jeff again.
      if(b.start)await env.DB.prepare('DELETE FROM removed WHERE email=?').bind(email).run();
      else if(await env.DB.prepare('SELECT 1 FROM removed WHERE email=?').bind(email).first())return J({ok:1,removed:1});
      const c=cleanCard(b.card);c.n=name;const now=new Date().toISOString();c.up=now;
      await env.DB.prepare('INSERT INTO shares (email, name, card, lb, first, up) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET name=excluded.name, card=excluded.card, lb=excluded.lb, up=excluded.up')
        .bind(email,name,JSON.stringify(c),c.lb,now,now).run();
      return J({ok:1})}
    if(m==='DELETE'){await env.DB.batch([env.DB.prepare('DELETE FROM shares WHERE email=?').bind(email),env.DB.prepare('DELETE FROM removed WHERE email=?').bind(email)]);return J({ok:1})}
    if(m==='GET'){const r=await env.DB.prepare('SELECT up FROM shares WHERE email=?').bind(email).first();return J({on:!!r,up:r?r.up:''})}}
  if(p==='/class'){if(!admin)return J({err:'admin'},403);
    if(m==='GET'){const r=await env.DB.prepare('SELECT email, card, first, up FROM shares ORDER BY name').all();
      return J({students:(r.results||[]).map(x=>{let c={};try{c=JSON.parse(x.card)}catch(e){}return{email:x.email,first:x.first,up:x.up,card:c}}),board:await boardOn(env)})}
    if(m==='DELETE'){const e=str(url.searchParams.get('email'),200).toLowerCase();if(!e)return J({err:'email'},400);
      await env.DB.batch([env.DB.prepare('DELETE FROM shares WHERE email=?').bind(e),env.DB.prepare('INSERT OR REPLACE INTO removed (email, at) VALUES (?, ?)').bind(e,new Date().toISOString())]);return J({ok:1})}}
  if(p==='/board'){
    if(m==='POST'){if(!admin)return J({err:'admin'},403);const b=await req.json().catch(()=>({}));
      await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('board', ?)").bind(b&&b.on?'1':'0').run();return J({on:!!(b&&b.on)})}
    if(m==='GET'){const on=await boardOn(env),goal=await goalGet(env);const today=dayOf(url.searchParams.get('today'));
      const r=await env.DB.prepare('SELECT email, card, lb FROM shares').all(),rows=[];let sum=0,mine=null;
      for(const x of r.results||[]){let c={};try{c=JSON.parse(x.card)}catch(e){}const w=week(c,today);sum+=w.m;if(x.email===email)mine=x;if(!x.lb)continue;rows.push({r:0,n:c.lbn||String(c.n||'').split(/\s+/)[0]||'Student',d:w.d,m:w.m,me:x.email===email})}
      rows.sort((a,b)=>b.d-a.d||b.m-a.m||a.n.localeCompare(b.n));rows.forEach((x,i)=>{const q=rows[i-1];x.r=q&&q.d===x.d&&q.m===x.m?q.r:i+1});
      // The class goal bar counts everyone who shares, on the board or not, as one total in whole hours. Only students who share see it.
      const cg=admin||mine?{goal,tm:goal?Math.floor(sum/60)*60:0}:{goal:0,tm:0};
      // The ranking is only for students on it. They see the top 10 and their own spot. Only names, days and minutes leave the database.
      const see=on&&(admin||mine&&mine.lb),show=!see?[]:admin?rows:rows.filter((x,i)=>i<BOARD_TOP||x.me);
      return J({on,today,total:see?rows.length:0,...cg,rows:show.map(x=>[x.r,x.n,x.d,x.m,x.me?1:0])})}}
  if(p==='/goal'&&m==='POST'){if(!admin)return J({err:'admin'},403);const b=await req.json().catch(()=>({})),h=Math.round(Math.max(0,Math.min(10000,+(b&&b.h)||0)));
    if(h)await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('goal', ?)").bind(String(h)).run();else await env.DB.prepare("DELETE FROM settings WHERE k='goal'").run();
    return J({goal:h})}
  // Jeff's class library: the Google Drive folder students open from Titles. Any signed-in student can read it; only the admin accounts set it.
  if(p==='/library'){
    if(m==='GET')return J({lib:await libGet(env)});
    if(m==='POST'){if(!admin)return J({err:'admin'},403);const b=await req.json().catch(()=>({})),id=str(b&&b.id,120).trim();
      if(!id){await env.DB.prepare("DELETE FROM settings WHERE k='lib'").run();return J({lib:null})}
      if(!/^[\w-]{10,120}$/.test(id))return J({err:'id'},400);const o={id,name:str(b.name,120).trim()};
      await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('lib', ?)").bind(JSON.stringify(o)).run();return J({lib:o})}}
  return null}

export async function handle(req,env,fx=fetch){const h=cors(req,env),J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...h,'Content-Type':'application/json'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  if(!h['Access-Control-Allow-Origin'])return J({err:'origin'},403);
  const url=new URL(req.url);await setup(env);await classSetup(env);
  const email=await who(req,env,fx);if(!email)return J({err:'signin'},401);const st=await state(env,email);
  if(url.pathname==='/status')return J({email,...st});
  const cr=await classRoutes(req,env,url,email,st.admin,J);if(cr)return cr;
  if(url.pathname==='/students'){if(!st.admin)return J({err:'admin'},403);
    if(req.method==='POST'){const b=await req.json().catch(()=>({})),ok=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
      for(const e of list((b.add||[]).join(',')).filter(ok))await env.DB.prepare('INSERT OR IGNORE INTO students (email, added) VALUES (?, ?)').bind(e,DAY()).run();
      for(const e of list((b.remove||[]).join(',')))await env.DB.prepare('DELETE FROM students WHERE email=?').bind(e).run()}
    const r=await env.DB.prepare('SELECT s.email, s.added, COALESCE(u.n,0) AS used FROM students s LEFT JOIN usage u ON u.email=s.email AND u.month=? ORDER BY s.email').bind(MONTH()).all();
    return J({students:r.results||[],cap:st.cap,dayUsed:st.dayUsed,dayCap:st.dayCap})}
  if(url.pathname==='/ocr'&&req.method==='POST'){
    if(!st.approved)return J({err:'not approved'},403);
    if(st.used>=st.cap)return J({err:'cap',used:st.used,cap:st.cap},429);
    if(st.dayUsed>=st.dayCap)return J({err:'day'},429);
    const b=await req.json().catch(()=>null);if(!b||typeof b.img!=='string'||b.img.length>7e6)return J({err:'image'},400);
    const v=await fx('https://vision.googleapis.com/v1/images:annotate?key='+encodeURIComponent(env.VISION_KEY),{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({requests:[{image:{content:b.img},features:[{type:'DOCUMENT_TEXT_DETECTION'}],imageContext:{languageHints:['ja']}}]})});
    if(!v.ok)return J({err:'vision',status:v.status},502);const a=((await v.json()).responses||[])[0]||{};if(a.error)return J({err:'vision',msg:String(a.error.message||'').slice(0,200)},502);
    await env.DB.batch([env.DB.prepare('INSERT INTO usage (email, month, n) VALUES (?, ?, 1) ON CONFLICT(email, month) DO UPDATE SET n=n+1').bind(email,MONTH()),
      env.DB.prepare('INSERT INTO daily (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n=n+1').bind(DAY())]);
    return J({boxes:boxes(a),used:st.used+1,cap:st.cap})}
  return J({err:'not found'},404)}

export default{fetch:(req,env)=>handle(req,env)};
