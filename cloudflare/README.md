# Tsumiage's Cloudflare Workers

| Worker | What it does | Bindings |
|---|---|---|
| tsumiage | Google page reading, the class shared with Jeff, the leaderboard | D1 database DB (tsumiage) |
| tsumiage-stt | Shadowing Check (speech to text with Workers AI) and the Dictionary box's Translate (/tr) | Workers AI AI, D1 database DB (tsumiage) |
| tsumiage-tatoeba | Copies of Tatoeba sentences and recordings | KV namespace TB (tsumiage-tatoeba) |
| tsumiage-voices | Word recordings in the extra voices | R2 bucket VOICES (tsumiage-voices) |

.github/workflows/workers.yml deploys all four when a file here changes on main. tools/workers_config.py writes their configs.
Variables and secrets set in the dashboard stay as they are.
