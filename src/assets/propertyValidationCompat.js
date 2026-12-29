import { ASSET_NAME, DEFAULT_PROPS, MAX_TEXTURE_COUNT, trimTrailingNulls } from "./constants.js";
import { TIETIE_ASSET_NAME, TIETIE_PROPERTY_KEY } from "./customTietie/constants.js";
import { sanitizeTexturePreservingUnknown, sanitizePlayScriptEventId } from "./textureValidation.js";
import { compactActionSettings } from "../lib/actionCompaction.mjs";
import { sanitizeHideOverrides } from "./hideArray.js";
import { sanitizeRestraintStates, sanitizeRestraintPoseNames } from "./restraintRules.js";
import { sanitizeIconLayer } from "./customIcon.js";
import { Logger } from "@lib/utils.js";

/**
 * BC R134 起 ExtendedItemInit（以及非扩展道具的 ValidationSanitizeProperties）会调用
 * ItemPropertiesValidate：它用 PropertyData 里注册过的键重建 item.Property，未注册的键
 * 直接丢弃。SCA 的 Textures / Hide* 以及《自定义贴贴》的 SCTGroup 都是自定义属性，于是
 * 每个收到的道具都会被洗成默认值，表现为配置全丢。
 *
 * registerScaPropertyData（见下）会把这些字段注册进 BC 的 PropertyData，让它们走 BC 正规
 * 的校验/压缩流程；注册时按资产名收口，其他 mod 的同名属性原样放行（见 scopeValidatorToAsset）。
 *
 * 下面的 hook 保留为注册不可用时的备援：注册成功后这些字段变成「已注册」，hook 的
 * `registered[name]` 检查会让它们自动让位；例如 BC 把本插件字段升级为 PropertyData 条目时，
 * 这里不会覆盖对方的校验结果。
 *
 * 这里只对本插件的道具做还原：validation 完成后，把输入里存在、但没有 PropertyData 条目
 * 的自定义字段放回输出。已注册字段（Hide / LockedBy / Effect 等）仍走 BC 校验，
 * 避免绕过原生安全逻辑；调用方显式 omit 的字段也不还原。
 */
/**
 * PlayScript 会在道具上短暂写入 Property.PlayScript 标记（旧版/嵌入剧本包）。
 * PlayScript 自己注册了 PropertyData.PlayScript，但不会补制作页白名单；
 * 本插件道具经过校验/制作保存时保留它，避免标记被静默洗掉。
 */
const PLAYSCRIPT_PRESERVED_FIELDS = Object.freeze(["PlayScript"]);
const CUSTOM_PROPERTIES_BY_ASSET = new Map([
    [ASSET_NAME, Object.freeze([...Object.keys(DEFAULT_PROPS), ...PLAYSCRIPT_PRESERVED_FIELDS])],
    [TIETIE_ASSET_NAME, Object.freeze([TIETIE_PROPERTY_KEY, ...PLAYSCRIPT_PRESERVED_FIELDS])],
]);

/**
 * 安装 ItemPropertiesValidate 兼容 hook。
 * R134 之前该函数不会删未注册字段，hook 只是把输入原样保留，行为不变。
 * @param {{ hookFunction: (name: string, priority: number, hook: Function) => void }} hooks
 */
export function setupPropertyValidationCompat(hooks) {
    if (typeof ItemPropertiesValidate !== "function") return;

    hooks.hookFunction("ItemPropertiesValidate", 0, (args, next) => {
        const [properties, asset, options] = args;
        const result = next(args);
        if (!result || typeof result.value !== "object" || result.value === null) return result;
        const customNames = CUSTOM_PROPERTIES_BY_ASSET.get(asset?.Name);
        if (!customNames || !properties || typeof properties !== "object") return result;

        const omit = new Set(options?.omit ?? []);
        const registered = typeof PropertyData === "object" && PropertyData !== null ? PropertyData : {};
        for (const name of customNames) {
            if (omit.has(name) || registered[name]) continue;
            if (properties[name] !== undefined) result.value[name] = properties[name];
        }
        return result;
    });
}

