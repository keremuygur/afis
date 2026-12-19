// Tasarım stüdyosu: katmanlı fotoğraf, video ve tasarım düzenleyici.
// Metin, şekil, görsel, logo ve video katmanları; taşıma, boyutlandırma, döndürme, hizalama çizgileri,
// geri al/yinele, kırpma, renk ayarları, giriş hareketleri ve JPG/MP4 olarak kaydetme.
// Çizim tasarim-ciz.js'te: ekranda görünen ile dosyaya yazılan aynı koddan çıkar.
import { $, $$, esc, api, store, bildir, markOwnWrite } from './ortak.js';
import { dosyaYukle } from './medya.js';
import { medyaSecici } from './panolar.js';
import { YAZILAR, KALIN_AD, GIRISLER, kaynaklariHazirla, metinDuzeni, hareketliMi, tasarimCiz, yaziBul, kalinlik, gorselKirpma, fontMetni } from './tasarim-ciz.js';
import { SABLONLAR, OLCULER, yeniTasarim, metinKatmani, sekilKatmani, gorselKatmani } from './sablonlar.js';
import { videoDestegi, kodlayiciAyari, videoUret, animasyonUret } from './video-yaz.js';

const P = window.Pano;
const sinir = (v, a, b) => Math.min(b, Math.max(a, v));
const ZOOMLAR = [0.1, 0.17, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.5, 2, 3, 4];
const TASLAK = 'menu-ekran:tasarim-taslak';
const medyaBul = id => store.media(id);

