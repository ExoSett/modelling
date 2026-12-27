import './styles.css';
import {
  geometryForModel,
  serviceDepthForModel,
  POD_PRESETS,
  podForModel,
  podPresetIndex,
  BUILDING_LAYOUTS,
  FACADE_STYLES,
  ROOF_TYPES,
  LIMITS,
  isFacadeStyleId,
  isBuildingLayout,
  isRoofType,
  allowedRoofTypes,
  normalizedRoofType,
  type SketchModel,
} from './model/model';
import { createSketchXml, parseSketchXml } from './model/xml';
import { modelFromUrl, moduleStateFromUrl, urlForModel } from './model/url';
import { SketchRenderer } from './scene/renderer';
import { extensionFromUrl } from './extensions';

function element<T extends HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw new Error(`Missing required element #${id}.`);
  return result as T;
}

const canvas = element<HTMLCanvasElement>('viewport');
const viewportOverlay = document.createElement('div');
viewportOverlay.className = 'viewport-overlay';
const viewportKey = canvas.parentElement?.querySelector('.viewport-key');
if (viewportKey) viewportOverlay.append(viewportKey);
const navigationHint = document.createElement('div');
navigationHint.className = 'viewport-hint';
navigationHint.innerHTML = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
       aria-hidden="true" focusable="false">
    <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)" />
    <path d="m17 3 3 3-4 1" />
    <circle cx="12" cy="12" r="2" />
  </svg>
  <span>Drag to rotate · Scroll or pinch to zoom</span>
