const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

// 只 import 纯函数模块（不碰 BC 全局），保证可在 Node 里跑
let snap;
let removal;

test.before(async () => {
    snap = await import(pathToFileURL(path.join(__dirname, "../src/assets/customTietie/snapshot.mjs")).href);
    removal = await import(pathToFileURL(path.join(__dirname, "../src/assets/customTietie/removal.mjs")).href);
});

test("前置依赖校验的临时 SIMPLE 角色不会触发贴贴快照清理", () => {
    const validationDummy = {
        Type: "SIMPLE",
        MemberNumber: 0,
        IsPlayer: () => false,
        IsOnline: () => false,
    };
    const realPlayer = { Type: "PLAYER", MemberNumber: 7, IsPlayer: () => true, IsOnline: () => false };
    const onlineMember = { Type: "ONLINE", MemberNumber: 8, IsPlayer: () => false, IsOnline: () => true };
    assert.equal(removal.isRealTietieOwner(validationDummy), false);
    assert.equal(removal.shouldCleanTietieRemoval(validationDummy, "ItemMisc"), false);
    assert.equal(removal.shouldCleanTietieRemoval(validationDummy, ["ItemPelvis", "ItemMisc"]), false);
    assert.equal(removal.shouldCleanTietieRemoval(realPlayer, "ItemMisc"), true);
    assert.equal(removal.shouldCleanTietieRemoval(realPlayer, ["ItemPelvis", "ItemMisc"]), true);
    assert.equal(removal.shouldCleanTietieRemoval(realPlayer, "ItemPelvis"), false);
    assert.equal(removal.shouldCleanTietieRemoval(onlineMember, "ItemMisc"), true);
    assert.equal(removal.isRealTietieOwner({ MemberNumber: 9, IsPlayer: () => true }), true);
    assert.equal(removal.isRealTietieOwner({ MemberNumber: 0, IsPlayer: () => true }), false);
});

test("createSnapshot 以自己为唯一成员与组长", () => {
    const s = snap.createSnapshot(10001, "贴贴组");
    assert.equal(s.leader, 10001);
    assert.equal(s.v, 1);
    assert.equal(s.members.length, 1);
    assert.equal(s.members[0].id, 10001);
    assert.equal(s.members[0].zoom, 1);
    assert.equal(s.members[0].px, 250);
    assert.equal(s.members[0].py, 1000);
    assert.match(s.gid, /^g-10001-/);
});

test("parseSnapshot 夹取脏数据并丢弃非法成员", () => {
    const raw = JSON.stringify({
        gid: "g-1-x", v: "3", by: 7, leader: 999, nextSeq: 9,
        members: [
            { id: 1, seq: 0, zoom: 99, px: -5, py: 5000, dx: "abc" },
            { id: 2, zoom: 0.01 },
            { id: "bad" },
            null,
        ],
    });
    const s = snap.parseSnapshot(raw);
    assert.equal(s.v, 3);
    assert.equal(s.leader, 1, "leader 不在成员里时回退到第一个成员");
    assert.equal(s.members.length, 2);
    assert.equal(s.members[0].zoom, 5, "zoom 上限夹到 5");
    assert.equal(s.members[0].px, 0);
    assert.equal(s.members[0].py, 1000);
    assert.equal(s.members[0].dx, 0);
    assert.equal(s.members[1].zoom, 0.1, "zoom 下限夹到 0.1");
});

test("parseSnapshot 归一化 order 并按 id 去重", () => {
    const s = snap.parseSnapshot(JSON.stringify({
        gid: "g-order",
        members: [
            { id: 1, order: 5 },
            { id: 2, order: 2 },
            { id: 1, order: 9 },
        ],
    }));
    assert.equal(s.members.length, 2);
    assert.deepEqual(s.members.map(m => [m.id, m.order]), [[1, 1], [2, 0]]);
});

