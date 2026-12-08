// Temaların hareketli arka planı: oyun ekranında tahtanın arkasında, Market'te küçük önizlemede.
// Hepsi native driver ile döner; "Hareketi azalt" açıksa yalnız durgun zemin çizilir.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Theme } from '../game/skins';
import { useReduceMotion } from './map/motion';

export type SceneKind = 'drift' | 'clouds' | 'bubbles' | 'reef' | 'waves' | 'petals' | 'ferris' | 'snow' | 'sparkle' | 'embers' | 'fall' | 'rise' | 'twinkle';

function useLoops(n: number, ms: (i: number) => number, delay: (i: number) => number, on: boolean) {
  const vals = useRef(Array.from({ length: n }, () => new Animated.Value(0))).current;
  useEffect(() => {
    if (!on) return;
    const loops = vals.map((v, i) =>
      Animated.loop(Animated.sequence([Animated.delay(delay(i)), Animated.timing(v, { toValue: 1, duration: ms(i), easing: Easing.linear, useNativeDriver: true })])),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, vals]);
  return vals;
}

/** Sözde rastgele ama her seferinde aynı (render'lar arası titreşmesin) */
const R = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export default function ThemeScene({ theme, w, h, mini }: { theme: Theme; w: number; h: number; mini?: boolean }) {
  const reduce = useReduceMotion();
  const on = !reduce;
  const kind: SceneKind = theme.scene ?? 'drift';
  const k = mini ? 0.45 : 1; // önizlemede daha küçük parçalar
  const n = mini ? 5 : 12;
  const vals = useLoops(n, (i) => (kind === 'ferris' ? 9000 : 5000 + R(i, 1) * 6000) * (mini ? 0.7 : 1), (i) => R(i, 2) * 4000, on);
  const spin = useLoops(1, () => 9000, () => 0, on && kind === 'ferris')[0];
  const parts = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: R(i, 3) * w, y: R(i, 4) * h, s: (6 + R(i, 5) * 10) * k, c: theme.particles?.[i % (theme.particles?.length ?? 1)] ?? '#FFFFFF' })), [n, w, h, k, theme.particles]);

  const sky = theme.sky ?? [theme.bg, theme.bg];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient colors={sky as [string, string, ...string[]]} style={StyleSheet.absoluteFill} />
      {theme.orb && (
        <View style={{ position: 'absolute', right: w * 0.07, top: h * 0.07, width: 120 * k, height: 120 * k, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: 120 * k, height: 120 * k, borderRadius: 120, backgroundColor: theme.orb, opacity: 0.35 }} />
          <View style={{ width: 74 * k, height: 74 * k, borderRadius: 74, backgroundColor: theme.orb }} />
        </View>
      )}
      {on &&
        parts.map((p, i) => {
          const v = vals[i];
          switch (kind) {
            case 'fall':
            case 'rise':
            case 'twinkle': {
              const size = p.s * 1.7;
              const move =
                kind === 'twinkle'
                  ? [{ scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.5, 1.25, 0.5] }) }]
                  : [
                      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, (kind === 'fall' ? 1 : -1) * (h + 60)] }) },
                      { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (i % 2 ? 18 : -18) * k, 0] }) },
                    ];
              return (
                <Animated.Text
                  key={i}
                  allowFontScaling={false}
                  style={{
                    position: 'absolute',
                    left: p.x,
                    top: kind === 'twinkle' ? p.y : kind === 'fall' ? -30 : h,
                    fontSize: size,
                    color: p.c,
                    opacity: kind === 'twinkle' ? v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 1, 0.2] }) : 0.85,
                    transform: move,
                  }}
                >
                  {theme.glyph}
                </Animated.Text>
              );
            }
            case 'clouds': {
              const cw = (50 + R(i, 6) * 60) * k;
              return (
                <Animated.View
                  key={i}
                  style={{
                    position: 'absolute',
                    top: p.y * 0.9,
                    left: -cw,
                    width: cw,
                    height: cw * 0.38,
                    borderRadius: cw,
                    backgroundColor: '#E9E4F0',
                    opacity: 0.75,
                    transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, w + cw * 2] }) }],
                  }}
                />
              );
            }
            case 'bubbles':
            case 'reef':
            case 'embers':
            case 'drift':
              return (
                <Animated.View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: p.x,
                    top: h,
                    width: p.s,
                    height: p.s,
                    borderRadius: kind === 'drift' ? p.s * 0.25 : p.s,
                    borderWidth: kind === 'bubbles' || kind === 'reef' ? Math.max(1, 2 * k) : 0,
                    borderColor: '#FFFFFF',
                    backgroundColor: kind === 'bubbles' || kind === 'reef' ? 'rgba(255,255,255,0.18)' : p.c,
                    opacity: kind === 'embers' ? 0.8 : 0.65,
                    transform: [
                      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -h - 30] }) },
                      { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (i % 2 ? 10 : -10) * k, 0] }) },
                      { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', kind === 'drift' ? '300deg' : '0deg'] }) },
                    ],
                  }}
                />
              );
            case 'petals':
            case 'snow':
              return (
                <Animated.View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: p.x,
                    top: -20,
                    width: p.s * (kind === 'snow' ? 0.7 : 1),
                    height: p.s * 0.7,
                    borderRadius: kind === 'snow' ? p.s : 0,
                    borderTopLeftRadius: p.s,
                    borderBottomRightRadius: p.s,
                    backgroundColor: p.c,
                    opacity: 0.85,
                    transform: [
                      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, h + 40] }) },
                      { translateX: v.interpolate({ inputRange: [0, 0.33, 0.66, 1], outputRange: [0, 16 * k, -12 * k, 0] }) },
                      { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', i % 2 ? '360deg' : '-300deg'] }) },
                    ],
                  }}
                />
              );
            case 'sparkle':
            case 'ferris':
              return (
                <Animated.View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: p.x,
                    top: p.y,
                    width: p.s * 0.7,
                    height: p.s * 0.7,
                    borderRadius: p.s,
                    backgroundColor: p.c,
                    opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, 1, 0.15] }),
                    transform: [{ scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.2, 0.6] }) }],
                  }}
                />
              );
            case 'waves':
              return null;
          }
          return null;
        })}
      {kind === 'reef' && on && <Fish v={vals[0]} w={w} y={h * 0.78} k={k} />}
      {kind === 'reef' && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 26 * k, backgroundColor: '#FFC69A', borderTopLeftRadius: 30, borderTopRightRadius: 30 }} />}
      {kind === 'waves' && <Waves vals={vals} w={w} h={h} k={k} on={on} />}
      {kind === 'ferris' && <Ferris spin={spin} w={w} h={h} k={k} on={on} />}
    </View>
  );
}

