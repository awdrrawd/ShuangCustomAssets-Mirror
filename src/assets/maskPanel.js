/**
 * 自定义贴图道具 - 图层蒙版子页
 * 负责蒙版页面绘制与点击；所有字段仍写入 state.tempTextureData（当前编辑目标），
 * 修改即时生效，随图层编辑页的保存一起同步服务器。
 */

import { t, L } from "../i18n/index.js";
import { state } from "./state.js";
import {
    FIELD_MASK_URL,
    STEPPER_BTN_W, STEPPER_BTN_H, STEPPER_MINUS_X, STEPPER_PLUS_X,
    MASK_MODE_KEEP_X, MASK_MODE_CUT_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
    MASK_SHAPE_Y, MASK_SHAPE_START_X, MASK_SHAPE_BTN_W, MASK_SHAPE_BTN_H, MASK_SHAPE_GAP,
    MASK_PARTS_BTN_X, MASK_PARTS_BTN_Y, MASK_PARTS_BTN_W, MASK_PARTS_BTN_H,
    MASK_PART_GRID_X, MASK_PART_GRID_Y, MASK_PART_BTN_W, MASK_PART_BTN_H,
    MASK_PART_GRID_GAP_X, MASK_PART_GRID_GAP_Y,
    MASK_PARTS_HINT_Y, MASK_PARTS_HINT2_Y, MASK_PARTS_STATUS_Y,
    MASK_PARTS_BACK_X, MASK_PARTS_BACK_Y, MASK_PARTS_BACK_W, MASK_PARTS_BACK_H,
    MASK_TARGET_BTN_X, MASK_TARGET_BTN_Y, MASK_TARGET_BTN_W, MASK_TARGET_BTN_H,
    MASK_URL_BOX_Y, MASK_TRUST_X, MASK_TRUST_Y, MASK_TRUST_W, MASK_TRUST_H,
    MASK_CUSTOM_BTN_X, MASK_CUSTOM_BTN_Y, MASK_CUSTOM_BTN_W, MASK_CUSTOM_BTN_H,
    MASK_FOLLOW_X, MASK_FOLLOW_Y, MASK_FOLLOW_W, MASK_FOLLOW_H,
    MASK_STATUS_Y, MASK_HINT_START_Y, MASK_HINT_STEP,
    MASK_LOCK_BTN_X, MASK_LOCK_BTN_Y, MASK_LOCK_BTN_W, MASK_LOCK_BTN_H,
    MASK_MIRROR_H_X, MASK_MIRROR_V_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H,
    MASK_CLEAR_X, MASK_CLEAR_Y, MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H,
    MASK_STEPPER_FIELDS,
    barDrag, stepperPress
} from "./constants.js";
import { getMaskImage } from "./textureReadiness.js";
import { isDomainInWhitelist, extractDomain } from "./settings.js";
import {
    MASK_SHAPE_IMAGE, MASK_SHAPE_CUSTOM, MASK_SHAPE_BODY_UPPER, MASK_SHAPE_BODY_LOWER,
    MASK_SHAPE_THIGH, MASK_SHAPE_CALF,
    MASK_PART_HEAD, MASK_PART_ARMS_LEFT, MASK_PART_ARMS_RIGHT,
    MASK_PART_HANDS_LEFT, MASK_PART_HANDS_RIGHT, MASK_PART_FEET, MASK_PART_HIPS,
    MASK_PART_THIGH_LEFT, MASK_PART_THIGH_RIGHT, MASK_PART_CALF_LEFT, MASK_PART_CALF_RIGHT,
    MASK_PART_FEET_LEFT, MASK_PART_FEET_RIGHT,
    MASK_SOURCE_IMAGE, MASK_SOURCE_CUSTOM, MASK_SOURCE_BODY,
    normalizeMaskPoints, resolveMaskParts, resolveMaskPlan, resolveMaskSources,
    toggleMaskPartSelection, defaultMaskSourceTransform,
} from "@lib/textureMask.mjs";
import {
    ensureMaskIndependent, setMaskSources, applyMaskPartsPreset,
    initializeDefaultCustomMask, clearMaskConfig, setMaskSourceTransform,
    getMaskTransformFields, getSelectedMaskSource, selectNextMaskSource,
    ensureMaskSourceTransformEntry, prepareMaskTransformEdit, getDefaultCustomMaskTransform
} from "./maskTransform.js";
import {
    updateMaskOverlay, hideMaskOverlay, beginMaskShapeDraw, cancelMaskShapeDraw,
    finishMaskShapeDraw, isMaskShapeDrawing
} from "./maskOverlay.js";

