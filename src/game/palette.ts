// Renk paleti. İndeksler src/core/pictures.ts ile aynı.
// Renkler birbirinden açıkça ayrılsın diye hem ton hem açıklık farklı seçildi.
// Gözü yormayan, mat ve pastel fakat canlı tonlar seçilmiştir:
export const COLORS = [
  '#E64545', // 0 kırmızı (mat mercan kırmızı)
  '#F5882C', // 1 turuncu (mat kayısı turuncu)
  '#F5D638', // 2 sarı (mat sıcak güneş sarısı)
  '#36BC54', // 3 yeşil (mat taze çimen yeşili)
  '#42D2DF', // 4 turkuaz (mat havuz mavisi / gök camgöbeği)
  '#2143CA', // 5 mavi (mat kobalt mavi)
  '#CC6CF2', // 6 mor (mat leylak orkide)
  '#F77BBF', // 7 pembe (mat çiçek pembesi)
  '#EBE2CC', // 8 krem (sıcak kum kremi — açık zeminde kaybolmaz)
  '#945630', // 9 kahve (sıcak kakao)
];

/** Renk körlüğü modu için (Faz 3) */
export const SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '⬟', '♥', '○', '▼'];

// Açık, gözü yormayan pastel tema. Zemin: gök mavisi → krem → açık pembe (UI.sky/bg/blush),
// kartlar sıcak fildişi ve renkli alt gölgeli, metin koyu mor-lacivert.
export const UI = {
  bg: '#F4EDE3',
  bg2: '#EDE7F4',
  sky: '#DCEBF4',
  blush: '#F3E5EB',
  panel: '#FAF6F0',
  panelHi: '#EAE2F3',
  /** Kartların alt gölgesi (3D his) */
  shadow: '#DFD2EB',
  rail: '#FAF6F0',
  railEdge: '#DDD2EC',
  text: '#2A2550',
  dim: '#6D6692',
  /** Parlak dolgu üstündeki yazı */
  ink: '#2A2550',
  accent: '#56B8E6',
  accentText: '#1E6DA8',
  gold: '#F0BC38',
  goldText: '#9A6200',
  pink: '#F05896',
  orange: '#F27542',
  green: '#34B05C',
  danger: '#DF484E',
  secret: '#D0C6E2',
};

/** Yazı tipleri: başlıklar Baloo 2, metin Nunito (App.tsx yükler) */
export const FONT = {
  title: 'Baloo2_800ExtraBold',
  body: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};
