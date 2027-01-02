# Tsumiage extension

A Chrome extension that works with Tsumiage. (It was called Tsumiage for Netflix at first.)

- **Listening time:** minutes of Japanese video on Netflix, Prime Video, Disney+, Hulu, HBO Max, YouTube (also Shorts and YouTube videos embedded on other sites), Crunchyroll, Twitch and sites you add go to Listening for that day as sessions you can see and fix in Stats > History, and to a title on the Titles tab if its name matches. Time counts only while a video plays with sound, and not during YouTube or Twitch ads.
- **Language:** YouTube's automatic captions or the audio track playing say whether a video is in Japanese, Twitch's 日本語 tag does on Twitch, and a "Dub" in the title rules a Crunchyroll episode out. When a site doesn't say, the extension asks once per channel or series and remembers. The toolbar button lists the answers under **All settings** so a wrong one can be changed.
- **Reading time:** on the reading websites in Immersion (NHK Easy, 小説家になろう, カクヨム, yomujp.com, さくら多読ラボ, note) and on sites you turned lookups on for, time counts as Reading under the site's name. It stops when you switch tabs or windows, 2 minutes after you last scrolled, tapped, typed or moved the mouse, while a video plays on the page, and while Tsumiage's own timer is in use. **Count reading time** in the toolbar menu turns it off.
- **The clock:** how long this sitting has been, on Netflix and the other video sites (**Listening**) and on the reading websites (**Reading**). Over a video, point near the top of the screen to see it. On a reading website, move the mouse. It saves by itself. Both have **Pause**, which stops the clock (not the video) on that site until **Resume**, and **Save**, which ends the sitting and says what was saved.
- **Tabs behind others:** a video playing in a tab behind others counts as Listening too.
- **Other sites:** on any other site with Japanese video, click the toolbar button and turn on **Count video as Listening**. Chrome asks you to allow that site.
- **YouTube captions in Tsumiage:** in Tsumiage's own YouTube player, the video's Japanese captions (ones a person made, or YouTube's auto captions when that's all there is) show as the app's tappable subtitle line, and YouTube's caption box is hidden.

- **The reader popup and word colors:** on websites, Netflix and Tadoku, a tap on a word opens the app's own reader popup, in the student's theme: + Add, Add parts, Acquire, Blacklist, Again to Easy, ▶, the shadowing mic, Composed of, and the kanji pages. Words are colored by where they stand in the student's cards, as in the reader. Only Translate, Edit card and the deck list are left to the app. Both go by a copy of the cards that is brought up to date whenever Tsumiage is open in the same browser. What's done in the popup reaches the cards at the same time.
- **Words met:** which of the student's review cards came up on Netflix and the reading websites, and which were looked up, goes to the app's own daily record (`src/met.js`). It changes no card or review, and nothing shows.
- **Look up words on other sites:** lookups are on from the start for the websites in the app's Immersion tab (the list is in `scripts.js`; add a site there, and its address under `host_permissions` in `manifest.json`, when it joins `src/catalog.json`). On any other page with Japanese text, click the toolbar button and turn on **Tap words to look them up**. The browser asks once for the site. Then tap a word. Furigana is skipped, and links and buttons work as usual. NHK Easy's underlined words are links that go nowhere, so those are looked up too.

On Netflix:

- **Tap lookups:** turn on Japanese subtitles and tap any word. The video pauses while the popup is open and plays again when you close it. Hold Shift and point to look up without pausing.
- **English:** Netflix's own English for the line shows under it, blurred. Point at it to read it. It's only there when Netflix has English subtitles for the video.
- **Pause on hover:** stop the mouse on the Japanese or the English and the video pauses. Move off and it plays on. The toolbar menu has a switch for it. The same on Prime Video, Disney+, Hulu and HBO Max.
- **Save words:** + Add saves the word with the subtitle line it came from. It goes into your cards the next time Tsumiage is open in the same Chrome.

On Prime Video, Disney+, Hulu and HBO Max:

- **Tap lookups:** the same as on Netflix, when the site has Japanese subtitles for the show and they're on. In the US that's mostly Prime Video's and Disney+'s own shows.
- **Add subtitles:** when it doesn't, move the mouse over the video and press **Add subtitles**, or drop a file on the video (.srt, .vtt or .ass). The lines are for that video only, and stay in this browser (the last 20 files). **Subtitles & timing**, beside the clock, lines them up with two clicks, **I hear it** when a line is spoken and **I see it** when that same line shows, and has small steps (Z and X move them 0.1 s), another file, and Remove.
- **English:** Prime Video's own English under its Japanese, blurred. With a file you added, turn on the site's English subtitles and they show there instead, on all four.
- **Time:** these sites don't say which language is playing. The first time Japanese lines are on, it asks once whether the show is in Japanese. The toolbar menu has a switch for the show that's playing, for shows you watch with English subtitles.

