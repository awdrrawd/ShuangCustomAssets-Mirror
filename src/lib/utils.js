import { L, isChineseLang } from "../i18n/index.js";
export { L, isChineseLang } from "../i18n/index.js";
import { t } from "../i18n/index.js";
import { getImageTimeoutMs } from "./imageLimits.js";
/**
 * 工具函数集合
 */
import { registerPrunableCache } from "./cacheGC.js";
import { buildProxyUrl, normalizeProxyMode } from "./corsProxy.mjs";
import { getSettings } from "./settingsStorage.js";
import { peekStaticImageSeed, releaseStaticImageSeed } from "./imageSeeds.js";
import { DEFAULT_TEXTURE_DOWNLOAD_RETRIES, enqueueTextureDownload, syncTextureDownloadConcurrency } from "./downloadQueue.js";

/**
 * 创建虚拟图片路径（用于动态生成的图片）
 * @param {string} id - 路径标识
 * @returns {string}
 */
export function createVirtualPath(id) {
    return `shuang-canvas://${id}`;
}

const NO_SPINNER_CLASS = "shuang-no-number-spinner";
let _noSpinnerStyleInjected = false;

/**
 * 移除 <input type="number"> 浏览器原生的上下箭头（spinner）
 * 本插件的数值输入框旁边已有自绘的 +/- 步进按钮，原生箭头是多余的且容易和步进按钮的点击区域产生混淆
 * @param {HTMLInputElement} input - 要处理的 number 输入框
 */
export function hideNumberInputSpinner(input) {
    if (!input) return;
    if (!_noSpinnerStyleInjected) {
        const style = document.createElement("style");
        style.textContent = `
            .${NO_SPINNER_CLASS}::-webkit-outer-spin-button,
            .${NO_SPINNER_CLASS}::-webkit-inner-spin-button {
                -webkit-appearance: none;
                margin: 0;
            }
            .${NO_SPINNER_CLASS} {
                -moz-appearance: textfield;
                appearance: textfield;
            }
        `;
        document.head.appendChild(style);
        _noSpinnerStyleInjected = true;
    }
    input.classList.add(NO_SPINNER_CLASS);
}

/**
 * 验证图片 URL 格式（基本格式检查）
 * 注意：域名白名单检查由 settings.js 的 isUrlAllowed 处理
 * @param {string} url
 * @returns {boolean}
 */
export function isValidImageUrl(url) {
    if (!url || typeof url !== "string") return false;
    if (!url.startsWith("https://")) return false;
    if (url.length > 1000) return false;
    return true;
}

/**
 * 防抖函数
 * @template T
 * @param {T} fn
 * @param {number} delay
 * @returns {T}
 */
export function debounce(fn, delay = 300) {
    let timer = null;
    return /** @type {T} */ (function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    });
}

/**
 * 日志工具
 */
export const Logger = {
    prefix: "[ShuangAssets]",
    // info 是给开发者看的过程性日志（同步成功、导入成功、状态切换……），默认不输出，
    // 避免刷屏吓到玩家。需要排查时在控制台执行 `ShuangAssets.Logger.debugEnabled = true` 打开。
    // warn / error 属于「必要信息」，始终输出。
    debugEnabled: false,
    info(...args) {
        if (this.debugEnabled) console.log(this.prefix, ...args);
    },
    warn(...args) {
        console.warn(this.prefix, ...args);
    },
    error(...args) {
        console.error(this.prefix, ...args);
    }
};

// === 跨域安全图片加载 ===

/**
 * 自维护的图片缓存，始终使用 crossOrigin="anonymous" 加载
 * 与 BC 的 DrawGetImage 不同：加载失败不会回退到无 crossOrigin，
 * 从而避免污染(tainted) canvas 导致 WebGL texImage2D 报错、贴图变黑框。
 * 只有服务器正确返回 Access-Control-Allow-Origin 的图片才会被渲染。
 * lastUsed 记录该 entry 最近一次被 getCorsImage 读取到的时间戳，
 * 用来让 cacheGC 判断这张图片是否已经「画面上看不到了」，进而释放内存。
 * _waiters 记录「图片还没加载完成前，想在它就绪时被通知一次」的回调，
 * 用途见下方 getCorsImage 的 onReady 参数说明
 * _timeout 是这张图的加载超时计时器，丢掉缓存条目时要一并清掉，避免计时器空转到超时
 * @type {Map<string, {img: HTMLImageElement, loaded: boolean, failed: boolean, lastUsed: number, _waiters: Set<Function>, _timeout: number|null}>}
 */
const _corsImageCache = new Map();
registerPrunableCache(_corsImageCache, t("utils.static_image"));

/** 读取当前代理设置生成代理地址；未配置/模板无效/读取失败都返回 null（走普通失败流程） */
function proxyUrlFor(url) {
    try {
        return buildProxyUrl(getSettings().corsProxyTemplate, url);
    } catch (_) {
        return null;
    }
}

/** 当前是否为「全部走代理」策略；设置读取失败时按失败后回退处理 */
function proxyAlwaysEnabled() {
    try {
        return normalizeProxyMode(getSettings().proxyMode) === "always";
    } catch (_) {
        return false;
    }
}