/**
 * 制作页兼容：BC 的 ItemPropertiesGetBundleProperties 用 extended 数据的
 * baselineProperty 决定哪些属性可以进制作槽位/存档。制作页可能在扩展数据尚未
 * 就绪（或取不到 NoArch 数据）时调用它，导致 Textures / Hide* 被静默过滤，
 * 表现为「制作页里直接修改配置保存不上」。
 *
 * 这里只对本插件的道具做兜底：把自家字段补进 allowedProperties，调用方显式
 * omit 的键保持排除。属性值仍由 BC 自己的 ItemPropertiesValidate 校验。
 * @param {{ hookFunction: (name: string, priority: number, hook: Function) => void }} hooks
 */
export function setupCraftingPropertyCompat(hooks) {
    if (typeof ItemPropertiesGetBundleProperties !== "function") return;

    hooks.hookFunction("ItemPropertiesGetBundleProperties", 0, (args, next) => {
        const result = next(args);
        const customNames = CUSTOM_PROPERTIES_BY_ASSET.get(args?.[0]?.Asset?.Name);
        if (!customNames || typeof result?.properties?.add !== "function") return result;
        const omit = new Set(args?.[1]?.omit ?? []);
        for (const name of customNames) {
            if (!omit.has(name)) result.properties.add(name);
        }
        return result;
    });
}

/** 简单布尔字段的 validate：直接复用 PropertyDataEntry 内建的 validateBoolean */
function validateBooleanProp(prop, itemData, defaults) {
    return this.validateBoolean(prop, defaults);
}

/**
 * Textures 字段校验：必须是数组。
 * - 正常层数（≤ MAX_TEXTURE_COUNT）：每一层沿用 textureValidation.js 的
 *   sanitizeTexturePreservingUnknown 做型别/数值范围清洗，清洗失败的层置为 null；
 * - 超过 MAX_TEXTURE_COUNT：不截断、不返回 error，原样保留给未来版本；
 *   当前版本渲染/列表/异常保护只使用前 MAX_TEXTURE_COUNT 层。
 *
 * 超过上限时不返回 error 是有意的：BC 的 ServerAppearanceLoadFromBundle 在
 * updateValid=false 时会自动把本地外观回写服务器，截断会被立即固化；保留原数组
 * 可以让旧客户端只显示前 N 层，而不丢掉新版本写入的额外层。
 */
function validateTextures(prop) {
    if (!Array.isArray(prop)) {
        return { status: "error", value: [], errorDescription: ["Invalid 'Textures': expected an array"] };
    }

    if (prop.length > MAX_TEXTURE_COUNT) {
        Logger.warn(
            `[ShuangAssets] Textures 有 ${prop.length} 层，超过当前上限 ${MAX_TEXTURE_COUNT}；`
            + `已保留原始数据，当前版本只渲染前 ${MAX_TEXTURE_COUNT} 层`,
        );
        return { status: "ok", value: prop };
    }

    const errorDescription = [];
    const value = prop.map((texture, i) => {
        if (texture == null) return null;
        try {
            const cleaned = sanitizeTexturePreservingUnknown(texture);
            cleaned.ActionSettings = compactActionSettings(cleaned);
            return cleaned;
        } catch (_) {
            errorDescription.push(`Invalid 'Textures[${i}]'`);
            return null;
        }
    });
    trimTrailingNulls(value);

    return errorDescription.length > 0
        ? { status: "error", value, errorDescription }
        : { status: "ok", value };
}

/** HideOverrides 字段校验：沿用 hideArray.js 现有的 sanitizeHideOverrides，丢弃非法键/值 */
function validateHideOverrides(prop) {
    return { status: "ok", value: sanitizeHideOverrides(prop) };
}

