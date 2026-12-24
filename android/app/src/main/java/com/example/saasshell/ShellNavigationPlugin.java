package com.example.saasshell;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.webkit.WebBackForwardList;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Arrays;
import java.util.List;

/** Link routing, hardware back button and deep links. These run natively because the panel is a remote page. */
@CapacitorPlugin(name = "ShellNavigation")
public class ShellNavigationPlugin extends Plugin {

    /** Lets the panel close a modal or menu instead of navigating back: call preventDefault(). */
    private static final String BACK_EVENT_SCRIPT =
        "(function(){return !window.dispatchEvent(new Event('shell:back',{cancelable:true}));})()";

    private String panelUrl = "";
    private String deepLinkScheme = "";
    private List<String> allowedHosts;

    // Both fields are only touched on the UI thread.
    private String pendingDeepLink;
    private boolean started = false;

    @Override
    public void load() {
        panelUrl = getConfig().getString("panelUrl", "");
        deepLinkScheme = getConfig().getString("deepLinkScheme", "");
        String[] hosts = getConfig().getArray("allowedHosts", new String[0]);
        allowedHosts = Arrays.asList(hosts);

        bridge.setWebViewClient(new ShellWebViewClient(bridge));

        getActivity()
            .getOnBackPressedDispatcher()
            .addCallback(
                getActivity(),
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        bridge
                            .getWebView()
                            .evaluateJavascript(BACK_EVENT_SCRIPT, handled -> {
                                if (!"true".equals(handled)) navigateBack();
                            });
                    }
                }
            );
    }

    @PluginMethod
    public void getStartUrl(PluginCall call) {
        getActivity()
            .runOnUiThread(() -> {
                JSObject result = new JSObject();
                result.put("url", pendingDeepLink != null ? pendingDeepLink : panelUrl);
                pendingDeepLink = null;
                started = true;
                call.resolve(result);
            });
    }

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (isShellUrl(url)) return null;
        switch (UrlPolicy.classify(url.getScheme(), url.getHost(), allowedHosts)) {
            case EXTERNAL:
                openExternally(url);
                return true;
            case BLOCK:
                return true;
            default:
                return false;
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        Uri data = intent.getData();
        boolean replayed = (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (!Intent.ACTION_VIEW.equals(intent.getAction()) || data == null || replayed) return;

        String target = UrlPolicy.resolveDeepLink(data.toString(), panelUrl, allowedHosts, deepLinkScheme);
        if (target == null) return;
        if (started) {
            bridge.getWebView().loadUrl(target);
        } else {
            pendingDeepLink = target;
        }
    }

    private boolean isShellUrl(Uri url) {
        Uri local = Uri.parse(bridge.getLocalUrl());
        return local.getScheme().equals(url.getScheme()) && local.getHost().equals(url.getHost());
    }

    /** Goes to the previous panel page, skipping the shell's own pages; otherwise backgrounds the app. */
    private void navigateBack() {
        WebView webView = bridge.getWebView();
        WebBackForwardList history = webView.copyBackForwardList();
        int current = history.getCurrentIndex();
        String currentUrl = webView.getUrl();
        if (currentUrl != null && !isShellUrl(Uri.parse(currentUrl))) {
            for (int index = current - 1; index >= 0; index--) {
                if (!isShellUrl(Uri.parse(history.getItemAtIndex(index).getUrl()))) {
                    webView.goBackOrForward(index - current);
                    return;
                }
            }
        }
        getActivity().moveTaskToBack(true);
    }

    private void openExternally(Uri url) {
        try {
            getContext().startActivity(new Intent(Intent.ACTION_VIEW, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException | SecurityException e) {
            Logger.warn("ShellNavigation", "No app can open " + url.getScheme() + " links");
        }
    }
}
