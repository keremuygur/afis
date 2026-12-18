// Ekranlar: TV'leri bağlama, canlı durum, uzaktan kontrol, zamanlama.
import { $, $$, P, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, sure, once, GUNLER, zamanOzet, ikiKez, kucukGorsel, refName, tvAdresleri, kopyala, uid } from './ortak.js';

let kok = null;
const acikAyar = new Set();
let ekleAcik = false;
let ekleKod = '';
const sonGorsel = new Map(); // ekran id -> çizilen içerik anahtarı

function cihazi(screenId) {
  const list = store.devices.filter(d => d.screenId === screenId);
  return list.find(d => d.online) || list.sort((a, b) => b.lastSeen - a.lastSeen)[0] || null;
}

function aktifAkis(s, dev) {
  const st = dev && dev.status;
  return store.playlist(st && st.playlistId) || store.playlist(s.playlistId);
}

export function ciz(main) {
  kok = main;
  store.deviceListeners.add(durumGuncelle);
  tamCiz();
}
export function kapat() { store.deviceListeners.delete(durumGuncelle); }
export function guncelle(yumusak) {
  if (yumusak) { durumGuncelle(); return; }
  tamCiz();
}

function tamCiz() {
  const d = store.db;
  kok.innerHTML = `
    <div class="bas">
      <h1>Ekranlar</h1>
      <span class="bas-not">${d.screens.length ? d.screens.length + ' TV bağlı' : ''}</span>
      <span class="bosluk"></span>
      <button class="btn btn-ana" data-act="ekle-ac">${ikon('arti')}Ekran ekle</button>
    </div>
    <div class="bekleyen" data-bekleyen></div>
    <div data-ekle></div>
    <div class="ekranlar" data-liste></div>`;
  ekleFormu();
  bekleyenCiz();
  const liste = $('[data-liste]', kok);
  if (!d.screens.length && !ekleAcik) {
    liste.outerHTML = bosDurum();
  } else {
    liste.innerHTML = d.screens.map(kart).join('');
    for (const s of d.screens) kartBagla(s);
  }
  kok.onclick = tikla;
  sonGorsel.clear();
  durumGuncelle();
}

function bosDurum() {
  const adres = tvAdresleri()[0] + '/tv';
  return `<section class="fis bos-durum">
    <h2>İlk TV'yi bağlayın</h2>
    <ol class="adimlar">
      <li><p>TV'nin internet tarayıcısını açın ve şu adresi yazın: <b class="mono">${esc(adres)}</b></p></li>
      <li><p>TV'de büyük bir <b>4 haneli kod</b> çıkacak.</p></li>
      <li><p>Buradan <b>Ekran ekle</b>'ye basıp kodu girin. TV hemen yayına başlar.</p></li>
    </ol>
    <button class="btn btn-ana" data-act="ekle-ac">${ikon('arti')}Ekran ekle</button>
  </section>`;
}

function bekleyenCiz() {
  const box = $('[data-bekleyen]', kok);
  if (!box) return;
  const bekleyen = store.devices.filter(x => !x.screenId && x.online && x.status && x.status.pairing);
  box.hidden = !bekleyen.length;
  box.innerHTML = bekleyen.map(x => `
    <div class="fis">
      <div class="fis-bas"><span class="damga">Bekleyen TV</span><span class="bosluk"></span><span class="fis-no">${esc(x.ip || '')}</span></div>
      <div class="satir" style="align-items:center">
        <span class="kod-buyuk">${esc(x.code)}</span><span class="bosluk" style="flex:1"></span>
        <button class="btn btn-ana btn-kucuk" data-act="bagla-kod" data-kod="${esc(x.code)}">Bağla</button>
      </div>
    </div>`).join('');
}

