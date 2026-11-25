/**
 * Canvas pixel operations for the standalone texture studio.
 * All coordinates are source-image pixels.
 */

import { alphaBounds } from "./core.mjs";

export function createCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    return canvas;
}

export function copyCanvas(source) {
    const canvas = createCanvas(source.width, source.height);
    canvas.getContext("2d").drawImage(source, 0, 0);
    return canvas;
}

export function getContext(canvas) {
    return canvas.getContext("2d", { willReadFrequently: true });
}

export function getAlphaBounds(canvas, threshold = 1) {
    const ctx = getContext(canvas);
    return alphaBounds(ctx.getImageData(0, 0, canvas.width, canvas.height), threshold);
}

export function scaleCanvasToLimit(canvas, maxSide, maxPixels) {
    const width = canvas.width;
    const height = canvas.height;
    const sideScale = Math.min(1, maxSide / Math.max(width, height));
    const pixelScale = Math.min(1, Math.sqrt(maxPixels / (width * height)));
    const scale = Math.min(sideScale, pixelScale);
    if (scale >= 1) return { canvas, scaled: false, scale: 1 };
    const next = createCanvas(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
    const ctx = next.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(canvas, 0, 0, next.width, next.height);
    return { canvas: next, scaled: true, scale };
}

function brushMask(distance, radius, hardness) {
    if (radius <= 0) return 0;
    const ratio = Math.min(1, distance / radius);
    const inner = Math.min(1, Math.max(0, hardness / 100));
    if (inner >= 1) return ratio < 1 ? 1 : 0;
    if (ratio <= inner) return 1;
    const t = (ratio - inner) / (1 - inner);
    return 1 - t * t * (3 - 2 * t);
}

function clippedBox(x, y, radius, width, height) {
    const x0 = Math.max(0, Math.floor(x - radius));
    const y0 = Math.max(0, Math.floor(y - radius));
    const x1 = Math.min(width, Math.ceil(x + radius));
    const y1 = Math.min(height, Math.ceil(y + radius));
    if (x1 <= x0 || y1 <= y0) return null;
    return { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0 };
}

/** Multiply alpha inside a soft/hard circular brush. */
export function eraseDab(ctx, x, y, radius, hardness, opacity) {
    const canvas = ctx.canvas;
    const box = clippedBox(x, y, radius, canvas.width, canvas.height);
    if (!box) return;
    const image = ctx.getImageData(box.x0, box.y0, box.width, box.height);
    const data = image.data;
    const strength = Math.max(0, Math.min(1, opacity / 100));
    for (let py = 0; py < box.height; py++) {
        const worldY = box.y0 + py + 0.5;
        for (let px = 0; px < box.width; px++) {
            const worldX = box.x0 + px + 0.5;
            const mask = brushMask(Math.hypot(worldX - x, worldY - y), radius, hardness);
            if (mask <= 0) continue;
            const index = (py * box.width + px) * 4 + 3;
            data[index] = Math.round(data[index] * (1 - mask * strength));
        }
    }
    ctx.putImageData(image, box.x0, box.y0);
}

/** Paint pixels back from the immutable imported/cropped original image. */
export function restoreDab(ctx, originalCanvas, x, y, radius, hardness, opacity) {
    const canvas = ctx.canvas;
    if (originalCanvas.width !== canvas.width || originalCanvas.height !== canvas.height) return;
    const box = clippedBox(x, y, radius, canvas.width, canvas.height);
    if (!box) return;
    const stamp = createCanvas(box.width, box.height);
    const stampCtx = stamp.getContext("2d");
    stampCtx.drawImage(originalCanvas, -box.x0, -box.y0);

    const centerX = x - box.x0;
    const centerY = y - box.y0;
    const innerRatio = Math.min(1, Math.max(0, hardness / 100));
    // Leave a sub-pixel feather at 100% so createRadialGradient never gets r0 === r1.
    const inner = radius * Math.min(0.999, innerRatio);
    const gradient = stampCtx.createRadialGradient(centerX, centerY, inner, centerX, centerY, radius);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    stampCtx.globalCompositeOperation = "destination-in";
    stampCtx.fillStyle = gradient;
    stampCtx.fillRect(0, 0, box.width, box.height);
    stampCtx.globalCompositeOperation = "source-over";

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, opacity / 100));
    ctx.drawImage(stamp, box.x0, box.y0);
    ctx.restore();
}

