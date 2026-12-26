// ---------- Grammar: a conjugation practice tool and fill-in-the-blank grammar drills ----------
// The conjugation tool follows the idea of Bailey Snyder's Japanese conjugation practice site (type the form, see the rule,
// missed forms come back sooner). That site is GPL-3.0, so nothing is copied from it: the word list, rules and code here
// were written for Tsumiage. Forms are ordered by the Genki lesson that teaches them.
// Progress lives in st.gramL and syncs with the profile. Practice time counts toward SRS and Grammar.
// The Japanese shown (the word in Conjugation and its answer once checked, a drill's sentences and notes) is marked .tslook, so
// a tap opens the dictionary popup (lookup.js). Tiles and choice buttons aren't marked: a tap on them picks. A blank stays a blank.

// Words: reading in brackets after kanji | meaning | type. Types: ru, u, iku (行く), aru, suru, kuru, i, ii (いい), na.
// A trailing * marks a verb that describes a state, so forms like let's, can and command are left out for it.
const GWORDS=`高[たか]い|expensive, tall|i|2;おいしい|delicious|i|2;食[た]べる|eat|ru|3;見[み]る|see, watch|ru|3;起[お]きる|get up|ru|3;寝[ね]る|sleep|ru|3;
行[い]く|go|iku|3;帰[かえ]る|go home|u|3;聞[き]く|listen, ask|u|3;飲[の]む|drink|u|3;話[はな]す|speak|u|3;読[よ]む|read|u|3;
する|do|suru|3;来[く]る|come|kuru|3;勉強[べんきょう]する|study|suru|3;早[はや]い|early|i|3;いい|good|ii|3;いる|be (people, animals)|ru|4;
会[あ]う|meet|u|4;買[か]う|buy|u|4;書[か]く|write|u|4;撮[と]る|take (a photo)|u|4;待[ま]つ|wait|u|4;分[わ]かる|understand|u*|4;
ある|be (things)|aru*|4;出[で]かける|go out|ru|5;泳[およ]ぐ|swim|u|5;乗[の]る|ride|u|5;安[やす]い|cheap|i|5;大[おお]きい|big|i|5;
小[ちい]さい|small|i|5;新[あたら]しい|new|i|5;古[ふる]い|old (things)|i|5;暑[あつ]い|hot (weather)|i|5;寒[さむ]い|cold (weather)|i|5;面白[おもしろ]い|interesting|i|5;
つまらない|boring|i|5;難[むずか]しい|difficult|i|5;忙[いそが]しい|busy|i|5;楽[たの]しい|fun|i|5;怖[こわ]い|scary|i|5;優[やさ]しい|kind|i|5;
かっこいい|cool, good-looking|ii|5;静[しず]か|quiet|na|5;元気[げんき]|healthy, energetic|na|5;暇[ひま]|free (time)|na|5;好[す]き|liked|na|5;嫌[きら]い|disliked|na|5;
きれい|pretty, clean|na|5;賑[にぎ]やか|lively|na|5;開[あ]ける|open|ru|6;閉[し]める|close|ru|6;教[おし]える|teach|ru|6;忘[わす]れる|forget|ru|6;
降[お]りる|get off|ru|6;借[か]りる|borrow|ru|6;遊[あそ]ぶ|play, hang out|u|6;急[いそ]ぐ|hurry|u|6;返[かえ]す|give back|u|6;消[け]す|turn off|u|6;
死[し]ぬ|die|u|6;座[すわ]る|sit|u|6;立[た]つ|stand|u|6;使[つか]う|use|u|6;手伝[てつだ]う|help|u|6;入[はい]る|enter|u|6;
持[も]つ|hold, carry|u|6;休[やす]む|rest|u|6;電話[でんわ]する|call (on the phone)|suru|6;大変[たいへん]|tough|na|6;着[き]る|put on (clothes)|ru|7;歌[うた]う|sing|u|7;
住[す]む|live|u|7;働[はたら]く|work|u|7;知[し]る|get to know|u|7;長[なが]い|long|i|7;短[みじか]い|short|i|7;便利[べんり]|convenient|na|7;
親切[しんせつ]|kind|na|7;太[ふと]る|gain weight|u|7;結婚[けっこん]する|get married|suru|7;始[はじ]める|start|ru|8;洗[あら]う|wash|u|8;言[い]う|say|u|8;
作[つく]る|make|u|8;切[き]る|cut|u|8;要[い]る|need|u*|8;料理[りょうり]する|cook|suru|8;掃除[そうじ]する|clean|suru|8;有名[ゆうめい]|famous|na|8;
上手[じょうず]|good at|na|8;下手[へた]|bad at|na|8;思[おも]う|think|u|8;捨[す]てる|throw away|ru|8;運転[うんてん]する|drive|suru|8;洗濯[せんたく]する|do laundry|suru|8;
覚[おぼ]える|memorize|ru|9;出[で]る|leave, attend|ru|9;終[お]わる|end|u|9;弾[ひ]く|play (an instrument)|u|9;若[わか]い|young|i|9;踊[おど]る|dance|u|9;
始[はじ]まる|begin|u*|9;決[き]める|decide|ru|10;眠[ねむ]い|sleepy|i|10;簡単[かんたん]|easy|na|10;泊[と]まる|stay (at a hotel)|u|10;練習[れんしゅう]する|practice|suru|10;
旅行[りょこう]する|travel|suru|10;遅[おそ]い|slow, late|i|10;冷[つめ]たい|cold (things)|i|10;暖[あたた]かい|warm|i|10;涼[すず]しい|cool (weather)|i|10;疲[つか]れる|get tired|ru*|11;
習[なら]う|learn|u|11;走[はし]る|run|u|11;登[のぼ]る|climb|u|11;留学[りゅうがく]する|study abroad|suru|11;飼[か]う|own (a pet)|u|11;歩[ある]く|walk|u|12;
払[はら]う|pay|u|12;悪[わる]い|bad|i|12;甘[あま]い|sweet|i|12;痛[いた]い|painful|i|12;心配[しんぱい]する|worry|suru|12;別[わか]れる|break up|ru|12;
広[ひろ]い|wide, spacious|i|12;狭[せま]い|narrow, cramped|i|12;頑張[がんば]る|do your best|u|13;泣[な]く|cry|u|13;辛[から]い|spicy|i|13;悲[かな]しい|sad|i|13;
厳[きび]しい|strict|i|13;近[ちか]い|close, near|i|13;送[おく]る|send|u|14;あげる|give|ru|14;似合[にあ]う|look good on|u*|14`;
const GRB=/([々㐀-鿿豈-﫿]+)\[([^\]]+)\]/g;
const gPlain=s=>s.replace(GRB,'$1'),gKana=s=>s.replace(GRB,'$2');
const gRuby=s=>esc(s).replace(GRB,(m,k,r)=>`<ruby>${k}<rt>${r}</rt></ruby>`);
const GW=GWORDS.split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const[f,m,t0,l0]=x.split('|'),st8=t0.endsWith('*'),t=t0.replace('*','');
  const k=gPlain(f),r=gKana(f);let kp='',rp='';const re=new RegExp(GRB.source,'g');let mm,last=0;
  while(mm=re.exec(f)){kp+=f.slice(last,mm.index)+mm[1];rp+=gKana(f.slice(last,mm.index))+mm[2];last=re.lastIndex}
  return{f,k,r,m,t,l:+l0||99,st:st8,kp,rp,v:!/^(i|ii|na)$/.test(t)}});

// Forms in the order Genki teaches them. p: v verbs, a adjectives. l: Genki lesson (99 = not a Genki form).
// ば first comes in lesson 18 (～ばよかったです); lesson 22 uses it again for "if".
const GFORMS=[
 {id:'masu',p:'v',l:3,n:'Polite'},{id:'masen',p:'v',l:3,n:'Polite negative'},
 {id:'mashita',p:'v',l:4,n:'Polite past'},{id:'masendeshita',p:'v',l:4,n:'Polite past negative'},
 {id:'mashou',p:'v',l:5,n:'Let\'s (polite)',x:1},
 {id:'ap',p:'a',l:5,n:'Polite'},{id:'an',p:'a',l:5,n:'Polite negative'},{id:'apa',p:'a',l:5,n:'Polite past'},{id:'apn',p:'a',l:5,n:'Polite past negative'},
 {id:'te',p:'v',l:6,n:'て-form'},{id:'ate',p:'a',l:7,n:'て-form'},
 {id:'nai',p:'v',l:8,n:'Short negative'},{id:'sd',p:'a',l:8,n:'Short (with だ)',na:1},{id:'sn',p:'a',l:8,n:'Short negative'},
 {id:'ta',p:'v',l:9,n:'Short past'},{id:'nakatta',p:'v',l:9,n:'Short past negative'},{id:'sp',p:'a',l:9,n:'Short past'},{id:'spn',p:'a',l:9,n:'Short past negative'},
 {id:'adv',p:'a',l:10,n:'Adverb (く, に)'},{id:'tai',p:'v',l:11,n:'Want to (たい)',x:1},
 {id:'pot',p:'v',l:13,n:'Potential (can)',x:1},{id:'vol',p:'v',l:15,n:'Volitional (let\'s)',x:1},{id:'tara',p:'v',l:17,n:'たら (if, when)'},
 {id:'ba',p:'v',l:18,n:'ば (if)'},{id:'pass',p:'v',l:21,n:'Passive',x:1},{id:'caus',p:'v',l:22,n:'Causative (make, let)',x:1},
 {id:'cpass',p:'v',l:23,n:'Causative-passive',x:1},{id:'imp',p:'v',l:99,n:'Command',x:1}];
