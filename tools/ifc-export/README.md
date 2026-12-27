# Browser IFC export experiment

A standalone TypeScript page generates an IFC4 STEP file locally. Press
**Download IFC** to load web-ifc and its single-threaded WebAssembly module.
The static server supplies assets only. Python is used for independent tests.

## Try a frame pair

Choose a Sketch save with [one bay](src/one-bay.xml) or [three bays across and two high](src/frame-3x2.xml). Drag to orbit,
scroll to zoom and use **Reset view** to return to the starting angle. Use
**Open XML** to substitute a local 1.0.0 document with one frame pair,
1–20 bays wide, 1–10 high and one deep. The two frames must have matching width and height.
The converter reads core XML directly and does not require Sketch state.
It checks the supported subset only. It rejects placed modules and larger
arrangements. Roofs, facades and application display state are
outside this export. The original two-storey demonstration is still selectable.

### Interpretation and limits

- The XML supplies grid dimensions, frame IDs, pair placement and rotation.
  Lengths are converted to metres. The pair ID names the IFC building used
  as a spatial container. Each frame is an IfcGroup named by its XML ID.
  Each row of bays has one storey starting at the pair's base elevation plus
  the row index times the bay height. Shared horizontal members and nodes belong
  to the storey starting at their plane. The top plane belongs to the last storey.
- Split continuous columns at storey boundaries and widthwise beams at bay
  boundaries for selection. These reference spans carry no fabrication detail.
  For three bays across and two high, expect 32 column segments, 60 beams,
  24 nodes per frame and 12 required coupling markers. Both frame groups span the full height.
- The preview and exporter share one geometry description. The 300 mm gap,
  132 mm square columns, 108 mm square beams and 190 mm
  accommodation node cubes follow Sketch's illustrative rendering conventions. These are assumed,
  not structural specifications. Both frames have base beams and node markers. Elements overlap at grid
  intersections. Do not sum volumes for quantities or use for clash assessment.
- Members use IfcColumn and IfcBeam. Sample pods, nodes and coupling markers use
  IfcBuildingElementProxy to
  avoid specifying a connection type. All solids are rectangular extrusions.
  Preview colours are local. Member tags combine the source frame ID with
  a derived role and grid indices. None identifies an installed physical item.
- A hash of the interpreted design and local keys gives repeatable GlobalIds
  for this experiment. 1.0.0 has no persistent project identifier. Identical
  designs can share IDs and geometry changes can replace IDs across the file.
  Do not rely on revision continuity. Use localhost or HTTPS for Web Crypto.
- No native Revit families or certified exchange view are claimed.

## Withdrawn sample pod

Sketch supplies one reference accommodation module type. The exporter uses its
dimensions to create one site-contained IfcBuildingElementProxy aligned with
the first ground-floor bay. Its bottom is 155 mm above the base plane. It sits
one pod length plus 500 mm out from the inserted position along the local
withdrawal axis. Its placement is relative to the site, with no frame group
or connection. This illustration creates no placement in the source model.

The shell is inset 2 mm on each face. Eight illustrative 140 mm corner blocks
reach the nominal bounds and overlap the shell. All nine solids form one
product. Shoes are omitted. ExoSett_Outline records the nominal width, length
and height in metres. Preview colours are local. For older standalone XML
without a reference type the converter exports the frame pair alone. It rejects
ambiguous multiple reference types.

## Nodes and required couplings

The IFC and standalone preview add symbols omitted from the Sketch view.
Service nodes use 160 mm cubes. A 50 mm square marker spans the assumed
300 mm gap at each facing pair of nodes, including the base and top planes.
These sizes distinguish symbols only. No material, capacity or hardware is
specified. The XML supplies the grid. The coupling requirement is an export
convention applied to every facing pair.

For example, five bays across and three high give 48 nodes per frame and
24 couplings. Each coupling proxy belongs to its storey and is tagged from
the pair ID and local grid indices. It belongs to neither frame group.
IfcRelConnectsWithRealizingElements links the accommodation node on face 1
to the service node on face 0 with the proxy as the illustrative element.
Each node and coupling exposes Role, Basis and PhysicalDesign through
ExoSett_Outline. Treat the relationship as design intent only.

## Using the export in Revit 2026

Use **Insert → Link IFC** in a blank project. We retain IFC4 because linking
supported the intended coordination workflow in Revit 2026.3. Open IFC
warned of limited support and produced no visible model. A separate linking
failure has not been confirmed.

The earlier export without service nodes or couplings was tested. The newer
markers, relationships and sample pod await Revit testing. The linked beam appeared under Structural Framing. The reviewer reported
selectable beams and columns and Generic Models for the proxy nodes.
See the [frame node classification review](../../docs/ifc-frame-nodes.md).
Native parametric editing remains unverified. See the
[interoperability findings and repeatable checks](../../docs/ifc-interoperability.md)
for the test cases, level measurements and open questions.

## Run locally

From `tools/ifc-export` with Node and npm installed, run:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the address printed by Vite. To serve the static build instead, run
`npm run build` then `python3 -m http.server 4188 --bind 127.0.0.1 --directory dist`.
The large web-ifc chunk is loaded on demand.

## Verify

Use Python with a compatible IfcOpenShell wheel (tested with Python 3.9 on
Apple Silicon). From the same directory:

```sh
npx playwright install chromium
npm test
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python tests/validate.py
```

The tests serve the production build on loopback port 4187. Downloads,
screenshots and browser failure diagnostics are under `test-results/`.
The independent Python check parses STEP syntax, runs IFC schema and EXPRESS
checks and compares identities across downloads. It verifies a rotated case
with custom dimensions, plus the original two-storey sample.

[Reference boxes](tests/sketch-boxes.json) record each Sketch frame name,
world centre (x, y, z) and size (x, y, z) in metres. Captured at `397075b`
from the default one-bay `buildFramePair` with no facade, using each mesh's
world translation and BoxGeometry dimensions. The example XML files came from
Sketch's Save XML button. Compare the original 32 shared solids against
this independent snapshot when changing the interpretation.
