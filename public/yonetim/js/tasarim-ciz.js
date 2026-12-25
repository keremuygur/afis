// Tasarım çizici: bir tasarımı (arka plan + katmanlar) tuvale çizer.
// Aynı kod hem stüdyodaki önizlemede hem JPG/MP4 dışa aktarmada kullanılır; ekranda ne görülüyorsa dosyada o çıkar.
// Ölçüler tasarım pikselidir (ör. 1920×1080); çizerken `olcek` ile ekran ya da dosya boyutuna çevrilir.

export const YAZILAR = [
  { id: 'Mont', ad: 'Montserrat', kalin: [400, 500, 600, 700] },
  { id: 'Oswald', ad: 'Oswald', kalin: [500, 600] },
  { id: 'Franklin', ad: 'Libre Franklin', kalin: [300, 400, 500, 700, 800] },
  { id: 'Work', ad: 'Work Sans', kalin: [400, 500, 600, 700] },
  { id: 'Eczar', ad: 'Eczar', kalin: [400, 600] },
  { id: 'Merri', ad: 'Merriweather', kalin: [300, 400] },
  { id: 'Abril', ad: 'Abril Fatface', kalin: [400] },
  { id: 'Fis', ad: 'JetBrains Mono', kalin: [400, 500, 700] }
];
export const KALIN_AD = { 300: 'İnce', 400: 'Normal', 500: 'Orta', 600: 'Yarı kalın', 700: 'Kalın', 800: 'Çok kalın' };

export function yaziBul(id) { return YAZILAR.find(y => y.id === id) || YAZILAR[0]; }
// Yazı tipinde olmayan kalınlık istenirse en yakınını kullan
export function kalinlik(yazi, k) {
  const l = yaziBul(yazi).kalin;
  return l.reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a), l[0]);
}

export const GIRISLER = [
  { id: 'yok', ad: 'Yok' },
  { id: 'belir', ad: 'Belirerek' },
  { id: 'yukari', ad: 'Aşağıdan kayarak' },
  { id: 'sol', ad: 'Soldan kayarak' },
  { id: 'sag', ad: 'Sağdan kayarak' },
  { id: 'buyu', ad: 'Büyüyerek' },
  { id: 'daktilo', ad: 'Daktilo (yalnız metin)' }
];

// ---------------------------------------------------------------- Kaynaklar
// Görseller bir kez yüklenir; video katmanının kaynağı dışarıdan verilir (stüdyonun <video> öğesi).
const gorseller = new Map();   // dosya adı -> { img, hazir, soz } (aynı medyanın küçük kopyası ayrı durur)

export function gorselAl(m) {
  if (!m) return null;
  let g = gorseller.get(m.file);
  if (!g) {
    const img = new Image();
    img.decoding = 'async';
    g = { img, hazir: false };
    g.soz = new Promise(coz => {
      img.onload = () => { g.hazir = true; coz(g); };
      img.onerror = () => coz(g);
    });
    img.src = '/medya/' + encodeURIComponent(m.file);
    gorseller.set(m.file, g);
  }
  return g;
}

// Tasarımdaki bütün görsellerin ve yazı tiplerinin yüklenmesini bekler (dışa aktarmadan önce)
export async function kaynaklariHazirla(d, medyaBul) {
  const isler = [];
  for (const k of d.katmanlar) {
    if (k.tur === 'gorsel') { const g = gorselAl(medyaBul(k.mediaId)); if (g) isler.push(g.soz); }
    if (k.tur === 'metin') isler.push(document.fonts.load(fontMetni(k, 40)).catch(() => {}));
  }
  await Promise.all(isler);
}

// ---------------------------------------------------------------- Yardımcılar
const sinir = (v, a, b) => Math.min(b, Math.max(a, v));
// cubic-bezier(0.23, 1, 0.32, 1)'e yakın, güçlü bir yavaşlayarak duruş
const yavasla = p => 1 - Math.pow(1 - p, 4);

