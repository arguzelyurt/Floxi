// Üç para (coin, elmas, kağıt para) ve can göstergeleri; can paneli. Ana sayfa, market ve oyunda ortak.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { addLives, Lives, MAX_LIVES, msToNextLife, REFILL_COINS, settleLives } from '../core/lives';
import { BOOST_MS, Currency, GEM_COST, Money } from '../core/prices';
import { buyBoost, infiniteLivesActive, refillLives } from '../game/economy';
import { UI } from '../game/palette';
import { Progress, trustedNow } from '../game/storage';
import { num, t } from '../i18n';
import { ICONS } from './icons';
import { Btn, TextLink } from './kit';

export const MONEY_ICON: Record<Currency, keyof typeof ICONS> = { coins: 'coin', gems: 'gem', cash: 'cash' };
export const MONEY_COLOR: Record<Currency, string> = { coins: UI.text, gems: UI.text, cash: UI.text };
/** Haplarin renkli alt gölgesi */
const PILL_SHADOW: Record<Currency, string> = { coins: '#F3E2B8', gems: '#CFE3FA', cash: '#CDEBD2' };
const TAG_BG: Record<Currency, string> = { coins: UI.gold, gems: '#4FA3FF', cash: '#3BCE7A' };

export interface Money3 {
  coins: number;
  gems: number;
  cash: number;
}

