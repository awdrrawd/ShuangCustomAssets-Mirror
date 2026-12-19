const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let scope;
test.before(async () => {
    scope = await import(pathToFileURL(path.join(__dirname, "../src/lib/playerLoadScope.mjs")).href);
});

test("加载范围档位按 none/self/friends/whitelist/all 规范化，无效值回退全部", () => {
    assert.deepEqual(Array.from(scope.PLAYER_LOAD_MODES), ["none", "self", "friends", "whitelist", "all"]);
    for (const mode of scope.PLAYER_LOAD_MODES) assert.equal(scope.normalizePlayerLoadMode(mode), mode);
    for (const bad of [undefined, null, "", "bogus", 1, {}]) {
        assert.equal(scope.normalizePlayerLoadMode(bad), "all");
    }
});

test("仅自己与不加载只允许预期角色，缺省 Player 时不会误放行", () => {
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

test("好友及以上包含好友、主人与恋人，但不包含仅白名单角色", () => {
    const player = {
        MemberNumber: 7,
        FriendList: [8],
        WhiteList: [10],
        GetLoversNumbers: () => [12],
    };
    const friend = { MemberNumber: 8 };
    const owner = { MemberNumber: 9, IsOwnedByPlayer: () => true };
    const ownedBy = { MemberNumber: 13, IsOwner: () => true };
    const lover = { MemberNumber: 11, IsLoverOfPlayer: () => true };
    const loverFromPlayerList = { MemberNumber: 12 };
    const whitelistedOnly = { MemberNumber: 10 };
    for (const character of [friend, owner, ownedBy, lover, loverFromPlayerList]) {
        assert.equal(scope.isCharacterInLoadScope("friends", character, player), true, String(character.MemberNumber));
    }
    assert.equal(scope.isCharacterInLoadScope("friends", whitelistedOnly, player), false);
    assert.equal(scope.isCharacterInLoadScope("friends", { MemberNumber: 99 }, player), false);
});

test("白名单及以上在好友范围基础上再包含白名单", () => {
    const player = {
        MemberNumber: 7,
        FriendList: [8],
        WhiteList: [10],
        HasOnWhitelist: target => target.MemberNumber === 14,
        HasOnFriendlist: target => target.MemberNumber === 15,
    };
    for (const memberNumber of [7, 8, 10, 14, 15]) {
        assert.equal(scope.isCharacterInLoadScope("whitelist", { MemberNumber: memberNumber }, player), true, String(memberNumber));
    }
    assert.equal(scope.isCharacterInLoadScope("whitelist", { MemberNumber: 99 }, player), false);
    // 兼容只暴露 Whitelist 字段的对象，且方法抛错时不影响其余判定
    const relaxed = { MemberNumber: 7, Whitelist: [16], HasOnFriendlist: () => { throw new Error("boom"); } };
    assert.equal(scope.isCharacterInLoadScope("whitelist", { MemberNumber: 16 }, relaxed), true);
});
