#!/usr/bin/env python3
"""Writes a wrangler config for each Cloudflare Worker in cloudflare/, for .github/workflows/workers.yml.
Usage: workers_config.py <D1 database id> <KV namespace id>   (the ids of the database "tsumiage" and the namespace "tsumiage-tatoeba")
Configs go in cloudflare/.deploy/<worker>.json. Settings made in the dashboard (variables like PAGE_CAP) are kept,
and secrets are never touched by these configs (the deploy job sets the sign-in helper's two, the Steam helper's one and the page reading key itself)."""
import json, os, sys

db, kv = sys.argv[1], sys.argv[2]
D1 = {'binding': 'DB', 'database_name': 'tsumiage', 'database_id': db}
WORKERS = {
    'tsumiage': {'d1_databases': [D1]},
    'tsumiage-stt': {'ai': {'binding': 'AI'}, 'd1_databases': [D1]},
    'tsumiage-tatoeba': {'kv_namespaces': [{'binding': 'TB', 'id': kv}]},
    # The sign-in helper has no storage of any kind, keeps no logs, and answers at one address only.
    'tsumiage-signin': {'observability': {'enabled': False}, 'preview_urls': False},
    # Steam time: checks every minute who is playing a game they ticked. No logs, since Steam's key and people's Steam IDs are in what it asks.
    'tsumiage-steam': {'d1_databases': [D1], 'triggers': {'crons': ['* * * * *']}, 'observability': {'enabled': False}, 'preview_urls': False},
    'tsumiage-voices': {'r2_buckets': [{'binding': 'VOICES', 'bucket_name': 'tsumiage-voices'}]},
}
os.makedirs('cloudflare/.deploy', exist_ok=True)
for name, binds in WORKERS.items():
    cfg = {'name': name, 'main': f'../{name}.js', 'compatibility_date': '2026-12-01', 'workers_dev': True, 'keep_vars': True, **binds}
    with open(f'cloudflare/.deploy/{name}.json', 'w') as fh:
        json.dump(cfg, fh, indent=2)
    print('config', name)
