import { DEFAULT_TEXTURE } from "./constants.js";
import {
    MAX_ACTION_SETTINGS, isKnownActionKey, isPreservableActionKey, parseActionKey
} from "./actionKeys.js";
import {
    normalizeMaskParts, normalizeMaskPoints, normalizeMaskShape, normalizeMaskSources,
    normalizeMaskSourceTransforms, resolveMaskSources, legacyMaskShapeForSources
} from "../lib/textureMask.mjs";
import { DEFAULT_COLORIZE_MODE, normalizeColorizeMode } from "../lib/textureColorize.mjs";

const NUMBER_FIELDS = {
    OffsetX: [-10000, 10000], OffsetY: [-10000, 10000],
    ScaleX: [0, 2000], ScaleY: [0, 2000], Rotation: [-360, 360], Opacity: [0, 100],
    MaskOffsetX: [-10000, 10000], MaskOffsetY: [-10000, 10000],
    MaskScaleX: [0, 2000], MaskScaleY: [0, 2000], MaskRotation: [-360, 360],
    MaskShapeWidth: [0, 8192], MaskShapeHeight: [0, 8192]
};
/** 动作配置专用：图层优先级可按动作覆盖（全局仍存于道具的 OverridePriority） */
const ACTION_NUMBER_FIELDS = {
    LayerPriority: [-99, 99]
};
const BOOLEAN_FIELDS = [
    "Visible", "MirrorH", "MirrorV", "ScaleLocked", "RemoveBackground",
    "MaskFollowTexture", "MaskScaleLocked", "MaskMirrorH", "MaskMirrorV"
];
const NUMERIC_FIELD_ENTRIES = Object.entries(NUMBER_FIELDS);
const PARTIAL_NUMERIC_FIELD_ENTRIES = [
    ...NUMERIC_FIELD_ENTRIES,
    ...Object.entries(ACTION_NUMBER_FIELDS),
];
const LEGACY_POSE_KEY_PATTERN = /^[A-Za-z]+(?:\+[A-Za-z]+)*$/;
/** 旧字段：已迁移到 ScaleX/ScaleY，严格清洗会丢弃；保留未知字段时也不能把它带回来 */
const LEGACY_DROPPED_FIELDS = ["Scale"];
const PLAYSCRIPT_KNOWN_EVENT_KEYS = new Set(["show", "hide"]);
const PLAYSCRIPT_EVENT_ID_MAX_LEN = 256;
const PLAYSCRIPT_CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;
export const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * 清洗 PlayScript 事件 UUID（不透明非空字符串，最多 256 字符、不含控制字符，严禁转 Number）。
 * @param {unknown} value
 * @returns {string}
 */
export function sanitizePlayScriptEventId(value) {
    if (typeof value !== "string") return "";
    const trimmed = value.trim();
    if (!trimmed || PLAYSCRIPT_CONTROL_CHAR_PATTERN.test(trimmed)) return "";
    return trimmed.slice(0, PLAYSCRIPT_EVENT_ID_MAX_LEN);
}

/**
 * 清洗图层级 PlayScriptEvents 映射。
 * 严格模式只保留 show / hide 且值非空的字符串；preserveUnknown 为 true 时额外保留未来新增键。
 * @param {unknown} raw
 * @param {boolean} [preserveUnknown]
 * @returns {Record<string, string>}
 */
export function sanitizePlayScriptEvents(raw, preserveUnknown = false) {
    if (!isRecord(raw)) return {};
    const result = {};
    for (const [key, value] of Object.entries(raw)) {
        if (!preserveUnknown && !PLAYSCRIPT_KNOWN_EVENT_KEYS.has(key)) continue;
        if (typeof key !== "string" || !key || key.length > 64) continue;
        const cleanId = sanitizePlayScriptEventId(value);
        if (cleanId) result[key] = cleanId;
    }
    return result;
}

