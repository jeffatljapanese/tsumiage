# Builds dict/jiten.json: Jiten's frequency rank for JMdict entries, shown on the dictionary card ("#1,758").
# Source: Jiten's overall frequency list (https://jiten.moe/frequency-dictionaries, Yomitan download, data under
# CC BY-SA 4.0), counted over anime, drama, film, novels, visual novels, games, manga and more. Jiten ranks a word as
# written (kanji spelling + reading, or the kana word), so an entry gets the best rank among its spellings, and two
# entries written the same way share a number. Ranks for kana-written use (marked ㋕) are kept apart (kr, kd, ki). Kept up to rank 100,000.
# The mining rules don't use this file; they go by freq.json.
#
# It also holds an estimated share for each spelling of a word ("About 60% 頑張る, ..."), worked out from the same list.
# Jiten's word pages show such shares. Its open source code (github.com/Sirush/Jiten, JitenHelper.cs) gives every spelling a score,
# ln(1 + times seen) x titles it's seen in, ranks the spellings by it, and shows each score as a part of the word's total. The list has
# the ranks but not the scores, so CURVE turns a rank back into a score. Its lowest ranks follow from the formula; the rest come from
# 13 words looked up on Jiten in December 2026. On 24 other words picked at random the shares were at most 1.3 points off Jiten's own.
# As the list grows the curve moves a little: check a few words again when the list is replaced.
# No share where the list can't tell (see shares below), or for a word outside the ranks kept.
# Usage: python3 tools/jiten_freq.py path/to/jiten-yomitan.zip
import glob, json, math, os, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAP = 100000
CURVE = [(15, 31938661), (106, 27212278), (131, 25664763), (204, 23654878), (436, 19681950), (844, 15478673), (1568, 11590257),
         (2432, 8956545), (5836, 4582113), (9298, 3008605), (10439, 2657818), (12814, 2149358), (19823, 1308334), (30198, 681537),
         (35765, 502620), (45304, 314376), (58786, 173302), (73196, 99613), (82362, 72693), (103816, 37103), (126241, 19493),
         (149813, 10959), (219072, 2833), (300114, 727), (367302, 220), (417071, 69)]
# What a rough い-adjective ends in: すげ for すごい, たけ for たかい.
ROUGH = {'け': 'かこ', 'げ': 'がご', 'せ': 'さそ', 'て': 'たと', 'で': 'だど', 'ね': 'なの', 'べ': 'ばぼ', 'め': 'まも', 'れ': 'らろ', 'え': 'よわあ'}


def score(rank):
    i = max(1, min(len(CURVE) - 1, next((n for n, c in enumerate(CURVE) if c[0] >= rank), len(CURVE) - 1)))
    (a, b), (c, d) = CURVE[i - 1], CURVE[i]
    return math.exp(math.log(b) + (math.log(rank) - math.log(a)) / (math.log(c) - math.log(a)) * (math.log(d) - math.log(b)))


def hira(s):
    return ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)


