import { updateTransformOverlay, hideTransformOverlay } from "./freeTransform.js";
import { t, L } from "../i18n/index.js";
/**
 * 自定义贴图道具 - 编辑面板逻辑
 * 包含步进按钮、数值输入框（真实 DOM <input>，可直接输入，item1）、BAR 滑桿（可拖动，item2/3）、
 * 镜射、移动/缩放拖拽、编辑面板绘制与点击处理
 */

import {
    LAYER_NAMES, TEXTURES_PER_PAGE, MAX_TEXTURE_COUNT,
    STEPPER_FIELDS, STEPPER_MINUS_X, STEPPER_PLUS_X, STEPPER_BTN_W, STEPPER_BTN_H,
    STEPPER_INPUT_X, STEPPER_INPUT_W, STEPPER_INPUT_H,
    BAR_FIELDS, BAR_TRACK_X, BAR_TRACK_W, BAR_TRACK_H, BAR_HANDLE_SIZE,
    barDrag,
    MIRROR_ROW_Y, MIRROR_ROW_LABEL_Y, MIRROR_H_BTN_X, MIRROR_V_BTN_X, MIRROR_BTN_W, MIRROR_BTN_H,
    MOVE_BTN_X, MOVE_BTN_Y, MOVE_BTN_W, MOVE_BTN_H,
    SCALE_DRAG_BTN_X, SCALE_DRAG_BTN_Y, SCALE_DRAG_BTN_W, SCALE_DRAG_BTN_H, SCALE_DRAG_SENSITIVITY,
    ASPECT_LOCK_BTN_X, ASPECT_LOCK_BTN_Y, ASPECT_LOCK_BTN_W, ASPECT_LOCK_BTN_H,
    URL_BOX_X, URL_BOX_Y, URL_BOX_W, URL_BOX_H, FIELD_URL, FIELD_MASK_URL,
    MASK_URL_BOX_X, MASK_URL_BOX_Y, MASK_URL_BOX_W, MASK_URL_BOX_H, MASK_STEPPER_FIELDS,
    MASK_BTN_X, MASK_BTN_Y, MASK_BTN_W, MASK_BTN_H,
    FIELD_COLOR_PICKER, FIELD_COLOR_HEX,
    COLOR_ROW_LABEL_Y, COLOR_PICKER_X, COLOR_PICKER_Y, COLOR_PICKER_W, COLOR_PICKER_H,
    COLOR_HEX_X, COLOR_HEX_Y, COLOR_HEX_W, COLOR_HEX_H,
    COLORIZE_MODE_ROW_LABEL_Y,
    COLORIZE_MODE_BTN_X, COLORIZE_MODE_BTN_Y, COLORIZE_MODE_BTN_W, COLORIZE_MODE_BTN_H,
    COLORIZE_SWATCH_BTN_X, COLORIZE_SWATCH_BTN_Y, COLORIZE_SWATCH_BTN_W, COLORIZE_SWATCH_BTN_H,
    PLAYSCRIPT_BTN_X, PLAYSCRIPT_BTN_Y, PLAYSCRIPT_BTN_W, PLAYSCRIPT_BTN_H,
    TEXTURE_REFRESH_INTERVAL, TEXTURE_DRAG_REFRESH_INTERVAL,
    stepperPress,
    POSE_LABELS, getPoseKey, POSE_BAR_Y, POSE_TOGGLE_H, POSE_BUTTON_Y,
    POSE_EDIT_TOGGLE_X, POSE_EDIT_TOGGLE_W, POSE_ACTIVE_TOGGLE_X, POSE_ACTIVE_TOGGLE_W,
    POSE_SWITCH_X, POSE_SWITCH_W,
    POSE_COMBO_LEFT_X, POSE_COMBO_RIGHT_X, POSE_COMBO_BTN_W, POSE_COMBO_NAME_Y,
    POSE_COMBO_DROPDOWN_ID, POSE_COMBO_DROPDOWN_X, POSE_COMBO_DROPDOWN_Y, POSE_COMBO_DROPDOWN_W, POSE_COMBO_DROPDOWN_H,
    POSE_COMBO_ENABLED_X, POSE_COMBO_ENABLED_W,
    POSE_COMBO_SAVE_X, POSE_COMBO_SAVE_Y, POSE_COMBO_SAVE_W,
    POSE_CATEGORIES, trimTrailingNulls,
    POSE_PAGE_BTN_W, POSE_PAGE_BTN_H, POSE_PAGE_BTN_GAP, POSE_PAGE_START_X,
    POSE_PAGE_COLS, POSE_PAGE_START_Y, POSE_PAGE_ROW_STEP, POSE_PAGE_CATEGORY_GAP,
    POSE_PAGE_LABEL_X, POSE_PAGE_LABEL_Y_OFFSET, POSE_PAGE_BOTTOM_Y,
    POSE_SPECIAL_BTN_X, POSE_SPECIAL_BTN_W, POSE_CONFIRM_BTN_X, POSE_CONFIRM_BTN_W,
    POSE_EXPR_SWITCH_X, POSE_EXPR_SWITCH_W,
    ACTION_PAGE_EXPR_TAB_X, ACTION_PAGE_EXPR_TAB_W, ACTION_PAGE_EXPR_TAB_H,
    ACTION_PAGE_EXPR_TAB_START_Y, ACTION_PAGE_EXPR_TAB_GAP,
    ACTION_PAGE_GRID_X, ACTION_PAGE_GRID_Y, ACTION_PAGE_BTN_W, ACTION_PAGE_BTN_H,
    ACTION_PAGE_COLS, ACTION_PAGE_ROWS, ACTION_PAGE_COL_GAP, ACTION_PAGE_ROW_STEP,
    ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_EDIT_X, ACTION_PAGE_EDIT_W,
    ACTION_PAGE_VIEW_SWITCH_X, ACTION_PAGE_VIEW_SWITCH_W,
    ACTION_PAGE_PREV_X, ACTION_PAGE_PREV_W, ACTION_PAGE_NEXT_X, ACTION_PAGE_NEXT_W,
    ACTION_PAGE_PAGE_INFO_X, ACTION_PAGE_RETURN_X, ACTION_PAGE_RETURN_W
} from "./constants.js";
import {
    BLINK_ACTION_KEY, makeExpressionActionKey, composeActionKey, parseActionKey, compareExpressionGroups,
    EYE_EXPRESSION_GROUP, EYE_EXPRESSION_GROUP_ALIASES, isEyeExpressionGroup, normalizeExpressionGroup
} from "./actionKeys.js";
import { state, resetDragState, resetActionState, showStatus } from "./state.js";
import { syncItemToServer } from "./serverSync.js";
import { getCorsImage, Logger, hideNumberInputSpinner } from "@lib/utils.js";
import { expressionValueLabel } from "../lib/expressionLabels.js";
import { BLINK_ACTION_ICON, expressionIconPath, poseIconPath } from "../lib/actionIcons.js";
import { drawIconLabelButton } from "./iconLabelButton.js";
import { drawHoverTooltip } from "./hoverTooltip.js";
import { getAnimatedImage } from "@lib/gifPlayer.js";
import { resolveTextureImageUrl } from "./textureReadiness.js";
import { isUrlAllowed, isDomainInWhitelist, extractDomain } from "./settings.js";
import { getLiveTextureItem } from "./textureFocus.js";
import { drawMaskEditPage, handleMaskEditClick, isMaskConfigured, leaveMaskEditPage } from "./maskPanel.js";
import {
    drawLayerPlayScriptEventsPage, handleLayerPlayScriptEventsClick,
    layerPlayScriptEventCount, layerPlayScriptTooltip, leaveLayerPlayScriptEventsPage
} from "./playScriptEventPanel.js";
import { sanitizePlayScriptEvents } from "./textureValidation.js";
import { compactActionSettings } from "../lib/actionCompaction.mjs";
import {
    setMaskSources, getMaskTransformFields, setMaskSourceTransform,
    prepareMaskTransformEdit, getSelectedMaskSource, ensureMaskSourceTransformEntry
} from "./maskTransform.js";
import {
    normalizeMaskParts, normalizeMaskPoints, normalizeMaskShape, normalizeMaskShapeSize,
    normalizeMaskSources, normalizeMaskSourceTransforms, resolveMaskParts,
    resolveMaskSources, legacyMaskShapeForSources, defaultMaskSourceTransform,
    MASK_SOURCE_IMAGE, MASK_SOURCE_CUSTOM
} from "../lib/textureMask.mjs";
import {
    COLORIZE_PREVIEW_THROTTLE_MS, COLORIZE_PREVIEW_FINAL_DELAY_MS,
    parseHexColor, normalizeColorizeMode, nextColorizeMode, resolveLayerHexColor
} from "@lib/textureColorize.mjs";

/**
 * 获取当前编辑目标对象（全局配置或姿势独立配置）
 * 这是动作感知编辑的核心抽象：根据 state.actionEditing 决定读写哪个对象
 * - actionEditing 非 null 且对应 ActionSettings 存在：返回该动作的独立配置对象
 * - 否则：返回 tempTextureData（全局配置）
 * @returns {object|null}
 */
export function getEditTarget() {
    if (state.actionEditing && state.tempTextureData?.ActionSettings?.[state.actionEditing]) {
        return state.tempTextureData.ActionSettings[state.actionEditing];
    }
    return state.tempTextureData;
}

/** 当前正在编辑的动作配置条目（未编辑动作时为 null） */
function getActionEditTarget() {
    if (!state.actionEditing) return null;
    return state.tempTextureData?.ActionSettings?.[state.actionEditing] || null;
}

/**
 * 切换姿势编辑目标后调用：数值框/BAR 滑桿本身是 canvas 绘制，每帧都直接从 getEditTarget()
 * 读取当前值，不需要额外同步任何 DOM 显示值；这里只需要标记为已变更以触发一次预览刷新
 */
export function refreshEditInputs() {
    if (!getEditTarget()) return;
    state._fieldsDirty = true;
}

/**
 * 从全局配置继承所有字段，生成动作独立配置的初始对象
 * @returns {object}
 */
function inheritGlobalFields(enabled = false) {
    const g = state.tempTextureData;
    const maskSources = resolveMaskSources(g);
    const storedMaskParts = normalizeMaskParts(g?.MaskParts);
    const maskParts = storedMaskParts.length ? storedMaskParts : resolveMaskParts(g);
    // 只复制全局已有的独立变换表；未设置的来源在解析时回退旧字段（缺省字段继承全局）
    const sourceTransforms = normalizeMaskSourceTransforms(g?.MaskSourceTransforms);
    return {
        enabled,
        TextureURL: g?.TextureURL || "",
        OffsetX: g?.OffsetX ?? 1,
        OffsetY: g?.OffsetY ?? 1,
        ScaleX: g?.ScaleX ?? 100,
        ScaleY: g?.ScaleY ?? 100,
        ScaleLocked: g?.ScaleLocked !== false,
        Rotation: g?.Rotation ?? 0,
        Opacity: g?.Opacity ?? 100,
        MirrorH: g?.MirrorH === true,
        MirrorV: g?.MirrorV === true,
        RemoveBackground: g?.RemoveBackground === true,
        ColorizeMode: normalizeColorizeMode(g?.ColorizeMode),
        MaskURL: g?.MaskURL || "",
        MaskMode: g?.MaskMode === "cut" ? "cut" : "keep",
        MaskSources: maskSources,
        MaskSourceTransforms: sourceTransforms,
        MaskParts: maskParts,
        MaskShape: legacyMaskShapeForSources(maskSources, maskParts),
        MaskPoints: normalizeMaskPoints(g?.MaskPoints).map(point => [point[0], point[1]]),
        MaskShapeWidth: Number.isFinite(Number(g?.MaskShapeWidth)) ? Number(g.MaskShapeWidth) : 0,
        MaskShapeHeight: Number.isFinite(Number(g?.MaskShapeHeight)) ? Number(g.MaskShapeHeight) : 0,
        MaskFollowTexture: g?.MaskFollowTexture !== false,
        MaskOffsetX: Number.isFinite(Number(g?.MaskOffsetX)) ? Number(g.MaskOffsetX) : 0,
        MaskOffsetY: Number.isFinite(Number(g?.MaskOffsetY)) ? Number(g.MaskOffsetY) : 0,
        MaskScaleX: Number.isFinite(Number(g?.MaskScaleX)) ? Number(g.MaskScaleX) : 100,
        MaskScaleY: Number.isFinite(Number(g?.MaskScaleY)) ? Number(g.MaskScaleY) : 100,
        MaskScaleLocked: g?.MaskScaleLocked !== false,
        MaskRotation: Number.isFinite(Number(g?.MaskRotation)) ? Number(g.MaskRotation) : 0,
        MaskMirrorH: g?.MaskMirrorH === true,
        MaskMirrorV: g?.MaskMirrorV === true,
        LayerPriority: Number.isFinite(state.tempPriority) ? state.tempPriority : 50
    };
}

/**
 * 清除预览姿势（恢复角色实际姿势）
 */
function clearPreviewPose() {
    const C = CharacterGetCurrent();
    if (!C) return;
    state.previewPoseMapping = null;
    CharacterLoadCanvas(C);
}

/**
 * 根据视角模式和生效状态派生 actionEditing（当前姿势的纯姿势动作键）
 * - 全局视角：actionEditing 始终为 null
 * - 当前姿势视角 + 生效=独特：actionEditing = poseKey
 * - 当前姿势视角 + 生效=全局：actionEditing = null
 * @param {string} poseKey - 当前姿势键名
 */
function deriveActionEditing(poseKey) {
    if (!state.poseViewMode) {
        state.actionEditing = null;
        return;
    }
    const ps = poseKey ? state.tempTextureData?.ActionSettings?.[poseKey] : null;
    state.actionEditing = (ps && ps.enabled === true) ? poseKey : null;
}

/**
 * 切换到另一个姿势的编辑视图
 * - 全局视角：actionEditing 始终 null
 * - 当前姿势视角：根据新姿势的 enabled 状态决定 actionEditing
 * @param {string|null} newPoseKey - 新姿势键名
 */
export function switchPose(newPoseKey) {
    if (!newPoseKey) {
        state.actionEditing = null;
        refreshEditInputs();
        return;
    }

    // 当前姿势视角：需要设置预览姿势
    if (state.poseViewMode) {
        // 获取姿势名用于预览（取上身或下身姿势名）
        const parts = newPoseKey.split("+");
        const poseName = parts[0] || newPoseKey;
        setPreviewPose(poseName);
    }

    deriveActionEditing(newPoseKey);
    refreshEditInputs();
}

/**
 * 绘制姿势信息栏：视角开关 + 生效开关 + 批量配置按钮
 * 位于编辑面板底部（POSE_BAR_Y）：
 * - "视角"开关：全局视角(白)=角色不换姿势,编辑全局 / 当前视角(绿)=角色切到当前姿势预览,按生效状态编辑
 * - "生效"开关：全局(白)=当前姿势使用全局配置 / 独特(绿)=使用独立配置
 * - "批量配置"按钮：进入姿势选择页面
 */
