const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let layout;

test.before(async () => {
    layout = await import(pathToFileURL(path.join(__dirname, "../src/assets/customTietie/layout.mjs")).href);
});

test("默认帧参数不改变组长坐标", () => {
    const anchor = { X: 320, Y: 880, Zoom: 1 };
    const frame = layout.frameOf(anchor, layout.defaultFrame());
    assert.deepEqual(frame, { X: 320, Y: 880, Zoom: 1 });
});

test("dx/dy 按房间缩放换算，zoom 叠加尺寸", () => {
    const anchor = { X: 300, Y: 900, Zoom: 2 };
    const frame = layout.frameOf(anchor, { dx: 10, dy: -20, zoom: 0.5, px: 250, py: 1000 });
    assert.equal(frame.X, 300 + 20, "dx 乘 anchor.Zoom");
    assert.equal(frame.Y, 900 - 40, "dy 乘 anchor.Zoom");
    assert.equal(frame.Zoom, 1, "最终缩放 = 房间缩放 × 成员缩放");
});

test("组块插入位置：第一排居中，不粘 1 号位", () => {
    // 20 人房间，两人组：第一排 5 格，居中到 2,3（0-based）
    assert.equal(layout.blockInsertIndex(9, 2, 20, 10, 5), 2);
    // 组长在第 2 页：放在第 2 页第一排中心
    assert.equal(layout.blockInsertIndex(10, 2, 20, 10, 5), 12);
    // 三人组正好占第一排 1,2,3
    assert.equal(layout.blockInsertIndex(9, 3, 20, 10, 5), 1);
    // 六人组超过一排：整页居中 2..7
    assert.equal(layout.blockInsertIndex(9, 6, 20, 10, 5), 2);
    // 满员 10 人：占满第 2 页
    assert.equal(layout.blockInsertIndex(10, 10, 20, 10, 5), 10);
    // 房间总共 4 人：按 4 格居中，两人组放 1,2
    assert.equal(layout.blockInsertIndex(3, 2, 4, 10, 5), 1);
});

test("组块优先放进两页交集，避免跨页两团", () => {
    // 12 人房间，两页第一排交集 2..5；两人组放 3,4，翻页都在顶排且完整
    assert.equal(layout.blockInsertIndex(9, 2, 12, 10, 5), 3);
    // 13 人房间，第一排交集 3..5，两人组放 3,4
    assert.equal(layout.blockInsertIndex(9, 2, 13, 10, 5), 3);
    // 19 人房间，交集只有 1 格，放不下两人组：按组长页放
    assert.equal(layout.blockInsertIndex(18, 2, 19, 10, 5), 11);
    assert.equal(layout.blockInsertIndex(0, 2, 19, 10, 5), 2);
    // 15 人房间，六人组放不进交集：整体留在组长页
    assert.equal(layout.blockInsertIndex(9, 6, 15, 10, 5), 2);
    assert.equal(layout.blockInsertIndex(10, 6, 15, 10, 5), 7);
});

test("对齐点偏离脚底中心时反解位置", () => {
    const anchor = { X: 400, Y: 800, Zoom: 1 };
    const atChest = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 250, py: 400 });
    assert.equal(atChest.X, 400);
    assert.equal(atChest.Y, 800 - (400 - 1000) * 1, "对齐点抬高 600 → 画布下移补偿");
    const atLeft = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 0, py: 1000 });
    assert.equal(atLeft.X, 400 + 250, "对齐点左移 250 → 画布右移补偿");
});
