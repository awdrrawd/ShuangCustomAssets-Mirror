/**
 * 自定义贴图道具 - 贴图显示状态
 * 供渲染与「隐藏部位异常保护」共用，确保两边对「这张贴图是否真的画出来了」判断一致。
 */

import {
    BLINK_ACTION_KEY, MAX_ACTION_SETTINGS, compareActionAtoms, compareExpressionGroups,
    makeExpressionActionKey, normalizeExpressionGroup, parseActionKey
} from "./actionKeys.js";
import { getPoseKey, MAX_TEXTURE_COUNT } from "./constants.js";
import { state } from "./state.js";
import { MIRRORS } from "@lib/mirrors.js";
import { resolveFixedAssetUrl } from "./cdnFallback.js";
import { sanitizeRenderParams } from "./textureValidation.js";
import { getCorsImage } from "@lib/utils.js";
import { getCutoutCanvas } from "@lib/backgroundRemoval.js";
import { getAnimatedImage, resolveAnimatedFrame } from "@lib/gifPlayer.js";
import {
    resolveMaskPlan as buildMaskPlan, isMaskTooLarge, mergeMaskStatus,
    normalizeMaskShapeSize, normalizeMaskParts, normalizeMaskSources,
    normalizeMaskSourceTransforms, resolveMaskSources,
    findBodyGroupAssetUrl, computeBodyLowerPartBands, computeBodyLowerSideSplit,
    resolveBodyLowerPart, getBodyPartGroupName, getBodyGroupFallbackPlacement,
    MASK_SOURCE_IMAGE, MASK_SOURCE_CUSTOM, MASK_SOURCE_BODY,
    MASK_SOURCE_KEYS, MASK_SOURCE_TRANSFORM_FIELDS
} from "@lib/textureMask.mjs";
import { isUrlAllowed, getAnimatedImageEnabled, isCharacterTextureLoadAllowed } from "./settings.js";

function applyActionEntry(params, entry, force = false) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return params;
    if (!force && entry.enabled !== true) return params;
    return { ...params, ...sanitizeRenderParams(entry, true) };
}

/**
 * 解析当前姿势动作下的有效渲染参数（只匹配纯姿势动作，供旧签名/状态判断使用）
 * @param {object} texture - 贴图配置（含 ActionSettings）
 * @param {string[]} drawPose - C.DrawPose 数组
 * @returns {object} 合并后的渲染参数
 */
export function resolvePoseParams(texture, drawPose) {
    const base = sanitizeRenderParams(texture);
    const poseKey = getPoseKey(drawPose);
    if (!poseKey) return base;
    const settings = texture?.ActionSettings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return base;
    const entry = settings[poseKey];
    if (!entry || entry.enabled !== true) return base;
    const parsed = parseActionKey(poseKey);
    if (!parsed || parsed.atoms.length !== 1 || parsed.pose === null) return base;
    return applyActionEntry(base, entry);
}

/**
 * 收集角色当前外观里所有组级表情组的值（如 "Expression:Eyes:Shy"）。
 * 不硬编码游戏表情表：任何带 AllowExpression 的外观组（含模组自定义组）都会被动态读取。
 * @param {object} character
 * @returns {string[]} 排序后的扁平表情动作键
 */
export function collectExpressionActionKeys(character) {
    const keys = new Set();
    const appearance = Array.isArray(character?.Appearance) ? character.Appearance : [];
    for (const item of appearance) {
        const group = item?.Asset?.Group;
        const allowed = group?.AllowExpression;
        if (!Array.isArray(allowed) || allowed.length === 0) continue;
        const value = item?.Property?.Expression;
        if (typeof value !== "string" || value.length === 0) continue;
        if (typeof group.Name !== "string" || !group.Name) continue;
        keys.add(makeExpressionActionKey(normalizeExpressionGroup(group.Name), value));
    }
    // 排序前先取出解析结果，避免比较器里重复 parseActionKey
    const entries = [...keys].map(key => ({ key, atom: parseActionKey(key)?.atoms[0] }));
    entries.sort((a, b) => {
        const pa = a.atom;
        const pb = b.atom;
        if (!pa || !pb) return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
        if (pa.type === "expression" && pb.type === "expression") {
            const groupCmp = compareExpressionGroups(pa.group, pb.group);
            if (groupCmp !== 0) return groupCmp;
            return pa.value < pb.value ? -1 : pa.value > pb.value ? 1 : 0;
        }
        return compareActionAtoms(pa, pb);
    });
    return entries.map(entry => entry.key);
}

/** 批量编辑动作时，当前被编辑的动作在本地预览中强制命中（普通当前姿势编辑只走正常匹配） */
function getPreviewActionKey(character) {
    if (state?.actionSwitchMode !== "special" || !state.actionEditing || state.currentEditTexture < 0) return null;
    if (typeof CharacterGetCurrent !== "function" || CharacterGetCurrent() !== character) return null;
    return state.actionEditing;
}

