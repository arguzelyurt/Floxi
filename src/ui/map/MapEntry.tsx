// Ana sayfadaki haritaya giriş: küçük, hareketli bir "Ray Adaları" şeridi. Önceki, bulunduğun ve
// sıradaki ada inip kalkar; flox'lar raydan bulunduğun adaya akar; bayrak dalgalanır, sıradaki ada
// bulut altında kilitli. Dokununca haritalar açılır.
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { flatten, Pt } from '../../core/mapLayout';
import { MAPS, mapComplete, mapProgress } from '../../core/maps';
import { firstPictureLevel, islandTheme, pictureAt } from '../../game/mapThemes';
import { t } from '../../i18n';
import PixelArt from '../PixelArt';
import { mapName } from '../MapsScreen';
import { Beads } from './Beads';
import { Bird, Chest, Cloud, IslandBody, Lock } from './Island';
import { C, Sky } from './look';
import { Fly, Move, useReduceMotion } from './motion';
import { Rail } from './Rail';
import { useAppSize } from '../layout';

const H = 150;

export default function MapEntry({ level, onPress }: { level: number; onPress(): void }) {
  const { width } = useAppSize();
  const W = width - 40;
  const still = useReduceMotion();
  const cur = Math.max(0, MAPS.findIndex((m) => !mapComplete(m, level)));
  const m = MAPS[cur];
  const pr = mapProgress(m, level);
  const slots = [cur - 1, cur, cur + 1];
  const xs = [W * 0.17, W * 0.5, W * 0.83];
  const ys = [84, 72, 88];
  const pts = useMemo<Pt[]>(() => {
    const p = xs.map((x, i) => ({ x, y: ys[i] + 6 }));
    const segs = p.slice(1).map((b, i) => {
      const a = p[i];
      const dx = (b.x - a.x) / 2;
      return { kind: 'cubic' as const, c1: { x: a.x + dx, y: a.y - 26 }, c2: { x: b.x - dx, y: b.y - 26 }, to: b };
    });
    return flatten({ x: -10, y: p[0].y + 10 }, [{ kind: 'line', to: p[0] }, ...segs, { kind: 'line', to: { x: W + 10, y: p[2].y + 10 } }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W]);
  const toCur = useMemo(() => {
    let best = 0;
    pts.forEach((q, i) => {
      if (Math.hypot(q.x - xs[1], q.y - ys[1] - 6) < Math.hypot(pts[best].x - xs[1], pts[best].y - ys[1] - 6)) best = i;
    });
    return pts.slice(0, best + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pts]);

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t('maps.title')}: ${mapName(m.key)} ${pr.done}/${pr.total}`}>
      <View style={[styles.box, { width: W, height: H }]}>
        <Sky />
        <Fly width={W} ms={9000} top={30} off={still}>
          <Bird color="#FF5A6E" />
        </Fly>
        <Fly width={W} ms={12000} phase={0.5} top={56} off={still}>
          <Bird color={C.gold} />
        </Fly>
        <Rail pts={pts} color={C.track} width={9} ties={C.ties} spacing={6} />
        <Rail pts={toCur} color={C.gold} width={2.5} dash spacing={7} />
        <Beads pts={toCur} count={3} ms={4200} size={11} off={still} />

        {slots.map((idx, k) => {
          if (idx < 0 || idx >= MAPS.length) return null;
          const mm = MAPS[idx];
          const th = islandTheme(idx);
          const now = k === 1;
          const locked = k === 2;
          const w = now ? 104 : 78;
          const pic = pictureAt(firstPictureLevel(mm));
          const cells = pic.cells.filter((x) => x >= 0).length;
          return (
            <Move
              key={idx}
              kind="bob"
              ms={now ? 2400 : 3200}
              phase={k * 0.33}
              amp={now ? 5 : 4}
              off={still}
              style={{ position: 'absolute', left: xs[k] - w / 2, top: ys[k] - (now ? 46 : 30), width: w, alignItems: 'center', opacity: locked ? 0.85 : 1 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginBottom: -4, zIndex: 2 }}>
                {!locked && <PixelArt pic={pic} size={now ? 34 : 24} filled={now ? Math.round((cells * pr.done) / pr.total) : undefined} />}
                {now && (
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                    <View style={{ width: 2, height: 38, backgroundColor: '#D4D1ED' }} />
                    <Move kind="sway" ms={1000} off={still} style={{ transformOrigin: 'left' }}>
                      <View style={{ width: 18, height: 11, backgroundColor: C.gold }} />
                    </Move>
                  </View>
                )}
              </View>
              {now && (
                <Move
                  kind="ring"
                  ms={1600}
                  off={still}
                  style={{ position: 'absolute', left: 0, top: 34 + 4, width: w, height: Math.round(w * 0.27), borderRadius: w, borderWidth: 2, borderColor: C.gold }}
                />
              )}
              <IslandBody w={w} top={locked ? C.lockedTop : th.top} rock={locked ? C.lockedRock : th.rock} glow={now} />
              {locked && (
                <>
                  <Move kind="wiggle" ms={2600} off={still} style={{ position: 'absolute', top: -12 }}>
                    <Lock size={24} />
                  </Move>
                  <Move kind="drift" ms={5000} amp={10} off={still} style={{ position: 'absolute', left: -14, top: 8 }}>
                    <Cloud w={70} opacity={0.32} />
                  </Move>
                </>
              )}
            </Move>
          );
        })}

        <View style={styles.head}>
          <Text style={styles.name} numberOfLines={1}>
            {cur + 1}. {mapName(m.key)}
          </Text>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: `${(pr.done / pr.total) * 100}%` }]} />
          </View>
          <Text style={styles.count}>
            {pr.done}/{pr.total}
          </Text>
        </View>
        <Move kind="hop" ms={1600} amp={4} off={still} style={{ position: 'absolute', right: 12, top: 10 }}>
          <Chest size={30} />
        </Move>
        <Move kind="pulse" ms={1100} off={still} style={styles.enter}>
          <Text style={styles.enterText}>{t('maps.enter')} ▶</Text>
        </Move>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 24, overflow: 'hidden', borderBottomWidth: 5, borderBottomColor: '#9CCBE8' },
  head: { position: 'absolute', left: 12, top: 10, right: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: '#FFFFFF', fontSize: 16, fontFamily: 'Nunito_900Black', flexShrink: 1, textShadowColor: 'rgba(0,60,120,0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  bar: { flex: 1, maxWidth: 90, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: C.gold },
  count: { color: '#FFFFFF', fontSize: 13, fontFamily: 'Nunito_900Black', textShadowColor: 'rgba(0,60,120,0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  enter: { position: 'absolute', right: 12, bottom: 12, backgroundColor: '#FFD23D', borderRadius: 14, paddingHorizontal: 16, minHeight: 36, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: '#D9A400' },
  enterText: { color: '#2A1C00', fontSize: 15, fontFamily: 'Nunito_900Black' },
});