// ---------------------------------------------------------------- Simgeler
const SVG = {
  geri: '<path d="M15 5l-7 7 7 7"/>',
  geriAl: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  yinele: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  eksi: '<path d="M5 12h14"/>',
  arti: '<path d="M12 5v14M5 12h14"/>',
  oynat: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  dur: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
  goz: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  gozYok: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  kilit: '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  kilitAcik: '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7a4 4 0 0 1 7.7-1.5"/>',
  kopya: '<rect x="8.5" y="8.5" width="12" height="12" rx="1.5"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
  sil: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  one: '<rect x="8" y="8" width="12" height="12" rx="1.5" fill="currentColor" fill-opacity="0.2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  arka: '<rect x="4" y="4" width="12" height="12" rx="1.5"/><path d="M20 8v11a1 1 0 0 1-1 1H8"/>',
  hSol: '<path d="M4 3v18"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="7" height="4" rx="1"/>',
  hOrta: '<path d="M12 3v18"/><rect x="5" y="6" width="14" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>',
  hSag: '<path d="M20 3v18"/><rect x="5" y="6" width="12" height="4" rx="1"/><rect x="10" y="14" width="7" height="4" rx="1"/>',
  hUst: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="12" rx="1"/><rect x="14" y="7" width="4" height="7" rx="1"/>',
  hDorta: '<path d="M3 12h18"/><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>',
  hAlt: '<path d="M3 20h18"/><rect x="6" y="5" width="4" height="12" rx="1"/><rect x="14" y="10" width="4" height="7" rx="1"/>',
  dYatay: '<path d="M3 4v16M21 4v16"/><rect x="9" y="7" width="6" height="10" rx="1"/>',
  dDikey: '<path d="M4 3h16M4 21h16"/><rect x="7" y="9" width="10" height="6" rx="1"/>',
  aynaX: '<path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 7L4 12l5 5z"/><path d="M15 7l5 5-5 5z" fill="currentColor" fill-opacity="0.2"/>',
  aynaY: '<path d="M3 12h18" stroke-dasharray="2 2.5"/><path d="M7 9l5-5 5 5z"/><path d="M7 15l5 5 5-5z" fill="currentColor" fill-opacity="0.2"/>',
  kirp: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M2 6h14a2 2 0 0 1 2 2v14"/>',
  metin: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  sekil: '<rect x="3" y="9" width="10" height="11" rx="1"/><circle cx="16" cy="8" r="5"/>',
  gorsel: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="M21 16l-5.5-5.5L5 20"/>',
  video: '<rect x="2.5" y="5" width="13" height="14" rx="1.5"/><path d="M15.5 10l6-3.5v11l-6-3.5"/>',
  tutamak: '<circle cx="9" cy="6" r="1.2" fill="currentColor"/><circle cx="15" cy="6" r="1.2" fill="currentColor"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="18" r="1.2" fill="currentColor"/><circle cx="15" cy="18" r="1.2" fill="currentColor"/>',
  hSolM: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  hOrtaM: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  hSagM: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  yukle: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  uyari: '<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4M12 17v.5"/>'
};
const svg = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[n]}</svg>`;

// ---------------------------------------------------------------- Durum
let kok = null;          // .st
let d = null;            // düzenlenen tasarım
let secili = [];         // seçili katman id'leri
let donus = '#/tasarim';
let kaynakId = null;     // tasarım bir fotoğraf/videodan başladıysa o dosya
let kirli = false;
const gecmis = { geri: [], ileri: [], anahtar: null, zaman: 0 };
const g = { zoom: null, panX: 0, panY: 0, olc: 1, ox: 0, oy: 0, cw: 0, ch: 0, dpr: 1 };
let tuval, ctx, ust, orta, yaziKap;
let cizIstek = 0;
let onizT = null;        // önizleme zamanı (sn); null = son hâl
let oynat = null;        // süren önizleme
let vEl = null;          // video tasarımının kaynağı
let islem = null;        // süren işaretçi işlemi
const dokunuslar = new Map();
let yaziyor = null;      // { k, ta, oncesi }
let kirpilan = null;     // kırpma modundaki katman
let kirpOncesi = null;
let kayitta = null;
let panoKopya = null;    // kopyalanan katmanlar (JSON)
let solSekme = 'ekle';
let gozlem = null;
let taslakT = 0;
let uzerinde = null;     // fare altındaki katman
let kilavuzlar = [];
let bosluk = false;      // boşluk tuşu basılı: sürükleyince tuval kayar
let acikPop = null;
const yuklenenFont = new Set();

export function aktifMi() { return !!kok; }

// ---------------------------------------------------------------- Açma ve kapatma
/**
 * @param {HTMLElement} main
 * @param {object} o  { tasarimId } | { medyaId } | { yeni: { olcu, sablon } } | { taslak: true }; ayrıca donus
 */
export function ac(main, o = {}) {
  kapat();
  donus = o.donus || '#/tasarim';
  kaynakId = null;
  let t = null;
  let taslakVar = null;
  const taslak = taslakOku();
  if (o.taslak) {
    if (!taslak) { location.hash = '#/tasarim'; return; }
    t = taslak.d; kaynakId = taslak.kaynakId || null; donus = taslak.donus || donus;
  } else if (o.tasarimId) {
    const kayitli = store.design(o.tasarimId);
    if (!kayitli) return bulunamadi(main, 'Tasarım bulunamadı. Silinmiş olabilir.');
    t = kopya(kayitli);
    if (taslak && taslak.d.id === t.id && taslak.zaman > (kayitli.updatedAt || 0)) taslakVar = taslak;
  } else if (o.medyaId) {
    const m = store.media(o.medyaId);
    if (!m) return bulunamadi(main, 'Dosya bulunamadı. Silinmiş olabilir.');
    const tas = m.tasarimId && store.design(m.tasarimId);
    if (tas) t = kopya(tas);
    else { t = medyadanTasarim(m); kaynakId = m.id; }
  } else {
    const olcu = OLCULER.find(x => x.id === (o.yeni && o.yeni.olcu)) || OLCULER[0];
    const sablon = o.yeni && o.yeni.sablon !== 'bos' ? o.yeni.sablon : null;
    t = yeniTasarim(olcu.w, olcu.h, sablon, sablonBaglami(null));
  }
  d = normallestir(t);
  kirli = !!o.taslak;
  secili = [];
  gecmis.geri = []; gecmis.ileri = []; gecmis.anahtar = null;
  g.zoom = null; g.panX = g.panY = 0;
  onizT = null;
  solSekme = d.katmanlar.length ? 'katman' : 'ekle';
  if (o.taslak) solSekme = 'katman';
  kur(main);
  if (taslakVar) taslakTeklif(taslakVar);
}

export function kapat() {
  if (!kok) return;
  if (kayitta) { kayitta.iptal = true; if (kayitta.is) kayitta.is.durdur(); kayitta = null; }
  oynatDurdur();
  if (yaziyor) yaziBitir();
  if (kirpilan) kirpBitir();
  popKapat();
  if (kirli) { taslakKaydet(); bildir('Kaydedilmemiş değişiklikler taslak olarak saklandı'); }
  clearTimeout(taslakT);
  if (gozlem) gozlem.disconnect();
  gozlem = null;
  document.removeEventListener('keydown', tus);
  document.removeEventListener('keyup', tusBirak);
  document.removeEventListener('paste', yapistirOlay);
  document.removeEventListener('pointerdown', popDisari, true);
  window.removeEventListener('beforeunload', ayrilma);
  document.fonts.removeEventListener('loadingdone', istekCiz);
  if (vEl) { vEl.pause(); vEl.removeAttribute('src'); vEl.load(); vEl = null; }
  cancelAnimationFrame(cizIstek); cizIstek = 0;
  document.body.classList.remove('studyo-acik');
  kok = null; d = null; secili = []; islem = null; dokunuslar.clear(); uzerinde = null;
}

function bulunamadi(main, metin) {
  main.innerHTML = `<div class="bas"><a class="geri" href="${esc(donus)}">${svg('geri')}Geri</a></div>
    <section class="fis bos-durum"><h2>${esc(metin)}</h2><p><a href="#/tasarim">Tasarım stüdyosuna dön</a></p></section>`;
}

const kopya = o => JSON.parse(JSON.stringify(o));

function normallestir(t) {
  t.sure = t.sure || 10;
  t.arka = t.arka || { tur: 'renk', renk: '#191b1a' };
  t.katmanlar = (t.katmanlar || []).filter(Boolean);
  t.ad = t.ad || 'Yeni tasarım';
  return t;
}

function medyadanTasarim(m) {
  const yatay = !(m.w && m.h) || m.w >= m.h;
  const W = yatay ? 1920 : 1080, H = yatay ? 1080 : 1920;
  const t = { id: null, ad: m.name, w: W, h: H, sure: 10, video: null, mediaId: null, arka: { tur: 'renk', renk: '#000000' }, katmanlar: [] };
  t.katmanlar.push(gorselKatmani({ ad: m.name, tur: m.type === 'video' ? 'video' : 'gorsel', mediaId: m.id, x: 0, y: 0, w: W, h: H }));
  if (m.type === 'video') {
    const son = Math.min(m.duration || 10, 120);
    t.video = { mediaId: m.id, bas: 0, son };
    t.sure = son;
  }
  return t;
}

function sablonBaglami(t) {
  const s = store.db.settings;
  const logo = s.logoId ? store.media(s.logoId) : null;
  let gorsel = null;
  if (t) {
    const k = t.katmanlar.find(x => x.tur === 'gorsel' && !x.logo && store.media(x.mediaId));
    if (k) gorsel = store.media(k.mediaId);
  }
  if (!gorsel) gorsel = store.db.media.find(m => m.type === 'image' && m.id !== s.logoId) || null;
  return { settings: s, logo, gorsel };
}

// ---------------------------------------------------------------- İskelet
function kur(main) {
  document.body.classList.add('studyo-acik');
  main.innerHTML = `
  <div class="st" data-mobil="ekle">
    <header class="st-bas">
      <a class="st-geri" href="${esc(donus)}" data-act="geri-git" aria-label="Geri">${svg('geri')}</a>
      <input class="st-ad" data-ad maxlength="80" aria-label="Tasarım adı">
      <span class="st-durum mono" data-durum></span>
      <span class="bosluk"></span>
      <div class="st-grup">
        <button class="st-ikon" data-act="geri-al" aria-label="Geri al" title="Geri al (Ctrl+Z)">${svg('geriAl')}</button>
        <button class="st-ikon" data-act="yinele" aria-label="Yinele" title="Yinele (Ctrl+Shift+Z)">${svg('yinele')}</button>
      </div>
      <div class="st-grup st-zoom">
        <button class="st-ikon" data-act="uzak" aria-label="Uzaklaştır" title="Uzaklaştır (Ctrl −)">${svg('eksi')}</button>
        <button class="st-zoom-deger mono" data-act="sigdir" data-zoom title="Ekrana sığdır (Ctrl+0)">100%</button>
        <button class="st-ikon" data-act="yakin" aria-label="Yakınlaştır" title="Yakınlaştır (Ctrl +)">${svg('arti')}</button>
      </div>
      <span class="st-olcu mono" data-olcu></span>
      <div class="st-kaydet-kap">
        <button class="btn btn-ana" data-act="kaydet-ac">Kaydet</button>
        <div class="st-pop st-kaydet" data-kaydet-pop hidden></div>
      </div>
    </header>
    <aside class="st-sol">
      <div class="st-sekmeler" role="tablist" aria-label="Stüdyo bölümleri">
        <button role="tab" data-sekme="ekle">Ekle</button>
        <button role="tab" data-sekme="sablon">Şablonlar</button>
        <button role="tab" data-sekme="katman">Katmanlar</button>
        <button role="tab" data-sekme="ozellik" class="st-mobil">Düzenle</button>
      </div>
      <div class="st-sol-icerik" data-sol></div>
    </aside>
    <div class="st-orta" data-orta>
      <canvas data-tuval></canvas>
      <div class="st-ust" data-ust></div>
      <div class="st-yazi-kap" data-yazi-kap></div>
      <div class="st-bilgi" data-taslak hidden></div>
      <div class="st-birak" data-birak-ipucu>Bırakın: tasarıma eklenir</div>
    </div>
    <aside class="st-sag" data-ozellik></aside>
    <div class="st-zaman" data-zaman hidden></div>
  </div>`;
  kok = $('.st', main);
  tuval = $('[data-tuval]', kok);
  ctx = tuval.getContext('2d');
  ust = $('[data-ust]', kok);
  orta = $('[data-orta]', kok);
  yaziKap = $('[data-yazi-kap]', kok);
  $('[data-ad]', kok).value = d.ad;

  kok.addEventListener('click', tikla);
  $('[data-ad]', kok).addEventListener('input', e => { d.ad = e.target.value; kirliYap(); });
  const sag = $('[data-ozellik]', kok);
  sag.addEventListener('input', panelGirdi);
  sag.addEventListener('change', panelGirdi);
  orta.addEventListener('pointerdown', basildi);
  orta.addEventListener('pointermove', oynadi);
  orta.addEventListener('pointerup', birakti);
  orta.addEventListener('pointercancel', birakti);
  orta.addEventListener('pointerleave', () => { if (!islem && uzerinde) { uzerinde = null; istekCiz(); } });
  orta.addEventListener('dblclick', ciftTik);
  orta.addEventListener('wheel', teker, { passive: false });
  orta.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); orta.classList.add('birakilir'); } });
  orta.addEventListener('dragleave', e => { if (e.target === orta) orta.classList.remove('birakilir'); });
  orta.addEventListener('drop', birakildi);
  document.addEventListener('keydown', tus);
  document.addEventListener('keyup', tusBirak);
  document.addEventListener('paste', yapistirOlay);
  window.addEventListener('beforeunload', ayrilma);
  document.fonts.addEventListener('loadingdone', istekCiz);
  gozlem = new ResizeObserver(() => { olc(); istekCiz(); if (yaziyor) yaziKonumla(); });
  gozlem.observe(orta);

  if (d.video) videoHazirla();
  sekmeAc(solSekme);
  ozellikCiz();
  zamanCiz();
  basGuncelle();
  olc();
  istekCiz();
  document.title = (d.ad || 'Tasarım') + ' · Tasarım stüdyosu';
}

function ayrilma(e) { if (kirli || kayitta) { taslakKaydet(); e.preventDefault(); e.returnValue = ''; } }

// ---------------------------------------------------------------- Görünüm (yakınlaştırma, kaydırma)
function olc() {
  if (!kok) return;
  const r = orta.getBoundingClientRect();
  g.cw = r.width; g.ch = r.height;
  g.dpr = Math.min(2, window.devicePixelRatio || 1);
  tuval.width = Math.max(1, Math.round(g.cw * g.dpr));
  tuval.height = Math.max(1, Math.round(g.ch * g.dpr));
  tuval.style.width = g.cw + 'px';
  tuval.style.height = g.ch + 'px';
  yerles();
}

function sigdirOlcek() {
  const pay = g.cw < 600 ? 14 : 44;
  return Math.max(0.02, Math.min((g.cw - pay * 2) / d.w, (g.ch - pay * 2) / d.h));
}

function yerles() {
  g.olc = g.zoom == null ? sigdirOlcek() : g.zoom;
  const sw = d.w * g.olc, sh = d.h * g.olc;
  if (g.zoom == null) { g.panX = 0; g.panY = 0; }
  else {
    // Tasarımın bir kısmı her zaman görünür kalsın
    const mx = Math.max(0, (sw - g.cw) / 2) + g.cw * 0.4;
    const my = Math.max(0, (sh - g.ch) / 2) + g.ch * 0.4;
    g.panX = sinir(g.panX, -mx, mx);
    g.panY = sinir(g.panY, -my, my);
  }
  g.ox = (g.cw - sw) / 2 + g.panX;
  g.oy = (g.ch - sh) / 2 + g.panY;
  const z = kok && $('[data-zoom]', kok);
  if (z) z.textContent = Math.round(g.olc * 100) + '%';
}

// Ekrandaki bir noktayı sabit tutarak yakınlaştırır
function zoomYap(yeni, px = g.cw / 2, py = g.ch / 2) {
  if (yeni == null) { g.zoom = null; yerles(); istekCiz(); yaziKonumla(); return; }
  yeni = sinir(yeni, 0.05, 6);
  const dx = (px - g.ox) / g.olc, dy = (py - g.oy) / g.olc;
  g.zoom = yeni;
  g.panX = px - dx * yeni - (g.cw - d.w * yeni) / 2;
  g.panY = py - dy * yeni - (g.ch - d.h * yeni) / 2;
  yerles(); istekCiz(); yaziKonumla();
}
function zoomAdim(yon) {
  const z = g.olc;
  const s = yon > 0 ? ZOOMLAR.find(x => x > z + 0.001) : [...ZOOMLAR].reverse().find(x => x < z - 0.001);
  zoomYap(s || z);
}

function teker(e) {
  e.preventDefault();
  if (kirpilan && !e.ctrlKey && !e.metaKey) {
    // Kırpma modunda tekerlek görseli yakınlaştırır
    onceKaydet('kirp-yakin');
    kirpilan.yakin = sinir((kirpilan.yakin || 1) * Math.exp(-e.deltaY * 0.002), 1, 5);
    degisti();
    return;
  }
  const r = orta.getBoundingClientRect();
  if (e.ctrlKey || e.metaKey) {
    // İki parmakla yakınlaştırma (dokunmatik yüzey) ve Ctrl + tekerlek
    zoomYap(g.olc * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    return;
  }
  if (g.zoom == null) g.zoom = g.olc;
  g.panX -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
  g.panY -= e.shiftKey && !e.deltaX ? 0 : e.deltaY;
  yerles(); istekCiz(); yaziKonumla();
}

// ---------------------------------------------------------------- Çizim
function istekCiz() { if (!cizIstek && kok) cizIstek = requestAnimationFrame(ciz); }

function fontlariYukle() {
  for (const k of d.katmanlar) {
    if (k.tur !== 'metin') continue;
    const f = fontMetni(k, 40);
    if (yuklenenFont.has(f)) continue;
    yuklenenFont.add(f);
    document.fonts.load(f).then(istekCiz, () => {});
  }
}

function videoKaynak(k) {
  if (!vEl || !d.video || k.mediaId !== d.video.mediaId || vEl.readyState < 2) return null;
  return { el: vEl, sw: vEl.videoWidth, sh: vEl.videoHeight };
}

function ciz() {
  cizIstek = 0;
  if (!kok) return;
  const s = g.dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, tuval.width, tuval.height);
  // Kâğıdın gölgesi
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.38)';
  ctx.shadowBlur = 28 * s;
  ctx.shadowOffsetY = 8 * s;
  ctx.fillStyle = '#000';
  ctx.fillRect(g.ox * s, g.oy * s, d.w * g.olc * s, d.h * g.olc * s);
  ctx.restore();
  fontlariYukle();
  tasarimCiz(ctx, d, {
    olcek: g.olc * s, x: g.ox * s, y: g.oy * s, t: onizT, medyaBul, videoKaynak,
    gizle: yaziyor ? new Set([yaziyor.k.id]) : null, kirpilan, yuklenince: istekCiz
  });
  ustCiz();
}

// Seçim kutuları, tutamaklar, hizalama çizgileri: tuvalin üstünde HTML olarak
function kutuStil(k, pay = 0) {
  const o = g.olc;
  const w = k.w * o + pay * 2, h = k.h * o + pay * 2;
  const cx = g.ox + (k.x + k.w / 2) * o, cy = g.oy + (k.y + k.h / 2) * o;
  return `left:${(cx - w / 2).toFixed(1)}px;top:${(cy - h / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:rotate(${k.don || 0}deg)`;
}

function ustCiz() {
  let h = '';
  const o = g.olc;
  const sec = seciliKatmanlar();
  if (uzerinde && !islem && !secili.includes(uzerinde.id) && d.katmanlar.includes(uzerinde) && !uzerinde.gizli) {
    h += `<div class="st-uzerinde" style="${kutuStil(uzerinde)}"></div>`;
  }
  if (onizT == null && !yaziyor) {
    if (kirpilan) {
      h += `<div class="st-kirpma" style="${kutuStil(kirpilan)}"><span>Sürükleyerek kaydırın · tekerlekle yakınlaştırın · Enter ile bitirin</span></div>`;
    } else if (sec.length === 1) {
      const k = sec[0];
      const tut = k.kilit ? [] : k.tur === 'metin' ? ['nw', 'ne', 'se', 'sw', 'e', 'w'] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      const kucuk = k.w * o < 40 || k.h * o < 40;
      h += `<div class="st-secim${k.kilit ? ' kilitli' : ''}" style="${kutuStil(k)}">${tut.filter(t => !kucuk || t.length === 2).map(t => `<i class="st-tut t-${t}" data-tut="${t}"></i>`).join('')}${k.kilit ? '' : '<i class="st-don" data-tut="don" title="Döndür (Shift: 15°)"></i>'}</div>`;
    } else if (sec.length > 1) {
      for (const k of sec) h += `<div class="st-secim coklu" style="${kutuStil(k)}"></div>`;
      const b = sinirKutusu(sec);
      h += `<div class="st-grup-kutu" style="left:${g.ox + b.x1 * o}px;top:${g.oy + b.y1 * o}px;width:${(b.x2 - b.x1) * o}px;height:${(b.y2 - b.y1) * o}px"></div>`;
    }
  }
  for (const c of kilavuzlar) {
    if (c.x != null) h += `<i class="st-kilavuz dik" style="left:${(g.ox + c.x * o).toFixed(1)}px;top:${g.oy}px;height:${d.h * o}px"></i>`;
    else h += `<i class="st-kilavuz yat" style="top:${(g.oy + c.y * o).toFixed(1)}px;left:${g.ox}px;width:${d.w * o}px"></i>`;
  }
  if (islem && islem.tur === 'kutu' && islem.oynadi) {
    const x1 = Math.min(islem.bx, islem.x), y1 = Math.min(islem.by, islem.y);
    h += `<div class="st-cerceve" style="left:${g.ox + x1 * o}px;top:${g.oy + y1 * o}px;width:${Math.abs(islem.x - islem.bx) * o}px;height:${Math.abs(islem.y - islem.by) * o}px"></div>`;
  }
  if (islem && islem.etiket) {
    h += `<span class="st-etiket mono" style="left:${islem.ex}px;top:${islem.ey}px">${esc(islem.etiket)}</span>`;
  }
  ust.innerHTML = h;
}

// ---------------------------------------------------------------- Geometri
function seciliKatmanlar() { return secili.map(id => d.katmanlar.find(k => k.id === id)).filter(Boolean); }
function tekSecili() { const s = seciliKatmanlar(); return s.length === 1 ? s[0] : null; }

function koseler(k) {
  const a = (k.don || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const lx = u * k.w / 2, ly = v * k.h / 2;
    return [cx + lx * c - ly * s, cy + lx * s + ly * c];
  });
}
function sinirKutusu(list) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const k of list) for (const [x, y] of koseler(k)) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
  return { x1, y1, x2, y2, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
}
function icinde(k, p) {
  const a = -(k.don || 0) * Math.PI / 180;
  const dx = p.x - (k.x + k.w / 2), dy = p.y - (k.y + k.h / 2);
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  const pay = 4 / g.olc;  // ince çizgiler de tutulabilsin
  return Math.abs(lx) <= k.w / 2 + pay && Math.abs(ly) <= k.h / 2 + pay;
}
function vur(p, kilitliDahil = false) {
  for (let i = d.katmanlar.length - 1; i >= 0; i--) {
    const k = d.katmanlar[i];
    if (k.gizli || (k.kilit && !kilitliDahil)) continue;
    if (icinde(k, p)) return k;
  }
  return null;
}
function nokta(e) {
  const r = orta.getBoundingClientRect();
  const sx = e.clientX - r.left, sy = e.clientY - r.top;
  return { sx, sy, x: (sx - g.ox) / g.olc, y: (sy - g.oy) / g.olc };
}

// Taşırken tuval kenarlarına, ortasına ve diğer katmanlara yapışma
function yapisma(kutu, haric) {
  const esik = 6 / g.olc;
  const xs = [0, d.w / 2, d.w], ys = [0, d.h / 2, d.h];
  for (const k of d.katmanlar) {
    if (k.gizli || haric.includes(k.id)) continue;
    const b = sinirKutusu([k]);
    xs.push(b.x1, b.cx, b.x2); ys.push(b.y1, b.cy, b.y2);
  }
  const en = (degerler, cizgiler) => {
    let iyi = null;
    for (const v of degerler) for (const c of cizgiler) {
      const f = c - v;
      if (Math.abs(f) <= esik && (!iyi || Math.abs(f) < Math.abs(iyi.f))) iyi = { f, c };
    }
    return iyi;
  };
  return { x: en([kutu.x1, kutu.cx, kutu.x2], xs), y: en([kutu.y1, kutu.cy, kutu.y2], ys), xs, ys };
}

// ---------------------------------------------------------------- İşaretçi
function basildi(e) {
  if (kayitta) return;
  if (e.target.closest('.st-yazi')) return;
  if (yaziyor) yaziBitir();
  popKapat();
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
  dokunuslar.set(e.pointerId, { x: e.clientX, y: e.clientY });
  orta.setPointerCapture(e.pointerId);
  if (dokunuslar.size === 2) { tutamBasla(); return; }
  if (dokunuslar.size > 2) return;
  oynatDurdur();
  const p = nokta(e);
  if (e.button === 1 || bosluk) {
    if (g.zoom == null) g.zoom = g.olc;
    islem = { tur: 'kaydir', bx: e.clientX, by: e.clientY, px: g.panX, py: g.panY };
    orta.classList.add('kaydiriyor');
    e.preventDefault();
    return;
  }
  const tut = e.target.closest('[data-tut]');
  const tek = tekSecili();
  if (tut && tek) {
    islem = tut.dataset.tut === 'don' ? donmeBasla(tek, p) : boyutBasla(tek, tut.dataset.tut);
    return;
  }
  if (kirpilan) {
    if (icinde(kirpilan, p)) {
      islem = { tur: 'kirp', k: kirpilan, bx: p.x, by: p.y, odak: { ...(kirpilan.odak || { x: 0.5, y: 0.5 }) } };
      return;
    }
    kirpBitir();
  }
  const k = vur(p);
  if (k) {
    let tikTek = false;
    if (e.shiftKey) {
      secili = secili.includes(k.id) ? secili.filter(x => x !== k.id) : [...secili, k.id];
      secimDegisti();
      if (!secili.includes(k.id)) return;
    } else if (!secili.includes(k.id)) { secili = [k.id]; secimDegisti(); }
    else tikTek = secili.length > 1;
    if (e.pointerType === 'touch' && kok.dataset.mobil !== 'ozellik' && matchMedia('(max-width: 860px)').matches) mobilSekme('ozellik');
    islem = {
      tur: 'tasi', bx: p.x, by: p.y, oynadi: false, tikTek, hedef: k.id, oncesi: anlik(),
      baslar: seciliKatmanlar().filter(x => !x.kilit).map(x => ({ k: x, x: x.x, y: x.y }))
    };
  } else {
    islem = { tur: 'kutu', bx: p.x, by: p.y, x: p.x, y: p.y, oynadi: false, onceki: e.shiftKey ? [...secili] : [] };
    if (!e.shiftKey && secili.length) { secili = []; secimDegisti(); }
  }
}

function oynadi(e) {
  if (dokunuslar.has(e.pointerId)) dokunuslar.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!islem) {
    if (e.pointerType === 'mouse' && !kayitta) {
      const k = vur(nokta(e));
      if (k !== uzerinde) { uzerinde = k; istekCiz(); }
      orta.style.cursor = bosluk ? 'grab' : k ? (secili.includes(k.id) ? 'move' : 'pointer') : '';
    }
    return;
  }
  const p = nokta(e);
  switch (islem.tur) {
    case 'tutam': tutamSurdur(); break;
    case 'kaydir':
      g.panX = islem.px + (e.clientX - islem.bx);
      g.panY = islem.py + (e.clientY - islem.by);
      yerles(); istekCiz(); yaziKonumla();
      break;
    case 'tasi': tasimaSurdur(p, e); break;
    case 'boyut': boyutSurdur(p, e); break;
    case 'don': donmeSurdur(p, e); break;
    case 'kirp': kirpSurdur(p); break;
    case 'kutu': {
      islem.x = p.x; islem.y = p.y;
      if (!islem.oynadi && Math.hypot(p.x - islem.bx, p.y - islem.by) * g.olc > 4) islem.oynadi = true;
      if (!islem.oynadi) return;
      const x1 = Math.min(islem.bx, p.x), x2 = Math.max(islem.bx, p.x), y1 = Math.min(islem.by, p.y), y2 = Math.max(islem.by, p.y);
      const icerdekiler = d.katmanlar.filter(k => {
        if (k.gizli || k.kilit) return false;
        const b = sinirKutusu([k]);
        return b.x2 >= x1 && b.x1 <= x2 && b.y2 >= y1 && b.y1 <= y2;
      }).map(k => k.id);
      const yeni = [...new Set([...islem.onceki, ...icerdekiler])];
      if (yeni.join() !== secili.join()) { secili = yeni; secimDegisti(true); }
      istekCiz();
      break;
    }
  }
}

function birakti(e) {
  dokunuslar.delete(e.pointerId);
  if (!islem) return;
  if (islem.tur === 'tutam') { if (dokunuslar.size < 2) islem = null; return; }
  const bitti = islem;
  islem = null;
  kilavuzlar = [];
  orta.classList.remove('kaydiriyor');
  if (bitti.tur === 'tasi' && !bitti.oynadi && bitti.tikTek && !e.shiftKey) { secili = [bitti.hedef]; secimDegisti(); }
  if (bitti.tur === 'kirp') { /* geçmiş kırpma bitince eklenir */ }
  else if (bitti.oncesi && bitti.oncesi !== anlik()) { gecmisEkle(bitti.oncesi); }
  if (bitti.tur !== 'kaydir' && bitti.tur !== 'kutu') ozellikCiz();
  istekCiz();
}

function tutamBasla() {
  const [a, b] = [...dokunuslar.values()];
  const r = orta.getBoundingClientRect();
  // Süren bir işlemi geri al: iki parmak yakınlaştırma içindir
  if (islem && islem.oncesi && islem.oncesi !== anlik()) uygula(islem.oncesi, true);
  const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  islem = { tur: 'tutam', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: g.olc, dx: (mx - g.ox) / g.olc, dy: (my - g.oy) / g.olc };
  kilavuzlar = [];
}
function tutamSurdur() {
  const [a, b] = [...dokunuslar.values()];
  if (!a || !b) return;
  const r = orta.getBoundingClientRect();
  const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  const z = sinir(islem.z0 * Math.hypot(a.x - b.x, a.y - b.y) / islem.d0, 0.05, 6);
  g.zoom = z;
  g.panX = mx - islem.dx * z - (g.cw - d.w * z) / 2;
  g.panY = my - islem.dy * z - (g.ch - d.h * z) / 2;
  yerles(); istekCiz(); yaziKonumla();
}

function tasimaSurdur(p, e) {
  let dx = p.x - islem.bx, dy = p.y - islem.by;
  if (!islem.oynadi) {
    if (Math.hypot(dx, dy) * g.olc < (e.pointerType === 'touch' ? 6 : 3)) return;
    islem.oynadi = true;
    uzerinde = null;
  }
  if (!islem.baslar.length) return;
  if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
  kilavuzlar = [];
  if (!e.altKey) {
    const kutu = sinirKutusu(islem.baslar.map(b => ({ ...b.k, x: b.x + dx, y: b.y + dy })));
    const y = yapisma(kutu, islem.baslar.map(b => b.k.id));
    if (y.x && !(e.shiftKey && dx === 0)) { dx += y.x.f; kilavuzlar.push({ x: y.x.c }); }
    if (y.y && !(e.shiftKey && dy === 0)) { dy += y.y.f; kilavuzlar.push({ y: y.y.c }); }
  }
  for (const b of islem.baslar) { b.k.x = b.x + dx; b.k.y = b.y + dy; }
  degisti();
}

function boyutBasla(k, yon) {
  return {
    tur: 'boyut', k, yon, oncesi: anlik(),
    sx: yon.includes('e') ? 1 : yon.includes('w') ? -1 : 0,
    sy: yon.includes('s') ? 1 : yon.includes('n') ? -1 : 0,
    k0: { x: k.x, y: k.y, w: k.w, h: k.h, boyut: k.boyut }
  };
}

function boyutSurdur(p, e) {
  const { k, k0, sx, sy } = islem;
  const a = (k.don || 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  const c0x = k0.x + k0.w / 2, c0y = k0.y + k0.h / 2;
  const vx = p.x - c0x, vy = p.y - c0y;
  const lx = vx * cos + vy * sin, ly = -vx * sin + vy * cos;
  const ax = -sx * k0.w / 2, ay = -sy * k0.h / 2;   // sabit kalan kenar (yerel)
  const enAz = 8;
  let w = sx ? Math.max(enAz, sx * (lx - ax)) : k0.w;
  let h = sy ? Math.max(enAz, sy * (ly - ay)) : k0.h;
  const kose = sx !== 0 && sy !== 0;
  const medya = k.tur === 'gorsel' || k.tur === 'video';
  const oranli = k.tur === 'metin' ? kose : medya ? (kose !== e.shiftKey) : (kose && e.shiftKey);
  kilavuzlar = [];
  const duz = Math.abs((k.don || 0) % 360) < 0.01;
  if (!oranli && duz && !e.altKey) {
    // Hareket eden kenarı kılavuzlara yapıştır
    const y = yapisma({ x1: NaN, cx: NaN, x2: NaN, y1: NaN, cy: NaN, y2: NaN }, [k.id]);
    const esik = 6 / g.olc;
    const yakin = (v, liste) => { let iyi = null; for (const c of liste) if (Math.abs(c - v) <= esik && (iyi == null || Math.abs(c - v) < Math.abs(iyi - v))) iyi = c; return iyi; };
    if (sx === 1) { const c = yakin(k0.x + w, y.xs); if (c != null) { w = c - k0.x; kilavuzlar.push({ x: c }); } }
    if (sx === -1) { const c = yakin(k0.x + k0.w - w, y.xs); if (c != null) { w = k0.x + k0.w - c; kilavuzlar.push({ x: c }); } }
    if (sy === 1 && k.tur !== 'metin') { const c = yakin(k0.y + h, y.ys); if (c != null) { h = c - k0.y; kilavuzlar.push({ y: c }); } }
    if (sy === -1 && k.tur !== 'metin') { const c = yakin(k0.y + k0.h - h, y.ys); if (c != null) { h = k0.y + k0.h - c; kilavuzlar.push({ y: c }); } }
  }
  let s = 1;
  if (oranli) {
    if (kose) {
      // Köşeden: işaretçinin köşegen üzerindeki izdüşümü
      s = ((sx * (lx - ax)) * k0.w + (sy * (ly - ay)) * k0.h) / (k0.w * k0.w + k0.h * k0.h);
    } else s = sx ? w / k0.w : h / k0.h;
    s = Math.max(enAz / Math.min(k0.w, k0.h), s);
    w = k0.w * s; h = k0.h * s;
  }
  if (k.tur === 'metin') {
    if (kose) { k.boyut = Math.max(6, Math.round(k0.boyut * s * 10) / 10); k.w = k0.w * s; }
    else k.w = w;
    w = k.w;
    h = metinDuzeni(k).h;
    k.h = h;
  } else { k.w = w; k.h = h; }
  // Yeni merkez: sabit kenar yerinde kalır. Metinde yan tutamakla üst kenar sabit kalır.
  const cx = sx ? ax + sx * w / 2 : 0;
  const cy = sy ? ay + sy * h / 2 : (k.tur === 'metin' ? (h - k0.h) / 2 : 0);
  const wx = c0x + cx * cos - cy * sin, wy = c0y + cx * sin + cy * cos;
  k.x = wx - w / 2; k.y = wy - h / 2;
  islem.etiket = k.tur === 'metin' && kose ? Math.round(k.boyut) + ' px yazı' : Math.round(k.w) + ' × ' + Math.round(k.h);
  islem.ex = p.sx + 14; islem.ey = p.sy + 14;
  degisti();
}

function donmeBasla(k, p) {
  const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
  return { tur: 'don', k, cx, cy, a0: Math.atan2(p.y - cy, p.x - cx), d0: k.don || 0, oncesi: anlik() };
}
function donmeSurdur(p, e) {
  const a = Math.atan2(p.y - islem.cy, p.x - islem.cx);
  let v = islem.d0 + (a - islem.a0) * 180 / Math.PI;
  v = ((v % 360) + 540) % 360 - 180;
  if (e.shiftKey) v = Math.round(v / 15) * 15;
  else { const m = Math.round(v / 45) * 45; if (Math.abs(v - m) < 3) v = m; }
  if (v === -180) v = 180;
  islem.k.don = Math.round(v * 10) / 10;
  islem.etiket = Math.round(islem.k.don) + '°';
  islem.ex = p.sx + 14; islem.ey = p.sy + 14;
  degisti();
}

function ciftTik(e) {
  if (kayitta || e.target.closest('.st-yazi')) return;
  const k = vur(nokta(e));
  if (!k) return;
  if (k.tur === 'metin') yaziBasla(k);
  else if ((k.tur === 'gorsel' || k.tur === 'video') && k.sigdir !== 'sigdir') kirpBasla(k);
}

// ---------------------------------------------------------------- Metni yerinde düzenleme
function yaziBasla(k) {
  if (k.kilit || kayitta) return;
  if (kirpilan) kirpBitir();
  if (yaziyor) yaziBitir();
  oynatDurdur();
  secili = [k.id];
  const ta = document.createElement('textarea');
  ta.className = 'st-yazi';
  ta.value = k.metin;
  ta.spellcheck = false;
  ta.setAttribute('aria-label', 'Metin');
  yaziKap.appendChild(ta);
  yaziyor = { k, ta, oncesi: anlik() };
  yaziKonumla();
  ta.focus();
  ta.select();
  ta.addEventListener('input', () => { k.metin = ta.value; k.h = metinDuzeni(k).h; degisti(); yaziKonumla(); const m = $('[data-p="metin"]', kok); if (m) m.value = ta.value; });
  ta.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); yaziBitir(); }
  });
  ta.addEventListener('blur', () => { if (yaziyor && yaziyor.ta === ta) yaziBitir(); });
  secimDegisti();
}

function yaziKonumla() {
  if (!yaziyor) return;
  const { k, ta } = yaziyor;
  const dz = metinDuzeni(k);
  const o = g.olc;
  const z = k.zemin && k.zemin.acik;
  Object.assign(ta.style, {
    left: (g.ox + k.x * o) + 'px', top: (g.oy + k.y * o) + 'px',
    width: (k.w * o) + 'px', height: (dz.h * o) + 'px',
    transform: `rotate(${k.don || 0}deg)`,
    font: fontMetni(k, dz.boyut * o),
    lineHeight: (dz.satirBoyu * o) + 'px',
    letterSpacing: ((k.aralik || 0) * dz.boyut / 1000 * o) + 'px',
    color: k.renk, textAlign: k.hiza || 'left', padding: (dz.pay * o) + 'px',
    textTransform: k.buyuk ? 'uppercase' : 'none',
    background: z ? k.zemin.renk : 'transparent',
    borderRadius: z ? ((k.zemin.yaricap ?? 0.2) * dz.boyut * o) + 'px' : '0',
    caretColor: k.renk
  });
}

function yaziBitir() {
  if (!yaziyor) return;
  const { k, ta, oncesi } = yaziyor;
  yaziyor = null;
  ta.remove();
  if (!String(k.metin).trim()) {
    d.katmanlar = d.katmanlar.filter(x => x !== k);
    secili = secili.filter(id => id !== k.id);
  }
  if (anlik() !== oncesi) gecmisEkle(oncesi);
  degisti({ panel: true, sol: true });
  orta.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- Kırpma
function kaynakOlcu(k) {
  if (k.tur === 'video') return vEl && vEl.videoWidth ? { sw: vEl.videoWidth, sh: vEl.videoHeight } : null;
  const m = store.media(k.mediaId);
  return m && m.w && m.h ? { sw: m.w, sh: m.h } : null;
}
function kirpBasla(k) {
  if (k.kilit || !kaynakOlcu(k)) return;
  if (yaziyor) yaziBitir();
  if (k.sigdir === 'sigdir') { onceKaydet(null); k.sigdir = 'kapla'; }
  kirpilan = k;
  kirpOncesi = anlik();
  secili = [k.id];
  secimDegisti();
  istekCiz();
}
function kirpSurdur(p) {
  const k = islem.k;
  const ol = kaynakOlcu(k);
  if (!ol) return;
  const kr = gorselKirpma({ ...k, odak: islem.odak }, ol.sw, ol.sh);
  if (!kr) return;
  const a = (k.don || 0) * Math.PI / 180;
  const dx = p.x - islem.bx, dy = p.y - islem.by;
  let ldx = dx * Math.cos(a) + dy * Math.sin(a), ldy = -dx * Math.sin(a) + dy * Math.cos(a);
  if (k.aynaX) ldx = -ldx;
  if (k.aynaY) ldy = -ldy;
  const f = kr.sw / k.w;
  const tx = ol.sw - kr.sw, ty = ol.sh - kr.sh;
  k.odak = {
    x: tx > 0.5 ? sinir(islem.odak.x - ldx * f / tx, 0, 1) : 0.5,
    y: ty > 0.5 ? sinir(islem.odak.y - ldy * f / ty, 0, 1) : 0.5
  };
  degisti();
}
function kirpBitir() {
  if (!kirpilan) return;
  kirpilan = null;
  if (kirpOncesi && kirpOncesi !== anlik()) gecmisEkle(kirpOncesi);
  kirpOncesi = null;
  ozellikCiz();
  istekCiz();
}

// ---------------------------------------------------------------- Geçmiş
function anlik() {
  return JSON.stringify({ w: d.w, h: d.h, sure: d.sure, arka: d.arka, katmanlar: d.katmanlar, video: d.video, paletId: d.paletId || null });
}
function gecmisEkle(s) {
  gecmis.geri.push(s);
  if (gecmis.geri.length > 100) gecmis.geri.shift();
  gecmis.ileri = [];
  gecmis.anahtar = null;
  basGuncelle();
}
// Panelden art arda gelen değişiklikleri (kaydırıcı sürüklemek gibi) tek adımda toplar
function onceKaydet(anahtar) {
  const simdi = Date.now();
  if (anahtar && gecmis.anahtar === anahtar && simdi - gecmis.zaman < 1200) { gecmis.zaman = simdi; return; }
  gecmisEkle(anlik());
  gecmis.anahtar = anahtar;
  gecmis.zaman = simdi;
}
function uygula(s, sessiz) {
  const o = JSON.parse(s);
  // Aynı nesneleri koru ki süren işlemler kopmasın; içerik tamamen yenilenir
  d.w = o.w; d.h = o.h; d.sure = o.sure; d.arka = o.arka; d.katmanlar = o.katmanlar; d.video = o.video; d.paletId = o.paletId;
  secili = secili.filter(id => d.katmanlar.some(k => k.id === id));
  if (kirpilan) kirpilan = d.katmanlar.find(k => k.id === kirpilan.id) || null;
  if (!sessiz) { gecmis.anahtar = null; videoKontrol(); yerles(); degisti({ panel: true, sol: true, zaman: true }); }
}
function geriAl() {
  if (yaziyor) yaziBitir();
  if (kirpilan) kirpBitir();
  if (!gecmis.geri.length) return;
  gecmis.ileri.push(anlik());
  uygula(gecmis.geri.pop());
}
function yinele() {
  if (!gecmis.ileri.length) return;
  gecmis.geri.push(anlik());
  uygula(gecmis.ileri.pop());
}

// ---------------------------------------------------------------- Değişiklik ve taslak
function kirliYap() {
  if (!kok) return;
  kirli = true;
  const el = $('[data-durum]', kok);
  if (el) el.textContent = 'Kaydedilmedi';
  clearTimeout(taslakT);
  taslakT = setTimeout(taslakKaydet, 700);
}
function degisti(o = {}) {
  if (!kok) return;
  kirliYap();
  istekCiz();
  if (o.panel) ozellikCiz(); else ozellikSayilari();
  if (o.sol && solSekme === 'katman') katmanlarCiz();
  if (o.zaman || zamanTuru() !== (kok.dataset.zaman || '')) zamanCiz();
  basGuncelle();
}
function basGuncelle() {
  if (!kok) return;
  $('[data-act="geri-al"]', kok).disabled = !gecmis.geri.length;
  $('[data-act="yinele"]', kok).disabled = !gecmis.ileri.length;
  $('[data-olcu]', kok).textContent = d.w + '×' + d.h;
  if (!kirli) $('[data-durum]', kok).textContent = d.id ? '' : 'Yeni';
}
function taslakOku() {
  try { return JSON.parse(localStorage.getItem(TASLAK) || 'null'); } catch { return null; }
}
function taslakKaydet() {
  if (!d || !kirli) return;
  try { localStorage.setItem(TASLAK, JSON.stringify({ d, kaynakId, donus, zaman: Date.now() })); } catch { /* yer yoksa sessizce geç */ }
}
function taslakSil() { try { localStorage.removeItem(TASLAK); } catch { /* */ } }
export function taslakBilgisi() { return taslakOku(); }
export function taslagiSil() { taslakSil(); }

function taslakTeklif(t) {
  const el = $('[data-taslak]', kok);
  el.hidden = false;
  el.innerHTML = `<span>Bu tasarımda kaydetmediğiniz değişiklikler var.</span><button class="btn btn-kucuk btn-ana" data-act="taslak-yukle">Geri yükle</button><button class="btn btn-kucuk btn-sade" data-act="taslak-sil">Yok say</button>`;
  el._taslak = t;
}

// ---------------------------------------------------------------- Video kaynağı
function videoHazirla() {
  const m = d.video && store.media(d.video.mediaId);
  if (!m) return;
  if (vEl && vEl.dataset.id === m.id) return;
  if (vEl) { vEl.pause(); vEl.removeAttribute('src'); vEl.load(); }
  const v = document.createElement('video');
  vEl = v;
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.dataset.id = m.id;
  v.addEventListener('loadeddata', () => {
    if (vEl !== v || !d.video) return;
    const D = v.duration || 0;
    if (D && (!d.video.son || d.video.son > D)) d.video.son = D;
    d.video.bas = Math.min(d.video.bas || 0, Math.max(0, d.video.son - 0.5));
    d.sure = Math.round((d.video.son - d.video.bas) * 100) / 100;
    v.currentTime = d.video.bas;
    zamanCiz();
    kareleriCiz();
    istekCiz();
  });
  v.addEventListener('seeked', istekCiz);
  v.addEventListener('error', () => { if (vEl === v) bildir('Video açılamadı. Dosya bozuk ya da bu tarayıcı biçimini desteklemiyor olabilir.', true); });
  v.src = '/medya/' + encodeURIComponent(m.file);
}
function videoKontrol() {
  if (d.video) videoHazirla();
  else if (vEl) { vEl.pause(); vEl.removeAttribute('src'); vEl.load(); vEl = null; }
}

// ---------------------------------------------------------------- Katman işlemleri
function u() { return Math.min(d.w, d.h) / 1080; }
function acikMi(renk) {
  const h = hexAl(renk);
  const r = parseInt(h.slice(1, 3), 16), gg = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
  return (0.299 * r + 0.587 * gg + 0.114 * b) > 150;
}
function palet() { return (d.paletId && P.palettes.find(p => p.id === d.paletId)) || null; }
function yaziRengi() { const p = palet(); return p ? p.ink : acikMi(d.arka.renk) ? '#191b1a' : '#ffffff'; }
function vurguRengi() { const p = palet(); return p ? p.ac : '#ffb23e'; }
function fiyatYaz(v) {
  const s = store.db.settings || {};
  const c = s.currency || '₺';
  return s.currencyAfter === false ? c + v : v + ' ' + c;
}
const olcuCtx = document.createElement('canvas').getContext('2d');
function metinGenisligi(k) {
  olcuCtx.font = fontMetni(k, k.boyut);
  if ('letterSpacing' in olcuCtx) olcuCtx.letterSpacing = ((k.aralik || 0) * k.boyut / 1000) + 'px';
  const metin = k.buyuk ? String(k.metin).toLocaleUpperCase('tr') : String(k.metin);
  const w = Math.max(...metin.split('\n').map(s => olcuCtx.measureText(s).width));
  const pay = k.zemin && k.zemin.acik ? (k.zemin.pay ?? 0.35) * k.boyut : 0;
  return Math.ceil(w + pay * 2 + k.boyut * 0.1);
}

const METINLER = {
  baslik: () => ({ ad: 'Başlık', metin: 'Başlık', yazi: 'Eczar', kalin: 600, boyut: Math.round(140 * u()), satir: 1.02, hiza: 'center', w: Math.round(d.w * 0.72) }),
  altbaslik: () => ({ ad: 'Alt başlık', metin: 'Alt başlık', yazi: 'Mont', kalin: 600, boyut: Math.round(60 * u()), hiza: 'center', w: Math.round(d.w * 0.6) }),
  govde: () => ({ ad: 'Açıklama', metin: 'Kısa bir açıklama yazın: malzemeler, porsiyon, saatler.', yazi: 'Merri', kalin: 300, boyut: Math.round(38 * u()), satir: 1.45, hiza: 'center', w: Math.round(Math.min(d.w * 0.6, 1000 * u())) }),
  fiyat: () => ({ ad: 'Fiyat', metin: fiyatYaz(120), yazi: 'Oswald', kalin: 600, boyut: Math.round(120 * u()), satir: 1, hiza: 'center', w: Math.round(d.w * 0.4), renkVurgu: true }),
  etiket: () => ({ ad: 'Etiket', metin: 'Yeni', yazi: 'Mont', kalin: 700, boyut: Math.round(32 * u()), buyuk: true, aralik: 160, hiza: 'center', zemin: { acik: true, renk: vurguRengi(), pay: 0.55, yaricap: 0.25 }, otoGen: true })
};

function metinEkle(tur) {
  const o = METINLER[tur]();
  const vurgu = o.renkVurgu; delete o.renkVurgu;
  const oto = o.otoGen; delete o.otoGen;
  const k = metinKatmani({ ...o, renk: vurgu ? vurguRengi() : oto ? (acikMi(vurguRengi()) ? '#191b1a' : '#ffffff') : yaziRengi() });
  if (oto) k.w = metinGenisligi(k);
  k.h = metinDuzeni(k).h;
  katmanEkle(k);
}

const SEKILLER = [
  { id: 'dikdortgen', ad: 'Dikdörtgen', ikon: '<rect x="3" y="6" width="18" height="12"/>', yap: () => ({ bicim: 'dikdortgen', w: 520 * u(), h: 320 * u() }) },
  { id: 'yuvarlak', ad: 'Yuvarlak köşe', ikon: '<rect x="3" y="6" width="18" height="12" rx="4"/>', yap: () => ({ bicim: 'dikdortgen', w: 520 * u(), h: 320 * u(), yaricap: 44 * u() }) },
  { id: 'daire', ad: 'Daire', ikon: '<circle cx="12" cy="12" r="8"/>', yap: () => ({ bicim: 'elips', w: 360 * u(), h: 360 * u() }) },
  { id: 'cizgi', ad: 'Çizgi', ikon: '<path d="M3 12h18"/>', yap: () => ({ bicim: 'cizgi', w: 600 * u(), h: Math.max(3, 8 * u()) }) },
  { id: 'rozet', ad: 'Rozet', ikon: '<path d="M12 2.5l2 2.6 3.2-.6.6 3.2 2.6 2-1.7 2.8 1 3.1-3.1 1-.9 3.2-3.2-.7L12 21.5l-2-2.6-3.2.6-.6-3.2-2.6-2 1.7-2.8-1-3.1 3.1-1 .9-3.2 3.2.7z"/>', yap: () => ({ bicim: 'yildiz', w: 320 * u(), h: 320 * u(), uc: 14 }) },
  { id: 'cerceve', ad: 'Çerçeve', ikon: '<rect x="4" y="5" width="16" height="14" stroke-width="2.5"/>', yap: () => ({ bicim: 'dikdortgen', w: d.w - 120 * u(), h: d.h - 120 * u(), dolgu: { tur: 'yok', renk: '#ffffff', renk2: '#000000', aci: 180 }, kenar: { k: Math.max(2, Math.round(6 * u())), renk: vurguRengi() } }) }
];
function sekilEkle(id) {
  const s = SEKILLER.find(x => x.id === id);
  const o = s.yap();
  const k = sekilKatmani({ ad: s.ad, dolgu: { tur: 'renk', renk: vurguRengi(), renk2: yaziRengi(), aci: 180 }, ...o });
  katmanEkle(k);
}

function medyaEkle(id, konum) {
  const m = store.media(id);
  if (!m) return;
  if (m.type === 'video') return videoEkle(m);
  const oran = m.w && m.h ? m.w / m.h : 4 / 3;
  let w = d.w * 0.6, h = w / oran;
  if (h > d.h * 0.7) { h = d.h * 0.7; w = h * oran; }
  const k = gorselKatmani({ ad: m.name, mediaId: m.id, w, h });
  katmanEkle(k, konum);
}
function logoEkle() {
  const m = store.media(store.db.settings.logoId);
  if (!m) return;
  const oran = m.w && m.h ? m.w / m.h : 1;
  const h = 180 * u(), w = h * oran;
  katmanEkle(gorselKatmani({ ad: 'Logo', mediaId: m.id, w, h, sigdir: 'sigdir', logo: true }));
}
function videoEkle(m) {
  onceKaydet(null);
  const var_ = d.katmanlar.find(k => k.tur === 'video');
  if (var_) {
    var_.mediaId = m.id; var_.ad = m.name;
    var_.odak = { x: 0.5, y: 0.5 }; var_.yakin = 1;
    secili = [var_.id];
  } else {
    const k = gorselKatmani({ ad: m.name, tur: 'video', mediaId: m.id, x: 0, y: 0, w: d.w, h: d.h });
    d.katmanlar.unshift(k);
    secili = [k.id];
  }
  const son = Math.min(m.duration || 10, 120);
  d.video = { mediaId: m.id, bas: 0, son };
  d.sure = son;
  videoKontrol();
  degisti({ panel: true, sol: true, zaman: true });
  bildir('Video eklendi. Alttaki şeritten başını ve sonunu kesebilirsiniz.');
}

function katmanEkle(k, konum) {
  if (yaziyor) yaziBitir();
  if (kirpilan) kirpBitir();
  onceKaydet(null);
  if (k.tur === 'metin') k.h = metinDuzeni(k).h;
  if (konum) { k.x = konum.x - k.w / 2; k.y = konum.y - k.h / 2; }
  else {
    k.x = (d.w - k.w) / 2; k.y = (d.h - k.h) / 2;
    // Aynı yere üst üste eklenirse biraz kaydır
    let n = 0;
    while (n < 8 && d.katmanlar.some(x => Math.abs(x.x - k.x) < 1 && Math.abs(x.y - k.y) < 1)) { k.x += 30 * u(); k.y += 30 * u(); n++; }
  }
  d.katmanlar.push(k);
  secili = [k.id];
  if (matchMedia('(max-width: 860px)').matches) mobilSekme('ozellik');
  degisti({ panel: true, sol: true });
}

function sil() {
  const sec = seciliKatmanlar().filter(k => !k.kilit);
  if (!sec.length) return;
  onceKaydet(null);
  const ids = new Set(sec.map(k => k.id));
  d.katmanlar = d.katmanlar.filter(k => !ids.has(k.id));
  if (sec.some(k => k.tur === 'video')) { d.video = null; videoKontrol(); }
  secili = secili.filter(id => !ids.has(id));
  if (kirpilan && ids.has(kirpilan.id)) { kirpilan = null; kirpOncesi = null; }
  degisti({ panel: true, sol: true, zaman: true });
}

function cogalt() {
  const sec = seciliKatmanlar().filter(k => k.tur !== 'video');
  if (!sec.length) return;
  onceKaydet(null);
  const yeni = [];
  for (const k of sec) {
    const c = kopya(k);
    c.id = Math.random().toString(36).slice(2, 10);
    c.x += 24 * u(); c.y += 24 * u();
    c.kilit = false;
    d.katmanlar.splice(d.katmanlar.indexOf(k) + 1 + yeni.length, 0, c);
    yeni.push(c.id);
  }
  secili = yeni;
  degisti({ panel: true, sol: true });
}

function kopyalaKatman() {
  const sec = seciliKatmanlar().filter(k => k.tur !== 'video');
  if (!sec.length) return false;
  panoKopya = JSON.stringify(sec);
  return true;
}
function yapistir() {
  if (!panoKopya) return;
  onceKaydet(null);
  const list = JSON.parse(panoKopya);
  const ids = [];
  for (const k of list) {
    k.id = Math.random().toString(36).slice(2, 10);
    if (d.katmanlar.some(x => Math.abs(x.x - k.x) < 1 && Math.abs(x.y - k.y) < 1)) { k.x += 24 * u(); k.y += 24 * u(); }
    k.kilit = false;
    d.katmanlar.push(k);
    ids.push(k.id);
  }
  panoKopya = JSON.stringify(list);
  secili = ids;
  degisti({ panel: true, sol: true });
}

function sirala(yon) {
  const sec = new Set(secili);
  if (!sec.size) return;
  onceKaydet(null);
  const L = d.katmanlar;
  if (yon === 'enOn') d.katmanlar = [...L.filter(k => !sec.has(k.id)), ...L.filter(k => sec.has(k.id))];
  else if (yon === 'enArka') d.katmanlar = [...L.filter(k => sec.has(k.id)), ...L.filter(k => !sec.has(k.id))];
  else if (yon === 'on') { for (let i = L.length - 2; i >= 0; i--) if (sec.has(L[i].id) && !sec.has(L[i + 1].id)) [L[i], L[i + 1]] = [L[i + 1], L[i]]; }
  else if (yon === 'arka') { for (let i = 1; i < L.length; i++) if (sec.has(L[i].id) && !sec.has(L[i - 1].id)) [L[i], L[i - 1]] = [L[i - 1], L[i]]; }
  degisti({ sol: true });
}

function hizala(yon) {
  const sec = seciliKatmanlar().filter(k => !k.kilit);
  if (!sec.length) return;
  onceKaydet(null);
  const ref = sec.length > 1 ? sinirKutusu(sec) : { x1: 0, y1: 0, x2: d.w, y2: d.h, cx: d.w / 2, cy: d.h / 2 };
  for (const k of sec) {
    const b = sinirKutusu([k]);
    if (yon === 'sol') k.x += ref.x1 - b.x1;
    if (yon === 'orta') k.x += ref.cx - b.cx;
    if (yon === 'sag') k.x += ref.x2 - b.x2;
    if (yon === 'ust') k.y += ref.y1 - b.y1;
    if (yon === 'dorta') k.y += ref.cy - b.cy;
    if (yon === 'alt') k.y += ref.y2 - b.y2;
  }
  degisti();
}
function dagit(eksen) {
  const sec = seciliKatmanlar().filter(k => !k.kilit);
  if (sec.length < 3) return;
  onceKaydet(null);
  const kutular = sec.map(k => ({ k, b: sinirKutusu([k]) }));
  const [a1, a2, b1, b2] = eksen === 'x' ? ['x1', 'x2', 'x', 'w'] : ['y1', 'y2', 'y', 'h'];
  kutular.sort((p, q) => p.b[a1] - q.b[a1]);
  const bas = kutular[0].b[a1], son = Math.max(...kutular.map(x => x.b[a2]));
  const dolu = kutular.reduce((n, x) => n + x.b[a2] - x.b[a1], 0);
  const ara = (son - bas - dolu) / (kutular.length - 1);
  let c = bas;
  for (const x of kutular) { x.k[b1] += c - x.b[a1]; c += x.b[a2] - x.b[a1] + ara; }
  void b2;
  degisti();
}

// Ölçü değişince katmanlar bir "taban" yerleşimden yeniden hesaplanır: yatay → dikey → yatay
// yapınca her şey ilk hâline döner, art arda değiştirmek boyları küçültmez. Arada bir düzenleme
// yapılırsa taban o anki hâl olur.
let olcuTaban = null;     // { w, h, katmanlar (JSON), imza }
const olcuImza = () => d.w + 'x' + d.h + JSON.stringify(d.katmanlar);

function olcuDegistir(W, H) {
  if (W === d.w && H === d.h) return;
  if (yaziyor) yaziBitir();
  if (kirpilan) kirpBitir();
  onceKaydet(null);
  if (!olcuTaban || olcuTaban.imza !== olcuImza()) olcuTaban = { w: d.w, h: d.h, katmanlar: JSON.stringify(d.katmanlar) };
  const T = olcuTaban;
  const katmanlar = JSON.parse(T.katmanlar);
  if (W !== T.w || H !== T.h) yerlesimUyarla(katmanlar, T.w, T.h, W, H);
  d.katmanlar = katmanlar;
  d.w = W; d.h = H;
  T.imza = olcuImza();
  secili = secili.filter(id => d.katmanlar.some(k => k.id === id));
  g.zoom = null;
  yerles();
  degisti({ panel: true });
}

// Bir eksende yeni konum: kenara yakın duran kenarda kalır (kenar boşluğu birimle ölçeklenir),
// ortadaki ortada kalır, gerisi orantılı kayar.
function eksenKonum(bas, boy, eski, yeni, yeniBoy, s) {
  const L = bas, R = eski - (bas + boy);
  if (Math.abs(L - R) < eski * 0.04) return (yeni - yeniBoy) / 2;
  if (L <= R) return L <= eski * 0.2 ? L * s : L * (yeni / eski);
  const r = R <= eski * 0.2 ? R * s : R * (yeni / eski);
  return yeni - r - yeniBoy;
}

// Çizgi, gölge, köşe gibi piksel ölçüleri de katmanla birlikte büyür ya da küçülür
function susOlcekle(k, f) {
  if (f === 1) return;
  const r = v => Math.round(v * f * 10) / 10;
  if (k.kontur && k.kontur.k) k.kontur.k = r(k.kontur.k);
  if (k.kenar && k.kenar.k) k.kenar.k = r(k.kenar.k);
  if (k.golge) { if (k.golge.bulanik) k.golge.bulanik = r(k.golge.bulanik); if (k.golge.y) k.golge.y = r(k.golge.y); }
  if (k.tur !== 'metin' && k.yaricap) k.yaricap = r(k.yaricap);
}

// Katmanın görünen alanı: ortalı ya da sağa yaslı yazının kutusu çoğu zaman yazıdan geniştir
function gorunenKutu(k) {
  if (k.tur !== 'metin') return { x: k.x, y: k.y, w: k.w, h: k.h };
  const m = metinDuzeni(k);
  if (k.zemin && k.zemin.acik) return { x: k.x, y: k.y, w: k.w, h: m.h, n: m.satirlar.length };
  const w = Math.min(k.w, m.enGenis);
  const x = k.hiza === 'center' ? k.x + (k.w - w) / 2 : k.hiza === 'right' ? k.x + k.w - w : k.x;
  return { x, y: k.y, w, h: m.h, n: m.satirlar.length };
}
function birlesik(ogeler) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const o of ogeler) { x1 = Math.min(x1, o.b.x); y1 = Math.min(y1, o.b.y); x2 = Math.max(x2, o.b.x + o.b.w); y2 = Math.max(y2, o.b.y + o.b.h); }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1, ogeler };
}
// Bir eksende birbirine değmeyen öbekler: yan yana sütunlar ya da alt alta satırlar
// birlestir: aralarındaki boşluk en büyük boşluğa göre küçük olan öbekler tek öbek sayılır
// (başlık, açıklama ve saat aynı yazı öbeğidir; rozet ayrı bir öbektir)
function obekle(ogeler, eksen, birlestir) {
  const boy = eksen === 'x' ? 'w' : 'h';
  const sirali = [...ogeler].sort((a, b) => a.b[eksen] - b.b[eksen]);
  const obekler = [];
  let o = null, son = -Infinity;
  for (const x of sirali) {
    if (o && x.b[eksen] < son - 1) { o.push(x); son = Math.max(son, x.b[eksen] + x.b[boy]); }
    else { o = [x]; obekler.push(o); son = x.b[eksen] + x.b[boy]; }
  }
  let liste = obekler.map(birlesik);
  if (birlestir && liste.length > 1) {
    const bosluk = (a, b) => b[eksen] - (a[eksen] + a[boy]);
    let enBuyuk = 0;
    for (let i = 1; i < liste.length; i++) enBuyuk = Math.max(enBuyuk, bosluk(liste[i - 1], liste[i]));
    // Yalnızca en büyük boşluğa yakın boşluklarda bölünür (yazı bloğu | rozet; ya da eşit üç sütun)
    const esik = Math.max(enBuyuk * 0.8, birlestir * 0.1);
    const yeni = [liste[0].ogeler.slice()];
    for (let i = 1; i < liste.length; i++) {
      if (bosluk(liste[i - 1], liste[i]) < esik) yeni[yeni.length - 1].push(...liste[i].ogeler);
      else yeni.push(liste[i].ogeler.slice());
    }
    liste = yeni.map(birlesik);
    // Küçük bir not ya da tek satır kendi başına sütun olmaz, komşu öbeğe katılır
    const enIri = Math.max(...liste.map(o => o[boy]));
    for (let i = liste.length - 1; i >= 0 && liste.length > 1; i--) {
      if (liste[i][boy] >= enIri * 0.25) continue;
      const j = i === 0 ? 1 : i - 1;
      const birlik = birlesik([...liste[j].ogeler, ...liste[i].ogeler]);
      liste.splice(Math.min(i, j), 2, birlik);
    }
  }
  return liste;
}
// Bir eksende her öğenin bloğun başından uzaklığı: öbekler kk ile ölçeklenir, yer varsa
// aralarındaki boşluk en çok üç katına açılır (dikey ekranda menü satırları yayılır)
function eksenHaritasi(ogeler, eksen, kk, alan) {
  const boy = eksen === 'x' ? 'w' : 'h';
  const obekler = obekle(ogeler, eksen);
  const bas = obekler[0][eksen], son = Math.max(...obekler.map(o => o[eksen] + o[boy]));
  const dolu = obekler.reduce((t, o) => t + o[boy], 0);
  const bosluk = son - bas - dolu;
  let q = 1;
  if (obekler.length > 1 && bosluk > 1 && (son - bas) * kk < alan * 0.85) q = Math.min(3, Math.max(1, (alan * 0.85 - dolu * kk) / (bosluk * kk)));
  const harita = new Map();
  let c = 0, onceki = null;
  for (const o of obekler) {
    if (onceki) c += Math.max(0, o[eksen] - (onceki[eksen] + onceki[boy])) * kk * q;
    for (const x of o.ogeler) harita.set(x, c + (x.b[eksen] - o[eksen]) * kk);
    c += o[boy] * kk;
    onceki = o;
  }
  return { harita, boy: c };
}

// Ölçü değişince yerleşim yeniden kurulur.
//  - Bir kenara yaslı yarım ekran fotoğraf, yatay tuvalde yanda, dikey tuvalde üstte/altta durur;
//    yazılar kalan alana yerleşir.
//  - Tuvali kaplayan katmanlar (arka fotoğraf, çerçeve) kenar boşluklarını koruyarak gerilir.
//  - Geri kalanlar için üç dizilişten yazıları en az küçülteni seçilir: olduğu gibi (blok),
//    yan yana sütunları alt alta, ya da üst üste satırları yan yana.
// Boylar kısa kenara göre ölçeklenir; ancak sığmazsa küçülür.
function yerlesimUyarla(katmanlar, w0, h0, W, H) {
  const s = Math.min(W, H) / Math.min(w0, h0);
  const pay = Math.min(W, H) * 0.074;

  // 1) Yarım ekran fotoğraf ya da şerit
  let kay = { x: 0, y: 0, w: w0, h: h0 }, hed = { x: 0, y: 0, w: W, h: H };
  const serit = k => {
    if (k.tur === 'metin' || k.don) return null;
    const tamY = Math.abs(k.y) < 2 && Math.abs(k.h - h0) < 2, tamX = Math.abs(k.x) < 2 && Math.abs(k.w - w0) < 2;
    if (tamY && !tamX && k.w >= w0 * 0.25 && k.w <= w0 * 0.7) {
      if (Math.abs(k.x) < 2) return { dik: true, bas: true };
      if (Math.abs(k.x + k.w - w0) < 2) return { dik: true, bas: false };
    }
    if (tamX && !tamY && k.h >= h0 * 0.25 && k.h <= h0 * 0.7) {
      if (Math.abs(k.y) < 2) return { dik: false, bas: true };
      if (Math.abs(k.y + k.h - h0) < 2) return { dik: false, bas: false };
    }
    return null;
  };
  const ustuste = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  // Üstünde yazı duran şerit (yazının altındaki karartma gibi) ayrı bir alan değildir
  const seritler = katmanlar.map(k => [k, serit(k)]).filter(x => x[1] && !katmanlar.some(m => m.tur === 'metin' && ustuste(m, x[0]) > m.w * m.h * 0.3));
  let panel = null;
  if (seritler.length === 1) {
    const [p, { dik, bas }] = seritler[0];
    panel = p;
    const oran = dik ? p.w / w0 : p.h / h0;
    kay = dik ? { x: bas ? p.w : 0, y: 0, w: w0 - p.w, h: h0 } : { x: 0, y: bas ? p.h : 0, w: w0, h: h0 - p.h };
    const yeniDik = W > H;   // yatay tuvalde yanda, dikey ve kare tuvalde üstte/altta
    if (yeniDik) {
      const pw = Math.round(W * oran);
      Object.assign(p, { x: bas ? 0 : W - pw, y: 0, w: pw, h: H });
      hed = { x: bas ? pw : 0, y: 0, w: W - pw, h: H };
    } else {
      const ph = Math.round(H * oran);
      Object.assign(p, { x: 0, y: bas ? 0 : H - ph, w: W, h: ph });
      hed = { x: 0, y: bas ? ph : 0, w: W, h: H - ph };
    }
    susOlcekle(p, s);
  }

  // 2) Tuvali kaplayan ya da dışına taşan katmanlar tek tek uyarlanır; gerisi içerik
  const icerik = [];
  for (const k of katmanlar) {
    if (k === panel) continue;
    const tasan = k.x < -2 || k.y < -2 || k.x + k.w > w0 + 2 || k.y + k.h > h0 + 2;
    const kaplar = Math.abs(k.x) < 2 && Math.abs(k.w - w0) < 2 || Math.abs(k.y) < 2 && Math.abs(k.h - h0) < 2 || k.w > w0 * 0.9 && k.h > h0 * 0.9;
    if (tasan || kaplar || k.tur === 'video') { katmanUyarla(k, w0, h0, W, H); susOlcekle(k, s); continue; }
    k.x -= kay.x; k.y -= kay.y;          // içerik alanına göre koordinat
    icerik.push({ k, b: gorunenKutu(k) });
  }
  if (!icerik.length) return;
  const kw = kay.w, kh = kay.h, hw = hed.w, hh = hed.h;

  // Yeni alana sığmayacak kadar geniş, birden çok kelimeli yazı küçültülmez; alt satıra iner.
  // Altındaki katmanlar uzayan yükseklik kadar aşağı kayar.
  // Bölünemeyen en geniş öğe (şekil, görsel, tek kelime) zaten bu genişliği gerektiriyorsa
  // yazıyı ondan daha dar kırmanın anlamı yok: blok nasılsa o kadar küçülecek
  const cokKelime = k => k.tur === 'metin' && /\S\s+\S/.test(String(k.metin || ''));
  const kelimeGen = k => Math.max(0, ...String(k.metin || '').split(/\s+/).filter(Boolean).map(w => metinDuzeni(Object.assign({}, k, { metin: w, w: 1e5 })).enGenis));
  const enGen = Math.max((hw - pay * 2) / s, ...icerik.map(o => cokKelime(o.k) ? kelimeGen(o.k) : o.b.w));
  for (const o of [...icerik].sort((a, b) => a.b.y - b.b.y)) {
    const { k, b } = o;
    if (!cokKelime(k) || b.w <= enGen + 1) continue;
    const alt = b.y + b.h;
    const ekPay = k.zemin && k.zemin.acik ? (k.zemin.pay ?? 0.35) * k.boyut * 2 : 0;
    const yeniW = enGen + ekPay + 2;
    k.x = k.hiza === 'center' ? b.x + b.w / 2 - yeniW / 2 : k.hiza === 'right' ? b.x + b.w - yeniW : b.x;
    k.w = yeniW;
    k.h = metinDuzeni(k).h;
    o.b = gorunenKutu(k);
    const fark = o.b.h - b.h;
    if (fark > 0) for (const x of icerik) if (x !== o && x.b.y >= alt - 1) { x.k.y += fark; x.b.y += fark; }
  }

  const sigdir = (gw, gh) => Math.min(1, (hw - pay * 2) / (gw * s), (hh - pay * 2) / (gh * s));
  const ara = pay * 0.6;
  const blok = birlesik(icerik);
  const secenekler = [{ tur: 'blok', f: sigdir(blok.w, blok.h) }];
  const kisa0 = Math.min(w0, h0);
  const sutunlar = obekle(icerik, 'x', kisa0);
  if (sutunlar.length > 1) secenekler.push({ tur: 'alt', obekler: sutunlar, f: sigdir(Math.max(...sutunlar.map(o => o.w)), sutunlar.reduce((t, o) => t + o.h, 0) + ara * (sutunlar.length - 1) / s) });
  const satirlar = obekle(icerik, 'y', kisa0);
  if (satirlar.length > 1) secenekler.push({ tur: 'yan', obekler: satirlar, f: sigdir(satirlar.reduce((t, o) => t + o.w, 0) + ara * (satirlar.length - 1) / s, Math.max(...satirlar.map(o => o.h))) });
  const enIyi = secenekler.reduce((a, b) => b.f > a.f ? b : a);
  // Asıl diziliş neredeyse aynı iyilikteyse ona dokunma
  const secim = secenekler[0].f >= enIyi.f * 0.97 ? secenekler[0] : enIyi;
  const kk = s * secim.f;

  // Öğenin görünen alanının yeni sol üst köşesi verilince katmanı taşı ve ölçekle
  const yerlestir = ({ k, b }, bx, by) => {
    k.x = bx - (b.x - k.x) * kk; k.y = by - (b.y - k.y) * kk;
    k.w *= kk; k.h *= kk;
    if (k.tur === 'metin') {
      k.boyut = Math.round(k.boyut * kk * 10) / 10;
      // Yazı kutusu alandan taşıyorsa yazıya doğru daralır; satır sayısı değişirse daraltılmaz
      const eskiX = k.x, eskiW = k.w;
      const sol = Math.max(k.x, Math.min(bx, pay)), sag = Math.min(k.x + k.w, Math.max(bx + b.w * kk, hw - pay));
      if (sag > sol) { k.x = sol; k.w = sag - sol; }
      let m = metinDuzeni(k);
      if (b.n && m.satirlar.length > b.n) { k.x = eskiX; k.w = eskiW; m = metinDuzeni(k); }
      k.h = m.h;
    }
    susOlcekle(k, kk);
  };
  const yerle = (bas, boy, eski, yeni, yeniBoy) => {
    const v = eksenKonum(bas, boy, eski, yeni, yeniBoy, s);
    return yeniBoy <= yeni - pay * 2 ? Math.min(Math.max(v, pay), yeni - pay - yeniBoy) : (yeni - yeniBoy) / 2;
  };
  if (secim.tur === 'blok') {
    const hx = eksenHaritasi(icerik, 'x', kk, hw - pay * 2), hy = eksenHaritasi(icerik, 'y', kk, hh - pay * 2);
    let nx = yerle(blok.x, blok.w, kw, hw, hx.boy), ny = yerle(blok.y, blok.h, kh, hh, hy.boy);
    // Tuval bir yönde uzadıysa ve içerik o yönün çoğunu doldurmuyorsa ortaya alınır
    if (hh / kh > s * 1.15 && hy.boy < (hh - pay * 2) * 0.7) ny = (hh - hy.boy) / 2;
    if (hw / kw > s * 1.15 && hx.boy < (hw - pay * 2) * 0.7) nx = (hw - hx.boy) / 2;
    for (const o of icerik) yerlestir(o, nx + hx.harita.get(o), ny + hy.harita.get(o));
  } else {
    // Öbekleri ana eksende eşit aralıkla diz; çok boşluk kalırsa dizi ortalanır
    const dikey = secim.tur === 'alt';
    const ob = secim.obekler;
    const ana = dikey ? hh : hw, anaBoy = o => (dikey ? o.h : o.w) * kk;
    const dolu = ob.reduce((t, o) => t + anaBoy(o), 0);
    const bos = ana - pay * 2 - dolu;
    // Asıl tasarımda içerik iki kenara da yakınsa dizi alana yayılır; bir kenara toplanmışsa
    // (alttaki ürün adı ve fiyatı gibi) dizi de o kenarda, sıkı aralıkla durur
    const [bBas, bBoy, bEski] = dikey ? [blok.y, blok.h, kh] : [blok.x, blok.w, kw];
    const yayil = bBas <= bEski * 0.2 && bEski - bBas - bBoy <= bEski * 0.2;
    const aralik = Math.max(ara, Math.min(bos / (ob.length - 1), ana * (yayil ? 0.12 : 0.05)));
    const diziBoy = dolu + aralik * (ob.length - 1);
    let c = yayil ? pay + Math.max(0, (bos - aralik * (ob.length - 1)) / 2) : yerle(bBas, bBoy, bEski, ana, diziBoy);
    for (const o of ob) {
      const ox = dikey ? yerle(o.x, o.w, kw, hw, o.w * kk) : c;
      const oy = dikey ? c : yerle(o.y, o.h, kh, hh, o.h * kk);
      for (const x of o.ogeler) yerlestir(x, ox + (x.b.x - o.x) * kk, oy + (x.b.y - o.y) * kk);
      c += anaBoy(o) + aralik;
    }
  }
  for (const { k } of icerik) { k.x += hed.x; k.y += hed.y; }
}

function katmanUyarla(k, w0, h0, W, H) {
  // Boyut kısa kenara göre ölçeklenir: 1920×1080 ile 1080×1920 arasında yazılar aynı kalır
  const s = Math.min(W, H) / Math.min(w0, h0);
  const pay0 = Math.min(w0, h0) * 0.074, pay = Math.min(W, H) * 0.074;
  const L = k.x, R = w0 - k.x - k.w, U = k.y, A = h0 - k.y - k.h;
  // Tuvali bir yönde (neredeyse) kaplayan katman o yönde gerilir, kenar boşlukları korunur
  const genis = k.tur !== 'metin' && k.w >= w0 * 0.9 && L > -2 && R > -2;
  const uzun = k.tur !== 'metin' && k.h >= h0 * 0.9 && U > -2 && A > -2;
  const icindeX = L >= -1 && R >= -1, icindeY = U >= -1 && A >= -1;
  const payIcX = L >= pay0 - 2 && R >= pay0 - 2, payIcY = U >= pay0 - 2 && A >= pay0 - 2;
  const x0 = k.x, y0 = k.y, ew = k.w, eh = k.h;
  if (k.tur === 'metin') {
    k.boyut = Math.round(k.boyut * s * 10) / 10;
    // Yazı kutusu dar tuvale sığmazsa daralır ve yazı alt satıra iner; harf boyu korunur
    k.w = Math.min(k.w * s, W - (payIcX ? pay * 2 : 0));
    k.h = metinDuzeni(k).h;
  } else {
    let w = genis ? W - (Math.max(0, L) + Math.max(0, R)) * s : k.w * s;
    let h = uzun ? H - (Math.max(0, U) + Math.max(0, A)) * s : k.h * s;
    // Tuvalden büyük kalan şekil ya da görsel orantılı olarak içeri sığdırılır
    const f = Math.min(1, genis ? 1 : W / w, uzun ? 1 : H / h);
    if (!genis) w *= f;
    if (!uzun) h *= f;
    k.w = w; k.h = h;
  }
  k.x = genis ? Math.max(0, L) * s : eksenKonum(x0, ew, w0, W, k.w, s);
  k.y = uzun ? Math.max(0, U) * s : eksenKonum(y0, eh, h0, H, k.h, s);
  // Önce tuvalin içinde (ya da kenar boşluğunda) duran katman yine içeride kalır
  const sinirla = (v, boy, yeni, ic, payIc) => {
    if (!ic || boy > yeni) return v;
    const a = payIc && boy <= yeni - pay * 2 ? pay : 0;
    return Math.min(Math.max(v, a), yeni - a - boy);
  };
  if (!genis) k.x = sinirla(k.x, k.w, W, icindeX, payIcX);
  if (!uzun) k.y = sinirla(k.y, k.h, H, icindeY, payIcY);
}

function sablonUygula(id) {
  const t = yeniTasarim(d.w, d.h, id, sablonBaglami(d));
  onceKaydet(null);
  const video = d.katmanlar.find(k => k.tur === 'video');
  d.arka = t.arka;
  d.paletId = t.paletId || d.paletId || null;
  d.katmanlar = video ? [video, ...t.katmanlar] : t.katmanlar;
  if (!d.id && (!d.ad || d.ad === 'Yeni tasarım')) { d.ad = t.ad; $('[data-ad]', kok).value = d.ad; }
  secili = [];
  degisti({ panel: true, sol: true, zaman: true });
  bildir('Şablon uygulandı. Beğenmezseniz Ctrl+Z ile geri alın.');
}

// ---------------------------------------------------------------- Tıklamalar
function tikla(e) {
  const b = e.target.closest('button, a[data-act]');
  if (!b || !kok.contains(b)) return;
  const act = b.dataset.act;
  if (b.dataset.sekme) { sekmeAc(b.dataset.sekme); return; }
  if (b.dataset.ekleMetin) { metinEkle(b.dataset.ekleMetin); return; }
  if (b.dataset.ekleSekil) { sekilEkle(b.dataset.ekleSekil); return; }
  if (b.dataset.sablon) { sablonUygula(b.dataset.sablon); return; }
  if (b.dataset.renk) { renkAc(b); return; }
  if (b.dataset.sec) { secimDugmesi(b); return; }
  if (b.dataset.katman && !act) { katmanSatiri(b, e); return; }
  if (b.dataset.palet) { paletUygula(b.dataset.palet); return; }
  if (b.dataset.olcuSec) { const [w, h] = b.dataset.olcuSec.split('x').map(Number); olcuDegistir(w, h); return; }
  if (b.dataset.hazir) { renkHazir(b.dataset.hazir); return; }
  switch (act) {
    case 'geri-git':
      if (kayitta) e.preventDefault();
      return;
    case 'geri-al': geriAl(); return;
    case 'yinele': yinele(); return;
    case 'uzak': zoomAdim(-1); return;
    case 'yakin': zoomAdim(1); return;
    case 'sigdir': zoomYap(null); return;
    case 'kaydet-ac': kaydetAc(); return;
    case 'pop-kapat': popKapat(); return;
    case 'kaydet-basla': kaydetBasla(); return;
    case 'kaydet-durdur': if (kayitta) { kayitta.iptal = true; if (kayitta.is) kayitta.is.durdur(); } return;
    case 'sil': sil(); return;
    case 'cogalt': cogalt(); return;
    case 'on': sirala('on'); return;
    case 'arka': sirala('arka'); return;
    case 'en-on': sirala('enOn'); return;
    case 'en-arka': sirala('enArka'); return;
    case 'kilit': kilitDegistir(b); return;
    case 'gizle': gizleDegistir(b); return;
    case 'hizala': hizala(b.dataset.yon); return;
    case 'dagit': dagit(b.dataset.eksen); return;
    case 'metin-duzenle': { const k = tekSecili(); if (k) yaziBasla(k); return; }
    case 'kirp': { const k = tekSecili(); if (!k) return; if (kirpilan) kirpBitir(); else kirpBasla(k); return; }
    case 'kirp-bitti': kirpBitir(); return;
    case 'ayna-x': case 'ayna-y': {
      const k = tekSecili(); if (!k) return;
      onceKaydet(null);
      const yol = act === 'ayna-x' ? 'aynaX' : 'aynaY';
      k[yol] = !k[yol];
      b.setAttribute('aria-pressed', !!k[yol]);
      degisti();
      return;
    }
    case 'gorsel-degistir': gorselDegistir(b); return;
    case 'logo-ekle': logoEkle(); return;
    case 'oynat': oynatDegistir(); return;
    case 'taslak-yukle': {
      const el = $('[data-taslak]', kok);
      const t = el._taslak;
      onceKaydet(null);
      Object.assign(d, normallestir(t.d));
      kaynakId = t.kaynakId || kaynakId;
      $('[data-ad]', kok).value = d.ad;
      el.hidden = true;
      videoKontrol(); yerles();
      degisti({ panel: true, sol: true, zaman: true });
      return;
    }
    case 'taslak-sil': $('[data-taslak]', kok).hidden = true; taslakSil(); return;
  }
}

function kilitDegistir(b) {
  const id = b.closest('[data-katman]') ? b.closest('[data-katman]').dataset.katman : null;
  const list = id ? [d.katmanlar.find(k => k.id === id)] : seciliKatmanlar();
  if (!list.length || !list[0]) return;
  onceKaydet(null);
  const yeni = !list[0].kilit;
  for (const k of list) k.kilit = yeni;
  if (yeni && kirpilan && list.includes(kirpilan)) kirpBitir();
  degisti({ panel: true, sol: true });
}
function gizleDegistir(b) {
  const id = b.closest('[data-katman]') ? b.closest('[data-katman]').dataset.katman : null;
  const list = id ? [d.katmanlar.find(k => k.id === id)] : seciliKatmanlar();
  if (!list.length || !list[0]) return;
  onceKaydet(null);
  const yeni = !list[0].gizli;
  for (const k of list) k.gizli = yeni;
  degisti({ panel: true, sol: true });
}

// ---------------------------------------------------------------- Sol panel
function sekmeAc(ad) {
  if (ad === 'ozellik') { mobilSekme('ozellik'); return; }
  solSekme = ad;
  mobilSekme(ad);
  $$('[data-sekme]', kok).forEach(b => b.setAttribute('aria-selected', b.dataset.sekme === ad || (b.dataset.sekme === 'ozellik' && kok.dataset.mobil === 'ozellik')));
  const box = $('[data-sol]', kok);
  if (ad === 'ekle') ekleCiz(box);
  else if (ad === 'sablon') sablonlarCiz(box);
  else katmanlarCiz();
}
function mobilSekme(ad) {
  kok.dataset.mobil = ad;
  $$('[data-sekme]', kok).forEach(b => b.setAttribute('aria-selected', b.dataset.sekme === ad));
  if (ad === 'ozellik') return;
  if (ad !== solSekme) { solSekme = ad; sekmeAc(ad); }
}

function ekleCiz(box) {
  const logo = store.db.settings.logoId && store.media(store.db.settings.logoId);
  box.innerHTML = `
    <section class="st-bolum">
      <h3>Metin</h3>
      <div class="st-metinler">
        <button class="st-metin-on" data-ekle-metin="baslik" style="font-family:Eczar;font-weight:600;font-size:28px;line-height:1">Başlık</button>
        <button class="st-metin-on" data-ekle-metin="altbaslik" style="font-family:Mont;font-weight:600;font-size:18px">Alt başlık</button>
        <button class="st-metin-on" data-ekle-metin="govde" style="font-family:Merri;font-weight:300;font-size:14px">Açıklama metni</button>
        <div class="st-ikili">
          <button class="st-metin-on" data-ekle-metin="fiyat" style="font-family:Oswald;font-weight:600;font-size:22px">${esc(fiyatYaz(120))}</button>
          <button class="st-metin-on" data-ekle-metin="etiket"><span class="st-etiket-on">YENİ</span></button>
        </div>
      </div>
    </section>
    <section class="st-bolum">
      <h3>Şekil</h3>
      <div class="st-sekiller">${SEKILLER.map(s => `<button data-ekle-sekil="${s.id}" title="${s.ad}" aria-label="${s.ad} ekle"><svg viewBox="0 0 24 24" fill="${s.id === 'cerceve' || s.id === 'cizgi' ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${s.ikon}</svg><span>${s.ad}</span></button>`).join('')}</div>
    </section>
    <section class="st-bolum">
      <h3>Logo</h3>
      ${logo ? `<button class="st-logo-ekle" data-act="logo-ekle"><img src="/medya/${encodeURIComponent(logo.file)}" alt=""><span>Logoyu ekle</span></button>`
        : `<p class="soluk kucuk">Logo yüklenmemiş. <a href="#/marka">Logo ve renkler</a> sayfasından ekleyebilirsiniz.</p>`}
    </section>
    <section class="st-bolum">
      <h3>Fotoğraf ve video</h3>
      <p class="soluk kucuk st-not">Fotoğrafı tuvale sürükleyip bırakabilir ya da yapıştırabilirsiniz (Ctrl+V).</p>
      <div data-medya-sec></div>
    </section>`;
  medyaSecici($('[data-medya-sec]', box), null, id => medyaEkle(id));
}

function sablonlarCiz(box) {
  box.innerHTML = `<section class="st-bolum">
    <h3>Şablonlar</h3>
    <p class="soluk kucuk st-not">Seçtiğiniz şablon tuvaldekilerin yerine geçer; Ctrl+Z ile geri alabilirsiniz.</p>
    <div class="st-sablonlar">${SABLONLAR.map(s => `<button class="st-sablon" data-sablon="${s.id}"><canvas data-sablon-on="${s.id}" aria-hidden="true"></canvas><b>${esc(s.ad)}</b><small>${esc(s.not)}</small></button>`).join('')}</div>
  </section>`;
  const b = sablonBaglami(d);
  for (const c of $$('canvas[data-sablon-on]', box)) {
    const t = yeniTasarim(d.w, d.h, c.dataset.sablonOn, b);
    const W = 240, H = Math.round(W * d.h / d.w);
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr;
    c.style.aspectRatio = d.w + ' / ' + d.h;
    const x = c.getContext('2d');
    const ciz = () => tasarimCiz(x, t, { olcek: W * dpr / d.w, t: null, medyaBul });
    ciz();
    kaynaklariHazirla(t, medyaBul).then(ciz);
  }
}

function katmanlarCiz() {
  const box = kok && $('[data-sol]', kok);
  if (!box || solSekme !== 'katman') return;
  const list = [...d.katmanlar].reverse();
  const ikonu = k => k.tur === 'metin' ? 'metin' : k.tur === 'sekil' ? 'sekil' : k.tur === 'video' ? 'video' : 'gorsel';
  const altAd = k => k.tur === 'metin' ? String(k.metin).split('\n')[0] : k.tur === 'video' ? 'Video' : k.tur === 'gorsel' ? (k.logo ? 'Logo' : 'Görsel') : ({ dikdortgen: 'Dikdörtgen', elips: 'Elips', cizgi: 'Çizgi', yildiz: 'Rozet' }[k.bicim] || 'Şekil');
  box.innerHTML = `<section class="st-bolum">
    <h3>Katmanlar <span class="soluk mono">${d.katmanlar.length}</span></h3>
    ${list.length ? `<ol class="st-katmanlar" data-katman-liste>${list.map(k => `
      <li class="st-katman${secili.includes(k.id) ? ' secili' : ''}${k.gizli ? ' gizli' : ''}" data-k="${esc(k.id)}">
        <span class="st-katman-tut" data-katman-tut aria-hidden="true">${svg('tutamak')}</span>
        <button class="st-katman-ad" data-katman="${esc(k.id)}">${svg(ikonu(k))}<span><b>${esc(k.ad || 'Katman')}</b><small>${esc(altAd(k))}</small></span></button>
        <button class="st-mini" data-act="gizle" data-katman="${esc(k.id)}" aria-label="${k.gizli ? 'Göster' : 'Gizle'}" aria-pressed="${!!k.gizli}">${svg(k.gizli ? 'gozYok' : 'goz')}</button>
        <button class="st-mini" data-act="kilit" data-katman="${esc(k.id)}" aria-label="${k.kilit ? 'Kilidi aç' : 'Kilitle'}" aria-pressed="${!!k.kilit}">${svg(k.kilit ? 'kilit' : 'kilitAcik')}</button>
      </li>`).join('')}</ol>
      <p class="soluk kucuk st-not">Sürükleyerek sıralayın: üstteki katman önde görünür.</p>`
      : `<p class="soluk kucuk">Tuval boş. <b>Ekle</b> sekmesinden metin, şekil ya da fotoğraf ekleyin, veya bir şablon seçin.</p>`}
  </section>`;
  const ol = $('[data-katman-liste]', box);
  if (ol) katmanSuruklemeBagla(ol);
}

function katmanSatiri(b, e) {
  const id = b.dataset.katman;
  if (e.shiftKey) secili = secili.includes(id) ? secili.filter(x => x !== id) : [...secili, id];
  else secili = [id];
  if (kirpilan && !secili.includes(kirpilan.id)) kirpBitir();
  secimDegisti();
  if (!e.shiftKey && matchMedia('(max-width: 860px)').matches) mobilSekme('ozellik');
}

// Katman listesinde sürükleyerek sıralama
function katmanSuruklemeBagla(ol) {
  ol.addEventListener('pointerdown', e => {
    const tut = e.target.closest('[data-katman-tut]');
    if (!tut) return;
    e.preventDefault();
    const li = tut.closest('li');
    const satirlar = $$('li', ol);
    const boy = li.getBoundingClientRect().height + 4;
    const bas = e.clientY;
    const i0 = satirlar.indexOf(li);
    let hedef = i0;
    li.classList.add('suruklenen');
    tut.setPointerCapture(e.pointerId);
    const hareket = ev => {
      const dy = ev.clientY - bas;
      hedef = sinir(i0 + Math.round(dy / boy), 0, satirlar.length - 1);
      li.style.transform = `translateY(${dy}px)`;
      satirlar.forEach((s, i) => {
        if (s === li) return;
        let kay = 0;
        if (i0 < hedef && i > i0 && i <= hedef) kay = -boy;
        if (i0 > hedef && i < i0 && i >= hedef) kay = boy;
        s.style.transform = kay ? `translateY(${kay}px)` : '';
      });
    };
    const bit = () => {
      tut.removeEventListener('pointermove', hareket);
      tut.removeEventListener('pointerup', bit);
      tut.removeEventListener('pointercancel', bit);
      if (hedef !== i0) {
        onceKaydet(null);
        const ters = [...d.katmanlar].reverse();
        const [k] = ters.splice(i0, 1);
        ters.splice(hedef, 0, k);
        d.katmanlar = ters.reverse();
        degisti({ sol: true });
      } else katmanlarCiz();
    };
    tut.addEventListener('pointermove', hareket);
    tut.addEventListener('pointerup', bit);
    tut.addEventListener('pointercancel', bit);
  });
}

function secimDegisti(hafif) {
  if (!kok) return;
  if (kirpilan && !secili.includes(kirpilan.id)) kirpBitir();
  istekCiz();
  if (!hafif) ozellikCiz();
  if (solSekme === 'katman') {
    $$('.st-katman', kok).forEach(li => li.classList.toggle('secili', secili.includes(li.dataset.k)));
  }
}

// ---------------------------------------------------------------- Sağ panel (özellikler)
const yuv = (v, n = 0) => { const f = Math.pow(10, n); return Math.round((v || 0) * f) / f; };
function al(o, yol) { return yol.split('.').reduce((a, k) => (a == null ? a : a[k]), o); }
function koy(o, yol, v) {
  const p = yol.split('.');
  let a = o;
  for (let i = 0; i < p.length - 1; i++) { if (a[p[i]] == null || typeof a[p[i]] !== 'object') a[p[i]] = {}; a = a[p[i]]; }
  a[p[p.length - 1]] = v;
}

function sayiAlan(etiket, yol, v, o = {}) {
  return `<label class="st-sayi" title="${esc(o.ipucu || etiket)}"><span>${esc(etiket)}</span><input type="number" data-p="${yol}" ${o.d ? 'data-d' : ''} value="${yuv(v, o.ondalik || 0)}" step="${o.adim || 1}" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} ${o.kapali ? 'disabled' : ''}>${o.birim ? `<i>${o.birim}</i>` : ''}</label>`;
}
function kaydirac(etiket, yol, v, min, max, adim, goster, o = {}) {
  return `<label class="st-kay"><span>${esc(etiket)}</span><input type="range" data-p="${yol}" ${o.d ? 'data-d' : ''} min="${min}" max="${max}" step="${adim}" value="${v ?? 0}" data-goster="${goster}"><output>${gosterim(goster, v ?? 0)}</output></label>`;
}
function gosterim(tur, v) {
  v = Number(v);
  switch (tur) {
    case 'yuzde': return Math.round(v * 100) + '%';
    case 'isaretli': return (v > 0 ? '+' : '') + Math.round(v);
    case 'sn': return v.toFixed(1).replace('.', ',') + ' sn';
    case 'px': return Math.round(v) + ' px';
    case 'derece': return Math.round(v) + '°';
    case 'kat': return v.toFixed(2).replace('.', ',') + '×';
    case 'ondalik': return v.toFixed(2).replace('.', ',');
    default: return String(Math.round(v * 10) / 10).replace('.', ',');
  }
}
function anahtarAlan(etiket, yol, v, o = {}) {
  return `<label class="anahtar st-anahtar"><input type="checkbox" data-p="${yol}" ${o.d ? 'data-d' : ''} ${o.yeniden ? 'data-yeniden' : ''} ${v ? 'checked' : ''}><i></i>${esc(etiket)}</label>`;
}
function renkAlan(etiket, yol, v, o = {}) {
  const goster = v === 'transparent' || !v ? 'transparent' : v;
  return `<button type="button" class="st-renk" data-renk="${yol}" ${o.d ? 'data-d' : ''} ${o.seffaf ? 'data-seffaf' : ''} aria-label="${esc(etiket)}: ${esc(goster)}"><i style="background:${esc(goster)}"></i><span>${esc(etiket)}</span></button>`;
}
function secimAlan(yol, v, secenekler, o = {}) {
  return `<div class="parca st-parca" role="group" data-sec-grup="${yol}">${secenekler.map(([deger, ad, ik]) => `<button type="button" data-sec="${yol}" ${o.d ? 'data-d' : ''} ${o.yeniden ? 'data-yeniden' : ''} data-v="${esc(String(deger))}" aria-pressed="${String(v) === String(deger)}" ${ik ? `aria-label="${esc(ad)}" title="${esc(ad)}"` : ''}>${ik ? svg(ik) : esc(ad)}</button>`).join('')}</div>`;
}
const bolum = (baslik, icerik, ek = '') => `<section class="st-bolum ${ek}"><h3>${baslik}</h3>${icerik}</section>`;

function ozellikCiz() {
  const box = kok && $('[data-ozellik]', kok);
  if (!box) return;
  const odak = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.p : null;
  const kaydirma = box.scrollTop;
  const sec = seciliKatmanlar();
  if (!sec.length) box.innerHTML = tuvalPaneli();
  else if (sec.length > 1) box.innerHTML = cokluPanel(sec);
  else box.innerHTML = katmanPaneli(sec[0]);
  box.scrollTop = kaydirma;
  if (odak) { const el = $(`[data-p="${odak}"]`, box); if (el) el.focus({ preventScroll: true }); }
}

function tuvalPaneli() {
  const a = d.arka;
  const kaynak = kaynakId && store.media(kaynakId);
  const olculer = OLCULER.map(o => [o.w + 'x' + o.h, o.ad]);
  if (kaynak && kaynak.w && kaynak.h) {
    const k = Math.min(1, 1920 / Math.max(kaynak.w, kaynak.h));
    const w = Math.round(kaynak.w * k / 2) * 2, h = Math.round(kaynak.h * k / 2) * 2;
    if (!olculer.some(x => x[0] === w + 'x' + h)) olculer.push([w + 'x' + h, 'Dosyanın oranı']);
  }
  const hareket = hareketliMi(d);
  return `
    <div class="st-panel-bas"><b>Tuval</b><span class="soluk kucuk">Bir katman seçmek için üstüne tıklayın</span></div>
    ${bolum('Ölçü', `<div class="st-olculer">${olculer.map(([v, ad]) => `<button type="button" data-olcu-sec="${v}" aria-pressed="${v === d.w + 'x' + d.h}"><i style="${simgeOlcu(v)}"></i><span>${esc(ad)}</span><small class="mono">${v.replace('x', '×')}</small></button>`).join('')}</div>`)}
    ${bolum('Arka plan', `
      ${secimAlan('arka.tur', a.tur === 'gecis' ? 'gecis' : 'renk', [['renk', 'Düz renk'], ['gecis', 'Renk geçişi']], { d: true, yeniden: true })}
      <div class="st-renkler">${renkAlan(a.tur === 'gecis' ? 'Başlangıç' : 'Renk', 'arka.renk', a.renk, { d: true })}${a.tur === 'gecis' ? renkAlan('Bitiş', 'arka.renk2', a.renk2 || a.renk, { d: true }) : ''}</div>
      ${a.tur === 'gecis' ? kaydirac('Açı', 'arka.aci', a.aci ?? 180, 0, 360, 1, 'derece', { d: true }) : ''}`)}
    ${bolum('Renk paleti', `<p class="soluk kucuk st-not">Arka planı boyar; renk seçicide paletin renkleri öne çıkar.</p>
      <div class="st-paletler">${P.palettes.map(p => `<button type="button" class="st-palet" data-palet="${esc(p.id)}" aria-pressed="${d.paletId === p.id}" title="${esc(p.name)}"><span>${[p.bg, p.sf, p.ink, p.ac, p.ac2].map(c => `<i style="background:${c}"></i>`).join('')}</span><small>${esc(p.name)}</small></button>`).join('')}</div>`)}
    ${d.video ? bolum('Süre', `<p class="kucuk">Video ${gosterim('sn', d.video.son - d.video.bas)} sürüyor. Alttaki şeritten kesebilirsiniz.</p>`)
      : bolum('Süre', `${sayiAlan('Süre', 'sure', d.sure, { d: true, min: 2, max: 60, adim: 0.5, ondalik: 1, birim: 'sn' })}
        <p class="soluk kucuk st-not">${hareket ? 'Hareketli tasarım bu süre kadar video olarak kaydedilir.' : 'Katmanlara giriş hareketi verirseniz tasarım video olarak da kaydedilebilir. Durağan tasarım fotoğraf olarak kaydedilir; akıştaki süresini Yayın akışından ayarlarsınız.'}</p>`)}
    ${bolum('Kısayollar', `<dl class="st-kisayol">
      <dt>Çift tık</dt><dd>Metni düzenle, fotoğrafı kırp</dd>
      <dt>Shift</dt><dd>Oranı koru / 15° döndür / düz taşı</dd>
      <dt>Alt</dt><dd>Hizalama çizgilerini kapat</dd>
      <dt>Boşluk + sürükle</dt><dd>Tuvali kaydır</dd>
      <dt>Ctrl + Z / Y</dt><dd>Geri al / yinele</dd>
      <dt>Ctrl + D</dt><dd>Çoğalt</dd>
      <dt>[ ve ]</dt><dd>Arkaya / öne al</dd></dl>`, 'st-masaustu')}`;
}

// Ölçü düğmelerindeki küçük dikdörtgen: 26 piksellik kutuya sığdırılır
function simgeOlcu(v) {
  const [w, h] = v.split('x').map(Number);
  const k = 26 / Math.max(w, h);
  return `width:${Math.round(w * k)}px;height:${Math.round(h * k)}px`;
}

function cokluPanel(sec) {
  const opak = sec.every(k => (k.opak ?? 1) === (sec[0].opak ?? 1)) ? sec[0].opak ?? 1 : 1;
  return `
    <div class="st-panel-bas"><b>${sec.length} katman seçili</b></div>
    ${eylemSatiri(false)}
    ${bolum('Hizala', hizalaDugmeleri(true) + `<p class="soluk kucuk st-not">Seçili katmanlar birbirine göre hizalanır.</p>`)}
    ${bolum('Görünüm', kaydirac('Opaklık', 'opak', opak, 0, 1, 0.01, 'yuzde'))}`;
}

function eylemSatiri(tek, k) {
  return `<div class="st-eylemler">
    <button class="st-ikon" data-act="on" title="Öne al ( ] )" aria-label="Öne al">${svg('one')}</button>
    <button class="st-ikon" data-act="arka" title="Arkaya al ( [ )" aria-label="Arkaya al">${svg('arka')}</button>
    <button class="st-ikon" data-act="cogalt" title="Çoğalt (Ctrl+D)" aria-label="Çoğalt" ${tek && k.tur === 'video' ? 'disabled' : ''}>${svg('kopya')}</button>
    <button class="st-ikon" data-act="kilit" title="Kilitle" aria-label="Kilitle" aria-pressed="${tek ? !!k.kilit : false}">${svg(tek && k.kilit ? 'kilit' : 'kilitAcik')}</button>
    <button class="st-ikon" data-act="gizle" title="Gizle" aria-label="Gizle" aria-pressed="${tek ? !!k.gizli : false}">${svg(tek && k.gizli ? 'gozYok' : 'goz')}</button>
    <span class="bosluk"></span>
    <button class="st-ikon st-sil" data-act="sil" title="Sil (Delete)" aria-label="Sil">${svg('sil')}</button>
  </div>`;
}
function hizalaDugmeleri(coklu) {
  const b = (yon, ik, ad) => `<button class="st-ikon" data-act="hizala" data-yon="${yon}" title="${ad}" aria-label="${ad}">${svg(ik)}</button>`;
  return `<div class="st-hizala">${b('sol', 'hSol', 'Sola hizala')}${b('orta', 'hOrta', 'Yatay ortala')}${b('sag', 'hSag', 'Sağa hizala')}${b('ust', 'hUst', 'Üste hizala')}${b('dorta', 'hDorta', 'Dikey ortala')}${b('alt', 'hAlt', 'Alta hizala')}
    ${coklu ? `<button class="st-ikon" data-act="dagit" data-eksen="x" title="Yatayda eşit aralık (en az 3)" aria-label="Yatayda eşit dağıt">${svg('dYatay')}</button><button class="st-ikon" data-act="dagit" data-eksen="y" title="Dikeyde eşit aralık (en az 3)" aria-label="Dikeyde eşit dağıt">${svg('dDikey')}</button>` : ''}</div>`;
}

const TUR_AD = { metin: 'Metin', sekil: 'Şekil', gorsel: 'Görsel', video: 'Video' };
const RENK_HAZIR = [
  ['dogal', 'Doğal', { p: 0, k: 0, d: 0 }], ['canli', 'Canlı', { p: 4, k: 12, d: 28 }], ['sicak', 'Sıcak', { p: 6, k: 6, d: 12 }],
  ['yumusak', 'Yumuşak', { p: 8, k: -12, d: -12 }], ['dram', 'Dramatik', { p: -6, k: 28, d: -8 }], ['sb', 'Siyah beyaz', { p: 0, k: 14, d: -100 }]
];

function katmanPaneli(k) {
  const bas = `<div class="st-panel-bas"><span class="st-tur">${svg(k.tur === 'video' ? 'video' : k.tur === 'gorsel' ? 'gorsel' : k.tur === 'sekil' ? 'sekil' : 'metin')}${TUR_AD[k.tur]}</span><input class="st-katman-adi" data-p="ad" value="${esc(k.ad || '')}" aria-label="Katman adı" maxlength="60"></div>${eylemSatiri(true, k)}`;
  if (k.kilit) return bas + `<p class="st-kilitli kucuk">${svg('kilit')}Bu katman kilitli. Düzenlemek için kilidi açın.</p>`;
  const metinH = k.tur === 'metin';
  const konum = bolum('Konum ve boyut', `
    <div class="st-izgara">
      ${sayiAlan('X', 'x', k.x, { ipucu: 'Soldan uzaklık' })}${sayiAlan('Y', 'y', k.y, { ipucu: 'Üstten uzaklık' })}
      ${sayiAlan('G', 'w', k.w, { min: 1, ipucu: 'Genişlik' })}${sayiAlan('Y', 'h', k.h, { min: 1, kapali: metinH, ipucu: metinH ? 'Yükseklik metne göre ayarlanır' : 'Yükseklik' })}
      ${sayiAlan('Açı', 'don', k.don || 0, { birim: '°', min: -180, max: 180 })}
    </div>
    ${kaydirac('Opaklık', 'opak', k.opak ?? 1, 0, 1, 0.01, 'yuzde')}
    ${hizalaDugmeleri(false)}`);
  let ozel = '';
  if (k.tur === 'metin') ozel = metinPaneli(k);
  else if (k.tur === 'sekil') ozel = sekilPaneli(k);
  else ozel = gorselPaneli(k);
  const g0 = k.giris || { tur: 'yok', gecikme: 0, sure: 0.8 };
  const hareket = bolum('Hareket', `
    <label class="alan"><span>Giriş</span><select data-p="giris.tur" data-yeniden>${GIRISLER.filter(x => x.id !== 'daktilo' || k.tur === 'metin').map(x => `<option value="${x.id}" ${g0.tur === x.id ? 'selected' : ''}>${esc(x.ad)}</option>`).join('')}</select></label>
    ${g0.tur !== 'yok' ? kaydirac('Gecikme', 'giris.gecikme', g0.gecikme || 0, 0, Math.max(1, Math.floor(d.sure)), 0.1, 'sn') + kaydirac('Süre', 'giris.sure', g0.sure || 0.8, 0.2, 3, 0.1, 'sn') : ''}
    <p class="soluk kucuk st-not">${g0.tur !== 'yok' ? 'Tasarım video olarak kaydedilir. Alttaki şeritte oynatıp deneyebilirsiniz.' : 'Katman, tasarım ekrana geldiğinde nasıl belirsin?'}</p>`);
  return bas + konum + ozel + hareket;
}

function golgeAlan(k) {
  const gl = k.golge || {};
  return anahtarAlan('Gölge', 'golge.acik', gl.acik, { yeniden: true }) + (gl.acik ? `
    <div class="st-alt-ayar">
      <div class="st-renkler">${renkAlan('Renk', 'golge.renk', gl.renk || 'rgba(0,0,0,0.45)')}</div>
      ${kaydirac('Koyuluk', 'golge.alfa', alfaAl(gl.renk || 'rgba(0,0,0,0.45)'), 0, 1, 0.01, 'yuzde')}
      ${kaydirac('Yumuşaklık', 'golge.bulanik', gl.bulanik ?? 24, 0, 120, 1, 'px')}
      ${kaydirac('Aşağı', 'golge.y', gl.y ?? 8, -60, 60, 1, 'px')}
      ${kaydirac('Yana', 'golge.x', gl.x || 0, -60, 60, 1, 'px')}
    </div>` : '');
}

function metinPaneli(k) {
  const yazi = yaziBul(k.yazi);
  return bolum('Metin', `
    <textarea data-p="metin" rows="3" aria-label="Metin">${esc(k.metin)}</textarea>
    <div class="st-ikili">
      <label class="alan"><span>Yazı tipi</span><select data-p="yazi" data-yeniden>${YAZILAR.map(y => `<option value="${y.id}" ${k.yazi === y.id ? 'selected' : ''} style="font-family:${y.id}">${esc(y.ad)}</option>`).join('')}</select></label>
      <label class="alan"><span>Kalınlık</span><select data-p="kalin" data-sayi>${yazi.kalin.map(w => `<option value="${w}" ${kalinlik(k.yazi, k.kalin) === w ? 'selected' : ''}>${KALIN_AD[w]}</option>`).join('')}</select></label>
    </div>
    <div class="st-ikili st-ortala">
      ${sayiAlan('Boyut', 'boyut', k.boyut, { min: 6, max: 1000, birim: 'px' })}
      <div class="st-renkler">${renkAlan('Renk', 'renk', k.renk)}</div>
    </div>
    <div class="st-ikili st-ortala">
      ${secimAlan('hiza', k.hiza || 'left', [['left', 'Sola', 'hSolM'], ['center', 'Ortaya', 'hOrtaM'], ['right', 'Sağa', 'hSagM']])}
      <div class="st-dugmeler">
        <button class="st-ikon st-harf" data-sec="buyuk" data-v="${!k.buyuk}" aria-pressed="${!!k.buyuk}" title="Büyük harf" aria-label="Büyük harf">AA</button>
        <button class="st-ikon st-harf" data-sec="italik" data-v="${!k.italik}" aria-pressed="${!!k.italik}" title="İtalik" aria-label="İtalik"><i>i</i></button>
      </div>
    </div>
    ${kaydirac('Satır aralığı', 'satir', k.satir || 1.2, 0.8, 2.2, 0.01, 'ondalik')}
    ${kaydirac('Harf aralığı', 'aralik', k.aralik || 0, -100, 400, 5, 'isaretli')}
    <button class="btn btn-kucuk st-genis" data-act="metin-duzenle">Tuvalde düzenle</button>`) +
  bolum('Efektler', `
    ${anahtarAlan('Zemin kutusu', 'zemin.acik', k.zemin && k.zemin.acik, { yeniden: true })}
    ${k.zemin && k.zemin.acik ? `<div class="st-alt-ayar"><div class="st-renkler">${renkAlan('Zemin', 'zemin.renk', k.zemin.renk)}</div>
      ${kaydirac('İç boşluk', 'zemin.pay', k.zemin.pay ?? 0.35, 0, 1.5, 0.01, 'ondalik')}
      ${kaydirac('Köşe', 'zemin.yaricap', k.zemin.yaricap ?? 0.2, 0, 1, 0.01, 'ondalik')}</div>` : ''}
    ${anahtarAlan('Kontur', 'kontur.acik', k.kontur && k.kontur.k > 0, { yeniden: true })}
    ${k.kontur && k.kontur.k > 0 ? `<div class="st-alt-ayar"><div class="st-renkler">${renkAlan('Kontur', 'kontur.renk', k.kontur.renk)}</div>${kaydirac('Kalınlık', 'kontur.k', k.kontur.k, 1, 30, 0.5, 'px')}</div>` : ''}
    ${golgeAlan(k)}`);
}

function sekilPaneli(k) {
  const df = k.dolgu || { tur: 'renk', renk: '#fff' };
  const cizgi = k.bicim === 'cizgi';
  return bolum('Şekil', `
    ${secimAlan('bicim', k.bicim, [['dikdortgen', 'Dikdörtgen'], ['elips', 'Elips'], ['cizgi', 'Çizgi'], ['yildiz', 'Rozet']], { yeniden: true })}
    ${cizgi ? '' : secimAlan('dolgu.tur', df.tur || 'renk', [['renk', 'Düz'], ['gecis', 'Geçiş'], ['yok', 'Dolgusuz']], { yeniden: true })}
    <div class="st-renkler">${(cizgi || df.tur !== 'yok') ? renkAlan(df.tur === 'gecis' && !cizgi ? 'Başlangıç' : 'Renk', 'dolgu.renk', df.renk) : ''}${df.tur === 'gecis' && !cizgi ? renkAlan('Bitiş', 'dolgu.renk2', df.renk2 || df.renk) : ''}</div>
    ${df.tur === 'gecis' && !cizgi ? kaydirac('Açı', 'dolgu.aci', df.aci ?? 180, 0, 360, 1, 'derece') : ''}
    ${k.bicim === 'dikdortgen' ? kaydirac('Köşe', 'yaricap', k.yaricap || 0, 0, Math.round(Math.min(k.w, k.h) / 2), 1, 'px') : ''}
    ${k.bicim === 'yildiz' ? kaydirac('Uç sayısı', 'uc', k.uc || 14, 5, 32, 1, '') : ''}
    ${cizgi ? '' : `<div class="st-renkler">${renkAlan('Kenar', 'kenar.renk', (k.kenar && k.kenar.renk) || '#000000')}</div>${kaydirac('Kenar kalınlığı', 'kenar.k', (k.kenar && k.kenar.k) || 0, 0, 60, 1, 'px')}`}`) +
  bolum('Efektler', golgeAlan(k));
}

function gorselPaneli(k) {
  const m = store.media(k.mediaId);
  const r = k.renkAyar || {};
  const hazir = RENK_HAZIR.find(([, , v]) => (r.p || 0) === v.p && (r.k || 0) === v.k && (r.d || 0) === v.d);
  const video = k.tur === 'video';
  return bolum(video ? 'Video' : 'Görsel', `
    <div class="st-gorsel-bilgi">${m ? `${!video || m.poster ? `<img src="/medya/${encodeURIComponent(video ? m.poster : m.file)}" alt="">` : `<i class="st-gorsel-yok">${svg('video')}</i>`}<span><b>${esc(m.name)}</b><small class="mono">${m.w || '?'}×${m.h || '?'}${video && m.duration ? ' · ' + gosterim('sn', m.duration) : ''}</small></span>` : '<span class="soluk">Dosya bulunamadı</span>'}</div>
    ${video ? '' : `<button class="btn btn-kucuk st-genis" data-act="gorsel-degistir">${svg('gorsel')}Görseli değiştir</button><div data-degistir-kutu hidden></div>`}
    ${secimAlan('sigdir', k.sigdir || 'kapla', [['kapla', 'Kutuyu doldur'], ['sigdir', 'Tamamını göster']], { yeniden: true })}
    ${k.sigdir !== 'sigdir' ? `<div class="st-ikili st-ortala"><button class="btn btn-kucuk" data-act="kirp" aria-pressed="${kirpilan === k}">${svg('kirp')}${kirpilan === k ? 'Kırpmayı bitir' : 'Kırp ve kaydır'}</button><span class="soluk kucuk">Çift tıklayarak da kırpabilirsiniz</span></div>
      ${kaydirac('Yakınlaştır', 'yakin', k.yakin || 1, 1, 5, 0.01, 'kat')}` : ''}
    <div class="st-dugmeler">
      <button class="st-ikon" data-act="ayna-x" aria-pressed="${!!k.aynaX}" title="Yatay aynala" aria-label="Yatay aynala">${svg('aynaX')}</button>
      <button class="st-ikon" data-act="ayna-y" aria-pressed="${!!k.aynaY}" title="Dikey aynala" aria-label="Dikey aynala">${svg('aynaY')}</button>
    </div>
    ${kaydirac('Köşe', 'yaricap', k.yaricap || 0, 0, Math.round(Math.min(k.w, k.h) / 2), 1, 'px')}
    <div class="st-renkler">${renkAlan('Kenar', 'kenar.renk', (k.kenar && k.kenar.renk) || '#ffffff')}</div>
    ${kaydirac('Kenar kalınlığı', 'kenar.k', (k.kenar && k.kenar.k) || 0, 0, 60, 1, 'px')}
    ${video ? '' : anahtarAlan('Yavaş yakınlaşma (video olarak kaydedilir)', 'kenBurns', k.kenBurns)}`) +
  bolum('Renk', `
    <div class="st-hazir">${RENK_HAZIR.map(([id, ad]) => `<button type="button" data-hazir="${id}" aria-pressed="${hazir && hazir[0] === id}">${ad}</button>`).join('')}</div>
    ${kaydirac('Parlaklık', 'renkAyar.p', r.p || 0, -100, 100, 1, 'isaretli')}
    ${kaydirac('Kontrast', 'renkAyar.k', r.k || 0, -100, 100, 1, 'isaretli')}
    ${kaydirac('Doygunluk', 'renkAyar.d', r.d || 0, -100, 100, 1, 'isaretli')}
    ${kaydirac('Bulanıklık', 'renkAyar.b', r.b || 0, 0, 30, 0.5, 'px')}`) +
  bolum('Efektler', golgeAlan(k));
}

// Sürükleme sırasında konum alanlarını güncel tut (paneli baştan çizmeden)
function ozellikSayilari() {
  const box = kok && $('[data-ozellik]', kok);
  const k = tekSecili();
  if (!box || !k) return;
  for (const yol of ['x', 'y', 'w', 'h', 'don', 'boyut']) {
    const el = $(`input[data-p="${yol}"]`, box);
    if (el && document.activeElement !== el) el.value = yuv(k[yol], yol === 'boyut' ? 1 : 0);
  }
  const yk = $('input[data-p="yakin"]', box);
  if (yk && document.activeElement !== yk) { yk.value = k.yakin || 1; yk.nextElementSibling.textContent = gosterim('kat', k.yakin || 1); }
}

function panelGirdi(e) {
  const el = e.target;
  const yol = el.dataset.p;
  if (!yol) return;
  if (el.type === 'number' && e.type === 'input' && el.value === '') return;
  const hedefD = el.hasAttribute('data-d');
  let v;
  if (el.type === 'checkbox') v = el.checked;
  else if (el.type === 'number' || el.type === 'range' || el.hasAttribute('data-sayi')) { v = parseFloat(el.value); if (!isFinite(v)) return; }
  else v = el.value;
  // Seçim kutuları change ile, yazı alanları ve kaydırıcılar input ile işlenir (aynı değişiklik iki kez sayılmasın)
  const degisimle = el.type === 'checkbox' || el.tagName === 'SELECT';
  if (degisimle !== (e.type === 'change')) return;
  if (el.type === 'range' && el.dataset.goster != null) el.nextElementSibling.textContent = gosterim(el.dataset.goster, v);
  if (yol === 'ad' && !hedefD) {
    const k = tekSecili();
    if (k) { k.ad = v; kirliYap(); if (solSekme === 'katman') { const b = $(`.st-katman[data-k="${k.id}"] b`, kok); if (b) b.textContent = v; } }
    return;
  }
  onceKaydet((hedefD ? 'd:' : 'k:') + yol + ':' + secili.join());
  if (hedefD) degerKoyD(yol, v);
  else for (const k of seciliKatmanlar()) if (!k.kilit) degerKoy(k, yol, v);
  const yeniden = el.hasAttribute('data-yeniden') || yol === 'giris.tur' || yol === 'kontur.acik';
  degisti({ panel: yeniden && e.type === 'change', zaman: yol.startsWith('giris') || yol === 'kenBurns' || yol === 'sure' });
  if (yaziyor) yaziKonumla();
}

function degerKoyD(yol, v) {
  if (yol === 'sure') { d.sure = sinir(v, 2, 60); return; }
  koy(d, yol, v);
  if (yol === 'arka.tur' && v === 'gecis' && !d.arka.renk2) { d.arka.renk2 = palet() ? palet().sf : '#000000'; d.arka.aci = 180; }
}

function degerKoy(k, yol, v) {
  switch (yol) {
    case 'x': case 'y': k[yol] = v; return;
    case 'w': {
      const c = k.x + k.w / 2;
      k.w = Math.max(1, v);
      k.x = c - k.w / 2;
      if (k.tur === 'metin') { const cy = k.y; k.h = metinDuzeni(k).h; k.y = cy; }
      return;
    }
    case 'h': { const c = k.y + k.h / 2; k.h = Math.max(1, v); k.y = c - k.h / 2; return; }
    case 'don': k.don = sinir(v, -180, 180); return;
    case 'boyut': k.boyut = sinir(v, 6, 1000); k.h = metinDuzeni(k).h; return;
    case 'yazi': k.yazi = v; k.kalin = kalinlik(v, k.kalin || 400); return;
    case 'golge.alfa': { k.golge = k.golge || {}; k.golge.renk = renkYap(hexAl(k.golge.renk || '#000000'), v); return; }
    case 'kontur.acik': k.kontur = k.kontur || { renk: '#000000' }; k.kontur.k = v ? Math.max(2, Math.round(k.boyut / 24)) : 0; return;
    case 'giris.tur': k.giris = k.giris || { gecikme: 0, sure: 0.8 }; k.giris.tur = v; return;
    case 'bicim':
      k.bicim = v;
      if (v === 'cizgi') k.h = Math.max(3, Math.min(k.h, 24 * u()));
      return;
    default: koy(k, yol, v);
  }
}

function secimDugmesi(b) {
  const yol = b.dataset.sec;
  let v = b.dataset.v;
  if (v === 'true') v = true; else if (v === 'false') v = false;
  const hedefD = b.hasAttribute('data-d');
  onceKaydet(null);
  if (hedefD) degerKoyD(yol, v);
  else for (const k of seciliKatmanlar()) if (!k.kilit) degerKoy(k, yol, v);
  const grup = b.closest('[data-sec-grup]');
  if (grup) $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === b));
  else { b.setAttribute('aria-pressed', v); b.dataset.v = String(!v); }
  const yeniden = b.hasAttribute('data-yeniden');
  degisti({ panel: yeniden });
  if (yaziyor) yaziKonumla();
}

function renkHazir(id) {
  const k = tekSecili();
  const h = RENK_HAZIR.find(x => x[0] === id);
  if (!k || !h) return;
  onceKaydet(null);
  k.renkAyar = { ...(k.renkAyar || {}), ...h[2] };
  degisti({ panel: true });
}

function paletUygula(id) {
  const p = P.palettes.find(x => x.id === id);
  if (!p) return;
  onceKaydet(null);
  d.paletId = p.id;
  d.arka = d.arka.tur === 'gecis' ? { ...d.arka, renk: p.bg, renk2: p.sf } : { tur: 'renk', renk: p.bg };
  degisti({ panel: true });
}

function gorselDegistir(b) {
  const kutu = $('[data-degistir-kutu]', kok);
  if (!kutu) return;
  kutu.hidden = !kutu.hidden;
  b.setAttribute('aria-expanded', !kutu.hidden);
  if (kutu.hidden) return;
  const k = tekSecili();
  medyaSecici(kutu, k && k.mediaId, id => {
    const m = store.media(id);
    const k2 = tekSecili();
    if (!m || !k2) return;
    if (m.type === 'video') { bildir('Video, görselin yerine konamaz. Ekle sekmesinden ekleyin.', true); return; }
    onceKaydet(null);
    k2.mediaId = m.id; k2.ad = m.name; k2.odak = { x: 0.5, y: 0.5 }; k2.yakin = 1;
    degisti({ panel: true, sol: true });
  });
}

// ---------------------------------------------------------------- Renk seçici
function hexAl(c) {
  if (!c || c === 'transparent') return '#000000';
  if (c[0] === '#') {
    if (c.length === 4) return '#' + [...c.slice(1)].map(x => x + x).join('');
    return c.slice(0, 7).toLowerCase();
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return '#000000';
  const [r, gg, b] = m[1].split(',').map(x => parseFloat(x));
  return '#' + [r, gg, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
}
function alfaAl(c) {
  const m = c && c.match(/rgba\(([^)]+)\)/);
  return m ? parseFloat(m[1].split(',')[3]) : 1;
}
function renkYap(hex, a) {
  if (a == null || a >= 1) return hex;
  const r = parseInt(hex.slice(1, 3), 16), gg = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${gg},${b},${Math.round(a * 100) / 100})`;
}
function belgeRenkleri() {
  const s = new Set();
  const ekle = c => { if (c && c !== 'transparent') s.add(hexAl(c)); };
  ekle(d.arka.renk); ekle(d.arka.renk2);
  for (const k of d.katmanlar) {
    ekle(k.renk); if (k.dolgu && k.dolgu.tur !== 'yok') { ekle(k.dolgu.renk); if (k.dolgu.tur === 'gecis') ekle(k.dolgu.renk2); }
    if (k.zemin && k.zemin.acik) ekle(k.zemin.renk);
    if (k.kenar && k.kenar.k) ekle(k.kenar.renk);
  }
  return [...s].slice(0, 16);
}

