# Builds dict/jmnames.json, the common Japanese names and their usual readings, for src/names.js.
# Names, readings and kinds are JMnedict's (EDRDG, Creative Commons Attribution-ShareAlike 4.0, https://www.edrdg.org/edrdg/licence.html). JMnedict doesn't say how
# common a name is, so that comes from:
#  - JMnedict's own list of people: about 50,000 full names with a reading, cut into surname and given name where only one cut fits. How many of
#    them have a name, and with which reading, puts readings in order (上田 is うえだ for 91 of 91, 河野 こうの for 48 and かわの for 11).
#  - IPADIC's name and place lists (mecab-ipadic, see dict/names-LICENSE.txt), whose word costs come from how often a name is met in text.
#  - wordfreq's Japanese list (CC BY-SA 4.0).
# A name is in when a person in that list has it, or there's a train station called that, or IPADIC and wordfreq both have it, or wordfreq has it and it's no JMdict word, or JMnedict gives
# it three or more readings as a given name (陽葵: newer names are in no frequency list), or it was among the ten most given names of a year (tools/names/babies.txt).
# How likely a spelling is to be a name at all (上田 nearly always, 森 now and then, 光 hardly ever) is worked out from the same numbers and from
# tools/names/counts.txt: how often it was a name in the text the weights were learned from.
# Usage: python3 tools/jmnames.py REPO JMnedict.xml.gz|jamdict.db FOLDER_WITH_IPADICS_CSV_FILES   (needs: pip install wordfreq mecab-python3 ipadic)
import collections, csv, glob, gzip, json, math, re, sqlite3, sys
import xml.etree.ElementTree as ET
repo, src, ipa = sys.argv[1:4]
here = repo + '/tools/names/'
hira = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
group = lambda rows: (lambda d: [d[a].append(b) for a, b in rows] and d or d)(collections.defaultdict(list))

def jmnedict():
    """(kanji spellings, readings, types, first gloss) of each entry, and the date of the file."""
    if src.endswith('.db'):  # the copy in the jamdict-data package
        c = sqlite3.connect(src); g = lambda q: c.execute(q).fetchall()
        K, R = (group(g('select idseq,text from %s order by ID' % t)) for t in ('NEKanji', 'NEKana'))
        ty, gl = (group(g('select tid,text from %s' % t)) for t in ('NETransType', 'NETransGloss')); T, G = collections.defaultdict(list), collections.defaultdict(list)
        for i, s in g('select ID,idseq from NETranslation'): T[s] += ty.get(i, []); G[s] += gl.get(i, [])
        return [(K.get(s, []), R.get(s, []), set(T[s]), (G[s] or [''])[0]) for s in T], dict(g('select key,value from meta')).get('jmnedict.date', '')
    raw = gzip.open(src).read().decode('utf-8'); made = re.search(r'JMnedict created: (\d{4}-\d{2}-\d{2})', raw)
    raw = re.sub(r'<!DOCTYPE.*?\]>', '', re.sub(r'&([\w-]+);', lambda m: m.group(0) if m.group(1) in ('amp', 'lt', 'gt', 'quot', 'apos') else m.group(1), raw), flags=re.S)
    return [([x.text for x in e.iter('keb')], [x.text for x in e.iter('reb')], {x.text for x in e.iter('name_type')}, (e.findtext('trans/trans_det') or '')) for e in ET.fromstring(raw).iter('entry')], made.group(1) if made else ''

N, made = jmnedict()
KJ = re.compile('^[\u3400-\u9fff々ヶケノツ]+$'); HAN = re.compile('[\u3400-\u9fff]'); KK = re.compile('^[ァ-ヺー]{2,}$'); GIV = {'given', 'fem', 'masc'}
# ----- people: how many have each surname and given name, by reading -----
sur, giv = collections.defaultdict(set), collections.defaultdict(set)
for K, R, T, _ in N:
    for k in K:
        if T & {'surname', 'unclass'}: sur[k].update(map(hira, R))
        if T & (GIV | {'unclass'}): giv[k].update(map(hira, R))
cs, cg, people = collections.Counter(), collections.Counter(), 0
for K, R, T, _ in N:
    if 'person' not in T or not K or not R or not re.fullmatch('[\u3400-\u9fff々ヶぁ-ゖァ-ヺー]+', K[0]): continue
    k, r = K[0], re.sub('[ ・]', '', hira(R[0]))
    c = {(k[:i], x, k[i:], r[len(x):]) for i in range(1, len(k)) for x in sur.get(k[:i], ()) if r.startswith(x) and r[len(x):] in giv.get(k[i:], ())}
    if len(c) == 1: a, x, b, y = c.pop(); cs[a, x] += 1; cg[b, y] += 1; people += 1
# ----- IPADIC, wordfreq and JMdict -----
ip = {}
for f in ('Noun.name.csv', 'Noun.place.csv'):
    for r in csv.reader(open(ipa + '/' + f, encoding='utf8')):
        q = 'p' if 'place' in f else 's' if r[7] == '姓' else 'g'; key = (r[0], hira(r[11]), q); ip[key] = min(int(r[3]), ip.get(key, 99999))
