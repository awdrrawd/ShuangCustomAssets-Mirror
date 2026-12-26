/**
 * 自定义贴图道具 - 图层 PlayScript 剧本事件子页与共用辅助
 *
 * 从图层编辑页进入，集中展示/管理该图层的「显示图层时」与「隐藏图层时」两个
 * 独立 UUID 事件（懒生成、立即静默持久化防丢、复制 UUID、二次确认清除、无 PS 只读降级）。
 */

import { t } from "../i18n/index.js";
import { state, showStatus } from "./state.js";
import { syncItemToServer } from "./serverSync.js";
import { sanitizePlayScriptEventId, sanitizePlayScriptEvents } from "./textureValidation.js";
import {
    isPlayScriptEventSupported,
    generatePlayScriptEventId,
    emitPlayScriptSetup,
} from "./playScriptBridge.js";

const TOP_ACCEPT = { x: 1885, y: 135, w: 90, h: 90 };
const BACK_BTN = { x: 1380, y: 850, w: 240, h: 45 };
const CARD_X = 1040;
const CARD_W = 860;
const CARD_H = 140;
const CARDS = [
    { kind: "show", y: 455, titleKey: "playScript.layer_show" },
    { kind: "hide", y: 625, titleKey: "playScript.layer_hide" },
];
const ACTION_BTNS = {
    generate: { x: 1070, w: 180, h: 40 },
    copy: { x: 1270, w: 160, h: 40 },
    clear: { x: 1450, w: 140, h: 40 },
};

function askConfirm(message) {
    return typeof confirm === "function" ? confirm(message) : true;
}

/** 复制 UUID 到剪贴板（无论本机是否安装 PS 均可用） */
export function copyPlayScriptUuid(uuid) {
    const clean = sanitizePlayScriptEventId(uuid);
    if (!clean) return;
    try {
        const clipboard = typeof navigator !== "undefined" ? navigator?.clipboard : null;
        if (clipboard && typeof clipboard.writeText === "function") {
            Promise.resolve(clipboard.writeText(clean))
                .then(() => showStatus(t("playScript.copied"), "#4CAF50"))
                .catch(() => showStatus(t("playScript.copy_failed"), "#FF9800"));
            return;
        }
    } catch {
        // 走失败提示分支
    }
    showStatus(t("playScript.copy_failed"), "#FF9800");
}

/** 统计图层已绑定的显/隐 PlayScript 事件个数（0..2） */
export function layerPlayScriptEventCount(texture) {
    const events = sanitizePlayScriptEvents(texture?.PlayScriptEvents, false);
    return (events.show ? 1 : 0) + (events.hide ? 1 : 0);
}

/** 构建图层显/隐事件悬停提示（供列表按钮与编辑页入口共用） */
export function layerPlayScriptTooltip(texture) {
    const events = sanitizePlayScriptEvents(texture?.PlayScriptEvents, false);
    const lines = [];
    if (events.show) lines.push(`${t("playScript.layer_show")}: ${events.show}`);
    if (events.hide) lines.push(`${t("playScript.layer_hide")}: ${events.hide}`);
    return lines.join(" | ");
}

/** 生成给 PS 编辑器显示的可读入口标签（例如「面纱 · 隐藏」或「槽位 1 · 隐藏」） */
export function formatLayerEventLabel(index, texture, kind) {
    const name = String(texture?.Alias || "").trim() || t("textureListDom.slot", [String(index + 1)]);
    const action = t(kind === "show" ? "listView.shown" : "listView.hidden");
    return t("playScript.layer_event_label", [name, action]);
}

/** 离开图层剧本事件子页，回到图层编辑面板 */
export function leaveLayerPlayScriptEventsPage() {
    state.playScriptEventsEditing = false;
}

function readLayerEventId(texture, kind) {
    const events = texture?.PlayScriptEvents;
    return events && typeof events === "object" ? sanitizePlayScriptEventId(events[kind]) : "";
}

function ensureEventsObject(target) {
    if (!target.PlayScriptEvents || typeof target.PlayScriptEvents !== "object" || Array.isArray(target.PlayScriptEvents)) {
        target.PlayScriptEvents = {};
    }
    return target.PlayScriptEvents;
}

/**
 * 立即静默持久化图层 UUID 到当前道具与取消回滚基线，
 * 避免玩家在 PS 编完剧本后返回 SCA 误点取消导致 UUID 丢失。
 */
function persistLayerEventChange(item, textureIndex, kind, uuid) {
    const temp = state.tempTextureData;
    if (temp) {
        const tempEvents = ensureEventsObject(temp);
        if (uuid) tempEvents[kind] = uuid;
        else delete tempEvents[kind];
    }

    if (!item.Property) item.Property = { Textures: [] };
    if (!Array.isArray(item.Property.Textures)) item.Property.Textures = [];
    let liveTexture = item.Property.Textures[textureIndex];
    if (!liveTexture && temp) {
        liveTexture = JSON.parse(JSON.stringify(temp));
        item.Property.Textures[textureIndex] = liveTexture;
    }
    if (liveTexture) {
        const liveEvents = ensureEventsObject(liveTexture);
        if (uuid) liveEvents[kind] = uuid;
        else delete liveEvents[kind];
    }

    if (uuid) {
        if (state.originalEditTexture) {
            const origEvents = ensureEventsObject(state.originalEditTexture);
            origEvents[kind] = uuid;
        } else if (liveTexture) {
            // 新建尚未确认的槽位：绑定剧本后把当前快照设为回滚基线，防止误点取消删掉已绑图层
            state.originalEditTexture = JSON.parse(JSON.stringify(liveTexture));
        }
    } else if (state.originalEditTexture?.PlayScriptEvents) {
        delete state.originalEditTexture.PlayScriptEvents[kind];
    }

    syncItemToServer(item, null, { beacon: false });
}

