/**
 * 自定义贴图道具 - 动作限制（捆法）列表与编辑页面
 *
 * 页面只负责编辑 RestraintStates / ActiveRestraintState 并调用
 * normalizeRestraintProperty，把当前捆法同步到 BC 原生 AllowActivePose / Effect，
 * 并应用眼部、口部的表情控制。
 */

import { t, L } from "../i18n/index.js";
import { Logger } from "@lib/utils.js";
import { POSE_CATEGORIES, POSE_LABELS, RESTRAINT_MAX_STATES } from "./constants.js";
import { state, showStatus } from "./state.js";
import { syncItemToServer } from "./serverSync.js";
import { expressionIconPath, poseIconPath } from "../lib/actionIcons.js";
import { drawIconLabelButton } from "./iconLabelButton.js";
import {
    sanitizeRestraintStates,
    sanitizeRestraintState,
    normalizeRestraintProperty,
    applyRestraintActivePose,
    applyRestraintFacialEffects,
    resolveRestraintItem,
    getSwitchableRestraintPoses,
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
    startY: 488,
    blockStep: 44,
    btnH: 32,
    categoryX: 1000,
    categoryW: 100,
    allowX: 1110,
    allowW: 134,
    allowGap: 6,
    bottomY: 815,
    saveX: 1280,
    cancelX: 1480,
    bottomW: 180,
    bottomH: 50,
};
const LEVEL_OPTIONS = [0, 1, 2, 3, 4];
const BTN_ICON_SIZE = 22;
const EYE_BLIND_ROW = { labelX: 1055, labelY: 644, y: 628, x: 1110, w: 110, gap: 6 };
const EYE_STATE_ROW = { labelX: 1055, labelY: 682, y: 666, x: 1110, w: 120, gap: 6 };
const MOUTH_GAG_ROW = { labelX: 1055, labelY: 728, y: 712, x: 1110, w: 100, gap: 6 };
const MOUTH_STATE_ROW = { labelX: 1055, labelY: 766, y: 750, x: 1110, w: 120, gap: 6 };

function touchProperty(item) {
    if (!item.Property || typeof item.Property !== "object") item.Property = {};
    return item.Property;
}

function getStates(item) {
    const { item: target } = resolveRestraintItem(item);
    return withDisplayNames(sanitizeRestraintStates(target?.Property?.RestraintStates));
}

function editorAvailablePoses(item) {
    const { C, item: target } = resolveRestraintItem(item);
    // 排除正在编辑的道具自身当前限制，避免方案启用后无法放宽允许姿势
    return getSwitchableRestraintPoses(C, target);
}

function poseLabel(poseName) {
    const label = POSE_LABELS[poseName];
    return label ? L(label.cn, label.en) : poseName;
}

function categoryLabel(category) {
    return L(category.label, category.labelEn);
}

function levelLabel(level) {
    switch (level) {
        case 1: return t("restraint.level_light");
        case 2: return t("restraint.level_normal");
        case 3: return t("restraint.level_heavy");
        case 4: return t("restraint.level_extreme");
        default: return t("restraint.level_none");
    }
}

