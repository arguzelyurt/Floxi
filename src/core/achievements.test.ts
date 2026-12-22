import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS, achievementProgress } from './achievements';

test('başarımlar: Game Center sınırları (puan ≤100, toplam ≤1000, kimlikler tekil)', () => {
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);
  assert.ok(ACHIEVEMENTS.every((a) => a.points > 0 && a.points <= 100));
  assert.ok(ACHIEVEMENTS.reduce((s, a) => s + a.points, 0) <= 1000);
});

test('başarımlar: ilerleme kayıttan hesaplanır', () => {
  assert.deepEqual(achievementProgress({ level: 1, stars: {}, daily: { streak: 0 } }), {});
  const p = achievementProgress({ level: 6, stars: { L1: 3, L5: 2 }, daily: { streak: 3 } });
  assert.equal(p['floxi.ach.level_1'], 100);
  assert.equal(p['floxi.ach.level_10'], 50);
  assert.equal(p['floxi.ach.perfect_10'], 10);
  assert.equal(p['floxi.ach.pictures_5'], 20);
  assert.equal(p['floxi.ach.streak_3'], 100);
});
