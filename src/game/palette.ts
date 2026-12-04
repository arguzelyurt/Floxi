// Renk paleti. İndeksler src/core/pictures.ts ile aynı.
// Renkler birbirinden açıkça ayrılsın diye hem ton hem açıklık farklı seçildi.
// Gözü yormayan, mat ve pastel fakat canlı tonlar seçilmiştir:
export const COLORS = [
  '#C12D42', // 0 kırmızı (mat mercan kırmızı)
  '#EE8B3E', // 1 turuncu (mat kayısı turuncu)
  '#DDC640', // 2 sarı (mat sıcak güneş sarısı)
  '#4FBA5E', // 3 yeşil (mat taze çimen yeşili)
  '#43BAC6', // 4 turkuaz (mat havuz mavisi / gök camgöbeği)
  '#1D42B7', // 5 mavi (mat kobalt mavi)
  '#CF87FF', // 6 mor (mat leylak orkide)
  '#F281B5', // 7 pembe (mat çiçek pembesi)
  '#DAC29D', // 8 krem (yumuşak tereyağı kremi — pastel zeminde net görünür)
  '#804E2B', // 9 kahve (sıcak kakao)
];

/** Renk körlüğü modu için (Faz 3) */
export const SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '⬟', '♥', '○', '▼'];

// Gözü yormayan, beyazsız yumuşak pastel tema:
// Zemin gök mavisi → lavanta sis → pudra gül; kartlar yumuşak lavanta-inci, metin koyu lacivert-erik.
export const UI = {
  bg: '#CCC6DD',
  bg2: '#C2BAD8',
  sky: '#B4CEE1',
  blush: '#D8C2D4',
  panel: '#D8D3E4',
  panelHi: '#C9C1DD',
  /** Kartların alt gölgesi (3D his) */
  shadow: '#B6ABD0',
  rail: '#D6D1E4',
  railEdge: '#BAAFD6',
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
  secret: '#AEA5C9',
};

/** Yazı tipleri: başlıklar Baloo 2, metin Nunito (App.tsx yükler) */
export const FONT = {
  title: 'Baloo2_800ExtraBold',
  body: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};
