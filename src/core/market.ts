// Coin marketi: oyunda biriken coin'lerle alınan şeyler. Saf mantık (test edilir).
// Gerçek para ile satış ayrı: o "Dükkan" (services/iap + ui/ShopSheet).
//
// Kozmetiklerin nadirliği var (fiyat basamağı), bazıları harita bitince ücretsiz açılır,
// her gün 3 ürün indirimli (Günün fırsatı, tarihten türetilir), setler %25 indirimli.

import { Booster } from './monetization';
import type { Money } from './prices';
import { MAPS } from './maps';
import { hashSeed, mulberry32, shuffle } from './rng';
import { Key, t } from '../i18n';

export type CosmeticKind = 'theme' | 'flox' | 'cells' | 'trail' | 'beam' | 'pop' | 'pedestal' | 'sound';
export type ItemKind = 'booster' | CosmeticKind;
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export const RARITY_PRICE: Record<Rarity, number> = { common: 300, rare: 700, epic: 1600, legendary: 4000 };

export interface MarketItem {
  id: string; // ör. 'theme:okyanus'
  kind: ItemKind;
  name: string;
  price: number;
  rarity?: Rarity;
  /** Güçlendirici paketi: ne kadar verir */
  booster?: { kind: Booster; count: number };
  /** Başta ücretsiz gelen */
  free?: boolean;
  /** Bu harita (indeks) bitince ücretsiz açılır */
  unlockMap?: number;
  desc?: string;
  /** Özel ürün: yalnız elmas ya da kağıt parayla alınır (coin fiyatı yok, sandıktan çıkmaz) */
  cost?: Money;
  /** Yalnız coin ile alınır (elmas seçeneği yok, sandıktan çıkmaz) */
  coinOnly?: boolean;
  /** Elmas seçeneğinin fiyatı (yoksa nadirliğe göre) */
  gemPrice?: number;
}

const c = (id: string, name: string, rarity: Rarity, extra: Partial<MarketItem> = {}): MarketItem => ({
  id,
  kind: id.split(':')[0] as CosmeticKind,
  name,
  rarity,
  price: extra.unlockMap !== undefined ? 0 : RARITY_PRICE[rarity],
  ...extra,
});
const free = (id: string, name: string): MarketItem => ({
  id,
  kind: id.split(':')[0] as CosmeticKind,
  name,
  price: 0,
  free: true,
  rarity: 'common',
});

