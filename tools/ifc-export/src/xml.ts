import { podBase, cornerSize, withdrawal, type SamplePod } from './pod';
import type { Geometry, Member } from './frame';

const namespace = 'https://www.exosett.com/xml/model';
const children = (parent: Element, name: string) =>
  Array.from(parent.children).filter(
    (e) => e.namespaceURI === namespace && e.localName === name,
  );
function one(parent: Element, name: string) {
  const matches = children(parent, name);
  if (matches.length !== 1) throw Error('Expected exactly one ' + name + '.');
  return matches[0]!;
}
function number(e: Element, key: string) {
  const text = e.getAttribute(key)?.trim() ?? '';
  if (
    !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text) ||
    !Number.isFinite(Number(text))
  )
    throw Error('Invalid ' + key + ' on ' + e.localName + '.');
  return Number(text);
}
function measure(e: Element, key: string) {
  const scale = new Map([
    ['m', 1],
    ['cm', 0.01],
    ['mm', 0.001],
  ]).get(e.getAttribute('unit') ?? '');
  if (!scale) throw Error('Expected m, cm or mm.');
  return Number((number(e, key) * scale).toFixed(9));
}
function identity(e: Element) {
  const id = e.getAttribute('id') ?? '';
  if (!/^[a-zA-Z_][a-zA-Z0-9._-]{0,99}$/.test(id))
    throw Error('Expected a short ASCII identifier on ' + e.localName + '.');
  return id;
}

// Sketch visual-study assumptions from scene/frame-pair.ts and model/model.ts.
// Dimensions are grid pitches. Members intentionally meet at grid centre lines.
const beam = 0.108,
  column = 0.132,
  node = 0.19,
  gap = 0.3;