const MASK_STATUS_KEYS = {
    none: "editPanel.mask_status_none",
    loading: "editPanel.mask_status_loading",
    ready: "editPanel.mask_status_ready",
    failed: "editPanel.mask_status_failed",
    untrusted: "editPanel.mask_status_untrusted",
    too_large: "editPanel.mask_status_too_large",
    unavailable: "editPanel.mask_status_unavailable"
};

const SHAPE_BUTTONS = [
    { source: MASK_SOURCE_IMAGE, labelKey: "editPanel.mask_shape_image" },
    { source: MASK_SOURCE_CUSTOM, labelKey: "editPanel.mask_shape_custom" },
    { source: MASK_SOURCE_BODY, labelKey: "editPanel.mask_shape_body_parts" }
];

/** 身体部位多选页：4 列分层布局（row 0 顶层，以下为包含的子部位及左右拆分）。 */
const BODY_PART_OPTIONS = [
    { key: MASK_PART_HEAD, labelKey: "editPanel.mask_part_head", row: 0, col: 0 },
    { key: MASK_SHAPE_BODY_UPPER, labelKey: "editPanel.mask_shape_body_upper", row: 0, col: 1 },
    { key: MASK_PART_ARMS_LEFT, labelKey: "editPanel.mask_part_arms_left", row: 1, col: 0 },
    { key: MASK_PART_HANDS_LEFT, labelKey: "editPanel.mask_part_hands_left", row: 1, col: 1 },
    { key: MASK_PART_ARMS_RIGHT, labelKey: "editPanel.mask_part_arms_right", row: 1, col: 2 },
    { key: MASK_PART_HANDS_RIGHT, labelKey: "editPanel.mask_part_hands_right", row: 1, col: 3 },
    { key: MASK_SHAPE_BODY_LOWER, labelKey: "editPanel.mask_shape_body_lower", row: 2, col: 0 },
    { key: MASK_PART_HIPS, labelKey: "editPanel.mask_part_hips", row: 2, col: 1 },
    { key: MASK_SHAPE_THIGH, labelKey: "editPanel.mask_shape_thigh", row: 3, col: 1 },
    { key: MASK_PART_THIGH_LEFT, labelKey: "editPanel.mask_part_thigh_left", row: 3, col: 2 },
    { key: MASK_PART_THIGH_RIGHT, labelKey: "editPanel.mask_part_thigh_right", row: 3, col: 3 },
    { key: MASK_SHAPE_CALF, labelKey: "editPanel.mask_shape_calf", row: 4, col: 1 },
    { key: MASK_PART_CALF_LEFT, labelKey: "editPanel.mask_part_calf_left", row: 4, col: 2 },
    { key: MASK_PART_CALF_RIGHT, labelKey: "editPanel.mask_part_calf_right", row: 4, col: 3 },
    { key: MASK_PART_FEET, labelKey: "editPanel.mask_part_feet", row: 5, col: 1 },
    { key: MASK_PART_FEET_LEFT, labelKey: "editPanel.mask_part_feet_left", row: 5, col: 2 },
    { key: MASK_PART_FEET_RIGHT, labelKey: "editPanel.mask_part_feet_right", row: 5, col: 3 }
];

function maskStatusText(mask) {
    return t(MASK_STATUS_KEYS[mask?.state] || "editPanel.mask_status_failed");
}

