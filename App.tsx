import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Share, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { Backdrop } from './src/ui/Backdrop';
import { configureSound, packFor, preload } from './src/services/sound';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { dailyKey, dailyLevel, levelFor } from './src/core/generator';
import { dailyShareText, nextStreak } from './src/core/daily';
import {
  applyWin,
  canClaimChest,
  canClaimMission,
  claimMission,
  ensureMissions,
  MISSION_CHEST,
  chestCash,
  breakRun,
  missionsLeft,
} from './src/core/missions';
import { planNotifications } from './src/core/notifyPlan';
import { requestNotificationPermission, reschedule } from './src/services/notifications';
import {
  canShowRewarded,
  coinsForLevel,
  ECONOMY,
  onLevelWon,
  piggyAfterLevel,
  onInterstitialShown,
  onRewardedShown,
  PRODUCTS,
  rollDay,
  shouldShowInterstitial,
} from './src/core/monetization';
import { UI } from './src/game/palette';
import { themeFor } from './src/game/skins';
import { resolveLang, setLang, t } from './src/i18n';
import { getLocales } from 'expo-localization';

const deviceLang = (() => {
  try {
    return getLocales()[0]?.languageCode ?? null;
  } catch {
    return null;
  }
})();
import { applyPurchase, ProductKey, productKeyById, restoreNonConsumable } from './src/game/purchases';
import { loadProgress, Progress, saveProgress, todayUTC, trustedNow } from './src/game/storage';
import * as Ads from './src/services/ads';
import * as Iap from './src/services/iap';
import { track } from './src/services/analytics';
import { getAdRules } from './src/services/remoteConfig';
import { initFirebase } from './src/services/firebase';
import GameScreen, { MonetizationApi, WinResult } from './src/ui/GameScreen';
import ShopSheet from './src/ui/ShopSheet';
import HomeScreen from './src/ui/HomeScreen';
import { PiggySheet } from './src/ui/PiggyBank';
import { MAX_W } from './src/ui/layout';
import AlbumScreen from './src/ui/AlbumScreen';
import { toggleShowcase } from './src/game/album';
import { grantMapReward } from './src/game/mapRewards';
import { mapEndingAt } from './src/core/maps';
import { PICTURES } from './src/core/pictures';
import MapScreen from './src/ui/MapScreen';
import MapsScreen from './src/ui/MapsScreen';
import MarketScreen from './src/ui/MarketScreen';
import DailyScreen from './src/ui/DailyScreen';
import SettingsScreen from './src/ui/SettingsScreen';
import TabBar, { Tab } from './src/ui/TabBar';
import { initGameCenter, syncAchievements } from './src/services/gameCenter';
import { buyItem, buySet, equipItem, Wallet } from './src/core/market';
import { freeSpinReady } from './src/core/chests';
import { GEM_COST, GEM_REWARD, CASH_REWARD, Currency } from './src/core/prices';
import { localDay, localWeek } from './src/core/time';
import { applyWeekly, claimWeekly, ensureWeekly, weeklyReady } from './src/core/weekly';
import MissionsPanel from './src/ui/MissionsPanel';
import { earn } from './src/core/wallet';
import {
  adMoneyLeft,
  buyBoost,
  buyCashPack,
  buyItemWithMoney,
  buyShield,
  canStartLevel,
  grantAdMoney,
  levelCoins,
  openChest,
  payContinue,
  payRestart,
  spin,
  streakAfterDaily,
  tradeGems,
} from './src/game/economy';
import { starterOfferActive } from './src/game/purchases';
import { MarketPage } from './src/ui/MarketScreen';
import { LivesPanel } from './src/ui/money';
import { Wheel } from './src/ui/Fortune';
import ChestOpen from './src/ui/ChestOpen';
import { RewardFlyHost, useRewardWatch, holdReward } from './src/ui/RewardFly';
import { WHEEL } from './src/core/chests';
import type { Reward } from './src/core/chests';
import Sheet from './src/ui/Sheet';
import AdBanner, { BANNER_H, bannerOn } from './src/ui/AdBanner';
import TutorialSheet, { GuideKind } from './src/ui/TutorialSheet';
import IntroSplash from './src/ui/IntroSplash';

