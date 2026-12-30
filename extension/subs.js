// Made by extension/build.py from src/immersion.js. Do not edit by hand.
const tsSubs=(()=>{
const subTime=s=>{const m=String(s).trim().match(/^(?:(\d+):)?(\d+):(\d+)(?:[.,](\d+))?/);return m?(+m[1]||0)*3600+(+m[2])*60+(+m[3])+(m[4]?+('0.'+m[4]):0):NaN};
function subParse(txt){txt=String(txt).replace(/^﻿/,'').replace(/\r/g,'');const out=[];
  if(/^Dialogue:/m.test(txt)){for(const l of txt.split('\n')){if(!/^Dialogue:/.test(l))continue;const f=l.slice(9).split(',');if(f.length<10)continue;
      const t=f.slice(9).join(',').replace(/\{[^}]*\}/g,'').replace(/\\N/gi,'\n').replace(/\\h/g,' ').trim();const s=subTime(f[1]),e=subTime(f[2]);if(t&&s<e)out.push({s,e,t})}}
  else for(const b of txt.split(/\n\s*\n/)){const L=b.split('\n'),i=L.findIndex(l=>l.includes('-->'));if(i<0)continue;const [a,z]=L[i].split('-->'),s=subTime(a),e=subTime(z);
      const t=L.slice(i+1).join('\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').trim();if(t&&s<e)out.push({s,e,t})}
  return out.sort((p,q)=>p.s-q.s)}
return subParse})();
