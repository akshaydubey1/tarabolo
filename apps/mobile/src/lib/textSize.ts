// Text size for the web app (A / A+ / A++), shared with the website through the same saved key.
// Applied as a page zoom so every screen, including fixed layouts, scales together.
import { Platform } from 'react-native';

export type TextSize = '1' | '2' | '3';
const KEY = 'tb-size';
const ZOOM: Record<TextSize, string> = { '1': '1', '2': '1.15', '3': '1.3' };

export function getTextSize(): TextSize {
  if (Platform.OS !== 'web') return '1';
  try { const v = window.localStorage.getItem(KEY); return v === '2' || v === '3' ? v : '1'; } catch { return '1'; }
}
export function applyTextSize(size: TextSize = getTextSize()) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  (document.body.style as CSSStyleDeclaration & { zoom: string }).zoom = ZOOM[size];
}
export function setTextSize(size: TextSize) {
  try { window.localStorage.setItem(KEY, size); } catch { /* private mode */ }
  applyTextSize(size);
}
