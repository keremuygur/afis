// Marka: işletme bilgisi, logo (arka plan kaldırma), özel paletler.
import { $, $$, P, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, ikiKez, uid, panoCiz } from './ortak.js';
import { paletSerit } from './panolar.js';
import * as L from './logo.js';

let kok = null;
let arac = null;        // logo aracı durumu
let paletDuzen = null;  // düzenlenen palet

const ayar = () => store.db.settings;

export function ciz(main) { kok = main; tamCiz(); }
export function guncelle(yumusak) { if (!yumusak && !arac && !paletDuzen) tamCiz(); }
export function kapat() { arac = null; paletDuzen = null; }

function ayarKaydet(parca) {
  Object.assign(ayar(), parca);
  kaydetSonra('ayarlar', () => api.put('/api/settings', ayar()));
}

function tamCiz() {
  const s = ayar();
  const logo = s.logoId && store.media(s.logoId);
  const ozel = s.customPalettes || [];
  kok.innerHTML = `<div class="sayfa sayfa-dar">
    <header class="ust"><h1>Marka</h1><span class="kayit" data-kayit>Kaydedildi</span></header>
    <section class="ayar"><header><h2>İşletme</h2></header><div>
      <label class="alan"><span>İşletme adı</span><input data-s="businessName" value="${esc(s.businessName || '')}"><small>Logo yoksa panolarda bu ad yazılır.</small></label>
      <label class="alan"><span>Panoların altındaki yazı</span><input data-s="tagline" value="${esc(s.tagline || '')}" placeholder="Fiyatlarımıza KDV dahildir."></label>
      <div class="alan"><span>Para birimi</span><div class="para">
        <input data-s="currency" value="${esc(s.currency ?? '₺')}" placeholder="₺" aria-label="Para birimi">
        <div class="parca" role="group" aria-label="Para biriminin yeri" data-grup="currencyAfter"><button type="button" data-v="1" aria-pressed="${s.currencyAfter !== false}">140 ${esc(s.currency || '₺')}</button><button type="button" data-v="0" aria-pressed="${s.currencyAfter === false}">${esc(s.currency || '₺')}140</button></div></div>
        <small>Boş bırakırsanız fiyatlar yalnızca rakamla yazılır.</small></div>
    </div></section>

    <section class="ayar"><header><h2>Logo</h2><p>PNG en iyi sonucu verir. Düz renkli arka planı burada silebilirsiniz.</p></header><div>
      ${logo ? `<div class="logo-sahne">${[['dama', '', 'şeffaf'], ['', '#111418', 'koyu'], ['', '#f4f1ea', 'açık']].map(([c, r, a]) => `<div class="logo-kutu ${c}" ${r ? `style="background:${r}"` : ''}><img src="/medya/${encodeURIComponent(logo.file)}" alt="Logo, ${a} zeminde"></div>`).join('')}</div>` : ''}
      <div class="dugmeler"><label class="btn ${logo ? '' : 'btn-ana'}">${ikon('yukle')}${logo ? 'Yeni logo yükle' : 'Logo yükle'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden data-logo-dosya></label>
        ${logo && logo.mime !== 'image/svg+xml' ? '<button type="button" class="btn" data-act="logo-duzenle">Arka planı sil</button>' : ''}
        ${logo ? '<button type="button" class="btn btn-sil" data-act="logo-kaldir">Logoyu kaldır</button>' : ''}</div>
      ${logo ? '<p class="soluk kucuk">Logo koyu panoda kayboluyorsa panonun ayarlarında logo rengini “Yazı” yapın.</p>' : ''}
      <div data-arac></div>
    </div></section>

    <section class="ayar"><header><h2>Renk paletleri</h2><p>Kendi renklerinizi kaydedin, her panoda seçin.</p></header><div>
      <div data-palet-duzen></div>
      <div class="dugmeler" data-palet-ekle><button type="button" class="btn" data-act="palet-yeni">${ikon('arti')}Palet oluştur</button></div>
      ${ozel.length ? `<h3>Sizin paletleriniz</h3><div class="palet-izgara">${ozel.map(p => `<button type="button" class="palet" data-palet-ac="${esc(p.id)}"><span class="palet-serit">${paletSerit(p)}</span><span>${esc(p.name)}</span></button>`).join('')}</div>` : ''}
      <h3>Hazır paletler</h3><div class="palet-izgara">${P.palettes.map(p => `<div class="palet"><span class="palet-serit">${paletSerit(p)}</span><span>${esc(p.name)}</span></div>`).join('')}</div>
    </div></section></div>`;
  kok.oninput = girdi;
  kok.onchange = e => {
    if (e.target.matches('[data-logo-dosya]')) { const f = e.target.files[0]; e.target.value = ''; if (f) logoAc(f); return; }
    girdi(e);
  };
  kok.onclick = tikla;
  aracCiz();
  paletCiz();
}

