// Günlük görevler. Saf mantık ve cihazda; görevler tarihten tohumla seçilir, herkese aynı
// görevler gelir. Günde 4 görev, biri "büyük görev" (iki kat hedef, elmas da verir).
// Dördü toplanınca toplam ödül sandığı açılır. Gün telefonun yerel saatine göre değişir;
// toplanmayan ödül silinir ve ertesi gün bir kez hatırlatılır.

import { hashSeed, mulberry32, shuffle } from './rng';
import { t } from '../i18n';
import { GEM_REWARD } from './prices';

export type MissionKind =
  | 'win'
  | 'threeStar'
  | 'noHelp'
  | 'daily'
  | 'launches'
  | 'hard'
  | 'pixels'
  | 'clean'
  | 'streak3'
  | 'picture';

export interface Mission {
  kind: MissionKind;
  target: number;
  reward: number; // coin
  /** Günün büyük görevi: elmas da verir */
  gems?: number;
}

export interface MissionState {
  day: string; // YYYY-MM-DD (yerel)
  missions: Mission[];
  progress: number[];
  claimed: boolean[];
  chestClaimed: boolean;
  /** Dünden toplanmadan silinen ödül sayısı (bir kez hatırlatılır) */
  missed?: number;
  /** Art arda kazanılan seviye (streak3 görevi için, gün içinde) */
  run?: number;
}

const POOL: Mission[] = [
  { kind: 'win', target: 3, reward: 20 },
  { kind: 'win', target: 5, reward: 35 },
  { kind: 'threeStar', target: 1, reward: 25 },
  { kind: 'threeStar', target: 2, reward: 40 },
  { kind: 'noHelp', target: 2, reward: 30 },
  { kind: 'daily', target: 1, reward: 25 },
  { kind: 'launches', target: 30, reward: 20 },
  { kind: 'launches', target: 60, reward: 35 },
  { kind: 'hard', target: 1, reward: 40 },
  { kind: 'pixels', target: 300, reward: 25 },
  { kind: 'pixels', target: 600, reward: 40 },
  { kind: 'clean', target: 15, reward: 25 },
  { kind: 'clean', target: 30, reward: 40 },
  { kind: 'streak3', target: 3, reward: 35 },
  { kind: 'picture', target: 1, reward: 30 },
];

/** Günde kaç görev */
export const MISSIONS_PER_DAY = 4;

/** Görevin ikonu (assets/icons) */
export const MISSION_ICON: Record<MissionKind, 'flag' | 'star' | 'shield' | 'tab-daily' | 'flox' | 'bolt' | 'pixels' | 'spark' | 'x2' | 'tab-album'> = {
  win: 'flag',
  threeStar: 'star',
  noHelp: 'shield',
  daily: 'tab-daily',
  launches: 'flox',
  hard: 'bolt',
  pixels: 'pixels',
  clean: 'spark',
  streak3: 'x2',
  picture: 'tab-album',
};

/** Toplam ödül sandığı: dört görev toplanınca */
export const MISSION_CHEST = { coins: 50, hint: 1 } as const;

/** Günlük sandıktan kağıt para çıkar mı (%50, güne göre sabit: herkese aynı, ekranda görünür) */
export const chestCash = (day: string): number => (hashSeed(`floxi-chest-cash-${day}`) % 2 === 0 ? 1 : 0);

/** Günün görevleri: aynı türden iki görev gelmez, en az biri "say" türünden (flox, piksel, temiz atış). */
export function missionsFor(day: string): Mission[] {
  const order = shuffle(POOL, mulberry32(hashSeed(`floxi-missions-${day}`)));
  const picked: Mission[] = [];
  const counting = (k: MissionKind) => k === 'launches' || k === 'pixels' || k === 'clean';
  const first = order.find((m) => counting(m.kind));
  if (first) picked.push(first);
  for (const m of order) {
    if (picked.some((p) => p.kind === m.kind)) continue;
    picked.push(m);
    if (picked.length === MISSIONS_PER_DAY) break;
  }
  // Biri "büyük görev": iki kat hedef, daha çok coin ve elmas (tek seferlik görevler hariç)
  let big = -1;
  for (let i = picked.length - 1; i >= 0; i--)
    if (picked[i].kind !== 'daily' && picked[i].kind !== 'picture' && picked[i].kind !== 'streak3') {
      big = i;
      break;
    }
  if (big >= 0) {
    const m = picked[big];
    picked[big] = { ...m, target: m.target * 2, reward: Math.round((m.reward * 1.5) / 5) * 5, gems: GEM_REWARD.bigMission };
  }
  return picked;
}