// 旧版本的默认名（「捆法 1」「Tie 1」等）太生硬；读取时视为未命名，按内容自动起名
const LEGACY_DEFAULT_NAME_RE = /^(?:捆法|Tie|Mode|Bindung|Lien|Связывание|Зв'язування)\s*\d+$/i;

function isLegacyDefaultName(name) {
    return LEGACY_DEFAULT_NAME_RE.test(String(name || "").trim());
}

/**
 * 根据允许姿势 / 效果生成一个可读的默认名称，例如「轻松背手 · 站立/跪姿」。
 * 重名时追加序号；玩家自己填写名称时不会调用。
 */
function autoStateName(restraintState, takenNames = []) {
    const allowed = Array.isArray(restraintState?.allowPose) ? restraintState.allowPose : [];
    let base = "";
    const full = allowed.filter(pose => POSE_CATEGORIES.BodyFull.poses.includes(pose));
    if (full.length > 0) {
        base = poseLabel(full[0]);
    } else {
        const parts = [];
        const upper = allowed.filter(pose => POSE_CATEGORIES.BodyUpper.poses.includes(pose));
        if (upper.length > 0) {
            parts.push(upper.length === 1 ? poseLabel(upper[0]) : categoryLabel(POSE_CATEGORIES.BodyUpper));
        }
        const lower = allowed.filter(pose => POSE_CATEGORIES.BodyLower.poses.includes(pose));
        if (lower.length > 0) {
            const hasStand = lower.some(pose => pose === "BaseLower" || pose === "LegsClosed" || pose === "Spread");
            const hasKneel = lower.some(pose => pose === "Kneel" || pose === "KneelingSpread");
            if (hasStand && hasKneel) parts.push(`${poseLabel("BaseLower")}/${poseLabel("Kneel")}`);
            else if (hasKneel) parts.push(poseLabel("Kneel"));
            else parts.push(poseLabel("BaseLower"));
        }
        base = parts.join(" · ");
    }
    if (!base) {
        const effectParts = [];
        if (restraintState?.blindLevel > 0) effectParts.push(`${t("restraint.eye_blind")} · ${levelLabel(restraintState.blindLevel)}`);
        else if (restraintState?.eyeExpression === "Closed") effectParts.push(eyeExpressionLabel("Closed"));
        if (restraintState?.gagLevel > 0) effectParts.push(`${t("restraint.mouth_gag")} · ${levelLabel(restraintState.gagLevel)}`);
        else if (restraintState?.mouthExpression) effectParts.push(mouthExpressionLabel(restraintState.mouthExpression));
        base = effectParts.join(" · ");
    }
    if (!base) base = t("restraint.default_name");
    const taken = new Set(takenNames.filter(Boolean));
    let name = base;
    let suffix = 2;
    while (taken.has(name) && suffix < 100) name = `${base} ${suffix++}`;
    return name.slice(0, 40);
}

/** 判断存储的名称是否属于自动命名（空 / 旧默认名 / 与当前内容推导结果一致） */
function isAutoGeneratedName(rawName, stateLike, takenNames = []) {
    const name = String(rawName || "").trim();
    if (!name || isLegacyDefaultName(name)) return true;
    if (name === autoStateName(stateLike, takenNames)) return true;
    const base = autoStateName(stateLike, []);
    if (name === base) return true;
    if (!name.startsWith(`${base} `)) return false;
    return /^\d+$/.test(name.slice(base.length + 1));
}

/** 未命名或旧默认名的状态按内容补上显示名；列表与保存操作会写回道具 */
function withDisplayNames(states) {
    const names = [];
    return states.map(single => {
        let name = single.name;
        if (!name || isLegacyDefaultName(name)) {
            name = autoStateName(single, names);
        }
        names.push(name);
        return name === single.name ? single : { ...single, name };
    });
}

function playerDisplayName() {
    try {
        const C = typeof Player !== "undefined" ? Player : null;
        if (!C) return "?";
        if (typeof CharacterNickname === "function") {
            const nickname = CharacterNickname(C);
            if (nickname) return nickname;
        }
        return C.Nickname || C.Name || `#${C.MemberNumber ?? "?"}`;
    } catch {
        return "?";
    }
}

/** 房间内公开动作播报（与《自定义贴贴》的 announce 一致：Emote + MsgId） */
function announceRestraint(message) {
    try {
        if (typeof CurrentScreen !== "undefined" && CurrentScreen !== "ChatRoom") return;
        if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return;
        if (typeof ServerSend !== "function") return;
        const dict = typeof CommonGenerateUniqueID === "function"
            ? [{ Tag: "MsgId", MsgId: CommonGenerateUniqueID() }] : [];
        ServerSend("ChatRoomChat", { Type: "Emote", Content: message, Dictionary: dict });
    } catch (error) {
        Logger.warn("[ShuangAssets] 动作限制播报失败", error);
    }
}

function eyeExpressionLabel(value) {
    if (value === "Open") return t("restraint.eye_open");
    if (value === "Closed") return t("restraint.eye_closed");
    return t("restraint.no_control");
}

function mouthExpressionLabel(value) {
    if (value === "Open") return t("restraint.mouth_open");
    if (value === "Closed") return t("restraint.mouth_closed");
    if (value === "Tongue" || value === "Ahegao") return t("restraint.mouth_tongue");
    return t("restraint.no_control");
}

function buildStateSummary(restraintState) {
    const parts = [];
    if (restraintState.allowPose.length > 0) {
        parts.push(t("restraint.summary_allow", [restraintState.allowPose.map(poseLabel).join(" / ")]));
    }
    if (restraintState.blindLevel > 0) {
        parts.push(t("restraint.summary_blind", [levelLabel(restraintState.blindLevel)]));
    }
    if (restraintState.eyeExpression) {
        parts.push(t("restraint.summary_eye", [eyeExpressionLabel(restraintState.eyeExpression)]));
    }
    if (restraintState.gagLevel > 0) {
        parts.push(t("restraint.summary_gag", [levelLabel(restraintState.gagLevel)]));
    }
    if (restraintState.mouthExpression) {
        parts.push(t("restraint.summary_mouth", [mouthExpressionLabel(restraintState.mouthExpression)]));
    }
    return parts.length > 0 ? parts.join(" · ") : t("restraint.summary_unrestricted");
}

function syncAndRefresh(item, activeState = null, applyPose = false) {
    const { C, item: target } = resolveRestraintItem(item);
    syncItemToServer(target);
    if (!C) return;
    // 先刷新 AllowedActivePoseMapping，再立即把当前捆法的姿势/眼部/口部效果应用到角色
    CharacterRefresh(C, false, false);
    if (activeState && applyPose) applyRestraintActivePose(C, activeState);
    applyRestraintFacialEffects(C, activeState);
}

function clampRestraintPage(states) {
    const totalPages = Math.max(1, Math.ceil(Math.max(1, states.length) / PAGE_SIZE));
    if (state.restraintPage >= totalPages) state.restraintPage = totalPages - 1;
    if (state.restraintPage < 0) state.restraintPage = 0;
    return totalPages;
}

function activeStateId(item, states) {
    const { item: target } = resolveRestraintItem(item);
    const id = target?.Property?.ActiveRestraintState;
    return states.some(single => single.id === id) ? id : "";
}

function nextStateId(states) {
    let number = 1;
    while (states.some(single => single.id === `r${number}`)) number++;
    return `r${number}`;
}

function openEditor(index, single, autoName = false) {
    state.restraintEditIndex = index;
    state.restraintDraft = JSON.parse(JSON.stringify(single));
    // 自动命名的方案不把旧名字当手动输入：编辑时按当前姿势/效果预览并重新生成
    state.restraintDraftAutoName = Boolean(autoName);
    if (autoName) state.restraintDraft.name = "";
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
        // 留空：保存时按姿势/效果自动起名，玩家也可以点名称手动改名
        name: "",
        allowPose: [],
        blindLevel: 0,
        eyeExpression: "",
        gagLevel: 0,
        mouthExpression: "",
    }, true);
}