export function drawPoseBar() {
    const C = CharacterGetCurrent();
    const poseKey = getPoseKey(C?.DrawPose);
    if (poseKey) {
        // 小字标签"视角"（开关1上方）
        DrawText(t("editPanel.view"), POSE_EDIT_TOGGLE_X + POSE_EDIT_TOGGLE_W / 2, POSE_BAR_Y - 28, "White", "Black");

        // 开关1：全局视角 / 当前视角
        DrawButton(POSE_EDIT_TOGGLE_X, POSE_BUTTON_Y,
            POSE_EDIT_TOGGLE_W, POSE_TOGGLE_H,
            state.poseViewMode ? t("editPanel.pose_view") : t("editPanel.global_view"),
            state.poseViewMode ? "#4CAF50" : "White", null,
            t("editPanel.switch_view_global_or_current_pose"), false);

        // 小字标签"生效"（开关2上方）+ 开关2：始终显示
        DrawText(t("editPanel.active"), POSE_ACTIVE_TOGGLE_X + POSE_ACTIVE_TOGGLE_W / 2, POSE_BAR_Y - 28, "White", "Black");

        const ps = state.tempTextureData?.ActionSettings?.[poseKey];
        const isActive = ps?.enabled === true;
        DrawButton(POSE_ACTIVE_TOGGLE_X, POSE_BUTTON_Y,
            POSE_ACTIVE_TOGGLE_W, POSE_TOGGLE_H,
            isActive ? t("editPanel.unique") : t("editPanel.global"),
            isActive ? "#4CAF50" : "White", null,
            t("editPanel.switch_config_source_for_current_pose"), false);
    }

    // "批量配置"按钮：打开动作（姿势 / 表情 / 眨眼）选择页面
    DrawButton(POSE_SWITCH_X, POSE_BUTTON_Y,
        POSE_SWITCH_W, POSE_TOGGLE_H,
        t("editPanel.batch"), "White", null,
        t("editPanel.open_pose_selection_page_for_batch_configuration"), false);
}

/**
 * 处理姿势信息栏的点击：视角开关 + 生效开关 + 批量配置按钮
 * @returns {boolean} 是否命中并处理了某个按钮
 */
export function handlePoseBarClick() {
    const C = CharacterGetCurrent();
    const poseKey = getPoseKey(C?.DrawPose);

    // "批量配置"按钮：进入动作选择页面
    if (MouseIn(POSE_SWITCH_X, POSE_BUTTON_Y,
            POSE_SWITCH_W, POSE_TOGGLE_H)) {
        state.maskEditing = false;
        state.maskPartSelecting = false;
        openActionSwitchPage();
        return true;
    }

    if (poseKey) {
        // "视角"开关
        if (MouseIn(POSE_EDIT_TOGGLE_X, POSE_BUTTON_Y,
                POSE_EDIT_TOGGLE_W, POSE_TOGGLE_H)) {
            state.poseViewMode = !state.poseViewMode;
            if (state.poseViewMode) {
                // 切到当前姿势视角：设置预览姿势
                const parts = poseKey.split("+");
                setPreviewPose(parts[0] || poseKey);
                deriveActionEditing(poseKey);
            } else {
                // 切到全局视角：清除预览，actionEditing = null
                clearPreviewPose();
                state.actionEditing = null;
            }
            refreshEditInputs();
            return true;
        }

        // "生效"开关：始终可点击
        if (MouseIn(POSE_ACTIVE_TOGGLE_X, POSE_BUTTON_Y,
                POSE_ACTIVE_TOGGLE_W, POSE_TOGGLE_H)) {
            if (!state.tempTextureData) return true;
            if (!state.tempTextureData.ActionSettings) {
                state.tempTextureData.ActionSettings = {};
            }
            let ps = state.tempTextureData.ActionSettings[poseKey];
            if (!ps) {
                // 不存在则创建（从全局继承），直接设为 enabled=true
                ps = inheritGlobalFields(true);
                state.tempTextureData.ActionSettings[poseKey] = ps;
            } else {
                ps.enabled = !(ps.enabled === true);
            }
            // 如果视角模式为当前姿势视角，需要更新 actionEditing
            if (state.poseViewMode) {
                deriveActionEditing(poseKey);
            }
            state._fieldsDirty = true;
            return true;
        }
    }
    return false;
}

// === 动作选择页（姿势 / 表情 / 眨眼统一多选 + 批量联动）===

const EXPRESSION_GROUP_LABEL_KEYS = {
    Eyebrows: "editPanel.exp_group_eyebrows",
    Eyes: "editPanel.exp_group_eyes",
    Eyes2: "editPanel.exp_group_eyes",
    "左眼_Luzi": "editPanel.exp_group_eyes",
    "右眼_Luzi": "editPanel.exp_group_eyes",
    Mouth: "editPanel.exp_group_mouth",
    Blush: "editPanel.exp_group_blush",
    Fluids: "editPanel.exp_group_fluids",
    Emoticon: "editPanel.exp_group_emoticon",
    Pussy: "editPanel.exp_group_pussy"
};

/** 固定主分类：眼部表情合并 BC 眼睛与 Luzi 左右眼覆盖组，眨眼也放在这一页 */
const STANDARD_EXPRESSION_CATEGORIES = [
    { id: "eyes", groupNames: EYE_EXPRESSION_GROUP_ALIASES, canonicalGroup: EYE_EXPRESSION_GROUP, includeBlink: true, labelKey: "editPanel.exp_group_eyes" },
    { id: "eyebrows", groupNames: ["Eyebrows"], canonicalGroup: "Eyebrows", labelKey: "editPanel.exp_group_eyebrows" },
    { id: "mouth", groupNames: ["Mouth"], canonicalGroup: "Mouth", labelKey: "editPanel.exp_group_mouth" },
    { id: "blush", groupNames: ["Blush"], canonicalGroup: "Blush", labelKey: "editPanel.exp_group_blush" },
    { id: "emoticon", groupNames: ["Emoticon"], canonicalGroup: "Emoticon", labelKey: "editPanel.exp_group_emoticon" }
];

/** 不纳入动作选择页的表情组（已有旧配置仍保留在 ActionSettings 中并参与匹配） */
const HIDDEN_EXPRESSION_GROUPS = new Set(["Fluids", "Pussy"]);

function expressionGroupLabel(groupName) {
    const normalized = normalizeExpressionGroup(groupName);
    const key = EXPRESSION_GROUP_LABEL_KEYS[normalized] || EXPRESSION_GROUP_LABEL_KEYS[groupName];
    return key ? t(key) : groupName;
}

function poseLabelForUI(poseKey) {
    return String(poseKey || "").split("+").map(name => {
        const label = POSE_LABELS[name];
        return label ? L(label.cn, label.en) : name;
    }).join(" + ");
}

/** 动作键展示名：姿势 + 表情 + 眨眼条件用 " · " 连接 */
function actionKeyLabel(key) {
    const parsed = parseActionKey(key);
    if (!parsed) return String(key);
    return parsed.atoms.map(atom => {
        if (atom.type === "pose") return poseLabelForUI(atom.value);
        if (atom.type === "expression") return `${expressionGroupLabel(atom.group)} = ${expressionValueLabel(atom.value)}`;
        return t("editPanel.state_blink");
    }).join(" · ");
}

/** 动态读取游戏当前的表情组与允许值（含模组自定义组，不硬编码表情表） */
function getExpressionGroups() {
    const map = new Map();
    const addGroup = group => {
        const name = group?.Name;
        const allowed = Array.isArray(group?.AllowExpression)
            ? group.AllowExpression.filter(value => typeof value === "string" && value.length > 0)
            : [];
        if (!name || !allowed.length) return;
        if (!map.has(name)) map.set(name, [...new Set(allowed)]);
    };
    if (typeof AssetGroup !== "undefined" && Array.isArray(AssetGroup)) {
        for (const group of AssetGroup) addGroup(group);
    }
    if (map.size === 0 && typeof Player !== "undefined" && Array.isArray(Player?.Appearance)) {
        for (const item of Player.Appearance) addGroup(item?.Asset?.Group);
    }
    return [...map.entries()]
        .sort(([a], [b]) => compareExpressionGroups(a, b))
        .map(([name, values]) => ({ name, label: expressionGroupLabel(name), values }));
}

/** 姿势页沿用原「切换姿势」布局：手部 / 腿部 / 全身三组分区显示 */
function getPosePageLayout() {
    let rowY = POSE_PAGE_START_Y;
    const groups = [];
    const buttons = [];
    for (const [catKey, cat] of Object.entries(POSE_CATEGORIES)) {
        const firstRowY = rowY;
        groups.push({ catKey, cat, firstRowY });
        for (let i = 0; i < cat.poses.length; i++) {
            const poseName = cat.poses[i];
            buttons.push({
                poseName,
                x: POSE_PAGE_START_X + (i % POSE_PAGE_COLS) * (POSE_PAGE_BTN_W + POSE_PAGE_BTN_GAP),
                y: firstRowY + Math.floor(i / POSE_PAGE_COLS) * POSE_PAGE_ROW_STEP
            });
        }
        const rowCount = Math.ceil(cat.poses.length / POSE_PAGE_COLS);
        rowY = firstRowY + rowCount * POSE_PAGE_ROW_STEP + POSE_PAGE_CATEGORY_GAP;
    }
    return { groups, buttons };
}

function getPoseActionItems() {
    return Object.values(POSE_CATEGORIES)
        .flatMap(cat => cat.poses)
        .map(poseName => ({
            atom: poseName,
            label: poseLabelForUI(poseName),
            icon: poseIconPath(poseName)
        }));
}

/** 表情配置页分组标签：眼部表情（含眨眼）/ 眉毛 / 嘴 / 脸红 / 表情图标 + 动态自定义组 */
function getExpressionCategories() {
    const expressionGroups = getExpressionGroups();
    const byName = new Map(expressionGroups.map(group => [group.name, group]));
    const categories = [];
    for (const def of STANDARD_EXPRESSION_CATEGORIES) {
        const values = [];
        for (const name of def.groupNames) {
            for (const value of byName.get(name)?.values || []) {
                if (!values.includes(value)) values.push(value);
            }
        }
        categories.push({
            id: def.id,
            kind: "expression",
            label: t(def.labelKey),
            groupName: def.canonicalGroup,
            values,
            includeBlink: def.includeBlink === true
        });
    }
    const knownNames = new Set(STANDARD_EXPRESSION_CATEGORIES.flatMap(def => def.groupNames));
    const extras = expressionGroups.filter(group => !knownNames.has(group.name)
        && !HIDDEN_EXPRESSION_GROUPS.has(group.name));
    for (const group of extras) {
        categories.push({
            id: `expr:${group.name}`,
            kind: "expression",
            label: group.label,
            groupName: group.name,
            values: group.values
        });
    }
    return categories;
}

function getActionCategoryItems(category) {
    const items = [];
    if (category.includeBlink) {
        items.push({
            atom: BLINK_ACTION_KEY,
            label: t("editPanel.state_blink"),
            icon: BLINK_ACTION_ICON
        });
    }
    for (const value of category.values) {
        items.push({
            atom: makeExpressionActionKey(category.groupName, value),
            label: expressionValueLabel(value),
            icon: expressionIconPath(category.groupName, value)
        });
    }
    return items;
}

function categoryIdForExpressionGroup(groupName) {
    const normalized = normalizeExpressionGroup(groupName);
    const matched = STANDARD_EXPRESSION_CATEGORIES.find(def =>
        def.groupNames.includes(groupName) || def.canonicalGroup === normalized);
    if (matched) return matched.id;
    if (HIDDEN_EXPRESSION_GROUPS.has(groupName)) return null;
    return `expr:${groupName}`;
}

export function getActionPageData() {
    const view = state.actionPageView === "expression" ? "expression" : "pose";
    const categories = getExpressionCategories();
    if (view === "pose") {
        const items = getPoseActionItems();
        return { view, categories, activeCategory: null, items, page: 0, totalPages: 1, pageItems: items };
    }
    const activeCategory = categories.find(category => category.id === state.actionPageCategory) || categories[0] || null;
    const items = activeCategory ? getActionCategoryItems(activeCategory) : [];
    const pageSize = ACTION_PAGE_COLS * ACTION_PAGE_ROWS;
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const page = Math.min(Math.max(0, state.actionPagePage | 0), totalPages - 1);
    return {
        view, categories, activeCategory, items, page, totalPages,
        pageItems: items.slice(page * pageSize, (page + 1) * pageSize)
    };
}

function actionGridPosition(index) {
    return {
        x: ACTION_PAGE_GRID_X + (index % ACTION_PAGE_COLS) * (ACTION_PAGE_BTN_W + ACTION_PAGE_COL_GAP),
        y: ACTION_PAGE_GRID_Y + Math.floor(index / ACTION_PAGE_COLS) * ACTION_PAGE_ROW_STEP
    };
}

function expressionTabPosition(index) {
    return {
        x: ACTION_PAGE_EXPR_TAB_X,
        y: ACTION_PAGE_EXPR_TAB_START_Y + index * (ACTION_PAGE_EXPR_TAB_H + ACTION_PAGE_EXPR_TAB_GAP)
    };
}

function actionCategoryHasSelection(category) {
    const selected = new Set(state.actionSelectedList);
    return [...selected].some(token => {
        const parsed = parseActionKey(token);
        if (!parsed) return false;
        return parsed.atoms.some(atom => {
            if (atom.type === "expression") {
                return normalizeExpressionGroup(atom.group) === normalizeExpressionGroup(category.groupName);
            }
            return atom.type === "blink" && category.includeBlink === true;
        });
    });
}

function actionItemColor(item, category) {
    if (state.actionSelectedList.includes(item.atom)) return "#FF9800";
    const cfg = getActionItemConfigState(item, category);
    if (!cfg) return "White";
    return cfg.enabled ? "#4CAF50" : "Gray";
}

/** 动作值是否已配置：眼睛值同时检查 BC 标准组与 Luzi 覆盖组的旧条目 */
function getActionItemConfigState(item, category) {
    const settings = state.tempTextureData?.ActionSettings;
    if (!settings || typeof settings !== "object") return null;
    const parsed = parseActionKey(item.atom);
    const atom = parsed?.atoms.length === 1 ? parsed.atoms[0] : null;
    if (category?.kind === "expression" && atom?.type === "expression" && isEyeExpressionGroup(atom.group)) {
        let exists = false;
        let enabled = false;
        for (const group of EYE_EXPRESSION_GROUP_ALIASES) {
            const cfg = settings[makeExpressionActionKey(group, atom.value)];
            if (cfg && typeof cfg === "object" && !Array.isArray(cfg)) {
                exists = true;
                if (cfg.enabled === true) enabled = true;
            }
        }
        return exists ? { enabled } : null;
    }
    const cfg = settings[item.atom];
    if (cfg && typeof cfg === "object" && !Array.isArray(cfg)) {
        return { enabled: cfg.enabled === true };
    }
    return null;
}

/**
 * 将选中的动作原子（姿势 / 表情 / 眨眼）组合成待配置的动作键：
 * - 上身手部姿势 × 腿部姿势、全身姿势各自作为姿势备选；
 * - 同一表情组的多个值为互斥备选，不同表情组 / 眨眼 / 姿势之间按联动条件相乘；
 * - 例：选「举手 + 跪姿」和「眼睛 = 闭眼」→ 生成组合动作键 "Yoked+Kneel\u001fExpression:Eyes:Closed"；
 *   只选表情值则生成普通表情动作键。
 * @param {string[]} [selected]
 * @returns {{keys:string[], valid:boolean, poseInvalid:boolean, hasSelection:boolean}}
 */
