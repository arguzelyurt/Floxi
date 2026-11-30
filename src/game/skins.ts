// Marketteki kozmetiklerin görünümü. Kimlikler core/market.ts ile aynı.

import { UI } from './palette';

export interface Theme {
  bg: string;
  board: string;
  rail: string;
  railEdge: string;
  /** Ray üzerindeki durak noktaları */
  stop: string;
  panel: string;
}

export const THEMES: Record<string, Theme> = {
  'theme:gece': { bg: UI.bg2, board: '#FFFFFF', rail: '#FFFFFF', railEdge: '#E4DAF7', stop: '#B9A8F0', panel: '#FFFFFF' },
  'theme:okyanus': { bg: '#DDF3FF', board: '#F4FBFF', rail: '#FFFFFF', railEdge: '#9ED6F2', stop: '#3FA3C8', panel: '#FFFFFF' },
  'theme:orman': { bg: '#E4F7E4', board: '#F7FFF5', rail: '#FFFFFF', railEdge: '#A8DDA8', stop: '#4C9A5A', panel: '#FFFFFF' },
  'theme:gunbatimi': { bg: '#FFE6D6', board: '#FFF8F2', rail: '#FFFFFF', railEdge: '#FFB38A', stop: '#E0703C', panel: '#FFFFFF' },
  'theme:neon': { bg: '#EEE6FF', board: '#FFFFFF', rail: '#FFFFFF', railEdge: '#C79BFF', stop: '#9B3DFF', panel: '#FFFFFF' },
  'theme:kiraz': { bg: '#FFE4EE', board: '#FFF7FA', rail: '#FFFFFF', railEdge: '#FFA8C4', stop: '#E0507A', panel: '#FFFFFF' },
  'theme:buzul': { bg: '#E6F6FF', board: '#FBFEFF', rail: '#FFFFFF', railEdge: '#B5E3F5', stop: '#5BB5DA', panel: '#FFFFFF' },
  'theme:lav': { bg: '#FFE8DC', board: '#FFF9F5', rail: '#FFFFFF', railEdge: '#FF9E73', stop: '#E85A1F', panel: '#FFFFFF' },
  'theme:galaksi': { bg: '#E8E6FF', board: '#FBFAFF', rail: '#FFFFFF', railEdge: '#A9A0FF', stop: '#6A5CFF', panel: '#FFFFFF' },
  'theme:altin': { bg: '#FFF3CC', board: '#FFFCF0', rail: '#FFFFFF', railEdge: '#FFD36A', stop: '#D99A00', panel: '#FFFFFF' },
  'theme:aurora': { bg: '#DFF8F0', board: '#F7FFFC', rail: '#FFFFFF', railEdge: '#8EE3C2', stop: '#9B59E0', panel: '#FFFFFF' },
  'theme:sekerleme': { bg: '#FFE3F4', board: '#FFF8FC', rail: '#FFFFFF', railEdge: '#FFA8DA', stop: '#3FB8D8', panel: '#FFFFFF' },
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