function drawEventCard(card, uuid, psSupported) {
    const y = card.y;
    const btnY = y + 82;

    if (typeof MainCanvas !== "undefined" && MainCanvas) {
        MainCanvas.save();
        MainCanvas.fillStyle = "rgba(30, 30, 30, 0.85)";
        MainCanvas.fillRect(CARD_X, y, CARD_W, CARD_H);
        MainCanvas.strokeStyle = uuid ? "#4CAF50" : "#666666";
        MainCanvas.lineWidth = 2;
        MainCanvas.strokeRect(CARD_X, y, CARD_W, CARD_H);
        MainCanvas.restore();
    }

    DrawText(t(card.titleKey), CARD_X + 120, y + 32, "White", "Black");
    const uuidText = uuid ? `UUID: ${uuid}` : t("playScript.unbound");
    const uuidColor = uuid ? "#80DEEA" : "#BDBDBD";
    if (typeof DrawTextFit === "function") {
        DrawTextFit(uuidText, CARD_X + CARD_W / 2, y + 58, CARD_W - 40, uuidColor);
    } else {
        DrawText(uuidText, CARD_X + CARD_W / 2, y + 58, uuidColor, "Black");
    }

    DrawButton(
        ACTION_BTNS.generate.x, btnY, ACTION_BTNS.generate.w, ACTION_BTNS.generate.h,
        uuid ? t("playScript.edit") : t("playScript.generate"),
        psSupported ? (uuid ? "#4CAF50" : "#2196F3") : "#777777",
        null,
        psSupported ? "" : t("playScript.ps_required"),
        !psSupported,
    );

    if (uuid) {
        DrawButton(
            ACTION_BTNS.copy.x, btnY, ACTION_BTNS.copy.w, ACTION_BTNS.copy.h,
            t("playScript.copy"), "White", null, "", false,
        );
        DrawButton(
            ACTION_BTNS.clear.x, btnY, ACTION_BTNS.clear.w, ACTION_BTNS.clear.h,
            t("playScript.clear"), "#f7aaaa", null, "", false,
        );
    }
}

/**
 * 绘制图层剧本事件子页
 */
export function drawLayerPlayScriptEventsPage(item, textureIndex) {
    const temp = state.tempTextureData || item?.Property?.Textures?.[textureIndex] || {};
    const psSupported = isPlayScriptEventSupported();
    const alias = String(temp.Alias || "").trim();

    DrawText(t("playScript.layer_page_title", [textureIndex + 1]), 1500, 360, "White", "Gray");
    if (alias) {
        DrawText(alias, 1500, 405, "#FFE082", "Black");
    }

    for (const card of CARDS) {
        drawEventCard(card, readLayerEventId(temp, card.kind), psSupported);
    }

    if (state.statusMessage && Date.now() < state.statusMessageExpiry) {
        DrawText(state.statusMessage.text, 1500, 810, state.statusMessage.color, "Black");
    }

    DrawButton(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h,
        t("editPanel.back_to_edit_panel"), "White", null, "", false);
    DrawButton(TOP_ACCEPT.x, TOP_ACCEPT.y, TOP_ACCEPT.w, TOP_ACCEPT.h,
        "", "White", "Icons/Accept.png", t("editPanel.back_to_edit_panel"));
}

/**
 * 处理图层剧本事件子页点击
 */
export function handleLayerPlayScriptEventsClick(item, textureIndex) {
    if (MouseIn(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h)
        || MouseIn(TOP_ACCEPT.x, TOP_ACCEPT.y, TOP_ACCEPT.w, TOP_ACCEPT.h)) {
        leaveLayerPlayScriptEventsPage();
        return;
    }

    const temp = state.tempTextureData;
    if (!temp) return;
    const psSupported = isPlayScriptEventSupported();

    for (const card of CARDS) {
        const btnY = card.y + 82;
        const uuid = readLayerEventId(temp, card.kind);

        if (MouseIn(ACTION_BTNS.generate.x, btnY, ACTION_BTNS.generate.w, ACTION_BTNS.generate.h)) {
            if (!psSupported) {
                showStatus(t("playScript.ps_required"), "#FFB74D");
                return;
            }
            const eventId = uuid || generatePlayScriptEventId();
            if (!uuid) {
                persistLayerEventChange(item, textureIndex, card.kind, eventId);
            }
            emitPlayScriptSetup(eventId, formatLayerEventLabel(textureIndex, temp, card.kind));
            showStatus(t("playScript.setup_sent"), "#4CAF50");
            return;
        }

        if (uuid && MouseIn(ACTION_BTNS.copy.x, btnY, ACTION_BTNS.copy.w, ACTION_BTNS.copy.h)) {
            copyPlayScriptUuid(uuid);
            return;
        }

        if (uuid && MouseIn(ACTION_BTNS.clear.x, btnY, ACTION_BTNS.clear.w, ACTION_BTNS.clear.h)) {
            if (askConfirm(t("playScript.clear_confirm"))) {
                persistLayerEventChange(item, textureIndex, card.kind, "");
                showStatus(t("playScript.cleared"), "#FFB74D");
            }
            return;
        }
    }
}
