/**
 * 贴贴悬停光圈的样式常量与规范化（纯函数，Node 单测）。
 * 设置存于 ExtensionSettings；房间渲染与设置页预览共用同一套钳制规则。
 */
export const HALO_DEFAULTS = Object.freeze({
    color: "#4DD0E1",
    width: 4,
    blur: 14,
    alpha: 0.95,
});

const HEX_COLOR = /^#([0-9a-fA-F]{6})$/;

function clamp(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

/**
 * @param {{color?:unknown,width?:unknown,blur?:unknown,alpha?:unknown}} raw
 * @returns {{color:string,width:number,blur:number,alpha:number}}
 */
export function normalizeHaloStyle(raw = {}) {
    return {
        color: typeof raw.color === "string" && HEX_COLOR.test(raw.color) ? raw.color : HALO_DEFAULTS.color,
        width: Math.round(clamp(raw.width, 1, 12, HALO_DEFAULTS.width)),
        blur: Math.round(clamp(raw.blur, 0, 40, HALO_DEFAULTS.blur)),
        alpha: Math.round(clamp(raw.alpha, 0.1, 1, HALO_DEFAULTS.alpha) * 100) / 100,
    };
}

/** 名字跟随光圈高亮时的描边色：亮色用黑边，深色用白边，避免深色文字糊在一起 */
export function haloTextOutline(color) {
    const match = HEX_COLOR.exec(String(color ?? ""));
    if (!match) return "Black";
    const n = parseInt(match[1], 16);
    const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    return lum < 96 ? "White" : "Black";
}
