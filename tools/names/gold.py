# gold name spans: [{c,s,n:[[p,l,reading,kind]]}]
import json,glob,re,collections
hi=lambda s:''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in s)
C='/home/claude/corp/'
def gsd(f):
    out=[];s='';m=[]
    for l in open(C+'UD_Japanese-GSD/ja_gsd-ud-%s.conllu'%f,encoding='utf8').read().split('\n')+['']:
        if not l:
            if s: out.append({'c':'gsd','s':s,'n':m})
            s='';m=[];continue
        if l[0]=='#':continue
        a=l.split('\t')
        if not a[0].isdigit():continue
        x=a[4];r=''
        g=re.search(r'UnidicInfo=([^|]*)',a[9])
        if g:
            q=g.group(1).split(',');r=hi(q[0])
        if '固有名詞' in x: 
            k='s' if '姓' in x else 'g' if '人名-名' in x else 'n' if '人名' in x else 'p' if '地名' in x else 'o'
            m.append([len(s),len(a[1]),r,k])
        s+=a[1]
    return out
def kw():
    out=[]
    for f in sorted(glob.glob(C+'KWDLC/knp/**/*.knp',recursive=True)):
        s='';m=[]
        for l in open(f,encoding='utf8').read().split('\n'):
            if l=='EOS':
                if s: out.append({'c':'kw','s':s,'n':m})
                s='';m=[];continue
            if not l or l[0] in '#*+' and not l.startswith('+ +') :continue
            a=l.split(' ')
            if len(a)<6: continue
            if a[5] in('人名','地名','固有名詞','組織名'):
                g=re.search('人名:日本:(姓|名)',l)
                m.append([len(s),len(a[0]),a[1],{'人名':'n','地名':'p'}.get(a[5],'o') if not g else {'姓':'s','名':'g'}[g.group(1)]])
            s+=a[0]
    return out
if __name__=='__main__':
    for f in('train','dev','test'):
        g=gsd(f);json.dump(g,open('/home/claude/data/n_gsd_%s.json'%f,'w'),ensure_ascii=False);print(f,len(g),sum(len(x['n']) for x in g))
    k=kw();json.dump(k,open('/home/claude/data/n_kw.json','w'),ensure_ascii=False);print(len(k),collections.Counter(n[3] for x in k for n in x['n']))
