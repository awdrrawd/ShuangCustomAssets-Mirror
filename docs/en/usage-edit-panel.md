# Edit Panel Details

After entering layer editing, the right panel shows all adjustable parameters.

## Panel Layout

```
┌──────────────────────────────────────────────────────┐
│ Edit Layer 1                                          │
│ Auto-previews on change; click checkmark to return    │
├──────────────────────────────────────────────────────┤
│ Texture  [_________URL_________] [Trust]             │
│                                                       │
│ [Move]                                               │
│ [Background removal]                                 │
│                                                       │
│ X Offset  [-] [___] [+]                              │
│ Y Offset  [-] [___] [+]                              │
│ Mirror    [Horizontal] [Vertical]                    │
│ Scale %   [-] [___] [+]                              │
│ Rotation % [-] [___] [+]                             │
│ Opacity % [-] [___] [+] [====slider====]            │
│ Layer Priority [-] [___] [+]                         │
│                                                       │
│ Current pose: Box Tie + Kneel  [Per-Pose: Off]       │
├──────────────────────────────────────────────────────┤
│ [Confirm]  [Delete]               (top-right)        │
└──────────────────────────────────────────────────────┘
```

## Texture URL

Enter the full image URL (must start with `https://`).

Requirements:
- The image server must support CORS (Cross-Origin Resource Sharing)
- Recommended hosts: GitHub Pages, jsDelivr CDN, a self-hosted static server
- `http://` is not supported (non-encrypted)

The image is preloaded automatically when the URL changes, and the preview refreshes once loading completes.

## X Offset / Y Offset

Controls the horizontal/vertical displacement of the texture relative to the item's anchor point.

- The number box supports direct input and mouse-wheel adjustment
- The `[-]` `[+]` buttons support click and **long-press acceleration**
- The longer you hold, the faster the step speed

## Move Button

Click "Move" to toggle drag mode:
- When on (green), **hold and drag** in the left character preview area to move the texture directly
- X Offset and Y Offset update in real time while dragging
- Click "Move" again to exit drag mode

> Drag mode is more intuitive than typing offsets manually — great for initial positioning.

## Mirror

Two toggle buttons; click to flip:
- **Horizontal**: flips the image on its central vertical axis
- **Vertical**: flips the image on its central horizontal axis

Green = flip enabled, white = no flip. Both directions can be enabled at once.

## Background Removal

Each layer can enable "Background removal" independently: it turns the solid background connected to the image edges into transparent pixels.

- Static images only (PNG / JPEG / WebP, etc.). GIF / APNG / animated WebP keep playing normally and show a hint when the toggle is enabled.
- Tolerance and feather are **global settings** under Settings → Image Controls → Background removal:
  - **Tolerance** 0–255: higher values remove more near-background pixels.
  - **Feather** 0–8: softens the cutout edge with a semi-transparent transition.
- Only edge-connected areas are removed; enclosed same-color regions inside the subject are preserved. For enclosed background holes, use the texture studio's magic wand with "contiguous" off.
- Images whose border already contains transparency are skipped, so subject colors touching the edge are not mistaken for background.
- Processing runs once per image on the local machine and is cached; it does not repeat every frame. On failure the original image is shown instead of leaving a blank layer.
- Complex backgrounds, gradients, shadows or hair edges are better handled by manual cutout in the texture studio and uploaded as a transparent PNG.
- Per-pose overrides can also override this toggle.

## Mask

Each layer can have its own mask, adjustable like a normal texture:

- Click the "Mask" button in the edit panel to open the mask subpage; return to the layer page to keep adjusting offset, scale and other parameters.
- The "Shape" row offers **Image / Custom / Body parts**:
  - **Image**: enter a transparent PNG URL (trust its domain or use unrestricted mode) or use the first frame of an animated image.
  - **Body parts**: click "Choose parts" to open the multi-select page. Pick any combination of Head, Upper body, Lower body, Thigh, Calf, Left arm, Right arm, Left hand, Right hand, Feet — one side alone or both sides together. Each selected part reads the current character's matching game AssetGroup artwork (`BodyUpper` / `BodyLower` / `Head` / `ArmsLeft` / `ArmsRight` / `HandsLeft` / `HandsRight`) and draws it at its game coordinates into one merged mask; body size, pose and body mods are followed automatically. Thigh/Calf/Feet are cropped from `BodyLower` by the current standing/kneeling pixel bands. Changing parts resets the mask controls below and re-aligns the mask to the character. If a selected `BodyLower` part is missing in full poses (Hogtied / All Fours), the status shows "This part is unavailable in this pose" and the whole texture layer is hidden (no fallback to the unmasked texture); choose another part/source for that pose.
  - **Custom**: starts with a rectangle. Click "Redraw shape", then click the character preview to add vertices; double-click or "Finish drawing" closes it. Drag blue vertices to reshape and right-click a vertex to remove it; "Redraw shape" starts over.
- While on the mask page the left preview shows the mask edge outline plus a dashed box and round/square handles: drag to move, drag corner/edge handles to scale, drag the top round handle to rotate. Body-part presets start at 0 offset and 100% scale and sit directly on the character's matching parts. The first edit or opening an image mask converts "Follow texture" to independent transform without changing the current look; click "Follow texture" to restore the old coupled behavior.
- Independent transform provides numeric fields + `[-]`/`[+]` steppers for X/Y offset, scale X/Y (with aspect lock), rotation and horizontal/vertical mirroring; values are saved on the current edit target (global or per-action override).
- Both modes work with every source:
  - **Keep inside mask**: only show the area covered by opaque mask pixels.
  - **Cut inside mask**: cut the area covered by opaque mask pixels out of the texture.
- Image masks use the **alpha channel**: solid black-and-white images have no effect. Use the same size/aspect ratio as the texture. While loading/failed/untrusted/too large (side over 8192 or over 16,777,216 pixels), the layer is not drawn and the status line explains why; "Hide guard" keeps the original outfit.
- Click "Clear mask" to remove the layer's mask source and reset its independent transform; click "Back to edit panel" to return. Mask changes are saved with the layer's "Confirm".

## Scale %

Controls the texture size as a percentage. 100% = original size.

- `[-]` `[+]` buttons step by 1
- Long-press to accelerate

## Rotation %

Controls the texture rotation angle (degrees).

- `[-]` `[+]` buttons step by 1
- Positive = clockwise, negative = counter-clockwise

## Opacity %

Controls the texture opacity (0–100).

- `[-]` `[+]` buttons step by 1
- A **slider** on the right allows quick dragging
- 0 = fully transparent (invisible), 100 = fully opaque

The number box and slider stay in sync — adjusting either updates the other.

## Layer Priority

Controls the render order of this layer on the character (−99 to 99).

- Smaller value = further back (bottom), larger value = further front (top)
- Syncs with BC's native Layering interface
- `[-]` `[+]` buttons step by 1
- In the global view this edits the layer's global priority; editing it inside a pose/action's unique config overrides only that action (e.g. priority 20 for one pose while other poses inherit the global value). Creating a unique config inherits the current global priority.

> This is independent of the layer index. The layer index determines edit order; priority determines render order. Action-level priority is applied temporarily while sorting that character only; it is never written into the item as a dynamic value or synced to the server.

## Confirm & Cancel

- **Confirm** (top-right checkmark): save the current layer config and return to the list
- **Delete** (bottom-right trash): delete the current layer and return to the list
- **Direct exit** (closing the dialog): discard this edit and restore the original config

> Parameter adjustments during editing are local preview only. Only after clicking "Confirm" are they written to the item property, and only after "Confirm & Exit" are they synced to the server.
