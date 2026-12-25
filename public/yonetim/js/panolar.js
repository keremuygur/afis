// Panolar: şablon, palet, kategori seçimi ve canlı önizleme.
import { $, $$, P, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, ikiKez, gorununceCiz, uid, kucukHtml, panoCiz, sure } from './ortak.js';
import { dosyaYukle, KABUL } from './medya.js';

let kok = null;
let yon = 'landscape';
let seciliId = null;
let yeni = false;          // #/panolar/yeni
let yeniTur = 'menu';      // yeni pano: 'menu' şablonları ya da 'medya'
let degistirAcik = false;  // düzenleyicide medya seçici açık mı

export function ciz(main, args) {
  kok = main;
  yeni = args[0] === 'yeni';
  seciliId = args[0] && store.board(args[0]) ? args[0] : null;
  degistirAcik = false;
  kok.oninput = kok.onchange = kok.onclick = null;
  if (yeni) yeniCiz(); else if (seciliId) duzenleyici(); else liste();
}
export function guncelle(yumusak) {
  if (seciliId && store.board(seciliId)) { if (!yumusak) duzenleyiciKoru(); else onizle(); }
  else if (!yumusak && !yeni) liste();
}

function tumPaletler() {
  return [...(store.db.settings.customPalettes || []).map(p => ({ ...p, ozel: true })), ...P.palettes];
}

// ---------------------------------------------------------------- Liste
function altYazi(b) {
  const t = P.templates.find(x => x.id === b.template) || P.templates[0];
  if (t.kind !== 'media') return t.name;
  const m = store.media(b.mediaId);
  return m ? (m.type === 'video' ? 'Video' : 'Fotoğraf') : 'Görsel seçilmedi';
}

function liste() {
  const list = store.db.boards;
  kok.innerHTML = `<div class="sayfa">
    <header class="ust"><h1>Panolar</h1><span class="bosluk"></span>
      ${list.length ? `<a class="btn btn-ana" href="#/panolar/yeni">${ikon('arti')}Yeni pano</a>` : ''}</header>
    ${list.length ? `<div class="galeri">${list.map(b => `
      <a class="kart" href="#/panolar/${esc(b.id)}"><span class="kart-kare"><span data-pano="${esc(b.id)}"></span></span>
        <span class="kart-ad"><b>${esc(b.name)}</b><small>${esc(altYazi(b))}</small></span></a>`).join('')}</div>`
    : `<div class="bos-durum"><h2>Henüz pano yok</h2><p>Pano, TV'de görünen tek bir sayfadır: bir menü, bir kampanya ya da bir fotoğraf. Panoları hazırlayıp Akışlar'da sıraya koyarsınız.</p>
      <a class="btn btn-ana" href="#/panolar/yeni">${ikon('arti')}İlk panoyu hazırla</a></div>`}</div>`;
  $$('[data-pano]', kok).forEach(box => gorununceCiz(box, () => { const b = store.board(box.dataset.pano); if (b) panoCiz(box, b, store.ctx('landscape')); }));
}