function compareMatchedEntries(a, b) {
    if (a.parsed.atoms.length !== b.parsed.atoms.length) {
        return a.parsed.atoms.length - b.parsed.atoms.length;
    }
    for (let i = 0; i < a.parsed.atoms.length; i++) {
        const cmp = compareActionAtoms(a.parsed.atoms[i], b.parsed.atoms[i]);
        if (cmp !== 0) return cmp;
    }
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

function actionMatchesState(parsed, activePose, expressionKeys, blink) {
    if (parsed.blink && !blink) return false;
    if (parsed.pose !== null && parsed.pose !== activePose) return false;
    for (const atom of parsed.atoms) {
        if (atom.type !== "expression") continue;
        const normalizedToken = makeExpressionActionKey(normalizeExpressionGroup(atom.group), atom.value);
        if (!expressionKeys.has(atom.token) && !expressionKeys.has(normalizedToken)) return false;
    }
    return true;
}

/** 表情条件按统一组名匹配：BC Eyes/Eyes2 与 Luzi 左右眼覆盖组共用同一套眼部表情动作键 */
function collectActiveExpressionTokens(activeExpressionKeys) {
    const tokens = new Set();
    if (!Array.isArray(activeExpressionKeys)) return tokens;
    for (const key of activeExpressionKeys) {
        if (typeof key !== "string" || !key.startsWith("Expression:")) continue;
        const parsed = parseActionKey(key);
        if (!parsed) continue;
        for (const atom of parsed.atoms) {
            if (atom.type !== "expression") continue;
            tokens.add(atom.token);
            tokens.add(makeExpressionActionKey(normalizeExpressionGroup(atom.group), atom.value));
        }
    }
    return tokens;
}

/**
 * 解析混合了姿势与表情/眨眼动作的渲染参数：
 * 全局 → 命中动作（按条件数量、姿势→表情组→眨眼顺序逐层叠加）。
 * 组合动作（如 "Yoked+Kneel\u001fExpression:Eyes:Closed"）要求全部条件同时满足，
 * 比单个条件动作更具体，因此在单条件之后覆盖。未启用（enabled !== true）的条目不生效。
 * @param {object} texture
 * @param {string[]} drawPose
 * @param {string[]} [activeExpressionKeys]
 * @param {{blink?: boolean, forceKey?: string, forceBlink?: boolean}} [options]
 * @returns {object}
 */
export function resolveTextureParams(texture, drawPose, activeExpressionKeys = [], options = {}) {
    let params = sanitizeRenderParams(texture);
    const settings = texture?.ActionSettings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return params;

    const activePose = getPoseKey(drawPose);
    const expressionSet = collectActiveExpressionTokens(activeExpressionKeys);
    const blink = options.blink === true;
    const matched = [];
    let seenSettings = 0;
    for (const key in settings) {
        if (!Object.hasOwn(settings, key)) continue;
        if (seenSettings++ >= MAX_ACTION_SETTINGS) break;
        const entry = settings[key];
        if (!entry || typeof entry !== "object" || Array.isArray(entry) || entry.enabled !== true) continue;
        const parsed = parseActionKey(key);
        if (!parsed) continue;
        if (!actionMatchesState(parsed, activePose, expressionSet, blink)) continue;
        matched.push({ key, parsed, entry });
    }
    matched.sort(compareMatchedEntries);
    for (const { entry } of matched) {
        params = applyActionEntry(params, entry);
    }

    // 编辑动作时的强制预览：即使该动作条件当前未命中/未启用，也显示该动作自己的配置
    if (options.forceBlink) {
        const forced = settings[BLINK_ACTION_KEY];
        if (forced) params = applyActionEntry(params, forced, true);
    }
    if (options.forceKey && typeof options.forceKey === "string") {
        const forced = settings[options.forceKey];
        if (forced) params = applyActionEntry(params, forced, true);
    }
    return params;
}

/** 贴图的动作配置里是否存在会响应眨眼状态变化的条目 */
export function hasBlinkActionSettings(texture) {
    const settings = texture?.ActionSettings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return false;
    for (const key in settings) {
        if (!Object.hasOwn(settings, key)) continue;
        if (parseActionKey(key)?.blink === true) return true;
    }
    return false;
}

/**
 * 按角色当前状态解析渲染参数（渲染、隐藏保护、刷新悬浮球、列表预览共用）。
 * @param {object} texture
 * @param {object} character
 * @param {{blink?: boolean}} [options]
 * @returns {object}
 */
const RENDER_PARAM_FIELDS = [
    "TextureURL", "OffsetX", "OffsetY", "ScaleX", "ScaleY", "Rotation", "Opacity", "Visible",
    "MirrorH", "MirrorV", "RemoveBackground", "ColorizeMode", "MaskURL", "MaskMode", "MaskShape", "MaskShapeWidth",
    "MaskShapeHeight", "MaskFollowTexture", "MaskOffsetX", "MaskOffsetY", "MaskScaleX", "MaskScaleY",
    "MaskScaleLocked", "MaskRotation", "MaskMirrorH", "MaskMirrorV"
];

// 参数解析结果缓存：同一张贴图在角色状态与贴图字段都没变时复用上次结果。
// Key 用 WeakMap，贴图/角色对象被替换后自动释放；贴图重要字段逐项比较，
// 兼容 Visible/ColorizeMode 等原地修改（如列表显隐按钮、调色板模式切换）。
const PARAM_CACHE_FIELDS = [
    ...RENDER_PARAM_FIELDS,
    "Scale", "ActionSettings", "MaskSources", "MaskPoints", "MaskParts", "MaskSourceTransforms",
];
const _characterParamCache = new WeakMap();

function captureParamCacheValues(texture) {
    const values = new Array(PARAM_CACHE_FIELDS.length);
    for (let i = 0; i < PARAM_CACHE_FIELDS.length; i++) values[i] = texture?.[PARAM_CACHE_FIELDS[i]];
    return values;
}

function sameParamCacheValues(texture, values) {
    for (let i = 0; i < PARAM_CACHE_FIELDS.length; i++) {
        if (texture?.[PARAM_CACHE_FIELDS[i]] !== values[i]) return false;
    }
    return true;
}

export function resolveCharacterParams(texture, character, options = {}) {
    const blink = options.blink === true;
    const activeKeys = collectExpressionActionKeys(character);
    const forceKey = getPreviewActionKey(character);
    const cacheable = !!texture && typeof texture === "object"
        && !!character && typeof character === "object";
    const cache = cacheable ? _characterParamCache.get(texture) : null;
    const cacheKey = cacheable
        ? JSON.stringify([blink, forceKey || "", getPoseKey(character?.DrawPose), activeKeys])
        : "";
    if (cache) {
        const cached = cache.get(character);
        if (cached && cached.key === cacheKey && sameParamCacheValues(texture, cached.values)) {
            return cached.result;
        }
    }
    const result = resolveTextureParams(texture, character?.DrawPose, activeKeys, {
        blink,
        forceKey
    });
    if (cacheable) {
        let map = cache ?? _characterParamCache.get(texture);
        if (!map) {
            map = new WeakMap();
            _characterParamCache.set(texture, map);
        }
        map.set(character, { key: cacheKey, values: captureParamCacheValues(texture), result });
    }
    return result;
}

function maskPointsEqual(a, b) {
    if (a === b) return true;
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i]?.[0] !== b[i]?.[0] || a[i]?.[1] !== b[i]?.[1]) return false;
    }
    return true;
}