function renkAc(btn) {
  if (acikPop && acikPop._dugme === btn) { popKapat(); return; }
  popKapat();
  const yol = btn.dataset.renk;
  const hedefD = btn.hasAttribute('data-d');
  const hedefler = hedefD ? null : seciliKatmanlar().filter(k => !k.kilit);
  const simdiki = hedefD ? al(d, yol) : al(hedefler[0], yol);
  const p = palet();
  const paletRenk = p ? [p.bg, p.sf, p.ink, p.mu, p.ac, p.ac2] : ['#191b1a', '#ffffff', '#ffb23e', '#cf3520', '#237a4b', '#f5efe6'];
  const temel = ['#ffffff', '#000000', '#191b1a', '#f5efe6', '#cf3520', '#ffb23e'];
  const pop = document.createElement('div');
  pop.className = 'st-pop st-renk-pop';
  pop._dugme = btn;
  const sw = renkler => renkler.map(c => `<button type="button" class="st-ornek" data-c="${esc(c)}" style="background:${esc(c)}" aria-label="${esc(c)}" title="${esc(c)}"></button>`).join('');
  pop.innerHTML = `
    <div class="st-renk-ust"><input type="color" value="${hexAl(simdiki)}" aria-label="Renk seç"><input type="text" class="mono" value="${hexAl(simdiki)}" maxlength="7" aria-label="Renk kodu" spellcheck="false">
      ${btn.hasAttribute('data-seffaf') ? '<button type="button" class="st-ornek seffaf" data-c="transparent" aria-label="Şeffaf" title="Şeffaf"></button>' : ''}</div>
    <h4>${p ? esc(p.name) + ' paleti' : 'Önerilen'}</h4><div class="st-ornekler">${sw(paletRenk)}</div>
    <h4>Tasarımdaki renkler</h4><div class="st-ornekler">${sw(belgeRenkleri())}</div>
    <h4>Temel</h4><div class="st-ornekler">${sw(temel)}</div>`;
  kok.appendChild(pop);
  acikPop = pop;
  const r = btn.getBoundingClientRect(), kr = kok.getBoundingClientRect();
  const pw = 248;
  let x = r.left - kr.left, y = r.bottom - kr.top + 6;
  if (x + pw > kr.width - 8) x = kr.width - pw - 8;
  pop.style.left = Math.max(8, x) + 'px';
  pop.style.top = y + 'px';
  // Ekranın altına taşarsa düğmenin üstünde aç
  requestAnimationFrame(() => {
    const ph = pop.offsetHeight;
    if (y + ph > kr.height - 8) {
      const ust = r.top - kr.top - ph - 6;
      pop.style.top = (ust >= 8 ? ust : Math.max(8, kr.height - ph - 8)) + 'px';
    }
  });
  const uygulaRenk = c => {
    onceKaydet('renk:' + yol + ':' + secili.join());
    const deger = c === 'transparent' ? c : renkYap(c, alfaAl(simdikiDeger()));
    if (hedefD) koy(d, yol, deger);
    else for (const k of hedefler) koy(k, yol, deger);
    btn.querySelector('i').style.background = deger;
    btn.setAttribute('aria-label', btn.textContent.trim() + ': ' + deger);
    $('input[type=color]', pop).value = hexAl(deger);
    const t = $('input[type=text]', pop); if (document.activeElement !== t) t.value = hexAl(deger);
    degisti();
    if (yaziyor) yaziKonumla();
  };
  const simdikiDeger = () => hedefD ? al(d, yol) : al(hedefler[0], yol);
  $('input[type=color]', pop).addEventListener('input', e => uygulaRenk(e.target.value));
  $('input[type=text]', pop).addEventListener('input', e => { const v = e.target.value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) uygulaRenk(v.toLowerCase()); });
  pop.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) uygulaRenk(b.dataset.c); e.stopPropagation(); });
  document.addEventListener('pointerdown', popDisari, true);
}
function popDisari(e) {
  if (!acikPop) return;
  if (acikPop.contains(e.target) || (acikPop._dugme && acikPop._dugme.contains(e.target))) return;
  if (acikPop.classList.contains('st-kaydet') && kayitta) return;
  popKapat();
}
function popKapat() {
  if (!acikPop) return;
  if (acikPop.classList.contains('st-kaydet')) { if (kayitta) return; acikPop.hidden = true; }
  else acikPop.remove();
  acikPop = null;
  document.removeEventListener('pointerdown', popDisari, true);
}

