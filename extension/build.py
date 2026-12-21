# Builds extension/dict.js from the app's own lookup code in src/lookup.js, so the extension's lookups
# match the app's (same dictionary files, same deinflection rules). Run from the repo root: python3 extension/build.py
import os, re
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, '..', 'src', 'lookup.js')).read()

def grab(pattern):
    m = re.search(pattern, src, re.M)
    assert m, 'not found in src/lookup.js: ' + pattern
    return m.group(0)

parts = [
    grab(r'^const dHira=.*$'),
    grab(r'^const dKey=.*$'),
    grab(r'^// FNV-1a.*\nfunction dBucket.*$'),
    grab(r'^function dIndex.*$'),
    grab(r'^// Deinflection:[\s\S]*?(?=^// Text from the tapped character onward)'),
]
glue = '''
// Dictionary pieces come from the Tsumiage site through the extension's background worker, which keeps a copy.
const DN=1024;const dMem=new Map(),dWait=new Map();
function dShard(i){if(dMem.has(i))return Promise.resolve(dMem.get(i));if(dWait.has(i))return dWait.get(i);
  const p=chrome.runtime.sendMessage({k:'shard',i}).then(r=>{if(!r||!r.list)throw new Error(r&&r.error||'dict');const m=dIndex(r.list);dMem.set(i,m);if(dMem.size>160)dMem.delete(dMem.keys().next().value);dWait.delete(i);return m});
  p.catch(()=>dWait.delete(i));dWait.set(i,p);return p}
async function dGet(form){const m=await dShard(dBucket(dKey(form)));return m.get(dHira(form))||[]}
'''
out = ('// Built by extension/build.py from src/lookup.js. Do not edit by hand.\n'
       '// Dictionary: JMdict (EDRDG), Creative Commons Attribution-ShareAlike 4.0.\n'
       + '\n'.join(parts[:4]) + '\n' + glue + '\n' + parts[4])
open(os.path.join(here, 'dict.js'), 'w').write(out)
print('extension/dict.js built,', len(out), 'bytes')

# The download students install from: tsumiage.atljapanese.com/extension/tsumiage-for-netflix.zip
import zipfile
files = ['manifest.json', 'background.js', 'page.js', 'dict.js', 'netflix.js', 'youtube.js', 'watch.js', 'ytpage.js', 'bridge.js', 'tadoku.js', 'ocr.html', 'ocr.js', 'ort/ort.wasm.min.js', 'ort/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.wasm', 'ort/LICENSE.txt', 'popup.html', 'popup.js',
         'icons/16.png', 'icons/32.png', 'icons/48.png', 'icons/128.png', 'LICENSE.txt']
with zipfile.ZipFile(os.path.join(here, 'tsumiage-for-netflix.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files:
        info = zipfile.ZipInfo('tsumiage-for-netflix/' + f, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, open(os.path.join(here, f), 'rb').read())
print('extension/tsumiage-for-netflix.zip built')

# Firefox (computer and Android): the same extension without the Tadoku text reader, since Firefox has no offscreen
# pages for it. Mozilla's add-on site wants manifest.json at the top of the zip. Made from manifest.json so the two match.
import json
m = json.load(open(os.path.join(here, 'manifest.json')))
m['description'] = 'Logs Japanese video on Netflix, YouTube, Crunchyroll and Twitch as Listening. Shows YouTube captions as tappable lines in Tsumiage. Tap subtitles to look up words.'
m['background'] = {'scripts': ['background.js']}
m['permissions'] = [p for p in m['permissions'] if p != 'offscreen']
m['content_scripts'] = [c for c in m['content_scripts'] if 'tadoku.js' not in c['js']]
for k in ('content_security_policy', 'minimum_chrome_version'):
    m.pop(k, None)
m['browser_specific_settings'] = {
    'gecko': {'id': 'tsumiage@atljapanese.com', 'strict_min_version': '142.0',
              'data_collection_permissions': {'required': ['none']}},
    'gecko_android': {'strict_min_version': '142.0'},
}
ff = [f for f in files if f not in ('manifest.json', 'tadoku.js', 'ocr.html', 'ocr.js') and not f.startswith('ort/')]
with zipfile.ZipFile(os.path.join(here, 'tsumiage-firefox.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    def put(name, data):
        info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, data)
    put('manifest.json', json.dumps(m, indent=2, ensure_ascii=False) + '\n')
    for f in ff:
        put(f, open(os.path.join(here, f), 'rb').read())
print('extension/tsumiage-firefox.zip built')
