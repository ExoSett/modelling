# Information-model worked examples

Status: illustrative semantics for review, revised 7 December 2026. These examples are
not XML, schema-valid fixtures, engineering specifications or proposed identifier
syntax. They accompany the [architecture](information-model.md).

All names, revisions, evidence and times below are fictional. `A@2` means
revision 2 of document A; `Library@5 / Beam` identifies a definition within an
immutable document revision. These are explanatory labels, not an ExoSett or
standards-conforming identification scheme. Physical items C and D have external
identities whose actual encoding remains undecided; their document labels are
`Component-C` and `Component-D`. All dates/times below use UTC. Each table row
describes a snapshot or a publication binding, not a mutable event-log entry.

## 1. One beam definition, two building classes

| Immutable class document | Contents or dependencies |
| --- | --- |
| InterfaceLibrary@2 | Definition `EndInterface`, complete for its declared interface scope |
| BeamLibrary@5 | Definition `Beam`, with nominal dimensions, material requirements, tolerances and reference to InterfaceLibrary@2 / EndInterface; no building arrangement |
| HallClass@3 | Imports BeamLibrary@5 / Beam; position P requires that definition |
| WorkshopClass@1 | Imports BeamLibrary@5 / Beam; position Q requires that definition |

BeamLibrary@5 is a Building Class Document Fragment, not a different document
type. Its declared scope is the beam definition, with the interface dependency
resolved. The engineering values themselves are intentionally omitted from this
conceptual example; this table is not an approved or complete beam specification.

HallClass@3 and WorkshopClass@1 resolve the same beam and transitive interface
revision. Publishing BeamLibrary@6 changes neither class. Adoption requires a new
class revision and review of its use. A hypothetical approval of BeamLibrary@5 /
Beam applies only within its stated scope and conditions, not automatically to
either complete building.

**Check:** both consumers resolve the exact same definition; a missing dependency
is reported rather than replaced with a newer one. A fragment can be valid for
its scope without `framePairs`. Library reuse does not require inheritance.

## 2. Replacement while preserving the position

Building A adopts HallClass@3. Position P in A is a realization of HallClass@3's
P; another building's P is a different occurrence. C and D both identify
BeamLibrary@5 / Beam as their design basis, with suitability evidence assessed
for this installation. This does not assert blanket conformity.

| Before replacement, effective 2026-10-01 | Recorded state |
| --- | --- |
| Building-A@1 | A/P occupied by C; supporting component revision Component-C@1 |
| Component-C@1 | Physical item C installed at A/P; manufacture and class provenance retained |
| Component-D@1 | Physical item D in storage S; manufacture and class provenance retained |

The replacement finishes on 2026-10-02 at 15:00. An inspection at 15:30 supports
records entered at 17:00 and accepted together on 2026-10-03. This explicitly
separates the effective state from later observation and recording.

| Publication set Replacement-1 | Resulting snapshot effective 2026-10-02 15:00 |
| --- | --- |
| Building-A@1 → Building-A@2 | A/P occupied by D, supported by Component-D@2 |
| Component-C@1 → Component-C@2 | C removed from A/P and in storage S |
| Component-D@1 → Component-D@2 | D installed at A/P |

The set identifies the work record, inspection evidence, author and checker by
reference. Those records are assumed for illustration, not supplied certificates.
The position and adopted class revision remain unchanged. The operation's
intermediate empty position can be described in work evidence; the publication
set summarizes the resulting state.

**Check:** the new building and both component snapshots agree. Publishing only
Building-A@2 is incomplete coordination, not a completed accepted set. Ten
one-for-one replacements normally affect twenty component records, not ten.

## 3. Storage and installation in another building

Continue example 2: C remains the same physical item during storage. Building B
adopts WorkshopClass@1 and has an unoccupied position Q.

| Before transfer | Recorded state |
| --- | --- |
| Building-A@2 | D occupies A/P; no assignment of C |
| Component-C@2 | C in storage S after removal from A |
| Building-B@1 | B/Q explicitly unoccupied |

