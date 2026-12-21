/**
 * 自定义贴图道具 - 贴图显示状态
 * 供渲染与「隐藏部位异常保护」共用，确保两边对「这张贴图是否真的画出来了」判断一致。
 */

import { getPoseKey, MAX_TEXTURE_COUNT } from "./constants.js";
import { MIRRORS } from "@lib/mirrors.js";
import { resolveFixedAssetUrl } from "./cdnFallback.js";
import { sanitizeRenderParams } from "./textureValidation.js";
import { getCorsImage } from "@lib/utils.js";
import { getCutoutCanvas } from "@lib/backgroundRemoval.js";
import { getAnimatedImage, resolveAnimatedFrame } from "@lib/gifPlayer.js";
import { resolveMaskPlan as buildMaskPlan, isMaskTooLarge, mergeMaskStatus } from "@lib/textureMask.mjs";
import { isUrlAllowed, getAnimatedImageEnabled } from "./settings.js";

/**
 * 解析当前姿势下的有效渲染参数
 * 通过 getPoseKey 生成姿势组合键，在 PoseSettings 中查找对应的独立配置
 * - 找到且 enabled=true：用独立配置覆盖全局（未设置的字段回退到全局）
 * - 未找到或未启用：使用全局配置
 * @param {object} texture - 贴图配置（含 PoseSettings）
 * @param {string[]} drawPose - C.DrawPose 数组
 * @returns {object} 合并后的渲染参数
 */
export function resolvePoseParams(texture, drawPose) {
    const base = sanitizeRenderParams(texture);

    const poseKey = getPoseKey(drawPose);
    if (!poseKey) return base;

    const ps = texture.PoseSettings?.[poseKey];
    if (!ps || ps.enabled !== true) return base;

    return { ...base, ...sanitizeRenderParams(ps, true) };
}

/**
 * 把贴图 URL 解析成实际要请求的地址。
 * 插件自身 CDN 的固定资源（命中 MIRRORS 任一来源）在当前来源失败时回退到其余镜像；
 * 其余 URL 原样返回。旧存档里写入的网址（如徽章贴图）即使不是当前入口来源，
 * 只要命中 MIRRORS 中任一来源也会被识别，继续享有多源回退。
 * 渲染、状态判断与「贴图刷新」都走同一份解析，避免各自判断出不同地址。
 * @param {string} url
 * @returns {string}
 */
export function resolveTextureImageUrl(url) {
    if (typeof url !== "string") return "";
    for (const { origin } of MIRRORS) {
        const prefix = origin + "/";
        if (url.startsWith(prefix)) {
            return resolveFixedAssetUrl(url.substring(prefix.length));
        }
    }
    return url;
}

/** 解析当前参数对应的蒙版计划（域名检查 + URL 解析 + 模式归一化），供渲染/状态/刷新共用 */
export function resolveMaskPlan(params) {
    return buildMaskPlan(params, { resolveUrl: resolveTextureImageUrl, isAllowed: isUrlAllowed });
}

/**
 * 读取蒙版图片当前状态。
 * - 静态图复用 getCorsImage；多帧 GIF/APNG 固定取第 0 帧（resolveAnimatedFrame）
 * - 未配置返回 none；域名不可信返回 untrusted；超限返回 too_large
 * @param {object} params - resolvePoseParams 之后的渲染参数
 * @param {() => void} [onReady] - 尚未加载完成时注册一次完成回调
 * @returns {{ plan: object, state: "none"|"untrusted"|"loading"|"failed"|"too_large"|"ready", url?: string, image?: CanvasImageSource, width?: number, height?: number, animated?: boolean }}
 */
export function getMaskImage(params, onReady) {
    const plan = resolveMaskPlan(params);
    if (!plan.configured) return { plan, state: "none" };
    if (!plan.allowed) return { plan, state: "untrusted" };
    const url = plan.url;

    // 先嗅探/解码动图：多帧蒙版固定取第 0 帧；静态图会种下字节给 getCorsImage 复用
    const animation = getAnimatedImage(url, onReady, true);
    if (!animation.loaded) return { plan, state: "loading", url };
    if (animation.error) return { plan, state: "failed", url };
    if (!animation.failed) {
        const frame = animation.isAnimated ? resolveAnimatedFrame(animation, 0) : null;
        const image = frame ? frame.canvas : animation.frames[0]?.canvas;
        if (!image) return { plan, state: frame?.pending ? "loading" : "failed", url };
        const width = animation.width || image.width;
        const height = animation.height || image.height;
        if (isMaskTooLarge(width, height)) return { plan, state: "too_large", url, width, height };
        return { plan, state: "ready", url, image, width, height, animated: animation.isAnimated };
    }

    const entry = getCorsImage(url, onReady, true);
    if (entry.failed) return { plan, state: "failed", url };
    if (!entry.loaded || !entry.img.complete || entry.img.naturalWidth <= 0) return { plan, state: "loading", url };
    const width = entry.img.naturalWidth;
    const height = entry.img.naturalHeight;
    if (isMaskTooLarge(width, height)) return { plan, state: "too_large", url, width, height };
    return { plan, state: "ready", url, image: entry.img, width, height, animated: false };
}

