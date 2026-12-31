// ---------- Add a title without leaving the player ----------
// What someone opens often isn't in Titles yet. Every player's and reader's title menu, and the timer's question (tAsk in main.js), can add it on the spot:
// - "Add 私をスキーに連れてって": a video file (or a book set to Reading only) is searched for by its file's name, in the background, with the search + Add uses.
//   Only a title with that very name counts, and it's added with a tap, never by itself.
// - "Search for a title": the usual search over the player, with the cleaned-up name filled in. The player comes back with the title picked.
// Either way the whole sitting counts toward the title, also the minutes already saved. Each name is searched for once and remembered in this browser,
// together with the title picked for it, so the next episode counts toward it without asking. No match, no answer or offline: the menu stays as it is.
// Articles (Wikipedia) and the picture books from Immersion aren't searched for.
const TFK=STORE+'-tfind',TF=new WeakMap(),TF_KEEP=300;
const tfAll=()=>{try{return JSON.parse(localStorage.getItem(TFK)||'{}')||{}}catch(e){return{}}};
function tfPut(k,o){const a=tfAll(),ks=Object.keys(a);a[k]=Object.assign(a[k]||{},o,{at:Date.now()});if(ks.length>TF_KEEP)ks.sort((x,y)=>a[x].at-a[y].at).slice(0,ks.length-TF_KEEP).forEach(x=>delete a[x]);try{localStorage.setItem(TFK,JSON.stringify(a))}catch(e){}}
const TF_EXT=/\.(mkv|mp4|m4v|webm|mov|avi|cbz|zip|epub)$/i,
  // Where a release's tags start (1080p, BluRay, x264): nothing after that is the title.
  TF_TAG=/[\s(]+(?:\d{3,4}[pi]|[48]k|uhd|blu-?ray|bd-?rip|br-?rip|web-?dl|web-?rip|hdtv|hd-?rip|dvd-?rip|dvd|remux|[xh] ?26[45]|hevc|avc|aac\S*|flac|ac3|dts\S*|10-?bit|hi10p?|dual[ -]audio|multi[ -]?subs?)(?![\p{L}\p{N}])[\s\S]*$/iu,
  TF_END=/[\s\-–_,(]+(?:ja|jpn?|japanese|eng?|english|subs?|subbed|raw|bd|web|nf|amzn|criterion|remastered|uncut|upscaled|digital|complete|batch)\)?$/i,
  TF_NO=/^(?:video|movie|film|vid|img|mov|dsc|output|download|untitled|recording|screen ?recording|new|test)[\s\d_\-()]*$/i;
// A file's name as a search: q the title, yr its year, ep it's an episode, sea its season (from 2), vol a book's volume, names what a match may be called.
function tfRead(name,k){let s=String(name||'').normalize('NFKC').replace(TF_EXT,'').replace(/_+/g,' ').trim();if(!/\s/.test(s)&&/[.]\S+[.]/.test(s))s=s.replace(/\.+/g,' ');
  s=tagless(s).replace(/\[((?:19|20)\d\d)\]/g,'($1)').replace(/^【([^】]*)】/,'$1 ').replace(/\s*(?:\[[^\]]*\]|【[^】]*】)/g,' ').trim();let ep=false,sea=0,vol=0,yr='';
  if(k==='video'){const e=s.match(/[\s\-–]*(?:\bS(\d{1,2})[ .]?E\d{1,3}(?!\d)|\b(\d{1,2})x\d{2,3}\b|第\s*\d{1,3}\s*話|#\s*\d{1,3}(?!\d)|\b(?:ep|episode)[ .]?\d{1,3}\b|\s-\s\d{1,3}(?:v\d)?(?=\s|\(|$))/i);if(e){ep=true;sea=+(e[1]||e[2]||0);s=s.slice(0,e.index)}
    s=s.replace(/[\s\-–(]*(?:\bS(?:eason ?)?0?(\d{1,2})\b|\b(\d)(?:nd|rd|th) season\b|第\s*(\d)\s*期|シーズン\s*(\d))\)?/i,(m,a,b,c,d,i)=>{if(!i)return m;ep=true;sea=+(a||b||c||d);return' '})}
  else{const t=fnName(nmTidy(s).replace(/\s*\([^)]*\)\s*$/g,''));if(isVolT(t)){vol=volOf(t)||0;s=rdSeries(t)}}
  {const y=[...s.matchAll(/([\s(])((?:19|20)\d\d)(?=[\s)]|$)/g)].filter(m=>m.index>0),m=y.filter(m=>m[1]==='(').pop()||y.pop();if(m){yr=m[2];s=s.slice(0,m.index)}}
  s=s.replace(TF_TAG,'');for(let i=0;i<6&&TF_END.test(s);i++)s=s.replace(TF_END,'');
  if(k==='video'&&(ep?/\s\d{1,3}$/:/\s(?:0\d{1,2}|[1-9]\d)$/).test(s)){ep=true;s=s.replace(/\s\d+$/,'')}
  // Another name in brackets, or after a dash. A Japanese name is the one to look for.
  const alt=[];s=s.replace(/\(([^)]*)(?:\)|$)/g,(m,x)=>{if(x.trim())alt.push(x.trim());return' '}).replace(/\s+/g,' ').replace(/^[\s\-–.,]+|[\s\-–.,]+$/g,'');
  const seg=s.split(/\s+[-–|/]\s+|[|/]/).map(x=>x.trim()).filter(Boolean),all=[...seg,...alt],ja=all.filter(x=>NM_JA.test(x)),q=ja.length&&ja.length<all.length?ja[0]:s;
  const ok=nmKey(q).length>1&&!/^\d+$/.test(nmKey(q))&&!noName(q)&&!TF_NO.test(q);return{q:ok?q:'',yr,ep,sea:sea>1?sea:0,vol,names:ok?[...new Set([q,...(k==='video'?[]:seg)])]:[]}}
