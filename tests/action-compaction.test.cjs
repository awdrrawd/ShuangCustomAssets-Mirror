const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let compactActionSettings;
test.before(async () => {
    ({ compactActionSettings } = await import(
        pathToFileURL(path.join(__dirname, "../src/lib/actionCompaction.mjs")).href
    ));
});

function makeTexture(overrides = {}) {
    return {
        TextureURL: "https://img.example/global.png",
        OffsetX: 10,
        OffsetY: 20,
        ScaleX: 100,
        ScaleY: 100,
        Visible: true,
        MaskPoints: [[1, 2], [3, 4]],
        MaskSourceTransforms: {
            image: { MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100, MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false },
        },
        ActionSettings: {},
        ...overrides,
    };
}

test("与全局相同的字段被删除，不同的字段保留", () => {
    const texture = makeTexture({
        ActionSettings: {
            Yoked: { enabled: true, TextureURL: textureUrl(), OffsetX: 10, OffsetY: 35, ScaleX: 100 },
            Kneel: { enabled: true, OffsetX: 10, OffsetY: 20 },
        },
    });
    const compacted = compactActionSettings(texture);
    assert.deepEqual(compacted.Yoked, { enabled: true, OffsetY: 35 });
    // OffsetY 在本层被 Yoked 改过，Kneel 显式保留全局值 20 以维持叠加重置语义
    assert.deepEqual(compacted.Kneel, { enabled: true, OffsetY: 20 });

    // 本层没有任何条目改动任何字段时，全部条目只剩 enabled
    const allEqual = makeTexture({
        ActionSettings: {
            Yoked: { enabled: true, TextureURL: textureUrl(), OffsetX: 10, OffsetY: 20, ScaleX: 100 },
            Kneel: { enabled: true, OffsetX: 10, OffsetY: 20 },
        },
    });
    assert.deepEqual(compactActionSettings(allEqual), {
        Yoked: { enabled: true },
        Kneel: { enabled: true },
    });
});

test("某字段在本层被任一动作改过时，其他条目保留该字段的全局值（保持叠加重置语义）", () => {
    const texture = makeTexture({
        ActionSettings: {
            A: { enabled: true, OffsetX: 50 },
            B: { enabled: true, OffsetX: 10 },
            C: { enabled: true },
        },
    });
    const compacted = compactActionSettings(texture);
    assert.deepEqual(compacted.A, { enabled: true, OffsetX: 50 });
    assert.deepEqual(compacted.B, { enabled: true, OffsetX: 10 });
    assert.deepEqual(compacted.C, { enabled: true });
});

test("嵌套数组与对象按深比较处理", () => {
    const texture = makeTexture({
        ActionSettings: {
            same: {
                enabled: true,
                MaskPoints: [[1, 2], [3, 4]],
                MaskSourceTransforms: {
                    image: { MaskMirrorV: false, MaskOffsetY: 0, MaskOffsetX: 0, MaskRotation: 0, MaskScaleLocked: true, MaskScaleX: 100, MaskScaleY: 100, MaskMirrorH: false },
                },
            },
            diff: {
                enabled: true,
                MaskPoints: [[1, 2], [3, 5]],
                MaskSourceTransforms: {
                    image: { MaskOffsetX: 7, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100, MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false },
                },
            },
        },
    });
    const compacted = compactActionSettings(texture);
    // 两个动作对 MaskPoints/MaskSourceTransforms 各有一个不同 -> 两个条目都保留（保守规则）
    assert.ok(Array.isArray(compacted.same.MaskPoints));
    assert.ok(compacted.same.MaskSourceTransforms);
    assert.deepEqual(compacted.diff.MaskPoints, [[1, 2], [3, 5]]);
    assert.equal(compacted.diff.MaskSourceTransforms.image.MaskOffsetX, 7);

    // 改成只有相同值时全部删除
    const onlySame = makeTexture({
        ActionSettings: {
            same: { enabled: true, MaskPoints: [[1, 2], [3, 4]] },
        },
    });
    assert.deepEqual(compactActionSettings(onlySame), { same: { enabled: true } });
});

