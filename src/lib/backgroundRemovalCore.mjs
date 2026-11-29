/**
 * 静态贴图背景移除的纯像素实现。
 *
 * 不依赖 DOM / 游戏全局，方便 Node 测试，也被贴图工坊的同名算法作为参考实现。
 * 策略：从图片四边向内做 flood fill，只删除与边缘连通、且颜色接近边缘主色的像素。
 * 这样主体内部与背景同色的封闭区域不会被误删；若用户确实需要连内部一起删，
 * 应使用贴图工坊的魔棒并关闭“仅相连区域”。
 */

export const CUTOUT_ALGORITHM_VERSION = 1;
export const MAX_CUTOUT_SIDE = 2048;
export const MAX_CUTOUT_PIXELS = 4 * 1024 * 1024;

const UNSEEN = 0;
const QUEUED = 1;
const DONE = 2;

/** 太透明的边缘像素不参与取色，避免把已经透明的区域当成背景色 */
const BORDER_ALPHA_MIN = 8;

export const DEFAULT_CUTOUT_TOLERANCE = 32;
export const DEFAULT_CUTOUT_FEATHER = 1;
export const MAX_CUTOUT_FEATHER = 8;

/** 把设置值收窄到算法可接受的范围 */
export function clampBackgroundOptions(options = {}) {
    const tolerance = Number(options.tolerance);
    const feather = Number(options.feather);
    return {
        tolerance: Number.isFinite(tolerance)
            ? Math.max(0, Math.min(255, Math.round(tolerance)))
            : DEFAULT_CUTOUT_TOLERANCE,
        feather: Number.isFinite(feather)
            ? Math.max(0, Math.min(MAX_CUTOUT_FEATHER, Math.round(feather)))
            : DEFAULT_CUTOUT_FEATHER
    };
}

/**
 * 取四边出现次数最多的颜色作为背景色。
 * 量化到每通道 8 级再投票，避免 JPEG 噪点/抗锯齿把平均值拉偏；
 * 主体压到图片边缘时，出现最多的仍然通常是背景而不是主体。
 * @param {Uint8ClampedArray} data
 * @param {number} width
 * @param {number} height
 * @returns {[number, number, number]|null}
 */
export function sampleBorderColor(data, width, height) {
    if (!data || width <= 0 || height <= 0) return null;
    const buckets = new Map();
    let transparent = 0;
    const add = (index) => {
        const p = index * 4;
        if (data[p + 3] < BORDER_ALPHA_MIN) {
            transparent++;
            return;
        }
        const r = data[p], g = data[p + 1], b = data[p + 2];
        const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
        let bucket = buckets.get(key);
        if (!bucket) {
            bucket = [0, 0, 0, 0];
            buckets.set(key, bucket);
        }
        bucket[0] += r;
        bucket[1] += g;
        bucket[2] += b;
        bucket[3]++;
    };

    for (let x = 0; x < width; x++) {
        add(x);
        if (height > 1) add((height - 1) * width + x);
    }
    for (let y = 1; y < height - 1; y++) {
        add(y * width);
        if (width > 1) add(y * width + width - 1);
    }

    // 已经带透明边缘的图不应再按“边缘主色”去背：透明区域被跳过之后，
    // 主体颜色可能变成主色并被整块删除。让用户改用贴图工坊的魔棒处理。
    if (transparent > 0) return null;

    let best = null;
    for (const bucket of buckets.values()) {
        if (!best || bucket[3] > best[3]) best = bucket;
    }
    if (!best) return null;
    return [
        Math.round(best[0] / best[3]),
        Math.round(best[1] / best[3]),
        Math.round(best[2] / best[3])
    ];
}

/**
 * 从四边向内扩张可移除区域。
 * 使用三态标记避免同一个像素被重复压栈：0 未访问、1 已排队、2 已删除。
 * @returns {{state: Uint8Array, removed: number, color: [number, number, number]|null}}
 */
