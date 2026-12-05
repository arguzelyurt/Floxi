import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  conveyorPath,
  EMPTY,
  Flox,
  floxesLeft,
  initialState,
  Level,
  lockRemaining,
  Move,
  runLoop,
  starsFor,
  starLimits,
  State,
  Stop, DockLock, dockLocks } from '../core/rules';
import { hint } from '../core/solver';
import {
  addSlot,
  canLaunch,
  finish,
  isIdle,
  launch as railLaunch,
  MAX_ON_RAIL,
  onRail,
  RailHit,
  railFrom,
  RailState,
  rescue,
  riderFlox,
  tick,
} from '../core/rail';
import { Booster, boosterName, ECONOMY } from '../core/monetization';
import { t } from '../i18n';
import { Picture, pictureName } from '../core/pictures';
import { MapDef } from '../core/maps';
import PixelArt from './PixelArt';
import RewardLine from './RewardLine';
import { mapName } from './MapsScreen';
import { COLORS, SYMBOLS, UI } from '../game/palette';
import { FxLevel, Progress, SPEED_MS, todayUTC, trustedNow } from '../game/storage';
import { Btn, TextLink } from './kit';
import Sheet from './Sheet';
import {
  CellStyle,
  cellStyleFor,
  FloxStyle,
  floxStyleFor,
  PopStyle,
  popStyleFor,
  beamStyleFor,
  BeamStyle,
  Theme,
  themeFor,
  TrailStyle,
  trailStyleFor,
} from '../game/skins';
import { addLives, MAX_LIVES, settleLives } from '../core/lives';
import { infiniteLivesActive } from '../game/economy';
import { track } from '../services/analytics';
import { useAppSize } from './layout';
import { Move as Anim } from './map/motion';
import { buzz, play, popSound } from '../services/sound';
import ThemeScene from './ThemeScene';

const RAIL = 26;
/** Tahta dışındaki parçaların toplam yüksekliği (sıkı düzen): başlık, bilgi, yıldız, rıhtım, 2 sıra şerit, araçlar */
const CHROME_H = 350;
/** 2 sıra şerit için gereken yükseklik */
const LANES_MIN_H = 104;

export interface MonetizationApi {
  /** Ödüllü reklam: true = ödül hak edildi. Destekçi paketinde anında true. */
  watchAd(placement: string): Promise<boolean>;
  rewardedAvailable(): boolean;
  openShop(): void;
}

export interface WinResult {
  stars: number;
  launches: number;
  parked: number;
  /** Bu seviyede herhangi bir güçlendirici (ya da reklamla kurtarma) kullanıldı mı */
  usedHelp: boolean;
}

interface Props {
  level: Level;
  /** Başlık: "Seviye 12" ya da "Günlük Mozaik" */
  heading: string;
  /** Ölçüm için seviye kimliği */
  trackId: number | string;
  progress: Progress;
  update(fn: (p: Progress) => Progress): void;
  money: MonetizationApi;
  /** Yıldıza göre kazanılacak coin (ekranda gösterilir) */
  coinsFor(stars: number): number;
  /** Kazanınca bir kez: ödülü üst bileşen verir */
  onWin(r: WinResult): void;
  /** Kazanma kartındaki ana düğme */
  nextLabel: string;
  onNext(): void;
  onExit(): void;
  /** Kazanma kartında ek düğme (ör. Günlük Mozaik paylaş) */
  extraWinAction?: { label: string; onPress(r: WinResult): void };
  /** Bu seviye koleksiyona resim katıyorsa: kazanınca gösterilir */
  winPicture?: Picture;
  /** Bu seviye bir haritayı bitiriyorsa: kazanınca harita ödülü gösterilir */
  winMap?: MapDef;
  /** "Baştan başla" bedeli (1 can). false = can yok (üst bileşen can panelini açar). Yoksa ücretsiz. */
  payRestart?(): boolean;
  /** Tıkanınca elmasla devam (+1 yer): ödenirse true */
  payContinue?(): boolean;
  /** Elmasla devam fiyatı (gösterim) */
  continueGems?: number;
  /** Altta banner için ayrılan yükseklik (tahta buna göre küçülür, hiçbir şeyin üstüne binmez) */
  bannerH?: number;
  /** Yarım kalan seviyeden devam (kayıtlı durum) */
  resume?: State;
  /** Seviye durumu değişince kayıt (null = kayıt sil). Yalnızca ray boşken çağrılır. */
  onSave?(s: State | null): void;
}

/** Kayıtlı durum bu seviyeye ait ve oynanabilir mi? */
const validResume = (level: Level, st?: State): st is State =>
  !!st && st.status === 'playing' && st.cells.length === level.cells.length && st.lanes.length === level.lanes.length;

/** Flox ve piksel görünümü (marketten) + renk körlüğü: her bileşene tek tek geçmemek için */
const SkinCtx = createContext<{ flox: FloxStyle; colorBlind: boolean }>({ flox: 'damla', colorBlind: false });

// İsabet: parlak top raydan piksele uçar (TRAVEL), sonra piksel patlar (halkalar, parçalar, "pop!").
/** Son flox kendiliğinden gönderilmeden önceki kısa bekleme */
const AUTO_LAUNCH_MS = 400;
const POP_MS = 940;
const TRAVEL = 0.34; // POP_MS'in topun yolda geçen payı
const TRAVEL_MS = POP_MS * TRAVEL;

const haptic = (kind: 'tap' | 'win' | 'stuck') => buzz(kind);

const sameMove = (a: Move | null, b: Move) =>
  !!a && a.from === b.from && a.index === b.index && (a.from === 'dock' || !(a as { depth?: number }).depth);