/** 当前玩家屏蔽名单（贴图显示与列表预览共用同一份） */
export function getBlockedPlayers() {
    try {
        const s = Player?.ExtensionSettings?.ShuangCustomAssets;
        return Array.isArray(s?.blockedPlayers) ? s.blockedPlayers : [];
    } catch (_) {
        return [];
    }
}

/**
 * 这张贴图是否因玩家屏蔽而不会显示。
 * 贴图来源者、最近配置者、以及当前角色本人的 MemberNumber 都在屏蔽名单时跳过。
 * @param {object} texture
 * @param {object} character - 当前绘制/预览的角色
 * @param {number[]} [blockedPlayers]
 */
export function isTextureBlocked(texture, character, blockedPlayers = getBlockedPlayers()) {
    if (!blockedPlayers.length) return false;
    const texSource = texture?.TextureURLSource || 0;
    const texConfig = texture?.CurrentConfigurator || 0;
    return blockedPlayers.includes(character?.MemberNumber) ||
        (texSource > 0 && blockedPlayers.includes(texSource)) ||
        (texConfig > 0 && blockedPlayers.includes(texConfig));
}

/**
 * 判断一张贴图当前实际会显示成什么状态：
 * - "none"    未配置 URL、Visible=false 或已被屏蔽：本来就不该显示，不算异常
 * - "ready"   已通过域名检查且图片/动图已就绪
 * - "loading" 仍在下载或解析
 * - "failed"  域名不可信、图片加载失败、GIF 解码失败或内容为空
 * 玩家屏蔽不在这里判断：调用方应先排除被屏蔽的贴图，避免把「主动不看」当成加载异常。
 * @param {object} texture
 * @param {string[]} drawPose
 * @returns {"none"|"ready"|"loading"|"failed"}
 */
export function getTextureStatus(texture, drawPose) {
    const params = resolvePoseParams(texture, drawPose);
    if (!params.TextureURL || params.Visible === false) return "none";
    if (!isUrlAllowed(params.TextureURL)) return "failed";

    const imageUrl = resolveTextureImageUrl(params.TextureURL);

    let textureStatus = "ready";
    const animation = getAnimatedImage(imageUrl, undefined, getAnimatedImageEnabled());
    if (animation.error) {
        textureStatus = "failed";
    } else if (!animation.loaded) {
        textureStatus = "loading";
    } else if (!animation.failed) {
        textureStatus = animation.isAnimated
            ? (animation.frames.length > 0 ? "ready" : "failed")
            : (animation.frames[0] ? "ready" : "failed");
    } else {
        // 内容不是动图（或动图解析器不可用）：交还给静态图片管线
        const image = getCorsImage(imageUrl, undefined, true);
        if (image.failed) textureStatus = "failed";
        else if (!image.loaded || !image.img.complete || image.img.naturalWidth <= 0) textureStatus = "loading";
        else if (params.RemoveBackground === true) {
            // 去背处理中同样算 loading：否则 HideOnlyWhenReady 会在处理完成前就隐藏原服装
            const cutout = getCutoutCanvas(imageUrl);
            textureStatus = cutout.loaded ? "ready" : "loading";
        }
    }

    if (!params.MaskURL) return textureStatus;
    const mask = getMaskImage(params);
    return mergeMaskStatus(textureStatus, mask.state, mask.plan.configured);
}

/**
 * 「隐藏部位异常保护」：所有应当显示的贴图都就绪时，才允许隐藏游戏原本的服装。
 * 没有配置任何可显示贴图时返回 true（不阻止用户纯用隐藏功能）。
 * @param {object} item
 * @param {object} character - 需要包含 DrawPose 与 MemberNumber
 * @returns {boolean}
 */
export function allTexturesReadyForHide(item, character) {
    if (!character) return true;
    const textures = item?.Property?.Textures;
    if (!Array.isArray(textures)) return true;

    const blockedPlayers = getBlockedPlayers();
    for (const texture of textures.slice(0, MAX_TEXTURE_COUNT)) {
        if (!texture) continue;
        const status = getTextureStatus(texture, character.DrawPose);
        // 本来就不显示的贴图（未配置 URL、玩家手动隐藏）不参与保护：它们没有可等待的内容
        if (status === "none") continue;
        // 被屏蔽的贴图同样不会显示：与加载失败一样保留原服装，避免衣服被隐藏却什么都没画出来
        if (isTextureBlocked(texture, character, blockedPlayers)) return false;
        if (status !== "ready") return false;
    }
    return true;
}
