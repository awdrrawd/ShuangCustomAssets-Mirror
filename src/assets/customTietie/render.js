/**
 * 《自定义贴贴》渲染（P2）
 *
 * 三件事：
 *  1. ChatRoomUpdateDisplay：组员连续成块，块内按 order 排；新成员追加在块尾
 *  2. DrawCharacter（房间绘制循环内）：按「组锚点 + 成员帧参数」改写 X/Y/Zoom
 *  3. ChatRoomCharacterViewDraw：当前页已有组员时，按组序补画另一页缺员（不带名字）
 *  4. DrawImageEx：成员开了 mirror/invert 时翻转角色贴图
 *
 * 锚点取组内当前页成员当帧的自然绘制坐标；成员可能在本帧更晚才画到，所以锚点
 * 跨帧缓存（400ms 过期），避免每帧抖动。跨页补画复用同一个锚点。
 */
import { Logger } from "../../lib/utils.js";
import { findMember } from "./snapshot.mjs";
import {
    frameOf, frameCenterX, groupAnchorFromSlots, memberQuad, rotationHandle,
    geometryQuad, geometryHandle
} from "./layout.mjs";
import {
    scanRoomGroups, leaderOf, characterInGroup, readOwnSnapshot,
    snapshotOfCharacter, isTietieRoomGraceActive
} from "./group.js";
import { collectMembers } from "./membership.mjs";
import { TIETIE_ASSET_NAME } from "./constants.js";
import {
    resolveVisualTarget, nativeSlotAt, shouldRedirectClick, screenToSource, bodyLocalClick,
    bodyAwayFromSlot, bodyTransformNode
} from "./roomPick.mjs";
import { composeHalo } from "./halo.js";
import { getSettings, getHaloStyle } from "../../lib/settingsStorage.js";
import { readPixel } from "../../lib/canvasPixel.mjs";

/** gid -> {anchor, shiftX}：本帧组锚点与整组居中偏移，供跨页补画复用 */
const frameTransformByGid = new Map();
/** 当前 ChatRoomCharacterViewLoopCharacters 回调的格子参数（绘制顺序、真实槽位） */
let currentLoopSlot = null;
/** gid -> {before, after, firstId, lastId}：本页缺员在原生组员之前/之后补画 */
let crossPagePlans = new Map();
/** 补画缺失组员时暂时压掉名字，且不让 applyFrame 再改写补画坐标 */
let suppressRoomNames = false;
/** 只有真正处于 ChatRoomCharacterViewDraw 时才处理房间组员的位置/补画 */
let inRoomCharacterViewDraw = false;
/** 本帧实际 DrawImageEx 身体目标矩形，选框用它而不是 500×1000 的原始帧 */
const bodyGeometries = new Map();
/** 本帧房间格子（BC 原生点击范围，含缩放），ChatRoomCharacterViewLoopCharacters 回调里记录 */
let roomSlots = [];
/** 本帧格子按角色 id 索引，避免每次 DrawImageEx 线性 find */
let slotById = new Map();
/** 本帧角色画布 -> 角色，避免每个 MainCanvas DrawImageEx 线性扫 roomCharacters */
let canvasCharMap = new Map();
/** 本帧所有房间人物实际画出的身体（绘制顺序），点选与光圈描边共用：{id, source, geometry, mirror, invert, displaced} */
let roomBodies = [];
/** 本帧模型：{groups: Map<gid,{leaderId}>, byMember: Map<id,{gid,member,leaderId}>} */
let frameModel = null;
let roomCharacters = [];
/** 外观预览期间的临时模型：id -> {gid, member, leaderId} */
let previewNodes = null;
let previewCharacters = null;
/** 预览是否接管「当前外观角色」的绘制（避免原生小人 + 组预览叠在一起） */
let previewActive = false;
let previewDrawLock = false;
/** 拖动/缩放期间冻结整组居中偏移，避免拖一个成员时整组反向补偿 */
let previewShiftLock = null;
/** 预览中的成员 id：外观界面里这些角色的其他绘制来源统一压掉，避免重影 */
let previewIds = new Set();
let previewNames = new Set();
let wardrobeHidden = false;
/** 房间绘制时暂存的原生角色名（用于把它钉回槽位而不是跟着贴贴位移） */
let nameCapture = null;
/** 整帧绘制完再统一补名字，避免第一排名字被第二排背景/家具盖住 */
let nameQueue = null;
let nameQueueActive = false;

/** 衣柜屏幕的角色预览画在独立 DOM canvas 上，直接隐藏这些 canvas，避免和主画布预览叠加 */
function syncWardrobePreviewVisibility() {
    if (typeof document === "undefined") return;
    const want = previewActive
        && typeof DialogFocusItem !== "undefined"
        && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME;
    if (want === wardrobeHidden) return;
    wardrobeHidden = want;
    const ids = ["wardrobe-main-canvas", "wardrobe-side-canvas", "wardrobe-slot-grid"];
    for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        el.style.visibility = want ? "hidden" : "";
        el.style.pointerEvents = want ? "none" : "";
    }
    // 格子里的按钮/空位/加载位等也要关掉命中区域；visibility 隐藏后部分浏览器仍可能
    // 让父级/兄弟节点吃到点击，直接 pointer-events:none 更稳。
    for (const el of document.querySelectorAll('[id^="wardrobe-slot-"]')) {
        el.style.visibility = want ? "hidden" : "";
        el.style.pointerEvents = want ? "none" : "";
    }
    if (!want && typeof WardrobeInvalidateCanvasCache === "function") {
        try { WardrobeInvalidateCanvasCache(); } catch { /* ignore */ }
    }
}

function sameOrder(a, b) {
    return a.order - b.order || a.id - b.id;
}

