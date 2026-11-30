// Marketteki kozmetiklerin görünümü. Kimlikler core/market.ts ile aynı.

import { COLORS, UI } from './palette';
import type { SceneKind } from '../ui/ThemeScene';

export interface Theme {
  bg: string;
  board: string;
  rail: string;
  railEdge: string;
  /** Ray üzerindeki durak noktaları */
  stop: string;
  panel: string;
  /** Hareketli arka plan (ui/ThemeScene) */
  scene?: SceneKind;
  /** Arka plan geçişi (yoksa düz bg) */
  sky?: readonly string[];
  /** Parçacık renkleri */
  particles?: readonly string[];
}

export const THEMES: Record<string, Theme> = {
  'theme:gece': { bg: UI.bg2, board: '#FFFFFF', rail: '#FFFFFF', railEdge: '#E4DAF7', stop: '#B9A8F0', panel: '#FFFFFF', scene: 'drift', particles: [COLORS[0], COLORS[2], COLORS[4], COLORS[6], COLORS[7]] },
  'theme:okyanus': { bg: '#DDF3FF', board: '#F4FBFF', rail: '#FFFFFF', railEdge: '#9ED6F2', stop: '#3FA3C8', panel: '#FFFFFF', scene: 'bubbles', sky: ['#C9EEFF', '#DDF3FF'] },
  'theme:orman': { bg: '#E4F7E4', board: '#F7FFF5', rail: '#FFFFFF', railEdge: '#A8DDA8', stop: '#4C9A5A', panel: '#FFFFFF', scene: 'petals', particles: ['#8BD47A', '#5FBF5A', '#B5E39A'] },
  'theme:gunbatimi': { bg: '#FFE6D6', board: '#FFF8F2', rail: '#FFFFFF', railEdge: '#FFB38A', stop: '#E0703C', panel: '#FFFFFF', scene: 'waves', sky: ['#FFC9A8', '#FFE6D6'] },
  'theme:neon': { bg: '#EEE6FF', board: '#FFFFFF', rail: '#FFFFFF', railEdge: '#C79BFF', stop: '#9B3DFF', panel: '#FFFFFF', scene: 'sparkle', particles: ['#C79BFF', '#3DF5FF', '#FF8FC7'] },
  'theme:kiraz': { bg: '#FFE4EE', board: '#FFF7FA', rail: '#FFFFFF', railEdge: '#FFA8C4', stop: '#E0507A', panel: '#FFFFFF', scene: 'petals', particles: ['#FF9CC5', '#FFC3DC', '#FF7FB0'] },
  'theme:buzul': { bg: '#E6F6FF', board: '#FBFEFF', rail: '#FFFFFF', railEdge: '#B5E3F5', stop: '#5BB5DA', panel: '#FFFFFF', scene: 'snow', particles: ['#9FC7EA', '#CFEAFF', '#FFFFFF'] },
  'theme:lav': { bg: '#FFE8DC', board: '#FFF9F5', rail: '#FFFFFF', railEdge: '#FF9E73', stop: '#E85A1F', panel: '#FFFFFF', scene: 'embers', particles: ['#FF8A3D', '#FFB020', '#FF5A3D'] },
  'theme:galaksi': { bg: '#E8E6FF', board: '#FBFAFF', rail: '#FFFFFF', railEdge: '#A9A0FF', stop: '#6A5CFF', panel: '#FFFFFF', scene: 'sparkle', particles: ['#A9A0FF', '#FFE680', '#FFFFFF'] },
  'theme:altin': { bg: '#FFF3CC', board: '#FFFCF0', rail: '#FFFFFF', railEdge: '#FFD36A', stop: '#D99A00', panel: '#FFFFFF', scene: 'sparkle', particles: ['#FFD36A', '#FFF0A8', '#FFB020'] },
  'theme:aurora': { bg: '#DFF8F0', board: '#F7FFFC', rail: '#FFFFFF', railEdge: '#8EE3C2', stop: '#9B59E0', panel: '#FFFFFF', scene: 'sparkle', particles: ['#8EE3C2', '#C77DFF', '#7FD8F7'] },
  // Hareketli temalar (bazıları yalnız tek bir parayla alınır)
  'theme:bulut': { bg: '#FFE3F1', board: '#FFFFFF', rail: '#FFFFFF', railEdge: '#F5B8DA', stop: '#E86AAE', panel: '#FFFFFF', scene: 'clouds', sky: ['#FFD6EC', '#E3D9FF'] },
  'theme:mercan': { bg: '#BFEFFF', board: '#F4FCFF', rail: '#FFFFFF', railEdge: '#7FD3F0', stop: '#FF8A3D', panel: '#FFFFFF', scene: 'reef', sky: ['#8EE6FF', '#4FC3EE'] },
  'theme:plaj': { bg: '#FFD9C2', board: '#FFFAF5', rail: '#FFFFFF', railEdge: '#FFB38A', stop: '#3FB8D8', panel: '#FFFFFF', scene: 'waves', sky: ['#FFB86B', '#FF8FB0'] },
  'theme:bahar': { bg: '#E2F7DA', board: '#FBFFF8', rail: '#FFFFFF', railEdge: '#9CDB8C', stop: '#FF8FC7', panel: '#FFFFFF', scene: 'petals', sky: ['#DFF7D8', '#BFEFB5'], particles: ['#FF9CC5', '#FFC3DC', '#FFFFFF'] },
  'theme:lunapark': { bg: '#E9DEFF', board: '#FFFFFF', rail: '#FFFFFF', railEdge: '#B9A0FF', stop: '#FF5A8A', panel: '#FFFFFF', scene: 'ferris', sky: ['#B9A8FF', '#FFB3D9'], particles: ['#FFF36A', '#FFFFFF'] },
  'theme:karkure': { bg: '#E3F2FF', board: '#FFFFFF', rail: '#FFFFFF', railEdge: '#B4DAF5', stop: '#6AA8E0', panel: '#FFFFFF', scene: 'snow', sky: ['#CFE7FF', '#F4FAFF'], particles: ['#FFFFFF', '#B7D6F2', '#9FC7EA'] },
  'theme:sekerleme': { bg: '#FFE3F4', board: '#FFF8FC', rail: '#FFFFFF', railEdge: '#FFA8DA', stop: '#3FB8D8', panel: '#FFFFFF', scene: 'drift', particles: ['#FF8FC8', '#9FF0FF', '#FFE36A'] },
};

