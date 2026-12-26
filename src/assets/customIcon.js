/**
 * 自定义贴图道具 - 图层自定义图标
 *
 * 允许为每件自定义贴图指定一个图层（IconLayer，0..MAX_TEXTURE_COUNT-1；-1 为默认图标），
 * 在背包/道具网格、Crafting 槽位、制作页预览按钮、已制作属性弹窗、活动按钮与 Canvas
 * DrawItemPreview 中替换硬编码的 SCA_logo.png。
 *
 * 所有加载路径均复用现有的总开关、域名白名单、玩家屏蔽、加载范围与代理设置，
 * 失败时自动回退到默认图标。
 */

import { ASSET_NAME, BADGE_ICON_URL, MAX_TEXTURE_COUNT } from "./constants.js";
import { getCorsImage } from "@lib/utils.js";
import { getAnimatedImage } from "@lib/gifPlayer.js";
import { registerPrunableCache } from "@lib/cacheGC.js";
import { drawTrimmedFitted, buildTrimmedDataUrl } from "@lib/imageTrim.js";
import { buildProxyUrl, normalizeProxyMode } from "@lib/corsProxy.mjs";
import { isTextureBlocked } from "./textureReadiness.js";
import {
    getSettings,
    getImageLoadingEnabled,
    getAnimatedImageEnabled,
    isUrlAllowed,
    isPlayerBlocked,
    isCharacterTextureLoadAllowed,
} from "./settings.js";
import { getLiveTextureItem } from "./textureFocus.js";

/**
 * 校验 IconLayer：合法整数范围 [0, maxCount - 1] 返回自身，其余返回 -1（使用默认图标）。
 * @param {unknown} value
 * @param {number} [maxCount]
 * @returns {number}
 */
export function sanitizeIconLayer(value, maxCount = MAX_TEXTURE_COUNT) {
    if (typeof value !== "number" || !Number.isInteger(value)) return -1;
    if (value < 0 || value >= maxCount) return -1;
    return value;
}

/**
 * 提取道具配置对象（兼容穿戴道具、未穿戴 Crafted 列表项与原始 CraftingItem）。
 * @param {any} itemOrCraft
 * @returns {object | null}
 */
export function extractIconProperty(itemOrCraft) {
    const prop = itemOrCraft?.Property;
    if (prop && typeof prop === "object") {
        if (sanitizeIconLayer(prop.IconLayer) >= 0) return prop;
        if (Array.isArray(prop.Textures) && prop.Textures.length > 0) return prop;
    }
    const craftProp = itemOrCraft?.Craft?.ItemProperty;
    if (craftProp && typeof craftProp === "object") return craftProp;
    const rawProp = itemOrCraft?.ItemProperty;
    if (rawProp && typeof rawProp === "object") return rawProp;
    return prop && typeof prop === "object" ? prop : null;
}

/**
 * 从图层配置中选取用于图标的原始 URL：优先全局 TextureURL，
 * 否则取已启用的 ActionSettings 条目里的 URL，再退回任意带 URL 的条目。
 * @param {any} texture
 * @returns {string}
 */
export function pickLayerIconUrl(texture) {
    if (!texture || typeof texture !== "object") return "";
    if (typeof texture.TextureURL === "string" && texture.TextureURL.trim()) {
        return texture.TextureURL.trim();
    }
    const settings = texture.ActionSettings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return "";
    let fallbackUrl = "";
    for (const entry of Object.values(settings)) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        const url = typeof entry.TextureURL === "string" ? entry.TextureURL.trim() : "";
        if (!url) continue;
        if (entry.enabled === true) return url;
        if (!fallbackUrl) fallbackUrl = url;
    }
    return fallbackUrl;
}

/**
 * 解析道具图标 URL（经过开关、加载范围、屏蔽与域名白名单检查）。
 * 返回原始 URL 或 null（表示使用默认图标）。
 * @param {any} itemOrCraft
 * @param {any} [character]
 * @returns {string | null}
 */
export function resolveCustomIconUrl(itemOrCraft, character = null) {
    if (!itemOrCraft || (itemOrCraft.Asset?.Name !== ASSET_NAME && itemOrCraft.Item !== ASSET_NAME)) {
        return null;
    }
    if (!getImageLoadingEnabled()) return null;
    if (character && !isCharacterTextureLoadAllowed(character)) return null;

    const prop = extractIconProperty(itemOrCraft);
    const layerIndex = sanitizeIconLayer(prop?.IconLayer);
    if (layerIndex < 0) return null;

    const texture = Array.isArray(prop?.Textures) ? prop.Textures[layerIndex] : null;
    if (!texture || typeof texture !== "object") return null;

    if (isTextureBlocked(texture, character)) return null;
    const crafter = itemOrCraft?.Craft?.MemberNumber ?? itemOrCraft?.MemberNumber;
    if (Number.isInteger(crafter) && crafter > 0 && isPlayerBlocked(crafter)) return null;

    const rawUrl = pickLayerIconUrl(texture);
    if (!rawUrl || !isUrlAllowed(rawUrl)) return null;
    return rawUrl;
}