function buildFrameModel() {
    const groups = new Map();
    const byMember = new Map();
    // 进房/掉线重连后外观分批到达：道具里的快照可能还没落地，宽限期内按房间最新快照补位，
    // 否则该成员会留在原生槽位，整组看起来「分开了」
    const grace = isTietieRoomGraceActive();
    // 每个角色只查一次 Appearance / 快照，供成员收集与组扫描共用
    const entries = roomCharacters.map(C => ({ C, snap: snapshotOfCharacter(C) }));
    const characters = entries.map(({ C, snap }) => ({
        id: Number(C.MemberNumber),
        gid: snap?.gid ?? null,
    }));
    for (const { snap } of scanRoomGroups(entries)) {
        const nodes = collectMembers({ snap, characters, grace });
        if (nodes.length < 2) continue;
        const present = new Set(nodes.map(m => m.id));
        const leaderId = leaderOf(snap, present);
        groups.set(snap.gid, { leaderId, members: nodes });
        for (const member of nodes) byMember.set(member.id, { gid: snap.gid, member, leaderId });
    }
    return { groups, byMember };
}

/**
 * 组块重排：组员必须连续。块从组内 order 最小成员（组配置里的第一个）当前的位置
 * 开始，块内按 order（再按 id）排序；新成员的 order 是 max+1，所以自然落在块尾，
 * 不会把整块拖到自己的旧位置。组块不再尝试对齐页/排。
 */
function reorder(list, model) {
    let out = [...list];
    for (const gid of [...model.groups.keys()].sort()) {
        const block = out.filter(c => model.byMember.get(Number(c.MemberNumber))?.gid === gid);
        if (block.length < 2) continue;
        block.sort((a, b) => sameOrder(
            model.byMember.get(Number(a.MemberNumber)).member,
            model.byMember.get(Number(b.MemberNumber)).member
        ));
        const anchorIdx = out.indexOf(block[0]);
        if (anchorIdx < 0) continue;
        const rest = out.filter(c => !block.includes(c));
        // 锚点前面可能还有同组但 order 更晚的成员，插回 rest 时要扣掉
        const insertAt = out.slice(0, anchorIdx).filter(c => !block.includes(c)).length;
        out = [...rest.slice(0, insertAt), ...block, ...rest.slice(insertAt)];
    }
    return out;
}

/** 正在被 DrawCharacter 绘制的角色（用来认出蒙黑时借用的共用 TempCanvas 属于谁） */
let drawingCharacter = null;

/** 每帧重建一次画布/角色映射；Canvas 可能在首次绘制时才由 CharacterLoadCanvas 创建 */
function rebuildRoomLookups() {
    canvasCharMap.clear();
    for (const C of roomCharacters) {
        if (C.Canvas) canvasCharMap.set(C.Canvas, C);
        if (C.CanvasBlink) canvasCharMap.set(C.CanvasBlink, C);
    }
}

/** 这张画布是哪个房间角色的身体；TempCanvas 靠当前 DrawCharacter 的角色认 */
function roomCharacterOfBody(source) {
    const temp = typeof TempCanvas !== "undefined" ? TempCanvas?.canvas : null;
    if (drawingCharacter && (source === temp
        || drawingCharacter.Canvas === source || drawingCharacter.CanvasBlink === source)) {
        return drawingCharacter;
    }
    const cached = canvasCharMap.get(source);
    if (cached) return cached;
    const found = roomCharacters.find(C => C.Canvas === source || C.CanvasBlink === source) ?? null;
    if (found) canvasCharMap.set(source, found);
    return found;
}

/** 判断 source 是否是预览成员的画布：不管哪个 mod 调用 DrawCharacter，身体都用这张画布 */
function isPreviewCharacterCanvas(source) {
    const mapped = canvasCharMap.get(source);
    if (mapped && previewIds.has(Number(mapped.MemberNumber))) return true;
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    for (const C of list) {
        if (!previewIds.has(Number(C.MemberNumber))) continue;
        if (C.Canvas === source || C.CanvasBlink === source) return true;
    }
    const selected = typeof CharacterAppearanceSelection !== "undefined" ? CharacterAppearanceSelection : null;
    if (selected && previewIds.has(Number(selected.MemberNumber))
        && (selected.Canvas === source || selected.CanvasBlink === source)) return true;
    return false;
}

function nodeOfCanvas(source) {
    if (previewNodes) {
        for (const C of previewCharacters ?? roomCharacters) {
            if (C.Canvas !== source && C.CanvasBlink !== source) continue;
            return bodyTransformNode(Number(C.MemberNumber), { previewNodes, frameModel, inRoomDraw: inRoomCharacterViewDraw });
        }
        return null;
    }
    let C = canvasCharMap.get(source);
    if (!C) {
        C = roomCharacters.find(c => c.Canvas === source || c.CanvasBlink === source);
        if (C) canvasCharMap.set(source, C);
    }
    return C ? bodyTransformNode(Number(C.MemberNumber), { previewNodes, frameModel, inRoomDraw: inRoomCharacterViewDraw }) : null;
}

/**
 * 本帧组锚点：只取当前页可见组员在本页格子里的位置（首排均值）。
 * 旧实现按 DrawCharacter 调用顺序把自然坐标写进 400ms 缓存，首帧/换页时
 * 缓存为空（或混入上一页坐标），第一个被画到的组员会先落在自己的原生槽位，
 * 下一帧众成员坐标补齐后整组再跳走；跨页补画递归进 DrawCharacter 时还会把
 * 已经变换后的坐标当成自然坐标写回去，造成持续偏移/闪烁。
 */
function computeGroupAnchor(node, group, C) {
    const slot = currentLoopSlot;
    if (!slot || !Array.isArray(ChatRoomCharacterDrawlist)) return null;
    if (Number(ChatRoomCharacterDrawlist[slot.idx]?.MemberNumber) !== Number(C?.MemberNumber)) {
        return null;
    }
    const memberIds = new Set(group.members.map(m => Number(m.id)));
    const indices = [];
    for (let i = 0; i < ChatRoomCharacterDrawlist.length; i++) {
        if (memberIds.has(Number(ChatRoomCharacterDrawlist[i]?.MemberNumber))) indices.push(i);
    }
    if (!indices.length || indices[0] !== slot.idx) return null;
    const perRow = typeof ChatRoomCharacterViewCharactersPerRow === "number"
        ? ChatRoomCharacterViewCharactersPerRow
        : 5;
    return groupAnchorFromSlots(slot, indices, perRow);
}

