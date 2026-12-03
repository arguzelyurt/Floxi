// Yedek kodu: ilerleme + bakiyeler imzalı tek bir metne dönüşür; telefon değişince yapıştırılır.
// Satın alım hakları (reklamsız, destekçi, başlangıç paketi) yedeğe girmez; onlar mağazadan "Geri yükle" ile gelir.
// İmza (HMAC-SHA256) sıradan düzenlemeyi engeller; anahtar uygulamada durduğu için kararlı biri aşabilir.

import type { Progress } from '../game/storage';

// --- SHA-256 / HMAC / base64 (bağımlılıksız; Node testlerinde de çalışır) ---
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256(data: Uint8Array): Uint8Array {
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const len = data.length;
  const total = (((len + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(total);
  buf.set(data);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor((len * 8) / 0x100000000));
  dv.setUint32(total - 4, (len * 8) >>> 0);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) odv.setUint32(i * 4, h[i]);
  return out;
}

export function hmacSha256(key: Uint8Array, msg: Uint8Array): Uint8Array {
  let k = key.length > 64 ? sha256(key) : key;
  const pad = new Uint8Array(64);
  pad.set(k);
  const ipad = pad.map((b) => b ^ 0x36);
  const opad = pad.map((b) => b ^ 0x5c);
  const inner = new Uint8Array(64 + msg.length);
  inner.set(ipad);
  inner.set(msg, 64);
  const outer = new Uint8Array(96);
  outer.set(opad);
  outer.set(sha256(inner), 64);
  return sha256(outer);
}

export function utf8(s: string): Uint8Array {
  const out: number[] = [];
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
}

export function fromUtf8(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; ) {
    const c = b[i++];
    let cp: number;
    if (c < 0x80) cp = c;
    else if (c < 0xe0) cp = ((c & 31) << 6) | (b[i++] & 63);
    else if (c < 0xf0) cp = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else cp = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    s += String.fromCodePoint(cp);
  }
  return s;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function b64urlEncode(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < b.length) s += B64[(n >> 6) & 63];
    if (i + 2 < b.length) s += B64[n & 63];
  }
  return s;
}
export function b64urlDecode(s: string): Uint8Array | null {
  if (/[^A-Za-z0-9_-]/.test(s) || s.length % 4 === 1) return null;
  const out: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const ch of s) {
    acc = (acc << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((acc >> bits) & 255);
      acc &= (1 << bits) - 1;
    }
  }
  return new Uint8Array(out);
}

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

// --- Yedek ---
const KEY = utf8(['flx', 'Q7m2Zr', 'v9Kd4Xs', 'T1pW8nL', 'bk-3'].join('|'));
const PREFIX = 'FLOXI1';
const MAX_CODE = 120_000;

export interface BackupData {
  savedAt: number;
  level: number;
  coins: number;
  gems: number;
  cash: number;
  piggy: number;
  streakShield: number;
  stars: Record<string, number>;
  boosters: Record<string, number>;
  owned: string[];
  cosmetics: Record<string, string>;
  daily: { lastDoneKey: string | null; streak: number; stars: Record<string, number> };
  showcase: string[];
  mapsClaimed: number[];
  wheelDay: string | null;
  seenGuides: string[];
  colorBlind: boolean;
  sfx: boolean;
  haptics: boolean;
  fx: string;
  speed: string;
  lang: string;
}

export function makeBackupCode(p: Progress, now = Date.now()): string {
  const d: BackupData = {
    savedAt: now,
    level: p.level, coins: p.coins, gems: p.gems, cash: p.cash, piggy: p.piggy, streakShield: p.streakShield,
    stars: p.stars, boosters: p.boosters, owned: p.owned, cosmetics: p.cosmetics, daily: p.daily,
    showcase: p.showcase, mapsClaimed: p.mapsClaimed, wheelDay: p.wheelDay, seenGuides: p.seenGuides ?? [],
    colorBlind: p.colorBlind, sfx: p.sfx, haptics: p.haptics, fx: p.fx, speed: p.speed, lang: p.lang,
  };
  const body = b64urlEncode(utf8(JSON.stringify(d)));
  const sig = hex(hmacSha256(KEY, utf8(`${PREFIX}.${body}`))).slice(0, 32);
  return `${PREFIX}.${body}.${sig}`;
}

