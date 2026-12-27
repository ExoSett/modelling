# ExoSett Sketch

ExoSett Sketch is a lightweight, static browser application for creating, editing and exploring outline building class definitions assembled from frame pairs. It is the first producer and consumer of the common ExoSett building specification XML format, not the owner of that format or the only way to create an initial specification.

The application asks for the number of accommodation-frame bays high (1–10) and wide (1–20). It can arrange one pair, two pairs separated by a depth of 0–5 bay widths, or four pairs whose side pairs are 1–20 bays wide. A zero-depth two-pair layout uses one shared service frame. Sketch supports mouse and touch inspection, can save or reload XML, download the current view as a PNG, and copy a canonical link to the current model. A single optional front-facade style can be applied to every accommodation-frame bay for quick visual studies.

All modelling, rendering, and file handling happens in the browser. There is no server-side application. The production build is ordinary static HTML, CSS, and JavaScript.

In the [ExoSett Data Model](../docs/data-model.md), a **bay** is a position
in a frame grid. Sketch controls and XML still use _cell_ for this concept.

Sketch reads and writes only 1.0.0, which is [deprecated](../docs/versioning.md).
It cannot open or save 2.x documents. It rebuilds XML from its supported settings. When editing an
existing file, keep the original if its identifiers or other content matter.
The writer regenerates identifiers and may omit unsupported data. See the
[modelling tools principles](../docs/modelling-tools.md) for the intended behaviour.

## Experimental IFC download

With one frame pair, 1–20 bays wide and 1–10 bays high, choose **Download IFC**.
Sketch snapshots the current design as 1.0.0 XML and loads the
[shared converter](../tools/ifc-export/README.md) on demand. Conversion uses
WebAssembly locally and requires HTTPS or localhost. No upload is involved.
The embedded build includes the IFC chunk. Publish all files in `dist-embed`.

The IFC4 reference includes both frames with one storey per row of bays.
Columns are split by storey and widthwise beams by bay for selection
in BIM tools. Each shared beam or node appears once. The IFC adds service nodes and one required coupling
per facing node pair, including the base and top. These illustrative markers
leave the physical design open and do not change the Sketch view.
Each download includes one independent sample pod at site level, withdrawn
from the first ground-floor bay. Its dimensions follow the selected reference
envelope even when the example is hidden, moving or inserted. Its eight corner
blocks belong to the same object. Shoes, roofs and façades are excluded.
The sample creates no XML placement. Shapes overlap at joints.
Geometry changes may regenerate identifiers. In a blank Revit 2026 project,
use **Insert → Link IFC**. Direct opening has limited IFC4 support.
See the [interoperability results](../docs/ifc-interoperability.md) for
observed behaviour and limitations. For preliminary coordination only.

## Development

From this directory:

```sh
npm install
npm run dev
```

Useful checks are:

```sh
npm run check
npm run test:e2e
```

`npm run build` writes the static production application to `dist/`.

`npm run build:embed` writes fixed-name `sketch.js` and `sketch.css` assets to `dist-embed/`. The ExoSett website deployment places those assets in `/design/sketch/assets/`; the website repository owns the surrounding page, navigation, metadata, and footer.

The containing page wraps its header and Sketch main area in `.sketch-shell`, which fills the dynamic viewport. Controls scroll independently beside the model on desktop and below it on narrow screens; short landscape screens use side-by-side panes. Usage explanations and the site footer follow the shell. Keep this structure in sync between `index.html` and the website's `/design/sketch/index.html` when changing the embedded layout.

The canvas fills its container without contributing an intrinsic layout size. Its existing `ResizeObserver` updates the render size and camera projection; resizing redraws without advancing orbit damping or reframing the model. Browser tests cover viewport fitting, independent control scrolling, camera preservation through resizing, and phone touch orbit/zoom.

## Technology

- TypeScript without a UI framework
- Three.js for browser-side 3D rendering and orbit controls
- Vite for development and static builds
- Vitest for model and XML tests
- Playwright for desktop and mobile browser smoke tests

