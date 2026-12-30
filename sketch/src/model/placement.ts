import { geometryForModel, type SketchModel } from './model';

export interface PairPlacement {
  x: number;
  y: number;
  rotation: number;
  includeService: boolean;
  cellsWide: number;
}

export function framePairDepth(model: SketchModel): number {
  const { accommodationCell, interFrameGap, serviceCell } = geometryForModel(model);
  return accommodationCell.depth + interFrameGap + serviceCell.depth;
}

export function pairPlacements(model: SketchModel): PairPlacement[] {
  const layout = model.layout ?? 'single';
  const depth = model.depth ?? (layout === 'quadrangle' ? 1 : 0);
  const pairDepth = framePairDepth(model);

  if (layout === 'single') {
    return [{ x: 0, y: 0, rotation: 0, includeService: true, cellsWide: model.cellsWide }];
  }

  if (layout === 'double') {
    const separation =
      depth === 0
        ? pairDepth - geometryForModel(model).serviceCell.depth
        : pairDepth + depth * geometryForModel(model).accommodationCell.width;
    return [
      { x: 0, y: -separation / 2, rotation: 0, includeService: true, cellsWide: model.cellsWide },
      {
        x: 0,
        y: separation / 2,
        rotation: 180,
        includeService: depth !== 0,
        cellsWide: model.cellsWide,
      },
    ];
  }

  const frontWidth = model.cellsWide * geometryForModel(model).accommodationCell.width;
  const sideWidth = depth * geometryForModel(model).accommodationCell.width;
  const outwardShiftMetres = 1;
  const xOffset = frontWidth / 2 + pairDepth / 2 + outwardShiftMetres;
  const yOffset = sideWidth / 2 + pairDepth / 2 + outwardShiftMetres;
  return [
    { x: 0, y: -yOffset, rotation: 0, includeService: true, cellsWide: model.cellsWide },
    { x: xOffset, y: 0, rotation: 90, includeService: true, cellsWide: depth },
    { x: 0, y: yOffset, rotation: 180, includeService: true, cellsWide: model.cellsWide },
    { x: -xOffset, y: 0, rotation: 270, includeService: true, cellsWide: depth },
  ];
}