function maskStatusColor(maskState) {
    if (maskState === "ready") return "#4CAF50";
    if (maskState === "loading") return "#FFB74D";
    if (maskState === "none") return "White";
    if (maskState === "unavailable") return "#FF9800";
    return "#FF6B6B";
}

export function isMaskConfigured(target) {
    return resolveMaskPlan(target).configured;
}

function shapeButtonX(index) {
    return MASK_SHAPE_START_X + index * (MASK_SHAPE_BTN_W + MASK_SHAPE_GAP);
}

function selectedParts(target) {
    return resolveMaskParts(target);
}

function partLabel(key) {
    const option = BODY_PART_OPTIONS.find(item => item.key === key);
    return option ? t(option.labelKey) : key;
}

function partGridRect(option) {
    return {
        x: MASK_PART_GRID_X + option.col * (MASK_PART_BTN_W + MASK_PART_GRID_GAP_X),
        y: MASK_PART_GRID_Y + option.row * (MASK_PART_BTN_H + MASK_PART_GRID_GAP_Y),
        w: MASK_PART_BTN_W,
        h: MASK_PART_BTN_H
    };
}

function drawMaskStepperButton(x, y, icon) {
    DrawButton(x, y, STEPPER_BTN_W, STEPPER_BTN_H, "", "White", null, null);
    DrawImageResize(icon, x + 2, y + 2, STEPPER_BTN_W - 4, STEPPER_BTN_H - 4);
}

function convertImageFollowForComposite(target) {
    if (!target || !resolveMaskSources(target).includes(MASK_SOURCE_IMAGE)) return;
    if (target.MaskFollowTexture === false) return;
    state.maskAutoConvertPending = true;
    if (ensureMaskIndependent(target)) state.maskAutoConvertPending = false;
}

function maybeAutoConvertMask(target) {
    if (!state.maskAutoConvertPending || !target) return;
    const sources = resolveMaskSources(target);
    if (!sources.includes(MASK_SOURCE_IMAGE) || !target.MaskURL || target.MaskFollowTexture === false) {
        state.maskAutoConvertPending = false;
        return;
    }
    if (ensureMaskIndependent(target)) state.maskAutoConvertPending = false;
}

function maskHints(target, sources) {
    const hints = [];
    const drawing = sources.includes(MASK_SOURCE_CUSTOM) && isMaskShapeDrawing();
    if (drawing) hints.push(t("editPanel.mask_hint_draw"));
    if (sources.includes(MASK_SOURCE_BODY)) {
        const parts = selectedParts(target);
        const labels = parts.map(partLabel);
        // 父子联动可能带出十几个部位，提示行只列前几个，避免超出面板宽度
        hints.push(parts.length
            ? (labels.length <= 4
                ? t("editPanel.mask_parts_selected", [labels.join(" + ")])
                : t("editPanel.mask_parts_count", [String(parts.length)]))
            : t("editPanel.mask_parts_none"));
        if (hints.length < 2) hints.push(t("editPanel.mask_hint_parts_align"));
    }
    if (sources.includes(MASK_SOURCE_CUSTOM) && !drawing && hints.length < 2) {
        hints.push(t("editPanel.mask_hint_custom"));
    }
    if (sources.includes(MASK_SOURCE_IMAGE)) {
        if (!hints.length) {
            hints.push(t("editPanel.mask_hint_alpha"));
            hints.push(t("editPanel.mask_hint_size"));
        } else if (hints.length < 2) {
            hints.push(t("editPanel.mask_hint_alpha"));
        }
    }
    if (!hints.length) hints.push(t("editPanel.mask_hint_alpha"));
    return hints.slice(0, 2);
}

