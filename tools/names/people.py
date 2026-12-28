import sys,re,json
sys.argv=['x','/home/claude/tsumiage','/home/claude/data/jd/jamdict_data-1.5/jamdict_data/jamdict.db','/home/claude/data/ipa/package/lib/dict']
exec(open('/home/claude/tsumiage/tools/jmnames.py').read().split('# ----- IPADIC, wordfreq')[0])
# all: name TAB surname len or 0 TAB readings of whole
A={}
for K,R,T,_ in N:
    if 'person' not in T or not K or not R: continue
    for k in K:
        if re.fullmatch('[\u3400-\u9fff々ヶぁ-ゖァ-ヺー]+',k): A.setdefault(k,set()).update(re.sub('[ ・]','',hira(r)) for r in R)
o=[]
for k,r in sorted(A.items()):
    c=full.get(k);o.append([k,sorted({(len(x[0]),x[1],x[3]) for x in c}) if c else [],sorted(r)])
json.dump(o,open('/home/claude/w/people.json','w'),ensure_ascii=False);print(len(o),sum(1 for x in o if len(x[1])==1),sum(1 for x in o if len(x[1])>1))
