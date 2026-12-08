// Satın alınan görünümlerin çizimi: flox, piksel, iz, isabet ışını, patlama.
// Hepsi düz View/Text ile çizilir; her stil aşağıdaki tablolarda bir satırdır.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, SYMBOLS, UI } from '../game/palette';
import type { BeamStyle, CellStyle, FloxStyle, PopStyle, TrailStyle } from '../game/skins';

type Pt = { x: number; y: number };

const RAINBOW = ['#F03A3A', '#FF8C1A', '#FFE03A', '#36C93A', '#3FE4F2', '#1E6FF8', '#C050FF'];
const FIRE = ['#FFF3A0', '#FFC21A', '#FF7A00', '#F0321E', '#B0140A'];
const DRAGON = ['#E8FFB0', '#6CF04A', '#12C48A', '#0B7FA0', '#4B2BB0'];
const COSMIC = ['#FFFFFF', '#9FD0FF', '#7A6CFF', '#C24CFF', '#FF5CC8'];
const ICE = ['#FFFFFF', '#CFF4FF', '#7FD8FF', '#38A8F0'];
const GOLD = ['#FFF7C2', '#FFD84A', '#F0A800'];
const ELECTRIC = ['#FFFFFF', '#6CF2FF', '#2A7BFF'];
const PINK = ['#FFFFFF', '#FF9CC8', '#FF3D7F'];
const NEON = ['#FFFFFF', '#3DF5FF', '#B04CFF'];

const pick = (list: readonly string[], i: number, own: string) => (list.length ? list[Math.abs(i) % list.length] : own);

/** Yol üzerine ortalanmış simge */
function Glyph({ ch, x, y, size, color, opacity = 1, rotate = 0 }: { ch: string; x: number; y: number; size: number; color: string; opacity?: number; rotate?: number }) {
  const box = size * 1.5;
  return (
    <Text
      pointerEvents="none"
      allowFontScaling={false}
      style={{
        position: 'absolute', left: x - box / 2, top: y - box / 2, width: box, height: box, lineHeight: box,
        textAlign: 'center', fontSize: size, color, opacity,
        textShadowColor: 'rgba(30,20,60,0.55)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 },
        transform: [{ rotate: `${rotate}deg` }],
      }}
    >
      {ch}
    </Text>
  );
}

function Dot({ x, y, d, color, opacity = 1, border }: { x: number; y: number; d: number; color: string; opacity?: number; border?: string }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: d, backgroundColor: color, opacity, borderWidth: border ? Math.max(1.5, d * 0.14) : 0, borderColor: border }}
    />
  );
}

/** İki nokta arasında yuvarlak uçlu şerit */
function Bar({ a, b, w, color, opacity = 1 }: { a: Pt; b: Pt; w: number; color: string; opacity?: number }) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: (a.x + b.x) / 2 - (len + w) / 2, top: (a.y + b.y) / 2 - w / 2, width: len + w, height: w, borderRadius: w, backgroundColor: color, opacity, transform: [{ rotate: `${ang}rad` }] }}
    />
  );
}

// ───────────────────────── Flox izi ─────────────────────────

interface TrailDef {
  len: number;
  /** Şerit renkleri (baştan sona); boşsa flox rengi */
  colors: string[];
  /** Şerit kalınlığı (flox boyuna oran) */
  width: number;
  glyph?: string;
  glyphColors?: string[];
  /** Şeridin ortasında beyaz çekirdek */
  core?: boolean;
  /** Dış hale */
  glow?: string;
  /** Şerit yerine halkalar */
  rings?: boolean;
}

export const TRAILS: Record<TrailStyle, TrailDef> = {
  standart: { len: 3, colors: [], width: 0.5 },
  serit: { len: 6, colors: [], width: 0.8, core: true, glow: '#FFFFFF' },
  kalp: { len: 6, colors: PINK.slice(1), width: 0.45, glyph: '♥', glyphColors: PINK },
  kivilcim: { len: 6, colors: GOLD.slice(1), width: 0.4, glyph: '✦', glyphColors: GOLD },
  baloncuk: { len: 6, colors: ICE, width: 0.3, rings: true },
  kar: { len: 7, colors: ICE.slice(1), width: 0.55, glyph: '❄︎', glyphColors: ICE },
  nota: { len: 7, colors: ['#8A6CFF', '#C050FF'], width: 0.35, glyph: '♪', glyphColors: RAINBOW },
  cicek: { len: 7, colors: ['#7CD86C', '#36A93A'], width: 0.3, glyph: '✿', glyphColors: ['#FF8CC0', '#FFFFFF', '#FFD84A'] },
  kuyruk: { len: 9, colors: [], width: 0.95, core: true, glyph: '✦', glyphColors: ['#FFFFFF'] },
  gokkusagi: { len: 9, colors: RAINBOW, width: 1.05, core: true, glyph: '✦', glyphColors: ['#FFFFFF'] },
  alev: { len: 8, colors: FIRE, width: 1.05, glow: '#FF7A00', glyph: '▲', glyphColors: FIRE.slice(0, 3) },
  elektrik: { len: 8, colors: ELECTRIC.slice(1), width: 0.5, core: true, glow: '#6CF2FF', glyph: 'ϟ', glyphColors: ELECTRIC },
  yildiz: { len: 9, colors: ['#FFD84A', '#B04CFF'], width: 0.6, glyph: '★', glyphColors: ['#FFF7C2', '#FFD84A', '#FFFFFF'] },
  ejder: { len: 10, colors: DRAGON, width: 1.15, core: true, glow: '#6CF04A', glyph: '◆', glyphColors: DRAGON },
  galaksi: { len: 10, colors: COSMIC.slice(1), width: 1.1, core: true, glow: '#7A6CFF', glyph: '✦', glyphColors: COSMIC },
  altin: { len: 10, colors: GOLD, width: 1, core: true, glow: '#FFD84A', glyph: '◆', glyphColors: GOLD },
};

