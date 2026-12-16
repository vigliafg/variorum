#!/usr/bin/env bash
# Build per Cloudflare Pages: scarica i testi fv-data al commit fisso,
# installa i componenti e crea il sito in fv-app/dist/.
set -euo pipefail

cd "$(dirname "$0")/.."

FV_DATA_URL="https://github.com/FrankensteinVariorum/fv-data.git"
FV_DATA_COMMIT="2debfb706fbe0c1cc2c90b5a75d41b5591aef9c4"
FV_DATA_DIR=".cache/fv-data"

if [ ! -d "$FV_DATA_DIR/.git" ]; then
  git init -q "$FV_DATA_DIR"
  git -C "$FV_DATA_DIR" remote add origin "$FV_DATA_URL"
fi

echo "Scarico fv-data al commit $FV_DATA_COMMIT..."
git -C "$FV_DATA_DIR" fetch --depth 1 --filter=blob:none origin "$FV_DATA_COMMIT"
git -C "$FV_DATA_DIR" sparse-checkout init --cone
git -C "$FV_DATA_DIR" sparse-checkout set 2023-variorum-chapters 2023-standoff_Spine
git -C "$FV_DATA_DIR" checkout -q FETCH_HEAD

echo "Installo i componenti dell'app..."
npm --prefix fv-app ci

echo "Creo il sito in fv-app/dist/..."
npm run build

echo "Fatto: il sito pronto è in fv-app/dist/."
