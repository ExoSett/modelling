import type { SamplePod } from './pod';

// Fixed demonstration geometry in metres. Coordinates are lower corners
// relative to the storey. Beam ends meet without overlapping at the corners.
const levels = [
  { id: 'G', name: 'Ground floor', elevation: 0 },
  { id: 'F', name: 'First floor', elevation: 3 },
];
const members = [
  ['C1', 0, 0, 0, 0.2, 0.2, 2.7],
  ['C2', 5.8, 0, 0, 0.2, 0.2, 2.7],
  ['C3', 5.8, 3.8, 0, 0.2, 0.2, 2.7],
  ['C4', 0, 3.8, 0, 0.2, 0.2, 2.7],
  ['B1', 0, 0, 2.7, 6, 0.2, 0.3],
  ['B2', 5.8, 0.2, 2.7, 0.2, 3.6, 0.3],
  ['B3', 0, 3.8, 2.7, 6, 0.2, 0.3],
  ['B4', 0, 0.2, 2.7, 0.2, 3.6, 0.3],
] as const;
const filename = 'exosett-demo-frame.ifc';

export type Member = readonly [
  code: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
];
export interface Geometry {
  filename: string;
  pod?: SamplePod;
  levels: Array<{
    id: string;
    name: string;
    elevation: number;
    members: readonly Member[];
  }>;
  // Coupling marker code to facing node codes, in accommodation/service order.
  couplings?: Map<string, readonly [string, string]>;
  pair?: {
    baysWide: number;
    id: string;
    accommodation: string;
    service: string;
    width: number;
    depth: number;
    height: number;
  };
}
export const demo: Geometry = {
  filename,
  levels: levels.map((level) => ({ ...level, members })),
};