import wordfreq
freq = wordfreq.get_frequency_dict('ja'); zipf = lambda w: round(math.log10(freq[w]) + 9, 2) if w in freq else 0
j = json.load(open(repo + '/dict/jiten.json')); n = 0; rank = {}
for s, d in zip(j['r'], j['d']): n += d; rank[s] = n
word, place = {}, collections.defaultdict(set)
for f in glob.glob(repo + '/dict/b/*.json'):
    for e in json.load(open(f)):
        for k in [x[0] for x in e[1] + e[2]]:
            word[k] = min(word.get(k, 10**6), rank.get(e[0], 10**6))
            if re.match('[A-ZŌŪĀ]', e[3][0][2]): place[k].update(hira(r[0]) for r in e[2])  # 東京 is in JMdict as Tokyo already
baby = {l.split()[0]: l.split()[1:] for l in open(here + 'babies.txt', encoding='utf8') if l[0] != '#'}
# ----- which names, with which readings -----
said = collections.Counter()  # how many people have a given name read this way, however it's written: settles a tie
for (_, r), c in cg.items(): said[r] += c
W = collections.defaultdict(dict); stations = {k[:-1] for K, _, T, _ in N if 'station' in T for k in K if k[-1] == '駅'}
for K, R, T, g in N:
    k = {q for q, t in (('s', {'surname'}), ('g', GIV), ('u', {'unclass'}), ('p', {'place', 'station'})) if T & t}
    if not k: continue
    for w in (K or R):
        if KJ.match(w) and HAN.search(w): rs = R
        elif KK.match(w): rs = [w]
        else: continue
        if len(w) < 8:
            for r in rs: o = W[w].setdefault(r if KK.match(w) else hira(r), [set(), g]); o[0] |= k
L = {}
for w, x in W.items():
    kj, z = bool(HAN.search(w)), zipf(w)
    if not kj and w in word: continue  # a katakana word JMdict has stays that word
    S, V = sum(cs[w, r] for r in x), sum(cg[w, r] for r in x); I = {q: any((w, hira(r), q) in ip for r in x) for q in 'sgp'}; kinds = {q: any(q in k for k, _ in x.values()) for q in 'sgup'}; ok = set()
    if kj:
        if S or I['s'] and z: ok.add('s')
        if V or I['g'] and z: ok.add('g')
        if I['p'] and z >= 2 or w in stations and w not in word and kinds['p']: ok.add('p')
        if not ok and len(w) > 1 and w not in word and (z >= 2.2 and any(kinds[q] for q in 'sgu') or sum('g' in k for k, _ in x.values()) >= 3): ok.add('g' if kinds['g'] or kinds['u'] else 's')
    else:
        if (I['s'] or I['g']) and z >= 2 or z >= 2.7 and any(kinds[q] for q in 'sgu'): ok.add('g')
        if I['p'] and z >= 2 or z >= 2.7 and kinds['p']: ok.add('p')
    if w in baby: ok.add('g')
    if not ok: continue
    q = {'s': {}, 'g': {}, 'p': {}}
    for r, (k, g) in x.items():
        h = hira(r); c = lambda t, base, div: .5 + max(0, (base - ip[w, h, t]) / div) if (w, h, t) in ip else 0
        if 's' in ok and ('s' in k or cs[w, r]): q['s'][r] = cs[w, r] + c('s', 9000, 1500)
        if 'g' in ok and (k & {'g', 'u'} or cg[w, r]): q['g'][r] = cg[w, r] + c('g', 9000, 1500)
        if 'p' in ok and 'p' in k and h not in place.get(w, ()): q['p'][r] = c('p', 11000, 1000)
    top = max(q['g'].values(), default=0)
    for i, r in enumerate(baby.get(w, ())): q['g'][r] = top * (1.1 - i / 10) + 1 - i / 10
    # The usual readings of each kind: those at least a tenth as common as the most common one (a third for places), at most three. All of them when nothing says which.
    m = collections.defaultdict(lambda: [0, 0])
    for i, t in enumerate('sgp'):
        top = max(q[t].values(), default=0)
        for r, v in sorted(q[t].items(), key=lambda a: (-a[1], -said[a[0]], a[0]))[:3 if top else 5]:
            if v >= top * (.34 if t == 'p' else .1): m[r][0] |= 1 << i; m[r][1] += v
    if m: L[w] = dict(r=sorted(((r, a, v) for r, (a, v) in m.items()), key=lambda a: (-a[2], -said[a[0]], a[0])), s=S, v=V, z=z, I=I, j=word.get(w) if kj else None, g=next(iter(x.values()))[1])
