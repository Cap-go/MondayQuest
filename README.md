# Monday Quest

30 weekly challenges, each starting on a Monday morning. White-paper minimalism, black ink, the clipped page corner, and real ink checks. Website: https://mondayquest.com

- **52 challenges in 11 levels**, one a week for a year. A level unlocks once the previous one is finished.
- **Bonus level**: create your own challenges.
- **Hardcore mode**: start all 5 challenges of a level in the same week.

Stack: Vue 3 + Vite + Tailwind 4 + Pinia, Capacitor 9, Bun.

## Each challenge has its own tracker

| # | Challenge | Interaction | Native |
|---|---|---|---|
| 1 | Le flâneur | 30 min walk ring, footprints, live steps | pedometer, Live Activity, notification |
| 2 | Soleil levant | sun on the horizon, "I'm up" stamp | **real system alarm** (AlarmKit / Clock), brightness boost, date picker |
| 3 | Vitamines N | plate with 4 slices, suggestion chips | — |
| 4 | Défoncé à la vie | live "free for" clock, hold the water glass on a craving | haptics |
| 5 | Aseptisation | rub the dust off the screen, one room at a time | canvas scratch |
| 6 | Fourchettes en l'air | lunch/dinner boxes, chew pacer metronome | haptics |
| 7 | Abstinence aréligieuse | hold-to-commit ring | heartbeat haptics |
| 8 | Back to school | opens ted.com, picks up the talk title | in-app browser |
| 9 | Souplesse féline | 8-step guided stretch, top to bottom | speech synthesis, keep awake, Live Activity |
| 10 | A minima | flick the object into the bin | shake to throw |
| 11 | Zen chef | breathing circle, full-screen zen mode | Health (mindful minutes), keep awake, home indicator |
| 12 | Douche de James Bond | stopwatch with frost and shivers | volume buttons stop it (wet hands) |
| 13 | Yes man | "OUI" rubber stamp | — |
| 14 | Réflexion | polaroid, rear camera only ("no selfies!") | camera preview, photo library |
| 15 | Gratitude | 3 lines, heart fills | speech recognition, reply from the notification |
| 16–30 | water bottle that follows the tilt, page flip reader, sketchbook, offline hour that pauses when you reconnect, wrist band, barometer stairs, nose-tap push-ups, compass explorer, sugar cube, curfew with light sensor, morning pages word count, fear flame before/after, envelope, 16:8 fasting clock | accelerometer, network, barometer, compass, light sensor, notifications |

Everywhere: hand-drawn check animation with a pen-scratch sound and haptics, long-press to erase, page-turn between "Read" and "Track", DONE rubber stamp with confetti, shareable card, in-app review after the first DONE.

## Capgo plugins used

`capacitor-native-navigation` (native tab bar, Liquid Glass on iOS 26), `capacitor-transitions` (page transitions + swipe back), `capacitor-sheets`, `capacitor-pretty-toast`, `capacitor-alarm`, `capacitor-rich-notifications` (actions + inline reply), `capacitor-widget-kit` (home/lock-screen widget with an interactive check + Live Activity / Dynamic Island), `capacitor-native-audio`, `capacitor-pedometer`, `capacitor-health`, `camera-preview`, `capacitor-photo-library`, `capacitor-speech-recognition`, `capacitor-speech-synthesis`, `capacitor-keep-awake`, `capacitor-shake`, `capacitor-volume-buttons`, `capacitor-accelerometer`, `capacitor-barometer`, `capacitor-compass`, `capacitor-light-sensor`, `capacitor-brightness`, `capacitor-home-indicator`, `capacitor-navigation-bar`, `capacitor-inappbrowser`, `capacitor-date-picker`, `capacitor-file-sharer`, `capacitor-in-app-review`.

All sounds are synthesised by `scripts/gen-sounds.ts` (`bun run sounds`), no third-party samples.

## Languages

All copy is written once, in English: the challenge data (`src/data`), the UI messages (`src/i18n.ts`) and inline strings `L('…')`. The app follows the phone language (or the one picked in Settings) and translates on the fly:

