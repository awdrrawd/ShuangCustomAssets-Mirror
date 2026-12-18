/**
 * 《自定义贴贴》带队：复用 BC 原生 leash beep 跨房。
 *
 * BC 的 ChatRoomPingLeashedPlayers() 在每次进房时，会给 ChatRoomLeashList
 * 里的每个成员发 AccountBeep{BeepType:"Leash"}；对方客户端
 * ServerHandleLeashBeep() 收到后会自动搜索并加入带队者所在房间。
 *
 * 所以带队者只需要：
 *   1. 把自己的 ChatRoomLeashList 填上房间里其他组员；
 *   2. 组员客户端把 ChatRoomLeashPlayer 指向带队者；
 * 换房时 BC 原生协议就会把大家带过去。贴贴必须带 Effect: ["Leash"]，
 * 否则 ChatRoomCanBeLeashedBy() 不会认这个目标，CharacterRefreshLeash()
 * 也会立刻把 ChatRoomLeashPlayer 清掉。
 */
import { Logger } from "../../lib/utils.js";
import {
    playerItem, readOwnSnapshot, writeOwnSnapshot, snapshotOfCharacter, scanRoomGroups, latestSnapshot
} from "./group.js";
import { findMember } from "./snapshot.mjs";

/** 我们主动加进 ChatRoomLeashList 的成员，避免误删玩家原有的原生牵引 */
let managedListIds = new Set();
/** 我们主动设置的 ChatRoomLeashPlayer；只有它能被我们清掉 */
let managedHolderId = 0;
/** 带队者刚离房时保留牵引一小段时间，等 BC 的 leash beep 到达 */
let absentLeadId = 0;
let absentLeadSince = 0;
const LEAD_GRACE_MS = 15_000;
/** 跨房设置带队者时，本地快照可能还是 lead=0；收到该成员的 beep 时临时接受 */
let pendingLeadId = 0;
let pendingLeadUntil = 0;
const PENDING_LEAD_MS = 8_000;
/** CharacterRefreshLeash 可能被其他 mod 反向触发 ChatRoomCharacterUpdate，避免递归 */
let syncing = false;
/** 不依赖 Logger.debugEnabled 的排查事件，SCA_TietieLeashDebug().events 可读 */
const debugEvents = [];
function noteLeashEvent(type, data = {}) {
    debugEvents.push({ at: Date.now(), type, ...data });
    if (debugEvents.length > 40) debugEvents.shift();
}

function playerId() {
    return Number(globalThis.Player?.MemberNumber) || 0;
}

function roomMemberIds() {
    const list = globalThis.ChatRoomCharacter;
    if (!Array.isArray(list)) return new Set();
    return new Set(list.map(C => Number(C?.MemberNumber)).filter(Number.isInteger));
}

function leashList() {
    const list = globalThis.ChatRoomLeashList;
    return Array.isArray(list) ? list : null;
}

function refreshLeash() {
    if (typeof globalThis.CharacterRefreshLeash === "function" && globalThis.Player) {
        try { globalThis.CharacterRefreshLeash(globalThis.Player); }
        catch (e) { Logger.warn("[Tietie] 刷新牵引状态失败:", e); }
    }
}

/** 只清掉我们自己设置的牵引者，不动玩家原生牵引 */
function clearHolder() {
    if (managedHolderId && globalThis.ChatRoomLeashPlayer === managedHolderId) {
        globalThis.ChatRoomLeashPlayer = null;
        refreshLeash();
    }
    managedHolderId = 0;
}

/** 组员侧：把当前带队者设成 ChatRoomLeashPlayer */
function setHolder(id) {
    if (globalThis.Player?.OnlineSharedSettings?.AllowPlayerLeashing === false) {
        clearHolder();
        return;
    }
    const current = Number(globalThis.ChatRoomLeashPlayer) || 0;
    if (current === id) return; // 已经是目标；可能是原生牵引，不抢所有权
    if (current && current !== managedHolderId) return; // 有别的原生牵引者，别覆盖
    managedHolderId = id;
    globalThis.ChatRoomLeashPlayer = id;
    refreshLeash();
    // CharacterRefreshLeash 发现目标不可牵引时会立刻清空，别留下无效所有权
    if (globalThis.ChatRoomLeashPlayer !== id) managedHolderId = 0;
}

/** 只移除我们加进去、且不在 keep 里的 id */
function removeManagedFromList(keep = new Set()) {
    const list = leashList();
    if (!list) { managedListIds.clear(); return; }
    for (const id of [...managedListIds]) {
        if (keep.has(id)) continue;
        const idx = list.indexOf(id);
        if (idx >= 0) list.splice(idx, 1);
        managedListIds.delete(id);
    }
}

/**
 * 根据自己道具里的快照同步牵引关系。
 * 不在房间内（ChatRoomData 为空）时直接跳过：换房过程中必须保留
 * ChatRoomLeashList/ChatRoomLeashPlayer，等 BC 发完 leash beep 再说。
 */
