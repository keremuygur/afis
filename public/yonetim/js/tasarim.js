// Stüdyo: kayıtlı tasarımlar ve yeni tasarım başlatma.
// Stüdyonun kendisi studyo.js'te; buradaki adresler onu açar:
//   #/tasarim/yeni/<ölçü>/<şablon|bos>   #/tasarim/<id>   #/tasarim/medya/<dosya>   #/tasarim/taslak
import { $, $$, esc, api, store, ikon, bildir, markOwnWrite, ikiKez, once, gorununceCiz, sirayaAl, kucukHtml } from './ortak.js';
import * as studyo from './studyo.js';
import { medyaSecici } from './panolar.js';
import { SABLONLAR, OLCULER, yeniTasarim } from './sablonlar.js';
import { tasarimCiz, kaynaklariHazirla } from './tasarim-ciz.js';

let kok = null;
let olcu = 'yatay';
let tur = 'sablon'; // yeni tasarım: 'sablon' ya da 'medya'
let yeni = false;   // #/tasarim/yeni
// Avuç içi kadar önizlemelerde fotoğrafın küçük kopyası çizilir
const kucukBul = id => { const m = store.media(id); return m && m.kucuk ? { ...m, file: m.kucuk } : m; };

export function ciz(main, args = []) {
  kok = null;
  if (args[0] === 'yeni' && args[1]) return studyo.ac(main, { yeni: { olcu: args[1], sablon: args[2] }, donus: '#/tasarim' });
  if (args[0] === 'medya') return studyo.ac(main, { medyaId: args[1], donus: '#/tasarim' });
  if (args[0] === 'taslak') return studyo.ac(main, { taslak: true, donus: '#/tasarim' });
  if (args[0] && args[0] !== 'yeni') return studyo.ac(main, { tasarimId: args[0], donus: '#/tasarim' });
  kok = main;
  yeni = args[0] === 'yeni';
  tamCiz();
}
export function guncelle(yumusak) { if (studyo.aktifMi()) return; if (!yumusak && kok && !yeni) tamCiz(); }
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
  kok.onclick = tikla;
  if (yeni || !(store.db.designs || []).length) yeniCiz(); else listeCiz();
  taslakCiz();
}

function yeniCiz() {
  const hazir = tur === 'sablon';
  kok.innerHTML = `<div class="sayfa">
    <header class="ust">${yeni ? `<a class="btn btn-sade btn-ikon geri" href="#/tasarim" aria-label="Stüdyo">${ikon('sol')}</a><h1>Yeni tasarım</h1>` : '<h1>Stüdyo</h1>'}
      <div class="parca ust-suz" role="group" aria-label="Neyle başlansın" data-tur>${[['sablon', 'Şablon'], ['medya', 'Fotoğraf ya da video']].map(([v, a]) => `<button type="button" data-v="${v}" aria-pressed="${tur === v}">${a}</button>`).join('')}</div>
      <span class="bosluk"></span>
      ${hazir ? `<div class="parca" role="group" aria-label="Ölçü" data-olcu>${OLCULER.map(o => `<button type="button" data-v="${o.id}" aria-pressed="${o.id === olcu}">${esc(o.ad.replace(' TV', ''))}</button>`).join('')}</div>` : ''}</header>
    <div data-taslak-bilgi></div>
    ${hazir ? '<div data-baslangic></div>' : '<div data-medya-sec></div>'}</div>`;
  if (hazir) baslangicCiz();
  else medyaSecici($('[data-medya-sec]', kok), null, id => { location.hash = '#/tasarim/medya/' + encodeURIComponent(id); });
}

function baslangicCiz() {
  const box = $('[data-baslangic]', kok);
  const o = OLCULER.find(x => x.id === olcu);
  const oran = `style="aspect-ratio:${o.w} / ${o.h}"`;
  box.className = 'galeri ' + olcu;
  box.innerHTML = `
    <a class="kart" href="#/tasarim/yeni/${olcu}/bos"><span class="kart-kare bos-tuval" ${oran}>${ikon('arti')}</span><span class="kart-ad"><b>Boş tuval</b><small>${o.w}×${o.h}</small></span></a>
    ${SABLONLAR.map(s => `<a class="kart" href="#/tasarim/yeni/${olcu}/${s.id}"><span class="kart-kare" ${oran}><canvas data-on="${s.id}" aria-hidden="true"></canvas></span><span class="kart-ad"><b>${esc(s.ad)}</b><small>${esc(s.not)}</small></span></a>`).join('')}`;
  const b = baglam();
  for (const c of $$('canvas[data-on]', box)) {
    gorununceCiz(c, () => {
      const t = yeniTasarim(o.w, o.h, c.dataset.on, b);
      const W = o.w >= o.h ? 320 : 200;
      const dpr = Math.min(2, devicePixelRatio || 1);
      c.width = Math.round(W * dpr); c.height = Math.round(W * dpr * o.h / o.w);
      const x = c.getContext('2d');
      const cizim = () => tasarimCiz(x, t, { olcek: c.width / o.w, t: null, medyaBul: kucukBul });
      kaynaklariHazirla(t, kucukBul).then(() => sirayaAl(c, cizim));
    });
  }
}

