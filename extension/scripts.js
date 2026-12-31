// Tsumiage extension: what runs on which sites. None of it is in manifest.json, so nothing runs, reads or counts anywhere until the student has
// pressed Turn on (welcome.html). Then background.js registers these (turnOn). Used by background.js, popup.html, look.js and read.js.
// A site added here also needs its address under host_permissions in manifest.json (build.py checks that).
self.tsScripts = self.tsScripts || (() => {
  const LOOK = ['https://news.web.nhk/*', 'https://*.nhk.or.jp/*', 'https://*.syosetu.com/*', 'https://*.kakuyomu.jp/*', 'https://*.yomujp.com/*', 'https://*.jgrpg-sakura.com/*', 'https://*.note.com/*', 'https://*.japantv.app/*', 'https://*.supernative.tv/*', 'https://*.librivox.org/*'];
  const READ = LOOK.slice(0, 7), YT = ['https://www.youtube.com/*', 'https://m.youtube.com/*', 'https://www.youtube-nocookie.com/embed/*'];
  // Prime Video, Disney+, Hulu and HBO Max. On amazon.com only the video pages, never the shop.
  const PV = ['https://www.primevideo.com/*', 'https://www.amazon.com/gp/video/*'], DP = ['https://www.disneyplus.com/*'], PLAY = PV.concat(DP, 'https://www.hulu.com/*', 'https://www.hbomax.com/*', 'https://hbomax.com/*', 'https://play.hbomax.com/*');
  const list = [
    { id: 'nf-page', matches: ['https://www.netflix.com/*'], js: ['page.js'], world: 'MAIN' },
    { id: 'nf', matches: ['https://www.netflix.com/*'], js: ['place.js', 'pop-host.js', 'netflix.js'] },
    { id: 'pl-page', matches: PV.concat(DP), js: ['players-page.js'], world: 'MAIN', runAt: 'document_start' },
    { id: 'pl', matches: PLAY, js: ['players.js', 'subs.js', 'addfile.js', 'ask.js', 'place.js', 'pop-host.js', 'netflix.js'] },
    { id: 'yt-embed', matches: ['https://www.youtube.com/embed/*', 'https://www.youtube-nocookie.com/embed/*'], js: ['youtube.js'], world: 'MAIN', runAt: 'document_start', allFrames: true },
    { id: 'yt-page', matches: YT, js: ['ytpage.js'], world: 'MAIN', allFrames: true },
    { id: 'watch', matches: YT.concat('https://www.crunchyroll.com/*', 'https://static.crunchyroll.com/*', 'https://www.twitch.tv/*', 'https://player.twitch.tv/*'), js: ['ask.js', 'watch.js'], allFrames: true },
    { id: 'look', matches: LOOK, js: ['scripts.js', 'place.js', 'pop-host.js', 'look.js'] },
    { id: 'read', matches: READ, js: ['scripts.js', 'read.js'] },
    { id: 'tadoku', matches: ['https://tadoku.org/japanese/*'], js: ['place.js', 'pop-host.js', 'tadoku.js'] },
    { id: 'bridge', matches: ['https://tsumiage.atljapanese.com/*'], js: ['bridge.js'] }
  ];
  const names = a => a.map(m => m.replace(/^https:\/\/(\*\.)?/, '').replace(/\/.*$/, ''));
  return { list, looks: names(LOOK), reads: names(READ) };
})();
