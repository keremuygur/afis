// Logo arka planı kaldırma: tamamen tarayıcıda, internete çıkmadan.
// Kenardan başlayarak arka plan rengine benzeyen pikselleri şeffaflaştırır, kenarları yumuşatır,
// yarı saydam piksellerden arka plan rengini geri çıkarır (hale kalmasın) ve boşlukları kırpar.

export function yukleResim(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Görsel açılamadı'));
    img.src = src;
  });
}

export function resimVerisi(img, max = 1600) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

// Kenar piksellerinden arka plan rengini tahmin eder.
export function arkaPlanRengi(data) {
  const { width: w, height: h, data: d } = data;
  let r = 0, g = 0, b = 0, n = 0, seffaf = 0;
  const ekle = (x, y) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 20) { seffaf++; return; }
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
  };
  const adim = Math.max(1, Math.floor(Math.min(w, h) / 60));
  for (let x = 0; x < w; x += adim) { ekle(x, 0); ekle(x, h - 1); }
  for (let y = 0; y < h; y += adim) { ekle(0, y); ekle(w - 1, y); }
  return { renk: n ? [r / n, g / n, b / n] : [255, 255, 255], zatenSeffaf: seffaf > (seffaf + n) * 0.5 };
}

export function piksel(data, x, y) {
  const i = (y * data.width + x) * 4;
  return [data.data[i], data.data[i + 1], data.data[i + 2], data.data[i + 3]];
}

export function isle(src, { renk, tolerans = 40, yumusak = 14, mod = 'kenar', kirp = true }) {
  const w = src.width, h = src.height;
  const out = new ImageData(new Uint8ClampedArray(src.data), w, h);
  const d = out.data;
  const [kr, kg, kb] = renk;
  const ust = tolerans + yumusak;
  const uzak = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    const dr = d[i] - kr, dg = d[i + 1] - kg, db = d[i + 2] - kb;
    // insan gözüne yakın ağırlıklı uzaklık
    uzak[p] = Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db) * 1.6;
  }
  const hedef = new Uint8Array(w * h);
  if (mod === 'her') {
    for (let p = 0; p < w * h; p++) if (uzak[p] <= ust) hedef[p] = 1;
  } else {
    // kenarlardan taşma (flood fill)
    const kuyruk = new Int32Array(w * h);
    let bas = 0, son = 0;
    const it = p => { if (!hedef[p] && uzak[p] <= ust) { hedef[p] = 1; kuyruk[son++] = p; } };
    for (let x = 0; x < w; x++) { it(x); it((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { it(y * w); it(y * w + w - 1); }
    while (bas < son) {
      const p = kuyruk[bas++];
      const x = p % w, y = (p - x) / w;
      if (uzak[p] > tolerans) continue; // yumuşak bantta durur, içeri yayılmaz
      if (x > 0) it(p - 1);
      if (x < w - 1) it(p + 1);
      if (y > 0) it(p - w);
      if (y < h - 1) it(p + w);
    }
  }
  for (let p = 0; p < w * h; p++) {
    if (!hedef[p]) continue;
    const i = p * 4;
    const a = uzak[p] <= tolerans ? 0 : Math.min(1, (uzak[p] - tolerans) / Math.max(1, yumusak));
    if (a <= 0) { d[i + 3] = 0; continue; }
    // arka plan rengini yarı saydam pikselden çıkar
    for (let c = 0; c < 3; c++) {
      const v = (d[i + c] - (1 - a) * renk[c]) / a;
      d[i + c] = Math.max(0, Math.min(255, v));
    }
    d[i + 3] = Math.round(d[i + 3] * a);
  }
  return kirp ? kirpBosluk(out) : out;
}

export function kirpBosluk(img) {
  const { width: w, height: h, data: d } = img;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return img;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').putImageData(img, 0, 0);
  return c.getContext('2d').getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
}

export function pngBlob(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').putImageData(img, 0, 0);
  return new Promise(r => c.toBlob(r, 'image/png'));
}

// Logodaki baskın renkler (palet önerisi için)
export function baskinRenkler(img, adet = 6) {
  const d = img.data;
  const kova = new Map();
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] < 200) continue;
    const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3);
    kova.set(k, (kova.get(k) || 0) + 1);
  }
  const sirali = [...kova.entries()].sort((a, b) => b[1] - a[1]);
  const out = [];
  for (const [k] of sirali) {
    const r = ((k >> 10) & 31) * 8 + 4, g = ((k >> 5) & 31) * 8 + 4, b = (k & 31) * 8 + 4;
    if (out.every(o => Math.hypot(o[0] - r, o[1] - g, o[2] - b) > 64)) out.push([r, g, b]);
    if (out.length >= adet) break;
  }
  return out.map(c => '#' + c.map(v => Math.min(255, v).toString(16).padStart(2, '0')).join(''));
}
