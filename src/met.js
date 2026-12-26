// ---------- Words you met ----------
// When you stop reading or watching, the line that says your time was saved also says how many words from your cards came up, and names three.
// It covers books, manga whose text the app has, and subtitle lines. Nothing shows while you read, and nothing is kept: it's about this sitting only.
// A word counts once a sitting, when it's on a page that counts as read: a paragraph you scrolled past (the ones the characters count is made of), a manga
// page that was up for 4 seconds, or a subtitle line that played, each with the timer going.
// Your cards here are the ones in your reviews: studied at least once, not acquired, suspended or blacklisted. Kanji cards and grammar words don't count.
const MT_MIN=3,MT_IN=new Set(['lrn','due','kn']);
// o: the open reader or player (rd, mg, yt, sc). The words are looked up in the background, so turning pages doesn't wait.
function mtRead(o,text){if(!o||!text||!/[ぁ-ゖァ-ヺ一-鿿]/.test(text))return;o.met=o.met||new Set();
  o.mq=(o.mq||Promise.resolve()).then(async()=>{await SR.ready;
    for(const [,s] of mnSentences(text)){const toks=await mnTok(s);for(const [i,[,,it]] of toks.entries()){const w=dView(it).w,c=wcCard(it.e[0],w);
      if(c&&!o.met.has(c.id)&&MT_IN.has(wcStat(c))&&mnClass(it.e,w)!=='g'&&!mnPiece(s,toks,i))o.met.add(c.id)}}}).catch(()=>{})}
// Book reader: the paragraphs from one place to another. The last screen counts when you've read your way to it (rd.mh), and not after a jump to the end.
function mtBook(a,b){if(rd&&b>a)mtRead(rd,rd.leaves.filter(el=>+el.dataset.c>=a&&+el.dataset.c<b).map(el=>mnText(el).t).join('\n'))}
// The line, as a promise of HTML, or '' when fewer than MT_MIN words came up. It names the ones with the shortest wait between reviews, so the newest to you.
function mtLine(o){return !o||!o.met?null:(o.mq||Promise.resolve()).then(()=>{const c=[...o.met].map(id=>SR.cards.get(id)).filter(c=>c&&!c.x&&c.w),n=c.length;if(n<MT_MIN)return'';
  const t=c.sort((a,b)=>(a.q.ivl||0)-(b.q.ivl||0)||b.a-a.a).slice(0,3).map(x=>`<span lang="ja" class="nw">${esc(x.w)}</span>`);
  return `You met ${n.toLocaleString()} words from your cards${n===3?':':', like'} ${t[0]}, ${t[1]} and ${t[2]}.`}).catch(()=>'')}
