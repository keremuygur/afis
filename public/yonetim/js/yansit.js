// Ekran yansıtma: bu bilgisayarın ekranını seçilen TV'lere yerel ağda aktarır.
// Görüntü WebRTC ile doğrudan TV'ye gider; sunucu yalnızca iki tarafı tanıştırır. Dışarıdaki
// hiçbir sunucu (STUN/TURN) kullanılmaz. WebRTC kurulamazsa kareler sunucu üzerinden JPEG olarak gider.
//
// Sıra: davet (ekrana) → hazir (o ekranı gösteren her TV'den) → teklif → cevap → gorundu
import { api, store, bildir, uid } from './ortak.js';

const KURULMA = 8000;      // ms; bu sürede bağlanmazsa kare aktarımına geçilir
const KARE_ARASI = 66;     // ms; en çok ~15 kare/sn
const KARE_EN = 1280;

let akim = null;
let oturum = '';
const ekranlar = new Map(); // screenId -> 'bekliyor' | 'bagli' | 'yok'
const tvler = new Map();    // cihaz -> { screenId, pc, kare, bagliydi, deneme, t }
export const dinleyen = new Set();

export const destekli = () => !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
export const acik = () => !!akim;
export const durumu = id => ekranlar.get(id) || null;
export const secilenler = () => [...ekranlar.keys()];

function haber() { for (const f of dinleyen) f(); }
const yolla = m => api.post('/api/yansit', { oturum, ...m });

function durumYaz(id) {
  if (!ekranlar.has(id)) return;
  const bagli = [...tvler.values()].some(t => t.screenId === id && t.bagli);
  ekranlar.set(id, bagli ? 'bagli' : ekranlar.get(id) === 'yok' ? 'yok' : 'bekliyor');
  haber();
}

export async function baslat(ids) {
  if (!ids.length) return;
  if (!akim) {
    let yeni;
    try {
      yeni = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 30 }, width: { max: 1920 }, height: { max: 1080 } },
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        systemAudio: 'include', surfaceSwitching: 'include'
      });
    } catch (e) {
      // Seçim penceresini kapatmak hata değildir; işletim sistemi engellediyse söylenir
      if (e.name !== 'NotAllowedError') bildir('Ekran görüntüsü alınamadı', true);
      else if (/system/i.test(e.message)) bildir('Bilgisayarın ayarlarından tarayıcıya ekran kaydı izni verin', true);
      return;
    }
    akim = yeni;
    oturum = uid() + uid();
    const v = akim.getVideoTracks()[0];
    v.contentHint = 'motion';
    v.onended = () => { if (akim === yeni) durdur(); };
  }
  for (const id of ids) if (!ekranlar.has(id)) davet(id);
  haber();
}

async function davet(id) {
  ekranlar.set(id, 'bekliyor');
  try {
    const r = await yolla({ tip: 'davet', ekran: id });
    if (!r.delivered && ekranlar.has(id)) ekranlar.set(id, 'yok');
  } catch (e) { ekranlar.delete(id); bildir(e.message, true); if (!ekranlar.size) durdur(); }
  haber();
}

function tvBirak(cihaz) {
  const t = tvler.get(cihaz);
  if (!t) return;
  clearTimeout(t.t);
  if (t.pc) { t.pc.oniceconnectionstatechange = null; t.pc.close(); }
  tvler.delete(cihaz);
}

export function durdur(id) {
  const ids = id ? [id] : secilenler();
  for (const s of ids) {
    if (!ekranlar.delete(s)) continue;
    yolla({ tip: 'dur', ekran: s }).catch(() => {});
    for (const [c, t] of tvler) if (t.screenId === s) tvBirak(c);
  }
  if (!ekranlar.size && akim) {
    const eski = akim;
    akim = null;
    eski.getTracks().forEach(t => t.stop());
  }
  kareDongusu();
  haber();
}

// TV'den gelen iletiler (yönetimin canlı bağlantısından)
export function ileti(m) {
  if (!akim || !ekranlar.has(m.screenId)) return;
  const t = tvler.get(m.cihaz);
  if (m.tip === 'hazir') {
    if (ekranlar.get(m.screenId) === 'yok') ekranlar.set(m.screenId, 'bekliyor');
    if (!m.rtc || (t && t.kare)) kareyeGec(m.cihaz, m.screenId); else teklif(m.cihaz, m.screenId, 0);
    return;
  }
  if (m.oturum !== oturum || !t) return;
  if (m.tip === 'cevap' && t.pc && t.no === m.no && t.pc.signalingState === 'have-local-offer') {
    t.pc.setRemoteDescription({ type: 'answer', sdp: hizliBasla(m.sdp) }).catch(() => kareyeGec(m.cihaz, t.screenId));
  } else if (m.tip === 'gorundu' && t.no === m.no) {
    // Bağlantı kuruldu demek yetmez: TV ilk kareyi çizdiğini kendisi bildirir
    clearTimeout(t.t);
    t.bagli = true; t.deneme = 0;
    durumYaz(t.screenId);
  } else if (m.tip === 'olmadi' && t.no === m.no) {
    kareyeGec(m.cihaz, t.screenId);
  } else if (m.tip === 'bitti') {
    // TV'den kapatıldı ya da başka bir bilgisayar devraldı
    tvBirak(m.cihaz);
    if (![...tvler.values()].some(x => x.screenId === m.screenId)) {
      ekranlar.delete(m.screenId);
      const s = store.screen(m.screenId);
      bildir((s ? s.name : 'TV') + ': yansıtma TV\'den kapatıldı');
      if (!ekranlar.size) durdur();
    }
    haber();
  }
}