function drawMaskPartsSelector(target) {
    const selected = new Set(selectedParts(target));
    for (const option of BODY_PART_OPTIONS) {
        const rect = partGridRect(option);
        DrawButton(rect.x, rect.y, rect.w, rect.h, t(option.labelKey),
            selected.has(option.key) ? "#4CAF50" : "White", null, null, false);
    }
    DrawText(t("editPanel.mask_hint_parts"), 1500, MASK_PARTS_HINT_Y, "Yellow", "Black");
    DrawText(t("editPanel.mask_hint_parts_align"), 1500, MASK_PARTS_HINT2_Y, "Yellow", "Black");
    const character = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const mask = getMaskImage(target, undefined, character);
    DrawText(maskStatusText(mask), 1500, MASK_PARTS_STATUS_Y, maskStatusColor(mask.state), "Black");
    DrawButton(MASK_PARTS_BACK_X, MASK_PARTS_BACK_Y, MASK_PARTS_BACK_W, MASK_PARTS_BACK_H,
        t("editPanel.mask_parts_back"), "White", null, null, false);
}

/** 离开蒙版子页回到图层编辑面板（底部返回按钮与右上角退出按钮共用）。 */
export function leaveMaskEditPage() {
    cancelMaskShapeDraw();
    state.maskAutoConvertPending = false;
    state.maskEditing = false;
    state.maskPartSelecting = false;
    state._fieldsDirty = true;
    barDrag.fieldId = null;
    stepperPress.fieldId = null;
    hideMaskOverlay(true);
}

