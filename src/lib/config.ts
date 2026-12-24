import { isHostAllowed, normalizeHost } from './urlPolicy.ts';

export interface AppConfig {
  appId: string;
  appName: string;
  panelUrl: string;
  /** Panel host first, then any extra hosts. */
  allowedHosts: string[];
  backgroundColor: string;
  accentColor: string;
  statusBarContent: 'dark' | 'light';
  deepLinkScheme: string;
  deepLinkHosts: string[];
}

export type Env = Record<string, string | undefined>;

const APP_ID = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/i;
const HOST = /^(\*\.)?([a-z0-9-]+\.)+[a-z0-9-]+$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const SCHEME = /^[a-z][a-z0-9+.-]*$/;
const RESERVED_SCHEMES = new Set(['http', 'https', 'file', 'data', 'blob', 'javascript', 'capacitor']);

function list(value: string | undefined): string[] {
  return (value ?? '').split(',').map(normalizeHost).filter(Boolean);
}

function hosts(name: string, value: string | undefined): string[] {
  const result = list(value);
  for (const host of result) {
    if (!HOST.test(host)) throw new Error(`${name}: "${host}" is not a hostname (no scheme, port or path).`);
  }
  return result;
}

export function parseConfig(env: Env): AppConfig {
  const read = (name: string, fallback: string): string => env[name]?.trim() || fallback;

  const panel = new URL(read('PANEL_URL', 'https://example.com/'));
  if (panel.protocol !== 'https:') throw new Error('PANEL_URL must use https.');
  if (panel.username || panel.password) throw new Error('PANEL_URL must not contain credentials.');

  const appId = read('APP_ID', 'com.example.saasshell');
  if (!APP_ID.test(appId)) throw new Error(`APP_ID "${appId}" must be a reverse-domain ID such as com.example.app.`);

  const color = (name: string, fallback: string): string => {
    const value = read(name, fallback);
    if (!COLOR.test(value)) throw new Error(`${name} must be a #RRGGBB color.`);
    return value.toLowerCase();
  };

  const statusBarContent = read('STATUS_BAR_CONTENT', 'dark');
  if (statusBarContent !== 'dark' && statusBarContent !== 'light') {
    throw new Error('STATUS_BAR_CONTENT must be "dark" or "light".');
  }

  const deepLinkScheme = read('DEEP_LINK_SCHEME', '').toLowerCase();
  if (deepLinkScheme && (!SCHEME.test(deepLinkScheme) || RESERVED_SCHEMES.has(deepLinkScheme))) {
    throw new Error(`DEEP_LINK_SCHEME "${deepLinkScheme}" is not a usable custom scheme.`);
  }

  const deepLinkHosts = hosts('DEEP_LINK_HOSTS', env.DEEP_LINK_HOSTS);

  const allowedHosts = [...new Set([normalizeHost(panel.hostname), ...hosts('ALLOWED_HOSTS', env.ALLOWED_HOSTS)])];
  for (const host of deepLinkHosts) {
    if (!isHostAllowed(host, allowedHosts)) throw new Error(`DEEP_LINK_HOSTS: "${host}" is not an allowed host.`);
  }

  return {
    appId,
    appName: read('APP_NAME', 'SaaS Shell'),
    panelUrl: panel.href,
    allowedHosts,
    backgroundColor: color('BACKGROUND_COLOR', '#ffffff'),
    accentColor: color('ACCENT_COLOR', '#2563eb'),
    statusBarContent,
    deepLinkScheme,
    deepLinkHosts,
  };
}
