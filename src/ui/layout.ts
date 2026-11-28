// Ekran boyu: iPad'de içerik ortada en çok MAX_W genişlikte bir sütunda durur (telefonda tam genişlik).
// Genişliğe göre ölçü alan her ekran useWindowDimensions yerine bunu kullanır.
import { useWindowDimensions } from 'react-native';

export const MAX_W = 640;

export function useAppSize(): { width: number; height: number; tablet: boolean } {
  const { width, height } = useWindowDimensions();
  return { width: Math.min(width, MAX_W), height, tablet: Math.min(width, height) >= 600 };
}
