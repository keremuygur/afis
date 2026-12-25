# Afiş

Kafe, restoran ve barlar için yerel ağda çalışan menü ve reklam ekranı sistemi.
Bir bilgisayar sunucu olur, TV'ler aynı ağdan bağlanır. İnternet bağlantısı
gerekmez, hiçbir dış hizmete veri gitmez.

- Menü ve fiyatlar tek yerden değişir, bütün TV'ler birkaç saniyede güncellenir.
- Hazır pano şablonları, fotoğraf ve video, yayın akışı ve zamanlama.
- Fotoğraf ve video düzenleyen tasarım stüdyosu.
- TV'ler tarayıcıdan ya da Android TV uygulamasından (Afiş Ekran) bağlanır.
- Bilgisayarın ekranını TV'lere yansıtma.
- Bilgisayar kapanınca TV'ler son içerikle oynamaya devam eder.

## Kurulum

Gereken tek şey [Node.js](https://nodejs.org) (sürüm 18 ya da üstü). Dışarıdan
paket kurulmaz.

```
node server.js
```

Yönetim: `http://localhost:8080/yonetim` · TV'ler: `http://<bilgisayarın IP'si>:8080/tv`

Windows'ta `Baslat.bat`, macOS'ta `baslat.command` ile de başlatılabilir.
Ayrıntılı adımlar [KURULUM.txt](KURULUM.txt) dosyasında.

## Android TV uygulaması

Kaynak kodu `android/` klasöründe; derlenmiş hâli `public/indir/afis-ekran.apk`.
Kendiniz derlemek için JDK ve Android SDK yeterli, Gradle gerekmez:
`android/derle.sh`. Kendi derlediğiniz sürüm kendi imza anahtarınızla imzalanır.

## Lisans

Kod [MIT lisansı](LICENSE) ile dağıtılır. Birlikte gelen yazı tipleri SIL Open
Font License 1.1 ile dağıtılır; ayrıntılar [UCUNCU-TARAF.txt](UCUNCU-TARAF.txt).
