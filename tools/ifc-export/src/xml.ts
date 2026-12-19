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
  if (
    ['widthCells', 'depthCells', 'heightCells'].some(
      (k) => number(grid, k) !== 1,
    )
  )
    throw Error('This experiment supports one bay wide, high and deep.');
  if (children(root, 'modulePlacements').some((e) => e.children.length))
    throw Error(
      'Placed modules are unsupported in this frame-only experiment.',
    );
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
    const dims = [measure(e, 'width'), measure(e, 'depth'), measure(e, 'height')] as const;
    if (dims.some((v) => v <= node || v > 100))
      throw Error('Bay dimensions must be over 190 mm and at most 100 m.');
    return dims;
  }
  const [width, depth, height] = dimensions(a),
    [sw, sd, sh] = dimensions(s);
  if (sw !== width || sh !== height)
    throw Error('The two bays must have equal widths and heights.');
  const members: Member[] = [];
  const cos = [1, 0, -1, 0][rotation / 90]!,
    sin = [0, 1, 0, -1][rotation / 90]!;
  function add(
    code: string,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
  ) {
    const [dx, dy] = sin ? [d, w] : [w, d];
    members.push([
      code,
      ox + cos * x - sin * y - dx / 2,
      oy + sin * x + cos * y - dy / 2,
      z - h / 2,
      dx,
      dy,
      h,
    ]);
  }
  for (const [role, start, span] of [
    ['A', 0, depth],
    ['S', depth + gap, sd],
  ] as const) {
    for (const i of [0, 1]) {
      for (const j of [0, 1]) {
        const x = i * width,
          y = start + j * span;
        add(role + '-C' + i + j, x, y, height / 2, column, column, height);
        if (role === 'A')
          for (const k of [0, 1])
            add('A-N' + i + j + k, x, y, k * height, node, node, node);
      }
      for (const k of [0, 1]) {
        add(
          role + '-BY' + i + k,
          i * width,
          start + span / 2,
          k * height,
          beam,
          span,
          beam,
        );
        add(
          role + '-BX' + i + k,
          width / 2,
          start + i * span,
          k * height,
          width,
          beam,
          beam,
        );
      }
    }
  }
  return {
    filename: 'exosett-frame-pair.ifc',
    levels: [{ id: 'G', name: 'Bay base', elevation }],
    members,
    pair: {
      id: ids[0],
      accommodation: ids[1],
      service: ids[2],
      width,
      depth: depth + gap + sd,
      height,
    },
  };
}
