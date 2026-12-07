const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let style;
test.before(async () => {
    style = await import(pathToFileURL(path.join(__dirname, "../src/lib/haloStyle.mjs")).href);
});

test("缺省值等于默认样式", () => {
    assert.deepEqual(style.normalizeHaloStyle(), style.HALO_DEFAULTS);
});

test("范围钳制与取整：粗细 1..12、模糊 0..40、透明度 0.1..1", () => {
    const high = style.normalizeHaloStyle({ color: "#ff8800", width: 99, blur: -5, alpha: 3 });
    assert.equal(high.color, "#ff8800");
    assert.equal(high.width, 12);
    assert.equal(high.blur, 0);
    assert.equal(high.alpha, 1);
    // range/input 传进来的是字符串
    const rounded = style.normalizeHaloStyle({ width: "3.6", blur: "12.4", alpha: "0.456" });
    assert.equal(rounded.width, 4);
    assert.equal(rounded.blur, 12);
    assert.equal(rounded.alpha, 0.46);
});

test("非法颜色与 NaN 回落默认值", () => {
    const s = style.normalizeHaloStyle({ color: "red", width: "abc", blur: NaN, alpha: undefined });
    assert.equal(s.color, style.HALO_DEFAULTS.color);
    assert.equal(s.width, style.HALO_DEFAULTS.width);
    assert.equal(s.blur, style.HALO_DEFAULTS.blur);
    assert.equal(s.alpha, style.HALO_DEFAULTS.alpha);
    // 大小写合法的 6 位十六进制原样保留
    assert.equal(style.normalizeHaloStyle({ color: "#4DD0E1" }).color, "#4DD0E1");
});

test("名字高亮描边随颜色明暗自适应", () => {
    assert.equal(style.haloTextOutline("#4DD0E1"), "Black");
    assert.equal(style.haloTextOutline("#FFFFFF"), "Black");
    assert.equal(style.haloTextOutline("#000000"), "White");
    assert.equal(style.haloTextOutline("not-a-color"), "Black");
});
