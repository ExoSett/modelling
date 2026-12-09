export const MODEL_NAMESPACE = 'https://www.exosett.com/xml/model';
export const SKETCH_NAMESPACE = 'https://www.exosett.com/xml/app/sketch';
export const FORMAT_VERSION = '1.0.0';

export const LIMITS = {
  minServiceDepth: 1.5,
  maxServiceDepth: 5,
  minWide: 1,
  maxWide: 20,
  minHigh: 1,
  maxHigh: 10,
  minDoubleDepth: 0,
  maxDoubleDepth: 5,
  minQuadrangleDepth: 1,
} as const;

// Provisional visual-study values carried over from exosett_cad, not engineering requirements.
export const DIMENSIONS_METRES = {
  accommodationCell: { width: 2.798, depth: 5.918, height: 3.487 },
  serviceCell: { width: 2.798, depth: 1.6, height: 3.487 },
  interFrameGap: 0.3,
  module1CCC: { width: 2.438, depth: 6.058, height: 2.896 },
} as const;

export interface PodDimensions {
  width: number;
  depth: number;
  height: number;
}

export const POD_PRESETS = [
  { name: 'ISO 1CCC', dimensions: DIMENSIONS_METRES.module1CCC },
  { name: 'Compact', dimensions: { depth: 6, width: 3, height: 3 } },
  { name: 'General purpose', dimensions: { depth: 9, width: 3.6, height: 3.3 } },
  { name: 'Large', dimensions: { depth: 12, width: 4, height: 3.3 } },
] as const;

export function validatePod(pod: PodDimensions): PodDimensions {
  for (const axis of ['width', 'depth', 'height'] as const) {
    const values = POD_PRESETS.map((preset) => preset.dimensions[axis]);
    if (
      !Number.isFinite(pod[axis]) ||
      pod[axis] < Math.min(...values) ||
      pod[axis] > Math.max(...values)
    ) {
      throw new Error('Pod dimensions are outside the supported range.');
    }
  }
  return { ...pod };
}

export function podPresetIndex(pod: PodDimensions): number {
  return POD_PRESETS.findIndex(
    ({ dimensions }) =>
      dimensions.width === pod.width &&
      dimensions.depth === pod.depth &&
      dimensions.height === pod.height,
  );
}

// Names are UI labels only. Undefined retains the exact legacy geometry.
export function podForModel(model: Pick<SketchModel, 'pod'>): PodDimensions {
  return model.pod ?? DIMENSIONS_METRES.module1CCC;
}

export function geometryForModel(model: Pick<SketchModel, 'pod' | 'serviceDepth'>) {
  const pod = validatePod(podForModel(model));
  const accommodationCell = {
    width: Number((pod.width + 0.36).toFixed(12)),
    depth: Number((pod.depth - 0.14).toFixed(12)),
    height: Number((pod.height + 0.591).toFixed(12)),
  };
  return {
    accommodationCell,
    serviceCell: { ...accommodationCell, depth: serviceDepthForModel(model) },
    interFrameGap: 0.3,
  };
}

export function validateServiceDepth(value: number): number {
  if (!Number.isFinite(value) || value < LIMITS.minServiceDepth || value > LIMITS.maxServiceDepth) {
    throw new Error('Service frame depth must be between 1.5 and 5 m.');
  }
  return value;
}

export function serviceDepthForModel(model: Pick<SketchModel, 'serviceDepth'>): number {
  return validateServiceDepth(model.serviceDepth ?? DIMENSIONS_METRES.serviceCell.depth);
}

export interface Vector3Data {
  x: number;
  y: number;
  z: number;
}

export interface CameraState {
  position: Vector3Data;
  target: Vector3Data;
}

export const FACADE_STYLES = [
  { id: 'brick-window', label: 'Brick with window', form: 'window', surface: 'brick' },
  { id: 'stone-bars', label: 'Stone with barred window', form: 'barred-window', surface: 'stone' },
  { id: 'timber-balcony', label: 'Timber with balcony', form: 'balcony', surface: 'timber' },
] as const;

export type FacadeStyleId = (typeof FACADE_STYLES)[number]['id'];

export interface FacadeState {
  styleId: FacadeStyleId;
}

export interface SketchModel {
  serviceDepth?: number;
  pod?: PodDimensions;
  cellsWide: number;
  cellsHigh: number;
  layout?: BuildingLayout;
  depth?: number;
  facade?: FacadeState;
  roof?: RoofType;
  camera?: CameraState;
}

export const ROOF_TYPES = [
  { id: 'none', label: 'None' },
  { id: 'flat', label: 'Flat' },
  { id: 'gable', label: 'Gable' },
  { id: 'space-frame', label: 'Space frame' },
] as const;

export type RoofType = (typeof ROOF_TYPES)[number]['id'];

export function isRoofType(value: string): value is RoofType {
  return ROOF_TYPES.some((roof) => roof.id === value);
}

export function allowedRoofTypes(model: Pick<SketchModel, 'layout' | 'depth'>): RoofType[] {
  return model.layout === 'quadrangle' || (model.layout === 'double' && (model.depth ?? 0) > 0)
    ? ['none', 'space-frame']
    : ['none', 'flat', 'gable', 'space-frame'];
}

export function normalizedRoofType(
  model: Pick<SketchModel, 'layout' | 'depth' | 'roof'>,
): RoofType {
  const allowed = allowedRoofTypes(model);
  return model.roof && allowed.includes(model.roof) ? model.roof : allowed[0]!;
}

export const BUILDING_LAYOUTS = [
  { id: 'single', label: 'One pair' },
  { id: 'double', label: 'Two pairs' },
  { id: 'quadrangle', label: 'Four pairs' },
] as const;

export type BuildingLayout = (typeof BUILDING_LAYOUTS)[number]['id'];

export function isBuildingLayout(value: string): value is BuildingLayout {
  return BUILDING_LAYOUTS.some((layout) => layout.id === value);
}

export function isFacadeStyleId(value: string): value is FacadeStyleId {
  return FACADE_STYLES.some((style) => style.id === value);
}

export const DEFAULT_MODEL: SketchModel = {
  cellsWide: 1,
  cellsHigh: 1,
  layout: 'single',
  depth: 0,
  roof: 'none',
};

export function validateCellCount(
  value: number,
  minimum: number,
  maximum: number,
  label: string,
): number {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${label} must be a whole number from ${minimum} to ${maximum}.`);
  }
  return value;
}

export function validateModel(model: SketchModel): SketchModel {
  serviceDepthForModel(model);
  if (model.pod) validatePod(model.pod);
  const layout = model.layout ?? 'single';
  if (!isBuildingLayout(layout)) throw new Error('Building layout is unsupported.');
  const defaultDepth = layout === 'quadrangle' ? LIMITS.minQuadrangleDepth : 0;
  const minimumDepth = layout === 'quadrangle' ? LIMITS.minQuadrangleDepth : LIMITS.minDoubleDepth;
  const maximumDepth =
    layout === 'single' ? 0 : layout === 'quadrangle' ? LIMITS.maxWide : LIMITS.maxDoubleDepth;
  const depth = validateCellCount(model.depth ?? defaultDepth, minimumDepth, maximumDepth, 'Depth');
  return {
    ...model,
    cellsWide: validateCellCount(model.cellsWide, LIMITS.minWide, LIMITS.maxWide, 'Bays wide'),
    cellsHigh: validateCellCount(model.cellsHigh, LIMITS.minHigh, LIMITS.maxHigh, 'Bays high'),
    layout,
    depth,
    roof: normalizedRoofType({ ...model, layout, depth }),
  };
}
