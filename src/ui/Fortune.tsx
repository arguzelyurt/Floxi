// Marketin para sayfaları: Sandıklar + Şans Çarkı + kağıt para ürünleri, Elmas (paketler, elmasla alınanlar, takas).
import React, { useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { chestOdds, RARITIES, Reward, WHEEL } from '../core/chests';
import { GEM_PACKS, PRODUCTS, STARTER_PACK } from '../core/monetization';
import { AD_MONEY, BOOST_MS, CASH_PACK, CHEST_COST, CHEST_KINDS, ChestKind, Currency, GEM_COST, SHIELD_MAX, TRADE } from '../core/prices';
import { UI } from '../game/palette';
import { Key, num, pct, t } from '../i18n';
import { canSell, priceFor } from '../services/iap';
import { PiggyCard, PIGGY_TEASER_LEVEL } from './PiggyBank';
import ChestOpen, { ChestLook } from './ChestOpen';
import { ICONS } from './icons';
import { Move } from './map/motion';
import { RARITY_COLOR } from './MarketScreen';
import { enough, fmtMs, Money3, PriceTag } from './money';
import Sheet from './Sheet';
import { buzz, play } from '../services/sound';

const CHEST_IMG: Record<ChestKind, keyof typeof ICONS> = { bronze: 'chest-bronze', silver: 'chest-silver', gold: 'chest-gold' };
const CHEST_EDGE: Record<ChestKind, string> = { bronze: '#C27A3A', silver: '#B8C6D6', gold: '#FFC400' };

/** Çark: dilim i'nin ortası (saat 3'ten saat yönünde i*45+22.5) okun altına (270°) gelir */
export function Wheel(p: { free: boolean; cash: number; size?: number; onSpin(): number | null; onNeed(): void; onReward(r: Reward): void; compact?: boolean }) {
  const rot = useRef(new Animated.Value(0)).current;
  const [spinning, setSpinning] = useState(false);
  const turns = useRef(0);
  const size = p.size ?? 130;
  const go = () => {
    if (spinning) return;
    if (!p.free && p.cash < 1) return p.onNeed();
    const i = p.onSpin();
    if (i === null) return;
    setSpinning(true);
    buzz('tap');
    play('launch', 0.6);
    const land = (270 - (i * 45 + 22.5) + 360) % 360;
    turns.current += 5;
    Animated.timing(rot, { toValue: turns.current * 360 + land, duration: 3200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      setSpinning(false);
      buzz('win');
      play('win', 0.8);
      p.onReward(WHEEL[i].reward);
    });
  };
  const rotate = rot.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });
  const btn = (
    <Pressable onPress={go} disabled={spinning} accessibilityRole="button" style={({ pressed }) => [styles.spinBtn, !p.free && { backgroundColor: UI.panelHi }, (pressed || spinning) && { opacity: 0.8 }]}>
      <Text style={[styles.spinText, !p.free && { color: UI.text }]}>{p.free ? t('wheel.free') : t('wheel.spin')}</Text>
      {!p.free && <Image source={ICONS.cash} style={{ width: 20, height: 20 }} />}
      {!p.free && <Text style={styles.spinText2}>1</Text>}
    </Pressable>
  );
  return (
    <View style={[styles.wheelCard, p.compact && { flexDirection: 'column', backgroundColor: 'transparent' }]}>
      <View style={{ width: size, height: size + 14, alignItems: 'center', justifyContent: 'center' }}>
        {/* Sabit alt gölge - çark dönerken zemin gölgesi sabit kalır */}
        <View
          style={{
            position: 'absolute',
            bottom: 2,
            width: size * 0.76,
            height: 12,
            borderRadius: 6,
            backgroundColor: '#000000',
            opacity: 0.12,
          }}
        />
        {/* Yalnızca çark diski döner */}
        <Animated.Image source={ICONS.wheel} style={{ width: size, height: size, transform: [{ rotate }] }} />
        {/* Sabit üst ibre (üçgen işaretçi ve pimi) - çarkla birlikte dönmez */}
        <View style={styles.pointerWrap} pointerEvents="none">
          <View style={styles.pointerTriangle} />
          <View style={styles.pointerPin} />
        </View>
      </View>
      <View style={{ flex: p.compact ? 0 : 1, gap: 6, alignSelf: 'stretch' }}>
        {!p.compact && <Text style={styles.rowTitle}>{t('wheel.title')}</Text>}
        <View style={styles.legend}>
          {WHEEL.map((w) => (
            <View key={w.id} style={styles.legendItem}>
              <View style={[styles.dotC, { backgroundColor: w.color }]} />
              <Text style={styles.legendText} numberOfLines={1}>
                {t(`wheel.${w.id}` as Key)} · {pct(w.weight)}
              </Text>
            </View>
          ))}
        </View>
        {p.free ? <Move kind="pulse" ms={700}>{btn}</Move> : btn}
        <Text style={styles.rowSub}>{p.free ? t('wheel.freeToday') : t('wheel.paid')}</Text>
      </View>
    </View>
  );
}

