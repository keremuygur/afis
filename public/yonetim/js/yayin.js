// Akışlar: solda akışlar, ortada önizleme ve zaman çizelgesi, sağda seçili içeriğin ayarları.
import { $, $$, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, sure, GUNLER, zamanOzet, gecisAdi, gecisSecenekleri, seritCiz, ikiKez, koruyarak, kucukGorsel, gorununceCiz, refName, uid, ogeSuresi, saatYaz } from './ortak.js';

let kok = null;
let secili = null;      // akış id
let seciliFis = null;   // içerik id
let panel = null;       // sağ panel: 'oge' | 'ekle' | 'akis'
let sekme = 'board';
let oynuyor = false;
let izlenen = null; // geliş biçimi denenen içerik: { id, tr }
let izleT = null;
let yukleT = null; // önizlemenin açılmasını bekleyen sayaç
let yon = 'landscape';
let acik = false;       // telefonda: liste mi, akış mı görünüyor

const akis = () => store.playlist(secili);
const dar = () => matchMedia('(max-width: 860px)').matches;

export function ciz(main, args = []) {
  kok = main;
  panel = null; seciliFis = null; oynuyor = false; izlenen = null;
  yerlestir(args);
  tamCiz();
}
export function gez(args) {
  if (!$('.uc', kok)) return false;
  const eski = secili;
  yerlestir(args);
  if (eski !== secili) { panel = null; seciliFis = null; oynuyor = false; izlenen = null; ilkiniSec(); }
  akisiCiz();
  if (dar()) scrollTo(0, 0);
  return true;
}
export function guncelle(yumusak) {
  const f = kok && $('iframe', kok);
  try { f?.contentWindow.afisYenile?.(); } catch { /* sayfa açılamamış */ }
  if (yumusak) adlariGuncelle(); else koruyarak(kok, tamCiz);
}

function yerlestir(args) {
  acik = !!(args[0] && store.playlist(args[0]));
  secili = acik ? args[0] : store.playlist(secili) ? secili : (store.db.playlists[0] || {}).id || null;
}
function ilkiniSec() {
  const p = akis();
  if (!panel && !dar() && p && (p.items || []).length) { seciliFis = p.items[0].id; panel = 'oge'; }
}

function kaydet() {
  const p = akis();
  if (!p) return;
  kaydetSonra('akis-' + p.id, () => api.put('/api/playlists/' + p.id, p));
  ozetYaz();
}

const turSuresi = p => (p.items || []).filter(i => i.enabled !== false).reduce((n, i) => n + ogeSuresi(i), 0);
const ozet = p => (p.items || []).length ? `${p.items.length} içerik, ${sure(turSuresi(p))}` : 'Boş';
const kullananlar = p => store.db.screens.filter(s => s.playlistId === p.id || (s.schedule || []).some(r => r.playlistId === p.id));

// ---------------------------------------------------------------- Çizim
function tamCiz() {
  const n = store.db.playlists.length;
  kok.innerHTML = `
    <div class="uc" data-yer="${acik || !n ? 'sahne' : 'liste'}">
      <aside class="liste">
        <header class="liste-bas"><h1>Akışlar</h1><span class="bosluk"></span>
          <button class="btn btn-ikon" data-act="yeni" aria-label="Yeni akış" title="Yeni akış">${ikon('arti')}</button></header>
        <nav class="liste-govde" aria-label="Akışlar" data-liste></nav>
      </aside>
      <section class="sahne-kap" data-sahne></section>
      <aside class="denetim" data-denetim hidden></aside>
    </div>`;
  kok.onclick = tikla;
  kok.oninput = kok.onchange = degisti;
  kok.onkeydown = e => { if (e.key === 'Escape' && panel) panelKapat(); };
  listeyiCiz();
  ilkiniSec();
  akisiCiz();
}

function listeyiCiz() {
  const box = $('[data-liste]', kok);
  box.innerHTML = store.db.playlists.map(p => `<a class="oge" href="#/yayin/${esc(p.id)}" data-akis="${esc(p.id)}">
    <span class="oge-kare"><span data-kare></span></span><span class="oge-ad"><b>${esc(p.name || 'Adsız akış')}</b><small>${ozet(p)}</small></span></a>`).join('');
  listeyiYenile();
}
// Adlar, süreler ve kapak (ilk içerik) değiştiyse listeyi yerinde tazele
function listeyiYenile() {
  for (const a of $$('[data-akis]', kok)) {
    const p = store.playlist(a.dataset.akis);
    if (!p) continue;
    const ad = $('b', a), alt = $('small', a), k = $('[data-kare]', a), it = (p.items || [])[0];
    if (ad.textContent !== (p.name || 'Adsız akış')) ad.textContent = p.name || 'Adsız akış';
    if (alt.textContent !== ozet(p)) alt.textContent = ozet(p);
    const anahtar = it ? it.type + it.refId + store.db.version : '';
    if (k._anahtar !== anahtar) { k._anahtar = anahtar; if (it) kucukGorsel(k, it.type === 'board' ? 'board' : 'media', it.refId); else k.innerHTML = ''; }
  }
}

