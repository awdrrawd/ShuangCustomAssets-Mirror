const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let colorize;

test.before(async () => {
    colorize = await import(pathToFileURL(path.join(__dirname, "../src/lib/textureColorize.mjs")).href);
});

function makePixel(r, g, b, a = 255) {
    return { data: new Uint8ClampedArray([r, g, b, a]), width: 1, height: 1 };
}

function readPixel(img) {
    return Array.from(img.data);
}

test("mode helpers normalize and cycle through all 6 modes", () => {
    assert.deepEqual(colorize.COLORIZE_MODES, ["multiply", "color", "hue", "overlay", "bc", "off"]);
    assert.equal(colorize.DEFAULT_COLORIZE_MODE, "multiply");
    assert.equal(colorize.normalizeColorizeMode("unknown"), "multiply");
    assert.equal(colorize.normalizeColorizeMode(null), "multiply");
    assert.equal(colorize.normalizeColorizeMode("hue"), "hue");

    let mode = "multiply";
    const visited = [mode];
    for (let i = 0; i < colorize.COLORIZE_MODES.length; i++) {
        mode = colorize.nextColorizeMode(mode);
        visited.push(mode);
    }
    assert.deepEqual(visited, ["multiply", "color", "hue", "overlay", "bc", "off", "multiply"]);
});

test("parseHexColor, resolveLayerHexColor, sanitizeColorList, and contrast helper", () => {
    assert.deepEqual(colorize.parseHexColor("#f0a"), { r: 255, g: 0, b: 170, hex: "#FF00AA" });
    assert.deepEqual(colorize.parseHexColor(" #336699 "), { r: 51, g: 102, b: 153, hex: "#336699" });
    assert.equal(colorize.parseHexColor("Default"), null);
    assert.equal(colorize.parseHexColor(""), null);
    assert.equal(colorize.parseHexColor("#12345"), null);
    assert.equal(colorize.parseHexColor(null), null);

    // drawColor takes precedence; explicit "Default" stops fallback
    assert.equal(colorize.resolveLayerHexColor("#00ff00", { Color: ["#ff0000"] }, 0), "#00FF00");
    assert.equal(colorize.resolveLayerHexColor("Default", { Color: ["#ff0000"] }, 0), null);
    assert.equal(colorize.resolveLayerHexColor(undefined, { Color: ["#ff0000", "Default"] }, 0), "#FF0000");
    assert.equal(colorize.resolveLayerHexColor(undefined, { Color: ["#ff0000", "Default"] }, 1), null);
    assert.equal(colorize.resolveLayerHexColor(undefined, { Color: "#123" }, 3), "#112233");

    assert.deepEqual(colorize.sanitizeColorList(["#fff", "Default", "#00aa11", "Default", "Default"], 18), [
        "#FFFFFF", "Default", "#00AA11"
    ]);
    assert.deepEqual(colorize.sanitizeColorList("Default, #abc, Default", 18), ["Default", "#AABBCC"]);
    assert.deepEqual(colorize.sanitizeColorList(["Default", "invalid"], 18), []);
    assert.deepEqual(colorize.sanitizeColorList(["#111111", "#222222", "#333333"], 2), ["#111111", "#222222"]);

    assert.equal(colorize.getContrastTextColor("#FFFFFF"), "#111111");
    assert.equal(colorize.getContrastTextColor("#000000"), "#FFFFFF");
});

test("off mode and fully transparent pixels are untouched", () => {
    const imgOff = makePixel(120, 80, 40, 200);
    assert.equal(colorize.colorizeImageData(imgOff, { r: 255, g: 0, b: 0 }, "off", 0.5), false);
    assert.deepEqual(readPixel(imgOff), [120, 80, 40, 200]);

    const transparent = makePixel(100, 150, 200, 0);
    assert.equal(colorize.colorizeImageData(transparent, { r: 255, g: 0, b: 0 }, "multiply", 0.5), true);
    assert.deepEqual(readPixel(transparent), [100, 150, 200, 0]);
});

