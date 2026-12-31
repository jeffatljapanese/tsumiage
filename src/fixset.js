// ---------- Fix settings: Jeff asks, the student says yes ----------
// From an open row of the class list, Jeff can ask to change whether a student knows kana, their known words and kanji, and which starter decks are on.
// Nothing else can be sent. Jeff's app never writes to a student's sheet: the ask waits on Tsumiage's Cloudflare Worker, one per student, and the student's
// own app picks it up with the leaderboard and class goal (lbLoad), after a sync, so what their other devices did is known. It shows the ask when nothing
// else is going on, and changes nothing until they tap Yes. An ask holds [what it was when Jeff looked, what it should be] for each setting. One the student
// has changed since stays theirs, and Jeff is told.
// The answer is kept in st.shc.fx as "ask:answer:settings kept", which syncs, so another device neither asks nor applies it again.
const FXD=['first','genki1','genki2'],FXK=['ka','w','k',...FXD],FXA=['yes','no','own','same','undo'],FXN={ka:'kana',w:'known words',k:'known kanji',first:'First kanji and vocab',genki1:'Genki I',genki2:'Genki II'};
// Only these settings, as whole numbers within limits, whatever comes in. The same as cleanFix in cloudflare/tsumiage.js.
function fxClean(f){const o={};if(f&&typeof f==='object')FXK.forEach(k=>{const a=f[k];if(!Array.isArray(a))return;const mx=k==='w'||k==='k'?1e5:1,n=a.slice(0,2).map(v=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=mx?v:null);if(n.length===2&&n[0]!=null&&n[1]!=null&&n[0]!==n[1])o[k]=n});return o}
// This student's settings now. A starter deck that was removed, or that the account never had, is left out.
function fxNow(){const off=new Set((st.srs||{}).dkx||[]),o={ka:st.kana?1:0,w:+st.words||0,k:+st.kanji||0};FXD.forEach(d=>{if(gkHas(d))o[d]=off.has(d)?0:1});return o}
// The part of it the summary doesn't have yet (cardX in share.js). kl: kana was finished or ticked on the Kana page, so it can't be taken back here. jx: Jiten sets the counts.
function fxSet(){const n=fxNow(),dk={};FXD.forEach(d=>{if(d in n)dk[d]=n[d]});return{ka:n.ka,kl:kGrad()||kAll()?1:0,jx:jxGet()?1:0,dk}}

// ----- the student's side -----
let fxN=null,fxT=0,fxSh=null,fxSkip='',fxP=Promise.resolve();
const fxDone=()=>String((st.shc||{}).fx||'').split(':');
function fxGot(j){const c=st.shc||{},f=j&&j.fix;fxN=null;
  if(c.on&&f&&/^\d+$/.test(f.id)){if(fxDone()[0]===f.id)fxPost();else fxN={id:f.id,f:fxClean(f.f)}}
  if(fxSh&&(!fxN||fxSh.id!==fxN.id)){const s=fxSh;fxSh=null;s.close()}
  fxAsk()}
// What the ask would still change (todo), and what the student has changed since Jeff looked (kept).
function fxLeft(f){const now=fxNow(),todo={},kept=[];Object.entries(f).forEach(([k,[was,to]])=>{if(now[k]===to)return;if(now[k]!==was||k==='ka'&&!to&&(kGrad()||kAll())||(k==='w'||k==='k')&&jxGet())kept.push(k);else todo[k]=to});return{todo,kept}}
function fxAsk(){clearTimeout(fxT);if(!fxN||fxSh||fxSkip===fxN.id)return;if(fxDone()[0]===fxN.id){fxN=null;return}
  if(document.hidden||bdBusy()||suBusy()||ls.get(SUK)==='0'&&!suUp){fxT=setTimeout(fxAsk,1500);return}
  const id=fxN.id,f=fxN.f,{todo,kept}=fxLeft(f);if(!Object.keys(todo).length)return fxSave(id,kept.length?'own':'same',kept);
  const sh=lsheet(`<h3>Jeff wants to fix your settings<button class="x" data-close aria-label="Close">×</button></h3><ul class="cslist">${fxSays(todo).map(([h,t])=>`<li><div><b>${esc(h)}</b><small class="mute">${esc(t)}</small></div></li>`).join('')}</ul>
    <p class="mute small" style="margin:12px 0 0">Your log, cards and reviews stay as they are.</p>
    <div class="obnav"><button type="button" id="fxNo">No thanks</button><button type="button" class="prim" id="fxYes">Yes, change it</button></div>`,(e,close)=>{const b=e.target.closest('#fxNo,#fxYes');if(!b)return;fxSh=null;close();
      // Answered on another device in the meantime.
      if(fxDone()[0]===id)return;if(b.id==='fxNo')return fxSave(id,'no',[]);
      const l=fxLeft(f);if(!Object.keys(l.todo).length)return fxSave(id,l.kept.length?'own':'same',l.kept);
      const back=fxApply(l.todo);fxSave(id,'yes',l.kept);banner('Settings changed.',false,['Undo',()=>{back();fxSave(id,'undo',[]);banner('Changed back.')}])},
    // Closed without an answer: it asks again the next time the app opens.
    ()=>{if(fxSh){fxSh=null;fxSkip=id}});
  fxSh={id,close:sh.close}}
