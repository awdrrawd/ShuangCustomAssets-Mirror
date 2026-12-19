/**
 * 自定义贴图道具 - 动作限制（捆法）列表与编辑页面
 *
 * 页面只负责编辑 RestraintStates / ActiveRestraintState 并调用
 * normalizeRestraintProperty，把当前捆法同步到 BC 原生 SetPose / AllowActivePose。
 */

import { t, L } from "../i18n/index.js";
import { POSE_CATEGORIES, POSE_LABELS, RESTRAINT_MAX_STATES } from "./constants.js";
import { state, showStatus } from "./state.js";
import { syncItemToServer } from "./serverSync.js";
import {
    sanitizeRestraintStates,
    sanitizeRestraintState,
    normalizeRestraintProperty,
    applyRestraintActivePose,
} from "./restraintRules.js";

const PAGE_SIZE = 6;
const LIST_START_Y = 455;
const ROW_STEP = 58;
const ROW_BTN_H = 34;
const LIST_ROW = {
    active: { x: 1040, w: 95 },
    info: { x: 1145, w: 580 },
    edit: { x: 1735, w: 90 },
    del: { x: 1835, w: 90 },
};
const LIST_BOTTOM_Y = 845;
const LIST_BOTTOM_H = 50;
const LIST_BTN = {
    create: { x: 1120, w: 200 },
    prev: { x: 1360, w: 120 },
    next: { x: 1490, w: 120 },
    back: { x: 1740, w: 180 },
};
const TOP_ACCEPT = { x: 1885, y: 135, w: 90, h: 90 };

const EDITOR = {
    nameLabelX: 1060,
    nameLabelY: 448,
    nameX: 1150,
    nameY: 428,
    nameW: 520,
    nameH: 40,
    startY: 500,
    blockStep: 82,
    btnH: 32,
    categoryX: 1000,
    categoryW: 100,
    allowX: 1110,
    allowW: 134,
    allowGap: 6,
    forceOffset: 38,
    forceLabelX: 1050,
    forceNoneX: 1110,
    forceNoneW: 64,
    forceX: 1182,
    forceW: 120,
    forceGap: 6,
    bottomY: 815,
    saveX: 1280,
    cancelX: 1480,
    bottomW: 180,
    bottomH: 50,
};

function touchProperty(item) {
    if (!item.Property || typeof item.Property !== "object") item.Property = {};
    return item.Property;
}

function getStates(item) {
    return sanitizeRestraintStates(item?.Property?.RestraintStates);
}

function poseLabel(poseName) {
    const label = POSE_LABELS[poseName];
    return label ? L(label.cn, label.en) : poseName;
}

function categoryLabel(category) {
    return L(category.label, category.labelEn);
}

function buildStateSummary(restraintState) {
    const parts = [];
    if (restraintState.allowPose.length > 0) {
        parts.push(t("restraint.summary_allow", [restraintState.allowPose.map(poseLabel).join(" / ")]));
    }
    if (restraintState.setPose.length > 0) {
        parts.push(t("restraint.summary_force", [restraintState.setPose.map(poseLabel).join(" / ")]));
    }
    return parts.length > 0 ? parts.join(" · ") : t("restraint.summary_unrestricted");
}

function syncAndRefresh(item, activeState = null) {
    syncItemToServer(item);
    const C = CharacterGetCurrent();
    if (!C) return;
    // 先刷新 AllowedActivePoseMapping，再立即把当前捆法的姿势应用到角色
    CharacterRefresh(C, false, false);
    if (activeState) applyRestraintActivePose(C, activeState);
}

function clampRestraintPage(states) {
    const totalPages = Math.max(1, Math.ceil(Math.max(1, states.length) / PAGE_SIZE));
    if (state.restraintPage >= totalPages) state.restraintPage = totalPages - 1;
    if (state.restraintPage < 0) state.restraintPage = 0;
    return totalPages;
}

function activeStateId(item, states) {
    const id = item?.Property?.ActiveRestraintState;
    return states.some(single => single.id === id) ? id : "";
}

function nextStateId(states) {
    let number = 1;
    while (states.some(single => single.id === `r${number}`)) number++;
    return `r${number}`;
}

