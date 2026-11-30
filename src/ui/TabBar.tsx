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

// color: seçili baloncuk, ink: seçili yazı (beyaz zeminde okunaklı koyu ton)
const TABS: { key: Tab; icon: IconName; label: Key; color: string; ink: string }[] = [
  { key: 'home', icon: 'tab-home', label: 'tab.home', color: '#FF4F7B', ink: '#E0335F' },
  { key: 'daily', icon: 'tab-daily', label: 'tab.daily', color: '#3F9BFF', ink: '#1F6FB8' },
  { key: 'market', icon: 'tab-market', label: 'tab.market', color: '#FFB020', ink: '#A86A00' },
  { key: 'album', icon: 'tab-album', label: 'tab.album', color: '#C25BFF', ink: '#8A2FC9' },
  { key: 'settings', icon: 'tab-settings', label: 'tab.settings', color: '#3DD6C6', ink: '#16857A' },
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
          { backgroundColor: color, opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0, 0.2] }), transform: [{ scale: a }] },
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
            <Text style={[styles.label, on && { color: item.ink }]}>{t(item.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingTop: 7,
    paddingBottom: 3,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#785AA0',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -3 },
    elevation: 10,
  },
  marker: { position: 'absolute', top: 0, height: 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, opacity: 0 },
  item: { flex: 1, alignItems: 'center', gap: 1, minHeight: 50 },
  iconWrap: { width: 56, height: 40, alignItems: 'center', justifyContent: 'center' },
  bubble: { position: 'absolute', width: 50, height: 40, borderRadius: 20 },
  label: { color: '#8C86AA', fontSize: 11, fontFamily: 'Nunito_800ExtraBold' },
  dotWrap: { position: 'absolute', top: -1, right: 6 },
  dot: { width: 13, height: 13, borderRadius: 7, backgroundColor: UI.danger, borderWidth: 2, borderColor: '#FFFFFF' },
});
