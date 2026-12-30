// The line of text on a Tadoku page: words can be tapped, and have their colors. Run: node extension/tests/test-tadoku.js (set NODE_PATH).
const {world,ok,nap,until}=require('./world.js');
(async()=>{const W=world(),P=W.page('https://tadoku.org/japanese/book/123/','<body><h1>ももたろう</h1></body>',['place.js','pop-host.js']);
  P.w.eval(require('./world.js').R('tadoku.js').replace('  function look(span) {','  window.__show=show;\n  function look(span) {'));
  const A=await W.app({before:A=>A.e(`(async()=>{await srsAdd({w:'川',r:'かわ',m:'river',seq:1390020});})()`)});
  P.w.__show('おばあさんは川で大きいももを見つけました。');await until(()=>P.root.querySelector('.c[data-k=nc]'),9000);
  const c=k=>[...P.root.querySelectorAll(`.c[data-k=${k}]`)].map(x=>x.textContent).join('');console.log('  ',c('new'),c('nc'));ok(c('new')==='川'&&/大きい/.test(c('nc')),'colors on the line');
  [...P.root.querySelectorAll('.c')].find(x=>x.textContent==='見').dispatchEvent(new P.w.MouseEvent('click',{bubbles:true,composed:true}));await until(()=>P.frame.$('.dlw'));
  ok(P.frame.text('.dlw')==='見つける'&&[...P.root.querySelectorAll('.hl')].map(x=>x.textContent).join('')==='見つけました','a tap opens the reader popup, the word is marked');
  await P.frame.press('[data-do=add]');await until(()=>A.e(`!!srsFind('見つける')`));ok(A.e(`srsFind('見つける').src`)==='ももたろう','+ Add: in the app, with the book as its source');
  P.w.dispatchEvent(new P.w.KeyboardEvent('keydown',{key:'Escape'}));await nap(50);ok(P.el.classList.contains('off')&&!P.root.querySelector('.box').hidden,'Escape closes the popup first');
  ok(!W.errors.length,'no errors');process.exit()})().catch(e=>{console.log('FAIL',e);process.exit(1)});