function maskPartsEqual(a, b) {
    if (a === b) return true;
    const left = normalizeMaskParts(a);
    const right = normalizeMaskParts(b);
    if (left.length !== right.length) return false;
    for (let i = 0; i < left.length; i++) if (left[i] !== right[i]) return false;
    return true;
}

function maskTransformsEqual(a, b) {
    if (a === b) return true;
    const left = normalizeMaskSourceTransforms(a);
    const right = normalizeMaskSourceTransforms(b);
    for (const source of MASK_SOURCE_KEYS) {
        const l = left[source];
        const r = right[source];
        if (!l || !r) {
            if (l || r) return false;
            continue;
        }
        for (const field of MASK_SOURCE_TRANSFORM_FIELDS) {
            if (l[field] !== r[field]) return false;
        }
    }
    return true;
}

/** 比较两份已解析参数是否实际改变画面（用于决定眨眼是否需要独立渲染） */
export function renderParamsEqual(a, b) {
    if (a === b) return true;
    for (let i = 0; i < RENDER_PARAM_FIELDS.length; i++) {
        const field = RENDER_PARAM_FIELDS[i];
        if (a?.[field] !== b?.[field]) return false;
    }
    if (a?.MaskPoints !== b?.MaskPoints && !maskPointsEqual(a?.MaskPoints, b?.MaskPoints)) return false;
    if (a?.MaskParts !== b?.MaskParts && !maskPartsEqual(a?.MaskParts, b?.MaskParts)) return false;
    if (a?.MaskSourceTransforms !== b?.MaskSourceTransforms
        && !maskTransformsEqual(a?.MaskSourceTransforms, b?.MaskSourceTransforms)) return false;
    if (!Array.isArray(a?.MaskSources) && !Array.isArray(b?.MaskSources)) return true;
    if (a?.MaskSources === b?.MaskSources) return true;
    const left = Array.isArray(a?.MaskSources) ? normalizeMaskSources(a.MaskSources) : resolveMaskSources(a);
    const right = Array.isArray(b?.MaskSources) ? normalizeMaskSources(b.MaskSources) : resolveMaskSources(b);
    return left.length === right.length && left.every((value, index) => value === right[index]);
}

