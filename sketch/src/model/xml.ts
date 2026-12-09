import {
  geometryForModel,
  validateServiceDepth,
  podForModel,
  podPresetIndex,
  validatePod,
  type PodDimensions,
  FORMAT_VERSION,
  isFacadeStyleId,
  isBuildingLayout,
  isRoofType,
  normalizedRoofType,
  LIMITS,
  MODEL_NAMESPACE,
  SKETCH_NAMESPACE,
  type CameraState,
  type SketchModel,
  validateCellCount,
} from './model';
import { pairPlacements } from './placement';

const COMPLEX_WARNING =
  'This specification is too complex for Sketch. Some detail has been omitted.';

function dimensionsFromXml(element: Element): PodDimensions {
  const scale = { m: 1, cm: 0.01, mm: 0.001 }[element.getAttribute('unit') ?? ''];
  if (!scale) throw new Error('Unsupported dimension unit.');
  const read = (axis: string) => Number((requiredNumber(element, axis) * scale).toFixed(12));
  return { width: read('width'), depth: read('depth'), height: read('height') };
}

const XMLNS_NAMESPACE = 'http://www.w3.org/2000/xmlns/';

function requiredElement(parent: Document | Element, namespace: string, name: string): Element {
  const element = parent.getElementsByTagNameNS(namespace, name)[0];
  if (!element) throw new Error(`The XML is missing the required ${name} element.`);
  return element;
}

function requiredNumber(element: Element, attribute: string): number {
  const text = element.getAttribute(attribute);
  const value = text === null ? Number.NaN : Number(text);
  if (!Number.isFinite(value))
    throw new Error(`${element.localName}.${attribute} must be a number.`);
  return value;
}

function addDimensions(
  document: Document,
  parent: Element,
  dimensions: { width: number; height: number; depth: number },
): void {
  const element = document.createElementNS(MODEL_NAMESPACE, 'cellDimensions');
  element.setAttribute('width', String(dimensions.width));
  element.setAttribute('height', String(dimensions.height));
  element.setAttribute('depth', String(dimensions.depth));
  element.setAttribute('unit', 'm');
  parent.append(element);
}

function cameraFromXml(document: Document): CameraState | undefined {
  const camera = document.getElementsByTagNameNS(SKETCH_NAMESPACE, 'camera')[0];
  if (!camera) return undefined;

  return {
    position: {
      x: requiredNumber(camera, 'positionX'),
      y: requiredNumber(camera, 'positionY'),
      z: requiredNumber(camera, 'positionZ'),
    },
    target: {
      x: requiredNumber(camera, 'targetX'),
      y: requiredNumber(camera, 'targetY'),
      z: requiredNumber(camera, 'targetZ'),
    },
  };
}

function facadeFromXml(document: Document): SketchModel['facade'] {
  const facade = document.getElementsByTagNameNS(SKETCH_NAMESPACE, 'facade')[0];
  if (!facade) return undefined;

  const styleId = facade.getAttribute('styleRef');
  if (!styleId || !isFacadeStyleId(styleId)) {
    throw new Error('The Sketch facade style is missing or unsupported.');
  }
  return { styleId };
}

function layoutFromXml(document: Document): Pick<SketchModel, 'layout' | 'depth'> {
  const layout = document.getElementsByTagNameNS(SKETCH_NAMESPACE, 'layout')[0];
  if (!layout) return { layout: 'single', depth: 0 };
  const type = layout.getAttribute('type');
  if (!type || !isBuildingLayout(type))
    throw new Error('The Sketch building layout is unsupported.');
  const minimum = type === 'quadrangle' ? LIMITS.minQuadrangleDepth : LIMITS.minDoubleDepth;
  const maximum =
    type === 'single' ? 0 : type === 'quadrangle' ? LIMITS.maxWide : LIMITS.maxDoubleDepth;
  const depth = validateCellCount(requiredNumber(layout, 'depth'), minimum, maximum, 'Depth');
  return { layout: type, depth };
}

