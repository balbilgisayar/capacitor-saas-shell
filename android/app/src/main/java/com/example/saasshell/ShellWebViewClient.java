package com.example.saasshell;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;

class ShellWebViewClient extends BridgeWebViewClient {

    ShellWebViewClient(Bridge bridge) {
        super(bridge);
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        // Embedded frames (payment forms, video players) must not launch the system browser.
        String scheme = request.getUrl().getScheme();
        if (!request.isForMainFrame() && ("https".equals(scheme) || "http".equals(scheme))) return false;
        return super.shouldOverrideUrlLoading(view, request);
    }

    /**
     * The panel's own 4xx/5xx pages are shown as-is, as on iOS. Capacitor would replace them
     * with the offline screen, which is reserved here for network failures.
     */
    @Override
    public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {}
}
