# Makes the extension's popup from the app's own code (core.py: core.js, place.js, subs.js, pop.css), so it looks and works like the reader popup, then the zips.
# Run from the repo root, after python3 src/build.py: python3 extension/build.py
import os, sys
sys.dont_write_bytecode = True
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
import core
core.write(os.path.join(here, 'core.js'))
core.place(os.path.join(here, 'place.js'))
core.subs(os.path.join(here, 'subs.js'))
core.css(os.path.join(here, 'pop.css'))
print('extension/core.js, place.js, subs.js and pop.css made from src/')

# The download students install from: tsumiage.atljapanese.com/extension/tsumiage-extension.zip
import json, re, zipfile
# Every site in scripts.js needs its address in manifest.json, or Chrome refuses the script there.
hosts = json.load(open(os.path.join(here, 'manifest.json')))['host_permissions']
for u in set(re.findall(r"'(https://[^']+?)/[^']*'", open(os.path.join(here, 'scripts.js')).read())):
    if u + '/*' not in hosts:
        sys.exit('manifest.json: host_permissions is missing ' + u + '/*')
files = ['manifest.json', 'scripts.js', 'welcome.html', 'welcome.js', 'background.js', 'page.js', 'cards.js', 'pop.html', 'pop.css', 'pop.js', 'core.js', 'place.js', 'pop-host.js', 'netflix.js', 'players.js', 'players-page.js', 'addfile.js', 'subs.js', 'youtube.js', 'ask.js', 'watch.js', 'ytpage.js', 'bridge.js', 'tadoku.js', 'look.js', 'read.js', 'ocr.html', 'ocr.js', 'ort/ort.wasm.min.js', 'ort/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.wasm', 'ort/LICENSE.txt', 'popup.html', 'popup.js',
         'icons/16.png', 'icons/32.png', 'icons/48.png', 'icons/128.png', 'LICENSE.txt']
with zipfile.ZipFile(os.path.join(here, 'tsumiage-extension.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files:
        info = zipfile.ZipInfo('tsumiage-extension/' + f, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, open(os.path.join(here, f), 'rb').read())
print('extension/tsumiage-extension.zip built')

# Firefox (computer and Android): the same extension without the Tadoku text reader, since Firefox has no offscreen
# pages for it. Mozilla's add-on site wants manifest.json at the top of the zip. Made from manifest.json so the two match.
m = json.load(open(os.path.join(here, 'manifest.json')))
m['description'] = 'Counts Japanese video as Listening. Shows YouTube captions as tappable lines in Tsumiage. Word colors and the reader popup on Netflix, NHK Easy and sites you turn on.'
m['background'] = {'scripts': ['cards.js', 'scripts.js', 'background.js']}
m['permissions'] = [p for p in m['permissions'] if p != 'offscreen']
m['host_permissions'] = [h for h in m['host_permissions'] if 'tadoku.org' not in h]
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

# For the Chrome Web Store: the same files, with manifest.json at the top of the zip. Not kept in the repo.
# python3 extension/build.py --store some/folder/
if '--store' in sys.argv:
    out = os.path.join(sys.argv[sys.argv.index('--store') + 1], 'tsumiage-store-' + json.load(open(os.path.join(here, 'manifest.json')))['version'] + '.zip')
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in files:
            put(f, open(os.path.join(here, f), 'rb').read())
    print(out)
