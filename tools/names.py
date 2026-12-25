# Builds dict/names.json: dictionary words that are also surnames, given names or place names, for "Words to know first" (src/first.js).
# Source: the name and place lists of IPADIC (Noun.name.csv and Noun.place.csv, e.g. from npm's mecab-ipadic-seed), kept only where the spelling
# is also a JMdict word ranked in Jiten's top 50,000, since no other word is ever offered there.
# n: words that can be a name, so they're left out when a book uses them like one. a: words that in a story are nearly always a name.
# Usage: python3 -I tools/names.py REPO FOLDER_WITH_THE_CSV_FILES
import csv, glob, json, re, sys
repo, src = sys.argv[1:3]
A = '''伊達 甲斐 小川 山中 清水 平野 千葉 神戸 福岡 鎌倉 青山 長崎 山下 山本 小島 小山 小竹 奈良 長野 福島 秋田 山口 石川 高山 川崎 石橋 岡山 山形 山梨 中島 伊豆 伊勢 伊賀 加賀
大和 武蔵 熊本 鹿児島 宮城 宮崎 茨城 富山 馬場 三国 隼人 源氏 平家 出雲 水戸 新田 真田 瀬戸 大宮 遠山 目黒 上田 三次 青木 青柳 望月 島田 土佐 小松 松山 本郷 千代 近江 八重 名古屋 札幌
仙台 横浜 大阪 京都 東京 広島 新潟 静岡 埼玉 沖縄 高島 大島 麻布 三郎 日向 近衛 近藤 大川 氷室 小町 光子 千世 入江 内海 薬師 江戸 銀座 新橋 金沢 尾張 薩摩 信州 北条 竹内 森田'''.split()
kj = re.compile('^[\u3400-\u4dbf\u4e00-\u9fff々ヶ]+$')
names = set()
for f in ('Noun.name.csv', 'Noun.place.csv'):
    for r in csv.reader(open(src + '/' + f, encoding='utf8')):
        # Surnames, given names, and places. The place list has thousands of small ones, so a place counts only when it's a short name.
        if kj.match(r[0]) and (f == 'Noun.place.csv' and len(r[0]) < 4 or r[7] in ('姓', '名')): names.add(r[0])
j = json.load(open(repo + '/dict/jiten.json')); n = 0; rank = {}
for s, d in zip(j['r'], j['d']): n += d; rank[s] = n
words = {k[0] for f in glob.glob(repo + '/dict/b/*.json') for e in json.load(open(f)) if rank.get(e[0], 1e9) <= 50000 for k in e[1]}
a = sorted(set(A) & words); m = sorted((names & words) - set(a))
json.dump({'v': 1, 'about': 'Dictionary words that are also Japanese names or places, from IPADIC (see README.md). Made by tools/names.py.', 'a': ','.join(a), 'n': ','.join(m)},
          open(repo + '/dict/names.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(a), 'always,', len(m), 'maybe')