test("multiply preserves semi-transparent black alpha and #FFFFFF is identity", () => {
    const semiBlack = makePixel(0, 0, 0, 77);
    colorize.colorizeImageData(semiBlack, { r: 255, g: 255, b: 255 }, "multiply", 1);
    assert.deepEqual(readPixel(semiBlack), [0, 0, 0, 77]);

    const colored = makePixel(200, 100, 50, 255);
    colorize.colorizeImageData(colored, { r: 255, g: 255, b: 255 }, "multiply", 1);
    assert.deepEqual(readPixel(colored), [200, 100, 50, 255]);

    const tinted = makePixel(200, 100, 50, 200);
    colorize.colorizeImageData(tinted, { r: 128, g: 255, b: 0 }, "multiply", 0.5);
    assert.deepEqual(readPixel(tinted), [100, 100, 0, 100]);
});

test("bc mode matches FullAlpha shader formula including mid-gray and white clamp", () => {
    const midGray = makePixel(128, 128, 127, 255); // sum = 383 -> t = 1.0
    colorize.colorizeImageData(midGray, { r: 200, g: 100, b: 50 }, "bc", 1);
    assert.deepEqual(readPixel(midGray), [200, 100, 50, 255]);

    const white = makePixel(255, 255, 255, 255);
    colorize.colorizeImageData(white, { r: 200, g: 100, b: 50 }, "bc", 1);
    assert.deepEqual(readPixel(white), [255, 200, 100, 255]);
});

test("color mode preserves black/white luminance and shifts mid-tone to target hue", () => {
    const black = makePixel(0, 0, 0, 255);
    colorize.colorizeImageData(black, { r: 255, g: 64, b: 64 }, "color", 1);
    assert.deepEqual(readPixel(black), [0, 0, 0, 255]);

    const white = makePixel(255, 255, 255, 255);
    colorize.colorizeImageData(white, { r: 255, g: 64, b: 64 }, "color", 1);
    assert.deepEqual(readPixel(white), [255, 255, 255, 255]);

    const mid = makePixel(128, 128, 128, 255);
    colorize.colorizeImageData(mid, { r: 255, g: 0, b: 0 }, "color", 1);
    const [r, g, b, a] = readPixel(mid);
    assert.equal(a, 255);
    assert.ok(r > g && r > b, `expected red-dominant color, got (${r},${g},${b})`);
    const origLum = 0.3 * 128 + 0.59 * 128 + 0.11 * 128;
    const newLum = 0.3 * r + 0.59 * g + 0.11 * b;
    assert.ok(Math.abs(newLum - origLum) <= 1.5, `luminance drifted: ${newLum} vs ${origLum}`);
});

test("hue mode leaves neutral gray unchanged and rotates chromatic pixel hue", () => {
    const gray = makePixel(128, 128, 128, 255);
    colorize.colorizeImageData(gray, { r: 255, g: 0, b: 0 }, "hue", 1);
    assert.deepEqual(readPixel(gray), [128, 128, 128, 255]);

    const red = makePixel(220, 40, 40, 255);
    colorize.colorizeImageData(red, { r: 0, g: 120, b: 255 }, "hue", 1);
    const [r, g, b] = readPixel(red);
    assert.ok(b > r, `expected hue shift toward blue, got (${r},${g},${b})`);
});

test("overlay mode brightens highlights and darkens shadows", () => {
    const dark = makePixel(64, 64, 64, 255);
    colorize.colorizeImageData(dark, { r: 100, g: 100, b: 100 }, "overlay", 1);
    assert.ok(dark.data[0] < 64, `expected darkened shadow, got ${dark.data[0]}`);

    const light = makePixel(192, 192, 192, 255);
    colorize.colorizeImageData(light, { r: 200, g: 200, b: 200 }, "overlay", 1);
    assert.ok(light.data[0] > 192, `expected brightened highlight, got ${light.data[0]}`);
});

