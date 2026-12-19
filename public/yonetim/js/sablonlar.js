// Tasarım stüdyosunun başlangıç şablonları. Her şablon tuval ölçüsüne göre kendini yerleştirir
// (yatay, dikey, kare) ve işletmenin adını, logosunu, para birimini kullanır.
import { uid } from './ortak.js';
import { metinDuzeni } from './tasarim-ciz.js';

const P = window.Pano;
const palet = id => P.palettes.find(p => p.id === id) || P.palettes[0];

// ---------------------------------------------------------------- Katman kurucuları
export function metinKatmani(o) {
  return Object.assign({
    id: uid(), tur: 'metin', ad: 'Metin', x: 0, y: 0, w: 600, h: 100, don: 0, opak: 1,
    metin: 'Metin', yazi: 'Mont', kalin: 700, boyut: 72, renk: '#ffffff', hiza: 'left', satir: 1.15, aralik: 0,
    buyuk: false, italik: false, kontur: { k: 0, renk: '#000000' },
    golge: { acik: false, renk: 'rgba(0,0,0,0.45)', bulanik: 24, y: 8 },
    zemin: { acik: false, renk: '#000000', pay: 0.35, yaricap: 0.2 },
    giris: { tur: 'yok', gecikme: 0, sure: 0.8 }
  }, o);
}
export function sekilKatmani(o) {
  return Object.assign({
    id: uid(), tur: 'sekil', ad: 'Şekil', bicim: 'dikdortgen', x: 0, y: 0, w: 400, h: 300, don: 0, opak: 1,
    dolgu: { tur: 'renk', renk: '#ffffff', renk2: '#000000', aci: 180 }, kenar: { k: 0, renk: '#000000' }, yaricap: 0,
    golge: { acik: false, renk: 'rgba(0,0,0,0.45)', bulanik: 24, y: 8 },
    giris: { tur: 'yok', gecikme: 0, sure: 0.8 }
  }, o);
}
export function gorselKatmani(o) {
  return Object.assign({
    id: uid(), tur: 'gorsel', ad: 'Görsel', mediaId: null, x: 0, y: 0, w: 800, h: 600, don: 0, opak: 1,
    sigdir: 'kapla', odak: { x: 0.5, y: 0.5 }, yakin: 1, yaricap: 0, kenar: { k: 0, renk: '#ffffff' },
    golge: { acik: false, renk: 'rgba(0,0,0,0.45)', bulanik: 32, y: 12 },
    aynaX: false, aynaY: false, renkAyar: { p: 0, k: 0, d: 0, b: 0 }, kenBurns: false,
    giris: { tur: 'yok', gecikme: 0, sure: 0.8 }
  }, o);
}

const giris = (tur, gecikme, sure = 0.8) => ({ tur, gecikme, sure });

// ---------------------------------------------------------------- Yerleşim yardımcıları
function cerceve(W, H) {
  const u = Math.min(W, H) / 1080;              // 1080 piksellik kısa kenara göre birim
  const yatay = W >= H * 1.2, dikey = H >= W * 1.2;
  const kenar = Math.round((yatay ? 96 : 80) * u);
  return { u, yatay, dikey, kenar, ic: W - kenar * 2 };
}
function fiyat(b, deger) {
  const s = b.settings || {};
  const c = s.currency || '₺';
  return s.currencyAfter === false ? c + deger : deger + ' ' + c;
}
function logoKatmani(b, x, y, boy, ek) {
  if (!b.logo) return [];
  const oran = b.logo.w && b.logo.h ? b.logo.w / b.logo.h : 1;
  const h = boy, w = Math.round(boy * oran);
  return [gorselKatmani(Object.assign({ ad: 'Logo', mediaId: b.logo.id, x, y, w, h, sigdir: 'sigdir', logo: true }, ek || {}))];
}
function adKatmani(b, o) {
  return metinKatmani(Object.assign({ ad: 'İşletme adı', metin: (b.settings && b.settings.businessName) || 'İşletmem', yazi: 'Mont', kalin: 600, boyut: 34, aralik: 160, buyuk: true }, o));
}