On 2026-10-05, C is dispatched. Component-C@3 records transit, destination B and
dispatch/custody evidence. It does not assert installation. No new A revision is
needed because A's configuration is unchanged.

| Publication set Installation-2 | Resulting state effective 2026-10-06 12:00 |
| --- | --- |
| Building-B@1 → Building-B@2 | B/Q occupied by C, supported by Component-C@4 |
| Component-C@3 → Component-C@4 | C installed at B/Q, with installation and suitability evidence |

C's earlier document revisions retain its deployment in A and subsequent storage
and transit. Neither a new owner, location nor document revision creates a new
physical identity. The new records do not rewrite Building-A@1: it remains a
historical assertion that C occupied A/P at that earlier time.

**Check:** deployment intervals do not assert C installed in both buildings at
once. Current-state comparisons use effective times and accepted revisions,
not every historical document mentioning C. Receipt alone is not installation.

## 4. Remove, repair and reinstall the same component

Continue example 3. C is removed from B/Q for repair; the project determines
that this repair preserves C's physical identity.

| Publication/evidence | Resulting snapshots |
| --- | --- |
| Removal-3, effective 2026-10-08 10:00 | Building-B@3: B/Q unoccupied; Component-C@5: removed from B/Q, in repair custody |
| Repair evidence, recorded 2026-10-09 | Component-C@6: repair completed, condition and inspection evidence recorded; still not installed |
| Reinstallation-4, effective 2026-10-10 14:00 | Building-B@4: C at B/Q supported by Component-C@7; Component-C@7: reinstalled at B/Q with acceptance evidence |

Building-B@2 and Building-B@4 have the same occupant at Q, but different physical
histories and supporting evidence. The intermediate snapshots and repair record
make that distinction visible. Repair completion alone need not create a building
revision while the component remains absent.

A later routine inspection could create Component-C@8 without changing the
assignment recorded in Building-B@4. The latter continues to identify the revision
supporting installation. If that inspection changes the accepted building
assessment, the responsible process records the corresponding building revision.

**Check:** C's identity is preserved, condition evidence advances, and the absence
is not lost. Whether cutting, combining or extensive refurbishment instead creates
a new identity is a separate future policy question, not decided by this example.

## 5. Correct an observation without inventing physical change

This example is independent of examples 2–4. Building X/P has held component C
throughout the period, but a transcription mistake recorded D.

| Original accepted record | Assertion |
| --- | --- |
| Building-X@1, Component-D@1 and Component-C@1 | Effective 2026-09-01: D at X/P, C in storage; observation dated 2026-09-01, recorded 2026-09-02 |

On 2026-09-04, a checker compares the original signed inspection sheet with the
transcription and confirms that the two identities were swapped in the records.
The sheet supports correction of the original observation; it is not merely a
new observation being assumed true for the past.

| Correction set Correction-1, recorded 2026-09-04 | Corrected assertion effective 2026-09-01 |
| --- | --- |
| Building-X@2 | C occupies X/P, supported by Component-C@2 |
| Component-C@2 | C at X/P |
| Component-D@2 | D in storage |

Each correction identifies the affected prior revision/assertion, the reason,
checker and evidence. The earlier revisions remain available as superseded
assertions. No removal, installation or physical swap is asserted on September 4.

**Check:** a historical query distinguishes what was recorded on September 2
from the corrected account recorded on September 4. If the evidence cannot
establish the earlier occupancy, record uncertainty rather than a fabricated
effective date. Correct every affected record, not just the building document.

## 6. Explicit import conflict

| Input | Definition |
| --- | --- |
| Supplier-A@2 / Beam | Maximum design span 4 m for the stated conditions |
| Supplier-B@7 / Beam | Maximum design span 6 m for the stated conditions |
| Candidate class | Position R requires a 5 m span but refers to unqualified `Beam` |

