// AdMob sarmalayıcı: izin formu, ödüllü reklam ve banner.
// Reklam ilkesi: ZORUNLU REKLAM YOK. Geçiş (tam ekran) reklamı gösterilmez; oyunu hiçbir reklam
// durdurmaz. Yalnız ekranın altında küçük bir banner (oyun alanını kapatmaz, "Reklamsız" ile kalkar)
// ve oyuncunun kendi seçtiği ödüllü videolar var.
//
// Expo Go ve web'de yerel modül yok: o zaman "available" false olur. Geliştirme sırasında
// ödüllü reklam akışı test edilebilsin diye __DEV__ modunda ödül 1 sn sonra simüle edilir.

import { Platform } from 'react-native';
import { TEST_ADS } from '../config';
import { hasNativeModule } from './native';

// Yayına çıkmadan önce AdMob panelinden alınan gerçek kimliklerle değiştir.
// Geliştirme derlemelerinde her zaman Google'ın test kimlikleri kullanılır.
const PROD_UNITS = {
  ios: {
    interstitial: '' /* kullanılmıyor */,
    rewarded: 'ca-app-pub-4834249348009030/7347684460',
    banner: 'ca-app-pub-4834249348009030/5544869393',
  },
  android: {
    interstitial: '' /* kullanılmıyor */,
    rewarded: 'ca-app-pub-4834249348009030/1687504530',
    banner: 'ca-app-pub-4834249348009030/3000586206',
  },
};

type Lib = typeof import('react-native-google-mobile-ads');
type Rewarded = import('react-native-google-mobile-ads').RewardedAd;

let lib: Lib | null = null;
let rewarded: Rewarded | null = null;
let initStarted = false;
let canRequestAds = false;
let privacyOptionsRequired = false;

function loadLib(): Lib | null {
  if (Platform.OS === 'web' || !hasNativeModule('RNGoogleMobileAdsModule')) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-google-mobile-ads') as Lib;
  } catch {
    return null;
  }
}

function units(l: Lib) {
  if (__DEV__ || TEST_ADS) return { interstitial: l.TestIds.INTERSTITIAL, rewarded: l.TestIds.REWARDED, banner: l.TestIds.BANNER };
  return Platform.OS === 'ios' ? PROD_UNITS.ios : PROD_UNITS.android;
}

function loadRewarded(l: Lib) {
  const ad = l.RewardedAd.createForAdRequest(units(l).rewarded);
  ad.addAdEventListener(l.AdEventType.ERROR, () => setTimeout(() => loadRewarded(l), 30_000));
  ad.load();
  rewarded = ad;
}

/**
 * Açılışta bir kez: önce izin formu (AB/İngiltere'de gösterilir), sonra iOS'ta ATT izni,
 * sonra SDK başlatma ve ilk reklamların yüklenmesi. Reklamsız alanlar için yalnızca izin formu gerekmez.
 */
export async function initAds(removeAds: boolean): Promise<void> {
  if (initStarted) return;
  initStarted = true;
  lib = loadLib();
  if (!lib) return;
  try {
    const info = await lib.AdsConsent.gatherConsent();
    canRequestAds = info.canRequestAds;
    privacyOptionsRequired =
      info.privacyOptionsRequirementStatus === lib.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
  } catch {
    // İzin akışı hata verirse (ağ yok vb.) önceki oturumun kararına bakılır.
    try {
      canRequestAds = (await lib.AdsConsent.getConsentInfo()).canRequestAds;
    } catch {
      canRequestAds = false;
    }
  }
  if (TEST_ADS) canRequestAds = true; // test reklamları izin formuna bağlı değil
  if (!canRequestAds) return;

  if (Platform.OS === 'ios') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const att = require('expo-tracking-transparency') as typeof import('expo-tracking-transparency');
      await att.requestTrackingPermissionsAsync();
    } catch {}
  }

  try {
    // Genel izleyici: reklam içeriği en fazla "PG" seviyesinde (mağaza yaş sınıfı 4+/Herkes ile uyumlu)
    await lib
      .MobileAds()
      .setRequestConfiguration({ maxAdContentRating: lib.MaxAdContentRating.PG })
      .catch(() => {});
    await lib.MobileAds().initialize();
    // Geçiş reklamı yüklenmez (zorunlu reklam yok). Yalnız ödüllü video; banner kendi bileşeninde yüklenir.
    void removeAds;
    loadRewarded(lib);
  } catch {}
}

export const adsAvailable = () => !!lib && canRequestAds;
export const interstitialReady = () => false;
export const rewardedReady = () => !!rewarded?.loaded || (!adsAvailable() && __DEV__);
export const needsPrivacyOptions = () => privacyOptionsRequired;

export async function showPrivacyOptions(): Promise<void> {
  if (!lib) return;
  try {
    await lib.AdsConsent.showPrivacyOptionsForm();
  } catch {}
}

/** Banner için kütüphane ve birim (reklam izni yoksa null) */
export function bannerSetup(): { lib: Lib; unitId: string } | null {
  if (!lib || !canRequestAds) return null;
  return { lib, unitId: units(lib).banner };
}

/** Geçiş reklamı kullanılmıyor (zorunlu reklam yok); eski çağrılar için her zaman false. */
export async function showInterstitial(): Promise<boolean> {
  return false;
}

/** true = oyuncu ödülü hak etti (videoyu sonuna kadar izledi). */
export async function showRewarded(): Promise<boolean> {
  const l = lib;
  const ad = rewarded;
  if (!l || !ad || !canRequestAds) {
    // Geliştirme simülasyonu (Expo Go / web).
    if (__DEV__) return new Promise((r) => setTimeout(() => r(true), 1000));
    return false;
  }
  if (!ad.loaded) return false;
  return new Promise((resolve) => {
    let earned = false;
    const offEarn = ad.addAdEventListener(l.RewardedAdEventType.EARNED_REWARD, () => {
      earned = true;
    });
    const offClose = ad.addAdEventListener(l.AdEventType.CLOSED, () => {
      offEarn();
      offClose();
      loadRewarded(l); // bir sonrakini hazırla
      resolve(earned);
    });
    ad.show().catch(() => {
      offEarn();
      offClose();
      resolve(false);
    });
  });
}

/** Eski arayüz: geçiş reklamı olmadığı için bir şey yapmaz. */
export function dropInterstitial() {}
