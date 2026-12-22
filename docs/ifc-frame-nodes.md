# Frame nodes in IFC4

**Recommendation for Sketch:** retain `IfcBuildingElementProxy` with
`PredefinedType = USERDEFINED` and `ObjectType = Illustrative frame node`.
Test whether users can isolate and schedule those markers in Revit before
changing the export. This recommendation applies to an outline building
class. A detailed component design may justify a different IFC entity.

## What the marker represents

An [ExoSett frame node](https://www.exosett.com/components/frame-node/) is a
structural junction at a defined address. It can be realised by one component
or several cooperating parts. Replacing a part can leave the junction and its
role unchanged. A display name can change independently of either identity.

The [1.0.0 XML used by Sketch](format.md) defines the grid. It supplies no
individual node design, fastening method or analytical behaviour. The
[converter](../tools/ifc-export/src/xml.ts) derives a 190 mm cube at each
accommodation frame grid intersection. Its tag locates the marker within
this design. Neither that tag nor its generated GlobalId establishes the
identity of a manufactured part across design revisions.

## Export convention
 In the five by three
example, six grid lines across, two faces and four horizontal planes give
48 junction positions per frame. The ExoSett example describes 48 in each
frame. Sketch draws only the accommodation markers. The
[IFC export](../tools/ifc-export/README.md#nodes-and-required-couplings)
adds the service markers and one required coupling per facing pair, including
base and top. This gives 96 nodes and 24 coupling markers. Each connection
indicates a design requirement. The Building Designer and team determine
the physical implementation. These markers do not form a parts inventory.

## IFC meaning and Revit categories

The [Revit 2026.3 review](ifc-interoperability.md) reported Generic Models
for nodes. The table compares IFC4 definitions with the default class mappings
in [Autodesk's Revit 2026 importer source](https://github.com/Autodesk/revit-ifc/blob/f47e5de584124c0fe192e073a1de871bf4429128/Source/Revit.IFC.Import/Utility/IFCCategoryUtil.cs#L401-L489).
Only the proxy result was observed for nodes. The other categories are
predictions. Importer versions and project mapping settings can affect them.

| IFC4 entity | Use when the source describes | Revit default |
| --- | --- | --- |
| [IfcBuildingElementProxy](https://standards.buildingsmart.org/IFC/RELEASE/IFC4/FINAL/HTML/schema/ifcsharedbldgelements/lexical/ifcbuildingelementproxy.htm) | An indicative element without a more specific product definition, as here | Generic Models |
| [IfcDiscreteAccessory](https://standards.buildingsmart.org/IFC/RELEASE/IFC4/FINAL/HTML/schema/ifcsharedcomponentelements/lexical/ifcdiscreteaccessory.htm) | A specific accessory such as a connecting bracket | Specialty Equipment |
| [IfcElementAssembly](https://standards.buildingsmart.org/IFC/RELEASE/IFC4/FINAL/HTML/schema/ifcproductextension/lexical/ifcelementassembly.htm) | Several defined parts aggregated into a junction assembly | Generic Models |
| [IfcMechanicalFastener](https://standards.buildingsmart.org/IFC/RELEASE/IFC4/FINAL/HTML/schema/ifcsharedcomponentelements/lexical/ifcmechanicalfastener.htm) | An individual mechanical fastening such as a bolt | Specialty Equipment |
| [IfcFastener](https://standards.buildingsmart.org/IFC/RELEASE/IFC4/FINAL/HTML/schema/ifcsharedcomponentelements/lexical/ifcfastenertypeenum.htm) | A fastening such as a weld or adhesive joint | Structural Connections |

Choosing IfcFastener solely to obtain Structural Connections would assert a
fastening that Sketch never specified. An
[IfcStructuralPointConnection](https://standards.buildingsmart.org/IFC/RELEASE/IFC4/FINAL/HTML/schema/ifcstructuralanalysisdomain/lexical/ifcstructuralpointconnection.htm)
belongs in a structural analysis model and requires point topology. The
illustrative solid supplies no such analysis model.

## Smallest useful Revit check

1. Use the [three by two example](../tools/ifc-export/src/frame-3x2.xml)
   and the existing IFC4 exporter. Link the file in a blank project with
   default mappings. Record the Revit build and IFC add-in version.
2. Inspect one node. Record which fields expose its name, tag, object type
   and GlobalId. Try to hide just the nodes and to list them in a schedule
   including linked elements. Check for 24 markers in each frame,
   12 required couplings, 60 beams and 32 column segments. Verify that an unrelated Generic Model
   remains visible when hiding the nodes.
3. If the markers cannot be isolated, identify which fields were missing.
   In a separate test project, check whether
   [IFC Options before linking](https://help.autodesk.com/cloudhelp/2026/ENU/Revit-Model/files/GUID-DE8B322A-A507-4E03-93EC-AA21F354E43B.htm)
   can target these markers alone. Avoid remapping every proxy in a shared
   project. Record any effect on other proxies and restore the original
   settings.

Check whether the ExoSett_Outline Role property can distinguish the three
marker roles. Record whether connectivity is accessible independently of the
marker geometry. A category change alone would establish neither connection behaviour
nor native parametric editing.