/** IconLayer 字段校验：整数 [-1, MAX_TEXTURE_COUNT - 1]，-1 表示默认图标 */
function validateIconLayer(prop) {
    if (prop == null) return { status: "ok", value: -1 };
    if (typeof prop !== "number" || !Number.isInteger(prop) || prop < -1 || prop >= MAX_TEXTURE_COUNT) {
        return {
            status: "error",
            value: -1,
            errorDescription: [`Invalid 'IconLayer': expected an integer in [-1, ${MAX_TEXTURE_COUNT - 1}]`],
        };
    }
    return { status: "ok", value: sanitizeIconLayer(prop) };
}

/** SCTGroup（《自定义贴贴》组快照，序列化字符串）：类型校验沿用 BC 内建的 validateString */
function validateSctGroup(prop, itemData, defaults) {
    return this.validateString(prop, defaults);
}

/** RestraintStates：捆法列表；只保留合法的姿势名与基本字段 */
function validateRestraintStates(prop) {
    if (!Array.isArray(prop)) {
        return { status: "error", value: [], errorDescription: ["Invalid 'RestraintStates': expected an array"] };
    }
    return { status: "ok", value: sanitizeRestraintStates(prop) };
}

/** ActiveRestraintState：当前启用的捆法 id（空字符串表示不限制） */
function validateActiveRestraintState(prop) {
    if (prop == null) return { status: "ok", value: "" };
    if (typeof prop !== "string") {
        return { status: "error", value: "", errorDescription: ["Invalid 'ActiveRestraintState': expected a string"] };
    }
    return { status: "ok", value: sanitizePlayScriptEventId(prop) };
}

/** RestraintDisableEventId：动作限制全部停用时触发的 PlayScript 事件 UUID */
function validateEventId(prop) {
    if (prop == null) return { status: "ok", value: "" };
    if (typeof prop !== "string") {
        return { status: "error", value: "", errorDescription: ["Invalid 'RestraintDisableEventId': expected a string"] };
    }
    return { status: "ok", value: sanitizePlayScriptEventId(prop) };
}

/** SetPose / AllowActivePose：BC 原生字段；旧版未注册时做姿势名清洗保底 */
function validatePoseList(prop) {
    if (!Array.isArray(prop)) {
        return { status: "error", value: [], errorDescription: ["Invalid pose property: expected an array"] };
    }
    return { status: "ok", value: sanitizeRestraintPoseNames(prop, false) };
}

/** Effect 兜底：真实 BC 自带 PropertyData.Effect；只在缺少原生注册时做数组兜底 */
function validateEffectList(prop) {
    if (!Array.isArray(prop)) {
        return { status: "error", value: [], errorDescription: ["Invalid 'Effect': expected an array"] };
    }
    return { status: "ok", value: prop.filter(effect => typeof effect === "string") };
}

/**
 * 注册是按属性名全局生效的：BC 的 ItemPropertiesValidate 只按名字查 PropertyData，
 * 不区分字段属于哪个 asset。其他 mod 若也用了 Textures / HideOverrides 这类通用名，
 * 不能拿本插件的格式去重建它们的数据。这里统一按 asset.Name 收口。
 */
function isScopedAsset(itemData, assetName) {
    return itemData?.asset?.Name === assetName;
}

/**
 * BC 的全局深比较函数；未来版本若移除/改名，退回 ===，而不是在压缩/比较阶段抛错。
 * 只在真正比较时读取，注册阶段不会因它缺失而失败。
 */
function safeDeepEqual(a, b) {
    return typeof CommonDeepEqual === "function" ? CommonDeepEqual(a, b) : a === b;
}

/**
 * 包装校验器：只有本插件自己的资产才走 SCA 校验，其余原样放行。
 * 注意 validateBooleanProp / validateSctGroup 依赖 this（BC 的 PropertyDataEntry 方法），
 * 所以必须用 validate.call(this, ...)。
 */
function scopeValidatorToAsset(assetName, validate) {
    return function (prop, itemData, defaults) {
        if (!isScopedAsset(itemData, assetName)) {
            return { status: "ok", value: prop };
        }
        return validate.call(this, prop, itemData, defaults);
    };
}

