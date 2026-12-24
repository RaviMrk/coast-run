#!/bin/sh
# Copies just the game into dist/ and publishes it to Netlify.
set -e
cd "$(dirname "$0")"
mkdir -p dist && rsync -a --delete index.html src assets vendor dist/
netlify deploy --prod --no-build --dir dist
