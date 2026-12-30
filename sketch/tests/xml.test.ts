import { describe, expect, it } from 'vitest';
import {
  FORMAT_VERSION,
  MODEL_NAMESPACE,
  SKETCH_NAMESPACE,
  type CameraState,
} from '../src/model/model';
import { createSketchXml, parseSketchXml } from '../src/model/xml';

const camera: CameraState = {
  position: { x: 14, y: -20, z: 12 },
  target: { x: 0, y: 0, z: 5 },
};

describe('Sketch XML', () => {
  it('round-trips dimensions and camera state', () => {
    const xml = createSketchXml({ cellsWide: 8, cellsHigh: 4 }, camera);
    const parsed = parseSketchXml(xml);

    expect(parsed).toEqual({
      cellsWide: 8,
      cellsHigh: 4,
      layout: 'single',
      depth: 0,
      roof: 'none',
      camera,
    });
    expect(xml).toContain(`xmlns="${MODEL_NAMESPACE}"`);
    expect(xml).toContain(`xmlns:sketch="${SKETCH_NAMESPACE}"`);
    expect(xml).toContain(`formatVersion="${FORMAT_VERSION}"`);
    expect(xml).toContain('name="Accommodation pod envelope"');
    expect(xml).toContain('\n  <metadata>\n');
  });

  it('round-trips the global Sketch facade choice', () => {
    const model = {
      cellsWide: 4,
      cellsHigh: 2,
      facade: { styleId: 'stone-bars' as const },
    };
    const xml = createSketchXml(model, camera);

    expect(parseSketchXml(xml)).toEqual({
      ...model,
      layout: 'single',
      depth: 0,
      roof: 'none',
      camera,
    });
    expect(xml).toContain('<sketch:facade styleRef="stone-bars"/>');
  });

  it('round-trips facing and quadrangle building layouts', () => {
    const facing = { cellsWide: 6, cellsHigh: 3, layout: 'double' as const, depth: 2 };
    const facingXml = createSketchXml(facing, camera);
    expect(parseSketchXml(facingXml)).toEqual({ ...facing, roof: 'none', camera });
    expect(facingXml.match(/<framePair /g)).toHaveLength(2);
    expect(facingXml).toContain('<sketch:layout type="double" depth="2"/>');
    expect(facingXml).toContain('<sketch:roof type="none"/>');

    const quadrangle = {
      cellsWide: 6,
      cellsHigh: 3,
      layout: 'quadrangle' as const,
      depth: 4,
    };
    const quadrangleXml = createSketchXml(quadrangle, camera);
    expect(parseSketchXml(quadrangleXml)).toEqual({ ...quadrangle, roof: 'none', camera });
    expect(quadrangleXml.match(/<framePair /g)).toHaveLength(4);
    expect(quadrangleXml).toContain('rotation="270"');
    expect(quadrangleXml).toContain('<placement x="-8.394" y="-14.414"');
    expect(quadrangleXml.match(/widthCells="4"/g)).toHaveLength(2);
  });

  it('round-trips shared and separate roofs and rejects unknown types', () => {
    for (const [layout, depth, roof] of [
      ['double', 0, 'gable'],
      ['double', 1, 'gable'],
      ['quadrangle', 3, 'flat'],
    ] as const) {
      const xml = createSketchXml({ cellsWide: 5, cellsHigh: 3, layout, depth, roof }, camera);
      expect(parseSketchXml(xml)).toMatchObject({ layout, depth, roof });
      expect(() =>
        parseSketchXml(xml.replace(`<sketch:roof type="${roof}"`, '<sketch:roof type="unknown"')),
      ).toThrow('roof type is unsupported');
    }
  });

  it('rejects an unsupported Sketch facade style', () => {
    const xml = createSketchXml(
      { cellsWide: 4, cellsHigh: 2, facade: { styleId: 'brick-window' } },
      camera,
    ).replace('styleRef="brick-window"', 'styleRef="unknown"');

    expect(() => parseSketchXml(xml)).toThrow('facade style');
  });

  it('rejects unsupported model shapes', () => {
    const xml = createSketchXml({ cellsWide: 5, cellsHigh: 3 }, camera);
    expect(() => parseSketchXml(xml.replace('depthCells="1"', 'depthCells="2"'))).toThrow(
      'depth of one bay',
    );
    expect(() => parseSketchXml(xml.replace('widthCells="5"', 'widthCells="21"'))).toThrow(
      'Bays wide',
    );
    expect(() =>
      parseSketchXml(xml.replace('formatVersion="1.0.0"', 'formatVersion="2.0.0"')),
    ).toThrow('format version');
  });
});