// ---------------------------------------------------------------- Şablonlar
export const SABLONLAR = [
  {
    id: 'kampanya', ad: 'Kampanya', not: 'İndirim, ikinci ürün, öğle menüsü',
    yap(W, H, b) {
      const p = palet('narenciye');
      const { u, yatay, dikey, kenar, ic } = cerceve(W, H);
      const kare = !yatay && !dikey;
      const k = [];
      // Kare tuvalde rozet sağ alt köşeye çekilir, yazı sol üstte akar
      const rozetBoy = Math.round((yatay ? 620 : kare ? 400 : 640) * u);
      const rx = yatay ? W - kenar - rozetBoy + 40 * u : kare ? W - kenar - rozetBoy + 20 * u : (W - rozetBoy) / 2;
      const ry = yatay ? (H - rozetBoy) / 2 : kare ? H - kenar - rozetBoy + 20 * u : H - kenar - rozetBoy - 40 * u;
      k.push(sekilKatmani({ ad: 'Rozet', bicim: 'yildiz', x: rx, y: ry, w: rozetBoy, h: rozetBoy, dolgu: { tur: 'renk', renk: p.ac2 }, giris: giris('buyu', 0.1, 0.9) }));
      k.push(metinKatmani({ ad: 'İndirim', metin: '%20', yazi: 'Abril', kalin: 400, boyut: Math.round(rozetBoy * 0.36), renk: p.ac, hiza: 'center', x: rx, y: ry + rozetBoy * 0.24, w: rozetBoy, giris: giris('buyu', 0.35, 0.8) }));
      k.push(metinKatmani({ ad: 'İndirim notu', metin: 'indirim', yazi: 'Mont', kalin: 700, boyut: Math.round(rozetBoy * 0.082), renk: p.ac, hiza: 'center', buyuk: true, aralik: 120, x: rx, y: ry + rozetBoy * 0.62, w: rozetBoy, giris: giris('belir', 0.6) }));
      const sw = yatay ? ic * 0.52 : ic;
      k.push(...logoKatmani(b, kenar, kenar, Math.round(96 * u)));
      if (!b.logo) k.push(adKatmani(b, { x: kenar, y: kenar, w: sw, renk: p.ink }));
      const ty = yatay ? H * 0.3 : kenar + (kare ? 150 : 200) * u;
      // Her yazı bir öncekinin ölçülen yüksekliğine göre dizilir: başlık iki satıra inse de çakışmaz
      const baslik = metinKatmani({ ad: 'Başlık', metin: 'Tüm tatlılarda', yazi: 'Abril', kalin: 400, boyut: Math.round(132 * u), satir: 1.02, renk: p.ink, x: kenar, y: ty, w: sw, giris: giris('yukari', 0.2) });
      k.push(baslik);
      const ay = ty + Math.max(yatay ? 300 * u : 0, metinDuzeni(baslik).h + 40 * u);
      const aciklama = metinKatmani({ ad: 'Açıklama', metin: 'Kahvenizin yanına cheesecake, brownie ya da günün pastası.', yazi: 'Work', kalin: 500, boyut: Math.round(40 * u), satir: 1.35, renk: p.mu, x: kenar, y: ay, w: Math.min(sw, (kare ? 480 : 760) * u), giris: giris('yukari', 0.35) });
      k.push(aciklama);
      const zy = ay + Math.max(yatay ? 170 * u : 0, metinDuzeni(aciklama).h + 50 * u);
      k.push(metinKatmani({ ad: 'Zaman', metin: 'Hafta içi 14:00 – 17:00', yazi: 'Mont', kalin: 700, boyut: Math.round(36 * u), renk: p.ac, x: kenar, y: zy, w: Math.round(500 * u), zemin: { acik: true, renk: p.ink, pay: 0.55, yaricap: 1 }, hiza: 'center', giris: giris('yukari', 0.5) }));
      return { arka: { tur: 'renk', renk: p.bg }, katmanlar: k, paletId: typeof p === 'object' && p ? p.id : null };
    }
  },
  {
    id: 'gunun-menusu', ad: 'Günün menüsü', not: 'Tabldot, öğle menüsü, set menü',
    yap(W, H, b) {
      const p = palet('tahta');
      const { u, yatay, dikey, kenar, ic } = cerceve(W, H);
      const kare = !yatay && !dikey;
      const k = [];
      const genislik = yatay ? Math.min(ic, 1240 * u) : ic;
      const x0 = (W - genislik) / 2;
      let y = yatay || kare ? 110 * u : 200 * u;
      k.push(adKatmani(b, { x: x0, y, w: genislik, renk: p.mu, hiza: 'center', giris: giris('belir', 0) }));
      y += 70 * u;
      const baslik = metinKatmani({ ad: 'Başlık', metin: 'Günün Menüsü', yazi: 'Eczar', kalin: 600, boyut: Math.round((yatay ? 140 : 116) * u), satir: 1.05, renk: p.ink, hiza: 'center', x: x0, y, w: genislik, giris: giris('yukari', 0.1) });
      k.push(baslik);
      // Başlık dar ekranda iki satıra inerse liste aşağı kayar
      y += Math.max(210 * u, metinDuzeni(baslik).h + 60 * u);
      const satirlar = [['Mercimek çorbası', 'Limon ve kıtır ekmekle', '90'], ['Fırında tavuk', 'Bulgur pilavı, mevsim salata', '260'], ['Sütlaç', 'Fırında, tarçınlı', '110']];
      const aralik = yatay ? 150 * u : kare ? 165 * u : 220 * u;
      satirlar.forEach(([ad, not, f], i) => {
        const gy = y + i * aralik;
        const g = giris('yukari', 0.3 + i * 0.12);
        k.push(metinKatmani({ ad: ad, metin: ad, yazi: 'Mont', kalin: 600, boyut: Math.round(54 * u), renk: p.ink, x: x0, y: gy, w: genislik * 0.7, giris: g }));
        k.push(metinKatmani({ ad: ad + ' notu', metin: not, yazi: 'Work', kalin: 400, boyut: Math.round(32 * u), renk: p.mu, x: x0, y: gy + 70 * u, w: genislik * 0.7, giris: g }));
        k.push(metinKatmani({ ad: ad + ' fiyatı', metin: fiyat(b, f), yazi: 'Mont', kalin: 700, boyut: Math.round(58 * u), renk: p.ac, hiza: 'right', x: x0 + genislik * 0.6, y: gy, w: genislik * 0.4, giris: g }));
        if (i < satirlar.length - 1) k.push(sekilKatmani({ ad: 'Ayraç', bicim: 'dikdortgen', x: x0, y: gy + aralik - 26 * u, w: genislik, h: Math.max(2, 2 * u), dolgu: { tur: 'renk', renk: p.sf }, giris: giris('belir', 0.3 + i * 0.12) }));
      });
      const sonY = y + satirlar.length * aralik + 10 * u;
      k.push(metinKatmani({ ad: 'Alt not', metin: 'Menü fiyatına ayran ya da limonata dahildir', yazi: 'Work', kalin: 500, boyut: Math.round(30 * u), renk: p.ac2, hiza: 'center', x: x0, y: Math.min(sonY, H - 110 * u), w: genislik, giris: giris('belir', 0.8) }));
      return { arka: { tur: 'renk', renk: p.bg }, katmanlar: k, paletId: typeof p === 'object' && p ? p.id : null };
    }
  },
  {
    id: 'happy-hour', ad: 'Happy hour', not: 'Bar, kokteyl, saatlik kampanya',
    yap(W, H, b) {
      const p = palet('neon');
      const { u, yatay, kenar } = cerceve(W, H);
      const k = [];
      const cer = 40 * u;
      k.push(sekilKatmani({ ad: 'Çerçeve', bicim: 'dikdortgen', x: cer, y: cer, w: W - cer * 2, h: H - cer * 2, yaricap: 36 * u, dolgu: { tur: 'yok', renk: p.bg }, kenar: { k: Math.max(3, 5 * u), renk: p.ac2 }, golge: { acik: true, renk: p.ac2, bulanik: 40, y: 0 }, giris: giris('belir', 0, 1.2) }));
      const ortaY = H / 2;
      k.push(metinKatmani({ ad: 'Saatler', metin: '17:00 – 20:00', yazi: 'Fis', kalin: 500, boyut: Math.round(56 * u), renk: p.ac2, hiza: 'center', x: kenar, y: ortaY - (yatay ? 300 : 420) * u, w: W - kenar * 2, aralik: 40, giris: giris('belir', 0.2) }));
      k.push(metinKatmani({ ad: 'Başlık', metin: yatay ? 'Happy Hour' : 'Happy\nHour', yazi: 'Oswald', kalin: 600, boyut: Math.round(250 * u), satir: 1, renk: p.ac, hiza: 'center', buyuk: true, x: kenar, y: ortaY - (yatay ? 190 : 300) * u, w: W - kenar * 2, golge: { acik: true, renk: p.ac, bulanik: 60, y: 0 }, giris: giris('buyu', 0.35, 1) }));
      k.push(metinKatmani({ ad: 'Açıklama', metin: 'Tüm kokteyllerde ikincisi yarı fiyatına', yazi: 'Mont', kalin: 500, boyut: Math.round(46 * u), renk: p.ink, hiza: 'center', x: kenar + 60 * u, y: ortaY + (yatay ? 140 : 260) * u, w: W - kenar * 2 - 120 * u, giris: giris('yukari', 0.7) }));
      k.push(...logoKatmani(b, (W - 90 * u) / 2, H - cer - 150 * u, Math.round(90 * u), { giris: giris('belir', 1) }));
      return { arka: { tur: 'gecis', renk: '#151026', renk2: p.bg, aci: 180 }, katmanlar: k, paletId: typeof p === 'object' && p ? p.id : null };
    }
  },
  {
    id: 'yeni-urun', ad: 'Yeni ürün', not: 'Fotoğraf, ürün adı ve fiyat',
    yap(W, H, b) {
      const p = palet('kreta');
      const { u, yatay, kenar } = cerceve(W, H);
      const k = [];
      const gw = yatay ? W * 0.5 : W, gh = yatay ? H : H * 0.52;
      k.push(gorselKatmani({ ad: 'Ürün fotoğrafı', mediaId: b.gorsel ? b.gorsel.id : null, x: yatay ? W - gw : 0, y: 0, w: gw, h: gh, giris: giris('belir', 0, 1) }));
      const tx = kenar, tw = yatay ? W * 0.5 - kenar * 1.6 : W - kenar * 2;
      let y = yatay ? H * 0.24 : gh + 80 * u;
      k.push(metinKatmani({ ad: 'Etiket', metin: 'Yeni', yazi: 'Mont', kalin: 700, boyut: Math.round(34 * u), buyuk: true, aralik: 140, renk: '#ffffff', hiza: 'center', x: tx, y, w: Math.round(190 * u), zemin: { acik: true, renk: p.ac, pay: 0.5, yaricap: 1 }, giris: giris('buyu', 0.2) }));
      y += 110 * u;
      k.push(metinKatmani({ ad: 'Ürün adı', metin: 'Fıstıklı San Sebastian', yazi: 'Abril', kalin: 400, boyut: Math.round(112 * u), satir: 1.02, renk: p.ink, x: tx, y, w: tw, giris: giris('yukari', 0.3) }));
      y += 260 * u;
      k.push(metinKatmani({ ad: 'Açıklama', metin: 'Antep fıstığı kreması, yanık üst. Dilim olarak.', yazi: 'Work', kalin: 400, boyut: Math.round(38 * u), satir: 1.35, renk: p.mu, x: tx, y, w: Math.min(tw, 700 * u), giris: giris('yukari', 0.42) }));
      y += 150 * u;
      k.push(metinKatmani({ ad: 'Fiyat', metin: fiyat(b, '185'), yazi: 'Mont', kalin: 700, boyut: Math.round(96 * u), renk: p.ac, x: tx, y, w: tw, giris: giris('yukari', 0.55) }));
      k.push(...logoKatmani(b, tx, H - kenar - 70 * u, Math.round(70 * u)));
      return { arka: { tur: 'renk', renk: p.bg }, katmanlar: k, paletId: typeof p === 'object' && p ? p.id : null };
    }
  },
  {
    id: 'vitrin', ad: 'Fotoğraflı vitrin', not: 'Tam ekran fotoğraf, üstünde ad ve fiyat',
    yap(W, H, b) {
      const { u, kenar } = cerceve(W, H);
      const k = [];
      k.push(gorselKatmani({ ad: 'Fotoğraf', mediaId: b.gorsel ? b.gorsel.id : null, x: 0, y: 0, w: W, h: H, kenBurns: true }));
      k.push(sekilKatmani({ ad: 'Karartma', bicim: 'dikdortgen', x: 0, y: H * 0.45, w: W, h: H * 0.55, dolgu: { tur: 'gecis', renk: 'rgba(0,0,0,0)', renk2: 'rgba(0,0,0,0.78)', aci: 180 } }));
      k.push(metinKatmani({ ad: 'Ürün adı', metin: 'Ev yapımı limonata', yazi: 'Abril', kalin: 400, boyut: Math.round(120 * u), satir: 1.02, renk: '#ffffff', x: kenar, y: H - kenar - 300 * u, w: W - kenar * 2 - 380 * u, giris: giris('yukari', 0.3) }));
      k.push(metinKatmani({ ad: 'Açıklama', metin: 'Taze sıkım, naneli', yazi: 'Work', kalin: 500, boyut: Math.round(40 * u), renk: 'rgba(255,255,255,0.82)', x: kenar, y: H - kenar - 70 * u, w: W - kenar * 2 - 380 * u, giris: giris('yukari', 0.45) }));
      k.push(metinKatmani({ ad: 'Fiyat', metin: fiyat(b, '95'), yazi: 'Mont', kalin: 700, boyut: Math.round(64 * u), renk: '#191b1a', hiza: 'center', x: W - kenar - 330 * u, y: H - kenar - 130 * u, w: Math.round(330 * u), zemin: { acik: true, renk: '#ffd23f', pay: 0.4, yaricap: 1 }, giris: giris('buyu', 0.6) }));
      k.push(...logoKatmani(b, kenar, kenar, Math.round(80 * u)));
      return { arka: { tur: 'renk', renk: '#111111' }, katmanlar: k, paletId: typeof p === 'object' && p ? p.id : null };
    }
  },
  {
    id: 'duyuru', ad: 'Duyuru', not: 'Canlı müzik, Wi-Fi, çalışma saatleri',
    yap(W, H, b) {
      const p = palet('kagit');
      const { u, kenar } = cerceve(W, H);
      const k = [];
      // Öğeler ölçülen yüksekliklerine göre alt alta dizilir, sonra blok dikeyde ortalanır:
      // başlık dar tuvalde iki satıra inse de açıklamaya binmez
      const acW = Math.min(W - kenar * 2, 1000 * u);
      const ust = metinKatmani({ ad: 'Üst etiket', metin: 'Bu akşam', yazi: 'Mont', kalin: 700, boyut: Math.round(36 * u), buyuk: true, aralik: 260, renk: p.ac, hiza: 'center', x: kenar, y: 0, w: W - kenar * 2, giris: giris('belir', 0) });
      const baslik = metinKatmani({ ad: 'Başlık', metin: 'Canlı müzik', yazi: 'Eczar', kalin: 600, boyut: Math.round(200 * u), satir: 1, renk: p.ink, hiza: 'center', x: kenar, y: 0, w: W - kenar * 2, giris: giris('yukari', 0.15, 1) });
      const ayrac = sekilKatmani({ ad: 'Ayraç', bicim: 'dikdortgen', x: W / 2 - 60 * u, y: 0, w: 120 * u, h: Math.max(3, 6 * u), dolgu: { tur: 'renk', renk: p.ac }, giris: giris('buyu', 0.4) });
      const aciklama = metinKatmani({ ad: 'Açıklama', metin: '21:00’den itibaren akustik set. Rezervasyon için kasaya sorun.', yazi: 'Merri', kalin: 300, boyut: Math.round(42 * u), satir: 1.45, renk: p.mu, hiza: 'center', x: (W - acW) / 2, y: 0, w: acW, giris: giris('yukari', 0.5) });
      const dizi = [[ust, 44 * u], [baslik, 70 * u], [ayrac, 64 * u], [aciklama, 0]];
      const boyu = x => x.tur === 'metin' ? metinDuzeni(x).h : x.h;
      const toplam = dizi.reduce((t, [x, ara]) => t + boyu(x) + ara, 0);
      let y = Math.max(kenar, (H - toplam) / 2 - 40 * u);
      for (const [x, ara] of dizi) { x.y = y; y += boyu(x) + ara; k.push(x); }
      k.push(...logoKatmani(b, (W - 80 * u) / 2, H - kenar - 80 * u, Math.round(80 * u)));
      return { arka: { tur: 'renk', renk: p.bg }, katmanlar: k, paletId: typeof p === 'object' && p ? p.id : null };
    }
  }
];

export const OLCULER = [
  { id: 'yatay', ad: 'Yatay TV', w: 1920, h: 1080 },
  { id: 'dikey', ad: 'Dikey TV', w: 1080, h: 1920 },
  { id: 'kare', ad: 'Kare', w: 1080, h: 1080 }
];

// Boş ya da şablonlu yeni bir tasarım
export function yeniTasarim(W, H, sablonId, b) {
  const s = SABLONLAR.find(x => x.id === sablonId);
  const icerik = s ? s.yap(W, H, b) : { arka: { tur: 'renk', renk: '#191b1a' }, katmanlar: [] };
  return { id: null, ad: s ? s.ad : 'Yeni tasarım', w: W, h: H, sure: 10, video: null, mediaId: null, ...icerik };
}
