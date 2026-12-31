import { drawCapturedTexture, captureTextureGeometry, clearTextureGeometry } from "./freeTransform.js";
import { captureMaskGeometry, withMaskDrawCapture } from "./maskTransform.js";
import {
    computeMaskComposite, normalizeMaskPoints, MASK_SOURCE_CUSTOM,
} from "@lib/textureMask.mjs";
/**
 * 自定义贴图道具 - AfterDraw 渲染逻辑
 * 提取自 extended.AfterDraw hook，每图层渲染自定义贴图
 */

import { ASSET_NAME, LAYER_NAMES, UNTRUSTED_DOMAIN_IMAGE_URL } from "./constants.js";
import { state } from "./state.js";
import { updateHideArray } from "./hideArray.js";
import {
    resolvePoseParams, resolveCharacterParams, renderParamsEqual,
    getBlockedPlayers, isTextureBlocked, resolveTextureImageUrl, getMaskImage, resolveMaskPlan,
    hasBlinkActionSettings
} from "./textureReadiness.js";
import { getCorsImage } from "@lib/utils.js";
import { getCutoutCanvas } from "@lib/backgroundRemoval.js";
import {
    COLORIZE_PREVIEW_THROTTLE_MS, COLORIZE_PREVIEW_FINAL_DELAY_MS,
    normalizeColorizeMode, resolveLayerHexColor, renderColorizedToCanvas
} from "@lib/textureColorize.mjs";
import { getAnimatedImage, getGifFrameState, resolveAnimatedFrame, STREAM_RETRY_MS } from "@lib/gifPlayer.js";
import { notifyGifFrame } from "@lib/gifAnimationLoop.js";
import { queueOneShotRefresh, queueLayerRefresh, queueDelayedRefresh, getTextureRenderEpoch } from "@lib/refreshScheduler.js";
import { isUrlAllowed, isDomainInWhitelist, getDomainWarningEnabled, getAnimatedImageEnabled, getImageLoadingEnabled, isCharacterTextureLoadAllowed } from "./settings.js";

// 列表预览等既有调用方仍从 render 取用；实际实现已移到 textureReadiness，避免重复逻辑
export { resolvePoseParams, resolveCharacterParams } from "./textureReadiness.js";

/** 读取道具当前的原始图层优先级基线（数字=全图层，对象=逐层，缺失则留空使用默认） */
function readBaseLayerPriorities(item) {
    const op = item?.Property?.OverridePriority;
    const base = {};
    if (typeof op === "number") {
        for (const name of LAYER_NAMES) base[name] = op;
    } else if (op && typeof op === "object") {
        for (const name of LAYER_NAMES) {
            if (typeof op[name] === "number") base[name] = op[name];
        }
    }
    return base;
}

function hasActionLayerPriority(texture) {
    const settings = texture?.ActionSettings;
    if (!settings || typeof settings !== "object") return false;
    return Object.values(settings).some(entry => entry && typeof entry === "object"
        && typeof entry.LayerPriority === "number");
}

/** 计算当前动作下该道具的临时 OverridePriority；没有动作覆盖时返回 null */
function buildActionPriorityOverride(character, item) {
    const textures = item?.Property?.Textures;
    if (!Array.isArray(textures)) return null;
    const op = item.Property.OverridePriority;
    const next = op && typeof op === "object" ? { ...op } : { ...readBaseLayerPriorities(item) };
    let changed = false;
    for (let i = 0; i < LAYER_NAMES.length && i < textures.length; i++) {
        const texture = textures[i];
        if (!texture || !hasActionLayerPriority(texture)) continue;
        const params = resolveCharacterParams(texture, character, { blink: false });
        const value = params.LayerPriority;
        if (typeof value !== "number" || !Number.isFinite(value)) continue;
        const layerName = LAYER_NAMES[i];
        if (next[layerName] === value) continue;
        next[layerName] = value;
        changed = true;
    }
    return changed ? next : null;
}

/**
 * BC 只在 CharacterAppearanceSortLayers 里读取 item.Property.OverridePriority 决定层序。
 * 排序期间临时替换成本姿势/表情解析出的优先级，排完立即还原，避免把动态值写进道具或同步到服务器。
 */
