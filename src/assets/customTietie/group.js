/**
 * 《自定义贴贴》组快照的 IO 层：读写自己道具 / 扫房间 / 公屏播报
 * 纯逻辑在 snapshot.js（可单测），这里只碰 BC 全局。
 */
import { Logger } from "../../lib/utils.js";
import { syncItemToServer } from "../serverSync.js";
import { TIETIE_ASSET_NAME, TIETIE_GROUP, TIETIE_PROPERTY_KEY, TIETIE_MSG_GROUP, TIETIE_MSG_SYNC, TIETIE_MSG_LEAVE } from "./constants.js";
import { parseSnapshot, serializeSnapshot, findMember, latestSnapshot, isNewerSnapshot } from "./snapshot.mjs";

export {
    createSnapshot, defaultMember, parseSnapshot, serializeSnapshot, findMember,
    latestSnapshot, withMember, withoutMember, removeMember, isNewerSnapshot,
    leaderOf, escortOf, setEscort, updateMember, moveMember
} from "./snapshot.mjs";

/**
 * 解析结果缓存：同一份快照字符串（内容不可变，写回会生成新字符串）只 JSON.parse 一次。
 * 房间渲染、对话框、拖拽交互每帧都会重复读同一条 Property 字符串。
 * 解析结果对外只读使用（所有修改函数都返回新对象）。
 */
const _parsedSnapshotCache = new Map();
const PARSED_SNAPSHOT_CACHE_LIMIT = 128;

function parseCached(raw) {
    if (typeof raw !== "string" || raw.length === 0) return null;
    const cached = _parsedSnapshotCache.get(raw);
    if (cached !== undefined) {
        if (cached !== null) {
            _parsedSnapshotCache.delete(raw);
            _parsedSnapshotCache.set(raw, cached);
        }
        return cached;
    }
    const snap = parseSnapshot(raw);
    if (snap) {
        if (_parsedSnapshotCache.size >= PARSED_SNAPSHOT_CACHE_LIMIT) {
            _parsedSnapshotCache.delete(_parsedSnapshotCache.keys().next().value);
        }
        _parsedSnapshotCache.set(raw, snap);
    }
    return snap;
}

/** 从角色外观里读快照；要求该角色自己也在 members[] 里（残留数据视为无组） */
export function snapshotOfCharacter(C) {
    const item = C?.Appearance?.find(i => i?.Asset?.Name === TIETIE_ASSET_NAME);
    const snap = parseCached(item?.Property?.[TIETIE_PROPERTY_KEY]);
    if (!snap) return null;
    return findMember(snap, Number(C.MemberNumber)) ? snap : null;
}

/**
 * 扫全房间的组（按 gid 去重取最新），返回 [{snap, ownerId}]。
 * 可传入预扫描好的 [{C, snap}]，避免调用方刚查过一遍又重扫 Appearance。
 */
export function scanRoomGroups(entries = null) {
    const byGid = new Map();
    const list = entries ?? (typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter);
    for (const entry of list) {
        const C = entries ? entry?.C : entry;
        const snap = entries ? entry?.snap : snapshotOfCharacter(entry);
        if (!snap) continue;
        const prev = byGid.get(snap.gid);
        const better = !prev || snap.v > prev.snap.v
            || (snap.v === prev.snap.v && snap.by > prev.snap.by);
        if (better) byGid.set(snap.gid, { snap, ownerId: Number(C?.MemberNumber) });
    }
    return [...byGid.values()];
}

