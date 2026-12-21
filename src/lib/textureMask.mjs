/**
 * 贴图蒙版（Texture Mask）纯逻辑：模式归一化、合成方式、URL 计划与尺寸限制。
 * 不依赖 DOM/BC 全局，供渲染、状态判断、编辑页与刷新悬浮球共用，也便于 Node 单测。
 */

export const MAX_MASK_SIDE = 8192;
export const MAX_MASK_PIXELS = 16777216;

export const MASK_MODE_KEEP = "keep";
export const MASK_MODE_CUT = "cut";

/** 蒙版模式只接受 keep / cut，其他值一律回退 keep。 */
export function normalizeMaskMode(mode) {
    return mode === MASK_MODE_CUT ? MASK_MODE_CUT : MASK_MODE_KEEP;
}

/** keep = 只保留蒙版内（destination-in）；cut = 挖掉蒙版内（destination-out）。 */
export function getMaskCompositeOperation(mode) {
    return normalizeMaskMode(mode) === MASK_MODE_CUT ? "destination-out" : "destination-in";
}

/** 蒙版自然尺寸超过单边 8192 或总像素 16,777,216 时不参与合成。 */
export function isMaskTooLarge(width, height) {
    const w = Number(width);
    const h = Number(height);
    if (!(w > 0 && h > 0)) return false;
    return w > MAX_MASK_SIDE || h > MAX_MASK_SIDE || w * h > MAX_MASK_PIXELS;
}

/**
 * 解析当前渲染参数的蒙版计划。
 * @param {object} params - resolvePoseParams 之后的渲染参数
 * @param {{ resolveUrl?: (url: string) => string, isAllowed?: (url: string) => boolean }} [options]
 * @returns {{ configured: boolean, rawUrl: string, url: string, mode: "keep"|"cut", composite: string, allowed: boolean }}
 */
export function resolveMaskPlan(params, options = {}) {
    const resolveUrl = typeof options.resolveUrl === "function" ? options.resolveUrl : url => url;
    const isAllowed = typeof options.isAllowed === "function" ? options.isAllowed : () => true;
    const rawUrl = typeof params?.MaskURL === "string" ? params.MaskURL.trim() : "";
    const mode = normalizeMaskMode(params?.MaskMode);
    const composite = getMaskCompositeOperation(mode);
    if (!rawUrl) {
        return { configured: false, rawUrl: "", url: "", mode, composite, allowed: true };
    }
    const allowed = Boolean(isAllowed(rawUrl));
    const url = allowed ? resolveUrl(rawUrl) : "";
    return { configured: true, rawUrl, url, mode, composite, allowed };
}

/**
 * 把贴图自身状态与蒙版状态合并为对外状态。
 * 蒙版未就绪/失败/未信任/过大时不让图层显示；贴图自身失败优先报 failed。
 */
export function mergeMaskStatus(textureStatus, maskState, maskConfigured) {
    if (!maskConfigured) return textureStatus;
    if (maskState === "untrusted" || maskState === "failed" || maskState === "too_large") return "failed";
    if (textureStatus === "failed") return "failed";
    if (maskState === "loading") return "loading";
    return textureStatus;
}