test("parseSnapshot 拒绝非法输入", () => {
    for (const raw of ["", "{", "{}", JSON.stringify({ gid: "x", members: [] }), null, 42,
        JSON.stringify({ gid: "x", members: [{ id: 0 }] })]) {
        assert.equal(snap.parseSnapshot(raw), null, String(raw));
    }
});

test("withMember 递增版本、分配 seq/order，重复与满员返回 null", () => {
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    assert.equal(s.v, 2);
    assert.equal(s.by, 2);
    assert.deepEqual(s.members.map(m => m.id), [1, 2]);
    assert.equal(s.members[1].seq, 1);
    assert.equal(s.members[1].order, 1);
    assert.equal(snap.withMember(s, 2, 3), null, "已存在");
    for (let id = 3; id <= 20; id++) s = snap.withMember(s, id, 1);
    assert.equal(s.members.length, 20);
    assert.equal(snap.withMember(s, 21, 1), null, "满员");
    // 20 人的快照必须还在 parseSnapshot 的 6000 字符上限内，且能完整还原
    const roundTrip = snap.parseSnapshot(snap.serializeSnapshot(s));
    assert.equal(roundTrip.members.length, 20, "20 人快照序列化后仍可解析");
});

test("withoutMember 只能删自己，组长退出后顺位，删空返回 null", () => {
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    s = snap.withMember(s, 3, 3);
    assert.equal(snap.withoutMember(s, 99), null, "不能删不在组里的人");
    const after = snap.withoutMember(s, 1);
    assert.equal(after.leader, 2, "组长退出后顺位给下一个");
    assert.equal(after.v, s.v + 1);
    const solo = snap.createSnapshot(5, "g");
    assert.equal(snap.withoutMember(solo, 5), null, "删空即解散");
});

test("removeMember 可移除缺席成员，按执行者署名并顺位", () => {
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    s = snap.withMember(s, 3, 3);
    const after = snap.removeMember(s, 3, 2, new Set([1, 2]));
    assert.deepEqual(after.members.map(m => m.id), [1, 2]);
    assert.equal(after.by, 2, "by 是执行者，不是被移除者");
    assert.equal(after.v, s.v + 1);
    assert.equal(after.leader, 1);
    const leaderAfter = snap.removeMember(s, 1, 2, new Set([2]));
    assert.equal(leaderAfter.leader, 2, "组长被移除时优先顺位给在场成员");
    assert.equal(snap.removeMember(s, 99, 2), null);
    assert.equal(snap.removeMember(snap.createSnapshot(5, "g"), 5, 6), null, "删空即解散");
});

test("isNewerSnapshot 按 (v, by) 比较", () => {
    assert.equal(snap.isNewerSnapshot({ v: 2, by: 1 }, { v: 1, by: 99 }), true);
    assert.equal(snap.isNewerSnapshot({ v: 2, by: 2 }, { v: 2, by: 1 }), true);
    assert.equal(snap.isNewerSnapshot({ v: 2, by: 1 }, { v: 2, by: 1 }), false);
});

test("latestSnapshot 按 (v, by) 取最大", () => {
    const a = { gid: "x", v: 2, by: 5 };
    const b = { gid: "x", v: 2, by: 9 };
    const c = { gid: "x", v: 1, by: 99 };
    assert.equal(snap.latestSnapshot([c, a, b]), b);
    assert.equal(snap.latestSnapshot([]), null);
});

test("成员旋转默认 0，解析时夹取 -180..180", () => {
    const s = snap.createSnapshot(1, "g");
    assert.equal(s.members[0].rotation, 0);
    const raw = JSON.stringify({
        gid: "g-rot",
        members: [{ id: 1, rotation: 999 }, { id: 2, rotation: -999 }, { id: 3 }],
    });
    const parsed = snap.parseSnapshot(raw);
    assert.deepEqual(parsed.members.map(m => m.rotation), [180, -180, 0]);
    const updated = snap.updateMember(s, 1, { rotation: 45 }, 1);
    assert.equal(updated.members[0].rotation, 45);
});