// ---------------------------------------------------------------- Yeni pano
function yeniCiz() {
  // Şablonları işletmenin kendi menüsüyle göster
  const cats = store.db.catalog.categories.slice(0, 2).map(c => c.id);
  kok.innerHTML = `<div class="sayfa">
    <header class="ust"><a class="btn btn-sade btn-ikon geri" href="#/panolar" aria-label="Panolar">${ikon('sol')}</a><h1>Yeni pano</h1>
      <div class="parca" role="group" aria-label="Pano türü" data-tur-sec>${[['menu', 'Menü'], ['medya', 'Fotoğraf ya da video']].map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${yeniTur === v}">${a}</button>`).join('')}</div></header>
    ${yeniTur === 'medya' ? '<div data-secici></div>' : `<div class="galeri">${P.templates.filter(t => t.kind !== 'media').map(t => `
      <button type="button" class="kart" data-sablon="${t.id}"><span class="kart-kare"><span data-ornek="${t.id}"></span></span>
        <span class="kart-ad"><b>${esc(t.name)}</b><small>${esc(t.note)}</small></span></button>`).join('')}</div>`}</div>`;
  $$('[data-ornek]', kok).forEach(el => gorununceCiz(el, () => {
    const t = P.templates.find(x => x.id === el.dataset.ornek);
    panoCiz(el, ornekPano(t, cats), store.ctx('landscape'));
  }));
  const sec = $('[data-secici]', kok);
  if (sec) medyaSecici(sec, null, id => olustur('gorsel', id));
  kok.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.closest('[data-tur-sec]')) { yeniTur = b.dataset.v; yeniCiz(); $(`[data-tur-sec] [data-v="${yeniTur}"]`, kok).focus(); }
    else if (b.dataset.sablon) olustur(b.dataset.sablon);
  };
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
        <div class="parca" role="group" aria-label="Tür" data-msec-filtre>${[['hepsi', 'Hepsi'], ['image', 'Fotoğraf'], ['video', 'Video']].map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${filtre === v}">${a}</button>`).join('')}</div>
        <label class="btn">${ikon('yukle')}Bilgisayardan yükle<input type="file" hidden accept="${KABUL}" data-msec-dosya></label>
      </div>
      <div data-msec-durum></div>
      ${list.length ? `<div class="msec-grid">${list.map(m => `
        <button type="button" class="kutu" data-msec="${esc(m.id)}" data-tur="${m.type}" aria-pressed="${m.id === seciliId}" ${filtre !== 'hepsi' && filtre !== m.type ? 'hidden' : ''}>
          <span class="kutu-kare">${kucukHtml(m)}${m.type === 'video' ? `<span class="rozet">${m.duration ? sure(m.duration) : 'Video'}</span>` : ''}</span>
          <b>${esc(m.name)}</b>
        </button>`).join('')}</div>`
      : '<p class="soluk">Henüz fotoğraf ya da video yok. Bilgisayardan yüklediğiniz dosya Medya sayfasına da kaydedilir.</p>'}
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
      durum.innerHTML = `<div class="yukleme ${hata ? 'hatali' : ''}"><span>${esc(f.name)}</span><span class="cubuk"><i style="width:${Math.round(oran * 100)}%"></i></span><span>${hata ? esc(hata) : Math.round(oran * 100) + '%'}</span></div>`;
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
  location.hash = '#/panolar/' + b.id;
}

// ---------------------------------------------------------------- Düzenleyici
// Ortada TV'deki hâli, sağda ayarlar. İki tür pano (menü, fotoğraf/video) aynı iskeleti kullanır.
function iskelet(b, govde) {
  kok.innerHTML = `<div class="uc duzenle">
    <section class="sahne-kap">
      <header class="ust"><a class="btn btn-sade btn-ikon geri" href="#/panolar" aria-label="Panolar">${ikon('sol')}</a>
        <input class="baslik-ad" data-b="name" value="${esc(b.name)}" aria-label="Pano adı"><span class="kayit" data-kayit>Kaydedildi</span></header>
      <div class="sahne"><div class="ekran-kare ${yon === 'portrait' ? 'dikey' : ''}" data-ekran><div data-kare></div></div></div>
      <div class="oynatma"><button type="button" class="tus tus-ana" data-act="oynat" aria-label="Girişi izle">${ikon('oynat')}</button><span class="oynat-yazi">Girişi izle</span><span class="bosluk"></span>
        <div class="parca" role="group" aria-label="TV yönü" data-grup="yon"><button type="button" data-v="landscape" aria-pressed="${yon === 'landscape'}">${ikon('yatay')}Yatay</button><button type="button" data-v="portrait" aria-pressed="${yon === 'portrait'}">${ikon('dikey')}Dikey</button></div></div>
      <div class="sahne-alt" data-uyari></div>
    </section>
    <aside class="denetim" aria-label="Pano ayarları"><div class="denetim-govde" data-govde>${govde}
      <section class="bolum"><div class="dugmeler"><button type="button" class="btn" data-act="kopya">Kopyasını oluştur</button><button type="button" class="btn btn-sil" data-act="sil">Panoyu sil</button></div></section></div></aside></div>`;
  kok.onclick = e => tikla(e, b);
}

