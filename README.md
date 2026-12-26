# Afiş

Kafe, restoran ve barlar için menü ve reklam ekranı sistemi. İşletmedeki bir
bilgisayar sunucu olur; TV'ler aynı Wi-Fi ya da kablolu ağdan bağlanır.
İnternet gerekmez. Menüler, fotoğraflar ve videolar yalnızca o bilgisayarda
durur, hiçbir dış hizmete gönderilmez.

![Ekranlar sayfası: bağlı üç TV ve günün yayın planı](docs/gorseller/ekranlar.png)

- **Menü tek yerde:** Fiyatı değiştirdiğinizde bütün TV'ler birkaç saniye içinde
  güncellenir. Biten ürün tek tıkla "Tükendi" olur.
- **Hazır panolar:** Menüden pano oluşturan sekiz şablon ve renk paletleri.
- **Tasarım stüdyosu:** Kampanya ve duyuru görselleri, fotoğraf kırpma, video
  kesme ve hareketli yazılar.
- **Yayın akışları:** Panolar, fotoğraflar ve videolar sırayla döner. Her birinin
  süresi, geçiş efekti ve gösterileceği saatler ayarlanır.
- **TV'leri uzaktan yönetme:** Her TV'yi panelden izleyip dondurabilir, ileri
  geri alabilir, karartabilir ya da bir panoyu anında ekrana çıkarabilirsiniz.
- **Ekran yansıtma:** Ağdaki bir bilgisayarın ekranı istenen TV'lerde canlı
  görünür.
- **Android TV uygulaması:** Akışı TV'nin hafızasına kaydeder; ayrıca USB
  bellekteki dosyaları da oynatır.
- **Kesintisiz yayın:** Bilgisayar kapanınca TV'ler son aldıkları içerikle
  oynamaya devam eder.

## Kurulum

### Windows (10 ve 11)