export const MARKET: MarketItem[] = [
  // Güçlendirici paketleri: tek tek almaktan ~%10-25 ucuz
  { id: 'pack:undo3', kind: 'booster', name: '3 Geri al', price: 80, booster: { kind: 'undo', count: 3 } },
  { id: 'pack:hint3', kind: 'booster', name: '3 İpucu', price: 130, booster: { kind: 'hint', count: 3 } },
  { id: 'pack:pick3', kind: 'booster', name: '3 Öne al', price: 200, booster: { kind: 'pick', count: 3 } },
  { id: 'pack:slot2', kind: 'booster', name: '2 × +1 Yer', price: 250, booster: { kind: 'extraSlot', count: 2 } },
  { id: 'pack:mix', kind: 'booster', name: 'Karışık paket', price: 450, desc: '3 Geri al, 3 İpucu, 2 Öne al, 1 Yer' },

  // Temalar (tahta, ray, arka plan)
  free('theme:gece', 'Gece'),
  c('theme:okyanus', 'Okyanus', 'rare'),
  c('theme:orman', 'Orman', 'rare'),
  c('theme:kiraz', 'Kiraz', 'rare'),
  c('theme:gunbatimi', 'Gün batımı', 'epic'),
  c('theme:neon', 'Neon', 'epic'),
  c('theme:buzul', 'Buzul', 'epic', { unlockMap: 8 }),
  c('theme:lav', 'Lav', 'legendary', { unlockMap: 9 }),
  c('theme:galaksi', 'Galaksi', 'legendary', { unlockMap: 15 }),
  // Özel temalar: yalnız elmas / kağıt para
  c('theme:altin', 'Altın Saray', 'legendary', { cost: { gems: 200 } }),
  c('theme:aurora', 'Kuzey Işıkları', 'legendary', { cost: { gems: 250 } }),
  c('theme:sekerleme', 'Şekerleme', 'epic', { cost: { cash: 6 } }),
  // Hareketli temalar: bazıları yalnız coin, yalnız elmas ya da yalnız kağıt parayla
  c('theme:bulut', 'Şeker Bulutu', 'epic', { price: 3000, coinOnly: true }),
  c('theme:mercan', 'Mercan Resif', 'legendary', { cost: { gems: 150 } }),
  c('theme:plaj', 'Gün Batımı Plajı', 'legendary', { cost: { cash: 5 } }),
  c('theme:bahar', 'Bahar Bahçesi', 'rare', { price: 1500, gemPrice: 40 }),
  c('theme:lunapark', 'Lunapark', 'legendary', { cost: { gems: 250 } }),
  c('theme:karkure', 'Kar Küresi', 'epic', { cost: { cash: 8 } }),
  c('theme:lavanta', 'Lavanta Tarlası', 'common'),
  c('theme:limon', 'Limonata', 'common'),
  c('theme:sonbahar', 'Sonbahar', 'rare'),
  c('theme:yagmur', 'Yağmurlu Gün', 'rare'),
  c('theme:cikolata', 'Çikolata', 'rare'),
  c('theme:kalp', 'Aşk Bahçesi', 'epic', { unlockMap: 5 }),
  c('theme:sakura', 'Sakura', 'epic'),
  c('theme:muzik', 'Müzik Festivali', 'epic'),
  c('theme:col', 'Çöl Güneşi', 'epic'),
  c('theme:ayisigi', 'Ay Işığı', 'legendary', { unlockMap: 20 }),
  c('theme:kristal', 'Kristal Mağara', 'legendary', { cost: { gems: 220 } }),
  c('theme:ejder', 'Ejder Vadisi', 'legendary', { cost: { cash: 9 } }),
  c('theme:uzay', 'Uzay Yolculuğu', 'legendary'),
  c('theme:krallik', 'Gökkuşağı Krallığı', 'legendary', { cost: { gems: 280 } }),

  // Flox görünümleri
  free('flox:damla', 'Damla'),
  c('flox:parlak', 'Parlak', 'common'),
  c('flox:kup', 'Küp', 'rare'),
  c('flox:halka', 'Halka', 'rare'),
  c('flox:gozlu', 'Gözlü', 'epic'),
  c('flox:elmas', 'Elmas', 'legendary'),
  c('flox:benek', 'Benekli', 'common'),
  c('flox:cizgili', 'Çizgili', 'common'),
  c('flox:yildizli', 'Yıldızlı', 'common'),
  c('flox:cicek', 'Çiçek', 'rare', { unlockMap: 4 }),
  c('flox:kedi', 'Kedi', 'rare'),
  c('flox:tavsan', 'Tavşan', 'rare'),
  c('flox:ninja', 'Ninja', 'rare'),
  c('flox:robot', 'Robot', 'epic'),
  c('flox:seytan', 'Minik Şeytan', 'epic'),
  c('flox:uzayli', 'Uzaylı', 'epic'),
  c('flox:gunes', 'Güneş', 'epic', { unlockMap: 21 }),
  c('flox:kral', 'Kral', 'legendary', { cost: { gems: 200 } }),
  c('flox:melek', 'Melek', 'legendary', { cost: { cash: 8 } }),
  c('flox:gokkusagi', 'Gökkuşağı Küre', 'legendary'),

  // Piksel stilleri
  free('cells:klasik', 'Klasik'),
  c('cells:boncuk', 'Boncuk', 'common'),
  c('cells:karo', 'Karo', 'common'),
  c('cells:seker', 'Şeker', 'rare'),
  c('cells:tugla', 'Tuğla', 'rare'),
  c('cells:kristal', 'Kristal', 'epic'),
  c('cells:nokta', 'Noktalı', 'common'),
  c('cells:cerceve', 'Çerçeve', 'common'),
  c('cells:yastik', 'Yastık', 'common'),
  c('cells:capraz', 'Çapraz Dikiş', 'common'),
  c('cells:kalp', 'Kalpli', 'rare'),
  c('cells:yildiz', 'Yıldızlı', 'rare', { unlockMap: 6 }),
  c('cells:cicek', 'Çiçekli', 'rare'),
  c('cells:mucevher', 'Mücevher', 'epic'),
  c('cells:metal', 'Metal', 'epic'),
  c('cells:jole', 'Jöle', 'epic'),
  c('cells:altin', 'Altın Kakma', 'legendary', { cost: { cash: 6 } }),
  c('cells:hologram', 'Hologram', 'legendary', { unlockMap: 24 }),

  // Flox izi (rayda arkasında kalan)
  free('trail:standart', 'Standart'),
  c('trail:kivilcim', 'Kıvılcım', 'common'),
  c('trail:kuyruk', 'Kuyruklu yıldız', 'rare'),
  c('trail:gokkusagi', 'Gökkuşağı', 'epic'),
  c('trail:baloncuk', 'Baloncuk', 'rare', { unlockMap: 2 }),
  c('trail:serit', 'Neon Şerit', 'common'),
  c('trail:kalp', 'Kalpler', 'common'),
  c('trail:kar', 'Kar Tanesi', 'rare'),
  c('trail:nota', 'Notalar', 'rare', { unlockMap: 18 }),
  c('trail:cicek', 'Çiçek Yağmuru', 'rare'),
  c('trail:alev', 'Alev', 'epic'),
  c('trail:elektrik', 'Elektrik', 'epic'),
  c('trail:yildiz', 'Yıldız Yağmuru', 'epic'),
  c('trail:ejder', 'Ejder Ateşi', 'legendary', { cost: { gems: 180 } }),
  c('trail:galaksi', 'Galaksi', 'legendary', { cost: { cash: 8 } }),
  c('trail:altin', 'Altın Toz', 'legendary'),

  // İsabet izi: flox'tan vurduğu piksele uzanan ışın
  free('beam:standart', 'Standart'),
  c('beam:lazer', 'Lazer', 'common'),
  c('beam:noktali', 'Noktalı', 'common'),
  c('beam:simsek', 'Şimşek', 'rare'),
  c('beam:yildiz', 'Yıldız tozu', 'rare'),
  c('beam:gokkusagi', 'Gökkuşağı', 'epic'),
  c('beam:altin', 'Altın ışın', 'legendary', { cost: { gems: 120 } }),
  c('beam:cift', 'Çift Işın', 'common'),
  c('beam:kalp', 'Kalp Oku', 'rare'),
  c('beam:kar', 'Buz Işını', 'rare'),
  c('beam:nota', 'Melodi', 'rare'),
  c('beam:alev', 'Alev Topu', 'epic'),
  c('beam:plazma', 'Plazma', 'epic'),
  c('beam:dalga', 'Dalga', 'epic'),
  c('beam:ejder', 'Ejder Nefesi', 'legendary', { cost: { gems: 160 } }),
  c('beam:kozmik', 'Kozmik', 'legendary', { cost: { cash: 7 } }),

  // Patlama efekti (piksel silinince)
  free('pop:standart', 'Standart'),
  c('pop:halka', 'Halka', 'common'),
  c('pop:konfeti', 'Konfeti', 'rare'),
  c('pop:yildiz', 'Yıldız', 'epic', { unlockMap: 12 }),
  c('pop:kalp', 'Kalpler', 'common'),
  c('pop:baloncuk', 'Baloncuk', 'common'),
  c('pop:kar', 'Kar', 'rare'),
  c('pop:nota', 'Nota', 'rare', { unlockMap: 11 }),
  c('pop:cicek', 'Çiçek', 'rare'),
  c('pop:havaifisek', 'Havai Fişek', 'epic'),
  c('pop:simsek', 'Şimşek', 'epic'),
  c('pop:altin', 'Altın Yağmuru', 'epic'),
  c('pop:supernova', 'Süpernova', 'legendary', { unlockMap: 27 }),
  c('pop:gokkusagi', 'Gökkuşağı Patlaması', 'legendary', { cost: { gems: 150 } }),

  // Vitrin kaidesi (ana sayfadaki vitrin)
  free('pedestal:sade', 'Sade'),
  c('pedestal:ahsap', 'Ahşap', 'common'),
  c('pedestal:kristal', 'Kristal', 'rare'),
  c('pedestal:altin', 'Altın', 'epic'),
  c('pedestal:neon', 'Neon', 'legendary'),
  c('pedestal:elmas', 'Elmas', 'legendary', { cost: { gems: 150 } }),
  c('pedestal:banknot', 'Banknot', 'epic', { cost: { cash: 4 } }),
  c('pedestal:mermer', 'Mermer', 'common'),
  c('pedestal:pamuk', 'Pamuk Şeker', 'common'),
  c('pedestal:cicek', 'Çiçek Bahçesi', 'rare'),
  c('pedestal:buz', 'Buz', 'rare'),
  c('pedestal:alev', 'Alev', 'epic'),
  c('pedestal:galaksi', 'Galaksi', 'legendary', { cost: { cash: 6 } }),
  c('pedestal:taht', 'Kraliyet Tahtı', 'legendary', { cost: { gems: 180 } }),

  // Ses paketleri: dokunma, atış, patlama, seri, kazanma sesleri (özgün sentez)
  free('sound:baloncuk', 'Baloncuk'),
  c('sound:cam', 'Cam', 'epic'),
  c('sound:ahsap', 'Ahşap', 'legendary', { cost: { gems: 60 } }),
  c('sound:su', 'Su damlası', 'epic', { cost: { cash: 3 } }),
  c('sound:kutu', 'Müzik Kutusu', 'epic'),
  c('sound:retro', 'Retro Atari', 'legendary', { cost: { gems: 80 } }),
];