def shares(entries, kr, kk, kn, rank):
    """Entry id -> {index of the spelling (kanji forms first, then readings): its part of the word, 0 to 1}.
    kr: (kanji, reading) -> rank of the kanji spelling. kk: the same key -> rank of that word written in that kana. kn: kana -> best rank."""
    forms, holds, use, taken, adj = {}, {}, {}, {}, {}
    for (k, r), v in kk.items():
        taken.setdefault(r, set()).add(v)
    for e in entries:
        ks, rs = [k[0] for k in e[1]], [r[0] for r in e[2]]
        f = {}
        # A reading that Jiten counts as another word (朝 あした beside 朝 あさ) is left out: its kanji has a rank of its own there.
        lead = {k: next((kr[(k, r)] for r in rs if (k, r) in kr), 0) for k in ks}
        away = {r for r in rs for k in ks if (k, r) in kr and kr[(k, r)] != lead[k]}
        for k in ks:
            f[k] = {lead[k]} if lead[k] else set()
            for r in rs:
                if r not in away:
                    holds.setdefault((k, r), []).append(e)
        if ks:
            for r in rs:
                f[r] = {kk[(k, r)] for k in ks if (k, r) in kk} if r not in away else set()
        else:
            # A kana word: its rank, unless that rank is a kanji word written in kana.
            for r in rs:
                f[r] = {kn[r]} if r in kn and kn[r] not in taken.get(r, ()) else set()
        forms[e[0]] = f = {w: v for w, v in f.items() if v}
        for w, v in f.items():
            use.setdefault(w, []).append((e[0], min(v)))
        if any('adj-i' in s[0].split(',') for s in e[3]) and e[0] in rank:
            for r in rs:
                if r.endswith('い'):
                    adj[hira(r)] = max(adj.get(hira(r), 0), score(rank[e[0]]))
    raw, out, why, rough = {}, {}, {}, set()
    for e in entries:
        f = forms[e[0]]
        if e[1] and len(f) > 1:
            t = {w: score(min(v)) for w, v in f.items()}
            raw[e[0]] = {w: v / sum(t.values()) for w, v in t.items()}
    com = lambda e, k, r: any(x[0] == k and x[1] for x in e[1]) and any(x[0] == r and x[1] for x in e[2])
    for e in entries:
        p = raw.get(e[0])
        if not p or e[0] not in rank:
            continue
        f, bad = forms[e[0]], ''
        rivals = lambda w: [v for i, v in use[w] if i != e[0] and v < min(f[w])]
        top = max(p, key=p.get)
        # The list has one word for two entries (or the other way round): keep it for the common one, or for both when they agree.
        if any(len(v) > 1 for v in f.values()):
            bad = 'mixed'
        for k in [x[0] for x in e[1]]:
            for r in [x[0] for x in e[2]]:
                for o in holds.get((k, r), ()):
                    if o is e or k not in f or bad:
                        continue
                    q, mine, its = raw.get(o[0], {}), com(e, k, r), com(o, k, r)
                    if its > mine or its == mine and any(abs(p.get(w, 0) - q.get(w, 0)) > .1 for w in {*p, *q}):
                        bad = 'two entries'
        # A main kanji that is mostly another word (家 is いえ far more often than うち): text can't show which reading was meant.
        for n, k in enumerate(e[1]):
            if k[0] in f and (n == 0 or p[k[0]] > .1) and rivals(k[0]):
                bad = bad or 'shared kanji'
        # Mostly kana, but a more frequent word is written the same way (いる: 居る, 要る).
        if p[top] > .5 and top not in [k[0] for k in e[1]]:
            if rivals(top):
                bad = bad or 'shared kana'
            # Rough speech that Jiten counts under another word (すげ, short for すげえ, goes to 菅, sedge).
            h = hira(top)
            if len(h) > 1 and any(adj.get(h[:-1] + c + 'い', 0) > score(min(f[top])) for c in ROUGH.get(h[-1], '')):
                bad = bad or 'rough speech'
                rough.add(e[0])
        why[bad] = why.get(bad, 0) + 1
        if not bad:
            ws = [x[0] for x in e[1]] + [x[0] for x in e[2]]
            out[e[0]] = {ws.index(w): v for w, v in p.items()}
    return out, why, rough


def kana_ranks(entries, kr, kk, kn):
    """(rank, entry id, which reading) for words that have kanji but are written in kana, up to CAP. A card titled in kana shows this
    number, since the kanji's would be wrong for it (ありがとう is #178, 有難う #47,387)."""
    out, taken, alone = [], {}, {}
    for (k, r), v in kk.items():
        taken.setdefault(r, set()).add(v)
    for e in entries:
        ks, rs = [k[0] for k in e[1]], [r[0] for r in e[2]]
        uk = 'uk' in e[3][0][1].split(',')
        lead = {k: next((kr[(k, r)] for r in rs if (k, r) in kr), 0) for k in ks}
        for n, r in enumerate(rs):
            if not ks:
                alone.setdefault(r, []).append(None)
            elif any((k, r) in kr and kr[(k, r)] != lead[k] for k in ks):
                continue  # counted as another word, see shares
            elif any((k, r) in kk for k in ks):
                v = min(kk[(k, r)] for k in ks if (k, r) in kk)
                if v <= CAP:
                    out.append((v, e[0], n))
            elif uk and r in kn and kn[r] <= CAP and kn[r] not in taken.get(r, ()):
                alone.setdefault(r, []).append((kn[r], e[0], n))
    # Kanji never seen, so the list names only the kana (ぶつかる). Only when it can't be another entry.
    return sorted(out + [v[0] for v in alone.values() if len(v) == 1 and v[0]])


