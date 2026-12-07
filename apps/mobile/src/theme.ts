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
  gold: '#F0CB85', goldDim: '#8A7345', violet: '#B3A8FF', rose: '#FFB27A', teal: '#8CC8FF', red: '#FFB27A', green: '#8CC8FF', amber: '#FFD27A',
  /** Text on gold buttons and badges */
  onGold: '#1A1530', fill: '#F0CB85',
  /** Translucent panels (sidebar, tab bar) */
  glass: 'rgba(11,10,31,0.72)', hover: 'rgba(255,255,255,0.05)', select: 'rgba(216,178,106,0.12)',
};
type Palette = { [K in keyof typeof NIGHT]: string };
/** Sunlit: warm yellow paper, deep amber accents, dark ink. */
const DAY: Palette = {
  // Sunrise: soft white, dawn peach, marigold for buttons, deep indigo text.
  bg: '#FFFAF3', bg2: '#FFF1E2', card: '#FFFFFF', cardHi: '#FFF6EC', line: '#F0D9BC',
  text: '#1A1238', sub: '#2E2650', faint: '#4A4266',
  gold: '#8C2E0F', goldDim: '#F2A93B', violet: '#4433A6', rose: '#8A3300', teal: '#0B4785', red: '#8A3300', green: '#0B4785', amber: '#5E4500',
  onGold: '#1A1238', fill: '#FFB21E',
  glass: 'rgba(255,250,243,0.86)', hover: 'rgba(140,46,15,0.06)', select: 'rgba(255,178,30,0.2)',
};
/** Evening: clear light-blue sky, navy ink, amber accents. */
const EVENING: Palette = {
  bg: '#DCEAF8', bg2: '#CADDF3', card: '#F4F8FD', cardHi: '#E9F1FB', line: '#B6CCE6',
  text: '#0B1E3A', sub: '#233D5E', faint: '#2F4A72',
  gold: '#7A250A', goldDim: '#D7AE62', violet: '#3D31A0', rose: '#7F2F00', teal: '#08407A', red: '#7F2F00', green: '#08407A', amber: '#5A4200',
  onGold: '#0B1E3A', fill: '#FFB21E',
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

/** Good / caution signals: colour-blind safe (blue vs orange) and always paired with a symbol. */
export const MARK = { good: '✓', care: '⚠', neutral: '•' } as const;