function ekleFormu() {
  const box = $('[data-ekle]', kok);
  if (!ekleAcik) { box.innerHTML = ''; return; }
  const akislar = store.db.playlists;
  const adresler = tvAdresleri();
  box.innerHTML = `
    <form class="fis" data-ekle-form style="margin-bottom:26px">
      <div class="fis-bas"><h2>Ekran ekle</h2><span class="bosluk"></span><button type="button" class="btn btn-sade btn-ikon" data-act="ekle-kapat" aria-label="Kapat">${ikon('kapat')}</button></div>
      <ol class="adimlar" style="margin-bottom:18px">
        <li><p>TV'nin tarayıcısında şu adreslerden birini açın:</p>
          <div class="adres-listesi" style="margin-top:8px">${adresler.map(a => `<div class="adres">${esc(a)}/tv<span class="bosluk"></span><button type="button" class="btn btn-sade btn-kucuk btn-ikon" data-act="kopyala" data-metin="${esc(a)}/tv" aria-label="Adresi kopyala">${ikon('kopya')}</button></div>`).join('')}</div>
        </li>
        <li><p>TV'de çıkan kodu ve ekranın adını girin.</p></li>
      </ol>
      <div class="izgara-2">
        <label class="alan"><span>TV'deki kod</span><input class="kod-giris" name="kod" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" required value="${esc(ekleKod)}" placeholder="0000"></label>
        <div class="alan" style="gap:14px">
          <label class="alan"><span>Ekranın adı</span><input name="ad" required placeholder="Kasa üstü, Bar arkası…" value="Ekran ${store.db.screens.length + 1}"></label>
          <label class="alan"><span>Yayın akışı</span><select name="akis">${akislar.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}<option value="">Şimdilik boş</option></select></label>
        </div>
      </div>
      <div class="satir" style="margin-top:14px; align-items:center">
        <div class="parca" role="group" aria-label="TV yönü" data-yon>
          <button type="button" aria-pressed="true" data-v="landscape">${ikon('yatay')}Yatay</button>
          <button type="button" aria-pressed="false" data-v="portrait">${ikon('dikey')}Dikey</button>
        </div>
        <span style="flex:1"></span>
        <button type="button" class="btn btn-sade" data-act="kodsuz">Kodsuz oluştur</button>
        <button class="btn btn-ana" type="submit">${ikon('baglanti')}Bağla</button>
      </div>
      <p class="hata" data-hata role="alert" style="margin-top:10px"></p>
    </form>`;
  const form = $('[data-ekle-form]', box);
  const kod = form.kod;
  kod.focus();
  if (ekleKod) form.ad.select();
  $('[data-yon]', form).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', e.currentTarget).forEach(x => x.setAttribute('aria-pressed', x === b));
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const hata = $('[data-hata]', form);
    hata.textContent = '';
    try {
      const yon = $('[data-yon] [aria-pressed="true"]', form).dataset.v;
      const s = await api.post('/api/eslestir', { code: kod.value.trim(), name: form.ad.value.trim(), orientation: yon, playlistId: form.akis.value || null });
      markOwnWrite();
      ekleAcik = false; ekleKod = '';
      store.db.screens = store.db.screens.filter(x => x.id !== s.id).concat(s);
      bildir(s.name + ' bağlandı');
      tamCiz();
    } catch (err) { hata.textContent = err.message; }
  };
}

function kart(s) {
  const portrait = s.orientation === 'portrait';
  return `
  <article class="fis ekran" data-id="${esc(s.id)}">
    <div class="fis-bas">
      <h2>${esc(s.name)}</h2>
      <span class="durum" data-durum>Bağlantı yok</span>
      <span class="bosluk"></span>
      <span class="cip">${ikon(portrait ? 'dikey' : 'yatay')}${portrait ? 'Dikey' : 'Yatay'}${s.rotate ? ' · ' + s.rotate + '°' : ''}</span>
    </div>
    <div class="ekran-govde">
      <div class="onizle ${portrait ? 'dikey' : ''}" data-onizle></div>
      <div class="ekran-simdi" data-simdi></div>
      <div class="ray-kap ray-mini" data-ray></div>
      <div class="kontroller">
        <button class="btn btn-kucuk" data-cmd="next">${ikon('sonraki')}Sonraki</button>
        <button class="btn btn-kucuk" data-cmd="identify">${ikon('tani')}Tanıt</button>
        <button class="btn btn-kucuk" data-cmd="blackout" aria-pressed="false" data-karart>${ikon('karart')}Karart</button>
        <button class="btn btn-kucuk" data-act="simdi-ac">${ikon('simsek')}Şimdi göster</button>
        <button class="btn btn-kucuk" data-act="ayar" aria-expanded="${acikAyar.has(s.id)}">${ikon('ayar')}Ayarlar</button>
      </div>
      <div data-simdi-form hidden></div>
      <div class="ekran-ayar" data-ayar ${acikAyar.has(s.id) ? '' : 'hidden'}>${ayarFormu(s)}</div>
    </div>
  </article>`;
}

