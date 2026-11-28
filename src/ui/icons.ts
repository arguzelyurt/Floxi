// scripts/make_icons.py üretir; elle düzenleme.
/* eslint-disable @typescript-eslint/no-require-imports */
export const ICONS = {
  'coin': require('../../assets/icons/coin.png'),
  'gem': require('../../assets/icons/gem.png'),
  'cash': require('../../assets/icons/cash.png'),
  'heart': require('../../assets/icons/heart.png'),
  'infinite': require('../../assets/icons/infinite.png'),
  'x2': require('../../assets/icons/x2.png'),
  'trade': require('../../assets/icons/trade.png'),
  'shield': require('../../assets/icons/shield.png'),
  'wheel': require('../../assets/icons/wheel.png'),
  'lock': require('../../assets/icons/lock.png'),
  'star': require('../../assets/icons/star.png'),
  'chest-bronze': require('../../assets/icons/chest-bronze.png'),
  'chest-silver': require('../../assets/icons/chest-silver.png'),
  'chest-gold': require('../../assets/icons/chest-gold.png'),
  'tab-home': require('../../assets/icons/tab-home.png'),
  'tab-daily': require('../../assets/icons/tab-daily.png'),
  'tab-market': require('../../assets/icons/tab-market.png'),
  'tab-album': require('../../assets/icons/tab-album.png'),
  'tab-settings': require('../../assets/icons/tab-settings.png'),
} as const;
export type IconName = keyof typeof ICONS;
