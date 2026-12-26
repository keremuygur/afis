'use strict';
// Afiş: yerel ağ için dijital menü / reklam ekranı sunucusu.
// Yalnızca Node.js'in kendi modüllerini kullanır; internete hiçbir istek atmaz.

const http = require('http');
const https = require('https');
const net = require('net');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { URL } = require('url');

const ROOT = __dirname;
const PORT = parseInt(process.env.PORT || process.argv[2] || '8080', 10);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.VERI_KLASORU || path.join(ROOT, 'veri');
const MEDIA_DIR = path.join(DATA_DIR, 'medya');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PUBLIC_DIR = path.join(ROOT, 'public');
const MAX_UPLOAD = 4 * 1024 * 1024 * 1024; // 4 GB

fs.mkdirSync(MEDIA_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Veritabanı (tek JSON dosyası, atomik yazma)
// ---------------------------------------------------------------------------

const uid = (n = 8) => crypto.randomBytes(n).toString('hex').slice(0, n);

function loadDb() {
  for (const file of [DB_FILE, DB_FILE + '.yedek']) {
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const db = JSON.parse(raw);
      if (db && typeof db === 'object') return db;
    } catch (e) { /* sonraki dosyayı dene */ }
  }
  return require('./lib/ornek.js')();
}

let db = loadDb();
migrate(db);
let version = Date.now();
let saveTimer = null;

function migrate(d) {
  d.settings = Object.assign({
    businessName: 'İşletmem', currency: '₺', currencyAfter: true, logoId: null,
    pinHash: null, customPalettes: [], tagline: ''
  }, d.settings || {});
  d.catalog = d.catalog || { categories: [] };
  for (const k of ['boards', 'playlists', 'screens', 'media', 'designs']) d[k] = Array.isArray(d[k]) ? d[k] : [];
}

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  const tmp = DB_FILE + '.tmp';
  const json = JSON.stringify(db, null, 1);
  fs.writeFileSync(tmp, json);
  try { if (fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, DB_FILE + '.yedek'); } catch (e) {}
  fs.renameSync(tmp, DB_FILE);
}

function changed(scope) {
  version = Date.now();
  if (!saveTimer) saveTimer = setTimeout(saveNow, 250);
  broadcastAll('sync', { version, scope: scope || 'all' });
}

if (!fs.existsSync(DB_FILE)) saveNow();

process.on('SIGINT', () => { try { saveNow(); } catch (e) {} process.exit(0); });
process.on('SIGTERM', () => { try { saveNow(); } catch (e) {} process.exit(0); });

// ---------------------------------------------------------------------------
// Oturum (isteğe bağlı PIN)
// ---------------------------------------------------------------------------

const sessions = new Set();
function hashPin(pin) {
  return crypto.createHash('sha256').update('menu-ekran:' + String(pin)).digest('hex');
}
function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function isAdmin(req) {
  if (!db.settings.pinHash) return true;
  return sessions.has(cookies(req).me_oturum);
}

// ---------------------------------------------------------------------------
// Cihazlar ve canlı bağlantılar (Server-Sent Events)
// ---------------------------------------------------------------------------

const devices = new Map(); // deviceId -> { id, code, ua, ip, lastSeen, status, streams:Set }
const adminStreams = new Set();

function newCode() {
  let code;
  const used = new Set([...devices.values()].map(d => d.code));
  do { code = String(1000 + crypto.randomInt(9000)); } while (used.has(code));
  return code;
}

function getDevice(id, req) {
  let d = devices.get(id);
  if (!d) {
    d = { id, code: newCode(), ua: '', ip: '', lastSeen: 0, status: null, streams: new Set() };
    devices.set(id, d);
  }
  if (req) {
    d.ua = String(req.headers['user-agent'] || '').slice(0, 200);
    d.ip = (req.socket.remoteAddress || '').replace('::ffff:', '');
  }
  d.lastSeen = Date.now();
  return d;
}

function screenForDevice(deviceId) {
  return db.screens.find(s => s.deviceId === deviceId) || null;
}

function sseOpen(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.write('retry: 3000\n\n');
}
function sseSend(res, event, data) {
  try { res.write('event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n'); } catch (e) {}
}
function broadcastAll(event, data) {
  for (const d of devices.values()) for (const s of d.streams) sseSend(s, event, data);
  for (const s of adminStreams) sseSend(s, event, data);
}
function sendToScreen(screen, event, data) {
  let n = 0;
  for (const d of devices.values()) {
    if (d.id === screen.deviceId || d.screenLink === screen.id) {
      for (const s of d.streams) { sseSend(s, event, data); n++; }
    }
  }
  return n;
}