function akisiCiz() {
  const p = akis(), box = $('[data-sahne]', kok);
  $('.uc', kok).dataset.yer = acik || !p ? 'sahne' : 'liste';
  $$('[data-akis]', kok).forEach(a => { if (a.dataset.akis === secili) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  if (!p) {
    box.innerHTML = `<div class="bos-durum"><h2>Henüz akış yok</h2>
      <p>Akış, TV'de sırayla dönen pano, fotoğraf ve videolardır. Aynı akışı birden çok TV'de oynatabilirsiniz.</p>
      <button class="btn btn-ana" data-act="yeni">Akış oluştur</button></div>`;
    panel = null; denetimCiz();
    return;
  }
  const ekranlar = kullananlar(p);
  box.innerHTML = `
    <header class="ust">
      <a class="btn btn-sade btn-ikon geri" href="#/yayin" aria-label="Akış listesi">${ikon('sol')}</a>
      <input class="baslik-ad" data-f="ad" value="${esc(p.name)}" aria-label="Akışın adı" maxlength="60" autocomplete="off">
      <span class="kayit" data-kayit>Kaydedildi</span>
      <span class="bosluk"></span>
      <div class="ust-eylem">
        <button class="btn" data-panel="akis" aria-expanded="false">Ayarlar</button>
        <button class="btn btn-ana" data-panel="ekle" aria-expanded="false">İçerik ekle</button>
      </div>
    </header>
    <div class="sahne"><div class="ekran-kare ${yon === 'portrait' ? 'dikey' : ''}" data-ekran></div></div>
    <div class="oynatma">
      <button type="button" class="tus tus-ana" data-act="oynat"></button>
      <span class="oynat-yazi" data-oynat-yazi></span><span class="bosluk"></span>
      <div class="parca" role="group" aria-label="Önizleme yönü" data-yon><button type="button" data-v="landscape" aria-pressed="${yon === 'landscape'}">${ikon('yatay')}Yatay</button><button type="button" data-v="portrait" aria-pressed="${yon === 'portrait'}">${ikon('dikey')}Dikey</button></div>
    </div>
    <section class="zc" aria-label="Zaman çizelgesi">
      <div class="zc-bas"><b data-ozet></b><span>${ekranlar.length ? ekranlar.map(s => `<a href="#/ekranlar/${esc(s.id)}">${esc(s.name)}</a>`).join(', ') + (ekranlar.length > 1 ? ' ekranlarında' : ' ekranında') : 'Hiçbir ekranda oynamıyor'}</span>
        <span class="bosluk"></span><span class="ipucu">${matchMedia('(pointer: coarse)').matches ? 'Sıralamak için basılı tutup sürükleyin' : 'Sıralamak için sürükleyin'}</span></div>
      <div class="klipler" data-ray-kap><div class="klip-dizi" data-ray></div></div>
    </section>`;
  rayCiz();
  ekranCiz();
  denetimCiz();
  ozetYaz();
}

function ozetYaz() {
  const el = $('[data-ozet]', kok), p = akis();
  if (!el || !p) return;
  el.textContent = ozet(p);
  anlariYenile($('[data-ray]', kok));
  listeyiYenile();
}

const baglanti = ne => window.dispatchEvent(new CustomEvent('afis-baglanti', { detail: ne }));

// Önizleme ilk görüntüyü verince hazir() çağrılır. Açılamazsa boş ekran yerine nedeni yazılır.
function acilmayiBekle(yer, hazir) {
  const f = $('iframe', yer), basla = Date.now();
  baglanti('birak');
  const bitir = () => { clearInterval(yukleT); yukleT = null; baglanti('al'); };
  yukleT = setInterval(() => {
    if (!f.isConnected) { bitir(); return; }
    let var_ = false, ulasilmadi = false;
    try { var_ = !!f.contentDocument.querySelector('.katman'); } catch { ulasilmadi = true; }
    if (var_) { bitir(); hazir(); return; }
    if (!ulasilmadi && Date.now() - basla < 6000) return;
    bitir();
    yer.innerHTML = `<div class="kare-hata" role="alert"><p>${ulasilmadi
      ? 'Sunucuya ulaşılamıyor. Afiş\'in çalıştığı bilgisayarda sunucuyu başlatın.'
      : 'Önizleme açılamadı. Bu tarayıcıda açık TV sekmeleri varsa birkaçını kapatın.'}</p><button type="button" class="btn" data-act="onizle-yeniden">Yeniden dene</button></div>`;
  }, 100);
}

// Seçili içerik durağan; oynatınca TV sayfasının kendisi
function ekranCiz() {
  const box = $('[data-ekran]', kok), p = akis();
  if (!box) return;
  box.className = 'ekran-kare' + (yon === 'portrait' ? ' dikey' : '');
  const dugme = $('[data-act="oynat"]', kok), yazi = $('[data-oynat-yazi]', kok);
  dugme.innerHTML = ikon(oynuyor ? 'dondur2' : 'oynat');
  dugme.setAttribute('aria-label', oynuyor ? 'Önizlemeyi bitir' : 'Akışı önizle');
  dugme.disabled = !(p.items || []).length;
  yazi.textContent = oynuyor ? 'TV\'deki gibi oynuyor' : 'Akışı önizle';
  clearTimeout(izleT);
  if (yukleT) { clearInterval(yukleT); yukleT = null; baglanti('al'); }
  const mini = $('[data-gecis-kare]', kok);
  if (mini) { mini.hidden = true; mini.innerHTML = ''; }
  if (oynuyor || izlenen) {
    const gecis = izlenen ? `&gecis=${encodeURIComponent(izlenen.id)}&tr=${encodeURIComponent(izlenen.tr)}` : '';
    // Ayarlar paneli sahnenin üstündeyse (dar pencere, telefon) geçiş denemesi panelin içinde oynar
    const yer = izlenen && mini && getComputedStyle(mini.closest('.denetim')).position === 'fixed' ? mini : box;
    yer.innerHTML = `<iframe title="${izlenen ? 'Geçiş önizlemesi' : 'Akış önizlemesi'}" src="/tv?onizleme=${encodeURIComponent(p.id)}&yon=${yon === 'portrait' ? 'dikey' : 'yatay'}${gecis}&t=${Date.now()}"></iframe>`;
    // Geçiş bitince TV sayfası kapanır, yerine aynı içeriğin durağan hali gelir
    // Süre, tıklamayla değil ilk görüntüyle başlar
    acilmayiBekle(yer, () => { if (izlenen) izleT = setTimeout(() => { izlenen = null; ekranCiz(); }, 7000); });
    if (yer === box) return;
    mini.className = 'gecis-kare' + (yon === 'portrait' ? ' dikey' : '');
    mini.hidden = false;
    mini.scrollIntoView({ block: 'nearest' });
  }
  const it = (p.items || []).find(x => x.id === seciliFis) || (p.items || [])[0];
  box.innerHTML = '<div data-kare></div>' + (it ? '' : '<p class="kare-not">Akış boş</p>');
  if (it) kucukGorsel(box.firstElementChild, it.type === 'board' ? 'board' : 'media', it.refId, yon);
}

// Başka yerden (ya da kendi kaydımızdan) gelen değişiklik: sıra aynıysa kesitleri yerinde tazele,
// küçük önizlemeleri baştan çizme. Sürükleme sürerken hiç dokunma.
function adlariGuncelle() {
  const p = akis(), ray = $('[data-ray]', kok);
  listeyiYenile();
  if (!ray || !p || ray.classList.contains('suruklenir')) return;
  const dom = $$('[data-fis]', ray), items = p.items || [];
  if (dom.length !== items.length || !dom.every((b, i) => b.dataset.fis === items[i].id && b.dataset.ref === items[i].refId)) { rayCiz(); return; }
  dom.forEach((b, i) => {
    const ad = $('.klip-ad b', b), yeni = refName(items[i].type, items[i].refId);
    if (ad.textContent !== yeni) ad.textContent = yeni;
  });
  ozetYaz();
}

function klipHtml(it) {
  const u = ogeSuresi(it);
  const notlar = [it.enabled === false ? 'Kapalı' : gecisAdi(it.transition), it.schedule ? zamanOzet(it.schedule) : ''].filter(Boolean);
  return `<button type="button" class="klip${it.enabled === false ? ' pasif' : ''}" data-fis="${esc(it.id)}" data-ref="${esc(it.refId)}" aria-pressed="${it.id === seciliFis && panel === 'oge'}" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight" style="--u:${u}">
    <span class="klip-an"></span><span class="klip-kare"><span data-kucuk></span></span>
    <span class="klip-ad"><b>${esc(refName(it.type, it.refId))}</b><small>${sure(u)}</small></span>
    <span class="klip-not">${esc(notlar.join(', '))}</span></button>`;
}

function rayCiz() {
  const p = akis(), ray = $('[data-ray]', kok);
  if (!ray || !p) return;
  ray.innerHTML = (p.items || []).map(klipHtml).join('') + `<button type="button" class="klip-ekle" data-panel="ekle" aria-label="İçerik ekle">${ikon('arti')}</button>`;
  $$('[data-fis]', ray).forEach(b => {
    const it = p.items.find(x => x.id === b.dataset.fis), box = $('[data-kucuk]', b);
    gorununceCiz(box, () => seritCiz(box, it.type === 'board' ? 'board' : 'media', it.refId));
  });
  anlariYenile(ray);
  surukleBagla(ray);
}

function klipYenile(it) {
  const b = $(`[data-fis="${CSS.escape(it.id)}"]`, kok);
  if (!b) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = klipHtml(it);
  const yeni = tmp.firstElementChild;
  // Çizili kareler kopyalarıyla birlikte taşınır; kesitin boyu değişirse kare sayısını seritGozcu uyarlar
  $('.klip-kare', yeni).replaceWith($('.klip-kare', b));
  b.replaceWith(yeni);
  anlariYenile($('[data-ray]', kok));
}

// ---------------------------------------------------------------- Sağ panel
function panelAc(ad) { panel = ad; denetimCiz(); }
function panelKapat() { panel = null; seciliFis = null; denetimCiz(); }

function denetimCiz() {
  const box = $('[data-denetim]', kok), p = akis();
  const it = p && (p.items || []).find(x => x.id === seciliFis);
  if (panel === 'oge' && !it) panel = null;
  if (!p) panel = null;
  $('.uc', kok).classList.toggle('denetimli', !!panel);
  $$('[data-fis]', kok).forEach(x => x.setAttribute('aria-pressed', panel === 'oge' && x.dataset.fis === seciliFis));
  $$('[data-panel]', kok).forEach(b => b.setAttribute('aria-expanded', b.dataset.panel === panel));
  box.hidden = !panel;
  if (!panel) { box.innerHTML = ''; return; }
  const kayma = $('.denetim-govde', box), y = kayma && box.dataset.ad === panel + seciliFis ? kayma.scrollTop : 0;
  box.dataset.ad = panel + seciliFis;
  const baslik = panel === 'oge' ? refName(it.type, it.refId) : panel === 'ekle' ? 'İçerik ekle' : 'Akış ayarları';
  box.setAttribute('aria-label', baslik);
  box.innerHTML = `<header class="denetim-bas"><h2>${esc(baslik)}</h2><span class="bosluk"></span><button type="button" class="btn btn-sade btn-ikon" data-act="panel-kapat" aria-label="Kapat">${ikon('kapat')}</button></header>
    <div class="denetim-govde">${panel === 'oge' ? ogeFormu(p, it) : panel === 'ekle' ? ekleFormu() : akisFormu(p)}</div>`;
  $('.denetim-govde', box).scrollTop = y;
  $$('[data-ekle]', box).forEach(b => {
    const i = b.dataset.ekle.indexOf(':'), k = $('.kutu-kare > span', b);
    gorununceCiz(k, () => kucukGorsel(k, b.dataset.ekle.slice(0, i), b.dataset.ekle.slice(i + 1)));
  });
}

function ekleFormu() {
  const pano = sekme === 'board', list = pano ? store.db.boards : store.db.media.filter(m => m.id !== store.db.settings.logoId);
  return `<section class="bolum"><div class="parca dolu" role="group" aria-label="Tür"><button type="button" data-sekme="board" aria-pressed="${pano}">Panolar</button><button type="button" data-sekme="media" aria-pressed="${!pano}">Medya</button></div>
    ${list.length ? `<div class="kutular">${list.map(o => `<button type="button" class="kutu" data-ekle="${pano ? 'board' : 'media'}:${esc(o.id)}"><span class="kutu-kare"><span></span></span><b>${esc(o.name)}</b></button>`).join('')}</div>`
      : `<p class="soluk">${pano ? 'Henüz pano yok. <a href="#/panolar">Panolar</a>\'da oluşturun.' : 'Henüz fotoğraf ya da video yok. <a href="#/medya">Medya</a>\'da yükleyin.'}</p>`}</section>`;
}

function akisFormu(p) {
  const e = kullananlar(p);
  return `<section class="bolum"><h3>Oynadığı ekranlar</h3>
      ${e.length ? `<ul class="baglar">${e.map(s => `<li><a href="#/ekranlar/${esc(s.id)}/ayar">${esc(s.name)}${ikon('sag')}</a></li>`).join('')}</ul>` : '<p class="soluk">Bir ekranın ayarlarından bu akışı seçince TV\'de oynamaya başlar.</p>'}</section>
    <section class="bolum"><button type="button" class="btn btn-sil" data-act="akis-sil">Akışı sil</button></section>`;
}

function ogeFormu(p, it) {
  const i = p.items.indexOf(it), m = it.type !== 'board' ? store.media(it.refId) : null, video = m && m.type === 'video', r = it.schedule;
  return `
    <section class="bolum">
      <div class="alan"><span>Ekranda kalma süresi</span>
        <div class="sureli"><label class="birimli"><input type="number" inputmode="numeric" min="3" max="3600" step="1" data-i="duration" value="${it.duration > 0 ? it.duration : ''}" placeholder="${video ? Math.round(ogeSuresi(it)) : '10'}" aria-label="Saniye"><i>sn</i></label>
        <div class="parca dolu" role="group" aria-label="Hızlı süre">${[10, 15, 20, 30, 60].map(n => `<button type="button" data-sure="${n}" aria-pressed="${it.duration === n}">${n}</button>`).join('')}</div></div>
        ${video ? `<label class="anahtar"><input type="checkbox" data-i="boy" ${it.duration > 0 ? '' : 'checked'}><i></i>Video bitene kadar</label>` : ''}</div>
      <div class="alan"><span id="gecis-ad">Geliş biçimi</span>
        <div class="sec-izle"><select data-i="transition" aria-labelledby="gecis-ad">${gecisSecenekleri(it.transition)}</select><button type="button" class="btn" data-act="gecis-izle">${ikon('oynat')}İzle</button></div>
        <div class="gecis-kare" data-gecis-kare hidden></div>
        <small>Önceki içerikten buna geçişi yukarıda gösterir.</small></div>
      ${m ? `<div class="alan"><span>Yerleşim</span><div class="parca dolu" role="group" data-grup="fit"><button type="button" data-v="cover" aria-pressed="${(it.fit || 'cover') === 'cover'}">Ekranı doldur</button><button type="button" data-v="contain" aria-pressed="${it.fit === 'contain'}">Tamamını göster</button></div></div>` : ''}
      ${m && !video ? `<label class="anahtar"><input type="checkbox" data-i="motion" ${it.motion === 'kenburns' ? 'checked' : ''}><i></i>Yavaşça yakınlaş</label>` : ''}
    </section>
    <section class="bolum">
      <label class="anahtar"><input type="checkbox" data-i="enabled" ${it.enabled !== false ? 'checked' : ''}><i></i>Akışta göster</label>
      <label class="anahtar"><input type="checkbox" data-i="zamanli" ${r ? 'checked' : ''}><i></i>Yalnızca belli saatlerde</label>
      ${r ? `<div class="kural"><div class="kural-saat"><input type="time" data-z="from" value="${esc(r.from || '')}" aria-label="Başlangıç"><span>–</span><input type="time" data-z="to" value="${esc(r.to || '')}" aria-label="Bitiş"></div>
        <div class="gunler">${GUNLER.map(([ad, n]) => `<button type="button" data-g="${n}" aria-pressed="${!r.days || !r.days.length || r.days.includes(n)}">${ad}</button>`).join('')}</div></div>` : ''}
    </section>
    <section class="bolum">
      <div class="alan"><span>Sıra</span><div class="ikili"><button type="button" class="btn" data-act="sola" ${i === 0 ? 'disabled' : ''}>${ikon('sol')}Öne al</button><button type="button" class="btn" data-act="saga" ${i === p.items.length - 1 ? 'disabled' : ''}>Sona al${ikon('sag')}</button></div></div>
      ${it.type === 'board' ? `<a class="btn" href="#/panolar/${esc(it.refId)}">Panoyu düzenle</a>` : m ? `<a class="btn" href="#/medya/duzenle/${encodeURIComponent(m.id)}">Dosyayı düzenle</a>` : ''}
      <button type="button" class="btn btn-sil" data-act="fis-sil">Akıştan çıkar</button>
    </section>`;
}

// Seçili içeriğin geliş biçimini dener: önceki içerik bir an görünür, sonra bu içerik seçilen biçimle gelir.
// Kaydı beklemez; denenen biçim adrese yazılır.
function gecisIzle() {
  const it = (akis().items || []).find(x => x.id === seciliFis);
  if (!it) return;
  oynuyor = false;
  izlenen = { id: it.id, tr: it.transition || 'fade' };
  ekranCiz();
}

// ---------------------------------------------------------------- Değişiklikler
function degisti(e) {
  const p = akis(), t = e.target;
  if (!p) return;
  if (t.dataset.f === 'ad') { if (p.name !== t.value) { p.name = t.value; kaydet(); } return; }
  const it = (p.items || []).find(x => x.id === seciliFis);
  if (!it || !t.dataset.i && !t.dataset.z) return;
  const alan = t.dataset.i, kutu = t.type === 'checkbox';
  if (kutu && e.type !== 'change') return;
  if (alan === 'duration') {
    if (e.type !== 'change' && t.value === '') return;
    const v = parseInt(t.value, 10), video = store.media(it.refId) && store.media(it.refId).type === 'video';
    it.duration = v > 0 ? Math.max(3, v) : video ? 0 : 10;
    if (e.type === 'change') t.value = it.duration || '';
    $$('[data-sure]', kok).forEach(x => x.setAttribute('aria-pressed', +x.dataset.sure === it.duration));
    const boy = $('[data-i="boy"]', kok); if (boy) boy.checked = !it.duration;
  } else if (alan === 'boy') { it.duration = t.checked ? 0 : Math.max(3, Math.round(ogeSuresi(it))); denetimCiz(); }
  else if (alan === 'transition') { it.transition = t.value; gecisIzle(); }
  else if (alan === 'motion') it.motion = t.checked ? 'kenburns' : null;
  else if (alan === 'enabled') it.enabled = t.checked;
  else if (alan === 'zamanli') { it.schedule = t.checked ? { days: [], from: '08:00', to: '12:00' } : null; denetimCiz(); }
  else if (t.dataset.z) it.schedule[t.dataset.z] = t.value;
  kaydet();
  klipYenile(it);
}

async function tikla(e) {
  if (suruklendi) { suruklendi = false; return; }
  const b = e.target.closest('button');
  if (!b) return;
  const p = akis(), act = b.dataset.act;
  if (act === 'yeni') {
    const n = await api.post('/api/playlists', { name: 'Yeni akış', items: [] });
    markOwnWrite();
    store.db.playlists.push(n);
    secili = n.id; acik = true; seciliFis = null; oynuyor = false; izlenen = null; panel = dar() ? null : 'ekle';
    history.replaceState(null, '', '#/yayin/' + n.id);
    listeyiCiz(); akisiCiz();
    const ad = $('[data-f="ad"]', kok); ad.focus(); ad.select();
    return;
  }
  if (!p) return;
  if (b.dataset.fis) {
    const ayni = panel === 'oge' && seciliFis === b.dataset.fis;
    seciliFis = b.dataset.fis; panel = ayni && dar() ? null : 'oge'; oynuyor = false; izlenen = null;
    denetimCiz(); ekranCiz();
    return;
  }
  if (b.dataset.panel) { if (panel === b.dataset.panel) panelKapat(); else panelAc(b.dataset.panel); return; }
  if (act === 'panel-kapat') { panelKapat(); return; }
  if (act === 'oynat') { oynuyor = !oynuyor; izlenen = null; ekranCiz(); return; }
  if (act === 'gecis-izle') { gecisIzle(); return; }
  if (act === 'onizle-yeniden') { ekranCiz(); return; }
  if (b.closest('[data-yon]')) {
    yon = b.dataset.v;
    $$('[data-yon] button', kok).forEach(x => x.setAttribute('aria-pressed', x === b));
    ekranCiz();
    return;
  }
  if (b.dataset.sekme) { sekme = b.dataset.sekme; denetimCiz(); return; }
  if (b.dataset.ekle) {
    const i = b.dataset.ekle.indexOf(':'), type = b.dataset.ekle.slice(0, i), refId = b.dataset.ekle.slice(i + 1);
    const m = type === 'media' ? store.media(refId) : null;
    (p.items = p.items || []).push({ id: uid(), type, refId, duration: m && m.type === 'video' ? 0 : (type === 'board' ? 20 : 10), transition: 'fade', enabled: true, schedule: null });
    kaydet(); rayCiz(); ozetYaz();
    if (p.items.length === 1) ekranCiz();
    bildir(refName(type, refId) + ' eklendi');
    const kap = $('[data-ray-kap]', kok); kap.scrollTo({ left: kap.scrollWidth, behavior: 'smooth' });
    return;
  }
  const it = (p.items || []).find(x => x.id === seciliFis);
  const grup = b.closest('[data-grup]');
  if (grup && it) {
    $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === b));
    it.fit = b.dataset.v; kaydet();
    return;
  }
  if (b.dataset.sure != null && it) {
    it.duration = +b.dataset.sure;
    $('[data-i="duration"]', kok).value = it.duration;
    const boy = $('[data-i="boy"]', kok); if (boy) boy.checked = false;
    $$('[data-sure]', kok).forEach(x => x.setAttribute('aria-pressed', x === b));
    kaydet(); klipYenile(it);
    return;
  }
  if (b.dataset.g != null && it && it.schedule) {
    let days = it.schedule.days && it.schedule.days.length ? [...it.schedule.days] : [0, 1, 2, 3, 4, 5, 6];
    const g = +b.dataset.g;
    days = days.includes(g) ? days.filter(x => x !== g) : days.concat(g);
    if (!days.length) return;
    it.schedule.days = days.length === 7 ? [] : days;
    b.setAttribute('aria-pressed', days.includes(g));
    kaydet(); klipYenile(it);
    return;
  }
  if ((act === 'sola' || act === 'saga') && it) {
    const i = p.items.indexOf(it), j = act === 'sola' ? i - 1 : i + 1;
    if (j < 0 || j >= p.items.length) return;
    p.items.splice(i, 1); p.items.splice(j, 0, it);
    kaydet(); rayCiz(); denetimCiz(); ozetYaz();
    const d = $(`[data-act="${act}"]`, kok); if (d && !d.disabled) d.focus();
    return;
  }
  if (act === 'fis-sil' && it) {
    const i = p.items.indexOf(it);
    p.items = p.items.filter(x => x !== it);
    seciliFis = (p.items[i] || p.items[i - 1] || {}).id || null;
    panel = seciliFis && !dar() ? 'oge' : null;
    kaydet(); rayCiz(); denetimCiz(); ekranCiz(); ozetYaz();
    bildir('Akıştan çıkarıldı');
    return;
  }
  if (act === 'akis-sil') {
    const e2 = kullananlar(p);
    ikiKez(b, async () => {
      await api.del('/api/playlists/' + p.id);
      markOwnWrite();
      store.db.playlists = store.db.playlists.filter(x => x.id !== p.id);
      secili = (store.db.playlists[0] || {}).id || null;
      seciliFis = null; panel = null; acik = false; oynuyor = false; izlenen = null;
      bildir('Akış silindi');
      history.replaceState(null, '', '#/yayin');
      tamCiz();
    }, e2.length ? 'Akış silinsin mi? ' + e2.map(s => s.name).join(', ') + ' boş kalır.' : 'Akış silinsin mi?');
  }
}

