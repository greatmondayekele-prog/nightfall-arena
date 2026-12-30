'use strict';
/* In-app updates (v1.1.2+):
   On every app launch / lobby entry, fetch the repo's www/version.js (raw)
   and compare APP_VERSION_CODE. If newer, show UPDATE AVAILABLE alert with
   UPDATE NOW (native bridge downloads+installs the release APK, installing
   OVER the current app) and LATER (dismissed for this session only, shown
   again next launch). Falls back to GitHub Releases page if no APK asset. */
document.getElementById('ver').textContent = window.APP_NAME + ' v' + window.APP_VERSION;
document.getElementById('appLogo').textContent = window.APP_NAME;
document.title = window.APP_NAME;
document.getElementById('credit').textContent = 'Created by ' + window.CREATOR;

let updateDismissed = false, updateShown = false;
async function checkForUpdate() {
  if (updateDismissed || updateShown) return;
  try {
    const mock = new URLSearchParams(location.search).get('mockUpdate');
    let remoteVer = null, remoteCode = 0, changelog = '';
    if (mock) { remoteVer = mock; remoteCode = 999; changelog = 'Movement fixed, close buttons on every panel, animated effects, explosive barrels.'; }
    else {
      const r = await fetch('https://raw.githubusercontent.com/' + window.UPDATE_REPO +
        '/main/www/version.js?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const txt = await r.text();
      const mv = txt.match(/APP_VERSION\s*=\s*"([^"]+)"/);
      const mc = txt.match(/APP_VERSION_CODE\s*=\s*(\d+)/);
      const ml = txt.match(/CHANGELOG\s*=\s*"([^"]*)"/);
      if (!mv || !mc) return;
      remoteVer = mv[1]; remoteCode = Number(mc[1]); changelog = ml ? ml[1] : '';
    }
    if (remoteCode <= (window.APP_VERSION_CODE || 0)) return;
    updateShown = true;
    const alertBox = document.getElementById('updateAlert');
    document.getElementById('updateAlertText').textContent =
      'NIGHTFALL v' + remoteVer + ' is ready (you have v' + window.APP_VERSION + '). ' +
      changelog + ' It installs over your current app - your progress stays.';
    alertBox.classList.remove('hidden');
    if (window.__nfUpdateChime) window.__nfUpdateChime();
    document.getElementById('updateLaterBtn').onclick = () => {
      updateDismissed = true; alertBox.classList.add('hidden'); };
    document.getElementById('updateNowBtn').onclick = async () => {
      const btn = document.getElementById('updateNowBtn');
      btn.textContent = 'CHECKING...';
      try {
        const rr = await fetch('https://api.github.com/repos/' + window.UPDATE_REPO + '/releases/latest',
          { headers: { 'Accept': 'application/vnd.github+json' } });
        if (rr.ok) {
          const rel = await rr.json();
          const apk = (rel.assets || []).find(a => a.name.endsWith('.apk'));
          if (apk && window.AndroidUpdate) {
            btn.textContent = 'DOWNLOADING...';
            window.AndroidUpdate.downloadAndInstall(apk.browser_download_url);
            return;
          }
          if (apk) { window.open(apk.browser_download_url, '_blank'); return; }
          if (rel.html_url) { window.open(rel.html_url, '_blank'); return; }
        }
      } catch (e) { /* fall through */ }
      window.open('https://github.com/' + window.UPDATE_REPO + '/releases', '_blank');
      btn.textContent = 'UPDATE NOW';
    };
  } catch (e) { /* offline: play on, check again next launch */ }
}
checkForUpdate();
setInterval(checkForUpdate, 30 * 60 * 1000);

/* PWA service-worker update prompt (browser only, not native APK) */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')
    && location.hostname !== 'appassets.androidplatform.net') {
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
