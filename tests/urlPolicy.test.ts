import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classifyUrl, isHostAllowed, resolveDeepLink } from '../src/lib/urlPolicy.ts';

const hosts = ['app.example.com', 'login.sso.test', '*.tenant.test'];
const rules = { panelUrl: 'https://app.example.com/dashboard', allowedHosts: hosts, scheme: 'myapp' };

function fixtures(name: string): [string, string][] {
  return readFileSync(new URL(`./fixtures/${name}.tsv`, import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .map((line) => line.split('\t') as [string, string]);
}

describe('classifyUrl', () => {
  it.each(fixtures('navigation'))('%s -> %s', (url, expected) => {
    expect(classifyUrl(url, hosts)).toBe(expected);
  });

  it('blocks unparseable input', () => {
    expect(classifyUrl('not a url', hosts)).toBe('block');
  });
});

describe('isHostAllowed', () => {
  it('rejects empty hosts and empty lists', () => {
    expect(isHostAllowed('', hosts)).toBe(false);
    expect(isHostAllowed('app.example.com', [])).toBe(false);
  });
});

describe('resolveDeepLink', () => {
  it.each(fixtures('deeplinks'))('%s -> %s', (link, expected) => {
    expect(resolveDeepLink(link, rules)).toBe(expected === '-' ? null : expected);
  });

  it('ignores custom schemes when disabled', () => {
    expect(resolveDeepLink('myapp://orders', { ...rules, scheme: '' })).toBeNull();
  });
});