// ---------------------------------------------------------------- Zaman şeridi ve önizleme
function zamanTuru() { return d.video ? 'video' : hareketliMi(d) ? 'anim' : ''; }

function zamanCiz() {
  const box = kok && $('[data-zaman]', kok);
  if (!box) return;
  const tur = zamanTuru();
  kok.dataset.zaman = tur;
  if (!tur) { box.hidden = true; box.innerHTML = ''; oynatDurdur(); return; }
  box.hidden = false;
  if (tur === 'video') {
    if (!box.querySelector('[data-serit]')) {
      box.innerHTML = `
        <div class="st-zaman-ust">
          <button class="st-oynat" data-act="oynat" aria-label="Oynat">${svg('oynat')}</button>
          <span class="mono kucuk" data-zaman-yazi></span>
          <span class="bosluk"></span>
          <span class="soluk kucuk st-masaustu">Sarı tutamaklarla videonun başını ve sonunu kesin</span>
        </div>
        <div class="dz-serit" data-serit>
          <canvas class="dz-kareler" data-kareler></canvas>
          <i class="dz-disari dz-disari-sol" data-ds></i><i class="dz-disari dz-disari-sag" data-dg></i>
          <i class="dz-secim" data-secim></i>
          <button class="dz-tutamak" data-tut-z="bas" role="slider" aria-label="Başlangıç"></button>
          <button class="dz-tutamak" data-tut-z="son" role="slider" aria-label="Bitiş"></button>
          <i class="dz-oynak" data-oynak></i>
        </div>`;
      seritBagla(box);
      kareleriCiz();
    }
    seritYaz();
  } else {
    box.innerHTML = `
      <div class="st-zaman-ust">
        <button class="st-oynat" data-act="oynat" aria-label="Oynat">${svg('oynat')}</button>
        <span class="mono kucuk" data-zaman-yazi>${gosterim('sn', 0)} / ${gosterim('sn', d.sure)}</span>
        <span class="bosluk"></span>
        <span class="soluk kucuk st-masaustu">Çubukları sürükleyerek gecikmeyi, sağ ucundan süreyi değiştirin</span>
      </div>
      <div class="st-anim" data-anim>
        <div class="st-cetvel" data-cetvel>${cetvelHtml()}<i class="st-oynak" data-oynak></i></div>
        ${d.katmanlar.filter(k => !k.gizli && ((k.giris && k.giris.tur !== 'yok') || (k.tur === 'gorsel' && k.kenBurns))).reverse().map(k => {
          const gi = k.giris && k.giris.tur !== 'yok' ? k.giris : null;
          const bas = gi ? gi.gecikme || 0 : 0, sur = gi ? gi.sure || 0.8 : d.sure;
          return `<div class="st-iz${secili.includes(k.id) ? ' secili' : ''}" data-iz="${esc(k.id)}"><span class="st-iz-ad">${esc(k.ad || TUR_AD[k.tur])}</span><div class="st-iz-yol"><i class="st-iz-cubuk${gi ? '' : ' sabit'}" data-cubuk style="left:${bas / d.sure * 100}%;width:${Math.min(100, sur / d.sure * 100)}%">${gi ? '<b data-uc></b>' : ''}</i></div></div>`;
        }).join('')}
      </div>`;
    animBagla(box);
  }
}
function cetvelHtml() {
  const adim = d.sure > 20 ? 5 : d.sure > 8 ? 2 : 1;
  let h = '';
  for (let t = 0; t <= d.sure + 1e-6; t += adim) h += `<span style="left:${t / d.sure * 100}%">${t}</span>`;
  return h;
}