On Tadoku (tadoku.org):

- **Read text:** on a book's page, click **Read text** at the bottom right, then drag a box around words on a page of the book. The text shows as a line you can tap. Click **Done** or press Esc to stop drawing boxes. The first time, the text reader downloads about 120 MB, and Chrome keeps it after that.
- Time on Tadoku is counted by Tsumiage's own timer (open the book with **Read** in Tsumiage), not by the extension.

It works in Chrome, Edge and Brave on a computer. A Firefox version (tsumiage-firefox.zip, without the Tadoku text reader) is for Firefox on a computer and on Android phones, once Mozilla signs it. Other phone and TV apps don't allow extensions.

## Install

1. Download [tsumiage-extension.zip](https://tsumiage.atljapanese.com/extension/tsumiage-extension.zip) and unzip it.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and pick the `tsumiage-extension` folder.
5. A page opens that says what the extension reads. Press **Agree and turn on**. Until then it's off everywhere.
6. Click the puzzle piece in the toolbar and pin **Tsumiage**.

Keep the folder where it is. Chrome runs the extension from it.

## Use it

1. Play something on Netflix and pick **Japanese** subtitles in Netflix's subtitle menu.
2. Tap a word.
3. Open [Tsumiage](https://tsumiage.atljapanese.com) in the same Chrome. Saved words, reviews and minutes go in by themselves, and sync to your sheet if you're signed in.

The toolbar button shows the switches for the page you're on. **All settings** has video time for each site, the sites you added, and your answers on which channels and shows are in Japanese (**Is it in Japanese?**). When words, reviews or minutes are waiting to go into Tsumiage, it says so.

## YouTube in Tsumiage

Open a video from Tsumiage's Immersion tab and press play. Once the player downloads the video's Japanese captions, they show as Tsumiage's subtitle line, with tap lookups, Line, Replay and Loop. A subtitle file you added yourself still comes first. Videos with no Japanese captions on YouTube show nothing extra.

## Update

Download the zip again, replace the old folder with the new one, then click the reload arrow on the extension's card in `chrome://extensions`. Reload the pages that are open, and open Tsumiage once so the popup has your cards.

## How it works (for whoever maintains it)

- **The yes comes first.** `manifest.json` has no `content_scripts`. The list of what runs where is `scripts.js`, and `background.js` registers it (`allOn`) only after the button on `welcome.html` (storage key `agreed`), and again after each update. That page opens by itself once (`asked`); after that the toolbar button leads to it. Chrome's store wants this inside the extension, before anything is read. If what the extension reads changes, change the page, `privacy.html` and the store's privacy answers too.
- **Chrome Web Store:** `python3 extension/build.py --store FOLDER` writes the ZIP for it (`manifest.json` at the top, the description at most 132 characters). Every upload needs a higher `version`.

- `page.js` runs in the Netflix page and reads Netflix's own player (`netflix.appContext.state.playerApp`): the title, the subtitle track you picked, and the subtitle file's address, which it finds by looking for `{type: 'timedtext', urls: [...]}` in the player's state. The idea of reading the player this way comes from asbplayer; no asbplayer code is used.
- `netflix.js` downloads that subtitle file (TTML / IMSC 1.1, with furigana as ruby), draws its own tappable subtitles over the video and hides Netflix's. If Netflix's player can't be read, it copies the subtitles Netflix draws on screen instead, leaving out small furigana text.
- **The other players:** `players.js` (`tsPlayer`) has what differs per site: when the player is open, its video, where its subtitles are drawn and what's playing. `netflix.js` runs there too (`P` is set) and copies the line the site draws, so ads and a video clock that starts elsewhere don't matter. `players-page.js` runs in the page on Prime Video (reads the subtitle addresses from the player's own `PlaybackResources` answer) and Disney+ (`mediaPlayer.timeline`, pause and play, and the title). `addfile.js` is Add subtitles; it reads files with the app's own `subParse` (`subs.js`, made by `core.py`) and keeps them as `sub|site|video` in `chrome.storage.local`. The class names come from other open-source extensions' notes and haven't been checked on the live sites here: if a site shows nothing, look at `lines` and `hide` in `players.js` first. On amazon.com it runs only on `/gp/video/`.
- The popup is a page of the extension (`pop.html`) in a frame over the site, so the site can't read it. It runs the app's own code: `core.py` (called by `build.py`) takes `dShow`, `kjOpen`, `mnTok` and everything they use out of `src/` by name into `core.js`, with `pop-top.js` standing in for the rest of the app, and stops with an error when a name or one of its few edits no longer fits. `pop.css` is the app's whole style sheet plus `pop-extra.css`, and `place.js` is the app's own placing (`dPlace`). None of these four are edited by hand.
- `pop-host.js` (in the page) opens the frame, places it and passes text to it; `pop.js` (in the frame) looks up, colors and keeps the changes. They talk over a port that the frame opens with a key only this page's script knows.
- `cards.js` is the copy of the cards (IndexedDB `tsumiage-ext`) and the list of what the app doesn't have yet (`out`). `bridge.js` first hands those rows to the app (`extRows` in `src/ext.js`), then the app sends the cards that differ (`extCopy`). Rows keep their ids, so one that comes twice counts once. If a card changed on both sides, the later review sets the schedule and the later change the rest. A word added on both sides becomes one card.
- Words met: `netflix.js` counts a line that showed while the video played. `look.js` counts paragraphs on the screen from the top down, a second for every 10 characters, while `read.js` says the student is reading (its clock's own rules, except that it also counts while Tsumiage's timer runs). `pop.js` finds the cards in them (`xMetIn`) and in lookups (`xLooked`), and keeps the first time of each a day in `out` under `m` + day + card. They go with the other rows, last, and only to an app that says `hello` with v 4 or more. Not counted: Tadoku's own site and Firefox or Chrome versions without the CSS Highlight API (lookups there still are).
- `background.js` keeps watch seconds (by date and show) in `chrome.storage.local`. `bridge.js` runs on the Tsumiage site and hands them to the app (`src/ext.js`) with `window.postMessage`. Each batch has a token so it's only added once; anything the app doesn't confirm within a minute goes back in the queue.
- `youtube.js` runs inside YouTube's embedded player only when that player sits in a Tsumiage page (checked with `location.ancestorOrigins`). YouTube doesn't let other sites read captions, so it copies each caption file the player itself downloads from `/api/timedtext` (json3, srv1, srv3 or WebVTT) and posts the lines to the Tsumiage page. The app (`src/immersion.js`, `ycTake`) takes them only from its own player frame, asks the player for the Japanese track, and asks this script to hide YouTube's caption box.
- Netflix watch time counts only while the video is playing in a visible tab with Japanese audio (or Japanese subtitles, if the audio language can't be read).
- `ask.js` is the question "Is this in Japanese?", for `watch.js` and the other players.
- `watch.js` counts the other sites, in every frame (Crunchyroll's player is in a frame from static.crunchyroll.com; the page around it tells the worker the series). `ytpage.js` runs in YouTube's page and reads its player (`getPlayerResponse()`) for the channel, title and automatic-caption language. A YouTube video embedded in the Tsumiage app isn't counted, since the app logs its own player. Sites you turn on (for video time or lookups) are registered by `background.js` with `chrome.scripting.registerContentScripts` after Chrome grants that site. The popup can close while Chrome asks, so the worker finishes the job from `permissions.onAdded`, and it registers them again after an update, since Chrome forgets them then.
- Time goes to the worker as sessions (`q.s`, an id, day, start, end, seconds, site, channel). Time on a channel nobody has answered for waits in `q.p`, up to 6 hours a channel. The app gets whole minutes; a finished session rounds 30 seconds or more up to a minute.

- `tadoku.js` runs on tadoku.org book pages. When the student draws a box, it finds the page picture under it, crops that part on a canvas in the page (Tadoku's pictures come from tadoku.org, so the canvas can read them), shrinks it to 224 by 224 in gray and sends it to `ocr.html`, an offscreen page the worker opens (`ocrUp`). `ocr.js` there runs manga-ocr (the same models as the app's manga reader) with onnxruntime-web from `ort/` (MIT license, unchanged from the npm package). The models download from Hugging Face once and stay in the Cache API. Nothing leaves the computer except that model download. The extension doesn't count time on Tadoku, so it isn't counted twice with Tsumiage's timer.

After changing anything here, or the popup, lookup, cards or kanji code in `src/`, run `python3 src/build.py` and then `python3 extension/build.py`, run the tests in `tests/`, and raise `version` in `manifest.json`.
