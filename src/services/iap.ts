// Mağaza satın almaları (expo-iap: StoreKit 2 + Google Play Billing). Sunucu yok:
// iOS işlemleri Apple imzalı gelir, Android'de satın alma "purchased" durumundaysa ödül verilir
// ve finishTransaction ile onaylanır (onaylanmayan Android satın alımı 3 günde iade edilir).

import { Platform } from 'react-native';
import { PRODUCTS } from '../core/monetization';
import { isConsumable } from '../game/purchases';
import { hasNativeModule } from './native';

type Lib = typeof import('expo-iap');
export type StoreProduct = { id: string; displayPrice: string; title: string };

export interface IapHandlers {
  /** Yeni ya da yeniden oynatılan satın alma: ödülü ver. */
  onGranted(productId: string, purchaseId: string): void;
  /** Geri yüklenen kalıcı ürün. */
  onRestored(productId: string): void;
  onError(message: string): void;
  /** Mağaza fiyatları geldi: ekran yeniden çizilsin. */
  onProducts?(): void;
}

let lib: Lib | null = null;
let connected = false;
let products: StoreProduct[] = [];
/** Fiyat yükleme son hatası (teşhis için) */
export let lastError = '';
const subs: { remove(): void }[] = [];

export const iapAvailable = () => connected;
export const storeProducts = () => products;

export async function initIap(h: IapHandlers): Promise<void> {
  if (Platform.OS === 'web' || connected || !hasNativeModule('ExpoIap')) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    lib = require('expo-iap') as Lib;
  } catch {
    return; // Expo Go: yerel modül yok
  }
  const l = lib;
  try {
    connected = await l.initConnection();
  } catch {
    connected = false;
  }
  if (!connected) return;

  subs.push(
    l.purchaseUpdatedListener(async (purchase) => {
      if (purchase.purchaseState !== 'purchased') return; // bekleyen ödemeler (ör. nakit) onaylanınca tekrar gelir
      h.onGranted(purchase.productId, purchase.id);
      try {
        await l.finishTransaction({ purchase, isConsumable: isConsumable(purchase.productId) });
      } catch {}
    }),
    l.purchaseErrorListener((e) => {
      if (e.code === l.ErrorCode.UserCancelled) return;
      h.onError(e.message);
    }),
  );

  loadProducts(h);

  // Önceki oturumdan kalan kalıcı ürünler (cihaz değişimi, yeniden kurulum).
  await refreshOwned(h);
}

/** Fiyatlar ilk istekte gelmeyebilir (ağ, mağaza gecikmesi): birkaç kez yeniden dener. */
async function loadProducts(h: IapHandlers, attempt = 0): Promise<void> {
  if (!lib) return;
  const skus = Object.values(PRODUCTS).map((p) => p.id);
  try {
    const res = (await lib.fetchProducts({ skus, type: 'in-app' })) as unknown as StoreProduct[] | null;
    if (res?.length) {
      products = res.map((p) => ({ id: p.id, displayPrice: p.displayPrice, title: p.title }));
      h.onProducts?.();
    }
  } catch (e) {
    lastError = e instanceof Error ? e.message : String(e);
  }
  if (products.length < skus.length && attempt < 4) setTimeout(() => loadProducts(h, attempt + 1), 3000 * 2 ** attempt);
}

async function refreshOwned(h: IapHandlers) {
  if (!lib) return;
  try {
    const owned = await lib.getAvailablePurchases();
    for (const p of owned) if (!isConsumable(p.productId)) h.onRestored(p.productId);
  } catch {}
}

export async function buy(productId: string): Promise<void> {
  if (!lib || !connected) throw new Error('store-unavailable');
  await lib.requestPurchase({
    request: { apple: { sku: productId }, google: { skus: [productId] } },
    type: 'in-app',
  });
}

export async function restore(h: IapHandlers): Promise<void> {
  if (!lib || !connected) throw new Error('store-unavailable');
  try {
    await lib.restorePurchases();
  } catch {}
  await refreshOwned(h);
}

/**
 * Mağazanın tanımadığı ürün (açılmamış, onaylanmamış, çevrimdışı) ekranda gösterilmez.
 * Geliştirmede mağaza yoktur: düzen görülebilsin diye hepsi görünür.
 */
export function canSell(productId: string): boolean {
  return (__DEV__ && !connected) || products.some((p) => p.id === productId);
}

/** Uydurma dolar fiyatı gösterilmez: mağaza fiyatı yoksa "—" */
export function priceFor(productId: string, _fallbackUsd: number): string {
  return products.find((p) => p.id === productId)?.displayPrice ?? '—';
}
