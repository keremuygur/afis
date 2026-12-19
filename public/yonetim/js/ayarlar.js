// Kurulum: TV adresleri, TV kurulum ipuçları, PIN, yedek, örnek içerik.
import { $, esc, api, store, ikon, bildir, markOwnWrite, ikiKez, tvAdresleri, kopyala } from './ortak.js';

let kok = null;

export function ciz(main) { kok = main; tamCiz(); }

function tamCiz() {
  const s = store.db.settings;
  const adresler = tvAdresleri();
  kok.innerHTML = `
    <div class="bas"><h1>Kurulum</h1></div>
    <section class="fis">
      <div class="fis-bas"><h2>TV'lerde açılacak adres</h2></div>
      <div class="adres-listesi">${adresler.map(a => `<div class="adres">${esc(a)}/tv<span class="bosluk"></span><button class="btn btn-sade btn-kucuk btn-ikon" data-kopya="${esc(a)}/tv" aria-label="Kopyala">${ikon('kopya')}</button></div>`).join('')}</div>
      <p class="soluk kucuk" style="margin-top:10px">Telefondan yönetmek için aynı adresin sonuna <span class="mono">/yonetim</span> yazın. Telefon ve TV'ler sunucu bilgisayarla aynı Wi-Fi veya kablolu ağda olmalı.</p>
      <hr class="fis-cizgi">
      <ol class="adimlar">
        <li><p><b>Sunucu bilgisayarın adresi değişmesin.</b> Modem arayüzünden bu bilgisayara sabit IP (DHCP rezervasyonu) verin; yoksa modem yeniden başlayınca adres değişebilir.</p></li>
        <li><p><b>Smart TV tarayıcısı:</b> adresi açın, yer imlerine ekleyin, OK tuşuyla tam ekran yapın. TV'nin enerji tasarrufu ve ekran koruyucusunu kapatın.</p></li>
        <li><p><b>Android TV kutusu / Fire Stick:</b> bir kiosk tarayıcısı kurup başlangıç sayfası olarak adresi verin; kutu açılınca yayın kendiliğinden başlar.</p></li>
        <li><p><b>Mini PC:</b> Chrome'u <span class="mono">--kiosk</span> ile başlatıp adresi verin ve başlangıçta açılmasını sağlayın.</p></li>
        <li><p><b>Dikey TV:</b> Ekranlar &gt; Ayarlar'dan yönü Dikey seçin. Görüntü yan duruyorsa Döndür'ü 90° veya 270° yapın.</p></li>
        <li><p><b>Sunucu kapanırsa</b> TV'ler son aldıkları içerikle dönmeye devam eder, sunucu açılınca kendiliğinden güncellenir. Videolar ilk turdan sonra TV'nin önbelleğinden oynar.</p></li>
      </ol>
    </section>

    <section class="fis">
      <div class="fis-bas"><h2>Yönetim PIN'i</h2>${s.hasPin ? '<span class="damga" style="color:var(--yesil);border-color:var(--yesil)">Açık</span>' : ''}</div>
      <p class="soluk kucuk" style="margin-bottom:12px">${s.hasPin ? 'Yönetim paneli PIN ile korunuyor. TV ekranları PIN istemez.' : 'Şu an aynı ağdaki herkes yönetim paneline girebilir. Misafir Wi-Fi\'ınız aynı ağdaysa bir PIN koyun.'}</p>
      <form class="satir" data-pin>
        <label class="alan" style="max-width:220px"><span>${s.hasPin ? 'Yeni PIN' : 'PIN'}</span><input type="password" inputmode="numeric" name="pin" minlength="4" autocomplete="new-password" placeholder="En az 4 rakam"></label>
        <button class="btn btn-ana" type="submit">${s.hasPin ? 'PIN\'i değiştir' : 'PIN koy'}</button>
        ${s.hasPin ? '<button class="btn btn-sil" type="button" data-act="pin-kaldir">PIN\'i kaldır</button>' : ''}
      </form>
    </section>

    <section class="fis">
      <div class="fis-bas"><h2>Yedek</h2></div>
      <p class="soluk kucuk" style="margin-bottom:12px">Menü, panolar, akışlar ve ekranlar tek dosyaya iner. Fotoğraf ve videolar sunucu klasöründeki <span class="mono">veri/medya</span> içinde durur; onları ayrıca kopyalayın.</p>
      <div class="satir">
        <a class="btn" href="/api/yedek" download>${ikon('indir')}Yedeği indir</a>
        <label class="btn">${ikon('yukle')}Yedekten geri yükle<input type="file" accept="application/json,.json" hidden data-geri></label>
      </div>
    </section>

    ${s.sample ? `<section class="fis">
      <div class="fis-bas"><h2>Örnek içerik</h2></div>
      <p class="soluk kucuk" style="margin-bottom:12px">Kurulumda gelen örnek menü, panolar ve akışlar duruyor. Kendi menünüzü sıfırdan girmek isterseniz hepsini silin. Ekranlar, logo ve dosyalar kalır.</p>
      <button class="btn btn-sil" data-act="ornek-sil">${ikon('sil')}Örnek içeriği temizle</button>
      <button class="btn btn-sade" data-act="ornek-tut">Örnekler kalsın, bu uyarıyı gizle</button>
    </section>` : ''}
    <p class="program-adi"><b>Afiş</b><span>Yerel ağda çalışan menü ve reklam ekranı sistemi</span></p>`;

  kok.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.kopya) { kopyala(b.dataset.kopya); return; }
    if (b.dataset.act === 'pin-kaldir') ikiKez(b, async () => { await api.put('/api/settings', { newPin: '' }); await yenile(); bildir('PIN kaldırıldı'); });
    if (b.dataset.act === 'ornek-tut') { await api.put('/api/settings', { sample: false }); await yenile(); }
    if (b.dataset.act === 'ornek-sil') ikiKez(b, async () => {
      await api.put('/api/catalog', { categories: [] });
      for (const p of store.db.playlists) await api.del('/api/playlists/' + p.id);
      for (const x of store.db.boards) await api.del('/api/boards/' + x.id);
      await api.put('/api/settings', { sample: false, businessName: store.db.settings.businessName === 'Örnek Kafe & Bar' ? 'İşletmem' : store.db.settings.businessName });
      await yenile();
      bildir('Örnek içerik temizlendi');
    }, 'Menü, panolar ve akışlar silinsin mi?');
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
