/** Pure text edits applied to the native projects by configure-native.ts. */
import type { AppConfig } from '../src/lib/config.ts';

export function replaceRequired(source: string, pattern: RegExp, replacement: (groups: string[]) => string): string {
  if (!pattern.test(source)) throw new Error(`Pattern not found in native project: ${pattern.source}`);
  return source.replace(pattern, (...args: string[]) => replacement(args));
}

export function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function escapeAndroidString(value: string): string {
  return escapeXml(value.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('"', '\\"').replace(/^([@?])/, '\\$1'));
}

function between(source: string, body: string): string {
  return replaceRequired(
    source,
    /( *)<!-- deep-links:start -->[\s\S]*?<!-- deep-links:end -->/,
    ([, indent = '']) => {
      const lines = body ? `${body.replace(/^/gm, indent)}\n` : '';
      return `${indent}<!-- deep-links:start -->\n${lines}${indent}<!-- deep-links:end -->`;
    },
  );
}

function intentFilter(data: string[], autoVerify: boolean): string {
  return [
    `<intent-filter${autoVerify ? ' android:autoVerify="true"' : ''}>`,
    '    <action android:name="android.intent.action.VIEW" />',
    '    <category android:name="android.intent.category.DEFAULT" />',
    '    <category android:name="android.intent.category.BROWSABLE" />',
    ...data.map((attributes) => `    <data ${attributes} />`),
    '</intent-filter>',
  ].join('\n');
}

export function androidManifest(source: string, config: AppConfig): string {
  const filters: string[] = [];
  if (config.deepLinkScheme) filters.push(intentFilter([`android:scheme="${config.deepLinkScheme}"`], false));
  if (config.deepLinkHosts.length) {
    const hosts = config.deepLinkHosts.map((host) => `android:host="${host}"`);
    filters.push(intentFilter(['android:scheme="https"', ...hosts], true));
  }
  return between(source, filters.join('\n'));
}

export function infoPlist(source: string, config: AppConfig): string {
  let result = replaceRequired(
    source,
    /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/,
    ([, open = '', close = '']) => `${open}${escapeXml(config.appName)}${close}`,
  );
  result = replaceRequired(
    result,
    /(<key>UIUserInterfaceStyle<\/key>\s*<string>)[^<]*(<\/string>)/,
    ([, open = '', close = '']) => `${open}${config.statusBarContent === 'dark' ? 'Light' : 'Dark'}${close}`,
  );
  const urlTypes = config.deepLinkScheme
    ? [
        '<key>CFBundleURLTypes</key>',
        '<array>',
        '\t<dict>',
        '\t\t<key>CFBundleURLSchemes</key>',
        '\t\t<array>',
        `\t\t\t<string>${config.deepLinkScheme}</string>`,
        '\t\t</array>',
        '\t</dict>',
        '</array>',
      ].join('\n')
    : '';
  return between(result, urlTypes);
}

export function buildGradle(source: string, config: AppConfig): string {
  return replaceRequired(source, /applicationId "[^"]*"/, () => `applicationId "${config.appId}"`);
}

export function xcodeProject(source: string, config: AppConfig): string {
  return replaceRequired(
    source,
    /PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g,
    () => `PRODUCT_BUNDLE_IDENTIFIER = ${config.appId};`,
  );
}

export function stringsXml(config: AppConfig): string {
  const name = escapeAndroidString(config.appName);
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${name}</string>
    <string name="title_activity_main">${name}</string>
    <string name="package_name">${config.appId}</string>
    <string name="custom_url_scheme">${config.deepLinkScheme || config.appId}</string>
</resources>
`;
}

export function colorsXml(config: AppConfig): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="shell_background">${config.backgroundColor}</color>
    <color name="colorPrimary">${config.accentColor}</color>
    <color name="colorPrimaryDark">${config.accentColor}</color>
    <color name="colorAccent">${config.accentColor}</color>
</resources>
`;
}

export function colorSet(hex: string): string {
  const channel = (start: number): string => `0x${hex.slice(start, start + 2).toUpperCase()}`;
  const color = {
    'color-space': 'srgb',
    components: { red: channel(1), green: channel(3), blue: channel(5), alpha: '1.000' },
  };
  return `${JSON.stringify({ colors: [{ idiom: 'universal', color }], info: { author: 'xcode', version: 1 } }, null, 2)}\n`;
}
