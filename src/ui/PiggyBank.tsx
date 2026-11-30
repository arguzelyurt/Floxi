// Elmas kumbarası: 30. seviyeden sonra her seviyede 1 elmas birikir (en çok 300).
// Ana sayfada hareketli kart (kumbara sallanır, üstten elmaslar düşer, dolum çubuğu parlar,
// sağda kırınca alınacak elmas), dokununca ayrıntı penceresi; gerçek parayla kırılınca elmaslar fışkırır.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ECONOMY } from '../core/monetization';
import { UI } from '../game/palette';
import { num, t } from '../i18n';
import { ICONS } from './icons';
import { useReduceMotion } from './map/motion';

const PINK = '#FF8FB8';
const P = ECONOMY.piggy;

/** Kartın görüneceği ilk seviye (açılmadan önce merak uyandıran kilitli hali) */
export const PIGGY_TEASER_LEVEL = 15;

export type PiggyState = 'locked' | 'filling' | 'ready' | 'full';
export function piggyState(level: number, piggy: number): PiggyState {
  if (level <= P.unlockLevel) return 'locked';
  if (piggy >= P.cap) return 'full';
  if (piggy >= P.minBreak) return 'ready';
  return 'filling';
}

function useLoopValue(ms: number, on: boolean) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    v.setValue(0);
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, ms, on]);
  return v;
}

/** Kumbara: hafifçe zıplar, arada sallanır; üstündeki yarığa elmaslar düşer */
export function PiggyPig({ size, still, drops = true, shake = false }: { size: number; still?: boolean; drops?: boolean; shake?: boolean }) {
  const reduce = useReduceMotion();
  const on = !still && !reduce;
  const bob = useLoopValue(1400, on);
  const fall = useLoopValue(1700, on && drops);
  const wig = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    const seq = (k: number) =>
      Animated.sequence([
        Animated.timing(wig, { toValue: k, duration: 70, useNativeDriver: true }),
        Animated.timing(wig, { toValue: -k, duration: 110, useNativeDriver: true }),
        Animated.timing(wig, { toValue: k * 0.6, duration: 100, useNativeDriver: true }),
        Animated.timing(wig, { toValue: 0, duration: 90, useNativeDriver: true }),
      ]);
    const loop = Animated.loop(Animated.sequence([seq(1), shake ? seq(1) : Animated.delay(0), Animated.delay(shake ? 700 : 2600)]));
    loop.start();
    return () => {
      loop.stop();
      wig.setValue(0);
    };
  }, [on, shake, wig]);
  const y = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -size * 0.05, 0] });
  const rot = wig.interpolate({ inputRange: [-1, 1], outputRange: ['-10deg', '10deg'] });
  const gem = size * 0.3;
  const slotY = size * 0.42; // kumbara yarığı (üst boşluk + ikonun yarık hizası)
  const drop = (phase: Animated.Value, dx: number) => (
    <Animated.Image
      source={ICONS.gem}
      style={{
        position: 'absolute',
        left: size / 2 - gem / 2 + dx,
        top: 0,
        width: gem,
        height: gem,
        opacity: phase.interpolate({ inputRange: [0, 0.12, 0.62, 0.72, 1], outputRange: [0, 1, 1, 0, 0] }),
        transform: [
          { translateY: phase.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0, slotY - gem * 0.4, slotY - gem * 0.4] }) },
          { scale: phase.interpolate({ inputRange: [0, 0.55, 0.7, 1], outputRange: [0.9, 0.9, 0.35, 0.35] }) },
          { rotate: phase.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '25deg'] }) },
        ],
      }}
    />
  );
  return (
    <View style={{ width: size, height: size * 1.3 }}>
      <Animated.View style={{ position: 'absolute', top: size * 0.3, transform: [{ translateY: on ? y : 0 }, { rotate: on ? rot : '0deg' }] }}>
        <Image source={ICONS.piggy} style={{ width: size, height: size }} />
      </Animated.View>
      {on && drops && drop(fall, -size * 0.04)}
      {on && drops && drop(Animated.modulo(Animated.add(fall, 0.5), 1) as unknown as Animated.Value, size * 0.05)}
    </View>
  );
}