export function withActionLayerPriorities(character, callback) {
    const restores = [];
    const items = Array.isArray(character?.DrawAppearance) ? character.DrawAppearance : [];
    try {
        for (const item of items) {
            if (item?.Asset?.Name !== ASSET_NAME || !item.Property) continue;
            let next;
            try { next = buildActionPriorityOverride(character, item); } catch { next = null; }
            if (!next) continue;
            const original = item.Property.OverridePriority;
            const had = Object.prototype.hasOwnProperty.call(item.Property, "OverridePriority");
            try { item.Property.OverridePriority = next; } catch { continue; }
            restores.push(() => {
                if (had) item.Property.OverridePriority = original;
                else delete item.Property.OverridePriority;
            });
        }
        return callback();
    } finally {
        for (let i = restores.length - 1; i >= 0; i--) {
            try { restores[i](); } catch { /* 还原失败不影响后续渲染 */ }
        }
    }
}

/**
 * 注册图层排序钩子：让动作级 LayerPriority 在 BC 排序外观图层前生效。
 * @param {{ hookFunction: Function }} HookManager
 */
export function setupLayerPriorityHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    try {
        HookManager.hookFunction("CharacterAppearanceSortLayers", 0, (args, next) =>
            withActionLayerPriorities(args?.[0], () => next(args)));
    } catch (error) {
        console.warn("[ShuangAssets] 注册图层优先级钩子失败", error);
    }
}

let paletteLastDrawAt = 0;
let paletteThrottleTimer = null;
let paletteFinalTimer = null;

function isScaNativeColorPickerActive(character) {
    try {
        if (typeof ItemColorItem !== "object" || ItemColorItem?.Asset?.Name !== ASSET_NAME) return false;
        if (typeof ItemColorCharacter === "undefined" || character !== ItemColorCharacter) return false;
        const inDialog = typeof DialogMenuMode !== "undefined" && DialogMenuMode === "colorItem";
        const inCrafting = typeof CraftingMode !== "undefined" && CraftingMode === "Color";
        return inDialog || inCrafting;
    } catch {
        return false;
    }
}

/**
 * 为 BC 原生调色盘拖动增加降采样 + 时间节流（120ms），停手 220ms 后自动补一次高清渲染，
 * 避免拖色盘时每一帧都全分辨率执行像素染色导致卡顿。
 * @param {{ hookFunction: Function }} HookManager
 */
export function setupColorizeHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    try {
        HookManager.hookFunction("CharacterLoadCanvas", 0, (args, next) => {
            const C = args?.[0];
            if (!isScaNativeColorPickerActive(C)) {
                return next(args);
            }
            const now = Date.now();
            const elapsed = now - paletteLastDrawAt;
            const isBurst = elapsed < 320;

            if (paletteFinalTimer) clearTimeout(paletteFinalTimer);
            paletteFinalTimer = setTimeout(() => {
                paletteFinalTimer = null;
                if (paletteThrottleTimer) {
                    clearTimeout(paletteThrottleTimer);
                    paletteThrottleTimer = null;
                }
                state._colorPreviewActive = false;
                paletteLastDrawAt = Date.now();
                if (isScaNativeColorPickerActive(C)) next([C]);
            }, COLORIZE_PREVIEW_FINAL_DELAY_MS);

            if (!isBurst) {
                state._colorPreviewActive = false;
                paletteLastDrawAt = now;
                return next(args);
            }

            state._colorPreviewActive = true;
            if (elapsed >= COLORIZE_PREVIEW_THROTTLE_MS) {
                if (paletteThrottleTimer) {
                    clearTimeout(paletteThrottleTimer);
                    paletteThrottleTimer = null;
                }
                paletteLastDrawAt = now;
                return next(args);
            }

            if (!paletteThrottleTimer) {
                const wait = Math.max(16, COLORIZE_PREVIEW_THROTTLE_MS - elapsed);
                paletteThrottleTimer = setTimeout(() => {
                    paletteThrottleTimer = null;
                    paletteLastDrawAt = Date.now();
                    if (isScaNativeColorPickerActive(C)) {
                        state._colorPreviewActive = true;
                        next([C]);
                    }
                }, wait);
            }
            return undefined;
        });
    } catch (error) {
        console.warn("[ShuangAssets] 注册调色盘预览节流钩子失败", error);
    }
}

