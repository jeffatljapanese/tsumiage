// ---------- Guides ----------
// Jeff's study guides, shortened from his Discord. The text lives in src/guides/*.md and build.py turns it into GDT, in reading order.
// Each guide has a small card at the top of its section until it's read or closed, then a link at the bottom of that section, and a line on the Guides
// page (Stats, Learning stage; and the end of Settings). A guide never locks anything. The kana guide is the Kana tab's own intro (KINTRO in kana.js).
// A guide opens in steps, one section at a time, and picks up where the student left it. Once they reach the last step it's read, and from then on it
// opens as one page, to look things up. Kept in -guides, synced as dev:guides: {id: day the card went away (read or closed), '@id': step they're on, or 'done'}.
// Before v540 opening a guide was enough to put its day in, so a day alone doesn't mean it was read.
const GDK=STORE+'-guides';
const GDS={kana:{jp:'かな'},srs:{jp:'復習'},kanji:{jp:'漢字'},daily:{jp:'文法'},mind:{jp:'心得'},listen:{jp:'聴く'},read:{jp:'読む'},mine:{jp:'採掘'},speak:{jp:'話す'}};
const gdSeen=()=>{try{const o=JSON.parse(localStorage.getItem(GDK));return o&&typeof o==='object'?o:{}}catch(e){return{}}};
function gdSet(f){const o=gdSeen(),was=JSON.stringify(o);f(o);const now=JSON.stringify(o);if(now!==was)try{localStorage.setItem(GDK,now)}catch(e){}gdDraw()}
const gdMark=id=>gdSet(o=>{o[id]=o[id]||key(today())});
const gdAll=()=>[{id:'kana',t:'Kana',m:3},...GDT],gdOf=id=>gdAll().find(g=>g.id===id);
// The kana guide counts as read once kana is done, however the student got there.
const gdRead=(id,o=gdSeen())=>o['@'+id]==='done'||(id==='kana'&&!!st.kana);
// A guide's steps: its sections, the opening lines with the first. A section of a few words goes with the one before it.
const gdSteps=id=>{if(id==='kana')return KINTRO.map((f,i)=>i?f():f().replace('<h3 class="knh">Kana</h3>',''));
  const p=gdOf(id).h.split(/(?=<h4>)/),a=[p.shift()];if(!a[0].startsWith('<h4>'))a[0]+=p.shift()||'';for(const x of p)if(x.replace(/<[^>]+>/g,' ').trim().split(/\s+/).length<20)a[a.length-1]+=x;else a.push(x);return a};
const gdAt=(id,n,o=gdSeen())=>Math.max(0,Math.min(n-1,+o['@'+id]||0));
const gdMins=m=>m+(m===1?' minute':' minutes');
// Which guide's card each section shows now, if any: one at a time, in reading order.
let gdReady=0;// words ready to mine, from mnDraw
const gdPast3=()=>{try{for(let l=3;l<=23;l++)if(gkCount(l)>=gkN(l))return true}catch(e){}return false};
const GDW={
  srs:o=>!st.kana?'':!o.srs?'srs':!o.kanji?(o.srs<key(today())?'kanji':''):!o.mine&&gdReady?'mine':'',
  grammar:o=>gV.v!=='home'||o.daily?'':'daily',
  shadow:o=>o.speak?'':'speak',
  read:o=>o.read?'':'read',
  watch:o=>o.listen?'':'listen',
  today:o=>o.mind||!gdPast3()?'':'mind'};
const GDF={srs:['srs','kanji','mine'],grammar:['daily'],shadow:['speak'],read:['read'],watch:['listen']};
// Setup and the tour come first, so a new student never sees a guide's card along with them.
const gdHold=()=>{try{return !!tourOn||!!tDue||(localStorage.getItem(STORE+'-touroffer')==='1'&&!localStorage.getItem(STORE+'-tour'))}catch(e){return false}};
function gdDraw(){const o=gdSeen(),hold=gdHold();
  document.querySelectorAll('.gdslot').forEach(s=>{let id='';try{id=hold?'':GDW[s.dataset.gds](o)}catch(e){}const g=id&&gdOf(id),n=g?gdSteps(id).length:0,at=g?gdAt(id,n,o):0;if(s.dataset.on===id&&s.dataset.at===String(at))return;s.dataset.on=id;s.dataset.at=at;s.hidden=!g;
    s.innerHTML=g?`<section class="card gdcard" aria-label="Guide: ${esc(g.t)}"><div><span class="mute small">Guide · ${at?`${at+1} of ${n}`:gdMins(g.m)}</span><b>${esc(g.t)}</b></div><button type="button" class="out" data-gdo="${id}">${at?'Continue':'Read'}</button><button type="button" class="x" data-gdx="${id}" aria-label="Hide this guide">×</button></section>`:''});
  document.querySelectorAll('.gdrows').forEach(b=>{const h=gdRows(o);if(b._h!==h){b._h=h;b.innerHTML=h}});
  document.querySelectorAll('.gdfoot').forEach(f=>{const k=f.dataset.gdf,sl=document.querySelector(`.gdslot[data-gds="${k}"]`),ids=GDF[k].filter(id=>!sl||sl.dataset.on!==id);f.hidden=!ids.length||(k==='grammar'&&gV.v!=='home');if(f.dataset.ids===ids.join())return;f.dataset.ids=ids.join();
    f.innerHTML=(ids.length>1?'Guides':'Guide')+ids.map(id=>`<button type="button" class="linkbtn" data-gdo="${id}">${esc(gdOf(id).t)}</button>`).join('')})}