export const themeFor = (id: string): Theme => THEMES[id] ?? THEMES['theme:gece'];

export type FloxStyle = 'damla' | 'parlak' | 'kup' | 'elmas' | 'halka' | 'gozlu';
export const floxStyleFor = (id: string): FloxStyle => (id.split(':')[1] as FloxStyle) || 'damla';

export type CellStyle = 'klasik' | 'boncuk' | 'karo' | 'seker' | 'tugla' | 'kristal';
export const cellStyleFor = (id: string): CellStyle => (id.split(':')[1] as CellStyle) || 'klasik';

export type TrailStyle = 'standart' | 'kivilcim' | 'kuyruk' | 'gokkusagi' | 'baloncuk';
export const trailStyleFor = (id: string): TrailStyle => (id.split(':')[1] as TrailStyle) || 'standart';

export type BeamStyle = 'standart' | 'lazer' | 'noktali' | 'simsek' | 'yildiz' | 'gokkusagi' | 'altin';
export const beamStyleFor = (id: string): BeamStyle => (id?.split(':')[1] as BeamStyle) || 'standart';

export type PopStyle = 'standart' | 'halka' | 'konfeti' | 'yildiz';
export const popStyleFor = (id: string): PopStyle => (id.split(':')[1] as PopStyle) || 'standart';

/** Vitrin kaidesi: kutu rengi, alt şerit, kenar */
export interface Pedestal {
  bg: string;
  base: string;
  border: string;
}
export const PEDESTALS: Record<string, Pedestal> = {
  'pedestal:sade': { bg: UI.panel, base: UI.gold, border: 'transparent' },
  'pedestal:ahsap': { bg: '#3B2A1E', base: '#8B5E3C', border: '#5A3E2A' },
  'pedestal:kristal': { bg: '#1B3A4E', base: '#9FDCF2', border: '#6FC3E6' },
  'pedestal:altin': { bg: '#3A2F12', base: '#F2C94C', border: '#F2C94C' },
  'pedestal:neon': { bg: '#18112E', base: '#3DF5FF', border: '#B04CFF' },
  'pedestal:elmas': { bg: '#10304E', base: '#4FA3FF', border: '#CFEAFF' },
  'pedestal:banknot': { bg: '#173A2A', base: '#3BCE7A', border: '#BDF5D2' },
};
export const pedestalFor = (id: string): Pedestal => PEDESTALS[id] ?? PEDESTALS['pedestal:sade'];
