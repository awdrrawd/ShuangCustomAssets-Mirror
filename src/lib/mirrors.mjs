/**
 * 固定资源的镜像清单（插件自身 CDN，不是用户贴图网址）——单一来源，供
 * cdnFallback.js、textureReadiness.js、constants.js、settingsStorage.js 共用，
 * 避免多处各自硬编码域名，改一个地方漏改另一个。
 *
 * 顺序只代表「入口来源不在清单内，或入口来源失败后」的备援尝试顺序，不代表优先级。
 */
export const MIRRORS = [
    { id: "cloudflare", origin: "https://shuang-custom-assets.pages.dev" },
    { id: "netlify", origin: "https://shuang-custom-assets.netlify.app" },
    { id: "github", origin: "https://awdrrawd.github.io/ShuangCustomAssets-Mirror" },
];

/**
 * 入口来源 = 目前载入 main.js 的来源。打包后 main.js 位于 assets/ 下，资源文件
 * （图片等）复制到上一层目录，所以从 import.meta.url 往上一层解析。
 * 本机开发（如 localhost:8080）不在 MIRRORS 清单内，会被当成第一顺位，不影响
 * 其他镜像的回退顺序；同时 isUrlAllowed 只接受 https://，不会让本机 http 网址
 * 被当成「可信固定资源」以外的用途使用。
 *
 * 用 try/catch 包一层：rollup 把本模块打包成 CJS 格式（仅测试用的 vm 沙箱会这样
 * 输出）时，会把 import.meta.url 转译成依赖 require() 的兜底表达式；在没有
 * require 的沙箱里执行会抛错。这里让它退化为 null（ASSET_BASES 会自动过滤掉），
 * 不影响真正打包给游戏用的 ES 格式输出（import.meta.url 原生可用，不会抛错）。
 */
export const ENTRY_BASE = (() => {
    try {
        return new URL("../", import.meta.url).href.replace(/\/$/, "");
    } catch (_) {
        return null;
    }
})();

/** 候选顺序：入口来源优先，其余镜像依序在后，去重，并丢弃解析失败的 null */
export const ASSET_BASES = [...new Set([ENTRY_BASE, ...MIRRORS.map(m => m.origin)].filter(Boolean))];