// The one hit that is surely it, or null: its name is the file's name, and nothing else found has that name as another title or another kind.
const tfDig=s=>gmDig(gmNum(s)).filter(n=>n<1900||n>2100),tfTail=s=>{const m=gmNum(s).match(/(\d+)\D?$/);return m?+m[1]:null};
function tfBest(hits,p){const nm=h=>[h.t,...(h.names||[]),h.alt,h.mt].filter(Boolean),S=p.sea?[`${p.q} Season ${p.sea}`,`${p.q} ${p.sea}`,`${p.q} 第${p.sea}期`,p.q+' '+['','','2nd','3rd'][p.sea]+' Season'].map(nmKey):null;
  const same=h=>{if(S)return nm(h).some(n=>S.includes(nmKey(n)));if(p.names.some(q=>nm(h).some(n=>nmKey(n)===nmKey(q))))return true;
    // Found by its page's other names (n), or a letter off. The numbers have to agree: Dragon Quest isn't Dragon Quest II.
    if(!(h.n>2))return false;const d=tfDig(p.q),t=tfTail(h.t);return d.length?nm(h).some(n=>d.every(x=>tfDig(n).includes(x))):t==null||nm(h).some(n=>nmScore(p.q,[n])>2&&tfTail(n)==null)};
  const yrs=h=>(String(h.sub||'').match(/(?:19|20)\d\d/g)||[]).map(Number);
  let a=hits.filter(h=>h.t&&same(h)&&!(h.src==='Wikipedia'&&h.y==='Drama'&&/anime|manga/i.test(h.sub||''))&&(NM_JA.test(h.t)||h.src==='AniList'||!h.fo&&p.yr&&yrs(h).includes(+p.yr)));
  // Apple files anime under TV shows, so its word on the kind doesn't count when AniList has the same name.
  a=a.filter(h=>!(h.src==='Apple TV'&&a.some(o=>o.src!=='Apple TV'&&nmKey(o.t)===nmKey(h.t))));
  if(p.yr){const near=a.filter(h=>yrs(h).some(y=>Math.abs(y-p.yr)<2));a=near.length?near:a.filter(h=>!yrs(h).length)}
  if(a.some(h=>!h.fo))a=a.filter(h=>!h.fo);if(new Set(a.map(h=>nmKey(h.t)+h.y)).size!==1)return null;return a.find(h=>h.c&&!(p.vol&&h.one))||a[0]}