function buildEdgeMask(data, width, height, tolerance) {
    const color = sampleBorderColor(data, width, height);
    if (!color) return { state: null, removed: 0, color: null };

    const [tr, tg, tb] = color;
    const len = width * height;
    const state = new Uint8Array(len);
    const stack = new Int32Array(len);
    let sp = 0;
    let removed = 0;

    const matches = (index) => {
        const p = index * 4;
        if (data[p + 3] === 0) return false;
        return Math.abs(data[p] - tr) <= tolerance
            && Math.abs(data[p + 1] - tg) <= tolerance
            && Math.abs(data[p + 2] - tb) <= tolerance;
    };
    const push = (index) => {
        if (state[index] === UNSEEN && matches(index)) {
            state[index] = QUEUED;
            stack[sp++] = index;
        }
    };

    for (let x = 0; x < width; x++) {
        push(x);
        if (height > 1) push((height - 1) * width + x);
    }
    for (let y = 1; y < height - 1; y++) {
        push(y * width);
        if (width > 1) push(y * width + width - 1);
    }

    while (sp > 0) {
        const seed = stack[--sp];
        if (state[seed] === DONE) continue;
        const y = (seed / width) | 0;
        const seedX = seed - y * width;
        const row = y * width;

        // 只向未访问的像素扩张；已排队的像素会由它自己的 seed 继续处理，
        // 停在那里不会漏掉区域，同时保证每个像素最多入栈一次。
        let left = seedX;
        while (left > 0 && state[row + left - 1] === UNSEEN && matches(row + left - 1)) left--;
        let right = seedX;
        while (right + 1 < width && state[row + right + 1] === UNSEEN && matches(row + right + 1)) right++;

        for (let i = left; i <= right; i++) {
            state[row + i] = DONE;
            removed++;
        }
        if (y > 0) for (let i = left; i <= right; i++) push(row - width + i);
        if (y + 1 < height) for (let i = left; i <= right; i++) push(row + width + i);
    }

    return { state, removed, color };
}

/** 对 0/255 蒙版做可分离 box blur，得到 0-255 的覆盖率 */
function blurMask(state, width, height, radius) {
    const len = width * height;
    const source = new Uint8Array(len);
    for (let i = 0; i < len; i++) source[i] = state[i] === DONE ? 255 : 0;

    const temp = new Uint8Array(len);
    const out = new Uint8Array(len);
    const span = radius * 2 + 1;
    const clampX = (x) => x < 0 ? 0 : x >= width ? width - 1 : x;
    const clampY = (y) => y < 0 ? 0 : y >= height ? height - 1 : y;

    for (let y = 0; y < height; y++) {
        const row = y * width;
        let sum = 0;
        for (let x = -radius; x <= radius; x++) sum += source[row + clampX(x)];
        for (let x = 0; x < width; x++) {
            temp[row + x] = Math.round(sum / span);
            sum += source[row + clampX(x + radius + 1)] - source[row + clampX(x - radius)];
        }
    }
    for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let y = -radius; y <= radius; y++) sum += temp[clampY(y) * width + x];
        for (let y = 0; y < height; y++) {
            out[y * width + x] = Math.round(sum / span);
            sum += temp[clampY(y + radius + 1) * width + x] - temp[clampY(y - radius) * width + x];
        }
    }
    return out;
}

/**
 * 删除与图片四边连通的背景色像素，就地修改 imageData.data 的 alpha。
 * @param {{data: Uint8ClampedArray, width: number, height: number}} imageData
 * @param {{tolerance?: number, feather?: number}} [options]
 * @returns {{removed: number, color: [number, number, number]|null}}
 */
export function removeBackgroundPixels(imageData, options = {}) {
    const data = imageData?.data;
    const width = imageData?.width;
    const height = imageData?.height;
    if (!data || !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
        return { removed: 0, color: null };
    }

    const opts = clampBackgroundOptions(options);
    const { state, removed, color } = buildEdgeMask(data, width, height, opts.tolerance);
    if (!state || removed === 0) return { removed, color };

    const coverage = opts.feather > 0 ? blurMask(state, width, height, opts.feather) : null;
    for (let i = 0; i < width * height; i++) {
        const amount = coverage ? coverage[i] : (state[i] === DONE ? 255 : 0);
        if (amount === 0) continue;
        const p = i * 4;
        if (amount >= 255) {
            data[p] = 0;
            data[p + 1] = 0;
            data[p + 2] = 0;
            data[p + 3] = 0;
            continue;
        }
        const alpha = Math.round(data[p + 3] * (255 - amount) / 255);
        data[p + 3] = alpha;
        if (alpha === 0) {
            data[p] = 0;
            data[p + 1] = 0;
            data[p + 2] = 0;
        }
    }

    return { removed, color };
}
