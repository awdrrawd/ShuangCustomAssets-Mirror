import { ASSET_NAME, DEFAULT_PROPS } from "./constants.js";
import { TIETIE_ASSET_NAME, TIETIE_PROPERTY_KEY } from "./customTietie/constants.js";

/**
 * BC R134 起 ExtendedItemInit（以及非扩展道具的 ValidationSanitizeProperties）会调用
 * ItemPropertiesValidate：它用 PropertyData 里注册过的键重建 item.Property，未注册的键
 * 直接丢弃。SCA 的 Textures / Hide* / HideOverrides 以及《自定义贴贴》的 SCTGroup 都是
 * 自定义属性，没有（也不应该）注册进 BC 的 PropertyData，于是每个收到的道具都会被洗成
 * 默认值，表现为配置全丢。
 *
 * 这里只对本插件的道具做还原：validation 完成后，把输入里存在、但没有 PropertyData
 * 条目的自定义字段放回输出。已注册字段（Hide / LockedBy / Effect 等）仍走 BC 校验，
 * 避免绕过原生安全逻辑；调用方显式 omit 的字段也不还原。
 */
const CUSTOM_PROPERTIES_BY_ASSET = new Map([
    [ASSET_NAME, Object.freeze(Object.keys(DEFAULT_PROPS))],
    [TIETIE_ASSET_NAME, Object.freeze([TIETIE_PROPERTY_KEY])],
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