const tfSlim=h=>{const o={};for(const k of ['t','y','c','src','eps','vols','pages','one','series'])if(h[k])o[k]=h[k];return o};
// The title a hit goes under in Titles. One volume of a manga is a title of its own, as in + Add.
const tfOne=(h,p)=>h.y==='Manga'&&!h.one&&p&&p.vol>0,tfT=(h,p)=>tfOne(h,p)?`${h.t} ${p.vol}`:h.t;
const tfIs=(t,b)=>ttNames(b).some(n=>n===t||lnowKey(n).length>1&&lnowKey(n)===lnowKey(t));
// Adds it to Now, or picks up the one that's already in Titles. Gives back the title's name.
function tfAdd(h,p){const t=tfT(h,p),one=tfOne(h,p),was=st.bc.find(b=>!b.st&&tfIs(t,b))||st.bc.find(b=>tfIs(t,b));if(was){nlSet(was.t);if(was.st){delete was.st;banner(`Added ${was.t} to Titles.`)}refresh();return was.t}
  const u=one||h.one&&(h.pages||h.y==='Manga'||h.y==='Novel')?'pages':h.y==='Manga'||h.y==='Novel'&&h.series?'vols':defU(h.y),b={t,y:h.y,v:(one?p.pages:u==='pages'?h.pages:u==='eps'&&h.y!=='Podcast'?h.eps:u==='vols'?h.vols:0)||0,r:0};
  if(u!==defU(h.y))b.u=u;if(h.c)b.c=h.c;if(one)b.s=h.t;st.bc.unshift(b);nlSet(t);banner(`Added ${t} to Titles.`);refresh();return t}
// Minutes that are saved already move to another title. got: {session: minutes} (ssGot). Gives back where they are now.
function tfMove(got,o){const out={};for(const id in got||{}){const s=(st.ss||[]).find(x=>x[0]===id);if(!s)continue;const m=Math.min(got[id],s[4]),all=m===s[4],c=s[3],to={t:o.t||s[5],src:s[6],link:o.link,d:s[1],start:all?s[2]:0,end:s[8]};
    ssTake({[id]:m});ssLog(c,m,to);ssGot(out,ssPut)}refresh();return out}
// What one open thing knows. o: the player's or reader's own record (a WeakMap, so nothing of this is saved with it). kd: 'video', 'read', or ''
// for one with no name to go by. live(): it's still open. sel(): its menu. set(title): the player's part once a title is picked. link(): the one it counts for now. draw(): redraws its menu.
function tfOpen(o,x){const p=x.name?tfRead(x.name,x.kd):{q:'',names:[],vol:0};if(x.pages)p.pages=x.pages;const T={...x,p,m:null,no:false,key:p.q?`${x.kd}|${nmKey(p.q)}|${p.yr}|${p.sea}|${x.kd==='video'?+p.ep:p.vol}`:''};TF.set(o,T);T.draw();
  if(!x.kd||!T.key||x.link())return;const c=tfAll()[T.key]||{},b=c.p&&st.bc.find(b=>!b.st&&ttNames(b).includes(c.p));if(b)return x.set(b.t);T.no=c.p==='';
  if(c.h)return tfGot(T,c.h);if(c.no&&Date.now()-c.no<30*864e5||navigator.onLine===false||tfHad(T))return;
  const n=LK.n;ttSearch(p.q,x.kd==='video'?p.ep?'series':'movie':x.y==='Manga'?'manga':'book').then(r=>{const h=tfBest(r.hits,p);if(h)tfPut(T.key,{h:tfSlim(h)});else if(!r.bad&&LK.n===n)tfPut(T.key,{no:Date.now()});if(h)tfGot(T,tfSlim(h))}).catch(()=>{})}