export default function GameScreen(props: Props) {
  const { level, heading, trackId, progress, update, money, onNext } = props;
  const colorBlind = progress.colorBlind;
  const theme = themeFor(progress.cosmetics.theme);
  const cellStyle = cellStyleFor(progress.cosmetics.cells);
  const skin = useMemo(
    () => ({ flox: floxStyleFor(progress.cosmetics.flox), colorBlind }),
    [progress.cosmetics.flox, colorBlind],
  );
  const { width, height, tablet } = useAppSize();
  const [rail, setRail] = useState<RailState>(() =>
    railFrom(validResume(level, props.resume) ? props.resume : initialState(level)),
  );
  const s = rail.s;
  const railRef = useRef(rail);
  railRef.current = rail;
  const [history, setHistory] = useState<RailState[]>([]);
  const [rulesOpen, setRulesOpen] = useState(false);
  const adBoosters = useRef(new Set<Booster>());
  const [pops, setPops] = useState<(RailHit & { at: number; n?: number })[]>([]);
  // Ses ve seri: flox başına isabet sayısı, art arda temiz atış serisi, renk bitince dalga
  const hitCount = useRef(new Map<number, number>());
  const combo = useRef(0);
  const [comboShow, setComboShow] = useState<{ n: number; at: number } | null>(null);
  const [wave, setWave] = useState<{ color: number; at: number } | null>(null);
  const fx = progress.fx ?? 'normal';
  const [, setFrame] = useState(0);
  const [preview, setPreview] = useState<{ cells: Set<number>; left: number } | null>(null);
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [doubled, setDoubled] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const wonReported = useRef(false);
  const usedHelp = useRef(false);
  const stuckReported = useRef<State | null>(null);

  const path = useMemo(() => conveyorPath(level.w, level.h), [level]);
  const busy = !isIdle(rail) && s.status === 'playing';
  const animating = busy || pops.length > 0 || !!wave || !!comboShow;
  const [wonCoins, setWonCoins] = useState(0);
  const earned = wonCoins;
  const onWinRef = useRef(props.onWin);
  onWinRef.current = props.onWin;
  const coinsForRef = useRef(props.coinsFor);
  coinsForRef.current = props.coinsFor;

  useEffect(() => {
    track({ name: 'level_start', level: trackId, hard: !!level.hard });
  }, [level, trackId]);

  // Yerleşim: tahta, diğer her şey (başlık, bilgi, yıldız, rıhtım, en az 2 sıra şerit, güçlendiriciler,
  // banner) sığdıktan sonra kalan alana göre büyür. Böylece banner hiçbir şeyi kapatmaz.
  const insets = useSafeAreaInsets();
  const usable = height - insets.top - insets.bottom - (props.bannerH ?? 0);
  const availW = width - 24 - RAIL * 2;
  const availH = Math.min(height * 0.44, usable - CHROME_H) - RAIL * 2;
  const cs = Math.max(11, Math.min(tablet ? 46 : 34, Math.floor(Math.min(availW / level.w, availH / level.h))));
  const boardW = cs * level.w;
  const boardH = cs * level.h;
  // Şeritlerde kaç sıra görünsün: yer varsa 3, yoksa 2 (en az 2 her zaman)
  const laneRoom = usable - (CHROME_H - LANES_MIN_H) - (boardH + RAIL * 2);
  const laneRows = laneRoom >= LANES_MIN_H + 44 ? 3 : 2;

  const stopPos = useCallback(
    (st: Stop) => {
      if (st.dy === -1) return { x: RAIL + st.x * cs + cs / 2, y: RAIL + boardH + RAIL / 2 };
      if (st.dx === -1) return { x: RAIL + boardW + RAIL / 2, y: RAIL + st.y * cs + cs / 2 };
      if (st.dy === 1) return { x: RAIL + st.x * cs + cs / 2, y: RAIL / 2 };
      return { x: RAIL / 2, y: RAIL + st.y * cs + cs / 2 };
    },
    [cs, boardW, boardH],
  );

  /** Bir adımdan sonra: rıhtıma iniş sesi, temiz atış serisi, renk bitince dalga, kazanma sesi */
  const afterTick = (a: RailState, b: RailState) => {
    const gone = a.riders.filter((x) => !b.riders.some((y) => y.id === x.id));
    if (gone.length) {
      const landed = Math.max(0, b.s.dock.length + b.overflow.length - (a.s.dock.length + a.overflow.length));
      const clean = Math.max(0, gone.length - landed);
      for (const g of gone) hitCount.current.delete(g.id);
      if (landed > 0) {
        setTimeout(() => {
          play('dock', 0.8);
          buzz('tap');
        }, 60);
        if (b.s.parked > a.s.parked) combo.current = 0;
      }
      if (clean > 0) {
        combo.current += clean;
        if (combo.current >= 2) setComboShow({ n: combo.current, at: Date.now() });
      }
    }
    for (const c of new Set(b.hits.map((h) => h.color))) {
      if (!b.s.cells.includes(c)) {
        setWave({ color: c, at: Date.now() + TRAVEL_MS });
        setTimeout(() => {
          play('chime', 0.85);
          buzz('double');
        }, TRAVEL_MS + 80);
      }
    }
    if (b.s.status === 'won' && a.s.status !== 'won') setTimeout(() => play('win'), TRAVEL_MS + 200);
  };

  // Ray döngüsü: hız ayarına göre adım atar, silinen piksellerin patlamasını söndürür
  const stepMs = SPEED_MS[progress.speed];
  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    let last = Date.now();
    let acc = 0;
    const loop = () => {
      const now = Date.now();
      acc += now - last;
      last = now;
      let r = railRef.current;
      const fresh: (RailHit & { n: number })[] = [];
      while (acc >= stepMs && !isIdle(r) && r.s.status === 'playing') {
        const before = r;
        r = tick(level, r);
        for (const h of r.hits) {
          const n = (hitCount.current.get(h.rider) ?? 0) + 1;
          hitCount.current.set(h.rider, n);
          fresh.push({ ...h, n: Math.min(8, n + combo.current) });
        }
        afterTick(before, r);
        acc -= stepMs;
      }
      if (isIdle(r) || r.s.status !== 'playing') acc = 0;
      if (r !== railRef.current) {
        railRef.current = r;
        setRail(r);
      }
      setPops((ps) => {
        const kept = ps.filter((x) => now - x.at < POP_MS);
        const nextPops = fresh.length ? [...kept, ...fresh.map((h) => ({ ...h, at: now }))] : kept.length === ps.length ? ps : kept;
        return nextPops.length > 16 ? nextPops.slice(-16) : nextPops;
      });
      fresh.forEach((h, k) => {
        if (k >= 3) return;
        // Ses top piksele vardığında; aynı karede birden çok isabet varsa biraz aralıklı
        setTimeout(() => {
          popSound(h.n, 0.9);
          if (k === 0) buzz('hit');
        }, TRAVEL_MS + k * 45);
      });
      setWave((w) => (w && now - w.at > 800 ? null : w));
      setComboShow((c) => (c && now - c.at > 1400 ? null : c));
      setFrame(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [animating, level, stepMs]);

  // Kazanma / tıkanma titreşimi
  const lastStatus = useRef(s.status);
  useEffect(() => {
    if (s.status === lastStatus.current) return;
    lastStatus.current = s.status;
    if (s.status === 'won') haptic('win');
    else if (s.status === 'stuck') haptic('stuck');
  }, [s.status]);

  // Yarım kalan seviye kaydı: ray boşken, oynanırken
  const onSaveRef = useRef(props.onSave);
  onSaveRef.current = props.onSave;
  useEffect(() => {
    if (!onSaveRef.current || busy) return;
    if (s.status === 'won') onSaveRef.current(null);
    else if (s.launches > 0 || s.unlocked?.length) onSaveRef.current(s);
  }, [s, busy]);

  // Kazanınca ödül bir kez verilir
  useEffect(() => {
    if (s.status !== 'won' || wonReported.current) return;
    wonReported.current = true;
    const stars = starsFor(s, level);
    // Ödül kazanma anında sabitlenir (ör. Günlük Mozaik ödülü yalnızca ilk bitirişte)
    setWonCoins(coinsForRef.current(stars));
    onWinRef.current({ stars, launches: s.launches, parked: s.parked, usedHelp: usedHelp.current });
    track({ name: 'level_complete', level: trackId, launches: s.launches, parked: s.parked, stars });
  }, [s, trackId]);

  useEffect(() => {
    if (s.status !== 'stuck' || stuckReported.current === s) return;
    stuckReported.current = s;
    track({ name: 'level_stuck', level: trackId, launches: s.launches, overflow: !!s.overflow });
  }, [s, trackId]);

  /** Envanterden, yoksa coin ile. İkisi de yoksa dükkanı açar. */
  const spend = (kind: Booster): boolean => {
    if (progress.boosters[kind] > 0) {
      usedHelp.current = true;
      update((p) => ({ ...p, boosters: { ...p.boosters, [kind]: p.boosters[kind] - 1 } }));
      track({ name: 'booster_used', kind, source: 'inventory' });
      return true;
    }
    const price = ECONOMY.prices[kind];
    if (progress.coins >= price) {
      usedHelp.current = true;
      update((p) => ({ ...p, coins: p.coins - price }));
      track({ name: 'booster_used', kind, source: 'coins' });
      return true;
    }
    // İsteğe bağlı reklam: güçlendirici ve coin yoksa, seviye başına her güçlendiriciden 1 kez video ile bedava
    if (money.rewardedAvailable() && !adBoosters.current.has(kind)) {
      Alert.alert(t('game.adBoosterTitle', { name: boosterName(kind) }), t('game.adBoosterBody'), [
        { text: t('common.notNow'), style: 'cancel' },
        { text: t('shop.title'), onPress: money.openShop },
        {
          text: t('game.adWatch'),
          onPress: async () => {
            const ok = await money.watchAd(`booster_${kind}`);
            if (!ok) return;
            adBoosters.current.add(kind);
            update((p) => ({ ...p, boosters: { ...p.boosters, [kind]: p.boosters[kind] + 1 } }));
          },
        },
      ]);
      return false;
    }
    money.openShop();
    return false;
  };

  const launch = (move: Move, auto = false) => {
    const cur = railRef.current;
    if (cur.s.status !== 'playing') return;
    if (!canLaunch(level, cur, move)) {
      if (onRail(cur) >= MAX_ON_RAIL) setMessage(t('game.railFull'));
      return;
    }
    if (move.from === 'lane' && move.depth) {
      if (!spend('pick')) return;
      setPickMode(false);
    }
    const next = railLaunch(level, cur, move);
    if (!auto) setHistory((h) => [...h, cur]);
    railRef.current = next;
    setRail(next);
    if (next.hits.length) {
      const hs = next.hits.map((h) => {
        const n = (hitCount.current.get(h.rider) ?? 0) + 1;
        hitCount.current.set(h.rider, n);
        return { ...h, at: Date.now(), n: Math.min(8, n + combo.current) };
      });
      setPops((ps) => [...ps, ...hs]);
      hs.forEach((h, k) => setTimeout(() => popSound(h.n, 0.9), TRAVEL_MS + k * 40));
    }
    setPreview(null);
    setHintMove(null);
    setMessage(null);
    haptic('tap');
    play('tap', 0.8);
    setTimeout(() => play('launch', 0.5), 50);
  };

  // Son flox kaldıysa oyuncuyu bekletmeden otomatik gönder (ray boşken; geri al geçmişine yazılmaz)
  const lastMove: Move | null = (() => {
    if (busy || s.status !== 'playing' || floxesLeft(s) + s.dock.length !== 1) return null;
    if (s.dock.length) return { from: 'dock', index: 0 };
    return { from: 'lane', index: s.lanes.findIndex((l) => l.length > 0) };
  })();
  const autoRef = useRef(() => {});
  autoRef.current = () => {
    if (lastMove) launch(lastMove, true);
  };
  const autoReady = !!lastMove && canLaunch(level, rail, lastMove);
  useEffect(() => {
    if (!autoReady) return;
    const id = setTimeout(() => autoRef.current(), AUTO_LAUNCH_MS);
    return () => clearTimeout(id);
  }, [autoReady, s.launches]);

  /** Tura dokununca raydakiler hemen bitsin (sabırsız oyuncu için) */
  const skipAnim = () => {
    if (!busy) return;
    const next = finish(level, railRef.current);
    railRef.current = next;
    setRail(next);
  };

  const showPreview = (flox: Flox) => {
    if (busy) return;
    const r = runLoop(s.cells, level.w, level.h, flox);
    setPreview({ cells: new Set(r.hits.map((h) => h.cell)), left: r.left });
  };

  const undo = () => {
    if (history.length === 0 || s.status === 'won') return;
    if (!spend('undo')) return;
    const prev = history[history.length - 1];
    railRef.current = prev;
    setRail(prev);
    setHistory((h) => h.slice(0, -1));
    setHintMove(null);
    setPickMode(false);
  };

  const restart = () => {
    // Hamle yapılmış bir denemeyi baştan başlatmak 1 can harcar
    const played = history.length > 0 || railRef.current.s.launches > 0;
    if (played && props.payRestart && !props.payRestart()) return;
    resetBoard();
  };

  const lives = settleLives(progress.lives, trustedNow(progress)).count;
  const canEarnLife = !!props.payRestart && lives < MAX_LIVES && !infiniteLivesActive(progress, trustedNow(progress));

  /** İsteyen oyuncu video izleyip 1 can kazanır */
  const earnLifeByAd = async () => {
    if (adBusy) return;
    if (!money.rewardedAvailable()) {
      Alert.alert(t('game.adNone'));
      return;
    }
    setAdBusy(true);
    const ok = await money.watchAd('life');
    setAdBusy(false);
    if (ok) update((p) => ({ ...p, lives: addLives(p.lives, 1, trustedNow(p)) }));
  };

  // Canlar doluyken: video izleyen can harcamadan baştan başlar
  const restartByAd = async () => {
    if (adBusy) return;
    setAdBusy(true);
    const ok = await money.watchAd('life');
    setAdBusy(false);
    if (ok) resetBoard();
  };

  const resetBoard = () => {
    const fresh = railFrom(initialState(level));
    railRef.current = fresh;
    setRail(fresh);
    setHistory([]);
    setPops([]);
    setHintMove(null);
    setPickMode(false);
    setMessage(null);
    props.onSave?.(null);
  };

  const askHint = () => {
    if (busy || s.status !== 'playing') return;
    const m = hint(level, s);
    if (!m) {
      setMessage(t('game.noSolution'));
      return;
    }
    if (!spend('hint')) return;
    setHintMove(m);
  };

  const togglePick = () => {
    if (s.status !== 'playing') return;
    const hasBehind = s.lanes.some((l, i) => l.length > 1 && lockRemaining(level, s, i) === 0);
    if (!hasBehind) {
      setMessage(t('game.noPick'));
      return;
    }
    if (!pickMode && progress.boosters.pick === 0 && progress.coins < ECONOMY.prices.pick) {
      money.openShop();
      return;
    }
    setPickMode((v) => !v);
    setMessage(pickMode ? null : t('game.pickHint'));
  };

  const extraSlot = () => {
    if (s.status !== 'playing') return;
    if (locks.length === 0) {
      setMessage(t('game.dockMax'));
      return;
    }
    if (!spend('extraSlot')) return;
    unlockSlot(locks[0]);
  };

  // Kilitli rıhtım yerleri: biri reklamla, biri elmasla; seviye (deneme) boyunca açık kalır
  const locks = dockLocks(level.dockSize, s.unlocked, !!props.payContinue);
  const unlockSlot = (kind: DockLock) => {
    usedHelp.current = true;
    const open = (r: RailState): RailState => ({ ...r, s: { ...r.s, unlocked: [...(r.s.unlocked ?? []), kind] } });
    setRail((cur) => (cur.s.unlocked?.includes(kind) ? cur : open(addSlot(level, cur))));
    // Geri al, açılan yeri geri kilitlemesin
    setHistory((h) => h.map((r) => open({ ...r, s: { ...r.s, dockSize: r.s.dockSize + 1 } })));
  };

  // Tıkanınca kurtarma
  const today = todayUTC();
  const rescueAdsUsed = progress.rescueAdsToday.day === today ? progress.rescueAdsToday.count : 0;
  const canRescueAd = rescueAdsUsed < ECONOMY.rescueAdsPerDay && money.rewardedAvailable();

  const openByAd = async () => {
    if (adBusy) return;
    if (!canRescueAd) {
      setMessage(t('game.adNone'));
      return;
    }
    setAdBusy(true);
    const ok = await money.watchAd('rescue');
    setAdBusy(false);
    if (!ok) return;
    update((p) => ({ ...p, rescueAdsToday: { day: today, count: rescueAdsUsed + 1 } }));
    track({ name: 'booster_used', kind: 'extraSlot', source: 'ad' });
    unlockSlot('ad');
  };

  const openByGems = () => {
    if (!locks.includes('gem') || !props.payContinue?.()) return;
    track({ name: 'booster_used', kind: 'extraSlot', source: 'gems' });
    unlockSlot('gem');
  };

  /** Rıhtımdaki kilide dokunma: yanlışlıkla harcanmasın diye önce sorulur */
  const askUnlock = (kind: DockLock) => {
    if (s.status !== 'playing') return;
    const ad = kind === 'ad';
    Alert.alert(t('game.dockUnlockTitle'), t('game.dockUnlockBody'), [
      { text: t('common.notNow'), style: 'cancel' },
      { text: ad ? t('game.adWatch') : `💎 ${props.continueGems ?? ''}`, onPress: ad ? openByAd : openByGems },
    ]);
  };

  const rescueBySpend = () => {
    if (locks.length === 0 || !spend('extraSlot')) return;
    unlockSlot(locks[0]);
  };

  const doubleCoins = async () => {
    if (adBusy || doubled) return;
    setAdBusy(true);
    const ok = await money.watchAd('double_coins');
    setAdBusy(false);
    if (!ok) return;
    setDoubled(true);
    update((p) => ({ ...p, coins: p.coins + earned }));
  };

  // Ekranda gösterilen durum: ray simülasyonu doğrudan çizilir
  const limits = starLimits(level);
  const liveStars = starsFor(s, level);
  // Bir flox daha rıhtıma inerse yıldız gidecekse uyarı
  const starEdge: 0 | 2 | 3 =
    s.status !== 'playing' ? 0 : s.parked === 0 ? 0 : liveStars === 3 && s.parked === limits.three ? 3 : liveStars === 2 && s.parked === limits.two ? 2 : 0;
  const now = Date.now();
  const tokenSize = RAIL - 2;
  const tokens = rail.riders.map((rd) => ({ rd, ...stopPos(path[Math.min(rd.pos, path.length - 1)]) }));
  const trailStyle = trailStyleFor(progress.cosmetics.trail);
  const popStyle = popStyleFor(progress.cosmetics.pop);
  const beamStyle = beamStyleFor(progress.cosmetics.beam);
  const trailLen = TRAIL_LEN[trailStyle];
  const trails = rail.riders.flatMap((rd) =>
    Array.from({ length: trailLen }, (_, i) => i + 1)
      .filter((k) => rd.pos - k >= 0)
      .map((k) => ({ id: rd.id, k, color: rd.flox.color, ...stopPos(path[rd.pos - k]) })),
  );
  const popViews = pops.map((p) => ({ ...p, t: Math.min(1, (now - p.at) / POP_MS) }));
  const WAVE_MS = 750;
  const waveView = wave && now >= wave.at && now - wave.at < WAVE_MS ? { color: wave.color, k: (now - wave.at) / WAVE_MS } : null;
  const comboView = comboShow && now - comboShow.at < 1400 ? { n: comboShow.n, k: (now - comboShow.at) / 1400 } : null;
  const railStops = useMemo(() => path.map((st) => stopPos(st)), [path, stopPos]);

  const infoText = preview
    ? preview.left === 0
      ? t('game.previewClean')
      : t('game.previewPark', { hits: preview.cells.size, left: preview.left })
    : (message ?? t('game.idle', { n: floxesLeft(s) }));

  const boosterLabel = (k: Booster) =>
    progress.boosters[k] > 0 ? t('game.uses', { n: progress.boosters[k] }) : `● ${ECONOMY.prices[k]}`;
  const boosterBadge = (k: Booster) =>
    progress.boosters[k] > 0
      ? { text: `${progress.boosters[k]}`, coin: false }
      : { text: `${ECONOMY.prices[k]}`, coin: true };

  return (
    <SkinCtx.Provider value={skin}>
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ThemeScene theme={theme} w={width} h={height} />
      <View style={styles.header}>
        <Pressable onPress={props.onExit} hitSlop={12} style={styles.headerSide}>
          <Text style={styles.headerBtn}>{t('common.back')}</Text>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.title}>{heading}</Text>
          {(level.hard || level.title) && (
            <Text style={level.hard ? styles.hard : styles.picTitle}>
              {level.hard ? t('game.hardTag') : pictureName(level.title ?? '')}
            </Text>
          )}
        </View>
        <Pressable onPress={money.openShop} hitSlop={12} style={[styles.headerSide, { alignItems: 'flex-end' }]}>
          <Text style={styles.coinText}>● {progress.coins} +</Text>
        </Pressable>
      </View>

      {/* Tahta + ray. Tur sırasında dokununca tur hızla biter. */}
      <Pressable
        onPress={skipAnim}
        style={{ width: boardW + RAIL * 2, height: boardH + RAIL * 2, alignSelf: 'center' }}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.rail, borderRadius: RAIL, borderWidth: 2, borderColor: theme.railEdge },
          ]}
        />
        <RailStops stops={railStops} stopColor={theme.stop} />
        <BoardGrid
          level={level}
          cells={s.cells}
          hidden={s.hidden}
          preview={preview}
          boardW={boardW}
          boardH={boardH}
          cs={cs}
          boardBg={theme.board}
          cellStyle={cellStyle}
          colorBlind={colorBlind}
        />
        {/* İsabet: vuran flox'tan parlak top piksele uçar (iz: market'teki isabet izi), varınca piksel patlar */}
        {popViews.map((p) => {
          if (p.pos === undefined || p.pos < 0) return null;
          const from = stopPos(path[Math.min(p.pos, path.length - 1)]);
          const to = { x: RAIL + (p.cell % level.w) * cs + cs / 2, y: RAIL + Math.floor(p.cell / level.w) * cs + cs / 2 };
          const color = COLORS[p.color];
          if (p.t < TRAVEL) {
            const u = p.t / TRAVEL;
            const e = 1 - Math.pow(1 - u, 2.2);
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const dist = Math.hypot(dx, dy) || 1;
            // Yakın piksellerde de uzaktaki gibi akıcı bir kavis ve süzülme hissi için dikey yay
            const nx = -dy / dist;
            const ny = dx / dist;
            const arcDir = p.cell % 2 === 0 ? 1 : -1;
            const arcH = Math.max(cs * 1.15, Math.min(cs * 2.2, dist * 0.22)) * arcDir;
            const at = (k: number) => {
              const bend = Math.sin(Math.PI * k) * arcH;
              return { x: from.x + dx * k + nx * bend, y: from.y + dy * k + ny * bend };
            };
            const head = at(e);
            const preScale = 1 + 0.14 * u;
            const preSize = (cs - 2) * preScale;
            return (
              <React.Fragment key={`fly${p.cell}-${p.rider}`}>
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: to.x - preSize / 2,
                    top: to.y - preSize / 2,
                    width: preSize,
                    height: preSize,
                    borderRadius: cs * 0.22 * preScale,
                    backgroundColor: color,
                  }}
                />
                <BeamView kind={beamStyle} from={from} to={head} color={color} fade={0.6 + 0.3 * u} thick={Math.max(2.5, cs * 0.17)} />
                {[0.14, 0.3].map((d, i) => {
                  const q = at(Math.max(0, e - d));
                  const r = cs * (0.28 - i * 0.07);
                  return <View key={i} pointerEvents="none" style={{ position: 'absolute', left: q.x - r, top: q.y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color, opacity: 0.48 - i * 0.16 }} />;
                })}
                <Ball x={head.x} y={head.y} size={Math.max(14, cs * 0.78)} color={color} gold={beamStyle === 'altin'} />
              </React.Fragment>
            );
          }
          return (
            <Burst
              key={`burst${p.cell}-${p.rider}`}
              x={to.x}
              y={to.y}
              cs={cs}
              color={color}
              v={(p.t - TRAVEL) / (1 - TRAVEL)}
              fx={fx}
              seed={p.cell}
              text={fx === 'high' || (fx === 'normal' && ((p.n ?? 1) === 1 || (p.n ?? 1) % 3 === 0))}
            />
          );
        })}
        {popViews
          .filter((p) => p.t >= TRAVEL)
          .map((p) => (
            <PopView
              key={`pop${p.cell}-${p.rider}`}
              kind={popStyle}
              x={RAIL + (p.cell % level.w) * cs + 1}
              y={RAIL + Math.floor(p.cell / level.w) * cs + 1}
              size={cs - 2}
              color={COLORS[p.color]}
              t={(p.t - TRAVEL) / (1 - TRAVEL)}
            />
          ))}
        {/* Art arda temiz atış serisi */}
        {comboView && (
          <View pointerEvents="none" style={{ position: 'absolute', top: RAIL + 8, left: 0, right: 0, alignItems: 'center', zIndex: 5 }}>
            <Text
              style={[
                styles.combo,
                {
                  opacity: comboView.k > 0.75 ? (1 - comboView.k) * 4 : 1,
                  transform: [{ scale: comboView.k < 0.15 ? 0.6 + comboView.k * 2.7 : 1 }, { translateY: -comboView.k * 10 }],
                },
              ]}
            >
              {t('game.combo', { n: comboView.n })}
            </Text>
          </View>
        )}
        {/* Bir renk bitti: tahtada ışık dalgası */}
        {waveView && (
          <View pointerEvents="none" style={{ position: 'absolute', left: RAIL, top: RAIL, width: boardW, height: boardH, overflow: 'hidden', borderRadius: 8 }}>
            <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: COLORS[waveView.color], opacity: 0.16 * (1 - waveView.k) }} />
            <View
              style={{
                position: 'absolute',
                top: -boardH * 0.2,
                height: boardH * 1.4,
                width: boardW * 0.28,
                left: -boardW * 0.3 + waveView.k * boardW * 1.35,
                backgroundColor: '#E9E4F0',
                opacity: 0.55 * Math.sin(Math.PI * waveView.k),
                transform: [{ rotate: '18deg' }],
              }}
            />
          </View>
        )}
        {trails.map((tr) => (
          <TrailDot
            key={`tr${tr.id}-${tr.k}`}
            kind={trailStyle}
            x={tr.x}
            y={tr.y}
            k={tr.k}
            len={trailLen}
            size={tokenSize}
            color={tr.color}
          />
        ))}
        {tokens.map((tk) => (
          <View
            key={`tk${tk.rd.id}`}
            pointerEvents="none"
            style={{ position: 'absolute', left: tk.x - tokenSize / 2, top: tk.y - tokenSize / 2 }}
          >
            {/* Az önce vuran flox büyür ve beyaz halka alır: hangi flox'un vurduğu görünür */}
            {(() => {
              const fresh = popViews.find((p) => p.rider === tk.rd.id && p.t < 0.6);
              const k = fresh ? 1.35 - fresh.t * 0.5 : 1;
              return (
                <View style={{ transform: [{ scale: k }] }}>
                  {fresh && (
                    <View
                      style={{
                        position: 'absolute',
                        left: -3,
                        top: -3,
                        width: tokenSize + 6,
                        height: tokenSize + 6,
                        borderRadius: tokenSize,
                        borderWidth: 2.5,
                        borderColor: '#FFFFFF',
                      }}
                    />
                  )}
                  <FloxView flox={riderFlox(tk.rd)} size={tokenSize} />
                </View>
              );
            })()}
          </View>
        ))}
      </Pressable>

      <Text style={styles.info}>{infoText}</Text>

      {/* Yıldız göstergesi: kurallar açık; rıhtıma inen flox arttıkça yıldız söner */}
      <Pressable onPress={() => setRulesOpen(true)} style={styles.meter} accessibilityRole="button" accessibilityLabel={t('game.starRulesTitle')}>
        <Text style={styles.meterStars}>
          {'★'.repeat(liveStars)}
          <Text style={{ color: UI.panelHi }}>{'★'.repeat(3 - liveStars)}</Text>
        </Text>
        {starEdge ? (
          <Anim kind="pulse" ms={700}>
            <Text style={[styles.meterText, { color: UI.danger }]} numberOfLines={1}>
              {t(starEdge === 3 ? 'game.starWarn3' : 'game.starWarn2')}
            </Text>
          </Anim>
        ) : (
          <Text style={styles.meterText} numberOfLines={1}>
            {t('game.starMeter', { n: s.parked, three: limits.three, two: limits.two })}
          </Text>
        )}
        <View style={styles.meterQ}>
          <Text style={styles.meterQText}>?</Text>
        </View>
      </Pressable>
      <Sheet visible={rulesOpen} onClose={() => setRulesOpen(false)}>
        <Text style={styles.overTitle}>{t('game.starRulesTitle')}</Text>
        <Text style={[styles.overSub, { textAlign: 'left', alignSelf: 'stretch' }]}>{t('game.starRulesBody', { three: limits.three, two: limits.two })}</Text>
        <View style={{ alignSelf: 'stretch', gap: 6, marginTop: 8 }}>
          {([
            [3, t('game.ruleThree', { n: limits.three })],
            [2, t('game.ruleTwo', { n: limits.two })],
            [1, t('game.ruleOne')],
          ] as [number, string][]).map(([k, txt]) => (
            <Text key={k} style={styles.ruleRow}>
              <Text style={{ color: UI.goldText }}>{'★'.repeat(k)}</Text>
              <Text style={{ color: UI.panelHi }}>{'★'.repeat(3 - k)}</Text>
              {'  '}
              {txt}
            </Text>
          ))}
        </View>
        <Btn label={t('market.close')} primary onPress={() => setRulesOpen(false)} />
      </Sheet>

      {/* Rıhtım */}
      <View style={[styles.dock, { backgroundColor: theme.panel }]}>
        {Array.from({ length: s.dockSize }, (_, i) => {
          const f = s.dock[i];
          const move: Move = { from: 'dock', index: i };
          return (
            <View key={i} style={[styles.slot, { backgroundColor: theme.bg }]}>
              {f && (
                <FloxButton
                  flox={f}
                  colorBlind={colorBlind}
                  size={38}
                  disabled={onRail(rail) >= MAX_ON_RAIL}
                  highlight={sameMove(hintMove, move)}
                  onPress={() => launch(move)}
                  onLongPress={() => showPreview(f)}
                  onPressOut={() => setPreview(null)}
                />
              )}
            </View>
          );
        })}
        {locks.map((k) => (
          <Pressable
            key={k}
            onPress={() => askUnlock(k)}
            style={[styles.slot, styles.slotLocked]}
            accessibilityRole="button"
            accessibilityLabel={t('game.dockUnlockTitle')}
          >
            <Text style={styles.slotLockIcon}>🔒</Text>
            <Text style={styles.slotLockText}>{k === 'ad' ? '▶' : `💎${props.continueGems ?? ''}`}</Text>
          </Pressable>
        ))}
      </View>

      {/* Şeritler */}
      <View style={styles.lanes}>
        {s.lanes.map((lane, li) => {
          const rest = lane.slice(0, laneRows);
          const hidden = lane.length - rest.length;
          const lockLeft = lockRemaining(level, s, li);
          if (lockLeft > 0 && lane.length > 0)
            return (
              <View key={li} style={styles.lane}>
                <View style={styles.lock}>
                  <Text style={styles.lockIcon}>🔒</Text>
                  <Text style={styles.lockText}>{lockLeft}</Text>
                </View>
                <Text style={styles.more}>{t('game.lockFlox', { n: lane.length })}</Text>
              </View>
            );
          return (
            <View key={li} style={styles.lane}>
              {rest.map((f, k) => {
                const move: Move = { from: 'lane', index: li, depth: k };
                if (k === 0 || pickMode)
                  return (
                    <View key={k} style={{ marginTop: k === 0 ? 0 : 4 }}>
                      <FloxButton
                        flox={f}
                        colorBlind={colorBlind}
                        size={k === 0 ? 48 : 36}
                        disabled={onRail(rail) >= MAX_ON_RAIL}
                        highlight={k === 0 ? sameMove(hintMove, move) : pickMode}
                        onPress={() => launch(k === 0 ? { from: 'lane', index: li } : move)}
                        onLongPress={() => showPreview(f)}
                        onPressOut={() => setPreview(null)}
                      />
                    </View>
                  );
                return (
                  <View key={k} style={{ opacity: 0.6 - k * 0.15, marginTop: 4 }}>
                    <FloxView flox={f} size={36} colorBlind={colorBlind} />
                  </View>
                );
              })}
              {hidden > 0 && <Text style={styles.more}>+{hidden}</Text>}
            </View>
          );
        })}
      </View>

      <View style={styles.toolbar}>
        <Tool
          icon="↶"
          label={boosterName('undo')}
          badge={boosterBadge('undo')}
          disabled={history.length === 0 || s.status === 'won'}
          onPress={undo}
        />
        <Tool
          icon="💡"
          label={boosterName('hint')}
          badge={boosterBadge('hint')}
          disabled={busy || s.status !== 'playing'}
          onPress={askHint}
        />
        <Tool
          icon="⇡"
          label={boosterName('pick')}
          badge={boosterBadge('pick')}
          active={pickMode}
          disabled={s.status !== 'playing'}
          onPress={togglePick}
        />
        <Tool
          icon="＋"
          label={boosterName('extraSlot')}
          badge={boosterBadge('extraSlot')}
          disabled={s.status !== 'playing'}
          onPress={extraSlot}
        />
        <Tool icon="↻" label={props.payRestart ? `${t('game.restart')} ♥1` : t('game.restart')} onPress={restart} />
      </View>

      {s.status === 'won' && pops.length === 0 && (
        <Overlay confetti={fx !== 'low'}>
          <Text style={styles.overTitle}>{starsFor(s, level) === 3 ? t('game.perfect') : t('game.done')}</Text>
          <WinStars n={starsFor(s, level)} />
          <Text style={styles.overSub}>
            {t('game.summary', { n: s.launches, park: s.parked === 0 ? t('game.noPark') : t('game.park', { n: s.parked }) })}
            {'\n'}
            {t('game.starsWhy', { three: limits.three, two: limits.two })}
          </Text>
          {earned > 0 && <Text style={styles.reward}>{t('game.reward', { n: doubled ? earned * 2 : earned })}</Text>}
          {props.winPicture && (
            <View style={styles.unlock}>
              <PixelArt pic={props.winPicture} size={84} />
              <View style={{ flex: 1 }}>
                <Text style={styles.unlockSub}>{t('game.addedToAlbum')}</Text>
                <Text style={styles.unlockTitle}>{pictureName(props.winPicture.key)}</Text>
              </View>
            </View>
          )}
          {props.winMap && (
            <View style={styles.mapDone}>
              <Text style={styles.unlockTitle}>
                {props.winMap.icon} {t('maps.done', { name: mapName(props.winMap.key) })}
              </Text>
              <RewardLine reward={props.winMap.reward} />
            </View>
          )}
          <Btn label={props.nextLabel} primary disabled={adBusy} onPress={onNext} />
          {props.extraWinAction && (
            <Btn
              label={props.extraWinAction.label}
              onPress={() =>
                props.extraWinAction!.onPress({
                  stars: starsFor(s, level),
                  launches: s.launches,
                  parked: s.parked,
                  usedHelp: usedHelp.current,
                })
              }
            />
          )}
          {earned > 0 && !doubled && money.rewardedAvailable() && (
            <Btn label={t('game.adDouble', { n: earned * 2 })} gold loading={adBusy} onPress={doubleCoins} />
          )}
          {props.nextLabel !== t('common.home') && <TextLink label={t('common.home')} onPress={props.onExit} />}
        </Overlay>
      )}
      {s.status === 'stuck' && (
        <Overlay>
          <Text style={styles.overTitle}>{t('game.stuck')}</Text>
          <Text style={styles.overSub}>
            {s.overflow ? t('game.stuckOverflow') : t('game.stuckDeadlock')}
          </Text>
          <View style={{ height: 8 }} />
          {s.overflow && locks.includes('ad') && canRescueAd && (
            <Btn label={t('game.rescueAd')} gold loading={adBusy} onPress={openByAd} />
          )}
          {s.overflow && locks.includes('gem') && (
            <Btn label={`💎 ${props.continueGems ?? ''} · ${t('game.continueGems')}`} primary onPress={openByGems} />
          )}
          {s.overflow && locks.length > 0 && (
            <Btn label={t('game.rescueSpend', { cost: boosterLabel('extraSlot') })} onPress={rescueBySpend} />
          )}
          <Btn label={t('game.undoCost', { cost: boosterLabel('undo') })} onPress={undo} />
          {props.payRestart && <Text style={styles.overSub}>{t('game.livesNow', { n: lives, max: MAX_LIVES })}</Text>}
          {canEarnLife && <Btn label={t('game.earnLifeAd')} gold loading={adBusy} onPress={earnLifeByAd} />}
          {!canEarnLife && props.payRestart && money.rewardedAvailable() && (
            <Btn label={t('game.restartAd')} gold loading={adBusy} onPress={restartByAd} />
          )}
          <Btn label={props.payRestart ? t('game.restartLife') : t('game.restartFull')} onPress={restart} />
          <TextLink label={t('common.home')} onPress={props.onExit} />
        </Overlay>
      )}
    </View>
    </SkinCtx.Provider>
  );
}

