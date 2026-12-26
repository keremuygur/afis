// Menü: tek kaynak. Bir fiyat burada değişir, bütün panolarda değişir.
import { $, $$, P, esc, api, store, ikon, bildir, kaydetSonra, ikiKez, uid, kucukUrl, kucukHtml } from './ortak.js';

let kok = null;
let arama = '';
const acikKat = new Set();    // ayarları açık kategoriler
const acikEtiket = new Set();
const acikDetay = new Set();  // telefonda ayrıntısı açık ürünler
let acikFoto = null;
let yeniEtiket = null;        // { u: ürün, ad: yazılan } — yeni etiket kutusu açık
let etiketDuzen = null;       // etiketleri düzenlenen ürünün kimliği

const katalog = () => store.db.catalog;
const ozelEtiketler = () => katalog().tags || [];
const etiketAdi = k => P.tags[k] || (ozelEtiketler().find(e => e.id === k) || {}).name;
const etiketAnahtar = s => s.trim().toLocaleLowerCase('tr');

export function ciz(main) {
  kok = main;
  tamCiz();
}
export function guncelle(yumusak) { if (!yumusak) koruyarakCiz(); }

function kaydet() {
  kaydetSonra('katalog', () => api.put('/api/catalog', katalog()), 500);
}

// Kaydırma yerini ve odağı koruyarak yeniden çiz
function koruyarakCiz() {
  const y = window.scrollY, a = document.activeElement;
  let iz = null;
  if (a && a !== kok && kok.contains(a)) {
    const u = a.closest('[data-u]'), c = a.closest('[data-c]');
    const oz = ['data-act', 'data-f', 'data-k', 'data-e'].find(n => a.hasAttribute(n));
    if (oz && c) iz = `[data-c="${CSS.escape(c.dataset.c)}"] ${u ? `[data-u="${CSS.escape(u.dataset.u)}"] ` : ''}[${oz}="${a.getAttribute(oz)}"]${a.dataset.n ? `[data-n="${a.dataset.n}"]` : ''}${a.dataset.tag ? `[data-tag="${CSS.escape(a.dataset.tag)}"]` : ''}`;
  }
  tamCiz();
  window.scrollTo(0, y);
  const el = iz && $(iz, kok);
  if (el) el.focus({ preventScroll: true });
}

function tamCiz() {
  const cats = katalog().categories;
  kok.innerHTML = `<div class="sayfa">
    <header class="ust"><h1>Menü</h1><span class="kayit" data-kayit>Kaydedildi</span><span class="bosluk"></span>
      ${cats.length ? `<button type="button" class="btn btn-ana" data-act="kat-ekle">${ikon('arti')}Kategori ekle</button>` : ''}</header>
    ${cats.length ? `${store.db.settings.sample ? '<p class="bilgi">Bunlar örnek ürün ve fiyatlar. Kendinizinkilerle değiştirin ya da hepsini <a href="#/ayarlar">Kurulum</a> sayfasından silin.</p>' : ''}
      <div class="menu-arac"><input type="search" data-ara placeholder="Ürün ara" value="${esc(arama)}" aria-label="Ürün ara">
        <nav class="atlamalar" aria-label="Kategoriler">${cats.map(c => `<button type="button" data-git="${esc(c.id)}">${esc(c.name)}</button>`).join('')}</nav></div>
      <div data-kategoriler>${cats.map(kategoriHtml).join('')}</div><p class="soluk" data-yok hidden></p>`
    : `<div class="bos-durum"><h2>Menünüz boş</h2><p>Önce bir kategori ekleyin (Kahveler, Ana yemekler, Kokteyller), sonra ürünleri ve fiyatlarını yazın. Panolar fiyatları buradan alır.</p><button type="button" class="btn btn-ana" data-act="kat-ekle">${ikon('arti')}İlk kategoriyi ekle</button></div>`}</div>`;
  kok.oninput = girdi;
  kok.onchange = girdi;
  kok.onclick = tikla;
  kok.onsubmit = e => { if (e.target.matches('[data-etiket-form]')) { e.preventDefault(); etiketEkle(e.target); } };
  kok.onkeydown = e => { if (e.key === 'Escape' && e.target.matches('[data-e="yeni"]')) { const { u } = bul(e.target); yeniEtiket = null; koruyarakCiz(); odakla(u, '[data-act="etiket-yeni"]'); } };
  if (cats.length) filtrele();
}

