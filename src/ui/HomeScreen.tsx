// Ana sayfa: hareketli logo (harfler dalga gibi zıplar, etrafındaki rayda flox'lar döner),
// üstte can ve üç para, vitrin, nefes alan "Oyna" düğmesi, harita, Şans Çarkı, Günlük Mozaik,
// koleksiyon ve görevler. "Hareketi azalt" açıksa süs hareketleri durur.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { freeSpinReady } from '../core/chests';
import { streakAlive } from '../core/daily';
import { isHardLevel } from '../core/generator';
import { msToNextLife } from '../core/lives';
import { MissionState } from '../core/missions';
import { Currency } from '../core/prices';
import { localDay } from '../core/time';
import { coinX2Active, livesNow } from '../game/economy';
import { COLORS, UI } from '../game/palette';
import { albumEntries, showcaseEntries } from '../game/album';
import { starterOfferActive } from '../game/purchases';
import { Progress } from '../game/storage';
import { t } from '../i18n';
import { mapForLevel, mapProgress } from '../core/maps';
import { mapName } from './MapsScreen';
import { pedestalFor } from '../game/skins';
import { Card, kit } from './kit';
import { canClaimChest, canClaimMission } from '../core/missions';
import { WeeklyState, weeklyReady } from '../core/weekly';
import MapEntry from './map/MapEntry';
import { Wiggle } from './MissionsPanel';
import PixelArt from './PixelArt';
import { ICONS } from './icons';
import { Beads } from './map/Beads';
import { Move, useReduceMotion } from './map/motion';
import { fmtMs, LivesPill, MoneyBar, useNow } from './money';

interface Props {
  progress: Progress;
  todayKey: string;
  onPlay(): void;
  onDaily(): void;
  onAlbum(): void;
  onMaps(): void;
  onShop(): void;
  onMoney(kind: Currency): void;
  onLives(): void;
  onWheel(): void;
  missions: MissionState;
  weekly: WeeklyState;
  onMissions(): void;
}

const LOGO_COLORS = [COLORS[0], COLORS[2], COLORS[3], COLORS[5], COLORS[7]];

/** "Floxi": her harf dalganın farklı anında zıplar ve hafifçe sallanır */
export function AnimatedLogo({ size = 56, still }: { size?: number; still?: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  const letters = 'Floxi'.split('');
  const pts = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }} accessibilityRole="header" accessibilityLabel="Floxi">
      {letters.map((ch, i) => {
        const ph = i / letters.length;
        const y = v.interpolate({
          inputRange: pts,
          outputRange: pts.map((p) => {
            const d = (((p - ph) % 1) + 1) % 1;
            return d < 0.25 ? -Math.sin((d / 0.25) * Math.PI) * size * 0.2 : 0;
          }),
        });
        const rot = v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [`${(i % 2 ? -1 : 1) * 4}deg`, `${(i % 2 ? 1 : -1) * 4}deg`, `${(i % 2 ? -1 : 1) * 4}deg`] });
        return (
          <Animated.View key={i} style={{ transform: [{ translateY: still ? 0 : y }, { rotate: still ? '0deg' : rot }] }}>
            <Text
              style={{
                fontSize: size,
                fontWeight: '900',
                color: LOGO_COLORS[i % LOGO_COLORS.length],
                textShadowColor: 'rgba(0,0,0,0.45)',
                textShadowOffset: { width: 0, height: size * 0.06 },
                textShadowRadius: size * 0.06,
                letterSpacing: 1,
              }}
            >
              {ch}
            </Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Logonun etrafındaki ray: oyundaki gibi flox'lar tahtanın çevresinde döner */
function LogoRail({ w, h, still }: { w: number; h: number; still: boolean }) {
  const r = 18;
  const pts = useMemo(
    () => [
      { x: r, y: 0 },
      { x: w - r, y: 0 },
      { x: w, y: r },
      { x: w, y: h - r },
      { x: w - r, y: h },
      { x: r, y: h },
      { x: 0, y: h - r },
      { x: 0, y: r },
      { x: r, y: 0 },
    ],
    [w, h],
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      <View style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: r, borderWidth: 8, borderColor: UI.rail }} />
      <View style={{ position: 'absolute', left: 3, top: 3, width: w - 6, height: h - 6, borderRadius: r - 3, borderWidth: 1.5, borderColor: UI.railEdge, borderStyle: 'dashed' }} />
      <Beads pts={pts} count={5} ms={7000} size={13} off={still} colors={LOGO_COLORS} />
    </View>
  );
}