export const trailLength = (kind: TrailStyle) => (TRAILS[kind] ?? TRAILS.standart).len;

/** points[0] flox'un olduğu yer, sonrakiler geride kalan duraklar */
export function TrailView({ kind, points, size, color, now = 0, simple }: { kind: TrailStyle; points: Pt[]; size: number; color: number; now?: number; simple?: boolean }) {
  const def = TRAILS[kind] ?? TRAILS.standart;
  const own = COLORS[color];
  const n = points.length - 1;
  if (n < 1) return null;
  const phase = Math.floor(now / 90);
  const out: React.ReactNode[] = [];
  // Uçtan başa çizilir ki başa yakın parçalar üstte kalsın
  for (let k = n; k >= 1; k--) {
    const a = points[k - 1];
    const b = points[k];
    const fade = 1 - (k - 1) / (def.len + 0.5);
    const w = size * def.width * (0.35 + 0.65 * fade);
    const c = def.colors.length ? def.colors[Math.min(def.colors.length - 1, Math.floor(((k - 1) / def.len) * def.colors.length))] : own;
    if (def.rings) {
      out.push(<Dot key={`r${k}`} x={b.x + ((k + phase) % 3 - 1) * size * 0.2} y={b.y + ((k + phase) % 2 ? -1 : 1) * size * 0.18} d={size * (0.35 + 0.5 * fade)} color="rgba(255,255,255,0.25)" border={pick(def.colors, k + 1, own)} opacity={Math.min(1, fade + 0.25)} />);
      continue;
    }
    if (def.glow && !simple) out.push(<Bar key={`g${k}`} a={a} b={b} w={w * 1.7} color={def.glow} opacity={0.22 * fade} />);
    out.push(<Bar key={`b${k}`} a={a} b={b} w={w} color={c} opacity={kind === 'standart' ? 0.4 * fade : 0.35 + 0.6 * fade} />);
    if (def.core && !simple) out.push(<Bar key={`c${k}`} a={a} b={b} w={w * 0.3} color="#FFFFFF" opacity={0.85 * fade} />);
    if (def.glyph && !simple) {
      const side = (k + phase) % 2 ? 1 : -1;
      out.push(
        <Glyph key={`s${k}`} ch={def.glyph} x={b.x + side * size * 0.32} y={b.y - side * size * 0.3} size={size * (0.35 + 0.4 * fade)} color={pick(def.glyphColors ?? [], k + phase, own)} opacity={Math.min(1, fade + 0.2)} rotate={side * 18} />,
      );
    }
  }
  return <>{out}</>;
}

// ───────────────────────── İsabet ışını ─────────────────────────

interface BeamDef {
  shape: 'solid' | 'dots' | 'glyphs' | 'zigzag' | 'wave' | 'double';
  /** Boşsa flox rengi */
  colors: string[];
  width: number;
  glyph?: string;
  /** Uçan topun üstündeki simge */
  head?: string;
  glow?: string;
}

export const BEAMS: Record<BeamStyle, BeamDef> = {
  standart: { shape: 'solid', colors: [], width: 1 },
  lazer: { shape: 'solid', colors: ['#FF1E3C'], width: 1.7, glow: '#FF1E3C' },
  noktali: { shape: 'dots', colors: [], width: 1.6 },
  cift: { shape: 'double', colors: [], width: 1.2, glow: '#FFFFFF' },
  simsek: { shape: 'zigzag', colors: ['#FFE93A', '#FFFFFF'], width: 1.4, glow: '#FFE93A', head: 'ϟ' },
  yildiz: { shape: 'glyphs', colors: GOLD, width: 1.3, glyph: '★', head: '★', glow: '#FFD84A' },
  kalp: { shape: 'glyphs', colors: PINK, width: 1.4, glyph: '♥', head: '♥', glow: '#FF3D7F' },
  kar: { shape: 'glyphs', colors: ICE, width: 1.4, glyph: '❄︎', head: '❄︎', glow: '#7FD8FF' },
  nota: { shape: 'glyphs', colors: RAINBOW, width: 1.4, glyph: '♪', head: '♫' },
  gokkusagi: { shape: 'wave', colors: RAINBOW, width: 2.4, glow: '#FFFFFF', glyph: '✦', head: '★' },
  alev: { shape: 'dots', colors: FIRE, width: 2.6, glow: '#FF7A00', head: '▲' },
  plazma: { shape: 'wave', colors: NEON, width: 1.6, glow: '#B04CFF', head: '✦' },
  dalga: { shape: 'wave', colors: ICE.slice(1), width: 1.8, glow: '#38A8F0' },
  altin: { shape: 'solid', colors: GOLD.slice(1), width: 2, glyph: '✦', head: '◆', glow: '#FFD84A' },
  ejder: { shape: 'wave', colors: DRAGON, width: 2.4, glow: '#6CF04A', glyph: '◆', head: '◆' },
  kozmik: { shape: 'double', colors: COSMIC.slice(1), width: 2, glow: '#7A6CFF', glyph: '✦', head: '✦' },
};

