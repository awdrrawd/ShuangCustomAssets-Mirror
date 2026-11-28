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
import { frameOf, blockInsertIndex } from "./layout.mjs";
import { scanRoomGroups, leaderOf, characterWearsTietie, readOwnSnapshot } from "./group.js";
import { TIETIE_ASSET_NAME } from "./constants.js";

const PAGE_SIZE = 10;
/** BC 房间每排固定 5 人 */
const ROW_SIZE = 5;
const ANCHOR_TTL_MS = 400;

/** gid -> Map<id, {X,Y,Zoom,at}>：成员自然槽位坐标缓存（用于算第一排中心） */
const naturalByGid = new Map();
/** 本帧模型：{groups: Map<gid,{leaderId}>, byMember: Map<id,{gid,member,leaderId}>} */
let frameModel = null;
let roomCharacters = [];
/** 外观预览期间的临时模型：id -> {gid, member, leaderId} */
let previewNodes = null;
let previewCharacters = null;
/** 预览是否接管「当前外观角色」的绘制（避免原生小人 + 组预览叠在一起） */
let previewActive = false;
let previewDrawLock = false;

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
        groups.set(snap.gid, { leaderId, members: nodes });
        for (const member of nodes) byMember.set(member.id, { gid: snap.gid, member, leaderId });
    }
    // 清理已消失组/已离场成员的自然槽位坐标
    for (const [gid, naturals] of naturalByGid) {
        const group = groups.get(gid);
        if (!group) { naturalByGid.delete(gid); continue; }
        const present = new Set(group.members.map(m => m.id));
        for (const id of naturals.keys()) if (!present.has(id)) naturals.delete(id);
    }
    return { groups, byMember };
}

/**
 * 组块对齐页边界：整组必须落在同一页，但不强制塞到页首。
 * 在组长原位置所在页内选离原位最近的槽位，避免“加入贴贴就被排到 1/2 号”。
 */
function reorder(list, model) {
    let out = [...list];
    for (const gid of [...model.groups.keys()].sort()) {
        const { leaderId } = model.groups.get(gid);
        const block = out.filter(c => model.byMember.get(Number(c.MemberNumber))?.gid === gid);
        if (block.length < 2) continue;
        const rest = out.filter(c => !block.includes(c));
        const leaderIdx = out.findIndex(c => Number(c.MemberNumber) === leaderId);
        if (leaderIdx < 0) continue;
        block.sort((a, b) => sameOrder(
            model.byMember.get(Number(a.MemberNumber)).member,
            model.byMember.get(Number(b.MemberNumber)).member
        ));
        const insertAt = blockInsertIndex(leaderIdx, block.length, rest.length, PAGE_SIZE, ROW_SIZE);
        out = [...rest.slice(0, insertAt), ...block, ...rest.slice(insertAt)];
    }
    return out;
}

function nodeOfCanvas(source) {
    const list = previewCharacters ?? roomCharacters;
    for (const C of list) {
        if (C.Canvas !== source && C.CanvasBlink !== source) continue;
        const id = Number(C.MemberNumber);
        return previewNodes?.get(id) ?? frameModel?.byMember.get(id) ?? null;
    }
    return null;
}

function applyFrame(C, args) {
    const node = frameModel?.byMember.get(Number(C?.MemberNumber));
    const group = frameModel?.groups.get(node?.gid);
    if (!node || !group) return;

    const now = Date.now();
    let naturals = naturalByGid.get(node.gid);
    if (!naturals) {
        naturals = new Map();
        naturalByGid.set(node.gid, naturals);
    }
    naturals.set(Number(C.MemberNumber), { X: args[1], Y: args[2], Zoom: args[3], at: now });

    const recent = [...naturals.values()].filter(p => now - p.at <= ANCHOR_TTL_MS);
    if (!recent.length) return;
    const anchor = {
        X: recent.reduce((s, p) => s + p.X, 0) / recent.length,
        Y: recent.reduce((s, p) => s + p.Y, 0) / recent.length,
        Zoom: recent.reduce((s, p) => s + p.Zoom, 0) / recent.length,
    };
    // 组内成员的视觉中心对齐「第一排中心」，不再以组长槽位为锚点
    const frames = group.members.map(member => frameOf(anchor, member));
    const centerX = frames.reduce((s, f) => s + f.X, 0) / frames.length;
    const shiftX = anchor.X - centerX;

    const frame = frameOf(anchor, node.member);
    args[1] = frame.X + shiftX;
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

    // 外观预览：接管当前选中角色的原生绘制。否则原生小人会留在 (660,90)，
    // 组预览再画一份，调整 dx 时会看到两个重叠/错位的自己。
    // 高优先级：必须比其他 mod 的 DrawCharacter 钩子先执行，否则它们会先把原生小人画出来
    hooks.hookFunction("DrawCharacter", 1000, (args, next) => {
        if (!previewActive || previewDrawLock) return next(args);
        if (typeof CurrentScreen === "undefined" || CurrentScreen !== "Appearance") return next(args);
        if (typeof DialogFocusItem === "undefined" || DialogFocusItem?.Asset?.Name !== TIETIE_ASSET_NAME) return next(args);
        if (typeof CharacterAppearanceSelection !== "undefined" && args[0] === CharacterAppearanceSelection) return;
        return next(args);
    });

    hooks.hookFunction("DrawImageEx", 0, (args, next) => {
        const [source, destCanvas] = args;
        if (destCanvas !== MainCanvas || (!frameModel && !previewNodes)) return next(args);
        const node = nodeOfCanvas(source);
        if (!node || (!node.member.mirror && !node.member.invert)) return next(args);
        const opts = { ...(args[4] ?? {}) };
        if (node.member.mirror) opts.Mirror = true;
        if (node.member.invert) opts.Invert = true;
        args[4] = opts;
        return next(args);
    });
}

