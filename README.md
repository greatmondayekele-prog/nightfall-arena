# NIGHTFALL

Original fast arena shooter. **Created by GEM.** — quick respawn, tight gunplay, dash ability,
first to 15 eliminations against 5 AI bots. Installable Android app + installable PWA.
The game is fully self-contained (no CDN), so it plays **offline** after install;
internet is used for the in-app update check.

- Package id: `com.nightfall.arena`
- Game code: `www/` (plain JS raycaster FPS, touch + keyboard/mouse)
- Android shell: `android/` (WebView + native update installer bridge)
- CI: `.github/workflows/build-apk.yml` builds a **signed** release APK

## How updates install over the installed app

Android only allows an update to install over an existing app when **both** are true:

1. The new APK is signed with the **same signing key** as the installed one.
2. The new APK has a **higher `versionCode`**.

This project guarantees both: every CI build signs with the one keystore stored in
GitHub Secrets, and you bump `versionCode` for each release (see below).

In-app flow: on the menu screen the game checks
`https://api.github.com/repos/greatmondayekele-prog/nightfall-arena/releases/latest`.
If a newer release exists it shows **⬆ Update available → UPDATE**. Tapping it
downloads the release APK and opens the Android installer, which installs it over
the current version (data kept). First time, Android may ask you to allow
"Install unknown apps" for NIGHTFALL — allow it, then tap UPDATE again.

The PWA version updates the same way via its service worker (reload prompt).

## One-time setup

### 1. Create the GitHub repo
The API integration could not create it (403), so create it in the browser:
<https://github.com/new> → name **`nightfall-arena`**, public (public releases let the
in-app updater download without a token), no README/gitignore (this project has them).

### 2. Add signing secrets
Repo → **Settings → Secrets and variables → Actions → New repository secret**, add:

| Secret | Value |
|---|---|
| `KEYSTORE_BASE64` | contents of `keystore-base64.txt` from the signing folder (kept OUTSIDE this repo) |
| `KEYSTORE_PASSWORD` | from `signing-secrets.txt` in the signing folder |
| `KEY_ALIAS` | `nightfall-arena` |
| `KEY_PASSWORD` | from `signing-secrets.txt` (same as keystore password) |

> ⚠️ **Never lose or rotate this key.** If the keystore or its password is lost,
> no future build can ever update the installed app — users would have to uninstall
> and reinstall. Back up the signing folder somewhere safe. Never commit the
> keystore or passwords to git (`.gitignore` already blocks them).

To mint a key yourself instead (e.g. on a machine with a JDK):
```bash
keytool -genkeypair -v -keystore nightfall-arena-release.p12 -storetype PKCS12 \
  -alias nightfall-arena -keyalg RSA -keysize 2048 -validity 10950
base64 -w0 nightfall-arena-release.p12   # -> KEYSTORE_BASE64 secret
```

### 3. Push the code
```bash
cd nightfall-arena
git init -b main
git add .
git commit -m "NIGHTFALL v1.0.0"
git remote add origin https://github.com/greatmondayekele-prog/nightfall-arena.git
git push -u origin main
```

### 4. Release v1.0.0 (builds the signed APK)
```bash
git tag v1.0.0
git push origin v1.0.0
```
GitHub Actions builds `nightfall-arena-v1.0.0.apk`, uploads it as a workflow artifact,
and attaches it to the GitHub Release. (You can also run the workflow manually
from the Actions tab — artifact only, no release.)

### 5. Install on your phone
Open the repo's **Releases** page on the phone → download `nightfall-arena-v1.0.0.apk`
→ tap it → allow install from your browser if asked → **Install**. Play offline
anywhere; when a newer release exists, the menu shows the UPDATE button.

## Shipping an update

1. Bump the version in **both** places:
   - `android/app/build.gradle`: `appVersionCode` (+1) and `appVersionName`
   - `www/version.js`: `APP_VERSION` and `APP_VERSION_CODE` (and `CACHE` in `www/sw.js`)
2. Commit, tag `vX.Y.Z` (must match `appVersionName`), push the tag.
3. CI builds + signs with the same key and publishes the release.
4. Installed apps see the update on the menu and install it over themselves.

## Controls
- **Phone:** left joystick move (push fully to sprint), drag right side to aim,
  FIRE / JUMP / DASH / RELOAD buttons.
- **Laptop:** WASD, mouse (click to lock pointer), click shoot, Shift sprint,
  Space jump, E dash, R reload.

## PWA (no APK needed)
Serve `www/` over HTTPS (e.g. GitHub Pages) and open it on the phone →
browser menu → **Install app / Add to Home screen**. Works offline after first load.

## What's in v1 vs coming in updates

**In v1 (playable now):** lobby with mode cards, 4 operators (Assault/Recon/Defense/
Support, each with active skill + passive), loadout (AR/SMG/shotgun/sniper + pistol,
swap, reserve ammo), Squad Fight 4v4 with ally+enemy bots, Hot Zone capture,
Weapon Master, Training Range, sprint/slide/jump/crouch, ADS (sniper scope),
recoil/spread, minimap, compass, cash per kill + buy ammo/armor, kill feed,
hitmarkers, damage-direction indicator, kill-streak banner, countdown, respawn
timer, end screen with K/D + MVP, HUD button size/opacity settings, in-app updates.

**Coming in updates:** Battle Royale mode (card shown in lobby), online multiplayer
(v1 bots only), more maps/operators/weapons, ranked/profile progression.
