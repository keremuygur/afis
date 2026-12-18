// Menü ve fiyatlar: tek kaynak. Bir fiyat burada değişir, bütün panolarda değişir.
import { $, $$, P, esc, api, store, ikon, bildir, kaydetSonra, ikiKez, uid } from './ortak.js';

let kok = null;
let arama = '';
const acikEtiket = new Set();
let acikFoto = null;

const katalog = () => store.db.catalog;

export function ciz(main) {
  kok = main;
  tamCiz();
}
export function guncelle(yumusak) { if (!yumusak) koruyarakCiz(); }

function kaydet() {
  kaydetSonra('katalog', () => api.put('/api/catalog', katalog()), 500);
}

function koruyarakCiz() {
  const y = window.scrollY;
  tamCiz();
  window.scrollTo(0, y);
}

function tamCiz() {
  const cats = katalog().categories;
  kok.innerHTML = `
    <div class="bas"><h1>Menü ve fiyatlar</h1><span class="bosluk"></span><span class="kayit" data-kayit>Kaydedildi</span></div>
    ${store.db.settings.sample ? `<p class="bilgi" style="margin-bottom:18px">Örnek menü yüklü; ürünler ve fiyatlar örnektir. Kendi ürünlerinizle değiştirin ya da <a href="#/ayarlar">Kurulum</a> bölümünden örnekleri tek seferde temizleyin.</p>` : ''}
    <div class="menu-arac">
      <input type="search" data-ara placeholder="Ürün ara: latte, burger…" value="${esc(arama)}" aria-label="Ürün ara">
      <span class="bosluk" style="flex:1"></span>
      <button class="btn" data-act="kat-ekle">${ikon('arti')}Kategori ekle</button>
    </div>
    <div data-kategoriler>${cats.map(kategoriHtml).join('')}</div>
    ${!cats.length ? `<section class="fis bos-durum"><h2>Menünüz boş</h2><p>Önce bir kategori ekleyin (Kahveler, Ana yemekler, Kokteyller…), sonra içine ürünleri ve fiyatlarını yazın. Panolar fiyatları buradan alır.</p><button class="btn btn-ana" data-act="kat-ekle">${ikon('arti')}İlk kategoriyi ekle</button></section>` : ''}`;
  kok.oninput = girdi;
  kok.onchange = girdi;
  kok.onclick = tikla;
  filtrele();
}

function kategoriHtml(c, ci) {
  const cats = katalog().categories;
  const n = Math.max(1, (c.priceLabels || []).filter(Boolean).length);
  return `<section class="fis kategori" data-c="${esc(c.id)}">
    <div class="fis-bas">
      <input class="kat-ad" data-k="name" value="${esc(c.name)}" aria-label="Kategori adı">
      <span class="fis-no">${c.items.length} ürün</span>
      <span class="bosluk"></span>
      <button class="btn btn-sade btn-kucuk btn-ikon" data-act="kat-yukari" aria-label="Kategoriyi yukarı taşı" ${ci === 0 ? 'disabled' : ''}>${ikon('yukari')}</button>
      <button class="btn btn-sade btn-kucuk btn-ikon" data-act="kat-asagi" aria-label="Kategoriyi aşağı taşı" ${ci === cats.length - 1 ? 'disabled' : ''}>${ikon('asagi')}</button>
    </div>
    <div class="kat-ayar">
      <label class="alan"><span>Kategori notu</span><input data-k="note" value="${esc(c.note || '')}" placeholder="Her gün 08:00 – 12:00"></label>
      <label class="alan"><span>Fiyat boyları (virgülle)</span><input data-k="priceLabels" value="${esc((c.priceLabels || []).join(', '))}" placeholder="Tek fiyat için boş bırakın · Küçük, Büyük"></label>
    </div>
    <div class="urunler">${c.items.map((u, ui) => urunHtml(c, u, ui, n)).join('')}</div>
    <div class="satir" style="margin-top:12px;align-items:center">
      <button class="btn btn-kucuk" data-act="urun-ekle">${ikon('arti')}Ürün ekle</button>
      <span style="flex:1"></span>
      <button class="btn btn-sil btn-kucuk" data-act="kat-sil">${ikon('sil')}Kategoriyi sil</button>
    </div>
  </section>`;
}