// The lines of the ask: [setting, what happens].
function fxSays(t){const L=[],v=k=>(k==='w'?+st.words:+st.kanji)||0,n=x=>x.toLocaleString(),stg=st.noPath?null:STAGES[stageOf({kana:'ka'in t?t.ka:st.kana,words:t.w??st.words,kanji:t.k??st.kanji})];
  if('ka'in t)L.push(['Kana',(t.ka?'You can read it':"You're still learning it")+(stg?`, so you move to ${stg.n}`:'')]);
  if('w'in t)L.push(['Known words',`${n(v('w'))} → ${n(t.w)}`]);if('k'in t)L.push(['Known kanji',`${n(v('k'))} → ${n(t.k)}`]);
  [1,0].forEach(on=>{const d=FXD.filter(k=>t[k]===on);if(d.length)L.push([d.map(sDeckName).join(', '),'New cards turn '+(on?'on':'off')])});return L}
// Makes the change the way setup and Settings do, and gives back what puts it all back.
function fxApply(t){const was={ka:!!st.kana,w:+st.words||0,k:+st.kanji||0,dkx:(st.srs||{}).dkx,gw:(st.srs||{}).gw},dk=FXD.some(k=>k in t),s=Object.assign({},st.srs),off=new Set(s.dkx||[]);
  if('ka'in t)st.kana=!!t.ka;setCounts('w'in t?t.w:null,'k'in t?t.k:null);
  // First kanji and Genki I wait for kana (gw in starter.js). The ask says which decks to turn on, so the wait is over.
  const go=s.gw&&(t.ka===1||t.first===1);if(dk||go){FXD.forEach(k=>{if(k in t)t[k]?off.delete(k):off.add(k)});s.dkx=[...off];if(go)delete s.gw;st.srs=s}
  const draw=()=>{refresh();try{kanaNav()}catch(e){}srsChanged();gkSoon()};draw();
  return()=>{if('ka'in t)st.kana=was.ka;setCounts('w'in t?was.w:null,'k'in t?was.k:null);
    if(dk||go){const b=Object.assign({},st.srs,{dkx:was.dkx||[]});if(was.gw)b.gw=was.gw;st.srs=b}draw()}}
function fxSave(id,a,kept){fxN=null;const c=st.shc||{};c.fx=[id,a,kept.join()].join(':');st.shc=c;save();fxPost()}
// Offline, or if it fails: the Worker still has the ask, so the next time it comes back the answer goes again (fxGot).
function fxPost(){const [id,a,k]=fxDone();if(!id||!(st.shc||{}).on)return;fxP=fxP.then(()=>cloud('/fix',{method:'POST',body:JSON.stringify({id,a,kept:k?k.split(','):[]})})).catch(e=>console.warn('fix answer',e))}

// ----- Jeff's side, in an open row of the class list -----
const fxName=c=>lbFirst(c.n)||'this student';
function fxNorm(o){if(!o||typeof o!=='object'||!/^\d+$/.test(o.id))return null;return{id:String(o.id),f:fxClean(o.f),at:String(o.at||''),a:FXA.includes(o.a)?o.a:'',kept:(Array.isArray(o.kept)?o.kept:[]).filter(k=>FXK.includes(k))}}
const fxBtn=x=>x.c.x.set?`<button type="button" data-swf="${esc(x.e)}">Fix settings</button>`:'';
// How the last ask went. The Worker forgets it after 30 days.
function fxLine(x){const f=x.fix,n=esc(fxName(x.c));if(!f)return'';const kept=f.kept.map(k=>FXN[k]).join(' and '),
    t={'':`Waiting for ${n} to say yes or no.`,yes:`${n} said yes.`+(kept?` Their ${kept} stayed the same, since they changed it after you looked.`:''),no:`${n} said no thanks.`,own:`Nothing changed, since ${n} set it differently after you looked.`,same:'It was already set that way.',undo:`${n} said yes, then changed it back.`}[f.a];
  return`<p class="mute small" style="margin:12px 0 0">Settings: ${t}${f.a?'':` <button type="button" class="linkbtn" data-swfx="${esc(x.e)}">Take it back</button>`}</p>`}