export const fmtMs = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Saniyede bir yenilenen saat */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Tek para sayacı; değer artınca zıplar */
export function MoneyPill({ kind, value, onPress, small }: { kind: Currency; value: number; onPress?(): void; small?: boolean }) {
  const bump = useRef(new Animated.Value(0)).current;
  const last = useRef(value);
  useEffect(() => {
    if (value > last.current) {
      bump.setValue(0);
      Animated.sequence([
        Animated.timing(bump, { toValue: 1, duration: 120, useNativeDriver: true }),
        Animated.spring(bump, { toValue: 0, friction: 4, useNativeDriver: true }),
      ]).start();
    }
    last.current = value;
  }, [value, bump]);
  const scale = bump.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });
  return (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${t(`money.${kind}`)} ${value}`}>
      <Animated.View style={[styles.pill, small && styles.pillSmall, { borderBottomColor: PILL_SHADOW[kind], transform: [{ scale }] }]}>
        <Image source={ICONS[MONEY_ICON[kind]]} style={small ? styles.iconSmall : styles.icon} />
        <Text style={[styles.value, { color: MONEY_COLOR[kind] }, small && { fontSize: 14 }]}>{num(value)}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Üç para yan yana; her biri kendi yerine götürür */
export function MoneyBar({ money, onPress, small }: { money: Money3; onPress?(kind: Currency): void; small?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
      {(['coins', 'gems', 'cash'] as const).map((k) => (
        <MoneyPill key={k} kind={k} value={money[k]} small={small} onPress={onPress ? () => onPress(k) : undefined} />
      ))}
    </View>
  );
}

/** İkonlu fiyat etiketi (tek para) */
export function PriceTag({ cost, dim }: { cost: Money; dim?: boolean }) {
  const [k, v] = (Object.entries(cost).find(([, n]) => n) ?? ['coins', 0]) as [Currency, number];
  return (
    <View style={[styles.tag, { backgroundColor: dim ? UI.panelHi : TAG_BG[k] }]}>
      <Image source={ICONS[MONEY_ICON[k]]} style={{ width: 18, height: 18 }} />
      <Text style={[styles.tagText, dim && { color: UI.dim }]}>{num(v)}</Text>
    </View>
  );
}

export const enough = (m: Money3, c: Money) => m.coins >= (c.coins ?? 0) && m.gems >= (c.gems ?? 0) && m.cash >= (c.cash ?? 0);

/** ❤ 4 · 07:12 */
export function LivesPill({ lives, onPress, infiniteUntil = 0, small }: { lives: Lives; onPress?(): void; infiniteUntil?: number; small?: boolean }) {
  const now = useNow();
  const s = settleLives(lives, now);
  const inf = infiniteUntil > now;
  const next = msToNextLife(lives, now);
  return (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={8} style={[styles.pill, small && styles.pillSmall, { borderBottomColor: '#DDC7D6' }]} accessibilityRole="button" accessibilityLabel={t('lives.title')}>
      <Image source={ICONS[inf ? 'infinite' : 'heart']} style={small ? styles.iconSmall : styles.icon} />
      <Text style={[styles.value, { color: '#E0335F' }, small && { fontSize: 14 }]}>{inf ? '∞' : s.count}</Text>
      {inf ? (
        <Text style={styles.timer}>{fmtMs(infiniteUntil - now)}</Text>
      ) : (
        s.count < MAX_LIVES && <Text style={styles.timer}>{fmtMs(next)}</Text>
      )}
    </Pressable>
  );
}

/** Can paneli (Sheet içinde): kalpler, sayaç, reklamla +1, coin / elmasla doldur, sınırsız can */
export function LivesPanel(props: {
  progress: Progress;
  update(fn: (p: Progress) => Progress): void;
  adAvailable: boolean;
  watchAd(): Promise<boolean>;
  onNeed(kind: Currency): void;
  onClose(): void;
  /** Can varken "Oyna" düğmesi */
  onPlay?(): void;
}) {
  const now = useNow();
  const { progress, update } = props;
  const s = settleLives(progress.lives, now);
  const next = msToNextLife(progress.lives, now);
  const inf = infiniteLivesActive(progress, now);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Text style={styles.title}>{s.count > 0 || inf ? t('lives.title') : t('lives.empty')}</Text>
      <View style={styles.hearts}>
        {Array.from({ length: MAX_LIVES }, (_, i) => (
          <Image key={i} source={ICONS.heart} style={[styles.bigHeart, i >= s.count && !inf && { opacity: 0.22 }]} />
        ))}
      </View>
      <Text style={styles.sub}>
        {inf
          ? `${t('lives.infiniteOn')} · ${fmtMs(progress.boosts.infiniteLivesUntil - now)}`
          : s.count >= MAX_LIVES
            ? t('lives.allFull')
            : t('lives.next', { time: fmtMs(next) })}
      </Text>
      <Text style={styles.rule}>{t('lives.rule')}</Text>
      <View style={{ height: 8 }} />
      {(s.count > 0 || inf) && props.onPlay && <Btn label={t('lives.play')} primary onPress={props.onPlay} />}
      {!inf && s.count < MAX_LIVES && props.adAvailable && (
        <Btn
          label={t('lives.ad')}
          gold
          loading={busy}
          onPress={async () => {
            setBusy(true);
            const ok = await props.watchAd();
            setBusy(false);
            if (ok) update((p) => ({ ...p, lives: addLives(p.lives, 1, trustedNow(p)) }));
          }}
        />
      )}
      {!inf && s.count < MAX_LIVES && (
        <View style={styles.row}>
          <Pressable
            style={styles.half}
            onPress={() => {
              if (progress.coins < REFILL_COINS) return props.onNeed('coins');
              update((p) => refillLives(p, 'coins', trustedNow(p)) ?? p);
            }}
          >
            <Text style={styles.halfText}>{t('lives.refill')}</Text>
            <PriceTag cost={{ coins: REFILL_COINS }} dim={progress.coins < REFILL_COINS} />
          </Pressable>
          <Pressable
            style={styles.half}
            onPress={() => {
              if (progress.gems < GEM_COST.refillLives) return props.onNeed('gems');
              update((p) => refillLives(p, 'gems', trustedNow(p)) ?? p);
            }}
          >
            <Text style={styles.halfText}>{t('lives.refill')}</Text>
            <PriceTag cost={{ gems: GEM_COST.refillLives }} dim={progress.gems < GEM_COST.refillLives} />
          </Pressable>
        </View>
      )}
      {!inf && (
        <Pressable
          style={[styles.half, { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }]}
          onPress={() => {
            if (progress.gems < GEM_COST.infiniteLives) return props.onNeed('gems');
            update((p) => buyBoost(p, 'infiniteLives', trustedNow(p)) ?? p);
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <Image source={ICONS.infinite} style={{ width: 30, height: 30 }} />
            <Text style={styles.halfText}>{t('lives.buyInfinite', { m: BOOST_MS.infiniteLives / 60000 })}</Text>
          </View>
          <PriceTag cost={{ gems: GEM_COST.infiniteLives }} dim={progress.gems < GEM_COST.infiniteLives} />
        </Pressable>
      )}
      <TextLink label={t('market.close')} onPress={props.onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: UI.panel, borderRadius: 999, paddingLeft: 4, paddingRight: 10, paddingVertical: 3, borderBottomWidth: 3 },
  pillSmall: { paddingRight: 8, paddingVertical: 2 },
  icon: { width: 28, height: 28 },
  iconSmall: { width: 22, height: 22 },
  value: { fontSize: 17, fontFamily: 'Nunito_900Black', fontVariant: ['tabular-nums'] },
  timer: { color: UI.dim, fontSize: 12, fontFamily: 'Nunito_800ExtraBold', fontVariant: ['tabular-nums'] },
  tag: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  tagText: { color: UI.ink, fontFamily: 'Nunito_900Black', fontSize: 15 },
  title: { color: UI.text, fontSize: 24, fontFamily: 'Baloo2_800ExtraBold', textAlign: 'center' },
  hearts: { flexDirection: 'row', gap: 6, marginVertical: 10 },
  bigHeart: { width: 44, height: 44 },
  sub: { color: UI.text, fontSize: 16, fontFamily: 'Nunito_800ExtraBold' },
  rule: { color: UI.dim, fontSize: 13, textAlign: 'center', marginTop: 4 },
  row: { flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 8 },
  half: { flex: 1, backgroundColor: UI.bg2, borderRadius: 16, padding: 10, alignItems: 'center', gap: 6 },
  halfText: { color: UI.text, fontSize: 14, fontFamily: 'Nunito_800ExtraBold' },
});
