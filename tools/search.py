# Builds the Dictionary box's search files from the JMdict files in dict/b/ and Jiten's ranks in dict/jiten.json.
# Run after tools/jmdict.py (or jamdict.py) and tools/jiten_freq.py.
#
# Usage: python3 tools/search.py dict/
# Output:
#   dict/e/NNN.json  the English index in 256 pieces, by the first two letters of an English word: {word: hits}, best first.
#                    A hit is 9 characters: the entry's id (5, base 36), its piece of dict/b (2, base 36) and how well it fits
#                    (2, base 36: score * 2, plus 1 when the word stands right after "to", as in "to eat").
#   dict/o/NN.json   in 32 pieces by first character: up to 30 words that start with it, most frequent first: {character: "form form ..."}
#   dict/forms.txt   every spelling and reading, for * and ? searches that don't start with two known characters. One entry a line,
#                    in the order of their ids: id minus the one before it (base 36), how frequent (A to J, J most), then its forms.
# The rules for pieces must match dBucket() in src/lookup.js, and the ones for English words must match dfWords() in src/find.js.
import glob, json, math, os, re, sys, unicodedata

N, EN, ON = 1024, 256, 32
D = '0123456789abcdefghijklmnopqrstuvwxyz'
STOP = {'of', 'to', 'a', 'an', 'the', 'in', 'and', 'or', 'for', 'with', 'on', 'by', 'from', 'at', 'as', 'be', 'is', 'that', 's', 'e', 'g', 'etc', 'esp', 'usu'}
RARE = {'arch', 'obs', 'obsc', 'rare', 'dated'}

hira = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
key = lambda s: hira(s)[:2]

def fnv(s):
    h = 0x811c9dc5
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h = ((h ^ (b[i] | b[i + 1] << 8)) * 16777619) & 0xffffffff
    return h

def b36(n, w):
    s = ''
    while n:
        s = D[n % 36] + s
        n //= 36
    return s.rjust(w, '0')

def words(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
    return re.findall(r'[a-z0-9]+', re.sub(r"['’]", '', s))

def main(out):
    E = {}
    for f in glob.glob(os.path.join(out, 'b', '*.json')):
        for e in json.load(open(f, encoding='utf-8')):
            E[e[0]] = e
    j = json.load(open(os.path.join(out, 'jiten.json'), encoding='utf-8'))
    rank, r = {}, 0
    for seq, d in zip(j['r'], j['d']):
        r += d
        rank[seq] = r
    com = lambda e: any(k[1] for k in e[1]) or any(x[1] for x in e[2])
    # 0 to 1: how frequent an entry is.
    def pop(e):
        r = rank.get(e[0])
        p = 1 - math.log10(r) / 5.3 if r else 0
        return max(0, min(1, p * .8 + (.2 if com(e) else 0)))
    P = {s: pop(e) for s, e in E.items()}

    T = {}
    for s, e in E.items():
        best = {}
        for i, sn in enumerate(e[3]):
            sw = 1 / (1 + .35 * i) * (.5 if RARE & set(sn[1].split(',')) else 1)
            for k, g in enumerate(sn[2].split('; ')):
                bare = g
                while '(' in bare and bare != re.sub(r'\([^()]*\)', ' ', bare): bare = re.sub(r'\([^()]*\)', ' ', bare)
                bare = words(bare)
                while len(bare) > 1 and bare[0] in ('to', 'a', 'an', 'the'):
                    bare = bare[1:]
                gw = 1 / (1 + .12 * k)
                raw = words(g)
                verb = {raw[n + 1] for n in range(len(raw) - 1) if raw[n] == 'to'}
                for t in set(raw):
                    if [t] == bare: m = 1
                    elif t in STOP: continue
                    elif t in bare: m = max(.3, .72 - .08 * len(bare))
                    else: m = .12
                    v = m * sw * gw
                    o = best.get(t)
                    best[t] = (max(v, o[0]) if o else v, t in verb or bool(o and o[1]))
        # The piece of dict/b that holds the entry's first form.
        b = fnv(key((e[1] or e[2])[0][0])) % N
        for t, (v, to) in best.items():
            T.setdefault(t, []).append((round(600 * v * (.3 + .7 * P[s])), to, s, b))
    sh = [{} for _ in range(EN)]
    for t in sorted(T):
        l = sorted(T[t], key=lambda x: (-x[0], x[2]))
        sh[fnv(t[:2]) % EN][t] = ''.join(b36(s, 5) + b36(b, 2) + b36(v * 2 + (1 if to else 0), 2) for v, to, s, b in l)
    os.makedirs(os.path.join(out, 'e'), exist_ok=True)
    for i, x in enumerate(sh):
        json.dump(x, open(os.path.join(out, 'e', '%03d.json' % i), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    # Words by first character. A reading that isn't the entry's first one counts for less, and so do longer words.
    H = {}
    for s, e in E.items():
        done = {}
        for n, f in [(0, k[0]) for k in e[1]] + [(0 if not i else 1, x[0]) for i, x in enumerate(e[2])]:
            h = hira(f)
            if len(h) < 2: continue
            v = P[s] - .035 * (len(h) - 2) - .25 * n
            if v > done.get(h[0], (-9,))[0]: done[h[0]] = (v, h)
        for c, x in done.items(): H.setdefault(c, []).append(x)
    os.makedirs(os.path.join(out, 'o'), exist_ok=True)
    for i in range(ON):
        json.dump({c: ' '.join(dict.fromkeys(h for v, h in sorted(l, key=lambda x: (-x[0], x[1]))[:30])) for c, l in sorted(H.items()) if fnv(c) % ON == i},
                  open(os.path.join(out, 'o', '%02d.json' % i), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    L, last = [], 0
    for s in sorted(E):
        e = E[s]
        L.append(b36(s - last, 1) + 'ABCDEFGHIJ'[min(9, int(P[s] * 10))] + ' '.join(dict.fromkeys(hira(x[0]).replace(' ', '') for x in e[1] + e[2])))
        last = s
    open(os.path.join(out, 'forms.txt'), 'w', encoding='utf-8').write('\n'.join(L))
    print(len(E), 'entries,', len(T), 'English words')

if __name__ == '__main__':
    main(sys.argv[1])