// --- Ekran yansıtma: panel ile TV'yi tanıştırır, gerekirse JPEG kareleri taşır
const YANSIT_PANEL = new Set(['davet', 'teklif', 'kare', 'dur']);
const YANSIT_TV = new Set(['hazir', 'cevap', 'gorundu', 'olmadi', 'bitti']);
// Tarayıcılar ağ adresini gizleyip yerine "….local" adı yazar; çoğu TV bu adı çözemez.
// Gönderenin gerçek adresini sunucu bildiği için doğrudan bağlantı başka cihazlardan da kurulabilir.
function sdpAdresi(sdp, req) {
  let ip = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  // Bu bilgisayarın kendisi: ağda tek adresi varsa odur, birden çoksa hangisi olduğu bilinemez
  if (ip === '::1' || ip.startsWith('127.')) { const a = lanAddresses(); ip = a.length === 1 ? a[0] : ''; }
  return net.isIPv4(ip) ? String(sdp).replace(/[0-9a-f-]{36}\.local/gi, ip) : String(sdp);
}

const kareAlan = new Map(); // deviceId -> { res, oturum, son }
function kareKapat(id, dur) {
  const a = kareAlan.get(id);
  if (!a) return;
  kareAlan.delete(id);
  a.res.end();
  const d = devices.get(id);
  if (dur && d) for (const s of d.streams) sseSend(s, 'yansit', { tip: 'dur', oturum: a.oturum, cihaz: id });
}
setInterval(() => {
  // Kare gelmez olduysa (panel kapandı, bilgisayar uyudu) TV akışa döner
  for (const [id, a] of kareAlan) if (Date.now() - a.son > 5000) kareKapat(id, true);
}, 1000);

function deviceSummary() {
  const now = Date.now();
  return [...devices.values()].map(d => {
    const screen = screenForDevice(d.id) || (d.screenLink && db.screens.find(s => s.id === d.screenLink)) || null;
    return {
      id: d.id, code: d.code, ua: d.ua, ip: d.ip, lastSeen: d.lastSeen,
      bagli: d.streams.size > 0, // canlı bağlantısı şu an açık
      online: d.streams.size > 0 || now - d.lastSeen < 45000,
      // yas: durumun kaç ms önce geldiği (panelin saati sunucununkinden farklı olabilir)
      status: d.status, yas: d.status ? now - d.status.at : 0, screenId: screen ? screen.id : null, preview: !!d.preview
    };
  }).filter(d => !d.preview);
}

let devTimer = null;
function devicesChanged() {
  if (devTimer) return;
  devTimer = setTimeout(() => {
    devTimer = null;
    const list = deviceSummary();
    for (const s of adminStreams) sseSend(s, 'devices', list);
  }, 150);
}

setInterval(() => {
  // Bağlantıları canlı tut, eski eşleşmemiş cihazları temizle
  for (const d of devices.values()) for (const s of d.streams) { try { s.write(': ping\n\n'); } catch (e) {} }
  for (const s of adminStreams) { try { s.write(': ping\n\n'); } catch (e) {} }
  const now = Date.now();
  for (const [id, d] of devices) {
    if (d.streams.size === 0 && now - d.lastSeen > 6 * 3600 * 1000) devices.delete(id);
  }
  devicesChanged();
}, 20000);

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.ogv': 'video/ogg', '.apk': 'application/vnd.android.package-archive', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8'
};

function send(res, status, body, headers) {
  const isObj = body !== null && typeof body === 'object' && !Buffer.isBuffer(body);
  const data = isObj ? JSON.stringify(body) : body;
  res.writeHead(status, Object.assign({
    'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  }, headers || {}));
  res.end(data);
}

function readBody(req, limit = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new Error('Gövde çok büyük')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(new Error('Geçersiz JSON')); }
    });
    req.on('error', reject);
  });
}

