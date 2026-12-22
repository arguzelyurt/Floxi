// Tohumlu seviye üretici.
//
// Çözülebilirlik garantisi: resim önce "çözülerek" flox dizisi çıkarılır. Her adımda görünür
// bir renk seçilir, o renkte bir flox tam tur attırılır ve şarjı tam olarak sildiği piksel
// sayısına eşitlenir. Bu dizi şeritlere sırası bozulmadan dağıtıldığı için, diziyi sırayla
// oynamak her zaman rıhtıma hiç park etmeden (3 yıldız) çözer.
// Zorluk; resmin katmanlı olması (iç renkler dışarıdan görünmez), renk sayısı ve rıhtım
// büyüklüğüyle ayarlanır. Zor seviyelerde rıhtımda bir yer eksik.

import LEVEL_DATA from './levelData.json';
import { PICTURES, Picture } from './pictures';
import { band, PATTERNS, SHAPES, SIMPLE_SHAPES } from './shapes';
import { applyMove, Cell, EMPTY, Flox, initialState, Level, legalMoves, Lock, reveal, runLoop } from './rules';
import { hashSeed, mulberry32, pick, randInt, Rng, shuffle } from './rng';
import { solve } from './solver';

export const PALETTE_SIZE = 8; // rastgele resimlerde kullanılan renk sayısı üst sınırı

export interface Difficulty {
  size: number;
  colors: number;
  lanes: number;
  dockSize: number;
  charges: number[];
  /** İç renkler dış katmanların altında (gerçek zorluk buradan gelir) */
  layered: boolean;
  hard: boolean;
  /** İçerideki (başta görünmeyen) piksellerin gizlenme oranı */
  hiddenFrac: number;
  /** Kilitli şerit sayısı */
  lockedLanes: number;
  /** Şerit sıraları karıştırılır (çözücü doğrular): oyuncunun rıhtımı planlaması gerekir */
  shuffle: boolean;
  /** Hedef zorluk: rastgele oynayan bir botun kazanma oranı (0-1). Düşük = zor */
  target: number;
}

/** Eğrinin ana hattı: [seviye, hedef bot kazanma oranı]. Arası doğrusal. */
const CURVE: [number, number][] = [[4, 0.66], [10, 0.5], [20, 0.38], [30, 0.26], [60, 0.18], [150, 0.14], [400, 0.1], [1000, 0.08]];
/** Her 10 seviyelik dalga (1-9, 0 = Zor): girişte nefes, sona doğru tırmanış */
const WAVE = [-0.1, 0.09, 0.06, 0.03, 0, 0.1, 0.03, 0, -0.03, -0.05];

/**
 * Seviyeye göre hedef bot kazanma oranı (rastgele oynayan bir bot; insan bundan çok daha iyi oynar).
 * İlk 3 seviye öğretici; sonra ana hat yavaşça zorlaşır, üstüne 10'luk dalga biner:
 * ne sürekli zor ne sürekli kolay. Zor seviyeler (10'un katı) dalganın tepesi, resim seviyeleri dinlenme.
 */
export function targetWinRate(n: number, hard: boolean, picture: boolean): number {
  if (n <= 3) return 1;
  let base = CURVE[CURVE.length - 1][1];
  for (let i = 1; i < CURVE.length; i++) {
    const [b, tb] = CURVE[i];
    const [a, ta] = CURVE[i - 1];
    if (n <= b) {
      base = ta + ((tb - ta) * (Math.max(a, n) - a)) / (b - a);
      break;
    }
  }
  const wave = hard ? -0.1 : n % 10 === 0 ? 0 : WAVE[n % 10];
  return Math.max(0.06, Math.min(0.8, base + wave + (picture ? 0.05 : 0)));
}

/**
 * 3 yıldız sınırı: çözücünün bulduğu çözümde rıhtıma inen flox sayısı (ek pay yok).
 * Oyuncu flox'ları sırayla göndererek çözümü birebir uygulayabilir; 3★ her zaman mümkündür.
 */