export const FloxView = React.memo(function FloxView({ flox, size, style }: { flox: Flox; size: number; colorBlind?: boolean; style?: FloxStyle }) {
  const ctx = useContext(SkinCtx);
  const kind = style ?? ctx.flox;
  const colorBlind = ctx.colorBlind;
  const isLight = flox.color === 8;
  const txtColor = isLight ? UI.text : '#FFFFFF';
  const lightBorder = isLight ? { borderWidth: 1.5, borderColor: 'rgba(42,37,80,0.24)' } : null;
  const label = (
    <>
      {colorBlind && <Text style={[styles.floxSym, { fontSize: size * 0.24, color: txtColor }]}>{SYMBOLS[flox.color]}</Text>}
      <Text style={[styles.floxText, { fontSize: size * (colorBlind ? 0.3 : 0.36), color: txtColor }]}>{flox.charge}</Text>
    </>
  );
  if (kind === 'elmas') {
    const d = size * 0.74;
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={[
            styles.flox,
            {
              position: 'absolute',
              width: d,
              height: d,
              borderRadius: d * 0.16,
              backgroundColor: COLORS[flox.color],
              transform: [{ rotate: '45deg' }],
            },
          ]}
        >
          <View style={[styles.gloss, { width: d * 0.5, height: d * 0.16, borderRadius: d, top: d * 0.12, left: d * 0.12 }]} />
        </View>
        {label}
      </View>
    );
  }
  if (kind === 'halka')
    return (
      <View
        style={[
          styles.flox,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: Math.max(3, size * 0.16),
            borderColor: COLORS[flox.color],
            backgroundColor: 'rgba(10,14,24,0.85)',
          },
        ]}
      >
        <Text style={[styles.floxText, { color: COLORS[flox.color], fontSize: size * 0.34 }]}>{flox.charge}</Text>
      </View>
    );
  if (kind === 'gozlu') {
    const eye = size * 0.24;
    const pupil = eye * 0.5;
    return (
      <View style={[styles.flox, { width: size, height: size, borderRadius: size / 2, backgroundColor: COLORS[flox.color] }]}>
        {[0.2, 0.56].map((fx) => (
          <View
            key={fx}
            style={{
              position: 'absolute',
              top: size * 0.14,
              left: size * fx,
              width: eye,
              height: eye,
              borderRadius: eye,
              backgroundColor: '#E9E4F0',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            <View style={{ width: pupil, height: pupil, borderRadius: pupil, backgroundColor: '#12141C', marginBottom: 1 }} />
          </View>
        ))}
        <Text style={[styles.floxText, { fontSize: size * 0.3, marginTop: size * 0.3, color: txtColor }]}>{flox.charge}</Text>
      </View>
    );
  }
  const radius = kind === 'kup' ? size * 0.24 : size / 2;
  return (
    <View
      style={[
        styles.flox,
        { width: size, height: size, borderRadius: radius, backgroundColor: COLORS[flox.color], overflow: 'hidden' },
        lightBorder,
      ]}
    >
      {kind === 'parlak' && (
        <View
          style={[
            styles.gloss,
            { width: size * 0.26, height: size * 0.26, borderRadius: size, top: size * 0.12, left: size * 0.16 },
          ]}
        />
      )}
      {kind === 'kup' && (
        <View style={[styles.gloss, { left: 0, right: 0, top: 0, height: size * 0.3, borderRadius: 0, opacity: 0.25 }]} />
      )}
      {label}
    </View>
  );
});

