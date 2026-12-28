import { t, L } from "../i18n/index.js";
import { drawTextureSlots, clickTextureSlots } from "./textureListCanvas.js";
/**
 * 自定义贴图道具 - 列表/隐藏/域名确认页面
 * 包含贴图管理主列表、隐藏设置、添加可信域名确认页面的绘制与点击处理
 */

import {
    MAX_TEXTURE_COUNT, TEXTURES_PER_PAGE, LAYER_NAMES,
    DEFAULT_TEXTURE, DEFAULT_PROPS, HIDE_CATEGORIES, PALETTE_OPEN_BTN, trimTrailingNulls
} from "./constants.js";
import { state, resetDragState, resetActionState, showStatus } from "./state.js";
import { syncItemToServer } from "./serverSync.js";
import { updateHideArray, hasCategoryOverrides } from "./hideArray.js";
import { drawHoverTooltip } from "./hoverTooltip.js";
import { createEditInputs, unregisterPoseHook, cancelColorPreviewTimers } from "./editPanel.js";
import { openPaletteOverview, restorePaletteSnapshot } from "./palettePanel.js";
import { exportConfig, importConfig } from "./importExport.js";
import { Logger } from "@lib/utils.js";
import { extractDomain, addDomainToWhitelist, isPlayerBlocked, togglePlayerBlocked } from "./settings.js";
import { sanitizeIconLayer, refreshCraftingAssetButton } from "./customIcon.js";
import { getLiveTextureItem } from "./textureFocus.js";
import { getPlayScriptItemSnapshot, reportPlayScriptItemChanges } from "./playScriptBridge.js";

// 隐藏设置页布局：异常保护行 + 8 个分类行；说明改为悬浮提示，不再占用纵向空间
const HIDE_GUARD_Y = 450;
const HIDE_ROWS_START_Y = 505;
const HIDE_ROW_HEIGHT = 55;
const HIDE_DETAIL_BTN = { x: 1730, w: 140, h: 40 };
const RESTRAINT_OPEN_BTN = { x: 1000, y: 25, w: 220, h: 45 };
const MUTE_BROADCAST_BTN = { x: 1000, y: 78, w: 220, h: 44 };

/**
 * 绘制添加可信域名确认页面
 */
export function drawAddDomainConfirm() {
    DrawText(t("listView.confirm_trusted_domain"), 1500, 370, "Red", "Gray");

    let y = 440;
    const lines = [{t: t("listView.help_line_1", [state.pendingDomainToAdd]), c: "Cyan"}, {t: "", c: "White"}, {t: t("listView.help_line_2"), c: "White"}, {t: "", c: "White"}, {t: t("listView.help_line_3"), c: "White"}, {t: t("listView.help_line_4"), c: "White"}, {t: t("listView.help_line_5"), c: "White"}, {t: t("listView.help_line_6"), c: "White"}, {t: t("listView.help_line_7"), c: "White"}, {t: "", c: "White"}, {t: t("listView.help_line_8"), c: "Red"}];

    for (const line of lines) {
        DrawText(line.t, 1500, y, line.c, "Black");
        y += 35;
    }

    y += 10;
    DrawButton(1250, y, 200, 50, t("listView.add"), "#4CAF50", null);
    DrawButton(1500, y, 200, 50, t("listView.cancel"), "#9E9E9E", null);
}

/**
 * 处理添加可信域名确认页面点击
 */
export function handleAddDomainConfirmClick(item, data) {
    const baseY = 440 + 35 * 11 + 10;
    const returnToMask = state.returnToMaskAfterTrust === true;
    // 确认添加
    if (MouseIn(1250, baseY, 200, 50)) {
        if (state.pendingDomainToAdd) {
            const success = addDomainToWhitelist(state.pendingDomainToAdd);
            if (success) {
                Logger.info(`已添加可信域名: ${state.pendingDomainToAdd}`);
                showStatus(t("listView.trusted_domain_added", [state.pendingDomainToAdd]), "#4CAF50");
            }
        }
        state.pendingDomainToAdd = null;
        state.currentView = "list";
        if (returnToMask) {
            state.returnToMaskAfterTrust = false;
            state.maskEditing = true;
            state.maskPartSelecting = false;
        }
        // 刷新预览
        const C = CharacterGetCurrent();
        if (C) CharacterRefresh(C, false, false);
        return;
    }
    // 取消
    if (MouseIn(1500, baseY, 200, 50)) {
        state.pendingDomainToAdd = null;
        state.currentView = "list";
        if (returnToMask) {
            state.returnToMaskAfterTrust = false;
            state.maskEditing = true;
            state.maskPartSelecting = false;
        }
        return;
    }
}