export function parFor(level: Level): number {
  const r = solve(level, initialState(level), 12000);
  if (!r.moves) return 2; // çözücü sınıra takıldı: cömert sınır
  let st = initialState(level);
  for (const m of r.moves) st = applyMove(level, st, m).state;
  return st.parked;
}

export const isHardLevel = (n: number): boolean => n >= 10 && n % 10 === 0;

export function difficultyFor(n: number): Difficulty {
  // 1-3 öğretici; 4'ten itibaren şeritler karışık, 8'den sonra 5 renk ve küçük rıhtım, 15'ten sonra 6 renk
  const hard = isHardLevel(n);
  const size = n <= 3 ? 8 : n <= 6 ? 10 : n <= 40 ? 12 : n <= 200 ? 13 : 14;
  const colors = n <= 3 ? 3 : n <= 7 ? 4 : n <= 14 ? 5 : n <= 120 ? 6 : n <= 500 ? (n % 3 === 0 ? 7 : 6) : n % 2 ? 7 : 6;
  const lanes = n <= 2 ? 2 : n <= 6 ? 3 : n <= 35 ? 4 : 5;
  const charges = size <= 12 ? [4, 6, 8] : [5, 8, 10];
  const baseDock = n <= 3 ? 5 : n <= 5 ? 4 : 3;
  const hiddenFrac = n < 12 ? 0 : Math.min(0.6, 0.3 + (n - 12) * 0.01);
  const lockedLanes = n >= 18 && lanes >= 4 ? (n >= 36 ? 2 : 1) : 0;
  return {
    size,
    colors,
    lanes,
    // 20'den sonra seviyelerin yarısında rıhtım 2 yerli (Zor seviyeler dahil); diğerleri nefes aldırır
    dockSize: n >= 20 && (hard || (n > 20 && [1, 3, 6, 8].includes(n % 10))) ? Math.max(2, baseDock - 1) : baseDock,
    charges,
    layered: n > 3,
    hard,
    hiddenFrac,
    lockedLanes,
    shuffle: n >= 4,
    target: targetWinRate(n, hard, false),
  };
}

/**
 * Şekil + desen + renkler: `variant` (seviye no) şekli ve deseni sırayla gezer, komşu seviyeler
 * birbirine benzemez; renkler tohumdan gelir. Sonuç sol-sağ simetriktir.
 */
export function shapePicture(rng: Rng, size: number, colors: number, variant: number): Picture {
  const pool = size < 12 ? SIMPLE_SHAPES : SHAPES.length;
  // 11, şekil sayısıyla aralarında asal: hepsi sırayla gelir
  const shape = SHAPES[(variant * 11) % pool];
  const pattern = (variant + Math.floor(variant / SHAPES.length)) % PATTERNS;
  const w = size;
  const h = size;
  const norm = (i: number) => ((i + 0.5) / size) * 2 - 1;
  const inside = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h && shape(Math.abs(norm(x)), norm(y));
  const mask = Array.from({ length: w * h }, (_, i) => inside(i % w, (i / w) | 0));
  // Kenara uzaklık (soğan deseni için)
  const depth = mask.map(() => -1);
  let q: number[] = [];
  const around = (i: number) =>
    [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => {
      const x = (i % w) + dx;
      const y = ((i / w) | 0) + dy;
      return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
    });
  mask.forEach((m, i) => {
    if (m && around(i).some((j) => j < 0 || !mask[j])) {
      depth[i] = 0;
      q.push(i);
    }
  });
  while (q.length) {
    const next: number[] = [];
    for (const i of q)
      for (const j of around(i))
        if (j >= 0 && mask[j] && depth[j] < 0) {
          depth[j] = depth[i] + 1;
          next.push(j);
        }
    q = next;
  }
  const palette = shuffle([...Array(PALETTE_SIZE).keys()], rng).slice(0, colors);
  const raw = mask.map((m, i) => (m ? band(pattern, norm(i % w), norm((i / w) | 0), depth[i]) : -1));
  const bands = [...new Set(raw.filter((v) => v >= 0))].sort((a, b) => a - b);
  // Bant sayısı renkten azsa kenar çizgisi ayrı renk olur
  const outline = bands.length < colors;
  const cells: Cell[] = raw.map((v, i) => {
    if (v < 0) return EMPTY;
    if (outline && depth[i] === 0) return palette[colors - 1];
    return palette[bands.indexOf(v) % (outline ? colors - 1 : colors)];
  });
  return { key: '', title: '', w, h, cells };
}

