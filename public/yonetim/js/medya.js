// Fotoğraf ve video: yükleme, adlandırma, akışa ekleme.
import { $, $$, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, sure, boyut, ikiKez, uid } from './ortak.js';
import * as studyo from './studyo.js';

let kok = null;
let filtre = 'hepsi';
const yuklemeler = new Map();

// #/medya/duzenle/<id>[/panolar/<pano>] dosyayı tasarım stüdyosunda açar
export function ciz(main, args = []) {
  if (args[0] === 'duzenle') {
    kok = null;
    const panoya = args[2] === 'panolar' && args[3];
    studyo.ac(main, { medyaId: args[1], donus: panoya ? '#/panolar/' + encodeURIComponent(args[3]) : '#/medya' });
    return;
  }
  kok = main; tamCiz();
}
export function guncelle(yumusak) { if (studyo.aktifMi()) return; if (!yumusak) gridCiz(); }
export function kapat() { studyo.kapat(); }

function tamCiz() {
  kok.innerHTML = `
    <div class="bas"><h1>Fotoğraf ve video</h1><span class="bosluk"></span><span class="kayit" data-kayit>Kaydedildi</span></div>
    <label class="yukle-alan" data-birak>
      <p><b>Dosyaları buraya bırakın</b> veya seçin. Fotoğraf: JPG, PNG, WebP. Video: MP4 (H.264) en sorunsuz oynayandır. Ses çalınmaz.</p>
      <span class="btn btn-ana">${ikon('yukle')}Dosya seç</span>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden data-dosya>
    </label>
    <div class="yuklemeler" data-yuklemeler></div>
    <div class="satir" style="margin-bottom:16px;align-items:center">
      <div class="parca" role="group" data-filtre>${[['hepsi', 'Hepsi'], ['image', 'Fotoğraflar'], ['video', 'Videolar']].map(([v, a]) => `<button data-v="${v}" aria-pressed="${filtre === v}">${a}</button>`).join('')}</div>
      <span class="soluk kucuk mono" data-toplam></span>
    </div>
    <div data-grid></div>`;
  const alan = $('[data-birak]', kok);
  const input = $('[data-dosya]', kok);
  input.onchange = () => { yukle([...input.files]); input.value = ''; };
  ['dragenter', 'dragover'].forEach(ev => alan.addEventListener(ev, e => { e.preventDefault(); alan.classList.add('uzerinde'); }));
  ['dragleave', 'drop'].forEach(ev => alan.addEventListener(ev, e => { e.preventDefault(); alan.classList.remove('uzerinde'); }));
  alan.addEventListener('drop', e => yukle([...e.dataTransfer.files]));
  kok.onclick = tikla;
  kok.oninput = kok.onchange = e => {
    const t = e.target;
    if (t.dataset.ad != null) {
      const m = store.media(t.closest('[data-m]').dataset.m);
      m.name = t.value;
      kaydetSonra('medya-' + m.id, () => api.put('/api/media/' + m.id, { name: m.name }));
    }
  };
  yuklemeCiz();
  gridCiz();
}