/**
 * 绘制隐藏设置页面
 */
export function drawHideSettings(item) {
    // 标题 / 副标题：与主列表页共用同一套居中坐标
    DrawText(t("listView.hide_settings"), 1500, 360, "White", "Gray");
    DrawText(t("listView.choose_which_part_categories_to_hide"), 1505, 410, "#fff942", "Gray");

    // 异常保护总开关：开启后，贴图未就绪/失败/域名不可信时不隐藏任何已选部位
    const guardOn = item.Property?.HideOnlyWhenReady !== false;
    DrawText(t("listView.hide_guard"), 1100, HIDE_GUARD_Y + 20, "White");
    DrawButton(1620, HIDE_GUARD_Y, 100, 40, guardOn ? t("settings.on") : t("settings.off"),
        guardOn ? "#4CAF50" : "#666666", null, "", false);

    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const cat = HIDE_CATEGORIES[i];
        const y = HIDE_ROWS_START_Y + i * HIDE_ROW_HEIGHT;
        const isHidden = item.Property?.[cat.key] === true;
        const hasOverrides = hasCategoryOverrides(item, cat);
        const catLabel = L(cat.label, cat.labelEn);

        DrawText(catLabel, 1100, y + 20, "White");
        DrawButton(1200, y, 400, 40, t("listView.parts", [cat.groups.length]), "White", null,
            t("listView.this_category_covers_groups", [cat.groups.length]), false);
        // 「部分」表示该分类存在逐组覆盖，点击仍然切换整个分类
        const toggleLabel = hasOverrides ? t("listView.partial") : isHidden ? t("listView.hidden") : t("listView.shown");
        const toggleColor = hasOverrides ? "#FFB74D" : isHidden ? "#666666" : "#4CAF50";
        DrawButton(1620, y, 100, 40, toggleLabel, toggleColor,
            null, t("listView.toggle_hiding", [catLabel]), false);
        DrawButton(HIDE_DETAIL_BTN.x, y, HIDE_DETAIL_BTN.w, HIDE_DETAIL_BTN.h,
            t("listView.detailed_adjustment"), "White", null,
            t("listView.detailed_adjustment_help"), false);
    }

    // 确认（返回列表）
    DrawButton(1885, 135, 90, 90, "", "White", "Icons/Accept.png",
        t("listView.confirm_back_to_list"));

    // 异常保护说明：悬浮在整行上时用可换行的大字号提示
    if (MouseIn(1000, HIDE_GUARD_Y, 870, 40)) {
        drawHoverTooltip(t("listView.hide_guard_help"), 900);
    }
}

/**
 * 处理隐藏设置页面点击
 */
export function handleHideSettingsClick(item) {
    // 异常保护总开关
    if (MouseIn(1620, HIDE_GUARD_Y, 100, 40)) {
        if (!item.Property) item.Property = { ...DEFAULT_PROPS };
        item.Property.HideOnlyWhenReady = item.Property.HideOnlyWhenReady === false;
        const C = CharacterGetCurrent();
        updateHideArray(item, C);
        Logger.info(`贴图异常保护切换为: ${item.Property.HideOnlyWhenReady}`);
        syncItemToServer(item);
        if (C) CharacterRefresh(C, false, false);
        return;
    }

    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const cat = HIDE_CATEGORIES[i];
        const y = HIDE_ROWS_START_Y + i * HIDE_ROW_HEIGHT;
        if (MouseIn(1620, y, 100, 40)) {
            if (!item.Property) item.Property = { ...DEFAULT_PROPS };
            item.Property[cat.key] = !(item.Property[cat.key] === true);
            const C = CharacterGetCurrent();
            updateHideArray(item, C);
            Logger.info(`${cat.label} 切换为: ${item.Property[cat.key]}`);
            syncItemToServer(item);
            if (C) CharacterRefresh(C, false, false);
            return;
        }
        if (MouseIn(HIDE_DETAIL_BTN.x, y, HIDE_DETAIL_BTN.w, HIDE_DETAIL_BTN.h)) {
            state.currentView = "hideDetail";
            state.hideDetailCategory = i;
            state.hideDetailPage = 0;
            state.originalHideOverrides = JSON.parse(JSON.stringify(item.Property?.HideOverrides || {}));
            return;
        }
    }

    // 确认（返回列表）
    if (MouseIn(1885, 135, 90, 90)) {
        state.currentView = "list";
        return;
    }
}

