// Oyuncu kaydı (Progress) üzerinde ekonomi işlemleri: elmas harcamaları, sandık, çark, takas,
// can, özel ürünler. Saf fonksiyonlar; yetmeyen bakiyede null döner (ekran ilgili sayfaya yönlendirir).

import { freeSpinReady, rollChest, Reward, spinWheel, WHEEL } from '../core/chests';
import { addLives, fillLives, MAX_LIVES, REFILL_COINS, settleLives, spendLife } from '../core/lives';
import { itemById } from '../core/market';
import type { Booster } from '../core/monetization';
import {
  AD_MONEY,
  BOOST_MS,
  CASH_PACK,
  CHEST_COST,
  ChestKind,
  GEM_COST,
  GEM_REWARD,
  gemPriceFor,
  SHIELD_MAX,
  TRADE,
  WHEEL_COST,
} from '../core/prices';
import { earn, spend } from '../core/wallet';
import type { Progress } from './storage';

export const coinX2Active = (p: Progress, now: number) => p.boosts.coinX2Until > now;
export const infiniteLivesActive = (p: Progress, now: number) => p.boosts.infiniteLivesUntil > now;

/** Ödülü kayda işle: paralar, güçlendiriciler, kozmetik (dolaba girer, takılmaz) */
export function applyReward(p: Progress, r: Reward, why: string, now = Date.now()): Progress {
  let next = earn(p, { coins: r.coins, gems: r.gems, cash: r.cash }, why, now);
  if (r.boosters) {
    const b = { ...next.boosters };
    (Object.keys(r.boosters) as Booster[]).forEach((k) => (b[k] += r.boosters![k] ?? 0));
    next = { ...next, boosters: b };
  }
  if (r.item && itemById(r.item) && !next.owned.includes(r.item)) next = { ...next, owned: [...next.owned, r.item] };
  return next;
}

// ---------- Canlar ----------

/** Seviyeye girilebilir mi (can ya da sınırsız can) */
export const canStartLevel = (p: Progress, now: number): boolean =>
  infiniteLivesActive(p, now) || settleLives(p.lives, now).count > 0;

export const livesNow = (p: Progress, now: number): number =>
  infiniteLivesActive(p, now) ? MAX_LIVES : settleLives(p.lives, now).count;

/** "Baştan başla": 1 can gider (sınırsız can açıkken gitmez). Can yoksa null. */
export function payRestart(p: Progress, now: number): Progress | null {
  if (infiniteLivesActive(p, now)) return p;
  const l = spendLife(p.lives, now);
  return l && { ...p, lives: l };
}

export const addLife = (p: Progress, n: number, now: number): Progress => ({ ...p, lives: addLives(p.lives, n, now) });

/** Bütün canları doldur: coin ya da elmasla */
export function refillLives(p: Progress, by: 'coins' | 'gems', now: number): Progress | null {
  const paid = spend(p, by === 'coins' ? { coins: REFILL_COINS } : { gems: GEM_COST.refillLives }, `lives:refill:${by}`, now);
  return paid && { ...paid, lives: fillLives(now) };
}

// ---------- Elmas harcamaları ----------

/** Süreli güç: sınırsız can 30 dk / coin x2 15 dk (süre bitmeden alınırsa uzar; x2 üst üste binmez) */
export function buyBoost(p: Progress, kind: 'infiniteLives' | 'coinX2', now: number): Progress | null {
  const paid = spend(p, { gems: GEM_COST[kind] }, `boost:${kind}`, now);
  if (!paid) return null;
  const key = kind === 'infiniteLives' ? 'infiniteLivesUntil' : 'coinX2Until';
  const from = Math.max(now, p.boosts[key]);
  return { ...paid, boosts: { ...paid.boosts, [key]: from + BOOST_MS[kind] } };
}

export function buyShield(p: Progress): Progress | null {
  if (p.streakShield >= SHIELD_MAX) return null;
  const paid = spend(p, { gems: GEM_COST.shield }, 'shield');
  return paid && { ...paid, streakShield: paid.streakShield + 1 };
}

/** Tek yönlü takas: 10 elmas → 500 coin */
export function tradeGems(p: Progress): Progress | null {
  const paid = spend(p, { gems: TRADE.gems }, 'trade');
  return paid && earn(paid, { coins: TRADE.coins }, 'trade');
}

/** Tıkanınca elmasla devam (+1 rıhtım): 15 elmas */
export const payContinue = (p: Progress): Progress | null => spend(p, { gems: GEM_COST.continue }, 'continue');