/**
 * 获取一张 CORS 安全的图片
 * 每次被呼叫（不论是新建还是命中既有缓存）都会刷新该 entry 的 lastUsed 戳记；
 * 长时间没有任何图层再引用到某个网址时，该条目会被 cacheGC 自动清理释放
 *
 * @param {string} url
 * @param {() => void} [onReady] - 可选：如果这张图片此刻还没加载完成，
 *   注册一个「加载完成（成功或失败）时呼叫一次」的回调。用于渲染逻辑第一次
 *   读到「还没准备好，这一帧先跳过」时，顺便请求「准备好了通知我补画一次」，
 *   而不是被动等待下一次「刚好」发生的重绘（换装、聊天讯息等），
 *   避免图片明明已经下载完成、却因为没人触发重绘而一直不显示。
 *   加载已完成（或失败）时不会注册，因为已经没有「等待」的必要
 * @param {boolean} [playerTexture] - 是否是玩家贴图（用于刷新/取消时的分类）
 * @param {number} [timeoutMs] - 可选：单张图片的加载超时；默认读全局设置。
 *   固定资源的镜像回退用更短超时，避免黑洞源把后续镜像等待放大 N 倍。
 * @returns {{img: HTMLImageElement, loaded: boolean, failed: boolean}}
 */
export function getCorsImage(url, onReady, playerTexture = false, timeoutMs) {
    let entry = _corsImageCache.get(url);
    if (!entry) {
        const img = new Image();
        // always 策略下从第一笔请求就用代理；fallback 策略先直连，失败再代理
        const proxyUrl = playerTexture ? proxyUrlFor(url) : null;
        const proxyFirst = Boolean(proxyUrl) && proxyAlwaysEnabled();
        // 动图检测为了判断内容类型已经下载过整份文件（见 gifPlayer.js），
        // 如果确认不是动图，这里直接用那份字节的 Blob URL，不再发第二次网络请求
        const seedUrl = peekStaticImageSeed(url);
        // proxied 记录当前用没用代理，避免失败后反复重试同一个代理
        entry = { img, loaded: false, failed: false, lastUsed: Date.now(), _waiters: new Set(), playerTexture, _timeout: null, proxied: proxyFirst, fromSeed: Boolean(seedUrl), _cancelDownload: null };
        const limit = timeoutMs ?? getImageTimeoutMs();
        let timer = null;
        let downloadTask = null;
        let activeProxyUrl = proxyUrl;
        const clearTimer = () => {
            clearTimeout(timer);
            timer = null;
            entry._timeout = null;
        };
        const releaseDownload = () => {
            if (!downloadTask) return;
            const task = downloadTask;
            downloadTask = null;
            task.finish();
        };
        const notifyWaiters = () => {
            entry._waiters.forEach((fn) => { try { fn(); } catch (err) { Logger.error("[ShuangAssets] 图片就绪回调执行失败", err); } });
            entry._waiters.clear();
        };
        const finishFailure = () => {
            if (entry.loaded || entry.failed) return;
            clearTimer();
            releaseDownload();
            entry.loaded = true;
            entry.failed = true;
            if (entry.fromSeed) {
                entry.fromSeed = false;
                releaseStaticImageSeed(url);
            }
            entry.img.src = "";
            notifyWaiters();
            Logger.warn(t("utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a", [url]));
        };
        const attachImage = (image) => {
            // 必须在设置 src 之前设置 crossOrigin
            image.crossOrigin = "anonymous";
            image.addEventListener("load", () => {
                if (entry.loaded || entry.failed || entry.img !== image) return;
                clearTimer();
                releaseDownload();
                entry.loaded = true;
                // 图片元素已经拿到内容，这份压缩字节不再需要，立刻释放
                if (entry.fromSeed) {
                    entry.fromSeed = false;
                    releaseStaticImageSeed(url);
                }
                notifyWaiters();
            });
            image.addEventListener("error", () => {
                if (entry.loaded || entry.failed || entry.img !== image) return;
                onImageFailure();
            });
        };
        const armTimer = () => {
            clearTimer();
            timer = setTimeout(onTimeout, limit);
            entry._timeout = timer;
        };
        // 只有超时会回到队列末尾重试；404、CORS、大小超限等其它失败不重试。
        const onTimeout = () => {
            if (entry.loaded || entry.failed) return;
            clearTimer();
            if (!playerTexture || !downloadTask || !downloadTask.canRetry()) {
                finishFailure();
                return;
            }
            if (entry.fromSeed) {
                entry.fromSeed = false;
                releaseStaticImageSeed(url);
            }
            // fallback 策略下超时视为直连失败，下一次队列重试改走代理；always 模式一开始就已是代理
            if (!entry.proxied) {
                const proxied = activeProxyUrl || proxyUrlFor(url);
                if (proxied) {
                    activeProxyUrl = proxied;
                    entry.proxied = true;
                }
            }
            // 换用新的 <img>：旧请求迟到的 load/error 会因为 entry.img !== oldImg 被忽略。
            const oldImg = entry.img;
            const nextImg = new Image();
            attachImage(nextImg);
            entry.img = nextImg;
            oldImg.src = ""; // 中止旧请求
            const task = downloadTask;
            if (!task.retry()) {
                downloadTask = null;
                task.finish();
                finishFailure();
            }
        };
        const onImageFailure = () => {
            if (entry.loaded || entry.failed) return;
            clearTimer();
            if (entry.fromSeed) {
                // 预存的字节解不出图片（损坏、类型不对）：丢掉，改走正常网络加载
                entry.fromSeed = false;
                releaseStaticImageSeed(url);
                armTimer();
                entry.img.src = entry.proxied && activeProxyUrl ? activeProxyUrl : url;
                return;
            }
            if (!entry.proxied && playerTexture) {
                const proxied = activeProxyUrl || proxyUrlFor(url);
                if (proxied) {
                    activeProxyUrl = proxied;
                    entry.proxied = true;
                    armTimer();
                    entry.img.src = proxied; // 换 src 会中止上一笔请求
                    return;
                }
            }
            finishFailure();
        };
        const startRequest = () => {
            if (entry.loaded || entry.failed) return;
            // 计时从真正获得下载单元、开始发请求时起算，排队等待不应算进超时。
            armTimer();
            const requestUrl = entry.fromSeed
                ? seedUrl
                : (entry.proxied ? activeProxyUrl : url);
            entry.img.src = requestUrl;
        };
        attachImage(img);
        entry._cancelDownload = () => {
            clearTimer();
            releaseDownload();
        };
        if (playerTexture) {
            // 玩家贴图共用全局下载队列；插件自身固定资源走原路径，避免排在大量贴图后面。
            syncTextureDownloadConcurrency();
            const task = enqueueTextureDownload((startedTask) => {
                downloadTask = startedTask;
                startRequest();
                if (entry.loaded || entry.failed) releaseDownload();
            }, { maxRetries: DEFAULT_TEXTURE_DOWNLOAD_RETRIES });
            if (!task.finished && !downloadTask) downloadTask = task;
        } else {
            startRequest();
        }
        _corsImageCache.set(url, entry);
    } else {
        entry.playerTexture ||= playerTexture;
        entry.lastUsed = Date.now();
    }
    if (onReady && !entry.loaded && !entry.failed) {
        entry._waiters.add(onReady);
    }
    return entry;
}

