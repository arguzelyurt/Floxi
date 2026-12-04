// Sandık açılışı: ışınlar döner, sandık 3 kez sallanır, kapak açılır; ödül kartları sırayla
// fırlar, nadir ödül parlayarak gelir. Çark ödülü de aynı kartlarla gösterilir.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { Reward } from '../core/chests';
import { itemById, itemName } from '../core/market';
import { Booster, boosterName } from '../core/monetization';
import { UI } from '../game/palette';
import { Key, num, t } from '../i18n';
import { ICONS } from './icons';
import { RARITY_COLOR } from './MarketScreen';
import { BOOSTER_ICON } from './RewardLine';
import { flyReward } from './RewardFly';

export type ChestLook = 'bronze' | 'silver' | 'gold' | 'wheel';
const IMG: Record<ChestLook, keyof typeof ICONS> = { bronze: 'chest-bronze', silver: 'chest-silver', gold: 'chest-gold', wheel: 'wheel' };
const GLOW: Record<ChestLook, string> = { bronze: '#E3A56B', silver: '#DCE6F0', gold: '#FFC400', wheel: '#FFC400' };

interface CardT {
  key: string;
  icon?: keyof typeof ICONS;
  glyph?: string;
  value: string;
  label: string;
  rare?: string;
}

export function rewardCards(r: Reward): CardT[] {
  const out: CardT[] = [];
  if (r.coins) out.push({ key: 'c', icon: 'coin', value: `+${num(r.coins)}`, label: t('money.coins') });
  if (r.gems) out.push({ key: 'g', icon: 'gem', value: `+${num(r.gems)}`, label: t('money.gems') });
  if (r.cash) out.push({ key: 'k', icon: 'cash', value: `+${r.cash}`, label: t('money.cash') });
  for (const [k, v] of Object.entries(r.boosters ?? {}) as [Booster, number][])
    if (v) out.push({ key: `b${k}`, glyph: BOOSTER_ICON[k], value: `x${v}`, label: boosterName(k) });
  if (r.item) {
    const it = itemById(r.item);
    if (it) {
      const rar = it.rarity ?? 'common';
      out.push({ key: 'item', icon: 'star', value: itemName(it), label: t(`market.rarity.${rar}` as Key), rare: RARITY_COLOR[rar] });
    }
  }
  return out;
}

export default function ChestOpen(props: { look: ChestLook; title: string; reward: Reward; onClose(): void }) {
  const cards = rewardCards(props.reward);
  const instant = props.look === 'wheel';
  const [opened, setOpened] = useState(instant);
  const shake = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const show = useRef(cards.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const rays = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 6000, easing: Easing.linear, useNativeDriver: true }));
    rays.start();
    const one = (v: number) => Animated.timing(shake, { toValue: v, duration: 70, useNativeDriver: true });
    const seq = instant
      ? Animated.delay(150)
      : Animated.sequence([one(1), one(-1), one(1), one(-1), one(0), Animated.delay(180), one(1), one(-1), one(1), one(-1), one(0), Animated.delay(180), one(1), one(-1), one(1), one(0)]);
    seq.start(() => {
      setOpened(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start();
      Animated.stagger(250, show.map((v) => Animated.spring(v, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }))).start();
    });
    return () => rays.stop();
  }, [instant, shake, spin, pop, show]);

  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-10deg', '10deg'] });
  const raysRot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glow = GLOW[props.look];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={props.onClose}>
      <View style={styles.backdrop}>
        <Text style={[styles.kicker, { color: glow }]}>{props.title}</Text>
        <View style={styles.stage}>
          <Animated.View style={[styles.rays, { transform: [{ rotate: raysRot }], opacity: opened ? 0.55 : 0.25 }]}>
            {Array.from({ length: 12 }, (_, i) => (
              <View key={i} style={[styles.ray, { backgroundColor: glow, transform: [{ rotate: `${i * 30}deg` }] }]} />
            ))}
          </Animated.View>
          <View style={[styles.halo, { backgroundColor: glow }]} />
          <Animated.View
            style={{
              transform: [
                { rotate },
                { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
                { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) },
              ],
            }}
          >
            <Image source={ICONS[IMG[props.look]]} style={styles.chest} />
          </Animated.View>
        </View>

        <View style={styles.cards}>
          {cards.map((c, i) => (
            <Animated.View
              key={c.key}
              style={[
                styles.card,
                c.rare && { borderColor: c.rare, borderWidth: 3, minWidth: 150 },
                {
                  opacity: show[i],
                  transform: [
                    { scale: show[i].interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
                    { translateY: show[i].interpolate({ inputRange: [0, 1], outputRange: [-80, 0] }) },
                  ],
                },
              ]}
            >
              {c.icon ? <Image source={ICONS[c.icon]} style={styles.cardIcon} /> : <Text style={styles.glyph}>{c.glyph}</Text>}
              <Text style={styles.cardValue} numberOfLines={1}>
                {c.value}
              </Text>
              <Text style={[styles.cardLabel, c.rare && { color: c.rare }]}>{c.label}</Text>
            </Animated.View>
          ))}
        </View>

        {opened && (
          <Pressable
            onPress={() => {
              const { coins, gems, cash } = props.reward;
              props.onClose();
              setTimeout(() => flyReward({ coins, gems, cash }), 120);
            }}
            style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            <Text style={styles.btnText}>{t('chest.collect')}</Text>
          </Pressable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(42,37,80,0.7)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, gap: 10 },
  kicker: { fontSize: 18, fontFamily: 'Nunito_900Black', letterSpacing: 2 },
  stage: { width: 260, height: 220, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 300, height: 300, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 18, height: 300, borderRadius: 9, opacity: 0.5 },
  halo: { position: 'absolute', width: 170, height: 170, borderRadius: 85, opacity: 0.22 },
  chest: { width: 150, height: 150 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, minHeight: 110 },
  card: { backgroundColor: UI.panel, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center', minWidth: 92, borderWidth: 2, borderColor: UI.panelHi },
  cardIcon: { width: 40, height: 40 },
  glyph: { fontSize: 30, height: 40, lineHeight: 40, color: UI.text },
  cardValue: { color: UI.text, fontSize: 18, fontFamily: 'Nunito_900Black', marginTop: 2, maxWidth: 160 },
  cardLabel: { color: UI.dim, fontSize: 12, fontFamily: 'Nunito_800ExtraBold' },
  btn: { marginTop: 10, backgroundColor: UI.gold, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 48, borderBottomWidth: 4, borderBottomColor: '#C78F00' },
  btnText: { color: UI.ink, fontSize: 22, fontFamily: 'Baloo2_800ExtraBold' },
});