function askConfirm(message) {
    return typeof confirm === "function" ? confirm(message) : true;
}

function deleteState(item, index) {
    const { item: target } = resolveRestraintItem(item);
    const property = touchProperty(target);
    const states = getStates(target);
    const removed = states[index];
    if (!removed) return;
    const wasActive = property.ActiveRestraintState === removed.id;
    states.splice(index, 1);
    property.RestraintStates = states;
    const active = normalizeRestraintProperty(property);
    syncAndRefresh(target, active, false);
    showStatus(t("restraint.deleted"), "#4CAF50");
    if (wasActive) announceRestraint(t("restraint.announce_disabled", [playerDisplayName()]));
}

function activateState(item, id) {
    const { item: target } = resolveRestraintItem(item);
    const property = touchProperty(target);
    const states = getStates(target);
    const previousActive = states.find(single => single.id === property.ActiveRestraintState) ?? null;
    property.RestraintStates = states;
    property.ActiveRestraintState = id && states.some(single => single.id === id) ? id : "";
    const active = normalizeRestraintProperty(property);
    syncAndRefresh(target, active, Boolean(active));
    if (active) {
        showStatus(t("restraint.activated", [active.name]), "#4CAF50");
        const who = playerDisplayName();
        if (previousActive && previousActive.id !== active.id) {
            announceRestraint(t("restraint.announce_switched", [who, active.name]));
        } else {
            announceRestraint(t("restraint.announce_enabled", [who, active.name]));
        }
    } else {
        showStatus(t("restraint.deactivated"), "#FFB74D");
        if (previousActive) announceRestraint(t("restraint.announce_disabled", [playerDisplayName()]));
    }
}