export interface MarketSet {
  id: string;
  items: string[];
}

/** Setler: eksik parçalar birlikte alınırsa %25 indirim */
export const SETS: MarketSet[] = [
  { id: 'set:okyanus', items: ['theme:okyanus', 'flox:parlak', 'cells:boncuk', 'trail:kivilcim'] },
  { id: 'set:orman', items: ['theme:orman', 'flox:kup', 'cells:tugla', 'pedestal:ahsap'] },
  { id: 'set:neon', items: ['theme:neon', 'flox:gozlu', 'cells:kristal', 'trail:gokkusagi'] },
  { id: 'set:sonbahar', items: ['theme:sonbahar', 'flox:kedi', 'cells:capraz', 'trail:cicek'] },
  { id: 'set:festival', items: ['theme:muzik', 'flox:yildizli', 'beam:nota', 'pop:konfeti'] },
  { id: 'set:kis', items: ['theme:yagmur', 'trail:kar', 'beam:kar', 'pop:kar'] },
  { id: 'set:seker', items: ['theme:limon', 'flox:tavsan', 'cells:jole', 'pop:baloncuk'] },
];
export const SET_DISCOUNT = 0.25;

/** Ürünün ekranda görünen adı ve açıklaması (dile göre). `name`/`desc` alanları Türkçe yedek. */
export const itemName = (m: MarketItem): string => t(`item.${m.id}` as Key);
export const itemDesc = (m: MarketItem): string | undefined => (m.desc ? t(`item.${m.id}.desc` as Key) : undefined);
export const setName = (s: MarketSet): string => t(`item.${s.id}` as Key);

