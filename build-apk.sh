#!/bin/bash
# Builds the signed app and leaves it at ./Forme.apk
set -e
cd "$(dirname "$0")"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
npx vite build --logLevel warn 2>/dev/null
npx cap sync android | tail -1
(cd android && ./gradlew --no-daemon --max-workers=2 -q assembleRelease)
cp android/app/build/outputs/apk/release/app-release.apk Forme.apk
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify Forme.apk && ls -la Forme.apk
