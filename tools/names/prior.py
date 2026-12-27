import json,pickle,re,math,collections,numpy as np,glob,sys
L=pickle.load(open('/home/claude/data/L.pkl','rb'))
C=lambda c:'\u3400'<=c<='\u9fff' or c in'々〆ヶ'
K=lambda c:'ァ'<=c<='ヺ' or c=='ー'
def cands(s):
    n=len(s)
    for a in range(n):
        if C(s[a]):
            b=a+1
            while b<=n and b-a<=7 and (C(s[b-1]) or s[b-1] in 'ケノツ'):
                if s[a:b] in L: yield a,b
                b+=1
        elif K(s[a]) and not(a and K(s[a-1])):
            b=a
            while b<n and K(s[b]):b+=1
            if s[a:b] in L and b-a<=7: yield a,b
X=[]
for f in glob.glob('/home/claude/data/T[ab]_*'):X+=json.load(open(f))
X.sort(key=lambda x:(x['c'],x['d'],x['s']))
gc=collections.defaultdict(lambda:[0]*8) # w -> pos/neg per fold
for i,x in enumerate(X):
    x['f']= x['d']%4 if x['c']=='aoz' else i%4 if x['c']=='gsd_train' else -1
    G={(p,p+l):k for p,l,r,k in x['n']}
    if x['f']<0:continue
    for a,b in cands(x['s']):
        k=G.get((a,b))
        if k=='o':continue
        if C(x['s'][a]) and (a and C(x['s'][a-1]) or b<len(x['s']) and C(x['s'][b])):continue
        gc[x['s'][a:b]][x['f']*2+(0 if k else 1)]+=1
json.dump([{q:x[q] for q in('c','d','s','n','T','f','r')} for x in X],open('/home/claude/w/X.json','w'),ensure_ascii=False)
def phi(w):
    e=L[w];kj=C(w[0]);r=e['jr'];return [1,math.log1p(e['s']),math.log1p(e['v']),e['z'],len(w)==1,len(w)==2,len(w)>=4,not kj,r is not None and kj, (math.log10(r) if r and r<10**6 else 6) if r is not None and kj else 0,bool(e['I']['s']),bool(e['I']['g'] or e['I']['n']),bool(e['I']['p']),
      math.log1p(e['s'])*(len(w)==1),math.log1p(e['v'])*(len(w)==1), e['z']*(r is not None and kj)]
ws=[w for w in gc];A=np.array([phi(w) for w in ws],float);pos=np.array([sum(gc[w][0::2]) for w in ws]);neg=np.array([sum(gc[w][1::2]) for w in ws])
wt=np.minimum(1,8/(pos+neg)) # one surface doesn't rule
mu=A.mean(0);sd=A.std(0)+1e-9;mu[0]=0;sd[0]=1;B=(A-mu)/sd;t=np.zeros(A.shape[1])
for it in range(60):
    p=1/(1+np.exp(-B@t));g=B.T@(wt*(pos-(pos+neg)*p))-.5*t;H=(B*(wt*(pos+neg)*p*(1-p))[:,None]).T@B+.5*np.eye(len(t));t+=np.linalg.solve(H,g)
print(dict(zip(range(16),(t/sd).round(2))))
def tab(ex):
    o={}
    AA=(np.array([phi(w) for w in L],float)-mu)/sd;P=1/(1+np.exp(-AA@t))
    for w,pi in zip(L,P):
        c=gc.get(w,[0]*8);a=sum(c[i] for i in(0,2,4,6) if i//2!=ex);b=sum(c[i] for i in(1,3,5,7) if i//2!=ex)
        # a long run of one hero's name in one novel shouldn't settle it: counts are dampened
        a=min(a,3*math.sqrt(a+1)) ;b=min(b,3*math.sqrt(b+1)) if 0 else b
        o[w]=round(max(-6,min(6,math.log((a+4*pi)/(b+4*(1-pi))+1e-9))),2)
    return o
def mask(e):
    m=0
    for r,q,g in e['R']:m|=(1 if 's' in q else 0)|(2 if 'g' in q else 0)|(4 if 'p' in q else 0)
    return m
for f in(-1,0,1,2,3):json.dump({w:[p,mask(L[w])] for w,p in tab(f).items()},open('/home/claude/w/P%d.json'%f,'w'),ensure_ascii=False)
o=tab(-1)
for w in '上田 穣 森 林 清水 桜 光 愛 一 山口 本 東 西 原 岡 葵 翔 空 海 誠 正 実 長谷川 田中 川上 上手 大和 陽葵 豊 平和 希望 三国 山田 市場 心 泉'.split():print(w,o.get(w),gc.get(w),end=' | ')
open('/home/claude/w/counts.txt','w',encoding='utf8').write('\n'.join(f'{w} {sum(c[0::2])} {sum(c[1::2])}' for w,c in sorted(gc.items()))+'\n')
json.dump({'t':t.tolist(),'mu':mu.tolist(),'sd':sd.tolist()},open('/home/claude/w/pw.json','w'))
