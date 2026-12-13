#!/usr/bin/env bash
# local helper: rebuild the downloadable package (CI does the same)
set -euo pipefail
cd "$(dirname "$0")"
zip -q -r -X FRIGHT-WORLD-plansze-4K.zip index.html README.md \
  favicon-32.png favicon-64.png favicon-192.png favicon-512.png \
  plansze assets media
echo "→ FRIGHT-WORLD-plansze-4K.zip  $(du -h FRIGHT-WORLD-plansze-4K.zip | cut -f1)"
