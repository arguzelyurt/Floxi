// Oyun sesleri ve titreşim (ASMR geri bildirimi).
// Sesler önceden yüklenir (her ses için küçük bir oynatıcı havuzu), böylece gecikme düşük kalır
// ve aynı ses üst üste çalabilir. iOS'ta sessiz anahtarına uyar, başka uygulamanın müziğini kesmez.
// Ses dosyaları özgün sentezdir: scripts/make_sounds.py.
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { SOUND_FILES, SoundName, SoundPack } from './soundFiles';

export type { SoundPack };
export const SOUND_PACKS = Object.keys(SOUND_FILES) as SoundPack[];

/** Kozmetik kimliği → ses paketi ('sound:cam' → 'cam') */
export const packFor = (id: string | undefined): SoundPack => {
  const k = (id ?? '').split(':')[1] as SoundPack;
  return k && k in SOUND_FILES ? k : 'baloncuk';
};

const POOL = 3; // aynı sesten aynı anda en çok kaç tane
let enabled = true;
let hapticsOn = true;
let pack: SoundPack = 'baloncuk';
let modeSet = false;
const pools = new Map<string, { players: AudioPlayer[]; next: number }>();

/** Ayarlar değişince çağrılır */
export function configureSound(o: { sfx: boolean; haptics: boolean; pack: SoundPack }) {
  enabled = o.sfx;
  hapticsOn = o.haptics;
  if (o.pack !== pack) {
    pack = o.pack;
    preload();
  }
}

function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

function pool(p: SoundPack, name: SoundName) {
  const key = `${p}/${name}`;
  let pl = pools.get(key);
  if (!pl) {
    const n = name.startsWith('pop') ? POOL : 2;
    const players: AudioPlayer[] = [];
    try {
      for (let i = 0; i < n; i++) players.push(createAudioPlayer(SOUND_FILES[p][name]));
    } catch {
      // ses yüklenemedi (ör. web'de izin yok): sessiz devam
    }
    pl = { players, next: 0 };
    pools.set(key, pl);
  }
  return pl;
}

/** Seçili paketin seslerini önceden yükler */
export function preload() {
  if (!enabled) return;
  ensureMode();
  for (const n of Object.keys(SOUND_FILES[pack]) as SoundName[]) pool(pack, n);
}

/** Bir ses çal. volume 0-1. */
export function play(name: SoundName, volume = 1, p: SoundPack = pack) {
  if (!enabled) return;
  ensureMode();
  const pl = pool(p, name);
  const pick = pl.players[pl.next];
  if (!pick) return;
  pl.next = (pl.next + 1) % pl.players.length;
  try {
    pick.volume = volume;
    pick.seekTo(0).catch(() => {});
    pick.play();
  } catch {}
}

/** Seri ilerledikçe tizleşen pop (1-8) */
export const popSound = (n: number, volume = 1) => play(`pop${Math.max(1, Math.min(8, n))}` as SoundName, volume);

/** Ses paketinin önizlemesi (Market) */
export function previewPack(p: SoundPack) {
  if (!enabled) return;
  [0, 1, 2].forEach((i) => setTimeout(() => play(`pop${1 + i * 2}` as SoundName, 1, p), i * 140));
}

export type Buzz = 'tap' | 'hit' | 'double' | 'win' | 'stuck';

export function buzz(kind: Buzz) {
  if (!hapticsOn) return;
  try {
    if (kind === 'tap') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (kind === 'hit') Haptics.selectionAsync();
    else if (kind === 'double') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}), 110);
    } else if (kind === 'win') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {}
}