function parca(alan, secenekler, deger, ad) {
  return `<div class="parca dolu" role="group" ${ad ? `aria-label="${ad}"` : ''} data-grup="${alan}">${secenekler.map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${deger === v}">${a}</button>`).join('')}</div>`;
}
const anahtar = (nitelik, acik, ad) => `<label class="anahtar"><input type="checkbox" ${nitelik} ${acik ? 'checked' : ''}><i></i>${ad}</label>`;
const yazi = (nitelik, ad, deger, ornek, not = '') => `<label class="alan"><span>${ad}</span><input ${nitelik} value="${esc(deger || '')}" placeholder="${esc(ornek)}">${not ? `<small>${not}</small>` : ''}</label>`;

function paletBolumu(b, t) {
  return `<section class="bolum"><h3>Renkler</h3><div class="palet-izgara">${tumPaletler().map(p => `<button type="button" class="palet" data-palet="${esc(p.id)}" aria-pressed="${p.id === (b.paletteId || t.palette)}"><span class="palet-serit">${paletSerit(p)}</span><span>${esc(p.name)}</span></button>`).join('')}</div>
    <p class="soluk kucuk">Kendi renklerinizi <a href="#/marka">Marka</a> sayfasında ekleyebilirsiniz.</p></section>`;
}
export const paletSerit = p => [p.bg, p.ink, p.ac, p.ac2 || p.ac].map(r => `<i style="background:${esc(r)}"></i>`).join('');

function logoBolumu(o) {
  return `<section class="bolum"><h3>Logo</h3>
    ${anahtar('data-o="showLogo"', o.showLogo !== false, 'Logoyu göster')}
    ${store.db.settings.logoId ? `<div class="alan"><span>Logonun rengi</span>${parca('logoTone', [['auto', 'Kendi rengi'], ['ink', 'Yazı'], ['accent', 'Vurgu']], o.logoTone || 'auto', 'Logonun rengi')}</div>`
      : '<p class="soluk kucuk">Logo yok; yerine işletme adı yazılır. <a href="#/marka">Logo yükle</a></p>'}</section>`;
}

function kategoriler(b) {
  const cats = store.db.catalog.categories, secili = b.categoryIds;
  const sirali = [...secili.map(id => cats.find(c => c.id === id)).filter(Boolean), ...cats.filter(c => !secili.includes(c.id))];
  return sirali.map(c => {
    const i = secili.indexOf(c.id);
    return `<div><label><input type="checkbox" data-kat="${esc(c.id)}" ${i >= 0 ? 'checked' : ''}><span>${esc(c.name)}</span><small class="soluk">${c.items.length} ürün</small></label>
      ${i > 0 ? `<button type="button" class="btn btn-sade btn-kucuk btn-ikon" data-kat-yukari="${esc(c.id)}" aria-label="${esc(c.name)} kategorisini yukarı al" title="Yukarı al">${ikon('yukari')}</button>` : ''}</div>`;
  }).join('');
}
function oneCikan(b) {
  const urunler = store.db.catalog.categories.filter(c => b.categoryIds.includes(c.id)).flatMap(c => c.items.map(u => ({ ...u, kat: c.name })));
  return `<option value="">İlk fotoğraflı ürün</option>${urunler.map(u => `<option value="${esc(u.id)}" ${b.featuredItemId === u.id ? 'selected' : ''}>${esc(u.name)} (${esc(u.kat)})</option>`).join('')}`;
}

function duzenleyici() {
  const b = store.board(seciliId);
  const t = P.templates.find(x => x.id === b.template) || P.templates[0];
  if (t.kind === 'media') return gorselDuzenleyici(b, t);
  const promo = t.kind === 'promo';
  const o = b.options || (b.options = {});
  b.categoryIds = b.categoryIds || [];
  iskelet(b, `
    <section class="bolum">
      ${yazi('data-b="title"', 'Başlık', b.title, promo ? 'Happy Hour' : 'Kahvaltı')}
      ${yazi('data-b="subtitle"', 'Alt başlık', b.subtitle, promo ? 'Tüm kokteyllerde' : 'Her gün 08:00–12:00')}
    </section>
    ${promo ? kampanyaAlanlari(b) : `
    <section class="bolum"><h3>Menüden gösterilenler</h3>
      ${store.db.catalog.categories.length ? `<div class="kategori-sec" data-kategoriler>${kategoriler(b)}</div>` : '<p class="soluk kucuk">Menü boş. Ürünleri ve fiyatları <a href="#/menu">Menü</a> sayfasında ekleyin.</p>'}
      ${anahtar('data-o="showDesc"', o.showDesc !== false, 'Ürün açıklamaları')}
      ${anahtar('data-o="showTags"', o.showTags !== false, 'Etiketler (Yeni, Vegan…)')}
    </section>
    ${b.template === 'vurgu' ? `<section class="bolum"><label class="alan"><span>Öne çıkan ürün</span><select data-b="featuredItemId">${oneCikan(b)}</select></label>
      ${yazi('data-b="featuredLabel"', 'Ürünün üstündeki yazı', b.featuredLabel, 'Bugün öneriyoruz')}</section>` : ''}`}
    <section class="bolum"><h3>Şablon</h3><div class="kutular">${P.templates.map(x => `<button type="button" class="kutu" data-sablon="${x.id}" aria-pressed="${x.id === b.template}"><span class="kutu-kare"><span data-tk="${x.id}"></span></span><b>${esc(x.name)}</b></button>`).join('')}</div></section>
    ${paletBolumu(b, t)}
    ${logoBolumu(o)}`);
  kok.oninput = kok.onchange = e => alanDegisti(e, b);
  onizle();
  sablonlariCiz(b);
}
function sablonlariCiz(b) {
  $$('[data-tk]', kok).forEach(el => gorununceCiz(el, () => panoCiz(el, { ...b, template: el.dataset.tk }, store.ctx('landscape'))));
}

// Fotoğraf / video panosu
function gorselDuzenleyici(b, t) {
  const o = b.options || (b.options = {});
  const m = store.media(b.mediaId);
  const video = m && m.type === 'video';
  const yer = b.textPos || 'alt';
  iskelet(b, `
    <section class="bolum">
      ${m ? `<div class="secili-medya"><span class="kutu-kare">${kucukHtml(m)}</span><div><b>${esc(m.name)}</b><small class="soluk">${video ? 'Video' + (m.duration ? ', ' + sure(m.duration) : '') : 'Fotoğraf'}${m.w ? ', ' + m.w + '×' + m.h : ''}</small></div></div>`
        : '<p class="soluk">Bu panoda henüz fotoğraf ya da video yok.</p>'}
      <div class="dugmeler"><button type="button" class="btn ${m ? '' : 'btn-ana'}" data-act="degistir" aria-expanded="${degistirAcik}">${degistirAcik ? 'Vazgeç' : m ? 'Değiştir' : 'Fotoğraf ya da video seç'}</button>
        ${m && !degistirAcik ? `<a class="btn" href="#/medya/duzenle/${encodeURIComponent(m.id)}/panolar/${encodeURIComponent(b.id)}">Stüdyoda düzenle</a>` : ''}</div>
      ${degistirAcik ? '<div data-secici></div>' : ''}
      ${video ? '<p class="soluk kucuk">Video sessiz oynar, akıştaki süresi dolana kadar başa sarar.</p>' : ''}
    </section>
    <section class="bolum"><h3>Yerleşim</h3>
      ${parca('fit', [['cover', 'Ekranı doldur'], ['contain', 'Tamamını göster']], b.fit || 'cover', 'Yerleşim')}
      <p class="soluk kucuk">${(b.fit || 'cover') === 'cover' ? 'Kenarlardan biraz kırpılabilir.' : 'Boş kalan kenarlar zemin rengiyle dolar.'}</p>
      ${!video && m ? anahtar('data-hareket', o.motion === 'kenburns', 'Yavaşça yakınlaş') : ''}
    </section>
    <section class="bolum"><h3>Yazı</h3>
      ${parca('textPos', [['alt', 'Altta'], ['orta', 'Ortada'], ['yok', 'Yazı yok']], yer, 'Yazının yeri')}
      ${yer !== 'yok' ? yazi('data-b="title"', 'Başlık', b.title, 'Yeni: Fıstıklı Latte') + yazi('data-b="subtitle"', 'Alt yazı', b.subtitle, 'Sadece bu hafta')
        + yazi('data-b="price"', 'Fiyat ya da kısa not', b.price, '165 ₺', 'Vurgu renginde etiket olarak görünür.') : ''}
    </section>
    ${paletBolumu(b, t)}
    ${logoBolumu(o)}`);
  kok.oninput = kok.onchange = e => {
    if (e.target.matches('[data-hareket]')) { if (e.type === 'change') { o.motion = e.target.checked ? 'kenburns' : null; kaydet(b); } return; }
    alanDegisti(e, b);
  };
  const sec = $('[data-secici]', kok);
  if (sec) medyaSecici(sec, b.mediaId, id => {
    const yeniM = store.media(id), eski = store.media(b.mediaId);
    if (!eski || b.name === eski.name) b.name = yeniM.name;
    b.mediaId = id;
    if (yeniM.type === 'video') o.motion = null; else if (o.motion === undefined || (eski && eski.type === 'video')) o.motion = 'kenburns';
    degistirAcik = false;
    kaydet(b);
    duzenleyiciKoru();
  });
  onizle();
}

function kampanyaAlanlari(b) {
  const pr = b.promo || (b.promo = {});
  const fotolar = store.db.media.filter(m => m.type === 'image');
  return `<section class="bolum"><h3>Kampanya</h3>
      <div class="ikili">${yazi('data-p="badge"', 'Rozet', pr.badge, '%30')}${yazi('data-p="badgeNote"', 'Rozetin altı', pr.badgeNote, 'indirim')}</div>
      ${yazi('data-p="when"', 'Ne zaman', pr.when, 'Her gün 17:00–19:00')}
      ${yazi('data-p="note"', 'Not', pr.note, 'Bara sorun.')}
      <label class="alan"><span>Arkadaki fotoğraf</span><select data-p="imageId"><option value="">Fotoğrafsız</option>${fotolar.map(m => `<option value="${esc(m.id)}" ${m.id === pr.imageId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
        ${!fotolar.length ? '<small>Fotoğrafları <a href="#/medya">Medya</a> sayfasından yükleyebilirsiniz.</small>' : ''}</label></section>`;
}

let onizleT = null;
function onizle(oynat) {
  const b = store.board(seciliId);
  const box = $('[data-ekran] [data-kare]', kok);
  if (!b || !box) return;
  const r = panoCiz(box, b, store.ctx(yon));
  if (oynat) {
    r.stage.classList.remove('pn-play');
    void r.stage.offsetWidth;
    r.stage.classList.add('pn-play');
    const v = r.stage.querySelector('video');
    if (v) { v.preload = 'auto'; v.muted = true; const pr = v.play(); if (pr) pr.catch(() => {}); }
  }
  $('[data-uyari]', kok).innerHTML = r.overflow
    ? `<div class="uyari">${ikon('uyari')}<span>Ürünler bu panoya sığmıyor, alttakiler kesiliyor. Bir kategoriyi başka panoya alın, açıklamaları kapatın ya da ${yon === 'portrait' ? 'yatay' : 'dikey'} TV'de gösterin.</span></div>`
    : r.fit < 0.68 ? '<p class="soluk kucuk">Yazılar sığmak için küçüldü. Uzaktan rahat okunması için daha az ürün gösterin.</p>' : '';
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
    kategoriYenile(b);
  }
}
function kategoriYenile(b) {
  const odak = odakIzi();
  $('[data-kategoriler]', kok).innerHTML = kategoriler(b);
  const one = $('[data-b="featuredItemId"]', kok);
  if (one) one.innerHTML = oneCikan(b);
  odakVer(odak);
}

