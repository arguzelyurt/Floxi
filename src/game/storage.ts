// Tüm ilerleme cihazda. Geliştirme derlemesinde MMKV (senkron, hızlı); Expo Go ve web'de
// MMKV yerel modülü olmadığı için AsyncStorage'a düşer. Eski AsyncStorage kaydı ilk açılışta MMKV'ye taşınır.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AdState, Booster, initialAdState } from '../core/monetization';
import type { MissionState } from '../core/missions';
import type { WeeklyState } from '../core/weekly';
import { Cosmetics, DEFAULT_COSMETICS } from '../core/market';
import type { State } from '../core/rules';
import { initialLives, Lives } from '../core/lives';
import type { LogEntry } from '../core/wallet';
import { LangSetting, t } from '../i18n';
import { hasNativeModule } from '../services/native';

export type Speed = 'slow' | 'normal' | 'fast';
/** Flox'un raydaki durak başına süresi (ms) */
export const SPEED_MS: Record<Speed, number> = { slow: 70, normal: 48, fast: 28 };
export const SPEEDS: Speed[] = ['slow', 'normal', 'fast'];
export const speedName = (s: Speed): string => t(`speed.${s}`);

export type FxLevel = 'low' | 'normal' | 'high';
export const FX_LEVELS: FxLevel[] = ['low', 'normal', 'high'];

export interface Progress {
  version: 2;
  level: number;
  coins: number;
  piggy: number;
  stars: Record<string, number>;
  boosters: Record<Booster, number>;
  /** Renk körlüğü modu: hücre ve flox'larda semboller */
  colorBlind: boolean;
  /** Efekt sesleri açık mı */
  sfx: boolean;
  /** Titreşim açık mı */
  haptics: boolean;
  /** Efekt yoğunluğu: parça sayısı ve sallanma */
  fx: FxLevel;
  /** Flox'un ray üzerindeki hızı */
  speed: Speed;
  /** Arayüz dili: 'auto' = telefonun dili (Türkçe değilse İngilizce) */
  lang: LangSetting;
  /** Marketten alınan kozmetikler ve kullanılanlar */
  owned: string[];
  cosmetics: Cosmetics;
  /** Günlük Mozaik: son bitirilen gün, seri, gün → yıldız */
  daily: { lastDoneKey: string | null; streak: number; stars: Record<string, number> };
  ads: AdState;
  /** Destekçi paketi: ödüllü reklamı izlemeden ödülü al. */
  skipRewarded: boolean;
  /** Tıkanınca reklamla kurtarma: bugünkü sayı */
  rescueAdsToday: { day: string; count: number };
  /** Başlangıç paketi teklifinin başladığı an (0 = henüz değil) */
  starterOfferAt: number;
  starterBought: boolean;
  /** "Reklamsız" önerisi gösterildi mi (3. geçiş reklamından sonra bir kez) */
  removeAdsPrompted: boolean;
  /** İşlenmiş satın alma kimlikleri: aynı satın alma iki kez ödül vermesin */
  processedPurchases: string[];
  /** Günün görevleri (gün değişince yenilenir) */
  missions: MissionState | null;
  /** Haftanın görevleri (pazartesi yenilenir) */
  weekly: WeeklyState | null;
  /** Bildirim izni bir kez soruldu mu */
  notifAsked: boolean;
  /** Vitrin: ana sayfada sergilenen koleksiyon resimleri (resim anahtarları, en çok 3) */
  showcase: string[];
  /** Ödülü alınmış haritalar (indeks) */
  mapsClaimed: number[];
  /** Yarım kalan seviye: kaldığı yerden devam (seviye kimliği + durum) */
  savedLevel: { id: string; s: State } | null;
  /** Saat geri alma hilesine karşı: en son görülen zaman */
  lastSeenAt: number;
  /** Elmas: değerli para */
  gems: number;
  /** Kağıt para: sandık, çark ve özel ürünler */
  cash: number;
  /** Para hareketleri (son 200) */
  walletLog: LogEntry[];
  /** Canlar: en çok 5, 10 dakikada bir dolar */
  lives: Lives;
  /** Süreli güçler: bitiş anları */
  boosts: { infiniteLivesUntil: number; coinX2Until: number };
  /** Şans çarkının bedava çevrildiği son yerel gün */
  wheelDay: string | null;
  /** Günlük Mozaik seri koruyucu sayısı */
  streakShield: number;
  /** Reklamla para: bugünkü sayı */
  adMoney: { day: string; count: number };
  /** Ekonomi sürümü (eski kayıt taşıması bir kez yapılsın) */
  economyV: number;
  /** Seviye üretici sürümü: değişince yarım kalan seviye kaydı silinir (seviye düzeni değişti) */
  genV: number;
  /** İlk giriş öğretici rehberleri (görülenler: 'welcome', 'game', 'market', 'maps', 'daily') */
  seenGuides?: string[];
}

/** Seviye üretici sürümü (generator değişince artar) */
export const GEN_V = 2;
const KEY = 'floxi.progress.v1';

export const todayUTC = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);

