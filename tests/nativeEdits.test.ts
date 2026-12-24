import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as edits from '../scripts/nativeEdits.ts';
import { parseConfig } from '../src/lib/config.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const plain = parseConfig({});
const linked = parseConfig({
  APP_ID: 'com.acme.panel',
  APP_NAME: `Tom's "A&B"`,
  DEEP_LINK_SCHEME: 'acme',
  DEEP_LINK_HOSTS: 'example.com',
});

describe.each([
  ['android/app/src/main/AndroidManifest.xml', edits.androidManifest],
  ['ios/App/App/Info.plist', edits.infoPlist],
  ['android/app/build.gradle', edits.buildGradle],
  ['ios/App/App.xcodeproj/project.pbxproj', edits.xcodeProject],
])('%s', (path, edit) => {
  const source = read(path);

  it('can be switched to a custom configuration and back', () => {
    const changed = edit(source, linked);
    expect(changed).not.toBe(edit(source, plain));
    expect(edit(changed, plain)).toBe(edit(source, plain));
    expect(edit(changed, linked)).toBe(changed);
  });
});

describe('native values', () => {
  it('adds deep link declarations only when configured', () => {
    const manifest = read('android/app/src/main/AndroidManifest.xml');
    expect(edits.androidManifest(manifest, plain)).not.toContain('android.intent.action.VIEW');
    const result = edits.androidManifest(manifest, linked);
    expect(result).toContain('android:scheme="acme"');
    expect(result).toContain('android:autoVerify="true"');
  });

  it('escapes the app name', () => {
    expect(edits.stringsXml(linked)).toContain(`Tom\\'s \\&quot;A&amp;B\\&quot;`);
    expect(edits.infoPlist(read('ios/App/App/Info.plist'), linked)).toContain(`Tom's &quot;A&amp;B&quot;`);
  });

  it('fails loudly when a native file no longer matches', () => {
    expect(() => edits.buildGradle('android {}', plain)).toThrow(/Pattern not found/);
  });
});