function seritYaz() {
  const box = $('[data-zaman]', kok);
  if (!box || !d.video) return;
  const D = vEl && vEl.duration ? vEl.duration : (store.media(d.video.mediaId) || {}).duration || d.video.son || 1;
  const a = d.video.bas / D * 100, b = d.video.son / D * 100;
  $('[data-secim]', box).style.cssText = `left:${a}%;right:${100 - b}%`;
  $('[data-ds]', box).style.width = a + '%';
  $('[data-dg]', box).style.width = (100 - b) + '%';
  const tb = $('[data-tut-z="bas"]', box), ts = $('[data-tut-z="son"]', box);
  tb.style.left = a + '%'; ts.style.left = b + '%';
  for (const [t, v] of [[tb, d.video.bas], [ts, d.video.son]]) {
    t.setAttribute('aria-valuemin', 0); t.setAttribute('aria-valuemax', D.toFixed(1));
    t.setAttribute('aria-valuenow', v.toFixed(1)); t.setAttribute('aria-valuetext', gosterim('sn', v));
  }
  $('[data-zaman-yazi]', box).textContent = `${gosterim('sn', d.video.bas)} – ${gosterim('sn', d.video.son)} · ${gosterim('sn', d.video.son - d.video.bas)}`;
  oynakYaz();
}
function oynakYaz() {
  const o = kok && $('[data-oynak]', kok);
  if (!o) return;
  if (d.video && vEl && vEl.duration) o.style.left = (vEl.currentTime / vEl.duration * 100) + '%';
  else if (!d.video) {
    o.style.left = ((onizT == null ? d.sure : onizT) / d.sure * 100) + '%';
    const y = $('[data-zaman-yazi]', kok);
    if (y) y.textContent = `${gosterim('sn', onizT == null ? d.sure : onizT)} / ${gosterim('sn', d.sure)}`;
  }
}