/** Seviye coin ödülü (coin x2 açıksa iki katı) */
export const levelCoins = (p: Progress, base: number, now: number): number => (coinX2Active(p, now) ? base * 2 : base);

// ---------- Günlük Mozaik serisi ----------

const dayGap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/**
 * Günlük Mozaik bitince yeni seri: kaçırılan günler koruyucuyla kapatılabilir.
 * Döner: yeni seri, harcanan koruyucu, seri elması (7. ve 30. gün).
 */
export function streakAfterDaily(p: Progress, today: string): { streak: number; shields: number; gems: number } {
  const last = p.daily.lastDoneKey;
  if (last === today) return { streak: p.daily.streak, shields: 0, gems: 0 };
  let streak = 1;
  let shields = 0;
  if (last) {
    const missed = dayGap(last, today) - 1;
    if (missed <= 0) streak = p.daily.streak + 1;
    else if (missed <= p.streakShield) {
      streak = p.daily.streak + 1;
      shields = missed;
    }
  }
  const gems = (streak % 7 === 0 ? GEM_REWARD.streak7 : 0) + (streak % 30 === 0 ? GEM_REWARD.streak30 : 0);
  return { streak, shields, gems };
}

// ---------- Sandık, çark, reklam parası ----------

/** Sandık aç (ücretli ya da ödül olarak bedava) */
export function openChest(p: Progress, kind: ChestKind, free = false, r: () => number = Math.random): { p: Progress; reward: Reward } | null {
  const paid = free ? p : spend(p, CHEST_COST[kind], `chest:${kind}`);
  if (!paid) return null;
  const reward = rollChest(kind, paid.owned, r);
  return { p: applyReward(paid, reward, `chest:${kind}`), reward };
}

/** Şans çarkı: bugün ilk çevirme bedava, sonra 1 kağıt para */
export function spin(p: Progress, today: string, r: () => number = Math.random): { p: Progress; index: number } | null {
  const free = freeSpinReady(p.wheelDay, today);
  const paid = free ? { ...p, wheelDay: today } : spend(p, WHEEL_COST, 'wheel');
  if (!paid) return null;
  const index = spinWheel(r);
  return { p: applyReward(paid, WHEEL[index].reward, `wheel:${WHEEL[index].id}`), index };
}

/** Reklamla para (günde 5): 25 coin ya da 1 kağıt para */
export function adMoneyLeft(p: Progress, today: string): number {
  const used = p.adMoney.day === today ? p.adMoney.count : 0;
  return Math.max(0, AD_MONEY.perDay - used);
}

export function grantAdMoney(p: Progress, kind: 'coins' | 'cash', today: string): Progress | null {
  const left = adMoneyLeft(p, today);
  if (!left) return null;
  const next = earn(p, kind === 'coins' ? { coins: AD_MONEY.coins } : { cash: AD_MONEY.cash }, `ad:${kind}`);
  return { ...next, adMoney: { day: today, count: AD_MONEY.perDay - left + 1 } };
}

/** Kağıt parayla güçlendirici paketi */
export function buyCashPack(p: Progress): Progress | null {
  const paid = spend(p, { cash: CASH_PACK.cash }, 'cashpack');
  if (!paid) return null;
  const b = { ...paid.boosters };
  (Object.keys(CASH_PACK.boosters) as Booster[]).forEach((k) => (b[k] += CASH_PACK.boosters[k]));
  return { ...paid, boosters: b };
}

// ---------- Kozmetik: elmas fiyatı ve özel ürünler ----------

/** Kozmetiği elmas ya da kağıt parayla al ve kullan: destansı/efsane için elmas seçeneği, özel ürünler için kendi fiyatı */
export function buyItemWithMoney(p: Progress, id: string): Progress | null {
  const item = itemById(id);
  if (!item || item.kind === 'booster' || item.unlockMap !== undefined || p.owned.includes(id) || item.free) return null;
  const cost = item.cost ?? (gemPriceFor(item) ? { gems: gemPriceFor(item)! } : null);
  if (!cost) return null;
  const paid = spend(p, cost, `item:${id}`);
  return paid && { ...paid, owned: [...paid.owned, id], cosmetics: { ...paid.cosmetics, [item.kind]: id } };
}

/** Aynı rastgele sonucu iki kez üretmek için (önce ekrana, sonra kayda): tohumlu sayı üreteci */
export function seeded(seed: number): () => number {
  let a = Math.floor(seed * 4294967296) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
