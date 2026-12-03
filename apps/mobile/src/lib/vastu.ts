import { Cell, DrawnPlan, VastuInput, planToInput } from '@tarabolo/engine';
import type { VastuHome } from './types';

export const GRID = 12;
export const emptyPlan = (): DrawnPlan => ({ cols: GRID, rows: GRID, cells: Array<Cell>(GRID * GRID).fill('empty'), top: 'N' });
export const newHome = (): VastuHome => ({
  source: 'typed', typed: { rooms: [], cuts: [], extensions: [] }, plan: emptyPlan(), extensions: [], image: null, imageTop: 'N', updatedAt: Date.now(),
});
/** The description that is analysed, or null when nothing has been entered. */
export function effectiveVastu(h: VastuHome | null): VastuInput | null {
  if (!h) return null;
  const input = h.source === 'drawn' ? planToInput(h.plan, h.extensions) : h.typed;
  return input.rooms.length || input.cuts.length ? input : null;
}
