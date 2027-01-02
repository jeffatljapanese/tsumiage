// Tsumiage's Steam helper: adds up the time someone plays the Steam games they picked, as they play, so it reaches their log without a timer.
//
// It learns the time in two ways:
//   1. Every minute it asks Steam which game people are in (one question for up to 100 people). While it's a game they ticked, the minutes count.
//   2. About every 15 minutes, and right after a game closes, it reads Steam's own number for each ticked game: all the minutes ever played.
//      What that number went up by, less the minutes already counted, is time the first way missed: a check that failed, or play that Steam
//      doesn't show, like when someone appears offline. So the log ends up at Steam's number, and nothing counts twice.
// The app collects new minutes when it opens and every two minutes while it's open, puts them on the person's own day, saves them to their sheet,
// and then says it has them, which deletes them here.
//
// What it keeps, per person (D1 database DB): their Google account's email, their Steam ID, the ids of the games they ticked with Steam's
// last number for each and the one from when they ticked it, which ticked game they're in and since when, and minutes the app hasn't collected yet. Not their Steam name, games they
// didn't tick, whether they're online, or any history. All of it goes when they disconnect or reset their account, or when Tsumiage hasn't been
// opened for KEEP_DAYS days.
//
// And one thing about games, not people: whether Steam lists Japanese for a game, and Japanese voices (steam_lang), so Steam isn't asked again each time someone opens
// their list. It says nothing about who has the game, and it stays when someone disconnects.
//
// Secret (put in place by .github/workflows/workers.yml, never in this repository):
//   STEAM_KEY   a Steam Web API key. Without it /ready says off and the app doesn't show Steam at all.
// Settings: CLIENT_ID and ORIGINS, the same as in tsumiage.js.
// Steam's terms: 100,000 calls a day for the key, only for people who asked, and never their password. People sign in on Steam's own page (OpenID).

const CID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com';
const API='https://api.steampowered.com/',OPENID='https://steamcommunity.com/openid/login';
const MIN=60e3,EVERY=15*MIN,FRESH=5*MIN,SOON=2*MIN,FIRST=30*MIN,GAP=3.5*MIN,KEEP_DAYS=90,ROUND=20,CROWD=1000,MAX_GAMES=40,DAY_CALLS=300;
// Japanese in Steam's list of languages. How many games go in one question (Steam takes them in the address, so not too many), and from the app at once.
// How long an answer is good for, and how long to wait before asking again about a game Steam has no languages for.
const JA=10,JA_ASK=100,JA_MAX=300,JA_KEEP=30*864e5,JA_NONE=3*864e5;
const list=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const seen=new Map(); // token -> {email,until}, so opening Settings doesn't cost two Google lookups a tap

let made=false;
async function setup(env){if(made)return;await env.DB.batch([
  // chk: last look at Steam's numbers. open: last time the app asked. hid: Steam showed no games, so they're private. day, n: calls today.
  // papp: the ticked game they're in now, 0 for none. pfrom: from when its minutes still have to be written down. pseen: last time Steam showed them in it.
  env.DB.prepare('CREATE TABLE IF NOT EXISTS steam_link (email TEXT PRIMARY KEY, sid TEXT, chk INTEGER, open INTEGER, hid INTEGER, day TEXT, n INTEGER, papp INTEGER DEFAULT 0, pfrom INTEGER DEFAULT 0, pseen INTEGER DEFAULT 0)'),
  // total: Steam's last number. up: it counts play up to then, at least. At first, when the game was ticked. live: minutes counted while playing that Steam's number hasn't
  // caught up with yet. seen: when the last of those were. hold: Steam's number hasn't gone up since the tick. The first time it does can still be from
  // before the tick, so it only sets where to count on from when they've been seen playing since, when it's soon after (FIRST), or when they were playing at the tick (2).
  // base: Steam's number at the tick, which the app offers as past hours. It never changes.
  env.DB.prepare('CREATE TABLE IF NOT EXISTS steam_game (email TEXT, app INTEGER, total INTEGER, up INTEGER, live INTEGER DEFAULT 0, seen INTEGER DEFAULT 0, hold INTEGER DEFAULT 0, base INTEGER DEFAULT 0, PRIMARY KEY (email, app))'),
  // x: 1 when at is when it was played, 0 when it's only when Steam's number was seen to go up.
  env.DB.prepare('CREATE TABLE IF NOT EXISTS steam_new (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, app INTEGER, at INTEGER, m INTEGER, x INTEGER)'),
  // ja: 2 Steam lists Japanese voices, 3 Japanese without voices, 0 no Japanese, -1 Steam gave no languages for the game. at: when it was asked.
  // 1 is Japanese from before voices were kept (Dec 24, 2026). It's asked about again the next time someone has the game in their list.
  env.DB.prepare('CREATE TABLE IF NOT EXISTS steam_lang (app INTEGER PRIMARY KEY, ja INTEGER, at INTEGER)')]);made=true}

