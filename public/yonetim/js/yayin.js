// Yayın akışı: içerikler rayda sıralı fişler. Sürükle bırak, süre, geçiş, zamanlama, önizleme.
import { $, $$, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, sure, GUNLER, zamanOzet, GECISLER, ikiKez, kucukGorsel, gorununceCiz, refName, uid } from './ortak.js';

let kok = null;
let secili = null;      // akış id
let seciliFis = null;   // öğe id
let seciciAcik = false;
let seciciSekme = 'board';
let onizleAcik = false;
let onizleYon = 'landscape';

const akis = () => store.playlist(secili);

export function ciz(main, args) {
  kok = main;
  secili = args[0] && store.playlist(args[0]) ? args[0] : (store.playlist(secili) ? secili : (store.db.playlists[0] && store.db.playlists[0].id));
  tamCiz();
}
export function guncelle(yumusak) { if (!yumusak) tamCiz(); else adlariGuncelle(); }

function kaydet() {
  const p = akis();
  if (!p) return;
  kaydetSonra('akis-' + p.id, () => api.put('/api/playlists/' + p.id, p));
  turGuncelle();
}

function tamCiz() {
  const d = store.db;
  const p = akis();
  kok.innerHTML = `
    <div class="bas">
      <h1>Yayın akışı</h1>
      <span class="bosluk"></span>
      <span class="kayit" data-kayit>Kaydedildi</span>
      <button class="btn btn-ana" data-act="yeni">${ikon('arti')}Yeni akış</button>
    </div>
    ${d.playlists.length ? `<div class="parca" role="tablist" aria-label="Akışlar" style="margin-bottom:22px">${d.playlists.map(x => `<button role="tab" aria-pressed="${x.id === secili}" aria-selected="${x.id === secili}" data-akis="${esc(x.id)}">${ikon('ray')}${esc(x.name)}</button>`).join('')}</div>` : ''}
    <div data-govde></div>`;
  kok.onclick = tikla;
  kok.oninput = degisti;
  kok.onchange = degisti;
  if (!p) {
    $('[data-govde]', kok).innerHTML = `<section class="fis bos-durum"><h2>Henüz yayın akışı yok</h2>
      <p>Akış, bir TV'de sırayla dönen içeriklerin listesidir: menü panoları, fotoğraflar, videolar. Bir akışı birden çok TV'de oynatabilirsiniz.</p>
      <button class="btn btn-ana" data-act="yeni">${ikon('arti')}İlk akışı oluştur</button></section>`;
    return;
  }
  govdeCiz();
}

function kullananlar(p) {
  return store.db.screens.filter(s => s.playlistId === p.id || (s.schedule || []).some(r => r.playlistId === p.id));
}

function turSuresi(p) {
  return (p.items || []).filter(i => i.enabled !== false).reduce((n, it) => {
    if (it.duration > 0) return n + it.duration;
    const m = store.media(it.refId);
    return n + ((m && m.duration) || 30);
  }, 0);
}

function govdeCiz() {
  const p = akis();
  const ekranlar = kullananlar(p);
  $('[data-govde]', kok).innerHTML = `
    <section class="fis">
      <div class="fis-bas">
        <input class="kat-ad" data-f="ad" value="${esc(p.name)}" aria-label="Akış adı" style="font-weight:700;font-size:18px;max-width:320px;border-color:transparent;background:transparent">
        <span class="bosluk"></span>
        <span class="mono soluk kucuk" data-tur></span>
        <button class="btn btn-kucuk" data-act="onizle" aria-pressed="${onizleAcik}">${ikon('oynat')}Önizle</button>
      </div>
      <p class="soluk kucuk" style="margin:-6px 0 6px">${ekranlar.length ? 'Oynatan ekranlar: ' + ekranlar.map(s => '<b style="color:var(--murekkep)">' + esc(s.name) + '</b>').join(', ') : 'Bu akış henüz bir ekrana atanmadı. Ekranlar bölümünden seçebilirsiniz.'}</p>
      <div data-onizle-kutu></div>
      <div class="ray-kap" data-ray-kap><div class="ray" data-ray></div></div>
      <p class="soluk kucuk" style="margin-top:6px">${matchMedia('(pointer: coarse)').matches ? 'Sırayı değiştirmek için fişe basılı tutup sürükleyin.' : 'Sırayı değiştirmek için fişleri sürükleyin (klavyede Alt + ← / →). Ayarlamak için fişe tıklayın.'}</p>
      <div data-secici></div>
      <div data-ayrinti></div>
      <div class="silme-alani">
        <p>Akış silinirse onu oynatan ekranlar boş kalır.</p>
        <button class="btn btn-sil btn-kucuk" data-act="akis-sil">${ikon('sil')}Akışı sil</button>
      </div>
    </section>`;
  rayCiz();
  seciciCiz();
  ayrintiCiz();
  onizleCiz();
  turGuncelle();
}

