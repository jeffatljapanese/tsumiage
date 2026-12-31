# Dictionary data

The files in this folder are built from JMdict, the property of the Electronic Dictionary Research and Development Group (EDRDG),
used in conformance with the Group's licence: https://www.edrdg.org/edrdg/licence.html
The data is licensed under Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0). The changed form here (split into
1024 JSON files for lookups) is shared under the same licence.

This copy was built with tools/jamdict.py from the jamdict-data 1.5 package (JMdict from about 2020).
tools/jmdict.py builds the same files from the current JMdict_e.gz from EDRDG.

kanji.json is built with tools/kanjidata.py from KANJIDIC2 (strokes, grade, frequency, radical, readings, meanings) and
KRADFILE (the parts each kanji is drawn from), both also the property of the EDRDG and used under the same licence
(CC BY-SA 4.0). Each kanji's anchor word is chosen from JMdict by how common the word is (a word that uses the kanji,
is marked as common, and has few other rare kanji). kanji.json is shared under CC BY-SA 4.0 too.
Anchor words then go on'yomi first, like WaniKani: tools/anchors_on.py keeps an anchor that already reads the kanji with an
on'yomi, and otherwise picks the most frequent common word that does (frequency from freq.json), where there is one.
tools/anchors_common.py then puts in the ones picked by hand (tools/anchors_common.json): a common or Genki word in place of one that's rare in
Jiten, with the same reading of the kanji. Run it after anchors_on.py, and tools/kanjiwords.py after both.

freq.json ranks JMdict entries by how often they turn up in Japanese text, for the mining rules in the readers. It is built
with tools/freq.py from wordfreq's Japanese word list (https://github.com/rspeer/wordfreq, data under CC BY-SA 4.0), and marks
made-in-Japan English loanwords (wasei-eigo) from the jamdict-data copy of JMdict. freq.json is shared under CC BY-SA 4.0.

jiten.json holds the number shown on the dictionary card: each JMdict entry's rank in Jiten's overall frequency list
(https://jiten.moe/frequency-dictionaries, by Jiten, data under CC BY-SA 4.0), up to rank 100,000. It is built with
tools/jiten_freq.py from Jiten's Yomitan download, and is shared under CC BY-SA 4.0. The mining
rules' cutoffs go by it, and Ready to mine shows it on each word.

jiten.json also holds an estimated share for each spelling of an entry (kanji or kana), worked out by tools/jiten_freq.py from the ranks
in the same list, and the ranks of words written in kana when they also have kanji (kr, kd, ki).

kwords.json lists, for each kanji, the words that use it up to Jiten rank 30,000, and 20 at least where there are that many (word, reading and a short meaning from JMdict), for the kanji page and
kanji cards, with each word's Jiten rank. It is built with tools/kanjiwords.py from the JMdict files in b/, the words in freq.json and the
order in jiten.json, and is shared under CC BY-SA 4.0. Run it again after b/, freq.json, jiten.json or kanji.json changes.

xref.json holds JMdict's cross-references ("See also") for each sense, built with tools/xref.py from the same jamdict-data copy
as b/, so sense numbers line up. It is shared under CC BY-SA 4.0 too.

usedwith.json lists, for a noun, up to three of JMdict's own phrases that use it with a particle and a verb or adjective, by entry
number, for "Common phrases" on word cards. It is built with tools/usedwith.py from b/ and the order in jiten.json, and is shared under
CC BY-SA 4.0. Run it again after b/ or jiten.json changes.

e/, o/ and forms.txt are for the search in the Dictionary box: an index of the English words in the meanings (256 pieces), the words that start
with one character (32 pieces), and every form (for * and ?). They are built with tools/search.py from the files in b/ and the order in
jiten.json, and are shared under CC BY-SA 4.0. Run it again after b/ or jiten.json changes.

starter.json holds the starter decks: the words of genki.json in lesson order, each with its JMdict entry and meaning, and the kanji to
learn before it. It is made with tools/starter.mjs and tools/starter.py, and is shared under CC BY-SA 4.0.

Its second list, f, is the First kanji deck. Which kanji and words are in it comes from levels 1 to 3 of WaniKani (https://www.wanikani.com, by Tofugu, whose
list it is); nothing else of WaniKani's is here. The order inside a level is ours, and the meanings are from JMdict, except for a few compounds that
aren't dictionary words. It is made from tools/firstkanji.json with tools/firstkanji.mjs and tools/firstkanji.py.

quartet.json holds the words of Quartet I (lessons 1 to 6) and Quartet II (7 to 12) for Add a word list: word, reading and lesson, each matched to its JMdict
entry, which gives the meaning. Names of people, places, companies and works are left out. It is shared under CC BY-SA 4.0.

names.json lists dictionary words that are also Japanese surnames, given names or place names, so "Words to know first" can leave a book's
names out. It is built with tools/names.py from the name and place lists of IPADIC (mecab-ipadic 2.7.0, Copyright 2000-2003 Nara Institute of
Science and Technology), cut down to JMdict words in Jiten's top 50,000. IPADIC's notice and terms are in names-LICENSE.txt.

jlpt.json holds the words and kanji of each JLPT level, for the JLPT badges. It is built with tools/jlpt.py. The words are from Jonathan Waller's
JLPT Resources (http://www.tanos.co.uk/jlpt/, CC BY), with JMdict entry numbers by Stephen Kraus (https://github.com/stephenmk/yomitan-jlpt-vocab,
CC BY-SA 4.0). The kanji levels are the ones in kanji.json. There is no official JLPT list. It is shared under CC BY-SA 4.0.

jmnames.json holds the common Japanese names (surnames, given names and places) and their usual readings, so the popup can say 上田 is うえだ. Names, readings and kinds are from JMnedict, the property of the EDRDG,
used in conformance with its licence (CC BY-SA 4.0), in the copy inside the jamdict-data 1.5 package (JMnedict of 2020-05-29). tools/jmnames.py builds it, and also takes a current JMnedict.xml.gz from EDRDG.
JMnedict doesn't say how common a name is. That comes from counting the names of the people it lists (44,607 full names), from IPADIC's name and place lists (see names-LICENSE.txt) and from wordfreq
(CC BY-SA 4.0). It is shared under CC BY-SA 4.0. It also has the 49,000 full names of people JMnedict lists (f), so 宮崎駿 is みやざき はやお. Emperors and the like (清寧天皇) have no surname and are kept whole.
About 610 KB as sent, once, then kept in the browser.
