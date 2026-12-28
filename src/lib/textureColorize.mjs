/**
 * 贴图颜色后处理核心（纯函数，无 DOM / BC 全局依赖，便于 Node 单测复用）
 *
 * 支持 6 种模式：
 * - multiply : 正片叠底（保留原图色彩层次，#FFFFFF 等价原图）
 * - color    : 色相着色（W3C Color：保留 Rec.601 亮度，采用目标色相与饱和度）
 * - hue      : 仅换色相（W3C Hue：保留原图亮度与饱和度，白/灰/黑不受影响）
 * - overlay  : 叠加润色（提升对比度并染色，可提亮高光也可压暗暗部）
 * - bc       : BC 原生（与游戏 FullAlpha Shader 一致：t=(r+g+b)/383）
 * - off      : 关闭（本图层忽略 BC 调色盘颜色）
 */

export const COLORIZE_MODES = Object.freeze([
    "multiply",
    "color",
    "hue",
    "overlay",
    "bc",
    "off",
]);

export const DEFAULT_COLORIZE_MODE = "multiply";

export const COLORIZE_PREVIEW_THROTTLE_MS = 120;
export const COLORIZE_PREVIEW_FINAL_DELAY_MS = 220;
export const COLORIZE_MAX_PIXELS_INTERACTIVE = 131072; // 拖拽预览采样上限（约 362x362）
export const COLORIZE_MAX_PIXELS_FINAL = 1048576; // 静态最终渲染上限（1024x1024）

const COLORIZE_MODE_SET = new Set(COLORIZE_MODES);
const HEX_COLOR_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * 计算颜色后处理的离屏采样尺寸。
 * 交互拖拽（interactive=true）强制降采样到最多 0.5x 且面积不超过 131072 px；
 * 最终渲染（interactive=false）在 1048576 px 内保持原分辨率。
 * @param {number} bboxWidth
 * @param {number} bboxHeight
 * @param {boolean} [interactive]
 * @returns {{ width: number, height: number, downsampled: boolean }}
 */
export function computeColorizeWorkSize(bboxWidth, bboxHeight, interactive = false) {
    const bw = Math.max(1, Number.isFinite(bboxWidth) ? Math.round(bboxWidth) : 1);
    const bh = Math.max(1, Number.isFinite(bboxHeight) ? Math.round(bboxHeight) : 1);
    const area = bw * bh;
    if (interactive) {
        const scale = Math.min(0.5, Math.sqrt(COLORIZE_MAX_PIXELS_INTERACTIVE / area));
        const width = Math.max(1, Math.round(bw * scale));
        const height = Math.max(1, Math.round(bh * scale));
        return { width, height, downsampled: width < bw || height < bh };
    }
    if (area <= COLORIZE_MAX_PIXELS_FINAL) {
        return { width: bw, height: bh, downsampled: false };
    }
    const scale = Math.sqrt(COLORIZE_MAX_PIXELS_FINAL / area);
    const width = Math.max(1, Math.round(bw * scale));
    const height = Math.max(1, Math.round(bh * scale));
    return { width, height, downsampled: width < bw || height < bh };
}

/**
 * 归一化颜色后处理模式，非法/缺失值回退到 DEFAULT_COLORIZE_MODE。
 * @param {unknown} mode
 * @returns {"multiply"|"color"|"hue"|"overlay"|"bc"|"off"}
 */
export function normalizeColorizeMode(mode) {
    return typeof mode === "string" && COLORIZE_MODE_SET.has(mode)
        ? /** @type {any} */ (mode)
        : DEFAULT_COLORIZE_MODE;
}

/**
 * 切换到下一个颜色后处理模式（循环）。
 * @param {unknown} mode
 * @returns {"multiply"|"color"|"hue"|"overlay"|"bc"|"off"}
 */
export function nextColorizeMode(mode) {
    const current = normalizeColorizeMode(mode);
    const index = COLORIZE_MODES.indexOf(current);
    return COLORIZE_MODES[(index + 1) % COLORIZE_MODES.length];
}

/**
 * 解析 #RGB / #RRGGBB 十六进制颜色（大小写不敏感，允许首尾空白）。
 * 对于 "Default"、非字符串或非法格式返回 null。
 * @param {unknown} color
 * @returns {{ r: number, g: number, b: number, hex: string } | null}
 */
