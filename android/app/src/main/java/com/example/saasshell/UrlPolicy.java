package com.example.saasshell;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Locale;

/**
 * Java port of src/lib/urlPolicy.ts. Keep it free of Android imports so that
 * `npm run test:native` can check it against the shared fixtures.
 */
public final class UrlPolicy {

    public enum Decision {
        INTERNAL,
        EXTERNAL,
        WEBVIEW,
        BLOCK
    }

    private UrlPolicy() {}

    private static String normalizeHost(String host) {
        String value = host.trim().toLowerCase(Locale.ROOT);
        return value.endsWith(".") ? value.substring(0, value.length() - 1) : value;
    }

    public static boolean isHostAllowed(String host, List<String> allowedHosts) {
        if (host == null) return false;
        String target = normalizeHost(host);
        if (target.isEmpty()) return false;
        for (String entry : allowedHosts) {
            String rule = normalizeHost(entry);
            if (rule.startsWith("*.")) {
                String suffix = rule.substring(1);
                if (target.length() > suffix.length() && target.endsWith(suffix)) return true;
            } else if (target.equals(rule)) {
                return true;
            }
        }
        return false;
    }

    public static Decision classify(String scheme, String host, List<String> allowedHosts) {
        if (scheme == null) return Decision.BLOCK;
        switch (scheme.toLowerCase(Locale.ROOT)) {
            case "about":
            case "blob":
            case "data":
                return Decision.WEBVIEW;
            case "content":
            case "file":
            case "intent":
            case "javascript":
                return Decision.BLOCK;
            case "https":
                return isHostAllowed(host, allowedHosts) ? Decision.INTERNAL : Decision.EXTERNAL;
            default:
                return Decision.EXTERNAL;
        }
    }

    /** Returns the panel URL to load for an incoming link, or null to ignore it. */
    public static String resolveDeepLink(String link, String panelUrl, List<String> allowedHosts, String customScheme) {
        try {
            URI uri = new URI(link);
            if (uri.getScheme() == null) return null;
            if (!customScheme.isEmpty() && uri.getScheme().equalsIgnoreCase(customScheme)) {
                String path = (orEmpty(uri.getRawAuthority()) + orEmpty(uri.getRawPath())).replaceFirst("^/+", "");
                URI panel = new URI(panelUrl);
                StringBuilder target = new StringBuilder();
                target.append(panel.getScheme()).append("://").append(panel.getRawAuthority()).append('/').append(path);
                if (uri.getRawQuery() != null) target.append('?').append(uri.getRawQuery());
                if (uri.getRawFragment() != null) target.append('#').append(uri.getRawFragment());
                return target.toString();
            }
            return classify(uri.getScheme(), uri.getHost(), allowedHosts) == Decision.INTERNAL ? link : null;
        } catch (URISyntaxException e) {
            return null;
        }
    }

    private static String orEmpty(String value) {
        return value == null ? "" : value;
    }
}