/** Dolum çubuğu: kırılabilir çizgisi, dolu kısım akan parıltıyla */
function PiggyBar({ value, height = 12, marks }: { value: number; height?: number; marks?: boolean }) {
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const fill = useRef(new Animated.Value(0)).current;
  const pct = Math.max(0, Math.min(1, value / P.cap));
  useEffect(() => {
    Animated.timing(fill, { toValue: pct, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pct, fill]);
  const sh = useLoopValue(1800, !reduce && pct > 0);
  const breakAt = P.minBreak / P.cap;
  return (
    <View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[styles.bar, { height, borderRadius: height / 2 }]}>
        <Animated.View
          style={{
            height: '100%',
            borderRadius: height / 2,
            backgroundColor: pct >= breakAt ? '#4FA3FF' : '#3E7BC4',
            overflow: 'hidden',
            width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          }}
        >
          <View style={{ position: 'absolute', left: 0, right: 0, top: 1, height: height * 0.35, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.35)' }} />
          {!reduce && w > 0 && (
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: 22,
                backgroundColor: 'rgba(255,255,255,0.45)',
                transform: [{ translateX: sh.interpolate({ inputRange: [0, 1], outputRange: [-30, w] }) }, { skewX: '-20deg' }],
              }}
            />
          )}
        </Animated.View>
        <View style={[styles.mark, { left: `${breakAt * 100}%`, height }]} />
      </View>
      {marks && (
        <View style={{ height: 18, marginTop: 4 }}>
          <Text style={[styles.markText, { position: 'absolute', left: `${breakAt * 100}%`, transform: [{ translateX: -40 }], width: 80 }]}>
            {num(P.minBreak)} · {t('piggy.markBreak')}
          </Text>
          <Text style={[styles.markText, { position: 'absolute', right: 0, textAlign: 'right' }]}>
            {num(P.cap)} · {t('piggy.markFull')}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Nabız gibi parlayan çerçeve (kırmaya hazırken) */
function Glow({ on, color, radius }: { on: boolean; color: string; radius: number }) {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on || reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, reduce, v]);
  if (!on) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 3, borderColor: color, opacity: reduce ? 1 : v.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }) }]}
    />
  );
}

