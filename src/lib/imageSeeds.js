import { t } from "../i18n/index.js";
import { registerPrunableCache } from "./cacheGC.js";

/**
 * 「嗅探字节」缓存：动图检测为了判断内容类型，本来就要把整份文件下载下来
 * （见 gifPlayer.js）。如果最后确认它不是动图，这份字节正好可以直接给静态图片
 * 管线使用——用 Blob URL 喂给 <img>，就不用再经网络下载第二遍。
 *
 * 生命周期：
 * - utils.getCorsImage 用掉这份字节、<img> 加载完成后立刻释放（revoke + delete），
 *   图片元素已经拿到解码后的内容，之后不再需要这份压缩数据
 * - 没有被用到的（图层被隐藏、角色离开画面等）交给 cacheGC 按 lastUsed 清理
 * - 同一网址重新嗅探时先释放旧的一份，避免两个 Blob URL 同时存在
 *
 * 条目结构必须满足 cacheGC 的约定：loaded + lastUsed，可选 dispose。
 * @type {Map<string, {loaded: boolean, lastUsed: number, objectUrl: string, dispose: () => void}>}
 */
const _seeds = new Map();
registerPrunableCache(_seeds, t("utils.static_image"));

function revoke(entry) {
    try { URL.revokeObjectURL(entry.objectUrl); } catch (_) { /* 浏览器已在关闭页面等情况 */ }
}

/**
 * 保存已下载的静态图片字节，并返回可直接给 <img> 使用的 Blob URL。
 * @param {string} url - 原图地址（缓存 key，始终用原网址而不是代理地址）
 * @param {ArrayBuffer} buffer
 * @param {string} contentType - 服务器返回的 Content-Type，作为 Blob 类型
 * @returns {string|null} Blob URL；环境不支持时返回 null
 */
export function seedStaticImage(url, buffer, contentType) {
    if (!url || !buffer) return null;
    releaseStaticImageSeed(url);
    let objectUrl;
    try {
        objectUrl = URL.createObjectURL(new Blob([buffer], { type: contentType || "application/octet-stream" }));
    } catch (_) {
        return null;
    }
    _seeds.set(url, {
        loaded: true,
        lastUsed: Date.now(),
        objectUrl,
        dispose() { revoke(this); },
    });
    return objectUrl;
}

/** 读取并刷新使用时间；没有对应字节时返回 null */
export function peekStaticImageSeed(url) {
    const entry = _seeds.get(url);
    if (!entry) return null;
    entry.lastUsed = Date.now();
    return entry.objectUrl;
}

/** 释放某个网址的嗅探字节（加载完成或需要重新下载时调用） */
export function releaseStaticImageSeed(url) {
    const entry = _seeds.get(url);
    if (!entry) return false;
    _seeds.delete(url);
    revoke(entry);
    return true;
}
