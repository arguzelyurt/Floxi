// Game Center (yalnız iOS). Modül yoksa (Android, web, Expo Go) her şey sessizce atlanır.

import native from '../../modules/game-center';
import { achievementProgress, AchievementSource } from '../core/achievements';

export const gameCenterAvailable = () => !!native;

let signedIn = false;
let sent = '';

export async function initGameCenter(p: AchievementSource): Promise<void> {
  if (!native) return;
  try {
    signedIn = await native.authenticate();
    await syncAchievements(p);
  } catch {}
}

export async function syncAchievements(p: AchievementSource): Promise<void> {
  if (!native || !signedIn) return;
  const progress = achievementProgress(p);
  const key = JSON.stringify(progress);
  if (key === sent) return;
  sent = key;
  try {
    await native.report(progress);
  } catch {
    sent = '';
  }
}

/** false = Game Center'a giriş yapılmamış */
export async function showAchievements(p: AchievementSource): Promise<boolean> {
  if (!native) return false;
  try {
    signedIn = await native.authenticate();
    if (!signedIn) return false;
    await syncAchievements(p);
    return await native.showAchievements();
  } catch {
    return false;
  }
}
