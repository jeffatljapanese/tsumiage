# How names are found
`dict/jmnames.json` (made by `tools/jmnames.py`) lists the common names with their usual readings. `src/names.js` decides where one of them is a name in a sentence, after the splitter
(`src/split.js`) has cut it into words. How much each sign counts (さん after it, a surname before it, a particle, how often that spelling is a name at all) is in `JNW`, learned from text.

**Learned from**: UD_Japanese-GSD (CC BY-SA 4.0) and 321 works of Aozora Bunko tagged by UniDic (unidic-lite), about 30,000 sentences.
**Only for scoring**: KWDLC, and `blind.txt`, 420 lines written for this by a separate Claude that saw none of the code. They're like manga and novels, about half with names, many of the rest with ordinary words spelled like names.

**Scores on blind.txt** (278 names, 1,316 ordinary words with kanji or katakana): the right name and reading comes first for 82 of 100 names (10 before there was a name list), first or second for 92. 18 ordinary words
(1.4 of 100) come up as a name first, each one spelled like a name (蓮の葉, 小川のせせらぎ). The first half of the lines was looked at while the rules were made. The second half was scored only at the end: 82 of 100, and 1.7 of 100 (84 after train stations
were added to the list because of it).

**Full names**: `ppl.mjs` puts random people from JMnedict's list into plain sentences. Both parts found and read right: 99 of 100 (68 before the list of full names was in). With that list taken away, so only the
rules work, as for a person nobody has listed: 76 of 100 (67 before), and most of the rest is a reading that can't be known from the kanji. In tagged novels and news (`corp.mjs`) it takes hardly more ordinary words for names.

**To run again**: corpora in `/home/claude/corp`, then `aoz.py` and `gold.py` (names in the text), the app's split of each sentence (`tools/split/core2.mjs`), `prior.py` (writes counts.txt and prior.json's numbers), `feat.mjs`
(signs around each name that could be), `train.py` (weights), `tools/jmnames.py`. `node blind.mjs REPO blind.txt all v` scores it and lists what's wrong. The paths inside are the ones of the machine it was made on.
A tapped kanji that no word covers (豊、おかわり) opens the likeliest name there (`jnLone`), and a word too rare for a rank (穣) always offers its name second.
- `counts.txt`: how often each spelling was a name, and how often not, where it stood alone in that text. `prior.json`: the same worked out for spellings it didn't have.
- `babies.txt`: the most given names of recent years, for the readings of newer names.

**To fix a kind of mistake**: add a sign to `jnCand` and train again, or a source of names to `jmnames.py`. Don't add rules for single names.