function kategoriHtml(c, ci) {
  const cats = katalog().categories, boylar = (c.priceLabels || []).filter(Boolean), n = Math.max(1, boylar.length), acik = acikKat.has(c.id);
  return `<section class="kategori" data-c="${esc(c.id)}">
    <header class="kategori-bas"><input class="kat-ad sade-giris" data-k="name" value="${esc(c.name)}" aria-label="Kategori adı">
      <span class="kat-not">${esc(c.note || '')}</span><span class="bosluk"></span>
      <button type="button" class="btn btn-sade btn-kucuk" data-act="kat-ayar" aria-expanded="${acik}">Kategori ayarları</button></header>
    ${acik ? `<div class="kat-ayar">
      <label class="alan"><span>Not</span><input data-k="note" value="${esc(c.note || '')}" placeholder="Her gün 08:00–12:00"></label>
      <label class="alan"><span>Fiyat boyları</span><input data-k="priceLabels" value="${esc((c.priceLabels || []).join(', '))}" placeholder="Küçük, Büyük"></label>
      <div class="dugmeler"><button type="button" class="btn btn-ikon" data-act="kat-yukari" aria-label="Kategoriyi yukarı taşı" title="Yukarı taşı" ${ci === 0 ? 'disabled' : ''}>${ikon('yukari')}</button><button type="button" class="btn btn-ikon" data-act="kat-asagi" aria-label="Kategoriyi aşağı taşı" title="Aşağı taşı" ${ci === cats.length - 1 ? 'disabled' : ''}>${ikon('asagi')}</button>
        <button type="button" class="btn btn-sil" data-act="kat-sil">Kategoriyi sil</button></div>
    </div>` : ''}
    <div class="urunler ${n > 2 ? 'cok-boy' : ''}" style="--n:${n}">
      ${c.items.length ? `<div class="urun-bas" aria-hidden="true"><i></i><i></i><span>Ürün</span><span>Açıklama</span><div class="u-fiyatlar">${(boylar.length ? boylar : ['Fiyat']).map(x => `<span>${esc(x)}</span>`).join('')}</div></div>` : ''}
      ${c.items.map((u, ui) => urunHtml(c, u, ui, n)).join('')}</div>
    <button type="button" class="btn btn-kucuk" data-act="urun-ekle">${ikon('arti')}Ürün ekle</button>
  </section>`;
}

const etiketYazi = u => (u.tags || []).map(etiketAdi).filter(Boolean).join(', ');
const etiketIci = u => `<span>${esc(etiketYazi(u) || 'Etiket')}</span>`;

