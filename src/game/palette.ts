// Renk paleti. İndeksler src/core/pictures.ts ile aynı.
// Renkler birbirinden açıkça ayrılsın diye hem ton hem açıklık farklı seçildi:
// kırmızı / turuncu / sarı sıcak ve parlaklıkları farklı; yeşil saf yeşil, turkuaz açık camgöbeği;
// mavi koyu, mor açık menekşe, pembe açık. Renk körlüğü modunda ayrıca semboller var.
export const COLORS = [
  '#F03A3A', // 0 kırmızı
  '#FF8C1A', // 1 turuncu
  '#FFE03A', // 2 sarı
  '#36C93A', // 3 yeşil
  '#3FE4F2', // 4 turkuaz (açık camgöbeği)
  '#1E3FD8', // 5 mavi (koyu)
  '#D070FF', // 6 mor (açık menekşe)
  '#FF86CF', // 7 pembe (açık)
  '#F4F1DE', // 8 krem
  '#9A5A32', // 9 kahve
];

/** Renk körlüğü modu için (Faz 3) */
export const SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '⬟', '♥', '○', '▼'];

// Açık, renkli tema (koyu tema kaldırıldı). Zemin: gök mavisi → krem → açık pembe (UI.sky/bg/blush),
// kartlar beyaz ve renkli alt gölgeli, metin koyu mor-lacivert.
export const UI = {
  bg: '#FFF6EC',
  bg2: '#F4EEFF',
  sky: '#DDF3FF',
  blush: '#FFE9F3',
  panel: '#FFFFFF',
  panelHi: '#EFE8F8',
  /** Kartların alt gölgesi (3D his) */
  shadow: '#E6DAF2',
  rail: '#FFFFFF',
  railEdge: '#E4DAF7',
  text: '#2A2550',
  dim: '#6A6390',
  /** Parlak dolgu üstündeki yazı */
  ink: '#2A2550',
  accent: '#4FC3F7',
  accentText: '#1F6FB8',
  gold: '#FFC83D',
  goldText: '#A86A00',
  pink: '#FF4F9A',
  orange: '#FF7A45',
  green: '#2CB65E',
  danger: '#E5484D',
  secret: '#D9D0EA',
};

/** Yazı tipleri: başlıklar Baloo 2, metin Nunito (App.tsx yükler) */
export const FONT = {
  title: 'Baloo2_800ExtraBold',
  body: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};