/**
 * 根据代理设置计算 DOM 图标的主地址与失败回退地址。
 * @param {string} rawUrl
 * @returns {{ primary: string, fallback: string | null }}
 */
export function resolveDomIconUrls(rawUrl) {
    const s = getSettings();
    const mode = normalizeProxyMode(s.proxyMode);
    const proxied = buildProxyUrl(s.corsProxyTemplate, rawUrl);
    if (proxied && mode === "always") return { primary: proxied, fallback: null };
    if (proxied && mode === "fallback") return { primary: rawUrl, fallback: proxied };
    return { primary: rawUrl, fallback: null };
}

const trimmedIconCache = new Map();
registerPrunableCache(trimmedIconCache, "裁剪图标");

/**
 * 异步请求已去除四周透明边的 PNG data URL（缓存到 trimmedIconCache，由 cacheGC 回收）。
 * - 已完成且可裁剪：同步返回 data URL
 * - 已完成但无需裁剪或失败：返回 null
 * - 进行中：注册 onReady 回调并返回 undefined
 * @param {string} rawUrl
 * @param {(dataUrl: string | null) => void} [onReady]
 * @returns {string | null | undefined}
 */
function requestTrimmedIconDataUrl(rawUrl, onReady) {
    if (!rawUrl) return null;
    const cached = trimmedIconCache.get(rawUrl);
    if (cached) {
        cached.lastUsed = Date.now();
        if (cached.loaded) return cached.dataUrl;
        if (onReady) cached.waiters.add(onReady);
        return undefined;
    }

    const entry = {
        loaded: false,
        lastUsed: Date.now(),
        dataUrl: null,
        waiters: new Set(onReady ? [onReady] : []),
    };
    trimmedIconCache.set(rawUrl, entry);

    const finish = (img) => {
        if (entry.loaded) return;
        entry.dataUrl = img ? buildTrimmedDataUrl(img) : null;
        entry.loaded = true;
        entry.lastUsed = Date.now();
        for (const waiter of entry.waiters) {
            try { waiter(entry.dataUrl); } catch { /* 单个 DOM 回调失败不影响其余按钮 */ }
        }
        entry.waiters.clear();
    };

    const res = getCorsImage(rawUrl, () => {
        const latest = getCorsImage(rawUrl, undefined, true);
        finish(latest.loaded && !latest.failed ? latest.img : null);
    }, true);
    if (res.loaded) {
        finish(!res.failed ? res.img : null);
        return entry.dataUrl;
    }
    return undefined;
}

/**
 * 把自定义图标 URL 应用到 DOM <img> 元素（带透明边自动裁剪、代理与默认图标回退）。
 * rawUrl 为空时若之前设置过自定义图标，则还原为默认图标。
 * @param {any} img
 * @param {string | null} rawUrl
 * @param {string} [defaultSrc]
 * @returns {boolean} 是否应用了自定义图标
 */
export function applyDomIconToImage(img, rawUrl, defaultSrc = BADGE_ICON_URL) {
    if (!img || typeof img !== "object") return false;
    const dataset = (img.dataset && typeof img.dataset === "object") ? img.dataset : (img.dataset = {});
    if (!dataset.scaDefaultIconSrc) {
        const attrSrc = typeof img.getAttribute === "function" ? img.getAttribute("src") : "";
        dataset.scaDefaultIconSrc = defaultSrc || attrSrc || BADGE_ICON_URL;
    }

    if (!rawUrl) {
        if (dataset.scaCustomIcon) {
            img.src = dataset.scaDefaultIconSrc || defaultSrc || BADGE_ICON_URL;
            if (img.style) img.style.objectFit = "";
            img.onerror = null;
            delete dataset.scaCustomIcon;
            delete dataset.scaProxyRetried;
        }
        return false;
    }

    const fallbackToDefault = () => {
        img.onerror = null;
        img.src = dataset.scaDefaultIconSrc || defaultSrc || BADGE_ICON_URL;
        if (img.style) img.style.objectFit = "";
    };

    const applyTrimmed = (dataUrl) => {
        if (!dataUrl) return;
        if (img.dataset?.scaCustomIcon === rawUrl) {
            img.onerror = fallbackToDefault;
            img.src = dataUrl;
            if (img.style) img.style.objectFit = "contain";
        }
        // 同步更新 DOM 中已克隆的图标副本（例如 DialogMenuMapping.items._ReloadIcon）
        if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
            for (const node of document.querySelectorAll("img.button-image[data-sca-custom-icon]")) {
                if (node.dataset?.scaCustomIcon === rawUrl) {
                    node.src = dataUrl;
                    if (node.style) node.style.objectFit = "contain";
                }
            }
        }
    };

    dataset.scaCustomIcon = rawUrl;
    dataset.scaProxyRetried = "";
    if (img.style) img.style.objectFit = "contain";

    const cachedDataUrl = requestTrimmedIconDataUrl(rawUrl, applyTrimmed);
    if (cachedDataUrl) {
        img.onerror = fallbackToDefault;
        img.src = cachedDataUrl;
        return true;
    }

    const { primary, fallback } = resolveDomIconUrls(rawUrl);
    img.onerror = () => {
        if (fallback && !dataset.scaProxyRetried) {
            dataset.scaProxyRetried = "1";
            img.src = fallback;
            return;
        }
        fallbackToDefault();
    };
    img.src = primary;
    return true;
}

