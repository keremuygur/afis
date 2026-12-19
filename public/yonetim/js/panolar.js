// Menü panoları: şablon, palet, kategori seçimi ve canlı önizleme.
import { $, $$, P, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, ikiKez, gorununceCiz, uid } from './ortak.js';
import { dosyaYukle, KABUL } from './medya.js';

let kok = null;
let yon = 'landscape';
let seciliId = null;
let yeniAcik = false;
let yeniMedya = false; // yeni pano panelinde medya seçici açık mı
let degistirAcik = false; // düzenleyicide medya seçici açık mı

export function ciz(main, args) {
  kok = main;
  seciliId = args[0] && store.board(args[0]) ? args[0] : null;
  degistirAcik = false;
  if (seciliId) duzenleyici(); else liste();
}
export function guncelle(yumusak) {
  if (seciliId && store.board(seciliId)) { if (!yumusak) duzenleyici(); else onizle(); }
  else if (!yumusak) liste();
}

function tumPaletler() {
  return [...(store.db.settings.customPalettes || []).map(p => ({ ...p, ozel: true })), ...P.palettes];
}

// ---------------------------------------------------------------- Liste
function liste() {
  const d = store.db;
  kok.innerHTML = `
    <div class="bas"><h1>Menü panoları</h1><span class="bas-not">Fiyatlar <a href="#/menu">Menü ve fiyatlar</a>'dan gelir; bir fiyatı değiştirince bütün panolarda değişir.</span><span class="bosluk"></span>
      <button class="btn btn-ana" data-act="yeni">${ikon('arti')}Yeni pano</button></div>
    <div data-yeni></div>
    <div class="kartlar">${d.boards.map(b => {
      const t = P.templates.find(x => x.id === b.template) || P.templates[0];
      const m = t.kind === 'media' && store.media(b.mediaId);
      const alt = t.kind === 'media' ? (m ? (m.type === 'video' ? 'Video' : 'Fotoğraf') + ' · ' + m.name : 'Görsel seçilmedi')
        : t.name + (b.categoryIds && b.categoryIds.length ? ' · ' + b.categoryIds.length + ' kategori' : '');
      return `<a class="fis pano-kart" href="#/panolar/${esc(b.id)}"><div class="onizle" data-kucuk="${esc(b.id)}"></div><h3>${esc(b.name)}</h3><p>${esc(alt)}</p></a>`;
    }).join('')}
    <button class="yeni-kart" data-act="yeni">${ikon('arti')}Yeni pano</button></div>`;
  $$('[data-kucuk]', kok).forEach(box => gorununceCiz(box, () => P.mount(box, store.board(box.dataset.kucuk), store.ctx('landscape'))));
  kok.onclick = async e => {
    const b = e.target.closest('[data-act], [data-sablon]');
    if (!b) return;
    if (b.dataset.act === 'yeni') { yeniAcik = !yeniAcik; yeniMedya = false; yeniCiz(); return; }
    if (b.dataset.act === 'medya-ac') { yeniMedya = true; yeniCiz(); return; }
    if (b.dataset.act === 'medya-kapat') { yeniMedya = false; yeniCiz(); return; }
    if (b.dataset.sablon) await olustur(b.dataset.sablon);
  };
  kok.oninput = null;
  yeniCiz();
}

