/**
 * InventoryGroupIsBlockedForCharacter hook 的纯判断逻辑。
 *
 * 原函数可能被 Dialog / Activity / Struggle / PrivateBed / Pandora 等多个调用端使用，
 * 这里只决定「当前这一次调用是否要为自定义贴图豁免 Block」，不直接调用 next，
 * 方便 Node 单测覆盖 Enclose、Focus、DialogFocusItem 等组合。
 */

/**
 * @param {object} params
 * @param {boolean} params.originalResult - 原函数（含其他 hook）的结果
 * @param {object} params.C - 目标角色
 * @param {string} params.groupName - 当前检查的部位组
 * @param {object|null} params.dialogFocusItem - 当前打开的道具对话框
 * @param {Set<string>} params.textureGroups - 自定义贴图注册的所有部位组
 * @param {string} params.assetName - 自定义贴图道具名
 * @returns {boolean}
 */
export function shouldExemptTextureBlock({
    originalResult, C, groupName, dialogFocusItem, textureGroups, assetName,
}) {
    if (!originalResult) return originalResult;
    // 被其他角色 Enclose 时，非封闭道具一律维持 block
    if (!C.IsPlayer() && C.IsEnclose()) return originalResult;
    if (!C?.Appearance || !textureGroups.has(groupName)) return originalResult;

    const hasTexture = C.Appearance.some(
        i => i.Asset?.Group?.Name === groupName && i.Asset?.Name === assetName
    );
    if (!hasTexture) return originalResult;

    // 只在当前确实聚焦这个槽位（即将打开/已经打开贴图编辑）时才豁免
    const isCurrentFocus = C.FocusGroup?.Name === groupName ||
        (dialogFocusItem?.Asset?.Name === assetName && dialogFocusItem?.Asset?.Group?.Name === groupName);
    return isCurrentFocus ? false : originalResult;
}