// Kaydırma yerini ve odağı koruyarak yeniden çiz
function duzenleyiciKoru() {
  const y = window.scrollY, govde = $('[data-govde]', kok), t = govde ? govde.scrollTop : 0, odak = odakIzi();
  duzenleyici();
  $('[data-govde]', kok).scrollTop = t;
  window.scrollTo(0, y);
  odakVer(odak);
}
function odakIzi() {
  const a = document.activeElement;
  if (!a || a === kok || !kok.contains(a)) return null;
  const grup = a.closest('[data-grup]');
  if (grup) return `[data-grup="${grup.dataset.grup}"] [data-v="${a.dataset.v}"]`;
  for (const n of ['data-b', 'data-p', 'data-kat', 'data-kat-yukari', 'data-sablon', 'data-act']) if (a.hasAttribute(n)) return `[${n}="${CSS.escape(a.getAttribute(n))}"]`;
  return null;
}
function odakVer(iz) {
  const el = iz && $(iz, kok);
  if (el) el.focus({ preventScroll: true });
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
    sablonlariCiz(b);
    return;
  }
  if (el.dataset.katYukari) {
    e.preventDefault();
    const i = b.categoryIds.indexOf(el.dataset.katYukari);
    if (i > 0) { b.categoryIds.splice(i, 1); b.categoryIds.splice(i - 1, 0, el.dataset.katYukari); kaydet(b); kategoriYenile(b); }
    return;
  }
  const grup = el.closest('[data-grup]');
  if (grup) {
    $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === el));
    if (grup.dataset.grup === 'yon') {
      yon = el.dataset.v;
      $('[data-ekran]', kok).classList.toggle('dikey', yon === 'portrait');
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
    }, (() => { const n = store.db.playlists.filter(p => (p.items || []).some(i => i.refId === b.id)).length; return n ? 'Pano silinsin mi? ' + n + ' akıştan da çıkar.' : 'Pano silinsin mi?'; })());
  }
}
