// Yönetim paneli: giriş, gezinme, canlı güncellemeler.
import { $, api, store, ikon, esc, bildir, recentOwnWrite, bekleyenKayitlar, hemenKaydet, soruAcik } from './ortak.js';
import * as ekranlar from './ekranlar.js';
import * as yayin from './yayin.js';
import * as panolar from './panolar.js';
import * as menu from './menu.js';
import * as medya from './medya.js';
import * as tasarim from './tasarim.js';
import * as marka from './marka.js';
import * as ayarlar from './ayarlar.js';
import * as yansit from './yansit.js';

// Telefonda ilk dördü alttaki çubukta, kalanlar "Diğer"de
const BOLUMLER = [
  { id: 'ekranlar', ad: 'Ekranlar', ikon: 'ekran', mod: ekranlar },
  { id: 'yayin', ad: 'Akışlar', ikon: 'akis', mod: yayin },
  { id: 'panolar', ad: 'Panolar', ikon: 'pano', mod: panolar },
  { id: 'menu', ad: 'Menü', ikon: 'menu', mod: menu },
  { id: 'medya', ad: 'Medya', ikon: 'medya', mod: medya },
  { id: 'tasarim', ad: 'Stüdyo', ikon: 'kalem', mod: tasarim },
  { id: 'marka', ad: 'Marka', ikon: 'marka', mod: marka },
  { id: 'ayarlar', ad: 'Kurulum', ikon: 'ayar', mod: ayarlar }
];

const main = $('#icerik');
const OLAYLAR = ['onclick', 'oninput', 'onchange', 'onkeydown', 'onsubmit'];
let aktif = null;     // { bolum, args }
let bekleyenYenileme = false;

function rota() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'ekranlar').split('/').map(decodeURIComponent);
  const bolum = BOLUMLER.find(b => b.id === parts[0]) || BOLUMLER[0];
  return { bolum, args: parts.slice(1) };
}

function navCiz() {
  const r = rota(), sira = BOLUMLER.indexOf(r.bolum);
  const oge = b => `<a href="#/${b.id}" ${b === r.bolum ? 'aria-current="page"' : ''}>${ikon(b.ikon)}<span>${esc(b.ad)}</span></a>`;
  $('#yan-liste').innerHTML = BOLUMLER.map((b, i) => `<li ${i > 3 ? 'class="genis-ekran"' : ''}>${oge(b)}</li>`).join('') +
    `<li class="dar-ekran"><button type="button" id="diger-ac" aria-haspopup="dialog" ${sira > 3 ? 'aria-current="page"' : ''}>${ikon('diger')}<span>Diğer</span></button></li>`;
  $('#diger').innerHTML = BOLUMLER.slice(4).map(oge).join('');
}
$('#yan-liste').addEventListener('click', e => { if (e.target.closest('#diger-ac')) $('#diger').showModal(); });
$('#diger').addEventListener('click', () => $('#diger').close()); // bölüm bağlantısı ya da perde