/** Koleksiyon resminin çevresine iki renkli çerçeve: önce çerçeve soyulur, resim seviyesi bedava olmaz */
export function framed(pic: Picture, rng: Rng, rings: number): Picture {
  const used = new Set(pic.cells);
  const free = shuffle([...Array(PALETTE_SIZE).keys()].filter((c) => !used.has(c)), rng);
  let out = pic;
  for (let r = 0; r < rings; r++) {
    const w = out.w + 2;
    const h = out.h + 2;
    const cells: Cell[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
        const side = Math.min(x, w - 1 - x) + Math.min(y, h - 1 - y);
        cells.push(edge ? free[(r * 2 + (Math.floor(side / 3) % 2)) % free.length] : out.cells[(y - 1) * out.w + x - 1]);
      }
    out = { ...out, w, h, cells };
  }
  return out;
}

/** Resmi çözerek flox dizisini çıkarır (sıra = bir çözüm). */
export function solutionSequence(pic: Picture, rng: Rng, charges: number[]): Flox[] {
  let cells = pic.cells.slice();
  const colors = [...new Set(cells.filter((c) => c !== EMPTY))];
  const seq: Flox[] = [];
  while (cells.some((c) => c !== EMPTY)) {
    const reach = colors
      .map((color) => ({ color, n: runLoop(cells, pic.w, pic.h, { color, charge: 1e9 }).hits.length }))
      .filter((r) => r.n > 0);
    // Boş olmayan her satırın soldan görünen bir pikseli olduğundan reach asla boş kalmaz
    const { color, n } = pick(rng, reach);
    const fits = charges.filter((c) => c <= n);
    const charge = fits.length > 0 ? pick(rng, fits) : n;
    const r = runLoop(cells, pic.w, pic.h, { color, charge });
    cells = r.cells;
    seq.push({ color, charge });
  }
  return seq;
}

/**
 * Diziyi sırayı koruyarak şeritlere dağıtır; kısa şeritler biraz daha olası.
 * Kilitli şeritlere yalnızca, çözüm sırasında kilit açıldıktan sonra gelen flox'lar konur:
 * dizideki her flox şarjı kadar piksel sildiği için, ondan önceki şarjların toplamı
 * "o ana kadar silinen piksel" sayısıdır. Böylece çözülebilirlik korunur.
 */
export function dealToLanes(
  seq: Flox[],
  lanes: number,
  rng: Rng,
  lockedLanes = 0,
  needFrac = 0.3,
): { lanes: Flox[][]; locks: Lock[] } {
  const out: Flox[][] = Array.from({ length: lanes }, () => []);
  const total = seq.reduce((n, f) => n + f.charge, 0);
  const need = Math.max(1, Math.round(total * needFrac));
  const locked = new Set(
    Array.from({ length: Math.min(lockedLanes, lanes - 1) }, (_, i) => lanes - 1 - i),
  );
  let cleared = 0;
  for (const f of seq) {
    const open = cleared >= need;
    let pool = out.map((l, i) => ({ l, i })).filter((o) => open || !locked.has(o.i));
    if (open && locked.size > 0 && rng() < 0.45) pool = pool.filter((o) => locked.has(o.i));
    const min = Math.min(...pool.map((o) => o.l.length));
    const options = pool.filter((o) => o.l.length <= min + 1);
    pick(rng, options).l.push(f);
    cleared += f.charge;
  }
  const keep = out.map((l, i) => ({ l, i })).filter((o) => o.l.length > 0);
  const locks: Lock[] = [];
  keep.forEach((o, ni) => {
    if (locked.has(o.i)) locks.push({ lane: ni, need });
  });
  return { lanes: keep.map((o) => o.l), locks };
}