export function composeSelectedActionKeys(selected = state.actionSelectedList) {
    const tokens = Array.isArray(selected) ? [...new Set(selected.filter(token => typeof token === "string"))] : [];
    const atoms = [];
    const seenAtoms = new Set();
    for (const token of tokens) {
        const parsed = parseActionKey(token);
        if (!parsed || parsed.atoms.length !== 1) continue;
        let atom = parsed.atoms[0];
        if (atom.type === "expression") {
            const group = normalizeExpressionGroup(atom.group);
            atom = { ...atom, group, token: makeExpressionActionKey(group, atom.value) };
        }
        if (seenAtoms.has(atom.token)) continue;
        seenAtoms.add(atom.token);
        atoms.push(atom);
    }
    const selectedPose = new Set(atoms.filter(atom => atom.type === "pose").map(atom => atom.value));
    const upper = POSE_CATEGORIES.BodyUpper.poses.filter(pose => selectedPose.has(pose));
    const lower = POSE_CATEGORIES.BodyLower.poses.filter(pose => selectedPose.has(pose));
    const full = POSE_CATEGORIES.BodyFull.poses.filter(pose => selectedPose.has(pose));
    const poseInvalid = (upper.length > 0 || lower.length > 0)
        && !(upper.length > 0 && lower.length > 0) && full.length === 0;

    const expressionByGroup = new Map();
    for (const atom of atoms) {
        if (atom.type !== "expression") continue;
        if (!expressionByGroup.has(atom.group)) expressionByGroup.set(atom.group, []);
        const values = expressionByGroup.get(atom.group);
        if (!values.includes(atom.token)) values.push(atom.token);
    }
    const selectedBlink = atoms.some(atom => atom.type === "blink");
    const groups = [...expressionByGroup.keys()].sort(compareExpressionGroups);

    let expressionConditions = [[]];
    for (const group of groups) {
        const next = [];
        const values = expressionByGroup.get(group);
        for (const condition of expressionConditions) {
            for (const token of values) next.push([...condition, token]);
        }
        expressionConditions = next;
    }
    if (selectedBlink) {
        expressionConditions = expressionConditions.map(condition => [...condition, BLINK_ACTION_KEY]);
    }

    const poseKeys = [];
    for (const up of upper) for (const lo of lower) poseKeys.push(`${up}+${lo}`);
    for (const fp of full) poseKeys.push(fp);

    const keys = [];
    const addKey = key => { if (key && !keys.includes(key)) keys.push(key); };
    if (poseKeys.length > 0) {
        for (const poseKey of poseKeys) {
            for (const condition of expressionConditions) {
                addKey(composeActionKey([poseKey, ...condition]));
            }
        }
    } else {
        for (const condition of expressionConditions) {
            if (condition.length > 0) addKey(composeActionKey(condition));
        }
    }
    return {
        keys,
        valid: !poseInvalid && keys.length > 0,
        poseInvalid,
        hasSelection: tokens.length > 0
    };
}

function openActionSwitchPage() {
    if (!state.tempTextureData) return;
    const previous = state.actionEditing ? parseActionKey(state.actionEditing) : null;
    state.actionSwitchMode = "select";
    state.actionSelectedList = [];
    state.actionComboList = [];
    state.actionComboIndex = 0;
    state.actionPagePage = 0;
    state.actionPageView = "pose";
    state.actionPageCategory = "eyes";
    state.actionEditing = null;
    if (previous?.blink) {
        state.actionPageView = "expression";
        state.actionPageCategory = "eyes";
    } else if (previous?.expressions?.length) {
        const categoryId = categoryIdForExpressionGroup(previous.expressions[0].group);
        if (categoryId) {
            state.actionPageView = "expression";
            state.actionPageCategory = categoryId;
        }
    }
    hideTransformOverlay();
    clearPreviewPose();
}

/** 取消/离开动作选择或批量编辑页，返回普通编辑面板 */
export function exitActionSwitchMode() {
    if (state.maskEditing) leaveMaskEditPage();
    removeComboDropdown();
    const C = CharacterGetCurrent();
    state.actionSwitchMode = false;
    state.actionSelectedList = [];
    state.actionComboList = [];
    state.actionComboIndex = 0;
    state.actionPageView = null;
    state.actionPageCategory = null;
    state.actionPagePage = 0;
    state.previewPoseMapping = null;
    state.actionEditing = null;
    if (C) {
        if (state.poseViewMode) deriveActionEditing(getPoseKey(C.DrawPose));
        CharacterLoadCanvas(C);
    }
    refreshEditInputs();
}

function toggleActionSelection(atom) {
    const index = state.actionSelectedList.indexOf(atom);
    if (index >= 0) state.actionSelectedList.splice(index, 1);
    else state.actionSelectedList.push(atom);
}

function tryEnterSelectedAction() {
    const selection = composeSelectedActionKeys();
    if (selection.valid) {
        enterActionBatchEdit(selection.keys);
    } else if (selection.poseInvalid) {
        showStatus(t("editPanel.need_to_select_both_upper_and_lower_poses"), "#FF6B6B", 3000);
    } else {
        showStatus(t("editPanel.select_poses_for_batch_configuration"), "#FF6B6B", 3000);
    }
    return true;
}

/** 姿势页：保留原「切换姿势」页面的三组分区排版，只额外增加「表情配置」切换按钮 */
function drawActionPosePage() {
    DrawText(t("editPanel.switch_pose"), 1500, 360, "White", "Gray");
    DrawText(t("editPanel.select_poses_for_batch_configuration"), 1505, 405, "Yellow", "Black");

    const { groups, buttons } = getPosePageLayout();
    for (const group of groups) {
        DrawText(L(group.cat.label, group.cat.labelEn), POSE_PAGE_LABEL_X,
            group.firstRowY + POSE_PAGE_LABEL_Y_OFFSET, "White", "Gray");
    }
    for (const button of buttons) {
        const item = {
            atom: button.poseName,
            label: poseLabelForUI(button.poseName),
            icon: poseIconPath(button.poseName)
        };
        drawIconLabelButton(button.x, button.y, POSE_PAGE_BTN_W, POSE_PAGE_BTN_H,
            item.label, actionItemColor(item, null), item.icon, 24);
    }

    const selection = composeSelectedActionKeys();
    DrawButton(POSE_SPECIAL_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_SPECIAL_BTN_W, POSE_PAGE_BTN_H,
        t("editPanel.edit_selected"), selection.valid ? "White" : "Gray", null,
        t("editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u"), false);
    DrawButton(POSE_EXPR_SWITCH_X, POSE_PAGE_BOTTOM_Y, POSE_EXPR_SWITCH_W, POSE_PAGE_BTN_H,
        t("editPanel.action_switch_expressions"), "White", null, null, false);
    DrawButton(POSE_CONFIRM_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_CONFIRM_BTN_W, POSE_PAGE_BTN_H,
        t("editPanel.confirm"), "White", null, t("editPanel.back_to_edit_panel"), false);
}

/** 表情配置页：左侧分组标签 + 右侧值网格，多选后可与姿势一起联动批量配置 */
function drawActionExpressionPage(data) {
    DrawText(t("editPanel.action_expr_title"), 1500, 360, "White", "Gray");
    DrawText(t("editPanel.action_expr_subtitle"), 1505, 405, "Yellow", "Black");

    for (let i = 0; i < data.categories.length; i++) {
        const category = data.categories[i];
        const { x, y } = expressionTabPosition(i);
        const color = category.id === data.activeCategory?.id
            ? "#4CAF50"
            : (actionCategoryHasSelection(category) ? "#FF9800" : "White");
        DrawButton(x, y, ACTION_PAGE_EXPR_TAB_W, ACTION_PAGE_EXPR_TAB_H,
            category.label, color, null, null, false);
    }

    for (let i = 0; i < data.pageItems.length; i++) {
        const item = data.pageItems[i];
        const { x, y } = actionGridPosition(i);
        drawIconLabelButton(x, y, ACTION_PAGE_BTN_W, ACTION_PAGE_BTN_H,
            item.label, actionItemColor(item, data.activeCategory), item.icon, 28);
    }

    if (data.totalPages > 1) {
        DrawButton(ACTION_PAGE_PREV_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_PREV_W, ACTION_PAGE_BTN_H,
            t("editPanel.state_page_prev"), "White", null, null, false);
        DrawButton(ACTION_PAGE_NEXT_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_NEXT_W, ACTION_PAGE_BTN_H,
            t("editPanel.state_page_next"), "White", null, null, false);
        DrawText(t("editPanel.state_page_info", [data.page + 1, data.totalPages]),
            ACTION_PAGE_PAGE_INFO_X, ACTION_PAGE_BOTTOM_Y + ACTION_PAGE_BTN_H / 2, "White", "Black");
    }

    const selection = composeSelectedActionKeys();
    DrawButton(ACTION_PAGE_EDIT_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_EDIT_W, ACTION_PAGE_BTN_H,
        t("editPanel.edit_selected"), selection.valid ? "White" : "Gray", null,
        t("editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u"), false);
    DrawButton(ACTION_PAGE_VIEW_SWITCH_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_VIEW_SWITCH_W, ACTION_PAGE_BTN_H,
        t("editPanel.action_tab_pose"), "White", null, null, false);
    DrawButton(ACTION_PAGE_RETURN_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_RETURN_W, ACTION_PAGE_BTN_H,
        t("editPanel.confirm"), "White", null, t("editPanel.back_to_edit_panel"), false);
}

/**
 * 动作选择页：默认显示原姿势分区页，底部「表情配置」切到表情页；
 * 表情页左侧切换表情分组，右侧多选表情/眨眼；两页共享选中集合，可组合成联动动作条件。
 */
export function drawActionSwitchPage() {
    const data = getActionPageData();
    if (data.view === "expression") drawActionExpressionPage(data);
    else drawActionPosePage();
}

function handlePosePageClick() {
    if (MouseIn(POSE_SPECIAL_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_SPECIAL_BTN_W, POSE_PAGE_BTN_H)) {
        return tryEnterSelectedAction();
    }
    if (MouseIn(POSE_EXPR_SWITCH_X, POSE_PAGE_BOTTOM_Y, POSE_EXPR_SWITCH_W, POSE_PAGE_BTN_H)) {
        state.actionPageView = "expression";
        state.actionPagePage = 0;
        return true;
    }
    if (MouseIn(POSE_CONFIRM_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_CONFIRM_BTN_W, POSE_PAGE_BTN_H)) {
        exitActionSwitchMode();
        return true;
    }
    const { buttons } = getPosePageLayout();
    for (const button of buttons) {
        if (MouseIn(button.x, button.y, POSE_PAGE_BTN_W, POSE_PAGE_BTN_H)) {
            toggleActionSelection(button.poseName);
            return true;
        }
    }
    return false;
}

function handleExpressionPageClick(data) {
    if (MouseIn(ACTION_PAGE_RETURN_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_RETURN_W, ACTION_PAGE_BTN_H)) {
        exitActionSwitchMode();
        return true;
    }
    if (MouseIn(ACTION_PAGE_VIEW_SWITCH_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_VIEW_SWITCH_W, ACTION_PAGE_BTN_H)) {
        state.actionPageView = "pose";
        state.actionPagePage = 0;
        return true;
    }
    if (MouseIn(ACTION_PAGE_EDIT_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_EDIT_W, ACTION_PAGE_BTN_H)) {
        return tryEnterSelectedAction();
    }
    if (data.totalPages > 1) {
        if (MouseIn(ACTION_PAGE_PREV_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_PREV_W, ACTION_PAGE_BTN_H)) {
            state.actionPagePage = (data.page - 1 + data.totalPages) % data.totalPages;
            return true;
        }
        if (MouseIn(ACTION_PAGE_NEXT_X, ACTION_PAGE_BOTTOM_Y, ACTION_PAGE_NEXT_W, ACTION_PAGE_BTN_H)) {
            state.actionPagePage = (data.page + 1) % data.totalPages;
            return true;
        }
    }
    for (let i = 0; i < data.categories.length; i++) {
        const category = data.categories[i];
        const { x, y } = expressionTabPosition(i);
        if (MouseIn(x, y, ACTION_PAGE_EXPR_TAB_W, ACTION_PAGE_EXPR_TAB_H)) {
            state.actionPageCategory = category.id;
            state.actionPagePage = 0;
            return true;
        }
    }
    for (let i = 0; i < data.pageItems.length; i++) {
        const { x, y } = actionGridPosition(i);
        if (MouseIn(x, y, ACTION_PAGE_BTN_W, ACTION_PAGE_BTN_H)) {
            toggleActionSelection(data.pageItems[i].atom);
            return true;
        }
    }
    return false;
}

function handleActionSwitchClick() {
    const data = getActionPageData();
    if (data.view === "expression") return handleExpressionPageClick(data);
    return handlePosePageClick();
}


/**
 * 进入批量动作编辑：为选中的动作键创建/启用 ActionSettings 条目并循环编辑。
 * 姿势、表情、眨眼和联动组合共用这一套批量编辑逻辑。
 * @param {string[]} keys
 */
function enterActionBatchEdit(keys) {
    if (!state.tempTextureData || !Array.isArray(keys) || keys.length === 0) return;
    if (!state.tempTextureData.ActionSettings || typeof state.tempTextureData.ActionSettings !== "object"
        || Array.isArray(state.tempTextureData.ActionSettings)) {
        state.tempTextureData.ActionSettings = {};
    }
    for (const key of keys) {
        const cfg = state.tempTextureData.ActionSettings[key];
        if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) {
            state.tempTextureData.ActionSettings[key] = inheritGlobalFields(true);
        } else {
            cfg.enabled = true;
        }
    }
    state.actionComboList = [...keys];
    state.actionComboIndex = 0;
    state.actionSwitchMode = "special";
    state.actionEditing = keys[0];
    previewActionKey(keys[0]);
    createComboDropdown();
    refreshEditInputs();
}

/** 预览动作键关联的姿势（表情/眨眼只强制贴图预览，不改角色真实表情） */
function previewActionKey(key) {
    const parsed = parseActionKey(key);
    if (parsed?.pose) setPreviewPoseCombo(parsed.pose);
    else clearPreviewPose();
}

function setActiveActionCombo(index) {
    if (state.actionComboList.length === 0) return;
    state.actionComboIndex = ((index % state.actionComboList.length) + state.actionComboList.length) % state.actionComboList.length;
    state.actionEditing = state.actionComboList[state.actionComboIndex];
    previewActionKey(state.actionEditing);
    refreshEditInputs();
}

/**
 * 预览一个姿势组合（如 "Yoked+Kneel" 或 "Hogtied"）
 * 拆分组合键，对每个姿势名逐一调用 setPreviewPose
 */
function setPreviewPoseCombo(poseKey) {
    const poseNames = poseKey.split("+");
    for (const name of poseNames) {
        setPreviewPose(name);
    }
}

/**
 * 创建动作组合下拉框（DOM <select>），仅在批量编辑页面使用
 */
function createComboDropdown() {
    let sel = document.getElementById(POSE_COMBO_DROPDOWN_ID);
    if (!sel) {
        sel = document.createElement("select");
        sel.id = POSE_COMBO_DROPDOWN_ID;
        sel.style.position = "fixed";
        sel.style.zIndex = "100";
        sel.style.fontSize = "14px";
        sel.addEventListener("change", () => {
            const idx = parseInt(sel.value, 10);
            if (Number.isFinite(idx) && idx >= 0 && idx < state.actionComboList.length) {
                setActiveActionCombo(idx);
            }
        });
        document.body.appendChild(sel);
    }
    sel.innerHTML = "";
    for (let i = 0; i < state.actionComboList.length; i++) {
        const actionKey = state.actionComboList[i];
        const opt = document.createElement("option");
        opt.value = String(i);
        opt.textContent = `(${i + 1}/${state.actionComboList.length}) ${actionKeyLabel(actionKey)}`;
        sel.appendChild(opt);
    }
    sel.value = String(state.actionComboIndex);
    positionComboDropdown();
}

/**
 * 定位下拉框到画布坐标（每帧调用）
 */
