// Which choices agree with the people's split. o: gold {c,s,m}, t: [Sudachi tokens, UniDic cuts]
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)),KJ=/[㐀-鿿々]/,SOLID=/[㐀-鿿々ァ-ヺ]/,KANA=/^[ぁ-ゖァ-ヺー]+$/;
const FC=new WeakMap();const forms=e=>{let f=FC.get(e);if(!f)FC.set(e,f=new Set([...e[1].map(k=>hira(k[0])),...e[2].map(r=>hira(r[0]))]));return f};
const PC=new WeakMap();const pos=e=>{let p=PC.get(e);if(!p)PC.set(e,p=new Set(e[3].flatMap(s=>s[0].split(','))));return p};
const gram=e=>[...pos(e)].some(p=>/^(prt|conj|exp|aux|cop|int|adv|pn|adj-pn)/.test(p));
const EQ={'だ':/^(だ|で|な|なら|だっ|だろ)/,'です':/^(です|でし)/,'のだ':/^(の|ん)/,'ない':/^(な|ね)/,'無い':/^(な|ね)/,'た':/^(た|だ)/,'べし':/^べ/};
export function allow(o,E,t){const {s}=o,n=s.length,sd=t[0];let U;const tan=o.c==='tan';
 if(o.m)U=o.m.map(([p,l,w,r])=>[p,l,(o.c==='kw'||o.c==='fkc')&&w?w.replace(/(?<=.)だ$/,'')||w:w,r]);else U=sd.map(([p,l,w,a,b,r])=>[p,l,a==='補助記号'||a==='空白'||a==='記号'||b==='固有名詞'?null:w,w===s.substr(p,l)&&r&&KJ.test(w)?r:null]);
 const G=new Set(U.map(u=>u[0]));G.add(n);const us=new Map(U.map(u=>[u[0],u]));
 // inside a longer unit, places where Sudachi and UniDic both end a word
 const ud=new Set(t[1]),In=new Set();for(const x of sd)if(!G.has(x[0])&&ud.has(x[0]))In.add(x[0]);const ss=new Map(sd.map(x=>[x[0],x]));
 const ok=new Uint8Array(E.length),full=[];
 const fit=(it,w,f)=>{const F=forms(it.e);return F.has(hira(w))||it.len===f.length&&(EQ[w]&&EQ[w].test(f)&&gram(it.e)||w.length===1&&!KJ.test(w)&&gram(it.e)&&!it.why.length)};
 E.forEach(([p,L,it,g],i)=>{const q=p+L;if(g[0]==='x'){ok[i]=1;return}if(!it)return;const gp=G.has(p),gq=G.has(q);if(!(gp||In.has(p))||!(gq||In.has(q)))return;const sp=s.slice(p,q),x=!it.why.length&&(it.form===sp);
  if(gp&&gq){const u=us.get(p);if(u[1]===L){if(!u[2]){if(x)ok[i]=1;return}
     if(fit(it,u[2],sp)&&!(u[3]&&KJ.test(u[2])&&!it.why.length&&!it.e[2].some(r=>hira(r[0])===hira(u[3])))){ok[i]=1;full.push([p,q,SOLID.test(sp)&&!pos(it.e).has('exp')?1:0])}
     else if(it.why.includes('-ness')&&/さ$/.test(sp))ok[i]=1;return}
   if(u[1]<L){if(!u[2]){if(x&&SOLID.test(sp)&&forms(it.e).has(hira(sp)))ok[i]=1;return}
     if((it.why.length||it.sv)&&(forms(it.e).has(hira(u[2]))||u[2]==='する'&&/^する$|^為る$/.test(it.form))&&KANA.test(s.slice(p+u[1],q))){ok[i]=1;full.push([p,q,1]);return}
     if(x&&!(s[p-1]==='の'&&/^(事|こと)が/.test(sp))&&(SOLID.test(sp)||gram(it.e)||L>2&&(!it.e[1].length||it.e[3].some(z=>/(^|,)uk(,|$)/.test(z[1]))))&&!(tan&&KJ.test(sp)&&!pos(it.e).has('exp')&&!/^[㐀-鿿々ァ-ヺー]+$/.test(sp))&&!(u[3]&&KJ.test(sp[0])&&!it.e[2].some(r=>hira(r[0]).startsWith(hira(u[3]))))){ok[i]=1;if((!pos(it.e).has('exp')||SOLID.test(sp)&&[...pos(it.e)].some(y=>/^(v|adj-i)/.test(y)))&&(SOLID.test(sp)||L>3&&[...pos(it.e)].some(y=>/^adv/.test(y))))full.push([p,q,1]);return}
     // several words with a changed ending: 立ち去った, 手を振って
     if(it.why.length&&SOLID.test(sp)){let a=p;for(const v of U)if(v[0]>p&&v[0]<q&&hira(it.form).startsWith(hira(s.slice(p,v[0])))&&!/^(た|て|だ|で|ます|ない|う|よう|れる|られる|せる|させる|たい|ば)$/.test(v[2]||''))a=v[0];if(a>p&&!(s[p-1]==='の'&&/^(事|こと|もの|物|所|ところ)/.test(sp)&&pos(it.e).has('exp'))&&!(pos(it.e).has('exp')&&hira(it.form).length-(a-p)<1)){ok[i]=1;full.push([p,q,1])}}return}}
  // a piece of a longer unit
  const y=ss.get(p);if(y&&y[0]+y[1]===q&&(forms(it.e).has(hira(y[2]))||w1(it,y[2],sp)))ok[i]=1;
  else if(y&&y[0]+y[1]<q&&it.why.length&&forms(it.e).has(hira(y[2])))ok[i]=1});
 function w1(it,w,f){return EQ[w]&&EQ[w].test(f)&&gram(it.e)}
 // the longest word wins over its own pieces, unless it's a set phrase
 {const seen=new Set();for(const [a,b,k] of full)if(k&&!seen.has(a*256+b)){seen.add(a*256+b);for(let i=0;i<E.length;i++)if(ok[i]&&E[i][2]&&E[i][0]>=a&&E[i][0]+E[i][1]<=b&&E[i][1]<b-a)ok[i]=0}}
 // units no dictionary word stands for
 const cov=new Uint8Array(n);E.forEach(([p,L,it],i)=>{if(ok[i])for(let k=p;k<p+L;k++)cov[k]=1});
 // the dictionary doesn't have that reading (4月 as がつ): any entry spelled so will do
 for(const [p,l,w,r] of U)if(w&&r&&!cov[p])E.forEach(([a,L,it],i)=>{if(it&&a===p&&L===l&&fit(it,w,s.substr(p,l))){ok[i]=1;for(let k=p;k<p+L;k++)cov[k]=1}});
 for(const [p,l,w] of U)if(w&&(tan||!/^[㐀-鿿々ァ-ヺー]+$/.test(s.substr(p,l))))for(let k=p;k<p+l;k++)if(!cov[k])return null;
 for(const [p,l] of U){let c=0;for(let k=p;k<p+l;k++)c+=cov[k];if(c===l)continue;let w=0;E.forEach((e,i)=>{if(!e[2]&&e[3][0]==='u'&&e[0]===p&&e[1]===l){ok[i]=1;w=1}});if(!w)E.forEach((e,i)=>{if(!e[2]&&e[3][0]==='u'&&e[1]===1&&e[0]>=p&&e[0]<p+l&&!cov[e[0]])ok[i]=1})}
 // is there a whole way through?
 const r=new Uint8Array(n+1);r[0]=1;for(let i=0;i<E.length;i++)if(ok[i]&&r[E[i][0]])r[E[i][0]+E[i][1]]=1;return r[n]?ok:null}
