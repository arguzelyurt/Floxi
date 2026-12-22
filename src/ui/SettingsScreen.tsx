import React from 'react';
import { Alert, Modal, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import app from '../../app.json';
import { SUPPORT_EMAIL } from '../config';
import { applyBackup, makeBackupCode, readBackupCode } from '../core/backup';
import { UI } from '../game/palette';
import { FX_LEVELS, Progress, SPEEDS, speedName } from '../game/storage';
import { LangSetting, t } from '../i18n';
import { Btn, Card, kit, TabHeader } from './kit';
import PrivacySheet from './PrivacySheet';
import { gameCenterAvailable, showAchievements } from '../services/gameCenter';

interface Props {
  progress: Progress;
  update(fn: (p: Progress) => Progress): void;
  onShop(): void;
  onRestore(): void;
  privacyOptions: (() => void) | null;
}

export default function SettingsScreen({ progress, update, onShop, onRestore, privacyOptions }: Props) {
  const [pasteOpen, setPasteOpen] = React.useState(false);
  const [policyOpen, setPolicyOpen] = React.useState(false);
  const [pasted, setPasted] = React.useState('');
  const [bad, setBad] = React.useState(false);

  const shareCode = () => {
    Share.share({ message: `${t('backup.share')}\n\n${makeBackupCode(progress)}` }).catch(() => {});
  };
  const loadCode = () => {
    const data = readBackupCode(pasted);
    if (!data) return setBad(true);
    Alert.alert(
      t('backup.confirmTitle'),
      t('backup.confirmBody', {
        bl: data.level, bg: data.gems, bc: data.coins,
        cl: progress.level, cg: progress.gems, cc: progress.coins,
      }),
      [
        { text: t('backup.cancel'), style: 'cancel' },
        {
          text: t('backup.load'),
          onPress: () => {
            update((cur) => applyBackup(cur, data));
            setPasteOpen(false);
            setPasted('');
            setBad(false);
            Alert.alert(t('backup.done'));
          },
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <TabHeader title={t('settings.title')} coins={progress.coins} onCoins={onShop} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={kit.section}>{t('settings.game')}</Text>
        <Card style={{ gap: 16 }}>
          <View>
            <Text style={kit.cardTitle}>{t('settings.speed')}</Text>
            <View style={styles.segment}>
              {SPEEDS.map((sp) => (
                <Pressable
                  key={sp}
                  onPress={() => update((p) => ({ ...p, speed: sp }))}
                  style={[styles.segBtn, progress.speed === sp && styles.segOn]}
                >
                  <Text style={[styles.segText, progress.speed === sp && { color: UI.ink }]}>{speedName(sp)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <Row label={t('settings.sfx')} value={progress.sfx} onChange={(v) => update((p) => ({ ...p, sfx: v }))} />
          <Row label={t('settings.haptics')} value={progress.haptics} onChange={(v) => update((p) => ({ ...p, haptics: v }))} />
          <View>
            <Text style={kit.cardTitle}>{t('settings.fx')}</Text>
            <View style={styles.segment}>
              {FX_LEVELS.map((f) => (
                <Pressable key={f} onPress={() => update((p) => ({ ...p, fx: f }))} style={[styles.segBtn, progress.fx === f && styles.segOn]}>
                  <Text style={[styles.segText, progress.fx === f && { color: UI.ink }]}>{t(`fx.${f}`)}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[kit.cardSub, { fontSize: 12 }]}>{t('settings.fxSub')}</Text>
          </View>
          <Row
            label={t('settings.colorBlind')}
            value={progress.colorBlind}
            onChange={(v) => update((p) => ({ ...p, colorBlind: v }))}
          />
          <View>
            <Text style={kit.cardTitle}>{t('settings.language')}</Text>
            <View style={styles.segment}>
              {(['auto', 'tr', 'en'] as LangSetting[]).map((l) => (
                <Pressable
                  key={l}
                  onPress={() => update((p) => ({ ...p, lang: l }))}
                  style={[styles.segBtn, progress.lang === l && styles.segOn]}
                >
                  <Text style={[styles.segText, progress.lang === l && { color: UI.ink }]}>
                    {l === 'auto' ? t('settings.langAuto') : l === 'tr' ? 'Türkçe' : 'English'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Card>

        <Text style={kit.section}>{t('settings.purchases')}</Text>
        <Card>
          {progress.ads.removeAds && <Text style={kit.cardTitle}>{t('settings.noAdsOn')}</Text>}
          <Btn label={t('settings.shop')} onPress={onShop} primary />
          <Btn label={t('settings.restore')} onPress={onRestore} />
        </Card>

        <Text style={kit.section}>{t('settings.backup')}</Text>
        <Card>
          <Text style={kit.cardSub}>{t('settings.backupSub')}</Text>
          <Btn label={t('settings.backupMake')} onPress={shareCode} />
          <Btn label={t('settings.backupLoad')} onPress={() => { setBad(false); setPasteOpen(true); }} />
        </Card>

        {gameCenterAvailable() && (
          <>
            <Text style={kit.section}>GAME CENTER</Text>
            <Card>
              <Btn
                label={t('settings.achievements')}
                onPress={async () => {
                  if (!(await showAchievements(progress))) Alert.alert('Game Center', t('settings.gameCenterSignIn'));
                }}
              />
            </Card>
          </>
        )}

        <Text style={kit.section}>{t('settings.privacy')}</Text>
        <Card>
          {privacyOptions && <Btn label={t('settings.adPrefs')} onPress={privacyOptions} />}
          <Btn label={t('settings.policy')} onPress={() => setPolicyOpen(true)} />
          {!!SUPPORT_EMAIL && <Text style={[kit.cardSub, { marginTop: 10 }]}>{t('settings.support', { email: SUPPORT_EMAIL })}</Text>}
        </Card>

        {__DEV__ && (
          // Yalnızca geliştirme derlemesinde: seviye atlama ve coin (yayın sürümünde görünmez).
          <View style={styles.dev}>
            <Text style={styles.devLabel}>GELİŞTİRME · seviye {progress.level}</Text>
            <View style={styles.devRow}>
              {[-10, -1, 1, 10].map((d) => (
                <Pressable
                  key={d}
                  style={styles.devBtn}
                  onPress={() => update((p) => ({ ...p, level: Math.max(1, Math.min(500, p.level + d)) }))}
                >
                  <Text style={styles.devBtnText}>{d > 0 ? `+${d}` : d}</Text>
                </Pressable>
              ))}
              {[16, 26, 46].map((lv) => (
                <Pressable key={lv} style={styles.devBtn} onPress={() => update((p) => ({ ...p, level: lv }))}>
                  <Text style={styles.devBtnText}>{lv}</Text>
                </Pressable>
              ))}
              <Pressable style={styles.devBtn} onPress={() => update((p) => ({ ...p, coins: p.coins + 1000 }))}>
                <Text style={styles.devBtnText}>+1000 coin</Text>
              </Pressable>
            </View>
          </View>
        )}

        <Text style={styles.version}>Floxi {app.expo.version}</Text>
      </ScrollView>
      <PrivacySheet visible={policyOpen} onClose={() => setPolicyOpen(false)} />
      <Modal visible={pasteOpen} transparent animationType="fade" onRequestClose={() => setPasteOpen(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={kit.cardTitle}>{t('backup.pasteTitle')}</Text>
            <TextInput
              style={styles.input}
              value={pasted}
              onChangeText={(v) => { setPasted(v); setBad(false); }}
              placeholder={t('backup.pasteHint')}
              placeholderTextColor={UI.dim}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
            />
            {bad && <Text style={styles.err}>{t('backup.bad')}</Text>}
            <Btn label={t('backup.load')} onPress={loadCode} primary disabled={!pasted.trim()} />
            <Btn label={t('backup.cancel')} onPress={() => { setPasteOpen(false); setPasted(''); setBad(false); }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Row(props: { label: string; sub?: string; value: boolean; onChange(v: boolean): void }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={kit.cardTitle}>{props.label}</Text>
        {props.sub && <Text style={kit.cardSub}>{props.sub}</Text>}
      </View>
      <Switch value={props.value} onValueChange={props.onChange} trackColor={{ true: UI.accent, false: UI.bg2 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: UI.bg, borderRadius: 20, padding: 20, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  input: { minHeight: 110, maxHeight: 200, borderRadius: 12, backgroundColor: UI.bg2, padding: 12, color: UI.text, fontFamily: 'Nunito_700Bold', fontSize: 14 },
  err: { color: '#d33', fontFamily: 'Nunito_700Bold', fontSize: 14 },
  content: { paddingHorizontal: 24, paddingBottom: 24 },
  segment: { flexDirection: 'row', gap: 6, marginTop: 10 },
  segBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: UI.bg2, alignItems: 'center' },
  segOn: { backgroundColor: UI.accent },
  segText: { color: UI.text, fontFamily: 'Nunito_800ExtraBold', fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  dev: {
    marginTop: 20,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderStyle: 'dashed',
  },
  devLabel: { color: UI.dim, fontSize: 11, fontFamily: 'Nunito_800ExtraBold', marginBottom: 8 },
  devRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  devBtn: { backgroundColor: UI.bg2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  devBtnText: { color: UI.text, fontSize: 13, fontFamily: 'Nunito_700Bold' },
  version: { color: UI.dim, fontSize: 13, textAlign: 'center', marginTop: 20 },
});