/**
 * 把自定义图标应用到 BC 的 ElementButton 按钮（含 .button-image 子节点或按钮自身）。
 * @param {any} button
 * @param {any} itemOrCraft
 * @param {any} [character]
 * @param {string} [defaultSrc]
 * @returns {boolean}
 */
export function applyCustomIconToButton(button, itemOrCraft, character = null, defaultSrc = BADGE_ICON_URL) {
    if (!button || typeof button !== "object") return false;
    const img = (typeof button.matches === "function" && button.matches(".button-image"))
        ? button
        : button.querySelector?.(".button-image");
    return applyDomIconToImage(img, resolveCustomIconUrl(itemOrCraft, character), defaultSrc);
}

/**
 * 刷新制作页左上角已选道具按钮的图标（仅当当前选中的是自定义贴图时生效）。
 * @param {any} [itemOrCraft]
 * @returns {boolean}
 */
export function refreshCraftingAssetButton(itemOrCraft = null) {
    if (typeof document === "undefined" || typeof document.getElementById !== "function") return false;
    const btn = document.getElementById("crafting-asset-button");
    if (!btn) return false;
    const source = itemOrCraft ?? (typeof CraftingSelectedItem === "object" ? CraftingSelectedItem : null);
    if (source?.Asset?.Name !== ASSET_NAME && source?.Item !== ASSET_NAME) return false;
    return applyCustomIconToButton(btn, source, typeof Player !== "undefined" ? Player : null, BADGE_ICON_URL);
}

/**
 * 取得可用于 Canvas 预览的已就绪图像（优先动图第 0 帧，否则静态图缓存）。
 * 未就绪或失败时返回 null，交回 BC 默认图标绘制。
 * @param {string} rawUrl
 * @returns {HTMLImageElement | HTMLCanvasElement | null}
 */
export function resolveCanvasPreviewImage(rawUrl) {
    const animation = getAnimatedImage(rawUrl, undefined, getAnimatedImageEnabled());
    if (!animation.loaded) return null;
    if (!animation.failed && !animation.error && animation.frames?.[0]?.canvas) {
        return animation.frames[0].canvas;
    }
    const image = getCorsImage(rawUrl, undefined, true);
    if (image.loaded && !image.failed && image.img) return image.img;
    return null;
}

/**
 * 在目标矩形内自动裁剪透明边并等比居中绘制 Canvas 预览图像。
 * @param {any} img
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @returns {boolean}
 */
export function drawFittedCanvasImage(img, x, y, width, height) {
    if (typeof MainCanvas === "undefined" || !MainCanvas) return false;
    return drawTrimmedFitted(MainCanvas, img, x, y, width, height);
}

/**
 * 解析 DrawItemPreview 对应的实际道具与权限判定角色：
 * - BC 原版 ExtendedItemDrawHeader 会硬编码传 DrawItemPreview(DialogFocusItem, Player, X, Y)，
 *   直接把 passedChar(=Player) 传给 getLiveTextureItem 会在 Player.Appearance 里按同部位同资产串台，
 *   也会让加载范围/玩家屏蔽误按 Player 判定。
 * - 仅当 item 为当前聚焦道具（DialogFocusItem / DialogFocusSourceItem）时，按 CharacterGetCurrent()
 *   取目标角色并解析 live item；制作页预览（CraftingPreview）仍以 Player 作为权限判定角色。
 * - 非聚焦道具（如换装挣扎时的 DialogStruggleNextItem）保留原 item，避免被同部位已穿戴道具覆盖。
 * @param {any} item
 * @param {any} [passedChar]
 * @returns {{ item: any, character: any }}
 */
