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
import { playerItem, readOwnSnapshot, snapshotOfCharacter } from "./group.js";
import { findMember } from "./snapshot.mjs";

/** 我们主动加进 ChatRoomLeashList 的成员，避免误删玩家原有的原生牵引 */
let managedListIds = new Set();
/** 我们主动设置的 ChatRoomLeashPlayer；只有它能被我们清掉 */
let managedHolderId = 0;
/** 带队者刚离房时保留牵引一小段时间，等 BC 的 leash beep 到达 */
let absentLeadId = 0;
let absentLeadSince = 0;
const LEAD_GRACE_MS = 15_000;
/** CharacterRefreshLeash 可能被其他 mod 反向触发 ChatRoomCharacterUpdate，避免递归 */
let syncing = false;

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
    const snap = readOwnSnapshot(playerItem());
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

    // 带队者：把同房间的其他组员加入自己的 ChatRoomLeashList
    const wanted = new Set();
    if (leadMember && lead === me) {
        for (const m of snap.members) {
            if (m.id !== me && present.has(m.id)) wanted.add(m.id);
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

/** 房间成员/外观/快照变化后同步；换房时不要挂 ChatRoomLeave，否则列表会被清空 */
export function setupTietieLeash(hooks) {
    // 设置了带队者后，只有带队者能用原生牵引；source 0 是 BC 检查“牵引是否还能维持”，
    // 必须放行，否则 ChatRoomCanLeave() 会认为牵引已断，组员可以手动离房。
    hooks.hookFunction("ChatRoomCanBeLeashedBy", 0, (args, next) => {
        const [source, C] = args;
        const snap = snapshotOfCharacter(C);
        if (!snap) return next(args);
        // source 0 是 BC 检查“当前牵引是否还能维持”，必须放行
        if (Number(source) === 0) return next(args);
        const lead = Number(snap.lead) || 0;
        // 贴贴带 Leash effect 只是为了带队；未设带队者时不允许被原生牵引
        if (!lead || Number(source) !== lead) return false;
        return next(args);
    });

    const events = [
        "ChatRoomSync",
        "ChatRoomSyncMemberJoin",
        "ChatRoomSyncMemberLeave",
        "ChatRoomSyncItem",
        "ChatRoomCharacterUpdate",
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
}
