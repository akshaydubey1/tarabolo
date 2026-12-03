import { Platform } from 'react-native';

export const C = {
  bg: '#0B0A1F',
  bg2: '#121131',
  card: '#17163A',
  cardHi: '#201F4A',
  line: '#2B2A5C',
  text: '#F3EFFF',
  sub: '#A9A4CC',
  faint: '#6E6A99',
  gold: '#E8C27A',
  goldDim: '#8A7345',
  violet: '#8B7CF6',
  rose: '#F28FAD',
  teal: '#5ED3C4',
  red: '#F07167',
  green: '#7BD389',
} as const;

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const R = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const F = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }),
};

export const MAX_W = 760;
