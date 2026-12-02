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
  '#FAF3E3', // 8 krem (yumuşak tereyağı kremi — pastel zeminde net görünür)
  '#945630', // 9 kahve (sıcak kakao)
];

/** Renk körlüğü modu için (Faz 3) */
export const SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '⬟', '♥', '○', '▼'];

// Gözü yormayan, beyazsız yumuşak pastel tema:
// Zemin gök mavisi → lavanta sis → pudra gül; kartlar yumuşak lavanta-inci, metin koyu lacivert-erik.
export const UI = {
  bg: '#DFD8EE',
  bg2: '#D4CBE8',
  sky: '#C5E1F2',
  blush: '#ECD4E4',
  panel: '#ECE7F5',
  panelHi: '#DCD3EE',
  /** Kartların alt gölgesi (3D his) */
  shadow: '#C7BBE0',
  rail: '#EAE4F5',
  railEdge: '#CBBFE6',
  text: '#231E44',
  dim: '#5A5282',
  /** Parlak dolgu üstündeki yazı */
  ink: '#231E44',
  accent: '#52B4E2',
  accentText: '#1A649C',
  gold: '#EBB634',
  goldText: '#8A5600',
  pink: '#E85692',
  orange: '#EC7240',
  green: '#32AA58',
  danger: '#D9464C',
  secret: '#BEB4D8',
};

/** Yazı tipleri: başlıklar Baloo 2, metin Nunito (App.tsx yükler) */
export const FONT = {
  title: 'Baloo2_800ExtraBold',
  body: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};
