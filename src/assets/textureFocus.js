import { ASSET_NAME } from "./constants.js";

function isTextureAsset(item) {
    return item?.Asset?.Name === ASSET_NAME;
}

/** 在同一角色的外观里找同一件贴图道具：优先 Asset 引用，其次组名 + 资产名 */
function findMatchingItem(items, item) {
    if (!Array.isArray(items) || !item?.Asset) return null;
    if (items.includes(item)) return item;
    const asset = item.Asset;
    const groupName = asset.Group?.Name;
    return items.find(candidate => candidate?.Asset && (
        candidate.Asset === asset ||
        (candidate.Asset.Name === asset.Name && candidate.Asset.Group?.Name === groupName)
    )) ?? null;
}

/**
 * 取当前实际佩戴/预览中的自定义贴图道具。
 *
 * BC R135 的 ServerAppearanceLoadFromBundle / ChatRoomSyncItem / CraftingUpdatePreview
 * 会经 InventoryReplaceAppearance 用新 Item 实例重建 Appearance 数组，
 * 而 DialogFocusItem 只在打开对话框时赋值一次，之后可能指向已脱节的旧对象。
 * 编辑、预览、自由变换、导入导出与同步都必须以这里返回的 live item 为准。
 *
 * @param {object|null} [fallback] 通常为 DialogFocusItem；省略时读取全局 DialogFocusItem
 * @param {object|null} [character] 指定角色（默认 CharacterGetCurrent()）
 * @returns {object|null}
 */
export function getLiveTextureItem(fallback, character = null) {
    const item = fallback === undefined
        ? (typeof DialogFocusItem !== "undefined" ? DialogFocusItem : null)
        : fallback;
    if (!isTextureAsset(item)) return item;

    const C = character ?? (typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    const fromCharacter = findMatchingItem(C?.Appearance, item);
    if (fromCharacter) return fromCharacter;

    const onCraftingScreen = typeof CurrentScreen === "undefined" || CurrentScreen === "Crafting";
    const preview = typeof CraftingPreview !== "undefined" ? CraftingPreview : null;
    if (onCraftingScreen) {
        const fromPreview = findMatchingItem(preview?.Appearance, item);
        if (fromPreview) return fromPreview;
    }
    return item;
}
