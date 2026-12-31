// ---- Subtitles inside a video file (MKV or WebM) ----
// The browser plays the file but doesn't give out its subtitle tracks, so they're read here, a slice at a time: the file can be several GB.
// With an index of the subtitle lines (MKVToolNix and ffmpeg write one) only the lines themselves are read. Without one, the file is walked from
// start to end, stepping over the picture and sound, and the lines come in as they're found. Nothing read here is saved or synced.
const mkVal=(b,s,e)=>{let v=0;for(;s<e;s++)v=v*256+b[s];return v},mkStr=(b,s,e)=>new TextDecoder().decode(b.subarray(s,e)).replace(/\0+$/,'');
// One element's number, where its contents start and end. en is Infinity when the file doesn't say (a live recording).
function mkHead(b,o,at){let c=b[o],n=1;if(!c)return null;while(!(c&(0x80>>n-1)))n++;if(n>4||o+n>=b.length)return null;const id=mkVal(b,o,o+n);o+=n;c=b[o];if(!c)return null;let m=1;while(!(c&(0x80>>m-1)))m++;
  if(o+m>b.length)return null;let v=c&(0xff>>m),all=v===(0xff>>m);for(let i=1;i<m;i++){v=v*256+b[o+i];if(b[o+i]!==255)all=false}return{id,s:at+o+m,en:all?Infinity:at+o+m+v}}
function mkKids(b,s,e){const out=[];while(s<e-1){const x=mkHead(b,s,0);if(!x)break;x.en=Math.min(x.en,e);out.push(x);s=x.en}return out}
// A window on the file that moves along with what's asked for.
function mkWin(f,step){return{f,b:new Uint8Array(0),at:0,async get(p,n){n=Math.min(n,f.size-p);if(n<=0)return -1;
  if(p<this.at||p+n>this.at+this.b.length){this.b=new Uint8Array(await f.slice(p,Math.min(f.size,p+Math.max(n,step))).arrayBuffer());this.at=p}return p-this.at},
  async head(p){const o=await this.get(p,12);return o<0?null:mkHead(this.b,o,this.at)},
  async all(x){if(!(x.en-x.s<16e6))return null;const o=await this.get(x.s,x.en-x.s);return o<0?null:this.b.slice(o,o+x.en-x.s)}}}
const MKT={'S_TEXT/UTF8':'srt','S_TEXT/ASCII':'srt','S_TEXT/ASS':'ass','S_TEXT/SSA':'ass',S_ASS:'ass',S_SSA:'ass','S_TEXT/WEBVTT':'vtt'};
// The subtitle tracks, or null when the file isn't MKV or WebM. kind: srt, ass, vtt or fvtt (lines of text), pic (pictures of text), no (can't be read here).
async function mkOpen(f){const R=mkWin(f,65536);let x=await R.head(0);if(!x||x.id!==0x1A45DFA3)return null;x=await R.head(x.en);while(x&&(x.id===0xEC||x.id===0xBF))x=await R.head(x.en);if(!x||x.id!==0x18538067)return null;
  const S=x.s,M={f,S,sc:1e6,tr:[],first:0,ix:null},seek=new Map(),seen=new Set();
  const take=async x=>{if(seen.has(x.s))return;seen.add(x.s);const b=await R.all(x);if(!b)return;const K=mkKids(b,0,b.length);
    if(x.id===0x114D9B74)for(const k of K){if(k.id!==0x4DBB)continue;const y=mkKids(b,k.s,k.en),i=y.find(z=>z.id===0x53AB),p=y.find(z=>z.id===0x53AC);if(i&&p)seek.set(mkVal(b,i.s,i.en)+(seek.has(mkVal(b,i.s,i.en))?'b':''),S+mkVal(b,p.s,p.en))}
    else if(x.id===0x1549A966){const k=K.find(z=>z.id===0x2AD7B1);if(k)M.sc=mkVal(b,k.s,k.en)||1e6}
    else if(x.id===0x1654AE6B)M.tr=K.filter(k=>k.id===0xAE).map(k=>mkTrack(b,mkKids(b,k.s,k.en))).filter(Boolean)};
  for(let i=0,p=S;i<300;i++){x=await R.head(p);if(!x)break;if(x.id===0x1F43B675){M.first=p;break}if(x.id===0x1C53BB6B)M.ix=x;else if(x.id===0x114D9B74||x.id===0x1549A966||x.id===0x1654AE6B)await take(x);if(x.en===Infinity)break;p=x.en}
  // Parts kept at the end of the file. A first list can point to a second one.
  for(const id of [0x114D9B74,0x1549A966,0x1654AE6B,0x1C53BB6B])for(const k of [id+'',id+'b']){const p=seek.get(k);if(!p)continue;x=await R.head(p);if(!x||x.id!==id)continue;if(id===0x1C53BB6B)M.ix=M.ix||x;else await take(x)}
  return M}
