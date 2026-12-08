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
  /** Simgeli sahnelerde (fall/rise/twinkle) uçuşan simge */
  glyph?: string;
  /** Gökteki büyük disk (güneş, ay, gezegen) */
  orb?: string;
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
  'theme:lavanta': { bg: '#CBC0E0', board: '#C1B5DA', rail: '#D9D1E8', railEdge: '#AE96E0', stop: '#7E54C8', panel: '#DAD4E8', scene: 'fall', glyph: '✿', sky: ['#C4B4E6', '#D6C4DC'], particles: ['#8A5CD0', '#B48AE8', '#FFFFFF'] },
  'theme:limon': { bg: '#DEDAAE', board: '#D5D0A0', rail: '#E3E0C4', railEdge: '#D8CC62', stop: '#B89400', panel: '#E4E1CB', scene: 'rise', glyph: '●', sky: ['#EDE59C', '#CBE0B0'], particles: ['#FFE23A', '#FFFFFF', '#9AD04A'], orb: '#FFE45A' },
  'theme:sonbahar': { bg: '#DEC6AE', board: '#D5BBA0', rail: '#E3D2C2', railEdge: '#DE9E62', stop: '#B85A14', panel: '#E4D7CA', scene: 'fall', glyph: '♣', sky: ['#EDC596', '#D9B4A0'], particles: ['#D8601A', '#B83A1E', '#E8A81E'] },
  'theme:yagmur': { bg: '#B4C4D4', board: '#A9BACB', rail: '#CAD4DE', railEdge: '#86A8C8', stop: '#3E6C9C', panel: '#D0D9E2', scene: 'fall', glyph: '╵', sky: ['#8FA6C0', '#BCC9D8'], particles: ['#4A78B8', '#FFFFFF', '#6A98D0'] },
  'theme:cikolata': { bg: '#D6C0B0', board: '#CCB4A2', rail: '#DECEC2', railEdge: '#B88A6A', stop: '#7A4422', panel: '#E0D2C8', scene: 'rise', glyph: '■', sky: ['#C9A186', '#DEC6B4'], particles: ['#7A4422', '#A86A40', '#F0D8B8'] },
  'theme:kalp': { bg: '#E2C0CC', board: '#DAB4C2', rail: '#E6CED8', railEdge: '#E892AC', stop: '#D8306A', panel: '#E8D4DC', scene: 'rise', glyph: '♥', sky: ['#F0AEC4', '#E4C4E0'], particles: ['#E8306A', '#FF7AA8', '#FFFFFF'] },
  'theme:sakura': { bg: '#D0BCD8', board: '#C6B0D0', rail: '#DACDE2', railEdge: '#DC94C0', stop: '#B84488', panel: '#DCD0E2', scene: 'fall', glyph: '✿', sky: ['#9C8CD0', '#EAB8D0'], particles: ['#FF8CC0', '#FFD0E4', '#FFFFFF'], orb: '#FFF2D8' },
  'theme:muzik': { bg: '#C8BCE0', board: '#BEB0DA', rail: '#D6CEE8', railEdge: '#A890EA', stop: '#E0388C', panel: '#D8D2E8', scene: 'rise', glyph: '♪', sky: ['#9A82E8', '#E89AC8'], particles: ['#FFE23A', '#3DF5FF', '#FFFFFF', '#FF4F9A'] },
  'theme:col': { bg: '#E0CCAC', board: '#D8C29E', rail: '#E4D8C0', railEdge: '#E0B060', stop: '#C46A14', panel: '#E6DCC8', scene: 'twinkle', glyph: '✦', sky: ['#F2B870', '#EAD6A4'], particles: ['#FFFFFF', '#FFF0B0'], orb: '#FF9A3A' },
  'theme:ayisigi': { bg: '#B8BEDC', board: '#ADB4D6', rail: '#CCD0E6', railEdge: '#98A4E0', stop: '#4452B8', panel: '#D2D6E8', scene: 'twinkle', glyph: '★', sky: ['#6C76BC', '#B0B4DC'], particles: ['#FFF7C2', '#FFFFFF'], orb: '#FFF7D0' },
  'theme:kristal': { bg: '#BCCCE0', board: '#AEC0DA', rail: '#CCD8E8', railEdge: '#9CB4F0', stop: '#6A4CE0', panel: '#D4DCEA', scene: 'twinkle', glyph: '◆', sky: ['#8AA8E0', '#C8B4EC'], particles: ['#FFFFFF', '#7FE8FF', '#C88CFF', '#FF9CD8'] },
  'theme:ejder': { bg: '#DCBCB0', board: '#D4B0A2', rail: '#E2CDC4', railEdge: '#E4906C', stop: '#C4301A', panel: '#E4D2CA', scene: 'rise', glyph: '▲', sky: ['#B8584C', '#EAB078'], particles: ['#FFD21A', '#FF6A00', '#E8201E'], orb: '#FF7A30' },
  'theme:uzay': { bg: '#B8B4D8', board: '#ACA8D0', rail: '#CBC8E2', railEdge: '#9488E0', stop: '#3A2CB0', panel: '#D2D0E4', scene: 'fall', glyph: '✦', sky: ['#4E4698', '#9C8CC8'], particles: ['#FFFFFF', '#9FD0FF', '#FF9CE0'], orb: '#E8A05A' },
  'theme:krallik': { bg: '#CCC4E4', board: '#C0B8DE', rail: '#DAD4EC', railEdge: '#B0A0F0', stop: '#E8A000', panel: '#DED8EC', scene: 'rise', glyph: '★', sky: ['#8CD0F8', '#F4C4E4'], particles: ['#F03A3A', '#FF8C1A', '#FFE03A', '#36C93A', '#3A86FF', '#C050FF'], orb: '#FFE45A' },
};

