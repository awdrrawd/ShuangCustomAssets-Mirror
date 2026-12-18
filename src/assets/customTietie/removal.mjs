/**
 * 《自定义贴贴》摘道具判定的纯函数。
 *
 * BC R135 的 ValidationGetPrerequisiteBlockingGroups 会把真实角色 Appearance
 * 里的道具引用套到一个临时 SIMPLE 验证角色上，再调用 InventoryRemove 测试
 * 依赖关系。那些临时移除并不代表角色真的摘下贴贴，不能清理共享道具上的
 * SCTGroup，也不能触发退出通知或带队同步。
 */
import { TIETIE_ASSET_NAME } from "./constants.mjs";

/** 是否是真实角色（玩家本人或房间内的在线角色），而不是临时验证角色 */
export function isRealTietieOwner(C) {
    if (!C) return false;
    const isPlayer = typeof C.IsPlayer === "function" && C.IsPlayer() === true;
    const isOnline = typeof C.IsOnline === "function" && C.IsOnline() === true;
    const member = Number(C.MemberNumber);
    return (isPlayer || isOnline) && Number.isSafeInteger(member) && member > 0;
}

/** 从 InventoryRemove 返回的已移除道具中挑出需要清理快照的贴贴道具 */
export function removedTietieItems(C, removedItems) {
    if (!isRealTietieOwner(C) || !Array.isArray(removedItems)) return [];
    return removedItems.filter(item => item?.Asset?.Name === TIETIE_ASSET_NAME);
}
