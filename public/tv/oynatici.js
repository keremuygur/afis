/* Menü Ekran · TV oynatıcısı
 * Eski Smart TV tarayıcılarında da çalışsın diye ES5 ile yazıldı.
 * Sunucuya ulaşamazsa son aldığı içerikle döngüye devam eder.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------ Başlangıç bilgileri
  var Q = {};
  location.search.replace(/^\?/, '').split('&').forEach(function (p) {
    if (!p) return;
    var i = p.indexOf('=');
    var k = decodeURIComponent(i < 0 ? p : p.slice(0, i));
    Q[k] = i < 0 ? '' : decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' '));
  });
  var PREVIEW = Q.onizleme || '';
  var LINK = Q.ekran || '';

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function randId() {
    var s = '';
    for (var i = 0; i < 16; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36));
    return s;
  }

  var deviceId = PREVIEW ? 'onz' + randId() : (Q.cihaz || store('me_cihaz'));
  if (!deviceId) { deviceId = 'tv' + randId(); store('me_cihaz', deviceId); }

  var qs = (LINK ? '?ekran=' + encodeURIComponent(LINK) : '') +
    (PREVIEW ? '?onizleme=' + encodeURIComponent(PREVIEW) + '&yon=' + encodeURIComponent(Q.yon || '') : '');
  var API = '/api/cihaz/' + deviceId;

  var $ = function (id) { return document.getElementById(id); };
  var sahne = $('sahne');

  var bundle = null;
  var offset = 0;            // sunucu saati - cihaz saati
  var current = null;        // { item, layer, timer, startedAt, key }
  var takeover = null;       // { item, until }
  var blackout = false;
  var bootAt = Date.now();
  var lastLoadOk = Date.now();
  var failCount = 0;

  // ------------------------------------------------------------ Ağ
  function request(method, url, body, cb) {
    var x = new XMLHttpRequest();
    x.open(method, url, true);
    x.timeout = 15000;
    x.withCredentials = true;
    if (body) x.setRequestHeader('Content-Type', 'application/json');
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      var data = null;
      try { data = JSON.parse(x.responseText); } catch (e) {}
      if (cb) cb(x.status >= 200 && x.status < 300 ? null : (x.status || 'ag'), data);
      cb = null;
    };
    x.ontimeout = function () { if (cb) cb('zaman'); cb = null; };
    x.send(body ? JSON.stringify(body) : null);
  }

  function now() { return Date.now() + offset; }

  // Sunucunun yerel saati (zamanlamalar işletmenin saatine göre çalışsın)
  function serverClock() {
    var tz = bundle && bundle.tzOffset != null ? bundle.tzOffset : new Date().getTimezoneOffset();
    var d = new Date(now() - tz * 60000);
    return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), hour: d.getUTCHours() };
  }

  // ------------------------------------------------------------ Sahne yerleşimi
  function screen() { return bundle && bundle.screen; }

  function layout() {
    var s = screen();
    var portrait = s && s.orientation === 'portrait';
    var w = portrait ? 1080 : 1920, h = portrait ? 1920 : 1080;
    var rot = (s && +s.rotate) || 0;
    var vw = window.innerWidth, vh = window.innerHeight;
    var aw = rot === 90 || rot === 270 ? vh : vw;
    var ah = rot === 90 || rot === 270 ? vw : vh;
    var k = Math.min(aw / w, ah / h);
    sahne.style.width = w + 'px';
    sahne.style.height = h + 'px';
    sahne.style.marginLeft = (-w / 2) + 'px';
    sahne.style.marginTop = (-h / 2) + 'px';
    var t = 'rotate(' + rot + 'deg) scale(' + k + ')';
    sahne.style.webkitTransform = t;
    sahne.style.transform = t;
  }
  window.addEventListener('resize', function () { layout(); });

  // ------------------------------------------------------------ Yayın listesi çözümü
  function find(list, id) { return Pano.find(list, id); }

  function toMin(hhmm) {
    var m = /^(\d{1,2}):(\d{2})/.exec(hhmm || '');
    return m ? (+m[1]) * 60 + (+m[2]) : null;
  }

  function inWindow(rule, clock) {
    if (!rule) return true;
    if (rule.days && rule.days.length && rule.days.indexOf(clock.day) < 0) {
      // Gece yarısını geçen aralıkta dünün günü de geçerli olabilir
      var from0 = toMin(rule.from), to0 = toMin(rule.to);
      var prevDay = (clock.day + 6) % 7;
      if (!(from0 != null && to0 != null && to0 < from0 && clock.min < to0 && rule.days.indexOf(prevDay) >= 0)) return false;
    }
    var from = toMin(rule.from), to = toMin(rule.to);
    if (from == null || to == null || from === to) return true;
    if (from < to) return clock.min >= from && clock.min < to;
    return clock.min >= from || clock.min < to; // gece yarısını geçen aralık
  }

  function activePlaylist() {
    var s = screen();
    if (!s) return null;
    var clock = serverClock();
    var rules = s.schedule || [];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i].playlistId && inWindow(rules[i], clock)) {
        var p = find(bundle.playlists, rules[i].playlistId);
        if (p) return p;
      }
    }
    return find(bundle.playlists, s.playlistId);
  }

  function resolveRef(item) {
    if (item.type === 'board') return find(bundle.boards, item.refId);
    return find(bundle.media, item.refId);
  }

  function playableItems() {
    var pl = activePlaylist();
    if (!pl) return { pl: null, items: [] };
    var clock = serverClock();
    var out = [];
    for (var i = 0; i < (pl.items || []).length; i++) {
      var it = pl.items[i];
      if (it.enabled === false) continue;
      if (!resolveRef(it)) continue;
      if (it.schedule && !inWindow(it.schedule, clock)) continue;
      out.push(it);
    }
    return { pl: pl, items: out };
  }

  // ------------------------------------------------------------ Katman oluşturma
  function ctx() {
    var s = screen();
    return { player: true, catalog: bundle.catalog, settings: bundle.settings, media: bundle.media, orientation: s && s.orientation === 'portrait' ? 'portrait' : 'landscape' };
  }

  // Geçiş süreleri (ms). Çıkan katman girenle aynı anda biter.
  var TR_MS = { fade: 650, slide: 750, up: 750, zoom: 650, wipe: 750, none: 0 };
  var PREP_LEAD = 2500; // sıradaki öğe geçişten bu kadar önce hazırlanır
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Katman = tam ekran kutu; içerik her zaman .ic içinde (perde geçişi için gerekli).
  function buildLayer(item, done) {
    var ref = resolveRef(item);
    var layer = document.createElement('div');
    layer.className = 'katman bekle';
    var ic = document.createElement('div');
    ic.className = 'ic';
    layer.appendChild(ic);
    sahne.appendChild(layer);
    layer._ic = ic;
    var finished = false;
    var finish = function (info) {
      if (finished) return;
      finished = true;
      done(layer, info || {});
    };
    var guard = setTimeout(function () { finish({ slow: true }); }, 6000);

    if (!ref) { clearTimeout(guard); finish({ error: 'İçerik bulunamadı' }); return; }

    if (item.type === 'board') {
      try {
        var r = Pano.render(ic, ref, ctx());
        layer._stage = r.stage;
        var bv = r.stage.querySelector('video');
        if (bv) {
          // Video panosu: video tamponlanınca hazır say
          layer._video = bv;
          bv.muted = true;
          bv.oncanplay = function () { clearTimeout(guard); finish({}); };
          bv.onerror = function () { clearTimeout(guard); finish({ error: 'Video açılamadı' }); };
          try { bv.load(); } catch (e) {}
          return;
        }
        clearTimeout(guard);
        finish({ overflow: r.overflow, fit: r.fit });
      } catch (e) {
        clearTimeout(guard);
        finish({ error: String(e && e.message || e) });
      }
      return;
    }

    var url = Pano.mediaUrl(ref);
    var fitMode = item.fit || 'cover';
    if (ref.type === 'video') {
      var v = document.createElement('video');
      v.muted = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.preload = 'auto';
      v.loop = item.duration > 0; // sabit süreli videoyu süre bitene kadar döndür
      if (ref.poster) v.poster = '/medya/' + encodeURIComponent(ref.poster);
      if (fitMode === 'contain') v.className = 'sigdir';
      v.oncanplay = function () { clearTimeout(guard); finish({}); };
      v.onerror = function () { clearTimeout(guard); finish({ error: 'Video açılamadı' }); };
      v.src = url;
      ic.appendChild(v);
      layer._video = v;
      try { v.load(); } catch (e) {}
    } else {
      var img = document.createElement('img');
      if (fitMode === 'contain') img.className = 'sigdir';
      if (item.motion === 'kenburns') img.className += ' kb';
      img.onload = function () {
        clearTimeout(guard);
        if (fitMode === 'contain') ic.insertBefore(blurFill(img), img);
        // Görseli geçişten önce çöz; yoksa ilk karede çözülür ve geçiş takılır
        if (img.decode) img.decode().then(function () { finish({}); }, function () { finish({}); });
        else finish({});
      };
      img.onerror = function () { clearTimeout(guard); finish({ error: 'Fotoğraf açılamadı' }); };
      img.src = url;
      ic.appendChild(img);
      if (item.motion === 'kenburns') layer._kenburns = true;
    }
  }

  // Sığdırılan fotoğrafın kenarları için bulanık dolgu: fotoğraf bir kez küçük bir tuvale
  // çizilir, CSS ile büyütülür. Her karede filtre hesaplanmaz; zayıf TV'de de akıcı kalır.
  function blurFill(img) {
    var c = document.createElement('canvas');
    c.className = 'bulanik';
    c.width = 64; c.height = 36;
    try {
      var g = c.getContext('2d');
      var iw = img.naturalWidth || 16, ih = img.naturalHeight || 9;
      var k = Math.max(64 / iw, 36 / ih);
      var w = iw * k, h = ih * k;
      if ('filter' in g) g.filter = 'blur(2px)';
      g.drawImage(img, (64 - w) / 2 - 2, (36 - h) / 2 - 2, w + 4, h + 4);
      if ('filter' in g) g.filter = 'none';
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(0, 0, 64, 36);
    } catch (e) {}
    return c;
  }

  function dropLayer(layer) {
    if (!layer) return;
    var v = layer.querySelector && layer.querySelector('video');
    if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
    if (layer.parentNode) layer.parentNode.removeChild(layer);
  }

  // ------------------------------------------------------------ Oynatma
  var advanceTimer = null;
  var prepTimer = null;
  var busy = false;
  var prepared = null; // { item, key, layer, info, ready, wait }

  function itemLabel(item) {
    var ref = bundle && resolveRef(item);
    return ref ? ref.name : '';
  }

  function nextItem() {
    if (takeover && takeover.until > now()) return takeover.item;
    takeover = null;
    var r = playableItems();
    if (!r.items.length) return null;
    var idx = -1;
    if (current && current.item) {
      for (var i = 0; i < r.items.length; i++) if (r.items[i].id === current.item.id) { idx = i; break; }
      if (idx < 0 && current.plIndex != null) idx = current.plIndex - 1;
    }
    var n = (idx + 1) % r.items.length;
    var it = r.items[n];
    it._pl = r.pl;
    it._index = n;
    return it;
  }

  function discardPrepared() {
    if (prepared && prepared.layer) dropLayer(prepared.layer);
    prepared = null;
  }

  // Sıradaki öğeyi görünmez bir katmanda önceden çizer: pano yerleşimi, yazı sığdırma,
  // fotoğraf çözme ve video tamponlama geçiş anına kalmaz.
  function prepareNext() {
    clearTimeout(prepTimer);
    if (!bundle || !screen() || blackout) return;
    var item = nextItem();
    if (!item || (current && current.item && item.id === current.item.id && !item._takeover)) return;
    discardPrepared();
    var p = { item: item, key: renderKey(item), layer: null, info: null, ready: false, wait: null };
    prepared = p;
    buildLayer(item, function (layer, info) {
      if (prepared !== p) { dropLayer(layer); return; }
      p.layer = layer; p.info = info; p.ready = true;
      if (p.wait) { var w = p.wait; p.wait = null; w(layer, info); }
    });
  }

  function samePrepared(item) {
    return prepared && prepared.item.id === item.id && prepared.item.refId === item.refId &&
      prepared.key === renderKey(item) && !(prepared.info && prepared.info.error);
  }

  function advance() {
    clearTimeout(advanceTimer);
    clearTimeout(prepTimer);
    if (busy || !bundle || !screen()) return;
    var item = nextItem();
    if (!item) { discardPrepared(); showIdle(); return; }
    busy = true;
    var go = function (layer, info) {
      busy = false;
      prepared = null;
      start(item, layer, info);
    };
    if (samePrepared(item)) {
      var p = prepared;
      p.item = item;
      if (p.ready) go(p.layer, p.info);
      else p.wait = go;
      return;
    }
    discardPrepared();
    buildLayer(item, go);
  }

  function start(item, layer, info) {
    if (info.error) {
      dropLayer(layer);
      report({ error: info.error, itemId: item.id, label: itemLabel(item) });
      // Hatalı öğeyi atla, sonsuz döngüye girmemek için kısa bekle
      current = { item: item, layer: null, plIndex: item._index };
      advanceTimer = setTimeout(advance, 1500);
      return;
    }
    swapIn(layer, item);
    var dur = Math.max(3, +item.duration || 10);
    var ref = resolveRef(item);
    if (layer._video) {
      var v = layer._video;
      var pr = v.play();
      if (pr && pr.catch) pr.catch(function () {});
      if (!(+item.duration > 0)) {
        // Video sonuna kadar oynar
        v.onended = function () { advance(); };
        dur = (v.duration && isFinite(v.duration) ? v.duration : (ref.duration || 60)) + 4;
      }
    }
    if (item._takeover) dur = Math.max(3, (item._until - now()) / 1000);
    current = { item: item, layer: layer, startedAt: now(), duration: dur, plIndex: item._index, key: renderKey(item) };
    advanceTimer = setTimeout(advance, dur * 1000);
    var tr = TR_MS[item.transition] != null ? TR_MS[item.transition] : TR_MS.fade;
    prepTimer = setTimeout(prepareNext, Math.max(tr + 400, dur * 1000 - PREP_LEAD));
    report({
      itemId: item.id, type: item.type, refId: item.refId, label: itemLabel(item),
      playlistId: item._pl ? item._pl.id : null, playlistName: item._pl ? item._pl.name : null,
      duration: dur, overflow: !!info.overflow, takeover: !!item._takeover
    });
  }

  function swapIn(layer, item) {
    var tr = TR_MS[item.transition] != null ? item.transition : 'fade';
    var old = [];
    for (var i = 0; i < sahne.children.length; i++) {
      var c = sahne.children[i];
      if (c !== layer && (!prepared || c !== prepared.layer)) old.push(c);
    }
    if (!old.length) tr = 'none';
    if (REDUCED && tr !== 'none') tr = 'fade';
    var ms = TR_MS[tr];
    layer.className = 'katman' + (layer._kenburns ? ' kenburns' : '') + (tr !== 'none' ? ' gir gir-' + tr : '');
    for (var j = 0; j < old.length; j++) old[j].className += ' cik cik-' + tr;

    // Pano satırları: ekran yerinde belirirken (solma, yakınlaşma) sırayla gelir;
    // ekran kayarak gelirken tek parça kalır, iki hareket yarışmasın.
    if (layer._stage) {
      var st = layer._stage;
      if (tr === 'slide' || tr === 'up' || tr === 'wipe') st.className += ' pn-play pn-sakin';
      else if (tr === 'none') st.className += ' pn-play';
      else setTimeout(function () { st.className += ' pn-play'; }, Math.round(ms * 0.25));
      // Satırlar oynatılırken görünmesinler diye: pn-play eklenene kadar gizli tut
      if (tr === 'fade' || tr === 'zoom') st.className += ' pn-bekle';
    }

    setTimeout(function () {
      for (var k = 0; k < old.length; k++) dropLayer(old[k]);
      // Geçiş bitti: katmanı sıradan hale getir (GPU katmanı serbest kalsın)
      layer.className = 'katman' + (layer._kenburns ? ' kenburns' : '');
    }, ms + 60);
  }

  function showIdle() {
    clearTimeout(prepTimer); prepared = null; sahne.innerHTML = '';
    var s = bundle && bundle.settings;
    var logo = s && find(bundle.media, s.logoId);
    var box = document.createElement('div');
    box.className = 'bos';
    box.innerHTML = logo ? '<img src="' + Pano.mediaUrl(logo) + '" alt="">' : '<span>' + Pano.esc(s ? s.businessName : '') + '</span>';
    sahne.appendChild(box);
    current = null;
    report({ idle: true, label: 'Yayın listesi boş' });
    advanceTimer = setTimeout(advance, 15000);
  }

  // Bir panonun görünümünü etkileyen verinin özeti; değişirse yerinde yeniden çizilir.
  function renderKey(item) {
    if (!bundle || item.type !== 'board') return '';
    var b = resolveRef(item);
    var s = bundle.settings;
    // Fotoğraf/video panosu menüye bağlı değil: fiyat değişince videoyu baştan başlatma
    var cat = b && b.template === 'gorsel' ? find(bundle.media, b.mediaId) : bundle.catalog;
    return JSON.stringify([b, cat, s.currency, s.currencyAfter, s.logoId, s.customPalettes, s.tagline, s.businessName, screen().orientation]);
  }

  function refreshCurrent() {
    if (!current || !current.item || !current.layer) return advance();
    var item = current.item;
    if (item._takeover) return;
    // Öğe listeden çıkarıldıysa veya liste değiştiyse hemen geç
    var r = playableItems();
    var still = false;
    for (var i = 0; i < r.items.length; i++) if (r.items[i].id === item.id) { still = true; item = r.items[i]; item._pl = r.pl; item._index = i; }
    if (!still) return advance();
    if (item.type === 'board') {
      var key = renderKey(item);
      if (key !== current.key) {
        var res = Pano.render(current.layer._ic || current.layer, resolveRef(item), ctx());
        current.layer._stage = res.stage;
        var nv = res.stage.querySelector('video');
        if (nv) {
          current.layer._video = nv;
          nv.muted = true;
          var pp = nv.play();
          if (pp && pp.catch) pp.catch(function () {});
        }
        current.key = key;
        current.item = item;
      }
    }
  }

  // ------------------------------------------------------------ Paket yükleme
  function applyBundle(b, fromCache) {
    var firstTime = !bundle;
    var oldScreen = bundle && bundle.screen;
    bundle = b;
    if (!fromCache && b.serverTime) offset = b.serverTime - Date.now();
    if (!PREVIEW && !fromCache) { try { store('me_paket', JSON.stringify(b)); } catch (e) {} }
    $('eslestir').hidden = true;
    var s = b.screen;
    var layoutChanged = !oldScreen || oldScreen.orientation !== s.orientation || oldScreen.rotate !== s.rotate;
    layout();
    preload();
    if (firstTime || layoutChanged) {
      clearTimeout(prepTimer); prepared = null; sahne.innerHTML = '';
      current = null;
      waitFonts(advance);
    } else {
      refreshCurrent();
      // Önceden hazırlanan katman eski veriyle çizildiyse yeniden hazırla
      if (prepared && prepared.key !== renderKey(prepared.item)) prepareNext();
    }
  }

  var loading = false;
  function loadBundle() {
    if (loading) return;
    loading = true;
    request('GET', API + '/paket' + qs, null, function (err, data) {
      loading = false;
      setOffline(!!err);
      if (err) {
        failCount++;
        if (!bundle) {
          var cached = !PREVIEW && store('me_paket');
          if (cached) { try { applyBundle(JSON.parse(cached), true); } catch (e) {} }
        }
        setTimeout(loadBundle, Math.min(30000, 2000 * failCount));
        return;
      }
      failCount = 0;
      lastLoadOk = Date.now();
      if (data && data.paired === false) return showPair(data.code);
      if (data) applyBundle(data, false);
    });
  }

  function preload() {
    var r = playableItems();
    for (var i = 0; i < r.items.length; i++) {
      var ref = resolveRef(r.items[i]);
      if (r.items[i].type !== 'board' && ref && ref.type === 'image') { var im = new Image(); im.src = Pano.mediaUrl(ref); }
    }
  }

  function waitFonts(cb) {
    var done = false;
    var go = function () { if (!done) { done = true; cb(); } };
    try {
      if (document.fonts && document.fonts.load) {
        var fams = ['Abril', 'Merri', 'Oswald', 'Franklin', 'Work', 'Eczar', 'Mont'];
        var ps = fams.map(function (f) { return document.fonts.load('40px "' + f + '"'); });
        Promise.all(ps).then(go, go);
        setTimeout(go, 2500);
        return;
      }
    } catch (e) {}
    setTimeout(go, 1200);
  }

  // ------------------------------------------------------------ Eşleştirme
  function showPair(code) {
    $('eslestir').hidden = false;
    $('es-kod').textContent = code || '····';
    $('es-adres').textContent = location.host + '/yonetim';
    clearTimeout(prepTimer); prepared = null; sahne.innerHTML = '';
    bundle = null;
    current = null;
    clearTimeout(advanceTimer);
    report({ pairing: true, code: code });
  }

  // ------------------------------------------------------------ Durum bildirimi
  function report(extra) {
    if (PREVIEW) return;
    var s = screen();
    var body = {
      screenId: s ? s.id : null, version: bundle ? bundle.version : null, blackout: blackout,
      w: window.innerWidth, h: window.innerHeight, uptime: Math.round((Date.now() - bootAt) / 1000)
    };
    for (var k in extra) body[k] = extra[k];
    if (current && current.item && !extra.itemId && !extra.pairing && !extra.idle) {
      body.itemId = current.item.id; body.label = itemLabel(current.item); body.type = current.item.type;
    }
    request('POST', API + '/durum' + qs, body, function () {});
  }
  setInterval(function () { report({}); }, 30000);

  // ------------------------------------------------------------ Komutlar
  function command(c) {
    if (!c || !c.action) return;
    if (c.action === 'next') { takeover = null; advance(); }
    else if (c.action === 'reload') { location.reload(); }
    else if (c.action === 'identify') {
      var s = screen();
      $('tani-ad').textContent = s ? s.name : 'Bu ekran';
      $('tani-alt').textContent = s ? (s.orientation === 'portrait' ? 'Dikey' : 'Yatay') + ' · ' + window.innerWidth + '×' + window.innerHeight : '';
      $('tani').hidden = false;
      clearTimeout(command._t);
      command._t = setTimeout(function () { $('tani').hidden = true; }, 8000);
    }
    else if (c.action === 'blackout') {
      blackout = !!c.on;
      $('karart').hidden = !blackout;
      var v = current && current.layer && current.layer._video;
      if (v) { try { if (blackout) v.pause(); else v.play(); } catch (e) {} }
      report({});
    }
    else if (c.action === 'show' && c.refId) {
      var until = now() + Math.max(5, +c.duration || 30) * 1000;
      takeover = { item: { id: 'anlik-' + c.refId, type: c.type === 'board' ? 'board' : 'media', refId: c.refId, duration: c.duration, transition: c.transition || 'zoom', fit: c.fit, _takeover: true, _until: until }, until: until };
      takeover.item._until = until;
      advance();
    }
    else if (c.action === 'refresh') { loadBundle(); }
  }

  // ------------------------------------------------------------ Canlı bağlantı
  var es = null;
  var syncTimer = null;
  function connect() {
    if (!window.EventSource) {
      setInterval(loadBundle, 15000);
      return;
    }
    try { es = new EventSource(API + '/akis' + qs); } catch (e) { setInterval(loadBundle, 15000); return; }
    es.addEventListener('sync', function () {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(loadBundle, 200 + Math.random() * 600);
    });
    es.addEventListener('paired', function () { loadBundle(); });
    es.addEventListener('cmd', function (e) {
      var c = null;
      try { c = JSON.parse(e.data); } catch (x) {}
      command(c);
    });
    es.addEventListener('hello', function () {
      setOffline(false);
      // Bağlantı geri geldiyse kaçırılan değişiklikleri al
      if (Date.now() - lastLoadOk > 5000) loadBundle();
    });
    es.onerror = function () { setOffline(true); };
  }

  function setOffline(off) {
    if (!PREVIEW) $('cevrimdisi').hidden = !off;
  }

  // Güvenlik ağı: canlı bağlantı sessizce kopsa bile beş dakikada bir yenile
  setInterval(loadBundle, 5 * 60 * 1000);

  // Uzun süre açık kalan TV tarayıcılarının belleği dolmasın: gece 04:00'te sayfayı tazele
  setInterval(function () {
    if (PREVIEW || !bundle) return;
    if (Date.now() - bootAt > 20 * 3600 * 1000 && serverClock().hour === 4) location.reload();
  }, 60 * 1000);

  // Hata olursa döngü durmasın
  window.onerror = function (msg) {
    report({ error: String(msg).slice(0, 200) });
    if (!busy) { clearTimeout(advanceTimer); advanceTimer = setTimeout(advance, 3000); }
  };

  // ------------------------------------------------------------ Tam ekran
  function fullscreen() {
    var d = document.documentElement;
    var f = d.requestFullscreen || d.webkitRequestFullscreen || d.mozRequestFullScreen || d.msRequestFullscreen;
    if (f && !(document.fullscreenElement || document.webkitFullscreenElement)) { try { f.call(d); } catch (e) {} }
    $('ipucu').hidden = true;
  }
  if (!PREVIEW) {
    document.addEventListener('keydown', function (e) {
      if (e.keyCode === 13 || e.keyCode === 32 || e.key === 'Enter') fullscreen();
    });
    document.addEventListener('click', fullscreen);
    var canFs = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
    if (canFs && window.innerHeight < window.screen.height - 40) {
      $('ipucu').hidden = false;
      setTimeout(function () { $('ipucu').hidden = true; }, 8000);
    }
  } else {
    document.body.style.cursor = 'default';
  }

  // ------------------------------------------------------------ Başlat
  layout();
  request('GET', API + '/merhaba' + qs, null, function (err, data) {
    if (err) {
      // Sunucu kapalı: varsa son içerikle başla
      var cached = !PREVIEW && store('me_paket');
      if (cached) { try { applyBundle(JSON.parse(cached), true); } catch (e) {} }
      setOffline(true);
      setTimeout(loadBundle, 3000);
    } else if (data && !data.paired && !PREVIEW) {
      showPair(data.code);
    } else {
      loadBundle();
    }
    connect();
  });
})();