function positionComboDropdown() {
    const sel = document.getElementById(POSE_COMBO_DROPDOWN_ID);
    if (!sel) return;
    const value = String(state.actionComboIndex);
    if (sel.value !== value) sel.value = value;
    const visible = state.actionSwitchMode === "special" && !state.maskEditing;
    if (!visible) {
        if (sel.style.display !== "none") sel.style.display = "none";
        return;
    }
    const canvas = typeof MainCanvas !== "undefined" ? MainCanvas?.canvas : null;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / (MainCanvas?.width || 2000);
    const scaleY = rect.height / (MainCanvas?.height || 1000);
    sel.style.left = `${rect.left + POSE_COMBO_DROPDOWN_X * scaleX}px`;
    sel.style.top = `${rect.top + POSE_COMBO_DROPDOWN_Y * scaleY}px`;
    sel.style.width = `${POSE_COMBO_DROPDOWN_W * scaleX}px`;
    sel.style.height = `${POSE_COMBO_DROPDOWN_H * scaleY}px`;
    sel.style.display = "block";
}

/** 移除下拉框（离开批量编辑页面时调用） */
function removeComboDropdown() {
    const sel = document.getElementById(POSE_COMBO_DROPDOWN_ID);
    if (sel) sel.remove();
}

/**
 * 绘制批量编辑页面的动作选择器与启用开关
 * - 顶部（Y=405）：左箭头 | 下拉框 | 右箭头
 * - 底部（Y=900）：启用/停用当前动作 + 保存并返回
 */
function drawComboSelector() {
    if (!state.maskEditing) {
        DrawButton(POSE_COMBO_LEFT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
            POSE_COMBO_BTN_W, POSE_TOGGLE_H,
            "\u25C0", "White", null, t("editPanel.previous_combo"), false);
        DrawButton(POSE_COMBO_RIGHT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
            POSE_COMBO_BTN_W, POSE_TOGGLE_H,
            "\u25B6", "White", null, t("editPanel.next_combo"), false);
    }
    positionComboDropdown();

    const activeKey = state.actionComboList[state.actionComboIndex];
    const enabled = state.tempTextureData?.ActionSettings?.[activeKey]?.enabled === true;
    DrawButton(POSE_COMBO_ENABLED_X, POSE_COMBO_SAVE_Y - POSE_TOGGLE_H / 2,
        POSE_COMBO_ENABLED_W, POSE_TOGGLE_H,
        enabled ? t("editPanel.state_disable") : t("editPanel.state_enable"),
        enabled ? "#4CAF50" : "White", null, t("editPanel.state_enable_help"), false);
    DrawButton(POSE_COMBO_SAVE_X, POSE_COMBO_SAVE_Y - POSE_TOGGLE_H / 2,
        POSE_COMBO_SAVE_W, POSE_TOGGLE_H,
        t("editPanel.save_back"), "White", null,
        t("editPanel.save_config_and_return_to_pose_selection"), false);
}

/**
 * 处理批量编辑页面顶部选择器/底部开关的点击
 * @returns {boolean} 是否命中并处理了某个按钮
 */
function handleActionSpecialConfigClick() {
    // 蒙版子页顶部是蒙版来源开关，不显示动作切换按钮（避免坐标重叠）
    if (!state.maskEditing) {
        if (MouseIn(POSE_COMBO_LEFT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
                POSE_COMBO_BTN_W, POSE_TOGGLE_H)) {
            setActiveActionCombo(state.actionComboIndex - 1);
            return true;
        }
        if (MouseIn(POSE_COMBO_RIGHT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
                POSE_COMBO_BTN_W, POSE_TOGGLE_H)) {
            setActiveActionCombo(state.actionComboIndex + 1);
            return true;
        }
    }
    if (MouseIn(POSE_COMBO_ENABLED_X, POSE_COMBO_SAVE_Y - POSE_TOGGLE_H / 2,
            POSE_COMBO_ENABLED_W, POSE_TOGGLE_H)) {
        const activeKey = state.actionComboList[state.actionComboIndex];
        const cfg = state.tempTextureData?.ActionSettings?.[activeKey];
        if (cfg) {
            cfg.enabled = cfg.enabled !== true;
            refreshEditInputs();
        }
        return true;
    }
    if (MouseIn(POSE_COMBO_SAVE_X, POSE_COMBO_SAVE_Y - POSE_TOGGLE_H / 2,
            POSE_COMBO_SAVE_W, POSE_TOGGLE_H)) {
        if (state.maskEditing) leaveMaskEditPage();
        removeComboDropdown();
        state.actionSwitchMode = "select";
        state.actionEditing = null;
        state.previewPoseMapping = null;
        const C = CharacterGetCurrent();
        if (C) CharacterLoadCanvas(C);
        refreshEditInputs();
        return true;
    }
    return false;
}

/**
 * 步进按钮：初始化鼠标/触摸事件监听器（仅执行一次）
 * 跟踪指针按下状态，供 drawTextureEditPanel 每帧检测长按
 */
export function setupStepperListeners() {
    if (state._stepperListenerReady) return;
    state._stepperListenerReady = true;
    const begin = () => {
        state._pointerDown = true;
        updateDragMove();
        updateScaleDrag();
        tryStartBarDrag();
    };
    const finish = event => {
        if (event.type !== "blur") {
            updateDragMove();
            updateScaleDrag();
        }
        state._pointerDown = false;
        state.dragMove = null;
        state.scaleDrag = null;
        state.dragActive = false;
        stepperPress.fieldId = null;
        state._lastTextureRefresh = 0;
        if (event.type === "blur") barDrag.fieldId = null;
    };
    document.addEventListener("mousedown", begin);
    document.addEventListener("touchstart", begin, { passive: true });
    for (const type of ["mouseup", "touchend", "touchcancel"]) document.addEventListener(type, finish);
    window.addEventListener("blur", finish);
}

/**
 * 指针刚按下的瞬间检测是否命中某个 BAR 滑桿（轨道或手柄），命中则立即跳变到该位置并
 * 标记为拖动中--不能像之前那样只在游戏的 Click 事件里判断：Click 必然发生在 mouseup
 * 之后，此时 mouseup 监听器已经把 _pointerDown 重置为 false，下一帧 updateBarDrag()
 * 会马上清空 barDrag.fieldId，导致 BAR 只能点击跳变、无法真正按住拖动
 */
function tryStartBarDrag() {
    if (state.currentEditTexture < 0 || state.currentView !== "list" || state.actionSwitchMode === "select" || state.maskEditing || state.playScriptEventsEditing) return;
    for (const field of BAR_FIELDS) {
        const barTop = field.y + STEPPER_INPUT_H / 2 - BAR_HANDLE_SIZE / 2;
        if (MouseIn(BAR_TRACK_X - BAR_HANDLE_SIZE / 2, barTop, BAR_TRACK_W + BAR_HANDLE_SIZE, BAR_HANDLE_SIZE)) {
            setFieldValue(field, barValueFromMouseX(field, MouseX));
            barDrag.fieldId = field.id;
            return;
        }
    }
}

/**
 * 读取字段当前值（图层优先级取 tempPriority，其余取 tempTextureData 对应属性）
 * @param {object} field - STEPPER_FIELDS 中的字段配置
 * @returns {number}
 */
export function getFieldValue(field) {
    if (field.prop === null) {
        const actionTarget = getActionEditTarget();
        const actionPriority = actionTarget?.LayerPriority;
        if (typeof actionPriority === "number" && Number.isFinite(actionPriority)) return actionPriority;
        return state.tempPriority;
    }
    const target = getEditTarget();
    if (!target) return field.def;
    if (field.maskField) {
        const fields = getMaskTransformFields(target);
        const maskValue = fields?.[field.prop];
        return typeof maskValue === "number" && Number.isFinite(maskValue) ? maskValue : field.def;
    }
    const v = target[field.prop];
    return typeof v === "number" && !isNaN(v) ? v : field.def;
}

/**
 * 写入字段值（自动裁剪到 min/max 范围），并标记为已变更
 * "等比"锁定开启时（target.ScaleLocked === true），修改 ScaleX/ScaleY 任一方会同步另一方
 * @param {object} field - STEPPER_FIELDS / BAR_FIELDS 中的字段配置
 * @param {number} value - 新值
 */
export function setFieldValue(field, value) {
    if (isNaN(value)) value = field.def;
    if (field.min !== null) value = Math.max(field.min, value);
    if (field.max !== null) value = Math.min(field.max, value);

    if (field.maskField) {
        const target = getEditTarget();
        if (!target || !prepareMaskTransformEdit(target)) return;
        const source = getSelectedMaskSource(target);
        const fields = getMaskTransformFields(target, source);
        const changes = { [field.prop]: value };
        if ((field.prop === "MaskScaleX" || field.prop === "MaskScaleY")
            && fields?.MaskScaleLocked !== false) {
            if (field.prop === "MaskScaleX") changes.MaskScaleY = value;
            else changes.MaskScaleX = value;
        }
        setMaskSourceTransform(target, source, changes);
        return;
    }

    if (field.prop === null) {
        const actionTarget = getActionEditTarget();
        if (actionTarget) {
            if (actionTarget.LayerPriority !== value) {
                actionTarget.LayerPriority = value;
                state._fieldsDirty = true;
            }
        } else if (state.tempPriority !== value) {
            state.tempPriority = value;
            state._fieldsDirty = true;
        }
    } else {
        const target = getEditTarget();
        if (target) {
            if (target[field.prop] !== value) {
                target[field.prop] = value;
                state._fieldsDirty = true;
            }
            // 等比锁定：缩放X/Y 任一方变更时同步另一方，保持比例始终一致
            // 用 !== false（而非 === true）判断，与「等比」按钮显示状态/其余读取处保持一致：
            // 旧数据里从未显式写入过 ScaleLocked 字段时视为默认锁定，否则按钮显示锁定但实际不同步
            if (target.ScaleLocked !== false) {
                if (field.prop === "ScaleX" && target.ScaleY !== value) {
                    target.ScaleY = value;
                    state._fieldsDirty = true;
                } else if (field.prop === "ScaleY" && target.ScaleX !== value) {
                    target.ScaleX = value;
                    state._fieldsDirty = true;
                }
            }
        }
    }
}

/**
 * 步进按钮：将变更应用到字段
 * @param {object} field - STEPPER_FIELDS 中的字段配置
 * @param {number} delta - 变更量（正负整数）
 */
export function applyStepperChange(field, delta) {
    if (field.maskField) {
        const target = getEditTarget();
        if (!target || !prepareMaskTransformEdit(target)) return;
    }
    setFieldValue(field, getFieldValue(field) + delta);
}

/**
 * 创建编辑图层面板的全部 DOM 输入框（贴图网址 1 个 + 数值字段 7 个：X/Y偏移、缩放X/Y、透明度、
 * 旋转、图层优先级），均为真实 <input>，可直接输入/编辑（item1），不再依赖 canvas 按钮 + prompt() 弹窗。
 * 只创建一次（复用同一批元素），编辑不同图层/切换姿势时只需在 positionEditPanelInputs() 里重新赋值
 */
export function createEditPanelDomInputs() {
    if (state._editInputsReady) return;
    state._editInputsReady = true;

    // 贴图网址：type=text，输入即时写入 target.TextureURL 并标记刷新预览
    const urlInput = ElementCreateInput(FIELD_URL, "text", "", "https://");
    urlInput.addEventListener("input", () => {
        const target = getEditTarget();
        if (!target) return;
        target.TextureURL = urlInput.value.trim();
        state._fieldsDirty = true;
    });

    // 蒙版网址：蒙版子页使用，与贴图网址共用坐标（同一时间只显示一个）
    const maskInput = ElementCreateInput(FIELD_MASK_URL, "text", "", "https://");
    maskInput.addEventListener("input", () => {
        const target = getEditTarget();
        if (!target) return;
        target.MaskURL = maskInput.value.trim();
        if (target.MaskURL) {
            const active = resolveMaskSources(target);
            if (!active.includes(MASK_SOURCE_IMAGE)) {
                setMaskSources(target, [...active, MASK_SOURCE_IMAGE]);
                ensureMaskSourceTransformEntry(target, MASK_SOURCE_IMAGE, defaultMaskSourceTransform());
            }
        }
        state._fieldsDirty = true;
    });

    // 编辑页内置颜色选择器：拖动时降采样 + 节流刷新，停手/确认时补一次高清渲染
    const colorInput = ElementCreateInput(FIELD_COLOR_PICKER, "color", "#ffffff");
    colorInput.style.padding = "2px";
    colorInput.style.cursor = "pointer";
    colorInput.addEventListener("input", () => {
        const item = getLiveTextureItem();
        if (!item || state.currentEditTexture < 0) return;
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        const parsed = parseHexColor(colorInput.value);
        if (!parsed) return;
        applyEditLayerColor(item, state.currentEditTexture, parsed.hex, { interactive: true });
        const hexEl = document.getElementById(FIELD_COLOR_HEX);
        if (hexEl && document.activeElement !== hexEl) hexEl.value = parsed.hex;
    });
    colorInput.addEventListener("change", () => {
        const item = getLiveTextureItem();
        if (!item || state.currentEditTexture < 0) return;
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        const parsed = parseHexColor(colorInput.value);
        if (!parsed) return;
        applyEditLayerColor(item, state.currentEditTexture, parsed.hex, { interactive: false });
        const hexEl = document.getElementById(FIELD_COLOR_HEX);
        if (hexEl && document.activeElement !== hexEl) hexEl.value = parsed.hex;
    });

    // 十六进制色值输入框：支持直接粘贴 #RRGGBB 或输入 Default / 留空重置
    const hexInput = ElementCreateInput(FIELD_COLOR_HEX, "text", "", 7);
    hexInput.placeholder = "Default";
    hexInput.addEventListener("input", () => {
        const item = getLiveTextureItem();
        if (!item || state.currentEditTexture < 0) return;
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        const raw = hexInput.value.trim();
        if (!raw || raw.toLowerCase() === "default") {
            applyEditLayerColor(item, state.currentEditTexture, "Default", { interactive: false });
            return;
        }
        const parsed = parseHexColor(raw);
        if (!parsed) return;
        applyEditLayerColor(item, state.currentEditTexture, parsed.hex, { interactive: true });
        const pickerEl = document.getElementById(FIELD_COLOR_PICKER);
        if (pickerEl && document.activeElement !== pickerEl) pickerEl.value = parsed.hex.toLowerCase();
    });
    hexInput.addEventListener("change", () => {
        const item = getLiveTextureItem();
        if (!item || state.currentEditTexture < 0) return;
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        const raw = hexInput.value.trim();
        if (!raw || raw.toLowerCase() === "default") {
            applyEditLayerColor(item, state.currentEditTexture, "Default", { interactive: false });
            hexInput.value = "";
            return;
        }
        const parsed = parseHexColor(raw);
        if (parsed) {
            applyEditLayerColor(item, state.currentEditTexture, parsed.hex, { interactive: false });
            hexInput.value = parsed.hex;
            const pickerEl = document.getElementById(FIELD_COLOR_PICKER);
            if (pickerEl) pickerEl.value = parsed.hex.toLowerCase();
        } else {
            hexInput.value = resolveLayerHexColor(null, item, state.currentEditTexture) || "";
        }
    });

    // 数值字段（X偏移/Y偏移/缩放X/缩放Y/透明度/旋转/图层优先级）：type=number
    for (const field of [...STEPPER_FIELDS, ...BAR_FIELDS, ...MASK_STEPPER_FIELDS]) {
        const input = ElementCreateInput(field.id, "number", String(field.def), "");
        if (field.min !== null) input.min = String(field.min);
        if (field.max !== null) input.max = String(field.max);
        input.step = "1";
        // 已有自绘 +/- 步进按钮，隐藏原生上下箭头，避免视觉/点击区域冗余
        hideNumberInputSpinner(input);
        input.addEventListener("input", () => {
            const parsed = parseInt(input.value, 10);
            if (!Number.isFinite(parsed)) return; // 允许临时空值（如清空重打），change 时再修正
            setFieldValue(field, parsed);
        });
        input.addEventListener("change", () => {
            // 失焦/回车：用裁剪后的最终值回填，修正超出范围或非法输入
            input.value = String(getFieldValue(field));
        });
    }
}

