// ---------- reading speed: characters and pages from the book and manga readers ----------
// Each time you read in the app's reader is one row in st.rs: [id, date, title, 'b' book or 'm' manga, seconds logging, characters, pages, pages with text].
// Rows sync to the Reading tab of the sheet. Speed is characters per minute of logged time, so breaks the reader paused for don't count.
const RS_MIN=60,RSKIP=3000;
// Speed only uses sessions of 5 minutes or more, and leaves out speeds no one reads at (skimming, or a volume marked read in one jump).
// Those sessions still count toward characters and time. Titles you leave out by hand are in st.rsHide.
const RS_SPD=300,RS_CAP={b:1000,m:600},rsHid=t=>(st.rsHide||[]).includes(t||'Untitled');
// Save the reader's running totals into this session's row. Rows start once a session has a minute of reading and some characters or pages.
function rsNote(o){if(!o||!o.sid||!o.meta)return;const rows=st.rs=st.rs||[],sec=Math.round(o.sec||0),ch=Math.round(o.chs!=null?o.chs:(o.ch||0)),pg=o.viewed?o.viewed.size:Math.round(o.pgA||0),tp=o.viewed?(o.tp||0):0;
  let r=rows.find(x=>x[0]===o.sid);if(!r){if(sec<RS_MIN||!(ch||pg))return;r=[o.sid,o.d0||key(today()),'',o.sid[0],0,0,0,0];rows.push(r)}
  const nv=[o.sid,r[1],String(o.meta.link||o.meta.title||o.meta.name||'').slice(0,120),r[3],sec,ch,pg,tp];if(JSON.stringify(nv)===JSON.stringify(r))return;r.splice(0,8,...nv);save();rgDraw()}
// A session counts toward speed if it ran a minute and has characters. Manga needs text on most pages, or pages that weren't scanned would drag it down.
const rsFast=r=>(+r[4]||0)>0&&(+r[5]||0)/((+r[4])/60)>(RS_CAP[r[3]]||RS_CAP.b);
const rsOk=r=>(+r[4]||0)>=RS_SPD&&(+r[5]||0)>0&&!rsFast(r)&&(r[3]!=='m'||!r[6]||r[7]/r[6]>=.6)&&!rsHid(r[2]);
const rsCpm=a=>{const s=a.reduce((p,r)=>p+(+r[4]||0),0);return s>=RS_MIN?Math.round(a.reduce((p,r)=>p+(+r[5]||0),0)/(s/60)):0};
const rsSum=(a,i)=>a.reduce((p,r)=>p+(+r[i]||0),0);
const rsSince=n=>{const d=today();d.setDate(d.getDate()-n+1);return key(d)};
// Progress tab card. Hidden until you've read in the app's reader.
function speedCard(){const c=$('rsCard');if(!c)return;const all=st.rs||[];c.hidden=!all.length;if(!all.length)return;
  const r30=all.filter(r=>r[1]>=rsSince(30)),sp=rsCpm(r30.filter(rsOk)),spAll=rsCpm(all.filter(rsOk)),n=v=>v?Math.round(v).toLocaleString():'–';
  $('rsFigs').innerHTML=[[n(sp),'Characters per minute, last 30 days'],[n(rsSum(r30,5)),'Characters read, last 30 days'],[n(rsSum(r30,6)),'Pages read, last 30 days'],[n(spAll),'Characters per minute, all time']]
    .map(([b,s])=>`<div class="fig1"><b>${b}</b><span>${s}</span></div>`).join('');
  const by=new Map();all.forEach(r=>{const t=r[2]||'Untitled';if(!by.has(t))by.set(t,[]);by.get(t).push(r)});
  const srt=[...by.entries()].sort((a,b)=>{const la=a[1].reduce((p,r)=>r[1]>p?r[1]:p,''),lb=b[1].reduce((p,r)=>r[1]>p?r[1]:p,'');return la<lb?1:la>lb?-1:0}),ts=srt.slice(0,8).concat(srt.slice(8).filter(([t])=>rsHid(t)));
  $('rsTSum').textContent=`By title (${ts.length})`;$('rsTitles').innerHTML=ts.map(([t,a])=>{const s=rsCpm(a.filter(rsOk)),pg=rsSum(a,6);
    const h=rsHid(t);return `<div class="rsrow"><b>${esc(t)}</b><span class="mute small">${h?'Left out of speed · ':s?s.toLocaleString()+' per minute · ':''}${rsSum(a,5).toLocaleString()} characters${pg?' · '+pg.toLocaleString()+' pages':''} · ${hm(rsSum(a,4)/60)}</span></div>`}).join('')}
// Leave a title out of reading speed, or count it again, from the title's ⋯ menu on the Titles tab. Synced with the sheet's Profile tab.
const rsHas=t=>(st.rs||[]).some(r=>(r[2]||'Untitled')===t);
function rsToggle(t){const h=new Set(st.rsHide||[]);h.has(t)?h.delete(t):h.add(t);st.rsHide=[...h];save();refresh();banner(h.has(t)?`${t} is left out of your reading speed.`:`${t} counts in your reading speed again.`)}
const rsOpt=t=>rsHid(t)?'<button data-o="rs">Count in reading speed<small>Its sessions count toward characters per minute again</small></button>':'<button data-o="rs">Leave out of reading speed<small>For a title with little text, or one you skimmed. Characters and time still count.</small></button>';
// Book sessions saved in this browser before reading speed synced, added once.
async function rsBackfill(){try{const ms=await rMetaAll();let n=0;for(const m of ms){if(m.rsMig)continue;(m.ses||[]).forEach((s,i)=>{const id='o'+fpHash(m.id)+'-'+i;
      if(s&&s[1]>=RS_MIN&&!(st.rs||[]).some(r=>r[0]===id)){(st.rs=st.rs||[]).push([id,s[0],String(m.link||m.title||m.name||'').slice(0,120),'b',Math.round(s[1]),Math.max(0,s[2]||0),0,0]);n++}});
    m.rsMig=1;await rMetaPut(m).catch(()=>{})}if(n)refresh()}catch(e){}}
setTimeout(rsBackfill,2000);