function ayarFormu(s) {
  const akislar = store.db.playlists;
  const opt = (sel) => akislar.map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  const link = tvAdresleri()[0] + '/tv?ekran=' + s.id;
  return `
    <div class="izgara-2">
      <label class="alan"><span>Ekran adı</span><input data-f="name" value="${esc(s.name)}"></label>
      <label class="alan"><span>Normalde oynayan akış</span><select data-f="playlistId"><option value="">Boş</option>${opt(s.playlistId)}</select></label>
    </div>
    <div class="izgara-2">
      <div class="alan"><span>TV yönü</span>
        <div class="parca" role="group" data-f="orientation">
          <button type="button" data-v="landscape" aria-pressed="${s.orientation !== 'portrait'}">${ikon('yatay')}Yatay</button>
          <button type="button" data-v="portrait" aria-pressed="${s.orientation === 'portrait'}">${ikon('dikey')}Dikey</button>
        </div>
      </div>
      <div class="alan"><span>Görüntüyü döndür</span>
        <div class="parca" role="group" data-f="rotate">
          ${[0, 90, 180, 270].map(r => `<button type="button" data-v="${r}" aria-pressed="${(+s.rotate || 0) === r}">${r}°</button>`).join('')}
        </div>
        <small>TV dikey asılı ama görüntü yan duruyorsa 90° veya 270° seçin.</small>
      </div>
    </div>
    <div class="alan"><span>Saate göre akış</span>
      <small>Kural tutarsa o akış oynar, tutmazsa normal akış. Üstteki kural önce gelir.</small>
      <div style="display:grid;gap:8px;margin-top:6px" data-kurallar>${(s.schedule || []).map((r, i) => kuralSatiri(r, i, opt)).join('')}</div>
      <div><button type="button" class="btn btn-kucuk" data-act="kural-ekle" style="margin-top:4px">${ikon('saat')}Kural ekle</button></div>
    </div>
    <div class="alan"><span>Bu ekranın doğrudan adresi</span>
      <div class="adres">${esc(link)}<span class="bosluk"></span><button type="button" class="btn btn-sade btn-kucuk btn-ikon" data-act="kopyala" data-metin="${esc(link)}" aria-label="Kopyala">${ikon('kopya')}</button></div>
      <small>Kod girmeden bağlamak için bu adresi TV'de açın. Kiosk uygulamasının başlangıç sayfası yapılabilir.</small>
    </div>
    <div class="silme-alani">
      <button type="button" class="btn btn-kucuk" data-cmd="reload">${ikon('yenile')}TV sayfasını yenile</button>
      <p>Silinen ekranın TV'si yeniden kod gösterir.</p>
      <button type="button" class="btn btn-sil btn-kucuk" data-act="sil">${ikon('sil')}Ekranı sil</button>
    </div>`;
}

function kuralSatiri(r, i, opt) {
  return `<div class="kural" data-kural="${i}">
    <select data-k="playlistId" aria-label="Akış">${opt(r.playlistId)}</select>
    <input type="time" data-k="from" value="${esc(r.from || '')}" aria-label="Başlangıç">
    <input type="time" data-k="to" value="${esc(r.to || '')}" aria-label="Bitiş">
    <button type="button" class="btn btn-sade btn-kucuk btn-ikon" data-act="kural-sil" aria-label="Kuralı sil">${ikon('kapat')}</button>
    <div class="gunler" data-k="days">${GUNLER.map(([ad, n]) => `<button type="button" data-g="${n}" aria-pressed="${!r.days || !r.days.length || r.days.includes(n)}">${ad}</button>`).join('')}</div>
  </div>`;
}