function girdi(e) {
  const t = e.target;
  if (t.dataset.s) { ayarKaydet({ [t.dataset.s]: t.value }); return; }
  if (arac && t.dataset.a) {
    if (t.type === 'checkbox') arac[t.dataset.a] = t.checked; else arac[t.dataset.a] = +t.value;
    aracIsle();
    return;
  }
  if (paletDuzen && t.dataset.p) {
    let v = t.value.trim();
    if (t.type === 'text' && t.dataset.p !== 'name') { if (!/^#?[0-9a-f]{6}$/i.test(v)) return; if (v[0] !== '#') v = '#' + v; }
    paletDuzen[t.dataset.p] = v;
    if (t.dataset.p !== 'name') {
      const eslesen = $$(`[data-p="${t.dataset.p}"]`, kok).find(x => x !== t);
      if (eslesen) eslesen.value = v;
    }
    paletOnizle();
  }
}

// ---------------------------------------------------------------- Logo aracı
async function logoAc(fileOrUrl) {
  try {
    const url = typeof fileOrUrl === 'string' ? fileOrUrl : URL.createObjectURL(fileOrUrl);
    if (fileOrUrl.type === 'image/svg+xml') {
      // SVG zaten vektör ve genelde şeffaf: doğrudan kaydet
      const item = await api.upload(fileOrUrl, { ad: 'Logo', tur: 'logo' });
      ayarKaydet({ logoId: item.id });
      await store.load(); markOwnWrite();
      bildir('Logo kaydedildi'); tamCiz();
      return;
    }
    const img = await L.yukleResim(url);
    const kaynak = L.resimVerisi(img);
    const tahmin = L.arkaPlanRengi(kaynak);
    arac = { kaynak, renk: tahmin.renk, kaldir: !tahmin.zatenSeffaf, tolerans: 38, yumusak: 16, mod: 'kenar', kirp: true, dosyaAdi: fileOrUrl.name || 'Logo', sonuc: null };
    aracCiz();
    $('[data-arac]', kok).scrollIntoView({ block: 'start', behavior: 'smooth' });
  } catch (e) { bildir(e.message, true); }
}

function hex(c) { return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }

function aracCiz() {
  const box = $('[data-arac]', kok);
  if (!box) return;
  if (!arac) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="logo-arac">
    <div><div class="logo-tuval dama"><canvas data-c></canvas></div>
      <p class="soluk kucuk">Damalı yerler şeffaf olur. Yanlış renk siliniyorsa aşağıdaki görselde silinecek renge basın.</p>
      <div class="logo-tuval" data-orijinal><canvas data-o></canvas></div></div>
    <div>
      <label class="anahtar"><input type="checkbox" data-a="kaldir" ${arac.kaldir ? 'checked' : ''}><i></i>Arka planı sil</label>
      <div class="renk-satir"><span class="renk-kutu" data-renk style="background:${hex(arac.renk)}"></span><span class="soluk kucuk">Silinen renk <span class="mono" data-renk-kod>${hex(arac.renk)}</span></span></div>
      <label class="alan"><span>Hassasiyet</span><input type="range" min="4" max="140" data-a="tolerans" value="${arac.tolerans}"><small>Arka plan kaldıysa artırın, logodan parça gidiyorsa azaltın.</small></label>
      <label class="alan"><span>Kenar yumuşaklığı</span><input type="range" min="0" max="60" data-a="yumusak" value="${arac.yumusak}"></label>
      <div class="alan"><span>Nereden silinsin</span>
        <div class="parca dolu" role="group" aria-label="Nereden silinsin" data-grup="mod"><button type="button" data-v="kenar" aria-pressed="${arac.mod === 'kenar'}">Dış kenardan</button><button type="button" data-v="her" aria-pressed="${arac.mod === 'her'}">Her yerden</button></div>
        <small>“Her yerden” harflerin içindeki boşlukları da siler.</small></div>
      <label class="anahtar"><input type="checkbox" data-a="kirp" ${arac.kirp ? 'checked' : ''}><i></i>Boş kenarları kırp</label>
      <div class="dugmeler"><button type="button" class="btn btn-ana" data-act="arac-kaydet">Logoyu kaydet</button><button type="button" class="btn btn-sade" data-act="arac-kapat">Vazgeç</button></div>
    </div></div>`;
  const o = $('[data-o]', box);
  o.width = arac.kaynak.width; o.height = arac.kaynak.height;
  o.getContext('2d').putImageData(arac.kaynak, 0, 0);
  o.onclick = e => {
    const r = o.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * o.width), y = Math.floor((e.clientY - r.top) / r.height * o.height);
    const p = L.piksel(arac.kaynak, x, y);
    arac.renk = [p[0], p[1], p[2]];
    arac.kaldir = true;
    $('[data-a="kaldir"]', box).checked = true;
    aracIsle();
  };
  aracIsle();
}

let isleT = null;
function aracIsle() {
  clearTimeout(isleT);
  isleT = setTimeout(() => {
    if (!arac) return;
    const c = $('[data-c]', kok);
    if (!c) return;
    const sonuc = arac.kaldir ? L.isle(arac.kaynak, arac) : (arac.kirp ? L.kirpBosluk(arac.kaynak) : arac.kaynak);
    arac.sonuc = sonuc;
    c.width = sonuc.width; c.height = sonuc.height;
    c.getContext('2d').putImageData(sonuc, 0, 0);
    $('[data-renk]', kok).style.background = hex(arac.renk);
    $('[data-renk-kod]', kok).textContent = hex(arac.renk);
  }, 30);
}

async function aracKaydet(btn) {
  if (!arac || !arac.sonuc) return;
  btn.disabled = true;
  try {
    const blob = await L.pngBlob(arac.sonuc);
    const file = new File([blob], 'logo.png', { type: 'image/png' });
    const item = await api.upload(file, { ad: 'Logo', w: arac.sonuc.width, h: arac.sonuc.height, tur: 'logo' });
    ayarKaydet({ logoId: item.id });
    arac = null;
    await store.load();
    markOwnWrite();
    bildir('Logo kaydedildi. Bütün panolarda güncellendi.');
    tamCiz();
  } catch (e) { bildir(e.message, true); btn.disabled = false; }
}

// ---------------------------------------------------------------- Paletler
function paletCiz() {
  const box = $('[data-palet-duzen]', kok);
  if (!box) return;
  $('[data-palet-ekle]', kok).hidden = !!paletDuzen;
  if (!paletDuzen) { box.innerHTML = ''; return; }
  const p = paletDuzen;
  const logo = ayar().logoId && store.media(ayar().logoId);
  const renkAlan = (k, ad) => `<div class="alan"><span>${ad}</span><div class="renk-alan"><input type="color" data-p="${k}" value="${p[k]}" aria-label="${ad}"><input type="text" data-p="${k}" value="${p[k]}" maxlength="7" aria-label="${ad} kodu"></div></div>`;
  box.innerHTML = `<div class="palet-duzen">
    <div>
      <label class="alan"><span>Palet adı</span><input data-p="name" value="${esc(p.name)}"></label>
      <div class="izgara-2">${renkAlan('bg', 'Zemin')}${renkAlan('ink', 'Yazı')}${renkAlan('ac', 'Vurgu')}${renkAlan('ac2', 'İkinci vurgu')}</div>
      <div data-oranlar></div>
      ${logo ? '<div class="alan"><span>Logodaki renkler</span><div class="oneri-renkler" data-oneri></div><small>Bastığınız renk son seçtiğiniz alana yazılır.</small></div>' : ''}
      <div class="dugmeler"><button type="button" class="btn btn-ana" data-act="palet-kaydet">Paleti kaydet</button><button type="button" class="btn btn-sade" data-act="palet-kapat">Vazgeç</button>
        ${p._kayitli ? '<button type="button" class="btn btn-sil" data-act="palet-sil">Paleti sil</button>' : ''}</div>
    </div>
    <div><div class="onizle"><div class="tam-kare" data-palet-onizle></div></div>
      <div class="parca dolu" role="group" aria-label="Örnek pano" data-grup="palet-sablon">${['bistro', 'manset', 'kampanya'].map(t => `<button type="button" data-v="${t}" aria-pressed="${(p._sablon || 'bistro') === t}">${esc(P.templates.find(x => x.id === t).name)}</button>`).join('')}</div></div>
  </div>`;
  if (logo) {
    L.yukleResim('/medya/' + encodeURIComponent(logo.file)).then(img => {
      const renkler = L.baskinRenkler(L.resimVerisi(img, 300));
      const el = $('[data-oneri]', box);
      if (el) el.innerHTML = renkler.map(c => `<button type="button" data-oneri-renk="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
    }).catch(() => {});
  }
  paletOnizle();
}

