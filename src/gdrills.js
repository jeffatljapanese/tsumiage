// ---------- Grammar drills: type-the-missing-part sets, one grammar point at a time, in Genki's order ----------
// Written for Tsumiage. Each point: l = Genki lesson (101-112 = Quartet lessons 1-12), t = title, n = a short note, q = items, one per line:
//   sentence with ＿ | answer | wrong / wrong | English
// A / in the sentence marks where Build the sentence splits it into tiles (the blank is always its own tile). It never shows.
// Kanji carry their reading in brackets, 食[た]べる, so the app can show furigana. Lessons 1-7 are in polite form,
// because short forms come in lesson 8. From lesson 8 on the sentences are casual, the way friends talk.
const GDRILLS=[
{l:1,t:'XはYです',n:`XはYです means "X is Y." は marks the topic and is said "wa." です goes at the end.`,q:`
わたし＿/がくせいです。|は|を / に|I'm a student.
たけしさん＿/日本人[にほんじん]です。|は|を / で|Takeshi is Japanese.
メアリーさんは/アメリカ人[じん]＿。|です|ます / か|Mary is American.
わたしは/二年生[にねんせい]＿。|です|ます / を|I'm a second-year student.
せんこうは/日本語[にほんご]＿。|です|ます / は|My major is Japanese.`},
{l:1,t:'の (my, your, of)',n:`の links two nouns. The first one describes the second: わたしの本 is "my book," 日本語の先生 is "a Japanese teacher."`,q:`
わたし＿/せんこうは/日本語[にほんご]です。|の|は / を|My major is Japanese.
たけしさんは/さくら大学[だいがく]＿/学生[がくせい]です。|の|は / を|Takeshi is a student at Sakura University.
やました先生[せんせい]は/日本語[にほんご]＿/先生[せんせい]です。|の|は / を|Professor Yamashita is a Japanese teacher.
メアリーさん＿/おかあさんは/先生[せんせい]です。|の|は / を|Mary's mother is a teacher.
これは/わたし＿/でんわです。|の|は / が|This is my phone.`},
{l:1,t:'か (questions)',n:`Put か at the end to make a question. Question words like なん (what) go where the answer would go.`,q:`
せんこうは/なんです＿。|か|は / の|What's your major?
ロバートさんは/イギリス人[じん]です＿。|か|は / を|Is Robert British?
いま＿/じですか。|なん|なに / どこ|What time is it now?
「りゅうがくせいですか。」/「はい、/そう＿。」|です|ます / か|"Are you an international student?" "Yes, I am."
「なんさいですか。」/「十九[じゅうきゅう]さい＿。」|です|ます / か|"How old are you?" "I'm 19."`},
{l:2,t:'これ, それ, あれ, どれ',n:`これ is near me, それ is near you, あれ is over there, away from both of us. どれ asks "which one."`,q:`
＿は/わたしの/本[ほん]です。|これ|この / ここ|This is my book.
＿は/じしょです。|それ|その / そこ|That (near you) is a dictionary.
＿は/なんですか。|あれ|あの / あそこ|What's that over there?
あなたの/かさは/＿ですか。|どれ|どの / どこ|Which one is your umbrella?`},
{l:2,t:'この, その, あの, どの + noun',n:`この, その, あの and どの always come right before a noun: この本 (this book), あの人 (that person over there).`,q:`
＿とけいは/いくらですか。|この|これ / ここ|How much is this watch?
＿人[ひと]は/だれですか。|あの|あれ / あそこ|Who is that person over there?
＿ぼうしは/いくらですか。|その|それ / そこ|How much is that hat (near you)?
たけしさんは/＿人[ひと]ですか。|どの|どれ / どこ|Which person is Takeshi?`},
{l:2,t:'ここ, そこ, あそこ, どこ',n:`Places follow the same pattern: ここ (here), そこ (there, near you), あそこ (over there), どこ (where).`,q:`
トイレは/＿ですか。|どこ|どれ / どの|Where is the restroom?
「ぎんこうは/どこですか。」/「＿です。」|あそこ|あの / あれ|"Where's the bank?" "It's over there."
ゆうびんきょくは/＿です。|ここ|これ / この|The post office is here.`},
{l:2,t:'だれの, も, じゃないです',n:`だれの asks "whose." も means "too" and takes the place of は. じゃないです makes です negative.`,q:`
これは/＿の/かさですか。|だれ|どれ / なに|Whose umbrella is this?
メアリーさんは/アメリカ人[じん]です。/ジョンさん＿/アメリカ人[じん]です。|も|は / の|Mary is American. John is American too.
たけしさんは/学生[がくせい]＿。|じゃないです|です / ないです|Takeshi is not a student.
これは/わたしの/本[ほん]＿。|じゃないです|ないです / くないです|This is not my book.`},
{l:3,t:'Verbs with ます and ません',n:`ru-verbs drop る: 食べる → 食べます. u-verbs change the last sound to the い row: 飲む → 飲みます. する → します, くる → きます.`,q:`
毎日[まいにち]/コーヒーを/＿。|飲[の]みます|飲[の]むます / 飲[の]まます|I drink coffee every day.
日本語[にほんご]を/＿。|勉強[べんきょう]します|勉強[べんきょう]するます / 勉強[べんきょう]ます|I study Japanese.
テレビを/＿。|見[み]ません|見[み]ます / 見[み]るません|I don't watch TV.
うちに/＿。|帰[かえ]ります|帰[かえ]ます / 帰[かえ]るます|I'll go home.
六時[ろくじ]に/＿。|起[お]きます|起[お]きります / 起[お]くます|I get up at six.
今日[きょう]、/大学[だいがく]に/＿。|行[い]きます|行[い]くます / 行[い]かます|I'll go to the university today.`},
{l:3,t:'で, に, を',n:`で marks where an action happens. に marks a goal (where you go) or a time. を marks the thing you act on.`,q:`
としょかん＿/本[ほん]を/読[よ]みます。|で|に / を|I read books at the library.
日本[にほん]＿/行[い]きます。|に|で / を|I'll go to Japan.
音楽[おんがく]＿/聞[き]きます。|を|に / で|I listen to music.
学校[がっこう]＿/テニスを/します。|で|に / を|I play tennis at school.
十一時[じゅういちじ]＿/寝[ね]ます。|に|で / を|I go to bed at eleven.`},
{l:3,t:'ませんか, and how often',n:`～ませんか invites: "Would you like to...?" ぜんぜん (not at all) and あまり (not much) go with a negative verb.`,q:`
いっしょに/えいがを/見[み]＿。|ませんか|ましたか / ませんでした|Would you like to see a movie together?
「コーヒーを/飲[の]みませんか。」/「ええ、＿。」|いいですね|いいです / いいですか|"Want to get coffee?" "Sure, sounds good."
わたしは/＿/テレビを/見[み]ません。|ぜんぜん|よく / ときどき|I don't watch TV at all.
たけしさんは/＿/としょかんに/行[い]きます。|よく|ぜんぜん / あまり|Takeshi often goes to the library.
メアリーさんは/＿/コーヒーを/飲[の]みません。|あまり|よく / ときどき|Mary doesn't drink coffee much.
＿/うちで/勉強[べんきょう]します。|ときどき|ぜんぜん / あまり|I sometimes study at home.`},
{l:4,t:'あります, います',n:`います is for people and animals. あります is for things, and for events like a test or a party.`,q:`
あそこに/ねこが/＿。|います|あります / です|There's a cat over there.
大学[だいがく]に/図書館[としょかん]が/＿。|あります|います / です|There's a library at the university.
わたしは/妹[いもうと]が/＿。|います|あります / いります|I have a younger sister.
あした/テストが/＿。|あります|います / です|There's a test tomorrow.
「ジョンさんは/どこですか。」/「図書館[としょかん]に/＿。」|います|あります / です|"Where's John?" "He's at the library."`},
{l:4,t:'Past: ました, でした',n:`ます → ました, ません → ませんでした. です → でした, じゃないです → じゃなかったです.`,q:`
きのう、/テレビを/＿。|見[み]ました|見[み]ます / 見[み]ませんでした|I watched TV yesterday.
きのうは/日曜日[にちようび]＿。|でした|です / ました|Yesterday was Sunday.
先週[せんしゅう]、/友[とも]だちに/＿。|会[あ]いました|会[あ]います / 会[あ]いでした|I met a friend last week.
きのうは/学校[がっこう]に/＿。|行[い]きませんでした|行[い]きません / 行[い]きましたじゃない|I didn't go to school yesterday.
その/本[ほん]は/三百円[さんびゃくえん]＿。|でした|ました / です|That book was 300 yen.`},
{l:4,t:'上, 中, となり, と, も',n:`Xの上 is "on top of X," Xの中 "inside X," Xのとなり "next to X." と means "and" or "with." も means "too."`,q:`
つくえの/＿に/ねこが/います。|下[した]|上[うえ] / 中[なか]|There's a cat under the desk.
かばんの/＿に/本[ほん]が/あります。|中[なか]|上[うえ] / となり|There's a book in the bag.
銀行[ぎんこう]は/図書館[としょかん]の/＿です。|となり|中[なか] / 下[した]|The bank is next to the library.
メアリーさん＿/たけしさんは/学生[がくせい]です。|と|も / の|Mary and Takeshi are students.
友[とも]だち＿/えいがを/見[み]ました。|と|を / も|I saw a movie with a friend.`},
{l:5,t:'い-adjectives',n:`高いです → 高くないです → 高かったです → 高くなかったです. いい changes to よ: よくないです, よかったです.`,q:`
この/本[ほん]は/おもしろい＿。|です|ます / だです|This book is interesting.
今日[きょう]は/＿。|暑[あつ]くないです|暑[あつ]いじゃないです / 暑[あつ]いないです|It isn't hot today.
きのうの/テストは/＿。|難[むずか]しかったです|難[むずか]しいでした / 難[むずか]しくでした|Yesterday's test was difficult.
旅行[りょこう]は/＿。|楽[たの]しくなかったです|楽[たの]しいじゃなかったです / 楽[たの]しくないでした|The trip wasn't fun.
天気[てんき]が/＿。|よかったです|いかったです / いいでした|The weather was nice.
これは/＿本[ほん]です。|おもしろい|おもしろいな / おもしろな|This is an interesting book.`},
{l:5,t:'な-adjectives',n:`静かです → 静かじゃないです → 静かでした → 静かじゃなかったです. Before a noun, add な: 静かな町. きれい and 有名 are な-adjectives.`,q:`
この/町[まち]は/＿。|静[しず]かです|静[しず]かいです / 静[しず]かだです|This town is quiet.
あの/人[ひと]は/＿。|有名[ゆうめい]じゃないです|有名[ゆうめい]くないです / 有名[ゆうめい]ないです|That person isn't famous.
きのうは/＿。|ひまでした|ひまかったです / ひまいでした|I was free yesterday.
へやは/＿。|きれいじゃなかったです|きれくなかったです / きれいくなかったです|The room wasn't clean.
＿町[まち]ですね。|にぎやかな|にぎやか / にぎやかの|It's a lively town, isn't it.`},
{l:5,t:'好き, きらい, ましょう',n:`The thing you like takes が: ねこが好きです. ～ましょう is "let's," and ～ましょうか is "shall we" or "shall I."`,q:`
わたしは/ねこ＿/好[す]きです。|が|を / で|I like cats.
魚[さかな]＿/きらいです。|が|を / に|I don't like fish.
いっしょに/帰[かえ]り＿。|ましょう|ません / ました|Let's go home together.
ちょっと/休[やす]み＿。|ましょうか|ましょう / ませんでした|Shall we take a short break?`},
{l:6,t:'て-form and てください',n:`う, つ, る → って. む, ぶ, ぬ → んで. く → いて, ぐ → いで, す → して. ru-verbs: て. 行く → 行って. ～てください asks someone to do something.`,q:`
ちょっと/＿ください。|待[ま]って|待[ま]ちて / 待[ま]て|Please wait a moment.
教科書[きょうかしょ]を/＿ください。|開[あ]けて|開[あ]いて / 開[あ]けって|Please open the textbook.
窓[まど]を/＿ください。|閉[し]めて|閉[し]まって / 閉[し]めって|Please close the window.
もう/一度[いちど]/＿ください。|言[い]って|言[い]いて / 言[い]んで|Please say it one more time.
ここに/名前[なまえ]を/＿ください。|書[か]いて|書[か]って / 書[か]きて|Please write your name here.
ゆっくり/＿ください。|話[はな]して|話[はな]って / 話[はな]いて|Please speak slowly.`},
{l:6,t:'てもいいですか, てはいけません',n:`～てもいいですか asks permission: "May I...?" ～てはいけません says something isn't allowed.`,q:`
写真[しゃしん]を/＿もいいですか。|撮[と]って|撮[と]りて / 撮[と]て|May I take a picture?
トイレに/＿もいいですか。|行[い]って|行[い]いて / 行[い]きて|May I go to the restroom?
ここで/たばこを/＿はいけません。|吸[す]って|吸[す]いて / 吸[す]んで|You must not smoke here.
教科書[きょうかしょ]を/見[み]て＿。|もいいです|はいけません / ください|You may look at the textbook.
授業[じゅぎょう]で/寝[ね]て＿。|はいけません|もいいです / ください|You must not sleep in class.`},
{l:6,t:'Joining with て, and から',n:`A て-form joins actions in order: 起きて、シャワーを浴びます. ～から after a reason means "so."`,q:`
朝[あさ]＿、/シャワーを/浴[あ]びます。|起[お]きて|起[お]きます / 起[お]って|In the morning I get up and take a shower.
図書館[としょかん]に/＿、/本[ほん]を/借[か]りました。|行[い]って|行[い]きて / 行[い]った|I went to the library and borrowed a book.
友[とも]だちに/＿、/昼[ひる]ご飯[はん]を/食[た]べました。|会[あ]って|会[あ]いて / 会[あ]んで|I met a friend and ate lunch.
今日[きょう]は/ひまです＿、/えいがを/見[み]ます。|から|て / と|I'm free today, so I'll watch a movie.
あした/テストが/あります＿、/勉強[べんきょう]します。|から|が / で|There's a test tomorrow, so I'll study.
暑[あつ]いですから、/窓[まど]を/開[あ]け＿。|ましょうか|ましょう / てください|It's hot, so shall I open the window?`},
{l:7,t:'ている',n:`～ている is something going on now (読んでいます, is reading) or a state that lasts (結婚しています, is married; 住んでいます, lives).`,q:`
メアリーさんは/今[いま]、/本[ほん]を/＿。|読[よ]んでいます|読[よ]みています / 読[よ]んでいました|Mary is reading a book now.
姉[あね]は/結婚[けっこん]＿。|しています|します / しました|My older sister is married.
父[ちち]は/銀行[ぎんこう]で/＿。|働[はたら]いています|働[はたら]きています / 働[はたら]っています|My father works at a bank.
兄[あに]は/東京[とうきょう]に/＿。|住[す]んでいます|住[す]みます / 住[す]っています|My older brother lives in Tokyo.
「たけしさんの/電話番号[でんわばんごう]を/知[し]っていますか。」/「いいえ、＿。」|知[し]りません|知[し]っていません / 知[し]いません|"Do you know Takeshi's number?" "No, I don't."`},
{l:7,t:'Describing people, and adjective て',n:`Body parts take が: 髪が長いです (has long hair). To join adjectives: 高い → 高くて, 静か → 静かで.`,q:`
メアリーさんは/髪[かみ]＿/長[なが]いです。|が|を / で|Mary has long hair.
たけしさんは/背[せ]＿/高[たか]いです。|が|を / に|Takeshi is tall.
この/部屋[へや]は/＿、/きれいです。|広[ひろ]くて|広[ひろ]いて / 広[ひろ]いで|This room is big and clean.
山下先生[やましたせんせい]は/＿、/おもしろいです。|親切[しんせつ]で|親切[しんせつ]て / 親切[しんせつ]くて|Professor Yamashita is kind and funny.
日本語[にほんご]の/クラスは/＿、/楽[たの]しいです。|やさしくて|やさしいて / やさしで|Japanese class is easy and fun.`},
{l:7,t:'Verb stem + に行く',n:`To say why you go or come somewhere, use the verb stem (the ます form without ます) + に: 見に行きます, "go to see."`,q:`
京都[きょうと]に/お寺[てら]を/＿に/行[い]きます。|見[み]|見[み]る / 見[み]て|I'll go to Kyoto to see temples.
デパートに/かばんを/＿に/行[い]きました。|買[か]い|買[か]う / 買[か]って|I went to the department store to buy a bag.
友[とも]だちが/うちに/＿に/来[き]ます。|遊[あそ]び|遊[あそ]ぶ / 遊[あそ]んで|A friend is coming over to hang out.
図書館[としょかん]に/勉強[べんきょう]＿に/行[い]きます。|し|する / して|I'll go to the library to study.
食堂[しょくどう]に/昼[ひる]ご飯[はん]を/＿に/行[い]きましょう。|食[た]べ|食[た]べる / 食[た]べて|Let's go to the cafeteria to eat lunch.`},
{l:8,t:'Short forms (present)',n:`Casual speech uses short forms. ru-verbs: 食べない. u-verbs: い row → あ row, 飲まない; う → わ, 買わない. ある → ない. な-adjectives and nouns use だ.`,q:`
「あした、/学校[がっこう]に/行[い]く？」/「ううん、＿。」|行[い]かない|行[い]きない / 行[い]くない|"Going to school tomorrow?" "No, I'm not."
毎日[まいにち]/日本語[にほんご]を/＿。|勉強[べんきょう]する|勉強[べんきょう]だ / 勉強[べんきょう]して|I study Japanese every day.
「お酒[さけ]、/飲[の]む？」/「ううん、＿。」|飲[の]まない|飲[の]みない / 飲[の]むない|"Do you drink?" "No, I don't."
今日[きょう]は/＿。|寒[さむ]くない|寒[さむ]いじゃない / 寒[さむ]じゃない|It's not cold today.
この/部屋[へや]、/＿ね。|静[しず]かだ|静[しず]かい / 静[しず]かな|This room is quiet, huh.
「お金[かね]、/ある？」/「ううん、＿。」|ない|あらない / ありない|"Got any money?" "No, I don't."`},
{l:8,t:'と思う, と言っていた',n:`Short form + と思う is "I think." Short form + と言っていた is "said that." Nouns and な-adjectives take だ: 日本人だと思う.`,q:`
あしたは/雨[あめ]が/降[ふ]る＿/思[おも]う。|と|を / が|I think it'll rain tomorrow.
メアリーさんは/今日[きょう]＿/と思[おも]う。|来[こ]ない|来[き]ない / 来[く]らない|I think Mary isn't coming today.
あの/人[ひと]は/日本人[にほんじん]＿/と思[おも]う。|だ|です / な|I think that person is Japanese.
この/テストは/＿/と思[おも]う。|やさしい|やさしいだ / やさしな|I think this test is easy.
たけしさんは/あした/忙[いそが]しいと/言[い]って＿。|いた|いる / した|Takeshi said he's busy tomorrow.`},
{l:8,t:'ないでください, のが好き, だれが',n:`Short negative + でください: "please don't." Verb + のが好き: "like doing." Question words like だれ and 何 take が, not は.`,q:`
授業[じゅぎょう]で/＿ください。|寝[ね]ないで|寝[ね]なくて / 寝[ね]てない|Please don't sleep in class.
ここで/写真[しゃしん]を/＿ください。|撮[と]らないで|撮[と]りないで / 撮[と]るないで|Please don't take pictures here.
わたしは/料理[りょうり]を/＿/のが/好[す]き。|する|して / します|I like cooking.
本[ほん]を/読[よ]む＿が/好[す]き。|の|を / と|I like reading books.
だれ＿/日本人[にほんじん]？|が|は / を|Who's Japanese?`},
{l:9,t:'Short forms (past)',n:`Short past is the て-form with た: 見て → 見た, 読んで → 読んだ. Negative: ない → なかった. 楽しい → 楽しかった. 静か → 静かだった.`,q:`
「週末[しゅうまつ]、/何[なに]した？」/「友[とも]だちと/映画[えいが]を/＿。」|見[み]た|見[み]だ / 見[み]った|"What'd you do this weekend?" "Saw a movie with a friend."
きのう、/どこにも/＿。|行[い]かなかった|行[い]かないだった / 行[い]きなかった|I didn't go anywhere yesterday.
子[こ]どものとき、/ピアノを/＿。|弾[ひ]いた|弾[ひ]った / 弾[ひ]きた|I played piano as a kid.
旅行[りょこう]、/＿？|楽[たの]しかった|楽[たの]しいだった / 楽[たの]しだった|Was the trip fun?
週末[しゅうまつ]は/＿。|静[しず]かだった|静[しず]かかった / 静[しず]かった|The weekend was quiet.
先週[せんしゅう]の/試験[しけん]、/＿。|簡単[かんたん]じゃなかった|簡単[かんたん]くなかった / 簡単[かんたん]なかった|Last week's exam wasn't easy.`},
{l:9,t:'Describing nouns with verbs',n:`A short-form verb right before a noun describes it: きのう買った本, "the book I bought yesterday."`,q:`
あそこで/コーヒーを/＿/人[ひと]は/だれ？|飲[の]んでいる|飲[の]みている / 飲[の]んで|Who's the person drinking coffee over there?
めがねを/＿/人[ひと]が/たけしさん。|かけている|かけて / かけるの|The person wearing glasses is Takeshi.
これは/きのう/＿/本[ほん]。|買[か]った|買[か]いた / 買[か]ったの|This is the book I bought yesterday.
日本[にほん]で/＿/写真[しゃしん]を/見[み]せて。|撮[と]った|撮[と]りた / 撮[と]るた|Show me the photos you took in Japan.`},
{l:9,t:'まだ～ていない, もう, から',n:`"Not yet" is まだ + ～ていない, not the past negative. もう is "already." から after a short form means "so."`,q:`
「宿題[しゅくだい]、/もう/やった？」/「ううん、/まだ＿。」|やっていない|やらなかった / やらない|"Did you do your homework yet?" "No, not yet."
「昼[ひる]ご飯[はん]、/食[た]べた？」/「ううん、/まだ＿。」|食[た]べていない|食[た]べなかった / 食[た]べない|"Did you eat lunch?" "No, not yet."
「その/映画[えいが]、/見[み]た？」/「うん、＿/見[み]た。」|もう|まだ / よく|"Did you see that movie?" "Yeah, already saw it."
雨[あめ]が/降[ふ]っている＿、/うちに/いる。|から|けど / と|It's raining, so I'm staying home.
疲[つか]れた＿、/早[はや]く/寝[ね]る。|から|と / が|I'm tired, so I'm going to bed early.`},
{l:10,t:'Comparing: より, ほう, 一番',n:`AはBより～: "A is more ~ than B." AとBとどっちが～？ asks which of two; answer with ～のほうが. ～の中で～が一番: "the most of all."`,q:`
東京[とうきょう]は/大阪[おおさか]＿/大[おお]きい。|より|ほう / から|Tokyo is bigger than Osaka.
「電車[でんしゃ]と/バスと/どっちが/速[はや]い？」/「電車[でんしゃ]の/＿が/速[はや]い。」|ほう|より / だけ|"Train or bus, which is faster?" "The train."
季節[きせつ]の/中[なか]で、/秋[あき]が/＿/好[す]き。|一番[いちばん]|もっと / ほう|Of all the seasons, I like fall best.
「猫[ねこ]と/犬[いぬ]と、/＿が/好[す]き？」|どっち|どれ / なに|"Cats or dogs, which do you like more?"
クラスの/中[なか]で、/＿が/一番[いちばん]/背[せ]が/高[たか]い？|だれ|どっち / どこ|Who's the tallest in the class?`},
{l:10,t:'つもり, なる, で (by means of)',n:`Verb + つもり: "plan to." Adjective + なる: 暖かくなる, 上手になる. で marks the tool or way: バスで, はしで.`,q:`
夏休[なつやす]みに/日本[にほん]に/＿/つもり。|行[い]く|行[い]き / 行[い]って|I plan to go to Japan over summer break.
今日[きょう]は/勉強[べんきょう]＿/つもりだ。|しない|しなかった / しなくて|I don't plan to study today.
暖[あたた]かく＿ね。|なった|した / だった|It's gotten warmer, hasn't it.
日本語[にほんご]が/上手[じょうず]＿/なりたい。|に|く / が|I want to get good at Japanese.
学校[がっこう]まで/自転車[じてんしゃ]＿/行[い]く。|で|に / を|I go to school by bike.
はし＿/食[た]べる。|で|を / と|I eat with chopsticks.`},
{l:10,t:'どこかに, 何も, adjective + の',n:`どこか and 何か are "somewhere" and "something." With a negative, どこにも and 何も mean "nowhere" and "nothing." 赤いの is "the red one."`,q:`
週末[しゅうまつ]、/＿/行[い]った？|どこかに|どこにも / どこが|Did you go anywhere this weekend?
「何[なに]か/食[た]べた？」/「ううん、/＿/食[た]べていない。」|何[なに]も|何[なに]か / 何[なに]が|"Did you eat anything?" "No, nothing."
「どの/かさ？」/「その/赤[あか]い＿。」|の|な / だ|"Which umbrella?" "That red one."`},
{l:11,t:'たい (want to)',n:`Verb stem + たい: 行きたい. It works like an い-adjective: 行きたくない, 行きたかった.`,q:`
日本[にほん]に/＿。|行[い]きたい|行[い]くたい / 行[い]ったい|I want to go to Japan.
今日[きょう]は/何[なに]も/＿。|したくない|したない / しないたい|I don't want to do anything today.
子[こ]どものとき、/先生[せんせい]に/＿。|なりたかった|なりたいだった / なるたかった|As a kid, I wanted to become a teacher.
何[なに]が/＿？|食[た]べたい|食[た]べりたい / 食[た]べるたい|What do you want to eat?
映画[えいが]を/＿。|見[み]たい|見[み]りたい / 見[み]るたい|I want to see a movie.`},
{l:11,t:'たり～たりする',n:`～たり～たりする lists a few things you do, as examples: "things like A and B." Make it from the short past: 読んだ → 読んだり.`,q:`
週末[しゅうまつ]は/掃除[そうじ]を/＿、/洗濯[せんたく]を/したりした。|したり|して / しり|This weekend I did things like cleaning and laundry.
休[やす]みの/日[ひ]は/本[ほん]を/＿、/音楽[おんがく]を/聞[き]いたりする。|読[よ]んだり|読[よ]みたり / 読[よ]ったり|On days off I read, listen to music, things like that.
京都[きょうと]で/お寺[てら]を/見[み]たり、/買[か]い物[もの]を/＿。|したりした|したり / して|In Kyoto we saw temples, went shopping and so on.
友[とも]だちと/＿、/話[はな]したりする。|食[た]べたり|食[た]べり / 食[た]べだり|With friends I eat, chat, things like that.`},
{l:11,t:'ことがある, や',n:`Short past + ことがある: "have done before." ことがない: "have never." や lists examples: 本やペン, "books, pens and so on."`,q:`
日本[にほん]に/行[い]った＿/がある？|こと|の / もの|Have you ever been to Japan?
すしを/＿/ことがない。|食[た]べた|食[た]べる / 食[た]べて|I've never eaten sushi.
富士山[ふじさん]に/＿/ことがある。|登[のぼ]った|登[のぼ]る / 登[のぼ]りた|I've climbed Mt. Fuji.
かばんの/中[なか]に/本[ほん]＿/ペンが/ある。|や|と / も|In my bag there are books, pens and so on.`},
{l:12,t:'んだ (explaining)',n:`～んだ (polite ～んです) gives a reason or explains a situation. な-adjectives and nouns take な: 好きなんだ.`,q:`
「どうしたの？」/「頭[あたま]が/痛[いた]い＿。」|んだ|だ / のに|"What's wrong?" "I have a headache."
「どうして/食[た]べないの？」/「肉[にく]が/きらいな＿。」|んだ|だ / から|"Why aren't you eating?" "I don't like meat."
「元気[げんき]が/ないね。」/「きのう、/寝[ね]なかった＿。」|んだ|だ / な|"You seem tired." "I didn't sleep last night."
「日本語[にほんご]、/上手[じょうず]だね。」/「日本[にほん]に/住[す]んでいた＿。」|んだ|だ / な|"Your Japanese is good." "I used to live in Japan."`},
{l:12,t:'すぎる, ほうがいい',n:`Stem + すぎる: "too much." 食べすぎる, 高すぎる, 静かすぎる. Short past + ほうがいい: "you should." Short negative + ほうがいい: "you'd better not."`,q:`
きのう、/＿すぎた。|飲[の]み|飲[の]む / 飲[の]んで|I drank too much yesterday.
この/かばんは/＿すぎる。|高[たか]|高[たか]い / 高[たか]く|This bag is too expensive.
この/部屋[へや]は/＿すぎる。|静[しず]か|静[しず]かな / 静[しず]かに|This room is too quiet.
薬[くすり]を/飲[の]んだ＿/がいいよ。|ほう|こと / もの|You should take some medicine.
今日[きょう]は/出[で]かけない＿/いい。|ほうが|ことが / のが|You'd better not go out today.
早[はや]く/＿/ほうがいいよ。|寝[ね]た|寝[ね]て / 寝[ね]り|You should go to bed early.`},
{l:12,t:'ので, なきゃいけない, でしょう',n:`～ので: "because," a little softer than から. ～なければいけない (casual ～なきゃ): "have to." ～でしょう: "probably."`,q:`
風邪[かぜ]を/ひいた＿、/学校[がっこう]を/休[やす]んだ。|ので|のに / けど|I caught a cold, so I stayed home from school.
明日[あした]は/試験[しけん]なので、/勉強[べんきょう]＿。|しなきゃいけない|しなくてもいい / しないでいい|I have an exam tomorrow, so I have to study.
毎朝[まいあさ]/六時[ろくじ]に/起[お]き＿/いけない。|なければ|なくて / ないで|I have to get up at six every morning.
明日[あした]は/雨[あめ]が/降[ふ]る＿。|でしょう|ましょう / です|It'll probably rain tomorrow.
あの/人[ひと]は/学生[がくせい]＿。|でしょう|だでしょう / ですでしょう|That person is probably a student.`},
{l:13,t:'Potential (can do)',n:`ru-verbs: 食べる → 食べられる. u-verbs: last sound to the え row + る: 読む → 読める. する → できる, くる → こられる.`,q:`
漢字[かんじ]が/百[ひゃく]＿。|読[よ]める|読[よ]まれる / 読[よ]みれる|I can read 100 kanji.
私[わたし]は/＿。|泳[およ]げない|泳[およ]がない / 泳[およ]ぎれない|I can't swim.
辛[から]い/物[もの]が/＿。|食[た]べられる|食[た]べける / 食[た]べさせる|I can eat spicy food.
あしたは/＿。|来[こ]られない|来[く]れない / 来[き]られない|I can't come tomorrow.
日本語[にほんご]が/少[すこ]し/＿。|話[はな]せる|話[はな]される / 話[はな]しえる|I can speak a little Japanese.
運転[うんてん]が/＿？|できる|できれる / しられる|Can you drive?`},
{l:13,t:'そう (looks like), てみる, し',n:`Stem + そう: "looks ~." おいしそう, 降りそう, 簡単そう (drop い, keep な-adjectives as they are). ～てみる: "try doing." ～し lists reasons.`,q:`
この/ケーキ、/＿そう。|おいし|おいしい / おいしく|This cake looks delicious.
雨[あめ]が/＿そうだ。|降[ふ]り|降[ふ]る / 降[ふ]って|It looks like it's about to rain.
この/問題[もんだい]は/＿そうだね。|簡単[かんたん]|簡単[かんたん]な / 簡単[かんたん]だ|This problem looks easy.
この/カレー、/おいしいよ。/食[た]べて＿。|みて|みる / いて|This curry is good. Try it.
安[やす]い＿、/近[ちか]いし、/この/アパートが/いい。|し|て / から|It's cheap, it's close, so I like this apartment.`},
{l:14,t:'ほしい, かもしれない',n:`Xがほしい: "want X" (a thing). It works like an い-adjective. Short form + かもしれない: "might."`,q:`
新[あたら]しい/パソコンが/＿。|ほしい|たい / ほしがる|I want a new computer.
子[こ]どものとき、/犬[いぬ]が/＿。|ほしかった|ほしいだった / ほしくた|I wanted a dog when I was a kid.
明日[あした]は/雪[ゆき]が/降[ふ]る＿。|かもしれない|でしょうない / ほうがいい|It might snow tomorrow.
たけしさんは/今日[きょう]、/＿/かもしれない。|忙[いそが]しい|忙[いそが]しいだ / 忙[いそが]しく|Takeshi might be busy today.
来週[らいしゅう]、/テストが/ある＿。|かもしれない|ほしい / たい|There might be a test next week.`},
{l:14,t:'あげる, くれる, もらう',n:`あげる: give to someone else. くれる: someone gives to me or my family. もらう: receive, with the giver marked by に.`,q:`
私[わたし]は/友[とも]だちに/本[ほん]を/＿。|あげた|くれた / もらった|I gave my friend a book.
母[はは]が/私[わたし]に/セーターを/＿。|くれた|あげた / もらった|My mom gave me a sweater.
私[わたし]は/姉[あね]＿/時計[とけい]を/もらった。|に|を / で|I got a watch from my older sister.
友[とも]だちが/私[わたし]の/妹[いもうと]に/花[はな]を/＿。|くれた|あげた / もらった|My friend gave my younger sister flowers.
疲[つか]れているなら、/少[すこ]し/＿/どう？|休[やす]んだら|休[やす]んで / 休[やす]むら|If you're tired, why not rest a bit?`},
{l:15,t:'Volitional (let\'s)',n:`ru-verbs: 食べよう. u-verbs: last sound to the お row + う: 行こう, 休もう. する → しよう, くる → こよう. ～ようと思っている: "I'm thinking of doing."`,q:`
一緒[いっしょ]に/＿。|食[た]べよう|食[た]べろう / 食[た]べおう|Let's eat together.
週末[しゅうまつ]、/映画[えいが]を/＿か。|見[み]よう|見[み]ろう / 見[み]おう|Want to see a movie this weekend?
ちょっと/＿。|休[やす]もう|休[やす]みよう / 休[やす]まう|Let's take a short break.
一緒[いっしょ]に/＿。|行[い]こう|行[い]きよう / 行[い]くう|Let's go together.
来年[らいねん]、/日本[にほん]に/留学[りゅうがく]しよう＿/思[おも]っている。|と|を / が|I'm thinking of studying abroad in Japan next year.
毎日[まいにち]/運動[うんどう]＿/と思[おも]っている。|しよう|すろう / しろう|I'm thinking of working out every day.`},
{l:15,t:'ておく (do ahead of time)',n:`～ておく: do something now so it's ready for later. In casual speech it often shortens to ～とく.`,q:`
パーティーの/前[まえ]に/飲[の]み物[もの]を/＿/おく。|買[か]って|買[か]い / 買[か]う|I'll buy drinks before the party.
部屋[へや]を/＿/おく。|掃除[そうじ]して|掃除[そうじ]し / 掃除[そうじ]する|I'll clean the room ahead of time.
電車[でんしゃ]の/時間[じかん]を/＿/おいて。|調[しら]べて|調[しら]べ / 調[しら]べる|Look up the train times ahead of time, please.
旅行[りょこう]の/前[まえ]に、/ホテルを/予約[よやく]して＿。|おく|おいた / いる|I'll book the hotel before the trip.`},
{l:16,t:'てあげる, てくれる, てもらう',n:`Add あげる, くれる or もらう to a て-form to say who does a favor for whom. ～ていただけませんか is a polite request.`,q:`
友[とも]だちが/宿題[しゅくだい]を/手伝[てつだ]って＿。|くれた|あげた / もらった|My friend helped me with my homework.
私[わたし]は/弟[おとうと]に/本[ほん]を/読[よ]んで＿。|あげた|くれた / もらった|I read a book to my little brother.
私[わたし]は/先輩[せんぱい]に/駅[えき]まで/送[おく]って＿。|もらった|あげた / くれた|I had my senpai drive me to the station.
写真[しゃしん]を/撮[と]って＿？|くれない|あげない / もらわない|Could you take a picture for me?
日本語[にほんご]を/教[おし]えて＿/ませんか。|いただけ|あげ / さしあげ|Would you be so kind as to teach me Japanese?`},
{l:16,t:'といい, 時, てすみません',n:`～といい: "I hope." ～時: "when." Before 時, 行く means you hadn't arrived yet, and 行った means you were already there.`,q:`
明日[あした]、/晴[は]れる＿/いいね。|と|が / に|I hope it's sunny tomorrow.
日本[にほん]に/＿/時[とき]、/カメラを/買[か]った。|行[い]く|行[い]った / 行[い]って|Before I left for Japan, I bought a camera.
日本[にほん]に/＿/時[とき]、/友[とも]だちに/会[あ]った。|行[い]った|行[い]く / 行[い]って|When I was over in Japan, I met up with a friend.
寂[さび]しい＿、/友[とも]だちに/電話[でんわ]する。|時[とき]|前[まえ] / まで|When I'm lonely, I call a friend.
遅[おそ]くなって＿。|すみません|ください / いいです|Sorry I'm late.`},
{l:17,t:'そうだ (I hear), って, みたい',n:`Short form + そうだ: "I hear that." In casual speech, ～って does the same. ～みたい: "seems like."`,q:`
天気予報[てんきよほう]によると、/明日[あした]は/雨[あめ]が/＿/そうだ。|降[ふ]る|降[ふ]り / 降[ふ]って|The forecast says it'll rain tomorrow.
その/映画[えいが]は/＿/そうだ。|つまらない|つまらな / つまらなく|I hear that movie is boring.
たけしさん、/今日[きょう]/来[こ]ない＿。|って|ので / から|Takeshi says he's not coming today.
あの/人[ひと]は/学生[がくせい]＿。|みたい|そう / ほう|That person seems to be a student.
雨[あめ]が/降[ふ]った＿。|みたい|ほう / こと|Looks like it rained.`},
{l:17,t:'たら, なくてもいい, てから',n:`Short past + ら: "if" or "when." ～なくてもいい: "don't have to." ～てから: "after doing."`,q:`
日本[にほん]に/＿、/すしを/食[た]べたい。|行[い]ったら|行[い]くたら / 行[い]きたら|When I go to Japan, I want to eat sushi.
雨[あめ]が/＿、/出[で]かけない。|降[ふ]ったら|降[ふ]るたら / 降[ふ]りたら|If it rains, I won't go out.
明日[あした]は/学校[がっこう]に/＿/もいい。|来[こ]なくて|来[こ]ないで / 来[き]なくて|You don't have to come to school tomorrow.
全部[ぜんぶ]/＿/もいいよ。|食[た]べなくて|食[た]べないで / 食[た]べなく|You don't have to eat all of it.
宿題[しゅくだい]を/＿/から、/遊[あそ]びに/行[い]く。|して|する / した|I'll go out after I do my homework.`},
{l:18,t:'Pairs of verbs, てしまう',n:`Some verbs come in pairs: 開ける (open something) and 開く (something opens). ～てしまう (casual ～ちゃう): "do completely" or "oops, did it."`,q:`
ドアが/＿。|開[あ]いた|開[あ]けた / 開[あ]かした|The door opened.
電気[でんき]を/＿。|消[け]した|消[き]えた / 消[け]えた|I turned off the light.
授業[じゅぎょう]が/＿。|始[はじ]まった|始[はじ]めた / 始[はじ]まえた|Class has started.
宿題[しゅくだい]を/家[いえ]に/忘[わす]れて＿。|しまった|おいた / みた|I left my homework at home by mistake.
ケーキを/全部[ぜんぶ]/＿/しまった。|食[た]べて|食[た]べ / 食[た]べた|I ate the whole cake. Oops.`},
{l:18,t:'と, ながら, ばよかった',n:`～と: "whenever, as a rule." Stem + ながら: "while." ～ばよかった: "I wish I had."`,q:`
この/ボタンを/押[お]す＿、/ドアが/開[あ]く。|と|が / を|When you press this button, the door opens.
音楽[おんがく]を/＿/ながら/勉強[べんきょう]する。|聞[き]き|聞[き]く / 聞[き]いて|I study while listening to music.
テレビを/見[み]＿/ご飯[はん]を/食[た]べる。|ながら|ても / たり|I eat while watching TV.
もっと/勉強[べんきょう]＿/よかった。|すれば|しれば / するば|I wish I had studied more.
あの/時[とき]、/＿/よかった。|言[い]えば|言[い]うば / 言[い]れば|I wish I'd said it then.`},
{l:19,t:'Honorific verbs',n:`Honorific verbs raise the person you talk about: いらっしゃる (be, go, come), 召し上がる (eat), おっしゃる (say). お + stem + になる works for most verbs.`,q:`
先生[せんせい]は/今[いま]、/研究室[けんきゅうしつ]に/＿。|いらっしゃいます|おります / まいります|The professor is in their office now.
社長[しゃちょう]は/何[なに]を/＿か。|召[め]し上[あ]がります|いただきます / 申[もう]します|What will the company president eat?
先生[せんせい]が/そう/＿。|おっしゃいました|申[もう]しました / 参[まい]りました|The professor said so.
この/本[ほん]を/＿か。|お読[よ]みになりました|お読[よ]みしました / 読[よ]まれさせました|Have you read this book?
「お名前[なまえ]は/何[なん]と/＿か。」|おっしゃいます|申[もう]します / 参[まい]ります|"What is your name?"`},
{l:19,t:'てくれてありがとう, てよかった, はず',n:`～てくれてありがとう: "thanks for doing." ～てよかった: "glad that." ～はず: "should be, is supposed to."`,q:`
手伝[てつだ]って＿/ありがとう。|くれて|あげて / もらって|Thanks for helping me.
日本語[にほんご]を/勉強[べんきょう]して＿。|よかった|いい / ほしい|I'm glad I studied Japanese.
たけしさんは/今日[きょう]/来[く]る＿/だ。|はず|ほう / ため|Takeshi is supposed to come today.
メアリーさんは/もう/寝[ね]ている＿/だ。|はず|ほう / ため|Mary should be asleep by now.`},
{l:20,t:'Humble verbs',n:`Humble verbs lower yourself: 申す (say, be called), 参る (go, come), おる (be), うかがう (visit). お + stem + する is humble for most verbs.`,q:`
私[わたし]は/ジョンと/＿。|申[もう]します|おっしゃいます / いらっしゃいます|My name is John.
明日[あした]、/そちらに/＿。|参[まい]ります|いらっしゃいます / 召[め]し上[あ]がります|I will come to your office tomorrow.
私[わたし]は/東京[とうきょう]に/住[す]んで＿。|おります|いらっしゃいます / ございます|I live in Tokyo.
荷物[にもつ]を/＿/しましょうか。|お持[も]ち|お持[も]って / 持[も]ち|Shall I carry your bags?
先生[せんせい]の/お宅[たく]に/＿。|うかがいました|いらっしゃいました / おっしゃいました|I visited my professor's home.`},
{l:20,t:'ないで, questions inside sentences',n:`～ないで: "without doing." A question can sit inside a sentence with か: 何時に始まるか知っている？ For yes or no questions, use かどうか.`,q:`
朝[あさ]ご飯[はん]を/＿/学校[がっこう]に/来[き]た。|食[た]べないで|食[た]べなくて / 食[た]べないと|I came to school without eating breakfast.
傘[かさ]を/＿/出[で]かけた。|持[も]たないで|持[も]ちないで / 持[も]たなくて|I went out without an umbrella.
何時[なんじ]に/始[はじ]まる＿/知[し]っている？|か|と / が|Do you know what time it starts?
先生[せんせい]が/来[く]る＿/どうか/分[わ]からない。|か|と / の|I don't know whether the teacher is coming.
どこに/行[い]った＿/覚[おぼ]えていない。|か|と / を|I don't remember where I went.`},
{l:21,t:'Passive',n:`ru-verbs: 食べられる. u-verbs: あ row + れる: 踏む → 踏まれる. する → される, くる → こられる. Often used when something bad happens to you.`,q:`
電車[でんしゃ]で/足[あし]を/＿。|踏[ふ]まれた|踏[ふ]んだ / 踏[ふ]まされた|Someone stepped on my foot on the train.
先生[せんせい]に/＿。|しかられた|しかった / しかれた|I got scolded by the teacher.
弟[おとうと]に/ケーキを/＿。|食[た]べられた|食[た]べた / 食[た]べさせた|My little brother ate my cake.
雨[あめ]に/＿。|降[ふ]られた|降[ふ]った / 降[ふ]りれた|I got caught in the rain.
友[とも]だちに/＿。|笑[わら]われた|笑[わら]れた / 笑[わら]った|My friend laughed at me.`},
{l:21,t:'てある, 間に, てほしい',n:`～てある: someone did it on purpose and it stays that way. ～間に: "while." ～てほしい: "want someone to do."`,q:`
窓[まど]が/開[あ]けて＿。|ある|いる / おく|The window has been left open.
壁[かべ]に/絵[え]が/かけて＿。|ある|いる / いく|A picture has been hung on the wall.
母[はは]が/寝[ね]ている＿、/掃除[そうじ]をした。|間[あいだ]に|ながら / 前[まえ]に|I cleaned while my mom was asleep.
友[とも]だちに/もっと/話[はな]して＿。|ほしい|たい / みたい|I want my friend to talk more.
弟[おとうと]に/ゲームを/やめて＿。|ほしい|たい / おく|I want my little brother to stop gaming.`},
{l:22,t:'Causative, なさい',n:`ru-verbs: 食べさせる. u-verbs: あ row + せる: 書かせる. する → させる, くる → こさせる. "Make" or "let" someone do it. Stem + なさい is a parent's or teacher's command.`,q:`
母[はは]は/私[わたし]に/野菜[やさい]を/＿。|食[た]べさせた|食[た]べられた / 食[た]べさせられた|My mom made me eat vegetables.
先生[せんせい]は/学生[がくせい]に/作文[さくぶん]を/＿。|書[か]かせた|書[か]かれた / 書[か]きさせた|The teacher made the students write essays.
父[ちち]は/私[わたし]に/車[くるま]を/＿/くれた。|運転[うんてん]させて|運転[うんてん]されて / 運転[うんてん]して|My dad let me drive his car.
早[はや]く/＿なさい。|寝[ね]|寝[ね]る / 寝[ね]て|Go to bed early.
野菜[やさい]を/食[た]べ＿。|なさい|ください / なさる|Eat your vegetables.`},
{l:22,t:'ば, のに, のように',n:`ば: "if." ru-verbs: 食べれば. u-verbs: え row + ば: 行けば. い-adjectives: 安ければ. のに: "even though." Xのような, Xのように: "like X."`,q:`
毎日[まいにち]/練習[れんしゅう]＿、/上手[じょうず]に/なるよ。|すれば|するば / しれば|If you practice every day, you'll get better.
安[やす]＿、/買[か]う。|ければ|いれば / くば|If it's cheap, I'll buy it.
薬[くすり]を/飲[の]めば、/＿/なる。|よく|いい / いく|If you take medicine, you'll get better.
たくさん/勉強[べんきょう]した＿、/試験[しけん]に/落[お]ちた。|のに|ので / から|Even though I studied a lot, I failed the exam.
先生[せんせい]＿/ような/人[ひと]に/なりたい。|の|な / が|I want to be someone like my teacher.
日本人[にほんじん]の/＿/日本語[にほんご]を/話[はな]したい。|ように|ような / よう|I want to speak Japanese like a native speaker.`},
{l:23,t:'Causative-passive',n:`"Be made to do." ru-verbs: 食べさせられる. u-verbs: あ row + せられる, or the short あ row + される: 飲まされる. する → させられる.`,q:`
子[こ]どものとき、/母[はは]に/野菜[やさい]を/＿。|食[た]べさせられた|食[た]べさせた / 食[た]べられた|As a kid, my mom made me eat vegetables.
先輩[せんぱい]に/お酒[さけ]を/＿。|飲[の]まされた|飲[の]ませた / 飲[の]まれた|My senpai made me drink.
毎日[まいにち]/部屋[へや]を/＿。|掃除[そうじ]させられる|掃除[そうじ]させる / 掃除[そうじ]される|I get made to clean my room every day.
一時間[いちじかん]も/＿。|待[ま]たされた|待[ま]たせた / 待[ま]たれた|I was made to wait a whole hour.`},
{l:23,t:'ても, ことにする, まで, 方',n:`～ても: "even if." ～ことにする: "decide to." ～ことにしている: "make a point of." ～まで: "until." Stem + 方: "how to."`,q:`
雨[あめ]が/＿、/行[い]く。|降[ふ]っても|降[ふ]ったら / 降[ふ]っては|I'll go even if it rains.
高[たか]＿、/買[か]う。|くても|いても / かっても|I'll buy it even if it's expensive.
来年[らいねん]、/日本[にほん]に/留学[りゅうがく]する＿/にした。|こと|もの / の|I've decided to study abroad in Japan next year.
毎日[まいにち]/日記[にっき]を/書[か]く/ことに＿。|している|いる / する|I make a point of writing in my journal every day.
先生[せんせい]が/来[く]る＿、/ここで/待[ま]とう。|まで|までに / から|Let's wait here until the teacher comes.
この/漢字[かんじ]の/読[よ]み＿/を教[おし]えて。|方[かた]|こと / もの|Tell me how to read this kanji.`},
// ---------- Quartet I (l 101-106 = Quartet lessons 1-6). Our own sentences, words at JLPT N3 or easier. ----------
{l:101,t:'なら (if it is X, then)',n:`なら picks up a topic or plan someone just mentioned and gives advice or an opinion about it. It follows a noun or a plain-form verb or adjective: 魚[さかな]ならこの店[みせ]がいい.`,q:`
日本語[にほんご]の/辞書[じしょ]を/買[か]う＿、/この/本屋[ほんや]が/いいよ。|なら|たら / ても|If you're going to buy a Japanese dictionary, this bookstore is good.
「明日[あした]、/大阪[おおさか]に/行[い]くんだ」/「大阪[おおさか]＿、/おいしいものを/食[た]べてきて」|なら|から / まで|"I'm going to Osaka tomorrow." "If you're going to Osaka, go eat something good."
疲[つか]れている＿、/今日[きょう]は/早[はや]く/寝[ね]たほうがいいよ。|なら|のに / まで|If you're tired, you should go to bed early today.
料理[りょうり]の/こと＿、/母[はは]に/聞[き]くのが/一番[いちばん]だよ。|なら|ので / のに|When it comes to cooking, asking my mom is the best.
雨[あめ]が/降[ふ]っている＿、/駅[えき]まで/車[くるま]で/送[おく]るよ。|なら|ば / ほど|If it's raining, I'll drive you to the station.`},
{l:101,t:'とおり・どおり (as, just as)',n:`とおり means "in the same way as". It follows a plain verb (often past) or a noun + の; right after a bare noun it becomes どおり: 予定[よてい]どおり.`,q:`
先生[せんせい]が/言[い]った＿/書[か]いたら、/うまくいった。|とおり|ほど / より|When I wrote it the way the teacher said, it went well.
地図[ちず]の＿/歩[ある]いたのに、/道[みち]に/迷[まよ]った。|とおり|ほど / より|I walked just as the map showed, but I still got lost.
電車[でんしゃ]は/時間[じかん]＿/駅[えき]に/着[つ]いた。|どおり|とおり / ばかり|The train arrived at the station right on time.
思[おも]った＿、/この/ケーキは/すごく/甘[あま]かった。|とおり|ほど / だけ|Just as I thought, this cake was really sweet.
説明書[せつめいしょ]に/書[か]いてある＿/やったけど、/動[うご]かない。|とおり|ほど / ばかり|I did it exactly as the instructions say, but it won't work.`},
{l:101,t:'らしい (seems, I hear)',n:`らしい after a plain-form verb, i-adjective or bare noun says something seems true based on what you heard or saw. It keeps some distance: the speaker is passing on information, not claiming it firsthand.`,q:`
明日[あした]は/雨[あめ]＿よ。/テレビで/言[い]ってた。|らしい|そう / よう|Apparently it'll rain tomorrow. They said so on TV.
駅前[えきまえ]の/新[あたら]しい/店[みせ]、/人気[にんき]＿ね。|らしい|らしく / ような|The new shop in front of the station seems to be popular.
山田[やまだ]さんの/お父[とう]さんは/医者[いしゃ]＿。|らしい|そう / よう|I hear Yamada's father is a doctor.
部長[ぶちょう]は/今日[きょう]、/会社[かいしゃ]に/来[こ]ない＿。|らしい|らしく / ような|It seems the department head isn't coming to the office today.
あの/二人[ふたり]、/最近[さいきん]/別[わか]れた＿よ。|らしい|らしく / そうに|I heard those two broke up recently.`},
{l:101,t:'らしい (typical of, like a true ~)',n:`Noun + らしい describes something that has the typical qualities of that noun: 子供[こども]らしい絵[え] is a picture just like a child would draw. It conjugates like an i-adjective (らしく, らしくない).`,q:`
今日[きょう]は/春[はる]＿/暖[あたた]かい/日[ひ]だね。|らしい|そうな / ような|Today is a warm, spring-like day.
すぐ/あきらめる/なんて、/君[きみ]＿/ないね。|らしく|らしい / らしさ|Giving up so fast isn't like you.
学生[がくせい]は/学生[がくせい]＿/もっと/勉強[べんきょう]しなさい。|らしく|らしい / ように|Students should act like students and study more.
本[ほん]が/多[おお]くて、/先生[せんせい]＿/部屋[へや]だ。|らしい|らしさ / ような|There are lots of books; it's a room just like a teacher's.
京都[きょうと]＿/静[しず]かな/町[まち]を/歩[ある]いた。|らしい|らしさ / そうな|We walked through quiet streets typical of Kyoto.`},
{l:101,t:'ため(に) (purpose: in order to)',n:`Dictionary-form verb or noun + の + ため(に) gives a purpose. Use it with actions you control; with potential or non-volitional verbs Japanese uses ように instead.`,q:`
留学[りゅうがく]する＿/毎日[まいにち]/アルバイトを/している。|ために|ように / ほど|I work a part-time job every day so that I can study abroad.
健康[けんこう]の＿、/毎朝[まいあさ]/三十分[さんじゅっぷん]/歩[ある]いている。|ために|ように / ので|For my health, I walk thirty minutes every morning.
家[いえ]を/買[か]う＿、/お金[かね]を/ためています。|ために|ように / ほど|I'm saving money to buy a house.
子供[こども]の＿/料理[りょうり]を/習[なら]い始[はじ]めた。|ために|ほど / から|I started learning to cook for my kids.
日本[にほん]の/大学[だいがく]に/入[はい]る＿、/日本語[にほんご]を/勉強[べんきょう]している。|ために|ほど / ばかり|I'm studying Japanese to get into a Japanese university.`},
{l:101,t:'きっかけ (trigger, what got you started)',n:`きっかけ is a noun for the thing that started something. Common frames: Noun + を・が きっかけに, or ～のがきっかけで. It's often used for how you got into a hobby or met someone.`,q:`
旅行[りょこう]を＿、/日本[にほん]の/料理[りょうり]に/興味[きょうみ]を/持[も]った。|きっかけに|ために / ように|The trip got me interested in Japanese food.
アニメを/見[み]たのが＿/日本語[にほんご]を/始[はじ]めた。|きっかけで|ためで / ようで|Watching anime is what got me started on Japanese.
田中[たなか]さんと/話[はな]すように/なった＿は/何[なん]ですか。|きっかけ|ため / ように|What got you talking with Tanaka?
引[ひ]っ越[こ]しを＿、/古[ふる]い/服[ふく]を/全部[ぜんぶ]/捨[す]てた。|きっかけに|ばかりに / までに|Moving gave me the push to throw out all my old clothes.
病気[びょうき]に/なったのが＿、/毎日[まいにち]/運動[うんどう]を/始[はじ]めた。|きっかけで|ほどで / ためで|Getting sick is what made me start exercising every day.`},
{l:101,t:'ようになる (come to be able to, start doing)',n:`Dictionary or potential form + ようになる shows a change over time: something you couldn't do, or didn't do, becomes possible or normal. It's usually in the past: ようになった.`,q:`
毎日[まいにち]/練習[れんしゅう]して、/ギターが/弾[ひ]ける＿。|ようになった|ことにした / そうになった|I practiced every day and now I can play the guitar.
日本[にほん]に/来[き]てから、/生[なま]の/魚[さかな]が/食[た]べられる＿。|ようになった|ことにした / ばかりだった|Since coming to Japan, I've become able to eat raw fish.
一歳[いっさい]になって、/娘[むすめ]が/歩[ある]ける＿。|ようになった|ことになった / そうになった|Now that she's one, my daughter can walk.
眼鏡[めがね]を/かけたら、/黒板[こくばん]の/字[じ]が/見[み]える＿。|ようになった|ことにした / ばかりだった|Once I put on glasses, I could see the writing on the blackboard.
日本語[にほんご]の/ニュースが/少[すこ]し/わかる＿。|ようになった|ことにした / そうになった|I've started to understand the Japanese news a little.`},
{l:101,t:'ようにする (make a point of)',n:`Dictionary form or ない-form + ようにする means you make an effort to do (or not do) something. ようにしている describes an ongoing habit you work at; ようにしてください is a soft request.`,q:`
健康[けんこう]のために、/毎日[まいにち]/野菜[やさい]を/食[た]べる＿。|ようにしている|そうにしている / ためにしている|For my health, I make a point of eating vegetables every day.
授業[じゅぎょう]に/遅[おく]れない＿/してください。|ように|ために / ほどに|Please make sure you're not late for class.
寝[ね]る前[まえ]は/テレビを/見[み]ない＿/している。|ように|ために / ばかり|I try not to watch TV before bed.
大事[だいじ]な/ことは/すぐ/メモする＿/しています。|ように|ために / そうに|I make a point of writing down important things right away.
夜[よる]/遅[おそ]く/食[た]べない＿/したら、/体[からだ]が/軽[かる]くなった。|ように|ほどに / そうに|Once I made a point of not eating late at night, I felt lighter.`},
{l:101,t:'によると・によれば (according to)',n:`Noun + によると or によれば names where information came from. The sentence usually ends in a hearsay form like そうだ or らしい.`,q:`
今朝[けさ]の/ニュース＿、/駅前[えきまえ]で/火事[かじ]が/あったそうだ。|によると|にとって / によって|According to this morning's news, there was a fire in front of the station.
母[はは]の/話[はなし]＿、/兄[あに]は/来月[らいげつ]/結婚[けっこん]するらしい。|によると|にとって / について|According to my mom, my brother is getting married next month.
医者[いしゃ]＿、/この/薬[くすり]は/一日[いちにち]/三回[さんかい]/飲[の]むそうです。|によれば|に対[たい]して / にとって|According to the doctor, you take this medicine three times a day.
新聞[しんぶん]＿、/今年[ことし]の/夏[なつ]は/特[とく]に/暑[あつ]くなるらしい。|によると|によって / として|According to the newspaper, this summer will be especially hot.
天気予報[てんきよほう]＿、/週末[しゅうまつ]は/晴[は]れるそうだ。|によれば|にとって / までに|According to the weather forecast, it'll be sunny this weekend.`},
{l:102,t:'連用形[れんようけい] (stem as a written "and")',n:`In writing, the masu-stem of a verb (起[お]き、) or the く form of an i-adjective (高[たか]く、) can join two clauses in place of the て-form. It sounds formal, so you see it in news, reports and essays.`,q:`
毎朝[まいあさ]/六時[ろくじ]に＿、/七時[しちじ]に/家[いえ]を/出[で]る。|起[お]き|起[お]きる / 起[お]きた|I get up at six every morning and leave home at seven.
この/町[まち]は/冬[ふゆ]が＿、/雪[ゆき]も/多[おお]い。|寒[さむ]く|寒[さむ]い / 寒[さむ]さ|Winters in this town are cold, and there's a lot of snow too.
駅[えき]で/電車[でんしゃ]を＿、/会社[かいしゃ]まで/歩[ある]いた。|降[お]り|降[お]りる / 降[お]りた|I got off the train at the station and walked to the office.
田中[たなか]さんは/背[せ]が＿、/足[あし]も/速[はや]い。|高[たか]く|高[たか]い / 高[たか]さ|Tanaka is tall and also a fast runner.
会議[かいぎ]では/まず/結果[けっか]を＿、/次[つぎ]に/問題[もんだい]を/話[はな]し合[あ]った。|説明[せつめい]し|説明[せつめい]する / 説明[せつめい]した|At the meeting, we first explained the results, then discussed the problems.`},
{l:102,t:'ずに (without doing)',n:`ない-form minus ない + ずに means "without doing". It means the same as ないで but sounds more written. する becomes せずに, and 来[く]る becomes 来[こ]ずに.`,q:`
朝[あさ]ご飯[はん]を＿/学校[がっこう]に/行[い]った。|食[た]べずに|食[た]べるずに / 食[た]べないずに|I went to school without eating breakfast.
宿題[しゅくだい]を＿/寝[ね]て/しまった。|せずに|しずに / さずに|I went to sleep without doing my homework.
傘[かさ]を＿/出[で]かけたら、/雨[あめ]に/降[ふ]られた。|持[も]たずに|持[も]ちずに / 持[も]つずに|I went out without an umbrella and got caught in the rain.
誰[だれ]にも＿/会社[かいしゃ]を/休[やす]んだ。|言[い]わずに|言[い]いずに / 言[い]うずに|I took the day off work without telling anyone.
辞書[じしょ]を＿/この/本[ほん]が/読[よ]めるように/なりたい。|使[つか]わずに|使[つか]いずに / 使[つか]わないずに|I want to be able to read this book without using a dictionary.`},
{l:102,t:'てくる (change up to now, come toward)',n:`て-form + くる shows a change that has built up until now (暖[あたた]かくなってきた), or movement toward the speaker. It often comes with なる and words like だんだん or 最近[さいきん].`,q:`
三月[さんがつ]に/なって、/だんだん/暖[あたた]かく/なって＿ね。|きた|おいた / あった|It's March now, and it's slowly getting warmer.
向[む]こうから/大[おお]きな/犬[いぬ]が/走[はし]って＿。|きた|おいた / あった|A big dog came running toward me from over there.
日本[にほん]に/来[き]て/一年[いちねん]、/やっと/生活[せいかつ]に/慣[な]れて＿。|きた|いく / おく|It's been a year since I came to Japan, and I'm finally getting used to life here.
最近[さいきん]、/目[め]が/少[すこ]しずつ/悪[わる]く/なって＿。|きた|おく / ある|Lately my eyesight has been getting a little worse.
この/店[みせ]は/もう/五十年[ごじゅうねん]も/同[おな]じ/味[あじ]を/守[まも]って＿。|きた|いく / おく|This shop has kept the same flavor for fifty years now.`},
{l:102,t:'ていく (change from now on, go away)',n:`て-form + いく shows a change that will continue from now into the future (増[ふ]えていく), or movement away from the speaker.`,q:`
これから/この/町[まち]の/人口[じんこう]は/減[へ]って＿だろう。|いく|きた / おく|From now on, this town's population will probably keep shrinking.
鳥[とり]が/空[そら]へ/高[たか]く/飛[と]んで＿。|いった|きた / おいた|The bird flew off high into the sky.
年[とし]を/取[と]ると、/体[からだ]は/少[すこ]しずつ/弱[よわ]く/なって＿。|いく|きた / おく|As you get older, your body slowly gets weaker.
これからも/この/町[まち]で/ずっと/暮[く]らして＿/つもりです。|いく|くる / おく|I plan to keep living in this town from now on.
卒業[そつぎょう]しても、/この/友達[ともだち]とは/ずっと/付[つ]き合[あ]って＿たい。|いき|き / しまい|Even after graduation, I want to stay close with these friends.`},
{l:102,t:'しか～ない (nothing but, only)',n:`Noun (with or without a particle) + しか + a negative verb means "only", and it stresses that the amount is less than you'd like. The verb must be negative.`,q:`
財布[さいふ]に/百円[ひゃくえん]＿/入[はい]っていない。|しか|だけ / まで|I only have 100 yen in my wallet.
この/村[むら]には/店[みせ]が/一軒[いっけん]＿/ない。|しか|だけ / ほど|There's only one shop in this village.
テストまで/あと/三日[みっか]＿/ないよ。|しか|だけ / まで|There are only three days left until the test.
昨日[きのう]は/忙[いそが]しくて、/四時間[よじかん]＿/寝[ね]られなかった。|しか|だけ / より|I was so busy yesterday that I only got four hours of sleep.
彼[かれ]は/肉[にく]＿/食[た]べないから、/野菜[やさい]の/料理[りょうり]は/いらない。|しか|だけ / より|He eats nothing but meat, so we don't need any vegetable dishes.`},
{l:102,t:'ことにする (decide to)',n:`Verb dictionary or ない-form + ことにする means you decide to do something. ことにしている means it's a personal rule or habit you keep.`,q:`
来年[らいねん]の/夏[なつ]、/友達[ともだち]と/沖縄[おきなわ]へ/行[い]く＿。|ことにした|ことがした / そうにした|I've decided to go to Okinawa with a friend next summer.
体[からだ]に/悪[わる]いから、/お酒[さけ]は/もう/飲[の]まない＿。|ことにした|ことがした / ばかりにした|It's bad for my health, so I've decided not to drink anymore.
迷[まよ]ったけど、/赤[あか]い/方[ほう]を/買[か]う＿よ。|ことにした|ことをした / そうにした|I went back and forth, but I've decided to buy the red one.
毎晩[まいばん]/寝[ね]る前[まえ]に/日記[にっき]を/書[か]く＿います。|ことにして|ことをして / ことがして|I make it a rule to write in my diary every night before bed.
雨[あめ]だし、/今日[きょう]の/練習[れんしゅう]は/やめる＿。|ことにしよう|ことをしよう / ようになろう|It's raining, so let's call off today's practice.`},
{l:102,t:'気[き] (set phrases with 気[き])',n:`気 appears in many set phrases about feelings and attention: 気が合う (get along), 気にする (worry about), 気になる (be on your mind), 気が短い (short-tempered), 気が楽になる (feel relieved). The particle and verb are fixed, so learn them as chunks.`,q:`
田中[たなか]さんとは/趣味[しゅみ]が/同[おな]じで、/とても/＿。|気[き]が合[あ]う|気[き]を合[あ]う / 気[き]に合[あ]う|Tanaka and I have the same hobbies, so we really get along.
小[ちい]さい/ミスだから、/そんなに/＿ないで。|気[き]にし|気[き]がし / 気[き]をし|It's a small mistake, so don't worry about it so much.
昨日[きのう]の/ドラマの/最後[さいご]が/＿/眠[ねむ]れなかった。|気[き]になって|気[き]にして / 気[き]をつけて|The ending of yesterday's drama was on my mind, and I couldn't sleep.
兄[あに]は/＿から、/すぐ/怒[おこ]る。|気[き]が短[みじか]い|気[き]が長[なが]い / 気[き]に短[みじか]い|My older brother is short-tempered, so he gets angry right away.
試験[しけん]が/終[お]わって、/やっと/＿/楽[らく]に/なった。|気[き]が|気[き]に / 気[き]を|The exam is over and I finally feel relieved.`},
{l:102,t:'に気[き]がつく (notice)',n:`Noun + に気がつく (or 気づく) means to notice something. For a whole clause, use ～ことに気がつく or ～のに気がつく. Don't mix it up with 気をつける (be careful).`,q:`
家[いえ]に/帰[かえ]ってから、/財布[さいふ]が/ない/こと＿。|に気[き]がついた|に気[き]をつけた / を気[き]がついた|After I got home, I noticed my wallet was gone.
髪[かみ]を/切[き]ったのに、/夫[おっと]は/全然[ぜんぜん]/＿/くれなかった。|気[き]がついて|気[き]をつけて / 気[き]がして|I got a haircut, but my husband didn't notice at all.
電車[でんしゃ]を/降[お]りてから、/傘[かさ]を/忘[わす]れたの＿。|に気[き]がついた|を気[き]がついた / に気[き]をつけた|After getting off the train, I realized I'd left my umbrella.
先生[せんせい]は/私[わたし]の/間違[まちが]い＿/すぐ/気[き]がついた。|に|を / で|The teacher noticed my mistake right away.
駅[えき]で/先生[せんせい]が/近[ちか]くに/いたのに、/全然[ぜんぜん]/＿。|気[き]がつかなかった|気[き]をつけなかった / 気[き]がしなかった|My teacher was right near me at the station, but I didn't notice at all.`},
{l:102,t:'に気[き]をつける (be careful of)',n:`Noun + に気をつける means to be careful about or watch out for something. With a verb, use ように: 遅[おく]れないように気をつける.`,q:`
雨[あめ]の日[ひ]は/車[くるま]＿/気[き]をつけてね。|に|を / が|Watch out for cars on rainy days.
最近[さいきん]/寒[さむ]いので、/風邪[かぜ]に/＿/ください。|気[き]をつけて|気[き]がついて / 気[き]にして|It's been cold lately, so please be careful not to catch a cold.
夜[よる]/一人[ひとり]で/歩[ある]く/ときは、/十分[じゅうぶん]/＿ください。|気[き]をつけて|気[き]がついて / 気[き]になって|Please be very careful when you walk alone at night.
健康[けんこう]の/ために、/食[た]べる/もの＿/気[き]をつけている。|に|を / が|I watch what I eat for my health.
忘[わす]れ物[もの]を/しない/ように/＿。|気[き]をつけよう|気[き]がつこう / 気[き]になろう|Let's be careful not to leave anything behind.`},
{l:102,t:'ば～ほど (the more... the more)',n:`Say the same word twice: ば-form, then dictionary form + ほど, for "the more X, the more Y". い-adjectives use ければ～いほど; な-adjectives use なら～なほど.`,q:`
時間[じかん]が/たてば/たつ＿/問題[もんだい]は/大[おお]きくなる。|ほど|まで / ばかり|The more time passes, the bigger the problem gets.
この/本[ほん]は/読[よ]めば/読[よ]む＿/わからなくなる。|ほど|まで / しか|The more I read this book, the less I understand it.
野菜[やさい]は/新[あたら]しければ/新[あたら]しい＿/おいしい。|ほど|より / まで|The fresher vegetables are, the better they taste.
部屋[へや]は/＿/広[ひろ]いほど/いいね。|広[ひろ]ければ|広[ひろ]くて / 広[ひろ]さ|The bigger a room is, the better.
ピアノは/練習[れんしゅう]を/＿/するほど/上手[じょうず]になる。|すれば|して / する|The more you practice piano, the better you get.`},
{l:102,t:'まるで～ようだ (just like, as if)',n:`まるで strengthens a comparison with ようだ (or みたいだ): まるで夢[ゆめ]のようだ. Nouns take の before ようだ; verbs and adjectives use the plain form. ような comes before a noun and ように before a verb.`,q:`
今日[きょう]は/暖[あたた]かくて、/まるで/春[はる]の＿。|ようだ|そうだ / らしい|It's so warm today, it's just like spring.
彼女[かのじょ]は/日本語[にほんご]が/上手[じょうず]で、/まるで/日本人[にほんじん]の＿/話[はな]す。|ように|ような / ようだ|Her Japanese is so good that she speaks just like a Japanese person.
＿/夢[ゆめ]を/見[み]ている/ような/一日[いちにち]だった。|まるで|もし / たとえ|It was a day just like a dream.
父[ちち]は/まるで/子供[こども]の＿/顔[かお]で/笑[わら]った。|ような|ように / ようだ|My dad laughed with a face just like a little kid's.
雪[ゆき]で/町[まち]が/白[しろ]くなって、/＿/別[べつ]の国[くに]に/来[き]たようだ。|まるで|もし / たとえ|The snow turned the town white; it's as if I'd come to another country.`},
{l:102,t:'ことになる (it has been decided that)',n:`Verb dictionary or ない-form + ことになる means something got decided, usually by someone else or by circumstances, not by the speaker alone. ことになっている describes a rule or a fixed arrangement.`,q:`
部長[ぶちょう]に/言[い]われて、/来月[らいげつ]から/大阪[おおさか]で/働[はたら]く＿。|ことになった|ようになった / ことがあった|My boss told me, and it's been decided that I'll work in Osaka from next month.
二人[ふたり]は/来年[らいねん]の/春[はる]に/結婚[けっこん]する＿/そうだ。|ことになった|ようになった / ことがあった|I hear it's been decided that the two of them will marry next spring.
急[きゅう]に/父[ちち]の/仕事[しごと]で、/アメリカに/引[ひ]っ越[こ]す＿。|ことになった|ことがあった / ようにした|Because of my father's job, it was suddenly decided that we'd move to America.
来週[らいしゅう]の/会議[かいぎ]では/私[わたし]が/説明[せつめい]を/する＿/ました。|ことになり|ことがあり / ようになり|It's been decided that I'll give the explanation at next week's meeting.
日本[にほん]では/車[くるま]は/左[ひだり]を/走[はし]る＿/いる。|ことになって|ことにして / ことをして|In Japan, the rule is that cars drive on the left.`},
{l:103,t:'うちに (while, before something changes)',n:`Dictionary or ている-form verb, adjective, or noun + の + うちに means doing something while a state lasts, before it changes: 若[わか]いうちに. With ている it can also mean something happened during that time without you noticing.`,q:`
温[あたた]かい＿/早[はや]く/食[た]べてね。|うちに|までに / ほど|Eat it quickly while it's warm.
若[わか]い＿、/いろいろな/国[くに]を/旅行[りょこう]したい。|うちに|までに / ばかりに|I want to travel to lots of countries while I'm young.
本[ほん]を/読[よ]んでいる＿、/眠[ねむ]ってしまった。|うちに|あとで / までに|I fell asleep while I was reading a book.
日本[にほん]に/いる＿、/富士山[ふじさん]に/登[のぼ]りたい。|うちに|ほど / あとで|I want to climb Mt. Fuji while I'm in Japan.
まだ/明[あか]るい＿/帰[かえ]りましょう。|うちに|あとで / までに|Let's head home while it's still light.`},
{l:103,t:'ないうちに (before ~ happens)',n:`ない-form + うちに means "before something happens", usually something you don't want: 雨[あめ]が降[ふ]らないうちに. It stresses doing it while you still can.`,q:`
雨[あめ]が/降[ふ]ら＿/帰[かえ]ろう。|ないうちに|ないまでに / なくうちに|Let's go home before it starts raining.
忘[わす]れ＿/メモして/おこう。|ないうちに|ないまでに / ないあとで|I'll write it down before I forget.
暗[くら]く/なら＿、/家[いえ]に/着[つ]きたい。|ないうちに|ないあとで / ないほど|I want to get home before it gets dark.
子供[こども]が/起[お]き＿、/掃除[そうじ]を/すませよう。|ないうちに|ないまでに / ないあとで|Let's finish the cleaning before the kids wake up.
安[やす]い/チケットが/なくなら＿/早[はや]く/買[か]おう。|ないうちに|ないほど / なくうちに|Let's buy them soon, before the cheap tickets are gone.`},
{l:103,t:'何[なん]といっても (above all)',n:`何といっても introduces what the speaker sees as the most important point, "above all" or "whatever anyone says": 夏[なつ]は何[なん]といってもかき氷[ごおり]だ. It usually comes right before the thing being named.`,q:`
日本[にほん]の/冬[ふゆ]は、/＿/温泉[おんせん]が/一番[いちばん]だ。|何[なん]といっても|何[なに]か / 何[なん]でも|In a Japanese winter, nothing beats a hot spring.
この/店[みせ]の/いい/ところは、/＿/安[やす]さだ。|何[なん]といっても|何[なん]でも / 何[なに]かと|The best thing about this shop is, above all, the low prices.
＿/健康[けんこう]が/一番[いちばん]/大切[たいせつ]だよ。|何[なん]といっても|何[なに]も / 何[なん]とか|Above all, your health is what matters most.
京都[きょうと]と/言[い]えば、/＿/お寺[てら]でしょう。|何[なん]といっても|何[なに]か / 何[なん]でも|When you think of Kyoto, it's the temples, hands down.
彼[かれ]が/人気[にんき]なのは、/＿/話[はなし]が/面白[おもしろ]いからだ。|何[なん]といっても|何[なん]とか / 何[なに]も|The main reason he's popular is that he's so fun to talk to.`},
{l:103,t:'にとって (for, from the standpoint of)',n:`Noun + にとって gives the viewpoint from which something is judged: 私[わたし]にとって大切[たいせつ]な人[ひと]. What follows is usually an evaluation like 大切, 難[むずか]しい or 便利[べんり]. For an action done for someone, use のために instead.`,q:`
外国人[がいこくじん]＿、/漢字[かんじ]は/やっぱり/難[むずか]しい。|にとって|について / によって|For foreigners, kanji really is hard.
この/写真[しゃしん]は/私[わたし]＿/一番[いちばん]/大切[たいせつ]な/ものです。|にとって|について / によって|This photo is the most precious thing to me.
子供[こども]＿、/夏休[なつやす]みは/一年[いちねん]で/一番[いちばん]/楽[たの]しい/時間[じかん]だ。|にとって|に対[たい]して / までに|For kids, summer vacation is the most fun time of the year.
車[くるま]が/ない私[わたし]＿、/この/バスは/とても/便利[べんり]だ。|にとって|について / によって|For me, since I don't have a car, this bus is really convenient.
祖母[そぼ]＿/この/町[まち]は/思[おも]い出[で]の/場所[ばしょ]だ。|にとって|として / について|For my grandmother, this town is a place full of memories.`},
{l:103,t:'として (as, in the role of)',n:`Noun + として gives a role, status or capacity: 通訳[つうやく]として働[はたら]く (work as an interpreter). Before a noun it becomes としての.`,q:`
姉[あね]は/医者[いしゃ]＿/病院[びょういん]で/働[はたら]いている。|として|にとって / について|My older sister works at a hospital as a doctor.
この/箱[はこ]を/テーブル＿/使[つか]っている。|として|にとって / によって|I'm using this box as a table.
留学生[りゅうがくせい]＿/日本[にほん]に/来[き]て、/もう/二年[にねん]になる。|として|にとって / について|It's already been two years since I came to Japan as an exchange student.
親[おや]＿/責任[せきにん]を/もっと/考[かんが]えてください。|としての|によっての / までの|Please think more about your responsibility as a parent.
田中[たなか]さんは/チームの/キャプテン＿/みんなを/まとめた。|として|にとって / によると|As team captain, Tanaka brought everyone together.`},
{l:103,t:'ために (because of, cause)',n:`Plain form (noun + の, な-adjective + な) + ために can give a cause, often for a bad or unusual result. It's formal, for news, notices and polite explanations: 事故[じこ]のために電車[でんしゃ]が遅[おく]れた. The second half states what happened, so it can't be a request, suggestion or plan.`,q:`
大雪[おおゆき]の＿、/電車[でんしゃ]が/止[と]まった。|ために|ように / までに|The trains stopped because of the heavy snow.
事故[じこ]が/あった＿、/道[みち]が/とても/混[こ]んでいる。|ために|ように / のに|The roads are very crowded because there was an accident.
熱[ねつ]が/あった＿、/会社[かいしゃ]を/休[やす]みました。|ために|ように / ほど|I had a fever, so I took the day off work.
準備[じゅんび]が/足[た]りなかった＿、/試合[しあい]に/負[ま]けてしまった。|ために|ように / までに|We lost the match because we weren't prepared enough.
道[みち]が/せまい＿、/大[おお]きな/車[くるま]は/通[とお]れない。|ために|ように / までに|Large vehicles can't get through because the road is narrow.`},
{l:103,t:'によって・による (by, depending on, due to)',n:`Noun + によって has several uses: it can give a cause, the doer in a passive sentence, a means, or "it varies depending on" (人[ひと]によって違[ちが]う). Before a noun it becomes による.`,q:`
考[かんが]え方[かた]は/人[ひと]＿/違[ちが]う。|によって|にとって / について|Ways of thinking differ from person to person.
この/歌[うた]は/若[わか]い/学生[がくせい]＿/作[つく]られた。|によって|にとって / によると|This song was written by a young student.
地震[じしん]＿/けが人[にん]は/いなかった。|による|にとって / について|No one was injured in the earthquake.
季節[きせつ]＿、/この/山[やま]の/色[いろ]は/変[か]わる。|によって|による / として|The colors of this mountain change with the seasons.
大雨[おおあめ]＿、/試合[しあい]は/中止[ちゅうし]になった。|によって|にとって / として|The match was canceled due to heavy rain.`},
{l:103,t:'べき (should)',n:`Dictionary form + べきだ means "should" and gives a strong opinion about what's right. する can be するべき or すべき. The negative is べきではない, and べきだった means "should have".`,q:`
約束[やくそく]は/必[かなら]ず/＿だ。|守[まも]るべき|守[まも]りべき / 守[まも]ったべき|You should always keep your promises.
体[からだ]の/調子[ちょうし]が/悪[わる]い/ときは、/＿だよ。|休[やす]むべき|休[やす]みべき / 休[やす]んだべき|When you're not feeling well, you should rest.
学生[がくせい]は/もっと/本[ほん]を/＿だと/思[おも]う。|読[よ]むべき|読[よ]みべき / 読[よ]めべき|I think students should read more books.
人[ひと]の/悪口[わるぐち]は/＿/ではない。|言[い]うべき|言[い]いべき / 言[い]わべき|You shouldn't talk badly about people.
あの時[とき]、/もっと/早[はや]く/医者[いしゃ]に/＿だった。|行[い]くべき|行[い]きべき / 行[い]ったべき|I should have gone to the doctor sooner back then.`},
{l:103,t:'からといって (just because)',n:`Plain form + からといって means "just because X, that doesn't mean Y". The second half is usually negative, often with とは限[かぎ]らない, わけではない or てはいけない.`,q:`
高[たか]い＿、/いい/物[もの]とは/限[かぎ]らない。|からといって|までに / ために|Just because something is expensive doesn't mean it's good.
日本人[にほんじん]だ＿、/漢字[かんじ]が/全部[ぜんぶ]/書[か]けるわけではない。|からといって|ので / ために|Being Japanese doesn't mean you can write every kanji.
嫌[いや]な/ことが/あった＿、/仕事[しごと]を/休[やす]んではいけない。|からといって|までに / ほど|You can't skip work just because something unpleasant happened.
一度[いちど]/失敗[しっぱい]した＿、/あきらめる/必要[ひつよう]は/ない。|からといって|ために / ほど|Just because you failed once doesn't mean you have to give up.
安[やす]い＿/たくさん/買[か]うと、/後[あと]で/困[こま]るよ。|からといって|までに / とおり|If you buy a lot just because it's cheap, you'll regret it later.`},
{l:103,t:'とは限[かぎ]らない (not necessarily)',n:`Plain form + とは限らない means "it isn't always the case that". It often pairs with 必[かなら]ずしも or からといって.`,q:`
有名[ゆうめい]な/店[みせ]が/必[かなら]ずしも/おいしい＿。|とは限[かぎ]らない|に違[ちが]いない / はずだ|A famous restaurant isn't necessarily good.
先生[せんせい]が/言[い]う/ことが/いつも/正[ただ]しい＿よ。|とは限[かぎ]らない|とは限[かぎ]る / では限[かぎ]らない|What the teacher says isn't always right, you know.
高[たか]い/薬[くすり]が/必[かなら]ずしも/よく/効[き]く＿。|とは限[かぎ]らない|に違[ちが]いない / べきだ|Expensive medicine doesn't necessarily work better.
日本[にほん]に/住[す]めば/日本語[にほんご]が/上手[じょうず]に/なる＿。|とは限[かぎ]らない|では限[かぎ]らない / とも限[かぎ]る|Living in Japan won't necessarily make your Japanese good.
毎日[まいにち]/練習[れんしゅう]しても、/試合[しあい]で/勝[か]てる＿。|とは限[かぎ]らない|に限[かぎ]る / とは限[かぎ]る|Even if you practice every day, you won't necessarily win the match.`},
{l:103,t:'のに (in order to, for doing)',n:`Dictionary form + のに, followed by words like 使[つか]う, 便利[べんり], 必要[ひつよう], かかる or いい, gives a purpose or use: 作[つく]るのに時間[じかん]がかかる. This is not the "even though" のに.`,q:`
この/料理[りょうり]は/作[つく]る＿/三時間[さんじかん]/かかる。|のに|ように / ほど|This dish takes three hours to make.
この/かばんは/旅行[りょこう]に/行[い]く＿/便利[べんり]だ。|のに|ように / ほど|This bag is handy for going on trips.
日本[にほん]で/家[いえ]を/借[か]りる＿/何[なに]が/必要[ひつよう]ですか。|のに|ように / ばかり|What do you need to rent a house in Japan?
この/はさみは/紙[かみ]を/切[き]る＿/使[つか]います。|のに|ように / ほど|These scissors are for cutting paper.
静[しず]かな/部屋[へや]は/勉強[べんきょう]する＿/ちょうど/いい。|のに|ように / ほど|A quiet room is just right for studying.`},
{l:104,t:'ような気[き]がする (I have a feeling that)',n:`ような気[き]がする gives a vague impression or hunch, softer than 思[おも]う. It follows a plain verb or い-adjective (noun + の, な-adjective + な): 雨[あめ]が降[ふ]るような気[き]がする.`,q:`
この/道[みち]、/前[まえ]にも/通[とお]った＿。|ような気[き]がする|ような気[き]がある / ように気[き]がする|I feel like we've come down this road before.
今日[きょう]は/何[なに]か/いいことが/ある＿。|ような気[き]がする|そうな気[き]がする / ような気[き]をする|I have a feeling something good will happen today.
田中[たなか]さん、/最近[さいきん]/少[すこ]し/やせた＿。|ような気[き]がする|ような気[き]をする / ように気[き]がする|I get the feeling Tanaka-san has lost a little weight lately.
彼[かれ]とは/どこかで/会[あ]った＿/けど、/名前[なまえ]が/出[で]てこない。|ような気[き]がする|ような気[き]がある / ほど気[き]がする|I feel like I've met him somewhere, but his name won't come to me.
この/スープ、/いつもより/少[すこ]し/からい＿。|ような気[き]がする|ような気[き]だ / ように気[き]がする|I feel like this soup is a little spicier than usual.`},
{l:104,t:'さえ (even)',n:`さえ marks an extreme example: even this, so of course the rest. It replaces が or を and comes after other particles (に + さえ = にさえ): 子[こ]どもさえ知[し]っている.`,q:`
忙[いそが]しくて、/昼[ひる]ご飯[はん]を/食[た]べる/時間[じかん]＿/なかった。|さえ|ばかり / ほど|I was so busy I didn't even have time to eat lunch.
その/問題[もんだい]は/先生[せんせい]に＿/わからなかった。|さえ|ばかり / ほど|Even the teacher couldn't figure out that problem.
疲[つか]れて、/立[た]っている/こと＿/できなかった。|さえ|ばかり / ほど|I was so tired I couldn't even stay standing.
弟[おとうと]は/自分[じぶん]の/名前[なまえ]＿/まだ/書[か]けない。|さえ|ばかり / のに|My little brother can't even write his own name yet.
あの/人[ひと]は/親[おや]に＿/何[なに]も/言[い]わずに/引[ひ]っ越[こ]した。|さえ|しか / ほど|That person moved away without saying a word even to their parents.`},
{l:104,t:'さえ～ば (if only, as long as)',n:`さえ～ば says one condition is all you need: if just this happens, everything is fine. さえ goes after the noun or the verb stem (飲[の]みさえすれば), and the ば form comes after: 時間[じかん]さえあれば.`,q:`
時間[じかん]＿/あれば、/毎日[まいにち]/プールで/泳[およ]ぎたい。|さえ|しか / ほど|If only I had the time, I'd go swimming every day.
この/薬[くすり]を/飲[の]み＿/すれば、/すぐ/治[なお]るよ。|さえ|しか / ほど|As long as you take this medicine, you'll get better soon.
天気[てんき]＿/よければ、/明日[あした]は/山[やま]に/登[のぼ]る。|さえ|しか / こそ|As long as the weather is good, we'll climb the mountain tomorrow.
住所[じゅうしょ]＿/わかれば、/荷物[にもつ]を/送[おく]れるんだけど。|さえ|しか / ばかり|If only I knew the address, I could send the package.
静[しず]かで＿/あれば、/どこでも/勉強[べんきょう]できる。|さえ|しか / ほど|As long as it's quiet, I can study anywhere.`},
{l:104,t:'ほど～ない (not as ~ as)',n:`X ほど～ない says something does not reach the level of X. ほど goes right after the noun or plain verb you compare with, and the sentence ends in a negative: 去年[きょねん]ほど寒[さむ]くない.`,q:`
今年[ことし]の/夏[なつ]は/去年[きょねん]＿/暑[あつ]くない。|ほど|しか / だけ|This summer isn't as hot as last year.
この/映画[えいが]は/みんなが/言[い]う＿/面白[おもしろ]くなかった。|ほど|しか / さえ|This movie wasn't as good as everyone said.
僕[ぼく]の/英語[えいご]は/兄[あに]＿/上手[じょうず]じゃない。|ほど|しか / を|My English isn't as good as my older brother's.
新[あたら]しい/仕事[しごと]は/思[おも]った＿/大変[たいへん]じゃない。|ほど|しか / さえ|The new job isn't as hard as I thought.
この/店[みせ]の/すしは/駅前[えきまえ]の/店[みせ]＿/おいしくない。|ほど|しか / ばかり|The sushi here isn't as good as the place in front of the station.`},
{l:104,t:'以来[いらい] (since)',n:`以来[いらい] means "ever since" a past event, and the state after it continues up to now. It follows a て-form or a noun: 卒業[そつぎょう]以来[いらい], 日本[にほん]に来[き]て以来[いらい].`,q:`
日本[にほん]に/来[き]て＿、/一度[いちど]も/国[くに]に/帰[かえ]っていない。|以来[いらい]|まで / 前[まえ]|Since coming to Japan, I haven't gone back home once.
卒業[そつぎょう]＿、/山田[やまだ]さんとは/会[あ]っていない。|以来[いらい]|以上[いじょう] / 以下[いか]|I haven't seen Yamada-san since graduation.
父[ちち]は/けがをして＿、/お酒[さけ]を/やめている。|以来[いらい]|まで / ので|Ever since he got hurt, my dad has stayed off alcohol.
あの/事故[じこ]＿、/夜[よる]は/運転[うんてん]していない。|以来[いらい]|以上[いじょう] / までに|Since that accident, I haven't driven at night.
この/町[まち]に/引[ひ]っ越[こ]して＿、/毎朝[まいあさ]/公園[こうえん]を/走[はし]っている。|以来[いらい]|までに / うちに|Ever since I moved to this town, I've been running in the park every morning.`},
{l:104,t:'せっかく (with effort, since you went to the trouble)',n:`せっかく marks something done with effort or a rare chance. With のに it shows regret that the effort was wasted; with から or なら it means "so let's make the most of it": せっかく作[つく]ったのに.`,q:`
＿/作[つく]った/ケーキなのに、/だれも/食[た]べてくれない。|せっかく|たとえ / なかなか|I went to the trouble of making a cake, and nobody will eat it.
＿/京都[きょうと]まで/来[き]たんだから、/お寺[てら]を/見[み]ていこう。|せっかく|たとえ / なかなか|Since we came all the way to Kyoto, let's go see some temples.
＿の/休[やす]みなのに、/雨[あめ]で/どこにも/行[い]けない。|せっかく|たとえ / まず|It's a rare day off, and I can't go anywhere because of the rain.
＿/誘[さそ]ってくれたのに、/行[い]けなくて/ごめんね。|せっかく|たとえ / なかなか|You were nice enough to invite me, and I'm sorry I can't go.
＿/覚[おぼ]えた/日本語[にほんご]だから、/毎日[まいにち]/使[つか]いたい。|せっかく|たとえ / なかなか|I worked hard to learn Japanese, so I want to use it every day.`},
{l:104,t:'たばかり (just did)',n:`たばかり says only a short time has passed since something happened, and it can feel recent even after weeks. It follows the た form of a verb (before a noun: たばかりの): 買[か]ったばかりのかさ.`,q:`
さっき/昼[ひる]ご飯[はん]を/食[た]べ＿/だから、/おなかが/いっぱい。|たばかり|るところ / ないばかり|I just had lunch, so I'm full.
先週[せんしゅう]/買[か]っ＿の/かさを、/もう/なくした。|たばかり|てばかり / ないばかり|I already lost the umbrella I just bought last week.
会社[かいしゃ]に/入[はい]っ＿/なので、/まだ/わからないことが/多[おお]い。|たばかり|てばかり / たことがある|I just joined the company, so there's still a lot I don't know.
この/町[まち]には/先月[せんげつ]/来[き]＿/なんです。|たばかり|てばかり / るところ|I only came to this town last month.
洗[あら]っ＿の/シャツに/コーヒーを/こぼした。|たばかり|てばかり / ないばかり|I spilled coffee on a shirt I had just washed.`},
{l:104,t:'ずに済[す]む (get by without having to)',n:`ずに済[す]む means you got out of doing something you expected to have to do. It attaches to the ない stem (行[い]かずに), and する becomes せずに: 払[はら]わずに済[す]んだ.`,q:`
友[とも]だちが/車[くるま]で/送[おく]ってくれたので、/タクシーに/乗[の]ら＿。|ずに済[す]んだ|ないに済[す]んだ / ずで済[す]んだ|A friend drove me, so I didn't have to take a taxi.
薬[くすり]を/飲[の]んだら/元気[げんき]になって、/会社[かいしゃ]を/休[やす]ま＿。|ずに済[す]んだ|ないに済[す]んだ / ずを済[す]んだ|I took some medicine and felt better, so I didn't have to miss work.
早[はや]く/予約[よやく]したので、/並[なら]ば＿。|ずに済[す]んだ|ないに済[す]んだ / ずで済[す]んだ|I booked early, so I didn't have to wait in line.
説明[せつめい]が/わかりやすかったから、/だれにも/聞[き]か＿。|ずに済[す]んだ|ずで済[す]んだ / ないに済[す]んだ|The explanation was easy to follow, so I didn't have to ask anyone.
宿題[しゅくだい]が/なければ、/週末[しゅうまつ]に/勉強[べんきょう]せ＿/のに。|ずに済[す]む|ないに済[す]む / ずで済[す]む|If there were no homework, I wouldn't have to study on the weekend.`},
{l:104,t:'わけだ (no wonder, that means)',n:`わけだ draws a conclusion from facts you just learned: "no wonder" or "so that means". It follows plain forms (な-adjective or noun + な): 上手[じょうず]なわけだ.`,q:`
犬[いぬ]が/死[し]んだのか。/だから/元気[げんき]が/ない＿。|わけだ|ことだ / ものか|Oh, his dog died. No wonder he seems down.
十年[じゅうねん]も/アメリカに/住[す]んでいたなら、/英語[えいご]が/上手[じょうず]な＿。|わけだ|ことだ / ところだ|If they lived in America for ten years, no wonder their English is good.
窓[まど]が/開[あ]いてたのか。/それで/寒[さむ]い＿。|わけだ|ことだ / ばかりだ|The window was open? That's why it's cold.
一日[いちにち]/三時間[さんじかん]も/練習[れんしゅう]しているから、/上手[じょうず]になる＿。|わけだ|ことだ / ものか|Practicing three hours a day, no wonder you are getting good.
月[つき]に/五万円[ごまんえん]なら、/一年[いちねん]で/六十万円[ろくじゅうまんえん]に/なる＿。|わけだ|ことだ / ばかりだ|If it's 50,000 yen a month, that means it comes to 600,000 yen a year.`},
{l:105,t:'たびに (every time)',n:`たびに means "every time" one thing happens, the other happens too. It follows a dictionary form verb or noun + の: 会[あ]うたびに, 旅行[りょこう]のたびに.`,q:`
この/歌[うた]を/聞[き]く＿、/高校[こうこう]の/ころを/思[おも]い出[だ]す。|たびに|たびで / までに|Every time I hear this song, I remember my high school days.
旅行[りょこう]の＿、/母[はは]に/おみやげを/買[か]っていく。|たびに|たびで / までに|Every time I travel, I buy a souvenir for my mother.
父[ちち]は/会[あ]う＿、/「ちゃんと/食[た]べてるか」と/聞[き]く。|たびに|たびで / ほどに|Every time we meet, my dad asks if I'm eating properly.
新[あたら]しい/ゲームが/出[で]る＿、/つい/買[か]ってしまう。|たびに|たびで / までに|Every time a new game comes out, I end up buying it.
試合[しあい]の＿、/父[ちち]が/応援[おうえん]に/来[き]てくれる。|たびに|たびで / までに|My dad comes to cheer me on at every game.`},
{l:105,t:'ておく (do in advance, leave as is)',n:`ておく means doing something now to get ready for later, or leaving something in its current state. It attaches to the て-form, and in speech it often shrinks to とく: 予約[よやく]しておく.`,q:`
友[とも]だちが/来[く]る/前[まえ]に、/部屋[へや]を/片[かた]づけ＿。|ておこう|ておくう / てあろう|Let's clean up the room before my friends come.
旅行[りょこう]の/前[まえ]に、/ホテルを/予約[よやく]し＿た/ほうがいいよ。|ておい|ておき / ておく|You should book a hotel before your trip.
使[つか]った/はさみは/そこに/置[お]い＿/いいよ。|ておいて|ておきて / ておくて|You can just leave the scissors there when you're done.
明日[あした]の/会議[かいぎ]で/使[つか]う/紙[かみ]を、/今[いま]/コピーし＿/ます。|ておき|ておい / ておく|I'll copy the handouts for tomorrow's meeting now.
暑[あつ]いから、/窓[まど]は/開[あ]け＿/ください。|ておいて|ておきて / ておって|It's hot, so please leave the window open.`},
{l:105,t:'ても (even if)',n:`ても means "even if" or "even though": the result does not change. It attaches to the て-form, so a verb whose て-form ends in で takes でも (読[よ]んでも), and い-adjectives take くても: 高[たか]くても.`,q:`
雨[あめ]が/降[ふ]っ＿、/試合[しあい]は/中止[ちゅうし]にならない。|ても|てで / てから|Even if it rains, the game won't be called off.
いくら/電話[でんわ]し＿、/だれも/出[で]ない。|ても|てで / たら|No matter how many times I call, nobody picks up.
高[たか]く＿、/この/かばんが/ほしい。|ても|てで / たら|Even if it's expensive, I want this bag.
説明[せつめい]を/読[よ]ん＿、/使[つか]い方[かた]が/わからなかった。|でも|でで / だり|Even after reading the instructions, I couldn't figure out how to use it.
何回[なんかい]/練習[れんしゅう]し＿、/うまく/ならない。|ても|てで / てから|No matter how many times I practice, I don't get any better.`},
{l:105,t:'もし (if, with たら/ば)',n:`もし opens a conditional sentence and signals early that "if" is coming. It does not change the meaning much; the たら, ば or なら later in the sentence does the work: もし雨[あめ]だったら.`,q:`
＿/明日[あした]/雨[あめ]だったら、/ピクニックは/やめよう。|もし|たとえ / やっと|If it rains tomorrow, let's skip the picnic.
＿/一億円[いちおくえん]/あったら、/何[なに]に/使[つか]う？|もし|たとえ / せっかく|If you had a hundred million yen, what would you spend it on?
＿/わからないことが/あれば、/いつでも/聞[き]いてください。|もし|たとえ / せっかく|If there's anything you don't understand, ask me anytime.
＿/私[わたし]が/君[きみ]なら、/その/仕事[しごと]は/受[う]けないな。|もし|たとえ / せっかく|If I were you, I wouldn't take that job.
＿/道[みち]に/迷[まよ]ったら、/この/番号[ばんごう]に/電話[でんわ]して。|もし|たとえ / やっと|If you get lost, call this number.`},
{l:105,t:'たとえ～ても (even if)',n:`たとえ～ても stresses "even if, in the worst case": the result will not change. たとえ comes early and the clause ends in ても or でも: たとえ雨[あめ]でも行[い]く.`,q:`
＿/反対[はんたい]されても、/この/計画[けいかく]は/やめない。|たとえ|まさか / ぜひ|Even if people oppose it, I won't give up on this plan.
＿/お金[かね]が/なくても、/家族[かぞく]が/いれば/幸[しあわ]せだ。|たとえ|まさか / ぜひ|Even without money, I'm happy as long as I have my family.
＿/冗談[じょうだん]でも、/そんなことは/言[い]わないで。|たとえ|まさか / ぜひ|Even as a joke, please don't say that.
＿/何[なに]が/あっても、/君[きみ]を/守[まも]るよ。|たとえ|まさか / ぜひ|No matter what happens, I'll protect you.
＿/失敗[しっぱい]しても、/もう/一度[いちど]/やってみればいい。|たとえ|まさか / ぜひ|Even if you fail, you can just try again.`},
{l:105,t:'だけあって (as you would expect from)',n:`だけあって praises a result as fitting its cause: "as you'd expect from". It follows a noun or a plain form and is often used to praise: プロだけあって.`,q:`
あの人[ひと]は/プロ＿、/説明[せつめい]が/わかりやすい。|だけあって|わりに / くせに|As you'd expect from a pro, their explanation is easy to follow.
十年[じゅうねん]も/日本[にほん]に/住[す]んでいた＿、/日本語[にほんご]が/ぺらぺらだ。|だけあって|わりに / くせに|They lived in Japan for ten years, so of course their Japanese is fluent.
高[たか]かった＿、/この/くつは/とても/はきやすい。|だけあって|わりに / くせに|These shoes were expensive, and you can tell: they're very comfortable.
有名[ゆうめい]な/店[みせ]＿、/いつも/客[きゃく]が/多[おお]い。|だけあって|わりに / くせに|As you'd expect from a famous shop, it's always busy.
よく/練習[れんしゅう]した＿、/今日[きょう]の/発表[はっぴょう]は/うまくいった。|だけあって|わりに / くせに|All that practice paid off: today's presentation went well.`},
{l:105,t:'はずだ (should be, expected to)',n:`はずだ is a confident guess based on facts: "it should be so". It follows plain forms (noun + の, な-adjective + な). With のに it shows surprise that the expected thing didn't happen: 入[い]れたはずなのに.`,q:`
三時[さんじ]に/出[で]たから、/もう/駅[えき]に/着[つ]いている＿。|はずだ|ことだ / ばかりだ|They left at three, so they should be at the station by now.
鍵[かぎ]は/かばんに/入[い]れた＿/なのに、/見[み]つからない。|はず|こと / べき|I'm sure I put the key in my bag, but I can't find it.
田中[たなか]さんは/医者[いしゃ]だから、/薬[くすり]に/くわしい＿。|はずだ|べきだ / ことだ|Tanaka-san is a doctor, so Tanaka-san should know a lot about medicine.
今日[きょう]は/日曜日[にちようび]だから、/銀行[ぎんこう]は/休[やす]みの＿/です。|はず|べき / こと|It's Sunday, so the bank should be closed.
説明書[せつめいしょ]の/とおりに/やったから、/動[うご]く＿/なんだけど。|はず|ほど / こと|I did it exactly like the manual says, so it should work.`},
{l:105,t:'まず (first of all; まず～ない "hardly ever")',n:`まず means "first, before anything else". With a negative ending it means "almost certainly not": まず遅[おく]れない.`,q:`
家[いえ]に/帰[かえ]ったら、/＿/手[て]を/洗[あら]いなさい。|まず|なかなか / めったに|When you get home, wash your hands first.
新[あたら]しい/言葉[ことば]は、/＿/声[こえ]に/出[だ]して/読[よ]んでみよう。|まず|めったに / なかなか|With new words, start by reading them out loud.
この/時間[じかん]なら、/電車[でんしゃ]が/遅[おく]れることは/＿/ない。|まず|たとえ / せっかく|At this hour, the train is almost never late.
山田[やまだ]さんが/約束[やくそく]を/忘[わす]れることは/＿/ない。|まず|たとえ / せっかく|Yamada-san hardly ever forgets a promise.
料理[りょうり]を/始[はじ]める/前[まえ]に、/＿/材料[ざいりょう]を/全部[ぜんぶ]/そろえる。|まず|めったに / なかなか|Before you start cooking, first get all the ingredients together.`},
{l:105,t:'ように (so that)',n:`ように gives a goal that you can't fully control, so it goes with potential verbs, verbs like 見[み]える or 聞[き]こえる, and ない forms. ために is for goals you control, so it doesn't fit after these verbs: 見[み]えるように.`,q:`
後[うし]ろの/人[ひと]にも/見[み]える＿、/大[おお]きく/書[か]いた。|ように|ために / ばかり|I wrote it big so the people in the back could see it too.
風邪[かぜ]を/ひかない＿、/手[て]を/よく/洗[あら]っている。|ように|ところ / ばかり|I wash my hands often so I don't catch a cold.
漢字[かんじ]が/読[よ]める＿、/毎日[まいにち]/少[すこ]しずつ/練習[れんしゅう]している。|ように|ために / ばかり|I practice a little every day so I can read kanji.
朝[あさ]/起[お]きられる＿、/夜[よる]は/十時[じゅうじ]に/寝[ね]る。|ように|ために / ところ|I go to bed at ten so I can get up in the morning.
子[こ]どもにも/わかる＿、/やさしい/言葉[ことば]で/話[はな]した。|ように|ために / ばかり|I used simple words so that even children could understand.`},
{l:106,t:'わけではない (it is not that)',n:`わけではない softens or partly denies something: "it's not that". It follows plain forms (noun or な-adjective + な), and in speech it becomes わけじゃない: 嫌[きら]いなわけではない.`,q:`
肉[にく]が/嫌[きら]いな＿/けど、/あまり/食[た]べない。|わけではない|わけにはいかない / ばかりではない|It's not that I dislike meat, but I don't eat much of it.
毎日[まいにち]/暇[ひま]な＿/けど、/今週[こんしゅう]は/大丈夫[だいじょうぶ]だよ。|わけじゃない|わけにはいかない / ことじゃない|It's not like I'm free every day, but this week is fine.
この/仕事[しごと]が/嫌[いや]な＿/けど、/最近[さいきん]/少[すこ]し/疲[つか]れた。|わけじゃない|わけにはいかない / ばかりじゃない|It's not that I dislike this job, but I've been a little tired lately.
彼[かれ]の/意見[いけん]に/反対[はんたい]な＿。|わけではない|わけにはいかない / ところではない|It's not that I'm against his opinion.
日本語[にほんご]が/苦手[にがて]な＿/けど、/電話[でんわ]は/まだ/緊張[きんちょう]する。|わけじゃない|わけにはいかない / ところじゃない|It's not that I'm bad at Japanese, but phone calls still make me nervous.`},
{l:106,t:'というわけではない (that does not mean that)',n:`というわけではない denies a conclusion someone might draw: "that doesn't mean that". It follows a full plain clause, and unlike わけではない it keeps だ after nouns and な-adjectives: 得意[とくい]だというわけではない.`,q:`
有名[ゆうめい]な/大学[だいがく]を/出[で]たから/仕事[しごと]が/できる人[ひと]だ＿。|というわけではない|というわけにはいかない / というところではない|Graduating from a famous university doesn't mean you're good at your job.
日本人[にほんじん]なら/だれでも/漢字[かんじ]が/得意[とくい]だ＿。|というわけではない|というわけにはいかない / というばかりではない|Being Japanese doesn't mean everyone is good at kanji.
毎日[まいにち]/練習[れんしゅう]しているから/上手[じょうず]だ＿。|というわけではない|というわけにはいかない / というところではない|Just because I practice every day doesn't mean I'm good.
一人[ひとり]が/好[す]きだけど、/人[ひと]が/嫌[きら]いだ＿/よ。|というわけじゃない|というわけにはいかない / というところじゃない|I like being alone, but that doesn't mean I dislike people.
学校[がっこう]を/休[やす]んだから/病気[びょうき]だ＿。|というわけではない|というわけにはいかない / というばかりではない|Missing school doesn't necessarily mean someone is sick.`},
{l:106,t:'(volitional) とする (try to, be about to)',n:`The volitional form + とする means trying to do something, or being just about to do it when something else happens. With とした時[とき] or としたら it often sets up an interruption: 出[で]かけようとした.`,q:`
出[で]かけよう＿/とき、/電話[でんわ]が/鳴[な]った。|とした|にした / をした|Just as I was about to go out, the phone rang.
ドアを/開[あ]けよう＿/けど、/鍵[かぎ]が/かかっていた。|とした|にした / をした|I tried to open the door, but it was locked.
電車[でんしゃ]に/乗[の]ろう＿、/ドアが/閉[し]まった。|としたら|にしたら / をしたら|Just as I went to get on the train, the doors closed.
赤[あか]ちゃんが/一人[ひとり]で/立[た]とう＿/いる。|として|にして / をして|The baby is trying to stand up alone.
寝[ね]よう＿/ところに、/友[とも]だちから/メッセージが/来[き]た。|とした|にした / をした|Right as I was going to bed, I got a message from a friend.`},
{l:106,t:'(volitional) としない (will not even try to)',n:`The volitional form + としない means someone won't even make an attempt, usually about another person's stubborn behavior. It is rarely used about yourself: 食[た]べようとしない.`,q:`
弟[おとうと]は/野菜[やさい]を/全然[ぜんぜん]/食[た]べよう＿。|としない|にしない / をしない|My little brother won't even try to eat vegetables.
何度[なんど]/聞[き]いても、/彼[かれ]は/理由[りゆう]を/話[はな]そう＿。|としない|にしない / をしない|No matter how many times I ask, he won't tell me the reason.
父[ちち]は/医者[いしゃ]に/行[い]こう＿/ので、/母[はは]が/心配[しんぱい]している。|としない|にしない / をしない|My dad won't go to the doctor, so my mom is worried.
娘[むすめ]は/一日中[いちにちじゅう]/部屋[へや]から/出[で]よう＿。|としなかった|にしなかった / をしなかった|My daughter wouldn't come out of her room all day.
彼女[かのじょ]は/人[ひと]の/話[はなし]を/聞[き]こう＿。|としない|にしない / をしない|She won't even listen to what other people say.`},
{l:106,t:'ようにいう (tell someone to)',n:`ように言[い]う reports an instruction or request: "tell someone to do". ように follows a dictionary form or ない form, and other verbs like 頼[たの]む work the same way: 休[やす]むように言[い]われた.`,q:`
医者[いしゃ]に/お酒[さけ]を/やめる＿/言[い]われた。|ように|そうに / ことに|My doctor told me to quit drinking.
先生[せんせい]は/学生[がくせい]に/静[しず]かにする＿/言[い]った。|ように|そうに / ことに|The teacher told the students to be quiet.
母[はは]に/ゲームを/一時間[いちじかん]で/やめる＿/言[い]われた。|ように|そうに / ことに|My mom told me to stop playing games after an hour.
部長[ぶちょう]に/明日[あした]までに/レポートを/出[だ]す＿/言[い]われた。|ように|そうに / ことに|My boss told me to turn in the report by tomorrow.
子[こ]どもたちに/道[みち]で/遊[あそ]ばない＿/言[い]ってください。|ように|そうに / ことに|Please tell the kids not to play in the street.`},
{l:106,t:'から見[み]ると (from the viewpoint of)',n:`から見[み]ると means "from the point of view of" a person or group, often to show how differently they see things. It follows a noun: 子[こ]どもから見[み]ると.`,q:`
子[こ]どもの/目[め]＿、/大人[おとな]の/世界[せかい]は/ふしぎだ。|から見[み]ると|に見[み]ると / へ見[み]ると|Through a child's eyes, the adult world is a strange place.
外国人[がいこくじん]＿、/日本[にほん]の/電車[でんしゃ]は/とても/静[しず]かだ。|から見[み]ると|に見[み]ると / へ見[み]ると|To foreigners, Japanese trains are very quiet.
祖母[そぼ]＿、/今[いま]の/若[わか]い人[ひと]は/忙[いそが]しすぎるらしい。|から見[み]ると|に見[み]ると / へ見[み]ると|In my grandmother's eyes, young people today are way too busy.
犬[いぬ]＿、/この/家[いえ]は/少[すこ]し/せまいかもしれない。|から見[み]ると|に見[み]ると / へ見[み]ると|From the dog's point of view, this house might be a bit small.
先生[せんせい]＿、/この/クラスは/とても/まじめだそうだ。|から見[み]ると|に見[み]ると / へ見[み]ると|From the teacher's point of view, this class is very serious, apparently.`},
{l:106,t:'がる (show signs of feeling)',n:`がる describes how another person seems to feel, from the outside. It attaches to an adjective stem or the たい stem (寒[さむ]がる, 行[い]きたがる), and it is usually in ている form for an ongoing state.`,q:`
弟[おとうと]は/いつも/新[あたら]しい/ゲームを/ほし＿/いる。|がって|そうで / がりて|My little brother always wants new games.
娘[むすめ]は/犬[いぬ]を/怖[こわ]＿、/そばに/行[い]かない。|がって|がりて / がるで|My daughter is scared of dogs and won't go near them.
子[こ]どもたちは/外[そと]で/遊[あそ]びた＿/いる。|がって|がりて / そうで|The kids want to go play outside.
妻[つま]は/寒[さむ]＿/ので、/冬[ふゆ]は/エアコンを/強[つよ]くする。|がる|がって / がり|My wife feels the cold, so in winter she turns the heating up high.
猫[ねこ]は/知[し]らない/人[ひと]を/いや＿、/逃[に]げてしまった。|がって|がりて / がるて|The cat didn't like the stranger and ran off.`},
{l:106,t:'まま(に) (as it is, unchanged; let things go as they will)',n:`まま means a state stays unchanged while something else happens: テレビをつけたまま寝[ね]た. ままに can also mean doing just as something leads you, without resisting: 言[い]われるままに.`,q:`
テレビを/つけた＿/寝[ね]てしまった。|まま|ながら / うちに|I fell asleep with the TV on.
くつを/はいた＿/部屋[へや]に/入[はい]らないで。|まま|ながら / うちに|Don't come into the room with your shoes on.
感[かん]じた＿に/絵[え]を/描[か]いてみよう。|まま|ながら / うち|Try drawing just the way you feel.
この/町[まち]は/二十年前[にじゅうねんまえ]と/同[おな]じ＿だ。|まま|ながら / ほど|This town is the same as it was twenty years ago.
言[い]われる＿に/お金[かね]を/払[はら]ってしまった。|まま|ながら / ため|I just paid the money, doing whatever they told me.`},
{l:106,t:'わざわざ (go out of your way)',n:`わざわざ means doing something extra on purpose, more than needed. It can show thanks for someone's effort, or say the effort wasn't needed: わざわざ来[き]てくれた.`,q:`
＿/遠[とお]くから/来[き]てくれて、/ありがとう。|わざわざ|たとえ / めったに|Thanks for coming all this way.
メールで/いいのに、/＿/会社[かいしゃ]まで/来[き]たの？|わざわざ|たとえ / めったに|An email would have been fine. You came all the way to the office?
近[ちか]くの/店[みせ]にも/あるのに、/＿/デパートまで/買[か]いに/行[い]った。|わざわざ|たとえ / めったに|They sell it at the shop nearby, but I went all the way to the department store for it.
雨[あめ]の/中[なか]、/＿/傘[かさ]を/届[とど]けてくれた。|わざわざ|なかなか / めったに|You went out of your way to bring me an umbrella in the rain.
忘[わす]れ物[もの]を/＿/家[いえ]まで/持[も]ってきてくれた。|わざわざ|なかなか / たとえ|You took the trouble to bring the thing I left behind all the way to my house.`},
{l:106,t:'ほど (to the extent that, so ~ that)',n:`ほど shows degree: "so much that". The clause before ほど describes how far it goes, and it follows a plain form: 泣[な]きたいほど疲[つか]れた.`,q:`
泣[な]きたい＿/疲[つか]れた。|ほど|ばかり / しか|I'm so tired I could cry.
足[あし]が/痛[いた]くて、/歩[ある]けない＿/だ。|ほど|ばかり / しか|My feet hurt so much I can't walk.
今日[きょう]は/息[いき]が/白[しろ]くなる＿/寒[さむ]い。|ほど|ばかり / しか|It's cold enough today that you can see your breath.
おなかが/痛[いた]くなる＿/面白[おもしろ]い/映画[えいが]だった。|ほど|ばかり / しか|The movie was so funny my stomach hurt.
あの/店[みせ]は/一時間[いちじかん]/待[ま]つ＿/人気[にんき]が/ある。|ほど|ばかり / しか|That shop is so popular people wait an hour.`},
// ---------- Quartet II (l 107-112 = Quartet lessons 7-12). Our own sentences, words at JLPT N2 or easier. ----------
{l:107,t:'つつある (be in the process of)',n:`つつある follows a verb's masu-stem and says a change is under way right now, slowly and steadily. It is written or formal in tone: 景気[けいき]は回復[かいふく]しつつある.`,q:`
町[まち]の/人口[じんこう]は/毎年[まいとし]/減[へ]り＿。|つつある|つつする / ながらある|The town's population is shrinking year by year.
新[あたら]しい/働[はたら]き方[かた]が/社会[しゃかい]に/広[ひろ]がり＿。|つつある|つつなる / ながらいる|A new way of working is spreading through society.
祖母[そぼ]の/病気[びょうき]は/回復[かいふく]し＿/ようだ。|つつある|つつ / ながら|My grandmother seems to be recovering from her illness.
経済[けいざい]は/少[すこ]しずつ/良[よ]くなり＿/ます。|つつあり|つつい / ながらあり|The economy is gradually getting better.
駅[えき]の近[ちか]くの/古[ふる]い/商店街[しょうてんがい]が/消[き]え＿。|つつある|つつなる / ないつつ|The old shopping street near the station is disappearing.`},
{l:107,t:'際[さい]に (when, on the occasion of)',n:`際[さい]に is a formal "when", common in notices, announcements and polite requests. It follows a verb in dictionary or た form, or a noun plus の: ご利用[りよう]の際[さい]に. 際[さい]は and 際[さい]には are also common, with the same meaning.`,q:`
部屋[へや]を/出[で]る＿/電気[でんき]を/消[け]して/ください。|際[さい]に|間[あいだ]で / 中[なか]に|Please turn off the lights when you leave the room.
申[もう]し込[こ]みの＿、/写真[しゃしん]を/一枚[いちまい]/お持[も]ちください。|際[さい]に|際[さい]で / 際[さい]を|Please bring one photo when you apply.
日本[にほん]に/いらっしゃった＿、/ぜひ/ご連絡[れんらく]ください。|際[さい]に|際[さい]を / 間[あいだ]を|When you come to Japan, please be sure to get in touch.
会議室[かいぎしつ]を/使[つか]う＿/受付[うけつけ]で/名前[なまえ]を/書[か]いてください。|際[さい]に|際[さい]の / 際[さい]が|When using the meeting room, please write your name at the front desk.
引[ひ]っ越[こ]しの＿、/古[ふる]い/本[ほん]を/全部[ぜんぶ]/売[う]りました。|際[さい]に|際[さい]で / 際[さい]を|When I moved, I sold all my old books.`},
{l:107,t:'てしょうがない (can\'t help feeling, extremely)',n:`てしょうがない says a feeling or physical state is so strong you can't control it. It follows the て form: い-adjectives take くて, な-adjectives take で, verbs take て: 眠[ねむ]くてしょうがない.`,q:`
昨日[きのう]から/歯[は]が/痛[いた]くて＿。|しょうがない|しかない / たまる|My tooth has been killing me since yesterday.
来週[らいしゅう]の/旅行[りょこう]が/楽[たの]しみで＿。|しょうがない|ほかない / しょうがある|I'm so excited about next week's trip I can hardly stand it.
試験[しけん]の/結果[けっか]が/気[き]になって＿。|しょうがない|しかない / しょうがある|I can't stop worrying about my exam results.
一人[ひとり]で/留守番[るすばん]してた/犬[いぬ]は/寂[さび]し＿/みたい。|くてしょうがなかった|くしょうがなかった / いてしょうがなかった|The dog that stayed home alone seems to have been really lonely.
今朝[けさ]から/なぜか/眠[ねむ]＿。|くてしょうがない|いでしょうがない / くしょうがない|For some reason I've been so sleepy since this morning.`},
{l:107,t:'こそ (emphasis: this very, precisely)',n:`こそ puts strong weight on the word before it: this one and no other, or precisely this. It often follows a noun, or からこそ for "precisely because": 今度[こんど]こそ勝[か]つ.`,q:`
今年[ことし]＿/マラソンを/最後[さいご]まで/走[はし]りたい。|こそ|しか / ほど|This year, for sure, I want to run the whole marathon.
忙[いそが]しい/時[とき]＿、/休[やす]みを/取[と]るべきだ。|こそ|しか / を|It's exactly when you're busy that you should take a break.
失敗[しっぱい]した/から＿、/次[つぎ]は/うまくできると/思[おも]う。|こそ|でも / しか|It's precisely because I failed that I think I'll do well next time.
「ごめんね」/「いや、/僕[ぼく]の方[ほう]＿/ごめん」|こそ|さえ / まで|"Sorry." "No, I'm the one who should apologize."
これ＿/私[わたし]が/ずっと/探[さが]していた/本[ほん]だ。|こそ|しか / ほど|This is exactly the book I've been looking for.`},
{l:107,t:'ばかりだ (keeps getting more and more)',n:`Verb in dictionary form plus ばかりだ says something keeps moving in one direction, usually a bad one, and nothing stops it. It goes with change verbs like 増[ふ]える, 悪[わる]くなる: 不安[ふあん]は大[おお]きくなるばかりだ.`,q:`
薬[くすり]を/飲[の]んでも/熱[ねつ]は/上[あ]がる＿。|ばかりだ|ばかりする / ばかりない|Even with medicine, my fever just keeps going up.
円[えん]が/安[やす]くなって、/物[もの]の値段[ねだん]は/高[たか]くなる＿。|ばかりだ|ばかりない / ばかりいる|With the weak yen, prices just keep rising.
練習[れんしゅう]を/休[やす]んだら、/ピアノは/下手[へた]になる＿/だった。|ばかり|ばかりの / ばかりに|Once I stopped practicing, my piano just kept getting worse.
二人[ふたり]の/関係[かんけい]は/悪[わる]くなる＿/です。|ばかり|ばかりで / ばかりの|Things between the two of them only keep getting worse.
宿題[しゅくだい]が/たまる＿で、/全然[ぜんぜん]/終[お]わらない。|ばかり|ばかりを / ばかりが|My homework keeps piling up and I can't finish any of it.`},
{l:107,t:'ばかり (nothing but, just)',n:`ばかり after a noun means "nothing but" or "all": the speaker often finds it too much. With a verb, てばかりいる means someone does only that one thing: 寝[ね]てばかりいる.`,q:`
弟[おとうと]は/毎日[まいにち]/ゲーム＿/している。|ばかり|しか / ほど|My little brother does nothing but play games every day.
うちの/猫[ねこ]は/一日中[いちにちじゅう]/寝[ね]て＿/いる。|ばかり|しか / だけで|Our cat just sleeps all day long.
文句[もんく]＿/言[い]ってないで、/手伝[てつだ]ってよ。|ばかり|ほど / こそ|Stop complaining all the time and help me out.
この店[みせ]は/若[わか]い/お客[きゃく]さん＿/だね。|ばかり|しか / こそ|The customers here are all young people, huh.
甘[あま]い/もの＿/食[た]べてると、/体[からだ]に/悪[わる]いよ。|ばかり|しか / ほど|If you eat nothing but sweets, it's bad for your health.`},
{l:107,t:'において・における (in, at, in the field of)',n:`において is a formal に or で for a place, time or field. Use において before a verb or a comma, and における directly before a noun: 日本[にほん]における教育[きょういく].`,q:`
卒業式[そつぎょうしき]は/大[おお]きな会場[かいじょう]＿/行[おこな]われます。|において|における / について|The graduation ceremony will be held in a large hall.
「日本[にほん]＿/働[はたら]き方[かた]の/変化[へんか]」/という/レポートを/書[か]いた。|における|において / にとって|I wrote a report called "Changes in How People Work in Japan."
医学[いがく]の/分野[ぶんや]＿、/彼[かれ]は/有名[ゆうめい]な/研究者[けんきゅうしゃ]だ。|において|における / に対[たい]する|In the field of medicine, he is a well-known researcher.
この/会社[かいしゃ]＿、/彼[かれ]ほど/仕事[しごと]が/できる/人[ひと]は/いない。|において|における / に対[たい]して|In this company, there's nobody who works as well as he does.
「江戸時代[えどじだい]＿/子[こ]どもの/遊[あそ]び」/について/調[しら]べた。|における|において / にとって|I researched the topic "Children's Games in the Edo Period."`},
{l:107,t:'むしろ (rather)',n:`むしろ means "if anything, rather": what follows is closer to the truth than what you'd expect or what was just said. It often follows というより or a negative: 嫌[きら]いというより、むしろ苦手[にがて]だ.`,q:`
今日[きょう]は/暑[あつ]くない。/＿/少[すこ]し/寒[さむ]い/くらいだ。|むしろ|けっして / ちっとも|It isn't hot today. If anything, it's a bit cold.
彼[かれ]は/怒[おこ]っている/というより、/＿/悲[かな]しんでいる/ようだった。|むしろ|ぜひ / まったく|He seemed sad, rather than angry.
田舎[いなか]は/不便[ふべん]だと/言[い]われるが、/＿/住[す]みやすいと/思[おも]う。|むしろ|決[けっ]して / ぜひ|People say the countryside is inconvenient, but if anything, I think it's easier to live in.
失敗[しっぱい]は/悪[わる]い/ことではなく、/＿/大切[たいせつ]な経験[けいけん]だ。|むしろ|少[すこ]しも / ちっとも|Failure isn't a bad thing. If anything, it's a valuable experience.
都会[とかい]で/車[くるま]を/持[も]つより、/＿/電車[でんしゃ]の方[ほう]が/楽[らく]だ。|むしろ|ぜひ / けっして|In the city, taking the train is actually easier than owning a car.`},
{l:107,t:'にもかかわらず (despite)',n:`にもかかわらず means "despite" or "even though", with a result you would not expect. It is formal and follows a noun or a plain verb or adjective; な-adjectives and nouns can take である: 雨[あめ]にもかかわらず.`,q:`
雨[あめ]＿、/試合[しあい]は/予定通[よていどお]り/行[おこな]われた。|にもかかわらず|にとって / について|Despite the rain, the game was held as planned.
何度[なんど]も/注意[ちゅうい]した＿、/彼[かれ]は/また/遅刻[ちこく]した。|にもかかわらず|からこそ / おかげで|Even though I warned him many times, he was late again.
平日[へいじつ]で/ある＿、/店[みせ]は/客[きゃく]で/いっぱいだった。|にもかかわらず|にしたがって / によって|Even though it was a weekday, the shop was full of customers.
熱[ねつ]が/ある＿、/彼女[かのじょ]は/会社[かいしゃ]に/来[き]た。|にもかかわらず|に対[たい]して / において|Despite having a fever, she came to the office.
高[たか]い/値段[ねだん]＿、/その/商品[しょうひん]は/よく/売[う]れている。|にもかかわらず|によって / として|Despite its high price, that product sells well.`},
{l:107,t:'と同時[どうじ]に (at the same time as)',n:`と同時[どうじ]に means two things happen at the same moment, or that one thing has two sides at once. It follows a verb in dictionary form, a noun, or an adjective: 卒業[そつぎょう]と同時[どうじ]に.`,q:`
ドアを/開[あ]ける＿、/犬[いぬ]が/飛[と]び出[だ]してきた。|と同時[どうじ]に|と一緒[いっしょ]で / の同時[どうじ]に|The moment I opened the door, the dog ran out.
卒業[そつぎょう]＿/東京[とうきょう]で/働[はたら]き始[はじ]めた。|と同時[どうじ]に|で同時[どうじ]に / と同時[どうじ]で|I started working in Tokyo right when I graduated.
この仕事[しごと]は/楽[たの]しい＿、/責任[せきにん]も/重[おも]い。|と同時[どうじ]に|ので同時[どうじ]に / と同時[どうじ]で|This job is fun, but at the same time it carries a lot of responsibility.
試合[しあい]に/勝[か]って/うれしい＿、/少[すこ]し/寂[さび]しくもある。|と同時[どうじ]に|の同時[どうじ]に / で同時[どうじ]に|I'm happy we won the match, but at the same time I feel a little sad.
彼[かれ]は/医者[いしゃ]である＿、/有名[ゆうめい]な/作家[さっか]でもある。|と同時[どうじ]に|の同時[どうじ]に / で同時[どうじ]で|He is a doctor and, at the same time, a well-known writer.`},
{l:107,t:'ことに (much to my ~)',n:`An emotion word plus ことに opens a sentence by saying how the speaker feels about the fact that follows: 残念[ざんねん]なことに, うれしいことに. It is a bit written in tone.`,q:`
残念[ざんねん]な＿、/コンサートは/中止[ちゅうし]に/なった。|ことに|ように / ものに|Unfortunately, the concert was canceled.
うれしい＿、/息子[むすこ]が/大学[だいがく]に/合格[ごうかく]した。|ことに|ことを / ものに|To my delight, my son got into university.
不思議[ふしぎ]な＿、/誰[だれ]も/その/音[おと]を/聞[き]いていなかった。|ことに|ことを / ことが|Strangely, nobody had heard that sound.
ありがたい＿、/近所[きんじょ]の/人[ひと]が/荷物[にもつ]を/預[あず]かってくれた。|ことに|ことが / ことか|Thankfully, a neighbor held on to my package for me.
驚[おどろ]いた＿、/祖父[そふ]が/スマホで/ビデオを/作[つく]っていた。|ことに|ことを / ものを|To my surprise, my grandfather was making videos on his phone.`},
{l:108,t:'どころか (far from, let alone)',n:`A どころか B says the truth is far from A, and B is the opposite or something more extreme. It follows a noun or a plain verb or adjective: 休[やす]むどころか、もっと忙[いそが]しくなった.`,q:`
貯金[ちょきん]する＿、/毎月[まいつき]/お金[かね]が/足[た]りない。|どころか|ばかりに / ほどに|Far from saving money, I don't have enough money every month.
雨[あめ]は/止[や]む＿、/ますます/強[つよ]くなってきた。|どころか|ばかりで / ところで|Far from stopping, the rain got even heavier.
漢字[かんじ]＿、/ひらがなも/まだ/読[よ]めない。|どころか|こそ / さえ|I can't even read hiragana yet, let alone kanji.
休[やす]み＿、/昼[ひる]ご飯[はん]を/食[た]べる/時間[じかん]もない。|どころか|ばかりに / までに|Forget a day off, I don't even have time to eat lunch.
彼[かれ]は/謝[あやま]る＿、/逆[ぎゃく]に/怒[おこ]り出[だ]した。|どころか|ばかりに / ほどに|Far from apologizing, he got angry instead.`},
{l:108,t:'ならでは (unique to, only X could)',n:`Noun plus ならではの means something only that place, person or thing can offer. It is used as praise: 地元[じもと]ならではの味[あじ].`,q:`
これは/京都[きょうと]＿の/お菓子[かし]です。|ならでは|ばかり / なりに|This is a sweet you can only get in Kyoto.
手作[てづく]り＿の/温[あたた]かさが/ある。|ならでは|だけで / ばかりで|It has a warmth only handmade things have.
子[こ]ども＿の/自由[じゆう]な/発想[はっそう]に/驚[おどろ]いた。|ならでは|ばかり / ほど|I was amazed by the kind of free thinking only a child has.
北海道[ほっかいどう]＿の/冬[ふゆ]の/楽[たの]しみ方[かた]を/教[おし]えてもらった。|ならでは|しか / ばかり|I was taught ways to enjoy winter that are unique to Hokkaido.
長[なが]い/経験[けいけん]が/ある/彼[かれ]＿の/アドバイスだった。|ならでは|しか / だけに|It was advice only someone with his years of experience could give.`},
{l:108,t:'と共[とも]に (together with, along with)',n:`と共[とも]に has two uses: "together with" a person or group, and "as A changes, B changes too". It is more formal than と一緒[いっしょ]に: 時代[じだい]と共[とも]に変[か]わる.`,q:`
家族[かぞく]＿/新[あたら]しい/年[とし]を/迎[むか]えた。|と共[とも]に|と同時[どうじ]で / に共[とも]に|I welcomed the new year with my family.
年[とし]を/取[と]る＿、/目[め]が/悪[わる]くなってきた。|と共[とも]に|に共[とも]に / で共[とも]に|As I've gotten older, my eyesight has gotten worse.
町[まち]の/発展[はってん]＿/人口[じんこう]も/増[ふ]えた。|と共[とも]に|を共[とも]に / の共[とも]に|As the town developed, its population grew too.
チームの/仲間[なかま]＿/優勝[ゆうしょう]を/目指[めざ]す。|と共[とも]に|が共[とも]に / で共[とも]に|I'm aiming for the championship together with my teammates.
春[はる]になる＿、/町[まち]に/観光客[かんこうきゃく]が/戻[もど]ってきた。|と共[とも]に|と一緒[いっしょ]で / に共[とも]に|With the arrival of spring, tourists came back to the town.`},
{l:108,t:'うちに (while, and before you know it)',n:`ているうちに says that while one thing goes on, a change happens, often without the person noticing: 話[はな]しているうちに仲良[なかよ]くなった. The second half is usually a change, not a plan.`,q:`
本[ほん]を/読[よ]んでいる＿、/いつの間[ま]にか/朝[あさ]になっていた。|うちに|あいだで / ところに|While I was reading, morning came before I knew it.
何度[なんど]も/聞[き]いている＿、/この/曲[きょく]が/好[す]きになった。|うちに|ばかりに / ままに|After listening to it again and again, I came to like this song.
話[はな]している＿、/二人[ふたり]が/同[おな]じ/高校[こうこう]の/出身[しゅっしん]だと/わかった。|うちに|うちで / ながらに|As we talked, we found out we went to the same high school.
日本[にほん]に/住[す]んでいる＿、/箸[はし]の/使[つか]い方[かた]が/上手[じょうず]になった。|うちに|うちを / までに|Living in Japan, I got better at using chopsticks.
迷[まよ]っている＿、/チケットが/売[う]り切[き]れてしまった。|うちに|うちで / あいだを|While I was making up my mind, the tickets sold out.`},
{l:108,t:'ないうちに (before)',n:`ないうちに means "before something happens", while it still hasn't. 知[し]らないうちに means "without realizing it", and a time phrase plus 経[た]たないうちに means "before even that much time had passed".`,q:`
気[き]が/変[か]わら＿/契約[けいやく]してしまおう。|ないうちに|ないあいだで / ないままに|Let's sign the contract before I change my mind.
知[し]ら＿、/ずいぶん/遠[とお]くまで/歩[ある]いてきていた。|ないうちに|ないまでに / なくうちに|Without realizing it, I had walked a long way.
一年[いちねん]も/経[た]た＿/彼[かれ]は/会社[かいしゃ]を/辞[や]めた。|ないうちに|ないまでも / なくうちに|He quit the company before even a year had passed.
先生[せんせい]に/見[み]つから＿、/早[はや]く/片付[かたづ]けよう。|ないうちに|ないうちで / なかったうちに|Let's clean up fast before the teacher finds us.
発表[はっぴょう]が/始[はじ]まら＿/もう一度[いちど]/確認[かくにん]しておこう。|ないうちに|ないうちを / ないままで|Let's check one more time before the presentation starts.`},
{l:108,t:'なりに (in one\'s own way)',n:`なりに means "in its own way, within its limits": someone does what they can given who or what they are. It follows a noun or plain form, and becomes なりの before a noun: 子[こ]どもなりに考[かんが]えた.`,q:`
子[こ]どもは/子[こ]ども＿/いろいろ/悩[なや]んでいるんだよ。|なりに|ならでは / ほど|Kids worry about all sorts of things too, in their own way.
私[わたし]＿/一生懸命[いっしょうけんめい]/頑張[がんば]ったつもりだ。|なりに|ならでは / ばかりに|I think I did my best, in my own way.
彼[かれ]には/彼[かれ]＿の/考[かんが]えが/あるはずだ。|なり|ばかり / ほど|He must have his own way of thinking about it.
料理[りょうり]は/下手[へた]だけど、/下手[へた]＿/工夫[くふう]している。|なりに|ばかりに / ほどに|I'm bad at cooking, but I try to be creative in my own way.
安[やす]い/部屋[へや]でも、/安[やす]い＿の/良[よ]さが/ある。|なり|ならでは / ばかり|Even a cheap room has its own good points.`},
{l:108,t:'限[かぎ]り (as long as, as far as)',n:`限[かぎ]り sets a limit or condition: "as long as" a state continues, or "as far as" someone knows or saw. It follows a plain verb, and 知[し]る限[かぎ]り or 見[み]た限[かぎ]りでは are common.`,q:`
私[わたし]が/知[し]っている＿、/彼[かれ]は/嘘[うそ]を/つかない/人[ひと]だ。|限[かぎ]り|うち / ばかり|As far as I know, he isn't someone who lies.
雨[あめ]が/降[ふ]らない＿、/試合[しあい]は/行[おこな]われます。|限[かぎ]り|ばかり / まで|As long as it doesn't rain, the game will go ahead.
練習[れんしゅう]を/続[つづ]ける＿、/必[かなら]ず/上手[じょうず]になる。|限[かぎ]り|ばかり / ところ|As long as you keep practicing, you'll definitely improve.
生[い]きている＿、/夢[ゆめ]を/あきらめたくない。|限[かぎ]り|ばかり / ほど|As long as I'm alive, I don't want to give up on my dream.
見[み]た＿/では、/特[とく]に/問題[もんだい]は/なさそうだ。|限[かぎ]り|まで / ほど|From what I've seen, there doesn't seem to be any problem.`},
{l:108,t:'ないまでも (even if not, at least)',n:`A ないまでも B means "even if not as much as A, at least B". It follows a verb's ない stem, and B is a smaller goal or request, often with せめて: 毎日[まいにち]とは言[い]わないまでも.`,q:`
毎日[まいにち]とは/言[い]わ＿、/週[しゅう]に/三回[さんかい]は/運動[うんどう]したい。|ないまでも|ないうちに / ないばかりか|Maybe not every day, but I want to exercise at least three times a week.
優勝[ゆうしょう]でき＿、/三位以内[さんいいない]には/入[はい]りたい。|ないまでも|ないうちに / ないかぎり|Even if we can't win it all, I want to at least finish in the top three.
満点[まんてん]とは/いか＿、/かなり/よくできたと/思[おも]う。|ないまでも|ないうちに / ないことに|It may not be a perfect score, but I think I did pretty well.
謝[あやま]ら＿、/せめて/説明[せつめい]は/してほしい。|ないまでも|ないうちに / ないことに|Even if you won't apologize, I'd like at least an explanation.
手伝[てつだ]わ＿、/邪魔[じゃま]は/しないでほしい。|ないまでも|ないうちに / ないかぎり|Even if you won't help, at least don't get in the way.`},
{l:108,t:'たものだ (used to)',n:`Verb た form plus ものだ looks back on something the speaker did often in the past, with a nostalgic feel. It often comes with よく or 昔[むかし]は: よく遊[あそ]んだものだ.`,q:`
子[こ]どもの頃[ころ]は/この/川[かわ]で/よく/泳[およ]＿。|いだものだ|いだことだ / ぐものだ|When I was a kid, I used to swim in this river a lot.
学生時代[がくせいじだい]は/友達[ともだち]と/朝[あさ]まで/話[はな]し＿。|たものだ|たわけだ / ているものだ|In my student days, I used to talk with friends until morning.
昔[むかし]は/よく/父[ちち]に/叱[しか]られ＿/なあ。|たものだ|たことだ / るものだ|Back then, my dad used to scold me all the time.
若[わか]い頃[ころ]は/一晩中[ひとばんじゅう]/踊[おど]っ＿/よ。|たものだ|たことだ / てものだ|When I was young, I used to dance all night.
冬[ふゆ]になると、/家族[かぞく]で/ストーブの前[まえ]に集[あつ]まって/みかんを食[た]べ＿。|たものだ|たばかりだ / たことだ|Every winter, my family used to gather by the heater and eat mandarins.`},
{l:108,t:'却[かえ]って (on the contrary, rather)',n:`却[かえ]って says the result went the opposite way from what you meant or expected: you tried to help and it hurt instead. It is often written in kana: かえって.`,q:`
薬[くすり]を/飲[の]んだら、/＿/具合[ぐあい]が/悪[わる]くなった。|却[かえ]って|やっと / ようやく|I took medicine, and it actually made me feel worse.
急[いそ]いだら/＿/時間[じかん]が/かかってしまった。|却[かえ]って|せっかく / ぜひ|Rushing ended up taking me more time instead.
親切[しんせつ]の/つもりだったが、/＿/迷惑[めいわく]を/かけてしまった。|却[かえ]って|さっそく / ぜひ|I meant to be kind, but I ended up causing trouble instead.
安[やす]い/物[もの]を/買[か]うと、/＿/高[たか]く/つくことがある。|却[かえ]って|ぜひ / さっそく|Buying cheap things can end up costing you more.
説明[せつめい]を/聞[き]いて、/＿/わからなくなった。|却[かえ]って|さっそく / ようやく|After hearing the explanation, I was even more confused.`},
{l:109,t:'くらい (to the extent that, so ~ that)',n:`くらい (or ぐらい) shows degree: the state is so strong that the clause before くらい could happen. It follows a plain verb or adjective: 泣[な]きたいくらい痛[いた]い.`,q:`
疲[つか]れて/もう/一歩[いっぽ]も/歩[ある]けない＿だ。|くらい|ばかり / ところ|I'm so tired I can't take another step.
お腹[なか]が/痛[いた]くなる＿/笑[わら]った。|くらい|ばかり / ところ|I laughed so hard my stomach hurt.
彼[かれ]の/部屋[へや]は/座[すわ]る/場所[ばしょ]もない＿/散[ち]らかっている。|くらい|ばかり / ところに|His room is so messy there's nowhere to sit.
負[ま]けて、/泣[な]きたい＿/悔[くや]しかった。|くらい|ばかり / ほうが|We lost, and I was so frustrated I wanted to cry.
隣[となり]の/部屋[へや]の/声[こえ]が/聞[き]こえる＿、/壁[かべ]が/薄[うす]い。|くらい|ばかり / ところ|The walls are so thin you can hear voices from the next room.`},
{l:109,t:'に違[ちが]いない (must be, no doubt)',n:`に違[ちが]いない means the speaker is sure of a guess, based on some evidence. It follows a plain verb or い-adjective, or a noun or な-adjective with no だ: 本当[ほんとう]に違[ちが]いない.`,q:`
電気[でんき]が/ついているから、/彼[かれ]は/家[いえ]に/いる＿。|に違[ちが]いない|に違[ちが]う / が違[ちが]いない|The lights are on, so he must be home.
あの/店[みせ]は/いつも/行列[ぎょうれつ]だから、/おいしい＿。|に違[ちが]いない|に違[ちが]う / で違[ちが]いない|That place always has a line, so it must be good.
彼女[かのじょ]の/笑顔[えがお]を/見[み]ると、/合格[ごうかく]した＿。|に違[ちが]いない|に違[ちが]いある / を違[ちが]いない|Looking at her smile, she must have passed.
こんなに/大[おお]きな/家[いえ]だから、/家賃[やちん]も/高[たか]い＿。|に違[ちが]いない|の違[ちが]いない / に違[ちが]えない|A house this big must have high rent too.
犯人[はんにん]は/この中[なか]の/誰[だれ]か＿。|に違[ちが]いない|に違[ちが]いある / で違[ちが]いない|The culprit must be one of the people here.`},
{l:109,t:'一体[いったい] (what on earth)',n:`一体[いったい] goes with a question word (何[なに], 誰[だれ], どう, いくら) to add strong surprise, doubt or irritation, like "what on earth" or "how in the world".`,q:`
こんな/時間[じかん]に/＿/誰[だれ]が/来[き]たんだろう。|一体[いったい]|全然[ぜんぜん] / 決[けっ]して|Who on earth could have come at this hour?
＿/何[なに]が/あったの？/部屋[へや]が/めちゃくちゃだよ。|一体[いったい]|ちっとも / 少[すこ]しも|What on earth happened? The room is a mess.
彼[かれ]は/＿/何[なに]を/考[かんが]えているのか/わからない。|一体[いったい]|ぜひ / けっして|I have no idea what on earth he's thinking.
この/パソコンは/＿/いくらしたの？|一体[いったい]|全[まった]く / めったに|How much in the world did this computer cost?
＿/どうすれば/彼女[かのじょ]に/許[ゆる]してもらえるのだろう。|一体[いったい]|全然[ぜんぜん] / めったに|How in the world can I get her to forgive me?`},
{l:109,t:'はずがない (can\'t possibly)',n:`はずがない says something can't be true, based on the speaker's reasoning or what they know. It follows a plain verb or adjective, or a noun plus の: 嘘[うそ]のはずがない.`,q:`
あんなに/練習[れんしゅう]したんだから、/負[ま]ける＿。|はずがない|はずだ / わけだ|We practiced so hard, there's no way we'll lose.
真面目[まじめ]な/田中[たなか]さんが/約束[やくそく]を/忘[わす]れる＿。|はずがない|はずだ / べきだ|Serious Tanaka can't possibly forget a promise.
こんな/簡単[かんたん]な/問題[もんだい]が/わからない＿/よ。|はずがない|はずがある / ことだ|There's no way you don't understand such an easy question.
鍵[かぎ]は/かけたから、/ドアが/開[あ]いている＿。|はずがない|はずだ / ものだ|I locked it, so the door can't be open.
一度[いちど]も会[あ]ったことがない人[ひと]が/私[わたし]の名前[なまえ]を/知[し]っている＿。|はずがない|はずだ / ばかりだ|Someone I've never met can't possibly know my name.`},
{l:109,t:'得[う]る (can, possible)',n:`得[う]る attaches to a verb's masu-stem and means "can happen" or "is possible". The positive is read うる or える; the negative is always 得[え]ない. The most common words are あり得[う]る and あり得[え]ない.`,q:`
地震[じしん]は/いつでも/起[お]こり＿/ことだ。|得[う]る|得[う]ない / 得[う]れる|An earthquake is something that can happen at any time.
そんな/ミスは/誰[だれ]にでも/あり＿。|得[う]る|得[う]ない / 得[え]れる|Anyone could make a mistake like that.
あの二人[ふたり]が/付[つ]き合[あ]ってる/なんて、/あり＿/よ。|得[え]ない|得[う]ない / 得[う]れない|No way those two are dating.
考[かんが]え＿/すべての/方法[ほうほう]を/試[ため]してみた。|得[う]る|得[え]ない / 得[う]た|I tried every method I could think of.
この/問題[もんだい]は/一人[ひとり]では/解決[かいけつ]し＿。|得[え]ない|得[う]ない / 得[う]れない|This problem can't be solved by one person alone.`},
{l:109,t:'としても (even if, even assuming)',n:`としても means "even if, even supposing": even if the first part were true, the second part stays the same. It follows a plain form and often comes with たとえ or もし: たとえ失敗[しっぱい]したとしても.`,q:`
今[いま]から/走[はし]った＿、/電車[でんしゃ]には/間[ま]に合[あ]わない。|としても|うちに / ことに|Even if I ran now, I wouldn't make the train.
たとえ/反対[はんたい]された＿、/留学[りゅうがく]する/つもりだ。|としても|としたら / とすれば|Even if they're against it, I plan to study abroad.
一億円[いちおくえん]/あった＿、/仕事[しごと]は/続[つづ]けると/思[おも]う。|としても|ばかりに / うちに|Even if I had a hundred million yen, I think I'd keep working.
冗談[じょうだん]だった＿、/言[い]っていい/ことと悪[わる]い/ことがある。|としても|からこそ / ために|Even if it was a joke, some things just shouldn't be said.
もし明日[あした]/雨[あめ]が降[ふ]った＿、/お祭[まつ]りは/中止[ちゅうし]しない。|としても|からには / ばかりか|Even if it rains tomorrow, we won't cancel the festival.`},
{l:109,t:'なんか・なんて (things like, belittling or surprised emphasis)',n:`なんか and なんて are casual. After a noun, both play something down (私[わたし]なんか, 野菜[やさい]なんか). After a verb or a whole clause, use なんて to show surprise or disbelief: 忘[わす]れるなんて.`,q:`
宿題[しゅくだい]を/忘[わす]れる＿、/君[きみ]らしくないね。|なんて|なんか / ほど|Forgetting your homework isn't like you at all.
試験[しけん]の/前[まえ]の日[ひ]に/遊[あそ]びに/行[い]く＿/信[しん]じられない。|なんて|なんか / ほど|I can't believe you'd go out to have fun the day before the exam.
疲[つか]れたでしょう。/温[あたた]かい/お茶[ちゃ]＿/どう？|なんか|なんて / ばかり|You must be tired. How about some hot tea or something?
たった/五分[ごふん]で/全部[ぜんぶ]/覚[おぼ]えた＿/すごいね。|なんて|なんか / ばかり|You memorized it all in just five minutes? That's amazing.
私[わたし]＿に/そんな/大事[だいじ]な/仕事[しごと]が/できるかな。|なんか|なんて / ばかり|I wonder if someone like me can handle such an important job.`},
{l:109,t:'ということは (that means)',n:`ということは draws a conclusion from what was just said or noticed: "so that means...". It can start a reply, or follow a plain clause or noun: 雨[あめ]ということは中止[ちゅうし]だね.`,q:`
「明日[あした]は/休[やす]みです」/「＿、/授業[じゅぎょう]も/ないんですね」|ということは|というより / というのに|"Tomorrow is a day off." "So that means there's no class either, right?"
返事[へんじ]が/ない＿、/まだ/寝[ね]ている/んだろう。|ということは|というより / というのに|No reply means they're probably still asleep.
「チケット、もう/売[う]り切[き]れだって」/「＿、/明日[あした]のコンサートには/行[い]けないね」|ということは|というより / といっても|"They say the tickets are already sold out." "So that means we can't go to tomorrow's concert."
締[し]め切[き]りが/金曜日[きんようび]＿、/あと/三日[みっか]しか/ない。|ということは|というより / というのも|If the deadline is Friday, that means there are only three days left.
彼[かれ]が/まだ/来[こ]ない＿、/何[なに]か/あったのかもしれない。|ということは|というより / といっても|If he's still not here, something might have happened.`},
{l:109,t:'わけがない (no way that)',n:`わけがない flatly denies a possibility: "there's no way". It follows a plain verb or adjective, and in casual talk the が often drops (できるわけない), but type the full わけがない here.`,q:`
こんな/量[りょう]を/一日[いちにち]で/食[た]べきれる＿。|わけがない|わけだ / わけにはいかない|There's no way I can eat this much in one day.
一度[いちど]も/勉強[べんきょう]してない/のに、/合格[ごうかく]できる＿。|わけがない|わけだ / わけにはいかない|You never studied once, so there's no way you'll pass.
あの/けちな/兄[あに]が/おごってくれる＿/よ。|わけがない|わけだ / わけにいく|No way my stingy older brother would treat us.
初[はじ]めて作[つく]った料理[りょうり]が/店[みせ]の味[あじ]に/勝[か]てる＿。|わけがない|わけだ / わけにはいかない|There's no way the first dish I ever made could beat a restaurant's.
毎晩[まいばん]/遅[おそ]くまで/起[お]きていたら、/疲[つか]れが/取[と]れる＿。|わけがない|わけだ / わけにはいかない|If you stay up late every night, there's no way you'll recover from being tired.`},
{l:110,t:'ほど (the more ~, the more)',n:`～ば～ほど means "the more X, the more Y": the same word goes in ば form, then plain form + ほど. The ば part can drop, which sounds more written: 駅[えき]に近[ちか]いほど便利[べんり]だ.`,q:`
練習[れんしゅう]すれば/する＿/上手[じょうず]に/なるよ。|ほど|ばかり / まで|The more you practice, the better you'll get.
考[かんが]える＿/わからなく/なって/きた。|ほど|ために / とか|The more I thought about it, the less I understood.
駅[えき]に/近[ちか]い＿/家賃[やちん]が/高[たか]く/なる。|ほど|より / まで|The closer to the station, the higher the rent.
年齢[ねんれい]が上[あ]がる＿、/けがの回復[かいふく]に/時間[じかん]が/かかる。|ほど|のに / ばかりか|The older one gets, the longer it takes to recover from an injury.
道具[どうぐ]は/簡単[かんたん]な＿/使[つか]いやすい。|ほど|より / まで|The simpler a tool is, the easier it is to use.`},
{l:110,t:'つつ・つつも (while; although)',n:`Verb stem + つつ means doing two things at once, like ながら but more written. つつも means "although": you know or feel one thing but do the opposite.`,q:`
景色[けしき]を/楽[たの]しみ＿、/ゆっくり/山[やま]を/登[のぼ]った。|つつ|ものの / ほど|I climbed the mountain slowly, enjoying the view as I went.
両親[りょうしん]に/感謝[かんしゃ]し＿、/毎日[まいにち]を/大切[たいせつ]に/過[す]ごしたい。|つつ|ほど / まま|I want to live each day with care, while staying grateful to my parents.
地図[ちず]を/確認[かくにん]し＿、/知[し]らない/町[まち]を/歩[ある]いた。|つつ|つつある / ものの|I walked around the unfamiliar town, checking the map as I went.
体[からだ]に/悪[わる]いと/わかり＿、/甘[あま]い物[もの]が/やめられない。|つつも|つつある / ほど|Although I know it's bad for me, I can't give up sweets.
早[はや]く/寝[ね]ようと/思[おも]い＿、/また/朝[あさ]まで/起[お]きていた。|つつも|まま / ものの|Although I meant to go to bed early, I stayed up until morning again.`},
{l:110,t:'ものの (although)',n:`Plain form + ものの means "although X is true, Y doesn't follow as you'd expect." It sounds a little formal: 買[か]ったものの、使[つか]っていない.`,q:`
新[あたら]しい/パソコンを/買[か]った＿、/使[つか]い方[かた]が/よくわからない。|ものの|ものだから / ものなら|Although I bought a new computer, I don't really know how to use it.
試験[しけん]には/合格[ごうかく]した＿、/成績[せいせき]は/あまり/よくなかった。|ものの|ものだ / ことに|I passed the exam, but my score wasn't very good.
頭[あたま]では/わかっている＿、/なかなか/行動[こうどう]に/移[うつ]せない。|ものの|ものなら / からには|I understand it in my head, but I just can't put it into action.
旅行[りょこう]の/予約[よやく]は/した＿、/まだ/休[やす]みが/取[と]れていない。|ものの|ものか / ために|I booked the trip, but I still haven't been able to get the time off.
店[みせ]は/小[ちい]さい＿、/料理[りょうり]の/味[あじ]は/確[たし]かだ。|ものの|ものなら / ばかりに|The restaurant is small, but the food is reliably good.`},
{l:110,t:'一方[いっぽう]で (on the other hand, while)',n:`Plain form + 一方で sets two sides of something next to each other: "while X, on the other hand Y." Na-adjectives take な or である, nouns take である.`,q:`
この/仕事[しごと]は/給料[きゅうりょう]が/いい＿、/休[やす]みが/少[すく]ない。|一方[いっぽう]で|ばかりで / うちに|This job pays well, but on the other hand there are few days off.
都会[とかい]の/生活[せいかつ]は/便利[べんり]な＿、/自然[しぜん]が/少[すく]ない。|一方[いっぽう]で|ついでに / とたんに|City life is convenient, but on the other hand there's little nature.
スマホは/役[やく]に立[た]つ＿、/使[つか]いすぎると/目[め]が疲[つか]れる。|一方[いっぽう]で|おかげで / せいで|Smartphones are useful, but if you use them too much your eyes get tired.
兄[あに]は/勉強[べんきょう]が/得意[とくい]な＿、/スポーツは/まったく/だめだ。|一方[いっぽう]で|たびに / ために|My older brother is good at studying, but he's hopeless at sports.
子[こ]どもの/数[かず]が/減[へ]っている＿、/お年寄[としよ]りは/増[ふ]えている。|一方[いっぽう]で|最中[さいちゅう]に / とおりに|While the number of children is falling, the number of elderly people is rising.`},
{l:110,t:'ながらも (although, even while)',n:`ながらも means "although" or "even though": two things that seem not to fit go together. It attaches to a verb stem, an い-adjective, a na-adjective stem or a noun. After a verb, plain ながら usually reads as "while doing", so the も makes the "although" clear: 負[ま]けながらも.`,q:`
試合[しあい]には/負[ま]け＿、/いい/経験[けいけん]に/なった。|ながらも|つつある / たがる|We lost the match, but it was still a good experience.
医者[いしゃ]に/止[と]められ＿、/父[ちち]は/お酒[さけ]を/やめなかった。|ながらも|ばかりに / つつある|Even though the doctor told him to stop, my father didn't give up drinking.
何度[なんど]も/失敗[しっぱい]し＿、/彼[かれ]は/最後[さいご]まで/あきらめなかった。|ながらも|つつある / ついでに|Even though he failed many times, he didn't give up until the end.
一度[いちど]は/断[ことわ]り＿、/兄[あに]は/結局[けっきょく]/引[ひ]き受[う]けてくれた。|ながらも|つつある / ほど|My older brother turned it down at first, but in the end he agreed to do it.
希望[きぼう]の/大学[だいがく]に/合格[ごうかく]し＿、/姉[あね]は/就職[しゅうしょく]を/選[えら]んだ。|ながらも|つつある / ばかりに|My older sister got into the university she wanted, but she chose to get a job instead.`},
{l:111,t:'～なり～なり (either ~ or ~, for example)',n:`AなりBなり gives two example choices and says "do one of these, or something like it." It attaches to nouns or verbs in dictionary form, and is often used for advice: 電話[でんわ]なりメールなりで.`,q:`
わからない時[とき]は/先生[せんせい]に聞[き]く＿/辞書[じしょ]で調[しら]べるなり/しなさい。|なり|ほど / まで|When you don't understand something, ask the teacher or look it up in a dictionary.
疲[つか]れたなら/コーヒーを飲[の]む＿/少[すこ]し寝[ね]るなり/すればいい。|なり|やら / ほど|If you're tired, have a coffee or take a short nap or something.
電話[でんわ]＿/メールなりで/返事[へんじ]を/ください。|なり|でも / しか|Please reply by phone, email, or some other way.
週末[しゅうまつ]は映画[えいが]を見[み]る＿/散歩[さんぽ]するなりして/気分[きぶん]を変[か]えたら？|なり|のに / ほど|Why not watch a movie or go for a walk this weekend for a change of mood?
必要[ひつよう]なら/コピーする＿/写真[しゃしん]を撮[と]るなり/ご自由[じゆう]に/どうぞ。|なり|ほど / まで|If you need it, feel free to make a copy or take a photo.`},
{l:111,t:'た末[すえ]・の末[すえ] (after a long ~, in the end)',n:`Verb た form + 末, or noun + の末, means "after a long stretch of X, finally Y." The X is usually effort, worry or discussion.`,q:`
何度[なんど]も/話[はな]し合[あ]った＿、/結婚[けっこん]を/決[き]めた。|末[すえ]|最中[さいちゅう] / うちに|After talking it over many times, they decided to get married.
一週間[いっしゅうかん]/悩[なや]んだ＿、/その仕事[しごと]を/断[ことわ]った。|末[すえ]|とたん / ついでに|After agonizing over it for a week, I turned down the job.
長[なが]い/議論[ぎろん]の＿、/計画[けいかく]は/中止[ちゅうし]に/なった。|末[すえ]|ほど / とたん|After a long debate, the plan was called off.
苦労[くろう]の＿、/やっと/自分[じぶん]の店[みせ]を/開[ひら]いた。|末[すえ]|まで / ばかり|After a lot of hardship, I finally opened my own shop.
いろいろ/迷[まよ]った＿、/青[あお]いセーターを/買[か]うことにした。|末[すえ]|ほど / ばかり|After going back and forth for a long time, I decided to buy the blue sweater.`},
{l:111,t:'まで (even, to the point of)',n:`After a noun, まで means "even": it adds the most unexpected item to a list. After a te-form verb, てまで means "going as far as doing X," often with a negative judgment.`,q:`
子[こ]どもに＿/笑[わら]われて/しまった。|まで|しか / ほど|Even the kids laughed at me.
親友[しんゆう]に＿/うそを/つかれるとは/思[おも]わなかった。|まで|しか / より|I never thought even my best friend would lie to me.
彼[かれ]は/休[やす]みの日[ひ]＿/会社[かいしゃ]に/行[い]っている。|まで|しか / ほど|He goes to the office even on his days off.
お金[かね]を借[か]りて＿/新[あたら]しい車[くるま]を/買[か]う/必要[ひつよう]はない。|まで|ほど / ばかり|There's no need to go as far as borrowing money to buy a new car.
母[はは]は/私[わたし]の友[とも]だちの/誕生日[たんじょうび]＿/覚[おぼ]えている。|まで|だけに / より|My mother even remembers my friends' birthdays.`},
{l:111,t:'かねない (could well, might)',n:`Verb stem + かねない means "this could well happen," always about a bad result. Don't mix it up with かねる, which means "can't."`,q:`
運転[うんてん]しながら/スマホを見[み]ると/事故[じこ]を/起[お]こし＿。|かねない|かねる / がたい|If you look at your phone while driving, you could well cause an accident.
無理[むり]を/続[つづ]けると/病気[びょうき]に/なり＿よ。|かねない|かねる / っぽい|If you keep pushing yourself, you could end up getting sick.
小[ちい]さな/ミスが/大[おお]きな問題[もんだい]に/つながり＿。|かねない|かねる / たがる|A small mistake could well lead to a big problem.
彼[かれ]なら/そんなことも/言[い]い＿。|かねない|かねる / かねて|He's just the kind of person who might say something like that.
予定[よてい]を/メモしないと/大事[だいじ]な/約束[やくそく]を/忘[わす]れ＿。|かねない|かねる / たがる|If you don't write your plans down, you might forget an important appointment.`},
{l:111,t:'はさておき (setting aside)',n:`Noun or question clause + はさておき means "leaving X aside for now," then you move to the point you care about. 冗談[じょうだん]はさておき is a common set phrase.`,q:`
冗談[じょうだん]＿、/そろそろ/仕事[しごと]の話[はなし]を/しよう。|はさておき|にとって / において|Jokes aside, let's start talking about work.
値段[ねだん]＿、/このデザインは/すごく/いいと思[おも]う。|はさておき|にとって / によって|Setting the price aside, I think this design is really good.
結果[けっか]＿、/最後[さいご]まで/頑張[がんば]ったことが/大切[たいせつ]だ。|はさておき|のおかげで / によると|Whatever the result, what matters is that you kept going to the end.
誰[だれ]が悪[わる]いか＿、/まず/問題[もんだい]を/解決[かいけつ]しよう。|はさておき|に関[かん]して / によれば|Let's leave aside who's to blame and solve the problem first.
上手[じょうず]かどうか＿、/歌[うた]うのが/好[す]きなんだ。|はさておき|によって / として|Whether I'm good or not, I just like singing.`},
{l:111,t:'であれ (whether it is, no matter)',n:`Noun + であれ means "even if it's X" or "no matter what X is," as in 何[なん]であれ and 誰[だれ]であれ. AであれBであれ means "whether A or B." It is formal and written.`,q:`
理由[りゆう]が/何[なん]＿、/遅刻[ちこく]は/遅刻[ちこく]だ。|であれ|なのに / だから|Whatever the reason, late is late.
相手[あいて]が/誰[だれ]＿、/ルールは/守[まも]ってもらう。|であれ|だけに / なので|No matter who they are, they have to follow the rules.
大人[おとな]＿/子[こ]どもであれ、/料金[りょうきん]は/同[おな]じです。|であれ|でしか / なのに|Whether adult or child, the fee is the same.
どんな/仕事[しごと]＿、/最後[さいご]まで/責任[せきにん]を/持[も]つべきだ。|であれ|なのに / だけで|Whatever the job, you should take responsibility for it to the end.
晴[は]れ＿/雨[あめ]であれ、/試合[しあい]は/予定[よてい]どおり/行[おこな]う。|であれ|なのに / だから|Rain or shine, the match will go ahead as planned.`},
{l:111,t:'まい・まいか (will not, determined not to; I suspect)',n:`Dictionary form + まい is a written negative (る-verbs can also take the stem: 食[た]べまい): "I won't" (a strong decision, often まいと決[き]める) or "probably won't." ～のではあるまいか means "I suspect that ~," a careful written guess.`,q:`
もう二度[にど]と/あの店[みせ]には/行[い]く＿と決[き]めた。|まい|ない / まま|I decided I would never go to that shop again.
みんなの/前[まえ]では/泣[な]く＿と/がまんした。|まい|ない / ように|I held back so I wouldn't cry in front of everyone.
この天気[てんき]なら/明日[あした]/雨[あめ]は/降[ふ]る＿。|まい|ない / べき|With weather like this, it probably won't rain tomorrow.
この計画[けいかく]は/失敗[しっぱい]するのでは/ある＿。|まいか|ないか / べきか|I suspect this plan may fail.
彼女[かのじょ]は/本当[ほんとう]は/寂[さび]しいのでは/ある＿。|まいか|ないか / ものか|I wonder if she isn't actually lonely.`},
{l:112,t:'と言[い]っても (although I say, even so)',n:`X と言っても means "I said X, but don't expect too much": it corrects what the listener might imagine. It attaches to plain forms and nouns.`,q:`
料理[りょうり]が/できる＿、/カレーぐらいしか/作[つく]れない。|と言[い]っても|と言[い]えば / と言[い]うより|I can cook, but only something like curry.
旅行[りょこう]に/行[い]った＿、/隣[となり]の県[けん]に/一晩[ひとばん]/泊[と]まっただけだ。|と言[い]っても|と言[い]えば / というのは|I went on a trip, but I just stayed one night in the next prefecture.
庭[にわ]が/ある＿、/すごく/狭[せま]いんです。|と言[い]っても|と言[い]えば / というと|We do have a yard, but it's really small.
社長[しゃちょう]＿、/三人[さんにん]で/やっている/小[ちい]さな会社[かいしゃ]です。|と言[い]っても|と言[い]えば / として|I'm the company president, but it's a small company run by three people.
暖[あたた]かく/なった＿、/朝[あさ]は/まだ/寒[さむ]い。|と言[い]っても|と言[い]うと / ように|It's gotten warmer, but mornings are still cold.`},
{l:112,t:'がち (tend to, prone to)',n:`Verb stem or noun + がち means "tends to," usually about something bad that happens often. It works like a na-adjective: 病気[びょうき]がちな人[ひと], 遅[おく]れがちだ.`,q:`
冬[ふゆ]は/運動不足[うんどうぶそく]に/なり＿だ。|がち|っぽい / まい|In winter we tend not to get enough exercise.
父[ちち]は/最近[さいきん]/病気[びょうき]＿で、/よく病院[びょういん]に/行[い]く。|がち|ほど / っぽさ|My father has been sickly lately and often goes to the hospital.
一人[ひとり]で/暮[く]らすと/野菜[やさい]が/不足[ふそく]し＿だ。|がち|っぽい / ほど|When you live alone, you tend not to eat enough vegetables.
雨[あめ]の日[ひ]は/電車[でんしゃ]が/遅[おく]れ＿です。|がち|っぽい / まい|Trains tend to be late on rainy days.
私[わたし]は/つい人[ひと]に/頼[たよ]り＿なので、/気[き]をつけたい。|がち|っぽい / かねる|I tend to rely on other people, so I want to be careful about that.`},
{l:112,t:'に応[おう]じて (according to, in response to)',n:`Noun + に応じて means "matching X" or "depending on X": the thing changes to fit the situation, ability or request. Before a noun it becomes に応じた.`,q:`
季節[きせつ]＿/メニューを/変[か]えている。|に応[おう]じて|に比[くら]べて / について|We change the menu to suit the season.
経験[けいけん]＿/給料[きゅうりょう]が/決[き]まる。|に応[おう]じて|にとって / のわりに|Pay is set according to experience.
お客[きゃく]さんの/希望[きぼう]＿/デザインを/変更[へんこう]します。|に応[おう]じて|にとって / をはじめ|We change the design in response to what the customer wants.
天気[てんき]＿/練習[れんしゅう]の/場所[ばしょ]を/変[か]える。|に応[おう]じて|に関[かん]して / として|We change where we practice depending on the weather.
年[とし]＿/無理[むり]のない/運動[うんどう]を/選[えら]ぼう。|に応[おう]じて|に反[はん]して / として|Choose exercise that suits your age and doesn't push you too hard.`},
{l:112,t:'ようがない (no way to)',n:`Verb stem + ようがない means "there's no way to do it": not that you don't want to, but that the means or information is missing.`,q:`
住所[じゅうしょ]が/わからないので、/手紙[てがみ]を/送[おく]り＿。|ようがない|かねない / がちだ|I don't know the address, so there's no way to send the letter.
連絡先[れんらくさき]を/知[し]らないから、/謝[あやま]り＿んだ。|ようがない|かねない / たがる|I don't have their contact info, so there's no way for me to apologize.
こんなに/壊[こわ]れていたら、/もう/直[なお]し＿。|ようがない|かねない / やすい|If it's this broken, there's no way to fix it anymore.
本人[ほんにん]が/何[なに]も/言[い]わないので、/助[たす]け＿。|ようがない|がちだ / かける|They won't say anything themselves, so there's no way to help them.
説明書[せつめいしょ]が/ないので、/使[つか]い＿。|ようがない|がちだ / たがる|There's no manual, so there's no way to use it.`},
{l:112,t:'にすぎない (no more than, merely)',n:`Noun or plain form + にすぎない means "it's only X, nothing more," playing down how big or important something is.`,q:`
それは/ただの/うわさ＿。|にすぎない|にとって / に対[たい]して|That's nothing more than a rumor.
私[わたし]は/言[い]われたことを/した＿。|にすぎない|わけにはいかない / かねない|I merely did what I was told.
日本[にほん]に/いたのは/たった/三[さん]か月[げつ]＿。|にすぎない|にしては / どころか|I was only in Japan for three months.
この数字[すうじ]は/一[ひと]つの/例[れい]＿。|にすぎない|に応[おう]じる / ばかりか|This figure is merely one example.
合格[ごうかく]は/ゴールではなく、/スタート＿。|にすぎない|にかぎる / ものの|Passing isn't the finish line, it's only the start.`},
{l:112,t:'以上[いじょう] (since, now that)',n:`Plain form + 以上 means "since X is the case, Y naturally follows." Y is often a duty, a resolve or a conclusion, like べきだ or なければならない. Nouns take である.`,q:`
一度[いちど]/やると/言[い]った＿、/最後[さいご]まで/責任[せきにん]を/持[も]つ。|以上[いじょう]|一方[いっぽう]で / ものの|Since I said I'd do it, I'll see it through to the end.
学生[がくせい]である＿、/勉強[べんきょう]が/一番[いちばん]/大切[たいせつ]だ。|以上[いじょう]|ものの / ながら|Since you're a student, studying comes first.
試合[しあい]に/出[で]る＿、/絶対[ぜったい]に/勝[か]ちたい。|以上[いじょう]|ものの / うちに|Since I'm playing in the match, I definitely want to win.
お金[かね]を/払[はら]った＿、/文句[もんく]を言[い]う/権利[けんり]は/ある。|以上[いじょう]|ものの / くせに|Since I paid, I have the right to complain.
日本[にほん]に/住[す]む＿、/日本語[にほんご]が/できたほうがいい。|以上[いじょう]|ながらも / とたん|If you're going to live in Japan, it's better to be able to speak Japanese.`},
{l:112,t:'上[うえ]で (after, upon doing; when it comes to)',n:`Verb た form + 上で, or noun + の上で, means "after doing X properly, then Y." Dictionary form + 上で means "in doing X" or "when it comes to X."`,q:`
よく/考[かんが]えた＿/決[き]めてください。|上[うえ]で|うちに / ところで|Please decide after thinking it over carefully.
家族[かぞく]と/相談[そうだん]の＿/お返事[へんじ]します。|上[うえ]で|うちに / とたん|I'll give you my answer after talking it over with my family.
説明[せつめい]を/読[よ]んだ＿/サインして/ください。|上[うえ]で|ばかりで / とたんに|Please sign after reading the explanation.
外国語[がいこくご]を/学[まな]ぶ＿/一番[いちばん]/大切[たいせつ]なのは/何[なん]ですか。|上[うえ]で|うちに / ほど|When it comes to learning a foreign language, what's the most important thing?
仕事[しごと]を/する＿/時間[じかん]を守[まも]ることは/基本[きほん]だ。|上[うえ]で|ほど / ものの|When it comes to work, being on time is a basic rule.`},
{l:112,t:'なり (as soon as)',n:`Dictionary form + なり means "the moment X happened, Y happened," often something sudden. It describes someone else's past actions, not your own.`,q:`
息子[むすこ]は/学校[がっこう]から/戻[もど]る＿/冷蔵庫[れいぞうこ]を/開[あ]けた。|なり|ほど / うえで|The moment my son got back from school, he opened the fridge.
彼女[かのじょ]は/その手紙[てがみ]を/読[よ]む＿/泣[な]き出[だ]した。|なり|まで / ほど|As soon as she read the letter, she burst into tears.
犬[いぬ]は/私[わたし]の顔[かお]を/見[み]る＿/走[はし]ってきた。|なり|ばかり / ことに|The moment the dog saw my face, it came running.
部長[ぶちょう]は/会議室[かいぎしつ]に/入[はい]る＿/大[おお]きな声[こえ]で/怒[おこ]り始[はじ]めた。|なり|まま / ほど|As soon as the department head walked into the meeting room, they started shouting angrily.
父[ちち]は/電話[でんわ]を/切[き]る＿/出[で]かけていった。|なり|とたん / ほど|The moment my father hung up the phone, he headed out.`}
];