/**
 * 渲染单个图层的自定义贴图（由 extended.AfterDraw hook 调用）
 * 同时负责正常画布与眨眼画布：BC 会为每个图层传入两个绘制回调，
 * 眨眼变体配置存在时分别绘制到 drawCanvas / drawCanvasBlink，由游戏原生眨眼切换。
 * @param {object} data - ScriptHook 的 PersistentData 容器
 * @param {Function} originalFunction - 原始 AfterDraw 函数（未使用，保留签名）
 * @param {object} drawData - 绘制参数 { X, Y, drawCanvas, drawCanvasBlink, C, A, CA, L }
 */
export function renderTexture(data, originalFunction, drawData) {
    const { X, Y, drawCanvas, drawCanvasBlink, C, A, CA, L, Color } = drawData;

    const item = CA;
    const layerIndex = LAYER_NAMES.indexOf(L);
    clearTextureGeometry(C, item, layerIndex);

    // 在第一层渲染时检查并更新 Hide 数组（确保其他玩家也能正确应用隐藏效果）
    // 若本次计算真正改变了 Hide（例如贴图异步加载完成、失败或域名不可信），
    // 排到下一轮事件循环做一次完整 CharacterRefresh：当前 AppearanceLayers 已用旧 Hide
    // 建好，必须重算图层，隐藏/恢复才会立刻生效。只在内容有变化时排入，避免无限循环。
    if (layerIndex === 0 && item?.Property) {
        if (updateHideArray(item, C)) queueLayerRefresh(C);
        // 一次性清理旧的按值缓存条目（url_width_height_rotation_opacity_layer 格式）
        // 新策略改为每图层一个 canvas，旧缓存不再需要，不清理会持续占用内存
        if (data.PersistentData && !data.PersistentData._cacheMigrated) {
            for (const key in data.PersistentData) {
                if (!key.startsWith("_")) {
                    delete data.PersistentData[key];
                }
            }
            data.PersistentData._cacheMigrated = true;
        }
    }

    if (layerIndex === -1) return;
    if (!getImageLoadingEnabled()) return;
    // 加载范围外玩家的贴图直接跳过：不调用动图/静态图片缓存，也不进入下载队列
    if (!isCharacterTextureLoadAllowed(C)) return;

    const textures = item?.Property?.Textures;
    if (!textures || layerIndex >= textures.length) return;

    const texture = textures[layerIndex];
    if (!texture) return;

    // 屏蔽玩家检查：贴图来源方或配置者在屏蔽列表中时，跳过渲染
    if (isTextureBlocked(texture, C, getBlockedPlayers())) return;

    const normalParams = resolveCharacterParams(texture, C, { blink: false });
    const blinkParams = hasBlinkActionSettings(texture)
        ? resolveCharacterParams(texture, C, { blink: true })
        : normalParams;
    const sameBlink = renderParamsEqual(normalParams, blinkParams);
    const layerHexColor = resolveLayerHexColor(Color, item, layerIndex);
    const context = { X, Y, C, A, item, layerIndex, data, layerHexColor };

    renderTextureVariant({
        ...context,
        params: normalParams,
        cacheSuffix: "",
        captureGeometry: true,
        drawPrimary: drawCanvas,
        drawBlink: sameBlink ? drawCanvasBlink : null
    });
    if (!sameBlink) {
        renderTextureVariant({
            ...context,
            params: blinkParams,
            cacheSuffix: "_blink",
            captureGeometry: false,
            drawPrimary: null,
            drawBlink: drawCanvasBlink
        });
    }
}

function buildMaskCacheKey(params, maskInfo, composite) {
    const sourceUrls = Array.isArray(maskInfo.sourceUrls) && maskInfo.sourceUrls.length
        ? maskInfo.sourceUrls
        : [maskInfo.sourceUrl || maskInfo.url || ""];
    const epoch = sourceUrls.map(url => getTextureRenderEpoch(url)).join(",");
    const mode = maskInfo.plan.mode;
    const sources = Array.isArray(maskInfo.sources) ? maskInfo.sources : [];
    const points = sources.some(source => source.kind === MASK_SOURCE_CUSTOM)
        ? JSON.stringify(normalizeMaskPoints(params?.MaskPoints))
        : "";
    const bodyParts = (sources.find(source => source.kind === "body")?.parts || []).join("+");
    const itemKey = (composite?.items || []).map(item => {
        const layout = item.layout || {};
        return `${item.source?.kind || ""}:${item.width}x${item.height}:`
            + `${layout.independent ? 1 : 0},${layout.width},${layout.height},`
            + `${layout.centerX},${layout.centerY},${layout.rotation},`
            + `${layout.mirrorH ? 1 : 0}${layout.mirrorV ? 1 : 0}`;
    }).join("|");
    const layoutKey = [
        composite?.follow ? 1 : 0,
        params?.OffsetX, params?.OffsetY, params?.MirrorH ? 1 : 0, params?.MirrorV ? 1 : 0,
    ].join("_");
    return `${epoch}_${sourceUrls.join(",")}_${mode}_${sources.map(source => source.kind).join("+")}_${bodyParts}_${layoutKey}_${itemKey}_${points}`;
}

