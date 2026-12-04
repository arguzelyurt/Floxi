// Seviye şekilleri: matematikle çizilen, sol-sağ simetrik siluetler + renk desenleri.
// x: -1 (sol) … 1 (sağ), y: -1 (üst) … 1 (alt). Hepsi |x| üzerinden çalışır (simetri).

type F = (x: number, y: number) => boolean;

const disc = (cx: number, cy: number, r: number): F => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const oval = (cx: number, cy: number, rx: number, ry: number): F => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const box = (x0: number, x1: number, y0: number, y1: number): F => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
/** Yamuk: y0'da yarı genişlik a, y1'de b (üçgen için a=0) */
const trap = (y0: number, y1: number, a: number, b: number): F => (x, y) =>
  y >= y0 && y <= y1 && Math.abs(x) <= a + ((b - a) * (y - y0)) / (y1 - y0);
const any = (...fs: F[]): F => (x, y) => fs.some((f) => f(x, y));
const not = (a: F, b: F): F => (x, y) => a(x, y) && !b(x, y);
/** n köşeli/yapraklı: tepe yukarı bakar */
const polar = (r: (a: number) => number, cy = 0): F => (x, y) =>
  Math.hypot(x, y - cy) <= r(Math.atan2(x, -(y - cy)));
const star = (n: number, inner: number): F =>
  polar((a) => {
    const s = (((a / ((2 * Math.PI) / n)) % 1) + 1) % 1;
    return 1.12 - (1.12 - inner) * (1 - Math.abs(s * 2 - 1));
  }, 0.05);
const flower = (n: number): F => polar((a) => 0.72 + 0.36 * Math.abs(Math.cos((n * a) / 2)));
const heart: F = (x, y) => {
  const X = x * 1.18;
  const Y = -y * 1.18 + 0.12;
  return (X * X + Y * Y - 1) ** 3 - X * X * Y * Y * Y <= 0;
};