function turGuncelle() {
  const el = $('[data-tur]', kok);
  const p = akis();
  if (el && p) el.textContent = (p.items || []).length + ' içerik · tur ' + sure(turSuresi(p));
}

// Başka yerden (ya da kendi kaydımızdan) gelen değişiklik: sıra aynıysa fişleri yerinde tazele,
// küçük önizlemeleri baştan çizme. Sürükleme sürerken hiç dokunma.
function adlariGuncelle() {
  const p = akis();
  const ray = $('[data-ray]', kok);
  if (!ray || !p) return;
  if (ray.classList.contains('suruklenir')) return;
  const dom = $$('[data-fis]', ray);
  const ayni = dom.length === p.items.length && dom.every((b, i) => b.dataset.fis === p.items[i].id && b.dataset.ref === p.items[i].refId);
  if (!ayni) { rayCiz(); return; }
  dom.forEach((b, i) => {
    const it = p.items[i];
    const ad = $('.bilet-ad', b);
    const yeni = refName(it.type, it.refId);
    if (ad && ad.textContent !== yeni) ad.textContent = yeni;
  });
  turGuncelle();
}

function biletHtml(it, i) {
  const m = it.type !== 'board' ? store.media(it.refId) : null;
  const tur = it.type === 'board' ? 'Pano' : (m && m.type === 'video' ? 'Video' : 'Foto');
  return `<button class="bilet ${it.enabled === false ? 'pasif' : ''}" data-fis="${esc(it.id)}" data-ref="${esc(it.refId)}" aria-pressed="${it.id === seciliFis}">
    <div class="bilet-ust"><span>#${String(i + 1).padStart(2, '0')}</span><span class="bosluk"></span><span>${tur}</span></div>
    <div class="bilet-kare" data-kucuk></div>
    <div class="bilet-ad">${esc(refName(it.type, it.refId))}</div>
    <div class="bilet-alt"><span class="bilet-sure">${it.duration > 0 ? sure(it.duration) : 'video boyu'}</span></div>
    <div class="bilet-alt">${esc((GECISLER.find(g => g[0] === (it.transition || 'fade')) || GECISLER[0])[1])}${it.schedule ? ' · ' + esc(zamanOzet(it.schedule)) : ''}${it.enabled === false ? ' · kapalı' : ''}</div>
  </button>`;
}

function rayCiz() {
  const p = akis();
  const ray = $('[data-ray]', kok);
  if (!ray || !p) return;
  ray.innerHTML = (p.items || []).map(biletHtml).join('') +
    `<button class="bilet bilet-ekle" data-act="secici" aria-expanded="${seciciAcik}">${ikon('arti')}<span>İçerik ekle</span></button>`;
  $$('[data-fis]', ray).forEach(b => {
    const it = p.items.find(x => x.id === b.dataset.fis);
    const box = $('[data-kucuk]', b);
    gorununceCiz(box, () => kucukGorsel(box, it.type === 'board' ? 'board' : 'media', it.refId));
  });
  surukleBagla(ray);
}

