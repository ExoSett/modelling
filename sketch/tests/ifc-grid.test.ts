import { expect, it } from 'vitest';
import { DEFAULT_MODEL, LIMITS } from '../src/model/model';
import { createSketchXml } from '../src/model/xml';
import { readPair } from '../../tools/ifc-export/src/xml';

const camera = { position: { x: 14, y: -20, z: 12 }, target: { x: 0, y: 0, z: 5 } };

it('exports every single-pair grid with distinct tags and no repeated solids', () => {
  for (let cellsWide = 1; cellsWide <= LIMITS.maxWide; cellsWide++) {
    for (let cellsHigh = 1; cellsHigh <= LIMITS.maxHigh; cellsHigh++) {
      const xml = createSketchXml({ ...DEFAULT_MODEL, cellsWide, cellsHigh }, camera);
      const { levels } = readPair(xml);
      expect(levels).toHaveLength(cellsHigh);
      const codes = new Set<string>();
      const solids = new Set<string>();
      for (const level of levels)
        for (const [code, x, y, z, w, d, h] of level.members) {
          codes.add(code);
          solids.add([x, y, z + level.elevation, w, d, h].map((v) => v.toFixed(6)).join(','));
        }
      const columns = 4 * (cellsWide + 1) * cellsHigh;
      const planes = (cellsHigh + 1) * (8 * cellsWide + 4);
      expect(codes.size).toBe(columns + planes);
      expect(solids.size).toBe(codes.size);
    }
  }
}, 20000);
