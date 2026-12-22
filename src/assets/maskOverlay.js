/**
 * 蒙版覆盖层：在角色预览上显示蒙版轮廓、独立变换手柄，并支持自定义多边形顶点编辑。
 * 通过渲染阶段捕获的当前图层几何与 DrawImageEx 矩阵把蒙版坐标映射到屏幕。
 */

import { state } from "./state.js";
import { imageMatrix, mapPoint, unmapPoint } from "./freeTransform.js";
import { getMaskImage } from "./textureReadiness.js";
import { getLiveTextureItem } from "./textureFocus.js";
import {
    MASK_SOURCE_CUSTOM, normalizeMaskPoints, mapMaskPoint,
    resolveMaskSources, MAX_MASK_SHAPE_DIM,
} from "@lib/textureMask.mjs";
import { traceAlphaContours } from "../lib/maskContour.mjs";
import {
    computeClientMaskLayout, prepareMaskTransformEdit, setMaskSources, setMaskSourceTransform,
    getMaskTransformFields, getSelectedMaskSource, applyMaskDrawOffset
} from "./maskTransform.js";

const HANDLES = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const VIEW_MAX_AGE_MS = 300;
const CLOSE_CLICK_CSS_PX = 14;
const OUTLINE_SAMPLE_SIDE = 768;
const SVG_NS = "http://www.w3.org/2000/svg";

let svg = null;
let outlinePath = null;
let bboxPolygon = null;
let rotateLine = null;
let rotateHandle = null;
let scaleHandles = [];
let verticesGroup = null;
let drawSurface = null;
let draftPath = null;
let draftPointsGroup = null;
let maskView = null;
let scopedCharacter = null;
let currentTarget = null;
let drag = null;
let drawing = false;
let draftPoints = [];
let draftHover = null;
let lastLayout = null;

