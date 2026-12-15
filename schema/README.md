# ExoSett schemas

Use **2.x** for new model development. See the [2.0.0 format contract](../docs/format-2.0.0.md).

| Entry schema | Documents | Status |
| --- | --- | --- |
| [Model 2.0.0](exosett-model-2.0.0.xsd) | Building class, building instance and component instance | Stable |
| [Publication 2.0.0](exosett-publication-2.0.0.xsd) | Publication set coordinating related revisions | Stable |
| [Model 1.0.0](exosett-model-1.0.0.xsd) | Combined building specification used by Sketch | Deprecated (1.x) |

Select the schema using the document namespace, root and declared
`formatVersion`. Both model generations share a namespace. Continue to validate
1.0.0 documents against their original schema. See the [versioning policy](../docs/versioning.md).
