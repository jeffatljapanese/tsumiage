// Tsumiage's Cloudflare Worker: Google page reading for the students Jeff turns it on for (a page picture goes to Google and only the text comes back; no picture or text is kept), and the class (what students share with Jeff, the leaderboard, and the class library's list).
// One Worker and one D1 database for both, so Cloudflare is set up once.
//
// Settings (Worker > Settings > Variables and secrets):
//   VISION_KEY  (secret)  Google Cloud API key, limited to the Cloud Vision API. The deploy job sets it. Without it, page reading is off and the app doesn't show it.
//   CLIENT_ID             the app's Google sign-in client id (default: Tsumiage's, same as in src/sync.js)
//   ADMINS                comma-separated Google accounts that approve page reading and see the class (default: the teacher in src/sync.js)
//   PAGE_CAP              pages per student per month (default 100)
//   ADMIN_CAP             the same for the accounts in ADMINS (default 500)
//   DAY_CAP               pages for everyone together per day, the hard stop on spending (default 300). Months and days are UTC.
//   ORIGINS               comma-separated sites allowed to call this (default https://tsumiage.atljapanese.com)
// Binding: a D1 database named DB. The tables are made on the first request.
//
// The app sends the student's Google sign-in token. This checks it was made for Tsumiage and reads the account's
// email from Google before anything else. Nothing is answered without that.

const MONTH=()=>new Date().toISOString().slice(0,7),DAY=()=>new Date().toISOString().slice(0,10);
const vKey=env=>String(env.VISION_KEY||'').trim();
const list=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const CID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com',TEACHER='jeffatljapanese@gmail.com';
const seen=new Map(); // token -> {email,until}, so a page doesn't cost two Google lookups

const made=new WeakSet(); // databases whose tables this copy of the Worker has already made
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
  return{google:!!vKey(env),admin,approved:ok,used:u?u.n:0,cap:admin?+env.ADMIN_CAP||500:+env.PAGE_CAP||100,dayUsed:d?d.n:0,dayCap:+env.DAY_CAP||300}}

// Counts a page before Google is asked, in one step each, so pages sent at the same moment can't slip past a limit together.
// Gives back '' when the page may go, or which limit is reached.
async function take(env,email,st){const up=(sql,...a)=>env.DB.prepare(sql).bind(...a).first();
  if(st.cap<1||!(await up('INSERT INTO usage (email, month, n) VALUES (?, ?, 1) ON CONFLICT(email, month) DO UPDATE SET n=n+1 WHERE n<? RETURNING n',email,MONTH(),st.cap)))return'cap';
  if(st.dayCap<1||!(await up('INSERT INTO daily (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n=n+1 WHERE n<? RETURNING n',DAY(),st.dayCap))){await giveBack(env,email);return'day'}
  return''}
// A page Google didn't read doesn't count for the student. It stays in the day's count, since Google may still charge for it.
const giveBack=(env,email)=>env.DB.prepare('UPDATE usage SET n=n-1 WHERE email=? AND month=? AND n>0').bind(email,MONTH()).run();