function applyFrame(C, args) {
    const node = frameModel?.byMember.get(Number(C?.MemberNumber));
    const group = frameModel?.groups.get(node?.gid);
    if (!node || !group) return;

    let transform = frameTransformByGid.get(node.gid);
    if (!transform) {
        const anchor = computeGroupAnchor(node, group, C);
        if (!anchor) return;
        // 上排决定锚点，整组按所有可见组员的身体中心居中
        const frames = group.members.map(member => frameOf(anchor, member));
        const centerX = frames.reduce((s, f) => s + frameCenterX(f), 0) / frames.length;
        transform = { anchor, shiftX: anchor.X - centerX };
        frameTransformByGid.set(node.gid, transform);
    }

    const frame = frameOf(transform.anchor, node.member);
    args[1] = frame.X + transform.shiftX;
    args[2] = frame.Y;
    args[3] = frame.Zoom;
}

/**
 * 本页缺员计划：只有当前页已有组员时才补画。组块连续，所以缺员要么全在
 * 可见组员之前（当前页是后 10 人），要么全在之后（当前页是前 10 人）。
 */
function buildCrossPagePlans() {
    crossPagePlans = new Map();
    if (!frameModel?.groups.size || !Array.isArray(ChatRoomCharacterDrawlist)) return;
    // /focus、角色详情/物品详情或单人渲染有意的过滤不该被补画绕过
    if (typeof ChatRoomPlayerIsInDrawFocus === "function" && ChatRoomPlayerIsInDrawFocus()) return;
    if (typeof CurrentCharacter !== "undefined" && CurrentCharacter) return;
    if (typeof DialogFocusItem !== "undefined" && DialogFocusItem) return;
    // 只有真正超过 10 人的双页房间才存在跨页。当前页人数可能因过滤少于 10，
    // 不能因此跳过；详情/对话已由 CurrentCharacter / DialogFocusItem 挡掉。
    const total = typeof ChatRoomCharacterViewCharacterCountTotal === "number"
        ? ChatRoomCharacterViewCharacterCountTotal
        : 0;
    if (total <= 10) return;
    const visible = new Set(ChatRoomCharacterDrawlist.map(C => Number(C.MemberNumber)));
    for (const [gid, group] of frameModel.groups) {
        const visibleMembers = group.members.filter(m => visible.has(m.id)).sort(sameOrder);
        if (!visibleMembers.length) continue;
        const missing = group.members.filter(m => !visible.has(m.id)).sort(sameOrder);
        if (!missing.length) continue;
        const first = visibleMembers[0];
        const last = visibleMembers[visibleMembers.length - 1];
        const before = missing.filter(m => sameOrder(m, first) < 0);
        const after = missing.filter(m => sameOrder(m, last) > 0);
        if (!before.length && !after.length) continue;
        crossPagePlans.set(gid, { before, after, firstId: first.id, lastId: last.id });
    }
}

/** 按组锚点补画缺失成员；不画名字，也不让 applyFrame 再次改写坐标 */
function drawCrossPageMembers(gid, members) {
    if (!members?.length || typeof DrawCharacter !== "function") return;
    const transform = frameTransformByGid.get(gid);
    if (!transform) return;
    const prevSuppress = suppressRoomNames;
    suppressRoomNames = true;
    try {
        for (const member of members) {
            const C = roomCharacters.find(c => Number(c.MemberNumber) === member.id);
            if (!C) continue;
            try {
                if (!C.Canvas && typeof CharacterLoadCanvas === "function") CharacterLoadCanvas(C);
                if (!C.Canvas) continue;
                const frame = frameOf(transform.anchor, member);
                DrawCharacter(C, frame.X + transform.shiftX, frame.Y, frame.Zoom);
            } catch (e) {
                Logger.warn("[Tietie] 跨页补画失败:", e);
            }
        }
    } finally {
        suppressRoomNames = prevSuppress;
    }
}

/**
 * R134 的 ChatRoomViews 在脚本加载时把 ChatRoomCharacterViewDraw 的原始函数
 * 存进对象属性；只 hook 全局函数不会影响 ChatRoomActiveView.Draw()。这里在
 * 每帧 UpdateDisplay（视图 Draw 之前）把对象属性重新指向 hook 后的全局函数。
 */
function bindCharacterViewDraw() {
    const views = globalThis.ChatRoomViews;
    const view = views?.Character;
    const draw = globalThis.ChatRoomCharacterViewDraw;
    if (!view || typeof draw !== "function") return;
    if (view.Draw !== draw) view.Draw = draw;
    const click = globalThis.ChatRoomCharacterViewClick;
    if (typeof click === "function" && view.Click !== click) view.Click = click;
    const active = globalThis.ChatRoomActiveView;
    if (active && active === view) {
        if (active.Draw !== draw) active.Draw = draw;
        if (typeof click === "function" && active.Click !== click) active.Click = click;
    }
}

const haloEnabled = () => getSettings().tietieHaloEnabled !== false;
const bodyClickEnabled = () => getSettings().tietieBodyClickEnabled !== false;
/** 高亮显示全局应用：不限于本插件的贴贴组，其他模组摆离原位的身体也纳入 */
const globalHighlightEnabled = () => getSettings().tietieGlobalHighlightEnabled === true;

let haloStyleCacheKey = null;
let haloStyleCacheValue = null;
/** 光圈样式只随四个设置字段变化，悬停时每帧复用规范化结果 */
function haloStyleCached() {
    const s = getSettings();
    const key = `${s.tietieHaloColor}\u0000${s.tietieHaloWidth}\u0000${s.tietieHaloBlur}\u0000${s.tietieHaloAlpha}`;
    if (key !== haloStyleCacheKey) {
        haloStyleCacheKey = key;
        haloStyleCacheValue = getHaloStyle();
    }
    return haloStyleCacheValue;
}

