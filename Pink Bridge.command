#!/bin/bash
# Doble clic en el Finder para abrir Pink Bridge. Lo que hace está en scripts/start.mjs.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "Falta Node 24. Descárgalo en https://nodejs.org/es/download y vuelve a abrir este archivo."
  open "https://nodejs.org/es/download"
  exit 1
fi
exec node scripts/start.mjs
