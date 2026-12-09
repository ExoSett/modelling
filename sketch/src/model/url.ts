import {
  DEFAULT_MODEL,
  serviceDepthForModel,
  validateServiceDepth,
  podForModel,
  podPresetIndex,
  validatePod,
  isFacadeStyleId,
  isRoofType,
  validateModel,
  type BuildingLayout,
  type SketchModel,
} from './model';

export type ModuleState = 0 | 1 | 2;

export function moduleStateFromUrl(url: URL): ModuleState {
  const value = url.searchParams.get('module');
  return value === '0' ? 0 : value === '2' ? 2 : 1;
}

const QUERY_KEYS = ['layout', 'h', 'w', 'd', 'roof', 'accommodation_facade'] as const;
const LAYOUT_FROM_QUERY: Record<string, BuildingLayout> = {
  '1': 'single',
  '2': 'double',
  '4': 'quadrangle',
};
const LAYOUT_TO_QUERY: Record<BuildingLayout, string> = {
  single: '1',
  double: '2',
  quadrangle: '4',
};

export function modelFromUrl(url: URL, warn: (message: string) => void = () => {}): SketchModel {
  if (!url.search) return { ...DEFAULT_MODEL };
  const podKeys = ['pod_length', 'pod_width', 'pod_height'];
  const keys = Array.from(url.searchParams.keys()).filter(
    (key) => !podKeys.includes(key) && key !== 'service_depth',
  );
  if (
    keys.length !== QUERY_KEYS.length + (url.searchParams.has('module') ? 1 : 0) ||
    (url.searchParams.has('module') &&
      !['0', '1', '2'].includes(url.searchParams.get('module')!)) ||
    QUERY_KEYS.some((key) => !url.searchParams.has(key)) ||
    keys.some((key) => key !== 'module' && !QUERY_KEYS.includes(key as (typeof QUERY_KEYS)[number]))
  ) {
    return { ...DEFAULT_MODEL };
  }

  try {
    const layout = LAYOUT_FROM_QUERY[url.searchParams.get('layout') ?? ''];
    const roof = url.searchParams.get('roof') ?? '';
    const facade = url.searchParams.get('accommodation_facade') ?? '';
    if (!layout || !isRoofType(roof) || (facade !== 'none' && !isFacadeStyleId(facade))) {
      return { ...DEFAULT_MODEL };
    }
    const candidate: SketchModel = {
      layout,
      cellsHigh: Number(url.searchParams.get('h')),
      cellsWide: Number(url.searchParams.get('w')),
      depth: Number(url.searchParams.get('d')),
      roof,
      ...(facade === 'none' ? {} : { facade: { styleId: facade } }),
    };
    if (podKeys.some((key) => url.searchParams.has(key))) {
      try {
        if (
          podKeys.some(
            (key) =>
              url.searchParams.getAll(key).length !== 1 || !url.searchParams.get(key)?.trim(),
          )
        ) {
          throw new Error('Incomplete pod dimensions');
        }
        const pod = validatePod({
          depth: Number(url.searchParams.get('pod_length')),
          width: Number(url.searchParams.get('pod_width')),
          height: Number(url.searchParams.get('pod_height')),
        });
        if (podPresetIndex(pod) !== 0) candidate.pod = pod;
      } catch {
        warn('Pod dimensions are invalid. Using the ISO default.');
      }
    }
    if (url.searchParams.has('service_depth')) {
      try {
        if (url.searchParams.getAll('service_depth').length !== 1)
          throw new Error('Duplicate depth');
        const serviceDepth = validateServiceDepth(Number(url.searchParams.get('service_depth')));
        if (serviceDepth !== 1.6) candidate.serviceDepth = serviceDepth;
      } catch {
        warn('Service frame depth is invalid. Using 1.6 m.');
      }
    }
    const validated = validateModel(candidate);
    return validated.roof === roof ? validated : { ...DEFAULT_MODEL };
  } catch {
    return { ...DEFAULT_MODEL };
  }
}

export function urlForModel(baseUrl: URL, model: SketchModel, moduleState: ModuleState = 1): URL {
  const url = new URL(baseUrl);
  url.search = '';
  url.hash = '';
  const layout = model.layout ?? 'single';
  url.searchParams.set('layout', LAYOUT_TO_QUERY[layout]);
  url.searchParams.set('h', String(model.cellsHigh));
  url.searchParams.set('w', String(model.cellsWide));
  url.searchParams.set('d', String(model.depth ?? (layout === 'quadrangle' ? 1 : 0)));
  url.searchParams.set('roof', model.roof ?? 'none');
  url.searchParams.set('accommodation_facade', model.facade?.styleId ?? 'none');
  url.searchParams.set('module', String(moduleState));
  const pod = validatePod(podForModel(model));
  url.searchParams.set('pod_length', String(pod.depth));
  url.searchParams.set('pod_width', String(pod.width));
  url.searchParams.set('pod_height', String(pod.height));
  url.searchParams.set('service_depth', String(serviceDepthForModel(model)));
  return url;
}