- `translate/` is the **mondayquest-translate** Cloudflare Worker on `translate.mondayquest.com`. It takes `POST /v1/translate { lang, texts[], context? }`, translates in batches of 12 with Workers AI (Llama 4 Scout, strict JSON schema), protects brand names and `{placeholders}`, answers `null` for an entry whose output looks wrong or whose model call failed (never English, so clients do not cache it), and caches every successful string forever in KV (`VERSION` in the key; bump it to retranslate everything). Per-IP rate limit.
- The app (`src/i18n/translate.ts`) shows English instantly, asks for what is on screen first, prefetches every known string (`src/i18n/static-strings.json`, regenerated before each build), and keeps the translations on the device for offline use. The worker marks responses with `responseVersion: 2` so identical translations are distinguishable from older workers echoing failed inputs. Entries the worker answers `null` for stay out of the device cache, are not re-requested for the rest of the session, and are retried on the next launch.
- French uses the original hand-written copy, seeded into the cache. `bun translate/warm.ts [lang…]` pre-translates common languages.
- Deploy: `cd translate && bunx wrangler deploy`.

## Develop

```bash
bun install
bun run dev          # browser (native features degrade gracefully)
bun run test
bun run lint
bun run ios          # build + sync + open Xcode
bun run android
```

After `cap add` (or when changing permissions), run `bun run native:setup`. It applies the Info.plist keys, the URL scheme `mondayquest://`, the entitlements (HealthKit + App Group `group.ee.forgr.mondayquest.widgetkit`), adds the `MondayQuestWidget` extension target, and patches the Android manifest. The widget SwiftUI source lives in `native/ios/MondayQuestWidget/`; Xcode (and the Capgo cloud build) compiles the copy that `native:setup` writes to `ios/App/MondayQuestWidget/`, so commit both. CI fails when a committed `ios/` copy differs from its `native/` source, or when a widget file is missing from `scripts/ios-widget-target.rb` or from the Xcode project. `native:setup` registers widget files only when it creates the target, so after adding or removing a widget file in an existing project, also list it in `scripts/ios-widget-target.rb`, add or remove it in the `MondayQuestWidget` group in Xcode (target membership `MondayQuestWidget` for Swift files), and commit `ios/App/App.xcodeproj/project.pbxproj`.

## Native releases

The app ships its web content in the store binary. Pushes run checks without publishing bundles. To release, use a manual native build with a new version, verify the listing and review notes in App Store Connect and submit the signed build. Keep bundle publication disabled.

The former release process below is retained for reference only. Its automatic routing, bundle publishing and baseline tagging are disabled.

<details>
<summary>Previous release process</summary>

## Release (GitHub Actions → Capgo)

`.github/workflows/capgo.yml` runs on every push to `main` and on `v*` tags:

1. Lint, test, build.
2. Native source/config or Capacitor runtime changes since the `capgo-native-production` tag, or `capgo bundle releaseType`, pick the release: JS-only change → **live update** (`bundle upload --delta` to the channel, with the released native version as its `min_update_version` floor); native change → **Capgo Cloud Build** for iOS and Android, submitted to both stores, then the native baseline bundle and the tag move (see the header of the workflow).
3. Run it manually from the Actions tab to force OTA or native, choose the channel and build mode, and (debug builds only) a single platform.

Reserve live updates for bug fixes and small improvements. For new features, including web-only features, bump `package.json` above the last native version and check the App Review notes before merging. Include `[skip ci]` in the merge commit title, then immediately run **Capgo Release** from `main` with `release_target=native`, `native_platform=both` and `build_mode=release`. If the release fails because of merged code, merge only the fix with a higher version and `[skip ci]`, then repeat the native release. Hold all other merges and OTA runs until the release succeeds.

Live updates are **delta only**: the `production` channel serves delta packages (`channel set --update-package delta`), so phones download just the files that changed. Manual release: dispatch **Capgo Release** from the Actions tab with `release_target=auto` (it bumps nothing: set `version` in `package.json` first); force `release_target=ota` only after checking that nothing native changed since the release tag (native paths and the Capacitor runtime resolved in `bun.lock`), because a forced target skips that detection. Manual uploads to the CI-managed channel (`bundle upload` to `production` from a laptop or any other script) are not supported: they bypass the workflow's release tag, live update floor, source-order and native metadata guards. Use the manual dispatch above instead, and set `allow_rollback=true` only after checking that the run's commit should replace the channel's current web content (an intentional rollback).