function seciciCiz() {
  const box = $('[data-secici]', kok);
  if (!box) return;
  if (!seciciAcik) { box.innerHTML = ''; return; }
  const ogeler = seciciSekme === 'board'
    ? store.db.boards.map(b => ({ type: 'board', id: b.id, name: b.name }))
    : store.db.media.map(m => ({ type: 'media', id: m.id, name: m.name }));
  box.innerHTML = `<div class="secici fis" style="background:var(--kagit-2)">
    <div class="fis-bas"><h3>Akışa ekle</h3>
      <div class="parca" role="group"><button data-sekme="board" aria-pressed="${seciciSekme === 'board'}">${ikon('pano')}Menü panoları</button><button data-sekme="media" aria-pressed="${seciciSekme === 'media'}">${ikon('medya')}Fotoğraf ve video</button></div>
      <span class="bosluk"></span><button class="btn btn-sade btn-ikon btn-kucuk" data-act="secici-kapat" aria-label="Kapat">${ikon('kapat')}</button></div>
    ${ogeler.length ? `<div class="secici-izgara">${ogeler.map(o => `<button class="secici-oge" data-ekle="${o.type}:${esc(o.id)}"><div class="bilet-kare" data-kucuk></div><span>${esc(o.name)}</span></button>`).join('')}</div>`
      : `<p class="bilgi">${seciciSekme === 'board' ? 'Henüz menü panosu yok. <a href="#/panolar">Menü panoları</a> bölümünden oluşturun.' : 'Henüz fotoğraf veya video yüklenmedi. <a href="#/medya">Fotoğraf ve video</a> bölümünden yükleyin.'}</p>`}
  </div>`;
  $$('[data-ekle]', box).forEach(b => {
    const [type, id] = b.dataset.ekle.split(':');
    const k = $('[data-kucuk]', b);
    gorununceCiz(k, () => kucukGorsel(k, type, id));
  });
}

