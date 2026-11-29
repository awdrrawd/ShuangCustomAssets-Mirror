const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let core;

test.before(async () => {
    core = await import(pathToFileURL(path.join(__dirname, "../src/lib/backgroundRemovalCore.mjs")).href);
});

function makeImage(width, height, paint) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const p = (y * width + x) * 4;
            const [r, g, b, a] = paint(x, y);
            data[p] = r;
            data[p + 1] = g;
            data[p + 2] = b;
            data[p + 3] = a;
        }
    }
    return { data, width, height };
}

function alphaAt(image, x, y) {
    return image.data[(y * image.width + x) * 4 + 3];
}

function colorAt(image, x, y) {
    const p = (y * image.width + x) * 4;
    return [image.data[p], image.data[p + 1], image.data[p + 2], image.data[p + 3]];
}

test("removes the edge-connected solid background and keeps the subject", () => {
    const image = makeImage(20, 20, (x, y) =>
        x >= 6 && x <= 13 && y >= 6 && y <= 13 ? [200, 20, 20, 255] : [255, 255, 255, 255]);
    const result = core.removeBackgroundPixels(image, { tolerance: 16, feather: 0 });

    assert.equal(result.removed, 20 * 20 - 8 * 8);
    assert.deepEqual(result.color, [255, 255, 255]);
    assert.equal(alphaAt(image, 0, 0), 0);
    assert.equal(alphaAt(image, 10, 10), 255);
    assert.deepEqual(colorAt(image, 10, 10), [200, 20, 20, 255]);
});

test("preserves an enclosed region that is not connected to the border", () => {
    const image = makeImage(20, 20, (x, y) => {
        if (x < 4 || x > 15 || y < 4 || y > 15) return [255, 255, 255, 255];
        if (x < 8 || x > 11 || y < 8 || y > 11) return [180, 20, 20, 255];
        return [255, 255, 255, 255];
    });
    core.removeBackgroundPixels(image, { tolerance: 16, feather: 0 });

    assert.equal(alphaAt(image, 0, 0), 0);
    assert.equal(alphaAt(image, 10, 10), 255, "enclosed background stays opaque in edge mode");
    assert.deepEqual(colorAt(image, 10, 10), [255, 255, 255, 255]);
    assert.equal(alphaAt(image, 5, 5), 255);
});

test("tolerance decides whether a near-background color is removed", () => {
    const paint = (x, y) => {
        if (x === 0 || y === 0 || x === 11 || y === 11) return [255, 255, 255, 255];
        return [250, 250, 250, 255];
    };
    const strict = makeImage(12, 12, paint);
    assert.equal(core.removeBackgroundPixels(strict, { tolerance: 0, feather: 0 }).removed, 44);

    const loose = makeImage(12, 12, paint);
    assert.equal(core.removeBackgroundPixels(loose, { tolerance: 8, feather: 0 }).removed, 144);
});

test("feather leaves partially transparent pixels at the cutout edge", () => {
    const image = makeImage(16, 16, (x, y) =>
        x >= 5 && x <= 10 && y >= 5 && y <= 10 ? [200, 20, 20, 255] : [255, 255, 255, 255]);
    core.removeBackgroundPixels(image, { tolerance: 16, feather: 1 });

    let partial = 0;
    for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] > 0 && image.data[i] < 255) partial++;
    }
    assert.ok(partial > 0, "feather should produce soft alpha");
    assert.equal(alphaAt(image, 7, 7), 255, "subject center stays opaque");
});

test("fully transparent and invalid inputs are no-ops", () => {
    const transparent = makeImage(4, 4, () => [0, 0, 0, 0]);
    const result = core.removeBackgroundPixels(transparent, {});
    assert.equal(result.removed, 0);
    assert.equal(result.color, null);
    assert.equal(alphaAt(transparent, 1, 1), 0);

    assert.deepEqual(core.removeBackgroundPixels(null, {}), { removed: 0, color: null });
    assert.deepEqual(core.removeBackgroundPixels({ data: null, width: 0, height: 0 }, {}), { removed: 0, color: null });
});

test("keeps existing semi-transparency on subject pixels", () => {
    const image = makeImage(10, 10, (x, y) =>
        x >= 3 && x <= 6 && y >= 3 && y <= 6 ? [10, 100, 30, 128] : [255, 255, 255, 255]);
    core.removeBackgroundPixels(image, { tolerance: 16, feather: 0 });

    assert.equal(alphaAt(image, 4, 4), 128);
    assert.equal(alphaAt(image, 0, 0), 0);
});

test("does nothing when the border already contains transparency", () => {
    const image = makeImage(10, 10, (x, y) =>
        y === 0 ? [0, 0, 0, 0] : [200, 20, 20, 255]);
    const result = core.removeBackgroundPixels(image, { tolerance: 255, feather: 0 });

    assert.equal(result.removed, 0);
    assert.equal(result.color, null);
    assert.equal(alphaAt(image, 5, 5), 255, "subject must not be removed just because it touches the border");
});

test("clamps tolerance and feather to supported ranges", () => {
    assert.deepEqual(core.clampBackgroundOptions({ tolerance: -5, feather: 99 }), { tolerance: 0, feather: 8 });
    assert.deepEqual(core.clampBackgroundOptions({ tolerance: "40", feather: "2" }), { tolerance: 40, feather: 2 });
    assert.deepEqual(core.clampBackgroundOptions({}), { tolerance: 32, feather: 1 });
});
