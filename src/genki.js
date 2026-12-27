// ---------- Genki chapters: what to do at the end of each lesson, from the ATLJapanese learning path ----------
// After each chapter: grammar drills, the dialogue video, two graded readers, My Kikitori listening (Genki I), and the workbook's listening and reading.
// Mock JLPT N5 after lesson 12 (Genki I) and N4 after lesson 23 (Genki II). Ticks live in st.genkiL and sync with the profile.
// Dialogue videos are the official ones on genki3.japantimes.co.jp (The Japan Times).
const GKT=[['新[あたら]しい友達[ともだち]','New Friends'],['買[か]い物[もの]','Shopping'],['デートの約束[やくそく]','Making a Date'],['初[はじ]めてのデート','The First Date'],
 ['沖縄[おきなわ]旅行[りょこう]','A Trip to Okinawa'],['ロバートさんの一日[いちにち]',"A Day in Robert's Life"],['家族[かぞく]の写真[しゃしん]','Family Picture'],['バーベキュー','Barbecue'],
 ['かぶき','Kabuki'],['冬休[ふゆやす]みの予定[よてい]','Winter Vacation Plans'],['休[やす]みの後[あと]で','After the Vacation'],['病気[びょうき]','Feeling Ill'],
 ['アルバイト探[さが]し','Looking for a Part-time Job'],['バレンタインデー',"Valentine's Day"],['長野[ながの]旅行[りょこう]','A Trip to Nagano'],['忘[わす]れ物[もの]','Lost and Found'],
 ['ぐちとうわさ話[ばなし]','Grumble and Gossip'],['ジョンさんのアルバイト',"John's Part-time Job"],['出迎[でむか]え','Meeting the Boss'],['メアリーさんの買[か]い物[もの]','Mary Goes Shopping'],
 ['どろぼう','Burglar'],['日本[にほん]の教育[きょういく]','Education in Japan'],['別[わか]れ','Good-bye']];