/**
 * 绘制主界面：贴图列表
 */
export function drawTextureListMain(item, data, locked = false) {
    const textures = item.Property?.Textures || [];

    DrawText(t("listView.texture_manager"), 1500, 360, "White", "Gray");
    const usedSlots = Math.min(MAX_TEXTURE_COUNT, textures.filter(t => t != null).length);
    DrawText(t("listView.slots_used", [usedSlots, MAX_TEXTURE_COUNT]), 1505, 410, "#ebfe58", "Gray");

    DrawButton(RESTRAINT_OPEN_BTN.x, RESTRAINT_OPEN_BTN.y, RESTRAINT_OPEN_BTN.w, RESTRAINT_OPEN_BTN.h,
        t("restraint.button"), "#8E24AA", null, t("restraint.button_hint"), false);

    const muted = item.Property?.MuteBroadcast === true;
    DrawButton(MUTE_BROADCAST_BTN.x, MUTE_BROADCAST_BTN.y, MUTE_BROADCAST_BTN.w, MUTE_BROADCAST_BTN.h,
        t(muted ? "listView.mute_broadcast_on" : "listView.mute_broadcast_off"),
        muted ? "#FF9800" : "White", null, null, locked);
    if (MouseIn(MUTE_BROADCAST_BTN.x, MUTE_BROADCAST_BTN.y, MUTE_BROADCAST_BTN.w, MUTE_BROADCAST_BTN.h)) {
        const showHint = () => drawHoverTooltip(t("listView.mute_broadcast_hint"), 560);
        if (typeof DrawHoverElements !== "undefined" && Array.isArray(DrawHoverElements)) {
            DrawHoverElements.push(showHint);
        } else {
            showHint();
        }
    }

    // 隐藏设置跳转（右上角图标按钮）
    DrawButton(1665, 25, 90, 90, "", "White", "Icons/Naked.png",
        t("listView.hide_settings_hide_body_parts_clothing"));

    // 教程按钮（确认并退出按钮左侧）
    DrawButton(1775, 135, 90, 90, "", "White", "Icons/Question.png",
        t("listView.tutorial"));
    // 道具调色板总览入口（垃圾桶左侧、教程下方）
    DrawButton(PALETTE_OPEN_BTN.x, PALETTE_OPEN_BTN.y, PALETTE_OPEN_BTN.w, PALETTE_OPEN_BTN.h,
        "", "White", "Icons/ColorChangeMulti.png", t("listView.palette_open_hint"), false);
    const member = CharacterGetCurrent()?.MemberNumber;
    if (Number.isSafeInteger(member) && member > 0 && member !== Player.MemberNumber) {
        DrawButton(1665, 135, 90, 90, "", "White", isPlayerBlocked(member) ? "Icons/Private.png" : "Icons/Public.png",
            t(isPlayerBlocked(member) ? "settings.unblock_images" : "settings.block_images"));
    }

    const startY = 450;
    const itemHeight = 60;

    // 分页计算：基于固定槽位上限
    const totalPages = Math.max(1, Math.ceil(MAX_TEXTURE_COUNT / TEXTURES_PER_PAGE));
    if (state.currentListPage >= totalPages) state.currentListPage = totalPages - 1;
    if (state.currentListPage < 0) state.currentListPage = 0;

    drawTextureSlots(item, locked);
    DrawButton(1885, 245, 90, 90, "", state.deleteMode ? "#f7aaaa" : "White", "Icons/Trash.png",
        state.deleteMode ? t("listView.finish_deleting") : t("listView.delete_mode_click_a_slot_s_delete_button"));

    // 底部按钮固定位置
    const btnY = startY + TEXTURES_PER_PAGE * itemHeight;

    // 翻页按钮：按槽位上限决定页数
    const hasPages = totalPages > 1;
    if (hasPages) {
        DrawButton(1885, 810, 90, 90, "", "White", "Icons/Down.png",
            t("listView.next_page"), !hasPages);
    }
    // 确认并退出：保存同步后关闭对话框
    DrawButton(1885, 135, 90, 90, "", "White", "Icons/Accept.png",
        t("listView.confirm_exit_save_and_close"));

    // 导入导出按钮
    const ioBtnY = btnY + 120;
    DrawButton(1170, ioBtnY, 200, 50, t("listView.export"), "#4CAF50", null,
        t("listView.copy_current_config_to_clipboard"), false);
    DrawButton(1390, ioBtnY, 200, 50, t("listView.import_replace"), "#28639A", null,
        t("listView.replace_all_layers_with_clipboard_config"), false);
    DrawButton(1610, ioBtnY, 200, 50, t("listView.import_append"), "#28639A", null,
        t("listView.append_clipboard_config_after_current_layers"), false);

    // 导入/导出结果提示（任务3：显示在 1505,890）
    if (state.statusMessage && Date.now() < state.statusMessageExpiry) {
        DrawText(state.statusMessage.text, 1505, 890, state.statusMessage.color, "Black");
    }
}

