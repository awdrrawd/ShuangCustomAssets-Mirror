/**
 * 静态贴图背景移除：异步处理 + 全局缓存。
 *
 * 只在图层开启 RemoveBackground 时使用；结果按「算法版本 + URL + 容差 + 羽化」
 * 缓存为 canvas，同一张图在多个图层/多个角色之间只处理一次。
 * 处理失败（例如图床没有 CORS）时回退原图，不影响正常显示。
 */

import {
    CUTOUT_ALGORITHM_VERSION,
    MAX_CUTOUT_SIDE,
    MAX_CUTOUT_PIXELS,
    DEFAULT_CUTOUT_TOLERANCE,
    DEFAULT_CUTOUT_FEATHER,
    clampBackgroundOptions,
    removeBackgroundPixels
} from "./backgroundRemovalCore.mjs";
import { getCorsImage, Logger } from "./utils.js";
import { registerPrunableCache } from "./cacheGC.js";
import { getSettings } from "./settingsStorage.js";
import { queueOneShotRefresh } from "./refreshScheduler.js";

/** 缓存总预算；单张图另有 4M 像素/2048px 上限 */
const MAX_CUTOUT_CACHE_BYTES = 48 * 1024 * 1024;

/** @type {Map<string, {
 *   url: string, key: string, options: {tolerance: number, feather: number},
 *   canvas: HTMLCanvasElement|null, loaded: boolean, failed: boolean, lastUsed: number,
 *   bytes: number, version: number, _started: boolean, _scheduled: boolean,
 *   _waiters: Set<object>
 * }>} */
const _cutoutCache = new Map();
let _registered = false;
let _generation = 0;

function ensureRegistered() {
    if (_registered) return;
    _registered = true;
    registerPrunableCache(_cutoutCache, "背景移除");
}

/** 当前全局设置下的处理参数；容差/羽化是全局设置，不写进每个贴图属性 */
function getBackgroundRemovalOptions() {
    const settings = getSettings();
    return clampBackgroundOptions({
        tolerance: Number.isFinite(settings.backgroundRemovalTolerance)
            ? settings.backgroundRemovalTolerance
            : DEFAULT_CUTOUT_TOLERANCE,
        feather: Number.isFinite(settings.backgroundRemovalFeather)
            ? settings.backgroundRemovalFeather
            : DEFAULT_CUTOUT_FEATHER
    });
}

function cacheKey(url, options) {
    return `${CUTOUT_ALGORITHM_VERSION}\u0000${url}\u0000${options.tolerance}\u0000${options.feather}`;
}

function notify(entry) {
    if (entry._waiters.size === 0) return;
    for (const character of entry._waiters) queueOneShotRefresh(character);
    entry._waiters.clear();
}

function failEntry(entry, error) {
    if (_cutoutCache.get(entry.key) !== entry) return;
    entry.loaded = true;
    entry.failed = true;
    entry.canvas = null;
    entry.bytes = 0;
    notify(entry);
    Logger.warn(`[ShuangAssets] 背景移除失败，已回退原图: ${entry.url}`, error ?? "");
}

function enforceCacheBudget(keep) {
    let total = 0;
    const ready = [];
    for (const entry of _cutoutCache.values()) {
        if (!entry.loaded || !entry.canvas) continue;
        total += entry.bytes;
        ready.push(entry);
    }
    if (total <= MAX_CUTOUT_CACHE_BYTES) return;
    ready.sort((a, b) => a.lastUsed - b.lastUsed);
    for (const entry of ready) {
        if (total <= MAX_CUTOUT_CACHE_BYTES) break;
        if (entry === keep) continue;
        _cutoutCache.delete(entry.key);
        total -= entry.bytes;
    }
}

function processEntry(entry) {
    if (entry.loaded || _cutoutCache.get(entry.key) !== entry) return;
    if (typeof document === "undefined") return failEntry(entry, new Error("document unavailable"));
    const source = getCorsImage(entry.url, undefined, true);
    if (source.failed) return failEntry(entry, new Error("source image failed"));
    if (!source.loaded) return;
    if (!source.img.complete || source.img.naturalWidth <= 0) {
        return failEntry(entry, new Error("source image has no pixels"));
    }

    const sourceWidth = source.img.naturalWidth;
    const sourceHeight = source.img.naturalHeight;
    const scale = Math.min(
        1,
        MAX_CUTOUT_SIDE / sourceWidth,
        MAX_CUTOUT_SIDE / sourceHeight,
        Math.sqrt(MAX_CUTOUT_PIXELS / (sourceWidth * sourceHeight))
    );
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return failEntry(entry, new Error("2d context unavailable"));

    let imageData;
    try {
        ctx.drawImage(source.img, 0, 0, width, height);
        imageData = ctx.getImageData(0, 0, width, height);
    } catch (error) {
        // 图床没有返回 CORS 头 / canvas 被污染时只能回退原图
        return failEntry(entry, error);
    }

    let result;
    try {
        result = removeBackgroundPixels(imageData, entry.options);
        ctx.putImageData(imageData, 0, 0);
    } catch (error) {
        return failEntry(entry, error);
    }

    // 处理期间可能被设置变更 / 刷新按钮清掉，旧结果不要覆盖新条目
    if (_cutoutCache.get(entry.key) !== entry) return;

    entry.canvas = canvas;
    entry.loaded = true;
    entry.failed = false;
    entry.bytes = width * height * 4;
    entry.version = ++_generation;
    entry.lastUsed = Date.now();
    notify(entry);
    enforceCacheBudget(entry);
    if (result.removed > 0) {
        Logger.info(`[ShuangAssets] 背景移除完成: ${result.removed} 像素 (${width}x${height})`);
    }
}

function scheduleEntry(entry) {
    if (entry.loaded || entry._scheduled) return;
    entry._scheduled = true;
    setTimeout(() => {
        entry._scheduled = false;
        processEntry(entry);
    }, 0);
}

function startEntry(entry) {
    if (entry._started) return;
    entry._started = true;
    const source = getCorsImage(entry.url, () => scheduleEntry(entry), true);
    if (source.failed) failEntry(entry, new Error("source image failed"));
    else if (source.loaded) scheduleEntry(entry);
}

/**
 * 取得一张已去背的 canvas；未就绪时返回 pending 条目，并登记角色重绘。
 * @param {string} url - 已解析的最终图片地址
 * @param {object|null} [character] - 需要重绘的角色（可选）
 */
export function getCutoutCanvas(url, character = null) {
    ensureRegistered();
    const options = getBackgroundRemovalOptions();
    const key = cacheKey(url, options);
    let entry = _cutoutCache.get(key);
    if (!entry) {
        entry = {
            url,
            key,
            options: { ...options },
            canvas: null,
            loaded: false,
            failed: false,
            lastUsed: Date.now(),
            bytes: 0,
            version: 0,
            _started: false,
            _scheduled: false,
            _waiters: new Set()
        };
        _cutoutCache.set(key, entry);
        startEntry(entry);
    }
    entry.lastUsed = Date.now();
    if (character && !entry.loaded) entry._waiters.add(character);
    return entry;
}

/** 丢弃某个 URL 的所有处理结果（刷新按钮 / URL 变化时使用） */
export function resetCutout(url) {
    let removed = 0;
    for (const [key, entry] of _cutoutCache) {
        if (entry.url !== url) continue;
        _cutoutCache.delete(key);
        removed++;
    }
    return removed;
}

/** 设置里的容差 / 羽化变化后，所有旧结果都失效 */
export function clearCutoutCache() {
    _cutoutCache.clear();
}
