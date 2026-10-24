/**
 * 自定义贴图道具 - 精细隐藏页面
 * 逐组切换是否隐藏，覆盖隐藏设置里的分类开关。
 * 分组数据来自 HIDE_CATEGORIES，每组可单独强制隐藏/显示。
 */

import { t, L } from "../i18n/index.js";
import { HIDE_CATEGORIES } from "./constants.js";
import { state } from "./state.js";
import { isGroupHidden, toggleGroupHidden, updateHideArray } from "./hideArray.js";
import { syncItemToServer } from "./serverSync.js";
import { Logger } from "@lib/utils.js";

const PAGE_SIZE = 16; // 2 列 × 8 行
const TAB = { x: 1000, y: 430, w: 220, h: 40, stepX: 230, stepY: 46, cols: 4 };
const LIST_Y = 545;
const ROW_H = 45;
// DrawTextFit 的 X 是文本中心；左右列各留 250px 宽度给组名
const COLUMNS = [
    { labelX: 1075, labelW: 250, toggleX: 1210 },
    { labelX: 1575, labelW: 250, toggleX: 1710 }
];
const TOGGLE_W = 100;
const TOGGLE_H = 40;
const RESET_BTN = { x: 1000, y: 915, w: 180, h: 45 };
const PREV_BTN = { x: 1200, y: 915, w: 150, h: 45 };
const NEXT_BTN = { x: 1650, y: 915, w: 150, h: 45 };
const BACK_BTN = { x: 1885, y: 25, w: 90, h: 90 };

/** 当前分类与可切换的组（拘束分类排除本道具自身所在组） */
function getCategoryGroups(item) {
    const index = Math.min(Math.max(state.hideDetailCategory, 0), HIDE_CATEGORIES.length - 1);
    const category = HIDE_CATEGORIES[index];
    const currentGroup = item?.Asset?.Group?.Name;
    const groups = category.groups.filter(group =>
        !(category.key === "HideItems" && group === currentGroup));
    return { category, groups };
}

function getPageCount(groups) {
    return Math.max(1, Math.ceil(groups.length / PAGE_SIZE));
}

/** 游戏内的组显示名；自定义组或未注册组回退到内部组名 */
function groupLabel(group) {
    try {
        const info = typeof AssetGroupGet === "function" ? AssetGroupGet("Female3DCG", group) : null;
        const label = info?.Description;
        return label && !String(label).startsWith("MISSING") ? label : group;
    } catch (_) {
        return group;
    }
}

function categoryLabel(category) {
    return L(category.label, category.labelEn);
}

/**
 * 绘制精细隐藏页
 * @param {Item} item
 */