function serveFile(req, res, file, opts) {
  opts = opts || {};
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Bulunamadı');
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const etag = '"' + st.size.toString(16) + '-' + Math.floor(st.mtimeMs).toString(16) + '"';
    const headers = {
      'Content-Type': type,
      'Accept-Ranges': 'bytes',
      'ETag': etag,
      'Cache-Control': opts.immutable ? 'public, max-age=31536000, immutable' : 'no-cache'
    };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      if (m) {
        let start = m[1] === '' ? st.size - parseInt(m[2], 10) : parseInt(m[1], 10);
        let end = m[1] !== '' && m[2] !== '' ? parseInt(m[2], 10) : st.size - 1;
        if (isNaN(start) || start < 0) start = 0;
        if (end >= st.size) end = st.size - 1;
        if (start > end) {
          res.writeHead(416, { 'Content-Range': 'bytes */' + st.size });
          return res.end();
        }
        headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + st.size;
        headers['Content-Length'] = end - start + 1;
        res.writeHead(206, headers);
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(file, { start, end }).pipe(res);
      }
    }
    headers['Content-Length'] = st.size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function safeJoin(base, rel) {
  const p = path.normalize(path.join(base, rel));
  if (!p.startsWith(base)) return null;
  return p;
}

function lanAddresses() {
  const out = [];
  const ifs = os.networkInterfaces();
  for (const name of Object.keys(ifs)) {
    for (const a of ifs[name] || []) {
      if (a.family === 'IPv4' && !a.internal) out.push(a.address);
    }
  }
  return out;
}

function publicSettings() {
  const s = Object.assign({}, db.settings);
  s.hasPin = !!s.pinHash;
  delete s.pinHash;
  return s;
}

function bundleFor(screen) {
  return {
    version,
    serverTime: Date.now(),
    tzOffset: new Date().getTimezoneOffset(),
    screen,
    settings: publicSettings(),
    catalog: db.catalog,
    boards: db.boards,
    playlists: db.playlists,
    media: db.media
  };
}

