import json,sys
from sudachipy import dictionary,tokenizer
from fugashi import Tagger
from multiprocessing import Pool
A=tokenizer.Tokenizer.SplitMode.A
def one(args):
    f,i,n=args
    global T,U
    try:T
    except NameError:T=dictionary.Dictionary(dict='core').create();U=Tagger()
    g=json.load(open(f));out=[]
    for o in g[i::n]:
        s=o['s'];e=sorted({m.begin() for m in T.tokenize(s,A)}|set());u=[];p=0
        for w in U(s):
            p=s.index(w.surface,p);u.append(p);p+=len(w.surface)
        out.append([e,u])
    return out
if __name__=='__main__':
    with Pool(4) as P:
        for f in sys.argv[1:]:
            r=P.map(one,[(f,i,4) for i in range(4)]);n=sum(map(len,r));a=[None]*n
            for i in range(4):a[i::4]=r[i]
            json.dump(a,open('b_'+f[2:],'w'));print(f,n)
