package app.frame.anime;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.provider.DocumentsContract;
import android.widget.Toast;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import android.content.ActivityNotFoundException;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.net.Uri;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebResourceResponse;
import java.io.InputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String SITE_HOST = "mrjonathansingh.github.io";
    private static final String SITE_PATH = "/lucky-pavlova-90eca7/";
    private static final String HOME = "https://" + SITE_HOST + SITE_PATH + "?v=138";
    private static final String GOOGLE_BETA_PACKAGE = "app.frame.anime.api150beta";
    private WebView web;
    private String pendingGoogleCode;
    private boolean pendingGoogleResult, oauthPageReady;
    private boolean googleBeta() { return GOOGLE_BETA_PACKAGE.equals(getPackageName()); }

    // Callbacks carry only short-lived PKCE codes. Never accept access tokens,
    // arbitrary URLs, or the result from a different package or redirect path.
    private boolean captureGoogleCallback(Intent intent) {
        if (!googleBeta() || intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return false;
        Uri uri = intent.getData();
        if (uri == null || !GOOGLE_BETA_PACKAGE.equals(uri.getScheme()) || !"auth".equals(uri.getHost())
                || !"/callback".equals(uri.getPath()) || uri.getPort() != -1 || uri.getUserInfo() != null
                || uri.getFragment() != null) return false;
        java.util.List<String> codes = uri.getQueryParameters("code");
        boolean error = uri.getQueryParameter("error") != null || uri.getQueryParameter("error_code") != null;
        String code = codes.size() == 1 ? codes.get(0) : null;
        pendingGoogleCode = !error && code != null && code.matches("[A-Za-z0-9_-]{8,512}") ? code : null;
        pendingGoogleResult = true;
        // Do not retain the authorization response in the Activity intent.
        setIntent(new Intent(this, MainActivity.class));
        return true;
    }
    private void deliverGoogleCallback() {
        if (!googleBeta() || !pendingGoogleResult || !oauthPageReady || web == null) return;
        Uri here = Uri.parse(web.getUrl() == null ? "" : web.getUrl());
        if (!"https".equals(here.getScheme()) || !SITE_HOST.equals(here.getHost()) || !SITE_PATH.equals(here.getPath())) return;
        String code = pendingGoogleCode;
        pendingGoogleResult = false;
        pendingGoogleCode = null;
        web.evaluateJavascript("if(typeof window.FrameGoogle150Receive==='function')window.FrameGoogle150Receive("
            + (code == null ? "null" : JSONObject.quote(code)) + ")", null);
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (captureGoogleCallback(intent)) deliverGoogleCallback();
    }

    private FramePosterCache posterCache;
    private LinearLayout connectionError;
    private FrameLayout launchCover;
    private TextView launchStatus;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private long launchStarted;
    private boolean showingLaunch = true;
    private boolean launchPageLoaded = false;
    private boolean startupFailed = false;
    private static final int FILE_PICKER_REQUEST = 1150;
    private static final int BACKUP_CREATE_REQUEST = 1220;
    private String pendingBackupJson;
    private ValueCallback<Uri[]> pendingFileSelection;

    private int dp(int size) {
        return (int) (size * getResources().getDisplayMetrics().density + 0.5f);
    }

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        captureGoogleCallback(getIntent());
        getWindow().setStatusBarColor(Color.rgb(7, 9, 18));
        getWindow().setNavigationBarColor(Color.rgb(7, 9, 18));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(7, 9, 18));
        posterCache = new FramePosterCache(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(7, 9, 18));
        // Keep the WebView VISIBLE behind the fully opaque native splash.
        // INVISIBLE prevents offscreen layout/lazy poster requests on Android.
        web.setVisibility(View.VISIBLE);
        launchStarted = SystemClock.uptimeMillis();
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        // Identify the Android package to FRAME for its first-run backup import prompt.
        settings.setUserAgentString(settings.getUserAgentString() + " FRAMEAndroid115" + (googleBeta() ? " FRAMEGoogle150" : ""));
        settings.setDomStorageEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        // A WebView does not provide an Android file picker automatically.
        // This enables FRAME's existing JSON backup restore input on phones.
        // The export action is only exposed to FRAME's bundled HTTPS origin.
        // JavascriptInterface methods may be invoked from frames, so validate
        // the actual document host and the payload before starting the picker.
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void saveBackup(String json) {
                runOnUiThread(() -> saveFrameBackup(json));
            }
        }, "FRAMEAndroidBackup");
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void configure(String json, boolean prompt) {
                runOnUiThread(() -> {
                    if (web == null) return;
                    Uri here=Uri.parse(web.getUrl()==null?"":web.getUrl());
                    if (!"https".equalsIgnoreCase(here.getScheme()) || !SITE_HOST.equalsIgnoreCase(here.getHost()) || here.getPath()==null || !here.getPath().startsWith(SITE_PATH)) return;
                    synchronized (FrameTvmazeAlertJob.LOCK) {
                        try {
                            if (json==null || json.length()>100000) return;
                            if (new org.json.JSONObject(json).optBoolean("enabled",false))
                                FrameTvmazeAlertJob.disable(MainActivity.this);
                        } catch (Exception invalid) { return; }
                        if (!FrameEpisodeAlertJob.configure(MainActivity.this,json)) return;
                    }
                    if (prompt && android.os.Build.VERSION.SDK_INT>=33 &&
                        checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)
                        requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},1340);
                });
            }
            @JavascriptInterface public void configureTVmaze(String json, boolean prompt) {
                runOnUiThread(() -> {
                    if (web == null) return;
                    Uri here=Uri.parse(web.getUrl()==null?"":web.getUrl());
                    if (!"https".equalsIgnoreCase(here.getScheme()) || !SITE_HOST.equalsIgnoreCase(here.getHost()) || here.getPath()==null || !here.getPath().startsWith(SITE_PATH)) return;
                    boolean ok=FrameTvmazeAlertJob.configure(MainActivity.this,json);
                    web.evaluateJavascript("window.dispatchEvent(new CustomEvent('frame:tvmaze-native',{detail:{accepted:"+ok+"}}))",null);
                    if (ok && prompt && android.os.Build.VERSION.SDK_INT>=33 &&
                        checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)
                        requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},1453);
                });
            }
            @JavascriptInterface public void testTVmazeNotification() {
                runOnUiThread(() -> {
                    if(web==null)return;
                    Uri here=Uri.parse(web.getUrl()==null?"":web.getUrl());
                    if(!"https".equalsIgnoreCase(here.getScheme())||!SITE_HOST.equalsIgnoreCase(here.getHost())||here.getPath()==null||!here.getPath().startsWith(SITE_PATH))return;
                    boolean needsPermission=android.os.Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED;
                    if(needsPermission)requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},1453);
                    boolean ok=!needsPermission&&FrameTvmazeAlertJob.testNotification(MainActivity.this);
                    web.evaluateJavascript("window.dispatchEvent(new CustomEvent('frame:tvmaze-test',{detail:{ok:"+ok+",permission:"+needsPermission+"}}))",null);
                });
            }
        }, "FRAMEAndroidAlerts");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> filePathCallback,
                                             FileChooserParams fileChooserParams) {
                if (pendingFileSelection != null) {
                    pendingFileSelection.onReceiveValue(null);
                    pendingFileSelection = null;
                }
                pendingFileSelection = filePathCallback;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, FILE_PICKER_REQUEST);
                    return true;
                } catch (ActivityNotFoundException error) {
                    pendingFileSelection.onReceiveValue(null);
                    pendingFileSelection = null;
                    return false;
                } catch (Exception error) {
                    pendingFileSelection.onReceiveValue(null);
                    pendingFileSelection = null;
                    return false;
                }
            }
        });
        web.setWebViewClient(new WebViewClient() {
            private boolean isFrame(Uri uri) {
                return uri != null && "https".equalsIgnoreCase(uri.getScheme())
                    && SITE_HOST.equalsIgnoreCase(uri.getHost())
                    && uri.getPath() != null && uri.getPath().startsWith(SITE_PATH);
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                // Serve FRAME's complete local shell, themes, scripts and artwork from
                // the APK without fetching the website on every launch. Keep the live
                // HTTPS origin so existing localStorage data is preserved.
                if (isFrame(uri) && "GET".equalsIgnoreCase(request.getMethod())) {
                    String path = uri.getPath().substring(SITE_PATH.length());
                    if (path.isEmpty()) path = "index.html";
                    if (!path.contains("..") && path.matches("[A-Za-z0-9_./-]+")) {
                        try {
                            InputStream stream = getAssets().open("frame_site/" + path);
                            String low = path.toLowerCase(java.util.Locale.ROOT);
                            String type = low.endsWith(".css") ? "text/css" :
                                low.endsWith(".js") ? "application/javascript" :
                                low.endsWith(".html") ? "text/html" :
                                low.endsWith(".webp") ? "image/webp" :
                                low.endsWith(".png") ? "image/png" :
                                low.endsWith(".svg") ? "image/svg+xml" :
                                low.endsWith(".webmanifest") ? "application/manifest+json" :
                                low.endsWith(".json") ? "application/json" :
                                "application/octet-stream";
                            Map<String,String> headers = new HashMap<>();
                            headers.put("Cache-Control", "no-cache");
                            headers.put("Access-Control-Allow-Origin", "*");
                            return new WebResourceResponse(type, "UTF-8", 200, "OK", headers, stream);
                        } catch (IOException missing) {
                            // Unknown dynamic paths still use normal browser requests.
                        }
                    }
                }
                // Download each anime poster once into app-private storage. Saved
                // posters are served from the device on future launches.
                if (posterCache != null && "GET".equalsIgnoreCase(request.getMethod()))
                    return posterCache.intercept(uri);
                return null;
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (isFrame(request.getUrl())) return false;
                if (googleBeta() && "qgiligzuewcxngebcnmf.supabase.co".equals(request.getUrl().getHost())
                        && "/auth/v1/authorize".equals(request.getUrl().getPath())
                        && !request.isForMainFrame()) return true;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                } catch (Exception ex) {
                    // Don't crash if no external app can handle the link.
                }
                return true;
            }

            @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
                super.onPageStarted(view, url, icon);
                launchPageLoaded = false;
                oauthPageReady = false;
                connectionError.setVisibility(View.GONE);
                // WebView remains visible under the opaque launch overlay.
            }

            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (googleBeta()) {
                    oauthPageReady = true;
                    deliverGoogleCallback();
                }
                if (!showingLaunch || startupFailed) return;
                launchPageLoaded = true;
                // Prime content and poster images while the native splash remains visible.
                view.evaluateJavascript("if(window.frameWarmStartup){window.frameWarmStartup();}", null);
                checkStartupReady();
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    startupFailed = true;
                    showConnectionError();
                }
            }

            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame() && response.getStatusCode() >= 400) {
                    startupFailed = true;
                    showConnectionError();
                }
            }
        });

        root.addView(web, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        connectionError = new LinearLayout(this);
        connectionError.setOrientation(LinearLayout.VERTICAL);
        connectionError.setGravity(Gravity.CENTER);
        connectionError.setPadding(dp(26), dp(26), dp(26), dp(26));
        connectionError.setBackgroundColor(Color.rgb(7, 9, 18));

        TextView headline = new TextView(this);
        headline.setText("FRAME. 138");
        headline.setTextColor(Color.rgb(207, 169, 255));
        headline.setTextSize(28f);
        headline.setGravity(Gravity.CENTER);
        connectionError.addView(headline);

        TextView detail = new TextView(this);
        detail.setText("Couldn't load your anime universe. Check your connection and try again.");
        detail.setTextColor(Color.rgb(224, 210, 238));
        detail.setTextSize(15f);
        detail.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams detailParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        detailParams.topMargin = dp(16);
        detailParams.bottomMargin = dp(20);
        connectionError.addView(detail, detailParams);

        Button retry = new Button(this);
        retry.setText("Retry FRAME");
        retry.setAllCaps(false);
        retry.setOnClickListener(v -> {
            connectionError.setVisibility(View.GONE);
            web.setVisibility(View.VISIBLE);
            web.loadUrl(HOME);
        });
        connectionError.addView(retry);

        connectionError.setVisibility(View.GONE);
        root.addView(connectionError, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        launchCover = new FrameLayout(this);
        launchCover.setBackgroundColor(Color.rgb(7, 6, 17));
        launchCover.addView(new FrameSplashView(this), new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        launchStatus = new TextView(this);
        launchStatus.setText("SUMMONING YOUR COLLECTION");
        launchStatus.setTextSize(11f);
        launchStatus.setLetterSpacing(.2f);
        launchStatus.setTextColor(Color.rgb(193, 164, 223));
        launchStatus.setGravity(Gravity.CENTER);
        FrameLayout.LayoutParams statusParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, dp(56), Gravity.BOTTOM);
        statusParams.bottomMargin = dp(48);
        launchCover.addView(launchStatus, statusParams);
        root.addView(launchCover, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        web.loadUrl(HOME);
        // Continue checking real poster readiness instead of forcing the
        // animation off just because the HTML file finished downloading.
        mainHandler.postDelayed(() -> {
            if (showingLaunch && !startupFailed && launchStatus != null)
                launchStatus.setText("PREPARING YOUR SHADOW ARCHIVE");
        }, 5000);
        // A very slow/offline image source must not leave the user trapped.
        // Show the best available view after the bounded startup window.
        mainHandler.postDelayed(() -> {
            if (showingLaunch && !startupFailed && launchPageLoaded) finishStartup();
            else if (showingLaunch && !startupFailed && launchStatus != null)
                launchStatus.setText("CONNECTING TO THE ANIME REALM");
        }, 14500);
    }

    private void checkStartupReady() {
        if (web == null || !showingLaunch || startupFailed || !launchPageLoaded) return;
        web.evaluateJavascript("(function(){return typeof window.frameStartupReady==='function'"
            + "&&window.frameStartupReady();})()", value -> {
                if (!showingLaunch || startupFailed) return;
                long elapsed = SystemClock.uptimeMillis() - launchStarted;
                if ("true".equals(value) && elapsed >= 1900) {
                    finishStartup();
                } else if (elapsed < 14300) {
                    mainHandler.postDelayed(this::checkStartupReady, 240);
                } else {
                    finishStartup();
                }
            });
    }

    private void finishStartup() {
        if (!showingLaunch || web == null) return;
        showingLaunch = false;
        web.setVisibility(View.VISIBLE);
        if (launchCover != null) {
            FrameLayout departing = launchCover;
            departing.animate().alpha(0f).setDuration(380).withEndAction(() -> {
                if (departing.getParent() instanceof ViewGroup)
                    ((ViewGroup)departing.getParent()).removeView(departing);
                if (launchCover == departing) launchCover = null;
            }).start();
        }
    }

    private void saveFrameBackup(String json) {
        if (web == null || json == null || json.length() > 5_000_000) {
            Toast.makeText(this, "Backup too large or unavailable", Toast.LENGTH_LONG).show();
            return;
        }
        Uri here = Uri.parse(web.getUrl() == null ? "" : web.getUrl());
        if (!"https".equalsIgnoreCase(here.getScheme()) ||
            !SITE_HOST.equalsIgnoreCase(here.getHost()) ||
            here.getPath() == null || !here.getPath().startsWith(SITE_PATH)) {
            Toast.makeText(this, "Backup is available inside FRAME only", Toast.LENGTH_LONG).show();
            return;
        }
        try {
            JSONObject parsed = new JSONObject(json);
            if (!"FRAME".equals(parsed.optString("app")) ||
                parsed.optJSONArray("library") == null)
                throw new IllegalArgumentException("Invalid FRAME backup");
            pendingBackupJson = json;
            Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            save.addCategory(Intent.CATEGORY_OPENABLE);
            save.setType("application/json");
            save.putExtra(Intent.EXTRA_TITLE, "FRAME-anime-backup.json");
            startActivityForResult(save, BACKUP_CREATE_REQUEST);
        } catch (Exception problem) {
            pendingBackupJson = null;
            Toast.makeText(this, "Could not prepare backup: " + problem.getMessage(),
                Toast.LENGTH_LONG).show();
        }
    }

    private void showConnectionError() {
        if (web == null || connectionError == null) return;
        showingLaunch = false;
        if (launchCover != null) {
            launchCover.setVisibility(View.GONE);
            launchCover = null;
        }
        web.setVisibility(View.GONE);
        connectionError.setVisibility(View.VISIBLE);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent intent) {
        super.onActivityResult(requestCode, resultCode, intent);
        if (requestCode == BACKUP_CREATE_REQUEST) {
            String content = pendingBackupJson;
            pendingBackupJson = null;
            if (resultCode != RESULT_OK || intent == null || intent.getData() == null ||
                content == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(intent.getData(), "w")) {
                if (out == null) throw new IOException("Destination unavailable");
                out.write(content.getBytes(StandardCharsets.UTF_8));
                out.flush();
                Toast.makeText(this, "FRAME backup saved", Toast.LENGTH_LONG).show();
            } catch (Exception error) {
                Toast.makeText(this, "Backup could not be saved: " + error.getMessage(),
                    Toast.LENGTH_LONG).show();
            }
            return;
        }
        if (requestCode != FILE_PICKER_REQUEST || pendingFileSelection == null) return;
        Uri[] chosen = WebChromeClient.FileChooserParams.parseResult(resultCode, intent);
        pendingFileSelection.onReceiveValue(chosen);
        pendingFileSelection = null;
    }

    @Override
    public void onBackPressed() {
        if (connectionError != null && connectionError.getVisibility() == View.VISIBLE) {
            web.loadUrl(HOME);
        } else if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (pendingFileSelection != null) {
            pendingFileSelection.onReceiveValue(null);
            pendingFileSelection = null;
        }
        pendingBackupJson = null;
        mainHandler.removeCallbacksAndMessages(null);
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
