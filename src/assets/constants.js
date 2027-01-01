import { messages } from "../i18n/messages.js";
import { MIRRORS, ASSET_BASES } from "../lib/mirrors.js";
import { HIDE_GROUPS } from "../lib/hideGroups.mjs";
/**
 * 自定义贴图道具 - 常量定义
 * 所有常量集中管理，避免分散在各模块中
 */

/**
 * 道具名称（用于 dialogHooks 中判断 DialogFocusItem 是否为本道具，避免循环依赖）
 */
export const ASSET_NAME = "自定义贴图";

/**
 * 单个贴图的默认属性
 * 全局设置作为所有动作的默认值，ActionSettings 按动作独立开启覆盖
 */
export const DEFAULT_TEXTURE = {
    // === 全局设置（所有姿势共用）===
    Alias: "",        // 图层别名（玩家自定义，方便管理）
    TextureURL: "",
    OffsetX: 1,
    OffsetY: 1,
    ScaleX: 100,     // 水平缩放 %
    ScaleY: 100,     // 垂直缩放 %
    ScaleLocked: true, // "等比"开关：开启时修改 ScaleX/ScaleY 任一方都会同步另一方
    Rotation: 0,
    Visible: true,   // 可见开关
    Opacity: 100,    // 透明度（0-100）
    MirrorH: false,  // 水平镜射
    MirrorV: false,  // 垂直镜射
    RemoveBackground: false, // 自动移除与图片边缘连通的纯色背景（仅静态图）
    ColorizeMode: "multiply", // BC 调色盘颜色后处理模式：multiply/color/hue/overlay/bc/off
    MaskURL: "",     // 蒙版图 URL，空 = 无蒙版
    MaskMode: "keep", // "keep" 只保留蒙版内 | "cut" 挖掉蒙版内
    MaskSources: ["image"], // 启用的蒙版来源（image/custom/body 可叠加合并）；旧数据缺失时按 MaskShape 推导
    MaskSourceTransforms: {}, // 多来源时每个来源独立的变换：{ image|custom|body: { MaskOffsetX/Y, ... } }
    MaskShape: "",    // 兼容旧客户端：""=图片 | custom=自定义多边形 | bodyParts=多选身体部位 | 旧值 bodyUpper/bodyLower/thigh/calf
    MaskParts: [],    // 多选身体部位 key 列表（body 来源启用时生效，多个部位轮廓合并成一个蒙版）
    MaskPoints: [],   // 自定义多边形顶点（源画布局部坐标 [[x,y], ...]）
    MaskShapeWidth: 0, // 自定义形状源画布宽高（固定后拖顶点不会改变旋转/缩放中心）
    MaskShapeHeight: 0,
    MaskFollowTexture: true, // 旧版行为：蒙版跟随贴图；false=使用独立蒙版变换
    MaskOffsetX: 0,   // 独立蒙版偏移
    MaskOffsetY: 0,
    MaskScaleX: 100,  // 独立蒙版缩放 %
    MaskScaleY: 100,
    MaskScaleLocked: true,
    MaskRotation: 0,
    MaskMirrorH: false,
    MaskMirrorV: false,
    // === 动作设置（姿势 / 表情 / 眨眼 / 联动组合）===
    // 键为动作条件键（姿势组合、Expression:<组名>:<表情名>、Blink，或多个条件联动组合），
    // 启用后按匹配层覆盖全局参数；未设置的字段自动回退到上一层
    // 格式: { "Yoked+Kneel": { enabled: true, OffsetX: 15, TextureURL: "..." }, ... }
    ActionSettings: {},
    // === PlayScript 事件 UUID（懒生成，随图层移动/导入导出）===
    // 格式: { show?: "<uuid>", hide?: "<uuid>" }
    PlayScriptEvents: {},
    // === 追踪字段 ===
    TextureURLSource: 0,       // 此贴图 URL 是谁添加的（MemberNumber，0=未追踪）
    CurrentConfigurator: 0,    // 最近一次谁修改了此贴图参数（MemberNumber，0=未追踪）
};


/**
 * 道具的默认属性
 */
export const RESTRAINT_MAX_STATES = 12;

/** 动作限制可写入 BC 原生 Property.Effect 的全部效果（同时作为自定义资产的 AllowEffect） */
export const RESTRAINT_EFFECT_NAMES = [
    "BlindLight", "BlindNormal", "BlindHeavy",
    "GagLight", "GagNormal", "GagHeavy", "GagTotal",
    // 拘束效果：手部禁止 / 禁止换装 / 禁止出房间 / 缓慢离开
    "Block", "BlockWardrobe", "Freeze", "Slow",
];
/** 方案中可勾选的原生拘束效果（按界面顺序；BC 原版效果名） */
export const RESTRAINT_STATE_EFFECTS = ["Block", "BlockWardrobe", "Freeze", "Slow"];
const BLIND_EFFECTS = ["", "BlindLight", "BlindNormal", "BlindHeavy"];
const GAG_EFFECTS = ["", "GagLight", "GagNormal", "GagHeavy", "GagTotal"];
export const RESTRAINT_BLIND_LEVELS = BLIND_EFFECTS.length - 1;
export const RESTRAINT_GAG_LEVELS = GAG_EFFECTS.length - 1;
export const RESTRAINT_EYE_EXPRESSIONS = ["", "Open", "Closed"];
export const RESTRAINT_MOUTH_EXPRESSIONS = ["", "Open", "Closed", "Tongue", "Ahegao"];
export const RESTRAINT_BLIND_EFFECT_BY_LEVEL = BLIND_EFFECTS;
export const RESTRAINT_GAG_EFFECT_BY_LEVEL = GAG_EFFECTS;

