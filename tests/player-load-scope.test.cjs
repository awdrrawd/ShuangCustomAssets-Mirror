const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let scope;
test.before(async () => {
    scope = await import(pathToFileURL(path.join(__dirname, "../src/lib/playerLoadScope.mjs")).href);
});

test("加载范围档位按无/自己/主人/恋人/白名单/好友/全部排列，无效值回退全部", () => {
    assert.deepEqual(Array.from(scope.PLAYER_LOAD_MODES), ["none", "self", "owner", "lover", "whitelist", "friends", "all"]);
    for (const mode of scope.PLAYER_LOAD_MODES) assert.equal(scope.normalizePlayerLoadMode(mode), mode);
    for (const bad of [undefined, null, "", "bogus", 1, {}]) {
        assert.equal(scope.normalizePlayerLoadMode(bad), "all");
    }
});

test("无与自己只允许预期角色，缺省 Player 时不会误放行", () => {
    const player = { MemberNumber: 7 };
    assert.equal(scope.isCharacterInLoadScope("none", player, player), false);
    assert.equal(scope.isCharacterInLoadScope("none", { MemberNumber: 8 }, player), false);
    assert.equal(scope.isCharacterInLoadScope("self", player, player), true);
    assert.equal(scope.isCharacterInLoadScope("self", { MemberNumber: 7 }, player), true);
    assert.equal(scope.isCharacterInLoadScope("self", { MemberNumber: 8 }, player), false);
    assert.equal(scope.isCharacterInLoadScope("self", { MemberNumber: 7 }, null), false);
    assert.equal(scope.isCharacterInLoadScope("all", { MemberNumber: 8 }, null), true);
    assert.equal(scope.isCharacterInLoadScope("friends", {}, player), false);
});

test("每一档都累积包含前面所有关系，且不包含更高档位的角色", () => {
    const player = {
        MemberNumber: 7,
        FriendList: [8],
        WhiteList: [10],
        GetLoversNumbers: () => [12],
    };
    const friend = { MemberNumber: 8 };
    const owner = { MemberNumber: 9, IsOwner: () => true };
    const ownedByPlayer = { MemberNumber: 13, IsOwnedByPlayer: () => true };
    const lover = { MemberNumber: 11, IsLoverOfPlayer: () => true };
    const loverFromPlayerList = { MemberNumber: 12 };
    const whitelisted = { MemberNumber: 10 };
    const stranger = { MemberNumber: 99 };
    const self = { MemberNumber: 7 };

    // 主人：自己 + 拥有关系（双向），不包含恋人/白名单/好友
    for (const c of [self, owner, ownedByPlayer]) assert.equal(scope.isCharacterInLoadScope("owner", c, player), true);
    for (const c of [lover, whitelisted, friend, stranger]) assert.equal(scope.isCharacterInLoadScope("owner", c, player), false);

    // 恋人：包含主人档 + 双向恋人（含玩家恋人列表）
    for (const c of [self, owner, lover, loverFromPlayerList]) assert.equal(scope.isCharacterInLoadScope("lover", c, player), true);
    for (const c of [whitelisted, friend, stranger]) assert.equal(scope.isCharacterInLoadScope("lover", c, player), false);

    // 白名单：包含恋人档 + 白名单，不包含仅好友
    for (const c of [self, owner, lover, whitelisted]) assert.equal(scope.isCharacterInLoadScope("whitelist", c, player), true);
    for (const c of [friend, stranger]) assert.equal(scope.isCharacterInLoadScope("whitelist", c, player), false);

    // 好友：包含白名单档 + 好友，不包含陌生人
    for (const c of [self, owner, lover, whitelisted, friend]) assert.equal(scope.isCharacterInLoadScope("friends", c, player), true);
    assert.equal(scope.isCharacterInLoadScope("friends", stranger, player), false);

    // 全部：所有人
    assert.equal(scope.isCharacterInLoadScope("all", stranger, player), true);
});

test("同时拥有多种关系时在较低档位也会按对应关系命中", () => {
    const player = {
        MemberNumber: 7,
        FriendList: [8],
        WhiteList: [8, 10],
        HasOnWhitelist: target => target.MemberNumber === 14,
        HasOnFriendlist: target => target.MemberNumber === 15,
    };
    const friendAndWhitelisted = { MemberNumber: 8 };
    assert.equal(scope.isCharacterInLoadScope("whitelist", friendAndWhitelisted, player), true);
    assert.equal(scope.isCharacterInLoadScope("friends", friendAndWhitelisted, player), true);
    // 兼容只暴露 Whitelist 字段的对象，且方法抛错时不影响其余判定
    const relaxed = { MemberNumber: 7, Whitelist: [16], HasOnFriendlist: () => { throw new Error("boom"); } };
    assert.equal(scope.isCharacterInLoadScope("whitelist", { MemberNumber: 16 }, relaxed), true);
    assert.equal(scope.isCharacterInLoadScope("whitelist", { MemberNumber: 14 }, player), true);
    assert.equal(scope.isCharacterInLoadScope("friends", { MemberNumber: 15 }, player), true);
});
