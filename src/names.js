// ---------- Names ----------
// People's names and place names, from JMnedict (dict/jmnames.json, made by tools/jmnames.py), laid over the word split (mnTok): 上田さん is a
// surname, not a very fertile rice field. The list holds the common names and each one's usual readings, most used first.
// Whether a spelling is a name here is a sum of learned weights (JNW): how often that spelling is a name at all (its prior), and what stands around
// it (さん, a second name, a particle, a kanji it touches). tools/names/ has how they were learned. No rules for single names.
// A name stands in the split like a word from the dictionary (nm: 1 on the item), so the popup, word colors, mining, the score and card furigana agree on it. Names aren't
// counted, colored or offered for mining, but + Add works. Their ids start at JNQ, past every JMdict id.
const JNQ=5e9,JNV='3',JNK=[[1,'surname'],[2,'given name'],[4,'place name'],[8,'full name'],[16,'name']],JN={m:null,f:new Map(),p:null,c:new Map(),cast:new Map(),e:new Map()};
function jnLoad(){return JN.p||(JN.p=(async()=>{let d=null;try{const v=await dIdb('readonly',o=>o.get('names'));if(v&&v.v===JNV)d=v.d}catch(e){}
  if(!d){const r=await fetch('dict/jmnames.json',{cache:'no-cache'});if(!r.ok)throw new Error('names '+r.status);const j=await r.json();d={n:j.n,f:j.f||''};dIdb('readwrite',o=>o.put({v:JNV,d},'names')).catch(()=>{})}
  const m=new Map();for(const l of d.n.split('\n')){const i=l.search(/[0-9a-z]/);m.set(l.slice(0,i),l.slice(i))}
  for(const l of d.f.split('\n')){const [a,...g]=l.split(' '),[s,x='']=a.split(':');for(const y of g){const [b,z='']=y.split('=');JN.f.set(s+b,[s.length,x,z])}}
  // 日本 is a surname too (やまと), but in a text it's Japan. It's the one very common word that was read as a name nearly everywhere.
  m.delete('日本');JN.m=m;JN.c.clear();return m})().catch(e=>{JN.p=null;throw e}))}
// Waits up to 2.5 seconds, once, then not again for half a minute, like jtSoon.
const jnSoon=()=>JN.m?0:JN.w||(JN.w=Promise.race([jnLoad().catch(()=>{}),new Promise(r=>setTimeout(r,2500))]).then(()=>{setTimeout(()=>{JN.w=null},3e4)}));
// A name in an old form of its kanji (宮﨑, 髙橋) that the list has only in the usual one.
const JNO2='﨑崎髙高濵浜德徳瀨瀬淸清靑青靜静橫横邉辺邊辺',jnNow=w=>[...w.normalize('NFC')].map(c=>{const i=JNO2.indexOf(c);return i>=0&&i%2===0?JNO2[i+1]:c}).join('');
// The full names JMnedict has, wherever one stands in a sentence between words: [start, length, [length of the surname, its reading, the given name's]], '' for the usual reading.
function jnFolk(s,T){const n=s.length,in_=new Uint8Array(n+1),one=new Set();for(const [p,l] of T){for(let k=p+1;k<p+l;k++)in_[k]=1;one.add(p+','+l)}
  const out=[];for(let a=0;a<n-1;a++){const t=jnT(s[a]);if(t!=='C'&&t!=='H'&&t!=='K')continue;for(let l=Math.min(9,n-a);l>1;l--){const w=s.substr(a,l),x=JN.f.get(w)||JN.f.get(jnNow(w));if(!x)continue;
    // Not where it's a word itself, or where a word goes on past it (小林一家). Two kanji have to stand clear of others.
    const b=a+l;if(in_[a]&&jnT(s[a-1])!=='H'||l<4&&t!=='C'&&in_[a]||one.has(a+','+l)||in_[b]&&jnT(s[b-1])==='C'&&jnT(s[b])==='C'||l<3&&(in_[b]||jnT(s[a-1])==='C'||jnT(s[b])==='C'&&!JNH.test(s.slice(b))))continue;if(jnT(s[b-1])!=='C'&&in_[b])continue;out.push([a,l,x]);break}}return out}
