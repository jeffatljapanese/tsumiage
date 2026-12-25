# Second step for dict/starter.json, after tools/starter.mjs: python3 tools/starter.py gen.json (from the repo root).
# Drops words listed twice and fixes the few entries the dictionary match gets wrong.
import json,re,sys
w=json.load(open(sys.argv[1]))['w'];hira=lambda s:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)
DROP={('網','もう～ない'),('入る','風呂に入る'),('か月','～か月')}
FIX={'七分':'seven minutes','九分':'nine minutes','十二分':'twelve minutes','四分':'four minutes','八分':'eight minutes','三分':'three minutes'}
R={'八分':'はっぷん','残念':'ざんねん','駅員':'えきいん','お疲れ様':'おつかれさま'}
M={'行目':'line number ... (of a text)','SNS':'social media'}
out=[];gone=[]
kana=lambda s:not re.search('[㐀-鿿々]',s)
for a,r,m,l,q,n,k in w:
    if (a,n) in DROP: gone.append((a,n,l));continue
    if a in FIX: m=FIX[a];q=0 if a=='七分' else q
    if a=='十分' and l==1: r='じゅっぷん'
    r=R.get(a,r);m=m or M.get(a,'')
    rd=hira(r or a)
    d=[x for x in out if q and x[4]==q and (x[0]==a or hira(x[1] or x[0])==rd and (kana(a) or kana(x[0])))]
    if d: gone.append((a,r,l,'same as',d[0][0],d[0][1],d[0][3]));continue
    out.append([a,r,m,l,q,n,k])
for x in gone: print(x)
json.dump({'v':1,'about':'Starter decks: Genki 3rd edition words in lesson order, each lesson\'s end-of-lesson and reading words after its main ones. Word, reading (empty when the word is its own reading), meaning (JMdict), lesson, JMdict id, note (the word as the book has it), kanji to learn first. Made from genki.json by tools/starter.mjs and tools/starter.py.','w':out},open('dict/starter.json','w'),ensure_ascii=False,separators=(',',':'))
print(sum(x[3]<=12 for x in out),'words in Genki I,',sum(x[3]>12 for x in out),'in Genki II')
