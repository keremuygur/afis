'use strict';
// Yerel https sertifikası. Tarayıcılar ekran paylaşımına yalnızca güvenli bağlantıda izin verir;
// ağdaki başka bir bilgisayardan yansıtmak için sunucu kendi sertifikasını bir kez üretir.
// Node.js'te hazır sertifika üretici yok; X.509 yapısı burada elle (DER) kurulur.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');

const GUN = 24 * 3600 * 1000;

function der(etiket, ...parcalar) {
  const g = Buffer.concat(parcalar);
  let boy;
  if (g.length < 128) boy = [g.length];
  else if (g.length < 256) boy = [0x81, g.length];
  else boy = [0x82, g.length >> 8, g.length & 255];
  return Buffer.concat([Buffer.from([etiket, ...boy]), g]);
}
const dizi = (...p) => der(0x30, ...p);
const oid = hex => der(0x06, Buffer.from(hex, 'hex'));
const evet = der(0x01, Buffer.from([0xff]));
const zaman = t => der(0x17, Buffer.from(new Date(t).toISOString().replace(/^..|[-:T]|\.\d+/g, ''))); // YYAAGGSSDDSSZ
const ad = s => dizi(der(0x31, dizi(oid('550403'), der(0x0c, Buffer.from(s, 'utf8')))));

function sertifikaUret(ipler) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const seri = crypto.randomBytes(12);
  seri[0] = (seri[0] & 0x7f) | 0x40; // pozitif ve baştaki sıfırsız
  const ecdsaSha256 = dizi(oid('2a8648ce3d040302'));
  const ekler = dizi(
    dizi(oid('551d13'), evet, der(0x04, dizi())),                                  // CA değil
    dizi(oid('551d0f'), evet, der(0x04, der(0x03, Buffer.from([7, 0x80])))),        // digitalSignature
    dizi(oid('551d25'), der(0x04, dizi(oid('2b06010505070301')))),                  // serverAuth
    dizi(oid('551d11'), der(0x04, dizi(der(0x82, Buffer.from('localhost')),
      ...ipler.map(ip => der(0x87, Buffer.from(ip.split('.').map(Number)))))))
  );
  const govde = dizi(
    der(0xa0, der(0x02, Buffer.from([2]))), der(0x02, seri), ecdsaSha256,
    ad('Afis yerel sunucu'), dizi(zaman(Date.now() - GUN), zaman(Date.now() + 820 * GUN)), ad('Afis yerel sunucu'),
    publicKey.export({ type: 'spki', format: 'der' }), der(0xa3, ekler)
  );
  const imza = crypto.sign('sha256', govde, privateKey);
  const tam = dizi(govde, ecdsaSha256, der(0x03, Buffer.from([0]), imza));
  return {
    key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    cert: '-----BEGIN CERTIFICATE-----\n' + tam.toString('base64').match(/.{1,64}/g).join('\n') + '\n-----END CERTIFICATE-----\n'
  };
}

// Aynı sertifika saklanır; her açılışta değişseydi tarayıcı her seferinde yeniden uyarırdı
module.exports = function sertifika(klasor) {
  const dosya = path.join(klasor, 'sertifika.json');
  try {
    const s = JSON.parse(fs.readFileSync(dosya, 'utf8'));
    if (new Date(new crypto.X509Certificate(s.cert).validTo) - Date.now() > 30 * GUN) return s;
  } catch (e) { /* yok ya da bozuk: yeniden üretilir */ }
  const ipler = [].concat(...Object.values(os.networkInterfaces())).filter(a => a.family === 'IPv4').map(a => a.address);
  const s = sertifikaUret(ipler);
  try { fs.writeFileSync(dosya, JSON.stringify(s), { mode: 0o600 }); } catch (e) {}
  return s;
};
