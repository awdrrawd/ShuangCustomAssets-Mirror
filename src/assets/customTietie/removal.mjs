/**
 * 《自定义贴贴》清理归属判定。
 *
 * BC 的 ValidationGetPrerequisiteBlockingGroups 会创建临时 SIMPLE 角色，
 * 把真实角色 Appearance 里的同一批道具对象引用套上去再调用 InventoryRemove。
 * 这些探测调用不能清理共享道具上的 SCTGroup。
 */
import { TIETIE_GROUP } from "./constants.mjs";

/** 是否是真实玩家或在线角色，而不是临时验证/NPC 角色 */
export function isRealTietieOwner(C) {
    if (!C) return false;
    const isPlayer = typeof C.IsPlayer === "function" && C.IsPlayer() === true;
    const isOnline = typeof C.IsOnline === "function" && C.IsOnline() === true;
    const member = Number(C.MemberNumber);
    return (isPlayer || isOnline) && Number.isSafeInteger(member) && member > 0;
}

/** 本组列表是否包含贴贴所在的 ItemMisc */
export function includesTietieGroup(group) {
    return Array.isArray(group) ? group.includes(TIETIE_GROUP) : group === TIETIE_GROUP;
}

/** InventoryRemove 是否应该触发贴贴快照清理 */
export function shouldCleanTietieRemoval(C, group) {
    return isRealTietieOwner(C) && includesTietieGroup(group);
}
