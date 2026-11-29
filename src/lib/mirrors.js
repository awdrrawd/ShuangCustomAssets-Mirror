/**
 * 固定资源的镜像清单（插件自身 CDN，不是用户贴图网址）——单一来源，供
 * cdnFallback.js、textureReadiness.js、constants.js、settingsStorage.js 共用，
 * 避免多处各自硬编码域名，改一个地方漏改另一个。
 *
 * 真正的定义放在 mirrors.mjs：Node 单测（tests/mirrors.test.cjs）以 ESM 直接
 * 加载纯常量模块，而同目录的 .js 在 package.json 的 commonjs 模式下会被当成
 * CJS，拆出 .mjs 让「打包」与「单测」共用同一份常量，避免两处抄写漂移
 * （与 assets/customTietie/constants.js + constants.mjs 的做法一致）。
 */
export * from "./mirrors.mjs";
