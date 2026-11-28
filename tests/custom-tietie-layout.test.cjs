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

test("组块插入位置：留在组长原页，不强制页首", () => {
    // 组长在第 1 页最后一个（0-based 9），两人组跨页 → 放到 8,9
    assert.equal(layout.blockInsertIndex(9, 0, 2, 8, 10), 8);
    // 组长是块内第二个 → 插入 8 后组长仍在 9
    assert.equal(layout.blockInsertIndex(9, 1, 2, 8, 10), 8);
    // 组长在第 2 页第一个 → 留在 10,11
    assert.equal(layout.blockInsertIndex(10, 0, 2, 18, 10), 10);
    assert.equal(layout.blockInsertIndex(10, 1, 2, 18, 10), 10);
    // 满员 10 人：只能占满整页
    assert.equal(layout.blockInsertIndex(10, 0, 10, 10, 10), 10);
    // 列表不足一页：贴到末尾
    assert.equal(layout.blockInsertIndex(9, 0, 2, 5, 10), 5);
});

test("对齐点偏离脚底中心时反解位置", () => {
    const anchor = { X: 400, Y: 800, Zoom: 1 };
    const atChest = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 250, py: 400 });
    assert.equal(atChest.X, 400);
    assert.equal(atChest.Y, 800 - (400 - 1000) * 1, "对齐点抬高 600 → 画布下移补偿");
    const atLeft = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 0, py: 1000 });
    assert.equal(atLeft.X, 400 + 250, "对齐点左移 250 → 画布右移补偿");
});
