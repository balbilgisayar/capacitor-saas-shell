import Foundation

/// Swift port of src/lib/urlPolicy.ts, checked against the shared fixtures by tests/native/main.swift.
enum UrlPolicy {
    enum Decision: String {
        case `internal`, external, webview, block
    }

    private static func normalizeHost(_ host: String) -> String {
        let value = host.trimmingCharacters(in: .whitespaces).lowercased()
        return value.hasSuffix(".") ? String(value.dropLast()) : value
    }

    static func isHostAllowed(_ host: String, _ allowedHosts: [String]) -> Bool {
        let target = normalizeHost(host)
        if target.isEmpty { return false }
        return allowedHosts.contains { entry in
            let rule = normalizeHost(entry)
            if rule.hasPrefix("*.") {
                let suffix = String(rule.dropFirst())
                return target.count > suffix.count && target.hasSuffix(suffix)
            }
            return target == rule
        }
    }

    static func classify(_ url: URL, _ allowedHosts: [String]) -> Decision {
        guard let scheme = url.scheme?.lowercased() else { return .block }
        switch scheme {
        case "about", "blob", "data":
            return .webview
        case "content", "file", "intent", "javascript":
            return .block
        case "https":
            return isHostAllowed(url.host ?? "", allowedHosts) ? .internal : .external
        default:
            return .external
        }
    }

    /// Returns the panel URL to load for an incoming link, or nil to ignore it.
    static func resolveDeepLink(_ link: URL, panelUrl: URL, allowedHosts: [String], scheme: String) -> URL? {
        if !scheme.isEmpty, link.scheme?.lowercased() == scheme.lowercased() {
            guard let source = URLComponents(url: link, resolvingAgainstBaseURL: false),
                  let panel = URLComponents(url: panelUrl, resolvingAgainstBaseURL: false) else { return nil }
            let joined = (source.percentEncodedHost ?? "") + source.percentEncodedPath
            var target = URLComponents()
            target.scheme = panel.scheme
            target.percentEncodedHost = panel.percentEncodedHost
            target.port = panel.port
            target.percentEncodedPath = "/" + String(joined.drop(while: { $0 == "/" }))
            target.percentEncodedQuery = source.percentEncodedQuery
            target.percentEncodedFragment = source.percentEncodedFragment
            return target.url
        }
        return classify(link, allowedHosts) == .internal ? link : nil
    }
}