/** 滑鼠目前在房间角色视图内、且没有开着对话框（对话框期间不做任何房间点选） */
function roomPointerActive() {
    if (typeof CurrentScreen === "undefined" || CurrentScreen !== "ChatRoom") return false;
    if (typeof CurrentCharacter !== "undefined" && CurrentCharacter) return false;
    if (!Number.isFinite(MouseX) || !Number.isFinite(MouseY)) return false;
    const split = typeof ChatRoomMapViewSplitPosition === "number" ? ChatRoomMapViewSplitPosition : 2000;
    return MouseX >= 0 && MouseX <= split;
}

/** 该点此身体的像素是否不透明（和 AEE 同一门槛 alpha > 8）；读不到像素时当作不透明 */
function bodyAlphaAt(body, x, y) {
    const pos = screenToSource(body, x, y);
    if (!pos) return false;
    const px = readPixel(body.source.canvas, pos.px, pos.py);
    return px ? px[3] > 8 : true;
}

function resolveRoomTarget(x, y) {
    return resolveVisualTarget(x, y, roomSlots, roomBodies, bodyAlphaAt, slotById);
}

/**
 * 悬停目标缓存：游标没动时 100ms 内不重算（像素读取只在游标所在点读 1×1，但没必要每帧都读）。
 * 点击不走缓存，永远按当下状态重算。
 */
let hoverCache = { x: NaN, y: NaN, at: 0, hit: null, frame: -1 };
function hoveredRoomTarget() {
    if (!(frameModel?.groups.size || globalHighlightEnabled()) || !roomSlots.length || !roomPointerActive()) return null;
    const now = Date.now();
    if (hoverCache.x !== MouseX || hoverCache.y !== MouseY || now - hoverCache.at > 100) {
        hoverCache = { x: MouseX, y: MouseY, at: now, hit: resolveRoomTarget(MouseX, MouseY) };
    }
    return hoverCache.hit;
}

/** 合成结果的重算上限：角色画布可能在原地重绘（换装/姿势），几何不变时也要定期刷新 */
const HALO_CACHE_TTL_MS = 500;
let haloCanvas = null;
/** 当前描边目标的合成结果；输入不变时每帧只 blit 一次，不再重复 16 次整身叠加 */
let haloCache = null;

/** 影响描边结果的输入（几何、来源画布、画布尺寸、颜色/粗细），用于判断是否复用上一帧的合成 */
function haloMatches(entry, body, style) {
    const s = entry?.sig;
    if (!s) return false;
    const g = body.geometry;
    const src = body.source;
    return s.id === body.id && s.canvas === src.canvas
        && s.sx === src.x && s.sy === src.y && s.sw === src.w && s.sh === src.h
        && s.gx === g.x && s.gy === g.y && s.gw === g.w && s.gh === g.h
        && s.rotation === (g.rotation || 0)
        && s.mirror === !!body.mirror && s.invert === !!body.invert
        && s.width === style.width && s.color === style.color
        && s.viewW === (MainCanvasWidth ?? 2000) && s.viewH === (MainCanvasHeight ?? 1000);
}

function haloSignature(body, style) {
    const g = body.geometry;
    const src = body.source;
    return {
        id: body.id,
        canvas: src.canvas,
        sx: src.x, sy: src.y, sw: src.w, sh: src.h,
        gx: g.x, gy: g.y, gw: g.w, gh: g.h,
        rotation: g.rotation || 0,
        mirror: !!body.mirror, invert: !!body.invert,
        width: style.width, color: style.color,
        viewW: MainCanvasWidth ?? 2000, viewH: MainCanvasHeight ?? 1000,
    };
}

/** 高亮名字：先用光圈颜色铺一圈更宽的外轮廓，再把原色名字盖回最上层 */
function drawHighlightedName(item, style) {
    const glow = Math.max(2, Math.min(4, Number(style.width) || 1));
    const d = glow / 2;
    const offsets = [
        [-glow, 0], [glow, 0], [0, -glow], [0, glow],
        [-d, -d], [d, -d], [-d, d], [d, d],
    ];
    for (const [dx, dy] of offsets) DrawText(item.text, item.x + dx, item.y + dy, style.color, style.color);
    DrawText(item.text, item.x, item.y, item.color, "Black");
}

/**
 * 悬停光圈：沿着目标人物实际画出的轮廓描边（与 AEE 外框同一做法）。
 * 只标贴贴成员（body.displaced）：普通角色点击本来就走原生格子，光圈只会造成干扰。
 * 颜色/粗细影响合成结果；发光模糊与透明度只影响每帧绘制，改了不需要重合成。
 */
function drawRoomHalo() {
    if (!haloEnabled()) return;
    const hit = hoveredRoomTarget();
    if (!hit || typeof document === "undefined" || !hit.body.displaced) return;
    const style = haloStyleCached();
    haloCanvas ??= document.createElement("canvas");
    let entry = haloCache;
    if (!haloMatches(entry, hit.body, style) || Date.now() - entry.at > HALO_CACHE_TTL_MS) {
        const halo = composeHalo(haloCanvas, hit.body, style, {
            width: MainCanvasWidth ?? 2000,
            height: MainCanvasHeight ?? 1000,
        });
        entry = haloCache = halo
            ? { ...halo, sig: haloSignature(hit.body, style), at: Date.now() }
            : null;
    }
    if (!entry) return;
    const ctx = MainCanvas;
    ctx.save();
    ctx.globalAlpha = style.alpha;
    ctx.shadowColor = style.color;
    ctx.shadowBlur = style.blur;
    ctx.drawImage(entry.canvas, 0, 0, entry.bw, entry.bh, entry.bx, entry.by, entry.bw, entry.bh);
    ctx.restore();
}

/**
 * 安装渲染 hook（由 index.js 的 register 调用一次）
 * @param {any} hooks HookManager
 */