function urunHtml(c, u, ui, n) {
  const labels = (c.priceLabels || []).filter(Boolean);
  const cur = store.db.settings.currency || '';
  const foto = u.imageId && store.media(u.imageId);
  const prices = u.prices || [];
  let fiyat = '';
  for (let i = 0; i < n; i++) {
    fiyat += `<label data-cur="${esc(cur)}">${n > 1 ? `<small>${esc(labels[i] || '')}</small>` : ''}<input data-f="price" data-n="${i}" inputmode="decimal" value="${esc(prices[i] || '')}" aria-label="${esc(u.name || 'Ürün')} fiyatı${labels[i] ? ' ' + esc(labels[i]) : ''}"></label>`;
  }
  return `<div class="urun ${u.soldOut ? 'tukendi' : ''} ${u.hidden ? 'gizli' : ''}" data-u="${esc(u.id)}">
    <div class="u-sira"><button data-act="u-yukari" aria-label="Yukarı" ${ui === 0 ? 'disabled' : ''}>${ikon('yukari')}</button><button data-act="u-asagi" aria-label="Aşağı" ${ui === c.items.length - 1 ? 'disabled' : ''}>${ikon('asagi')}</button></div>
    <input class="u-ad" data-f="name" value="${esc(u.name)}" placeholder="Ürün adı" aria-label="Ürün adı">
    <input class="u-desc" data-f="desc" value="${esc(u.desc || '')}" placeholder="Kısa açıklama" aria-label="Açıklama">
    <div class="u-fiyatlar">${fiyat}</div>
    <button class="u-foto ${foto ? 'var' : ''}" data-act="foto" aria-label="Ürün fotoğrafı" style="${foto ? `background-image:url('/medya/${encodeURIComponent(foto.file)}')` : ''}">${foto ? '' : ikon('foto')}</button>
    <div class="u-durum-sar">
      <button class="btn btn-kucuk etiket-dugme" data-act="etiket" aria-expanded="${acikEtiket.has(u.id)}">Etiket${u.tags && u.tags.length ? ` <span class="mono">${u.tags.length}</span>` : ''}</button>
      <button class="btn btn-kucuk tukendi-dugme" data-act="tukendi" aria-pressed="${!!u.soldOut}"><span>${u.soldOut ? 'TÜKENDİ' : 'Tükendi'}</span></button>
      <button class="btn btn-sade btn-kucuk btn-ikon" data-act="gizle" aria-pressed="${!!u.hidden}" aria-label="${u.hidden ? 'Panolarda göster' : 'Panolarda gizle'}" title="${u.hidden ? 'Gizli: panolarda görünmüyor' : 'Panolarda gizle'}">${ikon(u.hidden ? 'karart' : 'tani')}</button>
    </div>
    <button class="btn btn-sade btn-kucuk btn-ikon" data-act="u-sil" aria-label="Ürünü sil">${ikon('sil')}</button>
    ${acikEtiket.has(u.id) ? `<div class="etiketler-ac">${Object.entries(P.tags).map(([k, ad]) => `<button data-act="tag" data-tag="${k}" aria-pressed="${(u.tags || []).includes(k)}">${ad}</button>`).join('')}</div>` : ''}
    ${acikFoto === u.id ? fotoSecici(u) : ''}
  </div>`;
}

