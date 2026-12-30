// ---------- small movements ----------
// Folds slide open and closed, sheets slide up and back down, and a tab fades in, each in about a fifth of a second. They only show a change that has already
// happened: a fold is open, a sheet is gone and a tab is there right away, so back, focus and fast taps work the same with or without them.
// The Animations switch in Settings and the device's reduce motion setting turn them off. Reviews and drills have none.
const MVT=200;
let mvSl=0,mvShut=null;
function mvOn(){try{return gWinOn('anim')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!sv&&!sh&&!gFsOn()&&$('knDrill').hidden}catch(e){return false}}
// Folds: the sliding itself is in head.html, and works only while html has the class slide. A tap on a fold's name puts it on for that moment, so folds
// the app opens itself (and what it scrolls to then) are as before. Browsers that can't slide to a fold's own height open it at once.
const mvSliding=()=>performance.now()<mvSl;
document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('summary');if(!s||s.closest('.ytmenu,.ytkeys')||!mvOn()||!CSS.supports('interpolate-size','allow-keywords'))return;
  const D=document.documentElement;mvSl=performance.now()+MVT+30;D.classList.add('slide');setTimeout(()=>{if(!mvSliding())D.classList.remove('slide')},MVT+50)},true);
// f puts the scroll where it belongs after folds change: once now, and on every frame while they slide. A finger or the wheel stops it.
function mvRide(f){f();if(!mvSliding())return;let on=true;const off=()=>{on=false},ev=['touchmove','wheel'];ev.forEach(k=>addEventListener(k,off,{passive:true,capture:true}));
  const go=()=>{const more=mvSliding();if(on)f();if(on&&more)requestAnimationFrame(go);else ev.forEach(k=>removeEventListener(k,off,true))};requestAnimationFrame(go)}
// Sheets. On a wide screen a sheet sits in the middle, so it comes up a little and fades in. Full-screen results, badges and the recap have their own.
const mvOwn=b=>!b||b.matches('.fnres,.bdpop,.wrinv'),mvFrom=()=>innerWidth<700?'translateY(100%)':'translateY(28px)';
function mvUp(s){
  // One sheet taking another's place in the same moment changes at once: nothing goes down and comes back up.
  if(mvShut&&(!mvShut.on||performance.now()-mvShut.t<40)){mvShut.end();return}
  const b=s.firstElementChild;if(mvOwn(b)||!mvOn()||!s.animate)return;
  s._up=performance.now()+MVT;s.animate([{opacity:0},{opacity:1}],{duration:MVT*.6});b.animate([{transform:mvFrom()},{transform:'none'}],{duration:MVT,easing:'cubic-bezier(.2,.8,.3,1)'})}
// The sheet itself is taken away at once. What slides down is a picture of it: a copy that can't be tapped, focused or found by its ids.
function mvDown(s){const b=s.firstElementChild,to=s.parentNode;if(!to||s.hidden||mvOwn(b)||!mvOn()||!s.animate||b.querySelector('iframe,video,audio'))return null;
  const g=document.createElement('div'),c=b.cloneNode(true),A=[b,...b.querySelectorAll('*')],B=[c,...c.querySelectorAll('*')],top=[];
  g.className='lsout';g.inert=true;g.setAttribute('aria-hidden','true');g.style.background=getComputedStyle(s).backgroundColor;
  A.forEach((a,i)=>{const n=B[i];if(a.scrollTop||a.scrollLeft)top.push([n,a.scrollTop,a.scrollLeft]);if(a.id){n.classList.add('i-'+a.id);n.removeAttribute('id')}n.removeAttribute('name');n.removeAttribute('autofocus');
    if(a.matches('input,textarea,select')){if(a.type!=='file')n.value=a.value;n.checked=a.checked}else if(a.tagName==='CANVAS')try{n.getContext('2d').drawImage(a,0,0)}catch(e){}else if(a.tagName==='IMG')n.loading='eager'});
  g.append(c);let on=true;const me={t:performance.now(),end:()=>{on=false;g.remove();if(mvShut===me)mvShut=null}};
  // It goes in just before the next frame, after everything that closing the sheet sets off.
  return()=>{mvShut=me;requestAnimationFrame(()=>{if(!on||sv||!to.isConnected)return me.end();me.on=true;to.append(g);top.forEach(([n,y,x])=>{n.scrollTop=y;n.scrollLeft=x});
    const o={duration:MVT*.9,easing:'cubic-bezier(.4,0,.9,.6)',fill:'forwards'};g.animate([{opacity:1},{opacity:0}],{...o,easing:'ease-in'});c.animate([{transform:'none'},{transform:mvFrom()}],o);setTimeout(me.end,MVT*.9)})}}
// Tabs: the new one fades in.
function mvTab(p){if(p&&p.animate&&mvOn())p.animate([{opacity:0},{opacity:1}],{duration:MVT*.9,easing:'ease-out'})}
