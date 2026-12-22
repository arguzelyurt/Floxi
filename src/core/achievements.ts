// Game Center başarımları. Kimlikler App Store Connect'te aynen açılmalı (docs/GAMECENTER.md).
// İlerleme kayıttan hesaplanır: güncellemeden önce oynayanlar da hak ettiklerini alır.

import { MAPS } from './maps';

export type Metric = 'levels' | 'perfect' | 'pictures' | 'maps' | 'streak';

export interface Achievement {
  id: string;
  metric: Metric;
  goal: number;
  points: number;
}

const a = (id: string, metric: Metric, goal: number, points: number): Achievement => ({ id: `floxi.ach.${id}`, metric, goal, points });

export const ACHIEVEMENTS: Achievement[] = [
  a('level_1', 'levels', 1, 5),
  a('level_10', 'levels', 10, 10),
  a('level_50', 'levels', 50, 20),
  a('level_100', 'levels', 100, 30),
  a('level_250', 'levels', 250, 50),
  a('level_500', 'levels', 500, 75),
  a('level_1000', 'levels', 1000, 100),
  a('perfect_10', 'perfect', 10, 10),
  a('perfect_50', 'perfect', 50, 30),
  a('perfect_200', 'perfect', 200, 75),
  a('pictures_5', 'pictures', 5, 20),
  a('pictures_25', 'pictures', 25, 50),
  a('pictures_100', 'pictures', 100, 100),
  a('map_1', 'maps', 1, 15),
  a('map_all', 'maps', MAPS.length, 100),
  a('streak_3', 'streak', 3, 10),
  a('streak_7', 'streak', 7, 30),
  a('streak_30', 'streak', 30, 75),
];

export interface AchievementSource {
  level: number;
  stars: Record<string, number>;
  daily: { streak: number };
}

export function metrics(p: AchievementSource): Record<Metric, number> {
  let perfect = 0;
  let pictures = 0;
  for (const [id, stars] of Object.entries(p.stars)) {
    const m = /^L(\d+)$/.exec(id);
    if (!m) continue;
    if (stars >= 3) perfect++;
    if (Number(m[1]) % 10 === 5) pictures++; // 5, 15, 25… resim seviyeleri
  }
  return {
    levels: p.level - 1,
    perfect,
    pictures,
    maps: MAPS.filter((m) => p.level > m.end).length,
    streak: p.daily.streak,
  };
}

/** Başlanmış başarımlar: { kimlik: yüzde } */
export function achievementProgress(p: AchievementSource): Record<string, number> {
  const have = metrics(p);
  const out: Record<string, number> = {};
  for (const x of ACHIEVEMENTS) {
    const percent = Math.min(100, Math.floor((100 * have[x.metric]) / x.goal));
    if (percent > 0) out[x.id] = percent;
  }
  return out;
}
