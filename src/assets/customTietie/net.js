/**
 * 《自定义贴贴》即时通道（Hidden 消息）
 *
 * 为什么要它：组状态的主通道是「道具 Property 随外观同步」，但外观同步有几百 ms 延迟。
 * 这里补三条即时消息，让加入/拉人/编辑立刻生效：
 *   SCT_Group       广播完整快照（任何人编辑后发）
 *   SCT_GroupSync   请求同组最新快照（进房/重连后）
 * 收到较新快照且自己也在成员里 → 采纳并写回自己那份（不转发，避免广播风暴）。
 */
import { Logger } from "../../lib/utils.js";
import { TIETIE_MSG_GROUP, TIETIE_MSG_SYNC, TIETIE_MSG_LEAVE } from "./constants.js";
import { parseSnapshot, findMember } from "./snapshot.mjs";
import {
    readOwnSnapshot, writeOwnSnapshot, broadcastSnapshot, requestGroupSync, ownItem,
    playerItem, adoptLatestRoomSnapshot, prunePlayerSnapshot, beginTietieRoomGrace, withoutMember
} from "./group.js";
import { syncTietieLeash } from "./leash.js";

function isNewer(a, b) {
    if (!b) return true;
    return a.v > b.v || (a.v === b.v && a.by > b.by);
}

/** 收到别人的快照：只关心「把我包含进去的最新一份」 */
function onSnapshotMessage(data) {
    const sender = Number(data?.Sender);
    const me = Number(Player?.MemberNumber);
    if (!Number.isInteger(sender) || !me) return;
    const payload = Array.isArray(data?.Dictionary) ? data.Dictionary[0] : null;
    const snap = parseSnapshot(payload);
    if (!snap || !findMember(snap, me)) return;

    // 别人的广播只当作「有更新」提示：由本客户端主动扫描房间里的贴贴道具，
    // 确认后再写自己的道具；不再由发送方推着改。
    if (sender !== me) {
        scheduleRoomAdopt();
        return;
    }

    // 自己替别人操作时的广播：没有别人会替我补自己那份，直接写自己道具。
    const mineItem = playerItem();
    if (!mineItem) return;
    const mine = readOwnSnapshot(mineItem);
    const soloMine = !!mine && mine.members.length === 1 && !!findMember(mine, me);
    if (mine && mine.gid !== snap.gid) {
        if (!soloMine || snap.members.length < 2) return;
        if ((Number(snap.ts) || 0) < (Number(mine.ts) || 0)) return;
    } else if (mine && !isNewer(snap, mine)) return;
    writeOwnSnapshot(mineItem, snap, { owner: Player });
    try { syncTietieLeash(); } catch { /* 房间未就绪 */ }
    Logger.info(`[Tietie] 采纳自己的组快照 v${snap.v}`);
}

/** 谁请求同步：把自己这份更快的回给他（定向） */
function onSyncMessage(data) {
    const sender = Number(data?.Sender);
    const me = Number(Player?.MemberNumber);
    if (!Number.isInteger(sender) || !me || sender === me) return;
    const wantGid = data?.Dictionary?.[0]?.gid;
    const mine = readOwnSnapshot(ownItem());
    if (!mine || (wantGid && mine.gid !== wantGid)) return;
    broadcastSnapshot(sender);
}

let lastAdoptAt = 0;

/**
 * 房间里有角色外观更新时，顺手检查「包含我」的最新快照。
 * 对不跑本插件的客户端（ShuangClient）：对方不会回 Hidden 广播，
 * 但其道具 Property 会随外观同步过来，这是唯一能拿到组状态的通道。
 */
function scheduleRoomAdopt() {
    const now = Date.now();
    if (now - lastAdoptAt < 800) return;
    lastAdoptAt = now;
    setTimeout(() => {
        try { adoptLatestRoomSnapshot(playerItem()); } catch (e) { Logger.warn("[Tietie] 采纳房间快照失败:", e); }
        try { prunePlayerSnapshot(); } catch (e) { Logger.warn("[Tietie] 清理失联成员失败:", e); }
        try { syncTietieLeash(); } catch (e) { Logger.warn("[Tietie] 同步带队失败:", e); }
    }, 80);
}

/** 主动摘除道具的即时退出通知：直接在本地道具上移除并顺位，立刻更新面板 */
function onLeaveMessage(data) {
    const payload = Array.isArray(data?.Dictionary) ? data.Dictionary[0] : null;
    const gid = typeof payload?.gid === "string" ? payload.gid : null;
    const leaver = Number(payload?.id);
    const sender = Number(data?.Sender);
    const me = Number(Player?.MemberNumber);
    if (!gid || !Number.isInteger(leaver) || leaver !== sender || !me || leaver === me) return;
    const mineItem = playerItem();
    const mine = readOwnSnapshot(mineItem);
    if (!mine || mine.gid !== gid || !findMember(mine, leaver)) return;
    const next = withoutMember(mine, leaver);
    if (!next) return;
    writeOwnSnapshot(mineItem, next, { owner: Player });
    broadcastSnapshot(undefined, mineItem);
    try { syncTietieLeash(); } catch { /* 房间未就绪 */ }
    Logger.info(`[Tietie] 成员 #${leaver} 已摘道具，立即更新组`);
}