export function syncTietieLeash() {
    if (syncing || !globalThis.ChatRoomData) return;
    syncing = true;
    try {
        syncTietieLeashInner();
    } finally {
        syncing = false;
    }
}

function syncTietieLeashInner() {
    const me = playerId();
    const own = readOwnSnapshot(playerItem());
    // 房间内最新的一份可能比自己道具里的新（例如刚被别人设为带队者）。
    // 用房间共识兜底，避免自己这份没及时采纳时列表/牵引不动。
    let snap = own;
    try {
        const best = latestSnapshot(scanRoomGroups()
            .filter(g => findMember(g.snap, me))
            .map(g => g.snap));
        if (best && (!own || best.v > own.v || (best.v === own.v && best.by > own.by))) snap = best;
    } catch (e) { Logger.warn("[Tietie] 扫描带队快照失败:", e); }
    if (!me || !snap || !findMember(snap, me)) {
        clearHolder();
        removeManagedFromList();
        return;
    }

    const lead = Number(snap.lead) || 0;
    const leadMember = lead ? findMember(snap, lead) : null;
    const present = roomMemberIds();
    const leadPresent = !!leadMember && present.has(lead);

    // 带队者之外的成员：只在同房间时挂到带队者身上；带队者刚离房时留 15 秒
    // 等 leash beep，避免把别的房间/离线的带队者永久挂在自己身上。
    if (leadMember && lead !== me) {
        if (leadPresent) {
            absentLeadId = 0;
            absentLeadSince = 0;
            setHolder(lead);
        } else if (managedHolderId === lead) {
            if (absentLeadId !== lead) {
                absentLeadId = lead;
                absentLeadSince = Date.now();
            }
            if (Date.now() - absentLeadSince < LEAD_GRACE_MS) setHolder(lead);
            else clearHolder();
        } else {
            clearHolder();
        }
    } else {
        absentLeadId = 0;
        absentLeadSince = 0;
        clearHolder();
    }

    // 带队者：把所有组员加入自己的 ChatRoomLeashList。不要只加“当前同房间”
    // 的人：进房过程中 ChatRoomCharacter 可能短暂为空，提前清空列表会让
    // ChatRoomPingLeashedPlayers 发不出 beep；不同房间/离线的成员收到 beep
    // 也会因为没有 ChatRoomLeashPlayer 而忽略。
    const wanted = new Set();
    if (leadMember && lead === me) {
        for (const m of snap.members) {
            if (m.id !== me) wanted.add(m.id);
        }
    }
    removeManagedFromList(wanted);
    const list = leashList();
    if (!list) return;
    for (const id of wanted) {
        if (list.includes(id)) continue;
        list.push(id);
        managedListIds.add(id);
    }
}

/** 控制台排查：SCA_TietieLeashDebug() */
export function debugTietieLeash() {
    const snap = readOwnSnapshot(playerItem());
    const me = playerId();
    const present = [...roomMemberIds()];
    const lead = Number(snap?.lead) || 0;
    return {
        room: globalThis.ChatRoomData?.Name ?? null,
        me,
        gid: snap?.gid ?? null,
        members: snap?.members?.map(m => m.id) ?? [],
        lead,
        leadPresent: !!lead && present.includes(lead),
        present,
        list: Array.isArray(globalThis.ChatRoomLeashList) ? [...globalThis.ChatRoomLeashList] : null,
        managedList: [...managedListIds],
        holder: globalThis.ChatRoomLeashPlayer,
        managedHolder: managedHolderId,
        pendingLead: pendingLeadId,
        allowLeashing: globalThis.Player?.OnlineSharedSettings?.AllowPlayerLeashing,
        events: [...debugEvents],
    };
}

