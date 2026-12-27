"""Independently verify the IFC files downloaded by Chromium."""
import json
from pathlib import Path
import ifcopenshell
import ifcopenshell.geom
import ifcopenshell.simple_spf
import ifcopenshell.validate
import ifcopenshell.util.unit
import numpy as np


def validate(path):
    ifcopenshell.simple_spf.parse(filename=str(path), with_progress=False, with_tree=False, only_header=False)
    log = ifcopenshell.validate.json_logger()
    ifcopenshell.validate.validate(str(path), log, express_rules=True)
    assert not log.statements, log.statements
    model = ifcopenshell.open(str(path))
    assert model.schema == "IFC4"
    assert "Not for construction" in model.header.file_description.description[0]
    assert ifcopenshell.util.unit.calculate_unit_scale(model) == 1
    project, = model.by_type("IfcProject")
    site, = model.by_type("IfcSite")
    building, = model.by_type("IfcBuilding")
    assert site.Decomposes[0].RelatingObject == project
    assert building.Decomposes[0].RelatingObject == site
    roots = model.by_type("IfcRoot")
    assert len({r.GlobalId for r in roots}) == len(roots)
    return model, building


def inspect(path):
    model, building = validate(path)
    levels = sorted(model.by_type("IfcBuildingStorey"), key=lambda s: s.Elevation)
    assert [s.Elevation for s in levels] == [0, 3]
    assert len(model.by_type("IfcElement")) == 16

    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, True)
    expected = {
        "C1": (0, 0, 0, .2, .2, 2.7),
        "C2": (5.8, 0, 0, 6, .2, 2.7),
        "C3": (5.8, 3.8, 0, 6, 4, 2.7),
        "C4": (0, 3.8, 0, .2, 4, 2.7),
        "B1": (0, 0, 2.7, 6, .2, 3),
        "B2": (5.8, .2, 2.7, 6, 3.8, 3),
        "B3": (0, 3.8, 2.7, 6, 4, 3),
        "B4": (0, .2, 2.7, .2, 3.8, 3),
    }
    for prefix, level in zip("GF", levels):
        assert level.Decomposes[0].RelatingObject == building
        relation, = level.ContainsElements
        elements = {item.Tag: item for item in relation.RelatedElements}
        assert len(elements) == 8
        for code, bounds in expected.items():
            item = elements[f"{prefix}-{code}"]
            assert item.is_a("IfcColumn" if code.startswith("C") else "IfcBeam")
            assert item.Name.endswith(item.Tag)
            shape = ifcopenshell.geom.create_shape(settings, item)
            vertices = np.array(shape.geometry.verts).reshape(-1, 3)
            actual = np.r_[vertices.min(axis=0), vertices.max(axis=0)]
            np.testing.assert_allclose(actual, np.array(bounds) + [0, 0, level.Elevation] * 2,
                                       atol=1e-6, rtol=0, err_msg=item.Tag)
    roots = model.by_type("IfcRoot")
    assert len({r.GlobalId for r in roots}) == len(roots)
    print(f"{path.name}: IFC4 and EXPRESS checks passed, 2 storeys, 16 verified solids")
    return {(r.is_a(), r.Name, r.GlobalId) for r in roots}


def check_couplings(model, wide, high, service="service-frame-1", rotated=False):
    markers = set()
    links = model.by_type("IfcRelConnectsWithRealizingElements")
    expected = {(i, k) for i in range(wide+1) for k in range(high+1)}
    assert len(links) == len(expected)
    proxies = model.by_type("IfcBuildingElementProxy")
    assert len(proxies) == 5 * len(expected) + 1
    roles = {}
    for obj in proxies:
        assert obj.PredefinedType == "USERDEFINED"
        defines, = obj.IsDefinedBy
        props = defines.RelatingPropertyDefinition
        assert props.Name == "ExoSett_Outline"
        values = {p.Name: p.NominalValue.wrappedValue for p in props.HasProperties}
        assert values["PhysicalDesign"] == "Unspecified"
        roles[obj] = values["Role"]
    def centre(obj):
        loc = obj.ObjectPlacement.RelativePlacement.Location.Coordinates
        h = obj.Representation.Representations[0].Items[0].Depth
        return np.array(loc) + [0, 0, h/2]
    for link in links:
        a, b = link.RelatingElement, link.RelatedElement
        marker, = link.RealizingElements
        markers.add(marker)
        assert marker.Tag.startswith("frame-pair-1-K")
        i, k = map(int, marker.Tag.split("-K")[1].split("-"))
        expected.remove((i, k))
        sep = "" if wide == high == 1 else "-"
        assert a.Tag == "accommodation-frame-1-N" + sep.join(map(str, (i, 1, k)))
        assert b.Tag == service + "-N" + sep.join(map(str, (i, 0, k)))
        assert [roles[x] for x in (a,b,marker)] == [
            "Accommodation frame node", "Service frame node", "Required coupling"]
        assert a.ContainedInStructure == b.ContainedInStructure == marker.ContainedInStructure
        np.testing.assert_allclose(centre(b)-centre(a), [-.3,0,0] if rotated else [0,.3,0], atol=1e-8)
        np.testing.assert_allclose(centre(marker), (centre(a)+centre(b))/2, atol=1e-8)
    assert not expected and len(markers) == len(links)
    return markers


