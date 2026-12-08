/**
 * 隐藏设置「详细调整」里每个分类包含的部位组。
 *
 * 单独放在 .mjs 里给 Node 单测用（package.json 没有 "type": "module"，
 * 同目录的 .js 会被当成 CJS），constants.js 从这里读取分组，
 * 保证「标签表覆盖率」测试检查的就是真实分组清单。
 */
export const HIDE_GROUPS = Object.freeze({
    emoticon: ["Emoticon"],
    cosplay: [
        "HairFront", "HairBack", "新前发_Luzi", "新后发_Luzi", "额外头发_Luzi",
        "新前发_Luzi_stack", "新后发_Luzi_stack",
        "TailStraps", "Luzi_TailStraps_0",
        "Wings", "Wings_笨笨蛋Luzi",
        "动物身体_Luzi", "额外身高_Luzi"
    ],
    facial: [
        "Eyes", "Eyes2", "Eyebrows", "Blush", "EyeShadow",
        "FacialHair", "Mouth", "左眼_Luzi", "右眼_Luzi"
    ],
    head: ["Head"],
    bodyUpper: ["BodyUpper", "Nipples", "ArmsLeft", "ArmsRight", "HandsLeft", "HandsRight"],
    bodyLower: ["BodyLower", "Pussy", "Height", "BodyStyle", "Pronouns", "外观工具"],
    clothing: [
        "Fluids", "BodyMarkings", "Decals", "Liquid2_Luzi", "身体痕迹_Luzi", "BodyMarkings2_Luzi",
        "Glasses", "Mask", "Hat", "FaceMarkings", "Mask_笨笨蛋Luzi", "Hat_笨笨蛋Luzi",
        "Cloth", "ClothLower", "ClothOuter", "ClothAccessory",
        "Suit", "SuitLower", "Corset", "Bra", "Panties",
        "Cloth_笨笨蛋Luzi", "Cloth_笨笨笨蛋Luzi2", "ClothLower_笨笨蛋Luzi", "ClothLower_笨笨笨蛋Luzi2",
        "Bra_笨笨蛋Luzi", "Panties_笨笨蛋Luzi", "Suit_笨笨蛋Luzi", "SuitLower_笨笨蛋Luzi",
        "ClothAccessory_笨笨蛋Luzi", "ClothAccessory_笨笨笨蛋Luzi2", "长袖子_Luzi",
        "HairAccessory1", "HairAccessory2", "HairAccessory3",
        "HairAccessory3_笨笨蛋Luzi", "Luzi_HairAccessory3_1", "Luzi_HairAccessory3_2",
        "Necklace", "Necklace_笨笨蛋Luzi",
        "Gloves", "Bracelet", "HandAccessoryLeft", "HandAccessoryRight", "Gloves_笨笨蛋Luzi",
        "Socks", "SocksLeft", "SocksRight", "Shoes", "AnkletLeft", "AnkletRight", "Garters", "Shoes_笨笨蛋Luzi",
        "Jewelry", "Luzi_Jewelry_0"
    ],
    restraints: [
        "ItemAddon", "ItemArms", "ItemBoots", "ItemBreast", "ItemButt",
        "ItemDevices", "ItemEars", "ItemFeet", "ItemHands", "ItemHead",
        "ItemHood", "ItemLegs", "ItemMisc", "ItemMouth", "ItemMouth2",
        "ItemMouth3", "ItemNeck", "ItemNeckAccessories", "ItemNeckRestraints",
        "ItemNipples", "ItemNipplesPiercings", "ItemNose", "ItemPelvis",
        "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings", "ItemHandheld"
    ]
});

/** 所有可隐藏的组名（用于 AllowHide） */
export const ALL_HIDEABLE_GROUPS = Object.values(HIDE_GROUPS).flat();
