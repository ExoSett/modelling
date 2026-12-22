# ExoSett modelling

## Project architecture

Four complementary aspects of ExoSett modelling are developed here.

| Aspect | Role |
| --- | --- |
| [ExoSett Data Model](docs/data-model.md) | Defines what information ExoSett records and how building classes, physical buildings and individual components relate over time. |
| [Model schemas](schema/) | Specify how documents express those records and which constraints can be checked formally. The current schemas use XML Schema. |
| [Model documents](examples/) | Record particular definitions, building configurations and component histories as they evolve. The repository contains examples. |
| [Modelling tools](docs/modelling-tools.md) | Create, validate, resolve, analyse, transform or present model documents. |

**The model documents collectively constitute the authoritative database.**
No single tool determines how people access it. For example, Sketch can
express an outline building class definition in XML. Another tool can read
that XML directly and present a different view of the design.

## Model documents

The data model distinguishes three complementary records.

- **Building Class Document:** reusable building and component definitions, design positions and requirements; it may describe only a limited part of a building.
- **Building Instance Document:** one physical building's recorded configuration, adopted design revision and assignments of physical components to positions.
- **Component Instance Document:** one physical component's identity and recorded state throughout manufacture, installation, removal, repair and reuse.

Component classes belong within Building Class Documents. Physical instances
reference those definitions without confusing a design position with its occupant.

## Schema status

**[2.0.0](docs/format-2.0.0.md) is the first stable release of the ExoSett
three-document architecture.** Use it for new model development. The
[release notes](docs/release-review-2.0.0.md) describe the supported scope,
validation rules and compatibility with existing records.

**1.x is deprecated.** Existing building specifications remain valid under
their original schema. Sketch still reads and writes 1.0.0 only. Its outline
building class definition describes an arrangement that could be realised
many times. It does not establish a physical building's identity.
See the [versioning policy](docs/versioning.md) for compatibility and migration.

This repository owns modelling formats and tools. The sibling `ExoSett/website` repository presents ExoSett publicly. Applications may later be published through the website without moving their source or specifications there.

## Contents

- [`docs/ifc-interoperability.md`](docs/ifc-interoperability.md) — Sketch IFC results in FreeCAD, Blender/Bonsai and Revit 2026.3
- [`docs/modelling-tools.md`](docs/modelling-tools.md) — tool principles, existing software and proposed investigations
- [`docs/data-model.md`](docs/data-model.md) — ExoSett Data Model, three-document architecture, review findings and next steps
- [`docs/data-model-examples.md`](docs/data-model-examples.md) — illustrative snapshots and scenarios, not schema-valid XML
- [`docs/data-model-standards.md`](docs/data-model-standards.md) — standards alignment and questions for further investigation
- [`docs/implementation-plan-2.0.0.md`](docs/implementation-plan-2.0.0.md) — original implementation plan
- [`docs/format-2.0.0.md`](docs/format-2.0.0.md) — XML contract and validation commands
- [`docs/release-review-2.0.0.md`](docs/release-review-2.0.0.md) — release notes and technical review
- [`docs/prototype-2.0.0-findings.md`](docs/prototype-2.0.0-findings.md) — implementation decisions, discoveries and limits
- [`docs/format.md`](docs/format.md) — legacy 1.0.0 building specification format
- [`docs/versioning.md`](docs/versioning.md) — schema and building specification versioning policy
- [`schema/exosett-model-1.0.0.xsd`](schema/exosett-model-1.0.0.xsd) — deprecated 1.0.0 XML Schema
- [`schema/exosett-model-2.0.0.xsd`](schema/exosett-model-2.0.0.xsd) — three-document schema
- [`schema/exosett-publication-2.0.0.xsd`](schema/exosett-publication-2.0.0.xsd) — supporting publication-set schema
- [`examples/`](examples/) — retained 1.0.0 building specifications
- [`examples/2.0.0/README.md`](examples/2.0.0/README.md) — executable positive/negative examples
- [`sketch/README.md`](sketch/README.md) — lightweight static ExoSett Sketch application

Validation checks recorded structure and consistency. It cannot certify
structural soundness, manufacturability, regulatory compliance or physical reality.

## Validate 2.0.0

Requires Python 3.10+ and `xmllint` (libxml2), with no third-party Python packages.
From the repository root:

```sh
python3 scripts/check_models.py
python3 scripts/validate_model.py examples/2.0.0/positive/07-extension/catalogue.xml
```

The first command runs acceptance tests, positive/negative fixture checks and
legacy validation, retaining JSON and a test log under `test-results/`. Use
`--report PATH` to choose another portable output location. The second command
returns JSON diagnostics and exits nonzero on invalid or unresolved records.
Explicit unknowns and prepared/incomplete coordination are reported separately.

## Legacy 1.0.0 building specification lifecycle

The building specification is an important project artifact from the beginning of an ExoSett project. A project may start with a simple XML document produced by ExoSett Sketch, but Sketch is not the only way to create one. The design team maintains and develops the specification, identifies and coordinates missing information, and records the project definition as it develops. The Site Office executes what the specification defines and contributes operational changes and feedback to the maintained project record. The specification continues to be maintained as the project and completed building change.

Each distinctly managed building project should have its own Git repository, with its building specification under version control from the outset. Its Git history records ordinary design development as well as any deliberate adoption of a different schema version. Schema releases and building specification histories are separate: every version of a building specification identifies the semantic version of the schema to which it conforms, while Git records that specification's evolution. See [`docs/versioning.md`](docs/versioning.md).

## Future AI-assisted workflows

The ExoSett website is intended eventually to include prompts on its role pages for AI assistance suited to each participant's responsibilities. These will be role-specific rather than one generic prompt: for example, a Building Designer may develop and coordinate the overall definition, a Module Designer may assess and refine the inputs needed for module design, and the Site Office may interpret and execute the maintained specification.

AI will be an assistant, not the source of truth. Maintained documents remain the records used by the responsible people. An assistant should work with the schema version declared by a document, take account of the user's role, identify missing or incompatible information, and avoid inventing unsupported XML or silently changing schema version. It may help interpret an older specification or support a deliberate migration, but migration is neither mandatory nor automatically directed to the latest schema version.

To validate the legacy 1.0.0 examples on a system with `xmllint` (included with macOS and commonly available on Unix-like systems):

```sh
for file in examples/*.xml; do
  xmllint --noout --schema schema/exosett-model-1.0.0.xsd "$file"
done
```

## Licensing

Software in this repository, including applications such as Sketch, is licensed under the [Mozilla Public License 2.0](LICENSES/MPL-2.0.txt).

Specifications and documentation—including XML Schema files, format examples, and explanatory documentation—are licensed under the [Creative Commons Attribution-ShareAlike 4.0 International licence](LICENSES/CC-BY-SA-4.0.txt).

These licences do **not** require XML models merely expressed using this format to be published or licensed under CC BY-SA. Model authors remain free to keep their building designs private or proprietary. The licences also impose no ExoSett-specific conditions beyond their normal terms.

## ExoSett Sketch

Sketch is a framework-free TypeScript and Three.js application that runs entirely in the browser. Development and verification commands are documented in [`sketch/README.md`](sketch/README.md).

Release requirements for the combined website are in [docs/releasing-sketch.md](docs/releasing-sketch.md).