/** Hepsi |x| ile değerlendirilir: sağ yarıyı tarif etmek yeter */
export const SHAPES: F[] = [
  // ilk üçü küçük tahtada da okunur
  heart,
  disc(0, 0, 1.05),
  (x, y) => x + Math.abs(y) <= 1.12, // baklava
  star(5, 0.55),
  flower(6),
  flower(4),
  (x, y) => x <= 1 && Math.abs(y) + x * 0.5 <= 1.1, // altıgen
  not(disc(0, 0, 1.08), disc(0, 0, 0.34)), // simit
  star(8, 0.78),
  any(oval(0.55, -0.42, 0.52, 0.55), oval(0.45, 0.48, 0.44, 0.45), box(0, 0.14, -0.75, 0.85)), // kelebek
  any(disc(0, -0.2, 0.62), disc(0.55, 0.15, 0.48), box(0, 0.62, 0.15, 0.62)), // bulut
  any((x, y) => oval(0, -0.15, 1.05, 0.8)(x, y) && y <= 0.1, box(0, 0.4, 0.1, 0.95)), // mantar
  any(trap(-1, -0.35, 0.05, 0.62), trap(-0.55, 0.15, 0.2, 0.85), trap(-0.1, 0.62, 0.35, 1.05), box(0, 0.22, 0.6, 1)), // çam
  any(box(0, 0.95, 0.15, 0.8), trap(-0.7, 0.15, 0, 0.3), (x, y) => y <= 0.2 && y >= -0.55 + (0.95 - x) * 1.3 && x <= 0.95 && x >= 0.45), // taç
  any(disc(0, 0.15, 0.88), trap(-1, -0.1, 0, 0.3), (x, y) => y >= -1 && y <= -0.25 && x >= 0.35 && x <= 0.85 && y >= -1 + (0.85 - x) * 1.2), // kedi
  any(disc(0, 0.12, 0.86), disc(0.68, -0.6, 0.38)), // ayı
  any(disc(0, 0.38, 0.65), oval(0.34, -0.45, 0.22, 0.58)), // tavşan
  any(disc(0.36, 0.1, 0.7), box(0, 0.1, -1, -0.5), oval(0.3, -0.82, 0.26, 0.15)), // elma
  not(any(oval(0, -0.2, 0.9, 0.85), box(0, 0.9, -0.2, 0.95)), (x, y) => y > 0.7 && Math.abs(((x * 3) % 1) - 0.5) < 0.28), // hayalet
  any(oval(0, -0.15, 0.55, 0.75), trap(-0.2, 0.55, 0.5, 0.95), box(0, 1.05, 0.5, 0.7), disc(0, 0.86, 0.22)), // çan
  any(oval(0, -0.25, 0.46, 0.8), (x, y) => y >= 0.05 && y <= 0.85 && x <= 0.4 + (y - 0.05) * 0.75, box(0, 0.22, 0.5, 1)), // roket
  any(trap(-1, -0.1, 0, 1.08), box(0, 0.78, -0.1, 0.95)), // ev
  any((x, y) => box(0, 1.05, -0.8, -0.2)(x, y) && x <= 1.05, oval(0, -0.4, 0.72, 0.8), box(0, 0.18, 0.2, 0.75), trap(0.65, 0.98, 0.3, 0.62)), // kupa
  any(oval(0, -0.28, 0.82, 0.75), trap(0.35, 0.62, 0.22, 0.05), box(0, 0.08, 0.55, 1), trap(0.82, 1, 0.1, 0.34)), // balon
  any(disc(0, -0.38, 0.65), disc(0.34, -0.18, 0.46), trap(0.1, 1.05, 0.66, 0)), // dondurma
  any(disc(0, -0.55, 0.45), disc(0, 0.38, 0.65), box(0, 0.42, -1.05, -0.8)), // kardan adam
  any(trap(-0.85, -0.3, 0.6, 1.08), trap(-0.3, 0.95, 1.08, 0)), // mücevher
  any(oval(0, 0.1, 0.8, 0.72), disc(0.58, -0.42, 0.34)), // kurbağa
  any(disc(0, -0.5, 0.46), disc(0.5, 0.18, 0.46), box(0, 0.12, 0, 1), disc(0, 0, 0.3)), // yonca
  any((x, y) => y >= -0.75 && y <= 0.2 && x <= 0.85 && !(y < -0.3 && Math.abs(x - 0.42) < 0.2), oval(0, 0.15, 0.85, 0.6), box(0, 0.1, 0.6, 1)), // lale
  any(trap(-1, 0, 0, 0.55), trap(0, 1, 0.55, 0), (x, y) => x + Math.abs(y) * 2.6 <= 1.1), // pırıltı
  any(box(0, 0.95, -0.85, 0.2), trap(0.2, 1.02, 0.95, 0)), // kalkan
  any(trap(-1, 0.35, 0, 0.82), disc(0, 0.28, 0.76)), // damla
  any((x, y) => y >= -0.85 && y <= 0.85 && x <= Math.abs(y) * 1.1 + 0.18 && x <= 1.05, box(0, 0.3, -0.35, 0.35)), // papyon
  any(oval(0, 0.1, 0.68, 0.55), disc(0.82, -0.45, 0.32), (x, y) => x > 0.5 && x < 1 && Math.abs(y - 0.45) < 0.14, box(0.2, 0.4, -0.65, -0.3)), // yengeç
  any(oval(0, -0.1, 1.05, 0.55), (x, y) => y <= 0.05 && x * x + (y * 1.2) ** 2 <= 0.7, box(0.3, 0.55, 0.35, 0.8)), // ufo
];

export const SIMPLE_SHAPES = 4; // küçük tahtalarda yalnız bunlar

export const PATTERNS = 7;

/** Hücrenin renk bandı (0…): hepsi sol-sağ simetriktir */
export function band(pattern: number, x: number, y: number, depth: number): number {
  const ax = Math.abs(x);
  switch (pattern % PATTERNS) {
    case 0: return Math.floor(depth / 1.5); // soğan halkaları
    case 1: return Math.floor((y + 1) * 3); // yatay şeritler
    case 2: return Math.floor(ax * 3.5); // dikey şeritler
    case 3: return Math.floor(Math.hypot(x, y) * 3.4); // iç içe daireler
    case 4: return Math.floor((ax + Math.abs(y)) * 2.6); // iç içe baklava
    case 5: return Math.floor((Math.atan2(ax, -y) / Math.PI) * 5); // güneş dilimleri
    default: return Math.floor((y + ax * 0.9 + 1) * 2.6); // zikzak
  }
}