Both definitions may exist, but importing B last does not select it. The
unqualified reference is unresolved. Explicitly qualifying R's reference as
Supplier-B@7 / Beam resolves the selection ambiguity; separate checks must still
establish that its full requirements and interfaces suit the design.

If the importer also imposes Supplier-A@2's 4 m constraint on R, qualification
does not resolve the incompatible 5 m requirement. Reject the composition until
the design is explicitly revised. An author cannot silently merge properties
from A and B or claim A's approval for a newly derived hybrid.

**Check:** reversing import order gives the same unresolved or resolved outcome.
Name resolution and engineering compatibility are distinct checks. An exact
duplicate dependency can resolve to the same original definition without
inventing a new class or choosing a newer revision.

## 7. Extend a building from three bays to five

This example is independent of the previous scenarios. `ExpandableClass@1`
describes three bays. Buildings E and F both adopt it, but each has its own
realizations of those class positions. The labels below are illustrative stable
keys, not a prescribed identifier or reference-designation syntax.

| Class-position identity | Designation in class revision 1 | Designation in class revision 2 | Continuity decision |
| --- | --- | --- | --- |
| p-a | Bay 1 | Bay 1 | Unchanged |
| p-b | Bay 2 | Bay 2 | Unchanged |
| p-c | Bay 3 | East Bay | Same position, renamed; no geometric change |
| p-d | Not present | Bay 4 | New position |
| p-e | Not present | Bay 5 | New position |

`ExpandableClass@2` adds the two bays beyond the existing arrangement. This
example assumes an engineered extension that leaves the three existing pod
installations physically unchanged; it does not establish structural feasibility.
Each bay has one pod position for this illustration. Structural member positions
and their inventories are omitted rather than assumed absent.

| Building E position identity | Building-E@1 design reference | Building-E@2 design reference | Occupant after extension |
| --- | --- | --- | --- |
| e-a | ExpandableClass@1 / p-a | ExpandableClass@2 / p-a | Physical pod E1, unchanged |
| e-b | ExpandableClass@1 / p-b | ExpandableClass@2 / p-b | Physical pod E2, unchanged |
| e-c | ExpandableClass@1 / p-c | ExpandableClass@2 / p-c | Physical pod E3, unchanged; displayed designation now East Bay |
| e-d | Not present | ExpandableClass@2 / p-d | Physical pod E4, newly installed |
| e-e | Not present | ExpandableClass@2 / p-e | Physical pod E5, newly installed |

Before the extension, Component-E1@1 through Component-E3@1 record installation
at E/e-a through E/e-c. Component-E4@1 and Component-E5@1 record storage. Their
physical identities and component-class references are independent of these labels.

The accepted set Extension-1 records Building-E@2 explicitly adopting
ExpandableClass@2, the resulting five-bay configuration, continuity decisions and
work/inspection evidence. It also records Component-E4@2 and Component-E5@2 moving
from storage to E/e-d and E/e-e. Existing component records still reference the
same stable building positions; E1, E2 and E3 need no new revisions solely because
the building adopted a new class revision or displayed a new designation. The
building retains the component revisions supporting those unchanged installations.
If actual extension work changes their condition, support or other recorded
circumstances, those components do require appropriate new revisions and checks.

Building-F@1 continues adopting ExpandableClass@1 with three distinct building
positions f-a, f-b and f-c. These realize the same class positions as E originally
did, but are not E's positions and have their own physical occupants. Publishing
ExpandableClass@2 or Building-E@2 does not update F.

For later reconfiguration, renaming preserves identity; movement/modification
requires an explicit continuity decision. Splits/merges create new identities
linked to predecessors, and retired position identities cannot be reused. Those
rules do not imply that a component occupying a retired position is itself retired.
This example does not implement every split, merge or structural transformation.

**Check:** E has five realized bays while F retains three. The renamed bay keeps
both its class-position identity and E realization identity. New bays gain new
identities. Name-based matching must not join E/e-c to F/f-c or infer a physical
component change. Validate only the declared illustrative scope, not an invented
complete inventory of structural works.

