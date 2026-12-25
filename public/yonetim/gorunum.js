/* Koyu, aydınlık ya da otomatik görünüm. Sayfa boyanmadan önce karar verilsin diye <head> içinde,
   modül olmadan çalışır. Seçim yalnızca bu cihazda saklanır; TV'lere etkisi yoktur. */
(function () {
  var ANAHTAR = 'afis-gorunum', kok = document.documentElement, hafiza = null;
  var cihaz = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : { matches: false };

  function secili() {
    var v = hafiza;
    try { v = localStorage.getItem(ANAHTAR) || hafiza; } catch (e) { /* gizli pencere: seçim sayfa açıkken geçerli */ }
    return v === 'acik' || v === 'otomatik' ? v : 'koyu';
  }
  function meta(ad, deger) {
    var m = document.querySelector('meta[name="' + ad + '"]');
    if (m) m.setAttribute('content', deger);
  }
  function uygula() {
    var s = secili(), acik = s === 'acik' || (s === 'otomatik' && cihaz.matches);
    kok.classList.add('gorunum-degisiyor'); // düğmeler sayfanın gerisinde kalmasın diye geçişler bir kare kapalı
    kok.setAttribute('data-tema', acik ? 'acik' : 'koyu');
    meta('color-scheme', acik ? 'light' : 'dark');
    meta('theme-color', acik ? '#f0f0f2' : '#0e0e10');
    void kok.offsetWidth;
    requestAnimationFrame(function () { requestAnimationFrame(function () { kok.classList.remove('gorunum-degisiyor'); }); });
    if (gorunum.degisti) gorunum.degisti(s);
  }

  var gorunum = window.afisGorunum = {
    secili: secili,
    sec: function (v) {
      hafiza = v;
      try { localStorage.setItem(ANAHTAR, v); } catch (e) { /* */ }
      uygula();
    },
    degisti: null // Kurulum sayfası düğmelerini buradan günceller
  };
  uygula();
  if (cihaz.addEventListener) cihaz.addEventListener('change', uygula);
  else if (cihaz.addListener) cihaz.addListener(uygula);
  window.addEventListener('storage', function (e) { if (e.key === ANAHTAR) uygula(); }); // başka sekmede değişti
})();
