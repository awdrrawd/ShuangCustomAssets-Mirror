/**
 * 自定义贴图道具 - CDN 多源回退
 * 固定资源（插件自身 CDN）：入口来源优先，失败时依序尝试其余镜像（见 @lib/mirrors.js）
 */

import { getCorsImage } from "@lib/utils.js";
import { ASSET_BASES } from "@lib/mirrors.js";

// 固定资源已解析 URL 缓存（避免每帧重复检测 fallback）
export const _resolvedAssetUrls = new Map();

/**
 * 获取固定资源的可用 URL：按 ASSET_BASES 的顺序依次尝试，第一个确认加载成功的
 * 来源会被缓存；某个来源仍在加载中时先用它（下一帧若失败会自动换下一个）；
 * 全部来源都确认失败时，缓存并返回最后一个来源的 URL 作为兜底。
 * @param {string} filename - 资源文件名（如 SCA_logo.png）
 * @returns {string} 可用的 URL
 */
export function resolveFixedAssetUrl(filename) {
    if (_resolvedAssetUrls.has(filename)) {
        return _resolvedAssetUrls.get(filename);
    }

    let lastUrl = `${ASSET_BASES[0]}/${filename}`;
    for (const base of ASSET_BASES) {
        const url = `${base}/${filename}`;
        lastUrl = url;
        const entry = getCorsImage(url);
        if (entry.failed) {
            continue; // 这个来源已确认失败，尝试下一个
        }
        if (entry.loaded) {
            _resolvedAssetUrls.set(filename, url);
            return url;
        }
        // 仍在加载中：先用这个来源，不提前尝试优先级更低的其余来源
        return url;
    }

    // 所有来源都已确认失败：缓存最后一个来源的 URL，避免之后每帧都重新探测全部来源
    _resolvedAssetUrls.set(filename, lastUrl);
    return lastUrl;
}
