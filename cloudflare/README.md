# Tsumiage's Cloudflare Workers

| Worker | What it does | Bindings |
|---|---|---|
| tsumiage | Google page reading, the class shared with Jeff, settings he asks a student to fix, the leaderboard, the class library's list | D1 database DB (tsumiage). Secret VISION_KEY |
| tsumiage-stt | Shadowing Check (speech to text with Workers AI) and the Dictionary box's Translate (/tr) | Workers AI AI, D1 database DB (tsumiage) |
| tsumiage-tatoeba | Copies of Tatoeba sentences and recordings | KV namespace TB (tsumiage-tatoeba) |
| tsumiage-signin | Renews people's Google sign-in, so they aren't asked every hour. Stores nothing | None. Secrets GOOGLE_CLIENT_SECRET and SEAL_KEY |
| tsumiage-steam | Adds up time played in the Steam games people tick (Settings > Account and data), as they play. Runs every minute | D1 database DB (tsumiage). Secret STEAM_KEY |
| tsumiage-voices | Word recordings in the extra voices, and the Tadoku books | R2 bucket VOICES (tsumiage-voices) |

.github/workflows/workers.yml deploys all six when a file here changes on main. tools/workers_config.py writes their configs.
Variables and secrets set in the dashboard stay as they are.

## The longer Google sign-in
It turns on once the repository has the secret GOOGLE_CLIENT_SECRET and the deploy job has run again. The job checks the secret with Google, makes the locking key SEAL_KEY the first time, and gives both to tsumiage-signin. Neither is ever in this repository.

- To turn it off: delete the repository secret GOOGLE_CLIENT_SECRET, then delete the Worker tsumiage-signin in Cloudflare. The app goes back to an hour at a time by itself.
- To make every device sign in again, for example after a break-in: delete SEAL_KEY from tsumiage-signin in Cloudflare and run the job again. For a leaked client secret: add a new one in Google Cloud, save it over GOOGLE_CLIENT_SECRET, run the job, then switch off the old one in Google Cloud.

## Read with Google (manga pages)
A backup for manga with no .mokuro file. It turns on once the repository has the secret VISION_KEY and the deploy job has run again. The job has Google read tools/vision-check.png with the key and gives it to the Worker tsumiage. Until then the app doesn't show it.

Setting it up, in a Google Cloud project of its own, apart from the one the app's sign-in uses (when a free trial ends, Google stops every project linked to it):
1. Billing > Manage billing accounts: make a billing account if there is none, and link the project to it. A free trial account stops after 90 days unless it's upgraded to a paid one.
2. APIs & Services > Library: find Cloud Vision API and press Enable.
3. Billing > Budgets & alerts > Create budget: Alerts only, monthly, a small amount. It sends email and doesn't stop spending. The limits below do.
4. APIs & Services > Credentials > Create credentials > API key: restrict it to Cloud Vision API, no application restriction.
5. GitHub > Settings > Secrets and variables > Actions > New repository secret: VISION_KEY.
6. GitHub > Actions > Cloudflare Workers > Run workflow.

- Who can use it: Jeff's account, and each student he ticks in the class list on Stats. It is on for them from then, with a note before the first page is sent, and they can switch it off. A student's tick goes when they stop sharing or Jeff removes them.
- Limits: 100 pages a month for each student, 500 for Jeff's account, and 300 a day for everyone together (PAGE_CAP, ADMIN_CAP and DAY_CAP). The app reads the page on screen and the next 10, three at a time. When Google leaves out part of a bubble, those bubbles go once more on one sheet, which counts as one more page. If Google says too many came in one minute, the page isn't counted and the app tries it again. Each page is counted before Google is asked. At 300 a day, a 31-day month is 9,300 pages, or about $12.45 at $1.50 per 1,000 after the first 1,000 (Google's price list, December 2026).
- What's kept: how many pages each account had read this month. Never a picture or the text.
- To turn it off: disable the key in Google Cloud, which stops it at once. Then delete the repository secret VISION_KEY, and VISION_KEY from the Worker tsumiage in Cloudflare, and the switch disappears.
- For a leaked key: make a new one, save it over VISION_KEY, run the job, then delete the old one in Google Cloud.

## Steam time
It turns on once the repository has the secret STEAM_API_KEY and the deploy job has run again. The job checks the key with Steam and gives it to tsumiage-steam. Until then the app doesn't show Steam.

- Which games have Japanese, and Japanese voices, is kept in the table steam_lang, by game and not by person, and asked again after 30 days. The deploy run prints what Steam says for two games, as a check.
- To turn it off: delete the repository secret STEAM_API_KEY, then delete the Worker tsumiage-steam in Cloudflare. The app stops showing Steam, and time already logged stays.
- For a leaked key: revoke it at steamcommunity.com/dev/apikey, register a new one, save it over STEAM_API_KEY and run the job.
