// Yönetim paneli: ortak yardımcılar, sunucu istekleri, veri deposu ve simgeler.

export const P = window.Pano;
export const esc = P.esc;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------------------------------------------------------------- Simgeler (tek çizgi kalınlığı)
const I = {
  ekran: '<rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8 20h8M12 16.5V20"/>',
  akis: '<rect x="3" y="5" width="8" height="6" rx="1.2"/><rect x="13" y="5" width="8" height="6" rx="1.2"/><path d="M3 16h18M8 13.5v5"/>',
  diger: '<rect x="4" y="4" width="6.5" height="6.500" rx="1.2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.2"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.2"/>',
  nokta: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
  pano: '<rect x="3" y="3.5" width="18" height="17" rx="1.5"/><path d="M7 8h6M7 12h10M7 16h8"/>',
  menu: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11M16 3c-1.7 0-3 2-3 5s1.3 4 3 4v9"/>',
  medya: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="M21 16l-5.5-5.5L5 20"/>',
  marka: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7.2" r="1.2"/><circle cx="14.5" cy="7.2" r="1.2"/>',
  ayar: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V20a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H4a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H10a1.6 1.6 0 0 0 1-1.5V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V10a1.6 1.6 0 0 0 1.5 1H20a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  arti: '<path d="M12 5v14M5 12h14"/>',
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
  yansit: '<path d="M3 17v1.5A1.5 1.5 0 0 0 4.5 20H7M3 13a7 7 0 0 1 7 7M3 9V5.5A1.5 1.5 0 0 1 4.5 4h15A1.5 1.5 0 0 1 21 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M3 9a11 11 0 0 1 11 11"/>',
  yatay: '<rect x="2.5" y="6" width="19" height="12" rx="1.5"/>',
  dikey: '<rect x="6" y="2.5" width="12" height="19" rx="1.5"/>',
  foto: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="12" cy="12" r="3.2"/><path d="M8 5l1.5-2h5L16 5"/>',
  video: '<rect x="2.5" y="5.5" width="13.5" height="13" rx="1.5"/><path d="M16 10l5.5-3v10L16 14"/>',
  kopya: '<rect x="8.5" y="8.5" width="12" height="12" rx="1.5"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
  uyari: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  damla: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',
  indir: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  baglanti: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  kalem: '<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5 4 20z"/><path d="M13.5 7l3.5 3.5"/>',
  tutamak: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>'
};
// Oynatma düğmeleri dolgulu
const DOLU = {
  onceki: '<path d="M19 5v14L8.5 12zM5 5h2.5v14H5z"/>',
  sonraki: '<path d="M5 5v14l10.500-7zM16.500 5H19v14h-2.500z"/>',
  dondur2: '<path d="M6.500 5h4v14h-4zM13.500 5h4v14h-4z"/>',
  oynat: '<path d="M7 4.500v15l12.500-7.500z"/>'
};
export function ikon(name, cls = '') {
  if (DOLU[name]) return `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${DOLU[name]}</svg>`;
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
// Veriyi değiştiren istekler sayılır: biri yoldayken sunucudan alınan eski hâl ekrandakinin üstüne yazılmaz
let yolda = 0, yazim = 0;
async function yaz(yontem, u, b) {
  if (/\/(komut|login|yansit)$/.test(u)) return istek(yontem, u, b);
  yolda++; yazim++;
  try { return await istek(yontem, u, b); } finally { yolda--; }
}
export const api = {
  get: u => istek('GET', u),
  post: (u, b) => yaz('POST', u, b ?? {}),
  put: (u, b) => yaz('PUT', u, b ?? {}),
  del: u => yaz('DELETE', u),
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
// Sunucudan gelen veriyi eldeki nesnelerin içine işler. Kayıtların kimliği değişmediği için
// açık duran form ve panellerin elindeki kayıt geçerli kalır.
const duz = x => x && typeof x === 'object' && !Array.isArray(x);
function isle(eski, yeni) {
  if (Array.isArray(eski) && Array.isArray(yeni)) {
    const kimlik = new Map(eski.filter(x => duz(x) && x.id).map(x => [x.id, x]));
    const son = yeni.map(y => duz(y) && kimlik.has(y.id) ? isle(kimlik.get(y.id), y) : y);
    eski.splice(0, eski.length, ...son);
    return eski;
  }
  if (duz(eski) && duz(yeni)) {
    for (const k of Object.keys(eski)) if (!(k in yeni)) delete eski[k];
    for (const k of Object.keys(yeni)) eski[k] = isle(eski[k], yeni[k]);
    return eski;
  }
  return yeni;
}

export const store = {
  db: null,
  devices: [],
  listeners: new Set(),
  deviceListeners: new Set(),
  // Kaydı bekleyen değişiklik varsa sunucudaki eski hâli almaz ve null döner (yoksa o değişiklik silinirdi)
  async load({ yumusak = false } = {}) {
    if (bekleyenKayitlar()) { if (yumusak) return null; await hemenKaydet(); }
    const n = yazim, d = await api.get('/api/db');
    if (yumusak && (bekleyenKayitlar() || yazim !== n)) return null;
    this.db = this.db ? isle(this.db, d) : d;
    this.cihazlar(d.devices || []);
    return this.db;
  },
  cihazlar(list) {
    this.devices = list;
    const t = performance.now();
    for (const d of list) d.geldi = t - (d.yas || 0);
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
async function gonder(fn) {
  try { await fn(); markOwnWrite(); } catch (e) { bildir(e.message, true); }
}
export function kaydetSonra(key, fn, ms = 450) {
  const k = kuyruk.get(key);
  if (k) clearTimeout(k.t);
  kayitDurumu(true);
  const entry = { fn, t: setTimeout(async () => {
    kuyruk.delete(key);
    await gonder(fn);
    if (!bekleyenKayitlar()) kayitDurumu(false);
  }, ms) };
  kuyruk.set(key, entry);
}
export function bekleyenKayitlar() { return kuyruk.size > 0 || yolda > 0; }
export async function hemenKaydet() {
  const list = [...kuyruk.values()];
  kuyruk.clear();
  for (const e of list) clearTimeout(e.t);
  for (const e of list) await gonder(e.fn);
  kayitDurumu(false);
}
window.addEventListener('beforeunload', e => { if (bekleyenKayitlar()) { e.preventDefault(); e.returnValue = ''; } });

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
  if (s.length === 6) return GUNLER.find(g => !s.includes(g[1]))[0] + ' hariç her gün';
  return s.map(d => GUNLER.find(g => g[1] === d)[0]).join(', ');
}
export function zamanOzet(r) {
  if (!r) return '';
  return gunOzet(r.days) + (r.from && r.to && r.from !== r.to ? ' ' + r.from + '–' + r.to : '');
}
export function uid() { return Math.random().toString(36).slice(2, 10); }

// [değer, ad, öbek]. Değerler TV'deki geçiş adlarıdır (public/tv/tv.css).
export const GECISLER = [
  ['fade', 'Yumuşak geçiş', 'Solarak'], ['black', 'Kararıp açılma', 'Solarak'],
  ['slide', 'Sağdan kayma', 'Kayarak'], ['left', 'Soldan kayma', 'Kayarak'], ['up', 'Alttan kayma', 'Kayarak'], ['down', 'Üstten kayma', 'Kayarak'],
  ['push', 'Sağdan itme', 'İterek'], ['pushup', 'Alttan itme', 'İterek'],
  ['wipe', 'Soldan perde', 'Perde'], ['wipeup', 'Alttan perde', 'Perde'],
  ['zoom', 'Yakınlaşma', 'Ölçekle'], ['zoomout', 'Uzaklaşma', 'Ölçekle'],
  ['none', 'Geçişsiz', '']
];
export const gecisAdi = v => (GECISLER.find(g => g[0] === (v || 'fade')) || GECISLER[0])[1];
// Öbekli seçenek listesi
export function gecisSecenekleri(secili) {
  const opt = ([v, ad]) => `<option value="${v}" ${(secili || 'fade') === v ? 'selected' : ''}>${ad}</option>`;
  const obekler = [...new Set(GECISLER.map(g => g[2]))];
  return obekler.map(o => o ? `<optgroup label="${o}">${GECISLER.filter(g => g[2] === o).map(opt).join('')}</optgroup>` : GECISLER.filter(g => !g[2]).map(opt).join('')).join('');
}

// Başka bir cihazdan değişiklik gelince bölümü baştan çizerken kaydırma yerini, odağı ve
// yarım kalmış formu korur.
const KAYAN = ['.denetim', '.denetim-govde', '.liste-govde', '.klipler', '.gun-kap'];
const imza = e => e.tagName + [...e.attributes].filter(a => /^(data-|name$|href$|aria-label$)/.test(a.name)).map(a => a.name + a.value).join();
export function koruyarak(kok, ciz) {
  const y = scrollY, yer = KAYAN.map(q => { const e = $(q, kok); return e && [e.scrollLeft, e.scrollTop]; });
  const a = document.activeElement, odak = a && a !== kok && kok.contains(a) ? imza(a) : '';
  const sira = odak ? $$(a.tagName, kok).filter(x => imza(x) === odak).indexOf(a) : 0;
  const form = $('form', kok), alan = form && [...form.elements].filter(x => x.name).map(x => [x.name, x.value]);
  const basili = form && $$('[aria-pressed]', form).map(b => b.getAttribute('aria-pressed'));
  ciz();
  const yeni = form && $('form', kok);
  if (yeni && imza(yeni) === imza(form)) {
    for (const [ad, deger] of alan) {
      const x = yeni.elements[ad];
      if (x && (x.tagName !== 'SELECT' || [...x.options].some(o => o.value === deger))) x.value = deger;
    }
    $$('[aria-pressed]', yeni).forEach((b, i) => { if (basili[i]) b.setAttribute('aria-pressed', basili[i]); });
  }
  KAYAN.forEach((q, i) => { const e = yer[i] && $(q, kok); if (e) { e.scrollLeft = yer[i][0]; e.scrollTop = yer[i][1]; } });
  scrollTo(0, y);
  const el = odak && $$(a.tagName, kok).filter(x => imza(x) === odak)[sira];
  if (el) el.focus({ preventScroll: true });
}

// İki kez basılınca çalışan silme düğmesi. İlk basışta düğme kırmızıya döner, soru yanında
// bir balonda çıkar; düğmenin boyu değişmez ki yanındakiler kaymasın.
let sorulan = null;
export const soruAcik = () => !!sorulan && sorulan.btn.isConnected;
function kaydi(e) { if (sorulan && e.target.contains(sorulan.btn)) soruyuKapat(); }
function soruyuKapat() {
  if (!sorulan) return;
  clearTimeout(sorulan.t);
  sorulan.btn.classList.remove('emin');
  sorulan.balon.remove();
  removeEventListener('scroll', kaydi, true);
  sorulan = null;
}
export function ikiKez(btn, fn, metin = 'Silinsin mi?') {
  if (btn.classList.contains('emin')) { soruyuKapat(); fn(); return; }
  soruyuKapat();
  btn.classList.add('emin');
  const balon = document.createElement('div');
  balon.className = 'balon';
  balon.setAttribute('role', 'status');
  balon.textContent = metin + ' Onaylamak için tekrar basın.';
  document.body.appendChild(balon);
  const r = btn.getBoundingClientRect(), w = balon.offsetWidth, h = balon.offsetHeight;
  const ustte = r.top - h - 10 > 8;
  const sol = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  balon.style.left = sol + 'px';
  balon.style.top = (ustte ? r.top - h - 8 : r.bottom + 8) + 'px';
  balon.style.transformOrigin = (r.left + r.width / 2 - sol) + 'px ' + (ustte ? '100%' : '0');
  balon.classList.add('acik');
  sorulan = { btn, balon, t: setTimeout(soruyuKapat, 4500) };
  setTimeout(() => sorulan && addEventListener('scroll', kaydi, true), 0);
}
document.addEventListener('pointerdown', e => { if (sorulan && !sorulan.btn.contains(e.target)) soruyuKapat(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') soruyuKapat(); });

// Medyanın küçük gösterimdeki dosyası: videonun kapağı, fotoğrafın küçük kopyası (yoksa kendisi).
export function kucukUrl(m) {
  return '/medya/' + encodeURIComponent(m.type === 'video' ? m.poster : (m.kucuk || m.file));
}
export function kucukHtml(m) {
  return m.type === 'video' && !m.poster
    ? `<video src="/medya/${encodeURIComponent(m.file)}#t=1" muted preload="metadata"></video>`
    : `<img src="${kucukUrl(m)}" alt="" loading="lazy" decoding="async">`;
}

// Pano sabit 1920 piksele çizilip kutuya ölçeklenir. Kutunun boyu değişince (pencere, yan panel)
// yeniden çizmeden yalnızca ölçeği düzeltir.
const olcuGozcu = 'ResizeObserver' in window ? new ResizeObserver(list => {
  for (const { target: box } of list) {
    const h = box.firstElementChild;
    if (!h || !h.classList.contains('pn-holder')) continue;
    const w = parseFloat(h.style.width), y = parseFloat(h.style.height), bw = box.clientWidth, bh = box.clientHeight;
    const k = Math.min(bw / w, bh / y);
    if (!k) continue;
    h.style.transform = 'scale(' + k + ')';
    h.style.left = (bw - w * k) / 2 + 'px';
    h.style.top = (bh - y * k) / 2 + 'px';
  }
}) : null;
export function panoCiz(box, board, ctx) {
  const r = P.mount(box, board, ctx);
  if (olcuGozcu) olcuGozcu.observe(box);
  return r;
}

// Şeritteki kesit: içerik, kesit boyunca yan yana tam kareler halinde görünür (kurgu programlarındaki
// gibi). İlk kare bir kez çizilir, kalanlar onun kopyasıdır; kesit genişleyip daralınca kare sayısı uyar.
const seritGozcu = 'ResizeObserver' in window ? new ResizeObserver(list => { for (const { target } of list) kareSay(target); }) : null;
function kopyaSil(k) { if (olcuGozcu) olcuGozcu.unobserve(k); k.remove(); }
function kareSay(kare) {
  if (!kare.isConnected) { if (seritGozcu) seritGozcu.unobserve(kare); while (kare.children.length > 1) kopyaSil(kare.lastElementChild); return; }
  const ilk = kare.firstElementChild, w = ilk && ilk.offsetWidth;
  // Kapaksız video kopyalanmaz: her kopya videoyu yeniden indirirdi
  const n = !w || !ilk.firstElementChild || ilk.querySelector('video') ? 1 : Math.min(12, Math.ceil(kare.clientWidth / w));
  while (kare.children.length > n) kopyaSil(kare.lastElementChild);
  while (kare.children.length < n) {
    const k = ilk.cloneNode(true);
    k.removeAttribute('data-kucuk');
    k.setAttribute('aria-hidden', 'true');
    kare.append(k);
    if (olcuGozcu && k.firstElementChild.classList.contains('pn-holder')) olcuGozcu.observe(k);
  }
}
export function seritCiz(ilk, type, refId) {
  const kare = ilk.parentElement;
  while (kare.children.length > 1) kopyaSil(kare.lastElementChild);
  kucukGorsel(ilk, type, refId);
  kareSay(kare);
  if (seritGozcu) seritGozcu.observe(kare);
}

// Bir pano/medya öğesinin küçük görselini kutuya çizer.
export function kucukGorsel(box, type, refId, orientation = 'landscape') {
  if (type === 'board') {
    const b = store.board(refId);
    if (!b) { box.innerHTML = ''; return; }
    panoCiz(box, b, store.ctx(orientation));
    return;
  }
  const m = store.media(refId);
  if (!m) { box.innerHTML = ''; return; }
  box.innerHTML = kucukHtml(m);
}

// Kutuların görünür olunca çizilmesi (çok sayıda pano önizlemesi sayfayı yormasın).
// Görünenler sıraya girer; her karede yalnızca birkaç milisaniyelik çizim yapılır, sayfa donmaz.
const sira = [];
let siraCalisiyor = false;
function siradakiler() {
  const t0 = performance.now();
  while (sira.length && performance.now() - t0 < 6) {
    const el = sira.shift();
    if (el.isConnected && el._ciz) el._ciz();
  }
  if (sira.length) requestAnimationFrame(siradakiler); else siraCalisiyor = false;
}
export function sirayaAl(el, fn) {
  if (fn) el._ciz = fn;
  if (!sira.includes(el)) sira.push(el);
  if (!siraCalisiyor) { siraCalisiyor = true; requestAnimationFrame(siradakiler); }
}
const gozcu = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { gozcu.unobserve(e.target); sirayaAl(e.target); }
}, { rootMargin: '600px' }) : null;
export function gorununceCiz(box, fn) {
  box._ciz = fn;
  if (gozcu) gozcu.observe(box); else fn();
}

// ---------------------------------------------------------------- Gün planı
// TV'deki kuralın aynısı (public/tv/oynatici.js: inWindow, activePlaylist)
const dakika = hhmm => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? +m[1] * 60 + +m[2] : null; };
export function aralikta(r, gun, dk) {
  if (!r) return true;
  const a = dakika(r.from), b = dakika(r.to);
  if (r.days && r.days.length && !r.days.includes(gun)) {
    // Gece yarısını geçen aralıkta dünün kuralı sürüyor olabilir
    if (!(a != null && b != null && b < a && dk < b && r.days.includes((gun + 6) % 7))) return false;
  }
  if (a == null || b == null || a === b) return true;
  return a < b ? dk >= a && dk < b : dk >= a || dk < b;
}
export function plandaki(s, gun, dk) {
  for (const r of s.schedule || []) if (r.playlistId && aralikta(r, gun, dk) && store.playlist(r.playlistId)) return store.playlist(r.playlistId);
  return store.playlist(s.playlistId);
}
// Gün 06:00'da başlar (gece yarısından sonrası önceki iş günü). Ardışık aynı akış tek blok olur.
export const GUN_BASI = 360;
export function gunPlani(s, gun) {
  const out = [];
  for (let i = 0; i < 1440; i++) {
    const dk = (GUN_BASI + i) % 1440, g = GUN_BASI + i >= 1440 ? (gun + 1) % 7 : gun;
    const p = plandaki(s, g, dk) || null, son = out[out.length - 1];
    if (son && son.akis === p) son.sure++; else out.push({ akis: p, bas: i, sure: 1 });
  }
  return out;
}
export function simdikiGun() {
  const n = new Date(), dk = n.getHours() * 60 + n.getMinutes();
  return dk < GUN_BASI ? { gun: (n.getDay() + 6) % 7, yer: dk + 1440 - GUN_BASI, dk } : { gun: n.getDay(), yer: dk - GUN_BASI, dk };
}
// Akıştaki bir içeriğin süresi (saniye); video kendi boyunda oynar
export function ogeSuresi(it) {
  if (it.duration > 0) return it.duration;
  const m = store.media(it.refId);
  return (m && m.duration) || 30;
}
export const saatYaz = sn => { sn = Math.max(0, Math.floor(sn)); return Math.floor(sn / 60) + ':' + String(sn % 60).padStart(2, '0'); };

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
