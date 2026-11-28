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

test("本页第一排锚点只用最上面一排", () => {
    const anchor = layout.firstRowAnchor([
        { X: 100, Y: 0, Zoom: 1 },
        { X: 300, Y: 0, Zoom: 1 },
        { X: 900, Y: 500, Zoom: 2 },
    ]);
    assert.deepEqual(anchor, { X: 200, Y: 0, Zoom: 1 });
});

test("组不在本页时按第一排锚点居中", () => {
    const anchor = { X: 400, Y: 0, Zoom: 1 };
    const members = [
        { dx: 0, dy: 0, zoom: 1, px: 250, py: 1000 },
        { dx: 100, dy: 0, zoom: 1, px: 250, py: 1000 },
    ];
    const transform = layout.pageTransform(members, anchor);
    assert.equal(transform.anchor, anchor);
    // frameOf 未偏移帧 X = 400/500，平均 450；整组左移到中心 400
    assert.equal(transform.shiftX, -50);
});

test("对齐点偏离脚底中心时反解位置", () => {
    const anchor = { X: 400, Y: 800, Zoom: 1 };
    const atChest = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 250, py: 400 });
    assert.equal(atChest.X, 400);
    assert.equal(atChest.Y, 800 - (400 - 1000) * 1, "对齐点抬高 600 → 画布下移补偿");
    const atLeft = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 0, py: 1000 });
    assert.equal(atLeft.X, 400 + 250, "对齐点左移 250 → 画布右移补偿");
});