/**
 * 处理主界面点击
 */
export function handleTextureListClick(item, data) {
    if (clickTextureSlots(item, (action, index) => handleSlotAction(item, data, action, index))) return;

    if (MouseIn(RESTRAINT_OPEN_BTN.x, RESTRAINT_OPEN_BTN.y, RESTRAINT_OPEN_BTN.w, RESTRAINT_OPEN_BTN.h)) {
        state.currentView = "restraintList";
        state.restraintPage = 0;
        return;
    }

    // 道具禁声开关：静默同步，不发公屏编辑广播
    if (MouseIn(MUTE_BROADCAST_BTN.x, MUTE_BROADCAST_BTN.y, MUTE_BROADCAST_BTN.w, MUTE_BROADCAST_BTN.h)) {
        const C = CharacterGetCurrent();
        if (item.Property?.LockedBy && (!C || !DialogCanUnlock(C, item))) return;
        if (!item.Property) item.Property = { ...DEFAULT_PROPS, Textures: [] };
        item.Property.MuteBroadcast = item.Property.MuteBroadcast !== true;
        const muted = item.Property.MuteBroadcast;
        syncItemToServer(item, null, { beacon: false });
        if (C) CharacterRefresh(C, false, false);
        showStatus(t(muted ? "listView.mute_broadcast_on_status" : "listView.mute_broadcast_off_status"),
            muted ? "#4CAF50" : "#FFB74D");
        return;
    }

    // 隐藏设置跳转
    if (MouseIn(1665, 25, 90, 90)) {
        state.currentView = "hide";
        return;
    }

    // 教程按钮
    if (MouseIn(1775, 135, 90, 90)) {
        state.currentView = "tutorial";
        state.tutorialPage = 0;
        return;
    }

    // 道具调色板总览入口
    if (MouseIn(PALETTE_OPEN_BTN.x, PALETTE_OPEN_BTN.y, PALETTE_OPEN_BTN.w, PALETTE_OPEN_BTN.h)) {
        openPaletteOverview(item);
        return;
    }

    const startY = 450;
    const itemHeight = 60;

    // 分页计算：基于固定槽位上限
    const totalPages = Math.max(1, Math.ceil(MAX_TEXTURE_COUNT / TEXTURES_PER_PAGE));
    if (state.currentListPage >= totalPages) state.currentListPage = totalPages - 1;
    if (state.currentListPage < 0) state.currentListPage = 0;

    if (MouseIn(1885, 235, 90, 90)) {
        state.deleteMode = !state.deleteMode;
        return;
    }

    // 翻页按钮
    const hasPages = totalPages > 1;
    if (hasPages && MouseIn(1885, 810, 90, 90)) {
        state.currentListPage = (state.currentListPage + 1) % totalPages;
        return;
    }

    // 确认并退出（任务1）：保存同步后关闭整个对话框
    if (MouseIn(1885, 135, 90, 90)) {
        const C = CharacterGetCurrent();
        if (item) {
            if (!item.Property) item.Property = { Textures: [] };
            if (!item.Property.Textures) item.Property.Textures = [];
            // 保存前确保 Hide 数组与开关一致
            updateHideArray(item, C);

            Logger.info("保存贴图数据:", JSON.stringify(item.Property.Textures));
            Logger.info(`隐藏分类 - ${HIDE_CATEGORIES.map(c => `${c.label}: ${item.Property[c.key]}`).join(', ')}`);

            syncItemToServer(item);
            if (C) CharacterRefresh(C, false, false);
            Logger.info("贴图设置已保存并同步");
        }
        // 退出对话框（currentView 为 list，不会被 DialogLeaveFocusItem hook 拦截）
        if (typeof DialogLeaveFocusItem === "function") DialogLeaveFocusItem();
        return;
    }

    // 导入导出按钮
    const btnY = startY + TEXTURES_PER_PAGE * itemHeight;
    const ioBtnY = btnY + 120;

    // 导出配置
    if (MouseIn(1170, ioBtnY, 200, 50)) {
        exportConfig(item);
        return;
    }

    // 覆盖导入
    if (MouseIn(1390, ioBtnY, 200, 50)) {
        importConfig(item, "overwrite");
        return;
    }

    // 追加导入
    if (MouseIn(1610, ioBtnY, 200, 50)) {
        // 预检查：当前已使用槽位达上限，无法追加
        const usedSlots = (item.Property?.Textures || []).filter(t => t != null).length;
        if (usedSlots >= MAX_TEXTURE_COUNT) {
            showStatus(t("listView.texture_limit_reached_max", [MAX_TEXTURE_COUNT]), "#E53935");
            return;
        }
        importConfig(item, "append");
        return;
    }
}