export function parseHexColor(color) {
    if (typeof color !== "string") return null;
    const trimmed = color.trim();
    if (!trimmed || trimmed === "Default") return null;
    const match = HEX_COLOR_RE.exec(trimmed);
    if (!match) return null;
    let body = match[1];
    if (body.length === 3) {
        body = body[0] + body[0] + body[1] + body[1] + body[2] + body[2];
    }
    const upper = body.toUpperCase();
    return {
        r: parseInt(upper.slice(0, 2), 16),
        g: parseInt(upper.slice(2, 4), 16),
        b: parseInt(upper.slice(4, 6), 16),
        hex: `#${upper}`,
    };
}

/**
 * 解析当前图层的有效十六进制颜色：
 * 1. 优先使用 BC CommonDrawResolveLayerColor 传入的 drawColor；
 * 2. 若 drawColor 显式为 "Default"，直接返回 null（不着色）；
 * 3. 否则回退读取 item.Color[layerIndex] 或单值字符串 item.Color。
 * @param {unknown} drawColor
 * @param {any} item
 * @param {number} layerIndex
 * @returns {string | null}
 */
export function resolveLayerHexColor(drawColor, item, layerIndex) {
    const direct = parseHexColor(drawColor);
    if (direct) return direct.hex;
    if (drawColor === "Default") return null;

    const itemColor = item?.Color;
    if (Array.isArray(itemColor)) {
        const entry = parseHexColor(itemColor[layerIndex]);
        return entry ? entry.hex : null;
    }
    if (typeof itemColor === "string") {
        const entry = parseHexColor(itemColor);
        return entry ? entry.hex : null;
    }
    return null;
}

/**
 * 清洗导入/导出的颜色数组（兼容数组与逗号分隔字符串）。
 * 非法条目归一化为 "Default"，并裁剪末尾连续的 "Default"；全默认时返回 []。
 * @param {unknown} rawColors
 * @param {number} [maxCount]
 * @returns {string[]}
 */
export function sanitizeColorList(rawColors, maxCount = 18) {
    const limit = Math.max(0, Math.trunc(maxCount));
    if (limit === 0) return [];
    let list;
    if (Array.isArray(rawColors)) {
        list = rawColors;
    } else if (typeof rawColors === "string") {
        const trimmed = rawColors.trim();
        if (!trimmed) return [];
        list = trimmed.split(",").map(s => s.trim());
    } else {
        return [];
    }
    const result = [];
    const len = Math.min(list.length, limit);
    for (let i = 0; i < len; i++) {
        const parsed = parseHexColor(list[i]);
        result.push(parsed ? parsed.hex : "Default");
    }
    while (result.length > 0 && result[result.length - 1] === "Default") {
        result.pop();
    }
    return result;
}

/**
 * 计算与背景十六进制颜色对比度高的前景文字色（黑或白）。
 * @param {unknown} hexColor
 * @returns {"#111111"|"White"|"#FFFFFF"}
 */
export function getContrastTextColor(hexColor) {
    const parsed = parseHexColor(hexColor);
    if (!parsed) return "#111111";
    const lum = 0.299 * parsed.r + 0.587 * parsed.g + 0.114 * parsed.b;
    return lum >= 145 ? "#111111" : "#FFFFFF";
}

function clampByte(v) {
    if (v <= 0) return 0;
    if (v >= 255) return 255;
    return Math.round(v);
}

// W3C Compositing and Blending Level 1 非可分离混合辅助函数（Rec.601 权重 0.3 / 0.59 / 0.11）
function w3cLum(r, g, b) {
    return 0.3 * r + 0.59 * g + 0.11 * b;
}

function w3cSat(r, g, b) {
    return Math.max(r, g, b) - Math.min(r, g, b);
}

function w3cClipColor(r, g, b, out) {
    const l = w3cLum(r, g, b);
    const n = Math.min(r, g, b);
    const x = Math.max(r, g, b);
    if (n < 0 && l !== n) {
        const scale = l / (l - n);
        r = l + (r - l) * scale;
        g = l + (g - l) * scale;
        b = l + (b - l) * scale;
    }
    if (x > 1 && x !== l) {
        const scale = (1 - l) / (x - l);
        r = l + (r - l) * scale;
        g = l + (g - l) * scale;
        b = l + (b - l) * scale;
    }
    out[0] = r;
    out[1] = g;
    out[2] = b;
}

