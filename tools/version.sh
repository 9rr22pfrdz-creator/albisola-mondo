#!/usr/bin/env bash
# Aggiorna la versione usata per il cache-busting (?v=...) in index.html e js/*.js.
# Uso: tools/version.sh gt2
set -euo pipefail
cd "$(dirname "$0")/.."
NEW="${1:?versione nuova, es. gt2}"
OLD="$(cat VERSION 2>/dev/null || echo __V__)"
for f in index.html js/*.js; do
  sed -i.bak -e "s/?v=${OLD}/?v=${NEW}/g" -e "s/const V = '${OLD}'/const V = '${NEW}'/g" "$f" && rm -f "$f.bak"
done
echo "$NEW" > VERSION
echo "versione: $OLD -> $NEW"
