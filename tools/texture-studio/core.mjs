/**
 * SCA Texture Studio - pure math/schema layer.
 *
 * These functions intentionally mirror src/assets/render.js,
 * src/assets/textureValidation.js and src/assets/constants.js. The studio is a
 * standalone page, so it cannot import the plugin bundle; tests keep the two
 * implementations honest.
 */

export const CONFIG_TYPE = "ShuangCustomAssets";
export const CONFIG_VERSION = 8;
export const MAX_TEXTURES = 18;
export const MAX_URL_LENGTH = 1000;
export const MAX_ALIAS_LENGTH = 200;
export const MAX_SOURCE_SIDE = 8192;
export const MAX_DECODED_AREA = 16777216;
export const DOWNLOAD_LIMIT_BYTES = 20 * 1024 * 1024;
export const DOWNLOAD_TIMEOUT_MS = 15000;

export const DEFAULT_ANCHOR = Object.freeze({ x: 125, y: 225 });
export const DEFAULT_LAYER_PRIORITY = 50;

/**
 * BC's visible character canvas: CanvasDrawWidth = 500 and DrawCharacter crops
 * the 1000px character region out of CanvasDrawHeight (1000 + overflows).
 * SCA's AfterDraw X/Y live in this 500x1000 space.
 */
export const SCA_CANVAS_WIDTH = 500;
export const SCA_CANVAS_HEIGHT = 1000;

export const LAYER_NAMES = Object.freeze(
    Array.from({ length: MAX_TEXTURES }, (_, index) => `Layer${index + 1}`)
);

export const POSE_GROUPS = Object.freeze({
    upper: Object.freeze(["BaseUpper", "Yoked", "OverTheHead", "BackBoxTie", "BackElbowTouch", "BackCuffs"]),
    lower: Object.freeze(["BaseLower", "LegsClosed", "Kneel", "KneelingSpread", "Spread"]),
    full: Object.freeze(["Hogtied", "AllFours"])
});

export const POSE_KEYS = Object.freeze([
    ...POSE_GROUPS.upper.flatMap(upper => POSE_GROUPS.lower.map(lower => `${upper}+${lower}`)),
    ...POSE_GROUPS.full
]);

export const MAX_MASK_POINTS = 256;
export const MAX_MASK_SHAPE_DIM = 8192;
const MASK_BODY_PARTS = Object.freeze([
    "head", "bodyUpper", "armsLeft", "handsLeft", "armsRight", "handsRight",
    "bodyLower", "hips", "thigh", "thighLeft", "thighRight", "calf", "calfLeft", "calfRight",
    "feet", "feetLeft", "feetRight"
]);

const MASK_SHAPES = Object.freeze(["", "custom", "bodyParts", "bodyUpper", "bodyLower", "thigh", "calf"]);
const MASK_SOURCES = Object.freeze(["image", "custom", "body"]);
const MASK_BODY_SHAPES = Object.freeze(["bodyUpper", "bodyLower", "thigh", "calf"]);

const NUMBER_RANGES = Object.freeze({
    OffsetX: [-10000, 10000],
    OffsetY: [-10000, 10000],
    ScaleX: [0, 2000],
    ScaleY: [0, 2000],
    Rotation: [-360, 360],
    Opacity: [0, 100],
    MaskOffsetX: [-10000, 10000],
    MaskOffsetY: [-10000, 10000],
    MaskScaleX: [0, 2000],
    MaskScaleY: [0, 2000],
    MaskRotation: [-360, 360],
    MaskShapeWidth: [0, 8192],
    MaskShapeHeight: [0, 8192]
});

const BOOLEAN_FIELDS = Object.freeze([
    "Visible", "MirrorH", "MirrorV", "ScaleLocked", "RemoveBackground",
    "MaskFollowTexture", "MaskScaleLocked", "MaskMirrorH", "MaskMirrorV"
]);

function normalizeMaskParts(raw) {
    if (!Array.isArray(raw)) return [];
    const selected = new Set();
    for (const value of raw.slice(0, 64)) {
        if (typeof value !== "string") continue;
        const key = value.trim();
        if (MASK_BODY_PARTS.includes(key)) selected.add(key);
    }
    return MASK_BODY_PARTS.filter(key => selected.has(key));
}

