const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let core;
let pixels;

test.before(async () => {
    core = await import(pathToFileURL(path.join(__dirname, "../tools/texture-studio/core.mjs")).href);
    pixels = await import(pathToFileURL(path.join(__dirname, "../tools/texture-studio/pixels.mjs")).href);
});

test("computeLayout matches SCA identity and scaled rectangles", () => {
    const identity = core.computeLayout({
        sourceWidth: 100, sourceHeight: 200, anchorX: 0, anchorY: 0,
        offsetX: 0, offsetY: 0, scaleX: 100, scaleY: 100, rotation: 0
    });
    assert.equal(identity.width, 100);
    assert.equal(identity.height, 200);
    assert.equal(identity.bboxWidth, 100);
    assert.equal(identity.bboxHeight, 200);
    assert.equal(identity.centerX, 50);
    assert.equal(identity.centerY, 100);
    assert.equal(identity.drawX, 0);
    assert.equal(identity.drawY, 0);
    assert.equal(identity.bboxArea, 20000);

    const scaled = core.computeLayout({
        sourceWidth: 100, sourceHeight: 200, anchorX: 5, anchorY: 6,
        offsetX: 10, offsetY: -20, scaleX: 50, scaleY: 50, rotation: 0
    });
    assert.equal(scaled.width, 50);
    assert.equal(scaled.height, 100);
    assert.equal(scaled.centerX, 40);
    assert.equal(scaled.centerY, 36);
    assert.equal(scaled.drawX, 15);
    assert.equal(scaled.drawY, -14);
});

test("computeLayout uses SCA's rotated bbox and integer rounding", () => {
    const right = core.computeLayout({
        sourceWidth: 100, sourceHeight: 50, anchorX: 0, anchorY: 0,
        offsetX: 0, offsetY: 0, scaleX: 100, scaleY: 100, rotation: 90
    });
    assert.equal(right.bboxWidth, 50);
    assert.equal(right.bboxHeight, 100);
    assert.equal(right.drawX, 25);
    assert.equal(right.drawY, -25);
    assert.equal(right.drawX + right.bboxWidth / 2, right.centerX);
    assert.equal(right.drawY + right.bboxHeight / 2, right.centerY);

    const diagonal = core.computeLayout({
        sourceWidth: 100, sourceHeight: 50, anchorX: 0, anchorY: 0,
        offsetX: 0, offsetY: 0, scaleX: 100, scaleY: 100, rotation: 45
    });
    assert.equal(diagonal.bboxWidth, 106);
    assert.equal(diagonal.bboxHeight, 106);
    assert.equal(diagonal.drawX, -3);
    assert.equal(diagonal.drawY, -28);
    assert.equal(diagonal.drawX + diagonal.bboxWidth / 2, diagonal.centerX);
    assert.equal(diagonal.drawY + diagonal.bboxHeight / 2, diagonal.centerY);
});

test("world/source mapping round-trips under scale, rotation and mirror", () => {
    const layout = core.computeLayout({
        sourceWidth: 200, sourceHeight: 100, anchorX: 0, anchorY: 0,
        offsetX: 10, offsetY: 20, scaleX: 50, scaleY: 70,
        rotation: 30, mirrorH: true, mirrorV: false
    });
    const world = core.worldPointFromSource(layout, 37.5, 12.25);
    const source = core.sourcePointFromWorld(layout, world.x, world.y);
    assert.ok(Math.abs(source.x - 37.5) < 1e-9);
    assert.ok(Math.abs(source.y - 12.25) < 1e-9);

    const center = core.worldPointFromSource(layout, 100, 50);
    assert.ok(Math.abs(center.x - layout.centerX) < 1e-9);
    assert.ok(Math.abs(center.y - layout.centerY) < 1e-9);
});

