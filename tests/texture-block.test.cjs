const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ASSET = "自定义贴图";
const GROUP = "ItemMouth";
const TEXTURE_GROUPS = new Set([GROUP]);

let shouldExemptTextureBlock;

test.before(async () => {
    ({ shouldExemptTextureBlock } = await import(
        pathToFileURL(path.join(__dirname, "../src/assets/textureBlock.mjs")).href
    ));
});

const textureItem = (group = GROUP, name = ASSET) => ({ Asset: { Group: { Name: group }, Name: name } });

function character(overrides = {}) {
    return {
        Appearance: [textureItem()],
        FocusGroup: { Name: GROUP },
        IsPlayer: () => true,
        IsEnclose: () => false,
        ...overrides,
    };
}

function check(overrides = {}) {
    return shouldExemptTextureBlock({
        originalResult: true,
        C: character(),
        groupName: GROUP,
        dialogFocusItem: null,
        textureGroups: TEXTURE_GROUPS,
        assetName: ASSET,
        ...overrides,
    });
}

test("keeps the original block result when the group was not blocked", () => {
    assert.equal(check({ originalResult: false }), false);
});

test("keeps the block result when the group has no texture item", () => {
    assert.equal(check({ C: character({ Appearance: [textureItem("ItemMisc")] }) }), true);
});

test("keeps the block result when the group is not a texture group", () => {
    assert.equal(check({ groupName: "ItemMisc" }), true);
});

test("keeps the block result when the character has no appearance", () => {
    assert.equal(check({ C: character({ Appearance: null }) }), true);
});

test("exempts the texture when the character is focused on the group", () => {
    assert.equal(check(), false);
});

test("exempts the texture when DialogFocusItem is the texture in that group", () => {
    assert.equal(check({
        C: character({ FocusGroup: { Name: "ItemMisc" } }),
        dialogFocusItem: { Asset: { Name: ASSET, Group: { Name: GROUP } } },
    }), false);
});

test("keeps the block when neither the focus nor DialogFocusItem matches", () => {
    assert.equal(check({ C: character({ FocusGroup: { Name: "ItemMisc" } }) }), true);
});

test("keeps the block for enclosed non-player characters", () => {
    assert.equal(check({
        C: character({ IsPlayer: () => false, IsEnclose: () => true }),
    }), true);
});

test("still exempts non-player characters that are not enclosed", () => {
    assert.equal(check({
        C: character({ IsPlayer: () => false, IsEnclose: () => false }),
    }), false);
});

test("keeps the block when DialogFocusItem is a texture in another group", () => {
    assert.equal(check({
        C: character({ FocusGroup: { Name: "ItemMisc" } }),
        dialogFocusItem: { Asset: { Name: ASSET, Group: { Name: "ItemMisc" } } },
    }), true);
});

test("keeps the block when DialogFocusItem is another asset", () => {
    assert.equal(check({
        C: character({ FocusGroup: { Name: "ItemMisc" } }),
        dialogFocusItem: { Asset: { Name: "OtherAsset", Group: { Name: GROUP } } },
    }), true);
});
