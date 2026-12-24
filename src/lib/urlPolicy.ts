/**
 * Navigation rules. This file is the reference implementation; the native ports
 * (UrlPolicy.java, UrlPolicy.swift) are checked against the same fixtures in tests/fixtures.
 */
export type NavigationDecision = 'internal' | 'external' | 'webview' | 'block';

/** Schemes the WebView handles itself. */
const WEBVIEW_SCHEMES = new Set(['about', 'blob', 'data']);
/** Schemes a remote page must never be able to open. */
const BLOCKED_SCHEMES = new Set(['content', 'file', 'intent', 'javascript']);

export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/\.$/, '');
}

/** `*.example.com` matches any subdomain, but not `example.com` itself. */
export function isHostAllowed(host: string, allowedHosts: readonly string[]): boolean {
  const target = normalizeHost(host);
  if (!target) return false;
  return allowedHosts.some((entry) => {
    const rule = normalizeHost(entry);
    if (rule.startsWith('*.')) {
      const suffix = rule.slice(1);
      return target.length > suffix.length && target.endsWith(suffix);
    }
    return target === rule;
  });
}

export function classifyUrl(url: string, allowedHosts: readonly string[]): NavigationDecision {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'block';
  }
  const scheme = parsed.protocol.slice(0, -1);
  if (WEBVIEW_SCHEMES.has(scheme)) return 'webview';
  if (BLOCKED_SCHEMES.has(scheme)) return 'block';
  // Only https stays inside the app; plain http always goes to the system browser.
  if (scheme === 'https' && isHostAllowed(parsed.hostname, allowedHosts)) return 'internal';
  return 'external';
}

export interface DeepLinkRules {
  panelUrl: string;
  allowedHosts: readonly string[];
  /** Custom scheme such as `myapp`; empty disables custom-scheme links. */
  scheme: string;
}

/**
 * Maps an incoming link to the panel URL to load, or null to ignore it.
 * `myapp://orders/42?tab=a` becomes `<panel origin>/orders/42?tab=a`.
 */
export function resolveDeepLink(link: string, rules: DeepLinkRules): string | null {
  let parsed: URL;
  try {
    parsed = new URL(link);
  } catch {
    return null;
  }
  if (rules.scheme && parsed.protocol === `${rules.scheme.toLowerCase()}:`) {
    const path = `${parsed.host}${parsed.pathname}`.replace(/^\/+/, '');
    return `${new URL(rules.panelUrl).origin}/${path}${parsed.search}${parsed.hash}`;
  }
  return classifyUrl(link, rules.allowedHosts) === 'internal' ? link : null;
}
