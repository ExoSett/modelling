import { expect, it } from 'vitest';
import { DEFAULT_MODEL, LIMITS, POD_PRESETS } from '../src/model/model';
import { createSketchXml } from '../src/model/xml';
import { readPair } from '../../tools/ifc-export/src/xml';

const camera = { position: { x: 14, y: -20, z: 12 }, target: { x: 0, y: 0, z: 5 } };

it('exports every single-pair grid with distinct tags and no repeated solids', () => {
  for (let cellsWide = 1; cellsWide <= LIMITS.maxWide; cellsWide++) {
    for (let cellsHigh = 1; cellsHigh <= LIMITS.maxHigh; cellsHigh++) {
      const xml = createSketchXml({ ...DEFAULT_MODEL, cellsWide, cellsHigh }, camera);
      const { levels, couplings } = readPair(xml);
      expect(levels).toHaveLength(cellsHigh);
      const codes = new Set<string>();
      const solids = new Set<string>();
      for (const level of levels)
        for (const [code, x, y, z, w, d, h] of level.members) {
          codes.add(code);
          solids.add([x, y, z + level.elevation, w, d, h].map((v) => v.toFixed(6)).join(','));
        }
      const columns = 4 * (cellsWide + 1) * cellsHigh;
      const planes = (cellsHigh + 1) * (11 * cellsWide + 7);
      expect(couplings?.size).toBe((cellsWide + 1) * (cellsHigh + 1));
      for (const [marker, [a, s]] of couplings!) {
        if (!codes.has(marker) || !codes.has(a) || !codes.has(s)) throw Error(marker);
      }
      expect(codes.size).toBe(columns + planes);
      expect(solids.size).toBe(codes.size);
    }
  }
}, 20000);

it('withdraws every reference size from the first bay, including custom dimensions', () => {
  for (const { dimensions } of [
    ...POD_PRESETS,
    { dimensions: { width: 3.27, depth: 8.1, height: 3.12 } },
  ]) {
    const xml = createSketchXml({ ...DEFAULT_MODEL, cellsWide: 3, pod: dimensions }, camera);
    const { pod } = readPair(xml);
    expect(pod).toMatchObject({ ...dimensions, z: 0.155, rotated: false });
    expect(pod!.x).toBeCloseTo(-(dimensions.width + 0.36), 8);
    expect(pod!.y).toBeCloseTo(-dimensions.depth - 1.45, 8);
  }
});

it('reads reference units and preserves frame-only XML without inventing a type', () => {
  const xml = createSketchXml({ ...DEFAULT_MODEL, pod: POD_PRESETS[1].dimensions }, camera);
  const mm = xml.replace(
    'depth="6" width="3" height="3" unit="m"',
    'depth="6000" width="3000" height="3000" unit="mm"',
  );
  expect(mm).not.toBe(xml);
  expect(readPair(mm)).toEqual(readPair(xml));
  expect(() => readPair(mm.replace('depth="6000"', 'depth="-1"'))).toThrow();
  const legacy = readPair(xml.replace(/<moduleTypes>[\s\S]*?<\/moduleTypes>/, ''));
  expect(legacy.pod).toBeUndefined();
  expect(legacy.levels).toEqual(readPair(xml).levels);
});
