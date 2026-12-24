package br.com.juniordev830.cycling;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ENTRY = "https://" + HOST + "/assets/atlas.html";
    private WebView webView;

    private static boolean local(Uri uri) {
        String path = uri.getEncodedPath();
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getEncodedAuthority())
            && path != null && path.startsWith("/assets/")
            && path.matches("/[A-Za-z0-9_./-]+") && !path.contains("..");
    }

    private static WebResourceResponse denied(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason,
            Collections.singletonMap("Cache-Control", "no-store"),
            new ByteArrayInputStream(reason.getBytes(StandardCharsets.UTF_8)));
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(16, 24, 21));
        setContentView(webView);
        // Android 15+ enforces edge-to-edge; keep game controls inside safe insets.
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            webView.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
            webView.requestApplyInsets();
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true); // game modules only; no native JS bridge
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setGeolocationEnabled(false);
        WebView.setWebContentsDebuggingEnabled(false);
        // Native confirm dialogs preserve the tactical race-abandon action.
        webView.setWebChromeClient(new WebChromeClient());

        WebViewAssetLoader.AssetsPathHandler assets =
            new WebViewAssetLoader.AssetsPathHandler(this);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", path -> {
                WebResourceResponse result = assets.handle(path);
                // Android MIME maps vary; ES modules require JavaScript MIME.
                if (result != null && result.getData() != null) {
                    if (path.endsWith(".mjs") || path.endsWith(".js"))
                        result.setMimeType("text/javascript");
                    else if (path.endsWith(".json")) result.setMimeType("application/json");
                    else if (path.endsWith(".webmanifest")) result.setMimeType("application/manifest+json");
                }
                return result;
            }).build();
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !local(request.getUrl());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!"GET".equals(request.getMethod()) || !local(request.getUrl()))
                    return denied(403, "Forbidden");
                WebResourceResponse result = loader.shouldInterceptRequest(request.getUrl());
                return result != null && result.getData() != null ? result : denied(404, "Not Found");
            }
        });
        if (state == null || webView.restoreState(state) == null) webView.loadUrl(ENTRY);
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        webView.saveState(state);
        super.onSaveInstanceState(state);
    }
    @Override protected void onPause() { webView.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); webView.onResume(); }
    @Override public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() { webView.destroy(); super.onDestroy(); }
}
