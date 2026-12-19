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


def inspect_pair(path, rotated=False):
    model, building = validate(path)
    assert building.Name == "frame-pair-1"
    level, = model.by_type("IfcBuildingStorey")
    assert level.Decomposes[0].RelatingObject == building
    assert level.Elevation == (2 if rotated else 0)
    assert len(model.by_type("IfcColumn")) == 8
    assert len(model.by_type("IfcBeam")) == 16
    assert len(model.by_type("IfcBuildingElementProxy")) == 8
    assert len(model.by_type("IfcElement")) == 32
    relation, = level.ContainsElements
    assert set(relation.RelatedElements) == set(model.by_type("IfcElement"))
    groups = {g.Name: g for g in model.by_type("IfcGroup")}
    assert set(groups) == {"accommodation-frame-1", "services" if rotated else "service-frame-1"}
    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, True)
    boxes = []
    for name, group in groups.items():
        members, = group.IsGroupedBy
        assert len(members.RelatedObjects) == (20 if name.startswith("accommodation") else 12)
        for item in members.RelatedObjects:
            assert item.Tag.startswith(name + "-")
            shape = ifcopenshell.geom.create_shape(settings, item)
            vertices = np.array(shape.geometry.verts).reshape(-1, 3)
            lo, hi = vertices.min(axis=0), vertices.max(axis=0)
            if rotated and item.Tag == "services-C01":
                np.testing.assert_allclose((lo + hi)/2, [-1.399-8.218, -3.909, 2+3.487/2])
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
