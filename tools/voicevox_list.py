#!/usr/bin/env python3
"""Makes audio/words.txt: the kana readings that get a VOICEVOX recording (one file per reading, in hiragana).
Readings of the 35,000 most common JMdict words (dict/freq.json), of the words Jiten ranks in its top 35,000 (dict/jiten.json,
the number on the dictionary card), every Genki word (dict/genki.json), every kana sound, and the kana-only words in the
Kana tab (src/kana.js). Readings already in the list stay, in the same order, and new ones go at the end. Run from the repo root.
The GitHub job .github/workflows/voicevox.yml makes the files from this list."""
import json, re, os

def hira(s):
    return ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)

OK = re.compile(r'^[ぁ-ゖゔー]+$')
SKIP = set('ぁぃぅぇぉゃゅょゎっー')
out = []
seen = set()

def add(r):
    k = hira(r.strip())
    if not OK.match(k) or k in seen or k in SKIP or k.startswith(('ー', 'っ')) or len(k) > 16:
        return
    seen.add(k)
    out.append(k)

# Readings already listed (they have recordings).
if os.path.exists('audio/words.txt'):
    for w in open('audio/words.txt', encoding='utf-8').read().split('\n'):
        if w and w not in seen:
            seen.add(w)
            out.append(w)

# Kana sounds first: each kana, then the combined sounds.
for ch in 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん':
    add(ch)
for ch in 'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ':
    add(ch)
for c in 'きしちにひみりぎじびぴ':
    for s in 'ゃゅょ':
        add(c + s)
for w in ['ゔ', 'ふぁ', 'ふぃ', 'ふぇ', 'ふぉ', 'てぃ', 'でぃ', 'とぅ', 'どぅ', 'うぃ', 'うぇ', 'うぉ', 'ちぇ', 'しぇ', 'じぇ', 'つぁ']:
    add(w)

# Kana-only words in the Kana tab.
src = open('src/kana.js', encoding='utf-8').read()
for w in re.findall(r"[ぁ-ゖァ-ヺー]{2,12}", src):
    add(w)

# Genki words.
for e in json.load(open('dict/genki.json', encoding='utf-8'))['w']:
    add(e[1] or e[0])

# The most common dictionary words, in rank order, then the ones in Jiten's top 35,000 (d: each rank minus the one before it).
ranks = json.load(open('dict/freq.json', encoding='utf-8'))['r']
jiten = json.load(open('dict/jiten.json', encoding='utf-8'))
rank = 0
for sid, d in zip(jiten['r'], jiten['d']):
    rank += d
    if rank <= 35000:
        ranks.append(sid)
want = set(ranks)
bymap = {}
for f in sorted(os.listdir('dict/b')):
    for e in json.load(open('dict/b/' + f, encoding='utf-8')):
        if e[0] in want:
            bymap[e[0]] = e
for sid in ranks:
    e = bymap.get(sid)
    if not e:
        continue
    for r in e[2]:
        if r[4] in ('ok', 'ik', 'sk', 'rk'):
            continue
        add(r[0])

os.makedirs('audio', exist_ok=True)
with open('audio/words.txt', 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(out) + '\n')
print(len(out), 'readings')
