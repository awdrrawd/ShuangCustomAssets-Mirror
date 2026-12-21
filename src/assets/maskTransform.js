/**
 * 蒙版编辑辅助：捕获当前图层渲染几何、把旧「跟随贴图」蒙版无损切换成独立变换、
 * 初始化身体部位/自定义形状预设，供面板、覆盖层与输入框共用。
 */

import { state } from "./state.js";
import { getMaskImage } from "./textureReadiness.js";
import { getLiveTextureItem } from "./textureFocus.js";
import {
    computeMaskLayout, computeIndependentMaskFields, getBodyShapeInitialFields,
    normalizeMaskShape, normalizeMaskParts, normalizeMaskPoints, normalizeMaskShapeSize,
    MASK_GAME_VIEWPORT, MASK_SHAPE_BODY_PARTS, MASK_BODY_SHAPES,
} from "@lib/textureMask.mjs";

let activeMaskDraw = null;

function isMaskGeometryTarget(C, item, layer) {
    if (!state.maskEditing || state.actionSwitchMode || state.currentEditTexture !== layer) return false;
    if (typeof CharacterGetCurrent === "function" && C !== CharacterGetCurrent()) return false;
    const live = getLiveTextureItem();
    return !(live && item && live !== item);
}

/** 记录当前编辑图层最近一次正常绘制的几何（覆盖层拿 anchorX/Y 和贴图宽高）。 */
export function captureMaskGeometry(C, item, layer, geometry) {
    if (!geometry || !isMaskGeometryTarget(C, item, layer)) return;
    state.maskTextureGeometry = {
        ...geometry, item, layer, time: Date.now(), drawOffsetX: 0, drawOffsetY: 0
    };
}

/**
 * 在绘制当前编辑图层的 tempCanvas 时标记范围；GL 扩展画布（如 ECHO 的 atlas 偏移）
 * 或 Layering 的 TranslationX/Y 会在真正绘制时额外平移，覆盖层需要补同一偏移。
 */
export function withMaskDrawCapture(C, item, layer, canvas, drawX, drawY, draw) {
    const previous = activeMaskDraw;
    activeMaskDraw = isMaskGeometryTarget(C, item, layer)
        ? { canvas, drawX: Number(drawX) || 0, drawY: Number(drawY) || 0, item, layer, applied: false }
        : null;
    try {
        return draw();
    } finally {
        activeMaskDraw = previous;
    }
}

/** 把本次图层绘制的实际偏移写回蒙版几何（优先 GL atlas 偏移，其次 2D DrawCanvas 坐标）。 */
export function applyMaskDrawOffset(actualX, actualY, canvasOffset = 0, canvas = null) {
    const active = activeMaskDraw;
    if (!active || active.applied) return false;
    if (canvas && active.canvas && canvas !== active.canvas) return false;
    const dx = (Number(actualX) || 0) - active.drawX + (Number(canvasOffset) || 0);
    const dy = (Number(actualY) || 0) - active.drawY;
    active.applied = true;
    if (!dx && !dy) return false;
    const stored = state.maskTextureGeometry;
    if (!stored || stored.item !== active.item || stored.layer !== active.layer) return false;
    stored.anchorX += dx;
    stored.anchorY += dy;
    stored.centerX += dx;
    stored.centerY += dy;
    stored.drawOffsetX = (Number(stored.drawOffsetX) || 0) + dx;
    stored.drawOffsetY = (Number(stored.drawOffsetY) || 0) + dy;
    return true;
}

export function clearMaskGeometry() {
    state.maskTextureGeometry = null;
}

/** 当前蒙版的源画布宽高（自定义形状用固定字段，其他用已加载图片尺寸）。 */
export function getMaskSourceSize(target, maskInfo) {
    const shape = normalizeMaskShape(target?.MaskShape);
    if (shape === "custom") {
        const points = normalizeMaskPoints(target?.MaskPoints);
        return normalizeMaskShapeSize(target?.MaskShapeWidth, target?.MaskShapeHeight, points);
    }
    if (maskInfo && maskInfo.width > 0 && maskInfo.height > 0) {
        return { width: maskInfo.width, height: maskInfo.height };
    }
    return { width: 0, height: 0 };
}

