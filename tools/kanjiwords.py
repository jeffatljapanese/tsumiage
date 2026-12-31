# Builds dict/kwords.json: for each kanji, every word that uses it up to #30,000 (and 20 words at least, rarer ones if need be), as "word,reading" pairs joined by ";".
# Words and readings come from the JMdict shards in dict/b (CC BY-SA 4.0, EDRDG); the order is Jiten's (dict/jiten.json, CC BY-SA 4.0),
# the same # word cards show. Only words in dict/freq.json (wordfreq, CC BY-SA 4.0) are listed, and one Jiten has no rank for comes last, in
# wordfreq's order. Words usually written in kana, and outdated or irregular kanji spellings, are left out.
# "m" holds a short meaning for each of those words (from the first sense of its JMdict entry), so the list needs no lookup.
# "n" holds their Jiten ranks, one for each item of "m" in the same order, 0 for none. "a" holds the ranks of the kanji cards' anchor
# words (dict/kanji.json) that aren't in "m". Both go by word and reading, so 人 as じん doesn't get the number of ひと.
# The app keeps a copy: change KJWV in src/kanji.js when this file changes. Run it again after b/, jiten.json or kanji.json changes.
# Usage: python3 tools/kanjiwords.py dict/
import json, os, re, sys
d = sys.argv[1]
N, TOP = 20, 30000
rank = {s: i for i, s in enumerate(json.load(open(os.path.join(d, 'freq.json')))['r'])}
# Words spelled the same (人 as ひと or じん) share one wordfreq rank, so the one Jiten counts most often (dict/jiten.json) is the one listed.
_j = json.load(open(os.path.join(d, 'jiten.json')))
jr, _n = {}, 0
for _s, _x in zip(_j['r'], _j['d']):
    _n += _x; jr[_s] = _n
KJ = re.compile(r'[㐀-䶿一-鿿]')
BAD = {'oK', 'iK', 'rK', 'sK', 'ateji'}
def short(g):
    # The first meaning, without the notes in brackets (unless that leaves nothing), and the second too when both are short.
    ps = [x.strip() for x in re.split(r';\s*(?![^(]*\))', g)]
    bare = [re.sub(r'\s+', ' ', re.sub(r'\s*\([^()]*\)', '', x)).strip() or x for x in ps]
    if len(bare) > 1 and bare[1] != bare[0] and len(bare[0]) + len(bare[1]) <= 24: return bare[0] + '; ' + bare[1]
    return bare[0]
seen, by, mean, num = set(), {}, {}, {}
for name in sorted(os.listdir(os.path.join(d, 'b'))):
    for e in json.load(open(os.path.join(d, 'b', name))):
        s = e[0]
        if s in jr:
            for k in e[1]:
                for x in e[2]:
                    if not x[2] or k[0] in x[2]: q = k[0] + ',' + x[0]; num[q] = min(num.get(q, 10 ** 9), jr[s])
        if s in seen or s not in rank: continue
        seen.add(s)
        if e[3] and 'uk' in str(e[3][0][1]).split(','): continue
        forms = [k for k in e[1] if not (set(str(k[2]).split(',')) & BAD)]
        if not forms: continue
        w = forms[0][0]
        rs = [r for r in e[2] if not r[3] and (not r[2] or w in r[2])]
        if not rs: continue
        q = w + ',' + rs[0][0]
        if e[3] and (q not in mean or jr.get(s, 10 ** 9) < mean[q][0]): mean[q] = (jr.get(s, 10 ** 9), short(e[3][0][2]))
        for ch in dict.fromkeys(KJ.findall(w)):
            by.setdefault(ch, []).append((jr.get(s, 10 ** 9), rank[s], w, rs[0][0]))
out, m, own = {}, {}, {}
for ch, ws in by.items():
    ws.sort()
    got, words = [], set()
    for j, _, w, r in ws:
        if w in words: continue
        if len(got) >= N and j > TOP: break
        words.add(w); got.append(w + ',' + r)
        m[w + ',' + r] = mean[w + ',' + r][1]; own[w + ',' + r] = j if j < 10 ** 9 else 0
    out[ch] = ';'.join(got)
a = {}
for x in json.load(open(os.path.join(d, 'kanji.json')))['k'].values():
    if len(x) > 9 and x[9] and ','.join(x[9][:2]) not in m and ','.join(x[9][:2]) in num: a[','.join(x[9][:2])] = num[','.join(x[9][:2])]
json.dump({'v': 3, 'about': 'Most frequent words for each kanji, and a short meaning for each word. Words and meanings from JMdict (EDRDG, CC BY-SA 4.0), order and ranks from Jiten (jiten.moe, CC BY-SA 4.0).', 'k': out, 'm': m, 'n': [own[q] for q in m], 'a': a},
          open(os.path.join(d, 'kwords.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'kanji')
