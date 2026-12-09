import { expect, it } from 'vitest';
import * as THREE from 'three';
import {
  DEFAULT_MODEL,
  POD_PRESETS,
  geometryForModel,
  validateServiceDepth,
} from '../src/model/model';
import { modelFromUrl, urlForModel } from '../src/model/url';
import { createSketchXml, parseSketchXml } from '../src/model/xml';
import { buildBuilding, buildingFootprint, disposeBuilding } from '../src/scene/building';
const camera = { position: { x: 14, y: -20, z: 12 }, target: { x: 0, y: 0, z: 5 } };
it('keeps service depth independent of every pod and layout, including the shared frame', () => {
  for (const pod of POD_PRESETS.map((preset) => preset.dimensions)) {
    for (const layout of ['single', 'double', 'quadrangle'] as const) {
      for (const depth of layout === 'single' ? [0] : layout === 'double' ? [0, 2] : [2]) {
        for (const serviceDepth of [1.5, 1.6, 2.375, 5]) {
          const model = {
            ...DEFAULT_MODEL,
            cellsWide: 2,
            cellsHigh: 2,
            pod,
            layout,
            depth,
            serviceDepth,
          };
          const geometry = geometryForModel(model);
          expect(geometry.accommodationCell).toEqual(geometryForModel({ pod }).accommodationCell);
          expect(geometry.serviceCell).toEqual({
            ...geometry.accommodationCell,
            depth: serviceDepth,
          });
          const warnings: string[] = [];
          const loaded = parseSketchXml(createSketchXml(model, camera), (message) =>
            warnings.push(message),
          );
          expect(geometryForModel(loaded)).toEqual(geometry);
          expect(warnings).toEqual([]);
          expect(
            geometryForModel(modelFromUrl(urlForModel(new URL('https://example.com'), model))),
          ).toEqual(geometry);
          const building = buildBuilding(model);
          const services: THREE.Object3D[] = [];
          building.traverse((object) => {
            if (object.name === 'service-frame') services.push(object);
          });
          expect(services).toHaveLength(
            layout === 'single' || (layout === 'double' && depth === 0)
              ? 1
              : layout === 'double'
                ? 2
                : 4,
          );
          for (const service of services) {
            // Measure the unrotated frame locally: beam end planes plus the column profile.
            const local = service.clone();
            expect(
              new THREE.Box3().setFromObject(local).getSize(new THREE.Vector3()).y,
            ).toBeCloseTo(serviceDepth + 0.132);
          }
          expect(buildingFootprint(model).depth).toBeGreaterThan(0);
          disposeBuilding(building);
        }
      }
    }
  }
});
it('keeps old links at 1.6 and falls back only the invalid service value', () => {
  const base = new URL(
    'https://example.com/?layout=2&h=2&w=3&d=0&roof=none&accommodation_facade=none',
  );
  expect(geometryForModel(modelFromUrl(base)).serviceCell.depth).toBe(1.6);
  for (const value of ['', 'NaN', 'Infinity', '1.49', '5.01', 'oops']) {
    const url = new URL(base);
    url.searchParams.set('service_depth', value);
    const warnings: string[] = [];
    const model = modelFromUrl(url, (message) => warnings.push(message));
    expect(model.cellsWide).toBe(3);
    expect(geometryForModel(model).serviceCell.depth).toBe(1.6);
    expect(warnings).toEqual(['Service frame depth is invalid. Using 1.6 m.']);
  }
  base.searchParams.append('service_depth', '2');
  base.searchParams.append('service_depth', '3');
  const warnings: string[] = [];
  modelFromUrl(base, (message) => warnings.push(message));
  expect(warnings).toHaveLength(1);
  expect(() => validateServiceDepth(Infinity)).toThrow();
});
it('imports XML units and warns on invalid and mixed depths', () => {
  const xml = createSketchXml({ ...DEFAULT_MODEL, layout: 'double', serviceDepth: 2.375 }, camera);
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  const cells = document.getElementsByTagName('serviceFrame');
  for (const frame of Array.from(cells)) {
    const dims = frame.firstElementChild!;
    for (const axis of ['width', 'height', 'depth'])
      dims.setAttribute(axis, String(Number(dims.getAttribute(axis)) * 1000));
    dims.setAttribute('unit', 'mm');
  }
  const serialize = () => new XMLSerializer().serializeToString(document);
  expect(parseSketchXml(serialize()).serviceDepth).toBe(2.375);
  cells[1]!.firstElementChild!.setAttribute('depth', '4000');
  const warnings: string[] = [];
  expect(parseSketchXml(serialize(), (message) => warnings.push(message)).serviceDepth).toBe(2.375);
  expect(warnings).toContain(
    'This specification is too complex for Sketch. Some detail has been omitted.',
  );
  for (const value of ['NaN', 'Infinity', '6000', '']) {
    cells[0]!.firstElementChild!.setAttribute('depth', value);
    const errors: string[] = [];
    expect(
      geometryForModel(parseSketchXml(serialize(), (message) => errors.push(message))).serviceCell
        .depth,
    ).toBe(1.6);
    expect(errors).toContain('Service frame depth is invalid. Using 1.6 m.');
  }
});
