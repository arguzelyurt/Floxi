import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyWin, breakRun, canClaimChest, chestCash, claimMission, ensureMissions, freshMissions, MISSIONS_PER_DAY, MissionState } from './missions';
import { applyWeekly, canClaimWeekly, claimWeekly, ensureWeekly, freshWeekly, WEEKLY_COUNT } from './weekly';
import { initialState, starLimits, starsFor } from './rules';
import { levelFor } from './generator';
import { COLORS } from '../game/palette';

const win = { stars: 3, launches: 10, usedHelp: false, isDaily: false, hard: false, pixels: 100, clean: 8 };

test('günlük görevler: 4 görev, toplanmayan ödül ertesi gün silinir ve hatırlatılır', () => {
  const s = freshMissions('2026-11-28');
  assert.equal(s.missions.length, MISSIONS_PER_DAY);
  const done: MissionState = { ...s, progress: s.missions.map((m) => m.target) };
  const next = ensureMissions(done, '2026-11-29');
  assert.equal(next.day, '2026-11-29');
  assert.ok((next.missed ?? 0) >= MISSIONS_PER_DAY);
  // Hepsi toplanınca toplam ödül
  let c = done;
  for (let i = 0; i < MISSIONS_PER_DAY; i++) c = claimMission(c, i).state;
  assert.equal(canClaimChest(c), true);
  assert.ok(chestCash('2026-11-28') === 0 || chestCash('2026-11-28') === 1);
});

test('yeni görev türleri: piksel, temiz atış, art arda kazanma', () => {
  let s: MissionState = {
    ...freshMissions('d'),
    missions: [
      { kind: 'pixels', target: 150, reward: 20 },
      { kind: 'clean', target: 10, reward: 20 },
      { kind: 'streak3', target: 3, reward: 20 },
      { kind: 'picture', target: 1, reward: 20 },
    ],
    progress: [0, 0, 0, 0],
    claimed: [false, false, false, false],
  };
  s = applyWin(s, win);
  s = applyWin(s, { ...win, picture: true });
  assert.deepEqual(s.progress, [150, 10, 2, 1]);
  s = breakRun(s);
  s = applyWin(s, win);
  assert.equal(s.progress[2], 2); // seri kırıldı, en iyi değer kalır
  s = applyWin(applyWin(s, win), win);
  assert.equal(s.progress[2], 3);
});

test('haftalık görevler: ilerleme, elmas + kağıt para, hafta değişince sıfır', () => {
  let w = freshWeekly('2026-11-23');
  assert.equal(w.missions.length, WEEKLY_COUNT);
  w = { ...w, missions: [{ kind: 'pixels', target: 200, gems: 15, cash: 1 }, { kind: 'map', target: 1, gems: 10, cash: 1 }, { kind: 'dailyDays', target: 2, gems: 20, cash: 1 }] };
  w = applyWeekly(w, { stars: 3, hard: false, pixels: 250, level: true, mapDone: true, firstDaily: true });
  assert.equal(canClaimWeekly(w, 0), true);
  assert.equal(canClaimWeekly(w, 2), false);
  const r = claimWeekly(w, 0);
  assert.deepEqual([r.gems, r.cash], [15, 1]);
  assert.equal(claimWeekly(r.state, 0).gems, 0);
  const next = ensureWeekly(r.state, '2026-11-30');
  assert.equal(next.week, '2026-11-30');
  assert.equal(next.missed, 1);
});

test('yıldız: seviyenin sınırına göre; sınırlar her seviyede var ve ulaşılabilir', () => {
  const st = { ...initialState({ id: 'x', w: 1, h: 1, cells: [0], lanes: [[{ color: 0, charge: 1 }]], dockSize: 1 }) };
  assert.equal(starsFor({ ...st, parked: 2 }, { par: 2 }), 3);
  assert.equal(starsFor({ ...st, parked: 4 }, { par: 2 }), 2);
  assert.equal(starsFor({ ...st, parked: 5 }, { par: 2 }), 1);
  for (const n of [4, 12, 30, 55]) {
    const l = levelFor(n);
    assert.ok(typeof l.par === 'number' && l.par >= 0 && l.par <= 8, `seviye ${n} par ${l.par}`);
    assert.equal(starLimits(l).two, l.par! + 2);
  }
});

test('renkler birbirinden açıkça ayrı (Lab uzaklığı ≥ 38)', () => {
  const lab = (h: string) => {
    const f = (c: number) => (c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92);
    const [r, g, b] = [1, 3, 5].map((i) => f(parseInt(h.slice(i, i + 2), 16) / 255));
    const X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
    const Y = r * 0.2126 + g * 0.7152 + b * 0.0722;
    const Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
    const q = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * q(Y) - 16, 500 * (q(X) - q(Y)), 200 * (q(Y) - q(Z))];
  };
  const L = COLORS.slice(0, 8).map(lab);
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) assert.ok(Math.hypot(...L[i].map((v, k) => v - L[j][k])) >= 38, `${COLORS[i]} ~ ${COLORS[j]}`);
});