export function BeamView({ kind, from, to, color, fade, thick }: { kind: BeamStyle; from: Pt; to: Pt; color: string; fade: number; thick?: number }) {
  const def = BEAMS[kind] ?? BEAMS.standart;
  const th = (thick ?? 5) * def.width;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const at = (k: number, off = 0): Pt => ({ x: from.x + dx * k + nx * off, y: from.y + dy * k + ny * off });
  const main = pick(def.colors, 0, color);
  const out: React.ReactNode[] = [];
  if (def.glow) out.push(<Bar key="glow" a={from} b={to} w={th * 2.1} color={def.glow} opacity={0.3 * fade} />);
  const n = Math.max(4, Math.min(12, Math.round(len / (th * 1.3))));
  if (def.shape === 'solid') {
    out.push(<Bar key="s" a={from} b={to} w={th} color={main} opacity={fade} />);
    out.push(<Bar key="w" a={from} b={to} w={th * 0.35} color="#FFFFFF" opacity={fade} />);
  } else if (def.shape === 'double') {
    [-1, 1].forEach((s) => out.push(<Bar key={s} a={at(0, s * th * 0.55)} b={at(1, s * th * 0.55)} w={th * 0.55} color={pick(def.colors, s > 0 ? 1 : 3, color)} opacity={fade} />));
    out.push(<Bar key="w" a={from} b={to} w={th * 0.25} color="#FFFFFF" opacity={fade} />);
  } else if (def.shape === 'zigzag' || def.shape === 'wave') {
    const steps = def.shape === 'wave' ? 12 : 5;
    const pts = Array.from({ length: steps + 1 }, (_, i) => {
      const inner = i > 0 && i < steps;
      const off = !inner ? 0 : def.shape === 'wave' ? Math.sin((i / steps) * Math.PI * 4) * th * 0.9 : (i % 2 ? 1 : -1) * th * 1.3;
      return at(i / steps, off);
    });
    pts.slice(1).forEach((b, i) => out.push(<Bar key={i} a={pts[i]} b={b} w={th * 0.75} color={pick(def.colors, Math.floor((i / steps) * def.colors.length), color)} opacity={fade} />));
  } else {
    if (def.shape === 'glyphs') out.push(<Bar key="s" a={from} b={to} w={th * 0.3} color={pick(def.colors, 1, color)} opacity={0.8 * fade} />);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const p = at(k, def.shape === 'glyphs' ? (i % 2 ? th * 0.5 : -th * 0.5) : 0);
      out.push(
        def.shape === 'glyphs' ? (
          <Glyph key={i} ch={def.glyph!} x={p.x} y={p.y} size={th * (1 + k)} color={pick(def.colors, i, color)} opacity={fade} />
        ) : (
          <Dot key={i} x={p.x} y={p.y} d={th * (0.55 + 0.6 * k)} color={pick(def.colors, i, color)} opacity={fade * (0.6 + 0.4 * k)} border={def.colors.length ? undefined : '#FFFFFF'} />
        ),
      );
    }
  }
  if (def.glyph && def.shape !== 'glyphs')
    [0.25, 0.5, 0.75].forEach((k, i) => out.push(<Glyph key={`x${i}`} ch={def.glyph!} {...at(k, (i % 2 ? 1 : -1) * th)} size={th * 1.3} color={pick(def.colors, i, color)} opacity={fade} />));
  return <>{out}</>;
}

/** Uçan topun üstüne binen simge (ışına göre) */
export function BeamHead({ kind, x, y, size }: { kind: BeamStyle; x: number; y: number; size: number }) {
  const def = BEAMS[kind] ?? BEAMS.standart;
  if (!def.head) return null;
  return <Glyph ch={def.head} x={x} y={y} size={size} color="#FFFFFF" />;
}

// ───────────────────────── Patlama ─────────────────────────

interface PopDef {
  /** Saçılan simge; yoksa nokta/kare */
  glyph?: string;
  colors: string[];
  count: number;
  /** Saçılma yarıçapı (piksel boyuna oran) */
  radius: number;
  rings?: number;
  flash?: string;
  /** Parçacıklar düşer (+) ya da yükselir (-) */
  gravity?: number;
  bubble?: boolean;
  square?: boolean;
}

