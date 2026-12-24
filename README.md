# capacitor-saas-shell

A Capacitor 9 starter that turns an existing web dashboard or admin panel into an Android and iOS app. Your panel keeps running on your server; the app is a native shell around it, so you don't rebuild the frontend.

## What you get

- One place for settings: `.env` (read by `app.config.ts`)
- Offline screen with automatic reconnection and a retry button
- Allowed hosts stay in the app; everything else opens in the system browser
- Android back button and iOS swipe-back navigation
- Safe-area and status-bar styling
- Optional [deep links](docs/deep-links.md) and [push notifications](docs/push-notifications.md)
- [Branding guide](docs/branding.md) for icons and splash screens

## Requirements

| Target | Tools |
| --- | --- |
| All | Node.js 24+ |
| Android | JDK 21, a current Android Studio with Android SDK 37 (devices: Android 8.0 / API 26+) |
| iOS | macOS with Xcode 27+ (devices: iOS 16+) |

## Quick start

```bash
git clone https://github.com/balbilgisayar/capacitor-saas-shell.git
cd capacitor-saas-shell
npm ci
cp .env.example .env
```

Edit `.env`, then:

```bash
npm run sync
```

`sync` builds the shell UI, writes your app ID, name, colors and deep-link settings into `android/` and `ios/`, and runs `cap sync`. Run it after every change to `.env`.

## Configuration

| Variable | Purpose |
| --- | --- |
| `PANEL_URL` | Your panel (`https` only) |
| `APP_ID` | Android application ID and iOS bundle identifier (letters, digits, dots) |
| `APP_NAME` | Name under the icon |
| `ALLOWED_HOSTS` | Extra hosts allowed inside the app, comma separated; `*.example.com` matches subdomains |
| `BACKGROUND_COLOR`, `ACCENT_COLOR` | Shell colors |
| `STATUS_BAR_CONTENT` | `dark` or `light` status-bar text |
| `DEEP_LINK_SCHEME`, `DEEP_LINK_HOSTS` | Optional, see [deep links](docs/deep-links.md) |

Real environment variables override `.env`, which is convenient in CI.

## Build

### Android

```bash
npm run android
```

This opens Android Studio; press **Run**. From the command line:

```bash
npm run sync
```

```bash
cd android && ./gradlew assembleDebug
```

The APK is in `android/app/build/outputs/apk/debug/`. For Google Play, use **Build → Generate Signed App Bundle** in Android Studio. Keep your keystore outside the repository and raise `versionCode` in `android/app/build.gradle` for each upload.

### iOS

```bash
npm run ios
```

In Xcode, select the **App** target, choose your team under **Signing & Capabilities**, then press **Run**. For the App Store, use **Product → Archive**.

## How it works

1. The app starts on a small local page (`src/shell/`) that checks connectivity and then loads `PANEL_URL`.
2. A native `ShellNavigation` plugin applies the link rules, back navigation and deep links while your remote panel is on screen.
3. If a page fails to load, Capacitor shows `offline.html`. It reloads the panel when the device comes back online.

| URL | Result |
| --- | --- |
| `https` on the panel host or an `ALLOWED_HOSTS` entry | Opens in the app |
| Other `https`, any `http`, `mailto:`, `tel:`, app schemes | Opens with the system |
| `javascript:`, `file:`, `content:`, `intent:` navigations | Blocked |

The rules live in `src/lib/urlPolicy.ts`, with ports in `UrlPolicy.java` and `UrlPolicy.swift`. If you change one, change all three and add cases to `tests/fixtures/`.

### Integrating your panel (optional)

The Android back button goes back in history. To close a modal or drawer first:

```js
window.addEventListener('shell:back', (event) => {
  if (closeOpenModal()) event.preventDefault(); // closeOpenModal is your function
});
```

## Customization

- **Offline screen:** text in `src/shell/shell.ts`, layout in `src/shell/styles.css` and the two HTML files.
- **Icons and splash:** [docs/branding.md](docs/branding.md).
- **Java package name:** `APP_ID` sets the published ID. The internal package stays `com.example.saasshell`; rename it in Android Studio if you like, and update the path in `tests/native/UrlPolicyCheck.java`.
- **Permissions:** if your panel uses the camera, microphone or location, add the Android permissions and iOS usage descriptions.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Preview the shell UI in a browser |
| `npm run build` | Typecheck and build |
| `npm run lint` / `npm run typecheck` / `npm test` | Code checks |
| `npm run test:native` | Check the Java URL rules (needs a JDK) |
| `npm run check` | All of the above |

CI (`.github/workflows/ci.yml`) also builds the Android and iOS apps.

## Security notes

- Only the panel host is given the Capacitor native bridge. Hosts in `ALLOWED_HOSTS` can be displayed but cannot call plugins. An XSS bug on your panel can call any installed plugin, so add plugins sparingly.
- Don't commit `.env`, keystores, provisioning profiles, `google-services.json` or `GoogleService-Info.plist`; `.gitignore` excludes them.
- Android cloud backup is off so session cookies are not copied off the device.

## Limitations

- Redirects to a host that isn't allowed (a single sign-on provider, say) open in the system browser. Add the host to `ALLOWED_HOSTS`.
- Some identity providers, including Google, refuse sign-in inside embedded WebViews.
- Android does not report form `POST` navigations to the link rules.
- File downloads are not handled by the Android WebView; add a download plugin if your panel needs them.
- Losing the connection while a page is already open leaves that page on screen; the offline screen appears when a load fails.
- Apple may reject apps that are only a website wrapper ([guideline 4.2](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality)). Plan for native value such as push notifications.

## License

[MIT](LICENSE). The app icons and splash screens are placeholders; replace them with your own.
