/**
 * 《自定义贴贴》外观预览的鼠标交互：
 *  - 拖动选框：移动选中成员的 dx/dy
 *  - 拖动四角：缩放 zoom
 *  - 滚轮在选框上：缩放；在编辑面板 X/Y/缩放/顺序行上：微调
 *
 * 所有修改只写本地 Property（applyTietieMemberPatch），确认时统一提交。
 */
import { Logger } from "../../lib/utils.js";
import { getTietieEditState, applyTietieMemberPatch, handleTietieWheelRows } from "./dialog.js";
import { getTietiePreviewFrame, setTietiePreviewShiftLock } from "./render.js";
import {
    normalizeAngle, rotationCenterOf, rotationHandle, memberQuad, memberCenter, memberLocalPoint,
    geometryQuad, geometryLocalPoint, geometryCenter, geometryHandle
} from "./layout.mjs";
import { TIETIE_PANEL } from "./constants.js";

const HANDLE_HIT = 22;
const CLICK_SUPPRESS_MS = 350;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

let drag = null;
let suppressClickUntil = 0;
let cursorOwned = false;

function distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
}

function insideMember(info, x, y) {
    if (info.geometry) {
        const g = info.geometry;
        const point = geometryLocalPoint(g, x, y);
        return point.x >= g.x && point.x <= g.x + g.w
            && point.y >= g.y && point.y <= g.y + g.h;
    }
    const point = memberLocalPoint(info.frame, info.member, x, y);
    const w = 500 * info.frame.Zoom;
    const h = 1000 * info.frame.Zoom;
    return point.x >= info.frame.X && point.x <= info.frame.X + w
        && point.y >= info.frame.Y && point.y <= info.frame.Y + h;
}

function overPanel(x, y) {
    return x >= TIETIE_PANEL.x && x <= TIETIE_PANEL.x + TIETIE_PANEL.w
        && y >= TIETIE_PANEL.y && y <= TIETIE_PANEL.y + TIETIE_PANEL.h;
}

function cornerAt(info, x, y) {
    const quad = info.geometry ? geometryQuad(info.geometry) : memberQuad(info.frame, info.member);
    const names = ["nw", "ne", "se", "sw"];
    const idx = quad.findIndex(p => Math.abs(x - p.x) <= HANDLE_HIT && Math.abs(y - p.y) <= HANDLE_HIT);
    return idx >= 0 ? names[idx] : null;
}

function rotationAt(info, x, y) {
    const handle = info.geometry ? geometryHandle(info.geometry) : rotationHandle(info.frame, info.member);
    return distance(x, y, handle.x, handle.y) <= handle.r + 5;
}

function setCursor(value) {
    const canvas = MainCanvas?.canvas;
    if (!canvas) return;
    if (value) {
        canvas.style.cursor = value;
        cursorOwned = true;
    } else if (cursorOwned) {
        canvas.style.cursor = "";
        cursorOwned = false;
    }
}

/** 拖动结束后的一次点击不再触发面板/退出按钮 */
export function consumeTietieDragClick() {
    const active = Date.now() < suppressClickUntil;
    suppressClickUntil = 0;
    return active;
}

/** 关闭道具/退出时清理拖拽状态 */
export function cancelTietieInteraction() {
    drag = null;
    suppressClickUntil = 0;
    setTietiePreviewShiftLock(null);
    setCursor(null);
}

function editTarget() {
    const state = getTietieEditState();
    if (!state) return null;
    const info = getTietiePreviewFrame(state.item, state.selected);
    if (!info) return null;
    return { state, info };
}

