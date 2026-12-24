# Push notifications (optional)

Not installed by default. Registration runs in **your web panel**, where the user is signed in, so the token can be stored against their account.

## 1. Add the plugin to the app

```bash
npm install @capacitor/push-notifications@^9
```

```bash
npm run sync
```

**Android:** create a Firebase project with your `APP_ID` and put `google-services.json` in `android/app/` (git ignores it).

**iOS:** in Xcode add the **Push Notifications** capability, configure an APNs key with your push provider, and add to `ios/App/App/AppDelegate.swift`:

```swift
func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
}

func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
    NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
}
```

On iOS the token is an APNs token; sending through Firebase needs the Firebase iOS SDK as well.

## 2. Register from your panel

Copy `src/modules/pushNotifications.ts` and `src/lib/urlPolicy.ts` into your panel (fix the import path), and install `@capacitor/core` and `@capacitor/push-notifications` there.

```ts
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { setupPushNotifications } from './pushNotifications';

if (Capacitor.isNativePlatform()) {
  await setupPushNotifications(PushNotifications, {
    allowedHosts: ['panel.example.com'],
    onToken: (token) => void fetch('/api/devices', { method: 'POST', body: JSON.stringify({ token }) }),
    open: (url) => window.location.assign(url),
  });
}
```

`/api/devices` stands for your own endpoint. To open a page when a notification is tapped, send `url` in its data payload.
