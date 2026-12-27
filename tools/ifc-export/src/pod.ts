// Sketch's illustrative envelope conventions, in metres.
export const nodeHalf = 0.095;
export const shoeThickness = 0.06;
export const podBase = nodeHalf + shoeThickness;
export const cornerSize = 0.14;
export const shellInset = 0.002;
export const withdrawal = (depth: number) => depth + 0.5;

export interface SamplePod {
  width: number;
  depth: number;
  height: number;
  // Site coordinates of the bottom centre, with quarter-turns baked into the extents.
  x: number;
  y: number;
  z: number;
  rotated: boolean;
}

// One product. The inset illustrative shell and eight corner blocks together
// span the exact nominal bounds. The blocks overlap the shell as in Sketch.
export function podBoxes(pod: SamplePod) {
  const { width, depth, height, rotated } = pod;
  const [w, d] = rotated ? [depth, width] : [width, depth];
  const inset = shellInset;
  const boxes = [
    {
      x: 0,
      y: 0,
      z: inset,
      w: w - 2 * inset,
      d: d - 2 * inset,
      h: height - 2 * inset,
    },
  ];
  const c = cornerSize;
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [0, height - c])
        boxes.push({
          x: (x * (w - c)) / 2,
          y: (y * (d - c)) / 2,
          z,
          w: c,
          d: c,
          h: c,
        });
  return boxes;
}
