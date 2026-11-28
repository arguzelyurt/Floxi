// Haftalık görevler: 3 görev, pazartesi 00:00'da (yerel) yenilenir. Ödül elmas + 1 kağıt para;
// hafta bitene kadar alınabilir, toplanmayan ödül silinir. Saf mantık (test edilir).

import { hashSeed, mulberry32, shuffle } from './rng';
import { t } from '../i18n';
import { CASH_REWARD } from './prices';

export type WeeklyKind = 'win' | 'pixels' | 'clean' | 'threeStar' | 'hard' | 'dailyDays' | 'map';

export interface WeeklyMission {
  kind: WeeklyKind;
  target: number;
  gems: number;
  cash: number;
}

export interface WeeklyState {
  week: string; // pazartesinin yerel tarihi
  missions: WeeklyMission[];
  progress: number[];
  claimed: boolean[];
  missed?: number;
}

const W = (kind: WeeklyKind, target: number, gems: number): WeeklyMission => ({ kind, target, gems, cash: CASH_REWARD.weekly });

export const WEEKLY_POOL: WeeklyMission[] = [
  W('win', 35, 15),
  W('pixels', 4000, 15),
  W('clean', 120, 12),
  W('threeStar', 10, 15),
  W('hard', 3, 12),
  W('dailyDays', 5, 20),
  W('map', 1, 10),
];

export const WEEKLY_COUNT = 3;

export const WEEKLY_ICON: Record<WeeklyKind, 'flag' | 'pixels' | 'spark' | 'star' | 'bolt' | 'tab-daily' | 'chest-gold'> = {
  win: 'flag',
  pixels: 'pixels',
  clean: 'spark',
  threeStar: 'star',
  hard: 'bolt',
  dailyDays: 'tab-daily',
  map: 'chest-gold',
};

export function weeklyFor(week: string): WeeklyMission[] {
  return shuffle(WEEKLY_POOL, mulberry32(hashSeed(`floxi-weekly-${week}`))).slice(0, WEEKLY_COUNT);
}

export function freshWeekly(week: string): WeeklyState {
  const missions = weeklyFor(week);
  return { week, missions, progress: missions.map(() => 0), claimed: missions.map(() => false) };
}

export const weeklyDone = (s: WeeklyState, i: number) => s.progress[i] >= s.missions[i].target;
export const canClaimWeekly = (s: WeeklyState, i: number) => weeklyDone(s, i) && !s.claimed[i];
export const weeklyReady = (s: WeeklyState) => s.missions.some((_, i) => canClaimWeekly(s, i));

export function ensureWeekly(s: WeeklyState | null | undefined, week: string): WeeklyState {
  if (s && s.week === week) return s;
  const fresh = freshWeekly(week);
  const missed = s ? s.missions.filter((_, i) => canClaimWeekly(s, i)).length : 0;
  return missed ? { ...fresh, missed } : fresh;
}

export interface WeeklyEvent {
  stars: number;
  hard: boolean;
  pixels?: number;
  clean?: number;
  /** Günlük Mozaik günün ilk bitirişi */
  firstDaily?: boolean;
  /** Bu seviyeyle bir harita bitti */
  mapDone?: boolean;
  /** Normal seviye mi (Günlük Mozaik değil) */
  level?: boolean;
}

export function applyWeekly(s: WeeklyState, e: WeeklyEvent): WeeklyState {
  const progress = s.missions.map((m, i) => {
    let add = 0;
    if (m.kind === 'win' && e.level) add = 1;
    if (m.kind === 'pixels') add = e.pixels ?? 0;
    if (m.kind === 'clean') add = e.clean ?? 0;
    if (m.kind === 'threeStar' && e.level && e.stars === 3) add = 1;
    if (m.kind === 'hard' && e.level && e.hard) add = 1;
    if (m.kind === 'dailyDays' && e.firstDaily) add = 1;
    if (m.kind === 'map' && e.mapDone) add = 1;
    return Math.min(m.target, s.progress[i] + add);
  });
  return progress.every((v, i) => v === s.progress[i]) ? s : { ...s, progress };
}

export function claimWeekly(s: WeeklyState, i: number): { state: WeeklyState; gems: number; cash: number } {
  if (!canClaimWeekly(s, i)) return { state: s, gems: 0, cash: 0 };
  const claimed = s.claimed.slice();
  claimed[i] = true;
  return { state: { ...s, claimed }, gems: s.missions[i].gems, cash: s.missions[i].cash };
}

export function weeklyLabel(m: WeeklyMission): string {
  return t(`weekly.${m.kind}`, { n: m.target });
}