def pack(p):
    """Up to three spellings, most used first, two characters each: which one, and its share in steps of 5% (k: 97.5% and up)."""
    d = '0123456789abcdefghijklmnopqrstuvwxyz'
    l = [(i, int(v * 20 + .5)) for i, v in sorted(p.items(), key=lambda x: (-x[1], x[0])) if i < 36]
    top = [x for x in l if x[1]][:3]
    return ''.join(d[i] + d[v] for i, v in top)


def main(zpath):
    z = zipfile.ZipFile(zpath)
    rev = json.loads(z.read('index.json')).get('revision', '')
    kr, kn, kk = {}, {}, {}
    for name in z.namelist():
        if not name.startswith('term_meta_bank'):
            continue
        for term, kind, d in json.loads(z.read(name)):
            if kind != 'freq':
                continue
            if 'reading' in d:
                f = d['frequency']
                k = (term, d['reading'])
                if '㋕' in str(f.get('displayValue', '')):
                    kk[k] = min(f['value'], kk.get(k, 1 << 30))
                    continue
                kr[k] = min(f['value'], kr.get(k, 1 << 30))
            else:
                kn[term] = min(d['value'], kn.get(term, 1 << 30))
    rank, entries, seen = {}, [], set()
    for f in sorted(glob.glob(os.path.join(ROOT, 'dict', 'b', '*.json'))):
        for e in json.load(open(f, encoding='utf-8')):
            if e[0] in seen:
                continue
            seen.add(e[0])
            entries.append(e)
            ks, rs = [k[0] for k in e[1]], [r[0] for r in e[2]]
            vals = [kr[(k, r)] for k in ks for r in rs if (k, r) in kr] if ks else [kn[r] for r in rs if r in kn]
            if vals and min(vals) <= CAP:
                rank[e[0]] = min(vals)
    order = sorted(rank, key=lambda s: (rank[s], s))
    sh, why, rough = shares(entries, kr, kk, kn, rank)
    ka = [x for x in kana_ranks(entries, kr, kk, kn) if x[1] not in rough]
    d, prev = [], 0
    for s in order:
        d.append(rank[s] - prev)
        prev = rank[s]
    kd, prev = [], 0
    for x in ka:
        kd.append(x[0] - prev)
        prev = x[0]
    out = {'about': 'Frequency ranks from Jiten (jiten.moe, ' + rev + ', CC BY-SA 4.0) for JMdict entries (CC BY-SA 4.0). '
                    'r: entry ids, most frequent first. d: each rank minus the one before it. '
                    's: estimated share of each spelling, one item for each id, see pack in tools/jiten_freq.py. '
                    'kr, kd: the same as r and d for words with kanji when written in kana, and ki: which reading (base 36).',
           'r': order, 'd': d, 's': ','.join(pack(sh[s]) if s in sh else '' for s in order),
           'kr': [x[1] for x in ka], 'kd': kd, 'ki': ''.join('0123456789abcdefghijklmnopqrstuvwxyz'[min(x[2], 35)] for x in ka)}
    json.dump(out, open(os.path.join(ROOT, 'dict', 'jiten.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    print('ranked', len(order), 'entries, top rank kept', CAP, 'revision', rev)
    print('kana spellings ranked:', len(ka), 'left out as rough speech:', len(rough))
    print('shares:', len(sh), 'left out:', {k: v for k, v in why.items() if k})


if __name__ == '__main__':
    main(sys.argv[1])
