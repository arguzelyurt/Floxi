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
  'theme:gece': { bg: UI.bg, board: '#D6CEE8', rail: '#EAE4F5', railEdge: '#C6B9E2', stop: '#9A88D6', panel: UI.panel, scene: 'drift', particles: [COLORS[0], COLORS[2], COLORS[4], COLORS[6], COLORS[7]] },
  'theme:okyanus': { bg: '#C6E2F2', board: '#BEDAE8', rail: '#DCEBF4', railEdge: '#95CBE8', stop: '#3896B8', panel: '#E2EEF6', scene: 'bubbles', sky: ['#B8DAF0', '#CFE6F4'] },
  'theme:orman': { bg: '#CBE3CB', board: '#C1DBC1', rail: '#DFECDF', railEdge: '#99CC99', stop: '#448E52', panel: '#E4EFE4', scene: 'petals', particles: ['#7CC46C', '#56B052', '#A8D88E'] },
  'theme:gunbatimi': { bg: '#EED2C4', board: '#E6C8B8', rail: '#F2DFD5', railEdge: '#E4A684', stop: '#D66838', panel: '#F4E5DC', scene: 'waves', sky: ['#ECC0A6', '#EED4C6'] },
  'theme:neon': { bg: '#DCD2F0', board: '#D2C6EA', rail: '#EAE2F6', railEdge: '#B892EA', stop: '#8E38E8', panel: '#ECE6F6', scene: 'sparkle', particles: ['#B88EEB', '#3CCEE0', '#EB84B8'] },
  'theme:kiraz': { bg: '#EED0DC', board: '#E5C5D2', rail: '#F3DFE7', railEdge: '#E69BB4', stop: '#D44A72', panel: '#F5E4EC', scene: 'petals', particles: ['#EE94BA', '#F2B8D0', '#EA76A4'] },
  'theme:buzul': { bg: '#CCE3F0', board: '#C2DAE8', rail: '#DFECF4', railEdge: '#A2CEE6', stop: '#4FA4C8', panel: '#E4EFF6', scene: 'snow', particles: ['#94BEE2', '#B8D8F0', '#DCEAF6'] },
  'theme:lav': { bg: '#EED4C8', board: '#E5C8BA', rail: '#F2E0D7', railEdge: '#E69670', stop: '#DC541E', panel: '#F4E5DE', scene: 'embers', particles: ['#EB823A', '#EBAA24', '#EB563A'] },
  'theme:galaksi': { bg: '#D4D2EE', board: '#CAC7E8', rail: '#E5E3F5', railEdge: '#A098EA', stop: '#6456EA', panel: '#EAE8F6', scene: 'sparkle', particles: ['#A098EB', '#E8CE72', '#DCD8F2'] },
  'theme:altin': { bg: '#EDE0B8', board: '#E3D5AA', rail: '#F3EAD0', railEdge: '#E2BE64', stop: '#C88E00', panel: '#F4EDD8', scene: 'sparkle', particles: ['#E8C064', '#EBD894', '#DE9E24'] },
  'theme:aurora': { bg: '#C6E4DA', board: '#BBDAD0', rail: '#DCEEE8', railEdge: '#84D4B6', stop: '#8E50D4', panel: '#E2F0EB', scene: 'sparkle', particles: ['#82D6B6', '#BC74EA', '#76CCE8'] },
  // Hareketli temalar (bazıları yalnız tek bir parayla alınır)
  'theme:bulut': { bg: '#ECD0E0', board: '#E3C5D6', rail: '#F2DFE9', railEdge: '#E2ACCB', stop: '#DC62A2', panel: '#F4E5ED', scene: 'clouds', sky: ['#ECC4DA', '#D6CCE8'] },
  'theme:mercan': { bg: '#B4DFEE', board: '#AAD5E6', rail: '#D4ECF5', railEdge: '#76C6E2', stop: '#E87E36', panel: '#DCF0F7', scene: 'reef', sky: ['#8CD4EB', '#58B8DC'] },
  'theme:plaj': { bg: '#ECC8B4', board: '#E2BDA8', rail: '#F2DACB', railEdge: '#E4A684', stop: '#38A8C8', panel: '#F4E2D6', scene: 'waves', sky: ['#E8AC70', '#E88AA8'] },
  'theme:bahar': { bg: '#CCE4C6', board: '#C2DBBC', rail: '#E0EEE0', railEdge: '#90CE82', stop: '#E884B8', panel: '#E5F0E2', scene: 'petals', sky: ['#CEE6C8', '#B8DEC0'], particles: ['#EE94BA', '#F2B8D0', '#EAE2DC'] },
  'theme:lunapark': { bg: '#D8CCEE', board: '#CEC1E6', rail: '#E8E0F5', railEdge: '#AE94EA', stop: '#EB5282', panel: '#ECE6F6', scene: 'ferris', sky: ['#B0A0EA', '#EBA8CC'], particles: ['#EBDC72', '#ECE7F5'] },
  'theme:karkure': { bg: '#CEE0F0', board: '#C4D7E8', rail: '#E0ECF6', railEdge: '#A2C8E6', stop: '#5E9CD4', panel: '#E5EFF7', scene: 'snow', sky: ['#C0D8EE', '#DCE6F2'], particles: ['#E2EAF4', '#B0CEE8', '#94BEE2'] },
  'theme:sekerleme': { bg: '#ECD0E2', board: '#E3C5D8', rail: '#F2DFE9', railEdge: '#E69ECA', stop: '#38A8C8', panel: '#F4E5EE', scene: 'drift', particles: ['#E88AC0', '#92DAE8', '#E8CE6C'] },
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
