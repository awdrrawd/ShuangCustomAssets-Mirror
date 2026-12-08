/**
 * 隐藏设置「详细调整」页的部位组标签（CN / EN）。
 *
 * 为什么需要这张表：
 * - 游戏把 Assets/Female3DCG.csv 的组描述做成本地化描述（如 ArmsLeft -> 手臂（左）），
 *   而 BC 的翻译词典是「扁平数组 + indexOf」：TranslationString(S, T) 直接
 *   T.indexOf(S) 后取下一项。对已经被翻译过的字符串再查一次时，indexOf 会命中
 *   某个条目「译文」（奇数下标），取到的是下一条的英文原文 —— 于是
 *   ArmsLeft 显示成 Arm (Right)、ArmsRight 显示成 Blush、Emoticon 显示成 Emoticon。
 * - 自定义组（Luzi / 笨笨蛋Luzi 系列）没有游戏词典条目，直接回退内部组名。
 *
 * 所以这里维护一份显式表：CN/EN 直接使用，其他语言仍走游戏词典（已改为只认偶数
 * 下标的原文，见 buildTranslationMap / translateWithMap）。
 */

/** 组名 -> { cn, en } */
export const GROUP_LABELS = Object.freeze({
    // 表情 / Cosplay
    Emoticon: { cn: "表情", en: "Emoticon" },
    HairFront: { cn: "前发", en: "Front Hair" },
    HairBack: { cn: "后发", en: "Back Hair" },
    "新前发_Luzi": { cn: "前发（覆盖）", en: "Front Hair (Over)" },
    "新后发_Luzi": { cn: "后发（覆盖）", en: "Back Hair (Over)" },
    "额外头发_Luzi": { cn: "额外头发", en: "Extra Hair" },
    "新前发_Luzi_stack": { cn: "前发（叠加）", en: "Front Hair (Stacked)" },
    "新后发_Luzi_stack": { cn: "后发（叠加）", en: "Back Hair (Stacked)" },
    TailStraps: { cn: "穿戴式尾巴", en: "Wearable Tail" },
    "Luzi_TailStraps_0": { cn: "穿戴式尾巴（Luzi）", en: "Wearable Tail (Luzi)" },
    Wings: { cn: "翅膀", en: "Wings" },
    "Wings_笨笨蛋Luzi": { cn: "翅膀（Luzi）", en: "Wings (Luzi)" },
    "动物身体_Luzi": { cn: "替用身体", en: "Alternate Body" },
    "额外身高_Luzi": { cn: "身高调整", en: "Height Adjustment" },

    // 五官
    Eyes: { cn: "左眼", en: "Left Eye" },
    Eyes2: { cn: "右眼", en: "Right Eye" },
    Eyebrows: { cn: "眉毛", en: "Eyebrows" },
    Blush: { cn: "腮红", en: "Blush" },
    EyeShadow: { cn: "眼影", en: "Eye Shadow" },
    FacialHair: { cn: "胡须", en: "Facial Hair" },
    Mouth: { cn: "嘴部", en: "Mouth" },
    "左眼_Luzi": { cn: "左眼（覆盖）", en: "Left Eye (Over)" },
    "右眼_Luzi": { cn: "右眼（覆盖）", en: "Right Eye (Over)" },

    // 头部
    Head: { cn: "头部", en: "Head" },

    // 上半身
    BodyUpper: { cn: "上半身", en: "Upper Body" },
    Nipples: { cn: "乳头", en: "Nipples" },
    ArmsLeft: { cn: "左手手臂", en: "Left Arm" },
    ArmsRight: { cn: "右手手臂", en: "Right Arm" },
    HandsLeft: { cn: "左手", en: "Left Hand" },
    HandsRight: { cn: "右手", en: "Right Hand" },

    // 下半身
    BodyLower: { cn: "下半身", en: "Lower Body" },
    Pussy: { cn: "私处", en: "Genitals" },
    Height: { cn: "身高", en: "Height" },
    BodyStyle: { cn: "体型", en: "Body Style" },
    Pronouns: { cn: "人称代词", en: "Pronouns" },
    "外观工具": { cn: "外观工具", en: "Appearance Tool" },

    // 服饰
    Fluids: { cn: "体液", en: "Fluids" },
    BodyMarkings: { cn: "身体印记", en: "Body Markings" },
    Decals: { cn: "贴纸", en: "Decals" },
    "Liquid2_Luzi": { cn: "液体 2", en: "Liquid 2" },
    "身体痕迹_Luzi": { cn: "鞭痕", en: "Whip Marks" },
    "BodyMarkings2_Luzi": { cn: "身体印记 2", en: "Body Markings 2" },
    Glasses: { cn: "眼镜", en: "Glasses" },
    Mask: { cn: "面具", en: "Mask" },
    Hat: { cn: "帽子", en: "Hat" },
    FaceMarkings: { cn: "面部涂画", en: "Face Markings" },
    "Mask_笨笨蛋Luzi": { cn: "面具（Luzi）", en: "Mask (Luzi)" },
    "Hat_笨笨蛋Luzi": { cn: "帽子（Luzi）", en: "Hat (Luzi)" },
    Cloth: { cn: "上衣", en: "Top" },
    ClothLower: { cn: "下装", en: "Bottoms" },
    ClothOuter: { cn: "外套", en: "Outerwear" },
    ClothAccessory: { cn: "服饰配件", en: "Clothing Accessory" },
    Suit: { cn: "套装（上身）", en: "Suit (Upper)" },
    SuitLower: { cn: "套装（下身）", en: "Suit (Lower)" },
    Corset: { cn: "束腰", en: "Corset" },
    Bra: { cn: "文胸", en: "Bra" },
    Panties: { cn: "内裤", en: "Panties" },
    "Cloth_笨笨蛋Luzi": { cn: "上衣（Luzi）", en: "Top (Luzi)" },
    "Cloth_笨笨笨蛋Luzi2": { cn: "上衣 2（Luzi）", en: "Top 2 (Luzi)" },
    "ClothLower_笨笨蛋Luzi": { cn: "下装（Luzi）", en: "Bottoms (Luzi)" },
    "ClothLower_笨笨笨蛋Luzi2": { cn: "下装 2（Luzi）", en: "Bottoms 2 (Luzi)" },
    "Bra_笨笨蛋Luzi": { cn: "文胸（Luzi）", en: "Bra (Luzi)" },
    "Panties_笨笨蛋Luzi": { cn: "内裤（Luzi）", en: "Panties (Luzi)" },
    "Suit_笨笨蛋Luzi": { cn: "套装（上身，Luzi）", en: "Suit (Upper, Luzi)" },
    "SuitLower_笨笨蛋Luzi": { cn: "套装（下身，Luzi）", en: "Suit (Lower, Luzi)" },
    "ClothAccessory_笨笨蛋Luzi": { cn: "服饰配件（Luzi）", en: "Clothing Accessory (Luzi)" },
    "ClothAccessory_笨笨笨蛋Luzi2": { cn: "服饰配件 2（Luzi）", en: "Clothing Accessory 2 (Luzi)" },
    "长袖子_Luzi": { cn: "长袖子", en: "Long Sleeves" },
    HairAccessory1: { cn: "发饰（全部）", en: "Hair Accessory (All)" },
    HairAccessory2: { cn: "耳朵", en: "Ears" },
    HairAccessory3: { cn: "发饰", en: "Hair Accessory" },
    "HairAccessory3_笨笨蛋Luzi": { cn: "发饰（Luzi）", en: "Hair Accessory (Luzi)" },
    "Luzi_HairAccessory3_1": { cn: "发饰 1（Luzi）", en: "Hair Accessory 1 (Luzi)" },
    "Luzi_HairAccessory3_2": { cn: "发饰 2（Luzi）", en: "Hair Accessory 2 (Luzi)" },
    Necklace: { cn: "项链", en: "Necklace" },
    "Necklace_笨笨蛋Luzi": { cn: "项链（Luzi）", en: "Necklace (Luzi)" },
    Gloves: { cn: "手套", en: "Gloves" },
    Bracelet: { cn: "手饰", en: "Bracelet" },
    HandAccessoryLeft: { cn: "左手饰品", en: "Left Hand Accessory" },
    HandAccessoryRight: { cn: "右手饰品", en: "Right Hand Accessory" },
    "Gloves_笨笨蛋Luzi": { cn: "手套（Luzi）", en: "Gloves (Luzi)" },
    Socks: { cn: "袜子", en: "Socks" },
    SocksLeft: { cn: "左腿袜", en: "Left Sock" },
    SocksRight: { cn: "右腿袜", en: "Right Sock" },
    Shoes: { cn: "鞋子", en: "Shoes" },
    AnkletLeft: { cn: "左脚脚链", en: "Left Anklet" },
    AnkletRight: { cn: "右脚脚链", en: "Right Anklet" },
    Garters: { cn: "吊袜带", en: "Garters" },
    "Shoes_笨笨蛋Luzi": { cn: "鞋子（Luzi）", en: "Shoes (Luzi)" },
    Jewelry: { cn: "珠宝", en: "Jewelry" },
    "Luzi_Jewelry_0": { cn: "珠宝（Luzi）", en: "Jewelry (Luzi)" },

    // 拘束道具（同一部位组会同时出现在身体分类里，这里统一加「拘束」避免重名）
    ItemAddon: { cn: "附加拘束", en: "Add-On Restraints" },
    ItemArms: { cn: "手臂拘束", en: "Arm Restraints" },
    ItemBoots: { cn: "靴子拘束", en: "Boot Restraints" },
    ItemBreast: { cn: "胸部拘束", en: "Breast Restraints" },
    ItemButt: { cn: "臀部拘束", en: "Butt Restraints" },
    ItemDevices: { cn: "拘束装置", en: "Devices" },
    ItemEars: { cn: "耳朵拘束", en: "Ear Restraints" },
    ItemFeet: { cn: "脚踝拘束", en: "Ankle Restraints" },
    ItemHands: { cn: "手部拘束", en: "Hand Restraints" },
    ItemHead: { cn: "头部拘束", en: "Head Restraints" },
    ItemHood: { cn: "头罩", en: "Hood" },
    ItemLegs: { cn: "腿部拘束", en: "Leg Restraints" },
    ItemMisc: { cn: "杂项拘束", en: "Misc Restraints" },
    ItemMouth: { cn: "嘴部拘束", en: "Mouth Restraints" },
    ItemMouth2: { cn: "嘴部拘束 2", en: "Mouth Restraints 2" },
    ItemMouth3: { cn: "嘴部拘束 3", en: "Mouth Restraints 3" },
    ItemNeck: { cn: "项圈", en: "Collars" },
    ItemNeckAccessories: { cn: "颈部配饰", en: "Neck Accessories" },
    ItemNeckRestraints: { cn: "颈部束缚", en: "Neck Restraints" },
    ItemNipples: { cn: "乳夹", en: "Nipple Clamps" },
    ItemNipplesPiercings: { cn: "乳头穿刺", en: "Nipple Piercings" },
    ItemNose: { cn: "鼻子拘束", en: "Nose Restraints" },
    ItemPelvis: { cn: "骨盆拘束", en: "Pelvis Restraints" },
    ItemTorso: { cn: "躯干拘束", en: "Torso Restraints" },
    ItemTorso2: { cn: "躯干拘束 2", en: "Torso Restraints 2" },
    ItemVulva: { cn: "私处拘束", en: "Genital Restraints" },
    ItemVulvaPiercings: { cn: "私处穿刺", en: "Genital Piercings" },
    ItemHandheld: { cn: "手持物", en: "Handheld Items" }
});