export function fontMetni(k, boyut) {
  return `${k.italik ? 'italic ' : ''}${kalinlik(k.yazi, k.kalin || 400)} ${boyut}px "${k.yazi}"`;
}

function dolguStili(ctx, d, w, h) {
  if (!d) return 'transparent';
  if (d.tur === 'gecis') {
    const a = ((d.aci || 0) - 90) * Math.PI / 180;
    const r = Math.abs(w / 2 * Math.cos(a)) + Math.abs(h / 2 * Math.sin(a));
    const g = ctx.createLinearGradient(-Math.cos(a) * r, -Math.sin(a) * r, Math.cos(a) * r, Math.sin(a) * r);
    g.addColorStop(0, d.renk);
    g.addColorStop(1, d.renk2 || d.renk);
    return g;
  }
  return d.renk;
}

function golgeUygula(ctx, golge, olcek) {
  if (!golge || !golge.acik) return;
  ctx.shadowColor = golge.renk || 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = (golge.bulanik ?? 24) * olcek;
  ctx.shadowOffsetX = (golge.x || 0) * olcek;
  ctx.shadowOffsetY = (golge.y ?? 8) * olcek;
}
function golgeKapat(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; }

function yuvarlakDortgen(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else {
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
}

function yildiz(ctx, w, h, uc = 14, ic = 0.8) {
  ctx.beginPath();
  for (let i = 0; i < uc * 2; i++) {
    const a = (i / (uc * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? ic : 1;
    const x = Math.cos(a) * r * w / 2, y = Math.sin(a) * r * h / 2;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

// ---------------------------------------------------------------- Metin yerleşimi
const olcuTuvali = document.createElement('canvas').getContext('2d');

// Metni kutu genişliğine göre satırlara böler; katmanın yüksekliğini de buradan hesaplarız.
export function metinDuzeni(k) {
  const ctx = olcuTuvali;
  const boyut = k.boyut || 64;
  ctx.font = fontMetni(k, boyut);
  if ('letterSpacing' in ctx) ctx.letterSpacing = ((k.aralik || 0) * boyut / 1000) + 'px';
  const pay = k.zemin && k.zemin.acik ? (k.zemin.pay ?? 0.35) * boyut : 0;
  const genislik = Math.max(10, k.w - pay * 2);
  let metin = String(k.metin ?? '');
  if (k.buyuk) metin = metin.toLocaleUpperCase('tr');
  const satirlar = [];
  for (const parca of metin.split('\n')) {
    const kelimeler = parca.split(/(\s+)/);
    let satir = '';
    for (const kel of kelimeler) {
      const deneme = satir + kel;
      if (satir && ctx.measureText(deneme.trimEnd()).width > genislik && kel.trim()) {
        satirlar.push(satir.trimEnd());
        satir = kel.trimStart();
        // Tek kelime kutuya sığmıyorsa harf harf böl
        while (ctx.measureText(satir).width > genislik && satir.length > 1) {
          let n = satir.length - 1;
          while (n > 1 && ctx.measureText(satir.slice(0, n)).width > genislik) n--;
          satirlar.push(satir.slice(0, n));
          satir = satir.slice(n);
        }
      } else satir = deneme;
    }
    satirlar.push(satir.trimEnd());
  }
  const satirBoyu = boyut * (k.satir || 1.2);
  const h = satirlar.length * satirBoyu + pay * 2;
  // En uzun satırın genişliği: yazının kutu içinde gerçekte kapladığı yer
  const enGenis = satirlar.reduce((m, x) => Math.max(m, ctx.measureText(x).width), 0) + pay * 2;
  return { satirlar, satirBoyu, boyut, pay, h, enGenis };
}

// ---------------------------------------------------------------- Hareket
// t: tasarımın başından itibaren saniye; null ise her şey son hâlinde (durağan görüntü)
function girisDurumu(k, t) {
  const g = k.giris;
  if (t == null || !g || g.tur === 'yok') return { a: 1, dx: 0, dy: 0, s: 1, p: 1 };
  const ham = sinir((t - (g.gecikme || 0)) / Math.max(0.05, g.sure || 0.8), 0, 1);
  const e = yavasla(ham);
  const yol = Math.max(40, Math.min(160, (k.h || 100) * 0.4));
  switch (g.tur) {
    case 'belir': return { a: e, dx: 0, dy: 0, s: 1, p: 1 };
    case 'yukari': return { a: e, dx: 0, dy: (1 - e) * yol, s: 1, p: 1 };
    case 'sol': return { a: e, dx: -(1 - e) * yol * 1.5, dy: 0, s: 1, p: 1 };
    case 'sag': return { a: e, dx: (1 - e) * yol * 1.5, dy: 0, s: 1, p: 1 };
    case 'buyu': return { a: e, dx: 0, dy: 0, s: 0.86 + 0.14 * e, p: 1 };
    case 'daktilo': return { a: ham > 0 ? 1 : 0, dx: 0, dy: 0, s: 1, p: ham };
    default: return { a: 1, dx: 0, dy: 0, s: 1, p: 1 };
  }
}

export function hareketliMi(d) {
  return d.katmanlar.some(k => !k.gizli && ((k.giris && k.giris.tur !== 'yok') || (k.tur === 'gorsel' && k.kenBurns)));
}

// ---------------------------------------------------------------- Katmanlar
function metinCiz(ctx, k, o, durum) {
  const dz = metinDuzeni(k);
  const { satirlar, satirBoyu, boyut, pay } = dz;
  const w = k.w, h = dz.h;
  if (k.zemin && k.zemin.acik) {
    golgeUygula(ctx, k.golge, o.olcek);
    ctx.fillStyle = k.zemin.renk || '#000';
    yuvarlakDortgen(ctx, -w / 2, -h / 2, w, h, (k.zemin.yaricap ?? 0.2) * boyut);
    ctx.fill();
    golgeKapat(ctx);
  }
  ctx.font = fontMetni(k, boyut);
  if ('letterSpacing' in ctx) ctx.letterSpacing = ((k.aralik || 0) * boyut / 1000) + 'px';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = k.hiza === 'center' ? 'center' : k.hiza === 'right' ? 'right' : 'left';
  const x = k.hiza === 'center' ? 0 : k.hiza === 'right' ? w / 2 - pay : -w / 2 + pay;
  // Yazının görsel ortasını satır kutusunun ortasına koy
  const ust = -h / 2 + pay + satirBoyu / 2 + boyut * 0.35;
  let kalan = durum.p < 1 ? Math.floor(satirlar.join('').length * durum.p) : Infinity;
  if (!(k.zemin && k.zemin.acik)) golgeUygula(ctx, k.golge, o.olcek);
  for (let i = 0; i < satirlar.length; i++) {
    let s = satirlar[i];
    if (kalan !== Infinity) { if (kalan <= 0) break; s = s.slice(0, kalan); kalan -= satirlar[i].length; }
    const y = ust + i * satirBoyu;
    if (k.kontur && k.kontur.k > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = k.kontur.k * 2;
      ctx.strokeStyle = k.kontur.renk || '#000';
      ctx.strokeText(s, x, y);
      golgeKapat(ctx);
    }
    ctx.fillStyle = k.renk || '#fff';
    ctx.fillText(s, x, y);
  }
  golgeKapat(ctx);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function sekilCiz(ctx, k, o) {
  const w = k.w, h = k.h;
  golgeUygula(ctx, k.golge, o.olcek);
  ctx.fillStyle = dolguStili(ctx, k.dolgu, w, h);
  ctx.strokeStyle = (k.kenar && k.kenar.renk) || '#000';
  ctx.lineWidth = (k.kenar && k.kenar.k) || 0;
  if (k.bicim === 'cizgi') {
    ctx.beginPath();
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, h);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.moveTo(-w / 2 + h / 2, 0); ctx.lineTo(w / 2 - h / 2, 0);
    ctx.stroke();
    golgeKapat(ctx);
    return;
  }
  if (k.bicim === 'elips') { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); }
  else if (k.bicim === 'yildiz') yildiz(ctx, w, h, k.uc || 14, 0.82);
  else yuvarlakDortgen(ctx, -w / 2, -h / 2, w, h, k.yaricap || 0);
  const doldur = k.dolgu && k.dolgu.tur !== 'yok';
  if (doldur) { ctx.fill(); golgeKapat(ctx); }
  // Dolgusuz şekilde gölge kenar çizgisine uygulanır (ör. parlayan çerçeve)
  if (k.kenar && k.kenar.k > 0) ctx.stroke();
  golgeKapat(ctx);
}

function renkFiltresi(r) {
  if (!r) return 'none';
  const f = [];
  if (r.p) f.push(`brightness(${1 + r.p / 200})`);
  if (r.k) f.push(`contrast(${1 + r.k / 200})`);
  if (r.d) f.push(`saturate(${1 + r.d / 100})`);
  if (r.b) f.push(`blur(${r.b}px)`);
  return f.length ? f.join(' ') : 'none';
}

// Görselin kaynak dikdörtgeni: kapla (cover) modunda odak noktası ve yakınlaştırma ile kırpılır
export function gorselKirpma(k, sw, sh) {
  const w = k.w, h = k.h;
  if (k.sigdir === 'sigdir') return null;
  const olc = Math.max(w / sw, h / sh) * (k.yakin || 1);
  const gw = w / olc, gh = h / olc;
  const ox = k.odak ? k.odak.x : 0.5, oy = k.odak ? k.odak.y : 0.5;
  return { sx: (sw - gw) * ox, sy: (sh - gh) * oy, sw: gw, sh: gh };
}

function gorselCiz(ctx, k, o, kaynak, t, sure) {
  const w = k.w, h = k.h;
  if (!kaynak) {
    // Görsel yoksa yer tutucu
    ctx.fillStyle = 'rgba(128,128,128,0.25)';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    return;
  }
  const { el, sw, sh } = kaynak;
  const r = k.yaricap || 0;
  golgeUygula(ctx, k.golge, o.olcek);
  if (k.golge && k.golge.acik) {
    // Gölge için önce görsel biçiminde dolu bir şekil çiz, sonra görseli üstüne koy
    ctx.fillStyle = '#000';
    yuvarlakDortgen(ctx, -w / 2, -h / 2, w, h, r);
    ctx.fill();
    golgeKapat(ctx);
  }
  ctx.save();
  yuvarlakDortgen(ctx, -w / 2, -h / 2, w, h, r);
  ctx.clip();
  ctx.scale(k.aynaX ? -1 : 1, k.aynaY ? -1 : 1);
  if (k.kenBurns && t != null) {
    const z = 1 + 0.08 * sinir(t / Math.max(1, sure || 10), 0, 1);
    ctx.scale(z, z);
  }
  ctx.filter = renkFiltresi(k.renkAyar);
  const kr = gorselKirpma(k, sw, sh);
  if (kr) ctx.drawImage(el, kr.sx, kr.sy, kr.sw, kr.sh, -w / 2, -h / 2, w, h);
  else {
    const olc = Math.min(w / sw, h / sh);
    ctx.drawImage(el, -sw * olc / 2, -sh * olc / 2, sw * olc, sh * olc);
  }
  ctx.filter = 'none';
  ctx.restore();
  if (k.kenar && k.kenar.k > 0) {
    ctx.lineWidth = k.kenar.k;
    ctx.strokeStyle = k.kenar.renk || '#fff';
    yuvarlakDortgen(ctx, -w / 2 + k.kenar.k / 2, -h / 2 + k.kenar.k / 2, w - k.kenar.k, h - k.kenar.k, Math.max(0, r - k.kenar.k / 2));
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- Tasarım
/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} d  tasarım
 * @param {object} o
 * @param {number} o.olcek  tasarım pikselinden tuval pikseline
 * @param {number|null} o.t  saniye; null = durağan son hâl
 * @param {(id: string) => object} o.medyaBul
 * @param {(k: object) => ({el, sw, sh}|null)} [o.videoKaynak]  video katmanı için o anki kare
 * @param {Set<string>} [o.gizle]  çizilmeyecek katmanlar (ör. üstünde yazılan metin)
 * @param {object} [o.kirpilan]  kırpma modundaki katman: dışta kalan kısmı soluk gösterilir
 * @param {number} [o.x]  tasarımın tuvaldeki sol üst köşesi (tuval pikseli; stüdyoda kaydırma için)
 * @param {number} [o.y]
 * @param {() => void} [o.yuklenince]  henüz yüklenmemiş bir görsel yüklenince çağrılır
 */
export function tasarimCiz(ctx, d, o) {
  const W = d.w, H = d.h;
  ctx.save();
  ctx.setTransform(o.olcek, 0, 0, o.olcek, o.x || 0, o.y || 0);
  ctx.imageSmoothingQuality = 'high';
  // Tuvalin dışına taşan kısımlar dosyada da görünmez
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  // Arka plan
  const a = d.arka || { tur: 'renk', renk: '#111' };
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.fillStyle = dolguStili(ctx, a.tur === 'gecis' ? a : { tur: 'renk', renk: a.renk }, W, H);
  ctx.fillRect(-W / 2, -H / 2, W, H);
  ctx.restore();

  for (const k of d.katmanlar) {
    if (k.gizli || (o.gizle && o.gizle.has(k.id))) continue;
    const durum = girisDurumu(k, o.t);
    if (durum.a <= 0) continue;
    if (k.tur === 'metin') k.h = metinDuzeni(k).h;
    ctx.save();
    ctx.translate(k.x + k.w / 2 + durum.dx, k.y + k.h / 2 + durum.dy);
    ctx.rotate((k.don || 0) * Math.PI / 180);
    if (durum.s !== 1) ctx.scale(durum.s, durum.s);
    ctx.globalAlpha = sinir((k.opak ?? 1) * durum.a, 0, 1);
    if (k.karisim) ctx.globalCompositeOperation = k.karisim;
    if (k.tur === 'metin') metinCiz(ctx, k, o, durum);
    else if (k.tur === 'sekil') sekilCiz(ctx, k, o);
    else if (k.tur === 'gorsel' || k.tur === 'video') {
      let kaynak = null;
      if (k.tur === 'video') kaynak = o.videoKaynak ? o.videoKaynak(k) : null;
      else {
        const g = gorselAl(o.medyaBul(k.mediaId));
        if (g && g.hazir) kaynak = { el: g.img, sw: g.img.naturalWidth, sh: g.img.naturalHeight };
        else if (g && o.yuklenince) g.soz.then(o.yuklenince);
      }
      if (o.kirpilan === k && kaynak && k.sigdir !== 'sigdir') kirpmaHayaleti(ctx, k, kaynak);
      gorselCiz(ctx, k, o, kaynak, o.t, d.sure);
    }
    ctx.restore();
  }
  ctx.restore();
}

// Kırpma modunda görselin çerçeve dışında kalan kısmını soluk gösterir
function kirpmaHayaleti(ctx, k, { el, sw, sh }) {
  const kr = gorselKirpma(k, sw, sh);
  const olc = k.w / kr.sw;
  ctx.save();
  ctx.scale(k.aynaX ? -1 : 1, k.aynaY ? -1 : 1);
  ctx.globalAlpha *= 0.32;
  ctx.drawImage(el, -k.w / 2 - kr.sx * olc, -k.h / 2 - kr.sy * olc, sw * olc, sh * olc);
  ctx.restore();
}
