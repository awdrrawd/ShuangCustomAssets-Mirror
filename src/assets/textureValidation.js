import { DEFAULT_TEXTURE } from "./constants.js";

const NUMBER_FIELDS = {
    OffsetX: [-10000, 10000], OffsetY: [-10000, 10000],
    ScaleX: [0, 2000], ScaleY: [0, 2000], Rotation: [-360, 360], Opacity: [0, 100]
};
const BOOLEAN_FIELDS = ["Visible", "MirrorH", "MirrorV", "ScaleLocked", "RemoveBackground"];
const POSE_KEY_PATTERN = /^[A-Za-z]+(?:\+[A-Za-z]+)*$/;
const MAX_POSE_SETTINGS = 100;
/** 旧字段：已迁移到 ScaleX/ScaleY，严格清洗会丢弃；保留未知字段时也不能把它带回来 */
const LEGACY_DROPPED_FIELDS = ["Scale"];
export const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

/** Only known render fields may cross the import/server boundary. Missing pose fields inherit. */
export function sanitizeRenderParams(raw, partial = false) {
    if (!isRecord(raw)) return partial ? {} : { ...DEFAULT_TEXTURE, PoseSettings: {} };
    const result = partial ? {} : { ...DEFAULT_TEXTURE, PoseSettings: {} };
    if (typeof raw.TextureURL === "string") result.TextureURL = raw.TextureURL.trim().slice(0, 1000);
    if (typeof raw.MaskURL === "string") result.MaskURL = raw.MaskURL.trim().slice(0, 1000);
    if (raw.MaskMode === "keep" || raw.MaskMode === "cut") result.MaskMode = raw.MaskMode;
    else if (!partial) result.MaskMode = "keep";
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
export function sanitizeTexturePreservingUnknown(raw) {
    const clean = sanitizeTexture(raw);
    const merged = dropLegacyFields({ ...raw, ...clean });

    if (!isRecord(raw.PoseSettings)) return merged;

    const poses = {};
    for (const [key, pose] of Object.entries(clean.PoseSettings)) {
        const rawPose = isRecord(raw.PoseSettings[key]) ? raw.PoseSettings[key] : null;
        poses[key] = rawPose ? dropLegacyFields({ ...rawPose, ...pose }) : pose;
    }

    // 保留本版本不认识、但形状合法的姿势键；总数仍受 schema 上限约束
    for (const [key, pose] of Object.entries(raw.PoseSettings)) {
        if (Object.keys(poses).length >= MAX_POSE_SETTINGS) break;
        if (Object.hasOwn(poses, key) || !POSE_KEY_PATTERN.test(key) || !isRecord(pose)) continue;
        poses[key] = dropLegacyFields({ ...pose });
    }

    merged.PoseSettings = poses;
    return merged;
}
