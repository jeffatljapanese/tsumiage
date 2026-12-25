import fs from 'node:fs';import {execSync} from 'node:child_process';const C='/home/claude/corp/';
let r=12345;const rnd=()=>(r=(r*1103515245+12345)&0x7fffffff)/0x7fffffff,mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const sent=t=>[...t.matchAll(/[^。！？!?\n]+[。！？!?」』）)]*/g)].map(m=>m[0].replace(/^[　\s]+/,''));
const W=(n,a)=>{fs.writeFileSync('g_'+n+'.json',JSON.stringify([...new Set(a)].map(s=>({c:n,s}))));console.log(n,a.length)};
{const D=C+'real-persona-chat/real_persona_chat/dialogues/',S=[];for(const f of mix(fs.readdirSync(D)).slice(0,1500))for(const u of JSON.parse(fs.readFileSync(D+f)).utterances)S.push(...sent(u.text||''));W('chat',mix(S.filter(s=>s.length>4&&s.length<80)).slice(0,20000))}
{const L=mix(fs.readFileSync('/tmp/aoz.txt','utf8').split('\n').filter(f=>/\.txt$/.test(f)&&/^cards/.test(f))).slice(0,1600);fs.writeFileSync('/tmp/aozpick',L.join('\n'));
 if(!fs.existsSync(C+'aozorabunko_text/'+L[0]))execSync('git checkout HEAD --pathspec-from-file=/tmp/aozpick',{cwd:C+'aozorabunko_text',stdio:'inherit'});
 const A=[],B=[],T=[];let k=0;for(const f of L){let t=new TextDecoder('shift_jis').decode(fs.readFileSync(C+'aozorabunko_text/'+f)).replace(/\r/g,'');{const o=(t.match(/[ゐゑ會來國學氣體變聲]|だつた|あつた|言ふ|思ふ|云ふ|やうな|でせう/g)||[]).length;if(o>3||t.length<1500)continue}k++;t=t.replace(/^[\s\S]*?-{20,}[\s\S]*?-{20,}\n/,'').split(/\n底本[：:]/)[0].replace(/｜/g,'').replace(/《[^》]*》/g,'').replace(/［＃[^］]*］/g,'').replace(/※/g,'');
  const S=sent(t).filter(s=>s.length>4&&s.length<90&&!/[ゝゞヽ／＼]/.test(s));const ten=k%10===0;for(const s of mix(S).slice(0,120))(ten?T:/「/.test(s)?A:B).push(s)}
 console.log('works',k);W('talk',mix(A).slice(0,14000));W('novel',mix(B).slice(0,14000));W('ntest',mix(T).slice(0,3000))}
