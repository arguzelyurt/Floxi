import { requireOptionalNativeModule } from 'expo';

export interface GameCenterNative {
  /** Oyuncuyu doğrular (gerekirse Apple'ın giriş ekranı açılır). true = giriş yapılmış */
  authenticate(): Promise<boolean>;
  /** { kimlik: yüzde }. Yalnız Game Center'dakinden ileri olanlar gönderilir */
  report(progress: Record<string, number>): Promise<void>;
  showAchievements(): Promise<boolean>;
}

/** Yalnız iOS derlemesinde vardır; Android, web ve Expo Go'da null */
export default requireOptionalNativeModule<GameCenterNative>('FloxiGameCenter');