export const defaultProgress = (): Progress => ({
  version: 2,
  level: 1,
  coins: 100,
  piggy: 0,
  stars: {},
  boosters: { undo: 5, hint: 3, pick: 2, extraSlot: 1 },
  colorBlind: false,
  speed: 'normal',
  lang: 'auto',
  owned: [],
  cosmetics: { ...DEFAULT_COSMETICS },
  sfx: true,
  haptics: true,
  fx: 'normal',
  daily: { lastDoneKey: null, streak: 0, stars: {} },
  ads: initialAdState(todayUTC()),
  skipRewarded: false,
  rescueAdsToday: { day: todayUTC(), count: 0 },
  starterOfferAt: 0,
  starterBought: false,
  removeAdsPrompted: false,
  processedPurchases: [],
  missions: null,
  weekly: null,
  notifAsked: false,
  showcase: [],
  mapsClaimed: [],
  savedLevel: null,
  lastSeenAt: Date.now(),
  gems: 20,
  cash: 1,
  walletLog: [],
  lives: initialLives(Date.now()),
  boosts: { infiniteLivesUntil: 0, coinX2Until: 0 },
  wheelDay: null,
  streakShield: 0,
  adMoney: { day: '', count: 0 },
  economyV: 2,
  genV: GEN_V,
  seenGuides: [],
});

interface Backend {
  get(): Promise<string | null>;
  set(v: string): void;
}

function makeBackend(): Backend {
  try {
    if (!hasNativeModule('NitroModules')) throw new Error('no-mmkv');
    // Yerel modül yoksa (Expo Go / web) burada hata fırlar.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
    const mmkv = createMMKV({ id: 'floxi' });
    return {
      async get() {
        const v = mmkv.getString(KEY);
        if (v !== undefined) return v;
        const old = await AsyncStorage.getItem(KEY).catch(() => null);
        if (old) mmkv.set(KEY, old);
        return old;
      },
      set(v) {
        mmkv.set(KEY, v);
      },
    };
  } catch {
    return {
      get: () => AsyncStorage.getItem(KEY).catch(() => null),
      set: (v) => {
        AsyncStorage.setItem(KEY, v).catch(() => {});
      },
    };
  }
}

let backend: Backend | null = null;
const store = () => (backend ??= makeBackend());

export async function loadProgress(): Promise<Progress> {
  try {
    const raw = await store().get();
    if (!raw) return defaultProgress();
    const saved = JSON.parse(raw);
    const d = defaultProgress();
    const p = { ...d, ...saved, version: 2 } as Progress;
    p.level = Math.max(1, Number(p.level) || 1);
    p.boosters = { ...d.boosters, ...saved.boosters };
    p.daily = { ...d.daily, ...saved.daily };
    p.cosmetics = { ...d.cosmetics, ...saved.cosmetics };
    if (!Array.isArray(p.mapsClaimed)) p.mapsClaimed = [];
    if (!p.savedLevel || typeof p.savedLevel.id !== 'string' || !p.savedLevel.s) p.savedLevel = null;
    if (!Array.isArray(p.showcase)) p.showcase = [];
    p.showcase = p.showcase.filter((k) => typeof k === 'string').slice(-3);
    if (!(p.speed in SPEED_MS)) p.speed = 'normal';
    if (!FX_LEVELS.includes(p.fx)) p.fx = 'normal';
    p.sfx = p.sfx !== false;
    p.haptics = p.haptics !== false;
    if (!['auto', 'tr', 'en'].includes(p.lang)) p.lang = 'auto';
    p.ads = { ...initialAdState(todayUTC()), ...saved.ads, firstSession: !saved.ads };
    // Üç paralı ekonomi: eski kayıtlara hoş geldin hediyesi (20 elmas + 1 kağıt para) bir kez
    if (!saved.economyV) {
      p.gems = 20;
      p.cash = 1;
      p.economyV = 1;
    }
    // Kumbara coin yerine elmas biriktirir: eski coin birikimi (seviye başına 15) elmasa çevrilir
    // Tek tek atış + yeni zorluk: seviye düzenleri değişti, eski yarım seviye kaydı geçersiz
    if (saved.genV !== GEN_V) {
      p.savedLevel = null;
      p.genV = GEN_V;
    }
    if ((Number(p.economyV) || 0) < 2) {
      p.piggy = Math.min(300, Math.floor((Number(p.piggy) || 0) / 15));
      p.economyV = 2;
    }
    const num = (v: unknown, def: number) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : def);
    p.gems = num(p.gems, 0);
    p.cash = num(p.cash, 0);
    if (!Array.isArray(p.walletLog)) p.walletLog = [];
    if (!p.lives || !Number.isFinite(p.lives.count) || !Number.isFinite(p.lives.since)) p.lives = initialLives(Date.now());
    p.boosts = { ...d.boosts, ...saved.boosts };
    if (!p.adMoney || typeof p.adMoney.day !== 'string') p.adMoney = d.adMoney;
    p.streakShield = num(p.streakShield, 0);
    return p;
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(p: Progress): void {
  try {
    store().set(JSON.stringify({ ...p, lastSeenAt: Math.max(p.lastSeenAt, Date.now()) }));
  } catch {}
}

/** Saat geri alınmışsa en son görülen zamanı kullan. */
export const trustedNow = (p: Progress): number => Math.max(Date.now(), p.lastSeenAt);