let aramaBekliyor = null;
function kareyeGit(t) {
  if (!vEl) return;
  aramaBekliyor = t;
  if (vEl.seeking) return;
  const git = () => {
    if (aramaBekliyor == null || !vEl) return;
    const h = aramaBekliyor; aramaBekliyor = null;
    vEl.currentTime = h;
    vEl.addEventListener('seeked', git, { once: true });
  };
  git();
  oynakYaz();
}

function seritBagla(box) {
  const serit = $('[data-serit]', box);
  const enKisa = () => Math.min(0.5, (vEl && vEl.duration) || 0.5);
  const D = () => (vEl && vEl.duration) || d.video.son || 1;
  const ayarla = (tur, v) => {
    if (tur === 'bas') d.video.bas = sinir(v, 0, d.video.son - enKisa());
    else d.video.son = sinir(v, d.video.bas + enKisa(), D());
    d.sure = Math.round((d.video.son - d.video.bas) * 100) / 100;
    kareyeGit(tur === 'bas' ? d.video.bas : d.video.son);
    seritYaz();
    kirliYap();
  };
  $$('[data-tut-z]', box).forEach(t => {
    let aktif = false;
    t.addEventListener('pointerdown', e => {
      if (kayitta || !d.video) return;
      e.preventDefault();
      t.setPointerCapture(e.pointerId);
      aktif = true; t.classList.add('tutuluyor');
      oynatDurdur();
      onceKaydet('serit-' + t.dataset.tutZ);
    });
    t.addEventListener('pointermove', e => {
      if (!aktif) return;
      const r = serit.getBoundingClientRect();
      ayarla(t.dataset.tutZ, sinir((e.clientX - r.left) / r.width, 0, 1) * D());
    });
    const bit = () => { aktif = false; t.classList.remove('tutuluyor'); };
    t.addEventListener('pointerup', bit);
    t.addEventListener('pointercancel', bit);
    t.addEventListener('keydown', e => {
      const adim = (e.shiftKey ? 1 : 0.1) * ({ ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key] || 0);
      if (!adim) return;
      e.preventDefault(); e.stopPropagation();
      oynatDurdur();
      onceKaydet('serit-' + t.dataset.tutZ);
      ayarla(t.dataset.tutZ, (t.dataset.tutZ === 'bas' ? d.video.bas : d.video.son) + adim);
    });
  });
  serit.addEventListener('pointerdown', e => {
    if (e.target.closest('[data-tut-z]') || kayitta || !vEl) return;
    const r = serit.getBoundingClientRect();
    oynatDurdur();
    kareyeGit(sinir(sinir((e.clientX - r.left) / r.width, 0, 1) * D(), d.video.bas, d.video.son));
  });
}

