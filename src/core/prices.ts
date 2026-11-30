// Ekonominin bütün fiyat ve ödülleri tek yerde (docs/PLAN.md Faz 4.6).
// Üç para: coin (bol, günlük), elmas (değerli, az), kağıt para (sandık, çark ve özel ürünler).
// Temel kural: para seviyeyi satın almaz; seviyeler yalnız oynanarak açılır.

import type { Rarity } from './market';

export type Currency = 'coins' | 'gems' | 'cash';
export type Money = Partial<Record<Currency, number>>;

/** Elmas kazanılan yerler */
export const GEM_REWARD = {
  /** Harita bitirme: 10 + 2 × harita sırası */
  mapBase: 10,
  mapPer: 2,
  /** Koleksiyona yeni resim girince */
  newPicture: 3,
  /** Günlük Mozaik serisinin her 7. ve 30. günü */
  streak7: 5,
  streak30: 30,
  /** Günlük görev sandığı */
  missionChest: 2,
  /** Günün büyük görevi */
  bigMission: 2,
} as const;

export const mapGems = (index: number): number => GEM_REWARD.mapBase + GEM_REWARD.mapPer * index;

/** Kağıt para kazanılan yerler */
export const CASH_REWARD = {
  /** Her harita bitince */
  map: 1,
  /** Günlük görev sandığında kağıt para çıkma olasılığı (%) */
  missionChestPct: 50,
  /** Haftalık görevlerin her biri */
  weekly: 1,
} as const;

/** Elmasla alınanlar */
export const GEM_COST = {
  /** Tıkanınca +1 rıhtım yeri (seviye başına 1 kez) */
  continue: 15,
  /** 30 dakika sınırsız can */
  infiniteLives: 20,
  /** 15 dakika seviye coinleri x2 */
  coinX2: 25,
  /** Günlük Mozaik seri koruyucu */
  shield: 40,
  /** Bütün canları doldur */
  refillLives: 10,
} as const;

export const BOOST_MS = { infiniteLives: 30 * 60_000, coinX2: 15 * 60_000 } as const;
/** Seri koruyucu en çok kaç tane birikir */
export const SHIELD_MAX = 3;
/** Takas: tek yönlü, elmas → coin */
export const TRADE = { gems: 10, coins: 500 } as const;

/** Ödüllü reklamla para: günde en çok 5 kez, 25 coin ya da 1 kağıt para */
export const AD_MONEY = { perDay: 5, coins: 25, cash: 1 } as const;

export type ChestKind = 'bronze' | 'silver' | 'gold';
export const CHEST_KINDS: ChestKind[] = ['bronze', 'silver', 'gold'];
export const CHEST_COST: Record<ChestKind, Money> = {
  bronze: { coins: 400 },
  silver: { cash: 2 },
  gold: { cash: 5 },
};

/** Şans çarkı: günde 1 bedava, sonra 1 kağıt para */
export const WHEEL_COST: Money = { cash: 1 };

/** Kağıt parayla güçlendirici paketi */
export const CASH_PACK = { cash: 3, boosters: { undo: 4, hint: 4, pick: 3, extraSlot: 2 } } as const;

/** Destansı / efsane kozmetik için elmas fiyatı (coin fiyatına ek seçenek) */
export function gemPriceFor(item: { kind: string; rarity?: Rarity; cost?: Money; coinOnly?: boolean; gemPrice?: number }): number | null {
  if (item.kind === 'booster' || item.cost || item.coinOnly) return null;
  if (item.gemPrice) return item.gemPrice;
  if (item.rarity === 'epic') return 60;
  if (item.rarity === 'legendary') return 150;
  return null;
}
