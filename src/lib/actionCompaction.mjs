import {
    MASK_SOURCE_KEYS, resolveMaskSourceTransform,
} from "./textureMask.mjs";

/**
 * 动作配置（ActionSettings）差量压缩（纯函数，Node 可单测）。
 *
 * 存储语义：动作条目只保存与全局图层不同的字段，缺省字段在渲染时继承全局
 * （textureReadiness.applyActionEntry 与全局参数合并）。
 *
 * 同层保守规则：只要本层存在任一条目把某字段改成与全局不同，所有原本带该字段的
 * 条目都保留显式值，保证多个动作叠加时「更具体的动作把上一动作改过的字段重置回全局」
 * 仍然生效。只有本层没有任何条目改动某字段时，才会把它们与全局相同的该字段删掉。
 */

function isPlainRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** 深比较 JSON 结构（忽略对象键顺序，数组按元素顺序） */
export function sameActionValue(a, b) {
    if (a === b) return true;
    if (typeof a === "number" && typeof b === "number" && Number.isNaN(a) && Number.isNaN(b)) return true;
    if (Array.isArray(a) || Array.isArray(b)) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) {
            if (!sameActionValue(a[i], b[i])) return false;
        }
        return true;
    }
    if (isPlainRecord(a) && isPlainRecord(b)) {
        const keysA = Object.keys(a);
        const keysB = Object.keys(b);
        if (keysA.length !== keysB.length) return false;
        for (const key of keysA) {
            if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
            if (!sameActionValue(a[key], b[key])) return false;
        }
        return true;
    }
    return false;
}

/**
 * MaskSourceTransforms 语义等价：条目里的独立变换表和「不写该字段、继承全局」解析出的
 * 每个来源实际变换一致（含全局旧单一变换字段回退）。这样旧版本预填的默认变换表可安全删除。
 */
function maskTransformsEquivalent(texture, entry) {
    const merged = { ...texture, ...entry };
    for (const source of MASK_SOURCE_KEYS) {
        const globalTransform = resolveMaskSourceTransform(texture, source);
        const entryTransform = resolveMaskSourceTransform(merged, source);
        if (!sameActionValue(globalTransform, entryTransform)) return false;
    }
    return true;
}

/**
 * 把贴图的 ActionSettings 压缩为差量条目，不修改入参。
 * @param {object} texture 已清洗的贴图对象（顶层全局字段完整）
 * @param {{ globalPriority?: number|null }} [options]
 *   globalPriority：图层全局优先级（来自 item.Property.OverridePriority）；不传时保留 LayerPriority
 * @returns {Record<string, object>}
 */
export function compactActionSettings(texture, options = {}) {
    const settings = texture?.ActionSettings;
    if (!isPlainRecord(settings)) return {};
    const globalPriority = typeof options?.globalPriority === "number" ? options.globalPriority : null;

    /** 字段值是否等同于继承全局（MaskSourceTransforms 按实际生效变换语义比较） */
    const isEquivalentToGlobal = (field, entry) => {
        if (field === "MaskSourceTransforms") return maskTransformsEquivalent(texture, entry);
        const global = resolveGlobal(field);
        return global.known && sameActionValue(entry[field], global.value);
    };

    /** 解析字段对应的全局值；未登记（未知字段或未提供全局优先级）时视为不可比较 */
    const resolveGlobal = (field) => {
        if (field === "LayerPriority") {
            return globalPriority === null
                ? { known: false }
                : { known: true, value: globalPriority };
        }
        if (isPlainRecord(texture) && Object.prototype.hasOwnProperty.call(texture, field)) {
            return { known: true, value: texture[field] };
        }
        return { known: false };
    };

    const entries = Object.entries(settings);
    const differingFields = new Set();
    for (const [, entry] of entries) {
        if (!isPlainRecord(entry)) continue;
        for (const [field] of Object.entries(entry)) {
            if (field === "enabled") continue;
            if (!isEquivalentToGlobal(field, entry)) differingFields.add(field);
        }
    }

    const result = {};
    for (const [key, entry] of entries) {
        if (!isPlainRecord(entry)) {
            result[key] = entry;
            continue;
        }
        const compact = {};
        for (const [field, value] of Object.entries(entry)) {
            if (field === "enabled") {
                compact.enabled = value === true;
                continue;
            }
            if (differingFields.has(field) || !isEquivalentToGlobal(field, entry)) {
                compact[field] = value;
            }
        }
        result[key] = compact;
    }
    return result;
}
