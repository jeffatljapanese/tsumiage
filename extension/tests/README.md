# Tests

These run the extension in mock pages and the built app in jsdom (no browser needed): the toolbar menu and turning sites on (sites), the reader
popup, word colors and what's done in the popup reaching the app once (popup), Netflix (netflix, and dom when its player can't be read), Tadoku's
line of text (tadoku), words that wait from versions before 1.5.0 (bridge), watch time (watch), words met and looked up (met), the other players with files a student adds (players), and reading pages opened from Immersion (open), and Pause and Save on the video clock (clock). `world.js` has the parts they share.

    cd extension/tests && npm i jsdom@24 fake-indexeddb && for t in sites popup netflix dom tadoku bridge watch met players open clock; do node test-$t.js; done

Build first (`python3 src/build.py` and `python3 extension/build.py`). They can't reach the live sites, and they can't show how anything looks.