export const POPS: Record<PopStyle, PopDef> = {
  standart: { colors: [], count: 0, radius: 0 },
  halka: { colors: [], count: 0, radius: 1.8, rings: 3 },
  kalp: { glyph: '♥', colors: PINK, count: 6, radius: 1.7, gravity: -0.8 },
  baloncuk: { colors: ICE, count: 7, radius: 1.6, gravity: -1, bubble: true },
  konfeti: { colors: RAINBOW, count: 12, radius: 2.1, gravity: 1.3, square: true },
  kar: { glyph: '❄︎', colors: ICE, count: 8, radius: 1.8, gravity: 0.7, flash: '#CFF4FF' },
  nota: { glyph: '♪', colors: RAINBOW, count: 6, radius: 1.7, gravity: -1.2 },
  cicek: { glyph: '✿', colors: ['#FF8CC0', '#FFFFFF', '#FFD84A'], count: 8, radius: 1.8, gravity: 0.6 },
  yildiz: { glyph: '★', colors: GOLD, count: 8, radius: 2.1, flash: '#FFF3A0', rings: 1 },
  havaifisek: { colors: RAINBOW, count: 14, radius: 2.6, gravity: 0.9, flash: '#FFFFFF' },
  simsek: { glyph: 'ϟ', colors: ELECTRIC, count: 8, radius: 2, flash: '#6CF2FF', rings: 1 },
  altin: { glyph: '◆', colors: GOLD, count: 11, radius: 2.1, gravity: 1.5, flash: '#FFD84A' },
  supernova: { glyph: '✦', colors: COSMIC, count: 14, radius: 3, flash: '#FFFFFF', rings: 3 },
  gokkusagi: { glyph: '★', colors: RAINBOW, count: 14, radius: 2.8, flash: '#FFFFFF', rings: 3, gravity: 0.5 },
};

/** t: 0 → 1 */
export function PopView({ kind, x, y, size, color, t, simple }: { kind: PopStyle; x: number; y: number; size: number; color: string; t: number; simple?: boolean }) {
  const def = POPS[kind] ?? POPS.standart;
  const cx = x + size / 2;
  const cy = y + size / 2;
  if (kind === 'standart')
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size / 3, backgroundColor: color, borderWidth: 2, borderColor: '#FFFFFF', opacity: 1 - t, transform: [{ scale: 1 + t * 0.6 }] }} />
    );
  const out: React.ReactNode[] = [];
  const ease = 1 - Math.pow(1 - t, 2.5);
  const alpha = t < 0.55 ? 1 : (1 - t) / 0.45;
  if (def.flash && t < 0.35) out.push(<Dot key="f" x={cx} y={cy} d={size * (1.4 + t * 5)} color={def.flash} opacity={0.75 * (1 - t / 0.35)} />);
  for (let i = 0; i < (def.rings ?? 0); i++) {
    const k = Math.max(0, ease - i * 0.18);
    out.push(<Dot key={`r${i}`} x={cx} y={cy} d={size * (0.6 + k * Math.max(2, def.radius) * 1.3)} color="transparent" border={pick(def.colors, i * 2, color)} opacity={1 - t} />);
  }
  const count = simple ? Math.ceil(def.count / 2) : def.count;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (kind === 'havaifisek' ? 0.2 : 0.6);
    const r = size * def.radius * ease * (i % 2 ? 0.7 : 1);
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r + (def.gravity ?? 0) * size * t * t * 1.4;
    const c = pick(def.colors, i, color);
    const d = size * (0.75 - 0.3 * t);
    if (def.glyph) out.push(<Glyph key={i} ch={def.glyph} x={px} y={py} size={d} color={c} opacity={alpha} rotate={Math.round(t * 140 + i * 40) % 360} />);
    else if (def.square)
      out.push(<View key={i} pointerEvents="none" style={{ position: 'absolute', left: px - d * 0.25, top: py - d * 0.35, width: d * 0.5, height: d * 0.7, borderRadius: 2, backgroundColor: c, opacity: alpha, transform: [{ rotate: `${Math.round(t * 360 + i * 30)}deg` }] }} />);
    else if (def.bubble) out.push(<Dot key={i} x={px} y={py} d={d} color="rgba(255,255,255,0.3)" border={c} opacity={alpha} />);
    else {
      out.push(<Bar key={`l${i}`} a={{ x: cx + Math.cos(ang) * r * 0.55, y: py - Math.sin(ang) * r * 0.45 }} b={{ x: px, y: py }} w={d * 0.18} color={c} opacity={alpha * 0.8} />);
      out.push(<Dot key={i} x={px} y={py} d={d * 0.4} color={c} opacity={alpha} />);
    }
  }
  return <>{out}</>;
}

// ───────────────────────── Piksel stili ─────────────────────────

