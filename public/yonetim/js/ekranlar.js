// Ekranlar: iki görünüm. "Tek": seçili TV, oynatma ve akışın zaman çizelgesi.
// "Hepsi": bütün TV'ler yan yana, altında günün planı. Bağlama, ayarlar ve anlık gösterim sağdaki panelde.
import { $, $$, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, sure, once, GUNLER, ikiKez, koruyarak, kucukGorsel, gorununceCiz, refName, tvAdresleri, kopyala, uid, seritCiz,
  aralikta, plandaki, gunPlani, simdikiGun, GUN_BASI, ogeSuresi, saatYaz } from './ortak.js';
import * as yansit from './yansit.js';

const TERCIH = 'me_ekran_gorunum';
const GUN_ADI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const SURELER = [[30, '30 saniye'], [60, '1 dakika'], [300, '5 dakika'], [900, '15 dakika'], [1800, '30 dakika'], [3600, '1 saat']];

let kok = null;
let tercih = localStorage.getItem(TERCIH) === 'hepsi' ? 'hepsi' : 'tek';
let gorunum = tercih;
let secili = null;      // ekran id
let panel = null;       // sağ panel: 'ayar' | 'simdi' | 'ekle'
let ekleKod = '';
let gosterilecek = null; // anlık gösterimde seçilen "tür:id"
let yansitSec = null;   // yansıtılacak ekranlar (Set); null = henüz seçilmedi
let gun = null;         // planda bakılan gün; null = bugün
let saatT = null;
let sonDakika = -1;

const ekran = () => store.screen(secili);
// Telefon tarayıcıları ekran paylaşamaz: düğme yalnızca bilgisayarda görünür (IP adresinden açılmışsa doğru adresi gösterir)
const dikeyMi = s => s.orientation === 'portrait';

export function ciz(main, args = []) {
  kok = main;
  panel = null; gun = null; ekleKod = '';
  yerlestir(args);
  store.deviceListeners.add(durumGuncelle);
  yansit.dinleyen.add(yansitCiz);
  clearInterval(saatT);
  saatT = setInterval(saatIsle, 500);
  tamCiz();
}
export function kapat() { clearInterval(saatT); store.deviceListeners.delete(durumGuncelle); yansit.dinleyen.delete(yansitCiz); }
export function guncelle(yumusak) { if (yumusak) durumGuncelle(); else koruyarak(kok, tamCiz); }

// Adres değişti: aynı görünümdeyse yalnızca seçimi değiştir
export function gez(args) {
  const eski = gorunum, vardi = $('.uc', kok);
  yerlestir(args);
  if (!vardi || eski !== gorunum || gorunum === 'hepsi') { if (gorunum === 'hepsi') panel = null; tamCiz(); return true; }
  if (panel === 'ekle') panel = null;
  seciliyiCiz();
  return true;
}

function yerlestir(args) {
  const varMi = args[0] && store.screen(args[0]);
  gorunum = varMi ? 'tek' : tercih;
  acik = !!varMi;
  secili = varMi ? args[0] : store.screen(secili) ? secili : (store.db.screens[0] || {}).id || null;
  if (args[1] === 'ayar' && varMi) panel = 'ayar';
  if (!store.db.screens.length) { gorunum = 'tek'; panel = 'ekle'; }
}
let acik = false; // telefonda: liste mi, seçili ekran mı görünüyor

// ---------------------------------------------------------------- Durum
function cihazi(screenId) {
  const list = store.devices.filter(d => d.screenId === screenId);
  // Önce bağlantısı şu an açık olan: TV değiştirildiyse eskisi 45 sn daha "çevrimiçi" sayılır
  return list.find(d => d.bagli) || list.sort((a, b) => b.lastSeen - a.lastSeen)[0] || null;
}

function durumu(s) {
  const dev = cihazi(s.id), st = (dev && dev.status) || null, acik = !!(dev && dev.online);
  const n = new Date(), g = n.getDay(), dk = n.getHours() * 60 + n.getMinutes();
  const akis = (acik && st && store.playlist(st.playlistId)) || plandaki(s, g, dk) || null;
  const ogeler = akis ? (akis.items || []).filter(i => i.enabled !== false && (i.type === 'board' ? store.board(i.refId) : store.media(i.refId)) && aralikta(i.schedule, g, dk)) : [];
  const karartili = !!(acik && st && st.blackout), yansiyor = !!(acik && st && st.yansit && !karartili);
  const donuk = !!(acik && st && st.paused && !karartili && !yansiyor);
  return {
    dev, st, acik, akis, ogeler, karartili, yansiyor, donuk,
    anlik: !!(acik && st && st.takeover),
    metin: acik ? (karartili ? 'Karartıldı' : yansiyor ? 'Ekran yansıtılıyor' : donuk ? 'Donduruldu' : 'Yayında') : dev ? 'Bağlantı yok, ' + once(dev.lastSeen) : s.deviceId ? 'Bağlantı yok' : 'TV bağlanmadı',
    sinif: 'durum' + (donuk || karartili ? ' donuk' : acik ? ' canli' : '')
  };
}

// TV'nin son bildirdiği yerden bu yana geçen süreyi ekler
function neredeyiz(d) {
  const p = d.acik && d.st && d.st.pos;
  if (!p) return null;
  const duruyor = d.st.paused || (d.st.blackout && p.video);
  return { t: Math.min(p.d, p.t + (duruyor ? 0 : (performance.now() - d.dev.geldi) / 1000)), d: p.d, video: !!p.video };
}

// Kutuya TV'de o an ne varsa onu, TV kapalıysa sırada bekleyeni çizer
function kareCiz(box, s, d) {
  const it = d.acik ? (d.st && d.st.refId ? d.st : null) : d.ogeler[0];
  const anahtar = it ? [it.type, it.refId, dikeyMi(s), store.db.version].join() : 'bos';
  if (box._anahtar === anahtar) return;
  box._anahtar = anahtar;
  if (it) kucukGorsel(box, it.type === 'board' ? 'board' : 'media', it.refId, dikeyMi(s) ? 'portrait' : 'landscape');
  else box.innerHTML = '';
}

