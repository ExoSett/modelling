import { expect, it } from 'vitest';
import * as THREE from 'three';
import {
  DEFAULT_MODEL,
  DIMENSIONS_METRES,
  POD_PRESETS,
  geometryForModel,
  podPresetIndex,
  validatePod,
} from '../src/model/model';
import { modelFromUrl, urlForModel } from '../src/model/url';
import { createSketchXml, parseSketchXml } from '../src/model/xml';
import { buildExampleModule } from '../src/scene/example-module';
import { buildBuilding, disposeBuilding } from '../src/scene/building';
import { buildFacades } from '../src/scene/facades';
const camera = { position: { x: 14, y: -20, z: 12 }, target: { x: 0, y: 0, z: 5 } };
it('preserves exact legacy geometry', () => {
  expect(geometryForModel({})).toEqual({
    accommodationCell: DIMENSIONS_METRES.accommodationCell,
    serviceCell: DIMENSIONS_METRES.serviceCell,
    interFrameGap: 0.3,
  });
});
for (const preset of [
  ...POD_PRESETS,
  { name: 'Custom', dimensions: { width: 3.27, depth: 8.1, height: 3.12 } },
]) {
  it(`renders and persists ${preset.name} across every layout`, () => {
    const pod = preset.dimensions;
    for (const layout of ['single', 'double', 'quadrangle'] as const) {
      for (const depth of layout === 'single' ? [0] : layout === 'double' ? [0, 2] : [2]) {
        const model = { ...DEFAULT_MODEL, cellsWide: 3, cellsHigh: 2, layout, depth, pod };
        const geometry = geometryForModel(model);
        expect(geometry.accommodationCell.width).toBeCloseTo(pod.width + 0.36);
        expect(geometry.accommodationCell.depth).toBeCloseTo(pod.depth - 0.14);
        expect(geometry.accommodationCell.height).toBeCloseTo(pod.height + 0.591);
        expect(geometry.serviceCell.depth).toBe(1.6);
        const warnings: string[] = [];
        const xml = createSketchXml(model, camera);
        const loaded = parseSketchXml(xml, (message) => warnings.push(message));
        expect(geometryForModel(loaded)).toEqual(geometry);
        expect(warnings).toEqual([]);
        expect(
          geometryForModel(modelFromUrl(urlForModel(new URL('https://example.com'), model))),
        ).toEqual(geometry);
        const building = buildBuilding({ ...model, roof: 'space-frame' });
        const bounds = new THREE.Box3().setFromObject(building);
        expect(bounds.max.z).toBeGreaterThan(2 * geometry.accommodationCell.height);
        disposeBuilding(building);
      }
    }
    const example = buildExampleModule({ pod });
    const bounds = new THREE.Box3().setFromObject(example.module);
    expect(bounds.getSize(new THREE.Vector3()).toArray()).toEqual(
      expect.arrayContaining([
        expect.closeTo(pod.width),
        expect.closeTo(pod.depth),
        expect.closeTo(pod.height),
      ]),
    );
    expect(example.travel).toBe(pod.depth + 0.5);
    const facade = buildFacades({
      cellsWide: 1,
      cellsHigh: 1,
      pod,
      facade: { styleId: 'brick-window' },
    })!;
    expect(new THREE.Box3().setFromObject(facade).max.y).toBeLessThan(bounds.min.y);
    disposeBuilding(facade);
    disposeBuilding(example.group);
  });
}
it('matches numeric values and rejects invalid dimensions without losing the layout', () => {
  expect(podPresetIndex({ depth: 6.0, width: 3.0, height: 3.0 })).toBe(1);
  for (const value of ['Infinity', 'NaN', '0', '13', '', 'oops']) {
    const url = urlForModel(new URL('https://example.com'), { ...DEFAULT_MODEL, cellsWide: 4 });
    url.searchParams.set('pod_length', value);
    const warnings: string[] = [];
    const result = modelFromUrl(url, (message) => warnings.push(message));
    expect(result.cellsWide).toBe(4);
    expect(geometryForModel(result)).toEqual(geometryForModel({}));
    expect(warnings).toHaveLength(1);
  }
  expect(() => validatePod({ width: 2, depth: 6, height: 3 })).toThrow();
});
it('imports millimetres and warns when reducing multiple definitions to the first', () => {
  const xml = createSketchXml({ ...DEFAULT_MODEL, pod: POD_PRESETS[1].dimensions }, camera);
  const mm = xml.replace(
    'depth="6" width="3" height="3" unit="m"',
    'depth="6000" width="3000" height="3000" unit="mm"',
  );
  expect(mm).toContain('unit="mm"');
  expect(geometryForModel(parseSketchXml(mm))).toEqual(
    geometryForModel({ pod: POD_PRESETS[1].dimensions }),
  );
  const extra = xml.replace(
    '</moduleTypes>',
    '<accommodationModuleType id="other"><dimensions width="4" depth="12" height="3.3" unit="m"/></accommodationModuleType></moduleTypes>',
  );
  const warnings: string[] = [];
  expect(parseSketchXml(extra, (message) => warnings.push(message)).pod).toEqual(
    POD_PRESETS[1].dimensions,
  );
  expect(warnings).toContain(
    'This specification is too complex for Sketch. Some detail has been omitted.',
  );
});

for (const roof of ['flat', 'gable', 'space-frame'] as const) {
  it(`places ${roof} roofs across shared and separate pairs`, () => {
    for (const [layout, depth, count] of [
      ['single', 0, 1],
      ['double', 0, 1],
      ['double', 2, 2],
      ['quadrangle', 2, 4],
    ] as const) {
      const model = { ...DEFAULT_MODEL, layout, depth, cellsWide: 4, roof };
      const building = buildBuilding(model);
      const roofs = building.getObjectsByProperty('name', `roof-${roof}`);
      expect(roofs).toHaveLength(roof === 'space-frame' ? 1 : count);
      building.updateMatrixWorld(true);
      const down = new THREE.Raycaster(new THREE.Vector3(0, 0, 100), new THREE.Vector3(0, 0, -1));
      expect(down.intersectObjects(roofs).length > 0).toBe(count === 1 || roof === 'space-frame');
      if (layout === 'quadrangle' && roof !== 'space-frame') {
        const bounds = roofs.map((wing) => new THREE.Box3().setFromObject(wing));
        for (const [index, wing] of roofs.entries()) {
          expect(bounds[index]!.intersectsBox(bounds[(index + 1) % 4]!)).toBe(false);
          const standalone = buildBuilding({
            ...model,
            layout: 'single',
            depth: 0,
            cellsWide: index % 2 ? depth : model.cellsWide,
          });
          const singleRoof = standalone.getObjectByName(`roof-${roof}`)!;
          const panels = (group: THREE.Object3D) =>
            group.children.map(
              (child) => (child as THREE.Mesh<THREE.BoxGeometry>).geometry.parameters,
            );
          expect(panels(wing)).toEqual(panels(singleRoof));
          disposeBuilding(standalone);
        }
      }
      disposeBuilding(building);
    }
  });
}
