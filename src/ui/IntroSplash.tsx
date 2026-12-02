import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONT, UI } from '../game/palette';
import { useReduceMotion } from './map/motion';
import { play, popSound } from '../services/sound';

const LETTERS = 'Floxi'.split('');
const LETTER_COLS = [COLORS[0], COLORS[1], COLORS[3], COLORS[5], COLORS[6]];
const MINI_PIXELS = [COLORS[7], COLORS[4], COLORS[2], COLORS[6]];

export default function IntroSplash({ onDone }: { onDone(): void }) {
  const reduce = useReduceMotion();
  const doneRef = useRef(false);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  const cardScale = useRef(new Animated.Value(0.65)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const orbL = useRef(new Animated.Value(0)).current;
  const orbR = useRef(new Animated.Value(0)).current;
  const popAnim = useRef(new Animated.Value(0)).current;
  const letters = useRef(LETTERS.map(() => new Animated.Value(0))).current;
  const fadeOut = useRef(new Animated.Value(1)).current;
  const scaleOut = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduce) {
      const t = setTimeout(() => {
        Animated.timing(fadeOut, { toValue: 0, duration: 280, useNativeDriver: true }).start(finish);
      }, 450);
      return () => clearTimeout(t);
    }

    const s1 = setTimeout(() => popSound(2, 0.55), 480);
    const s2 = setTimeout(() => popSound(5, 0.6), 720);
    const s3 = setTimeout(() => play('chime', 0.55), 1020);

    Animated.sequence([
      // 1. Mini tahta ve ray kartı gelir
      Animated.parallel([
        Animated.timing(cardOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.spring(cardScale, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      ]),
      // 2. İki renkli flox topu raydan süzülüp mozaği patlatır
      Animated.parallel([
        Animated.timing(orbL, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(orbR, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(180),
          Animated.timing(popAnim, { toValue: 1, duration: 480, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
      ]),
      // 3. Floxi harfleri sırayla zıplayarak yerleşir
      Animated.stagger(
        65,
        letters.map((v) =>
          Animated.spring(v, { toValue: 1, friction: 5, tension: 110, useNativeDriver: true }),
        ),
      ),
      Animated.delay(340),
      // 4. Yumuşak çıkış
      Animated.parallel([
        Animated.timing(fadeOut, { toValue: 0, duration: 360, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(scaleOut, { toValue: 1.07, duration: 360, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start(finish);

    return () => {
      clearTimeout(s1);
      clearTimeout(s2);
      clearTimeout(s3);
    };
  }, [reduce]);

  const ringScale = popAnim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.1] });
  const ringOpacity = popAnim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.85, 0] });
  const pixScale = popAnim.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [1, 1.24, 0.9, 1] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 99, opacity: fadeOut, transform: [{ scale: scaleOut }] }]}>
      <Pressable style={styles.wrap} onPress={finish}>
        <LinearGradient
          colors={[UI.sky, UI.bg, UI.blush]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Mini Ray & Patlayan Mozaik */}
        <Animated.View style={[styles.railCard, { opacity: cardOpacity, transform: [{ scale: cardScale }] }]}>
          {/* Şok dalgası halkası */}
          <Animated.View
            pointerEvents="none"
            style={[styles.ring, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]}
          />

          {/* 2x2 Pastel Mozaik */}
          <Animated.View style={[styles.board, { transform: [{ scale: pixScale }] }]}>
            {MINI_PIXELS.map((c, i) => (
              <View key={i} style={[styles.pixel, { backgroundColor: c }]}>
                <View style={styles.pixelGloss} />
              </View>
            ))}
          </Animated.View>

          {/* Soldan ve sağdan süzülen Flox topları */}
          <Animated.View
            style={[
              styles.orb,
              {
                backgroundColor: COLORS[7],
                left: 10,
                top: 10,
                transform: [
                  { translateX: orbL.interpolate({ inputRange: [0, 1], outputRange: [-40, 26] }) },
                  { translateY: orbL.interpolate({ inputRange: [0, 0.5, 1], outputRange: [28, -8, 0] }) },
                  { scale: orbL.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.15, 1] }) },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.orb,
              {
                backgroundColor: COLORS[2],
                right: 10,
                bottom: 10,
                transform: [
                  { translateX: orbR.interpolate({ inputRange: [0, 1], outputRange: [40, -26] }) },
                  { translateY: orbR.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-28, 8, 0] }) },
                  { scale: orbR.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.15, 1] }) },
                ],
              },
            ]}
          />
        </Animated.View>

        {/* Zıplayan Floxi Harfleri */}
        <View style={styles.logoRow}>
          {LETTERS.map((ch, i) => {
            const v = letters[i];
            return (
              <Animated.Text
                key={i}
                style={[
                  styles.letter,
                  {
                    color: LETTER_COLS[i],
                    opacity: v,
                    transform: [
                      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
                      { scale: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.5, 1.15, 1] }) },
                    ],
                  },
                ]}
              >
                {ch}
              </Animated.Text>
            );
          })}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  railCard: {
    width: 132,
    height: 132,
    borderRadius: 34,
    backgroundColor: UI.panel,
    borderWidth: 3,
    borderColor: UI.railEdge,
    borderBottomWidth: 7,
    borderBottomColor: UI.shadow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  board: {
    width: 68,
    height: 68,
    borderRadius: 16,
    backgroundColor: UI.bg2,
    padding: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pixel: {
    width: 26,
    height: 26,
    borderRadius: 7,
    overflow: 'hidden',
  },
  pixelGloss: {
    position: 'absolute',
    left: 2,
    right: 2,
    top: 2,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  ring: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: COLORS[4],
  },
  orb: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  letter: {
    fontSize: 54,
    fontFamily: FONT.title,
    letterSpacing: 1.5,
    textShadowColor: 'rgba(35,30,68,0.18)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 4,
  },
});