function roofFromXml(
  document: Document,
  model: Pick<SketchModel, 'layout' | 'depth'>,
): SketchModel['roof'] {
  const roof = document.getElementsByTagNameNS(SKETCH_NAMESPACE, 'roof')[0];
  if (!roof) return normalizedRoofType(model);
  const type = roof.getAttribute('type');
  if (!type || !isRoofType(type)) throw new Error('The Sketch roof type is unsupported.');
  const normalized = normalizedRoofType({ ...model, roof: type });
  if (normalized !== type) throw new Error('The Sketch roof type is not valid for this layout.');
  return type;
}

export function parseSketchXml(
  xml: string,
  warn: (message: string) => void = () => {},
): SketchModel {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  const parserError = document.getElementsByTagName('parsererror')[0];
  if (parserError) throw new Error('The selected file is not well-formed XML.');

  const root = document.documentElement;
  if (root.namespaceURI !== MODEL_NAMESPACE || root.localName !== 'exosettModel') {
    throw new Error(`Sketch requires the ExoSett model namespace ${MODEL_NAMESPACE}.`);
  }
  if (root.getAttribute('formatVersion') !== FORMAT_VERSION) {
    throw new Error(`Sketch supports XML format version ${FORMAT_VERSION}.`);
  }

  const framePairs = document.getElementsByTagNameNS(MODEL_NAMESPACE, 'framePair');
  const layout = layoutFromXml(document);
  const expectedPairs = layout.layout === 'single' ? 1 : layout.layout === 'double' ? 2 : 4;
  if (framePairs.length !== expectedPairs)
    throw new Error(`The ${layout.layout} layout requires ${expectedPairs} frame pair(s).`);

  const grid = requiredElement(framePairs[0]!, MODEL_NAMESPACE, 'grid');
  const depth = requiredNumber(grid, 'depthCells');
  if (depth !== 1) throw new Error('This version of Sketch supports a frame depth of one bay.');

  const cellsWide = validateCellCount(
    requiredNumber(grid, 'widthCells'),
    LIMITS.minWide,
    LIMITS.maxWide,
    'Bays wide',
  );
  const cellsHigh = validateCellCount(
    requiredNumber(grid, 'heightCells'),
    LIMITS.minHigh,
    LIMITS.maxHigh,
    'Bays high',
  );
  for (const [index, framePair] of Array.from(framePairs).entries()) {
    const pairGrid = requiredElement(framePair, MODEL_NAMESPACE, 'grid');
    const expectedWidth =
      layout.layout === 'quadrangle' && index % 2 === 1 ? layout.depth : cellsWide;
    if (
      requiredNumber(pairGrid, 'widthCells') !== expectedWidth ||
      requiredNumber(pairGrid, 'heightCells') !== cellsHigh ||
      requiredNumber(pairGrid, 'depthCells') !== 1
    ) {
      throw new Error('The Sketch frame-pair grid dimensions do not match the layout.');
    }
  }

  const types = document.getElementsByTagNameNS(MODEL_NAMESPACE, 'accommodationModuleType');
  let pod: PodDimensions | undefined;
  if (types.length) {
    try {
      const dimensions = requiredElement(types[0]!, MODEL_NAMESPACE, 'dimensions');
      pod = validatePod(dimensionsFromXml(dimensions));
      if (podPresetIndex(pod) === 0) pod = undefined;
    } catch {
      warn('Pod dimensions are invalid. Using the ISO default.');
    }
  }
  if (
    types.length > 1 ||
    document.getElementsByTagNameNS(MODEL_NAMESPACE, 'modulePlacement').length
  ) {
    warn(COMPLEX_WARNING);
  }
  let serviceDepth: number | undefined;
  try {
    const dimensions = requiredElement(
      requiredElement(framePairs[0]!, MODEL_NAMESPACE, 'serviceFrame'),
      MODEL_NAMESPACE,
      'cellDimensions',
    );
    serviceDepth = validateServiceDepth(dimensionsFromXml(dimensions).depth);
    if (serviceDepth === 1.6) serviceDepth = undefined;
  } catch {
    warn('Service frame depth is invalid. Using 1.6 m.');
  }
  const facade = facadeFromXml(document);
  const roof = roofFromXml(document, layout);
  const result: SketchModel = {
    cellsWide,
    cellsHigh,
    ...(pod ? { pod } : {}),
    ...(serviceDepth !== undefined ? { serviceDepth } : {}),
    ...layout,
    ...(facade ? { facade } : {}),
    roof,
    camera: cameraFromXml(document),
  };
  const geometry = geometryForModel(result);
  const expected = documentForModel(
    result,
    result.camera ?? { position: { x: 0, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } },
  );
  const expectedPairsXml = expected.getElementsByTagNameNS(MODEL_NAMESPACE, 'framePair');
  for (const [index, pair] of Array.from(framePairs).entries()) {
    for (const [name, dimensions] of [
      ['accommodationFrame', geometry.accommodationCell],
      ['serviceFrame', geometry.serviceCell],
    ] as const) {
      try {
        const actual = dimensionsFromXml(
          requiredElement(
            requiredElement(pair, MODEL_NAMESPACE, name),
            MODEL_NAMESPACE,
            'cellDimensions',
          ),
        );
        if (
          (['width', 'depth', 'height'] as const).some(
            (axis) => Math.abs(actual[axis] - dimensions[axis]) > 1e-9,
          )
        )
          warn(COMPLEX_WARNING);
      } catch (error) {
        if (name !== 'serviceFrame') throw error;
        warn(COMPLEX_WARNING);
      }
    }
    const actual = requiredElement(pair, MODEL_NAMESPACE, 'placement');
    const wanted = requiredElement(expectedPairsXml[index]!, MODEL_NAMESPACE, 'placement');
    const scale = { m: 1, cm: 0.01, mm: 0.001 }[actual.getAttribute('unit') ?? ''];
    if (
      !scale ||
      ['x', 'y', 'z', 'rotation'].some(
        (axis) =>
          Math.abs(
            requiredNumber(actual, axis) * (axis === 'rotation' ? 1 : scale) -
              requiredNumber(wanted, axis),
          ) > 1e-6,
      )
    )
      warn(COMPLEX_WARNING);
  }
  return result;
}

