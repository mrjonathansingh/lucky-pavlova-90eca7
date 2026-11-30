package app.frame.anime;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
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

public class MainActivity extends Activity {
    private static final String SITE_HOST = "mrjonathansingh.github.io";
    private static final String SITE_PATH = "/lucky-pavlova-90eca7/";
    private static final String HOME = "https://" + SITE_HOST + SITE_PATH + "?v=115";
    private WebView web;
    private LinearLayout connectionError;
    private FrameLayout launchCover;
    private TextView launchStatus;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private long launchStarted;
    private boolean showingLaunch = true;
    private boolean launchPageLoaded = false;
    private boolean startupFailed = false;
    private static final int FILE_PICKER_REQUEST = 1150;
    private ValueCallback<Uri[]> pendingFileSelection;

    private int dp(int size) {
        return (int) (size * getResources().getDisplayMetrics().density + 0.5f);
    }

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(7, 9, 18));
        getWindow().setNavigationBarColor(Color.rgb(7, 9, 18));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(7, 9, 18));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(7, 9, 18));
        web.setVisibility(View.INVISIBLE);
        launchStarted = SystemClock.uptimeMillis();
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        // Identify the Android package to FRAME for its first-run backup import prompt.
        settings.setUserAgentString(settings.getUserAgentString() + " FRAMEAndroid115");
        settings.setDomStorageEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        // A WebView does not provide an Android file picker automatically.
        // This enables FRAME's existing JSON backup restore input on phones.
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

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (isFrame(request.getUrl())) return false;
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
                connectionError.setVisibility(View.GONE);
                if (!showingLaunch) web.setVisibility(View.VISIBLE);
            }

            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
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
        headline.setText("FRAME. 115");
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
        mainHandler.postDelayed(() -> {
            if (showingLaunch && !startupFailed && launchPageLoaded) finishStartup();
            else if (showingLaunch && !startupFailed && launchStatus != null)
                launchStatus.setText("CONNECTING TO THE ANIME REALM");
        }, 6500);
    }

    private void checkStartupReady() {
        if (web == null || !showingLaunch || startupFailed || !launchPageLoaded) return;
        web.evaluateJavascript("(function(){var a=document.getElementById('frame-home');"
            + "if(!a||document.readyState==='loading')return false;"
            + "var imgs=Array.from(a.querySelectorAll('img')).slice(0,6);"
            + "return !imgs.length||imgs.filter(function(i){return i.complete&&i.naturalWidth>0}).length"
            + ">=Math.min(3,imgs.length);})()", value -> {
                if (!showingLaunch || startupFailed) return;
                long elapsed = SystemClock.uptimeMillis() - launchStarted;
                if ("true".equals(value) && elapsed >= 1650) {
                    finishStartup();
                } else if (elapsed < 6400) {
                    mainHandler.postDelayed(this::checkStartupReady, 230);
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
        if (requestCode != FILE_PICKER_REQUEST) return;
        if (pendingFileSelection == null) return;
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
        mainHandler.removeCallbacksAndMessages(null);
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