function appearanceAnchor(selected) {
    // 与 BC AppearanceRun 的第二个 DrawCharacter 保持一致
    return selected.IsPlayer?.()
        ? { X: 660, Y: 90, Zoom: 0.95 }
        : { X: 660, Y: 0, Zoom: 1 };
}

function collectPreviewMembers(snap, selected) {
    const ownerId = Number(selected.MemberNumber);
    if (!findMember(snap, ownerId)) return [];
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    const present = [];
    for (const member of snap.members) {
        const C = member.id === ownerId ? selected : list.find(c => Number(c.MemberNumber) === member.id);
        if (C && characterWearsTietie(C)) present.push({ member, C });
    }
    return present;
}

/** 打开道具时先判断是否需要接管外观预览（组内至少 2 人在场且佩戴） */
export function refreshTietiePreviewActive(item) {
    const snap = readOwnSnapshot(item);
    const selected = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    previewActive = !!(snap && selected && collectPreviewMembers(snap, selected).length >= 2);
    return previewActive;
}

export function setTietiePreviewActive(active) {
    previewActive = !!active;
}

/**
 * 外观界面预览：接管当前角色，把整组按本地快照摆出来。
 * 只读本地 Property（编辑时每帧变化），不触发任何服务器同步。
 */
export function drawTietiePreview(item) {
    const snap = readOwnSnapshot(item);
    const selected = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    if (!snap || !selected) {
        previewActive = false;
        return;
    }
    const present = collectPreviewMembers(snap, selected);
    const wasActive = previewActive;
    previewActive = present.length >= 2;
    const anchor = appearanceAnchor(selected);
    if (!previewActive) {
        // 刚有人摘道具/离场：本帧原生小人已被抑制，补画当前角色，避免闪空
        if (wasActive) {
            const C = present[0]?.C ?? selected;
            previewDrawLock = true;
            try { drawPreviewCharacter(C, anchor); }
            finally { previewDrawLock = false; }
        }
        return;
    }

    const ownerId = Number(selected.MemberNumber);
    const presentIds = new Set(present.map(p => p.member.id));
    const leaderId = leaderOf(snap, presentIds);
    previewNodes = new Map();
    previewCharacters = present.map(p => p.C);
    for (const { member, C } of present) {
        previewNodes.set(Number(C.MemberNumber), { gid: snap.gid, member, leaderId });
    }
    previewDrawLock = true;
    try {
        const ordered = [...present].sort((a, b) => a.member.order - b.member.order || a.member.id - b.member.id);
        const self = ordered.find(p => p.member.id === ownerId);
        const frames = new Map(ordered.map(p => [p.member.id, frameOf(anchor, p.member)]));
        const centerX = [...frames.values()].reduce((s, f) => s + f.X, 0) / frames.size;
        const shiftX = anchor.X - centerX;
        // 整组视觉中心对齐预览位置，而不是以组长槽位为锚点
        for (const p of ordered) {
            if (p === self) continue;
            const f = frames.get(p.member.id);
            drawPreviewCharacter(p.C, { X: f.X + shiftX, Y: f.Y, Zoom: f.Zoom });
        }
        if (self) {
            const f = frames.get(self.member.id);
            drawPreviewCharacter(self.C, { X: f.X + shiftX, Y: f.Y, Zoom: f.Zoom });
        }
    } finally {
        previewDrawLock = false;
        previewNodes = null;
        previewCharacters = null;
    }
}

function drawPreviewCharacter(C, frame) {
    try {
        if (!C?.Canvas && typeof CharacterLoadCanvas === "function") CharacterLoadCanvas(C);
        if (C?.Canvas) DrawCharacter(C, frame.X, frame.Y, frame.Zoom);
    } catch (e) {
        Logger.warn("[Tietie] 预览绘制失败:", e);
    }
}

/** 供调试/单测查看当前模型（不参与渲染） */
export function debugTietieModel() {
    return frameModel;
}