let sonAlan = 'ac';
document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.p && e.target.dataset.p !== 'name') sonAlan = e.target.dataset.p; });

function paletOnizle() {
  const p = paletDuzen;
  const box = $('[data-palet-onizle]', kok);
  if (!p || !box) return;
  const s = { ...ayar(), customPalettes: [...(ayar().customPalettes || []).filter(x => x.id !== p.id), p] };
  const t = p._sablon || 'bistro';
  const ornek = store.db.boards.find(b => b.template === t) || { template: t, title: t === 'kampanya' ? 'Kampanya' : 'Menü', categoryIds: store.db.catalog.categories.slice(0, 2).map(c => c.id), promo: { badge: '%20', badgeNote: 'indirim', when: '17:00 – 19:00' }, options: {} };
  panoCiz(box, { ...ornek, template: t, paletteId: p.id }, { ...store.ctx('landscape'), settings: s });
  const o1 = P.contrast(p.ink, p.bg), o2 = P.contrast(p.ac, p.bg);
  // 4,5 ve 3: yazının ve büyük harflerin uzaktan okunması için gereken en düşük karşıtlık
  $('[data-oranlar]', kok).innerHTML = `<span class="oran ${o1 < 4.5 ? 'kotu' : ''}">${o1 < 4.5 ? 'Yazı bu zeminde uzaktan zor okunur' : 'Yazı zeminde rahat okunur'} (${o1.toFixed(1).replace('.', ',')}:1)</span>
    <span class="oran ${o2 < 3 ? 'kotu' : ''}">${o2 < 3 ? 'Vurgu rengi zeminde silik kalır' : 'Vurgu rengi zeminde belirgin'} (${o2.toFixed(1).replace('.', ',')}:1)</span>`;
}