const nat = (v: unknown, max = 1e9) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(0, Math.floor(Number(v)))) : 0);
const strs = (v: unknown, max: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length <= 64).slice(0, max) : [];
const numMap = (v: unknown, vmax: number): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 3000)) if (k.length <= 64) out[k] = nat(x, vmax);
  return out;
};

/** Yapıştırılan metinden yedek kodunu bulur, imzayı doğrular, alanları temizler. */
export function readBackupCode(text: string): BackupData | null {
  const m = text.match(/FLOXI1\.[A-Za-z0-9_-]+\.[0-9a-f]{32}/);
  if (!m || m[0].length > MAX_CODE) return null;
  const [, body, sig] = m[0].split('.');
  const want = hex(hmacSha256(KEY, utf8(`${PREFIX}.${body}`))).slice(0, 32);
  let diff = want.length ^ sig.length;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ (sig.charCodeAt(i) || 0);
  if (diff !== 0) return null;
  const raw = b64urlDecode(body);
  if (!raw) return null;
  try {
    const j = JSON.parse(fromUtf8(raw)) as Record<string, any>;
    const daily = j.daily ?? {};
    return {
      savedAt: nat(j.savedAt, 1e15),
      level: Math.max(1, nat(j.level, 1000)),
      coins: nat(j.coins), gems: nat(j.gems), cash: nat(j.cash), piggy: nat(j.piggy, 300), streakShield: nat(j.streakShield, 99),
      stars: numMap(j.stars, 3),
      boosters: numMap(j.boosters, 9999),
      owned: strs(j.owned, 600),
      cosmetics: Object.fromEntries(Object.entries(j.cosmetics ?? {}).filter(([k, v]) => typeof v === 'string' && k.length <= 20 && (v as string).length <= 64)) as Record<string, string>,
      daily: {
        lastDoneKey: typeof daily.lastDoneKey === 'string' ? daily.lastDoneKey.slice(0, 10) : null,
        streak: nat(daily.streak, 100000),
        stars: numMap(daily.stars, 3),
      },
      showcase: strs(j.showcase, 3),
      mapsClaimed: Array.isArray(j.mapsClaimed) ? j.mapsClaimed.map((x: unknown) => nat(x, 1000)).slice(0, 200) : [],
      wheelDay: typeof j.wheelDay === 'string' ? j.wheelDay.slice(0, 10) : null,
      seenGuides: strs(j.seenGuides, 20),
      colorBlind: j.colorBlind === true, sfx: j.sfx !== false, haptics: j.haptics !== false,
      fx: String(j.fx), speed: String(j.speed), lang: String(j.lang),
    };
  } catch {
    return null;
  }
}

/** Yedeği bu telefondaki ilerlemenin üstüne yazar. Satın alım hakları, canlar, görevler ve yarım seviye bu telefonda kalır. */
export function applyBackup(cur: Progress, d: BackupData): Progress {
  const boosters = { ...cur.boosters };
  for (const k of Object.keys(boosters) as (keyof typeof boosters)[]) if (k in d.boosters) boosters[k] = d.boosters[k];
  const cosmetics = { ...cur.cosmetics };
  for (const k of Object.keys(cosmetics) as (keyof typeof cosmetics)[]) if (typeof d.cosmetics[k] === 'string') cosmetics[k] = d.cosmetics[k];
  return {
    ...cur,
    level: d.level, coins: d.coins, gems: d.gems, cash: d.cash, piggy: d.piggy, streakShield: d.streakShield,
    stars: d.stars, boosters, owned: d.owned, cosmetics, daily: d.daily,
    showcase: d.showcase, mapsClaimed: d.mapsClaimed, wheelDay: d.wheelDay, seenGuides: d.seenGuides,
    colorBlind: d.colorBlind, sfx: d.sfx, haptics: d.haptics,
    fx: (['low', 'normal', 'high'] as const).find((x) => x === d.fx) ?? cur.fx,
    speed: (['slow', 'normal', 'fast'] as const).find((x) => x === d.speed) ?? cur.speed,
    lang: (['auto', 'tr', 'en'] as const).find((x) => x === d.lang) ?? cur.lang,
    savedLevel: null,
  };
}