export function setupTietieLeash(hooks) {
    // 带队只是“跟着走”，不能阻止组员自己出门。手动离房时先松开我们设置的
    // ChatRoomLeashPlayer，再走 BC 原有检查（CanWalk/房间锁等仍然生效）。
    if (typeof globalThis.ChatRoomAttemptLeave === "function") {
        hooks.hookFunction("ChatRoomAttemptLeave", 0, (args, next) => {
            const ret = next(args);
            // 只有真的离开了房间（ChatRoomData 被清空）才解除牵引；
            // 被 CanWalk/房间锁挡住时保留，下一次带队仍然有效。
            if (!globalThis.ChatRoomData && managedHolderId
                && globalThis.ChatRoomLeashPlayer === managedHolderId) {
                globalThis.ChatRoomLeashPlayer = null;
                managedHolderId = 0;
            }
            return ret;
        });
    }

    // Exit 按钮的可用状态直接看 ChatRoomCanLeave()。临时拿掉我们设置的
    // 牵引者再走原生检查，避免带队把「离开房间」按钮变成 Blocked。
    if (typeof globalThis.ChatRoomCanLeave === "function") {
        hooks.hookFunction("ChatRoomCanLeave", 0, (args, next) => {
            if (!managedHolderId || globalThis.ChatRoomLeashPlayer !== managedHolderId) return next(args);
            const holder = globalThis.ChatRoomLeashPlayer;
            globalThis.ChatRoomLeashPlayer = null;
            try { return next(args); }
            finally { globalThis.ChatRoomLeashPlayer = holder; }
        });
    }

    // 只限制「贴贴组员作为被牵引目标」：非贴贴玩家不受影响，非带队玩家仍可正常牵引他们。
    // source 0 是 BC 检查“当前牵引是否还能维持”，必须放行；手动离房由 ChatRoomCanLeave 处理。
    hooks.hookFunction("ChatRoomCanBeLeashedBy", 0, (args, next) => {
        const [source, C] = args;
        const snap = snapshotOfCharacter(C);
        if (!snap) return next(args);
        // source 0 是 BC 检查“当前牵引是否还能维持”，必须放行
        if (Number(source) === 0) return next(args);
        const sourceId = Number(source);
        // 本地快照还没拿到 lead 时，接受刚收到 beep 的带队者
        if (pendingLeadId && sourceId === pendingLeadId && Date.now() < pendingLeadUntil) {
            return next(args);
        }
        const lead = Number(snap.lead) || 0;
        // 贴贴带 Leash effect 只是为了带队；未设带队者时不允许被原生牵引
        if (!lead || sourceId !== lead) return false;
        return next(args);
    });

    const events = [
        "ChatRoomSync",
        "ChatRoomSyncMemberJoin",
        "ChatRoomSyncMemberLeave",
        "ChatRoomSyncItem",
        "ChatRoomCharacterUpdate",
        // BC R135 的完整角色同步入口（旧 ChatRoomSyncSingle 已改接到此函数）
        "ChatRoomSyncCharacter",
    ];
    for (const event of events) {
        if (typeof globalThis[event] !== "function") continue;
        hooks.hookFunction(event, 20, (args, next) => {
            const ret = next(args);
            try { syncTietieLeash(); }
            catch (e) { Logger.warn("[Tietie] 同步带队失败:", e); }
            return ret;
        });
    }

    if (typeof globalThis.ChatRoomPingLeashedPlayers === "function") {
        hooks.hookFunction("ChatRoomPingLeashedPlayers", 0, (args, next) => {
            // 进房时先同步一次，确保 ChatRoomLeashList 在 BC 发 beep 之前已经填好
            try { syncTietieLeash(); } catch (e) { Logger.warn("[Tietie] 进房同步带队失败:", e); }
            const before = leashList();
            if (before?.length) noteLeashEvent("ping", { room: globalThis.ChatRoomData?.Name ?? null, list: [...before] });
            const ret = next(args);
            const after = leashList();
            if (after?.length) Logger.info(`[Tietie] 发送 leash beep -> ${after.join(",")}`);
            return ret;
        });
    }
    if (typeof globalThis.ServerAccountBeep === "function") {
        hooks.hookFunction("ServerAccountBeep", 0, (args, next) => {
            const data = args?.[0];
            if (data?.BeepType === "Leash") {
                const sender = Number(data.MemberNumber) || 0;
                const me = playerId();
                const snap = readOwnSnapshot(playerItem());
                const lead = Number(snap?.lead) || 0;
                const member = !!snap && !!findMember(snap, me) && !!findMember(snap, sender);
                const accepted = !!sender && sender !== me && member
                    && (!lead || lead === sender)
                    && globalThis.Player?.OnlineSharedSettings?.AllowPlayerLeashing !== false;
                noteLeashEvent("beep", {
                    sender, room: data.ChatRoomName ?? null, lead, member, accepted,
                    holder: globalThis.ChatRoomLeashPlayer,
                });
                Logger.info(`[Tietie] 收到 leash beep #${sender} room=${data.ChatRoomName} holder=${globalThis.ChatRoomLeashPlayer}`);
                if (accepted) {
                    // 本地快照还没拿到 lead 时，用 beep 发送者临时顶上；native handler
                    // 在同一个调用里会检查 ChatRoomLeashPlayer，所以必须先写。
                    pendingLeadId = sender;
                    pendingLeadUntil = Date.now() + PENDING_LEAD_MS;
                    globalThis.ChatRoomLeashPlayer = sender;
                    managedHolderId = sender;
                    noteLeashEvent("beep-accept", { sender });
                    // 把自己这份快照的 lead 也改成发送者，避免本地版本更高、
                    // lead=0 的副本在进房后反过来把带队者覆盖掉。
                    try {
                        const mine = readOwnSnapshot(playerItem());
                        if (mine && Number(mine.lead) !== sender) {
                            const next = {
                                ...mine,
                                v: (Number(mine.v) || 0) + 1,
                                ts: Date.now(),
                                by: me,
                                lead: sender,
                            };
                            writeOwnSnapshot(playerItem(), next, { owner: globalThis.Player, broadcast: true });
                            noteLeashEvent("beep-lead", { sender, v: next.v });
                        }
                    } catch (e) { Logger.warn("[Tietie] 采纳带队 beep 失败:", e); }
                }
            }
            return next(args);
        });
    }
}
