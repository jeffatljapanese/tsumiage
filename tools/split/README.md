# How the word splitter is made
`src/split.js` picks the split of a sentence; how good each choice is comes from the weights in `src/split.txt`, learned by these scripts.

**Learned from** (about 100,000 sentences): the Tanaka Corpus as kept by Tatoeba (CC BY 2.0 FR; its words are JMdict's own), UD_Japanese-GSD (CC BY-SA 4.0), lines from RealPersonaChat (CC BY-SA 4.0) and Aozora Bunko where Sudachi and UniDic split alike, rough speech and run-on speech bubbles made out of the Tanaka sentences (`aug.mjs`), and `extra.txt` (our own lines).
**Only for scoring**, never learned from: KWDLC (it states no license), Tanaka and GSD test parts. AnnotatedFKCCorpus is for research only and isn't used.

**To fix a kind of mistake**: add lines to `extra.txt` (word, or word=dictionary form, spaces between words) or a pattern to `aug.mjs`, then retrain. Don't add rules for single words to the app. Write the lines yourself; don't copy scored sentences.
**To retrain** (about 5 minutes): corpora in `/home/claude/corp`, the repo in `/home/claude/tsumiage`, these files in one work folder with Node 22, Python with sudachipy + sudachidict_full + fugashi + unidic-lite + numpy, `g++ -O3 -march=native -o train train.cc`. First `sets.mjs`, `silver.mjs`, `sud.py`, `sud2.py`, then `redo.sh`. Then `python3 src/build.py`, and raise MNRV (mine.js) and CVV (cover.js) by one so saved words and scores are checked again.
The features in `spOwn`, `spCtx` and `spAt` (split.js) are part of the weights: change one and the weights must be learned again.