function ayrintiCiz() {
  const box = $('[data-ayrinti]', kok);
  const p = akis();
  const it = p && (p.items || []).find(x => x.id === seciliFis);
  if (!box) return;
  if (!it) { box.innerHTML = ''; return; }
  const i = p.items.indexOf(it);
  const m = it.type !== 'board' ? store.media(it.refId) : null;
  const video = m && m.type === 'video';
  const r = it.schedule;
  box.innerHTML = `<div class="fis-ayrinti fis" style="background:var(--kagit-2)">
    <div class="fis-bas"><span class="fis-no">#${String(i + 1).padStart(2, '0')}</span><h3>${esc(refName(it.type, it.refId))}</h3><span class="bosluk"></span>
      <button class="btn btn-kucuk btn-ikon" data-act="sola" aria-label="Öne al" ${i === 0 ? 'disabled' : ''}>${ikon('sol')}</button>
      <button class="btn btn-kucuk btn-ikon" data-act="saga" aria-label="Geriye al" ${i === p.items.length - 1 ? 'disabled' : ''}>${ikon('sag')}</button>
      <button class="btn btn-sade btn-kucuk btn-ikon" data-act="ayrinti-kapat" aria-label="Kapat">${ikon('kapat')}</button>
    </div>
    <div class="izgara-2">
      <div class="alan"><span>Ekranda kalma süresi</span>
        <div class="satir" style="align-items:center;gap:6px">
          <input type="number" min="3" max="3600" step="1" data-i="duration" value="${it.duration > 0 ? it.duration : ''}" placeholder="${video ? 'Video boyu' : '10'}" style="width:110px;font-family:var(--mono)" aria-label="Saniye">
          <span class="soluk kucuk">saniye</span>
          <div class="parca" role="group" aria-label="Hızlı süre">${[10, 15, 20, 30, 60].map(n => `<button type="button" data-sure="${n}" aria-pressed="${it.duration === n}">${n}</button>`).join('')}${video ? `<button type="button" data-sure="0" aria-pressed="${!(it.duration > 0)}">Video boyu</button>` : ''}</div>
        </div>
      </div>
      <label class="alan"><span>Geçiş</span><select data-i="transition">${GECISLER.map(([v, ad]) => `<option value="${v}" ${(it.transition || 'fade') === v ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>
    </div>
    ${m ? `<div class="izgara-2">
      <div class="alan"><span>Ekrana yerleşim</span>
        <div class="parca" role="group" data-grup="fit"><button type="button" data-v="cover" aria-pressed="${(it.fit || 'cover') === 'cover'}">Ekranı doldur</button><button type="button" data-v="contain" aria-pressed="${it.fit === 'contain'}">Tamamı görünsün</button></div>
      </div>
      ${!video ? `<label class="anahtar" style="align-self:end"><input type="checkbox" data-i="motion" ${it.motion === 'kenburns' ? 'checked' : ''}><i></i>Yavaş yakınlaşma</label>` : '<span></span>'}
    </div>` : ''}
    <div class="alan" style="margin-bottom:14px">
      <label class="anahtar"><input type="checkbox" data-i="zamanli" ${r ? 'checked' : ''}><i></i>Yalnızca belirli gün ve saatlerde göster</label>
      ${r ? `<div class="kural" style="grid-template-columns:auto auto 1fr">
        <input type="time" data-z="from" value="${esc(r.from || '')}" aria-label="Başlangıç">
        <input type="time" data-z="to" value="${esc(r.to || '')}" aria-label="Bitiş">
        <span class="soluk kucuk">${esc(zamanOzet(r))}</span>
        <div class="gunler">${GUNLER.map(([ad, n]) => `<button type="button" data-g="${n}" aria-pressed="${!r.days || !r.days.length || r.days.includes(n)}">${ad}</button>`).join('')}</div>
      </div>` : ''}
    </div>
    <div class="satir" style="align-items:center">
      <label class="anahtar"><input type="checkbox" data-i="enabled" ${it.enabled !== false ? 'checked' : ''}><i></i>Yayında</label>
      <span style="flex:1"></span>
      ${it.type === 'board' ? `<a class="btn btn-kucuk" href="#/panolar/${esc(it.refId)}">${ikon('pano')}Panoyu düzenle</a>` : ''}
    </div>
    <div class="silme-alani"><p>Fiş akıştan kalkar; pano veya dosya silinmez.</p><button class="btn btn-sil btn-kucuk" data-act="fis-sil">${ikon('sil')}Akıştan çıkar</button></div>
  </div>`;
}

function onizleCiz() {
  const box = $('[data-onizle-kutu]', kok);
  if (!box) return;
  if (!onizleAcik) { box.innerHTML = ''; return; }
  const p = akis();
  box.innerHTML = `<div style="margin:6px 0 18px">
    <div class="onizle-ust"><div class="parca" role="group" data-grup="onizle-yon"><button data-v="landscape" aria-pressed="${onizleYon === 'landscape'}">${ikon('yatay')}Yatay</button><button data-v="portrait" aria-pressed="${onizleYon === 'portrait'}">${ikon('dikey')}Dikey</button></div><span class="soluk kucuk">TV'de nasıl döneceğini gösterir, zamanlamalar dahil.</span></div>
    <div class="onizle ${onizleYon === 'portrait' ? 'dikey' : ''}" style="${onizleYon === 'portrait' ? 'max-height:560px' : 'max-width:860px'}"><iframe title="Akış önizlemesi" src="/tv?onizleme=${encodeURIComponent(p.id)}&yon=${onizleYon === 'portrait' ? 'dikey' : 'yatay'}&t=${Date.now()}" style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>
  </div>`;
}

function degisti(e) {
  const p = akis();
  if (!p) return;
  const t = e.target;
  if (t.dataset.f === 'ad') {
    p.name = t.value;
    const tab = $(`[data-akis="${CSS.escape(p.id)}"]`, kok);
    if (tab) tab.lastChild.textContent = p.name || 'Adsız akış';
    kaydet();
    return;
  }
  const it = (p.items || []).find(x => x.id === seciliFis);
  if (!it) return;
  if (t.dataset.i === 'duration') {
    if (e.type !== 'change' && t.value === '') return;
    const v = parseInt(t.value, 10);
    it.duration = v > 0 ? Math.max(3, v) : (store.media(it.refId) && store.media(it.refId).type === 'video' ? 0 : 10);
  } else if (t.dataset.i === 'transition') it.transition = t.value;
  else if (t.dataset.i === 'motion') it.motion = t.checked ? 'kenburns' : null;
  else if (t.dataset.i === 'enabled') it.enabled = t.checked;
  else if (t.dataset.i === 'zamanli') {
    if (e.type !== 'change') return;
    it.schedule = t.checked ? { days: [], from: '08:00', to: '12:00' } : null;
    ayrintiCiz();
  } else if (t.dataset.z) {
    it.schedule[t.dataset.z] = t.value;
  } else return;
  kaydet();
  tekBiletGuncelle(it);
}

function tekBiletGuncelle(it) {
  const p = akis();
  const b = $(`[data-fis="${CSS.escape(it.id)}"]`, kok);
  if (!b) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = biletHtml(it, p.items.indexOf(it));
  const yeni = tmp.firstElementChild;
  const eskiKare = $('[data-kucuk]', b);
  $('[data-kucuk]', yeni).replaceWith(eskiKare);
  b.replaceWith(yeni);
  surukleBagla($('[data-ray]', kok));
}

async function tikla(e) {
  if (suruklendi) { suruklendi = false; return; }
  const b = e.target.closest('button');
  if (!b) return;
  const p = akis();
  if (b.dataset.akis) { secili = b.dataset.akis; seciliFis = null; seciciAcik = false; onizleAcik = false; history.replaceState(null, '', '#/yayin/' + secili); tamCiz(); return; }
  const act = b.dataset.act;
  if (act === 'yeni') {
    const n = await api.post('/api/playlists', { name: 'Yeni akış', items: [] });
    markOwnWrite();
    store.db.playlists.push(n);
    secili = n.id; seciliFis = null; seciciAcik = true;
    history.replaceState(null, '', '#/yayin/' + secili);
    tamCiz();
    const ad = $('[data-f="ad"]', kok); ad.focus(); ad.select();
    return;
  }
  if (!p) return;
  if (b.dataset.fis) {
    seciliFis = seciliFis === b.dataset.fis ? null : b.dataset.fis;
    $$('[data-fis]', kok).forEach(x => x.setAttribute('aria-pressed', x.dataset.fis === seciliFis));
    ayrintiCiz();
    return;
  }
  if (act === 'secici') { seciciAcik = !seciciAcik; seciciCiz(); b.setAttribute('aria-expanded', seciciAcik); if (seciciAcik) $('[data-secici]', kok).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (act === 'secici-kapat') { seciciAcik = false; seciciCiz(); return; }
  if (b.dataset.sekme) { seciciSekme = b.dataset.sekme; seciciCiz(); return; }
  if (b.dataset.ekle) {
    const [type, refId] = b.dataset.ekle.split(':');
    const m = type === 'media' ? store.media(refId) : null;
    const it = { id: uid(), type, refId, duration: m && m.type === 'video' ? 0 : (type === 'board' ? 20 : 10), transition: 'fade', enabled: true, schedule: null };
    p.items = p.items || [];
    p.items.push(it);
    seciliFis = it.id;
    kaydet();
    rayCiz();
    ayrintiCiz();
    bildir(refName(type, refId) + ' eklendi');
    const ray = $('[data-ray-kap]', kok); ray.scrollLeft = ray.scrollWidth;
    return;
  }
  if (act === 'onizle') { onizleAcik = !onizleAcik; b.setAttribute('aria-pressed', onizleAcik); onizleCiz(); return; }
  const grup = b.closest('[data-grup]');
  if (grup) {
    $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === b));
    if (grup.dataset.grup === 'onizle-yon') { onizleYon = b.dataset.v; onizleCiz(); return; }
    const it = p.items.find(x => x.id === seciliFis);
    if (it && grup.dataset.grup === 'fit') { it.fit = b.dataset.v; kaydet(); }
    return;
  }
  const it = p.items.find(x => x.id === seciliFis);
  if (b.dataset.sure != null && it) {
    it.duration = +b.dataset.sure;
    $('[data-i="duration"]', kok).value = it.duration || '';
    $$('[data-sure]', kok).forEach(x => x.setAttribute('aria-pressed', x === b));
    kaydet(); tekBiletGuncelle(it);
    return;
  }
  if (b.dataset.g != null && it && it.schedule) {
    let days = it.schedule.days && it.schedule.days.length ? [...it.schedule.days] : [0, 1, 2, 3, 4, 5, 6];
    const g = +b.dataset.g;
    days = days.includes(g) ? days.filter(x => x !== g) : days.concat(g);
    if (!days.length) return;
    it.schedule.days = days.length === 7 ? [] : days;
    kaydet(); ayrintiCiz(); tekBiletGuncelle(it);
    return;
  }
  if ((act === 'sola' || act === 'saga') && it) {
    const i = p.items.indexOf(it), j = act === 'sola' ? i - 1 : i + 1;
    if (j < 0 || j >= p.items.length) return;
    p.items.splice(i, 1); p.items.splice(j, 0, it);
    kaydet(); rayCiz(); ayrintiCiz();
    return;
  }
  if (act === 'ayrinti-kapat') { seciliFis = null; $$('[data-fis]', kok).forEach(x => x.setAttribute('aria-pressed', false)); ayrintiCiz(); return; }
  if (act === 'fis-sil' && it) {
    p.items = p.items.filter(x => x !== it);
    seciliFis = null;
    kaydet(); rayCiz(); ayrintiCiz();
    bildir('Akıştan çıkarıldı');
    return;
  }
  if (act === 'akis-sil') {
    ikiKez(b, async () => {
      await api.del('/api/playlists/' + p.id);
      markOwnWrite();
      store.db.playlists = store.db.playlists.filter(x => x.id !== p.id);
      secili = store.db.playlists[0] && store.db.playlists[0].id;
      seciliFis = null;
      bildir('Akış silindi');
      history.replaceState(null, '', '#/yayin');
      tamCiz();
    });
  }
}

// ---------------------------------------------------------------- Sürükle bırak
// Fare: 5 px oynatınca başlar. Dokunma: 300 ms basılı tutunca başlar (öncesinde ray kaydırılabilir).
// Fiş parmağa 1:1 yapışır; komşular yeni yerlerine kayar (FLIP, o anki konumdan, yarıda kesilebilir);
// bırakınca hayalet boşluğa süzülür. Klavye: fişe odaklanıp Alt + ← / →.
let suruklendi = false;
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

function anlikX(el) {
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  try { return new DOMMatrixReadOnly(t).m41; } catch { return 0; }
}

// DOM sırasını değiştir, yeri değişen fişleri eski görünür konumlarından yenisine kaydır.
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

function numaralariYenile(ray) {
  $$('[data-fis]', ray).forEach((b, i) => { const n = $('.bilet-ust span', b); if (n) n.textContent = '#' + String(i + 1).padStart(2, '0'); });
}

function siraKaydet(ray) {
  const p = akis();
  const sira = $$('[data-fis]', ray).map(x => x.dataset.fis);
  const yeni = sira.map(id => p.items.find(x => x.id === id)).filter(Boolean);
  if (yeni.map(x => x.id).join() === p.items.map(x => x.id).join()) return;
  p.items = yeni;
  kaydet();
  numaralariYenile(ray);
  ayrintiCiz();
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

  // İmlecin altındaki boşluğu bul: diğer fişlerin orta noktalarına göre
  function yerBul() {
    const fisler = $$('[data-fis]', ray).filter(x => x !== bas.b);
    let once = null;
    for (const f of fisler) {
      const r = f.getBoundingClientRect();
      const orta = r.left - anlikX(f) + r.width / 2;
      if (bas.px < orta) { once = f; break; }
    }
    const hedef = once || $('.bilet-ekle', ray);
    if (bas.b.nextElementSibling === hedef) return;
    kaydirarakDegistir(ray, () => ray.insertBefore(bas.b, hedef));
    numaralariYenile(ray);
    const n = $('.bilet-ust span', bas.kapsul);
    if (n) n.textContent = $('.bilet-ust span', bas.b).textContent;
  }

  // Kenara yaklaşınca ray kendiliğinden kayar; parmak dursa da sürer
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
      if (bas.dokunma) { if (yol > 10) iptal(); return; } // parmak kaydırıyor: rayı kaydırsın
      if (yol < 5) return;
      basla();
    }
    e.preventDefault();
    tasi();
    yerBul();
  });

  // Sürükleme başladıysa sayfa/ray kaymasın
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

  // Klavye: Alt + ← / → odaktaki fişi taşır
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