export const Pixel = React.memo(function Pixel(props: { size: number; color: string; style: CellStyle; marked?: boolean; dimmed?: boolean; children?: React.ReactNode }) {
  const { size: s, style } = props;
  const radius = style === 'boncuk' || style === 'jole' ? s / 2.1 : style === 'karo' || style === 'metal' ? 1 : style === 'seker' || style === 'yastik' ? s / 3 : style === 'tugla' ? 3 : Math.max(2, s / 5);
  const white = 'rgba(255,255,255,';
  const dark = 'rgba(0,0,0,';
  const box = (st: object, key?: string) => <View key={key} style={[{ position: 'absolute' }, st]} />;
  const round = (d: number, st: object) => box({ width: d, height: d, borderRadius: d, ...st });
  const sym = (ch: string, c: string, k = 0.7) => (
    <Text allowFontScaling={false} style={{ position: 'absolute', fontSize: s * k, lineHeight: s, height: s, width: s, textAlign: 'center', color: c }}>
      {ch}
    </Text>
  );
  const shine = (k = 0.18, h = 0.32) => box({ left: 0, right: 0, top: 0, height: s * h, backgroundColor: '#FFFFFF', opacity: k });
  const art: Record<CellStyle, () => React.ReactNode> = {
    klasik: () => shine(),
    karo: () => shine(),
    boncuk: () => round(s * 0.34, { top: s * 0.13, left: s * 0.15, backgroundColor: `${white}0.6)` }),
    seker: () => (
      <>
        {shine(0.38, 0.45)}
        {box({ left: 0, right: 0, bottom: 0, height: s * 0.22, backgroundColor: `${dark}0.2)` })}
      </>
    ),
    tugla: () => round(s * 0.56, { borderWidth: 1.5, borderColor: `${dark}0.3)`, backgroundColor: `${white}0.28)` }),
    kristal: () => (
      <>
        {box({ width: s, height: s, top: -s * 0.55, left: -s * 0.55, backgroundColor: `${white}0.45)`, transform: [{ rotate: '45deg' }] })}
        {box({ width: s, height: s, bottom: -s * 0.6, right: -s * 0.6, backgroundColor: `${dark}0.2)`, transform: [{ rotate: '45deg' }] })}
        {round(s * 0.18, { backgroundColor: '#FFFFFF', top: s * 0.14, right: s * 0.18 })}
      </>
    ),
    nokta: () => round(s * 0.36, { backgroundColor: `${white}0.65)` }),
    cerceve: () => box({ left: s * 0.18, right: s * 0.18, top: s * 0.18, bottom: s * 0.18, borderRadius: 2, borderWidth: Math.max(1, s * 0.1), borderColor: `${white}0.65)` }),
    yastik: () => box({ left: s * 0.14, right: s * 0.14, top: s * 0.14, bottom: s * 0.14, borderRadius: s * 0.3, backgroundColor: `${white}0.3)`, borderBottomWidth: s * 0.08, borderBottomColor: `${dark}0.18)` }),
    capraz: () => (
      <>
        {box({ width: s * 1.5, height: s * 0.18, backgroundColor: `${white}0.5)`, transform: [{ rotate: '45deg' }] })}
        {box({ width: s * 1.5, height: s * 0.18, backgroundColor: `${white}0.5)`, transform: [{ rotate: '-45deg' }] })}
      </>
    ),
    kalp: () => sym('♥', `${white}0.8)`),
    yildiz: () => sym('★', `${white}0.85)`, 0.76),
    cicek: () => sym('✿', `${white}0.85)`, 0.78),
    mucevher: () => (
      <>
        {box({ width: s * 0.62, height: s * 0.62, backgroundColor: `${white}0.35)`, borderWidth: 1, borderColor: '#FFFFFF', transform: [{ rotate: '45deg' }] })}
        {round(s * 0.18, { backgroundColor: '#FFFFFF', top: s * 0.2, left: s * 0.28 })}
      </>
    ),
    metal: () => (
      <>
        {box({ left: 0, right: 0, top: 0, bottom: 0, borderTopWidth: s * 0.14, borderLeftWidth: s * 0.14, borderBottomWidth: s * 0.14, borderRightWidth: s * 0.14, borderTopColor: `${white}0.6)`, borderLeftColor: `${white}0.35)`, borderBottomColor: `${dark}0.35)`, borderRightColor: `${dark}0.2)` })}
        {box({ width: s * 0.16, height: s * 1.6, backgroundColor: `${white}0.4)`, transform: [{ rotate: '35deg' }] })}
      </>
    ),
    jole: () => (
      <>
        {box({ width: s * 0.58, height: s * 0.26, borderRadius: s, top: s * 0.1, left: s * 0.2, backgroundColor: `${white}0.7)` })}
        {round(s * 0.16, { backgroundColor: `${white}0.55)`, bottom: s * 0.14, right: s * 0.18 })}
      </>
    ),
    altin: () => (
      <>
        {box({ left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius, borderWidth: Math.max(1.5, s * 0.15), borderColor: '#FFD84A' })}
        {sym('✦', '#FFF7C2', 0.55)}
      </>
    ),
    hologram: () => (
      <>
        {[['#3DF5FF', -0.36], ['#FF5CC8', 0], ['#FFE93A', 0.36]].map(([c, o]) =>
          box({ width: s * 0.24, height: s * 1.7, left: s * (0.38 + (o as number)), backgroundColor: c, opacity: 0.45, transform: [{ rotate: '40deg' }] }, c as string),
        )}
      </>
    ),
  };
  return (
    <View
      style={{
        width: s, height: s, borderRadius: radius, backgroundColor: props.color,
        borderWidth: props.marked ? 2 : style === 'karo' || props.color === COLORS[8] ? 1 : 0,
        borderColor: props.marked ? '#FFFFFF' : props.color === COLORS[8] ? 'rgba(42,37,80,0.24)' : 'rgba(0,0,0,0.3)',
        opacity: props.dimmed ? 0.5 : 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      }}
    >
      {(art[style] ?? art.klasik)()}
      {props.children}
    </View>
  );
});

