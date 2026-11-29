const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

// mirrors.mjs 是纯 ESM 常量模块（不碰 BC 全局），用动态 import 直接加载，
// 与 custom-tietie-snapshot.test.cjs 读取 .mjs 纯函数模块的做法一致。
let MIRRORS;

test.before(async () => {
    ({ MIRRORS } = await import(pathToFileURL(path.join(__dirname, "../src/lib/mirrors.mjs")).href));
});

test("loader.user.js and bookmarklet.html stay in sync with the mirror list", () => {
    assert.ok(MIRRORS.length >= 2, "mirrors.js should list at least two mirrors");

    const loader = fs.readFileSync(path.join(__dirname, "../loader.user.js"), "utf8");
    const bookmarklet = fs.readFileSync(path.join(__dirname, "../bookmarklet.html"), "utf8");

    for (const { id, origin } of MIRRORS) {
        assert.ok(loader.includes(origin), `loader.user.js is missing the '${id}' mirror (${origin}); update it alongside src/lib/mirrors.js`);
        assert.ok(bookmarklet.includes(origin), `bookmarklet.html is missing the '${id}' mirror (${origin}); update it alongside src/lib/mirrors.js`);
    }
});

test("README bookmarklet snippets stay in sync with the mirror list", () => {
    for (const file of ["README.md", "README.en.md"]) {
        const readme = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
        const snippet = readme.match(/const urls=\[([^\]]*)\]/)?.[1] ?? "";
        assert.ok(snippet, `${file} is missing the bookmarklet url list`);

        for (const { id, origin } of MIRRORS) {
            assert.ok(
                snippet.includes(origin),
                `${file} bookmarklet is missing the '${id}' mirror (${origin}); keep it in sync with bookmarklet.html`,
            );
        }
    }
});