function openEditor(index, single) {
    state.restraintEditIndex = index;
    state.restraintDraft = JSON.parse(JSON.stringify(single));
    state.currentView = "restraintEdit";
}

function createNewState(item) {
    const states = getStates(item);
    if (states.length >= RESTRAINT_MAX_STATES) {
        showStatus(t("restraint.max", [RESTRAINT_MAX_STATES]), "#E53935");
        return;
    }
    openEditor(-1, {
        id: nextStateId(states),
        name: t("restraint.default_name", [states.length + 1]),
        setPose: [],
        allowPose: [],
    });
}

function askConfirm(message) {
    return typeof confirm === "function" ? confirm(message) : true;
}

function deleteState(item, index) {
    const property = touchProperty(item);
    const states = getStates(item);
    const removed = states[index];
    if (!removed) return;
    states.splice(index, 1);
    property.RestraintStates = states;
    normalizeRestraintProperty(property);
    syncAndRefresh(item);
    showStatus(t("restraint.deleted"), "#4CAF50");
}

function activateState(item, id) {
    const property = touchProperty(item);
    const states = getStates(item);
    property.RestraintStates = states;
    property.ActiveRestraintState = id && states.some(single => single.id === id) ? id : "";
    const active = normalizeRestraintProperty(property);
    syncAndRefresh(item, active);
    if (active) showStatus(t("restraint.activated", [active.name]), "#4CAF50");
    else showStatus(t("restraint.deactivated"), "#FFB74D");
}

function changeDraftName(item) {
    const draft = state.restraintDraft;
    if (!draft) return;
    const input = typeof prompt === "function"
        ? prompt(t("restraint.name_prompt"), draft.name || "")
        : null;
    if (input === null) return;
    const trimmed = String(input).trim().slice(0, 40);
    if (trimmed) {
        draft.name = trimmed;
        return;
    }
    const index = state.restraintEditIndex >= 0 ? state.restraintEditIndex : getStates(item).length;
    draft.name = t("restraint.default_name", [index + 1]);
}

function saveEditor(item) {
    const draft = state.restraintDraft;
    if (!draft) {
        state.currentView = "restraintList";
        return;
    }
    const property = touchProperty(item);
    let states = sanitizeRestraintStates(property.RestraintStates);
    const index = state.restraintEditIndex;
    const fallbackName = t("restraint.default_name", [(index >= 0 ? index : states.length) + 1]);
    const source = { ...draft, name: (draft.name || "").trim() || fallbackName };
    const cleaned = sanitizeRestraintState(source, index >= 0 ? index : states.length);
    if (!cleaned) {
        state.restraintEditIndex = -1;
        state.restraintDraft = null;
        state.currentView = "restraintList";
        return;
    }
    if (index >= 0 && index < states.length) {
        cleaned.id = states[index].id;
        states[index] = cleaned;
    } else {
        if (states.length >= RESTRAINT_MAX_STATES) {
            showStatus(t("restraint.max", [RESTRAINT_MAX_STATES]), "#E53935");
            return;
        }
        if (states.some(single => single.id === cleaned.id)) cleaned.id = nextStateId(states);
        states.push(cleaned);
    }
    property.RestraintStates = states;
    const active = normalizeRestraintProperty(property);
    const editedIsActive = !!active && state.restraintEditIndex >= 0
        && property.RestraintStates[state.restraintEditIndex]?.id === active.id;
    syncAndRefresh(item, editedIsActive ? active : null);
    state.restraintEditIndex = -1;
    state.restraintDraft = null;
    state.currentView = "restraintList";
    clampRestraintPage(property.RestraintStates);
    showStatus(t("restraint.saved"), "#4CAF50");
}

function clearCategoryRules(draft, category) {
    const poses = new Set(category.poses);
    draft.allowPose = draft.allowPose.filter(pose => !poses.has(pose));
    draft.setPose = draft.setPose.filter(pose => !poses.has(pose));
}