export const DEFAULT_PROPS = {
    Textures: [],          // 贴图数组
    IconLayer: -1,         // 自定义道具图标图层索引（-1 = 默认图标，0..MAX_TEXTURE_COUNT-1 = 对应图层）
    // 动作限制（捆法）：玩家自定义的多个状态，控制允许姿势、失明/混淆效果与眼口表情
    RestraintStates: [],
    ActiveRestraintState: "",
    // 动作限制全部停用时触发的 PlayScript 事件 UUID（懒生成）
    RestraintDisableEventId: "",
    // 道具禁声：仅关闭此 SCA 道具自身发出的公屏默认修改广播（不影响 PlayScript 剧本与原生消息）
    MuteBroadcast: false,
    // 由当前激活捆法派生并写入 BC 原生属性；保留在默认值里让制作/备份/校验都能识别
    SetPose: [],
    AllowActivePose: [],
    Effect: [],
    HideEmoticon: false,   // 隐藏表情图标
    HideCosplay: false,    // 隐藏 cosplay 部位
    HideFacial: false,     // 隐藏五官
    HideHead: false,       // 隐藏头部
    HideBodyUpper: false,  // 隐藏上半身
    HideBodyLower: false,  // 隐藏下半身
    HideClothing: false,   // 隐藏服饰
    HideItems: false,      // 隐藏拘束道具
    // 贴图异常保护：开启后只要有贴图未就绪/加载失败/域名不可信，就不隐藏上面选中的部位，
    // 避免「原服装被隐藏、贴图衣服又没显示」；跟随道具属性同步，各玩家按自己的加载结果判定。
    // 默认开启；玩家隐藏或未配置的贴图不参与判定，纯用隐藏功能不受影响。
    HideOnlyWhenReady: true,
    // 逐组覆盖：{ 组名: true=强制隐藏, false=强制显示 }，未列出的组跟随分类开关
    HideOverrides: {},
    // 兼容字段：v5 及以前用单一 HideBody 开关，v6 拆为 头部/上半身/下半身 三个。
    // 这里保留 HideBody 是为了让 BC 的 CraftingValidate (ItemProperty.Validate) 能通过
    // ——否则老自制道具的 ItemProperty 里带 HideBody，而新 BaselineProperty 没有该键时，
    // typeof 校验会失败，导致整个 ItemProperty 被判废、Textures 一起丢失。
    // HideBody 已不在 HIDE_CATEGORIES 中，updateHideArray 不读取它，纯兼容用途。
    HideBody: false
};

// === 姿势分类 ===
// BC 的姿势系统按 Category 分为上半身(手臂)、下半身(腿)、全身三类
// 手臂和腿部姿势可两两组合；全身姿势覆盖手臂和腿部姿势
export const POSE_CATEGORIES = {
    BodyUpper: {
        label: messages.CN["constants.arm_pose"],
        labelEn: messages.EN["constants.arm_pose"],
        poses: ["BaseUpper", "Yoked", "OverTheHead", "BackBoxTie", "BackElbowTouch", "BackCuffs"]
    },
    BodyLower: {
        label: messages.CN["constants.leg_pose"],
        labelEn: messages.EN["constants.leg_pose"],
        poses: ["BaseLower", "LegsClosed", "Kneel", "KneelingSpread", "Spread"]
    },
    BodyFull: {
        label: messages.CN["constants.full_body_pose"],
        labelEn: messages.EN["constants.full_body_pose"],
        poses: ["Hogtied", "AllFours"]
    }
};

// 所有姿势名（扁平数组，用于快速查找）
export const ALL_POSE_NAMES = Object.values(POSE_CATEGORIES).flatMap(c => c.poses);

// 姿势中文/英文标签（用于 UI 显示）
export const POSE_LABELS = {
    BaseUpper:      { cn: messages.CN["constants.arms_down"],   en: messages.EN["constants.arms_down"] },
    Yoked:          { cn: messages.CN["constants.yoked"],       en: messages.EN["constants.yoked"] },
    OverTheHead:    { cn: messages.CN["constants.over_the_head"],   en: messages.EN["constants.over_the_head"] },
    BackBoxTie:     { cn: messages.CN["constants.box_tie"],   en: messages.EN["constants.box_tie"] },
    BackElbowTouch: { cn: messages.CN["constants.elbow_touch"],   en: messages.EN["constants.elbow_touch"] },
    BackCuffs:      { cn: messages.CN["constants.back_cuffs"],   en: messages.EN["constants.back_cuffs"] },
    BaseLower:      { cn: messages.CN["constants.standing"],       en: messages.EN["constants.standing"] },
    LegsClosed:     { cn: messages.CN["constants.legs_closed"],   en: messages.EN["constants.legs_closed"] },
    Kneel:          { cn: messages.CN["constants.kneel"],       en: messages.EN["constants.kneel"] },
    KneelingSpread: { cn: messages.CN["constants.kneeling_spread"],   en: messages.EN["constants.kneeling_spread"] },
    Spread:         { cn: messages.CN["constants.spread"],       en: messages.EN["constants.spread"] },
    Hogtied:        { cn: messages.CN["constants.hogtied"],       en: messages.EN["constants.hogtied"] },
    AllFours:       { cn: messages.CN["constants.all_fours"],   en: messages.EN["constants.all_fours"] }
};

