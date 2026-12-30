package com.nightfall.arena;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import android.widget.Toast;


import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * NIGHTFALL shell: full-screen WebView running the bundled game (works offline),
 * plus a native bridge the in-app updater uses to download a new APK from GitHub
 * Releases and install it OVER this app (same signing key + higher versionCode).
 */
public class MainActivity extends Activity {
    private WebView web;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        // Serve bundled assets over a real https origin: ES modules
        // (<script type=module> + import) are CORS-blocked from file:// in
        // WebView, which left the splash stuck. AssetLoader fixes that and
        // keeps everything offline.
        // v1.1.2: native asset serving (no AndroidX dependency) - same
        // https origin, same offline behaviour, simpler build.
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!"appassets.androidplatform.net".equals(url.getHost()))
                    return null;
                String path = url.getPath();
                if (path == null || !path.startsWith("/assets/")) return null;
                String asset = path.substring("/assets/".length());
                if (asset.contains("..")) return null;
                try {
                    InputStream in = getAssets().open(asset);
                    String mime = "application/octet-stream";
                    if (asset.endsWith(".html")) mime = "text/html";
                    else if (asset.endsWith(".js")) mime = "text/javascript";
                    else if (asset.endsWith(".css")) mime = "text/css";
                    else if (asset.endsWith(".webp")) mime = "image/webp";
                    else if (asset.endsWith(".png")) mime = "image/png";
                    else if (asset.endsWith(".svg")) mime = "image/svg+xml";
                    else if (asset.endsWith(".webmanifest")) mime = "application/manifest+json";
                    else if (asset.endsWith(".json")) mime = "application/json";
                    return new WebResourceResponse(mime, "utf-8", in);
                } catch (Exception e) { return null; }
            }
        });
        web.addJavascriptInterface(new UpdateBridge(), "AndroidUpdate");
        web.addJavascriptInterface(new DeviceBridge(), "AndroidDevice");
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            PowerManager.WakeLock wl = pm.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK, "nightfall:match");
            wl.setReferenceCounted(false);
            wl.acquire(4 * 60 * 60 * 1000L);
        }
        if (android.os.Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager)
                getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(new NotificationChannel(
                "nightfall", "NIGHTFALL updates", NotificationManager.IMPORTANCE_DEFAULT));
        }
        setContentView(web);
        immersive();
        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    @Override public void onBackPressed() { /* menu is in-game; keep the arena open */ }

    /** Permissions, haptics and notifications for the in-game settings screen. */
    public class DeviceBridge {
        @JavascriptInterface public boolean hasPermission(String name) {
            if ("notifications".equals(name))
                return android.os.Build.VERSION.SDK_INT < 33
                    || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                        == PackageManager.PERMISSION_GRANTED;
            if ("microphone".equals(name))
                return checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED;
            if ("install".equals(name))
                return android.os.Build.VERSION.SDK_INT < 26
                    || getPackageManager().canRequestPackageInstalls();
            return true; /* install-time permissions */
        }
        @JavascriptInterface public void requestPermission(String name) {
            runOnUiThread(() -> {
                if ("notifications".equals(name)
                        && android.os.Build.VERSION.SDK_INT >= 33)
                    requestPermissions(new String[]{
                        Manifest.permission.POST_NOTIFICATIONS}, 41);
                else if ("microphone".equals(name))
                    requestPermissions(new String[]{
                        Manifest.permission.RECORD_AUDIO}, 42);
                else if ("install".equals(name)
                        && android.os.Build.VERSION.SDK_INT >= 26)
                    startActivity(new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())));
            });
        }
        @JavascriptInterface public void openAppSettings() {
            runOnUiThread(() -> startActivity(new Intent(
                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getPackageName()))));
        }
        @JavascriptInterface public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null) return;
            if (android.os.Build.VERSION.SDK_INT >= 26)
                v.vibrate(VibrationEffect.createOneShot(ms,
                    VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(ms);
        }
        @JavascriptInterface public void notify(String title, String body) {
            NotificationManager nm = (NotificationManager)
                getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            android.app.Notification.Builder b =
                android.os.Build.VERSION.SDK_INT >= 26
                    ? new android.app.Notification.Builder(MainActivity.this, "nightfall")
                    : new android.app.Notification.Builder(MainActivity.this);
            nm.notify(7, b.setContentTitle(title).setContentText(body)
                .setSmallIcon(R.mipmap.ic_launcher).build());
        }
    }

    public class UpdateBridge {
        /** Called from update.js with the GitHub Release APK download URL. */
        @JavascriptInterface
        public void downloadAndInstall(String apkUrl) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    && !getPackageManager().canRequestPackageInstalls()) {
                runOnUiThread(() -> {
                    Toast.makeText(MainActivity.this,
                        "Allow NIGHTFALL to install updates, then tap UPDATE again",
                        Toast.LENGTH_LONG).show();
                    startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())));
                });
                return;
            }
            new Thread(() -> {
                try {
                    File out = new File(getCacheDir(), "nightfall-arena-update.apk");
                    HttpURLConnection c = (HttpURLConnection) new URL(apkUrl).openConnection();
                    c.setInstanceFollowRedirects(true);
                    c.connect();
                    try (InputStream in = c.getInputStream();
                         FileOutputStream fos = new FileOutputStream(out)) {
                        byte[] buf = new byte[65536]; int n;
                        while ((n = in.read(buf)) > 0) fos.write(buf, 0, n);
                    }
                    Uri uri = Uri.parse("content://" + getPackageName()
                        + ".fileprovider/" + out.getName());
                    Intent install = new Intent(Intent.ACTION_VIEW);
                    install.setDataAndType(uri, "application/vnd.android.package-archive");
                    install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_ACTIVITY_NEW_TASK);
                    runOnUiThread(() -> startActivity(install));
                } catch (Exception e) {
                    runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "Update download failed: " + e.getMessage(), Toast.LENGTH_LONG).show());
                }
            }).start();
        }
    }
}
