// ---------- Callouts, the longest run and the marks on the bar, in reviews ----------
// A run is cards remembered in a row in one sitting. Hard, Good and Easy count the same and the count is never shown while it's going, so there's
// nothing to gain from grading up. Again ends it without a word. New cards, Acquire, Blacklist and Pause neither count nor end it, and there's no time
// limit between cards. A callout never moves the card or waits for a tap. It stays COMS, over the answer and the next card too, until Again, Undo, Pause, a new
// callout or the results take it away. The card's timer stands still for the first COTM of it, until the answer shows (sTmAdd).
// Settings > Reviews: st.srs.co is 2 with sound (as new accounts start), 1 without, 0 off. The sounds are jingles, so Jingles off silences them too.
const COMS=3000,COTM=1500,COREV=3,coOn=()=>+sPref().co||0,coAt=n=>n===5||n===10||n>=20&&n%20===0,coSay=n=>n>=20?'無双！':n>=10?'絶好調！':'いい感じ！';
// リベンジ: a due card forgotten 3 or more times, remembered at the first due review after a miss. Reviews in between, while it's relearned, don't count.
function coRev(c,q0,r){if(q0.st!==2||(q0.lap||0)<COREV)return false;let l=null;for(const x of SR.revs.values())if(x.c===c.id&&x!==r&&!x.undone&&x.st!==1&&x.st!==3&&x.st!==0&&(!l||x.t>l.t))l=x;return!!l&&l.g===1}
// Called with each grade. What it gives back is what Undo needs (coUndo).
function coGrade(c,g,q0,r){const was=[sv.run,sv.top];sv.co=null;if(g===1)coOff();if(q0.st===0)return was;if(g===1){sv.run=0;return was}
  sv.run++;sv.top=Math.max(sv.top,sv.run);sv.co=coRev(c,q0,r)?{w:c.w}:coAt(sv.run)?{n:sv.run}:null;if(coOn()>1)jWake(sv.co?coJing(sv.co):'mark');return was}
const coJing=x=>x.w?'revenge':x.n>5?'run10':'run';
function coUndo(was){coOff();sv.co=null;sv.mkd=false;if(!was)return;[sv.run,sv.top]=was;if(sv.rs)runSave()}
function coOff(){clearTimeout(sv.cot);sv.cu=0;const e=$('srvCo');if(e){e.hidden=true;e.textContent=''}}
// The next card is up: the callout for the one just graded, over the empty top of it. On phones it moves up 9 px when the answer shows (.up, sShow), clear of the reading.
function coGo(){const x=sv.co,mk=sv.mkd,p=coOn();sv.co=null;sv.mkd=false;if(!sv.card){coOff();return}if(p>1&&(x||mk))jingle(x?coJing(x):'mark');if(!x||!p)return;coOff();
  const e=$('srvCo');e.innerHTML=x.w?`<b lang="ja">リベンジ！</b> <span lang="ja">${esc(x.w)}</span>`:`<span>${x.n} in a row</span> <b lang="ja">${coSay(x.n)}</b>`;e.className='srvco'+(x.w?' rv':x.n>=20?' l3':x.n>=10?' l2':'');e.hidden=false;
  sv.cu=performance.now()+COTM;sv.cot=setTimeout(()=>{if(sv)coOff()},COMS)}
// The marks: one every 10 cards, from 30 cards up, so a long set has stops on the way. With hundreds of cards they're further apart. They go by cards
// answered, whatever the grade. Missed cards come back, so the total can grow and the marks move a little.
const mkStep=n=>n<30?0:n<=200?10:n<=500?25:50;
function mkDraw(done,left){const e=$('srvMk'),n=done+left,s=mkStep(n);if(!e)return;const lit=s?Math.floor(done/s):0;if(s&&left&&sv.lit!=null&&lit>sv.lit)sv.mkd=true;sv.lit=lit;
  let h='';if(s)for(let i=s;i<n;i+=s)h+=`<u style="left:${(i/n*100).toFixed(2)}%"${i<=done?` class="on${sv.mkd&&i===lit*s?' nw':''}"`:''}></u>`;e.innerHTML=h}
// The longest run ever, as {length: the day}, a new entry each time the best goes up. It syncs like FANK does, entry by entry (DEV in sync.js), so of two
// devices' bests the higher one stands. sv.rs is the entry this sitting made: Undo, or a longer run in the same sitting, replaces it.
const RUNK=STORE+'-run',runTop=o=>Math.max(0,...Object.keys(o).map(Number).filter(n=>n>0));
function runSave(){const o=Object.assign({},devGet0('run')),was=JSON.stringify(o);if(sv.rs)delete o[sv.rs];const b=runTop(o);sv.rs=sv.top>=5&&sv.top>b?sv.top:0;if(sv.rs)o[sv.rs]=key(today());
  if(JSON.stringify(o)!==was)try{localStorage.setItem(RUNK,JSON.stringify(o))}catch(e){}return b}
// The line on the results. b: the best before this sitting.
function runSay(){if(sv.top<5){runSave();return''}const b=runSave();if(sv.rs&&b&&coOn()>1)jingle('best',calm?0:1.2);return`Longest run: ${sv.top}.${!b?'':sv.rs?' That’s a new best.':` Your best: ${b}.`}`}
