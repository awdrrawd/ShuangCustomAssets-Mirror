/**
 * 按玩家范围限制自定义贴图加载。
 *
 * 房间内玩家与图层过多时，全部加载会把所有网址同时塞进下载队列；
 * 这里提供一组由宽到窄的纯函数判断，让渲染、异常保护与刷新悬浮球共用同一份规则，
 * 非目标玩家的贴图在进入缓存/下载队列之前就被跳过。
 *
 * 范围档位（由窄到宽）：
 * - none      不加载任何玩家的贴图
 * - self      仅自己
 * - friends   自己 + 好友及以上（好友列表、主人、恋人）
 * - whitelist 自己 + 好友及以上 + 白名单
 * - all       全部玩家
 */

export const PLAYER_LOAD_MODES = Object.freeze(["none", "self", "friends", "whitelist", "all"]);
export const DEFAULT_PLAYER_LOAD_MODE = "all";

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

/** 好友及以上：好友列表、双方任一侧的拥有关系、恋人关系都视为「不低于好友」 */
function isFriendOrAbove(character, player, targetId) {
    if (callBool(player, "HasOnFriendlist", [character])) return true;
    if (hasId(player?.FriendList, targetId)) return true;
    if (callBool(character, "IsOwnedByPlayer")) return true;
    if (callBool(character, "IsOwner")) return true;
    if (callBool(character, "IsLoverOfPlayer")) return true;
    if (callBool(player, "IsLoverOfMemberNumber", [targetId])) return true;
    if (hasId(callIds(player, "GetLoversNumbers", [true]), targetId)) return true;
    return false;
}

function isWhitelisted(character, player, targetId) {
    if (callBool(player, "HasOnWhitelist", [character])) return true;
    if (hasId(player?.WhiteList, targetId)) return true;
    if (hasId(player?.Whitelist, targetId)) return true;
    return false;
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
    if (player && character === player) return true;

    const targetId = Number(character.MemberNumber);
    const selfId = Number(player?.MemberNumber);
    const validTarget = Number.isFinite(targetId) && targetId > 0;
    const validSelf = Number.isFinite(selfId) && selfId > 0;
    if (validTarget && validSelf && targetId === selfId) return true;
    if (normalized === "self") return false;
    if (!validTarget) return false;

    const friend = isFriendOrAbove(character, player, targetId);
    if (normalized === "friends") return friend;
    return friend || isWhitelisted(character, player, targetId);
}