function w3cSetLum(r, g, b, l, out) {
    const d = l - w3cLum(r, g, b);
    w3cClipColor(r + d, g + d, b + d, out);
}

function w3cSetSat(r, g, b, s, out) {
    // 保留三通道大小顺序：最小 -> 0，中间 -> (mid-min)*s/(max-min)，最大 -> s（纯标量比较，避免像素循环分配数组）
    let minV = r;
    let midV = g;
    let maxV = b;
    let iMin = 0;
    let iMid = 1;
    let iMax = 2;
    if (minV > midV) {
        let tv = minV; minV = midV; midV = tv;
        let ti = iMin; iMin = iMid; iMid = ti;
    }
    if (midV > maxV) {
        let tv = midV; midV = maxV; maxV = tv;
        let ti = iMid; iMid = iMax; iMax = ti;
    }
    if (minV > midV) {
        let tv = minV; minV = midV; midV = tv;
        let ti = iMin; iMin = iMid; iMid = ti;
    }
    const span = maxV - minV;
    if (span > 0) {
        out[iMid] = ((midV - minV) * s) / span;
        out[iMax] = s;
    } else {
        out[iMid] = 0;
        out[iMax] = 0;
    }
    out[iMin] = 0;
}

function overlayChannel(base, blend) {
    return base < 0.5
        ? 2 * base * blend
        : 1 - 2 * (1 - base) * (1 - blend);
}

/**
 * 原地对非预乘 RGBA ImageData 执行颜色后处理，并在同一趟遍历里乘入 displayOpacity，
 * 完全避免 Canvas 2D 混合模式对半透明像素 alpha 的污染。
 *
 * @param {{ data: Uint8ClampedArray }} imageData
 * @param {{ r: number, g: number, b: number }} rgb
 * @param {unknown} mode
 * @param {number} [opacity]
 * @returns {boolean} 是否实际执行了处理
 */
export function colorizeImageData(imageData, rgb, mode, opacity = 1) {
    const data = imageData?.data;
    if (!data || !rgb) return false;
    const normalized = normalizeColorizeMode(mode);
    if (normalized === "off") return false;

    const clampedOpacity = Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1;
    const tr = rgb.r;
    const tg = rgb.g;
    const tb = rgb.b;
    const trN = tr / 255;
    const tgN = tg / 255;
    const tbN = tb / 255;
    const applyOpacity = clampedOpacity < 1;
    const satTmp = [0, 0, 0];
    const outTmp = [0, 0, 0];

    for (let p = 0, len = data.length; p < len; p += 4) {
        const a = data[p + 3];
        if (a === 0) continue;

        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];

        if (normalized === "multiply") {
            data[p] = clampByte((r * tr) / 255);
            data[p + 1] = clampByte((g * tg) / 255);
            data[p + 2] = clampByte((b * tb) / 255);
        } else if (normalized === "bc") {
            const t = (r + g + b) / 383;
            data[p] = clampByte(tr * t);
            data[p + 1] = clampByte(tg * t);
            data[p + 2] = clampByte(tb * t);
        } else if (normalized === "overlay") {
            data[p] = clampByte(overlayChannel(r / 255, trN) * 255);
            data[p + 1] = clampByte(overlayChannel(g / 255, tgN) * 255);
            data[p + 2] = clampByte(overlayChannel(b / 255, tbN) * 255);
        } else if (normalized === "color") {
            const lum = w3cLum(r / 255, g / 255, b / 255);
            w3cSetLum(trN, tgN, tbN, lum, outTmp);
            data[p] = clampByte(outTmp[0] * 255);
            data[p + 1] = clampByte(outTmp[1] * 255);
            data[p + 2] = clampByte(outTmp[2] * 255);
        } else if (normalized === "hue") {
            const rN = r / 255;
            const gN = g / 255;
            const bN = b / 255;
            const lum = w3cLum(rN, gN, bN);
            const sat = w3cSat(rN, gN, bN);
            w3cSetSat(trN, tgN, tbN, sat, satTmp);
            w3cSetLum(satTmp[0], satTmp[1], satTmp[2], lum, outTmp);
            data[p] = clampByte(outTmp[0] * 255);
            data[p + 1] = clampByte(outTmp[1] * 255);
            data[p + 2] = clampByte(outTmp[2] * 255);
        }

        if (applyOpacity) {
            data[p + 3] = Math.round(a * clampedOpacity);
        }
    }

    return true;
}