function urunHtml(c, u, ui, n) {
  const labels = (c.priceLabels || []).filter(Boolean);
  const cur = store.db.settings.currency || '';
  const foto = u.imageId && store.media(u.imageId);
  const prices = u.prices || [], ad = esc(u.name || 'Ürün'), detay = acikDetay.has(u.id);
  let fiyat = '';
  for (let i = 0; i < n; i++) {
    fiyat += `<label data-cur="${esc(cur)}">${n > 1 ? `<small>${esc(labels[i] || '')}</small>` : ''}<input class="sade-giris" data-f="price" data-n="${i}" inputmode="decimal" value="${esc(prices[i] || '')}" placeholder="0" aria-label="${ad} fiyatı${labels[i] ? ' ' + esc(labels[i]) : ''}"></label>`;
  }
  return `<div class="urun ${n > 1 ? 'coklu' : ''} ${detay ? 'acik' : ''} ${u.soldOut ? 'tukendi' : ''} ${u.hidden ? 'gizli' : ''}" data-u="${esc(u.id)}">
    <div class="u-sira"><button type="button" data-act="u-yukari" aria-label="${ad} yukarı" ${ui === 0 ? 'disabled' : ''}>${ikon('yukari')}</button><button type="button" data-act="u-asagi" aria-label="${ad} aşağı" ${ui === c.items.length - 1 ? 'disabled' : ''}>${ikon('asagi')}</button></div>
    <button type="button" class="u-foto" data-act="foto" aria-label="${ad} fotoğrafı" title="Fotoğraf" aria-expanded="${acikFoto === u.id}" ${foto ? `style="background-image:url('${kucukUrl(foto)}')"` : ''}>${foto ? '' : ikon('foto')}</button>
    <input class="u-ad sade-giris" data-f="name" value="${esc(u.name)}" placeholder="Ürün adı" aria-label="Ürün adı">
    <input class="u-desc sade-giris" data-f="desc" value="${esc(u.desc || '')}" placeholder="Açıklama" aria-label="${ad} açıklaması">
    <div class="u-fiyatlar">${fiyat}</div>
    <div class="u-durum-sar">
      <button type="button" class="btn ${etiketYazi(u) ? '' : 'btn-sade'} etiket-dugme" data-act="etiket" aria-expanded="${acikEtiket.has(u.id)}" title="Etiketler">${etiketIci(u)}</button>
      <button type="button" class="btn btn-sade tukendi-dugme" data-act="tukendi" aria-pressed="${!!u.soldOut}">Tükendi</button>
      <button type="button" class="btn btn-sade btn-ikon" data-act="gizle" aria-pressed="${!!u.hidden}" aria-label="${ad} panolarda gizli" title="${u.hidden ? 'Panolarda görünmüyor. Göstermek için basın.' : 'Panolarda gizle'}">${ikon(u.hidden ? 'karart' : 'tani')}</button>
    </div>
    <button type="button" class="btn btn-sade btn-ikon btn-sil" data-act="u-sil" aria-label="${ad} ürününü sil" title="Sil">${ikon('sil')}</button>
    <button type="button" class="btn btn-sade btn-ikon u-ac" data-act="detay" aria-expanded="${detay}" aria-label="${ad} ayrıntıları">${ikon(detay ? 'yukari' : 'asagi')}</button>
    ${acikEtiket.has(u.id) ? etiketSecici(u) : ''}
    ${acikFoto === u.id ? fotoSecici(u) : ''}
  </div>`;
}

function etiketSecici(u) {
  const ozel = ozelEtiketler();
  if (etiketDuzen === u.id && ozel.length) {
    return `<div class="urun-ek"><div class="etiket-duzen">${ozel.map(e => `<div><input data-e="ad" data-tag="${esc(e.id)}" value="${esc(e.name)}" maxlength="24" aria-label="Etiketin adı"><button type="button" class="btn btn-sade btn-sil" data-act="etiket-sil" data-tag="${esc(e.id)}">Sil</button></div>`).join('')}</div>
      <button type="button" class="btn" data-act="etiket-duzen">Bitti</button></div>`;
  }
  const dugme = (k, ad) => `<button type="button" data-act="tag" data-tag="${esc(k)}" aria-pressed="${(u.tags || []).includes(k)}">${esc(ad)}</button>`;
  return `<div class="urun-ek"><div class="etiketler">${Object.entries(P.tags).map(([k, ad]) => dugme(k, ad)).join('')}${ozel.map(e => dugme(e.id, e.name)).join('')}
      ${yeniEtiket && yeniEtiket.u === u.id ? '' : '<button type="button" class="etiket-ekle" data-act="etiket-yeni">' + ikon('arti') + 'Yeni etiket</button>'}
      ${ozel.length ? '<button type="button" class="etiket-ekle" data-act="etiket-duzen">Kendi etiketlerimi düzenle</button>' : ''}</div>
    ${yeniEtiket && yeniEtiket.u === u.id ? `<form class="etiket-form" data-etiket-form novalidate><input data-e="yeni" value="${esc(yeniEtiket.ad)}" maxlength="24" placeholder="Ev yapımı" aria-label="Yeni etiketin adı" autocomplete="off" enterkeyhint="done"><button type="submit" class="btn btn-ana">Ekle</button><button type="button" class="btn btn-sade" data-act="etiket-vazgec">Vazgeç</button></form>` : ''}</div>`;
}

function odakla(u, secici) {
  const el = u && $(`[data-u="${CSS.escape(u.id)}"] ${secici}`, kok);
  if (el) el.focus();
}