function Fish({ v, w, y, k }: { v: Animated.Value; w: number; y: number; k: number }) {
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: y,
        left: 0,
        width: 30 * k,
        height: 16 * k,
        borderRadius: 16 * k,
        backgroundColor: '#FF8A3D',
        transform: [{ translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-30 * k, w + 10, -30 * k] }) }, { scaleX: v.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, -1, -1] }) }],
      }}
    >
      <View style={{ position: 'absolute', left: -8 * k, top: 3 * k, width: 0, height: 0, borderTopWidth: 5 * k, borderBottomWidth: 5 * k, borderRightWidth: 9 * k, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: '#FF8A3D' }} />
      <View style={{ position: 'absolute', right: 6 * k, top: 4 * k, width: 4 * k, height: 4 * k, borderRadius: 4, backgroundColor: '#2A2550' }} />
    </Animated.View>
  );
}

function Waves({ vals, w, h, k, on }: { vals: Animated.Value[]; w: number; h: number; k: number; on: boolean }) {
  const band = 80 * k;
  const stripes = (color: string, color2: string) =>
    Array.from({ length: Math.ceil(w / band) + 3 }, (_, i) => <View key={i} style={{ width: band / 2, height: '100%', backgroundColor: i % 2 ? color : color2 }} />);
  const move = (v: Animated.Value) => (on ? [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -band] }) }] : []);
  return (
    <>
      <Animated.View
        style={{
          position: 'absolute',
          right: w * 0.12,
          top: h * 0.06,
          width: 54 * k,
          height: 54 * k,
          borderRadius: 54,
          backgroundColor: '#FFE36A',
          transform: on ? [{ translateY: vals[1].interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -6 * k, 0] }) }] : [],
        }}
      />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 30 * k, backgroundColor: '#E9D09C' }} />
      <Animated.View style={{ position: 'absolute', left: -band, bottom: 26 * k, height: 16 * k, flexDirection: 'row', borderRadius: 8, overflow: 'hidden', transform: move(vals[0]) }}>
        {stripes('#57C7F0', '#7FD8F7')}
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: -band, bottom: 40 * k, height: 10 * k, flexDirection: 'row', opacity: 0.7, transform: move(vals[2]) }}>
        {stripes('#8FE0FA', '#B5ECFC')}
      </Animated.View>
    </>
  );
}

function Ferris({ spin, w, h, k, on }: { spin: Animated.Value; w: number; h: number; k: number; on: boolean }) {
  const d = Math.min(w, h) * (k < 1 ? 0.6 : 0.34);
  const cars = ['#FF5A5F', '#3FD3F2', '#FFD23D', '#2CC66E', '#C25BFF', '#FF8FC7'];
  return (
    <View style={{ position: 'absolute', left: k < 1 ? w / 2 - d / 2 : w - d * 0.8, top: k < 1 ? h * 0.08 : h * 0.5, width: d, height: d }}>
      <Animated.View
        style={{
          width: d,
          height: d,
          borderRadius: d,
          borderWidth: Math.max(2, 4 * k),
          borderColor: '#FFFFFF',
          opacity: 0.85,
          transform: on ? [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] : [],
        }}
      >
        {cars.map((c, i) => {
          const a = (i / cars.length) * Math.PI * 2;
          const s = 12 * k + 4;
          return <View key={i} style={{ position: 'absolute', left: d / 2 + Math.cos(a) * (d / 2) - s / 2 - 2, top: d / 2 + Math.sin(a) * (d / 2) - s / 2 - 2, width: s, height: s, borderRadius: 3, backgroundColor: c }} />;
        })}
      </Animated.View>
    </View>
  );
}
