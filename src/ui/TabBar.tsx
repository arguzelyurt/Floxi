// Alt sekme çubuğu: her sekmenin kendi rengi ve çizim ikonu var. Seçilen sekme zıplar,
// renkli bir baloncuğun içine oturur; üstünde renkli bir çizgi kayar. Bekleyen bir şey varsa ikon
// köşesinde kırmızı ışık atar.
import React, { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { UI } from '../game/palette';
import { Key, t } from '../i18n';
import { ICONS, IconName } from './icons';
import { Move } from './map/motion';
import { useAppSize } from './layout';

export type Tab = 'home' | 'daily' | 'market' | 'album' | 'settings';

const TABS: { key: Tab; icon: IconName; label: Key; color: string }[] = [
  { key: 'home', icon: 'tab-home', label: 'tab.home', color: '#FF5A5F' },
  { key: 'daily', icon: 'tab-daily', label: 'tab.daily', color: '#FFD23F' },
  { key: 'market', icon: 'tab-market', label: 'tab.market', color: '#FF9F1C' },
  { key: 'album', icon: 'tab-album', label: 'tab.album', color: '#9B5DE5' },
  { key: 'settings', icon: 'tab-settings', label: 'tab.settings', color: '#56CCF2' },
];

function TabIcon({ name, on, color }: { name: IconName; on: boolean; color: string }) {
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: on ? 1 : 0, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [on, a]);
  return (
    <View style={styles.iconWrap}>
      <Animated.View
        style={[
          styles.bubble,
          { backgroundColor: color, opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0, 0.28] }), transform: [{ scale: a }] },
        ]}
      />
      <Animated.View
        style={{
          transform: [
            { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) },
            { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.14] }) },
          ],
        }}
      >
        <Image source={ICONS[name]} style={{ width: 34, height: 34, opacity: on ? 1 : 0.72 }} />
      </Animated.View>
    </View>
  );
}

/** Alt sekme çubuğu. dots: sekmede bekleyen bir şey varsa (ör. bugünün Günlük Mozaik'i, bedava çark) */
export default function TabBar({ tab, onTab, dots }: { tab: Tab; onTab(t: Tab): void; dots: Partial<Record<Tab, boolean>> }) {
  const { width } = useAppSize();
  const i = Math.max(0, TABS.findIndex((x) => x.key === tab));
  const slide = useRef(new Animated.Value(i)).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: i, friction: 7, tension: 90, useNativeDriver: true }).start();
  }, [i, slide]);
  const cell = width / TABS.length;
  return (
    <View style={styles.bar}>
      {/* Renk şeridi: her sekmenin rengi */}
      <View style={styles.stripe}>
        {TABS.map((x) => (
          <View key={x.key} style={{ flex: 1, backgroundColor: x.color, opacity: 0.55 }} />
        ))}
      </View>
      <Animated.View
        style={[
          styles.marker,
          { width: cell * 0.5, left: cell * 0.25, backgroundColor: TABS[i].color, transform: [{ translateX: Animated.multiply(slide, cell) }] },
        ]}
      />
      {TABS.map((item) => {
        const on = item.key === tab;
        return (
          <Pressable key={item.key} onPress={() => onTab(item.key)} style={styles.item} hitSlop={4} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <View>
              <TabIcon name={item.icon} on={on} color={item.color} />
              {dots[item.key] && (
                <Move kind="pulse" ms={600} style={styles.dotWrap}>
                  <View style={styles.dot} />
                </Move>
              )}
            </View>
            <Text style={[styles.label, on && { color: item.color }]}>{t(item.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#13223A',
    paddingTop: 7,
    paddingBottom: 3,
  },
  stripe: { position: 'absolute', left: 0, right: 0, top: 0, height: 3, flexDirection: 'row' },
  marker: { position: 'absolute', top: 0, height: 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  item: { flex: 1, alignItems: 'center', gap: 1, minHeight: 50 },
  iconWrap: { width: 56, height: 40, alignItems: 'center', justifyContent: 'center' },
  bubble: { position: 'absolute', width: 50, height: 40, borderRadius: 20 },
  label: { color: UI.dim, fontSize: 11, fontWeight: '800' },
  dotWrap: { position: 'absolute', top: -1, right: 6 },
  dot: { width: 13, height: 13, borderRadius: 7, backgroundColor: UI.danger, borderWidth: 2, borderColor: '#13223A' },
});