The renderer uses the provisional visual-study dimensions currently used by `exosett_cad`: a 2.798 m × 5.918 m × 3.487 m accommodation bay, a 1.6 m service-frame depth, and a 0.3 m inter-frame gap. These are Sketch defaults for an abstract model, not engineering requirements or a universal ExoSett specification. The module-size assumption is the ISO 668 1CCC envelope, and the initial view is one bay wide by one bay high with one illustrative module withdrawn outside the frame. Small shoes support its lower envelope corners without changing the reference module or frame dimensions. The example can be hidden or withdrawn and inserted; facades coexist with the example but block insertion and withdrawal. Facade selection is disabled during motion, and changing facades preserves the module position. Motion is user-triggered, stops after each movement, and respects reduced-motion preferences. The camera fits both endpoints before movement. Design edits preserve visibility and the inserted or withdrawn position relative to the first ground-floor bay. Edits during movement finish at the selected destination. Changing pod size recalculates the withdrawal distance. Shared links preserve the illustration state using `module=0` (hidden), `module=1` (withdrawn), or `module=2` (inserted). Links without a module state default to withdrawn. Links copied during motion capture the destination. This remains presentation state, not a module placement in XML.

Camera, layout controls, and facade-style state are saved in the Sketch application namespace. Each rendered pair and its placement are also written as core model data, allowing other applications to understand the arrangement while ignoring Sketch-specific state. The global facade selection is preserved when the grid dimensions change.

### URL extensions

Open Sketch with `?2026xmas` as its sole, empty-valued query parameter for the
2026 Christmas scene: two frame pairs, three bays high, five wide, zero depth,
brick windows and a gabled roof. Rotation, zoom, PNG download and ordinary model
XML export remain available. The example module controls are disabled during
the scene. Changing a building parameter or loading XML removes the presentation,
restores ordinary rendering and removes the activation query. Copy link retains
the seasonal URL while active.

`src/extensions/index.ts` contains the small lazy-loader registry. To add another
independent event, register a dynamic import under its URL key and return a
`SketchExtension`: an ordinary model, greeting and presentation factory. The
renderer attaches the presentation group separately from the building, fits the
camera to its explicit bounds, and disposes it on the next model change. Exclude
large background objects from those bounds. Presentations must own and release
their geometry and materials; they must not mutate shared core resources. No
extension scene code is fetched for ordinary, unknown or combined parameters.
Remove an extension by deleting its registration and directory. There is no
calendar activation or special long-term compatibility guarantee.

### Pod geometry

Pod size offers ISO 1CCC (the unchanged default), Compact (6 × 3 × 3 m),
General purpose (9 × 3.6 × 3.3 m), and Large (12 × 4 × 3.3 m), in length,
width, height order. Non-ISO presets are illustrative, not industry standards.
One pod envelope applies throughout the building. Accommodation bay width is
pod width + 0.360 m, depth is pod length − 0.140 m, and height is pod height +
0.591 m. These fixed illustrative offsets preserve the original geometry.
Service bays share width and height; their depth is independently configurable from 1.5 to 5 m, defaulting to 1.6 m.

Links save numeric metre values in `pod_length`, `pod_width`, `pod_height`.
Old links retain the ISO envelope. Numeric matches display the preset name;
other sizes display a read-only Custom option. Length must be 6–12 m, width
2.438–4 m and height 2.896–3.3 m. Invalid, incomplete, duplicate or non-finite
pod parameters produce a warning and restore the whole ISO envelope while
retaining an otherwise valid layout. No preset names are persisted.

XML exports numeric pod and derived frame dimensions. Import converts m/cm/mm,
uses the first pod definition, and warns when extra pod definitions, placements,
or differing frame geometry are omitted. Sketch remains a subset importer;
unsupported grid/layout structures still produce an error. The example pod is
presentation only and is not exported as a module placement.

### Service frame depth

The numeric Service frame depth (m) field accepts 1.5–5 inclusive, including
arbitrary decimals. It applies throughout the building independently of pod size.
Invalid or empty input is highlighted and leaves the last valid model unchanged.
Links store `service_depth` in metres; older links default to 1.6 m. Invalid or
duplicate loaded values warn and fall back to 1.6 m. XML stores depth in each
service frame's core bay dimensions; import uses the first service frame's depth,
converts units, and warns if other frames differ. No schema change is required.
