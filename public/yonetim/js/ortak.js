// Yönetim paneli: ortak yardımcılar, sunucu istekleri, veri deposu ve simgeler.

export const P = window.Pano;
export const esc = P.esc;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------------------------------------------------------------- Simgeler (tek çizgi kalınlığı)
const I = {
  ekran: '<rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8 20h8M12 16.5V20"/>',
  ray: '<path d="M3 5h18"/><path d="M6 5v3.5h4V5M14 5v3.5h4V5"/><rect x="5" y="8.5" width="6" height="11" rx="1"/><rect x="13" y="8.5" width="6" height="8" rx="1"/>',
  pano: '<rect x="3" y="3.5" width="18" height="17" rx="1.5"/><path d="M7 8h6M7 12h10M7 16h8"/>',
  menu: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11M16 3c-1.7 0-3 2-3 5s1.3 4 3 4v9"/>',
  medya: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="M21 16l-5.5-5.5L5 20"/>',
  marka: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7.2" r="1.2"/><circle cx="14.5" cy="7.2" r="1.2"/>',
  ayar: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V20a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H4a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H10a1.6 1.6 0 0 0 1-1.5V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V10a1.6 1.6 0 0 0 1.5 1H20a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  arti: '<path d="M12 5v14M5 12h14"/>',
  sonraki: '<path d="M6 5l9 7-9 7z"/><path d="M18 5v14"/>',
  tani: '<circle cx="12" cy="12" r="3"/><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/>',
  karart: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  simsek: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  yenile: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  sil: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  yukari: '<path d="M6 15l6-6 6 6"/>',
  asagi: '<path d="M6 9l6 6 6-6"/>',
  sol: '<path d="M15 6l-6 6 6 6"/>',
  sag: '<path d="M9 6l6 6-6 6"/>',
  yukle: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  tamam: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  kapat: '<path d="M6 6l12 12M18 6L6 18"/>',
  saat: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  dondur: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7"/><path d="M20 4v4.7h-4.7"/><rect x="8" y="11" width="8" height="9" rx="1"/>',
  yatay: '<rect x="2.5" y="6" width="19" height="12" rx="1.5"/>',
  dikey: '<rect x="6" y="2.5" width="12" height="19" rx="1.5"/>',
  foto: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="12" cy="12" r="3.2"/><path d="M8 5l1.5-2h5L16 5"/>',
  video: '<rect x="2.5" y="5.5" width="13.5" height="13" rx="1.5"/><path d="M16 10l5.5-3v10L16 14"/>',
  oynat: '<path d="M7 4.5v15l12-7.5z"/>',
  kopya: '<rect x="8.5" y="8.5" width="12" height="12" rx="1.5"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
  uyari: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  damla: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',
  indir: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  baglanti: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  kalem: '<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5 4 20z"/><path d="M13.5 7l3.5 3.5"/>',
  tutamak: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>'
};
export function ikon(name, cls = '') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;
}