# ----- how likely each spelling is a name -----
P = json.load(open(here + 'prior.json')); cnt = {a: (int(b), int(c)) for a, b, c in (l.split() for l in open(here + 'counts.txt', encoding='utf8'))}
def prior(w):
    # 神戸 is in JMdict as the city こうべ. As a surname it's read かんべ, so it has to look like one.
    e = L[w]; far = 4 if place.get(w) and e['r'][0][0] not in place[w] else 0; kj = bool(HAN.search(w)); r = e['j']; s, v, one = math.log1p(e['s']), math.log1p(e['v']), len(w) == 1
    f = [1, s, v, e['z'], one, len(w) == 2, len(w) >= 4, not kj, r is not None, (math.log10(r) if r and r < 10**6 else 6) if r is not None else 0, e['I']['s'], e['I']['g'], e['I']['p'], s * one, v * one, e['z'] * (r is not None)]
    p = 1 / (1 + math.exp(-sum((a - m) / d * t for a, m, d, t in zip(f, P['mu'], P['sd'], P['t']))))
    a, b = cnt.get(w, (0, 0)); a = min(a, 3 * math.sqrt(a + 1))
    # A name given to many children now counts for more than old novels say (蒼, 蓮).
    return max(-3 if w in baby else -6, min(5.66, math.log((a + 4 * p) / (b + 4 * (1 - p)) + 1e-9)) - far)
D36 = '0123456789abcdefghijklmnopqrstuvwxyz'
out = [w + D36[round((prior(w) + 6) * 3)] + (''.join('%d%s' % (a, r) for r, a, _ in e['r']) if HAN.search(w) else '%d=%s' % (e['r'][0][1], e['g'])) for w, e in sorted(L.items())]
# ----- people -----
# Every full name JMnedict has, by surname, so a known person is found whole and read their own way (宮崎駿 is みやざき はやお, though 駿 is しゅん for most). A line is a surname, ':' and its
# reading where that isn't the usual one, then the given names, each with '=' and its reading where that isn't the usual one. Where two people share a name, the more usual reading is kept.
def usual(w, bit): return next((hira(r) for r, a, _ in L[w]['r'] if a & bit), '') if w in L else ''
who = collections.defaultdict(set); TITLE = re.compile('(天皇|上皇|法皇|皇后|親王|皇子|皇女|太子|大師|法師|上人|入道|院|尼|^.姫)$')
for K, R, T, _ in N:
    if 'person' not in T: continue
    for k in K:
        if len(k) < 2 or len(k) > 9 or not re.fullmatch('[\u3400-\u9fff々ヶぁ-ゖァ-ヺー]+', k) or not HAN.search(k): continue
        for r in (re.sub('[ ・]', '', hira(r)) for r in R):
            if len(k) > 1 and TITLE.search(k): who[k].add(('', '', k, r)); continue  # 清寧天皇 has no surname
            cut = [(k[:i], x, k[i:], r[len(x):]) for i in range(1, len(k)) for x in sur.get(k[:i], ()) if r.startswith(x) and len(r) > len(x)]
            # A given name that no list has (北条時頼) is taken after the longest surname that fits. One in kana is its own reading.
            best = [c for c in cut if c[3] in giv.get(c[2], ()) or hira(c[2]) == c[3]] or [c for c in cut if HAN.match(c[2]) and len(c[0]) == max(len(x[0]) for x in cut) and cs[c[0], c[1]]]
            # One part read in a way that no list has (洞口孝治, はらぐち): what's left beside the other part's reading.
            best = best or [(k[:i], r[:-len(y)], k[i:], y) for i in range(1, len(k)) if k[:i] in sur for y in giv.get(k[i:], ()) if r.endswith(y) and len(r) > len(y)] \
                or [(k[:i], x, k[i:], r[len(x):]) for i in range(1, len(k)) for x in sur.get(k[:i], ()) if r.startswith(x) and len(r) > len(x)]
            # No surname at all (清寧天皇): the whole name as one.
            who[k].update(best or ([('', '', k, r)] if len(k) > 2 else []))
by = collections.defaultdict(list)
for k, c in sorted(who.items()):
    if not c: continue
    a, x, b, y = min(c, key=lambda c: (-(c[1] == usual(c[0], 1)) - (c[3] == usual(c[2], 2)), -cs[c[0], c[1]] - cg[c[2], c[3]], abs(len(c[0]) - 2), c))
    by[a, '' if x in ('', usual(a, 1), hira(a)) else x].append(b + ('' if y == (usual(b, 2) or hira(b)) else '=' + y))
folk = '\n'.join(a + (':' + x if x else '') + ' ' + ' '.join(g) for (a, x), g in sorted(by.items()))
json.dump({'v': 3, 'jmnedict': made, 'about': 'Common names from JMnedict (EDRDG, CC BY-SA 4.0), see README.md. Made by tools/jmnames.py.', 'n': '\n'.join(out), 'f': folk}, open(repo + '/dict/jmnames.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(sum(map(len, by.values())), 'full names,', people, 'people counted,', len(L), 'names, JMnedict of', made)
