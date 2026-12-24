# Tsumiage's Cloudflare Workers

| Worker | What it does | Bindings |
|---|---|---|
| tsumiage | Google page reading, the class shared with Jeff, the leaderboard | D1 database DB (tsumiage) |
| tsumiage-stt | Shadowing Check (speech to text with Workers AI) and the Dictionary box's Translate (/tr) | Workers AI AI, D1 database DB (tsumiage) |
| tsumiage-tatoeba | Copies of Tatoeba sentences and recordings | KV namespace TB (tsumiage-tatoeba) |
| tsumiage-signin | Renews people's Google sign-in, so they aren't asked every hour. Stores nothing | None. Secrets GOOGLE_CLIENT_SECRET and SEAL_KEY |
| tsumiage-steam | Adds up time played in the Steam games people tick (Settings > Account and data), as they play. Runs every minute | D1 database DB (tsumiage). Secret STEAM_KEY |
| tsumiage-voices | Word recordings in the extra voices | R2 bucket VOICES (tsumiage-voices) |

.github/workflows/workers.yml deploys all six when a file here changes on main. tools/workers_config.py writes their configs.
Variables and secrets set in the dashboard stay as they are.

## The longer Google sign-in
It turns on once the repository has the secret GOOGLE_CLIENT_SECRET and the deploy job has run again. The job checks the secret with Google, makes the locking key SEAL_KEY the first time, and gives both to tsumiage-signin. Neither is ever in this repository.

- To turn it off: delete the repository secret GOOGLE_CLIENT_SECRET, then delete the Worker tsumiage-signin in Cloudflare. The app goes back to an hour at a time by itself.
- To make every device sign in again, for example after a break-in: delete SEAL_KEY from tsumiage-signin in Cloudflare and run the job again. For a leaked client secret: add a new one in Google Cloud, save it over GOOGLE_CLIENT_SECRET, run the job, then switch off the old one in Google Cloud.

## Steam time
It turns on once the repository has the secret STEAM_API_KEY and the deploy job has run again. The job checks the key with Steam and gives it to tsumiage-steam. Until then the app doesn't show Steam.

- Which games have Japanese, and Japanese voices, is kept in the table steam_lang, by game and not by person, and asked again after 30 days. The deploy run prints what Steam says for two games, as a check.
- To turn it off: delete the repository secret STEAM_API_KEY, then delete the Worker tsumiage-steam in Cloudflare. The app stops showing Steam, and time already logged stays.
- For a leaked key: revoke it at steamcommunity.com/dev/apikey, register a new one, save it over STEAM_API_KEY and run the job.