// Vision's answer -> one box per block of text with its printed columns (or rows), as fractions of the page, the way the app keeps bubbles:
// {x, y, w, h, v: vertical, t: the text, one line per column, fs: letter size, L: [{x, y, w, h, t}]}.
// Furigana is left out (small kana right beside a column with kanji), and so are blocks with no Japanese in them, like page numbers.
const JA=/[\u3041-\u30ff\u3400-\u9fff々〆]/,KJ=/[\u3400-\u9fff々〆]/,KANA=/^[\u3041-\u30ffー・]+$/;
const mid=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[Math.floor((b.length-1)/2)]:0};
function boxes(ann){const pg=((ann.fullTextAnnotation||{}).pages||[])[0];if(!pg)return[];const W=pg.width||1,H=pg.height||1,all=[];
  (pg.blocks||[]).forEach((b,bi)=>{const S=[];
    for(const p of b.paragraphs||[])for(const w of p.words||[])for(const s of w.symbols||[]){const vs=((s.boundingBox||{}).vertices||[]),t=(s.text||'').trim();if(!t||vs.length<4)continue;
      const xs=vs.map(v=>v.x||0),ys=vs.map(v=>v.y||0),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);S.push({t,x0,y0,x1,y1,cx:(x0+x1)/2,cy:(y0+y1)/2,z:Math.max(x1-x0,y1-y0)})}
    if(!S.length)return;
    // Vertical when the letters move down more than across from one to the next.
    let dx=0,dy=0;for(let i=1;i<S.length;i++){dx+=Math.abs(S[i].cx-S[i-1].cx);dy+=Math.abs(S[i].cy-S[i-1].cy)}
    const bv=((b.boundingBox||{}).vertices||[]),span=k=>{const a=bv.map(v=>v[k]||0);return a.length?Math.max(...a)-Math.min(...a):0},V=S.length>1?dy>dx:span('y')>span('x');
    const across=V?'cx':'cy',a0=V?'y0':'x0',a1=V?'y1':'x1',lines=[];let l=null;
    // A new column starts when a letter sits to the side of the last ones, or back up the page.
    for(const s of S){if(l){const z=Math.max(mid(l.s.map(q=>q.z)),1),c=mid(l.s.map(q=>q[across]));if(Math.abs(s[across]-c)>z*.6||s[a0]<l.s[l.s.length-1][a0]-z*.6)l=null}
      if(!l){l={bi,V,s:[]};lines.push(l)}l.s.push(s)}
    for(const x of lines){x.z=mid(x.s.map(q=>q.z));x.c=mid(x.s.map(q=>q[across]));x.a0=Math.min(...x.s.map(q=>q[a0]));x.a1=Math.max(...x.s.map(q=>q[a1]));x.t=x.s.map(q=>q.t).join('')}
    all.push(...lines)});
  // Furigana runs to the right of its column, or above its row, at about half the size.
  const ruby=x=>KANA.test(x.t)&&all.some(b=>{if(b===x||b.V!==x.V||x.z>b.z*.65||!KJ.test(b.t))return false;const d=x.V?x.c-b.c:b.c-x.c;return d>b.z*.3&&d<b.z*1.15&&x.a0<b.a1&&x.a1>b.a0});
  const by=new Map();for(const x of all){if(ruby(x))continue;const g=by.get(x.bi)||[];by.set(x.bi,g);
    // Furigana in the middle of a column cut it in two; the rest goes back on.
    const p=g[g.length-1];if(p&&p.V===x.V&&Math.abs(p.c-x.c)<Math.max(p.z,x.z)*.5&&x.a0>=p.a1-p.z*.4&&x.a0<p.a1+p.z*2){p.s.push(...x.s);p.t+=x.t;p.a1=x.a1}else g.push(x)}
  const out=[];for(const g of by.values()){if(!g.some(x=>JA.test(x.t)))continue;
    const L=g.map(x=>{const x0=Math.min(...x.s.map(q=>q.x0)),y0=Math.min(...x.s.map(q=>q.y0));return{x:x0/W,y:y0/H,w:(Math.max(...x.s.map(q=>q.x1))-x0)/W,h:(Math.max(...x.s.map(q=>q.y1))-y0)/H,t:x.t}});
    const x=Math.min(...L.map(l=>l.x)),y=Math.min(...L.map(l=>l.y));
    out.push({x,y,w:Math.max(...L.map(l=>l.x+l.w))-x,h:Math.max(...L.map(l=>l.y+l.h))-y,v:g[0].V,t:L.map(l=>l.t).join('\n'),fs:Math.max(...g.map(x=>x.z))/H,L})}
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
  const x=cleanX(c.x);if(x)o.x=x;return o}