test("applyCanvasColorize handles tainted/throwing context safely", () => {
    const throwingCtx = {
        getImageData() { throw new Error("SecurityError: tainted canvas"); },
        putImageData() {}
    };
    assert.equal(colorize.applyCanvasColorize(throwingCtx, 10, 10, "#ff0000", "multiply", 1), false);
    assert.equal(colorize.applyCanvasColorize(throwingCtx, 0, 10, "#ff0000", "multiply", 1), false);
    assert.equal(colorize.applyCanvasColorize(throwingCtx, 10, 10, "Default", "multiply", 1), false);
    assert.equal(colorize.applyCanvasColorize(throwingCtx, 10, 10, "#ff0000", "off", 1), false);
});

test("computeColorizeWorkSize downsamples interactive drags and caps huge final renders", () => {
    // Small normal image (400x400 = 160k px)
    const interactiveSmall = colorize.computeColorizeWorkSize(400, 400, true);
    assert.equal(interactiveSmall.width, 200);
    assert.equal(interactiveSmall.height, 200);
    assert.equal(interactiveSmall.downsampled, true);

    const finalSmall = colorize.computeColorizeWorkSize(400, 400, false);
    assert.deepEqual(finalSmall, { width: 400, height: 400, downsampled: false });

    // Very large image (2000x2000 = 4M px)
    const interactiveLarge = colorize.computeColorizeWorkSize(2000, 2000, true);
    assert.ok(interactiveLarge.width * interactiveLarge.height <= colorize.COLORIZE_MAX_PIXELS_INTERACTIVE + 1000);
    assert.equal(interactiveLarge.downsampled, true);

    const finalLarge = colorize.computeColorizeWorkSize(2000, 2000, false);
    assert.ok(finalLarge.width * finalLarge.height <= colorize.COLORIZE_MAX_PIXELS_FINAL + 2000);
    assert.equal(finalLarge.downsampled, true);
});

test("renderColorizedToCanvas reuses willReadFrequently scratch canvas and downsamples when interactive", () => {
    const prevDocument = globalThis.document;
    const contextOptions = [];
    const scratchDraws = [];
    const targetDraws = [];
    const fakeScratchCtx = {
        clearRect() {},
        save() {},
        restore() {},
        scale() {},
        translate() {},
        rotate() {},
        drawImage(...args) { scratchDraws.push(args); },
        getImageData(x, y, w, h) {
            return { data: new Uint8ClampedArray(w * h * 4).fill(200), width: w, height: h };
        },
        putImageData() {},
        globalAlpha: 1,
        imageSmoothingEnabled: false,
    };
    const fakeScratch = {
        width: 0,
        height: 0,
        getContext(type, opts) {
            contextOptions.push({ type, opts });
            return fakeScratchCtx;
        },
    };
    let created = 0;
    globalThis.document = {
        createElement(tag) {
            assert.equal(tag, "canvas");
            created++;
            return fakeScratch;
        },
    };
    const targetCtx = {
        save() {},
        restore() {},
        setTransform() {},
        drawImage(...args) { targetDraws.push(args); },
        globalAlpha: 1,
        imageSmoothingEnabled: false,
    };
    try {
        const okLow = colorize.renderColorizedToCanvas(targetCtx, {}, {
            width: 400, height: 400, bboxWidth: 400, bboxHeight: 400, rad: 0,
            hexColor: "#FF0000", mode: "multiply", opacity: 0.8, interactive: true,
        });
        assert.equal(okLow, true);
        assert.equal(created, 1);
        assert.deepEqual(contextOptions, [{ type: "2d", opts: { willReadFrequently: true } }]);
        assert.equal(fakeScratch.width, 200);
        assert.equal(fakeScratch.height, 200);
        assert.deepEqual(targetDraws.at(-1).slice(1), [0, 0, 400, 400]);

        const okFull = colorize.renderColorizedToCanvas(targetCtx, {}, {
            width: 400, height: 400, bboxWidth: 400, bboxHeight: 400, rad: 0,
            hexColor: "#FF0000", mode: "multiply", opacity: 1, interactive: false,
        });
        assert.equal(okFull, true);
        assert.equal(created, 1, "scratch canvas must be reused");
        assert.equal(fakeScratch.width, 400);
        assert.equal(fakeScratch.height, 400);
    } finally {
        globalThis.document = prevDocument;
    }
});