// designs: Tasarım stüdyosunun düzenlenebilir projeleri (TV'lere gönderilmez; TV'ler yalnızca çıktı dosyasını görür)
const COLLECTIONS = { boards: 1, playlists: 1, screens: 1, media: 1, designs: 1 };

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean).slice(1); // 'api' sonrası
  const method = req.method;
  const head = parts[0];

  // --- Herkese açık uçlar (TV'ler) -----------------------------------------
  if (head === 'info' && method === 'GET') {
    return send(res, 200, {
      name: db.settings.businessName, addresses: lanAddresses(), port: PORT,
      hasPin: !!db.settings.pinHash, authed: isAdmin(req)
    });
  }

  if (head === 'login' && method === 'POST') {
    const body = await readBody(req);
    if (!db.settings.pinHash || hashPin(body.pin) === db.settings.pinHash) {
      const token = uid(32);
      sessions.add(token);
      return send(res, 200, { ok: true }, {
        'Set-Cookie': 'me_oturum=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000'
      });
    }
    await new Promise(r => setTimeout(r, 600));
    return send(res, 401, { error: 'PIN yanlış' });
  }

  if (head === 'cihaz') {
    const deviceId = String(parts[1] || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (!deviceId) return send(res, 400, { error: 'Cihaz kimliği yok' });
    const action = parts[2];
    const screenLink = url.searchParams.get('ekran');
    const preview = url.searchParams.get('onizleme');
    const dev = getDevice(deviceId, req);
    if (preview) dev.preview = true;
    if (screenLink && db.screens.some(s => s.id === screenLink)) dev.screenLink = screenLink;

    const resolveScreen = () => {
      if (dev.screenLink) return db.screens.find(s => s.id === dev.screenLink) || null;
      return screenForDevice(deviceId);
    };

    if (action === 'merhaba' && method === 'GET') {
      devicesChanged();
      const screen = resolveScreen();
      return send(res, 200, screen ? { paired: true, screenId: screen.id } : { paired: false, code: dev.code });
    }
    if (action === 'paket' && method === 'GET') {
      if (preview) {
        // Yönetim panelindeki önizleme: sanal ekran
        if (!isAdmin(req)) return send(res, 401, { error: 'Yetki yok' });
        const pl = db.playlists.find(p => p.id === preview);
        const fake = {
          id: 'onizleme', name: 'Önizleme', orientation: url.searchParams.get('yon') === 'dikey' ? 'portrait' : 'landscape',
          rotate: 0, playlistId: pl ? pl.id : null, schedule: []
        };
        return send(res, 200, bundleFor(fake));
      }
      const screen = resolveScreen();
      if (!screen) return send(res, 200, { paired: false, code: dev.code });
      return send(res, 200, bundleFor(screen));
    }
    if (action === 'durum' && method === 'POST') {
      const body = await readBody(req, 64 * 1024);
      dev.status = Object.assign({}, body, { at: Date.now() });
      devicesChanged();
      return send(res, 200, { ok: true });
    }
    if (action === 'yansit' && method === 'POST') {
      const m = await readBody(req, 256 * 1024);
      const screen = resolveScreen();
      if (preview || !screen || !YANSIT_TV.has(m.tip)) return send(res, 400, { error: 'Geçersiz ileti' });
      const ileti = { tip: m.tip, oturum: String(m.oturum || ''), no: String(m.no || ''), sdp: m.sdp ? sdpAdresi(m.sdp, req) : undefined, rtc: !!m.rtc, cihaz: deviceId, screenId: screen.id };
      for (const s of adminStreams) sseSend(s, 'yansit', ileti);
      return send(res, 200, { ok: true });
    }
    if (action === 'kareler' && method === 'GET') {
      kareKapat(deviceId, false);
      res.writeHead(200, { 'Content-Type': 'multipart/x-mixed-replace; boundary=kare', 'Cache-Control': 'no-store', 'Connection': 'close' });
      res.write('--kare\r\n');
      const alan = { res, oturum: String(url.searchParams.get('oturum') || ''), son: Date.now() };
      kareAlan.set(deviceId, alan);
      req.on('close', () => { if (kareAlan.get(deviceId) === alan) kareAlan.delete(deviceId); });
      return;
    }
    if (action === 'akis' && method === 'GET') {
      sseOpen(req, res);
      dev.streams.add(res);
      sseSend(res, 'hello', { version });
      devicesChanged();
      req.on('close', () => { dev.streams.delete(res); dev.lastSeen = Date.now(); devicesChanged(); });
      return;
    }
    return send(res, 404, { error: 'Bilinmeyen cihaz işlemi' });
  }

  // --- Yönetim uçları ----------------------------------------------------
  if (!isAdmin(req)) return send(res, 401, { error: 'Giriş gerekli' });

  if (head === 'db' && method === 'GET') {
    return send(res, 200, {
      version, settings: publicSettings(), catalog: db.catalog, boards: db.boards,
      playlists: db.playlists, screens: db.screens, media: db.media, designs: db.designs,
      devices: deviceSummary(), addresses: lanAddresses(), port: PORT
    });
  }

  if (head === 'akis' && method === 'GET') {
    sseOpen(req, res);
    adminStreams.add(res);
    sseSend(res, 'hello', { version });
    sseSend(res, 'devices', deviceSummary());
    req.on('close', () => adminStreams.delete(res));
    return;
  }

  if (head === 'yedek' && method === 'GET') {
    const stamp = new Date().toISOString().slice(0, 10);
    return send(res, 200, JSON.stringify(db, null, 1), {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="afis-yedek-' + stamp + '.json"'
    });
  }
  if (head === 'yedek' && method === 'POST') {
    const body = await readBody(req, 50 * 1024 * 1024);
    if (!body || !body.catalog || !Array.isArray(body.boards)) return send(res, 400, { error: 'Bu dosya bir Afiş yedeği değil' });
    const pinHash = db.settings.pinHash;
    db = body;
    migrate(db);
    db.settings.pinHash = pinHash;
    changed('all');
    return send(res, 200, { ok: true });
  }

  if (head === 'settings' && method === 'PUT') {
    const body = await readBody(req);
    const pinHash = db.settings.pinHash;
    db.settings = Object.assign({}, db.settings, body);
    delete db.settings.hasPin;
    db.settings.pinHash = pinHash;
    if (typeof body.newPin === 'string') {
      db.settings.pinHash = body.newPin ? hashPin(body.newPin) : null;
      delete db.settings.newPin;
      sessions.clear();
      if (db.settings.pinHash) {
        const token = uid(32);
        sessions.add(token);
        res.setHeader('Set-Cookie', 'me_oturum=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000');
      }
    }
    changed('settings');
    return send(res, 200, publicSettings());
  }

  if (head === 'catalog' && method === 'PUT') {
    const body = await readBody(req);
    if (!body || !Array.isArray(body.categories)) return send(res, 400, { error: 'Menü biçimi hatalı' });
    db.catalog = body;
    changed('catalog');
    return send(res, 200, db.catalog);
  }

  if (head === 'upload' && method === 'POST') return upload(req, res, url);

  if (head === 'media' && parts[2] === 'poster' && method === 'POST') {
    const item = db.media.find(m => m.id === parts[1]);
    if (!item) return send(res, 404, { error: 'Medya yok' });
    const file = item.id + '-kapak.jpg';
    await streamTo(req, path.join(MEDIA_DIR, file), 10 * 1024 * 1024);
    item.poster = file;
    changed('media');
    return send(res, 200, item);
  }

  // Panelde gösterilen küçük kopya (tarayıcıda üretilir). Yayını değiştirmez: TV'lere haber verilmez.
  if (head === 'media' && parts[2] === 'kucuk' && method === 'POST') {
    const item = db.media.find(m => m.id === parts[1]);
    if (!item) return send(res, 404, { error: 'Medya yok' });
    const file = item.id + '-kucuk' + (String(req.headers['content-type']).startsWith('image/png') ? '.png' : '.jpg');
    await streamTo(req, path.join(MEDIA_DIR, file), 10 * 1024 * 1024);
    item.kucuk = file;
    if (!saveTimer) saveTimer = setTimeout(saveNow, 250);
    return send(res, 200, item);
  }

  if (head === 'yansit' && parts[1] === 'kare' && method === 'POST') {
    const parca = [];
    let boy = 0;
    for await (const c of req) {
      boy += c.length;
      if (boy > 4 * 1024 * 1024) return send(res, 413, { error: 'Kare çok büyük' });
      parca.push(c);
    }
    const jpeg = Buffer.concat(parca);
    const bas = 'Content-Type: image/jpeg\r\nContent-Length: ' + jpeg.length + '\r\n\r\n';
    for (const id of String(url.searchParams.get('cihazlar') || '').split(',')) {
      const a = kareAlan.get(id);
      if (!a) continue;
      a.son = Date.now();
      // Yavaş TV'de kareler birikip gecikme yapmasın: önceki gitmediyse bu kare atlanır
      if (a.res.writableNeedDrain) continue;
      // Sınır kareden hemen sonra yazılır; tarayıcı kareyi sınırı görünce çizer
      a.res.write(Buffer.concat([Buffer.from(bas), jpeg, Buffer.from('\r\n--kare\r\n')]));
    }
    return send(res, 200, { ok: true });
  }
  if (head === 'yansit' && !parts[1] && method === 'POST') {
    const m = await readBody(req, 256 * 1024);
    if (!YANSIT_PANEL.has(m.tip)) return send(res, 400, { error: 'Geçersiz ileti' });
    const ileti = { tip: m.tip, oturum: String(m.oturum || ''), no: String(m.no || ''), sdp: m.sdp ? sdpAdresi(m.sdp, req) : undefined };
    let n = 0;
    if (m.cihaz) {
      const d = devices.get(String(m.cihaz));
      if (d) for (const s of d.streams) { sseSend(s, 'yansit', ileti); n++; }
    } else {
      const screen = db.screens.find(s => s.id === m.ekran);
      if (!screen) return send(res, 404, { error: 'Ekran yok' });
      n = sendToScreen(screen, 'yansit', ileti);
    }
    return send(res, 200, { ok: true, delivered: n });
  }

  if (head === 'screens' && parts[2] === 'komut' && method === 'POST') {
    const screen = db.screens.find(s => s.id === parts[1]);
    if (!screen) return send(res, 404, { error: 'Ekran yok' });
    const body = await readBody(req);
    const n = sendToScreen(screen, 'cmd', body);
    return send(res, 200, { ok: true, delivered: n });
  }

  if (head === 'eslestir' && method === 'POST') {
    const body = await readBody(req);
    const code = String(body.code || '').trim();
    const dev = [...devices.values()].find(d => d.code === code && !d.preview);
    if (!dev) return send(res, 404, { error: 'Bu kodu gösteren bir ekran bulunamadı. TV\'de sayfa açık mı?' });
    let screen = body.screenId ? db.screens.find(s => s.id === body.screenId) : null;
    if (screen) {
      screen.deviceId = dev.id;
    } else {
      screen = {
        id: uid(), name: String(body.name || 'Ekran ' + (db.screens.length + 1)).slice(0, 60),
        orientation: body.orientation === 'portrait' ? 'portrait' : 'landscape', rotate: 0,
        playlistId: body.playlistId || (db.playlists[0] && db.playlists[0].id) || null,
        schedule: [], deviceId: dev.id, createdAt: Date.now()
      };
      db.screens.push(screen);
    }
    // Aynı cihaz başka ekrana bağlıysa çöz
    for (const s of db.screens) if (s !== screen && s.deviceId === dev.id) s.deviceId = null;
    changed('screens');
    for (const st of dev.streams) sseSend(st, 'paired', { screenId: screen.id });
    devicesChanged();
    return send(res, 200, screen);
  }

  if (head === 'cihazlar' && parts[1] && method === 'DELETE') {
    devices.delete(parts[1]);
    devicesChanged();
    return send(res, 200, { ok: true });
  }

  if (COLLECTIONS[head]) {
    const list = db[head];
    const id = parts[1];
    if (method === 'POST' && !id) {
      const body = await readBody(req);
      body.id = uid();
      body.createdAt = Date.now();
      list.push(body);
      changed(head);
      return send(res, 200, body);
    }
    if (method === 'PUT' && id === '_sira') {
      // Sıralama: { ids: [...] }
      const body = await readBody(req);
      const order = new Map((body.ids || []).map((x, i) => [x, i]));
      list.sort((a, b) => (order.has(a.id) ? order.get(a.id) : 1e9) - (order.has(b.id) ? order.get(b.id) : 1e9));
      changed(head);
      return send(res, 200, { ok: true });
    }
    const idx = list.findIndex(x => x.id === id);
    if (idx < 0) return send(res, 404, { error: 'Kayıt bulunamadı' });
    if (method === 'PUT') {
      const body = await readBody(req);
      body.id = id;
      list[idx] = Object.assign({}, list[idx], body);
      changed(head);
      return send(res, 200, list[idx]);
    }
    if (method === 'DELETE') {
      const [removed] = list.splice(idx, 1);
      if (head === 'media') {
        for (const f of [removed.file, removed.poster, removed.kucuk]) {
          if (f) fs.unlink(path.join(MEDIA_DIR, f), () => {});
        }
        if (db.settings.logoId === removed.id) db.settings.logoId = null;
        for (const d of db.designs) if (d.mediaId === removed.id) d.mediaId = null;
        for (const p of db.playlists) p.items = (p.items || []).filter(it => it.refId !== removed.id);
      }
      if (head === 'boards') {
        for (const p of db.playlists) p.items = (p.items || []).filter(it => it.refId !== removed.id);
      }
      if (head === 'playlists') {
        for (const s of db.screens) {
          if (s.playlistId === removed.id) s.playlistId = null;
          s.schedule = (s.schedule || []).filter(r => r.playlistId !== removed.id);
        }
      }
      changed(head);
      return send(res, 200, { ok: true });
    }
  }

  return send(res, 404, { error: 'Bilinmeyen istek' });
}

