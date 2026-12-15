# ExoSett 2.0.0 release notes and technical review

**Stable · 15 December 2026 · `v2.0.0`**

ExoSett 2.0.0 is the first stable release of the three-document architecture.
A Building Class Document defines a reusable design. A Building Instance
Document records a particular building and its assignments. A Component
Instance Document follows one physical component through changes of use.
Publication sets coordinate related revisions across these records.

Users of the prototype can keep their existing XML structure. Revalidate
catalogues with the released validator before relying on earlier results.
The two checks below can now reject previously accepted histories.

Both agreed changes to the [publication rules](format-2.0.0.md#publication-sets-and-validation-boundaries)
are implemented in the [validator](../scripts/validate_model.py) with
[regression coverage](../tests/test_model_2.py). XML structure is unchanged.

## Supported scope

The release supports the three principal document types, the supporting publication set,
local catalogue resolution, exact revisions, identity and position continuity,
and the consistency checks described in the [format contract](format-2.0.0.md).
The broader [Data Model](data-model.md) also describes future work.
Acceptance records a decision made by a responsible party. Validation checks
the supplied records and cannot certify the work or determine a global current state.

The contract covers one occupant per installation, shared positions
across groups, externally supplied component identities and design-only migration.
The current identifier fields can record supplier schemes without claiming
conformance to a particular standard. The deprecated 1.0.0 schema remains available for existing files
and Sketch under the [versioning policy](versioning.md).

## Decisions and verification

### 1. What can change at acceptance?

The contract says that acceptance preserves the coordinated results. In the
replacement example, a prepared revision listed two results and the accepted
revision listed three. Validation returned valid with warnings for the incomplete
prepared revision. No error identified the change at acceptance.

**Decision.** A direct transition from prepared to accepted must retain
the baseline, operation, effective boundary and unordered set of document/revision
references. Allow new sign-off metadata. If the proposal changes, record a new
prepared revision before accepting it. Continue to allow directly issued
accepted sets without requiring a draft history.

**Regression coverage.** Adding, removing or substituting a result at acceptance
now fails, as does changing the baseline, operation or effective boundary.
The validator accepts a revised prepared set followed by sign-off with a
different author and reordered results.

### 2. Can the same publication identity hide a conflict?

Two accepted changes from the same baseline selected different successors
of the same component revision. Different publication IDs correctly produced
`PUBLICATION_CONFLICT`. With one publication ID and distinct revisions,
validation returned valid without diagnostics. The conflict loop in
[`validate_model.py`](../scripts/validate_model.py) previously skipped matching publication IDs.

**Decision.** Apply the same conflict rule regardless of publication ID.
A subsequent adjustment should advance from the accepted state it changes.
Keep independent branches separate and never select a winner by revision number.

**Regression coverage.** Conflicts are detected between successive revisions
and between two accepted siblings of one prepared revision. A later revision
that advances from the previously accepted state passes.

## Compatibility with the next work

- Keep **bay** in prose and retain `cell`, `cellDimensions` and grid attribute
  names in XML. Replacing them outright would break existing files.
- Keep the required designation on a class position separate from its stable
  ID. Additional naming schemes could supplement that designation. Check that
  existing documents still validate before assigning a minor version.
- Sketch and IFC can be developed independently. Neither is a condition of
  schema stability. Shared service frame interpretation and identity preservation
  still need explicit decisions before relying on conversion.

## Technical conclusion

The original 41 tests passed before these changes. Eight new regression cases
reproduced the two gaps. After the fixes, `python3 scripts/check_models.py`
passed 46 tests, nine positive catalogues, eight negative catalogues and three
legacy documents. The review found no remaining blocker within this scope.
