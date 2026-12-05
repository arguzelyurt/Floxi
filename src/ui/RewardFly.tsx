// Ödül akışı: coin / elmas / kağıt para artınca simgeler ortadan saçılıp yukarı akar, "+N" yazar.
// Pencereler (Modal) kök katmanın üstünde çizildiği için her pencere kendi <RewardFlyHost/>'unu
// koyar; efekt en son açılan (en üstteki) katmanda oynar.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { num } from '../i18n';
import { ICONS } from './icons';
import { useReduceMotion } from './map/motion';

export interface FlyAmounts {
  coins?: number;
  gems?: number;
  cash?: number;
}

type Show = (a: FlyAmounts) => void;
const hosts: Show[] = [];

export function flyReward(a: FlyAmounts): void {
  if (!a.coins && !a.gems && !a.cash) return;
  const show = hosts[hosts.length - 1];
  if (show) show(a);
}

/** Çark ve sandıkta ödül kayda hemen yazılır; efekt "Topla"ya kadar beklesin diye bu miktar sessiz geçer */
let held = { coins: 0, gems: 0, cash: 0 };
export function holdReward(a: FlyAmounts): void {
  held = { coins: a.coins ?? 0, gems: a.gems ?? 0, cash: a.cash ?? 0 };
  // bakiye net değişmezse (1 para ödeyip 1 para kazanmak) bir sonraki kazanç susmasın
  setTimeout(() => (held = { coins: 0, gems: 0, cash: 0 }), 1000);
}

/** Bakiyeler artınca efekti kendiliğinden başlatır (harcama ve ilk yükleme sessiz) */
export function useRewardWatch(money: { coins: number; gems: number; cash: number } | null | undefined) {
  const prev = useRef<typeof money>(null);
  const coins = money?.coins;
  const gems = money?.gems;
  const cash = money?.cash;
  useEffect(() => {
    if (coins === undefined || gems === undefined || cash === undefined) return;
    const p = prev.current;
    prev.current = { coins, gems, cash };
    if (!p) return;
    const up = { coins: Math.max(0, coins - p.coins), gems: Math.max(0, gems - p.gems), cash: Math.max(0, cash - p.cash) };
    flyReward({ coins: Math.max(0, up.coins - held.coins), gems: Math.max(0, up.gems - held.gems), cash: Math.max(0, up.cash - held.cash) });
    held = { coins: 0, gems: 0, cash: 0 };
  }, [coins, gems, cash]);
}

const KINDS = [
  { key: 'coins', icon: 'coin', color: '#FFD45A' },
  { key: 'gems', icon: 'gem', color: '#9FE0FF' },
  { key: 'cash', icon: 'cash', color: '#A6F5C2' },
] as const;

export function RewardFlyHost() {
  const [bursts, setBursts] = useState<{ id: number; a: FlyAmounts }[]>([]);
  const next = useRef(0);
  useEffect(() => {
    const show: Show = (a) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      setBursts((b) => [...b.slice(-3), { id: next.current++, a }]);
    };
    hosts.push(show);
    return () => {
      hosts.splice(hosts.indexOf(show), 1);
    };
  }, []);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]}>
      {bursts.map((b) => (
        <Burst key={b.id} amounts={b.a} onDone={() => setBursts((all) => all.filter((x) => x.id !== b.id))} />
      ))}
    </View>
  );
}

function Burst({ amounts, onDone }: { amounts: FlyAmounts; onDone(): void }) {
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  const kinds = KINDS.filter((k) => amounts[k.key]);
  const parts = useRef(
    kinds.flatMap((k, ki) => {
      const n = reduce ? 0 : Math.min(12, Math.max(3, k.key === 'coins' ? Math.ceil(amounts.coins! / 10) : amounts[k.key]! + 2));
      return Array.from({ length: n }, (_, i) => ({
        icon: k.icon,
        key: `${k.key}${i}`,
        dx: (Math.random() - 0.5) * width * 0.7,
        dy: (Math.random() - 0.5) * 120,
        delay: Math.min(0.3, ki * 0.06 + i * 0.025),
        size: 26 + Math.random() * 14,
      }));
    }),
  ).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }).start(onDone);
    // yalnız bir kez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const y0 = height * 0.55;
  return (
    <>
      {parts.map((p) => {
        const s = p.delay;
        return (
          <Animated.View
            key={p.key}
            style={{
              position: 'absolute',
              left: width / 2 - p.size / 2,
              top: y0,
              opacity: v.interpolate({ inputRange: [0, s, s + 0.05, s + 0.55, s + 0.69, 1], outputRange: [0, 0, 1, 1, 0, 0] }),
              transform: [
                { translateX: v.interpolate({ inputRange: [0, s, s + 0.2, s + 0.69, 1], outputRange: [0, 0, p.dx, p.dx * 0.25, p.dx * 0.25] }) },
                { translateY: v.interpolate({ inputRange: [0, s, s + 0.2, s + 0.4, s + 0.69, 1], outputRange: [0, 0, p.dy, p.dy - height * 0.12, 40 - y0, 40 - y0] }) },
                { scale: v.interpolate({ inputRange: [0, s, s + 0.14, s + 0.69, 1], outputRange: [0.2, 0.2, 1.15, 0.75, 0.75] }) },
              ],
            }}
          >
            <Image source={ICONS[p.icon]} style={{ width: p.size, height: p.size }} />
          </Animated.View>
        );
      })}
      <Animated.View
        style={[
          styles.total,
          {
            top: y0 - 46,
            opacity: v.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 1, 0] }),
            transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [20, -90] }) }],
          },
        ]}
      >
        {kinds.map((k) => (
          <View key={k.key} style={styles.pill}>
            <Image source={ICONS[k.icon]} style={styles.pillIcon} />
            <Text style={[styles.pillText, { color: k.color }]}>+{num(amounts[k.key]!)}</Text>
          </View>
        ))}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  layer: { zIndex: 100, elevation: 100 },
  total: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(42,37,80,0.88)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  pillIcon: { width: 22, height: 22 },
  pillText: { fontSize: 20, fontFamily: 'Nunito_900Black' },
});