/**
 * 根据角色当前姿势生成动作键名（统一存入 ActionSettings）
 * - 全身姿势：直接返回姿势名（如 "Hogtied"）
 * - 上身+下身组合：返回 "Upper+Lower"（如 "Yoked+Kneel"、"BaseUpper+BaseLower"）
 * - 基础站姿也返回键名 "BaseUpper+BaseLower"，不区分特殊处理
 * @param {string[]} drawPose - C.DrawPose 数组
 * @returns {string|null}
 */
/**
 * 清除数组尾部的 null 元素（槽位制：删除中间槽位设为 null，尾部连续 null 可安全移除以节省空间）
 * 就地修改传入数组
 * @param {Array} textures
 */
export function trimTrailingNulls(textures) {
    if (!Array.isArray(textures)) return;
    while (textures.length > 0 && textures[textures.length - 1] === null) {
        textures.pop();
    }
}

/**
 * 旧数据兼容：单一 Scale 字段拆分为 ScaleX/ScaleY 两个字段（保留缩放比例的旧行为，默认等比锁定）
 * 就地修改传入对象；同时处理 texture 本身与其 ActionSettings 里每个动作覆盖对象
 * @param {object} texture - 单个贴图配置对象
 */
export function migrateScaleField(texture) {
    if (!texture || typeof texture !== "object") return;
    if (texture.Scale !== undefined && texture.ScaleX === undefined) {
        texture.ScaleX = texture.Scale;
        texture.ScaleY = texture.Scale;
        // 旧版单一 Scale 等价于 X/Y 等比锁定，显式设置以保留行为
        texture.ScaleLocked = true;
        delete texture.Scale;
    }
    if (texture.ActionSettings && typeof texture.ActionSettings === "object") {
        for (const ps of Object.values(texture.ActionSettings)) {
            if (ps && ps.Scale !== undefined && ps.ScaleX === undefined) {
                ps.ScaleX = ps.Scale;
                ps.ScaleY = ps.Scale;
                delete ps.Scale;
            }
        }
    }
}

export function getPoseKey(drawPose) {
    if (!drawPose || drawPose.length === 0) return null;

    const fullPoses = POSE_CATEGORIES.BodyFull.poses;
    const upperPoses = POSE_CATEGORIES.BodyUpper.poses;
    const lowerPoses = POSE_CATEGORIES.BodyLower.poses;

    // 全身姿势优先
    const fullPose = drawPose.find(p => fullPoses.includes(p));
    if (fullPose) return fullPose;

    // 上下身组合（包含 BaseUpper/BaseLower）
    const upperPose = drawPose.find(p => upperPoses.includes(p));
    const lowerPose = drawPose.find(p => lowerPoses.includes(p));

    if (upperPose && lowerPose) return `${upperPose}+${lowerPose}`;
    if (upperPose) return upperPose;
    if (lowerPose) return lowerPose;
    return null;
}

// 姿势信息栏 UI 坐标（下移以容纳新增的 缩放Y 行 + 旋转/图层优先级 BAR）
// item5：整行（标签+姿势名称值）X 坐标整体左移 40；独立配置开关 / "设定"按钮不再单独占一行，
// 改为紧接在姿势名称值框之后、同一行（POSE_BAR_Y）
export const POSE_BAR_Y = 930;           // 姿势信息行 Y 坐标（下移避开图层优先级BAR滑桿）
export const POSE_TOGGLE_H = 40;         // 开关按钮高度
export const POSE_BUTTON_Y = POSE_BAR_Y - POSE_TOGGLE_H / 2 + 10; // Keep the labels fixed and lower all three controls.

// 双开关系统："单独设置"(编辑目标) + "生效设置"(是否使用独立配置)
// 布局：标签 | 姿势名 | 单独设置 | 生效设置 | 设定
export const POSE_EDIT_TOGGLE_X = 1450;     // "单独设置"开关 X
export const POSE_EDIT_TOGGLE_W = 110;      // "单独设置"开关宽
export const POSE_ACTIVE_TOGGLE_X = 1570;   // "生效设置"开关 X
export const POSE_ACTIVE_TOGGLE_W = 110;    // "生效设置"开关宽
export const POSE_SWITCH_X = POSE_ACTIVE_TOGGLE_X + POSE_ACTIVE_TOGGLE_W + 10; // "设定"按钮 X
export const POSE_SWITCH_W = 100;        // "设定"按钮宽度

