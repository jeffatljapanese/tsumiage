// Manga reader: CBZ or ZIP page images, kept in this browser. Text comes from a .mokuro file if you have one,
// or from reading a speech bubble you drag a box around (manga-ocr running in the browser, downloaded once).
const mMetaAll=()=>rStore('mmeta','readonly',o=>o.getAll()),mMetaPut=m=>rStore('mmeta','readwrite',o=>o.put(vsKeep(m))),mFileGet=id=>rStore('mfile','readonly',o=>o.get(id)),
  mFilePut=f=>rStore('mfile','readwrite',o=>o.put(f)),mDel=async id=>{await rStore('mmeta','readwrite',o=>o.delete(id));await rStore('mfile','readwrite',o=>o.delete(id))};
const MIMG=/\.(jpe?g|png|webp|gif|avif)$/i,mColl=new Intl.Collator('en',{numeric:true});
// Page order: numbers by value (2 before 10), full-width digits (１２) the same as plain ones.
const mNat=(a,b)=>mColl.compare(String(a).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)),String(b).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)));
function mNames(z){return z.names.filter(n=>MIMG.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n)).sort(mNat)}
function mRow(m){const pct=m.pages?Math.min(100,Math.round(((m.page||0)+1)/m.pages*100)):0;
  return `<div class="rbk"><div><b>${esc(tagless(m.title||m.name))}</b><br><span class="mute small">Page ${(m.page||0)+1} of ${m.pages} · ${pct}%${m.sec?' · '+hm(m.sec/60)+' in the reader':''}${m.mk?' · has text':''}</span></div><span><button type="button" data-mo="${esc(m.id)}">Read</button><button type="button" class="x" data-mdel2="${esc(m.id)}" aria-label="Remove from this browser">×</button></span></div>`}
let mg=null,mOcrP=null;
// The Genki readers and Quartet readings (lay in their .mokuro) open left to right, as printed, and keep their own page settings, so a manga
// still opens the way it was. Genki pages were drawn as spreads: two at a time on a wide screen, one on a phone held upright. Quartet: one.
const mPrefGet=k=>{try{return JSON.parse(localStorage.getItem(STORE+'-mgr'+k)||'{}')}catch(e){return{}}},mPrefPut=(k,p)=>{try{localStorage.setItem(STORE+'-mgr'+k,JSON.stringify(p))}catch(e){}},
  mPref=m=>{const p=mPrefGet(''),l=m&&m.mk&&/^(spread|page)$/.test(m.mk.lay)?m.mk.lay:'',o=l?mPrefGet('-'+l):p,r={two:o.two!==false,rtl:o.rtl!==false,auto:!!p.auto,scroll:!!o.scroll,gv:p.gv!==false,gvs:!!p.gvs};
    if(l){r.lay=l;r.rtl=!!o.rtl;r.two=o.two!=null?o.two:l==='spread'&&innerWidth>innerHeight}return r},
  mPrefSet=p=>{if(!p.lay)return mPrefPut('',p);mPrefPut('-'+p.lay,{two:p.two,rtl:p.rtl,scroll:p.scroll});mPrefPut('',Object.assign(mPrefGet(''),{auto:p.auto,gv:p.gv,gvs:p.gvs}))};
// mokuro blocks for page i, matched by file name; plus any bubbles read in the app.
function mBlocks(i){const m=mg.meta,out=[],nm=mg.names[i],base=nm.split('/').pop();
  if(m.mk&&m.mk.pages){const pg=m.mk.pages.find(p=>p.img_path&&p.img_path.split('/').pop()===base)||(m.mk.pages.length===mg.names.length?m.mk.pages[i]:null);
    if(pg)for(const b of pg.blocks||[]){const W=pg.img_width,H=pg.img_height,L=(b.lines_coords||[]).map((q,k)=>{const xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys);return{x:x0/W,y:y0/H,w:(Math.max(...xs)-x0)/W,h:(Math.max(...ys)-y0)/H,t:(b.lines||[])[k]||''}}).filter(l=>l.t);
      out.push({x:b.box[0]/W,y:b.box[1]/H,w:(b.box[2]-b.box[0])/W,h:(b.box[3]-b.box[1])/H,v:!!b.vertical,t:(b.lines||[]).join('\n'),fs:b.font_size/H,L:L.length?L:null})}}
  for(const b of (m.ocr&&m.ocr[nm])||[])out.push(b);return out}
async function mUrl(i){if(mg.urls[i])return mg.urls[i];const n=mg.names[i],d=await mg.z.get(n);const u=URL.createObjectURL(new Blob([d],{type:'image/'+((n.split('.').pop()||'jpeg').toLowerCase().replace('jpg','jpeg'))}));mg.urls[i]=u;return u}
// Largest font size at which the text fits its box, columns for vertical text and lines for horizontal.
function mFit(b,W,H){const n=Math.max(1,[...b.t.replace(/\n/g,'')].length),bw=b.w*W,bh=b.h*H,long=b.v?bh:bw,short=b.v?bw:bh;
  for(let f=Math.min(long,short*1.2);f>=8;f-=0.5){const per=Math.max(1,Math.floor(long/(f*1.02))),rows=Math.ceil(n/per);if(rows*f*1.12<=short)return f}return 8}
// Each line goes where the printed line is: from mokuro's line boxes, or from the ink columns found inside a bubble.
// Every line is centered on its printed column. Its size is the biggest that ends where the print ends and doesn't touch the next column,
// and the box takes in all of the text, so no character is cut off.
function mDrawBlock(w,b,im){const W=im.clientWidth,H=im.clientHeight,V=!!b.v,d=document.createElement('div');d.className='mblk lined'+(V?' v':'');
  // a: where the line starts, len: how long the print is, th: how wide, c: the middle of the column. A line of print is a hair shorter than its cells (.1 of a character).
  const G=(b.L&&b.L.length?b.L:mRows(b,W,H)).map(l=>{const cs=mCells(l.t),n=Math.max(1,cs.length),g=V?{a:l.y*H,len:l.h*H,th:l.w*W,c:(l.x+l.w/2)*W}:{a:l.x*W,len:l.w*W,th:l.h*H,c:(l.y+l.h/2)*H};
    g.cs=cs;g.n=n;g.lf=l.f;return g});
  // One printed column that was read as two pieces: the first piece ends where the second starts.
  for(const x of G)for(const y of G)if(x!==y&&y.a>x.a&&y.a<x.a+x.len&&y.a-x.a>x.len*.4&&Math.abs(x.c-y.c)<Math.min(x.th,y.th)*.6)x.len=y.a-x.a;
  for(const g of G)g.f=Math.min(g.lf?g.lf*(V?W:H):g.th*1.1,g.len/(g.n-.1));
  // Lines of nearly the same size share one size, as in print. A column that would run into its neighbor is made smaller, with that neighbor.
  const top=Math.max(...G.map(g=>g.f)),near=G.filter(g=>g.f>=top*.88),one=Math.min(...near.map(g=>g.f));for(const g of near)g.f=one;
  const k=G.map(()=>1);G.forEach((x,i)=>G.forEach((y,j)=>{if(j<=i||Math.min(x.a+x.len,y.a+y.len)<=Math.max(x.a,y.a))return;const gap=Math.abs(x.c-y.c),need=(x.f+y.f)/2;if(need>gap&&gap>need*.5)k[i]=Math.min(k[i],gap/need),k[j]=Math.min(k[j],gap/need)}));
  let x0=b.x*W,y0=b.y*H,x1=x0+b.w*W,y1=y0+b.h*H;const grow=(l,t,r,m)=>{x0=Math.min(x0,l);y0=Math.min(y0,t);x1=Math.max(x1,r);y1=Math.max(y1,m)};
  G.forEach((g,i)=>{g.f=Math.max(3,g.f*k[i]);g.gap=g.n>1?Math.max(0,Math.min(g.f*.6,(g.len+g.f*.1-g.n*g.f)/(g.n-1))):0;g.s=g.a-g.f*.05;const e=g.s+g.n*g.f+(g.n-1)*g.gap,p=g.c-g.f/2,q=g.c+g.f/2;V?grow(p,g.s,q,e):grow(g.s,p,e,q)});
  const bw=x1-x0,bh=y1-y0;Object.assign(d.style,{left:x0/W*100+'%',top:y0/H*100+'%',width:bw/W*100+'%',height:bh/H*100+'%'});
  // MLH is the line height in the style sheet (.mln): the line's box is that much wider than its characters, evenly on both sides.
  for(const g of G){const s=document.createElement('span');s.className='mln';const side=g.c-g.f*MLH/2;
    Object.assign(s.style,{left:((V?side:g.s)-x0)/bw*100+'%',top:((V?g.s:side)-y0)/bh*100+'%',fontSize:g.f+'px',letterSpacing:g.gap+'px'});mFill(s,g.cs);d.append(s)}
  d._ln=G.map(g=>mShown(g.cs));w.append(d);return d}
const MLH=1.5;
// Text with no line boxes: share it over as many columns (or rows) as fit the box, keeping the line breaks it came with.
function mRows(b,W,H){const V=!!b.v,long=V?b.h*H:b.w*W,short=V?b.w*W:b.h*H;let R=b.t.split('\n').map(mCells).filter(r=>r.length);
  if(R.length<2){const cs=mCells(b.t),per=Math.max(1,Math.floor(long/(mFit(b,W,H)*1.02)));R=[];for(let i=0;i<cs.length;){let j=Math.min(cs.length,i+per);while(j<cs.length&&mNoStart.test(cs[j].s))j++;R.push(cs.slice(i,j));i=j}}
  if(!R.length)return[];const n=Math.max(...R.map(r=>r.length));let f=Math.min(long/n,short/R.length*(R.length>1?.92:1));if(b.fs)f=Math.min(f,b.fs*H*1.05);
  const pitch=Math.min(short/R.length,f*1.5),st=(short-pitch*R.length)/2;
  return R.map((r,i)=>{const at=st+(i+.5)*pitch-f/2,len=r.length*f,t=r.map(c=>c.s).join('');return V?{x:b.x+(b.w*W-at-f)/W,y:b.y,w:f/W,h:len/H,t,f:f/W}:{x:b.x,y:b.y+at/H,w:len/W,h:f/H,t,f:f/H}})}
// Marks on manga text (word colors, words ready to mine, the word being looked up) are boxes laid over the words and blended with them.
// Chrome's highlight layer draws only part of each character in vertical text, so it isn't used here. The words themselves aren't changed.
const mMb=n=>n&&n.parentElement?n.parentElement.closest('#mView .mblk'):null,mOvQ=new Set();let mLook=null;
function mOver(mb){mb.querySelectorAll('.mov').forEach(e=>e.remove());mb.querySelectorAll('.mbk').forEach(e=>e.classList.remove('mbk'));const B=mb.getBoundingClientRect();if(!B.width||!B.height)return;const V=mb.classList.contains('v');
  const put=(r,c,k)=>{if(r.collapsed||!r.startContainer.isConnected)return;const pe=r.startContainer.parentElement,fs=(parseFloat(getComputedStyle(pe).fontSize)||16)*(c==='mine'?1.25:1.08),done=new Set();
    for(const q of r.getClientRects()){if(!q.width||!q.height)continue;let w=V?Math.min(q.width,fs):q.width,h=V?q.height:Math.min(q.height,fs),x=q.left+(q.width-w)/2-B.left,y=q.top+(q.height-h)/2-B.top;
      // Only over the bubble's white box: past it there is no white page for the color to blend with.
      const xe=Math.min(B.width,x+w),ye=Math.min(B.height,y+h);x=Math.max(0,x);y=Math.max(0,y);w=xe-x;h=ye-y;if(w<=0||h<=0)continue;const id=[x,y,w,h].map(Math.round).join();if(done.has(id))continue;done.add(id);
      const e=document.createElement('i');e.className='mov '+c;if(k)e.dataset.k=k;Object.assign(e.style,{left:x/B.width*100+'%',top:y/B.height*100+'%',width:w/B.width*100+'%',height:h/B.height*100+'%'});mb.append(e)}
    // Another reader extension's own color on the word would mix with this one, so the word itself is black underneath.
    if(k)for(let e=pe;e&&e!==mb&&!e.classList.contains('mln');e=e.parentElement)e.classList.add('mbk')};
  for(const [r,,,x] of MN.marks)if(x===mb)put(r,'mine');if(mLook&&mLook.mb===mb)put(mLook.r,'look');for(const m of WC.marks)if(m.mb===mb&&m.c)put(m.r,'wc',m.c)}
function mOvPut(mb){if(!mb)return;if(!mOvQ.size)requestAnimationFrame(()=>{const a=[...mOvQ];mOvQ.clear();for(const x of a)if(x.isConnected)mOver(x)});mOvQ.add(mb)}
const mHalf=s=>s.replace(/[！？]/g,x=>x==='！'?'!':'?');
// Put text in an overlay: dots read as ．．． show as …, and !! or !? sit side by side in one character space as in print.
function mFill(el,cs){el.textContent='';for(const c of cs){if(c.tcy){const t=document.createElement('span');t.className='tcy';t.textContent=mHalf(c.s);el.append(t)}else el.append(c.s)}}
// Find the text columns (or rows) inside a box from the pieces of ink that make up the lettering, skip furigana, art and the bubble's outline,
// and share the read text across the columns so each holds about as many characters as fit its length.
// The box's shape doesn't say which way the text runs (a square bubble can hold three vertical columns), so both ways are tried
// and the one whose columns would hold about as many characters as were read wins. Ties go to vertical, as in most manga.
// Split read text into the cells it takes in print: a run of dots read as ．．． is one … per three dots, and !! or !? sit side by side in one cell.
function mCells(t){const out=[];const a=[...t.replace(/\n/g,'')];for(let i=0;i<a.length;){const c=a[i];
    if(/[．・.]/.test(c)){let j=i;while(j<a.length&&/[．・.]/.test(a[j]))j++;const n=j-i;if(n>=2){for(let k=0;k<Math.max(1,Math.round(n/3));k++)out.push({s:'…',d:1});i=j;continue}}
    if(/[！？!?]/.test(c)&&/[！？!?]/.test(a[i+1]||'')){let j=i;while(j<a.length&&j<i+3&&/[！？!?]/.test(a[j]))j++;out.push({s:a.slice(i,j).join(''),d:1.3,tcy:1});i=j;continue}
    out.push({s:c,d:1});i++}return out}
