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

test("视觉中心按 X + 250 * Zoom 计算", () => {
    assert.equal(layout.frameCenterX({ X: 100, Y: 0, Zoom: 2 }), 600);
    assert.equal(layout.frameCenterX({ X: 100, Y: 0, Zoom: 0.5 }), 225);
});

test("房间格子中心是 CharX + Space / 2", () => {
    assert.equal(layout.slotCenterX(0, 5, 1000), 100);
    assert.equal(layout.slotCenterX(0, 1, 1000), 250);
    assert.equal(layout.slotCenterX(100, 3, 1000), 100 + 1000 / 6);
});

test("memberQuad 围绕对齐点旋转四个角", () => {
    const quad = layout.memberQuad(
        { X: 100, Y: 200, Zoom: 1 },
        { px: 250, py: 1000, rotation: 90 },
    );
    const expected = [[1350, 950], [1350, 1450], [350, 1450], [350, 950]];
    quad.forEach((p, i) => {
        assert.ok(Math.abs(p.x - expected[i][0]) < 1e-9, `corner ${i} x`);
        assert.ok(Math.abs(p.y - expected[i][1]) < 1e-9, `corner ${i} y`);
    });
});

test("geometryQuad 使用实际 DrawImageEx 目标矩形和旋转中心", () => {
    const geo = { x: 100, y: 200, w: 500, h: 1000, pivotX: 350, pivotY: 1200, rotation: 90 };
    const quad = layout.geometryQuad(geo);
    const expected = [[1350, 950], [1350, 1450], [350, 1450], [350, 950]];
    quad.forEach((p, i) => {
        assert.ok(Math.abs(p.x - expected[i][0]) < 1e-9, `geometry corner ${i} x`);
        assert.ok(Math.abs(p.y - expected[i][1]) < 1e-9, `geometry corner ${i} y`);
    });
    const local = layout.geometryLocalPoint(geo, 1350, 950);
    assert.ok(Math.abs(local.x - 100) < 1e-9);
    assert.ok(Math.abs(local.y - 200) < 1e-9);
});

test("memberCenter 是旋转后的画布中心", () => {
    const center = layout.memberCenter(
        { X: 100, Y: 200, Zoom: 1 },
        { px: 250, py: 1000, rotation: 90 },
    );
    assert.ok(Math.abs(center.x - 850) < 1e-9);
    assert.ok(Math.abs(center.y - 1200) < 1e-9);
});

test("normalizeAngle 归一化到 -180..180 并保留 180", () => {
    assert.equal(layout.normalizeAngle(0), 0);
    assert.equal(layout.normalizeAngle(180), 180);
    assert.equal(layout.normalizeAngle(195), -165);
    assert.equal(layout.normalizeAngle(-195), 165);
    assert.equal(layout.normalizeAngle(540), 180);
});

test("rotationHandle 跟随成员旋转", () => {
    const frame = { X: 100, Y: 200, Zoom: 1 };
    const member = { px: 250, py: 1000, rotation: 0 };
    assert.deepEqual(layout.rotationHandle(frame, member), { x: 350, y: 172, r: 11 });
    const rotated = layout.rotationHandle(frame, { ...member, rotation: 90 });
    assert.ok(Math.abs(rotated.x - 1378) < 1e-9);
    assert.ok(Math.abs(rotated.y - 1200) < 1e-9);
});

test("对齐点偏离脚底中心时反解位置", () => {
    const anchor = { X: 400, Y: 800, Zoom: 1 };
    const atChest = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 250, py: 400 });
    assert.equal(atChest.X, 400);
    assert.equal(atChest.Y, 800 - (400 - 1000) * 1, "对齐点抬高 600 → 画布下移补偿");
    const atLeft = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 0, py: 1000 });
    assert.equal(atLeft.X, 400 + 250, "对齐点左移 250 → 画布右移补偿");
});
