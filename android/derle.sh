#!/bin/bash
# Afiş Ekran APK'sını derler ve imzalar. İnternete bağlanmaz: Gradle, Maven ya da dış kütüphane yok;
# yalnızca Android SDK'daki araçlar (aapt2, d8, zipalign, apksigner) ve bir JDK kullanılır.
#
#   ./derle.sh            → ../public/indir/afis-ekran.apk
#
# Gerekenler (yollar değiştirilebilir):
#   JAVA_HOME     JDK 17 ya da üstü          (öntanımlı: ~/.afis-araclar/jdk/Contents/Home)
#   ANDROID_HOME  Android SDK, build-tools 35 ve platforms/android-35 kurulu
#   AFIS_IMZA     imza anahtarı dosyası      (öntanımlı: ~/.afis-araclar/afis-ekran.keystore)
#
# Önemli: TV'deki uygulamayı güncellerken aynı imza anahtarı kullanılmalı. Anahtar dosyasını yedekleyin.
set -euo pipefail
cd "$(dirname "$0")"

SURUM_KODU=1
SURUM_ADI="1.0"

JAVA_HOME="${JAVA_HOME:-$HOME/.afis-araclar/jdk/Contents/Home}"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
BT="$SDK/build-tools/35.0.0"
JAR="$SDK/platforms/android-35/android.jar"
IMZA="${AFIS_IMZA:-$HOME/.afis-araclar/afis-ekran.keystore}"
SIFRE="${AFIS_IMZA_SIFRE:-afis-ekran}"
CIKTI="../public/indir/afis-ekran.apk"
export JAVA_HOME PATH="$JAVA_HOME/bin:$PATH"

for f in "$JAVA_HOME/bin/javac" "$BT/aapt2" "$BT/d8" "$BT/apksigner" "$JAR"; do
  [ -e "$f" ] || { echo "Bulunamadı: $f" >&2; exit 1; }
done

O=yapi
rm -rf "$O"
mkdir -p "$O/gen" "$O/sinif" "$O/dex"

echo "· Kaynaklar"
"$BT/aapt2" compile --dir res -o "$O/kaynak.zip"
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml \
  --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$SURUM_KODU" --version-name "$SURUM_ADI" \
  --java "$O/gen" -o "$O/temel.apk" "$O/kaynak.zip"

echo "· Java"
"$JAVA_HOME/bin/javac" -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 \
  -bootclasspath "$JAR" -classpath "$JAR" -d "$O/sinif" \
  $(find src "$O/gen" -name '*.java')

echo "· DEX"
"$BT/d8" --release --min-api 21 --lib "$JAR" --output "$O/dex" $(find "$O/sinif" -name '*.class')

echo "· Paket"
cp "$O/temel.apk" "$O/imzasiz.apk"
(cd "$O/dex" && zip -q -j ../imzasiz.apk classes.dex)
"$BT/zipalign" -f -p 4 "$O/imzasiz.apk" "$O/hizali.apk"

if [ ! -f "$IMZA" ]; then
  echo "· İmza anahtarı oluşturuluyor: $IMZA"
  mkdir -p "$(dirname "$IMZA")"
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$IMZA" -alias afis -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$SIFRE" -keypass "$SIFRE" -dname "CN=Afis Ekran" >/dev/null 2>&1
fi

echo "· İmza"
mkdir -p "$(dirname "$CIKTI")"
"$BT/apksigner" sign --ks "$IMZA" --ks-key-alias afis --ks-pass "pass:$SIFRE" --key-pass "pass:$SIFRE" \
  --out "$CIKTI" "$O/hizali.apk"
"$BT/apksigner" verify "$CIKTI"
rm -f "$CIKTI.idsig"
echo "Hazır: $(cd "$(dirname "$CIKTI")" && pwd)/$(basename "$CIKTI") ($(du -h "$CIKTI" | cut -f1))"
