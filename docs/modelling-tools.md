# Modelling tools

A modelling tool works with ExoSett model documents. It might create a design,
check references, compare two recorded states or present a drawing. The
[ExoSett Data Model](data-model.md) gives those operations a common
meaning. The [project architecture](../README.md#project-architecture)
explains how tools relate to schemas and documents.

## Principles for tool authors

- **Work independently.** A tool should be able to read supported documents
  regardless of which application produced them. Declare the formats, versions
  and features it understands. No tool is the required gateway to the database.
- **Preserve identity when editing.** Give new objects new identities. When
  opening, modifying and saving a document, retain the identities of continuing
  objects, including those that have moved or been renamed. If a tool cannot
  preserve source information, it should disclose the limitation and offer a
  separate output so the original remains available.
- **Keep the source authoritative.** Model documents collectively constitute
  the database. Indexes, renderings, reports and exports derive from those
  records. Identify the source and revision where available, and distinguish
  recorded facts from calculations, assumptions and unknowns.
- **Explain the scope of a result.** State what was included, omitted or
  checked. A valid XML document or a plausible rendering provides no assurance
  of structural adequacy, regulatory approval or readiness for construction.

## Existing tools

| Tool | Current scope |
| --- | --- |
| [Sketch](../sketch/README.md) | Creates and edits outline building class definitions using a subset of the deprecated [1.0.0 building specification](format.md). A design can be realised more than once. |
| [Model validator](../scripts/validate_model.py) | Checks XML structure and, for the [2.0.0 format](format-2.0.0.md), resolves catalogue references and checks consistency within the supported scope. |
| [Model checks](../scripts/check_models.py) | Runs acceptance tests and checks examples, including deliberately invalid cases and retained 1.0.0 documents. |

Sketch currently reconstructs XML from its settings. For example, it generates
frame pair identifiers from their order. A saved file may therefore lose
original identifiers or information outside Sketch's supported subset.
Preserving identity through editing remains a goal for Sketch.

## Capabilities that tools could share

Consider an architect asking to see the accommodation bays in one recorded
configuration of a building.

1. **Resolution** establishes which building revision, adopted design,
   imported definitions and component assignments apply. A design alone can
   describe available positions without establishing what occupies them.
2. **View selection** chooses the relevant information. The architect might
   want the accommodation layout, while a maintenance team might want a list
   of occupied bays at the same point in time. A view can be a table or a
   drawing.
3. **Geometric interpretation** uses grid dimensions, placements and rotations
   to locate the bays when geometry is needed. Any assumed dimensions should
   be identified so another tool can reproduce or question the result.

These responsibilities may be useful across tools. The project has yet to
decide whether any need shared software.

## Proposed investigations

**IFC export** would explore whether an architect can use an outline design
as a reference in Revit or another BIM application. Start with a saved Sketch
example, then check that the same interpretation works for equivalent ExoSett
documents from another authoring tool. The exporter would consume model
documents directly and produce a derived IFC file. Round-trip editing is
outside the initial investigation.

One question is how to represent a service frame shared by two frame pairs.
Sketch can display a single shared frame while recording two service frame
identifiers. An exporter needs to disclose that ambiguity before using the
records to count frames or generate geometry.

Other possibilities include comparing revisions, extracting quantities and
presenting component inventories. These are examples for discussion. No new
tool, implementation language or execution environment has been selected.