// Characters that don't start a printed line.
const mNoStart=/^[、。，．！？!?)）」』】〕ー～ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ…]/;
function mLines(img,b){try{const NW=img.naturalWidth,NH=img.naturalHeight,bx=b.x*NW,by=b.y*NH,bw=b.w*NW,bh=b.h*NH,s=Math.min(1,320/Math.max(bw,bh)),cw=Math.max(1,Math.round(bw*s)),ch=Math.max(1,Math.round(bh*s));
  // A box with only dots or marks has nothing to share out, so it shows as one piece in the box's shape.
  if(!/[^…‥．。、・！？!?.\s]/.test(b.t||''))return{v:b.h*NH>=b.w*NW,L:null};
  const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,bx,by,bw,bh,0,0,cw,ch);const px=g.getImageData(0,0,cw,ch).data;
  const dark=new Uint8Array(cw*ch);for(let k=0;k<cw*ch;k++)dark[k]=px[k*4]*.299+px[k*4+1]*.587+px[k*4+2]*.114<110?1:0;
  // Long straight strokes are panel borders, not lettering, even where they touch the art.
  {const rm=[];for(let y=0;y<ch;y++){let st=-1;for(let x=0;x<=cw;x++){const on=x<cw&&dark[y*cw+x];if(on&&st<0)st=x;if(!on&&st>=0){if(x-st>cw*.45)for(let k=st;k<x;k++)rm.push(y*cw+k);st=-1}}}
   for(let x=0;x<cw;x++){let st=-1;for(let y=0;y<=ch;y++){const on=y<ch&&dark[y*cw+x];if(on&&st<0)st=y;if(!on&&st>=0){if(y-st>ch*.45)for(let k=st;k<y;k++)rm.push(k*cw+x);st=-1}}}for(const k of rm)dark[k]=0}
  // Split the ink into connected pieces. Lettering is made of many small pieces of about one size. The bubble's outline, panel borders and drawn art are
  // pieces that are much bigger, stretch across the box, or are solid black, so they are dropped. So is anything touching the box's edge: the box sits a little
  // outside the lettering, so ink at its edge is the bubble's outline or a panel border.
  let gl=0;const T=[],dd=new Uint8Array(cw*ch);{const lab=new Int32Array(cw*ch),stk=[],P=[];let id=0;for(let k0=0;k0<cw*ch;k0++){if(!dark[k0]||lab[k0])continue;id++;lab[k0]=id;stk.push(k0);const pts=[];let x0=cw,x1=0,y0=ch,y1=0;
      while(stk.length){const k=stk.pop(),x=k%cw,y=(k-x)/cw;pts.push(k);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=cw||yy>=ch)continue;const q=yy*cw+xx;if(dark[q]&&!lab[q]){lab[q]=id;stk.push(q)}}}
      const w2=x1-x0+1,h2=y1-y0+1;P.push({pts,x0,x1:x1+1,y0,y1:y1+1,w:w2,h:h2,m:Math.max(w2,h2),d:pts.length/(w2*h2),big:Math.max(w2/cw,h2/ch)>.5})}
    const sz=P.filter(p=>p.m>=4&&!p.big).map(p=>p.m).sort((x,y)=>x-y);gl=sz.length?sz[Math.floor((sz.length-1)*.75)]:Math.min(cw,ch);
    for(const p of P){const thin=p.m>5*Math.min(p.w,p.h),edge=p.x0<=0||p.y0<=0||p.x1>=cw||p.y1>=ch,solid=p.d>.75&&p.m>gl*1.2&&p.m>6;if(edge||(p.big&&(thin||p.d<.25))||p.m>gl*2.2||solid){for(const k of p.pts)dark[k]=0;if(!solid&&!p.big)for(const k of p.pts)dd[k]=1}else if(p.pts.length>=2)T.push(p)}}
  const cells=mCells(b.t),N=cells.length,cum=[0];for(const c2 of cells)cum.push(cum[cum.length-1]+c2.d);const ND=cum[N];
  // Group the pieces into columns (or rows): pieces that overlap side to side belong to the same column.
  const scan=V=>{if(!T.length)return null;const it=T.map(p=>({a0:V?p.x0:p.y0,a1:V?p.x1:p.y1,q0:V?p.y0:p.x0,q1:V?p.y1:p.x1,n:p.pts.length})).sort((x,y)=>x.a0-y.a0);let gr=[];
    for(const p of it){const g2=gr[gr.length-1];if(g2&&p.a0<g2.a1&&Math.max(g2.a1,p.a1)-g2.a0<=gl*1.4){g2.a1=Math.max(g2.a1,p.a1);g2.p.push(p);g2.m+=p.n}else gr.push({a0:p.a0,a1:p.a1,p:[p],m:p.n})}
    // When most pieces are smaller than a whole character (kana with separate strokes), one column can come out as two narrow halves side by side.
    // A wide column can also come out as two groups that mostly overlap side to side. Two groups that overlap like that, or two touching halves that
    // each are much narrower than the widest column, are joined back into one when they fit in about one column's width together.
    {const ext=g2=>[Math.min(...g2.p.map(p=>p.q0)),Math.max(...g2.p.map(p=>p.q1))],m0=Math.max(...gr.map(g2=>g2.m));
      for(const pass of [0,1]){const wmax=Math.max(...gr.filter(g2=>g2.m>=m0*.25).map(g2=>g2.a1-g2.a0));
        for(let i=0;i+1<gr.length;i++){const x=gr[i],y=gr[i+1],[x0,x1]=ext(x),[y0,y1]=ext(y),ov=Math.min(x1,y1)-Math.max(x0,y0),ao=x.a1-y.a0,
          join=pass?ao>Math.min(x.a1-x.a0,y.a1-y.a0)*.5:y.a0-x.a1<=1&&x.a1-x.a0<wmax*.75&&y.a1-y.a0<wmax*.75;
          if(join&&Math.max(x.a1,y.a1)-x.a0<=wmax*1.3&&ov>Math.min(x1-x0,y1-y0)*.3){x.a1=Math.max(x.a1,y.a1);x.p=x.p.concat(y.p);x.m+=y.m;gr.splice(i+1,1);i--}}}}
    const mm=Math.max(...gr.map(g2=>g2.m)),strong=gr.filter(g2=>g2.m>=mm*.25),ws=strong.map(g2=>[g2.a1-g2.a0,g2.m]).sort((x,y)=>x[0]-y[0]),wt=ws.reduce((x,w)=>x+w[1],0);let acc=0,pw=ws[Math.floor((ws.length-1)*.5)][0];if(V)for(const w of ws){acc+=w[1];if(acc>=wt/2){pw=w[0];break}}const pitch=Math.max(2,pw)*1.05;
    // Along each column, keep the longest stretch with no gap bigger than a character, so stray marks above or below don't stretch it.
    // A space after 、 or ！ leaves a gap of one or two characters inside a line; lettering on both sides of such a gap stays one column, and the gap is
    // counted as blank cells so it doesn't take a character's place when the text is shared out.
    for(const g2 of gr){const ps=g2.p.slice().sort((x,y)=>x.q0-y.q0),segs=[];let seg=null;for(const p of ps){if(seg&&p.q0<=seg.q1+pitch*.75){seg.q1=Math.max(seg.q1,p.q1);seg.m+=p.n}else{seg={q0:p.q0,q1:p.q1,m:p.n};segs.push(seg)}}
      let bi=0;segs.forEach((x,i)=>{if(x.m>segs[bi].m)bi=i});const best={q0:segs[bi].q0,q1:segs[bi].q1,m:segs[bi].m,gap:0},dens=x=>x.m/Math.max(1,x.q1-x.q0),ok=x=>x.q1-x.q0>=pitch*.6&&dens(x)>=dens(segs[bi])*.4;
      for(let i=bi+1;i<segs.length;i++){const gp=segs[i].q0-best.q1;if(gp>pitch*2.2||!ok(segs[i]))break;best.gap+=Math.max(0,Math.round(gp/pitch-.45));best.q1=segs[i].q1;best.m+=segs[i].m}
      for(let i=bi-1;i>=0;i--){const gp=best.q0-segs[i].q1;if(gp>pitch*2.2||!ok(segs[i]))break;best.gap+=Math.max(0,Math.round(gp/pitch-.45));best.q0=segs[i].q0;best.m+=segs[i].m}
      g2.q0=best.q0;g2.q1=best.q1;g2.m=best.m;g2.gap=best.gap;g2.sp=ps.filter(p=>p.q0>=best.q0&&p.q1<=best.q1)}
    // Columns that share the same strip across (a mark drawn above or below a column) keep only the one with more ink.
    // A column drawn a little slanted can come out as two stacked pieces; join them back into one.
    for(let i=0;i<gr.length;i++)for(let j=0;j<gr.length;j++){const x=gr[i],y=gr[j];if(i===j||!x||!y)continue;const ov=Math.min(x.a1,y.a1)-Math.max(x.a0,y.a0),gap=Math.max(x.q0,y.q0)-Math.min(x.q1,y.q1);
      if(ov>Math.min(x.a1-x.a0,y.a1-y.a0)*.5&&gap>=0&&gap<=pitch*.5&&Math.max(x.a1,y.a1)-Math.min(x.a0,y.a0)<=pitch*1.4){x.a0=Math.min(x.a0,y.a0);x.a1=Math.max(x.a1,y.a1);x.q0=Math.min(x.q0,y.q0);x.q1=Math.max(x.q1,y.q1);x.m+=y.m;x.gap+=y.gap;x.p=x.p.concat(y.p);x.sp=x.sp.concat(y.sp);gr[j]=null}}
    gr=gr.filter(Boolean);
    let gs=gr.filter(g2=>g2.a1-g2.a0<=pitch*1.6&&!gr.some(o=>o!==g2&&o.m>g2.m&&Math.min(o.a1,g2.a1)-Math.max(o.a0,g2.a0)>(g2.a1-g2.a0)*.5));
    // Wide hand lettering can leave one column as two strips that mostly overlap side to side; they are joined back into one.
    gs.sort((x,y)=>x.a0-y.a0);for(let i=0;i+1<gs.length;i++){const x=gs[i],y=gs[i+1];if(Math.min(x.a1,y.a1)-y.a0>Math.min(x.a1-x.a0,y.a1-y.a0)*.4&&Math.min(x.q1,y.q1)-Math.max(x.q0,y.q0)>Math.min(x.q1-x.q0,y.q1-y.q0)*.3){x.a1=Math.max(x.a1,y.a1);x.q0=Math.min(x.q0,y.q0);x.q1=Math.max(x.q1,y.q1);x.m+=y.m;x.gap=Math.max(x.gap||0,y.gap||0);x.p=x.p.concat(y.p);x.sp=x.sp.concat(y.sp);gs.splice(i+1,1);i--}}
    // Lettering starts every column at the same line, so a faint mark above that line is art, not text. A faint mark at the far left of a column's
    // end (a page number, a bit of border) is too; punctuation sits on the right or in the middle.
    {const tops=gs.filter(g2=>g2.m>=Math.max(...gs.map(o=>o.m))*.5).map(g2=>g2.q0).sort((x,y)=>x-y),top=tops[Math.floor((tops.length-1)/2)];
      for(const g2 of gs){const cm=g2.m/Math.max(1,(g2.q1-g2.q0)/pitch),c=p=>(p.q0+p.q1)/2;let sp=g2.sp;
        const hi=sp.filter(p=>c(p)<top-pitch*.4);if(hi.length&&hi.reduce((x,p)=>x+p.n,0)<cm*.35)sp=sp.filter(p=>!hi.includes(p));
        if(V){const L=sp.filter(p=>c(p)>g2.q1-pitch*.6&&(p.a0+p.a1)/2<g2.a0+(g2.a1-g2.a0)*.3);if(L.length&&L.reduce((x,p)=>x+p.n,0)<cm*.35)sp=sp.filter(p=>!L.includes(p))}
        if(sp.length&&sp!==g2.sp){g2.q0=Math.min(...sp.map(p=>p.q0));g2.q1=Math.max(...sp.map(p=>p.q1));g2.m=sp.reduce((x,p)=>x+p.n,0)}}}
    if(!gs.length)return null;const m2=Math.max(...gs.map(g2=>g2.m)),core=gs.filter(g2=>g2.m>=m2*.5),med=a=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)/2)],Q0=med(core.map(g2=>g2.q0)),Q1=med(core.map(g2=>g2.q1));
    // A column with less ink (dots, a short line) counts if it sits next to the others and lines up with them at the start, middle or end. Other bits are stray marks.
    // A narrow column tucked close beside a full one is furigana. A column with almost no ink, a thin line, or a short faint mark that starts above the
    // others is a scrap of outline or art.
    let A0=Math.min(...core.map(g2=>g2.a0)),A1=Math.max(...core.map(g2=>g2.a1));const dist=g2=>Math.max(0,A0-g2.a1,g2.a0-A1);
    const cols=gs.slice().sort((x,y)=>dist(x)-dist(y)).filter(g2=>{const w=g2.a1-g2.a0;if(g2.m<m2*.08)return false;if(w<pitch*.3&&g2.sp.every(p=>p.q1-p.q0>2.5*(p.a1-p.a0)))return false;if(g2.m<m2*.5&&g2.q0<Q0-pitch*.25&&g2.q1-g2.q0<pitch*2)return false;if(V&&g2.m<m2*.5&&core.some(o=>Math.min(o.a1,g2.a1)-Math.max(o.a0,g2.a0)>w*.3))return false;if(g2.m<m2*.5){const al=Math.min(...core.map(o=>Math.min(Math.abs(g2.q0-o.q0),Math.abs(g2.q1-o.q1),Math.abs((g2.q0+g2.q1-o.q0-o.q1)/2))));
        if(g2.q1-g2.q0<pitch*.6||g2.p.length<2||g2.a1<A0-pitch*1.3||g2.a0>A1+pitch*1.3||al>pitch*.8||w>pitch*1.3)return false;
        const big=g2.sp.reduce((x,p)=>p.n>x.n?p:x);if(big.n>g2.m*.7&&big.q1-big.q0>pitch*1.2&&big.n<(big.q1-big.q0)*(big.a1-big.a0)*.3)return false}
      if(w<pitch*.6&&core.some(o=>o!==g2&&(V?g2.a0-o.a1:o.a0-g2.a1)>=0&&(V?g2.a0-o.a1:o.a0-g2.a1)<pitch*.3&&g2.q1-g2.q0<(o.q1-o.q0)*.9))return false;if(!(g2.q1>g2.q0))return false;A0=Math.min(A0,g2.a0);A1=Math.max(A1,g2.a1);return true});
    // Lettering that touches a line or the box's edge was dropped with it. Grow each column back over dropped ink that sits inside its strip and reads as a letter,
    // as far as the other columns reach.
    if(cols.length>1){const ink=q=>{let n=0;for(const o of [0]);return n};const T0=Math.min(...core.map(g2=>g2.q0)),T1=Math.max(...core.map(g2=>g2.q1));
      for(const g2 of cols){const a0=Math.max(0,g2.a0),a1=g2.a1,need=Math.max(1.5,(a1-a0)*.1),row=q=>{let n=0;for(let a=a0;a<a1;a++)n+=V?dd[q*cw+a]:dd[a*cw+q];return n>=need},L=V?ch:cw;
        for(const dir of [-1,1]){let q=dir<0?g2.q0-1:g2.q1,gap=0,last=null,rows=0;const lim=dir<0?Math.max(0,T0-pitch*.3):Math.min(L-1,T1+pitch*1.2);
          while(dir<0?q>=lim:q<=lim){if(row(q)){last=q;rows++;gap=0}else if(++gap>pitch*.5)break;q+=dir}
          if(last!==null&&rows>=pitch*.4){if(dir<0)g2.q0=last;else g2.q1=last+1}}}}
    if(!cols.length)return null;const est=cols.map(o=>Math.max(1,(o.q1-o.q0)/pitch-(o.gap||0))),tot=est.reduce((x,y)=>x+y,0);
    return{V,cols,est,pitch,score:Math.abs(Math.log(tot/Math.max(1,ND)))}};
  const sv=scan(true),sh=scan(false),wide=b.w*NW>b.h*NH*1.6;
  // Manga bubbles are nearly always written top to bottom, so a tall box reads as columns unless that clearly fails; a wide box reads as rows the same way.
  const tall=b.h*NH>b.w*NW*1.2;let pick=tall&&sv&&sv.score<=1.2?sv:wide?(sh&&sh.score<=.75?sh:sv&&(!sh||sv.score+.15<sh.score)?sv:sh):(sv&&sv.score<=.75?sv:sh&&(!sv||sh.score+.15<sv.score)?sh:sv);
  if(!pick)return{v:!wide,L:null};
  // When neither reading fits the text well, show it the way the box's shape suggests rather than trusting a bad guess.
  if(pick.score>.75||N<2)return{v:pick.score>.75?!wide:pick.V,L:null};
  // Vertical columns are read right to left, horizontal lines top to bottom.
  const V=pick.V,ord=pick.cols.map((o,j)=>({o,e:pick.est[j]})).sort((p,q)=>V?q.o.a0-p.o.a0:p.o.a0-q.o.a0),K=Math.min(ord.length,N);
  const use=ord.length>K?ord.slice().sort((p,q)=>q.e-p.e).slice(0,K).sort((p,q)=>V?q.o.a0-p.o.a0:p.o.a0-q.o.a0):ord;
  // Share the text across the columns so each holds about as many characters as fit its length, and no column starts with punctuation or a small kana.
  // When the text ends in 、 or 。 the last column looks most of a character short, since the mark sits at the top of its cell (and a faint one can be lost).
  const eS=use.reduce((x,u)=>x+u.e,0),endP=/^[、。，]$/,INF=1e9;let cut=null,bestC=INF,tail=0;
  // Dots at the very end often sit in a column of their own that is too faint to find, so the last column may or may not hold them.
  for(let i=N-1;i>=0&&/^[．…‥・.]+$/.test(cells[i].s);i--)tail+=cells[i].d;
  for(const sc of tail?[ND/eS,(ND-tail)/eS]:[ND/eS]){const cost=(i,j,k)=>{const len=cum[j]-cum[i],e=use[k].e*sc,d=j<N?len-e:endP.test(cells[j-1].s)?len-.7-e:len-e<=0?len-e:Math.max(0,len-e-tail);return d*d+(mNoStart.test(cells[i].s)?1.5:0)},D=[...Array(K+1)].map(()=>new Float64Array(N+1).fill(INF)),P=[...Array(K+1)].map(()=>new Int32Array(N+1));D[0][0]=0;
    for(let k=1;k<=K;k++)for(let j=k;j<=N-(K-k);j++)for(let i=k-1;i<j;i++){const v=D[k-1][i]+cost(i,j,k-1);if(v<D[k][j]){D[k][j]=v;P[k][j]=i}}
    const c2=D[K][N];if(c2<bestC){bestC=c2;cut=[N];for(let k=K;k>0;k--)cut.unshift(P[k][cut[0]])}}
  const f=pick.pitch/1.05/s/(V?NW:NH);
  const L=use.map((u,k)=>{const {a0,a1,q0,q1}=u.o,part=cells.slice(cut[k],cut[k+1]),X=V?a0:q0,Y=V?q0:a0,WW=V?a1-a0:q1-q0,HH=V?q1-q0:a1-a0;
    return{x:(bx+X/s)/NW,y:(by+Y/s)/NH,w:(WW/s)/NW,h:(HH/s)/NH,t:part.map(c=>c.s).join(''),f}}).filter(l=>l.t);
  return{v:V,L:L.length?L:null}}catch(e){return null}}
// ---- Fix text: correcting a word the .mokuro file (or a scan) misread ----
// Only the text laid over the page changes. The file and the picture stay as they are. A correction holds the bubble's text as it was read (o)
// and as it should be (n), one line per printed column, with the volume (its fingerprint, as for your reading place), the page and where the bubble is.
// So it finds its bubble again after the volume is removed and added again, and on your other devices. n is empty once a correction is undone.
// Kept in this browser and on the sheet's Fixes tab, one row each; the newer change wins.
const MFX=STORE+'-mfix';let mFxM=null;
const mFxAll=()=>mFxM||(mFxM=(()=>{try{return JSON.parse(localStorage.getItem(MFX)||'{}')||{}}catch(e){return{}}})());
const mFxKeep=()=>{try{localStorage.setItem(MFX,JSON.stringify(mFxAll()));return true}catch(e){return false}};
const mFxVol=()=>mg.meta.fp||'t'+fpHash(mg.meta.title||mg.meta.name||''),mShown=cs=>cs.map(c=>c.s).join(''),mFlat=s=>s.replace(/\n/g,'');
// The corrections for page i, by bubble. When two bubbles on a page read the same, each correction goes to the nearer one.
function mFxOn(i,bs){const out=new Map(),k=mFxVol();for(const f of Object.values(mFxAll()).filter(f=>f.k===k&&f.i===i&&f.n).sort((a,b)=>a.u-b.u)){let best=null,bd=Infinity;
    for(const b of bs){if(b.t!==f.o)continue;const d=Math.abs(b.x-f.x)+Math.abs(b.y-f.y);if(d<bd){bd=d;best=b}}if(best)out.set(best,f)}return out}
// Draw a bubble, with its correction when it has one. fx is what Fix text needs to know about it; was is the text as read, one entry per line.
function mFxDraw(w,b,im,i,f){let v=b,was=null;if(f){const L=f.n.split('\n');v=Object.assign({},b,{t:f.n,L:b.L&&b.L.length===L.length?b.L.map((l,k)=>Object.assign({},l,{t:L[k]})):null});
    was=(b.L&&b.L.length?b.L:mRows(b,im.clientWidth,im.clientHeight)).map(l=>mShown(mCells(l.t)))}
  const d=mDrawBlock(w,v,im);d._fx={i,o:b.t,x:b.x,y:b.y,f:f||null,ln:d._ln,was:was||d._ln}}
const mFxEl=fx=>[...document.querySelectorAll(`#mView .mpg[data-i="${fx.i}"] .mblk`)].find(e=>e._fx&&e._fx.o===fx.o&&e._fx.x===fx.x&&e._fx.y===fx.y);
// The text as it was read, the way it showed on the page (!! and !? in one space are half width).
const mFxWas=fx=>fx.was.map(l=>mCells(l).map(c=>c.tcy?mHalf(c.s):c.s).join('')).join('');
// Which lines hold characters i to i+len of a bubble: [first line, last line, where the first one starts].
function mFxSpan(ln,i,len){let a=0,at=0;while(a<ln.length-1&&i>=at+ln[a].length)at+=ln[a++].length;let b=a,e=at+ln[a].length;while(b<ln.length-1&&i+len>e)e+=ln[++b].length;return[a,b,at]}
// A corrected text goes back into the lines it came from: the part that didn't change keeps its lines.
function mFxSplit(old,t){if(old.length<2)return[t];const j=old.join(''),n=Math.min(j.length,t.length);let p=0,s=0;while(p<n&&j[p]===t[p])p++;while(s<n-p&&j[j.length-1-s]===t[t.length-1-s])s++;
  const out=[];let c=0,from=0;for(let k=0;k<old.length;k++){c+=old[k].length;const to=k===old.length-1?t.length:c<=p?c:c>=j.length-s?c+t.length-j.length:Math.min(c,t.length-s);out.push(t.slice(from,to));from=to}return out}