function onDown() {
    if (drag || overPanel(MouseX, MouseY)) return;
    const target = editTarget();
    if (!target) return;
    const { state, info } = target;
    const rotate = rotationAt(info, MouseX, MouseY);
    const corner = rotate ? null : cornerAt(info, MouseX, MouseY);
    if (!rotate && !corner && !insideMember(info, MouseX, MouseY)) return;

    const member = info.member;
    // 旋转永远围绕画布自身中心，跟成员选的对齐点（脚底/胸口）无关，见 layout.mjs 的 rotationCenterOf
    const pivot = info.geometry
        ? { x: info.geometry.pivotX, y: info.geometry.pivotY }
        : rotationCenterOf(info.frame);
    const center = info.geometry ? geometryCenter(info.geometry) : memberCenter(info.frame);
    drag = {
        mode: rotate ? "rotate" : corner ? "scale" : "move",
        state,
        startX: MouseX,
        startY: MouseY,
        startDx: member.dx,
        startDy: member.dy,
        startZoom: member.zoom,
        startRotation: Number(member.rotation) || 0,
        pivotX: pivot.x,
        pivotY: pivot.y,
        startAngle: Math.atan2(MouseY - pivot.y, MouseX - pivot.x),
        anchorZoom: info.anchorZoom || 1,
        centerX: center.x,
        centerY: center.y,
        startDist: distance(MouseX, MouseY, center.x, center.y),
        moved: false,
    };
    // 拖动期间冻结整组居中偏移，成员才能 1:1 跟手
    setTietiePreviewShiftLock(info.shiftX);
    setCursor(rotate || !corner ? "grabbing" : "nwse-resize");
}

function onMove() {
    if (!drag) {
        updateCursor();
        return;
    }
    const dxPix = MouseX - drag.startX;
    const dyPix = MouseY - drag.startY;
    if (Math.abs(dxPix) > 2 || Math.abs(dyPix) > 2) drag.moved = true;
    if (!drag.moved) return;

    if (drag.mode === "rotate") {
        let delta = Math.atan2(MouseY - drag.pivotY, MouseX - drag.pivotX) - drag.startAngle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        applyTietieMemberPatch({
            rotation: normalizeAngle(drag.startRotation + delta * 180 / Math.PI),
        });
    } else if (drag.mode === "move") {
        const dx = Math.round(drag.startDx + dxPix / drag.anchorZoom);
        const dy = Math.round(drag.startDy + dyPix / drag.anchorZoom);
        applyTietieMemberPatch({ dx, dy });
    } else {
        const dist = distance(MouseX, MouseY, drag.centerX, drag.centerY);
        const ratio = drag.startDist > 0 ? dist / drag.startDist : 1;
        const zoom = Math.round(clamp(drag.startZoom * ratio, 0.1, 5) * 100) / 100;
        applyTietieMemberPatch({ zoom });
    }
}

function onUp() {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    setTietiePreviewShiftLock(null);
    setCursor(null);
    if (moved) suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
}

function onWheel(event) {
    const state = getTietieEditState();
    if (!state) return;
    const delta = Number(event?.deltaY) || 0;
    if (!delta) return;
    if (overPanel(MouseX, MouseY)) {
        handleTietieWheelRows(MouseX, MouseY, delta);
        return;
    }
    const info = getTietiePreviewFrame(state.item, state.selected);
    if (info && insideMember(info, MouseX, MouseY)) {
        const step = delta < 0 ? 1 : -1;
        const zoom = Math.round(clamp(info.member.zoom + step * 0.1, 0.1, 5) * 100) / 100;
        applyTietieMemberPatch({ zoom });
        return;
    }
    handleTietieWheelRows(MouseX, MouseY, delta);
}

function updateCursor() {
    if (overPanel(MouseX, MouseY)) {
        setCursor(null);
        return;
    }
    const target = editTarget();
    if (!target) {
        setCursor(null);
        return;
    }
    if (rotationAt(target.info, MouseX, MouseY)) setCursor("grab");
    else if (cornerAt(target.info, MouseX, MouseY)) setCursor("nwse-resize");
    else if (insideMember(target.info, MouseX, MouseY)) setCursor("move");
    else setCursor(null);
}

/**
 * 安装鼠标交互钩子（由 index.js 的 register 调用一次）
 * @param {any} hooks HookManager
 */
export function setupTietieInteraction(hooks) {
    const handlers = {
        CommonMouseDown: onDown,
        CommonMouseMove: onMove,
        CommonMouseUp: onUp,
        CommonMouseWheel: onWheel,
    };
    for (const [name, handler] of Object.entries(handlers)) {
        if (typeof globalThis[name] !== "function") continue;
        // 高优先级：先于其他 mod 的鼠标钩子处理贴贴交互，再交还给后续逻辑
        hooks.hookFunction(name, 1000, (args, next) => {
            try { handler(args[0]); }
            catch (e) { Logger.warn(`[Tietie] ${name} 交互失败:`, e); }
            return next(args);
        });
    }
}
