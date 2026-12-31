import { DEFAULT_CUTOUT_TOLERANCE, DEFAULT_CUTOUT_FEATHER } from "./backgroundRemovalCore.mjs";
import { HALO_DEFAULTS, normalizeHaloStyle } from "./haloStyle.mjs";
import { ASSET_BASES } from "./mirrors.js";

export const SETTINGS_KEY = "ShuangCustomAssets";

function hostnameOf(origin) {
    try {
        return new URL(origin).hostname;
    } catch (_) {
        return null;
    }
}

// 由 ASSET_BASES（镜像清单 + 入口来源）推导，而不是只硬编码主 CDN 域名，
// 这样 github.io / netlify.app 镜像、以及插件自身的入口域名都会被当作可信源。
export const ALWAYS_ALLOWED_DOMAINS = [...new Set(ASSET_BASES.map(hostnameOf).filter(Boolean))];

export const DEFAULT_ALLOWED_DOMAINS = [
    "github.io", "gitlab.io", "ibb.co", "imgbb.com", "imgchest.com",
    "imgur.com", "postimg.cc", "hd-r.icu",
    "catbox.moe", "litter.catbox.moe",
    "pub-*.r2.dev", "r2.cloudflarestorage.com",
    "cdn.discordapp.com", "media.discordapp.net",
    ...ALWAYS_ALLOWED_DOMAINS
];

const DEFAULTS = {
    settingsVersion: 2,
    urlLoadMode: "whitelist",
    pluginEnabled: true,
    imagesEnabled: true,
    refreshWidgetEnabled: true,
    // 自定义贴图加载范围：none / self / owner / lover / whitelist / friends / all（见 lib/playerLoadScope.mjs）
    playerLoadScope: "all",
    tietieHaloEnabled: true,
    tietieBodyClickEnabled: true,
    tietieGlobalHighlightEnabled: false,
    tietieHaloColor: HALO_DEFAULTS.color,
    tietieHaloWidth: HALO_DEFAULTS.width,
    tietieHaloBlur: HALO_DEFAULTS.blur,
    tietieHaloAlpha: HALO_DEFAULTS.alpha,
    allowedDomains: [...DEFAULT_ALLOWED_DOMAINS],
    domainWarningEnabled: true,
    animatedImageEnabled: true,
    backgroundRemovalTolerance: DEFAULT_CUTOUT_TOLERANCE,
    backgroundRemovalFeather: DEFAULT_CUTOUT_FEATHER,
    gifFrameRate: 100,
    gifFpsSyncGame: false,
    blockedPlayers: [],
    // 留空 = 不启用；直连加载失败时才按模板走代理（见 lib/corsProxy.mjs）
    corsProxyTemplate: "",
    // 代理策略：always = 所有贴图都先走代理；fallback = 直连失败后才走代理
    proxyMode: "always",
    imageLimitsEnabled: false,
    imageLimitMaxBytes: 20971520,
    imageLimitMaxFramePixels: 16777216,
    imageLimitMaxAnimationPixels: 33554432,
    imageLimitMaxAnimationFrames: 300,
    imageLimitTimeoutMs: 60000,
    // 贴图网络下载并发上限（静态图片与动图嗅探共用），默认 4
    textureDownloadConcurrency: 4,
};

const _hydratedSettings = new WeakSet();

export function getSettings() {
    if (!Player.ExtensionSettings) Player.ExtensionSettings = {};
    let s = Player.ExtensionSettings[SETTINGS_KEY];
    if (!s) {
        s = { ...DEFAULTS, allowedDomains: [...DEFAULT_ALLOWED_DOMAINS] };
        Player.ExtensionSettings[SETTINGS_KEY] = s;
        _hydratedSettings.add(s);
        return s;
    }
    // 已经完成过默认值补齐/迁移的直接返回；settingsVersion 被删除（读档/测试重置）时重新走一遍
    if ((s.settingsVersion ?? 0) >= 2 && _hydratedSettings.has(s)) return s;
    // v2：下载超时默认值 15 秒 → 60 秒；只迁移仍停留在旧默认值的账号一次
    if ((s.settingsVersion ?? 1) < 2) {
        if (s.imageLimitTimeoutMs === 15000) s.imageLimitTimeoutMs = 60000;
        s.settingsVersion = 2;
    }
    // 老用户已有设置对象但可能缺新字段：合并默认值补齐，避免 undefined 导致开关显示错误
    for (const [k, v] of Object.entries(DEFAULTS)) {
        if (s[k] === undefined) s[k] = k === "allowedDomains" ? [...DEFAULT_ALLOWED_DOMAINS] : v;
    }
    _hydratedSettings.add(s);
    return s;
}

/** 房间光圈与设置页预览共用的规范化样式（颜色/粗细/发光/透明度） */
export function getHaloStyle() {
    const s = getSettings();
    return normalizeHaloStyle({
        color: s.tietieHaloColor,
        width: s.tietieHaloWidth,
        blur: s.tietieHaloBlur,
        alpha: s.tietieHaloAlpha,
    });
}
