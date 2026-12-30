// Tsumiage extension: the page that says what the extension reads. It opens once, and nothing runs on any site until its button is pressed.
const $ = id => document.getElementById(id);
function done() { $('ask').hidden = true; $('done').hidden = false; $('h').textContent = 'Tsumiage is on'; document.title = 'Tsumiage is on'; $('h').focus(); }
$('go').onclick = async () => {
  $('go').disabled = true; $('err').hidden = true;
  const r = await chrome.runtime.sendMessage({ k: 'agree' }).catch(() => null);
  if (r && r.ok) return done();
  $('go').disabled = false; $('err').hidden = false;
};
chrome.storage.local.get('agreed').then(g => { if (g.agreed) done(); });