export const MIX_PACK: Record<Booster, number> = { undo: 3, hint: 3, pick: 2, extraSlot: 1 };

/** Yalnız tek bir parayla alınan ürün mü (Market filtresi ve rozeti) */
export function onlyCurrency(m: MarketItem): 'coins' | 'gems' | 'cash' | null {
  if (m.coinOnly) return 'coins';
  if (m.cost?.gems) return 'gems';
  if (m.cost?.cash) return 'cash';
  return null;
}

export const itemById = (id: string): MarketItem | undefined => MARKET.find((m) => m.id === id);

export type Cosmetics = Record<CosmeticKind, string>;

export const DEFAULT_COSMETICS: Cosmetics = {
  theme: 'theme:gece',
  flox: 'flox:damla',
  cells: 'cells:klasik',
  trail: 'trail:standart',
  beam: 'beam:standart',
  pop: 'pop:standart',
  pedestal: 'pedestal:sade',
  sound: 'sound:baloncuk',
};

/** Marketin dokunduğu ilerleme alanları */
export interface Wallet {
  coins: number;
  boosters: Record<Booster, number>;
  owned: string[];
  cosmetics: Cosmetics;
  /** Oynanacak seviye: harita kilitleri için */
  level: number;
}

export const mapUnlocked = (w: Wallet, item: MarketItem): boolean =>
  item.unlockMap !== undefined && w.level > (MAPS[item.unlockMap]?.end ?? Infinity);

export const ownsItem = (w: Wallet, item: MarketItem): boolean =>
  !!item.free || w.owned.includes(item.id) || mapUnlocked(w, item);

export const isEquipped = (w: Wallet, item: MarketItem): boolean =>
  item.kind !== 'booster' && w.cosmetics[item.kind] === item.id;

