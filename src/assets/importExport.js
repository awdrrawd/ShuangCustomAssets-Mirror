import { t } from "../i18n/index.js";
import { sanitizeTexture, sanitizePlayScriptEventId } from "./textureValidation.js";
import { compactActionSettings } from "../lib/actionCompaction.mjs";
/**
 * 自定义贴图道具 - 配置导入/导出
 */

import { LAYER_NAMES, MAX_TEXTURE_COUNT, HIDE_CATEGORIES, DEFAULT_PROPS, migrateScaleField, trimTrailingNulls } from "./constants.js";
import { state, showStatus } from "./state.js";
import { syncItemToServer } from "./serverSync.js";
import { updateHideArray, sanitizeHideOverrides } from "./hideArray.js";
import { sanitizeRestraintStates, sanitizeActiveRestraintState, normalizeRestraintProperty, applyRestraintActivePose, applyRestraintFacialEffects, resolveRestraintItem } from "./restraintRules.js";
import { sanitizeIconLayer } from "./customIcon.js";
import { sanitizeColorList } from "@lib/textureColorize.mjs";
import { Logger } from "@lib/utils.js";
import { getLiveTextureItem } from "./textureFocus.js";

/**
 * 导出配置到剪贴板
 */
export function exportConfig(item) {
    item = getLiveTextureItem(item);
    const { item: targetItem } = resolveRestraintItem(item);
    if (targetItem !== item && targetItem.Property) item.Property = targetItem.Property;
    const textures = item.Property?.Textures || [];
    const usedCount = textures.filter(t => t != null).length;
    const overridePriority = (item.Property?.OverridePriority && typeof item.Property.OverridePriority === "object")
        ? item.Property.OverridePriority
        : {};
    const restraintStates = sanitizeRestraintStates(item.Property?.RestraintStates);
    const config = {
        type: "ShuangCustomAssets",
        version: 8,
        textures: textures, // 保留 null 以维持槽位位置
        iconLayer: sanitizeIconLayer(item.Property?.IconLayer),
        overridePriority: overridePriority, // 图层优先级（键为 LayerN，值为 -99~99）
        colors: sanitizeColorList(item.Color, MAX_TEXTURE_COUNT), // BC 调色盘颜色（按图层下标对齐，末尾 Default 裁剪）
        muteBroadcast: item.Property?.MuteBroadcast === true,
        restraintDisableEventId: sanitizePlayScriptEventId(item.Property?.RestraintDisableEventId),
        restraintStates,
        activeRestraintState: sanitizeActiveRestraintState(item.Property?.ActiveRestraintState, restraintStates),
    };

    // 动态导出所有隐藏分类开关（兼容旧版：导入侧同样按 HIDE_CATEGORIES 动态读取）
    for (const cat of HIDE_CATEGORIES) {
        config[cat.key.charAt(0).toLowerCase() + cat.key.slice(1)] = item.Property?.[cat.key] === true;
    }
    config.hideOnlyWhenReady = item.Property?.HideOnlyWhenReady !== false;
    config.hideOverrides = sanitizeHideOverrides(item.Property?.HideOverrides);
    const json = JSON.stringify(config, null, 2);

    // 复制到剪贴板
    Promise.resolve().then(() => navigator.clipboard.writeText(json)).then(() => {
        Logger.info("配置已复制到剪贴板");
        showStatus(t("importExport.copied_to_clipboard_layers", [usedCount]), "#4CAF50");
    }).catch(err => {
        Logger.warn(t("importExport.clipboard_copy_failed_downloading_instead", [err?.message ?? err]));
        // 降级方案：创建下载
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "shuang-custom-assets-config.json";
        a.click();
        URL.revokeObjectURL(url);
        showStatus(t("importExport.clipboard_unavailable_downloaded_config_file"), "#FF9800");
    });
}

/**
 * 校验并清理图层优先级对象（overridePriority）
 * 只保留合法的 LayerN 键（索引需 < layerCount）及 -99~99 范围内的数值
 * @param {*} raw - 待校验的原始对象
 * @param {number} layerCount - 有效图层数量上限
 * @returns {Object<string, number>}
 */
export function sanitizePriorityMap(raw, layerCount) {
    const result = {};
    if (!raw || typeof raw !== "object") return result;
    for (const key in raw) {
        const idx = LAYER_NAMES.indexOf(key);
        if (idx === -1 || idx >= layerCount) continue;
        const val = parseInt(raw[key]);
        if (isNaN(val)) continue;
        result[key] = Math.max(-99, Math.min(99, val));
    }
    return result;
}

function ensureItemColorArray(item) {
    if (Array.isArray(item.Color)) {
        return Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => item.Color[i] || "Default");
    }
    if (typeof item.Color === "string") {
        const expanded = sanitizeColorList(item.Color, MAX_TEXTURE_COUNT);
        return Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => expanded[i] || "Default");
    }
    return Array(MAX_TEXTURE_COUNT).fill("Default");
}