export function setupTietieRender(hooks) {
    hooks.hookFunction("ChatRoomUpdateDisplay", 10, (args, next) => {
        bindCharacterViewDraw();
        if (typeof ChatRoomCharacterViewIsActive !== "function" || !ChatRoomCharacterViewIsActive()) {
            return next(args);
        }
        roomCharacters = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
        frameTransformByGid.clear();
        bodyGeometries.clear();
        frameModel = buildFrameModel();
        if (!frameModel.groups.size) return next(args);

        const old = ChatRoomCharacter;
        let ret;
        try {
            ChatRoomCharacter = reorder(old, frameModel);
            ret = next(args);
        } finally {
            ChatRoomCharacter = old;
        }
        return ret;
    });

    hooks.progressiveHook("DrawCharacter", 1).inside("ChatRoomCharacterViewLoopCharacters")
        .inject((args) => {
            if (suppressRoomNames || !inRoomCharacterViewDraw) return;
            try {
                applyFrame(args[0], args);
                // 缺员在组内 order 更靠前：画在本页第一个组员之下
                const C = args[0];
                const node = frameModel?.byMember.get(Number(C?.MemberNumber));
                const plan = node ? crossPagePlans.get(node.gid) : null;
                if (plan && Number(C.MemberNumber) === plan.firstId && plan.before.length) {
                    drawCrossPageMembers(node.gid, plan.before);
                }
            } catch (e) { Logger.warn("[Tietie] 定位失败:", e); }
        });

    // 外观预览：接管当前选中角色的原生绘制。否则原生小人会留在 (660,90)，
    // 组预览再画一份，调整 dx 时会看到两个重叠/错位的自己。
    // 高优先级：必须比其他 mod 的 DrawCharacter 钩子先执行，否则它们会先把原生小人画出来
    hooks.hookFunction("DrawCharacter", 1001, (args, next) => {
        const prev = drawingCharacter;
        drawingCharacter = args[0];
        try { return next(args); } finally { drawingCharacter = prev; }
    });
    hooks.hookFunction("DrawCharacter", 1000, (args, next) => {
        // 外观/衣柜预览：压掉原生/其他 mod 对组员的重复绘制
        if (previewActive && !previewDrawLock
            && CurrentScreen === "Appearance"
            && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME) {
            if (typeof CharacterAppearanceSelection !== "undefined" && args[0] === CharacterAppearanceSelection) return;
            const id = Number(args[0]?.MemberNumber);
            if (Number.isInteger(id) && previewIds.has(id)) return;
        }

        // 房间：贴贴组员的 name 标签不能跟着 dx/dy/zoom 走。
        // 原生 DrawCharacter 会用改写后的坐标画名字；这里拦截名字文本，
        // 等角色画完后用「改写前的槽位坐标」补画。
        const C = args[0];
        const node = frameModel?.byMember.get(Number(C?.MemberNumber));
        if (!previewDrawLock && CurrentScreen === "ChatRoom" && inRoomCharacterViewDraw && node) {
            // 跨页补画：只走原生身体，DrawText 会统一丢掉补画中的文字
            if (suppressRoomNames) return next(args);

            const plan = crossPagePlans.get(node.gid);
            const memberId = Number(C.MemberNumber);
            const natural = { X: args[1], Y: args[2], Zoom: args[3] };
            const capture = { C, drawArgs: args, name: null };
            nameCapture = capture;
            let ret;
            try { ret = next(args); }
            finally { nameCapture = null; }
            if (capture.name) {
                const { text, color, offsetY } = capture.name;
                const draw = {
                    id: memberId,
                    text,
                    x: natural.X + 255 * natural.Zoom,
                    y: natural.Y + 980 * natural.Zoom + offsetY,
                    color,
                };
                if (nameQueueActive && nameQueue) nameQueue.push(draw);
                else DrawText(draw.text, draw.x, draw.y, draw.color, "Black");
            }
            if (plan && memberId === plan.lastId && plan.after.length) {
                drawCrossPageMembers(node.gid, plan.after);
            }
            return ret;
        }
        return next(args);
    });

    // 名字必须在整帧角色视图（含第二排背景/家具）画完之后再补，否则第一排名字会被盖住
    if (typeof globalThis.ChatRoomCharacterViewDraw === "function") {
        hooks.hookFunction("ChatRoomCharacterViewDraw", 1000, (args, next) => {
            const prevQueue = nameQueue;
            const prevActive = nameQueueActive;
            nameQueue = [];
            nameQueueActive = true;
            roomSlots = [];
            slotById = new Map();
            roomBodies = [];
            rebuildRoomLookups();
            let ret;
            const prevInRoomDraw = inRoomCharacterViewDraw;
            inRoomCharacterViewDraw = true;
            try {
                buildCrossPagePlans();
                ret = next(args);
            } finally {
                inRoomCharacterViewDraw = prevInRoomDraw;
                nameQueueActive = prevActive;
                const pending = nameQueue;
                nameQueue = prevQueue;
                // 悬停目标的名字保持原色，只把外部描边换成光圈颜色；最后绘制避免被其他名字盖住
                const hover = haloEnabled() ? hoveredRoomTarget() : null;
                const highlightStyle = hover?.body?.displaced ? haloStyleCached() : null;
                for (const item of pending) {
                    if (highlightStyle && item.id === hover.id) continue;
                    DrawText(item.text, item.x, item.y, item.color, "Black");
                }
                if (highlightStyle) {
                    for (const item of pending) {
                        if (item.id === hover.id) drawHighlightedName(item, highlightStyle);
                    }
                }
            }
            try { drawRoomHalo(); } catch (e) { Logger.warn("[Tietie] 悬停光圈失败:", e); }
            return ret;
        });
    }

    // 记录 BC 原生格子：包一层回调只做记录，不额外调用遍历（遍历本身会推进平滑动画状态）
    if (typeof globalThis.ChatRoomCharacterViewLoopCharacters === "function") {
        hooks.hookFunction("ChatRoomCharacterViewLoopCharacters", 1000, (args, next) => {
            const cb = args[0];
            if (!inRoomCharacterViewDraw || typeof cb !== "function") return next(args);
            args[0] = (idx, charX, charY, space, zoom) => {
                const id = Number(ChatRoomCharacterDrawlist?.[idx]?.MemberNumber);
                if (Number.isFinite(id)) {
                    const slot = { id, x: charX, y: charY, w: space, h: 1000 * zoom, zoom };
                    roomSlots.push(slot);
                    slotById.set(id, slot);
                }
                const prevSlot = currentLoopSlot;
                currentLoopSlot = { idx, charX, charY, space, zoom };
                try {
                    return cb(idx, charX, charY, space, zoom);
                } finally {
                    currentLoopSlot = prevSlot;
                }
            };
            return next(args);
        });
    }

    // 点击被位移的身体：转给 BC 原生的点角色流程。点在任何原生格子内时完全不介入。
    if (typeof globalThis.ChatRoomCharacterViewClick === "function") {
        hooks.hookFunction("ChatRoomCharacterViewClick", 1000, (args, next) => {
            if (!bodyClickEnabled()) return next(args);
            try {
                const scaGroups = !!frameModel?.groups.size;
                const hit = (scaGroups || globalHighlightEnabled()) && roomPointerActive()
                    ? resolveRoomTarget(MouseX, MouseY) : null;
                // 本插件组员始终可点；其他模组的身体只有开关开启时才接管（普通身体保留原有的视觉优先行为）
                if (hit && shouldRedirectClick(hit, nativeSlotAt(MouseX, MouseY, roomSlots, slotById))
                    && (hit.body.displaced || (!hit.body.offSlot && scaGroups))) {
                    if (typeof OnlineGameClick === "function" && OnlineGameClick()) return;
                    const C = ChatRoomCharacterDrawlist?.find(c => Number(c.MemberNumber) === hit.id);
                    if (C && typeof ChatRoomCharacterViewClickCharacter === "function") {
                        const local = bodyLocalClick(hit.body, MouseX, MouseY);
                        const { slot } = hit;
                        return ChatRoomCharacterViewClickCharacter(C, slot.x, slot.y, slot.zoom, local.x, local.y);
                    }
                }
            } catch (e) { Logger.warn("[Tietie] 身体点击转发失败:", e); }
            return next(args);
        });
    }

    // 角色交互对话框只重画 Player + 当前角色；ChatRoom 上一帧残留的
    // 补画组员会留在背景里。对话框绘制前重铺一次房间背景，把残留清掉。
    if (typeof globalThis.DialogDraw === "function") {
        hooks.hookFunction("DialogDraw", 1000, (args, next) => {
            if (CurrentScreen === "ChatRoom" && CurrentCharacter
                && typeof DrawGetBackgroundURL === "function"
                && typeof DrawRoomBackground === "function") {
                try {
                    const backgroundURL = DrawGetBackgroundURL(false);
                    if (backgroundURL) {
                        const opts = {
                            inverted: Player.GraphicsSettings.InvertRoom && Player.IsInverted(),
                            blur: Player.GetBlurLevel(),
                            darken: DrawGetDarkFactor(),
                            tints: Player.GetTints(),
                            sizeMode: ChatRoomData?.Custom?.SizeMode,
                        };
                        DrawRoomBackground(
                            backgroundURL,
                            RectMakeRect(0, 0, MainCanvasWidth, MainCanvasHeight),
                            opts
                        );
                    }
                } catch (e) {
                    Logger.warn("[Tietie] 对话框背景重绘失败:", e);
                }
            }
            return next(args);
        });
    }

    hooks.hookFunction("DrawImageEx", 1000, (args, next) => {
        const [source, destCanvas] = args;
        // 最终兜底：原生/其他 mod 不管怎么调 DrawCharacter、画到 MainCanvas 还是
        // 衣柜的 DOM canvas，角色身体最后都会落到 DrawImageEx(Canvas, dest, ...)。
        // 预览期间直接跳过组员画布，比只拦 DrawCharacter 更可靠；自己的预览用 previewDrawLock 放行。
        if (previewActive && !previewDrawLock
            && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME
            && (isPreviewCharacterCanvas(source)
                || (typeof TempCanvas !== "undefined" && source === TempCanvas?.canvas))) {
            return;
        }
        if (destCanvas !== MainCanvas) return next(args);
        // frameModel 是房间上一帧留下的：只有真的在画房间角色视图（或外观预览）才套用身体变换，
        // 否则对话框、资料页等画面里的角色会跟着被旋转/镜像。
        const inPreview = !!previewNodes;
        const inRoom = !inPreview && inRoomCharacterViewDraw && !!frameModel;
        if (!inPreview && !inRoom) return next(args);
        const hasGroups = !!frameModel?.groups?.size;
        // 没有贴贴组也没有全局高亮：房间视图里这个钩子什么都不做，避免每张 MainCanvas 图都扫角色/读设置
        if (inRoom && !hasGroups && !globalHighlightEnabled()) return next(args);
        const node = (inPreview || hasGroups) ? nodeOfCanvas(source) : null;
        // 房间绘制期间记录每个人实际画出的身体（含没被贴贴的人），点选才能按真实遮挡关系判断
        const roomChar = inRoom ? roomCharacterOfBody(source) : null;
        if (!node && !roomChar) return next(args);
        let opts = args[4];
        if (node && (node.member.mirror || node.member.invert)) {
            opts = { ...(opts ?? {}) };
            if (node.member.mirror) opts.Mirror = true;
            if (node.member.invert) opts.Invert = true;
            args[4] = opts;
        }

        const rotation = Number(node?.member.rotation) || 0;

        // 旋转中心固定为贴图框自身的几何中心（画出来的目标矩形正中间），而不是
        // "对齐点"（脚底/胸口，只用于多人贴贴堆叠位置，见 layout.mjs 的 frameOf）。
        // 框的中心天然不受 mirror/invert 影响（镶边翻转不会移动中点），所以这里
        // 不需要像旧版那样按 Mirror/Invert 做额外换算。
        const sourcePos = opts?.SourcePos;
        const sw = sourcePos?.[2] ?? (Number(source.width) || 500);
        const sh = sourcePos?.[3] ?? (Number(source.height) || 1000);
        const dw = Number.isFinite(opts?.Width) ? opts.Width : sw;
        const dh = Number.isFinite(opts?.Height) ? opts.Height : sh;
        const pivot = { x: args[2] + dw / 2, y: args[3] + dh / 2 };
        const geometry = {
            x: args[2], y: args[3], w: dw, h: dh,
            pivotX: pivot.x, pivotY: pivot.y, rotation,
        };
        if (node) bodyGeometries.set(Number(node.member.id), geometry);
        if (roomChar) {
            const bodyId = Number(roomChar.MemberNumber);
            const scaMember = !!node;
            // 其他模组（如 Echo 的贴贴）把身体摆离原生槽位时，只有开关打开才纳入高亮/点选
            const offSlot = scaMember ? false : bodyAwayFromSlot(geometry, slotById.get(bodyId) ?? roomSlots.find(s => s.id === bodyId));
            roomBodies.push({
                id: bodyId,
                // 蒙黑/染色时 BC 会借共用的 TempCanvas 画，内容随即被下一位覆盖；形状相同，改读角色自己的画布
                source: {
                    canvas: source === (typeof TempCanvas !== "undefined" ? TempCanvas?.canvas : null)
                        ? (roomChar.Canvas ?? source) : source,
                    x: sourcePos?.[0] ?? 0, y: sourcePos?.[1] ?? 0, w: sw, h: sh,
                },
                geometry,
                mirror: !!opts?.Mirror,
                invert: !!opts?.Invert,
                displaced: scaMember || (offSlot && globalHighlightEnabled()),
                offSlot,
            });
        }
        if (!node) return next(args);
        if (!rotation) return next(args);

        const ctx = MainCanvas;
        ctx.save();
        ctx.translate(pivot.x, pivot.y);
        ctx.rotate(rotation * Math.PI / 180);
        ctx.translate(-pivot.x, -pivot.y);
        try {
            return next(args);
        } finally {
            ctx.restore();
        }
    });

    // 预览里不需要原生的身体区域网格、性奋条和角色名下标签；它们不在角色 canvas 里，
    // DrawImageEx 拦不到，单独在绘制函数层跳过。
    for (const name of ["DrawArousalMeter", "DrawAssetGroupZone"]) {
        if (typeof globalThis[name] !== "function") continue;
        hooks.hookFunction(name, 1000, (args, next) => {
            if (previewActive && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME) return;
            return next(args);
        });
    }
    if (typeof globalThis.DrawText === "function") {
        hooks.hookFunction("DrawText", 1000, (args, next) => {
            // 跨页补画只画身体，名字/其他文字都不画
            if (suppressRoomNames) return;
            if (nameCapture?.C) {
                const nickname = typeof CharacterNickname === "function"
                    ? CharacterNickname(nameCapture.C)
                    : (nameCapture.C.Nickname || nameCapture.C.Name);
                if (nickname && String(args[0]) === nickname) {
                    const shifted = nameCapture.drawArgs;
                    nameCapture.name = {
                        text: String(args[0]),
                        color: args[3],
                        offsetY: args[2] - shifted[2] - 980 * shifted[3],
                    };
                    return;
                }
            }
            if (previewActive && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME
                && previewNames.has(String(args[0]))) return;
            return next(args);
        });
    }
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
        if (C && characterInGroup(C, snap.gid)) present.push({ member, C });
    }
    return present;
}