/** 绘制蒙版子页（贴图 URL 与普通变换输入框由 positionEditPanelInputs 隐藏） */
export function drawMaskEditPage(target) {
    maybeAutoConvertMask(target);
    const sources = resolveMaskSources(target);
    const selectingParts = state.maskPartSelecting && sources.includes(MASK_SOURCE_BODY);
    DrawText(t(selectingParts ? "editPanel.mask_parts_choose" : "editPanel.mask"),
        1500, 360, "White", "Gray");

    for (let i = 0; i < SHAPE_BUTTONS.length; i++) {
        const item = SHAPE_BUTTONS[i];
        const active = sources.includes(item.source);
        DrawButton(shapeButtonX(i), MASK_SHAPE_Y, MASK_SHAPE_BTN_W, MASK_SHAPE_BTN_H,
            t(item.labelKey), active ? "#4CAF50" : "White", null, null, false);
    }
    if (selectingParts) {
        drawMaskPartsSelector(target);
        updateMaskOverlay(target);
        return;
    }

    const hasImage = sources.includes(MASK_SOURCE_IMAGE);
    const hasCustom = sources.includes(MASK_SOURCE_CUSTOM);
    const hasBody = sources.includes(MASK_SOURCE_BODY);

    if (hasImage) {
        DrawText(t("editPanel.mask_url"), 1100, MASK_URL_BOX_Y + 20, "White", "Gray");
        const maskUrl = target?.MaskURL || "";
        if (maskUrl && !isDomainInWhitelist(maskUrl)) {
            const domain = extractDomain(maskUrl);
            if (domain) {
                DrawButton(MASK_TRUST_X, MASK_TRUST_Y, MASK_TRUST_W, MASK_TRUST_H,
                    t("editPanel.trust"), "#6F1F1F", null,
                    t("editPanel.add_this_image_s_domain_to_the_trusted_whitelist"), false);
            }
        }
    }
    if (hasCustom) {
        const drawingNow = isMaskShapeDrawing();
        DrawButton(MASK_CUSTOM_BTN_X, MASK_CUSTOM_BTN_Y, MASK_CUSTOM_BTN_W, MASK_CUSTOM_BTN_H,
            t(drawingNow ? "editPanel.mask_finish_draw" : "editPanel.mask_redraw"),
            drawingNow ? "#4CAF50" : "White", null, null, false);
    }
    if (hasBody) {
        DrawButton(MASK_PARTS_BTN_X, MASK_PARTS_BTN_Y, MASK_PARTS_BTN_W, MASK_PARTS_BTN_H,
            t("editPanel.mask_parts_button"), "White", null, null, false);
    }

    const mode = target?.MaskMode === "cut" ? "cut" : "keep";
    DrawButton(MASK_MODE_KEEP_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
        t("editPanel.mask_mode_keep"), mode === "keep" ? "#4CAF50" : "White", null, null, false);
    DrawButton(MASK_MODE_CUT_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
        t("editPanel.mask_mode_cut"), mode === "cut" ? "#4CAF50" : "White", null, null, false);
    if (hasImage && sources.length === 1) {
        const follow = target?.MaskFollowTexture !== false;
        DrawButton(MASK_FOLLOW_X, MASK_FOLLOW_Y, MASK_FOLLOW_W, MASK_FOLLOW_H,
            t("editPanel.mask_follow_texture"), follow ? "#4CAF50" : "White", null, null, false);
    }
    if (sources.length > 1) {
        const selectedSource = getSelectedMaskSource(target);
        const selectedLabel = SHAPE_BUTTONS.find(item => item.source === selectedSource)?.labelKey;
        DrawButton(MASK_TARGET_BTN_X, MASK_TARGET_BTN_Y, MASK_TARGET_BTN_W, MASK_TARGET_BTN_H,
            t("editPanel.mask_transform_target", [selectedLabel ? t(selectedLabel) : selectedSource]),
            "White", null, t("editPanel.mask_transform_target_help"), false);
    }

    for (const field of MASK_STEPPER_FIELDS) {
        DrawText(L(field.labelCn, field.labelEn), 1100, field.labelY, "White", "Gray");
        drawMaskStepperButton(STEPPER_MINUS_X, field.y, "Icons/Minus.png");
        drawMaskStepperButton(STEPPER_PLUS_X, field.y, "Icons/Plus.png");
    }
    const transformFields = getMaskTransformFields(target);
    const locked = transformFields?.MaskScaleLocked !== false;
    DrawButton(MASK_LOCK_BTN_X, MASK_LOCK_BTN_Y, MASK_LOCK_BTN_W, MASK_LOCK_BTN_H,
        t("editPanel.lock"), locked ? "#4CAF50" : "White", null, null, false);
    DrawButton(MASK_MIRROR_H_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H,
        t("editPanel.h_flip"), transformFields?.MaskMirrorH === true ? "#4CAF50" : "White", null,
        t("editPanel.flip_the_image_horizontally"), false);
    DrawButton(MASK_MIRROR_V_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H,
        t("editPanel.v_flip"), transformFields?.MaskMirrorV === true ? "#4CAF50" : "White", null,
        t("editPanel.flip_the_image_vertically"), false);

    const character = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const mask = getMaskImage(target, undefined, character);
    DrawText(maskStatusText(mask), 1500, MASK_STATUS_Y, maskStatusColor(mask.state), "Black");

    // 底部只留一行提示的空间，避免与状态行和操作按钮重叠
    const hints = maskHints(target, sources).slice(0, 1);
    for (let i = 0; i < hints.length; i++) {
        DrawText(hints[i], 1500, MASK_HINT_START_Y + i * MASK_HINT_STEP, "Yellow", "Black");
    }

    DrawButton(MASK_CLEAR_X, MASK_CLEAR_Y, MASK_ACTION_W, MASK_ACTION_H,
        t("editPanel.mask_clear"), "White", null, null, false);
    DrawButton(MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H,
        t("editPanel.back_to_edit_panel"), "White", null, null, false);

    updateMaskOverlay(target);
}

