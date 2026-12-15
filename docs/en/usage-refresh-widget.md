# Texture Refresh Floating Button

Textures from other players sometimes stay blank because of a temporary image-host outage, a stalled request or a CORS problem. Failed image cache entries are not retried automatically, so the widget provides a manual entry point.

## Usage

In a chat room, a small half-hidden button appears on the right edge of the screen:

- **Edge peek**: the button tucks halfway into the screen so it does not cover the game
- **Hover**: the button slides out; it collapses again about 1.4 seconds after the pointer leaves
- **Drag**: drag vertically, then release to snap to the nearest left or right edge; the position is saved in this browser
- **Click**: open the texture list for the current room. Click the button again, click outside the panel, or press `Esc` to close it

## Texture List

The panel deduplicates every "Custom Texture" in the room by image URL and shows its live status: when the same image is used by several players or layers it appears once with a usage count, and hovering the row shows which characters/layers use it. Duplicate uses do not change the status — one loading or failed use marks the texture as such, otherwise it shows Loaded; hidden/blocked reasons only appear when no use is displayable.

| Status | Meaning | Retry |
|--------|---------|-------|
| Loaded | The image or animation can be drawn | Yes (forces a reload after the image host changes) |
| Loading | Still downloading / decoding, or the request is stalled | Yes |
| Failed | Timeout, 404, CORS failure, decoding failure, etc. | Yes |
| Hidden | The layer's Show switch is off for the current pose | No |
| Blocked | The player is on your block list | No |
| Untrusted domain | The URL is not in the whitelist (whitelist mode) | No; trust the domain in Settings first |
| Loading off | The plugin or texture-loading master switch is off | No |

The refresh icon on each row retries only that texture. **Retry failures** in the panel header retries every Loading / Failed texture at once. The button badge counts textures that need attention (orange for loading, red when something failed).

## What a Retry Does

- Drops the static-image cache and the GIF / APNG / WebP decode cache for that URL, so the next draw requests it again
- Increments a per-URL render epoch so that layer's cached canvas is invalidated and changed image content appears immediately
- Redraws only the characters using that texture, not the whole room