function changeDraftName(item) {
    const draft = state.restraintDraft;
    if (!draft) return;
    const states = getStates(item);
    const index = state.restraintEditIndex >= 0 ? state.restraintEditIndex : states.length;
    const autoName = state.restraintDraftAutoName;
    const input = typeof prompt === "function"
        ? prompt(t("restraint.name_prompt"), autoName ? "" : draft.name)
        : null;
    if (input === null) return;
    const trimmed = String(input).trim().slice(0, 40);
    // 留空 = 继续使用「保存时按姿势/效果自动起名」
    draft.name = trimmed;
    state.restraintDraftAutoName = !trimmed;
}

function saveEditor(item) {
    const draft = state.restraintDraft;
    if (!draft) {
        state.currentView = "restraintList";
        return;
    }
    const { item: target } = resolveRestraintItem(item);
    const property = touchProperty(target);
    const states = getStates(target);
    const index = state.restraintEditIndex;
    const autoName = state.restraintDraftAutoName || !(draft.name || "").trim();
    const source = { ...draft, name: (draft.name || "").trim() };
    const cleaned = sanitizeRestraintState(source, index >= 0 ? index : states.length);
    if (!cleaned) {
        state.restraintEditIndex = -1;
        state.restraintDraft = null;
        state.restraintDraftAutoName = false;
        state.currentView = "restraintList";
        return;
    }
    if (autoName || !cleaned.name) {
        const others = states.filter((_, i) => i !== index).map(single => single.name);
        cleaned.name = autoStateName(cleaned, others);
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
    syncAndRefresh(target, active, editedIsActive);
    state.restraintEditIndex = -1;
    state.restraintDraft = null;
    state.restraintDraftAutoName = false;
    state.currentView = "restraintList";
    clampRestraintPage(property.RestraintStates);
    showStatus(t("restraint.saved"), "#4CAF50");
}

function clearCategoryRules(draft, category) {
    const poses = new Set(category.poses);
    draft.allowPose = draft.allowPose.filter(pose => !poses.has(pose));
}

function toggleAllowedPose(draft, pose) {
    const index = draft.allowPose.indexOf(pose);
    if (index >= 0) draft.allowPose.splice(index, 1);
    else draft.allowPose.push(pose);
}

function optionRowHit(row, index) {
    const x = row.x + index * (row.w + row.gap);
    return MouseIn(x, row.y, row.w, EDITOR.btnH);
}

function optionButtonX(row, index) {
    return row.x + index * (row.w + row.gap);
}

function applyOptionClick(draft, row, values, field) {
    for (let i = 0; i < values.length; i++) {
        if (optionRowHit(row, i)) {
            draft[field] = values[i];
            return true;
        }
    }
    return false;
}

function restraintDiagnosticText() {
    try {
        const C = typeof Player !== "undefined" ? Player : null;
        if (!C) return "";
        const debug = globalThis.__scaRestraintDebug || {};
        const getExpression = group => {
            const entry = typeof InventoryGet === "function" ? InventoryGet(C, group) : null;
            return entry?.Property?.Expression ?? "无";
        };
        const drawEntry = Array.isArray(C.DrawAppearance)
            ? C.DrawAppearance.find(entry => entry?.Asset?.Group?.Name === "Eyes")
            : null;
        const drawEye = drawEntry?.Property?.Expression ?? "无";
        const eyeEntry = typeof InventoryGet === "function" ? InventoryGet(C, "Eyes") : null;
        const eyeAsset = eyeEntry?.Asset?.Name ?? debug.eyeAsset ?? "?";
        const blind = typeof C.GetBlindLevel === "function" ? C.GetBlindLevel() : "?";
        const cachedBlind = C._BlindLevel == null ? "空" : C._BlindLevel;
        let externalMods = "无";
        try {
            const info = globalThis.bcModSdk && typeof globalThis.bcModSdk.getPatchingInfo === "function"
                ? globalThis.bcModSdk.getPatchingInfo().get("Player.GetBlindLevel") : null;
            const mods = info && Array.isArray(info.hookedByMods)
                ? info.hookedByMods.filter(name => name && name !== "ShuangCustomAssets") : [];
            if (mods.length > 0) externalMods = mods.join(",");
        } catch { /* 诊断失败忽略 */ }
        const effects = Array.isArray(C.Effect) && C.Effect.length > 0 ? C.Effect.join(",") : "-";
        const pose = Array.isArray(C.ActivePose) ? C.ActivePose.join("+") : "";
        const screen = typeof CurrentScreen !== "undefined" ? CurrentScreen : "?";
        const errorText = debug.lastError ? ` 错:${debug.lastError}` : "";
        return `[诊断] 屏:${screen} 外部:${externalMods} 效果:${effects} 失明:${blind}/缓${cachedBlind} 眼:${getExpression("Eyes")}/${getExpression("Eyes2")}(${eyeAsset}) 画眼:${drawEye} 口:${getExpression("Mouth")} 姿:${pose}${errorText}`;
    } catch {
        return "";
    }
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

    const diagnostic = restraintDiagnosticText();
    if (diagnostic) {
        DrawTextFit(diagnostic, 1500, 900, 1700, "#80D8FF");
    }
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
            const taken = states.filter((_, i) => i !== index).map(entry => entry.name);
            openEditor(index, single, isAutoGeneratedName(single.name, single, taken));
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

function drawEditorCategory(draft, cat, index, availablePoses) {
    const blockY = EDITOR.startY + index * EDITOR.blockStep;
    const poses = cat.poses;
    const restricted = poses.some(pose => draft.allowPose.includes(pose));
    DrawButton(EDITOR.categoryX, blockY, EDITOR.categoryW, EDITOR.btnH,
        categoryLabel(cat), restricted ? "#FF9800" : "#4CAF50", null,
        t("restraint.category_clear_hint"), false);

    for (let i = 0; i < poses.length; i++) {
        const pose = poses[i];
        const x = EDITOR.allowX + i * (EDITOR.allowW + EDITOR.allowGap);
        const selected = draft.allowPose.includes(pose);
        const available = availablePoses.has(pose);
        drawIconLabelButton(x, blockY, EDITOR.allowW, EDITOR.btnH, poseLabel(pose),
            selected ? "#FF9800" : available ? "White" : "#BDBDBD",
            poseIconPath(pose), BTN_ICON_SIZE,
            available || selected
                ? t("restraint.allow_pose_hint", [poseLabel(pose)])
                : t("restraint.pose_unavailable"));
    }
}

function drawOptionRow(row, label, options, selectedValue) {
    DrawText(label, row.labelX, row.labelY, "White", "Black");
    options.forEach((option, index) => {
        drawIconLabelButton(optionButtonX(row, index), row.y, row.w, EDITOR.btnH,
            option.label, option.value === selectedValue ? "#FF9800" : "White",
            option.icon, BTN_ICON_SIZE, option.hint);
    });
}

function drawEyeMouthSections(draft) {
    const blindOptions = LEVEL_OPTIONS.slice(0, 4).map(value => ({
        value, label: levelLabel(value), hint: t("restraint.blind_level_hint", [levelLabel(value)]),
    }));
    const eyeOptions = [
        { value: "", label: t("restraint.no_control"), hint: t("restraint.eye_state_hint") },
        // BC 原版 Eyes 组没有 Open token（睁眼 = 默认表情），其图标为 Default.png
        { value: "Open", label: eyeExpressionLabel("Open"), icon: expressionIconPath("Eyes", "Default"), hint: t("restraint.eye_state_hint") },
        { value: "Closed", label: eyeExpressionLabel("Closed"), icon: expressionIconPath("Eyes", "Closed"), hint: t("restraint.eye_state_hint") },
    ];
    const gagOptions = LEVEL_OPTIONS.slice(0, 5).map(value => ({
        value, label: levelLabel(value), hint: t("restraint.gag_level_hint", [levelLabel(value)]),
    }));
    const mouthOptions = [
        { value: "", label: t("restraint.no_control"), hint: t("restraint.mouth_state_hint") },
        { value: "Open", label: mouthExpressionLabel("Open"), icon: expressionIconPath("Mouth", "Open"), hint: t("restraint.mouth_state_hint") },
        // BC 原版 Mouth 组没有 Closed token（闭嘴 = 默认表情），其图标为 Default.png
        { value: "Closed", label: mouthExpressionLabel("Closed"), icon: expressionIconPath("Mouth", "Default"), hint: t("restraint.mouth_state_hint") },
        // 伸舌在规则里写入 Mouth.Property.Expression = "Ahegao"，使用对应原生图标
        { value: "Tongue", label: mouthExpressionLabel("Tongue"), icon: expressionIconPath("Mouth", "Ahegao"), hint: t("restraint.mouth_state_hint") },
    ];
    drawOptionRow(EYE_BLIND_ROW, t("restraint.eye_blind"), blindOptions, draft.blindLevel);
    drawOptionRow(EYE_STATE_ROW, t("restraint.eye_state"), eyeOptions, draft.eyeExpression);
    drawOptionRow(MOUTH_GAG_ROW, t("restraint.mouth_gag"), gagOptions, draft.gagLevel);
    drawOptionRow(MOUTH_STATE_ROW, t("restraint.mouth_state"), mouthOptions, draft.mouthExpression);
}

/**
 * 绘制捆法编辑页
 */
export function drawRestraintEditor(item) {
    const draft = state.restraintDraft;
    if (!draft) return;

    const states = item ? getStates(item) : [];
    const index = state.restraintEditIndex;
    const otherNames = states.filter((_, i) => i !== index).map(single => single.name);
    const displayName = state.restraintDraftAutoName
        ? autoStateName(draft, otherNames)
        : draft.name || autoStateName(draft, otherNames);

    DrawText(t("restraint.editor_title"), 1500, 360, "White", "Gray");
    DrawText(t("restraint.editor_hint"), 1505, 405, "#fff942", "Black");
    DrawText(t("restraint.name"), EDITOR.nameLabelX, EDITOR.nameLabelY, "White", "Black");
    DrawButton(EDITOR.nameX, EDITOR.nameY, EDITOR.nameW, EDITOR.nameH,
        displayName || t("restraint.default_name"), "White", null, t("restraint.name_hint"), false);

    const availablePoses = editorAvailablePoses(item);
    Object.values(POSE_CATEGORIES).forEach((category, index) => {
        drawEditorCategory(draft, category, index, availablePoses);
    });
    drawEyeMouthSections(draft);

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
        state.restraintDraftAutoName = false;
        state.currentView = "restraintList";
        return;
    }

    const availablePoses = editorAvailablePoses(item);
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
                const selected = draft.allowPose.includes(pose);
                if (!selected && !availablePoses.has(pose)) {
                    showStatus(t("restraint.pose_unavailable"), "#FFB74D");
                    return;
                }
                toggleAllowedPose(draft, pose);
                return;
            }
        }
    }

    if (applyOptionClick(draft, EYE_BLIND_ROW, [0, 1, 2, 3], "blindLevel")) return;
    if (applyOptionClick(draft, EYE_STATE_ROW, ["", "Open", "Closed"], "eyeExpression")) return;
    if (applyOptionClick(draft, MOUTH_GAG_ROW, [0, 1, 2, 3, 4], "gagLevel")) return;
    if (applyOptionClick(draft, MOUTH_STATE_ROW, ["", "Open", "Closed", "Tongue"], "mouthExpression")) return;
}
