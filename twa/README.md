# Chat AI for Android (Trusted Web Activity)

This folder packages the Chat AI PWA at <https://chat-ai.academiccloud.de/> as an
Android app with [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap).
The result is a normal APK/AAB for the Play Store; it renders the deployed web
app in a Chrome-backed Trusted Web Activity (no address bar once the domain is
verified, shared cookies and login).

| | |
| --- | --- |
| App name / launcher label | Chat AI |
| Package id | `de.gwdg.chatai` (permanent after the first Play upload) |
| Host / scope | `https://chat-ai.academiccloud.de/` |
| Start URL | `/` (the normal chat shell) |
| Display | `standalone`, orientation `any` |
| Theme / splash | `#B4388D` status bar, white splash |
| Signing | `android/android.keystore`, alias `android` (generated on first build) |

## Layout

```
twa/
  build.sh                     validate → preflight → bubblewrap update → build
  assetlinks.json.template     Digital Asset Links, fill in after signing
  scripts/validate.mjs         checks the manifest fields before every build
  scripts/preflight.mjs        checks the static PWA files are login-free
  android/
    twa-manifest.json          the checked-in Bubblewrap configuration
    …                          generated Gradle project, keystore, outputs (gitignored)
```

## Prerequisites

- Node.js 18 or newer.
- Java 17 and the Android SDK/build tools. `bubblewrap doctor` installs what is
  missing and is the quickest way to get a working toolchain.
- Bubblewrap CLI: `npm i -g @bubblewrap/cli` (the build script falls back to
  `npx @bubblewrap/cli` when it is not on `PATH`; override with
  `BUBBLEWRAP_BIN="npx @bubblewrap/cli@1.24.0"` to pin a version).
- **The static PWA files must be reachable without login** — see the next
  section. Without that, Bubblewrap cannot generate the project.

## Build

```bash
cd twa
./build.sh apk      # unsigned APK for a quick on-device check
./build.sh bundle   # signed .aab for the Play Store (default)
```

Outputs land in `twa/android/`:

- `app-release-unsigned-aligned.apk` (`apk`; install with
  `adb install -r android/app-release-unsigned-aligned.apk`)
- `app-release-signed.apk` and `app-release-bundle.aab` (`bundle`)

The first `bundle` build asks for a keystore password and creates
`android/android.keystore`. **Back that file up**: losing it means the app can no
longer be updated under the same identity. For CI, set
`BUBBLEWRAP_KEYSTORE_PASSWORD` and `BUBBLEWRAP_KEY_PASSWORD` instead of typing
them.

Bubblewrap also asks about JDK/SDK on every start when `~/.bubblewrap/config.json`
has no paths. Do that once interactively (or via `bubblewrap doctor`). A CI job
can precreate the file instead of answering prompts:

```json
{"jdkPath": "/usr/lib/jvm/java-17-openjdk-amd64", "androidSdkPath": "/opt/android-sdk"}
```

## Static files must be public

Bubblewrap downloads the web manifest and the launch icon while generating the
project, and Android later fetches Digital Asset Links. `chat-ai.academiccloud.de`
currently answers every unauthenticated request — `/site.webmanifest` and the
PNGs included — with a redirect/401 from `mod_auth_openidc`. That breaks the
build *and* the TWA verification.

Exempt exactly these static files from the login (they hold no secrets; they are
public in the Play Store anyway):

```apache
# Bubblewrap (build) and Chrome (PWA install) fetch these without a session.
<LocationMatch "^/(site\.webmanifest|chat-ai-(180|192|512|512-maskable)\.png)$">
    AuthType None
    Require all granted
    Header set Cache-Control "public, max-age=3600"
</LocationMatch>

# Android's Digital Asset Links check; see the next section.
<Location "/.well-known/assetlinks.json">
    AuthType None
    Require all granted
    Header set Content-Type "application/json"
    Header set Cache-Control "public, max-age=300"
</Location>
```

Put these above the generic OIDC protection and reload Apache. `./build.sh`
fails early with the list of missing paths if something is still protected.
Note that the `<link rel="manifest" crossorigin="use-credentials">` in
`front/index.html` only affects the browser; Bubblewrap has no session and needs
the files public.

Verify from outside the login:

```bash
curl -sS -D- https://chat-ai.academiccloud.de/site.webmanifest
curl -sS -o /dev/null -w "%{http_code} %{content_type}\n" https://chat-ai.academiccloud.de/chat-ai-512.png
# expect 200 + application/manifest+json / image/png, NOT a 302 to keycloak
```

## Digital Asset Links (full-app mode without the URL bar)

Android verifies that the domain belongs to the app by fetching
`https://chat-ai.academiccloud.de/.well-known/assetlinks.json`. The file must be
reachable **without login** and must list:

1. the **upload key** SHA-256 (the `android.keystore` you build with), and
2. after the first Play upload: the **Play App Signing** SHA-256
   (Play Console → App integrity → App signing key certificate). Play re-signs
   the AAB, so the upload fingerprint alone is not enough for installs from the
   store.

Get the local fingerprint:

```bash
keytool -list -v -keystore android/android.keystore -alias android | grep SHA256
```

Fill it into `assetlinks.json.template`, rename it to `assetlinks.json`, and
deploy it as `/.well-known/assetlinks.json`. Alternatively let Bubblewrap manage
it:

```bash
cd android
bubblewrap fingerprint add <SHA256> --name upload
bubblewrap fingerprint add <SHA256> --name play
bubblewrap fingerprint generateAssetLinks --output assetlinks.json
```

`assetlinks.json` generated this way is gitignored; copy it to the web root.
Check Google's view:

```
https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://chat-ai.academiccloud.de&relation=delegate_permission/common.handle_all_urls
```

If verification fails the app still installs and runs, but shows the browser UI
(Custom Tab) instead of the standalone shell.

## Sign-in, runtime behaviour, and known limits

- **Login** leaves the app briefly: `keycloak.sso.gwdg.de` is not a trusted
  origin, so the Keycloak page opens in a Custom Tab. After login the redirect
  back to `chat-ai.academiccloud.de` closes that tab and returns to the app.
  Cookies are shared with Chrome, so the session persists. Deliberately **not**
  added to `additionalTrustedOrigins`: that would also require a Digital Asset
  Links file on the Keycloak host.
- **No offline app shell.** `vite-plugins/staticAssets.js` caches only hashed
  `assets/` (and vendored Typst/TikZJax files); `index.html` and navigation are
  not cached, so without network the TWA shows Chrome's error page. The app needs
  the API anyway; add a navigation fallback to the service worker if a start
  without network matters.
- **Local folder sources do not exist on Android**: `showDirectoryPicker` (File
  System Access API) is desktop-only. "Your Device" workspace sources and the
  key-folder import degrade gracefully (the UI hides or disables them).
- **One brand per APK.** `/site.webmanifest` is the static Chat AI fallback; a
  brand's manifest is applied at runtime as a Blob (`config/pwaManifest.js`). A
  GAIA-branded store app would need a static brand manifest and icons at a fixed
  public URL that Bubblewrap can read.
- **No push notifications** (`enableNotifications: false`); the app has no push
  infrastructure.
- The app is the deployed web app, so a config change is live after the usual
  `front` rebuild/redeploy — no new APK is needed unless the manifest, icons,
  package id, version or asset links change.

## Releasing

1. Bump `appVersion` and **increase** `appVersionCode` in
   `android/twa-manifest.json` (Play rejects a reused code).
2. `./build.sh bundle`.
3. Upload `android/app-release-bundle.aab`.
4. Keep the `assetlinks.json` fingerprints current when Play rotates the signing
   key.

Play Console needs, in addition to the AAB: a privacy policy URL, the data safety
form, a content rating, phone screenshots, and **app-access instructions**. The
whole app is behind Keycloak, so reviewers cannot open it without credentials —
provide a test account or precise login steps, or the review will be rejected.

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| Preflight: `HTTP 401` / `HTTP 302` for manifest or icons | The static files are still behind OIDC. Apply the Apache block above; the build only needs them at build time, the app needs them public too. |
| `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` | Same cause; Bubblewrap received the Keycloak HTML instead of the web manifest. |
| App opens with an address bar | Digital Asset Links not verified. Check the `curl` above, both fingerprints, `package_name` = `de.gwdg.chatai`, and that the file is not redirected or login-protected. |
| `Invalid application id` | `packageId` must be reverse-DNS, letters/digits/underscore only. |
| Gradle/JDK errors | `bubblewrap doctor`, then retry. `./build.sh` regenerates `android/app/` from the manifest, so generated files can be deleted safely. |