/** Satılan (coin ile alınabilen) kozmetikler */
const forSale = (m: MarketItem) => m.kind !== 'booster' && !m.free && m.unlockMap === undefined && !m.cost && !m.coinOnly;

export interface Deal {
  id: string;
  /** İndirim yüzdesi */
  off: number;
}

/** Günün fırsatı: tarih anahtarından (YYYY-MM-DD) türetilir; herkese aynı, gün boyu sabit. */
export function dailyDeals(dateKey: string): Deal[] {
  const rng = mulberry32(hashSeed(`floxi-deal-${dateKey}`));
  const offs = shuffle([30, 40, 50], rng);
  return shuffle(MARKET.filter(forSale), rng)
    .slice(0, 3)
    .map((m, i) => ({ id: m.id, off: offs[i] }));
}

/** Bugünkü fiyat (fırsattaysa indirimli) */
export function priceFor(item: MarketItem, dateKey?: string): number {
  if (!dateKey || !forSale(item)) return item.price;
  const deal = dailyDeals(dateKey).find((d) => d.id === item.id);
  return deal ? Math.round((item.price * (100 - deal.off)) / 100 / 10) * 10 : item.price;
}

/** Kozmetik koleksiyonu: sahip olunan / toplam (ücretsizler hariç) */
export function collection(w: Wallet): { owned: number; total: number } {
  const all = MARKET.filter((m) => m.kind !== 'booster' && !m.free);
  return { owned: all.filter((m) => ownsItem(w, m)).length, total: all.length };
}

export type BuyResult =
  | { ok: true; wallet: Wallet }
  | { ok: false; reason: 'coins' | 'owned' | 'unknown' | 'locked' };

/** Satın al. Kozmetik alınınca hemen kullanılır. dateKey verilirse Günün fırsatı fiyatı geçerli. */
export function buyItem(w: Wallet, id: string, dateKey?: string): BuyResult {
  const item = itemById(id);
  if (!item) return { ok: false, reason: 'unknown' };
  if (item.kind !== 'booster' && ownsItem(w, item)) return { ok: false, reason: 'owned' };
  if (item.unlockMap !== undefined || item.cost) return { ok: false, reason: 'locked' };
  const price = priceFor(item, dateKey);
  if (w.coins < price) return { ok: false, reason: 'coins' };
  const next: Wallet = { ...w, coins: w.coins - price, boosters: { ...w.boosters }, cosmetics: { ...w.cosmetics } };
  if (item.kind === 'booster') {
    if (item.booster) next.boosters[item.booster.kind] += item.booster.count;
    else (Object.keys(MIX_PACK) as Booster[]).forEach((k) => (next.boosters[k] += MIX_PACK[k]));
  } else {
    next.owned = [...w.owned, item.id];
    next.cosmetics[item.kind] = item.id;
  }
  return { ok: true, wallet: next };
}

/** Setin eksik parçalarının fiyatı (%25 indirimli), hepsi varsa 0 */
export function setPrice(w: Wallet, set: MarketSet): number {
  const missing = set.items.map(itemById).filter((m): m is MarketItem => !!m && !ownsItem(w, m));
  const sum = missing.reduce((n, m) => n + m.price, 0);
  return Math.round((sum * (1 - SET_DISCOUNT)) / 10) * 10;
}

/** Setin eksik parçalarını birlikte al ve hepsini kullan. */
export function buySet(w: Wallet, id: string): BuyResult {
  const set = SETS.find((s) => s.id === id);
  if (!set) return { ok: false, reason: 'unknown' };
  const price = setPrice(w, set);
  if (price === 0) return { ok: false, reason: 'owned' };
  if (w.coins < price) return { ok: false, reason: 'coins' };
  const items = set.items.map(itemById).filter((m): m is MarketItem => !!m && m.kind !== 'booster');
  const owned = [...w.owned, ...items.filter((m) => !ownsItem(w, m)).map((m) => m.id)];
  const cosmetics = { ...w.cosmetics };
  for (const m of items) cosmetics[m.kind as CosmeticKind] = m.id;
  return { ok: true, wallet: { ...w, coins: w.coins - price, owned, cosmetics } };
}

/** Sahip olunan kozmetiği kullan. */
export function equipItem(w: Wallet, id: string): Wallet {
  const item = itemById(id);
  if (!item || item.kind === 'booster' || !ownsItem(w, item)) return w;
  return { ...w, cosmetics: { ...w.cosmetics, [item.kind]: item.id } };
}