// Yeni etiketi kaydeder ve bu üründe seçer. Aynı adda etiket varsa ikincisini açmaz, onu seçer.
function etiketEkle(form) {
  const { u } = bul(form), ad = $('input', form).value.trim().replace(/\s+/g, ' ');
  if (!u) return;
  if (!ad) { $('input', form).focus(); return; }
  const ayni = [...Object.entries(P.tags), ...ozelEtiketler().map(e => [e.id, e.name])].find(([, x]) => etiketAnahtar(x) === etiketAnahtar(ad));
  const id = ayni ? ayni[0] : 'e-' + uid();
  if (!ayni) katalog().tags = [...ozelEtiketler(), { id, name: ad }];
  if (!(u.tags || []).includes(id)) u.tags = [...(u.tags || []), id];
  yeniEtiket = null;
  kaydet(); koruyarakCiz();
  odakla(u, '[data-act="etiket-yeni"]');
  bildir(ayni ? '“' + ayni[1] + '” zaten vardı, bu üründe seçildi' : '“' + ad + '” etiketi eklendi');
}

function etiketAdiDegis(t) {
  const e = ozelEtiketler().find(x => x.id === t.dataset.tag), ad = t.value.trim().replace(/\s+/g, ' ');
  if (!e || ad === e.name) { if (e) t.value = e.name; return; }
  const cakisan = Object.values(P.tags).concat(ozelEtiketler().filter(x => x !== e).map(x => x.name)).some(x => etiketAnahtar(x) === etiketAnahtar(ad));
  if (!ad || cakisan) { t.value = e.name; if (cakisan) bildir('Bu adda bir etiket zaten var', true); return; }
  e.name = ad;
  t.value = ad;
  kaydet();
  for (const c of katalog().categories) for (const u of c.items) if ((u.tags || []).includes(e.id)) {
    const b = $(`[data-u="${CSS.escape(u.id)}"] .etiket-dugme`, kok);
    if (b) b.innerHTML = etiketIci(u);
  }
}