const contourCache = new WeakMap();

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function numberOr(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

function overlayActive() {
    if (!state.maskEditing || state.currentEditTexture < 0 || state.actionSwitchMode === "select") return false;
    if (typeof CharacterGetCurrent !== "function" || !CharacterGetCurrent()) return false;
    if (typeof getLiveTextureItem !== "function") return false;
    const item = getLiveTextureItem();
    if (!item) return false;
    return !item.Property?.LockedBy || (typeof DialogCanUnlock === "function" && DialogCanUnlock(CharacterGetCurrent(), item));
}

function hasFreshView() {
    return overlayActive() && maskView && Date.now() - maskView.time <= VIEW_MAX_AGE_MS;
}

function freshGeometry() {
    const geometry = state.maskTextureGeometry;
    if (!geometry || geometry.layer !== state.currentEditTexture) return null;
    const live = getLiveTextureItem();
    if (live && geometry.item && geometry.item !== live) return null;
    return geometry;
}

/** 让预览中当前角色的绘制矩阵被记录，供覆盖层做屏幕↔角色坐标换算。 */
export function setupMaskOverlayHooks(hooks) {
    if (!hooks || typeof hooks.hookFunction !== "function") return;
    hooks.hookFunction("DrawCharacter", 0, (args, next) => {
        const previous = scopedCharacter;
        scopedCharacter = overlayActive() && args[0] === CharacterGetCurrent() && numberOr(args[1], 0) < 1000
            ? args[0] : null;
        try {
            return next(args);
        } finally {
            scopedCharacter = previous;
        }
    });
    hooks.hookFunction("DrawImageEx", 0, (args, next) => {
        const [source, canvas, x, y, options] = args;
        if (scopedCharacter && canvas === MainCanvas
            && (source === scopedCharacter.Canvas || source === scopedCharacter.CanvasBlink)) {
            maskView = { matrix: imageMatrix(source, x, y, options, canvas.getTransform()), time: Date.now() };
        }
        return next(args);
    });
    hooks.hookFunction("DrawProcess", 0, (args, next) => {
        const result = next(args);
        if (!overlayActive()) hideMaskOverlay(true);
        else if (!hasFreshView()) hideMaskOverlay(false);
        return result;
    });
    // 与 freeTransform 同步：GL 扩展画布（如 ECHO 的 atlas 偏移）与 Layering 平移
    // 会改变当前图层实际落点，覆盖层必须套用同一偏移，否则整块蒙版会横向/纵向错位。
    hooks.hookFunction("GLDraw2DCanvas", 0, (args, next) => {
        applyMaskDrawOffset(args?.[2], args?.[3], args?.[4], args?.[1]);
        return next(args);
    });
    if (typeof DrawCanvas === "function") {
        hooks.hookFunction("DrawCanvas", 0, (args, next) => {
            applyMaskDrawOffset(args?.[2], args?.[3], 0, args?.[0]);
            return next(args);
        });
    }
}

function createOverlay() {
    svg = document.createElementNS(SVG_NS, "svg");
    svg.id = "sca-mask-overlay";
    svg.style.cssText = "position:fixed;z-index:998;pointer-events:none;touch-action:none;user-select:none;overflow:hidden;display:none";
    svg.innerHTML =
        `<defs><clipPath id="sca-mask-overlay-clip"><rect /></clipPath></defs>` +
        `<g clip-path="url(#sca-mask-overlay-clip)">` +
        `<path data-role="outline" fill="none" stroke="#ffd54f" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="pointer-events:none;display:none"/>` +
        `<polygon data-handle="move" fill="rgba(255,213,79,.06)" stroke="#ffd54f" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" style="pointer-events:auto;cursor:move;display:none"/>` +
        `<line data-role="rotate-line" stroke="#ffd54f" stroke-width="2" vector-effect="non-scaling-stroke" style="pointer-events:none;display:none"/>` +
        `<circle data-handle="rotate" r="9" fill="#ffd54f" stroke="white" style="pointer-events:auto;cursor:grab;display:none"/>` +
        `<g data-role="scale-handles">` +
        HANDLES.map((_, index) =>
            `<rect data-handle="${index}" width="12" height="12" fill="#ffd54f" stroke="white" style="pointer-events:auto;cursor:crosshair;display:none"/>`).join("") +
        `</g>` +
        `<g data-role="vertices" style="pointer-events:none"></g>` +
        `<polyline data-role="draft-path" fill="none" stroke="#62d7ff" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="pointer-events:none;display:none"/>` +
        `<g data-role="draft-points" style="pointer-events:none"></g>` +
        `<rect data-handle="draw-surface" x="0" y="0" fill="rgba(98,215,255,.01)" style="pointer-events:none;display:none;cursor:crosshair"/>` +
        `</g>`;
    const clipRect = svg.querySelector("clipPath rect");
    clipRect.setAttribute("width", "0");
    clipRect.setAttribute("height", "0");
    outlinePath = svg.querySelector('[data-role="outline"]');
    bboxPolygon = svg.querySelector('polygon[data-handle="move"]');
    rotateLine = svg.querySelector('[data-role="rotate-line"]');
    rotateHandle = svg.querySelector('circle[data-handle="rotate"]');
    scaleHandles = Array.from(svg.querySelectorAll('[data-role="scale-handles"] rect[data-handle]'));
    verticesGroup = svg.querySelector('[data-role="vertices"]');
    draftPath = svg.querySelector('[data-role="draft-path"]');
    draftPointsGroup = svg.querySelector('[data-role="draft-points"]');
    drawSurface = svg.querySelector('[data-handle="draw-surface"]');

    svg.addEventListener("pointerdown", onPointerDown);
    svg.addEventListener("pointermove", onPointerMove);
    svg.addEventListener("pointerup", event => {
        onPointerMove(event);
        finishDrag(event);
        event.stopPropagation();
    });
    svg.addEventListener("pointercancel", finishDrag);
    svg.addEventListener("lostpointercapture", finishDrag);
    svg.addEventListener("click", onSvgClick);
    svg.addEventListener("dblclick", onSvgDoubleClick);
    svg.addEventListener("contextmenu", onContextMenu);
    for (const name of ["mousedown", "mouseup", "click", "touchstart", "touchend"]) {
        svg.addEventListener(name, event => event.stopPropagation());
    }
    window.addEventListener("blur", () => finishDrag(null));
    document.body.appendChild(svg);
}

function setDisplay(node, visible) {
    if (node) node.style.display = visible ? "" : "none";
}

export function hideMaskOverlay(resetInteraction = true) {
    finishDrag(null);
    if (svg) svg.style.display = "none";
    if (resetInteraction) {
        drawing = false;
        draftPoints = [];
        draftHover = null;
        currentTarget = null;
        lastLayout = null;
    }
}

function eventWorld(event, matrix = maskView?.matrix) {
    if (!matrix || typeof MainCanvas === "undefined" || !MainCanvas?.canvas) return null;
    const canvas = MainCanvas.canvas;
    const rect = canvas.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return null;
    return unmapPoint(matrix,
        (event.clientX - rect.left) * canvas.width / rect.width,
        (event.clientY - rect.top) * canvas.height / rect.height);
}

function svgPoint(matrix, point) {
    return mapPoint(matrix, point.x, point.y);
}

function screenDistance(matrix, a, b) {
    const p1 = svgPoint(matrix, a);
    const p2 = svgPoint(matrix, b);
    const rect = MainCanvas.canvas.getBoundingClientRect();
    const scaleX = rect.width / (MainCanvas.canvas.width || 1);
    const scaleY = rect.height / (MainCanvas.canvas.height || 1);
    return Math.hypot((p1.x - p2.x) * scaleX, (p1.y - p2.y) * scaleY);
}

function resetDraft() {
    draftHover = null;
}

export function isMaskShapeDrawing() {
    return drawing;
}

export function beginMaskShapeDraw() {
    if (!overlayActive()) return;
    drawing = true;
    draftPoints = [];
    draftHover = null;
}

export function cancelMaskShapeDraw() {
    drawing = false;
    draftPoints = [];
    draftHover = null;
}

function cleanDraftPoints(points) {
    const cleaned = [];
    for (const point of points) {
        const last = cleaned[cleaned.length - 1];
        if (last && Math.hypot(point.x - last.x, point.y - last.y) < 2) continue;
        cleaned.push({ x: point.x, y: point.y });
    }
    if (cleaned.length > 3) {
        const first = cleaned[0];
        const last = cleaned[cleaned.length - 1];
        if (Math.hypot(first.x - last.x, first.y - last.y) < 2) cleaned.pop();
    }
    return cleaned;
}

/**
 * 完成自定义多边形绘制：把预览上的世界点换算成局部顶点与蒙版偏移。
 * @returns {boolean} 是否成功生成（顶点不足 3 或预览几何丢失时返回 false）
 */
export function finishMaskShapeDraw() {
    if (!drawing) return false;
    const target = currentTarget;
    const geometry = freshGeometry();
    if (!target || !geometry) return false;
    const cleaned = cleanDraftPoints(draftPoints);
    if (cleaned.length < 3) return false;
    const minX = Math.min(...cleaned.map(point => point.x));
    const maxX = Math.max(...cleaned.map(point => point.x));
    const minY = Math.min(...cleaned.map(point => point.y));
    const maxY = Math.max(...cleaned.map(point => point.y));
    const width = Math.round(maxX - minX);
    const height = Math.round(maxY - minY);
    if (width < 2 || height < 2) return false;
    const points = cleaned.map(point => [
        clamp(Math.round(point.x - minX), 0, MAX_MASK_SHAPE_DIM),
        clamp(Math.round(point.y - minY), 0, MAX_MASK_SHAPE_DIM),
    ]);
    target.MaskFollowTexture = false;
    target.MaskPoints = points;
    target.MaskShapeWidth = clamp(width, 1, MAX_MASK_SHAPE_DIM);
    target.MaskShapeHeight = clamp(height, 1, MAX_MASK_SHAPE_DIM);
    setMaskSources(target, [...resolveMaskSources(target), MASK_SOURCE_CUSTOM]);
    setMaskSourceTransform(target, MASK_SOURCE_CUSTOM, {
        MaskOffsetX: clamp(Math.round(minX - geometry.anchorX), -10000, 10000),
        MaskOffsetY: clamp(Math.round(minY - geometry.anchorY), -10000, 10000),
        MaskScaleX: 100,
        MaskScaleY: 100,
        MaskScaleLocked: true,
        MaskRotation: 0,
        MaskMirrorH: false,
        MaskMirrorV: false,
    });
    state.maskEditSource = MASK_SOURCE_CUSTOM;
    state._fieldsDirty = true;
    drawing = false;
    draftPoints = [];
    draftHover = null;
    return true;
}

function maskInfoForTarget(target) {
    const character = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    return getMaskImage(target, undefined, character);
}

function snapshotTransform(target, source) {
    const fields = getMaskTransformFields(target, source);
    return {
        MaskOffsetX: numberOr(fields?.MaskOffsetX, 0),
        MaskOffsetY: numberOr(fields?.MaskOffsetY, 0),
        MaskScaleX: numberOr(fields?.MaskScaleX, 100),
        MaskScaleY: numberOr(fields?.MaskScaleY, 100),
        MaskScaleLocked: fields?.MaskScaleLocked !== false,
        MaskRotation: numberOr(fields?.MaskRotation, 0),
        MaskMirrorH: fields?.MaskMirrorH === true,
        MaskMirrorV: fields?.MaskMirrorV === true,
    };
}

function startDrag(event, mode, extra = {}) {
    if (!currentTarget || !maskView) return false;
    if (!prepareMaskTransformEdit(currentTarget)) return false;
    const maskInfo = maskInfoForTarget(currentTarget);
    const info = computeClientMaskLayout(currentTarget, maskInfo);
    if (!info || !info.layout) return false;
    const point = eventWorld(event);
    if (!point) return false;
    const source = info.selectedSource || getSelectedMaskSource(currentTarget);
    const initial = snapshotTransform(currentTarget, source);
    drag = {
        mode,
        pointerId: event.pointerId,
        matrix: maskView.matrix,
        start: point,
        target: currentTarget,
        source,
        item: getLiveTextureItem(),
        pose: state.actionEditing,
        initial,
        baseX: info.layout.centerX - initial.MaskOffsetX - info.layout.width / 2,
        baseY: info.layout.centerY - initial.MaskOffsetY - info.layout.height / 2,
        geometry: info.geometry,
        layout: info.layout,
        compositeInfo: info,
        sourceWidth: info.sourceWidth,
        sourceHeight: info.sourceHeight,
        ...extra,
    };
    state.maskTransformDragging = true;
    try { svg.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
    return true;
}

function startTransformDrag(event, handle) {
    if (handle === "move") return startDrag(event, "move");
    if (handle === "rotate") return startDrag(event, "rotate");
    const index = Number(handle);
    if (Number.isInteger(index) && index >= 0 && index < HANDLES.length) {
        return startDrag(event, "scale", { handleIndex: index });
    }
    return false;
}

function startVertexDrag(event, index) {
    if (!currentTarget || !maskView) return;
    if (getSelectedMaskSource(currentTarget) !== MASK_SOURCE_CUSTOM) return;
    if (!resolveMaskSources(currentTarget).includes(MASK_SOURCE_CUSTOM)) return;
    const points = normalizeMaskPoints(currentTarget.MaskPoints);
    if (index < 0 || index >= points.length) return;
    if (!startDrag(event, "vertex", { vertexIndex: index })) return;
}

function removeVertex(index) {
    if (!currentTarget) return;
    if (getSelectedMaskSource(currentTarget) !== MASK_SOURCE_CUSTOM) return;
    if (!resolveMaskSources(currentTarget).includes(MASK_SOURCE_CUSTOM)) return;
    const points = normalizeMaskPoints(currentTarget.MaskPoints);
    if (points.length <= 3 || index < 0 || index >= points.length) return;
    points.splice(index, 1);
    currentTarget.MaskPoints = points;
    state._fieldsDirty = true;
}

function moveVertex() {
    if (!drag || drag.mode !== "vertex") return;
    const { layout, sourceWidth, sourceHeight } = drag;
    const point = eventWorld({ clientX: lastPointerEvent.clientX, clientY: lastPointerEvent.clientY }, drag.matrix);
    if (!point) return;
    const dx = point.x - layout.centerX;
    const dy = point.y - layout.centerY;
    const rad = (layout.rotation || 0) * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let lx = dx * cos + dy * sin;
    let ly = -dx * sin + dy * cos;
    if (layout.mirrorH) lx = -lx;
    if (layout.mirrorV) ly = -ly;
    const scaleX = layout.width / Math.max(1, sourceWidth);
    const scaleY = layout.height / Math.max(1, sourceHeight);
    const px = clamp(Math.round(lx / scaleX + sourceWidth / 2), 0, Math.max(1, sourceWidth));
    const py = clamp(Math.round(ly / scaleY + sourceHeight / 2), 0, Math.max(1, sourceHeight));
    const points = normalizeMaskPoints(drag.target.MaskPoints);
    if (!points[drag.vertexIndex]) return;
    if (points[drag.vertexIndex][0] === px && points[drag.vertexIndex][1] === py) return;
    points[drag.vertexIndex] = [px, py];
    drag.target.MaskPoints = points;
    state._fieldsDirty = true;
}

let lastPointerEvent = { clientX: 0, clientY: 0 };

function updateTransformDrag() {
    if (!drag || drag.mode === "vertex") return;
    const point = eventWorld(lastPointerEvent, drag.matrix);
    if (!point) return;
    const target = drag.target;
    const initial = drag.initial;
    const layout = drag.layout;
    if (drag.mode === "move") {
        setMaskSourceTransform(target, drag.source, {
            MaskOffsetX: clamp(Math.round(initial.MaskOffsetX + point.x - drag.start.x), -10000, 10000),
            MaskOffsetY: clamp(Math.round(initial.MaskOffsetY + point.y - drag.start.y), -10000, 10000),
        });
        return;
    }
    if (drag.mode === "rotate") {
        const a0 = Math.atan2(drag.start.y - layout.centerY, drag.start.x - layout.centerX);
        const a1 = Math.atan2(point.y - layout.centerY, point.x - layout.centerX);
        const delta = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
        const degrees = initial.MaskRotation + delta * 180 / Math.PI;
        setMaskSourceTransform(target, drag.source, {
            MaskRotation: clamp(Math.round(((degrees + 180) % 360 + 360) % 360 - 180), -360, 360),
        });
        return;
    }
    if (drag.mode === "scale") {
        const [hx, hy] = HANDLES[drag.handleIndex] || [0, 0];
        if (!hx && !hy) return;
        const dx = point.x - drag.start.x;
        const dy = point.y - drag.start.y;
        const rad = (layout.rotation || 0) * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const ux = dx * cos + dy * sin;
        const uy = -dx * sin + dy * cos;
        const signX = hx ? (layout.mirrorH ? -1 : 1) * hx : 0;
        const signY = hy ? (layout.mirrorV ? -1 : 1) * hy : 0;
        let newWidth = Math.max(1, layout.width + (signX ? 2 * signX * ux : 0));
        let newHeight = Math.max(1, layout.height + (signY ? 2 * signY * uy : 0));
        if (initial.MaskScaleLocked !== false) {
            let factor = 1;
            if (hx && hy) {
                const denom = layout.width * layout.width + layout.height * layout.height || 1;
                factor = 1 + 2 * (signX * ux * layout.width + signY * uy * layout.height) / denom;
            } else if (hx) {
                factor = 1 + 2 * signX * ux / Math.max(1, layout.width);
            } else {
                factor = 1 + 2 * signY * uy / Math.max(1, layout.height);
            }
            const minFactor = Math.max(1 / Math.max(1, layout.width), 1 / Math.max(1, layout.height));
            factor = clamp(factor, minFactor, 20);
            newWidth = Math.max(1, layout.width * factor);
            newHeight = Math.max(1, layout.height * factor);
        }
        const scaleX = clamp(Math.round(newWidth * 100 / Math.max(1, drag.sourceWidth)), 0, 2000);
        const scaleY = clamp(Math.round(newHeight * 100 / Math.max(1, drag.sourceHeight)), 0, 2000);
        const renderedWidth = Math.round(drag.sourceWidth * scaleX / 100);
        const renderedHeight = Math.round(drag.sourceHeight * scaleY / 100);
        setMaskSourceTransform(target, drag.source, {
            MaskScaleX: scaleX,
            MaskScaleY: scaleY,
            MaskOffsetX: clamp(Math.round(layout.centerX - drag.baseX - renderedWidth / 2), -10000, 10000),
            MaskOffsetY: clamp(Math.round(layout.centerY - drag.baseY - renderedHeight / 2), -10000, 10000),
        });
    }
}

function onPointerDown(event) {
    if (!overlayActive()) return;
    lastPointerEvent = { clientX: event.clientX, clientY: event.clientY };
    const handle = event.target?.getAttribute?.("data-handle");
    const vertexRaw = event.target?.getAttribute?.("data-vertex");
    if (handle === "draw-surface") {
        // 不取消 pointerdown 默认行为，否则后续 click 可能不触发，无法添加顶点
        event.stopPropagation();
        return;
    }
    if (vertexRaw !== null && vertexRaw !== undefined) {
        const index = Number(vertexRaw);
        if (event.button === 2) {
            removeVertex(index);
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (event.button !== 0) return;
        startVertexDrag(event, index);
        event.preventDefault();
        event.stopPropagation();
        return;
    }
    if (handle === null || handle === undefined) return;
    if (event.button !== 0) return;
    if (startTransformDrag(event, handle)) {
        event.preventDefault();
        event.stopPropagation();
    }
}

function onPointerMove(event) {
    if (!overlayActive()) return;
    lastPointerEvent = { clientX: event.clientX, clientY: event.clientY };
    if (drag) {
        if (event.pointerId !== undefined && drag.pointerId !== undefined && event.pointerId !== drag.pointerId) return;
        if (!currentTarget || drag.target !== currentTarget || drag.item !== getLiveTextureItem() || drag.pose !== state.actionEditing) {
            finishDrag(event);
            return;
        }
        if (drag.mode === "vertex") moveVertex();
        else updateTransformDrag();
        event.preventDefault();
        event.stopPropagation();
        return;
    }
    if (drawing) {
        draftHover = eventWorld(event);
    }
}

function finishDrag(event) {
    const activeDrag = drag;
    drag = null;
    state.maskTransformDragging = false;
    if (activeDrag?.pointerId !== undefined && svg?.hasPointerCapture?.(activeDrag.pointerId)) {
        try { svg.releasePointerCapture(activeDrag.pointerId); } catch (_) { /* ignore */ }
    }
    if (event?.stopPropagation) event.stopPropagation();
}

function addDraftPointAtEvent(event) {
    if (!drawing || !maskView || !currentTarget) return;
    const world = eventWorld(event);
    if (!world) return;
    if (draftPoints.length >= 3) {
        const first = draftPoints[0];
        if (screenDistance(maskView.matrix, first, world) <= CLOSE_CLICK_CSS_PX) {
            finishMaskShapeDraw();
            return;
        }
    }
    draftPoints.push({ x: world.x, y: world.y });
    if (draftPoints.length > 256) draftPoints.shift();
    event.preventDefault();
    event.stopPropagation();
}

function onSvgClick(event) {
    if (!overlayActive()) return;
    const handle = event.target?.getAttribute?.("data-handle");
    if (handle !== "draw-surface" || !drawing) return;
    addDraftPointAtEvent(event);
}

function onSvgDoubleClick(event) {
    if (!overlayActive() || !drawing) return;
    event.preventDefault();
    event.stopPropagation();
    finishMaskShapeDraw();
}

function onContextMenu(event) {
    if (!overlayActive()) return;
    event.preventDefault();
    event.stopPropagation();
    if (drawing && draftPoints.length) {
        draftPoints.pop();
        draftHover = eventWorld(event);
    }
}

function getContoursForSource(sourceInfo) {
    const source = sourceInfo?.image;
    if (!source) return [];
    const width = numberOr(source.naturalWidth, source.width || 0) || sourceInfo.width;
    const height = numberOr(source.naturalHeight, source.height || 0) || sourceInfo.height;
    if (!(width > 0 && height > 0)) return [];
    const cached = contourCache.get(source);
    if (cached && cached.width === width && cached.height === height) return cached.loops;
    const scale = Math.min(1, OUTLINE_SAMPLE_SIDE / Math.max(width, height));
    const sw = Math.max(1, Math.round(width * scale));
    const sh = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let loops = [];
    if (ctx) {
        try {
            ctx.drawImage(source, 0, 0, sw, sh);
            const pixels = ctx.getImageData(0, 0, sw, sh).data;
            const alpha = new Uint8Array(sw * sh);
            for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4 + 3];
            loops = traceAlphaContours(alpha, sw, sh, { threshold: 8, epsilon: 0.9 })
                .map(loop => loop.map(([x, y]) => [x / sw, y / sh]));
        } catch (_) {
            loops = [];
        }
    }
    contourCache.set(source, { width, height, loops });
    return loops;
}

function appendLoopToPath(parts, layout, matrix, points, mapper) {
    if (!points || points.length < 3) return;
    for (let i = 0; i < points.length; i++) {
        const point = mapper(points[i]);
        const world = mapMaskPoint(layout, point.u, point.v);
        const mapped = mapPoint(matrix, world.x, world.y);
        parts.push(`${i === 0 ? "M" : "L"}${mapped.x.toFixed(1)} ${mapped.y.toFixed(1)}`);
    }
    parts.push("Z");
}

function buildOutlinePath(target, info, matrix) {
    const parts = [];
    const { items = [] } = info;
    for (const item of items) {
        const source = item.source || {};
        const layout = item.layout;
        if (!layout) continue;
        if (source.kind === MASK_SOURCE_CUSTOM) {
            const points = normalizeMaskPoints(target.MaskPoints);
            if (points.length >= 3) {
                appendLoopToPath(parts, layout, matrix, points, point => ({
                    u: point[0] / Math.max(1, item.width),
                    v: point[1] / Math.max(1, item.height),
                }));
            }
            continue;
        }
        const loops = getContoursForSource(source);
        for (const loop of loops) {
            appendLoopToPath(parts, layout, matrix, loop, point => ({
                u: point[0], v: point[1],
            }));
        }
    }
    return parts.join("");
}

function updateDraftOverlay(canvas) {
    if (!svg) return;
    const matrix = maskView?.matrix;
    if (!matrix) return;
    const points = draftPoints.map(point => {
        const mapped = mapPoint(matrix, point.x, point.y);
        return `${mapped.x.toFixed(1)},${mapped.y.toFixed(1)}`;
    });
    if (draftHover) {
        const hover = mapPoint(matrix, draftHover.x, draftHover.y);
        if (points.length) points.push(`${hover.x.toFixed(1)},${hover.y.toFixed(1)}`);
        else points.push(`${hover.x.toFixed(1)},${hover.y.toFixed(1)}`);
    }
    draftPath.setAttribute("points", points.join(" "));
    setDisplay(draftPath, true);
    const circles = draftPoints.map((point, index) => {
        const mapped = mapPoint(matrix, point.x, point.y);
        const radius = index === 0 ? 6 : 4;
        const fill = index === 0 ? "#ffd54f" : "#62d7ff";
        return `<circle cx="${mapped.x.toFixed(1)}" cy="${mapped.y.toFixed(1)}" r="${radius}" fill="${fill}" stroke="#0b1620" stroke-width="1.5"/>`;
    }).join("");
    draftPointsGroup.innerHTML = circles;
    drawSurface.setAttribute("width", String(canvas.width / 2));
    drawSurface.setAttribute("height", String(canvas.height));
    drawSurface.style.display = "";
    drawSurface.style.pointerEvents = "auto";
    draftPointsGroup.style.display = "";
}

function hideEditingElements() {
    setDisplay(outlinePath, false);
    setDisplay(bboxPolygon, false);
    setDisplay(rotateLine, false);
    setDisplay(rotateHandle, false);
    for (const handle of scaleHandles) setDisplay(handle, false);
    verticesGroup.innerHTML = "";
}

function hideDraftElements() {
    setDisplay(draftPath, false);
    draftPointsGroup.innerHTML = "";
    setDisplay(drawSurface, false);
    if (drawSurface) drawSurface.style.pointerEvents = "none";
}

function updateVertexHandles(info, matrix, target) {
    const customItem = (info.items || []).find(item => item.source?.kind === MASK_SOURCE_CUSTOM);
    if (!customItem || info.selectedSource !== MASK_SOURCE_CUSTOM || !customItem.layout) {
        verticesGroup.innerHTML = "";
        return;
    }
    const points = normalizeMaskPoints(target.MaskPoints);
    const circles = [];
    const sourceWidth = Math.max(1, customItem.width);
    const sourceHeight = Math.max(1, customItem.height);
    for (let i = 0; i < points.length; i++) {
        const world = mapMaskPoint(customItem.layout,
            points[i][0] / sourceWidth, points[i][1] / sourceHeight);
        const mapped = mapPoint(matrix, world.x, world.y);
        circles.push(`<circle data-vertex="${i}" cx="${mapped.x.toFixed(1)}" cy="${mapped.y.toFixed(1)}" r="7" fill="#62d7ff" stroke="#0b1620" stroke-width="2" style="pointer-events:auto;cursor:grab"/>`);
    }
    verticesGroup.innerHTML = circles.join("");
}

/**
 * 每帧刷新蒙版覆盖层（由蒙版子页绘制时调用）。
 * @param {object} target - 当前编辑目标（全局/动作配置）
 */
export function updateMaskOverlay(target) {
    currentTarget = target || null;
    if (!overlayActive()) {
        hideMaskOverlay(true);
        return;
    }
    const geometry = freshGeometry();
    if (!geometry || !hasFreshView()) {
        hideMaskOverlay(false);
        return;
    }
    const view = maskView;
    const matrix = view.matrix;
    const canvas = MainCanvas.canvas;
    const rect = canvas.getBoundingClientRect();
    if (!svg) createOverlay();
    Object.assign(svg.style, {
        display: "block",
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
    });
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("viewBox", `0 0 ${canvas.width} ${canvas.height}`);
    const clipRect = svg.querySelector("clipPath rect");
    clipRect.setAttribute("width", String(canvas.width / 2));
    clipRect.setAttribute("height", String(canvas.height));

    if (drawing) {
        hideEditingElements();
        updateDraftOverlay(canvas);
        lastLayout = null;
        return;
    }
    hideDraftElements();

    const maskInfo = maskInfoForTarget(target);
    const info = computeClientMaskLayout(target, maskInfo);
    if (!info || !info.layout || !maskInfo?.plan?.configured) {
        hideEditingElements();
        lastLayout = null;
        return;
    }
    const { layout } = info;
    lastLayout = info;

    const outlineD = buildOutlinePath(target, info, matrix);
    outlinePath.setAttribute("d", outlineD);
    setDisplay(outlinePath, Boolean(outlineD));

    const cornerNorm = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const corners = cornerNorm.map(([u, v]) => {
        const world = mapMaskPoint(layout, u, v);
        return mapPoint(matrix, world.x, world.y);
    });
    bboxPolygon.setAttribute("points", corners.map(point => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" "));
    setDisplay(bboxPolygon, true);

    for (let i = 0; i < HANDLES.length; i++) {
        const [hx, hy] = HANDLES[i];
        const u = hx < 0 ? 0 : hx > 0 ? 1 : 0.5;
        const v = hy < 0 ? 0 : hy > 0 ? 1 : 0.5;
        const world = mapMaskPoint(layout, u, v);
        const mapped = mapPoint(matrix, world.x, world.y);
        const node = scaleHandles[i];
        node.setAttribute("x", String(mapped.x - 6));
        node.setAttribute("y", String(mapped.y - 6));
        setDisplay(node, true);
    }

    const center = mapMaskPoint(layout, 0.5, 0.5);
    const centerSvg = mapPoint(matrix, center.x, center.y);
    const top = mapMaskPoint(layout, 0.5, 0);
    const topSvg = mapPoint(matrix, top.x, top.y);
    const dx = topSvg.x - centerSvg.x;
    const dy = topSvg.y - centerSvg.y;
    const distance = Math.hypot(dx, dy) || 1;
    const rotate = { x: topSvg.x + 32 * dx / distance, y: topSvg.y + 32 * dy / distance };
    rotateLine.setAttribute("x1", String(topSvg.x));
    rotateLine.setAttribute("y1", String(topSvg.y));
    rotateLine.setAttribute("x2", String(rotate.x));
    rotateLine.setAttribute("y2", String(rotate.y));
    rotateHandle.setAttribute("cx", String(rotate.x));
    rotateHandle.setAttribute("cy", String(rotate.y));
    setDisplay(rotateLine, true);
    setDisplay(rotateHandle, true);

    updateVertexHandles(info, matrix, target);
}