const GFORM=Object.fromEntries(GFORMS.map(f=>[f.id,f]));
const GLESSONS=[3,4,5,6,7,8,9,10,11,12,13,15,17,18,21,22,23];

// The conjugation engine. Returns every accepted kana answer, the usual one first.
const GROW={'う':'わいうえお','く':'かきくけこ','ぐ':'がぎぐげご','す':'さしすせそ','つ':'たちつてと','ぬ':'なにぬねの','ぶ':'ばびぶべぼ','む':'まみむめも','る':'らりるれろ'};
const gSh=(r,i)=>r.slice(0,-1)+GROW[r.slice(-1)][i];
function gTe(w){const r=w.r,t=w.t,b=r.slice(0,-1),e=r.slice(-1);
  if(t==='ru')return b+'て';if(t==='suru')return r.slice(0,-2)+'して';if(t==='kuru')return r.slice(0,-2)+'きて';if(t==='iku')return b+'って';
  if('うつる'.includes(e))return b+'って';if('むぶぬ'.includes(e))return b+'んで';if(e==='く')return b+'いて';if(e==='ぐ')return b+'いで';return b+'して'}
function gStem(w){const r=w.r;if(w.t==='ru')return r.slice(0,-1);if(w.t==='suru')return r.slice(0,-2)+'し';if(w.t==='kuru')return r.slice(0,-2)+'き';return gSh(r,1)}
function gNai(w){const r=w.r,t=w.t;if(t==='ru')return r.slice(0,-1)+'ない';if(t==='suru')return r.slice(0,-2)+'しない';if(t==='kuru')return r.slice(0,-2)+'こない';if(t==='aru')return r.slice(0,-2)+'ない';return gSh(r,0)+'ない'}
function gConj(w,f){const r=w.r,t=w.t,b2=r.slice(0,-2);
  if(w.v){const s=gStem(w),ru=t==='ru',su=t==='suru',ku=t==='kuru',a=()=>gSh(r,0),te=gTe(w),ta=te.slice(0,-1)+(te.endsWith('で')?'だ':'た');
    switch(f){
     case'masu':return[s+'ます'];case'masen':return[s+'ません'];case'mashita':return[s+'ました'];case'masendeshita':return[s+'ませんでした'];case'mashou':return[s+'ましょう'];
     case'te':return[te];case'ta':return[ta];case'tara':return[ta+'ら'];case'nai':return[gNai(w)];case'nakatta':return[gNai(w).slice(0,-1)+'かった'];case'tai':return[s+'たい'];
     case'pot':return ru?[r.slice(0,-1)+'られる',r.slice(0,-1)+'れる']:su?[b2+'できる']:ku?[b2+'こられる',b2+'これる']:[gSh(r,3)+'る'];
     case'vol':return ru?[r.slice(0,-1)+'よう']:su?[b2+'しよう']:ku?[b2+'こよう']:[gSh(r,4)+'う'];
     case'ba':return ru?[r.slice(0,-1)+'れば']:su?[b2+'すれば']:ku?[b2+'くれば']:[gSh(r,3)+'ば'];
     case'pass':return ru?[r.slice(0,-1)+'られる']:su?[b2+'される']:ku?[b2+'こられる']:[a()+'れる'];
     case'caus':return ru?[r.slice(0,-1)+'させる']:su?[b2+'させる']:ku?[b2+'こさせる']:[a()+'せる'];
     case'cpass':return ru?[r.slice(0,-1)+'させられる']:su?[b2+'させられる']:ku?[b2+'こさせられる']:r.endsWith('す')?[a()+'せられる']:[a()+'せられる',a()+'される'];
     case'imp':return ru?[r.slice(0,-1)+'ろ']:su?[b2+'しろ',b2+'せよ']:ku?[b2+'こい']:[gSh(r,3)]}
    return null}
  const na=t==='na',s=t==='ii'?r.slice(0,-2)+'よ':r.slice(0,-1);
  if(na){const j=['じゃ','では'];switch(f){
    case'ap':return[r+'です'];case'an':return[r+'じゃないです',r+'じゃありません',r+'ではありません',r+'ではないです'];case'apa':return[r+'でした'];
    case'apn':return[r+'じゃなかったです',r+'じゃありませんでした',r+'ではありませんでした',r+'ではなかったです'];case'ate':return[r+'で'];case'sd':return[r+'だ'];
    case'sn':return j.map(x=>r+x+'ない');case'sp':return[r+'だった'];case'spn':return j.map(x=>r+x+'なかった');case'adv':return[r+'に']}return null}
  switch(f){case'ap':return[r+'です'];case'an':return[s+'くないです',s+'くありません'];case'apa':return[s+'かったです'];case'apn':return[s+'くなかったです',s+'くありませんでした'];
    case'ate':return[s+'くて'];case'sn':return[s+'くない'];case'sp':return[s+'かった'];case'spn':return[s+'くなかった'];case'adv':return[s+'く']}return null}
// Does this form apply to this word?
function gFits(w,f){const F=GFORM[f];if(!F)return false;if(F.p==='v'?!w.v:w.v)return false;if(F.na&&w.t!=='na')return false;
  if(F.x&&w.st)return false;if(w.t==='kuru'&&f==='imp')return false;if(w.k==='死ぬ'&&f==='imp')return false;return true}
// Kana answers, plus the same answers with the word's kanji.
function gKanjiOf(w,a){if(!w.kp)return a;if(w.t==='kuru'){const b=w.r.length-2;return w.k.slice(0,-1)+a.slice(b+1)}return a.startsWith(w.rp)?w.kp+a.slice(w.rp.length):a}
function gAnswers(w,f){const ks=gConj(w,f)||[];const out=new Set(ks);ks.forEach(a=>out.add(gKanjiOf(w,a)));return{main:ks[0],kanji:gKanjiOf(w,ks[0]),all:out}}

// The rule, in one line, for a word and form. This shows after every answer.
function gRule(w,f){const r=w.r,e=r.slice(-1),t=w.t,row=i=>GROW[e]?GROW[e][i]:'',A=row(0),I=row(1),E=row(3),O=row(4);
  const irr=t==='suru'?'する':t==='kuru'?'くる':'';
  const teU=()=>'うつる'.includes(e)?`${e} → って`:'むぶぬ'.includes(e)?`${e} → んで`:e==='く'?'く → いて':e==='ぐ'?'ぐ → いで':'す → して';
  const V={
   masu:{ru:'ru-verb: drop る, add ます.',u:`u-verb: ${e} → ${I}, then ます.`,suru:'Irregular: する → します.',kuru:'Irregular: くる → きます.'},
   te:{ru:'ru-verb: drop る, add て.',u:`u-verb: ${teU()}.`,iku:'行く is the one exception: 行って, not 行いて.',suru:'Irregular: する → して.',kuru:'Irregular: くる → きて.'},
   nai:{ru:'ru-verb: drop る, add ない.',u:e==='う'?'u-verb ending in う: う → わ, then ない.':`u-verb: ${e} → ${A}, then ない.`,aru:'ある is irregular: its negative is just ない.',suru:'Irregular: する → しない.',kuru:'Irregular: くる → こない.'},
   pot:{ru:'ru-verb: drop る, add られる.',u:`u-verb: ${e} → ${E}, then る.`,suru:'Irregular: する → できる.',kuru:'Irregular: くる → こられる.'},
   vol:{ru:'ru-verb: drop る, add よう.',u:`u-verb: ${e} → ${O}, then う.`,suru:'Irregular: する → しよう.',kuru:'Irregular: くる → こよう.'},
   ba:{ru:'ru-verb: drop る, add れば.',u:`u-verb: ${e} → ${E}, then ば.`,suru:'Irregular: する → すれば.',kuru:'Irregular: くる → くれば.',aru:'ある → あれば.'},
   pass:{ru:'ru-verb: drop る, add られる. Same as the potential.',u:`u-verb: ${e} → ${A}, then れる.`,suru:'Irregular: する → される.',kuru:'Irregular: くる → こられる.'},
   caus:{ru:'ru-verb: drop る, add させる.',u:`u-verb: ${e} → ${A}, then せる.`,suru:'Irregular: する → させる.',kuru:'Irregular: くる → こさせる.'},
   cpass:{ru:'ru-verb: drop る, add させられる.',u:e==='す'?`u-verb: す → さ, then せられる.`:`u-verb: ${e} → ${A}, then せられる. The short way, ${A}される, is right too.`,suru:'Irregular: する → させられる.',kuru:'Irregular: くる → こさせられる.'},
   imp:{ru:'ru-verb: drop る, add ろ.',u:`u-verb: ${e} → ${E}.`,suru:'Irregular: する → しろ.',kuru:'Irregular: くる → こい.'}};
  const pick=(o)=>o[t]||o[t==='iku'||t==='aru'?'u':t]||'';
  if(w.v){
    if(/^(masu|masen|mashita|masendeshita|mashou)$/.test(f)){const end={masu:'ます',masen:'ません',mashita:'ました',masendeshita:'ませんでした',mashou:'ましょう'}[f];return pick(V.masu).replace('ます',end)}
    if(f==='te')return pick(V.te);
    if(f==='ta'||f==='tara'){const x=f==='ta'?'Like the て-form, with た: ':'Short past + ら. Like the て-form, with たら: ';return t==='iku'?x+'行った'+(f==='tara'?'ら':'')+'.':x+gTe(w).replace(/て$/,'た').replace(/で$/,'だ')+(f==='tara'?'ら':'')+'.'}
    if(f==='nai')return pick(V.nai);
    if(f==='nakatta')return pick(V.nai).replace(/ない\.$/,'なかった.').replace('negative','past negative');
    if(f==='tai')return'Verb stem (the ます form without ます) + たい.';
    return pick(V[f])||''}
  const na=t==='na',ii=t==='ii';
  const endA={ap:'です',an:'くないです',apa:'かったです',apn:'くなかったです',ate:'くて',sn:'くない',sp:'かった',spn:'くなかった',adv:'く'}[f];
  const endN={ap:'です',an:'じゃないです',apa:'でした',apn:'じゃなかったです',ate:'で',sd:'だ',sn:'じゃない',sp:'だった',spn:'じゃなかった',adv:'に'}[f];
  if(na)return`な-adjective: add ${endN}.`+(r.endsWith('い')?` ${w.k} ends in い, but it's a な-adjective.`:'');
  if(ii)return f==='ap'?'いい stays いい here: いいです.':`いい changes to よ before this ending: よ${endA}.`;
  return f==='ap'?'い-adjective: add です.':`い-adjective: drop い, add ${endA}.`}

