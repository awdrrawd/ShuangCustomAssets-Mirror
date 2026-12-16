/**
 * 自定义贴图道具 - 贴图显示状态
 * 供渲染与「隐藏部位异常保护」共用，确保两边对「这张贴图是否真的画出来了」判断一致。
 */

import {
    BLINK_STATE_KEY, EXPRESSION_STATE_PREFIX, getPoseKey, makeExpressionStateKey, MAX_TEXTURE_COUNT
} from "./constants.js";
import { state } from "./state.js";
import { MIRRORS } from "@lib/mirrors.js";
import { resolveFixedAssetUrl } from "./cdnFallback.js";
import { sanitizeRenderParams } from "./textureValidation.js";
import { getCorsImage } from "@lib/utils.js";
import { getCutoutCanvas } from "@lib/backgroundRemoval.js";
import { getAnimatedImage } from "@lib/gifPlayer.js";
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

// 表情状态合并顺序：标准组按游戏菜单顺序，自定义模组组按名称排在后面，眨眼最后覆盖
const STANDARD_EXPRESSION_GROUP_ORDER = ["Eyebrows", "Eyes", "Eyes2", "Mouth", "Blush", "Fluids", "Emoticon", "Pussy"];

function parseStateKey(key) {
    if (key === BLINK_STATE_KEY) return { isBlink: 1, groupRank: 999, group: "", value: "" };
    if (typeof key === "string" && key.startsWith(EXPRESSION_STATE_PREFIX)) {
        const rest = key.slice(EXPRESSION_STATE_PREFIX.length);
        const sep = rest.indexOf(":");
        if (sep >= 0) {
            const group = rest.slice(0, sep), value = rest.slice(sep + 1);
            const rank = STANDARD_EXPRESSION_GROUP_ORDER.indexOf(group);
            return { isBlink: 0, groupRank: rank >= 0 ? rank : 100, group, value };
        }
    }
    return { isBlink: 2, groupRank: 999, group: String(key), value: "" };
}

function compareStateKeys(a, b) {
    const pa = parseStateKey(a), pb = parseStateKey(b);
    if (pa.isBlink !== pb.isBlink) return pa.isBlink - pb.isBlink;
    if (pa.groupRank !== pb.groupRank) return pa.groupRank - pb.groupRank;
    if (pa.group !== pb.group) return pa.group < pb.group ? -1 : 1;
    if (pa.value !== pb.value) return pa.value < pb.value ? -1 : 1;
    return 0;
}

function sortStateKeys(keys) {
    return [...new Set(keys.filter(key => typeof key === "string" && key))].sort(compareStateKeys);
}

/**
 * 收集角色当前外观里所有组级表情组的值（如 "Expression:Eyes:Shy"）。
 * 不硬编码游戏表情表：任何带 AllowExpression 的外观组（含模组自定义组）都会被动态读取。
 * @param {object} character
 * @returns {string[]} 排序后的状态键
 */
export function collectExpressionStateKeys(character) {
    const keys = [];
    const appearance = Array.isArray(character?.Appearance) ? character.Appearance : [];
    for (const item of appearance) {
        const group = item?.Asset?.Group;
        const allowed = group?.AllowExpression;
        if (!Array.isArray(allowed) || allowed.length === 0) continue;
        const value = item?.Property?.Expression;
        if (typeof value !== "string" || value.length === 0) continue;
        if (typeof group.Name !== "string" || !group.Name) continue;
        keys.push(makeExpressionStateKey(group.Name, value));
    }
    return sortStateKeys(keys);
}

/** 编辑状态绑定时，当前被编辑的状态在本地预览中视为已命中 */
function getPreviewStateKey(character) {
    if (!state?.stateEditing || state.currentEditTexture < 0) return null;
    if (typeof CharacterGetCurrent !== "function" || CharacterGetCurrent() !== character) return null;
    return state.stateEditing;
}

/**
 * 解析混合了姿势与状态绑定的渲染参数：
 * 全局 → 当前姿势设置 → 命中的表情状态（按固定组顺序）→ 眨眼状态（仅眨眼画布）。
 * 未启用（enabled !== true）的状态条目不会生效。
 * @param {object} texture
 * @param {string[]} drawPose
 * @param {string[]} [activeStateKeys]
 * @param {{blink?: boolean, forceKey?: string, forceBlink?: boolean}} [options]
 * @returns {object}
 */
