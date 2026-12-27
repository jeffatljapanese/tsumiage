// ---------- Guides ----------
// Jeff's study guides, shortened from his Discord. The text lives in src/guides/*.md and build.py turns it into GDT, in reading order.
// Each guide has a small card at the top of its section until it's read or closed, then a link at the bottom of that section, and a line on the Guides
// page (Stats, Learning stage; and the end of Settings). A guide never locks anything. The kana guide is the Kana tab's own intro (KINTRO in kana.js).
// Kept as {id: day read or closed} in -guides, synced as dev:guides.
const GDK=STORE+'-guides';
const GDS={kana:{jp:'かな'},srs:{jp:'復習'},kanji:{jp:'漢字'},daily:{jp:'文法'},mind:{jp:'心得'},listen:{jp:'聴く'},read:{jp:'読む'},mine:{jp:'採掘'},speak:{jp:'話す'}};
const gdSeen=()=>{try{const o=JSON.parse(localStorage.getItem(GDK));return o&&typeof o==='object'?o:{}}catch(e){return{}}};
function gdMark(id){const o=gdSeen();if(!o[id]){o[id]=key(today());try{localStorage.setItem(GDK,JSON.stringify(o))}catch(e){}}gdDraw()}
const gdAll=()=>[{id:'kana',t:'Kana',m:3},...GDT],gdOf=id=>gdAll().find(g=>g.id===id);
// The kana guide counts as read once kana is done, however the student got there.
const gdRead=(id,o=gdSeen())=>!!o[id]||(id==='kana'&&!!st.kana);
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
const gdHold=()=>{try{return !!tourOn||(localStorage.getItem(STORE+'-touroffer')==='1'&&!localStorage.getItem(STORE+'-tour'))}catch(e){return false}};
function gdDraw(){const o=gdSeen(),hold=gdHold();
  document.querySelectorAll('.gdslot').forEach(s=>{let id='';try{id=hold?'':GDW[s.dataset.gds](o)}catch(e){}if(s.dataset.on===id)return;s.dataset.on=id;const g=id&&gdOf(id);s.hidden=!g;
    s.innerHTML=g?`<section class="card gdcard" aria-label="Guide: ${esc(g.t)}"><div><span class="mute small">Guide · ${gdMins(g.m)}</span><b>${esc(g.t)}</b></div><button type="button" class="out" data-gdo="${id}">Read</button><button type="button" class="x" data-gdx="${id}" aria-label="Hide this guide">×</button></section>`:''});
  document.querySelectorAll('.gdfoot').forEach(f=>{const k=f.dataset.gdf,sl=document.querySelector(`.gdslot[data-gds="${k}"]`),ids=GDF[k].filter(id=>!sl||sl.dataset.on!==id);f.hidden=!ids.length||(k==='grammar'&&gV.v!=='home');if(f.dataset.ids===ids.join())return;f.dataset.ids=ids.join();
    f.innerHTML=(ids.length>1?'Guides':'Guide')+ids.map(id=>`<button type="button" class="linkbtn" data-gdo="${id}">${esc(gdOf(id).t)}</button>`).join('')})}
// Sheets, closed by ×, a tap outside, Escape or the phone's back button like the others. Closing puts the keyboard back where it was.
function gdSheet(html,click){const was=document.activeElement,r=lsheet(html,click,()=>{if(was&&was.isConnected&&was!==document.body)was.focus({preventScroll:true})}),s=r.el.querySelector('.lsheet');s.classList.add('gdsheet');s.tabIndex=-1;s.focus({preventScroll:true});return r}
function gdOpen(id,list){const g=gdOf(id);if(!g)return gdList();
  gdSheet(`<h3>${esc(g.t)}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small gdm">Guide · ${gdMins(g.m)}</p>
   <div class="gdtx${id==='kana'?' kintro':''}">${id==='kana'?KINTRO.map(f=>f()).join('').replace('<h3 class="knh">Kana</h3>',''):g.h}</div>
   <button type="button" class="prim gdend" data-close>Done</button>${list?'':'<button type="button" class="linkbtn gdall" data-gdl>All guides</button>'}`,
   (e,close)=>{if(e.target.closest('[data-gdl]')){close();gdList()}});
  gdMark(id);document.querySelectorAll('.gdrows').forEach(b=>b.innerHTML=gdRows())}
function gdRows(){const o=gdSeen(),nx=gdAll().find(g=>!gdRead(g.id,o));
  return gdAll().map(g=>{const rd=gdRead(g.id,o),n=g===nx;return`<button type="button" class="gdrow${n?' nx':''}" data-gdo="${g.id}"><i lang="ja" aria-hidden="true">${GDS[g.id].jp}</i><span>${esc(g.t)}</span><em class="mute small">${rd?'Read':n?'Next':''}</em></button>`}).join('')}
function gdList(){gdSheet(`<h3>Guides<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small gdm">Listed in the order you'll need them.</p><div class="gdrows">${gdRows()}</div>`,
  e=>{const b=e.target.closest('[data-gdo]');if(b){const id=b.dataset.gdo;gdOpen(id,true)}})}
document.addEventListener('click',e=>{const x=e.target.closest('[data-gdx]');if(x)return gdMark(x.dataset.gdx);const b=e.target.closest('[data-gdo]');if(b)gdOpen(b.dataset.gdo)});
