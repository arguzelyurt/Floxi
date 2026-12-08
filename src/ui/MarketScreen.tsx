import React, { useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { packFor, previewPack } from '../services/sound';
import ThemeScene from './ThemeScene';
import {
  collection,
  Cosmetics,
  CosmeticKind,
  dailyDeals,
  isEquipped,
  itemById,
  itemDesc,
  ItemKind,
  itemName,
  MARKET,
  MarketItem,
  MarketSet,
  onlyCurrency,
  ownsItem,
  priceFor,
  Rarity,
  SETS,
  setName,
  setPrice,
  Wallet,
} from '../core/market';
import { MAPS } from '../core/maps';
import { PICTURES } from '../core/pictures';
import { boosterName, Booster } from '../core/monetization';
import { Key, pct, t } from '../i18n';
import { COLORS, UI } from '../game/palette';
import { beamStyleFor, cellStyleFor, floxStyleFor, pedestalFor, popStyleFor, themeFor, trailStyleFor } from '../game/skins';
import { FloxView } from './GameScreen';
import { BeamHead, BeamView, PedestalDeco, Pixel, PopView, trailLength, TrailView } from './skinfx';
import { ChestsPage, GemsPage } from './Fortune';
import { enough, MoneyBar, Money3, PriceTag } from './money';
import { gemPriceFor, Currency } from '../core/prices';
import { mapName } from './MapsScreen';
import PixelArt from './PixelArt';
import { BOOSTER_ICON } from './RewardLine';
import { useAppSize } from './layout';

export type MarketPage = 'looks' | 'chests' | 'gems';
const PAGES: MarketPage[] = ['looks', 'chests', 'gems'];

interface Props {
  wallet: Wallet;
  money: Money3;
  page: MarketPage;
  onPage(p: MarketPage): void;
  /** Kozmetiği elmas / kağıt parayla al (destansı ve efsane için elmas seçeneği, özel ürünler) */
  onBuyMoney(id: string): void;
  chests: React.ComponentProps<typeof ChestsPage>;
  gems: React.ComponentProps<typeof GemsPage>;
  /** Günün fırsatı için bugünün anahtarı (YYYY-MM-DD) */
  dateKey: string;
  onBuy(id: string): void;
  onEquip(id: string): void;
  onExit?(): void;
  /** Coin yetmeyince gerçek para dükkanı */
  onOpenShop(): void;
}

type Tab = ItemKind | 'set';
const TABS: Tab[] = ['theme', 'flox', 'cells', 'trail', 'beam', 'pop', 'sound', 'pedestal', 'set', 'booster'];
const BOOSTERS: Booster[] = ['undo', 'hint', 'pick', 'extraSlot'];

export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#9AA5B1',
  rare: UI.accent,
  epic: '#B06CFF',
  legendary: UI.gold,
};
const ONLY_TINT: Record<'all' | 'coins' | 'gems' | 'cash', { bg: string; fg: string }> = {
  all: { bg: '#DBD4E7', fg: UI.text },
  coins: { bg: '#E9DDBB', fg: '#7A5200' },
  gems: { bg: '#CAD7ED', fg: '#1F55B8' },
  cash: { bg: '#CAE1D6', fg: '#1E7A45' },
};
const rarityName = (r: Rarity) => t(`market.rarity.${r}` as Key);

/** Ürünün durumu: kullanılıyor / sahip / harita kilidi / satılık */
function itemState(w: Wallet, item: MarketItem) {
  const equipped = isEquipped(w, item);
  const owned = item.kind !== 'booster' && ownsItem(w, item);
  const locked = !owned && item.unlockMap !== undefined;
  return { equipped, owned, locked };
}

/** Gece yarısına (UTC) kalan süre */
function untilReset(): { h: number; m: number } {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const mins = Math.max(0, Math.floor((next - now.getTime()) / 60000));
  return { h: Math.floor(mins / 60), m: mins % 60 };
}

