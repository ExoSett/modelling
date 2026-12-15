# ExoSett Data Model

The ExoSett Data Model describes the information we keep about ExoSett systems
and how records fit together over time. It is independent of file formats,
applications and external data models. See the [project architecture](../README.md#project-architecture).

For example, a **bay** is a three-dimensional position within a frame's grid.
An accommodation bay can receive a pod. The data model lets us distinguish
three questions about that arrangement.

- **Building Class Document** — Where does the design provide a position for a pod?
- **Building Instance Document** — Which pod, if any, occupied that position in a particular building at a recorded time?
- **Component Instance Document** — What happened to that same pod before installation and after removal?

A replacement changes the recorded assignment while the position can retain
its identity. Each pod keeps its own history.

The [stable 2.0.0 format](format-2.0.0.md) implements part of this architecture.
The [1.x format](format.md) is deprecated and remains available for compatibility.

The aim is to distinguish reusable engineering definitions from records of
physical buildings and components. This is an evolutionary step, not a complete
lifecycle-management system. Engineering practice, external research and use
will drive further revisions. See the [worked examples](data-model-examples.md)
and [standards mapping](data-model-standards.md).

## Purpose, design intentions and responsibility

ExoSett expresses design intentions and provides an information framework through
which responsible parties can define requirements, develop implementations, and
record evidence, assessments and approvals throughout a building's and its
components' lives. ExoSett itself does not confer engineering or regulatory approval.
This architecture supports the transition from an idea explored through Sketch
to a resourced project engaging qualified professional help.

A competent ExoSett design is expected to address four complementary considerations
within its declared scope:

- **Design for Assembly:** safe, reliable and efficient assembly.
- **Design for Inspection:** establishing correct installation, condition and
  continued fitness for use.
- **Design for Disassembly:** safe separation without unacceptable damage.
- **Design for Reuse:** assessment, acceptance and redeployment where appropriate.

These expectations apply to frames, pods, connections, service interfaces, fire
protection and other relevant systems. Addressing them means explaining their
application and limitations, including unresolved matters. It does not mean that
every constituent must be reusable or that all four have already been satisfied.
Replaceable fasteners, seals or protective layers may have different reuse limits
from the assembly they serve. Assembly and disassembly also involve intermediate
states whose safety and verification need professional consideration.

Ease of assembly or disassembly does not establish ease of verification. For
example, correct engagement of a critical connection must be capable of
verification; visibility alone need not establish engagement. This is a design
intention. Qualified engineers and relevant specialists develop the specification
(methods, acceptance criteria and inspection provisions) and physical/procedural
implementation. ExoSett does not prescribe those details or claim validated
engineering through this architectural statement.

Conformity should not merely be achievable; it should be demonstrable throughout
the life of a building and its components. Demonstration concerns identified
requirements, subjects, lifecycle stages and conditions of use. It requires
appropriate continuing processes, not an assumption that an old inspection proves
the present condition. Design intent, qualified specification and implementation
must remain distinguishable, with maturity and unresolved questions made explicit.

## Requirements, evidence, assessment and acceptance

Distinguish four concepts without prescribing their serialization:

| Concept | Meaning |
| --- | --- |
| Requirement | What is required, for which subject and circumstances, including how satisfaction is to be established where specified |
| Evidence | Identified observations, measurements, reports or other supporting material, with scope and provenance |
| Assessment | A conclusion reached by evaluating evidence against identified requirements for a particular subject and context |
| Acceptance or approval | A responsible party's decision within its stated authority, purpose, scope and conditions |

Evidence does not interpret itself. A completed work record does not necessarily
establish restored performance, and an assessment does not itself authorise use.
Failed, inconclusive, unavailable and conflicting evidence must remain expressible.
A collection of favourable reports is not proof that all applicable requirements
have been addressed; completeness is relative to a declared scope and purpose.

Mandatory acceptance requirements establish eligibility. Optimisation criteria
compare otherwise acceptable alternatives: cost, speed or ease of removal cannot
compensate for failure of a mandatory safety requirement. An unassessed requirement
is not a demonstrated pass. One characteristic may have both a mandatory minimum
and an optimisation objective. A recorded departure is distinct from an authorised
departure; the relevant authority and decision must be identifiable.

## Three principal document concepts

| Document | Responsibility |
| --- | --- |
| Building Class Document | Reusable geometry, dimensions, structural arrangements, component classes, design positions, interfaces, service definitions, rules, tolerances and design approval references |
| Building Instance Document | One physical building: adopted design basis, position assignments, site configuration and approvals, actual routing, commissioning, modifications, assessed conformity and deviations |
| Component Instance Document | One physical component: identity, class/revision, manufacture, certification, inspections, condition, deployment, storage, repair, refurbishment and reuse |

Component classes belong in Building Class Documents. There is no fourth
principal category for component-class documents. Evidence, certificates and
publication records may support these three concepts without becoming additional
principal domain categories.

These responsibilities are not exclusive containers. Class documents define or
import reusable requirements, verification provisions and acceptance criteria;
they may also reference evidence qualifying a design. Such design evidence does
not prove conformity of every manufactured item or installation. Building records
identify the adopted requirements and additional site-, use- or project-specific
obligations as well as their assessments and evidence. Component records retain
manufacturing and subsequent condition evidence across deployments. Distinguish
the source of a requirement from its adoption for a particular application.

Shared reports and certificates may be retained once as immutable supporting
artefacts, with scoped references from several documents. Each use must identify
what the evidence supports; reference reuse does not transfer approval automatically.
Distinguish an interface definition, a separately identified physical connector,
and the installed relationship between components. Engagement evidence concerns
the installed relationship and configuration, not either component in isolation.
Removing and reinstalling the same items creates a new installation situation.
The representation and identity of such relationships remain open.

A Building Class Document Fragment is an informal description of a document
with limited scope, such as a beam specification or pod interface. It uses the
same class-document schema and semantics as a complete building definition. It
can be complete for its declared purpose without defining a whole building.
Importing fragments does not by itself make the resulting building complete or
approved.

Distinguish structural validity, resolved dependencies, suitability for a
declared purpose, and engineering approval. A valid fragment need not describe
all building systems. Conversely, omitting required information for its stated
purpose is not excused by calling it a fragment.

## Identities and relationships

| Identity | Meaning |
| --- | --- |
| Document identity | The continuing record across revisions; independent of its filename or host |
| Revision identity | One immutable version of that record; distinct from the schema version |
| Class-definition identity | A definition within a class document; interpretation also identifies the containing immutable revision |
| Class-position identity | A continuing design occurrence within a class-document lineage; distinct from its name and coordinates |
| Building-position identity | One building's realization of a design position; distinct from realizations in other buildings |
| Reference designation | A designation within a stated system/revision; it may change without changing position identity |
| Physical-component identity | The enduring identity of a manufactured item, independent of its document revisions or current building |

An instance adopts a particular Building Class Document revision as its design
basis. Its assignment relates a building-qualified position to a physical
component and the component revision used as evidence for that assignment.
The component in turn identifies its class definition and exact design revision.
The same design position can be realized in many buildings: a bare position name
is not globally unique. Replacement changes the occupant without changing that
position's identity.

Renaming or renumbering alone does not create a new position. Moving or modifying
a position requires an explicit continuity decision. Splitting or merging creates
new position identities with predecessor relationships; removal retires an identity
and it must not be recycled. These are position rules, not physical-component
repair identity rules. Continuity must not be inferred from matching names or
coordinates. A building explicitly adopts a new class revision and maps its own
positions to it; other buildings remain on their previously adopted revisions.

Design basis, assessed conformity and approved deviations are separate. Adopting
a design is not proof of conformance. Positions can be unfilled or their occupants
unknown; those are different assertions. A component may be in storage or repair
with no current building assignment. Assemblies may contain separately identified
components; detailed membership and identity rules are deferred.

External physical identifiers should retain their issuing scheme and context.
The illustrative labels used here are not an ExoSett identification scheme.
Storage addresses, tag technologies and classification codes do not replace
physical identity.

## Imports and composition

Imports select an exact immutable class-document revision and the definitions
required from it. The resolved transitive dependencies must also be immutable.
A mutable discovery service may help find a revision, but `latest` cannot be the
meaning of an issued design dependency. Historical interpretation must retain
access to the dependency contents and the applicable schema and semantic rules.
Storage location alone does not establish immutability or integrity.

Importing makes definitions available; explicit use references determine which
definitions participate in the design. Importing a library does not install or
instantiate all its contents.

Composition connects imported definitions to local positions, interfaces and
requirements. Qualified references or explicit aliases distinguish definitions
with similar names. Import ordering and chronology never determine precedence.
An importer must explicitly select between alternatives, establish a compatible
composition, or remain unresolved. Renaming cannot resolve an engineering
contradiction. Changing a definition creates a new definition/revision with
provenance; it does not rewrite the imported original or inherit its approval
automatically.

Inheritance is deferred. Imports and composition cover the initial examples
without introducing override or substitutability rules. Resolution details,
including cycle handling and definition export boundaries, require decisions
before schema implementation.

## Immutable snapshots and time

Each issued revision is immutable. A Building Instance or Component Instance
revision records assertions about a physical state, not a guarantee of reality.
History consists of successive snapshots with supporting evidence and change
explanations where useful; no internal mutable event log is required.

Distinguish these times when relevant:

- **Effective time:** when the described physical state or change applies.
- **Observation time:** when someone inspected or measured it.
- **Recording time:** when that information entered the record.

Publication/acceptance can occur later under the project's process. Precision
and uncertainty should be stated rather than invented. A new revision may correct
an earlier assertion without recording a new physical operation. Preserve the
superseded revision and identify what is corrected, the evidence and the reason.
Revision order therefore need not equal effective-time order.

Snapshots alone cannot recover an operation whose before/after configuration is
identical. A remove–repair–reinstall operation needs intermediate snapshots or
supporting work evidence, even if the component ends in the same position.

The existing [versioning policy](versioning.md) keeps schema versions separate
from project history. Git remains useful, but branch names and movable tags are
not immutable revision identities. Retention, access and acceptance of a history
are project responsibilities; a merge does not itself establish engineering
agreement. Physical change and format migration are also distinct.

## Evidence applicability over time

A continuing requirement identity is distinct from its immutable definition at
the time of assessment. Evidence and assessments must identify the exact applicable
definitions, subject and relevant configuration/state. An immutable document
revision and an unambiguous requirement address may suffice; a separate versioning
system for individual requirements is not mandated.

Scope and provenance include the relevant observer/assessor, method, circumstances
and limitations. Reliance may be bounded by time, use, exposure, physical change or
other conditions; this is distinct from effective, observation and recording time.
The physical item must be reliably associated with its record. Missing identity,
history or scope must be visible rather than inferred from a plausible match.

Evidence can remain applicable across document revisions when the relevant subject,
requirements and conditions remain suitable. Unrelated edits need not force new
inspection. A changed requirement or configuration must not silently acquire an
old conformity conclusion: continued applicability needs an appropriate recorded
basis or reassessment. Reuse in another building retains the component's history
but requires consideration of the destination's requirements and conditions.

Expiry, withdrawal, supersession and correction have different meanings. A historic
measurement remains an observation after a certificate expires; supersession does
not necessarily mean it was false. Preserve original records and associate later
status or assessment records with them. Retention, access permissions and continuity
of evidence availability are necessary alongside integrity and immutable references.

## Checks, approvals and signatures

People inspect, check, approve and accept responsibility. The model supports
identity, provenance, traceability and correction rather than attempting to
replace those processes. Record the relevant author/observer, evidence, subject
and scope so that checks and signatures can be meaningful. Errors remain possible.

Project approvals form a web of scoped responsibilities, including the client,
local jurisdiction authorities, regulators, inspectors, engineers and other
relevant specialists. Their respective authority depends on the project and
jurisdiction; this architecture does not impose a universal approval ladder.
Client acceptance and regulatory approval address different obligations, and one
decision need not replace another. Record who decided what, for which purpose,
under what authority and conditions. ExoSett is a source of ideas and an information
framework, not the project's design authority. Any applicable ExoSett patent
licensing or fee arrangements are separate from engineering and regulatory approval.

Design approvals concern identified definitions or design revisions. Site
approvals concern a building and specified configuration; inspections and
certificates concern physical components and the relevant state/evidence.
Approval conditions, departures and assessment status must not be reduced to an
unqualified assertion that everything is approved. Approval of a beam alone does
not approve its use in every building.

Definitions and approval subjects need unambiguous revision-specific addresses
so that portions of a class document could later be signed independently. XML
canonicalization, key handling, signature formats and whether signatures cover
imported content are deferred. No signature implementation is specified here.

An immutable historical approval can subsequently expire or be withdrawn.
Preserve the original assertion and associate later status evidence; do not edit
the historical design to erase it. Evidence may refer to a revision from outside
that revision, avoiding a requirement for a document to contain its own final
hash or a signature over itself.

## Coordinated revisions

Installation/removal affects the building and each physical component involved.
A batch may publish one resulting building snapshot and corresponding snapshots
for all removed and installed components. Project discipline determines when
those records are prepared and accepted.

A consistent published set must make its preceding and resulting revisions,
affected positions, effective times and supporting operation/evidence identifiable.
The building and component records must agree about deployment at the stated
time. Incomplete coordination should be visible, not silently presented as an
accepted complete set. Checks should identify incompatible concurrent assignments
and unresolved competing updates for human resolution.

The examples use a simple publication-set table, not a proposed transaction
protocol. A repository commit may bind a local set; cross-repository coordination
needs an agreed publication reference. Storage, signing and automated transactions
are deferred. Avoid requiring mutually referencing documents to embed each
other's content hashes; an external binding or independently assigned revision
identities can avoid that circularity.

A later component inspection need not force every referencing building to gain a
revision. The building can identify the component revision supporting its accepted
installation; later component evidence remains separately discoverable. Processes
must determine when new evidence changes the accepted building state or assessment.

Applications presenting current condition or fitness must consider relevant later
adverse evidence and withdrawn approvals, even while the building retains its
historical installation reference. Historical reconstruction and current assessment
are distinct uses of the record. How later evidence is discovered, evaluated and
acted upon remains a process and implementation question.

## Information and presentation

The ExoSett documents collectively constitute the database: authoritative documents,
their declared relationships and referenced evidence form the information record.
Rendering and presentation are orthogonal to that record. Derived indexes, caches
and database services may support access without replacing its authority or provenance.

Different applications may present subsets for engineers, manufacturers, site
operatives, inspectors or building managers, graphically, textually or otherwise.
Users should not need to understand XML. The data model should not be
shaped unnecessarily around any one application's interface or rendering assumptions.
Applications must disclose the scope of their interpretation and distinguish
unknown, unsupported or unassessed information from a satisfactory result. A partial
view must not present itself as a complete conformity assessment.

## Existing model and Sketch

The deprecated 1.0.0 XML distinguishes local module types from module placements,
explicit units from counts, module envelopes from bay dimensions, and core from
application data. Preserve these useful distinctions.

Its limitations are mandatory frame pairs, local
`xs:ID`/`xs:IDREF` references, descriptive rather than resolvable design references,
and absence of physical assignments and lifecycle records. Existing placements
must not be migrated into assertions of manufactured or installed assets without
evidence. The nested service-frame-per-pair assumption also needs review: Sketch
can depict a shared service frame, but currently exports two frame records.

Sketch creates and edits outline building class definitions. Like other
[modelling tools](modelling-tools.md), it should preserve the identities of
continuing objects when editing a saved document. The current 1.0.0 writer
reconstructs a document from supported Sketch settings and generates identifiers
again. Loading a document therefore gives no guarantee that a subsequent save
will preserve its identifiers or all of its contents.

## Findings and review checkpoint

The [worked scenarios](data-model-examples.md) support the three concepts.
They expose no need for a fourth component-class category or an internal mutable
event log. They do expose distinctions that schema work must preserve: qualified
positions, physical identity, correction versus physical change, and explicit
agreement between related snapshots.

### Original prototype decisions

The following questions guided the bounded prototype; its contract and findings
record the implemented choices. They do not authorise expansion of that contract.

1. Choose the representation of document/revision/definition references and
   external physical identifiers after the focused standards investigation.
2. Define fragment scope declarations, required information and validation levels.
3. Specify import resolution, qualification, conflicts, cycles and dependency retention.
4. Define assignment cardinality and assembly/shared-frame relationships for the
   first supported cases, including position continuity across class revisions.
5. Choose minimal time, correction, provenance and publication-set fields; define
   how pending versus accepted coordinated records are distinguished.
6. Follow the [versioning policy](versioning.md) for legacy 1.x documents and
   explicit schema selection. Incompatible semantic changes require
   the existing major-version policy, not silent reinterpretation.

### Safely deferred

Inheritance; digital signatures; comprehensive approval workflows; automated
cross-organisation transactions; detailed repair/split/merge identity policies;
complete service and structural engineering vocabularies; full standards
conformance; and a complete lifecycle-management application. Record limits when
a scenario exceeds the initial supported scope.

### Requirements and evidence review boundary

Document the four design considerations, scoped responsibilities, the distinction
between requirements/evidence/assessment/acceptance, immutable traceability and
presentation independence now. These are architectural intentions beyond the
2.0.0 release, not new semantics for its existing XML fields or validation.

Leave requirement granularity, installed-relationship identity, shared assessment
representation, evidence discovery and applicability decisions explicitly open.
Use worked scenarios to refine them before selecting a representation. Qualified
specialists must determine verification methods, acceptance criteria, inspection
provisions, permissible damage, reuse qualification and applicable approval powers.
Defer new schemas, detailed engineering vocabularies, signatures, automated
reassessment and workflow engines to separately scoped implementation work.

The research stimulus was Ahmed, Gkantou and Bras,
[Design for Disassembly Performance of Inter-Modular Connections in Modular Steel Buildings](https://link.springer.com/chapter/10.1007/978-3-032-34930-9_39)
(2026). The four considerations and architectural principles here are ExoSett's
interpretation, not claims attributed to those authors. Their comparative rankings
concern conventional inter-module connections and are not qualification evidence
for ExoSett's separate accommodation pods and primary structural frame.

### Original prototype implementation sequence

This sequence records the route to the original prototype. Further
requirements-and-evidence implementation requires its own scope and review.

1. Accept or revise this architecture and the example outcomes.
2. Investigate the specific standards questions and settle the decisions above.
3. Turn the worked examples into proposed interchange fixtures, including negative
   cases, and define semantic validation independently of XML syntax checks.
4. Introduce versioned schemas and cross-document validation for that bounded scope.
5. Migrate copies of existing examples as design/configuration records, preserve
   legacy fixtures, and add compatibility tests. Do not manufacture lifecycle facts.
6. Adapt tool import/export boundaries only as a separately scoped change, following
   the existing release requirements if Sketch or website integration is affected.

The [2.0.0 implementation plan](implementation-plan-2.0.0.md) records the approved
bounded direction. See [implementation findings](prototype-2.0.0-findings.md) for
the choices made and remaining questions. The [technical release review](release-review-2.0.0.md)
records the subsequent decisions on publication sets.
