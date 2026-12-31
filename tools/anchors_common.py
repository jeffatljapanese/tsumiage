# Puts the anchor words in tools/anchors_common.json into dict/kanji.json. Run it after tools/anchors_on.py, so a rerun of that keeps them.
# They take the place of anchors that are rare in Jiten (国会 for 会, now 会社) and read the kanji the same way as the old one.
# The meaning is the one in the list, or else the first one of the word's JMdict entry (dict/b, CC BY-SA 4.0), the most frequent entry by dict/jiten.json when two share the spelling and reading.
# Then run tools/kanjiwords.py, and raise KJV and KJWV in src/kanji.js.
# Usage: python3 tools/anchors_common.py dict/
import json, os, re, sys
d = sys.argv[1]
W = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'anchors_common.json')))['k']
KJ = json.load(open(os.path.join(d, 'kanji.json')))
j = json.load(open(os.path.join(d, 'jiten.json')))
rank, n = {}, 0
for s, x in zip(j['r'], j['d']): n += x; rank[s] = n
want, got = {tuple(v[:2]) for v in W.values()}, {}
for name in sorted(os.listdir(os.path.join(d, 'b'))):
    for e in json.load(open(os.path.join(d, 'b', name))):
        for k in e[1]:
            for r in e[2]:
                q = (k[0], r[0])
                if q in want and (not r[2] or k[0] in r[2]) and e[3]:
                    g = re.split(r';\s*(?![^(]*\))', e[3][0][2])[0].strip()
                    if q not in got or rank.get(e[0], 10 ** 9) < got[q][0]: got[q] = (rank.get(e[0], 10 ** 9), g)
changed = 0
for k, (w, r, *m) in W.items():
    assert k in w and (w, r) in got, (k, w, r)
    a = [w, r, m[0] if m else got[(w, r)][1]]
    if KJ['k'][k][9] != a: print(k, KJ['k'][k][9][0] if KJ['k'][k][9] else '-', '>', w, r, '|', a[2]); KJ['k'][k][9] = a; changed += 1
json.dump(KJ, open(os.path.join(d, 'kanji.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(changed, 'changed')