function drawCustomMaskPolygon(ctx2d, points, x, y, width, height, sourceWidth, sourceHeight) {
    if (!Array.isArray(points) || points.length < 3) return;
    const sw = Math.max(1, sourceWidth);
    const sh = Math.max(1, sourceHeight);
    ctx2d.beginPath();
    for (let i = 0; i < points.length; i++) {
        const px = x + (points[i][0] / sw) * width;
        const py = y + (points[i][1] / sh) * height;
        if (i === 0) ctx2d.moveTo(px, py);
        else ctx2d.lineTo(px, py);
    }
    ctx2d.closePath();
    ctx2d.fillStyle = "#ffffff";
    ctx2d.fill();
}

/**
 * 把统一包围盒里的所有来源画进当前上下文：每个来源按自己在包围盒内的偏移放置，
 * 整体由统一 layout 的偏移/缩放/旋转/镜射一起变换。
 */
function drawIndependentMaskSources(ctx2d, params, maskInfo, composite, geometry, bboxWidth, bboxHeight) {
    const { items = [] } = composite;
    if (!items.length) return;
    const textureLeft = geometry.centerX - bboxWidth / 2;
    const textureTop = geometry.centerY - bboxHeight / 2;
    for (const item of items) {
        const source = item.source || {};
        const layout = item.layout;
        if (!layout || !(layout.width > 0 && layout.height > 0)) continue;
        ctx2d.save();
        ctx2d.setTransform(1, 0, 0, 1, 0, 0);
        ctx2d.translate(layout.centerX - textureLeft, layout.centerY - textureTop);
        ctx2d.rotate((layout.rotation || 0) * Math.PI / 180);
        ctx2d.scale(layout.mirrorH ? -1 : 1, layout.mirrorV ? -1 : 1);
        if (source.kind === MASK_SOURCE_CUSTOM) {
            const points = Array.isArray(source.points) ? source.points : normalizeMaskPoints(params?.MaskPoints);
            drawCustomMaskPolygon(ctx2d, points, -layout.width / 2, -layout.height / 2,
                layout.width, layout.height, item.width, item.height);
        } else if (source.image) {
            ctx2d.drawImage(source.image, -layout.width / 2, -layout.height / 2, layout.width, layout.height);
        }
        ctx2d.restore();
    }
}

function buildUnionMaskCanvas(params, maskInfo, composite, geometry, bboxWidth, bboxHeight) {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, bboxWidth);
    canvas.height = Math.max(1, bboxHeight);
    const maskCtx = canvas.getContext("2d");
    if (!maskCtx) return null;
    maskCtx.clearRect(0, 0, canvas.width, canvas.height);
    drawIndependentMaskSources(maskCtx, params, maskInfo, composite, geometry, bboxWidth, bboxHeight);
    return canvas;
}

/**
 * 在当前 tempCanvas 上叠加蒙版。
 * 跟随贴图（仅单图片来源）在贴图变换内把蒙版拉伸到贴图矩形；
 * 其余情况按统一包围盒把多个来源先并入同一张蒙版画布，再一次性 keep/cut 合成。
 */