function normalizeMaskSources(raw) {
    if (!Array.isArray(raw)) return [];
    const selected = new Set();
    for (const value of raw.slice(0, 16)) {
        if (typeof value !== "string") continue;
        const key = value.trim();
        if (MASK_SOURCES.includes(key)) selected.add(key);
    }
    return MASK_SOURCES.filter(key => selected.has(key));
}

const MASK_SOURCE_TRANSFORM_NUMERIC = Object.freeze({
    MaskOffsetX: [0, -10000, 10000],
    MaskOffsetY: [0, -10000, 10000],
    MaskScaleX: [100, 0, 2000],
    MaskScaleY: [100, 0, 2000],
    MaskRotation: [0, -360, 360]
});
const MASK_SOURCE_TRANSFORM_BOOLEAN = Object.freeze({
    MaskScaleLocked: true, MaskMirrorH: false, MaskMirrorV: false
});
function normalizeMaskSourceTransform(raw) {
    const result = {
        MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100,
        MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false
    };
    if (!isRecord(raw)) return result;
    for (const [field, [fallback, min, max]] of Object.entries(MASK_SOURCE_TRANSFORM_NUMERIC)) {
        const value = raw[field];
        if (value === undefined || value === null || value === "") {
            result[field] = fallback;
            continue;
        }
        const number = Number(value);
        result[field] = Number.isFinite(number) ? clamp(Math.trunc(number), min, max) : fallback;
    }
    for (const [field, fallback] of Object.entries(MASK_SOURCE_TRANSFORM_BOOLEAN)) {
        result[field] = typeof raw[field] === "boolean" ? raw[field] : fallback;
    }
    return result;
}
function normalizeMaskSourceTransforms(raw) {
    if (!isRecord(raw)) return {};
    const result = {};
    for (const source of MASK_SOURCES) {
        if (!isRecord(raw[source])) continue;
        result[source] = normalizeMaskSourceTransform(raw[source]);
    }
    return result;
}

function resolveMaskSources(raw) {
    if (Array.isArray(raw?.MaskSources)) return normalizeMaskSources(raw.MaskSources);
    const shape = typeof raw?.MaskShape === "string" ? raw.MaskShape.trim() : "";
    if (shape === "custom") return ["custom"];
    if (shape === "bodyParts" || MASK_BODY_SHAPES.includes(shape)) return ["body"];
    return ["image"];
}

function legacyMaskShapeForSources(sources, parts) {
    const normalized = normalizeMaskSources(sources);
    const normalizedParts = normalizeMaskParts(parts);
    if (normalized.includes("body")) {
        return normalizedParts.length === 1 && MASK_BODY_SHAPES.includes(normalizedParts[0])
            ? normalizedParts[0] : "bodyParts";
    }
    if (normalized.includes("custom")) return "custom";
    return "";
}