One-time setup:

```bash
bunx @capgo/cli@latest app add ee.forgr.mondayquest
bunx @capgo/cli@latest build init   # iOS signing onboarding (app + widget bundle IDs)
```

Repository secrets:

| Secret | For |
|---|---|
| `CAPGO_TOKEN` | everything |
| `BUILD_CERTIFICATE_BASE64`, `P12_PASSWORD` | iOS signing |
| `CAPGO_IOS_PROVISIONING_MAP` | profiles for `ee.forgr.mondayquest` **and** `ee.forgr.mondayquest.widget` |
| `APP_STORE_CONNECT_TEAM_ID` | iOS signing team |
| `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_CONTENT` | App Store Connect upload and App Store review submission; **required for release iOS builds** |
| `ANDROID_KEYSTORE_FILE`, `KEYSTORE_KEY_ALIAS`, `KEYSTORE_KEY_PASSWORD`, `KEYSTORE_STORE_PASSWORD` | Android signing |
| `PLAY_CONFIG_JSON` | Google Play upload (production track); **required for release Android builds** |

A release native build (the default `build_mode=release`) always builds **both** platforms and is followed by the native baseline, which raises the live update floor and moves the release tag, so it must reach both stores. The native baseline is uploaded and linked to the channel first, carrying the new version as its own `min_update_version`; the release tag moves after it. Live updates take their floor from the release tag's native version, so the live update floor advances only when the tag move succeeds; store submission alone moves neither. The workflow does not wait for App Store approval, so once the release finishes older iOS binaries get no new live updates until users install the approved version (a gap accepted for the review window). If both stores accepted the binaries but `upload-native-baseline` failed: when it failed before the baseline was linked, the channel keeps its previous bundle and floor, and later live updates use the old floor (subject to the usual checks, such as native package metadata on that bundle); when the baseline was linked but the tag move failed, the channel already holds the new baseline (with its new `min_update_version`) while the release tag, and so the live update floor, still records the old release, and live updates are refused ("a native release did not finish moving the tag") until the two agree. To recover, re-run the failed `upload-native-baseline` job only if the failure was transient, no newer run has published to the channel since, and the release commit is still on the default branch (the job re-runs every release guard and stops if one no longer passes). Before re-running it, check whether the failure happened after the tag push reached origin. First ask origin whether the tag exists: `git ls-remote --exit-code origin refs/tags/capgo-native-<channel>` (exit code 2 means origin has no such tag, so the tag push never happened, for example in a failed bootstrap release; any other non-zero exit code is a read error, so retry it instead of concluding anything). Only if the tag exists, fetch it over any local copy (`git fetch --force origin refs/tags/capgo-native-<channel>:refs/tags/capgo-native-<channel>`) and, once that fetch succeeds, read its commit (`git rev-parse 'capgo-native-<channel>^{commit}'`) and its note (`git for-each-ref --format='%(contents)' refs/tags/capgo-native-<channel>`). If the tag already points at the release commit with `native-version=<this version>` and the channel's linked bundle is this run's `+native.` baseline, the release is complete and must not be re-run (a re-run of a bootstrap release would refuse the existing tag). If the release is not complete and the three retry conditions above hold, re-run the job. If they do not hold, a re-run cannot finish that release: if a newer run published to the channel, release in a new native run from a commit that contains that bundle's source; if the release commit is no longer on the default branch (it was rewritten), release in a new native run from the current default branch. That run still has to descend from the release tag (`capgo-native-<channel>`): if the rewrite removed only the failed release commit, the tag's commit is still on the default branch and the new run works. If the rewrite also removed the tag's commit, correct the tag first, by hand, while no release run is running or queued (check the Actions tab), so no run reads or moves it at the same time: pick a commit of the rewritten default branch whose native sources and resolved Capacitor runtime (the `@capacitor/core`, `@capacitor/ios` and `@capacitor/android` versions in `bun.lock`) both match the binaries in the stores; read the current tag object with `git ls-remote origin refs/tags/capgo-native-<channel>` (call it `<old>`); create the annotated tag with `git tag -f -a capgo-native-<channel> -m 'native-version=<version in the stores>' <commit>`; and push it with an explicit lease, `git push --force-with-lease=refs/tags/capgo-native-<channel>:<old> origin refs/tags/capgo-native-<channel>` (a bare `--force-with-lease` is rejected for tags, which have no remote-tracking ref). If no commit on the rewritten branch matches both, delete the tag the same way (`git push --force-with-lease=refs/tags/capgo-native-<channel>:<old> origin :refs/tags/capgo-native-<channel>`) and run the bootstrap native release from the default branch instead (`release_target=native`, `build_mode=release`, `native_platform=both`) with a `package.json` version above the one in the stores. Once the tag is corrected, start the new native run. In both cases use a `package.json` version above the one that reached the stores, and dispatch with `allow_rollback=true` only after checking, when the commit of the channel's linked baseline is not an ancestor of the new release commit. A release-mode run with `native_platform=android` or `ios` fails at detection: a single-platform build is a test build only (`build_mode=debug`, manual dispatch). In release mode the workflow fails before building if `PLAY_CONFIG_JSON` or the App Store Connect API key is missing. Only `build_mode=debug` (manual dispatch) works without them: debug builds are never uploaded to App Store Connect/TestFlight or Google Play (the workflow passes no App Store Connect key and `--no-playstore-upload`), never publish a baseline or move the release tag, and are only available as a download link (kept 7 days). They also work before the release tag exists: run **Capgo Release** manually with `release_target=native` and `build_mode=debug` to get a build you can open in the Capgo simulator (Capgo console → the app → Builds) without bootstrapping the store release.

