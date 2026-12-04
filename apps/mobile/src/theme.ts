import { Platform } from 'react-native';

/** Time of day on the visitor's own clock. The website follows it: sunny by day, light blue in the
 *  evening, deep night after dark. Phones keep the night theme. */
export type Daypart = 'day' | 'evening' | 'night';
export function daypartAt(d = new Date()): Daypart {
  const h = d.getHours();
  return h >= 5 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'evening' : 'night';
}

const NIGHT = {
  bg: '#0B0A1F', bg2: '#121131', card: '#17163A', cardHi: '#201F4A', line: '#2B2A5C',
  text: '#F3EFFF', sub: '#A9A4CC', faint: '#6E6A99',
  gold: '#E8C27A', goldDim: '#8A7345', violet: '#8B7CF6', rose: '#F28FAD', teal: '#5ED3C4', red: '#F07167', green: '#7BD389',
  /** Text on gold buttons and badges */
  onGold: '#1A1530',
  /** Translucent panels (sidebar, tab bar) */
  glass: 'rgba(11,10,31,0.72)', hover: 'rgba(255,255,255,0.05)', select: 'rgba(216,178,106,0.12)',
};
type Palette = { [K in keyof typeof NIGHT]: string };
/** Sunlit: warm yellow paper, deep amber accents, dark ink. */
const DAY: Palette = {
  bg: '#FFF3CF', bg2: '#FFEAB0', card: '#FFFCF0', cardHi: '#FFF6D8', line: '#EBD7A1',
  text: '#2A1F07', sub: '#5F4F26', faint: '#8F7D4E',
  gold: '#A8680F', goldDim: '#D9AE55', violet: '#5B49C2', rose: '#B23A6B', teal: '#167D72', red: '#B8372F', green: '#2E7D3F',
  onGold: '#FFFBEF',
  glass: 'rgba(255,240,196,0.82)', hover: 'rgba(168,104,15,0.07)', select: 'rgba(168,104,15,0.13)',
};
/** Evening: clear light-blue sky, navy ink, amber accents. */
const EVENING: Palette = {
  bg: '#DCEAF8', bg2: '#CADDF3', card: '#F4F8FD', cardHi: '#E9F1FB', line: '#B6CCE6',
  text: '#0E2442', sub: '#3C5474', faint: '#6B82A0',
  gold: '#9C5F12', goldDim: '#D7AE62', violet: '#4F42BE', rose: '#AD3A68', teal: '#13756F', red: '#B5352E', green: '#2A7740',
  onGold: '#FFFBEF',
  glass: 'rgba(214,230,247,0.85)', hover: 'rgba(14,36,66,0.06)', select: 'rgba(156,95,18,0.12)',
};
export const DAYPART: Daypart = Platform.OS === 'web' ? daypartAt() : 'night';
export const IS_LIGHT = DAYPART !== 'night';
export const C: Palette = DAYPART === 'day' ? DAY : DAYPART === 'evening' ? EVENING : NIGHT;

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const R = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const F = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }),
};

export const MAX_W = 760;