function normalizeMaskPoints(raw) {
    if (!Array.isArray(raw)) return [];
    const points = [];
    for (const point of raw.slice(0, MAX_MASK_POINTS)) {
        if (!Array.isArray(point) || point.length < 2) continue;
        const x = Number(point[0]);
        const y = Number(point[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        points.push([clamp(Math.round(x), 0, MAX_MASK_SHAPE_DIM), clamp(Math.round(y), 0, MAX_MASK_SHAPE_DIM)]);
    }
    return points;
}

const DEFAULT_RENDER = Object.freeze({
    TextureURL: "",
    OffsetX: 1,
    OffsetY: 1,
    ScaleX: 100,
    ScaleY: 100,
    ScaleLocked: true,
    Rotation: 0,
    Visible: true,
    Opacity: 100,
    MirrorH: false,
    MirrorV: false,
    RemoveBackground: false,
    MaskURL: "",
    MaskMode: "keep",
    MaskSources: ["image"],
    MaskSourceTransforms: {},
    MaskShape: "",
    MaskParts: [],
    MaskPoints: [],
    MaskShapeWidth: 0,
    MaskShapeHeight: 0,
    MaskFollowTexture: true,
    MaskOffsetX: 0,
    MaskOffsetY: 0,
    MaskScaleX: 100,
    MaskScaleY: 100,
    MaskScaleLocked: true,
    MaskRotation: 0,
    MaskMirrorH: false,
    MaskMirrorV: false
});

const HIDE_KEYS = Object.freeze([
    "hideEmoticon", "hideCosplay", "hideFacial", "hideHead",
    "hideBodyUpper", "hideBodyLower", "hideClothing", "hideItems"
]);

export function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

export function toFiniteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

export function toIntOr(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.trunc(number) : fallback;
}

function rotateVector(x, y, radians) {
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return { x: x * cos - y * sin, y: x * sin + y * cos };
}

function mirrorVector(x, y, mirrorH, mirrorV) {
    return { x: x * (mirrorH ? -1 : 1), y: y * (mirrorV ? -1 : 1) };
}

/**
 * Exact render geometry used by SCA's renderTexture.
 * Width/height and the rotation bbox are rounded exactly like the plugin.
 */
export function computeLayout(input = {}) {
    const sourceWidth = Math.max(0, toFiniteNumber(input.sourceWidth, 0));
    const sourceHeight = Math.max(0, toFiniteNumber(input.sourceHeight, 0));
    const scaleX = toFiniteNumber(input.scaleX, 100);
    const scaleY = toFiniteNumber(input.scaleY, 100);
    const anchorX = toFiniteNumber(input.anchorX, DEFAULT_ANCHOR.x);
    const anchorY = toFiniteNumber(input.anchorY, DEFAULT_ANCHOR.y);
    const offsetX = toFiniteNumber(input.offsetX, 0);
    const offsetY = toFiniteNumber(input.offsetY, 0);
    const rotation = toFiniteNumber(input.rotation, 0);

    const width = Math.round(sourceWidth * scaleX / 100);
    const height = Math.round(sourceHeight * scaleY / 100);
    const radians = rotation * Math.PI / 180;
    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));
    const bboxWidth = Math.round(width * cos + height * sin);
    const bboxHeight = Math.round(width * sin + height * cos);
    const centerX = anchorX + offsetX + width / 2;
    const centerY = anchorY + offsetY + height / 2;
    const drawX = anchorX + offsetX - (bboxWidth - width) / 2;
    const drawY = anchorY + offsetY - (bboxHeight - height) / 2;

    const corners = [
        [-width / 2, -height / 2],
        [width / 2, -height / 2],
        [width / 2, height / 2],
        [-width / 2, height / 2]
    ].map(([x, y]) => {
        const point = rotateVector(x, y, radians);
        return { x: centerX + point.x, y: centerY + point.y };
    });

    return {
        sourceWidth, sourceHeight,
        width, height, bboxWidth, bboxHeight,
        anchorX, anchorY, offsetX, offsetY,
        scaleX, scaleY, rotation, radians,
        mirrorH: input.mirrorH === true,
        mirrorV: input.mirrorV === true,
        centerX, centerY, drawX, drawY,
        corners,
        bboxArea: bboxWidth * bboxHeight
    };
}

/** Map a source-image pixel to character-canvas coordinates. */
export function worldPointFromSource(layout, sourceX, sourceY, mirrorH = layout.mirrorH, mirrorV = layout.mirrorV) {
    const scaleX = layout.sourceWidth > 0 ? layout.width / layout.sourceWidth : 0;
    const scaleY = layout.sourceHeight > 0 ? layout.height / layout.sourceHeight : 0;
    const localX = sourceX * scaleX - layout.width / 2;
    const localY = sourceY * scaleY - layout.height / 2;
    const mirrored = mirrorVector(localX, localY, mirrorH, mirrorV);
    const rotated = rotateVector(mirrored.x, mirrored.y, layout.radians);
    return { x: layout.centerX + rotated.x, y: layout.centerY + rotated.y };
}

/** Inverse of worldPointFromSource; returns fractional source pixels. */
export function sourcePointFromWorld(layout, worldX, worldY, mirrorH = layout.mirrorH, mirrorV = layout.mirrorV) {
    const dx = worldX - layout.centerX;
    const dy = worldY - layout.centerY;
    const local = rotateVector(dx, dy, -layout.radians);
    const unmirrored = mirrorVector(local.x, local.y, mirrorH, mirrorV);
    const scaleX = layout.width > 0 ? layout.width / layout.sourceWidth : 1;
    const scaleY = layout.height > 0 ? layout.height / layout.sourceHeight : 1;
    return {
        x: (unmirrored.x + layout.width / 2) / scaleX,
        y: (unmirrored.y + layout.height / 2) / scaleY
    };
}

/**
 * Keep the cropped image's content in place. The crop origin becomes the new
 * image's top-left; rotation/mirror are applied in rendered space, exactly as
 * renderTexture draws the bbox canvas.
 */