## 8. Verify an installed connection

This and the following scenarios extend the conceptual architecture only. They
are not additions to the executable 2.0.0 fixtures or claims of supported XML.

A class document expresses the intention that correct engagement of a critical
connection must be verifiable. The qualified design process subsequently defines
requirement R in Class@2, including an appropriate verification method and acceptance
criteria. No method or engineering values are invented by this example.

Building G records a particular installed relationship between physical components
U and V. Report E identifies the inspected relationship, relevant configuration,
observation, method and observer. An assessment identifies Class@2/R and explains
what E establishes and any limitations. The responsible party records its scoped
acceptance separately from the observation and assessment.

E may be referenced by the building and both component records without copying
the report. The component references preserve relevant history; they do not imply
that E qualifies either item for every future connection. A connector's manufacturing
certificate or a design qualification test supports different claims from E.

**Check:** both participants, installation context, exact requirement and decision
scope are identifiable. Failed or inconclusive verification remains visible.
Removing and reinstalling U and V requires consideration of the new installation,
even if the positions and physical identities are unchanged.

## 9. Change a requirement without rewriting an assessment

Report E supports an assessment against Class@2/R. Class@3 revises R materially.
Publishing Class@3 neither changes the building's adopted design nor retrospectively
turns E into evidence of satisfaction of the revised requirement.

If the building adopts Class@3, the responsible assessor determines whether E can
support the revised requirement, whether additional evidence is needed, or whether
the matter remains unassessed. An explicit assessment can reuse E where justified.
An unrelated editorial change need not cause another physical inspection.

**Check:** the original conclusion remains reproducible against Class@2/R. Any new
conclusion identifies Class@3/R and its basis. No conformity status is inherited
merely because the requirement has the same continuing identity.

## 10. Discover adverse evidence after installation

Building G retains Component-U@4 as the revision supporting accepted installation.
A later inspection recorded with Component-U@5 identifies a defect relevant to
continued use. The installation reference remains a truthful historical reference;
it must not cause an application to conceal the later finding when presenting
current condition or fitness.

The relevant parties assess the finding and record decisions, restrictions and
any resulting building assessment revision. Merely recording the finding is not
evidence that it has been resolved. An expired or withdrawn approval remains in
history with its later status; its original contents are not edited away.

**Check:** historical and current views answer different questions. A current view
discloses the adverse or unresolved finding; failure to discover later evidence
cannot be treated as proof that none exists. This scenario does not prescribe
inspection intervals, remedies or an automated notification service.

## 11. Reuse with shared evidence and destination-specific acceptance

Component U is removed from G and proposed for Building H. Its immutable manufacture,
inspection and repair records remain associated with U. H may reference those same
artefacts, but their scope and applicability must be assessed against H's adopted
requirements, intended use and relevant conditions. Previous acceptance in G is
not acceptance in H.

The assessment may conclude that existing evidence is sufficient, require additional
work, record a failure, or remain inconclusive. Any required replacement of consumable
parts and its verification is determined by the qualified specification, not guessed
from the fact that the main component is reusable. Client acceptance, engineering
decisions and jurisdictional approvals retain their separate scopes; none is an
ExoSett-issued design approval.

**Check:** physical identity and history travel with U, while the destination's
assessment and acceptance are explicit. Missing evidence is disclosed. Shared
artefacts are referenced without treating their previous use as blanket approval.

## Outcomes for review

These scenarios require immutable, qualified references and clear snapshot
assertions, but do not require an event-sourcing platform, signature implementation
or inheritance. Publication sets above are explanatory bindings of revisions;
their representation is deliberately open.

The [2.0.0 plan](implementation-plan-2.0.0.md) mapped the original seven scenarios
to acceptance cases; the prototype contract and findings record the implemented
choices. Scenarios 8–11 leave requirement granularity, relationship identity,
assessment representation and evidence discovery open. They require further review
before any new executable fixtures or contract changes are proposed.