// The list's entry for a spelling: p how likely it is to be a name at all, k its kinds (JNK added up), r its readings as [kinds, reading], g English for a katakana name.
function jnGet(w){if(!JN.m)return null;let x=JN.c.get(w);if(x!==undefined)return x;const l=JN.m.get(w)||JN.m.get(jnNow(w));if(!l)x=null;else{x={p:parseInt(l[0],36)/3-6,k:0,r:[],g:''};const g=l.indexOf('=');
    if(g>0){x.r=[[+l[1],w]];x.g=l.slice(g+1)}else for(const y of l.slice(1).matchAll(/(\d)([^\d]+)/g))x.r.push([+y[1],y[2]]);for(const y of x.r)x.k|=y[0]}
  if(JN.c.size>2e4)JN.c.clear();JN.c.set(w,x);return x}
const jnT=c=>!c?'^':/[\u3400-\u4dbf\u4e00-\u9fff々〆ヶ豈-﫿]/.test(c)?'C':/[ァ-ヺー]/.test(c)?'K':/[ぁ-ゖ]/.test(c)?'H':/[0-9０-９]/.test(c)?'D':/[。！？!?…‥]/.test(c)?'.':/[、，,]/.test(c)?',':c==='・'||c==='＝'||c==='='?'・':/[「『（(【〈《“"]/.test(c)?'(':/[」』）)】〉》”]/.test(c)?')':'P';
const JNS=/^(さん|ちゃん|くん|さま|たん|ちん|っち|どの|はん|チャン|サン|クン)/,JNH=/^(様|君|氏|殿|嬢|兄|姉|姐|卿|夫人|夫妻|先生|先輩|教授|博士|選手|監督|部長|課長|係長|社長|会長|店長|組長|班長|隊長|団長|院長|校長|議員|大臣|首相|知事|巡査|刑事|警部|検事|少佐|大佐|大尉|中尉|少尉|軍曹|王子|姫)/,
  // Only people are called these, so a rare name counts for more before them (海くん).
  JNC=/^(くん|ちゃん|君(?![\u3400-\u9fff]))/,JNP=/^([都道府県市区町村郡駅港湾線橋川山湖寺島]|地方|大学|空港|温泉|高校|公園|神社|方面|行き|出身)/;
// The names that could stand in a sentence, with what speaks for and against each, as [start, length, the list's entry, features].
// T: the split, as [start, length, group, Jiten rank, conjugated or not]. at: a name's entry, by spelling.
function jnCand(s,T,at,cast){const n=s.length,own=new Int16Array(n).fill(-1),C=[],by=new Map();T.forEach(([p,l],i)=>own.fill(i,p,p+l));
  for(let a=0;a<n;a++){const t=jnT(s[a]);if(t!=='C'&&t!=='K')continue;if(t==='K'&&jnT(s[a-1])==='K')continue;
    for(let b=a+1;b<=n&&b-a<=7;b++){const u=jnT(s[b-1]);if(t==='K'?u!=='K':u!=='C'&&!/[ケノツ]/.test(s[b-1]))break;if(t==='K'&&jnT(s[b])==='K')continue;const w=s.slice(a,b),e=at(w);if(e){const c=[a,b-a,e,[],e.k&3&&JNC.test(s.slice(b))?Math.max(e.p,s[b]==='君'?-1:0):e.p];C.push(c);by.set(a+','+b,c)}}}
  for(const c of C){const [a,L,e,f]=c,b=a+L,r=s.slice(b),A=s[a-1],B=s[b],K=e.k;
    f.push('L'+Math.min(L,4)+(jnT(s[a])==='K'?'k':''));
    // How the split read it: one word (by how common it is), pieces, or nothing the dictionary has.
    const i=own[a],j=own[b-1],cl=i>=0&&T[i][0]<a,cr=j>=0&&T[j][0]+T[j][1]>b;
    if(cl)f.push('cl');if(cr)f.push('cr'+(/^.[さちく]/.test(s.slice(b-1))?'s':''));
    if(!cl&&!cr){if(i>=0&&i===j)f.push('w'+T[i][2],'j'+(T[i][3]?Math.min(9,Math.floor(Math.log2(T[i][3]/125+1))):10),L<2?'w1':'w2');else{let u=0;for(let k=a;k<b;k++)if(own[k]<0)u++;f.push(u===L?'un':u?'um':'mu')}}
    // After it.
    const h=JNS.test(r)?'hs':JNH.test(r)?'hh':'';if(h)f.push(h,h+(K&3?'n':'p'));if(K&3&&/^さん/.test(r))f.push('hさ'+Math.max(-6,Math.min(0,Math.round(e.p/2)*2)));
    if(K&4&&JNP.test(r))f.push('pl');const tb=jnT(B);f.push(tb==='H'||tb===','||tb==='.'?'r'+B:'r'+tb);
    const y=own[b]>=0&&T[own[b]][0]===b?T[own[b]]:null;if(y)f.push('R'+y[2]);else if(tb==='C')f.push('Ru');
    // Before it.
    const ta=jnT(A);if((ta==='^'||ta==='('||ta==='.')&&tb!=='C'&&tb!=='K')f.push('^'+(tb==='H'?B:tb),'^'+(tb==='H'?B:tb)+(L<2?1:2));f.push(ta==='H'||ta===','?'l'+A:'l'+ta);const x=own[a-1];if(a&&x>=0&&T[x][0]+T[x][1]===a)f.push('l_'+T[x][2]);else if(ta==='C')f.push('lu');
    // A name right beside it: a surname before a given name.
    let q=-9,z=-9;if(K&1)for(let k=b+1;k<=b+4;k++){const o=by.get(b+','+k);if(o&&o[2].k&2)q=Math.max(q,o[2].p-(jnT(s[k])==='C'&&!JNH.test(s.slice(k))?2:0))}
    if(K&2)for(let k=a-1;k>=a-4;k--){const o=by.get(k+','+a);if(o&&o[2].k&1)z=Math.max(z,o[2].p-(jnT(s[k-1])==='C'?2:0))}
    if(q>-9)f.push('g'+Math.max(-3,Math.min(3,Math.round(q))));if(z>-9)f.push('s'+Math.max(-3,Math.min(3,Math.round(z))));
    if(cast&&cast.has(s.slice(a,b)))f.push('cast')}
  return C}
// Learned with tools/names/train.py: how much each of those says, A: how much the prior counts, B: where to start.
const JNW={"L1":-0.27,"cl":-0.31,"rも":0.09,"lお":-0.61,"cr":-0.3,"rC":-0.4,"Ru":-0.7,"lへ":-0.24,"rり":-0.93,"lC":-1.08,"lu":-1.23,"lと":0.31,"l_adv":-0.07,"rし":-0.29,"lの":-0.36,"l_prt":0.06,"rが":0.14,"wn":0.6,"j0":-1.89,"w1":1.36,"rい":-1.39,"Rpn":-1.01,"l、":0.46,"lも":0.13,"L2":-0.19,"lを":-0.34,"lき":-0.19,"rに":0.12,"lP":0.41,"lに":0.18,"j2":-0.57,"w2":0.34,"rの":0.17,"j1":-2.22,"rっ":-1.12,"lら":0.46,"rす":-0.07,"rう":-0.39,"lり":0.27,"rま":-0.24,"rせ":-1.14,"lは":0.42,"rを":-0.44,"rみ":-0.64,"lっ":-0.33,"rへ":-0.19,"lな":-0.49,"hh":0.79,"hhn":0.84,"rて":0.5,"rは":0.39,"^は":-0.14,"^は2":-0.28,"l.":0.87,"l_adj-pn":0.28,"rた":-0.61,"g-3":0.53,"rじ":-1.15,"Rconj":-0.57,"rだ":0.2,"Rcop":0.38,"^か":0.16,"l(":0.3,"rえ":-1.07,"rで":-0.16,"r、":0.19,"wna":0.49,"j3":0.15,"lた":0.29,"rつ":-0.59,"rき":-1.67,"lい":-0.33,"l_adj-i":0.09,"wpref":-1.21,"j8":0.59,"Rn":0.75,"rそ":-0.19,"crs":-1.91,"rさ":0.65,"lそ":0.14,"lが":0.06,"j7":0.2,"rむ":0.64,"lび":0.75,"j5":-0.24,"rれ":-1.67,"lし":0.25,"rな":-0.34,"Raux":0.23,"lう":-0.19,"lて":0.35,"l_conj":-0.08,"rべ":-0.32,"rず":-0.35,"Rv":0.47,"rけ":-0.26,"lど":0.37,"l_n":0.43,"g-2":1.16,"j4":-0.53,"wnum":-0.74,"lみ":-1.04,"lえ":1.18,"rと":0.59,"lか":-0.55,"wpn":-0.2,"lで":0.2,"rる":-1.03,"lち":0.66,"lく":0.15,"rら":-0.14,"rく":-1.08,"rわ":-1.29,"rめ":-1.14,"lじ":0.77,"^し":-0.46,"^し1":-0.37,"un":1.18,"l_pn":0.48,"Radv":0.44,"rち":0.32,"lれ":-0.47,"j9":0.96,"rや":0.71,"lK":-0.89,"Radj-i":-1.13,"l^":0.62,"^の":0.19,"^の1":0.21,"l_num":-1.89,"lけ":-0.21,"Rna":0.94,"rび":-1.28,"rん":-0.86,"^か1":-0.6,"rご":-0.26,"Rsuf":0.27,"rよ":0.35,"lす":-1.0,"l_int":0.29,"rK":-0.15,"s-1":1.71,"l_na":0.17,"rあ":-0.66,"hs":0.21,"hsn":0.54,"hさ-6":4.21,"L4k":0.62,"^,":-0.62,"^,2":1.01,"L2k":-0.41,"^)":0.23,"^)2":-1.08,"wadv":0.3,"^は1":1.14,"lば":-0.37,"^で":0.27,"lぬ":-0.5,"l_suf":0.2,"l_aux-v":0.37,"g1":1.87,"l_aux-adj":-0.47,"rP":0.33,"rお":-0.29,"Rpref":-0.74,"l_pref":-0.12,"rね":-0.53,"Rint":0.39,"r。":-0.29,"rろ":-0.13,"rば":-0.67,"^と":0.08,"lず":-0.39,"s2":2.98,"Rnum":-0.91,"s1":1.66,"wsuf":-0.45,"Ro":0.67,"l_cop":0.98,"s3":3.69,"^く":-0.15,"^く1":-0.15,"lむ":-1.05,"Raux-v":0.14,"pl":0.89,"^も":-0.28,"^も1":-0.2,"mu":-0.24,"rこ":-0.4,"l)":0.69,"L3k":0.13,"l・":0.13,"l_aux":-0.57,"r・":1.37,"rほ":-0.34,"Rctr":-0.78,"wctr":-0.75,"rげ":-1.26,"Radj-pn":0.27,"^に":0.09,"^に1":-0.69,"g0":0.23,"lま":-0.27,"^で2":0.5,"^が":0.67,"^が1":1.35,"^を":0.12,"^を1":-0.85,"hsp":-1.03,"rづ":0.09,"^さ":0.49,"^さ1":0.75,"^い":0.16,"^い1":0.45,"r^":0.7,"^に2":0.49,"g-1":0.43,"L3":-0.09,"um":0.46,"cast":1.2,"lぐ":-1.29,"hさ-4":2.18,"Raux-adj":0.37,"^,1":-1.75,"^が2":-0.45,"lげ":0.39,"l_ctr":0.6,"s-2":1.09,"rど":0.1,"^と2":-0.64,"hさ0":-0.29,"^さ2":0.43,"s0":1.68,"g2":2.73,"L4":-1.44,"hhp":-0.53,"rぐ":1.03,"r(":-0.39,"rD":0.09,"lD":-1.97,"l,":0.27,"r,":-0.59},JNA=0.914,JNB=-0.202;
const jnScore=c=>c[3].reduce((x,f)=>x+(JNW[f]||0),JNA*c[4]+JNB);
// Someone is called by it: さん after it, or a surname and a given name side by side.
const jnSure=c=>c[2].k&3&&c[3].some(f=>f==='hs'||f==='hh'||/^[gs][123]$/.test(f));
const jnId=(w,r)=>{let h=0x811c9dc5;for(const c of w+'|'+dHira(r)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return JNQ+h},jnIs=e=>e[0]>=JNQ;
// The meaning line starts with the name in romaji, spelled like the kana lessons do (Miyazaki, Ryuutarou).
const jnRoma=r=>{const x=kRoma(dHira(r));return x[0].toUpperCase()+x.slice(1)};
// A name as a dictionary entry: its readings with the likely one first (rd: the one printed in the book), and what kind of name it is as its meaning.
function jnItem(w,x,k,rd){let l=x.r.filter(y=>y[0]&k);if(!l.length)l=x.r;if(rd){const y=x.r.find(y=>dHira(y[1])===rd)||[k&x.k||x.k,rd];l=[y,...l.filter(z=>z!==y)]}
  const n=l[0][0]&k||l[0][0],t=JNK.filter(y=>y[0]&n).map(y=>y[1]).join(', ').replace(/, ([^,]*)$/,' or $1'),key=w+'|'+n+'|'+l.map(y=>y[1]).join();let e=JN.e.get(key);
  if(!e){const kj=mnKj(w);e=[jnId(w,l[0][1]),kj?[[w,0,'']]:[],kj?l.map(y=>[y[1],0,0,0,'']):[[w,0,0,0,'']],[['name','',(x.g||jnRoma(l[0][1]))+' ('+t+')',0,0,'','']]];if(JN.e.size>5e3)JN.e.clear();JN.e.set(key,e)}
  return{e,form:w,len:w.length,why:[],nm:1,k:n}}
// A name as it was read in its sentence, for the Dictionary box's row of words.
const jnAs=(w,k,r)=>{const x=jnGet(w);r=dHira(r);return jnItem(w,x&&x.k&k?x:{p:3,k,r:[[k,r]],g:''},k,r)};
// Which kind it is here, from what stands around it: a surname or given name beside another name or before さん, a place before 駅.
function jnKind(s,c,L){const [a,n,x]=c,b=a+n,r=s.slice(b),B=L.find(y=>y[0]===b),A=L.find(y=>y[0]+y[1]===a);
  if(x.k&1&&B&&B[2].k&2&&!(A&&A[2].k&1&&x.k&2))return 1;if(x.k&2&&A&&A[2].k&1)return 2;if(x.k&3&&(JNS.test(r)||JNH.test(r)))return x.k&3;return x.k&4&&JNP.test(r)?4:7}
const jnFeed=T=>T.map(([p,l,it])=>[p,l,spE(it.e).g,jtRank(it.e[0]),it.why.length]);
// A kanji or two standing alone that the dictionary has no word for (健 in おい健): nothing would open, so a name needs less to speak for it.
const JNU=2.5,jnFree=(s,[a,n])=>jnT(s[a-1])!=='C'&&jnT(s[a+n])!=='C'&&!/[ぁ-ゖ]/.test(s[a+n]||'')||/^(は|が|を|に|の|と|も|へ|や|で|って|さん|ちゃん|くん|か[、。？]|よ|ね)/.test(s.slice(a+n))&&jnT(s[a-1])!=='C';
// Lays the names over a split. at: what the dictionary has at a place, to split again what's left of a word that a name cuts into. cast: the names met so far
// in this book, each with its printed reading where there was one.
// A given name right after a surname (誠 in 新海誠は) counts for more than the text it was learned from says, which has few of one kanji. Not before another kanji (森田光学), さん's
// kind aside. Two that fill a run of three or more kanji the dictionary has no word in (星秀和) are nearly always a name.
const JNE=[['内親王','ないしんのう'],['親王','しんのう'],['天皇','てんのう'],['上皇','じょうこう'],['法皇','ほうおう'],['皇后','こうごう']];
const JNG=3,JNF=20,jnAfter=(s,c,K)=>{const e=c[0]+c[1],end=jnT(s[e])!=='C'||JNH.test(s.slice(e)),un=x=>x[3].includes('un'),clear=(d,g)=>d[1]+g[1]>2&&end_(s,g)&&!K.some(x=>x[0]===d[0]&&x[1]===d[1]+g[1])&&jnT(s[d[0]-1])!=='C'&&un(d)&&un(g);let v=0;
  if(c[2].k&2&&end&&!JNH.test(s.slice(c[0]))&&!JNP.test(s.slice(c[0])))for(const d of K)if(d[0]+d[1]===c[0]&&d[2].k&1){if(clear(d,c))v=Math.max(v,8);else if(d[1]>1&&jnScore(d)>0)v=Math.max(v,JNG)}
  if(c[2].k&1)for(const g of K)if(g[0]===e&&g[2].k&2&&clear(c,g))v=Math.max(v,8);return v},end_=(s,g)=>{const e=g[0]+g[1];return jnT(s[e])!=='C'||JNH.test(s.slice(e))};
function jnLay(s,T,at,cast){if(!JN.m||!/[\u3400-\u9fff豈-﫿ァ-ヺ]/.test(s))return T;
  const K=jnCand(s,jnFeed(T),jnGet,cast),C=K.map(c=>[c[0],c[1],c[2],c[3],jnScore(c)+(c[3].includes('un')&&jnFree(s,c)?JNU:0)+jnAfter(s,c,K)]).filter(c=>c[4]>0);
  for(const [a,l,x] of jnFolk(s,T))C.push([a,l,null,x,JNF*l]);C.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);if(!C.length)return T;
  // The names that go together best, none over another.
  const best=[[0,[]]];C.forEach((c,i)=>{let j=i;while(j&&C[j-1][0]+C[j-1][1]>c[0])j--;const v=best[j][0]+c[4];best.push(v>best[i][0]?[v,[...best[j][1],c]]:best[i])});
  const L=best[C.length][1],out=[],put=(p,e)=>{for(const t of T){const z=t[0]+t[1];if(t[0]>=p&&z<=e)out.push(t);else if(t[0]<e&&z>p&&at){const a=Math.max(p,t[0]),q=s.slice(a,Math.min(e,z));
      for(const [o,l,it] of spSplit(q,i=>{const x=at(a+i);return x&&x.filter(y=>i+y.len<=q.length)}))out.push([a+o,l,it])}}
    // A title the split had no word for (早良親王).
    const y=at&&!out.some(t=>t[0]===p)&&JNE.some(t=>s.startsWith(t[0],p))&&(at(p)||[]).find(y=>JNE.some(t=>t[0]===s.substr(p,y.len)));if(y)out.push([p,y.len,y])};
  // A full name becomes its two parts. One read another way than usual is read the same on its own later in the book (駿).
  // An emperor's or prince's title stays the word it is (清寧 + 天皇), and so does the name before it when that's a word read the same way (昭和).
  const rd=new Map(),M=L.flatMap(c=>{if(c[2])return[c];const [n,x,y]=c[3],part=(p,l,k,r)=>{const w=s.substr(p,l),e=jnGet(w),d=[p,l,e&&e.k&k?e:{p:3,k,r:[[k,r||dHira(w)]],g:''},[k===1?'g3':'s3']];if(r)rd.set(d,r);return d},w=s.substr(c[0],c[1]),t=!n&&JNE.find(t=>w.length>t[0].length&&w.endsWith(t[0])&&y.endsWith(t[1]));
    if(t){const l=c[1]-t[0].length,r=y.slice(0,-t[1].length);return r&&!(at&&(at(c[0])||[]).some(i=>i.len===l&&i.e[2].some(z=>dHira(z[0])===r)))?[part(c[0],l,16,r)]:[]}
    return n?[part(c[0],n,1,x),part(c[0]+n,c[1]-n,2,y)]:[part(c[0],c[1],8,y)]});
  let p=0;for(const c of M){if(c[0]>p)put(p,c[0]);const w=s.substr(c[0],c[1]);const r0=rd.get(c);if(cast&&jnSure(c)&&!cast.get(w)&&(r0||!cast.has(w)))cast.set(w,r0||'');out.push([c[0],c[1],jnItem(w,c[2],jnKind(s,c,M),r0||cast&&cast.get(w))]);p=c[0]+c[1]}
  if(p<s.length)put(p,s.length);return out.sort((a,b)=>a[0]-b[0])}
// A tapped word that could well be a name too (桜 on its own): the name, for the popup's Also. A word too rare to have a rank (穣, ten octillion) always offers it.
function jnAlso(s,T,p,len){if(!JN.m)return null;const c=jnCand(s,jnFeed(T),jnGet).find(c=>c[0]===p&&c[1]===len);return c&&(jnScore(c)>JNO||c[3].includes('j10'))?jnItem(s.substr(p,len),c[2],jnKind(s,c,[])):null}
const JNO=-3.5;
// A tapped kanji that no word covers (豊、おかわり): the likeliest name there, where the popup had nothing to open.
function jnLone(s,T,i){if(!JN.m)return null;const c=jnCand(s,jnFeed(T),jnGet).filter(c=>c[0]<=i&&i<c[0]+c[1]).sort((a,b)=>jnScore(b)-jnScore(a))[0];return c?{i:c[0],len:c[1],it:jnItem(s.substr(c[0],c[1]),c[2],jnKind(s,c,[])),lone:1}:null}
// The names met in the book, manga or video that's open.
function jnCast(){const t=dSrc(null);if(!t)return null;let c=JN.cast.get(t);if(!c)JN.cast.set(t,c=new Map());return c}
// A reading printed in the book beats the list's guess. In a book it's the furigana over the name. A manga's character page often has the name in kana as a line of its own
// (上田穣, うえだみのる under it), so the page's kana lines are tried against the readings of the names standing together there. It's kept while the app is open, so the next 穣 in
// that book is みのる too. w: what dWord found, mb: the bubble.
function jnRuby(map,i,len){let r='',any=false;const had=new Set();for(let k=i;k<i+len;k++){const n=map[k]&&map[k][0],b=n&&n.parentElement&&n.parentElement.closest('ruby');if(!b)return '';if(had.has(b))continue;had.add(b);
    const o=map.slice(0,i).some(m=>b.contains(m[0]))||map.slice(i+len).some(m=>b.contains(m[0]));if(o)return '';const t=[...b.querySelectorAll('rt')].map(x=>x.textContent).join('').replace(/\s/g,'');if(!/^[ぁ-ゖァ-ヺー]+$/.test(t))return '';r+=t;any=true}return any?dHira(r):''}
const jnKana=t=>[...String(t).replace(/\s/g,'').matchAll(/[ぁ-ゖァ-ヺー]{2,}/g)].map(m=>dHira(m[0]));
function jnPrinted(p,w,mb){const f=p.full.substr(w.i,w.len),x=jnGet(f);if(!x)return;const c=jnCast(),put=(r,k)=>{if(c)c.set(f,r);w.it=jnItem(f,x,k||7,r)},r=jnRuby(p.all,w.i,w.len);
  if(r){if(w.it.nm)return put(r,w.it.k);if(!w.it.e[2].some(y=>dHira(y[0])===r)&&x.r.some(y=>dHira(y[1])===r))put(r);return}
  if(!w.it.nm||!mb||!w.grp)return;const pg=mb.closest('.mpg');if(!pg)return;const L=new Set([...pg.querySelectorAll('.mblk')].flatMap(b=>jnKana(b.textContent))),g=w.grp;
  // Every way to read the names standing together, as one line of kana, or this one by itself.
  let all=[['',[]]];for(const [,,it] of g){const y=jnGet(it.form);all=all.flatMap(([t,rs])=>(y?y.r:it.e[2].map(z=>[0,z[0]])).map(z=>dHira(z[1])).map(z=>[t+z,[...rs,z]])).slice(0,200)}
  const hit=all.find(([t])=>L.has(t)&&t.length>2),j=g.findIndex(t=>t[2]===w.it),own=!hit&&x.r.map(y=>dHira(y[1])).find(y=>y.length>2&&L.has(y));
  if(hit&&j>=0){if(c)g.forEach((t,i)=>c.set(t[2].form,hit[1][i]));put(hit[1][j],w.it.k)}else if(own)put(own,w.it.k)}
// Furigana over names on the page being read, kept the same way: a novel prints it the first time only.
function jnSee(map,at,s,T){const c=jnCast();if(!c||!map.some(m=>m[0].parentElement&&m[0].parentElement.closest('ruby')))return;for(const [p,l,it] of T){const f=s.substr(p,l),x=it.why.length?null:jnGet(f);if(!x)continue;const r=jnRuby(map,at+p,l);
  if(r&&(it.nm||!it.e[2].some(y=>dHira(y[0])===r)&&x.r.some(y=>dHira(y[1])===r)))c.set(f,r)}}
// The names standing side by side with this one.
function jnGrp(T,it){let a=T.findIndex(t=>t[2]===it),b=a;while(a>0&&T[a-1][2].nm&&T[a-1][0]+T[a-1][1]===T[a][0])a--;while(T[b+1]&&T[b+1][2].nm&&T[b][0]+T[b][1]===T[b+1][0])b++;return T.slice(a,b+1)}