export function compensateCrop(input = {}) {
    const oldSourceWidth = Math.max(0, toFiniteNumber(input.oldSourceWidth, 0));
    const oldSourceHeight = Math.max(0, toFiniteNumber(input.oldSourceHeight, 0));
    const newSourceWidth = Math.max(0, toFiniteNumber(input.newSourceWidth, 0));
    const newSourceHeight = Math.max(0, toFiniteNumber(input.newSourceHeight, 0));
    const scaleX = toFiniteNumber(input.scaleX, 100);
    const scaleY = toFiniteNumber(input.scaleY, 100);
    const rotation = toFiniteNumber(input.rotation, 0);
    const radians = rotation * Math.PI / 180;
    const mirrorH = input.mirrorH === true;
    const mirrorV = input.mirrorV === true;
    const offsetX = toFiniteNumber(input.offsetX, 0);
    const offsetY = toFiniteNumber(input.offsetY, 0);
    const cropLeft = toFiniteNumber(input.cropLeft, 0);
    const cropTop = toFiniteNumber(input.cropTop, 0);

    const oldWidth = Math.round(oldSourceWidth * scaleX / 100);
    const oldHeight = Math.round(oldSourceHeight * scaleY / 100);
    const newWidth = Math.round(newSourceWidth * scaleX / 100);
    const newHeight = Math.round(newSourceHeight * scaleY / 100);

    if (!oldSourceWidth || !oldSourceHeight || !newSourceWidth || !newSourceHeight) {
        return { offsetX: Math.round(offsetX), offsetY: Math.round(offsetY) };
    }

    const sourceScaleX = oldWidth / oldSourceWidth;
    const sourceScaleY = oldHeight / oldSourceHeight;
    const local = mirrorVector(
        cropLeft * sourceScaleX - oldWidth / 2,
        cropTop * sourceScaleY - oldHeight / 2,
        mirrorH,
        mirrorV
    );
    const moved = rotateVector(local.x, local.y, radians);
    const newHalf = mirrorVector(newWidth / 2, newHeight / 2, mirrorH, mirrorV);
    const newHalfRotated = rotateVector(newHalf.x, newHalf.y, radians);

    return {
        offsetX: Math.round(offsetX + oldWidth / 2 - newWidth / 2 + moved.x + newHalfRotated.x),
        offsetY: Math.round(offsetY + oldHeight / 2 - newHeight / 2 + moved.y + newHalfRotated.y)
    };
}

