# Texture management

Each item has 18 fixed slots, six per page across three pages.

> Version compatibility: older clients keep configurations with more than 18 layers but only display/render the first 18; they do not truncate and write the data back.

- Hover a URL to preview the image used by the active pose; click it to edit the alias.
- Actions flow in order: Shown/Hidden, Edit, Trust. Empty slots put Add in the first action position.
- A red ! means the image failed to load (missing resource, network, CORS or resource limit). Hover for details. Untrusted or blocked images are never fetched just for previews.
- Tutorial is to the left of Confirm. Prev, Next and Got it have no redundant tooltip.
- The trash icon toggles delete mode. All normal slot actions are replaced by a single Delete button on occupied slots. Click individual slots to delete them quickly; click the trash icon again to leave this mode.
- Deleting a slot clears its priority while preserving the positions of later slots.
- Locked items cannot be changed without unlock permission.
- The Restraint Rules button at the top-left of the main list configures up to 12 tie states. Each state selects allowed poses by body category (selecting a single pose is equivalent to forcing it), plus eye blindness/open-closed and mouth gag/open-closed/tongue effects; enabling a state applies BC's native pose and effect systems, while per-pose artwork still comes from each layer's per-pose settings. Editor pose and eye/mouth expression buttons show the matching native BC icons and fall back to centered text when an icon is unavailable.

Confirm saves edits; cancelling restores both texture properties and layer priority. Export, Replace and Append are at the bottom. Append fills holes first and rejects an oversized import without partially changing the item.

The edit panel's "Background removal" toggle removes a solid edge-connected background from static textures; tolerance/feather live in plugin settings. Animated images are not supported yet; see [editing](./usage-edit-panel.md).

Each layer can also use a PNG mask to keep only the area inside the mask ("Keep inside mask") or cut it out ("Cut inside mask"). Masks use the alpha channel; solid black-and-white images have no effect. Use the same size and aspect ratio as the texture, otherwise the mask will be stretched. The mask follows the texture's offset, scale, rotation, mirroring and per-pose overrides; animated masks use the first frame only. See [editing](./usage-edit-panel.md#mask).

See [editing](./usage-edit-panel.md), [import/export](./usage-import-export.md), and [persistence/loading](../architecture.md).
