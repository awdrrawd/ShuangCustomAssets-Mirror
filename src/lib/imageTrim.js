/**
 * 图片透明边自动裁剪与等比居中绘制（供道具图标与悬停预览共用）。
 *
 * 通过离屏 canvas 扫描 alpha 通道找到不透明包围盒并缓存（WeakMap），
 * 按原图宽高比放大填充目标框，让部件类贴图在图标与预览里更清晰。
 * 若图片跨域污染导致无法读取像素，则安全退回原图绘制。
 */

export const ALPHA_THRESHOLD = 8;
export const ANALYSIS_MAX_SIDE = 512;
export const TRIM_ICON_MAX_SIDE = 256;
export const TRIM_PAD_RATIO = 0.03;

const boundsCache = new WeakMap();

/**
 * 扫描 RGBA 像素缓冲区，返回 alpha > alphaThreshold 的最小包围盒；全透明返回 null。
 * @param {Uint8ClampedArray | number[]} rgba
 * @param {number} width
 * @param {number} height
 * @param {number} [alphaThreshold]
 * @returns {{ x: number, y: number, width: number, height: number } | null}
 */
export function computeOpaqueBounds(rgba, width, height, alphaThreshold = ALPHA_THRESHOLD) {
    if (!rgba || !(width > 0) || !(height > 0)) return null;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
        const rowOffset = y * width * 4;
        for (let x = 0; x < width; x++) {
            if (rgba[rowOffset + x * 4 + 3] > alphaThreshold) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }

    if (maxX < minX || maxY < minY) return null;
    return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/**
 * 为裁剪框增加少量留白并夹紧到原图尺寸，同时标记是否实际发生了裁剪。
 * @param {{ x: number, y: number, width: number, height: number }} bounds
 * @param {number} sourceWidth
 * @param {number} sourceHeight
 * @param {number} [padRatio]
 * @returns {{ x: number, y: number, width: number, height: number, trimmed: boolean }}
 */
export function expandBoundsWithPadding(bounds, sourceWidth, sourceHeight, padRatio = TRIM_PAD_RATIO) {
    const pad = Math.round(Math.max(bounds.width, bounds.height) * padRatio);
    const x = Math.max(0, bounds.x - pad);
    const y = Math.max(0, bounds.y - pad);
    const right = Math.min(sourceWidth, bounds.x + bounds.width + pad);
    const bottom = Math.min(sourceHeight, bounds.y + bounds.height + pad);
    const width = Math.max(1, right - x);
    const height = Math.max(1, bottom - y);
    const trimmed = x > 0 || y > 0 || width < sourceWidth || height < sourceHeight;
    return { x, y, width, height, trimmed };
}

/**
 * 计算并缓存图片的不透明裁剪包围盒。
 * 无法读取像素（CORS 污染或测试 mock 缺少 canvas API）时回退为整图尺寸且 trimmed=false。
 * @param {any} img
 * @returns {{ x: number, y: number, width: number, height: number, trimmed: boolean } | null}
 */
export function getTrimmedBounds(img) {
    if (!img || typeof img !== "object") return null;
    const iw = img.naturalWidth || img.width || 0;
    const ih = img.naturalHeight || img.height || 0;
    if (!(iw > 0 && ih > 0)) return null;

    if (boundsCache.has(img)) return boundsCache.get(img);

    const fallback = { x: 0, y: 0, width: iw, height: ih, trimmed: false };
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
        boundsCache.set(img, fallback);
        return fallback;
    }

    try {
        const scale = Math.min(1, ANALYSIS_MAX_SIDE / Math.max(iw, ih));
        const sw = Math.max(1, Math.round(iw * scale));
        const sh = Math.max(1, Math.round(ih * scale));
        const canvas = document.createElement("canvas");
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext?.("2d", { willReadFrequently: true });
        if (!ctx || typeof ctx.drawImage !== "function" || typeof ctx.getImageData !== "function") {
            boundsCache.set(img, fallback);
            return fallback;
        }
        ctx.drawImage(img, 0, 0, sw, sh);
        const imageData = ctx.getImageData(0, 0, sw, sh);
        const raw = computeOpaqueBounds(imageData?.data, sw, sh, ALPHA_THRESHOLD);
        if (!raw) {
            boundsCache.set(img, fallback);
            return fallback;
        }

        let mapped;
        if (scale < 1) {
            const margin = Math.ceil(1 / scale);
            const sx = Math.max(0, Math.floor(raw.x / scale) - margin);
            const sy = Math.max(0, Math.floor(raw.y / scale) - margin);
            const sRight = Math.min(iw, Math.ceil((raw.x + raw.width) / scale) + margin);
            const sBottom = Math.min(ih, Math.ceil((raw.y + raw.height) / scale) + margin);
            mapped = { x: sx, y: sy, width: Math.max(1, sRight - sx), height: Math.max(1, sBottom - sy) };
        } else {
            mapped = raw;
        }

        const result = expandBoundsWithPadding(mapped, iw, ih, TRIM_PAD_RATIO);
        boundsCache.set(img, result);
        return result;
    } catch {
        boundsCache.set(img, fallback);
        return fallback;
    }
}

/**
 * 在目标矩形内自动裁剪透明边并等比居中绘制图片。
 * @param {any} ctx
 * @param {any} img
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @returns {boolean}
 */
export function drawTrimmedFitted(ctx, img, x, y, width, height) {
    if (!ctx || typeof ctx.drawImage !== "function" || !(width > 0 && height > 0)) return false;
    const bounds = getTrimmedBounds(img);
    if (!bounds) return false;

    const scale = Math.min(width / bounds.width, height / bounds.height);
    const dw = bounds.width * scale;
    const dh = bounds.height * scale;
    const dx = x + (width - dw) / 2;
    const dy = y + (height - dh) / 2;

    if (bounds.trimmed) {
        ctx.drawImage(img, bounds.x, bounds.y, bounds.width, bounds.height, dx, dy, dw, dh);
    } else {
        ctx.drawImage(img, dx, dy, dw, dh);
    }
    return true;
}

/**
 * 生成去除透明边后的 PNG data URL（保留原比例，最长边不超过 maxSide）。
 * 若图片未发生裁剪或无法读取像素，返回 null。
 * @param {any} img
 * @param {number} [maxSide]
 * @returns {string | null}
 */
export function buildTrimmedDataUrl(img, maxSide = TRIM_ICON_MAX_SIDE) {
    const bounds = getTrimmedBounds(img);
    if (!bounds || !bounds.trimmed) return null;
    if (typeof document === "undefined" || typeof document.createElement !== "function") return null;

    try {
        const scale = Math.min(1, maxSide / Math.max(bounds.width, bounds.height));
        const dw = Math.max(1, Math.round(bounds.width * scale));
        const dh = Math.max(1, Math.round(bounds.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = dw;
        canvas.height = dh;
        const ctx = canvas.getContext?.("2d");
        if (!ctx || typeof ctx.drawImage !== "function" || typeof canvas.toDataURL !== "function") return null;
        ctx.drawImage(img, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, dw, dh);
        return canvas.toDataURL("image/png");
    } catch {
        return null;
    }
}