// === 动作选择页：姿势页（恢复原「切换姿势」页面坐标与分区）===
export const POSE_PAGE_BTN_W = 150;
export const POSE_PAGE_BTN_H = 40;
export const POSE_PAGE_BTN_GAP = 20;
export const POSE_PAGE_START_X = 1265;
export const POSE_PAGE_COLS = 3;
export const POSE_PAGE_START_Y = 435;
export const POSE_PAGE_ROW_STEP = 50;
export const POSE_PAGE_CATEGORY_GAP = 30;
export const POSE_PAGE_LABEL_X = 1100;
export const POSE_PAGE_LABEL_Y_OFFSET = 20;
export const POSE_PAGE_BOTTOM_Y = 760;
export const POSE_SPECIAL_BTN_X = 1265;
export const POSE_SPECIAL_BTN_W = 200;
export const POSE_CONFIRM_BTN_X = 1700;
export const POSE_CONFIRM_BTN_W = 150;
export const POSE_EXPR_SWITCH_X = 1480;
export const POSE_EXPR_SWITCH_W = 200;

// === 动作选择页：表情配置页（左侧表情分组标签 + 右侧值网格）===
export const ACTION_PAGE_EXPR_TAB_X = 1000;
export const ACTION_PAGE_EXPR_TAB_W = 200;
export const ACTION_PAGE_EXPR_TAB_H = 40;
export const ACTION_PAGE_EXPR_TAB_START_Y = 435;
export const ACTION_PAGE_EXPR_TAB_GAP = 4;
export const ACTION_PAGE_GRID_X = 1260;
export const ACTION_PAGE_GRID_Y = 470;
export const ACTION_PAGE_BTN_W = 200;
export const ACTION_PAGE_BTN_H = 40;
export const ACTION_PAGE_COLS = 3;
export const ACTION_PAGE_ROWS = 8;
export const ACTION_PAGE_COL_GAP = 20;
export const ACTION_PAGE_ROW_STEP = 50;
export const ACTION_PAGE_BOTTOM_Y = 900;
export const ACTION_PAGE_EDIT_X = 900;
export const ACTION_PAGE_EDIT_W = 200;
export const ACTION_PAGE_VIEW_SWITCH_X = 1110;
export const ACTION_PAGE_VIEW_SWITCH_W = 130;
export const ACTION_PAGE_PREV_X = 1260;
export const ACTION_PAGE_PREV_W = 100;
export const ACTION_PAGE_NEXT_X = 1540;
export const ACTION_PAGE_NEXT_W = 100;
export const ACTION_PAGE_PAGE_INFO_X = 1450;
export const ACTION_PAGE_RETURN_X = 1760;
export const ACTION_PAGE_RETURN_W = 160;

// 批量编辑页面：组合选择器（左/右按钮 + 下拉框 + 启用开关 + 保存并返回）
export const POSE_COMBO_ENABLED_X = 1535;     // 当前动作启用/停用开关 X
export const POSE_COMBO_ENABLED_W = 150;      // 当前动作启用/停用开关宽
export const POSE_COMBO_LEFT_X = 1265;       // 上一组合按钮 X
export const POSE_COMBO_RIGHT_X = 1700;      // 下一组合按钮 X
export const POSE_COMBO_BTN_W = 60;          // 左右按钮宽
export const POSE_COMBO_NAME_Y = 405;        // 组合名称行 Y
export const POSE_COMBO_DROPDOWN_ID = "ShuangPoseComboDropdown"; // 下拉框 DOM 元素 ID
export const POSE_COMBO_DROPDOWN_X = 1330;   // 下拉框 X（左箭头右侧）
export const POSE_COMBO_DROPDOWN_Y = 385;    // 下拉框 Y
export const POSE_COMBO_DROPDOWN_W = 360;    // 下拉框宽（到右箭头左侧）
export const POSE_COMBO_DROPDOWN_H = 40;     // 下拉框高
export const POSE_COMBO_SAVE_X = 1700;       // "保存并返回"按钮 X
export const POSE_COMBO_SAVE_Y = 900;        // "保存并返回"按钮 Y
export const POSE_COMBO_SAVE_W = 150;        // "保存并返回"按钮宽度

// 每页显示的贴图数量
export const TEXTURES_PER_PAGE = 6;

// 最大贴图数量
export const MAX_TEXTURE_COUNT = 18;

// 可见开关按钮 ID 前缀
export const VISIBLE_BTN_PREFIX = "CustomTextureVisibleBtn_";

// 预定义的图层名称
export const LAYER_NAMES = Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => `Layer${i + 1}`);

// 所有物品部位组（覆盖游戏所有 Item 分类）
export const ALL_ITEM_GROUPS = [
    "ItemAddon", "ItemArms", "ItemBoots", "ItemBreast", "ItemButt",
    "ItemDevices", "ItemEars", "ItemFeet", "ItemHands", "ItemHead",
    "ItemHood", "ItemLegs", "ItemMisc", "ItemMouth", "ItemMouth2",
    "ItemMouth3", "ItemNeck", "ItemNeckAccessories", "ItemNeckRestraints",
    "ItemNipples", "ItemNipplesPiercings", "ItemNose", "ItemPelvis",
    "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings",
    "ItemHandheld"
];