// ---------------------------------------------------------------- Çizim
const secici = () => `<div class="parca" role="group" aria-label="Görünüm" data-gorunum>
  <button type="button" data-v="tek" aria-pressed="${gorunum === 'tek'}">Tek</button><button type="button" data-v="hepsi" aria-pressed="${gorunum === 'hepsi'}">Hepsi</button></div>`;

function tamCiz() {
  const n = store.db.screens.length;
  kok.innerHTML = gorunum === 'hepsi' ? `
    <div class="uc genis">
      <section class="tam">
        <header class="ust"><h1>Ekranlar</h1>${secici()}<span class="bosluk"></span>
          ${n && yansitVar() ? `<button class="btn" data-panel="yansit" aria-expanded="false">Yansıt</button>` : ''}
          <button class="btn btn-ana" data-act="ekle">${ikon('arti')}Ekran ekle</button></header>
        <div class="bekleyen" data-bekleyen hidden></div>
        <div class="duvar">${store.db.screens.map(tvHtml).join('')}</div>
        <section data-plan></section>
      </section>
      <aside class="denetim" data-denetim hidden></aside>
    </div>` : `
    <div class="uc" data-yer="${acik || !n ? 'sahne' : 'liste'}">
      <aside class="liste">
        <header class="liste-bas"><h1>Ekranlar</h1>${n ? secici() : ''}<span class="bosluk"></span>
          <button class="btn btn-ikon" data-act="ekle" aria-label="Ekran ekle" title="Ekran ekle">${ikon('arti')}</button></header>
        <div class="bekleyen" data-bekleyen hidden></div>
        <nav class="liste-govde" aria-label="Ekranlar">${store.db.screens.map(ogeHtml).join('')}</nav>
        <footer class="liste-alt"><b>${esc(store.db.settings.businessName || '')}</b>
          <button type="button" class="kopyala" data-act="kopyala" data-metin="${esc(tvAdresleri()[0])}/tv" title="Kopyala"><span>TV adresi ${esc(tvAdresleri()[0].replace('http://', ''))}/tv</span>${ikon('kopya')}</button></footer>
      </aside>
      <section class="sahne-kap" data-sahne></section>
      <aside class="denetim" data-denetim hidden></aside>
    </div>`;
  kok.onclick = tikla;
  kok.onkeydown = e => { if (e.key === 'Escape' && panel && store.db.screens.length) panelKapat(); };
  if (gorunum === 'hepsi') { planCiz(); denetimCiz(); durumGuncelle(); } else seciliyiCiz();
}

function ogeHtml(s) {
  return `<a class="oge" href="#/ekranlar/${esc(s.id)}" data-id="${esc(s.id)}">
    <span class="oge-kare ${dikeyMi(s) ? 'dikey' : ''}"><span data-kare></span></span>
    <span class="oge-ad"><b>${esc(s.name)}</b><small class="durum" data-durum></small></span></a>`;
}

