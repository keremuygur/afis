// Medya: yükleme, adlandırma, akışa ekleme.
import { $, $$, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, sure, boyut, ikiKez, uid, kucukHtml } from './ortak.js';
import * as studyo from './studyo.js';

let kok = null;
let filtre = 'hepsi';
let secili = null;
const yuklemeler = new Map();

// #/medya  #/medya/<id> (ayrıntı paneli)  #/medya/duzenle/<id>[/panolar/<pano>] (dosyayı stüdyoda açar)
export function ciz(main, args = []) {
  if (args[0] === 'duzenle') {
    kok = null;
    const panoya = args[2] === 'panolar' && args[3];
    studyo.ac(main, { medyaId: args[1], donus: panoya ? '#/panolar/' + encodeURIComponent(args[3]) : '#/medya' });
    return;
  }
  kok = main; secili = args[0] || null; tamCiz();
}
export function gez(args) {
  if (!kok || args[0] === 'duzenle') return false;
  secili = args[0] || null;
  secimCiz();
  if (secili) $('[data-denetim] h2', kok)?.focus({ preventScroll: true });
  return true;
}
export function guncelle(yumusak) { if (studyo.aktifMi() || !kok || yumusak) return; gridCiz(); secimCiz(); }
export function kapat() {
  studyo.kapat();
  if (kok) kok.ondragenter = kok.ondragover = kok.ondragleave = kok.ondrop = kok.onkeydown = null;
  kok = null;
}

function tamCiz() {
  kok.innerHTML = `<div class="uc genis" data-medya>
    <section class="tam">
      <header class="ust"><h1>Medya</h1>
        <div class="parca ust-suz" role="group" aria-label="Tür" data-filtre>${[['hepsi', 'Hepsi'], ['image', 'Fotoğraf'], ['video', 'Video']].map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${filtre === v}">${a}</button>`).join('')}</div>
        <span class="bosluk"></span><span class="soluk kucuk mono" data-toplam></span>
        <label class="btn btn-ana">${ikon('yukle')}Dosya yükle<input type="file" multiple accept="${KABUL}" hidden data-dosya></label></header>
      <div class="yuklemeler" data-yuklemeler></div>
      <div data-grid></div>
    </section>
    <aside class="denetim" data-denetim hidden aria-label="Dosya"></aside>
    <div class="birakma" aria-hidden="true">Yüklemek için bırakın</div></div>`;
  $('[data-dosya]', kok).onchange = e => { yukle([...e.target.files]); e.target.value = ''; };
  // Dosya, sayfanın neresine bırakılırsa bırakılsın yüklenir
  const alan = $('[data-medya]', kok), dosyaMi = e => [...(e.dataTransfer ? e.dataTransfer.types : [])].includes('Files');
  let derinlik = 0;
  kok.ondragenter = e => { if (!dosyaMi(e)) return; e.preventDefault(); derinlik++; alan.classList.add('uzerinde'); };
  kok.ondragover = e => { if (dosyaMi(e)) e.preventDefault(); };
  kok.ondragleave = e => { if (dosyaMi(e) && --derinlik <= 0) { derinlik = 0; alan.classList.remove('uzerinde'); } };
  kok.ondrop = e => { if (!dosyaMi(e)) return; e.preventDefault(); derinlik = 0; alan.classList.remove('uzerinde'); yukle([...e.dataTransfer.files]); };
  kok.onkeydown = e => { if (e.key === 'Escape' && secili) location.hash = '#/medya'; };
  kok.onclick = tikla;
  kok.oninput = e => {
    if (e.target.dataset.ad == null) return;
    const m = store.media(secili);
    m.name = e.target.value;
    const ad = $(`[data-m="${CSS.escape(m.id)}"] b`, kok); if (ad) ad.textContent = m.name;
    kaydetSonra('medya-' + m.id, () => api.put('/api/media/' + m.id, { name: m.name }));
  };
  kok.onchange = e => { if (e.target.matches('[data-akisa]')) akisaEkle(e.target); };
  yuklemeCiz();
  gridCiz();
  secimCiz();
}

function turYazi(m) {
  if (m.tasarimId && store.design(m.tasarimId)) return 'Tasarım';
  return m.type === 'video' ? 'Video' : m.id === store.db.settings.logoId ? 'Logo' : 'Fotoğraf';
}

function gridCiz() {
  const box = kok && $('[data-grid]', kok);
  if (!box) return;
  const hepsi = store.db.media, list = hepsi.filter(m => filtre === 'hepsi' || m.type === filtre);
  $('[data-toplam]', kok).textContent = hepsi.length ? hepsi.length + ' dosya, ' + boyut(hepsi.reduce((n, m) => n + (m.size || 0), 0)) : '';
  if (!list.length) {
    box.innerHTML = hepsi.length ? `<p class="soluk">${filtre === 'video' ? 'Henüz video yok.' : 'Henüz fotoğraf yok.'}</p>`
      : `<div class="bos-durum"><h2>Henüz dosya yok</h2><p>Fotoğraf ve videoları bu sayfaya sürükleyip bırakın ya da Dosya yükle'ye basın. JPG, PNG, WebP ve MP4 olur. Dosyalar yalnızca bu bilgisayarda durur.</p></div>`;
    return;
  }
  box.innerHTML = `<div class="galeri">${list.map(m => `
    <a class="kart" href="#/medya/${encodeURIComponent(m.id)}" data-m="${esc(m.id)}"><span class="kart-kare">${kucukHtml(m)}${m.type === 'video' && m.duration ? `<span class="rozet">${sure(m.duration)}</span>` : ''}</span>
      <span class="kart-ad"><b>${esc(m.name)}</b><small>${turYazi(m)}</small></span></a>`).join('')}</div>`;
  secimIsaretle();
}