test("compensateCrop keeps unrotated content in place", () => {
    assert.deepEqual(core.compensateCrop({
        oldSourceWidth: 100, oldSourceHeight: 100,
        newSourceWidth: 80, newSourceHeight: 60,
        cropLeft: 10, cropTop: 20,
        offsetX: 1, offsetY: 1, scaleX: 100, scaleY: 100,
        rotation: 0, mirrorH: false, mirrorV: false
    }), { offsetX: 11, offsetY: 21 });

    assert.deepEqual(core.compensateCrop({
        oldSourceWidth: 100, oldSourceHeight: 100,
        newSourceWidth: 100, newSourceHeight: 100,
        cropLeft: 0, cropTop: 0,
        offsetX: 1, offsetY: 1, scaleX: 100, scaleY: 100,
        rotation: 30, mirrorH: true, mirrorV: true
    }), { offsetX: 1, offsetY: 1 });

    assert.deepEqual(core.compensateCrop({
        oldSourceWidth: 100, oldSourceHeight: 100,
        newSourceWidth: 120, newSourceHeight: 120,
        cropLeft: -10, cropTop: -10,
        offsetX: 1, offsetY: 1, scaleX: 100, scaleY: 100,
        rotation: 0, mirrorH: false, mirrorV: false
    }), { offsetX: -9, offsetY: -9 });
});

test("compensateCrop accounts for mirror and rotation", () => {
    assert.deepEqual(core.compensateCrop({
        oldSourceWidth: 100, oldSourceHeight: 100,
        newSourceWidth: 80, newSourceHeight: 100,
        cropLeft: 10, cropTop: 0,
        offsetX: 0, offsetY: 0, scaleX: 100, scaleY: 100,
        rotation: 0, mirrorH: true, mirrorV: false
    }), { offsetX: 10, offsetY: 0 });

    const rotated = core.compensateCrop({
        oldSourceWidth: 100, oldSourceHeight: 100,
        newSourceWidth: 80, newSourceHeight: 80,
        cropLeft: 10, cropTop: 10,
        offsetX: 0, offsetY: 0, scaleX: 100, scaleY: 100,
        rotation: 90, mirrorH: false, mirrorV: false
    });
    // With a 90-degree turn the new image origin still lands at (+10,+10).
    assert.equal(rotated.offsetX, 10);
    assert.equal(rotated.offsetY, 10);
});

test("alphaBounds finds the opaque rectangle and handles transparency", () => {
    const data = new Uint8ClampedArray(3 * 2 * 4);
    data[(0 * 3 + 1) * 4 + 3] = 255;
    data[(1 * 3 + 2) * 4 + 3] = 255;
    assert.deepEqual(core.alphaBounds({ data, width: 3, height: 2 }), {
        x: 1, y: 0, width: 2, height: 2
    });
    assert.equal(core.alphaBounds({ data: new Uint8ClampedArray(12), width: 3, height: 1 }), null);
});

test("normalizeTexture mirrors SCA sanitization and legacy Scale migration", () => {
    const texture = core.normalizeTexture({
        TextureURL: "  https://example.com/a.png  ",
        Scale: 50,
        OffsetX: 99999,
        OffsetY: -99999,
        Rotation: 999,
        Opacity: -5,
        Visible: "false",
        MirrorH: true,
        Alias: "a".repeat(250),
        PoseSettings: {
            "Yoked+Kneel": { enabled: true, OffsetX: 12, Visible: false },
            "bad key": { enabled: true },
            "Hogtied": { enabled: 1 }
        },
        StateSettings: {
            Blink: { enabled: true, TextureURL: "https://example.com/blink.png", FutureField: "keep" },
            "Expression:Eyes:Shy": { enabled: true, OffsetX: 4 },
            "Effect:Blind": { enabled: true, OffsetX: 9 }
        },
        ActionSettings: {
            "Yoked+Kneel\u001fExpression:Eyes:Shy": { enabled: true, OffsetX: 8, FutureField: "drop" },
            "bad action": { enabled: true }
        }
    });
    assert.equal(texture.TextureURL, "https://example.com/a.png");
    assert.equal(texture.ScaleX, 50);
    assert.equal(texture.ScaleY, 50);
    assert.equal(texture.OffsetX, 10000);
    assert.equal(texture.OffsetY, -10000);
    assert.equal(texture.Rotation, 360);
    assert.equal(texture.Opacity, 0);
    assert.equal(texture.Visible, true);
    assert.equal(texture.MirrorH, true);
    assert.equal(texture.Alias.length, 200);
    assert.equal(texture.PoseSettings, undefined);
    assert.equal(texture.StateSettings, undefined);
    assert.equal(texture.ActionSettings["Yoked+Kneel"].enabled, true);
    assert.equal(texture.ActionSettings["Yoked+Kneel"].OffsetX, 12);
    assert.equal(texture.ActionSettings["Yoked+Kneel"].Visible, false);
    assert.equal(texture.ActionSettings["bad key"], undefined);
    assert.equal(texture.ActionSettings.Hogtied.enabled, false);
    assert.equal(texture.ActionSettings.Blink.enabled, true);
    assert.equal(texture.ActionSettings.Blink.TextureURL, "https://example.com/blink.png");
    assert.equal(texture.ActionSettings.Blink.FutureField, undefined);
    assert.equal(texture.ActionSettings["Expression:Eyes:Shy"].OffsetX, 4);
    assert.equal(texture.ActionSettings["Effect:Blind"], undefined);
    assert.equal(texture.ActionSettings["Yoked+Kneel\u001fExpression:Eyes:Shy"].OffsetX, 8);
    assert.equal(texture.ActionSettings["Yoked+Kneel\u001fExpression:Eyes:Shy"].FutureField, undefined);
    assert.equal(texture.ActionSettings["bad action"], undefined);
});

