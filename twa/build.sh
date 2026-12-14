#!/usr/bin/env bash
# Builds the Chat AI Trusted Web Activity (TWA) with Bubblewrap.
#
#   ./build.sh bundle   signed .aab for the Play Store (default)
#   ./build.sh apk      unsigned APK for a quick on-device check
#
# Bubblewrap downloads /site.webmanifest and the launch icons while generating
# the Android project. Those static files must be reachable without the OIDC
# login (see README); the preflight below checks that before Bubblewrap runs.
set -euo pipefail
cd "$(dirname "$0")"

MODE="${1:-bundle}"
case "$MODE" in
  bundle | apk) ;;
  *)
    echo "usage: ./build.sh [bundle|apk]" >&2
    exit 2
    ;;
esac

command -v node >/dev/null 2>&1 || {
  echo "node is required (18 or newer)" >&2
  exit 1
}

echo "==> Validating twa-manifest.json"
node scripts/validate.mjs

echo "==> Checking that the static PWA files are public"
node scripts/preflight.mjs

if [ -n "${BUBBLEWRAP_BIN:-}" ]; then
  # shellcheck disable=SC2206 # intentional word splitting for e.g. "npx @bubblewrap/cli"
  BUBBLEWRAP=(${BUBBLEWRAP_BIN})
elif command -v bubblewrap >/dev/null 2>&1; then
  BUBBLEWRAP=(bubblewrap)
else
  echo "==> bubblewrap not found on PATH, using npx @bubblewrap/cli"
  BUBBLEWRAP=(npx --yes @bubblewrap/cli)
fi

cd android

echo "==> Regenerating the Android project from twa-manifest.json"
"${BUBBLEWRAP[@]}" update --skipVersionUpgrade

if [ "$MODE" = "apk" ]; then
  echo "==> Building unsigned APK (no keystore needed)"
  "${BUBBLEWRAP[@]}" build --skipSigning
  echo "==> Done: android/app-release-unsigned-aligned.apk"
else
  # Bubblewrap prompts for the keystore password and creates android.keystore on
  # the first run. For CI set BUBBLEWRAP_KEYSTORE_PASSWORD and BUBBLEWRAP_KEY_PASSWORD.
  echo "==> Building signed AAB"
  "${BUBBLEWRAP[@]}" build
  echo "==> Done: android/app-release-bundle.aab"
fi
