/**
 * 《自定义贴贴》组快照的 IO 层：读写自己道具 / 扫房间 / 公屏播报
 * 纯逻辑在 snapshot.js（可单测），这里只碰 BC 全局。
 */
import { Logger } from "../../lib/utils.js";
import { syncItemToServer } from "../serverSync.js";
import { TIETIE_ASSET_NAME, TIETIE_GROUP, TIETIE_PROPERTY_KEY } from "./constants.js";
import { parseSnapshot, serializeSnapshot, findMember } from "./snapshot.mjs";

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

/** 写自己那份快照并同步外观（Property 随 ChatRoomCharacterItemUpdate 广播） */
export function writeOwnSnapshot(item, snap) {
    if (!item) return false;
    item.Property ??= {};
    if (snap) item.Property[TIETIE_PROPERTY_KEY] = serializeSnapshot(snap);
    else delete item.Property[TIETIE_PROPERTY_KEY];
    try { syncItemToServer(item); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    return true;
}

/**
 * 拖滑块的场景：Property 立即写（本地渲染下一帧就生效），网络同步合并 250ms。
 * 避免每点一下都 ChatRoomCharacterItemUpdate 被服务器限流。
 */
let pendingSyncItem = null;
let pendingSyncTimer = null;
export function writeOwnSnapshotDebounced(item, snap) {
    if (!item) return false;
    item.Property ??= {};
    item.Property[TIETIE_PROPERTY_KEY] = serializeSnapshot(snap);
    pendingSyncItem = item;
    clearTimeout(pendingSyncTimer);
    pendingSyncTimer = setTimeout(() => {
        pendingSyncTimer = null;
        const target = pendingSyncItem;
        pendingSyncItem = null;
        if (!target) return;
        try { syncItemToServer(target); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    }, 250);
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