// ---------------------------------------------------------------- Sürükle bırak
// Fare: 5 px oynatınca başlar. Dokunma: 300 ms basılı tutunca başlar (öncesinde şerit kaydırılabilir).
// Kesit parmağa 1:1 yapışır; komşular yeni yerlerine kayar (FLIP, o anki konumdan, yarıda kesilebilir);
// bırakınca hayalet boşluğa süzülür. Klavye: kesite odaklanıp Alt + ← / →.
let suruklendi = false;
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

function anlikX(el) {
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  try { return new DOMMatrixReadOnly(t).m41; } catch { return 0; }
}

// DOM sırasını değiştir, yeri değişen kesitleri eski görünür konumlarından yenisine kaydır.
function kaydirarakDegistir(ray, degistir) {
  const els = [...ray.children];
  const once = new Map(els.map(el => [el, { x: anlikX(el), l: el.offsetLeft }]));
  degistir();
  if (AZ_HAREKET.matches) return;
  for (const el of els) {
    const o = once.get(el);
    const fark = el.offsetLeft - o.l;
    if (!fark) continue;
    el.style.transition = 'none';
    el.style.transform = `translate3d(${o.x - fark}px,0,0)`;
    void el.offsetWidth;
    el.style.transition = `transform 240ms ${EASE}`;
    el.style.transform = '';
    clearTimeout(el._flipT);
    el._flipT = setTimeout(() => { el.style.transition = ''; }, 260);
  }
}