function seciliyiCiz() {
  $$('.oge', kok).forEach(a => { if (a.dataset.id === secili) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const uc = $('.uc', kok);
  uc.dataset.yer = acik || !store.db.screens.length ? 'sahne' : 'liste';
  const s = ekran(), box = $('[data-sahne]', kok);
  box.innerHTML = s ? sahneHtml(s) : ilkTv();
  if (s) kumandaBagla(s);
  denetimCiz();
  durumGuncelle();
}

function ilkTv() {
  return `<div class="bos-durum"><h2>İlk TV'yi bağlayın</h2>
    <ol><li>TV'nin internet tarayıcısında <b>${esc(tvAdresleri()[0].replace('http://', ''))}/tv</b> adresini açın.</li>
    <li>Ekranda dört haneli bir kod görünür.</li>
    <li>Kodu yandaki forma yazın. TV hemen yayına başlar.</li></ol></div>`;
}

function sahneHtml(s) {
  return `
    <header class="ust">
      <a class="btn btn-sade btn-ikon geri" href="#/ekranlar" aria-label="Ekranlar listesi">${ikon('sol')}</a>
      <h2 data-ad>${esc(s.name)}</h2><span class="durum" data-durum></span>
      <span class="bosluk"></span>
      <div class="ust-eylem">
        <button class="btn btn-sade" data-cmd="identify" title="Adını TV'de 8 saniye gösterir">Tanıt</button>
        <button class="btn" data-cmd="blackout" aria-pressed="false" data-karart>Karart</button>
        ${yansitVar() ? `<button class="btn" data-panel="yansit" aria-expanded="${panel === 'yansit'}">Yansıt</button>` : ''}
        <button class="btn" data-panel="ayar" aria-expanded="${panel === 'ayar'}">Ayarlar</button>
        <button class="btn btn-ana" data-panel="simdi" aria-expanded="${panel === 'simdi'}">Şimdi göster</button>
      </div>
    </header>
    <div class="sahne"><div class="ekran-kare ${dikeyMi(s) ? 'dikey' : ''}"><div data-kare></div><p class="kare-not" data-not hidden></p></div></div>
    <div class="oynatma" data-kumanda role="group" aria-label="${esc(s.name)} oynatma">
      <button type="button" class="tus" data-oyn="prev" aria-label="Önceki içerik" title="Önceki">${ikon('onceki')}</button>
      <button type="button" class="tus tus-ana" data-oyn="dur" aria-label="Dondur" title="Dondur">${ikon('dondur2')}</button>
      <button type="button" class="tus" data-oyn="next" aria-label="Sonraki içerik" title="Sonraki">${ikon('sonraki')}</button>
      <button type="button" class="tus tus-yazi" data-oyn="seek" data-by="-10" data-yalniz-video aria-label="10 saniye geri">−10</button>
      <button type="button" class="tus tus-yazi" data-oyn="seek" data-by="10" data-yalniz-video aria-label="10 saniye ileri">+10</button>
      <input type="range" class="kaydirac" min="0" max="10" step="0.1" value="0" data-sar aria-label="İçerikteki yer">
      <span class="sayac" data-sure>0:00 / 0:00</span>
    </div>
    <section class="zc" data-zc aria-label="Akışın zaman çizelgesi"></section>`;
}

function tvHtml(s) {
  return `<article class="tv ${dikeyMi(s) ? 'dikey' : ''}" data-id="${esc(s.id)}">
    <div class="tv-kap">
      <a class="tv-kare" href="#/ekranlar/${esc(s.id)}" aria-label="${esc(s.name)} ekranını aç"><span data-kare></span></a>
      <div class="tv-kumanda" data-kumanda role="group" aria-label="${esc(s.name)} oynatma">
        <button type="button" class="tus" data-oyn="prev" aria-label="Önceki içerik">${ikon('onceki')}</button>
        <button type="button" class="tus tus-ana" data-oyn="dur" aria-label="Dondur">${ikon('dondur2')}</button>
        <button type="button" class="tus" data-oyn="next" aria-label="Sonraki içerik">${ikon('sonraki')}</button>
      </div>
    </div>
    <div class="tv-ad"><b>${esc(s.name)}</b><span class="sayac" data-sure></span></div>
    <div class="dilimler" data-dilim aria-hidden="true"></div>
    <div class="tv-simdi"><span class="durum" data-durum></span><a data-akis-ad></a></div>
  </article>`;
}

// ---------------------------------------------------------------- Canlı güncelleme
function durumGuncelle() {
  if (!kok || !kok.isConnected) return;
  bekleyenCiz();
  for (const el of $$('[data-id]', kok)) {
    const s = store.screen(el.dataset.id);
    if (!s) continue;
    const d = durumu(s);
    kareCiz($('[data-kare]', el), s, d);
    el.classList.toggle('kapali', !d.acik);
    const durum = $('[data-durum]', el);
    durum.className = d.sinif;
    durum.textContent = d.acik && !d.donuk && !d.karartili && !d.yansiyor && d.st ? d.st.label || 'Akış boş' : d.metin;
    if (el.classList.contains('tv')) tvGuncelle(el, s, d);
  }
  const s = gorunum === 'tek' && ekran();
  if (s) sahneGuncelle(s, durumu(s));
  yansitCiz();
  saatIsle();
}

// Görüntünün üstüne yazı yalnızca görüntü yoksa gelir
function notYaz(el, d) {
  const metin = d.karartili ? 'Karartıldı' : d.yansiyor ? 'Ekran yansıtılıyor' : d.acik && d.st && d.st.idle ? 'Akış boş' : !d.acik && !d.ogeler[0] ? (d.akis ? 'Akış boş' : 'Akış seçilmedi') : '';
  el.hidden = !metin;
  if (el.textContent !== metin) el.textContent = metin;
}

function sahneGuncelle(s, d) {
  const box = $('[data-sahne]', kok), kare = $('.ekran-kare', box);
  if (!kare) return;
  kareCiz($('[data-kare]', kare), s, d);
  kare.classList.toggle('kapali', !d.acik);
  kare.classList.toggle('karartili', d.karartili || d.yansiyor);
  notYaz($('[data-not]', kare), d);
  const durum = $('.ust [data-durum]', box);
  durum.className = d.sinif;
  durum.textContent = d.metin;
  $('[data-karart]', box).setAttribute('aria-pressed', d.karartili);
  cizelge(s, d);
}

// Akışın zaman çizelgesi: her içerik süresi kadar yer tutar
function cizelge(s, d) {
  const box = $('[data-zc]', kok);
  const toplam = d.ogeler.reduce((n, i) => n + ogeSuresi(i), 0);
  const disarida = d.akis ? (d.akis.items || []).length - d.ogeler.length : 0;
  const anahtar = [d.akis && d.akis.id, d.akis && d.akis.name, disarida, store.db.version, d.ogeler.map(i => i.id + ogeSuresi(i)).join()].join('|');
  if (box._anahtar !== anahtar) {
    box._anahtar = anahtar;
    let bas = 0;
    box.innerHTML = `<div class="zc-bas">${d.akis ? `<b>${esc(d.akis.name)}</b><span>${d.ogeler.length} içerik, ${sure(toplam)}${disarida ? `; ${disarida} içerik şu an sırada değil` : ''}</span><span class="bosluk"></span><a href="#/yayin/${esc(d.akis.id)}">Akışı düzenle</a>` : '<b>Akış seçilmedi</b><span>Ayarlar\'dan bu ekrana bir akış seçin.</span>'}</div>
      <div class="zc-anlik" data-anlik hidden><span></span><button type="button" class="btn btn-kucuk" data-oyn="next">Akışa dön</button></div>
      <div class="klipler" data-klipler>${d.ogeler.map(it => {
        const u = ogeSuresi(it), ad = refName(it.type, it.refId), h = `<button type="button" class="klip" data-git="${esc(it.id)}" style="--u:${u}" title="${esc(ad)} içeriğine geç">
          <span class="klip-an">${saatYaz(bas)}</span><span class="klip-kare"><span data-kucuk="${it.type === 'board' ? 'board' : 'media'}:${esc(it.refId)}"></span></span>
          <span class="klip-ad"><b>${esc(ad)}</b><small>${sure(u)}</small></span></button>`;
        bas += u; return h;
      }).join('')}${d.ogeler.length ? '<i class="imlec" data-imlec hidden></i>' : d.akis ? `<p class="soluk">Bu akışta gösterilecek içerik yok. <a href="#/yayin/${esc(d.akis.id)}">İçerik ekleyin</a></p>` : ''}</div>`;
    $$('[data-kucuk]', box).forEach(k => {
      const i = k.dataset.kucuk.indexOf(':');
      gorununceCiz(k, () => seritCiz(k, k.dataset.kucuk.slice(0, i), k.dataset.kucuk.slice(i + 1)));
    });
  }
  const simdi = d.acik && d.st && !d.anlik ? d.st.itemId : null;
  for (const b of $$('.klip', box)) {
    const bu = b.dataset.git === simdi;
    if (bu && !b.classList.contains('simdi')) {
      const kap = b.parentElement, l = b.offsetLeft;
      if (l < kap.scrollLeft || l + b.offsetWidth > kap.scrollLeft + kap.clientWidth) kap.scrollTo({ left: l - 24, behavior: 'smooth' });
    }
    b.classList.toggle('simdi', bu);
    if (bu) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  }
  const anlik = $('[data-anlik]', box);
  if (anlik) { anlik.hidden = !d.anlik; if (d.anlik) $('span', anlik).textContent = d.st.label + ' anlık olarak gösteriliyor.'; }
}

function tvGuncelle(el, s, d) {
  $('.tv-kare', el).classList.toggle('karartili', d.karartili);
  const box = $('[data-dilim]', el), anahtar = d.ogeler.map(i => i.id + ogeSuresi(i)).join();
  if (box._anahtar !== anahtar) {
    box._anahtar = anahtar;
    box.innerHTML = d.ogeler.map(i => `<i data-i="${esc(i.id)}" style="flex-grow:${ogeSuresi(i)}"><b></b></i>`).join('');
  }
  const ad = $('[data-akis-ad]', el);
  ad.textContent = d.akis ? d.akis.name : 'Akış seçilmedi';
  ad.href = d.akis ? '#/yayin/' + d.akis.id : '#/ekranlar/' + s.id + '/ayar';
}

function saatIsle() {
  if (!kok || !kok.isConnected) return;
  if (gorunum === 'hepsi') {
    for (const el of $$('.tv', kok)) { const s = store.screen(el.dataset.id); if (s) tvSaati(el, durumu(s)); }
    const dk = new Date().getMinutes();
    if (dk !== sonDakika) { sonDakika = dk; if ($('[data-plan]', kok)) planCiz(); }
    return;
  }
  const s = ekran(), k = $('[data-kumanda]', kok);
  if (!s || !k) return;
  const d = durumu(s), y = neredeyiz(d);
  tuslar(k, d, y);
  k.classList.toggle('videolu', !!(y && y.video));
  const cubuk = $('[data-sar]', k);
  if (!cubuk._tutuluyor) { cubuk.max = y ? y.d : 10; cubuk.value = y ? y.t : 0; yerYaz(k, y ? y.t : 0, y ? y.d : 0); }
  imlecTasi(d, y);
}

function tuslar(k, d, y) {
  k.classList.toggle('kapali', !y);
  k.inert = !y;
  const dur = $('[data-oyn="dur"]', k), hal = String(!!(d.st && d.st.paused));
  if (dur.dataset.hal === hal) return;
  dur.dataset.hal = hal;
  dur.innerHTML = ikon(hal === 'true' ? 'oynat' : 'dondur2');
  dur.title = hal === 'true' ? 'Oynat' : 'Dondur';
  dur.setAttribute('aria-label', dur.title);
}

function yerYaz(k, t, d) {
  const cubuk = $('[data-sar]', k), yazi = saatYaz(t) + ' / ' + saatYaz(d), sayac = $('[data-sure]', k);
  cubuk.style.setProperty('--dolu', (d ? t / d * 100 : 0).toFixed(2) + '%');
  cubuk.setAttribute('aria-valuetext', yazi);
  if (sayac.textContent !== yazi) sayac.textContent = yazi;
}

function imlecTasi(d, y) {
  const imlec = $('[data-imlec]', kok), klip = $('.klip.simdi', kok);
  if (!imlec) return;
  imlec.hidden = !klip || !y;
  if (imlec.hidden) { imlec._x = null; return; }
  const x = klip.offsetLeft + klip.offsetWidth * (y.d ? y.t / y.d : 0);
  // İlerlerken akar; içerik değişince ya da sarınca olduğu yerde belirir
  const akar = imlec._x != null && x >= imlec._x && x - imlec._x < klip.offsetWidth * 0.2 + 4 && imlec._klip === klip;
  imlec.style.transition = akar ? 'transform 520ms linear' : 'none';
  imlec.style.transform = `translateX(${x.toFixed(1)}px)`;
  imlec._x = x; imlec._klip = klip;
}

function tvSaati(el, d) {
  const y = neredeyiz(d);
  tuslar($('[data-kumanda]', el), d, y);
  const sayac = $('[data-sure]', el), yazi = y ? saatYaz(y.t) + ' / ' + saatYaz(y.d) : '';
  if (sayac.textContent !== yazi) sayac.textContent = yazi;
  const simdi = d.anlik ? null : d.st && d.st.itemId;
  let gecti = y && !d.anlik && d.ogeler.some(i => i.id === simdi);
  for (const i of $$('i', $('[data-dilim]', el))) {
    const b = i.firstElementChild, bu = gecti && i.dataset.i === simdi, k = bu ? y.t / y.d : gecti ? 1 : 0;
    if (bu) gecti = false;
    b.style.transition = bu && b._k != null && k > b._k ? 'transform 520ms linear' : 'none';
    b.style.transform = `scaleX(${k.toFixed(4)})`;
    b._k = bu ? k : null;
  }
}

function kumandaBagla(s) {
  const yer = $('[data-sar]', kok);
  yer.addEventListener('input', () => { yer._tutuluyor = true; yerYaz(yer.closest('[data-kumanda]'), +yer.value, +yer.max); });
  yer.addEventListener('change', () => {
    komut(s.id, { action: 'seek', to: +yer.value });
    setTimeout(() => { yer._tutuluyor = false; }, 600); // TV yeni yerini bildirene kadar geri sıçramasın
  });
}

// ---------------------------------------------------------------- Günün planı
const saatDk = i => String(Math.floor(((GUN_BASI + i) % 1440) / 60)).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0');

function planCiz() {
  const box = $('[data-plan]', kok), simdi = simdikiGun(), g = gun == null ? simdi.gun : gun, bugun = g === simdi.gun;
  if (!store.db.screens.length) { box.innerHTML = ''; return; }
  const yer = $('.gun-kap', box), kayma = yer ? yer.scrollLeft : null;
  box.innerHTML = `
    <div class="bolum-bas"><h2>${bugun ? 'Bugün' : GUN_ADI[g]}</h2><span class="bosluk"></span>
      <div class="parca" role="group" aria-label="Gün" data-gun>${GUNLER.map(([ad, n]) => `<button type="button" data-v="${n}" aria-pressed="${n === g}" ${n === simdi.gun ? 'aria-current="date"' : ''}>${ad}</button>`).join('')}</div></div>
    <div class="gun-kap" tabindex="0" role="region" aria-label="Günün planı"><div class="gun">
      <div class="gun-saatler" aria-hidden="true">${[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => `<span style="left:${h / 24 * 100}%">${String((6 + h) % 24).padStart(2, '0')}</span>`).join('')}</div>
      ${store.db.screens.map(s => `<div class="gun-satir"><a class="gun-ad" href="#/ekranlar/${esc(s.id)}/ayar" title="${esc(s.name)}, planı düzenle"><span>${esc(s.name)}</span></a><div class="gun-yol">${gunPlani(s, g).map(b => {
        const aralik = b.sure === 1440 ? 'Tüm gün' : saatDk(b.bas) + '–' + saatDk(b.bas + b.sure), su = bugun && simdi.yer >= b.bas && simdi.yer < b.bas + b.sure;
        const stil = `left:${(b.bas / 14.4).toFixed(3)}%;width:${(b.sure / 14.4).toFixed(3)}%`;
        return b.akis ? `<a class="blok${su ? ' simdi' : ''}" href="#/yayin/${esc(b.akis.id)}" style="${stil}" title="${esc(b.akis.name)}, ${aralik}"><span><span><b>${esc(b.akis.name)}</b> ${aralik}</span></span></a>`
          : `<span class="blok yok" style="${stil}" title="Akış yok, ${aralik}"><span><span>Akış yok</span></span></span>`;
      }).join('')}</div></div>`).join('')}
      ${bugun ? `<div class="gun-simdi" style="--yer:${(simdi.yer / 1440).toFixed(5)}"><span>${String(Math.floor(simdi.dk / 60)).padStart(2, '0')}:${String(simdi.dk % 60).padStart(2, '0')}</span></div>` : ''}
    </div></div>`;
  sonDakika = new Date().getMinutes();
  // Dar ekranda plan yana kayar: açılışta şimdiki saat görünsün
  const kap = $('.gun-kap', box);
  kap.scrollLeft = kayma != null ? kayma : bugun ? kap.scrollWidth * simdi.yer / 1440 - kap.clientWidth / 2 : 0;
}

// ---------------------------------------------------------------- Bekleyen TV'ler
function bekleyenCiz() {
  const box = $('[data-bekleyen]', kok);
  if (!box) return;
  const list = store.devices.filter(x => !x.screenId && x.online && x.status && x.status.pairing);
  const html = list.map(x => `<div class="bekleyen-tv"><span><small>Kod bekleyen TV</small><b class="kod">${esc(x.code)}</b></span><button class="btn btn-ana" data-act="bagla" data-kod="${esc(x.code)}">Bağla</button></div>`).join('');
  box.hidden = !html;
  if (box._html !== html) { box._html = html; box.innerHTML = html; }
}

// ---------------------------------------------------------------- Sağ panel
function panelAc(ad) {
  panel = panel === ad && ad !== 'ekle' ? null : ad;
  if (panel === 'yansit') yansitSec = null;
  denetimCiz();
  if (!panel) return;
  // Eklerken imleç kod alanına, diğerlerinde panelin başına gider
  const ilk = $(ad === 'ekle' ? '[data-denetim] [name="kod"]' : '[data-denetim] h2', kok);
  if (ilk && matchMedia('(pointer: fine)').matches) ilk.focus({ preventScroll: true });
}
function panelKapat() {
  const eski = panel;
  panel = null; ekleKod = '';
  denetimCiz();
  const b = $(eski === 'ekle' ? '[data-act="ekle"]' : `[data-panel="${eski}"]`, kok);
  if (b) b.focus({ preventScroll: true });
}

function denetimCiz() {
  const box = $('[data-denetim]', kok), s = ekran();
  if (panel && panel !== 'ekle' && !s) panel = null;
  $('.uc', kok).classList.toggle('denetimli', !!panel);
  $$('[data-panel]', kok).forEach(b => b.setAttribute('aria-expanded', b.dataset.panel === panel));
  box.hidden = !panel;
  box.oninput = box.onsubmit = null;
  if (!panel) { box.innerHTML = ''; return; }
  const baslik = { ayar: 'Ayarlar', simdi: 'Şimdi göster', yansit: 'Ekranımı yansıt', ekle: 'Ekran ekle' }[panel];
  box.setAttribute('aria-label', baslik);
  box.innerHTML = `<header class="denetim-bas"><h2 tabindex="-1">${baslik}</h2>${panel === 'ayar' ? '<span class="kayit" data-kayit>Kaydedildi</span>' : ''}<span class="bosluk"></span>
    ${store.db.screens.length ? `<button type="button" class="btn btn-sade btn-ikon" data-act="panel-kapat" aria-label="Kapat">${ikon('kapat')}</button>` : ''}</header>
    <div class="denetim-govde">${panel === 'ayar' ? ayarFormu(s) : panel === 'simdi' ? simdiFormu() : panel === 'yansit' ? '<div data-yansit></div>' : ekleFormu()}</div>`;
  if (panel === 'ayar') ayarBagla(box, s);
  if (panel === 'ekle') ekleBagla(box);
  if (panel === 'yansit') yansitCiz();
  $$('[data-ne]', box).forEach(b => {
    const i = b.dataset.ne.indexOf(':'), k = $('.kutu-kare > span', b);
    gorununceCiz(k, () => kucukGorsel(k, b.dataset.ne.slice(0, i), b.dataset.ne.slice(i + 1)));
  });
}

// --- Ekranımı yansıt
// Telefon tarayıcıları ekran paylaşamaz: düğme yalnızca bilgisayarda görünür (IP adresinden açılmışsa doğru adresi gösterir)
const yansitVar = () => yansit.destekli() || matchMedia('(pointer: fine)').matches;

// Bu tarayıcı ekranı paylaşamıyor: cihaza göre çalışan yolu göster
function desteksizHtml() {
  if (/iPhone|iPad|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
    return '<section class="bolum"><p>Telefon ve tablet tarayıcıları ekran paylaşamaz. Bir bilgisayardan yansıtabilirsiniz.</p></section>';
  if (window.isSecureContext)
    return '<section class="bolum"><p>Bu tarayıcı ekran paylaşımını desteklemiyor. Chrome, Edge, Firefox ya da Safari\'nin güncel sürümünü kullanın.</p></section>';
  return `<section class="bolum"><p>Bu bilgisayarın ekranını paylaşmak için paneli güvenli adresten açın.</p>
      <a class="btn btn-ana btn-tam" href="https://${esc(location.hostname)}:${esc(location.port || '80')}/yonetim#/ekranlar">Güvenli adresi aç</a></section>
    <section class="bolum"><p class="soluk kucuk">Tarayıcı ilk açılışta "Bağlantınız gizli değil" diye uyarır; sertifikayı kendi sunucunuz ürettiği için bu beklenir. <b>Gelişmiş</b>'e, ardından <b>siteye ilerle</b>'ye basın.</p></section>`;
}

function yansitCiz() {
  const box = kok && $('[data-yansit]', kok);
  if (!box) return;
  const ekranlar = store.db.screens, bagliMi = s => { const d = cihazi(s.id); return !!(d && d.bagli); };
  if (!yansitSec) {
    const ilk = gorunum === 'tek' && ekran() ? [ekran()] : ekranlar.filter(bagliMi).length === 1 ? ekranlar.filter(bagliMi) : [];
    yansitSec = new Set(ilk.filter(bagliMi).map(s => s.id));
  }
  let html;
  if (!yansit.destekli()) {
    html = desteksizHtml();
  } else {
    const acik = yansit.acik();
    const DURUM = { bagli: 'Yansıtılıyor', bekliyor: 'Bağlanıyor', yok: 'TV bekleniyor' };
    const satir = s => {
      const d = yansit.durumu(s.id), bagli = bagliMi(s);
      return `<label class="yansit-satir"><input type="checkbox" data-yansit-ekran="${esc(s.id)}" ${d || (!acik && yansitSec.has(s.id)) ? 'checked' : ''} ${bagli || d ? '' : 'disabled'}>
        <span>${esc(s.name)}</span><small class="soluk">${d ? DURUM[d] : bagli ? '' : 'Bağlı değil'}</small></label>`;
    };
    const secilen = ekranlar.filter(s => yansitSec.has(s.id) && bagliMi(s)).length;
    html = `<section class="bolum"><h3>Hangi TV'lerde görünsün?</h3><div>${ekranlar.map(satir).join('')}</div>
      ${acik ? '<button type="button" class="btn btn-ana btn-tam" data-act="yansit-dur">Yansıtmayı durdur</button>'
        : `<button type="button" class="btn btn-ana btn-tam" data-act="yansit-baslat" ${secilen ? '' : 'disabled'}>Ekran seç ve yansıt</button>`}</section>
      <section class="bolum"><p class="soluk kucuk">${acik ? 'Bu sekme kapanırsa yansıtma da biter. TV akışa kaldığı yerden döner.'
        : 'Tarayıcı neyi paylaşacağınızı sorar: bütün ekran, bir pencere ya da bir sekme. Ses için o pencerede ses paylaşımını açın.'}</p></section>`;
  }
  if (box._html === html) return;
  const odak = box.contains(document.activeElement) && document.activeElement.dataset;
  box._html = html; box.innerHTML = html;
  if (odak) { const y = $(odak.yansitEkran ? `[data-yansit-ekran="${odak.yansitEkran}"]` : '[data-act^="yansit-"]', box); if (y) y.focus({ preventScroll: true }); }
  $$('[data-yansit-ekran]', box).forEach(k => k.onchange = () => {
    const id = k.dataset.yansitEkran;
    if (k.checked) yansitSec.add(id); else yansitSec.delete(id);
    if (yansit.acik()) { if (k.checked) yansit.baslat([id]); else yansit.durdur(id); }
    box._html = null; yansitCiz();
  });
}

// --- Ekran ekle
function ekleFormu() {
  return `<form data-ekle-form novalidate>
    <section class="bolum"><h3>TV'de açılacak adres</h3>
      ${tvAdresleri().map(a => `<button type="button" class="kopyala kutulu" data-act="kopyala" data-metin="${esc(a)}/tv" title="Kopyala"><span>${esc(a.replace('http://', ''))}/tv</span>${ikon('kopya')}</button>`).join('')}
    </section>
    <section class="bolum">
      <label class="alan"><span>TV'deki kod</span><input class="kod-giris" name="kod" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" enterkeyhint="done" value="${esc(ekleKod)}" placeholder="0000"></label>
      <label class="alan"><span>Ekranın adı</span><input name="ad" value="Ekran ${store.db.screens.length + 1}" maxlength="60" autocomplete="off"></label>
      <label class="alan"><span>Akış</span><select name="akis">${store.db.playlists.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}<option value="">Şimdilik boş</option></select></label>
      <div class="alan"><span>TV'nin yönü</span><div class="parca dolu" role="group" data-yon>
        <button type="button" aria-pressed="true" data-v="landscape">${ikon('yatay')}Yatay</button><button type="button" aria-pressed="false" data-v="portrait">${ikon('dikey')}Dikey</button></div></div>
      <p class="hata" data-hata role="alert"></p>
      <button class="btn btn-ana btn-tam" type="submit">Ekranı bağla</button>
      <button type="button" class="btn btn-sade btn-tam" data-act="kodsuz">Kod girmeden oluştur</button>
    </section></form>`;
}
function ekleBagla(box) {
  const form = $('[data-ekle-form]', box), hata = $('[data-hata]', form);
  $('[data-yon]', form).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', e.currentTarget).forEach(x => x.setAttribute('aria-pressed', x === b));
  };
  form.onsubmit = async e => {
    e.preventDefault();
    hata.textContent = '';
    const kod = form.kod.value.trim();
    if (!/^\d{4}$/.test(kod)) { hata.textContent = 'TV\'de görünen dört haneli kodu yazın.'; form.kod.focus(); return; }
    const gonder = $('[type="submit"]', form);
    gonder.disabled = true;
    try {
      const yon = $('[data-yon] [aria-pressed="true"]', form).dataset.v;
      const s = await api.post('/api/eslestir', { code: kod, name: form.ad.value.trim(), orientation: yon, playlistId: form.akis.value || null });
      markOwnWrite();
      store.db.screens = store.db.screens.filter(x => x.id !== s.id).concat(s);
      eklendi(s);
      bildir(s.name + ' bağlandı');
    } catch (err) { hata.textContent = err.message; gonder.disabled = false; form.kod.select(); }
  };
}
function eklendi(s) {
  panel = null; ekleKod = '';
  if (location.hash === '#/ekranlar/' + s.id) { yerlestir([s.id]); tamCiz(); } else { secili = null; const uc = $('.uc', kok); if (uc) uc.remove(); location.hash = '#/ekranlar/' + s.id; }
}

// --- Şimdi göster
function simdiFormu() {
  const kutu = (tur, x) => `<button type="button" class="kutu" data-ne="${tur}:${esc(x.id)}" aria-pressed="${gosterilecek === tur + ':' + x.id}"><span class="kutu-kare"><span></span></span><b>${esc(x.name)}</b></button>`;
  const b = store.db.boards, m = store.db.media;
  if (!b.length && !m.length) return '<section class="bolum"><p class="soluk">Gösterecek pano ya da dosya yok. Önce <a href="#/panolar">Panolar</a>\'da bir pano oluşturun.</p></section>';
  if (gosterilecek && !(gosterilecek[0] === 'b' ? store.board(gosterilecek.slice(6)) : store.media(gosterilecek.slice(6)))) gosterilecek = null;
  return `${b.length ? `<section class="bolum"><h3>Panolar</h3><div class="kutular">${b.map(x => kutu('board', x)).join('')}</div></section>` : ''}
    ${m.length ? `<section class="bolum"><h3>Fotoğraf ve videolar</h3><div class="kutular">${m.map(x => kutu('media', x)).join('')}</div></section>` : ''}
    <div class="denetim-alt"><label class="alan"><span>Süre</span><select data-kac>${SURELER.map(([v, a]) => `<option value="${v}" ${v === 300 ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
      <button class="btn btn-ana" data-act="gonder" ${gosterilecek ? '' : 'disabled'}>TV'de göster</button></div>`;
}

// --- Ayarlar
const akisSecenek = sel => store.db.playlists.map(p => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
function ayarFormu(s) {
  const link = tvAdresleri()[0] + '/tv?ekran=' + s.id;
  return `
    <section class="bolum">
      <label class="alan"><span>Ekranın adı</span><input data-f="name" value="${esc(s.name)}" maxlength="60"></label>
      <label class="alan"><span>Her zamanki akış</span><select data-f="playlistId"><option value="">Boş</option>${akisSecenek(s.playlistId)}</select></label>
    </section>
    <section class="bolum"><h3>Saate göre akış</h3>
      <div class="kurallar" data-kurallar>${(s.schedule || []).map(kuralHtml).join('')}</div>
      <button type="button" class="btn" data-act="kural-ekle">${ikon('arti')}Saat aralığı ekle</button>
      <p class="soluk kucuk">Aralıklar çakışırsa üstteki geçerli olur.</p>
    </section>
    <section class="bolum"><h3>TV</h3>
      <div class="alan"><span>Yön</span><div class="parca dolu" role="group" data-f="orientation">
        <button type="button" data-v="landscape" aria-pressed="${!dikeyMi(s)}">${ikon('yatay')}Yatay</button><button type="button" data-v="portrait" aria-pressed="${dikeyMi(s)}">${ikon('dikey')}Dikey</button></div></div>
      <div class="alan"><span>Görüntüyü döndür</span><div class="parca dolu" role="group" data-f="rotate">${[0, 90, 180, 270].map(r => `<button type="button" data-v="${r}" aria-pressed="${(+s.rotate || 0) === r}">${r}°</button>`).join('')}</div>
        <small>Dik asılı TV'de görüntü yan duruyorsa 90° ya da 270° seçin.</small></div>
      <div class="alan"><span>Kod istemeyen adres</span>
        <button type="button" class="kopyala kutulu" data-act="kopyala" data-metin="${esc(link)}" title="Kopyala"><span>${esc(link.replace('http://', ''))}</span>${ikon('kopya')}</button>
        <small>TV'de bu adres açılırsa doğrudan bu ekran olur.</small></div>
      <button type="button" class="btn" data-cmd="reload">${ikon('yenile')}TV sayfasını yenile</button>
    </section>
    <section class="bolum"><button type="button" class="btn btn-sil" data-act="sil">Ekranı sil</button></section>`;
}
function kuralHtml(r, i) {
  return `<div class="kural" data-kural="${i}">
    <select data-k="playlistId" aria-label="Akış">${akisSecenek(r.playlistId)}</select>
    <button type="button" class="btn btn-sade btn-ikon" data-act="kural-sil" aria-label="Aralığı sil">${ikon('kapat')}</button>
    <div class="kural-saat"><input type="time" data-k="from" value="${esc(r.from || '')}" aria-label="Başlangıç"><span>–</span><input type="time" data-k="to" value="${esc(r.to || '')}" aria-label="Bitiş"></div>
    <div class="gunler">${GUNLER.map(([ad, n]) => `<button type="button" data-g="${n}" aria-pressed="${!r.days || !r.days.length || r.days.includes(n)}">${ad}</button>`).join('')}</div>
  </div>`;
}
function ayarBagla(box, s) {
  const kaydet = () => {
    kaydetSonra('ekran-' + s.id, async () => { Object.assign(s, await api.put('/api/screens/' + s.id, s)); });
    durumGuncelle();
  };
  const kurallar = () => { $('[data-kurallar]', box).innerHTML = (s.schedule || []).map(kuralHtml).join(''); };
  box.oninput = e => {
    const { f, k } = e.target.dataset;
    if (f) {
      s[f] = e.target.value || (f === 'playlistId' ? null : '');
      if (f === 'name') { $('[data-ad]', kok).textContent = s.name; const o = $(`.oge[data-id="${CSS.escape(s.id)}"] b`, kok); if (o) o.textContent = s.name; }
      kaydet();
    } else if (k) { s.schedule[+e.target.closest('[data-kural]').dataset.kural][k] = e.target.value; kaydet(); }
  };
  box.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const grup = b.closest('[data-f]'), kural = b.closest('[data-kural]'), act = b.dataset.act;
    if (grup) {
      const f = grup.dataset.f;
      s[f] = f === 'rotate' ? +b.dataset.v : b.dataset.v;
      $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === b));
      $$(`.oge[data-id="${CSS.escape(s.id)}"] .oge-kare, .ekran-kare`, kok).forEach(x => { x.classList.toggle('dikey', dikeyMi(s)); $('[data-kare]', x)._anahtar = null; });
      kaydet();
    } else if (b.dataset.g != null) {
      const r = s.schedule[+kural.dataset.kural], g = +b.dataset.g;
      let days = r.days && r.days.length ? [...r.days] : [0, 1, 2, 3, 4, 5, 6];
      days = days.includes(g) ? days.filter(x => x !== g) : days.concat(g);
      if (!days.length) return;
      r.days = days.length === 7 ? [] : days;
      b.setAttribute('aria-pressed', days.includes(g));
      kaydet();
    } else if (act === 'kural-ekle') {
      const ilk = store.db.playlists.find(p => p.id !== s.playlistId) || store.db.playlists[0];
      if (!ilk) { bildir('Önce Akışlar\'da bir akış oluşturun', true); return; }
      (s.schedule = s.schedule || []).push({ id: uid(), playlistId: ilk.id, days: [], from: '17:00', to: '23:59' });
      kurallar(); kaydet();
    } else if (act === 'kural-sil') { s.schedule.splice(+kural.dataset.kural, 1); kurallar(); kaydet(); }
    else if (act === 'sil') {
      ikiKez(b, async () => {
        await api.del('/api/screens/' + s.id);
        markOwnWrite();
        store.db.screens = store.db.screens.filter(x => x.id !== s.id);
        bildir('Ekran silindi');
        secili = null; panel = null;
        history.replaceState(null, '', '#/ekranlar');
        yerlestir([]); tamCiz();
      }, 'Ekran silinsin mi? TV yeniden kod gösterir.');
    }
  };
}

// ---------------------------------------------------------------- Komutlar ve tıklamalar
async function komut(screenId, body) {
  try {
    const r = await api.post('/api/screens/' + screenId + '/komut', body);
    if (!r.delivered) bildir('TV şu an bağlı değil', true);
    else if (body.action === 'identify') bildir('Ekranın adı 8 saniye boyunca TV\'de görünür');
    else if (body.action === 'show') bildir('TV\'de gösteriliyor');
    return r;
  } catch (e) { bildir(e.message, true); }
}

async function tikla(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const act = b.dataset.act;
  if (b.closest('[data-gorunum]')) {
    if (b.dataset.v === gorunum) return;
    tercih = b.dataset.v; localStorage.setItem(TERCIH, tercih);
    history.replaceState(null, '', '#/ekranlar');
    panel = null; yerlestir([]); tamCiz();
    const yeni = $(`[data-gorunum] [data-v="${tercih}"]`, kok); if (yeni) yeni.focus({ preventScroll: true });
    return;
  }
  if (b.closest('[data-gun]')) { gun = +b.dataset.v === simdikiGun().gun ? null : +b.dataset.v; planCiz(); $(`[data-gun] [data-v="${b.dataset.v}"]`, kok).focus({ preventScroll: true }); return; }
  if (act === 'ekle') { ekleKod = ''; panelAc('ekle'); return; }
  if (act === 'bagla') { ekleKod = b.dataset.kod; panelAc('ekle'); const ad = $('[data-ekle-form]', kok).ad; ad.focus(); ad.select(); return; }
  if (act === 'kopyala') { kopyala(b.dataset.metin); return; }
  if (act === 'yansit-dur') { yansit.durdur(); return; }
  if (act === 'yansit-baslat') { yansit.baslat([...yansitSec].filter(id => { const d = cihazi(id); return d && d.bagli; })); return; }
  if (act === 'panel-kapat') { panelKapat(); return; }
  if (b.dataset.panel) { panelAc(b.dataset.panel); return; }
  if (b.dataset.ne) {
    gosterilecek = b.dataset.ne;
    $$('[data-ne]', kok).forEach(x => x.setAttribute('aria-pressed', x === b));
    $('[data-act="gonder"]', kok).disabled = false;
    return;
  }
  if (act === 'kodsuz') {
    const form = b.closest('form');
    const s2 = await api.post('/api/screens', { name: form.ad.value.trim() || 'Yeni ekran', orientation: $('[data-yon] [aria-pressed="true"]', form).dataset.v, rotate: 0, playlistId: form.akis.value || null, schedule: [], deviceId: null });
    markOwnWrite();
    store.db.screens.push(s2);
    bildir('Ekran oluşturuldu. Adresi Ayarlar\'da.');
    eklendi(s2);
    return;
  }
  const kart = b.closest('[data-id]'), s = kart ? store.screen(kart.dataset.id) : ekran();
  if (!s) return;
  if (act === 'gonder') {
    const i = gosterilecek.indexOf(':');
    const r = await komut(s.id, { action: 'show', type: gosterilecek.slice(0, i), refId: gosterilecek.slice(i + 1), duration: +$('[data-kac]', kok).value });
    if (r && r.delivered) panelKapat();
    return;
  }
  if (b.dataset.git) { komut(s.id, { action: 'go', itemId: b.dataset.git }); return; }
  if (b.dataset.oyn) {
    const st = (cihazi(s.id) || {}).status;
    komut(s.id, b.dataset.oyn === 'dur' ? { action: st && st.paused ? 'play' : 'pause' } : { action: b.dataset.oyn, by: b.dataset.by });
    return;
  }
  const cmd = b.dataset.cmd;
  if (cmd === 'blackout') {
    const on = b.getAttribute('aria-pressed') !== 'true';
    const r = await komut(s.id, { action: 'blackout', on });
    if (r && r.delivered) b.setAttribute('aria-pressed', on);
  } else if (cmd) komut(s.id, { action: cmd });
}
