# Swing Rage — iOS app (Capacitor)

- Bundle ID `no.samm.letgo`, display name **Swing Rage**. iPhone only, portrait, full screen, status bar hidden.
- The game (`../src`) is copied into `www/` and bundled in the app, so it runs fully offline. No remote URL is loaded.
- Native: haptics (grab, release, snap, fall, new best), native share sheet for the score card, local best score.
- No ads and no tracking: the app does not include AdMob or any other ad/analytics SDK, does not use App Tracking Transparency, and does not set `NSUserTrackingUsageDescription`.

## Build
`npm ci && npm run sync` (copy web → cap sync → patch Info.plist/icon/splash).
Cloud build + upload: GitHub Actions workflow **Let Go iOS** in `salambek92-bit/favora` (reuses that repo's App Store Connect API key secrets).
It registers the bundle ID, signs, builds the IPA, and if the App Store Connect app record exists, uploads it and fills metadata + screenshots
from `store/`. It never submits for review.

## Store files
`store/metadata.json` (name, subtitle, description, keywords, promo, age rating, URLs), `store/screenshots/` (6.7" 1290×2796, 6.5" 1242×2688), `assets/icon-1024.png`.
