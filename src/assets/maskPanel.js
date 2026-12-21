/**
 * 自定义贴图道具 - 图层蒙版子页
 * 只负责蒙版页的绘制与点击；蒙版字段本身保存在 state.tempTextureData（当前编辑目标）里，
 * 随图层编辑页的「确认」一起保存。
 */

import { t } from "../i18n/index.js";
import { state } from "./state.js";
import {
    FIELD_MASK_URL,
    MASK_MODE_KEEP_X, MASK_MODE_CUT_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
    MASK_STATUS_Y, MASK_HINT_START_Y, MASK_HINT_STEP,
    MASK_CLEAR_X, MASK_CLEAR_Y, MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H
} from "./constants.js";
import { getMaskImage } from "./textureReadiness.js";
import { isDomainInWhitelist, extractDomain } from "./settings.js";

const MASK_STATUS_KEYS = {
    none: "editPanel.mask_status_none",
    loading: "editPanel.mask_status_loading",
    ready: "editPanel.mask_status_ready",
    failed: "editPanel.mask_status_failed",
    untrusted: "editPanel.mask_status_untrusted",
    too_large: "editPanel.mask_status_too_large"
};

function maskStatusText(mask) {
    return t(MASK_STATUS_KEYS[mask?.state] || "editPanel.mask_status_failed");
}

function maskStatusColor(maskState) {
    if (maskState === "ready") return "#4CAF50";
    if (maskState === "loading") return "#FFB74D";
    if (maskState === "none") return "White";
    return "#FF6B6B";
}

/** 绘制蒙版子页（贴图 URL 与数值输入框由 positionEditPanelInputs 隐藏） */
export function drawMaskEditPage(target) {
    DrawText(t("editPanel.mask"), 1500, 360, "White", "Gray");

    // 蒙版 URL 标签 + 信任按钮（输入框由 DOM 管理，坐标与贴图 URL 相同）
    DrawText(t("editPanel.mask_url"), 1100, 455, "White", "Gray");
    const maskUrl = target?.MaskURL || "";
    if (maskUrl && !isDomainInWhitelist(maskUrl)) {
        const domain = extractDomain(maskUrl);
        if (domain) {
            DrawButton(1730, 435, 100, 40, t("editPanel.trust"), "#6F1F1F", null,
                t("editPanel.add_this_image_s_domain_to_the_trusted_whitelist"), false);
        }
    }

    const mode = target?.MaskMode === "cut" ? "cut" : "keep";
    DrawButton(MASK_MODE_KEEP_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
        t("editPanel.mask_mode_keep"), mode === "keep" ? "#4CAF50" : "White", null, null, false);
    DrawButton(MASK_MODE_CUT_X, MASK_MODE_Y, MASK_MODE_W, MASK_MODE_H,
        t("editPanel.mask_mode_cut"), mode === "cut" ? "#4CAF50" : "White", null, null, false);

    const mask = maskUrl ? getMaskImage(target) : { state: "none" };
    DrawText(maskStatusText(mask), 1500, MASK_STATUS_Y, maskStatusColor(mask.state), "Black");

    const hints = [
        t("editPanel.mask_hint_alpha"),
        t("editPanel.mask_hint_size"),
        t("editPanel.mask_hint_animated")
    ];
    for (let i = 0; i < hints.length; i++) {
        DrawText(hints[i], 1500, MASK_HINT_START_Y + i * MASK_HINT_STEP, "Yellow", "Black");
    }

    DrawButton(MASK_CLEAR_X, MASK_CLEAR_Y, MASK_ACTION_W, MASK_ACTION_H,
        t("editPanel.mask_clear"), "White", null, null, false);
    DrawButton(MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H,
        t("editPanel.back_to_edit_panel"), "White", null, null, false);
}

/** 处理蒙版子页点击；返回是否命中（未命中时调用方也会消费点击，避免穿透到隐藏的编辑控件） */
export function handleMaskEditClick(item, textureIndex, target) {
    if (!target) return false;

    const maskUrl = target.MaskURL || "";
    if (maskUrl && !isDomainInWhitelist(maskUrl) && MouseIn(1730, 435, 100, 40)) {
        const domain = extractDomain(maskUrl);
        if (domain) {
            state.pendingDomainToAdd = domain;
            state.returnToMaskAfterTrust = true;
            state.currentView = "addDomainConfirm";
            state.maskEditing = false;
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

    if (MouseIn(MASK_CLEAR_X, MASK_CLEAR_Y, MASK_ACTION_W, MASK_ACTION_H)) {
        target.MaskURL = "";
        state._fieldsDirty = true;
        const input = typeof document !== "undefined" ? document.getElementById(FIELD_MASK_URL) : null;
        if (input) input.value = "";
        return true;
    }

    if (MouseIn(MASK_BACK_X, MASK_BACK_Y, MASK_ACTION_W, MASK_ACTION_H)) {
        state.maskEditing = false;
        state._fieldsDirty = true;
        return true;
    }
    return false;
}
