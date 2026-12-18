import { getSettings } from "./settingsStorage.js";
import { runTextureDownload, syncTextureDownloadConcurrency } from "./downloadQueue.js";

export const DEFAULT_MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const DEFAULT_MAX_FRAME_PIXELS = 4096 * 4096;
export const DEFAULT_MAX_ANIMATION_PIXELS = 32 * 1024 * 1024;
export const DEFAULT_MAX_ANIMATION_FRAMES = 300;
export const DEFAULT_IMAGE_TIMEOUT_MS = 60000;

/** 从设置读取当前图片加载超时（毫秒） */
export function getImageTimeoutMs() { return cfg().timeoutMs; }

/** 从设置读取图片加载限制（默认关闭） */
function cfg() {
    const s = getSettings();
    return {
        enabled: s.imageLimitsEnabled === true,
        maxImageBytes: s.imageLimitMaxBytes ?? DEFAULT_MAX_IMAGE_BYTES,
        maxFramePixels: s.imageLimitMaxFramePixels ?? DEFAULT_MAX_FRAME_PIXELS,
        maxAnimationPixels: s.imageLimitMaxAnimationPixels ?? DEFAULT_MAX_ANIMATION_PIXELS,
        maxAnimationFrames: s.imageLimitMaxAnimationFrames ?? DEFAULT_MAX_ANIMATION_FRAMES,
        timeoutMs: s.imageLimitTimeoutMs ?? DEFAULT_IMAGE_TIMEOUT_MS,
    };
}

export function checkImageBudget(width, height, frames = 1) {
    const c = cfg();
    if (!c.enabled) return;
    if (![width, height, frames].every(n => Number.isSafeInteger(n) && n > 0)
        || width * height > c.maxFramePixels
        || frames > c.maxAnimationFrames
        || width * height * frames > c.maxAnimationPixels) {
        throw new Error("Image exceeds decoding limits");
    }
}

let downloadsEnabled = true;
let downloadGeneration = 0;
const downloads = new Set();

export function setTextureDownloadsEnabled(enabled) {
    downloadsEnabled = enabled;
    if (!enabled) {
        downloadGeneration++;
        for (const controller of downloads) controller.abort();
    }
}

/**
 * 下载一张图片，同时带回服务器声明的 Content-Type。
 * 静态回退需要把原始字节交给静态管线时（见 imageSeeds.js），Blob 的类型必须正确，
 * 否则部分浏览器会拒绝把它解码成图片，所以这里不丢掉响应头。
 * @param {string} url
 * @param {{ maxRetries?: number }} [options] - 下载超时后回到队列末尾的重试参数
 * @returns {Promise<{buffer: ArrayBuffer, contentType: string}>}
 */
export async function fetchImageAsset(url, options = {}) {
    const disabled = () => {
        const error = new Error("Texture loading disabled");
        error.name = "AbortError";
        return error;
    };
    if (!downloadsEnabled) throw disabled();
    // 等待队列期间如果开关被关掉（即使之后又立刻打开），旧任务一律作废。
    const generation = downloadGeneration;
    syncTextureDownloadConcurrency();
    return runTextureDownload(async () => {
        if (!downloadsEnabled || generation !== downloadGeneration) throw disabled();
        const { enabled, maxImageBytes, timeoutMs } = cfg();
        const controller = new AbortController();
        downloads.add(controller);
        // 超时只从真正获得下载单元时开始算；在队列中等待的时间不消耗单张图片的下载超时。
        let timedOut = false;
        const timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, timeoutMs);
        try {
            const response = await fetch(url, { mode: "cors", credentials: "omit", signal: controller.signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            if (enabled && Number(response.headers.get("content-length")) > maxImageBytes) throw new Error("Image too large");
            const reader = response.body.getReader();
            const chunks = [];
            let length = 0;
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                length += value.byteLength;
                if (enabled && length > maxImageBytes) throw new Error("Image too large");
                chunks.push(value);
            }
            const bytes = new Uint8Array(length);
            let offset = 0;
            for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
            return { buffer: bytes.buffer, contentType: response.headers.get("Content-Type") || "" };
        } catch (error) {
            if (timedOut) {
                const timeoutError = new Error(`Texture download timed out after ${timeoutMs}ms`);
                timeoutError.name = "AbortError";
                timeoutError.code = "TEXTURE_DOWNLOAD_TIMEOUT";
                timeoutError.timeoutMs = timeoutMs;
                timeoutError.cause = error;
                throw timeoutError;
            }
            // 关闭贴图下载时 active fetch 会被 controller.abort() 中断；统一归类为 disabled，
            // 避免调用方把它误当成超时或解析失败。
            if (!downloadsEnabled || generation !== downloadGeneration) throw disabled();
            throw error;
        } finally {
            downloads.delete(controller);
            clearTimeout(timer);
            controller.abort();
        }
    }, options);
}

/** 只要字节的简化版本（保持旧接口） */
export async function fetchImageBuffer(url) {
    return (await fetchImageAsset(url)).buffer;
}

/** Read PNG dimensions and acTL before UPNG allocates decompressed frame buffers. */
export function inspectPng(buffer) {
    const view = new DataView(buffer);
    const width = view.getUint32(16), height = view.getUint32(20);
    let frames = 1;
    for (let offset = 8; offset + 12 <= buffer.byteLength;) {
        const size = view.getUint32(offset);
        if (offset + size + 12 > buffer.byteLength) throw new Error("Invalid PNG chunk");
        if (view.getUint32(offset + 4) === 0x6163544c) frames = view.getUint32(offset + 8);
        if (view.getUint32(offset + 4) === 0x6663544c) {
            if (size !== 26) throw new Error("Invalid PNG frame control");
            const frameWidth = view.getUint32(offset + 12), frameHeight = view.getUint32(offset + 16);
            checkImageBudget(frameWidth, frameHeight);
            if (view.getUint32(offset + 20) + frameWidth > width
                || view.getUint32(offset + 24) + frameHeight > height) throw new Error("Invalid PNG frame bounds");
        }
        offset += size + 12;
    }
    checkImageBudget(width, height, frames);
    return { width, height, frames };
}
