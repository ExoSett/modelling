import * as THREE from 'three';
import { geometryForModel, type SketchModel } from '../model/model';
import { buildFacades } from './facades';

// Illustrative member sizes, not structural specifications.
const COLUMN_PROFILE = 0.132;
const BEAM_PROFILE = 0.108;
const NODE_SIZE = 0.19;

const accommodationMaterial = new THREE.MeshStandardMaterial({
  color: 0x3f6f8f,
  roughness: 0.55,
  metalness: 0.18,
});

const serviceMaterial = new THREE.MeshStandardMaterial({
  color: 0xb86b4b,
  roughness: 0.62,
  metalness: 0.12,
});

const nodeMaterial = new THREE.MeshStandardMaterial({
  color: 0x050505,
  roughness: 0.5,
  metalness: 0.25,
});

function member(
  width: number,
  depth: number,
  height: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, depth, height), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function node(x: number, y: number, z: number): THREE.Mesh {
  return member(NODE_SIZE, NODE_SIZE, NODE_SIZE, x, y, z, nodeMaterial);
}

function buildFrame(
  cellsWide: number,
  cellsHigh: number,
  cellWidth: number,
  cellDepth: number,
  cellHeight: number,
  yStart: number,
  material: THREE.Material,
  includeNodes: boolean,
): THREE.Group {
  const frame = new THREE.Group();
  const width = cellsWide * cellWidth;
  const height = cellsHigh * cellHeight;
  const yEnd = yStart + cellDepth;

  for (let xIndex = 0; xIndex <= cellsWide; xIndex += 1) {
    const x = xIndex * cellWidth;
    for (const y of [yStart, yEnd]) {
      frame.add(member(COLUMN_PROFILE, COLUMN_PROFILE, height, x, y, height / 2, material));
    }

    for (let zIndex = 0; zIndex <= cellsHigh; zIndex += 1) {
      const z = zIndex * cellHeight;
      frame.add(
        member(BEAM_PROFILE, cellDepth, BEAM_PROFILE, x, yStart + cellDepth / 2, z, material),
      );
      if (includeNodes) {
        frame.add(node(x, yStart, z), node(x, yEnd, z));
      }
    }
  }

  for (let zIndex = 0; zIndex <= cellsHigh; zIndex += 1) {
    const z = zIndex * cellHeight;
    for (const y of [yStart, yEnd]) {
      frame.add(member(width, BEAM_PROFILE, BEAM_PROFILE, width / 2, y, z, material));
    }
  }

  return frame;
}

export function buildFramePair(
  model: SketchModel,
  includeService = true,
  cellsWide = model.cellsWide,
): THREE.Group {
  const pair = new THREE.Group();
  pair.name = 'frame-pair';

  const accommodation = geometryForModel(model).accommodationCell;
  const service = geometryForModel(model).serviceCell;
  const serviceStart = accommodation.depth + geometryForModel(model).interFrameGap;

  const accommodationFrame = buildFrame(
    cellsWide,
    model.cellsHigh,
    accommodation.width,
    accommodation.depth,
    accommodation.height,
    0,
    accommodationMaterial,
    true,
  );
  accommodationFrame.name = 'accommodation-frame';

  const serviceFrame = buildFrame(
    cellsWide,
    model.cellsHigh,
    service.width,
    service.depth,
    service.height,
    serviceStart,
    serviceMaterial,
    false,
  );
  serviceFrame.name = 'service-frame';

  pair.add(accommodationFrame);
  if (includeService) pair.add(serviceFrame);
  const facades = buildFacades({ ...model, cellsWide });
  if (facades) pair.add(facades);
  pair.position.x = -(cellsWide * accommodation.width) / 2;
  pair.position.y =
    -(accommodation.depth + geometryForModel(model).interFrameGap + service.depth) / 2;
  return pair;
}

export function disposeFramePair(group: THREE.Group): void {
  group.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) object.geometry.dispose();
  });
}
