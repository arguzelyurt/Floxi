import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateLevel, levelFor, packLevel } from './generator';
import LEVEL_DATA from './levelData.json';
import { TOTAL_LEVELS } from './maps';

test('hazır seviyeler güncel (değilse: npm run levels)', () => {
  assert.equal(LEVEL_DATA.length, TOTAL_LEVELS);
  for (const n of [1, 5, 10, 18, 36, 55, 101, 250, 502, 999, 1000]) {
    const fresh = generateLevel(n);
    assert.deepEqual(JSON.parse(JSON.stringify(packLevel(levelFor(n)))), JSON.parse(JSON.stringify(packLevel(fresh))));
    assert.equal(levelFor(n).par, fresh.par);
  }
});
