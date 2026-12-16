#!/usr/bin/env bash
# Build per Cloudflare Pages: prepara l'ambiente (testi fv-data al commit fisso
# e componenti) e crea il sito in fv-app/dist/.
set -euo pipefail

cd "$(dirname "$0")/.."

bash scripts/ensure-build-env.sh

echo "Creo il sito in fv-app/dist/..."
npm run build

echo "Fatto: il sito pronto è in fv-app/dist/."