// Save a line's new text (empty, or the text as it was read, takes the correction off), draw the page again and look the word up again.
async function mFxSave(fx,a,b,t){t=t.replace(/\s+/g,' ').trim();const old=fx.ln.slice(a,b+1),same=fx.was.length===fx.ln.length;let ln;
  if(!t)ln=same?[...fx.ln.slice(0,a),...fx.was.slice(a,b+1),...fx.ln.slice(b+1)]:fx.was;else ln=[...fx.ln.slice(0,a),...mFxSplit(old,t),...fx.ln.slice(b+1)];
  const now=ln.join(''),off=now===fx.was.join('');if(now===fx.ln.join(''))return null;
  const k=mFxVol(),id=fx.f?fx.f.id:fpHash([k,fx.i,fx.o,fx.x.toFixed(3),fx.y.toFixed(3)].join('|'));
  const m=mFxAll(),prev=m[id];m[id]={id,k,i:fx.i,x:+fx.x.toFixed(4),y:+fx.y.toFixed(4),o:fx.o,n:off?'':ln.join('\n'),u:Date.now(),ti:mg.meta.title||mg.meta.name||''};
  if(!mFxKeep()){if(prev)m[id]=prev;else delete m[id];banner("This browser's storage is full, so the correction wasn't saved.",true);return null}
  posPush();mRedraw(fx.i);mCount(fx.i);const was=fx.ln.join('');let p=0;while(p<was.length&&p<now.length&&was[p]===now[p])p++;return Math.min(p,now.length-1)}
// The popup turns into one box with the printed line the word is in. The word is picked, so typing replaces it.
function mFxOpen(el,ctx,back){const c=ctx.fix,fx=c.fx,[a,b,at]=mFxSpan(fx.ln,c.i,c.len),t=fx.ln.slice(a,b+1).join('');
  el.innerHTML=`<button type="button" class="dlkx" aria-label="Close">×</button><form class="dlfx" lang="en"><label for="mFxT">Type what the page shows</label>
    <input id="mFxT" lang="ja" type="text" value="${esc(t)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
    <div class="dlrow"><button type="submit" class="prim">Save</button><button type="button" data-fx="no">Cancel</button>${fx.f&&(fx.was.length!==fx.ln.length||fx.was.slice(a,b+1).join('')!==t)?'<button type="button" data-fx="un">Undo fix</button>':''}</div></form>`;
  const q=el.querySelector('input'),V=window.visualViewport,A=ctx.avoid,v=$('mView');
  // On a phone the keyboard takes the lower half of the screen. The box goes under the bubble in what's left, and a bubble low on the page is
  // lifted out from behind the keyboard while you type, so you can read it.
  const place=()=>{if(!el.isConnected)return;const Z=dSee();if(!Z&&el._see)dPlace(el,ctx);el.style.maxHeight='none';if(!Z&&innerWidth>=640&&(!V||V.height>innerHeight-120)){v.style.transform='';return}
    if(Z)return placeZ(Z);const m=10,H=V?V.height:innerHeight,o=V?V.offsetTop:0,R=el.getBoundingClientRect(),h=R.height,side=R.left>=A.right||R.right<=A.left,low=side?A.bottom:A.bottom+m+h,up=Math.max(0,Math.min(low+m-o-H,A.top-o-m));
    v.style.transform=up?`translateY(${-Math.round(up)}px)`:'';let y=side?A.top-up:A.bottom-up+m;if(!side&&y+h>o+H-m&&A.top-up-m-h>=o)y=A.top-up-m-h;y=Math.min(Math.max(o+m,y),o+H-h-m);Object.assign(el.style,{top:Math.round(y)+'px',bottom:'auto'})};
  // The same with the page zoomed in by the browser: laid out for the part you see, above the keyboard.
  const placeZ=Z=>{const m=10,S=el.style,B=dSeeAt(Z,A);S.transform='';S.transformOrigin='0 0';const h=el.getBoundingClientRect().height,w=parseFloat(S.width)||300,low=B.bottom+m+h,up=Math.max(0,Math.min(low+m-Z.H,B.top-m));
    v.style.transform=up?`translateY(${-Math.round(up/Z.s)}px)`:'';let y=B.bottom-up+m;if(y+h>Z.H-m&&B.top-up-m-h>=0)y=B.top-up-m-h;y=Math.min(Math.max(m,y),Z.H-h-m);
    el._see=Z.s;Object.assign(S,{left:Z.x+Math.min(Math.max(m,B.left+B.width/2-w/2),Math.max(m,Z.W-w-m))/Z.s+'px',top:Z.y+y/Z.s+'px',bottom:'auto',right:'auto',transform:`scale(${1/Z.s})`})};
  const end=()=>{el._fix=el._off=null;v.style.transform='';if(V)V.removeEventListener('resize',place),V.removeEventListener('scroll',place)};el._off=end;
  el._fix=()=>{end();back();dPlace(el,ctx)};
  const done=async x=>{const n=await mFxSave(fx,a,b,x),e=n===null?null:mFxEl(fx);if(n===null)return el._fix&&el._fix();end();dClose();dLast=null;if(!e)return;const{t,map}=mnText(e);if(map[n])await dGo(dCut({full:t,all:map,blk:e},n),ctx.x,ctx.y,true)};
  q.onkeydown=e=>{if(mg)mg.last=Date.now();if(e.key!=='Escape')e.stopPropagation()};
  el.querySelector('form').onsubmit=e=>{e.preventDefault();done(q.value)};
  el.querySelector('[data-fx=no]').onclick=()=>el._fix();const u=el.querySelector('[data-fx=un]');if(u)u.onclick=()=>done('');
  place();if(V)V.addEventListener('resize',place),V.addEventListener('scroll',place);q.focus({preventScroll:true});q.setSelectionRange(c.i-at,c.i-at+c.len)}
// A tap on characters that aren't a dictionary word: just Fix text.
// Selecting text in a bubble. Each printed line is its own block, so the browser's triple-click takes one line: here it takes the whole
// bubble. A click anywhere off the bubbles lets go of selected text (page pictures can't be selected, so the browser leaves it), and
// does only that: it doesn't also turn the page.
function mSelAll(b){const ls=b.querySelectorAll('.mln'),r=document.createRange(),s=getSelection();if(ls.length){r.setStart(ls[0],0);const z=ls[ls.length-1];r.setEnd(z,z.childNodes.length)}else r.selectNodeContents(b);s.removeAllRanges();s.addRange(r)}
// A subtitle on two lines goes the same way: the browser would take only one of them.
document.addEventListener('mousedown',e=>{const u=e.detail===3&&e.button===0&&e.target.closest&&e.target.closest('#ytSub,#scSub');if(u){e.preventDefault();const r=document.createRange();r.selectNodeContents(u);getSelection().removeAllRanges();getSelection().addRange(r);return}
  if(!mg)return;mg.selOff=false;if(e.button!==0||mg.ocrMode||!e.target.closest)return;const b=e.target.closest('#mView .mblk'),s=getSelection();
  if(b){if(e.detail===3){e.preventDefault();mSelAll(b)}return}
  if(!(s+'')||e.target.closest('.dlk')||!s.anchorNode||!$('mView').contains(s.anchorNode))return;s.removeAllRanges();mg.selOff=!!e.target.closest('#mView')},true);
function mFxNone(full,ctx){const el=document.createElement('div');el.className='dlk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Dictionary');
  const draw=()=>{el.innerHTML=`<button type="button" class="dlkx" aria-label="Close">×</button><div class="dlst" lang="en">No match for <b lang="ja">${esc(full.substr(ctx.fix.i,ctx.fix.len))}</b></div>${trOutH(el)}<div class="dlf" lang="en"><button type="button" class="lnk" data-fx="go">Fix text</button>${trLink(el,ctx)}</div>`};
  draw();fsTop().append(el);dPop=el;el._ctx=ctx;dPlace(el,ctx);
  el.onclick=e=>{e.stopPropagation();if(e.target.closest('.dlkx'))dClose();else if(e.target.closest('[data-fx=go]'))mFxOpen(el,ctx,draw);else if(!el._fix&&e.target.closest('[data-tr]'))trTap(el,ctx,draw)}}
// Corrections sync on the sheet's Fixes tab, one row each. Rows changed on another device since are taken in; newer ones here are written.
const MFXH=['ID','Title','Page','Read as','Corrected to','Changed','Volume','Place'],mFxRow=f=>[f.id,f.ti||'',f.i+1,f.o,f.n,f.u,f.k,f.x+','+f.y];
const OKF=STORE+'-okf';
async function mFxSync(id){const TK=STORE+'-fixtab',t0=Date.now();if(ls.get(TK)!==id){const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title);
    if(!have.includes('Fixes')){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:[{addSheet:{properties:{title:'Fixes',gridProperties:{frozenRowCount:1}}}}]})});
      await api(`${SHEETS}/${id}/values/Fixes!A1?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values:[MFXH]})})}ls.set(TK,id)}
  let r;try{r=await api(`${SHEETS}/${id}/values/Fixes!A2:H?valueRenderOption=UNFORMATTED_VALUE`)}catch(e){ls.del(TK);throw e}
  const m=mFxAll(),row=new Map(),got=new Set();((r&&r.values)||[]).forEach((x,i)=>{if(!x[0]||!x[6])return;const [px,py]=String(x[7]||'').split(',').map(Number),f={id:String(x[0]),k:String(x[6]),i:(+x[2]||1)-1,x:px||0,y:py||0,o:String(x[3]??''),n:String(x[4]??''),u:+x[5]||0,ti:String(x[1]??'')},o=row.get(f.id);
    if(o&&o[1]>=f.u)return;row.set(f.id,[i+2,f.u]);if(!m[f.id]||f.u>m[f.id].u){m[f.id]=f;got.add(f)}});
  if(got.size){mFxKeep();if(mg&&!(dPop&&dPop._fix))new Set([...got].filter(f=>f.k===mFxVol()).map(f=>f.i)).forEach(mRedraw)}
  const out=Object.values(m).filter(f=>!row.has(f.id)||f.u>row.get(f.id)[1]),upd=out.filter(f=>row.has(f.id)),add=out.filter(f=>!row.has(f.id));
  if(upd.length)await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:upd.map(f=>({range:`Fixes!A${row.get(f.id)[0]}`,values:[mFxRow(f)]}))})});
  if(add.length)await api(`${SHEETS}/${id}/values/Fixes!A1:H:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:add.map(mFxRow)})});ls.set(OKF,String(t0))}
function mSpread(){const p=mg.pref,i=mg.meta.page||0;if(p.scroll)return[i];if(!p.two||i===0)return[i];return i+1<mg.names.length?[i,i+1]:[i]}
function mPage(i,u){const w=document.createElement('div');w.className='mpg';w.dataset.i=i;const im=document.createElement('img');im.alt='';im.draggable=false;w.append(im);
  w._draw=()=>{if(!im.complete||!im.naturalWidth)return;if(mg&&mg.pin){w._late=1;return}w._late=0;w._cw=im.clientWidth;w.querySelectorAll('.mblk').forEach(e=>e.remove());let fresh=mJoinPage(mg.meta,mg.names[i],im,i);const bs=mBlocks(i),fx=mFxOn(i,bs);for(const b of bs){if(!b.fs&&b.lv!==8){const r=mLines(im,b);if(r){b.v=r.v;b.L=r.L||0}else b.L=0;b.lv=8;fresh=true}mFxDraw(w,b,im,i,fx.get(b))}
    if(fresh)mMetaPut(mg.meta).catch(()=>{});vsBub(w,i);mnManga(i,false);
    if(gvOnPage(i))gvSoon(i)};
  im.onload=()=>{if(mg&&!mg.ar){mg.ar=im.naturalHeight/im.naturalWidth;$('mView').style.setProperty('--ar',mg.ar)}w.classList.add('in');w._draw()};if(u)im.src=u;w._img=im;
  // The picture can change size after its text was laid out (the page beside it loads, a bar opens), so the text is laid out again.
  if(window.ResizeObserver)new ResizeObserver(()=>{if(w._cw&&im.clientWidth&&Math.abs(im.clientWidth-w._cw)>1)w._draw()}).observe(im);return w}
function mRedraw(i){const w=document.querySelector(`#mView .mpg[data-i="${i}"]`);if(w&&w._draw)w._draw()}
// Pages you have had on screen for 4 seconds count as read.
function mSee(i){gvSoon(i);if(mg.seen.has(i))return;mg.seen.add(i);setTimeout(()=>{if(mg&&!mg.held&&!mg.idle&&(mg.pref.scroll?mg.vis.has(i)||!!(mg.zm&&mg.zm.z&&mg.meta.page===i):mSpread().includes(i))){mg.viewed.add(i);mCount(i)}else if(mg)mg.seen.delete(i)},4000)}
// Scroll mode: every page in one row, read sideways like a printed volume (right to left unless the reader is set left to right). Images load as they come near the screen.
function mScrollBuild(){if(mg.obs)mg.obs.forEach(o=>o.disconnect());const v=$('mView');v.innerHTML='';v.classList.add('scroll');v.classList.toggle('rtl',mg.pref.rtl);mg.vis=new Set();
  const load=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const w=e.target;load.unobserve(w);mUrl(+w.dataset.i).then(u=>{if(mg&&u)w._img.src=u})}},{root:v,rootMargin:'0px 150%'});
  const watch=new IntersectionObserver(es=>{if(!mg)return;for(const e of es){const i=+e.target.dataset.i;if(e.intersectionRatio>=.5){mg.vis.add(i);mSee(i)}else mg.vis.delete(i)}},{root:v,threshold:[0,.25,.5,.75,1]});
  // Your place is the page at the reading edge, and it changes only when you move. When the pages change size (a bar opens, full screen,
  // the window, a picture loading) the row is put back to the same spot instead.
  mg.anc={i:mg.meta.page||0,o:0};mg.kx=null;const keep=window.ResizeObserver?new ResizeObserver(()=>mKeep()):{observe(){},disconnect(){}};keep.observe(v);
  v.onscroll=()=>{if(!mg||!mg.pref.scroll||!mg.anc)return;mPeekHold($('mgr'),mg);if(mg.wz!==mSize()){mKeep();return}if(mg.kx!==null&&(Math.abs(v.scrollLeft-mg.kx)<2||mg.kw!==v.scrollWidth)){mKeep();return}mg.kx=null;const a=mAt(!!(mg.zm&&mg.zm.z));if(!a)return;mg.anc=a;if(a.p!==mg.meta.page&&!(mg.zm&&mg.zm.on.has(a.p))){mg.meta.page=a.p;mScrollAt(a.p);if(mg.zm&&mg.zm.z)mSee(a.p)}};
  mg.obs=[load,watch,keep];for(let i=0;i<mg.names.length;i++){const w=mPage(i,null);v.append(w);load.observe(w);watch.observe(w);keep.observe(w)}
  mKeep();mScrollAt(mg.meta.page||0)}
const mSize=()=>{const v=$('mView');return v.clientWidth+'x'+v.clientHeight};
// Where the reading edge is: page i, and how far into it (o, a share of its width). p is the page that counts as yours: the next one once
// more than half of i has gone by, and the last page when the row is at its end. raw keeps o exact, for a pinch, where rounding it would show.
function mAt(raw){const v=$('mView'),rtl=mg.pref.rtl,R=v.getBoundingClientRect(),ps=v.children,n=ps.length;if(!n||!R.width)return null;
  let lo=0,hi=n-1;const d=k=>{const P=ps[k].getBoundingClientRect();return rtl?R.right-P.left:P.right-R.left};while(lo<hi){const m=(lo+hi)>>1;if(d(m)>1)hi=m;else lo=m+1}
  const w=ps[lo].getBoundingClientRect().width||1,o=Math.min(1,1-d(lo)/w);let p=o>.5&&lo<n-1?lo+1:lo;
  if(lo>0&&Math.abs(v.scrollLeft)+v.clientWidth>=v.scrollWidth-2)p=n-1;return{i:lo,o:!raw&&Math.abs(o)<.01?0:o,p}}
function mKeep(){if(!mg||!mg.pref.scroll||!mg.anc)return;const v=$('mView'),w=v.children[mg.anc.i];if(!w)return;const R=v.getBoundingClientRect(),P=w.getBoundingClientRect(),x=mg.anc.o*P.width;
  const dx=mg.pref.rtl?P.right-x-R.right:P.left+x-R.left;if(Math.abs(dx)>1){v.scrollBy({left:dx});mg.kx=v.scrollLeft}mg.kw=v.scrollWidth;mg.wz=mSize()}
function mScrollAt(i){if(mg.pref.auto&&!mHasMk(i))mQueue([i].concat(mNextIdx([i])));clearTimeout(mg.ps);mg.ps=setTimeout(()=>mMetaPut(mg&&mg.meta).catch(()=>{}),1000);mPosNote();mStatus()}
// On a visit (spot.js) your page is looked at once the pages have settled, so a flick past it isn't taken for reading.
function mPosNote(){if(mg.meta.at0){clearTimeout(mg.vt);mg.vt=setTimeout(mVisit,300)}clearTimeout(mg.pn);mg.pn=setTimeout(()=>mPosWrite(),6000)}
function mVisit(){if(!mg||!mg.vt)return;clearTimeout(mg.vt);mg.vt=0;vsPast(mg,'page')}
function mPosWrite(now){if(!mg)return;if(now)mVisit();clearTimeout(mg.pn);if(posPut(mg.meta,mg.meta.page||0,'m')){mMetaPut(mg.meta).catch(()=>{});const j=$('mJump');if(j&&!j._t)j.hidden=true;if(now)posPush()}}
function mPosCheck(){if(!mg)return;const P=posNewer(mg.meta,mg.meta.page||0);if(!P||P.p>=mg.names.length)return;
  posTip('mJump','Your other device is on page '+(P.p+1)+'. Go there',()=>{mg.meta.page=mg.p0=P.p;mg.meta.pt=P.t;mMetaPut(mg.meta).catch(()=>{});if(mg.pref.scroll){mScrollTo(P.p,false);mScrollAt(P.p)}else mShow()})}