// The Vimeo videos only play inside Genki's own page, so the button opens that page (no per-lesson links there).
const GK_VID='https://genki3.japantimes.co.jp/en/student/dialoguevideo.html';
// Graded readers: Jeff's Drive folders "Genki I Graded Readers" and "Genki II Graded Readers", two PDFs per lesson ([file id, title]).
const GKR=[[['1YSV2ZS_Ij-e3mfdUBKxcHfVI3ZAtxjjI','メアリーさんのともだち'],['1M3zpVyn6LU_sT-UMMb7W5DlHpVjyDySR','はじめまして']],
 [['1QcQPUcgR6c_ZmuCapeG5d_IFYNUHV9C5','さくらだいがく'],['1UfyTxTvr6O6WJNplugG4-COb75LlceKT','100えんショップ']],
 [['1iEkY6zuGXO2Vm_oZF_0xbM5_7Zf5xpo3','今日は日曜日'],['1rgtEx7eOCpD2QZJZhgm8g_T-KxFR8tjU','おかえりなさい']],
 [['1tmAXJWuEu42watvhn14pLxGguWsxJWfD','たけしさんの週末'],['109A3vtE-lvn9Wy-krx0R2fZ8xJ0HFODP','ロバートさんのゴールデンウィーク']],
 [['1juG5hwyfpYaEoGqU6-9JZ92qpDKAvOVY','沖縄旅行'],['1ZRyswTk-579cWcgQ2NEgefPJYc_8wEBS','動物の島']],
 [['1uoFMiiiNHSZTS1C-K2LnpTqGkFM_GeCS','クラス旅行 ー奈良ー'],['1kkYZI4YPULjay7PUi1utGST_yHlhqu6u','バザー']],
 [['1UF6Ad3wb_fKilbrbZXkmZK2fE13GaLFQ','ソラさんの猫'],['1YFeRjwd_GbEmqK5gZCgKMW3zSN62EZvA','塾がきらい']],
 [['1NdN7oCD9ps5YXpkOS1m28ZsJRBzDvlqH','つりに行きましょう'],['1ef4z5ikxLUTNKJTajmqGCMqOkwOzrM1z','大阪・道頓堀']],
 [['1scwPM3VU2m7s_zVbxiA8HFa08xdbliiS','花見'],['1IRMb4YECObSR9fWYXOlZJFcgwO1nacN7','学校のトイレ']],
 [['1jjAzuSaJlJqugpZvmCqrbTMjqB-27oD6','メアリーさん、相撲を見る'],['19o0s6mJdGtJfyHyy4g6vRhz8HBiG0sFO','ウデイさんの冬休み']],
 [['1ekk7N6FOCsJGvAIMYjLftbQ1gU_TuWT1','ロバートさんのお兄さん'],['1xU0DnscYzfwTVVH1ffwpuUKNTeLGB9tQ','ゆいさんの夢']],
 [['1Yzp4hHwZ_KOkqwVdqFUyLUo2XFovz1Vn','ジョンさんのアパート'],['1h4gs6N-es4fK_grO0ijLer2KtC2nBi7Y','ホームシックのメアリーさん']],
 [['1Oq-Y3zi0PTrl14lPJWBq5cZQDn_IIyAe','大分の温泉'],['1ImfFaTLrFdnTZi33uFnlBF2YGqs8ZQaa','ロバートさんのサークル']],
 [['13cL4CvR1wjuT7rDOdT9N_ngjJ-AaGJU_','りんごと兄弟'],['1a7OmRAhhMzyIFxwhDzHSo7A2bbbyYjeX','京都でお願いをしましょう']],
 [['1U6V5TqvTcPJzycPX3tUOhHIOG8L8eOt6','マスクの女の子'],['13AykXsqRXk09DEKrqZ1Hezm2e1lmmMi-','金沢の文化と歴史']],
 [['18ugj7zt0nOkOuLV_iwiClxnv5Ae911Se','スノーモンキー'],['1bw07mCNMaj98eL1z0Rt-F5BB0t9yMf71','彦一の話']],
 [['1UptpJPIjP7fmdIMMt1DX6LW-VpXR70Sw','先生の時計'],['1-WH1KA6Vsb6iuTcKuvdF9fvEmclcyavG','歌舞伎の歴史']],
 [['1i9r_7G1PBQqWol6fZt_i9COuofCuFdTY','メリーさんの電話'],['1VZMElrbeZsw6iJVicrCTDrHPbLMBnMiq','将来さん']],
 [['1Gua_bxWZLRGg0VRvCi9VIMJ9Yx8szp1d','鉢かぶり姫'],['1xpCKUJw-iN7FjtVqscQ5UO6lUPEu-gww','日本のおもしろい妖怪']],
 [['1dgKUj-H7D08Bd-ajWqb4s3fnyogf-CtA','湯布院 ー小さい町の大きい夢ー'],['1IELM4DHfE_T0I7Wl7j2tImR2odCT2CE1','かっぱの話']],
 [['1epE8aEP2P1FmQXgSzfzMNV7oej5HefUu','犬寺'],['1weXK4Rn4iYnRTEgUq-djTnFXz0w2kulh','落語「死神」']],
 [['11K774gNgVbnvr4QZwuJ_aViXQYvGwoJh','猿の手'],['1FQfYkvnUXcqJIuYY7c-w96xG0sqVWPiZ','吉備真備の伝説']],
 [['1vDARzZ5OTQbyI2958sdXzoQZFkK0uT03','うば捨て山'],['12sY-hFq7DyxgBDwBmy80u2zI4-ygdtyO','やなせたかしとアンパンマン']]];
