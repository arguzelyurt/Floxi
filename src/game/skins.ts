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
  'theme:gece': { bg: UI.bg, board: '#C4BCD8', rail: '#D6D1E4', railEdge: '#B5A9D2', stop: '#9A88D6', panel: UI.panel, scene: 'drift', particles: [COLORS[0], COLORS[2], COLORS[4], COLORS[6], COLORS[7]] },
  'theme:okyanus': { bg: '#B5CFE1', board: '#AEC7D8', rail: '#C9D7E3', railEdge: '#95CBE8', stop: '#3896B8', panel: '#CFDAE5', scene: 'bubbles', sky: ['#A8C7DF', '#BDD2E3'] },
  'theme:orman': { bg: '#BAD0BD', board: '#B1C8B3', rail: '#CCD8CF', railEdge: '#99CC99', stop: '#448E52', panel: '#D1DBD4', scene: 'petals', particles: ['#7CC46C', '#56B052', '#A8D88E'] },
  'theme:gunbatimi': { bg: '#DAC0B6', board: '#D2B7AB', rail: '#DDCCC6', railEdge: '#E4A684', stop: '#D66838', panel: '#DFD2CD', scene: 'waves', sky: ['#ECC0A6', '#DAC2B8'] },
  'theme:neon': { bg: '#C9C0DF', board: '#C0B5DA', rail: '#D6CFE5', railEdge: '#B892EA', stop: '#8E38E8', panel: '#D8D2E5', scene: 'sparkle', particles: ['#B88EEB', '#3CCEE0', '#EB84B8'] },
  'theme:kiraz': { bg: '#DABECD', board: '#D2B4C3', rail: '#DECCD7', railEdge: '#E69BB4', stop: '#D44A72', panel: '#E0D1DB', scene: 'petals', particles: ['#EE94BA', '#DDA8C1', '#EA76A4'] },
  'theme:buzul': { bg: '#BBD0DF', board: '#B2C7D8', rail: '#CCD8E3', railEdge: '#A2CEE6', stop: '#4FA4C8', panel: '#D1DBE5', scene: 'snow', particles: ['#94BEE2', '#A8C6DF', '#C9D6E5'] },
  'theme:lav': { bg: '#DAC2BA', board: '#D2B7AD', rail: '#DDCDC8', railEdge: '#E69670', stop: '#DC541E', panel: '#DFD2CE', scene: 'embers', particles: ['#EB823A', '#EBAA24', '#EB563A'] },
  'theme:galaksi': { bg: '#C2C0DD', board: '#B9B6D8', rail: '#D2D0E4', railEdge: '#A098EA', stop: '#6456EA', panel: '#D6D4E5', scene: 'sparkle', particles: ['#A098EB', '#E8CE72', '#C9C6E1'] },
  'theme:altin': { bg: '#D9CDAB', board: '#D0C39E', rail: '#DED6C1', railEdge: '#E2BE64', stop: '#C88E00', panel: '#DFD9C9', scene: 'sparkle', particles: ['#E8C064', '#EBD894', '#DE9E24'] },
  'theme:aurora': { bg: '#B5D1CB', board: '#ABC7C1', rail: '#C9DAD8', railEdge: '#84D4B6', stop: '#8E50D4', panel: '#CFDCDB', scene: 'sparkle', particles: ['#82D6B6', '#BC74EA', '#76CCE8'] },
  // Hareketli temalar (bazıları yalnız tek bir parayla alınır)
  'theme:bulut': { bg: '#D8BED0', board: '#D0B4C7', rail: '#DDCCD9', railEdge: '#CF9DBD', stop: '#DC62A2', panel: '#DFD2DC', scene: 'clouds', sky: ['#D8B3CB', '#C4BBD8'] },
  'theme:mercan': { bg: '#A5CCDD', board: '#9CC3D6', rail: '#C2D8E4', railEdge: '#76C6E2', stop: '#E87E36', panel: '#C9DCE6', scene: 'reef', sky: ['#8CD4EB', '#58B8DC'] },
  'theme:plaj': { bg: '#D8B7A7', board: '#CFAD9C', rail: '#DDC7BD', railEdge: '#E4A684', stop: '#38A8C8', panel: '#DFCFC7', scene: 'waves', sky: ['#E8AC70', '#E88AA8'] },
  'theme:bahar': { bg: '#BBD1B8', board: '#B2C8AF', rail: '#CDDAD0', railEdge: '#90CE82', stop: '#E884B8', panel: '#D2DCD2', scene: 'petals', sky: ['#BCD2BA', '#A8CBB3'], particles: ['#EE94BA', '#DDA8C1', '#D6CFCD'] },
  'theme:lunapark': { bg: '#C6BBDD', board: '#BCB1D6', rail: '#D4CDE4', railEdge: '#AE94EA', stop: '#EB5282', panel: '#D8D2E5', scene: 'ferris', sky: ['#B0A0EA', '#D79ABE'], particles: ['#EBDC72', '#D8D3E4'] },
  'theme:karkure': { bg: '#BCCDDF', board: '#B3C5D8', rail: '#CDD8E5', railEdge: '#A2C8E6', stop: '#5E9CD4', panel: '#D2DBE6', scene: 'snow', sky: ['#B0C6DD', '#C9D2E1'], particles: ['#CFD6E3', '#A1BCD8', '#94BEE2'] },
  'theme:sekerleme': { bg: '#D8BED2', board: '#D0B4C9', rail: '#DDCCD9', railEdge: '#E69ECA', stop: '#38A8C8', panel: '#DFD2DD', scene: 'drift', particles: ['#E88AC0', '#92DAE8', '#E8CE6C'] },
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
  'pedestal:elmas': { bg: '#10304E', base: '#4FA3FF', border: '#BDD6ED' },
  'pedestal:banknot': { bg: '#173A2A', base: '#3BCE7A', border: '#ADE0C3' },
};
export const pedestalFor = (id: string): Pedestal => PEDESTALS[id] ?? PEDESTALS['pedestal:sade'];