test("MaskSourceTransforms 按实际生效变换语义比较", () => {
    const transform = (overrides = {}) => ({
        MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100,
        MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false,
        ...overrides
    });

    // 全局没有独立变换表，旧条目预填默认表（含未启用来源）与继承结果一致 -> 删除
    const defaultPrefill = makeTexture({
        MaskSourceTransforms: {},
        ActionSettings: {
            Prefill: { enabled: true, MaskSourceTransforms: { image: transform(), body: transform() } },
        },
    });
    assert.deepEqual(compactActionSettings(defaultPrefill), { Prefill: { enabled: true } });

    // 全局旧单一变换字段为 12：条目里拷贝了 12 等价；仍是 0 默认值则不等价
    const legacyCopy = makeTexture({
        MaskOffsetX: 12,
        MaskSourceTransforms: {},
        ActionSettings: {
            Copied: { enabled: true, MaskSourceTransforms: { image: transform({ MaskOffsetX: 12 }) } },
        },
    });
    assert.deepEqual(compactActionSettings(legacyCopy), { Copied: { enabled: true } });
    const staleDefault = makeTexture({
        MaskOffsetX: 12,
        MaskSourceTransforms: {},
        ActionSettings: {
            Stale: { enabled: true, MaskSourceTransforms: { image: transform() } },
        },
    });
    assert.deepEqual(compactActionSettings(staleDefault).Stale.MaskSourceTransforms.image.MaskOffsetX, 0);

    // 全局已有 image 独立变换；条目拷贝 image 并附带默认 body，与继承结果一致 -> 删除
    const withGlobalMap = makeTexture({
        MaskSourceTransforms: { image: transform({ MaskOffsetX: 5 }) },
        ActionSettings: {
            Full: { enabled: true, MaskSourceTransforms: { image: transform({ MaskOffsetX: 5 }), body: transform() } },
        },
    });
    assert.deepEqual(compactActionSettings(withGlobalMap), { Full: { enabled: true } });

    // 有实质不同的条目时保留，且本层其他条目按保守规则显式保留
    const mixed = makeTexture({
        MaskSourceTransforms: {},
        ActionSettings: {
            Moved: { enabled: true, MaskSourceTransforms: { image: transform({ MaskOffsetX: 7 }) } },
            Inherit: { enabled: true, MaskSourceTransforms: { image: transform() } },
        },
    });
    const compactedMixed = compactActionSettings(mixed);
    assert.equal(compactedMixed.Moved.MaskSourceTransforms.image.MaskOffsetX, 7);
    assert.equal(compactedMixed.Inherit.MaskSourceTransforms.image.MaskOffsetX, 0);
});

test("LayerPriority：提供全局优先级时按差量处理，未提供时保留", () => {
    const texture = makeTexture({
        ActionSettings: {
            A: { enabled: true, LayerPriority: 50 },
            B: { enabled: false, LayerPriority: 70 },
        },
    });
    // 未提供全局优先级：两个条目都保留 LayerPriority
    assert.deepEqual(compactActionSettings(texture).A, { enabled: true, LayerPriority: 50 });
    // B 改成不同值 -> 本层有差异，A 也保留显式 50
    assert.deepEqual(compactActionSettings(texture, { globalPriority: 50 }).A, { enabled: true, LayerPriority: 50 });
    assert.deepEqual(compactActionSettings(texture, { globalPriority: 50 }).B, { enabled: false, LayerPriority: 70 });

    // 全部等于全局优先级 -> 全部删除
    const allEqual = makeTexture({
        ActionSettings: {
            A: { enabled: true, LayerPriority: 50 },
            B: { enabled: true, LayerPriority: 50 },
        },
    });
    assert.deepEqual(compactActionSettings(allEqual, { globalPriority: 50 }), {
        A: { enabled: true },
        B: { enabled: true },
    });
});

test("enabled 始终保留且归一为布尔，未知字段不删除，空 ActionSettings 返回空对象", () => {
    const texture = makeTexture({
        ActionSettings: {
            A: { enabled: "yes", FutureField: { any: 1 } },
        },
    });
    const compacted = compactActionSettings(texture);
    assert.deepEqual(compacted.A, { enabled: false, FutureField: { any: 1 } });
    assert.deepEqual(compactActionSettings({}), {});
    assert.deepEqual(compactActionSettings({ ActionSettings: [] }), {});
});

test("不修改入参", () => {
    const texture = makeTexture({
        ActionSettings: {
            A: { enabled: true, OffsetX: 10, OffsetY: 30 },
        },
    });
    const before = JSON.stringify(texture);
    const compacted = compactActionSettings(texture);
    assert.equal(JSON.stringify(texture), before);
    assert.deepEqual(compacted.A, { enabled: true, OffsetY: 30 });
});

function textureUrl() {
    return "https://img.example/global.png";
}
