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
- The Restraint Rules button at the top-left of the main list configures up to 12 tie states. Each state selects allowed poses by body category (selecting a single pose is equivalent to forcing it), plus eye blindness/open-closed and mouth gag/open-closed/tongue effects, and native BC restraint effects: Block Hands (`Block` = no interaction with others and no outfit change/wardrobe), Block Wardrobe (`BlockWardrobe` = wardrobe/outfit changes only), No Leaving (`Freeze` = cannot leave the room, map movement much slower, standing/kneeling requires struggling, counts as restrained) and Slow Leave (`Slow` = slow-leave timer and slower map movement). `Slow` has no per-item level stored by SCA: BC computes it natively from the effect (base 1), kneeling (+1), all fours (+2), crafted Heavy/Light counts and other Slow gear; the leave delay is about 5s + 2s × level (minimum 5s). With No Leaving enabled the room exit is blocked outright and `Slow` only affects map movement. Enabling a state applies BC's native pose and effect systems, while per-pose artwork still comes from each layer's per-pose settings. The item's own SCA panel stays reachable from the item menu even while its own Block Hands effect is active so the scheme can be changed or disabled. Editor pose and eye/mouth expression buttons show the matching native BC icons and fall back to centered text when an icon is unavailable. Even with third-party "remove interaction limits" helpers active, Block Hands / Block Wardrobe / No Leaving from an SCA state still keep native BC semantics: the outer compatibility hooks only apply to this plugin's active states and leave other items alone.

Confirm saves edits; cancelling restores both texture properties and layer priority. Export, Replace and Append are at the bottom. Append fills holes first and rejects an oversized import without partially changing the item.

The edit panel's "Background removal" toggle removes a solid edge-connected background from static textures; tolerance/feather live in plugin settings. Animated images are not supported yet; see [editing](./usage-edit-panel.md).

Each layer can also use a mask to keep only the area inside it ("Keep inside mask") or cut it out ("Cut inside mask"). The source can be an image, a custom polygon, or the current character's own `BodyUpper` / `BodyLower` silhouettes (upper body, lower body, thigh, calf), which follow body size and pose; image masks use alpha and animated masks use the first frame only. Masks support independent move/scale/rotate/mirror controls, an on-preview edge outline with drag handles, and per-pose/per-expression overrides. See [editing](./usage-edit-panel.md#mask).

See [editing](./usage-edit-panel.md), [import/export](./usage-import-export.md), and [persistence/loading](../architecture.md).
