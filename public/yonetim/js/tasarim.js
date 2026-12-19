// Tasarım stüdyosu sayfası: yeni tasarım başlatma ve kayıtlı tasarımlar.
// Stüdyonun kendisi studyo.js'te; buradaki adresler onu açar:
//   #/tasarim/yeni/<ölçü>/<şablon|bos>   #/tasarim/<id>   #/tasarim/medya/<dosya>   #/tasarim/taslak
import { $, $$, esc, api, store, ikon, bildir, markOwnWrite, ikiKez, once, gorununceCiz } from './ortak.js';
import * as studyo from './studyo.js';
import { medyaSecici } from './panolar.js';
import { SABLONLAR, OLCULER, yeniTasarim } from './sablonlar.js';
import { tasarimCiz, kaynaklariHazirla } from './tasarim-ciz.js';

let kok = null;
let olcu = 'yatay';
const medyaBul = id => store.media(id);

export function ciz(main, args = []) {
  kok = null;
  if (args[0] === 'yeni') return studyo.ac(main, { yeni: { olcu: args[1], sablon: args[2] }, donus: '#/tasarim' });
  if (args[0] === 'medya') return studyo.ac(main, { medyaId: args[1], donus: '#/tasarim' });
  if (args[0] === 'taslak') return studyo.ac(main, { taslak: true, donus: '#/tasarim' });
  if (args[0]) return studyo.ac(main, { tasarimId: args[0], donus: '#/tasarim' });
  kok = main;
  tamCiz();
}
export function guncelle(yumusak) { if (studyo.aktifMi()) return; if (!yumusak && kok) listeCiz(); }
export function kapat() { studyo.kapat(); kok = null; }

function baglam() {
  const s = store.db.settings;
  return {
    settings: s,
    logo: s.logoId ? store.media(s.logoId) : null,
    // Şablon fotoğrafı: önce gerçek bir fotoğraf, yoksa kaydedilmiş bir tasarım
    gorsel: store.db.media.find(m => m.type === 'image' && m.id !== s.logoId && !m.tasarimId) || store.db.media.find(m => m.type === 'image' && m.id !== s.logoId) || null
  };
}

function tamCiz() {
  kok.innerHTML = `
    <div class="bas"><h1>Tasarım stüdyosu</h1>
      <span class="bas-not">Kampanya görseli, günün menüsü, duyuru. Kaydedince fotoğraf (JPG) ya da video (MP4) olarak <a href="#/medya">Fotoğraf ve video</a> sayfasına eklenir.</span></div>
    <div data-taslak-bilgi></div>
    <section class="fis ts-yeni">
      <div class="fis-bas"><h2>Yeni tasarım</h2><span class="bosluk"></span>
        <div class="parca" role="group" aria-label="Ekran yönü" data-olcu>${OLCULER.map(o => `<button data-v="${o.id}" aria-pressed="${o.id === olcu}">${esc(o.ad)}</button>`).join('')}</div>
      </div>
      <div class="ts-baslangic" data-baslangic></div>
      <div class="ts-medyadan">
        <button class="btn" data-act="medyadan" aria-expanded="false">${ikon('medya')}Fotoğraf veya videodan başla</button>
        <span class="soluk kucuk">Kırpın, yazı ve logo ekleyin, videonun başını sonunu kesin.</span>
        <div data-medya-sec hidden></div>
      </div>
    </section>
    <div class="ts-alt-bas"><h2>Tasarımlarım</h2><span class="soluk kucuk mono" data-sayi></span></div>
    <div data-liste></div>`;
  kok.onclick = tikla;
  baslangicCiz();
  taslakCiz();
  listeCiz();
}

function baslangicCiz() {
  const box = $('[data-baslangic]', kok);
  const o = OLCULER.find(x => x.id === olcu);
  const oran = `${o.w} / ${o.h}`;
  box.className = 'ts-baslangic ' + olcu;
  box.innerHTML = `
    <a class="ts-kart" href="#/tasarim/yeni/${olcu}/bos"><span class="ts-kare ts-bos" style="aspect-ratio:${oran}">${ikon('arti')}</span><b>Boş tuval</b><small class="mono">${o.w}×${o.h}</small></a>
    ${SABLONLAR.map(s => `<a class="ts-kart" href="#/tasarim/yeni/${olcu}/${s.id}"><span class="ts-kare" style="aspect-ratio:${oran}"><canvas data-on="${s.id}" aria-hidden="true"></canvas></span><b>${esc(s.ad)}</b><small>${esc(s.not)}</small></a>`).join('')}`;
  const b = baglam();
  for (const c of $$('canvas[data-on]', box)) {
    gorununceCiz(c, () => {
      const t = yeniTasarim(o.w, o.h, c.dataset.on, b);
      const W = o.w >= o.h ? 320 : 200;
      const dpr = Math.min(2, devicePixelRatio || 1);
      c.width = Math.round(W * dpr); c.height = Math.round(W * dpr * o.h / o.w);
      const x = c.getContext('2d');
      const cizim = () => tasarimCiz(x, t, { olcek: c.width / o.w, t: null, medyaBul });
      cizim();
      kaynaklariHazirla(t, medyaBul).then(cizim);
    });
  }
}