function taslakCiz() {
  const box = $('[data-taslak-bilgi]', kok);
  const t = studyo.taslakBilgisi();
  box.innerHTML = t && t.d ? `<div class="serit"><span>Kaydetmediğiniz bir tasarım var: <b>${esc(t.d.ad || 'Tasarım')}</b>, ${esc(once(t.zaman))}</span>
    <button type="button" class="btn btn-sade" data-act="taslak-sil">Sil</button><a class="btn btn-ana" href="#/tasarim/taslak">Devam et</a></div>` : '';
}

function onizleme(t) {
  const m = t.mediaId && store.media(t.mediaId);
  if (m) {
    if (m.type !== 'video' || m.poster) return kucukHtml(m);
  }
  return `<canvas data-tasarim-on="${esc(t.id)}" aria-hidden="true"></canvas>`;
}

function listeCiz() {
  const list = [...store.db.designs].sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  kok.innerHTML = `<div class="sayfa">
    <header class="ust"><h1>Stüdyo</h1><span class="bosluk"></span><a class="btn btn-ana" href="#/tasarim/yeni">${ikon('arti')}Yeni tasarım</a></header>
    <div data-taslak-bilgi></div>
    <div class="galeri" data-liste>${list.map(t => {
      const m = t.mediaId && store.media(t.mediaId), ad = esc(t.ad || 'Tasarım');
      return `<article class="kart" data-t="${esc(t.id)}">
        <a href="#/tasarim/${encodeURIComponent(t.id)}" aria-label="${ad} tasarımını aç"><span class="kart-kare">${onizleme(t)}</span></a>
        <div class="kart-alt"><span class="kart-ad"><b>${ad}</b><small>${m ? (t.video || m.type === 'video' ? 'Video' : 'Fotoğraf') : 'Kaydı yok'}, ${esc(once(t.updatedAt || t.createdAt))}</small></span>
          <button type="button" class="btn btn-sade btn-ikon" data-act="kopyala" aria-label="${ad} tasarımını kopyala" title="Kopyala">${ikon('kopya')}</button>
          <button type="button" class="btn btn-sade btn-ikon btn-sil" data-act="sil" aria-label="${ad} tasarımını sil" title="Sil">${ikon('sil')}</button></div></article>`;
    }).join('')}</div></div>`;
  const box = $('[data-liste]', kok);
  for (const c of $$('canvas[data-tasarim-on]', box)) {
    gorununceCiz(c, () => {
      const t = store.design(c.dataset.tasarimOn);
      if (!t) return;
      const W = 320, dpr = Math.min(2, devicePixelRatio || 1);
      c.width = Math.round(W * dpr); c.height = Math.round(W * dpr * t.h / t.w);
      const x = c.getContext('2d');
      const cizim = () => tasarimCiz(x, t, { olcek: c.width / t.w, t: null, medyaBul: kucukBul });
      kaynaklariHazirla(t, kucukBul).then(() => sirayaAl(c, cizim));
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
  if (b.closest('[data-tur]')) { tur = b.dataset.v; tamCiz(); $(`[data-tur] [data-v="${tur}"]`, kok).focus(); return; }
  const act = b.dataset.act;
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
      bildir('Kopyalandı');
      tamCiz();
    } catch (err) { bildir(err.message, true); }
    return;
  }
  if (act === 'sil') {
    ikiKez(b, async () => {
      try {
        await api.del('/api/designs/' + t.id);
        markOwnWrite();
        store.db.designs = store.db.designs.filter(x => x.id !== t.id);
        bildir('Tasarım silindi');
        tamCiz();
      } catch (err) { bildir(err.message, true); }
    }, 'Tasarım silinsin mi? Medya\'daki dosyası kalır.');
  }
}