function mkTrack(b,K){const g=id=>K.find(z=>z.id===id),n=(id,d)=>{const k=g(id);return k?mkVal(b,k.s,k.en):d},t=id=>{const k=g(id);return k?mkStr(b,k.s,k.en):''};if(n(0x83,0)!==17&&!/^(S_|D_WEBVTT)/.test(t(0x86)))return null;
  const c=t(0x86),o={n:n(0xD7,0),lang:t(0x22B59D)||t(0x22B59C),name:t(0x536E),def:n(0x88,1),forced:n(0x55AA,0),hi:n(0x55AB,0),comm:n(0x55AF,0),z:0,pre:null,cues:[],
    kind:MKT[c]||(/^D_WEBVTT/.test(c)?/SUBTITLES|CAPTIONS/.test(c)?'fvtt':'no':/PGS|VOBSUB|DVBSUB|IMAGE/.test(c)?'pic':'no')};
  const e=g(0x6D80);if(e)for(const k of mkKids(b,e.s,e.en)){const y=mkKids(b,k.s,k.en),v=(id,d)=>{const q=y.find(z=>z.id===id);return q?mkVal(b,q.s,q.en):d};if(!(v(0x5032,1)&1))continue;const q=y.find(z=>z.id===0x5034);
    if(v(0x5033,0)||!q||o.z||o.pre){o.kind='no';continue}const w=mkKids(b,q.s,q.en),a=w.find(z=>z.id===0x4254),h=w.find(z=>z.id===0x4255),al=a?mkVal(b,a.s,a.en):0;
    if(al===0)o.z=1;else if(al===3)o.pre=h?b.slice(h.s,h.en):null;else o.kind='no'}
  return o}
// One block's track, time and bytes, when it's a track that's wanted.
function mkBlock(b,x,ct,want){let s=x.s,e=x.en,dur=null;if(x.id===0xA0){const K=mkKids(b,s,e),k=K.find(z=>z.id===0xA1),d=K.find(z=>z.id===0x9B);if(!k)return null;s=k.s;e=k.en;if(d)dur=mkVal(b,d.s,d.en)}
  const h=mkTrk(b,s);if(!h||!want.has(h[0]))return null;s=h[1];const r=(b[s]<<24>>16)|b[s+1];if(b[s+2]&6)return null;return{n:h[0],t:ct==null?null:ct+r,r,d:dur,b:b.slice(s+3,e)}}
