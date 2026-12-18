/**
 * 贴图网络下载队列。
 *
 * 进入人多房间时，数十上百个自定义贴图往往会在同一帧被渲染管线读到；
 * 如果每个都立刻发请求，会一次把所有下载挤到网络和主线程上。这里提供
 * 一组全局共享的下载单元：静态 <img> 请求与动图嗅探 fetch 共用同一个上限，
 * 任一任务结束后立刻从等待队列取出下一个。
 */
import { getSettings } from "./settingsStorage.js";

export const DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY = 4;
export const MIN_TEXTURE_DOWNLOAD_CONCURRENCY = 1;
export const MAX_TEXTURE_DOWNLOAD_CONCURRENCY = 16;
/** 下载超时后的最大重试次数（回到队列末尾） */
export const DEFAULT_TEXTURE_DOWNLOAD_RETRIES = 3;

let maxConcurrent = DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY;
let activeCount = 0;
/** @type {DownloadTaskHandle[]} */
const waiting = [];

/**
 * @typedef {object} DownloadTaskHandle
 * @property {boolean} active
 * @property {boolean} finished
 * @property {number} retries
 * @property {number} maxRetries
 * @property {(task: DownloadTaskHandle) => void} onStart
 * @property {() => boolean} canRetry
 * @property {() => boolean} retry
 * @property {() => void} finish
 */

/** 把设置值规范化为 1–16 的整数，无效值回退默认 4 */
export function normalizeTextureDownloadConcurrency(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY;
    return Math.max(
        MIN_TEXTURE_DOWNLOAD_CONCURRENCY,
        Math.min(MAX_TEXTURE_DOWNLOAD_CONCURRENCY, Math.round(num))
    );
}

export function getTextureDownloadConcurrency() {
    return maxConcurrent;
}

function normalizeRetryCount(value) {
    if (value === undefined || value === null) return DEFAULT_TEXTURE_DOWNLOAD_RETRIES;
    const num = Number(value);
    if (!Number.isFinite(num)) return DEFAULT_TEXTURE_DOWNLOAD_RETRIES;
    return Math.max(0, Math.floor(num));
}

/** 更新全局并发上限；调大后立刻从等待队列启动更多任务 */
export function setTextureDownloadConcurrency(value) {
    const next = normalizeTextureDownloadConcurrency(value);
    if (next !== maxConcurrent) {
        maxConcurrent = next;
        pump();
    }
    return maxConcurrent;
}

/** 从玩家设置读取并应用并发上限（设置恢复/导入后也能生效） */
export function syncTextureDownloadConcurrency() {
    let configured = DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY;
    try {
        configured = getSettings().textureDownloadConcurrency;
    } catch (_) { /* 设置不可读时使用默认值 */ }
    return setTextureDownloadConcurrency(configured);
}

function pump() {
    while (activeCount < maxConcurrent && waiting.length > 0) {
        const task = waiting.shift();
        if (task.finished) continue;
        activeCount++;
        task.active = true;
        try {
            task.onStart(task);
        } catch (_) {
            task.finish();
        }
    }
}

/**
 * 申请一个下载单元。获得单元时同步调用 onStart(task)，调用方必须调用
 * task.finish() 释放；若任务仍在等待队列中，finish() 会直接将其移出队列。
 * 任务超时时可在仍处于 active 状态时调用 task.retry()：释放当前下载单元，
 * 并把同一个任务放回等待队列末尾，最多重试 maxRetries 次（默认 3 次）。
 * @param {(task: DownloadTaskHandle) => void} onStart
 * @param {{ maxRetries?: number }} [options]
 */
export function enqueueTextureDownload(onStart, options = {}) {
    const maxRetries = normalizeRetryCount(options.maxRetries);
    const task = {
        active: false,
        finished: false,
        retries: 0,
        maxRetries,
        onStart,
        canRetry() {
            return !task.finished && task.retries < task.maxRetries;
        },
        retry() {
            if (!task.canRetry()) return false;
            task.retries++;
            if (task.active) {
                task.active = false;
                activeCount--;
                waiting.push(task);
                pump();
            } else {
                const index = waiting.indexOf(task);
                if (index >= 0) {
                    waiting.splice(index, 1);
                    waiting.push(task);
                }
            }
            return true;
        },
        finish() {
            if (task.finished) return;
            task.finished = true;
            if (task.active) {
                task.active = false;
                activeCount--;
                pump();
            } else {
                const index = waiting.indexOf(task);
                if (index >= 0) waiting.splice(index, 1);
            }
        },
    };
    waiting.push(task);
    pump();
    return task;
}

/**
 * 把「返回 Promise」的任务接入下载队列；任务完成或失败后自动释放下载单元。
 * 默认只对超时错误（TEXTURE_DOWNLOAD_TIMEOUT）回调队列重试：释放当前下载单元，
 * 等其它等待任务排完后再从队列末尾重新获得下载单元；404/解析失败等其它错误不重试。
 * @template T
 * @param {() => Promise<T>} taskFn
 * @param {{ maxRetries?: number }} [options]
 * @returns {Promise<T>}
 */
export function runTextureDownload(taskFn, options = {}) {
    const retryOn = typeof options.retryOn === "function"
        ? options.retryOn
        : (error) => error?.code === "TEXTURE_DOWNLOAD_TIMEOUT";
    return new Promise((resolve, reject) => {
        enqueueTextureDownload((started) => {
            let pending;
            const onFailure = (error) => {
                if (started.finished) return;
                if (retryOn(error, started) && started.retry()) return;
                started.finish();
                reject(error);
            };
            try {
                pending = Promise.resolve(taskFn());
            } catch (error) {
                onFailure(error);
                return;
            }
            pending.then(
                value => {
                    if (started.finished) return;
                    started.finish();
                    resolve(value);
                },
                onFailure
            );
        }, options);
    });
}

/** 当前下载队列状态（用于调试与回归测试） */
export function getTextureDownloadQueueStats() {
    return { active: activeCount, waiting: waiting.length, limit: maxConcurrent };
}