def check_pod(model, origin_x, rotated=False):
    site, = model.by_type("IfcSite")
    relation, = site.ContainsElements
    pod, = relation.RelatedElements
    assert pod.is_a("IfcBuildingElementProxy") and pod.Tag == "sample-pod"
    assert pod.ObjectPlacement.PlacementRelTo == site.ObjectPlacement
    assert not (pod.HasAssignments or pod.ConnectedTo or pod.ConnectedFrom)
    assert pod.ContainedInStructure == (relation,)
    props, = pod.IsDefinedBy
    values = {p.Name: p.NominalValue.wrappedValue
              for p in props.RelatingPropertyDefinition.HasProperties}
    assert values["Role"] == "Sample accommodation pod"
    dims = [values["Nominal" + axis] for axis in ("Width", "Length", "Height")]
    np.testing.assert_allclose(dims, [2.438, 6.058, 2.896])
    body, = pod.Representation.Representations
    assert len(body.Items) == 9
    corners = set()
    for solid in body.Items:
        profile = solid.SweptArea
        if np.allclose([profile.XDim, profile.YDim, solid.Depth], .14):
            corners.add(tuple(np.round(solid.Position.Location.Coordinates, 6)))
    w, d = (6.058, 2.438) if rotated else (2.438, 6.058)
    assert corners == {(round(i*(w-.14)/2, 6), round(j*(d-.14)/2, 6), z)
                       for i in (-1, 1) for j in (-1, 1) for z in (0, 2.756)}
    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, True)
    shape = ifcopenshell.geom.create_shape(settings, pod)
    verts = np.array(shape.geometry.verts).reshape(-1, 3)
    lo, hi = verts.min(axis=0), verts.max(axis=0)
    np.testing.assert_allclose(hi-lo, [w, d, 2.896])
    # The nearest face is 570 mm outside the front grid line.
    expected = [origin_x + .57, -3.909+.18, 2.155] if rotated else [
        origin_x + .18, -3.909-.57-d, .155]
    np.testing.assert_allclose(lo, expected, atol=1e-8)
    return pod


def check_copy(path):
    """Exercise independent editing in memory without changing the download."""
    from ifcopenshell.api.geometry import edit_object_placement
    from ifcopenshell.api.root import copy_class, remove_product
    from ifcopenshell.util.element import copy_deep
    from ifcopenshell.util.placement import get_local_placement

    model = ifcopenshell.open(str(path))
    site, = model.by_type("IfcSite")
    pod, = site.ContainsElements[0].RelatedElements
    original = get_local_placement(pod.ObjectPlacement)
    frame = {e.GlobalId: get_local_placement(e.ObjectPlacement)
             for e in model.by_type("IfcElement") if e != pod}
    duplicate = copy_class(model, product=pod)
    # copy_class intentionally excludes geometry. Give the copy its own solids.
    duplicate.Representation = copy_deep(
        model, pod.Representation, exclude=["IfcGeometricRepresentationContext"])
    target = original.copy()
    target[1, 3] += 6.558
    edit_object_placement(model, product=duplicate, matrix=target)
    np.testing.assert_allclose(get_local_placement(pod.ObjectPlacement), original)
    remove_product(model, product=pod)
    reopened = ifcopenshell.file.from_string(model.to_string())
    moved = reopened.by_guid(duplicate.GlobalId)
    np.testing.assert_allclose(get_local_placement(moved.ObjectPlacement), target)
    assert len(moved.Representation.Representations[0].Items) == 9
    assert len(reopened.by_type("IfcElement")) == len(frame) + 1
    for guid, matrix in frame.items():
        np.testing.assert_allclose(get_local_placement(reopened.by_guid(guid).ObjectPlacement), matrix)
    print(f"{path.name}: copied and moved pod, deleted original and reopened with frame intact")


