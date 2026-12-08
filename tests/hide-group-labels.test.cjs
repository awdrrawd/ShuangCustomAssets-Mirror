const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let labels;
let groups;
test.before(async () => {
    labels = await import(pathToFileURL(path.join(__dirname, "../src/lib/hideGroupLabels.mjs")).href);
    groups = await import(pathToFileURL(path.join(__dirname, "../src/lib/hideGroups.mjs")).href);
});

// BC 的 Female3DCG_CN.txt 是扁平数组：[原文, 译文, 原文, 译文, ...]
const DICT = [
    "Arm (Left)", "手臂（左）",
    "Arm (Right)", "手臂（右）",
    "Blush", "腮红",
    "Emoticon", "表情符号",
    "Style 1", "样式 1"
];

test("扁平词典只按偶数下标建表：译文字符串不会被当成原文", () => {
    const map = labels.buildTranslationMap(DICT);
    assert.equal(map.get("Arm (Left)"), "手臂（左）");
    assert.equal(map.has("手臂（左）"), false);
    assert.equal(map.has("腮红"), false);
});

test("已翻译文本再次查词典必须原样返回（旧实现会取到下一条的英文原文）", () => {
    const map = labels.buildTranslationMap(DICT);
    // 旧 TranslationString 用 indexOf：手臂（左）命中奇数下标，返回下一条原文 Arm (Right)
    assert.equal(labels.translateWithMap("手臂（左）", map), "手臂（左）");
    // 腮红命中 Blush 的译文，旧实现会返回下一条原文 Emoticon
    assert.equal(labels.translateWithMap("腮红", map), "腮红");
    // 真正的原文仍然翻译
    assert.equal(labels.translateWithMap("Arm (Left)", map), "手臂（左）");
});

test("空译文与缺失词典都原样返回", () => {
    const map = labels.buildTranslationMap(["Foo", "", "Bar", "栏"]);
    assert.equal(labels.translateWithMap("Foo", map), "Foo");
    assert.equal(labels.translateWithMap("Bar", map), "栏");
    assert.equal(labels.translateWithMap("Bar", null), "Bar");
    assert.equal(labels.translateWithMap("", map), "");
});

test("CN：手臂组不再错位成 Arm (Right) / 腮红", () => {
    const translate = (text) => labels.translateWithMap(text, labels.buildTranslationMap(DICT));
    // 游戏已经把描述本地化成中文，这里拿到的就是「手臂（左）」
    assert.equal(labels.resolveGroupLabel("ArmsLeft", "手臂（左）", "CN", translate), "左手手臂");
    assert.equal(labels.resolveGroupLabel("ArmsRight", "手臂（右）", "CN", translate), "右手手臂");
    assert.equal(labels.resolveGroupLabel("Blush", "腮红", "CN", translate), "腮红");
});

test("EN：标准组用英文表，自定义 Luzi 组不再露出内部组名", () => {
    const translate = (text) => labels.translateWithMap(text, labels.buildTranslationMap(DICT));
    assert.equal(labels.resolveGroupLabel("ArmsLeft", "Arm (Left)", "EN", translate), "Left Arm");
    assert.equal(labels.resolveGroupLabel("ItemArms", "Arms", "EN", translate), "Arm Restraints");
    assert.equal(labels.resolveGroupLabel("新前发_Luzi", "🍔前发(覆盖)", "EN", translate), "Front Hair (Over)");
});

test("其他语言优先用游戏词典，缺条目时回退英文名", () => {
    const translate = (text) => (text === "Arm (Left)" ? "Arm (Links)" : text);
    assert.equal(labels.resolveGroupLabel("ArmsLeft", "Arm (Left)", "DE", translate), "Arm (Links)");
    assert.equal(labels.resolveGroupLabel("新前发_Luzi", "", "DE", translate), "Front Hair (Over)");
    assert.equal(labels.resolveGroupLabel("未注册的组", "", "DE", translate), "未注册的组");
});

test("MISSING 描述视为没有描述", () => {
    const translate = (text) => text;
    assert.equal(labels.resolveGroupLabel("ArmsLeft", "MISSING ASSETGROUP DESCRIPTION: ArmsLeft", "CN", translate), "左手手臂");
    assert.equal(labels.resolveGroupLabel("ArmsLeft", "MISSING ASSETGROUP DESCRIPTION: ArmsLeft", "FR", translate), "Left Arm");
});

test("详细调整页每个部位组都有 CN/EN 标签", () => {
    const missing = [];
    for (const group of groups.ALL_HIDEABLE_GROUPS) {
        const entry = labels.GROUP_LABELS[group];
        if (!entry || !entry.cn || !entry.en) missing.push(group);
    }
    assert.deepEqual(missing, []);
});
