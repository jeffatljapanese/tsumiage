# Builds dict/usedwith.json: for a noun, up to three phrases that use it with a particle and a verb or adjective (電話: 電話をかける, 電話に出る),
# for "Common phrases" on the back of a word card. Everything comes from files already here: the phrases are JMdict's own expression entries
# in b/, most frequent first by jiten.json (Jiten, CC BY-SA 4.0). Phrases outside Jiten's top 100,000 and ones JMdict marks as vulgar,
# slang, old or rare are left out, and so are ones longer than eight characters. Phrases with the same meaning are listed once. Only entry numbers are kept, so the words and meanings shown are the dictionary's.
# JMdict is the property of the Electronic Dictionary Research and Development Group, used under its licence (CC BY-SA 4.0);
# this file is shared under the same licence.
# Format: {"v":1,"n":{"<noun's entry id>":[phrase entry id, ...]}}
# Usage: python3 tools/usedwith.py dict (after tools/jiten_freq.py)
import collections, glob, json, re, sys

P = ('を', 'が', 'に', 'で', 'と')
END = re.compile(r'(^|,)(v1|v5|vk|vs|adj-i)')
SKIP = re.compile(r'(^|,)(vulg|X|derog|sl|m-sl|net-sl|arch|obs|obsc|rare|joc|male-sl|euph|poet|proverb)(,|$)')
# Meanings that don't belong on a study card, whatever the tags say.
NO = re.compile(r'drugs?\b|dope|private part|privates|genital|sexual|have sex|suicide|(hang|kill) oneself|masturbat|prostitut|erect', re.I)
hira = lambda s: ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s)

def entries(d):
    out = {}
    def walk(x):
        if isinstance(x, list):
            if len(x) > 3 and isinstance(x[0], int) and isinstance(x[3], list): out[x[0]] = x
            else:
                for y in x: walk(y)
        elif isinstance(x, dict):
            for y in x.values(): walk(y)
    for f in glob.glob(d + '/b/*.json'): walk(json.load(open(f, encoding='utf-8')))
    return out

def make(d):
    E = entries(d)
    rank = {s: i for i, s in enumerate(json.load(open(d + '/jiten.json', encoding='utf-8'))['r'])}
    noun = collections.defaultdict(set)
    for i, e in E.items():
        if any(re.search(r'(^|,)(n|n-t|n-adv|adj-na|vs)(,|$)', s[0]) for s in e[3]) and not any('exp' in s[0].split(',') for s in e[3][:1]):
            # Only its usual spellings: 笠に着る is no phrase for 傘, though JMdict lists 笠 as another way to write it.
            for q, k in enumerate(e[1] or [[r[0], r[1]] for r in e[2]]):
                if q and not k[1]: continue
                for r in e[2]: noun[k[0], hira(r[0])].add(i)
    by = collections.defaultdict(set)
    for i, e in E.items():
        s = e[3][0]
        if i not in rank or 'exp' not in s[0].split(',') or SKIP.search(s[1]) or not END.search(s[0]): continue
        if NO.search(' '.join(x[2] for x in e[3])): continue
        rs = [hira(r[0]) for r in e[2]]
        for k in [x[0] for x in e[1]] or [x[0] for x in e[2]]:
            if len(k) > 8: continue
            # The first particle after a noun that's read the same way in the phrase.
            for at in range(1, len(k) - 1):
                if k[at] not in P: continue
                hit = {n for r in rs for q in range(1, len(r) - 1) if r[q] == k[at] for n in noun.get((k[:at], r[:q]), ())}
                if hit:
                    for n in hit: by[n].add(i)
                    break
    out = {}
    for n, v in by.items():
        seen, l = set(), []
        for i in sorted(v, key=rank.get):
            g = re.sub(r'\(.*?\)', '', E[i][3][0][2].split(';')[0]).strip()
            if g not in seen: seen.add(g); l.append(i)
        out[n] = l[:3]
    return E, rank, out, by

if __name__ == '__main__':
    d = sys.argv[1]
    _, _, n, _ = make(d)
    json.dump({'v': 1, 'n': {str(k): n[k] for k in sorted(n)}}, open(d + '/usedwith.json', 'w'), separators=(',', ':'))
    print(len(n), 'nouns')
