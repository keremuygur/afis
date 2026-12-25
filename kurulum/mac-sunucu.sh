#!/bin/sh
# Afiş.app çalıştırır. Sunucu beklenmedik biçimde durursa yeniden başlatır.
cd "$(dirname "$0")/.." || exit 1
trap 'kill "$N" 2>/dev/null; wait "$N" 2>/dev/null; exit 0' TERM INT HUP
while true; do
  ./node/node server.js "${1:-8080}" & N=$!
  wait "$N"
  sleep 5 & N=$!
  wait "$N"
done