function mScrollOff(){$('mView').onscroll=null;mg.anc=null;if(mg.obs)mg.obs.forEach(o=>o.disconnect());mg.obs=null;$('mView').classList.remove('scroll','rtl')}
// Bring page i to the reading edge: the right edge when reading right to left, the left edge otherwise.
function mScrollTo(i,smooth){const v=$('mView'),w=v.querySelector(`.mpg[data-i="${i}"]`);if(!w)return;const R=v.getBoundingClientRect(),P=w.getBoundingClientRect(),dx=mg.pref.rtl?P.right-R.right:P.left-R.left;if(!smooth){mg.anc={i,o:0};mKeep();return}v.scrollBy({left:dx,behavior:'smooth'})}
async function mShow(){if(mg.zm){mg.zm=null;$('mView').classList.remove('zoom','drag');$('mView').style.removeProperty('--zf')}if(mg.pref.scroll){mScrollBuild();return}mScrollOff();const v=$('mView'),idx=mSpread(),my=++mg.seq;const pages=await Promise.all(idx.map(async i=>({i,u:await mUrl(i)})));if(my!==mg.seq)return;
  const order=mg.pref.rtl?pages.slice().reverse():pages;v.innerHTML='';
  for(const {i,u} of order)v.append(mPage(i,u));
  for(const i of idx)mSee(i);
  if(mg.pref.auto&&!mHasMk(idx[0]))mQueue(idx.concat(mNextIdx(idx)));
  mg.meta.page=idx[0];clearTimeout(mg.ps);mg.ps=setTimeout(()=>mMetaPut(mg&&mg.meta).catch(()=>{}),1000);mPosNote();mStatus();
  [idx[idx.length-1]+1,idx[idx.length-1]+2].forEach(j=>{if(j<mg.names.length)mUrl(j)})}
function mCount(i){if(!mg||!mg.viewed.has(i))return;const n=mBlocks(i).reduce((a,b)=>a+(b.t.match(CJ)||[]).length,0),prev=mg.counted.get(i)||0;if(n>prev){if(!prev)mg.tp=(mg.tp||0)+1;mg.ch+=n-prev;mg.counted.set(i,n);mStatus();mtRead(mg,mBlocks(i).map(b=>b.t.replace(/\s/g,'')).join('\n'))}mnManga(i,true)}
function mHasMk(i){const m=mg.meta;if(!m.mk||!m.mk.pages)return false;const base=mg.names[i].split('/').pop();return m.mk.pages.some(p=>p.img_path&&p.img_path.split('/').pop()===base)||m.mk.pages.length===mg.names.length}
function mNextIdx(idx){const a=[],l=idx[idx.length-1];for(let j=l+1;j<=l+2&&j<mg.names.length;j++)a.push(j);return a}
// Double-click with the mouse: twice the size, with the spot you pointed at staying under the pointer. Drag to move around, and double-click
// again (or press Esc) to go back to where you were. Pages are laid out again at the new size, so the text over them stays in place.
const mFixed=raw=>{const v=$('mView');mg.anc=mAt(raw)||mg.anc;mg.kx=null;mg.kw=v.scrollWidth;mg.wz=mSize()};
// Where you were when a zoom began: the spot, your page and the pages on screen.
const mZm=v=>{const V=v.getBoundingClientRect();return{anc:mg.anc,p:mg.meta.page||0,on:new Set([...v.children].filter(x=>{const r=x.getBoundingClientRect();return r.right>V.left&&r.left<V.right}).map(x=>+x.dataset.i))}};
function mZoom(e){const v=$('mView'),S=mg.pref.scroll;if(mg.zm){mZoomOff();return}
  const w=e.target.closest('.mpg')||[...v.children].find(x=>{const r=x.getBoundingClientRect();return e.clientX>=r.left-4&&e.clientX<=r.right+4});if(!w||!w._img||!w._img.clientHeight)return;
  const R=w.getBoundingClientRect(),fx=Math.min(1,Math.max(0,(e.clientX-R.left)/R.width)),fy=Math.min(1,Math.max(0,(e.clientY-R.top)/R.height));mg.zm=mZm(v);
  if(!S)v.querySelectorAll('.mpg img').forEach(im=>im.style.setProperty('--zh',im.clientHeight*2+'px'));v.classList.add('zoom');
  const Q=w.getBoundingClientRect();v.scrollBy({left:Q.left+fx*Q.width-e.clientX,top:Q.top+fy*Q.height-e.clientY});if(S)mFixed()}
function mZoomOff(){const z=mg&&mg.zm;if(!z)return;const v=$('mView'),S=mg.pref.scroll,a=S?mAt():null;mg.zm=null;v.classList.remove('zoom','drag');v.style.removeProperty('--zf');v.scrollTop=0;
  if(!S){v.scrollLeft=0;v.querySelectorAll('.mpg img').forEach(im=>im.style.removeProperty('--zh'));return}
  // Still among the pages you zoomed in from: back to the same spot. Moved on to others: stay with the page you're on.
  mg.anc=!a||z.on.has(a.p)?z.anc:{i:a.p,o:0};mKeep();const p=!a||z.on.has(a.p)?z.p:a.p;if(p!==mg.meta.page){mg.meta.page=p;mScrollAt(p)}}
// Pinch in full screen on a touch screen. In a window the browser's own page zoom does it, but browsers switch that off in full screen, so there
// the page grows and shrinks around the point between the two fingers, up to four times, and one finger moves it around (the browser scrolls it).
// Back at normal size it returns to where you were. Leaving full screen ends the zoom, since a pinch in a window couldn't undo it.
// Pages are laid out at each new size, and the text over them is redrawn once the fingers are off: redrawing it earlier could take away the
// element a finger started on, and with it the rest of that finger's events.
const MZMAX=4;
// Sets the browser's own page zoom back to normal. Says whether it was zoomed.
function mPgOut(){const V=window.visualViewport,t=document.querySelector('meta[name=viewport]');if(!V||V.scale<=1.01||!t)return false;if(!/maximum-scale/.test(t.content)){const c=t.content;t.content=c+', maximum-scale=1';setTimeout(()=>{t.content=c},300)}return true}
// Double tap with a finger: the same zoom as the double-click, on that spot, and another double tap goes back to normal size (after a pinch too).
// The browser tells of a tap only when the finger is off, so a first tap that would turn the page or show the bars waits MTAP to see whether a
// second press begins on the same spot. Everything else goes at once: bubbles, a tap somewhere else, and a page turn that follows another one
// (MRUN), so going through pages tap after tap has only the first tap wait. Tapping so fast that the first two look like a double tap shows
// at the third: the zoom is taken back and all three turn a page.
const MTAP=220,MRUN=600;
function mTaps(v){let t=null,turned=0;const fin=run=>{const a=t;t=null;if(!a)return;clearTimeout(a.id);if(run&&a.go&&mg)a.go()};
  v.addEventListener('pointerdown',e=>{if(!t)return;if(e.pointerType!=='mouse'&&e.isPrimary!==false&&!mg.ocrMode&&!e.target.closest('.mblk')&&e.timeStamp-t.at<MTAP&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<40){
    // The second press. Held down or moved it won't end in a click, and then the first tap still counts.
    clearTimeout(t.id);t.two=true;t.id=setTimeout(()=>fin(true),350)}else fin(true)});
  v.addEventListener('pointercancel',()=>{if(t&&t.two)fin(true)});
  return{stop:()=>fin(false),tap:(e,go,turn)=>{const f=turn?()=>{turned=Date.now();go()}:go;if(t&&t.two){const t0=t.run;fin(false);if(dPop&&dPop._fix)return;getSelection().removeAllRanges();if(t0){mZoomOff();for(let k=0;k<3;k++)t0();return}
      if(!mg.zm&&mPgOut())return;mZoom(e);if(turn&&mg.zm)t={x:e.clientX,y:e.clientY,at:e.timeStamp,run:f,id:setTimeout(()=>fin(true),MTAP)};return}
    fin(true);if(turn&&Date.now()-turned<MRUN){f();return}t={x:e.clientX,y:e.clientY,at:e.timeStamp,go:f,id:setTimeout(()=>fin(true),MTAP)}}}}
function mPinch(v,stop){let P=null,raf=0;const kids=()=>[...v.children].filter(w=>w._img),near=x=>{let b=null,bd=1e9;for(const w of kids()){const r=w.getBoundingClientRect(),d=x<r.left?r.left-x:x>r.right?x-r.right:0;if(d<bd){bd=d;b=w}}return b};
  const two=e=>{const t=[...e.touches].filter(t=>v.contains(t.target));return t.length===2?{x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2,d:Math.max(20,Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY))}:null};
  const hold=(x,y)=>{const w=near(x);if(!w||!w._img.clientHeight)return false;const R=w.getBoundingClientRect(),c=k=>Math.min(1,Math.max(0,k));Object.assign(P,{w,fx:c((x-R.left)/R.width),fy:c((y-R.top)/R.height)});return true};
  const lay=()=>{raf=0;if(!P||!P.on||!P.m)return;if(!mg||!mg.zm||!P.w.isConnected){P.on=false;return}const S=mg.pref.scroll,z=Math.min(MZMAX,Math.max(1,P.z0*P.m.d/P.d0));mg.zm.z=z;v.style.setProperty('--zf',z);
    if(!S)kids().forEach(w=>w._img.style.setProperty('--zh',w._zb*z+'px'));const Q=P.w.getBoundingClientRect();v.scrollBy({left:Q.left+P.fx*Q.width-P.m.x,top:Q.top+P.fy*Q.height-P.m.y,behavior:'instant'});if(S)mFixed(true)};
  const size=()=>{if(raf){cancelAnimationFrame(raf);lay()}if(P&&P.on){P.on=false;v.classList.remove('pin');if(mg.zm&&mg.zm.z<1.08)mZoomOff()}};
  const draw=()=>{const V=v.getBoundingClientRect(),off=w=>{const r=w.getBoundingClientRect();return Math.max(0,V.left-r.right,r.left-V.right)},ws=kids().filter(w=>w._late||w._cw&&Math.abs(w._img.clientWidth-w._cw)>1).map(w=>[off(w),w]).sort((a,b)=>a[0]-b[0]);
    const go=()=>{if(!mg||mg.pin)return;let n=0;while(ws.length&&(ws[0][0]===0||n++<3)){const w=ws.shift()[1];if(w.isConnected)w._draw()}if(ws.length)setTimeout(go,30)};go()};
  const end=()=>{if(!P)return;size();P=null;mg.pin=false;mg.panned=Date.now();draw()};
  v.addEventListener('touchstart',e=>{if(!mg)return;if(e.touches.length===1){if(P)end();return}const m=two(e);if(!P&&!fsNow())return;if(!m||dPop&&dPop._fix){if(P){size();if(e.cancelable)e.preventDefault()}return}
    if(e.cancelable)e.preventDefault();stop();if(P)size();if(dPop){dClose();dLast=null}mg.pin=true;P={d0:m.d,on:false};if(!hold(m.x,m.y))P.no=true},{passive:false});
  v.addEventListener('touchmove',e=>{if(!P||!mg)return;if(e.cancelable)e.preventDefault();const m=two(e);
    // One finger lifted, the other still down: it goes on moving the page.
    if(!m){const t=e.touches[0];if(e.touches.length===1&&mg.zm){if(P.t)v.scrollBy({left:P.t.x-t.clientX,top:P.t.y-t.clientY,behavior:'instant'});P.t={x:t.clientX,y:t.clientY}}return}
    if(P.no)return;if(!P.on){const k=m.d/P.d0;if(mg.zm?Math.abs(k-1)<.04&&Math.hypot(m.x-(P.x??(P.x=m.x)),m.y-(P.y??(P.y=m.y)))<8:k<1.04)return;
      if(!mg.zm){mg.zm=mZm(v);if(!mg.pref.scroll)kids().forEach(w=>{w._zb=w._img.clientHeight})}else if(!mg.pref.scroll&&!mg.zm.z)kids().forEach(w=>{w._zb=w._img.clientHeight/2});
      getSelection().removeAllRanges();P.z0=mg.zm.z||(v.classList.contains('zoom')?2:1);P.d0=m.d;if(!hold(m.x,m.y))return;P.on=true;mg.zm.z=P.z0;v.style.setProperty('--zf',P.z0);if(!mg.pref.scroll)kids().forEach(w=>w._img.style.setProperty('--zh',w._zb*P.z0+'px'));v.classList.add('zoom','pin')}
    P.m=m;if(!raf)raf=requestAnimationFrame(lay)},{passive:false});
  ['touchend','touchcancel'].forEach(k=>v.addEventListener(k,e=>{if(!P||!mg)return;if(k==='touchend'&&e.cancelable)e.preventDefault();size();P.t=null;if(!e.touches.length)end()},{passive:false}));
  // A browser that keeps its own page zoom on the way into full screen would leave you stuck in it, so it's set back to normal size there.
  const fs=()=>{if(!v.isConnected||!mg){FSE.forEach(k=>document.removeEventListener(k,fs));return}if(!fsNow()){end();if(mg.zm&&mg.zm.z)mZoomOff();return}
    setTimeout(()=>{if(fsNow())mPgOut()},400)},FSE=['fullscreenchange','tsfill'];
  FSE.forEach(k=>document.addEventListener(k,fs))}
function mGo(d){if(mg.pref.scroll){const v=$('mView');v.scrollBy({left:(mg.pref.rtl?-d:d)*v.clientWidth*.9,behavior:'smooth'});return}const p=mg.pref,i=mg.meta.page||0,step=p.two&&i!==0?2:1;let n=d>0?i+(p.two&&i===0?1:step):i-(p.two?2:1);if(p.two&&d<0&&n===0-1)n=0;
  n=Math.max(0,Math.min(mg.names.length-1,n));if(n!==i){mg.meta.page=n;mShow()}}
// Focus: fill the screen, hide the bars until the mouse moves.
// In focus mode the bars come back only when the pointer reaches the very top or bottom of the screen (a finger gets a little more room),
// so text near the top of a page can be pointed at without a bar covering it. They stay while the pointer is on them and go as soon as it leaves.
// The scroll bar opens them too, and the bottom one sits just above it (--sb), so the page number or percentage shows while you drag it. The
// browser sends no mouse moves during such a drag, so scrolling keeps the bars open (mPeekHold).
function mEdge(e){const t=e.touches&&e.touches[0],p=t||e,z=t?24:6;return p.clientY<=z||p.clientY>=innerHeight-1-z}
const mPeekGo=(wrap,h,ms)=>{clearTimeout(h.pk);h.pk=setTimeout(()=>{h.po=0;if(wrap.isConnected)wrap.classList.remove('peek')},ms)};
const mPeekHold=(wrap,h)=>{if(wrap&&!h.po&&wrap.classList.contains('peek'))mPeekGo(wrap,h,2200)};
function mPeek(wrap,h,e){if(!wrap.classList.contains('focus')||(e.type!=='mousemove'&&e.type!=='touchstart'))return;const on=wrap.classList.contains('peek'),sc=wrap.querySelector('#mView,#rScr');
  const bar=e.type==='mousemove'&&sc&&e.target===sc&&(r=>e.clientY-r.top>=sc.clientHeight||e.clientX-r.left>=sc.clientWidth)(sc.getBoundingClientRect());
  if(mEdge(e)||bar||on&&e.target.closest&&e.target.closest('.rbar,.rst')){h.po=0;if(!on)wrap.style.setProperty('--sb',(sc?sc.offsetHeight-sc.clientHeight:0)+'px');wrap.classList.add('peek');mPeekGo(wrap,h,2200)}else if(on&&!h.po){h.po=1;mPeekGo(wrap,h,250)}}
// The whole page goes full screen, not only the reader, so the word popup, the kanji page, sheets and notes show over it and look as they do in a window.
function mFocus(on){const w=$('mgr');if(!w)return;on=on===undefined?!w.classList.contains('focus'):on;w.classList.toggle('focus',on);w.classList.remove('peek');rFsSay($('mFull'),on);
  if(on&&fsWin()){mg.fsOn=false;fsFill('#000000')}else if(on){mg.fsOn=false;const R=document.documentElement;if(R.requestFullscreen&&!document.fullscreenElement)R.requestFullscreen().then(()=>{if(mg)mg.fsOn=true}).catch(()=>{})}else{mg.fsOn=false;fsFill('');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
  setTimeout(()=>{if(!mg)return;if(mg.pref.scroll){mKeep();document.querySelectorAll('#mView .mpg').forEach(x=>x._draw&&x._draw())}else mShow()},150);$('mView').focus()}
// Scan a box: a note over the page says the mode is on, also in full screen, with Done (or Escape) to leave. It also shows how the reading goes.
function mScan(on){mg.ocrMode=on;$('mgr').classList.toggle('ocr',on);$('mOcrB').textContent=on?'Stop scanning':'Scan a box';$('mScan').hidden=!on;mg.ocrMsg='';mStatus();$('mView').focus({preventScroll:true})}
function mStatus(){if(!mg)return;if(mg.ocrMode)$('mScanT').textContent=mg.ocrMsg||'Drag a box around a speech bubble.';const sp=mg.sec>=60&&mg.ch?Math.round(mg.ch/(mg.sec/60)):0,last=mSpread().slice(-1)[0],pv=mg.viewed.size;
  rRecPill(mg,$('mRec'));const why=gvSay();$('mSt').textContent=(why?why+' · ':'')+(mg.idle?'Logging paused after 5 minutes with no activity, and those last 3 minutes were taken off. Press Resume to go on. · ':'')+(mg.ocrMsg?mg.ocrMsg+' · ':(!mg.pref.auto&&!mg.meta.mk&&(mg.hinted===undefined||mg.hinted===(mg.meta.page||0))?(mg.hinted=mg.meta.page||0,'This manga has no text yet. To read it, use Scan all pages or Scan a box in the ⋯ menu. · '):''))+
    `Page ${last+1} of ${mg.names.length}`+(pv?` · ${pv} page${pv===1?'':'s'} and ${mg.ch.toLocaleString()} characters this session`:'')+(sp?` · ${sp.toLocaleString()} per minute`:'')}
function mCommit(final){if(!mg)return;rsNote(mg);const left=mg.sec-mg.done-(final?0:RHOLD),m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;mg.done+=m*60;
  ssLog(2,m,{t:mg.meta.title||mg.meta.name||'',src:'Manga reader',link:mg.meta.link});refresh();opSave()}
async function mClose(){if(!mg)return;mVisit();vsDone(mg.meta,'page');const w=mg.meta.at0?null:fnManga(),met=mtLine(mg);dictAway();clearInterval(mg.tick);mCommit(true);mPosWrite(true);const m=mg.meta,added=Math.round(mg.done/60),lk=m.link&&st.bc.some(b=>b.t===m.link&&!b.st)?m.link:'';m.sec=(m.sec||0)+mg.sec;
  // A title counted in pages takes the page you stopped on, so its bar moves and other devices see it. Reaching the last page shows Mark finished.
  {const b=lk&&!m.at0&&st.bc.find(b=>b.t===lk&&!b.st);if(b&&uOf(b)==='pages'){if(!b.v&&m.pages)b.v=m.pages;const p=(m.page||0)+1;if(p>(b.r||0)){b.r=b.v?Math.min(b.v,p):p;refresh()}}}m.ch=(m.ch||0)+mg.ch;rsNote(mg);await mMetaPut(m).catch(()=>{});
  if(m.tdk&&!m.at0&&(m.page||0)>=(m.pages||1)-1&&typeof imDoneSet==='function')imDoneSet(m.tdk,true);
  mg.urls.forEach(u=>u&&URL.revokeObjectURL(u));if(mg.obs)mg.obs.forEach(o=>o.disconnect());fsFill('');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.removeEventListener(ev,mg.act));$('mgr').remove();mg=null;mnClear();const v=vs;vsOff();opSave();if(!v||added)fnClose(m,w||{at:''},{m:added,to:lk,d:key(today()),k:'m',met});if(!v)mnAfter()}
