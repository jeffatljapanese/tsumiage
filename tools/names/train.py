import numpy as np,collections,json,sys
R=[l.rstrip('\n').split('\t') for l in open('F.tsv',encoding='utf8')]
cnt=collections.Counter(f for r in R if r[1] in('aoz','gsd_train') for f in r[9].split(' '))
V=[f for f,n in cnt.items() if n>=60];ix={f:i for i,f in enumerate(V)};print(len(R),len(V))
def mat(S):
    rows=[];cols=[]
    for k,r in enumerate(S):
        for f in r[9].split(' '):
            if f in ix: rows.append(k);cols.append(ix[f])
    p=np.array([float(r[7]) for r in S]);y=np.array([int(r[3]) for r in S])
    return np.array(rows),np.array(cols),p,y
tr=[r for r in R if r[1]=='gsd_train' or r[1]=='aoz' and int(r[2])!=9]
# hold out some novels: works 0,20,40.. never trained on
X=json.load(open('X.json'));hold=lambda r:r[1]=='aoz' and X[int(r[0])]['d']%10==0
te={'novels':[r for r in tr if hold(r)],'gsd':[r for r in R if r[1] in('gsd_dev','gsd_test')],'web':[r for r in R if r[1]=='kw']}
tr=[r for r in tr if not hold(r)]
rows,cols,p,y=mat(tr);n=len(tr);m=len(V);w=np.zeros(m);a=1.0;b=0.0
wt=np.where(np.array([r[1]=='gsd_train' for r in tr]),2.0,1.0)
G=np.zeros(m);ga=gb=0
def score(rows,cols,p,k):return a*p+b+np.bincount(rows,weights=w[cols],minlength=k)
# Adagrad, full batch with diagonal curvature
for it in range(250):
    q=1/(1+np.exp(-np.clip(score(rows,cols,p,n),-30,30)));e=wt*(y-q);h=wt*q*(1-q)
    g=np.bincount(cols,weights=e[rows],minlength=m)-.8*w;H=np.bincount(cols,weights=h[rows],minlength=m)+.8
    w+=.25*g/(H+1);a+=.25*(e@p)/((h*p*p).sum()+1);b+=.25*e.sum()/(h.sum()+1)
def select(S,sc,th=0):
    by=collections.defaultdict(list)
    for r,x in zip(S,sc):
        if x>th:by[r[0]].append((int(r[4]),int(r[5]),x,r))
    out=[]
    for k,c in by.items():
        c.sort(key=lambda t:t[0]+t[1]);best=[(0,None,None)]
        for i,(s,l,x,r) in enumerate(c):
            j=i
            while j and c[j-1][0]+c[j-1][1]>s:j-=1
            z=best[j][0]+x;best.append((z,j,i) if z>best[i][0] else (best[i][0],i,None))
        i=len(c)
        while i:
            _,j,t=best[i]
            if t is not None:out.append(c[t])
            i=j
    return out
print('a',round(a,2),'b',round(b,2));print(sorted([(round(x,2),f) for f,x in zip(V,w)])[:40]);print(sorted([(round(x,2),f) for f,x in zip(V,w)])[-45:])
for k,S in te.items():
    ro,co,pp,yy=mat(S);sc=score(ro,co,pp,len(S));O=select(S,sc);tp=sum(1 for o in O if o[3][3]=='1');print(k,'cands',len(S),'names',yy.sum(),'found %.1f'%(100*tp/yy.sum()),'right %.1f'%(100*tp/len(O)))
    if k!='novels' or 1:
        fp=[o for o in O if o[3][3]=='0'];print(' wrong:',' '.join(X[int(o[3][0])]['s'][max(0,o[0]-3):o[0]]+'【'+o[3][6]+'】'+X[int(o[3][0])]['s'][o[0]+o[1]:o[0]+o[1]+3] for o in fp[::max(1,len(fp)//40)]))
        fs={(o[3][0],o[0],o[1]) for o in O};fn=[r for r in S if r[3]=='1' and (r[0],int(r[4]),int(r[5])) not in fs];print(' missed:',' '.join(X[int(r[0])]['s'][max(0,int(r[4])-3):int(r[4])]+'【'+r[6]+'】'+X[int(r[0])]['s'][int(r[4])+int(r[5]):int(r[4])+int(r[5])+3] for r in fn[::max(1,len(fn)//40)]))
json.dump({'a':a,'b':b,'w':dict(zip(V,w.tolist()))},open('W.json','w'),ensure_ascii=False)
