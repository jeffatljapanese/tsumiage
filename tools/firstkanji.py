# Second step for the First kanji deck in dict/starter.json, after tools/firstkanji.mjs: python3 tools/firstkanji.py gen.json (from the repo root).
# Fills in the words the dictionary doesn't have, trims meanings a beginner doesn't need, and puts each level in learning order.
import json,sys
g=json.load(open(sys.argv[1]));src=json.load(open('tools/firstkanji.json'))['levels']
hira=lambda s:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
# Compounds that aren't dictionary words: our own plain meanings. The number is the JMdict entry the word belongs to, if any.
OWN={'ふじ山':('Mount Fuji',1496800),'シアトル市':('Seattle (the city)',0),'二万':('20,000; twenty thousand',0),'二台':('two machines; two vehicles',0),'五台':('five machines; five vehicles',0),
 '十台':('ten machines; ten vehicles',0),'テーブルの上':('on the table; on top of the table',0),'ベッドの下':('under the bed',0)}
# Meanings cut down to the ones a beginner meets (JMdict's wording).
M={'一つ':'one (thing)','二つ':'two (things)','三つ':'three (things)','五つ':'five (things)','六つ':'six (things)','七つ':'seven (things)','八つ':'eight (things)','九つ':'nine (things)',
 '七':'seven','三':'three','一':'1. one 2. best; first','犬':'dog','白人':'white person; Caucasian','生':'raw; uncooked; fresh','外人':'foreigner; outsider','王子':'prince','女':'woman; female','丸':'circle',
 '山びこ':'echo (in the mountains)','人口':'population','下げる':'1. to lower; to reduce; to bring down 2. to hang','心':'mind; heart; spirit','四月':'April','二月':'February','一月':'January','六月':'June','五月':'May','十月':'October',
 '子':'1. child 2. young (animal)','左右':'left and right','中々':'1. very; considerably; quite 2. (with a negative) not easily; not readily','正す':'to correct; to rectify','アメリカ人':'American (person)','フランス人':'French (person)','中古':'used; second-hand; old',
 '土':'earth; soil; dirt','少女':'little girl; young lady','お母さん':'mother; mom','お父さん':'father; dad','これ':'this; this one'}
# 上げる has no entry number: Genki's あげる (to give) is the same JMdict entry, and would be skipped as already in the cards.
Q={'正す':1376630,'上げる':0};R={'リンゴ':''}
got={(w,hira(r or w)):[w,r,m,q,n] for w,r,m,l,q,n,k in g['w']};jr={}
j=json.load(open('dict/jiten.json'));rk=0
for i,d in zip(j['r'],j['d']): rk+=d;jr[i]=rk
kj={k:(s,f or 9999,o) for lv in g['kj'] for k,s,f,o in lv};ORD={k:v[2] for k,v in kj.items()};out=[]
for li,lv in enumerate(src):
    # Simplest kanji first (strokes, then how common), each word right after the last kanji it needs: the kanji on its own, then the most common words.
    ks=sorted((k for k in lv['k'] if kj[k][0]),key=lambda k:kj[k][:2]);pos={k:i for i,k in enumerate(ks)};rows=[]
    for e in lv['w'].split(','):
        w0,r0=e.split(' ');w=w0.strip('～');r='' if r0==w else r0
        x=got.get((w,hira(r0)))
        if w0 in OWN: x=[w0,r,OWN[w0][0],OWN[w0][1],'']
        if not x: raise SystemExit('no card for '+e)
        w,r,m,q,n=x;m=M.get(w,m) if not n else m;q=Q.get(w,q);r=R.get(w,r)
        assert m,w
        rows.append((max([pos.get(c,-1) for c in w]),len(w)>1,jr.get(q,10**6),[w,r,m,li+1,q,n]))
    rows.sort(key=lambda x:x[:3]);used={c for lv2 in src[:li+1] for e in lv2['w'].split(',') for c in e.split(' ')[0]}
    # A kanji no word of the deck uses goes with the first word that comes after its turn.
    lone=[k for k in ks if k not in used]
    for p,_,_,x in rows:
        k=[]
        for u in [u for u in lone if pos[u]<p]: k+=[c for c in kj[u][2] if c not in k];lone.remove(u)
        for c in x[0]:
            k+=[y for y in ORD.get(c,'') if y not in k]
        out.append(x+[''.join(k)])
    assert not lone,lone
d=json.load(open('dict/starter.json'));d['f']=out
d['about']=d['about'].split(' f: ')[0]+" f: the starter deck First kanji, the same fields with a level (1 to 3) for the lesson. Its words and kanji are the ones in WaniKani's levels 1 to 3; meanings from JMdict. Made by tools/firstkanji.mjs and tools/firstkanji.py."
json.dump({k:d[k] for k in ('v','about','w','f')},open('dict/starter.json','w'),ensure_ascii=False,separators=(',',':'))
al={c for x in out for c in x[6]};want={c for lv in src for c in lv['k']}
print(len(out),'words,',len(al),'kanji cards; not in the list, parts:',''.join(sorted(al-want)),'; in the list with no card:',''.join(sorted(want-al)))
gk={(x[0],hira(x[1] or x[0])):x[3] for x in d['w']};gq={}
for x in d['w']: gq.setdefault((x[4],hira(x[1] or x[0])),x)
print('also in Genki:',sum((x[0],hira(x[1] or x[0])) in gk or (x[4],hira(x[1] or x[0])) in gq and x[4]>0 for x in out),'| same entry, other spelling:',[(x[0],gq[(x[4],hira(x[1] or x[0]))][0]) for x in out if x[4] and (x[0],hira(x[1] or x[0])) not in gk and (x[4],hira(x[1] or x[0])) in gq])
