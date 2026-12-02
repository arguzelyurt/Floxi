import React from 'react';
import { View } from 'react-native';
import { Picture } from '../core/pictures';
import { EMPTY } from '../core/rules';
import { COLORS, UI } from '../game/palette';

/** Küçük piksel resim. silhouette: renksiz (henüz açılmamış) gösterim.
 * filled: yalnız ilk `filled` dolu piksel renkli, gerisi silüet (harita ilerlemesi). */
export default function PixelArt({
  pic,
  size,
  silhouette,
  filled,
}: {
  pic: Picture;
  size: number;
  silhouette?: boolean;
  filled?: number;
}) {
  const cs = Math.floor(size / Math.max(pic.w, pic.h));
  let k = 0;
  return (
    <View style={{ width: cs * pic.w, height: cs * pic.h }}>
      {Array.from({ length: pic.h }, (_, y) => (
        <View key={y} style={{ flexDirection: 'row' }}>
          {Array.from({ length: pic.w }, (_, x) => {
            const c = pic.cells[y * pic.w + x];
            const lit = c !== EMPTY && (filled === undefined || k++ < filled);
            return (
              <View
                key={x}
                style={{
                  width: cs,
                  height: cs,
                  backgroundColor: c === EMPTY ? 'transparent' : silhouette || !lit ? UI.secret : COLORS[c],
                  borderRadius: cs / 5,
                  borderWidth: c !== EMPTY && lit && !silhouette ? (c === 8 ? 0.9 : 0.4) : 0,
                  borderColor: c === 8 ? 'rgba(42,37,80,0.28)' : 'rgba(42,37,80,0.08)',
                }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}