async function goster() {
  if (bekleyenKayitlar()) await hemenKaydet();
  const r = rota();
  // Aynı bölümde yalnızca seçim değiştiyse sayfa kendini günceller, baştan çizilmez
  if (aktif && aktif.bolum === r.bolum && r.bolum.mod.gez && r.bolum.mod.gez(r.args)) { aktif = r; return; }
  if (aktif && aktif.bolum.mod.kapat) aktif.bolum.mod.kapat();
  aktif = r;
  navCiz();
  for (const n of OLAYLAR) main[n] = null; // önceki bölümün dinleyicileri kalmasın
  main.innerHTML = '';
  r.bolum.mod.ciz(main, r.args);
  document.title = r.bolum.ad + ' - Afiş';
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function duzenleniyor() {
  const a = document.activeElement;
  return a && main.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
}

async function veriDegisti() {
  if (soruAcik()) { yenile(500); return; } // ikinci basış beklenirken düğmeyi yerinden etme
  let geldi;
  try { geldi = await store.load({ yumusak: true }); } catch { return; }
  if (!geldi) { yenile(400); return; } // kayıt sürüyor; bitince yeniden bak
  if (!aktif) return;
  // Kendi yaptığımız değişiklikte veya biri yazarken görünümü baştan çizmeyelim
  if (recentOwnWrite() || duzenleniyor()) {
    if (aktif.bolum.mod.guncelle) aktif.bolum.mod.guncelle(true);
    else bekleyenYenileme = !recentOwnWrite();
    return;
  }
  if (aktif.bolum.mod.guncelle) aktif.bolum.mod.guncelle(false);
  else { main.innerHTML = ''; aktif.bolum.mod.ciz(main, aktif.args); }
}

main.addEventListener('focusout', () => {
  setTimeout(() => {
    if (bekleyenYenileme && !duzenleniyor()) { bekleyenYenileme = false; veriDegisti(); }
  }, 50);
});

let yenileT = null;
function yenile(ms) { clearTimeout(yenileT); yenileT = setTimeout(veriDegisti, ms); }

function canli() {
  let es;
  const bagla = () => {
    es = new EventSource('/api/akis');
    es.addEventListener('sync', () => yenile(250));
    // Bağlantı yokken bir şey değiştiyse al; değişmediyse sayfayı (ve oynayan önizlemeyi) bozma
    es.addEventListener('hello', e => { if (JSON.parse(e.data).version !== store.db.version) yenile(250); });
    es.addEventListener('yansit', e => { try { yansit.ileti(JSON.parse(e.data)); } catch { /* bozuk ileti */ } });
    es.addEventListener('devices', e => {
      try { store.cihazlar(JSON.parse(e.data)); } catch { return; }
      for (const f of store.deviceListeners) f();
    });
    es.onerror = () => { /* tarayıcı kendisi yeniden bağlanır */ };
  };
  bagla();
  // Önizleme yüklenirken bağlantımızı ona bırakırız (açık TV sekmeleri kalanını tutuyor olabilir)
  window.addEventListener('afis-baglanti', e => {
    if (e.detail === 'birak') { if (!yansit.acik()) es.close(); }
    else if (es.readyState === 2) bagla();
  });
}

// Yansıtma sürerken hangi bölümde olunursa olunsun kapatılabilsin
const yanDur = $('#yan-dur');
yanDur.innerHTML = ikon('yansit') + '<span>Durdur</span>';
yanDur.title = 'Yansıtmayı durdur';
yanDur.setAttribute('aria-label', yanDur.title);
yanDur.onclick = () => yansit.durdur();
yansit.dinleyen.add(() => { yanDur.hidden = !yansit.acik(); });

async function baslat() {
  let info;
  try { info = await api.get('/api/info'); }
  catch { document.body.innerHTML = '<div class="giris"><div class="giris-form"><h1>Sunucuya ulaşılamıyor</h1><p class="soluk">Afiş\'in çalıştığı bilgisayar kapalı ya da başka bir ağda.</p><a class="btn btn-ana" href="">Yeniden dene</a></div></div>'; return; }
  if (info.hasPin && !info.authed) return girisGoster();
  try { await store.load(); }
  catch (e) { bildir(e.message, true); return; }
  $('#uygulama').hidden = false;
  window.addEventListener('hashchange', goster);
  goster();
  canli();
  setTimeout(() => medya.kucukleriTamamla(), 3000);
}

function girisGoster() {
  $('#giris').hidden = false;
  const pin = $('#giris-pin');
  pin.focus();
  $('#giris-form').addEventListener('submit', async e => {
    e.preventDefault();
    $('#giris-hata').textContent = '';
    try {
      await api.post('/api/login', { pin: pin.value });
      location.reload();
    } catch (err) {
      $('#giris-hata').textContent = 'PIN yanlış. Tekrar deneyin.';
      pin.select();
    }
  });
}

baslat();
