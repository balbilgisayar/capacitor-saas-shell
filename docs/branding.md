# Branding

Replace these files in `assets/`, keeping the names and sizes:

| File | Size | Notes |
| --- | --- | --- |
| `icon-only.png` | 1024×1024 | iOS and legacy Android icon; no transparency |
| `icon-foreground.png` | 1024×1024 | Android adaptive icon; transparent, artwork within the middle two thirds |
| `icon-background.png` | 1024×1024 | Android adaptive icon background |
| `splash.png` | 2732×2732 | Logo centred; edges get cropped |
| `splash-dark.png` | 2732×2732 | Dark-mode splash |

Then generate all native sizes (this downloads [`@capacitor/assets`](https://github.com/ionic-team/capacitor-assets)):

```bash
npm run assets
```

Change the background colors in the `assets` script in `package.json` to match your artwork, and set `BACKGROUND_COLOR`, `ACCENT_COLOR` and `STATUS_BAR_CONTENT` in `.env`, then run `npm run sync`.

Check the result in `git diff` and on a device: Android 12+ builds its splash screen from the app icon.