test("createSnapshot 默认没有带队者", () => {
    const s = snap.createSnapshot(10001, "g");
    assert.equal(s.lead, 0);
    assert.equal(snap.escortOf(s), null);
});

test("setEscort 设置/取消带队者并拒绝非法成员", () => {
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    const set = snap.setEscort(s, 2, 1);
    assert.equal(set.lead, 2);
    assert.equal(set.v, s.v + 1);
    assert.equal(set.by, 1);
    assert.equal(snap.setEscort(s, 99, 1), null, "不能设置不在组里的成员");
    assert.equal(snap.setEscort(s, 2, 1).lead, 2);
    assert.equal(snap.setEscort(set, 2, 1), null, "同值不重复涨版本");
    const cleared = snap.setEscort(set, 0, 2);
    assert.equal(cleared.lead, 0);
    assert.equal(cleared.by, 2);
});

test("parseSnapshot 过滤非法带队者，removeMember 清掉被移除的带队者", () => {
    const raw = JSON.stringify({
        gid: "g-lead", lead: 2,
        members: [{ id: 1 }, { id: 2 }],
    });
    assert.equal(snap.parseSnapshot(raw).lead, 2);
    assert.equal(snap.parseSnapshot(JSON.stringify({
        gid: "g-lead", lead: 99, members: [{ id: 1 }],
    })).lead, 0);
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    s = snap.setEscort(s, 2, 1);
    assert.equal(snap.removeMember(s, 2, 1).lead, 0, "带队者退出后清空");
});

test("leaderOf 按在场成员顺位", () => {
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    s = snap.withMember(s, 3, 3);
    assert.equal(snap.leaderOf(s, new Set([1, 2, 3])), 1, "组长在场保持");
    assert.equal(snap.leaderOf(s, new Set([2, 3])), 2, "组长不在场取 seq 最小");
    assert.equal(snap.leaderOf(s, new Set()), 1, "全不在场保留原组长");
});

test("parseSnapshot 也接受对象载荷（Hidden 消息里的快照）", () => {
    const obj = { gid: "g-9-z", v: 2, by: 9, leader: 9, members: [{ id: 9, seq: 0, order: 0 }] };
    const s = snap.parseSnapshot(obj);
    assert.equal(s.gid, "g-9-z");
    assert.equal(s.v, 2);
    assert.equal(s.members[0].id, 9);
    assert.equal(s.members[0].zoom, 1, "缺失字段补默认值");
});

test("updateMember 改任意成员并夹取脏值", () => {
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    const next = snap.updateMember(s, 2, { dx: 99999, zoom: 0.01, mirror: true }, 1);
    assert.equal(next.v, s.v + 1);
    assert.equal(next.by, 1, "记录执行编辑的人");
    const m2 = snap.findMember(next, 2);
    assert.equal(m2.dx, 5000, "dx 夹到上限");
    assert.equal(m2.zoom, 0.1, "zoom 夹到下限");
    assert.equal(m2.mirror, true);
    assert.equal(snap.findMember(next, 1).dx, 0, "其它成员不受影响");
    assert.equal(snap.updateMember(s, 99, { dx: 1 }, 1), null, "不在组里的成员拒绝");
});

test("moveMember 交换相邻成员并重排 order", () => {
    let s = snap.createSnapshot(1, "g");
    s = snap.withMember(s, 2, 2);
    s = snap.withMember(s, 3, 3);
    const up = snap.moveMember(s, 3, -1, 1);
    assert.deepEqual(up.members.map(m => m.id), [1, 3, 2]);
    assert.deepEqual(up.members.map(m => m.order), [0, 1, 2]);
    assert.equal(up.by, 1);
    const down = snap.moveMember(s, 1, 1, 1);
    assert.deepEqual(down.members.map(m => m.id), [2, 1, 3]);
    assert.equal(snap.moveMember(s, 1, -1, 1), null, "越界返回 null");
    assert.equal(snap.moveMember(s, 3, 1, 1), null, "越界返回 null");
});