export function handlePlayerBlockClick() {
    const member = CharacterGetCurrent()?.MemberNumber;
    if (state.currentView !== "list" || state.currentEditTexture >= 0 || !MouseIn(1665, 135, 90, 90) || member === Player.MemberNumber || !Number.isSafeInteger(member) || member <= 0) return false;
    togglePlayerBlocked(member);
    return true;
}

/**
 * 从子页面（编辑图层 / 隐藏设置 / 添加域名确认）返回贴图管理列表
 * 若正在编辑图层，则视为「取消编辑」：还原为编辑前数据（新增未保存的空图层则移除）
 */
export function returnToListFromSubview() {
    cancelColorPreviewTimers();
    // 未确认就离开详细调整：还原进入前的逐组覆盖，避免本地预览状态残留
    if (state.currentView === "hideDetail" && state.originalHideOverrides !== null) {
        const item = getLiveTextureItem();
        if (item?.Property) {
            item.Property.HideOverrides = JSON.parse(JSON.stringify(state.originalHideOverrides));
            const C = CharacterGetCurrent();
            updateHideArray(item, C);
            if (C) CharacterRefresh(C, false, false);
        }
        state.originalHideOverrides = null;
    }
    if (state.currentView === "restraintList" || state.currentView === "restraintEdit") {
        state.restraintEditIndex = -1;
        state.restraintDraft = null;
        state.restraintPage = 0;
    }
    if (state.currentView === "palette" && state.originalPaletteSnapshot) {
        const item = getLiveTextureItem();
        if (item) {
            restorePaletteSnapshot(item, state.originalPaletteSnapshot);
            const C = CharacterGetCurrent();
            if (C) CharacterRefresh(C, false, false);
        }
        state.originalPaletteSnapshot = null;
    }

    if (state.currentEditTexture >= 0) {
        const item = getLiveTextureItem();
        if (item) {
            if (!item.Property) item.Property = { Textures: [] };
            if (!item.Property.Textures) item.Property.Textures = [];
            if (state.originalEditTexture) {
                // 编辑已存在图层：深拷贝还原（避免 ActionSettings 引用共享）
                item.Property.Textures[state.currentEditTexture] = JSON.parse(JSON.stringify(state.originalEditTexture));
            } else {
                // 新增但未确认的图层：取消即清空该槽位
                item.Property.Textures[state.currentEditTexture] = null;
                trimTrailingNulls(item.Property.Textures);
            }
            if (state.originalOverridePriority !== undefined) {
                item.Property.OverridePriority = JSON.parse(JSON.stringify(state.originalOverridePriority));
            } else {
                delete item.Property.OverridePriority;
            }
            if (Array.isArray(item.Color) && state.originalEditLayerColor !== undefined) {
                item.Color[state.currentEditTexture] = state.originalEditLayerColor;
            }
            state._fieldsDirty = false;
            state._pendingTextureRefresh = false;
            syncItemToServer(item);
            const C = CharacterGetCurrent();
            if (C) CharacterRefresh(C, false, false);
        }
    }
    state.currentEditTexture = -1;
    state.tempTextureData = null;
    state.maskEditing = false;
    state.playScriptEventsEditing = false;
    state.maskPartSelecting = false;
    state.returnToMaskAfterTrust = false;
    state.originalEditTexture = null;
    state.originalEditLayerColor = undefined;
    state.originalOverridePriority = undefined;
    state.pendingDomainToAdd = null;
    resetActionState();
    unregisterPoseHook();
    resetDragState();
    state.currentView = "list";
}

