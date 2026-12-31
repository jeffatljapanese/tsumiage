#!/usr/bin/env python3
"""Puts together what goes on the site: Cloudflare Pages gets a folder with only the files the app loads, and cloudflare/site/worker.js in front of them.
Usage: site.py <folder> <D1 database id> <Discord server id> <Discord app id>   (makes <folder>/dist and <folder>/wrangler.json)
The word recordings (audio/v) stay out: they're in the voices bucket."""
import json, os, shutil, sys

out, db, guild, client = sys.argv[1:5]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
dist = os.path.join(out, 'dist')
if os.path.exists(dist):
    sys.exit(dist + ' is already there')
os.makedirs(dist)
FILES = ['index.html', 'about.html', 'privacy.html', 'manifest.webmanifest', 'sw.js', 'audio/v.txt', 'audio/voices.json',
         'extension/tsumiage-extension.zip', 'extension/tsumiage-firefox.zip']
for d in ['icons', 'sfx', 'dict', 'audio/say']:
    FILES += [os.path.relpath(os.path.join(p, f), root) for p, _, fs in os.walk(os.path.join(root, d)) for f in fs if not f.endswith('.md')]
for f in FILES:
    to = os.path.join(dist, f)
    os.makedirs(os.path.dirname(to), exist_ok=True)
    shutil.copy(os.path.join(root, f), to)
shutil.copy(os.path.join(root, 'cloudflare/site/worker.js'), os.path.join(dist, '_worker.js'))
# Without a 404 page, Pages answers an unknown address with the app itself.
shutil.copy(os.path.join(root, 'cloudflare/site/404.html'), dist)
# Every request goes through the worker.
with open(os.path.join(dist, '_routes.json'), 'w') as fh:
    json.dump({'version': 1, 'include': ['/*'], 'exclude': []}, fh)
with open(os.path.join(out, 'wrangler.json'), 'w') as fh:
    json.dump({'name': 'tsumiage-app', 'pages_build_output_dir': 'dist', 'compatibility_date': '2026-12-01',
               'd1_databases': [{'binding': 'DB', 'database_name': 'tsumiage', 'database_id': db}],
               'r2_buckets': [{'binding': 'VOICES', 'bucket_name': 'tsumiage-voices'}],
               'vars': {'GUILD_ID': guild, 'CLIENT_ID': client, 'ORIGINS': 'https://tsumiage.atljapanese.com,https://tsumiage-app.pages.dev'}}, fh, indent=2)
n = sum(len(fs) for _, _, fs in os.walk(dist))
big = max((os.path.getsize(os.path.join(p, f)), f) for p, _, fs in os.walk(dist) for f in fs)
print(n, 'files, the biggest', big[1], big[0], 'bytes')
if n > 19000 or big[0] > 25 * 1024 * 1024:
    sys.exit('Too much for Cloudflare Pages (20,000 files, 25 MB each).')