`;
viewportOverlay.append(navigationHint);
canvas.parentElement?.append(viewportOverlay);
const widthInput = element<HTMLInputElement>('cells-wide');
const heightInput = element<HTMLInputElement>('cells-high');
const layoutSelect = element<HTMLSelectElement>('building-layout');
const depthInput = element<HTMLInputElement>('depth');
const depthControl = element<HTMLElement>('depth-control');
const depthRange = element<HTMLElement>('depth-range');
const depthHelp = element<HTMLElement>('depth-help');
const roofSelect = element<HTMLSelectElement>('roof-type');
const roofHelp = element<HTMLElement>('roof-help');
const facadeSelect = element<HTMLSelectElement>('facade-style');
const showModule = element<HTMLInputElement>('show-module');
const moveModule = element<HTMLButtonElement>('move-module');
const moduleHelp = element<HTMLElement>('module-help');
const fileInput = element<HTMLInputElement>('xml-file');
const status = element<HTMLOutputElement>('status');
const ifcButton = document.createElement('button');
ifcButton.id = 'save-ifc';
ifcButton.type = 'button';
ifcButton.textContent = 'Download IFC';
ifcButton.disabled = true;
const ifcHelp = document.createElement('p');
ifcHelp.id = 'ifc-help';
ifcHelp.className = 'status';
ifcButton.setAttribute('aria-describedby', ifcHelp.id);
element('save-png').after(ifcButton);
status.before(ifcHelp);
let exportingIfc = false;

const modelSize = element<HTMLElement>('model-size');
const webglError = element<HTMLElement>('webgl-error');

const startupWarnings: string[] = [];
let model: SketchModel = modelFromUrl(new URL(window.location.href), (message) =>
  startupWarnings.push(message),
);
const podControl = document.createElement('div');
podControl.className = 'facade-control';
podControl.innerHTML = `<label for="pod-size">Pod size</label>
  <select id="pod-size" aria-describedby="pod-size-help"></select>
  <p id="pod-size-help" class="help"></p>`;
facadeSelect.parentElement?.after(podControl);
const podSelect = element<HTMLSelectElement>('pod-size');
const podHelp = element<HTMLElement>('pod-size-help');
const serviceControl = document.createElement('div');
serviceControl.className = 'facade-control';
serviceControl.innerHTML = `<label for="service-depth">Service frame depth (m)</label>
  <input id="service-depth" type="number" min="${LIMITS.minServiceDepth}" max="${LIMITS.maxServiceDepth}" step="any" required aria-describedby="service-depth-help">
  <p id="service-depth-help">1.5–5 m. Independent of pod size.</p>`;
podControl.after(serviceControl);
const serviceDepthInput = element<HTMLInputElement>('service-depth');
serviceDepthInput.addEventListener('input', () => {
  serviceDepthInput.setAttribute('aria-invalid', String(!serviceDepthInput.checkValidity()));
  rebuildFromInputs();
});

function updatePodControl(): void {
  const pod = podForModel(model);
  const selected = podPresetIndex(pod);
  podSelect.replaceChildren();
  for (const [index, preset] of POD_PRESETS.entries()) {
    podSelect.add(new Option(preset.name, String(index)));
  }
  if (selected < 0) {
    const custom = new Option('Custom', '-1');
    custom.disabled = true;
    podSelect.add(custom);
  }
  podSelect.value = String(selected);
  const reference = document.querySelector('.model-facts dd');
  if (reference) reference.textContent = selected < 0 ? 'Custom' : POD_PRESETS[selected]!.name;
  podHelp.textContent = `${pod.depth} × ${pod.width} × ${pod.height} m (length × width × height). Non-ISO sizes are illustrative.`;
}
podSelect.addEventListener('change', () => {
  const preset = POD_PRESETS[Number(podSelect.value)];
  if (!preset) return;
  const next = readInputs();
  if (!next) {
    updatePodControl();
    return;
  }
  model = { ...next, pod: { ...preset.dimensions } };
  rebuildFromInputs();
  updatePodControl();
});
let renderer: SketchRenderer | undefined;
let extensionActive = false;
const greeting = document.createElement('p');
greeting.className = 'extension-greeting';
greeting.hidden = true;
canvas.parentElement?.append(greeting);

function leaveExtension(): void {
  if (!extensionActive) return;
  extensionActive = false;
  greeting.hidden = true;
  const url = new URL(window.location.href);
  url.search = '';
  window.history.replaceState(null, '', url);
  renderer?.showModule(true);
}

function updateModuleControls(): void {
  const state = renderer?.exampleState();
  if (state) showModule.checked = state.visible;
  showModule.disabled = extensionActive || !!state?.moving;
  facadeSelect.disabled = !!state?.moving;
  moveModule.disabled = extensionActive || !state?.visible || state.moving || !!model.facade;
  moveModule.textContent = state?.moving
    ? state.withdrawn
      ? 'Withdrawing pod…'
      : 'Inserting pod…'
    : state?.withdrawn
      ? 'Insert pod'
      : 'Withdraw pod';
  moduleHelp.textContent = model.facade
    ? 'Remove facades to move the example pod.'
    : 'One illustrative accommodation pod; not a placed pod in saved XML.';
}
showModule.addEventListener('change', () => renderer?.showModule(showModule.checked));
moveModule.addEventListener('click', () => renderer?.moveModule());

function announce(message: string, error = false): void {
  status.textContent = message;
  status.classList.toggle('error', error);
}

function updateIfcControl(): void {
  const inputs = readInputs();
  const supported = inputs?.layout === 'single';
  ifcButton.disabled = !renderer || !supported || exportingIfc;
  ifcButton.textContent = exportingIfc ? 'Preparing IFC…' : 'Download IFC';
  ifcHelp.textContent = supported
    ? 'Experimental IFC4 · Illustrative frames and one withdrawn sample pod. Excludes roofs and façades. Not for construction. In Revit 2026, use Insert → Link IFC. Open IFC has limited IFC4 support.'
    : inputs
      ? 'Experimental IFC4 · Choose one frame pair to export.'
      : 'Experimental IFC4 · Check the dimensions to enable export.';
}

function updateFacts(): void {
  updateIfcControl();
  const width = model.cellsWide * geometryForModel(model).accommodationCell.width;
  const height = model.cellsHigh * geometryForModel(model).accommodationCell.height;
  modelSize.textContent = `${width.toFixed(1)} × ${height.toFixed(1)} m`;
}

function updateRoofControl(): void {
  const allowed = allowedRoofTypes(model);
  const selected = normalizedRoofType(model);
  roofSelect.replaceChildren();
  for (const roof of ROOF_TYPES.filter((candidate) => allowed.includes(candidate.id))) {
    const option = document.createElement('option');
    option.value = roof.id;
    option.textContent = roof.label;
    roofSelect.append(option);
  }
  roofSelect.value = selected;
  roofSelect.disabled = false;
  roofHelp.textContent = allowed.includes('space-frame')
    ? 'A space frame can cover the complete footprint and void.'
    : 'Choose corrugated metal or a terracotta-tiled gable.';
}

function updateDepthControl(layout = model.layout ?? 'single'): void {
  depthControl.hidden = layout === 'single';
  const minimum = layout === 'quadrangle' ? LIMITS.minQuadrangleDepth : LIMITS.minDoubleDepth;
  const maximum = layout === 'quadrangle' ? LIMITS.maxWide : LIMITS.maxDoubleDepth;
  depthInput.min = String(minimum);
  depthInput.max = String(maximum);
  depthRange.textContent = `${minimum}–${maximum}`;
  depthHelp.textContent =
    layout === 'quadrangle'
      ? 'Sets the width of each side frame pair in bays.'
      : 'At zero, the two accommodation frames share one service frame.';
}

function writeInputs(): void {
  serviceDepthInput.value = String(serviceDepthForModel(model));
  serviceDepthInput.removeAttribute('aria-invalid');
  updatePodControl();
  widthInput.value = String(model.cellsWide);
  heightInput.value = String(model.cellsHigh);
  layoutSelect.value = model.layout ?? 'single';
  depthInput.value = String(model.depth ?? 0);
  facadeSelect.value = model.facade?.styleId ?? '';
  updateDepthControl();
  updateRoofControl();
}

function readInputs(): SketchModel | undefined {
  if (
    !serviceDepthInput.checkValidity() ||
    !widthInput.checkValidity() ||
    !heightInput.checkValidity() ||
    !depthInput.checkValidity() ||
    !isBuildingLayout(layoutSelect.value)
  )
    return undefined;
  const cellsWide = widthInput.valueAsNumber;
  const cellsHigh = heightInput.valueAsNumber;
  if (!Number.isInteger(cellsWide) || !Number.isInteger(cellsHigh)) return undefined;
  const depth = depthInput.valueAsNumber;
  if (!Number.isInteger(depth)) return undefined;
  return {
    cellsWide,
    cellsHigh,
    pod: model.pod,
    serviceDepth: serviceDepthInput.valueAsNumber,
    layout: layoutSelect.value,
    depth,
    facade: model.facade,
    roof: isRoofType(roofSelect.value) ? roofSelect.value : model.roof,
  };
}

for (const layout of BUILDING_LAYOUTS) {
  const option = document.createElement('option');
  option.value = layout.id;
  option.textContent = layout.label;
  layoutSelect.append(option);
}

for (const style of FACADE_STYLES) {
  const option = document.createElement('option');
  option.value = style.id;
  option.textContent = style.label;
  facadeSelect.append(option);
}

function rebuildFromInputs(): void {
  const next = readInputs();
  if (!renderer) return;
  if (!next) {
    updateIfcControl();
    if (extensionActive) {
      leaveExtension();
      renderer.setModel(model, undefined);
    }
    return;
  }
  leaveExtension();
  model = next;
  model.roof = normalizedRoofType(model);
  updateDepthControl();
  updateRoofControl();
  renderer.setModel(model, undefined, true);
  updateFacts();
  announce(
    `${BUILDING_LAYOUTS.find((layout) => layout.id === model.layout)?.label}: ${model.cellsHigh} high × ${model.cellsWide} wide${model.layout === 'single' ? '' : ` × ${model.depth} deep`}`,
  );
}

function download(content: BlobPart, type: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

for (const input of [widthInput, heightInput]) input.addEventListener('input', rebuildFromInputs);
depthInput.addEventListener('input', () => rebuildFromInputs());
layoutSelect.addEventListener('change', () => {
  if (!isBuildingLayout(layoutSelect.value)) return;
  updateDepthControl(layoutSelect.value);
  depthInput.value =
    layoutSelect.value === 'single'
      ? '0'
      : String(
          Math.min(Number(depthInput.max), Math.max(Number(depthInput.min), model.depth ?? 0)),
        );
  rebuildFromInputs();
});

roofSelect.addEventListener('change', () => {
  if (!renderer || !isRoofType(roofSelect.value)) return;
  leaveExtension();
  model = { ...model, roof: roofSelect.value };
  renderer.setModel(model, renderer.cameraState());
  announce(`${ROOF_TYPES.find((roof) => roof.id === model.roof)?.label} roof selected`);
});

facadeSelect.addEventListener('change', () => {
  if (!renderer) return;
  leaveExtension();
  const styleId = facadeSelect.value;
  model = {
    ...model,
    facade: isFacadeStyleId(styleId) ? { styleId } : undefined,
  };
  renderer.setModel(model, renderer.cameraState());
  announce(
    model.facade
      ? `${FACADE_STYLES.find((style) => style.id === model.facade?.styleId)?.label} on all bays`
      : 'Façades removed',
  );
});

element<HTMLButtonElement>('reset-view').addEventListener('click', () => {
  renderer?.resetView();
  announce('View reset');
});

element<HTMLButtonElement>('save-xml').addEventListener('click', () => {
  if (!renderer) return;
  const xml = createSketchXml(model, renderer.cameraState());
  download(xml, 'application/xml', `exosett-sketch-${model.cellsWide}x${model.cellsHigh}.xml`);
  announce('XML saved');
});

ifcButton.addEventListener('click', async () => {
  if (!renderer || ifcButton.disabled) return;
  exportingIfc = true;
  updateIfcControl();
  try {
    // Snapshot the same XML as Save XML before loading the optional exporter.
    const xml = createSketchXml(model, renderer.cameraState());
    const { convert } = await import('./ifc');
    const file = await convert(xml);
    download(file, file.type, 'exosett-frame-pair.ifc');
    announce('IFC download requested for the selected frame pair.');
  } catch (error) {
    console.error(error);
    announce('IFC export failed. Save XML to keep your design, then reload and retry.', true);
  } finally {
    exportingIfc = false;
    updateIfcControl();
  }
});

element<HTMLButtonElement>('save-png').addEventListener('click', () => {
  renderer?.downloadPng(`exosett-sketch-${model.cellsWide}x${model.cellsHigh}.png`);
  announce('PNG downloaded');
});

element<HTMLButtonElement>('copy-link').addEventListener('click', async () => {
  try {
    if (extensionActive) {
      await navigator.clipboard.writeText(window.location.href);
      announce('Link copied');
      return;
    }
    const state = renderer?.exampleState();
    const moduleState = state && !state.visible ? 0 : state?.withdrawn ? 1 : 2;
    await navigator.clipboard.writeText(
      urlForModel(new URL(window.location.href), model, moduleState).href,
    );
    announce('Link copied');
  } catch {
    announce('The link could not be copied.', true);
  }
});

element<HTMLButtonElement>('load-xml').addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file || !renderer) return;
  try {
    const warnings: string[] = [];
    const loaded = parseSketchXml(await file.text(), (message) => warnings.push(message));
    leaveExtension();
    model = loaded;
    writeInputs();
    // XML carries no example position. Keep the existing load behaviour.
    renderer.setModel(model, model.camera, false, showModule.checked ? 2 : 0);
    updateFacts();
    announce([`Loaded ${file.name}`, ...new Set(warnings)].join(' '));
  } catch (error) {
    announce(error instanceof Error ? error.message : 'The XML file could not be loaded.', true);
  } finally {
    fileInput.value = '';
  }
});

try {
  const extension = await extensionFromUrl(new URL(window.location.href));
  if (extension) {
    model = extension.model;
    extensionActive = true;
  }
  renderer = new SketchRenderer(canvas);
  renderer.onExampleChange = updateModuleControls;
  renderer.setModel(
    model,
    undefined,
    false,
    extensionActive ? 0 : moduleStateFromUrl(new URL(window.location.href)),
  );
  if (extension) {
    renderer.setPresentation(extension.createPresentation());
    greeting.textContent = extension.greeting;
    greeting.hidden = false;
  }
  writeInputs();
  updateFacts();
  announce(
    `${BUILDING_LAYOUTS.find((layout) => layout.id === model.layout)?.label}: ${model.cellsHigh} high × ${model.cellsWide} wide${model.layout === 'single' ? '' : ` × ${model.depth} deep`}`,
  );
  if (startupWarnings.length && !extensionActive) announce(startupWarnings.join(' '));
} catch (error) {
  console.error(error);
  webglError.hidden = false;
  announce('The 3D view is unavailable.', true);
}

widthInput.min = String(LIMITS.minWide);
widthInput.max = String(LIMITS.maxWide);
heightInput.min = String(LIMITS.minHigh);
heightInput.max = String(LIMITS.maxHigh);