/**
 * 计算外观预览的整组布局（纯读本地快照）。
 * 返回的 frames 已经是「整组视觉中心对齐预览位置」后的最终坐标。
 */
function buildPreviewLayout(item) {
    const snap = readOwnSnapshot(item);
    const selected = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    if (!snap || !selected) return null;
    const present = collectPreviewMembers(snap, selected);
    const anchor = appearanceAnchor(selected);
    if (present.length < 2) return { snap, selected, present, anchor, anchorZoom: anchor.Zoom, frames: null };

    const ordered = [...present].sort((a, b) => a.member.order - b.member.order || a.member.id - b.member.id);
    const frames = new Map(ordered.map(p => [p.member.id, frameOf(anchor, p.member)]));
    const centerX = [...frames.values()].reduce((s, f) => s + f.X, 0) / frames.size;
    const shiftX = previewShiftLock ?? (anchor.X - centerX);
    const shifted = new Map([...frames].map(([id, f]) => [id, { X: f.X + shiftX, Y: f.Y, Zoom: f.Zoom }]));
    return { snap, selected, present, anchor, anchorZoom: anchor.Zoom, shiftX, frames: shifted, ordered };
}

/** 打开道具时先判断是否需要接管外观预览（组内至少 2 人在场且佩戴） */
function updatePreviewSets(layout) {
    const present = previewActive ? layout?.present ?? [] : [];
    previewIds = new Set(present.map(p => Number(p.C.MemberNumber)));
    previewNames = new Set(present.map(p => p.C.Nickname || p.C.Name).filter(Boolean));
}

