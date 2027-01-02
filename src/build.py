import json
# Builds index.html from the pieces in src/. Run from the repo root: python3 src/build.py
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import glob, html as H, re
# The guides in guides/*.md, as {id, title, minutes, html}. Markdown used there: # title, ## heading, - and 1. lists, **bold**. Japanese gets lang="ja".
def guides():
    out = []
    for id, f in zip(['srs', 'kanji', 'daily', 'mind', 'listen', 'read', 'mine', 'speak'], sorted(glob.glob('guides/*.md'))):
        t = open(f, encoding='utf-8').read().strip().split('\n')
        h, op = '', ''
        for l in t[1:]:
            # A line indented under a list item is a list of its own inside that item.
            if op and re.match(r'  +- ', l) and h.endswith('</li>'):
                s = '<li>' + re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', H.escape(l.strip()[2:], quote=False)) + '</li>'
                h = h[:-10] + s + '</ul></li>' if h.endswith('</ul></li>') else h[:-5] + '<ul>' + s + '</ul></li>'
                continue
            l = l.strip()
            m = re.match(r'(- |(\d+)\. )', l)
            k = '' if not m else 'ul' if l[0] == '-' else 'ol'
            if op and k != op:
                h += '</%s>' % op
                op = ''
            x = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', H.escape(l[m.end():] if m else l, quote=False))
            if k and not op:
                h += '<ol start="%s">' % m.group(2) if k == 'ol' and m.group(2) != '1' else '<%s>' % k
                op = k
            if k: h += '<li>' + x + '</li>'
            elif l.startswith('## '): h += '<h4>' + x[3:] + '</h4>'
            elif l: h += '<p>' + x + '</p>'
        if op: h += '</%s>' % op
        # [words](https://address) is a link, opened in a new tab like the app's other links out.
        h = re.sub(r'\[([^\]]+)\]\((https://[^)\s"]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', h)
        h = re.sub(r'[\u3005-\u30ff\u3400-\u9fff\u6c35\u5f73〜]+[。、]?', lambda m: '<span lang="ja">' + m.group(0) + '</span>', h)
        out.append({'id': id, 't': t[0][2:], 'm': max(1, round(len(re.sub(r'[#*]', '', ' '.join(t)).split()) / 150)), 'h': h})
    return out
# The reading websites, from the extension's own list (READ in extension/scripts.js), for outtimer.js.
def reads():
    s = open('../extension/scripts.js', encoding='utf-8').read()
    look = re.findall(r"'([^']+)'", re.search(r'const LOOK = \[(.*?)\];', s).group(1))
    a = [re.sub(r'/.*$', '', re.sub(r'^https://(\*\.)?', '', x)) for x in look[:int(re.search(r'READ = LOOK\.slice\(0, (\d+)\)', s).group(1))]]
    return json.dumps(a)
m = open('main.js').read().replace('/*SYNC*/', open('sync.js').read() + open('fixset.js').read() + open('share.js').read() + open('board.js').read() + open('door.js').read()).replace('/*IMPORTS*/', open('imports.js').read()).replace('/*LIBRARY*/', open('motion.js').read() + open('library.js').read() + open('reader.js').read() + open('manga.js').read() + open('readtab.js').read() + open('clib.js').read() + open('savedrive.js').read() + open('remove.js').read() + open('finvol.js').read() + open('addhere.js').read() + open('immersion.js').read().replace('__CATALOG__', json.dumps(json.load(open('catalog.json')), ensure_ascii=False, separators=(',', ':'))) + open('lookup.js').read() + open('find.js').read() + open('kanji.js').read() + open('starter.js').read() + open('srs.js').read() + open('cards.js').read() + open('srsplus.js').read() + open('wordlist.js').read() + open('ext.js').read() + open('mine.js').read() + 'const SPDATA=' + json.dumps(open('split.txt').read().split('\n')[:2], ensure_ascii=False, separators=(',', ':')) + ';\n' + open('split.js').read() + open('names.js').read() + open('sents.js').read() + open('spot.js').read() + open('clip.js').read() + open('words.js').read() + open('met.js').read() + open('cover.js').read() + open('first.js').read() + open('kvg.js').read() + open('kana.js').read() + open('kanawrite.js').read() + open('shadow.js').read() + open('dictmic.js').read() + open('sayit.js').read() + open('gdrills.js').read() + open('jingle.js').read() + open('grammar.js').read() + open('badgeart.js').read() + open('badges.js').read() + open('callout.js').read() + open('ending.js').read() + open('genki.js').read() + open('mkv.js').read() + open('scene.js').read() + open('game.js').read() + open('quick.js').read() + open('sessions.js').read() + open('steam.js').read() + open('insights.js').read() + open('recappic.js').read() + open('wrapped.js').read() + open('finlist.js').read() + open('tour.js').read() + open('classup.js').read() + 'const GDT=' + json.dumps(guides(), ensure_ascii=False, separators=(',', ':')) + ';\n' + open('guides.js').read() + open('outtimer.js').read().replace('__READS__', reads()) + open('back.js').read() + open('reopen.js').read())
charts = ''.join(open(f + '.js').read() for f in ['months', 'nice', 'draw', 'extra', 'speed'])
import re
P = ':is(html[data-theme=day],html[data-theme=night],html[data-theme=paper],html[data-theme=pnight],html[data-theme=cday])'
def scope(css):
    # Prefix every selector so the themed looks apply only to City pop, Paper and Classic day. Classic night uses the base styles alone.
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    def sel(m):
        out = []
        for x in m.group(1).split(','):
            x = x.strip()
            if x.startswith('html[data-theme='): out.append(x)
            elif x.startswith('html[data-theme]'): out.append(P + x[len('html[data-theme]'):])
            else: out.append(P + ' ' + x)
        return ','.join(out) + '{'
    return re.sub(r'(?:(?<=[{}])|^)\s*([^@{}\s][^{}]*?)\{', sel, css)
html = open('head.html').read().replace('/*THEME*/', scope(open('theme.css').read())) + open('body.html').read() + '<script>\n' + m.replace('/*CHARTS*/', charts) + '</script>\n</body>\n</html>\n'
# The release number from sw.js, shown where a user may need to tell which version they have.
html = html.replace('__APPV__', re.search(r"VERSION = 'ts-[0-9-]+?-(\d+)'", open('../sw.js').read()).group(1))
open('../index.html', 'w').write(html)
print('index.html built,', len(html), 'bytes')
