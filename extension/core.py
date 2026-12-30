# Makes extension/core.js, the app's own word lookup, reader popup and kanji page, out of the files in src/, so the popup on web pages is the
# same code as the app's. Each piece is found by its name, with everything it uses, and what belongs to the rest of the app is left out: pop-top.js
# has its own version of those names, and EDIT lists the few places where the popup differs. A name that's missing or an edit that no
# longer fits stops this with an error, so a change in src/ can't break the extension without anyone noticing.
import json, os, re, sys
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
# In the order src/build.py puts them.
FILES = 'library reader lookup find kanji starter srs srsplus mine split names words cover kana shadow'.split()
ROOTS = '''dShow kjOpen dLookup dWord dPrefer dCut dSentence jnPrinted jnSee jnLoad mnTok mnSentences mnClass mnFreq jtFreq wcKind wcStat dSay vvLoad
 shToggleW shHasW sId srsSave srsAdd srsFind sFindK dBeside dPlace'''.split()
EDIT = [
    # The deck list, Edit card, Fix text and Translate stay in the app.
    ('dShow', "${dk.length?dkRow(dk,ad):''}", ''),
    ('dShow', """${c?`<button type="button" data-do="more" aria""", """${c&&k!=='bl'?`<button type="button" data-do="more" aria"""),
    ('dShow', """:'<button type="button" data-do="bl" title="Never color or review this word">Blacklist</button>'}</div>
        ${c&&more?""", """:c?'':'<button type="button" data-do="bl" title="Never color or review this word">Blacklist</button>'}</div>
        ${c&&more&&k!=='bl'?"""),
    ('dShow', """<button type="button" data-do="ed" title="Also suspends it, starts it over or deletes it">Edit card</button>${k==='bl'?'':'<button type="button" data-do="bl" title="Never color or review this word">Blacklist</button>'}""", '<button type="button" data-do="bl" title="Never color or review this word">Blacklist</button>'),
    # × closes all of it. A word opened from a kanji's page has a ‹ back to that page.
    ('dShow', "if(e.target.closest('.dlkx'))return dClose()", "if(e.target.closest('.dlkx'))return dictEnd()"),
    ('dShow', "el.className='dlk';", "el.className='dlk';const out=xOut;xOut=null;"),
    ('dShow', """${back.length?`<button type="button" class="dlbk" data-bk lang="en" aria-label="Back to ${esc(back[back.length-1].views[back[back.length-1].ix].w)}">‹</button>`:''}""",
     """${back.length||out?`<button type="button" class="dlbk" data-bk lang="en" aria-label="${back.length?'Back to '+esc(back[back.length-1].views[back[back.length-1].ix].w):'Back'}">‹</button>`:''}"""),
    ('dShow', "if(e.target.closest('[data-bk]'))return up();", "if(e.target.closest('[data-bk]'))return back.length?up():out&&out();"),
    ('dShow', "shWBtnSet(sw,shToggleW({w:v.w,r:v.r,m:dMeaning(v),seq:v.seq}))", "shWBtnSet(sw,xShadow({w:v.w,r:v.r,m:dMeaning(v),seq:v.seq}))"),
    ('dShow', "just=(await srsAdd({", "just=(await xAdd({"),
    ('kjOpen', """`<button type="button" id="kjCard">Edit kanji card</button><span class="mute small kjdk">Deck: ${esc(sDeckName(sDeckOfC(card)))}</span>`""", """`<span class="mute small">In your cards</span>`"""),
    # Sheets open and close at once on web pages: src/motion.js, the app's small movements, isn't in the extension.
    ('lsheet', "const down=s.isConnected?mvDown(s):null;if(down)down();", ''),
    ('lsheet', "mvUp(s);", ''),
    # The counts of words met in the app come over as numbers only.
    ('mnHint', "MN.w.get(e[0])||{id:e[0],n:0,", "{id:e[0],n:xMet.get(e[0])||0,"),
]

def chunks(t):
    out = []
    for l in t.split('\n'):
        if l and not l[0].isspace() and l[0] not in ')}]': out.append([l])
        elif out: out[-1].append(l)
    return ['\n'.join(c).rstrip() for c in out]

# The names a chunk declares. Several can stand in one const, or on one line.
def names(c):
    m = re.match(r'(?:async )?function\s+([\w$]+)', c)
    if m: return [m.group(1)]
    m = re.match(r'(?:const|let|var)\s+', c)
    if not m: return []
    out, d, i, exp = [], 0, m.end(), True
    while i < len(c):
        ch = c[i]
        if exp:
            m = re.match(r'\s*(?:\{[^}]*\}|([\w$]+))', c[i:])
            if m and m.group(1): out.append(m.group(1))
            i += m.end() if m else 1
            exp = False
            continue
        if ch in '\'"`':
            j = i + 1
            while j < len(c) and c[j] != ch: j += 2 if c[j] == '\\' else 1
            i = j
        elif ch == '/' and c[i - 1] in '=(,:!&|?[{;>' and re.match(r'/[^/*\s]', c[i:]):
            j, cls = i + 1, False
            while j < len(c) and (cls or c[j] != '/'):
                if c[j] == '\\': j += 1
                elif c[j] == '[': cls = True
                elif c[j] == ']': cls = False
                j += 1
            i = j
        elif ch in '([{': d += 1
        elif ch in ')]}': d -= 1
        elif ch == ',' and d == 0: exp = True
        elif d == 0 and ch in ';}':
            m = re.match(r'[;}]\s*(?:const|let|var)\s+', c[i:])
            f = re.match(r'[;}]\s*(?:async )?function\s+([\w$]+)', c[i:])
            if m: i += m.end(); exp = True; continue
            if f: out.append(f.group(1)); i += f.end(); continue
        i += 1
    return out

