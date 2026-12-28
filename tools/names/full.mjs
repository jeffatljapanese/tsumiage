// well-known names in sentences: right reading for both parts?
import {mk} from './core2.mjs';const L=`宮崎|みやざき|駿|はやお
安部|あべ|公房|こうぼう
三島|みしま|由紀夫|ゆきお
羽生|はにゅう|結弦|ゆづる
羽生|はぶ|善治|よしはる
川端|かわばた|康成|やすなり
森|もり|鴎外|おうがい
高畑|たかはた|勲|いさお
新海|しんかい|誠|まこと
手塚|てづか|治虫|おさむ
鳥山|とりやま|明|あきら
大友|おおとも|克洋|かつひろ
中島|なかじま|敦|あつし
太宰|だざい|治|おさむ
村上|むらかみ|龍|りゅう
谷崎|たにざき|潤一郎|じゅんいちろう
芥川|あくたがわ|龍之介|りゅうのすけ
織田|おだ|信長|のぶなが
豊臣|とよとみ|秀吉|ひでよし
徳川|とくがわ|家康|いえやす
小泉|こいずみ|純一郎|じゅんいちろう
坂本|さかもと|龍馬|りょうま
大谷|おおたに|翔平|しょうへい
黒澤|くろさわ|明|あきら
小津|おづ|安二郎|やすじろう
久石|ひさいし|譲|じょう
三船|みふね|敏郎|としろう
細田|ほそだ|守|まもる
今敏|x|x|x
是枝|これえだ|裕和|ひろかず
庵野|あんの|秀明|ひであき
山下|やました|達郎|たつろう
細野|ほその|晴臣|はるおみ
松任谷|まつとうや|由実|ゆみ
竹内|たけうち|まりや|まりや
夏目|なつめ|漱石|そうせき`.split('\n').map(l=>l.split('|')).filter(l=>l[1]!=='x'&&!/^[ぁ-ん]/.test(l[2]));
for(const r of process.argv.slice(2)){const b=await mk(r);let ok=0;const bad=[];for(const [a,x,c,y] of L){for(const s of [a+c+'は有名だ。']){const T=await b.X.mnTok(s,b.lk),g=(p,n)=>{const t=T.find(t=>t[0]===p&&t[1]===n);return t?b.X.dView(t[2]).r:'-'};const q=[g(0,a.length),g(a.length,c.length)];q[0]===x&&q[1]===y?ok++:bad.push(a+c+' '+q.join(' '))}}console.log(r,ok+'/'+L.length,bad.join(', '))}process.exit(0)
