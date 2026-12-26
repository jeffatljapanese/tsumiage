# Makes dict/jlpt.json, the words and kanji of each JLPT level for the JLPT badges.
#   python3 tools/jlpt.py PATH/TO/yomitan-jlpt-vocab/original_data
# Words: Jonathan Waller's JLPT Resources (http://www.tanos.co.uk/jlpt/, CC BY), with JMdict entry numbers added by Stephen Kraus
# (https://github.com/stephenmk/yomitan-jlpt-vocab, CC BY-SA 4.0). Kanji: the levels already in dict/kanji.json (kanjilevels.py).
# There's no official list, so these are guesses. A word on two lists goes to the easier level. Rows with no entry (single kanji pieces) are left out.
# An entry number newer than our copy of JMdict is matched by spelling, and both numbers are kept.
import csv, glob, json, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
src = sys.argv[1]
E = {}
for f in glob.glob('dict/b/*.json'):
    def walk(x):
        if isinstance(x, list):
            if x and isinstance(x[0], int) and x[0] >= 1000000 and len(x) > 2: E[x[0]] = x
            else:
                for y in x: walk(y)
        elif isinstance(x, dict):
            for y in x.values(): walk(y)
    walk(json.load(open(f)))
hira = lambda s: ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s)
rank = {i: n for n, i in enumerate(json.load(open('dict/freq.json'))['r'])}
by = {}
for i, e in E.items():
    ks = [k[0] for k in e[1]] or ['']
    for r in e[2]:
        for k in set(ks + ['']): by.setdefault((k, hira(r[0])), set()).add(i)
def b36(n):
    s = ''
    while n: n, d = divmod(n, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[d] + s
    return s
seen = {}; out = []; left = new = 0
for lv in (5, 4, 3, 2, 1):
    ws = []
    for r in csv.DictReader(open(f'{src}/n{lv}.csv')):
        form = r['kanji'] or r['kana']
        if not r['jmdict_seq']: left += 1; continue
        n = int(r['jmdict_seq']); ids = [n]
        if n not in E:
            m = sorted(by.get((r['kanji'], hira(r['kana'])), ()), key=lambda i: rank.get(i, 1e9))
            assert m, r
            ids = [m[0], n]; new += 1
        at = next((seen[i] for i in ids if i in seen), None)
        if at is None: at = [lv, ids, []]; ws.append(at)
        for i in ids:
            seen[i] = at
            if i not in at[1]: at[1].append(i)
        if at[0] == lv and form not in at[2]: at[2].append(form)
    out.append(ws)
k = json.load(open('dict/kanji.json'))['k']
ks = [''.join(c for c, x in k.items() if x[10] == lv) for lv in (5, 4, 3, 2, 1)]
json.dump({'about': 'JLPT levels, N5 first. Words: Jonathan Waller\'s JLPT Resources (tanos.co.uk/jlpt, CC BY), entry numbers by Stephen Kraus (yomitan-jlpt-vocab, CC BY-SA 4.0). Kanji: Kanjium. Unofficial. w: JMdict entry numbers in base 36, then the spellings.',
  'w': ['|'.join(' '.join([','.join(map(b36, i)), *f]) for _, i, f in ws) for ws in out], 'k': ks}, open('dict/jlpt.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print([len(w) for w in out], sum(map(len, out)), [len(x) for x in ks], 'left out', left, 'matched by spelling', new, os.path.getsize('dict/jlpt.json'))