test("action layer priority survives texture studio normalization", () => {
    const texture = core.normalizeTexture({
        ActionSettings: {
            "Yoked+Kneel": { enabled: true, LayerPriority: 20 },
            "Expression:Eyes:Shy": { enabled: true, LayerPriority: 999 }
        }
    });
    assert.equal(texture.ActionSettings["Yoked+Kneel"].LayerPriority, 20);
    assert.equal(texture.ActionSettings["Expression:Eyes:Shy"].LayerPriority, 99);
    assert.equal(texture.LayerPriority, undefined);
});

test("mask fields survive texture studio normalization and export", () => {
    const texture = core.normalizeTexture({
        MaskURL: "  https://example.com/mask.png  ",
        MaskMode: "cut",
        MaskSourceTransforms: {
            custom: { MaskOffsetX: 99999, MaskOffsetY: -4, MaskScaleX: 120, MaskScaleLocked: false },
            bad: { MaskOffsetX: 1 }
        },
        MaskShape: " custom ",
        MaskParts: ["handsRight", "thighLeft", "head", "handsLeft", "head", "bad"],
        MaskPoints: [[1.4, -2], [100, 200], [5000, 9000], null],
        MaskShapeWidth: 99999,
        MaskShapeHeight: -5,
        MaskFollowTexture: false,
        MaskOffsetX: 7,
        MaskOffsetY: -8,
        MaskScaleX: 50,
        MaskScaleY: 150,
        MaskScaleLocked: false,
        MaskRotation: 30,
        MaskMirrorH: true,
        MaskMirrorV: true,
        ActionSettings: {
            Hogtied: {
                enabled: true, MaskURL: "https://example.com/pose.png", MaskMode: "keep",
                MaskShape: "bodyParts", MaskParts: ["feet", "head", "calfRight"], MaskOffsetX: 12, MaskFollowTexture: false
            }
        }
    });
    assert.equal(texture.MaskURL, "https://example.com/mask.png");
    assert.equal(texture.MaskMode, "cut");
    assert.deepEqual(texture.MaskSources, ["custom"]);
    assert.equal(texture.MaskShape, "custom");
    assert.deepEqual(texture.MaskSourceTransforms, {
        custom: {
            MaskOffsetX: 10000, MaskOffsetY: -4, MaskScaleX: 120, MaskScaleY: 100,
            MaskScaleLocked: false, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false
        }
    });
    assert.deepEqual(texture.MaskParts, ["head", "handsLeft", "handsRight", "thighLeft"]);
    assert.deepEqual(texture.MaskPoints, [[1, 0], [100, 200], [5000, 8192]]);
    assert.equal(texture.MaskShapeWidth, 8192);
    assert.equal(texture.MaskShapeHeight, 0);
    assert.equal(texture.MaskFollowTexture, false);
    assert.equal(texture.MaskOffsetX, 7);
    assert.equal(texture.MaskOffsetY, -8);
    assert.equal(texture.MaskScaleX, 50);
    assert.equal(texture.MaskScaleY, 150);
    assert.equal(texture.MaskScaleLocked, false);
    assert.equal(texture.MaskRotation, 30);
    assert.equal(texture.MaskMirrorH, true);
    assert.equal(texture.MaskMirrorV, true);
    assert.equal(texture.ActionSettings.Hogtied.MaskURL, "https://example.com/pose.png");
    assert.equal(texture.ActionSettings.Hogtied.MaskMode, "keep");
    assert.deepEqual(texture.ActionSettings.Hogtied.MaskSources, ["body"]);
    assert.equal(texture.ActionSettings.Hogtied.MaskShape, "bodyParts");
    assert.deepEqual(texture.ActionSettings.Hogtied.MaskParts, ["head", "calfRight", "feet"]);
    assert.equal(texture.ActionSettings.Hogtied.MaskOffsetX, 12);
    assert.equal(texture.ActionSettings.Hogtied.MaskFollowTexture, false);
    assert.equal(core.normalizeTexture({ MaskMode: "weird" }).MaskMode, "keep");
    assert.equal(core.normalizeTexture({ MaskURL: 123 }).MaskURL, "");
    assert.equal(core.normalizeTexture({ MaskShape: "bogus" }).MaskShape, "");
    assert.deepEqual(core.normalizeTexture({}).MaskParts, []);
    assert.deepEqual(core.normalizeTexture({}).MaskPoints, []);
    assert.deepEqual(core.normalizeTexture({}).MaskSources, ["image"]);
    assert.deepEqual(core.normalizeTexture({}).MaskSourceTransforms, {});
    const additive = core.normalizeTexture({
        MaskSources: ["body", "image", "custom", "bad"],
        MaskParts: ["feetLeft", "hips", "feet", "head"]
    });
    assert.deepEqual(additive.MaskSources, ["image", "custom", "body"]);
    assert.equal(additive.MaskShape, "bodyParts");
    assert.deepEqual(additive.MaskParts, ["head", "hips", "feet", "feetLeft"]);
});
test("buildConfig creates and updates v8 envelopes", () => {
    const fresh = core.buildConfig({
        texture: {
            TextureURL: "https://example.com/a.png",
            OffsetX: 5, OffsetY: 6, ScaleX: 50, ScaleY: 60,
            Rotation: 15, Opacity: 80, MirrorH: true
        },
        layerIndex: 2,
        priority: 60
    });
    assert.equal(fresh.type, "ShuangCustomAssets");
    assert.equal(fresh.version, 8);
    assert.equal(fresh.textures.length, 1);
    assert.equal(fresh.textures[0].OffsetX, 5);
    assert.equal(fresh.overridePriority.Layer3, 60);
    assert.equal(fresh.hideClothing, false);
    assert.deepEqual(fresh.hideOverrides, {});

    const base = {
        type: "ShuangCustomAssets",
        version: 8,
        textures: [{ TextureURL: "a" }, { TextureURL: "b" }, null],
        overridePriority: { Layer1: 10 },
        hideClothing: true,
        hideOverrides: { Cloth: true }
    };
    const updated = core.buildConfig({
        texture: { TextureURL: "c", OffsetX: 7 },
        layerIndex: 1,
        priority: 20,
        baseConfig: base
    });
    assert.equal(updated.textures[0].TextureURL, "a");
    assert.equal(updated.textures[1].TextureURL, "c");
    assert.equal(updated.textures[1].OffsetX, 7);
    assert.equal(updated.textures[2], null);
    assert.equal(updated.overridePriority.Layer1, 10);
    assert.equal(updated.overridePriority.Layer2, 20);
    assert.equal(updated.hideClothing, true);
    assert.deepEqual(updated.hideOverrides, { Cloth: true });
    assert.equal(base.textures[1].TextureURL, "b", "must not mutate the imported base");
});

