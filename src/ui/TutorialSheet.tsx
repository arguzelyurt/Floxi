import React, { useEffect } from 'react';
import { BackHandler, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { FONT, UI } from '../game/palette';
import { t } from '../i18n';
import { ICONS, IconName } from './icons';
import { buzz, play } from '../services/sound';

export type GuideKind = 'welcome' | 'game' | 'market' | 'maps' | 'daily';

interface GuideStep {
  icon: IconName;
  text: string;
}

const GUIDE_DATA: Record<
  GuideKind,
  { hero: IconName; titleKey: string; subKey: string; steps: { icon: IconName; key: string }[] }
> = {
  welcome: {
    hero: 'flox',
    titleKey: 'guide.welcome.title',
    subKey: 'guide.welcome.sub',
    steps: [
      { icon: 'pixels', key: 'guide.welcome.s1' },
      { icon: 'bolt', key: 'guide.welcome.s2' },
      { icon: 'flag', key: 'guide.welcome.s3' },
    ],
  },
  game: {
    hero: 'pixels',
    titleKey: 'guide.game.title',
    subKey: 'guide.game.sub',
    steps: [
      { icon: 'flox', key: 'guide.game.s1' },
      { icon: 'spark', key: 'guide.game.s2' },
      { icon: 'star', key: 'guide.game.s3' },
    ],
  },
  market: {
    hero: 'tab-market',
    titleKey: 'guide.market.title',
    subKey: 'guide.market.sub',
    steps: [
      { icon: 'coin', key: 'guide.market.s1' },
      { icon: 'cash', key: 'guide.market.s2' },
      { icon: 'gem', key: 'guide.market.s3' },
    ],
  },
  maps: {
    hero: 'flag',
    titleKey: 'guide.maps.title',
    subKey: 'guide.maps.sub',
    steps: [
      { icon: 'flag', key: 'guide.maps.s1' },
      { icon: 'chest-gold', key: 'guide.maps.s2' },
      { icon: 'tab-album', key: 'guide.maps.s3' },
    ],
  },
  daily: {
    hero: 'tab-daily',
    titleKey: 'guide.daily.title',
    subKey: 'guide.daily.sub',
    steps: [
      { icon: 'tab-daily', key: 'guide.daily.s1' },
      { icon: 'gem', key: 'guide.daily.s2' },
    ],
  },
};

export default function TutorialSheet({ kind, onClose }: { kind: GuideKind | null; onClose(): void }) {
  // Android geri tuşu rehberi kapatır
  useEffect(() => {
    if (!kind) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [kind, onClose]);

  if (!kind) return null;
  const cfg = GUIDE_DATA[kind];
  const steps: GuideStep[] = cfg.steps.map((s) => ({ icon: s.icon, text: t(s.key as never) }));

  const dismiss = () => {
    buzz('tap');
    play('tap', 0.7);
    onClose();
  };

  // Bilerek yerel <Modal> değil: iOS'ta reklam izni/takip penceresiyle aynı anda açılan Modal
  // görünmeden ekranı kilitleyebiliyor.
  return (
      <View style={styles.backdrop} accessibilityViewIsModal>
        <View style={styles.card}>
          <View style={styles.heroWrap}>
            <Image source={ICONS[cfg.hero]} style={styles.heroImg} />
          </View>
          <Text style={styles.title}>{t(cfg.titleKey as never)}</Text>
          <Text style={styles.sub}>{t(cfg.subKey as never)}</Text>

          <View style={styles.steps}>
            {steps.map((s, i) => (
              <View key={i} style={styles.step}>
                <View style={styles.stepIconWrap}>
                  <Image source={ICONS[s.icon]} style={styles.stepIcon} />
                </View>
                <Text style={styles.stepText}>{s.text}</Text>
              </View>
            ))}
          </View>

          <Pressable
            onPress={dismiss}
            accessibilityRole="button"
            style={({ pressed }) => [styles.btn, pressed && { transform: [{ scale: 0.97 }] }]}
          >
            <Text style={styles.btnText}>{t('guide.ok')}</Text>
          </Pressable>
        </View>
      </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 90,
    elevation: 90,
    backgroundColor: 'rgba(42,37,80,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: UI.panel,
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: UI.railEdge,
    borderBottomWidth: 6,
    borderBottomColor: UI.shadow,
  },
  heroWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: UI.bg2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  heroImg: { width: 46, height: 46 },
  title: {
    color: UI.text,
    fontSize: 23,
    fontFamily: FONT.title,
    textAlign: 'center',
  },
  sub: {
    color: UI.dim,
    fontSize: 13,
    fontFamily: FONT.bold,
    textAlign: 'center',
    marginTop: 2,
  },
  steps: {
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 16,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: UI.bg,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: UI.panelHi,
  },
  stepIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: UI.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIcon: { width: 24, height: 24 },
  stepText: {
    flex: 1,
    color: UI.text,
    fontSize: 13,
    fontFamily: FONT.bold,
    lineHeight: 18,
  },
  btn: {
    marginTop: 18,
    alignSelf: 'stretch',
    backgroundColor: UI.green,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: '#238243',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONT.black,
  },
});
