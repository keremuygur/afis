/* Afiş · TV oynatıcısı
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
  var GECIS = PREVIEW && Q.gecis || ''; // panelde geliş biçimi denenen içerik
  var LINK = Q.ekran || '';
  // Android TV uygulaması (android/): kumanda tuşları ve önbellek uygulamadan gelir
  var ANDROID = !PREVIEW && window.AfisAndroid ? window.AfisAndroid : null;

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
  // Aynı tarayıcıda iki ekranın adresi açıksa her biri ayrı cihazdır; kumanda komutları karışmaz
  if (LINK && !PREVIEW && !Q.cihaz) deviceId += '-' + LINK;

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
  // Tam ekrana geçince ölçek değişir: hazır boyanmış katmanlar bir kez yeni ölçekte boyanır.
  var olcuTimer = null;
  window.addEventListener('resize', function () {
    layout();
    clearTimeout(olcuTimer);
    sahne.className = 'sahne yeni-olcu';
    olcuTimer = setTimeout(function () { sahne.className = 'sahne'; }, 200);
  });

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
    if (GECIS) return gecisDenemesi(pl);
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

  // Panelde geliş biçimi denenirken: önceki içerik kısa bir süre, ardından denenen içerik seçilen
  // biçimle gelir ve ekranda kalır. Saat kuralı ve kapalı olma burada sayılmaz.
  function kopya(o, ek) {
    var y = {}, k;
    for (k in o) if (o.hasOwnProperty(k)) y[k] = o[k];
    for (k in ek) y[k] = ek[k];
    return y;
  }
  function gecisDenemesi(pl) {
    var list = [], i, hedefIdx = -1;
    for (i = 0; i < (pl.items || []).length; i++) if (resolveRef(pl.items[i])) list.push(pl.items[i]);
    for (i = 0; i < list.length; i++) if (list[i].id === GECIS) hedefIdx = i;
    if (hedefIdx < 0) return { pl: pl, items: [] };
    var once = list[(hedefIdx - 1 + list.length) % list.length], bu = list[hedefIdx];
    return { pl: pl, items: [
      kopya(once, { id: 'gecis-once', duration: 2, transition: 'none', schedule: null }),
      kopya(bu, { id: 'gecis-bu', duration: 3600, transition: TR_MS[Q.tr] != null ? Q.tr : bu.transition, schedule: null })
    ] };
  }

  // ------------------------------------------------------------ Katman oluşturma
  function ctx() {
    var s = screen();
    return { player: true, catalog: bundle.catalog, settings: bundle.settings, media: bundle.media, orientation: s && s.orientation === 'portrait' ? 'portrait' : 'landscape' };
  }

  // Geçiş süreleri (ms). Çıkan katman girenle aynı anda biter.
  var TR_MS = { fade: 650, black: 900, slide: 750, left: 750, up: 750, down: 750, push: 750, pushup: 750, wipe: 750, wipeup: 750, zoom: 650, zoomout: 700, none: 0 };
  // Bu geçişlerde pano tek parça gelir; satırlar ayrıca kaymaz
  var TEK_PARCA = { slide: 1, left: 1, up: 1, down: 1, push: 1, pushup: 1, wipe: 1, wipeup: 1 };
  var ROW_LAG = 160;    // solma ve yakınlaşmada satırlar bu kadar sonra başlar
  var ROWS_END = 1900;  // en geç satır (ve neon başlığın yanması) bittiğinde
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
    layer._key = renderKey(item); // hangi veriyle çizildi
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
        rowsReady(r.stage, trOf(item));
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
        waitImages(r.stage, function () { clearTimeout(guard); finish({ overflow: r.overflow, fit: r.fit }); });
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

  // Panodaki fotoğraflar inip çözülmeden pano "hazır" sayılmaz; yoksa geçiş sırasında belirirler.
  function waitImages(stage, cb) {
    var imgs = stage.querySelectorAll('img'), left = imgs.length;
    if (!left) return cb();
    var one = function () { if (--left === 0) cb(); };
    var ready = function (im) { if (im.decode) im.decode().then(one, one); else one(); };
    for (var i = 0; i < imgs.length; i++) (function (im) {
      if (im.complete) return ready(im);
      im.onload = function () { im.onload = im.onerror = null; ready(im); };
      im.onerror = function () { im.onload = im.onerror = null; one(); };
    })(imgs[i]);
  }

  function trOf(item) {
    var tr = TR_MS[item.transition] != null ? item.transition : 'fade';
    return REDUCED && tr !== 'none' ? 'fade' : tr;
  }

  // Ekran yerinde belirirken (solma, yakınlaşma) satırlar sırayla gelir; kayarken pano tek parçadır.
  // Satır gecikmeleri burada, geçiş başlamadan yazılır: geçişin ortasında stil değişmez.
  function rowsReady(stage, tr) {
    if (TEK_PARCA[tr]) { stage.className += ' pn-sakin'; return; }
    if (tr === 'none') return;
    stage.className += ' pn-hazir';
    var rows = stage.querySelectorAll('[data-d]');
    for (var i = 0; i < rows.length; i++) {
      // Kararıp açılmada içerik geçişin ortasında görünmeye başlar
      var ms = (+rows[i].getAttribute('data-d') + ROW_LAG + (tr === 'black' ? TR_MS.black / 2 : 0)) + 'ms';
      rows[i].style.webkitAnimationDelay = ms;
      rows[i].style.animationDelay = ms;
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
  var paused = false;  // kumandadan donduruldu
  var queued = 0;      // hazırlık sürerken basılan ileri (1) / geri (-1)

  function itemLabel(item) {
    var ref = bundle && resolveRef(item);
    return ref ? ref.name : '';
  }

  var hedef = null;
  function nextItem(step) {
    if (takeover && takeover.until > now()) return takeover.item;
    takeover = null;
    var r = playableItems();
    if (!r.items.length) return null;
    var n = 0, idx = -1;
    if (current && current.item) {
      for (var i = 0; i < r.items.length; i++) if (r.items[i].id === current.item.id) { idx = i; break; }
      // Listede yoksa (silindi ya da anlık gösterim bitti) kaldığı sıradan sürer
      if (idx >= 0) n = idx + (step === -1 ? -1 : 1);
      else if (current.plIndex != null) n = current.plIndex + (step === -1 ? -1 : 0);
    }
    // Panelde zaman çizelgesinden seçilen içerik
    if (hedef) { for (var j = 0; j < r.items.length; j++) if (r.items[j].id === hedef) n = j; hedef = null; }
    n = (n + r.items.length) % r.items.length;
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
    if (!item || (current && current.item && item.id === current.item.id)) return;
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

  function advance(step) {
    clearTimeout(advanceTimer);
    clearTimeout(prepTimer);
    if (busy || !bundle || !screen()) return;
    var item = nextItem(step);
    if (!item) { discardPrepared(); showIdle(); return; }
    busy = true;
    var go = function (layer, info) {
      busy = false;
      prepared = null;
      if (!layer.parentNode) { advance(); return; } // bu arada ekran yönü değişti, sahne temizlendi
      start(item, layer, info);
      if (queued) { var q = queued; queued = 0; advance(q); }
    };
    if (samePrepared(item)) {
      var p = prepared;
      p.item = item;
      if (p.ready) go(p.layer, p.info);
      else p.wait = go;
      return;
    }
    discardPrepared();
    // Önceden hazırlanmadı (kumandadan geçildi): önce alttaki katman boyansın, sonra geçilsin
    buildLayer(item, function (layer, info) {
      if (info.error || !current) go(layer, info);
      else setTimeout(function () { go(layer, info); }, 90);
    });
  }

  // ------------------------------------------------------------ Dondurma, ileri, geri
  // Kalan süreye göre sıradaki geçişi kurar. Dondurulmuşken yalnızca kalan süre saklanır.
  function schedule(left, prepMin) {
    clearTimeout(advanceTimer);
    clearTimeout(prepTimer);
    left = Math.max(300, left);
    if (paused) {
      current.left = left;
      if (!prepared) prepTimer = setTimeout(prepareNext, prepMin || 300); // "İleri" beklemeden geçsin
      return;
    }
    current.startedAt = now() - (current.duration * 1000 - left);
    if (takeover && current.item._takeover) takeover.until = current.item._until = now() + left - 50;
    advanceTimer = setTimeout(advance, left);
    if (!prepared) prepTimer = setTimeout(prepareNext, Math.max(prepMin || 300, left - PREP_LEAD));
  }

  function remaining() {
    return paused && current.left != null ? current.left : current.duration * 1000 - (now() - current.startedAt);
  }

  function setPaused(on) {
    if (on === paused) return;
    if (!current || !current.layer) return;
    var left = remaining();
    paused = on;
    document.body.className = document.body.className.replace(' donuk', '') + (on ? ' donuk' : '');
    schedule(left);
    var v = current.layer._video;
    if (v) { try { if (on) v.pause(); else if (!blackout) playVideo(v); } catch (e) {} }
    report({});
  }

  function playVideo(v) {
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {});
  }

  function step(n) {
    takeover = null;
    if (busy) { queued = n; return; }
    advance(n);
  }

  // Şu anki yer (sn): videoda videonun kendisi, panoda ve fotoğrafta ekranda kalma süresi
  function position() {
    if (!current || !current.layer) return null;
    var v = current.layer._video;
    if (v && v.duration && isFinite(v.duration)) return { t: v.currentTime, d: v.duration, video: true };
    var d = current.duration;
    return { t: Math.max(0, Math.min(d, d - remaining() / 1000)), d: d, video: false };
  }

  function seek(t) {
    var p = position();
    if (!p || !isFinite(t)) return;
    t = Math.max(0, Math.min(p.d - 0.2, t));
    if (p.video) { try { current.layer._video.currentTime = t; } catch (e) {} }
    // Süresi sabit videoda yalnızca video sarılır, ekranda kalma süresi değişmez
    if (!p.video || current.toEnd) schedule((current.duration - t) * 1000);
    setTimeout(function () { report({}); }, 60);
  }

  function start(item, layer, info) {
    if (info.error) {
      dropLayer(layer);
      report({ error: info.error, itemId: item.id, label: itemLabel(item) });
      // Hatalı öğeyi atla, sonsuz döngüye girmemek için kısa bekle
      current = { item: item, layer: null, plIndex: plIndexOf(item) };
      advanceTimer = setTimeout(advance, 1500);
      return;
    }
    swapIn(layer, item);
    var dur = item.id === 'gecis-once' ? 1.5 : Math.max(3, +item.duration || 10);
    var ref = resolveRef(item);
    if (layer._video) {
      var v = layer._video;
      if (!paused) playVideo(v);
      if (!(+item.duration > 0)) {
        // Video sonuna kadar oynar
        v.onended = function () { advance(); };
        dur = (v.duration && isFinite(v.duration) ? v.duration : (ref.duration || 60)) + 4;
      }
    }
    if (item._takeover) dur = Math.max(3, (item._until - now()) / 1000);
    current = {
      item: item, layer: layer, startedAt: now(), duration: dur, plIndex: plIndexOf(item), key: layer._key,
      toEnd: !!layer._video && !(+item.duration > 0) && !item._takeover, overflow: !!info.overflow
    };
    schedule(dur * 1000, TR_MS[trOf(item)] + 400);
    report({});
    barDraw();
    // Hazırlanırken veri değiştiyse eski fiyatla kalmasın
    if (current.key !== renderKey(item)) refreshCurrent();
  }

  // Anlık gösterimin listede yeri yoktur; bitince kesilen içerikten devam edilir
  function plIndexOf(item) { return item._index != null ? item._index : (current ? current.plIndex : null); }

  function swapIn(layer, item) {
    var tr = trOf(item);
    var old = [];
    for (var i = 0; i < sahne.children.length; i++) {
      var c = sahne.children[i];
      if (c !== layer && (!prepared || c !== prepared.layer)) old.push(c);
    }
    if (!old.length) tr = 'none';
    var ms = TR_MS[tr];
    // Tüm sınıflar tek seferde değişir: geçiş başladıktan sonra yalnızca ekran kartı çalışır.
    if (layer._stage) layer._stage.className += ' pn-play';
    layer.className = 'katman' + (layer._kenburns ? ' kenburns' : '') + (tr !== 'none' ? ' gir gir-' + tr : '');
    for (var j = 0; j < old.length; j++) old[j].className += ' cik cik-' + tr;

    setTimeout(function () {
      for (var k = 0; k < old.length; k++) dropLayer(old[k]);
      layer.className = 'katman' + (layer._kenburns ? ' kenburns' : '');
    }, ms + 60);
    // Hepsi yerine oturunca satırlar ana panoya geri katılır: duran yazı piksele tam oturur, net görünür
    if (layer._stage) setTimeout(function () {
      layer._stage.className = layer._stage.className.replace(' pn-hazir', '') + ' pn-sakin';
      // Yakınlaşırken boyanan pano o anki ölçekte kalır; bir kez gerçek ölçekte boyat
      layer.className += ' netles';
      setTimeout(function () { layer.className = layer.className.replace(' netles', ''); }, 150);
    }, ROWS_END);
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
    paused = false; document.body.className = document.body.className.replace(' donuk', '');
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
    if (!item._takeover) {
      // Öğe listeden çıkarıldıysa veya liste değiştiyse hemen geç
      var r = playableItems();
      var still = false;
      for (var i = 0; i < r.items.length; i++) if (r.items[i].id === item.id) { still = true; item = r.items[i]; item._pl = r.pl; item._index = i; }
      if (!still) return advance();
    } else if (!resolveRef(item)) { takeover = null; return advance(); } // gösterilen içerik silindi
    if (item.type === 'board') {
      var key = renderKey(item);
      if (key !== current.key) {
        var res = Pano.render(current.layer._ic || current.layer, resolveRef(item), ctx());
        current.layer._stage = res.stage;
        var nv = res.stage.querySelector('video');
        if (nv) {
          current.layer._video = nv;
          nv.muted = true;
          if (!paused) playVideo(nv);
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
    if (ANDROID && !fromCache) onbellegeVer(b);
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

  // Uygulama bu ekranın oynattığı dosyaları TV'ye indirir; sunucu kapalıyken de oynar
  function onbellegeVer(b) {
    try {
      var ekranS = JSON.stringify(b.screen || {}), pls = b.playlists || [], ref = '', bulundu = false, i, j;
      for (i = 0; i < pls.length; i++) {
        if (ekranS.indexOf('"' + pls[i].id + '"') < 0) continue;
        bulundu = true;
        var its = pls[i].items || [];
        for (j = 0; j < its.length; j++) {
          ref += ' "' + its[j].refId + '"';
          if (its[j].type === 'board') { var bd = find(b.boards, its[j].refId); if (bd) ref += JSON.stringify(bd); }
        }
      }
      ref += JSON.stringify(b.settings || {});
      var m = b.media || [], d = {}, l = [], k;
      for (i = 0; i < m.length; i++) {
        if (bulundu && ref.indexOf('"' + m[i].id + '"') < 0) continue;
        if (m[i].file) d[m[i].file] = 1;
        if (m[i].poster) d[m[i].poster] = 1;
      }
      for (k in d) l.push(k);
      ANDROID.onbellek(JSON.stringify(l));
    } catch (e) {}
  }

  var loading = false;
  var tekrar = false; // yüklerken yeni bir değişiklik haberi geldi
  function loadBundle() {
    if (loading) { tekrar = true; return; }
    loading = true;
    request('GET', API + '/paket' + qs, null, function (err, data) {
      loading = false;
      var yine = tekrar;
      tekrar = false;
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
      if (yine) loadBundle();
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
    // Her bildirim eksiksizdir: sunucu yalnızca sonuncuyu saklar
    if (current && current.item && !extra.pairing && !extra.idle) {
      var it = current.item;
      body.itemId = it.id; body.label = itemLabel(it); body.type = it.type; body.refId = it.refId;
      body.playlistId = it._pl ? it._pl.id : null; body.playlistName = it._pl ? it._pl.name : null;
      body.duration = current.duration; body.overflow = !!current.overflow; body.takeover = !!it._takeover;
      body.paused = paused; body.pos = position();
    }
    if (yan && yan.gorundu) body.yansit = true;
    for (var k in extra) body[k] = extra[k];
    request('POST', API + '/durum' + qs, body, function () {});
  }
  setInterval(function () { report({}); }, 30000);

  // ------------------------------------------------------------ Ekran yansıtma
  // Yönetim panelindeki bilgisayarın ekranı akışın üstünde görünür; bitince akış kaldığı yerden sürer
  var yan = null; // { oturum, no, pc, kutu, medya, durdurdu, t }
  var RTC = !!(window.RTCPeerConnection && window.Promise && 'ontrack' in window.RTCPeerConnection.prototype);

  function yanYolla(m) { request('POST', API + '/yansit' + qs, m, function () {}); }

  function yanYerlestir() {
    if (!yan) return;
    var s = screen(), rot = (s && +s.rotate) || 0, yanik = rot === 90 || rot === 270;
    var w = yanik ? window.innerHeight : window.innerWidth, h = yanik ? window.innerWidth : window.innerHeight;
    var st = yan.medya.style, t = 'rotate(' + rot + 'deg)';
    st.width = w + 'px'; st.height = h + 'px';
    st.marginLeft = (-w / 2) + 'px'; st.marginTop = (-h / 2) + 'px';
    st.webkitTransform = t; st.transform = t;
  }

  function yanAc(oturum, no, etiket) {
    var durdurdu = yan ? yan.durdurdu : false;
    if (yan && yan.oturum !== oturum) yanYolla({ tip: 'bitti', oturum: yan.oturum });
    if (yan) yanTemizle();
    yan = { oturum: oturum, no: no, pc: null, durdurdu: durdurdu, gorundu: false, t: null, kutu: document.createElement('div'), medya: document.createElement(etiket) };
    yan.kutu.className = 'yansit';
    yan.kutu.style.visibility = 'hidden'; // ilk kare gelene kadar akış görünür
    yan.kutu.appendChild(yan.medya);
    document.body.appendChild(yan.kutu);
    yanYerlestir();
    return yan;
  }

  function yanGoster(y) {
    if (yan !== y || y.gorundu) return;
    y.gorundu = true;
    y.kutu.style.visibility = 'visible';
    if (y.pc) yanYolla({ tip: 'gorundu', oturum: y.oturum, no: y.no });
    barHide();
    if (!paused) { setPaused(true); y.durdurdu = paused; }
    report({});
  }

  function yanTemizle() {
    clearTimeout(yan.t);
    if (yan.pc) { yan.pc.ontrack = yan.pc.oniceconnectionstatechange = null; yan.pc.close(); }
    if (yan.medya.nodeName === 'VIDEO') yan.medya.srcObject = null; else { yan.medya.onload = yan.medya.onerror = null; yan.medya.src = ''; }
    yan.kutu.parentNode.removeChild(yan.kutu);
  }

  function yanBitir(haberVer) {
    if (!yan) return;
    var y = yan;
    if (haberVer) yanYolla({ tip: 'bitti', oturum: y.oturum });
    yanTemizle();
    yan = null;
    if (y.durdurdu) setPaused(false);
    report({});
  }

  function yanHazir() { if (!PREVIEW && bundle) yanYolla({ tip: 'hazir', rtc: RTC }); }

  function yanTeklif(m) {
    var y = yanAc(m.oturum, m.no, 'video'), v = y.medya, pc;
    function olmadi() { if (yan === y) { yanYolla({ tip: 'olmadi', oturum: y.oturum, no: y.no }); } }
    v.autoplay = true; v.playsInline = true; v.muted = false;
    v.onplaying = function () { yanGoster(y); };
    try { pc = y.pc = new RTCPeerConnection({ iceServers: [] }); } catch (e) { olmadi(); return; }
    pc.ontrack = function (e) {
      if (v.srcObject === e.streams[0]) return;
      v.srcObject = e.streams[0];
      v.muted = blackout;
      var p = v.play();
      // Tarayıcı sesli oynatmaya izin vermiyorsa görüntü sessiz gelsin
      if (p && p['catch']) p['catch'](function () { v.muted = true; playVideo(v); });
    };
    pc.oniceconnectionstatechange = function () {
      var d = pc.iceConnectionState;
      clearTimeout(y.t);
      if (d === 'disconnected') y.t = setTimeout(function () { if (yan === y) yanBitir(false); }, 5000);
      else if (d === 'failed') yanBitir(false);
    };
    pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }).then(function () { return pc.createAnswer(); })
      .then(function (c) { return pc.setLocalDescription(c); })
      .then(function () {
        return new Promise(function (tamam) {
          if (pc.iceGatheringState === 'complete') { tamam(); return; }
          var t = setTimeout(tamam, 1500);
          pc.onicegatheringstatechange = function () { if (pc.iceGatheringState === 'complete') { clearTimeout(t); tamam(); } };
        });
      })
      .then(function () { if (yan === y) yanYolla({ tip: 'cevap', oturum: y.oturum, no: y.no, sdp: pc.localDescription.sdp }); })
      ['catch'](olmadi);
  }

  function yanKare(m) {
    var y = yanAc(m.oturum, '', 'img');
    y.medya.alt = '';
    y.medya.onload = function () { yanGoster(y); };
    y.medya.onerror = function () { if (yan === y) yanBitir(false); };
    y.medya.src = API + '/kareler' + (qs ? qs + '&' : '?') + 'oturum=' + encodeURIComponent(m.oturum);
  }

  function yansit(m) {
    if (PREVIEW || !m) return;
    if (m.tip === 'davet') yanHazir();
    else if (m.tip === 'teklif') yanTeklif(m);
    else if (m.tip === 'kare') yanKare(m);
    else if (m.tip === 'dur' && yan && yan.oturum === m.oturum) yanBitir(false);
  }
  window.addEventListener('resize', yanYerlestir);

  // ------------------------------------------------------------ Komutlar
  function command(c) {
    if (!c || !c.action) return;
    if (yan && yan.gorundu) {
      // Yansıtma sürerken alttaki akış oynatılmaz; "Şimdi göster" ise yansıtmayı kapatır
      if (/^(next|prev|go|pause|play|seek)$/.test(c.action)) return;
      if (c.action === 'show') yanBitir(true);
    }
    if (c.action === 'next') step(1);
    else if (c.action === 'prev') step(-1);
    else if (c.action === 'go' && c.itemId) { hedef = c.itemId; step(1); }
    else if (c.action === 'pause') setPaused(true);
    else if (c.action === 'play') setPaused(false);
    else if (c.action === 'seek') { var at = position(); if (at) seek(c.by != null ? at.t + +c.by : +c.to); }
    else if (c.action === 'reload') { location.reload(); }
    else if (c.action === 'identify') {
      var s = screen();
      $('tani-ad').textContent = s ? s.name : 'Bu ekran';
      $('tani-alt').textContent = s ? (s.orientation === 'portrait' ? 'Dikey' : 'Yatay') + ', ' + window.innerWidth + '×' + window.innerHeight : '';
      $('tani').hidden = false;
      clearTimeout(command._t);
      command._t = setTimeout(function () { $('tani').hidden = true; }, 8000);
    }
    else if (c.action === 'blackout') {
      blackout = !!c.on;
      $('karart').hidden = !blackout;
      if (yan && yan.medya.nodeName === 'VIDEO') yan.medya.muted = blackout;
      var v = current && current.layer && current.layer._video;
      if (v) { try { if (blackout) v.pause(); else if (!paused) playVideo(v); } catch (e) {} }
      report({});
    }
    else if (c.action === 'show' && c.refId) {
      setPaused(false);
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
    // Önizleme canlı bağlantı açmaz: tarayıcı bir adrese en çok 6 bağlantı verir. Değişikliği panel haber eder.
    if (PREVIEW) { window.afisYenile = loadBundle; return; }
    if (!window.EventSource) {
      setInterval(loadBundle, 15000);
      return;
    }
    try { es = new EventSource(API + '/akis' + qs); } catch (e) { setInterval(loadBundle, 15000); return; }
    es.addEventListener('sync', function () {
      // Bekleyen yükleme ertelenmez: panelde art arda düzenleme yapılırken de TV güncel kalır
      if (syncTimer) return;
      syncTimer = setTimeout(function () { syncTimer = null; loadBundle(); }, 200 + Math.random() * 600);
    });
    es.addEventListener('paired', function () { loadBundle(); });
    es.addEventListener('cmd', function (e) {
      var c = null;
      try { c = JSON.parse(e.data); } catch (x) {}
      command(c);
    });
    es.addEventListener('yansit', function (e) {
      var m = null;
      try { m = JSON.parse(e.data); } catch (x) {}
      yansit(m);
    });
    es.addEventListener('hello', function () {
      setOffline(false);
      // Sayfa yansıtma sırasında yenilendiyse panel yeniden bağlansın
      if (!yan) yanHazir();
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
    if (!busy && !paused) { clearTimeout(advanceTimer); advanceTimer = setTimeout(advance, 3000); }
  };

  // ------------------------------------------------------------ Tam ekran
  function fullscreen() {
    var d = document.documentElement;
    var f = d.requestFullscreen || d.webkitRequestFullscreen || d.mozRequestFullScreen || d.msRequestFullscreen;
    if (f && !(document.fullscreenElement || document.webkitFullscreenElement)) { try { f.call(d); } catch (e) {} }
    $('ipucu').hidden = true;
  }
  if (!PREVIEW && !ANDROID) {
    document.addEventListener('keydown', function (e) {
      if ((e.keyCode === 13 || e.key === 'Enter') && !onBar(e.target)) fullscreen();
    });
    document.addEventListener('click', function (e) { if (!onBar(e.target)) fullscreen(); });
    var canFs = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
    if (canFs && window.innerHeight < window.screen.height - 40) {
      $('ipucu').hidden = false;
      setTimeout(function () { $('ipucu').hidden = true; }, 8000);
    }
  }

  // ------------------------------------------------------------ Oynatma çubuğu
  // Fare oynayınca görünür, durunca kaybolur. Yayını izleyen müşteri görmez.
  var bar = $('oynat'), barRange = $('oyn-yer');
  var barTimer = null, barTick = null, barDrag = false, barOver = false, lastX = null, lastY = null;

  function onBar(el) {
    while (el && el !== document) { if (el === bar) return true; el = el.parentNode; }
    return false;
  }
  function clock(s) {
    s = Math.max(0, Math.floor(s));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function barOpen() { return bar.className.indexOf('acik') >= 0; }

  function barDraw() {
    if (!bar || !barOpen()) return;
    var p = position();
    if (!p) { barHide(); return; }
    bar.className = 'oynat acik' + (paused ? ' durdu' : '') + (p.video ? ' videolu' : '');
    $('oyn-dur').setAttribute('aria-label', paused ? 'Oynat' : 'Dondur');
    $('oyn-dur').title = paused ? 'Oynat (boşluk)' : 'Dondur (boşluk)';
    var pl = current.item._pl ? playableItems().items : [];
    $('oyn-ad').textContent = itemLabel(current.item);
    $('oyn-sira').textContent = pl.length ? (current.plIndex + 1) + ' / ' + pl.length : 'Anlık';
    if (!barDrag) { barRange.max = p.d; barRange.value = p.t; }
    var t = barDrag ? +barRange.value : p.t;
    $('oyn-sure').textContent = clock(t) + ' / ' + clock(p.d);
    barRange.setAttribute('aria-valuetext', clock(t) + ' / ' + clock(p.d));
    barRange.style.backgroundSize = (p.d ? t / p.d * 100 : 0) + '% 100%';
  }
  function barShow() {
    if (yan && yan.gorundu) return;
    if (!current || !current.layer || !$('eslestir').hidden) return;
    if (!barOpen()) {
      bar.className = 'oynat acik';
      document.body.className += ' fareli';
      $('ipucu').hidden = true;
      clearInterval(barTick);
      barTick = setInterval(barDraw, 250);
    }
    barDraw();
    clearTimeout(barTimer);
    barTimer = setTimeout(function () { if (!barDrag && !barOver) barHide(); }, ANDROID ? 6000 : 2600);
  }
  function barHide() {
    clearTimeout(barTimer);
    clearInterval(barTick);
    bar.className = 'oynat';
    document.body.className = document.body.className.replace(' fareli', '');
    if (onBar(document.activeElement)) document.activeElement.blur();
  }

  document.addEventListener('mousemove', function (e) {
    // Tarayıcı, fare durduğu yerde de olay üretebilir; gerçek hareketi ara
    var moved = lastX != null && Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) > 2;
    lastX = e.clientX; lastY = e.clientY;
    if (moved) { barOver = onBar(e.target); barShow(); }
  });
  document.addEventListener('mouseout', function (e) { if (!e.relatedTarget) { barOver = false; if (!barDrag) barHide(); } });
  document.addEventListener('touchstart', function () { barShow(); });
  bar.addEventListener('focusin', function () { barShow(); });
  // Düğme odakta kalmasın: sonraki Enter tam ekran, ok tuşları ileri/geri olarak çalışsın
  bar.addEventListener('mousedown', function (e) { if (e.target !== barRange) e.preventDefault(); });
  bar.addEventListener('click', function (e) {
    var b = e.target;
    while (b && b !== bar && b.tagName !== 'BUTTON') b = b.parentNode;
    if (!b || b === bar) return;
    var k = b.getAttribute('data-k');
    if (k === 'dur') setPaused(!paused);
    else if (k === 'ayar') { if (ANDROID) { try { ANDROID.ayarlar(); } catch (x) {} } }
    else if (k === 'tam') { if (document.fullscreenElement) document.exitFullscreen(); else fullscreen(); }
    else command({ action: k, by: b.getAttribute('data-by') });
    barShow();
  });
  barRange.addEventListener('input', function () { barDrag = true; barDraw(); });
  barRange.addEventListener('change', function () { barDrag = false; seek(+barRange.value); barRange.blur(); barShow(); });
  var dragEnd = function () { setTimeout(function () { barDrag = false; }, 50); };
  barRange.addEventListener('mouseup', dragEnd);
  barRange.addEventListener('touchend', dragEnd);
  if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) || PREVIEW || ANDROID) $('oyn-tam').hidden = true;
  if (ANDROID) { $('oyn-ayar').hidden = false; document.body.className += ' android'; }

  // Android kumandası: ok tuşları ve OK çubuğu açar; açıkken düğmeler arasında gezdirir.
  // Medya tuşları (oynat, durdur, ileri, geri) uygulamadan afisKumanda ile gelir.
  function dugmeler() {
    var l = bar.getElementsByTagName('button'), o = [];
    for (var i = 0; i < l.length; i++) if (!l[i].hidden && l[i].offsetParent !== null) o.push(l[i]);
    return o;
  }
  function kumandaTusu(e) {
    var c = e.keyCode;
    if (c !== 37 && c !== 38 && c !== 39 && c !== 40 && c !== 13 && c !== 23) return false;
    if (!current || !current.layer || !$('eslestir').hidden) return false;
    e.preventDefault();
    var a = document.activeElement;
    if (!barOpen() || !onBar(a) || a === barRange) { barShow(); $('oyn-dur').focus(); return true; }
    var dz = dugmeler(), i = dz.indexOf(a);
    if (c === 37 && i > 0) dz[i - 1].focus();
    else if (c === 39 && i < dz.length - 1) dz[i + 1].focus();
    else if (c === 13 || c === 23) a.click();
    barShow();
    return true;
  }
  if (ANDROID) {
    window.afisKumanda = function (k) {
      if (yan && yan.gorundu) return;
      if (!current || !current.layer || !$('eslestir').hidden) return;
      var p = position();
      if (k === 'dur') setPaused(!paused);
      else if (k === 'oynat') setPaused(false);
      else if (k === 'durdur') setPaused(true);
      else if (k === 'sonraki') step(1);
      else if (k === 'onceki') step(-1);
      else if (k === 'ileri' || k === 'geri') {
        if (p && p.video) seek(p.t + (k === 'ileri' ? 10 : -10)); else step(k === 'ileri' ? 1 : -1);
      }
      barShow();
    };
    window.afisGeri = function () { if (yan && yan.gorundu) { yanBitir(true); return true; } if (barOpen()) { barHide(); return true; } return false; };
  }

  document.addEventListener('keydown', function (e) {
    if (yan && yan.gorundu) {
      // Esc ya da kumandadaki Geri (Samsung 10009, LG 461) yansıtmayı kapatır
      if (e.keyCode === 27 || e.keyCode === 10009 || e.keyCode === 461) { e.preventDefault(); yanBitir(true); }
      return;
    }
    if (ANDROID && kumandaTusu(e)) return;
    if (onBar(e.target) || !current || !current.layer) return;
    var c = e.keyCode, done = true;
    if (c === 32 || c === 179 || c === 10252) setPaused(!paused);
    else if (c === 19 || c === 413) setPaused(true);
    else if (c === 415) setPaused(false);
    else if (c === 39 || c === 176 || c === 417) step(1);
    else if (c === 37 || c === 177 || c === 412) step(-1);
    else done = false;
    if (done) { e.preventDefault(); barShow(); }
  });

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