/**
 * 把贴图 URL 解析成实际要请求的地址。
 * 插件自身 CDN 的固定资源（命中 MIRRORS 任一来源）在当前来源失败时回退到其余镜像；
 * 其余 URL 原样返回。旧存档里写入的网址（如徽章贴图）即使不是当前入口来源，
 * 只要命中 MIRRORS 中任一来源也会被识别，继续享有多源回退。
 * 渲染、状态判断与「贴图刷新」都走同一份解析，避免各自判断出不同地址。
 * @param {string} url
 * @returns {string}
 */
export function resolveTextureImageUrl(url) {
    if (typeof url !== "string") return "";
    for (const { origin } of MIRRORS) {
        const prefix = origin + "/";
        if (url.startsWith(prefix)) {
            return resolveFixedAssetUrl(url.substring(prefix.length));
        }
    }
    return url;
}

/** 解析当前参数对应的蒙版计划（域名检查 + URL 解析 + 模式归一化），供渲染/状态/刷新共用 */
export function resolveMaskPlan(params) {
    return buildMaskPlan(params, { resolveUrl: resolveTextureImageUrl, isAllowed: isUrlAllowed });
}

/** 单个图片蒙版来源的加载状态；返回统一来源结果（含 kind）。 */
function loadImageMaskSource(source, onReady) {
    if (!source) return { kind: MASK_SOURCE_IMAGE, state: "unavailable" };
    if (!source.allowed) return { kind: MASK_SOURCE_IMAGE, state: "untrusted", url: "", sourceUrl: "" };
    const url = source.url;
    // 先嗅探/解码动图：多帧蒙版固定取第 0 帧；静态图会种下字节给 getCorsImage 复用
    const animation = getAnimatedImage(url, onReady, true);
    if (!animation.loaded) return { kind: MASK_SOURCE_IMAGE, state: "loading", url, sourceUrl: url };
    if (animation.error) return { kind: MASK_SOURCE_IMAGE, state: "failed", url, sourceUrl: url };
    if (!animation.failed) {
        const frame = animation.isAnimated ? resolveAnimatedFrame(animation, 0) : null;
        const image = frame ? frame.canvas : animation.frames[0]?.canvas;
        if (!image) return { kind: MASK_SOURCE_IMAGE, state: frame?.pending ? "loading" : "failed", url, sourceUrl: url };
        const width = animation.width || image.width;
        const height = animation.height || image.height;
        if (isMaskTooLarge(width, height)) return { kind: MASK_SOURCE_IMAGE, state: "too_large", url, sourceUrl: url, width, height };
        return { kind: MASK_SOURCE_IMAGE, state: "ready", url, sourceUrl: url, image, width, height, animated: animation.isAnimated };
    }
    const entry = getCorsImage(url, onReady, true);
    if (entry.failed) return { kind: MASK_SOURCE_IMAGE, state: "failed", url, sourceUrl: url };
    if (!entry.loaded || !entry.img.complete || !entry.img.naturalWidth) return { kind: MASK_SOURCE_IMAGE, state: "loading", url, sourceUrl: url };
    const width = entry.img.naturalWidth;
    const height = entry.img.naturalHeight;
    if (isMaskTooLarge(width, height)) return { kind: MASK_SOURCE_IMAGE, state: "too_large", url, sourceUrl: url, width, height };
    return { kind: MASK_SOURCE_IMAGE, state: "ready", url, sourceUrl: url, image: entry.img, width, height, animated: false };
}

const MASK_SOURCE_ERROR_PRIORITY = ["failed", "too_large", "untrusted", "unavailable"];

/** 身体部位蒙版缓存：单部位裁剪结果与多部位叠加结果都按角色当前姿势/体型源图缓存。 */
const BODY_SHAPE_MASK_CACHE = new Map();
const BODY_UNION_MASK_CACHE = new Map();
const BODY_SHAPE_MASK_CACHE_LIMIT = 24;
const BODY_UNION_MASK_CACHE_LIMIT = 16;

function absoluteMaskAssetUrl(url) {
    if (!url || typeof url !== "string") return "";
    if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
    try {
        const base = typeof location !== "undefined" && location.href
            ? location.href
            : "https://www.bondageprojects.elementfx.com/R135/BondageClub/";
        return new URL(url, base).href;
    } catch (_) {
        return url;
    }
}

/** 读取指定身体部位 AssetGroup 的当前游戏原图；缺失/加载中/失败/超限分别返回状态。 */
function loadBodyGroupSource(character, groupName, onReady) {
    const rawUrl = findBodyGroupAssetUrl(character, groupName);
    if (!rawUrl) return { url: "", state: "unavailable" };
    const url = absoluteMaskAssetUrl(rawUrl);
    const entry = getCorsImage(url, onReady, false);
    if (entry.failed) return { url, state: "failed" };
    if (!entry.loaded || !entry.img.complete || entry.img.naturalWidth <= 0) return { url, state: "loading" };
    const width = entry.img.naturalWidth;
    const height = entry.img.naturalHeight;
    if (isMaskTooLarge(width, height)) return { url, state: "too_large", width, height };
    return { url, state: "ready", image: entry.img, width, height };
}

