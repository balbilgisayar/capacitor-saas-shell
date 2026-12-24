/** Writes app.config.ts values that Capacitor does not sync into android/ and ios/. Safe to re-run. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { appConfig } from '../app.config.ts';
import * as edits from './nativeEdits.ts';

const root = resolve(import.meta.dirname, '..');
const res = 'android/app/src/main/res/values';

function write(path: string, content: string): void {
  const file = resolve(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function update(path: string, edit: (source: string, config: typeof appConfig) => string): void {
  write(path, edit(readFileSync(resolve(root, path), 'utf8'), appConfig));
}

update('android/app/build.gradle', edits.buildGradle);
update('android/app/src/main/AndroidManifest.xml', edits.androidManifest);
write(`${res}/strings.xml`, edits.stringsXml(appConfig));
write(`${res}/colors.xml`, edits.colorsXml(appConfig));
update('ios/App/App.xcodeproj/project.pbxproj', edits.xcodeProject);
update('ios/App/App/Info.plist', edits.infoPlist);
write('ios/App/App/Assets.xcassets/ShellBackground.colorset/Contents.json', edits.colorSet(appConfig.backgroundColor));

console.log(`Configured ${appConfig.appName} (${appConfig.appId}) for ${appConfig.panelUrl}`);