const RailStops = React.memo(function RailStops({
  stops,
  stopColor,
}: {
  stops: { x: number; y: number }[];
  stopColor: string;
}) {
  return (
    <>
      {stops.map((p, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: p.x - 2,
            top: p.y - 2,
            width: 4,
            height: 4,
            borderRadius: 2,
            backgroundColor: stopColor,
            opacity: i === 0 ? 1 : 0.35,
          }}
        />
      ))}
    </>
  );
});

const BoardGrid = React.memo(function BoardGrid({
  level,
  cells,
  hidden,
  preview,
  boardW,
  boardH,
  cs,
  boardBg,
  cellStyle,
  colorBlind,
}: {
  level: Level;
  cells: number[];
  hidden: boolean[];
  preview: { cells: Set<number>; left: number } | null;
  boardW: number;
  boardH: number;
  cs: number;
  boardBg: string;
  cellStyle: CellStyle;
  colorBlind: boolean;
}) {
  return (
    <View
      style={{
        position: 'absolute',
        left: RAIL,
        top: RAIL,
        width: boardW,
        height: boardH,
        backgroundColor: boardBg,
        borderRadius: 6,
      }}
    >
      {Array.from({ length: level.h }, (_, y) => (
        <View key={y} style={{ flexDirection: 'row' }}>
          {Array.from({ length: level.w }, (_, x) => {
            const i = y * level.w + x;
            const c = cells[i];
            const marked = preview?.cells.has(i);
            const secret = hidden[i];
            return (
              <View key={x} style={{ width: cs, height: cs, padding: 1 }}>
                {c !== EMPTY && (
                  <Pixel
                    size={cs - 2}
                    color={secret ? UI.secret : COLORS[c]}
                    style={cellStyle}
                    marked={!!marked}
                    dimmed={!!preview && !marked}
                  >
                    {secret ? (
                      <Text style={[styles.cellMark, { fontSize: cs * 0.5, color: UI.dim }]}>?</Text>
                    ) : (
                      colorBlind &&
                      cs >= 16 && <Text style={[styles.cellMark, { fontSize: cs * 0.45 }]}>{SYMBOLS[c]}</Text>
                    )}
                  </Pixel>
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
});

/** Tahtadaki tek piksel; marketteki piksel stiline göre çizilir. */
export const Pixel = React.memo(function Pixel(props: {
  size: number;
  color: string;
  style: CellStyle;
  marked?: boolean;
  dimmed?: boolean;
  children?: React.ReactNode;
}) {
  const { size, style } = props;
  const radius =
    style === 'boncuk'
      ? size / 2
      : style === 'karo'
        ? 1
        : style === 'seker'
          ? size / 3
          : style === 'tugla'
            ? 3
            : Math.max(2, size / 5);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: props.color,
        borderWidth: props.marked ? 2 : style === 'karo' || props.color === COLORS[8] ? 1 : 0,
        borderColor: props.marked ? '#FFFFFF' : props.color === COLORS[8] ? 'rgba(42,37,80,0.24)' : 'rgba(0,0,0,0.3)',
        opacity: props.dimmed ? 0.5 : 1,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {style === 'tugla' ? (
        <View
          style={{
            position: 'absolute',
            width: size * 0.52,
            height: size * 0.52,
            borderRadius: size,
            borderWidth: 1.5,
            borderColor: 'rgba(0,0,0,0.25)',
            backgroundColor: 'rgba(255,255,255,0.18)',
          }}
        />
      ) : style === 'kristal' ? (
        <>
          <View
            style={{
              position: 'absolute',
              width: size,
              height: size,
              top: -size * 0.55,
              left: -size * 0.55,
              backgroundColor: '#E9E4F0',
              opacity: 0.28,
              transform: [{ rotate: '45deg' }],
            }}
          />
          <View
            style={{ position: 'absolute', width: size * 0.14, height: size * 0.14, borderRadius: size, backgroundColor: '#FFFFFF', opacity: 0.45, top: size * 0.16, right: size * 0.18 }}
          />
        </>
      ) : style === 'boncuk' ? (
        <View
          style={[styles.gloss, { width: size * 0.3, height: size * 0.3, borderRadius: size, top: size * 0.14, left: size * 0.16 }]}
        />
      ) : (
        <View
          style={[
            styles.gloss,
            { left: 0, right: 0, top: 0, height: size * (style === 'seker' ? 0.45 : 0.32), borderRadius: 0 },
            { opacity: style === 'seker' ? 0.32 : 0.18 },
          ]}
        />
      )}
      {style === 'seker' && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: size * 0.22, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      )}
      {props.children}
    </View>
  );
});

const TRAIL_LEN: Record<TrailStyle, number> = { standart: 3, kivilcim: 4, kuyruk: 6, gokkusagi: 5, baloncuk: 4 };

/** Flox izi: rayda flox'un arkasında kalan efekt (marketten) */
export function TrailDot(props: { kind: TrailStyle; x: number; y: number; k: number; len: number; size: number; color: number }) {
  const { kind, x, y, k, len, size, color } = props;
  const fade = 1 - k / (len + 1);
  const d = Math.max(4, size * (kind === 'kuyruk' ? 0.9 - k * 0.11 : 0.85 - k * 0.15));
  const base = { position: 'absolute' as const, left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: d };
  if (kind === 'baloncuk')
    return <View pointerEvents="none" style={[base, { borderWidth: 2, borderColor: COLORS[color], opacity: 0.7 * fade }]} />;
  if (kind === 'kivilcim') {
    const sp = size * 0.18;
    return (
      <>
        <View pointerEvents="none" style={[base, { backgroundColor: COLORS[color], opacity: 0.35 * fade }]} />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: x + (k % 2 ? sp : -sp) - 2,
            top: y + (k % 2 ? -sp : sp) - 2,
            width: 4,
            height: 4,
            borderRadius: 2,
            backgroundColor: '#E9E4F0',
            opacity: fade,
          }}
        />
      </>
    );
  }
  const c = kind === 'gokkusagi' ? COLORS[(color + k * 2) % 8] : COLORS[color];
  return <View pointerEvents="none" style={[base, { backgroundColor: c, opacity: (kind === 'gokkusagi' ? 0.7 : 0.5) * fade }]} />;
}

/** Piksel silinince çıkan efekt (marketten). t: 0 → 1 */
const RAINBOW = ['#F03A3A', '#FF8C1A', '#FFE03A', '#36C93A', '#3FE4F2', '#1E3FD8', '#D070FF'];

/** İsabet izi: flox'tan vurduğu piksele uzanan ışın (markette seçilen görünümle) */
export function BeamView(props: { kind: BeamStyle; from: { x: number; y: number }; to: { x: number; y: number }; color: string; fade: number; thick?: number }) {
  const { kind, from, to, color, fade } = props;
  const th = props.thick ?? 5;
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const ang = Math.atan2(to.y - from.y, to.x - from.x);
  const bar = (w: number, c: string, extra: object = {}) => (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (from.x + to.x) / 2 - len / 2,
        top: (from.y + to.y) / 2 - w / 2,
        width: len,
        height: w,
        borderRadius: w,
        backgroundColor: c,
        opacity: fade,
        transform: [{ rotate: `${ang}rad` }],
        ...extra,
      }}
    />
  );
  // Yol boyunca n nokta
  const along = (n: number) =>
    Array.from({ length: n }, (_, i) => {
      const k = (i + 0.5) / n;
      return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, k, i };
    });
  if (kind === 'lazer')
    return (
      <>
        {bar(th * 2.2, color, { opacity: fade * 0.35 })}
        {bar(Math.max(2, th * 0.45), '#FFFFFF', { shadowColor: color, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } })}
      </>
    );
  if (kind === 'noktali' || kind === 'gokkusagi' || kind === 'yildiz') {
    const n = Math.max(3, Math.round(len / (th * 2.4)));
    return (
      <>
        {along(n).map((p) =>
          kind === 'yildiz' ? (
            <Text
              key={p.i}
              pointerEvents="none"
              style={{ position: 'absolute', left: p.x - th, top: p.y - th * 1.2, fontSize: th * 2.2, color: p.i % 2 ? '#FFFFFF' : color, opacity: fade * (0.5 + 0.5 * p.k) }}
            >
              ✦
            </Text>
          ) : (
            <View
              key={p.i}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: p.x - th * 0.7,
                top: p.y - th * 0.7,
                width: th * 1.4,
                height: th * 1.4,
                borderRadius: th,
                backgroundColor: kind === 'gokkusagi' ? RAINBOW[p.i % RAINBOW.length] : color,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.8)',
                opacity: fade * (0.45 + 0.55 * p.k),
              }}
            />
          ),
        )}
      </>
    );
  }
  if (kind === 'simsek') {
    // Zikzak: yol 4 parçaya bölünür, ara noktalar dikine bir sağa bir sola kayar
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const amp = th * 1.6;
    const pts = [0, 0.25, 0.5, 0.75, 1].map((k, i) => ({
      x: from.x + (to.x - from.x) * k + (i > 0 && i < 4 ? nx * amp * (i % 2 ? 1 : -1) : 0),
      y: from.y + (to.y - from.y) * k + (i > 0 && i < 4 ? ny * amp * (i % 2 ? 1 : -1) : 0),
    }));
    return (
      <>
        {pts.slice(1).map((b, i) => (
          <BeamView key={i} kind="standart" from={pts[i]} to={b} color={i % 2 ? '#FFFFFF' : color} fade={fade} thick={th * 0.8} />
        ))}
      </>
    );
  }
  if (kind === 'altin')
    return (
      <>
        {bar(th * 1.6, '#FFC93C', { borderWidth: 1.5, borderColor: '#FFF3B0' })}
        {along(4).map((p) => (
          <Text key={p.i} pointerEvents="none" style={{ position: 'absolute', left: p.x - th, top: p.y - th * 2.4, fontSize: th * 1.8, color: '#FFF3B0', opacity: fade }}>
            ✦
          </Text>
        ))}
      </>
    );
  return bar(th, color, { borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' });
}

export function PopView(props: { kind: PopStyle; x: number; y: number; size: number; color: string; t: number }) {
  const { kind, x, y, size, color, t } = props;
  if (kind === 'halka')
    return (
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: size,
          borderWidth: 3,
          borderColor: color,
          opacity: 1 - t,
          transform: [{ scale: 0.6 + t * 1.4 }],
        }}
      />
    );
  if (kind === 'konfeti') {
    const bit = Math.max(3, size * 0.3);
    const dist = size * 0.9 * t;
    return (
      <>
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([dx, dy], i) => (
          <View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: x + size / 2 - bit / 2 + dx * dist,
              top: y + size / 2 - bit / 2 + dy * dist,
              width: bit,
              height: bit,
              borderRadius: 1,
              backgroundColor: i % 2 ? '#E9E4F0' : color,
              opacity: 1 - t,
              transform: [{ rotate: `${Math.round(t * 180 + i * 30)}deg` }],
            }}
          />
        ))}
      </>
    );
  }
  if (kind === 'yildiz')
    return (
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: x, top: y, width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ color, fontSize: size * (0.9 + t * 0.8), opacity: 1 - t, fontFamily: 'Nunito_900Black' }}>★</Text>
      </View>
    );
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: size / 3,
        backgroundColor: color,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        opacity: 1 - t,
        transform: [{ scale: 1 + t * 0.6 }],
      }}
    />
  );
}