function kartBagla(s) {
  const el = $(`[data-id="${CSS.escape(s.id)}"]`, kok);
  if (!el) return;
  const ayar = $('[data-ayar]', el);
  const kaydet = () => {
    kaydetSonra('ekran-' + s.id, async () => {
      const r = await api.put('/api/screens/' + s.id, s);
      Object.assign(s, r);
    });
  };
  ayar.addEventListener('input', e => {
    const f = e.target.dataset.f;
    if (f) { s[f] = e.target.value || (f === 'playlistId' ? null : ''); if (f === 'name') $('h2', el).textContent = s.name; kaydet(); return; }
    const k = e.target.dataset.k;
    if (k) {
      const i = +e.target.closest('[data-kural]').dataset.kural;
      s.schedule[i][k] = e.target.value;
      kaydet();
    }
  });
  ayar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const grup = b.closest('[data-f]');
    if (grup && grup.classList.contains('parca')) {
      $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === b));
      const f = grup.dataset.f;
      s[f] = f === 'rotate' ? +b.dataset.v : b.dataset.v;
      kaydet();
      // yön değişince kartı yeniden çiz
      setTimeout(() => { const nu = document.createElement('div'); nu.innerHTML = kart(s); el.replaceWith(nu.firstElementChild); kartBagla(s); sonGorsel.delete(s.id); durumGuncelle(); }, 0);
      return;
    }
    if (b.dataset.g != null) {
      const i = +b.closest('[data-kural]').dataset.kural;
      const r = s.schedule[i];
      let days = r.days && r.days.length ? [...r.days] : [0, 1, 2, 3, 4, 5, 6];
      const g = +b.dataset.g;
      days = days.includes(g) ? days.filter(x => x !== g) : days.concat(g);
      if (!days.length) return;
      r.days = days.length === 7 ? [] : days;
      b.setAttribute('aria-pressed', days.includes(g));
      kaydet();
      return;
    }
    const act = b.dataset.act;
    if (act === 'kural-ekle') {
      s.schedule = s.schedule || [];
      const ilk = store.db.playlists[0];
      if (!ilk) { bildir('Önce bir yayın akışı oluşturun', true); return; }
      s.schedule.push({ id: uid(), playlistId: ilk.id, days: [], from: '17:00', to: '23:59' });
      $('[data-kurallar]', el).innerHTML = s.schedule.map((r, i) => kuralSatiri(r, i, sel => store.db.playlists.map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join(''))).join('');
      kaydet();
    } else if (act === 'kural-sil') {
      const i = +b.closest('[data-kural]').dataset.kural;
      s.schedule.splice(i, 1);
      b.closest('[data-kural]').remove();
      $$('[data-kural]', el).forEach((k, j) => k.dataset.kural = j);
      kaydet();
    } else if (act === 'sil') {
      ikiKez(b, async () => {
        await api.del('/api/screens/' + s.id);
        markOwnWrite();
        store.db.screens = store.db.screens.filter(x => x.id !== s.id);
        acikAyar.delete(s.id);
        bildir('Ekran silindi');
        tamCiz();
      });
    }
  });
}

async function komut(screenId, body, btn) {
  try {
    const r = await api.post('/api/screens/' + screenId + '/komut', body);
    if (!r.delivered) bildir('TV şu an bağlı değil. Açılınca kendi akışıyla devam eder.', true);
    else if (body.action === 'identify') bildir('TV\'de ekran adı 8 saniye görünecek');
    else if (body.action === 'show') bildir('TV\'de gösteriliyor');
    return r;
  } catch (e) { bildir(e.message, true); }
}

