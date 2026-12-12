const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let proxy;
test.before(async () => {
    proxy = await import(pathToFileURL(path.join(__dirname, "../src/lib/corsProxy.mjs")).href);
});

test("空模板或纯空白等于关闭代理", () => {
    assert.equal(proxy.proxyTemplateError(""), null);
    assert.equal(proxy.buildProxyUrl("", "https://img.example/a.png"), null);
    assert.equal(proxy.buildProxyUrl("   ", "https://img.example/a.png"), null);
});

test("{url} 插入 URL 编码后的地址，{url_raw} 原样插入", () => {
    const target = "https://img.example/a.png?x=1&y=2";
    assert.equal(
        proxy.buildProxyUrl("https://proxy.example/?url={url}", target),
        "https://proxy.example/?url=" + encodeURIComponent(target),
    );
    assert.equal(
        proxy.buildProxyUrl("https://proxy.example/{url_raw}", target),
        "https://proxy.example/" + target,
    );
    // 同一个模板里两个占位符各自独立替换
    assert.equal(
        proxy.buildProxyUrl("https://proxy.example/?enc={url}&raw={url_raw}", "https://img.example/a b.png"),
        "https://proxy.example/?enc=" + encodeURIComponent("https://img.example/a b.png") + "&raw=https://img.example/a b.png",
    );
});

test("模板校验：缺占位符、非 https、无法构造都拒绝，且不会生成代理地址", () => {
    assert.equal(proxy.proxyTemplateError("https://proxy.example/?url="), "missing_placeholder");
    assert.equal(proxy.proxyTemplateError("http://proxy.example/?url={url}"), "not_https");
    assert.equal(proxy.proxyTemplateError("javascript:alert(1)"), "missing_placeholder");
    assert.equal(proxy.proxyTemplateError("{url}"), "invalid_url");
    assert.equal(proxy.proxyTemplateError("https://proxy.example/?url={url}"), null);
    assert.equal(proxy.buildProxyUrl("https://proxy.example/?url=", "https://img.example/a.png"), null);
    assert.equal(proxy.buildProxyUrl("http://proxy.example/?url={url}", "https://img.example/a.png"), null);
});

test("模板会去首尾空白并限制长度", () => {
    assert.equal(proxy.normalizeProxyTemplate("  https://proxy.example/{url}  "), "https://proxy.example/{url}");
    assert.equal(proxy.normalizeProxyTemplate(null), "");
    assert.equal(proxy.normalizeProxyTemplate("x".repeat(600)).length, proxy.PROXY_TEMPLATE_LIMIT);
});

test("原网址里的 {url} 字样不会被二次替换", () => {
    // {url_raw} 插入的内容里若含 {url}，单次替换不会再去解析它
    assert.equal(
        proxy.buildProxyUrl("https://proxy.example/{url_raw}", "https://img.example/{url}"),
        "https://proxy.example/https://img.example/{url}",
    );
});

test("代理策略只接受 fallback，其他值一律按 always", () => {
    assert.equal(proxy.normalizeProxyMode("fallback"), "fallback");
    assert.equal(proxy.normalizeProxyMode("always"), "always");
    assert.equal(proxy.normalizeProxyMode(undefined), "always");
    assert.equal(proxy.normalizeProxyMode("bogus"), "always");
    assert.equal(proxy.normalizeProxyMode(null), "always");
});