export default function HomeScreen(p: Props) {
  const { progress, todayKey } = p;
  const { width } = useWindowDimensions();
  const still = useReduceMotion();
  const now = useNow();
  const n = progress.level;
  const dailyDone = progress.daily.lastDoneKey === todayKey;
  const streak = streakAlive(progress.daily.lastDoneKey, todayKey) ? progress.daily.streak : 0;
  const album = albumEntries(progress);
  const next = album.find((a) => !a.done);
  const starter = starterOfferActive(progress, now);
  const shown = showcaseEntries(progress);
  const pd = pedestalFor(progress.cosmetics.pedestal);
  const map = mapForLevel(n);
  const mp = mapProgress(map, n);
  const lives = livesNow(progress, now);
  const wheelFree = freeSpinReady(progress.wheelDay, localDay(now));
  const x2 = coinX2Active(progress, now);
  const railW = Math.min(300, width - 60);
  const m = p.missions;
  const missionsDone = m.claimed.filter(Boolean).length;
  const readyCount =
    m.missions.filter((_, i) => canClaimMission(m, i)).length + (canClaimChest(m) ? 1 : 0) + p.weekly.missions.filter((_, i) => p.weekly.progress[i] >= p.weekly.missions[i].target && !p.weekly.claimed[i]).length;
  const missionReady = readyCount > 0 || weeklyReady(p.weekly);

  // Arka planda süzülen renkli pikseller
  const sparks = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({ x: (i * 67) % (width - 20), y: 60 + ((i * 131) % 520), c: COLORS[i % 8], d: (i % 7) / 7, s: 5 + (i % 3) * 2 })),
    [width],
  );

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
      {sparks.map((s, i) => (
        <Move key={i} kind="twinkle" ms={2600} phase={s.d} off={still} style={{ position: 'absolute', left: s.x, top: s.y }}>
          <View style={{ width: s.s, height: s.s, borderRadius: 2, backgroundColor: s.c, opacity: 0.5 }} />
        </Move>
      ))}

      <View style={styles.top}>
        <LivesPill lives={progress.lives} infiniteUntil={progress.boosts.infiniteLivesUntil} onPress={p.onLives} small />
        <MoneyBar money={progress} small onPress={p.onMoney} />
      </View>

      <View style={[styles.logoWrap, { width: railW, height: 120 }]}>
        <LogoRail w={railW} h={120} still={still} />
        <AnimatedLogo size={54} still={still} />
      </View>

      {shown.length > 0 && (
        <Pressable onPress={p.onAlbum} style={styles.showcase}>
          {shown.map((e, i) => (
            <Move key={e.pic.key} kind="bob" ms={2400} phase={i * 0.33} amp={5} off={still}>
              <View style={[styles.showItem, { backgroundColor: pd.bg, borderColor: pd.border, borderBottomColor: pd.base }]}>
                <PixelArt pic={e.pic} size={72} />
              </View>
            </Move>
          ))}
        </Pressable>
      )}

      <Move kind="pulse" ms={1800} off={still || lives === 0}>
        <Pressable
          onPress={lives > 0 ? p.onPlay : p.onLives}
          style={({ pressed }) => [styles.play, lives === 0 && { backgroundColor: UI.panelHi }, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
        >
          {lives > 0 ? (
            <>
              <Text style={styles.playIcon}>▶</Text>
              <Text style={styles.playText}>
                {t('common.level', { n })}
                {isHardLevel(n) ? t('common.hardSuffix') : ''}
              </Text>
            </>
          ) : (
            <>
              <Image source={ICONS.heart} style={{ width: 34, height: 34 }} />
              <Text style={[styles.playText, { color: UI.text, fontSize: 22 }]}>
                {t('home.noLives')} · {fmtMs(msToNextLife(progress.lives, now))}
              </Text>
            </>
          )}
        </Pressable>
      </Move>

      <View style={{ marginTop: 16 }}>
        <MapEntry level={n} onPress={p.onMaps} />
      </View>

      <View style={styles.cards}>
        <Card style={missionReady ? { ...styles.third, ...styles.ready } : styles.third} onPress={p.onMissions}>
          <Wiggle on={missionReady && !still}>
            <Image source={ICONS.missions} style={styles.tileIcon} />
          </Wiggle>
          <Text style={styles.tileTitle} numberOfLines={1}>
            {t('home.missions')}
          </Text>
          <Text style={styles.count}>
            {missionsDone}/{p.missions.missions.length}
          </Text>
          {missionReady && (
            <Move kind="pulse" ms={600} off={still} style={styles.alert}>
              <Text style={styles.alertText}>{readyCount}</Text>
            </Move>
          )}
        </Card>
        <Card style={styles.third} onPress={p.onWheel}>
          <WheelIcon fast={wheelFree} still={still} />
          <Text style={styles.tileTitle} numberOfLines={1}>
            {t('home.wheel')}
          </Text>
          {wheelFree && (
            <Move kind="pulse" ms={600} off={still} style={styles.badge}>
              <Text style={styles.badgeText}>{t('home.wheelFree')}</Text>
            </Move>
          )}
        </Card>
        <Card style={dailyDone ? { ...styles.third, opacity: 0.75 } : styles.third} onPress={p.onDaily}>
          <Move kind="bob" ms={1400} amp={4} off={still || dailyDone}>
            <Image source={ICONS['tab-daily']} style={styles.tileIcon} />
          </Move>
          <Text style={styles.tileTitle} numberOfLines={2}>
            {t('home.dailyTitle')}
          </Text>
          <Text style={styles.streak}>{dailyDone ? '✓' : `🔥 ${streak}`}</Text>
        </Card>
        <Card style={styles.third} onPress={p.onAlbum}>
          <View style={{ height: 44, justifyContent: 'center' }}>
            <PixelArt pic={(next ?? album[album.length - 1]).pic} size={36} silhouette={!!next} />
          </View>
          <Text style={styles.tileTitle} numberOfLines={1}>
            {t('tab.album')}
          </Text>
          <Text style={styles.count}>
            {album.filter((a) => a.done).length}/{album.length}
          </Text>
        </Card>
      </View>

      {x2 && (
        <Card style={styles.x2}>
          <Image source={ICONS.x2} style={{ width: 32, height: 32 }} />
          <Text style={kit.cardTitle}>
            {t('home.x2On')} · {fmtMs(progress.boosts.coinX2Until - now)}
          </Text>
        </Card>
      )}


      {starter && (
        <Card style={styles.offer} onPress={p.onShop}>
          <Image source={ICONS.gem} style={{ width: 32, height: 32 }} />
          <Text style={kit.cardTitle}>{t('home.starterTitle')}</Text>
        </Card>
      )}
      {progress.level > 30 && progress.piggy >= 300 && (
        <Card style={{ marginTop: 12 }} onPress={p.onShop}>
          <Text style={kit.cardTitle}>{t('home.piggyTitle', { n: progress.piggy })}</Text>
        </Card>
      )}
    </ScrollView>
  );
}