def inspect_pair(path, rotated=False):
    model, building = validate(path)
    assert building.Name == "frame-pair-1"
    level, = model.by_type("IfcBuildingStorey")
    assert level.Decomposes[0].RelatingObject == building
    assert level.Elevation == (2 if rotated else 0)
    assert len(model.by_type("IfcColumn")) == 8
    assert len(model.by_type("IfcBeam")) == 16
    check_couplings(model, 1, 1, "services" if rotated else "service-frame-1", rotated)
    pod = check_pod(model, -1.399, rotated)
    assert len(model.by_type("IfcElement")) == 45
    relation, = level.ContainsElements
    assert set(relation.RelatedElements) == set(model.by_type("IfcElement")) - {pod}
    groups = {g.Name: g for g in model.by_type("IfcGroup")}
    assert set(groups) == {"accommodation-frame-1", "services" if rotated else "service-frame-1"}
    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, True)
    boxes = []
    for name, group in groups.items():
        members, = group.IsGroupedBy
        assert len(members.RelatedObjects) == 20
        for item in members.RelatedObjects:
            assert item.Tag.startswith(name + "-")
            shape = ifcopenshell.geom.create_shape(settings, item)
            vertices = np.array(shape.geometry.verts).reshape(-1, 3)
            lo, hi = vertices.min(axis=0), vertices.max(axis=0)
            if rotated and item.Tag == "services-C01":
                np.testing.assert_allclose((lo + hi)/2, [-1.399-8.218, -3.909, 2+3.487/2])
            if not (name.startswith("service") and item.is_a("IfcBuildingElementProxy")):
                boxes.append([name.removesuffix("-1"), *((lo + hi)/2), *(hi-lo)])
    if rotated:
        assert any(item.Tag == "services-C01" for item in relation.RelatedElements)
    else:
        # Mesh centres and sizes captured independently from Sketch's buildFramePair.
        reference = json.loads(Path(__file__).with_name("sketch-boxes.json").read_text())
        def normalise(rows):
            return sorted((role, *np.round(values, 6)) for role, *values in rows)
        assert normalise(boxes) == normalise(reference)
    print(f"{path.name}: STEP, IFC4, EXPRESS, frame groups and geometry passed")
    return {(r.is_a(), r.Name, r.GlobalId) for r in model.by_type("IfcRoot")}


def inspect_grid(path, wide=3, high=2, origin_x=-4.197):
    model, building = validate(path)
    levels = sorted(model.by_type("IfcBuildingStorey"), key=lambda s: s.Elevation)
    np.testing.assert_allclose([s.Elevation for s in levels], np.arange(high)*3.487)
    groups = {g.Name: g for g in model.by_type("IfcGroup")}
    assert set(groups) == {"accommodation-frame-1", "service-frame-1"}
    assert len(model.by_type("IfcGroup")) == 2
    pod = check_pod(model, origin_x)
    items = [e for e in model.by_type("IfcElement") if e != pod]
    assert len({e.Tag for e in items}) == len(items)
    grouped = list(check_couplings(model, wide, high))
    for name, group in groups.items():
        relation, = group.IsGroupedBy
        assert all(e.Tag.startswith(name + "-") for e in relation.RelatedObjects)
        grouped.extend(relation.RelatedObjects)
    assert sorted(e.id() for e in grouped) == sorted(e.id() for e in items)

    # Expected world centres and extents in metres, independent of member order.
    expected = {}
    def add(kind, x, y, plane, dx, dy, dz):
        z = plane*3.487 + (dz/2 if kind == "IfcColumn" else 0)
        key = (kind, *np.round([x, y, z, dx, dy, dz], 6))
        assert key not in expected
        expected[key] = min(plane, high-1)

    for start, end in [(-3.909, 2.009), (2.309, 3.909)]:
        for k in range(high+1):
            for i in range(wide+1):
                x = origin_x + i*2.798
                add("IfcBeam", x, (start+end)/2, k, .108, end-start, .108)
                for y in [start, end]:
                    if i < wide:
                        add("IfcBeam", x+1.399, y, k, 2.798, .108, .108)
                    if k < high:
                        add("IfcColumn", x, y, k, .132, .132, 3.487)
                    if start < 0:
                        add("IfcBuildingElementProxy", x, y, k, .19, .19, .19)
                    else:
                        add("IfcBuildingElementProxy", x, y, k, .16, .16, .16)
                if start < 0:
                    add("IfcBuildingElementProxy", x, 2.159, k, .05, .30, .05)
    assert len(items) == len(expected)
    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, True)
    for k, level in enumerate(levels):
        assert level.Decomposes[0].RelatingObject == building
        relation, = level.ContainsElements
        for item in relation.RelatedElements:
            shape = ifcopenshell.geom.create_shape(settings, item)
            vertices = np.array(shape.geometry.verts).reshape(-1, 3)
            lo, hi = vertices.min(axis=0), vertices.max(axis=0)
            key = (item.is_a(), *np.round(np.r_[(lo+hi)/2, hi-lo], 6))
            assert expected.pop(key) == k, item.Tag
    assert not expected
    print(f"{path.name}: {len(items)} distinct solids, {high} storeys, two frame groups verified")
    return {e.Tag: e.GlobalId for e in items}


if __name__ == "__main__":
    directory = Path(__file__).resolve().parents[1] / "test-results"
    first = inspect(directory / "frame.ifc")
    second = inspect(directory / "repeat.ifc")
    assert first == second, "GlobalIds changed on repeat export"
    print(f"Stable identities for all {len(first)} rooted objects and relationships")

    pair_ids = inspect_pair(directory / "pair.ifc")
    assert inspect_pair(directory / "pair-repeat.ifc") == pair_ids
    assert inspect_pair(directory / "rotated.ifc", rotated=True) != pair_ids
    print(f"Stable identities for all {len(pair_ids)} frame pair objects and relationships")

    check_copy(directory / "frame-3x2.ifc")
    ids = inspect_grid(directory / "frame-3x2.ifc")
    assert inspect_grid(directory / "frame-3x2-repeat.ifc") == ids
    inspect_grid(directory / "frame-20x10.ifc", 20, 10, -1.399)
