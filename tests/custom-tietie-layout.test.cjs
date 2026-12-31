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

test("组锚点取首排全部可见组员格子的均值，不依赖已画到第几个", () => {
    const slot = { idx: 2, charX: 100, charY: 0, space: 200, zoom: 1 };
    // 下标 2/3/4 在第一排，5 在第二排；锚点只平均第一排，不包含 5
    assert.deepEqual(layout.groupAnchorFromSlots(slot, [2, 3, 4, 5]), {
        X: 400, Y: 0, Zoom: 1,
    });
    // 即使只传首个组员自己，锚点也按完整成员列表算，首帧不会落在原生槽位
    assert.equal(layout.groupAnchorFromSlots(slot, [2, 3, 4, 5]).X, 400);
    assert.notEqual(layout.groupAnchorFromSlots(slot, [2, 3, 4, 5]).X, 200);
});

test("组锚点支持首排空位与整组落在第二排", () => {
    const row1 = { idx: 7, charX: 80, charY: 1000, space: 200, zoom: 1 };
    assert.equal(layout.groupAnchorFromSlots(row1, [7, 8]).X, 80 + 200 / 2 + 100);
    assert.deepEqual(layout.groupAnchorFromSlots(row1, [7, 8]), {
        X: 280, Y: 1000, Zoom: 1,
    });
    // 组跨排：只取与最小下标同排的成员
    const row0 = { idx: 2, charX: 100, charY: 0, space: 200, zoom: 1 };
    assert.equal(layout.groupAnchorFromSlots(row0, [2, 3, 4, 5, 6]).X, 400);
});

test("组锚点按成员实际下标平均，兼容不连续格子", () => {
    const slot = { idx: 1, charX: 100, charY: 0, space: 200, zoom: 1 };
    const anchor = layout.groupAnchorFromSlots(slot, [1, 3, 4]);
    // 中心分别为 100+100=200、100+2*200+100=600、100+3*200+100=800
    assert.equal(anchor.X, (200 + 600 + 800) / 3);
});

test("组锚点只接受当前页第一个组员的格子参数", () => {
    const slot = { idx: 3, charX: 100, charY: 0, space: 200, zoom: 1 };
    assert.equal(layout.groupAnchorFromSlots(slot, [2, 3, 4]), null);
    assert.equal(layout.groupAnchorFromSlots(slot, []), null);
});

test("memberQuad 围绕画布自身中心旋转四个角，跟对齐点(px/py)设置无关", () => {
    const frame = { X: 100, Y: 200, Zoom: 1 };
    const quad = layout.memberQuad(frame, { rotation: 90 });
    const expected = [[850, 450], [850, 950], [-150, 950], [-150, 450]];
    quad.forEach((p, i) => {
        assert.ok(Math.abs(p.x - expected[i][0]) < 1e-9, `corner ${i} x`);
        assert.ok(Math.abs(p.y - expected[i][1]) < 1e-9, `corner ${i} y`);
    });
    // 不管 member 选了哪个对齐点（脚底/胸口/头顶），旋转结果都应该一样——
    // 旋转中心固定在画布自身几何中心，不受对齐点影响。
    const withDifferentPivot = layout.memberQuad(frame, { px: 0, py: 0, rotation: 90 });
    assert.deepEqual(withDifferentPivot, quad, "旋转不应受对齐点(px/py)影响");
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

test("memberCenter 是画布自身几何中心，旋转角度和对齐点都不影响它", () => {
    const frame = { X: 100, Y: 200, Zoom: 1 };
    assert.deepEqual(layout.memberCenter(frame), { x: 350, y: 700 });
    // 旋转永远围绕这个点本身转，所以旋转多少度它都不该挪动位置——
    // memberCenter 不再接收 member 参数，这一点本身就是行为保证。
    assert.deepEqual(layout.memberCenter({ X: 100, Y: 200, Zoom: 2 }), { x: 100 + 500, y: 200 + 1000 });
});

test("normalizeAngle 归一化到 -180..180 并保留 180", () => {
    assert.equal(layout.normalizeAngle(0), 0);
    assert.equal(layout.normalizeAngle(180), 180);
    assert.equal(layout.normalizeAngle(195), -165);
    assert.equal(layout.normalizeAngle(-195), 165);
    assert.equal(layout.normalizeAngle(540), 180);
});

test("rotationHandle 跟随成员旋转，围绕画布自身中心而不是对齐点", () => {
    const frame = { X: 100, Y: 200, Zoom: 1 };
    const member = { rotation: 0 };
    assert.deepEqual(layout.rotationHandle(frame, member), { x: 350, y: 172, r: 11 });
    const rotated = layout.rotationHandle(frame, { ...member, rotation: 90 });
    assert.ok(Math.abs(rotated.x - 878) < 1e-9);
    assert.ok(Math.abs(rotated.y - 700) < 1e-9);
});

test("rotationCenterOf 始终是画布自身几何中心", () => {
    assert.deepEqual(layout.rotationCenterOf({ X: 100, Y: 200, Zoom: 1 }), { x: 350, y: 700 });
    assert.deepEqual(layout.rotationCenterOf({ X: 0, Y: 0, Zoom: 2 }), { x: 500, y: 1000 });
});

test("对齐点偏离脚底中心时反解位置", () => {
    const anchor = { X: 400, Y: 800, Zoom: 1 };
    const atChest = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 250, py: 400 });
    assert.equal(atChest.X, 400);
    assert.equal(atChest.Y, 800 - (400 - 1000) * 1, "对齐点抬高 600 → 画布下移补偿");
    const atLeft = layout.frameOf(anchor, { dx: 0, dy: 0, zoom: 1, px: 0, py: 1000 });
    assert.equal(atLeft.X, 400 + 250, "对齐点左移 250 → 画布右移补偿");
});

test("equalButtonLayout 按数量等分总宽度，不同数量都不重叠也不超界", () => {
    for (const count of [1, 2, 3, 4, 5, 6]) {
        const { btnW, step } = layout.equalButtonLayout(360, count, 14);
        assert.ok(btnW > 0, `count=${count} 按钮宽度应为正数`);
        // 相邻按钮左边界的步进 = 按钮宽度 + 间距
        assert.ok(Math.abs(step - btnW - 14) < 1e-9, `count=${count} 步进应等于宽度+间距`);
        // 最后一个按钮的右边界不应超出可用总宽度
        const lastRight = (count - 1) * step + btnW;
        assert.ok(lastRight <= 360 + 1e-9, `count=${count} 最后一个按钮不应超界`);
    }
});

test("equalButtonLayout 对非正数量返回零宽度而不是抛错或负值", () => {
    assert.deepEqual(layout.equalButtonLayout(360, 0), { btnW: 0, step: 0 });
    assert.deepEqual(layout.equalButtonLayout(360, NaN), { btnW: 0, step: 0 });
});