/** 布尔属性清单从 DEFAULT_PROPS 派生，避免新增/删除字段时两份清单漂移 */
const BOOLEAN_PROPERTY_NAMES = Object.keys(DEFAULT_PROPS)
    .filter(name => typeof DEFAULT_PROPS[name] === "boolean");

/**
 * 把本插件的自定义属性注册进 BC 的 PropertyData，让它们走 BC 正规的校验/合并流程，
 * 而不是单纯靠 hook 把洗掉的值放回去（见上方 setupPropertyValidationCompat 的说明）。
 *
 * 必须在任何道具载入前调用（本插件在 app.js 的 start() 中、HookManager 初始化阶段就调用），
 * 否则早于注册时机载入的道具仍会先被洗成默认值。
 *
 * 注册依赖 BC 内部结构（PropertyData / PropertyDataEntry / CommonDeepEqual），因此这里
 * 不抛错：不可扩展、构造失败、单个字段失败都只告警并退回 setupPropertyValidationCompat
 * 的兼容 hook，不能让 start() 后半段（资产注册、设置、其他 hook）一起中断。
 *
 * 若 BC 之后官方登记了同名属性，`if (PropertyData[name]) return` 会让本插件自动让位，
 * 不会覆盖官方实现。
 */
export function registerScaPropertyData() {
    if (typeof PropertyData !== "object" || PropertyData === null || typeof PropertyDataEntry !== "function") return;

    // 冻结/密封的 PropertyData 无法加入新键；ES module 严格模式下赋值会抛 TypeError。
    if (typeof Object.isExtensible === "function" && !Object.isExtensible(PropertyData)) {
        Logger.warn("[ShuangAssets] PropertyData 不可扩展，跳过自定义属性注册，继续使用兼容 hook");
        return;
    }

    const register = (name, assetName, validate) => {
        try {
            if (PropertyData[name]) return; // BC 或其他 mod 已登记，不覆盖
            // @ts-expect-error: 动态扩展 BC 封闭的 PropertyData 映射，加入本插件的自定义字段
            PropertyData[name] = new PropertyDataEntry(name, {}, {
                validate: scopeValidatorToAsset(assetName, validate),
                // 默认 compare 是 `===`，Textures/HideOverrides 是对象/数组，需要深比较，
                // 否则 TypedItem/ModularItem 的子集比对（union/difference/isSubset）会误判。
                // 其他资产保持 BC 默认的 `===`，与注册前一致。
                compare(a, b, itemData) {
                    return isScopedAsset(itemData, assetName) ? safeDeepEqual(a, b) : a === b;
                },
                // 注册前未知键在 ItemPropertiesCompare 里会直接跳过（视为等价）；
                // 对其他资产继续维持这个语义，避免影响它们的 TypeRecord/TypedItem 校验。
                isSubset(a, b, itemData) {
                    return isScopedAsset(itemData, assetName) ? safeDeepEqual(a, b) : true;
                },
            });
        } catch (error) {
            Logger.warn(`[ShuangAssets] 注册自定义属性 ${name} 失败，继续使用兼容 hook`, error);
        }
    };

    register("Textures", ASSET_NAME, validateTextures);
    register("IconLayer", ASSET_NAME, validateIconLayer);
    for (const name of BOOLEAN_PROPERTY_NAMES) {
        register(name, ASSET_NAME, validateBooleanProp);
    }
    register("HideOverrides", ASSET_NAME, validateHideOverrides);
    register("RestraintStates", ASSET_NAME, validateRestraintStates);
    register("ActiveRestraintState", ASSET_NAME, validateActiveRestraintState);
    register("RestraintDisableEventId", ASSET_NAME, validateEventId);
    register("SetPose", ASSET_NAME, validatePoseList);
    register("AllowActivePose", ASSET_NAME, validatePoseList);
    register("Effect", ASSET_NAME, validateEffectList);
    register(TIETIE_PROPERTY_KEY, TIETIE_ASSET_NAME, validateSctGroup);
}
