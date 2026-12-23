# Builds dict/xref.json: JMdict's "See also" cross-references for each sense, from the same jamdict-data copy as dict/b
# (tools/jamdict.py), so sense numbers line up with the dictionary files. JMdict is the property of the Electronic Dictionary
# Research and Development Group and is used under its licence (CC BY-SA 4.0); this file is shared under the same licence.
# Format: {"v":1,"x":{"<entry id>":[[sense index, "祝い・1"], ...]}}, the sense index counting only senses with an English gloss.
# Usage: python3 tools/xref.py jamdict.db dict/xref.json
import json, sqlite3, sys

def main(db, out):
    c = sqlite3.connect(db)
    gl = {}
    for sid, t in c.execute("select sid,text from SenseGloss where lang='eng'"):
        if t: gl[sid] = 1
    xr = {}
    for sid, t in c.execute('select sid,text from xref order by rowid'):
        xr.setdefault(sid, []).append(t)
    out_x, i_by = {}, {}
    for sid, seq in c.execute('select ID,idseq from Sense order by ID'):
        if sid not in gl: continue
        i = i_by.get(seq, 0); i_by[seq] = i + 1
        for t in xr.get(sid, []):
            out_x.setdefault(str(seq), []).append([i, t])
    with open(out, 'w', encoding='utf-8') as f:
        json.dump({'v': 1, 'x': out_x}, f, ensure_ascii=False, separators=(',', ':'))
    print('entries', len(out_x), 'links', sum(len(v) for v in out_x.values()))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
