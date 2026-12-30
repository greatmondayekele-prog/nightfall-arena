'use strict';
/* In-app updates.
   - Android APK: checks GitHub Releases, downloads the new APK and hands it to the
     Android installer via the native bridge. Same signing key + higher versionCode
     => installs OVER the current app, keeping data.
   - Browser/PWA: service worker detects a new version and offers a reload. */
document.getElementById('ver').textContent = window.APP_NAME + ' v' + window.APP_VERSION;
document.getElementById('appLogo').textContent = window.APP_NAME;
document.title = window.APP_NAME;
document.getElementById('credit').textContent = 'Created by ' + window.CREATOR;

function newer(a, b) { // is a newer than b? (semver-ish)
  const pa = a.replace(/^v/, '').split('.').map(Number), pb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) > (pb[i] || 0)) return true; if ((pa[i] || 0) < (pb[i] || 0)) return false; }
  return false;
}
async function checkForUpdate() {
  try {
    const r = await fetch('https://api.github.com/repos/' + window.UPDATE_REPO + '/releases/latest',
      { headers: { 'Accept': 'application/vnd.github+json' } });
    if (!r.ok) return;
    const rel = await r.json();
    if (!rel.tag_name || !newer(rel.tag_name, window.APP_VERSION)) return;
    const apk = (rel.assets || []).find(a => a.name.endsWith('.apk'));
    const bar = document.getElementById('updateBar');
    document.getElementById('updateText').textContent = 'Update ' + rel.tag_name + ' available';
    bar.style.display = 'block'; if(window.__nfUpdateChime)window.__nfUpdateChime();
    document.getElementById('updateBtn').onclick = () => {
      if (window.AndroidUpdate && apk) {
        document.getElementById('updateText').textContent = 'Downloading update…';
        window.AndroidUpdate.downloadAndInstall(apk.browser_download_url);
      } else if (apk) {
        window.open(apk.browser_download_url, '_blank');
      } else {
        window.open(rel.html_url, '_blank');
      }
    };
  } catch (e) { /* offline: play on */ }
}
checkForUpdate();
setInterval(checkForUpdate, 30 * 60 * 1000);

/* PWA install + service-worker update prompt */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')
    && location.hostname !== 'appassets.androidplatform.net') { /* native APK: assets bundled, no SW cache to go stale */
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw && nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          const bar = document.getElementById('updateBar');
          document.getElementById('updateText').textContent = 'New version ready';
          bar.style.display = 'block';
          document.getElementById('updateBtn').onclick = () => location.reload();
        }
      });
    });
  }).catch(() => {});
}