/** 计算当前蒙版布局；缺少几何/源尺寸时返回 null。 */
export function computeClientMaskLayout(target, maskInfo) {
    const geometry = state.maskTextureGeometry;
    if (!target || !geometry) return null;
    const size = getMaskSourceSize(target, maskInfo);
    if (!(size.width > 0 && size.height > 0)) return null;
    // 身体部位预设以游戏原图坐标为基准；GL atlas / Layering 平移发生在图层绘制阶段，
    // 实际渲染会随 tempCanvas 一起偏移，覆盖层也要对 placement 叠加同一偏移。
    const rawPlacement = maskInfo?.placement || null;
    const placement = rawPlacement ? {
        x: (Number(rawPlacement.x) || 0) + (Number(geometry.drawOffsetX) || 0),
        y: (Number(rawPlacement.y) || 0) + (Number(geometry.drawOffsetY) || 0),
    } : null;
    return {
        geometry,
        sourceWidth: size.width,
        sourceHeight: size.height,
        layout: computeMaskLayout(target, geometry, size.width, size.height, placement),
    };
}

/**
 * 把「跟随贴图」的 URL 蒙版切换成独立变换，数值按当前贴图几何反推，画面保持不变。
 * 蒙版图片尚未就绪时返回 false，调用方保持原状态稍后重试。
 */
export function ensureMaskIndependent(target) {
    if (!target) return false;
    if (normalizeMaskShape(target.MaskShape) !== "" || target.MaskFollowTexture === false) return true;
    if (!target.MaskURL) return false;
    const geometry = state.maskTextureGeometry;
    if (!geometry) return false;
    const character = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const maskInfo = getMaskImage(target, undefined, character);
    if (!maskInfo || maskInfo.state !== "ready" || !maskInfo.width || !maskInfo.height) return false;
    const textureOffsetX = geometry.centerX - geometry.anchorX - geometry.width / 2;
    const textureOffsetY = geometry.centerY - geometry.anchorY - geometry.height / 2;
    const params = geometry.params || {};
    Object.assign(target, computeIndependentMaskFields({
        textureWidth: geometry.width,
        textureHeight: geometry.height,
        textureOffsetX,
        textureOffsetY,
        textureRotation: geometry.rotation,
        textureMirrorH: geometry.mirrorH === true || params.MirrorH === true,
        textureMirrorV: geometry.mirrorV === true || params.MirrorV === true,
        maskWidth: maskInfo.width,
        maskHeight: maskInfo.height,
    }));
    state._fieldsDirty = true;
    return true;
}

/**
 * 应用多选身体部位预设的初始变换：100% 缩放、0 偏移，位置直接由游戏各部位原图坐标决定。
 * 单个旧预设仍写入旧 shape 字段以保持配置兼容；多选或新部位写入 bodyParts + MaskParts。
 */
export function applyMaskPartsPreset(target, parts) {
    if (!target) return;
    const normalizedParts = normalizeMaskParts(parts);
    target.MaskParts = normalizedParts;
    target.MaskShape = normalizedParts.length === 1 && MASK_BODY_SHAPES.includes(normalizedParts[0])
        ? normalizedParts[0]
        : MASK_SHAPE_BODY_PARTS;
    Object.assign(target, getBodyShapeInitialFields(target.MaskShape));
    state._fieldsDirty = true;
}

/** 自定义形状默认矩形：居中、可在覆盖层拖动顶点。 */
export function initializeDefaultCustomMask(target) {
    if (!target) return;
    const width = 250;
    const height = 300;
    const left = MASK_GAME_VIEWPORT.anchorX;
    const top = MASK_GAME_VIEWPORT.anchorY + 125;
    target.MaskShape = "custom";
    target.MaskParts = [];
    target.MaskFollowTexture = false;
    target.MaskPoints = [[0, 0], [width, 0], [width, height], [0, height]];
    target.MaskShapeWidth = width;
    target.MaskShapeHeight = height;
    target.MaskOffsetX = left - MASK_GAME_VIEWPORT.anchorX;
    target.MaskOffsetY = top - MASK_GAME_VIEWPORT.anchorY;
    target.MaskScaleX = 100;
    target.MaskScaleY = 100;
    target.MaskScaleLocked = true;
    target.MaskRotation = 0;
    target.MaskMirrorH = false;
    target.MaskMirrorV = false;
    state._fieldsDirty = true;
}

/** 清空蒙版源和独立变换（保留在「清除蒙版」之后下一次选择时是干净状态）。 */
export function clearMaskConfig(target) {
    if (!target) return;
    target.MaskURL = "";
    target.MaskShape = "";
    target.MaskParts = [];
    target.MaskPoints = [];
    target.MaskShapeWidth = 0;
    target.MaskShapeHeight = 0;
    target.MaskFollowTexture = true;
    target.MaskOffsetX = 0;
    target.MaskOffsetY = 0;
    target.MaskScaleX = 100;
    target.MaskScaleY = 100;
    target.MaskScaleLocked = true;
    target.MaskRotation = 0;
    target.MaskMirrorH = false;
    target.MaskMirrorV = false;
    state._fieldsDirty = true;
}