/**
 * 进房/掉线重连后的「采纳组长快照」待办。
 * 角色外观是异步分批到达的：playerItem() 还没就绪时 adoptLatestRoomSnapshot 会直接
 * 返回，自己道具里的旧组快照永远补不回来 —— 房间里其他人看到的就是一个没参与重排的
 * 成员。没就绪就留着待办，由 1s 轮询继续尝试（带截止时间，避免永久重试）。
 */
let rejoinHealPending = false;
let rejoinHealDeadline = 0;
const REJOIN_HEAL_TIMEOUT_MS = 20000;

function beginRejoinHeal() {
    rejoinHealPending = true;
    rejoinHealDeadline = Date.now() + REJOIN_HEAL_TIMEOUT_MS;
}

/** @returns {boolean} 本次是否真正执行了同步（道具没就绪时为 false，待办保留） */
function runRejoinHeal() {
    if (!rejoinHealPending) return false;
    const item = playerItem();
    if (!item) {
        if (Date.now() > rejoinHealDeadline) rejoinHealPending = false;
        return false;
    }
    rejoinHealPending = false;
    // 重登/回房：同组冲突以组长道具里的快照为准
    try { adoptLatestRoomSnapshot(item, { preferLeader: true }); } catch (e) { Logger.warn("[Tietie] 采纳房间快照失败:", e); }
    try { prunePlayerSnapshot(); } catch (e) { Logger.warn("[Tietie] 清理失联成员失败:", e); }
    try { syncTietieLeash(); } catch (e) { Logger.warn("[Tietie] 同步带队失败:", e); }
    return true;
}

export function setupTietieNet(hooks) {
    hooks.hookFunction("ChatRoomMessage", 0, (args, next) => {
        const data = args[0];
        try {
            if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_GROUP) onSnapshotMessage(data);
            else if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_SYNC) onSyncMessage(data);
            else if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_LEAVE) onLeaveMessage(data);
        } catch (e) { Logger.warn("[Tietie] 处理即时消息失败:", e); }
        return next(args);
    });

    // 兜底轮询：即使对方客户端没广播外观更新，也能在约 1 秒内发现摘除/换组并顺位；
    // 顺带补做重连后的快照采纳（道具晚于 800ms 才就绪的情况）
    setInterval(() => {
        try {
            if (Number(Player?.MemberNumber) > 0) {
                runRejoinHeal();
                prunePlayerSnapshot();
            }
        } catch (e) { Logger.warn("[Tietie] 定时清理失败:", e); }
    }, 1000);

    // 进房/重连后向同组询问一次最新快照（延迟一点，等 ChatRoomCharacter 就绪）
    hooks.hookFunction("ChatRoomSync", 10, (args, next) => {
        const ret = next(args);
        beginTietieRoomGrace();
        beginRejoinHeal();
        setTimeout(() => {
            try { requestGroupSync(); } catch (e) { Logger.warn("[Tietie] 同步请求失败:", e); }
            runRejoinHeal();
        }, 800);
        return ret;
    });

    // 角色外观增量/全量更新：对方可能是不会回 Hidden 的客户端。
    // BC R135 把 ChatRoomSyncSingle 接到了 ChatRoomSyncCharacter；完整外观同步
    // 也走这个入口，必须一起监听，否则只收到角色重载时不会补采纳最新快照。
    for (const event of ["ChatRoomSyncItem", "ChatRoomCharacterUpdate", "ChatRoomSyncCharacter"]) {
        if (typeof globalThis[event] !== "function") continue;
        hooks.hookFunction(event, 10, (args, next) => {
            const ret = next(args);
            scheduleRoomAdopt();
            return ret;
        });
    }

    // 新成员进房：把自己这份直接定向发过去
    hooks.hookFunction("ChatRoomSyncMemberJoin", 10, (args, next) => {
        const ret = next(args);
        beginTietieRoomGrace(3000);
        const joiner = args?.[0]?.SourceMemberNumber;
        if (Number.isInteger(joiner)) setTimeout(() => {
            try { broadcastSnapshot(joiner); } catch { /* 忽略 */ }
            try { syncTietieLeash(); } catch { /* 房间未就绪 */ }
        }, 300);
        return ret;
    });
}
