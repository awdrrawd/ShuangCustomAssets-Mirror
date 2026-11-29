/**
 * 自定义贴图道具 - CDN 多源回退
 * 固定资源（插件自身 CDN）：入口来源优先，失败时依序尝试其余镜像（见 @lib/mirrors.js）
 */

import { getCorsImage } from "@lib/utils.js";
import { ASSET_BASES } from "@lib/mirrors.js";
import { createFixedAssetResolver } from "@lib/fixedAsset.mjs";

// 固定资源已解析 URL 缓存（避免每帧重复检测 fallback）
export const _resolvedAssetUrls = new Map();

// 固定资源是小 PNG，镜像链又是串行的：用更短超时，避免一个黑洞源拖住后续镜像 15s。
export const FIXED_ASSET_TIMEOUT_MS = 5000;

const getFixedAssetImage = url => getCorsImage(url, undefined, false, FIXED_ASSET_TIMEOUT_MS);
const resolveFixedAsset = createFixedAssetResolver(ASSET_BASES, getFixedAssetImage, _resolvedAssetUrls);

/**
 * 获取固定资源的可用 URL：按 ASSET_BASES 的顺序依次尝试，第一个确认加载成功的
 * 来源会被缓存；某个来源仍在加载中时先用它（下一帧若失败会自动换下一个）；
 * 全部来源都确认失败时，缓存并返回最后一个来源的 URL 作为兜底。
 * @param {string} filename - 资源文件名（如 SCA_logo.png）
 * @returns {string} 可用的 URL
 */
export function resolveFixedAssetUrl(filename) {
    return resolveFixedAsset(filename);
}
