import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canAfford, earn, logTotals, spend, Purse3 } from './wallet';
import { CHESTS, chestOdds, freeSpinReady, RARITIES, rollChest, spinWheel, WHEEL } from './chests';
import { buyItem, MARKET } from './market';
import { initialLives, MAX_LIVES } from './lives';
import { mulberry32 } from './rng';
import { CASH_PACK, GEM_COST, gemPriceFor, mapGems, TRADE } from './prices';
import { localDay } from './time';
import {
  buyBoost,
  buyCashPack,
  buyItemWithMoney,
  buyShield,
  canStartLevel,
  grantAdMoney,
  levelCoins,
  livesNow,
  openChest,
  payRestart,
  refillLives,
  seeded,
  spin,
  streakAfterDaily,
  tradeGems,
} from '../game/economy';
import { applyPurchase } from '../game/purchases';
import type { Progress } from '../game/storage';

const purse = (c = 0, g = 0, k = 0): Purse3 => ({ coins: c, gems: g, cash: k, walletLog: [] });
const NOW = Date.UTC(2026, 10, 28, 12);

function base(extra: Partial<Progress>): Progress {
  return {
    level: 1,
    coins: 100,
    gems: 0,
    cash: 0,
    walletLog: [],
    boosters: { undo: 0, hint: 0, pick: 0, extraSlot: 0 },
    owned: [],
    cosmetics: { theme: 'theme:gece', flox: 'flox:damla', cells: 'cells:klasik', trail: 'trail:standart', pop: 'pop:standart', pedestal: 'pedestal:sade' },
    lives: initialLives(NOW),
    boosts: { infiniteLivesUntil: 0, coinX2Until: 0 },
    wheelDay: null,
    streakShield: 0,
    adMoney: { day: '', count: 0 },
    daily: { lastDoneKey: null, streak: 0, stars: {} },
    processedPurchases: [],
    ads: { removeAds: false },
    ...extra,
  } as unknown as Progress;
}

test('cüzdan: kazan/harca, bakiye = kayıtların toplamı', () => {
  let p = purse();
  p = earn(p, { coins: 100, gems: 20, cash: 3 }, 'a');
  p = spend(p, { gems: 15 }, 'b')!;
  p = earn(p, { coins: -50 }, 'negatif yok sayılır');
  assert.deepEqual(logTotals(p.walletLog), { coins: p.coins, gems: p.gems, cash: p.cash });
  assert.equal(spend(p, { gems: 6 }, 'c'), null);
  assert.equal(canAfford(p, { coins: 100, gems: 5 }), true);
  for (let i = 0; i < 260; i++) p = earn(p, { coins: 1 }, 'x');
  assert.equal(p.walletLog.length, 200);
});

test('sandık ve çark olasılıkları toplamı 100; altın sandık hep kozmetik verir', () => {
  for (const k of ['bronze', 'silver', 'gold'] as const) {
    assert.equal(RARITIES.reduce((s, r) => s + CHESTS[k].itemRarity[r], 0), 100);
    const o = chestOdds(k);
    assert.ok(o.gems >= 0 && o.gems <= 100 && o.item >= 0 && o.item <= 100);
    const r = mulberry32(7);
    for (let i = 0; i < 200; i++) {
      const x = rollChest(k, [], r);
      assert.ok(x.coins! >= CHESTS[k].coins[0] && x.coins! <= CHESTS[k].coins[1]);
      // Özel ürünler ve harita ödülleri sandıktan çıkmaz
      if (x.item) {
        const it = MARKET.find((m) => m.id === x.item)!;
        assert.ok(!it.cost && it.unlockMap === undefined && !it.free);
      }
    }
  }
  const r = mulberry32(3);
  for (let i = 0; i < 50; i++) assert.ok(rollChest('gold', [], r).item);
  assert.equal(WHEEL.reduce((s, w) => s + w.weight, 0), 100);
  const counts = WHEEL.map(() => 0);
  const rr = mulberry32(11);
  for (let i = 0; i < 20000; i++) counts[spinWheel(rr)]++;
  assert.ok(Math.abs(counts[0] / 20000 - 0.28) < 0.02);
});

test('çark: günde 1 bedava, sonra 1 kağıt para', () => {
  assert.equal(freeSpinReady(null, '2026-11-28'), true);
  assert.equal(freeSpinReady('2026-11-28', '2026-11-28'), false);
  const a = spin(base({ cash: 1 }), '2026-11-28', seeded(0.4))!;
  assert.equal(a.p.wheelDay, '2026-11-28');
  const before = a.p.cash;
  const b = spin(a.p, '2026-11-28', seeded(0.1))!;
  assert.equal(b.p.cash, before - 1 + (WHEEL[b.index].reward.cash ?? 0));
  assert.equal(spin({ ...b.p, cash: 0 }, '2026-11-28'), null);
  assert.ok(spin({ ...b.p, cash: 0 }, '2026-11-29'));
  assert.match(localDay(NOW), /^\d{4}-\d\d-\d\d$/);
});