const GK_TESTS='https://www.jlpt.jp/e/samples/sampleindex.html';
// Items a student ticks, per lesson. (An old Chapter review tick, id cr, may still sit in saved data; nothing counts it.) Grammar drills tick themselves from the drills. My Kikitori (mykikitori.com) is free listening practice for Genki I, lessons 1-12.
// c is what the timer counts the time as (1 Listening, 2 Reading), on is the name it shows while it runs.
const GKI=l=>[{id:'v',n:'Dialogue video',s:'Lesson '+l+' on the Genki site',a:'Watch',u:GK_VID,c:1,on:'Genki lesson '+l+' dialogue'},
 ...GKR[l-1].map((r,i)=>({id:'r'+(i+1),n:'Reader '+(i+1),s:r[1],a:'Read',u:'https://drive.google.com/file/d/'+r[0]+'/view',c:2,on:r[1]})),
 ...(l<=12?[{id:'k',n:'Listening',s:'My Kikitori',a:'Listen',u:'https://www.mykikitori.com/lesson-'+l,c:1,on:'My Kikitori lesson '+l}]:[]),
 {id:'wl',n:'Workbook listening',s:'聞く練習'},{id:'wr',n:'Workbook reading',s:'読み書き'}];
// Quartet I ends with a mock N3 (lesson 106 = Quartet lesson 6). Its goal is from the B Gumi syllabus.
const GKM={12:{lv:'N5',book:'Genki I',k:500,w:1100},23:{lv:'N4',book:'Genki II',k:800,w:1900},106:{lv:'N3',book:'Quartet I',k:1100,w:'3,000 to 4,000'}};
const gkN=l=>GKI(l).length+1;
function GKL(){if(!st.genkiL||typeof st.genkiL!=='object')st.genkiL={};const g=st.genkiL;if(!g.c||typeof g.c!=='object')g.c={};return g}
const gkDr=l=>GDRILLS.map((d,i)=>d.l===l?i:-1).filter(i=>i>=0);
function gkDrills(l){const L=GL(),ix=gkDr(l);return{ix,done:ix.filter(i=>L.g[gPid(i)]).length}}
// The lesson's grammar is done once its mixed set is done (or, from before the mixed set, every point's own set).
function gkGramOK(l){const d=gkDrills(l);return!!GL().gx[l]||d.done>=d.ix.length}
function gkCount(l){const c=GKL().c[l]||{};return GKI(l).filter(x=>c[x.id]).length+(gkGramOK(l)?1:0)}
const gkMock=lv=>(st.mock||[]).filter(x=>x.lv===lv).sort((a,b)=>a.d<b.d?1:-1)[0]||null;
// The Genki lesson to show first: the one the student last worked on (or the latest with something done, a tick or a point's drill), or the
// next one once it's all done.
function gkCur(){const g=GKL();let l=+g.cur||0;if(!l){const L=GL(),t=Object.keys(g.c).concat(Object.keys(L.gx),GDRILLS.filter((d,i)=>L.g[gPid(i)]).map(d=>d.l)).map(Number).filter(n=>n>=1&&n<=23);l=t.length?Math.max(...t):1}
  if(gkCount(l)>=gkN(l)){if(GKM[l]&&!gkMock(GKM[l].lv))return{m:l};if(l<23)return{l:l+1,next:true};if(qkHas(101)){const q=qkCur();return q.m||q.next?q:{l:q.l,next:true}}}return{l}}
const gkBook=l=>l<=12?'Genki I':'Genki II';
// One card for the book the student is in: the book of the last lesson they opened (g.bk). For progress from before that was kept, it's Quartet
// only for someone who has done Quartet drills, or has opened Quartet and never a Genki lesson.
function chQ(){const g=GKL(),L=GL();if(g.bk)return g.bk==='q';if(!g.qcur)return Object.keys(L.gx).some(l=>+l>100)||GDRILLS.some((d,i)=>d.l>100&&L.g[gPid(i)]);
  return!g.cur&&!Object.keys(g.c).length&&!GDRILLS.some((d,i)=>d.l<100&&L.g[gPid(i)])||gkGramOK(+g.qcur)||GDRILLS.some((d,i)=>d.l>100&&L.g[gPid(i)])}