/** 读取指定身体部位 AssetGroup 在当前角色/姿势上的绘制原点；优先沿用游戏自身坐标。 */
function resolveBodyGroupPlacement(character, groupName) {
    try {
        const appearance = Array.isArray(character?.Appearance) ? character.Appearance : [];
        const item = appearance.find(entry => entry?.Asset?.Group?.Name === groupName);
        const asset = item?.Asset;
        const layer = asset?.Layer?.find?.(entry => entry?.HasImage) || asset?.Layer?.[0];
        if (asset && layer && typeof CommonDrawComputeDrawingCoordinates === "function") {
            const coords = CommonDrawComputeDrawingCoordinates(character, asset, layer, groupName, item.Property);
            if (Number.isFinite(coords?.X) && Number.isFinite(coords?.Y)) {
                return { x: coords.X, y: coords.Y };
            }
        }
    } catch (_) {
        // 缺少游戏绘制上下文时回退到标准 500x1000 画布定位
    }
    const overflow = typeof CanvasUpperOverflow === "number" ? CanvasUpperOverflow : 700;
    return getBodyGroupFallbackPlacement(groupName, overflow);
}

function readAlphaBounds(canvas) {
    try {
        const ctx = canvas.getContext("2d");
        const width = canvas.width;
        const height = canvas.height;
        const pixels = ctx.getImageData(0, 0, width, height).data;
        let left = width, top = height, right = -1, bottom = -1;
        for (let y = 0; y < height; y++) {
            const row = y * width * 4;
            for (let x = 0; x < width; x++) {
                if (pixels[row + x * 4 + 3] <= 0) continue;
                if (x < left) left = x;
                if (x > right) right = x;
                if (y < top) top = y;
                if (y > bottom) bottom = y;
            }
        }
        if (right < left || bottom < top) return null;
        return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
    } catch (_) {
        // 跨域读不到像素时保留完整部位画布，仍按游戏坐标对齐
        return null;
    }
}

function cropAlphaCanvas(canvas, bounds) {
    if (!bounds || (bounds.x === 0 && bounds.y === 0
        && bounds.width === canvas.width && bounds.height === canvas.height)) return canvas;
    const cropped = document.createElement("canvas");
    cropped.width = bounds.width;
    cropped.height = bounds.height;
    const ctx = cropped.getContext("2d");
    if (!ctx) return canvas;
    ctx.drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height,
        0, 0, bounds.width, bounds.height);
    return cropped;
}

function touchLru(map, key, limit) {
    const value = map.get(key);
    if (!value) return null;
    map.delete(key);
    map.set(key, value);
    while (map.size > limit) map.delete(map.keys().next().value);
    return value;
}

/** 获取单个部位（含大腿/小腿/脚及左右拆分）的源图或同尺寸裁剪画布；不修改原图。 */
function getBodyPartMaskCanvas(sourceUrl, image, part) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    const target = resolveBodyLowerPart(part);
    if (!target) return image;
    const key = `${sourceUrl}|${part}|${width}x${height}`;
    const cached = touchLru(BODY_SHAPE_MASK_CACHE, key, BODY_SHAPE_MASK_CACHE_LIMIT);
    if (cached) return cached;
    if (typeof document === "undefined") return image;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return image;
    ctx.drawImage(image, 0, 0);
    let bands = null;
    let pixels = null;
    try {
        pixels = ctx.getImageData(0, 0, width, height).data;
        bands = computeBodyLowerPartBands(pixels, width, height);
    } catch (_) {
        // 跨域图片读不到像素时不做裁剪，避免整层完全透明
        bands = null;
    }
    if (bands) {
        const region = bands[target.band];
        if (!region || region.start >= region.end) {
            ctx.clearRect(0, 0, width, height);
        } else {
            ctx.clearRect(0, 0, width, region.start);
            ctx.clearRect(0, region.end, width, Math.max(0, height - region.end));
            if (target.side) {
                const split = computeBodyLowerSideSplit(pixels, width, height, region);
                const bandHeight = region.end - region.start;
                if (!split) {
                    ctx.clearRect(0, 0, width, height);
                } else if (target.side === "left") {
                    // 游戏自定义图片里角色左侧在图片右半边
                    ctx.clearRect(0, region.start, split.splitX, bandHeight);
                } else {
                    ctx.clearRect(split.splitX, region.start, width - split.splitX, bandHeight);
                }
            }
        }
    }
    BODY_SHAPE_MASK_CACHE.set(key, canvas);
    while (BODY_SHAPE_MASK_CACHE.size > BODY_SHAPE_MASK_CACHE_LIMIT) {
        BODY_SHAPE_MASK_CACHE.delete(BODY_SHAPE_MASK_CACHE.keys().next().value);
    }
    return canvas;
}