// === CharacterRefresh 节流（防止步进按钮长按时高频刷新导致 WebGL Context Lost） ===
// stepper 长按时的最小刷新间隔（ms），5 次/秒
export const TEXTURE_REFRESH_INTERVAL = 200;
// “移动”拖拽时鼠标位置每帧都在变，仍用 200ms（5 次/秒）会让预览明显跟不上手，产生“卡卡的”的感觉；
// 拖拽只是单一数值的连续变化（不像长按 stepper 会越按越快），可以放宽到更高频率而不会失控，
// 这里用更短的间隔（约 20 次/秒）换取更跟手的拖拽手感，同时仍能避免每帧都刷新导致的性能问题
export const TEXTURE_DRAG_REFRESH_INTERVAL = 50;

// === 固定资源 CDN ===
// 镜像清单在 @lib/mirrors.js 统一维护（cdnFallback.js / textureReadiness.js /
// settingsStorage.js 都从那里取值）。
// - BADGE_IMAGE_URL / UNTRUSTED_DOMAIN_IMAGE_URL：必须命中 MIRRORS 的来源，
//   因为它们会经过 resolveTextureImageUrl（渲染管线）享有多源回退。
// - BADGE_ICON_URL：设置页/玩家标签/道具预览的一次性图标，直接使用当前入口源，
//   避免主源挂掉时裂图；main.js 能从该源加载，说明该源的静态资源可用。
export const BADGE_IMAGE_URL = `${MIRRORS[0].origin}/SCA_logo.png`;
export const UNTRUSTED_DOMAIN_IMAGE_URL = `${MIRRORS[0].origin}/SCA_untrusted_domain.png`;
export const BADGE_ICON_URL = `${ASSET_BASES[0]}/SCA_logo.png`;
/** 用户反馈与交流（Discord 邀请，永久链接） */
export const SUPPORT_DISCORD_URL = "https://discord.gg/vdhWjMpm8C";
/** 开发成员名单（设置页展示，按显示顺序） */
export const DEV_MEMBERS = ["叶霜", "Likulisu"];

/**
 * 隐藏分类配置
 * 每个分类包含: key(属性名), label(显示名称), groups(组名数组)
 */
export const HIDE_CATEGORIES = [
    {
        key: "HideEmoticon",
        label: messages.CN["constants.emoticon"],
        labelEn: messages.EN["constants.emoticon"],
        groups: HIDE_GROUPS.emoticon
    },
    {
        key: "HideCosplay",
        label: messages.CN["constants.cosplay"],
        labelEn: messages.EN["constants.cosplay"],
        groups: HIDE_GROUPS.cosplay
    },
    {
        key: "HideFacial",
        label: messages.CN["constants.face"],
        labelEn: messages.EN["constants.face"],
        groups: HIDE_GROUPS.facial
    },
    {
        key: "HideHead",
        label: messages.CN["constants.head"],
        labelEn: messages.EN["constants.head"],
        groups: HIDE_GROUPS.head
    },
    {
        key: "HideBodyUpper",
        label: messages.CN["constants.body_upper"],
        labelEn: messages.EN["constants.body_upper"],
        groups: HIDE_GROUPS.bodyUpper
    },
    {
        key: "HideBodyLower",
        label: messages.CN["constants.body_lower"],
        labelEn: messages.EN["constants.body_lower"],
        groups: HIDE_GROUPS.bodyLower
    },
    {
        key: "HideClothing",
        label: messages.CN["constants.clothing"],
        labelEn: messages.EN["constants.clothing"],
        groups: HIDE_GROUPS.clothing
    },
    {
        key: "HideItems",
        label: messages.CN["constants.restraints"],
        labelEn: messages.EN["constants.restraints"],
        groups: HIDE_GROUPS.restraints
    }
];

// 所有可隐藏的组名（用于 AllowHide）
export { ALL_HIDEABLE_GROUPS } from "../lib/hideGroups.mjs";

// 数值字段标识符（X偏移/Y偏移/缩放X/缩放Y/透明度：真实 DOM <input type="number">，可直接输入，
// 旁边配自绘 +/- 步进按钮；同时用于 stepperPress 长按状态追踪的字段 id，
// 也直接作为对应 DOM <input> 的元素 id 使用（见 editPanel.js 的 createEditPanelDomInputs）
export const FIELD_OFFSET_X = "CustomTextureOffsetX";
export const FIELD_OFFSET_Y = "CustomTextureOffsetY";
export const FIELD_SCALE_X = "CustomTextureScaleX";
export const FIELD_SCALE_Y = "CustomTextureScaleY";
export const FIELD_OPACITY = "CustomTextureOpacity";
// BAR 滑桿字段标识符（旋转 0~360 / 图层优先级 -99~99）：与其余数值字段布局一致
// （标签 + [-] + 数值框(DOM input) + [+]），数值框右侧额外追加一条可拖动的 BAR 滑桿（item2）
export const FIELD_ROTATION = "CustomTextureRotation";
export const FIELD_PRIORITY = "CustomTexturePriority";
// 贴图网址输入框（真实 DOM <input type="text">，可直接输入，见 item1）
export const FIELD_URL = "CustomTextureURLInput";
// 蒙版网址输入框（蒙版子页，复用 URL 输入框坐标）
export const FIELD_MASK_URL = "CustomTextureMaskURLInput";
export const FIELD_MASK_OFFSET_X = "CustomTextureMaskOffsetX";
export const FIELD_MASK_OFFSET_Y = "CustomTextureMaskOffsetY";
export const FIELD_MASK_SCALE_X = "CustomTextureMaskScaleX";
export const FIELD_MASK_SCALE_Y = "CustomTextureMaskScaleY";
export const FIELD_MASK_ROTATION = "CustomTextureMaskRotation";
export const FIELD_COLOR_PICKER = "CustomTextureColorPicker";
export const FIELD_COLOR_HEX = "CustomTextureColorHex";