// Tarayıcı 300 kbit ile başlayıp yavaşça artırır; yerel ağda baştan 6 Mbit istenir, görüntü hemen netleşir
function hizliBasla(sdp) {
  return sdp.replace(/^(a=fmtp:\d+ (?!apt=)[^\r\n]*(?:level-asymmetry|profile-id|packetization)[^\r\n]*)/gm, '$1;x-google-start-bitrate=6000')
    .replace(/^(a=rtpmap:(\d+) VP8\/90000)\r?$/gm, '$1\r\na=fmtp:$2 x-google-start-bitrate=6000\r');
}

function adaylariBekle(pc) {
  return new Promise(tamam => {
    if (pc.iceGatheringState === 'complete') return tamam();
    const t = setTimeout(tamam, 1500);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); tamam(); } });
  });
}

async function teklif(cihaz, screenId, deneme) {
  tvBirak(cihaz);
  const pc = new RTCPeerConnection({ iceServers: [] });
  const t = { screenId, pc, no: uid(), deneme, bagli: false, kare: false, t: 0 };
  tvler.set(cihaz, t);
  t.t = setTimeout(() => kareyeGec(cihaz, screenId), KURULMA);
  pc.oniceconnectionstatechange = () => {
    const d = pc.iceConnectionState;
    if (d === 'failed') {
      // Hiç bağlanmadıysa bu ağda WebRTC geçmiyor; bağlıyken koptuysa bir kez daha denenir
      if (t.bagli && t.deneme < 1) teklif(cihaz, screenId, t.deneme + 1); else kareyeGec(cihaz, screenId);
      durumYaz(screenId);
    }
  };
  try {
    for (const iz of akim.getTracks()) {
      const g = pc.addTrack(iz, akim);
      if (iz.kind !== 'video') continue;
      const p = g.getParameters();
      // Menü ve yazı okunaklı kalsın: hat ya da işlemci yetmezse çözünürlük değil kare hızı düşer
      p.degradationPreference = 'maintain-resolution';
      if (p.encodings && p.encodings[0]) p.encodings[0].maxBitrate = 10e6;
      g.setParameters(p).catch(() => {});
    }
    await pc.setLocalDescription(await pc.createOffer());
    await adaylariBekle(pc);
    if (tvler.get(cihaz) !== t) return;
    const r = await yolla({ tip: 'teklif', cihaz, no: t.no, sdp: pc.localDescription.sdp });
    if (!r.delivered && tvler.get(cihaz) === t) tvGitti(cihaz, screenId);
  } catch { if (tvler.get(cihaz) === t) kareyeGec(cihaz, screenId); }
}

// TV kapandı ya da ağdan düştü: geri gelince kendisi "hazir" der ve yansıtma sürer
function tvGitti(cihaz, screenId) {
  tvBirak(cihaz);
  if (ekranlar.has(screenId)) ekranlar.set(screenId, 'yok');
  durumYaz(screenId);
}

// ---------------------------------------------------------------- Yedek yol: JPEG kareler
async function kareyeGec(cihaz, screenId) {
  tvBirak(cihaz);
  if (!akim || !ekranlar.has(screenId)) return;
  const t = { screenId, pc: null, kare: true, bagli: false };
  tvler.set(cihaz, t);
  try {
    const r = await yolla({ tip: 'kare', cihaz });
    if (tvler.get(cihaz) !== t) return;
    if (!r.delivered) return tvGitti(cihaz, screenId);
  } catch { return tvGitti(cihaz, screenId); }
  t.bagli = true;
  durumYaz(screenId);
  kareDongusu();
}

let saat = null, video = null, tuval = null, mesgul = false;
function kareDongusu() {
  const gerek = !!akim && [...tvler.values()].some(t => t.kare);
  if (gerek === !!saat) return;
  if (!gerek) { saat.terminate(); saat = null; video.srcObject = null; video = null; return; }
  video = document.createElement('video');
  video.muted = true;
  video.srcObject = akim;
  video.play().catch(() => {});
  tuval = document.createElement('canvas');
  // Arka plandaki sekmede zamanlayıcılar saniyede bire düşer; işçininkiler düşmez
  const adres = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${KARE_ARASI})`], { type: 'text/javascript' }));
  saat = new Worker(adres);
  URL.revokeObjectURL(adres);
  saat.onmessage = kareGonder;
}

async function kareGonder() {
  if (mesgul || !video || !video.videoWidth) return;
  const alan = [...tvler].filter(([, t]) => t.kare).map(([c]) => c);
  if (!alan.length) return;
  mesgul = true;
  try {
    const k = Math.min(1, KARE_EN / Math.max(video.videoWidth, video.videoHeight));
    tuval.width = Math.round(video.videoWidth * k);
    tuval.height = Math.round(video.videoHeight * k);
    tuval.getContext('2d').drawImage(video, 0, 0, tuval.width, tuval.height);
    const b = await new Promise(r => tuval.toBlob(r, 'image/jpeg', 0.72));
    if (b) {
      const y = await fetch('/api/yansit/kare?cihazlar=' + encodeURIComponent(alan.join(',')), { method: 'POST', body: b, headers: { 'Content-Type': 'image/jpeg' } });
      if (!y.ok) throw new Error();
    }
  } catch { await new Promise(r => setTimeout(r, 500)); }
  mesgul = false;
}

// Sekme kapanırken TV'ler beklemeden akışa dönsün
addEventListener('pagehide', () => {
  for (const s of ekranlar.keys()) navigator.sendBeacon('/api/yansit', JSON.stringify({ tip: 'dur', oturum, ekran: s }));
});