async function fxSend(x,body){const j=await cloud('/class',{method:'POST',body:JSON.stringify(body)});x.fix=fxNorm(j.fix);swSave();swHtml='';swDraw(true)}
// Taps in the class list. True if it was one of these.
function fxTap(e){const u=e.target.closest('[data-swfx]'),b=u||e.target.closest('[data-swf]');if(!b)return false;const x=swRows.find(r=>r.e===(u?b.dataset.swfx:b.dataset.swf));if(!x)return true;
  if(!u){fxOpen(x);return true}
  b.disabled=true;fxSend(x,{unfix:x.e}).then(()=>swState('Taken back.')).catch(er=>{b.disabled=false;swState(er&&er.auth?'Reconnect to Google first.':"Couldn't take it back. Check your connection.")});return true}
function fxOpen(x){const c=x.c,S=c.x.set,now=Object.assign({ka:S.ka,w:c.w,k:c.k},S.dk),v=Object.assign({},now),wait=!!(x.fix&&!x.fix.a);if(wait)Object.entries(x.fix.f).forEach(([k,a])=>{if(k in v)v[k]=a[1]});
  const nm=esc(fxName(c)),ds=FXD.filter(d=>d in now),say0=`${nm} sees this the next time their app is open, and says yes or no.`;let busy=false;
  const sh=lsheet(`<h3>Fix ${nm}'s settings<button class="x" data-close aria-label="Close">×</button></h3>
    <b>Can read kana</b><div class="lopt i-suK" style="margin:6px 0 14px"><button type="button" data-ka="1">Yes</button><button type="button" data-ka="0"${S.kl?' disabled':''}>Not yet</button></div>
    <div class="lform2"><label>Known words<input id="fxW" data-nofocus inputmode="numeric" value="${v.w}"${S.jx?' disabled':''}></label><label>Known kanji<input id="fxK" data-nofocus inputmode="numeric" value="${v.k}"${S.jx?' disabled':''}></label></div>${S.jx?'<p class="mute small" style="margin:6px 0 0">These come from their Jiten account.</p>':''}
    ${ds.length?`<b style="display:block;margin-top:14px">New cards from</b>${ds.map(d=>`<label class="chkrow"><input type="checkbox" data-nofocus data-fxd="${d}"><span>${FXN[d]}</span></label>`).join('')}`:''}
    <p class="mute small" id="fxSt" role="status" style="margin:14px 0 0">${say0}</p>
    <div class="obnav"><button type="button" data-close>Cancel</button><button type="button" class="prim" id="fxGo">Send</button></div>`,async(e,close)=>{
      const k=e.target.closest('[data-ka]');if(k){const on=+k.dataset.ka;
        // Kana turns First kanji and Genki I on by itself in the app, so their ticks go along. He can untick them.
        if(on!==v.ka&&!now.ka)['first','genki1'].forEach(d=>{if(d in now)v[d]=on?1:now[d]});v.ka=on;return draw()}
      const d=e.target.closest('[data-fxd]');if(d&&d.dataset){v[d.dataset.fxd]=d.checked?1:0;return draw()}
      if(!e.target.closest('#fxGo')||busy)return;const f={},say=t=>{el('#fxSt').textContent=t};
      if(!S.jx)for(const [i,q] of [['#fxW','w'],['#fxK','k']]){const t=el(i).value.replace(/[,\s]/g,'')||'0';if(!/^\d{1,6}$/.test(t)||+t>1e5)return say('Type a number up to 100,000.');v[q]=+t}
      Object.keys(now).forEach(q=>{if(v[q]!==now[q])f[q]=[now[q],v[q]]});if(!Object.keys(f).length&&!wait)return say('Change something first.');
      busy=true;el('#fxGo').disabled=true;say('Sending…');
      try{if(!tokenOk())await requestToken(false);await fxSend(x,Object.keys(f).length?{fix:{email:x.e,f}}:{unfix:x.e});close()}
      catch(er){busy=false;el('#fxGo').disabled=false;say(er&&er.auth?'Reconnect to Google first.':"Couldn't send it. Check your connection.")}}),el=q=>sh.el.querySelector(q);
  function draw(){sh.el.querySelectorAll('[data-ka]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ka===v.ka));sh.el.querySelectorAll('[data-fxd]').forEach(b=>b.checked=!!v[b.dataset.fxd]);el('#fxSt').innerHTML=say0}draw()}
