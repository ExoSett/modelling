import * as THREE from 'three';
import { geometryForModel, type SketchModel } from '../model/model';
import { buildFramePair, disposeFramePair } from './frame-pair';
import { buildRoof, type RoofFootprint } from './roofs';

import { pairPlacements } from '../model/placement';
export { pairPlacements } from '../model/placement';

export function buildingFootprint(model: SketchModel): RoofFootprint {
  const depth =
    geometryForModel(model).accommodationCell.depth +
    geometryForModel(model).interFrameGap +
    geometryForModel(model).serviceCell.depth;
  const bounds = new THREE.Box2();
  for (const placement of pairPlacements(model)) {
    const width = placement.cellsWide * geometryForModel(model).accommodationCell.width;
    const angle = THREE.MathUtils.degToRad(placement.rotation);
    for (const x of [-width / 2, width / 2]) {
      for (const y of [-depth / 2, depth / 2]) {
        bounds.expandByPoint(
          new THREE.Vector2(
            placement.x + x * Math.cos(angle) - y * Math.sin(angle),
            placement.y + x * Math.sin(angle) + y * Math.cos(angle),
          ),
        );
      }
    }
  }
  const size = bounds.getSize(new THREE.Vector2());
  const centre = bounds.getCenter(new THREE.Vector2());
  return { width: size.x, depth: size.y, centreX: centre.x, centreY: centre.y };
}

export function buildBuilding(model: SketchModel): THREE.Group {
  const building = new THREE.Group();
  building.name = 'building';
  for (const [index, placement] of pairPlacements(model).entries()) {
    const instance = new THREE.Group();
    instance.name = `frame-pair-${index + 1}`;
    const pair = buildFramePair(model, placement.includeService, placement.cellsWide);
    instance.position.set(placement.x, placement.y, 0);
    instance.rotation.z = THREE.MathUtils.degToRad(placement.rotation);
    instance.add(pair);
    building.add(instance);
  }
  building.add(buildRoof(model, buildingFootprint(model)));
  return building;
}

export function disposeBuilding(group: THREE.Group): void {
  disposeFramePair(group);
}