/** Kırınca alınacak ödül: elmas + sayı */
function Prize({ n, size = 26, label }: { n: number; size?: number; label?: string }) {
  return (
    <View style={styles.prize}>
      {label ? <Text style={styles.prizeLabel}>{label}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Image source={ICONS.gem} style={{ width: size, height: size }} />
        <Text style={[styles.prizeN, { fontSize: size * 0.85 }]}>{num(n)}</Text>
      </View>
    </View>
  );
}

/** Ana sayfa ve Market'teki kumbara kartı (ince şerit: kumbara, dolum çubuğu, içindeki elmas) */
export function PiggyCard({ piggy, level, onPress }: { piggy: number; level: number; onPress(): void }) {
  const st = piggyState(level, piggy);
  const locked = st === 'locked';
  const hot = st === 'ready' || st === 'full';
  const sub =
    st === 'locked'
      ? t('piggy.lockedSub', { lv: P.unlockLevel })
      : st === 'full'
        ? t('piggy.fullSub')
        : st === 'ready'
          ? t('piggy.readySub')
          : t('piggy.fillSub', { n: P.minBreak - piggy });
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t('piggy.title')}: ${piggy}`} style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}>
      <Glow on={hot} color={st === 'full' ? UI.gold : PINK} radius={18} />
      <View style={{ opacity: locked ? 0.6 : 1, marginTop: -14 }}>
        <PiggyPig size={44} still={locked} shake={hot} />
        {locked && <Image source={ICONS.lock} style={styles.lock} />}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={[styles.title, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {t('piggy.title')}
          </Text>
          {st === 'full' && <Text style={styles.badge}>{t('piggy.fullBadge')}</Text>}
        </View>
        {locked ? null : <PiggyBar value={piggy} height={9} />}
        <Text style={[styles.sub, hot && { color: st === 'full' ? UI.goldText : '#D6336C' }]} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <View style={styles.prize}>
        <Text style={styles.prizeLabel}>{locked ? t('piggy.upTo') : t('piggy.inside')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <Image source={ICONS.gem} style={{ width: 18, height: 18 }} />
          <Text style={styles.prizeN}>{num(locked ? P.cap : piggy)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

/** Kumbara penceresi: ne kazanılacağı büyük, kırma düğmesi, kırılınca elmas fışkırması */
export function PiggySheet(p: { visible: boolean; piggy: number; level: number; price: string; storeReady: boolean; onBuy(): void; onClose(): void }) {
  const st = piggyState(p.level, p.piggy);
  const can = (st === 'ready' || st === 'full') && p.storeReady;
  const last = useRef(p.piggy);
  const [burst, setBurst] = useState(0);
  const boom = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (p.visible && last.current > 0 && p.piggy === 0) {
      setBurst(last.current);
      boom.setValue(0);
      Animated.timing(boom, { toValue: 1, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }
    last.current = p.piggy;
  }, [p.piggy, p.visible, boom]);
  useEffect(() => {
    if (!p.visible) setBurst(0);
  }, [p.visible]);

  const rays = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  return (
    <Modal visible={p.visible} transparent animationType="fade" onRequestClose={p.onClose}>
      <Pressable style={styles.backdrop} onPress={p.onClose} />
      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>{t('piggy.title')}</Text>
          <View style={{ alignItems: 'center', justifyContent: 'center', height: 190 }}>
            {burst > 0 ? (
              <>
                {rays.map((a, i) => (
                  <Animated.Image
                    key={i}
                    source={ICONS.gem}
                    style={{
                      position: 'absolute',
                      width: 34,
                      height: 34,
                      opacity: boom.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
                      transform: [
                        { translateX: boom.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * 120] }) },
                        { translateY: boom.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * 90] }) },
                        { rotate: boom.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i % 2 ? 200 : -200}deg`] }) },
                      ],
                    }}
                  />
                ))}
                <Animated.Text style={[styles.burstText, { transform: [{ scale: boom.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1.25, 1] }) }] }]}>
                  +{num(burst)}
                </Animated.Text>
              </>
            ) : (
              <PiggyPig size={140} still={st === 'locked'} shake={st === 'ready' || st === 'full'} />
            )}
          </View>

          {burst > 0 ? (
            <Text style={styles.sheetLead}>{t('piggy.broken', { n: num(burst) })}</Text>
          ) : (
            <>
              <Text style={styles.sheetLead}>{t('piggy.youGet')}</Text>
              <View style={styles.bigPrize}>
                <Image source={ICONS.gem} style={{ width: 48, height: 48 }} />
                <Text style={styles.bigN}>{num(st === 'locked' ? P.cap : p.piggy)}</Text>
              </View>
              {st !== 'locked' && (
                <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
                  <PiggyBar value={p.piggy} height={16} marks />
                </View>
              )}
              <View style={styles.steps}>
                <Step icon="flag" text={st === 'locked' ? t('piggy.lockedSub', { lv: P.unlockLevel }) : t('piggy.step1')} />
                <Step icon="gem" text={t('piggy.step2', { a: P.minBreak, b: P.cap })} />
                <Step icon="piggy" text={t('piggy.step3', { a: P.minBreak })} />
              </View>
              {/* Bilgilendirme kutusu: 150 şartı ve parayla açılacağı bilgisi */}
              <View style={styles.infoBox}>
                <Text style={styles.infoBoxTitle}>{t('piggy.infoTitle')}</Text>
                <Text style={styles.infoBoxText}>
                  {t('piggy.infoDesc', { min: P.minBreak, cap: P.cap })}
                </Text>
              </View>
              {st !== 'locked' && (
                <>
                  <Pressable
                    disabled={!can}
                    onPress={p.onBuy}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.buy, !can && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.97 }] }]}
                  >
                    <Text style={styles.buyText}>
                      {st === 'filling'
                        ? t('piggy.needMore', { n: P.minBreak - p.piggy, min: P.minBreak })
                        : `${t('piggy.break')} · ${p.price}`}
                    </Text>
                  </Pressable>
                  {st === 'filling' && (
                    <Text style={styles.buyHint}>
                      {t('piggy.needMoreHint', { min: P.minBreak, price: p.price })}
                    </Text>
                  )}
                </>
              )}
              {!p.storeReady && st !== 'locked' && <Text style={styles.note}>{t('shop.unavailable')}</Text>}
            </>
          )}
          <Pressable onPress={p.onClose} hitSlop={10} style={{ marginTop: 10 }}>
            <Text style={styles.close}>{t('market.close')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Step({ icon, text }: { icon: 'flag' | 'gem' | 'piggy'; text: string }) {
  return (
    <View style={styles.step}>
      <Image source={ICONS[icon]} style={{ width: 24, height: 24 }} />
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFB3D1',
    borderBottomWidth: 5,
    borderBottomColor: '#F6C9DD',
  },
  lock: { position: 'absolute', right: -4, bottom: 2, width: 26, height: 26 },
  title: { color: UI.text, fontFamily: 'Nunito_900Black', fontSize: 14 },
  badge: { flexShrink: 0, color: '#3A2A00', backgroundColor: UI.gold, fontFamily: 'Nunito_900Black', fontSize: 11, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  perLevel: { color: '#D6336C', fontFamily: 'Nunito_800ExtraBold', fontSize: 13 },
  count: { color: UI.dim, fontSize: 11, fontFamily: 'Nunito_800ExtraBold', marginTop: 2 },
  sub: { color: UI.dim, fontSize: 11, fontFamily: 'Nunito_800ExtraBold' },
  bar: { backgroundColor: '#F3E8F7', overflow: 'hidden' },
  mark: { position: 'absolute', top: 0, width: 2, backgroundColor: 'rgba(42,37,80,0.35)' },
  markText: { color: UI.dim, fontSize: 11, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center' },
  prize: { alignItems: 'center', backgroundColor: '#EAF3FF', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5, minWidth: 64 },
  prizeLabel: { color: UI.dim, fontSize: 9, fontFamily: 'Nunito_800ExtraBold', marginBottom: 2 },
  prizeN: { color: '#2F6FE0', fontFamily: 'Nunito_900Black', fontSize: 17 },
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(42,37,80,0.45)' },
  sheetWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 420, backgroundColor: '#FFFFFF', borderRadius: 26, padding: 20, alignItems: 'center', borderWidth: 2, borderColor: PINK },
  sheetTitle: { color: UI.text, fontSize: 24, fontFamily: 'Baloo2_800ExtraBold' },
  sheetLead: { color: UI.dim, fontSize: 15, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center' },
  bigPrize: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  bigN: { color: '#2F6FE0', fontSize: 44, fontFamily: 'Baloo2_800ExtraBold' },
  burstText: { color: '#2F6FE0', fontSize: 52, fontFamily: 'Baloo2_800ExtraBold' },
  steps: { alignSelf: 'stretch', gap: 8, marginTop: 14 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F7F2FC', borderRadius: 12, padding: 8 },
  stepText: { color: UI.text, fontSize: 13, fontFamily: 'Nunito_800ExtraBold', flex: 1 },
  infoBox: {
    alignSelf: 'stretch',
    backgroundColor: '#FFF2F6',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FFC4D8',
    padding: 10,
    marginTop: 10,
    gap: 3,
  },
  infoBoxTitle: {
    color: '#D6336C',
    fontSize: 13,
    fontFamily: 'Nunito_900Black',
  },
  infoBoxText: {
    color: UI.text,
    fontSize: 12,
    fontFamily: 'Nunito_700Bold',
    lineHeight: 16,
  },
  buy: { marginTop: 14, alignSelf: 'stretch', backgroundColor: '#FF5C93', borderRadius: 16, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 4, borderBottomColor: '#B8336A' },
  buyText: { color: '#fff', fontSize: 17, fontFamily: 'Nunito_900Black', textAlign: 'center' },
  buyHint: { color: UI.dim, fontSize: 11, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center', marginTop: 5 },
  note: { color: UI.dim, fontSize: 12, marginTop: 6, textAlign: 'center' },
  close: { color: UI.dim, fontSize: 15, fontFamily: 'Nunito_800ExtraBold' },
});