export function readPair(xml: string): Geometry {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml))
    throw Error('DTD and entity declarations are unsupported.');
  const root = new DOMParser().parseFromString(
    xml,
    'application/xml',
  ).documentElement;
  if (
    root.namespaceURI !== namespace ||
    root.localName !== 'exosettModel' ||
    root.getAttribute('formatVersion') !== '1.0.0'
  )
    throw Error('Open an ExoSett 1.0.0 XML file saved by Sketch.');
  const pair = one(one(root, 'framePairs'), 'framePair'),
    grid = one(pair, 'grid');
  const wide = number(grid, 'widthCells'),
    high = number(grid, 'heightCells');
  if (
    !Number.isInteger(wide) ||
    wide < 1 ||
    wide > 20 ||
    !Number.isInteger(high) ||
    high < 1 ||
    high > 10 ||
    number(grid, 'depthCells') !== 1
  )
    throw Error('Choose one pair, 1–20 bays wide, 1–10 high and one deep.');
  if (children(root, 'modulePlacements').some((e) => e.children.length))
    throw Error('Placed modules are unsupported in this experiment.');
  const p = one(pair, 'placement'),
    rotation = number(p, 'rotation');
  if (![0, 90, 180, 270].includes(rotation))
    throw Error('Unsupported rotation.');
  const ox = measure(p, 'x'),
    oy = measure(p, 'y'),
    elevation = measure(p, 'z');
  const a = one(pair, 'accommodationFrame'),
    s = one(pair, 'serviceFrame');
  const ids = [identity(pair), identity(a), identity(s)] as const;
  if (new Set(ids).size !== 3)
    throw Error('Frame and pair IDs must be distinct.');
  function dimensions(frame: Element) {
    const e = one(frame, 'cellDimensions');
    const dims = [
      measure(e, 'width'),
      measure(e, 'depth'),
      measure(e, 'height'),
    ] as const;
    if (dims.some((v) => v <= node || v > 100))
      throw Error('Bay dimensions must be over 190 mm and at most 100 m.');
    return dims;
  }
  const [width, depth, height] = dimensions(a),
    [sw, sd, sh] = dimensions(s);
  if (sw !== width || sh !== height)
    throw Error('The two bays must have equal widths and heights.');
  const singleBay = wide === 1 && high === 1;
  const levels = Array.from({ length: high }, (_, k) => ({
    id: k === 0 ? 'G' : 'L' + k,
    name: singleBay ? 'Bay base' : 'Storey ' + (k + 1),
    elevation: elevation + k * height,
    members: [] as Member[],
  }));
  const cos = [1, 0, -1, 0][rotation / 90]!,
    sin = [0, 1, 0, -1][rotation / 90]!;
  // Sketch always supplies one reference type. Older frame-only XML can omit it.
  const types = children(root, 'moduleTypes').flatMap((e) =>
    children(e, 'accommodationModuleType'),
  );
  let pod: SamplePod | undefined;
  if (types.length > 1) throw Error('Expected a single reference pod type.');
  if (types.length) {
    const dims = one(types[0]!, 'dimensions');
    const w = measure(dims, 'width'),
      d = measure(dims, 'depth'),
      h = measure(dims, 'height');
    if ([w, d, h].some((v) => v <= 2 * cornerSize || v > 100))
      throw Error('Invalid reference pod dimensions.');
    const x = width / 2,
      y = depth / 2 - withdrawal(d);
    pod = {
      width: w,
      depth: d,
      height: h,
      x: ox + cos * x - sin * y,
      y: oy + sin * x + cos * y,
      z: elevation + podBase,
      rotated: sin !== 0,
    };
  }
  function add(
    plane: number,
    code: string,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
  ) {
    const [dx, dy] = sin ? [d, w] : [w, d];
    // A shared plane belongs to the storey starting there. The roof plane
    // belongs to the last storey. Z in each product is relative to that storey.
    const owner = Math.min(plane, high - 1);
    levels[owner]!.members.push([
      code,
      ox + cos * x - sin * y - dx / 2,
      oy + sin * x + cos * y - dy / 2,
      z - owner * height - h / 2,
      dx,
      dy,
      h,
    ]);
  }
  for (const [role, start, span] of [
    ['A', 0, depth],
    ['S', depth + gap, sd],
  ] as const) {
    const tag = (kind: string, ...indices: number[]) =>
      role + '-' + kind + indices.join(singleBay ? '' : '-');
    // Visit grid lines, not cells. Each shared part is emitted exactly once.
    for (let i = 0; i <= wide; i++) {
      const x = i * width;
      for (const j of [0, 1]) {
        const y = start + j * span;
        for (let k = 0; k < high; k++) {
          const code = singleBay ? tag('C', i, j) : tag('C', i, j, k);
          add(k, code, x, y, (k + 0.5) * height, column, column, height);
        }
        if (role === 'A')
          for (let k = 0; k <= high; k++)
            add(k, tag('N', i, j, k), x, y, k * height, node, node, node);
      }
      for (let k = 0; k <= high; k++) {
        add(
          k,
          tag('BY', i, k),
          x,
          start + span / 2,
          k * height,
          beam,
          span,
          beam,
        );
        // Keep the original ordering and identifiers for existing 1x1 exports.
        if (i < 2)
          for (let bay = 0; bay < wide; bay++) {
            const code = singleBay ? tag('BX', i, k) : tag('BX', bay, i, k);
            add(
              k,
              code,
              (bay + 0.5) * width,
              start + i * span,
              k * height,
              width,
              beam,
              beam,
            );
          }
      }
    }
  }
  // Append IFC-only symbols after the original members to preserve their slots.
  // Sizes distinguish roles visually. They specify no hardware or load capacity.
  const couplings = new Map<string, readonly [string, string]>();
  const serviceNode = 0.16,
    marker = 0.05;
  for (let i = 0; i <= wide; i++) {
    const x = i * width;
    for (let k = 0; k <= high; k++) {
      const suffix = (face: number) => [i, face, k].join(singleBay ? '' : '-');
      for (const face of [0, 1])
        add(
          k,
          'S-N' + suffix(face),
          x,
          depth + gap + face * sd,
          k * height,
          serviceNode,
          serviceNode,
          serviceNode,
        );
      const key = 'P-K' + i + '-' + k;
      couplings.set(key, ['A-N' + suffix(1), 'S-N' + suffix(0)]);
      add(k, key, x, depth + gap / 2, k * height, marker, gap, marker);
    }
  }
  return {
    pod,
    couplings,
    filename: 'exosett-frame-pair.ifc',
    levels,
    pair: {
      baysWide: wide,
      id: ids[0],
      accommodation: ids[1],
      service: ids[2],
      width: width * wide,
      depth: depth + gap + sd,
      height: height * high,
    },
  };
}