// Romaji to hiragana, for students without a Japanese keyboard yet.
const GRK=(()=>{const m={a:'あ',i:'い',u:'う',e:'え',o:'お'},v='aiueo';
  const rows={k:'かきくけこ',g:'がぎぐげご',s:'さしすせそ',z:'ざじずぜぞ',t:'たちつてと',d:'だぢづでど',n:'なにぬねの',h:'はひふへほ',b:'ばびぶべぼ',p:'ぱぴぷぺぽ',m:'まみむめも',r:'らりるれろ'};
  for(const c in rows)[...v].forEach((x,i)=>m[c+x]=rows[c][i]);
  Object.assign(m,{ya:'や',yu:'ゆ',yo:'よ',wa:'わ',wo:'を',shi:'し',chi:'ち',tsu:'つ',fu:'ふ',ji:'じ',si:'し',ti:'ち',tu:'つ',hu:'ふ',zi:'じ',di:'ぢ',du:'づ',
    nn:'ん',"n'":'ん',xtu:'っ',ltu:'っ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ','-':'ー',fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',
    je:'じぇ',she:'しぇ',che:'ちぇ'});
  const y={ky:'き',gy:'ぎ',sy:'し',zy:'じ',ty:'ち',dy:'ぢ',ny:'に',hy:'ひ',by:'び',py:'ぴ',my:'み',ry:'り',sh:'し',ch:'ち',j:'じ',jy:'じ',cy:'ち'};
  for(const c in y)[['a','ゃ'],['u','ゅ'],['o','ょ']].forEach(([x,s])=>{if(!m[c+x])m[c+x]=y[c]+s});
  return m})();