1. **[Afis-Kur.bat dosyasını indirin](https://github.com/keremuygur/afis/releases/latest/download/Afis-Kur.bat)**
   ve çift tıklayın.
2. Windows "Kişisel bilgisayarınızı korudu" derse **Ek bilgi › Yine de çalıştır**
   deyin; dosya ücretli bir imza taşımadığı için sorar.
3. Güvenlik duvarı izni sorulunca **Evet** deyin; TV'lerin bağlanabilmesi için
   gerekir.

Masaüstüne **Afiş** simgesi gelir ve program açılır. Sonraki açılışlarda bu
simgeye çift tıklamanız yeterli: sunucu başlar, yönetim paneli tarayıcıda
açılır. Görev çubuğundaki siyah pencereyi kapatırsanız sunucu durur.

### Mac

**Terminal** uygulamasını açın, bu satırı yapıştırıp Enter'a basın:

```
curl -fsSL https://github.com/keremuygur/afis/releases/latest/download/Afis-Kur.command | bash
```

Masaüstüne **Afiş** simgesi gelir. Çift tıklayınca sunucu başlar ve panel
açılır; Dock'taki Afiş'ten çıkınca sunucu durur.

### Güncelleme

Aynı kurulumu yeniden çalıştırın. Menünüz, panolarınız ve dosyalarınız korunur.

Kurulum, programı ve [Node.js](https://nodejs.org)'i bir kez indirir; Node.js
yalnızca Afiş'in klasöründe durur. Program çalışırken internet gerekmez.

### Elle kurulum

Node.js 18 ya da üstü kuruluysa depoyu indirip klasörde `node server.js`
çalıştırın (Windows'ta `Baslat.bat`, Mac'te `baslat.command`). Açılan pencere
adresleri yazar:

```
TV'ler için:   http://<bilgisayarın IP'si>:8080/tv
Yönetim:       http://<bilgisayarın IP'si>:8080/yonetim
```

### Adresler

Yönetim paneli bu bilgisayarda `http://localhost:8080/yonetim` adresinden
açılır. Telefondan ya da başka bir bilgisayardan yönetmek için ikinci adresi
kullanın. Modemden bu bilgisayara sabit IP vermeniz önerilir; yoksa modem
yeniden başlayınca adres değişir ve TV'ler bağlanamaz.

Ayrıntılı kurulum ve sorun çözme: [KURULUM.txt](KURULUM.txt)

## Nasıl kullanılır

Program ilk açılışta örnek bir kafe-bar menüsüyle gelir; böylece her şeyi
hemen deneyebilirsiniz. Örnek içeriğin hepsi **Kurulum › Örnek içeriği sil**
ile tek seferde silinir.

### 1. Menüyü girin

**Menü** sayfasında kategorileri ve ürünleri ekleyin. Bir ürünün bir ya da iki
fiyatı olabilir (örneğin küçük ve büyük boy), fotoğrafı ve "Yeni", "Vegan" gibi
etiketleri de olabilir. Hazır etiketler yetmezse ürünün etiketlerini açıp
**Yeni etiket** ile kendinizinkini ekleyin. Biten bir ürüne **Tükendi** deyin.
Burada yaptığınız her değişiklik o ürünü gösteren bütün panolara ve TV'lere
kendiliğinden yansır.

![Menü sayfası](docs/gorseller/menu.png)

### 2. Panoları hazırlayın

**Panolar** sayfasında bir pano oluşturun. Pano, menünün TV'de görünen
hâlidir. Hangi kategorilerin görüneceğini seçin. Ardından bir şablon (Bistro,
Kara Tahta, Neon, Manşet, Fiyat Tablosu, Vitrin, Öne Çıkan, Kampanya) ve renk
paleti seçin. Önizleme hem yatay hem dikey TV için gösterilir.

![Pano düzenleme](docs/gorseller/panolar.png)

### 3. Fotoğraf, video ve tasarım ekleyin

**Medya** sayfasına fotoğraf ve video yükleyin; TV'ler için MP4 (H.264)
önerilir. **Stüdyo**'da boş tuvalden ya da hazır şablondan (Kampanya, Günün
menüsü, Happy hour, Yeni ürün, Fotoğraflı vitrin, Duyuru) yatay, dikey ya da
kare tasarım yaparsınız. Yazı, şekil, fotoğraf, video ve logo eklenebilir.
Fotoğraflar kırpılıp renkleri ayarlanabilir, videoların başı ve sonu
kesilebilir, yazılara giriş hareketi verilebilir. Kaydedince tasarım Medya'ya
eklenir: durağan tasarım JPG, hareketli olan MP4 olarak.

![Tasarım stüdyosu](docs/gorseller/studyo.png)

**Marka** sayfasında logonuzu yükleyip düz arka planını kaldırabilir, logonun
renklerinden bir palet oluşturabilirsiniz.

### 4. Yayın akışı oluşturun

**Akışlar** sayfasında TV'de sırayla dönecek içerikleri seçin. Alttaki şeritte
her içeriğin ne kadar kalacağı görünür; sırayı sürükleyerek değiştirin. Bir
içeriğe tıklayınca sağda ayarları açılır:

- **Ekranda kalma süresi**
- **Geliş biçimi:** 13 geçiş efektinden biri. **İzle** düğmesi geçişi
  önizlemede oynatır.
- **Yalnızca belli saatlerde:** Örneğin kahvaltı panosu yalnızca hafta içi
  07:00–12:00 arasında görünür.

Gündüz ve akşam için ayrı akışlar yapıp ekranlara saatlere göre
dağıtabilirsiniz.

![Akış düzenleme](docs/gorseller/akislar.png)

### 5. TV'leri bağlayın

1. TV'nin internet tarayıcısında `<bilgisayarın IP'si>:8080/tv` adresini
   açın. Ekranda dört haneli bir kod çıkar.
2. Yönetim panelinde **Ekranlar** sayfası bekleyen TV'yi kendiliğinden gösterir.
   **Bağla**'ya basın, ekrana bir ad verin (Kasa üstü, Bar arkası...) ve yatay
   ya da dikey seçin.
3. TV'de tam ekrana geçin. Bundan sonra TV'ye dokunmanız gerekmez.

Dik asılan TV'lerde görüntü yan duruyorsa ekranın ayarlarından 90° ya da 270°
döndürün.

![TV'de görünen pano](docs/gorseller/tv.png)

### 6. Ekranları yönetin

**Ekranlar** sayfasının iki görünümü var:

- **Tek:** Seçili TV'de o an ne oynadığını ve akışın zaman çizelgesini gösterir.
  Buradan yayını dondurabilir, ileri geri alabilir ya da çizelgede bir içeriğe
  basıp ona geçebilirsiniz.
- **Hepsi:** Bütün TV'leri yan yana, altında da günün planını gösterir.

Üstteki düğmeler:

- **Şimdi göster:** Seçtiğiniz panoyu ya da görseli belirlediğiniz süre boyunca
  TV'ye çıkarır, sonra akış kaldığı yerden sürer.
- **Karart:** Ekranı karartır.
- **Tanıt:** Hangi TV'nin hangisi olduğunu bulmak için ekranın adını TV'de
  gösterir.

![Tek ekran görünümü ve Şimdi göster](docs/gorseller/ekran-tek.png)

### 7. Ekran yansıtın

Maç, sunum ya da bir video gibi bilgisayarda açık olan bir şeyi TV'lerde
göstermek için kullanılır. Bilgisayarın TV'lerle aynı ağda olması yeterlidir.

1. Paneli Chrome ya da Edge ile açın. Afiş'in çalıştığı bilgisayarda adres
   `localhost:8080/yonetim`, ağdaki başka bir bilgisayarda
   `https://<bilgisayarın IP'si>:8080/yonetim`.
   Tarayıcılar ekran paylaşımına yalnızca güvenli adreste izin verdiği için
   baştaki `https` gereklidir. İlk açılışta "Bağlantınız gizli değil" uyarısı
   çıkar, çünkü sertifikayı Afiş kendisi üretir: **Gelişmiş › siteye ilerle**
   deyin.
2. **Ekranlar › Yansıt**'a basın ve görüntünün çıkacağı TV'leri işaretleyin.
3. **Ekran seç ve yansıt**'a basın. Bütün ekranı, bir pencereyi ya da bir
   sekmeyi seçin.
4. Bitirmek için soldaki **Durdur** düğmesine ya da TV'de **Geri** tuşuna
   basın; TV akışa kaldığı yerden döner.

Görüntü yalnızca yerel ağda dolaşır, internete çıkmaz. Telefonun ekranı
yansıtılamaz.

![Ekran yansıtma](docs/gorseller/yansit.png)

### 8. Telefondan yönetin

Yönetim paneli telefona da uyar. Aynı ağdaki bir telefonda
`<bilgisayarın IP'si>:8080/yonetim` adresini açmanız yeterli. Panel koyu ya da aydınlık
görünebilir; **Kurulum › Görünüm**'den seçilir ve yalnızca o cihazda
değişir.

<p>
  <img src="docs/gorseller/telefon-ekranlar.png" alt="Telefonda ekran yönetimi" width="260">
  &nbsp;
  <img src="docs/gorseller/acik-tema.png" alt="Aydınlık görünüm" width="560">
</p>

Panele herkes girmesin istiyorsanız **Kurulum › Yönetim PIN'i** ile bir PIN
koyun. TV'ler PIN istemez.

## Android TV uygulaması

Android TV'lerde ve Android kutularda tarayıcı yerine **Afiş Ekran**
uygulamasını kullanabilirsiniz.

- **Kurulum:** TV'nin tarayıcısında `<bilgisayarın IP'si>:8080/indir/afis-ekran.apk`
  adresini açın ya da `public/indir/afis-ekran.apk` dosyasını USB bellekle
  taşıyın. TV "bilinmeyen kaynak" izni isterse verin.
- **Bağlantı:** İlk açılışta bilgisayarın IP'sini ve portunu bir kez yazın.
  Adres siz değiştirene kadar saklanır.
- **Otomatik açılma:** Kapalı gelir. TV açılınca Afiş'in kendiliğinden
  başlamasını isterseniz uygulamanın ayarlarında **TV açılınca kendiliğinden
  başlat**'ı işaretleyin. Android 10 ve sonrasında açılan listeden Afiş Ekran'a
  "diğer uygulamaların üzerinde göster" izni verin. Bazı TV'lerde bu izin
  ekranı yoktur; onlarda uygulamayı ana ekrandan açın.
- **Çevrimdışı oynatma:** Akışı, panoları, fotoğrafları ve videoları TV'nin
  hafızasına kaydeder. Bilgisayar kapalıyken de oynatmaya devam eder.
- **TV'deki dosyalar:** **TV'deki veya USB'deki dosyaları oynat** ile TV
  hafızasındaki ya da takılı USB bellekteki bir klasör sırayla, durmadan
  oynatılır.
- **Kumanda:** Herhangi bir ok ya da OK tuşu, veya fare hareketi oynatıcı
  düğmelerini gösterir. Oynat/Duraklat, İleri/Geri sarma, Sonraki/Önceki ve
  kanal tuşları çalışır. **Menü** tuşu ya da iki kez **Geri** ayarları açar.

Uygulamanın kaynak kodu `android/` klasöründe. Kendiniz derlemek için JDK ve
Android SDK yeterli, Gradle gerekmez: `android/derle.sh`. Kendi derlediğiniz
sürüm kendi imza anahtarınızla imzalanır; aynı TV'ye güncelleme kurabilmek için
o anahtarı saklayın.

## Yedek

**Kurulum › Yedeği indir** menüyü, panoları, akışları ve ekranları tek dosyaya
indirir. Fotoğraf ve videolar program klasöründeki `veri/medya` içinde durur;
`veri` klasörünü arada bir USB belleğe kopyalamanız yeterli.
