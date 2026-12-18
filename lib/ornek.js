'use strict';
// İlk açılışta gelen örnek içerik. Fiyatlar ve ürünler örnektir; işletme kendi menüsüyle değiştirir.

module.exports = function ornek() {
  let n = 0;
  const id = p => p + (++n).toString(36) + Math.random().toString(36).slice(2, 6);
  const item = (name, desc, prices, tags) => ({
    id: id('u'), name, desc: desc || '', prices: [].concat(prices), tags: tags || [],
    imageId: null, soldOut: false, hidden: false
  });

  const cats = [
    {
      id: id('k'), name: 'Sıcak Kahveler', note: '', priceLabels: ['Küçük', 'Büyük'], items: [
        item('Espresso', 'Tek shot, koyu kavrum', ['95', '120']),
        item('Americano', 'Espresso ve sıcak su', ['120', '145']),
        item('Latte', 'Espresso, buharda süt', ['140', '165'], ['populer']),
        item('Flat White', 'Çift ristretto, ince süt köpüğü', ['150', '175']),
        item('Cortado', 'Eşit espresso ve süt', ['130', '150']),
        item('Türk Kahvesi', 'Lokum ile', ['110', '140'])
      ]
    },
    {
      id: id('k'), name: 'Soğuk İçecekler', note: '', priceLabels: ['Küçük', 'Büyük'], items: [
        item('Iced Latte', '', ['150', '175']),
        item('Cold Brew', '16 saat demlenmiş', ['160', '185'], ['yeni']),
        item('Limonata', 'Taze sıkım, nane', ['110', '135'], ['vegan']),
        item('Ev Yapımı Soğuk Çay', 'Şeftali ve kekik', ['100', '120'])
      ]
    },
    {
      id: id('k'), name: 'Kahvaltı', note: 'Her gün 08:00 – 12:00', priceLabels: [], items: [
        item('Serpme Kahvaltı', 'İki kişilik; peynirler, zeytin, reçeller, sıcaklar', '890', ['populer']),
        item('Menemen', 'Köy domatesi, sivri biber', '240'),
        item('Avokado Tost', 'Ekşi maya ekmek, poşe yumurta', '290', ['sef']),
        item('Pancake', 'Akçaağaç şurubu, mevsim meyvesi', '260'),
        item('Simit Tabağı', 'Beyaz peynir, domates, salatalık', '180', ['vegan'])
      ]
    },
    {
      id: id('k'), name: 'Başlangıçlar', note: '', priceLabels: [], items: [
        item('Mercimek Çorbası', 'Tereyağlı pul biber', '160'),
        item('Humus', 'Tahin, nohut, sıcak pide', '210', ['vegan']),
        item('Çıtır Kalamar', 'Tarator sos', '340'),
        item('Burrata Salata', 'Domates, fesleğen, zeytinyağı', '380', ['sef'])
      ]
    },
    {
      id: id('k'), name: 'Ana Yemekler', note: '', priceLabels: [], items: [
        item('Izgara Köfte', 'Közlenmiş biber, piyaz', '420', ['populer']),
        item('Dana Burger', '180 g köfte, cheddar, ev patatesi', '460'),
        item('Tavuk Şiş', 'Bulgur pilavı, yoğurt', '390'),
        item('Mantarlı Risotto', 'Parmesan, trüf yağı', '410'),
        item('Levrek Izgara', 'Roka, limon, fırın sebze', '560', ['sef']),
        item('Acılı Penne', 'Arrabbiata sos', '330', ['acili', 'vegan'])
      ]
    },
    {
      id: id('k'), name: 'Tatlılar', note: '', priceLabels: [], items: [
        item('San Sebastian', 'Sıcak çikolata sos', '240', ['populer']),
        item('Fırın Sütlaç', 'Fındık', '170'),
        item('Brownie', 'Dondurma ile', '210'),
        item('Mevsim Meyveleri', '', '190', ['vegan'])
      ]
    },
    {
      id: id('k'), name: 'Kokteyller', note: '', priceLabels: [], items: [
        item('Negroni', 'Cin, vermut, bitter', '480'),
        item('Aperol Spritz', 'Aperol, prosecco, soda', '450', ['populer']),
        item('Espresso Martini', 'Votka, kahve likörü, taze espresso', '490', ['yeni']),
        item('Moscow Mule', 'Votka, zencefil, lime', '440'),
        item('Margarita', 'Tekila, triple sec, lime', '470'),
        item('Ev Kokteyli', 'Barmen ne öneriyorsa', '460', ['sef'])
      ]
    },
    {
      id: id('k'), name: 'Biralar', note: '', priceLabels: ['33 cl', '50 cl'], items: [
        item('Fıçı Lager', '', ['190', '250']),
        item('Fıçı IPA', '', ['230', '300'], ['yeni']),
        item('Buğday Birası', '', ['220', '290']),
        item('Alkolsüz', '', ['150', ''])
      ]
    }
  ];

  const C = name => cats.find(c => c.name === name).id;

  const boards = [
    {
      id: id('b'), name: 'Kahve Panosu', template: 'fiyat', paletteId: 'espresso',
      title: 'Kahve', subtitle: '', categoryIds: [C('Sıcak Kahveler'), C('Soğuk İçecekler')],
      options: { showDesc: true, showLogo: true, logoTone: 'auto', showTags: true }
    },
    {
      id: id('b'), name: 'Kahvaltı', template: 'bistro', paletteId: 'kagit',
      title: 'Kahvaltı', subtitle: 'Her gün 08:00 – 12:00', categoryIds: [C('Kahvaltı')],
      options: { showDesc: true, showLogo: true, logoTone: 'auto', showTags: true }
    },
    {
      id: id('b'), name: 'Akşam Menüsü', template: 'manset', paletteId: 'murekkep',
      title: '', subtitle: '', categoryIds: [C('Başlangıçlar'), C('Ana Yemekler')],
      options: { showDesc: true, showLogo: true, logoTone: 'auto', showTags: true }
    },
    {
      id: id('b'), name: 'Kokteyl Barı', template: 'neon', paletteId: 'neon',
      title: 'Bar', subtitle: '', categoryIds: [C('Kokteyller'), C('Biralar')],
      options: { showDesc: true, showLogo: true, logoTone: 'auto', showTags: true }
    },
    {
      id: id('b'), name: 'Tatlılar', template: 'tahta', paletteId: 'tahta',
      title: 'Tatlılar', subtitle: '', categoryIds: [C('Tatlılar')],
      options: { showDesc: true, showLogo: true, logoTone: 'auto', showTags: true }
    },
    {
      id: id('b'), name: 'Happy Hour', template: 'kampanya', paletteId: 'narenciye',
      title: 'Happy Hour', subtitle: 'Tüm kokteyllerde', categoryIds: [],
      promo: { badge: '%30', badgeNote: 'indirim', when: 'Her gün 17:00 – 19:00', imageId: null, note: 'Bara sorun.' },
      options: { showLogo: true, logoTone: 'auto' }
    }
  ];

  const B = name => boards.find(b => b.name === name).id;
  const pitem = (refId, duration, transition, schedule) => ({
    id: id('i'), type: 'board', refId, duration, transition, enabled: true, schedule: schedule || null
  });

  const playlists = [
    {
      id: id('p'), name: 'Gündüz', items: [
        pitem(B('Kahve Panosu'), 20, 'fade'),
        pitem(B('Kahvaltı'), 20, 'slide', { days: [1, 2, 3, 4, 5, 6, 0], from: '07:00', to: '12:00' }),
        pitem(B('Tatlılar'), 15, 'wipe')
      ]
    },
    {
      id: id('p'), name: 'Akşam', items: [
        pitem(B('Akşam Menüsü'), 25, 'fade'),
        pitem(B('Kokteyl Barı'), 20, 'zoom'),
        pitem(B('Happy Hour'), 10, 'slide', { days: [1, 2, 3, 4, 5, 6, 0], from: '17:00', to: '19:00' })
      ]
    }
  ];

  return {
    settings: {
      businessName: 'Örnek Kafe & Bar', tagline: '', currency: '₺', currencyAfter: true,
      logoId: null, pinHash: null, customPalettes: [], sample: true
    },
    catalog: { categories: cats },
    boards, playlists, screens: [], media: []
  };
};
