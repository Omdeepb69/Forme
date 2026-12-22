#!/bin/bash
# Checks the app and pushes main, which makes GitHub build and publish the next release.
#   ./release.sh          release the commits you have made (1.0.0, 1.0.1, ...)
#   ./release.sh 1.1.0    start a new version series
set -e
cd "$(dirname "$0")"
[ "$(git branch --show-current)" = main ] || { echo "Switch to main first."; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
npm run check
npm test
if [ -n "$1" ]; then
  npm version "$1" --no-git-tag-version > /dev/null
  git commit -qam "Version $1"
fi
git fetch -q origin main
[ -n "$(git log origin/main..main --oneline)" ] || { echo "Nothing new to release."; exit 0; }
git push origin main
echo "Building: https://github.com/Omdeepb69/Forme/actions"