function taslakCiz() {
  const box = $('[data-taslak-bilgi]', kok);
  const t = studyo.taslakBilgisi();
  if (!t || !t.d) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="uyari ts-taslak">${ikon('uyari')}<span>Kaydetmediğiniz bir tasarım var: <b>${esc(t.d.ad || 'Tasarım')}</b> · ${esc(once(t.zaman))}</span>
    <span class="bosluk"></span><a class="btn btn-kucuk btn-ana" href="#/tasarim/taslak">Devam et</a><button class="btn btn-kucuk btn-sade" data-act="taslak-sil">Sil</button></div>`;
}

function onizleme(t) {
  const m = t.mediaId && store.media(t.mediaId);
  if (m) {
    const src = m.type === 'video' ? m.poster : m.file;
    if (src) return `<img src="/medya/${encodeURIComponent(src)}" alt="" loading="lazy">`;
  }
  return `<canvas data-tasarim-on="${esc(t.id)}" aria-hidden="true"></canvas>`;
}

function listeCiz() {
  const box = kok && $('[data-liste]', kok);
  if (!box) return;
  const list = [...(store.db.designs || [])].sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  $('[data-sayi]', kok).textContent = list.length ? list.length + ' tasarım' : '';
  if (!list.length) {
    box.innerHTML = `<section class="fis bos-durum"><h2>Henüz tasarım yok</h2><p>Yukarıdan bir şablon seçin ya da boş tuvalle başlayın. Kaydettiğiniz tasarımlar burada durur; istediğiniz zaman açıp değiştirebilirsiniz.</p></section>`;
    return;
  }
  box.innerHTML = `<div class="ts-liste">${list.map(t => {
    const m = t.mediaId && store.media(t.mediaId);
    const tur = t.video || (m && m.type === 'video') ? 'VİDEO' : 'FOTO';
    return `<article class="fis ts-tasarim" data-t="${esc(t.id)}">
      <a class="ts-tasarim-kare" href="#/tasarim/${encodeURIComponent(t.id)}" style="aspect-ratio:${t.w} / ${t.h}" aria-label="${esc(t.ad)} tasarımını aç">${onizleme(t)}<span class="tur-rozet">${tur}</span></a>
      <div class="ts-tasarim-alt">
        <b>${esc(t.ad || 'Tasarım')}</b>
        <small class="mono">${t.w}×${t.h} · ${esc(once(t.updatedAt || t.createdAt))}${m ? '' : ' · dosyası yok'}</small>
      </div>
      <div class="ts-eylem">
        <a class="btn btn-kucuk" href="#/tasarim/${encodeURIComponent(t.id)}">Düzenle</a>
        <button class="btn btn-kucuk" data-act="kopyala">Kopyala</button>
        <button class="btn btn-kucuk btn-sil btn-ikon" data-act="sil" aria-label="Sil">${ikon('sil')}</button>
      </div>
    </article>`;
  }).join('')}</div>`;
  for (const c of $$('canvas[data-tasarim-on]', box)) {
    gorununceCiz(c, () => {
      const t = store.design(c.dataset.tasarimOn);
      if (!t) return;
      const W = 320, dpr = Math.min(2, devicePixelRatio || 1);
      c.width = Math.round(W * dpr); c.height = Math.round(W * dpr * t.h / t.w);
      const x = c.getContext('2d');
      const cizim = () => tasarimCiz(x, t, { olcek: c.width / t.w, t: null, medyaBul });
      cizim();
      kaynaklariHazirla(t, medyaBul).then(cizim);
    });
  }
}

async function tikla(e) {
  const b = e.target.closest('button');
  if (!b || !kok.contains(b)) return;
  if (b.closest('[data-olcu]')) {
    olcu = b.dataset.v;
    $$('[data-olcu] button', kok).forEach(x => x.setAttribute('aria-pressed', x === b));
    baslangicCiz();
    return;
  }
  const act = b.dataset.act;
  if (act === 'medyadan') {
    const box = $('[data-medya-sec]', kok);
    box.hidden = !box.hidden;
    b.setAttribute('aria-expanded', !box.hidden);
    if (!box.hidden) medyaSecici(box, null, id => { location.hash = '#/tasarim/medya/' + encodeURIComponent(id); });
    return;
  }
  if (act === 'taslak-sil') { studyo.taslagiSil(); taslakCiz(); return; }
  const kart = b.closest('[data-t]');
  const t = kart && store.design(kart.dataset.t);
  if (!t) return;
  if (act === 'kopyala') {
    const { id, createdAt, mediaId, ...geri } = t;
    void id; void createdAt; void mediaId;
    try {
      await api.post('/api/designs', { ...JSON.parse(JSON.stringify(geri)), ad: (t.ad || 'Tasarım') + ' (kopya)', mediaId: null, updatedAt: Date.now() });
      markOwnWrite();
      await store.load();
      bildir('Kopyalandı. Kaydedince kendi dosyası oluşur.');
      listeCiz();
    } catch (err) { bildir(err.message, true); }
    return;
  }
  if (act === 'sil') {
    ikiKez(b, async () => {
      try {
        await api.del('/api/designs/' + t.id);
        markOwnWrite();
        store.db.designs = store.db.designs.filter(x => x.id !== t.id);
        bildir('Tasarım silindi. Dosyası Fotoğraf ve video sayfasında kalır.');
        listeCiz();
      } catch (err) { bildir(err.message, true); }
    }, 'Sil? Dosyası kalır');
  }
}
