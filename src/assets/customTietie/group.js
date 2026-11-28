/**
 * 《自定义贴贴》组快照的 IO 层：读写自己道具 / 扫房间 / 公屏播报
 * 纯逻辑在 snapshot.js（可单测），这里只碰 BC 全局。
 */
import { Logger } from "../../lib/utils.js";
import { syncItemToServer } from "../serverSync.js";
import { TIETIE_ASSET_NAME, TIETIE_GROUP, TIETIE_PROPERTY_KEY, TIETIE_MSG_GROUP, TIETIE_MSG_SYNC } from "./constants.js";
import { parseSnapshot, serializeSnapshot, findMember, latestSnapshot } from "./snapshot.mjs";

export {
    createSnapshot, defaultMember, parseSnapshot, serializeSnapshot, findMember,
    latestSnapshot, withMember, withoutMember, leaderOf, updateMember, moveMember
} from "./snapshot.mjs";

/** 从角色外观里读快照；要求该角色自己也在 members[] 里（残留数据视为无组） */
export function snapshotOfCharacter(C) {
    const item = C?.Appearance?.find(i => i?.Asset?.Name === TIETIE_ASSET_NAME);
    const snap = parseSnapshot(item?.Property?.[TIETIE_PROPERTY_KEY]);
    if (!snap) return null;
    return findMember(snap, Number(C.MemberNumber)) ? snap : null;
}

/** 扫全房间的组（按 gid 去重取最新），返回 [{snap, ownerId}] */
export function scanRoomGroups() {
    const byGid = new Map();
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    for (const C of list) {
        const snap = snapshotOfCharacter(C);
        if (!snap) continue;
        const prev = byGid.get(snap.gid);
        const better = !prev || snap.v > prev.snap.v
            || (snap.v === prev.snap.v && snap.by > prev.snap.by);
        if (better) byGid.set(snap.gid, { snap, ownerId: Number(C.MemberNumber) });
    }
    return [...byGid.values()];
}

/** 读自己道具里的快照（不校验自己是否在成员里） */
export function readOwnSnapshot(item) {
    return parseSnapshot(item?.Property?.[TIETIE_PROPERTY_KEY]);
}

/** 广播自己那份快照（Hidden，即时通道；target 为定向发送对象，source 可指定道具） */
export function broadcastSnapshot(target, source = null) {
    if (typeof ServerSend !== "function") return;
    const snap = readOwnSnapshot(source ?? ownItem());
    if (!snap) return;
    const msg = {
        Content: TIETIE_MSG_GROUP,
        Type: "Hidden",
        Dictionary: [snap],
    };
    if (typeof target === "number") msg.Target = target;
    try { ServerSend("ChatRoomChat", msg); } catch (e) { Logger.warn("[Tietie] 广播失败:", e); }
}

/** 请求同组最新快照（进房/重连后） */
export function requestGroupSync() {
    if (typeof ServerSend !== "function") return;
    const snap = readOwnSnapshot(ownItem());
    if (!snap) return;
    try {
        ServerSend("ChatRoomChat", {
            Content: TIETIE_MSG_SYNC,
            Type: "Hidden",
            Dictionary: [{ gid: snap.gid }],
        });
    } catch (e) { Logger.warn("[Tietie] 请求同步失败:", e); }
}