/**
 * 把游戏扁平词典（[原文, 译文, 原文, 译文, ...]）转成 Map，只收偶数下标的原文。
 *
 * 偶数下标才是真正的词条原文；奇数下标是译文。TranslationString 用 indexOf 查，
 * 命中奇数次下标时会把「下一条的原文」当成译文返回 —— 这正是详细调整页
 * 「左手手臂 -> 脸红」的根因。这里只按原文建表，杜绝这种错位。
 */
export function buildTranslationMap(dictionary) {
    if (!Array.isArray(dictionary)) return null;
    const map = new Map();
    for (let i = 0; i + 1 < dictionary.length; i += 2) {
        const source = dictionary[i];
        if (typeof source !== "string" || !source) continue;
        if (!map.has(source)) map.set(source, dictionary[i + 1]);
    }
    return map;
}

/** 用 buildTranslationMap 的结果翻译；未命中或译文为空时原样返回 */
export function translateWithMap(text, map) {
    if (!text || !map) return text;
    const key = String(text).trim();
    if (!key) return text;
    const hit = map.get(key);
    return hit ? hit : text;
}

function isMissingDescription(description) {
    return !description || String(description).startsWith("MISSING");
}

/**
 * 解析某个部位组在详细调整页显示的名字。
 * @param {string} group 内部组名，如 ArmsLeft
 * @param {string} description 游戏给的组描述（可能已按当前语言翻译）
 * @param {string} language getLanguage() 的结果
 * @param {(text: string) => string} translate 当前语言的词典翻译函数（可安全处理已翻译文本）
 */
export function resolveGroupLabel(group, description, language, translate) {
    const tr = typeof translate === "function" ? translate : (text) => text;
    const known = GROUP_LABELS[group];
    if (known && language === "CN") return known.cn;
    if (known && language === "EN") return known.en;

    const fallback = isMissingDescription(description) ? "" : String(description);
    if (fallback) {
        const translated = tr(fallback);
        return translated || fallback;
    }
    const byName = tr(group);
    if (byName && byName !== group) return byName;
    // 其他语言的词典缺条目时，用英文名兜底，避免直接露出内部组名
    return known ? known.en : group;
}