let kareIs = 0;
async function kareleriCiz() {
  const is = ++kareIs;
  const c = kok && $('[data-kareler]', kok);
  if (!c || !d.video) return;
  const m = store.media(d.video.mediaId);
  if (!m) return;
  const r = c.getBoundingClientRect();
  if (!r.width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  const x = c.getContext('2d');
  const kh = c.height, kw = Math.round(kh * ((m.w && m.h) ? m.w / m.h : 16 / 9));
  const n = Math.max(1, Math.ceil(c.width / kw));
  const v = document.createElement('video');
  v.muted = true; v.preload = 'auto'; v.playsInline = true;
  const olay = (ad, ms) => new Promise((coz, red) => {
    const t = setTimeout(() => red(new Error(ad)), ms);
    v.addEventListener(ad, () => { clearTimeout(t); coz(); }, { once: true });
  });
  try {
    v.src = '/medya/' + encodeURIComponent(m.file);
    await olay('loadeddata', 15000);
    const D = v.duration;
    const ko = kw / kh, vo = v.videoWidth / v.videoHeight;
    const kW = vo > ko ? v.videoHeight * ko : v.videoWidth, kH = vo > ko ? v.videoHeight : v.videoWidth / ko;
    for (let i = 0; i < n; i++) {
      if (is !== kareIs || !kok) return;
      const bekle = olay('seeked', 5000);
      v.currentTime = D * (i + 0.5) / n;
      await bekle;
      if (is !== kareIs || !kok) return;
      x.drawImage(v, (v.videoWidth - kW) / 2, (v.videoHeight - kH) / 2, kW, kH, i * kw, 0, kw, kh);
    }
  } catch { /* şerit karesiz de çalışır */ }
  finally { v.removeAttribute('src'); v.load(); }
}

function animBagla(box) {
  const cetvel = $('[data-cetvel]', box);
  const zamanAl = (e, el) => { const r = el.getBoundingClientRect(); return sinir((e.clientX - r.left) / r.width, 0, 1) * d.sure; };
  cetvel.addEventListener('pointerdown', e => {
    if (kayitta) return;
    oynatDurdur();
    cetvel.setPointerCapture(e.pointerId);
    onizT = zamanAl(e, cetvel); istekCiz(); oynakYaz();
    const hareket = ev => { onizT = zamanAl(ev, cetvel); istekCiz(); oynakYaz(); };
    const bit = () => { cetvel.removeEventListener('pointermove', hareket); onizT = null; istekCiz(); oynakYaz(); };
    cetvel.addEventListener('pointermove', hareket);
    cetvel.addEventListener('pointerup', bit, { once: true });
    cetvel.addEventListener('pointercancel', bit, { once: true });
  });
  $$('[data-iz]', box).forEach(satir => {
    const cubuk = $('[data-cubuk]', satir);
    $('.st-iz-ad', satir).addEventListener('click', () => { secili = [satir.dataset.iz]; secimDegisti(); });
    if (cubuk.classList.contains('sabit')) return;
    cubuk.addEventListener('pointerdown', e => {
      if (kayitta) return;
      e.preventDefault(); e.stopPropagation();
      const k = d.katmanlar.find(x => x.id === satir.dataset.iz);
      if (!k) return;
      oynatDurdur();
      if (!secili.includes(k.id)) { secili = [k.id]; secimDegisti(); }
      const uc = !!e.target.closest('[data-uc]');
      const yol = $('.st-iz-yol', satir).getBoundingClientRect();
      const bx = e.clientX, g0 = k.giris.gecikme || 0, s0 = k.giris.sure || 0.8;
      cubuk.setPointerCapture(e.pointerId);
      onceKaydet('iz:' + k.id + (uc ? ':s' : ':g'));
      const hareket = ev => {
        const dt = (ev.clientX - bx) / yol.width * d.sure;
        if (uc) k.giris.sure = Math.round(sinir(s0 + dt, 0.2, 5) * 10) / 10;
        else k.giris.gecikme = Math.round(sinir(g0 + dt, 0, Math.max(0, d.sure - 0.2)) * 10) / 10;
        cubuk.style.left = (k.giris.gecikme / d.sure * 100) + '%';
        cubuk.style.width = Math.min(100, k.giris.sure / d.sure * 100) + '%';
        onizT = Math.min(d.sure, (k.giris.gecikme || 0) + (uc ? k.giris.sure : 0));
        kirliYap(); istekCiz(); oynakYaz();
      };
      const bit = () => { cubuk.removeEventListener('pointermove', hareket); onizT = null; istekCiz(); oynakYaz(); ozellikCiz(); };
      cubuk.addEventListener('pointermove', hareket);
      cubuk.addEventListener('pointerup', bit, { once: true });
      cubuk.addEventListener('pointercancel', bit, { once: true });
    });
  });
  oynakYaz();
}

function oynatDegistir() {
  if (oynat) { oynatDurdur(); return; }
  if (yaziyor) yaziBitir();
  if (kirpilan) kirpBitir();
  const b = $('[data-act="oynat"]', kok);
  if (b) { b.innerHTML = svg('dur'); b.setAttribute('aria-label', 'Durdur'); }
  if (d.video && vEl) {
    if (vEl.currentTime < d.video.bas || vEl.currentTime >= d.video.son - 0.05) vEl.currentTime = d.video.bas;
    vEl.play().catch(() => {});
    oynat = { tur: 'video' };
    const dongu = () => {
      if (!oynat || !vEl) return;
      if (vEl.currentTime >= d.video.son || vEl.currentTime < d.video.bas - 0.1) vEl.currentTime = d.video.bas;
      onizT = Math.max(0, vEl.currentTime - d.video.bas);
      istekCiz(); oynakYaz();
      oynat.raf = requestAnimationFrame(dongu);
    };
    oynat.raf = requestAnimationFrame(dongu);
  } else {
    oynat = { tur: 'anim', bas: performance.now() };
    const dongu = () => {
      if (!oynat) return;
      onizT = (performance.now() - oynat.bas) / 1000;
      if (onizT >= d.sure) { oynatDurdur(); return; }
      istekCiz(); oynakYaz();
      oynat.raf = requestAnimationFrame(dongu);
    };
    oynat.raf = requestAnimationFrame(dongu);
  }
}
function oynatDurdur() {
  if (!oynat) return;
  cancelAnimationFrame(oynat.raf);
  if (oynat.tur === 'video' && vEl) vEl.pause();
  oynat = null;
  onizT = null;
  const b = kok && $('[data-act="oynat"]', kok);
  if (b) { b.innerHTML = svg('oynat'); b.setAttribute('aria-label', 'Oynat'); }
  istekCiz(); oynakYaz();
}

// ---------------------------------------------------------------- Klavye, yapıştırma, bırakma
function tus(e) {
  if (!kok || kayitta) return;
  const hedef = e.target;
  const yaziAlani = hedef && hedef.closest && hedef.closest('input, textarea, select, [contenteditable]');
  const mod = e.metaKey || e.ctrlKey;
  const k = e.key;
  const kl = k.length === 1 ? k.toLowerCase() : k;
  if (mod && kl === 's') { e.preventDefault(); kaydetAc(); return; }
  if (yaziAlani) { if (k === 'Escape') hedef.blur(); return; }
  if (acikPop && k === 'Escape') { popKapat(); return; }
  if (k === ' ') { if (!bosluk) { bosluk = true; orta.classList.add('kaydirilir'); } e.preventDefault(); return; }
  if (mod && kl === 'z') { e.preventDefault(); if (e.shiftKey) yinele(); else geriAl(); return; }
  if (mod && kl === 'y') { e.preventDefault(); yinele(); return; }
  if (mod && kl === 'd') { e.preventDefault(); cogalt(); return; }
  if (mod && kl === 'c') { if (kopyalaKatman()) e.preventDefault(); return; }
  if (mod && kl === 'x') { if (kopyalaKatman()) { e.preventDefault(); sil(); } return; }
  if (mod && kl === 'a') { e.preventDefault(); secili = d.katmanlar.filter(x => !x.gizli && !x.kilit).map(x => x.id); secimDegisti(); return; }
  if (mod && (k === '=' || k === '+')) { e.preventDefault(); zoomAdim(1); return; }
  if (mod && k === '-') { e.preventDefault(); zoomAdim(-1); return; }
  if (mod && k === '0') { e.preventDefault(); zoomYap(null); return; }
  if (mod && k === '1') { e.preventDefault(); zoomYap(1); return; }
  if (mod) return;
  if (k === 'Delete' || k === 'Backspace') { if (secili.length) { e.preventDefault(); sil(); } return; }
  if (k === 'Escape') { if (kirpilan) kirpBitir(); else if (secili.length) { secili = []; secimDegisti(); } return; }
  if (k === 'Enter') {
    const t = tekSecili();
    if (!t) return;
    e.preventDefault();
    if (t.tur === 'metin') yaziBasla(t);
    else if (t.tur === 'gorsel' || t.tur === 'video') { if (kirpilan) kirpBitir(); else kirpBasla(t); }
    return;
  }
  if (k === ']') { sirala(e.shiftKey ? 'enOn' : 'on'); return; }
  if (k === '[') { sirala(e.shiftKey ? 'enArka' : 'arka'); return; }
  const ok = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (ok && secili.length) {
    e.preventDefault();
    const adim = e.shiftKey ? 10 : 1;
    onceKaydet('ok:' + secili.join());
    for (const x of seciliKatmanlar()) if (!x.kilit) { x.x += ok[0] * adim; x.y += ok[1] * adim; }
    degisti();
  }
}
function tusBirak(e) {
  if (e.key === ' ' && bosluk) { bosluk = false; if (orta) orta.classList.remove('kaydirilir'); }
}

function yapistirOlay(e) {
  if (!kok || kayitta) return;
  const h = e.target;
  if (h && h.closest && h.closest('input, textarea, select')) return;
  const dosyalar = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => f.type.startsWith('image/'));
  if (dosyalar.length) { e.preventDefault(); dosyalariEkle(dosyalar); return; }
  if (panoKopya) { e.preventDefault(); yapistir(); }
}

