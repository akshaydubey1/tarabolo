import { describe, expect, it } from 'vitest';
import { analyzeVastu, planToInput, sanitizeVastuInput, vastuSummary, vastuText, zoneOfPoint, Cell, DrawnPlan } from '../src';

describe('vastu', () => {
  it('scores an ideal home high and finds no doshas', () => {
    const r = analyzeVastu({ rooms: [
      { id: 'a', type: 'entrance', zone: 'NE' }, { id: 'b', type: 'kitchen', zone: 'SE' },
      { id: 'c', type: 'masterBedroom', zone: 'SW' }, { id: 'd', type: 'pooja', zone: 'NE' }, { id: 'e', type: 'toilet', zone: 'NW' },
    ], cuts: [], extensions: [] });
    expect(r.score).toBe(100);
    expect(r.doshas).toHaveLength(0);
    expect(r.strengths.length).toBe(5);
  });
  it('flags NE kitchen and NE cut as major doshas with remedies', () => {
    const r = analyzeVastu({ rooms: [{ id: 'k', type: 'kitchen', zone: 'NE' }, { id: 't', type: 'toilet', zone: 'C' }], cuts: ['NE'], extensions: [] }, 'hi');
    expect(r.doshas.every((d) => d.severity === 'high')).toBe(true);
    expect(r.score).toBeLessThan(60);
    expect(r.doshas.find((d) => d.zone === 'NE' && d.id === 'k')!.fixes.join(' ')).toContain('दक्षिण-पूर्व');
    expect(vastuText(r, 'hi')).toContain('वास्तु स्कोर');
  });
  it('maps drawn cells to zones with rotation', () => {
    expect(zoneOfPoint(0.5, 0.5, 9, 9, 'N')).toBe('NW');
    expect(zoneOfPoint(8.5, 0.5, 9, 9, 'N')).toBe('NE');
    expect(zoneOfPoint(4.5, 4.5, 9, 9, 'N')).toBe('C');
    expect(zoneOfPoint(8.5, 0.5, 9, 9, 'E')).toBe('SE'); // east at top: top-right is south-east
  });
  it('turns a painted grid into rooms and cuts', () => {
    const cols = 9, rows = 9;
    const cells: Cell[] = Array(cols * rows).fill('empty');
    const paint = (x0: number, y0: number, x1: number, y1: number, t: Cell) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y * cols + x] = t; };
    paint(6, 6, 8, 8, 'kitchen');      // bottom-right = SE
    paint(0, 6, 2, 8, 'masterBedroom'); // bottom-left = SW
    paint(6, 0, 8, 2, 'outside');       // top-right missing = NE cut
    paint(4, 0, 4, 0, 'entrance');      // top middle = N
    const plan: DrawnPlan = { cols, rows, cells, top: 'N' };
    const inp = planToInput(plan);
    expect(inp.rooms.map((r) => `${r.type}:${r.zone}`).sort()).toEqual(['entrance:N', 'kitchen:SE', 'masterBedroom:SW']);
    expect(inp.cuts).toEqual(['NE']);
    expect(vastuSummary(inp)).toContain('Cut');
  });
  it('sanitizes AI output', () => {
    const v = sanitizeVastuInput({ rooms: [{ type: 'kitchen', zone: 'SE' }, { type: 'spaceship', zone: 'N' }, { type: 'toilet', zone: 'XX' }], cuts: ['NE', 'NE', 'Q'] });
    expect(v.rooms).toHaveLength(1);
    expect(v.cuts).toEqual(['NE']);
  });
});