**Native version reservation.** Before either platform of a release build starts, the `reserve-native-version` job pushes the tag `capgo-native-version-<version>` (for example `capgo-native-version-1.1.24`) onto the release commit. The workflow never moves or deletes it, so it survives a release that fails after one store already accepted its binary. A retry or a new run from the same commit reuses it; a run from any other commit with that `package.json` version fails before building and asks for a version bump, so each native version reaches the stores from a single commit. Delete a reservation tag by hand only if you are sure no store received that version and no run for it is queued or running.

The former `[android only]` commit-message switch is removed: pushes always run in release mode, where a native release must build both platforms, so a push carrying it could only fail. For an Android-only test build, run **Capgo Release** manually with `native_platform=android` and `build_mode=debug`.

**Bootstrap (once, before the first release).** Every push to `main` or a `v*` tag, and every manual run, starts by reading the release marker tag `capgo-native-production` (`capgo-native-<channel>` for other channels). Until it exists, every automatic run fails, so no live update can reach the installed binaries before a native baseline is recorded. There are two ways to create it:

**(a) You know the exact commit the store binaries were built from.** Tag that commit with their native version, then re-run the workflow. For this app that is `08fcaff`: its `package.json` is `1.1.23`, run 46571588170 of the previous workflow built both platforms from it as 1.1.23 (Google Play production track versionCode 17; iOS uploaded to TestFlight, with no App Store release yet), it is the last successful native build, and later commits only change `site/`:

```sh
git tag -a capgo-native-production -m 'native-version=1.1.23' 08fcafff6460550c236e13ce2513ba8ff473ee26
git push origin refs/tags/capgo-native-production
```

The next native release then needs a `package.json` version above `1.1.23`. Tag only the exact commit, never an older one.

**(b) The shipped commit is not known exactly.** Do not guess and do not tag an older commit: native changes made before the tag would go undetected, and a later web bundle could reach binaries whose native code does not match it. Instead, set `version` in `package.json` above the version in both stores and merge that commit into `main` (its push fails at detection, which is expected), then run **Capgo Release** manually **from `main`** (the "Use workflow from" branch in the Actions tab) with `release_target=native`, `build_mode=release` and `native_platform=both`. The workflow refuses a bootstrap dispatched from any other ref: the tag is created on the dispatched commit, and a feature-branch commit is not an ancestor of `main` after a squash merge, so every later native release would fail its ancestry check. That run builds and submits both platforms, uploads the native baseline, and creates the tag on its own commit with `native-version=<package.json version>`. If the tag appears while that run is in progress, it stops instead of overwriting it.