// Sheets, closed by ×, a tap outside, Escape or the phone's back button like the others. Closing puts the keyboard back where it was.
function gdSheet(html,click){const was=document.activeElement,r=lsheet(html,click,()=>{if(was&&was.isConnected&&was!==document.body)was.focus({preventScroll:true})}),s=r.el.querySelector('.lsheet');s.classList.add('gdsheet');s.tabIndex=-1;s.focus({preventScroll:true});return r}
function gdOpen(id,list){const g=gdOf(id);if(!g)return gdList();
  const all=list?'':'<button type="button" class="linkbtn gdall" data-gdl>All guides</button>',P=gdSteps(id),n=P.length,kc=id==='kana'?' kintro':'';
  const head=`<h3>${esc(g.t)}<button class="x" data-close aria-label="Close">×</button></h3>`,toList=(e,close)=>{if(e.target.closest('[data-gdl]')){close();gdList();return true}};
  if(gdRead(id)){gdSheet(`${head}<p class="mute small gdm">Guide · ${gdMins(g.m)}</p><div class="gdtx${kc}">${P.join('')}</div><button type="button" class="prim gdend" data-close>Done</button>${all}`,toList);return gdMark(id)}
  let p=gdAt(id,n);
  const page=()=>`${head}<p class="mute small gdm">${p+1} of ${n}${p?'':' · '+gdMins(g.m)}</p><div class="kidots" aria-hidden="true">${P.map((_,j)=>`<i class="${j===p?'on':j<p?'ok':''}"></i>`).join('')}</div>
   <div class="gdtx${kc}">${P[p]}${p===n-1?all:''}</div>
   <div class="kinav gdnav">${p?'<button type="button" data-gdp="-1">Back</button>':'<span></span>'}${p<n-1?'<button type="button" class="prim" data-gdp="1">Next</button>':'<button type="button" class="prim" data-close>Done</button>'}</div>`;
  // Reaching the last step is what counts as read. The step is saved on every turn, so closing halfway loses nothing.
  const keep=()=>gdSet(o=>{if(p===n-1){o['@'+id]='done';o[id]=o[id]||key(today())}else if(p||o['@'+id])if(o['@'+id]!=='done')o['@'+id]=p});
  const go=d=>{if(!(p+d>=0&&p+d<n))return;p+=d;s.innerHTML=page();s.scrollTop=0;s.focus({preventScroll:true});keep()};
  const r=gdSheet(page(),(e,close)=>{if(toList(e,close))return;const b=e.target.closest('[data-gdp]');if(b)go(+b.dataset.gdp)}),s=r.el.querySelector('.lsheet');s.classList.add('gdstep');
  // The phone's back button goes back a step, like Back, and closes the guide on the first one.
  r.el._back=()=>p?(go(-1),true):false;r.el._deep=()=>p;keep()}
function gdRows(o=gdSeen()){const nx=gdAll().find(g=>!gdRead(g.id,o));
  return gdAll().map(g=>{const rd=gdRead(g.id,o),n=!!nx&&g.id===nx.id,at=rd?0:+o['@'+g.id]||0;return`<button type="button" class="gdrow${n?' nx':''}" data-gdo="${g.id}"><i lang="ja" aria-hidden="true">${GDS[g.id].jp}</i><span>${esc(g.t)}</span><em class="mute small">${rd?'Read':at?`${at+1} of ${gdSteps(g.id).length}`:n?'Next':''}</em></button>`}).join('')}
function gdList(){gdSheet(`<h3>Guides<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small gdm">Listed in the order you'll need them.</p><div class="gdrows">${gdRows()}</div>`,
  ()=>{})}
document.addEventListener('click',e=>{const x=e.target.closest('[data-gdx]');if(x)return gdMark(x.dataset.gdx);const b=e.target.closest('[data-gdo]');if(b)gdOpen(b.dataset.gdo,!!b.closest('.gdsheet'))});