// Her kesitin başladığı an, önündekilerin süresine bağlı
function anlariYenile(ray) {
  const p = akis();
  let t = 0;
  for (const b of $$('[data-fis]', ray)) {
    const it = p.items.find(x => x.id === b.dataset.fis), an = $('.klip-an', b), yazi = saatYaz(t);
    if (an.textContent !== yazi) an.textContent = yazi;
    if (it && it.enabled !== false) t += ogeSuresi(it);
  }
}

function siraKaydet(ray) {
  const p = akis();
  const sira = $$('[data-fis]', ray).map(x => x.dataset.fis);
  const yeni = sira.map(id => p.items.find(x => x.id === id)).filter(Boolean);
  if (yeni.map(x => x.id).join() === p.items.map(x => x.id).join()) return;
  p.items = yeni;
  kaydet();
  anlariYenile(ray);
  denetimCiz(); // Öne al / Sona al düğmeleri
}

function surukleBagla(ray) {
  if (!ray || ray._bagli) return;
  ray._bagli = true;
  const kap = ray.parentElement;
  let bas = null;

  ray.addEventListener('pointerdown', e => {
    if (bas) return; // ikinci parmak sürüklemeyi bozmasın
    const b = e.target.closest('[data-fis]');
    if (!b || e.button > 0) return;
    const r = b.getBoundingClientRect();
    bas = { b, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId, aktif: false, dokunma: e.pointerType !== 'mouse' };
    if (bas.dokunma) {
      b.classList.add('basili');
      bas.bekle = setTimeout(() => { if (bas && !bas.aktif) basla(); }, 300);
    }
  });

  function basla() {
    bas.aktif = true;
    const b = bas.b;
    b.classList.remove('basili');
    const r = b.getBoundingClientRect();
    const kapsul = document.createElement('div');
    kapsul.className = 'hayalet-kap';
    kapsul.style.left = r.left + 'px';
    kapsul.style.top = r.top + 'px';
    kapsul.style.width = r.width + 'px';
    const h = b.cloneNode(true);
    h.removeAttribute('data-fis');
    h.style.transform = h.style.transition = '';
    kapsul.appendChild(h);
    document.body.appendChild(kapsul);
    bas.kapsul = kapsul;
    bas.ox = r.left; bas.oy = r.top;
    tasi();
    requestAnimationFrame(() => kapsul.classList.add('kalkik'));
    b.classList.add('suruklen');
    ray.classList.add('suruklenir');
    document.body.classList.add('suruklenir');
    try { ray.setPointerCapture(bas.id); } catch { /* */ }
    if (navigator.vibrate && bas.dokunma) navigator.vibrate(8);
    kenarDongu();
  }

  function tasi() {
    bas.kapsul.style.transform = `translate3d(${bas.px - bas.dx - bas.ox}px,${bas.py - bas.dy - bas.oy}px,0)`;
  }

  // İmlecin altındaki boşluğu bul: diğer kesitlerin orta noktalarına göre
  function yerBul() {
    const ogeler = $$('[data-fis]', ray).filter(x => x !== bas.b);
    let once = null;
    for (const f of ogeler) {
      const r = f.getBoundingClientRect();
      const orta = r.left - anlikX(f) + r.width / 2;
      if (bas.px < orta) { once = f; break; }
    }
    const hedef = once || $('.klip-ekle', ray);
    if (bas.b.nextElementSibling === hedef) return;
    kaydirarakDegistir(ray, () => ray.insertBefore(bas.b, hedef));
    anlariYenile(ray);
    $('.klip-an', bas.kapsul).textContent = $('.klip-an', bas.b).textContent;
  }

  // Kenara yaklaşınca şerit kendiliğinden kayar; parmak dursa da sürer
  function kenarDongu() {
    if (!bas || !bas.aktif) return;
    const kr = kap.getBoundingClientRect();
    const alan = 80;
    let hiz = 0;
    if (bas.px < kr.left + alan) hiz = -((kr.left + alan - bas.px) / alan) * 16;
    else if (bas.px > kr.right - alan) hiz = ((bas.px - (kr.right - alan)) / alan) * 16;
    if (hiz) {
      const once = kap.scrollLeft;
      kap.scrollLeft += Math.max(-16, Math.min(16, hiz));
      if (kap.scrollLeft !== once) yerBul();
    }
    bas.dongu = requestAnimationFrame(kenarDongu);
  }

  ray.addEventListener('pointermove', e => {
    if (!bas || e.pointerId !== bas.id) return;
    bas.px = e.clientX; bas.py = e.clientY;
    if (!bas.aktif) {
      const yol = Math.hypot(e.clientX - bas.x, e.clientY - bas.y);
      if (bas.dokunma) { if (yol > 10) iptal(); return; } // parmak kaydırıyor: şeridi kaydırsın
      if (yol < 5) return;
      basla();
    }
    e.preventDefault();
    tasi();
    yerBul();
  });

  // Sürükleme başladıysa sayfa/şerit kaymasın
  ray.addEventListener('touchmove', e => { if (bas && bas.aktif) e.preventDefault(); }, { passive: false });

  function iptal() {
    if (!bas) return;
    clearTimeout(bas.bekle);
    bas.b.classList.remove('basili');
    bas = null;
  }

  const bitir = e => {
    if (!bas || (e && e.pointerId !== bas.id)) return;
    if (!bas.aktif) { iptal(); return; }
    const { b, kapsul } = bas;
    cancelAnimationFrame(bas.dongu);
    try { ray.releasePointerCapture(bas.id); } catch { /* */ }
    suruklendi = true;
    setTimeout(() => { suruklendi = false; }, 60);
    // Hayalet, boşluğun son yerine süzülür
    b.style.transition = 'none';
    b.style.transform = '';
    const r = b.getBoundingClientRect();
    const sur = AZ_HAREKET.matches ? 0 : 220;
    kapsul.style.transition = `transform ${sur}ms ${EASE}`;
    kapsul.style.transform = `translate3d(${r.left - bas.ox}px,${r.top - bas.oy}px,0)`;
    kapsul.classList.remove('kalkik');
    setTimeout(() => {
      kapsul.remove();
      b.classList.remove('suruklen');
      b.style.transition = '';
    }, sur + 20);
    ray.classList.remove('suruklenir');
    document.body.classList.remove('suruklenir');
    bas = null;
    siraKaydet(ray);
  };
  ray.addEventListener('pointerup', bitir);
  ray.addEventListener('pointercancel', bitir);
  ray.addEventListener('lostpointercapture', bitir);
  ray.addEventListener('contextmenu', e => { if (bas) e.preventDefault(); });

  // Klavye: Alt + ← / → odaktaki kesiti taşır
  ray.addEventListener('keydown', e => {
    if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    const b = e.target.closest('[data-fis]');
    if (!b) return;
    e.preventDefault();
    const hedef = e.key === 'ArrowLeft' ? b.previousElementSibling : b.nextElementSibling && b.nextElementSibling.nextElementSibling;
    if (e.key === 'ArrowLeft' && !hedef) return;
    if (e.key === 'ArrowRight' && !b.nextElementSibling?.dataset.fis) return;
    kaydirarakDegistir(ray, () => ray.insertBefore(b, hedef));
    b.focus();
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    siraKaydet(ray);
  });
}
