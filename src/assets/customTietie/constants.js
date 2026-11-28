/**
 * 《自定义贴贴》常量转发层。
 *
 * 真正的定义放在 constants.mjs：Node 单测（tests/custom-tietie-snapshot.test.cjs）以 ESM
 * 直接加载纯函数模块，而同目录的 .js 在 package.json 的 commonjs 模式下会被当成 CJS，
 * 拆出 .mjs 让「打包」与「单测」共用同一份常量，避免两处抄写漂移。
 */
export * from "./constants.mjs";