export function drawHideDetail(item) {
    const { category, groups } = getCategoryGroups(item);
    const totalPages = getPageCount(groups);
    if (state.hideDetailPage >= totalPages) state.hideDetailPage = totalPages - 1;
    if (state.hideDetailPage < 0) state.hideDetailPage = 0;

    DrawText(t("listView.detailed_hide"), 1500, 360, "White", "Gray");
    DrawText(t("listView.detailed_hide_hint"), 1505, 410, "#fff942", "Gray");

    // 分类标签：两行四列
    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const cat = HIDE_CATEGORIES[i];
        const row = Math.floor(i / TAB.cols);
        const col = i % TAB.cols;
        const x = TAB.x + col * TAB.stepX;
        const y = TAB.y + row * TAB.stepY;
        const active = i === state.hideDetailCategory;
        DrawButton(x, y, TAB.w, TAB.h, categoryLabel(cat),
            active ? "#4CAF50" : "#666666", null, categoryLabel(cat), false);
    }

    // 组列表：两列
    const pageStart = state.hideDetailPage * PAGE_SIZE;
    const visible = groups.slice(pageStart, pageStart + PAGE_SIZE);
    for (let i = 0; i < visible.length; i++) {
        const group = visible[i];
        const col = i % COLUMNS.length;
        const row = Math.floor(i / COLUMNS.length);
        const layout = COLUMNS[col];
        const y = LIST_Y + row * ROW_H;
        const hidden = isGroupHidden(item, group);

        DrawTextFit(groupLabel(group), layout.labelX, y + 24, layout.labelW, "White", "Gray");
        DrawButton(layout.toggleX, y, TOGGLE_W, TOGGLE_H,
            hidden ? t("listView.hidden") : t("listView.shown"),
            hidden ? "#666666" : "#4CAF50",
            null, t("listView.toggle_group_hiding", [groupLabel(group)]), false);
    }

    // 分页与清除覆盖
    DrawButton(RESET_BTN.x, RESET_BTN.y, RESET_BTN.w, RESET_BTN.h,
        t("listView.clear_category_overrides"), "#9E9E9E", null,
        t("listView.clear_category_overrides"), false);
    DrawButton(PREV_BTN.x, PREV_BTN.y, PREV_BTN.w, PREV_BTN.h,
        t("tutorial.prev"), "#555555", null, "", state.hideDetailPage <= 0);
    DrawButton(NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.w, NEXT_BTN.h,
        t("tutorial.next"), "#555555", null, "", state.hideDetailPage >= totalPages - 1);
    DrawText(t("tutorial.page", [state.hideDetailPage + 1, totalPages]), 1500, 942, "White", "Black");

    // 返回隐藏设置
    DrawButton(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h, "", "White",
        "Icons/Exit.png", t("settings.back"));
}

/**
 * 处理精细隐藏页点击
 * @param {Item} item
 */
export function handleHideDetailClick(item) {
    if (!item) return;

    if (MouseIn(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h)) {
        state.currentView = "hide";
        return;
    }

    // 分类标签
    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const row = Math.floor(i / TAB.cols);
        const col = i % TAB.cols;
        const x = TAB.x + col * TAB.stepX;
        const y = TAB.y + row * TAB.stepY;
        if (MouseIn(x, y, TAB.w, TAB.h)) {
            state.hideDetailCategory = i;
            state.hideDetailPage = 0;
            return;
        }
    }

    const { category, groups } = getCategoryGroups(item);
    const totalPages = getPageCount(groups);
    if (state.hideDetailPage >= totalPages) state.hideDetailPage = totalPages - 1;
    if (state.hideDetailPage < 0) state.hideDetailPage = 0;

    if (MouseIn(PREV_BTN.x, PREV_BTN.y, PREV_BTN.w, PREV_BTN.h) && state.hideDetailPage > 0) {
        state.hideDetailPage--;
        return;
    }
    if (MouseIn(NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.w, NEXT_BTN.h) && state.hideDetailPage < totalPages - 1) {
        state.hideDetailPage++;
        return;
    }
    if (MouseIn(RESET_BTN.x, RESET_BTN.y, RESET_BTN.w, RESET_BTN.h)) {
        const overrides = item.Property.HideOverrides;
        if (overrides && typeof overrides === "object" && !Array.isArray(overrides)) {
            const next = { ...overrides };
            for (const group of category.groups) delete next[group];
            item.Property.HideOverrides = next;
            commit(item);
        }
        return;
    }

    const visible = groups.slice(state.hideDetailPage * PAGE_SIZE,
        state.hideDetailPage * PAGE_SIZE + PAGE_SIZE);
    for (let i = 0; i < visible.length; i++) {
        const col = i % COLUMNS.length;
        const row = Math.floor(i / COLUMNS.length);
        const layout = COLUMNS[col];
        const y = LIST_Y + row * ROW_H;
        if (MouseIn(layout.toggleX, y, TOGGLE_W, TOGGLE_H)) {
            const group = visible[i];
            const hidden = toggleGroupHidden(item, group);
            Logger.info(`精细隐藏 - ${group}: ${hidden}`);
            commit(item);
            return;
        }
    }
}

function commit(item) {
    const C = CharacterGetCurrent();
    updateHideArray(item, C);
    syncItemToServer(item);
    if (C) CharacterRefresh(C, false, false);
}