/** Only known render fields may cross the import/server boundary. Missing action fields inherit. */
export function sanitizeRenderParams(raw, partial = false) {
    if (!isRecord(raw)) return partial ? {} : { ...DEFAULT_TEXTURE, ActionSettings: {}, MaskParts: [], MaskPoints: [] };
    const result = partial ? {} : { ...DEFAULT_TEXTURE, ActionSettings: {}, MaskParts: [], MaskPoints: [] };
    if (typeof raw.TextureURL === "string") result.TextureURL = raw.TextureURL.trim().slice(0, 1000);
    if (typeof raw.MaskURL === "string") result.MaskURL = raw.MaskURL.trim().slice(0, 1000);
    if (raw.MaskMode === "keep" || raw.MaskMode === "cut") result.MaskMode = raw.MaskMode;
    else if (!partial) result.MaskMode = "keep";
    if (raw.ColorizeMode !== undefined) result.ColorizeMode = normalizeColorizeMode(raw.ColorizeMode);
    else if (!partial) result.ColorizeMode = DEFAULT_COLORIZE_MODE;
    if (raw.MaskSources !== undefined) result.MaskSources = normalizeMaskSources(raw.MaskSources);
    else if (raw.MaskShape !== undefined) result.MaskSources = resolveMaskSources({ MaskShape: raw.MaskShape });
    if (raw.MaskSourceTransforms !== undefined) {
        result.MaskSourceTransforms = normalizeMaskSourceTransforms(raw.MaskSourceTransforms);
    } else if (!partial) {
        result.MaskSourceTransforms = {};
    }
    if (raw.MaskShape !== undefined) result.MaskShape = normalizeMaskShape(raw.MaskShape);
    else if (!partial) result.MaskShape = "";
    if (raw.MaskParts !== undefined) result.MaskParts = normalizeMaskParts(raw.MaskParts);
    else if (!partial) result.MaskParts = [];
    if (raw.MaskPoints !== undefined) result.MaskPoints = normalizeMaskPoints(raw.MaskPoints);
    else if (!partial) result.MaskPoints = [];
    // 只写了新来源字段、没写旧 MaskShape 的完整配置：顺手生成兼容旧客户端的 shape
    if (!partial && raw.MaskShape === undefined && raw.MaskSources !== undefined) {
        result.MaskShape = legacyMaskShapeForSources(result.MaskSources, result.MaskParts);
    }
    const numericFields = partial ? PARTIAL_NUMERIC_FIELD_ENTRIES : NUMERIC_FIELD_ENTRIES;
    for (const [key, [min, max]] of numericFields) {
        const source = raw[key] ?? ((key === "ScaleX" || key === "ScaleY") ? raw.Scale : undefined);
        if (source === undefined || source === null || source === "") continue;
        const number = Number(source);
        if (Number.isFinite(number)) result[key] = Math.max(min, Math.min(max, Math.trunc(number)));
    }
    for (const key of BOOLEAN_FIELDS) if (typeof raw[key] === "boolean") result[key] = raw[key];
    return result;
}

function isLegacyPoseKey(key) {
    const parsed = parseActionKey(key);
    return parsed !== null && parsed.atoms.length === 1 && parsed.atoms[0].type === "pose";
}

function isLegacyStateKey(key) {
    const parsed = parseActionKey(key);
    return parsed !== null && parsed.atoms.length === 1
        && (parsed.atoms[0].type === "expression" || parsed.atoms[0].type === "blink");
}

/**
 * 统一读取 ActionSettings，以及 v7 及更早版本遗留的 PoseSettings / StateSettings。
 * 返回合法动作条目（严格白名单，保留顺序与上限）。
 */
function collectKnownActionEntries(raw) {
    const result = {};
    const add = (key, entry) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
        if (Object.keys(result).length >= MAX_ACTION_SETTINGS) return;
        result[key] = { ...sanitizeRenderParams(entry, true), enabled: entry.enabled === true };
    };

    // 旧版拆分的两个配置段：姿势、表情/眨眼。保留迁移顺序，统一并入 ActionSettings。
    if (isRecord(raw.PoseSettings)) {
        for (const [key, entry] of Object.entries(raw.PoseSettings).slice(0, MAX_ACTION_SETTINGS)) {
            if (isLegacyPoseKey(key)) add(key, entry);
        }
    }
    if (isRecord(raw.StateSettings)) {
        for (const [key, entry] of Object.entries(raw.StateSettings).slice(0, MAX_ACTION_SETTINGS)) {
            if (isLegacyStateKey(key)) add(key, entry);
        }
    }
    if (isRecord(raw.ActionSettings)) {
        for (const [key, entry] of Object.entries(raw.ActionSettings).slice(0, MAX_ACTION_SETTINGS)) {
            if (isKnownActionKey(key)) add(key, entry);
        }
    }
    return result;
}

