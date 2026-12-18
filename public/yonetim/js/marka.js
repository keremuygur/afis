// Logo ve renkler: işletme bilgisi, logo (arka plan kaldırma), özel paletler.
import { $, $$, P, esc, api, store, ikon, bildir, kaydetSonra, markOwnWrite, ikiKez, uid } from './ortak.js';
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
  kok.innerHTML = `
    <div class="bas"><h1>Logo ve renkler</h1><span class="bosluk"></span><span class="kayit" data-kayit>Kaydedildi</span></div>
    <section class="fis">
      <div class="fis-bas"><h2>İşletme</h2></div>
      <div class="izgara-2">
        <label class="alan"><span>İşletme adı</span><input data-s="businessName" value="${esc(s.businessName || '')}"><small>Logo yoksa panolarda bu yazılır.</small></label>
        <label class="alan"><span>Pano alt yazısı</span><input data-s="tagline" value="${esc(s.tagline || '')}" placeholder="Fiyatlarımıza KDV dahildir."><small>Menü panolarının en altında küçük yazılır.</small></label>
      </div>
      <div class="izgara-2" style="margin-top:14px">
        <label class="alan"><span>Para birimi</span><input data-s="currency" value="${esc(s.currency ?? '₺')}" style="max-width:120px" placeholder="₺"><small>Boş bırakılırsa yalnızca rakam yazılır.</small></label>
        <div class="alan"><span>Para biriminin yeri</span>
          <div class="parca" role="group" data-grup="currencyAfter"><button data-v="1" aria-pressed="${s.currencyAfter !== false}">140 ${esc(s.currency || '₺')}</button><button data-v="0" aria-pressed="${s.currencyAfter === false}">${esc(s.currency || '₺')}140</button></div></div>
      </div>
    </section>

    <section class="fis">
      <div class="fis-bas"><h2>Logo</h2><span class="bosluk"></span>
        <label class="btn btn-ana btn-kucuk">${ikon('yukle')}${logo ? 'Yeni logo yükle' : 'Logo yükle'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden data-logo-dosya></label>
        ${logo && logo.mime !== 'image/svg+xml' ? `<button class="btn btn-kucuk" data-act="logo-duzenle">${ikon('damla')}Arka planı düzenle</button>` : ''}
      </div>
      ${logo ? `<div class="logo-sahne">
          <div class="logo-kutu dama"><img src="/medya/${encodeURIComponent(logo.file)}" alt="Logo, şeffaf zemin"></div>
          <div class="logo-kutu" style="background:#14181a"><img src="/medya/${encodeURIComponent(logo.file)}" alt="Logo, koyu zemin"></div>
          <div class="logo-kutu" style="background:#f3ede1"><img src="/medya/${encodeURIComponent(logo.file)}" alt="Logo, açık zemin"></div>
        </div>
        <div class="satir" style="margin-top:12px;align-items:center"><p class="soluk kucuk" style="flex:1">Koyu panoda logo kayboluyorsa, panonun ayarlarından logo rengini “Yazı rengi” yapın.</p>
          <button class="btn btn-sil btn-kucuk" data-act="logo-kaldir">Logoyu kaldır</button></div>`
        : `<p class="soluk">PNG en iyisidir. Beyaz veya düz renkli zeminli logoların arka planını burada kaldırabilirsiniz.</p>`}
      <div data-arac></div>
    </section>

    <section class="fis">
      <div class="fis-bas"><h2>Renk paletleri</h2><span class="bosluk"></span><button class="btn btn-kucuk" data-act="palet-yeni">${ikon('arti')}Palet oluştur</button></div>
      <p class="soluk kucuk" style="margin-bottom:12px">Hazır paletler her panoda seçilebilir. Kendi renklerinizi (örneğin logonuzun renkleri) palet olarak kaydedin.</p>
      <div data-palet-duzen></div>
      ${(s.customPalettes || []).length ? `<h3 class="soluk kucuk" style="margin:6px 0 8px;font-weight:700;text-transform:uppercase;letter-spacing:.06em">Sizin paletleriniz</h3>
        <div class="paletler" style="margin-bottom:16px">${s.customPalettes.map(p => `<button class="palet" data-palet-ac="${esc(p.id)}"><span class="palet-serit"><i style="background:${p.bg}"></i><i style="background:${p.ink}"></i><i style="background:${p.ac}"></i><i style="background:${p.ac2 || p.ac}"></i></span><span>${esc(p.name)}</span></button>`).join('')}</div>` : ''}
      <h3 class="soluk kucuk" style="margin:6px 0 8px;font-weight:700;text-transform:uppercase;letter-spacing:.06em">Hazır paletler</h3>
      <div class="paletler">${P.palettes.map(p => `<div class="palet" style="cursor:default"><span class="palet-serit"><i style="background:${p.bg}"></i><i style="background:${p.ink}"></i><i style="background:${p.ac}"></i><i style="background:${p.ac2}"></i></span><span>${esc(p.name)}</span></div>`).join('')}</div>
    </section>`;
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
  if (t.dataset.s) { ayarKaydet({ [t.dataset.s]: t.value }); if (t.dataset.s === 'businessName') $('#yan-ad').textContent = t.value; return; }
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
    <div>
      <div class="logo-tuval dama" data-tuval title="Kaldırılacak rengi seçmek için orijinal görselde tıklayın"><canvas data-c></canvas></div>
      <p class="soluk kucuk" style="margin-top:8px">Damalı alanlar şeffaf olacak. Yanlış renk siliniyorsa aşağıdaki orijinalde silinecek renge tıklayın.</p>
      <div class="logo-tuval" style="margin-top:10px;max-width:220px" data-orijinal><canvas data-o></canvas></div>
    </div>
    <div style="display:grid;gap:14px;align-content:start">
      <label class="anahtar"><input type="checkbox" data-a="kaldir" ${arac.kaldir ? 'checked' : ''}><i></i>Arka planı kaldır</label>
      <div class="alan"><span>Silinen renk</span><div class="satir" style="align-items:center"><span class="renk-kutu" data-renk style="background:${hex(arac.renk)}"></span><span class="mono kucuk" data-renk-kod>${hex(arac.renk)}</span></div></div>
      <label class="alan"><span>Hassasiyet</span><input type="range" min="4" max="140" data-a="tolerans" value="${arac.tolerans}"><small>Arka plan tam gitmediyse artırın; logodan parça gidiyorsa azaltın.</small></label>
      <label class="alan"><span>Kenar yumuşaklığı</span><input type="range" min="0" max="60" data-a="yumusak" value="${arac.yumusak}"></label>
      <div class="alan"><span>Nereden silinsin</span>
        <div class="parca" role="group" data-grup="mod"><button data-v="kenar" aria-pressed="${arac.mod === 'kenar'}">Dış kenardan</button><button data-v="her" aria-pressed="${arac.mod === 'her'}">Her yerden</button></div>
        <small>“Her yerden”, harflerin içindeki boşlukları da temizler (A, O, R gibi).</small></div>
      <label class="anahtar"><input type="checkbox" data-a="kirp" ${arac.kirp ? 'checked' : ''}><i></i>Boş kenarları kırp</label>
      <div class="satir"><button class="btn btn-sade" data-act="arac-kapat">Vazgeç</button><button class="btn btn-ana" data-act="arac-kaydet">${ikon('tamam')}Logoyu kaydet</button></div>
    </div>
  </div>`;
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
  if (!paletDuzen) { box.innerHTML = ''; return; }
  const p = paletDuzen;
  const logo = ayar().logoId && store.media(ayar().logoId);
  const renkAlan = (k, ad) => `<div class="alan"><span>${ad}</span><div class="renk-alan"><input type="color" data-p="${k}" value="${p[k]}" aria-label="${ad}"><input type="text" data-p="${k}" value="${p[k]}" maxlength="7" aria-label="${ad} kodu"></div></div>`;
  box.innerHTML = `<div class="fis" style="background:var(--kagit-2);margin-bottom:20px">
    <div class="palet-duzen">
      <div style="display:grid;gap:12px">
        <label class="alan"><span>Palet adı</span><input data-p="name" value="${esc(p.name)}"></label>
        <div class="renkler">${renkAlan('bg', 'Zemin')}${renkAlan('ink', 'Yazı')}${renkAlan('ac', 'Vurgu')}${renkAlan('ac2', 'İkinci vurgu')}</div>
        <div data-oranlar></div>
        ${logo ? `<div class="alan"><span>Logodaki renkler</span><div class="oneri-renkler" data-oneri></div><small>Bir renge tıklayınca son seçtiğiniz alana yazılır.</small></div>` : ''}
        <div class="satir">
          ${p._kayitli ? `<button class="btn btn-sil btn-kucuk" data-act="palet-sil">${ikon('sil')}Sil</button>` : ''}
          <span style="flex:1"></span>
          <button class="btn btn-sade" data-act="palet-kapat">Vazgeç</button><button class="btn btn-ana" data-act="palet-kaydet">${ikon('tamam')}Paleti kaydet</button></div>
      </div>
      <div><div class="parca" role="group" data-grup="palet-sablon" style="margin-bottom:10px">${['bistro', 'manset', 'kampanya'].map(t => `<button data-v="${t}" aria-pressed="${(p._sablon || 'bistro') === t}">${esc(P.templates.find(x => x.id === t).name)}</button>`).join('')}</div>
        <div class="onizle" data-palet-onizle></div></div>
    </div></div>`;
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
  P.mount(box, { ...ornek, template: t, paletteId: p.id }, { ...store.ctx('landscape'), settings: s });
  const o1 = P.contrast(p.ink, p.bg), o2 = P.contrast(p.ac, p.bg);
  $('[data-oranlar]', kok).innerHTML = `<div class="satir kucuk" style="gap:16px">
    <span class="oran ${o1 < 4.5 ? 'kotu' : ''}">Yazı/zemin ${o1.toFixed(1)}:1 ${o1 < 4.5 ? '· uzaktan zor okunur' : '· iyi'}</span>
    <span class="oran ${o2 < 3 ? 'kotu' : ''}">Vurgu/zemin ${o2.toFixed(1)}:1 ${o2 < 3 ? '· silik' : '· iyi'}</span></div>`;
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
  if (act === 'logo-kaldir') { ikiKez(b, () => { ayarKaydet({ logoId: null }); markOwnWrite(); tamCiz(); bildir('Logo kaldırıldı'); }); return; }
  if (act === 'arac-kapat') { arac = null; aracCiz(); return; }
  if (act === 'arac-kaydet') { aracKaydet(b); return; }
  if (act === 'palet-yeni') {
    paletDuzen = { id: 'ozel-' + uid(), name: 'Bizim renkler', bg: '#1b1f24', ink: '#f5f2ea', ac: '#e8a23a', ac2: '#7cc4b0', _sablon: 'bistro' };
    paletCiz();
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
    });
  }
}
