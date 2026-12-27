import { demo, type Geometry } from './frame';
import grid from './frame-3x2.xml?raw';
import example from './one-bay.xml?raw';
import { readPair } from './xml';
import { preview } from './preview';

const button = document.querySelector<HTMLButtonElement>('#download')!;
const status = document.querySelector('[role=status]')!;
const select = document.querySelector('select')!;
const input = document.querySelector('input')!;
function startPreview() {
  try {
    return preview(document.querySelector('canvas')!);
  } catch (error) {
    console.warn('3D preview unavailable', error);
    document.querySelector('figure')!.textContent =
      'WebGL preview unavailable. IFC export is still available.';
    return (_model: Geometry) => {};
  }
}
const show = startPreview();
let data: Geometry;
const sample = readPair(example);
function render(model: Geometry, source: string) {
  data = model;
  const p = model.pair;
  const codes = model.levels.flatMap((level) =>
    level.members.map(([code]) => code),
  );
  const count = (kind: string) =>
    codes.filter((code) => code.includes('-' + kind)).length;
  document.querySelector('h1')!.textContent = p
    ? 'Frame pair'
    : 'Two-storey frame';
  document.querySelector('#intro')!.textContent = p
    ? `One frame pair · ${p.baysWide} wide × ${model.levels.length} high. Open a single-pair Sketch save or try an example.`
    : 'The original two-storey IFC demonstration.';
  document.querySelector('#source')!.textContent = source;
  const rows = p
    ? [
        [
          'Grid width × depth × height',
          [p.width, p.depth, p.height]
            .map((v) => Number(v.toFixed(6)))
            .join(' × ') + ' m',
        ],
        ['Members', `${count('C')} columns · ${count('B')} beams`],
        ['Nodes per frame', String(count('N') / 2)],
        ['Required couplings', String(count('K'))],
        ['Assumed frame gap', '300 mm'],
      ]
    : [
        ['Overall size', '6 × 4 × 6 m'],
        ['Storey elevations', '0 m · 3 m'],
        ['Members', '8 columns · 8 beams'],
      ];
  document.querySelector('dl')!.innerHTML = rows
    .map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>')
    .join('');
  const colors = p
    ? [
        ['Accommodation', '#407fa8'],
        ['Service', '#c46d46'],
        ['Nodes', '#222930'],
        ['Couplings', '#179e90'],
        ...(model.pod ? [['Sample pod', '#d8cfb9']] : []),
      ]
    : [
        ['Columns', '#87a6b6'],
        ['Beams', '#179e90'],
      ];
  document.querySelector('figcaption')!.innerHTML = colors
    .map(([k, v]) => '<span style="--paint:' + v + '">' + k + '</span>')
    .join('');
  status.textContent = p
    ? 'Nodes and couplings are indicative only. Roofs and facades are omitted.'
    : 'Illustrative model only. No engineering assessment.';
  status.classList.remove('error');
  button.disabled = false;
  show(model);
}
function fail(error: unknown) {
  status.classList.add('error');
  status.textContent =
    error instanceof Error ? error.message : 'Could not read the file.';
}
function choose() {
  if (select.value === 'grid')
    return render(readPair(grid), 'Sketch save · frame-3x2.xml');
  render(
    select.value === 'demo' ? demo : sample,
    select.value === 'demo' ? 'Built-in example' : 'Sketch save · one-bay.xml',
  );
}
select.onchange = choose;
choose();
const reset = document.querySelector<HTMLButtonElement>('#reset');
if (reset) reset.onclick = () => show(data);
input.onchange = async () => {
  const file = input.files?.[0];
  if (!file) return;
  input.value = '';
  select.disabled = input.disabled = button.disabled = true;
  select.selectedIndex = -1;
  try {
    if (file.size > 1024 * 1024)
      throw Error('Select a Sketch file smaller than 1 MB.');
    render(readPair(await file.text()), file.name);
  } catch (e) {
    fail(e);
    document.querySelector('#source')!.textContent =
      'File rejected. Previous preview retained. Choose another file or example.';
  } finally {
    select.disabled = input.disabled = false;
  }
};
button.onclick = async () => {
  select.disabled = input.disabled = button.disabled = true;
  status.textContent = 'Preparing IFC4 file…';
  try {
    const { exportFrame } = await import('./export');
    const file = await exportFrame(data);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = data.filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    status.textContent = 'Download requested · ' + data.filename;
  } catch (error) {
    console.error(error);
    fail(Error('Export failed. Reload the page and try again.'));
  } finally {
    select.disabled = input.disabled = button.disabled = false;
  }
};