function fotoSecici(u) {
  const fotolar = store.db.media.filter(m => m.type === 'image');
  return `<div class="etiketler-ac" style="display:block">
    ${fotolar.length ? `<div class="secici-izgara" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr));max-height:260px">${fotolar.map(m => `<button class="secici-oge" data-act="foto-sec" data-m="${esc(m.id)}" aria-pressed="${u.imageId === m.id}" style="${u.imageId === m.id ? 'border-color:var(--murekkep)' : ''}"><div class="bilet-kare"><img src="/medya/${encodeURIComponent(m.file)}" alt="" loading="lazy"></div><span>${esc(m.name)}</span></button>`).join('')}</div>` : '<p class="bilgi">Önce <a href="#/medya">Fotoğraf ve video</a> bölümünden ürün fotoğrafı yükleyin.</p>'}
    <div class="satir" style="margin-top:8px">${u.imageId ? `<button class="btn btn-kucuk" data-act="foto-kaldir">Fotoğrafı kaldır</button>` : ''}<button class="btn btn-sade btn-kucuk" data-act="foto">Kapat</button></div>
  </div>`;
}

function bul(el) {
  const ce = el.closest('[data-c]');
  const c = ce && katalog().categories.find(x => x.id === ce.dataset.c);
  const ue = el.closest('[data-u]');
  const u = c && ue && c.items.find(x => x.id === ue.dataset.u);
  return { c, u, ce, ue };
}

function girdi(e) {
  const t = e.target;
  if (t.matches('[data-ara]')) { arama = t.value; filtrele(); return; }
  const { c, u, ue } = bul(t);
  if (!c) return;
  if (t.dataset.k) {
    if (t.dataset.k === 'priceLabels') {
      if (e.type !== 'change') return;
      const eski = (c.priceLabels || []).filter(Boolean).length;
      c.priceLabels = t.value.split(',').map(s => s.trim()).filter(Boolean);
      kaydet();
      if (Math.max(1, eski) !== Math.max(1, c.priceLabels.length) || eski) koruyarakCiz();
      return;
    }
    c[t.dataset.k] = t.value;
    kaydet();
    return;
  }
  if (!u) return;
  if (t.dataset.f === 'price') {
    u.prices = u.prices || [];
    u.prices[+t.dataset.n] = t.value.trim();
  } else if (t.dataset.f) {
    u[t.dataset.f] = t.value;
  }
  kaydet();
}

function tikla(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const act = b.dataset.act;
  const cats = katalog().categories;
  const { c, u, ue } = bul(b);

  if (act === 'kat-ekle') {
    const yeni = { id: uid(), name: 'Yeni kategori', note: '', priceLabels: [], items: [{ id: uid(), name: '', desc: '', prices: [''], tags: [], imageId: null, soldOut: false, hidden: false }] };
    cats.push(yeni);
    kaydet();
    tamCiz();
    const inp = $(`[data-c="${yeni.id}"] .kat-ad`, kok);
    inp.scrollIntoView({ block: 'center', behavior: 'smooth' });
    inp.focus(); inp.select();
    return;
  }
  if (!c) return;
  const ci = cats.indexOf(c);
  if (act === 'kat-yukari' || act === 'kat-asagi') {
    const j = act === 'kat-yukari' ? ci - 1 : ci + 1;
    if (j < 0 || j >= cats.length) return;
    cats.splice(ci, 1); cats.splice(j, 0, c);
    kaydet(); koruyarakCiz();
    return;
  }
  if (act === 'kat-sil') {
    ikiKez(b, () => { cats.splice(ci, 1); kaydet(); koruyarakCiz(); bildir('Kategori silindi'); }, c.items.length ? 'İçindeki ' + c.items.length + ' ürünle silinsin mi?' : 'Emin misiniz?');
    return;
  }
  if (act === 'urun-ekle') {
    const yeni = { id: uid(), name: '', desc: '', prices: [], tags: [], imageId: null, soldOut: false, hidden: false };
    c.items.push(yeni);
    kaydet(); koruyarakCiz();
    const inp = $(`[data-u="${yeni.id}"] .u-ad`, kok);
    inp.focus();
    return;
  }
  if (!u) return;
  const ui = c.items.indexOf(u);
  if (act === 'u-yukari' || act === 'u-asagi') {
    const j = act === 'u-yukari' ? ui - 1 : ui + 1;
    if (j < 0 || j >= c.items.length) return;
    c.items.splice(ui, 1); c.items.splice(j, 0, u);
    kaydet(); koruyarakCiz();
    const btn = $(`[data-u="${u.id}"] [data-act="${act}"]`, kok);
    if (btn && !btn.disabled) btn.focus();
    return;
  }
  if (act === 'tukendi') {
    u.soldOut = !u.soldOut;
    b.setAttribute('aria-pressed', u.soldOut);
    $('span', b).textContent = u.soldOut ? 'TÜKENDİ' : 'Tükendi';
    ue.classList.toggle('tukendi', u.soldOut);
    kaydet();
    bildir(u.soldOut ? (u.name || 'Ürün') + ' tükendi olarak işaretlendi' : (u.name || 'Ürün') + ' yeniden satışta');
    return;
  }
  if (act === 'gizle') {
    u.hidden = !u.hidden;
    kaydet(); koruyarakCiz();
    return;
  }
  if (act === 'etiket') {
    if (acikEtiket.has(u.id)) acikEtiket.delete(u.id); else acikEtiket.add(u.id);
    koruyarakCiz();
    return;
  }
  if (act === 'tag') {
    const k = b.dataset.tag;
    u.tags = (u.tags || []).includes(k) ? u.tags.filter(x => x !== k) : [...(u.tags || []), k];
    b.setAttribute('aria-pressed', u.tags.includes(k));
    const eb = $('.etiket-dugme', ue);
    eb.innerHTML = 'Etiket' + (u.tags.length ? ` <span class="mono">${u.tags.length}</span>` : '');
    kaydet();
    return;
  }
  if (act === 'foto') { acikFoto = acikFoto === u.id ? null : u.id; koruyarakCiz(); return; }
  if (act === 'foto-sec') { u.imageId = b.dataset.m; acikFoto = null; kaydet(); koruyarakCiz(); return; }
  if (act === 'foto-kaldir') { u.imageId = null; acikFoto = null; kaydet(); koruyarakCiz(); return; }
  if (act === 'u-sil') {
    ikiKez(b, () => { c.items.splice(ui, 1); kaydet(); koruyarakCiz(); }, 'Sil?');
  }
}

function filtrele() {
  const q = arama.trim().toLocaleLowerCase('tr');
  for (const ce of $$('[data-c]', kok)) {
    let gorunen = 0;
    for (const ue of $$('[data-u]', ce)) {
      const ad = $('.u-ad', ue).value.toLocaleLowerCase('tr') + ' ' + $('.u-desc', ue).value.toLocaleLowerCase('tr');
      const ok = !q || ad.includes(q);
      ue.hidden = !ok;
      if (ok) gorunen++;
    }
    const katAd = $('.kat-ad', ce).value.toLocaleLowerCase('tr');
    ce.hidden = !!q && !gorunen && !katAd.includes(q);
    if (q && katAd.includes(q)) $$('[data-u]', ce).forEach(x => { x.hidden = false; });
  }
}
