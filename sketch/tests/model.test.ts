import { describe, expect, it } from 'vitest';
import { validateModel } from '../src/model/model';
import { pairPlacements } from '../src/scene/building';

describe('model validation', () => {
  it('accepts the supported boundary sizes', () => {
    expect(validateModel({ cellsWide: 1, cellsHigh: 1 })).toMatchObject({
      cellsWide: 1,
      cellsHigh: 1,
    });
    expect(validateModel({ cellsWide: 20, cellsHigh: 10 })).toMatchObject({
      cellsWide: 20,
      cellsHigh: 10,
    });
  });

  it('rejects values outside the supported range', () => {
    expect(() => validateModel({ cellsWide: 0, cellsHigh: 3 })).toThrow('Bays wide');
    expect(() => validateModel({ cellsWide: 5, cellsHigh: 11 })).toThrow('Bays high');
    expect(() => validateModel({ cellsWide: 2.5, cellsHigh: 3 })).toThrow('whole number');
  });

  it('validates depth for each multi-pair layout', () => {
    expect(validateModel({ cellsWide: 5, cellsHigh: 3, layout: 'double', depth: 5 })).toMatchObject(
      { layout: 'double', depth: 5 },
    );
    expect(() => validateModel({ cellsWide: 5, cellsHigh: 3, layout: 'double', depth: 6 })).toThrow(
      'Depth',
    );
    expect(
      validateModel({ cellsWide: 5, cellsHigh: 3, layout: 'quadrangle', depth: 20 }),
    ).toMatchObject({ depth: 20 });
    expect(() =>
      validateModel({ cellsWide: 5, cellsHigh: 3, layout: 'quadrangle', depth: 0 }),
    ).toThrow('Depth');
    expect(() => validateModel({ cellsWide: 5, cellsHigh: 3, layout: 'single', depth: 1 })).toThrow(
      'Depth',
    );
  });

  it('preserves flat and gable roofs in every layout', () => {
    for (const roof of ['flat', 'gable'] as const) {
      for (const [layout, depth] of [
        ['single', 0],
        ['double', 0],
        ['double', 1],
        ['quadrangle', 1],
      ] as const) {
        expect(validateModel({ cellsWide: 2, cellsHigh: 1, layout, depth, roof }).roof).toBe(roof);
      }
    }
  });
});

describe('building placement', () => {
  it('moves each courtyard pair one metre beyond the adjacent pair ends', () => {
    const placements = pairPlacements({
      cellsWide: 8,
      cellsHigh: 3,
      layout: 'quadrangle',
      depth: 4,
    });
    expect(placements.map((placement) => placement.cellsWide)).toEqual([8, 4, 8, 4]);
    const x = (8 * 2.798 + 7.818) / 2 + 1;
    const y = (4 * 2.798 + 7.818) / 2 + 1;
    expect(placements.map((p) => [p.x, p.y])).toEqual([
      [0, -y],
      [x, 0],
      [0, y],
      [-x, 0],
    ]);
  });
});
