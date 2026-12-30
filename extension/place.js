// Made by extension/build.py from src/words.js and src/lookup.js. Do not edit by hand.
const tsPlace=(()=>{
function dBeside(el,A,y,W,H){const m=10,ph=W<640;if(ph)el.classList.add('tight');const w=Math.min(ph?340:400,W-2*m);
  Object.assign(el.style,{width:w+'px',maxHeight:'none',left:'',right:'',top:'',bottom:''});const h=Math.min(el.getBoundingClientRect().height,ph?H*.5:H*.7),cap=ph?'50vh':'70vh';
  const sub=A.x!=null,cx=Math.round(Math.min(Math.max(m,(sub?A.x:A.left+A.width/2)-w/2),W-w-m)),R={r:W-A.right-2*m,l:A.left-2*m,b:H-A.bottom-2*m,a:A.top-2*m};
  const spots=[];if(sub)spots.push(['a',Math.min(h,R.a)],['b',Math.min(h,R.b)]);if(R.r>=w)spots.push(['r',h]);if(R.l>=w)spots.push(['l',h]);if(!sub)spots.push(['b',Math.min(h,R.b)],['a',Math.min(h,R.a)]);
  let [at,show]=spots.reduce((x,s)=>s[1]>x[1]+1?s:x);
  if(show<Math.min(h,120)){el.style.left=cx+'px';el.style.maxHeight=Math.round(H/2-2*m)+'px';if(y>H/2)el.style.top=m+'px';else el.style.bottom=m+'px';return}
  if(at==='r'||at==='l'){const t=Math.round(Math.min(Math.max(m,A.top),H-h-m));el.style.left=Math.round(at==='r'?A.right+m:A.left-m-w)+'px';el.style.top=t+'px';el.style.maxHeight=`min(${cap},${H-t-m}px)`}
  else{el.style.left=cx+'px';el.style.maxHeight=`min(${cap},${Math.round(R[at])}px)`;if(at==='b')el.style.top=Math.round(A.bottom+m)+'px';else el.style.bottom=Math.round(H-A.top+m)+'px'}}
function dSee(){const V=window.visualViewport;return V&&V.scale>1.01?{s:V.scale,x:V.offsetLeft,y:V.offsetTop,W:V.width*V.scale,H:V.height*V.scale}:null}
const dSeeAt=(Z,b)=>({left:(b.left-Z.x)*Z.s,right:(b.right-Z.x)*Z.s,top:(b.top-Z.y)*Z.s,bottom:(b.bottom-Z.y)*Z.s,width:b.width*Z.s,x:b.x==null?null:(b.x-Z.x)*Z.s});
function dPlace(el,ctx){if(!ctx||ctx.x==null)return;const V=el.ownerDocument.defaultView||window,Z=V===window?dSee():null,S=el.style,W=Z?Z.W:V.innerWidth,H=Z?Z.H:V.innerHeight,x=Z?(ctx.x-Z.x)*Z.s:ctx.x,y=Z?(ctx.y-Z.y)*Z.s:ctx.y;
  if(el._see)Object.assign(S,{transform:'',transformOrigin:'',left:'',right:'',top:'',bottom:'',width:''});el._up=false;
  if(ctx.avoid)dBeside(el,Z?dSeeAt(Z,ctx.avoid):ctx.avoid,y,W,H);else if(W<640){el.classList.add('sheet');if(Z)Object.assign(S,{left:'0px',right:'auto',bottom:'0px',width:W+'px'})}else{const w=Math.min(420,W-16);S.maxHeight='';S.width=w+'px';const r=el.getBoundingClientRect();
    let L=x+12,Tp=y+16;if(L+w>W-8)L=Math.max(8,x-w-12);if(Tp+r.height>H-8){el._up=true;Tp=Math.max(8,y-r.height-16)}S.left=L+'px';S.top=Tp+'px'}
  el._see=Z?Z.s:0;if(!Z)return;const up=!parseFloat(S.top)&&S.bottom;let t=up?H-parseFloat(S.bottom):parseFloat(S.top);
  if(ctx.avoid){const h=el.getBoundingClientRect().height,k=up?h:0;t=Math.max(8,Math.min(t-k,H-h-8))+k}
  Object.assign(S,{left:Z.x+parseFloat(S.left)/Z.s+'px',top:Z.y+t/Z.s+'px',bottom:'auto',right:'auto',transformOrigin:'0 0',transform:`scale(${1/Z.s})`+(up?' translateY(-100%)':'')})}
function dRoom(el,ctx){if(!ctx||ctx.x==null)return;const H=innerHeight;if(ctx.avoid||dSee()||el._see)return dPlace(el,ctx);if(el.classList.contains('sheet'))return;
  if(el._up){el.style.top='auto';el.style.bottom=Math.round(H-ctx.y+16)+'px';el.style.maxHeight=`min(70vh,520px,${Math.max(120,Math.round(ctx.y-24))}px)`}
  else el.style.maxHeight=`min(70vh,520px,${Math.max(120,Math.round(H-8-(parseFloat(el.style.top)||0)))}px)`}
return{dPlace,dRoom}})();
