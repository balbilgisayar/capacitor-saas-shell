# Deep links (optional)

Disabled by default. Incoming links are handled natively, both when the app is closed and when it is running.

| Incoming | Loaded |
| --- | --- |
| `myapp://orders/42?tab=a` | `https://<panel host>/orders/42?tab=a` |
| `https://<allowed host>/orders/42` | the same URL |
| anything else | ignored |

Any app or web page can open your custom scheme, so don't let a plain `GET` in your panel change data.

## Custom scheme

In `.env`:

```ini
DEEP_LINK_SCHEME=myapp
```

Run `npm run sync` and rebuild. Test with:

```bash
adb shell am start -a android.intent.action.VIEW -d "myapp://orders/42"
```

```bash
xcrun simctl openurl booted "myapp://orders/42"
```

## Verified https links

Set `DEEP_LINK_HOSTS=panel.example.com` (each host must also be the panel host or in `ALLOWED_HOSTS`), run `npm run sync`, then:

**Android App Links:** serve `https://panel.example.com/.well-known/assetlinks.json` with your application ID and signing certificate SHA-256. See [Android's guide](https://developer.android.com/training/app-links).

**iOS Universal Links:** in Xcode add the **Associated Domains** capability with `applinks:panel.example.com`, and serve `/.well-known/apple-app-site-association`. See [Apple's guide](https://developer.apple.com/documentation/xcode/supporting-associated-domains). This step needs a paid developer account and is not automated.