// The lesson, grammar, reviews, new words and weekly hours (cardX in src/share.js): counts and dates only.
const cnt=(x,n=1e6)=>Math.max(0,Math.min(n,Math.round(num(x)))),cnts=(a,n)=>(Array.isArray(a)?a:[]).slice(0,n).map(v=>cnt(v));
function cleanX(x){if(!x||typeof x!=='object'||!isDay(x.at))return null;
  return{at:String(x.at),les:cnt(x.les,999),gd:cnt(x.gd),miss:(Array.isArray(x.miss)?x.miss:[]).filter(Array.isArray).slice(0,3).map(r=>[cnt(r[0]),cnt(r[1])]),wk:cnts(x.wk,13),due:cnts(x.due,30),rn:cnt(x.rn),ro:cnt(x.ro),
    nw:(Array.isArray(x.nw)?x.nw:[]).filter(r=>Array.isArray(r)&&/^\d{4}-\d\d$/.test(String(r[0]))).slice(0,2).map(r=>[String(r[0]),r[1]==null?null:cnt(r[1])]),...cleanSet(x.set)}}
// What Jeff can ask to fix (src/fixset.js): kana known, kana finished on the Kana page, counts set by Jiten, and the starter decks that are on.
const FXD=['first','genki1','genki2'],FXK=['ka','w','k',...FXD],FXA=['yes','no','own','same','undo'],FIX_DAYS=30;
function cleanSet(s){if(!s||typeof s!=='object')return{};const b=v=>num(v)?1:0,d=s.dk&&typeof s.dk==='object'?s.dk:{},dk={};FXD.forEach(k=>{if(k in d)dk[k]=b(d[k])});return{set:{ka:b(s.ka),kl:b(s.kl),jx:b(s.jx),dk}}}
// An ask: [what it was, what it should be] for each setting. Only these settings, as whole numbers within limits. The same as fxClean in src/fixset.js.
function cleanFix(f){const o={};if(f&&typeof f==='object')FXK.forEach(k=>{const a=f[k];if(!Array.isArray(a))return;const mx=k==='w'||k==='k'?1e5:1,n=a.slice(0,2).map(v=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=mx?v:null);if(n.length===2&&n[0]!=null&&n[1]!=null&&n[0]!==n[1])o[k]=n});return o}
const fixOf=r=>{const P=(s,d)=>{try{return JSON.parse(s)||d}catch(e){return d}};return r?{id:r.id,f:P(r.f,{}),at:r.at,a:r.a||'',kept:P(r.kept,[])}:null},fixOld=()=>new Date(Date.now()-FIX_DAYS*864e5).toISOString();
const ymd=d=>d.toISOString().slice(0,10);
// The asker's own date, so "past 7 days" matches their calendar. Kept within a day of the server's.
function dayOf(s){const t=Date.now();if(/^\d{4}-\d\d-\d\d$/.test(s||'')){const d=Date.parse(s+'T12:00:00Z');if(Math.abs(d-t)<36*36e5)return s}return ymd(new Date(t))}
function week(card,today){const end=today,f=new Date(Date.parse(today+'T12:00:00Z')-6*864e5),start=ymd(f);let d=0,m=0;
  (card.rec||[]).forEach(r=>{if(r[0]>=start&&r[0]<=end){const x=(+r[1]||0)+(+r[2]||0)+(+r[3]||0);if(x>0){d++;m+=x}}});return{d,m:Math.round(m)}}
