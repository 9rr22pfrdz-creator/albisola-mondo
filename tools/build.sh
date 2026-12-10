#!/bin/bash
# rigenera i dati (opzionale: ./build.sh --data) e copia site/ in repo/ con versione negli URL (cache-busting)
set -e
cd "$(dirname "$0")"
if [ "$1" == "--data" ]; then shift; venv/bin/python tools/base.py && venv/bin/python tools/scene.py; fi
V=${1:-$(date +%Y%m%d%H%M%S)}
mkdir -p repo
find repo -mindepth 1 -maxdepth 1 ! -name .git ! -name README.md -exec rm -rf {} +
cp -r site/. repo/
mkdir -p repo/tools && cp tools/base.py tools/scene.py tools/roofcolor.py tools/facade_crops.py build.sh repo/tools/ && mkdir -p repo/notes && cp notes/obs_*.py repo/notes/ && mkdir -p repo/scene && cp scene/*.json repo/scene/
sed -i "s/__V__/$V/g" repo/index.html repo/js/*.js repo/manifest.webmanifest
touch repo/.nojekyll
echo "built version $V"
