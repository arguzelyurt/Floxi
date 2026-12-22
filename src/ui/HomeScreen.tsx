// Ana sayfa: hareketli logo (harfler dalga gibi zıplar, etrafındaki rayda flox'lar döner),
// üstte can ve üç para, vitrin, nefes alan "Oyna" düğmesi, harita, Şans Çarkı, Günlük Mozaik,
// koleksiyon ve görevler. "Hareketi azalt" açıksa süs hareketleri durur.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { freeSpinReady } from '../core/chests';
import { streakAlive } from '../core/daily';
import { isHardLevel } from '../core/generator';
import { msToNextLife } from '../core/lives';
import { MissionState } from '../core/missions';
import { Currency } from '../core/prices';
import { localDay } from '../core/time';
import { coinX2Active, livesNow } from '../game/economy';
import { UI } from '../game/palette';
import { albumEntries, showcaseEntries } from '../game/album';
import { starterOfferActive } from '../game/purchases';
import { PRODUCTS } from '../core/monetization';
import { canSell } from '../services/iap';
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
import { PedestalDeco } from './skinfx';
import { PiggyCard, PIGGY_TEASER_LEVEL } from './PiggyBank';
import { ICONS } from './icons';
import { Beads } from './map/Beads';
import { Move, useReduceMotion } from './map/motion';
import { fmtMs, LivesPill, MoneyBar, useNow } from './money';
import { useAppSize } from './layout';
import { LinearGradient } from 'expo-linear-gradient';
import { Drift } from './Backdrop';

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
  onPiggy(): void;
}

const LOGO_COLORS = ['#E64545', '#F5882C', '#36BC54', '#2143CA', '#CC6CF2'];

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
    // translateY: Baloo'da harfler satır kutusunun biraz üstünde durur; görsel olarak ortalar
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', transform: [{ translateY: size * 0.073 }] }} accessibilityRole="header" accessibilityLabel="Floxi">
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
                fontFamily: 'Baloo2_800ExtraBold',
                lineHeight: Math.round(size * 1.6), // fontun doğal yüksekliği: i'nin noktası kesilmez
                color: LOGO_COLORS[i % LOGO_COLORS.length],
                textShadowColor: 'rgba(42,37,80,0.18)',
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
  const inset = 10;
  const r = 18;
  const iw = w - inset * 2;
  const ih = h - inset * 2 - 6;
  const pts = useMemo(
    () =>
      [
        { x: r, y: 0 },
        { x: iw - r, y: 0 },
        { x: iw, y: r },
        { x: iw, y: ih - r },
        { x: iw - r, y: ih },
        { x: r, y: ih },
        { x: 0, y: ih - r },
        { x: 0, y: r },
        { x: r, y: 0 },
      ].map((q) => ({ x: q.x + inset, y: q.y + inset })),
    [iw, ih],
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      <View style={{ position: 'absolute', left: inset, top: inset, width: iw, height: ih, borderRadius: r, borderWidth: 3, borderColor: UI.railEdge, borderStyle: 'dashed' }} />
      <Beads pts={pts} count={4} ms={8000} size={15} off={still} colors={LOGO_COLORS} />
    </View>
  );
}