/** 写自己那份快照并同步外观（Property 随 ChatRoomCharacterItemUpdate 广播） */
export function writeOwnSnapshot(item, snap, { broadcast = false, owner = null } = {}) {
    if (!item) return false;
    item.Property ??= {};
    if (snap) item.Property[TIETIE_PROPERTY_KEY] = serializeSnapshot(snap);
    else delete item.Property[TIETIE_PROPERTY_KEY];
    try { syncItemToServer(item, owner); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    if (broadcast) broadcastSnapshot();
    return true;
}

/**
 * 编辑预览：只改本地 Property，不碰服务器。
 * 外观预览与房间渲染下一帧就能读到新值；确认（返回列表/退出）时再提交。
 */
export function writeOwnSnapshotLocal(item, snap) {
    if (!item) return false;
    item.Property ??= {};
    if (snap) item.Property[TIETIE_PROPERTY_KEY] = serializeSnapshot(snap);
    else delete item.Property[TIETIE_PROPERTY_KEY];
    return true;
}

/** 提交本地编辑：同步外观并广播。owner 显式传入，避免退出时取不到当前角色 */
export function commitOwnSnapshot(item, owner = null) {
    if (!item) return false;
    try { syncItemToServer(item, owner); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    broadcastSnapshot(undefined, item);
    return true;
}

/** 公屏播报（带 MsgId，BC 原生才会渲染成可读文本） */
export function announce(text) {
    if (!text || typeof ServerSend !== "function") return;
    const dict = typeof CommonGenerateUniqueID === "function"
        ? [{ Tag: "MsgId", MsgId: CommonGenerateUniqueID() }] : [];
    try { ServerSend("ChatRoomChat", { Type: "Emote", Content: text, Dictionary: dict }); }
    catch (e) { Logger.warn("[Tietie] 播报失败:", e); }
}

/** 拿自己身上的本道具（优先对话框当前道具） */
export function ownItem() {
    const focus = typeof DialogFocusItem !== "undefined" ? DialogFocusItem : null;
    if (focus?.Asset?.Name === TIETIE_ASSET_NAME) return focus;
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    return C?.Appearance?.find(i => i?.Asset?.Name === TIETIE_ASSET_NAME
        && i.Asset?.Group?.Name === TIETIE_GROUP) ?? null;
}

/**
 * 当前玩家自己身上的道具。与 ownItem() 的区别：
 * ownItem() 可能是正在对话的「别人的」道具（管理员替对方换装时），
 * 这个函数永远只返回 Player 的外观，用于把自己那份快照补齐。
 */
export function playerItem() {
    const C = typeof Player !== "undefined" ? Player : null;
    return C?.Appearance?.find(i => i?.Asset?.Name === TIETIE_ASSET_NAME
        && i.Asset?.Group?.Name === TIETIE_GROUP) ?? null;
}

/** 角色当前是否真的戴着本道具（渲染/成员有效性判断都用它） */
export function characterWearsTietie(C) {
    return !!C?.Appearance?.some(i => i?.Asset?.Name === TIETIE_ASSET_NAME
        && i.Asset?.Group?.Name === TIETIE_GROUP);
}

/**
 * 登录/进房时角色外观是分批到达的：先看到「人在场但道具还没加载」不能立刻判为退组。
 * 连续 3 秒确认没戴才剔除；道具一旦出现就清掉计时。
 */
const LOST_GRACE_MS = 3000;
const missingSince = new Map();

/**
 * 把「人在房间里、但已经把道具摘了」的成员从快照里剔除。
 * 不在房间的成员保留（可能只是离线/换房）；返回同一对象表示没有变化。
 */
export function pruneLostMembers(snap) {
    if (!snap) return null;
    if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return snap;
    const list = typeof ChatRoomCharacter === "undefined" ? null : ChatRoomCharacter;
    if (!Array.isArray(list)) return snap;

    const now = Date.now();
    const members = snap.members.filter((m) => {
        const C = list.find(c => Number(c.MemberNumber) === m.id);
        if (!C) { missingSince.delete(m.id); return true; } // 不在场：保留
        if (characterWearsTietie(C)) { missingSince.delete(m.id); return true; }
        const since = missingSince.get(m.id) ?? now;
        missingSince.set(m.id, since);
        return now - since < LOST_GRACE_MS; // 登录同步期间先宽限
    });
    if (members.length === snap.members.length) return snap;
    if (members.length === 0) return null;
    const leader = members.some(m => m.id === snap.leader) ? snap.leader : members[0].id;
    return {
        ...snap,
        v: snap.v + 1,
        ts: Date.now(),
        by: Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0) || snap.by,
        leader,
        members,
    };
}

/** 剔除自己道具里已经摘掉道具的成员；有变化时写回并广播 */
export function prunePlayerSnapshot() {
    const item = playerItem();
    if (!item) return false;
    const mine = readOwnSnapshot(item);
    const pruned = pruneLostMembers(mine);
    if (pruned === mine) return false;
    writeOwnSnapshot(item, pruned, { owner: typeof Player !== "undefined" ? Player : null });
    if (pruned) broadcastSnapshot(undefined, item);
    const removed = pruned ? mine.members.length - pruned.members.length : mine.members.length;
    Logger.info(`[Tietie] 已移除 ${removed} 名已摘道具的成员`);
    return true;
}

/**
 * 从房间内所有可见道具里采纳包含「当前玩家」的最新快照。
 *
 * 解决两类不同步：
 *  1. 自己这份落后（例如 A 替 B 操作时，广播被自己的客户端忽略）；
 *  2. 对方客户端不跑本插件（ShuangClient 之类），不会回 Hidden 广播，
 *     但它道具上的 Property 仍会随外观同步可见。
 *
 * 一个道具只能属于一个组：本地已有别的 gid 时拒绝切换。
 */
export function adoptLatestRoomSnapshot(item) {
    const target = item ?? playerItem();
    if (!target) return false;
    const me = Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0);
    if (!Number.isInteger(me) || me <= 0) return false;
    const mine = readOwnSnapshot(target);
    // 只有自己是成员的「单人组」可以被房间里的组覆盖：没有其他成员会受影响。
    // 否则一个道具只能属于一个组，避免把已有组硬切走。
    const soloMine = !!mine && mine.members.length === 1 && !!findMember(mine, me);
    const best = latestSnapshot(
        scanRoomGroups().map(g => g.snap).filter(s => findMember(s, me))
    );
    if (!best) return false;
    if (mine && mine.gid !== best.gid) {
        // 跨组只在「本地单人组」且新组确实有其他成员、时间也更新时接管
        if (!soloMine || best.members.length < 2) return false;
        if ((Number(best.ts) || 0) < (Number(mine.ts) || 0)) return false;
    } else if (mine && !(best.v > mine.v || (best.v === mine.v && best.by > mine.by))) {
        return false;
    }
    // target 是玩家自己的道具；当前对话框可能在编辑别人，必须显式指定 owner
    writeOwnSnapshot(target, best, { owner: typeof Player !== "undefined" ? Player : null });
    Logger.info(`[Tietie] 采纳房间内较新快照 v${best.v}${mine ? `（本地 v${mine.v}）` : ""}`);
    return true;
}