export function resolveDrawItemPreviewTarget(item, passedChar = null) {
    const focusItem = typeof DialogFocusItem !== "undefined" ? DialogFocusItem : null;
    const focusSource = typeof DialogFocusSourceItem !== "undefined" ? DialogFocusSourceItem : null;
    const isFocused = Boolean(item && ((focusItem && item === focusItem) || (focusSource && item === focusSource)));
    if (!isFocused) {
        return { item, character: passedChar ?? null };
    }
    const current = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const ownerChar = current ?? passedChar ?? null;
    const liveItem = getLiveTextureItem(item, ownerChar);
    const isCraftingPreview =
        (typeof CraftingPreview !== "undefined" && ownerChar === CraftingPreview) ||
        (typeof CurrentScreen !== "undefined" && CurrentScreen === "Crafting");
    const policyChar = isCraftingPreview
        ? (typeof Player !== "undefined" ? Player : passedChar ?? null)
        : ownerChar;
    return { item: liveItem, character: policyChar };
}

/**
 * 注册自定义道具图标相关 hooks：
 * - ElementButton.CreateForAsset / ReloadAssetIcons / CreateForActivity
 * - CraftingSlots._createButtonAllSections / CraftingModeSet
 * - DrawItemPreview + DrawImageResize（Canvas 预览框）
 * @param {{ hookFunction: Function }} HookManager
 */
export function setupCustomIconHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    const safeHook = (name, priority, handler) => {
        try {
            HookManager.hookFunction(name, priority, handler);
        } catch (error) {
            console.warn(`[ShuangAssets] 注册自定义图标钩子 ${name} 失败`, error);
        }
    };

    if (typeof ElementButton === "object" && ElementButton !== null) {
        if (typeof ElementButton.CreateForAsset === "function") {
            safeHook("ElementButton.CreateForAsset", 0, (args, next) => {
                const btn = next(args);
                if (args?.[1]?.Asset?.Name === ASSET_NAME) {
                    applyCustomIconToButton(btn, args[1], args[2]);
                }
                return btn;
            });
        }
        if (typeof ElementButton.ReloadAssetIcons === "function") {
            safeHook("ElementButton.ReloadAssetIcons", 0, (args, next) => {
                const result = next(args);
                if (args?.[1]?.Asset?.Name === ASSET_NAME) {
                    applyCustomIconToButton(args[0], args[1], args[2]);
                }
                return result;
            });
        }
        if (typeof ElementButton.CreateForActivity === "function") {
            safeHook("ElementButton.CreateForActivity", 0, (args, next) => {
                const btn = next(args);
                if (args?.[1]?.Item?.Asset?.Name === ASSET_NAME) {
                    applyCustomIconToButton(btn, args[1].Item, args[2]);
                }
                return btn;
            });
        }
    }

    if (typeof CraftingSlots === "object" && CraftingSlots !== null
        && typeof CraftingSlots._createButtonAllSections === "function") {
        safeHook("CraftingSlots._createButtonAllSections", 0, (args, next) => {
            const result = next(args);
            const entries = result?.modeArgs;
            if (Array.isArray(entries)) {
                const player = typeof Player !== "undefined" ? Player : null;
                for (const entry of entries) {
                    if (entry?.craft?.Item === ASSET_NAME) {
                        applyCustomIconToButton(entry.button, entry.craft, player);
                    }
                }
            }
            return result;
        });
    }

    if (typeof CraftingModeSet === "function") {
        safeHook("CraftingModeSet", 0, (args, next) => {
            const result = next(args);
            if (args?.[0] === "Name") refreshCraftingAssetButton();
            return result;
        });
    }

    if (typeof DrawItemPreview === "function" && typeof DrawImageResize === "function") {
        let pendingCanvasIcon = null;
        safeHook("DrawItemPreview", 0, (args, next) => {
            const item = args?.[0];
            if (item?.Asset?.Name !== ASSET_NAME) return next(args);
            const { item: targetItem, character: targetChar } = resolveDrawItemPreviewTarget(item, args[1]);
            const url = resolveCustomIconUrl(targetItem, targetChar);
            const img = url ? resolveCanvasPreviewImage(url) : null;
            if (!img) return next(args);
            pendingCanvasIcon = img;
            try {
                return next(args);
            } finally {
                pendingCanvasIcon = null;
            }
        });
        safeHook("DrawImageResize", 0, (args, next) => {
            if (pendingCanvasIcon && typeof args?.[0] === "string" && args[0] !== "Icons/HiddenItem.png") {
                const img = pendingCanvasIcon;
                pendingCanvasIcon = null;
                if (drawFittedCanvasImage(img, args[1], args[2], args[3], args[4])) return true;
            }
            return next(args);
        });
    }
}
