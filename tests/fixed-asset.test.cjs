const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let chooseFixedAssetUrl;
let createFixedAssetResolver;

test.before(async () => {
    ({ chooseFixedAssetUrl, createFixedAssetResolver } = await import(
        pathToFileURL(path.join(__dirname, "../src/lib/fixedAsset.mjs")).href
    ));
});

function stubImages(stateByUrl) {
    const calls = [];
    return {
        calls,
        getImage(url) {
            calls.push(url);
            return stateByUrl[url] ?? { loaded: false, failed: false };
        },
    };
}

const loaded = { loaded: true, failed: false };
const loading = { loaded: false, failed: false };
const failed = { loaded: false, failed: true };

test("chooseFixedAssetUrl returns the first loaded source and stops probing", () => {
    const { calls, getImage } = stubImages({ "https://a/logo.png": loaded });
    assert.deepEqual(chooseFixedAssetUrl("logo.png", ["https://a", "https://b"], getImage), {
        url: "https://a/logo.png",
        settled: true,
    });
    assert.deepEqual(calls, ["https://a/logo.png"]);
});

test("chooseFixedAssetUrl skips failed sources and settles on the next loaded one", () => {
    const { calls, getImage } = stubImages({
        "https://a/logo.png": failed,
        "https://b/logo.png": loaded,
    });
    assert.deepEqual(chooseFixedAssetUrl("logo.png", ["https://a", "https://b", "https://c"], getImage), {
        url: "https://b/logo.png",
        settled: true,
    });
    assert.deepEqual(calls, ["https://a/logo.png", "https://b/logo.png"]);
});

test("chooseFixedAssetUrl uses a loading source without skipping to lower-priority mirrors", () => {
    const { calls, getImage } = stubImages({ "https://a/logo.png": loading, "https://b/logo.png": loaded });
    assert.deepEqual(chooseFixedAssetUrl("logo.png", ["https://a", "https://b"], getImage), {
        url: "https://a/logo.png",
        settled: false,
    });
    assert.deepEqual(calls, ["https://a/logo.png"]);
});

test("chooseFixedAssetUrl skips a failed source and settles on a loading one", () => {
    const { calls, getImage } = stubImages({ "https://a/logo.png": failed, "https://b/logo.png": loading });
    assert.deepEqual(chooseFixedAssetUrl("logo.png", ["https://a", "https://b", "https://c"], getImage), {
        url: "https://b/logo.png",
        settled: false,
    });
    assert.deepEqual(calls, ["https://a/logo.png", "https://b/logo.png"]);
});

test("chooseFixedAssetUrl falls back to the last source when all fail", () => {
    const { calls, getImage } = stubImages({
        "https://a/logo.png": failed,
        "https://b/logo.png": failed,
        "https://c/logo.png": failed,
    });
    assert.deepEqual(chooseFixedAssetUrl("logo.png", ["https://a", "https://b", "https://c"], getImage), {
        url: "https://c/logo.png",
        settled: true,
    });
    assert.deepEqual(calls, ["https://a/logo.png", "https://b/logo.png", "https://c/logo.png"]);
});

test("createFixedAssetResolver caches settled results", () => {
    const { calls, getImage } = stubImages({ "https://a/logo.png": loaded });
    const resolve = createFixedAssetResolver(["https://a", "https://b"], getImage);

    assert.equal(resolve("logo.png"), "https://a/logo.png");
    assert.equal(resolve("logo.png"), "https://a/logo.png");
    assert.deepEqual(calls, ["https://a/logo.png"]);
});

test("createFixedAssetResolver does not cache a loading result", () => {
    let calls = 0;
    const getImage = () => {
        calls += 1;
        return calls === 1 ? loading : loaded;
    };
    const resolve = createFixedAssetResolver(["https://a"], getImage);

    assert.equal(resolve("logo.png"), "https://a/logo.png");
    assert.equal(resolve("logo.png"), "https://a/logo.png");
    assert.equal(calls, 2);
});

test("createFixedAssetResolver caches the all-failed fallback", () => {
    const { calls, getImage } = stubImages({
        "https://a/logo.png": failed,
        "https://b/logo.png": failed,
    });
    const resolve = createFixedAssetResolver(["https://a", "https://b"], getImage);

    assert.equal(resolve("logo.png"), "https://b/logo.png");
    assert.equal(resolve("logo.png"), "https://b/logo.png");
    assert.deepEqual(calls, ["https://a/logo.png", "https://b/logo.png"]);
});