**Channel prerequisite.** The `production` channel (or the channel you release to) must exist before any release run: every publishing job reads its current bundle and fails if the channel is missing or cannot be read. Check it with `bunx @capgo/cli@latest channel currentBundle production ee.forgr.mondayquest`; if Capgo reports that the channel does not exist, create it once with `bunx @capgo/cli@latest channel add production ee.forgr.mondayquest --default`. A channel that exists but has no bundle linked yet needs no hand upload, but only a native release can seed it: the native build and baseline jobs accept that one answer ("does not have a bundle linked") as an empty channel, and the baseline becomes its first bundle with the native version as its `min_update_version` floor. Path (b) above does this. Until the channel has a bundle linked, a web-only push (no native source or Capacitor runtime change since the tag) is routed to a native release, not to a live update: `bundle releaseType` compares the app's native plugins with the empty channel, counts each one as a new plugin and prints `Recommendation: native`. That run fails at the version check unless `package.json` has a version above the tag's; with a higher version it builds and submits both platforms and its baseline seeds the channel. A forced `release_target=ota` run fails before uploading (a live update cannot be checked for native compatibility against an empty channel). So after path (a) on an empty channel, run a native release (`release_target=native`, `build_mode=release`, `native_platform=both`, with a `package.json` version above the tag's) first. Any other read failure still stops the run.

**Native package metadata.** A live update is only published when the channel's linked bundle records its native packages (read from the Capgo API before the upload). A legacy bundle uploaded without that metadata would make `--fail-on-incompatible` skip its comparison, so the live update is refused until a native release (`release_target=native`, `build_mode=release`, `native_platform=both`) links a baseline that records them. Today the MondayQuest `production` bundle (1.1.18) records none, so live updates stay blocked until the first native release links a baseline, even after the tag is created by hand (path (a)).

**Source order and debug runs.** Live update bundles are named `<version>+build.<run>.<attempt>.<sha7>` and native baselines `<version>+native.<run>.<attempt>.<sha7>`. Before any upload or store build, the workflow requires the commit recorded in the channel's current bundle name to be contained in the run's commit, so an older ref can never replace newer web content. A manual dispatch with `allow_rollback=true` skips only that check, for an intentional rollback. A live update refuses a channel bundle whose name records no commit (older `+build.N.A` / `-build.N` names, bundles uploaded by hand, or anything else unparseable): run a native release first (its baseline records its commit), or verify that the run's commit contains the channel's web content and dispatch with `allow_rollback=true`. A native release (including the bootstrap) still proceeds over such a bundle with a warning, since it is gated by the native version and the release tag's ancestry and its baseline replaces the bundle with one that records a commit. After that first native release the channel always holds a `+native.*.<sha7>` or `+build.*.<sha7>` bundle. An empty channel is handled separately (only a native release can seed it). `build_mode=debug` never publishes a live update: with `release_target=auto` it runs a native test build, and `release_target=ota` is refused. Each release-mode build job also re-checks that the `capgo-native-version-<version>` reservation still points at the run's commit before it requests a store build. Release-mode build jobs, the baseline job and the tag move also re-check that the run's commit is still on the live default branch, and a release-mode native build must be above every `capgo-native-version-*` reservation that belongs to another commit (a higher version may already be in a store), checked at detection and again before each build. Right before each live update or baseline upload, the job re-reads the channel's current bundle and stops if it changed since its source-order and metadata checks. Debug native builds do not need to descend from the release tag, so they can be built from other branches, but when the channel has a release tag their `package.json` version must be at least the tag's native version (equal is allowed for a debug build; a release build needs a higher one). Release runs of every channel share one queue (`capgo-release`), so a lower native version on one channel can never be submitted while a higher one reserved on another channel is in flight. Each guard reads the current default branch from origin (`git ls-remote --symref origin HEAD`) rather than from the triggering event, and fails closed if it cannot.

Use path (b) instead of (a) if the binaries live in either store turn out not to come from `08fcaff`.

In the Apple Developer portal, enable **App Groups**, **HealthKit** and **Live Activities** for the app ID, and **App Groups** for the widget ID. AlarmKit needs iOS 26; older iOS falls back to a notification.

</details>
