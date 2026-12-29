import { expect, it } from 'vitest';
import * as THREE from 'three';
import { DEFAULT_MODEL, POD_PRESETS, geometryForModel } from '../src/model/model';
import { pairPlacements } from '../src/model/placement';
import { DEFAULT_VIEW, positionBob } from '../src/scene/bob';
import { FINISHED_FLOOR_Z } from '../src/scene/datum';

it('keeps Bob at floor height and facing Reset View beside the first bay', () => {
  const bob = new THREE.Group();
  for (const layout of ['single', 'double', 'quadrangle'] as const) {
    for (const { dimensions: pod } of POD_PRESETS) {
      const model = {
        ...DEFAULT_MODEL,
        layout,
        pod,
        cellsWide: 5,
        depth: layout === 'single' ? 0 : 2,
      };
      positionBob(bob, model);
      const first = pairPlacements(model)[0]!;
      const { accommodationCell, interFrameGap, serviceCell } = geometryForModel(model);
      const edge = first.x - (first.cellsWide * accommodationCell.width) / 2;
      const front = first.y - (accommodationCell.depth + interFrameGap + serviceCell.depth) / 2;
      expect(bob.position.x - edge).toBeCloseTo(-0.75);
      expect(front - bob.position.y).toBeCloseTo(0.5);
      expect(bob.position.z).toBe(FINISHED_FLOOR_Z);
      expect(bob.scale.toArray()).toEqual([1, 1, 1]);
      expect(
        bob.getWorldDirection(new THREE.Vector3()).dot(DEFAULT_VIEW.clone().setZ(0).normalize()),
      ).toBeCloseTo(1);
    }
  }
});
