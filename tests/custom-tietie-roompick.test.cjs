const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let pick;
test.before(async () => {
    pick = await import(pathToFileURL(path.join(__dirname, "../src/assets/customTietie/roomPick.mjs")).href);
});

const geo = (x, y, w = 500, h = 1000, rotation = 0) => ({ x, y, w, h, pivotX: x + w / 2, pivotY: y + h / 2, rotation });
const SRC = { x: 0, y: 0, w: 500, h: 1000 };
const body = (id, geometry, extra = {}) => ({ id, geometry, source: SRC, displaced: true, ...extra });
// 两个格子：A 在 0..400，B 在 400..800
const slots = [
    { id: 1, x: 0, y: 0, w: 400, h: 1000, zoom: 1 },
    { id: 2, x: 400, y: 0, w: 400, h: 1000, zoom: 1 },
];
const always = () => true;

test("A 的头叠在 B 的头上：点头选到 A，点 B 的身体选到 B（前面挡后面，但透明处穿透）", () => {
    // B 在后、A 在前；A 的画布只有上方 0..200 有像素（只有头），B 全身都有
    const B = body(2, geo(400, 0), { displaced: false });
    const A = body(1, geo(400, 0));
    const alpha = (b, x, y) => b.id === 2 || y < 200;
    assert.equal(pick.resolveVisualTarget(600, 100, slots, [B, A], alpha).id, 1, "头部：前面的 A");
    assert.equal(pick.resolveVisualTarget(600, 600, slots, [B, A], alpha).id, 2, "身体：A 透明，穿透到 B");
});

test("前面的人物不透明处挡住后面的人物", () => {
    const back = body(1, geo(400, 0));
    const front = body(2, geo(400, 0), { displaced: false });
    assert.equal(pick.resolveVisualTarget(600, 500, slots, [back, front], always).id, 2);
});

test("所有画出来的人物都参与遮挡，但只有本页格子里的人可被选：跨页补画的人被略过", () => {
    const offPage = body(99, geo(400, 0));
    const real = body(2, geo(400, 0), { displaced: false });
    assert.equal(pick.resolveVisualTarget(600, 500, slots, [real, offPage], always).id, 2);
});

test("整个点都透明时，退回被位移成员的原本格子；没被位移的成员不介入", () => {
    const moved = body(1, geo(900, 0));
    const hit = pick.resolveVisualTarget(100, 500, slots, [moved], () => false);
    assert.equal(hit.via, "slot");
    assert.equal(hit.id, 1);
    assert.equal(hit.body.geometry.x, 900, "光圈画在他实际画出的位置");
    const notMoved = body(1, geo(0, 0), { displaced: false });
    assert.equal(pick.resolveVisualTarget(100, 500, slots, [notMoved], () => false), null);
    assert.equal(pick.resolveVisualTarget(1700, 500, slots, [moved], () => false), null);
});

test("点击接手规则：视觉选到的人和 BC 原生格子的人不同才接手", () => {
    const moved = body(1, geo(900, 0));
    const hit = pick.resolveVisualTarget(1100, 500, slots, [moved], always);
    assert.equal(hit.via, "pixel");
    assert.equal(pick.shouldRedirectClick(hit, pick.nativeSlotAt(1100, 500, slots)), true, "不在任何格子里");
    const same = pick.resolveVisualTarget(100, 500, slots, [body(1, geo(0, 0))], always);
    assert.equal(pick.shouldRedirectClick(same, pick.nativeSlotAt(100, 500, slots)), false, "原生本来就会选他");
    const slotHit = pick.resolveVisualTarget(100, 500, slots, [moved], () => false);
    assert.equal(pick.shouldRedirectClick(slotHit, pick.nativeSlotAt(100, 500, slots)), false, "格子回退交给原生");
    assert.equal(pick.shouldRedirectClick(null, null), false);
});

