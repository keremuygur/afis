// Videoyu kadraj ve renk ayarıyla yeniden kodlar; tarayıcının kendi H.264 kodlayıcısını (WebCodecs) kullanır.
// Kareler, sahnedeki <video> öğesi oynatılırken requestVideoFrameCallback ile tek tek alınır;
// böylece hiçbir dosya biçimini çözmemize gerek kalmaz, tarayıcının oynatabildiği her video dönüştürülebilir.
// Dönüştürme gerçek zamanlıdır: 20 saniyelik bir bölüm yaklaşık 20 saniye sürer (60 kare/sn kaynakta
// ya da bilgisayar yetişemeyince yavaşlatıldığı için daha uzun).
import { mp4Yaz } from './mp4.js';

const KARE_HIZI = 30;   // çıkış en fazla 30 kare/sn; 60 kare/sn kaynaklar yarıya iner
const ANAHTAR_ARALIK = 2;  // saniyede bir değil, her 2 saniyede bir anahtar kare

export function videoDestegi() {
  return window.isSecureContext && 'VideoEncoder' in window && 'VideoFrame' in window &&
    'requestVideoFrameCallback' in HTMLVideoElement.prototype;
}

// TV'lerin en yaygın desteklediği profilden başlayarak uygun H.264 ayarını bulur
export async function kodlayiciAyari(W, H) {
  const bit = Math.round(Math.min(12e6, Math.max(2.5e6, W * H * KARE_HIZI * 0.12)));
  // High 4.0, Main 4.0, Baseline 4.0: 1080p 30 kare/sn için yeterli
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const ayar = { codec, width: W, height: H, bitrate: bit, framerate: KARE_HIZI, avc: { format: 'avc' }, latencyMode: 'quality' };
    try {
      const r = await VideoEncoder.isConfigSupported(ayar);
      if (r.supported) return r.config;
    } catch { /* sıradakini dene */ }
  }
  return null;
}

function ara(video, t) {
  return new Promise((coz, red) => {
    const zaman = setTimeout(() => red(new Error('Video bu noktaya sarılamadı')), 8000);
    video.addEventListener('seeked', () => { clearTimeout(zaman); coz(); }, { once: true });
    video.currentTime = t;
  });
}

// Başlangıç noktasına sarar ve o karenin bilgisini (sıra numarası, zamanı) döndürür.
// Tarayıcı bu bilgiyi vermezse yalnızca zamanı döner.
function ilkKareyeSar(video, t) {
  return new Promise((coz, red) => {
    let bitti = false;
    const sonuc = x => { if (!bitti) { bitti = true; clearTimeout(zaman); coz(x); } };
    const zaman = setTimeout(() => { bitti = true; red(new Error('Video bu noktaya sarılamadı')); }, 8000);
    const cb = video.requestVideoFrameCallback((_, md) => sonuc({ t: md.mediaTime, sira: md.presentedFrames }));
    video.addEventListener('seeked', () => {
      setTimeout(() => { video.cancelVideoFrameCallback(cb); sonuc({ t: video.currentTime, sira: null }); }, 400);
    }, { once: true });
    video.currentTime = t;
  });
}

/**
 * @param {object} o
 * @param {HTMLVideoElement} o.video  kaynak (sessiz)
 * @param {number} o.bas  başlangıç (sn)
 * @param {number} o.son  bitiş (sn)
 * @param {number} o.W
 * @param {number} o.H
 * @param {VideoEncoderConfig} o.ayar
 * @param {(ctx: CanvasRenderingContext2D, t: number) => void} o.ciz  o anki kareyi çizer; t çıktının başından beri geçen saniye
 * @param {(oran: number) => void} o.ilerleme
 * @returns {{ soz: Promise<Blob>, durdur: () => void }}
 */
export function videoUret(o) {
  const k = { iptal: false, bitir: null };
  k.soz = calistir(o, k);
  k.durdur = () => { k.iptal = true; if (k.bitir) k.bitir(); };
  return k;
}