export function refreshTietiePreviewActive(item) {
    const layout = buildPreviewLayout(item);
    previewActive = !!layout?.frames;
    updatePreviewSets(layout);
    syncWardrobePreviewVisibility();
    return previewActive;
}

export function setTietiePreviewActive(active) {
    previewActive = !!active;
    if (!previewActive) {
        previewShiftLock = null;
        previewIds = new Set();
        previewNames = new Set();
    }
    syncWardrobePreviewVisibility();
}

/** 拖动/缩放期间冻结居中偏移；传 null 恢复自动居中 */
export function setTietiePreviewShiftLock(shiftX) {
    previewShiftLock = typeof shiftX === "number" ? shiftX : null;
}

/** 供交互层取某个成员在预览里的最终坐标/包围盒 */
export function getTietiePreviewFrame(item, memberId) {
    const layout = buildPreviewLayout(item);
    const frame = layout?.frames?.get(memberId);
    const entry = layout?.present.find(p => p.member.id === memberId);
    if (!frame || !entry) return null;
    return {
        frame, member: entry.member, character: entry.C,
        geometry: bodyGeometries.get(memberId) ?? null,
        anchorZoom: layout.anchorZoom, count: layout.present.length, shiftX: layout.shiftX,
    };
}

/**
 * 选框范围：BC 的 DrawCharacter(C, X, Y, Zoom) 把 X/Y 当角色画布左上角，
 * 画布固定 500×1000。现在直接画旋转后的四边形，框和身体一起转。
 */
