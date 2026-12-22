/**
 * 自定义贴图道具 - 图层蒙版子页
 * 负责蒙版页面绘制与点击；所有字段仍写入 state.tempTextureData（当前编辑目标），
 * 随图层编辑页的「确认」一起保存。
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
    MASK_PART_GRID_COLS, MASK_PART_GRID_GAP_X, MASK_PART_GRID_GAP_Y,
    MASK_PARTS_DONE_X, MASK_PARTS_DONE_Y, MASK_PARTS_DONE_W, MASK_PARTS_DONE_H,
    MASK_PARTS_HINT_Y, MASK_PARTS_HINT2_Y, MASK_PARTS_STATUS_Y,
    MASK_URL_BOX_Y, MASK_TRUST_X, MASK_TRUST_Y, MASK_TRUST_W, MASK_TRUST_H,
    MASK_CUSTOM_BTN_X, MASK_CUSTOM_BTN_Y, MASK_CUSTOM_BTN_W, MASK_CUSTOM_BTN_H,
    MASK_FOLLOW_X, MASK_FOLLOW_Y, MASK_FOLLOW_W, MASK_FOLLOW_H,
    MASK_STATUS_Y, MASK_HINT_START_Y, MASK_HINT_STEP,
    MASK_LOCK_BTN_X, MASK_LOCK_BTN_Y, MASK_LOCK_BTN_W, MASK_LOCK_BTN_H,
    MASK_MIRROR_H_X, MASK_MIRROR_V_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H,
    MASK_CLEAR_X, MASK_CLEAR_Y, MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H,
    MASK_STEPPER_FIELDS
} from "./constants.js";
import { getMaskImage } from "./textureReadiness.js";
import { isDomainInWhitelist, extractDomain } from "./settings.js";
import {
    MASK_SHAPE_IMAGE, MASK_SHAPE_CUSTOM, MASK_SHAPE_BODY_PARTS, MASK_SHAPE_BODY_UPPER,
    MASK_SHAPE_BODY_LOWER, MASK_SHAPE_THIGH, MASK_SHAPE_CALF,
    MASK_PART_HEAD, MASK_PART_ARMS_LEFT, MASK_PART_ARMS_RIGHT,
    MASK_PART_HANDS_LEFT, MASK_PART_HANDS_RIGHT, MASK_PART_FEET,
    MASK_PART_THIGH_LEFT, MASK_PART_THIGH_RIGHT, MASK_PART_CALF_LEFT, MASK_PART_CALF_RIGHT,
    MASK_PART_FEET_LEFT, MASK_PART_FEET_RIGHT,
    MASK_BODY_SHAPES, normalizeMaskShape, normalizeMaskParts, resolveMaskParts, resolveMaskPlan
} from "@lib/textureMask.mjs";
import {
    ensureMaskIndependent, applyMaskPartsPreset, initializeDefaultCustomMask, clearMaskConfig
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
    { shape: MASK_SHAPE_IMAGE, labelKey: "editPanel.mask_shape_image" },
    { shape: MASK_SHAPE_CUSTOM, labelKey: "editPanel.mask_shape_custom" },
    { shape: MASK_SHAPE_BODY_PARTS, labelKey: "editPanel.mask_shape_body_parts" }
];

const BODY_PART_OPTIONS = [
    { key: MASK_PART_HEAD, labelKey: "editPanel.mask_part_head" },
    { key: MASK_SHAPE_BODY_UPPER, labelKey: "editPanel.mask_shape_body_upper" },
    { key: MASK_SHAPE_BODY_LOWER, labelKey: "editPanel.mask_shape_body_lower" },
    { key: MASK_PART_FEET, labelKey: "editPanel.mask_part_feet" },
    { key: MASK_SHAPE_THIGH, labelKey: "editPanel.mask_shape_thigh" },
    { key: MASK_PART_THIGH_LEFT, labelKey: "editPanel.mask_part_thigh_left" },
    { key: MASK_PART_THIGH_RIGHT, labelKey: "editPanel.mask_part_thigh_right" },
    { key: MASK_SHAPE_CALF, labelKey: "editPanel.mask_shape_calf" },
    { key: MASK_PART_CALF_LEFT, labelKey: "editPanel.mask_part_calf_left" },
    { key: MASK_PART_CALF_RIGHT, labelKey: "editPanel.mask_part_calf_right" },
    { key: MASK_PART_FEET_LEFT, labelKey: "editPanel.mask_part_feet_left" },
    { key: MASK_PART_FEET_RIGHT, labelKey: "editPanel.mask_part_feet_right" },
    { key: MASK_PART_ARMS_LEFT, labelKey: "editPanel.mask_part_arms_left" },
    { key: MASK_PART_ARMS_RIGHT, labelKey: "editPanel.mask_part_arms_right" },
    { key: MASK_PART_HANDS_LEFT, labelKey: "editPanel.mask_part_hands_left" },
    { key: MASK_PART_HANDS_RIGHT, labelKey: "editPanel.mask_part_hands_right" }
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

function currentShape(target) {
    const shape = normalizeMaskShape(target?.MaskShape);
    return MASK_BODY_SHAPES.includes(shape) ? MASK_SHAPE_BODY_PARTS : shape;
}

function selectedParts(target) {
    return resolveMaskParts(target);
}

function partLabel(key) {
    const option = BODY_PART_OPTIONS.find(item => item.key === key);
    return option ? t(option.labelKey) : key;
}

function partGridRect(index) {
    const col = index % MASK_PART_GRID_COLS;
    const row = Math.floor(index / MASK_PART_GRID_COLS);
    return {
        x: MASK_PART_GRID_X + col * (MASK_PART_BTN_W + MASK_PART_GRID_GAP_X),
        y: MASK_PART_GRID_Y + row * (MASK_PART_BTN_H + MASK_PART_GRID_GAP_Y),
        w: MASK_PART_BTN_W,
        h: MASK_PART_BTN_H
    };
}

function drawMaskStepperButton(x, y, icon) {
    DrawButton(x, y, STEPPER_BTN_W, STEPPER_BTN_H, "", "White", null, null);
    DrawImageResize(icon, x + 2, y + 2, STEPPER_BTN_W - 4, STEPPER_BTN_H - 4);
}

function maybeAutoConvertMask(target) {
    if (!state.maskAutoConvertPending || !target) return;
    const shape = currentShape(target);
    if (shape !== MASK_SHAPE_IMAGE || !target.MaskURL || target.MaskFollowTexture === false) {
        state.maskAutoConvertPending = false;
        return;
    }
    if (ensureMaskIndependent(target)) state.maskAutoConvertPending = false;
}

function maskHints(target, shape) {
    if (shape === MASK_SHAPE_CUSTOM) {
        return [t(isMaskShapeDrawing() ? "editPanel.mask_hint_draw" : "editPanel.mask_hint_custom")];
    }
    if (shape === MASK_SHAPE_BODY_PARTS) {
        const parts = selectedParts(target);
        const selected = parts.length
            ? t("editPanel.mask_parts_selected", [parts.map(partLabel).join(" + ")])
            : t("editPanel.mask_parts_none");
        return [selected, t("editPanel.mask_hint_parts_align")];
    }
    return [t("editPanel.mask_hint_alpha"), t("editPanel.mask_hint_size")];
}

function drawMaskPartsSelector(target) {
    const selected = selectedParts(target);
    for (let i = 0; i < BODY_PART_OPTIONS.length; i++) {
        const option = BODY_PART_OPTIONS[i];
        const rect = partGridRect(i);
        DrawButton(rect.x, rect.y, rect.w, rect.h, t(option.labelKey),
            selected.includes(option.key) ? "#4CAF50" : "White", null, null, false);
    }
    DrawText(t("editPanel.mask_hint_parts"), 1500, MASK_PARTS_HINT_Y, "Yellow", "Black");
    DrawText(t("editPanel.mask_hint_parts_align"), 1500, MASK_PARTS_HINT2_Y, "Yellow", "Black");
    const character = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const mask = getMaskImage(target, undefined, character);
    DrawText(maskStatusText(mask), 1500, MASK_PARTS_STATUS_Y, maskStatusColor(mask.state), "Black");
    DrawButton(MASK_PARTS_DONE_X, MASK_PARTS_DONE_Y, MASK_PARTS_DONE_W, MASK_PARTS_DONE_H,
        t("editPanel.mask_parts_done"), "White", null, null, false);
}

/** 绘制蒙版子页（贴图 URL 与普通变换输入框由 positionEditPanelInputs 隐藏） */
export function drawMaskEditPage(target) {
    maybeAutoConvertMask(target);
    const shape = currentShape(target);
    const selectingParts = state.maskPartSelecting && shape === MASK_SHAPE_BODY_PARTS;
    DrawText(t(selectingParts ? "editPanel.mask_parts_choose" : "editPanel.mask"),
        1500, 360, "White", "Gray");

    for (let i = 0; i < SHAPE_BUTTONS.length; i++) {
        const item = SHAPE_BUTTONS[i];
        const active = shape === item.shape;
        DrawButton(shapeButtonX(i), MASK_SHAPE_Y, MASK_SHAPE_BTN_W, MASK_SHAPE_BTN_H,
            t(item.labelKey), active ? "#4CAF50" : "White", null, null, false);
    }
    if (selectingParts) {
        drawMaskPartsSelector(target);
        updateMaskOverlay(target);
        return;
    }

    if (shape === MASK_SHAPE_IMAGE) {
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
    } else if (shape === MASK_SHAPE_CUSTOM) {
        const drawingNow = isMaskShapeDrawing();
        DrawButton(MASK_CUSTOM_BTN_X, MASK_CUSTOM_BTN_Y, MASK_CUSTOM_BTN_W, MASK_CUSTOM_BTN_H,
            t(drawingNow ? "editPanel.mask_finish_draw" : "editPanel.mask_redraw"),
            drawingNow ? "#4CAF50" : "White", null, null, false);
    } else if (shape === MASK_SHAPE_BODY_PARTS) {
        DrawButton(MASK_PARTS_BTN_X, MASK_PARTS_BTN_Y, MASK_PARTS_BTN_W, MASK_PARTS_BTN_H,
            t("editPanel.mask_parts_button"), "White", null, null, false);
    }

    const mode = target?.MaskMode === "cut" ? "cut" : "keep";
    DrawButton(MASK_MODE_KEEP_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
        t("editPanel.mask_mode_keep"), mode === "keep" ? "#4CAF50" : "White", null, null, false);
    DrawButton(MASK_MODE_CUT_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
        t("editPanel.mask_mode_cut"), mode === "cut" ? "#4CAF50" : "White", null, null, false);
    if (shape === MASK_SHAPE_IMAGE) {
        const follow = target?.MaskFollowTexture !== false;
        DrawButton(MASK_FOLLOW_X, MASK_FOLLOW_Y, MASK_FOLLOW_W, MASK_FOLLOW_H,
            t("editPanel.mask_follow_texture"), follow ? "#4CAF50" : "White", null, null, false);
    }

    for (const field of MASK_STEPPER_FIELDS) {
        DrawText(L(field.labelCn, field.labelEn), 1100, field.labelY, "White", "Gray");
        drawMaskStepperButton(STEPPER_MINUS_X, field.y, "Icons/Minus.png");
        drawMaskStepperButton(STEPPER_PLUS_X, field.y, "Icons/Plus.png");
    }
    const locked = target?.MaskScaleLocked !== false;
    DrawButton(MASK_LOCK_BTN_X, MASK_LOCK_BTN_Y, MASK_LOCK_BTN_W, MASK_LOCK_BTN_H,
        t("editPanel.lock"), locked ? "#4CAF50" : "White", null, null, false);
    DrawButton(MASK_MIRROR_H_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H,
        t("editPanel.h_flip"), target?.MaskMirrorH === true ? "#4CAF50" : "White", null,
        t("editPanel.flip_the_image_horizontally"), false);
    DrawButton(MASK_MIRROR_V_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H,
        t("editPanel.v_flip"), target?.MaskMirrorV === true ? "#4CAF50" : "White", null,
        t("editPanel.flip_the_image_vertically"), false);

    const character = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const mask = shape === MASK_SHAPE_IMAGE && !target?.MaskURL
        ? { state: "none" }
        : getMaskImage(target, undefined, character);
    DrawText(maskStatusText(mask), 1500, MASK_STATUS_Y, maskStatusColor(mask.state), "Black");

    const hints = maskHints(target, shape);
    for (let i = 0; i < hints.length; i++) {
        DrawText(hints[i], 1500, MASK_HINT_START_Y + i * MASK_HINT_STEP, "Yellow", "Black");
    }

    DrawButton(MASK_CLEAR_X, MASK_CLEAR_Y, MASK_ACTION_W, MASK_ACTION_H,
        t("editPanel.mask_clear"), "White", null, null, false);
    DrawButton(MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H,
        t("editPanel.back_to_edit_panel"), "White", null, null, false);

    updateMaskOverlay(target);
}