/** Başta görünmeyen iç piksellerin bir kısmını gizler. */
export function pickHidden(pic: Picture, frac: number, rng: Rng): number[] {
  if (frac <= 0) return [];
  const lvl = { w: pic.w, h: pic.h } as Level;
  const all = pic.cells.map((c) => c !== EMPTY);
  const stillHidden = reveal(lvl, pic.cells, all);
  return stillHidden.flatMap((h, i) => (h && rng() < frac ? [i] : []));
}

export function buildLevel(id: string, seed: number, d: Difficulty, pic?: Picture, variant = seed % 997, rings = 0): Level {
  const rng = mulberry32(seed);
  const picture = pic ? (rings ? framed(pic, rng, rings) : pic) : shapePicture(rng, d.size, d.colors, variant);
  const seq = solutionSequence(picture, rng, d.charges);
  const obstacles = !pic;
  const { lanes, locks } = dealToLanes(seq, d.lanes, rng, obstacles ? d.lockedLanes : 0);
  const hidden = obstacles ? pickHidden(picture, d.hiddenFrac, rng) : [];
  const level: Level = {
    id,
    w: picture.w,
    h: picture.h,
    cells: picture.cells.slice(),
    lanes,
    dockSize: d.dockSize,
    hard: d.hard,
    // Ekranda pictureName(title) ile çevrilir
    title: picture.key || undefined,
  };
  if (hidden.length) level.hidden = hidden;
  if (locks.length) level.locks = locks;
  return d.shuffle ? shuffleLanes(level, rng, d.target) : level;
}

/** Rastgele oynayan botun kazanma oranı (tohumlu, her cihazda aynı) */
export function botWinRate(level: Level, plays = 24): number {
  const rng = mulberry32(hashSeed(level.id));
  let wins = 0;
  for (let t = 0; t < plays; t++) {
    let st = initialState(level);
    while (st.status === 'playing') {
      const ms = legalMoves(level, st);
      st = applyMove(level, st, ms[Math.floor(rng() * ms.length)]).state;
    }
    if (st.status === 'won') wins++;
  }
  return wins / plays;
}

/**
 * Şeritleri birkaç kez karıştırır, çözücünün çözebildiği dizilimler arasından
 * bot kazanma oranı hedefe en yakın olanı seçer. Böylece zorluk seviyeden seviyeye dalgalanmaz.
 */
function shuffleLanes(level: Level, rng: Rng, target: number): Level {
  let best = level;
  let bestGap = Math.abs(botWinRate(level) - target);
  for (let attempt = 0; attempt < 14 && bestGap > 0.05; attempt++) {
    const cand: Level = { ...level, lanes: level.lanes.map((l) => shuffle(l, rng)) };
    if (!solve(cand, initialState(cand), 12000).moves) continue;
    const gap = Math.abs(botWinRate(cand) - target);
    if (gap < bestGap) {
      best = cand;
      bestGap = gap;
    }
  }
  return best;
}

/** Paketlenmiş seviye: c = hücreler ('.' boş), l = şeritler [renk, şarj, ...] */
export interface PackedLevel {
  w: number;
  h: number;
  c: string;
  l: number[][];
  d: number;
  p: number;
  x?: 1;
  t?: string;
  q?: number[];
  k?: number[][];
}