function toggleAllowedPose(draft, pose) {
    const index = draft.allowPose.indexOf(pose);
    if (index >= 0) {
        draft.allowPose.splice(index, 1);
        // 强制姿势必须在允许表中；取消其允许项时一并取消强制，避免保存后语义跳变
        draft.setPose = draft.setPose.filter(item => item !== pose);
    } else {
        draft.allowPose.push(pose);
    }
}

function toggleForcedPose(draft, category, pose) {
    const index = draft.setPose.indexOf(pose);
    if (index >= 0) {
        draft.setPose.splice(index, 1);
        return;
    }
    draft.setPose = draft.setPose.filter(item => !category.poses.includes(item));
    draft.setPose.push(pose);
    if (!draft.allowPose.includes(pose)) draft.allowPose.push(pose);
}

function clearForcedPose(draft, category) {
    draft.setPose = draft.setPose.filter(pose => !category.poses.includes(pose));
}

/**
 * 绘制捆法列表页
 */
export function drawRestraintList(item) {
    const states = getStates(item);
    const activeId = activeStateId(item, states);
    const active = states.find(single => single.id === activeId);
    const totalPages = clampRestraintPage(states);

    DrawText(t("restraint.title"), 1500, 360, "White", "Gray");
    DrawText(active ? t("restraint.active_status", [active.name]) : t("restraint.active_none"),
        1505, 410, active ? "#4CAF50" : "#FFB74D", "Black");

    const start = state.restraintPage * PAGE_SIZE;
    for (let row = 0; row < PAGE_SIZE; row++) {
        const single = states[start + row];
        if (!single) break;
        const y = LIST_START_Y + row * ROW_STEP;
        const isActive = single.id === activeId;
        DrawButton(LIST_ROW.active.x, y, LIST_ROW.active.w, ROW_BTN_H,
            isActive ? t("restraint.active") : t("restraint.enable"),
            isActive ? "#4CAF50" : "#666666", null,
            isActive ? t("restraint.deactivate_hint") : t("restraint.enable_hint"), false);
        DrawButton(LIST_ROW.info.x, y, LIST_ROW.info.w, ROW_BTN_H,
            single.name, "White", null, t("restraint.edit_hint"), false);
        DrawButton(LIST_ROW.edit.x, y, LIST_ROW.edit.w, ROW_BTN_H,
            t("restraint.edit"), "White", null, t("restraint.edit_hint"), false);
        DrawButton(LIST_ROW.del.x, y, LIST_ROW.del.w, ROW_BTN_H,
            t("restraint.delete"), "#f7aaaa", null, t("restraint.delete_hint"), false);
        DrawTextFit(buildStateSummary(single),
            LIST_ROW.info.x + LIST_ROW.info.w / 2, y + ROW_BTN_H + 14,
            LIST_ROW.info.w, "#FFE082");
    }

    if (states.length === 0) {
        DrawText(t("restraint.empty"), 1500, 540, "White", "Black");
    }

    if (state.statusMessage && Date.now() < state.statusMessageExpiry) {
        DrawText(state.statusMessage.text, 1500, 820, state.statusMessage.color, "Black");
    }

    DrawButton(LIST_BTN.create.x, LIST_BOTTOM_Y, LIST_BTN.create.w, LIST_BOTTOM_H,
        t("restraint.new"), "#4CAF50", null, t("restraint.new_hint"), false);
    if (totalPages > 1) {
        DrawButton(LIST_BTN.prev.x, LIST_BOTTOM_Y, LIST_BTN.prev.w, LIST_BOTTOM_H,
            t("restraint.prev"), "White", null, "", false);
        DrawButton(LIST_BTN.next.x, LIST_BOTTOM_Y, LIST_BTN.next.w, LIST_BOTTOM_H,
            t("restraint.next"), "White", null, "", false);
        DrawText(t("restraint.page", [state.restraintPage + 1, totalPages]), 1500, 825,
            "White", "Black");
    }
    DrawButton(LIST_BTN.back.x, LIST_BOTTOM_Y, LIST_BTN.back.w, LIST_BOTTOM_H,
        t("restraint.back"), "White", null, t("restraint.back_hint"), false);
    DrawButton(TOP_ACCEPT.x, TOP_ACCEPT.y, TOP_ACCEPT.w, TOP_ACCEPT.h,
        "", "White", "Icons/Accept.png", t("restraint.back_hint"));
}

