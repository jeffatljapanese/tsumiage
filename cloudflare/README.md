# Tsumiage's Cloudflare Workers

| Worker | What it does | Bindings |
|---|---|---|
| tsumiage | Google page reading, the class shared with Jeff, the leaderboard | D1 database DB (tsumiage) |
| tsumiage-stt | Shadowing Check (speech to text with Workers AI) and the Dictionary box's Translate (/tr) | Workers AI AI, D1 database DB (tsumiage) |
| tsumiage-tatoeba | Copies of Tatoeba sentences and recordings | KV namespace TB (tsumiage-tatoeba) |
| tsumiage-signin | Renews people's Google sign-in, so they aren't asked every hour. Stores nothing | None. Secrets GOOGLE_CLIENT_SECRET and SEAL_KEY |
| tsumiage-voices | Word recordings in the extra voices | R2 bucket VOICES (tsumiage-voices) |

.github/workflows/workers.yml deploys all five when a file here changes on main. tools/workers_config.py writes their configs.
Variables and secrets set in the dashboard stay as they are.

## The longer Google sign-in
It turns on once the repository has the secret GOOGLE_CLIENT_SECRET and the deploy job has run again. The job checks the secret with Google, makes the locking key SEAL_KEY the first time, and gives both to tsumiage-signin. Neither is ever in this repository.

- To turn it off: delete the repository secret GOOGLE_CLIENT_SECRET, then delete the Worker tsumiage-signin in Cloudflare. The app goes back to an hour at a time by itself.
- To make every device sign in again, for example after a break-in: delete SEAL_KEY from tsumiage-signin in Cloudflare and run the job again. For a leaked client secret: add a new one in Google Cloud, save it over GOOGLE_CLIENT_SECRET, run the job, then switch off the old one in Google Cloud.