/** 读自己道具里的快照（不校验自己是否在成员里） */
export function readOwnSnapshot(item) {
    return parseCached(item?.Property?.[TIETIE_PROPERTY_KEY]);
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

function tietieItemOn(C) {
    return C?.Appearance?.find(i => i?.Asset?.Name === TIETIE_ASSET_NAME
        && i.Asset?.Group?.Name === TIETIE_GROUP) ?? null;
}

function writeSnapshotKey(target, snap) {
    if (!target) return;
    target.Property ??= {};
    if (snap) target.Property[TIETIE_PROPERTY_KEY] = serializeSnapshot(snap);
    else delete target.Property[TIETIE_PROPERTY_KEY];
}

function copySnapshotKey(from, to) {
    if (!from || !to || from === to) return;
    to.Property ??= {};
    if (from.Property && Object.prototype.hasOwnProperty.call(from.Property, TIETIE_PROPERTY_KEY)) {
        to.Property[TIETIE_PROPERTY_KEY] = from.Property[TIETIE_PROPERTY_KEY];
    } else {
        delete to.Property[TIETIE_PROPERTY_KEY];
    }
}

/** 写自己那份快照并同步外观（Property 随 ChatRoomCharacterItemUpdate 广播） */
export function writeOwnSnapshot(item, snap, { broadcast = false, owner = null, beacon = false } = {}) {
    if (!item) return false;
    const C = owner ?? (typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    const live = tietieItemOn(C);
    // DialogFocusItem 可能因 BC 重建 Appearance 而与 Player.Appearance 脱节；
    // 以当前实际佩戴的道具为准，避免改了旧对象却同步了另一个对象。
    const target = live ?? item;
    writeSnapshotKey(item, snap);
    writeSnapshotKey(target, snap);
    try { syncItemToServer(target, owner, { beacon }); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    if (broadcast) broadcastSnapshot(undefined, target);
    return true;
}

/**
 * 编辑预览：只改本地 Property，不碰服务器。
 * 外观预览与房间渲染下一帧就能读到新值；确认（返回列表/退出）时再提交。
 */
export function writeOwnSnapshotLocal(item, snap) {
    if (!item) return false;
    writeSnapshotKey(item, snap);
    // 预览按 DialogFocusItem 读值，提交时 syncItemToServer 按当前 Appearance 读值；
    // 两者脱节时同时更新，保证预览与最终同步的是同一份快照。
    const live = tietieItemOn(typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    writeSnapshotKey(live, snap);
    return true;
}

/** 提交本地编辑：同步外观并广播。owner 显式传入，避免退出时取不到当前角色 */
export function commitOwnSnapshot(item, owner = null) {
    if (!item) return false;
    const C = owner ?? (typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    const live = tietieItemOn(C);
    const target = live ?? item;
    copySnapshotKey(item, target);
    try { syncItemToServer(target, C, { beacon: true }); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    broadcastSnapshot(undefined, target);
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

/** 拿自己身上的本道具（优先仍佩戴在身上的对话框道具） */
export function ownItem() {
    const focus = typeof DialogFocusItem !== "undefined" ? DialogFocusItem : null;
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const live = tietieItemOn(C);
    // BC R135 的 Appearance 替换/同步会重建 Appearance 数组，DialogFocusItem 可能指向已脱节的旧实例。
    // 优先使用当前真正佩戴的道具，避免对话框与同步/预览读到不同快照。
    if (live && (!focus || focus?.Asset?.Name !== TIETIE_ASSET_NAME || !C.Appearance?.includes(focus))) {
        return live;
    }
    if (focus?.Asset?.Name === TIETIE_ASSET_NAME) return focus;
    return live;
}

/**
 * 当前玩家自己身上的道具。与 ownItem() 的区别：
 * ownItem() 可能是正在对话的「别人的」道具（管理员替对方换装时），
 * 这个函数永远只返回 Player 的外观，用于把自己那份快照补齐。
 */
export function playerItem() {
    const C = typeof Player !== "undefined" ? Player : null;
    return tietieItemOn(C);
}

/**
 * 成员有效性：不仅戴着道具，自己道具里的快照也必须属于同一个组。
 * 摘掉后重新放上的新道具没有快照，不能算组员；加入别的组的也不算。
 */
export function characterInGroup(C, gid) {
    const own = snapshotOfCharacter(C);
    return !!own && own.gid === gid;
}

/**
 * 登录/进房后的宽限窗口：角色外观是分批到达的，先看到「人在场但道具/快照还没加载」
 * 不能立刻判为退组。窗口结束后，正常房间更新里一旦发现无效成员就立即剔除。
 */
let roomGraceUntil = 0;
const INVALID_GRACE_MS = 1500;
const invalidSince = new Map();
export function beginTietieRoomGrace(ms = 5000) {
    roomGraceUntil = Date.now() + ms;
}

/** 是否还在登录/进房/重连宽限期内（渲染层用它给还没同步到道具快照的组员补位） */
export function isTietieRoomGraceActive() {
    return Date.now() < roomGraceUntil;
}

const LEFT_KEY = "SCA_tietie_left";

/** 主动摘掉道具时记下“已退出该组”，重放道具后不要被房间里残留的旧组自动拉回 */
export function noteTietieRemoved(C, item) {
    const me = Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0);
    if (!me || Number(C?.MemberNumber) !== me) return;
    const snap = readOwnSnapshot(item);
    if (!snap) return;
    try {
        localStorage.setItem(LEFT_KEY, JSON.stringify({ member: me, gid: snap.gid, at: Date.now() }));
    } catch { /* localStorage 不可用时只影响自动恢复 */ }
    // 即时通知同组：先尽量减少“摘了但面板还要等宽限”的延迟
    if (typeof ServerSend === "function") {
        try {
            ServerSend("ChatRoomChat", {
                Content: TIETIE_MSG_LEAVE,
                Type: "Hidden",
                Dictionary: [{ gid: snap.gid, id: me }],
            });
        } catch { /* 不在房间/未连接时忽略 */ }
    }
}

export function clearTietieLeftMarker() {
    try { localStorage.removeItem(LEFT_KEY); } catch { /* ignore */ }
}

function leftGidFor(me) {
    try {
        const marker = JSON.parse(localStorage.getItem(LEFT_KEY) || "null");
        return marker && Number(marker.member) === me ? marker.gid : null;
    } catch { return null; }
}

/**
 * 把「人在房间里、但已经摘道具/换组/新道具没快照」的成员从快照里剔除。
 * 不在房间的成员保留（可能只是离线/换房）；返回同一对象表示没有变化。
 */
export function pruneLostMembers(snap) {
    if (!snap) return null;
    if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return snap;
    const list = typeof ChatRoomCharacter === "undefined" ? null : ChatRoomCharacter;
    if (!Array.isArray(list)) return snap;

    const now = Date.now();
    const roomGrace = now < roomGraceUntil;
    const members = snap.members.filter((m) => {
        const C = list.find(c => Number(c.MemberNumber) === m.id);
        if (!C) { invalidSince.delete(m.id); return true; } // 不在场：保留
        if (characterInGroup(C, snap.gid)) { invalidSince.delete(m.id); return true; }
        if (roomGrace) return true; // 登录/进房窗口内先保留
        if (m.id === snap.leader) return false; // 组长摘掉/换组：立即顺位，不再等
        const since = invalidSince.get(m.id) ?? now;
        invalidSince.set(m.id, since);
        return now - since < INVALID_GRACE_MS; // 给拉人/同步留出传播时间
    });
    if (members.length === snap.members.length) return snap;
    if (members.length === 0) return null;
    const leader = members.some(m => m.id === snap.leader) ? snap.leader : members[0].id;
    const lead = members.some(m => m.id === Number(snap.lead)) ? Number(snap.lead) : 0;
    return {
        ...snap,
        v: snap.v + 1,
        ts: Date.now(),
        by: Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0) || snap.by,
        leader,
        lead,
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
export function adoptLatestRoomSnapshot(item, { preferLeader = false } = {}) {
    const target = item ?? playerItem();
    if (!target) return false;
    const me = Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0);
    if (!Number.isInteger(me) || me <= 0) return false;
    const mine = readOwnSnapshot(target);
    // 自己这份快照明确不包含自己 = 已退出/被移除；不要被房间里残留的旧组自动拉回
    if (mine && !findMember(mine, me)) return false;
    const roomGroups = scanRoomGroups();
    // 被踢时本人可能离线，回来时自己的旧道具仍含自己；同 gid 的最新快照若
    // 已不包含自己且版本更新，说明被移出组，清空本地旧快照。
    if (mine) {
        const newest = latestSnapshot(roomGroups
            .filter(g => g.snap.gid === mine.gid)
            .map(g => g.snap));
        if (newest && !findMember(newest, me) && isNewerSnapshot(newest, mine)) {
            writeOwnSnapshot(target, null, { owner: typeof Player !== "undefined" ? Player : null });
            Logger.info("[Tietie] 已被移出组，清空本地快照");
            return true;
        }
    }
    // 只有自己是成员的「单人组」可以被房间里的组覆盖：没有其他成员会受影响。
    // 否则一个道具只能属于一个组，避免把已有组硬切走。
    const soloMine = !!mine && mine.members.length === 1 && !!findMember(mine, me);
    // 自己这份没有快照时，排除刚刚主动退出过的组，避免重放道具后自动回组
    const leftGid = mine ? null : leftGidFor(me);
    const groups = roomGroups.filter(g => findMember(g.snap, me) && g.snap.gid !== leftGid);

    // 重登/回房：同组冲突以组长自己道具里的快照为准（哪怕本地版本更高）
    let best = null;
    let leaderPicked = false;
    if (preferLeader) {
        const leaderSnaps = groups
            .filter(g => Number(g.ownerId) === Number(g.snap.leader))
            .filter(g => !mine || g.snap.gid === mine.gid)
            .map(g => g.snap);
        best = latestSnapshot(leaderSnaps);
        leaderPicked = !!best;
    }
    if (!best) best = latestSnapshot(groups.map(g => g.snap));
    if (!best) return false;
    // 组长自己就是当前玩家时，best 就是自己的副本，无需重复 bump
    if (leaderPicked && mine && best.v === mine.v && best.ts === mine.ts && best.by === mine.by) return false;

    if (mine && mine.gid !== best.gid) {
        // 重登/回房时，自己已经明确加入别的组就保留自己的选择，由当前组把自己移除
        if (preferLeader) return false;
        // 普通房间更新里，只有「本地单人组」且新组确实有其他成员、时间也更新时接管
        if (!soloMine || best.members.length < 2) return false;
        if ((Number(best.ts) || 0) < (Number(mine.ts) || 0)) return false;
    } else if (mine && !leaderPicked
        && !(best.v > mine.v || (best.v === mine.v && best.by > mine.by))) {
        return false;
    }

    const adopted = leaderPicked
        ? { ...best, v: Math.max(best.v, mine?.v ?? 0) + 1, ts: Date.now(), by: me }
        : best;
    // target 是玩家自己的道具；当前对话框可能在编辑别人，必须显式指定 owner
    writeOwnSnapshot(target, adopted, { owner: typeof Player !== "undefined" ? Player : null });
    Logger.info(`[Tietie] 采纳房间内${leaderPicked ? "组长" : "较新"}快照 v${adopted.v}${mine ? `（本地 v${mine.v}）` : ""}`);
    return true;
}
