#!/bin/bash
# Builds the website and publishes it at https://formejournal.github.io
set -e
cd "$(dirname "$0")"
root=$PWD
repo="${SITE_REPO:-git@github.com:formejournal/formejournal.github.io.git}"
export VITE_SITE_URL="${VITE_SITE_URL:-https://formejournal.github.io}"
npm run check
npm run site:build
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git clone -q "$repo" "$work" 2> /dev/null || { echo "Can't open $repo"; exit 1; }
cd "$work"
git checkout -q -B main
git rm -rqf --ignore-unmatch .
cp -r "$root/dist-site/." .
cp "$root"/src/fonts/OFL-*.txt assets/
touch .nojekyll
git add -A
if git diff --cached --quiet; then echo "The website is already up to date."; exit 0; fi
git -c user.name="$(git -C "$root" config user.name)" -c user.email="$(git -C "$root" config user.email)" commit -qm "Publish the website"
git push -q origin main
echo "Published. Give it a minute: $VITE_SITE_URL"