/**
 * 在 2D Canvas 上下文上执行颜色后处理（含安全 CORS/异常捕获）。
 * 失败时返回 false，调用方可安全回退原图。
 * @param {CanvasRenderingContext2D | null | undefined} ctx2d
 * @param {number} width
 * @param {number} height
 * @param {unknown} hexColor
 * @param {unknown} mode
 * @param {number} [opacity]
 * @returns {boolean}
 */
export function applyCanvasColorize(ctx2d, width, height, hexColor, mode, opacity = 1) {
    if (!ctx2d || !(width > 0) || !(height > 0)) return false;
    const parsed = parseHexColor(hexColor);
    if (!parsed) return false;
    const normalized = normalizeColorizeMode(mode);
    if (normalized === "off") return false;
    try {
        const imageData = ctx2d.getImageData(0, 0, width, height);
        const applied = colorizeImageData(imageData, parsed, normalized, opacity);
        if (!applied) return false;
        ctx2d.putImageData(imageData, 0, 0);
        return true;
    } catch {
        return false;
    }
}

let scratchCanvas = null;
let scratchCtx = null;

function getScratchContext(workW, workH) {
    if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
    if (!scratchCanvas) {
        scratchCanvas = document.createElement("canvas");
        scratchCtx = scratchCanvas.getContext("2d", { willReadFrequently: true });
    }
    if (!scratchCtx) return null;
    if (scratchCanvas.width !== workW || scratchCanvas.height !== workH) {
        scratchCanvas.width = workW;
        scratchCanvas.height = workH;
    }
    return scratchCtx;
}

/**
 * 在可复用的 CPU 缓冲画布（willReadFrequently）上降采样完成颜色后处理，再等比画回目标画布。
 * 调用时保持 targetCtx 原有变换不被破坏，以便后续蒙版合成复用同一坐标系。
 * @param {CanvasRenderingContext2D | null | undefined} targetCtx
 * @param {CanvasImageSource} img
 * @param {{ width: number, height: number, bboxWidth: number, bboxHeight: number, rad: number, mirrorH?: boolean, mirrorV?: boolean, hexColor: unknown, mode: unknown, opacity?: number, interactive?: boolean }} opts
 * @returns {boolean}
 */
export function renderColorizedToCanvas(targetCtx, img, opts) {
    if (!targetCtx || !img || !opts) return false;
    const {
        width, height, bboxWidth, bboxHeight, rad = 0,
        mirrorH = false, mirrorV = false,
        hexColor, mode, opacity = 1, interactive = false,
    } = opts;
    if (!(bboxWidth > 0) || !(bboxHeight > 0)) return false;
    const parsed = parseHexColor(hexColor);
    if (!parsed) return false;
    const normalized = normalizeColorizeMode(mode);
    if (normalized === "off") return false;

    const { width: workW, height: workH } = computeColorizeWorkSize(bboxWidth, bboxHeight, interactive);
    const workCtx = getScratchContext(workW, workH);
    if (!workCtx) return false;

    workCtx.clearRect(0, 0, workW, workH);
    workCtx.save();
    workCtx.globalAlpha = 1;
    workCtx.imageSmoothingEnabled = true;
    const sx = workW / bboxWidth;
    const sy = workH / bboxHeight;
    workCtx.scale(sx, sy);
    workCtx.translate(bboxWidth / 2, bboxHeight / 2);
    workCtx.rotate(rad);
    workCtx.scale(mirrorH ? -1 : 1, mirrorV ? -1 : 1);
    workCtx.drawImage(img, -width / 2, -height / 2, width, height);
    workCtx.restore();

    if (!applyCanvasColorize(workCtx, workW, workH, parsed.hex, normalized, opacity)) {
        return false;
    }

    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.globalAlpha = 1;
    targetCtx.drawImage(scratchCanvas, 0, 0, bboxWidth, bboxHeight);
    targetCtx.restore();
    return true;
}
