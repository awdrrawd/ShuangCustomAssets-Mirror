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
import { TIETIE_MSG_GROUP, TIETIE_MSG_SYNC } from "./constants.js";
import { parseSnapshot, findMember } from "./snapshot.mjs";
import {
    readOwnSnapshot, writeOwnSnapshot, broadcastSnapshot, requestGroupSync, ownItem
} from "./group.js";

function isNewer(a, b) {
    if (!b) return true;
    return a.v > b.v || (a.v === b.v && a.by > b.by);
}

/** 收到别人的快照：只关心「把我包含进去的最新一份」 */
function onSnapshotMessage(data) {
    const sender = Number(data?.Sender);
    const me = Number(Player?.MemberNumber);
    if (!Number.isInteger(sender) || !me || sender === me) return;
    const payload = Array.isArray(data?.Dictionary) ? data.Dictionary[0] : null;
    const snap = parseSnapshot(payload);
    if (!snap || !findMember(snap, me)) return;
    const mine = readOwnSnapshot(ownItem());
    // 一个道具只能属于一个组：已有别的组时不接受外来快照
    if (mine && mine.gid !== snap.gid) return;
    if (!isNewer(snap, mine)) return;
    // 采纳：写回自己那份，让渲染/UI/持久化都用同一份数据
    writeOwnSnapshot(ownItem(), snap);
    Logger.info(`[Tietie] 采纳 #${sender} 的组快照 v${snap.v}`);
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

export function setupTietieNet(hooks) {
    hooks.hookFunction("ChatRoomMessage", 0, (args, next) => {
        const data = args[0];
        try {
            if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_GROUP) onSnapshotMessage(data);
            else if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_SYNC) onSyncMessage(data);
        } catch (e) { Logger.warn("[Tietie] 处理即时消息失败:", e); }
        return next(args);
    });

    // 进房/重连后向同组询问一次最新快照（延迟一点，等 ChatRoomCharacter 就绪）
    hooks.hookFunction("ChatRoomSync", 10, (args, next) => {
        const ret = next(args);
        setTimeout(() => { try { requestGroupSync(); } catch (e) { Logger.warn("[Tietie] 同步请求失败:", e); } }, 800);
        return ret;
    });

    // 新成员进房：把自己这份直接定向发过去
    hooks.hookFunction("ChatRoomSyncMemberJoin", 10, (args, next) => {
        const ret = next(args);
        const joiner = args?.[0]?.SourceMemberNumber;
        if (Number.isInteger(joiner)) setTimeout(() => { try { broadcastSnapshot(joiner); } catch { /* 忽略 */ } }, 300);
        return ret;
    });
}