export function freshMissions(day: string): MissionState {
  const missions = missionsFor(day);
  return { day, missions, progress: missions.map(() => 0), claimed: missions.map(() => false), chestClaimed: false };
}

export const missionDone = (s: MissionState, i: number) => s.progress[i] >= s.missions[i].target;
export const canClaimMission = (s: MissionState, i: number) => missionDone(s, i) && !s.claimed[i];
export const canClaimChest = (s: MissionState) => s.claimed.every(Boolean) && !s.chestClaimed;
export const missionsLeft = (s: MissionState) => !s.chestClaimed && s.missions.some((_, i) => !missionDone(s, i));

/** Toplanabilir ama toplanmamış ödül sayısı (sandık dahil) */
export const unclaimedCount = (s: MissionState): number =>
  s.missions.filter((_, i) => canClaimMission(s, i)).length + (canClaimChest(s) ? 1 : 0);

/** Gün değiştiyse yeni görevler. Toplanmayan ödüller silinir; yeni gün bunu bir kez hatırlatır. */
export function ensureMissions(s: MissionState | null | undefined, day: string): MissionState {
  if (s && s.day === day && Array.isArray(s.missions) && s.missions.length === MISSIONS_PER_DAY) return s;
  const fresh = freshMissions(day);
  const missed = s && s.day !== day ? unclaimedCount(s) : 0;
  return missed ? { ...fresh, missed } : fresh;
}

export interface WinEvent {
  stars: number;
  launches: number;
  usedHelp: boolean;
  isDaily: boolean;
  hard: boolean;
  /** Seviyedeki piksel sayısı (kazanınca hepsi silinmiştir) */
  pixels?: number;
  /** Rıhtıma inmeden şarjını bitiren flox sayısı */
  clean?: number;
  /** Elle çizilmiş resim seviyesi */
  picture?: boolean;
}

/** Bir seviye (ya da Günlük Mozaik) kazanılınca görev ilerlemesi. */
export function applyWin(s: MissionState, e: WinEvent): MissionState {
  const run = e.isDaily ? (s.run ?? 0) : (s.run ?? 0) + 1;
  const progress = s.missions.map((m, i) => {
    let add = 0;
    if (m.kind === 'win') add = 1;
    if (m.kind === 'threeStar' && e.stars === 3) add = 1;
    if (m.kind === 'noHelp' && !e.usedHelp) add = 1;
    if (m.kind === 'daily' && e.isDaily) add = 1;
    if (m.kind === 'launches') add = e.launches;
    if (m.kind === 'hard' && e.hard && !e.isDaily) add = 1;
    if (m.kind === 'pixels') add = e.pixels ?? 0;
    if (m.kind === 'clean') add = e.clean ?? 0;
    if (m.kind === 'picture' && e.picture) add = 1;
    if (m.kind === 'streak3') return Math.min(m.target, Math.max(s.progress[i], run));
    return Math.min(m.target, s.progress[i] + add);
  });
  return progress.every((v, i) => v === s.progress[i]) && run === s.run ? s : { ...s, progress, run };
}

/** Seviye kaybedilince / baştan başlanınca art arda kazanma serisi sıfırlanır */
export const breakRun = (s: MissionState): MissionState => (s.run ? { ...s, run: 0 } : s);

export function claimMission(s: MissionState, i: number): { state: MissionState; coins: number; gems: number } {
  if (!canClaimMission(s, i)) return { state: s, coins: 0, gems: 0 };
  const claimed = s.claimed.slice();
  claimed[i] = true;
  return { state: { ...s, claimed }, coins: s.missions[i].reward, gems: s.missions[i].gems ?? 0 };
}

export function missionLabel(m: Mission): string {
  switch (m.kind) {
    case 'win':
      return t('mission.win', { n: m.target });
    case 'threeStar':
      return m.target === 1 ? t('mission.threeStar1') : t('mission.threeStarN', { n: m.target });
    case 'noHelp':
      return t('mission.noHelp', { n: m.target });
    case 'daily':
      return t('mission.daily');
    case 'launches':
      return t('mission.launches', { n: m.target });
    case 'hard':
      return m.target === 1 ? t('mission.hard') : t('mission.hardN', { n: m.target });
    case 'pixels':
      return t('mission.pixels', { n: m.target });
    case 'clean':
      return t('mission.clean', { n: m.target });
    case 'streak3':
      return t('mission.streak3', { n: m.target });
    case 'picture':
      return t('mission.picture');
  }
}
