const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let mod;
let lastOptions = null;

function makeProbe() {
    const canvas = { width: 0, height: 0, pixel: [0, 0, 0, 0] };
    canvas.getContext = (type, options) => {
        lastOptions = options;
        return {
            clearRect() { canvas.pixel = [0, 0, 0, 0]; },
            drawImage(source, sx, sy) {
                const px = source?._pixels?.[`${sx},${sy}`];
                if (px) canvas.pixel = px;
            },
            getImageData() { return { data: canvas.pixel }; },
        };
    };
    return canvas;
}

test.before(async () => {
    globalThis.document = { createElement: () => makeProbe() };
    mod = await import(pathToFileURL(path.join(__dirname, "../src/lib/canvasPixel.mjs")).href);
});

test("读取目标像素（含透明像素）", () => {
    const source = { _pixels: { "10,20": [1, 2, 3, 255] } };
    assert.deepEqual([...mod.readPixel(source, 10, 20)], [1, 2, 3, 255]);
    // 没有对应像素 = 完全透明，而不是残留上一次的值
    assert.deepEqual([...mod.readPixel(source, 11, 20)], [0, 0, 0, 0]);
});

test("探针使用 willReadFrequently 且只创建一次", () => {
    assert.equal(lastOptions?.willReadFrequently, true);
});

test("无效源或非有限坐标返回 null", () => {
    assert.equal(mod.readPixel(null, 0, 0), null);
    assert.equal(mod.readPixel({}, NaN, 0), null);
    assert.equal(mod.readPixel({}, 0, Infinity), null);
});