async function who(req,env,fx){const m=(req.headers.get('Authorization')||'').match(/^Bearer (.+)$/);if(!m)return null;const tok=m[1],c=seen.get(tok);
  if(c&&c.until>Date.now())return c.email;
  const ti=await fx('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(tok));if(!ti.ok)return null;const t=await ti.json();
  const cid=env.CLIENT_ID||CID;if(t.aud!==cid&&t.azp!==cid)return null;
  const ab=await fx('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{headers:{Authorization:'Bearer '+tok}});if(!ab.ok)return null;
  const email=String(((await ab.json()).user||{}).emailAddress||'').toLowerCase();if(!email)return null;
  seen.set(tok,{email,until:Date.now()+Math.min(600,+t.expires_in||0)*1000});if(seen.size>500)seen.delete(seen.keys().next().value);return email}

const sites=env=>{const l=list(env.ORIGINS);return l.length?l:['https://tsumiage.atljapanese.com']};
function cors(req,env){const o=req.headers.get('Origin')||'';
  return sites(env).includes(o.toLowerCase())?{'Access-Control-Allow-Origin':o,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS','Access-Control-Max-Age':'86400','Vary':'Origin'}:{}}

// ---------- Steam ----------
// The key goes in the address, which is how Steam takes it, so an address is never put in an answer or an error.
async function steam(env,fx,path,q){let r;try{r=await fx(API+path+'/?'+new URLSearchParams({key:String(env.STEAM_KEY).trim(),format:'json',...q}))}catch(e){throw new Error('steam')}
  if(!r.ok)throw new Error('steam');try{return (await r.json()).response||{}}catch(e){throw new Error('steam')}}
const recent=(env,fx,sid)=>steam(env,fx,'IPlayerService/GetRecentlyPlayedGames/v1',{steamid:sid});
// Steam leaves out games it hasn't vetted (often small ones) unless skip_unvetted_apps is false. Free games come only once they've been played.
// Only the list and a tick read this. The minutes come from the recent list and from who's playing what.
const owned=(env,fx,sid)=>steam(env,fx,'IPlayerService/GetOwnedGames/v1',{steamid:sid,include_appinfo:'1',include_played_free_games:'1',skip_unvetted_apps:'false'});
const mins=g=>Math.max(0,Math.round(+g.playtime_forever||0));
// Private game details come back as an empty answer. Playtime kept private comes back as games that all have 0.
const hidden=(rec,own)=>own?own.game_count===undefined||((own.games||[]).length>2&&!(own.games||[]).some(mins)):rec.total_count===undefined;

const people=(env,fx,ids)=>steam(env,fx,'ISteamUser/GetPlayerSummaries/v2',{steamids:ids.join(',')}).then(r=>r.players||[]);
const V=k=>`json_extract(j.value,'$.${k}')`;

// Who is in which game right now. a, f: the stretch as it was read (game and start). s, m: whole minutes to write down, ending at s. na, nf, ns: what the
// stretch is from now on. c: when Steam's numbers count as last read, to have them read soon. Written together, and only while the stretch is still the
// one that was read, so the minutes can't be written down twice when the app asks at the same moment.
const stretch=(env,L)=>{const j=JSON.stringify(L),same=`l.email=${V('e')} AND l.papp=${V('a')} AND l.pfrom=${V('f')}`;return[
  env.DB.prepare(`INSERT INTO steam_new (email, app, at, m, x) SELECT l.email, l.papp, ${V('s')}, ${V('m')}, 1 FROM json_each(?) AS j JOIN steam_link AS l ON ${same} WHERE ${V('m')}>0`).bind(j),
  env.DB.prepare(`UPDATE steam_game SET live=live+${V('m')}, seen=${V('s')} FROM json_each(?) AS j JOIN steam_link AS l ON ${same} WHERE steam_game.email=l.email AND steam_game.app=l.papp AND ${V('m')}>0`).bind(j),
  env.DB.prepare(`UPDATE steam_link SET papp=${V('na')}, pfrom=${V('nf')}, pseen=${V('ns')}, chk=COALESCE(${V('c')}, chk) FROM json_each(?) AS j WHERE steam_link.email=${V('e')} AND steam_link.papp=${V('a')} AND steam_link.pfrom=${V('f')}`).bind(j)]};
// Whole minutes between two checks. The checks don't come to the second, so 10 seconds short still makes a minute.
const whole=ms=>Math.max(0,Math.floor((ms+10e3)/MIN));
async function playing(env,fx,L){const now=Date.now(),by=new Map(),out=[];
  for(let i=0;i<L.length;i+=100)for(const p of await people(env,fx,L.slice(i,i+100).map(l=>l.sid)))by.set(String(p.steamid),+p.gameid||0);
  for(const l of L){let g=by.get(l.sid)||0;if(!String(l.apps).split(',').includes(String(g)))g=0;if(!g&&!l.papp)continue;const o={e:l.email,a:l.papp,f:l.pfrom,s:l.pseen,m:0,na:g,nf:g?now:0,ns:g?now:0,c:null};
    // Still in it. The minutes stay in the stretch until someone needs them: the app, or the read of Steam's numbers that's due now.
    if(g&&g===l.papp&&now-l.pseen<=GAP){o.s=now;if(l.chk<now-EVERY)o.m=whole(now-l.pfrom);o.nf=l.pfrom+o.m*MIN}
    // Out of it, in another one, or not checked for a while, which leaves the part in between to Steam's own number.
    else if(l.papp){o.m=whole(l.pseen-l.pfrom);o.c=now-EVERY+SOON}
    out.push(o)}
  if(out.length)await env.DB.batch(stretch(env,out))}

// One read of Steam's numbers for some people. What a number went up by, less what was counted while playing, becomes one row for the app to collect.
// It can't be more than the time that passed since the number last moved, so a jump on Steam's side, or play from before the tick, doesn't count.
// The rows and the new numbers are written together and only while the old ones still stand, so two reads at the same moment can't both count one.
// Everyone goes in the same few questions to the database. When Steam is down nothing is lost: its numbers keep adding up until the next read.
async function look(env,fx,L){const now=Date.now(),ups=[],chk=[];let bad=0,g=[];
  if(L.length)g=(await env.DB.prepare('SELECT email, app, total, up, live, seen, hold FROM steam_game WHERE email IN (SELECT value FROM json_each(?))').bind(JSON.stringify(L.map(l=>l.email))).all()).results||[];
  for(const l of L){const mine=g.filter(x=>x.email===l.email);if(!mine.length)continue;let rec;try{rec=await recent(env,fx,l.sid)}catch(e){if(++bad>=3)break;continue}
    let hid=hidden(rec)?1:0;const by=new Map((rec.games||[]).map(x=>[+x.appid,mins(x)]));
    for(const x of mine){const t=by.get(+x.app);if(t===undefined||t===x.total)continue;if(!t){hid=1;continue} // 0: playtime is being kept private
      const d=t-x.total,o={e:l.email,a:x.app,o:x.total,ol:x.live,t,m:0,nl:x.live,at:now,x:0,up:x.up,h:x.hold};
      // Lower: Steam corrected it. The number moves, and nothing is added.
      if(d>0){const first=x.hold===2||x.hold&&(x.live>0||(+l.chk||0)-x.up<FIRST);o.h=0;o.nl=first?Math.min(x.live,Math.ceil((now-l.chk)/MIN)):Math.max(0,x.live-d);
        // The first time, how much of it was already counted here isn't known, so minutes since the last read are taken as not in it yet. That can't add too much.
        // Steam's number may have moved any time since the last read, and minutes counted ahead of it go further back.
        o.up=first?now:Math.max(x.up,Math.min(+l.chk||0,now-o.nl*MIN));if(!first)o.m=Math.max(0,Math.min(d,Math.ceil((now-x.up)/MIN)+1)-x.live);
        // The minute or so at either end of a sitting that the checks missed goes right after it.
        if(x.seen>x.up){o.at=Math.min(now,x.seen+o.m*MIN);o.x=o.m<=3?1:0}}
      ups.push(o)}
    chk.push({e:l.email,h:hid})}
  const q=[],U=JSON.stringify(ups),same=`steam_game.email=${V('e')} AND steam_game.app=${V('a')} AND steam_game.total=${V('o')} AND steam_game.live=${V('ol')}`;
  if(ups.length)q.push(env.DB.prepare(`INSERT INTO steam_new (email, app, at, m, x) SELECT steam_game.email, steam_game.app, ${V('at')}, ${V('m')}, ${V('x')} FROM json_each(?) AS j JOIN steam_game ON ${same} WHERE ${V('m')}>0`).bind(U),
    env.DB.prepare(`UPDATE steam_game SET total=${V('t')}, live=${V('nl')}, up=${V('up')}, hold=${V('h')} FROM json_each(?) AS j WHERE ${same}`).bind(U));
  if(chk.length)q.push(env.DB.prepare(`UPDATE steam_link SET chk=?, hid=${V('h')} FROM json_each(?) AS j WHERE steam_link.email=${V('e')}`).bind(now,JSON.stringify(chk)));
  if(q.length)await env.DB.batch(q)}

// Which of these games have Japanese: {game: a number as in steam_lang}. A game that Steam couldn't be asked about is left out, so the app doesn't take it for one without.
// Steam lists each language a game has with supported (menus and text), full_audio and subtitles. Any of the three counts as Japanese, and full_audio as voices.
const jaOf=x=>{const L=Array.isArray(x.supported_languages)?x.supported_languages:[];const j=L.filter(l=>l&&+l.elanguage===JA);return!L.length?-1:j.some(l=>l.full_audio)?2:j.some(l=>l.supported||l.subtitles)?3:0};
async function japanese(env,fx,apps){const now=Date.now(),was=new Map(((await env.DB.prepare('SELECT app, ja, at FROM steam_lang WHERE app IN (SELECT value FROM json_each(?))').bind(JSON.stringify(apps)).all()).results||[]).map(r=>[+r.app,r])),
    out=Object.fromEntries([...was].map(([a,r])=>[a,r.ja])),need=apps.filter(a=>{const r=was.get(a);return!r||r.ja===1||r.at<now-(r.ja<0?JA_NONE:JA_KEEP)}),parts=[],fresh=[];
  for(let i=0;i<need.length;i+=JA_ASK)parts.push(need.slice(i,i+JA_ASK));
  await Promise.all(parts.map(async p=>{let L;try{L=(await steam(env,fx,'IStoreBrowseService/GetItems/v1',{input_json:JSON.stringify({ids:p.map(appid=>({appid})),context:{language:'english',country_code:'US'},data_request:{include_supported_languages:true}})})).store_items}catch(e){return}
    const by=new Map((Array.isArray(L)?L:[]).map(x=>[+(x.appid||x.id),jaOf(x)]));if(![...by.values()].some(v=>v>=0))return; // not one language in the whole answer: more likely something wrong than all of them unlisted
    // A game that has left the store since keeps the answer it had. Whether that one had voices can't be asked any more.
    for(const a of p){const v=by.has(a)?by.get(a):-1,r=was.get(a);out[a]=v<0&&r?(r.ja===1?3:r.ja):v;fresh.push({a,j:out[a]})}}));
  if(fresh.length)await env.DB.prepare(`INSERT INTO steam_lang (app, ja, at) SELECT ${V('a')}, ${V('j')}, ? FROM json_each(?) AS j WHERE true ON CONFLICT (app) DO UPDATE SET ja=excluded.ja, at=excluded.at`).bind(now,JSON.stringify(fresh)).run();
  return out}

// The cover and the store picture of these games: {game: [tall, wide]}, '' for one that Steam doesn't name. A newer game's pictures are in a folder that can't be known from
// its number, and Steam gives it here: asset_url_format ("steam/apps/123/${FILENAME}?t=1") and the file's name, which can hold that folder.
const ART='https://shared.fastly.steamstatic.com/store_item_assets/';
const artOf=x=>{const a=x&&x.assets||{},f=String(a.asset_url_format||''),u=n=>{const p=typeof n==='string'&&n?f.replace('${FILENAME}',()=>n):'';return/^steam\/apps\/\d+\/[\w./-]+(\?t=\d+)?$/.test(p)&&!p.includes('..')?ART+p:''};return[u(a.library_capsule),u(a.header)]};
async function art(env,fx,apps){const L=(await steam(env,fx,'IStoreBrowseService/GetItems/v1',{input_json:JSON.stringify({ids:apps.map(appid=>({appid})),context:{language:'english',country_code:'US'},data_request:{include_assets:true}})})).store_items;
  return Object.fromEntries((Array.isArray(L)?L:[]).map(x=>[+(x.appid||x.id),artOf(x)]).filter(([a,v])=>a&&(v[0]||v[1])))}

const linkOf=(env,email)=>env.DB.prepare('SELECT * FROM steam_link WHERE email=?').bind(email).first();
const drop=(env,email)=>['steam_new','steam_game','steam_link'].map(t=>env.DB.prepare(`DELETE FROM ${t} WHERE email=?`).bind(email));

// Every minute (tools/workers_config.py): who is playing what, then Steam's numbers for a few people, whoever has waited longest. For 100 people that's
// about 11,000 of the 100,000 calls a day that Steam allows.
export async function tick(env,fx=fetch){if(!env.STEAM_KEY)return;await setup(env);const now=Date.now();
  if(new Date(now).getUTCMinutes()===0)for(const o of (await env.DB.prepare('SELECT email FROM steam_link WHERE open<? LIMIT 5').bind(now-KEEP_DAYS*864e5).all()).results||[])await env.DB.batch(drop(env,o.email));
  const L=(await env.DB.prepare('SELECT l.email, l.sid, l.chk, l.papp, l.pfrom, l.pseen, group_concat(g.app) AS apps FROM steam_link AS l JOIN steam_game AS g ON g.email=l.email GROUP BY l.email LIMIT ?').bind(CROWD).all()).results||[];
  if(!L.length)return;try{await playing(env,fx,L)}catch(e){} // Steam didn't answer: its own numbers make up for it later
  await look(env,fx,L.filter(l=>l.chk<now-EVERY).sort((a,b)=>a.chk-b.chk).slice(0,ROUND))}

// Whether Steam itself says this sign-in is good, and whose it is. p: what Steam put in the address when it sent the person back.
async function signedIn(p,origin,state,fx){if(!p||typeof p!=='object')return null;const v=k=>typeof p['openid.'+k]==='string'?p['openid.'+k]:'';
  const id=(v('claimed_id').match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/)||[])[1],sg=v('signed').split(',');
  if(!id||v('identity')!==v('claimed_id')||v('op_endpoint')!==OPENID||v('mode')!=='id_res')return null;
  if(!/^[\w-]{16,80}$/.test(state||'')||v('return_to')!==`${origin}/?steam=${state}`)return null; // made for this site and this try, not another
  if(!['op_endpoint','claimed_id','identity','return_to','response_nonce','assoc_handle'].every(k=>sg.includes(k)))return null;
  const b=new URLSearchParams();for(const k in p)if(/^openid\.[\w.]+$/.test(k)&&typeof p[k]==='string'&&p[k].length<2000)b.set(k,p[k]);b.set('openid.mode','check_authentication');
  let r;try{r=await fx(OPENID,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:b})}catch(e){throw new Error('steam')}
  if(!r.ok)throw new Error('steam');return /(^|\n)is_valid:true(\r?\n|$)/.test(await r.text())?id:null}

export async function handle(req,env,fx=fetch){const h=cors(req,env),J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...h,'Content-Type':'application/json','Cache-Control':'no-store'}});
  if(!h['Access-Control-Allow-Origin'])return J({err:'origin'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  const p=new URL(req.url).pathname,m=req.method;
  if(p==='/ready'&&m==='GET')return J({on:!!env.STEAM_KEY});
  if(!env.STEAM_KEY&&!(p==='/link'&&m==='DELETE'))return J({err:'setup'},503);
  await setup(env);const email=await who(req,env,fx);if(!email)return J({err:'signin'},401);
  const body=async()=>{const t=await req.text();if(t.length>12000)return{};try{return JSON.parse(t)||{}}catch(e){return{}}};
  try{
    if(p==='/link'&&m==='DELETE'){await env.DB.batch(drop(env,email));return J({on:false})}
    if(p==='/link'&&m==='POST'){const b=await body(),sid=await signedIn(b.p,h['Access-Control-Allow-Origin'],b.s,fx);if(!sid)return J({err:'notsteam'},403);
      const l=await linkOf(env,email),now=Date.now();
      // The same Steam account again keeps its ticks. A different one starts clean.
      if(l&&l.sid===sid)await env.DB.prepare('UPDATE steam_link SET open=? WHERE email=?').bind(now,email).run();
      else await env.DB.batch([...drop(env,email),env.DB.prepare('INSERT INTO steam_link (email, sid, chk, open, hid, day, n) VALUES (?, ?, 0, ?, 0, ?, 0)').bind(email,sid,now,'')]);
      return J({on:true})}
    const l=await linkOf(env,email);if(!l)return J({on:false});const now=Date.now(),day=new Date(now).toISOString().slice(0,10);
    const ticked=async()=>{const r=(await env.DB.prepare('SELECT app, base FROM steam_game WHERE email=? ORDER BY app').bind(email).all()).results||[];return{apps:r.map(x=>+x.app),base:Object.fromEntries(r.map(x=>[x.app,+x.base||0]))}},apps=async()=>(await ticked()).apps;
    // What's new since the app last asked, up to the last check. Reads Steam's numbers too when that was a few minutes ago, so play it didn't show comes in.
    if(p==='/new'&&m==='GET'){if(now-l.open>36e5)await env.DB.prepare('UPDATE steam_link SET open=? WHERE email=?').bind(now,email).run();
      const n=l.papp?whole(l.pseen-l.pfrom):0;if(n)await env.DB.batch(stretch(env,[{e:email,a:l.papp,f:l.pfrom,s:l.pseen,m:n,na:l.papp,nf:l.pfrom+n*MIN,ns:l.pseen,c:null}]));
      if(now-l.chk>FRESH)await look(env,fx,[l]);
      const k=await linkOf(env,email)||l,r=(await env.DB.prepare('SELECT id, app, at, m, x FROM steam_new WHERE email=? ORDER BY id LIMIT 1000').bind(email).all()).results||[];
      return J({on:true,hid:!!k.hid,apps:await apps(),rows:r.map(x=>[x.id,x.app,x.at,x.m,x.x])})}
    // The app has saved these to the person's sheet.
    if(p==='/got'&&m==='POST'){const ids=((await body()).ids||[]).filter(Number.isInteger).slice(0,1000),q=[];
      for(let i=0;i<ids.length;i+=50){const c=ids.slice(i,i+50);q.push(env.DB.prepare(`DELETE FROM steam_new WHERE email=? AND id IN (${c.map(()=>'?').join(',')})`).bind(email,...c))}
      if(q.length)await env.DB.batch(q);return J({ok:1})}
    if(p==='/games'||p==='/tick'||p==='/ja'||p==='/art'){const n=l.day===day?l.n:0;if(n>=DAY_CALLS)return J({err:'day'},429);await env.DB.prepare('UPDATE steam_link SET day=?, n=? WHERE email=?').bind(day,n+1,email).run()}
    // Everything they can tick, straight from Steam and not kept. A game borrowed from family is only in the recent list.
    if(p==='/games'&&m==='GET'){const [o,r,w]=await Promise.all([owned(env,fx,l.sid),recent(env,fx,l.sid),people(env,fx,[l.sid]).catch(()=>[])]),g=new Map();
      for(const x of [...(o.games||[]),...(r.games||[])])if(x.name)g.set(+x.appid,[+x.appid,String(x.name).slice(0,160),mins(x),Math.round(+x.playtime_2weeks||0)]);
      const hid=hidden(r,o)||(!(o.games||[]).some(mins)&&!!(await env.DB.prepare('SELECT 1 FROM steam_game WHERE email=? AND total>0').bind(email).first()));if(!!l.hid!==hid)await env.DB.prepare('UPDATE steam_link SET hid=? WHERE email=?').bind(hid?1:0,email).run();
      return J({on:true,hid,name:String((w[0]||{}).personaname||'').slice(0,60),...await ticked(),games:[...g.values()].sort((a,b)=>b[3]-a[3]||b[2]-a[2]||a[1].localeCompare(b[1]))})}
    // Which of these games have Japanese (ja: 1, 0 or -1 for each), and which of them Japanese voices (vo). Asked by the app after /games, so the list still opens when this fails.
    if(p==='/ja'&&m==='POST'){const L=Object.entries(await japanese(env,fx,[...new Set([(await body()).apps].flat().filter(a=>Number.isInteger(a)&&a>0&&a<2**32))].slice(0,JA_MAX)));
      return J({on:true,ja:Object.fromEntries(L.map(([a,v])=>[a,Math.min(v,1)])),vo:L.filter(x=>x[1]===2).map(x=>+x[0])})}
    // The covers of these games. Asked by the app for games in Titles without one.
    if(p==='/art'&&m==='POST')return J({on:true,art:await art(env,fx,[...new Set([(await body()).apps].flat().filter(a=>Number.isInteger(a)&&a>0&&a<2**32))].slice(0,JA_ASK))});
    // Ticking notes Steam's number now, so only what's played from here on counts.
    if(p==='/tick'&&m==='POST'){const b=await body(),app=+b.app;if(!Number.isInteger(app)||app<1)return J({err:'app'},400);
      if(!b.on){await env.DB.batch([env.DB.prepare('DELETE FROM steam_game WHERE email=? AND app=?').bind(email,app),env.DB.prepare('DELETE FROM steam_new WHERE email=? AND app=?').bind(email,app),
        env.DB.prepare('UPDATE steam_link SET papp=0, pfrom=0, pseen=0 WHERE email=? AND papp=?').bind(email,app)]);return J({on:true,apps:await apps()})}
      if((await apps()).length>=MAX_GAMES)return J({err:'many'},400);
      const [o,r,w]=await Promise.all([owned(env,fx,l.sid),recent(env,fx,l.sid),people(env,fx,[l.sid]).catch(()=>null)]);if(hidden(r,o))return J({err:'hidden'},409);
      const all=[...(o.games||[]),...(r.games||[])].filter(x=>+x.appid===app);if(!all.length)return J({err:'app'},404);
      // Already in the game: minutes count from now. When Steam didn't say, it's taken as already playing.
      const t=Date.now(),into=!!(w&&w[0]&&+w[0].gameid===app);
      await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO steam_game (email, app, base, total, up, hold) VALUES (?, ?, ?, ?, ?, ?)').bind(email,app,...Array(2).fill(Math.max(...all.map(mins))),t,into||!w?2:1),
        ...(into?[env.DB.prepare('UPDATE steam_link SET papp=?, pfrom=?, pseen=? WHERE email=? AND papp=0').bind(app,t,t,email)]:[])]);return J({on:true,...await ticked()})}
  }catch(e){return J({err:e&&e.message==='steam'?'steam':'server'},e&&e.message==='steam'?502:500)}
  return J({err:'not found'},404)}

export default{fetch:(req,env)=>handle(req,env),scheduled:(ev,env,ctx)=>ctx.waitUntil(tick(env))};
