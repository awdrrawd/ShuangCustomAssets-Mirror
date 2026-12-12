const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

// 只 import 纯函数模块（不碰 BC 全局），保证可在 Node 里跑
let membership;

test.before(async () => {
    membership = await import(pathToFileURL(path.join(__dirname, "../src/assets/customTietie/membership.mjs")).href);
});

const snap = {
    gid: "g-1-main",
    members: [
        { id: 11, order: 0 },
        { id: 12, order: 1 },
        { id: 13, order: 2 },
    ],
};

test("自己道具里的快照属于本组：收集并按房间顺序返回", () => {
    const members = membership.collectMembers({
        snap,
        characters: [
            { id: 12, gid: "g-1-main" },
            { id: 11, gid: "g-1-main" },
        ],
    });
    assert.deepEqual(members.map((m) => m.id), [12, 11]);
});

test("自己道具里明确属于别的组：不算本组", () => {
    const members = membership.collectMembers({
        snap,
        characters: [
            { id: 11, gid: "g-1-main" },
            { id: 12, gid: "g-9-other" },
        ],
        grace: true,
    });
    assert.deepEqual(members.map((m) => m.id), [11]);
});

test("快照还没落地（gid 为 null）：宽限期外不收集", () => {
    const members = membership.collectMembers({
        snap,
        characters: [
            { id: 11, gid: "g-1-main" },
            { id: 12, gid: null },
        ],
    });
    assert.deepEqual(members.map((m) => m.id), [11]);
});

test("快照还没落地（gid 为 null）：宽限期内按最新快照补位", () => {
    const members = membership.collectMembers({
        snap,
        characters: [
            { id: 11, gid: "g-1-main" },
            { id: 12, gid: null },
        ],
        grace: true,
    });
    assert.deepEqual(members.map((m) => m.id), [11, 12]);
});

test("最新快照里已经没有被移出的成员：宽限期内也不收集", () => {
    const members = membership.collectMembers({
        snap,
        characters: [
            { id: 11, gid: "g-1-main" },
            { id: 99, gid: null },
        ],
        grace: true,
    });
    assert.deepEqual(members.map((m) => m.id), [11]);
});

test("同一 MemberNumber 重复出现只算一次", () => {
    const members = membership.collectMembers({
        snap,
        characters: [
            { id: 11, gid: "g-1-main" },
            { id: 11, gid: null },
        ],
        grace: true,
    });
    assert.deepEqual(members.map((m) => m.id), [11]);
});

test("脏数据：非法 id / 缺 gid / 空成员表", () => {
    assert.deepEqual(membership.collectMembers({ snap: null, characters: [] }), []);
    assert.deepEqual(membership.collectMembers({ snap: { gid: "g", members: null }, characters: [] }), []);
    const members = membership.collectMembers({
        snap,
        characters: [{ id: "abc", gid: null }, { id: Number.NaN, gid: null }],
        grace: true,
    });
    assert.deepEqual(members, []);
});