function yeniCiz() {
  const box = $('[data-yeni]', kok);
  if (!yeniAcik) { box.innerHTML = ''; return; }
  // Şablonları işletmenin kendi menüsüyle göster
  const cats = store.db.catalog.categories.slice(0, 2).map(c => c.id);
  const menuSablon = P.templates.filter(t => t.kind !== 'media');
  box.innerHTML = `<section class="fis yeni-pano">
    <div class="fis-bas"><h2>Yeni pano</h2><span class="soluk kucuk">Şablonu ve renkleri sonradan değiştirebilirsiniz.</span></div>
    <div class="yeni-gorsel${yeniMedya ? ' acik' : ''}">
      <div class="yeni-gorsel-bas">
        <span class="yeni-gorsel-ikon">${ikon('foto')}</span>
        <div><h3>Fotoğraf veya video panosu</h3><p>Kampanya görseli, ürün fotoğrafı ya da tanıtım videosu tam ekran oynar. İsterseniz üstüne başlık ve fiyat yazılır.</p></div>
        <span class="bosluk"></span>
        ${yeniMedya ? `<button class="btn btn-sade btn-kucuk" data-act="medya-kapat">${ikon('kapat')}Vazgeç</button>` : `<button class="btn btn-ana" data-act="medya-ac">${ikon('medya')}Fotoğraf veya video seç</button>`}
      </div>
      ${yeniMedya ? `<div data-secici></div>` : ''}
    </div>
    <h3 class="ara-baslik">Menü şablonları</h3>
    <div class="kartlar" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:14px">${menuSablon.map(t => `
      <button class="sablon" data-sablon="${t.id}"><div class="onizle" data-ornek="${t.id}"></div><b>${esc(t.name)}</b><small>${esc(t.note)}</small></button>`).join('')}</div></section>`;
  $$('[data-ornek]', box).forEach(el => gorununceCiz(el, () => {
    const t = P.templates.find(x => x.id === el.dataset.ornek);
    P.mount(el, ornekPano(t, cats), store.ctx('landscape'));
  }));
  const sec = $('[data-secici]', box);
  if (sec) medyaSecici(sec, null, id => olustur('gorsel', id));
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// ---------------------------------------------------------------- Medya seçici
// Kütüphaneden seçim ya da bilgisayardan doğrudan yükleme. Yüklenen dosya kütüphaneye de girer.
export function medyaSecici(box, seciliId, sec) {
  let filtre = 'hepsi';
  const ciz = () => {
    const logo = store.db.settings.logoId;
    const list = store.db.media.filter(m => m.id !== logo);
    box.innerHTML = `<div class="msec">
      <div class="msec-ust">
        <div class="parca" role="group" data-msec-filtre>${[['hepsi', 'Hepsi'], ['image', 'Fotoğraflar'], ['video', 'Videolar']].map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${filtre === v}">${a}</button>`).join('')}</div>
        <span class="bosluk"></span>
        <label class="btn btn-kucuk">${ikon('yukle')}Bilgisayardan yükle<input type="file" hidden accept="${KABUL}" data-msec-dosya></label>
      </div>
      <div data-msec-durum></div>
      ${list.length ? `<div class="msec-grid">${list.map(m => `
        <button type="button" class="msec-oge" data-msec="${esc(m.id)}" data-tur="${m.type}" aria-pressed="${m.id === seciliId}" ${filtre !== 'hepsi' && filtre !== m.type ? 'hidden' : ''}>
          <span class="bilet-kare">${m.type === 'video'
            ? (m.poster ? `<img src="/medya/${encodeURIComponent(m.poster)}" alt="" loading="lazy">` : `<video src="/medya/${encodeURIComponent(m.file)}#t=1" muted preload="metadata"></video>`)
            : `<img src="/medya/${encodeURIComponent(m.file)}" alt="" loading="lazy">`}
            <span class="tur-rozet">${m.type === 'video' ? 'VİDEO' : 'FOTO'}</span></span>
          <span class="msec-ad">${esc(m.name)}</span>
        </button>`).join('')}</div>`
      : `<p class="msec-bos">Kütüphanede henüz dosya yok. <b>Bilgisayardan yükle</b> ile ekleyin; dosya <a href="#/medya">Fotoğraf ve video</a> sayfasına da kaydedilir.</p>`}
    </div>`;
  };
  ciz();
  box.onclick = e => {
    e.stopPropagation();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.closest('[data-msec-filtre]')) {
      filtre = b.dataset.v;
      $$('[data-msec-filtre] button', box).forEach(x => x.setAttribute('aria-pressed', x === b));
      $$('[data-msec]', box).forEach(x => { x.hidden = filtre !== 'hepsi' && x.dataset.tur !== filtre; });
      return;
    }
    if (b.dataset.msec) sec(b.dataset.msec);
  };
  box.onchange = async e => {
    e.stopPropagation();
    const input = e.target.closest('[data-msec-dosya]');
    if (!input || !input.files[0]) return;
    const f = input.files[0];
    input.value = '';
    const durum = $('[data-msec-durum]', box);
    const goster = (oran, hata) => {
      durum.innerHTML = `<div class="yukleme"><span class="msec-dosya">${esc(f.name)}</span><span class="cubuk"><i style="width:${Math.round(oran * 100)}%"></i></span>
        <span class="mono kucuk ${hata ? '' : 'soluk'}" style="${hata ? 'color:var(--kirmizi-koyu)' : ''}">${hata ? esc(hata) : Math.round(oran * 100) + '%'}</span></div>`;
    };
    goster(0);
    $$('button, input', box).forEach(x => { x.disabled = true; });
    try {
      const m = await dosyaYukle(f, o => goster(o));
      if (!store.media(m.id)) store.db.media.push(m);
      goster(1);
      sec(m.id);
    } catch (err) {
      $$('button, input', box).forEach(x => { x.disabled = false; });
      goster(0, err.message);
    }
  };
  box.oninput = e => e.stopPropagation();
}

function ornekPano(t, cats) {
  return {
    template: t.id, paletteId: t.palette, title: t.kind === 'promo' ? 'Happy Hour' : (store.db.catalog.categories.find(c => c.id === cats[0]) || {}).name || 'Menü',
    subtitle: t.kind === 'promo' ? 'Tüm kokteyllerde' : '', categoryIds: cats,
    promo: { badge: '%30', badgeNote: 'indirim', when: '17:00 – 19:00' }, options: { showDesc: true, showLogo: true, showTags: true }
  };
}

async function olustur(tid, mediaId) {
  const t = P.templates.find(x => x.id === tid);
  const ilk = store.db.catalog.categories[0];
  let b;
  if (t.kind === 'media') {
    const m = store.media(mediaId);
    b = await api.post('/api/boards', {
      name: m ? m.name : 'Fotoğraf panosu', template: 'gorsel', paletteId: t.palette, mediaId: mediaId || null,
      fit: 'cover', textPos: 'alt', title: '', subtitle: '', price: '', categoryIds: [],
      options: { showLogo: true, logoTone: 'auto', motion: m && m.type === 'image' ? 'kenburns' : null }
    });
  } else b = await api.post('/api/boards', {
    name: t.kind === 'promo' ? 'Yeni kampanya' : (ilk ? ilk.name : 'Yeni pano'), template: tid, paletteId: t.palette,
    title: t.kind === 'promo' ? 'Kampanya' : (ilk ? ilk.name : ''), subtitle: '', categoryIds: t.kind === 'promo' || !ilk ? [] : [ilk.id],
    promo: t.kind === 'promo' ? { badge: '%20', badgeNote: 'indirim', when: '', note: '', imageId: null } : undefined,
    options: { showDesc: true, showLogo: true, logoTone: 'auto', showTags: true }
  });
  markOwnWrite();
  store.db.boards.push(b);
  yeniAcik = false;
  yeniMedya = false;
  location.hash = '#/panolar/' + b.id;
}

// ---------------------------------------------------------------- Düzenleyici
function duzenleyici() {
  const b = store.board(seciliId);
  const t = P.templates.find(x => x.id === b.template) || P.templates[0];
  if (t.kind === 'media') return gorselDuzenleyici(b, t);
  const promo = t.kind === 'promo';
  const o = b.options || (b.options = {});
  const cats = store.db.catalog.categories;
  const seciliKat = b.categoryIds || (b.categoryIds = []);
  const sirali = [...seciliKat.map(id => cats.find(c => c.id === id)).filter(Boolean), ...cats.filter(c => !seciliKat.includes(c.id))];
  const tumUrun = cats.flatMap(c => c.items.map(i => ({ ...i, kat: c.name, katId: c.id })));

  kok.innerHTML = `
    <div class="bas">
      <a class="geri" href="#/panolar">${ikon('sol')}Panolar</a>
      <span class="bosluk"></span><span class="kayit" data-kayit>Kaydedildi</span>
    </div>
    <div class="duzen">
      <div>
        <section class="fis">
          <div class="bolum"><label class="alan"><span>Pano adı (yalnızca sizin için)</span><input data-b="name" value="${esc(b.name)}"></label></div>
          <div class="bolum"><h3>Şablon</h3><div class="sablonlar">${P.templates.map(x => `<button class="sablon" data-sablon="${x.id}" aria-pressed="${x.id === b.template}"><div class="onizle" data-tk="${x.id}"></div><b>${esc(x.name)}</b></button>`).join('')}</div></div>
          <div class="bolum"><h3>Renk paleti</h3><div class="paletler">${tumPaletler().map(p => `<button class="palet" data-palet="${esc(p.id)}" aria-pressed="${p.id === (b.paletteId || t.palette)}"><span class="palet-serit"><i style="background:${p.bg}"></i><i style="background:${p.ink}"></i><i style="background:${p.ac}"></i><i style="background:${p.ac2 || p.ac}"></i></span><span>${esc(p.name)}</span></button>`).join('')}</div>
            <p class="soluk kucuk" style="margin-top:8px">Kendi renkleriniz için <a href="#/marka">Logo ve renkler</a>.</p></div>
          <div class="bolum"><h3>Yazılar</h3>
            <div style="display:grid;gap:10px">
              <label class="alan"><span>Başlık</span><input data-b="title" value="${esc(b.title || '')}" placeholder="${promo ? 'Happy Hour' : 'Kahvaltı'}"></label>
              <label class="alan"><span>Alt başlık</span><input data-b="subtitle" value="${esc(b.subtitle || '')}" placeholder="${promo ? 'Tüm kokteyllerde' : 'Her gün 08:00 – 12:00'}"></label>
            </div></div>
          ${promo ? kampanyaAlanlari(b) : `
          <div class="bolum"><h3>Gösterilecek kategoriler</h3>
            ${cats.length ? `<div class="kategori-sec">${sirali.map(c => { const on = seciliKat.includes(c.id); const i = seciliKat.indexOf(c.id); return `
              <label><input type="checkbox" data-kat="${esc(c.id)}" ${on ? 'checked' : ''}><span>${esc(c.name)}</span><span class="soluk kucuk mono">${c.items.length}</span><span class="bosluk"></span>
              ${on ? `<button type="button" class="btn btn-sade btn-kucuk btn-ikon" data-kat-yukari="${esc(c.id)}" aria-label="Yukarı" ${i === 0 ? 'disabled' : ''}>${ikon('yukari')}</button>` : ''}</label>`; }).join('')}</div>`
              : '<p class="bilgi">Önce <a href="#/menu">Menü ve fiyatlar</a> bölümünde kategori ve ürün ekleyin.</p>'}
          </div>
          ${b.template === 'vurgu' ? `<div class="bolum"><label class="alan"><span>Öne çıkan ürün</span><select data-b="featuredItemId"><option value="">İlk fotoğraflı ürün</option>${tumUrun.filter(u => seciliKat.includes(u.katId)).map(u => `<option value="${esc(u.id)}" ${b.featuredItemId === u.id ? 'selected' : ''}>${esc(u.name)} · ${esc(u.kat)}</option>`).join('')}</select></label>
            <label class="alan" style="margin-top:10px"><span>Üst yazı</span><input data-b="featuredLabel" value="${esc(b.featuredLabel || '')}" placeholder="Bugün öneriyoruz"></label></div>` : ''}
          <div class="bolum"><h3>Seçenekler</h3>
            <label class="anahtar"><input type="checkbox" data-o="showDesc" ${o.showDesc !== false ? 'checked' : ''}><i></i>Ürün açıklamaları</label><br>
            <label class="anahtar"><input type="checkbox" data-o="showTags" ${o.showTags !== false ? 'checked' : ''}><i></i>Etiketler (Yeni, Vegan…)</label>
          </div>`}
          <div class="bolum"><h3>Logo</h3>
            <label class="anahtar"><input type="checkbox" data-o="showLogo" ${o.showLogo !== false ? 'checked' : ''}><i></i>Logoyu göster</label>
            <div class="alan" style="margin-top:8px"><span>Logo rengi</span>
              <div class="parca" role="group" data-grup="logoTone">${[['auto', 'Orijinal'], ['ink', 'Yazı rengi'], ['accent', 'Vurgu rengi']].map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${(o.logoTone || 'auto') === v}">${a}</button>`).join('')}</div>
              <small>${store.db.settings.logoId ? 'Koyu zeminde koyu logo görünmüyorsa “Yazı rengi” seçin.' : 'Logo yüklenmedi; yerine işletme adı yazılır. <a href="#/marka">Logo yükle</a>'}</small>
            </div>
          </div>
          <div class="silme-alani"><p>Pano silinirse bulunduğu akışlardan da çıkar.</p>
            <button class="btn btn-kucuk" data-act="kopya">${ikon('kopya')}Kopyasını oluştur</button>
            <button class="btn btn-sil btn-kucuk" data-act="sil">${ikon('sil')}Panoyu sil</button></div>
        </section>
      </div>
      <div class="duzen-onizle">
        <div class="onizle-ust">
          <div class="parca" role="group" data-grup="yon"><button data-v="landscape" aria-pressed="${yon === 'landscape'}">${ikon('yatay')}Yatay TV</button><button data-v="portrait" aria-pressed="${yon === 'portrait'}">${ikon('dikey')}Dikey TV</button></div>
          <button class="btn btn-sade btn-kucuk" data-act="oynat">${ikon('oynat')}Girişi oynat</button>
        </div>
        <div class="onizle ${yon === 'portrait' ? 'dikey' : ''}" data-onizle></div>
        <div data-uyari></div>
      </div>
    </div>`;

  kok.oninput = kok.onchange = e => alanDegisti(e, b);
  kok.onclick = e => tikla(e, b);
  onizle();
  $$('[data-tk]', kok).forEach(el => gorununceCiz(el, () => P.mount(el, { ...b, template: el.dataset.tk, paletteId: b.paletteId }, store.ctx('landscape'))));
}

function onizlemeKolonu() {
  return `<div class="duzen-onizle">
        <div class="onizle-ust">
          <div class="parca" role="group" data-grup="yon"><button data-v="landscape" aria-pressed="${yon === 'landscape'}">${ikon('yatay')}Yatay TV</button><button data-v="portrait" aria-pressed="${yon === 'portrait'}">${ikon('dikey')}Dikey TV</button></div>
          <button class="btn btn-sade btn-kucuk" data-act="oynat">${ikon('oynat')}Girişi oynat</button>
        </div>
        <div class="onizle ${yon === 'portrait' ? 'dikey' : ''}" data-onizle></div>
        <div data-uyari></div>
      </div>`;
}

function parca(alan, secenekler, deger) {
  return `<div class="parca" role="group" data-grup="${alan}">${secenekler.map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${deger === v}">${a}</button>`).join('')}</div>`;
}

// Fotoğraf / video panosu düzenleyicisi
function gorselDuzenleyici(b, t) {
  const o = b.options || (b.options = {});
  const m = store.media(b.mediaId);
  const video = m && m.type === 'video';
  const kapak = m ? (video ? (m.poster ? `<img src="/medya/${encodeURIComponent(m.poster)}" alt="">` : `<video src="/medya/${encodeURIComponent(m.file)}#t=1" muted preload="metadata"></video>`) : `<img src="/medya/${encodeURIComponent(m.file)}" alt="">`) : '';
  const yazi = b.textPos || 'alt';
  kok.innerHTML = `
    <div class="bas">
      <a class="geri" href="#/panolar">${ikon('sol')}Panolar</a>
      <span class="bosluk"></span><span class="kayit" data-kayit>Kaydedildi</span>
    </div>
    <div class="duzen">
      <div>
        <section class="fis">
          <div class="bolum"><label class="alan"><span>Pano adı (yalnızca sizin için)</span><input data-b="name" value="${esc(b.name)}"></label></div>
          <div class="bolum"><h3>${video ? 'Video' : 'Fotoğraf'}</h3>
            <div class="secili-medya">
              ${m ? `<span class="bilet-kare">${kapak}</span><div class="secili-medya-bilgi"><b>${esc(m.name)}</b><span class="soluk kucuk mono">${video ? 'Video' + (m.duration ? ' · ' + Math.round(m.duration) + ' sn' : '') : 'Fotoğraf'}${m.w ? ' · ' + m.w + '×' + m.h : ''}</span></div>`
                : `<div class="secili-medya-bilgi"><b>Görsel seçilmedi</b><span class="soluk kucuk">Kütüphaneden seçin ya da bilgisayardan yükleyin.</span></div>`}
              <span class="bosluk"></span>
              ${m && !degistirAcik ? `<a class="btn btn-kucuk" href="#/medya/duzenle/${encodeURIComponent(m.id)}/panolar/${encodeURIComponent(b.id)}">Düzenle</a>` : ''}
              <button type="button" class="btn btn-kucuk" data-act="degistir" aria-expanded="${degistirAcik}">${degistirAcik ? ikon('kapat') + 'Kapat' : ikon('medya') + (m ? 'Değiştir' : 'Seç')}</button>
            </div>
            ${degistirAcik ? '<div data-secici style="margin-top:12px"></div>' : ''}
            ${video ? '<p class="soluk kucuk" style="margin-top:8px">Video sessiz oynar ve akıştaki süre boyunca başa sarar.</p>' : ''}
          </div>
          <div class="bolum"><h3>Yerleşim</h3>
            ${parca('fit', [['cover', 'Ekranı doldur'], ['contain', 'Tamamını göster']], b.fit || 'cover')}
            <p class="soluk kucuk" style="margin-top:8px">${(b.fit || 'cover') === 'cover' ? 'Kenarlardan biraz kırpılabilir; ekranda boşluk kalmaz.' : 'Görselin tamamı görünür; boş kalan kenarlar paletin zemin rengiyle dolar.'}</p>
            ${!video && m ? `<div style="margin-top:12px"><label class="anahtar"><input type="checkbox" data-hareket ${o.motion === 'kenburns' ? 'checked' : ''}><i></i>Yavaşça yakınlaş (fotoğraf canlı dursun)</label></div>` : ''}
          </div>
          <div class="bolum"><h3>Üstündeki yazı</h3>
            ${parca('textPos', [['alt', 'Altta'], ['orta', 'Ortada'], ['yok', 'Yazı yok']], yazi)}
            ${yazi !== 'yok' ? `<div style="display:grid;gap:10px;margin-top:12px">
              <label class="alan"><span>Başlık</span><input data-b="title" value="${esc(b.title || '')}" placeholder="Yeni: Fıstıklı Latte"></label>
              <label class="alan"><span>Alt yazı</span><input data-b="subtitle" value="${esc(b.subtitle || '')}" placeholder="Sadece bu hafta"></label>
              <label class="alan"><span>Fiyat ya da kısa not</span><input data-b="price" value="${esc(b.price || '')}" placeholder="165 ₺"><small>Vurgu renginde bir etiket olarak görünür. Boş bırakılabilir.</small></label>
            </div>` : ''}
          </div>
          <div class="bolum"><h3>Renk paleti</h3><div class="paletler">${tumPaletler().map(p => `<button class="palet" data-palet="${esc(p.id)}" aria-pressed="${p.id === (b.paletteId || t.palette)}"><span class="palet-serit"><i style="background:${p.bg}"></i><i style="background:${p.ink}"></i><i style="background:${p.ac}"></i><i style="background:${p.ac2 || p.ac}"></i></span><span>${esc(p.name)}</span></button>`).join('')}</div>
            <p class="soluk kucuk" style="margin-top:8px">Fiyat etiketinin ve boş kenarların rengi.</p></div>
          <div class="bolum"><h3>Logo</h3>
            <label class="anahtar"><input type="checkbox" data-o="showLogo" ${o.showLogo !== false ? 'checked' : ''}><i></i>Sol üstte logoyu göster</label>
            ${store.db.settings.logoId ? `<div class="alan" style="margin-top:8px"><span>Logo rengi</span>${parca('logoTone', [['auto', 'Orijinal'], ['ink', 'Yazı rengi'], ['accent', 'Vurgu rengi']], o.logoTone || 'auto')}</div>` : `<p class="soluk kucuk" style="margin-top:6px">Logo yüklenmedi; yerine işletme adı yazılır. <a href="#/marka">Logo yükle</a></p>`}
          </div>
          <div class="silme-alani"><p>Pano silinirse bulunduğu akışlardan da çıkar. Fotoğraf ya da video kütüphanede kalır.</p>
            <button class="btn btn-kucuk" data-act="kopya">${ikon('kopya')}Kopyasını oluştur</button>
            <button class="btn btn-sil btn-kucuk" data-act="sil">${ikon('sil')}Panoyu sil</button></div>
        </section>
      </div>
      ${onizlemeKolonu()}
    </div>`;
  kok.oninput = kok.onchange = e => {
    if (e.target.matches('[data-hareket]')) { if (e.type === 'change') { o.motion = e.target.checked ? 'kenburns' : null; kaydet(b); } return; }
    alanDegisti(e, b);
  };
  kok.onclick = e => tikla(e, b);
  const sec = $('[data-secici]', kok);
  if (sec) medyaSecici(sec, b.mediaId, id => {
    const yeni = store.media(id);
    const eski = store.media(b.mediaId);
    if (!eski || b.name === eski.name) b.name = yeni.name;
    b.mediaId = id;
    if (yeni.type === 'video') o.motion = null; else if (o.motion === undefined || (eski && eski.type === 'video')) o.motion = 'kenburns';
    degistirAcik = false;
    kaydet(b);
    duzenleyiciKoru();
  });
  onizle();
}

function kampanyaAlanlari(b) {
  const pr = b.promo || (b.promo = {});
  const img = pr.imageId && store.media(pr.imageId);
  const fotolar = store.db.media.filter(m => m.type === 'image');
  return `<div class="bolum"><h3>Kampanya</h3>
    <div style="display:grid;gap:10px">
      <div class="izgara-2">
        <label class="alan"><span>Rozet</span><input data-p="badge" value="${esc(pr.badge || '')}" placeholder="%30"></label>
        <label class="alan"><span>Rozet alt yazısı</span><input data-p="badgeNote" value="${esc(pr.badgeNote || '')}" placeholder="indirim"></label>
      </div>
      <label class="alan"><span>Ne zaman</span><input data-p="when" value="${esc(pr.when || '')}" placeholder="Her gün 17:00 – 19:00"></label>
      <label class="alan"><span>Not</span><input data-p="note" value="${esc(pr.note || '')}" placeholder="Bara sorun."></label>
      <label class="alan"><span>Arka plan fotoğrafı</span><select data-p="imageId"><option value="">Fotoğrafsız (renkli)</option>${fotolar.map(m => `<option value="${esc(m.id)}" ${m.id === pr.imageId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
        ${!fotolar.length ? '<small>Fotoğraf eklemek için <a href="#/medya">Fotoğraf ve video</a>.</small>' : ''}</label>
    </div></div>`;
}

let onizleT = null;
function onizle(oynat) {
  const b = store.board(seciliId);
  const box = $('[data-onizle]', kok);
  if (!b || !box) return;
  const r = P.mount(box, b, store.ctx(yon));
  if (oynat) {
    r.stage.classList.remove('pn-play');
    void r.stage.offsetWidth;
    r.stage.classList.add('pn-play');
    const v = r.stage.querySelector('video');
    if (v) { v.preload = 'auto'; v.muted = true; const pr = v.play(); if (pr) pr.catch(() => {}); }
  }
  const uyari = $('[data-uyari]', kok);
  uyari.innerHTML = r.overflow
    ? `<div class="uyari">${ikon('uyari')}<span>Bu kadar ürün bu panoya sığmıyor, altı kesiliyor. Bir kategoriyi başka bir panoya taşıyın, açıklamaları kapatın ya da ${yon === 'portrait' ? 'yatay' : 'dikey'} TV deneyin.</span></div>`
    : (r.fit < 0.68 ? `<div class="bilgi" style="margin-top:12px">Yazılar küçüldü. Uzaktan okunması için bu panoda daha az ürün göstermeyi düşünün.</div>` : '');
}

function kaydet(b) {
  kaydetSonra('pano-' + b.id, () => api.put('/api/boards/' + b.id, b));
  clearTimeout(onizleT);
  onizleT = setTimeout(() => onizle(), 60);
}

function alanDegisti(e, b) {
  const t = e.target;
  if (t.dataset.b) { b[t.dataset.b] = t.value || (t.dataset.b === 'featuredItemId' ? null : ''); kaydet(b); return; }
  if (t.dataset.p) { b.promo = b.promo || {}; b.promo[t.dataset.p] = t.value || (t.dataset.p === 'imageId' ? null : ''); kaydet(b); return; }
  if (t.dataset.o && e.type === 'change') { b.options[t.dataset.o] = t.checked; kaydet(b); return; }
  if (t.dataset.kat && e.type === 'change') {
    const id = t.dataset.kat;
    b.categoryIds = t.checked ? [...b.categoryIds.filter(x => x !== id), id] : b.categoryIds.filter(x => x !== id);
    kaydet(b);
    duzenleyiciKoru();
  }
}

// Kaydırma yerini koruyarak yeniden çiz
function duzenleyiciKoru() {
  const y = window.scrollY;
  duzenleyici();
  window.scrollTo(0, y);
}

async function tikla(e, b) {
  const el = e.target.closest('button');
  if (!el) return;
  if (el.dataset.sablon) {
    const t = P.templates.find(x => x.id === el.dataset.sablon);
    b.template = t.id;
    if (t.kind === 'promo' && !b.promo) b.promo = { badge: '%20', badgeNote: 'indirim', when: '' };
    kaydet(b);
    duzenleyiciKoru();
    return;
  }
  if (el.dataset.palet) {
    b.paletteId = el.dataset.palet;
    $$('[data-palet]', kok).forEach(x => x.setAttribute('aria-pressed', x === el));
    kaydet(b);
    $$('[data-tk]', kok).forEach(x => P.mount(x, { ...b, template: x.dataset.tk }, store.ctx('landscape')));
    return;
  }
  if (el.dataset.katYukari) {
    e.preventDefault();
    const i = b.categoryIds.indexOf(el.dataset.katYukari);
    if (i > 0) { b.categoryIds.splice(i, 1); b.categoryIds.splice(i - 1, 0, el.dataset.katYukari); kaydet(b); duzenleyiciKoru(); }
    return;
  }
  const grup = el.closest('[data-grup]');
  if (grup) {
    $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === el));
    if (grup.dataset.grup === 'yon') {
      yon = el.dataset.v;
      $('[data-onizle]', kok).classList.toggle('dikey', yon === 'portrait');
      onizle();
    } else if (grup.dataset.grup === 'logoTone') { b.options.logoTone = el.dataset.v; kaydet(b); }
    else if (grup.dataset.grup === 'fit' || grup.dataset.grup === 'textPos') { b[grup.dataset.grup] = el.dataset.v; kaydet(b); duzenleyiciKoru(); }
    return;
  }
  const act = el.dataset.act;
  if (act === 'oynat') { onizle(true); return; }
  if (act === 'degistir') { degistirAcik = !degistirAcik; duzenleyiciKoru(); return; }
  if (act === 'kopya') {
    const kopya = JSON.parse(JSON.stringify(b));
    delete kopya.id;
    kopya.name = b.name + ' (kopya)';
    const n = await api.post('/api/boards', kopya);
    markOwnWrite();
    store.db.boards.push(n);
    bildir('Kopya oluşturuldu');
    location.hash = '#/panolar/' + n.id;
    return;
  }
  if (act === 'sil') {
    ikiKez(el, async () => {
      await api.del('/api/boards/' + b.id);
      markOwnWrite();
      store.db.boards = store.db.boards.filter(x => x.id !== b.id);
      for (const p of store.db.playlists) p.items = (p.items || []).filter(i => i.refId !== b.id);
      bildir('Pano silindi');
      location.hash = '#/panolar';
    });
  }
}
