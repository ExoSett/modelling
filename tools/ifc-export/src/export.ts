import { podBoxes } from './pod';
import { IFC4 as I, IfcAPI, Handle, type IfcLineObject } from 'web-ifc';
import wasm from 'web-ifc/web-ifc.wasm?url';
import type { Geometry } from './frame';

const api = new IfcAPI();
let ready: Promise<void> | undefined;
const warning =
  'Illustrative geometry only. No engineering assessment. Not for construction.';
const label = (s: string) => new I.IfcLabel(s);
// 1.0.0 IDs are document-local. Scope derived IDs to the interpreted design,
// ignoring camera, presentation choices and XML formatting.
async function identifiers(data: Geometry) {
  if (!data.pair)
    return (key: string) =>
      new I.IfcGloballyUniqueId('39aFS2e7f79R3nOwip' + key.padStart(4, '0'));
  // Keep the original 1x1 fingerprint, including its property order.
  const { baysWide, ...pair } = data.pair;
  const legacy = baysWide === 1 && data.levels.length === 1;
  // Reconstruct the pre-coupling design fingerprint for existing GlobalIds.
  const levels = data.levels.map((level) => ({
    ...level,
    members: level.members.filter(
      ([code]) => !code.startsWith('S-N') && !data.couplings?.has(code),
    ),
  }));
  const { members, ...level } = levels[0]!;
  const fingerprint = legacy
    ? { filename: data.filename, levels: [level], members, pair }
    : { filename: data.filename, levels, pair: data.pair };
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(fingerprint)),
  );
  const alphabet =
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
  const prefix = Array.from(
    new Uint8Array(bytes).slice(0, 15),
    (byte, i) => alphabet[byte % (i === 0 ? 4 : 64)],
  ).join('');
  return (key: string) =>
    new I.IfcGloballyUniqueId(
      prefix + key.replaceAll('-', '_').padStart(7, '0'),
    );
}
// Suppress floating-point residues at grid lines (especially around zero).
const length = (v: number) => new I.IfcLengthMeasure(Number(v.toFixed(9)));
const size = (v: number) => new I.IfcPositiveLengthMeasure(v);
const axis = (x = 0, y = 0, z = 0) =>
  new I.IfcAxis2Placement3D(
    new I.IfcCartesianPoint([x, y, z].map(length)),
    null,
    null,
  );