async function calistir({ video, bas, son, W, H, ayar, ciz, ilerleme }, k) {
  const tuval = document.createElement('canvas');
  tuval.width = W; tuval.height = H;
  const ctx = tuval.getContext('2d', { alpha: false });
  ctx.imageSmoothingQuality = 'high';

  const ornekler = [];
  let avcC = null;
  let hata = null;
  const kodlayici = new VideoEncoder({
    output(parca, meta) {
      const d = meta && meta.decoderConfig && meta.decoderConfig.description;
      if (d && !avcC) avcC = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
      const veri = new Uint8Array(parca.byteLength);
      parca.copyTo(veri);
      ornekler.push({ veri, zaman: parca.timestamp, anahtar: parca.type === 'key' });
    },
    error(e) { hata = e; if (k.bitir) k.bitir(); }
  });
  kodlayici.configure(ayar);

  const ARALIK = 1 / KARE_HIZI;
  let ilk = null, sonDilim = -1, sonAnahtar = -Infinity;
  // Zaman 1/30 sn'lik dilimlere bölünür ve her dilimden ilk kare alınır. Dilim sınırları
  // çeyrek dilim kaydırılmıştır: 60 kare/sn kaynağın tam ortadaki kareleri titreşse de
  // hep aynı tarafa düşer, 30 kare/sn kaynağın hiçbir karesi atlanmaz.
  const dilim = t => Math.floor((t - ilk) / ARALIK + 0.25);
  const alinsinMi = t => ilk == null || dilim(t) > sonDilim;
  const kodla = t => {
    if (ilk == null) ilk = t;
    sonDilim = dilim(t);
    ciz(ctx, t - ilk);
    const kare = new VideoFrame(tuval, { timestamp: Math.round((t - ilk) * 1e6) });
    const anahtar = t - sonAnahtar >= ANAHTAR_ARALIK - 1e-3;
    if (anahtar) sonAnahtar = t;
    kodlayici.encode(kare, { keyFrame: anahtar });
    kare.close();
    ilerleme(Math.min(1, (t - bas) / Math.max(0.001, son - bas)));
  };

  const eskiDongu = video.loop;
  video.loop = false;
  video.pause();
  try {
    const ilkKare = await ilkKareyeSar(video, bas);
    if (k.iptal) throw new Error('iptal');
    // Sarıldıktan sonra ekrandaki kare ilk karedir; oynatma bir sonrakinden başlar
    kodla(ilkKare.t);
    let sonAlinan = ilkKare.t;

    await new Promise((coz, red) => {
      let cb = 0;
      let bitti = false;
      let bekliyor = false;   // kodlayıcı yetişemediği için durakladık
      let sariliyor = false;  // kaçan kare için geri sarıyoruz
      let sonSunulan = ilkKare.sira;  // tarayıcının o ana kadar gösterdiği kare sayısı
      let oncekiT = ilkKare.t;
      let hiz = 1, geriSarma = 0;
      let hizliKaynak = false;  // 30 kare/sn'den hızlı kaynak (ör. 60 kare/sn)
      const devam = () => { if (!bitti && !bekliyor && !sariliyor && !document.hidden) video.play().catch(red); };
      const bitir = () => {
        if (bitti) return;
        bitti = true;
        video.cancelVideoFrameCallback(cb);
        video.removeEventListener('ended', bitir);
        document.removeEventListener('visibilitychange', gorunurluk);
        kodlayici.removeEventListener('dequeue', bosaldi);
        video.pause();
        coz();
      };
      k.bitir = bitir;
      // Sekme arka plana geçince tarayıcı kare bildirmeyi keser: o sırada videoyu da duraklat
      const gorunurluk = () => { if (document.hidden) video.pause(); else devam(); };
      const bosaldi = () => { if (bekliyor && kodlayici.encodeQueueSize <= 2) { bekliyor = false; devam(); } };
      const kare = (_, md) => {
        if (bitti || sariliyor) return;
        const t = md.mediaTime;
        if (t >= son - 1e-3) { bitir(); return; }
        const atlanan = sonSunulan != null ? md.presentedFrames - sonSunulan - 1 : 0;
        // Kaynağın kare aralığını ilk iki kareden ölç. 60 kare/sn bir videoyu tarayıcı ekran
        // yenilemesine yetişemeyip seyreltebilir; hızlı kaynaklar yarı hızda okunur.
        if (!hizliKaynak && sonSunulan != null && atlanan >= 0 && t > oncekiT) {
          const aralik = (t - oncekiT) / (atlanan + 1);
          if (aralik < ARALIK * 0.75) { hizliKaynak = true; if (hiz > 0.5) { hiz = 0.5; video.playbackRate = hiz; } }
        }
        // Bilgisayar yoğunken tarayıcı kare atlayabilir. Gerekli bir kare kaçtıysa son alınan
        // kareye geri sar ve daha yavaş oynat: çıktıda boşluk ya da takılma kalmaz, yalnızca süre uzar.
        const u = (t - ilk) / ARALIK;
        const izgaraDisi = hizliKaynak && Math.abs(u - Math.round(u)) > 0.25;
        const kacti = atlanan > 0 && (dilim(t) > sonDilim + 1 || (izgaraDisi && alinsinMi(t)));
        sonSunulan = md.presentedFrames;
        oncekiT = t;
        if (kacti && hiz > 0.25 && geriSarma < 20) {
          sariliyor = true; geriSarma++;
          hiz = Math.max(0.25, hiz * 0.6);
          video.pause();
          ara(video, sonAlinan).then(() => {
            sariliyor = false; sonSunulan = null; oncekiT = sonAlinan;
            if (bitti) return;
            video.playbackRate = hiz;
            cb = video.requestVideoFrameCallback(kare);
            devam();
          }, e => { bitir(); red(e); });
          return;
        }
        if (alinsinMi(t)) { kodla(t); sonAlinan = t; }
        if (kodlayici.encodeQueueSize > 6) { bekliyor = true; video.pause(); }
        cb = video.requestVideoFrameCallback(kare);
      };
      cb = video.requestVideoFrameCallback(kare);
      video.addEventListener('ended', bitir);
      document.addEventListener('visibilitychange', gorunurluk);
      kodlayici.addEventListener('dequeue', bosaldi);
      devam();
    });

    if (k.iptal) throw new Error('iptal');
    if (hata) throw hata;
    await kodlayici.flush();
    if (hata) throw hata;
    if (!avcC || !ornekler.length) throw new Error('Video oluşturulamadı');
    ilerleme(1);
    return mp4Yaz({ width: W, height: H, avcC, ornekler, sonSure: Math.round(ARALIK * 1e6) });
  } finally {
    if (kodlayici.state !== 'closed') kodlayici.close();
    video.loop = eskiDongu;
    video.playbackRate = 1;
  }
}

