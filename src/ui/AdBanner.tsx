// Ekranın altındaki küçük banner (320x50). Oyun alanını ve düğmeleri kapatmaz; yeri ayrılmış bir
// şeritte durur. "Reklamsız" alınmışsa ya da reklam izni yoksa hiç görünmez. Yüklenemezse boş kalır.
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { TEST_ADS } from '../config';
import * as Ads from '../services/ads';
import { UI } from '../game/palette';

export const BANNER_H = 54;

/** Deneme/geliştirme derlemesinde banner yeri reklam gelmese de görünür */
const SHOW_SLOT = __DEV__ || TEST_ADS;

/** Banner için yer ayrılacak mı (reklamsız değil) */
export const bannerOn = (removeAds: boolean): boolean => !removeAds && (SHOW_SLOT || !!Ads.bannerSetup());

export default function AdBanner({ removeAds, reserve }: { removeAds: boolean; /** Yer hep ayrılsın (oyunda düzen kaymasın) */ reserve?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Yeni reklam birimlerinde ilk istekler boş dönebilir: 30 sn sonra yeniden dene
  useEffect(() => {
    if (!failed) return;
    const id = setTimeout(() => setFailed(false), 30_000);
    return () => clearTimeout(id);
  }, [failed]);
  if (removeAds) return null;
  const setup = Ads.bannerSetup();
  if (!SHOW_SLOT && (!setup || (failed && !reserve))) return null;
  return (
    <View style={{ height: BANNER_H, alignItems: 'center', justifyContent: 'center', backgroundColor: UI.bg }}>
      {SHOW_SLOT && !loaded && (
        <View style={{ position: 'absolute', width: 320, height: 50, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: UI.dim }}>
          <Text style={{ color: UI.dim, fontSize: 12 }}>BANNER 320×50</Text>
        </View>
      )}
      {setup && !failed && (
        <setup.lib.BannerAd
          unitId={setup.unitId}
          size={setup.lib.BannerAdSize.BANNER}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => setFailed(true)}
        />
      )}
    </View>
  );
}