// Reading a bubble: crop the box from the full-size page and run manga-ocr (the model mokuro uses) in the browser.
// All model work runs in a background worker, so the page never freezes (Chrome closes tabs that stop responding).
const MWORK=`importScripts('ORTBASEort.webgpu.min.js');ort.env.wasm.wasmPaths='ORTBASE';ort.env.wasm.numThreads=1;let det,enc,dec,runs=0;const o={executionProviders:['wasm']};
onmessage=async e=>{const d=e.data;try{let res=true,tr=[];
  if(d.cmd==='loadDet')det=await ort.InferenceSession.create(d.buf,o);
  else if(d.cmd==='loadEnc'||d.cmd==='loadDec'){let s,gpu=false;if(!d.cpu&&self.navigator&&navigator.gpu){try{s=await ort.InferenceSession.create(d.buf.slice(0),{executionProviders:['webgpu']});gpu=true}catch(e){}}
    if(!s)s=await ort.InferenceSession.create(d.buf,o);const prev=d.cmd==='loadEnc'?enc:dec;if(d.cmd==='loadEnc')enc=s;else dec=s;if(prev&&prev!==s&&!runs)try{await prev.release()}catch(e){}res=gpu}
  else if(d.cmd==='det'){const out=(await det.run({[det.inputNames[0]]:new ort.Tensor('float32',d.a,[1,3,448,448])}))[det.outputNames[0]];res={data:out.data,dims:out.dims};}
  else if(d.cmd==='ocr'){const E=enc,Dc=dec;runs++;try{const eo=(await E.run({[E.inputNames[0]]:new ort.Tensor('float32',d.px,[1,3,224,224])}))[E.outputNames[0]],L=eo.dims[1],ids=[2],pk=Dc.inputNames.filter(n=>/^past_key_values/.test(n)),one=n=>new ort.Tensor('int64',new BigInt64Array(n).fill(1n),[1,n]);
    // A decoder with past keys keeps what it worked out for earlier characters, so each new character costs one step instead of rereading the whole line.
    let past=null;if(pk.length){past={};const D=eo.dims[2]/12;for(const n of pk)past[n]=new ort.Tensor('float32',new Float32Array(0),[1,12,0,D])}
    const lg=Dc.outputNames.find(n=>/logits/.test(n))||Dc.outputNames[0];
    for(let s=0;s<150;s++){const f={},cur=past&&s>0?[ids[ids.length-1]]:ids;for(const nm of Dc.inputNames){if(/input_ids/.test(nm))f[nm]=new ort.Tensor('int64',BigInt64Array.from(cur.map(BigInt)),[1,cur.length]);
        else if(/encoder_hidden_states/.test(nm))f[nm]=eo;else if(/encoder_attention_mask/.test(nm))f[nm]=one(L);
        else if(/attention_mask/.test(nm))f[nm]=one(ids.length);else if(/use_cache_branch/.test(nm))f[nm]=new ort.Tensor('bool',[!!(past&&s>0)],[1]);else if(past&&past[nm])f[nm]=past[nm]}
      const out=await Dc.run(f),lo=out[lg],V=lo.dims[2],base=(lo.dims[1]-1)*V;let best=0,bv=-Infinity;for(let v=0;v<V;v++){const x=lo.data[base+v];if(x>bv){bv=x;best=v}}
      if(past)for(const n of Dc.outputNames){if(!/^present/.test(n))continue;const pn=n.replace(/^present/,'past_key_values'),t=out[n];if(/encoder/.test(n)&&s>0&&t.dims[2]===0)continue;past[pn]=t}
      if(best===3)break;ids.push(best)}res=ids}finally{runs--}}
  postMessage({id:d.id,res},tr)}catch(err){postMessage({id:d.id,err:String((err&&err.message)||err)})}};`;
let mW=null,mWid=0,mOcrGpu=false;const mWcb=new Map(),mPool=[],mPN=mPoolSize();
// Bubbles are read by several workers at once on a computer, one per two processor cores, up to 3. Each worker holds its own copy of the model
// (about 150 MB), so phones and computers with 4 GB or less keep one. #pool=N in the address sets the number for testing.
function mPoolSize(){const h=(location.hash.match(/pool=(\d)/)||[])[1];if(h)return Math.max(1,+h);const c=navigator.hardwareConcurrency||2,m=navigator.deviceMemory||8;
  return matchMedia('(pointer:coarse)').matches||m<=4?1:Math.max(1,Math.min(3,Math.floor(c/2)))}
function mWork(cmd,data={},tr=[]){if(!mW){mW=new Worker(URL.createObjectURL(new Blob([MWORK.replaceAll('ORTBASE',MORT)],{type:'text/javascript'})));
    mW.onmessage=e=>{const c=mWcb.get(e.data.id);if(!c)return;mWcb.delete(e.data.id);e.data.err?c[1](new Error(e.data.err)):c[0](e.data.res)};
    mW.onerror=e=>{const m=new Error('The model worker stopped: '+(e.message||'unknown error'));mWcb.forEach(c=>c[1](m));mWcb.clear();mW=null;mDetP=null;mOcrP=null}}
  return new Promise((ok,no)=>{const id=++mWid;mWcb.set(id,[ok,no]);mW.postMessage({id,cmd,...data},tr)})}
function mNewW(){const w=new Worker(URL.createObjectURL(new Blob([MWORK.replaceAll('ORTBASE',MORT)],{type:'text/javascript'}))),cb=new Map();let id=0;
  const o={busy:0,end:()=>{o.dead=true;w.terminate()},call:(cmd,data={},tr=[])=>new Promise((ok,no)=>{const k=++id;o.busy++;cb.set(k,[x=>{o.busy--;ok(x)},x=>{o.busy--;no(x)}]);w.postMessage({id:k,cmd,...data},tr)})};
  w.onmessage=e=>{const c=cb.get(e.data.id);if(!c)return;cb.delete(e.data.id);e.data.err?c[1](new Error(e.data.err)):c[0](e.data.res)};
  w.onerror=e=>{const m=new Error('A helper worker stopped: '+(e.message||'unknown error'));cb.forEach(c=>c[1](m));cb.clear();o.dead=true;w.terminate()};return o}
// manga-ocr (kha-white/manga-ocr-base, the model mokuro uses) as ONNX. Standard: the 4-bit files from onnx-community, on the graphics card where
// the browser allows it. 8-bit (used first, no switch since v180): kimchireader's export, both halves 8-bit, on the processor. In testing on a processor it read a
// bubble in about half the time (1.2 s against 2.6 s) with the same text. onnx-community's own 8-bit picture half can't load in the browser
// (it uses a step onnxruntime-web doesn't have), and no export has a decoder that keeps past keys, so each character rereads the line so far.
// If the 8-bit files won't download, load or run, the standard files are used. Model config: decoder starts at token 2 and stops at 3;
// images grayscale, 224x224, scaled to -1..1.
const MOCR='https://huggingface.co/onnx-community/manga-ocr-base-ONNX/resolve/main/onnx/',MOCR8='https://huggingface.co/kimchireader/manga-ocr-onnx-q8/resolve/main/onnx/',MVOC='https://huggingface.co/kha-white/manga-ocr-base/resolve/main/vocab.txt';
const MSETS={q8:{e:MOCR8+'encoder_model_quantized.onnx',d:MOCR8+'decoder_model_merged_quantized.onnx',cpu:true,nm:'8-bit'},std:{e:MOCR+'encoder_model_q4.onnx',d:MOCR+'decoder_model_q4.onnx',nm:'standard'}};
let mOcrSet='';
async function mOcrTry(k){const S=MSETS[k];mg&&(mg.step='downloading manga-ocr ('+S.nm+', about 100 MB the first time)');
  const [eb,db,vt]=await Promise.all([mCached(S.e),mCached(S.d),mCached(MVOC)]);const voc=new TextDecoder().decode(vt).split(/\r?\n/);
  mg&&(mg.step='starting manga-ocr');mPool.forEach(w=>w.end&&w.end());mPool.length=0;const ex=mPN>1?[eb.slice(),db.slice()]:null;
  const g1=await mWork('loadEnc',{buf:eb,cpu:!!S.cpu},[eb.buffer]),g2=await mWork('loadDec',{buf:db,cpu:!!S.cpu},[db.buffer]);mOcrGpu=g1&&g2;
  const main={busy:0,call:(c2,d2,t2)=>{main.busy++;return mWork(c2,d2,t2).finally(()=>main.busy--)}};mPool.push(main);
  const run=async c=>{const N=224,t=document.createElement('canvas');t.width=t.height=N;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,N,N);
    const d=g.getImageData(0,0,N,N).data,n=N*N,px=new Float32Array(3*n);for(let k2=0;k2<n;k2++){const y=(0.299*d[k2*4]+0.587*d[k2*4+1]+0.114*d[k2*4+2])/255*2-1;px[k2]=px[n+k2]=px[2*n+k2]=y}
    const live=mPool.filter(w=>!w.dead),wk=live.reduce((a,b)=>b.busy<a.busy?b:a,main);let ids;
    try{ids=await wk.call('ocr',{px})}catch(e){if(wk===main)throw e;ids=await main.call('ocr',{px})}return[{generated_text:ids.slice(1).filter(i=>i>4).map(i=>voc[i]||'').join('')}]};
  // One test read on a blank square, so a file that loads but can't run is found now and not halfway through a page.
  const z=document.createElement('canvas');z.width=z.height=32;const zg=z.getContext('2d');zg.fillStyle='#fff';zg.fillRect(0,0,32,32);await run(z);
  console.log('Tsumiage manga-ocr',S.nm,'on',g1?'graphics card':'processor');mOcrSet=k;
  // The helper workers load after the first page has started, so it doesn't wait for them. On the graphics card they'd only queue for it.
  if(ex&&!mOcrGpu)(async()=>{for(let k2=1;k2<mPN;k2++){const w=mNewW();try{await w.call('loadEnc',{buf:ex[0],cpu:true});await w.call('loadDec',{buf:ex[1],cpu:true});if(w.dead||mOcrSet!==k)break;mPool.push(w)}
    catch(e){console.warn('Tsumiage manga-ocr helper worker',k2,'failed:',e);break}}})();
  return run}
async function mOcrLoad(){if(!mOcrP)mOcrP=(async()=>{const want=(location.hash.match(/model=(q8|std)/)||[])[1]||'q8',order=want==='q8'?['q8','std']:['std','q8'];let err;
    for(const k of order){try{const r=await mOcrTry(k);return r}catch(e){err=e;console.warn('Tsumiage manga-ocr',MSETS[k].nm,MSETS[k].d,'failed:',e)}}throw err})();
  try{return await mOcrP}catch(e){mOcrP=null;throw e}}
async function mOcr(w,r){const i=+w.dataset.i,im=w.querySelector('img'),nm=mg.names[i],W=im.naturalWidth,H=im.naturalHeight,sx=W/im.clientWidth,sy=H/im.clientHeight;
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(r.w*sx));c.height=Math.max(1,Math.round(r.h*sy));c.getContext('2d').drawImage(im,r.x*sx,r.y*sy,c.width,c.height,0,0,c.width,c.height);
  mg.ocrMsg=mOcrP?'Reading the bubble…':'Getting the text reader ready. The first time it downloads about 120 MB, then it is saved in this browser.';mStatus();
  try{const pipe=await mOcrLoad();mg&&(mg.ocrMsg='Reading the bubble…');mStatus();const out=await pipe(c);
    let t=mClean((out&&out[0]&&out[0].generated_text)||'');
    if(!mg)return;mg.ocrMsg=t?'':'No text found in that box.';if(t){const b={x:r.x/im.clientWidth,y:r.y/im.clientHeight,w:r.w/im.clientWidth,h:r.h/im.clientHeight,v:r.w<=r.h*1.6,t};
      (mg.meta.ocr=mg.meta.ocr||{})[nm]=((mg.meta.ocr[nm])||[]).concat(b);mMetaPut(mg.meta).catch(()=>{});mRedraw(i);mCount(i)}}
  catch(e){if(mg)mg.ocrMsg="Couldn't load the text reader. It needs an internet connection the first time.";}mStatus()}