// === 蒙版子页 UI 坐标 ===
export const MASK_BTN_X = 1620;      // 编辑图层页「蒙版」按钮 X（背景移除右侧）
export const MASK_BTN_Y = 560;
export const MASK_BTN_W = 170;
export const MASK_BTN_H = 40;
// 编辑图层页「颜色」与「染色模式」控件：置于图层优先级（y=830..870）正下方，位于姿势栏（x>=1450）左侧
export const COLOR_ROW_Y = 880;
export const COLOR_ROW_LABEL_Y = 900;
export const COLOR_PICKER_X = 1220;
export const COLOR_PICKER_Y = 880;
export const COLOR_PICKER_W = 52;
export const COLOR_PICKER_H = 40;
export const COLOR_HEX_X = 1278;
export const COLOR_HEX_Y = 880;
export const COLOR_HEX_W = 96;
export const COLOR_HEX_H = 40;
export const COLORIZE_SWATCH_BTN_X = 1380;
export const COLORIZE_SWATCH_BTN_Y = 880;
export const COLORIZE_SWATCH_BTN_W = 60;
export const COLORIZE_SWATCH_BTN_H = 40;
export const COLORIZE_MODE_ROW_LABEL_Y = 948;
export const COLORIZE_MODE_BTN_X = 1220;
export const COLORIZE_MODE_BTN_Y = 928;
export const COLORIZE_MODE_BTN_W = 220;
export const COLORIZE_MODE_BTN_H = 40;

// === 外层「道具调色板总览」入口与 DOM 输入框 ===
export const PALETTE_OPEN_BTN = { x: 1775, y: 245, w: 90, h: 90 };
export const PALETTE_PAGE_SIZE = 5;
export const FIELD_PALETTE_ALL_PICKER = "CustomTexturePaletteAllPicker";
export const FIELD_PALETTE_ALL_HEX = "CustomTexturePaletteAllHex";
export const FIELD_PALETTE_ROW_PICKER_PREFIX = "CustomTexturePaletteRowPicker_";
export const FIELD_PALETTE_ROW_HEX_PREFIX = "CustomTexturePaletteRowHex_";
// 编辑图层页「剧本事件」入口按钮（位于「绑紧/解松」正下方，与下方图层编辑区分离）
export const PLAYSCRIPT_BTN_X = 1050;
export const PLAYSCRIPT_BTN_Y = 295;
export const PLAYSCRIPT_BTN_W = 300;
export const PLAYSCRIPT_BTN_H = 50;
export const MASK_SHAPE_Y = 398;
export const MASK_SHAPE_START_X = 1100;
export const MASK_SHAPE_BTN_W = 126;
export const MASK_SHAPE_BTN_H = 36;
export const MASK_SHAPE_GAP = 8;
/** 身体部位多选页：4 列分层布局（上半身/下半身 + 左右拆分），按当前角色原图坐标自动对齐 */
export const MASK_PARTS_BTN_X = 1760;
export const MASK_PARTS_BTN_Y = 445;
export const MASK_PARTS_BTN_W = 170;
export const MASK_PARTS_BTN_H = 40;
export const MASK_PART_GRID_X = 1090;
export const MASK_PART_GRID_Y = 450;
export const MASK_PART_BTN_W = 186;
export const MASK_PART_BTN_H = 32;
export const MASK_PART_GRID_COLS = 4;
export const MASK_PART_GRID_GAP_X = 10;
export const MASK_PART_GRID_GAP_Y = 8;
export const MASK_PARTS_HINT_Y = 746;
export const MASK_PARTS_HINT2_Y = 784;
export const MASK_PARTS_STATUS_Y = 708;
export const MASK_PARTS_BACK_X = 1360;
export const MASK_PARTS_BACK_Y = 824;
export const MASK_PARTS_BACK_W = 280;
export const MASK_PARTS_BACK_H = 40;
export const MASK_URL_BOX_X = 1200;
export const MASK_URL_BOX_Y = 445;
export const MASK_URL_BOX_W = 280;
export const MASK_URL_BOX_H = 40;
export const MASK_TRUST_X = 1490;
export const MASK_TRUST_Y = 445;
export const MASK_TRUST_W = 100;
export const MASK_TRUST_H = 40;
export const MASK_CUSTOM_BTN_X = 1600;
export const MASK_CUSTOM_BTN_Y = 445;
export const MASK_CUSTOM_BTN_W = 150;
export const MASK_CUSTOM_BTN_H = 40;
export const MASK_MODE_KEEP_X = 1220; // 「只保留蒙版内」按钮 X
export const MASK_MODE_CUT_X = 1455;  // 「挖掉蒙版内」按钮 X
export const MASK_MODE_Y = 498;
export const MASK_MODE_W = 220;
export const MASK_MODE_H = 40;
export const MASK_FOLLOW_X = 1690;    // 「跟随贴图」开关
export const MASK_FOLLOW_Y = 498;
export const MASK_FOLLOW_W = 190;
export const MASK_FOLLOW_H = 40;
export const MASK_STATUS_Y = 782;     // 蒙版状态行 Y
export const MASK_HINT_START_Y = 822; // 提示起始 Y（与状态行、底部按钮保持 36px 字体行距）
export const MASK_HINT_STEP = 38;
export const MASK_LOCK_BTN_X = 1500;
export const MASK_LOCK_BTN_Y = 652;
export const MASK_LOCK_BTN_W = 110;
export const MASK_LOCK_BTN_H = 40;
export const MASK_MIRROR_H_X = 1500;
export const MASK_MIRROR_V_X = 1610;
export const MASK_MIRROR_Y = 724;
export const MASK_MIRROR_W = 100;
export const MASK_MIRROR_H = 40;
export const MASK_TARGET_BTN_X = 1450; // 多来源时切换下方变换字段调整哪个来源
export const MASK_TARGET_BTN_Y = 540;
export const MASK_TARGET_BTN_W = 360;
export const MASK_TARGET_BTN_H = 40;
export const MASK_CLEAR_X = 1100;     // 「清除蒙版」按钮
export const MASK_CLEAR_Y = 850;
export const MASK_BACK_X = 1280;      // 「返回编辑面板」按钮
export const MASK_BACK_Y = 850;
export const MASK_ACTION_W = 160;
export const MASK_ACTION_H = 36;