function mkTrk(b,s){const c=b[s];if(!c)return null;let m=1;while(!(c&(0x80>>m-1)))m++;let v=c&(0xff>>m);for(let i=1;i<m;i++)v=v*256+b[s+i];return[v,s+m]}
// The lines of the tracks asked for, put in each track's cues, in order. up() is called as they come in. alive() false stops it.
async function mkRead(M,tr,o){const want=new Map(tr.map(t=>[t.n,t])),raw=new Map(tr.map(t=>[t.n,[]])),had=new Set();let last=performance.now(),nw=false;
  const add=async(p,x)=>{if(!x||had.has(p))return;had.add(p);const t=want.get(x.n);let b=x.b;if(t.pre){const q=new Uint8Array(t.pre.length+b.length);q.set(t.pre);q.set(b,t.pre.length);b=q}
    if(t.z)try{b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}catch(e){return}
    const c=mkLine(t.kind,mkStr(b,0,b.length));if(!c)return;c.s=x.t*M.sc/1e9;c.e=x.d?c.s+x.d*M.sc/1e9:0;raw.get(x.n).push(c);nw=true};
  const put=()=>{if(!nw)return;nw=false;for(const t of tr)t.cues=subTidy(raw.get(t.n))},show=()=>{if(performance.now()-last<400)return;last=performance.now();put();o.up()};
  const ix=await mkIndex(M,want);
  if(ix){const hd=new Map(),cl=p=>{if(!hd.has(p))hd.set(p,M.f.slice(p,p+16).arrayBuffer().then(a=>mkHead(new Uint8Array(a),0,p)));return hd.get(p)};let i=0;
    const one=async()=>{while(i<ix.length&&o.alive()){const q=ix[i++],c=await cl(q.c);if(!c||c.id!==0x1F43B675)continue;const at=c.s+q.r;let b=new Uint8Array(await M.f.slice(at,at+8192).arrayBuffer()),x=mkHead(b,0,0);if(!x||x.id!==0xA0&&x.id!==0xA3)continue;
      if(x.en>b.length){if(x.en>4e6)continue;b=new Uint8Array(await M.f.slice(at,at+x.en).arrayBuffer())}
      const k=mkBlock(b,x,null,want);if(!k)continue;const ct=q.t-k.r;k.t=q.t;await add(at,k);
      // An index names one line for each moment, so lines that start together are looked for right after it.
      for(let s=x.en;s<b.length-12;s=x.en){x=mkHead(b,s,0);if(!x||x.id!==0xA0&&x.id!==0xA3||x.en>b.length)break;await add(at+s,mkBlock(b,x,ct,want))}show()}};
    await Promise.all(Array.from({length:8},one))}
  else if(M.first){const R=mkWin(M.f,4194304);let p=M.first,ct=0,x;while(o.alive()&&(x=await R.head(p))){
      if(x.id===0x1F43B675||x.id===0x18538067){p=x.s;continue}
      if(x.id===0xE7){const i=await R.get(x.s,x.en-x.s);ct=mkVal(R.b,i,i+x.en-x.s)}
      else if((x.id===0xA3||x.id===0xA0)&&x.en-x.s<4e6){let i=await R.get(x.s,Math.min(40,x.en-x.s)),s=i;const y=x.id===0xA0?mkHead(R.b,i,0):null,h=y&&y.id!==0xA1?[0]:mkTrk(R.b,y?y.s:s);
        if(h&&(want.has(h[0])||h[0]===0)){i=await R.get(x.s,x.en-x.s);await add(p,mkBlock(R.b,{id:x.id,s:i,en:i+x.en-x.s},ct,want))}}
      if(x.en===Infinity)break;p=x.en;if(p>=R.at+R.b.length){show();while(o.alive()&&o.busy())await new Promise(r=>setTimeout(r,200))}}}
  if(o.alive()){put();tr.forEach(t=>{t.done=true});o.up()}}