export function createSketchXml(model: SketchModel, camera: CameraState): string {
  const document = documentForModel(model, camera);
  const serialized = new XMLSerializer().serializeToString(document);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${formatXml(serialized)}\n`;
}

function formatXml(xml: string): string {
  const lines = xml.replace(/></g, '>\n<').split('\n');
  const formatted: string[] = [];
  let depth = 0;

  for (const line of lines) {
    if (line.startsWith('</')) depth -= 1;
    formatted.push(`${'  '.repeat(depth)}${line}`);
    if (
      line.startsWith('<') &&
      !line.startsWith('</') &&
      !line.startsWith('<?') &&
      !line.endsWith('/>') &&
      !line.includes('</')
    ) {
      depth += 1;
    }
  }

  return formatted.join('\n');
}

function documentForModel(model: SketchModel, camera: CameraState): XMLDocument {
  const layoutType = model.layout ?? 'single';
  const depth = model.depth ?? (layoutType === 'quadrangle' ? 1 : 0);
  const normalizedModel = { ...model, layout: layoutType, depth };
  const roofType = normalizedRoofType(normalizedModel);
  const document = documentImplementation();
  const root = document.documentElement;
  root.setAttributeNS(XMLNS_NAMESPACE, 'xmlns:sketch', SKETCH_NAMESPACE);
  root.setAttribute('formatVersion', FORMAT_VERSION);

  const metadata = document.createElementNS(MODEL_NAMESPACE, 'metadata');
  const title = document.createElementNS(MODEL_NAMESPACE, 'title');
  const pairCount = layoutType === 'single' ? 1 : layoutType === 'double' ? 2 : 4;
  title.textContent = `${model.cellsWide} × ${model.cellsHigh} ExoSett Sketch building (${pairCount} frame pair${pairCount === 1 ? '' : 's'})`;
  metadata.append(title);
  root.append(metadata);

  const framePairs = document.createElementNS(MODEL_NAMESPACE, 'framePairs');
  const pairPhysicalDepth =
    geometryForModel(model).accommodationCell.depth +
    geometryForModel(model).interFrameGap +
    geometryForModel(model).serviceCell.depth;
  for (const [index, pairPlacement] of pairPlacements(normalizedModel).entries()) {
    const framePair = document.createElementNS(MODEL_NAMESPACE, 'framePair');
    framePair.setAttribute('id', `frame-pair-${index + 1}`);
    const placement = document.createElementNS(MODEL_NAMESPACE, 'placement');
    const angle = (pairPlacement.rotation * Math.PI) / 180;
    const localX = -(pairPlacement.cellsWide * geometryForModel(model).accommodationCell.width) / 2;
    const localY = -pairPhysicalDepth / 2;
    const x = pairPlacement.x + localX * Math.cos(angle) - localY * Math.sin(angle);
    const y = pairPlacement.y + localX * Math.sin(angle) + localY * Math.cos(angle);
    for (const [name, value] of Object.entries({ x, y, z: 0, rotation: pairPlacement.rotation })) {
      placement.setAttribute(name, String(Number(value.toFixed(6))));
    }
    placement.setAttribute('unit', 'm');
    const grid = document.createElementNS(MODEL_NAMESPACE, 'grid');
    grid.setAttribute('widthCells', String(pairPlacement.cellsWide));
    grid.setAttribute('heightCells', String(model.cellsHigh));
    grid.setAttribute('depthCells', '1');
    const accommodation = document.createElementNS(MODEL_NAMESPACE, 'accommodationFrame');
    accommodation.setAttribute('id', `accommodation-frame-${index + 1}`);
    addDimensions(document, accommodation, geometryForModel(model).accommodationCell);
    const service = document.createElementNS(MODEL_NAMESPACE, 'serviceFrame');
    service.setAttribute('id', `service-frame-${index + 1}`);
    addDimensions(document, service, geometryForModel(model).serviceCell);
    framePair.append(placement, grid, accommodation, service);
    framePairs.append(framePair);
  }
  root.append(framePairs);

  const moduleTypes = document.createElementNS(MODEL_NAMESPACE, 'moduleTypes');
  const moduleType = document.createElementNS(MODEL_NAMESPACE, 'accommodationModuleType');
  moduleType.setAttribute('id', 'pod');
  moduleType.setAttribute('name', 'Accommodation pod envelope');
  const description = document.createElementNS(MODEL_NAMESPACE, 'description');
  description.textContent = 'Sketch reference pod envelope; no pods are placed in this model.';
  const dimensions = document.createElementNS(MODEL_NAMESPACE, 'dimensions');
  for (const [name, value] of Object.entries(podForModel(model))) {
    dimensions.setAttribute(name, String(value));
  }
  dimensions.setAttribute('unit', 'm');
  moduleType.append(description, dimensions);
  moduleTypes.append(moduleType);
  root.append(moduleTypes);

  const applications = document.createElementNS(MODEL_NAMESPACE, 'applications');
  const sketchState = document.createElementNS(SKETCH_NAMESPACE, 'sketch:state');
  sketchState.setAttribute('version', FORMAT_VERSION);
  const cameraElement = document.createElementNS(SKETCH_NAMESPACE, 'sketch:camera');
  const attributes = {
    positionX: camera.position.x,
    positionY: camera.position.y,
    positionZ: camera.position.z,
    targetX: camera.target.x,
    targetY: camera.target.y,
    targetZ: camera.target.z,
  };
  for (const [name, value] of Object.entries(attributes)) {
    cameraElement.setAttribute(name, String(Number(value.toFixed(6))));
  }
  sketchState.append(cameraElement);
  const layout = document.createElementNS(SKETCH_NAMESPACE, 'sketch:layout');
  layout.setAttribute('type', layoutType);
  layout.setAttribute('depth', String(depth));
  sketchState.append(layout);
  const roof = document.createElementNS(SKETCH_NAMESPACE, 'sketch:roof');
  roof.setAttribute('type', roofType);
  sketchState.append(roof);
  if (model.facade) {
    const facade = document.createElementNS(SKETCH_NAMESPACE, 'sketch:facade');
    facade.setAttribute('styleRef', model.facade.styleId);
    sketchState.append(facade);
  }
  applications.append(sketchState);
  root.append(applications);

  return document;
}

function documentImplementation(): XMLDocument {
  return document.implementation.createDocument(MODEL_NAMESPACE, 'exosettModel', null);
}
