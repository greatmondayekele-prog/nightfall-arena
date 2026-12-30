#!/usr/bin/env bash
# Build the signed NIGHTFALL APK locally without Gradle/network.
# Requires: JDK 17 (JAVA_HOME), Android SDK platform 34 + build-tools 34
# (ANDROID_HOME), and signing env: KEYSTORE_PATH, KEYSTORE_PASSWORD,
# KEY_ALIAS, KEY_PASSWORD. Output: nightfall-arena-v<version>.apk in repo root.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$JAVA_HOME/bin:$PATH"
BT="$ANDROID_HOME/build-tools/34.0.0"
JAR="$ANDROID_HOME/platforms/android-34/android.jar"
VER=$(grep -oP 'appVersionName = "\K[^"]+' android/app/build.gradle)
CODE=$(grep -oP 'appVersionCode = \K[0-9]+' android/app/build.gradle)
WORK=$(mktemp -d)
bash tools/decode-assets.sh >/dev/null
# manifest with real applicationId (Gradle normally substitutes it)
sed -e "s/\${applicationId}/com.nightfall.arena/g" \
    -e 's/<manifest /<manifest package="com.nightfall.arena" /' \
  android/app/src/main/AndroidManifest.xml > "$WORK/AndroidManifest.xml"
"$BT/aapt2" compile --dir android/app/src/main/res -o "$WORK/res.zip"
"$BT/aapt2" link -o "$WORK/base.apk" -I "$JAR" \
  --manifest "$WORK/AndroidManifest.xml" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$CODE" --version-name "$VER" \
  --java "$WORK/gen" "$WORK/res.zip"
mkdir -p "$WORK/classes"
"$JAVA_HOME/bin/javac" --release 11 -cp "$JAR" \
  -d "$WORK/classes" $(find android/app/src/main/java "$WORK/gen" -name '*.java')
"$BT/d8" --lib "$JAR" --min-api 24 --output "$WORK" \
  $(find "$WORK/classes" -name '*.class')
cp "$WORK/base.apk" "$WORK/unsigned.apk"
(cd "$WORK" && zip -q unsigned.apk classes.dex)
mkdir -p "$WORK/assets"
cp -r www "$WORK/assets/www"
(cd "$WORK" && zip -qr unsigned.apk assets)
"$BT/zipalign" -p -f 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
OUT="nightfall-arena-v${VER}.apk"
"$BT/apksigner" sign --ks "$KEYSTORE_PATH" --ks-type PKCS12 \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "env:KEYSTORE_PASSWORD" --key-pass "env:KEY_PASSWORD" \
  --out "$OUT" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose "$OUT" | head -4
ls -lh "$OUT"
rm -rf "$WORK"