function drawMaskComposite(ctx2d, params, maskInfo, composite, geometry, bboxWidth, bboxHeight) {
    const items = composite?.items || [];
    if (!items.length) return;
    if (composite.follow) {
        const item = items[0];
        const layout = item?.layout;
        const source = item?.source;
        if (layout && source?.image) {
            ctx2d.drawImage(source.image, -layout.width / 2, -layout.height / 2, layout.width, layout.height);
        }
        return;
    }
    if (items.length <= 1) {
        drawIndependentMaskSources(ctx2d, params, maskInfo, composite, geometry, bboxWidth, bboxHeight);
        return;
    }
    const maskCanvas = buildUnionMaskCanvas(params, maskInfo, composite, geometry, bboxWidth, bboxHeight);
    if (!maskCanvas) return;
    ctx2d.save();
    ctx2d.setTransform(1, 0, 0, 1, 0, 0);
    ctx2d.drawImage(maskCanvas, 0, 0);
    ctx2d.restore();
}

/**
 * 解析并绘制一个变体（正常状态或眨眼状态）。
 * @param {object} ctx
 */
function renderTextureVariant(ctx) {
    const {
        params, C, A, item, layerIndex, data, cacheSuffix,
        X, Y, captureGeometry, drawPrimary, drawBlink, layerHexColor
    } = ctx;

    if (!params.TextureURL) return;
    if (params.Visible === false) return;

    // 域名警告处理（检查解析后的 URL，支持姿势/状态级切换不同图片源）
    const warnEnabled = getDomainWarningEnabled();
    const textureAllowed = isUrlAllowed(params.TextureURL);

    // 蒙版：图 URL / 自定义形状 / 当前角色的身体部位轮廓；未就绪/失败/不可用时不调用
    // drawCanvas，整层贴图都不显示（不是只跳过蒙版，也不回退成无蒙版原图）
    const maskPlan = resolveMaskPlan(params);
    let maskInfo = null;
    if (maskPlan.configured) {
        maskInfo = getMaskImage(params, () => queueOneShotRefresh(C), C, maskPlan);
        if (maskInfo.state !== "ready") return;
        // 不可信域名显示的警告图不套蒙版
        if (!textureAllowed) maskInfo = null;
    }

    let imageUrl, offsetX, offsetY, scaleX, scaleY, rotation, displayOpacity, mirrorH, mirrorV;

    if (textureAllowed) {
        // 不限制模式 或 域名在白名单中：正常显示
        imageUrl = params.TextureURL;
        offsetX = params.OffsetX || 0;
        offsetY = params.OffsetY || 0;
        // 用 ?? 而非 ||：ScaleX/Y 合法值可以是 0（完全缩小），不该被当成「未设定」强制拉回 100%
        scaleX = (params.ScaleX ?? 100) / 100;
        scaleY = (params.ScaleY ?? 100) / 100;
        rotation = params.Rotation || 0;
        displayOpacity = Math.max(0, Math.min(100, params.Opacity ?? 100)) / 100;
        mirrorH = params.MirrorH === true;
        mirrorV = params.MirrorV === true;
    } else if (warnEnabled && !isDomainInWhitelist(params.TextureURL)) {
        // 不可信域名：使用固定参数显示警告图片
        imageUrl = UNTRUSTED_DOMAIN_IMAGE_URL;
        offsetX = 167;
        offsetY = -256;
        scaleX = scaleY = 50 / 100;
        rotation = 0;
        displayOpacity = 1.0;
        mirrorH = false;
        mirrorV = false;
    } else {
        // 域不可信提示关闭 且 不限制模式未开启：跳过渲染
        return;
    }

    // 固定资源（插件自身 CDN）：按镜像清单顺序解析，当前来源失败时自动换下一个
    imageUrl = resolveTextureImageUrl(imageUrl);

    // 内容导向的 GIF 检测：不管网址后缀写什么，一律先看档案实际内容是不是 GIF、
    // 解压后实际帧数是否 > 1，而不是用 .gif 副档名去猜
    const gifEntry = getAnimatedImage(imageUrl, undefined, getAnimatedImageEnabled());

    if (gifEntry.error) return;

    let img, sourceWidth, sourceHeight, gifFrameIndex = -1, cutoutToken = "";

    if (!gifEntry.loaded) {
        // 内容还在下载 / 解析中，这一帧先不绘制；BC 只有在有人触发 CharacterRefresh
        // 时才会重新执行到这里，光是「解析完成」本身不会自动补一次重绘，所以顺便
        // 注册一个「解析完成后补画一次」的回调，避免这一层贴图从此卡在空白状态，
        // 直到凑巧有其他操作（换装、聊天讯息等）触发重绘才「意外」修好
        getAnimatedImage(imageUrl, () => queueOneShotRefresh(C), getAnimatedImageEnabled());
        return;
    } else if (!gifEntry.failed && gifEntry.isAnimated) {
        if (getAnimatedImageEnabled()) {
            // 内容确实是多帧 GIF：从帧数组里，依「实际经过的时间 + 该 GIF 自带的每帧延迟」
            // 选出目前该显示的帧，不会重复下载或重复解码。
            // 超出预算的 WebP 处于串流模式：这一帧可能还没解码好，此时先用已缓存的帧顶上，
            // 并把下一次重绘提前到 STREAM_RETRY_MS 之后；解码完成后帧索引变化会自然触发重绘。
            const layerGifStartKey = `_gifStart_${layerIndex}${cacheSuffix}`;
            if (!data.PersistentData) data.PersistentData = {};
            if (data.PersistentData[layerGifStartKey] == null) {
                data.PersistentData[layerGifStartKey] = Date.now();
            }
            const elapsed = Date.now() - data.PersistentData[layerGifStartKey];
            const gifFrameState = getGifFrameState(gifEntry, elapsed);
            if (gifFrameState.index < 0) return;
            const frame = resolveAnimatedFrame(gifEntry, gifFrameState.index);
            if (!frame.canvas) return;
            gifFrameIndex = frame.index;
            img = frame.canvas;
            // AfterDraw 只会在 BC 重新生成角色外观画布（CharacterRefresh）时才被调用，
            // 不会随动画帧自动触发；这里登记「这一层预期下一次该换第几帧、什么时候换」，
            // gifAnimationLoop 会依这个到期时间排程，只在真的到期时才主动叫一次
            // CharacterRefresh，让新的一帧真正被重绘、上传成贴图，而不是每个轮询间隔
            // 都不分青红皂白地刷一次。所有正在播放动图的角色共用同一个计时器
            // （见 gifAnimationLoop.js），不会为每张动图各自开一个独立计时器。
            if (frame.pending) queueDelayedRefresh(C, STREAM_RETRY_MS);
            notifyGifFrame(C, layerIndex, gifFrameIndex, Date.now() + gifFrameState.remainingMs);
        } else {
            // 偏好设置关闭了「启用动态图片」：固定显示第一帧，当成静态图处理，
            // 不推进时间轴、也不呼叫 notifyGifFrame——不会把这个角色登记进共用刷新
            // 计时器，画面不会再因为这个图层持续被 CharacterRefresh
            const frame = resolveAnimatedFrame(gifEntry, 0);
            if (!frame.canvas) return;
            gifFrameIndex = 0;
            img = frame.canvas;
        }
        sourceWidth = gifEntry.width;
        sourceHeight = gifEntry.height;
    } else if (!gifEntry.failed && !gifEntry.isAnimated) {
        // 档案内容确实是 GIF，但解压后只有 1 帧：当成静态图处理，直接用已经解码好的那一帧，
        // 不用再额外发一次 <img> 请求重复下载同一个档案
        const onlyFrame = gifEntry.frames[0];
        if (!onlyFrame) return;
        img = onlyFrame.canvas;
        sourceWidth = gifEntry.width;
        sourceHeight = gifEntry.height;
    } else {
        // 内容不是 GIF（不论网址后缀），交还给原本的静态图片管线：
        // 仅渲染服务器正确返回 Access-Control-Allow-Origin 的图片，
        // 加载失败（如 r2.dev 未开启 CORS）直接跳过，避免污染 canvas 导致 WebGL 黑框
        const imgEntry = getCorsImage(imageUrl, undefined, true);
        if (imgEntry.failed) return;
        if (!imgEntry.img.complete || imgEntry.img.naturalWidth <= 0) {
            // 图片还没下载完成：这是「重新整理页面后，其他玩家身上的贴图效果
            // （含 Scale 等参数）需要手动重设才会出现」的根本成因——角色初次
            // 渲染时贴图往往还没下载完，这一帧被跳过后，除非又凑巧发生一次
            // 重绘，画面会一直停在「没有这个图层」的状态。这里注册「下载完成
            // 后补画一次」，让效果在图片真正就绪的当下就正确显示，不用手动重设
            getCorsImage(imageUrl, () => queueOneShotRefresh(C));
            return;
        }
        img = imgEntry.img;
        sourceWidth = img.naturalWidth;
        sourceHeight = img.naturalHeight;

        // 去背只处理静态图；动图逐帧处理成本高，第一版明确不接管，继续显示原动画。
        // 处理未完成时先画原图，完成后由 cutoutToken 变化触发本层重绘。
        if (params.RemoveBackground === true) {
            const cutout = getCutoutCanvas(imageUrl, C);
            cutoutToken = cutout.loaded ? (cutout.failed ? "failed" : `v${cutout.version}`) : "pending";
            if (cutout.loaded && !cutout.failed && cutout.canvas) img = cutout.canvas;
        }
    }

    const width = Math.round(sourceWidth * scaleX);
    const height = Math.round(sourceHeight * scaleY);
    const geometry = textureAllowed ? {
        anchorX: X, anchorY: Y, sourceWidth, sourceHeight, width, height,
        centerX: X + offsetX + width / 2, centerY: Y + offsetY + height / 2,
        rotation, params, mirrorH, mirrorV
    } : null;
    if (geometry && captureGeometry) captureMaskGeometry(C, item, layerIndex, geometry);
    if (width <= 0 || height <= 0) {
        if (captureGeometry && geometry) captureTextureGeometry(C, item, layerIndex, geometry);
        return;
    }
    if (width > 8192 || height > 8192) return;

    // 计算旋转后的包围盒，避免旋转后图像被裁剪
    const rad = rotation * Math.PI / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const bboxWidth = Math.round(width * cos + height * sin);
    const bboxHeight = Math.round(width * sin + height * cos);
    if (bboxWidth * bboxHeight > 16777216) return;

    // 缓存策略：静态贴图每个图层只保留一个 canvas，参数变化时原地重绘（而非创建新 canvas）
    // 旧策略按 url_width_height_rotation_opacity 做 cacheKey，步进按钮每次调值都产生新 key，
    // 旧 canvas 永远不释放，累积导致 GPU 内存耗尽 -> WebGL Context Lost
    // 动图另外处理：见下方，帧真的换了的时候会换一个新 canvas，理由见下方注释
    const layerCanvasKey = `_canvas_${layerIndex}${cacheSuffix}`;
    const layerParamsKey = `_params_${layerIndex}${cacheSuffix}`;
    // 把目前该显示的 GIF 帧索引也纳入缓存 key：帧没换就不会跟 rotation/opacity 等其他参数一样触发重绘，
    // 帧真正换了（由该 GIF 自己的每帧延迟决定，而不是固定的轮询间隔）才会重绘一次，
    // 不会有「每隔固定时间就强制刷新」的持续开销
    const colorizeMode = normalizeColorizeMode(params.ColorizeMode);
    const activeColorHex = (textureAllowed && colorizeMode !== "off") ? (layerHexColor || null) : null;
    const colorPreviewInteractive = Boolean(activeColorHex && state._colorPreviewActive);
    const maskComposite = maskInfo && geometry
        ? computeMaskComposite(params, geometry, maskInfo.sources || [])
        : null;
    const maskKey = maskInfo && maskComposite ? buildMaskCacheKey(params, maskInfo, maskComposite) : "";
    const currentParams = `${getTextureRenderEpoch(imageUrl)}_${imageUrl}_${gifFrameIndex}_${width}_${height}_${rotation}_${displayOpacity}_${mirrorH ? 1 : 0}_${mirrorV ? 1 : 0}_${cutoutToken}_${maskKey}_${activeColorHex || ""}_${activeColorHex ? colorizeMode : ""}_${activeColorHex ? (colorPreviewInteractive ? "low" : "full") : ""}`;

    let tempCanvas = data.PersistentData?.[layerCanvasKey];
    const paramsChanged = data.PersistentData?.[layerParamsKey] !== currentParams;

    // 动图帧真正切换时，改用一个全新的 canvas 元素来放新帧，而不是在原本那个 canvas 上就地重绘。
    //
    // 背景：gifAnimationLoop 靠反复调用 CharacterRefresh 来让 BC 重新执行 AfterDraw、
    // 重新把这段代码跑一次；但即使这段代码确实重新执行、tempCanvas 的像素内容也确实换成了
    // 新的一帧，画面在实机测试中仍常常卡住不动，只有道具/服装真的变动过一次之后才会跳一下。
    // 这与「同一个 canvas 元素重绘新内容后，BC 端的 WebGL 贴图不会跟着自动重新上传，
    // 只有出现一个全新的 canvas/img 元素时才会触发重新上传」这个猜测吻合：BC 大概率是用
    // canvas/img 元素本身的身份（而不是像素内容）来判断贴图要不要重新上传的。
    // 静态贴图（不是动图）不受影响，继续维持原本「同一图层只留一个 canvas」的省内存策略，
    // 只有动图、且这一帧真的换了的时候，才换一个新的 canvas 元素。
    // main.js 里已经修了 GLDraw2DCanvas 替换贴图时的显存泄漏（旧贴图会在被替换时正确
    // gl.deleteTexture()），所以这里按帧换 canvas 不会重新引入当初「WebGL Context Lost」
    // 的那个泄漏问题。
    if (!tempCanvas || (gifEntry.isAnimated && paramsChanged)) {
        tempCanvas = AnimationGenerateTempCanvas(C, A, bboxWidth, bboxHeight);
        if (!data.PersistentData) data.PersistentData = {};
        data.PersistentData[layerCanvasKey] = tempCanvas;
        data.PersistentData[layerParamsKey] = null; // 标记需要（重新）绘制
    }

    // 参数变化时重绘 canvas
    if (data.PersistentData[layerParamsKey] !== currentParams) {
        // 包围盒尺寸变化时调整 canvas 大小（设置 width/height 会清空 canvas）
        if (tempCanvas.width !== bboxWidth || tempCanvas.height !== bboxHeight) {
            tempCanvas.width = bboxWidth;
            tempCanvas.height = bboxHeight;
        }
        const ctx2d = tempCanvas.getContext("2d");
        ctx2d.clearRect(0, 0, bboxWidth, bboxHeight);
        ctx2d.save();
        ctx2d.globalAlpha = activeColorHex ? 1 : displayOpacity;
        ctx2d.translate(bboxWidth / 2, bboxHeight / 2);
        ctx2d.rotate(rad);
        // 镜射：以图片中心为轴翻转，翻转后用负偏移绘制，等价于 translate(-width/2,-height/2) 再 drawImage(0,0,...)
        ctx2d.scale(mirrorH ? -1 : 1, mirrorV ? -1 : 1);
        if (activeColorHex) {
            const applied = renderColorizedToCanvas(ctx2d, img, {
                width, height, bboxWidth, bboxHeight, rad, mirrorH, mirrorV,
                hexColor: activeColorHex,
                mode: colorizeMode,
                opacity: displayOpacity,
                interactive: colorPreviewInteractive,
            });
            if (!applied) {
                ctx2d.globalAlpha = displayOpacity;
                ctx2d.drawImage(img, -width / 2, -height / 2, width, height);
            }
        } else {
            ctx2d.drawImage(img, -width / 2, -height / 2, width, height);
        }
        if (maskInfo && maskComposite?.layout) {
            ctx2d.globalAlpha = 1;
            ctx2d.globalCompositeOperation = maskInfo.plan.composite;
            drawMaskComposite(ctx2d, params, maskInfo, maskComposite, geometry, bboxWidth, bboxHeight);
        }
        ctx2d.restore();
        data.PersistentData[layerParamsKey] = currentParams;
    }

    // 用包围盒尺寸偏移，保持图像中心对齐到 offsetX/offsetY
    const drawX = X + offsetX - (bboxWidth - width) / 2;
    const drawY = Y + offsetY - (bboxHeight - height) / 2;

    const callPrimary = () => {
        if (!drawPrimary) return;
        withMaskDrawCapture(C, item, layerIndex, tempCanvas, drawX, drawY,
            () => drawPrimary(tempCanvas, drawX, drawY));
    };
    if (captureGeometry && geometry && drawPrimary) {
        // 自由变形捕获只作用在正常画布的绘制上，避免眨眼画布的偏移污染命中框
        drawCapturedTexture(C, item, layerIndex, geometry, tempCanvas, drawX, drawY, callPrimary);
    } else {
        if (captureGeometry && geometry) captureTextureGeometry(C, item, layerIndex, geometry);
        callPrimary();
    }
    if (drawBlink) drawBlink(tempCanvas, drawX, drawY);
}
