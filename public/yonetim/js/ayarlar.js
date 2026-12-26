// Kurulum: görünüm, TV adresi, TV ipuçları, PIN, yedek, örnek içerik.
import { $, esc, api, store, ikon, bildir, markOwnWrite, ikiKez, tvAdresleri, kopyala } from './ortak.js';

const GORUNUM = [['koyu', 'Koyu'], ['acik', 'Aydınlık'], ['otomatik', 'Otomatik']];

let kok = null;

export function ciz(main) {
  kok = main;
  tamCiz();
  // Otomatikte cihazın ayarı ya da başka bir sekme değiştirebilir
  window.afisGorunum.degisti = v => { for (const b of kok.querySelectorAll('[data-gorunum-sec] button')) b.setAttribute('aria-pressed', b.dataset.v === v); };
}
export function kapat() { window.afisGorunum.degisti = null; }

function tamCiz() {
  const s = store.db.settings;
  const adresler = tvAdresleri();
  kok.innerHTML = `<div class="sayfa sayfa-dar">
    <header class="ust"><h1>Kurulum</h1></header>
    <section class="ayar"><header><h2>Görünüm</h2><p>Yalnızca bu cihazdaki panelin rengi değişir. TV'ler aynı kalır.</p></header><div>
      <div class="parca gorunum-sec" data-gorunum-sec role="group" aria-label="Görünüm">${GORUNUM.map(([v, ad]) => `<button type="button" data-v="${v}" aria-pressed="${window.afisGorunum.secili() === v}">${ad}</button>`).join('')}</div>
      <p class="soluk kucuk">Otomatik, bu telefonun ya da bilgisayarın kendi ayarına uyar.</p>
    </div></section>

    <section class="ayar"><header><h2>TV adresi</h2><p>TV'nin tarayıcısında açın, çıkan kodu Ekranlar sayfasında girin.</p></header><div>
      <div class="adresler">${adresler.map(a => `<button type="button" class="kopyala kutulu" data-kopya="${esc(a)}/tv" title="Kopyala"><span>${esc(a.replace('http://', ''))}/tv</span>${ikon('kopya')}</button>`).join('')}</div>
      <p class="soluk kucuk">Telefondan yönetmek için: <b>${esc(adresler[0].replace('http://', ''))}/yonetim</b><br>TV'ler ve telefon bu bilgisayarla aynı ağda olmalı.</p>
    </div></section>

    <section class="ayar"><header><h2>TV'yi hazırlama</h2></header><div><dl class="ipuclari">
      <dt>Akıllı TV</dt><dd>Adresi açıp yer imlerine ekleyin, kumandadaki OK tuşuyla tam ekran yapın. Enerji tasarrufunu ve ekran koruyucuyu kapatın.</dd>
      <dt>Android TV, Android kutu</dt><dd>Afiş Ekran uygulamasını kurun: TV'nin tarayıcısında <b>${esc(adresler[0].replace('http://', ''))}/indir/afis-ekran.apk</b> adresini açın ya da <a href="/indir/afis-ekran.apk" download>APK dosyasını indirip</a> USB bellekle taşıyın. Bilinmeyen kaynaklardan kuruluma izin vermeniz gerekebilir. Uygulamada bu bilgisayarın IP'sini ve portunu bir kez girin; TV açılınca yayın kendiliğinden başlar, bilgisayar kapalıyken son akışı ve TV'deki ya da USB'deki dosyaları oynatır.</dd>
      <dt>Mini bilgisayar</dt><dd>Chrome'u <span class="mono">--kiosk</span> seçeneğiyle bu adreste açın ve bilgisayarla birlikte başlamasını sağlayın.</dd>
      <dt>Dik asılı TV</dt><dd>Ekranlar'da ekranın ayarlarını açıp yönü Dikey yapın. Görüntü yan duruyorsa aynı yerden 90° ya da 270° döndürün.</dd>
      <dt>Adres değişmesin</dt><dd>Modemin ayarlarından bu bilgisayara sabit IP verin. Yoksa modem yeniden başlayınca TV'ler adresi bulamayabilir.</dd>
      <dt>Bilgisayar kapanırsa</dt><dd>TV'ler son aldıkları içerikle oynamaya devam eder, bilgisayar açılınca kendiliğinden güncellenir.</dd>
    </dl></div></section>

    <section class="ayar"><header><h2>Yönetim PIN'i</h2><p>${s.hasPin ? 'Panel PIN ile korunuyor. TV\'ler PIN istemez.' : 'Şu an aynı ağdaki herkes bu paneli açabilir. Misafir Wi-Fi\'ınız aynı ağdaysa PIN koyun.'}</p></header><div>
      <form class="pin-form" data-pin novalidate>
        <label class="alan"><span>${s.hasPin ? 'Yeni PIN' : 'PIN'}</span><input type="password" inputmode="numeric" name="pin" autocomplete="new-password" placeholder="En az 4 rakam"></label>
        <button class="btn" type="submit">${s.hasPin ? 'PIN\'i değiştir' : 'PIN koy'}</button>
        ${s.hasPin ? '<button class="btn btn-sil" type="button" data-act="pin-kaldir">PIN\'i kaldır</button>' : ''}
      </form></div></section>

    <section class="ayar"><header><h2>Yedek</h2><p>Menü, panolar, akışlar ve ekranlar tek dosyaya iner.</p></header><div>
      <div class="dugmeler"><a class="btn" href="/api/yedek" download>${ikon('indir')}Yedeği indir</a>
        <label class="btn">${ikon('yukle')}Yedeği geri yükle<input type="file" accept="application/json,.json" hidden data-geri></label></div>
      <p class="soluk kucuk">Fotoğraf ve videolar bu dosyada yoktur; sunucu klasöründeki <span class="mono">veri/medya</span> klasörünü ayrıca kopyalayın.</p>
    </div></section>

    ${s.sample ? `<section class="ayar"><header><h2>Örnek içerik</h2><p>Kurulumla gelen örnek menü, panolar ve akışlar duruyor.</p></header><div>
      <div class="dugmeler"><button type="button" class="btn btn-sil" data-act="ornek-sil">Örnek içeriği sil</button><button type="button" class="btn btn-sade" data-act="ornek-tut">Kalsın, bir daha sorma</button></div>
      <p class="soluk kucuk">Ekranlarınız, logonuz ve yüklediğiniz dosyalar silinmez.</p></div></section>` : ''}
    <p class="program-adi"><b>Afiş</b>, menü ve reklam ekranı. Yalnızca bu ağda çalışır.</p></div>`;

  kok.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.kopya) { kopyala(b.dataset.kopya); return; }
    if (b.closest('[data-gorunum-sec]')) { window.afisGorunum.sec(b.dataset.v); return; }
    if (b.dataset.act === 'pin-kaldir') ikiKez(b, async () => { await api.put('/api/settings', { newPin: '' }); await yenile(); bildir('PIN kaldırıldı'); }, 'PIN kaldırılsın mı?');
    if (b.dataset.act === 'ornek-tut') { await api.put('/api/settings', { sample: false }); await yenile(); }
    if (b.dataset.act === 'ornek-sil') ikiKez(b, async () => {
      await api.put('/api/catalog', { categories: [], tags: store.db.catalog.tags || [] });
      for (const p of store.db.playlists) await api.del('/api/playlists/' + p.id);
      for (const x of store.db.boards) await api.del('/api/boards/' + x.id);
      await api.put('/api/settings', { sample: false, businessName: store.db.settings.businessName === 'Örnek Kafe & Bar' ? 'İşletmem' : store.db.settings.businessName });
      await yenile();
      bildir('Örnek içerik silindi');
    }, 'Bütün menü, panolar ve akışlar silinsin mi?');
  };
  $('[data-pin]', kok).onsubmit = async e => {
    e.preventDefault();
    const pin = e.target.pin.value.trim();
    if (!/^\d{4,}$/.test(pin)) { bildir('PIN en az 4 rakam olmalı', true); return; }
    await api.put('/api/settings', { newPin: pin });
    await yenile();
    bildir('PIN kaydedildi. Bu cihaz girişli kalır.');
  };
  $('[data-geri]', kok).onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      await api.post('/api/yedek', data);
      await yenile();
      bildir('Yedek geri yüklendi');
    } catch (err) { bildir(err.message.includes('JSON') ? 'Dosya okunamadı' : err.message, true); }
  };
}

async function yenile() {
  markOwnWrite();
  await store.load();
  tamCiz();
}