// The streak on the asker's day, with its one rest day a week. A summary is as old as the student's last save, so a streak that has ended since is 0.
// A day counts with at least SKMIN minutes, or with any time before SKFROM. The same as skOn in src/main.js and swSk in src/share.js.
const SKMIN=5,SKFROM='2027-01-02',skOn=(d,m)=>m>0&&(d<SKFROM||m>=SKMIN);
const dayAdd=(k,n)=>{const d=new Date(k+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return ymd(d)},dayMon=k=>dayAdd(k,-((new Date(k+'T12:00:00Z').getUTCDay()+6)%7));
const isDay=k=>/^20\d\d-\d\d-\d\d$/.test(String(k))&&!isNaN(Date.parse(k));
function streakOn(c,t){const s=cnt(c.sk);if(!s||!isDay(c.last))return 0;const v=new Map((c.rec||[]).filter(r=>isDay(r[0])).map(r=>[r[0],(+r[1]||0)+(+r[2]||0)+(+r[3]||0)])),L=v.has(c.last)?[...v.keys()].filter(d=>skOn(d,v.get(d))).sort().pop():c.last;if(!L)return 0;if(L>=t)return s;let w='',used=false,run=true;
  for(let d=[...v.keys()].concat(L).filter(d=>d>=dayAdd(L,-20)).sort()[0];d<t;d=dayAdd(d,1)){const m=dayMon(d);if(m!==w){w=m;used=false}if(d===L||skOn(d,v.get(d)))run=true;else if(run){if(used){if(d>L)return 0;run=false}used=true}}return s}
const BOARD_TOP=10;
// When they last studied, to the minute, for Jeff's list: the moment a summary arrives with more study time for the student's own today than the one before.
// A changed setting, name or title, or time added to an earlier day, sends a summary too and doesn't move it. '' when it isn't known, and the list says the day.
// Worked out here from what the summary already holds. Nothing more is sent, and nothing a student sends can set it.
function studiedAt(was,c,at,now){if(!was||!isDay(c.last))return'';const n=(o,k)=>(Array.isArray(o.rec)?o.rec:[]).reduce((p,r)=>r[0]===k?p+(+r[1]||0)+(+r[2]||0)+(+r[3]||0):p,0);
  return c.last===at&&n(c,at)>n(was,at)?now:was.last===c.last?str(was.la,30):''}
async function classSetup(env){await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS shares (email TEXT PRIMARY KEY, name TEXT, card TEXT, lb INTEGER, first TEXT, up TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS removed (email TEXT PRIMARY KEY, at TEXT)'),
  // Who Jeff has added to the class. Until then someone who shares is on his list only: not on the leaderboard, not in the class goal.
  env.DB.prepare('CREATE TABLE IF NOT EXISTS added (email TEXT PRIMARY KEY, at TEXT)'),
  // Settings Jeff asked a student to change, the newest for each, with their answer (a) once there is one.
  env.DB.prepare('CREATE TABLE IF NOT EXISTS fixes (email TEXT PRIMARY KEY, id TEXT, f TEXT, at TEXT, a TEXT, kept TEXT)'),
  // The class library: the files Jeff picked for Class library on Titles. id and n are the Drive file's, t the title he gave it, k its kind, c a small cover.
  env.DB.prepare('CREATE TABLE IF NOT EXISTS clib (id TEXT PRIMARY KEY, n TEXT, t TEXT, k TEXT, z INTEGER, c TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)')]);
  // p: 1 when Jeff picked the cover himself. Added in v626, so a table from before gets it here, and it's refused once it's there.
  try{await env.DB.prepare('ALTER TABLE clib ADD COLUMN p INTEGER').run()}catch(e){}}
async function boardOn(env){const r=await env.DB.prepare("SELECT v FROM settings WHERE k='board'").first();return!!(r&&r.v==='1')}

// The class goal: hours a week for everyone who shares with Jeff, together. Jeff sets it; 0 or blank turns the bar off.
async function goalGet(env){const r=await env.DB.prepare("SELECT v FROM settings WHERE k='goal'").first();return Math.max(0,Math.min(10000,+(r&&r.v)||0))}