function drawSelectionBox(frame, member = null, geometry = null) {
    const quad = geometry ? geometryQuad(geometry) : memberQuad(frame, member);
    const ctx = MainCanvas;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(quad[0].x, quad[0].y);
    for (let i = 1; i < quad.length; i++) ctx.lineTo(quad[i].x, quad[i].y);
    ctx.closePath();
    ctx.fillStyle = "rgba(77, 208, 225, 0.06)";
    ctx.fill();
    ctx.strokeStyle = "#4DD0E1";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#4DD0E1";
    const s = 12;
    for (const p of quad) ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    // 选框上方的旋转手柄：跟着画布一起旋转
    const handle = geometry ? geometryHandle(geometry) : rotationHandle(frame, member);
    const topMid = {
        x: (quad[0].x + quad[1].x) / 2,
        y: (quad[0].y + quad[1].y) / 2,
    };
    ctx.strokeStyle = "#4DD0E1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topMid.x, topMid.y);
    ctx.lineTo(handle.x, handle.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(handle.x, handle.y, handle.r, 0, Math.PI * 2);
    ctx.fillStyle = "#4DD0E1";
    ctx.fill();
    ctx.strokeStyle = "#10222A";
    ctx.stroke();
    ctx.fillStyle = "#10222A";
    ctx.font = CommonGetFont(16);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("↻", handle.x, handle.y + 1);
    ctx.restore();
}

/**
 * 外观界面预览：接管当前角色，把整组按本地快照摆出来。
 * 只读本地 Property（编辑时每帧变化），不触发任何服务器同步。
 */
export function drawTietiePreview(item, focusId = 0) {
    bodyGeometries.clear();
    const layout = buildPreviewLayout(item);
    const wasActive = previewActive;
    previewActive = !!layout?.frames;
    updatePreviewSets(layout);
    syncWardrobePreviewVisibility();
    if (!previewActive) {
        // 刚有人摘道具/离场：本帧原生小人已被抑制，补画当前角色，避免闪空
        if (wasActive) {
            const C = layout?.present?.[0]?.C ?? layout?.selected;
            const anchor = layout?.anchor;
            if (C && anchor) {
                previewDrawLock = true;
                try { drawPreviewCharacter(C, anchor); }
                finally { previewDrawLock = false; }
            }
        }
        return;
    }

    const { snap, present, frames, ordered } = layout;
    const presentIds = new Set(present.map(p => p.member.id));
    const leaderId = leaderOf(snap, presentIds);
    previewNodes = new Map();
    previewCharacters = present.map(p => p.C);
    for (const { member, C } of present) {
        previewNodes.set(Number(C.MemberNumber), { gid: snap.gid, member, leaderId });
    }
    previewDrawLock = true;
    try {
        for (const p of ordered) drawPreviewCharacter(p.C, frames.get(p.member.id));
        if (focusId) {
            const focus = frames.get(focusId);
            const focusMember = present.find(p => p.member.id === focusId)?.member ?? null;
            if (focus) drawSelectionBox(focus, focusMember, bodyGeometries.get(focusId) ?? null);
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

/** 临时调试：输出房间锚点/补画计划/自然槽位，供控制台排查 */
export function debugTietieRoom() {
    const ids = (list) => Array.isArray(list)
        ? list.map(C => Number(C?.MemberNumber)).filter(Number.isFinite)
        : [];
    const memberInfo = (m) => ({
        id: m.id, order: m.order, dx: m.dx, dy: m.dy, zoom: m.zoom, px: m.px, py: m.py,
        rotation: m.rotation,
    });
    return {
        screen: typeof CurrentScreen === "undefined" ? null : CurrentScreen,
        activeCharacters: typeof ChatRoomActiveView !== "undefined"
            && typeof ChatRoomViews !== "undefined"
            && ChatRoomActiveView === ChatRoomViews?.Character,
        counts: {
            view: typeof ChatRoomCharacterViewCharacterCount === "number" ? ChatRoomCharacterViewCharacterCount : null,
            total: typeof ChatRoomCharacterViewCharacterCountTotal === "number" ? ChatRoomCharacterViewCharacterCountTotal : null,
            page: typeof ChatRoomCharacterViewOffset === "number" ? ChatRoomCharacterViewOffset : null,
        },
        drawlist: ids(ChatRoomCharacterDrawlist),
        room: ids(roomCharacters),
        drawLast: typeof DrawLastCharacters === "undefined" ? null : ids(DrawLastCharacters),
        currentCharacter: typeof CurrentCharacter === "undefined"
            ? null
            : Number(CurrentCharacter?.MemberNumber) || null,
        dialogFocusItem: typeof DialogFocusItem === "undefined"
            ? null
            : DialogFocusItem?.Asset?.Name ?? null,
        groups: frameModel?.groups
            ? [...frameModel.groups].map(([gid, group]) => ({
                gid,
                leaderId: group.leaderId,
                members: group.members.map(memberInfo),
            }))
            : [],
        transforms: [...frameTransformByGid].map(([gid, t]) => ({
            gid, anchor: t.anchor, shiftX: t.shiftX,
        })),
        plans: [...crossPagePlans].map(([gid, p]) => ({
            gid,
            firstId: p.firstId,
            lastId: p.lastId,
            before: p.before.map(m => m.id),
            after: p.after.map(m => m.id),
        })),
    };
}
