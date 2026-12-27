const CC=()=>{const s=getComputedStyle(document.documentElement),g=(k,d)=>s.getPropertyValue(k).trim()||d;return{grid:g('--chgrid','#404040'),lab:g('--chlab','#a3a3a3'),avg:g('--chavg','#fff'),val:g('--chval','#f5f5f5'),imm:g('--chimm','#7c9cff'),read:g('--chread','#c3cfff'),srs:g('--chsrs','#fbbf24'),h:['--h0','--h1','--h2','--h3','--h4'].map((k,i)=>g(k,['#1f1f1f','#2e3a75','#4d5fb3','#7c9cff','#c3cfff'][i])),now:g('--hnow','#f5f5f5'),light:['day','paper','cday'].includes(document.documentElement.dataset.theme)}};
// Words by month needs two updates of your known words to compare, so it's in the list only then.
function chWords(){const o=$('chSel').querySelector('[value=words]'),on=(st.wH||[]).length>1;if(on&&!o)$('chSel').querySelector('[value=year]').insertAdjacentHTML('beforebegin','<option value="words">Words by month</option>');
  else if(!on&&o){o.remove();if(chart==='words')$('chSel').value=chart='recent'}}
function draw(){chWords();const cc=CC(),sv=$('svg'),W=sv.clientWidth,H=sv.clientHeight;if(!W)return;if(chart==='words')return drawExtra(sv,W,H);const narrow=W<520,L=narrow?30:40,R=8,T=10,B=26,iw=W-L-R,ih=H-T-B;let g='',k=[],cap='';
  const axis=(max,fmt)=>{let o='';const st=niceStep(max);for(let v=0;v<=max+1e-9;v+=st){const y=T+ih-v/max*ih;o+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="${cc.grid}"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="11" fill="${cc.lab}">${fmt(v)}</text>`}return o};
  const lab=(x,t)=>`<text x="${x}" y="${H-8}" text-anchor="middle" font-size="11" fill="${cc.lab}">${t}</text>`;
  if(chart==='year'){const all=series(),ys=new Date(all[0].d),ye=today(),total=Math.round((ye-ys)/864e5)+1;
    const roll=f=>all.map((_,i)=>{const a=all.slice(Math.max(0,i-29),i+1);return a.reduce((p,z)=>p+f(z),0)/a.length/60});
    const i30=roll(z=>z.lis+z.read),a30=roll(z=>z.lis+z.read+z.srs),s30=roll(z=>z.srs);const max=Math.max(.5,...a30)*1.1;
    g+=axis(max,v=>v<1?Math.round(v*60)+'m':v.toFixed(1)+'h');
    const line=(arr,col,wd)=>`<polyline fill="none" stroke="${col}" stroke-width="${wd}" points="${arr.map((v,i)=>(L+i/Math.max(1,total-1)*iw).toFixed(1)+','+(T+ih-v/max*ih).toFixed(1)).join(' ')}"/>`;
    g+=line(i30,cc.imm,1.5)+line(a30,cc.avg,2.5)+line(s30,cc.srs,2);
    // Month names: every month at first, every third or more once there are many. The first is where the log starts.
    const nm=(ye.getFullYear()-ys.getFullYear())*12+ye.getMonth()-ys.getMonth()+1,stp=nm<=(narrow?5:12)?1:Math.max(3,Math.ceil(nm/(narrow?4:8)/3)*3);
    for(let m=0;m<nm;m+=stp){const d=m?new Date(ys.getFullYear(),ys.getMonth()+m,1):ys,x=L+(d-ys)/864e5/Math.max(1,total-1)*iw;if(m===0&&nm>1&&stp===1&&(new Date(ys.getFullYear(),ys.getMonth()+1,1)-ys)/864e5/total*iw<44)continue;
      if(x<=W-R-14)g+=lab(Math.max(x,L+12),d.toLocaleDateString('en-US',nm>12?{month:'short',year:'2-digit'}:{month:'short'}))}
    k=[[cc.imm,'Immersion, 30-day average'],[cc.avg,'Daily total, 30-day average'],[cc.srs,'SRS and Grammar, 30-day average']];
    cap=`All time: ${ys.toLocaleDateString()} to ${ye.toLocaleDateString()}.`}
  else if(chart==='recent'){const s=series().slice(-90),n=s.length,bw=iw/Math.max(n,1);const tot=s.map(x=>(x.lis+x.read+x.srs)/60);
    const a7=tot.map((v,i)=>{const a=tot.slice(Math.max(0,i-6),i+1);return a.reduce((p,q)=>p+q,0)/a.length});
    const max=Math.max(.5,...tot)*1.1;g+=axis(max,v=>v<1?Math.round(v*60)+'m':v.toFixed(1)+'h');
    s.forEach((x,i)=>{const h=tot[i]/max*ih;g+=`<rect x="${L+i*bw+bw*.15}" y="${T+ih-h}" width="${Math.max(1,bw*.7)}" height="${h}" fill="${cc.srs}" opacity=".55"/><rect x="${L+i*bw+bw*.15}" y="${T+ih-(x.lis+x.read)/60/max*ih}" width="${Math.max(1,bw*.7)}" height="${(x.lis+x.read)/60/max*ih}" fill="${cc.imm}" opacity=".7"/>`;
      if(x.d.getDate()===1||i===0)g+=lab(L+i*bw+bw/2,x.d.toLocaleDateString('en-US',{month:'short',day:'numeric'}))});
    g+=`<polyline fill="none" stroke="${cc.avg}" stroke-width="2.5" points="${a7.map((v,i)=>(L+i*bw+bw/2).toFixed(1)+','+(T+ih-v/max*ih).toFixed(1)).join(' ')}"/>`;
    k=[[cc.imm,'Immersion'],[cc.srs,'SRS and Grammar'],[cc.avg,'7-day average, total']];cap=n<90?`Showing ${n} day${n===1?'':'s'} since you started.`:''}
  else{const ms=months(),n=ms.length,bw=iw/n;const max=Math.max(1,...ms.map(m=>m.lis+m.read+m.srs))*1.08;
    g+=axis(max,v=>Math.round(v)+'h');const every=Math.ceil(n/(narrow?6:12));
    ms.forEach((m,i)=>{const x=L+i*bw+bw*.15,w=Math.max(1,Math.min(60,bw*.7));const nm=m.d.toLocaleDateString('en-US',{month:'short'})+(m.d.getMonth()===0||i===0?" '"+String(m.d.getFullYear()).slice(2):'');
      let y=T+ih;[[m.lis,cc.imm],[m.read,cc.read],[m.srs,cc.srs]].forEach(([v,c])=>{const h=v/max*ih;y-=h;g+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`});
      if(i%every===0)g+=lab(x+w/2,nm)});
    const last=ms[n-1];
    const t=last.lis+last.read+last.srs,pc=v=>Math.round(v/t*100);k=[[cc.imm,'Listening'],[cc.read,'Reading'],[cc.srs,'SRS and Grammar']];
      cap=`This month so far: ${t.toFixed(1)}h.${t?` ${pc(last.lis)}% listening, ${pc(last.read)}% reading, ${pc(last.srs)}% SRS and Grammar.`:''}`}
  sv.innerHTML=g;$('key').innerHTML=k.map(x=>`<span><i style="background:${x[0]}"></i>${x[1]}</span>`).join('');$('cap').textContent=cap}
