package app.frame.anime;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Bitmap;
import android.graphics.Color;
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
                connectionError.setVisibility(View.GONE);
                web.setVisibility(View.VISIBLE);
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    showConnectionError();
                }
            }

            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame() && response.getStatusCode() >= 400) {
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
        setContentView(root);
        web.loadUrl(HOME);
    }

    private void showConnectionError() {
        if (web == null || connectionError == null) return;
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
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
