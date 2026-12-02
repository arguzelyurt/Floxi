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
  'theme:gece': { bg: UI.bg2, board: '#E6DFF2', rail: UI.rail, railEdge: '#D8CEEC', stop: '#B2A0E8', panel: UI.panel, scene: 'drift', particles: [COLORS[0], COLORS[2], COLORS[4], COLORS[6], COLORS[7]] },
  'theme:okyanus': { bg: '#D6ECF8', board: '#D6EAF5', rail: UI.rail, railEdge: '#9ED6F2', stop: '#3FA3C8', panel: UI.panel, scene: 'bubbles', sky: ['#C6E7F8', '#D8EEF9'] },
  'theme:orman': { bg: '#DDF0DD', board: '#D9ECD9', rail: UI.rail, railEdge: '#A8DDA8', stop: '#4C9A5A', panel: UI.panel, scene: 'petals', particles: ['#8BD47A', '#5FBF5A', '#B5E39A'] },
  'theme:gunbatimi': { bg: '#F7E0D2', board: '#F2DFD3', rail: UI.rail, railEdge: '#F2B28E', stop: '#E0703C', panel: UI.panel, scene: 'waves', sky: ['#F7C8AC', '#F7E0D2'] },
  'theme:neon': { bg: '#E8E0F7', board: '#E3DAF4', rail: UI.rail, railEdge: '#C29AF6', stop: '#9B3DFF', panel: UI.panel, scene: 'sparkle', particles: ['#C79BFF', '#3DF5FF', '#FF8FC7'] },
  'theme:kiraz': { bg: '#F7DFE8', board: '#F2DCE5', rail: UI.rail, railEdge: '#F5A6C0', stop: '#E0507A', panel: UI.panel, scene: 'petals', particles: ['#FF9CC5', '#FFC3DC', '#FF7FB0'] },
  'theme:buzul': { bg: '#DEEFF8', board: '#D8EBF5', rail: UI.rail, railEdge: '#B0DCF0', stop: '#5BB5DA', panel: UI.panel, scene: 'snow', particles: ['#9FC7EA', '#C4E0F5', '#E8F2FA'] },
  'theme:lav': { bg: '#F7E2D7', board: '#F2DDD2', rail: UI.rail, railEdge: '#F29F78', stop: '#E85A1F', panel: UI.panel, scene: 'embers', particles: ['#FF8A3D', '#FFB020', '#FF5A3D'] },
  'theme:galaksi': { bg: '#E2E0F7', board: '#DDDaf4', rail: UI.rail, railEdge: '#A9A0F5', stop: '#6A5CFF', panel: UI.panel, scene: 'sparkle', particles: ['#A9A0FF', '#F0D87A', '#E6E2FA'] },
  'theme:altin': { bg: '#F7ECC8', board: '#EFE2BC', rail: UI.rail, railEdge: '#F0CA6C', stop: '#D99A00', panel: UI.panel, scene: 'sparkle', particles: ['#F0CA6C', '#F2E2A0', '#E8A828'] },
  'theme:aurora': { bg: '#D8EFE7', board: '#D3EBE2', rail: UI.rail, railEdge: '#8EE3C2', stop: '#9B59E0', panel: UI.panel, scene: 'sparkle', particles: ['#8EE3C2', '#C77DFF', '#7FD8F7'] },
  // Hareketli temalar (bazıları yalnız tek bir parayla alınır)
  'theme:bulut': { bg: '#F7DFEC', board: '#F2DAE7', rail: UI.rail, railEdge: '#EEB6D6', stop: '#E86AAE', panel: UI.panel, scene: 'clouds', sky: ['#F7D4E8', '#E1D7F7'] },
  'theme:mercan': { bg: '#BDE8F7', board: '#D4ECF5', rail: UI.rail, railEdge: '#7FD3F0', stop: '#FF8A3D', panel: UI.panel, scene: 'reef', sky: ['#94DEF4', '#5BC3E8'] },
  'theme:plaj': { bg: '#F5D6C2', board: '#F0DACB', rail: UI.rail, railEdge: '#F2B28E', stop: '#3FB8D8', panel: UI.panel, scene: 'waves', sky: ['#F2B87A', '#F294B2'] },
  'theme:bahar': { bg: '#DCF0D6', board: '#D7ECD1', rail: UI.rail, railEdge: '#9CDB8C', stop: '#FF8FC7', panel: UI.panel, scene: 'petals', sky: ['#DCF0D6', '#C2E8BA'], particles: ['#FF9CC5', '#FFC3DC', '#F5EFE6'] },
  'theme:lunapark': { bg: '#E5DAF7', board: '#E0D5F3', rail: UI.rail, railEdge: '#B9A0F5', stop: '#FF5A8A', panel: UI.panel, scene: 'ferris', sky: ['#B9A8F5', '#F5B5D6'], particles: ['#F5E87A', '#FAF6F0'] },
  'theme:karkure': { bg: '#DDECF8', board: '#D6E7F5', rail: UI.rail, railEdge: '#B0D5F0', stop: '#6AA8E0', panel: UI.panel, scene: 'snow', sky: ['#CCE2F8', '#EAEFF7'], particles: ['#E8F0F8', '#B7D6F2', '#9FC7EA'] },
  'theme:sekerleme': { bg: '#F7DFEE', board: '#F2DAE9', rail: UI.rail, railEdge: '#F2A8D4', stop: '#3FB8D8', panel: UI.panel, scene: 'drift', particles: ['#F294C8', '#9CE4F2', '#F2D874'] },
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