export function sanitizeTexture(raw) {
    if (!isRecord(raw)) throw new Error("Invalid texture configuration");
    const result = sanitizeRenderParams(raw);
    result.Alias = typeof raw.Alias === "string" ? raw.Alias.slice(0, 200) : "";
    for (const key of ["TextureURLSource", "CurrentConfigurator"]) {
        result[key] = Number.isSafeInteger(raw[key]) && raw[key] > 0 ? raw[key] : 0;
    }
    result.ActionSettings = collectKnownActionEntries(raw);
    result.PlayScriptEvents = sanitizePlayScriptEvents(raw.PlayScriptEvents, false);
    return result;
}

/** 去掉已迁移的旧字段（就地修改传入对象） */
function dropLegacyFields(target) {
    for (const key of LEGACY_DROPPED_FIELDS) delete target[key];
    return target;
}

function findRawActionEntry(raw, key) {
    if (isRecord(raw.ActionSettings) && isRecord(raw.ActionSettings[key])) return raw.ActionSettings[key];
    if (isRecord(raw.StateSettings) && isRecord(raw.StateSettings[key])) return raw.StateSettings[key];
    if (isRecord(raw.PoseSettings) && isRecord(raw.PoseSettings[key])) return raw.PoseSettings[key];
    return null;
}

/**
 * 收道具 / 打开编辑框时使用：按当前 schema 清洗已知字段，但保留本版本不认识的字段，
 * 避免新旧客户端混用时把新版本新增的贴图字段或动作键洗掉（旧 hook 方案会原样保留）。
 *
 * - 顶层：已知字段用 sanitizeTexture 的结果覆盖，未知字段保留；
 * - ActionSettings：已知动作条目的未知子字段保留；形状合法、但本版本不认识的动作键也保留；
 * - 旧版 PoseSettings / StateSettings 自动迁入 ActionSettings；
 * - 旧字段 Scale 仍丢弃（已迁移到 ScaleX/ScaleY）。
 */
export function sanitizeTexturePreservingUnknown(raw) {
    const clean = sanitizeTexture(raw);
    const merged = dropLegacyFields({ ...raw, ...clean });
    const result = { ...clean.ActionSettings };

    // 1) 已知条目保留未知子字段（包括来自旧 PoseSettings / StateSettings 的条目）
    for (const [key, cleanEntry] of Object.entries(clean.ActionSettings)) {
        const rawEntry = findRawActionEntry(raw, key);
        if (rawEntry) result[key] = dropLegacyFields({ ...rawEntry, ...cleanEntry });
    }

    // 2) 保留未来版本新增、但形状合法的动作键（数量仍受上限约束）
    const preserveUnknown = (section, predicate) => {
        if (!isRecord(section)) return;
        for (const [key, entry] of Object.entries(section)) {
            if (Object.keys(result).length >= MAX_ACTION_SETTINGS) break;
            if (Object.hasOwn(result, key) || !isRecord(entry)) continue;
            if (!predicate(key)) continue;
            result[key] = dropLegacyFields({ ...entry });
        }
    };
    preserveUnknown(raw.ActionSettings, isPreservableActionKey);
    // 旧段的未知键也按各自原有的保留规则迁入；姿势只接受形状合法的姿势键
    preserveUnknown(raw.PoseSettings, key => LEGACY_POSE_KEY_PATTERN.test(key));
    preserveUnknown(raw.StateSettings, isPreservableActionKey);

    merged.ActionSettings = result;
    merged.PlayScriptEvents = sanitizePlayScriptEvents(raw.PlayScriptEvents, true);
    delete merged.PoseSettings;
    delete merged.StateSettings;
    return merged;
}
