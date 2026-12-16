import { DEFAULT_TEXTURE, BLINK_STATE_KEY } from "./constants.js";

const NUMBER_FIELDS = {
    OffsetX: [-10000, 10000], OffsetY: [-10000, 10000],
    ScaleX: [0, 2000], ScaleY: [0, 2000], Rotation: [-360, 360], Opacity: [0, 100]
};
const BOOLEAN_FIELDS = ["Visible", "MirrorH", "MirrorV", "ScaleLocked", "RemoveBackground"];
const POSE_KEY_PATTERN = /^[A-Za-z]+(?:\+[A-Za-z]+)*$/;
const MAX_POSE_SETTINGS = 100;
const MAX_STATE_SETTINGS = 200;
// 已知状态键：Blink 或 Expression:<group>:<value>（组名/表情名允许 Unicode 字符，不允许冒号与控制字符）
const EXPRESSION_STATE_KEY_PATTERN = /^Expression:[^:\u0000-\u001f]{1,64}:[^:\u0000-\u001f]{1,64}$/;
// 接收/编辑时用来保留未来版本引入的其他状态类型（例如 Effect:Foo:Bar）
const UNKNOWN_STATE_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,31}(?::[^:\u0000-\u001f]{1,64}){1,2}$/;
export function isKnownStateKey(key) {
    return key === BLINK_STATE_KEY
        || (typeof key === "string" && key.length <= 200 && EXPRESSION_STATE_KEY_PATTERN.test(key));
}
function isPreservableStateKey(key) {
    return isKnownStateKey(key) || (typeof key === "string" && key.length <= 200 && UNKNOWN_STATE_KEY_PATTERN.test(key));
}
/** 旧字段：已迁移到 ScaleX/ScaleY，严格清洗会丢弃；保留未知字段时也不能把它带回来 */
const LEGACY_DROPPED_FIELDS = ["Scale"];
export const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

/** Only known render fields may cross the import/server boundary. Missing pose fields inherit. */
export function sanitizeRenderParams(raw, partial = false) {
    if (!isRecord(raw)) return partial ? {} : { ...DEFAULT_TEXTURE, PoseSettings: {}, StateSettings: {} };
    const result = partial ? {} : { ...DEFAULT_TEXTURE, PoseSettings: {}, StateSettings: {} };
    if (typeof raw.TextureURL === "string") result.TextureURL = raw.TextureURL.trim().slice(0, 1000);
    for (const [key, [min, max]] of Object.entries(NUMBER_FIELDS)) {
        const source = raw[key] ?? ((key === "ScaleX" || key === "ScaleY") ? raw.Scale : undefined);
        if (source === undefined || source === null || source === "") continue;
        const number = Number(source);
        if (Number.isFinite(number)) result[key] = Math.max(min, Math.min(max, Math.trunc(number)));
    }
    for (const key of BOOLEAN_FIELDS) if (typeof raw[key] === "boolean") result[key] = raw[key];
    return result;
}

export function sanitizeTexture(raw) {
    if (!isRecord(raw)) throw new Error("Invalid texture configuration");
    const result = sanitizeRenderParams(raw);
    result.Alias = typeof raw.Alias === "string" ? raw.Alias.slice(0, 200) : "";
    for (const key of ["TextureURLSource", "CurrentConfigurator"]) {
        result[key] = Number.isSafeInteger(raw[key]) && raw[key] > 0 ? raw[key] : 0;
    }
    if (isRecord(raw.PoseSettings)) {
        for (const [key, pose] of Object.entries(raw.PoseSettings).slice(0, MAX_POSE_SETTINGS)) {
            if (!POSE_KEY_PATTERN.test(key) || !isRecord(pose)) continue;
            result.PoseSettings[key] = { ...sanitizeRenderParams(pose, true), enabled: pose.enabled === true };
        }
    }
    if (isRecord(raw.StateSettings)) {
        for (const [key, state] of Object.entries(raw.StateSettings).slice(0, MAX_STATE_SETTINGS)) {
            if (!isKnownStateKey(key) || !isRecord(state)) continue;
            result.StateSettings[key] = { ...sanitizeRenderParams(state, true), enabled: state.enabled === true };
        }
    }
    return result;
}

/** 去掉已迁移的旧字段（就地修改传入对象） */
function dropLegacyFields(target) {
    for (const key of LEGACY_DROPPED_FIELDS) delete target[key];
    return target;
}

/**
 * 收道具 / 打开编辑框时使用：按当前 schema 清洗已知字段，但保留本版本不认识的字段，
 * 避免新旧客户端混用时把新版本新增的贴图字段洗掉（旧 hook 方案会原样保留）。
 *
 * - 顶层：已知字段用 sanitizeTexture 的结果覆盖，未知字段保留；
 * - PoseSettings：已知姿势的未知子字段保留；形状合法、但本版本不认识的姿势键也保留；
 * - 旧字段 Scale 仍丢弃（已迁移到 ScaleX/ScaleY）。
 *
 * 显式导入/导出仍使用严格白名单的 sanitizeTexture。
 */
function mergeSettingsSection(rawSection, cleanSection, maxEntries, isPreservableKey) {
    if (!isRecord(rawSection)) return cleanSection;
    const result = {};
    for (const [key, entry] of Object.entries(cleanSection)) {
        const rawEntry = isRecord(rawSection[key]) ? rawSection[key] : null;
        result[key] = rawEntry ? dropLegacyFields({ ...rawEntry, ...entry }) : entry;
    }
    // 保留本版本不认识、但形状合法的键；总数仍受 schema 上限约束
    for (const [key, entry] of Object.entries(rawSection)) {
        if (Object.keys(result).length >= maxEntries) break;
        if (Object.hasOwn(result, key) || !isPreservableKey(key) || !isRecord(entry)) continue;
        result[key] = dropLegacyFields({ ...entry });
    }
    return result;
}

export function sanitizeTexturePreservingUnknown(raw) {
    const clean = sanitizeTexture(raw);
    const merged = dropLegacyFields({ ...raw, ...clean });

    merged.PoseSettings = mergeSettingsSection(raw.PoseSettings, clean.PoseSettings, MAX_POSE_SETTINGS, key => POSE_KEY_PATTERN.test(key));
    merged.StateSettings = mergeSettingsSection(raw.StateSettings, clean.StateSettings, MAX_STATE_SETTINGS, isPreservableStateKey);
    return merged;
}
