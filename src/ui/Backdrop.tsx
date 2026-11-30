// Açık temanın zemini: gök mavisi → krem → açık pembe yumuşak geçiş.
// İsteğe bağlı olarak arkadan yukarı doğru yavaşça yükselen renkli parçacıklar (ana sayfa).
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, UI } from '../game/palette';
import { useReduceMotion } from './map/motion';

export function Backdrop({ colors }: { colors?: readonly [string, string, ...string[]] }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={colors ?? [UI.sky, UI.bg, UI.blush]}
      locations={colors ? undefined : [0, 0.55, 1]}
      style={StyleSheet.absoluteFill}
    />
  );
}

const DRIFT = [
  { x: 0.08, s: 12, c: COLORS[0], ms: 9000, d: 0, r: 3 },
  { x: 0.3, s: 10, c: COLORS[2], ms: 11000, d: 2000, r: 3 },
  { x: 0.62, s: 14, c: COLORS[4], ms: 10000, d: 4000, r: 4 },
  { x: 0.86, s: 10, c: COLORS[6], ms: 12000, d: 1000, r: 3 },
  { x: 0.5, s: 9, c: COLORS[7], ms: 8000, d: 5000, r: 5 },
  { x: 0.2, s: 8, c: COLORS[3], ms: 13000, d: 6500, r: 2 },
];

/** Arkadan yükselen parçacıklar (dokunmayı engellemez; "Hareketi azalt" açıksa yok) */
export function Drift() {
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const vals = useRef(DRIFT.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (reduce) return;
    const loops = vals.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(DRIFT[i].d),
          Animated.timing(v, { toValue: 1, duration: DRIFT[i].ms, easing: Easing.linear, useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [reduce, vals]);
  const items = useMemo(() => DRIFT.map((p, i) => ({ ...p, v: vals[i] })), [vals]);
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: p.x * width,
            top: height + 20,
            width: p.s,
            height: p.s,
            borderRadius: p.r,
            backgroundColor: p.c,
            opacity: 0.7,
            transform: [
              { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, -height - 60] }) },
              { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '320deg'] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
