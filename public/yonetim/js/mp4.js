// Küçük MP4 yazıcı: tek H.264 görüntü izi, ses yok.
// "moov" kutusu dosyanın başına yazılır (faststart); TV'ler dosyayı indirmeden oynatmaya başlar.
// Kutu yapısı ISO/IEC 14496-12 (ISO temel medya dosya biçimi) ve 14496-15'e (AVC) göredir.

const yazi = new TextEncoder();

function kutu(tur, ...parcalar) {
  let boy = 8;
  for (const p of parcalar) boy += p.length;
  const b = new Uint8Array(boy);
  new DataView(b.buffer).setUint32(0, boy);
  b.set(yazi.encode(tur), 4);
  let o = 8;
  for (const p of parcalar) { b.set(p, o); o += p.length; }
  return b;
}

// "Tam kutu": sürüm (1 bayt) ve bayraklar (3 bayt) ile başlar
const tamKutu = (tur, surum, bayrak, ...parcalar) =>
  kutu(tur, new Uint8Array([surum, (bayrak >> 16) & 255, (bayrak >> 8) & 255, bayrak & 255]), ...parcalar);

function u32(...v) {
  const b = new Uint8Array(v.length * 4);
  const d = new DataView(b.buffer);
  v.forEach((x, i) => d.setUint32(i * 4, x >>> 0));
  return b;
}
function u16(...v) {
  const b = new Uint8Array(v.length * 2);
  const d = new DataView(b.buffer);
  v.forEach((x, i) => d.setUint16(i * 2, x & 0xffff));
  return b;
}
const bos = n => new Uint8Array(n);

// Birim matris (16.16 ve 2.30 sabit noktalı)
const MATRIS = u32(0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000);
const IZ_OLCEGI = 90000;   // iz zaman ölçeği (saniyede 90000 tık)
const FILM_OLCEGI = 1000;  // film zaman ölçeği (milisaniye)

/**
 * @param {object} o
 * @param {number} o.width
 * @param {number} o.height
 * @param {Uint8Array} o.avcC  kodlayıcının verdiği AVCDecoderConfigurationRecord
 * @param {{veri: Uint8Array, zaman: number, anahtar: boolean}[]} o.ornekler  kodlama sırasında, zaman mikrosaniye
 * @param {number} o.sonSure  son karenin süresi (mikrosaniye)
 * @returns {Blob}
 */
export function mp4Yaz({ width, height, avcC, ornekler, sonSure }) {
  const n = ornekler.length;
  if (!n) throw new Error('Video karesi yok');
  const t0 = ornekler[0].zaman;
  const tik = ornekler.map(o => Math.round((o.zaman - t0) * IZ_OLCEGI / 1e6));
  for (let i = 1; i < n; i++) {
    // B-kare üretmeyen kodlayıcı bekliyoruz: zamanlar artan sırada olmalı
    if (tik[i] <= tik[i - 1]) throw new Error('Kodlayıcı kareleri sırasız verdi');
  }
  const sonTik = Math.max(1, Math.round(sonSure * IZ_OLCEGI / 1e6));
  const farklar = tik.map((t, i) => (i < n - 1 ? tik[i + 1] - t : sonTik));
  const izSuresi = tik[n - 1] + sonTik;
  const filmSuresi = Math.round(izSuresi * FILM_OLCEGI / IZ_OLCEGI);

  // stts: aynı süreli ardışık kareler tek satırda
  const stts = [];
  for (const f of farklar) {
    const son = stts[stts.length - 1];
    if (son && son[1] === f) son[0]++; else stts.push([1, f]);
  }
  const anahtarlar = [];
  ornekler.forEach((o, i) => { if (o.anahtar) anahtarlar.push(i + 1); });
  const veriBoyu = ornekler.reduce((s, o) => s + o.veri.length, 0);
  if (veriBoyu + 8 > 0xffffffff) throw new Error('Video 4 GB sınırını aşıyor');

  const moovYap = mdatOfset => {
    const avc1 = kutu('avc1',
      bos(6), u16(1),                       // ayrılmış, data_reference_index
      bos(16),                              // pre_defined + ayrılmış
      u16(width, height),
      u32(0x00480000, 0x00480000),          // 72 dpi
      bos(4), u16(1),                       // ayrılmış, frame_count
      bos(32),                              // compressorname
      u16(0x0018, 0xffff),                  // derinlik, pre_defined = -1
      kutu('avcC', avcC),
      kutu('pasp', u32(1, 1)));
    const stbl = kutu('stbl',
      tamKutu('stsd', 0, 0, u32(1), avc1),
      tamKutu('stts', 0, 0, u32(stts.length, ...stts.flat())),
      // Tüm kareler anahtar kareyse stss yazılmaz (hepsi rastgele erişim noktasıdır)
      ...(anahtarlar.length < n ? [tamKutu('stss', 0, 0, u32(anahtarlar.length, ...anahtarlar))] : []),
      tamKutu('stsc', 0, 0, u32(1, 1, n, 1)),          // tek parça, içinde bütün kareler
      tamKutu('stsz', 0, 0, u32(0, n, ...ornekler.map(o => o.veri.length))),
      tamKutu('stco', 0, 0, u32(1, mdatOfset)));
    const minf = kutu('minf',
      tamKutu('vmhd', 0, 1, u16(0, 0, 0, 0)),
      kutu('dinf', tamKutu('dref', 0, 0, u32(1), tamKutu('url ', 0, 1))),
      stbl);
    const mdia = kutu('mdia',
      tamKutu('mdhd', 0, 0, u32(0, 0, IZ_OLCEGI, izSuresi), u16(0x55c4, 0)),   // dil: "und"
      tamKutu('hdlr', 0, 0, u32(0), yazi.encode('vide'), bos(12), yazi.encode('Menu Ekran\0')),
      minf);
    const trak = kutu('trak',
      tamKutu('tkhd', 0, 3, u32(0, 0, 1, 0, filmSuresi), bos(8), u16(0, 0, 0, 0), MATRIS, u32(width << 16, height << 16)),
      mdia);
    return kutu('moov',
      tamKutu('mvhd', 0, 0, u32(0, 0, FILM_OLCEGI, filmSuresi, 0x00010000), u16(0x0100, 0), bos(8), MATRIS, bos(24), u32(2)),
      trak);
  };

  const ftyp = kutu('ftyp', yazi.encode('isom'), u32(0x200), yazi.encode('isomiso2avc1mp41'));
  // moov'un boyu ofsetin değerine bağlı değil: önce ölç, sonra gerçek ofsetle yaz
  const boy = moovYap(0).length;
  const moov = moovYap(ftyp.length + boy + 8);
  const mdatBas = new Uint8Array(8);
  new DataView(mdatBas.buffer).setUint32(0, veriBoyu + 8);
  mdatBas.set(yazi.encode('mdat'), 4);
  return new Blob([ftyp, moov, mdatBas, ...ornekler.map(o => o.veri)], { type: 'video/mp4' });
}