// The class library's list, and its version: a number that goes up with each change, so an app that has the newest list isn't sent it again.
const CLIB_MAX=300,clibCov=c=>{c=String(c||'');return c.length<45000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(c)||c.length<500&&/^https:\/\/[^\s"'<>]+$/.test(c)?c:''};
async function clibV(env){const r=await env.DB.prepare("SELECT v FROM settings WHERE k='clibv'").first();return String((r&&r.v)||'0')}
async function clibAll(env){const r=await env.DB.prepare('SELECT id, n, t, k, z, c, p FROM clib ORDER BY t').all();return(r.results||[]).map(x=>({i:x.id,n:x.n,t:x.t,k:x.k,z:x.z,...(x.c?{c:x.c}:{}),...(x.c&&x.p?{p:1}:{})}))}

async function classRoutes(req,env,url,email,admin,J){const p=url.pathname,m=req.method,admins=list(env.ADMINS||TEACHER);
  if(p==='/share'){
    if(m==='PUT'){const b=await req.json().catch(()=>null);if(!b||typeof b!=='object'||JSON.stringify(b).length>40000)return J({err:'card'},400);
      const name=str(b.name,40).trim();if(!name)return J({err:'name'},400);
      // Jeff took this student off his list: they come back only when they tick Share with Jeff again.
      if(b.start)await env.DB.prepare('DELETE FROM removed WHERE email=?').bind(email).run();
      else if(await env.DB.prepare('SELECT 1 FROM removed WHERE email=?').bind(email).first())return J({ok:1,removed:1,x:2});
      const c=cleanCard(b.card),at=c.x?c.x.at:'';let was=null;try{was=JSON.parse((await env.DB.prepare('SELECT card FROM shares WHERE email=?').bind(email).first()).card)}catch(e){}
      // An older version of the app on another device sends no x: the one kept here stays until a newer version sends the next.
      if(!c.x&&was){const x=cleanX(was.x);if(x)c.x=x}
      c.n=name;const now=new Date().toISOString();c.up=now;c.la=studiedAt(was,c,at,now);
      await env.DB.prepare('INSERT INTO shares (email, name, card, lb, first, up) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET name=excluded.name, card=excluded.card, lb=excluded.lb, up=excluded.up')
        .bind(email,name,JSON.stringify(c),c.lb,now,now).run();
      // x: 2 tells the app this Worker keeps x, with set in it.
      return J({ok:1,x:2})}
    if(m==='DELETE'){await env.DB.batch([env.DB.prepare('DELETE FROM shares WHERE email=?').bind(email),env.DB.prepare('DELETE FROM fixes WHERE email=?').bind(email),env.DB.prepare('DELETE FROM added WHERE email=?').bind(email),env.DB.prepare('DELETE FROM students WHERE email=?').bind(email),env.DB.prepare('DELETE FROM removed WHERE email=?').bind(email)]);return J({ok:1})}
    if(m==='GET'){const r=await env.DB.prepare('SELECT up FROM shares WHERE email=?').bind(email).first();return J({on:!!r,up:r?r.up:''})}}
  if(p==='/class'){if(!admin)return J({err:'admin'},403);
    // g: Jeff turned on Google page reading for them, gn: the pages they've had read this month.
    if(m==='GET'){
      // A summary nobody has updated for a year goes, with everything else kept under that address. If they study again, their app sends a new one.
      const yr=new Date(Date.now()-365*864e5).toISOString(),gone=t=>env.DB.prepare(`DELETE FROM ${t} WHERE email IN (SELECT email FROM shares WHERE up<?)`).bind(yr);
      await env.DB.batch([gone('added'),gone('students'),gone('fixes'),env.DB.prepare('DELETE FROM fixes WHERE at<?').bind(fixOld()),env.DB.prepare('DELETE FROM shares WHERE up<?').bind(yr)]);
      const r=await env.DB.prepare('SELECT s.email, s.card, s.first, s.up, a.email AS ok, t.email AS g, COALESCE(u.n,0) AS gn FROM shares s LEFT JOIN added a ON a.email=s.email LEFT JOIN students t ON t.email=s.email LEFT JOIN usage u ON u.email=s.email AND u.month=? ORDER BY s.name').bind(MONTH()).all();
      const fx=new Map(((await env.DB.prepare('SELECT * FROM fixes').all()).results||[]).map(x=>[x.email,x]));
      return J({students:(r.results||[]).map(x=>{let c={};try{c=JSON.parse(x.card)}catch(e){}return{email:x.email,first:x.first,up:x.up,card:c,ok:x.ok||admins.includes(x.email)?1:0,g:x.g?1:0,gn:x.gn,fix:fixOf(fx.get(x.email))}}),board:await boardOn(env),google:!!vKey(env)})}
    if(m==='POST'){const b=await req.json().catch(()=>({}))||{};
      // Asks a student who shares to change settings. It waits here for their own app, which asks them. A newer ask takes the place of the last.
      if(b.fix||b.unfix){const e=str(b.fix?b.fix.email:b.unfix,200).toLowerCase();
        if(b.unfix){await env.DB.prepare("DELETE FROM fixes WHERE email=? AND a=''").bind(e).run();return J({ok:1,fix:fixOf(await env.DB.prepare('SELECT * FROM fixes WHERE email=?').bind(e).first())})}
        if(!(await env.DB.prepare('SELECT 1 FROM shares WHERE email=?').bind(e).first()))return J({err:'email'},400);
        const f=cleanFix(b.fix.f);if(!Object.keys(f).length)return J({err:'fix'},400);const r={id:String(Date.now()),f:JSON.stringify(f),at:new Date().toISOString(),a:'',kept:'[]'};
        await env.DB.prepare('INSERT OR REPLACE INTO fixes (email, id, f, at, a, kept) VALUES (?, ?, ?, ?, ?, ?)').bind(e,r.id,r.f,r.at,r.a,r.kept).run();return J({ok:1,fix:fixOf(r)})}
      const e=str(b.add,200).toLowerCase();if(!e||!(await env.DB.prepare('SELECT 1 FROM shares WHERE email=?').bind(e).first()))return J({err:'email'},400);
      await env.DB.prepare('INSERT OR IGNORE INTO added (email, at) VALUES (?, ?)').bind(e,new Date().toISOString()).run();return J({ok:1})}
    if(m==='DELETE'){const e=str(url.searchParams.get('email'),200).toLowerCase();if(!e)return J({err:'email'},400);
      await env.DB.batch([env.DB.prepare('DELETE FROM added WHERE email=?').bind(e),env.DB.prepare('DELETE FROM shares WHERE email=?').bind(e),env.DB.prepare('DELETE FROM fixes WHERE email=?').bind(e),env.DB.prepare('DELETE FROM students WHERE email=?').bind(e),env.DB.prepare('INSERT OR REPLACE INTO removed (email, at) VALUES (?, ?)').bind(e,new Date().toISOString())]);return J({ok:1})}}
  if(p==='/board'){
    if(m==='POST'){if(!admin)return J({err:'admin'},403);const b=await req.json().catch(()=>({}));
      await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('board', ?)").bind(b&&b.on?'1':'0').run();return J({on:!!(b&&b.on)})}
    if(m==='GET'){const on=await boardOn(env),goal=await goalGet(env);const today=dayOf(url.searchParams.get('today'));
      const r=await env.DB.prepare('SELECT s.email, s.card, s.lb, a.email AS ok FROM shares s LEFT JOIN added a ON a.email=s.email').all(),rows=[],mineRow=(r.results||[]).some(x=>x.email===email);let sum=0,mine=null,wait=0;
      for(const x of r.results||[]){if(!x.ok&&!admins.includes(x.email)){if(x.email===email)wait=1;continue}let c={};try{c=JSON.parse(x.card)}catch(e){}const w=week(c,today);sum+=w.m;if(x.email===email)mine=x;if(!x.lb)continue;rows.push({r:0,n:c.lbn||String(c.n||'').split(/\s+/)[0]||'Student',d:w.d,m:w.m,s:streakOn(c,today),me:x.email===email})}
      rows.sort((a,b)=>b.d-a.d||b.m-a.m||a.n.localeCompare(b.n));rows.forEach((x,i)=>{const q=rows[i-1];x.r=q&&q.d===x.d&&q.m===x.m?q.r:i+1});
      // The class goal bar counts everyone Jeff has added who shares, on the board or not, as one total in whole hours. Only students who share see it.
      const cg=admin||mine?{goal,tm:goal?Math.floor(sum/60)*60:0}:{goal:0,tm:0};
      // The ranking is only for students on it. They see the top 10 and their own spot. Only names, days, minutes and streaks leave the database.
      const see=on&&(admin||mine&&mine.lb),show=!see?[]:admin?rows:rows.filter((x,i)=>i<BOARD_TOP||x.me);
      // Settings Jeff asked this student, and nobody else, to change, until they answer.
      const fr=mineRow?await env.DB.prepare("SELECT * FROM fixes WHERE email=? AND a='' AND at>?").bind(email,fixOld()).first():null,fix=fr?{fix:{id:fr.id,f:fixOf(fr).f}}:{};
      return J({on,today,wait,...fix,total:see?rows.length:0,...cg,rows:show.map(x=>[x.r,x.n,x.d,x.m,x.me?1:0,x.s])})}}
  // A student's answer to the last ask. Yes can still turn into undo. Any other answer after the first is ignored.
  if(p==='/fix'&&m==='POST'){const b=await req.json().catch(()=>({}))||{},a=String(b.a||'');if(!FXA.includes(a))return J({err:'answer'},400);
    const kept=JSON.stringify((Array.isArray(b.kept)?b.kept:[]).filter(k=>FXK.includes(k)).slice(0,6));
    await env.DB.prepare("UPDATE fixes SET a=?, kept=? WHERE email=? AND id=? AND (a='' OR a='yes' AND ?='undo')").bind(a,kept,email,str(b.id,20),a).run();return J({ok:1})}
  if(p==='/goal'&&m==='POST'){if(!admin)return J({err:'admin'},403);const b=await req.json().catch(()=>({})),h=Math.round(Math.max(0,Math.min(10000,+(b&&b.h)||0)));
    if(h)await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('goal', ?)").bind(String(h)).run();else await env.DB.prepare("DELETE FROM settings WHERE k='goal'").run();
    return J({goal:h})}
  // The class library. Only the admin accounts and students Jeff has added get the list, and only the admin accounts change it. Anyone else signed in hears
  // that there is one (wait), with nothing about what's in it.
  if(p==='/library'){
    if(m==='GET'){if(!admin&&!(await env.DB.prepare('SELECT 1 FROM added WHERE email=?').bind(email).first()))return J({ok:0,wait:await env.DB.prepare('SELECT 1 FROM clib LIMIT 1').first()?1:0});
      const v=await clibV(env),mine=admin?{mine:1}:{};return J(v!=='0'&&url.searchParams.get('v')===v?{ok:1,v,...mine}:{ok:1,v,...mine,titles:await clibAll(env)})}
    if(m==='POST'){if(!admin)return J({err:'admin'},403);const b=await req.json().catch(()=>null)||{},idOk=i=>/^[\w-]{10,120}$/.test(String(i||'')),was=await clibV(env),q=[];
      if(Array.isArray(b.add)){let n=+((await env.DB.prepare('SELECT COUNT(*) AS n FROM clib').first())||{}).n||0;
        for(const x of b.add){if(!x||!idOk(x.i)||n>=CLIB_MAX)continue;const t=str(x.t,120).trim()||str(x.n,120);n++;q.push(env.DB.prepare('INSERT OR IGNORE INTO clib (id, n, t, k, z, c) VALUES (?, ?, ?, ?, ?, ?)').bind(String(x.i),str(x.n,120),t,['m','b','t'].includes(x.k)?x.k:'m',Math.max(0,Math.round(+x.z||0)),''))}}
      else if(b.edit&&idOk(b.edit.i)){const t=str(b.edit.t,120).trim(),c=clibCov(b.edit.c);if(t)q.push(env.DB.prepare('UPDATE clib SET t=? WHERE id=?').bind(t,b.edit.i));if(c)q.push(b.edit.p?env.DB.prepare('UPDATE clib SET c=?, p=1 WHERE id=?').bind(c,b.edit.i):env.DB.prepare('UPDATE clib SET c=? WHERE id=? AND p IS NULL').bind(c,b.edit.i))}
      else if(idOk(b.del))q.push(env.DB.prepare('DELETE FROM clib WHERE id=?').bind(b.del));
      if(!q.length)return J({err:'library'},400);
      await env.DB.batch([...q,env.DB.prepare("INSERT INTO settings (k, v) VALUES ('clibv', '1') ON CONFLICT(k) DO UPDATE SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT)")]);
      // The list goes back only when it isn't the asker's own list with this one change.
      const v=await clibV(env);return J(!b.add&&String(b.v)===was&&+v===+was+1?{ok:1,v}:{ok:1,v,titles:await clibAll(env)})}}
  return null}

export async function handle(req,env,fx=fetch){const h=cors(req,env),J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...h,'Content-Type':'application/json'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  if(!h['Access-Control-Allow-Origin'])return J({err:'origin'},403);
  const url=new URL(req.url);
  // Nobody reaches the database without a sign-in, so requests without one cost nothing there.
  const email=await who(req,env,fx);if(!email)return J({err:'signin'},401);if(!made.has(env.DB)){await setup(env);await classSetup(env);made.add(env.DB)}const st=await state(env,email);
  // Asked each time a manga without text opens. Counts from past months and days aren't needed any more, so they go here.
  if(url.pathname==='/status'){await env.DB.batch([env.DB.prepare('DELETE FROM usage WHERE month<?').bind(MONTH()),env.DB.prepare('DELETE FROM daily WHERE day<?').bind(DAY())]);return J({email,...st})}
  const cr=await classRoutes(req,env,url,email,st.admin,J);if(cr)return cr;
  if(url.pathname==='/students'){if(!st.admin)return J({err:'admin'},403);
    if(req.method==='POST'){const b=await req.json().catch(()=>({})),ok=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
      for(const e of list((b.add||[]).join(',')).filter(ok))await env.DB.prepare('INSERT OR IGNORE INTO students (email, added) VALUES (?, ?)').bind(e,DAY()).run();
      for(const e of list((b.remove||[]).join(',')))await env.DB.prepare('DELETE FROM students WHERE email=?').bind(e).run()}
    const r=await env.DB.prepare('SELECT s.email, s.added, COALESCE(u.n,0) AS used FROM students s LEFT JOIN usage u ON u.email=s.email AND u.month=? ORDER BY s.email').bind(MONTH()).all();
    return J({students:r.results||[],cap:+env.PAGE_CAP||100,dayUsed:st.dayUsed,dayCap:st.dayCap})}
  if(url.pathname==='/ocr'&&req.method==='POST'){
    if(!st.approved)return J({err:'not approved'},403);
    if(!vKey(env))return J({err:'off'},503);
    const b=await req.json().catch(()=>null);if(!b||typeof b.img!=='string'||b.img.length>7e6||!/^[A-Za-z0-9+/]+=*$/.test(b.img))return J({err:'image'},400);
    const full=await take(env,email,st);if(full)return J({err:full,used:full==='cap'?st.cap:st.used,cap:st.cap},429);
    const bad=async(o)=>{await giveBack(env,email);return J({err:'vision',...o},502)};let a;
    try{const v=await fx('https://vision.googleapis.com/v1/images:annotate',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':vKey(env)},
        body:JSON.stringify({requests:[{image:{content:b.img},features:[{type:'DOCUMENT_TEXT_DETECTION'}],imageContext:{languageHints:['ja']}}]})});
      // Too many pages in one minute for Google's own limit: nothing was read or charged, so the page isn't counted, and the app tries it again.
      if(v.status===429){await env.DB.prepare('UPDATE daily SET n=n-1 WHERE day=? AND n>0').bind(DAY()).run();await giveBack(env,email);return J({err:'busy'},503)}
      if(!v.ok)return bad({status:v.status});a=((await v.json()).responses||[])[0]||{}}catch(e){return bad({})}
    if(a.error)return bad({code:+a.error.code||0});
    const u=await env.DB.prepare('SELECT n FROM usage WHERE email=? AND month=?').bind(email,MONTH()).first();
    return J({boxes:boxes(a),used:u?u.n:1,cap:st.cap})}
  return J({err:'not found'},404)}

export default{fetch:(req,env)=>handle(req,env)};