test("SCA visible character canvas is 500x1000", () => {
    assert.equal(core.SCA_CANVAS_WIDTH, 500);
    assert.equal(core.SCA_CANVAS_HEIGHT, 1000);
    assert.deepEqual(core.DEFAULT_ANCHOR, { x: 125, y: 225 });
});

test("pose keys cover 30 upper/lower combinations plus 2 full poses", () => {
    assert.equal(core.POSE_KEYS.length, 32);
    assert.ok(core.POSE_KEYS.includes("BaseUpper+BaseLower"));
    assert.ok(core.POSE_KEYS.includes("Yoked+Kneel"));
    assert.ok(core.POSE_KEYS.includes("Hogtied"));
    assert.equal(new Set(core.POSE_KEYS).size, 32);
});

test("estimateScaledBbox agrees with computeLayout", () => {
    const estimate = core.estimateScaledBbox(321, 123, 77, 46, 31);
    const layout = core.computeLayout({
        sourceWidth: 321, sourceHeight: 123, anchorX: 0, anchorY: 0,
        offsetX: 0, offsetY: 0, scaleX: 77, scaleY: 46, rotation: 31
    });
    assert.deepEqual(estimate, {
        width: layout.width,
        height: layout.height,
        bboxWidth: layout.bboxWidth,
        bboxHeight: layout.bboxHeight,
        area: layout.bboxArea
    });
});

