# Floxi sesleri: tamamen özgün sentez (dışarıdan ses dosyası yok, lisans sorunu yok).
#   assets/sounds/<paket>/<olay>.wav   (mono, 22.05 kHz, 16 bit)
# Paketler: baloncuk (varsayılan), cam, ahsap, su. Olaylar: tap, launch, dock, chime, win, pop1..pop8.
# pop1..pop8: seri ilerledikçe bir nota daha tiz (pentatonik, kulağa hoş gelen dizi).
# Çalıştır: pip install numpy && python3 scripts/make_sounds.py
import os, wave
import numpy as np

SR = 22050
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'sounds')
rng = np.random.default_rng(7)

# Do majör pentatonik: C5 D5 E5 G5 A5 C6 D6 E6
NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]


def t_(dur):
    return np.arange(int(SR * dur)) / SR


def env(n, attack=0.004, decay=0.12):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-t / decay)


def lowpass(x, k=0.25):
    """Tek kutuplu yumuşatma (0-1, küçük = daha boğuk)"""
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += k * (v - acc)
        y[i] = acc
    return y


def room(x, delay=0.045, fb=0.25, mix=0.15):
    """Hafif yankı: birkaç geri beslemeli gecikme"""
    out = np.concatenate([x, np.zeros(int(SR * 0.25))])
    for d, g in ((delay, fb), (delay * 1.7, fb * 0.7), (delay * 2.9, fb * 0.45)):
        k = int(SR * d)
        wet = np.zeros_like(out)
        wet[k:] = out[:-k] * g
        out = out + wet * mix
    return out


def sweep(f0, f1, dur, curve=4.0):
    t = t_(dur)
    f = f1 + (f0 - f1) * np.exp(-t * curve / dur)
    return 2 * np.pi * np.cumsum(f) / SR


# ---------- Tınılar (tek nota) ----------

def bubble(f, dur=0.22):
    """Baloncuk: tiz başlayıp hızla inen yumuşak 'blop'"""
    ph = sweep(f * 1.9, f, dur, curve=9)
    x = np.sin(ph) * env(len(ph), 0.002, dur * 0.35)
    click = rng.standard_normal(len(ph)) * env(len(ph), 0.0005, 0.003) * 0.12
    return x + lowpass(click, 0.4)


def glass(f, dur=0.45):
    """Cam: parlak tınlama, uzun sönüm, tiz yan tonlar"""
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2.76 * t) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t)
    return x / 1.6 * env(len(t), 0.001, dur * 0.4)


def wood(f, dur=0.14):
    """Ahşap: tok tıkırtı, kısa"""
    t = t_(dur)
    body = np.sin(2 * np.pi * f * 0.55 * t) + 0.5 * np.sin(2 * np.pi * f * 1.48 * t)
    knock = lowpass(rng.standard_normal(len(t)), 0.35) * env(len(t), 0.0005, 0.006)
    return (body * env(len(t), 0.0008, dur * 0.25) * 0.8 + knock * 0.6)


def drop(f, dur=0.2):
    """Su damlası: hızla yükselen 'plip'"""
    t = t_(dur)
    freq = f * (0.75 + 0.9 * (1 - np.exp(-t / 0.03)))
    ph = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(ph) * env(len(t), 0.001, dur * 0.3)


def musicbox(f, dur=0.55):
    """Müzik kutusu: bir oktav tiz, çınlayan metal dil"""
    t = t_(dur)
    x = np.sin(2 * np.pi * f * 2 * t) + 0.35 * np.sin(2 * np.pi * f * 6.02 * t) * np.exp(-t / 0.05) + 0.25 * np.sin(2 * np.pi * f * t)
    return x / 1.6 * env(len(t), 0.001, dur * 0.35)


def retro(f, dur=0.16):
    """Retro atari: kare dalga, hızlı oktav atlaması"""
    t = t_(dur)
    freq = np.where(t < 0.04, f, f * 2)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    return lowpass(np.sign(np.sin(ph)) * 0.5, 0.6) * env(len(t), 0.001, dur * 0.4)


TIMBRE = {'baloncuk': bubble, 'cam': glass, 'ahsap': wood, 'su': drop, 'kutu': musicbox, 'retro': retro}


# ---------- Olaylar ----------

def ev_tap(tm):
    return tm(NOTES[0] / 2, 0.12) * 0.55