// ───────────────────────── Flox görünümü ─────────────────────────

export function FloxArt({ color, charge, size: s, kind, colorBlind }: { color: number; charge: number; size: number; kind: FloxStyle; colorBlind: boolean }) {
  const c = COLORS[color];
  const isLight = color === 8;
  const ring = kind === 'halka';
  const txt = ring ? c : isLight ? UI.text : '#FFFFFF';
  const abs = (st: object, key?: string | number) => <View key={key} pointerEvents="none" style={[{ position: 'absolute' }, st]} />;
  const circle = (cx: number, cy: number, d: number, st: object, key?: string | number) => abs({ left: s * cx - (s * d) / 2, top: s * cy - (s * d) / 2, width: s * d, height: s * d, borderRadius: s * d, ...st }, key);
  const glyph = (ch: string, cx: number, cy: number, k: number, col: string, rot = 0, key?: string) => <Glyph key={key} ch={ch} x={s * cx} y={s * cy} size={s * k} color={col} rotate={rot} />;
  const tri = (cx: number, top: number, w: number, h: number, col: string, rot: number, key: string) =>
    abs({ left: s * (cx - w / 2), top: s * top, width: 0, height: 0, borderLeftWidth: (s * w) / 2, borderRightWidth: (s * w) / 2, borderBottomWidth: s * h, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: col, transform: [{ rotate: `${rot}deg` }] }, key);
  const eyes = (y: number, d = 0.22) =>
    [0.34, 0.66].map((x) => (
      <React.Fragment key={x}>
        {circle(x, y, d, { backgroundColor: '#FFFFFF' })}
        {circle(x, y + d * 0.12, d * 0.52, { backgroundColor: '#12141C' })}
      </React.Fragment>
    ));

  // Gövdenin arkasında kalan parçalar
  let back: React.ReactNode = null;
  // Gövdenin üstüne çizilenler
  let front: React.ReactNode = null;
  let body: object = {};
  let low = false; // yüzü olanlarda sayı aşağı iner

  switch (kind) {
    case 'parlak':
      front = <>{circle(0.3, 0.26, 0.3, { backgroundColor: 'rgba(255,255,255,0.7)' })}{glyph('✦', 0.8, 0.18, 0.34, '#FFFFFF')}</>;
      break;
    case 'kup':
      body = { borderRadius: s * 0.24, borderBottomWidth: s * 0.14, borderBottomColor: 'rgba(0,0,0,0.25)' };
      front = abs({ left: s * 0.1, right: s * 0.1, top: s * 0.07, height: s * 0.22, borderRadius: s * 0.12, backgroundColor: 'rgba(255,255,255,0.4)' });
      break;
    case 'elmas':
      body = { backgroundColor: 'transparent', borderWidth: 0 };
      back = (
        <>
          {circle(0.5, 0.5, 1.25, { backgroundColor: c, opacity: 0.25 })}
          {abs({ left: s * 0.11, top: s * 0.11, width: s * 0.78, height: s * 0.78, borderRadius: s * 0.12, backgroundColor: c, borderWidth: 2.5, borderColor: '#FFFFFF', transform: [{ rotate: '45deg' }] })}
        </>
      );
      front = <>{glyph('✦', 0.82, 0.2, 0.34, '#FFFFFF')}{glyph('✦', 0.2, 0.78, 0.22, '#FFFFFF')}</>;
      break;
    case 'halka':
      body = { borderWidth: Math.max(3, s * 0.16), borderColor: c, backgroundColor: 'rgba(10,14,24,0.88)' };
      back = circle(0.5, 0.5, 1.28, { borderWidth: 2, borderColor: c, opacity: 0.6 });
      break;
    case 'gozlu':
      low = true;
      front = eyes(0.3, 0.3);
      break;
    case 'benek':
      front = [[0.22, 0.22, 0.2], [0.78, 0.3, 0.14], [0.26, 0.76, 0.14], [0.74, 0.76, 0.2]].map(([x, y, d], i) => circle(x, y, d, { backgroundColor: 'rgba(255,255,255,0.75)' }, i));
      break;
    case 'cizgili':
      back = null;
      front = [0.16, 0.84].map((y) => abs({ left: s * 0.08, right: s * 0.08, top: s * (y - 0.06), height: s * 0.12, borderRadius: s, backgroundColor: 'rgba(255,255,255,0.7)' }, y));
      break;
    case 'cicek':
      back = Array.from({ length: 8 }, (_, i) => circle(0.5 + 0.46 * Math.cos((i * Math.PI) / 4), 0.5 + 0.46 * Math.sin((i * Math.PI) / 4), 0.4, { backgroundColor: i % 2 ? '#FFFFFF' : '#FF9CC8' }, i));
      break;
    case 'yildizli':
      front = <>{glyph('★', 0.82, 0.16, 0.46, '#FFE03A', 15)}{glyph('★', 0.18, 0.82, 0.28, '#FFE03A', -15)}</>;
      break;
    case 'kedi':
      low = true;
      back = <>{tri(0.2, -0.16, 0.38, 0.42, c, -28, 'l')}{tri(0.8, -0.16, 0.38, 0.42, c, 28, 'r')}</>;
      front = (
        <>
          {eyes(0.32)}
          {[0.62, 0.74].flatMap((y) => [-0.06, 0.76].map((x) => abs({ left: s * x, top: s * y, width: s * 0.3, height: 1.5, backgroundColor: '#FFFFFF' }, `${x}${y}`)))}
        </>
      );
      break;
    case 'tavsan':
      low = true;
      back = [0.32, 0.68].map((x, i) => (
        <View key={x} pointerEvents="none" style={{ position: 'absolute', left: s * (x - 0.12), top: -s * 0.4, width: s * 0.24, height: s * 0.64, borderRadius: s, backgroundColor: c, borderWidth: s * 0.06, borderColor: '#FFB8D2', transform: [{ rotate: i ? '14deg' : '-14deg' }] }} />
      ));
      front = <>{eyes(0.34)}{circle(0.16, 0.6, 0.16, { backgroundColor: '#FF9CC8' })}{circle(0.84, 0.6, 0.16, { backgroundColor: '#FF9CC8' })}</>;
      break;
    case 'ninja':
      low = true;
      front = (
        <>
          {abs({ left: 0, right: 0, top: s * 0.18, height: s * 0.28, backgroundColor: '#1A1830' })}
          {[0.34, 0.66].map((x) => circle(x, 0.32, 0.13, { backgroundColor: '#FFFFFF' }, x))}
          {abs({ left: s * 0.9, top: s * 0.16, width: s * 0.34, height: s * 0.1, backgroundColor: '#E8453C', transform: [{ rotate: '-24deg' }] })}
          {abs({ left: s * 0.9, top: s * 0.32, width: s * 0.3, height: s * 0.1, backgroundColor: '#E8453C', transform: [{ rotate: '22deg' }] })}
        </>
      );
      break;
    case 'robot':
      low = true;
      body = { borderRadius: s * 0.2, borderWidth: s * 0.08, borderColor: '#C9D2E0' };
      back = <>{abs({ left: s * 0.47, top: -s * 0.26, width: s * 0.06, height: s * 0.3, backgroundColor: '#C9D2E0' })}{circle(0.5, -0.26, 0.18, { backgroundColor: '#FF3D4F' })}{circle(-0.02, 0.5, 0.2, { backgroundColor: '#8C98B0' })}{circle(1.02, 0.5, 0.2, { backgroundColor: '#8C98B0' })}</>;
      front = (
        <View pointerEvents="none" style={{ position: 'absolute', left: s * 0.12, right: s * 0.12, top: s * 0.16, height: s * 0.28, borderRadius: s * 0.08, backgroundColor: '#12182C', flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' }}>
          {[0, 1].map((i) => <View key={i} style={{ width: s * 0.13, height: s * 0.13, backgroundColor: '#3DF5FF' }} />)}
        </View>
      );
      break;
    case 'seytan':
      low = true;
      back = <>{circle(0.5, 0.5, 1.3, { backgroundColor: '#FF2A2A', opacity: 0.28 })}{tri(0.18, -0.24, 0.3, 0.48, '#C4102A', -34, 'l')}{tri(0.82, -0.24, 0.3, 0.48, '#C4102A', 34, 'r')}</>;
      front = <>{eyes(0.32)}{abs({ left: s * 0.2, top: s * 0.14, width: s * 0.26, height: s * 0.07, backgroundColor: '#12141C', transform: [{ rotate: '22deg' }] })}{abs({ left: s * 0.54, top: s * 0.14, width: s * 0.26, height: s * 0.07, backgroundColor: '#12141C', transform: [{ rotate: '-22deg' }] })}</>;
      break;
    case 'uzayli':
      low = true;
      back = <>{circle(0.5, 0.5, 1.3, { backgroundColor: '#6CF04A', opacity: 0.3 })}{[0.2, 0.8].map((x) => circle(x, -0.12, 0.2, { backgroundColor: '#6CF04A' }, x))}{abs({ left: s * 0.24, top: -s * 0.1, width: s * 0.06, height: s * 0.3, backgroundColor: '#6CF04A', transform: [{ rotate: '-20deg' }] })}{abs({ left: s * 0.7, top: -s * 0.1, width: s * 0.06, height: s * 0.3, backgroundColor: '#6CF04A', transform: [{ rotate: '20deg' }] })}</>;
      front = [0.28, 0.5, 0.72].map((x, i) => (
        <React.Fragment key={x}>{circle(x, i === 1 ? 0.24 : 0.32, 0.22, { backgroundColor: '#FFFFFF' })}{circle(x, i === 1 ? 0.26 : 0.34, 0.11, { backgroundColor: '#12141C' })}</React.Fragment>
      ));
      break;
    case 'gunes':
      back = <>{circle(0.5, 0.5, 1.35, { backgroundColor: '#FFD84A', opacity: 0.35 })}{Array.from({ length: 8 }, (_, i) => abs({ left: s * (0.5 + 0.62 * Math.cos((i * Math.PI) / 4) - 0.14), top: s * (0.5 + 0.62 * Math.sin((i * Math.PI) / 4) - 0.06), width: s * 0.28, height: s * 0.12, borderRadius: s, backgroundColor: '#FFB020', transform: [{ rotate: `${i * 45}deg` }] }, i))}</>;
      body = { borderWidth: s * 0.08, borderColor: '#FFD84A' };
      break;
    case 'kral':
      back = circle(0.5, 0.5, 1.35, { backgroundColor: '#FFD84A', opacity: 0.4 });
      body = { borderWidth: s * 0.11, borderColor: '#FFD84A' };
      front = (
        <>
          {abs({ left: s * 0.24, top: -s * 0.04, width: s * 0.52, height: s * 0.14, backgroundColor: '#FFC21A' })}
          {[0.31, 0.5, 0.69].map((x, i) => tri(x, i === 1 ? -0.34 : -0.26, 0.2, i === 1 ? 0.32 : 0.24, '#FFC21A', (i - 1) * 14, `c${i}`))}
          {circle(0.5, 0.03, 0.1, { backgroundColor: '#E8203C' })}
        </>
      );
      break;
    case 'melek':
      back = (
        <>
          {[-1, 1].flatMap((d) => [0, 1, 2].map((i) => abs({ left: s * (d < 0 ? -0.34 + i * 0.07 : 0.8 - i * 0.07), top: s * (0.24 + i * 0.17), width: s * (0.54 - i * 0.08), height: s * 0.2, borderRadius: s, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#B8C8F0', transform: [{ rotate: `${d * (-24 + i * 10)}deg` }] }, `${d}${i}`)))}
          {circle(0.5, 0.5, 1.2, { backgroundColor: '#FFF7C2', opacity: 0.45 })}
        </>
      );
      front = abs({ left: s * 0.22, top: -s * 0.24, width: s * 0.56, height: s * 0.2, borderRadius: s, borderWidth: s * 0.07, borderColor: '#FFD84A' });
      break;
    case 'gokkusagi':
      back = <>{circle(0.5, 0.5, 1.4, { borderWidth: s * 0.07, borderColor: '#FF3A6A', opacity: 0.8 })}{circle(0.5, 0.5, 1.26, { borderWidth: s * 0.07, borderColor: '#FFD83A' })}{circle(0.5, 0.5, 1.12, { borderWidth: s * 0.07, borderColor: '#2AD8F0' })}</>;
      body = { borderWidth: s * 0.06, borderColor: '#FFFFFF' };
      front = <>{circle(0.3, 0.26, 0.24, { backgroundColor: 'rgba(255,255,255,0.7)' })}{glyph('✦', 0.86, 0.12, 0.36, '#FFFFFF')}</>;
      break;
  }

  return (
    <View style={{ width: s, height: s }}>
      {back}
      <View
        style={[
          { width: s, height: s, borderRadius: s / 2, backgroundColor: c, borderWidth: 2, borderColor: isLight ? 'rgba(42,37,80,0.24)' : 'rgba(255,255,255,0.35)' },
          body,
        ]}
      />
      {front}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: low ? 'flex-end' : 'center' }]}>
        {colorBlind && !ring && <Text style={[styles.sym, { fontSize: s * 0.22, color: txt }]}>{SYMBOLS[color]}</Text>}
        <Text style={[styles.num, { fontSize: s * (low || colorBlind ? 0.32 : 0.38), color: txt }]}>{charge}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sym: { fontFamily: 'Nunito_900Black', marginBottom: -2 },
  num: { fontFamily: 'Nunito_900Black', textShadowColor: 'rgba(20,16,50,0.35)', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
});

/** Vitrin kaidesinin köşe süsleri (kutunun içine konur) */
export function PedestalDeco({ glyph, color, size }: { glyph?: string; color?: string; size: number }) {
  if (!glyph) return null;
  const c = color ?? '#FFFFFF';
  return (
    <>
      <Glyph ch={glyph} x={size * 0.16} y={size * 0.17} size={size * 0.2} color={c} rotate={-18} />
      <Glyph ch={glyph} x={size * 0.82} y={size * 0.12} size={size * 0.15} color={c} rotate={16} />
      <Glyph ch={glyph} x={size * 0.84} y={size * 0.76} size={size * 0.22} color={c} rotate={12} />
    </>
  );
}
