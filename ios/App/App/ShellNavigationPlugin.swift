import Capacitor
import UIKit
import WebKit

/// Link routing, swipe-back and deep links. These run natively because the panel is a remote page.
@objc(ShellNavigationPlugin)
public class ShellNavigationPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShellNavigationPlugin"
    public let jsName = "ShellNavigation"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getStartUrl", returnType: CAPPluginReturnPromise)
    ]

    // Both properties are only touched on the main thread.
    private var pendingDeepLink: URL?
    private var started = false

    private var panelUrl: String { getConfig().getString("panelUrl") ?? "" }
    private var allowedHosts: [String] { getConfig().getArray("allowedHosts") as? [String] ?? [] }

    override public func load() {
        DispatchQueue.main.async { [weak self] in
            self?.webView?.allowsBackForwardNavigationGestures = true
        }
        for name in [Notification.Name.capacitorOpenURL, Notification.Name.capacitorOpenUniversalLink] {
            NotificationCenter.default.addObserver(self, selector: #selector(openLink(_:)), name: name, object: nil)
        }
    }

    @objc func getStartUrl(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let url = self.pendingDeepLink?.absoluteString ?? self.panelUrl
            self.pendingDeepLink = nil
            self.started = true
            call.resolve(["url": url])
        }
    }

    override public func shouldOverrideLoad(_ navigationAction: WKNavigationAction) -> NSNumber? {
        guard let url = navigationAction.request.url else { return nil }
        // The shell's own pages and embedded frames keep Capacitor's default handling.
        if let local = bridge?.config.localURL, url.scheme == local.scheme, url.host == local.host { return nil }
        if let frame = navigationAction.targetFrame, !frame.isMainFrame { return nil }

        switch UrlPolicy.classify(url, allowedHosts) {
        case .internal, .webview:
            // target="_blank" and window.open have no target frame: stay in this WebView.
            if navigationAction.targetFrame == nil {
                webView?.load(navigationAction.request)
                return true
            }
            return false
        case .external:
            UIApplication.shared.open(url)
            return true
        case .block:
            return true
        }
    }

    @objc private func openLink(_ notification: Notification) {
        guard let link = (notification.object as? [String: Any])?["url"] as? URL,
              let panel = URL(string: panelUrl),
              let target = UrlPolicy.resolveDeepLink(
                link,
                panelUrl: panel,
                allowedHosts: allowedHosts,
                scheme: getConfig().getString("deepLinkScheme") ?? ""
              )
        else { return }

        DispatchQueue.main.async {
            if self.started {
                self.webView?.load(URLRequest(url: target))
            } else {
                self.pendingDeepLink = target
            }
        }
    }
}