function secimIsaretle() {
  for (const k of $$('[data-m]', kok)) { if (k.dataset.m === secili) k.setAttribute('aria-current', 'true'); else k.removeAttribute('aria-current'); }
}

function secimCiz() {
  const box = kok && $('[data-denetim]', kok);
  if (!box) return;
  const m = secili && store.media(secili);
  secimIsaretle();
  $('[data-medya]', kok).classList.toggle('denetimli', !!m);
  box.hidden = !m;
  if (!m) { box.innerHTML = ''; return; }
  const url = '/medya/' + encodeURIComponent(m.file), video = m.type === 'video';
  const akislar = store.db.playlists.filter(p => (p.items || []).some(i => i.refId === m.id)), panolar = panodaki(m);
  const kullanim = [...akislar.map(p => `<li><a href="#/yayin/${esc(p.id)}">${esc(p.name)} akışı${ikon('sag')}</a></li>`), ...panolar.map(b => `<li><a href="#/panolar/${esc(b.id)}">${esc(b.name)} panosu${ikon('sag')}</a></li>`)];
  box.innerHTML = `<header class="denetim-bas"><h2 tabindex="-1">${turYazi(m)}</h2><span class="kayit" data-kayit>Kaydedildi</span><span class="bosluk"></span>
      <a class="btn btn-sade btn-ikon" href="#/medya" aria-label="Kapat">${ikon('kapat')}</a></header>
    <div class="denetim-govde">
      <section class="bolum">
        <div class="buyuk-kare">${video ? `<video src="${url}" ${m.poster ? `poster="/medya/${encodeURIComponent(m.poster)}"` : ''} controls muted playsinline preload="none"></video>` : `<img src="${url}" alt="">`}</div>
        <label class="alan"><span>Ad</span><input data-ad value="${esc(m.name)}"></label>
        <label class="alan"><span>Akışa ekle</span><select data-akisa><option value="">Akış seçin</option>${store.db.playlists.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>
        <a class="btn" href="#/medya/duzenle/${encodeURIComponent(m.id)}">Stüdyoda düzenle</a>
      </section>
      <section class="bolum"><dl class="ozellikler">${m.w && m.h ? `<dt>Ölçü</dt><dd>${m.w}×${m.h}</dd>` : ''}${video && m.duration ? `<dt>Süre</dt><dd>${sure(m.duration)}</dd>` : ''}<dt>Boyut</dt><dd>${boyut(m.size)}</dd></dl>
        ${m.w && m.w < 1280 && !video && m.id !== store.db.settings.logoId ? `<div class="uyari">${ikon('uyari')}<span>Bu fotoğraf TV için küçük; tam ekranda bulanık görünebilir.</span></div>` : ''}
        ${video && m.mime && m.mime !== 'video/mp4' ? `<div class="uyari">${ikon('uyari')}<span>MP4 olmayan videoyu bazı TV'ler oynatmaz. Stüdyoda açıp MP4 olarak kaydedebilirsiniz.</span></div>` : ''}</section>
      ${kullanim.length ? `<section class="bolum"><h3>Kullanıldığı yerler</h3><ul class="baglar">${kullanim.join('')}</ul></section>` : ''}
      <section class="bolum"><button type="button" class="btn btn-sil" data-act="sil">Dosyayı sil</button></section></div>`;
}
const panodaki = m => store.db.boards.filter(x => x.mediaId === m.id || (x.promo && x.promo.imageId === m.id));

async function akisaEkle(sel) {
  const p = store.playlist(sel.value), m = store.media(secili);
  if (!p || !m) return;
  p.items = p.items || [];
  p.items.push({ id: uid(), type: 'media', refId: m.id, duration: m.type === 'video' ? 0 : 10, transition: 'fade', enabled: true, schedule: null, fit: 'cover' });
  try { await api.put('/api/playlists/' + p.id, p); markOwnWrite(); bildir(p.name + ' akışına eklendi'); secimCiz(); }
  catch (e) { bildir(e.message, true); }
}

function tikla(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.closest('[data-filtre]')) {
    filtre = b.dataset.v;
    $$('[data-filtre] button', kok).forEach(x => x.setAttribute('aria-pressed', x === b));
    gridCiz();
    return;
  }
  if (b.dataset.act === 'sil') {
    const m = store.media(secili);
    const akis = store.db.playlists.filter(p => (p.items || []).some(i => i.refId === m.id)).length, pano = panodaki(m).length;
    const yer = [akis && akis + ' akıştan çıkar', pano && pano + ' panoda yeri boş kalır'].filter(Boolean).join(', ');
    ikiKez(b, async () => {
      await api.del('/api/media/' + m.id);
      markOwnWrite();
      store.db.media = store.db.media.filter(x => x.id !== m.id);
      for (const p of store.db.playlists) p.items = (p.items || []).filter(i => i.refId !== m.id);
      bildir('Dosya silindi');
      location.hash = '#/medya';
      gridCiz();
    }, 'Dosya silinsin mi?' + (yer ? ' ' + yer[0].toLocaleUpperCase('tr') + yer.slice(1) + '.' : ''));
  }
}

// ---------------------------------------------------------------- Yükleme
function yuklemeCiz() {
  const box = kok && $('[data-yuklemeler]', kok);
  if (!box) return;
  box.innerHTML = [...yuklemeler.values()].map(y => `
    <div class="yukleme ${y.hata ? 'hatali' : ''}"><span>${esc(y.ad)}</span><span class="cubuk"><i style="width:${Math.round(y.oran * 100)}%"></i></span><span>${y.hata ? esc(y.hata) : y.bitti ? 'Yüklendi' : Math.round(y.oran * 100) + '%'}</span></div>`).join('');
}

function bilgiOku(file) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const bitir = (x) => { URL.revokeObjectURL(url); resolve(x); };
    if (file.type.startsWith('image/')) {
      const img = new Image();
      img.onload = async () => {
        const out = { w: img.naturalWidth, h: img.naturalHeight };
        out.kucuk = await kucukUret(file, out.w, out.h);
        bitir(out);
      };
      img.onerror = () => bitir({});
      img.src = url;
    } else if (file.type.startsWith('video/')) {
      const v = document.createElement('video');
      v.muted = true; v.preload = 'auto'; v.playsInline = true;
      let tamam = false;
      const zaman = setTimeout(() => { if (!tamam) { tamam = true; bitir({}); } }, 15000);
      v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
      v.onseeked = () => {
        if (tamam) return;
        tamam = true;
        clearTimeout(zaman);
        const out = { w: v.videoWidth, h: v.videoHeight, sure: v.duration };
        try {
          const c = document.createElement('canvas');
          const k = Math.min(1, 960 / v.videoWidth);
          c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          c.toBlob(bl => { out.kapak = bl; bitir(out); }, 'image/jpeg', 0.82);
        } catch { bitir(out); }
      };
      v.onerror = () => { if (!tamam) { tamam = true; clearTimeout(zaman); bitir({ hata: 'Bu video tarayıcıda açılamadı; TV de oynatamayabilir. MP4 (H.264) önerilir.' }); } };
      v.src = url;
    } else bitir({});
  });
}

// Tek dosya yükler (ölçü, süre ve video kapağıyla birlikte); yeni medya kaydını döndürür.
// Panolardaki "Bilgisayardan yükle" de bunu kullanır.
export async function dosyaYukle(f, ilerleme) {
  const info = await bilgiOku(f);
  if (info.hata) bildir(info.hata, true);
  const item = await api.upload(f, { ad: f.name.replace(/\.[a-z0-9]+$/i, ''), w: info.w || '', h: info.h || '', sure: info.sure || '' }, ilerleme);
  if (info.kapak) {
    try {
      const k = await api.upload(new File([info.kapak], 'kapak.jpg', { type: 'image/jpeg' }), {}, null, '/api/media/' + item.id + '/poster');
      if (k && k.poster) item.poster = k.poster;
    } catch { /* kapak olmadan da çalışır */ }
  }
  if (info.kucuk) {
    try { item.kucuk = (await kucukGonder(item.id, info.kucuk)).kucuk; } catch { /* büyüğü gösterilir */ }
  }
  markOwnWrite();
  return item;
}

// ---------------------------------------------------------------- Küçük kopyalar
// Panel, avuç içi kadar kutularda 12 megapiksellik fotoğrafı değil 960 piksellik kopyasını gösterir.
const KUCUK = 960;
async function kucukUret(blob, w, h) {
  const k = KUCUK / Math.max(w, h);
  if (!(k < 0.8) || !/jpeg|png|webp/.test(blob.type)) return null;
  try {
    const b = await createImageBitmap(blob);
    const c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(b, 0, 0, c.width, c.height);
    b.close();
    const png = blob.type !== 'image/jpeg'; // saydamlık kalsın
    return await new Promise(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.82));
  } catch { return null; }
}
function kucukGonder(id, blob) {
  return api.upload(new File([blob], 'kucuk', { type: blob.type }), {}, null, '/api/media/' + id + '/kucuk');
}

// Eskiden yüklenmiş fotoğrafların küçük kopyaları, panel boştayken birer birer hazırlanır.
export async function kucukleriTamamla() {
  const bosta = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 4000 }) : setTimeout(r, 400));
  for (const { id } of store.db.media.filter(m => m.type === 'image' && !m.kucuk && Math.max(m.w || 0, m.h || 0) > KUCUK * 1.25)) {
    await bosta();
    const m = store.media(id);
    if (!m || m.kucuk) continue;
    try {
      const blob = await (await fetch('/medya/' + encodeURIComponent(m.file))).blob();
      const k = await kucukUret(blob, m.w, m.h);
      const yeni = k && await kucukGonder(id, k);
      const simdi = store.media(id);
      if (yeni && simdi) simdi.kucuk = yeni.kucuk;
    } catch { /* bir dahaki açılışta yeniden denenir */ }
  }
}

export const KABUL = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime';

async function yukle(files) {
  for (const f of files) {
    const id = uid();
    const y = { ad: f.name, oran: 0 };
    yuklemeler.set(id, y);
    yuklemeCiz();
    try {
      await dosyaYukle(f, o => { y.oran = o; yuklemeCiz(); });
      y.bitti = true; y.oran = 1;
    } catch (e) {
      y.hata = e.message;
    }
    yuklemeCiz();
    setTimeout(() => { yuklemeler.delete(id); yuklemeCiz(); }, y.hata ? 8000 : 1500);
  }
  await store.load();
  gridCiz();
}