test("studio auto cutout matches the plugin edge behavior", () => {
    const width = 10;
    const height = 10;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const p = (y * width + x) * 4;
            const subject = x >= 3 && x <= 6 && y >= 3 && y <= 6;
            data[p] = subject ? 200 : 255;
            data[p + 1] = subject ? 20 : 255;
            data[p + 2] = subject ? 20 : 255;
            data[p + 3] = 255;
        }
    }
    const removed = pixels.removeEdgeBackgroundPixels({ data, width, height }, { tolerance: 16, feather: 0 });

    assert.equal(removed, 100 - 16);
    assert.equal(data[(0 * width + 0) * 4 + 3], 0);
    assert.equal(data[(5 * width + 5) * 4 + 3], 255);

    const transparentBorder = new Uint8ClampedArray(width * height * 4);
    for (let x = 0; x < width; x++) transparentBorder[(0 * width + x) * 4 + 3] = 0;
    for (let i = width * 4; i < transparentBorder.length; i += 4) {
        transparentBorder[i] = 200;
        transparentBorder[i + 1] = 20;
        transparentBorder[i + 2] = 20;
        transparentBorder[i + 3] = 255;
    }
    assert.equal(pixels.removeEdgeBackgroundPixels(
        { data: transparentBorder, width, height },
        { tolerance: 255, feather: 0 }
    ), 0);
});

test("PlayScriptEvents and top-level PlayScript metadata survive texture studio normalization and export", () => {
    const longId = "9".repeat(256);
    const normalized = core.normalizeTexture({
        TextureURL: "https://example.com/a.png",
        PlayScriptEvents: { show: " 1001 ", hide: longId, bogus: "drop", empty: "   " }
    });
    assert.deepEqual(normalized.PlayScriptEvents, { show: "1001", hide: longId });
    assert.deepEqual(
        core.normalizeTexture({ PlayScriptEvents: { show: "bad\u0000id", hide: "ok\nid" } }).PlayScriptEvents,
        {}
    );

    const base = {
        type: "ShuangCustomAssets",
        version: 8,
        muteBroadcast: true,
        restraintDisableEventId: "9009",
        restraintStates: [{ id: "r1", name: "Tie", eventId: "2001" }],
        textures: [{ TextureURL: "https://example.com/old.png", PlayScriptEvents: { show: "1001" } }],
        overridePriority: {}
    };
    const updated = core.buildConfig({
        texture: { TextureURL: "https://example.com/new.png", PlayScriptEvents: { hide: "1002" } },
        layerIndex: 0,
        baseConfig: base
    });
    assert.equal(updated.muteBroadcast, true);
    assert.equal(updated.restraintDisableEventId, "9009");
    assert.equal(updated.restraintStates[0].eventId, "2001");
    assert.deepEqual(updated.textures[0].PlayScriptEvents, { hide: "1002" });
});
