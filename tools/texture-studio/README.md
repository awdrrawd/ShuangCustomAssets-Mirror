# SCA 贴图工坊

Standalone browser workbench for the ShuangCustomAssets texture layers. It edits the source image, aligns it against BC's 500 × 1000 character canvas with SCA's exact render formula, and exports a v8 SCA JSON config (preserving all mask fields—image/preset/custom shape and independent transform—on import/export).

## Run

```bash
npm run studio
```

Opens `http://localhost:8081/`. No build step and no dependency on the game or the plugin bundle. The page is a static ES-module app; opening `index.html` directly from disk will not load ES modules, so use the local server.

## Default model reference

The studio does not bundle Bondage Club art. Open `capture.html` (top bar: “默认模型参考”), then drag either bookmarklet link to the browser bookmarks bar and run it on a BC page. The script creates a temporary `SIMPLE` character from the client's own assets, renders BC's visible 500 × 1000 character canvas for the current pose or all 32 poses, and downloads `bc-ref-<pose>.png` files. It does not modify the player.

The default body is `Normal` / `H1000` / `Original`, with selectable Small/Normal/Large/XLarge sizes and H0950–H1100 heights. Choose “当前角色身体” to copy the logged-in player's body groups, hair and body style instead (clothes and items are stripped); this is the way to match a custom character exactly.

Import those PNGs with “导入参考图” (multi-select). Filenames containing a pose key are bound to that pose automatically; other files become the global reference. `capture-reference.js` is the plain script if you prefer the DevTools console over a bookmarklet.

## Workflow

1. Import the source image (PNG, WebP, JPEG, GIF first frame, or another browser-decodable format) and optionally a 500 × 1000 in-game character-canvas screenshot as reference.
2. Edit the source on the left: crop (with automatic offset compensation), eraser, restore-from-original brush, magic-wand cutout, automatic edge background removal, and liquify (push / bulge / pinch / horizontal or vertical stretch for sleeves).
3. Align on the right: drag to move, corner/edge handles to scale, top handle to rotate; snapping to canvas edges, center and grid. Arrow keys nudge 1 px (Shift: 10 px), `[`/`]` rotate, `-`/`=` scale, `H`/`V` mirror, `G` grid, `F` fit.
4. Set URL, alias, layer (`Layer1..Layer18`) and priority; add per-pose overrides in the 32-key pose matrix. Non-pose actions (expressions, blink, linked conditions) imported from an existing config are preserved in `ActionSettings` and exported unchanged; legacy `PoseSettings` / `StateSettings` inputs are normalized into `ActionSettings`. The per-layer “背景移除” checkbox is preserved in exported JSON and is processed by the in-game plugin using its global tolerance/feather settings; animated images are not cut out.
5. Export the edited source as PNG/WebP, upload it to a CORS-enabled HTTPS image host, then generate/copy/download the SCA JSON.

`Ctrl+Z` / `Ctrl+Shift+Z` undo and redo. Undo history is capped by both entry count and approximate canvas memory.

## SCA geometry

The preview mirrors `src/assets/render.js`:

```
width  = round(sourceWidth  × ScaleX / 100)
height = round(sourceHeight × ScaleY / 100)
center = (125 + OffsetX + width / 2, 225 + OffsetY + height / 2)
bboxW  = round(width × |cosθ| + height × |sinθ|)
bboxH  = round(width × |sinθ| + height × |cosθ|)
drawX  = center.x - bboxW / 2
drawY  = center.y - bboxH / 2
```

`OffsetX/Y` refer to the full image rectangle, including transparent padding. Cropping with “裁切后保持位置” computes the new offsets for the global config and every enabled pose override. The preview is clipped to BC's visible 500 × 1000 character canvas, so anything outside that rectangle is hidden exactly as in-game.

## Limits

- Editor downsizes source images above 4096 px / 16M pixels to keep undo history bounded; the exported image is the downscaled one.
- SCA itself accepts URL rewrites up to 18 layers, 8192 px sides, 16,777,216 px rotated bbox, 20 MiB, and a 15 s download timeout; the URL preflight reports these.
- URL must be `https://`; the host still needs to be in the SCA whitelist (or “unrestricted” mode) and must return CORS headers.
- GIF/animated WebP edits use the first frame; SCA plays the original URL animation.
- This page is a code-level replica, not a game client. Final verification is still in-game.
