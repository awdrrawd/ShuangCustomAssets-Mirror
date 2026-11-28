/**
 * 《自定义贴贴》渲染（P2）
 *
 * 三件事：
 *  1. ChatRoomUpdateDisplay：把组块按 order 排好并对齐页边界（不跨页）
 *  2. DrawCharacter（房间绘制循环内）：按「组长锚点 + 成员帧参数」改写 X/Y/Zoom
 *  3. DrawImageEx：成员开了 mirror/invert 时翻转角色贴图
 *
 * 锚点取组长当帧的自然绘制坐标；组长可能在本帧更晚才画到，所以锚点跨帧缓存
 * （400ms 过期），避免成员每帧抖动。
 */
import { Logger } from "../../lib/utils.js";
import { findMember } from "./snapshot.mjs";
import { frameOf } from "./layout.mjs";
import { scanRoomGroups, leaderOf, characterWearsTietie } from "./group.js";

const PAGE_SIZE = 10;
const ANCHOR_TTL_MS = 400;

/** gid -> {X, Y, Zoom, at}：组长自然绘制坐标缓存 */
const anchorByGid = new Map();
/** 本帧模型：{groups: Map<gid,{leaderId}>, byMember: Map<id,{gid,member,leaderId}>} */
let frameModel = null;
let roomCharacters = [];

function sameOrder(a, b) {
    return a.order - b.order || a.id - b.id;
}

function buildFrameModel() {
    const groups = new Map();
    const byMember = new Map();
    for (const { snap } of scanRoomGroups()) {
        const nodes = [];
        for (const C of roomCharacters) {
            // 快照里可能还留着已经摘掉道具的人：未佩戴就不能参与定位/重叠
            if (!characterWearsTietie(C)) continue;
            const id = Number(C.MemberNumber);
            const member = findMember(snap, id);
            if (member) nodes.push(member);
        }
        if (nodes.length < 2) continue;
        const present = new Set(nodes.map(m => m.id));
        const leaderId = leaderOf(snap, present);
        groups.set(snap.gid, { leaderId });
        for (const member of nodes) byMember.set(member.id, { gid: snap.gid, member, leaderId });
    }
    // 清理已消失组的锚点
    for (const gid of [...anchorByGid.keys()]) if (!groups.has(gid)) anchorByGid.delete(gid);
    return { groups, byMember };
}

/** 组块对齐页边界：块插到组长所在的页首，保证整组同页 */
function reorder(list, model) {
    let out = [...list];
    for (const gid of [...model.groups.keys()].sort()) {
        const { leaderId } = model.groups.get(gid);
        const block = out.filter(c => model.byMember.get(Number(c.MemberNumber))?.gid === gid);
        if (block.length < 2) continue;
        const rest = out.filter(c => !block.includes(c));
        const leaderIdx = out.findIndex(c => Number(c.MemberNumber) === leaderId);
        if (leaderIdx < 0) continue;
        const insertAt = Math.min(Math.floor(leaderIdx / PAGE_SIZE) * PAGE_SIZE, rest.length);
        block.sort((a, b) => sameOrder(
            model.byMember.get(Number(a.MemberNumber)).member,
            model.byMember.get(Number(b.MemberNumber)).member
        ));
        out = [...rest.slice(0, insertAt), ...block, ...rest.slice(insertAt)];
    }
    return out;
}

function nodeOfCanvas(source) {
    for (const C of roomCharacters) {
        if (C.Canvas !== source && C.CanvasBlink !== source) continue;
        return frameModel?.byMember.get(Number(C.MemberNumber)) ?? null;
    }
    return null;
}

function applyFrame(C, args) {
    const node = frameModel?.byMember.get(Number(C?.MemberNumber));
    if (!node) return;
    const id = Number(C.MemberNumber);
    if (id === node.leaderId) {
        // 先记录组长的自然坐标，再按它自己的帧参数摆放
        anchorByGid.set(node.gid, { X: args[1], Y: args[2], Zoom: args[3], at: Date.now() });
    }
    const anchor = anchorByGid.get(node.gid);
    if (!anchor || Date.now() - anchor.at > ANCHOR_TTL_MS) return;
    const frame = frameOf(anchor, node.member);
    args[1] = frame.X;
    args[2] = frame.Y;
    args[3] = frame.Zoom;
}

/**
 * 安装渲染 hook（由 index.js 的 register 调用一次）
 * @param {any} hooks HookManager
 */
export function setupTietieRender(hooks) {
    hooks.hookFunction("ChatRoomUpdateDisplay", 10, (args, next) => {
        if (typeof ChatRoomCharacterViewIsActive !== "function" || !ChatRoomCharacterViewIsActive()) {
            return next(args);
        }
        roomCharacters = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
        frameModel = buildFrameModel();
        if (!frameModel.groups.size) return next(args);

        const old = ChatRoomCharacter;
        ChatRoomCharacter = reorder(old, frameModel);
        try { return next(args); } finally { ChatRoomCharacter = old; }
    });

    hooks.progressiveHook("DrawCharacter", 1).inside("ChatRoomCharacterViewLoopCharacters")
        .inject((args) => {
            try { applyFrame(args[0], args); }
            catch (e) { Logger.warn("[Tietie] 定位失败:", e); }
        });

    hooks.hookFunction("DrawImageEx", 0, (args, next) => {
        const [source, destCanvas] = args;
        if (!frameModel || destCanvas !== MainCanvas) return next(args);
        const node = nodeOfCanvas(source);
        if (!node || (!node.member.mirror && !node.member.invert)) return next(args);
        const opts = { ...(args[4] ?? {}) };
        if (node.member.mirror) opts.Mirror = true;
        if (node.member.invert) opts.Invert = true;
        args[4] = opts;
        return next(args);
    });
}

/** 供调试/单测查看当前模型（不参与渲染） */
export function debugTietieModel() {
    return frameModel;
}