const chCur=()=>chQ()&&qkHas(101)?qkCur():gkCur();
const chN=l=>l>100?l-100:l,chBook=l=>l>100?qkBook(l):gkBook(l);
function chHero(){const c=chCur(),l=c.l,card=(s,h,k)=>`<section class="card gkhero"><h2>Chapters <span class="jp">課</span></h2>
   <div class="knnext"><div><p class="mute small">${s}</p>${h}</div><button type="button" class="prim" data-gk="${k}">Open</button></div>
   <button type="button" class="knmore" data-gg="chapters">All lessons</button></section>`;
  if(c.m){const M=GKM[c.m];return card(M.book+' done',`<h3>Mock JLPT ${M.lv}</h3>`,'m'+c.m)}
  const T=l>100?QKT[l]&&QKT[l][0]:GKT[l-1][0];
  return card(`${c.next?'Next · ':''}${chBook(l)}${T?` · Lesson ${chN(l)}`:''}${l>100?'':` · ${gkCount(l)} of ${gkN(l)} done`}`,T?`<h3 lang="ja">${gRuby(T)}</h3>`:`<h3>Lesson ${chN(l)}</h3>`,'l'+l)}
// All lessons: a fold per book, open at the book the first page shows.
const CHB=[['Genki I',1,12],['Genki II',13,23],['Quartet I',101,106],['Quartet II',107,112]];
function chListView(){const c=chCur(),at=c.m||c.l;
  const row=l=>{const q=l>100,n=q?0:gkCount(l),N=q?0:gkN(l),ok=q?gkGramOK(l):n>=N,T=q?QKT[l]&&QKT[l][0]:GKT[l-1][0];
    return`<button type="button" class="grpt gkrow" data-gk="l${l}"><span><b>${chN(l)}</b> ${T?`<span lang="ja">${gRuby(T)}</span>`:`<span class="mute small">${gkDr(l).length} grammar points</span>`}</span><em class="${ok?'':'mute'}">${ok?'✓':n?n+'/'+N:''}</em></button>`};
  const ms=l=>{const M=GKM[l];return M?`<button type="button" class="grpt gkrow gkms" data-gk="m${l}"><span>Mock JLPT ${M.lv}</span><em>${gkMock(M.lv)?'✓':''}</em></button>`:''};
  return`<div class="grtop"><b>All lessons</b>${gUpB()}</div>
  <div class="grfold">${CHB.map(([t,a,b])=>{const ls=Array.from({length:b-a+1},(_,i)=>a+i).filter(l=>l<100||qkHas(l));return ls.length?`<details class="imlvl"${at>=a&&at<=b?' open':''}><summary><b>${t}</b></summary><div class="grles">${ls.map(row).join('')}${ms(b)}</div></details>`:''}).join('')}</div>`}
// A lesson's grammar points under its mixed set, each with its own drill. ✓ once that drill is done.
const gkPts=l=>`<div class="grles gkpts">${gkDr(l).map(i=>{const w=gLeft(gPid(i));return`<button type="button" class="grpt" data-gp="${i}"><span>${gRuby(GDRILLS[i].t)}</span>${w?`<small class="mute grlft">Continue ${w}</small>`:''}<em>${GL().g[gPid(i)]?'✓':''}</em></button>`}).join('')}</div>`;
// The button for a lesson's grammar drills (d) or extra credit (x). A set left partway says Continue, with how far you got.
function gkGo(a,l,w){const at=gLeft((a==='d'?'l':'r')+l);return`<span class="grgo">${at?`<small class="mute">${at}</small>`:''}<button type="button" class="gkgo" data-gk="${a}${l}">${at?'Continue':w}</button></span>`}
function gkLessonView(l){const T=GKT[l-1],c=GKL().c[l]||{},dOK=gkGramOK(l),xr=GL().gr[l];
  // The readers are for ATLJapanese students (Jeff shares the Drive folders), so a line above the two says so.
  const row=x=>{const on=!!c[x.id],link=x.u||'';
    return`${x.id==='r1'?'<p class="gkrdn mute">Readers are only available to students</p>':''}<div class="gkitem${on?' on':''}"><label class="chkrow"><input type="checkbox" data-gkc="${x.id}" ${on?'checked':''}><span>${esc(x.n)}${x.s?`<small class="mute" lang="ja">${esc(x.s)}</small>`:''}</span></label>${link?`<a class="gkgo" href="${link}" target="_blank" rel="noopener" data-out="${x.c||1}" data-on="${esc(x.on||x.n)}">${x.a}</a>`:''}</div>`};
  return`<div class="grtop"><span class="mute small">Lesson ${l} · ${gkBook(l)}</span>${gUpB()}</div>
  <section class="card"><h2 class="grpth" lang="ja">${gRuby(T[0])}</h2><p class="mute small">${esc(T[1])}</p>
   <div class="gkitem${dOK?' on':''}"><div class="chkrow"><span class="gkauto" aria-hidden="true">${dOK?'✓':''}</span><span>Grammar drills<small class="mute">This lesson's grammar, mixed</small></span></div>${gkGo('d',l,dOK?'Again':'Start')}</div>
   ${gkPts(l)}
   ${l>=2?`<div class="gkitem gkx"><div class="chkrow"><span class="gkauto" aria-hidden="true">★</span><span>Extra credit<small class="mute">Review lessons 1 to ${l}${xr?` · best ${xr.b} of ${xr.n||10}`:''}</small></span></div>${gkGo('x',l,'Start')}</div>`:''}
   ${GKI(l).map(row).join('')}</section>
  ${GKM[l]?`<button type="button" class="prim knwide" data-gk="m${l}">Next: mock JLPT ${GKM[l].lv}</button>`:l<23?`<button type="button" class="knlink" data-gk="l${l+1}">Lesson ${l+1}</button>`:''}`}