// Converts the romaji in s. Letters that could still become kana stay as they are, unless end is set.
function gToKana(s,end){s=s.normalize('NFKC').replace(/[‘’ʼ`]/g,"'").toLowerCase();let o='',i=0;
  while(i<s.length){const c=s[i];
    if(!/[a-z'\-]/.test(c)){o+=c;i++;continue}
    if(c==='n'&&s[i+1]==='n'){if(i+2>=s.length&&!end){o+=s.slice(i);break}o+='ん';i+=/[aiueoy]/.test(s[i+2]||'')?1:2;continue}
    if(c==='n'&&i+1<s.length&&!/[aiueoy']/.test(s[i+1])){o+='ん';i++;continue}
    if(c===s[i+1]&&/[bcdfghjkmpqrstvwxyz]/.test(c)){o+='っ';i++;continue}
    if(c==='t'&&s[i+1]==='c'){o+='っ';i++;continue}
    let hit=0;for(const L of[3,2,1]){const p=s.slice(i,i+L);if(p.length===L&&GRK[p]!==undefined){o+=GRK[p];i+=L;hit=1;break}}
    if(hit)continue;
    if(end){if(c==='n'){o+='ん';i++;continue}o+=s.slice(i);break}
    o+=s.slice(i);break}
  return o}

// ---------- State ----------
const GL=()=>{const L=st.gramL||(st.gramL={});L.c=L.c||{};L.g=L.g||{};L.gx=L.gx||{};L.gr=L.gr||{};L.sr=L.sr||{};L.cf=L.cf||{};return L};
const GCF0={up:3,forms:null,types:['ru','u','irr','i','na'],furi:true},gCf=()=>Object.assign({},GCF0,GL().cf);
const gTypeOf=w=>/^(suru|kuru|iku|aru)$/.test(w.t)?'irr':w.t==='ii'?'i':w.t;
function gForms(){const c=gCf();return c.forms?c.forms.filter(f=>GFORM[f]):GFORMS.filter(f=>f.l<=c.up&&f.l<99).map(f=>f.id)}
function gPool(){const fs=gForms(),ty=new Set(gCf().types),out=[];
  const up=gCf().up;GW.forEach((w,wi)=>{if(w.l>up||!ty.has(gTypeOf(w)))return;fs.forEach(f=>{if(gFits(w,f))out.push([wi,f])})});return out}
const gDay=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
// Picks the next item. Each chosen form gets the same share, and within it, forms you missed and forms you haven't seen come up more.
let gS=null,gV={v:'home'};
function gNext(){const S=gS,pool=gPool();if(!pool.length)return null;
  const due=S.back.findIndex(b=>b.at<=S.n);if(due>=0){const b=S.back.splice(due,1)[0];if(GW[b.wi]&&b.wi!==S.lastW)return[b.wi,b.f];S.back.push(b)}
  const per={};pool.forEach(([,f])=>per[f]=(per[f]||0)+1);const L=GL(),today=gDay();
  const wt=pool.map(([wi,f])=>{if(wi===S.lastW)return 0;const c=L.c[GW[wi].k+'.'+f];let x=3;
    if(c){const[n,m,s,d]=c;x=s===0&&m?8:s===1?2:s===2?1:.4;if(s>=3&&today-d>=7)x=1}return x/per[f]});
  let sum=wt.reduce((a,b)=>a+b,0);if(!sum)return pool[0];let r=Math.random()*sum;
  for(let i=0;i<pool.length;i++){r-=wt[i];if(r<=0)return pool[i]}return pool[pool.length-1]}
function gRecord(w,f,ok){const L=GL(),k=w.k+'.'+f,c=L.c[k]||[0,0,0,0];c[0]++;if(!ok){c[1]++;c[2]=0}else c[2]++;c[3]=gDay();L.c[k]=c;gTrim(L)}
// Keeps the record small enough to sync: 600 forms (well-known ones go first) and 500 sentences to review.
function gTrim(L){const c=L.c||{},sr=L.sr||{},ks=Object.keys(c),rs=Object.keys(sr);
  if(ks.length>600){ks.sort((a,b)=>(c[b][2]-c[a][2])||(c[a][3]-c[b][3]));ks.slice(0,ks.length-600).forEach(x=>delete c[x])}
  if(rs.length>500)rs.sort((a,b)=>sr[b].d-sr[a].d).slice(500).forEach(x=>delete sr[x]);return L}
// Practice time runs on the Today timer, the same bar as reading and listening, counted as SRS and Grammar.
// Any answer, tap or typing in a drill or in Conjugation starts it if no timer is running, and keeps it going.
// With no activity for a minute it pauses on its own (that minute still counts), and the next answer starts it again.
// A timer the student paused, or one already running for something else, is left alone. Resume on the bar counts as activity.
const G_IDLE=60000;
// gOwn: when this tab last saw practice. Only that tab pauses the timer right away; another open tab waits a little longer, since what it knows can be up to 20 seconds old.
let gOwn=0,gKept=0;
function gTick(){const n=Date.now();let t=st.timer;gOwn=n;
  if(!t){st.timer=t={acc:0,start:n,cat:'0',n:'Grammar',src:'grammar',gr:1,ga:n};save();tLoop();return}
  if(!t.gr)return;t.ga=n;if(!t.start&&t.gp){t.start=n;t.gp=0;save();tLoop()}else if(n-gKept>20000){gKept=n;save()}}
function gIdle(){const t=st.timer;if(!t||!t.gr||!t.start)return;const last=Math.max(t.ga||0,t.start);if(Date.now()-last<G_IDLE+(last>gOwn?30000:0))return;
  const end=Math.max(t.start,last+G_IDLE);t.acc+=end-t.start;t.start=0;t.gp=1;save();tLoop()}
setInterval(gIdle,5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)gIdle()});

// ---------- Your place in a drill set ----------
// A set left partway opens again on the sentence you stopped on. Its place is saved with every answer, so ×, the phone's back
// button, closing the app and an update all keep it. Each set keeps its own: g12 a grammar point, l3 a lesson's mixed set,
// r3 its extra credit, due the sentences to review. Kept in st.gset, synced one set at a time, the newer place winning:
// {t: when, m: type or build, i: the sentences in order as "point.line", x: the missed ones that come back at the end (places in i),
// k: the next one, f: right the first time, s: seed for the order of choices and tiles, c: choices were showing, h: a check on the wording}.
// A finished set leaves {t, z:1} for 30 days, so an older place on another device can't bring it back.
const GSET=()=>st.gset&&typeof st.gset==='object'?st.gset:(st.gset={});
const gKey=D=>D.mix==='due'?'due':D.mix==='les'?'l'+D.ml:D.mix==='rev'?'r'+D.ml:gPid(D.i);
const gHash=a=>{let h=5381;for(const c of a.map(x=>x.s+'|'+x.a+'|'+x.w).join('\n'))h=((h*33)^c.codePointAt(0))>>>0;return h.toString(36)};
function gSetTrim(o){const old=Date.now()-30*864e5,out={};let n=0;
  const ks=Object.keys(o).filter(k=>o[k]&&typeof o[k]==='object'&&!(o[k].z&&o[k].t<old)).sort((a,b)=>o[b].t-o[a].t).filter(k=>(n+=JSON.stringify(o[k]).length+k.length+4)<4e4);
  ks.sort().forEach(k=>out[k]=o[k]);return out}
function mergeGset(a,b){const o=Object.assign({},a||{});for(const [k,v] of Object.entries(b||{}))if(v&&(!o[k]||(+v.t||0)>(+o[k].t||0)))o[k]=v;return gSetTrim(o)}
function gPlacePut(D,k){const n=D.items.length,it=D.order.slice(0,n).map(j=>D.items[j]),e={t:Date.now(),m:D.mode,i:it.map(x=>x.pi+'.'+x.qi).join(' '),x:D.order.slice(n).map(j=>D.order.indexOf(j)),k,f:D.first,s:D.seed,h:gHash(it)};
  if(D.showCh&&k===D.k)e.c=1;GSET()[gKey(D)]=e;st.gset=gSetTrim(st.gset)}
// The set as it was left, or null when there's nothing to go back to. If a new version changed the set's sentences, it starts fresh.
// Sentences to review that aren't due any more (reviewed on another device, say) are left out.
function gPlace(key){const e=GSET()[key];if(!e||!e.i||e.z)return null;const pts={},at=p=>pts[p]||(pts[p]=GDRILLS[p]?gItems(p):[]);
  let items=e.i.split(' ').map(r=>{const[p,q]=r.split('.').map(Number);return at(p)[q]});if(items.some(x=>!x)||gHash(items)!==e.h)return null;
  const n=+key.slice(1),own=key[0]==='g'?[n]:key[0]==='l'?GDRILLS.map((d,i)=>d.l===n?i:-1).filter(i=>i>=0):[];
  // A lesson's set has every sentence of the lesson. A point's has 4 of its own, or all of them (the first point, and sets left before this).
  if(own.length){const has=items.filter(x=>own.includes(x.pi)).length,all=own.reduce((a,p)=>a+at(p).length,0);if(key[0]==='g'?has<Math.min(G_OWN,all):has!==all)return null}
  if(key==='due'){const sr=GL().sr,t=gDay();items=items.filter((x,j)=>{const s=sr[x.pi+'.'+x.qi];return j<e.k||(s&&s.d<=t)})}
  const order=[...items.keys(),...e.x];return e.k<order.length?{items,order,k:e.k,first:e.f,miss:new Set(e.x),mode:e.m,seed:e.s,showCh:!!e.c}:null}
const gLeft=key=>{const r=gPlace(key);return r?`${r.k+1} of ${r.order.length}`:''};
// Opens a set by its key: where it was left, or from its first screen. fresh starts it over; the old place goes once the first sentence is answered.
function gOpen(key,bk,mode,fresh){const n=+key.slice(1),mix=key==='due'?'due':key[0]==='l'?'les':key[0]==='r'?'rev':'',r=fresh?null:gPlace(key);
  if(r){gD=Object.assign(r,{i:mix?-1:n,P:mix?{l:n||0,t:'',n:''}:GDRILLS[n],pick:null,ch:null,put:[],re:true});if(mix){gD.mix=mix;gD.ml=n}gV={v:'drill'};grDraw();scrollTo(0,0)}
  else if(mix==='due')gStartDue(mode);else if(mix)gStartMix(mix,n,mode);else gStartPoint(n,mode);
  if(gD)gD.back=bk}
// The same seed gives the same order, so the choices and tiles stand where they were.
function gShuf(a,seed){a=a.slice();let s=seed>>>0;const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// A place that came in from another device shows right away on the pages with Start buttons.
function grPulled(){const p=$('p-grammar');if(p&&!p.hidden&&(gV.v==='home'||gV.v==='gk'))grDraw()}

// ---------- Reset ----------
// Settings > Kana and grammar. Clears grammar progress on every device (gramReset in sync.js) and nothing else: logged time, test
// scores, cards and known words stay, and so do the settings for how drills work.
function gRsAsk(){const L=GL(),n=o=>Object.keys(o||{}).length,sets=n(L.g)+n(L.gx)+n(L.gr),left=Object.values(st.gset||{}).filter(e=>e&&e.i&&!e.z).length,ticks=Object.values(GKL().c).reduce((a,c)=>a+n(c),0),rev=n(L.sr);
  const li=[[sets,'finished drill set'],[left,'set left partway'],[rev,'sentence to review'],[ticks,'checkmark on lesson pages','checkmarks on lesson pages']].filter(x=>x[0]).map(([c,a,b])=>`${c.toLocaleString()} ${c===1?a:b||a.replace(/^(set|sentence|finished drill set)/,'$1s')}`);
  if(n(L.c)||L.cf.up||L.cf.forms)li.push('Your Conjugation history, and the lesson or forms you picked');
  if(!li.length){say('gRsSt','There is no grammar progress to reset.');return}say('gRsSt','');
  const sh=lsheet(`<h3>Reset grammar?<button class="x" data-close aria-label="Close">×</button></h3><p style="margin:0 0 6px">This clears${everSigned()?', on all your devices':''}:</p>
    <ul style="margin:0 0 12px;padding-left:20px">${li.map(x=>`<li style="margin:4px 0">${x}</li>`).join('')}</ul>
    <p class="mute small" style="margin:0">Your logged time, cards, known words and test scores stay. This can't be undone.</p>
    <div class="obnav"><button type="button" data-close>Cancel</button><button type="button" class="danger" id="gRsDo">Reset</button></div>`,e=>{if(e.target.id!=='gRsDo')return;gramReset();grCleared();sh.close();say('gRsSt','Grammar reset.');setTimeout(()=>say('gRsSt',''),6000)})}
$('gRsGo').onclick=gRsAsk;
// Grammar was reset, here or on another device: its page shows that. A set or Conjugation that's open stays open.
function grCleared(){if(gFsOn())return;gD=null;gS=null;if(gV.v==='drill'||gV.v==='conj')gV={v:'home'};grDraw()}

// ---------- A right answer: a soft chime and a small pop ----------
// The chime goes by Jingles (Settings > Theme, language and sound), the one switch for every jingle in the app: gWinOn('jing'). The pop has its own
// switch in Settings > Kana and grammar. They're kept on this device, like the dictionary popup.
// The chime is two short soft notes made in the browser (no sound file). The pop is the word "Right" growing in and the
// answer glowing green once. Phones set to reduce motion get no pop.
const gWinOn=k=>{try{return localStorage.getItem(STORE+'-g'+k)!=='0'}catch(e){return true}};
let gAC=null;
// Each jingle had its own switch before. If any of them was off, Jingles starts off, so nothing plays that didn't before.
try{if(localStorage.getItem(STORE+'-gjing')===null&&['snd','fsnd','rfan'].some(k=>localStorage.getItem(STORE+'-g'+k)==='0'))localStorage.setItem(STORE+'-gjing','0')}catch(e){}
function gChime(notes){try{gAC=gAC||new (window.AudioContext||window.webkitAudioContext)();if(gAC.state==='suspended')gAC.resume();const t0=gAC.currentTime;
  (notes||[[659.25,0],[987.77,.11]]).forEach(([f,at])=>{const o=gAC.createOscillator(),g=gAC.createGain();o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime(0,t0+at);g.gain.linearRampToValueAtTime(.12,t0+at+.015);g.gain.exponentialRampToValueAtTime(.001,t0+at+.35);
    o.connect(g).connect(gAC.destination);o.start(t0+at);o.stop(t0+at+.4)})}catch(e){}}
function gWin(){if(gWinOn('jing'))gChime();if(!gWinOn('anim'))return;
  gBody().querySelectorAll('.grres.ok,.grfill,.grch button.ok').forEach(el=>el.classList.add('grwin'))}
// fAnim is the confetti on finishing a volume or a book (Settings > Books, manga and video).
(()=>{[['jSet','jing'],['gAnim','anim'],['fAnim','fanim'],['bSet','bal']].forEach(([id,k])=>{const c=$(id);if(!c)return;c.checked=gWinOn(k);
  c.onchange=()=>{try{localStorage.setItem(STORE+'-g'+k,c.checked?'1':'0')}catch(e){}if(k==='jing'){if(c.checked)gChime(FN_NOTES);else{seHush();bdHush()}}if(k==='bal'&&!c.checked)bdClear()}})})();

// ---------- Full screen ----------
// Start on a drill set or on Conjugation fills the screen: the header, the tabs and the Study switcher hide, from the set's
// first screen (its note and the two ways through) to its Done screen. The timer bar sits at the top once the set is
// under way (gTick). × ends the set, and so does the phone's back button (back.js).
const gFsOn=()=>{const p=$('p-grammar');return !!p&&!p.hidden&&((gV.v==='drill'&&!!gD)||(gV.v==='conj'&&!!gS))};
function gFsSync(){document.body.classList.toggle('grfs',gFsOn())}
// Closes the set (its place is kept, see gPlacePut) or ends Conjugation, the same as its × button.
function gFsEnd(){if(gV.v==='conj'){gS=null;gV={v:'home'}}else if(gD){const bk=gD.back;gD=null;gV=bk||{v:'home'}}else gV={v:'home'};grDraw();scrollTo(0,0)}

// ---------- Pages ----------
// The page each page's own Back (or Done) goes up to. The button (gUpB) and the browser's back (back.js) both read it here, so they
// always land on the same page. Grammar's first page has none.
const gUpOf=v=>v.v==='gk'||v.v==='gkm'?(v.l>100?'quartet':'genki'):['genki','quartet','lessons','forms'].includes(v.v)?'home':'';
const gUpB=t=>`<button type="button" data-gg="${gUpOf(gV)}">${t||'Back'}</button>`;
// How many pages up the first page is: 2 on a lesson, 1 on a list. Under a set, it's from the page the set closes to.
function gUps(){const p=$('p-grammar');if(!p||p.hidden)return 0;let n=0,v=gV.v==='drill'?(gD&&gD.back)||{v:'home'}:gV;while((v={v:gUpOf(v)}).v)n++;return n}
function gUp(){gV={v:gUpOf(gV)||'home'};grDraw();scrollTo(0,0)}

// ---------- Drawing ----------
const gBody=()=>$('grBody');
function grDraw(){gFsSync();const p=$('p-grammar');if(!p||p.hidden)return;const v=gV.v;let h='';
  if(v==='home')h=gHome();else if(v==='conj')h=gConjView();else if(v==='forms')h=gFormsView();else if(v==='lessons')h=gLessonsView();else if(v==='drill')h=gDrillView();else if(v==='genki')h=gkListView();else if(v==='gk')h=gV.l>100?qkLessonView(gV.l):gkLessonView(gV.l);else if(v==='quartet')h=qkListView();else if(v==='gkm')h=gkMockView(gV.l);
  gBody().innerHTML=h;gBody().classList.toggle('grnofuri',!gCf().furi);
  if(v==='drill'&&gD&&gD.k>=0&&gD.k<gD.order.length)gDrFocus();
  if(v==='conj'){const i=$('grIn');if(i&&!gS.done)i.focus({preventScroll:true});else{const b=gBody().querySelector('[data-gc=next]');if(b)b.focus({preventScroll:true})}}}
const gPid=i=>'g'+i;
// Drill points keep their book in l: 1-23 are Genki lessons, 101-112 are Quartet lessons 1-12 (Quartet I is 1-6, Quartet II 7-12).
const gLes=l=>l>100?'Quartet lesson '+(l-100):'Lesson '+l;
function gNextPoint(){const L=GL();return GDRILLS.findIndex((d,i)=>!L.g[gPid(i)])}
function gHome(){const c=gCf(),fs=gForms(),np=gNextPoint(),L=GL(),due=gDueKeys().length,done=GDRILLS.filter((d,i)=>L.g[gPid(i)]).length;
  const P=np>=0?GDRILLS[np]:null;
  const goB=(key,at)=>{const w=gLeft(key);return`<span class="grgo">${w?`<small class="mute">${w}</small>`:''}<button type="button" class="out" ${at}>${w?'Continue':'Start'}</button></span>`},dueL=gLeft('due');
  return gkHero()+qkHero()+`<section class="card grhero"><h2>Conjugation <span class="jp">活用</span></h2>
   <div class="knnext"><div><p class="mute small">Words and forms</p><h3>${c.forms?esc(fs.length+' forms you picked'):'Up to lesson '+c.up}</h3></div><button type="button" class="out" data-gg="conj">Start</button></div>
   <button type="button" class="knmore" data-gg="forms">Change lesson</button></section>
  <section class="card"><h2>Grammar drills <span class="jp">文型</span></h2>
   ${due||dueL?`<div class="knnext"><div><p class="mute small">Review</p><h3>${due?`${due} sentence${due>1?'s':''} to review`:'Sentences to review'}</h3></div>${goB('due','data-gg="due"')}</div>`:''}
   ${P?`<div class="knnext"><div><p class="mute small">Next · ${gLes(P.l)}</p><h3>${gRuby(P.t)}</h3></div>${goB(gPid(np),`data-gp="${np}"`)}</div>`
      :`<p class="small">You've done all ${GDRILLS.length}. Pick any to review.</p>`}
   <p class="mute small">${done} of ${GDRILLS.length} done</p>
   <button type="button" class="knmore" data-gg="lessons">All lessons</button></section>
  <p class="mute small grcredit">Practice here runs the timer for SRS and Grammar. It pauses after a minute with no answer.</p>`}
function gConjView(){const S=gS,w=GW[S.wi],F=GFORM[S.f],ans=S.ans,ty={ru:'ru-verb',u:'u-verb',iku:'u-verb',aru:'u-verb',suru:'irregular verb',kuru:'irregular verb',i:'い-adjective',ii:'い-adjective',na:'な-adjective'}[w.t];
  const res=S.done?`<div class="grres ${S.ok?'ok':'bad'}" aria-live="polite"><b>${S.ok?'Correct':'Not quite'}</b>
    ${S.ok&&S.typed!==ans.kanji&&S.typed!==ans.main?`<span class="mute small">Also written <span class="tslook" lang="ja">${esc(ans.kanji)}</span></span>`:''}
    ${!S.ok?`<span class="grans tslook" lang="ja">${esc(ans.kanji)}${ans.kanji!==ans.main?` <span class="mute">(${esc(ans.main)})</span>`:''}</span>`:''}
    ${S.ok&&S.ranuki?`<span class="mute small">Textbooks write ${esc(ans.kanji)}. Dropping ら is common in speech.</span>`:''}
    <span class="small">${esc(gRule(w,S.f))}</span></div>`:'';
  return`<div class="grtop"><span class="mute small">${S.right} right${S.row>1?` · ${S.row} in a row`:''}</span><button type="button" class="grx" data-gc="stop" aria-label="End practice" title="End practice">×</button></div>
   <section class="card grcard"><span class="grtype">${esc(ty)} · L${w.l}</span>
    <div class="grword tslook" lang="ja">${gRuby(w.f)}</div><p class="mute small grmean">${esc(w.m)}</p>
    <p class="grform">${esc(F.n)}</p>
    <form id="grForm" autocomplete="off"><input id="grIn" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your answer" placeholder="Kana or romaji" ${S.done?'readonly':''} value="${esc(S.typed||'')}">
    <p id="grPrev" class="grprev" lang="ja" aria-hidden="true"></p>
    ${S.done?`<button type="button" class="prim knwide" data-gc="next">Next</button>`:`<button type="submit" class="prim knwide">Check</button>`}</form>
    ${res}</section>
   ${S.n<2&&!S.done?'<p class="mute small kncenter">Romaji turns into kana as you type, and ō or ā work too. Press Enter with nothing typed to see the answer.</p>':''}`}
function gFormsView(){const c=gCf(),on=new Set(gForms());
  const grp=(p,title)=>`<h3 class="grh">${title}</h3><div class="grforms">${GFORMS.filter(f=>f.p===p).map(f=>`<label class="chkrow"><input type="checkbox" data-gf="${f.id}" ${on.has(f.id)?'checked':''}><span>${esc(f.n)}${f.na?' <span class="mute">(な only)</span>':''}</span><em class="mute">${f.l<99?'L'+f.l:'Extra'}</em></label>`).join('')}</div>`;
  const tys=[['ru','ru-verbs'],['u','u-verbs'],['irr','する, くる, 行く, ある'],['i','い-adjectives'],['na','な-adjectives']];
  // Start is here too (at the top and under the list), so a student can begin right after picking a lesson or forms.
  const n=gPool().length,go=w=>`<button type="button" class="prim${w?' knwide':''}" data-gg="conj" ${n?'':'disabled'}>Start</button>`;
  return`<div class="grtop"><b>Forms</b><span class="grtopb">${gUpB('Done')}${go(0)}</span></div>
  <section class="card"><label class="grup">Up to Genki lesson <select id="grUp">${GLESSONS.map(n=>`<option value="${n}" ${!c.forms&&c.up===n?'selected':''}>${n}</option>`).join('')}${c.forms?'<option selected>Your own pick</option>':''}</select></label>
   <p class="mute small">This picks every word and form Genki has taught by that lesson. You can also tick forms one by one.</p>
   <div class="grunall"><button type="button" data-gu="forms" ${on.size?'':'disabled'}>Uncheck all</button></div>
   ${grp('v','Verbs')}${grp('a','Adjectives')}</section>
  <section class="card"><h3 class="grh">Words</h3>${tys.map(([k,n])=>`<label class="chkrow"><input type="checkbox" data-gt="${k}" ${c.types.includes(k)?'checked':''}><span>${esc(n)}</span></label>`).join('')}
   <label class="chkrow"><input type="checkbox" id="grFuri" ${c.furi?'checked':''}><span>Show furigana</span></label>
   <p class="mute small">${n} word and form pairs to practice.</p></section>
  ${go(1)}`}
// All lessons: one fold per book, and inside it one fold per lesson. Every fold starts closed except the book and the lesson
// of the next point to do (the same one Start offers on the Grammar page). A lesson's fold shows ✓ once every point in it is
// done, or how many are done so far.
const GBOOKS=[['Genki I',l=>l<=12],['Genki II',l=>l>=13&&l<=23],['Quartet I',l=>l>100&&l<107],['Quartet II',l=>l>=107]];
function gLessonsView(){const L=GL(),by={},np=gNextPoint(),nl=np>=0?GDRILLS[np].l:-1;GDRILLS.forEach((d,i)=>{(by[d.l]=by[d.l]||[]).push(i)});
  const ls=Object.keys(by).map(Number).sort((a,b)=>a-b),done=i=>!!L.g[gPid(i)];
  const les=l=>{const n=by[l].filter(done).length,N=by[l].length;return`<details class="imgrp"${l===nl?' open':''}><summary><span>${esc(gLes(l))}</span><em class="${n>=N?'':'mute'}">${n>=N?'✓':n?n+'/'+N:''}</em></summary>
   <div class="grles">${by[l].map(i=>{const w=gLeft(gPid(i));return`<button type="button" class="grpt" data-gp="${i}"><span>${gRuby(GDRILLS[i].t)}</span>${w?`<small class="mute grlft">Continue ${w}</small>`:''}<em>${done(i)?'✓':''}</em></button>`}).join('')}</div></details>`};
  return`<div class="grtop"><b>Grammar drills</b>${gUpB()}</div>
  <div class="grfold">${GBOOKS.map(([b,f])=>{const bl=ls.filter(f);if(!bl.length)return'';return`<details class="imlvl"${bl.includes(nl)?' open':''}><summary><b>${b}</b></summary>${bl.map(les).join('')}</details>`}).join('')}</div>`}
// One drill set: the note, then each item, then a short summary. Missed items come back at the end.
// Two ways through a set, picked on its first screen and remembered: type the missing part (Show choices gives the three
// choices to tap instead), or build the whole sentence from tiles, with the two wrong choices as extra tiles.
let gD=null;
// Build the sentence: the sentence's / marks give the tiles. The blank is its own tile, and a piece glued to the blank
// (わたし＿ or ＿は) is its own tile that has to sit right next to it. The last 。 or ？, and quote marks or 。 right by
// the blank, aren't on a tile.
function gParts(s0,a){const ps=[];s0.split('/').forEach(c=>{const b=c.indexOf('＿');if(b<0){ps.push({t:c});return}
    const pre=c.slice(0,b),post=c.slice(b+1);const pun=x=>/^[「」。、？！?!]+$/.test(x),pr=pre&&!pun(pre),po=post&&!pun(post);
    if(pr)ps.push({t:pre,glue:1});ps.push({t:a,ans:1,gb:!!pr,ga:!!po});if(po)ps.push({t:post,glue:-1})});
  const L=ps[ps.length-1],m=!/」$/.test(L.t)&&L.t.match(/[。？！?!]+$/);if(m){L.t=L.t.slice(0,-m[0].length);if(!L.t)ps.pop()}return ps}
// A point's sentences. Each carries its point's note, so a mixed set shows the right note after each answer.
function gItems(i){const P=GDRILLS[i];return P.q.trim().split('\n').map((x,qi)=>{const[s0,a,w,e]=x.split('|');return{s:s0.replace(/\//g,''),a,w:w.split('/').map(y=>y.trim()),e,parts:gParts(s0,a),n:P.n,pi:i,qi}})}
// A point's set is 4 of its own sentences and 4 from earlier points, shuffled, so the set's topic doesn't give the answer
// away: you have to tell which grammar fits. The earlier ones come from the 8 closest points before it that you've done (any of
// those 8 before you've done 2), a sentence each from 4 of them, or more from each when there are fewer. The very first point
// has nothing before it, so it keeps all of its own. Each sentence keeps its own answer, choices and note; the set's score
// counts all of them. Own sentences left out of a set come first in the next one (gRest, until the app closes).
const G_OWN=4,G_EX=4,G_NEAR=8,gRest={},gMix=a=>a.sort(()=>Math.random()-.5);
function gEarlier(i){const L=GL(),bef=GDRILLS.map((d,j)=>j).filter(j=>j<i),done=bef.filter(j=>L.g[gPid(j)]),pts=gMix((done.length>1?done:bef).slice(-G_NEAR)).map(j=>gMix(gItems(j))),out=[];
  while(out.length<G_EX&&pts.some(a=>a.length))pts.forEach(a=>{if(a.length&&out.length<G_EX)out.push(a.pop())});return out}
function gOwnQ(i,n){const all=gMix(gItems(i)),was=gRest[i]||[];all.sort((a,b)=>was.includes(b.qi)-was.includes(a.qi));gRest[i]=all.slice(n).map(x=>x.qi);return all.slice(0,n)}
function gStartPoint(i,mode){const ex=gEarlier(i),own=gOwnQ(i,ex.length?G_OWN:99);gDrGo(i,GDRILLS[i],own.concat(ex),mode);gD.own=own.length;gD.ex=ex.length;grDraw()}
// Mixed sets. les: every sentence from one Genki lesson, shuffled, so the grammar point doesn't give the answer away.
// rev: extra credit from lesson 2 on, 10 sentences from lessons 1 to l, spread across the lessons. Quartet's extra credit
// stays inside Quartet (lessons 1 to l there).
function gStartMix(kind,l,mode){const ix=GDRILLS.map((d,i)=>(kind==='les'?d.l===l:l>100?d.l>100&&d.l<=l:d.l<=l)?i:-1).filter(i=>i>=0);let items,P;
  if(kind==='les'){items=ix.flatMap(gItems);P={l,t:`${gLes(l)} grammar, mixed`,n:`All ${items.length} sentences from this lesson in one set, in any order: ${ix.map(i=>GDRILLS[i].t).join(', ')}.`}}
  else{const by={};ix.forEach(i=>{const L=GDRILLS[i].l;(by[L]=by[L]||[]).push(...gItems(i))});const ls=Object.values(by).map(a=>a.sort(()=>Math.random()-.5));items=[];
    for(let r=0;items.length<10&&ls.some(a=>a.length);r++)ls.sort(()=>Math.random()-.5).forEach(a=>{if(items.length<10&&a.length)items.push(a.pop())});
    P={l,t:`Extra credit: ${l>100?'Quartet ':''}lessons 1 to ${l>100?l-100:l}`,n:`10 sentences mixed from every lesson so far. It's extra, so it doesn't count toward the lesson.`}}
  gDrGo(-1,P,items,mode);gD.mix=kind;gD.ml=l}
// Sentences to review: a sentence missed the first time, in any set, comes back on the Grammar page the next day.
// Right then, it comes back 3 days later, then 7 days later; right that time, it's done. Missed again, it starts over.
// Kept in st.gramL.sr as "point.line": {s: step 0-2, d: day it's due}.
const G_NEXT=[3,7];
function gDueKeys(){const L=GL(),t=gDay();return Object.keys(L.sr).filter(k=>L.sr[k].d<=t).sort((a,b)=>L.sr[a].d-L.sr[b].d)}
function gStartDue(mode){const items=gDueKeys().slice(0,15).map(k=>{const[p,q]=k.split('.').map(Number);return GDRILLS[p]?gItems(p)[q]:null}).filter(Boolean);
  if(!items.length)return;gDrGo(-1,{l:0,t:'Sentences to review',n:`${items.length} sentence${items.length>1?'s':''} you missed before. Each one you get right comes back later, after 3 days and then 7, until it sticks.`},items,mode);gD.mix='due'}
function gSpace(it,ok){const L=GL(),k=it.pi+'.'+it.qi,e=L.sr[k],t=gDay();
  if(gD.mix==='due'&&e&&e.d<=t){if(ok){if(e.s>=2)delete L.sr[k];else{e.s++;e.d=t+G_NEXT[e.s-1]}}else{e.s=0;e.d=t+1}}
  else if(!ok)L.sr[k]={s:0,d:t+1};
  gTrim(L)}
function gDrGo(i,P,items,mode){
  gD={i,P,items,mode:mode||(GL().dm==='build'?'build':'type'),order:items.map((x,j)=>j).sort(()=>Math.random()-.5),k:-1,first:0,seed:Math.floor(Math.random()*2**31),miss:new Set(),pick:null,ch:null,t:Date.now()};gV={v:'drill'};grDraw();scrollTo(0,0)}
// × on a sentence. Once one is answered, closing keeps your place.
const gX=D=>{const t=D.k>0||D.pick!==null?'Close. Your place is saved.':'Close';return`<button type="button" class="grx" data-gd="quit" aria-label="${t}" title="${t}">×</button>`};
function gDrillView(){const D=gD,P=D.P;
  if(D.k<0)return`<div class="grtop"><span class="mute small">${P.l?gLes(P.l):'Review'}</span><button type="button" class="grx" data-gd="quit" aria-label="End the set" title="End the set">×</button></div>
   <section class="card"><h2 class="grpth tslook">${gRuby(P.t)}</h2><p class="tslook">${gRuby(P.n)}</p><div class="grmode">${[['type','Type the missing part'],['build','Build the sentence']].map(([m,t])=>`<button type="button" class="${D.mode===m?'prim':''} knwide" data-gd="go" data-gm="${m}">${t}</button>`).join('')}</div>
   <p class="mute small kncenter">${D.ex?`${D.own} sentences on this point and ${D.ex} from earlier points, mixed`:`${D.items.length} sentences`}</p></section>`;
  if(D.k>=D.order.length){const n=D.items.length;return`<div class="grtop"><span class="mute small">${P.l?gLes(P.l):'Review'}</span><button type="button" class="grx" data-gd="quit" aria-label="End the set" title="End the set">×</button></div>
   <section class="card kncenter"><h2>Done</h2><p>${D.first} of ${n} right the first time.</p>
   <div class="knbtns"><button type="button" class="prim" data-gd="next">${D.mix==='due'?'Done':D.mix?'Back to lesson':(D.back?gkNextIn(D):gNextPoint())>=0?'Next point':D.back?'Back to lesson':'Done'}</button>${D.mix==='due'?'':'<button type="button" data-gd="again">Again</button>'}</div></section>`}
  const it=D.items[D.order[D.k]];if(D.mode==='build')return gBuildView(D,P,it);if(!D.ch)D.ch=gShuf([it.a,...it.w],D.seed+D.k);
  const over=gOver(D),shown=D.pick!==null,sent=gRuby(it.s).replace('＿',shown?`<span class="grfill">${gRuby(it.a)}</span>`:'<span class="grblank">＿＿</span>');
  // Type it: the student types the missing part. Show choices swaps the box for the three choices, as a hint.
  const typed=D.pick==='t',res=typed?`<div class="grres ${D.ok?'ok':'bad'}" aria-live="polite"><b>${D.ok?'Right':'Not quite'}</b>${D.ok?'':`<span class="small">You typed <span lang="ja">${esc(D.typed||'nothing')}</span></span>`}</div>`:'';
  const box=!shown&&!D.showCh?`<form id="grForm" class="grdtype" autocomplete="off"><input id="grIn" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="The missing part" placeholder="Type the missing part">
    <p id="grPrev" class="grprev" lang="ja" aria-hidden="true"></p>${D.tip?`<p class="small grtip" aria-live="polite">${esc(D.tip)}</p>`:''}
    <button type="submit" class="prim knwide">Check</button><button type="button" class="knlink" data-gd="ch">Show choices</button></form>`:'';
  const ch=!typed&&(shown||D.showCh)?`<div class="grch">${D.ch.map((c,j)=>`<button type="button" data-gch="${j}" class="${shown?(c===it.a?'ok':j===D.pick?'bad':''):''}" ${shown?'disabled':''} lang="ja"><small>${j+1}</small><span>${gRuby(c)}</span></button>`).join('')}</div>`:'';
  return`<div class="grtop"><span class="mute small">${Math.min(D.k+1,D.order.length)} of ${D.order.length}</span>${gX(D)}</div>
   <section class="card grcard"><p class="grsent tslook" lang="ja">${sent}</p><p class="mute small">${esc(it.e)}</p>
   ${box}${ch}${res}
   ${shown?`<p class="small grnote tslook">${gRuby(it.n||P.n)}</p><button type="button" class="prim knwide" data-gd="on">Next</button>`:''}</section>
   ${D.k===0&&!shown&&!D.showCh?'<p class="mute small kncenter">Romaji turns into kana as you type. Type は as ha, を as wo and へ as he.</p>':''}${over}`}
// On the sentence a set opened again on, a way to start the whole set over (not for sentences to review: those come from what's due).
const gOver=D=>D.re&&D.mix!=='due'?'<button type="button" class="knlink" data-gd="over">Start this set over</button>':'';
function gBuildView(D,P,it){const done=D.pick!==null;
  if(!D.tl){const ps=it.parts,have=new Set(ps.map(x=>x.t));D.tl=[...ps.map((x,j)=>({t:x.t,p:j})),...it.w.filter(x=>!have.has(x)).map(x=>({t:x,p:-1}))];D.tl=gShuf(D.tl,D.seed+D.k);D.put=[]}
  const tile=(j,k)=>`<button type="button" class="grtile" ${k} lang="ja">${gRuby(D.tl[j].t)}</button>`;
  const head=`<div class="grtop"><span class="mute small">${Math.min(D.k+1,D.order.length)} of ${D.order.length}</span>${gX(D)}</div>`;
  if(done){const full=gRuby(it.s).replace('＿',`<span class="grfill">${gRuby(it.a)}</span>`),built=D.put.map(j=>D.tl[j].t).join('');
    return`${head}<section class="card grcard"><p class="grbe">${esc(it.e)}</p><p class="grsent tslook" lang="ja">${full}</p>
     <div class="grres ${D.ok?'ok':'bad'}" aria-live="polite"><b>${D.ok?'Right':'Not quite'}</b>${D.ok&&D.alt?'<span class="small">Your order works too. This is the one in the drill.</span>':''}${D.ok?'':`<span class="small">You built <span lang="ja">${gRuby(built)}</span></span>`}</div>
     <p class="small grnote tslook">${gRuby(it.n||P.n)}</p><button type="button" class="prim knwide" data-gd="on">Next</button></section>`}
  const need=it.parts.length,left=D.tl.map((x,j)=>j).filter(j=>!D.put.includes(j));
  return`${head}<section class="card grcard"><p class="grbe">${esc(it.e)}</p>
   <div class="grbline" aria-label="Your sentence">${D.put.length?D.put.map(j=>tile(j,`data-gbt="${j}" aria-label="Take back ${esc(gPlain(D.tl[j].t))}"`)).join(''):'<span class="mute small">Tap the tiles in order</span>'}</div>
   <div class="grbpool">${left.map(j=>tile(j,`data-gbp="${j}"`)).join('')}</div>
   <button type="button" class="prim knwide" data-gd="bchk" ${D.put.length<need?'disabled':''}>Check</button></section>
   ${D.k===0?`<p class="mute small kncenter">Two tiles don't belong. Tap a tile in your sentence to take it back.</p>`:''}${gOver(D)}`}
// Right: the drill's own order. Also right: the same tiles in another order, when the last tile stays last, pieces glued
// to the blank stay next to it, and there's no quote in the sentence (Japanese lets you move the other parts around).
function gBuildCheck(){const D=gD;if(!D||D.pick!==null||D.mode!=='build')return;const it=D.items[D.order[D.k]],ps=it.parts,put=D.put.map(j=>D.tl[j]);
  const txt=put.map(x=>x.t).join(''),want=ps.map(x=>x.t).join('');let ok=txt===want,alt=false;
  if(!ok&&put.length===ps.length&&put.every(x=>x.p>=0)&&!/「/.test(it.s)){const at=put.map(x=>x.p),pos=p=>at.indexOf(p);
    const A=ps.findIndex(x=>x.ans),glueOK=(!ps[A].gb||pos(A-1)===pos(A)-1)&&(!ps[A].ga||pos(A+1)===pos(A)+1);
    if(glueOK&&put[put.length-1].t===ps[ps.length-1].t){ok=true;alt=true}}
  D.pick='b';D.alt=alt;gDrDone(ok)}
function gChoose(j){const D=gD;if(!D||D.pick!==null||D.k<0||D.k>=D.order.length)return;const it=D.items[D.order[D.k]];D.pick=j;gDrDone(D.ch[j]===it.a)}
// A right answer the first time counts toward the score; a missed one comes back at the end of the set.
function gDrDone(ok){const D=gD,idx=D.order[D.k];D.ok=ok;if(!D.miss.has(idx))gSpace(D.items[idx],ok);if(ok&&!D.miss.has(idx))D.first++;if(!ok&&!D.miss.has(idx)){D.miss.add(idx);D.order.push(idx)}
  D.re=false;if(D.k+1<D.order.length)gPlacePut(D,D.k+1);else gFinish(D);save();D.tip='';grDraw();if(ok)gWin()}
// The last sentence is answered: the set counts as done, and its place is cleared.
function gFinish(D){const L=GL(),k=gKey(D);if(D.mix!=='due'){const T=D.mix==='les'?L.gx:D.mix==='rev'?L.gr:L.g,id=D.mix?D.ml:gPid(D.i),b=T[id];T[id]={d:key(today()),b:Math.max(b?b.b:0,D.first),n:D.items.length}}
  if(GSET()[k])st.gset[k]={t:Date.now(),z:1}}
function gShowCh(){const D=gD;D.showCh=true;D.tip='';if(D.k>0){gPlacePut(D,D.k);save()}grDraw()}
// What counts as typing the missing part: its kana, or with its kanji. Katakana typed as hiragana is fine.
// じゃないです and くないです also take the ありません way of saying it.
const gHira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
function gDrOK(a){const out=new Set([gPlain(a),gKana(a)].map(gHira));
  [...out].forEach(x=>{if(x.endsWith('じゃないです'))['じゃありません','ではありません','ではないです'].forEach(y=>out.add(x.slice(0,-6)+y));
    if(x.endsWith('くないです'))out.add(x.slice(0,-5)+'くありません')});return out}
function gDrType(){const D=gD;if(!D||D.pick!==null||D.k<0||D.k>=D.order.length)return;const i=$('grIn'),it=D.items[D.order[D.k]];
  const raw=(i?i.value:'').normalize('NFC').replace(/[\s。．.、,「」？?！!]/g,'');
  if(!raw){gShowCh();return}
  const ok=gDrOK(it.a),tries=gMacrons(raw).map(x=>gHira(gToKana(x,true))),v=tries.find(x=>ok.has(x))||tries[0]||'';
  // Typed the sound of は, を or へ (わ, お, え): say how to type it and let them try again.
  if(!ok.has(v)){const snd=gKana(it.a).replace(/は/g,'わ').replace(/を/g,'お').replace(/へ/g,'え');
    if(v===snd&&snd!==gKana(it.a)){D.tip=`That's the sound. Type ${/を/.test(it.a)?'を as wo':/へ/.test(it.a)?'へ as he':'は as ha'}.`;grDraw();return}}
  D.pick='t';D.typed=v;gDrDone(ok.has(v))}
function gDrFocus(){const i=$('grIn');if(i)i.focus({preventScroll:true});else{const b=gBody().querySelector('[data-gd=on]');if(b)b.focus({preventScroll:true})}}
function gOn(){const D=gD;D.k++;D.pick=null;D.ch=null;D.showCh=false;D.typed='';D.tip='';D.tl=null;D.put=[];D.alt=false;grDraw();scrollTo(0,0)}

function gNewItem(){const S=gS,it=gNext();if(!it){gV={v:'forms'};banner('Pick at least one form and one kind of word.');grDraw();return}
  S.wi=it[0];S.f=it[1];S.lastW=it[0];S.ans=gAnswers(GW[S.wi],S.f);S.done=false;S.typed='';S.ok=false;S.ranuki=false;S.t=Date.now();grDraw()}
// Long-vowel marks in romaji (ō, ā, and ô and the like): ō can be おう or おお, ē can be えい or ええ, so each way is tried.
const GMAC={'ā':['aa'],'â':['aa'],'ī':['ii'],'î':['ii'],'ū':['uu'],'û':['uu'],'ē':['ei','ee'],'ê':['ei','ee'],'ō':['ou','oo'],'ô':['ou','oo']};
function gMacrons(s){let out=[''];for(const ch of s.toLowerCase()){const alt=GMAC[ch]||[ch];out=out.flatMap(a=>alt.map(b=>a+b)).slice(0,32)}return out}
function gCheck(){const S=gS;if(!S||S.done)return;const i=$('grIn'),raw=(i?i.value:'').normalize('NFC').replace(/[\s。．.、,]/g,'');
  const tries=gMacrons(raw).map(x=>gToKana(x,true));let v=tries.find(x=>S.ans.all.has(x))||tries[0]||'';
  const ok=!!v&&S.ans.all.has(v);const w=GW[S.wi];S.typed=v;S.ok=ok;S.done=true;
  S.ranuki=ok&&S.f==='pot'&&w.t==='ru'&&v.endsWith('れる')&&!v.endsWith('られる');
  S.n++;if(ok){S.right++;S.row++;const L=GL();if(S.row>(L.best||0))L.best=S.row}else{S.row=0;S.back.push({wi:S.wi,f:S.f,at:S.n+3+Math.floor(Math.random()*3)})}
  gRecord(w,S.f,ok);grDraw();if(ok)gWin()}

// ---------- Events ----------
(()=>{const p=$('p-grammar');if(!p)return;
  const go=v=>{gV=v;grDraw();scrollTo(0,0)};
  p.addEventListener('click',e=>{const t=e.target;
    const g=t.closest('[data-gg]');if(g){const v=g.dataset.gg;if(v==='due'){gOpen('due');return}if(v==='conj'){gS={n:0,right:0,row:0,back:[],lastW:-1};gV={v:'conj'};gNewItem();scrollTo(0,0);return}go({v});return}
    // Uncheck all: clears every form box, so a student can tick just the ones to practice. Words stay as they are.
    if(t.closest('[data-gu]')){GL().cf=Object.assign(gCf(),{forms:[]});save();grDraw();return}
    const gc=t.closest('[data-gc]');if(gc){const a=gc.dataset.gc;if(a==='stop'){gS=null;go({v:'home'})}else if(a==='next')gNewItem();return}
    const gp=t.closest('[data-gp]');if(gp){gOpen(gPid(+gp.dataset.gp));return}
    const bp=t.closest('[data-gbp]');if(bp&&gD&&gD.pick===null){gD.put.push(+bp.dataset.gbp);grDraw();return}
    const bt=t.closest('[data-gbt]');if(bt&&gD&&gD.pick===null){gD.put=gD.put.filter(j=>j!==+bt.dataset.gbt);grDraw();return}
    const ch=t.closest('[data-gch]');if(ch){gChoose(+ch.dataset.gch);return}
    const gd=t.closest('[data-gd]');if(gd){const a=gd.dataset.gd;
      if(a==='go'){const m=gd.dataset.gm;if(m){gD.mode=m;GL().dm=m;save()}gD.k=0;gD.t=Date.now();grDraw()}else if(a==='bchk')gBuildCheck();else if(a==='on')gOn();else if(a==='ch')gShowCh();else if(a==='quit'){const bk=gD.back;gD=null;go(bk||{v:'home'})}
      else if(a==='again'||a==='over')gOpen(gKey(gD),gD.back,gD.mode,true);else if(a==='next'){const bk=gD.back,md=gD.mode,np=gD.mix?-1:bk?gkNextIn(gD):gNextPoint();if(np>=0)gOpen(gPid(np),bk,md);else{gD=null;go(bk||{v:'home'})}}}});
  // Activity in a drill or in Conjugation keeps the timer going (see gTick).
  const gAct=()=>{if((gV.v==='drill'&&gD&&gD.k>=0&&gD.k<gD.order.length)||(gV.v==='conj'&&gS))gTick()};
  p.addEventListener('click',()=>setTimeout(gAct,0));p.addEventListener('input',gAct);
  document.addEventListener('keydown',()=>{if(!p.hidden)setTimeout(gAct,0)});
  p.addEventListener('submit',e=>{if(e.target.id==='grForm'){e.preventDefault();if(gV.v==='drill')gDrType();else gCheck()}});
  // Phone keyboards build each word before they hand it over, so changing the box while they type can garble it.
  // Once a keyboard does that, the box keeps your letters and the kana show just under it. Check reads them as kana.
  let ime=false;const prev=i=>{const o=$('grPrev');if(o)o.textContent=ime&&/[a-zA-Z\uFF21-\uFF3A\uFF41-\uFF5A]/.test(i.value)?gToKana(i.value,true):''};
  p.addEventListener('compositionstart',e=>{if(e.target.id==='grIn')ime=true});
  p.addEventListener('compositionend',e=>{if(e.target.id==='grIn')prev(e.target)});
  p.addEventListener('input',e=>{const i=e.target;if(i.id!=='grIn')return;
    if(!ime&&!e.isComposing&&/[a-zA-Z'\uFF01-\uFF5E]/.test(i.value)){const v=gToKana(i.value,false);if(v!==i.value){i.value=v;i.setSelectionRange(v.length,v.length)}}
    prev(i)});
  p.addEventListener('change',e=>{const t=e.target,L=GL(),c=gCf();
    if(t.id==='grUp'){if(/^\d+$/.test(t.value)){L.cf=Object.assign(c,{up:+t.value,forms:null});save();grDraw()}return}
    if(t.dataset.gf){const s=new Set(gForms());t.checked?s.add(t.dataset.gf):s.delete(t.dataset.gf);L.cf=Object.assign(c,{forms:GFORMS.map(f=>f.id).filter(f=>s.has(f))});save();grDraw();return}
    if(t.dataset.gt){const s=new Set(c.types);t.checked?s.add(t.dataset.gt):s.delete(t.dataset.gt);L.cf=Object.assign(c,{types:[...s]});save();grDraw();return}
    if(t.id==='grFuri'){L.cf=Object.assign(c,{furi:t.checked});save();grDraw()}});
  document.addEventListener('keydown',e=>{if(p.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;
    if(gV.v==='conj'&&gS&&gS.done&&k==='Enter'){e.preventDefault();gNewItem();return}
    if(gV.v==='drill'&&gD&&gD.k>=0&&gD.k<gD.order.length){if(gD.pick===null&&gD.showCh&&/^[1-4]$/.test(k)&&gD.ch&&+k<=gD.ch.length){e.preventDefault();gChoose(+k-1)}
      else if(gD.pick!==null&&(k==='Enter'||k===' ')&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();gOn()}}})})();
