# App Review notes

Source of truth for the **Notes** field in App Store Connect > App Review Information. The release workflow (`.github/workflows/capgo.yml`) submits iOS builds with `--submit-to-store-review` but does not set review notes, so paste the block below into App Store Connect > App Review Information > Notes on every submission, after any test steps already there. Keep it in sync with the "Live updates" section of Settings (`src/views/SettingsView.vue`).

```text
Live updates disclosure (Capgo):
Monday Quest is built with Capacitor and uses Capgo (capgo.app), a live update service, so we can ship bug fixes quickly between App Store releases. Live updates only replace the app's web layer (HTML, CSS and JavaScript run by WKWebView). They never download or run native code, never change the app's primary purpose, and never add permissions or native capabilities that were not reviewed. Any change to native code, permissions or the app's purpose ships as a new build through App Review. The app tells users in Settings > Live updates (the Settings tab, above About) that it uses Capgo live updates for bug fixes and small improvements, that live updates only change the app's web content, and that anything needing new native code or new permissions comes through a store update. On a fresh install, tap Next through the short intro, choose "Browse the challenges", then open the Settings tab; no account or permission is needed. This follows section 3.3.1(B) of the Apple Developer Program License Agreement and App Review Guidelines 2.5.2 and 2.5.19.
```