// Finished before, under this name: it isn't offered again.
const TF_KD={video:['Movie','Anime','Drama'],read:['Manga','Novel','Graded reader']};
const tfFin=(T,t)=>st.finished.some(f=>TF_KD[T.kd].includes(f[1])&&(f[2]===t||lnowKey(f[2])===lnowKey(t))),tfHad=T=>T.p.names.some(q=>tfFin(T,tfT({t:q,y:T.y},T.p)));
// Found. One that's in Now already is picked, as a file named after it is, unless the menu was used. Otherwise it's offered. Titles go by
// their name, so one with the same name of another kind (the manga of an anime) isn't picked, and a second one isn't offered.
function tfGot(T,h){if(!T.live()||T.link()||T.used)return;const t=tfT(h,T.p),b=st.bc.find(b=>!b.st&&tfIs(t,b));if(b){if(!T.no&&KIND(b.y)===KIND(h.y))T.set(b.t);return}if(tfFin(T,t))return;T.m=h;tfDraw(T)}
// A menu that's open isn't changed under someone's finger: it waits until it closes or is opened again.
function tfDraw(T){const s=T.sel();if(!s)return;let open=false;try{open=s.matches(':open')}catch(e){open=document.activeElement===s}if(!open)return T.draw();
  const go=()=>{for(const k of ['blur','change','pointerdown'])s.removeEventListener(k,go);if(T.live())T.draw()};for(const k of ['blur','change','pointerdown'])s.addEventListener(k,go)}
// The two lines, under the menu's first one.
const tfOpts=o=>{const T=TF.get(o);return T?(T.m?`<option value="+tf">Add ${esc(tfT(T.m,T.p))}</option>`:'')+'<option value="+find">Search for a title</option>':''};
// A pick in the menu. True when it was one of the two lines.
function tfTap(o,v){const T=TF.get(o);if(!T)return false;T.used=true;const done=t=>{if(!T.live())return;T.m=null;if(T.key)tfPut(T.key,{p:t});T.set(t)};
  if(v==='+tf'&&T.m){done(tfAdd(T.m,T.p));return true}if(v!=='+find'){
    // Another title picked than the one remembered for this name: that one from now on, or none.
    if(T.key){const c=tfAll()[T.key];if(c&&(c.p||c.h)&&(!v||v[0]!=='+'))tfPut(T.key,{p:v})}return false}T.draw();const go=T.hold&&T.hold();tfFind(T.p,T.ty||(T.kd==='video'&&!T.p.ep?'movie':'all'),done,go);return true}
// The search, over whatever is open. then: runs when it closes, picked or not.
function tfFind(p,ty,done,then){libAddSearch({q:p.q,ty,then,pick:h=>done(typeof h==='string'?h:tfAdd(h,p))})}
// The book and manga readers. Books and manga with a title go into Titles when they're opened (rNowLink), so there the search is only for one set to Reading only.
// Articles aren't titles: nothing is offered for them.
const tfArt=m=>/^wp:/.test(m.id||''),tfRaw=m=>{const T=TF.get(m);return tfArt(m)||!!(T&&T.m)&&nmKey(tfT(T.m,T.p))===nmKey(m.title)};
function rTfOpen(o,wrap,y,opts,id,put){const m=o.meta,sel=()=>wrap.querySelector(id);if(m.at0||tfArt(m))return;
  tfOpen(m,{kd:m.tdk?'':'read',name:m.tdk?'':m.title||m.name,y,ty:y==='Manga'?'manga':'book',pages:y==='Manga'?m.pages:0,live:()=>wrap.isConnected,sel,link:()=>m.link,draw:()=>{sel().innerHTML=opts()},set(t){m.link=t;m.nolink=false;put(m).catch(()=>{});o.got=tfMove(o.got,{link:t});this.draw();opSave()}});}
