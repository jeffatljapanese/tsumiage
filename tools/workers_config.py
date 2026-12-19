#!/usr/bin/env python3
"""Writes a wrangler config for each Cloudflare Worker in cloudflare/, for .github/workflows/workers.yml.
Usage: workers_config.py <D1 database id> <KV namespace id>   (the ids of the database "tsumiage" and the namespace "tsumiage-tatoeba")
Configs go in cloudflare/.deploy/<worker>.json. Settings made in the dashboard (variables like PAGE_CAP) are kept,
and secrets (VISION_KEY) are never touched by a deploy."""
import json, os, sys

db, kv = sys.argv[1], sys.argv[2]
D1 = {'binding': 'DB', 'database_name': 'tsumiage', 'database_id': db}
WORKERS = {
    'tsumiage': {'d1_databases': [D1]},
    'tsumiage-stt': {'ai': {'binding': 'AI'}, 'd1_databases': [D1]},
    'tsumiage-tatoeba': {'kv_namespaces': [{'binding': 'TB', 'id': kv}]},
    'tsumiage-voices': {'r2_buckets': [{'binding': 'VOICES', 'bucket_name': 'tsumiage-voices'}]},
}
os.makedirs('cloudflare/.deploy', exist_ok=True)
for name, binds in WORKERS.items():
    cfg = {'name': name, 'main': f'../{name}.js', 'compatibility_date': '2026-12-01', 'workers_dev': True, 'keep_vars': True, **binds}
    with open(f'cloudflare/.deploy/{name}.json', 'w') as fh:
        json.dump(cfg, fh, indent=2)
    print('config', name)