test('canlar: baştan başla 1 can, can yoksa seviyeye girilmez, sınırsız can', () => {
  let p = base({});
  assert.equal(livesNow(p, NOW), MAX_LIVES);
  for (let i = 0; i < MAX_LIVES; i++) p = payRestart(p, NOW)!;
  assert.equal(livesNow(p, NOW), 0);
  assert.equal(canStartLevel(p, NOW), false);
  assert.equal(payRestart(p, NOW), null);
  assert.equal(canStartLevel(p, NOW + 10 * 60_000), true); // 10 dakikada 1 can
  assert.equal(refillLives({ ...p, coins: 10 }, 'coins', NOW), null);
  assert.equal(livesNow(refillLives({ ...p, coins: 300 }, 'coins', NOW)!, NOW), MAX_LIVES);
  assert.equal(livesNow(refillLives({ ...p, gems: GEM_COST.refillLives }, 'gems', NOW)!, NOW), MAX_LIVES);
  const inf = buyBoost({ ...p, gems: 100 }, 'infiniteLives', NOW)!;
  assert.equal(canStartLevel(inf, NOW), true);
  assert.equal(payRestart(inf, NOW)!.lives.count, inf.lives.count); // sınırsız canda can gitmez
});

test('elmas harcamaları ve sınırlar', () => {
  let p = base({ gems: 200 });
  p = buyBoost(p, 'coinX2', NOW)!;
  assert.equal(p.gems, 200 - GEM_COST.coinX2);
  assert.equal(levelCoins(p, 25, NOW), 50);
  assert.equal(levelCoins(p, 25, NOW + 16 * 60_000), 25);
  p = buyBoost(p, 'coinX2', NOW + 60_000)!; // süre uzar, üst üste binmez
  assert.equal(p.boosts.coinX2Until, NOW + 30 * 60_000);
  p = { ...p, gems: 500 };
  p = buyShield(buyShield(buyShield(p)!)!)!;
  assert.equal(p.streakShield, 3);
  assert.equal(buyShield(p), null);
  const t = tradeGems({ ...p, gems: 10 })!;
  assert.equal(t.gems, 0);
  assert.equal(t.coins, p.coins + TRADE.coins);
  assert.equal(tradeGems(t), null);
  assert.equal(mapGems(0), 10);
});

test('kozmetik: destansı/efsane elmasla da alınır; özel ürün yalnız kendi parasıyla', () => {
  const epic = MARKET.find((m) => m.rarity === 'epic' && !m.cost && m.unlockMap === undefined)!;
  assert.equal(gemPriceFor(epic), 60);
  const a = buyItemWithMoney(base({ gems: 60 }), epic.id)!;
  assert.equal(a.gems, 0);
  assert.ok(a.owned.includes(epic.id));
  assert.equal(buyItemWithMoney(a, epic.id), null); // zaten var
  const common = MARKET.find((m) => m.rarity === 'common' && !m.free && m.kind !== 'booster')!;
  assert.equal(buyItemWithMoney(base({ gems: 999 }), common.id), null);
  const cashItem = MARKET.find((m) => m.cost?.cash)!;
  assert.equal(buyItemWithMoney(base({ cash: 0, gems: 999 }), cashItem.id), null);
  assert.ok(buyItemWithMoney(base({ cash: cashItem.cost!.cash! }), cashItem.id));
  // Özel ürün coinle alınamaz
  const w = { coins: 1e6, boosters: { undo: 0, hint: 0, pick: 0, extraSlot: 0 }, owned: [], cosmetics: base({}).cosmetics, level: 1 };
  assert.equal(buyItem(w, cashItem.id).ok, false);
});

test('seri koruyucu kaçırılan günü kapatır, 7. gün elmas', () => {
  const p = base({ daily: { lastDoneKey: '2026-11-25', streak: 6, stars: {} }, streakShield: 1 });
  assert.deepEqual(streakAfterDaily(p, '2026-11-27'), { streak: 7, shields: 1, gems: 5 });
  assert.equal(streakAfterDaily({ ...p, streakShield: 0 }, '2026-11-27').streak, 1);
});

test('reklamla para günde 5; sandık ve paket bedeli düşülür', () => {
  let p = base({});
  for (let i = 0; i < 5; i++) p = grantAdMoney(p, 'cash', 'd')!;
  assert.equal(p.cash, 5);
  assert.equal(grantAdMoney(p, 'coins', 'd'), null);
  assert.ok(grantAdMoney(p, 'coins', 'e'));
  const c = openChest(p, 'gold', false, seeded(0.5))!;
  assert.equal(c.p.cash, 0 + (c.reward.cash ?? 0));
  assert.equal(openChest({ ...p, coins: 10 }, 'bronze'), null);
  const pack = buyCashPack(base({ cash: CASH_PACK.cash }))!;
  assert.equal(pack.cash, 0);
  assert.equal(pack.boosters.hint, CASH_PACK.boosters.hint);
});

test('satın almalar: elmas paketleri ve başlangıç paketi', () => {
  const a = applyPurchase(base({}), 'floxi.gems_500', 't1', NOW);
  assert.equal(a.gems, 500);
  assert.equal(applyPurchase(a, 'floxi.gems_500', 't1', NOW).gems, 500); // aynı satın alma iki kez sayılmaz
  const s = applyPurchase(base({}), 'floxi.starter_pack', 't2', NOW);
  assert.ok(s.gems > 0 && s.cash > 0 && s.starterBought);
});

test('elmas kumbarası: kırınca içindeki elmaslar gelir, kumbara sıfırlanır', () => {
  const k = applyPurchase(base({ piggy: 180 }), 'floxi.piggy_bank', 't3', NOW);
  assert.equal(k.gems, 180);
  assert.equal(k.piggy, 0);
  assert.equal(k.coins, 100);
});
