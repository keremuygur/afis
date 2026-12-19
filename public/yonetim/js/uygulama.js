// Yönetim paneli: giriş, gezinme, canlı güncellemeler.
import { $, $$, api, store, ikon, esc, bildir, recentOwnWrite, bekleyenKayitlar, hemenKaydet } from './ortak.js';
import * as ekranlar from './ekranlar.js';
import * as yayin from './yayin.js';
import * as panolar from './panolar.js';
import * as menu from './menu.js';
import * as medya from './medya.js';
import * as tasarim from './tasarim.js';
import * as marka from './marka.js';
import * as ayarlar from './ayarlar.js';

const BOLUMLER = [
  { id: 'ekranlar', ad: 'Ekranlar', ikon: 'ekran', mod: ekranlar, sayi: () => store.db.screens.length },
  { id: 'yayin', ad: 'Yayın akışı', ikon: 'ray', mod: yayin, sayi: () => store.db.playlists.length },
  { id: 'panolar', ad: 'Menü panoları', kisa: 'Panolar', ikon: 'pano', mod: panolar, sayi: () => store.db.boards.length },
  { id: 'menu', ad: 'Menü ve fiyatlar', kisa: 'Menü', ikon: 'menu', mod: menu, sayi: () => store.db.catalog.categories.reduce((n, c) => n + c.items.length, 0) },
  { id: 'medya', ad: 'Fotoğraf ve video', kisa: 'Medya', ikon: 'medya', mod: medya, sayi: () => store.db.media.length },
  { id: 'tasarim', ad: 'Tasarım stüdyosu', kisa: 'Tasarım', ikon: 'kalem', mod: tasarim, sayi: () => (store.db.designs || []).length },
  { id: 'marka', ad: 'Logo ve renkler', kisa: 'Marka', ikon: 'marka', mod: marka },
  { id: 'ayarlar', ad: 'Kurulum', ikon: 'ayar', mod: ayarlar }
];

const main = $('#icerik');
let aktif = null;     // { bolum, args }
let bekleyenYenileme = false;

function rota() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'ekranlar').split('/').map(decodeURIComponent);
  const bolum = BOLUMLER.find(b => b.id === parts[0]) || BOLUMLER[0];
  return { bolum, args: parts.slice(1) };
}

function navCiz() {
  const r = rota();
  $('#yan-liste').innerHTML = BOLUMLER.map(b => {
    const n = b.sayi ? b.sayi() : null;
    return `<li><a href="#/${b.id}" ${b === r.bolum ? 'aria-current="page"' : ''}>${ikon(b.ikon)}<span class="tam">${esc(b.ad)}</span>${n != null ? `<span class="yan-sayi">${n}</span>` : ''}</a></li>`;
  }).join('');
  // Dar ekranda kısa adlar
  if (matchMedia('(max-width: 860px)').matches) {
    $$('#yan-liste a').forEach((a, i) => { const b = BOLUMLER[i]; a.querySelector('.tam').textContent = b.kisa || b.ad; });
  }
  $('#yan-ad').textContent = store.db.settings.businessName || 'Menü Ekran';
  const adr = store.db.addresses && store.db.addresses[0];
  const port = store.db.port;
  $('#yan-alt').innerHTML = adr ? `TV adresi<b>${esc(adr)}${port == 80 ? '' : ':' + port}/tv</b>` : '';
}

async function goster() {
  if (bekleyenKayitlar()) await hemenKaydet();
  const r = rota();
  if (aktif && aktif.bolum.mod.kapat) aktif.bolum.mod.kapat();
  aktif = r;
  navCiz();
  main.innerHTML = '';
  r.bolum.mod.ciz(main, r.args);
  document.title = r.bolum.ad + ' · Menü Ekran';
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function duzenleniyor() {
  const a = document.activeElement;
  return a && main.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
}

async function veriDegisti() {
  try { await store.load(); } catch { return; }
  navCiz();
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

function canli() {
  let es;
  let yenileT = null;
  const bagla = () => {
    es = new EventSource('/api/akis');
    es.addEventListener('sync', () => { clearTimeout(yenileT); yenileT = setTimeout(veriDegisti, 250); });
    es.addEventListener('devices', e => {
      try { store.devices = JSON.parse(e.data); } catch { return; }
      for (const f of store.deviceListeners) f();
    });
    es.onerror = () => { /* tarayıcı kendisi yeniden bağlanır */ };
  };
  bagla();
}

async function baslat() {
  let info;
  try { info = await api.get('/api/info'); }
  catch { document.body.innerHTML = '<p style="padding:24px">Sunucuya ulaşılamadı. Sunucu bilgisayarı açık mı?</p>'; return; }
  if (info.hasPin && !info.authed) return girisGoster();
  try { await store.load(); }
  catch (e) { bildir(e.message, true); return; }
  $('#uygulama').hidden = false;
  window.addEventListener('hashchange', goster);
  window.addEventListener('resize', () => navCiz());
  goster();
  canli();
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