/**
 * 解析并合并多个身体部位蒙版。
 * 每个部位读取当前角色实际绘制的 AssetGroup 原图，按游戏坐标绘制到同一角色画布范围的
 * 临时 canvas 上（source-over 叠加透明轮廓），因此多个部位自然对齐且交集/并集不会靠硬编码。
 */
function loadBodyPartsMask(character, partsInput, onReady) {
    const parts = Array.isArray(partsInput) ? partsInput : [];
    if (!parts.length) return { state: "unavailable" };
    const groups = [];
    const partGroups = new Map();
    for (const part of parts) {
        const groupName = getBodyPartGroupName(part);
        if (!groupName) return { state: "unavailable" };
        partGroups.set(part, groupName);
        if (!groups.includes(groupName)) groups.push(groupName);
    }

    const rawUrls = new Map();
    for (const groupName of groups) {
        const rawUrl = findBodyGroupAssetUrl(character, groupName);
        if (!rawUrl) return { state: "unavailable" };
        rawUrls.set(groupName, absoluteMaskAssetUrl(rawUrl));
    }

    const sources = new Map();
    const sourceUrls = [];
    let loading = false;
    let failed = false;
    let tooLarge = false;
    let tooLargeW = 0;
    let tooLargeH = 0;
    for (const groupName of groups) {
        const url = rawUrls.get(groupName);
        if (!sourceUrls.includes(url)) sourceUrls.push(url);
        const source = loadBodyGroupSource(character, groupName, onReady);
        if (source.state === "unavailable") return { state: "unavailable" };
        if (source.state === "failed") failed = true;
        else if (source.state === "too_large") {
            tooLarge = true;
            tooLargeW = source.width || 0;
            tooLargeH = source.height || 0;
        } else if (source.state === "loading") loading = true;
        else if (source.state === "ready") {
            sources.set(groupName, {
                ...source,
                placement: resolveBodyGroupPlacement(character, groupName)
            });
        }
    }
    const sourceKey = sourceUrls.join("|");
    if (failed) return { state: "failed", url: sourceKey, sourceUrl: sourceKey, sourceUrls };
    if (tooLarge) return { state: "too_large", url: sourceKey, sourceUrl: sourceKey, sourceUrls, width: tooLargeW, height: tooLargeH };
    if (loading) return { state: "loading", url: sourceKey, sourceUrl: sourceKey, sourceUrls };

    const entries = parts.map(part => {
        const groupName = partGroups.get(part);
        const source = sources.get(groupName);
        return { part, groupName, ...source };
    });
    const cacheKey = entries.map(entry =>
        `${entry.part}:${entry.groupName}:${entry.url}:${entry.width}x${entry.height}:${entry.placement.x},${entry.placement.y}`
    ).join("|");
    const cached = touchLru(BODY_UNION_MASK_CACHE, cacheKey, BODY_UNION_MASK_CACHE_LIMIT);
    if (cached) return cached;

    const minX = Math.min(...entries.map(entry => entry.placement.x));
    const minY = Math.min(...entries.map(entry => entry.placement.y));
    const maxX = Math.max(...entries.map(entry => entry.placement.x + entry.width));
    const maxY = Math.max(...entries.map(entry => entry.placement.y + entry.height));
    const width = Math.max(1, Math.round(maxX - minX));
    const height = Math.max(1, Math.round(maxY - minY));
    if (isMaskTooLarge(width, height)) {
        return { state: "too_large", url: sourceKey, sourceUrl: sourceKey, sourceUrls, width, height };
    }

    let canvas = null;
    let outX = minX;
    let outY = minY;
    let outWidth = width;
    let outHeight = height;
    if (typeof document !== "undefined") {
        canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return { state: "failed", url: sourceKey, sourceUrl: sourceKey, sourceUrls, width, height };
        ctx.clearRect(0, 0, width, height);
        for (const entry of entries) {
            const partCanvas = getBodyPartMaskCanvas(entry.url, entry.image, entry.part);
            ctx.drawImage(partCanvas, entry.placement.x - minX, entry.placement.y - minY);
        }
        const bounds = readAlphaBounds(canvas);
        if (bounds) {
            canvas = cropAlphaCanvas(canvas, bounds);
            outX += bounds.x;
            outY += bounds.y;
            outWidth = bounds.width;
            outHeight = bounds.height;
        }
    }

    const result = {
        state: "ready",
        url: sourceKey,
        sourceUrl: sourceKey,
        sourceUrls,
        image: canvas ?? entries[0]?.image ?? null,
        width: outWidth,
        height: outHeight,
        placement: { x: outX, y: outY }
    };
    if (typeof document !== "undefined") {
        BODY_UNION_MASK_CACHE.set(cacheKey, result);
        while (BODY_UNION_MASK_CACHE.size > BODY_UNION_MASK_CACHE_LIMIT) {
            BODY_UNION_MASK_CACHE.delete(BODY_UNION_MASK_CACHE.keys().next().value);
        }
    }
    return result;
}