// 蒙版独立变换字段（步进按钮 + DOM 数值框，与普通贴图字段同样可输入）
export const MASK_STEPPER_FIELDS = [
    { id: FIELD_MASK_OFFSET_X, y: 540, labelCn: messages.CN["constants.x_offset"],  labelEn: messages.EN["constants.x_offset"],  labelY: 560, prop: "MaskOffsetX", def: 0,  min: -10000, max: 10000, maskField: true },
    { id: FIELD_MASK_OFFSET_Y, y: 586, labelCn: messages.CN["constants.y_offset"],  labelEn: messages.EN["constants.y_offset"],  labelY: 606, prop: "MaskOffsetY", def: 0,  min: -10000, max: 10000, maskField: true },
    { id: FIELD_MASK_SCALE_X,  y: 632, labelCn: messages.CN["constants.scale_x"],   labelEn: messages.EN["constants.scale_x"],   labelY: 652, prop: "MaskScaleX",  def: 100, min: 0, max: 2000, maskField: true },
    { id: FIELD_MASK_SCALE_Y,  y: 678, labelCn: messages.CN["constants.scale_y"],   labelEn: messages.EN["constants.scale_y"],   labelY: 698, prop: "MaskScaleY",  def: 100, min: 0, max: 2000, maskField: true },
    { id: FIELD_MASK_ROTATION, y: 724, labelCn: messages.CN["constants.rotation"],  labelEn: messages.EN["constants.rotation"],  labelY: 744, prop: "MaskRotation", def: 0,  min: -360, max: 360, maskField: true }
];

// === 步进按钮（+/-）配置 ===
// 在每个数值框两侧放置加减按钮，支持长按加速；数值框本体为 canvas 绘制，点击弹出 prompt() 直接输入精确值
export const STEPPER_BTN_W = 40;
export const STEPPER_BTN_H = 40;
export const STEPPER_MINUS_X = 1220;   // 减号按钮 X 坐标
export const STEPPER_PLUS_X = 1380;    // 加号按钮 X 坐标
export const STEPPER_INPUT_X = 1265;   // 数值框 X 坐标（位于两按钮之间）
export const STEPPER_INPUT_W = 110;    // 数值框宽度
export const STEPPER_INPUT_H = 40;     // 数值框高度

// 数值字段配置（X偏移/Y偏移/缩放X/缩放Y/透明度）：真实 DOM <input type="number">，可直接输入（item1）
// 注意：以下坐标均为手动写死（非动态排列）。"镜射"整行位于 Y偏移与缩放X之间；
// 缩放X/缩放Y 两行之后依次是 旋转(BAR)/透明度/图层优先级(BAR)
export const STEPPER_FIELDS = [
    { id: FIELD_OFFSET_X, y: 485, labelCn: messages.CN["constants.x_offset"],   labelEn: messages.EN["constants.x_offset"],   labelY: 505, prop: "OffsetX", def: 1,   min: null, max: null },
    { id: FIELD_OFFSET_Y, y: 535, labelCn: messages.CN["constants.y_offset"],   labelEn: messages.EN["constants.y_offset"],   labelY: 555, prop: "OffsetY", def: 1,   min: null, max: null },
    { id: FIELD_SCALE_X,  y: 635, labelCn: messages.CN["constants.scale_x"],  labelEn: messages.EN["constants.scale_x"],  labelY: 655, prop: "ScaleX",  def: 100, min: null, max: null },
    { id: FIELD_SCALE_Y,  y: 680, labelCn: messages.CN["constants.scale_y"],  labelEn: messages.EN["constants.scale_y"],  labelY: 700, prop: "ScaleY",  def: 100, min: null, max: null }
];