// Where each line of these tracks is, or null when the index leaves any of the tracks out or doesn't give the exact place.
async function mkIndex(M,want){if(!M.ix)return null;const b=await mkWin(M.f,65536).all(M.ix);if(!b)return null;const out=[],has=new Set();
  for(const c of mkKids(b,0,b.length)){if(c.id!==0xBB)continue;const K=mkKids(b,c.s,c.en),t=K.find(k=>k.id===0xB3);if(!t)continue;
    for(const k of K){if(k.id!==0xB7)continue;let n=0,cp=null,r=null;for(const y of mkKids(b,k.s,k.en)){const v=mkVal(b,y.s,y.en);if(y.id===0xF7)n=v;else if(y.id===0xF1)cp=v;else if(y.id===0xF0)r=v}
      if(!want.has(n))continue;if(cp==null||r==null)return null;has.add(n);out.push({t:mkVal(b,t.s,t.en),c:M.S+cp,r})}}
  return[...want.keys()].every(n=>has.has(n))?out:null}
// x marks a line that isn't speech (a sign, a song, a title), going by its style.
const SUBSIGN=/(^|[^a-z])(signs?|ts|typeset\w*|karaoke|romaji|op|ed|opening|ending|songs?|lyrics|titles?|credits?)([^a-z]|$)/i,SUBRUBI=/rub[iy]|furi/i;
const subTxt=t=>t.replace(/\r/g,'').replace(/<[^>]+>/g,'').replace(/\{\\[^}]*\}/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&(nbsp|lrm|rlm);/g,' ').trim();
function mkLine(kind,t){if(kind==='ass'){const f=t.split(',');if(f.length<9||SUBRUBI.test(f[2]))return null;const s=f.slice(8).join(',');if(/\\p[1-9]/.test(s))return null;const y=/\\pos\([^,]*,\s*([\d.]+)/.exec(s);
    t=s.replace(/\{[^}]*\}/g,'').replace(/\\N/gi,'\n').replace(/\\h/g,' ').trim();return t?{t,x:SUBSIGN.test(f[2])?1:0,y:y?+y[1]:0}:null}
  if(kind==='fvtt')t=t.replace(/\r/g,'').split('\n').slice(2).join('\n');t=subTxt(t);return t?{t}:null}
// In order, with lines that show at the same moment as one, and one line drawn many times over (an effect) as one. A line with no end stays until the next.
function subTidy(L){const talk=L.filter(c=>!c.x);if(talk.length>=20)L=talk;const a=L.slice().sort((p,q)=>p.s-q.s||(p.y||0)-(q.y||0)),out=[];let l=null;
  for(let i=0;i<a.length;i++){const c=a[i];let e=c.e;if(!e){let j=i+1;while(j<a.length&&a[j].s<=c.s)j++;e=Math.min(c.s+5,j<a.length?a[j].s:1/0)}
    if(l&&c.t===l.t&&c.s<=l.e+.05){l.e=Math.max(l.e,e);continue}
    if(l&&Math.abs(c.s-l.s)<.02&&Math.abs(e-l.e)<.02){if(!l.t.split('\n').includes(c.t))l.t+='\n'+c.t;continue}
    out.push(l={s:c.s,e,t:c.t})}
  return out}
// What the lines are written in: 'ja' (kana in at least 2 lines of 5), 'en' (our letters), or 'x' (something else). '' with too few lines to say.
function subLang(L){if(!L||!L.length)return'';const st=Math.max(1,Math.floor(L.length/300));let n=0,j=0,r=0;for(let i=0;i<L.length;i+=st){n++;if(/[ぁ-ゖァ-ヺ]/.test(L[i].t))j++;else if(/[a-z]{2}/i.test(L[i].t))r++}return j>=n*.4?'ja':r>=n*.4?'en':n>2?'x':''}
// A subtitle file's text. Older Japanese files are Shift JIS, and some are UTF-16.
async function subText(f){const b=new Uint8Array(await f.arrayBuffer()),d=(k,x)=>new TextDecoder(k,x).decode(b);if(b[0]===255&&b[1]===254)return d('utf-16le');if(b[0]===254&&b[1]===255)return d('utf-16be');
  try{return d('utf-8',{fatal:true})}catch(e){const t=d('shift_jis');return (t.match(/[ぁ-ゖ]/g)||[]).length>20?t:d('windows-1252')}}