/** Inclusive alpha bounding box; returns null for a fully transparent image. */
export function alphaBounds(imageData, threshold = 1) {
    if (!imageData || !imageData.data || !imageData.width || !imageData.height) return null;
    const { data, width, height } = imageData;
    let left = width, top = height, right = -1, bottom = -1;
    for (let y = 0; y < height; y++) {
        const row = y * width * 4;
        for (let x = 0; x < width; x++) {
            if (data[row + x * 4 + 3] >= threshold) {
                if (x < left) left = x;
                if (x > right) right = x;
                if (y < top) top = y;
                if (y > bottom) bottom = y;
            }
        }
    }
    if (right < left || bottom < top) return null;
    return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** Mirrors sanitizeRenderParams in src/assets/textureValidation.js. */
export function normalizeRenderParams(raw, partial = false) {
    if (!isRecord(raw)) return partial ? {} : { ...DEFAULT_RENDER };
    const result = partial ? {} : { ...DEFAULT_RENDER };
    if (typeof raw.TextureURL === "string") {
        result.TextureURL = raw.TextureURL.trim().slice(0, MAX_URL_LENGTH);
    }
    if (typeof raw.MaskURL === "string") {
        result.MaskURL = raw.MaskURL.trim().slice(0, MAX_URL_LENGTH);
    }
    if (raw.MaskMode === "keep" || raw.MaskMode === "cut") result.MaskMode = raw.MaskMode;
    else if (!partial) result.MaskMode = "keep";
    if (raw.MaskSources !== undefined) result.MaskSources = normalizeMaskSources(raw.MaskSources);
    else if (raw.MaskShape !== undefined) result.MaskSources = resolveMaskSources({ MaskShape: raw.MaskShape });
    if (raw.MaskSourceTransforms !== undefined) {
        result.MaskSourceTransforms = normalizeMaskSourceTransforms(raw.MaskSourceTransforms);
    } else if (!partial) {
        result.MaskSourceTransforms = {};
    }
    if (raw.MaskShape !== undefined) {
        const shape = typeof raw.MaskShape === "string" ? raw.MaskShape.trim() : "";
        result.MaskShape = MASK_SHAPES.includes(shape) ? shape : "";
    }
    else if (!partial) result.MaskShape = "";
    if (raw.MaskParts !== undefined) result.MaskParts = normalizeMaskParts(raw.MaskParts);
    else if (!partial) result.MaskParts = [];
    if (!partial && raw.MaskShape === undefined && raw.MaskSources !== undefined) {
        result.MaskShape = legacyMaskShapeForSources(result.MaskSources, result.MaskParts);
    }
    if (raw.MaskPoints !== undefined) result.MaskPoints = normalizeMaskPoints(raw.MaskPoints);
    else if (!partial) result.MaskPoints = [];
    for (const [key, [min, max]] of Object.entries(NUMBER_RANGES)) {
        let source = raw[key];
        if ((key === "ScaleX" || key === "ScaleY") && (source === undefined || source === null || source === "")) {
            source = raw.Scale;
        }
        if (source === undefined || source === null || source === "") continue;
        const number = Number(source);
        if (Number.isFinite(number)) result[key] = clamp(Math.trunc(number), min, max);
    }
    // 动作级图层优先级（仅 ActionSettings 条目允许，全局仍走 overridePriority）
    if (partial && raw.LayerPriority !== undefined && raw.LayerPriority !== null && raw.LayerPriority !== "") {
        const number = Number(raw.LayerPriority);
        if (Number.isFinite(number)) result.LayerPriority = clamp(Math.trunc(number), -99, 99);
    }
    for (const key of BOOLEAN_FIELDS) {
        if (typeof raw[key] === "boolean") result[key] = raw[key];
    }
    return result;
}

const ACTION_ATOM_SEPARATOR = "\u001f";
const MAX_ACTION_ATOMS = 16;
const MAX_ACTION_KEY_LENGTH = 512;
const MAX_ACTION_SETTINGS = 400;
const BLINK_ACTION_KEY = "Blink";
const POSE_KEY_PATTERN = /^[A-Za-z]+(?:\+[A-Za-z]+)*$/;
const EXPRESSION_KEY_PATTERN = /^Expression:[^:\u0000-\u001f]{1,64}:[^:\u0000-\u001f]{1,64}$/;

function isKnownActionKey(key) {
    if (typeof key !== "string" || key.length === 0 || key.length > MAX_ACTION_KEY_LENGTH) return false;
    const tokens = key.split(ACTION_ATOM_SEPARATOR);
    if (tokens.length === 0 || tokens.length > MAX_ACTION_ATOMS) return false;
    const seen = new Set();
    const expressionGroups = new Set();
    let poseCount = 0;
    let blinkCount = 0;
    for (const token of tokens) {
        if (!token || seen.has(token)) return false;
        seen.add(token);
        if (token === BLINK_ACTION_KEY) {
            blinkCount++;
        } else if (EXPRESSION_KEY_PATTERN.test(token)) {
            const rest = token.slice("Expression:".length);
            const sep = rest.indexOf(":");
            const group = rest.slice(0, sep);
            if (!group || !rest.slice(sep + 1) || expressionGroups.has(group)) return false;
            expressionGroups.add(group);
        } else if (POSE_KEY_PATTERN.test(token)) {
            poseCount++;
        } else {
            return false;
        }
    }
    return poseCount <= 1 && blinkCount <= 1;
}

function collectKnownActionEntries(raw) {
    const result = {};
    const add = (key, entry) => {
        if (!isRecord(entry) || Object.keys(result).length >= MAX_ACTION_SETTINGS) return;
        result[key] = { ...normalizeRenderParams(entry, true), enabled: entry.enabled === true };
    };
    if (isRecord(raw.PoseSettings)) {
        for (const [key, pose] of Object.entries(raw.PoseSettings).slice(0, MAX_ACTION_SETTINGS)) {
            if (POSE_KEY_PATTERN.test(key)) add(key, pose);
        }
    }
    if (isRecord(raw.StateSettings)) {
        for (const [key, state] of Object.entries(raw.StateSettings).slice(0, MAX_ACTION_SETTINGS)) {
            if (key === BLINK_ACTION_KEY || (typeof key === "string" && key.length <= 200 && EXPRESSION_KEY_PATTERN.test(key))) {
                add(key, state);
            }
        }
    }
    if (isRecord(raw.ActionSettings)) {
        for (const [key, state] of Object.entries(raw.ActionSettings).slice(0, MAX_ACTION_SETTINGS)) {
            if (isKnownActionKey(key)) add(key, state);
        }
    }
    return result;
}

const PLAYSCRIPT_KNOWN_EVENT_KEYS = new Set(["show", "hide"]);
const PLAYSCRIPT_EVENT_ID_MAX_LEN = 256;
const PLAYSCRIPT_CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;

function sanitizePlayScriptEvents(raw) {
    if (!isRecord(raw)) return {};
    const result = {};
    for (const [key, value] of Object.entries(raw)) {
        if (!PLAYSCRIPT_KNOWN_EVENT_KEYS.has(key) || typeof value !== "string") continue;
        const trimmed = value.trim();
        if (!trimmed || PLAYSCRIPT_CONTROL_CHAR_PATTERN.test(trimmed)) continue;
        result[key] = trimmed.slice(0, PLAYSCRIPT_EVENT_ID_MAX_LEN);
    }
    return result;
}

/** Mirrors sanitizeTexture; throws on non-objects like the importer does. */
export function normalizeTexture(raw) {
    if (!isRecord(raw)) throw new Error("Invalid texture configuration");
    const result = normalizeRenderParams(raw);
    result.Alias = typeof raw.Alias === "string" ? raw.Alias.slice(0, MAX_ALIAS_LENGTH) : "";
    for (const key of ["TextureURLSource", "CurrentConfigurator"]) {
        result[key] = Number.isSafeInteger(raw[key]) && raw[key] > 0 ? raw[key] : 0;
    }
    result.ActionSettings = collectKnownActionEntries(raw);
    result.PlayScriptEvents = sanitizePlayScriptEvents(raw.PlayScriptEvents);
    return result;
}

/** Build a valid v8 export, optionally replacing one layer in an imported config. */
export function buildConfig(input = {}) {
    const texture = normalizeTexture(input.texture);
    const layerIndex = clamp(toIntOr(input.layerIndex, 0), 0, MAX_TEXTURES - 1);
    const layerName = LAYER_NAMES[layerIndex];
    const priority = Number.isFinite(Number(input.priority)) ? clamp(Math.trunc(Number(input.priority)), -99, 99) : null;

    if (isRecord(input.baseConfig) && Array.isArray(input.baseConfig.textures)) {
        const config = JSON.parse(JSON.stringify(input.baseConfig));
        config.type = CONFIG_TYPE;
        config.version = CONFIG_VERSION;
        config.textures = config.textures.slice(0, MAX_TEXTURES);
        while (config.textures.length < layerIndex) config.textures.push(null);
        config.textures[layerIndex] = texture;
        if (!isRecord(config.overridePriority)) config.overridePriority = {};
        if (priority === null) delete config.overridePriority[layerName];
        else config.overridePriority[layerName] = priority;
        if (!isRecord(config.hideOverrides)) config.hideOverrides = {};
        return config;
    }

    const config = {
        type: CONFIG_TYPE,
        version: CONFIG_VERSION,
        textures: [texture],
        overridePriority: {}
    };
    if (priority !== null) config.overridePriority[layerName] = priority;
    for (const key of HIDE_KEYS) config[key] = false;
    config.hideOnlyWhenReady = false;
    config.hideOverrides = {};
    return config;
}

export function fitContain(contentWidth, contentHeight, boxWidth, boxHeight) {
    if (contentWidth <= 0 || contentHeight <= 0 || boxWidth <= 0 || boxHeight <= 0) return 1;
    return Math.min(boxWidth / contentWidth, boxHeight / contentHeight);
}

export function estimateScaledBbox(sourceWidth, sourceHeight, scaleX, scaleY, rotation) {
    const radians = toFiniteNumber(rotation, 0) * Math.PI / 180;
    const width = Math.round(toFiniteNumber(sourceWidth, 0) * toFiniteNumber(scaleX, 100) / 100);
    const height = Math.round(toFiniteNumber(sourceHeight, 0) * toFiniteNumber(scaleY, 100) / 100);
    const bboxWidth = Math.round(width * Math.abs(Math.cos(radians)) + height * Math.abs(Math.sin(radians)));
    const bboxHeight = Math.round(width * Math.abs(Math.sin(radians)) + height * Math.abs(Math.cos(radians)));
    return { width, height, bboxWidth, bboxHeight, area: bboxWidth * bboxHeight };
}