/**
 * 读取蒙版当前状态。
 * - 图片 URL：静态图复用 getCorsImage；多帧 GIF/APNG 固定取第 0 帧（resolveAnimatedFrame）
 * - 身体部位预设：读取当前角色实际绘制的 BodyUpper/BodyLower 原图并按大腿/小腿区域裁剪
 * - 自定义形状：无需加载图片，用顶点直接构造路径
 * - 未配置返回 none；域名不可信返回 untrusted；超限返回 too_large；部位不存在返回 unavailable
 * @param {object} params - resolvePoseParams 之后的渲染参数
 * @param {() => void} [onReady] - 尚未加载完成时注册一次完成回调
 * @param {object} [character] - 目标角色（身体部位预设需要读取其绘制清单）
 * @returns {{ plan: object, state: "none"|"untrusted"|"loading"|"failed"|"too_large"|"unavailable"|"ready", url?: string, sourceUrl?: string, image?: CanvasImageSource|null, width?: number, height?: number, animated?: boolean }}
 */
export function getMaskImage(params, onReady, character, preResolvedPlan = null) {
    const plan = preResolvedPlan || resolveMaskPlan(params);
    if (!plan.configured) return { plan, state: "none", invalid: plan.invalid, sources: [] };

    const results = [];
    for (const source of plan.sources) {
        if (source.kind === MASK_SOURCE_CUSTOM) {
            results.push({
                kind: MASK_SOURCE_CUSTOM, state: "ready", image: null,
                points: source.points, width: source.width, height: source.height,
                url: "", sourceUrl: "", sourceUrls: []
            });
        } else if (source.kind === MASK_SOURCE_BODY) {
            const body = loadBodyPartsMask(character, source.parts, onReady);
            results.push({
                kind: MASK_SOURCE_BODY, ...body,
                url: body.url || "", sourceUrl: body.sourceUrl || body.url || "",
                sourceUrls: body.sourceUrls || []
            });
        } else {
            results.push(loadImageMaskSource(source, onReady));
        }
    }
    if (!results.length) return { plan, state: "none", invalid: plan.invalid, sources: [] };

    const sourceUrls = [];
    for (const result of results) {
        for (const url of Array.isArray(result.sourceUrls) ? result.sourceUrls : [result.url]) {
            if (url && !sourceUrls.includes(url)) sourceUrls.push(url);
        }
    }

    const failedState = MASK_SOURCE_ERROR_PRIORITY.find(state => results.some(result => result.state === state));
    const aggregateState = failedState || (results.some(result => result.state === "loading") ? "loading" : "ready");
    const primary = results[0];
    const base = {
        plan,
        state: aggregateState,
        sources: results,
        sourceUrls,
        sourceUrl: primary.sourceUrl || primary.url || sourceUrls[0] || "",
        url: primary.url || "",
        image: primary.image ?? null,
        width: primary.width,
        height: primary.height,
        placement: primary.placement,
        animated: primary.animated === true
    };
    if (aggregateState !== "ready") {
        const failed = results.find(result => result.state === aggregateState) || primary;
        return {
            ...base,
            url: failed.url || base.url,
            sourceUrl: failed.sourceUrl || failed.url || "",
            width: failed.width,
            height: failed.height
        };
    }
    return base;
}

/** 当前玩家屏蔽名单（贴图显示与列表预览共用同一份） */
export function getBlockedPlayers() {
    try {
        const s = Player?.ExtensionSettings?.ShuangCustomAssets;
        return Array.isArray(s?.blockedPlayers) ? s.blockedPlayers : [];
    } catch (_) {
        return [];
    }
}

/**
 * 这张贴图是否因玩家屏蔽而不会显示。
 * 贴图来源者、最近配置者、以及当前角色本人的 MemberNumber 都在屏蔽名单时跳过。
 * @param {object} texture
 * @param {object} character - 当前绘制/预览的角色
 * @param {number[]} [blockedPlayers]
 */
export function isTextureBlocked(texture, character, blockedPlayers = getBlockedPlayers()) {
    if (!blockedPlayers.length) return false;
    const texSource = texture?.TextureURLSource || 0;
    const texConfig = texture?.CurrentConfigurator || 0;
    return blockedPlayers.includes(character?.MemberNumber) ||
        (texSource > 0 && blockedPlayers.includes(texSource)) ||
        (texConfig > 0 && blockedPlayers.includes(texConfig));
}

