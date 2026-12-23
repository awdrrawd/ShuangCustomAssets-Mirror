<div align="center">

# ShuangCustomAssets

**Shuang mod series — custom assets & appearance extension for Bondage Club**
Load image-host URLs to achieve dynamic texture effects

[English](./README.en.md) | [简体中文](./README.md)

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Platform](https://img.shields.io/badge/platform-Bondage%20Club-green.svg)](https://www.bondageprojects.com/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

</div>

## 📦 Installation

### Tampermonkey install

**Option 1: One-click install (recommended)**
1. Click this link: [loader.user.js](https://gitgud.io/yeshuang26/shuangcustomassets/-/raw/master/loader.user.js)
2. Tampermonkey pops up the install dialog automatically
3. Click **Install**

> Backup link 1: `https://shuang-custom-assets.pages.dev/loader.user.js`
> Backup link 2: `https://shuang-custom-assets.netlify.app/loader.user.js`

**Beta install** (optional, early access)

New features ship to the test channel first: `https://test.shuang-custom-assets.pages.dev`

1. In Tampermonkey, **disable** (don't delete) the production `loader.user.js`
2. Open [`loader.beta.user.js`](https://test.shuang-custom-assets.pages.dev/loader.beta.user.js) and click **Install**
3. Refresh the game page

> Production and Beta share the `__ShuangAssetsStartup` guard: whichever loads first wins, and Beta is skipped with a console notice. To switch back, disable Beta and re-enable production.
> Beta has no bookmarklet install; items and configs are fully compatible with production.

**Option 2: Manual install**
1. Download the script: [`loader.user.js`](loader.user.js)
2. Open the Tampermonkey dashboard
3. Click **Create a new script**
4. Paste the downloaded script content
5. Save and refresh the game page

### Option 3: Load via bookmark (Bookmarklet, no Tampermonkey)

Useful when userscripts are unavailable or on a temporary device. Create a `javascript:` bookmark that injects the plugin module into the current game page.

1. Show the bookmarks bar (`Ctrl+Shift+B` / `Cmd+Shift+B`)
2. Create a bookmark named `ShuangCustomAssets`
3. Paste this entire line into the URL field:

```text
javascript:(async()=>{const h=location.hostname;if(!/(bondageprojects|bondage-europe|bondageeurope|bondage-asia)/.test(h)){alert('Please run this bookmark on a Bondage Club page');return}console.log('[ShuangCustomAssets] loading...');const urls=['https://shuang-custom-assets.pages.dev/assets/main.js','https://shuang-custom-assets.netlify.app/assets/main.js','https://awdrrawd.github.io/ShuangCustomAssets-Mirror/assets/main.js'];for(const u of urls){try{await import(u+'?t='+Date.now());return}catch(e){console.warn('[ShuangCustomAssets] failed:',u,e?.message??e)}}alert('ShuangCustomAssets failed to load. Check your network or use the Tampermonkey install.')})()
```

4. Open Bondage Club and click the `ShuangCustomAssets` bookmark
5. Success when the console shows `[ShuangCustomAssets] 正在加载...` and the item appears in the game

Notes:

- The bookmark injects `dist/assets/main.js`, the same build used by the userscript
- **You must click the bookmark again after every page refresh**; install the userscript for long-term use
- Only the BC mirror domains listed above are supported; if Cloudflare fails it tries the GitHub Pages mirror
- The hosted [`bookmarklet.html`](https://shuang-custom-assets.pages.dev/bookmarklet.html) page also contains a link you can drag straight to the bookmarks bar

### Dev install

For local development, use the dev loader: [`loader.dev.user.js`](loader.dev.user.js)

1. Start the local build and server:
   ```bash
   npm install
   npm run dev      # terminal 1: build watch
   npm run serve    # terminal 2: local server
   ```
2. Install `loader.dev.user.js` into Tampermonkey
3. Refresh the game page

### Verify the install

After installation:
- Refresh the game page
- The console shows `[ShuangAssets] Shuang自定义道具扩展 v0.2.x ✅ loaded` (the version follows the build)
- Enter any body slot inventory to find the "Custom Texture" item; the "Misc" slot also contains "Custom Cuddle"

## 📚 Usage Guides

Detailed documentation:

| Guide | Description |
|-------|-------------|
| [Usage Overview](./docs/en/usage-overview.md) | Feature list & quick start |
| [Texture Management Basics](./docs/en/usage-textures.md) | Add / edit / delete layers, show/hide toggle |
| [Edit Panel Details](./docs/en/usage-edit-panel.md) | URL, offset, scale, rotation, opacity, mirror, drag-move |
| [Per-Action Settings](./docs/en/usage-pose-settings.md) | Unified pose, expression and blink actions with batch config and linked combinations |
| [Hide Settings](./docs/en/usage-hide-settings.md) | Hide head, body, clothing, restraints (8 categories), with per-group detailed controls and original-outfit fallback |
| [Custom Cuddle](./docs/en/usage-tietie.md) | Group pose layout: up to 20 players share position, scale and draw order |
| [Import / Export](./docs/en/usage-import-export.md) | Export, share, and import JSON configs |
| [Security Settings](./docs/en/usage-security.md) | Domain whitelist & untrusted-domain warning |

> 简体中文教程见 [docs/](./docs/) 目录。

## 💬 Help & Feedback

Join the Discord server for help, bug reports, version updates, and screenshots:

[**Join the Discord server**](https://discord.gg/vdhWjMpm8C) (permanent invite, `discord.gg/vdhWjMpm8C`)

Check `#faq` before reporting a bug. Use the template in `#bug-reports`:

- Version line from the console: `[ShuangAssets] ... vX.Y.Z` (F12 → Console)
- Channel: production / Beta
- Browser + Tampermonkey version + which BC server
- Steps to reproduce, expected vs actual, console errors
- Other mods (list them when you suspect a conflict)

Code and translation changes still go through merge requests: <https://gitgud.io/yeshuang26/shuangcustomassets>

## ✨ Features

### Custom Texture item

- **Multi-layer**: a single item supports up to 18 independent layers
- **All slots**: registered in every body-slot group — usable anywhere
- **URL textures**: players enter an image-host URL to load custom textures dynamically
- **Per-layer parameters**: X/Y offset, scale, rotation, opacity, mirror — all per layer
- **Live preview**: parameter changes refresh the character model automatically
- **Local editing**: adjustments are not uploaded until you confirm
- **Import / Export**: JSON config import/export for easy sharing
- **Per-pose settings**: different parameters per arm/leg/full-body pose
- **Hide settings**: 8 categories to hide body parts, clothing, restraints, plus a texture-failure guard that keeps the original outfit visible
- **Animated GIFs**: toggle playback, adjustable frame rate, game FPS sync
- **Security**: domain whitelist, untrusted-domain warning, CDN fallback

### Custom Cuddle item

- **Group photo**: arrange up to 20 players in the same room into one group sharing position, scale and draw order
- **Free placement**: drag, corner-scale and wheel fine-tuning, with feet / chest / head pivots and horizontal / vertical flips
- **Group tools**: create or join a room group, pull players in, paged member list, kick members who left the room
- **Sync**: the group lives in each member's own item and syncs with the appearance, surviving room changes and relogin; removing the item leaves the group
- **Anyone can edit**: any member can adjust any member's placement, committed once on confirm

See [Custom Cuddle](./docs/en/usage-tietie.md).

## 🎮 Quick Usage

1. Find "Custom Texture" in any body slot inventory and equip it
2. Click the item to open the edit panel
3. Click the "+" button to create a layer
4. Enter an image URL (must support CORS)
5. Adjust offset, scale, rotation, etc.
6. Click the checkmark to return to the list
7. Click the top-right "Confirm & Exit" to sync to the server

### Using Custom Cuddle

1. Equip "Custom Cuddle" from the Misc inventory slot
2. Click the item, then choose **Create group!** or **Join cuddle!**
3. On the Members page, click a member, drag or scale to place them, then click **Confirm & back**

Up to 20 members; removing the item leaves the group. See [Custom Cuddle](./docs/en/usage-tietie.md).

### Recommended image hosts

Must support CORS:
- GitHub Pages
- jsDelivr CDN
- imgur / imgbb / imgchest
- catbox / litterbox
- Cloudflare Pages / R2 (CORS must be configured)
- Netlify

See [Security Settings — Recommended Image Hosts](./docs/en/usage-security.md#recommended-image-hosts) for the full list.

### Config import / export

- **Export**: click "Export" to copy the config JSON to the clipboard
- **Import**: copy the config JSON, then click "Import (Replace)" or "Import (Append)"

## 🛠️ Development

```bash
# Install dependencies
npm install

# Dev mode (watch files)
npm run dev

# Build
npm run build

# Local test server
npm run serve
```

### Deploy to Cloudflare Pages

The same `dist` has two channels you can publish independently:

| Channel | `--branch` | URL | Loader |
| --- | --- | --- | --- |
| Beta | `test` | `https://test.shuang-custom-assets.pages.dev` | `loader.beta.user.js` |
| Production | `master` (project production branch) | `https://shuang-custom-assets.pages.dev` | `loader.user.js` |

```bash
# Install wrangler (if not yet)
npm install -g wrangler

# Log in to Cloudflare
wrangler login

# Beta only: production is left untouched
wrangler pages deploy dist --project-name=shuang-custom-assets --branch=test

# Production + Beta together (Beta first, so a failed production deploy never leaves Beta behind)
wrangler pages deploy dist --project-name=shuang-custom-assets --branch=test
wrangler pages deploy dist --project-name=shuang-custom-assets --branch=master
```

The two deployments are independent: `--branch=test` only moves the `test.shuang-custom-assets.pages.dev` alias, `--branch=master` only updates the production domain. The local `deploy.sh` (gitignored) wraps them: `bash deploy.sh` (both), `bash deploy.sh beta` (Beta only), `bash deploy.sh prod` (production only).

> Quick update
> ```bash
> npm run build
> bash deploy.sh        # Beta + production; `bash deploy.sh beta` for Beta only
> netlify deploy --prod
> ```

### Adding a new asset

1. Create a new file in `src/assets/`, e.g. `myAsset.js`
2. Write the asset definition and export a registration function
3. Import and register it in `src/assets/index.js`

See [docs/en/HOW_TO_ADD_ASSETS.md](./docs/en/HOW_TO_ADD_ASSETS.md) for the full tutorial.

## 📁 Project Structure

```
ShuangCustomAssets/
├── src/
│   ├── assets/               # Asset definitions
│   │   ├── index.js          # Asset registration entry
│   │   ├── _template.js      # Asset template
│   │   ├── customTexture.js  # Custom Texture item (split into modules)
│   │   └── customTietie/     # Custom Cuddle item
│   ├── lib/
│   │   ├── assetManager.js   # AssetManager wrapper
│   │   ├── utils.js          # Utility functions
│   │   ├── gifPlayer.js      # GIF playback
│   │   └── ...
│   ├── main.js               # Main entry
│   └── modInfo.js            # Mod info
├── dist/                     # Build output
│   └── shuang-assets.js      # Compiled code
├── docs/                     # Docs (Chinese)
├── docs/en/                  # Docs (English)
├── loader.dev.user.js        # Dev Tampermonkey script
├── loader.user.js            # Production Tampermonkey script
├── package.json
├── rollup.config.js
└── README.md
```

## 📋 Technical Details

### Asset registration

The item is registered in all body-slot groups so players can use it anywhere:

```javascript
const ALL_ITEM_GROUPS = [
    "ItemAddon", "ItemArms", "ItemBoots", "ItemBreast", "ItemButt",
    "ItemDevices", "ItemEars", "ItemFeet", "ItemHands", "ItemHead",
    "ItemHood", "ItemLegs", "ItemMisc", "ItemMouth", "ItemMouth2",
    "ItemMouth3", "ItemNeck", "ItemNeckAccessories", "ItemNeckRestraints",
    "ItemNipples", "ItemNipplesPiercings", "ItemNose", "ItemPelvis",
    "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings",
    "ItemHandheld"
];
```

### Data sync

The item properties are stored in `Item.Property.Textures` and synced to other players automatically:

- `ChatRoomCharacterItemUpdate` — sync to the server
- `CharacterRefresh` — refresh the character canvas
- Other players load the same URL textures after receiving the sync

## 📦 Dependencies

- [@sugarch/bc-asset-manager](https://github.com/SugarChain-Studio/bc-modding-utilities)
- [@sugarch/bc-mod-hook-manager](https://github.com/SugarChain-Studio/bc-modding-utilities)
- bondage-club-mod-sdk

## License

MIT

## Build and maintenance

Run `npm ci`, `npm test`, and `npm run build`. Deploy the whole `dist/` directory; the entry is `dist/assets/main.js`. SDK and application modules are bundled locally. [Loading, backup and translation architecture](./docs/architecture.md).
