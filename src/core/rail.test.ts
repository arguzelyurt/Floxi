import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelFor } from './generator';
import { applyMove, conveyorPath, initialState, legalMoves, Level, State } from './rules';
import { mulberry32 } from './rng';
import { finish, isIdle, launch, MAX_ON_RAIL, railFrom, RailState, tick } from './rail';

const core = (s: State) => ({
  cells: s.cells,
  lanes: s.lanes,
  dock: s.dock,
  dockSize: s.dockSize,
  status: s.status,
  launches: s.launches,
  parked: s.parked,
  cleared: s.cleared,
  overflow: s.overflow,
});

test('tek tek oynanınca ray, sıralı kurallarla birebir aynı sonucu verir', () => {
  for (const n of [1, 4, 8, 12, 18, 26, 40]) {
    const level = levelFor(n);
    for (let seed = 0; seed < 6; seed++) {
      const rng = mulberry32(seed + n * 31);
      let s = initialState(level);
      let r = railFrom(initialState(level));
      for (let k = 0; k < 200 && s.status === 'playing'; k++) {
        const ms = legalMoves(level, s);
        const m = ms[Math.floor(rng() * ms.length)];
        s = applyMove(level, s, m).state;
        r = finish(level, launch(level, r, m));
        assert.ok(isIdle(r));
        assert.deepEqual(core(r.s), core(s), `L${n} seed ${seed} hamle ${k}`);
      }
    }
  }
});

function ticks(level: Level, r: RailState, n: number) {
  let cur = r;
  for (let i = 0; i < n; i++) cur = tick(level, cur);
  return cur;
}

test('rayda en fazla 4 flox olabilir; 5. flox gönderilemez', () => {
  assert.equal(MAX_ON_RAIL, 4);
  const level = levelFor(30);
  let r = railFrom(initialState(level));
  for (let k = 0; k < 4; k++) {
    const open = r.s.lanes.findIndex((l, li) => l.length > 0 && !(level.locks ?? []).some((x) => x.lane === li));
    if (open < 0) break;
    r = launch(level, r, { from: 'lane', index: open });
  }
  if (r.riders.length + r.queue.length === 4) {
    const before = r.s.launches;
    const open = r.s.lanes.findIndex((l, li) => l.length > 0 && !(level.locks ?? []).some((x) => x.lane === li));
    if (open >= 0) {
      const again = launch(level, r, { from: 'lane', index: open });
      assert.equal(again, r);
      assert.equal(again.s.launches, before);
    }
  }
  assert.ok(r.riders.length + r.queue.length <= 4);
  // Tur bitince yeni flox atılabilir
  r = finish(level, r);
  if (r.s.status === 'playing') {
    const before = r.s.launches;
    const lane = r.s.lanes.findIndex((l, li) => l.length > 0 && !(level.locks ?? []).some((x) => x.lane === li));
    if (lane >= 0) assert.equal(launch(level, r, { from: 'lane', index: lane }).s.launches, before + 1);
  }
});

test('geri al: durum kopyası değişmez (saf fonksiyonlar)', () => {
  const level = levelFor(12);
  const r0 = railFrom(initialState(level));
  const copy = JSON.stringify(r0);
  const r1 = launch(level, r0, { from: 'lane', index: 0 });
  ticks(level, r1, 5);
  assert.equal(JSON.stringify(r0), copy);
});