// 编辑面板输入框在 createEditPanelDomInputs 创建后只复用，缓存引用避免每帧十几次 getElementById
const _editInputElCache = new Map();
const _editStepperFields = [...STEPPER_FIELDS, ...BAR_FIELDS];
function editInputEl(id) {
    const cached = _editInputElCache.get(id);
    if (cached && cached.isConnected === true) return cached;
    if (typeof document === "undefined") return null;
    const el = document.getElementById(id);
    if (el) _editInputElCache.set(id, el);
    return el;
}

/**
 * 每帧定位编辑图层面板的 DOM 输入框：正在编辑某个图层且不在姿势选择页面时，
 * 定位到对应字段坐标（ElementPosition 以中心点为基准，故需 +宽高的一半）；
 * 否则移出画布（与 settings.js 现有的 ElementPosition(-999,-999,0,0) 隐藏方式一致）。
 * 数值同步：仅在该输入框未获得焦点时才回填当前值，避免每帧覆盖用户正在打字的内容；
 * 其余情况（BAR 拖动、步进按钮、移动/缩放拖拽、切换图层或姿势等程序化修改）都会实时同步显示
 * 在 drawTextureEditPanel 中每帧调用
 */
export function positionEditPanelInputs() {
    const showing = state.currentEditTexture >= 0 && state.actionSwitchMode !== "select"
        && state.currentView === "list";
    const maskShowing = showing && state.maskEditing;
    const maskInputsShowing = maskShowing && !state.maskPartSelecting;
    const editShowing = showing && !maskShowing && !state.playScriptEventsEditing;
    const colorInputsShowing = editShowing && !state.actionSwitchMode;
    const maskTarget = maskShowing ? getEditTarget() : null;
    const maskUsesImage = resolveMaskSources(maskTarget).includes(MASK_SOURCE_IMAGE);

    const urlInput = editInputEl(FIELD_URL);
    if (urlInput) {
        if (editShowing) {
            ElementPosition(FIELD_URL, URL_BOX_X + URL_BOX_W / 2, URL_BOX_Y + URL_BOX_H / 2, URL_BOX_W, URL_BOX_H);
            if (document.activeElement !== urlInput) {
                const val = getEditTarget()?.TextureURL || "";
                if (urlInput.value !== val) urlInput.value = val;
            }
        } else {
            ElementPosition(FIELD_URL, -999, -999, 0, 0);
        }
    }

    const maskInput = editInputEl(FIELD_MASK_URL);
    if (maskInput) {
        if (maskInputsShowing && maskUsesImage) {
            ElementPosition(FIELD_MASK_URL, MASK_URL_BOX_X + MASK_URL_BOX_W / 2,
                MASK_URL_BOX_Y + MASK_URL_BOX_H / 2, MASK_URL_BOX_W, MASK_URL_BOX_H);
            if (document.activeElement !== maskInput) {
                const val = getEditTarget()?.MaskURL || "";
                if (maskInput.value !== val) maskInput.value = val;
            }
        } else {
            ElementPosition(FIELD_MASK_URL, -999, -999, 0, 0);
        }
    }

    for (const field of _editStepperFields) {
        const input = editInputEl(field.id);
        if (!input) continue;
        if (editShowing) {
            ElementPosition(field.id, STEPPER_INPUT_X + STEPPER_INPUT_W / 2, field.y + STEPPER_INPUT_H / 2,
                STEPPER_INPUT_W, STEPPER_INPUT_H);
            if (document.activeElement !== input) {
                const val = String(getFieldValue(field));
                if (input.value !== val) input.value = val;
            }
        } else {
            ElementPosition(field.id, -999, -999, 0, 0);
        }
    }
    for (const field of MASK_STEPPER_FIELDS) {
        const input = editInputEl(field.id);
        if (!input) continue;
        if (maskInputsShowing) {
            ElementPosition(field.id, STEPPER_INPUT_X + STEPPER_INPUT_W / 2, field.y + STEPPER_INPUT_H / 2,
                STEPPER_INPUT_W, STEPPER_INPUT_H);
            if (document.activeElement !== input) {
                const val = String(getFieldValue(field));
                if (input.value !== val) input.value = val;
            }
        } else {
            ElementPosition(field.id, -999, -999, 0, 0);
        }
    }

    // 颜色选择器与色值输入框（仅正常编辑模式，位于图层优先级正下方）
    const colorPickerEl = editInputEl(FIELD_COLOR_PICKER);
    const colorHexEl = editInputEl(FIELD_COLOR_HEX);
    if (colorPickerEl || colorHexEl) {
        if (colorInputsShowing) {
            const liveItem = getLiveTextureItem();
            const locked = Boolean(liveItem?.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), liveItem));
            const layerHex = resolveLayerHexColor(null, liveItem, state.currentEditTexture);
            if (colorPickerEl) {
                ElementPosition(FIELD_COLOR_PICKER, COLOR_PICKER_X + COLOR_PICKER_W / 2,
                    COLOR_PICKER_Y + COLOR_PICKER_H / 2, COLOR_PICKER_W, COLOR_PICKER_H);
                colorPickerEl.disabled = locked;
                if (document.activeElement !== colorPickerEl) {
                    const nextPicker = (layerHex || "#FFFFFF").toLowerCase();
                    if (colorPickerEl.value !== nextPicker) colorPickerEl.value = nextPicker;
                }
            }
            if (colorHexEl) {
                ElementPosition(FIELD_COLOR_HEX, COLOR_HEX_X + COLOR_HEX_W / 2,
                    COLOR_HEX_Y + COLOR_HEX_H / 2, COLOR_HEX_W, COLOR_HEX_H);
                colorHexEl.disabled = locked;
                if (document.activeElement !== colorHexEl) {
                    const nextHex = layerHex || "";
                    if (colorHexEl.value !== nextHex) colorHexEl.value = nextHex;
                }
            }
        } else {
            if (colorPickerEl) ElementPosition(FIELD_COLOR_PICKER, -999, -999, 0, 0);
            if (colorHexEl) ElementPosition(FIELD_COLOR_HEX, -999, -999, 0, 0);
        }
    }

    // 下拉框：每帧定位，内部根据 actionSwitchMode 自动隐藏
    positionComboDropdown();
}

/**
 * 移除编辑图层面板的全部 DOM 输入框（退出道具编辑时调用，与 settings.js 的 _removeDomainInput 等一致）
 */
export function removeEditPanelInputs() {
    cancelColorPreviewTimers();
    if (!state._editInputsReady) return;
    state._editInputsReady = false;
    const ids = [FIELD_URL, FIELD_MASK_URL, FIELD_COLOR_PICKER, FIELD_COLOR_HEX, ...STEPPER_FIELDS.map(f => f.id), ...BAR_FIELDS.map(f => f.id), ...MASK_STEPPER_FIELDS.map(f => f.id)];
    for (const id of ids) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }
    // 同时移除特殊配置页面的下拉框
    removeComboDropdown();
}

/**
 * 绘制 BAR 滑桿（旋转 0~360 / 图层优先级 -99~99）：横向轨道 + 方形手柄（替代原本圆形手柄）
 * item2：与 STEPPER_FIELDS 完全一致的左侧 [-]/数值输入框(DOM)/[+] 布局（由调用方
 * drawTextureEditPanel 统一绘制 label + drawStepperButton，与其他数值字段共用同一循环），
 * 这里只负责绘制数值框右侧追加的 BAR 部分：轨道 + 方形手柄，点击轨道/拖动手柄可直接调值。
 * item3：min<0<max 的字段（如图层优先级 -99~99）在 0 对应位置画一条黑线标示中点
 * @param {object} field - BAR_FIELDS 中的字段配置
 */
export function drawBarField(field) {
    const value = getFieldValue(field);
    const ratio = (value - field.min) / (field.max - field.min);
    const trackY = field.y + STEPPER_INPUT_H / 2 - BAR_TRACK_H / 2;

    // 轨道（直接用 MainCanvas 2D 上下文绘制，MainCanvas 即当前画布的渲染上下文）
    MainCanvas.fillStyle = "#999999";
    MainCanvas.fillRect(BAR_TRACK_X, trackY, BAR_TRACK_W, BAR_TRACK_H);

    // item3：0 刻度中点线（仅当该字段的取值范围横跨 0 时才有意义，如图层优先级 -99~99）
    if (field.min < 0 && field.max > 0) {
        const zeroRatio = (0 - field.min) / (field.max - field.min);
        const zeroX = BAR_TRACK_X + zeroRatio * BAR_TRACK_W;
        MainCanvas.fillStyle = "#000000";
        MainCanvas.fillRect(zeroX - 1, trackY - 4, 2, BAR_TRACK_H + 8);
    }

    // 50px source icon rendered at the 35px handle size.
    const handleX = BAR_TRACK_X + ratio * BAR_TRACK_W - BAR_HANDLE_SIZE / 2;
    const handleY = field.y + STEPPER_INPUT_H / 2 - BAR_HANDLE_SIZE / 2;
    DrawImageResize(new URL("../SCA_slider.png", import.meta.url).href, handleX, handleY, BAR_HANDLE_SIZE, BAR_HANDLE_SIZE);
}

/**
 * 根据鼠标 X 坐标换算 BAR 轨道对应的数值（裁剪到 min/max，取整）
 * @param {object} field - BAR_FIELDS 中的字段配置
 * @param {number} mouseX
 * @returns {number}
 */
function barValueFromMouseX(field, mouseX) {
    const ratio = Math.max(0, Math.min(1, (mouseX - BAR_TRACK_X) / BAR_TRACK_W));
    return Math.round(field.min + ratio * (field.max - field.min));
}

/**
 * 处理 BAR 滑桿点击：点击轨道/手柄区域直接跳转到对应值，并将该字段标记为"正在拖动"，
 * 后续帧由 updateBarDrag() 持续跟随鼠标实现真正的拖拽（item2：现在不仅能点击，也能拖动）；
 * 数值框本体已改为 DOM <input>（item1），其点击/输入由浏览器原生处理，不需要在这里判断
 * @param {object} field - BAR_FIELDS 中的字段配置
 * @returns {boolean} 是否命中并处理了该 BAR
 */
export function handleBarFieldClick(field) {
    const barTop = field.y + STEPPER_INPUT_H / 2 - BAR_HANDLE_SIZE / 2;
    if (MouseIn(BAR_TRACK_X - BAR_HANDLE_SIZE / 2, barTop, BAR_TRACK_W + BAR_HANDLE_SIZE, BAR_HANDLE_SIZE)) {
        setFieldValue(field, barValueFromMouseX(field, MouseX));
        barDrag.fieldId = field.id;
        return true;
    }

    return false;
}

/**
 * 每帧检测 BAR 滑桿的拖动状态：指针松开时清除拖动标记，拖动中则持续跟随鼠标 X 坐标更新数值
 * 在 drawTextureEditPanel 中调用（每帧执行），与 updateSteppers()/updateTransform() 同一模式
 */
export function updateBarDrag() {
    if (!barDrag.fieldId) return;
    if (!state._pointerDown || state.currentView !== "list" || state.actionSwitchMode === "select" || state.maskEditing || state.playScriptEventsEditing) {
        barDrag.fieldId = null;
        return;
    }
    const field = BAR_FIELDS.find(f => f.id === barDrag.fieldId);
    if (!field) {
        barDrag.fieldId = null;
        return;
    }
    setFieldValue(field, barValueFromMouseX(field, MouseX));
}

/**
 * 绘制"等比"按钮（缩放X/Y 行右侧，坐标固定 1680,680）：锁定/解锁 XY 缩放比例始终一致
 */
export function drawAspectLockButton() {
    const target = getEditTarget();
    const locked = target?.ScaleLocked !== false;
    DrawButton(ASPECT_LOCK_BTN_X, ASPECT_LOCK_BTN_Y, ASPECT_LOCK_BTN_W, ASPECT_LOCK_BTN_H,
        t("editPanel.lock"), locked ? "#4CAF50" : "White", null, null, false);
    if (MouseIn(ASPECT_LOCK_BTN_X, ASPECT_LOCK_BTN_Y, ASPECT_LOCK_BTN_W, ASPECT_LOCK_BTN_H)) {
        const hintX = 1820;
        const hintY = ASPECT_LOCK_BTN_Y + ASPECT_LOCK_BTN_H / 2;
        const lines = [t("editPanel.help_line_4"), t("editPanel.help_line_5")];
        for (let i = 0; i < lines.length; i++) {
            DrawText(lines[i], hintX, hintY - 15 + i * 30, "Yellow", "Black");
        }
    }
}

/**
 * 处理"等比"按钮点击：切换 ScaleLocked 开关；开启的瞬间立即把 ScaleY 同步为 ScaleX，
 * 确保切换的那一刻两者就是一致的，而不是等到下一次修改才生效
 * @returns {boolean} 是否命中并处理了该按钮
 */
export function handleAspectLockButtonClick() {
    if (!MouseIn(ASPECT_LOCK_BTN_X, ASPECT_LOCK_BTN_Y, ASPECT_LOCK_BTN_W, ASPECT_LOCK_BTN_H)) return false;
    const target = getEditTarget();
    if (!target) return true;
    const newLocked = !(target.ScaleLocked !== false);
    target.ScaleLocked = newLocked;
    if (newLocked && target.ScaleX !== target.ScaleY) {
        target.ScaleY = target.ScaleX;
        state._fieldsDirty = true;
    }
    return true;
}

/**
 * 绘制"镜射"行（紧跟在"旋转"字段下方），右侧两个切换按钮：水平 / 垂直
 * 与其余数值字段不同，镜射为布尔开关，不使用 prompt 输入，点击即切换
 */
export function drawMirrorRow() {
    DrawText(t("editPanel.mirror"), 1100, MIRROR_ROW_LABEL_Y, "White", "Gray");

    const target = getEditTarget();
    const mirrorH = target?.MirrorH === true;
    const mirrorV = target?.MirrorV === true;

    DrawButton(MIRROR_H_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H,
        t("editPanel.h_flip"), mirrorH ? "#4CAF50" : "White", null,
        t("editPanel.flip_the_image_horizontally"), false);

    DrawButton(MIRROR_V_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H,
        t("editPanel.v_flip"), mirrorV ? "#4CAF50" : "White", null,
        t("editPanel.flip_the_image_vertically"), false);
}

/**
 * 把悬浮提示放到光标右侧并交给 DrawHoverElements 统一置顶绘制，
 * 避免 BC 原生 DrawButton 向左展开的提示框被左侧 DOM 数值输入框遮挡。
 */
function scheduleRightSideTooltip(text, width = 520) {
    if (!text) return;
    if (typeof DrawHoverElements !== "undefined" && Array.isArray(DrawHoverElements)) {
        DrawHoverElements.push(() => drawHoverTooltip(text, width));
    } else {
        drawHoverTooltip(text, width);
    }
}

/**
 * 绘制「背景移除」开关（镜像行右侧空位，坐标固定 1435,560）。
 * 容差/羽化是全局设置，这里只做每图层开关。
 */
export function drawRemoveBackgroundButton() {
    const enabled = getEditTarget()?.RemoveBackground === true;
    DrawButton(1435, 560, 170, 40, t("editPanel.remove_background"),
        enabled ? "#4CAF50" : "White", null, null, false);
    if (MouseIn(1435, 560, 170, 40)) {
        scheduleRightSideTooltip(t("editPanel.remove_background_help"), 520);
    }
}