// BAR 滑桿字段配置（旋转 / 图层优先级 / 透明度，item2）：与 STEPPER_FIELDS 共用同一套
// [-] / 数值框(DOM input) / [+] 横向布局（复用 STEPPER_MINUS_X/STEPPER_INPUT_X/STEPPER_PLUS_X），
// 保持与 X偏移/Y偏移/缩放 等字段完全一致的外观；数值框右侧额外追加一条可拖动的 BAR 滑桿
// （方形手柄，轨道可点击跳转/拖动手柄两种方式调值，与旁边的数值框相互同步）
export const BAR_FIELDS = [
    { id: FIELD_ROTATION, y: 730, labelCn: messages.CN["constants.rotation"],     labelEn: messages.EN["constants.rotation"],      labelY: 750, prop: "Rotation", def: 0,   min: -360, max: 360, bar: true },
    { id: FIELD_OPACITY,  y: 780, labelCn: messages.CN["constants.opacity"], labelEn: messages.EN["constants.opacity"],     labelY: 800, prop: "Opacity",   def: 100, min: 0,   max: 100, bar: true },
    { id: FIELD_PRIORITY, y: 830, labelCn: messages.CN["constants.layer_priority"], labelEn: messages.EN["constants.layer_priority"], labelY: 850, prop: null,       def: 50,  min: -99, max: 99,  bar: true }
];

// BAR 轨道 + 方形手柄的绘制参数：紧跟在 [+] 步进按钮（STEPPER_PLUS_X 结束于 1420）之后，
// 留出与其余控件一致的间距
export const BAR_TRACK_X = 1445;      // 轨道起始 X 坐标（STEPPER_PLUS_X(1380) + STEPPER_BTN_W(40) + 25 间距）
export const BAR_TRACK_W = 220;       // 轨道宽度（1445~1665，未超出面板可用宽度）
export const BAR_TRACK_H = 8;         // 轨道厚度
export const BAR_HANDLE_SIZE = 35;    // 方形手柄边长

// === "移动"拖拽模式按钮：点击后可在角色预览区域用鼠标/触摸自由拖动图片位置 ===
export const MOVE_BTN_X = 1435;
export const MOVE_BTN_Y = 510;
export const MOVE_BTN_W = 100;
export const MOVE_BTN_H = 40;

// Original scale-drag control, followed by the aspect lock with a 20px gap.
export const SCALE_DRAG_BTN_X = MOVE_BTN_X;
export const SCALE_DRAG_BTN_Y = 660;
export const SCALE_DRAG_BTN_W = 100;
export const SCALE_DRAG_BTN_H = 40;
export const SCALE_DRAG_SENSITIVITY = 0.5;
export const ASPECT_LOCK_BTN_X = SCALE_DRAG_BTN_X + SCALE_DRAG_BTN_W + 20;
export const ASPECT_LOCK_BTN_Y = SCALE_DRAG_BTN_Y;
export const ASPECT_LOCK_BTN_W = 100;
export const ASPECT_LOCK_BTN_H = 40;

// === 镜射（水平/垂直）：现移至"Y偏移"与"缩放%"两行之间 ===
export const MIRROR_ROW_Y = 585;          // 镜射行 Y 坐标（Y偏移 535 与 缩放% 635 的正中间）
export const MIRROR_ROW_LABEL_Y = 605;    // 镜射行文字标签 Y 坐标
export const MIRROR_H_BTN_X = 1220;       // 水平镜射按钮 X 坐标（复用步进按钮左侧列位置）
export const MIRROR_V_BTN_X = 1330;       // 垂直镜射按钮 X 坐标
export const MIRROR_BTN_W = 90;
export const MIRROR_BTN_H = 40;

// 长按步进状态跟踪（可变对象，在各模块间共享同一引用）
export const stepperPress = {
    fieldId: null,     // 当前按住的字段 ID
    direction: 0,      // -1（减）或 +1（加）
    startTime: 0,      // 按下开始时间戳（ms）
    lastUpdate: 0      // 上次值变更时间戳（ms）
};

// 贴图网址输入框位置（真实 DOM <input type="text">，可直接输入网址，item1）
export const URL_BOX_X = 1220;
export const URL_BOX_Y = 435;
export const URL_BOX_W = 490;
export const URL_BOX_H = 40;

// BAR 滑桿的拖动状态跟踪（可变对象，在各模块间共享同一引用）
export const barDrag = {
    fieldId: null   // 当前正在拖动的 BAR 字段 id，未拖动时为 null
};

export const LOGIN_BADGE_TEXTURE = {
    TextureURL: BADGE_IMAGE_URL,
    OffsetX: 153,
    OffsetY: -200,
    ScaleX: 50,
    ScaleY: 50,
    Rotation: 0,
    Opacity: 100,
    Visible: true
};

export const LOGIN_BADGE_ASSET_NAME = "自定义贴图";
export const LOGIN_BADGE_GROUP = "ItemTorso";

// 道具字符串资源
export const assetStrings = {
    CN: { SelectBase: messages.CN["listView.texture_manager"] },
    EN: { SelectBase: messages.EN["listView.texture_manager"] }
};
