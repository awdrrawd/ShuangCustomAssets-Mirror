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

let maxConcurrent = DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY;
let activeCount = 0;
/** @type {DownloadTask[]} */
const waiting = [];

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
 * @param {(task: { finish: () => void }) => void} onStart
 */
export function enqueueTextureDownload(onStart) {
    const task = {
        active: false,
        finished: false,
        onStart,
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
 * @template T
 * @param {() => Promise<T>} taskFn
 * @returns {Promise<T>}
 */
export function runTextureDownload(taskFn) {
    return new Promise((resolve, reject) => {
        enqueueTextureDownload((started) => {
            let pending;
            try {
                pending = Promise.resolve(taskFn());
            } catch (error) {
                started.finish();
                reject(error);
                return;
            }
            pending.then(
                value => { started.finish(); resolve(value); },
                error => { started.finish(); reject(error); }
            );
        });
    });
}

/** 当前下载队列状态（用于调试与回归测试） */
export function getTextureDownloadQueueStats() {
    return { active: activeCount, waiting: waiting.length, limit: maxConcurrent };
}
