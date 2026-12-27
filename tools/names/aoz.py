import glob,re,json,sys
from multiprocessing import Pool
D='/home/claude/corp/aozorabunko_text/'
hi=lambda s:''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in s)
RB=re.compile(r'(?:｜([^《》｜\n]{1,20})|([\u3400-\u9fff々〆ヶ]+))《([^》]*)》')
def one(f):
    global T
    try:T
    except NameError:
        from fugashi import Tagger;T=Tagger()
    t=open(f,'rb').read().decode('shift_jis','replace').replace('\r','')
    old=len(re.findall('[ゐゑ會來國學氣體變聲]|だつた|あつた|言ふ|思ふ|云ふ|やうな|でせう',t))
    if old>3 or len(t)<1500:return None
    t=re.sub(r'^[\s\S]*?-{20,}[\s\S]*?-{20,}\n','',t,count=1);t=re.split(r'\n底本[：:]',t)[0]
    t=re.sub(r'［＃[^］]*］','',t).replace('※','').replace('　','')
    out=[]
    for para in t.split('\n'):
        for s in re.findall(r'[^。！？!?\n]+[。！？!?」』）)]*',para):
            r=[];o='';p=0
            for m in RB.finditer(s):
                o+=s[p:m.start()].replace('｜','');b=m.group(1) or m.group(2);r.append([len(o),len(b),hi(m.group(3))]);o+=b;p=m.end()
            o+=s[p:].replace('｜','')
            if not(4<len(o)<120) or '《' in o or re.search('[ゝゞヽ／＼]',o):continue
            n=[];q=0
            for w in T(o):
                q=o.index(w.surface,q);x=w.feature
                if x.pos2=='固有名詞' and re.search('[㐀-鿿ァ-ヺ]',w.surface):
                    n.append([q,len(w.surface),hi(x.kana or '') if x.kana else '','s' if x.pos4=='姓' else 'g' if x.pos4=='名' else 'n' if x.pos3=='人名' else 'p' if x.pos3=='地名' else 'o'])
                q+=len(w.surface)
            out.append([o,n,r])
    return [f[len(D):],out]
if __name__=='__main__':
    F=sorted(glob.glob(D+'cards/**/*.txt',recursive=True))
    with Pool(4) as P: R=[x for x in P.imap_unordered(one,F,chunksize=4) if x and len(x[1])>20]
    R.sort();json.dump(R,open('/home/claude/data/aoz.json','w'),ensure_ascii=False)
    print(len(R),sum(len(x[1]) for x in R),sum(len(s[1]) for x in R for s in x[1]),sum(len(s[2]) for x in R for s in x[1]))
    print([ (s[0][n[0]:n[0]+n[1]],n[2:]) for x in R[::40] for s in x[1][:200:20] for n in s[1]][:80])