function gridCiz() {
  const box = kok && $('[data-grid]', kok);
  if (!box) return;
  const list = store.db.media.filter(m => filtre === 'hepsi' || m.type === filtre);
  const top = store.db.media.reduce((n, m) => n + (m.size || 0), 0);
  $('[data-toplam]', kok).textContent = store.db.media.length ? store.db.media.length + ' dosya · ' + boyut(top) : '';
  if (!store.db.media.length) {
    box.innerHTML = `<section class="fis bos-durum"><h2>Henüz dosya yok</h2><p>Ürün fotoğrafları menü panolarında, kampanya görselleri ve videolar akışta tek başına gösterilir. Yüklediğiniz dosyalar yalnızca bu bilgisayarda saklanır.</p></section>`;
    return;
  }
  box.innerHTML = `<div class="medyalar">${list.map(m => `
    <article class="fis medya" data-m="${esc(m.id)}">
      <div class="bilet-kare">${m.type === 'video'
        ? (m.poster ? `<img src="/medya/${encodeURIComponent(m.poster)}" alt="" loading="lazy">` : `<video src="/medya/${encodeURIComponent(m.file)}#t=1" muted preload="metadata"></video>`)
        : `<img src="/medya/${encodeURIComponent(m.file)}" alt="" loading="lazy">`}
        <span class="tur-rozet">${m.type === 'video' ? 'VİDEO' + (m.duration ? ' · ' + sure(m.duration) : '') : 'FOTO'}</span>${m.tasarimId && store.design(m.tasarimId) ? '<span class="tur-rozet tasarim-rozet">TASARIM</span>' : ''}</div>
      <input class="medya-ad" data-ad value="${esc(m.name)}" aria-label="Dosya adı">
      <div class="medya-bilgi">${m.w && m.h ? `<span>${m.w}×${m.h}</span>` : ''}<span>${boyut(m.size)}</span>${m.w && m.w < 1280 && m.type === 'image' ? '<span style="color:var(--kirmizi)">TV için küçük</span>' : ''}${m.type === 'video' && m.mime && m.mime !== 'video/mp4' ? '<span style="color:var(--kirmizi)" title="Bazı TV\'ler oynatmaz. Düzenle ile MP4 olarak kaydedebilirsiniz.">MP4 değil</span>' : ''}</div>
      <div class="medya-eylem">
        <select data-akisa aria-label="Akışa ekle"><option value="">Akışa ekle…</option>${store.db.playlists.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
        <a class="btn btn-kucuk" href="#/medya/duzenle/${encodeURIComponent(m.id)}">Düzenle</a>
        <button class="btn btn-sil btn-kucuk btn-ikon" data-act="sil" aria-label="Sil">${ikon('sil')}</button>
      </div>
    </article>`).join('')}</div>`;
  $$('[data-akisa]', box).forEach(sel => sel.onchange = () => akisaEkle(sel));
}

async function akisaEkle(sel) {
  const p = store.playlist(sel.value);
  const m = store.media(sel.closest('[data-m]').dataset.m);
  sel.value = '';
  if (!p || !m) return;
  p.items = p.items || [];
  p.items.push({ id: uid(), type: 'media', refId: m.id, duration: m.type === 'video' ? 0 : 10, transition: 'fade', enabled: true, schedule: null, fit: 'cover' });
  try { await api.put('/api/playlists/' + p.id, p); markOwnWrite(); bildir(m.name + ' → ' + p.name); }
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
    const m = store.media(b.closest('[data-m]').dataset.m);
    const kullanim = store.db.playlists.filter(p => (p.items || []).some(i => i.refId === m.id)).length;
    const panoda = store.db.boards.filter(x => x.mediaId === m.id || (x.promo && x.promo.imageId === m.id)).length;
    ikiKez(b, async () => {
      await api.del('/api/media/' + m.id);
      markOwnWrite();
      store.db.media = store.db.media.filter(x => x.id !== m.id);
      bildir('Dosya silindi');
      gridCiz();
    }, kullanim ? kullanim + ' akıştan da çıkar' : panoda ? panoda + ' panoda boş kalır' : 'Sil?');
  }
}

// ---------------------------------------------------------------- Yükleme
function yuklemeCiz() {
  const box = kok && $('[data-yuklemeler]', kok);
  if (!box) return;
  box.innerHTML = [...yuklemeler.values()].map(y => `
    <div class="yukleme"><span style="min-width:0;flex:0 1 40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(y.ad)}</span>
      <span class="cubuk"><i style="width:${Math.round(y.oran * 100)}%"></i></span>
      <span class="mono kucuk ${y.hata ? '' : 'soluk'}" style="${y.hata ? 'color:var(--kirmizi-koyu)' : ''}">${y.hata ? esc(y.hata) : y.bitti ? 'Tamam' : Math.round(y.oran * 100) + '%'}</span></div>`).join('');
}

function bilgiOku(file) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const bitir = (x) => { URL.revokeObjectURL(url); resolve(x); };
    if (file.type.startsWith('image/')) {
      const img = new Image();
      img.onload = () => bitir({ w: img.naturalWidth, h: img.naturalHeight });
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
// Menü panolarındaki "Bilgisayardan yükle" de bunu kullanır.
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
  markOwnWrite();
  return item;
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