/**
 * 从剪贴板导入配置
 * @param {Object} item - 道具对象
 * @param {"overwrite"|"append"} mode - 导入模式：overwrite=覆盖导入，append=追加导入
 */
export function importConfig(item, mode) {
    const targetCharacter = CharacterGetCurrent();
    return Promise.resolve().then(() => navigator.clipboard.readText()).then(text => {
        const liveItem = getLiveTextureItem(item);
        if (!liveItem || liveItem !== getLiveTextureItem() || CharacterGetCurrent() !== targetCharacter) return;
        item = liveItem;
        try {
            const { item: liveItem } = resolveRestraintItem(item);
            if (liveItem !== item && liveItem.Property) item.Property = liveItem.Property;
            const config = JSON.parse(text);
            if (config.type !== "ShuangCustomAssets") {
                throw new Error(t("validation.invalid_type"));
            }
            if (!Array.isArray(config.textures)) {
                throw new Error(t("validation.invalid_format"));
            }

            const validTextures = config.textures.map(t => {
                if (t == null) return null;
                const cleaned = sanitizeTexture(t);
                cleaned.ActionSettings = compactActionSettings(cleaned);
                cleaned.TextureURLSource = typeof Player?.MemberNumber === "number" ? Player.MemberNumber : 0;
                cleaned.CurrentConfigurator = cleaned.TextureURLSource;
                return cleaned;
            });
            const incomingStates = Array.isArray(config.restraintStates)
                ? sanitizeRestraintStates(config.restraintStates)
                : [];
            const incomingActive = sanitizeActiveRestraintState(config.activeRestraintState, incomingStates);
            // Validate capacity before touching the live item, including holes in the existing array.
            const existingCount = (item.Property?.Textures || []).filter(Boolean).length;
            const importCount = validTextures.filter(Boolean).length;
            if ((mode === "append" && existingCount + importCount > MAX_TEXTURE_COUNT)
                || (mode !== "append" && validTextures.length > MAX_TEXTURE_COUNT)) {
                throw new Error(t("importExport.texture_limit_exceeded"));
            }

            if (!item.Property) item.Property = { ...DEFAULT_PROPS };
            if (!item.Property.Textures) item.Property.Textures = [];

            if (mode === "append") {
                // 追加导入：优先填入现有空槽位，剩余追加到末尾
                const nonNullImports = [];
                for (let i = 0; i < validTextures.length; i++) {
                    if (validTextures[i] != null) {
                        nonNullImports.push({ texture: validTextures[i], sourceIdx: i });
                    }
                }

                const existing = item.Property.Textures;
                const targetMappings = []; // { source, target }
                let importIdx = 0;
                // 先填入现有空槽位
                for (let i = 0; i < existing.length && importIdx < nonNullImports.length; i++) {
                    if (existing[i] == null) {
                        existing[i] = nonNullImports[importIdx].texture;
                        targetMappings.push({ source: nonNullImports[importIdx].sourceIdx, target: i });
                        importIdx++;
                    }
                }
                // 剩余的追加到末尾
                while (importIdx < nonNullImports.length) {
                    if (existing.length >= MAX_TEXTURE_COUNT) {
                        throw new Error(t("importExport.texture_limit_exceeded"));
                    }
                    existing.push(nonNullImports[importIdx].texture);
                    targetMappings.push({ source: nonNullImports[importIdx].sourceIdx, target: existing.length - 1 });
                    importIdx++;
                }

                if (incomingStates.length > 0) {
                    const merged = sanitizeRestraintStates([
                        ...sanitizeRestraintStates(item.Property.RestraintStates),
                        ...incomingStates,
                    ]);
                    item.Property.RestraintStates = merged;
                    item.Property.ActiveRestraintState = sanitizeActiveRestraintState(item.Property.ActiveRestraintState, merged);
                }

                // 图层优先级：按实际目标位置映射
                const importedPriority = sanitizePriorityMap(config.overridePriority, MAX_TEXTURE_COUNT);
                if (Object.keys(importedPriority).length > 0) {
                    if (typeof item.Property.OverridePriority !== "object" || item.Property.OverridePriority === null) {
                        item.Property.OverridePriority = {};
                    }
                    for (const mapping of targetMappings) {
                        const sourceKey = LAYER_NAMES[mapping.source];
                        const targetKey = LAYER_NAMES[mapping.target];
                        if (sourceKey && targetKey && importedPriority[sourceKey] !== undefined) {
                            item.Property.OverridePriority[targetKey] = importedPriority[sourceKey];
                        }
                    }
                }
                // 图标图层：仅当当前未指定图标时，按实际映射后的槽位迁移导入的 IconLayer
                const importedIconLayer = sanitizeIconLayer(config.iconLayer);
                if (sanitizeIconLayer(item.Property.IconLayer) < 0 && importedIconLayer >= 0) {
                    const mapped = targetMappings.find(m => m.source === importedIconLayer);
                    if (mapped) item.Property.IconLayer = mapped.target;
                }
                // 调色盘颜色：按实际映射后的槽位迁移导入的 colors
                const importedColors = sanitizeColorList(config.colors, MAX_TEXTURE_COUNT);
                if (importedColors.length > 0) {
                    const nextColors = ensureItemColorArray(item);
                    for (const mapping of targetMappings) {
                        const color = importedColors[mapping.source];
                        if (color && color !== "Default") {
                            nextColors[mapping.target] = color;
                        }
                    }
                    item.Color = nextColors;
                }
                // 追加模式下，原道具未开启禁声且导入配置开启禁声时才设为 true；已开启时不被 false 关掉
                if (!item.Property.MuteBroadcast && config.muteBroadcast === true) {
                    item.Property.MuteBroadcast = true;
                }
                const importedDisableEventId = sanitizePlayScriptEventId(config.restraintDisableEventId);
                if (!sanitizePlayScriptEventId(item.Property.RestraintDisableEventId) && importedDisableEventId) {
                    item.Property.RestraintDisableEventId = importedDisableEventId;
                }
            } else {
                // 覆盖导入：用剪贴板内容完全替换（保留 null 槽位位置）
                if (validTextures.length > MAX_TEXTURE_COUNT) {
                    throw new Error(t("importExport.texture_limit_exceeded"));
                }
                item.Property.Textures = validTextures;
                trimTrailingNulls(item.Property.Textures);
                item.Property.IconLayer = sanitizeIconLayer(config.iconLayer);
                item.Property.MuteBroadcast = config.muteBroadcast === true;
                item.Property.RestraintDisableEventId = sanitizePlayScriptEventId(config.restraintDisableEventId);
                // 覆盖模式同步导入隐藏分类开关（兼容旧版配置：无该字段时默认 false）
                for (const cat of HIDE_CATEGORIES) {
                    item.Property[cat.key] = config[cat.key.charAt(0).toLowerCase() + cat.key.slice(1)] === true;
                }
                // 兼容旧版配置：没有该字段时按默认开启处理
                item.Property.HideOnlyWhenReady = config.hideOnlyWhenReady !== false;
                item.Property.HideOverrides = sanitizeHideOverrides(config.hideOverrides);
                // 兼容 v5 及以前配置：旧 hideBody=true 等价于 头部+上半身+下半身 全部隐藏
                if (config.hideBody === true) {
                    item.Property.HideHead = true;
                    item.Property.HideBodyUpper = true;
                    item.Property.HideBodyLower = true;
                }

                item.Property.RestraintStates = incomingStates;
                item.Property.ActiveRestraintState = incomingActive;

                // 图层优先级：覆盖模式直接用导入内容替换（兼容旧版配置：无该字段时清空）
                const importedPriority = sanitizePriorityMap(config.overridePriority, MAX_TEXTURE_COUNT);
                if (Object.keys(importedPriority).length > 0) {
                    item.Property.OverridePriority = importedPriority;
                } else {
                    delete item.Property.OverridePriority;
                }
                // 调色盘颜色：覆盖模式按导入内容重建（兼容旧版配置：无该字段时恢复全部 Default）
                const importedColors = sanitizeColorList(config.colors, MAX_TEXTURE_COUNT);
                if (item.Color !== undefined || importedColors.length > 0 || item.Asset?.ColorableLayerCount > 0) {
                    item.Color = Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => importedColors[i] || "Default");
                }
            }

            updateHideArray(item, CharacterGetCurrent());
            const activeRestraint = normalizeRestraintProperty(item.Property);

            const count = item.Property.Textures.filter(t => t != null).length;
            const modeText = mode === "append" ? "追加" : "覆盖";
            const localizedMode = t(mode === "append" ? "importExport.mode_append" : "importExport.mode_replace");
            Logger.info(`${modeText}导入成功:`, count, "个图层");
            showStatus(t("importExport.import_ok_layers", [localizedMode, count]), "#4CAF50");

            // 同步到服务器并刷新角色
            syncItemToServer(item);
            const C = CharacterGetCurrent();
            if (C) {
                CharacterRefresh(C, false, false);
                if (activeRestraint) applyRestraintActivePose(C, activeRestraint);
                applyRestraintFacialEffects(C, activeRestraint);
            }
        } catch (err) {
            // 导入失败多半是剪贴板里不是本插件的配置 JSON（用户操作问题），不是程序错误，
            // 用 warn 而非 error，避免控制台弹红色报错吓到玩家；真正的提示走下方 showStatus
            Logger.warn(t("importExport.import_failed", [err.message]));
            showStatus(t("importExport.import_failed_2", [err.message]), "#E53935");
        }
    }).catch(err => {
        Logger.warn(t("importExport.cannot_read_clipboard", [err?.message ?? err]));
        showStatus(t("importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied"), "#E53935");
    });
}