function simdiFormu(el, s) {
  const box = $('[data-simdi-form]', el);
  if (!box.hidden) { box.hidden = true; return; }
  const secenek = [
    ...store.db.boards.map(b => `<option value="board:${esc(b.id)}">${esc(b.name)}</option>`),
    ...store.db.media.map(m => `<option value="media:${esc(m.id)}">${esc(m.name)} (${m.type === 'video' ? 'video' : 'fotoğraf'})</option>`)
  ];
  box.innerHTML = `<div class="ekran-ayar" style="margin:0;border-radius:var(--r);border:1px dashed #c9ccc4">
    <div class="izgara-2">
      <label class="alan"><span>Ne gösterilsin?</span><select data-ne><optgroup label="Menü panoları">${store.db.boards.map(b => `<option value="board:${esc(b.id)}">${esc(b.name)}</option>`).join('')}</optgroup>${store.db.media.length ? `<optgroup label="Fotoğraf ve video">${store.db.media.map(m => `<option value="media:${esc(m.id)}">${esc(m.name)}</option>`).join('')}</optgroup>` : ''}</select></label>
      <label class="alan"><span>Ne kadar süre?</span><select data-sure><option value="30">30 saniye</option><option value="60">1 dakika</option><option value="300" selected>5 dakika</option><option value="900">15 dakika</option><option value="1800">30 dakika</option><option value="3600">1 saat</option></select></label>
    </div>
    <div class="satir" style="justify-content:flex-end"><button class="btn btn-sade btn-kucuk" data-act="simdi-kapat">Vazgeç</button><button class="btn btn-ana btn-kucuk" data-act="simdi-gonder">${ikon('simsek')}Şimdi göster</button></div>
    <small class="soluk">Süre bitince ekran kendi akışına döner.</small>
  </div>`;
  if (!secenek.length) box.innerHTML = '<p class="bilgi">Gösterecek pano veya medya yok.</p>';
  box.hidden = false;
}

async function tikla(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const el = b.closest('.ekran');
  const s = el && store.screen(el.dataset.id);
  const act = b.dataset.act;
  if (act === 'ekle-ac') { ekleAcik = true; ekleKod = ''; tamCiz(); return; }
  if (act === 'ekle-kapat') { ekleAcik = false; tamCiz(); return; }
  if (act === 'bagla-kod') { ekleAcik = true; ekleKod = b.dataset.kod; tamCiz(); return; }
  if (act === 'kopyala') { kopyala(b.dataset.metin); return; }
  if (act === 'kodsuz') {
    const form = b.closest('form');
    const yon = $('[data-yon] [aria-pressed="true"]', form).dataset.v;
    const s2 = await api.post('/api/screens', { name: form.ad.value.trim() || 'Yeni ekran', orientation: yon, rotate: 0, playlistId: form.akis.value || null, schedule: [], deviceId: null });
    markOwnWrite();
    store.db.screens.push(s2);
    ekleAcik = false;
    acikAyar.add(s2.id);
    bildir('Ekran oluşturuldu. Doğrudan adresi TV\'de açın.');
    tamCiz();
    return;
  }
  if (!s) return;
  if (act === 'ayar') {
    const ayar = $('[data-ayar]', el);
    ayar.hidden = !ayar.hidden;
    b.setAttribute('aria-expanded', !ayar.hidden);
    if (ayar.hidden) acikAyar.delete(s.id); else acikAyar.add(s.id);
    return;
  }
  if (act === 'simdi-ac') { simdiFormu(el, s); return; }
  if (act === 'simdi-kapat') { $('[data-simdi-form]', el).hidden = true; return; }
  if (act === 'simdi-gonder') {
    const [type, refId] = $('[data-ne]', el).value.split(':');
    const duration = +$('[data-sure]', el).value;
    const r = await komut(s.id, { action: 'show', type, refId, duration });
    if (r && r.delivered) $('[data-simdi-form]', el).hidden = true;
    return;
  }
  const cmd = b.dataset.cmd;
  if (cmd === 'blackout') {
    const on = b.getAttribute('aria-pressed') !== 'true';
    const r = await komut(s.id, { action: 'blackout', on });
    if (r && r.delivered) b.setAttribute('aria-pressed', on);
    return;
  }
  if (cmd) komut(s.id, { action: cmd });
}