// ---------------------------------------------------------------- Tıklamalar
function tikla(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const grup = b.closest('[data-grup]');
  if (grup) {
    $$('button', grup).forEach(x => x.setAttribute('aria-pressed', x === b));
    const g = grup.dataset.grup;
    if (g === 'currencyAfter') ayarKaydet({ currencyAfter: b.dataset.v === '1' });
    else if (g === 'mod' && arac) { arac.mod = b.dataset.v; aracIsle(); }
    else if (g === 'palet-sablon' && paletDuzen) { paletDuzen._sablon = b.dataset.v; paletOnizle(); }
    return;
  }
  if (b.dataset.oneriRenk && paletDuzen) {
    paletDuzen[sonAlan] = b.dataset.oneriRenk;
    $$(`[data-p="${sonAlan}"]`, kok).forEach(x => { x.value = b.dataset.oneriRenk; });
    paletOnizle();
    return;
  }
  if (b.dataset.paletAc) {
    const p = (ayar().customPalettes || []).find(x => x.id === b.dataset.paletAc);
    paletDuzen = { ...p, _kayitli: true };
    paletCiz();
    $('[data-palet-duzen]', kok).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return;
  }
  const act = b.dataset.act;
  if (act === 'logo-duzenle') { const logo = store.media(ayar().logoId); logoAc('/medya/' + encodeURIComponent(logo.file)); return; }
  if (act === 'logo-kaldir') { ikiKez(b, () => { ayarKaydet({ logoId: null }); markOwnWrite(); tamCiz(); bildir('Logo kaldırıldı'); }, 'Logo kaldırılsın mı?'); return; }
  if (act === 'arac-kapat') { arac = null; aracCiz(); return; }
  if (act === 'arac-kaydet') { aracKaydet(b); return; }
  if (act === 'palet-yeni') {
    paletDuzen = { id: 'ozel-' + uid(), name: 'Bizim renkler', bg: '#1b1f24', ink: '#f5f2ea', ac: '#e8a23a', ac2: '#7cc4b0', _sablon: 'bistro' };
    paletCiz();
    $('[data-p="name"]', kok).select();
    return;
  }
  if (act === 'palet-kapat') { paletDuzen = null; paletCiz(); return; }
  if (act === 'palet-kaydet') {
    const { _kayitli, _sablon, ...p } = paletDuzen;
    const list = (ayar().customPalettes || []).filter(x => x.id !== p.id);
    list.push(p);
    ayarKaydet({ customPalettes: list });
    paletDuzen = null;
    bildir('Palet kaydedildi. Panolarda seçebilirsiniz.');
    setTimeout(tamCiz, 0);
    return;
  }
  if (act === 'palet-sil') {
    ikiKez(b, () => {
      ayarKaydet({ customPalettes: (ayar().customPalettes || []).filter(x => x.id !== paletDuzen.id) });
      paletDuzen = null;
      tamCiz();
    }, 'Palet silinsin mi?');
  }
}