export const themeFor = (id: string): Theme => THEMES[id] ?? THEMES['theme:gece'];

export type FloxStyle = 'damla' | 'parlak' | 'kup' | 'elmas' | 'halka' | 'gozlu' | 'benek' | 'cizgili' | 'yildizli' | 'cicek' | 'kedi' | 'tavsan' | 'ninja' | 'robot' | 'seytan' | 'uzayli' | 'gunes' | 'kral' | 'melek' | 'gokkusagi';
export const floxStyleFor = (id: string): FloxStyle => (id.split(':')[1] as FloxStyle) || 'damla';

export type CellStyle = 'klasik' | 'boncuk' | 'karo' | 'seker' | 'tugla' | 'kristal' | 'nokta' | 'cerceve' | 'yastik' | 'capraz' | 'kalp' | 'yildiz' | 'cicek' | 'mucevher' | 'metal' | 'jole' | 'altin' | 'hologram';
export const cellStyleFor = (id: string): CellStyle => (id.split(':')[1] as CellStyle) || 'klasik';

export type TrailStyle = 'standart' | 'kivilcim' | 'kuyruk' | 'gokkusagi' | 'baloncuk' | 'serit' | 'kalp' | 'kar' | 'nota' | 'cicek' | 'alev' | 'elektrik' | 'yildiz' | 'ejder' | 'galaksi' | 'altin';
export const trailStyleFor = (id: string): TrailStyle => (id.split(':')[1] as TrailStyle) || 'standart';

export type BeamStyle = 'standart' | 'lazer' | 'noktali' | 'simsek' | 'yildiz' | 'gokkusagi' | 'altin' | 'cift' | 'kalp' | 'kar' | 'nota' | 'alev' | 'plazma' | 'dalga' | 'ejder' | 'kozmik';
export const beamStyleFor = (id: string): BeamStyle => (id?.split(':')[1] as BeamStyle) || 'standart';

export type PopStyle = 'standart' | 'halka' | 'konfeti' | 'yildiz' | 'kalp' | 'baloncuk' | 'kar' | 'nota' | 'cicek' | 'havaifisek' | 'simsek' | 'altin' | 'supernova' | 'gokkusagi';
export const popStyleFor = (id: string): PopStyle => (id.split(':')[1] as PopStyle) || 'standart';

/** Vitrin kaidesi: kutu rengi, alt şerit, kenar */
export interface Pedestal {
  bg: string;
  base: string;
  border: string;
  /** Köşe süsü */
  glyph?: string;
  glyphColor?: string;
}
export const PEDESTALS: Record<string, Pedestal> = {
  'pedestal:sade': { bg: UI.panel, base: UI.gold, border: 'transparent' },
  'pedestal:ahsap': { bg: '#3B2A1E', base: '#8B5E3C', border: '#5A3E2A' },
  'pedestal:kristal': { bg: '#1B3A4E', base: '#9FDCF2', border: '#6FC3E6', glyph: '✦', glyphColor: '#FFFFFF' },
  'pedestal:altin': { bg: '#3A2F12', base: '#F2C94C', border: '#F2C94C', glyph: '✦', glyphColor: '#FFF7C2' },
  'pedestal:neon': { bg: '#18112E', base: '#3DF5FF', border: '#B04CFF', glyph: '✦', glyphColor: '#3DF5FF' },
  'pedestal:elmas': { bg: '#10304E', base: '#4FA3FF', border: '#BDD6ED', glyph: '◆', glyphColor: '#BFE4FF' },
  'pedestal:banknot': { bg: '#173A2A', base: '#3BCE7A', border: '#ADE0C3', glyph: '◆', glyphColor: '#6CF0A0' },
  'pedestal:mermer': { bg: '#E8E6EE', base: '#B8B4C8', border: '#FFFFFF' },
  'pedestal:pamuk': { bg: '#F6C4DC', base: '#9CD4F0', border: '#FFFFFF' },
  'pedestal:cicek': { bg: '#2E5A34', base: '#FF8CC0', border: '#9AD86A', glyph: '✿', glyphColor: '#FF9CC8' },
  'pedestal:buz': { bg: '#CFEFFF', base: '#5CC0F0', border: '#FFFFFF', glyph: '❄\uFE0E', glyphColor: '#2A90D8' },
  'pedestal:alev': { bg: '#3A140C', base: '#FF7A00', border: '#FFB020', glyph: '▲', glyphColor: '#FFC21A' },
  'pedestal:galaksi': { bg: '#140E38', base: '#7A6CFF', border: '#FF5CC8', glyph: '★', glyphColor: '#FFFFFF' },
  'pedestal:taht': { bg: '#4A0E2A', base: '#FFD84A', border: '#FFD84A', glyph: '♛', glyphColor: '#FFD84A' },
};
export const pedestalFor = (id: string): Pedestal => PEDESTALS[id] ?? PEDESTALS['pedestal:sade'];