// op: the record of a manga that was open when the app was closed in the background (reopen.js). It opens at its own page, with its timer going on.
async function mOpen(id,sp,op){opN++;try{await mOpen1(id,sp,op)}finally{opN--}}
async function mOpen1(id,sp,op){if(sp)posFresh();else if(!op)await posFresh();const m=(await mMetaAll()).find(x=>x.id===id),f=await mFileGet(id);if(op&&(op.x||!m||!f))return;if(!m||!f){banner('That manga is no longer saved in this browser. Open the file again.','stay');return}
  if(sp){m.at0={page:m.page||0,pt:m.pt};m.page=sp.i;vsOn(sp)}
  if(op){m.page=op.p||0;m.pt=Math.max(m.pt||0,op.at||0)}
  const pref=mPref(m),wrap=document.createElement('div');wrap.id='mgr';wrap.className='rdrlike';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Manga reader');
  wrap.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="mRec"></button><button type="button" class="prim" id="mX" aria-label="${sp?vsLab():'Save your reading time and close the manga'}">${sp?vsLabH():'Save'}</button></span><b class="rttl">${esc(tagless(m.title||m.name))}</b>
    <span class="rtools">${rFsH('mFull','Fill the screen and hide the bars. Move the mouse to the top or bottom edge to see them again (F)')}<button type="button" class="rmore" aria-label="More reader options" title="More reader options" aria-haspopup="true" aria-expanded="false">⋯</button>
    <div class="rmenu" hidden>${rSegH('mScr','Pages',[['s','Scroll'],['f','Flip']],pref.scroll?'s':'f')}${rSegH('mTwo','At a time',[['1','One page'],['2','Two pages']],pref.two?'2':'1',pref.scroll)}${rSegH('mDir','Direction',[['r','Right to left'],['l','Left to right']],pref.rtl?'r':'l')}${rColH('mTh')}<button type="button" class="rsw" id="mAuto" role="switch" aria-checked="${!!pref.auto}" title="Find and read every speech bubble on each page"><span>Scan all pages</span><i aria-hidden="true"></i></button><div id="mGvW" class="rgv" hidden><button type="button" class="rsw" id="mGv" role="switch" aria-checked="${!!pref.gv}" aria-describedby="mGvT"><span>Read with Google</span><i aria-hidden="true"></i></button><small id="mGvT"></small></div><button type="button" id="mOcrB" title="Drag a box around a speech bubble to read its text">Scan a box</button><label class="rmlink">Counts toward<select id="mLink" aria-label="Count reading time toward">${rLinkOpts(m)}</select></label></div></span></div>
    <div class="mview" id="mView" tabindex="0"></div><div class="rst" id="mSt" role="status"></div><div class="mscan" id="mScan" hidden><span id="mScanT" role="status"></span><button type="button" id="mScanX" title="Stop scanning (Esc)">Done</button></div><button type="button" class="posjump" id="mJump" hidden></button>`;
  document.body.append(wrap);const z=await rUnzip(f.buf);if(op&&op.x){wrap.remove();return}mg={meta:m,pref,z,names:mNames(z),urls:[],seen:new Set(),sec:0,done:0,ch:0,idle:false,held:!!sp,last:Date.now(),seq:0,ocrMode:false,viewed:new Set(),counted:new Map(),q:[],qRun:false,sid:'m'+Date.now(),d0:key(today()),tp:0};
  if(op)op.on=1,Object.assign(mg,{sec:op.sec,done:op.done,held:!!op.held,ch:op.ch||0,tp:op.tp||0,sid:op.sid,d0:op.d0,viewed:new Set(op.vw),counted:new Map(op.ct)});
  if(rNowLink(m,'Manga'))$('mLink').innerHTML=rLinkOpts(m);
  if(!m.fp){try{const n=mg.names,a=await z.get(n[0]),b=await z.get(n[n.length-1]),L=x=>x?(x.byteLength||x.length||0):0;m.fp='m'+fpHash(n.length+'|'+n.map(x=>x.split('/').pop()).join('/')+'|'+L(a)+'|'+L(b));mMetaPut(m).catch(()=>{})}catch(e){}}
  drvNote(m,mg.names.length);if(!m.cov)rdCover(z,mg.names[0]).then(c=>{if(c){m.cov=c;mMetaPut(m).catch(()=>{})}});
  {const P=posNewer(m,m.page||0);if(P&&P.p<mg.names.length){m.page=P.p;m.pt=P.t;posTip('mJump','Picked up on page '+(P.p+1)+', where you stopped on your other device.')}}
  if((m.page||0)>=mg.names.length)m.page=0;mg.p0=op?op.p0||0:m.page||0;gvAsk();mShow();const v=$('mView');v.focus();
  if(op){wrap.classList.toggle('hb',!!op.hb);if(pref.scroll&&op.an&&m.page===op.p){mg.anc={i:op.an.i,o:op.an.o};mKeep()}}
  let drag=null,box=null,pan=null,mouse=false,flip=0;
  // With the mouse, a drag that starts on the picture moves the pages: sideways in the scrolling view, any way when zoomed in. One that starts
  // on a bubble selects its text. Under 5 pixels it's still a click.
  // It moves by steps, so a picture that loads during the drag and shifts the row (mKeep) doesn't make the pages jump. Touch scrolls by itself.
  v.addEventListener('pointerdown',e=>{mouse=e.pointerType==='mouse';if(!mg.zm&&!mg.pref.scroll||!mouse||e.button||mg.ocrMode||dPop&&dPop._fix||e.target.closest('.mblk')||e.target===v&&e.offsetY>=v.clientHeight)return;v.focus({preventScroll:true});pan={x:e.clientX,y:e.clientY,on:false}});
  v.addEventListener('mousedown',e=>{if(pan)e.preventDefault()});
  v.addEventListener('pointermove',e=>{if(!pan)return;if(!(e.buttons&1)){pan=null;v.classList.remove('drag');return}const x=e.clientX-pan.x,y=e.clientY-pan.y;if(!pan.on&&Math.hypot(x,y)<5)return;
    if(!pan.on){pan.on=true;if(dPop){dClose();dLast=null}v.classList.add('drag');try{v.setPointerCapture(e.pointerId)}catch(_){}}v.scrollLeft-=x;if(mg.zm)v.scrollTop-=y;pan.x=e.clientX;pan.y=e.clientY});
  ['pointerup','pointercancel'].forEach(k=>v.addEventListener(k,()=>{if(pan&&pan.on)mg.panned=Date.now();pan=null;v.classList.remove('drag')}));
  v.addEventListener('dblclick',e=>{if(!mouse||mg.ocrMode||dPop&&dPop._fix||e.target.closest('.mblk')||Date.now()-(mg.panned||0)<300)return;clearTimeout(flip);e.preventDefault();getSelection().removeAllRanges();mZoom(e)});
  v.addEventListener('pointerdown',e=>{const w=e.target.closest('.mpg');if(!w)return;if(mg.ocrMode){e.preventDefault();const R=w.getBoundingClientRect();drag={w,R,x:e.clientX-R.left,y:e.clientY-R.top};box=document.createElement('div');box.className='mbox';w.append(box);v.setPointerCapture(e.pointerId);return}});
  v.addEventListener('pointermove',e=>{if(!drag)return;const x=Math.max(0,Math.min(drag.R.width,e.clientX-drag.R.left)),y=Math.max(0,Math.min(drag.R.height,e.clientY-drag.R.top));
    Object.assign(box.style,{left:Math.min(x,drag.x)+'px',top:Math.min(y,drag.y)+'px',width:Math.abs(x-drag.x)+'px',height:Math.abs(y-drag.y)+'px'});drag.r={x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(x-drag.x),h:Math.abs(y-drag.y)}});
  const taps=mTaps(v);mPinch(v,()=>{taps.stop();if(drag){drag=null;box.remove()}});
  v.addEventListener('pointerover',e=>{const b=e.target.closest('.mblk');if(b&&!(e.relatedTarget&&b.contains(e.relatedTarget)))mOver(b)});
  v.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;box.remove();if(d.r&&d.r.w>8&&d.r.h>8)mOcr(d.w,d.r)});
  v.addEventListener('click',e=>{if(mg.selOff){mg.selOff=false;return}if(Date.now()-(mg.panned||0)<300)return;if(mg.ocrMode||e.target.closest('.mblk')||getSelection().toString())return;const R=v.getBoundingClientRect(),fx=(e.clientX-R.left)/R.width;
    // On a phone, a tap in the middle third of the page hides the bars above and below it, and the next one brings them back.
    if(rTapBars(e)&&fx>1/3&&fx<2/3){const bars=()=>wrap.classList.toggle('hb');if(mouse)bars();else taps.tap(e,bars);return}const left=fx<.5,go=()=>{if(mg)mGo((left===mg.pref.rtl)?1:-1)},turn=!mg.pref.scroll&&!mg.zm;
    if(!mouse){taps.tap(e,turn?go:null,turn);return}if(!turn)return;
    // With a mouse, a page turn waits a quarter second, in case the click is the first half of a double-click.
    clearTimeout(flip);if(e.detail<2)flip=setTimeout(go,250)});
  v.addEventListener('wheel',e=>{if(mg.zm)return;if(mg.pref.scroll){if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;e.preventDefault();const k=e.deltaMode===1?40:e.deltaMode===2?v.clientWidth:1;v.scrollBy({left:(mg.pref.rtl?-1:1)*e.deltaY*k});return}if(e.target.closest('.mblk'))return;e.preventDefault();if(Math.abs(e.deltaY)<20)return;clearTimeout(mg.wh);mg.wh=setTimeout(()=>mGo(e.deltaY>0?1:-1),60)},{passive:false});
  mg.act=e=>{if(!mg)return;if(e.type==='keydown'&&!document.querySelector('.lscrim:not([hidden])')&&$('mgr').contains(e.target)&&e.target.tagName!=='SELECT'&&!e.target.closest('.rmenu')&&!(e.key===' '&&e.target.closest('button'))){const fw=mg.pref.rtl?'ArrowLeft':'ArrowRight',bk=mg.pref.rtl?'ArrowRight':'ArrowLeft';
      if(e.key===fw||e.key==='PageDown'||e.key===' '){e.preventDefault();mGo(1)}else if(e.key===bk||e.key==='PageUp'){e.preventDefault();mGo(-1)}else if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey)mFocus();else if(e.key==='Escape'){if(mg.ocrMode)mScan(false);else if(mg.zm)mZoomOff();else if(wrap.classList.contains('focus'))mFocus(false);else mClose()}}
    mPeek(wrap,mg,e);
    mg.last=Date.now();if(mg.idle){mg.idle=false;mStatus()}};
  ['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,mg.act,{passive:ev!=='keydown'}));
  mg.tick=setInterval(()=>{if(!mg)return;const live=document.visibilityState==='visible'&&!mg.held;if(live&&Date.now()-mg.last>RIDLE*1000){if(!mg.idle){mg.idle=true;mg.sec=Math.max(mg.done,mg.sec-RHOLD);mStatus()}return}
    if(live){mg.sec++;if(mg.sec-mg.done>=60+RHOLD)mCommit(false);rRecPill(mg,$('mRec'))}},1000);
  $('mX').onclick=mClose;rMenuBind(wrap);rTheme(wrap,'mTh');rSegBind('mTh',x=>rTheme(wrap,'mTh',x));$('mRec').onclick=()=>{if(mg.idle){mg.idle=false;mg.last=Date.now()}else mg.held=!mg.held;mStatus()};
  $('mOcrB').onclick=()=>mScan(!mg.ocrMode);$('mScanX').onclick=()=>mScan(false);
  $('mAuto').onclick=()=>{mg.pref.auto=!mg.pref.auto;mPrefSet(mg.pref);$('mAuto').setAttribute('aria-checked',!!mg.pref.auto);if(mg.pref.auto){mg.ocrMsg=mDetP||gvUse()?'':'Getting ready to read pages. The first time this downloads about 130 MB, then it is saved in this browser.';mShow()}else{mg.q=[];mg.ocrMsg='';mStatus()}gvDraw()};
  $('mGv').onclick=()=>gvSet(!mg.pref.gv);gvDraw();
  rSegBind('mScr',x=>{mg.pref.scroll=x==='s';mPrefSet(mg.pref);$('mTwo').hidden=mg.pref.scroll;mShow()});
  $('mFull').onclick=()=>mFocus();
  rSegBind('mTwo',x=>{mg.pref.two=x==='2';mPrefSet(mg.pref);mShow()});
  rSegBind('mDir',x=>{mg.pref.rtl=x==='r';mPrefSet(mg.pref);mShow()});
  $('mLink').onchange=e=>{let val=e.target.value;if(val==='+add'){const t=tagless(m.title);st.bc.unshift({t,y:'Manga',v:0,r:0});val=t;refresh();banner(`Added ${t} to Reading now.`)}m.link=val||null;m.nolink=!val;mMetaPut(m).catch(()=>{});$('mLink').innerHTML=rLinkOpts(m)};
  window.addEventListener('resize',()=>{if(!mg)return;if(mg.pref.scroll){mKeep();document.querySelectorAll('#mView .mpg').forEach(w=>w._draw&&w._draw())}else mShow()});
  document.addEventListener('fullscreenchange',()=>{if(mg&&!document.fullscreenElement&&wrap.classList.contains('focus')&&mg.fsOn)mFocus(false)});mStatus()}
window.addEventListener('pagehide',()=>{if(mg){mCommit(true);mPosWrite(true);mMetaPut(mg.meta).catch(()=>{})}});

// Scan all pages: a small bubble and lettering finder (ascon-bubble, YOLOX-tiny, Apache-2.0, about 6 MB) finds the text,
// then manga-ocr reads each piece. Pages are cut into overlapping 448-pixel tiles at twice the size so small lettering is found.
const MORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/',MDET='https://huggingface.co/drmzero/ascon-bubble/resolve/main/ascon-bubble-tiny-int8.onnx';let mDetP=null;
function mScript(u){return new Promise((ok,no)=>{if(window.ort)return ok();const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('script'));document.head.append(s)})}
async function mCached(u){let c=null;try{c=await caches.open('tsumiage-models');const hit=await c.match(u);if(hit)return new Uint8Array(await hit.arrayBuffer())}catch(e){}
  const r=await fetch(u);if(!r.ok)throw new Error('model '+r.status);if(c)try{await c.put(u,r.clone())}catch(e){}return new Uint8Array(await r.arrayBuffer())}
async function mDetLoad(){if(!mDetP)mDetP=(async()=>{mg&&(mg.step='downloading the bubble finder');const buf=await mCached(MDET);mg&&(mg.step='starting the bubble finder');await mWork('loadDet',{buf},[buf.buffer]);return{run:a=>mWork('det',{a},[a.buffer])}})();
  try{return await mDetP}catch(e){mDetP=null;throw e}}
const mSig=x=>x>=0&&x<=1?x:1/(1+Math.exp(-x)),mIoU=(a,b)=>{const ix=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),iy=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)),I=ix*iy;return{iou:I/(a.w*a.h+b.w*b.h-I),inB:I/(a.w*a.h)}};
async function mDetect(img){return mDetMerge(await mDetRaw(img),img.naturalWidth,img.naturalHeight)}
// Every bubble the finder sees in each 448-pixel tile, before boxes are merged. c notes which sides the tile cut off (L, R, T, B).
async function mDetRaw(img){const ses=await mDetLoad();mg&&(mg.step='finding text');const W=img.naturalWidth,H=img.naturalHeight,S=896/W,sw=896,sh=Math.max(1,Math.round(H*S)),T=448,step=336;
  const full=document.createElement('canvas');full.width=sw;full.height=sh;full.getContext('2d').drawImage(img,0,0,sw,sh);
  const at=len=>{const a=[];if(len<=T)return[0];for(let p=0;;p+=step){if(p+T>=len){a.push(len-T);break}a.push(p)}return[...new Set(a)]};
  const tc=document.createElement('canvas');tc.width=tc.height=T;const g=tc.getContext('2d',{willReadFrequently:true}),found=[];
  for(const y of at(sh))for(const x of at(sw)){g.fillStyle='rgb(114,114,114)';g.fillRect(0,0,T,T);const cw=Math.min(T,sw-x),ch=Math.min(T,sh-y);g.drawImage(full,x,y,cw,ch,0,0,cw,ch);
    const d=g.getImageData(0,0,T,T).data,n=T*T,a=new Float32Array(3*n);for(let k=0;k<n;k++){a[k]=d[k*4+2];a[n+k]=d[k*4+1];a[2*n+k]=d[k*4]}
    const o=await ses.run(a),v=o.data,R=o.dims[1],C=o.dims[2];
    for(let r=0;r<R;r++){const b=r*C,ob=mSig(v[b+4]),c1=mSig(v[b+6]),c2=mSig(v[b+7]),sc=ob*Math.max(c1,c2);if(sc<0.35||ob*mSig(v[b+5])>sc)continue;
      const w=v[b+2],h=v[b+3],x0=v[b]-w/2,y0=v[b+1]-h/2;if(w<4||h<4||x0>cw||y0>ch)continue;const c=(x0<3&&x>0?'L':'')+(x0+w>cw-3&&x+cw<sw?'R':'')+(y0<3&&y>0?'T':'')+(y0+h>ch-3&&y+ch<sh?'B':'');found.push({x:(x+x0)/S,y:(y+y0)/S,w:w/S,h:h/S,s:sc,c,t:x+','+y})}}
  return found}
// The page is read in overlapping tiles, so a bubble that crosses a tile's edge comes back cut short from that tile. A cut box counts for a little less
// than a whole one, so a tile that holds the whole bubble wins. Where no tile does, the kept box grows across the cut using the best matching piece from the
// tile next to it. Then overlapping boxes are thinned, best first, and each is padded a little so the lettering sits inside.
function mDetMerge(found,W,H){
  const nms=(bs,key)=>{bs=[...bs].sort((p,q)=>q[key]-p[key]);const keep=[];for(const b of bs){if(keep.some(k=>{const o=mIoU(b,k);return o.iou>0.45||o.inB>0.7}))continue;keep.push(b)}return keep};
  found.forEach(b=>b.s2=b.s*(b.c?.85:1));const keep=nms(found,'s2');
  for(const k of keep)for(const side of k.c||''){const hz=side==='L'||side==='R';let best=null;
    for(const b of found){if(b.t===k.t)continue;
      const po=hz?Math.min(k.y+k.h,b.y+b.h)-Math.max(k.y,b.y):Math.min(k.x+k.w,b.x+b.w)-Math.max(k.x,b.x);if(po<.6*Math.min(hz?k.h:k.w,hz?b.h:b.w))continue;
      const ok=side==='R'?b.x<k.x+k.w-2&&b.x+b.w>k.x+k.w+2&&b.x>=k.x-4:side==='L'?b.x+b.w>k.x+2&&b.x<k.x-2&&b.x+b.w<=k.x+k.w+4:
        side==='B'?b.y<k.y+k.h-2&&b.y+b.h>k.y+k.h+2&&b.y>=k.y-4:b.y+b.h>k.y+2&&b.y<k.y-2&&b.y+b.h<=k.y+k.h+4;
      if(!ok)continue;const sc=b.s-(b.c.includes(side)?.2:0);if(!best||sc>best.sc)best={b,sc}}
    if(!best)continue;const b=best.b;
    if(side==='R')k.w=b.x+b.w-k.x;else if(side==='L'){const r=k.x+k.w;k.x=b.x;k.w=r-k.x}else if(side==='B')k.h=b.y+b.h-k.y;else{const e=k.y+k.h;k.y=b.y;k.h=e-k.y}
    if(hz){const y0=Math.min(k.y,b.y),y1=Math.max(k.y+k.h,b.y+b.h);k.y=y0;k.h=y1-y0}else{const x0=Math.min(k.x,b.x),x1=Math.max(k.x+k.w,b.x+b.w);k.x=x0;k.w=x1-x0}}
  return nms(keep.map(k=>({...k,ar:k.w*k.h})),'ar').map(b=>{const px=b.w*.08,py=b.h*.08;return{x:Math.max(0,b.x-px),y:Math.max(0,b.y-py),w:Math.min(W,b.x+b.w+px)-Math.max(0,b.x-px),h:Math.min(H,b.y+b.h+py)-Math.max(0,b.y-py)}})
    .sort((p,q)=>(q.x+q.w)-(p.x+p.w)||p.y-q.y)}
// Pages read before the December 2026 box fix are read again when they come up, so their text lines up; the old text shows until the new is ready.
const MAUTO=2;
// The pages on screen go to the front of the line. Once they are read, the rest of the volume is read ahead from the current page while the
// reader is open (on a phone only the next 5 pages, to save battery), so later pages already have text when they come up.
// With Google reading on, the next GV_AHEAD pages are, since each page counts toward the month's.
function mQueue(list){mg.qa=Date.now();const add=list.filter(i=>!(mg.meta.auto&&mg.meta.auto[mg.names[i]]>=MAUTO));mg.q=add.concat(mg.q.filter(i=>!add.includes(i)));if(!mg.qRun)mRunQ()}
function mAhead(){const from=mg.meta.page||0,end=gvUse()?Math.min(mg.names.length,gvEnd()+1):matchMedia('(pointer:coarse)').matches?Math.min(mg.names.length,from+6):mg.names.length;
  for(let j=from;j<end;j++){if(mHasMk(j))continue;if(!(mg.meta.auto&&mg.meta.auto[mg.names[j]]>=MAUTO))return j}return -1}
async function mRunQ(){if(!mg)return;mg.qRun=true;const me=mg;
  // This device hasn't heard yet whether Jeff turned Google reading on for you: wait a moment for that, rather than start the big download.
  if(gvWant()&&ls.get(GV_K)===null&&gvP)await gvP;
  try{while(me===mg&&mg.pref.auto){if(!mg.q.length){const j=mAhead();if(j<0)break;mg.q.push(j)}const i=mg.q.shift(),nm=mg.names[i];if(mg.meta.auto&&mg.meta.auto[nm]>=MAUTO)continue;
      if(gvUse()){mg.q.unshift(i);await gvMany(me);if(me!==mg)return;continue}
      const t0=performance.now(),img=new Image();img.src=await mUrl(i);await img.decode();mg.ocrMsg=`Finding text on page ${i+1}…`;mStatus();const boxes=await mDetect(img);if(me!==mg)return;
      mg.step='loading manga-ocr';const pipe=await mOcrLoad(),res=[];let k=0;mg.step='reading bubbles';const outs=new Array(boxes.length);let nx=0;
      const one=async()=>{while(nx<boxes.length){const j=nx++,b=boxes[j];if(me!==mg||!mg.pref.auto)return;mg.ocrMsg=`Reading page ${i+1}: ${++k} of ${boxes.length} bubbles`;mStatus();
        const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.w));c.height=Math.max(1,Math.round(b.h));c.getContext('2d').drawImage(img,b.x,b.y,b.w,b.h,0,0,c.width,c.height);
        outs[j]=await pipe(c)}};await Promise.all(Array.from({length:Math.max(1,mPool.filter(w=>!w.dead).length)},one));if(me!==mg||!mg.pref.auto)return;
      boxes.forEach((b,j)=>{const out=outs[j];const t=mClean((out&&out[0]&&out[0].generated_text)||'');
        if(t)res.push({x:b.x/img.naturalWidth,y:b.y/img.naturalHeight,w:b.w/img.naturalWidth,h:b.h/img.naturalHeight,v:b.w<=b.h*1.6,t,a:1})});
      if(me!==mg)return;mg.meta.ocr=mg.meta.ocr||{};mg.meta.ocr[nm]=((mg.meta.ocr[nm])||[]).filter(x=>!x.a).concat(res);(mg.meta.auto=mg.meta.auto||{})[nm]=MAUTO;
      mMetaPut(mg.meta).catch(()=>{});mRedraw(i);mCount(i);
      mg.ocrMsg=`Read page ${i+1} (${boxes.length} bubbles) in ${Math.round((performance.now()-t0)/1000)} s`;mStatus()}
    if(me===mg)mStatus()}
  catch(e){console.error('Tsumiage page reading failed while '+(me.step||'starting'),e);if(me===mg){mg.ocrMsg=`Couldn't read the pages. It failed while ${mg.step||'starting'}: ${String((e&&e.message)||e).slice(0,160)}`;mStatus()}}
  finally{if(me===mg)mg.qRun=false}}

