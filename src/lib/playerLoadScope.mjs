/**
 * 按玩家关系层级限制自定义贴图加载。
 *
 * 房间内玩家与图层过多时，全部加载会把所有网址同时塞进下载队列；
 * 这里提供一组纯函数判断，让渲染、异常保护与刷新悬浮球共用同一份规则，
 * 非目标玩家的贴图在进入缓存/下载队列之前就被跳过。
 *
 * 档位按加载范围由窄到宽排列，每一档都包含前面所有档位的关系：
 * - none      无（不加载任何玩家）
 * - self      自己
 * - owner     自己 + 主人关系（对方是主人的关系，或双方存在拥有关系）
 * - lover     以上 + 恋人关系（任一方向）
 * - whitelist 以上 + 白名单（可用 whitelist 档位包含自己、主人、恋人、白名单）
 * - friends   以上 + 好友
 * - all       全部玩家
 */

export const PLAYER_LOAD_MODES = Object.freeze(["none", "self", "owner", "lover", "whitelist", "friends", "all"]);
export const DEFAULT_PLAYER_LOAD_MODE = "all";

const MODE_LEVEL = Object.freeze({
    none: 0,
    self: 1,
    owner: 2,
    lover: 3,
    whitelist: 4,
    friends: 5,
    all: 6,
});

export function normalizePlayerLoadMode(mode) {
    return PLAYER_LOAD_MODES.includes(mode) ? mode : DEFAULT_PLAYER_LOAD_MODE;
}

function hasId(list, id) {
    return Array.isArray(list) && list.includes(id);
}

function callBool(target, method, args = []) {
    try {
        const fn = target?.[method];
        return typeof fn === "function" && Boolean(fn.apply(target, args));
    } catch (_) {
        return false;
    }
}

function callIds(target, method, args = []) {
    try {
        const fn = target?.[method];
        const result = typeof fn === "function" ? fn.apply(target, args) : null;
        return Array.isArray(result) ? result : null;
    } catch (_) {
        return null;
    }
}

/** 拥有关系：对方是玩家的主人，或对方被玩家拥有（兼容成员编号形式） */
function isOwnerRelation(character, player, targetId, selfId) {
    if (callBool(character, "IsOwner")) return true;
    if (callBool(character, "IsOwnedByPlayer")) return true;
    if (callBool(player, "IsOwnedByMemberNumber", [targetId])) return true;
    if (callBool(character, "IsOwnedByMemberNumber", [selfId])) return true;
    return false;
}

/** 恋人关系：对方爱玩家或玩家爱对方（任一方向） */
function isLoverRelation(character, player, targetId, selfId) {
    if (callBool(character, "IsLoverOfPlayer")) return true;
    if (callBool(character, "IsLoverOfMemberNumber", [selfId])) return true;
    if (callBool(player, "IsLoverOfMemberNumber", [targetId])) return true;
    if (hasId(callIds(player, "GetLoversNumbers", [true]), targetId)) return true;
    if (hasId(callIds(character, "GetLoversNumbers", [true]), selfId)) return true;
    return false;
}

function isWhitelistRelation(character, player, targetId) {
    if (callBool(player, "HasOnWhitelist", [character])) return true;
    if (callBool(character, "IsWhitelisted")) return true;
    if (hasId(player?.WhiteList, targetId)) return true;
    if (hasId(player?.Whitelist, targetId)) return true;
    return false;
}

function isFriendRelation(character, player, targetId) {
    if (callBool(player, "HasOnFriendlist", [character])) return true;
    if (callBool(character, "IsFriend")) return true;
    return hasId(player?.FriendList, targetId);
}

/**
 * 该角色是否处于当前贴图加载范围内。
 * @param {string} mode - PLAYER_LOAD_MODES 之一，无效值按 all 处理
 * @param {object|null} character - 要绘制/加载的目标角色（含 MemberNumber）
 * @param {object|null} player - 当前登录玩家（含 MemberNumber / 好友与白名单）
 * @returns {boolean}
 */
export function isCharacterInLoadScope(mode, character, player) {
    const normalized = normalizePlayerLoadMode(mode);
    if (normalized === "all") return true;
    if (normalized === "none" || !character) return false;

    const level = MODE_LEVEL[normalized];
    const targetId = Number(character.MemberNumber);
    const selfId = Number(player?.MemberNumber);
    const validTarget = Number.isFinite(targetId) && targetId > 0;
    const validSelf = Number.isFinite(selfId) && selfId > 0;

    if (level >= MODE_LEVEL.self && ((player && character === player) || (validTarget && validSelf && targetId === selfId))) {
        return true;
    }
    if (!validTarget) return false;

    if (level >= MODE_LEVEL.friends && isFriendRelation(character, player, targetId)) return true;
    if (level >= MODE_LEVEL.whitelist && isWhitelistRelation(character, player, targetId)) return true;
    if (level >= MODE_LEVEL.lover && isLoverRelation(character, player, targetId, validSelf ? selfId : NaN)) return true;
    if (level >= MODE_LEVEL.owner && isOwnerRelation(character, player, targetId, validSelf ? selfId : NaN)) return true;
    return false;
}