/** Ana sayfadaki çark ikonu: hep yavaşça döner, bedava hak varken hızlı */
function WheelIcon({ fast, still }: { fast: boolean; still: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    v.setValue(0);
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: fast ? 2200 : 9000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, fast, still]);
  return (
    <Animated.Image
      source={ICONS.wheel}
      style={[styles.tileIcon, { transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, gap: 6 },
  logoWrap: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 22 },
  showcase: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 20 },
  showItem: {
    width: 92,
    height: 92,
    borderRadius: 18,
    backgroundColor: UI.panel,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderBottomWidth: 6,
  },
  play: {
    marginTop: 24,
    backgroundColor: UI.accent,
    borderRadius: 24,
    paddingVertical: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderBottomWidth: 6,
    borderBottomColor: '#2E95C0',
  },
  playIcon: { color: UI.bg, fontSize: 26, fontWeight: '900' },
  playText: { color: UI.bg, fontSize: 28, fontWeight: '900' },
  count: { color: UI.text, fontSize: 16, fontWeight: '900' },
  map: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16 },
  mapIcon: { fontSize: 34 },
  mapHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mapCount: { color: UI.gold, fontSize: 18, fontWeight: '900' },
  mapBar: { height: 10, borderRadius: 5, backgroundColor: UI.bg, overflow: 'hidden' },
  mapFill: { height: 10, borderRadius: 5, backgroundColor: UI.accent },
  cards: { flexDirection: 'row', gap: 8, marginTop: 12 },
  ready: { borderWidth: 2, borderColor: UI.gold },
  alert: { position: 'absolute', top: -8, right: -4, minWidth: 24, height: 24, borderRadius: 12, backgroundColor: UI.danger, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  alertText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  third: { flex: 1, minHeight: 112, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 4 },
  tileIcon: { width: 44, height: 44 },
  tileTitle: { color: UI.text, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  streak: { color: UI.gold, fontSize: 16, fontWeight: '900' },
  badge: { position: 'absolute', top: -8, right: -4, backgroundColor: UI.danger, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  x2: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, borderWidth: 2, borderColor: '#FF7A1A' },
  offer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, borderWidth: 2, borderColor: UI.gold },
});
