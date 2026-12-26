/* Afiş · pano çizici
 * TV oynatıcısı ve yönetim paneli aynı dosyayı kullanır; ekranda ne görünüyorsa önizlemede de o görünür.
 * Eski Smart TV tarayıcıları için ES5 ile yazıldı (ok fonksiyonu, let/const, şablon dizesi yok).
 */
(function (root) {
  'use strict';

  var W = 1920, H = 1080;

  // ---------------------------------------------------------------- Paletler
  // bg: zemin · sf: yüzey · ink: yazı · mu: ikincil yazı · ac: vurgu · ac2: ikinci vurgu
  var PALETTES = [
    { id: 'espresso', name: 'Espresso', bg: '#1e1612', sf: '#2a1f19', ink: '#f4e9dc', mu: '#c2ae98', ac: '#e0a95f', ac2: '#9fc5a8' },
    { id: 'kagit', name: 'Kâğıt', bg: '#f3ede1', sf: '#e8dfcd', ink: '#2a2119', mu: '#6f604f', ac: '#a2401f', ac2: '#2f5b4d' },
    { id: 'tahta', name: 'Kara Tahta', bg: '#1d2723', sf: '#26332d', ink: '#eef0e6', mu: '#aab6ac', ac: '#f2d46a', ac2: '#f19a7a' },
    { id: 'murekkep', name: 'Mürekkep', bg: '#111317', sf: '#1b1e24', ink: '#f4f3ee', mu: '#a5a8b0', ac: '#ef5b33', ac2: '#f3c640' },
    { id: 'neon', name: 'Neon Gece', bg: '#08090d', sf: '#12141b', ink: '#f1f3f7', mu: '#9aa1ae', ac: '#ff3f86', ac2: '#3ee6d0' },
    { id: 'narenciye', name: 'Narenciye', bg: '#ff7a1a', sf: '#ff9442', ink: '#1f1206', mu: '#4a2a0e', ac: '#fff3dc', ac2: '#13403a' },
    { id: 'zeytin', name: 'Zeytin', bg: '#2d3824', sf: '#38452d', ink: '#f2eedb', mu: '#bdbfa3', ac: '#dcc56a', ac2: '#e48d63' },
    { id: 'bordo', name: 'Bordo', bg: '#3b1119', sf: '#4b1822', ink: '#f7e8da', mu: '#d3b3a6', ac: '#eab95d', ac2: '#f3d2c2' },
    { id: 'deniz', name: 'Deniz', bg: '#0e2a3a', sf: '#143649', ink: '#eaf4f5', mu: '#a7c3c8', ac: '#f5c85b', ac2: '#7fd3c6' },
    { id: 'nane', name: 'Nane', bg: '#e4f1e8', sf: '#d3e7da', ink: '#11302a', mu: '#46625a', ac: '#18805a', ac2: '#c9612c' },
    { id: 'pudra', name: 'Pudra', bg: '#f6e4df', sf: '#efd5ce', ink: '#3a2227', mu: '#755a5e', ac: '#b8364f', ac2: '#3f6e5c' },
    { id: 'firin', name: 'Fırın', bg: '#ecdcc2', sf: '#e2cdaa', ink: '#33200f', mu: '#6d5238', ac: '#b04e19', ac2: '#5b6b2d' },
    { id: 'gece', name: 'Gece Mavisi', bg: '#131a33', sf: '#1b2444', ink: '#f2f1ea', mu: '#a9afc6', ac: '#f0b64a', ac2: '#ef7f6a' },
    { id: 'kreta', name: 'Kireç', bg: '#fafaf7', sf: '#efeee8', ink: '#141414', mu: '#5c5c58', ac: '#d8361f', ac2: '#1b5fa6' }
  ];

  // ---------------------------------------------------------------- Şablonlar
  var TEMPLATES = [
    { id: 'bistro', name: 'Bistro', kind: 'menu', palette: 'kagit', note: 'Klasik, noktalı fiyat çizgileri. Restoran ve kahvaltı için.' },
    { id: 'tahta', name: 'Kara Tahta', kind: 'menu', palette: 'tahta', note: 'Tebeşir tozu, el çizimi çizgiler. Kafe ve günün menüsü.' },
    { id: 'neon', name: 'Neon', kind: 'menu', palette: 'neon', note: 'Karanlık zemin, parlayan başlıklar. Bar ve kokteyl listesi.' },
    { id: 'manset', name: 'Manşet', kind: 'menu', palette: 'murekkep', note: 'Büyük başlıklar, net sütunlar. Uzaktan en kolay okunan.' },
    { id: 'fiyat', name: 'Fiyat Tablosu', kind: 'menu', palette: 'espresso', note: 'Boy boy fiyat sütunları. Kahve ve içecek panosu.' },
    { id: 'vitrin', name: 'Vitrin', kind: 'menu', palette: 'kreta', note: 'Fotoğraflı ürün kartları. Fotoğrafı olan ürünler için.' },
    { id: 'vurgu', name: 'Öne Çıkan', kind: 'menu', palette: 'bordo', note: 'Bir ürün büyük fotoğrafla, yanında liste.' },
    { id: 'kampanya', name: 'Kampanya', kind: 'promo', palette: 'narenciye', note: 'Tek mesaj: indirim, happy hour, yeni ürün.' },
    { id: 'gorsel', name: 'Fotoğraf / Video', kind: 'media', palette: 'murekkep', note: 'Tam ekran fotoğraf ya da video; isterseniz üstünde başlık ve fiyat.' }
  ];

  var TAGS = {
    yeni: 'Yeni', vegan: 'Vegan', acili: 'Acılı', glutensiz: 'Glutensiz', sef: 'Şefin önerisi', populer: 'Çok sevilen', vejetaryen: 'Vejetaryen'
  };
  var ekTags = {}; // işletmenin kendi etiketleri: catalog.tags [{ id, name }], her çizimde tazelenir

  // ---------------------------------------------------------------- Yardımcılar
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function find(list, id) {
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function hexToRgb(h) {
    h = String(h || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r) {
    return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
  }
  function lum(hex) {
    var c = hexToRgb(hex).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  // Özel palet: kullanıcı 4 renk seçer, yüzey ve ikincil yazı türetilir.
  function completePalette(p) {
    var out = {};
    for (var k in p) out[k] = p[k];
    var dark = lum(out.bg) < 0.25;
    if (!out.sf) out.sf = mix(out.bg, dark ? '#ffffff' : '#000000', dark ? 0.06 : 0.05);
    if (!out.mu) out.mu = mix(out.ink, out.bg, 0.38);
    if (!out.ac2) out.ac2 = out.ac;
    return out;
  }

  function paletteFor(board, settings) {
    var custom = (settings && settings.customPalettes) || [];
    var p = find(custom, board.paletteId) || find(PALETTES, board.paletteId);
    if (!p) {
      var t = find(TEMPLATES, board.template);
      p = find(PALETTES, t ? t.palette : 'kagit');
    }
    return completePalette(p);
  }

  function money(v, settings) {
    v = String(v == null ? '' : v).trim();
    if (!v) return '';
    var cur = settings && settings.currency != null ? settings.currency : '₺';
    if (!cur) return esc(v);
    var after = !settings || settings.currencyAfter !== false;
    return after
      ? esc(v) + '<span class="pn-cur">\u00a0' + esc(cur) + '</span>'
      : '<span class="pn-cur">' + esc(cur) + '</span>' + esc(v);
  }

  function mediaUrl(m) { return m ? '/medya/' + encodeURIComponent(m.file) : ''; }
  // Panonun içindeki fotoğraf. Küçük önizlemede 12 megapiksellik dosya yerine küçük kopyası çözülür.
  function photoUrl(m, ctx) { return m && ctx.small && m.kucuk ? '/medya/' + encodeURIComponent(m.kucuk) : mediaUrl(m); }

  function categoriesFor(board, catalog) {
    var cats = (catalog && catalog.categories) || [];
    var ids = board.categoryIds || [];
    var out = [];
    for (var i = 0; i < ids.length; i++) {
      var c = find(cats, ids[i]);
      if (!c) continue;
      var items = [];
      for (var j = 0; j < (c.items || []).length; j++) if (!c.items[j].hidden) items.push(c.items[j]);
      if (items.length) out.push({ id: c.id, name: c.name, note: c.note, priceLabels: (c.priceLabels || []).filter(function (x) { return x; }), items: items });
    }
    return out;
  }

  function priceList(item) {
    var p = item.prices || (item.price != null ? [item.price] : []);
    return p;
  }

  function priceHtml(item, cat, settings, sep) {
    var p = priceList(item), parts = [];
    for (var i = 0; i < p.length; i++) {
      if (!String(p[i] || '').trim()) continue;
      var label = cat.priceLabels && cat.priceLabels[i] && p.length > 1 ? '<span class="pn-plabel">' + esc(cat.priceLabels[i]) + '</span>' : '';
      parts.push('<span class="pn-p">' + label + money(p[i], settings) + '</span>');
    }
    return parts.join(sep || '<span class="pn-psep"></span>');
  }

  function tagsHtml(item, opts) {
    if (opts && opts.showTags === false) return '';
    var t = item.tags || [], out = '';
    for (var i = 0; i < t.length; i++) {
      var ad = TAGS[t[i]] || ekTags[t[i]];
      if (ad) out += '<span class="pn-tag">' + esc(ad) + '</span>';
    }
    return out ? '<span class="pn-tags">' + out + '</span>' : '';
  }

  function soldHtml(item) {
    return item.soldOut ? '<span class="pn-sold">Tükendi</span>' : '';
  }

  function logoHtml(ctx, opts, cls) {
    var s = ctx.settings || {};
    if (opts && opts.showLogo === false) return '';
    var m = find(ctx.media, s.logoId);
    var tone = (opts && opts.logoTone) || 'auto';
    if (m) {
      var url = mediaUrl(m);
      if (tone === 'ink' || tone === 'accent') {
        return '<span class="pn-logo pn-logo-mask ' + (cls || '') + '" style="-webkit-mask-image:url(' + url + ');mask-image:url(' + url + ');background:var(--' + (tone === 'ink' ? 'ink' : 'ac') + ')" role="img" aria-label="' + esc(s.businessName) + '"></span>';
      }
      return '<img class="pn-logo ' + (cls || '') + '" src="' + url + '" alt="' + esc(s.businessName) + '">';
    }
    return '<span class="pn-wordmark ' + (cls || '') + '">' + esc(s.businessName || '') + '</span>';
  }

  function itemClass(item) { return 'pn-item' + (item.soldOut ? ' is-sold' : ''); }

  // Her öğeye sırayla gecikme verir (giriş animasyonu için)
  function stagger(html) {
    var i = 0;
    return html.replace(/data-st(?=[ >])/g, function () {
      return 'data-d="' + Math.min(i++ * 32, 480) + '"';
    });
  }

  // ---------------------------------------------------------------- Şablon gövdeleri

  function header(board, ctx, o) {
    var title = board.title ? '<h1 class="pn-title">' + esc(board.title) + '</h1>' : '';
    var sub = board.subtitle ? '<p class="pn-sub">' + esc(board.subtitle) + '</p>' : '';
    return '<header class="pn-head">' + logoHtml(ctx, o) + (title || sub ? '<div class="pn-head-txt">' + title + sub + '</div>' : '') + '</header>';
  }

  function sameText(a, b) {
    return String(a || '').trim().toLocaleLowerCase('tr') === String(b || '').trim().toLocaleLowerCase('tr');
  }

  function listCats(cats, ctx, o, mode, board) {
    var html = '';
    var solo = cats.length === 1 && board && sameText(cats[0].name, board.title);
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      var labels = c.priceLabels.length > 1
        ? '<span class="pn-cat-labels">' + c.priceLabels.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</span>' : '';
      html += '<section class="pn-cat' + (solo ? ' is-solo' : '') + '">';
      if (!solo || labels) html += '<h2 class="pn-cat-name" data-st><span>' + (solo ? '' : esc(c.name)) + '</span>' + labels + '</h2>';
      if (c.note && !(board && sameText(c.note, board.subtitle))) html += '<p class="pn-cat-note" data-st>' + esc(c.note) + '</p>';
      for (var j = 0; j < c.items.length; j++) {
        var it = c.items[j];
        var multi = c.priceLabels.length > 1;
        html += '<div class="' + itemClass(it) + '" data-st>' +
          '<div class="pn-row"><span class="pn-name">' + esc(it.name) + '</span>' +
          (mode === 'leader' ? '<span class="pn-dots"></span>' : '<span class="pn-gap"></span>') +
          '<span class="pn-price' + (multi ? ' is-multi' : '') + '">' + priceHtml(it, multi ? { priceLabels: [] } : c, ctx.settings) + '</span>' + soldHtml(it) + '</div>' +
          (o.showDesc !== false && it.desc ? '<div class="pn-desc">' + esc(it.desc) + '</div>' : '') +
          tagsHtml(it, o) +
          '</div>';
      }
      html += '</section>';
    }
    return html;
  }

  function tplList(board, ctx, o, cats, mode, extraTop) {
    return header(board, ctx, o) + (extraTop || '') +
      '<div class="pn-fit pn-cols" data-cols="' + colsFor(cats, ctx) + '">' + listCats(cats, ctx, o, mode, board) + '</div>' + footer(board, ctx, o);
  }

  function footer(board, ctx, o) {
    var s = ctx.settings || {};
    return s.tagline ? '<footer class="pn-foot">' + esc(s.tagline) + '</footer>' : '';
  }

  function colsFor(cats, ctx) {
    var n = 0;
    for (var i = 0; i < cats.length; i++) n += cats[i].items.length + 1.5;
    if (ctx.orientation === 'portrait') return n > 22 ? 2 : 1;
    if (n > 30) return 3;
    return n > 9 ? 2 : 1;
  }

  var CHALK_LINE = '<svg class="pn-chalkline" viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true"><path d="M4 15 C 80 8, 150 18, 230 12 S 400 7, 470 13 S 560 16, 596 10" /><path d="M30 19 C 120 15, 210 20, 330 16 S 500 14, 570 18" /></svg>';

  function tplManset(board, ctx, o, cats) {
    var html = '<header class="pn-head">' + logoHtml(ctx, o) +
      (board.title ? '<h1 class="pn-title">' + esc(board.title) + '</h1>' : '') +
      (board.subtitle ? '<p class="pn-sub">' + esc(board.subtitle) + '</p>' : '') + '</header>';
    html += '<div class="pn-fit pn-grid" data-n="' + cats.length + '">';
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i], multi = c.priceLabels.length > 1;
      html += '<section class="pn-cat"><h2 class="pn-cat-name" data-st>' + esc(c.name) + '</h2>';
      if (multi) html += '<div class="pn-cat-labels" data-st>' + c.priceLabels.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</div>';
      for (var j = 0; j < c.items.length; j++) {
        var it = c.items[j];
        html += '<div class="' + itemClass(it) + '" data-st><div class="pn-row"><span class="pn-name">' + esc(it.name) + '</span><span class="pn-gap"></span>' +
          '<span class="pn-price' + (multi ? ' is-multi' : '') + '">' + priceHtml(it, multi ? { priceLabels: [] } : c, ctx.settings) + '</span>' + soldHtml(it) + '</div>' +
          (o.showDesc !== false && it.desc ? '<div class="pn-desc">' + esc(it.desc) + '</div>' : '') + tagsHtml(it, o) + '</div>';
      }
      html += '</section>';
    }
    return html + '</div>' + footer(board, ctx, o);
  }

  function tplFiyat(board, ctx, o, cats) {
    var html = header(board, ctx, o) + '<div class="pn-fit pn-tables" data-n="' + cats.length + '">';
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      var labels = c.priceLabels.length ? c.priceLabels : [''];
      var ncol = 1;
      for (var j = 0; j < c.items.length; j++) ncol = Math.max(ncol, priceList(c.items[j]).length);
      html += '<section class="pn-cat"><div class="pn-thead" data-st><h2 class="pn-cat-name">' + esc(c.name) + '</h2>';
      for (var k = 0; k < ncol; k++) html += '<span class="pn-th">' + esc(labels[k] || '') + '</span>';
      html += '</div>';
      for (j = 0; j < c.items.length; j++) {
        var it = c.items[j], p = priceList(it);
        html += '<div class="' + itemClass(it) + ' pn-tr" data-st><div class="pn-td-name"><span class="pn-name">' + esc(it.name) + '</span>' + soldHtml(it) +
          (o.showDesc !== false && it.desc ? '<span class="pn-desc">' + esc(it.desc) + '</span>' : '') + tagsHtml(it, o) + '</div>';
        for (k = 0; k < ncol; k++) html += '<span class="pn-td">' + (String(p[k] || '').trim() ? money(p[k], ctx.settings) : '<span class="pn-none">–</span>') + '</span>';
        html += '</div>';
      }
      html += '</section>';
    }
    return html + '</div>' + footer(board, ctx, o);
  }

  function gridShape(n, w, h, ratio) {
    // En büyük kart boyutunu veren sütun sayısı
    var best = { cols: 1, rows: n, size: 0 };
    for (var cols = 1; cols <= n; cols++) {
      var rows = Math.ceil(n / cols);
      var cw = w / cols, ch = h / rows;
      var size = Math.min(cw, ch * ratio);
      if (size > best.size) best = { cols: cols, rows: rows, size: size };
    }
    return best;
  }

  function tplVitrin(board, ctx, o, cats) {
    var items = [];
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) items.push({ it: cats[i].items[j], cat: cats[i] });
    var portrait = ctx.orientation === 'portrait';
    var areaW = portrait ? 1080 - 120 : 1920 - 160, areaH = portrait ? 1920 - 380 : 1080 - 300;
    var g = gridShape(Math.max(items.length, 1), areaW, areaH, 0.82);
    var cw = Math.floor(areaW / g.cols), ch = Math.floor(areaH / g.rows);
    // Kart küçükse TV de küçük kopyayı çözer: 10 kartlık vitrinde 120 yerine 7 megapiksel
    var pctx = { small: ctx.small || cw * (root.devicePixelRatio || 1) <= 720 };
    var html = header(board, ctx, o) + '<div class="pn-fit pn-cards" style="--cw:' + cw + 'px">';
    for (i = 0; i < items.length; i++) {
      var it = items[i].it, m = find(ctx.media, it.imageId);
      html += '<article class="' + itemClass(it) + ' pn-card" data-st style="width:' + cw + 'px;height:' + ch + 'px"><div class="pn-card-in">' +
        '<div class="pn-card-img' + (m ? ' is-foto' : '') + '">' + (m ? '<img src="' + photoUrl(m, pctx) + '" alt="">' : '<span class="pn-card-mono">' + esc(String(it.name || '?').charAt(0)) + '</span>') + soldHtml(it) + '</div>' +
        '<div class="pn-card-txt"><span class="pn-name">' + esc(it.name) + '</span>' +
        (o.showDesc !== false && it.desc ? '<span class="pn-desc">' + esc(it.desc) + '</span>' : '') +
        '<span class="pn-price">' + priceHtml(it, items[i].cat, ctx.settings) + '</span></div></div></article>';
    }
    return html + '</div>' + footer(board, ctx, o);
  }

  function tplVurgu(board, ctx, o, cats) {
    var feat = null, featCat = null, all = [];
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) {
      var it = cats[i].items[j];
      all.push(it);
      if (board.featuredItemId ? it.id === board.featuredItemId : (!feat && it.imageId)) { feat = it; featCat = cats[i]; }
    }
    if (!feat && cats.length) { feat = cats[0].items[0]; featCat = cats[0]; }
    var m = feat ? find(ctx.media, feat.imageId) : null;
    var rest = [];
    for (i = 0; i < cats.length; i++) {
      var items = [];
      for (j = 0; j < cats[i].items.length; j++) if (cats[i].items[j] !== feat) items.push(cats[i].items[j]);
      if (items.length) rest.push({ id: cats[i].id, name: cats[i].name, note: cats[i].note, priceLabels: cats[i].priceLabels, items: items });
    }
    var hero = '<div class="pn-hero' + (m ? '' : ' is-noimg') + '">' + (m ? '<img class="pn-hero-img" src="' + photoUrl(m, ctx) + '" alt="">' : '') +
      (feat ? '<div class="pn-hero-txt"><span class="pn-hero-kick">' + esc(board.featuredLabel || 'Bugün öneriyoruz') + '</span><h2 class="pn-hero-name">' + esc(feat.name) + '</h2>' +
        (feat.desc ? '<p class="pn-hero-desc">' + esc(feat.desc) + '</p>' : '') +
        '<span class="pn-hero-price">' + priceHtml(feat, featCat, ctx.settings) + '</span>' + soldHtml(feat) + '</div>' : '') + '</div>';
    var side = '<div class="pn-side">' + header(board, ctx, o) +
      '<div class="pn-fit pn-cols" data-cols="1">' + listCats(rest, ctx, o, 'leader', board) + '</div></div>';
    return hero + side;
  }

  function tplKampanya(board, ctx, o) {
    var pr = board.promo || {};
    var m = find(ctx.media, pr.imageId);
    return (m ? '<img class="pn-bgimg" src="' + photoUrl(m, ctx) + '" alt="">' : '<div class="pn-bands" aria-hidden="true"><i></i><i></i><i></i></div>') +
      '<div class="pn-promo">' +
      '<div class="pn-promo-top">' + logoHtml(ctx, o) + (pr.when ? '<span class="pn-when">' + esc(pr.when) + '</span>' : '') + '</div>' +
      '<div class="pn-promo-main"><h1 class="pn-title">' + esc(board.title || '') + '</h1>' +
      (board.subtitle ? '<p class="pn-sub">' + esc(board.subtitle) + '</p>' : '') +
      (pr.note ? '<p class="pn-note">' + esc(pr.note) + '</p>' : '') + '</div>' +
      (pr.badge ? '<div class="pn-badge"><span class="pn-badge-big">' + esc(pr.badge) + '</span>' + (pr.badgeNote ? '<span class="pn-badge-small">' + esc(pr.badgeNote) + '</span>' : '') + '</div>' : '') +
      '</div>';
  }

  // Fotoğraf / video panosu: görsel tam ekran, üstünde isteğe bağlı yazı.
  // Video kendiliğinden oynamaz; oynatıcı geçiş anında başlatır (önizlemede kapak görünür).
  function tplGorsel(board, ctx, o) {
    var m = find(ctx.media, board.mediaId);
    var contain = board.fit === 'contain';
    var media;
    if (!m) {
      media = '<div class="pn-g-bos"><p>Fotoğraf veya video seçilmedi.</p></div>';
    } else if (m.type === 'video') {
      var poster = m.poster ? ' poster="/medya/' + encodeURIComponent(m.poster) + '"' : '';
      var pre = ctx.player ? 'auto' : (m.poster ? 'none' : 'metadata');
      media = '<video class="pn-g-el' + (contain ? ' is-contain' : '') + '" src="' + mediaUrl(m) + (!ctx.player && !m.poster ? '#t=1' : '') +
        '" muted loop playsinline webkit-playsinline preload="' + pre + '"' + poster + '></video>';
    } else {
      media = '<img class="pn-g-el' + (contain ? ' is-contain' : '') + (o.motion === 'kenburns' ? ' pn-g-kb' : '') + '" src="' + photoUrl(m, ctx) + '" alt="">';
    }
    var pos = board.textPos || 'alt';
    var has = pos !== 'yok' && (board.title || board.subtitle || board.price);
    var text = has ? '<div class="pn-g-yazi pn-g-' + pos + '">' +
      (board.title ? '<h1 class="pn-title" data-st>' + esc(board.title) + '</h1>' : '') +
      (board.subtitle ? '<p class="pn-sub" data-st>' + esc(board.subtitle) + '</p>' : '') +
      (board.price ? '<span class="pn-g-fiyat" data-st>' + esc(board.price) + '</span>' : '') + '</div>' : '';
    return '<div class="pn-g-medya">' + media + '</div>' +
      (has ? '<div class="pn-g-golge pn-g-' + pos + '" aria-hidden="true"></div>' : '') +
      (o.showLogo === false ? '' : '<div class="pn-g-logo">' + logoHtml(ctx, o) + '</div>') + text;
  }

  // ---------------------------------------------------------------- Ana çizim

  function render(el, board, ctx) {
    ctx = ctx || {};
    var orientation = ctx.orientation === 'portrait' ? 'portrait' : 'landscape';
    ctx.orientation = orientation;
    var o = board.options || {};
    var pal = paletteFor(board, ctx.settings);
    var tpl = board.template || 'bistro';
    ekTags = {};
    var ozel = (ctx.catalog && ctx.catalog.tags) || [];
    for (var oi = 0; oi < ozel.length; oi++) ekTags[ozel[oi].id] = ozel[oi].name;
    var cats = categoriesFor(board, ctx.catalog);
    var body;

    if (tpl === 'gorsel') body = tplGorsel(board, ctx, o);
    else if (tpl === 'kampanya') body = tplKampanya(board, ctx, o);
    else if (!cats.length) body = header(board, ctx, o) + '<div class="pn-fit pn-empty"><p>Bu panoya henüz menü kategorisi seçilmedi.</p></div>';
    else if (tpl === 'manset') body = tplManset(board, ctx, o, cats);
    else if (tpl === 'fiyat') body = tplFiyat(board, ctx, o, cats);
    else if (tpl === 'vitrin') body = tplVitrin(board, ctx, o, cats);
    else if (tpl === 'vurgu') body = tplVurgu(board, ctx, o, cats);
    else if (tpl === 'tahta') body = tplList(board, ctx, o, cats, 'gap', '');
    else body = tplList(board, ctx, o, cats, tpl === 'bistro' ? 'leader' : 'gap', '');

    var size = orientation === 'portrait' ? { w: H, h: W } : { w: W, h: H };
    var style = '--bg:' + pal.bg + ';--sf:' + pal.sf + ';--ink:' + pal.ink + ';--mu:' + pal.mu + ';--ac:' + pal.ac + ';--ac2:' + pal.ac2 +
      ';--k:1;width:' + size.w + 'px;height:' + size.h + 'px';
    var dark = lum(pal.bg) < 0.3;
    el.innerHTML = '<div lang="tr" class="pn pn-t-' + tpl + ' pn-' + orientation + (dark ? ' is-dark' : ' is-light') + '" style="' + style + '">' + stagger(body) + '</div>';
    var stage = el.firstChild;
    var delayed = stage.querySelectorAll('[data-d]');
    for (var di = 0; di < delayed.length; di++) {
      var ms = delayed[di].getAttribute('data-d') + 'ms';
      delayed[di].style.webkitAnimationDelay = ms;
      delayed[di].style.animationDelay = ms;
    }
    var result = fitCached(stage, orientation + tpl + body);
    if (tpl === 'tahta') {
      var t = stage.querySelector('.pn-title');
      if (t) t.insertAdjacentHTML('afterend', CHALK_LINE);
    }
    return { stage: stage, fit: result.k, overflow: result.overflow };
  }

  function overflows(node) {
    return node.scrollHeight > node.clientHeight + 2 || node.scrollWidth > node.clientWidth + 2;
  }

  // Yazı ölçeğini (--k) içerik sığana kadar ayarlar: az ürün büyük, çok ürün küçük yazılır.
  function fit(stage) {
    var body = stage.querySelector('.pn-fit');
    if (!body) return { k: 1, overflow: false };
    var lo = 0.5, hi = stage.className.indexOf('pn-portrait') >= 0 ? 2.1 : 1.7, k = 1;
    for (var i = 0; i < 9; i++) {
      var mid = (lo + hi) / 2;
      stage.style.setProperty('--k', mid.toFixed(3));
      if (overflows(body)) hi = mid; else lo = mid;
    }
    k = lo;
    stage.style.setProperty('--k', k.toFixed(3));
    return { k: k, overflow: overflows(body) };
  }

  // Aynı pano her çizildiğinde ölçek yeniden aranmasın (her arama 9 kez yerleşim hesaplatır).
  // Yazı tipleri veya logo henüz inmediyse ölçü geçicidir, saklanmaz.
  var fits = {}, fitCount = 0;
  function fitCached(stage, key) {
    var hit = fits[key];
    if (hit) { stage.style.setProperty('--k', hit.k.toFixed(3)); return hit; }
    var r = fit(stage);
    var logo = stage.querySelector('img.pn-logo');
    if (document.fonts && document.fonts.status === 'loaded' && stage.isConnected && stage.clientWidth && (!logo || logo.complete)) {
      if (++fitCount > 200) { fits = {}; fitCount = 1; }
      fits[key] = r;
    }
    return r;
  }

  // Bir kutunun içine, kutuya sığacak şekilde ölçeklenmiş pano yerleştirir (önizlemeler için).
  function mount(box, board, ctx) {
    var portrait = ctx.orientation === 'portrait';
    var w = portrait ? H : W, h = portrait ? W : H;
    var holder = box.querySelector('.pn-holder');
    if (!holder) {
      box.innerHTML = '';
      holder = document.createElement('div');
      holder.className = 'pn-holder';
      // Önce mutlak konum: 1920 px genişlikteki pano, kutunun ölçüsünü şişirmesin.
      holder.style.position = 'absolute';
      holder.style.left = '0';
      holder.style.top = '0';
      holder.style.transformOrigin = '0 0';
      holder.style.transform = 'scale(0.1)';
      box.appendChild(holder);
    }
    var bw = box.clientWidth, bh = box.clientHeight;
    holder.style.width = w + 'px';
    holder.style.height = h + 'px';
    var scale = Math.min(bw / w, bh / h) || 0.1;
    ctx.small = Math.max(bw, bh) * Math.min(root.devicePixelRatio || 1, 2) <= 1000;
    var r = render(holder, board, ctx);
    holder.style.transform = 'scale(' + scale + ')';
    holder.style.left = ((bw - w * scale) / 2) + 'px';
    holder.style.top = ((bh - h * scale) / 2) + 'px';
    r.scale = scale;
    return r;
  }

  root.Pano = {
    W: W, H: H,
    palettes: PALETTES,
    templates: TEMPLATES,
    tags: TAGS,
    render: render,
    mount: mount,
    fit: fit,
    paletteFor: paletteFor,
    completePalette: completePalette,
    contrast: contrast,
    lum: lum,
    mix: mix,
    find: find,
    esc: esc,
    mediaUrl: mediaUrl
  };
})(window);