function gkMockView(l){const M=GKM[l],r=gkMock(M.lv),e=r&&typeof mockEst==='function'?mockEst(r):null,w=+st.words||0,k=+st.kanji||0;
  const when=r?parse(r.d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
  return`<div class="grtop"><span class="mute small">After ${M.book}</span>${gUpB()}</div>
  <section class="card"><h2>Mock JLPT ${M.lv} <span class="jp">模試</span></h2>
   <p class="small">Review for a class or two, then take a full ${M.lv} practice test, timed, start to finish. There's no grade. It shows what you've got down and what needs review.</p>
   ${r?`<p class="small gkdone">✓ Logged ${when}${e?`, about ${e.tot}/180`:''}</p>`:''}
   <div class="knbtns"><a class="gkgo prim" href="${GK_TESTS}" target="_blank" rel="noopener">Find a test</a><button type="button" data-gk="s${l}">${r?'Log another':'Log my score'}</button></div></section>
  <section class="card"><h3>${M.book} goal</h3><p class="small">About ${M.k.toLocaleString()} kanji and ${M.w.toLocaleString()} words.${w||k?` You know ${k.toLocaleString()} kanji and ${w.toLocaleString()} words.`:''}</p>
   ${l===23?'<p class="small">Next is Stage II. Ask Jeff-sensei about the 3rd year class.</p>':''}</section>`}
// ---------- Quartet chapters: the same lesson cards for Quartet I (lessons 1-6) and Quartet II (7-12) ----------
// Lessons are kept as 101-112 so they never mix with Genki's. For now each card has the lesson's grammar, mixed, and extra
// credit; Jeff adds the reading exercises later.
const qkBook=l=>l<=106?'Quartet I':'Quartet II';
// Quartet I lesson titles (B Gumi syllabus) and each lesson's two reading (読み物) titles (the book's word list). Quartet II: none yet.
const QKT={101:['日本[にほん]を代表[だいひょう]する有名人[ゆうめいじん]',['アニメ映画[えいが]監督[かんとく] 宮崎駿[みやざきはやお]','ノーベル賞[しょう]を取[と]った研究者[けんきゅうしゃ] 山中伸弥[やまなかしんや]教授[きょうじゅ]']],
 102:['メールと手紙[てがみ]',['留学先[りゅうがくさき]からのメール','先生[せんせい]への手紙[てがみ]']],
 103:['日本[にほん]を楽[たの]しむ',['留学生[りゅうがくせい]のための富士[ふじ]登山[とざん]ガイド','居酒屋[いざかや] ～日本[にほん]らしさが感[かん]じられる場所[ばしょ]～']],
 104:['外国[がいこく]での経験[けいけん]',['座談会[ざだんかい] ～留学[りゅうがく]を語[かた]る～','留学生[りゅうがくせい]の日本[にほん]体験[たいけん]']],
 105:['和食[わしょく]のすすめ',['回転[かいてん]ずし入門[にゅうもん]','肉[にく]じゃがの作[つく]り方[かた]']],
 106:['日本[にほん]社会[しゃかい]への声[こえ]',[]]};
const qkHas=l=>l>=101&&l<=112&&GDRILLS.some(d=>d.l===l);
function qkCur(){const g=GKL();let l=+g.qcur||101;if(l<101||l>112)l=101;if(gkGramOK(l)){if(GKM[l]&&!gkMock(GKM[l].lv))return{m:l};if(qkHas(l+1))return{l:l+1,next:true}}return{l}}
function qkLessonView(l){const dOK=gkGramOK(l),xr=GL().gr[l],n=l-100;
  return`<div class="grtop"><span class="mute small">Lesson ${n} · ${qkBook(l)}</span>${gUpB()}</div>
  <section class="card">${QKT[l]?`<h2 class="grpth" lang="ja">${gRuby(QKT[l][0])}</h2>${QKT[l][1].map((r,i)=>`<p class="mute small" lang="ja">読み物${i+1}　${gRuby(r)}</p>`).join('')}`:`<h2 class="grpth">Lesson ${n}</h2><p class="mute small">${qkBook(l)}</p>`}
   <div class="gkitem${dOK?' on':''}"><div class="chkrow"><span class="gkauto" aria-hidden="true">${dOK?'✓':''}</span><span>Grammar drills<small class="mute">This lesson's grammar, mixed</small></span></div>${gkGo('d',l,dOK?'Again':'Start')}</div>
   ${gkPts(l)}
   ${n>=2?`<div class="gkitem gkx"><div class="chkrow"><span class="gkauto" aria-hidden="true">★</span><span>Extra credit<small class="mute">Review Quartet lessons 1 to ${n}${xr?` · best ${xr.b} of ${xr.n||10}`:''}</small></span></div>${gkGo('x',l,'Start')}</div>`:''}</section>
  ${GKM[l]?`<button type="button" class="prim knwide" data-gk="m${l}">Next: mock JLPT ${GKM[l].lv}</button>`:qkHas(l+1)?`<button type="button" class="knlink" data-gk="l${l+1}">Lesson ${n+1}</button>`:''}`}
// The next drill in the same lesson that isn't done yet, or -1.
function gkNextIn(D){const L=GL();return gkDr(D.back.l).find(j=>j!==D.i&&!L.g[gPid(j)])??-1}
function gkAfterMock(){if(gV&&gV.v==='gkm')grDraw()}
// ---------- Events ----------
(()=>{const p=$('p-grammar');if(!p)return;const go=v=>{gV=v;grDraw();scrollTo(0,0)};
  p.addEventListener('click',e=>{const b=e.target.closest('[data-gk]');if(!b)return;const a=b.dataset.gk,t=a[0],l=+a.slice(1);
    if(t==='l'){const g=GKL();g[l>100?'qcur':'cur']=l;g.bk=l>100?'q':'g';save();go({v:'gk',l})}
    else if(t==='m')go({v:'gkm',l});
    else if(t==='s')mockOpen(GKM[l].lv);
    else if(t==='d')gOpen('l'+l,{v:'gk',l});
    else if(t==='x')gOpen('r'+l,{v:'gk',l})});
  p.addEventListener('change',e=>{const x=e.target;if(!x.dataset||!x.dataset.gkc||!gV||gV.v!=='gk')return;const g=GKL(),l=gV.l,c=g.c[l]||(g.c[l]={});
    if(x.checked)c[x.dataset.gkc]=key(today());else delete c[x.dataset.gkc];if(!Object.keys(c).length)delete g.c[l];g.cur=l;g.bk='g';save();grDraw()})})();
