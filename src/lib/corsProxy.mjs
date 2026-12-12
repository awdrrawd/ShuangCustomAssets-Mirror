/**
 * CORS 代理模板（纯函数，方便 Node 单测）。
 *
 * 用户填写形如 `https://proxy.example.com/?url={url}` 的模板：
 * - `{url}`     替换成 URL 编码后的原图地址（适合 query 参数式代理）
 * - `{url_raw}` 原样替换（适合路径式代理，例如 `https://proxy.example.com/{url_raw}`）
 *
 * 留空 = 不启用代理；只有直连加载失败时才会改用代理，地址本身不会被改写进道具。
 */

/** 模板长度上限，避免一串误粘贴把设置同步包撑爆 */
export const PROXY_TEMPLATE_LIMIT = 500;

/** 把设置里的原始字符串整理成可保存的模板（去首尾空白、截断） */
export function normalizeProxyTemplate(value) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, PROXY_TEMPLATE_LIMIT);
}

/**
 * 检查模板是否可用。
 * @param {string} template
 * @returns {null|"missing_placeholder"|"invalid_url"|"not_https"} null 表示可用或未配置
 */
export function proxyTemplateError(template) {
    if (!template) return null;
    if (!template.includes("{url}") && !template.includes("{url_raw}")) return "missing_placeholder";
    // 用占位地址试构造一次，确认模板本身是合法的 https URL
    const probe = template.replace(/\{url(_raw)?\}/g, (match, raw) => (
        raw ? "https://example.com/a.png" : "https%3A%2F%2Fexample.com%2Fa.png"
    ));
    let parsed;
    try { parsed = new URL(probe); } catch (_) { return "invalid_url"; }
    if (parsed.protocol !== "https:") return "not_https";
    return null;
}

/**
 * 依模板生成代理地址；模板无效或留空时返回 null（调用方按直连失败处理）。
 * @param {string} template
 * @param {string} url - 原图地址
 * @returns {string|null}
 */
export function buildProxyUrl(template, url) {
    const tpl = normalizeProxyTemplate(template);
    if (!tpl || typeof url !== "string" || !url) return null;
    if (proxyTemplateError(tpl)) return null;
    return tpl.replace(/\{url(_raw)?\}/g, (match, raw) => (
        raw ? url : encodeURIComponent(url)
    ));
}

/** 代理策略：always = 所有贴图都先走代理；fallback = 直连失败后才走代理 */
export function normalizeProxyMode(value) {
    return value === "fallback" ? "fallback" : "always";
}