function streamTo(req, file, limit) {
  return new Promise((resolve, reject) => {
    const tmp = file + '.yukleniyor';
    const out = fs.createWriteStream(tmp);
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > limit) { req.destroy(); out.destroy(); fs.unlink(tmp, () => {}); reject(new Error('Dosya çok büyük')); }
    });
    req.pipe(out);
    out.on('finish', () => { fs.rename(tmp, file, e => e ? reject(e) : resolve(size)); });
    out.on('error', reject);
    req.on('aborted', () => { out.destroy(); fs.unlink(tmp, () => {}); reject(new Error('Yükleme yarıda kaldı')); });
  });
}

const ALLOWED = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif',
  'image/svg+xml': '.svg', 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'video/ogg': '.ogv'
};

async function upload(req, res, url) {
  const name = String(url.searchParams.get('ad') || 'dosya').slice(0, 120);
  let type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const extFromName = path.extname(name).toLowerCase();
  if (!ALLOWED[type]) {
    const guess = Object.keys(ALLOWED).find(k => ALLOWED[k] === extFromName || (extFromName === '.jpeg' && k === 'image/jpeg') || (extFromName === '.m4v' && k === 'video/mp4'));
    if (guess) type = guess;
  }
  if (!ALLOWED[type]) return send(res, 415, { error: 'Bu dosya türü desteklenmiyor. Fotoğraf (JPG, PNG, WebP) veya video (MP4, WebM) yükleyin.' });
  const id = uid(10);
  const file = id + ALLOWED[type];
  try {
    const size = await streamTo(req, path.join(MEDIA_DIR, file), MAX_UPLOAD);
    const item = {
      id, name: name.replace(/\.[^.]+$/, ''), type: type.startsWith('video') ? 'video' : 'image', mime: type,
      file, size, w: parseInt(url.searchParams.get('w'), 10) || null, h: parseInt(url.searchParams.get('h'), 10) || null,
      duration: parseFloat(url.searchParams.get('sure')) || null,
      kind: url.searchParams.get('tur') || null, createdAt: Date.now()
    };
    db.media.unshift(item);
    changed('media');
    send(res, 200, item);
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}

// ---------------------------------------------------------------------------
// HTTP sunucusu
// ---------------------------------------------------------------------------

async function istek(req, res) {
  let url;
  try { url = new URL(req.url, 'http://yerel'); } catch (e) { return send(res, 400, 'Hatalı adres'); }
  const p = decodeURIComponent(url.pathname);

  try {
    if (p.startsWith('/api/')) return await api(req, res, url);

    if (p.startsWith('/medya/')) {
      const file = safeJoin(MEDIA_DIR, p.slice('/medya/'.length));
      if (!file) return send(res, 403, 'Yasak');
      return serveFile(req, res, file, { immutable: true });
    }

    if (p === '/' ) return serveFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
    if (p === '/tv' || p === '/tv/') return serveFile(req, res, path.join(PUBLIC_DIR, 'tv', 'index.html'));
    if (p === '/yonetim' || p === '/yonetim/') return serveFile(req, res, path.join(PUBLIC_DIR, 'yonetim', 'index.html'));

    const file = safeJoin(PUBLIC_DIR, p);
    if (!file) return send(res, 403, 'Yasak');
    const isFont = /\.(woff2?|ttf)$/.test(file);
    return serveFile(req, res, file, { immutable: isFont });
  } catch (e) {
    console.error('Hata:', e);
    if (!res.headersSent) send(res, 500, { error: e.message || 'Sunucu hatası' });
  }
}
const server = http.createServer(istek);

// http ve https aynı portta: TLS bağlantısının ilk baytı 22'dir. Böylece güvenlik duvarında ikinci izin gerekmez.
let guvenli = null;
try { guvenli = https.createServer(require('./lib/guvenli.js')(DATA_DIR), istek); }
catch (e) { console.error('  Güvenli bağlantı açılamadı: ' + e.message); }
for (const s of [server, guvenli]) {
  if (!s) continue;
  s.requestTimeout = 0; // büyük video yüklemeleri için
  s.headersTimeout = 60000;
  s.keepAliveTimeout = 65000;
}
if (guvenli) guvenli.on('tlsClientError', () => {}); // sertifika uyarısında vazgeçen tarayıcı

const kapi = net.createServer({ noDelay: true }, soket => {
  const birak = () => soket.destroy();
  soket.on('error', birak);
  soket.setTimeout(60000, birak);
  soket.once('data', ilk => {
    soket.pause();
    soket.setTimeout(0);
    soket.removeListener('timeout', birak);
    soket.unshift(ilk);
    if (ilk[0] !== 22) server.emit('connection', soket);
    else if (guvenli) guvenli.emit('connection', soket);
    else return birak();
    process.nextTick(() => soket.resume());
  });
});

kapi.on('error', err => {
  if (err.code === 'EADDRINUSE') {
    console.error('\n  ' + PORT + ' numaralı port kullanımda. Afiş zaten açık olabilir.');
    console.error('  Başka port için: node server.js 8090\n');
  } else {
    console.error(err);
  }
  process.exit(1);
});

kapi.listen(PORT, HOST, () => {
  const addrs = lanAddresses();
  const line = '─'.repeat(56);
  console.log('\n  ' + line);
  console.log('  Afiş çalışıyor  ·  ' + db.settings.businessName);
  console.log('  ' + line);
  console.log('  Bu bilgisayarda yönetim:   http://localhost:' + PORT + '/yonetim');
  for (const a of addrs) {
    console.log('  Telefondan yönetim:        http://' + a + ':' + PORT + '/yonetim');
    console.log('  TV\'lerde açılacak adres:   http://' + a + ':' + PORT + '/tv');
  }
  if (!addrs.length) console.log('  Ağ bağlantısı bulunamadı. Bilgisayar Wi-Fi veya kabloya bağlı mı?');
  console.log('  ' + line);
  console.log('  Kapatmak için bu pencereyi kapatın veya Ctrl+C.\n');
});