/** Shared by Canvas buttons; always recheck item and lock permissions. */
export function handleSlotAction(item, data, action, index) {
    if (getLiveTextureItem(item) !== item || state.currentView !== "list" || state.currentEditTexture >= 0) return;
    const C = CharacterGetCurrent();
    if (item.Property?.LockedBy && (!C || !DialogCanUnlock(C, item))) return;
    if (!item.Property) item.Property = { ...DEFAULT_PROPS, Textures: [] };
    const textures = item.Property.Textures ||= [];
    const texture = textures[index];
    if (action === "delete" && state.deleteMode && texture) {
        textures[index] = null;
        trimTrailingNulls(textures);
        if (item.Property.OverridePriority) delete item.Property.OverridePriority[LAYER_NAMES[index]];
        if (sanitizeIconLayer(item.Property.IconLayer) === index) item.Property.IconLayer = -1;
        if (Array.isArray(item.Color) && index < item.Color.length) item.Color[index] = "Default";
    } else if (state.deleteMode) return;
    else if (action === "alias" && texture) {
        const alias = prompt(t("listView.enter_layer_alias_leave_empty_to_clear"), texture.Alias || "");
        if (alias === null) return;
        texture.Alias = alias.trim().slice(0, 200);
    } else if (action === "visible" && texture) {
        const beforeSnap = getPlayScriptItemSnapshot(item.Property);
        texture.Visible = texture.Visible === false;
        texture.CurrentConfigurator = Player.MemberNumber || 0;
        syncItemToServer(item);
        refreshCraftingAssetButton(item);
        if (C) CharacterRefresh(C, false, false);
        reportPlayScriptItemChanges(item, beforeSnap, getPlayScriptItemSnapshot(item.Property), {
            actorUid: Player?.MemberNumber,
        });
        return;
    } else if (action === "icon" && texture) {
        if (sanitizeIconLayer(item.Property.IconLayer) === index) {
            item.Property.IconLayer = -1;
            showStatus(t("listView.icon_cleared"), "#FFB74D");
        } else {
            item.Property.IconLayer = index;
            showStatus(t("listView.icon_set", [index + 1]), "#4CAF50");
        }
    } else if (action === "edit" || action === "add") {
        const value = texture || JSON.parse(JSON.stringify(DEFAULT_TEXTURE));
        state.originalEditTexture = texture ? JSON.parse(JSON.stringify(texture)) : null;
        state.originalEditLayerColor = Array.isArray(item.Color)
            ? (item.Color[index] ?? "Default")
            : (typeof item.Color === "string" ? item.Color : "Default");
        textures[index] = value;
        state.currentEditTexture = index;
        state.tempTextureData = JSON.parse(JSON.stringify(value));
        data.PersistentData ||= {};
        data.PersistentData._originalTexture = JSON.parse(JSON.stringify(value));
        createEditInputs(value);
        resetDragState();
        return;
    } else if (action === "trust" && texture) {
        state.pendingDomainToAdd = extractDomain(texture.TextureURL);
        state.currentView = "addDomainConfirm";
        return;
    } else return;
    syncItemToServer(item);
    refreshCraftingAssetButton(item);
    if (C) CharacterRefresh(C, false, false);
}
