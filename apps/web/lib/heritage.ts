export const heritageImages = {
  'hoi-an': {
    src: '/images/hoi-an.webp',
    alt: 'Con phố với những ngôi nhà vàng và mái ngói ở Hội An',
    title: 'Phố cổ Hội An',
    author: 'Christophe95',
    source: 'https://commons.wikimedia.org/wiki/File:Street_in_Hoi_An_2.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  'dong-son': {
    src: '/images/dong-son.webp',
    alt: 'Trống đồng Đông Sơn trưng bày tại Bảo tàng Guimet',
    title: 'Trống đồng Đông Sơn',
    author: 'Grenouille vert',
    source: 'https://commons.wikimedia.org/wiki/File:Trong_dong_Dong_Son.jpg',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  'bat-trang': {
    src: '/images/bat-trang.webp',
    alt: 'Người dân vận chuyển gốm ở làng Bát Tràng',
    title: 'Làng gốm Bát Tràng',
    author: 'Steven C. Price',
    source: 'https://commons.wikimedia.org/wiki/File:Bat-Trang-Ceramic-Village1.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  terraces: {
    src: '/images/terraces.webp',
    alt: 'Ruộng bậc thang và bản làng ở thung lũng Lìm Mông, Mù Cang Chải',
    title: 'Thung lũng Lìm Mông',
    author: 'Mebayluon Paragliding',
    source:
      'https://commons.wikimedia.org/wiki/File:Rice_terraces_of_Lim_Mong_valley_seen_from_a_paraglider,_Mu_Cang_Chai.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
} as const;

export type HeritageImageKey = keyof typeof heritageImages;