export function resolveTextureParams(texture, drawPose, activeStateKeys = [], options = {}) {
    let params = resolvePoseParams(texture, drawPose);
    const settings = texture?.StateSettings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return params;

    const applyEntry = (entry, force = false) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
        if (!force && entry.enabled !== true) return;
        params = { ...params, ...sanitizeRenderParams(entry, true) };
    };

    for (const key of sortStateKeys(activeStateKeys)) {
        if (key === BLINK_STATE_KEY) continue;
        applyEntry(settings[key]);
    }
    if (options.blink) applyEntry(settings[BLINK_STATE_KEY], options.forceBlink === true);
    else if (options.forceBlink === true) applyEntry(settings[BLINK_STATE_KEY], true);
    if (options.forceKey && options.forceKey !== BLINK_STATE_KEY) applyEntry(settings[options.forceKey], true);
    return params;
}

/**
 * 按角色当前状态解析渲染参数（渲染、隐藏保护、刷新悬浮球、列表预览共用）。
 * @param {object} texture
 * @param {object} character
 * @param {{blink?: boolean}} [options]
 * @returns {object}
 */
export function resolveCharacterParams(texture, character, options = {}) {
    const blink = options.blink === true;
    const activeKeys = collectExpressionStateKeys(character);
    const previewKey = getPreviewStateKey(character);
    const resolveOptions = { blink };
    if (previewKey === BLINK_STATE_KEY) resolveOptions.forceBlink = true;
    else if (previewKey) resolveOptions.forceKey = previewKey;
    return resolveTextureParams(texture, character?.DrawPose, activeKeys, resolveOptions);
}

/** 比较两份已解析参数是否实际改变画面（用于决定眨眼是否需要独立渲染） */
export function renderParamsEqual(a, b) {
    const fields = ["TextureURL", "OffsetX", "OffsetY", "ScaleX", "ScaleY", "Rotation", "Opacity", "Visible", "MirrorH", "MirrorV", "RemoveBackground"];
    return fields.every(field => a?.[field] === b?.[field]);
}

/** 是否配置了启用的眨眼状态绑定 */
export function hasEnabledBlinkState(texture) {
    return texture?.StateSettings?.[BLINK_STATE_KEY]?.enabled === true;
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
export function getTextureStatusFromParams(params) {
    if (!params || !params.TextureURL || params.Visible === false) return "none";
    if (!isUrlAllowed(params.TextureURL)) return "failed";

    const imageUrl = resolveTextureImageUrl(params.TextureURL);

    const animation = getAnimatedImage(imageUrl, undefined, getAnimatedImageEnabled());
    if (animation.error) return "failed";
    if (!animation.loaded) return "loading";
    if (!animation.failed) {
        if (animation.isAnimated) return animation.frames.length > 0 ? "ready" : "failed";
        return animation.frames[0] ? "ready" : "failed";
    }

    // 内容不是动图（或动图解析器不可用）：交还给静态图片管线
    const image = getCorsImage(imageUrl, undefined, true);
    if (image.failed) return "failed";
    if (!image.loaded || !image.img.complete || image.img.naturalWidth <= 0) return "loading";
    // 去背处理中同样算 loading：否则 HideOnlyWhenReady 会在处理完成前就隐藏原服装
    if (params.RemoveBackground === true) {
        const cutout = getCutoutCanvas(imageUrl);
        if (!cutout.loaded) return "loading";
    }
    return "ready";
}

/** 兼容旧签名：只按姿势解析（不带角色表情/眨眼状态） */
export function getTextureStatus(texture, drawPose) {
    return getTextureStatusFromParams(resolvePoseParams(texture, drawPose));
}

/** 按角色当前表情/眨眼状态判断贴图状态 */
export function getTextureStatusForCharacter(texture, character, options = {}) {
    return getTextureStatusFromParams(resolveCharacterParams(texture, character, options));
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
        const parameterVariants = [resolveCharacterParams(texture, character, { blink: false })];
        // 眨眼帧不会触发 CharacterRefresh，必须在正常判断时就确认眨眼变体也已就绪
        if (hasEnabledBlinkState(texture)) parameterVariants.push(resolveCharacterParams(texture, character, { blink: true }));
        for (const params of parameterVariants) {
            const status = getTextureStatusFromParams(params);
            // 本来就不显示的贴图（未配置 URL、玩家手动隐藏、眨眼时主动隐藏）不参与保护
            if (status === "none") continue;
            // 被屏蔽的贴图同样不会显示：与加载失败一样保留原服装，避免衣服被隐藏却什么都没画出来
            if (isTextureBlocked(texture, character, blockedPlayers)) return false;
            if (status !== "ready") return false;
        }
    }
    return true;
}
