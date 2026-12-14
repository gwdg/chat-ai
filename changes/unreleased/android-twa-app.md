Android: add a Bubblewrap Trusted Web Activity setup

`twa/` packages https://chat-ai.academiccloud.de/ as an Android app
(`de.gwdg.chatai`) with Chat AI branding: `android/twa-manifest.json`, a
`build.sh` that validates the manifest, checks the static PWA files are login-free
and then runs `bubblewrap update`/`build`, plus an `assetlinks.json.template` and
a README covering signing, Play App Signing fingerprints and the Apache
exemptions.

Why: the app is already an installable PWA; a TWA is the cheapest way to ship it
through the Play Store. The production domain is behind Keycloak, so Bubblewrap
cannot fetch `/site.webmanifest` or the icons, and Android cannot verify the
domain, until those static files (and `/.well-known/assetlinks.json`) are
exempted from the OIDC login. This is documented and checked by the build
preflight; no runtime code changed.