/** Görev günü: telefonun yerel günü */
const mDay = () => localDay(Date.now());
const wKey = () => localWeek(Date.now());

type Screen =
  | { kind: 'tabs' }
  | { kind: 'level'; n: number; replay?: boolean; from?: number }
  | { kind: 'daily'; key: string }
  | { kind: 'maps' }
  | { kind: 'map'; index: number };

export default function App() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [fontsOk, fontsErr] = useFonts({ Baloo2_800ExtraBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  const ready = !!progress && (fontsOk || !!fontsErr);
  // Ses ve titreşim ayarları (ses paketi Market'ten)
  const sfxOn = progress?.sfx ?? true;
  const hapOn = progress?.haptics ?? true;
  const soundPack = packFor(progress?.cosmetics.sound);
  useEffect(() => {
    configureSound({ sfx: sfxOn, haptics: hapOn, pack: soundPack });
    preload();
  }, [sfxOn, hapOn, soundPack]);
  const [shopOpen, setShopOpen] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [screen, setScreen] = useState<Screen>({ kind: 'tabs' });
  const [tab, setTab] = useState<Tab>('home');
  const [marketPage, setMarketPage] = useState<MarketPage>('looks');
  const [livesOpen, setLivesOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [piggyOpen, setPiggyOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [wheelReward, setWheelReward] = useState<Reward | null>(null);
  const [, setAdsTick] = useState(0); // izin formu sonrası "gizlilik tercihleri" düğmesi için
  const progressRef = useRef<Progress | null>(null);
  progressRef.current = progress;

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((p) => {
      if (!p) return p;
      const next = fn(p);
      if (next === p) return p;
      saveProgress(next);
      return next;
    });
  }, []);

  // Başarımlar: ilerleme değiştikçe Game Center'a bildirilir (yalnız iOS)
  useEffect(() => {
    if (progress) syncAchievements(progress);
  }, [progress?.level, progress?.stars, progress?.daily.streak]);

  // Açılış: kayıt, gün değişimi, reklam izni + SDK, mağaza bağlantısı.
  useEffect(() => {
    initFirebase();
    loadProgress().then((p) => {
      const rolled = {
        ...p,
        ads: rollDay(p.ads, todayUTC()),
        // Başlangıç paketi ilk açılıştan itibaren görünür (48 saat)
        starterOfferAt: p.starterOfferAt || (p.level > ECONOMY.starterUnlockLevel ? Date.now() : 0),
      };
      if (rolled.starterOfferAt !== p.starterOfferAt) saveProgress(rolled);
      setProgress(rolled);
      Ads.initAds(rolled.ads.removeAds).then(() => setAdsTick((t) => t + 1));
      initGameCenter(rolled);
      Iap.initIap({
        onProducts() {
          setAdsTick((t) => t + 1);
        },
        onGranted(productId, purchaseId) {
          update((cur) => applyPurchase(cur, productId, purchaseId, Date.now()));
          track({ name: 'iap_purchase', product: productId });
          const key = productKeyById(productId);
          if (key === 'removeAds' || key === 'supporter') Ads.dropInterstitial();
        },
        onRestored(productId) {
          update((cur) => restoreNonConsumable(cur, productId));
        },
        onError(message) {
          Alert.alert(t('alert.purchaseFailed'), message);
        },
      });
    });
  }, [update]);

  const buy = useCallback((key: ProductKey) => {
    Iap.buy(PRODUCTS[key].id).catch(() =>
      Alert.alert(t('alert.storeDown'), t('alert.storeDownSub')),
    );
  }, []);

  const restore = useCallback(() => {
    Iap.restore({
      onGranted: (id, pid) => update((cur) => applyPurchase(cur, id, pid, Date.now())),
      onRestored: (id) => update((cur) => restoreNonConsumable(cur, id)),
      onError: () => {},
    })
      .then(() => Alert.alert(t('alert.restored'), t('alert.restoredSub')))
      .catch(() => Alert.alert(t('alert.storeDown')));
  }, [update]);

  const money: MonetizationApi = useMemo(
    () => ({
      async watchAd(placement: string) {
        const p = progressRef.current;
        if (!p) return false;
        if (p.skipRewarded) return true; // destekçi paketi
        if (!canShowRewarded(rollDay(p.ads, todayUTC()), getAdRules())) return false;
        const ok = await Ads.showRewarded();
        if (ok) {
          track({ name: 'ad_shown', type: 'rewarded', placement });
          update((cur) => ({ ...cur, ads: onRewardedShown(rollDay(cur.ads, todayUTC()), Date.now()) }));
        }
        return ok;
      },
      rewardedAvailable() {
        const p = progressRef.current;
        if (!p) return false;
        return p.skipRewarded || (canShowRewarded(rollDay(p.ads, todayUTC()), getAdRules()) && Ads.rewardedReady());
      },
      openShop() {
        track({ name: 'iap_offer_shown', product: 'shop', placement: 'game' });
        setShopOpen(true);
      },
    }),
    [update],
  );

  // Dil her çizimden önce ayarlanır; Ayarlar'dan değişince bütün ekranlar yeniden çizilir
  setLang(resolveLang(progress?.lang ?? 'auto', deviceLang));

  // Oyun ekranı açıldığı seviyeyi kendisi tutar: kazanınca progress.level artsa da kazanma kartı ekranda kalır
  const n = screen.kind === 'level' ? screen.n : (progress?.level ?? 1);
  useRewardWatch(progress);
  const level = useMemo(() => levelFor(n), [n]);
  const today = dailyKey(new Date());
  const dailyKeyOpen = screen.kind === 'daily' ? screen.key : null;
  const daily = useMemo(() => (dailyKeyOpen ? dailyLevel(dailyKeyOpen) : null), [dailyKeyOpen]);

  const winMap = useMemo(() => mapEndingAt(n), [n]);
  const levelPixels = useMemo(() => level.cells.filter((c) => c >= 0).length, [level]);
  const winPicture = useMemo(() => PICTURES.find((pic) => pic.key && pic.key === level.title), [level]);

  const onLevelWin = useCallback(
    (r: WinResult) =>
      update((before) => {
        // Haritanın son seviyesi: ödül kazanınca hemen verilir (bir kez)
        // Aynı seviye iki kez ödül vermesin (ör. eski bir kayıttan tekrar oynanırsa)
        // Tekrar oynanan eski seviye: yalnız yıldız rekoru güncellenir (coin, ilerleme yok)
        if (before.level !== n)
          return n < before.level && r.stars > (before.stars[level.id] ?? 0)
            ? { ...before, stars: { ...before.stars, [level.id]: r.stars } }
            : before;
        const ending = mapEndingAt(before.level);
        const p = ending ? grantMapReward(before, ending.index, before.level + 1) : before;
        // Seviye kazanıldığı anda ilerler: Ana menüye dönülse de kaldığı yerden devam edilir
        const nextLevel = p.level + 1;
        const starterOfferAt =
          p.starterOfferAt === 0 && nextLevel > ECONOMY.starterUnlockLevel ? Date.now() : p.starterOfferAt;
        return {
        ...p,
        level: nextLevel,
        starterOfferAt,
        coins: p.coins + levelCoins(p, coinsForLevel(r.stars, !!level.hard), trustedNow(p)),
        // Koleksiyona yeni resim girince elmas
        gems: p.gems + (winPicture && !(p.stars[level.id] ?? 0) ? GEM_REWARD.newPicture : 0),
        piggy: piggyAfterLevel(p.piggy, p.level),
        stars: { ...p.stars, [level.id]: Math.max(r.stars, p.stars[level.id] ?? 0) },
        ads: onLevelWon(p.ads),
        missions: applyWin(ensureMissions(p.missions, mDay()), {
          stars: r.stars,
          launches: r.launches,
          usedHelp: r.usedHelp,
          isDaily: false,
          hard: !!level.hard,
          pixels: levelPixels,
          clean: Math.max(0, r.launches - r.parked),
          picture: !!winPicture,
        }),
        weekly: applyWeekly(ensureWeekly(p.weekly, wKey()), {
          stars: r.stars,
          hard: !!level.hard,
          pixels: levelPixels,
          clean: Math.max(0, r.launches - r.parked),
          mapDone: !!ending,
          level: true,
        }),
        };
      }),
    [update, level, n, winPicture, levelPixels],
  );

  /** Günlük ödül yalnızca günün ilk bitirişinde; her 7 günlük seride bonus. */
  const dailyCoins = useCallback(
    (key: string) => {
      const p = progressRef.current;
      if (!p || p.daily.lastDoneKey === key) return 0;
      const streak = nextStreak(p.daily.lastDoneKey, p.daily.streak, key);
      return ECONOMY.daily + (streak % 7 === 0 ? ECONOMY.streak7Bonus : 0);
    },
    [],
  );

  const onDailyWin = useCallback(
    (key: string, r: WinResult) => {
      const coins = dailyCoins(key);
      update((p) => {
        const st = streakAfterDaily(p, key);
        return {
        ...p,
        coins: p.coins + coins,
        gems: p.gems + st.gems,
        streakShield: p.streakShield - st.shields,
        daily: {
          lastDoneKey: key,
          streak: p.daily.lastDoneKey === key ? p.daily.streak : st.streak,
          stars: { ...p.daily.stars, [key]: Math.max(r.stars, p.daily.stars[key] ?? 0) },
        },
        missions: applyWin(ensureMissions(p.missions, mDay()), {
          stars: r.stars,
          launches: r.launches,
          usedHelp: r.usedHelp,
          isDaily: true,
          hard: true,
          clean: Math.max(0, r.launches - r.parked),
        }),
        weekly: applyWeekly(ensureWeekly(p.weekly, wKey()), {
          stars: r.stars,
          hard: true,
          clean: Math.max(0, r.launches - r.parked),
          firstDaily: p.daily.lastDoneKey !== key,
        }),
        };
      });
    },
    [update, dailyCoins],
  );

  const claim = useCallback(
    (i: number) =>
      update((p) => {
        const r = claimMission(ensureMissions(p.missions, mDay()), i);
        return earn({ ...p, missions: r.state }, { coins: r.coins, gems: r.gems }, 'mission');
      }),
    [update],
  );

  const claimWeeklyAt = useCallback(
    (i: number) =>
      update((p) => {
        const r = claimWeekly(ensureWeekly(p.weekly, wKey()), i);
        return earn({ ...p, weekly: r.state }, { gems: r.gems, cash: r.cash }, 'weekly');
      }),
    [update],
  );

  const seenMissed = useCallback(
    () =>
      update((p) => {
        const m = ensureMissions(p.missions, mDay());
        const w = ensureWeekly(p.weekly, wKey());
        return { ...p, missions: { ...m, missed: 0 }, weekly: { ...w, missed: 0 } };
      }),
    [update],
  );

  const claimChest = useCallback(
    () =>
      update((p) => {
        const m = ensureMissions(p.missions, mDay());
        if (!m.claimed.every(Boolean) || m.chestClaimed) return p;
        const cash = chestCash(m.day);
        return earn(
          {
            ...p,
            boosters: { ...p.boosters, hint: p.boosters.hint + MISSION_CHEST.hint },
            missions: { ...m, chestClaimed: true },
          },
          { coins: MISSION_CHEST.coins, gems: GEM_REWARD.missionChest, cash },
          'missions:chest',
        );
      }),
    [update],
  );

  // Bildirim planı: açılışta, günlük bulmaca çözülünce ve uygulama arka plana geçerken yeniden kurulur.
  const scheduleNotifications = useCallback(() => {
    const p = progressRef.current;
    if (!p) return;
    reschedule(
      planNotifications({
        now: new Date(),
        todayKey: todayUTC(),
        dailyDoneKey: p.daily.lastDoneKey,
        streak: p.daily.streak,
        piggyFull: p.level > ECONOMY.piggy.unlockLevel && p.piggy >= ECONOMY.piggy.cap,
        missionsLeft: missionsLeft(ensureMissions(p.missions, mDay())),
      }),
    );
  }, []);

  const dailyDone = progress?.daily.lastDoneKey;
  const loaded = !!progress;
  useEffect(() => {
    if (loaded) scheduleNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyDone, loaded, progress?.lang, scheduleNotifications]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') scheduleNotifications();
    });
    return () => sub.remove();
  }, [scheduleNotifications]);

  // Bildirim izni: oyuncu oyunu sevdiğini gösterince (ilk Günlük Mozaik ya da 6. seviye), ana menüde bir kez sor.
  const askNotif =
    !!progress &&
    !progress.notifAsked &&
    screen.kind === 'tabs' &&
    (!!progress.daily.lastDoneKey || progress.level >= 6);
  useEffect(() => {
    if (!askNotif) return;
    update((p) => ({ ...p, notifAsked: true }));
    Alert.alert(
      t('alert.notifTitle'),
      t('alert.notifBody'),
      [
        { text: t('common.notNow'), style: 'cancel' },
        { text: t('common.yes'), onPress: () => requestNotificationPermission().then((ok) => ok && scheduleNotifications()) },
      ],
    );
  }, [askNotif, update, scheduleNotifications]);

  const walletOf = (p: Progress): Wallet => ({
    coins: p.coins,
    boosters: p.boosters,
    owned: p.owned,
    cosmetics: p.cosmetics,
    level: p.level,
  });

  const marketBuy = useCallback(
    (id: string) =>
      update((p) => {
        const r = id.startsWith('set:') ? buySet(walletOf(p), id) : buyItem(walletOf(p), id, todayUTC());
        if (r.ok) track({ name: 'market_buy', item: id });
        return r.ok ? { ...p, ...r.wallet } : p;
      }),
    [update],
  );

  const marketEquip = useCallback(
    (id: string) => update((p) => ({ ...p, ...equipItem(walletOf(p), id) })),
    [update],
  );

  /** Seviyeye gir: can yoksa (sınırsız can da yoksa) can paneli açılır */
  const startLevel = useCallback((next: Screen) => {
    const p = progressRef.current;
    if (!p) return;
    if (!canStartLevel(p, trustedNow(p))) {
      setLivesOpen(true);
      return;
    }
    setScreen(next);
  }, []);

  /** "Baştan başla": 1 can. Can yoksa can paneli açılır. */
  const onPayRestart = useCallback((): boolean => {
    const p = progressRef.current;
    if (!p) return false;
    const paid = payRestart(p, trustedNow(p));
    if (!paid) {
      setLivesOpen(true);
      return false;
    }
    update(() => ({ ...paid, missions: breakRun(ensureMissions(paid.missions, mDay())) }));
    return true;
  }, [update]);

  /** Tıkanınca elmasla devam; elmas yetmezse Elmas sayfası */
  const onPayContinue = useCallback((): boolean => {
    const p = progressRef.current;
    if (!p) return false;
    const paid = payContinue(p);
    if (!paid) {
      setShopOpen(true);
      return false;
    }
    update(() => paid);
    return true;
  }, [update]);

  /** Para hapına dokununca ilgili market sayfası */
  const goMoney = useCallback((k: Currency) => {
    setScreen({ kind: 'tabs' });
    setTab('market');
    setMarketPage(k === 'cash' ? 'chests' : 'gems');
  }, []);

  /** Aynı rastgele sonucu ekrana ve kayda yazmak için: hesap bir kez yapılır, kayda sonuç işlenir */
  const runEconomy = useCallback(<T,>(fn: (p: Progress) => { p: Progress; out: T } | null): T | null => {
    const p = progressRef.current;
    if (!p) return null;
    const r = fn(p);
    if (!r) return null;
    progressRef.current = r.p;
    update(() => r.p);
    return r.out;
  }, [update]);

  const todayMissions = progress ? ensureMissions(progress.missions, mDay()) : null;
  const missionsClaimable =
    !!todayMissions &&
    (todayMissions.missions.some((_, i) => canClaimMission(todayMissions, i)) ||
      canClaimChest(todayMissions) ||
      weeklyReady(ensureWeekly(progress?.weekly, wKey())));

  const shareDaily = useCallback((key: string, r: WinResult) => {
    const p = progressRef.current;
    const streak = p?.daily.lastDoneKey === key ? p.daily.streak : 1;
    Share.share({ message: dailyShareText(key, r.stars, r.launches, r.parked, streak) }).catch(() => {});
  }, []);

  /** "Sonraki seviye": geçiş reklamı kurallarına göre belki reklam, sonra yeni seviye. */
  const onNext = useCallback(async (playedN: number) => {
    const p = progressRef.current;
    if (!p) return;
    const decision = shouldShowInterstitial(
      rollDay(p.ads, todayUTC()),
      { level: playedN, won: true, isDaily: false, online: true, now: Date.now() },
      getAdRules(),
    );
    if (decision.show && (await Ads.showInterstitial())) {
      track({ name: 'ad_shown', type: 'interstitial', placement: 'level_end' });
      update((c) => ({ ...c, ads: onInterstitialShown(rollDay(c.ads, todayUTC()), Date.now()) }));
    }
    const cur = progressRef.current;
    if (cur && !canStartLevel(cur, trustedNow(cur))) {
      setScreen({ kind: 'tabs' });
      setLivesOpen(true);
      return;
    }
    setScreen({ kind: 'level', n: Math.max(cur?.level ?? playedN + 1, playedN + 1) });
  }, [update]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Backdrop />
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor:
            progress && (screen.kind === 'level' || screen.kind === 'daily')
              ? themeFor(progress.cosmetics.theme).bg
              : 'transparent',
        }}
      >
        <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
        {ready && progress ? (
          <>
            {screen.kind === 'tabs' && (
              <View style={{ flex: 1 }}>
                <View style={{ flex: 1 }}>
                  {tab === 'home' && (
                    <HomeScreen
                      progress={progress}
                      todayKey={today}
                      onPlay={() => startLevel({ kind: 'level', n: progress.level })}
                      onMoney={goMoney}
                      onLives={() => setLivesOpen(true)}
                      onWheel={() => setWheelOpen(true)}
                      onDaily={() => setTab('daily')}
                      onAlbum={() => setTab('album')}
                      onMaps={() => setScreen({ kind: 'maps' })}
                      onShop={() => money.openShop()}
                      missions={ensureMissions(progress.missions, mDay())}
                      weekly={ensureWeekly(progress.weekly, wKey())}
                      onMissions={() => setMissionsOpen(true)}
                      onPiggy={() => setPiggyOpen(true)}
                    />
                  )}
                  {tab === 'daily' && (
                    <DailyScreen
                      progress={progress}
                      todayKey={today}
                      onPlay={() => setScreen({ kind: 'daily', key: today })}
                      onShop={() => money.openShop()}
                    />
                  )}
                  {tab === 'market' && (
                    <MarketScreen
                      wallet={walletOf(progress)}
                      money={progress}
                      page={marketPage}
                      onPage={setMarketPage}
                      dateKey={todayUTC()}
                      onBuy={marketBuy}
                      onEquip={marketEquip}
                      onBuyMoney={(id) => update((p) => buyItemWithMoney(p, id) ?? p)}
                      onOpenShop={() => money.openShop()}
                      chests={{
                        money: progress,
                        wheelFree: freeSpinReady(progress.wheelDay, localDay(trustedNow(progress))),
                        onChest: (kind) => runEconomy((p) => {
                          const r = openChest(p, kind);
                          if (r) holdReward(r.reward);
                          return r && { p: r.p, out: r.reward };
                        }),
                        onSpin: () => runEconomy((p) => {
                          const r = spin(p, localDay(trustedNow(p)));
                          if (r) holdReward(WHEEL[r.index].reward);
                          return r && { p: r.p, out: r.index };
                        }),
                        onCashPack: () => !!runEconomy((p) => {
                          const r = buyCashPack(p);
                          return r && { p: r, out: true };
                        }),
                        adLeft: adMoneyLeft(progress, localDay(trustedNow(progress))),
                        adAvailable: money.rewardedAvailable(),
                        onAdMoney: async (kind) => {
                          const ok = await money.watchAd(`money_${kind}`);
                          if (ok) update((p) => grantAdMoney(p, kind, localDay(trustedNow(p))) ?? p);
                          return ok;
                        },
                        onNeed: (k) => setMarketPage(k === 'cash' ? 'chests' : 'gems'),
                      }}
                      gems={{
                        money: progress,
                        now: Date.now(),
                        starter: starterOfferActive(progress, Date.now()),
                        boosts: progress.boosts,
                        shields: progress.streakShield,
                        storeReady: Iap.iapAvailable(),
                        onIap: buy,
                        piggy: progress.piggy,
                        level: progress.level,
                        onPiggy: () => setPiggyOpen(true),
                        onGem: (kind) =>
                          !!runEconomy((p) => {
                            const now = trustedNow(p);
                            const r =
                              kind === 'trade' ? tradeGems(p) : kind === 'shield' ? buyShield(p) : buyBoost(p, kind, now);
                            return r && { p: r, out: true };
                          }),
                      }}
                    />
                  )}
                  {tab === 'album' && (
                    <AlbumScreen
                      progress={progress}
                      onShop={() => money.openShop()}
                      onToggleShowcase={(key) => update((p) => toggleShowcase(p, key))}
                    />
                  )}
                  {tab === 'settings' && (
                    <SettingsScreen
                      progress={progress}
                      update={update}
                      onShop={() => money.openShop()}
                      onRestore={restore}
                      privacyOptions={Ads.needsPrivacyOptions() ? Ads.showPrivacyOptions : null}
                    />
                  )}
                </View>
                <AdBanner removeAds={progress.ads.removeAds} />
                <TabBar
                  tab={tab}
                  onTab={setTab}
                  dots={{
                    daily: progress.daily.lastDoneKey !== today,
                    market: freeSpinReady(progress.wheelDay, localDay(trustedNow(progress))),
                    home: missionsClaimable,
                  }}
                />
              </View>
            )}
            {screen.kind === 'maps' && (
              <View style={{ flex: 1 }}>
                <View style={{ flex: 1 }}>
                  <MapsScreen
                    progress={progress}
                    onBack={() => setScreen({ kind: 'tabs' })}
                    onShop={() => money.openShop()}
                    onOpen={(i) => setScreen({ kind: 'map', index: i })}
                    onClaim={(i) => update((p) => grantMapReward(p, i))}
                  />
                </View>
                <AdBanner removeAds={progress.ads.removeAds} />
              </View>
            )}
            {screen.kind === 'map' && (
              <View style={{ flex: 1 }}>
                <View style={{ flex: 1 }}>
                  <MapScreen
                    progress={progress}
                    index={screen.index}
                    onBack={() => setScreen({ kind: 'maps' })}
                    onShop={() => money.openShop()}
                    onPlay={(lv, replay) => startLevel({ kind: 'level', n: lv, replay, from: screen.index })}
                    onClaim={(i) => update((p) => grantMapReward(p, i))}
                  />
                </View>
                <AdBanner removeAds={progress.ads.removeAds} />
              </View>
            )}
            {screen.kind === 'level' && (
              <View style={{ flex: 1 }}>
                <View style={{ flex: 1 }}>
                  <GameScreen
                    bannerH={bannerOn(progress.ads.removeAds) ? BANNER_H : 0}
                    key={level.id}
                    level={level}
                    heading={t('common.level', { n })}
                    trackId={n}
                    progress={progress}
                    update={update}
                    money={money}
                    coinsFor={(stars) => (screen.replay ? 0 : levelCoins(progress, coinsForLevel(stars, !!level.hard), Date.now()))}
                    payRestart={onPayRestart}
                    payContinue={onPayContinue}
                    continueGems={GEM_COST.continue}
                    onWin={onLevelWin}
                    winPicture={screen.replay ? undefined : winPicture}
                    winMap={screen.replay ? undefined : winMap}
                    resume={progress.savedLevel?.id === level.id ? progress.savedLevel.s : undefined}
                    onSave={(st) =>
                      update((p) =>
                        st ? { ...p, savedLevel: { id: level.id, s: st } } : p.savedLevel ? { ...p, savedLevel: null } : p,
                      )
                    }
                    nextLabel={t('game.next')}
                    onNext={() => onNext(n)}
                    onExit={() => setScreen(screen.from !== undefined ? { kind: 'map', index: screen.from } : { kind: 'tabs' })}
                  />
                </View>
                <AdBanner removeAds={progress.ads.removeAds} reserve />
              </View>
            )}
            {screen.kind === 'daily' && daily && (
              <View style={{ flex: 1 }}>
                <View style={{ flex: 1 }}>
                  <GameScreen
                    bannerH={bannerOn(progress.ads.removeAds) ? BANNER_H : 0}
                    key={daily.id}
                    level={daily}
                    heading={t('game.dailyHeading')}
                    trackId={daily.id}
                    progress={progress}
                    update={update}
                    money={money}
                    coinsFor={() => dailyCoins(screen.key)}
                    onWin={(r) => onDailyWin(screen.key, r)}
                    nextLabel={t('common.home')}
                    onNext={() => setScreen({ kind: 'tabs' })}
                    onExit={() => setScreen({ kind: 'tabs' })}
                    extraWinAction={{ label: t('daily.share'), onPress: (r) => shareDaily(screen.key, r) }}
                  />
                </View>
                <AdBanner removeAds={progress.ads.removeAds} reserve />
              </View>
            )}
            <MissionsPanel
              visible={missionsOpen}
              state={ensureMissions(progress.missions, mDay())}
              weekly={ensureWeekly(progress.weekly, wKey())}
              onClaim={claim}
              onClaimChest={claimChest}
              onClaimWeekly={claimWeeklyAt}
              onSeenMissed={seenMissed}
              onClose={() => setMissionsOpen(false)}
            />
            <Sheet visible={livesOpen} onClose={() => setLivesOpen(false)}>
              <LivesPanel
                progress={progress}
                update={update}
                adAvailable={money.rewardedAvailable()}
                watchAd={() => money.watchAd('life')}
                onNeed={(k) => {
                  setLivesOpen(false);
                  if (k === 'gems') setShopOpen(true);
                  else goMoney(k);
                }}
                onClose={() => setLivesOpen(false)}
                onPlay={
                  screen.kind === 'tabs'
                    ? () => {
                        setLivesOpen(false);
                        startLevel({ kind: 'level', n: progress.level });
                      }
                    : undefined
                }
              />
            </Sheet>
            <Sheet visible={wheelOpen} onClose={() => setWheelOpen(false)}>
              <Wheel
                compact
                size={230}
                free={freeSpinReady(progress.wheelDay, localDay(trustedNow(progress)))}
                cash={progress.cash}
                onSpin={() =>
                  runEconomy((p) => {
                    const r = spin(p, localDay(trustedNow(p)));
                    if (r) holdReward(WHEEL[r.index].reward);
                    return r && { p: r.p, out: r.index };
                  })
                }
                onNeed={() => {
                  setWheelOpen(false);
                  goMoney('cash');
                }}
                onReward={(r) => {
                  setWheelOpen(false);
                  // Pencere kapanırken ikinci pencere açılmasın (iOS): kısa bir bekleme
                  setTimeout(() => setWheelReward(r), 350);
                }}
              />
            </Sheet>
            {wheelReward && <ChestOpen look="wheel" title={t('wheel.title').toLocaleUpperCase()} reward={wheelReward} onClose={() => setWheelReward(null)} />}
            <PiggySheet
              visible={piggyOpen}
              piggy={progress.piggy}
              level={progress.level}
              price={Iap.priceFor(PRODUCTS.piggy.id, PRODUCTS.piggy.usd)}
              storeReady={Iap.iapAvailable()}
              onBuy={() => buy('piggy')}
              onClose={() => setPiggyOpen(false)}
            />
            <ShopSheet
              visible={shopOpen}
              progress={progress}
              onClose={() => setShopOpen(false)}
              onBuy={buy}
              onRestore={restore}
            />
          </>
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={UI.accent} />
          </View>
        )}
        <RewardFlyHost />
        {ready && !introDone && <IntroSplash onDone={() => setIntroDone(true)} />}
        </View>
      </SafeAreaView>
      {ready && progress &&
        (() => {
              const modalBusy = !introDone || shopOpen || livesOpen || missionsOpen || piggyOpen || wheelOpen || !!wheelReward;
              if (modalBusy) return null;
              let candidate: GuideKind | null = null;
              if (screen.kind === 'tabs') {
                if (tab === 'home') candidate = 'welcome';
                else if (tab === 'market') candidate = 'market';
                else if (tab === 'daily') candidate = 'daily';
              } else if (screen.kind === 'level' || screen.kind === 'daily') {
                candidate = 'game';
              } else if (screen.kind === 'maps') {
                candidate = 'maps';
              }
              const seen = progress.seenGuides ?? [];
              const activeGuide = candidate && !seen.includes(candidate) ? candidate : null;
              return (
                <TutorialSheet
                  kind={activeGuide}
                  onClose={() => {
                    if (!activeGuide) return;
                    update((p) => {
                      const prev = p.seenGuides ?? [];
                      return prev.includes(activeGuide) ? p : { ...p, seenGuides: [...prev, activeGuide] };
                    });
                  }}
                />
              );
        })()}
    </SafeAreaProvider>
  );
}
