import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ECONOMY, GEM_PACKS, PRODUCTS, STARTER_PACK, SUPPORTER_GEMS } from '../core/monetization';
import { UI } from '../game/palette';
import { ProductKey, starterOfferActive, STARTER_WINDOW_MS } from '../game/purchases';
import { Progress } from '../game/storage';
import { canSell, iapAvailable, priceFor } from '../services/iap';
import Sheet from './Sheet';
import { num, t } from '../i18n';

interface Props {
  visible: boolean;
  progress: Progress;
  onClose(): void;
  onBuy(key: ProductKey): void;
  onRestore(): void;
}

const GEM_ROWS: { key: ProductKey; amount: number; note?: 'gems.popular' | 'shop.best' }[] = [
  { key: 'gems80', amount: GEM_PACKS.gems80 },
  { key: 'gems500', amount: GEM_PACKS.gems500 },
  { key: 'gems1200', amount: GEM_PACKS.gems1200, note: 'gems.popular' },
  { key: 'gems2800', amount: GEM_PACKS.gems2800, note: 'shop.best' },
];

export default function ShopSheet({ visible, progress, onClose, onBuy, onRestore }: Props) {
  const now = Date.now();
  const starter = starterOfferActive(progress, now) && canSell(PRODUCTS.starter.id);
  const hoursLeft = starter ? Math.ceil((progress.starterOfferAt + STARTER_WINDOW_MS - now) / 3600_000) : 0;

  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text style={styles.title}>{t('shop.title')}</Text>
      <Text style={styles.coins}>
        ● {num(progress.coins)}   💎 {num(progress.gems)}
      </Text>
      {!iapAvailable() && (
        <Text style={styles.warn}>
          {t('shop.unavailable')}
        </Text>
      )}
      <ScrollView style={{ alignSelf: 'stretch', maxHeight: 460 }} contentContainerStyle={{ gap: 8 }}>
        {starter && (
          <Row
            highlight
            label={t('shop.starter')}
            sub={t('shop.starterSub', { h: hoursLeft, g: STARTER_PACK.gems, c: num(STARTER_PACK.coins), k: STARTER_PACK.cash })}
            price={priceFor(PRODUCTS.starter.id, PRODUCTS.starter.usd)}
            onPress={() => onBuy('starter')}
          />
        )}
        {!progress.ads.removeAds && canSell(PRODUCTS.removeAds.id) && (
          <Row
            label={t('shop.removeAds')}
            sub={t('shop.removeAdsSub')}
            price={priceFor(PRODUCTS.removeAds.id, PRODUCTS.removeAds.usd)}
            onPress={() => onBuy('removeAds')}
          />
        )}
        {!progress.skipRewarded && canSell(PRODUCTS.supporter.id) && (
          <Row
            label={t('shop.supporter')}
            sub={t('shop.supporterSub', { g: SUPPORTER_GEMS })}
            price={priceFor(PRODUCTS.supporter.id, PRODUCTS.supporter.usd)}
            onPress={() => onBuy('supporter')}
          />
        )}
        {canSell(PRODUCTS.rescue.id) && (
          <Row
            label={t('shop.rescue')}
            sub={t('shop.rescueSub')}
            price={priceFor(PRODUCTS.rescue.id, PRODUCTS.rescue.usd)}
            onPress={() => onBuy('rescue')}
          />
        )}
        {progress.level > ECONOMY.piggy.unlockLevel && canSell(PRODUCTS.piggy.id) && (
          <Row
            label={t('shop.piggy', { n: num(progress.piggy) })}
            sub={
              progress.piggy >= ECONOMY.piggy.cap
                ? t('shop.piggyFull')
                : t('shop.piggySub', { per: ECONOMY.piggy.perLevel, cap: num(ECONOMY.piggy.cap) })
            }
            price={priceFor(PRODUCTS.piggy.id, PRODUCTS.piggy.usd)}
            onPress={() => onBuy('piggy')}
            disabled={progress.piggy < ECONOMY.piggy.minBreak}
          />
        )}
        {GEM_ROWS.filter((r) => canSell(PRODUCTS[r.key].id)).map((r) => (
          <Row
            key={r.key}
            label={`💎 ${t('shop.gems', { n: num(r.amount) })}`}
            sub={r.note ? t(r.note) : undefined}
            price={priceFor(PRODUCTS[r.key].id, PRODUCTS[r.key].usd)}
            onPress={() => onBuy(r.key)}
          />
        ))}
      </ScrollView>
      <Pressable onPress={onRestore} hitSlop={8} style={{ marginTop: 12 }}>
        <Text style={styles.link}>{t('settings.restore')}</Text>
      </Pressable>
    </Sheet>
  );
}

function Row(props: {
  label: string;
  sub?: string;
  price: string;
  onPress(): void;
  highlight?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.row,
        props.highlight && styles.rowHi,
        (pressed || props.disabled) && { opacity: 0.6 },
      ]}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={styles.rowLabel}>{props.label}</Text>
        {props.sub && <Text style={styles.rowSub}>{props.sub}</Text>}
      </View>
      <View style={styles.price}>
        <Text style={styles.priceText}>{props.price}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { color: UI.text, fontSize: 22, fontFamily: 'Baloo2_800ExtraBold' },
  coins: { color: UI.goldText, fontSize: 16, fontFamily: 'Nunito_800ExtraBold', marginBottom: 8 },
  warn: { color: UI.dim, fontSize: 12, textAlign: 'center', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: UI.bg, borderRadius: 14, padding: 14 },
  rowHi: { borderWidth: 2, borderColor: UI.gold },
  rowLabel: { color: UI.text, fontSize: 16, fontFamily: 'Nunito_800ExtraBold' },
  rowSub: { color: UI.dim, fontSize: 12, marginTop: 2 },
  price: {
    backgroundColor: UI.accent,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 72,
    alignItems: 'center',
  },
  priceText: { color: UI.ink, fontFamily: 'Nunito_800ExtraBold' },
  link: { color: UI.dim, fontSize: 13, textDecorationLine: 'underline' },
});