function FloxButton(props: {
  flox: Flox;
  colorBlind?: boolean;
  size: number;
  highlight: boolean;
  disabled?: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onPressOut: () => void;
}) {
  return (
    <Pressable
      disabled={props.disabled}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      onPressOut={props.onPressOut}
      delayLongPress={220}
      hitSlop={6}
      style={({ pressed }) => ({
        // Dokununca esneyip basılır (ASMR hissi)
        transform: pressed ? [{ scaleX: 1.12 }, { scaleY: 0.86 }] : [{ scale: 1 }],
        borderRadius: props.size,
        borderWidth: 3,
        borderColor: props.highlight ? UI.accent : 'transparent',
        padding: 2,
        opacity: props.disabled ? 0.8 : 1,
      })}
    >
      <FloxView flox={props.flox} size={props.size} colorBlind={props.colorBlind} />
    </Pressable>
  );
}

/** Alttaki araç kartı: simge + ad, sağ üstte hak sayısı ya da coin fiyatı */
function Tool(props: {
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  badge?: { text: string; coin: boolean };
}) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={({ pressed }) => [
        styles.tool,
        props.active && { borderColor: UI.accent },
        { opacity: props.disabled ? 0.4 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={styles.toolIcon}>{props.icon}</Text>
      <Text style={styles.toolText} numberOfLines={1}>
        {props.label}
      </Text>
      {props.badge && (
        <View style={[styles.badge, props.badge.coin && { backgroundColor: UI.gold }]}>
          <Text style={styles.badgeText}>{props.badge.coin ? `●${props.badge.text}` : props.badge.text}</Text>
        </View>
      )}
    </Pressable>
  );
}

function Overlay({ children, confetti }: { children: React.ReactNode; confetti?: boolean }) {
  return (
    <View style={styles.overlay}>
      {confetti && <Confetti />}
      <View style={styles.card}>{children}</View>
    </View>
  );
}


/** Raydan piksele uçan parlak top: beyaz çekirdek, renkli gövde, ışık halesi */
export function Ball({ x, y, size, color, gold }: { x: number; y: number; size: number; color: string; gold?: boolean }) {
  const halo = size * 1.9;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - halo / 2, top: y - halo / 2, width: halo, height: halo, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: halo, height: halo, borderRadius: halo, backgroundColor: gold ? '#FFE08A' : color, opacity: 0.28 }} />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: color,
          borderWidth: Math.max(2, size * 0.14),
          borderColor: gold ? '#FFE08A' : '#FFFFFF',
          shadowColor: color,
          shadowOpacity: 0.9,
          shadowRadius: size * 0.6,
          shadowOffset: { width: 0, height: 0 },
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: size * 0.36, height: size * 0.36, borderRadius: size, backgroundColor: '#FFFFFF', opacity: 0.9, marginLeft: -size * 0.12, marginTop: -size * 0.12 }} />
      </View>
    </View>
  );
}

