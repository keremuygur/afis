#!/bin/bash
# Afiş tek tuşla kurulum (Mac). Yeniden çalıştırmak programı günceller; menünüze ve dosyalarınıza dokunmaz.
set -eu
HEDEF="$HOME/Library/Application Support/Afis"
UYGULAMA="$HOME/Applications/Afiş.app"
PORT="${AFIS_PORT:-8080}"
ZIP="${AFIS_ZIP:-https://github.com/keremuygur/afis/archive/refs/heads/main.zip}"
GECICI="$(mktemp -d)"
bitir() { s=$?; rm -rf "$GECICI"; [ $s -eq 0 ] || printf '\n  Kurulum tamamlanamadı. İnternet bağlantınızı denetleyip yeniden deneyin.\n\n'; }
trap bitir EXIT
uygun() { [ -x "$1" ] && [ "$("$1" -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge 18 ]; }

KAYNAK="$(cd "$(dirname "${BASH_SOURCE[0]:-/}")" && pwd)"
if [ ! -f "$KAYNAK/server.js" ] || [ ! -f "$KAYNAK/kurulum/mac-uygulama.applescript" ]; then
  printf '\n  Afiş indiriliyor...\n'
  curl -fL --retry 3 --progress-bar -o "$GECICI/afis.zip" "$ZIP"
  mkdir "$GECICI/ac"
  ditto -xk "$GECICI/afis.zip" "$GECICI/ac"
  KAYNAK="$(echo "$GECICI"/ac/*/)"; KAYNAK="${KAYNAK%/}"
fi

# Açık olan Afiş'i kapat (uygulama kapanınca sunucusu da kapanır)
pkill -f "$HEDEF/kurulum/mac-sunucu[.]sh" 2>/dev/null && sleep 1 || true
pkill -f "$UYGULAMA/Contents/MacOS/" 2>/dev/null || true

if [ "$KAYNAK" != "$HEDEF" ]; then
  echo "  Dosyalar kopyalanıyor..."
  mkdir -p "$HEDEF"
  for d in public lib kurulum; do rm -rf "${HEDEF:?}/$d"; cp -R "$KAYNAK/$d" "$HEDEF/$d"; done
  cp "$KAYNAK"/*.js "$KAYNAK"/*.txt "$KAYNAK/LICENSE" "$KAYNAK/Afis-Kur.command" "$HEDEF/"
  if [ -d "$KAYNAK/veri" ] && [ ! -d "$HEDEF/veri" ]; then
    cp -R "$KAYNAK/veri" "$HEDEF/veri"
    echo "  Bu klasördeki menünüz ve dosyalarınız da alındı."
  fi
fi

# Node.js: bilgisayara kurulmaz, yalnızca bu klasörde durur
NODE="$HEDEF/node/node"
if ! uygun "$NODE"; then
  echo "  Node.js indiriliyor (yaklaşık 50 MB, bir kez)..."
  [ "$(uname -m)" = arm64 ] && M=darwin-arm64 || M=darwin-x64
  TABAN=https://nodejs.org/dist/latest-v24.x
  SATIR="$(curl -fsSL --retry 3 "$TABAN/SHASUMS256.txt" | grep -- "-$M.tar.gz\$")"
  AD="${SATIR##* }"
  curl -fL --retry 3 --progress-bar -o "$GECICI/$AD" "$TABAN/$AD"
  (cd "$GECICI" && echo "$SATIR" | shasum -a 256 -c - >/dev/null)
  tar -xzf "$GECICI/$AD" -C "$GECICI" "${AD%.tar.gz}/bin/node"
  mkdir -p "$HEDEF/node"
  mv -f "$GECICI/${AD%.tar.gz}/bin/node" "$NODE"
fi

# Uygulama bu bilgisayarda derlenir
mkdir -p "$HOME/Applications"
rm -rf "$UYGULAMA"
sed -e "s|@KLASOR@|$HEDEF|" -e "s|@PORT@|$PORT|" "$KAYNAK/kurulum/mac-uygulama.applescript" > "$GECICI/afis.applescript"
osacompile -s -o "$UYGULAMA" "$GECICI/afis.applescript" >/dev/null 2>&1
rm -f "$UYGULAMA/Contents/Resources/Assets.car"
cp "$KAYNAK/kurulum/afis.icns" "$UYGULAMA/Contents/Resources/applet.icns"
plutil -remove CFBundleIconName "$UYGULAMA/Contents/Info.plist" >/dev/null 2>&1 || true
plutil -replace CFBundleIdentifier -string com.github.keremuygur.afis "$UYGULAMA/Contents/Info.plist"
codesign --force --sign - "$UYGULAMA" >/dev/null 2>&1
ln -sfn "$UYGULAMA" "$HOME/Desktop/Afiş" || echo "  Masaüstüne simge konamadı; Afiş'i Uygulamalar klasörünüzden açın."

printf '\n  Kurulum bitti. Masaüstündeki Afiş simgesine çift tıklayarak açabilirsiniz.\n\n'
[ -n "${AFIS_SESSIZ:-}" ] || open "$UYGULAMA"
