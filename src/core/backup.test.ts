/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { applyBackup, b64urlDecode, b64urlEncode, hmacSha256, makeBackupCode, readBackupCode, sha256, utf8 } from './backup';
import type { Progress } from '../game/storage';

const prog = (extra: Partial<Progress> = {}): Progress =>
  ({
    level: 42, coins: 900, gems: 55, cash: 4, piggy: 12, streakShield: 1,
    stars: { '1': 3, '2': 2 }, boosters: { undo: 5, hint: 3, pick: 2, extraSlot: 1 },
    owned: ['theme:gunes', 'sound:cam'],
    cosmetics: { theme: 'theme:gunes', flox: 'flox:damla', cells: 'cells:klasik', trail: 'trail:standart', beam: 'beam:standart', pop: 'pop:standart', pedestal: 'pedestal:sade', sound: 'sound:cam' },
    daily: { lastDoneKey: '2026-12-02', streak: 3, stars: { '2026-12-02': 3 } },
    showcase: ['a'], mapsClaimed: [0, 1], wheelDay: '2026-12-03', seenGuides: ['welcome'],
    colorBlind: false, sfx: true, haptics: false, fx: 'high', speed: 'fast', lang: 'tr',
    ads: { removeAds: false }, skipRewarded: false, starterBought: false, processedPurchases: [],
    savedLevel: { id: 'x', s: {} }, lives: { count: 5, since: 0 },
    ...extra,
  }) as unknown as Progress;

test('sha256 ve HMAC Node ile aynı sonucu verir', () => {
  for (const s of ['', 'abc', 'ç'.repeat(40), 'x'.repeat(200)]) {
    assert.equal(Buffer.from(sha256(utf8(s))).toString('hex'), createHash('sha256').update(s).digest('hex'));
    assert.equal(Buffer.from(hmacSha256(utf8('anahtar'), utf8(s))).toString('hex'), createHmac('sha256', 'anahtar').update(s).digest('hex'));
  }
});

test('base64url gidiş-dönüş', () => {
  for (const n of [0, 1, 2, 3, 4, 100]) {
    const b = new Uint8Array(n).map((_, i) => (i * 37) & 255);
    assert.deepEqual(b64urlDecode(b64urlEncode(b)), b);
  }
});

test('yedek gidiş-dönüş: ilerleme ve bakiye geri gelir, satın alım hakları gelmez', () => {
  const code = makeBackupCode(prog());
  const data = readBackupCode(`Floxi yedek kodu:\n\n${code}\n`);
  assert.ok(data);
  const fresh = prog({ level: 1, coins: 100, gems: 20, cash: 1, owned: [], stars: {}, ads: { removeAds: true } as never, skipRewarded: true });
  const out = applyBackup(fresh, data!);
  assert.equal(out.level, 42);
  assert.equal(out.gems, 55);
  assert.equal(out.cash, 4);
  assert.deepEqual(out.owned, ['theme:gunes', 'sound:cam']);
  assert.equal(out.cosmetics.sound, 'sound:cam');
  assert.equal(out.stars['1'], 3);
  assert.equal(out.fx, 'high');
  assert.equal(out.savedLevel, null);
  // satın alım hakları bu telefondakiyle kalır; yedekten gelmez
  assert.equal((out.ads as { removeAds: boolean }).removeAds, true);
  assert.equal(out.skipRewarded, true);
  assert.equal(readBackupCode(makeBackupCode(prog()))!.level, 42);
  const raw = Buffer.from(code.split('.')[1], 'base64url').toString();
  for (const k of ['removeAds', 'skipRewarded', 'starterBought', 'processedPurchases', 'ads']) assert.ok(!raw.includes(`"${k}"`), k);
});

test('değiştirilmiş ya da bozuk kod reddedilir', () => {
  const code = makeBackupCode(prog());
  const [p, body, sig] = code.split('.');
  const json = JSON.parse(Buffer.from(body, 'base64url').toString());
  json.gems = 999999;
  const forged = `${p}.${Buffer.from(JSON.stringify(json)).toString('base64url')}.${sig}`;
  assert.equal(readBackupCode(forged), null);
  assert.equal(readBackupCode(`${p}.${body}.${'0'.repeat(32)}`), null);
  assert.equal(readBackupCode(code.slice(0, -3)), null);
  assert.equal(readBackupCode('merhaba'), null);
  assert.equal(readBackupCode(''), null);
});

test('imzalı ama saçma değerler sınırlanır', () => {
  const data = readBackupCode(makeBackupCode(prog({ gems: -5, level: 99999999, coins: Infinity as never })))!;
  assert.equal(data.gems, 0);
  assert.equal(data.level, 1000);
  assert.equal(data.coins, 0);
});
