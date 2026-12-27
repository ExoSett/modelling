# Sketch IFC interoperability

Can an architect use a Sketch outline building class as a reference in a BIM
project? In December 2026 a reviewer linked a five-bay-wide, three-storey
frame pair into Revit 2026.3, inspected individual members and dimensioned an
elevation. Direct opening produced no visible model. **Use Insert → Link IFC
in Revit 2026.**

## Scope and evidence

The application tests below predate the service nodes, couplings and sample pod.
These are manual observations from application screenshots and tester reports.
Each model had one accommodation frame and one service frame. The
[experimental exporter](../tools/ifc-export/README.md) derives IFC4 from
Sketch's 1.0.0 XML. Keep the XML as the authoritative design record.
Current Sketch exports include a withdrawn sample pod at site level and omit
shoes, roofs and façades. Profiles, node shapes and the
gap between frames are illustrative. No engineering assessment was made.
Do not use these models for construction.

| Application | Bays wide × high | Observed result |
| --- | --- | --- |
| Blender with Bonsai | 1 × 1 | Both frames appeared in 3D. The object list distinguished named beams, columns and proxy nodes. |
| FreeCAD | 1 × 1 | Both frames appeared. The project tree showed individual members, frame nodes and the design limitations. |
| FreeCAD | 5 × 3 | Three storeys appeared. A selected service column exposed its IfcColumn class, tag and GlobalId. |
| Revit 2026.3, Open IFC | 5 × 3 | A warning indicated partial IFC4 support. No model was visible after accepting the warning. |
| Revit 2026.3, Link IFC | 5 × 3 | An initial report of a crash was followed by a successful link. A separate link failure has not been confirmed. Plan, elevation and 3D views showed the frame pair. |

The Revit beam tooltip identified `accommodation-frame-1-BY5-3` under
**Structural Framing**. The reviewer reported individually selectable beams
and columns and described making the model editable after linking. The
conversion steps and the ability to change a member's length or section
through native family parameters remain unverified. Seeing a name in Revit
does not establish GlobalId continuity across revisions.

## Reading the levels

The frame base coincided with the host project's Level 0. For this design
the bay height was 3,487 mm. FreeCAD showed storeys at 0, 3,487 and 6,974 mm.
In Revit the host project's Level 1 was at 4,000 mm. The measured 513 mm
between that level and ExoSett Storey 2 exactly matches the difference.
The linked labels appeared rounded to whole metres. Check dimensions before
drawing conclusions from labels. Retain the source elevations irrespective
of the host template or numbering convention.

## Repeating the Revit check

1. Save the Sketch XML and download IFC for the same design. Record the grid,
   dimensions, Revit build, IFC add-in version if known and project template.
2. In a blank project, follow Autodesk's [Link an IFC File](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-Model/files/GUID-DE8B322A-A507-4E03-93EC-AA21F354E43B.htm)
   instructions. Record warnings and whether the first attempt succeeds.
3. Inspect a plan, an elevation and a 3D view. Measure column centre spacing
   and storey elevations against the XML. Inspect a beam, column and frame
   node for category and name. Record any missing or duplicated elements.
4. If converting the link, work in a copy. Record the commands used, whether
   a beam can be resized or assigned another section and what happens to its
   tag and identity. Changes in Revit do not update the ExoSett documents.
5. Verify that the sample pod selects as one object, including all eight corners.
   Check the nominal dimensions and alignment with the first bay. Record whether
   the host allows copying one object and transferring the complete model.
6. In a separate working project, unload the link after transfer. Duplicate the
   pod, move copies into bays, replace a frame node and a coupling, then save
   and reopen. Record the operations that succeeded and any lost properties.

The IfcOpenShell check in `tools/ifc-export/tests/validate.py` duplicates the
pod and its geometry in memory, moves the copy into the first bay, deletes
the original and checks the frame placements after reopening. Revit transfer
and editing still require separate verification.

## Decisions after review

- Keep IFC4 and recommend linking. There is no current requirement for an
  IFC2x3 export. [Autodesk's Revit 2026 guidance](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-DocumentPresent/files/GUID-6708CFD6-0AD7-461F-ADE8-6527423EC895.htm)
  lists IFC4 for linking. The captured warning concerns Open IFC. The initial
  difficulty may have been confusion between the two workflows. Revisit a
  possible crash if it recurs with diagnostics.
- Treat storey names and numbering as presentation choices. Changing a label
  should preserve identity and elevation. This principle also applies to
  component names.
- See [Frame nodes in IFC4](ifc-frame-nodes.md) for the classification
  recommendation and a proposed Revit check.

## Awaiting evidence

The steps used to edit after linking have been requested. Record which native
parametric operations work if that information becomes available. Other
investigations can proceed independently.
