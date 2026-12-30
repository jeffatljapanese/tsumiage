// The popup's stand-ins for the parts of the app that it doesn't carry (see core.py). Everything after this is the app's own code.
const STORE='tsumiage-v1',$=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The app's settings that the popup goes by, as they were when Tsumiage was last open (pop.js fills them in).
let st={};
const xMet=new Map();
// No book, manga or video of the app's own is open here.
const mg=null,rd=null,yt=null,sc=null,sv=null,syncing=false,wipeP=Promise.resolve();
let mLook=null,xOut=null,xSource='';
const dSrc=()=>xSource,save=()=>{},shPanel=()=>{},snAdd=async()=>{},wvFill=()=>{},clHush=()=>{},trLink=()=>'',trOutH=()=>'',trTap=()=>{},trStop=()=>'',mFxOpen=()=>{},mOvPut=()=>{},mMb=()=>null,srsEdit=()=>{},sDeckName=()=>'your cards',dkPut=()=>{},dkNew=()=>{},dkRow=()=>'',dSeeSheet=()=>{},dShield=()=>{},dVidOn=()=>{},bgTap=()=>false,fsTop=()=>document.body,mnDraw=()=>{},mnKnownChanged=()=>{MN.kw=null},srsStats=()=>null,snMeet=()=>null;
const mnLoad=()=>Promise.resolve();
// The copy of the cards, kept by cards.js. SR.ready is set in pop.js.
const SR={cards:new Map(),revs:new Map(),ready:null};
const sPutCards=a=>{sGen++;return a.length?XC.put('cards',a).then(()=>tabTell('c',a)):Promise.resolve()},sPutRevs=a=>a.length?XC.put('revs',a).then(()=>tabTell('r',a)):Promise.resolve();
// Other pages with the popup in them, and this one's own colors, hear about a change.
let tabCh=null;try{tabCh=new BroadcastChannel('tsumiage-cards')}catch(e){}
const tabTell=(k,a)=>{if(tabCh)try{tabCh.postMessage({k,a})}catch(e){}},srsChanged=()=>{sGen++;MN.kw=null;WC.idx=null;xChanged()};
// A note with nowhere better to go (the dictionary or the kanji list couldn't load).
const banner=t=>xNote(t);
// The app's only other use of its card store here is taking a review back (wcTakeBack).
const sIdb=(s,mode,fn)=>fn({delete:id=>XC.takeBack(id)});