/** 处理蒙版子页点击；返回是否命中（未命中时调用方也会消费点击，避免穿透到隐藏的编辑控件） */
export function handleMaskEditClick(item, textureIndex, target) {
    if (!target) return false;
    const shape = currentShape(target);

    for (let i = 0; i < SHAPE_BUTTONS.length; i++) {
        if (!MouseIn(shapeButtonX(i), MASK_SHAPE_Y, MASK_SHAPE_BTN_W, MASK_SHAPE_BTN_H)) continue;
        state.maskAutoConvertPending = false;
        const nextShape = SHAPE_BUTTONS[i].shape;
        if (nextShape === MASK_SHAPE_BODY_PARTS) {
            cancelMaskShapeDraw();
            if (shape !== MASK_SHAPE_BODY_PARTS) {
                const remembered = normalizeMaskParts(target.MaskParts);
                applyMaskPartsPreset(target, remembered.length ? remembered : [MASK_SHAPE_BODY_UPPER]);
            }
            state.maskPartSelecting = true;
            return true;
        }
        if (shape === nextShape && !state.maskPartSelecting) return true;
        state.maskPartSelecting = false;
        cancelMaskShapeDraw();
        if (nextShape === MASK_SHAPE_IMAGE) {
            target.MaskShape = MASK_SHAPE_IMAGE;
            target.MaskFollowTexture = true;
            state._fieldsDirty = true;
        } else if (nextShape === MASK_SHAPE_CUSTOM) {
            initializeDefaultCustomMask(target);
        }
        return true;
    }

    if (state.maskPartSelecting && shape === MASK_SHAPE_BODY_PARTS) {
        for (let i = 0; i < BODY_PART_OPTIONS.length; i++) {
            const rect = partGridRect(i);
            if (!MouseIn(rect.x, rect.y, rect.w, rect.h)) continue;
            const option = BODY_PART_OPTIONS[i];
            const current = selectedParts(target);
            const next = current.includes(option.key)
                ? current.filter(key => key !== option.key)
                : [...current, option.key];
            applyMaskPartsPreset(target, next);
            return true;
        }
        if (MouseIn(MASK_PARTS_DONE_X, MASK_PARTS_DONE_Y, MASK_PARTS_DONE_W, MASK_PARTS_DONE_H)) {
            state.maskPartSelecting = false;
            return true;
        }
        return true;
    }

    if (shape === MASK_SHAPE_BODY_PARTS
        && MouseIn(MASK_PARTS_BTN_X, MASK_PARTS_BTN_Y, MASK_PARTS_BTN_W, MASK_PARTS_BTN_H)) {
        state.maskPartSelecting = true;
        return true;
    }

    if (shape === MASK_SHAPE_CUSTOM && MouseIn(MASK_CUSTOM_BTN_X, MASK_CUSTOM_BTN_Y, MASK_CUSTOM_BTN_W, MASK_CUSTOM_BTN_H)) {
        if (isMaskShapeDrawing()) finishMaskShapeDraw();
        else beginMaskShapeDraw();
        return true;
    }

    const maskUrl = target.MaskURL || "";
    if (shape === MASK_SHAPE_IMAGE && maskUrl && !isDomainInWhitelist(maskUrl)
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

    if (shape === MASK_SHAPE_IMAGE && MouseIn(MASK_FOLLOW_X, MASK_FOLLOW_Y, MASK_FOLLOW_W, MASK_FOLLOW_H)) {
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
        if (target.MaskFollowTexture !== false && shape === MASK_SHAPE_IMAGE && !ensureMaskIndependent(target)) return true;
        const enabled = !(target.MaskScaleLocked !== false);
        target.MaskScaleLocked = enabled;
        if (enabled && target.MaskScaleX !== target.MaskScaleY) target.MaskScaleY = target.MaskScaleX;
        state._fieldsDirty = true;
        return true;
    }
    if (MouseIn(MASK_MIRROR_H_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H)) {
        if (shape === MASK_SHAPE_IMAGE && target.MaskFollowTexture !== false && !ensureMaskIndependent(target)) return true;
        target.MaskMirrorH = target.MaskMirrorH !== true;
        state._fieldsDirty = true;
        return true;
    }
    if (MouseIn(MASK_MIRROR_V_X, MASK_MIRROR_Y, MASK_MIRROR_W, MASK_MIRROR_H)) {
        if (shape === MASK_SHAPE_IMAGE && target.MaskFollowTexture !== false && !ensureMaskIndependent(target)) return true;
        target.MaskMirrorV = target.MaskMirrorV !== true;
        state._fieldsDirty = true;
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
        cancelMaskShapeDraw();
        state.maskAutoConvertPending = false;
        state.maskEditing = false;
        state.maskPartSelecting = false;
        state._fieldsDirty = true;
        hideMaskOverlay(true);
        return true;
    }
    return false;
}