/** 绘制「蒙版」入口按钮（背景移除右侧）：已配置蒙版时绿色，点击进入蒙版子页 */
export function drawMaskButton() {
    const configured = isMaskConfigured(getEditTarget());
    DrawButton(MASK_BTN_X, MASK_BTN_Y, MASK_BTN_W, MASK_BTN_H, t("editPanel.mask"),
        configured ? "#4CAF50" : "White", null, null, false);
}

let colorPreviewThrottleTimer = null;
let colorPreviewFinalTimer = null;
let colorPreviewLastRenderAt = 0;

/** 清理颜色拖拽预览计时器并退出降采样模式 */
export function cancelColorPreviewTimers() {
    if (colorPreviewThrottleTimer) {
        clearTimeout(colorPreviewThrottleTimer);
        colorPreviewThrottleTimer = null;
    }
    if (colorPreviewFinalTimer) {
        clearTimeout(colorPreviewFinalTimer);
        colorPreviewFinalTimer = null;
    }
    state._colorPreviewActive = false;
}

function renderCharacterColorPreview(character) {
    if (!character) return;
    if (typeof CharacterLoadCanvas === "function") CharacterLoadCanvas(character);
    else if (typeof CharacterRefresh === "function") CharacterRefresh(character, false, false);
}

export function ensureEditableColorArray(item) {
    if (Array.isArray(item.Color)) {
        return Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => item.Color[i] || "Default");
    }
    if (typeof item.Color === "string" && item.Color.trim()) {
        const parts = item.Color.split(",").map(s => s.trim());
        return Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => parts[i] || "Default");
    }
    return Array(MAX_TEXTURE_COUNT).fill("Default");
}

/**
 * 调度角色画布的颜色预览重绘（供编辑页与道具调色板总览共用）。
 * interactive=true 时启用降采样 + 120ms 节流，并在停手 220ms 后自动补一次高清渲染；
 * interactive=false 时立刻取消节流并执行高清渲染。
 * @param {boolean} [interactive]
 */