/**
 * Videosu olmayan hareketli bir tasarımı kare kare üretir. Kaynak oynatılmadığı için gerçek
 * zamanı beklemez: kodlayıcı ne kadar hızlıysa o kadar çabuk biter.
 * @param {object} o
 * @param {number} o.sure  saniye
 * @param {number} o.W
 * @param {number} o.H
 * @param {VideoEncoderConfig} o.ayar
 * @param {(ctx: CanvasRenderingContext2D, t: number) => void} o.ciz
 * @param {(oran: number) => void} o.ilerleme
 * @returns {{ soz: Promise<Blob>, durdur: () => void }}
 */
export function animasyonUret(o) {
  const k = { iptal: false };
  k.soz = animasyonCalistir(o, k);
  k.durdur = () => { k.iptal = true; };
  return k;
}

async function animasyonCalistir({ sure, W, H, ayar, ciz, ilerleme }, k) {
  const tuval = document.createElement('canvas');
  tuval.width = W; tuval.height = H;
  const ctx = tuval.getContext('2d', { alpha: false });
  ctx.imageSmoothingQuality = 'high';
  const ornekler = [];
  let avcC = null, hata = null;
  const kodlayici = new VideoEncoder({
    output(parca, meta) {
      const d = meta && meta.decoderConfig && meta.decoderConfig.description;
      if (d && !avcC) avcC = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
      const veri = new Uint8Array(parca.byteLength);
      parca.copyTo(veri);
      ornekler.push({ veri, zaman: parca.timestamp, anahtar: parca.type === 'key' });
    },
    error(e) { hata = e; }
  });
  kodlayici.configure(ayar);
  const N = Math.max(1, Math.round(sure * KARE_HIZI));
  const bosalmayiBekle = () => new Promise(coz => {
    const f = () => { if (kodlayici.encodeQueueSize <= 2 || hata) { kodlayici.removeEventListener('dequeue', f); coz(); } };
    kodlayici.addEventListener('dequeue', f);
    f();
  });
  try {
    for (let i = 0; i < N; i++) {
      if (k.iptal) throw new Error('iptal');
      if (hata) throw hata;
      const t = i / KARE_HIZI;
      ciz(ctx, t);
      const kare = new VideoFrame(tuval, { timestamp: Math.round(t * 1e6) });
      kodlayici.encode(kare, { keyFrame: i % (ANAHTAR_ARALIK * KARE_HIZI) === 0 });
      kare.close();
      if (kodlayici.encodeQueueSize > 6) await bosalmayiBekle();
      // Arayüz donmasın: arada bir tarayıcıya nefes aldır
      if (i % 10 === 9) { ilerleme(i / N); await new Promise(r => setTimeout(r, 0)); }
    }
    await kodlayici.flush();
    if (hata) throw hata;
    if (k.iptal) throw new Error('iptal');
    if (!avcC || !ornekler.length) throw new Error('Video oluşturulamadı');
    ilerleme(1);
    return mp4Yaz({ width: W, height: H, avcC, ornekler, sonSure: Math.round(1e6 / KARE_HIZI) });
  } finally {
    if (kodlayici.state !== 'closed') kodlayici.close();
  }
}