test("screenToSource 逆向还原 SourcePos、翻转与旋转", () => {
    const src = { x: 0, y: 100, w: 500, h: 800 };
    const b = { id: 1, geometry: geo(1000, 0, 250, 400), source: src };
    let p = pick.screenToSource(b, 1125, 200);
    assert.ok(Math.abs(p.px - 250) < 1e-9 && Math.abs(p.py - (100 + 400)) < 1e-9);
    p = pick.screenToSource({ ...b, mirror: true }, 1050, 200);
    assert.ok(Math.abs(p.px - 400) < 1e-9, "镜像：左 20% → 来源 80%");
    p = pick.screenToSource({ ...b, invert: true }, 1125, 40);
    assert.ok(Math.abs(p.py - (100 + 720)) < 1e-9, "反转：上 10% → 来源 90%");
    assert.equal(pick.screenToSource(b, 900, 200), null, "矩形外");
    const rot = { id: 1, geometry: geo(0, 0, 500, 1000, 90), source: SRC };
    // 旋转 90°：围绕中心 (250,500)，来源左上角落在屏幕 (750,250)；来源 x 轴朝屏幕下、y 轴朝屏幕左
    p = pick.screenToSource(rot, 749, 255);
    assert.ok(p && Math.abs(p.px - 5) < 1e-6 && Math.abs(p.py - 1) < 1e-6, JSON.stringify(p));
});

test("bodyDrawMatrix 与 screenToSource 互为逆运算（含旋转/镜像/反转/SourcePos）", () => {
    const cases = [
        { geometry: geo(100, 50, 250, 500, 0), source: { x: 0, y: 0, w: 500, h: 1000 } },
        { geometry: geo(100, 50, 250, 500, 37), source: { x: 0, y: 120, w: 500, h: 800 }, mirror: true },
        { geometry: geo(300, 20, 500, 900, -120), source: { x: 0, y: 0, w: 500, h: 1000 }, invert: true },
        { geometry: geo(10, 10, 400, 800, 200), source: { x: 0, y: 40, w: 500, h: 900 }, mirror: true, invert: true },
    ];
    for (const c of cases) {
        const m = pick.bodyDrawMatrix(c);
        for (const [px, py] of [[10, c.source.y + 10], [250, c.source.y + c.source.h / 2], [400, c.source.y + c.source.h - 20]]) {
            const x = m[0] * px + m[2] * py + m[4];
            const y = m[1] * px + m[3] * py + m[5];
            const back = pick.screenToSource(c, x, y);
            assert.ok(back, "矩阵算出的屏幕点必须落在身体内");
            assert.ok(Math.abs(back.px - px) < 1e-6 && Math.abs(back.py - py) < 1e-6, JSON.stringify([c, px, py, back]));
        }
    }
});

test("点击局部坐标：缩放还原、名字区 ClickY>900，镜像/反转同向还原", () => {
    const body = { id: 1, geometry: geo(1000, 100, 250, 500) };     // 0.5 倍
    const mid = pick.bodyLocalClick(body, 1125, 350);
    assert.ok(Math.abs(mid.x - 250) < 1e-9 && Math.abs(mid.y - 500) < 1e-9);
    assert.ok(pick.bodyLocalClick(body, 1125, 590).y > 900, "脚底附近属于名字区");
    const mirrored = pick.bodyLocalClick({ ...body, mirror: true }, 1050, 350);
    assert.ok(Math.abs(mirrored.x - 400) < 1e-9, "左侧 100 → 镜像后右侧 400");
    const inverted = pick.bodyLocalClick({ ...body, invert: true }, 1125, 150);
    assert.ok(Math.abs(inverted.y - 900) < 1e-9);
});

test("对话框回归：不在画房间、也不在预览时，不论 frameModel 残留什么都不套用身体变换", () => {
    const frameModel = { byMember: new Map([[7, { gid: "g", member: { rotation: 45 } }]]) };
    assert.equal(pick.bodyTransformNode(7, { previewNodes: null, frameModel, inRoomDraw: false }), null);
    assert.ok(pick.bodyTransformNode(7, { previewNodes: null, frameModel, inRoomDraw: true }), "房间绘制时照常套用");
});

