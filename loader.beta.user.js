// ==UserScript==
// @name         ShuangCustomAssets Beta
// @name:zh      Shuang自定义道具 Beta
// @namespace    https://gitgud.io/yeshuang26/shuangcustomassets
// @version      0.2.0-beta.1
// @description  Shuang自定义道具 Beta（Cloudflare Pages test 分支；请先停用正式版 loader）
// @author       Shuang
// @supportURL   https://discord.gg/vdhWjMpm8C
// @icon         https://test.shuang-custom-assets.pages.dev/SCA_slider.png
// @match        https://*.bondageprojects.elementfx.com/R*/*
// @match        https://*.bondage-europe.com/R*/*
// @match        https://*.bondageeurope.com/R*/*
// @match        https://*.bondageprojects.com/R*/*
// @match        https://*.bondage-asia.com/club/R*/*
// @grant        none
// @run-at       document-start
// @updateURL    https://test.shuang-custom-assets.pages.dev/loader.beta.user.js
// @downloadURL  https://test.shuang-custom-assets.pages.dev/loader.beta.user.js
// ==/UserScript==

(() => {
    const supportedDomains = [
        'bondageprojects.elementfx.com',
        'bondage-europe.com',
        'bondageeurope.com',
        'bondageprojects.com',
        'bondage-asia.com'
    ];

    const isSupportedDomain = supportedDomains.some(domain =>
        window.location.hostname.includes(domain)
    );
    if (!isSupportedDomain) {
        console.warn('[SCA Beta] 当前页面不在支持的游戏域名内，跳过加载');
        return;
    }

    // 正式版和 Beta 共用同一个启动守卫，正式版先加载时 Beta 会被跳过
    if (globalThis.__ShuangAssetsStartup) {
        console.warn('[SCA Beta] 检测到已有 ShuangCustomAssets 启动，跳过 Beta（请先停用正式版 loader 再刷新）');
        return;
    }

    const url = `https://test.shuang-custom-assets.pages.dev/assets/main.js?t=${Date.now()}`;
    console.log('[SCA Beta] 正在加载测试版:', url);
    import(url)
        .then(() => console.log('[SCA Beta] 加载成功'))
        .catch(error => console.error('[SCA Beta] 加载失败:', error));
})();
