# Anchor words, on'yomi first (like WaniKani): a kanji card's anchor word should read the kanji with its on'yomi.
# Keeps each kanji's anchor from tools/kanjidata.py when that word already reads the kanji with an on'yomi. Otherwise, if a
# common word (JMdict common mark) reads it with an on'yomi, the most frequent one becomes the anchor (same scoring as
# kanjidata.py: frequency, short words, few rare kanji beside it). A kanji with no such word keeps its anchor.
# Words and readings come from the JMdict shards in dict/b (CC BY-SA 4.0, EDRDG), frequency from dict/freq.json (wordfreq,
# CC BY-SA 4.0), readings of each kanji from dict/kanji.json (KANJIDIC2, CC BY-SA 4.0).
# Usage: python3 tools/anchors_on.py dict/            (rewrites dict/kanji.json; prints what changed)
import json, os, re, sys
d = sys.argv[1]
KJ = json.load(open(os.path.join(d, 'kanji.json')))
K = KJ['k']
rank = {s: i for i, s in enumerate(json.load(open(os.path.join(d, 'freq.json')))['r'])}
BAD = {'oK', 'iK', 'rK', 'sK', 'ateji', 'io'}
hira = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
DAK = dict(zip('かきくけこさしすせそたちつてとはひふへほ', 'がぎぐげござじずぜぞだぢづでどばびぶべぼ'))
HAN = dict(zip('はひふへほ', 'ぱぴぷぺぽ'))
def forms(r):
    out = {r}
    if r[0] in DAK: out.add(DAK[r[0]] + r[1:])
    if r[0] in HAN: out.add(HAN[r[0]] + r[1:])
    for x in list(out):
        if len(x) > 1 and x[-1] in 'つくちき': out.add(x[:-1] + 'っ')
    return out
def reads(ch):
    x = K.get(ch)
    if not x: return {}, {}
    on = {}
    for r in x[5].split():
        for f in forms(hira(r)): on[f] = 1
    kun = {}
    for r in x[6].split():
        r = r.strip('-').split('.')[0]
        if r:
            for f in forms(r): kun[f] = 1
    return on, kun
RD = {}
def rd(ch):
    if ch not in RD: RD[ch] = reads(ch)
    return RD[ch]
# Does some split of the reading give kanji number t an on'yomi? Kana in the word must match the reading as written.
def on_for(word, reading, t):
    word, reading = list(word), hira(reading)
    best = [False]
    def go(i, j, prev, ok):
        if best[0]: return
        if i == len(word):
            if j == len(reading) and ok: best[0] = True
            return
        w = word[i]
        if w == '々': w = prev
        if not re.match(r'[㐀-䶿一-鿿]', w or ''):
            if j < len(reading) and hira(w) == reading[j]: go(i + 1, j + 1, prev, ok)
            return
        on, kun = rd(w)
        for r, is_on in [(r, 1) for r in on] + [(r, 0) for r in kun]:
            if reading.startswith(r, j): go(i + 1, j + len(r), w, ok or (i == t and is_on))
    go(0, 0, None, False)
    return best[0]
cand, top = {}, {}
for name in sorted(os.listdir(os.path.join(d, 'b'))):
    for e in json.load(open(os.path.join(d, 'b', name))):
        s = e[0]
        if s in cand: continue
        cand[s] = 1
        for kf in e[1]: top[kf[0]] = top.get(kf[0], 0) + 1
        if e[3] and 'uk' in str(e[3][0][1]).split(','): continue
        # Leave out words whose first meaning is a suffix, prefix, counter or abbreviation (日 にち "Sunday", 人 じん "-ian").
        if e[3] and (set(str(e[3][0][0]).replace('-', ',').split(',')) & {'suf', 'pref', 'ctr'} or 'abbr' in str(e[3][0][1]).split(',')): continue
        gloss = e[3][0][2] if e[3] else ''
        for kf in e[1]:
            w = kf[0]
            if not kf[1] or set(str(kf[2]).split(',')) & BAD or len(w) > 4: continue
            # The reading has to be a common one too, so a rare reading of a common spelling (出来 しゅったい) isn't picked.
            rs = [r for r in e[2] if r[1] and not r[3] and (not r[2] or w in r[2])]
            if not rs: continue
            cand.setdefault('w', []).append((s, w, rs[0][0], gloss.split(';')[0].strip()))
# A spelling with more than one entry is left out: frequency lists can't tell its readings apart (出来 でき or しゅったい).
words = [x for x in cand.get('w', []) if top[x[1]] == 1]
def score(s, w, ch):
    nf = min(48, rank[s] // 500 + 1) if s in rank else 30
    ks = [c for c in w if c in K and re.match(r'[㐀-䶿一-鿿]', c)]
    sc = nf + max(0, len(w) - 2) * 3 + (-12 if w == ch else 0)
    sc += sum(min(10, (K[o][3] or 3000) / 300) for o in ks if o != ch)
    return sc
by = {}
for s, w, r, g in words:
    for t, ch in enumerate(w):
        if ch in K and re.match(r'[㐀-䶿一-鿿]', ch) and w.index(ch) == t: by.setdefault(ch, []).append((s, w, r, g, t))
changed, keep_on, none_on = [], 0, 0
for ch, x in K.items():
    a = x[9]
    if not a: continue
    if on_for(a[0], a[1], a[0].index(ch) if ch in a[0] else -1):
        keep_on += 1; continue
    ons = [(score(s, w, ch), w, r, g) for s, w, r, g, t in by.get(ch, []) if on_for(w, r, t)]
    if not ons: none_on += 1; continue
    ons.sort()
    _, w, r, g = ons[0]
    changed.append((ch, a[0], a[1], w, r, g))
    x[9] = [w, r, g]
json.dump(KJ, open(os.path.join(d, 'kanji.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('kept (already on\'yomi):', keep_on, ' changed:', len(changed), ' no on\'yomi common word (kept):', none_on)
for c in changed: print(' '.join(c[:5]), '|', c[5])