function colorMatches(data, index, target, tolerance) {
    return Math.abs(data[index] - target[0]) <= tolerance
        && Math.abs(data[index + 1] - target[1]) <= tolerance
        && Math.abs(data[index + 2] - target[2]) <= tolerance
        && Math.abs(data[index + 3] - target[3]) <= tolerance;
}

function blurMask(mask, width, height, radius) {
    if (radius <= 0) return mask;
    const temp = new Uint16Array(mask.length);
    const out = new Uint8Array(mask.length);
    const window = radius * 2 + 1;
    for (let y = 0; y < height; y++) {
        const row = y * width;
        let sum = 0;
        for (let x = -radius; x <= radius; x++) {
            if (x >= 0 && x < width) sum += mask[row + x];
        }
        for (let x = 0; x < width; x++) {
            temp[row + x] = Math.round(sum / window);
            const remove = x - radius;
            const add = x + radius + 1;
            if (remove >= 0) sum -= mask[row + remove];
            if (add < width) sum += mask[row + add];
        }
    }
    for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let y = -radius; y <= radius; y++) {
            if (y >= 0 && y < height) sum += temp[y * width + x];
        }
        for (let y = 0; y < height; y++) {
            out[y * width + x] = Math.round(sum / window);
            const remove = y - radius;
            const add = y + radius + 1;
            if (remove >= 0) sum -= temp[remove * width + x];
            if (add < height) sum += temp[add * width + x];
        }
    }
    return out;
}

/**
 * Remove a color region. Returns the number of pixels affected.
 */
export function magicWand(canvas, x, y, options = {}) {
    const width = canvas.width;
    const height = canvas.height;
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= width || cy >= height) return 0;
    const ctx = getContext(canvas);
    const image = ctx.getImageData(0, 0, width, height);
    const data = image.data;
    const start = (cy * width + cx) * 4;
    const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
    if (target[3] === 0) return 0;

    const tolerance = Math.max(0, Math.min(255, Number(options.tolerance) || 0));
    const mask = new Uint8Array(width * height);
    const match = index => colorMatches(data, index * 4, target, tolerance);
    let count = 0;

    if (options.contiguous !== false) {
        const stack = [[cx, cy]];
        while (stack.length) {
            const [sx, sy] = stack.pop();
            const row = sy * width;
            if (mask[row + sx] || !match(row + sx)) continue;
            let left = sx;
            while (left > 0 && !mask[row + left - 1] && match(row + left - 1)) left--;
            let upOpen = false;
            let downOpen = false;
            for (let px = left; px < width && !mask[row + px] && match(row + px); px++) {
                mask[row + px] = 1;
                count++;
                if (sy > 0) {
                    const up = row - width + px;
                    const hit = !mask[up] && match(up);
                    if (hit && !upOpen) { stack.push([px, sy - 1]); upOpen = true; }
                    else if (!hit) upOpen = false;
                }
                if (sy < height - 1) {
                    const down = row + width + px;
                    const hit = !mask[down] && match(down);
                    if (hit && !downOpen) { stack.push([px, sy + 1]); downOpen = true; }
                    else if (!hit) downOpen = false;
                }
            }
        }
    } else {
        for (let i = 0; i < width * height; i++) {
            if (match(i)) {
                mask[i] = 1;
                count++;
            }
        }
    }

    if (!count) return 0;
    const feather = Math.max(0, Math.min(16, Math.round(Number(options.feather) || 0)));
    const alphaMask = feather > 0
        ? blurMask(mask.map(value => value ? 255 : 0), width, height, feather)
        : null;

    for (let i = 0; i < width * height; i++) {
        const index = i * 4 + 3;
        const coverage = alphaMask ? alphaMask[i] : (mask[i] ? 255 : 0);
        if (coverage > 0) data[index] = Math.round(data[index] * (1 - coverage / 255));
    }
    ctx.putImageData(image, 0, 0);
    return count;
}