export function peekCorsImage(url) { return _corsImageCache.get(url); }

export function cancelTextureImageLoads() {
    const targets = [];
    // 先全部标记完成再释放下载单元：否则释放一个槽位会立刻 pump 下一张排队贴图，
    // 在开关关闭的瞬间反而发出新的请求。
    for (const [url, entry] of _corsImageCache) {
        if (!entry.playerTexture || entry.loaded) continue;
        entry.loaded = true;
        entry.failed = true;
        targets.push([url, entry]);
    }
    for (const [url, entry] of targets) {
        entry._cancelDownload?.();
        clearTimeout(entry._timeout);
        entry._timeout = null;
        entry._waiters.clear();
        entry.img.src = "";
        _corsImageCache.delete(url);
    }
}

/**
 * 丢掉某个网址的静态图片缓存，让下一次 getCorsImage 重新下载。
 * 用于「贴图刷新」：加载失败或卡住的图片不会自动重试，必须先把缓存条目移除，
 * 否则 getCorsImage 会一直命中同一份失败结果。
 * 注意：这里只负责丢缓存，呼叫端仍要再触发一次角色重绘，图片才会真正重新请求。
 * @param {string} url
 * @returns {boolean} 是否移除了一个缓存条目
 */
export function resetCorsImage(url) {
    const entry = _corsImageCache.get(url);
    if (!entry) return false;
    // 先取消排队/进行中的下载并标记完成，再清空 src：清空 src 可能触发一次 error 事件，
    // onFailure 看到 loaded 就会直接返回，不会重复打印加载失败日志
    entry._cancelDownload?.();
    entry.loaded = true;
    entry.failed = true;
    clearTimeout(entry._timeout);
    entry._timeout = null;
    entry._waiters.clear();
    entry.img.src = "";
    _corsImageCache.delete(url);
    return true;
}

/**
 * 丢掉所有「失败或还没完成」的静态图片缓存，让下次渲染重新走一遍加载流程。
 * 代理设置变更后调用：之前直连失败的结果已经写进缓存，不清掉的话重画仍命中失败条目。
 */
export function resetFailedCorsImages() {
    const targets = [];
    // 与 cancelTextureImageLoads 同理：先全部标记完成，避免批量重置时释放槽位又启动
    // 了队列里还没被重置到的旧请求。
    for (const url of [..._corsImageCache.keys()]) {
        const entry = _corsImageCache.get(url);
        if (!entry || (!entry.failed && entry.loaded)) continue;
        entry.loaded = true;
        entry.failed = true;
        targets.push(url);
    }
    for (const url of targets) resetCorsImage(url);
}

export default {
    createVirtualPath,
    isValidImageUrl,
    debounce,
    Logger,
    isChineseLang,
    L,
    getCorsImage
};