def ev_launch(tm):
    """Fırlatma 'fuu': süzülen gürültü + yükselen ince ton"""
    dur = 0.28
    t = t_(dur)
    n = rng.standard_normal(len(t))
    k = 0.03 + 0.17 * (t / dur)
    y = np.empty_like(n)
    acc = 0.0
    for i, v in enumerate(n):
        acc += k[i] * (v - acc)
        y[i] = acc
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    tone = np.sin(sweep(500, 1400, dur, curve=-2)) * 0.08
    return (y * 0.9 + tone) * shape * 0.6


def ev_pop(tm, i):
    return tm(NOTES[i])


def ev_dock(tm):
    """Rıhtıma iniş: iki yumuşak, alçak tık"""
    a = tm(NOTES[0] / 2, 0.12) * 0.5
    b = tm(NOTES[2] / 2, 0.12) * 0.45
    x = np.zeros(int(SR * 0.07) + len(b))
    x[: len(a)] += a[: len(x)]
    x[int(SR * 0.07) :] += b
    return x


def ev_chime(tm):
    """Renk bitti: üç notalı arpej + şıkırtı"""
    parts = []
    for k, f in enumerate([NOTES[2], NOTES[4], NOTES[5] * 1.0]):
        n = tm(f, 0.5) * (0.7 + 0.1 * k)
        pad = np.zeros(int(SR * 0.07 * k))
        parts.append(np.concatenate([pad, n]))
    L = max(len(p) for p in parts)
    x = sum(np.pad(p, (0, L - len(p))) for p in parts)
    sh = rng.standard_normal(L) * env(L, 0.01, 0.18) * 0.12
    sh = sh - lowpass(sh, 0.5)
    return x + sh


def ev_win(tm):
    """Kazanma: kısa yükselen melodi + şıngırtı"""
    seq = [NOTES[0], NOTES[2], NOTES[3], NOTES[5], NOTES[7]]
    step = 0.11
    L = int(SR * (step * len(seq) + 0.7))
    x = np.zeros(L)
    for k, f in enumerate(seq):
        n = tm(f, 0.6 if k == len(seq) - 1 else 0.3) * (1.0 if k == len(seq) - 1 else 0.75)
        s = int(SR * step * k)
        x[s : s + len(n)] += n[: L - s]
    sh = rng.standard_normal(L) * env(L, 0.02, 0.35) * 0.1
    sh = sh - lowpass(sh, 0.5)
    tail = int(SR * step * (len(seq) - 1))
    sh[:tail] = 0
    return x + sh


def finish(x, gain=0.8, verb=True):
    if verb:
        x = room(x)
    # baş ve sondaki sessizliği kırp, kısa sönüm ekle
    x = x / (np.max(np.abs(x)) + 1e-9) * gain
    end = len(x)
    while end > 1 and abs(x[end - 1]) < 0.002:
        end -= 1
    x = x[: end + 1]
    fade = min(len(x), int(SR * 0.01))
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def write(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == '__main__':
    total = 0
    for pack, tm in TIMBRE.items():
        files = {
            'tap': finish(ev_tap(tm), 0.55, verb=False),
            'launch': finish(ev_launch(tm), 0.45, verb=False),
            'dock': finish(ev_dock(tm), 0.6),
            'chime': finish(ev_chime(tm), 0.75),
            'win': finish(ev_win(tm), 0.8),
        }
        for i in range(8):
            files[f'pop{i + 1}'] = finish(ev_pop(tm, i), 0.7)
        for name, x in files.items():
            p = os.path.join(OUT, pack, f'{name}.wav')
            write(p, x)
            total += os.path.getsize(p)
    # Metro için sabit require listesi
    evs = ['tap', 'launch', 'dock', 'chime', 'win'] + [f'pop{i}' for i in range(1, 9)]
    lines = ['// scripts/make_sounds.py üretir; elle düzenleme.', '/* eslint-disable @typescript-eslint/no-require-imports */', 'export const SOUND_FILES = {']
    for pack in TIMBRE:
        lines.append(f'  {pack}: {{')
        lines += [f"    {e}: require('../../assets/sounds/{pack}/{e}.wav')," for e in evs]
        lines.append('  },')
    lines += ['} as const;', 'export type SoundPack = keyof typeof SOUND_FILES;', 'export type SoundName = keyof (typeof SOUND_FILES)[SoundPack];', '']
    open(os.path.join(ROOT, 'src', 'services', 'soundFiles.ts'), 'w').write('\n'.join(lines))
    print('sesler hazır', round(total / 1024), 'KB')