export async function exportFrame(data: Geometry) {
  const { levels, filename, pair } = data;
  const guid = await identifiers(data);
  const note = pair
    ? warning +
      ' Derived from ExoSett 1.0.0. Illustrative profiles and 0.3 m gap. Coupling requirements assumed at all facing nodes. Physical design unspecified.'
    : warning;
  ready ??= api
    .Init(() => wasm, true)
    .catch((error) => {
      ready = undefined;
      throw error;
    });
  await ready;
  const model = api.CreateModel({
    schema: 'IFC4',
    authorization: 'Demonstration only',
    name: filename,
    description: [note],
    authors: ['ExoSett'],
    organizations: ['ExoSett'],
  });
  if (model < 0) throw Error('Could not create an IFC4 model.');
  try {
    function write<T extends IfcLineObject>(entity: T) {
      api.WriteLine(model, entity);
      return new Handle<T>(entity.expressID);
    }
    const placement = (
      parent: Handle<I.IfcLocalPlacement> | null,
      x = 0,
      y = 0,
      z = 0,
    ) => write(new I.IfcLocalPlacement(parent, axis(x, y, z)));
    const context = write(
      new I.IfcGeometricRepresentationContext(
        null,
        label('Model'),
        new I.IfcDimensionCount(3),
        null, // Omit optional precision. web-ifc writes 1E-04 without the STEP decimal point.
        axis(),
        null,
      ),
    );
    function box(w: number, d: number, h: number, x = 0, y = 0, z = 0) {
      const rectangle = new I.IfcRectangleProfileDef(
        I.IfcProfileTypeEnum.AREA,
        null,
        null,
        size(w),
        size(d),
      );
      const up = new I.IfcDirection([0, 0, 1].map((v) => new I.IfcReal(v)));
      const solid = new I.IfcExtrudedAreaSolid(
        rectangle,
        axis(x, y, z),
        up,
        size(h),
      );
      return solid;
    }
    function shapeFor(solids: I.IfcExtrudedAreaSolid[]) {
      const body = new I.IfcShapeRepresentation(
        context,
        label('Body'),
        label('SweptSolid'),
        solids,
      );
      return new I.IfcProductDefinitionShape(null, null, [body]);
    }
    const units = new I.IfcUnitAssignment([
      new I.IfcSIUnit(I.IfcUnitEnum.LENGTHUNIT, null, I.IfcSIUnitName.METRE),
      new I.IfcSIUnit(
        I.IfcUnitEnum.AREAUNIT,
        null,
        I.IfcSIUnitName.SQUARE_METRE,
      ),
      new I.IfcSIUnit(
        I.IfcUnitEnum.VOLUMEUNIT,
        null,
        I.IfcSIUnitName.CUBIC_METRE,
      ),
      new I.IfcSIUnit(
        I.IfcUnitEnum.PLANEANGLEUNIT,
        null,
        I.IfcSIUnitName.RADIAN,
      ),
    ]);
    const project = write(
      new I.IfcProject(
        guid('P'),
        null,
        label('ExoSett IFC demonstration'),
        new I.IfcText(note),
        null,
        null,
        label('Concept'),
        [context],
        units,
      ),
    );
    const composition = I.IfcElementCompositionEnum.ELEMENT;
    const siteAt = placement(null);
    const site = write(
      new I.IfcSite(
        guid('S'),
        null,
        label('Example site'),
        null,
        null,
        siteAt,
        null,
        null,
        composition,
        null,
        null,
        null,
        null,
        null,
      ),
    );
    const buildingAt = placement(siteAt);
    const building = write(
      new I.IfcBuilding(
        guid('B'),
        null,
        label(pair?.id ?? 'Two-storey demonstration frame'),
        new I.IfcText(note),
        null,
        buildingAt,
        null,
        null,
        composition,
        null,
        null,
        null,
      ),
    );
    write(
      new I.IfcRelAggregates(guid('PS'), null, null, null, project, [site]),
    );
    write(
      new I.IfcRelAggregates(guid('SB'), null, null, null, site, [building]),
    );

    const grouped: Record<'A' | 'S', Handle<I.IfcProduct>[]> = { A: [], S: [] };
    const proxies = new Map<string, Handle<I.IfcBuildingElementProxy>>();
    const multi = pair && (pair.baysWide > 1 || levels.length > 1);
    const storeys = levels.map(
      ({ id, name, elevation, members }, levelIndex) => {
        const at = placement(buildingAt, 0, 0, elevation);
        const storey = write(
          new I.IfcBuildingStorey(
            guid(id),
            null,
            label(name),
            null,
            null,
            at,
            null,
            null,
            composition,
            length(elevation),
          ),
        );
        const products = members.map(([code, x, y, z, w, d, h], index) => {
          const column = code.includes('C');
          const node = code.includes('-N');
          const coupling = data.couplings?.has(code);
          const frame =
            pair && coupling
              ? pair.id
              : pair
                ? code.startsWith('A')
                  ? pair.accommodation
                  : pair.service
                : null;
          const tag = frame ? frame + code.slice(1) : id + '-' + code;
          const origin = placement(at, x + w / 2, y + d / 2, z);
          const shape = shapeFor([box(w, d, h)]);
          const args = [
            // Use bounded numeric slots so multi-digit grid indices never overflow the IFC GUID.
            guid(multi ? 'M' + levelIndex + '_' + index : id + code),
            null,
            label(
              (coupling
                ? 'Required coupling '
                : node
                  ? 'Frame node '
                  : column
                    ? 'Column '
                    : 'Beam ') + tag,
            ),
            new I.IfcText(note),
            coupling
              ? label('Required coupling marker')
              : node
                ? label('Illustrative frame node')
                : null,
            origin,
            shape,
            new I.IfcIdentifier(tag),
          ] as const;
          if (node || coupling) {
            const proxy = write(
              new I.IfcBuildingElementProxy(
                ...args,
                I.IfcBuildingElementProxyTypeEnum.USERDEFINED,
              ),
            );
            proxies.set(code, proxy);
            return proxy;
          }
          return column
            ? write(new I.IfcColumn(...args, I.IfcColumnTypeEnum.COLUMN))
            : write(new I.IfcBeam(...args, I.IfcBeamTypeEnum.BEAM));
        });
        if (pair)
          products.forEach((product, i) => {
            const code = members[i]![0];
            // Couplings belong to the pair, not to either frame group.
            if (!data.couplings?.has(code))
              grouped[code.startsWith('A') ? 'A' : 'S'].push(product);
          });
        write(
          new I.IfcRelContainedInSpatialStructure(
            guid('R' + id),
            null,
            null,
            null,
            products,
            storey,
          ),
        );
        return storey;
      },
    );
    const pod = data.pod;
    if (pod) {
      const solids = podBoxes(pod).map(({ w, d, h, x, y, z }) =>
        box(w, d, h, x, y, z),
      );
      const sample = write(
        new I.IfcBuildingElementProxy(
          guid('POD'),
          null,
          label('Sample accommodation pod'),
          new I.IfcText(
            'Withdrawn reference envelope only. No installation or material quantities implied. ' +
              warning,
          ),
          label('Illustrative accommodation pod'),
          placement(siteAt, pod.x, pod.y, pod.z),
          shapeFor(solids),
          new I.IfcIdentifier('sample-pod'),
          I.IfcBuildingElementProxyTypeEnum.USERDEFINED,
        ),
      );
      write(
        new I.IfcRelContainedInSpatialStructure(
          guid('RPOD'),
          null,
          null,
          null,
          [sample],
          site,
        ),
      );
      proxies.set('D', sample);
    }
    if (data.couplings) {
      let index = 0;
      for (const [code, [a, s]] of data.couplings) {
        const from = proxies.get(a),
          to = proxies.get(s),
          marker = proxies.get(code);
        if (!from || !to || !marker)
          throw Error('Missing coupling endpoint or marker.');
        write(
          new I.IfcRelConnectsWithRealizingElements(
            guid('K' + index++),
            null,
            label('Required coupling'),
            new I.IfcText(
              'Assumed by convention. Marker only. Physical design unspecified.',
            ),
            null,
            from,
            to,
            [marker],
            null,
          ),
        );
      }
      // Share one property set per role so users can filter the proxies.
      for (const [prefix, role, basis] of [
        ['A', 'Accommodation frame node', 'Derived from grid'],
        ['S', 'Service frame node', 'Derived from grid'],
        ['P', 'Required coupling', 'Assumed at facing nodes'],
        ['D', 'Sample accommodation pod', 'Withdrawn reference envelope'],
      ] as const) {
        const objects = [...proxies]
          .filter(([code]) => code.startsWith(prefix))
          .map(([, obj]) => obj);
        if (!objects.length) continue;
        const prop = (name: string, value: string) =>
          new I.IfcPropertySingleValue(label(name), null, label(value), null);
        const properties = write(
          new I.IfcPropertySet(
            guid('QP' + prefix),
            null,
            label('ExoSett_Outline'),
            null,
            [
              prop('Role', role),
              prop('Basis', basis),
              prop('PhysicalDesign', 'Unspecified'),
              ...(prefix === 'D' && pod
                ? [
                    new I.IfcPropertySingleValue(
                      label('NominalWidth'),
                      null,
                      length(pod.width),
                      null,
                    ),
                    new I.IfcPropertySingleValue(
                      label('NominalLength'),
                      null,
                      length(pod.depth),
                      null,
                    ),
                    new I.IfcPropertySingleValue(
                      label('NominalHeight'),
                      null,
                      length(pod.height),
                      null,
                    ),
                  ]
                : []),
            ],
          ),
        );
        write(
          new I.IfcRelDefinesByProperties(
            guid('QR' + prefix),
            null,
            null,
            null,
            objects,
            properties,
          ),
        );
      }
    }
    if (pair)
      for (const [role, name, type] of [
        ['A', pair.accommodation, 'Accommodation frame'],
        ['S', pair.service, 'Service frame'],
      ] as const) {
        const group = write(
          new I.IfcGroup(
            guid('FG' + role),
            null,
            label(name),
            new I.IfcText(note),
            label(type),
          ),
        );
        write(
          new I.IfcRelAssignsToGroup(
            guid('AG' + role),
            null,
            null,
            null,
            grouped[role],
            null,
            group,
          ),
        );
      }
    write(
      new I.IfcRelAggregates(guid('BS'), null, null, null, building, storeys),
    );
    return new Blob([new Uint8Array(api.SaveModel(model))], {
      type: 'application/octet-stream',
    });
  } finally {
    api.CloseModel(model);
  }
}