function toggleShapeSource(target, source, sources) {
    const active = sources.includes(source);
    if (active) {
        if (source === MASK_SOURCE_CUSTOM) cancelMaskShapeDraw();
        if (source === MASK_SOURCE_BODY) state.maskPartSelecting = false;
        setMaskSources(target, sources.filter(item => item !== source));
        if (state.maskEditSource === source) state.maskEditSource = null;
        return;
    }
    if (source === MASK_SOURCE_IMAGE) {
        convertImageFollowForComposite(target);
        setMaskSources(target, [...sources, source]);
        ensureMaskSourceTransformEntry(target, source, defaultMaskSourceTransform());
        state.maskEditSource = source;
        return;
    }
    if (source === MASK_SOURCE_CUSTOM) {
        if (sources.length) convertImageFollowForComposite(target);
        const points = normalizeMaskPoints(target.MaskPoints);
        if (points.length < 3) {
            initializeDefaultCustomMask(target, { resetTransform: true, activate: true });
        } else {
            setMaskSources(target, [...sources, source]);
            ensureMaskSourceTransformEntry(target, source, getDefaultCustomMaskTransform());
        }
        state.maskEditSource = source;
        return;
    }
    if (source === MASK_SOURCE_BODY) {
        if (sources.length) convertImageFollowForComposite(target);
        const parts = selectedParts(target);
        if (!parts.length) {
            applyMaskPartsPreset(target, [MASK_SHAPE_BODY_UPPER], {
                resetTransform: true,
                activate: true
            });
        } else {
            setMaskSources(target, [...sources, source]);
            ensureMaskSourceTransformEntry(target, source, defaultMaskSourceTransform());
        }
        state.maskEditSource = source;
    }
}

