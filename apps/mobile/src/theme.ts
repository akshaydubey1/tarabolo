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
  text: '#F7F4FF', sub: '#C9C4E6', faint: '#B3AED8',
  gold: '#F0CB85', goldDim: '#8A7345', violet: '#B3A8FF', rose: '#F7A8C1', teal: '#7FE0D3', red: '#FF9A90', green: '#8FE0A4',
  /** Text on gold buttons and badges */
  onGold: '#1A1530',
  /** Translucent panels (sidebar, tab bar) */
  glass: 'rgba(11,10,31,0.72)', hover: 'rgba(255,255,255,0.05)', select: 'rgba(216,178,106,0.12)',
};
type Palette = { [K in keyof typeof NIGHT]: string };
/** Sunlit: warm yellow paper, deep amber accents, dark ink. */
const DAY: Palette = {
  bg: '#FFF3CF', bg2: '#FFEAB0', card: '#FFFCF0', cardHi: '#FFF6D8', line: '#EBD7A1',
  text: '#241A03', sub: '#43360F', faint: '#54451C',
  gold: '#7A4504', goldDim: '#D9AE55', violet: '#4433A6', rose: '#8F2A55', teal: '#0B4F4A', red: '#9A2620', green: '#165A2A',
  onGold: '#FFFBEF',
  glass: 'rgba(255,240,196,0.82)', hover: 'rgba(168,104,15,0.07)', select: 'rgba(168,104,15,0.13)',
};
/** Evening: clear light-blue sky, navy ink, amber accents. */
const EVENING: Palette = {
  bg: '#DCEAF8', bg2: '#CADDF3', card: '#F4F8FD', cardHi: '#E9F1FB', line: '#B6CCE6',
  text: '#0B1E3A', sub: '#233D5E', faint: '#2F4A72',
  gold: '#6A3B03', goldDim: '#D7AE62', violet: '#3D31A0', rose: '#7A2348', teal: '#0B4F4A', red: '#85201B', green: '#11502A',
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