// ---------- Read with Google (on for the students Jeff ticks; each can switch it off) ----------
// A backup for manga with no .mokuro file. Scan all pages reads on this device; with this on, the page picture goes to Tsumiage's server
// (cloudflare/tsumiage.js, /ocr), which asks Google Cloud Vision and sends back the text. The server holds the key, checks that Jeff turned this on
// for the student, and keeps the limits: pages a month for each student, pages a day for everyone.
// The switch shows only for people Jeff turned it on for, once the server has a key, and only on a manga with pages that have no text of their own.
// For them it's on to begin with (pref.gv). A note says so before the first page is sent (gvTell), once per person (pref.gvs). Off stays off, also if Jeff unticks and ticks again.
// Pages a .mokuro file has text for are never sent, and neither are pages that were read before. Only the pages on screen and the next GV_AHEAD are, a few at a time.
// Anything in the way (signed out, offline, a limit, no answer) and the page is read on this device as before, with the reason in the line under it.
const GV_K=STORE+'-gv',GV_WAIT=700,GV_AHEAD=10,GV_MANY=3,GV_TRY=8;let GV_BUSY=9e3;let gvPut=Promise.resolve();let gvStop=0,gvWhy='',gvN=null,gvP=null; // gvN: [pages read this month, the month's limit]
const gvHas=()=>ls.get(GV_K)==='1',gvWant=()=>!!(mg&&mg.pref.auto&&mg.pref.gv);
const gvUse=()=>gvWant()&&gvHas()&&Date.now()>=gvStop;
const gvEnd=()=>Math.min(mg.names.length-1,mSpread().slice(-1)[0]+GV_AHEAD),gvNear=i=>i>=(mg.meta.page||0)&&i<=gvEnd();
const gvBare=()=>mg.names.some((n,i)=>!mHasMk(i));
const gvSay=()=>gvWhy&&gvWant()&&gvBare()?gvWhy+' Reading on this device instead.':'';
function gvDraw(){const w=$('mGvW');if(!w||!mg)return;w.hidden=!(mg.pref.auto&&gvHas()&&gvBare());$('mGv').setAttribute('aria-checked',!!mg.pref.gv);
  $('mGvT').textContent='Sends page pictures to Google. '+(gvN?`${Math.max(0,gvN[1]-gvN[0]).toLocaleString()} of ${gvN[1].toLocaleString()} pages left this month.`:'It can read a set number of pages a month.')}
function gvSet(on){const n=$('mGvN');if(n&&!on)n.remove();mg.pref.gv=on;mPrefSet(mg.pref);gvStop=0;gvWhy='';mg.ocrMsg='';gvDraw();mStatus();if(on){const idx=mSpread();mQueue(idx.concat(mNextIdx(idx)).filter(i=>!mHasMk(i)))}}
// Asked when a manga with pages without text opens: is this on for me, and how many pages are left?
const gvAsk=()=>{gvP=Promise.race([gvAsk1(),new Promise(r=>setTimeout(r,6e3))])};
async function gvAsk1(){if(!mg||!gvBare()||!everSigned()||!navigator.onLine)return;try{const was=gvHas(),j=await cloud('/status'),on=!!(j.google&&j.approved);ls.set(GV_K,on?'1':'0');gvN=on?[+j.used||0,+j.cap||0]:null;
    const y=gvWhy;if(was&&!on)gvWhy="Google reading isn't on for your account.";else if(on&&/isn't on/.test(gvWhy))gvWhy='';if(mg){gvDraw();if(gvWhy!==y)mStatus()}}catch(e){}}
// Reads the pages that are waiting, then ahead, up to GV_MANY at once: the page you're on goes first. It ends when there's nothing left to send,
// or when Google can't be used; the pages that didn't get read go back in line for this device.
async function gvMany(me){const on=me.gvOn=new Set(),back=[],done=i=>me.meta.auto&&me.meta.auto[me.names[i]]>=MAUTO;
  const next=()=>{while(me.q.length){const i=me.q.shift();if(!done(i)&&!on.has(i)&&!mHasMk(i))return i}for(let j=me.meta.page||0;j<=gvEnd();j++)if(!done(j)&&!on.has(j)&&!mHasMk(j))return j;return -1};
  const one=async()=>{while(me===mg&&gvUse()){const i=next();if(i<0)return;on.add(i);let g=true;try{g=await gvRead(i)}finally{on.delete(i)}if(!g)back.push(i)}};
  // The first page of all waits for the note's answer, so nothing else is on its way yet.
  if(!me.pref.gvs){const i=next();if(i>=0){on.add(i);const g=await gvRead(i);on.delete(i);if(!g)back.push(i)}}
  await Promise.all(Array.from({length:GV_MANY},one));if(me===mg&&back.length)me.q=back.filter(i=>!done(i)).sort((a,b)=>a-b).concat(me.q.filter(i=>!back.includes(i)))}
// The line under the page: the page you're on while it's being read, then how far ahead it has got.
function gvLine(me,go){if(mg!==me||!gvUse())return;const p=mSpread().filter(i=>me.gvOn&&me.gvOn.has(i)&&!(me.meta.auto&&me.meta.auto[me.names[i]]>=MAUTO));let j=me.meta.page||0;
  if(p.length)me.ocrMsg=`Reading page ${p[0]+1} with Google…`;else{while(j<me.names.length&&(mHasMk(j)||me.meta.auto&&me.meta.auto[me.names[j]]>=MAUTO))j++;me.ocrMsg=j>(me.meta.page||0)?`Google has read up to page ${j}`+(go||me.gvOn&&me.gvOn.size>1?', reading on…':''):''}
  // A line that couldn't be read is said for as long as its page is the one you're on.
  if(!p.length){const x=mSpread().find(i=>me.lx&&me.lx.has(i));if(x!=null)me.ocrMsg=`A line on page ${x+1} couldn't be read`}mStatus()}
// Sends a picture to be read. Google takes a set number of pages a minute: when it's full, the picture waits its turn. Nothing comes back when it isn't needed any more.
async function gvSend(me,c,still){const body=JSON.stringify({img:c.toDataURL('image/jpeg',.85).split(',')[1]});c.width=c.height=0;
  for(let n=0;;n++)try{return await cloud('/ocr',{method:'POST',body,...(window.AbortSignal&&AbortSignal.timeout?{signal:AbortSignal.timeout(3e4)}:{})})}
    catch(e){if(!/^503 busy/.test(String((e&&e.message)||''))||n>=GV_TRY)throw e;if(mg!==me)return null;me.ocrMsg='Google is busy. Trying again in a moment…';mStatus();
      await new Promise(r=>setTimeout(r,GV_BUSY*(1+Math.random()*.3)));if(mg!==me||!still())return null}}
// A second look at the columns Google left out of page i (mMissed), once (k). This device reads them when it already has its text reader (manga-ocr),
// since that's free. If not, they go to Google again on one sheet, bigger, each by itself and with its whole bubble, so a page costs one more at most.
// What Google can't read that way either, a computer reads itself; a phone doesn't get the big download for it.
const GVK=2,gvOnPage=i=>mg.pref.scroll?mg.vis.has(i)||(mg.meta.page||0)===i:mSpread().includes(i);
// Asked each time a page comes on screen, also one read before the app looked for missed columns. It waits until you stop there.
function gvSoon(i){if(!gvWant()||!((mg.meta.ocr&&mg.meta.ocr[mg.names[i]])||[]).some(b=>b.g&&!(b.k>=GVK)))return;const me=mg,t=me.lt=me.lt||new Map();clearTimeout(t.get(i));
  t.set(i,setTimeout(()=>{if(mg!==me||!gvOnPage(i)||me.gvOn&&me.gvOn.has(i))return;const w=document.querySelector(`#mView .mpg[data-i="${i}"]`);if(w&&w._img&&w._img.complete&&w._img.naturalWidth)gvLook(me,i,w._img)},GV_WAIT))}
async function mOcrHas(){if(mOcrP)return true;try{const c=await caches.open('tsumiage-models');for(const S of Object.values(MSETS))if(await c.match(S.e)&&await c.match(S.d))return true}catch(e){}return false}
async function gvLook(me,i,im){const m=me.meta,nm=me.names[i],lk=me.lk=me.lk||new Set();if(lk.has(i)||mg!==me||!gvWant())return;const all=(m.ocr&&m.ocr[nm])||[],fx=mFxd(m,i),bs=all.filter(b=>b.g&&!(b.k>=GVK));if(!bs.length)return;lk.add(i);
  const P=mPix(im);if(!P)return;let left=[];for(const b of bs){const w=fx.has(b.t)?[]:mMissed(b,P,all.filter(o=>o!==b));if(w.length)left.push({b,w});else b.k=GVK}
  const save=()=>{gvPut=gvPut.then(()=>mMetaPut(m)).catch(()=>{});return gvPut};if(!left.length)return save();
  const say=t=>{if(mg===me){me.ocrMsg=t;mStatus()}},fits=(t,n)=>JTX.test(t)&&[...t].length<=n*2+1,len=(b,g)=>(g.y1-g.y0)/mEm(b,P)/1.05;let hit=false;
  // Puts what was read in its place in the bubble, and gives back what's still missing.
  const take=(jobs,read)=>jobs.map(({b,w})=>{const add=[],no=[];for(const g of w){const t=read(b,g);t&&fits(t,len(b,g))?add.push({x:g.x0/P.W,y:g.y0/P.H,w:(g.x1-g.x0)/P.W,h:(g.y1-g.y0)/P.H,t}):no.push(g)}
    if(add.length){hit=true;const N=[...b.L,...add].sort((p,q)=>q.x+q.w/2-p.x-p.w/2),bx=Math.min(...N.map(l=>l.x)),by=Math.min(...N.map(l=>l.y));
      Object.assign(b,mWave({...b,x:bx,y:by,w:Math.max(...N.map(l=>l.x+l.w))-bx,h:Math.max(...N.map(l=>l.y+l.h))-by,L:N,t:N.map(l=>l.t).join('\n')},P))}return{b,w:no}}).filter(o=>o.w.length);
  const device=async jobs=>{const got=new Map();try{const pipe=await mOcrLoad();for(const {b,w} of jobs)for(const g of w){if(mg!==me)return null;const z=mEm(b,P),W=g.x1-g.x0+z*.5,H=g.y1-g.y0+z*.5,c=document.createElement('canvas');c.width=Math.round(W);c.height=Math.round(H);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
        x.drawImage(im,g.x0-z*.1,g.y0-z*.2,g.x1-g.x0+z*.2,g.y1-g.y0+z*.4,z*.15,z*.05,g.x1-g.x0+z*.2,g.y1-g.y0+z*.4);const o=await pipe(c);got.set(g,mClean((o&&o[0]&&o[0].generated_text)||''))}}catch(e){console.warn('Tsumiage: a skipped line could not be read on this device',e)}return take(jobs,(b,g)=>got.get(g))};
  const google=async jobs=>{const SW=1800,GAP=70,parts=[];let x=GAP,y=GAP,row=0;const put=(R,o)=>{const w=(R.x1-R.x0)*o.s,h=(R.y1-R.y0)*o.s;if(x+w+GAP>SW){x=GAP;y+=row+GAP;row=0}if(w+GAP*2>SW||y+h+GAP>2400)return;parts.push({...o,R,x,y,w,h});x+=w+GAP;row=Math.max(row,h)};
    for(const o of jobs){const z=mEm(o.b,P),s=Math.max(.5,Math.min(4,46/z)),B=o.b,e=z*.5;for(const g of o.w)put({x0:g.x0-z*.12,x1:g.x1+z*.12,y0:g.y0-z*.3,y1:g.y1+z*.3},{s,o,g});
      put({x0:Math.min(B.x*P.W,...o.w.map(g=>g.x0))-e,x1:Math.max((B.x+B.w)*P.W,...o.w.map(g=>g.x1))+e,y0:Math.min(B.y*P.H,...o.w.map(g=>g.y0))-e,y1:Math.max((B.y+B.h)*P.H,...o.w.map(g=>g.y1))+e},{s,o})}
    if(!parts.length)return jobs;const c=document.createElement('canvas');c.width=SW;c.height=Math.round(Math.max(600,y+row+GAP));const CH=c.height,g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,SW,CH);g.imageSmoothingQuality='high';for(const p of parts)g.drawImage(im,p.R.x0,p.R.y0,p.R.x1-p.R.x0,p.R.y1-p.R.y0,p.x,p.y,p.w,p.h);
    let j;try{j=await gvSend(me,c,gvUse)}catch(e){return jobs}if(!j)return null;tried=true;if(j.cap!=null)gvN=[+j.used||0,+j.cap];
    const L=(j.boxes||[]).flatMap(b=>(b.L||[]).map(l=>({x:(l.x+l.w/2)*SW,y:(l.y+l.h/2)*CH,t:mClean(String(l.t||''))}))).filter(l=>l.t),txt=a=>a.sort((p,q)=>p.y-q.y).map(l=>l.t).join('');
    return take(jobs,(b,g)=>{const z=mEm(b,P),n=len(b,g),seen=[];for(const p of parts){if(p.o.b!==b||p.g&&p.g!==g)continue;const x0=p.x+(g.x0-p.R.x0-z*.25)*p.s,x1=p.x+(g.x1-p.R.x0+z*.25)*p.s,t=txt(L.filter(l=>l.x>x0&&l.x<x1&&l.y>p.y&&l.y<p.y+p.h));if(JTX.test(t))seen.push(t)}
      return seen.sort((p,q)=>Math.abs([...p].length-n)-Math.abs([...q].length-n))[0]})};
  const on=me.lkN=(me.lkN||0)+1,has=await mOcrHas(),big=!matchMedia('(pointer:coarse)').matches;let tried=has;if(mg!==me){lk.delete(i);return}if(gvOnPage(i))say(`Reading a skipped line on page ${i+1}…`);
  if(has)left=await device(left);
  if(left&&left.length&&gvUse()&&navigator.onLine)left=await google(left);
  if(left&&left.length&&!has&&big&&mg===me){tried=true;left=await device(left)}
  if(!left){lk.delete(i);return}
  // Asked once, unless nothing could be asked just now (a limit, offline).
  for(const b of bs)if(tried||!left.some(o=>o.b===b))b.k=GVK;await save();if(mg!==me)return;if(hit){mRedraw(i);mCount(i)}gvDraw();if(left.length)(me.lx=me.lx||new Set()).add(i);if(on===me.lkN)gvLine(me)}
const JTX=/[\u3041-\u30ff\u3400-\u9fff々〆]/;
// Reads page i with Google and saves its text. True when that's done, or when you've moved on and the page isn't needed now. False: read it on this device.
async function gvRead(i){const me=mg,id=me.meta.id,nm=me.names[i];
  // Turning pages quickly sends nothing until you stop on one.
  while(mg===me&&Date.now()-me.qa<GV_WAIT)await new Promise(r=>setTimeout(r,100));if(mg!==me||!gvUse()||!gvNear(i)||mHasMk(i))return mg===me&&gvUse();
  if(!navigator.onLine){gvOff("You're offline.",15e3);return false}
  if(!me.pref.gvs){await gvTell(me);if(mg!==me||!gvUse()||!gvNear(i))return mg===me&&gvUse()}
  gvLine(me,true);let j,img;
  try{img=new Image();img.src=await mUrl(i);await img.decode();const W=img.naturalWidth,H=img.naturalHeight,k=Math.min(1,2400/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);if(mg!==me)return true;
    j=await gvSend(me,c,()=>gvUse()&&gvNear(i));if(!j)return mg!==me||gvUse()}
  catch(e){const m=String((e&&e.message)||'');if(mg!==me)return true;
    if(e&&e.auth)gvOff('Sign in with Google to use Google reading.',6e4);
    else if(/^429 cap/.test(m)){if(gvN)gvN[0]=gvN[1];gvOff("This month's Google pages are used up.",36e5)}
    else if(/^429 day/.test(m))gvOff('Google reading is full for today.',36e5);
    else if(/^403/.test(m)){ls.set(GV_K,'0');gvOff("Google reading isn't on for your account.",36e5)}
    else gvOff(navigator.onLine?"Google didn't answer.":"You're offline.",6e4);
    gvDraw();return false}
  gvWhy='';if(j.cap!=null)gvN=[+j.used||0,+j.cap];
  const N=x=>Math.max(0,Math.min(1,+x||0)),out=(Array.isArray(j.boxes)?j.boxes:[]).map(b=>{const L=(Array.isArray(b.L)?b.L:[]).map(l=>({x:N(l.x),y:N(l.y),w:N(l.w),h:N(l.h),t:mClean(String(l.t||''))})).filter(l=>l.t&&l.w&&l.h);
    return{x:N(b.x),y:N(b.y),w:N(b.w),h:N(b.h),v:!!b.v,t:L.map(l=>l.t).join('\n'),fs:N(b.fs)||.02,L,a:1,g:1}}).filter(b=>b.t);
  // The page was read, so its text is kept even if the manga was closed while it was on its way.
  // One page at a time, so pages that come back together don't write over each other.
  let m;gvPut=gvPut.then(async()=>{m=mg&&mg.meta.id===id?mg.meta:(await mMetaAll()).find(x=>x.id===id);if(!m)return;
  (m.ocr=m.ocr||{})[nm]=(m.ocr[nm]||[]).filter(x=>!x.a).concat(out);mJoinPage(m,nm,img,i);(m.auto=m.auto||{})[nm]=MAUTO;await mMetaPut(m)}).catch(()=>{});await gvPut;if(!m||!mg||mg.meta!==m)return true;
  mRedraw(i);mCount(i);gvDraw();await gvLook(me,i,img);gvLine(me);return true}
// Google often hands back one bubble as several pieces, a column or two in each. They're put back together, so a word or a sentence that runs over
// the columns is whole. Two pieces belong together when they run the same way, their letters are about the same size, and the space between them is
// the space between two columns of one bubble. Where that space is wider (furigana, loose lettering), or a bubble's outline could fit in it, the
// picture decides: an outline crosses the whole space between two pieces, furigana and a clean bubble don't. Done once for each page (j).
const GVJ=2;
function mJoin(bs,W,H,line){
  const P=bs.map(b=>{const V=!!b.v,L=(b.L&&b.L.length?b.L:[b]).map(l=>({x0:l.x*W,y0:l.y*H,x1:(l.x+l.w)*W,y1:(l.y+l.h)*H,t:l.t})),n=[...mFlat(b.t)].length;return{b,V,L,one:n<2,z:Math.max(1,b.fs*H)}});
  // Two lines, seen as columns (or as rows, across). 2: one goes on where the other ends. 1: they stand side by side. 0: not together.
  const near=(p,q,V,z)=>{const c=l=>V?(l.x0+l.x1)/2:(l.y0+l.y1)/2,a0=l=>V?l.y0:l.x0,a1=l=>V?l.y1:l.x1,s0=l=>V?l.x0:l.y0,s1=l=>V?l.x1:l.y1,d=Math.abs(c(p)-c(q))/z,ov=Math.min(a1(p),a1(q))-Math.max(a0(p),a0(q));
    if(d<.45&&ov<=z*.3)return -ov<=z*.9&&!(ov<-z*.35&&line&&line(V?{x0:Math.min(p.x0,q.x0),x1:Math.max(p.x1,q.x1),y0:Math.min(p.y1,q.y1),y1:Math.max(p.y0,q.y0)}:{x0:Math.min(p.x1,q.x1),x1:Math.max(p.x0,q.x0),y0:Math.min(p.y0,q.y0),y1:Math.max(p.y1,q.y1)},!V))?2:0;
    if(d<.75||d>(V?2.3:1.9)||ov<Math.min(a1(p)-a0(p),a1(q)-a0(q))*.4)return 0;
    // Rows of one paragraph start at the same edge (give or take an indent) or share a middle.
    if(!V&&Math.abs(p.x0-q.x0)>z*1.3&&Math.abs(p.x0+p.x1-q.x0-q.x1)/2>z*.7)return 0;
    if(d<=1.4)return 1;const f=s0(p)<s0(q)?p:q,g=f===p?q:p,lo=Math.max(a0(p),a0(q)),hi=Math.min(a1(p),a1(q)),gap=s0(g)-s1(f);if(gap<=z*.2)return 1;if(!line)return d<=1.75?1:0;
    return line(V?{x0:s1(f),x1:s0(g),y0:lo,y1:hi}:{y0:s1(f),y1:s0(g),x0:lo,x1:hi},V)?0:1};
  const dir=(p,q)=>p.one&&!q.one?q.V:q.one&&!p.one?p.V:p.V===q.V?p.V:null,up=P.map((_,i)=>i),top=i=>{while(up[i]!==i)i=up[i];return i};
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const p=P[i],q=P[j],V=dir(p,q),r=p.z/q.z;if(V===null||r<.68||r>1/.68||top(i)===top(j))continue;
    if(p.L.some(a=>q.L.some(b=>near(a,b,V,(p.z+q.z)/2))))up[top(j)]=top(i)}
  const out=[];P.forEach((p,i)=>{if(top(i)!==i)return;const g=P.filter((_,k)=>top(k)===i);if(g.length<2){out.push(p.b);return}
    const V=(g.find(x=>!x.one)||p).V,z=Math.max(...g.map(x=>x.z)),c=l=>V?-(l.x0+l.x1)/2:(l.y0+l.y1)/2,a=l=>V?l.y0:l.x0,L=g.flatMap(x=>x.L).sort((x,y)=>c(x)-c(y)),R=[];
    // Pieces of the same column go end to end; then the columns, right to left (or the rows, from the top).
    for(const l of L){const k=R.find(r=>Math.abs(c(r[0])-c(l))<z*.45);k?k.push(l):R.push([l])}
    const J=R.map(r=>{r.sort((x,y)=>a(x)-a(y));const x0=Math.min(...r.map(l=>l.x0)),y0=Math.min(...r.map(l=>l.y0));return{x:x0/W,y:y0/H,w:(Math.max(...r.map(l=>l.x1))-x0)/W,h:(Math.max(...r.map(l=>l.y1))-y0)/H,t:r.map(l=>l.t).join('')}});
    const x=Math.min(...J.map(l=>l.x)),y=Math.min(...J.map(l=>l.y));out.push({...p.b,x,y,w:Math.max(...J.map(l=>l.x+l.w))-x,h:Math.max(...J.map(l=>l.y+l.h))-y,v:V,t:J.map(l=>l.t).join('\n'),fs:z/H,L:J})});
  return out}
// The page picture in gray, to look at the print itself. P.at(box) gives a part of it, in the picture's own pixels, with ink told from background.
function mPix(im){const W=im.naturalWidth,H=im.naturalHeight,k=Math.min(1,1600/Math.max(W,H));let g;try{const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);g.getImageData(0,0,1,1)}catch(e){return null}
  const at=r=>{const x=Math.max(0,Math.floor(r.x0*k)),y=Math.max(0,Math.floor(r.y0*k)),w=Math.min(g.canvas.width,Math.ceil(r.x1*k))-x,h=Math.min(g.canvas.height,Math.ceil(r.y1*k))-y;if(w<2||h<2)return null;const d=g.getImageData(x,y,w,h).data,m=new Uint8Array(w*h),n=new Uint32Array(16);
    for(let i=0;i<m.length;i++){m[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;n[m[i]>>4]++}const bg=n.indexOf(Math.max(...n))*16+8;for(let i=0;i<m.length;i++)m[i]=Math.abs(m[i]-bg)>70?1:0;return{x,y,w,h,m}};
  // The separate pieces of ink in a part of the page, in the picture's own pixels, with where they touch that part's edge.
  const bits=r=>{const A=at(r);if(!A)return[];const{w,h,m}=A,seen=new Uint8Array(w*h),out=[],stk=[];
    for(let i=0;i<m.length;i++){if(!m[i]||seen[i])continue;seen[i]=1;stk.push(i);const pts=[];let x0=w,x1=0,y0=h,y1=0;while(stk.length){const q=stk.pop(),x=q%w,y=(q-x)/w;pts.push(q);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<w&&b<h&&m[b*w+a]&&!seen[b*w+a]){seen[b*w+a]=1;stk.push(b*w+a)}}}
      out.push({x0:(A.x+x0)/k,x1:(A.x+x1+1)/k,y0:(A.y+y0)/k,y1:(A.y+y1+1)/k,n:pts.length/k/k,edge:x0===0||y0===0||x1===w-1||y1===h-1,pts,w,ix:x0,iy:y0,iw:x1-x0+1,ih:y1-y0+1})}return out};
  return{W,H,at,bits}}
