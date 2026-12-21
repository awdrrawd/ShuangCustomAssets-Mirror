/**
 * 蒙版编辑辅助：捕获当前图层渲染几何、把旧「跟随贴图」蒙版无损切换成独立变换、
 * 初始化身体部位/自定义形状预设，供面板、覆盖层与输入框共用。
 */

import { state } from "./state.js";
import { getMaskImage } from "./textureReadiness.js";
import { getLiveTextureItem } from "./textureFocus.js";
import {
    computeMaskLayout, computeIndependentMaskFields, getBodyShapeInitialFields,
    normalizeMaskShape, normalizeMaskPoints, normalizeMaskShapeSize, MASK_GAME_VIEWPORT,
} from "@lib/textureMask.mjs";

/** 记录当前编辑图层最近一次正常绘制的几何（覆盖层拿 anchorX/Y 和贴图宽高）。 */
export function captureMaskGeometry(C, item, layer, geometry) {
    if (!state.maskEditing || state.actionSwitchMode || state.currentEditTexture !== layer || !geometry) return;
    if (typeof CharacterGetCurrent === "function" && C !== CharacterGetCurrent()) return;
    const live = getLiveTextureItem();
    if (live && item && live !== item) return;
    state.maskTextureGeometry = { ...geometry, item, layer, time: Date.now() };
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
    return {
        geometry,
        sourceWidth: size.width,
        sourceHeight: size.height,
        layout: computeMaskLayout(target, geometry, size.width, size.height, maskInfo?.placement || null),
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

/** 应用身体部位预设的初始变换（位置对齐 500x1000 角色画布里的该部位）。 */
export function applyBodyMaskPreset(target, shape) {
    if (!target) return;
    const normalized = normalizeMaskShape(shape);
    if (!normalized || normalized === "custom") return;
    target.MaskShape = normalized;
    Object.assign(target, getBodyShapeInitialFields(normalized));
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