/**
 * 判断一张贴图当前实际会显示成什么状态：
 * - "none"    未配置 URL、Visible=false 或已被屏蔽：本来就不该显示，不算异常
 * - "ready"   已通过域名检查且图片/动图已就绪
 * - "loading" 仍在下载或解析
 * - "failed"  域名不可信、图片加载失败、GIF 解码失败或内容为空
 * 玩家屏蔽不在这里判断：调用方应先排除被屏蔽的贴图，避免把「主动不看」当成加载异常。
 * @param {object} params
 * @param {object} [character] - 蒙版使用身体部位预设时需要读取目标角色的绘制清单
 * @returns {"none"|"ready"|"loading"|"failed"}
 */
export function getTextureStatusFromParams(params, character) {
    if (!params || !params.TextureURL || params.Visible === false) return "none";
    if (!isUrlAllowed(params.TextureURL)) return "failed";

    const imageUrl = resolveTextureImageUrl(params.TextureURL);

    let textureStatus = "ready";
    const animation = getAnimatedImage(imageUrl, undefined, getAnimatedImageEnabled());
    if (animation.error) {
        textureStatus = "failed";
    } else if (!animation.loaded) {
        textureStatus = "loading";
    } else if (!animation.failed) {
        textureStatus = animation.isAnimated
            ? (animation.frames.length > 0 ? "ready" : "failed")
            : (animation.frames[0] ? "ready" : "failed");
    } else {
        // 内容不是动图（或动图解析器不可用）：交还给静态图片管线
        const image = getCorsImage(imageUrl, undefined, true);
        if (image.failed) textureStatus = "failed";
        else if (!image.loaded || !image.img.complete || image.img.naturalWidth <= 0) textureStatus = "loading";
        else if (params.RemoveBackground === true) {
            // 去背处理中同样算 loading：否则 HideOnlyWhenReady 会在处理完成前就隐藏原服装
            const cutout = getCutoutCanvas(imageUrl);
            textureStatus = cutout.loaded ? "ready" : "loading";
        }
    }

    const maskPlan = resolveMaskPlan(params);
    if (!maskPlan.configured) return textureStatus;
    const mask = getMaskImage(params, undefined, character, maskPlan);
    return mergeMaskStatus(textureStatus, mask.state, mask.plan.configured);
}

/** 兼容旧签名：只按姿势解析（不带角色表情/眨眼状态）；可选传入角色用于身体部位蒙版 */
export function getTextureStatus(texture, drawPose, character) {
    return getTextureStatusFromParams(resolvePoseParams(texture, drawPose), character);
}

/** 按角色当前动作状态判断贴图状态 */
export function getTextureStatusForCharacter(texture, character, options = {}) {
    return getTextureStatusFromParams(resolveCharacterParams(texture, character, options), character);
}

/**
 * 「隐藏部位异常保护」：所有应当显示的贴图都就绪时，才允许隐藏游戏原本的服装。
 * 没有配置任何可显示贴图时返回 true（不阻止用户纯用隐藏功能）。
 * @param {object} item
 * @param {object} character - 需要包含 DrawPose 与 MemberNumber
 * @returns {boolean}
 */
export function allTexturesReadyForHide(item, character) {
    if (!character) return true;
    const textures = item?.Property?.Textures;
    if (!Array.isArray(textures)) return true;

    const blockedPlayers = getBlockedPlayers();
    const loadAllowed = isCharacterTextureLoadAllowed(character);
    for (const texture of textures.slice(0, MAX_TEXTURE_COUNT)) {
        if (!texture) continue;
        const normalParams = resolveCharacterParams(texture, character, { blink: false });
        // 没有眨眼动作条目的贴图，眨眼不会改变解析结果
        const blinkParams = hasBlinkActionSettings(texture)
            ? resolveCharacterParams(texture, character, { blink: true })
            : normalParams;
        const parameterVariants = [normalParams];
        // 眨眼帧不会触发 CharacterRefresh，必须在正常判断时就确认眨眼变体也已就绪
        if (!renderParamsEqual(normalParams, blinkParams)) parameterVariants.push(blinkParams);
        for (const params of parameterVariants) {
            // 本来就不显示的贴图（未配置 URL、玩家手动隐藏、眨眼时主动隐藏）不参与保护
            if (!params.TextureURL || params.Visible === false) continue;
            // 范围外玩家不会加载贴图：不调用 getTextureStatusFromParams（避免把贴图塞进下载队列），
            // 直接保留原服装，避免衣服被隐藏却什么都没画出来
            if (!loadAllowed) return false;
            // 被屏蔽的贴图同样不会显示：与加载失败一样保留原服装，避免衣服被隐藏却什么都没画出来
            if (isTextureBlocked(texture, character, blockedPlayers)) return false;
            if (getTextureStatusFromParams(params, character) !== "ready") return false;
        }
    }
    return true;
}
