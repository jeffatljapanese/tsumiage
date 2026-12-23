# Builds dict/jiten.json: Jiten's frequency rank for JMdict entries, shown on the dictionary card ("#1,758").
# Source: Jiten's overall frequency list (https://jiten.moe/frequency-dictionaries, Yomitan download, data under
# CC BY-SA 4.0), counted over anime, drama, film, novels, visual novels, games, manga and more. Jiten ranks a word as
# written (kanji spelling + reading, or the kana word), so an entry gets the best rank among its spellings, and two
# entries written the same way share a number. Ranks for kana-written use (marked ㋕) are left out. Kept up to rank 100,000.
# The mining rules don't use this file; they go by freq.json.
# Usage: python3 tools/jiten_freq.py path/to/jiten-yomitan.zip
import glob, json, os, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAP = 100000


def main(zpath):
    z = zipfile.ZipFile(zpath)
    rev = json.loads(z.read('index.json')).get('revision', '')
    kr, kn = {}, {}
    for name in z.namelist():
        if not name.startswith('term_meta_bank'):
            continue
        for term, kind, d in json.loads(z.read(name)):
            if kind != 'freq':
                continue
            if 'reading' in d:
                f = d['frequency']
                if '㋕' in str(f.get('displayValue', '')):
                    continue
                k = (term, d['reading'])
                kr[k] = min(f['value'], kr.get(k, 1 << 30))
            else:
                kn[term] = min(d['value'], kn.get(term, 1 << 30))
    rank = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'dict', 'b', '*.json'))):
        for e in json.load(open(f, encoding='utf-8')):
            if e[0] in rank:
                continue
            ks, rs = [k[0] for k in e[1]], [r[0] for r in e[2]]
            vals = [kr[(k, r)] for k in ks for r in rs if (k, r) in kr] if ks else [kn[r] for r in rs if r in kn]
            if vals and min(vals) <= CAP:
                rank[e[0]] = min(vals)
    order = sorted(rank, key=lambda s: (rank[s], s))
    d, prev = [], 0
    for s in order:
        d.append(rank[s] - prev)
        prev = rank[s]
    out = {'about': 'Frequency ranks from Jiten (jiten.moe, ' + rev + ', CC BY-SA 4.0) for JMdict entries (CC BY-SA 4.0). '
                    'r: entry ids, most frequent first. d: each rank minus the one before it.',
           'r': order, 'd': d}
    json.dump(out, open(os.path.join(ROOT, 'dict', 'jiten.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    print('ranked', len(order), 'entries, top rank kept', CAP, 'revision', rev)


if __name__ == '__main__':
    main(sys.argv[1])