test("外观预览只认预览节点，不会回退到房间残留的 frameModel", () => {
    const frameModel = { byMember: new Map([[7, { gid: "room" }]]) };
    const previewNodes = new Map([[8, { gid: "preview" }]]);
    assert.equal(pick.bodyTransformNode(8, { previewNodes, frameModel, inRoomDraw: false }).gid, "preview");
    assert.equal(pick.bodyTransformNode(7, { previewNodes, frameModel, inRoomDraw: false }), null);
});

test("同一成员被画两次（正常 + 眨眼画布）：取最后画出的不透明身体，透明则回退到前一条", () => {
    const normal = body(1, geo(900, 0));
    const blink = body(1, geo(900, 0));
    assert.equal(pick.resolveVisualTarget(1100, 500, slots, [normal, blink], always).body, blink, "后画的在上层");
    const alpha = (b) => b === normal;   // 眨眼画布在该点透明，正常画布不透明
    const hit = pick.resolveVisualTarget(1100, 500, slots, [normal, blink], alpha);
    assert.equal(hit.via, "pixel");
    assert.equal(hit.body, normal, "光圈应采样真正不透明的那张画布");
});

test("旋转 90° 的身体按旋转后的矩形命中，坐标反解到来源画布", () => {
    // geo(0,0,500,1000) 绕中心 (250,500) 顺时针 90° 后占 x -250..750、y 250..750
    const rot = body(1, geo(0, 0, 500, 1000, 90));
    const farSlots = [{ id: 1, x: 900, y: 0, w: 400, h: 1000, zoom: 1 }];
    assert.equal(pick.resolveVisualTarget(250, 100, farSlots, [rot], always), null, "原矩形内、旋转后已不覆盖");
    const hit = pick.resolveVisualTarget(-100, 500, farSlots, [rot], always);
    assert.equal(hit?.id, 1);
    assert.equal(hit.via, "pixel");
    const p = pick.screenToSource(rot, -100, 500);
    assert.ok(Math.abs(p.px - 250) < 1e-6 && Math.abs(p.py - 850) < 1e-6, JSON.stringify(p));
    assert.equal(pick.shouldRedirectClick(hit, pick.nativeSlotAt(-100, 500, farSlots)), true, "旋转伸出的部分不在任何格子里");
});

test("旋转 180° 的身体覆盖范围不变，点击与像素都映射到对角", () => {
    const flipped = body(1, geo(0, 0, 500, 1000, 180));
    const local = pick.bodyLocalClick(flipped, 100, 150);
    assert.ok(Math.abs(local.x - 400) < 1e-9 && Math.abs(local.y - 850) < 1e-9, JSON.stringify(local));
    const p = pick.screenToSource(flipped, 100, 150);
    assert.ok(Math.abs(p.px - 400) < 1e-9 && Math.abs(p.py - 850) < 1e-9, JSON.stringify(p));
    assert.equal(pick.resolveVisualTarget(250, 500, slots, [flipped], always)?.via, "pixel");
});

test("旋转后的身体整点透明：仍按原格子回退，回退携带旋转后的身体", () => {
    const moved = body(1, geo(900, 0, 500, 1000, 90));
    const hit = pick.resolveVisualTarget(100, 500, slots, [moved], () => false);
    assert.equal(hit.via, "slot");
    assert.equal(hit.id, 1);
    assert.equal(hit.body.geometry.rotation, 90);
});

test("其他模组位移检测：偏离原生槽位才算，舍入误差不算", () => {
    const slot = { id: 1, x: 100, y: 50, w: 400, h: 1000, zoom: 1 };
    assert.equal(pick.bodyAwayFromSlot({ x: 101, y: 51 }, slot), false, "1px 舍入误差");
    assert.equal(pick.bodyAwayFromSlot({ x: 103, y: 50 }, slot), true);
    assert.equal(pick.bodyAwayFromSlot({ x: 100, y: 53 }, slot), true);
    assert.equal(pick.bodyAwayFromSlot(null, slot), false, "没有身体");
    assert.equal(pick.bodyAwayFromSlot({ x: 0, y: 0 }, null), false, "没有槽位");
});