const SHARD_ANGLES = [0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6];

/** Piksel patlaması: piksel şişip söner, iki halka dalgası, renkli parçalar ve "pop!" yazısı. v: 0-1 */
export function Burst(p: { x: number; y: number; cs: number; color: string; v: number; fx: FxLevel; seed: number; text?: boolean }) {
  const { x, y, cs, color, v } = p;
  const grow = v < 0.24 ? 1 + (v / 0.24) * 0.55 : Math.max(0, 1.55 * (1 - (v - 0.24) / 0.3));
  const pix = cs - 2;
  const shards = p.fx === 'low' ? 0 : p.fx === 'high' ? 6 : 4;
  const r1 = cs * (0.52 + v * 2.25);
  const r2 = cs * (0.42 + Math.max(0, v - 0.08) * 2.8);
  const fade = Math.max(0, 1 - v);
  const tone = ['#FAF6F0', color, '#F0BC38'];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, width: 0, height: 0 }}>
      {grow > 0.02 && (
        <View
          style={{
            position: 'absolute',
            left: (-pix * grow) / 2,
            top: (-pix * grow) / 2,
            width: pix * grow,
            height: pix * grow,
            borderRadius: pix * 0.25 * grow,
            backgroundColor: color,
            borderWidth: 2,
            borderColor: '#FFFFFF',
          }}
        />
      )}
      <View style={{ position: 'absolute', left: -r1, top: -r1, width: r1 * 2, height: r1 * 2, borderRadius: r1, borderWidth: Math.max(2, cs * 0.12), borderColor: color, opacity: fade }} />
      {p.fx !== 'low' && (
        <View style={{ position: 'absolute', left: -r2, top: -r2, width: r2 * 2, height: r2 * 2, borderRadius: r2, borderWidth: 2, borderColor: '#FFFFFF', opacity: fade * 0.9 }} />
      )}
      {SHARD_ANGLES.slice(0, shards).map((a0, i) => {
        const a = a0 + (p.seed % 7) * 0.31;
        const d = cs * (0.4 + 1.5 * Math.pow(v, 0.6));
        const sz = cs * (0.24 - (i % 3) * 0.04);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: Math.cos(a) * d - sz / 2,
              top: Math.sin(a) * d - sz / 2 + v * v * cs * 0.6,
              width: sz,
              height: sz,
              borderRadius: i % 2 ? sz : sz * 0.25,
              backgroundColor: tone[i % 3],
              borderWidth: i % 3 === 0 ? 1.5 : 0,
              borderColor: color,
              opacity: fade,
              transform: [{ rotate: `${v * 260 + i * 40}deg` }],
            }}
          />
        );
      })}
      {p.text && v < 0.85 && (
        <Text
          style={{
            position: 'absolute',
            left: -cs * 1.2,
            width: cs * 2.4,
            top: -cs * 1.25 - v * cs * 1.1,
            textAlign: 'center',
            fontFamily: 'Baloo2_800ExtraBold',
            fontSize: Math.max(13, cs * 0.62) * (v < 0.15 ? 0.6 + v * 2.6 : 1),
            color: '#E66800',
            opacity: v < 0.6 ? 1 : (0.85 - v) * 4,
          }}
        >
          {t('game.pop')}
        </Text>
      )}
    </View>
  );
}