export function packLevel(v: Level): PackedLevel {
  return {
    w: v.w,
    h: v.h,
    c: v.cells.map((c) => (c === EMPTY ? '.' : String(c))).join(''),
    l: v.lanes.map((lane) => lane.flatMap((f) => [f.color, f.charge])),
    d: v.dockSize,
    p: v.par!,
    x: v.hard ? 1 : undefined,
    t: v.title,
    q: v.hidden,
    k: v.locks?.map((k) => [k.lane, k.need]),
  };
}

function unpackLevel(n: number, v: PackedLevel): Level {
  const level: Level = {
    id: `L${n}`,
    w: v.w,
    h: v.h,
    cells: Array.from(v.c, (c) => (c === '.' ? EMPTY : Number(c))),
    lanes: v.l.map((a) => Array.from({ length: a.length / 2 }, (_, i) => ({ color: a[i * 2], charge: a[i * 2 + 1] }))),
    dockSize: v.d,
    hard: !!v.x,
    title: v.t,
    par: v.p,
  };
  if (v.q) level.hidden = v.q;
  if (v.k) level.locks = v.k.map(([lane, need]) => ({ lane, need }));
  return level;
}

/**
 * n. seviye. 1-1000 hazır dosyadan anında gelir (telefonda üretmek beklemeye yol açıyordu);
 * sonrası cihazda üretilir. Üretici değişirse: `npm run levels`.
 */
export function levelFor(n: number): Level {
  const packed = (LEVEL_DATA as unknown as PackedLevel[])[n - 1];
  return packed ? unpackLevel(n, packed) : generateLevel(n);
}

/** n. seviye (1'den başlar). 5, 15, 25… elle çizilmiş resim (dinlenme seviyeleri). */
export function generateLevel(n: number): Level {
  const d = difficultyFor(n);
  const pic = n % 10 === 5 ? PICTURES[((n - 5) / 10) % PICTURES.length] : undefined;
  const charges = pic ? difficultyFor(Math.min(n, 15)).charges : d.charges;
  const target = targetWinRate(n, d.hard, !!pic);
  const dd = { ...d, charges, target };
  const seed = hashSeed(`floxi-level-${n}`);
  // Resim seviyeleri: ilk resimden sonra çerçeveli (tahta en çok 14 piksel)
  const room = pic ? Math.floor((14 - Math.max(pic.w, pic.h)) / 2) : 0;
  const rings = pic && n > 5 ? Math.max(0, Math.min(n > 40 ? 2 : 1, room)) : 0;
  // Birkaç tohum dene, hedef zorluğa en yakın olanı al (her cihazda aynı sonuç).
  // Hâlâ fazla kolaysa sırayla: başka desen, rıhtımdan bir/iki yer eksik.
  let best: Level | null = null;
  let gap = Infinity;
  let rate = 1;
  const docks = [d.dockSize];
  if (n > 5 && d.dockSize > 2) docks.push(d.dockSize - 1);
  if (n > 7 && d.dockSize > 3) docks.push(d.dockSize - 2);
  for (const dockSize of docks) {
    for (let k = 0; k < 10 && gap > 0.07 && (k < 5 || rate > target + 0.15); k++) {
      const variant = k < 3 ? n : n + k * 13;
      const cand = buildLevel(`L${n}`, seed + k * 7919, { ...dd, dockSize }, pic, variant, rings);
      const r = botWinRate(cand);
      const g = Math.abs(r - target);
      if (g < gap) {
        best = cand;
        gap = g;
        rate = r;
      }
    }
    if (rate <= target + 0.15) break;
  }
  return { ...best!, par: parFor(best!) };
}

/** Günlük Mozaik: herkese aynı, tarih (UTC, YYYY-MM-DD) tohumlu. */
export const dailyKey = (date: Date): string => date.toISOString().slice(0, 10);

export function dailyLevel(key: string): Level {
  const d: Difficulty = { ...difficultyFor(30), dockSize: 3, hard: true, shuffle: true, target: 0.38 };
  const lvl = buildLevel(`D${key}`, hashSeed(`floxi-daily-${key}`), d);
  return { ...lvl, par: parFor(lvl) };
}