export default function MarketScreen({ wallet, money, page, onPage, onBuyMoney, chests, gems, dateKey, onBuy, onEquip }: Props) {
  const { width } = useAppSize();
  const [tab, setTab] = useState<Tab>('theme');
  const [only, setOnly] = useState<'all' | 'coins' | 'gems' | 'cash'>('all');
  const [detail, setDetail] = useState<MarketItem | null>(null);
  const col = collection(wallet);
  const deals = dailyDeals(dateKey);
  const reset = untilReset();
  const cardW = Math.floor((width - 24 * 2 - 12) / 2);
  const tileW = Math.floor((width - 24 * 2 - 16 * 2 - 10 * 2) / 3);

  // Coin yetmezse Elmas sayfasına (takas ve paketler)
  const onOpenShop = () => onPage('gems');
  const buy = (item: MarketItem) => (wallet.coins >= priceFor(item, dateKey) ? onBuy(item.id) : onOpenShop());
  const buyMoney = (item: MarketItem) => {
    const cost = item.cost ?? { gems: gemPriceFor(item) ?? 0 };
    if (enough(money, cost)) return onBuyMoney(item.id);
    onPage(cost.cash ? 'chests' : 'gems');
  };
  const nav = (k: Currency) => onPage(k === 'cash' ? 'chests' : 'gems');

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.head}>
        <Text style={styles.title}>{t('market.title')}</Text>
        <MoneyBar money={money} small onPress={nav} />
      </View>
      <View style={styles.pages}>
        {PAGES.map((k) => (
          <Pressable key={k} onPress={() => onPage(k)} style={[styles.page, page === k && styles.pageOn]} accessibilityRole="tab">
            <Text style={[styles.pageText, page === k && { color: UI.ink }]} numberOfLines={1}>
              {t(`market.page.${k}` as Key)}
            </Text>
          </Pressable>
        ))}
      </View>

      {page === 'chests' && (
        <ScrollView contentContainerStyle={styles.list}>
          <ChestsPage {...chests} />
        </ScrollView>
      )}
      {page === 'gems' && (
        <ScrollView contentContainerStyle={styles.list}>
          <GemsPage {...gems} />
        </ScrollView>
      )}
      {page === 'looks' && (
      <ScrollView contentContainerStyle={styles.list}>
        <View style={styles.colRow}>
          <Text style={styles.colText}>{t('market.collection', { a: col.owned, b: col.total })}</Text>
          <View style={styles.colBar}>
            <View style={[styles.colFill, { width: `${(col.owned / col.total) * 100}%` }]} />
          </View>
        </View>

        <View style={styles.deals}>
          <View style={styles.dealsHead}>
            <Text style={styles.dealsTitle}>{t('market.deals')}</Text>
            <Text style={styles.dealsIn}>{t('market.dealsIn', { h: reset.h, m: reset.m })}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {deals.map((d) => {
              const item = itemById(d.id)!;
              const st = itemState(wallet, item);
              return (
                <Pressable key={d.id} onPress={() => setDetail(item)} style={[styles.dealTile, { width: tileW }]}>
                  <View style={styles.offBadge}>
                    <Text style={styles.offText}>-{pct(d.off)}</Text>
                  </View>
                  <Preview item={item} cosmetics={wallet.cosmetics} w={tileW - 16} h={58} />
                  <Text style={styles.dealName} numberOfLines={1}>
                    {itemName(item)}
                  </Text>
                  {st.owned ? (
                    <Text style={styles.dealOwned}>{t('market.owned')}</Text>
                  ) : (
                    <Text style={styles.dealPrice}>
                      <Text style={styles.oldPrice}>{item.price}</Text> ● {priceFor(item, dateKey)}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {TABS.map((k) => (
            <Pressable key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
              <Text style={[styles.tabText, tab === k && { color: UI.ink }]}>{t(`market.tab.${k}` as Key)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {tab === 'booster' && (
          <>
            <View style={styles.inventory}>
              {BOOSTERS.map((k) => (
                <View key={k} style={styles.invItem}>
                  <Text style={styles.invCount}>
                    {BOOSTER_ICON[k]} {wallet.boosters[k]}
                  </Text>
                  <Text style={styles.invName}>{boosterName(k)}</Text>
                </View>
              ))}
            </View>
            {MARKET.filter((m) => m.kind === 'booster').map((item) => (
              <View key={item.id} style={styles.row}>
                <Text style={styles.boosterIcon}>{item.booster ? BOOSTER_ICON[item.booster.kind] : '🎁'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{itemName(item)}</Text>
                  {item.desc && <Text style={styles.desc}>{itemDesc(item)}</Text>}
                </View>
                <PriceBtn price={item.price} affordable={wallet.coins >= item.price} onPress={() => buy(item)} />
              </View>
            ))}
          </>
        )}

        {tab === 'set' &&
          SETS.map((set) => (
            <SetCard key={set.id} set={set} wallet={wallet} onBuy={() => (wallet.coins >= setPrice(wallet, set) ? onBuy(set.id) : onOpenShop())} />
          ))}

        {tab === 'theme' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {(['all', 'coins', 'gems', 'cash'] as const).map((k) => (
              <Pressable key={k} onPress={() => setOnly(k)} style={[styles.filter, { backgroundColor: only === k ? UI.text : ONLY_TINT[k].bg }]} accessibilityRole="button" accessibilityState={{ selected: only === k }}>
                <Text style={[styles.filterText, { color: only === k ? '#FFFFFF' : ONLY_TINT[k].fg }]}>{t(`market.filter.${k}` as Key)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {tab === 'theme' && <Text style={styles.themeNote}>{t('market.themeNote')}</Text>}

        {tab !== 'booster' && tab !== 'set' && (
          <View style={styles.grid}>
            {MARKET.filter((m) => m.kind === tab && (tab !== 'theme' || only === 'all' || onlyCurrency(m) === only)).map((item) => {
              const st = itemState(wallet, item);
              const rc = RARITY_COLOR[item.rarity ?? 'common'];
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setDetail(item)}
                  style={({ pressed }) => [
                    styles.card,
                    { width: cardW, borderColor: st.equipped ? UI.text : item.free ? 'transparent' : rc },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <View style={st.locked && { opacity: 0.45 }}>
                    <Preview item={item} cosmetics={wallet.cosmetics} w={cardW - 20} h={86} />
                  </View>
                  <Text style={styles.cardName} numberOfLines={1}>
                    {itemName(item)}
                  </Text>
                  {onlyCurrency(item) && !st.owned && (
                    <Text style={[styles.onlyTag, { backgroundColor: ONLY_TINT[onlyCurrency(item)!].bg, color: ONLY_TINT[onlyCurrency(item)!].fg }]}>{t(`market.only.${onlyCurrency(item)!}` as Key)}</Text>
                  )}
                  {!item.free && <Text style={[styles.rarity, { color: rc }]}>{rarityName(item.rarity ?? 'common')}</Text>}
                  <Action wallet={wallet} money={money} item={item} dateKey={dateKey} onBuy={() => buy(item)} onBuyMoney={() => buyMoney(item)} onEquip={() => onEquip(item.id)} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
      )}

      <Modal visible={!!detail} transparent animationType="fade" onRequestClose={() => setDetail(null)}>
        <Pressable style={styles.backdrop} onPress={() => setDetail(null)}>
          {detail && (
            <Pressable style={styles.sheet} onPress={() => {}}>
              <Preview item={detail} cosmetics={wallet.cosmetics} w={Math.min(320, width - 80)} h={200} big />
              <Text style={styles.sheetName}>{itemName(detail)}</Text>
              {!detail.free && (
                <Text style={[styles.rarity, { color: RARITY_COLOR[detail.rarity ?? 'common'], fontSize: 16 }]}>
                  {rarityName(detail.rarity ?? 'common')}
                </Text>
              )}
              <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
                <Action
                  wallet={wallet}
                  money={money}
                  onBuyMoney={() => buyMoney(detail)}
                  item={detail}
                  dateKey={dateKey}
                  wide
                  onBuy={() => buy(detail)}
                  onEquip={() => onEquip(detail.id)}
                />
              </View>
              <Pressable onPress={() => setDetail(null)} hitSlop={10} style={{ marginTop: 14 }}>
                <Text style={styles.close}>{t('market.close')}</Text>
              </Pressable>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </View>
  );
}

function PriceBtn({ price, affordable, onPress, wide }: { price: number; affordable: boolean; onPress(): void; wide?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.btn, !affordable && styles.btnOff, wide && styles.btnWide]}>
      <Text style={[styles.btnText, !affordable && { color: UI.dim }]}>● {price}</Text>
    </Pressable>
  );
}

/** Kartın alt düğmesi: Kullanılıyor / Kullan / harita kilidi / fiyat */
function Action(props: {
  wallet: Wallet;
  money: Money3;
  item: MarketItem;
  dateKey: string;
  wide?: boolean;
  onBuy(): void;
  onBuyMoney(): void;
  onEquip(): void;
}) {
  const { wallet, item, wide } = props;
  const st = itemState(wallet, item);
  if (st.equipped) return <Text style={[styles.using, wide && styles.btnWide]}>{t('market.using')}</Text>;
  if (st.owned)
    return (
      <Pressable onPress={props.onEquip} style={[styles.btn, styles.btnGhost, wide && styles.btnWide]}>
        <Text style={[styles.btnText, { color: UI.text }]}>{t('market.use')}</Text>
      </Pressable>
    );
  if (st.locked)
    return (
      <Text style={[styles.locked, wide && styles.btnWide]} numberOfLines={2}>
        🔒 {t('market.locked', { map: mapName(MAPS[item.unlockMap!].key) })}
      </Text>
    );
  if (item.cost)
    return (
      <Pressable onPress={props.onBuyMoney} style={[{ marginTop: 4 }, wide && styles.btnWide]} accessibilityRole="button">
        <PriceTag cost={item.cost} dim={!enough(props.money, item.cost)} />
      </Pressable>
    );
  const price = priceFor(item, props.dateKey);
  const gems = gemPriceFor(item);
  if (gems)
    return (
      <View style={[{ gap: 4 }, wide && { alignSelf: 'stretch' }]}>
        <PriceBtn price={price} affordable={wallet.coins >= price} onPress={props.onBuy} wide={wide} />
        <Pressable onPress={props.onBuyMoney} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
          <Text style={styles.or}>{t('market.orGems')}</Text>
          <PriceTag cost={{ gems }} dim={props.money.gems < gems} />
        </Pressable>
      </View>
    );
  return <PriceBtn price={price} affordable={wallet.coins >= price} onPress={props.onBuy} wide={wide} />;
}

function SetCard({ set, wallet, onBuy }: { set: MarketSet; wallet: Wallet; onBuy(): void }) {
  const price = setPrice(wallet, set);
  const items = set.items.map((id) => itemById(id)!);
  return (
    <View style={styles.setCard}>
      <View style={styles.setHead}>
        <Text style={styles.name}>{setName(set)}</Text>
        <Text style={styles.setSave}>{t('market.setSave')}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {items.map((m) => (
          <View key={m.id} style={[styles.setItem, ownsItem(wallet, m) && { opacity: 0.45 }]}>
            <Preview item={m} cosmetics={wallet.cosmetics} w={64} h={46} />
          </View>
        ))}
      </View>
      {price === 0 ? (
        <Text style={styles.using}>{t('market.setDone')}</Text>
      ) : (
        <PriceBtn price={price} affordable={wallet.coins >= price} onPress={onBuy} wide />
      )}
    </View>
  );
}

const SAMPLE = [0, 2, 3, 5, 7, 6, 1, 4];

/**
 * Ürünün önizlemesi: mini tahta + ray + flox, ürün o an takılıymış gibi.
 * Tema, flox, piksel, iz ve efekt aynı sahnede birlikte görünür.
 */
/** Ses paketi önizlemesi: dokununca birkaç pop çalar, çubuklar dans eder */
function SoundPreview({ id, w, h }: { id: string; w: number; h: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const playIt = () => {
    previewPack(packFor(id));
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: false }).start();
  };
  const bars = [0.5, 0.9, 0.65, 1, 0.55];
  const tint = SOUND_TINT[packFor(id)];
  return (
    <Pressable onPress={playIt} accessibilityRole="button" accessibilityLabel={t('market.soundTap')} style={[styles.focus, { width: w, height: h, backgroundColor: tint.bg, alignItems: 'center', justifyContent: 'center', gap: 4 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: h * 0.45 }}>
        {bars.map((b, i) => (
          <Animated.View
            key={i}
            style={{
              width: Math.max(5, w * 0.06),
              borderRadius: 4,
              backgroundColor: tint.fg,
              height: v.interpolate({ inputRange: [0, 0.3 + i * 0.1, 1], outputRange: [h * 0.45 * b * 0.5, h * 0.45 * b, h * 0.45 * b * 0.5] }),
            }}
          />
        ))}
      </View>
      <Text style={{ color: tint.fg, fontFamily: 'Nunito_900Black', fontSize: Math.max(10, h * 0.11) }}>▶ {t('market.soundTap')}</Text>
    </Pressable>
  );
}

const SOUND_TINT: Record<string, { bg: string; fg: string }> = {
  baloncuk: { bg: '#D4E5ED', fg: '#1F8FB8' },
  cam: { bg: '#DFDAED', fg: '#7A3CFF' },
  ahsap: { bg: '#E9DED3', fg: '#A2611E' },
  su: { bg: '#D2E6E3', fg: '#1E8A6A' },
  kutu: { bg: '#F0D8E6', fg: '#B83A80' },
  retro: { bg: '#D6E8C8', fg: '#2E7A1E' },
};

function Preview({ item, cosmetics, w, h, big, inner }: { item: MarketItem; cosmetics: Cosmetics; w: number; h: number; big?: boolean; inner?: boolean }) {
  // Tema: hareketli arka plan + ortada küçük tahta
  if (item.kind === 'theme' && !inner) {
    const th = themeFor(item.id);
    const bw = Math.round(w * 0.62);
    const bh = Math.round(h * 0.72);
    return (
      <View style={[styles.focus, { width: w, height: h, overflow: 'hidden', backgroundColor: th.bg }]}>
        <ThemeScene theme={th} w={w} h={h} mini={!big} />
        <View style={{ position: 'absolute', left: (w - bw) / 2, top: (h - bh) / 2 }}>
          <Preview item={item} cosmetics={cosmetics} w={bw} h={bh} big={big} inner />
        </View>
      </View>
    );
  }
  if (item.kind === 'booster')
    return <Text style={styles.boosterIcon}>{item.booster ? BOOSTER_ICON[item.booster.kind] : '🎁'}</Text>;
  const cos = { ...cosmetics, [item.kind as CosmeticKind]: item.id };
  if (item.kind === 'sound') return <SoundPreview id={item.id} w={w} h={h} />;
  if (item.kind === 'pedestal') {
    const pd = pedestalFor(item.id);
    const box = Math.min(w, h) * 0.92;
    return (
      <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            width: box,
            height: box,
            borderRadius: box * 0.2,
            backgroundColor: pd.bg,
            borderWidth: 2,
            borderColor: pd.border,
            borderBottomWidth: Math.max(4, box * 0.07),
            borderBottomColor: pd.base,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <PixelArt pic={PICTURES[0]} size={box * 0.66} />
          <PedestalDeco glyph={pd.glyph} color={pd.glyphColor} size={box - 4} />
        </View>
      </View>
    );
  }
  const theme = themeFor(cos.theme);
  const accentColor = SAMPLE[item.id.length % SAMPLE.length];
  // Küçük kartta flox / iz / efekt ürünün kendisi büyük gösterilir
  if (!big && item.kind === 'flox')
    return (
      <View style={[styles.focus, { width: w, height: h, backgroundColor: theme.board }]}>
        <FloxView flox={{ color: accentColor, charge: 6 }} size={h * 0.7} style={floxStyleFor(item.id)} />
      </View>
    );
  if (!big && item.kind === 'trail') {
    const tk = h * 0.42;
    const kind = trailStyleFor(item.id);
    const len = Math.min(trailLength(kind), 7);
    const y = h / 2;
    const x = w - tk * 0.9;
    return (
      <View style={[styles.focus, { width: w, height: h, backgroundColor: theme.board }]}>
        <View style={{ position: 'absolute', left: 4, right: 4, top: y - tk * 0.65, height: tk * 1.3, borderRadius: tk, backgroundColor: theme.rail }} />
        <TrailView kind={kind} points={Array.from({ length: len + 1 }, (_, k) => ({ x: x - k * ((x - 10) / len), y }))} size={tk} color={accentColor} />
        <View style={{ position: 'absolute', left: x - tk / 2, top: y - tk / 2 }}>
          <FloxView flox={{ color: accentColor, charge: 6 }} size={tk} style={floxStyleFor(cos.flox)} />
        </View>
      </View>
    );
  }
  if (item.kind === 'beam') {
    // Flox alttan, sağ üstteki pikseli vurur: ışın ürünün görünümünde
    const tk = h * 0.34;
    const px = h * 0.32;
    const f = { x: w * 0.2, y: h - tk * 0.75 };
    const pxPos = { x: w * 0.78 - px / 2, y: h * 0.12 };
    const target = { x: pxPos.x + px / 2, y: pxPos.y + px / 2 };
    const c = COLORS[accentColor];
    return (
      <View style={[styles.focus, { width: w, height: h, backgroundColor: theme.board }]}>
        <View style={{ position: 'absolute', left: pxPos.x, top: pxPos.y }}>
          <Pixel size={px} color={c} style={cellStyleFor(cos.cells)} />
        </View>
        <BeamView kind={beamStyleFor(item.id)} from={f} to={target} color={c} fade={1} thick={Math.max(3, h * 0.06)} />
        <BeamHead kind={beamStyleFor(item.id)} x={target.x} y={target.y} size={px * 0.8} />
        <View style={{ position: 'absolute', left: f.x - tk / 2, top: f.y - tk / 2 }}>
          <FloxView flox={{ color: accentColor, charge: 6 }} size={tk} style={floxStyleFor(cos.flox)} />
        </View>
      </View>
    );
  }
  if (!big && item.kind === 'pop') {
    const px = h * 0.4;
    const gap = 6;
    const left = (w - px * 3 - gap * 2) / 2;
    const top = (h - px) / 2;
    return (
      <View style={[styles.focus, { width: w, height: h, backgroundColor: theme.board }]}>
        {[0, 2].map((i) => (
          <View key={i} style={{ position: 'absolute', left: left + i * (px + gap), top }}>
            <Pixel size={px} color={COLORS[SAMPLE[(i + 3) % SAMPLE.length]]} style={cellStyleFor(cos.cells)} />
          </View>
        ))}
        <PopView kind={popStyleFor(item.id)} x={left + px + gap} y={top} size={px} color={COLORS[accentColor]} t={0.3} />
      </View>
    );
  }
  const R = h * 0.2;
  const cols = 5;
  const rows = 3;
  const cs = Math.floor(Math.min((w - 2 * R - 8) / cols, (h - 2 * R - 8) / rows));
  const tokenY = h - R / 2;
  const tokenX = w * 0.66;
  const trailKind = trailStyleFor(cos.trail);
  const trailLen = Math.min(trailLength(trailKind), 6);
  const color = SAMPLE[(item.id.length + (big ? 1 : 0)) % SAMPLE.length];
  const boardLeft = (w - cs * cols) / 2;
  const boardTop = (h - cs * rows) / 2;
  return (
    <View style={{ width: w, height: h }}>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: w,
          height: h,
          borderRadius: R,
          backgroundColor: theme.rail,
          borderWidth: 2,
          borderColor: theme.railEdge,
        }}
      />
      <View style={{ position: 'absolute', left: R, top: R, width: w - 2 * R, height: h - 2 * R, borderRadius: 6, backgroundColor: theme.board }} />
      {Array.from({ length: rows * cols }, (_, i) => {
        const c = SAMPLE[(i * 3 + item.id.length) % SAMPLE.length];
        if (i === 7) return null;
        return (
          <View key={i} style={{ position: 'absolute', left: boardLeft + (i % cols) * cs + 1, top: boardTop + Math.floor(i / cols) * cs + 1 }}>
            <Pixel size={cs - 2} color={COLORS[c]} style={cellStyleFor(cos.cells)} />
          </View>
        );
      })}
      <PopView
        kind={popStyleFor(cos.pop)}
        x={boardLeft + 2 * cs + 1}
        y={boardTop + cs + 1}
        size={cs - 2}
        color={COLORS[SAMPLE[(7 * 3 + item.id.length) % SAMPLE.length]]}
        t={0.4}
      />
      <TrailView kind={trailKind} points={Array.from({ length: trailLen + 1 }, (_, k) => ({ x: tokenX - k * R * 0.6, y: tokenY }))} size={R * 0.95} color={color} />
      <View style={{ position: 'absolute', left: tokenX - (R * 1.15) / 2, top: tokenY - (R * 1.15) / 2 }}>
        <FloxView flox={{ color, charge: 6 }} size={R * 1.15} style={floxStyleFor(cos.flox)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  filters: { gap: 6, paddingHorizontal: 24, paddingBottom: 6 },
  filter: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  filterText: { fontFamily: 'Nunito_900Black', fontSize: 12 },
  themeNote: { color: UI.dim, fontFamily: 'Nunito_700Bold', fontSize: 11, paddingHorizontal: 24, marginBottom: 6 },
  onlyTag: { alignSelf: 'center', fontFamily: 'Nunito_900Black', fontSize: 9, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden', marginTop: 2 },
  list: { paddingHorizontal: 24, paddingBottom: 32, gap: 12 },
  focus: { borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  colRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  colText: { color: UI.dim, fontSize: 15, fontFamily: 'Nunito_800ExtraBold' },
  colBar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: UI.bg2, overflow: 'hidden' },
  colFill: { height: 8, borderRadius: 4, backgroundColor: UI.accent },
  deals: { backgroundColor: UI.panel, borderRadius: 20, padding: 16, gap: 12, borderWidth: 2, borderColor: UI.accent },
  dealsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dealsTitle: { color: UI.text, fontSize: 20, fontFamily: 'Nunito_900Black' },
  dealsIn: { color: UI.dim, fontSize: 14, fontFamily: 'Nunito_800ExtraBold' },
  dealTile: { backgroundColor: UI.bg2, borderRadius: 14, padding: 8, alignItems: 'center', gap: 4 },
  offBadge: {
    position: 'absolute',
    top: -8,
    right: -6,
    zIndex: 2,
    backgroundColor: '#EB5757',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  offText: { color: '#FFFFFF', fontFamily: 'Nunito_900Black', fontSize: 12 },
  dealName: { color: UI.text, fontSize: 14, fontFamily: 'Nunito_800ExtraBold', marginTop: 4 },
  dealPrice: { color: UI.goldText, fontSize: 14, fontFamily: 'Nunito_900Black' },
  dealOwned: { color: UI.accentText, fontSize: 13, fontFamily: 'Nunito_800ExtraBold' },
  oldPrice: { color: UI.dim, textDecorationLine: 'line-through', fontFamily: 'Nunito_700Bold' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, gap: 8 },
  title: { color: UI.text, fontSize: 28, fontFamily: 'Baloo2_800ExtraBold', flexShrink: 1 },
  pages: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 10 },
  page: { flex: 1, minHeight: 44, borderRadius: 14, backgroundColor: UI.bg2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  pageOn: { backgroundColor: UI.gold },
  pageText: { color: UI.text, fontFamily: 'Nunito_900Black', fontSize: 14 },
  or: { color: UI.dim, fontSize: 12, fontFamily: 'Nunito_800ExtraBold' },
  tabs: { gap: 6, paddingVertical: 2 },
  tab: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 14, backgroundColor: UI.bg2 },
  tabOn: { backgroundColor: UI.accent },
  tabText: { color: UI.text, fontFamily: 'Nunito_800ExtraBold', fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { backgroundColor: UI.panel, borderRadius: 18, padding: 10, alignItems: 'center', gap: 4, borderWidth: 2 },
  cardName: { color: UI.text, fontSize: 17, fontFamily: 'Nunito_800ExtraBold', marginTop: 6 },
  rarity: { fontSize: 13, fontFamily: 'Nunito_800ExtraBold' },
  inventory: { flexDirection: 'row', backgroundColor: UI.panel, borderRadius: 16, padding: 12 },
  invItem: { flex: 1, alignItems: 'center' },
  invCount: { color: UI.goldText, fontSize: 20, fontFamily: 'Nunito_900Black' },
  invName: { color: UI.dim, fontSize: 13, fontFamily: 'Nunito_800ExtraBold' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: UI.panel, borderRadius: 16, padding: 12 },
  name: { color: UI.text, fontSize: 18, fontFamily: 'Nunito_800ExtraBold' },
  desc: { color: UI.dim, fontSize: 14, marginTop: 2 },
  btn: { backgroundColor: UI.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, minWidth: 92, alignItems: 'center', marginTop: 4 },
  btnWide: { alignSelf: 'stretch', paddingVertical: 14 },
  btnOff: { backgroundColor: UI.bg },
  btnGhost: { backgroundColor: UI.panelHi },
  btnText: { color: UI.ink, fontFamily: 'Nunito_900Black', fontSize: 16 },
  using: { color: UI.accentText, fontFamily: 'Nunito_900Black', fontSize: 15, textAlign: 'center', paddingVertical: 10 },
  locked: { color: UI.dim, fontFamily: 'Nunito_800ExtraBold', fontSize: 13, textAlign: 'center', paddingVertical: 6 },
  boosterIcon: { fontSize: 30, color: UI.text, width: 44, textAlign: 'center' },
  setCard: { backgroundColor: UI.panel, borderRadius: 18, padding: 14, gap: 12 },
  setHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  setSave: { color: '#FFFFFF', backgroundColor: '#EB5757', borderRadius: 10, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 2, fontFamily: 'Nunito_900Black', fontSize: 13 },
  setItem: { backgroundColor: UI.bg2, borderRadius: 12, padding: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,10,16,0.75)', alignItems: 'center', justifyContent: 'center' },
  sheet: { width: '88%', maxWidth: 380, backgroundColor: UI.panel, borderRadius: 24, padding: 22, alignItems: 'center' },
  sheetName: { color: UI.text, fontSize: 26, fontFamily: 'Baloo2_800ExtraBold', marginTop: 14 },
  close: { color: UI.dim, fontSize: 16, fontFamily: 'Nunito_800ExtraBold' },
});