function fotoSecici(u) {
  const fotolar = store.db.media.filter(m => m.type === 'image' && m.id !== store.db.settings.logoId);
  return `<div class="urun-ek">
    ${fotolar.length ? `<div class="kutular">${fotolar.map(m => `<button type="button" class="kutu" data-act="foto-sec" data-m="${esc(m.id)}" aria-pressed="${u.imageId === m.id}"><span class="kutu-kare">${kucukHtml(m)}</span><b>${esc(m.name)}</b></button>`).join('')}</div>` : '<p class="soluk">Henüz fotoğraf yok. Ürün fotoğraflarını <a href="#/medya">Medya</a> sayfasından yükleyin.</p>'}
    <div class="dugmeler">${u.imageId ? '<button type="button" class="btn" data-act="foto-kaldir">Fotoğrafı kaldır</button>' : ''}<button type="button" class="btn btn-sade" data-act="foto">Kapat</button></div>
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
  if (t.dataset.e === 'yeni') { if (yeniEtiket) yeniEtiket.ad = t.value; return; }
  if (t.dataset.e === 'ad') { if (e.type === 'change') etiketAdiDegis(t); return; }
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
    if (t.dataset.k === 'note') $('.kat-not', t.closest('[data-c]')).textContent = t.value;
    if (t.dataset.k === 'name') $(`[data-git="${CSS.escape(c.id)}"]`, kok).textContent = t.value;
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

  if (b.dataset.git) {
    const hedef = $(`[data-c="${CSS.escape(b.dataset.git)}"]`, kok);
    hedef.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return;
  }
  if (act === 'kat-ekle') {
    const yeni = { id: uid(), name: 'Yeni kategori', note: '', priceLabels: [], items: [{ id: uid(), name: '', desc: '', prices: [''], tags: [], imageId: null, soldOut: false, hidden: false }] };
    cats.push(yeni);
    arama = '';
    kaydet();
    tamCiz();
    const inp = $(`[data-c="${yeni.id}"] .kat-ad`, kok);
    inp.scrollIntoView({ block: 'center', behavior: 'smooth' });
    inp.focus(); inp.select();
    return;
  }
  if (!c) return;
  const ci = cats.indexOf(c);
  if (act === 'kat-ayar') { if (acikKat.has(c.id)) acikKat.delete(c.id); else acikKat.add(c.id); koruyarakCiz(); return; }
  if (act === 'kat-yukari' || act === 'kat-asagi') {
    const j = act === 'kat-yukari' ? ci - 1 : ci + 1;
    if (j < 0 || j >= cats.length) return;
    cats.splice(ci, 1); cats.splice(j, 0, c);
    kaydet(); koruyarakCiz();
    return;
  }
  if (act === 'kat-sil') {
    ikiKez(b, () => { cats.splice(ci, 1); kaydet(); koruyarakCiz(); bildir('Kategori silindi'); }, c.items.length ? 'Kategori ve içindeki ' + c.items.length + ' ürün silinsin mi?' : 'Kategori silinsin mi?');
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
    return;
  }
  if (act === 'tukendi') {
    u.soldOut = !u.soldOut;
    b.setAttribute('aria-pressed', u.soldOut);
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
  if (act === 'detay') { if (acikDetay.has(u.id)) acikDetay.delete(u.id); else acikDetay.add(u.id); koruyarakCiz(); return; }
  if (act === 'etiket') {
    if (acikEtiket.has(u.id)) acikEtiket.delete(u.id); else acikEtiket.add(u.id);
    if (yeniEtiket && yeniEtiket.u === u.id) yeniEtiket = null;
    if (etiketDuzen === u.id) etiketDuzen = null;
    koruyarakCiz();
    return;
  }
  if (act === 'etiket-yeni') { yeniEtiket = { u: u.id, ad: '' }; koruyarakCiz(); odakla(u, '[data-e="yeni"]'); return; }
  if (act === 'etiket-vazgec') { yeniEtiket = null; koruyarakCiz(); odakla(u, '[data-act="etiket-yeni"]'); return; }
  if (act === 'etiket-duzen') { etiketDuzen = etiketDuzen === u.id ? null : u.id; yeniEtiket = null; koruyarakCiz(); odakla(u, etiketDuzen ? '[data-e="ad"]' : '[data-act="etiket-duzen"]'); return; }
  if (act === 'etiket-sil') {
    const k = b.dataset.tag, n = cats.reduce((s, x) => s + x.items.filter(i => (i.tags || []).includes(k)).length, 0);
    ikiKez(b, () => {
      katalog().tags = ozelEtiketler().filter(x => x.id !== k);
      for (const x of cats) for (const i of x.items) if ((i.tags || []).includes(k)) i.tags = i.tags.filter(y => y !== k);
      if (!ozelEtiketler().length) etiketDuzen = null;
      kaydet(); koruyarakCiz(); bildir('Etiket silindi');
    }, n ? n + ' üründen de kalksın mı?' : 'Etiket silinsin mi?');
    return;
  }
  if (act === 'tag') {
    const k = b.dataset.tag;
    u.tags = (u.tags || []).includes(k) ? u.tags.filter(x => x !== k) : [...(u.tags || []), k];
    b.setAttribute('aria-pressed', u.tags.includes(k));
    const eb = $('.etiket-dugme', ue);
    eb.innerHTML = etiketIci(u);
    eb.classList.toggle('btn-sade', !etiketYazi(u));
    kaydet();
    return;
  }
  if (act === 'foto') { acikFoto = acikFoto === u.id ? null : u.id; koruyarakCiz(); return; }
  if (act === 'foto-sec') { u.imageId = b.dataset.m; acikFoto = null; kaydet(); koruyarakCiz(); return; }
  if (act === 'foto-kaldir') { u.imageId = null; acikFoto = null; kaydet(); koruyarakCiz(); return; }
  if (act === 'u-sil') {
    ikiKez(b, () => { c.items.splice(ui, 1); kaydet(); koruyarakCiz(); }, (u.name || 'Ürün') + ' silinsin mi?');
  }
}

function filtrele() {
  const q = arama.trim().toLocaleLowerCase('tr');
  let bulunan = 0;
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
    if (!ce.hidden) bulunan++;
  }
  const yok = $('[data-yok]', kok);
  yok.hidden = !!bulunan;
  yok.textContent = bulunan ? '' : '“' + arama.trim() + '” menüde yok.';
}