// Is there an outline between two pieces? True when nearly every row (or column) of the space holds something that stands out from its background.
const mLineIn=P=>P&&((r,V)=>{const A=P.at(r);if(!A)return false;const{w,h,m}=A,R=V?h:w,C=V?w:h;let hit=0;for(let a=0;a<R;a++){let on=0;for(let b=0;b<C&&!on;b++)on=m[V?a*w+b:b*w+a];hit+=on}return hit>=R*.93});
// A 〜 at the end of a column looks like く to Google. The print tells them apart: く turns once, 〜 turns twice or more.
function mWave(b,P){if(!b.v||!b.L||!b.L.some(l=>/く$/.test(l.t)))return b;const z=b.fs*P.H,L=b.L.map(l=>{if(!/く$/.test(l.t))return l;const x=(l.x+l.w/2)*P.W,y1=(l.y+l.h)*P.H;
    const c=P.bits({x0:x-z*.75,x1:x+z*.75,y0:y1-z*2.3,y1:y1+z*1.2}).filter(q=>!q.edge&&q.y1>y1-z*.6&&q.y0<y1&&q.y1-q.y0>z*.45).sort((p,q)=>q.n-p.n)[0];if(!c||c.x1-c.x0>c.y1-c.y0)return l;
    // The middle of the stroke on each row, without its slant, and how often it turns back by a good part of its width.
    const X=new Array(c.ih).fill(0),N=new Array(c.ih).fill(0);for(const q of c.pts){const x=q%c.w,y=(q-x)/c.w-c.iy;X[y]+=x;N[y]++}const f=X.map((v,i)=>v/N[i]),n=f.length;if(n<8)return l;const T=i=>i/(n-1)*2-1,mean=f.reduce((a,v)=>a+v,0)/n,k=f.reduce((a,v,i)=>a+(v-mean)*T(i),0)/f.reduce((a,_,i)=>a+T(i)**2,0),e=f.map((v,i)=>v-mean-k*T(i)),big=(Math.max(...e)-Math.min(...e))*.35;
    let turns=0,dir=0,lo=e[0],hi=e[0];for(const v of e){lo=Math.min(lo,v);hi=Math.max(hi,v);if(dir>=0&&hi-v>big){if(dir)turns++;dir=-1;lo=hi=v}else if(dir<=0&&v-lo>big){if(dir)turns++;dir=1;lo=hi=v}}return turns>1?{...l,t:l.t.slice(0,-1)+'〜'}:l});
  return{...b,L,t:L.map(l=>l.t).join('\n')}}
// Pages read before this was here are put together when they're next shown, without asking Google again. A piece you corrected with Fix text stays as it is.
const mFxd=(m,i)=>mg&&mg.meta===m?new Set(Object.values(mFxAll()).filter(f=>f.k===mFxVol()&&f.i===i&&f.n).map(f=>f.o)):new Set();
function mJoinPage(m,nm,im,i){const all=(m.ocr&&m.ocr[nm])||[];if(!all.some(b=>b.g&&!(b.j>=GVJ)))return false;const fx=mFxd(m,i),ok=b=>b.g&&!fx.has(b.t),go=all.filter(ok),P=mPix(im);
  m.ocr[nm]=all.filter(b=>!ok(b)).concat((go.length>1?mJoin(go,im.naturalWidth,im.naturalHeight,mLineIn(P)):go).map(b=>P?mWave(b,P):b));m.ocr[nm].forEach(b=>{if(b.g)b.j=GVJ});return true}
// The size of a bubble's letters in the picture's pixels. Google's box for a letter can be tight or loose, so it's held to how far apart the letters stand.
const mEm=(b,P)=>{const a=b.L.filter(l=>[...l.t].length>1).map(l=>l.h*P.H/[...l.t].length/1.03).sort((p,q)=>p-q),d=a[a.length>>1],z=b.fs*P.H;return d?Math.min(d*1.15,Math.max(d*.9,z)):z};
// Google sometimes leaves out a column of a bubble it otherwise read, most often the first. This finds print beside the columns it did read, where the
// next column would be: letters of the same size, one under the other, with no outline in between. Furigana is too narrow to count.
function mMissed(b,P,others){if(!b.v||!b.L||!b.L.length)return[];const z=mEm(b,P),cols=b.L.map(l=>({x0:l.x*P.W,x1:(l.x+l.w)*P.W,y0:l.y*P.H,y1:(l.y+l.h)*P.H})),line=mLineIn(P),out=[];
  const top=Math.min(...cols.map(c=>c.y0)),end=Math.max(...cols.map(c=>c.y1)),cen=c=>(c.x0+c.x1)/2;
  const look=(from,dir)=>{const c0=cen(from),near=c0+dir*z*.62,far=c0+dir*z*2.6,R={x0:Math.min(near,far),x1:Math.max(near,far),y0:top-z*1.5,y1:end+z*1.5};
    let it=P.bits(R).filter(q=>!q.edge&&Math.max(q.x1-q.x0,q.y1-q.y0)<z*1.35&&q.n>z*z*.006).sort((p,q)=>dir>0?p.x0-q.x0:q.x1-p.x1);if(!it.length)return null;
    // The pieces that make up the nearest column: they overlap side to side and fit in one letter's width.
    const col=()=>{const g={x0:it[0].x0,x1:it[0].x1},a=[];for(const q of it){const x0=Math.min(g.x0,q.x0),x1=Math.max(g.x1,q.x1);if(x1-x0<=z*1.25){g.x0=x0;g.x1=x1;a.push(q)}}return a};
    let my=col();
    // Furigana can stand in between: a narrow strip with clear space after it is passed over.
    {const s=[...my].sort((p,q)=>dir>0?p.x0-q.x0:q.x1-p.x1);let e=dir>0?s[0].x1:s[0].x0,n=1;while(n<s.length&&(dir>0?s[n].x0<e+z*.04:s[n].x1>e-z*.04)){e=dir>0?Math.max(e,s[n].x1):Math.min(e,s[n].x0);n++}
      if(Math.abs(e-(dir>0?s[0].x0:s[0].x1))<z*.55){const rest=it.filter(q=>!s.slice(0,n).includes(q));if(rest.length){const keep=it;it=rest;const b=col(),ww=a=>Math.max(...a.map(q=>q.x1))-Math.min(...a.map(q=>q.x0)),hh=a=>Math.max(...a.map(q=>q.y1))-Math.min(...a.map(q=>q.y0));if(ww(b)>z*.6&&hh(b)>z*1.5&&ww(my)>z*1.05)my=b;else if(ww(my)<z*.6)my=b;else it=keep}}}
    // Without what stands apart, above or below.
    my.sort((p,q)=>p.y0-q.y0);const runs=[];for(const q of my){const r=runs[runs.length-1];if(r&&q.y0-r.y1<z*.8){r.y1=Math.max(r.y1,q.y1);r.x0=Math.min(r.x0,q.x0);r.x1=Math.max(r.x1,q.x1);r.n+=q.n;r.k++}else runs.push({x0:q.x0,x1:q.x1,y0:q.y0,y1:q.y1,n:q.n,k:1})}
    const w=runs.sort((p,q)=>q.y1-q.y0-(p.y1-p.y0))[0],h=w.y1-w.y0,ww=w.x1-w.x0,d=Math.abs(cen(w)-c0)/z;
    if(ww<z*.6||h<z*1.5||w.k<2||d<.95||d>2.1||w.n<ww*h*.07||w.n>ww*h*.6||Math.min(w.y1,end)-Math.max(w.y0,top)<Math.min(h,end-top)*.5||w.y0<top-z*1.2)return null;
    if(others.some(o=>{const x0=o.x*P.W,y0=o.y*P.H;return Math.min(x0+o.w*P.W,w.x1)-Math.max(x0,w.x0)>ww*.3&&Math.min(y0+o.h*P.H,w.y1)-Math.max(y0,w.y0)>h*.2}))return null;
    const S=dir>0?{x0:from.x1,x1:w.x0}:{x0:w.x1,x1:from.x0};if(S.x1-S.x0>2&&line({...S,y0:Math.max(w.y0,top),y1:Math.min(w.y1,end)},true))return null;return{x0:w.x0,x1:w.x1,y0:w.y0,y1:w.y1}};
  const by=[...cols].sort((p,q)=>cen(q)-cen(p));
  // Up to two columns before the first and after the last, and any gap in between that has room for one.
  for(const [c,dir] of [[by[0],1],[by[by.length-1],-1]]){let f=c;for(let n=0;n<2;n++){const w=look(f,dir);if(!w)break;out.push(w);f=w}}
  for(let i=0;i+1<by.length;i++)if((cen(by[i])-cen(by[i+1]))/z>1.95){const w=look(by[i],-1);if(w&&w.x0>by[i+1].x1)out.push(w)}
  return out}
// The note before the first page goes to Google, with Don't use Google. Nothing is sent until it's answered or has been on screen for 8 seconds, and it stays up until it's tapped.
async function gvTell(me){let n=$('mGvN'),go=false;const w=$('mgr');if(!w)return;
  if(!n){n=document.createElement('div');n.id='mGvN';n.className='mscan mgvn';n.setAttribute('role','status');
    n.innerHTML='<span>'+(me.meta.mk?'Some pages in this manga are only images, so you can\'t look up words on them yet.':'This manga is only images, so you can\'t look up words yet.')+' Google can read the pages for you. The page you\'re on and the next 10 are sent to Google.</span><span class="mgvb"><button type="button">Don\'t use Google</button><button type="button" class="prim">OK</button></span>';w.append(n)}
  const [off,yes]=n.querySelectorAll('button'),end=()=>{go=true;n.remove();if(mg===me)$('mView').focus({preventScroll:true})};
  yes.onclick=end;off.onclick=()=>{end();if(mg===me){me.pref.gvs=true;gvSet(false)}};
  for(let t=0;t<80&&!go&&mg===me&&me.pref.gv&&me.pref.auto;)await new Promise(r=>setTimeout(r,100)),document.visibilityState==='visible'&&!document.querySelector('.svnote')&&t++; // a saved-time note from the last manga can lie over it
  if(mg===me&&(go||me.pref.gv&&me.pref.auto)){me.pref.gvs=true;mPrefSet(me.pref)}}
function gvOff(why,ms){gvWhy=why;gvStop=Date.now()+ms}
const mClean=t=>t.replace(/\s+/g,'').replace(/…/g,'...').replace(/[・.]{2,}/g,m=>'.'.repeat(m.length)).replace(/[!-~]/g,ch=>String.fromCharCode(ch.charCodeAt(0)+0xFEE0));

// Pages picked as separate images are packed into an uncompressed zip, so they are stored and read the same way as a CBZ.
const mCrcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function mCrc(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=mCrcT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function mZip(files,flat){const te=new TextEncoder(),parts=[],cen=[],used=new Set();let off=0;
  // Each page goes in a numbered folder (0001/, 0002/…) so the pages keep the order they were given, even when names repeat
  // across folders or don't sort well. The file's own name stays, since .mokuro files find pages by it. An EPUB (flat) keeps its names as they are.
  for(const [i,f] of files.entries()){const d=new Uint8Array(await f.arrayBuffer()),nm=te.encode(flat?f.name:String(i+1).padStart(5,'0')+'/'+f.name),crc=mCrc(d);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
    parts.push(h.buffer,nm,d);const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);
    c.setUint16(28,nm.length,true);c.setUint32(42,off,true);cen.push(c.buffer,nm);off+=30+nm.length+d.length}
  const cs=cen.reduce((a,b)=>a+(b.byteLength||b.length),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer])}