export function ChestsPage(p: {
  money: Money3;
  onChest(kind: ChestKind): Reward | null;
  wheelFree: boolean;
  onSpin(): number | null;
  onCashPack(): boolean;
  adLeft: number;
  adAvailable: boolean;
  onAdMoney(kind: 'coins' | 'cash'): Promise<boolean>;
  onNeed(kind: Currency): void;
}) {
  const [open, setOpen] = useState<{ look: ChestLook; title: string; reward: Reward } | null>(null);
  const [odds, setOdds] = useState<ChestKind | null>(null);
  const [adBusy, setAdBusy] = useState(false);

  const buy = (kind: ChestKind) => {
    const cost = CHEST_COST[kind];
    if (!enough(p.money, cost)) return p.onNeed(cost.cash ? 'cash' : 'coins');
    const r = p.onChest(kind);
    if (r) setOpen({ look: kind, title: t(`chest.${kind}` as Key).toLocaleUpperCase(), reward: r });
  };

  return (
    <View>
      <View style={styles.chests}>
        {CHEST_KINDS.map((k) => {
          const cost = CHEST_COST[k];
          return (
            <View key={k} style={[styles.chest, { borderColor: CHEST_EDGE[k] }]}>
              {k === 'gold' && <Text style={styles.best}>{t('chest.best')}</Text>}
              <Move kind="wiggle" ms={k === 'gold' ? 2200 : 3200} phase={k === 'silver' ? 0.4 : 0}>
                <Image source={ICONS[CHEST_IMG[k]]} style={styles.chestImg} />
              </Move>
              <Text style={[styles.chestName, { color: CHEST_EDGE[k] }]}>{t(`chest.${k}` as Key)}</Text>
              <Text style={styles.chestSub} numberOfLines={2}>
                {t(`chest.${k}.sub` as Key)}
              </Text>
              <Pressable onPress={() => buy(k)} style={({ pressed }) => [{ alignSelf: 'stretch' }, pressed && { opacity: 0.8 }]} accessibilityRole="button">
                <PriceTag cost={cost} dim={!enough(p.money, cost)} />
              </Pressable>
              <Pressable onPress={() => setOdds(k)} hitSlop={6}>
                <Text style={styles.oddsLink}>{t('chest.odds')}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={{ height: 12 }} />
      <Wheel
        free={p.wheelFree}
        cash={p.money.cash}
        onSpin={p.onSpin}
        onNeed={() => p.onNeed('cash')}
        onReward={(r) => setOpen({ look: 'wheel', title: t('wheel.title').toLocaleUpperCase(), reward: r })}
      />

      <View style={{ height: 12 }} />
      <Pressable
        onPress={() => {
          if (p.money.cash < CASH_PACK.cash) return p.onNeed('cash');
          if (p.onCashPack()) setOpen({ look: 'silver', title: t('cashPack.title').toLocaleUpperCase(), reward: { boosters: { ...CASH_PACK.boosters } } });
        }}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
      >
        <Image source={ICONS.cash} style={{ width: 44, height: 44 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>{t('cashPack.title')}</Text>
          <Text style={styles.rowSub}>{t('cashPack.sub')}</Text>
        </View>
        <PriceTag cost={{ cash: CASH_PACK.cash }} dim={p.money.cash < CASH_PACK.cash} />
      </Pressable>

      <View style={{ height: 12 }} />
      <View style={styles.row}>
        <Image source={ICONS.coin} style={{ width: 40, height: 40 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>{t('adMoney.title')}</Text>
          <Text style={styles.rowSub}>{t('adMoney.left', { n: p.adLeft, max: AD_MONEY.perDay })}</Text>
        </View>
        <View style={{ gap: 6 }}>
          {(['cash', 'coins'] as const).map((k) => (
            <Pressable
              key={k}
              disabled={!p.adLeft || !p.adAvailable || adBusy}
              onPress={async () => {
                setAdBusy(true);
                await p.onAdMoney(k);
                setAdBusy(false);
              }}
              style={[styles.adBtn, (!p.adLeft || !p.adAvailable) && { opacity: 0.4 }]}
              accessibilityRole="button"
            >
              <Text style={styles.adText}>▶ +{k === 'cash' ? AD_MONEY.cash : AD_MONEY.coins}</Text>
              <Image source={ICONS[k === 'cash' ? 'cash' : 'coin']} style={{ width: 16, height: 16 }} />
            </Pressable>
          ))}
        </View>
      </View>

      <Sheet visible={!!odds} onClose={() => setOdds(null)}>
        {odds && <OddsSheet kind={odds} />}
      </Sheet>
      {open && <ChestOpen look={open.look} title={open.title} reward={open.reward} onClose={() => setOpen(null)} />}
    </View>
  );
}

function OddsSheet({ kind }: { kind: ChestKind }) {
  const o = chestOdds(kind);
  const line = (label: string, value: number, color?: string) => (
    <View key={label} style={styles.oddRow}>
      <Text style={[styles.oddLabel, color ? { color } : null]}>{label}</Text>
      <Text style={styles.oddPct}>{pct(value)}</Text>
    </View>
  );
  return (
    <>
      <Image source={ICONS[CHEST_IMG[kind]]} style={{ width: 72, height: 72 }} />
      <Text style={styles.sheetTitle}>{t(`chest.${kind}` as Key)}</Text>
      <View style={{ alignSelf: 'stretch', gap: 4, marginTop: 8 }}>
        {line(t('money.coins'), o.coins)}
        {line(t('chest.boosters'), o.boosters)}
        {line(t('money.gems'), o.gems)}
        {line(t('chest.item'), o.item)}
        {o.item > 0 &&
          RARITIES.filter((r) => o.rarity[r] > 0).map((r) =>
            line(`   ${t(`market.rarity.${r}` as Key)}`, Math.round((o.item * o.rarity[r]) / 100), RARITY_COLOR[r]),
          )}
      </View>
      <Text style={[styles.rowSub, { textAlign: 'center', marginTop: 8 }]}>{t('chest.dupNote')}</Text>
    </>
  );
}

export function GemsPage(p: {
  money: Money3;
  now: number;
  starter: boolean;
  boosts: { infiniteLivesUntil: number; coinX2Until: number };
  shields: number;
  storeReady: boolean;
  onIap(key: keyof typeof PRODUCTS): void;
  onGem(kind: 'infiniteLives' | 'coinX2' | 'shield' | 'trade'): boolean;
  piggy: number;
  level: number;
  onPiggy(): void;
}) {
  const packs = (Object.keys(GEM_PACKS) as (keyof typeof GEM_PACKS)[]).filter((k) => canSell(PRODUCTS[k].id));
  const gemBtn = (cost: number, kind: 'infiniteLives' | 'coinX2' | 'shield' | 'trade', disabled?: boolean) => (
    <Pressable disabled={disabled} onPress={() => p.onGem(kind)} style={({ pressed }) => [pressed && { opacity: 0.8 }, disabled && { opacity: 0.4 }]} accessibilityRole="button">
      <PriceTag cost={{ gems: cost }} dim={p.money.gems < cost} />
    </Pressable>
  );
  const left = (until: number) => (until > p.now ? ` · ${fmtMs(until - p.now)}` : '');
  return (
    <View style={{ gap: 12 }}>
      {p.level >= PIGGY_TEASER_LEVEL && (
        <View style={{ marginTop: -12 }}>
          <PiggyCard piggy={p.piggy} level={p.level} onPress={p.onPiggy} />
        </View>
      )}
      {p.starter && canSell(PRODUCTS.starter.id) && (
        <Pressable onPress={() => p.onIap('starter')} style={[styles.row, { borderColor: UI.gold, borderWidth: 2 }]} accessibilityRole="button">
          <Move kind="pulse" ms={900}>
            <Image source={ICONS.gem} style={{ width: 44, height: 44 }} />
          </Move>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>{t('shop.starter')}</Text>
            <Text style={styles.rowSub}>{t('gems.starterSub', { g: STARTER_PACK.gems, c: num(STARTER_PACK.coins), k: STARTER_PACK.cash })}</Text>
          </View>
          <View style={styles.iap}>
            <Text style={styles.iapText}>{priceFor(PRODUCTS.starter.id, PRODUCTS.starter.usd)}</Text>
          </View>
        </Pressable>
      )}
      {packs.length > 0 && <Text style={styles.h3}>{t('gems.packs')}</Text>}
      <View style={styles.packs}>
        {packs.map((k, i) => (
          <Pressable
            key={k}
            onPress={() => p.onIap(k)}
            style={({ pressed }) => [styles.pack, k === 'gems1200' && { borderColor: '#4FA3FF', borderWidth: 2 }, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            {k === 'gems1200' && <Text style={[styles.best, { backgroundColor: '#3A86FF' }]}>{t('gems.popular')}</Text>}
            <Image source={ICONS.gem} style={{ width: 34 + i * 6, height: 34 + i * 6 }} />
            <Text style={styles.packN}>{num(GEM_PACKS[k])}</Text>
            <View style={[styles.iap, { alignSelf: 'stretch' }]}>
              <Text style={styles.iapText}>{priceFor(PRODUCTS[k].id, PRODUCTS[k].usd)}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      {!p.storeReady && <Text style={[styles.rowSub, { textAlign: 'center' }]}>{t('gems.unavailable')}</Text>}

      <Text style={styles.h3}>{t('gems.spend')}</Text>
      <View style={styles.list}>
        <View style={styles.item}>
          <Image source={ICONS.infinite} style={styles.itemIcon} />
          <Text style={styles.itemText}>
            {t('gems.infinite', { m: BOOST_MS.infiniteLives / 60000 })}
            <Text style={styles.live}>{left(p.boosts.infiniteLivesUntil)}</Text>
          </Text>
          {gemBtn(GEM_COST.infiniteLives, 'infiniteLives')}
        </View>
        <View style={styles.item}>
          <Image source={ICONS.x2} style={styles.itemIcon} />
          <Text style={styles.itemText}>
            {t('gems.x2', { m: BOOST_MS.coinX2 / 60000 })}
            <Text style={styles.live}>{left(p.boosts.coinX2Until)}</Text>
          </Text>
          {gemBtn(GEM_COST.coinX2, 'coinX2')}
        </View>
        <View style={[styles.item, { borderBottomWidth: 0 }]}>
          <Image source={ICONS.shield} style={styles.itemIcon} />
          <Text style={styles.itemText}>{t('gems.shield', { n: p.shields, max: SHIELD_MAX })}</Text>
          {gemBtn(GEM_COST.shield, 'shield', p.shields >= SHIELD_MAX)}
        </View>
      </View>

      <View style={[styles.row, { backgroundColor: UI.bg2 }]}>
        <PriceTag cost={{ gems: TRADE.gems }} />
        <Text style={styles.arrow}>→</Text>
        <PriceTag cost={{ coins: TRADE.coins }} />
        <Text style={[styles.rowSub, { flex: 1, textAlign: 'right' }]}>{t('gems.tradeNote')}</Text>
        <Pressable
          disabled={p.money.gems < TRADE.gems}
          onPress={() => p.onGem('trade')}
          style={[styles.adBtn, p.money.gems < TRADE.gems && { opacity: 0.4 }]}
          accessibilityRole="button"
        >
          <Text style={styles.adText}>{t('gems.trade')}</Text>
        </Pressable>
      </View>
      <Text style={[styles.rowSub, { textAlign: 'center' }]}>{t('gems.rule')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chests: { flexDirection: 'row', gap: 8, marginTop: 6 },
  chest: { flex: 1, backgroundColor: UI.panel, borderRadius: 18, borderWidth: 2, padding: 8, alignItems: 'center', gap: 4 },
  best: { position: 'absolute', top: -10, backgroundColor: UI.danger, color: '#fff', borderRadius: 8, paddingHorizontal: 8, fontSize: 11, fontFamily: 'Nunito_900Black', overflow: 'hidden', zIndex: 2 },
  chestImg: { width: 64, height: 64 },
  chestName: { fontSize: 15, fontFamily: 'Nunito_900Black', textAlign: 'center' },
  chestSub: { color: UI.dim, fontSize: 11, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center', minHeight: 28 },
  oddsLink: { color: UI.dim, fontSize: 11, textDecorationLine: 'underline', marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: UI.panel, borderRadius: 18, padding: 12 },
  rowTitle: { color: UI.text, fontSize: 16, fontFamily: 'Nunito_900Black' },
  rowSub: { color: UI.dim, fontSize: 12, fontFamily: 'Nunito_800ExtraBold' },
  adBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: UI.accent, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  adText: { color: UI.ink, fontFamily: 'Nunito_900Black', fontSize: 13 },
  oddRow: { flexDirection: 'row', justifyContent: 'space-between' },
  oddLabel: { color: UI.text, fontSize: 15, fontFamily: 'Nunito_800ExtraBold' },
  oddPct: { color: UI.dim, fontSize: 15, fontFamily: 'Nunito_900Black' },
  sheetTitle: { color: UI.text, fontSize: 22, fontFamily: 'Baloo2_800ExtraBold' },
  wheelCard: { flexDirection: 'row', gap: 12, backgroundColor: UI.panel, borderRadius: 20, padding: 12, alignItems: 'center' },
  pointerWrap: {
    position: 'absolute',
    top: 0,
    alignItems: 'center',
    zIndex: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 3,
    elevation: 4,
  },
  pointerPin: {
    position: 'absolute',
    top: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFD700',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  pointerTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderTopWidth: 20,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FFFFFF',
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 },
  legendItem: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  dotC: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: UI.dim, fontSize: 10, fontFamily: 'Nunito_800ExtraBold', flexShrink: 1 },
  spinBtn: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#3BCE7A', borderRadius: 12, paddingVertical: 10, minHeight: 44 },
  spinText: { color: '#08240F', fontFamily: 'Nunito_900Black', fontSize: 15 },
  spinText2: { color: UI.text, fontFamily: 'Nunito_900Black', fontSize: 15 },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pack: { width: '48.5%', backgroundColor: UI.panel, borderRadius: 18, padding: 10, alignItems: 'center', gap: 4 },
  packN: { color: '#9FD0FF', fontSize: 22, fontFamily: 'Baloo2_800ExtraBold' },
  iap: { backgroundColor: UI.accent, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, alignItems: 'center' },
  iapText: { color: UI.ink, fontFamily: 'Nunito_900Black' },
  h3: { color: UI.dim, fontSize: 14, fontFamily: 'Nunito_900Black', letterSpacing: 1, marginTop: 4 },
  list: { backgroundColor: UI.panel, borderRadius: 18, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderBottomWidth: 1, borderBottomColor: UI.bg2 },
  itemIcon: { width: 32, height: 32 },
  itemText: { flex: 1, color: UI.text, fontFamily: 'Nunito_800ExtraBold', fontSize: 14 },
  live: { color: '#8FF0B4', fontFamily: 'Nunito_900Black' },
  arrow: { color: UI.dim, fontSize: 20, fontFamily: 'Nunito_900Black' },
});
