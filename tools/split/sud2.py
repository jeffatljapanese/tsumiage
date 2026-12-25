# tokens for training: Sudachi A [start,len,base,pos1,pos2] and UniDic cuts
import json,sys
from sudachipy import dictionary,tokenizer
from fugashi import Tagger
from multiprocessing import Pool
A=tokenizer.Tokenizer.SplitMode.A
def one(a):
    global T,U
    try:T
    except NameError:T=dictionary.Dictionary(dict='core').create();U=Tagger()
    out=[]
    for s in a:
        t=[[m.begin(),m.end()-m.begin(),m.dictionary_form(),m.part_of_speech()[0],m.part_of_speech()[1],m.reading_form()] for m in T.tokenize(s,A)];u=[];p=0
        for w in U(s):
            p=s.index(w.surface,p);u.append(p);p+=len(w.surface)
        out.append([t,u])
    return out
if __name__=='__main__':
    with Pool(4) as P:
        for f in sys.argv[1:]:
            g=[o['s'] for o in json.load(open('g_'+f+'.json'))];n=2000
            r=[x for y in P.imap(one,[g[i:i+n] for i in range(0,len(g),n)]) for x in y]
            json.dump(r,open('t_'+f+'.json','w'),ensure_ascii=False,separators=(',',':'));print(f,len(r))