export function scheduleCharacterColorPreview(interactive = false) {
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    if (!interactive) {
        cancelColorPreviewTimers();
        colorPreviewLastRenderAt = Date.now();
        renderCharacterColorPreview(C);
        return;
    }

    state._colorPreviewActive = true;
    const now = Date.now();
    const elapsed = now - colorPreviewLastRenderAt;
    if (elapsed >= COLORIZE_PREVIEW_THROTTLE_MS) {
        if (colorPreviewThrottleTimer) {
            clearTimeout(colorPreviewThrottleTimer);
            colorPreviewThrottleTimer = null;
        }
        colorPreviewLastRenderAt = now;
        renderCharacterColorPreview(C);
    } else if (!colorPreviewThrottleTimer) {
        const wait = Math.max(16, COLORIZE_PREVIEW_THROTTLE_MS - elapsed);
        colorPreviewThrottleTimer = setTimeout(() => {
            colorPreviewThrottleTimer = null;
            colorPreviewLastRenderAt = Date.now();
            renderCharacterColorPreview(typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
        }, wait);
    }

    if (colorPreviewFinalTimer) clearTimeout(colorPreviewFinalTimer);
    colorPreviewFinalTimer = setTimeout(() => {
        colorPreviewFinalTimer = null;
        if (colorPreviewThrottleTimer) {
            clearTimeout(colorPreviewThrottleTimer);
            colorPreviewThrottleTimer = null;
        }
        state._colorPreviewActive = false;
        colorPreviewLastRenderAt = Date.now();
        renderCharacterColorPreview(typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    }, COLORIZE_PREVIEW_FINAL_DELAY_MS);
}

/**
 * 在贴图编辑页直接修改指定图层的 item.Color。
 * interactive=true（拖动色盘/连续输入）时启用降采样 + 120ms 节流，并在停手 220ms 后补一次高清渲染；
 * interactive=false（松手/确认/重置）时立刻取消节流并执行高清渲染。
 */
export function applyEditLayerColor(item, textureIndex, rawColor, { interactive = false } = {}) {
    if (!item || !Number.isInteger(textureIndex) || textureIndex < 0 || textureIndex >= MAX_TEXTURE_COUNT) return;
    const parsed = parseHexColor(rawColor);
    const nextColor = parsed ? parsed.hex : "Default";
    const colors = ensureEditableColorArray(item);
    colors[textureIndex] = nextColor;
    item.Color = colors;
    scheduleCharacterColorPreview(interactive);
}

/**
 * 绘制「颜色」行（色盘 + hex 输入 + 原色重置）与「染色模式」行。
 * 位于图层优先级（y=830..870）正下方，可直接改色而无需跳转 BC 调色盘。
 */
export function drawColorizeControls(item, textureIndex) {
    const mode = normalizeColorizeMode(getEditTarget()?.ColorizeMode);
    const layerHex = resolveLayerHexColor(null, item, textureIndex);

    if (!state.actionSwitchMode) {
        DrawText(t("editPanel.color_label"), 1100, COLOR_ROW_LABEL_Y, "White", "Gray");
        DrawButton(COLORIZE_SWATCH_BTN_X, COLORIZE_SWATCH_BTN_Y, COLORIZE_SWATCH_BTN_W, COLORIZE_SWATCH_BTN_H,
            t("editPanel.colorize_default"), layerHex ? "#FFB74D" : "White", null, null, false);
        if (MouseIn(COLORIZE_SWATCH_BTN_X, COLORIZE_SWATCH_BTN_Y, COLORIZE_SWATCH_BTN_W, COLORIZE_SWATCH_BTN_H)) {
            scheduleRightSideTooltip(
                layerHex ? t("editPanel.colorize_swatch_active_help", [layerHex]) : t("editPanel.colorize_swatch_default_help"),
                520
            );
        }
    }

    DrawText(t("editPanel.colorize_mode_label"), 1100, COLORIZE_MODE_ROW_LABEL_Y, "White", "Gray");
    const modeLabel = t("editPanel.colorize_mode", [t(`editPanel.colorize_mode_${mode}`)]);
    const modeColor = mode === "off" ? "#CCCCCC" : (layerHex ? "#4CAF50" : "White");
    DrawButton(COLORIZE_MODE_BTN_X, COLORIZE_MODE_BTN_Y, COLORIZE_MODE_BTN_W, COLORIZE_MODE_BTN_H,
        modeLabel, modeColor, null, null, false);
    if (MouseIn(COLORIZE_MODE_BTN_X, COLORIZE_MODE_BTN_Y, COLORIZE_MODE_BTN_W, COLORIZE_MODE_BTN_H)) {
        scheduleRightSideTooltip(t("editPanel.colorize_mode_help"), 560);
    }
}

/**
 * 处理「颜色」重置按钮与「染色模式」切换按钮点击。
 * @returns {boolean} 是否命中并处理了对应按钮
 */
export function handleColorizeControlsClick(item, textureIndex) {
    if (MouseIn(COLORIZE_MODE_BTN_X, COLORIZE_MODE_BTN_Y, COLORIZE_MODE_BTN_W, COLORIZE_MODE_BTN_H)) {
        const target = getEditTarget();
        if (!target) return true;
        target.ColorizeMode = nextColorizeMode(target.ColorizeMode);
        state._fieldsDirty = true;
        return true;
    }
    if (!state.actionSwitchMode && MouseIn(COLORIZE_SWATCH_BTN_X, COLORIZE_SWATCH_BTN_Y, COLORIZE_SWATCH_BTN_W, COLORIZE_SWATCH_BTN_H)) {
        if (item?.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return true;
        if (resolveLayerHexColor(null, item, textureIndex)) {
            applyEditLayerColor(item, textureIndex, "Default", { interactive: false });
            if (typeof document !== "undefined") {
                const hexEl = document.getElementById(FIELD_COLOR_HEX);
                if (hexEl) hexEl.value = "";
                const pickerEl = document.getElementById(FIELD_COLOR_PICKER);
                if (pickerEl) pickerEl.value = "#ffffff";
            }
            showStatus(t("editPanel.colorize_reset_status", [textureIndex + 1]), "#FFB74D");
        }
        return true;
    }
    return false;
}

/** 绘制「剧本事件」入口按钮（位于「绑紧/解松」正下方）：有绑定时亮绿并显示数量 */
export function drawPlayScriptEventsButton() {
    if (state.actionSwitchMode) return;
    const count = layerPlayScriptEventCount(state.tempTextureData);
    const label = count > 0
        ? t("editPanel.playscript_events_count", [count])
        : t("editPanel.playscript_events");
    const hint = count > 0
        ? layerPlayScriptTooltip(state.tempTextureData).replace(" | ", "\n")
        : t("editPanel.playscript_events_hint");
    DrawButton(PLAYSCRIPT_BTN_X, PLAYSCRIPT_BTN_Y, PLAYSCRIPT_BTN_W, PLAYSCRIPT_BTN_H,
        label, count > 0 ? "#4CAF50" : "White", null, null, false);
    if (MouseIn(PLAYSCRIPT_BTN_X, PLAYSCRIPT_BTN_Y, PLAYSCRIPT_BTN_W, PLAYSCRIPT_BTN_H)) {
        scheduleRightSideTooltip(hint, 560);
    }
}

/**
 * 处理「背景移除」点击：切换当前编辑目标的 RemoveBackground。
 * @returns {boolean} 是否命中并处理了该按钮
 */
export function handleRemoveBackgroundClick() {
    if (!MouseIn(1435, 560, 170, 40)) return false;
    const target = getEditTarget();
    if (!target) return true;
    target.RemoveBackground = target.RemoveBackground !== true;
    state._fieldsDirty = true;
    if (target.RemoveBackground && target.TextureURL) {
        const animation = getAnimatedImage(resolveTextureImageUrl(target.TextureURL), undefined, true);
        if (animation.loaded && animation.isAnimated) {
            showStatus(t("editPanel.remove_background_animated_unsupported"), "#FF9800");
        }
    }
    return true;
}

/**
 * 处理"镜射"行的点击：切换水平/垂直镜射开关
 * @returns {boolean} 是否命中并处理了某个按钮
 */
export function handleMirrorRowClick() {
    const target = getEditTarget();
    if (!target) return false;

    if (MouseIn(MIRROR_H_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H)) {
        target.MirrorH = !(target.MirrorH === true);
        state._fieldsDirty = true;
        return true;
    }

    if (MouseIn(MIRROR_V_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H)) {
        target.MirrorV = !(target.MirrorV === true);
        state._fieldsDirty = true;
        return true;
    }

    return false;
}

/**
 * 绘制"移动"按钮：点击后切换拖拽模式（开启后可在角色预览区域用鼠标/触摸自由拖动图片）
 * 使用 BC 的 MouseX/MouseY 位移，不依赖图片外框或角色渲染矩阵。
 *
 * 悬停说明文字不使用 DrawButton 内置 tooltip（在鼠标位置绘制，长文字会被 X偏移/Y偏移 DOM 输入框遮挡），
 * 改为在按钮右侧固定位置手动绘制，确保始终可见。
 */
export function drawMoveButton() {
    DrawButton(MOVE_BTN_X, MOVE_BTN_Y, MOVE_BTN_W, MOVE_BTN_H,
        t("editPanel.move"), state.isDragMode ? "#4CAF50" : "White", null, null, false);
    // 鼠标悬停时在按钮右侧绘制说明文字（分四行，避免过长遮挡按钮）
    if (MouseIn(MOVE_BTN_X, MOVE_BTN_Y, MOVE_BTN_W, MOVE_BTN_H)) {
        const hintX = 1770;
        const hintY = MOVE_BTN_Y + MOVE_BTN_H / 2;
        const lines = [t("editPanel.help_line_6"), t("editPanel.help_line_7"), t("editPanel.help_line_8"), t("editPanel.help_line_9")];
        for (let i = 0; i < lines.length; i++) {
            DrawText(lines[i], hintX, hintY - 22 + i * 30, "Yellow", "Black");
        }
    }
}

/**
 * 处理"移动"按钮点击：切换拖拽模式开关
 * @returns {boolean} 是否命中并处理了该按钮
 */
export function handleMoveButtonClick() {
    if (!MouseIn(MOVE_BTN_X, MOVE_BTN_Y, MOVE_BTN_W, MOVE_BTN_H)) return false;
    state.freeTransform = false;
    hideTransformOverlay();
    state.isDragMode = !state.isDragMode;
    if (state.isDragMode) state.isScaleDragMode = false;
    state.scaleDrag = null;
    state.dragActive = false;
    state.dragMove = null;
    return true;
}

export function drawScaleDragButton() {
    DrawButton(SCALE_DRAG_BTN_X, SCALE_DRAG_BTN_Y, SCALE_DRAG_BTN_W, SCALE_DRAG_BTN_H,
        t("editPanel.drag"), state.isScaleDragMode ? "#4CAF50" : "White", null, null, false);
    if (MouseIn(SCALE_DRAG_BTN_X, SCALE_DRAG_BTN_Y, SCALE_DRAG_BTN_W, SCALE_DRAG_BTN_H)) {
        const lines = [t("editPanel.help_line_1"), t("editPanel.help_line_2"), t("editPanel.help_line_3")];
        lines.forEach((line, i) => DrawText(line, 1820, SCALE_DRAG_BTN_Y - 2 + i * 30, "Yellow", "Black"));
    }
}

export function handleScaleDragButtonClick() {
    if (!MouseIn(SCALE_DRAG_BTN_X, SCALE_DRAG_BTN_Y, SCALE_DRAG_BTN_W, SCALE_DRAG_BTN_H)) return false;
    state.freeTransform = false;
    hideTransformOverlay();
    state.isScaleDragMode = !state.isScaleDragMode;
    state.scaleDrag = null;
    if (state.isScaleDragMode) {
        state.isDragMode = false;
        state.dragActive = false;
        state.dragMove = null;
    }
    return true;
}

function canDragPreview(target, item) {
    return state._pointerDown && target && item && state.currentView === "list" && !state.maskEditing && !state.playScriptEventsEditing && state.actionSwitchMode !== "select" &&
        MouseX >= 0 && MouseX <= 1000 && MouseY >= 0 && MouseY <= 1000 &&
        (!item.Property?.LockedBy || DialogCanUnlock(CharacterGetCurrent(), item));
}

/** Original 0.5 percent per pixel gesture; lock drives both axes from horizontal movement. */
export function updateScaleDrag() {
    const target = getEditTarget(), item = getLiveTextureItem();
    if (!state.isScaleDragMode || !canDragPreview(target, item)) {
        state.scaleDrag = null;
        return;
    }
    const drag = state.scaleDrag;
    if (!drag) {
        state.scaleDrag = { target, item, x: MouseX, y: MouseY,
            sx: Number.isFinite(Number(target.ScaleX)) ? Number(target.ScaleX) : 100,
            sy: Number.isFinite(Number(target.ScaleY)) ? Number(target.ScaleY) : 100 };
        return;
    }
    if (drag.target !== target || drag.item !== item) { state.scaleDrag = null; return; }
    const dx = (MouseX - drag.x) * SCALE_DRAG_SENSITIVITY;
    const dy = (MouseY - drag.y) * SCALE_DRAG_SENSITIVITY;
    const x = Math.max(0, Math.min(2000, Math.round(drag.sx + dx)));
    const y = target.ScaleLocked !== false ? x : Math.max(0, Math.min(2000, Math.round(drag.sy + dy)));
    if (target.ScaleX !== x || target.ScaleY !== y) {
        target.ScaleX = x; target.ScaleY = y;
        state._fieldsDirty = true;
    }
}

/** Original delta-based movement: dragging anywhere in the preview moves the selected layer. */
export function updateDragMove() {
    const target = getEditTarget(), item = getLiveTextureItem();
    if (!state.isDragMode || !canDragPreview(target, item)) {
        state.dragActive = false;
        state.dragMove = null;
        return;
    }
    const drag = state.dragMove;
    if (!drag) {
        state.dragMove = { target, item, x: MouseX, y: MouseY, offsetX: Number(target.OffsetX) || 0, offsetY: Number(target.OffsetY) || 0 };
        state.dragActive = true;
        return;
    }
    if (drag.target !== target || drag.item !== item) {
        state.dragMove = null;
        state.scaleDrag = null;
        state.dragActive = false;
        return;
    }
    const x = Math.max(-10000, Math.min(10000, Math.round(drag.offsetX + MouseX - drag.x)));
    const y = Math.max(-10000, Math.min(10000, Math.round(drag.offsetY + MouseY - drag.y)));
    if (target.OffsetX !== x || target.OffsetY !== y) {
        target.OffsetX = x;
        target.OffsetY = y;
        state._fieldsDirty = true;
    }
}

/**
 * 步进按钮：每帧检测长按状态并应用加速变更
 * 在 drawTextureEditPanel 中调用（每帧执行）
 * 长按时间越长，步进间隔越短、步长越大
 */
export function updateSteppers() {
    if (!state._pointerDown || state.currentView !== "list" || state.actionSwitchMode === "select" || state.playScriptEventsEditing || (state.maskEditing && state.maskPartSelecting)) {
        stepperPress.fieldId = null;
        return;
    }

    // 检测当前指针位于哪个步进按钮上（item2：旋转/图层优先级 BAR_FIELDS 现与其他数值字段
    // 共用同一套 [-]/[+] 步进按钮布局，一并检测）
    let activeField = null;
    let activeDirection = 0;
    const activeFields = state.maskEditing
        ? MASK_STEPPER_FIELDS
        : [...STEPPER_FIELDS, ...BAR_FIELDS];
    for (const field of activeFields) {
        if (MouseIn(STEPPER_MINUS_X, field.y, STEPPER_BTN_W, STEPPER_BTN_H)) {
            activeField = field;
            activeDirection = -1;
            break;
        }
        if (MouseIn(STEPPER_PLUS_X, field.y, STEPPER_BTN_W, STEPPER_BTN_H)) {
            activeField = field;
            activeDirection = 1;
            break;
        }
    }

    if (!activeField) {
        // 指针移出按钮区域，停止步进
        stepperPress.fieldId = null;
        return;
    }

    const now = Date.now();

    // 新按钮按下：立即应用一次变更
    if (stepperPress.fieldId !== activeField.id || stepperPress.direction !== activeDirection) {
        stepperPress.fieldId = activeField.id;
        stepperPress.direction = activeDirection;
        stepperPress.startTime = now;
        stepperPress.lastUpdate = now;
        applyStepperChange(activeField, activeDirection);
        return;
    }

    // 持续按住：根据按住时长计算步进间隔和步长
    const elapsed = now - stepperPress.startTime;
    // 间隔从 150ms 递减到 40ms（约 3s 后达到最小值）
    const interval = Math.max(40, 150 - elapsed * 0.035);
    // 步长每 300ms 递增 1，上限 50（约 14.7s 达到最大步长）
    const stepMultiplier = Math.min(50, 1 + Math.floor(elapsed / 300));

    if (now - stepperPress.lastUpdate >= interval) {
        applyStepperChange(activeField, activeDirection * stepMultiplier);
        stepperPress.lastUpdate = now;
    }
}

/**
 * 绘制带缩放图标的步进按钮
 * DrawButton 内部用 DrawImage（原始尺寸）画图标，大图标会溢出小按钮
 * 这里先画空白按钮，再用 DrawImageResize 将图标缩放到按钮尺寸
 * @param {number} x - 按钮 X 坐标
 * @param {number} y - 按钮 Y 坐标
 * @param {string} icon - 图标路径
 */
export function drawStepperButton(x, y, icon) {
    DrawButton(x, y, STEPPER_BTN_W, STEPPER_BTN_H, "", "White", null, null);
    DrawImageResize(icon, x + 2, y + 2, STEPPER_BTN_W - 4, STEPPER_BTN_H - 4);
}

/**
 * 初始化编辑面板状态
 * 6 个数值字段（X偏移/Y偏移/缩放/旋转/透明度/图层优先级）均为真实 DOM <input type="number">，
 * 贴图网址为真实 DOM <input type="text">，
 * 这里需要把它们的显示值同步为当前图层的数据，因为 DOM 元素本身在整个对话框期间是复用的
 * （调用方已在调用本函数前将 tempTextureData 设为当前图层的数据副本）
 */
/**
 * BeforeSortLayers 钩子：在 CharacterLoadCanvas 时用 previewPoseMapping 覆盖 DrawPoseMapping
 * 仅影响本地渲染，不修改 ActivePoseMapping，不同步服务器
 */
const POSE_HOOK_NAME = "SCA_PosePreview";

export function registerPoseHook() {
    const C = CharacterGetCurrent();
    if (!C) return;
    state.previewPoseMapping = null;
    C.RegisterHook("BeforeSortLayers", POSE_HOOK_NAME, () => {
        if (state.previewPoseMapping) {
            // item6：完全替换而非与 C.DrawPoseMapping 合并--setPreviewPose 生成的
            // previewPoseMapping 本身已是一份完整映射（全身姿势时只含 BodyFull，
            // 手部/腿部分类刻意不存在，代表"没有姿势"）。若改用展开合并（{...C.DrawPoseMapping,
            // ...previewPoseMapping}），旧的 BodyUpper/BodyLower 键不会被合并操作删除，
            // 导致切到"仰卧"/"四肢着地"后手脚仍残留旧姿势
            C.DrawPoseMapping = { ...state.previewPoseMapping };
        }
    });
}

export function unregisterPoseHook() {
    const C = CharacterGetCurrent();
    if (!C) return;
    C.UnregisterHook("BeforeSortLayers", POSE_HOOK_NAME);
    state.previewPoseMapping = null;
    // 重新加载画布以恢复原始姿势渲染
    CharacterLoadCanvas(C);
}

/**
 * 本地切换预览姿势：仅修改 previewPoseMapping，触发 CharacterLoadCanvas 重绘
 * 不修改 ActivePoseMapping，不同步服务器
 */
export function setPreviewPose(poseName) {
    const C = CharacterGetCurrent();
    if (!C) return;
    const newPose = PoseRecord[poseName];
    if (!newPose) return;

    if (newPose.Category === "BodyFull") {
        // 全身姿势（如"仰卧"/"四肢着地"）：替换整个映射，只保留 BodyFull 一项，
        // 刻意不包含 BodyUpper/BodyLower -- 手部/腿部没有姿势（item6）
        state.previewPoseMapping = { [newPose.Category]: newPose.Name };
    } else {
        // 非全身姿势：基于当前预览映射（保留其他分类的选择），清理 BodyFull
        const current = state.previewPoseMapping || C.ActivePoseMapping || {};
        const baseMapping = { ...current };
        for (const [category, name] of Object.entries(baseMapping)) {
            const pose = PoseRecord[name];
            if (!pose || !pose.AllowMenu || pose.Category === "BodyFull") {
                delete baseMapping[category];
            }
        }
        // item6：从"仰卧"/"四肢着地"切回一般姿势时，手部/腿部分类此前完全没有姿势
        // （上面的过滤只会删除 BodyFull，不会补回 BodyUpper/BodyLower），
        // 此时预设为 基础手势(BaseUpper) + 站立(BaseLower)，避免分类缺失导致渲染异常
        if (!baseMapping.BodyUpper) baseMapping.BodyUpper = "BaseUpper";
        if (!baseMapping.BodyLower) baseMapping.BodyLower = "BaseLower";
        baseMapping[newPose.Category] = newPose.Name;
        state.previewPoseMapping = baseMapping;
    }

    // 触发重绘（BeforeSortLayers 钩子会应用 previewPoseMapping 到 DrawPoseMapping）
    CharacterLoadCanvas(C);
}

export function createEditInputs(texture) {
    state._fieldsDirty = false;
    resetActionState();
    state.maskEditing = false;
    state.playScriptEventsEditing = false;
    state.maskEditSource = null;
    state.maskPartSelecting = false;
    state.maskAutoConvertPending = false;
    state.maskTextureGeometry = null;
    state.returnToMaskAfterTrust = false;
    // 重置动作编辑状态：进入新图层编辑时默认当前姿势视角
    state.actionEditing = null;
    state.poseViewMode = true;
    state.lastPoseKey = null; // 下一帧 drawTextureEditPanel 会检测到变化并自动切换

    // 注册 BeforeSortLayers 钩子：在 CharacterLoadCanvas 时覆盖 DrawPoseMapping
    // 实现本地预览姿势（不修改 ActivePoseMapping，不同步服务器）
    registerPoseHook();

    // 图层优先级：读取 item.Property.OverridePriority，与 BC 原生 Layering 界面同步
    const item = getLiveTextureItem();
    const layerName = LAYER_NAMES[state.currentEditTexture];
    const op = item?.Property?.OverridePriority;
    let priorityValue = 50;
    if (typeof op === "number") {
        priorityValue = op;
    } else if (op && typeof op[layerName] === "number") {
        priorityValue = op[layerName];
    }
    state.tempPriority = priorityValue;
    state.originalOverridePriority = op !== undefined ? JSON.parse(JSON.stringify(op)) : undefined;

    // 存储的动作条目是差量（缺省字段继承全局）；进入编辑前补齐全局当前值，
    // 让面板读值与预览直接拿到生效值。保存时会再次压缩回差量。
    expandStoredActionSettings();
}

/** 用全局当前值与默认值补齐 ActionSettings 中缺省的字段（仅作用于编辑期 tempTextureData） */
function expandStoredActionSettings() {
    const settings = state.tempTextureData?.ActionSettings;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) return;
    for (const [key, entry] of Object.entries(settings)) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        const enabled = entry.enabled === true;
        settings[key] = { ...inheritGlobalFields(enabled), ...entry, enabled };
    }
}

/**
 * 绘制编辑面板
 */
export function drawTextureEditPanel(item, textureIndex, data) {
    // 动作选择页面：只绘制选择页面
    if (state.actionSwitchMode === "select") {
        drawActionSwitchPage();
        return;
    }

    // 初始化步进按钮事件监听（仅一次），并在每帧检测长按状态
    // 放在最前面：先应用步进变更，再由下方的 tempTextureData 检测检测变更并刷新预览
    setupStepperListeners();
    updateSteppers();
    // "移动"拖拽模式：每帧检测鼠标/触摸拖拽状态，实时更新 OffsetX/OffsetY
    updateDragMove();
    updateScaleDrag();
    // BAR 滑桿（旋转/图层优先级）拖动状态
    updateBarDrag();


    // 检测姿势变化：角色姿势改变时自动切换编辑目标（仅正常编辑模式）
    // 用 lastPoseKey 追踪实际姿势变化，而非 actionEditing（actionEditing 为 null 时也需要检测）
    if (!state.actionSwitchMode) {
        const C = CharacterGetCurrent();
        const currentPoseKey = getPoseKey(C?.DrawPose);
        if (state.lastPoseKey !== currentPoseKey) {
            state.lastPoseKey = currentPoseKey;
            // switchPose 会检查新姿势是否有 enabled 的独立配置：
            // 有则切换到姿势编辑，无则切回全局编辑
            switchPose(currentPoseKey);
        }
    }

    if (state.tempTextureData) {
        // X偏移/Y偏移/缩放/旋转/透明度/图层优先级/贴图网址：均由 stepper 按钮或 prompt 点击
        // 直接写入 tempTextureData / tempPriority，并将 _fieldsDirty 置为 true，这里统一同步
        if (state._fieldsDirty) {
            state._fieldsDirty = false;

            if (!item.Property) item.Property = { Textures: [] };
            if (!item.Property.Textures) item.Property.Textures = [];

            const previousUrl = item.Property.Textures[textureIndex]?.TextureURL || "";
            const newUrl = state.tempTextureData.TextureURL || "";
            const urlChanged = previousUrl !== newUrl;

            // 全局视角：临时禁用所有动作配置，强制使用全局渲染
            // 当前姿势视角 / 正在编辑某个动作：保留 ActionSettings，渲染跟随生效开关或强制预览
            const renderData = JSON.parse(JSON.stringify(state.tempTextureData));
            if (!state.actionEditing && !state.poseViewMode && renderData.ActionSettings) {
                for (const key of Object.keys(renderData.ActionSettings)) {
                    renderData.ActionSettings[key].enabled = false;
                }
            }
            item.Property.Textures[textureIndex] = renderData;

            // 图层优先级：全局值写入 item.Property.OverridePriority，与 BC 原生 Layering 界面同步；
            // 动作独立配置的 LayerPriority 随 ActionSettings 一起保存，不覆盖全局 Map
            const layerName = LAYER_NAMES[textureIndex];
            if (!state.actionEditing) {
                if (typeof item.Property.OverridePriority !== "object" || item.Property.OverridePriority === null) {
                    item.Property.OverridePriority = {};
                }
                item.Property.OverridePriority[layerName] = state.tempPriority;
            }

            // 标记需要刷新（不直接调用 CharacterRefresh，由下方节流逻辑统一处理）
            state._pendingTextureRefresh = true;

            // URL 变化时预加载图片（CORS 安全），加载完成后触发一次刷新
            if (urlChanged && isUrlAllowed(newUrl)) {
                const entry = getCorsImage(newUrl, undefined, true);
                if (!entry.loaded) {
                    const C = CharacterGetCurrent();
                    // 用 onReady 而不是绑定当前 img 的 load：超时重试会换一个新的 <img>，
                    // 旧元素上的监听不会再触发。
                    getCorsImage(newUrl, () => {
                        if (entry.failed) return;
                        Logger.info(`[ShuangAssets] 图片加载完成: ${newUrl.substring(0, 50)}...`);
                        if (C) CharacterRefresh(C, false, false);
                    }, true);
                }
            }

            // 批量编辑页面：统一配置同步 -- 将当前动作的配置复制到所有其他动作
            if (state.actionSwitchMode === "special" && state.actionComboList.length > 1 && state.actionEditing) {
                const srcConfig = state.tempTextureData?.ActionSettings?.[state.actionEditing];
                if (srcConfig) {
                    for (const comboKey of state.actionComboList) {
                        if (comboKey !== state.actionEditing && state.tempTextureData.ActionSettings?.[comboKey]) {
                            // 复制全部字段，保留各自的 enabled 状态
                            const destEnabled = state.tempTextureData.ActionSettings[comboKey].enabled;
                            Object.assign(state.tempTextureData.ActionSettings[comboKey], srcConfig);
                            state.tempTextureData.ActionSettings[comboKey].enabled = destEnabled;
                        }
                    }
                }
            }
        }

        // 节流刷新：限制 CharacterRefresh 调用频率
        // GLDraw2DCanvas hook 已修复 WebGL 纹理泄漏，可安全进行实时预览
        // 拖拽中（移动/缩放/BAR滑桿）使用更短的间隔（TEXTURE_DRAG_REFRESH_INTERVAL），让预览更跟手；
        // 其余情况（如 stepper 长按）维持原本较保守的间隔，避免长按加速时刷新过于频繁
        if (state._pendingTextureRefresh) {
            const now = Date.now();
            const isDragging = state.transformDragging || state.maskTransformDragging || state.dragActive || !!state.scaleDrag || !!barDrag.fieldId;
            const interval = isDragging ? TEXTURE_DRAG_REFRESH_INTERVAL : TEXTURE_REFRESH_INTERVAL;
            if (now - state._lastTextureRefresh >= interval) {
                const C = CharacterGetCurrent();
                if (C) CharacterRefresh(C, false, false);
                state._lastTextureRefresh = now;
                state._pendingTextureRefresh = false;
            }
        }
    }

    // 底部：批量编辑页面用动作选择器；正常编辑用姿势信息栏 + 批量配置入口
    if (state.maskEditing) {
        drawMaskEditPage(getEditTarget());
        if (state.actionSwitchMode === "special") drawComboSelector();
        else drawPoseBar();
        return;
    }

    if (state.playScriptEventsEditing) {
        drawLayerPlayScriptEventsPage(item, textureIndex);
        return;
    }

    if (state.actionSwitchMode === "special") {
        drawComboSelector();
    } else {
        drawPoseBar();
    }

    // 标题
    if (state.actionSwitchMode === "special") {
        DrawText(t("editPanel.batch_edit"), 1500, 360, "White", "Gray");
    } else {
        DrawText(t("editPanel.edit_layer", [textureIndex + 1]), 1500, 360, "White", "Gray");
        // 说明文字：id2 (1270.42,385,470,40) -> 中心点 (1505,405)
        DrawText(t("editPanel.auto_previews_on_change_press_to_return"), 1505, 405, "Yellow", "Black");
    }

    // 贴图：id9 标签 (1000,435,200,40) -> 中心 (1100,455)；网址框现为真实 DOM <input type="text">
    // （createEditPanelDomInputs/positionEditPanelInputs），可直接输入网址，不再需要弹窗（item1）
    DrawText(t("editPanel.image"), 1100, 455, "White", "Gray");
    // 信任按钮：id15 (1730,435,100,40)，与贴图 URL 同一行，固定位置显示，不随其他字段变化
    const currentUrl = getEditTarget()?.TextureURL || "";
    if (currentUrl && !isDomainInWhitelist(currentUrl)) {
        const domain = extractDomain(currentUrl);
        if (domain) {
            DrawButton(1730, 435, 100, 40, t("editPanel.trust"), "#6F1F1F", null,
                t("editPanel.add_this_image_s_domain_to_the_trusted_whitelist"), false);
        }
    }

    // "移动"按钮：坐标固定 (1435,510,150,40)。开启拖拽模式后，可在左侧角色预览区域按住鼠标/触摸自由拖动图片
    drawMoveButton();
    drawScaleDragButton();
    DrawButton(1555, 510, 150, 40, t("editPanel.free_transform"), state.freeTransform ? "#4CAF50" : "White", null, null, false);
    updateTransformOverlay(getEditTarget());

    // X偏移/Y偏移/缩放X/缩放Y/透明度：绘制文字标签 + 左右步进按钮 + canvas 数值框（点击 prompt 输入，item1）
    for (const field of STEPPER_FIELDS) {
        DrawText(L(field.labelCn, field.labelEn), 1100, field.labelY, "White", "Gray");
        drawStepperButton(STEPPER_MINUS_X, field.y, "Icons/Minus.png");
        drawStepperButton(STEPPER_PLUS_X, field.y, "Icons/Plus.png");
    }

    // 等比按钮与缩放拖移按钮并排。

    drawAspectLockButton();

    // 旋转 / 图层优先级：BAR 滑桿（方形手柄，item3+item4）
    for (const field of BAR_FIELDS) {
        DrawText(L(field.labelCn, field.labelEn), 1100, field.labelY, "White", "Gray");
        drawStepperButton(STEPPER_MINUS_X, field.y, "Icons/Minus.png");
        drawStepperButton(STEPPER_PLUS_X, field.y, "Icons/Plus.png");
        drawBarField(field);
    }

    // 镜射（水平/垂直）：紧跟在"旋转"字段下方的一整行，右侧两个切换按钮
    drawMirrorRow();
    drawRemoveBackgroundButton();
    drawMaskButton();
    drawColorizeControls(item, textureIndex);
    drawPlayScriptEventsButton();

    // 确认保存 / 删除此贴图（仅正常编辑模式，批量编辑页面有自己的"保存并返回"按钮）
    if (!state.actionSwitchMode) {
        // 确认保存：id13 (1885,135,90,90)
        DrawButton(1885, 135, 90, 90, "", "White", "Icons/Accept.png",
            t("editPanel.save_this_layer_back_to_list"));
        // 删除此贴图：id14 (1885,245,90,90)，不染色，与其他图标按钮一致使用白底
        DrawButton(1885, 245, 90, 90, "", "White", "Icons/Trash.png",
            t("editPanel.delete_this_layer"), false);
    }
}

/**
 * 处理编辑点击
 */
export function handleTextureEditClick(item, textureIndex, data) {
    // 动作选择页面：优先处理点击并跳过正常编辑面板
    if (state.actionSwitchMode === "select") {
        handleActionSwitchClick();
        return;
    }

    // 批量编辑页面：先处理动作选择器/启用开关，未命中则继续处理编辑字段
    if (state.actionSwitchMode === "special") {
        if (handleActionSpecialConfigClick()) {
            return;
        }
        // Fall through to normal edit field handling
    }

    // 姿势信息栏（仅正常编辑模式）
    if (!state.actionSwitchMode) {
        if (handlePoseBarClick()) return;
    }

    if (state.maskEditing) {
        handleMaskEditClick(item, textureIndex, getEditTarget());
        return;
    }

    if (state.playScriptEventsEditing) {
        handleLayerPlayScriptEventsClick(item, textureIndex);
        return;
    }

    // 可信域名按钮（与贴图 URL 同一行，固定位置，不随其他字段变化）
    const currentUrl = getEditTarget()?.TextureURL || "";
    if (currentUrl && !isDomainInWhitelist(currentUrl)) {
        const domain = extractDomain(currentUrl);
        if (domain && MouseIn(1730, 435, 100, 40)) {
            state.pendingDomainToAdd = domain;
            state.currentView = "addDomainConfirm";
            state.currentEditTexture = -1;
            state.tempTextureData = null;
            state.originalOverridePriority = undefined;
            state._pendingTextureRefresh = false;
            resetActionState();
            unregisterPoseHook();
            resetDragState();
            return;
        }
    }

    // "移动"按钮：点击切换拖拽模式
    if (MouseIn(1555, 510, 150, 40)) {
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        const enable = !state.freeTransform;
        resetDragState();
        state.freeTransform = enable;
        state._pendingTextureRefresh = true;
        if (!enable) hideTransformOverlay();
        return;
    }
    if (handleScaleDragButtonClick()) return;
    if (handleMoveButtonClick()) {
        return;
    }

    // 缩放X/Y 行右侧："拖移"缩放拖拽按钮 / "等比"锁定按钮（item2）
    if (handleAspectLockButtonClick()) {
        return;
    }

    // 旋转 / 图层优先级：BAR 滑桿，点击轨道/手柄跳转取值并开始拖动
    for (const field of BAR_FIELDS) {
        if (handleBarFieldClick(field)) {
            return;
        }
    }

    // 镜射（水平/垂直）：点击切换开关
    if (handleMirrorRowClick()) {
        return;
    }

    // 背景移除：切换当前图层是否自动去背
    if (handleRemoveBackgroundClick()) {
        return;
    }

    // 颜色后处理模式与色块重置
    if (handleColorizeControlsClick(item, textureIndex)) {
        return;
    }

    // 蒙版：进入蒙版子页（普通编辑与批量动作编辑均可配置）
    if (MouseIn(MASK_BTN_X, MASK_BTN_Y, MASK_BTN_W, MASK_BTN_H)) {
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        resetDragState();
        hideTransformOverlay();
        state.maskEditing = true;
        state.maskEditSource = null;
        state.maskPartSelecting = false;
        state.maskAutoConvertPending = true;
        return;
    }

    // 剧本事件：进入图层剧本事件子页（仅正常编辑模式）
    if (!state.actionSwitchMode && MouseIn(PLAYSCRIPT_BTN_X, PLAYSCRIPT_BTN_Y, PLAYSCRIPT_BTN_W, PLAYSCRIPT_BTN_H)) {
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        resetDragState();
        hideTransformOverlay();
        state.playScriptEventsEditing = true;
        return;
    }

    // 删除此贴图（仅正常编辑模式）：清空槽位而非移除，保持其他槽位的渲染优先级不变
    if (!state.actionSwitchMode && MouseIn(1885, 245, 90, 90)) {
        item.Property.Textures[textureIndex] = null;
        trimTrailingNulls(item.Property.Textures);
        if (Array.isArray(item.Color) && textureIndex < item.Color.length) {
            item.Color[textureIndex] = "Default";
        }
        cancelColorPreviewTimers();
        state.currentEditTexture = -1;
        state.tempTextureData = null;
        state.originalEditLayerColor = undefined;
        state.originalOverridePriority = undefined;
        state._pendingTextureRefresh = false;
        state.currentListPage = 0;
        resetActionState();
        unregisterPoseHook();
        resetDragState();
        syncItemToServer(item);
        const C = CharacterGetCurrent();
        if (C) CharacterRefresh(C, false, false);
        return;
    }

    // 确认保存（仅正常编辑模式）
    if (!state.actionSwitchMode && MouseIn(1885, 135, 90, 90)) {
        // 深拷贝 tempTextureData（保留 ActionSettings 结构），再逐字段清理类型。
        // 用 Number.isFinite 判断而非 `|| 后备值`：Scale=0（完全缩小）、Opacity=0（全透明）
        // 都是合法的有效值，用 `||` 会把它们误判成「没填」而强制拉回默认值
        const toIntOr = (val, fallback) => {
            const n = parseInt(val, 10);
            return Number.isFinite(n) ? n : fallback;
        };
        const finalTexture = JSON.parse(JSON.stringify(state.tempTextureData));
        // Clean up: ensure numeric fields are numbers, booleans are booleans
        finalTexture.TextureURL = String(state.tempTextureData?.TextureURL?.trim() || "");
        finalTexture.OffsetX = toIntOr(state.tempTextureData?.OffsetX, 0);
        finalTexture.OffsetY = toIntOr(state.tempTextureData?.OffsetY, 0);
        finalTexture.ScaleX = toIntOr(state.tempTextureData?.ScaleX, 100);
        finalTexture.ScaleY = toIntOr(state.tempTextureData?.ScaleY, 100);
        finalTexture.ScaleLocked = state.tempTextureData?.ScaleLocked !== false;
        finalTexture.Rotation = Math.max(-360, Math.min(360, toIntOr(state.tempTextureData?.Rotation, 0)));
        finalTexture.Opacity = Math.max(0, Math.min(100, toIntOr(state.tempTextureData?.Opacity, 100)));
        finalTexture.MirrorH = state.tempTextureData?.MirrorH === true;
        finalTexture.MirrorV = state.tempTextureData?.MirrorV === true;
        finalTexture.RemoveBackground = state.tempTextureData?.RemoveBackground === true;
        finalTexture.ColorizeMode = normalizeColorizeMode(state.tempTextureData?.ColorizeMode);
        finalTexture.MaskURL = String(state.tempTextureData?.MaskURL?.trim() || "");
        finalTexture.MaskMode = state.tempTextureData?.MaskMode === "cut" ? "cut" : "keep";
        const maskSources = resolveMaskSources(state.tempTextureData);
        const storedMaskParts = normalizeMaskParts(state.tempTextureData?.MaskParts);
        const maskParts = storedMaskParts.length ? storedMaskParts : resolveMaskParts(state.tempTextureData);
        finalTexture.MaskSources = normalizeMaskSources(maskSources);
        finalTexture.MaskSourceTransforms = normalizeMaskSourceTransforms(state.tempTextureData?.MaskSourceTransforms);
        finalTexture.MaskParts = normalizeMaskParts(maskParts);
        finalTexture.MaskShape = legacyMaskShapeForSources(maskSources, maskParts);
        finalTexture.MaskPoints = normalizeMaskPoints(state.tempTextureData?.MaskPoints);
        if (maskSources.includes(MASK_SOURCE_CUSTOM) && finalTexture.MaskPoints.length >= 3) {
            const customSize = normalizeMaskShapeSize(
                state.tempTextureData?.MaskShapeWidth,
                state.tempTextureData?.MaskShapeHeight,
                finalTexture.MaskPoints
            );
            finalTexture.MaskShapeWidth = customSize.width;
            finalTexture.MaskShapeHeight = customSize.height;
        } else {
            finalTexture.MaskShapeWidth = 0;
            finalTexture.MaskShapeHeight = 0;
        }
        finalTexture.MaskFollowTexture = state.tempTextureData?.MaskFollowTexture !== false;
        finalTexture.MaskOffsetX = Math.max(-10000, Math.min(10000, toIntOr(state.tempTextureData?.MaskOffsetX, 0)));
        finalTexture.MaskOffsetY = Math.max(-10000, Math.min(10000, toIntOr(state.tempTextureData?.MaskOffsetY, 0)));
        finalTexture.MaskScaleX = Math.max(0, Math.min(2000, toIntOr(state.tempTextureData?.MaskScaleX, 100)));
        finalTexture.MaskScaleY = Math.max(0, Math.min(2000, toIntOr(state.tempTextureData?.MaskScaleY, 100)));
        finalTexture.MaskScaleLocked = state.tempTextureData?.MaskScaleLocked !== false;
        finalTexture.MaskRotation = Math.max(-360, Math.min(360, toIntOr(state.tempTextureData?.MaskRotation, 0)));
        finalTexture.MaskMirrorH = state.tempTextureData?.MaskMirrorH === true;
        finalTexture.MaskMirrorV = state.tempTextureData?.MaskMirrorV === true;
        // Preserve Visible & PlayScriptEvents
        const existing = item.Property.Textures[textureIndex];
        finalTexture.Visible = (existing && existing.Visible !== undefined) ? existing.Visible : true;
        finalTexture.PlayScriptEvents = sanitizePlayScriptEvents(state.tempTextureData?.PlayScriptEvents, true);
        // 动作配置只保存与全局不同的字段（缺省字段渲染时继承全局），避免每层重复存整份全局快照
        finalTexture.ActionSettings = compactActionSettings(finalTexture, { globalPriority: state.tempPriority });

        // 追踪字段
        const mn = typeof Player?.MemberNumber === "number" ? Player.MemberNumber : 0;
        // TextureURLSource: 仅当 URL 变更时才更新（来源方变了）
        if (finalTexture.TextureURL !== (state.originalEditTexture?.TextureURL || "")) {
            finalTexture.TextureURLSource = mn;
        } else if (existing) {
            // URL 未变，保留原来的来源方
            finalTexture.TextureURLSource = existing.TextureURLSource || 0;
        }
        finalTexture.CurrentConfigurator = mn;

        if (!item.Property) item.Property = { Textures: [] };
        if (!item.Property.Textures) item.Property.Textures = [];

        item.Property.Textures[textureIndex] = finalTexture;

        // 图层优先级：写入 item.Property.OverridePriority，与 BC 原生 Layering 界面同步
        const layerName = LAYER_NAMES[textureIndex];
        if (typeof item.Property.OverridePriority !== "object" || item.Property.OverridePriority === null) {
            item.Property.OverridePriority = {};
        }
        item.Property.OverridePriority[layerName] = state.tempPriority;

        // 立即同步到服务器
        cancelColorPreviewTimers();
        syncItemToServer(item);

        state.currentEditTexture = -1;
        state.tempTextureData = null;
        state.originalEditLayerColor = undefined;
        state.originalOverridePriority = undefined;
        state._pendingTextureRefresh = false;
        state.currentListPage = Math.floor(textureIndex / TEXTURES_PER_PAGE);
        resetActionState();
        unregisterPoseHook();
        resetDragState();
        const C = CharacterGetCurrent();
        if (C) CharacterRefresh(C, false, false);
        return;
    }
}
