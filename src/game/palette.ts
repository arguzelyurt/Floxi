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
  '#F4F0E4', // 8 krem (yumuşak krem)
  '#945630', // 9 kahve (sıcak kakao)
];

/** Renk körlüğü modu için (Faz 3) */
export const SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '⬟', '♥', '○', '▼'];

// Açık, gözü yormayan pastel tema. Zemin: gök mavisi → krem → açık pembe (UI.sky/bg/blush),
// kartlar beyaz ve renkli alt gölgeli, metin koyu mor-lacivert.
export const UI = {
  bg: '#FAF5ED',
  bg2: '#F3EEF9',
  sky: '#E0F0F8',
  blush: '#F7EBF0',
  panel: '#FFFFFF',
  panelHi: '#EFE8F6',
  /** Kartların alt gölgesi (3D his) */
  shadow: '#E4D8EF',
  rail: '#FFFFFF',
  railEdge: '#E2D8F2',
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
  secret: '#D6CDE6',
};

/** Yazı tipleri: başlıklar Baloo 2, metin Nunito (App.tsx yükler) */
export const FONT = {
  title: 'Baloo2_800ExtraBold',
  body: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};