// ---------------------------------------------------------------- Sunucu
async function istek(method, url, body) {
  const res = await fetch(url, {
    method, credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch { /* boş */ }
  if (res.status === 401 && !url.includes('/api/login')) { location.reload(); throw new Error('Giriş gerekli'); }
  if (!res.ok) throw new Error((data && data.error) || 'Sunucu yanıt vermedi');
  return data;
}
export const api = {
  get: u => istek('GET', u),
  post: (u, b) => istek('POST', u, b ?? {}),
  put: (u, b) => istek('PUT', u, b ?? {}),
  del: u => istek('DELETE', u),
  upload(file, params, onProgress, url = '/api/upload') {
    return new Promise((resolve, reject) => {
      const q = new URLSearchParams(params || {});
      const x = new XMLHttpRequest();
      x.open('POST', url + (url.includes('?') ? '&' : '?') + q.toString());
      x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      x.upload.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
      x.onload = () => {
        let data = null;
        try { data = JSON.parse(x.responseText); } catch { /* */ }
        if (x.status >= 200 && x.status < 300) resolve(data); else reject(new Error((data && data.error) || 'Yükleme başarısız'));
      };
      x.onerror = () => reject(new Error('Sunucuya ulaşılamadı'));
      x.send(file);
    });
  }
};

// ---------------------------------------------------------------- Veri deposu
export const store = {
  db: null,
  devices: [],
  listeners: new Set(),
  deviceListeners: new Set(),
  async load() {
    const d = await api.get('/api/db');
    this.db = d;
    this.devices = d.devices || [];
    return d;
  },
  emit() { for (const f of this.listeners) f(); },
  ctx(orientation) {
    const d = this.db;
    return { catalog: d.catalog, settings: d.settings, media: d.media, orientation };
  },
  board(id) { return P.find(this.db.boards, id); },
  media(id) { return P.find(this.db.media, id); },
  playlist(id) { return P.find(this.db.playlists, id); },
  screen(id) { return P.find(this.db.screens, id); },
  design(id) { return P.find(this.db.designs || [], id); }
};

// ---------------------------------------------------------------- Kayıt kuyruğu
// Aynı kayıt için art arda gelen değişiklikleri tek isteğe indirir.
const kuyruk = new Map();
export function kaydetSonra(key, fn, ms = 450) {
  const k = kuyruk.get(key);
  if (k) clearTimeout(k.t);
  kayitDurumu(true);
  const entry = { fn, t: setTimeout(async () => {
    kuyruk.delete(key);
    try { await fn(); markOwnWrite(); } catch (e) { bildir(e.message, true); }
    if (!kuyruk.size) kayitDurumu(false);
  }, ms) };
  kuyruk.set(key, entry);
}
export function bekleyenKayitlar() { return kuyruk.size > 0; }
export async function hemenKaydet() {
  const list = [...kuyruk.values()];
  kuyruk.clear();
  for (const e of list) { clearTimeout(e.t); try { await e.fn(); } catch (err) { bildir(err.message, true); } }
  kayitDurumu(false);
}
window.addEventListener('beforeunload', e => { if (kuyruk.size) { e.preventDefault(); e.returnValue = ''; } });

let ownWriteAt = 0;
export function markOwnWrite() { ownWriteAt = Date.now(); }
export function recentOwnWrite() { return Date.now() - ownWriteAt < 1500; }

function kayitDurumu(bekliyor) {
  for (const el of $$('[data-kayit]')) {
    el.classList.toggle('bekliyor', bekliyor);
    el.textContent = bekliyor ? 'Kaydediliyor' : 'Kaydedildi';
  }
}

// ---------------------------------------------------------------- Bildirim
let bildirimT = null;
export function bildir(msg, hata = false) {
  const el = $('#bildirim');
  el.className = 'bildirim acik' + (hata ? ' hata' : '');
  el.innerHTML = ikon(hata ? 'uyari' : 'tamam') + '<span>' + esc(msg) + '</span>';
  clearTimeout(bildirimT);
  bildirimT = setTimeout(() => { el.className = 'bildirim' + (hata ? ' hata' : ''); }, hata ? 4200 : 2200);
}

// ---------------------------------------------------------------- Biçimler
export function sure(sn) {
  sn = Math.round(sn || 0);
  if (sn < 60) return sn + ' sn';
  const d = Math.floor(sn / 60), s = sn % 60;
  if (d < 60) return d + ' dk' + (s ? ' ' + s + ' sn' : '');
  return Math.floor(d / 60) + ' sa ' + (d % 60) + ' dk';
}
export function boyut(b) {
  if (!b) return '';
  if (b < 1024 * 1024) return Math.round(b / 1024) + ' KB';
  if (b < 1024 * 1024 * 1024) return (b / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
  return (b / 1024 / 1024 / 1024).toFixed(2).replace('.', ',') + ' GB';
}
export function once(ts) {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'az önce';
  if (s < 3600) return Math.round(s / 60) + ' dk önce';
  if (s < 86400) return Math.round(s / 3600) + ' saat önce';
  return Math.round(s / 86400) + ' gün önce';
}
export const GUNLER = [['Pzt', 1], ['Sal', 2], ['Çar', 3], ['Per', 4], ['Cum', 5], ['Cmt', 6], ['Paz', 0]];
export function gunOzet(days) {
  if (!days || !days.length || days.length === 7) return 'Her gün';
  const s = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const hafta = [1, 2, 3, 4, 5];
  if (s.length === 5 && hafta.every(d => s.includes(d))) return 'Hafta içi';
  if (s.length === 2 && s.includes(6) && s.includes(0)) return 'Hafta sonu';
  return s.map(d => GUNLER.find(g => g[1] === d)[0]).join(', ');
}
export function zamanOzet(r) {
  if (!r) return '';
  const saat = r.from && r.to && r.from !== r.to ? r.from + '–' + r.to : 'Tüm gün';
  return gunOzet(r.days) + ' · ' + saat;
}
export function uid() { return Math.random().toString(36).slice(2, 10); }

export const GECISLER = [
  ['fade', 'Yumuşak geçiş'], ['slide', 'Sağdan kayma'], ['up', 'Alttan kayma'],
  ['zoom', 'Yakınlaşma'], ['wipe', 'Perde'], ['none', 'Geçişsiz']
];

// İki kez basılınca çalışan silme düğmesi: ilk basışta "Emin misiniz?" olur.
export function ikiKez(btn, fn, metin = 'Emin misiniz? Tekrar basın') {
  if (btn.classList.contains('emin')) { btn.classList.remove('emin'); fn(); return; }
  const eski = btn.innerHTML;
  btn.classList.add('emin');
  btn.innerHTML = ikon('uyari') + '<span>' + esc(metin) + '</span>';
  setTimeout(() => { if (btn.isConnected && btn.classList.contains('emin')) { btn.classList.remove('emin'); btn.innerHTML = eski; } }, 4000);
}

// Bir pano/medya öğesinin küçük görselini kutuya çizer.
export function kucukGorsel(box, type, refId, orientation = 'landscape') {
  if (type === 'board') {
    const b = store.board(refId);
    if (!b) { box.innerHTML = ''; return; }
    P.mount(box, b, store.ctx(orientation));
    return;
  }
  const m = store.media(refId);
  if (!m) { box.innerHTML = ''; return; }
  if (m.type === 'video') {
    box.innerHTML = m.poster ? `<img src="/medya/${encodeURIComponent(m.poster)}" alt="" loading="lazy">` : `<video src="/medya/${encodeURIComponent(m.file)}#t=1" muted preload="metadata"></video>`;
  } else {
    box.innerHTML = `<img src="/medya/${encodeURIComponent(m.file)}" alt="" loading="lazy">`;
  }
}

// Kutuların görünür olunca çizilmesi (çok sayıda pano önizlemesi sayfayı yormasın)
const gozcu = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { gozcu.unobserve(e.target); e.target._ciz && e.target._ciz(); }
}, { rootMargin: '200px' }) : null;
export function gorununceCiz(box, fn) {
  box._ciz = fn;
  if (gozcu) gozcu.observe(box); else fn();
}

export function refName(type, refId) {
  const r = type === 'board' ? store.board(refId) : store.media(refId);
  return r ? r.name : 'Silinmiş içerik';
}

export function tvAdresleri() {
  const d = store.db;
  const port = d.port || location.port || 80;
  const list = (d.addresses || []).map(a => `http://${a}${port == 80 ? '' : ':' + port}`);
  if (!list.length) list.push(location.origin);
  return list;
}

export async function kopyala(text) {
  try { await navigator.clipboard.writeText(text); bildir('Kopyalandı'); }
  catch {
    const t = document.createElement('textarea');
    t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); bildir('Kopyalandı'); } catch { bildir('Kopyalanamadı', true); }
    t.remove();
  }
}