def make():
    order, decl = [], {}
    shim = {n for c in chunks(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pop-top.js'), encoding='utf-8').read()) for n in names(c)}
    for f in FILES:
        for c in chunks(open(os.path.join(SRC, f + '.js'), encoding='utf-8').read()):
            if c.startswith('//'): continue
            ns = names(re.sub(r'(?m)^\s*//[^\n]*$', '', c))
            if ns:
                order.append([f, ns, re.sub(r'\n\s*//[^\n]*(?=\n|$)', '', c)])
                for n in ns: decl.setdefault(n, len(order) - 1)
    need, todo = set(), list(ROOTS)
    for r in ROOTS:
        if r not in decl: sys.exit('core.py: %s is not in src/ any more' % r)
    for name, a, b in EDIT:
        o = order[decl[name]]
        if o[2].count(a) != 1: sys.exit('core.py: this edit of %s fits %d places in src/, not 1: %s' % (name, o[2].count(a), a[:90]))
        o[2] = o[2].replace(a, b)
    while todo:
        n = todo.pop()
        if n in shim or n not in decl or decl[n] in need: continue
        need.add(decl[n])
        todo += [x for x in re.findall(r'(?<![\w$.])(?:\.\.\.)?([A-Za-z_$][\w$]*)', re.sub(r'\.\.\.', ' ', order[decl[n]][2])) if x in decl]
    for k in need:
        both = [n for n in order[k][1] if n in shim]
        if both: sys.exit('core.py: %s stands in one line with names the popup needs (%s)' % (both, order[k][1]))
    return order, sorted(need)

def write(out):
    order, need = make()
    here = os.path.dirname(os.path.abspath(__file__))
    sp = open(os.path.join(SRC, 'split.txt'), encoding='utf-8').read().split('\n')[:2]
    js = ('// Made by extension/build.py from the app\'s own files in src/ (see core.py). Do not edit by hand.\n'
          '// Dictionary: JMdict, JMnedict and KANJIDIC2 (EDRDG), Creative Commons Attribution-ShareAlike 4.0.\n'
          + open(os.path.join(here, 'pop-top.js'), encoding='utf-8').read()
          + '\nconst SPDATA=' + json.dumps(sp, ensure_ascii=False, separators=(',', ':')) + ';\n'
          + '\n'.join(order[k][2] for k in need) + '\n')
    open(out, 'w', encoding='utf-8').write(js)
    return order, need

# Where the app puts its popup, for the frame on the page.
def place(out):
    order, _ = make()
    by = {n: o[2] for o in order for n in o[1]}
    open(out, 'w', encoding='utf-8').write('// Made by extension/build.py from src/words.js and src/lookup.js. Do not edit by hand.\nconst tsPlace=(()=>{\n'
        + '\n'.join(dict.fromkeys(by[n] for n in ('dBeside', 'dSee', 'dSeeAt', 'dPlace', 'dRoom'))) + '\nreturn{dPlace,dRoom}})();\n')

# How the app reads .srt, .vtt and .ass files, for addfile.js.
def subs(out):
    by = {n: c for c in chunks(open(os.path.join(SRC, 'immersion.js'), encoding='utf-8').read()) for n in names(c)}
    for n in ('subTime', 'subParse'):
        if n not in by: sys.exit('core.py: %s is not in src/immersion.js any more' % n)
    open(out, 'w', encoding='utf-8').write('// Made by extension/build.py from src/immersion.js. Do not edit by hand.\nconst tsSubs=(()=>{\n' + by['subTime'] + '\n' + by['subParse'] + '\nreturn subParse})();\n')

# The app's whole style sheet, then what's different in the frame: the popup fills it, and only the last thing opened shows.
def css(out):
    t = open(os.path.join(SRC, '..', 'index.html'), encoding='utf-8').read()
    a = t.index('<style>') + 7
    open(out, 'w', encoding='utf-8').write('/* Made by extension/build.py from index.html and pop-extra.css. Do not edit by hand. */\n' + t[a:t.index('</style>', a)]
        + '\n' + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pop-extra.css'), encoding='utf-8').read())

if __name__ == '__main__':
    o, n = write('/tmp/w/core.js')
    by = {}
    for k in n: by.setdefault(o[k][0], []).append('/'.join(o[k][1][:3]))
    for f in by: print(f, len(by[f]), ' '.join(by[f]))