/**
 * 处理捆法列表页点击
 */
export function handleRestraintListClick(item) {
    const states = getStates(item);
    const activeId = activeStateId(item, states);
    const totalPages = clampRestraintPage(states);

    if (MouseIn(TOP_ACCEPT.x, TOP_ACCEPT.y, TOP_ACCEPT.w, TOP_ACCEPT.h)
        || MouseIn(LIST_BTN.back.x, LIST_BOTTOM_Y, LIST_BTN.back.w, LIST_BOTTOM_H)) {
        state.currentView = "list";
        return;
    }
    if (MouseIn(LIST_BTN.create.x, LIST_BOTTOM_Y, LIST_BTN.create.w, LIST_BOTTOM_H)) {
        createNewState(item);
        return;
    }
    if (totalPages > 1) {
        if (MouseIn(LIST_BTN.prev.x, LIST_BOTTOM_Y, LIST_BTN.prev.w, LIST_BOTTOM_H)) {
            state.restraintPage = (state.restraintPage - 1 + totalPages) % totalPages;
            return;
        }
        if (MouseIn(LIST_BTN.next.x, LIST_BOTTOM_Y, LIST_BTN.next.w, LIST_BOTTOM_H)) {
            state.restraintPage = (state.restraintPage + 1) % totalPages;
            return;
        }
    }

    const start = state.restraintPage * PAGE_SIZE;
    for (let row = 0; row < PAGE_SIZE; row++) {
        const index = start + row;
        const single = states[index];
        if (!single) break;
        const y = LIST_START_Y + row * ROW_STEP;
        if (MouseIn(LIST_ROW.active.x, y, LIST_ROW.active.w, ROW_BTN_H)) {
            activateState(item, activeId === single.id ? "" : single.id);
            return;
        }
        if (MouseIn(LIST_ROW.info.x, y, LIST_ROW.info.w, ROW_BTN_H)
            || MouseIn(LIST_ROW.edit.x, y, LIST_ROW.edit.w, ROW_BTN_H)) {
            openEditor(index, single);
            return;
        }
        if (MouseIn(LIST_ROW.del.x, y, LIST_ROW.del.w, ROW_BTN_H)) {
            if (askConfirm(t("restraint.delete_confirm", [single.name]))) {
                deleteState(item, index);
            }
            return;
        }
    }
}

function drawEditorCategory(draft, catKey, cat, index) {
    const blockY = EDITOR.startY + index * EDITOR.blockStep;
    const poses = cat.poses;
    const restricted = poses.some(pose => draft.allowPose.includes(pose) || draft.setPose.includes(pose));
    DrawButton(EDITOR.categoryX, blockY, EDITOR.categoryW, EDITOR.btnH,
        categoryLabel(cat), restricted ? "#FF9800" : "#4CAF50", null,
        t("restraint.category_clear_hint"), false);

    for (let i = 0; i < poses.length; i++) {
        const pose = poses[i];
        const x = EDITOR.allowX + i * (EDITOR.allowW + EDITOR.allowGap);
        DrawButton(x, blockY, EDITOR.allowW, EDITOR.btnH, poseLabel(pose),
            draft.allowPose.includes(pose) ? "#FF9800" : "White", null,
            t("restraint.allow_pose_hint", [poseLabel(pose)]), false);
    }

    const forceY = blockY + EDITOR.forceOffset;
    const hasForced = poses.some(pose => draft.setPose.includes(pose));
    DrawText(t("restraint.force"), EDITOR.forceLabelX, forceY + EDITOR.btnH / 2, "White", "Black");
    DrawButton(EDITOR.forceNoneX, forceY, EDITOR.forceNoneW, EDITOR.btnH,
        t("restraint.force_none"), hasForced ? "White" : "#4CAF50", null,
        t("restraint.force_none_hint"), false);
    for (let i = 0; i < poses.length; i++) {
        const pose = poses[i];
        const x = EDITOR.forceX + i * (EDITOR.forceW + EDITOR.forceGap);
        DrawButton(x, forceY, EDITOR.forceW, EDITOR.btnH, poseLabel(pose),
            draft.setPose.includes(pose) ? "#E53935" : "White", null,
            t("restraint.force_pose_hint", [poseLabel(pose)]), false);
    }
}