/** 处理蒙版子页点击；返回是否命中（未命中时调用方也会消费点击，避免穿透到隐藏的编辑控件） */
export function handleMaskEditClick(item, textureIndex, target) {
    if (!target) return false;
    const sources = resolveMaskSources(target);

    for (let i = 0; i < SHAPE_BUTTONS.length; i++) {
        if (!MouseIn(shapeButtonX(i), MASK_SHAPE_Y, MASK_SHAPE_BTN_W, MASK_SHAPE_BTN_H)) continue;
        const source = SHAPE_BUTTONS[i].source;
        const inSelector = state.maskPartSelecting && sources.includes(MASK_SOURCE_BODY);
        if (inSelector) {
            if (source === MASK_SOURCE_BODY && sources.includes(source)) {
                // 再次点击当前部位来源只返回蒙版主页面，不关闭部位来源
                state.maskPartSelecting = false;
                return true;
            }
            state.maskPartSelecting = false;
        }
        state.maskAutoConvertPending = false;
        toggleShapeSource(target, source, sources);
        return true;
    }

    if (state.maskPartSelecting && sources.includes(MASK_SOURCE_BODY)) {
        for (const option of BODY_PART_OPTIONS) {
            const rect = partGridRect(option);
            if (!MouseIn(rect.x, rect.y, rect.w, rect.h)) continue;
            const next = toggleMaskPartSelection(selectedParts(target), option.key);
            applyMaskPartsPreset(target, next, { resetTransform: false, activate: false });
            return true;
        }
        if (MouseIn(MASK_PARTS_BACK_X, MASK_PARTS_BACK_Y, MASK_PARTS_BACK_W, MASK_PARTS_BACK_H)) {
            state.maskPartSelecting = false;
            return true;
        }
        // 选择即时生效，不设确认按钮；本页其余点击也不穿透到隐藏控件
        return true;
    }

    if (sources.includes(MASK_SOURCE_BODY)
        && MouseIn(MASK_PARTS_BTN_X, MASK_PARTS_BTN_Y, MASK_PARTS_BTN_W, MASK_PARTS_BTN_H)) {
        convertImageFollowForComposite(target);
        state.maskEditSource = MASK_SOURCE_BODY;
        state.maskPartSelecting = true;
        return true;
    }

    if (sources.includes(MASK_SOURCE_CUSTOM)
        && MouseIn(MASK_CUSTOM_BTN_X, MASK_CUSTOM_BTN_Y, MASK_CUSTOM_BTN_W, MASK_CUSTOM_BTN_H)) {
        state.maskEditSource = MASK_SOURCE_CUSTOM;
        if (isMaskShapeDrawing()) finishMaskShapeDraw();
        else beginMaskShapeDraw();
        return true;
    }

    if (sources.length > 1
        && MouseIn(MASK_TARGET_BTN_X, MASK_TARGET_BTN_Y, MASK_TARGET_BTN_W, MASK_TARGET_BTN_H)) {
        selectNextMaskSource(target);
        return true;
    }

    const maskUrl = target.MaskURL || "";
    if (sources.includes(MASK_SOURCE_IMAGE) && maskUrl && !isDomainInWhitelist(maskUrl)
        && MouseIn(MASK_TRUST_X, MASK_TRUST_Y, MASK_TRUST_W, MASK_TRUST_H)) {
        const domain = extractDomain(maskUrl);
        if (domain) {
            state.pendingDomainToAdd = domain;
            state.returnToMaskAfterTrust = true;
            state.currentView = "addDomainConfirm";
            state.maskEditing = false;
            state.maskPartSelecting = false;
            return true;
        }
    }

    if (MouseIn(MASK_MODE_KEEP_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H)) {
        if (target.MaskMode !== "keep") {
            target.MaskMode = "keep";
            state._fieldsDirty = true;
        }
        return true;
    }
    if (MouseIn(MASK_MODE_CUT_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H)) {
        if (target.MaskMode !== "cut") {
            target.MaskMode = "cut";
            state._fieldsDirty = true;
        }
        return true;
    }

    if (sources.includes(MASK_SOURCE_IMAGE) && sources.length === 1
        && MouseIn(MASK_FOLLOW_X, MASK_FOLLOW_Y, MASK_FOLLOW_W, MASK_FOLLOW_H)) {
        state.maskAutoConvertPending = false;
        if (target.MaskFollowTexture !== false) {
            // 从跟随贴图切到独立调整：按当前贴图几何反推，画面保持不变
            ensureMaskIndependent(target);
        } else {
            target.MaskFollowTexture = true;
            target.MaskShape = MASK_SHAPE_IMAGE;
            state._fieldsDirty = true;
        }
        return true;
    }

    if (MouseIn(MASK_LOCK_BTN_X, MASK_LOCK_BTN_Y, MASK_LOCK_BTN_W, MASK_LOCK_BTN_H)) {
        if (!prepareMaskTransformEdit(target)) return true;
        const source = getSelectedMaskSource(target);
        const fields = getMaskTransformFields(target, source);
        const enabled = !(fields?.MaskScaleLocked !== false);
        const changes = { MaskScaleLocked: enabled };
        if (enabled && fields?.MaskScaleX !== fields?.MaskScaleY) {
            changes.MaskScaleY = fields?.MaskScaleX ?? 100;
        }
        setMaskSourceTransform(target, source, changes);
        return true;
    }
    if (MouseIn(MASK_MIRROR_H_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H)) {
        if (!prepareMaskTransformEdit(target)) return true;
        const source = getSelectedMaskSource(target);
        const fields = getMaskTransformFields(target, source);
        setMaskSourceTransform(target, source, { MaskMirrorH: fields?.MaskMirrorH !== true });
        return true;
    }
    if (MouseIn(MASK_MIRROR_V_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H)) {
        if (!prepareMaskTransformEdit(target)) return true;
        const source = getSelectedMaskSource(target);
        const fields = getMaskTransformFields(target, source);
        setMaskSourceTransform(target, source, { MaskMirrorV: fields?.MaskMirrorV !== true });
        return true;
    }

    if (MouseIn(MASK_CLEAR_X, MASK_CLEAR_Y, MASK_ACTION_W, MASK_ACTION_H)) {
        cancelMaskShapeDraw();
        state.maskAutoConvertPending = false;
        state.maskPartSelecting = false;
        clearMaskConfig(target);
        hideMaskOverlay(true);
        const input = typeof document !== "undefined" ? document.getElementById(FIELD_MASK_URL) : null;
        if (input) input.value = "";
        return true;
    }

    if (MouseIn(MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H)) {
        leaveMaskEditPage();
        return true;
    }
    return false;
}
