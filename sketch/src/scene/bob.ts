import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { geometryForModel, type SketchModel } from '../model/model';
import { pairPlacements } from '../model/placement';
import { FINISHED_FLOOR_Z } from './datum';

export const DEFAULT_VIEW = new THREE.Vector3(1, -1.25, 0.85).normalize();

export function positionBob(group: THREE.Group, model: SketchModel) {
  const front = pairPlacements(model)[0]!;
  const { accommodationCell, interFrameGap, serviceCell } = geometryForModel(model);
  const depth = accommodationCell.depth + interFrameGap + serviceCell.depth;
  // The withdrawn pod hides Bob until the viewer orbits or inserts it.
  group.position.set(
    front.x - (front.cellsWide * accommodationCell.width) / 2 - 0.75,
    front.y - depth / 2 - 0.5,
    FINISHED_FLOOR_Z,
  );
  // GLB is Y-up and faces +Z. Sketch is Z-up. Face the reset view throughout orbit.
  group.rotation.set(Math.PI / 2, 0, Math.atan2(DEFAULT_VIEW.x, -DEFAULT_VIEW.y), 'ZXY');
}

export async function loadBob() {
  // Vite copies public files to the bundle root, installed under assets on the website.
  const url = import.meta.env.MODE === 'embed' ? './assets/bob.glb' : './bob.glb';
  const { scene } = await new GLTFLoader().loadAsync(url);
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) object.castShadow = true;
  });
  return scene;
}