function sampleBilinear(data, width, height, x, y) {
    if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return [0, 0, 0, 0];
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.min(width - 1, x0 + 1);
    const y1 = Math.min(height - 1, y0 + 1);
    const fx = x - x0;
    const fy = y - y0;
    const indexes = [
        (y0 * width + x0) * 4,
        (y0 * width + x1) * 4,
        (y1 * width + x0) * 4,
        (y1 * width + x1) * 4
    ];
    const weights = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
    let r = 0, g = 0, b = 0, a = 0;
    for (let i = 0; i < 4; i++) {
        const index = indexes[i];
        const weight = weights[i];
        const alpha = data[index + 3] / 255;
        r += data[index] * alpha * weight;
        g += data[index + 1] * alpha * weight;
        b += data[index + 2] * alpha * weight;
        a += data[index + 3] * weight;
    }
    if (a <= 0.0001) return [0, 0, 0, 0];
    return [Math.round(r / (a / 255)), Math.round(g / (a / 255)), Math.round(b / (a / 255)), Math.round(a)];
}

/**
 * One local liquify dab. Push uses deltaX/deltaY in source pixels; other modes
 * use strength only.
 */
export function liquifyDab(ctx, x, y, radius, options = {}) {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    const box = clippedBox(x, y, radius, width, height);
    if (!box) return;
    const source = ctx.getImageData(box.x0, box.y0, box.width, box.height);
    const sourceData = source.data;
    const out = ctx.createImageData(box.width, box.height);
    const outData = out.data;
    const mode = options.mode || "push";
    const strength = Math.max(0, Math.min(1, (Number(options.strength) || 0) / 100));
    const deltaX = Number(options.deltaX) || 0;
    const deltaY = Number(options.deltaY) || 0;
    const hardness = Number.isFinite(options.hardness) ? options.hardness : 50;

    for (let py = 0; py < box.height; py++) {
        const worldY = box.y0 + py + 0.5;
        for (let px = 0; px < box.width; px++) {
            const worldX = box.x0 + px + 0.5;
            const dx = worldX - x;
            const dy = worldY - y;
            const distance = Math.hypot(dx, dy);
            const index = (py * box.width + px) * 4;
            if (distance >= radius) {
                outData[index] = sourceData[index];
                outData[index + 1] = sourceData[index + 1];
                outData[index + 2] = sourceData[index + 2];
                outData[index + 3] = sourceData[index + 3];
                continue;
            }
            const mask = brushMask(distance, radius, hardness);
            let sampleX = worldX;
            let sampleY = worldY;
            if (mode === "push") {
                sampleX -= deltaX * mask * strength;
                sampleY -= deltaY * mask * strength;
            } else {
                const amount = strength * mask;
                if (mode === "bulge") {
                    const factor = 1 + amount * 0.75;
                    sampleX = x + dx / factor;
                    sampleY = y + dy / factor;
                } else if (mode === "pinch") {
                    const factor = Math.max(0.05, 1 - amount * 0.75);
                    sampleX = x + dx / factor;
                    sampleY = y + dy / factor;
                } else if (mode === "stretchX") {
                    const factor = 1 + amount * 0.75;
                    sampleX = x + dx / factor;
                } else if (mode === "stretchY") {
                    const factor = 1 + amount * 0.75;
                    sampleY = y + dy / factor;
                }
            }
            const color = sampleBilinear(sourceData, box.width, box.height, sampleX - box.x0, sampleY - box.y0);
            outData[index] = color[0];
            outData[index + 1] = color[1];
            outData[index + 2] = color[2];
            outData[index + 3] = color[3];
        }
    }
    ctx.putImageData(out, box.x0, box.y0);
}

export function cropCanvas(canvas, rect) {
    const x = Math.round(rect.x);
    const y = Math.round(rect.y);
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const out = createCanvas(width, height);
    const ctx = out.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, -x, -y);
    return out;
}