const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37) % 100,
  d: (i % 9) * 120,
  ms: 1800 + (i % 5) * 260,
  c: COLORS[i % 8],
  w: 7 + (i % 3) * 2,
  round: i % 4 === 0,
}));

/** Kazanınca yağan konfeti */
export function Confetti({ count = 26 }: { count?: number }) {
  const vals = useRef(CONFETTI.map(() => new Animated.Value(0))).current;
  const { height } = useWindowDimensions();
  useEffect(() => {
    const anims = vals.map((v, i) =>
      Animated.loop(Animated.sequence([Animated.delay(CONFETTI[i].d), Animated.timing(v, { toValue: 1, duration: CONFETTI[i].ms, easing: Easing.linear, useNativeDriver: true })]), { iterations: 2 }),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [vals]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
      {CONFETTI.slice(0, count).map((c, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: `${c.x}%`,
            top: -20,
            width: c.w,
            height: c.round ? c.w : c.w * 1.4,
            borderRadius: c.round ? c.w : 2,
            backgroundColor: c.c,
            transform: [
              { translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
              { translateX: vals[i].interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, i % 2 ? 18 : -18, 0] }) },
              { rotate: vals[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i % 2 ? 540 : -540}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

/** Kazanma kartındaki yıldızlar: tek tek büyüyerek dolar */
export function WinStars({ n }: { n: number }) {
  const vals = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(
      260,
      vals.map((v) => Animated.spring(v, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true })),
    ).start();
  }, [vals]);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 6 }}>
      {[0, 1, 2].map((i) => (
        <Animated.Text
          key={i}
          style={{
            fontSize: 44,
            color: i < n ? '#FFC21A' : UI.panelHi,
            textShadowColor: i < n ? 'rgba(217,154,0,0.5)' : 'transparent',
            textShadowOffset: { width: 0, height: 3 },
            textShadowRadius: 0,
            transform: [{ scale: i < n ? vals[i] : 1 }, { rotate: vals[i].interpolate({ inputRange: [0, 1], outputRange: ['-40deg', '0deg'] }) }],
          }}
        >
          ★
        </Animated.Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  combo: {
    color: '#FFFFFF',
    backgroundColor: '#8A3CFF',
    fontFamily: 'Baloo2_800ExtraBold',
    fontSize: 20,
    paddingHorizontal: 14,
    paddingTop: 3,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  root: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  title: { color: UI.text, fontSize: 20, fontFamily: 'Nunito_800ExtraBold' },
  back: { color: UI.text, fontSize: 34, fontFamily: 'Nunito_700Bold', marginTop: -6, paddingRight: 4 },
  cellMark: { color: 'rgba(18,20,28,0.75)', fontFamily: 'Nunito_900Black' },
  gloss: { position: 'absolute', backgroundColor: '#FFFFFF', opacity: 0.25 },
  floxSym: { color: 'rgba(18,20,28,0.8)', fontFamily: 'Nunito_900Black', marginBottom: -2 },
  lock: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: UI.panel,
    borderWidth: 2,
    borderColor: UI.railEdge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockIcon: { fontSize: 18 },
  lockText: { color: UI.text, fontFamily: 'Nunito_800ExtraBold', fontSize: 12 },
  hard: { color: UI.danger, fontSize: 12, fontFamily: 'Nunito_800ExtraBold', marginTop: 2 },
  picTitle: { color: UI.dim, fontSize: 12, marginTop: 2 },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UI.panel,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  coinText: { color: UI.goldText, fontFamily: 'Nunito_800ExtraBold', fontSize: 16 },
  coinPlus: { color: UI.accentText, fontFamily: 'Nunito_900Black', fontSize: 16 },
  meter: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 8, backgroundColor: 'rgba(233,228,240,0.9)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3, marginTop: -2, marginBottom: 6, minHeight: 30 },
  meterStars: { color: UI.goldText, fontSize: 17, letterSpacing: 1 },
  meterText: { color: UI.text, fontSize: 13, fontFamily: 'Nunito_800ExtraBold', flexShrink: 1 },
  meterQ: { width: 22, height: 22, borderRadius: 11, backgroundColor: UI.panelHi, alignItems: 'center', justifyContent: 'center' },
  meterQText: { color: UI.text, fontSize: 13, fontFamily: 'Nunito_900Black' },
  ruleRow: { color: UI.text, fontSize: 16, fontFamily: 'Nunito_800ExtraBold' },
  info: { color: UI.dim, textAlign: 'center', marginVertical: 6, minHeight: 18, fontSize: 14, fontFamily: 'Nunito_800ExtraBold' },
  dock: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: UI.panel,
    borderRadius: 16,
    paddingVertical: 6,
    alignSelf: 'center',
    paddingHorizontal: 10,
  },
  slotLocked: { borderWidth: 2, borderStyle: 'dashed', borderColor: UI.dim, opacity: 0.75 },
  slotLockIcon: { fontSize: 13 },
  slotLockText: { color: UI.text, fontSize: 11, fontFamily: 'Nunito_900Black' },
  slot: {
    width: 46,
    height: 46,
    borderRadius: 25,
    backgroundColor: UI.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lanes: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 8, flex: 1, minHeight: LANES_MIN_H, overflow: 'hidden' },
  lane: { alignItems: 'center', minWidth: 60 },
  more: { color: UI.dim, marginTop: 4, fontSize: 12 },
  flox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  floxText: { color: '#12141C', fontFamily: 'Nunito_900Black' },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6, paddingBottom: 6 },
  tool: {
    backgroundColor: UI.panel,
    borderRadius: 14,
    width: 60,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  headerSide: { minWidth: 80 },
  headerBtn: { color: UI.dim, fontSize: 17 },
  toolIcon: { color: UI.text, fontSize: 16, lineHeight: 19 },
  badgeText: { color: UI.ink, fontSize: 11, fontFamily: 'Nunito_800ExtraBold' },
  toolText: { color: UI.text, fontFamily: 'Nunito_700Bold', fontSize: 10, marginTop: 1 },
  badge: {
    position: 'absolute',
    top: -7,
    right: -7,
    backgroundColor: UI.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(8,10,16,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { width: '86%', backgroundColor: UI.panel, borderRadius: 22, padding: 24, alignItems: 'center', gap: 4 },
  overTitle: { color: UI.text, fontSize: 28, fontFamily: 'Baloo2_800ExtraBold', textAlign: 'center' },
  overSub: { color: UI.dim, textAlign: 'center' },
  reward: { color: UI.goldText, fontSize: 18, fontFamily: 'Nunito_800ExtraBold', marginVertical: 8 },
  unlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    alignSelf: 'stretch',
    backgroundColor: UI.bg2,
    borderRadius: 16,
    padding: 12,
    marginBottom: 6,
  },
  unlockSub: { color: UI.dim, fontSize: 14, fontFamily: 'Nunito_800ExtraBold' },
  unlockTitle: { color: UI.text, fontSize: 20, fontFamily: 'Nunito_900Black', textAlign: 'center' },
  mapDone: {
    alignSelf: 'stretch',
    backgroundColor: UI.bg2,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: UI.gold,
    padding: 12,
    gap: 10,
    marginBottom: 6,
  },
  link: { color: UI.dim, fontSize: 13, textDecorationLine: 'underline', marginTop: 4 },
  stars: { color: UI.goldText, fontSize: 40, letterSpacing: 4 },
});
