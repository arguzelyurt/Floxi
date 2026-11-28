// Ekranın altındaki küçük banner (320x50). Oyun alanını ve düğmeleri kapatmaz; yeri ayrılmış bir
// şeritte durur. "Reklamsız" alınmışsa ya da reklam izni yoksa hiç görünmez. Yüklenemezse boş kalır.
import React, { useState } from 'react';
import { View } from 'react-native';
import * as Ads from '../services/ads';
import { UI } from '../game/palette';

export const BANNER_H = 54;

/** Banner gösterilebilir mi (reklamsız değil ve SDK hazır) */
export const bannerOn = (removeAds: boolean): boolean => !removeAds && !!Ads.bannerSetup();

export default function AdBanner({ removeAds, reserve }: { removeAds: boolean; /** Yer hep ayrılsın (oyunda düzen kaymasın) */ reserve?: boolean }) {
  const [failed, setFailed] = useState(false);
  const setup = removeAds ? null : Ads.bannerSetup();
  if (!setup) return null;
  const { lib, unitId } = setup;
  if (failed && !reserve) return null;
  return (
    <View style={{ height: BANNER_H, alignItems: 'center', justifyContent: 'center', backgroundColor: UI.bg }}>
      {!failed && (
        <lib.BannerAd
          unitId={unitId}
          size={lib.BannerAdSize.BANNER}
          onAdFailedToLoad={() => setFailed(true)}
        />
      )}
    </View>
  );
}