/**
 * 绘制捆法编辑页
 */
export function drawRestraintEditor() {
    const draft = state.restraintDraft;
    if (!draft) return;

    DrawText(t("restraint.editor_title"), 1500, 360, "White", "Gray");
    DrawText(t("restraint.editor_hint"), 1505, 405, "#fff942", "Black");
    DrawText(t("restraint.name"), EDITOR.nameLabelX, EDITOR.nameLabelY, "White", "Black");
    DrawButton(EDITOR.nameX, EDITOR.nameY, EDITOR.nameW, EDITOR.nameH,
        draft.name || "", "White", null, t("restraint.name_hint"), false);

    Object.values(POSE_CATEGORIES).forEach((category, index) => {
        drawEditorCategory(draft, Object.keys(POSE_CATEGORIES)[index], category, index);
    });

    DrawButton(EDITOR.saveX, EDITOR.bottomY, EDITOR.bottomW, EDITOR.bottomH,
        t("restraint.save"), "#4CAF50", null, t("restraint.save_hint"), false);
    DrawButton(EDITOR.cancelX, EDITOR.bottomY, EDITOR.bottomW, EDITOR.bottomH,
        t("restraint.cancel"), "#9E9E9E", null, t("restraint.cancel_hint"), false);
    DrawButton(TOP_ACCEPT.x, TOP_ACCEPT.y, TOP_ACCEPT.w, TOP_ACCEPT.h,
        "", "White", "Icons/Accept.png", t("restraint.save_hint"));
}

/**
 * 处理捆法编辑页点击
 */
export function handleRestraintEditorClick(item) {
    const draft = state.restraintDraft;
    if (!draft) {
        state.currentView = "restraintList";
        return;
    }
    if (MouseIn(EDITOR.nameX, EDITOR.nameY, EDITOR.nameW, EDITOR.nameH)) {
        changeDraftName(item);
        return;
    }
    if (MouseIn(EDITOR.saveX, EDITOR.bottomY, EDITOR.bottomW, EDITOR.bottomH)
        || MouseIn(TOP_ACCEPT.x, TOP_ACCEPT.y, TOP_ACCEPT.w, TOP_ACCEPT.h)) {
        saveEditor(item);
        return;
    }
    if (MouseIn(EDITOR.cancelX, EDITOR.bottomY, EDITOR.bottomW, EDITOR.bottomH)) {
        state.restraintEditIndex = -1;
        state.restraintDraft = null;
        state.currentView = "restraintList";
        return;
    }

    const categories = Object.values(POSE_CATEGORIES);
    for (let categoryIndex = 0; categoryIndex < categories.length; categoryIndex++) {
        const category = categories[categoryIndex];
        const blockY = EDITOR.startY + categoryIndex * EDITOR.blockStep;
        if (MouseIn(EDITOR.categoryX, blockY, EDITOR.categoryW, EDITOR.btnH)) {
            clearCategoryRules(draft, category);
            return;
        }
        for (let i = 0; i < category.poses.length; i++) {
            const pose = category.poses[i];
            const allowX = EDITOR.allowX + i * (EDITOR.allowW + EDITOR.allowGap);
            if (MouseIn(allowX, blockY, EDITOR.allowW, EDITOR.btnH)) {
                toggleAllowedPose(draft, pose);
                return;
            }
            const forceX = EDITOR.forceX + i * (EDITOR.forceW + EDITOR.forceGap);
            const forceY = blockY + EDITOR.forceOffset;
            if (MouseIn(forceX, forceY, EDITOR.forceW, EDITOR.btnH)) {
                toggleForcedPose(draft, category, pose);
                return;
            }
        }
        const forceY = blockY + EDITOR.forceOffset;
        if (MouseIn(EDITOR.forceNoneX, forceY, EDITOR.forceNoneW, EDITOR.btnH)) {
            clearForcedPose(draft, category);
            return;
        }
    }
}