function birakildi(e) {
  e.preventDefault();
  orta.classList.remove('birakilir');
  if (kayitta) return;
  const dosyalar = [...e.dataTransfer.files].filter(f => /^(image|video)\//.test(f.type));
  if (dosyalar.length) dosyalariEkle(dosyalar, nokta(e));
}

async function dosyalariEkle(dosyalar, konum) {
  for (const f of dosyalar) {
    bildir('Yükleniyor: ' + f.name);
    try {
      const m = await dosyaYukle(f, null);
      if (!store.media(m.id)) store.db.media.push(m);
      if (!kok) return;
      medyaEkle(m.id, konum && f.type.startsWith('image/') ? konum : null);
    } catch (err) { bildir(err.message || 'Yüklenemedi', true); }
  }
}

// ---------------------------------------------------------------- Kaydetme
function kullanim(id) {
  const db = store.db;
  const akis = db.playlists.reduce((n, p) => n + (p.items || []).filter(i => i.refId === id).length, 0);
  const pano = db.boards.filter(b => b.mediaId === id || (b.promo && b.promo.imageId === id)).length;
  const urun = db.catalog.categories.reduce((n, c) => n + c.items.filter(x => x.imageId === id).length, 0);
  return { akis, pano, urun, toplam: akis + pano + urun };
}
function kullanimMetni(u0) {
  const p = [];
  if (u0.akis) p.push(u0.akis + ' akış öğesi');
  if (u0.pano) p.push(u0.pano + ' pano');
  if (u0.urun) p.push(u0.urun + ' ürün');
  return p.join(', ');
}

function kaydetAc() {
  if (kayitta) return;
  if (yaziyor) yaziBitir();
  if (kirpilan) kirpBitir();
  oynatDurdur();
  const pop = $('[data-kaydet-pop]', kok);
  if (acikPop === pop) { popKapat(); return; }
  popKapat();
  const hareketli = !d.video && hareketliMi(d);
  const destek = videoDestegi();
  const varsayilan = d.video ? (destek ? 'video' : 'foto') : hareketli && destek ? 'anim' : 'foto';
  const kaynakKul = !d.id && kaynakId ? kullanim(kaynakId) : null;
  const eski = d.mediaId && store.media(d.mediaId);
  const eskiKul = eski ? kullanim(eski.id) : null;
  const secenekler = d.video ? [['video', 'Video (MP4)'], ['foto', 'Bu kare (JPG)']] : hareketli ? [['anim', 'Hareketli (MP4)'], ['foto', 'Durağan (JPG)']] : null;
  pop.innerHTML = `
    <h3>Kaydet</h3>
    ${secenekler ? `<div class="parca st-genis" data-cikti>${secenekler.map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${v === varsayilan}" ${(v === 'video' || v === 'anim') && !destek ? 'disabled' : ''}>${a}</button>`).join('')}</div>` : ''}
    <p class="st-cikti-not" data-cikti-not></p>
    ${(d.video || hareketli) && !destek ? `<p class="uyari kucuk">${svg('uyari')}<span>Video kaydı yalnızca sunucu bilgisayarında, Chrome veya Edge ile <b>localhost</b> adresinden açınca çalışır. Bu cihazdan fotoğraf olarak kaydedebilirsiniz.</span></p>` : ''}
    ${kaynakKul && kaynakKul.toplam ? `<label class="anahtar"><input type="checkbox" data-degistir checked><i></i>Kullanıldığı yerlerde yenisini koy</label><p class="soluk kucuk">Asıl dosya ${esc(kullanimMetni(kaynakKul))} içinde kullanılıyor. Asıl dosya silinmez.</p>` : ''}
    ${eski ? `<p class="soluk kucuk">Bu tasarımın önceki dosyası yenisiyle değiştirilir${eskiKul && eskiKul.toplam ? ': ' + esc(kullanimMetni(eskiKul)) + ' kendiliğinden güncellenir' : ''}.</p>` : `<p class="soluk kucuk">Dosya <b>Fotoğraf ve video</b> sayfasına eklenir; oradan akışa koyabilirsiniz.</p>`}
    <div class="dz-ilerleme" data-ilerleme hidden><span class="cubuk"><i data-cubuk></i></span><span class="mono kucuk" data-yuzde></span></div>
    <div class="st-pop-dugmeler">
      <button class="btn btn-sade" data-act="pop-kapat">Vazgeç</button>
      <button class="btn" data-act="kaydet-durdur" hidden>Durdur</button>
      <button class="btn btn-ana" data-act="kaydet-basla">Kaydet</button>
    </div>`;
  pop.dataset.tur = varsayilan;
  const notYaz = () => {
    const t = pop.dataset.tur;
    $('[data-cikti-not]', pop).innerHTML = t === 'foto' ? `<b>${d.w}×${d.h} JPG fotoğraf</b>`
      : t === 'anim' ? `<b>${d.w}×${d.h} MP4 video · ${gosterim('sn', d.sure)}</b><br><span class="soluk kucuk">Hazırlanması birkaç saniye sürer.</span>`
      : `<b>${d.w}×${d.h} MP4 video · ${gosterim('sn', d.video.son - d.video.bas)}</b><br><span class="soluk kucuk">Hazırlanması videonun süresi kadar sürer; sekmeyi açık tutun.</span>`;
  };
  notYaz();
  pop.onclick = e => {
    const b = e.target.closest('[data-cikti] button');
    if (!b || b.disabled) return;
    pop.dataset.tur = b.dataset.v;
    $$('[data-cikti] button', pop).forEach(x => x.setAttribute('aria-pressed', x === b));
    notYaz();
  };
  pop.hidden = false;
  pop._dugme = $('[data-act="kaydet-ac"]', kok);
  acikPop = pop;
  document.addEventListener('pointerdown', popDisari, true);
  $('[data-act="kaydet-basla"]', pop).focus();
}

function ilerle(o, metin) {
  const pop = $('[data-kaydet-pop]', kok);
  const p = pop && $('[data-ilerleme]', pop);
  if (!p) return;
  p.hidden = false;
  $('[data-cubuk]', pop).style.width = Math.round(o * 100) + '%';
  $('[data-yuzde]', pop).textContent = metin || Math.round(o * 100) + '%';
}

async function kaydetBasla() {
  if (kayitta || !kok) return;
  const pop = $('[data-kaydet-pop]', kok);
  const tur = pop.dataset.tur || 'foto';
  const degistirKutu = $('[data-degistir]', pop);
  const degistir = degistirKutu ? degistirKutu.checked : false;
  kayitta = { iptal: false, is: null };
  const benim = kayitta;
  kok.classList.add('kayitta');
  $('[data-act="kaydet-basla"]', pop).disabled = true;
  $('[data-act="pop-kapat"]', pop).hidden = true;
  $('[data-act="kaydet-durdur"]', pop).hidden = tur === 'foto';
  $$('[data-cikti] button, [data-degistir]', pop).forEach(x => { x.disabled = true; });
  const ad = (d.ad || 'Tasarım').trim() || 'Tasarım';
  try {
    ilerle(0.02, 'Hazırlanıyor…');
    await kaynaklariHazirla(d, medyaBul);
    await document.fonts.ready;
    let dosya;
    if (tur === 'foto') dosya = await fotoUret(ad);
    else if (tur === 'anim') dosya = await animDosyasi(ad, benim);
    else dosya = await videoDosyasi(ad, benim);
    if (benim.iptal || kayitta !== benim) throw new Error('iptal');
    ilerle(0, 'Yükleniyor… 0%');
    const yeni = await dosyaYukle(dosya, o => ilerle(o, 'Yükleniyor… ' + Math.round(o * 100) + '%'));
    const eski = d.mediaId;
    const kayit = {
      ad, w: d.w, h: d.h, sure: d.sure, arka: d.arka, katmanlar: d.katmanlar, video: d.video,
      paletId: d.paletId || null, mediaId: yeni.id, kaynakId: d.kaynakId || kaynakId || null, updatedAt: Date.now()
    };
    const t = d.id ? await api.put('/api/designs/' + d.id, kayit) : await api.post('/api/designs', kayit);
    d.id = t.id; d.mediaId = yeni.id; d.kaynakId = kayit.kaynakId;
    await api.put('/api/media/' + yeni.id, { tasarimId: d.id, kind: 'tasarim' });
    if (eski && eski !== yeni.id) {
      await referanslariTasi(eski, yeni.id);
      if (store.media(eski)) await api.del('/api/media/' + eski).catch(() => {});
    } else if (!eski && degistir && kaynakId) await referanslariTasi(kaynakId, yeni.id);
    markOwnWrite();
    await store.load();
    if (kayitta !== benim || !kok) return;
    kirli = false;
    taslakSil();
    kayitta = null;
    kok.classList.remove('kayitta');
    popKapat();
    bildir('Kaydedildi: ' + ad + (tur === 'foto' ? ' (JPG)' : ' (MP4)'));
    basGuncelle();
    $('[data-durum]', kok).textContent = 'Kaydedildi';
    if (donus.includes('/panolar/')) { location.hash = donus; return; }
    history.replaceState(null, '', '#/tasarim/' + encodeURIComponent(d.id));
    donus = '#/tasarim';
    $('[data-act="geri-git"]', kok).setAttribute('href', donus);
  } catch (e) {
    if (benim.iptal || e.message === 'iptal') bildir('Kayıt durduruldu');
    else bildir(e.message || 'Kaydedilemedi', true);
  } finally {
    if (kayitta === benim) {
      kayitta = null;
      if (kok) {
        kok.classList.remove('kayitta');
        const p = $('[data-kaydet-pop]', kok);
        if (p && !p.hidden) {
          $('[data-act="kaydet-basla"]', p).disabled = false;
          $('[data-act="pop-kapat"]', p).hidden = false;
          $('[data-act="kaydet-durdur"]', p).hidden = true;
          $$('[data-cikti] button, [data-degistir]', p).forEach(x => { x.disabled = false; });
          $('[data-ilerleme]', p).hidden = true;
        }
      }
    }
  }
}

function dosyaAdi(ad, uz) { return ad.replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80) + '.' + uz; }

async function fotoUret(ad) {
  const c = document.createElement('canvas');
  c.width = d.w; c.height = d.h;
  const x = c.getContext('2d');
  tasarimCiz(x, d, { olcek: 1, t: null, medyaBul, videoKaynak });
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  if (!blob) throw new Error('Fotoğraf oluşturulamadı');
  ilerle(0.1, 'Hazır');
  return new File([blob], dosyaAdi(ad, 'jpg'), { type: 'image/jpeg' });
}

async function kodlayici() {
  const ayar = await kodlayiciAyari(d.w, d.h);
  if (!ayar) throw new Error('Bu tarayıcı H.264 video üretemiyor. Sunucu bilgisayarında Chrome veya Edge ile deneyin.');
  return ayar;
}

async function animDosyasi(ad, benim) {
  const ayar = await kodlayici();
  if (benim.iptal) throw new Error('iptal');
  benim.is = animasyonUret({
    sure: d.sure, W: d.w, H: d.h, ayar,
    ciz: (x, t) => tasarimCiz(x, d, { olcek: 1, t, medyaBul }),
    ilerleme: o => { if (kayitta === benim) ilerle(o * 0.98, 'Video hazırlanıyor… ' + Math.round(o * 100) + '%'); }
  });
  const blob = await benim.is.soz;
  return new File([blob], dosyaAdi(ad, 'mp4'), { type: 'video/mp4' });
}

async function videoDosyasi(ad, benim) {
  if (!vEl || vEl.readyState < 2) throw new Error('Video henüz yüklenmedi, birkaç saniye sonra tekrar deneyin.');
  const ayar = await kodlayici();
  if (benim.iptal) throw new Error('iptal');
  const basla = performance.now();
  benim.is = videoUret({
    video: vEl, bas: d.video.bas, son: d.video.son, W: d.w, H: d.h, ayar,
    ciz: (x, t) => tasarimCiz(x, d, { olcek: 1, t, medyaBul, videoKaynak }),
    ilerleme: o => {
      if (kayitta !== benim) return;
      const gecen = (performance.now() - basla) / 1000;
      const kalan = o > 0.05 ? Math.ceil(gecen * (1 - o) / o) : 0;
      ilerle(o * 0.98, 'Dönüştürülüyor… ' + Math.round(o * 100) + '%' + (kalan > 2 ? ' · ' + kalan + ' sn' : ''));
      oynakYaz();
    }
  });
  const blob = await benim.is.soz;
  return new File([blob], dosyaAdi(ad, 'mp4'), { type: 'video/mp4' });
}

async function referanslariTasi(eski, yeni) {
  const db = store.db;
  const isler = [];
  for (const p of db.playlists) {
    let degisti_ = false;
    for (const i of p.items || []) if (i.refId === eski) { i.refId = yeni; degisti_ = true; }
    if (degisti_) isler.push(api.put('/api/playlists/' + p.id, p));
  }
  for (const b of db.boards) {
    let degisti_ = false;
    if (b.mediaId === eski) { b.mediaId = yeni; degisti_ = true; }
    if (b.promo && b.promo.imageId === eski) { b.promo.imageId = yeni; degisti_ = true; }
    if (degisti_) isler.push(api.put('/api/boards/' + b.id, b));
  }
  let katalog = false;
  for (const c of db.catalog.categories) for (const x of c.items) if (x.imageId === eski) { x.imageId = yeni; katalog = true; }
  if (katalog) isler.push(api.put('/api/catalog', db.catalog));
  await Promise.all(isler);
  markOwnWrite();
}
