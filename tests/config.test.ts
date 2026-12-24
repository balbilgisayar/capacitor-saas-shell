import { describe, expect, it } from 'vitest';
import { parseConfig } from '../src/lib/config.ts';

describe('parseConfig', () => {
  it('provides neutral defaults', () => {
    const config = parseConfig({});
    expect(config.panelUrl).toBe('https://example.com/');
    expect(config.allowedHosts).toEqual(['example.com']);
    expect(config.deepLinkScheme).toBe('');
  });

  it('puts the panel host first and removes duplicates', () => {
    const config = parseConfig({
      PANEL_URL: 'https://Panel.Example.com/app',
      ALLOWED_HOSTS: ' login.example.com, panel.example.com ,*.cdn.example.com,',
    });
    expect(config.allowedHosts).toEqual(['panel.example.com', 'login.example.com', '*.cdn.example.com']);
  });

  it.each([
    [{ PANEL_URL: 'http://example.com' }, /https/],
    [{ PANEL_URL: 'https://user:pw@example.com' }, /credentials/],
    [{ APP_ID: 'nodots' }, /APP_ID/],
    [{ ALLOWED_HOSTS: 'https://example.com' }, /hostname/],
    [{ ALLOWED_HOSTS: '*' }, /hostname/],
    [{ DEEP_LINK_SCHEME: 'https' }, /scheme/],
    [{ DEEP_LINK_SCHEME: 'my app' }, /scheme/],
    [{ DEEP_LINK_HOSTS: 'evil.test' }, /not an allowed host/],
    [{ BACKGROUND_COLOR: 'red' }, /BACKGROUND_COLOR/],
    [{ STATUS_BAR_CONTENT: 'blue' }, /STATUS_BAR_CONTENT/],
  ])('rejects %o', (env, message) => {
    expect(() => parseConfig(env)).toThrow(message);
  });
});