// Canlı durum: bağlantı, çalan içerik, ray
function durumGuncelle() {
  if (!kok || !kok.isConnected) return;
  bekleyenCiz();
  for (const s of store.db.screens) {
    const el = $(`[data-id="${CSS.escape(s.id)}"]`, kok);
    if (!el) continue;
    const dev = cihazi(s.id);
    const st = dev && dev.status;
    const online = !!(dev && dev.online);
    const durum = $('[data-durum]', el);
    durum.className = 'durum' + (online ? ' canli' : '');
    durum.textContent = online ? (st && st.blackout ? 'Karartıldı' : 'Yayında') : (dev ? 'Bağlantı yok · ' + once(dev.lastSeen) : (s.deviceId ? 'Bağlantı yok' : 'TV bağlanmadı'));
    const karart = $('[data-karart]', el);
    if (karart) karart.setAttribute('aria-pressed', !!(st && st.blackout));

    // önizleme
    const box = $('[data-onizle]', el);
    const orient = s.orientation === 'portrait' ? 'portrait' : 'landscape';
    const anahtar = online && st && st.refId ? st.type + ':' + st.refId + ':' + orient + ':' + store.db.version : (online ? 'bos' : 'kapali') + ':' + (st && st.idle);
    if (sonGorsel.get(s.id) !== anahtar) {
      sonGorsel.set(s.id, anahtar);
      if (online && st && st.refId) {
        kucukGorsel(box, st.type === 'board' ? 'board' : 'media', st.refId, orient);
      } else if (online && st && st.idle) {
        box.innerHTML = '<div class="onizle-bos"><b>Akış boş</b>Bu ekranın akışına içerik ekleyin.</div>';
      } else {
        box.innerHTML = `<div class="onizle-bos"><b>${s.deviceId || dev ? 'TV kapalı veya ağdan çıkmış' : 'Henüz bir TV bağlanmadı'}</b>${s.deviceId || dev ? 'TV açılınca kaldığı yerden devam eder.' : 'Ayarlar\'daki doğrudan adresi TV\'de açın.'}</div>`;
      }
    }

    // şimdi çalan
    const pl = aktifAkis(s, dev);
    const simdi = $('[data-simdi]', el);
    if (online && st && st.label) {
      simdi.innerHTML = `<span class="soluk">${st.takeover ? 'Anlık' : 'Şimdi'}</span><b>${esc(st.label)}</b>${pl ? `<span class="mono soluk kucuk">· ${esc(pl.name)}</span>` : ''}${st.overflow ? `<span class="damga" title="Panodaki ürünler sığmıyor">Sığmıyor</span>` : ''}`;
    } else {
      simdi.innerHTML = pl ? `<span class="soluk">Akış</span><b>${esc(pl.name)}</b>` : '<span class="soluk">Akış seçilmedi</span>';
    }

    // ray
    const ray = $('[data-ray]', el);
    const items = pl ? (pl.items || []) : [];
    const yeniRay = items.map((it, i) => `
      <div class="bilet ${online && st && st.itemId === it.id ? 'simdi' : ''} ${it.enabled === false ? 'pasif' : ''}">
        <div class="bilet-ust"><span>#${String(i + 1).padStart(2, '0')}</span><span class="bosluk"></span><span class="simdi-damga">ŞİMDİ</span></div>
        <div class="bilet-ad">${esc(refName(it.type, it.refId))}</div>
        <div class="bilet-alt"><span>${it.duration > 0 ? sure(it.duration) : 'video boyu'}</span>${it.schedule ? '<span>' + ikon('saat').replace('<svg', '<svg width="12" height="12"') + '</span>' : ''}</div>
      </div>`).join('');
    const html = `<div class="ray">${yeniRay || '<span class="soluk kucuk" style="padding:6px 2px">Akışta içerik yok</span>'}</div>`;
    if (ray._html !== html) { ray._html = html; ray.innerHTML = html; }
  }
}
