#!/bin/sh
# Mac / Linux için: çift tıklayın ya da ./baslat.command
cd "$(dirname "$0")"
while true; do
  node server.js "${PORT:-8080}"
  echo "Sunucu durdu, 5 sn sonra yeniden başlıyor (çıkmak için Ctrl+C)"; sleep 5
done
