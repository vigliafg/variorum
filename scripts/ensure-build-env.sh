#!/usr/bin/env bash
# Prepara l'ambiente di build: testi fv-data al commit fisso e componenti dell'app.
set -euo pipefail

cd "$(dirname "$0")/.."

FV_DATA_URL="https://github.com/FrankensteinVariorum/fv-data.git"
FV_DATA_COMMIT="2debfb706fbe0c1cc2c90b5a75d41b5591aef9c4"
FV_DATA_DIR=".cache/fv-data"

if [ -d "$FV_DATA_DIR/.git" ] \
  && [ "$(git -C "$FV_DATA_DIR" rev-parse HEAD 2>/dev/null || true)" = "$FV_DATA_COMMIT" ] \
  && [ -d "$FV_DATA_DIR/2023-variorum-chapters" ] \
  && [ -d "$FV_DATA_DIR/2023-standoff_Spine" ]; then
  echo "Testi fv-data già pronti al commit $FV_DATA_COMMIT."
else
  echo "Scarico fv-data al commit $FV_DATA_COMMIT..."
  if [ ! -d "$FV_DATA_DIR/.git" ]; then
    git init -q "$FV_DATA_DIR"
    git -C "$FV_DATA_DIR" remote add origin "$FV_DATA_URL"
  fi
  git -C "$FV_DATA_DIR" fetch --depth 1 --filter=blob:none origin "$FV_DATA_COMMIT"
  git -C "$FV_DATA_DIR" sparse-checkout init --cone
  git -C "$FV_DATA_DIR" sparse-checkout set 2023-variorum-chapters 2023-standoff_Spine
  git -C "$FV_DATA_DIR" checkout -q -f FETCH_HEAD
fi

if [ -x fv-app/node_modules/.bin/vite ]; then
  echo "Componenti dell'app già installati."
else
  echo "Installo i componenti dell'app..."
  npm --prefix fv-app ci
fi