export default function HomeScreen(p: Props) {
  const { progress, todayKey } = p;
  const { width } = useAppSize();
  const still = useReduceMotion();
  const now = useNow();
  const n = progress.level;
  const dailyDone = progress.daily.lastDoneKey === todayKey;
  const streak = streakAlive(progress.daily.lastDoneKey, todayKey) ? progress.daily.streak : 0;
  const album = albumEntries(progress);
  const next = album.find((a) => !a.done);
  const starter = starterOfferActive(progress, now) && canSell(PRODUCTS.starter.id);
  const shown = showcaseEntries(progress);
  const pd = pedestalFor(progress.cosmetics.pedestal);
  const map = mapForLevel(n);
  const mp = mapProgress(map, n);
  const lives = livesNow(progress, now);
  const wheelFree = freeSpinReady(progress.wheelDay, localDay(now));
  const x2 = coinX2Active(progress, now);
  const m = p.missions;
  const missionsDone = m.claimed.filter(Boolean).length;
  const readyCount =
    m.missions.filter((_, i) => canClaimMission(m, i)).length + (canClaimChest(m) ? 1 : 0) + p.weekly.missions.filter((_, i) => p.weekly.progress[i] >= p.weekly.missions[i].target && !p.weekly.claimed[i]).length;
  const missionReady = readyCount > 0 || weeklyReady(p.weekly);

  const logoW = width - 32;

  return (
    <View style={{ flex: 1 }}>
      <Drift />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={styles.top}>
          <LivesPill lives={progress.lives} infiniteUntil={progress.boosts.infiniteLivesUntil} onPress={p.onLives} small />
          <MoneyBar money={progress} small onPress={p.onMoney} />
        </View>

        {/* Logo kartı: harfler sırayla zıplar, kesikli rayda flox'lar döner */}
        <View style={styles.logoCard}>
          <LogoRail w={logoW} h={LOGO_H} still={still} />
          <AnimatedLogo size={54} still={still} />
        </View>

        {shown.length > 0 && (
          <Pressable onPress={p.onAlbum} style={styles.showcase}>
            {shown.map((e, i) => (
              <Move key={e.pic.key} kind="bob" ms={2400} phase={i * 0.33} amp={4} off={still}>
                <View style={[styles.showItem, { backgroundColor: pd.bg, borderColor: pd.border, borderBottomColor: pd.base }]}>
                  <PixelArt pic={e.pic} size={48} />
                  <PedestalDeco glyph={pd.glyph} color={pd.glyphColor} size={60} />
                </View>
              </Move>
            ))}
          </Pressable>
        )}

        <Move kind="pulse" ms={1800} off={still || lives === 0} style={{ marginTop: 12 }}>
          <Pressable
            onPress={lives > 0 ? p.onPlay : p.onLives}
            style={({ pressed }) => [styles.play, pressed && { transform: [{ scale: 0.98 }] }]}
            accessibilityRole="button"
          >
            <LinearGradient
              colors={lives > 0 ? ['#FF7A45', '#FF4F9A'] : ['#B8B1CE', '#A49BC1']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            {lives > 0 && <Shine still={still} />}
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
                <Image source={ICONS.heart} style={{ width: 28, height: 28 }} />
                <Text style={[styles.playText, { fontSize: 19 }]}>
                  {t('home.noLives')} · {fmtMs(msToNextLife(progress.lives, now))}
                </Text>
              </>
            )}
          </Pressable>
        </Move>

        <View style={{ marginTop: 12 }}>
          <MapEntry level={n} onPress={p.onMaps} />
        </View>

        <View style={styles.cards}>
          <Pressable style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]} onPress={p.onMissions} accessibilityRole="button">
            <Wiggle on={missionReady && !still}>
              <View style={[styles.tileBox, { backgroundColor: '#E9D0DD' }]}>
                <Image source={ICONS.missions} style={styles.tileImg} />
              </View>
            </Wiggle>
            <Text style={styles.tileTitle} numberOfLines={1}>
              {t('home.missions')}
            </Text>
            <Text style={styles.tileSub}>
              {missionsDone}/{p.missions.missions.length}
            </Text>
            {missionReady && (
              <Move kind="pulse" ms={600} off={still} style={styles.alert}>
                <Text style={styles.alertText}>{readyCount}</Text>
              </Move>
            )}
          </Pressable>
          <Pressable style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]} onPress={p.onWheel} accessibilityRole="button">
            <WheelIcon fast={wheelFree} still={still} />
            <Text style={styles.tileTitle} numberOfLines={1}>
              {t('home.wheel')}
            </Text>
            {wheelFree ? <Text style={[styles.tileSub, { color: '#1E8A48' }]}>{t('home.wheelFree')}</Text> : <Text style={styles.tileSub}> </Text>}
          </Pressable>
          <Pressable style={({ pressed }) => [styles.tile, dailyDone && { opacity: 0.8 }, pressed && styles.tilePressed]} onPress={p.onDaily} accessibilityRole="button">
            <Move kind="bob" ms={1400} amp={4} off={still || dailyDone}>
              <View style={[styles.tileBox, { backgroundColor: '#D0DDED' }]}>
                <Image source={ICONS['tab-daily']} style={styles.tileImg} />
              </View>
            </Move>
            <Text style={styles.tileTitle} numberOfLines={1}>
              {t('home.dailyShort')}
            </Text>
            <Text style={[styles.tileSub, { color: dailyDone ? '#1E8A48' : '#D8571F' }]}>{dailyDone ? '✓' : t('home.streakN', { n: streak })}</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]} onPress={p.onAlbum} accessibilityRole="button">
            <View style={[styles.tileBox, { backgroundColor: '#DBD2ED' }]}>
              <PixelArt pic={(next ?? album[album.length - 1]).pic} size={28} silhouette={!!next} />
            </View>
            <Text style={styles.tileTitle} numberOfLines={1}>
              {t('tab.album')}
            </Text>
            <Text style={styles.tileSub}>
              {album.filter((a) => a.done).length}/{album.length}
            </Text>
          </Pressable>
        </View>

        {progress.level >= PIGGY_TEASER_LEVEL && <PiggyCard piggy={progress.piggy} level={progress.level} onPress={p.onPiggy} />}

        {x2 && (
          <Card style={styles.x2}>
            <Image source={ICONS.x2} style={{ width: 30, height: 30 }} />
            <Text style={kit.cardTitle}>
              {t('home.x2On')} · {fmtMs(progress.boosts.coinX2Until - now)}
            </Text>
          </Card>
        )}

        {starter && (
          <Card style={styles.offer} onPress={p.onShop}>
            <Image source={ICONS.gem} style={{ width: 30, height: 30 }} />
            <Text style={kit.cardTitle}>{t('home.starterTitle')}</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

/** Oyna düğmesinin üstünden geçen parıltı */
function Shine({ still }: { still: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(1100),
      ]),
    );
    v.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  if (still) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: -10,
        bottom: -10,
        width: 40,
        backgroundColor: 'rgba(255,255,255,0.35)',
        transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-80, 420] }) }, { rotate: '20deg' }],
      }}
    />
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
    <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.Image
        source={ICONS.wheel}
        style={{ width: 40, height: 40, transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          width: 0,
          height: 0,
          borderLeftWidth: 4,
          borderRightWidth: 4,
          borderTopWidth: 8,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: '#FFFFFF',
          zIndex: 2,
        }}
      />
    </View>
  );
}

