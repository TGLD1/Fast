package com.fastek.motion;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashSet;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final int LOCATION_PERMISSION_REQUEST = 42;
    private static final String APP_ORIGIN = "https://localhost";

    private WebView webView;
    private GeolocationPermissions.Callback pendingLocationCallback;
    private String pendingLocationOrigin;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(7, 17, 31));
        getWindow().setNavigationBarColor(Color.rgb(7, 17, 31));
        getWindow().getDecorView().setSystemUiVisibility(0);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(244, 247, 249));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebViewClient(new LocalAssetsClient());
        webView.setWebChromeClient(new LocationChromeClient());
        setContentView(webView);
        webView.loadUrl(APP_ORIGIN + "/");
    }

    @Override
    public void onRequestPermissionsResult(
            int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != LOCATION_PERMISSION_REQUEST || pendingLocationCallback == null) {
            return;
        }
        boolean granted = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
        pendingLocationCallback.invoke(pendingLocationOrigin, granted, false);
        pendingLocationCallback = null;
        pendingLocationOrigin = null;
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private final class LocationChromeClient extends WebChromeClient {
        @Override
        public void onGeolocationPermissionsShowPrompt(
                String origin, GeolocationPermissions.Callback callback) {
            if (!APP_ORIGIN.equals(origin)) {
                callback.invoke(origin, false, false);
                return;
            }
            boolean hasLocation = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED
                    || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
            if (hasLocation) {
                callback.invoke(origin, true, false);
                return;
            }
            pendingLocationOrigin = origin;
            pendingLocationCallback = callback;
            requestPermissions(
                    new String[] {
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                    },
                    LOCATION_PERMISSION_REQUEST);
        }
    }

    private final class LocalAssetsClient extends WebViewClient {
        private final Set<String> allowedAssets = new HashSet<>();

        LocalAssetsClient() {
            allowedAssets.add("index.html");
            allowedAssets.add("styles.css");
            allowedAssets.add("app.js");
            allowedAssets.add("manifest.json");
            allowedAssets.add("sw.js");
            allowedAssets.add("assets/icon.svg");
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            if (!url.startsWith(APP_ORIGIN + "/")) {
                return errorResponse();
            }
            String path = request.getUrl().getPath();
            String asset = path == null || "/".equals(path) ? "index.html" : path.substring(1);
            if (!allowedAssets.contains(asset)) {
                return errorResponse();
            }
            try {
                InputStream stream = getAssets().open("www/" + asset);
                return new WebResourceResponse(mimeType(asset), "UTF-8", stream);
            } catch (IOException exception) {
                return errorResponse();
            }
        }

        private WebResourceResponse errorResponse() {
            return new WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    404,
                    "Not Found",
                    null,
                    new ByteArrayInputStream(new byte[0]));
        }

        private String mimeType(String asset) {
            if (asset.endsWith(".html")) return "text/html";
            if (asset.endsWith(".css")) return "text/css";
            if (asset.endsWith(".js")) return "application/javascript";
            if (asset.endsWith(".json")) return "application/json";
            if (asset.endsWith(".svg")) return "image/svg+xml";
            return "application/octet-stream";
        }
    }
}