const LOGO_H = 116;

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 24 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, gap: 6 },
  logoCard: {
    marginTop: 12,
    height: LOGO_H,
    borderRadius: 26,
    backgroundColor: UI.panel,
    borderBottomWidth: 6,
    borderBottomColor: '#D6CDD8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  showcase: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 12 },
  showItem: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: UI.panel,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderBottomWidth: 5,
  },
  play: {
    height: 60,
    borderRadius: 20,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderBottomWidth: 5,
    borderBottomColor: '#D63A78',
  },
  playIcon: { color: '#FFFFFF', fontSize: 20, fontFamily: 'Nunito_900Black' },
  playText: { color: '#FFFFFF', fontSize: 25, fontFamily: 'Baloo2_800ExtraBold', marginTop: 3 },
  cards: { flexDirection: 'row', gap: 8, marginTop: 12 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderRadius: 18,
    backgroundColor: UI.panel,
    borderBottomWidth: 4,
    borderBottomColor: '#D1C7D8',
  },
  tilePressed: { transform: [{ scale: 0.96 }] },
  tileBox: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tileImg: { width: 30, height: 30 },
  tileIcon: { width: 42, height: 42 },
  tileTitle: { color: UI.text, fontSize: 12, fontFamily: 'Nunito_900Black', textAlign: 'center' },
  tileSub: { color: UI.dim, fontSize: 11, fontFamily: 'Nunito_800ExtraBold' },
  alert: { position: 'absolute', top: -6, right: -3, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: '#FF3D5A', borderWidth: 2, borderColor: '#E9E4F0', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  alertText: { color: '#FFFFFF', fontSize: 12, fontFamily: 'Nunito_900Black' },
  x2: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, borderWidth: 2, borderColor: '#FF7A1A' },
  offer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, borderWidth: 2, borderColor: UI.gold },
});
