/**
 * 自定义贴图道具 - 道具调色板总览页
 *
 * 从贴图管理外层入口进入，提供：
 * - 全部图层一键修改颜色 / 一键重置原色 / 一键切换 6 种染色模式
 * - 分页列出所有已配置图层（含裁剪并实时着色的略缩图、槽位号与图层名）
 * - 单层独立修改颜色（原生色盘 + Hex 输入）、单层重置、单层切换染色模式
 * - 拖动时复用编辑页的降采样 + 节流预览管线；取消可完整回滚颜色与染色模式
 */

import { t } from "../i18n/index.js";
import {
    MAX_TEXTURE_COUNT,
    PALETTE_PAGE_SIZE,
    FIELD_PALETTE_ALL_PICKER,
    FIELD_PALETTE_ALL_HEX,
    FIELD_PALETTE_ROW_PICKER_PREFIX,
    FIELD_PALETTE_ROW_HEX_PREFIX,
} from "./constants.js";
import { state, showStatus } from "./state.js";
import { syncItemToServer } from "./serverSync.js";
import { textureStatus } from "./textureListCanvas.js";
import { getLiveTextureItem } from "./textureFocus.js";
import { drawHoverTooltip } from "./hoverTooltip.js";
import {
    ensureEditableColorArray,
    scheduleCharacterColorPreview,
    applyEditLayerColor,
    cancelColorPreviewTimers,
} from "./editPanel.js";
import { drawTrimmedFitted } from "@lib/imageTrim.js";
import {
    COLORIZE_MODES,
    normalizeColorizeMode,
    nextColorizeMode,
    parseHexColor,
    resolveLayerHexColor,
    applyCanvasColorize,
} from "@lib/textureColorize.mjs";

export const PALETTE_LAYOUT = Object.freeze({
    titleX: 1500,
    titleY: 360,
    accept: Object.freeze({ x: 1885, y: 135, w: 90, h: 90 }),
    batchCard: Object.freeze({ x: 1010, y: 392, w: 955, h: 104 }),
    allLabelX: 1085,
    allColorY: 400,
    allPicker: Object.freeze({ x: 1170, y: 400, w: 52, h: 40 }),
    allHex: Object.freeze({ x: 1230, y: 400, w: 115, h: 40 }),
    allReset: Object.freeze({ x: 1355, y: 400, w: 120, h: 40 }),
    summaryX: 1715,
    summaryY: 420,
    allModeY: 448,
    allModeStartX: 1170,
    allModeStep: 130,
    allModeW: 122,
    allModeH: 38,
    rowStartY: 508,
    rowStep: 74,
    rowX: 1010,
    rowW: 955,
    rowH: 64,
    thumbSize: 60,
    thumbOffsetX: 6,
    thumbOffsetY: 2,
    nameX: 1086,
    nameW: 318,
    rowPicker: Object.freeze({ x: 1415, offsetY: 12, w: 52, h: 40 }),
    rowHex: Object.freeze({ x: 1475, offsetY: 12, w: 104, h: 40 }),
    rowReset: Object.freeze({ x: 1588, offsetY: 12, w: 78, h: 40 }),
    rowMode: Object.freeze({ x: 1676, offsetY: 12, w: 220, h: 40 }),
    bottomY: 898,
    bottomH: 44,
    prevBtn: Object.freeze({ x: 1060, y: 898, w: 130, h: 44 }),
    pageInfoX: 1255,
    pageInfoY: 920,
    nextBtn: Object.freeze({ x: 1320, y: 898, w: 130, h: 44 }),
    saveBtn: Object.freeze({ x: 1620, y: 898, w: 165, h: 44 }),
    cancelBtn: Object.freeze({ x: 1800, y: 898, w: 130, h: 44 }),
    statusX: 1490,
    statusY: 968,
    hoverPreview: Object.freeze({ x: 1350, y: 40, size: 280 }),
});

const THUMB_CACHE_MAX_VARIANTS = 4;
const thumbnailCache = new WeakMap();

/** 获取所有已配置的非空图层（按槽位顺序，上限 MAX_TEXTURE_COUNT） */
export function getConfiguredLayers(item) {
    const textures = Array.isArray(item?.Property?.Textures) ? item.Property.Textures : [];
    const entries = [];
    const limit = Math.min(MAX_TEXTURE_COUNT, textures.length);
    for (let i = 0; i < limit; i++) {
        const texture = textures[i];
        if (texture && typeof texture === "object") {
            entries.push({ index: i, texture });
        }
    }
    return entries;
}

function getPageSlice(entries) {
    const totalPages = Math.max(1, Math.ceil(entries.length / PALETTE_PAGE_SIZE));
    if (state.palettePage >= totalPages) state.palettePage = totalPages - 1;
    if (state.palettePage < 0) state.palettePage = 0;
    const start = state.palettePage * PALETTE_PAGE_SIZE;
    return {
        page: state.palettePage,
        totalPages,
        items: entries.slice(start, start + PALETTE_PAGE_SIZE),
    };
}

/** 记录调色板总览进入前的颜色与各图层染色模式快照（供取消回滚） */
export function capturePaletteSnapshot(item) {
    const colors = Array.isArray(item?.Color)
        ? [...item.Color]
        : (typeof item?.Color === "string" ? item.Color : undefined);
    const textures = Array.isArray(item?.Property?.Textures) ? item.Property.Textures : [];
    const modes = [];
    const limit = Math.min(MAX_TEXTURE_COUNT, textures.length);
    for (let i = 0; i < limit; i++) {
        const texture = textures[i];
        if (!texture || typeof texture !== "object") continue;
        const actionModes = {};
        if (texture.ActionSettings && typeof texture.ActionSettings === "object" && !Array.isArray(texture.ActionSettings)) {
            for (const [key, entry] of Object.entries(texture.ActionSettings)) {
                if (entry && typeof entry === "object" && entry.ColorizeMode !== undefined) {
                    actionModes[key] = entry.ColorizeMode;
                }
            }
        }
        modes.push({
            index: i,
            colorizeMode: texture.ColorizeMode,
            actionModes,
        });
    }
    return { colors, modes };
}

/** 取消调色板总览时恢复快照 */
export function restorePaletteSnapshot(item, snapshot) {
    if (!item || !snapshot) return;
    if (Array.isArray(snapshot.colors)) {
        item.Color = [...snapshot.colors];
    } else if (typeof snapshot.colors === "string") {
        item.Color = snapshot.colors;
    }
    const textures = Array.isArray(item?.Property?.Textures) ? item.Property.Textures : [];
    if (Array.isArray(snapshot.modes)) {
        for (const saved of snapshot.modes) {
            const texture = textures[saved.index];
            if (!texture || typeof texture !== "object") continue;
            if (saved.colorizeMode === undefined) delete texture.ColorizeMode;
            else texture.ColorizeMode = saved.colorizeMode;
            if (saved.actionModes && texture.ActionSettings && typeof texture.ActionSettings === "object") {
                for (const [key, mode] of Object.entries(saved.actionModes)) {
                    if (texture.ActionSettings[key] && typeof texture.ActionSettings[key] === "object") {
                        texture.ActionSettings[key].ColorizeMode = mode;
                    }
                }
            }
        }
    }
}

/** 从贴图管理列表打开道具调色板总览 */
export function openPaletteOverview(item) {
    state.originalPaletteSnapshot = capturePaletteSnapshot(item);
    state.palettePage = 0;
    state.deleteMode = false;
    state.currentView = "palette";
}

/** 返回全部已配置图层共用的染色模式；不一致或为空时返回 null */
export function getUniformPaletteMode(entries) {
    if (!Array.isArray(entries) || entries.length === 0) return null;
    const first = normalizeColorizeMode(entries[0].texture?.ColorizeMode);
    for (let i = 1; i < entries.length; i++) {
        if (normalizeColorizeMode(entries[i].texture?.ColorizeMode) !== first) return null;
    }
    return first;
}

/** 返回全部已配置图层共用的十六进制颜色；不一致或含 Default 时返回 null */
export function getUniformPaletteColor(item, entries) {
    if (!Array.isArray(entries) || entries.length === 0) return null;
    const first = resolveLayerHexColor(null, item, entries[0].index);
    if (!first) return null;
    for (let i = 1; i < entries.length; i++) {
        if (resolveLayerHexColor(null, item, entries[i].index) !== first) return null;
    }
    return first;
}

/** 修改单个图层的染色模式，同时同步该图层已存在 ColorizeMode 的动作覆盖项 */
export function applyLayerColorizeMode(texture, mode) {
    if (!texture || typeof texture !== "object") return;
    const normalized = normalizeColorizeMode(mode);
    texture.ColorizeMode = normalized;
    if (texture.ActionSettings && typeof texture.ActionSettings === "object" && !Array.isArray(texture.ActionSettings)) {
        for (const entry of Object.values(texture.ActionSettings)) {
            if (entry && typeof entry === "object" && entry.ColorizeMode !== undefined) {
                entry.ColorizeMode = normalized;
            }
        }
    }
}

/** 批量修改全部已配置图层的颜色（传入非 hex / "Default" 则全部重置为 Default） */
export function applyPaletteColorAll(item, rawColor, { interactive = false } = {}) {
    if (!item) return;
    const parsed = parseHexColor(rawColor);
    const colors = ensureEditableColorArray(item);
    if (parsed) {
        const entries = getConfiguredLayers(item);
        for (const entry of entries) {
            colors[entry.index] = parsed.hex;
        }
    } else {
        colors.fill("Default");
    }
    item.Color = colors;
    scheduleCharacterColorPreview(interactive);
}

/** 批量修改全部已配置图层的染色模式 */
export function applyPaletteModeAll(item, mode) {
    if (!item) return;
    const normalized = normalizeColorizeMode(mode);
    const entries = getConfiguredLayers(item);
    for (const entry of entries) {
        applyLayerColorizeMode(entry.texture, normalized);
    }
    scheduleCharacterColorPreview(false);
}

function getColorizedThumbnailCanvas(img, size, hexColor, mode) {
    if (!img || typeof img !== "object" || !hexColor || mode === "off") return null;
    if (typeof document === "undefined" || typeof document.createElement !== "function") return null;

    let variants = thumbnailCache.get(img);
    if (!variants) {
        variants = new Map();
        thumbnailCache.set(img, variants);
    }
    const key = `${size}|${hexColor}|${mode}`;
    if (variants.has(key)) {
        const cached = variants.get(key);
        // 简单 LRU 刷新顺序
        variants.delete(key);
        variants.set(key, cached);
        return cached;
    }

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext?.("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);
    const drawn = drawTrimmedFitted(ctx, img, 0, 0, size, size);
    if (!drawn) return null;
    const applied = applyCanvasColorize(ctx, size, size, hexColor, mode, 1);
    if (!applied) return null;

    if (variants.size >= THUMB_CACHE_MAX_VARIANTS) {
        const oldestKey = variants.keys().next().value;
        variants.delete(oldestKey);
    }
    variants.set(key, canvas);
    return canvas;
}

/** 绘制带自动裁边与实时染色的图层略缩图（CORS 污染或未着色时自动走原图） */
export function drawLayerThumbnail(img, x, y, size, hexColor, mode) {
    if (!img || typeof MainCanvas === "undefined" || !MainCanvas) return false;
    const normalizedMode = normalizeColorizeMode(mode);
    if (hexColor && normalizedMode !== "off") {
        const tinted = getColorizedThumbnailCanvas(img, size, hexColor, normalizedMode);
        if (tinted) {
            MainCanvas.drawImage(tinted, x, y, size, size);
            return true;
        }
    }
    return drawTrimmedFitted(MainCanvas, img, x, y, size, size);
}

function drawThumbnailHoverPreview(img, hexColor, mode) {
    const { x, y, size } = PALETTE_LAYOUT.hoverPreview;
    MainCanvas.save();
    MainCanvas.fillStyle = "#333333";
    MainCanvas.fillRect(x, y, size, size);
    MainCanvas.strokeStyle = "White";
    MainCanvas.lineWidth = 2;
    MainCanvas.strokeRect(x, y, size, size);
    drawLayerThumbnail(img, x + 8, y + 8, size - 16, hexColor, mode);
    MainCanvas.restore();
}

function rowPickerId(row) {
    return `${FIELD_PALETTE_ROW_PICKER_PREFIX}${row}`;
}

function rowHexId(row) {
    return `${FIELD_PALETTE_ROW_HEX_PREFIX}${row}`;
}

// 调色板 DOM 输入框只创建一次，缓存引用避免每帧几十次 getElementById
const _paletteDom = { allPicker: null, allHex: null, pickers: [], hexes: [] };

function canEditPalette(item) {
    if (!item?.Property?.LockedBy) return true;
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    return Boolean(C && typeof DialogCanUnlock === "function" && DialogCanUnlock(C, item));
}

function getRowEntry(item, row) {
    const entries = getConfiguredLayers(item);
    const { items } = getPageSlice(entries);
    return items[row] || null;
}

function cachedEl(cached, id) {
    if (cached && cached.isConnected === true) return cached;
    return document.getElementById(id);
}

function syncBatchInputs(item, entries) {
    if (typeof document === "undefined") return;
    const uniformHex = getUniformPaletteColor(item, entries);
    const allPicker = cachedEl(_paletteDom.allPicker, FIELD_PALETTE_ALL_PICKER);
    if (allPicker && document.activeElement !== allPicker) {
        const next = (uniformHex || "#FFFFFF").toLowerCase();
        if (allPicker.value !== next) allPicker.value = next;
    }
    const allHex = cachedEl(_paletteDom.allHex, FIELD_PALETTE_ALL_HEX);
    if (allHex && document.activeElement !== allHex) {
        const next = uniformHex || "";
        if (allHex.value !== next) allHex.value = next;
    }
}

function syncRowInputs(item, pageItems) {
    if (typeof document === "undefined") return;
    for (let row = 0; row < PALETTE_PAGE_SIZE; row++) {
        const entry = pageItems[row];
        const hex = entry ? resolveLayerHexColor(null, item, entry.index) : null;
        const pickerEl = cachedEl(_paletteDom.pickers[row], rowPickerId(row));
        if (pickerEl && document.activeElement !== pickerEl) {
            const next = (hex || "#FFFFFF").toLowerCase();
            if (pickerEl.value !== next) pickerEl.value = next;
        }
        const hexEl = cachedEl(_paletteDom.hexes[row], rowHexId(row));
        if (hexEl && document.activeElement !== hexEl) {
            const next = hex || "";
            if (hexEl.value !== next) hexEl.value = next;
        }
    }
}

/** 创建调色板总览页面的 DOM 输入控件（2 个全局 + 5 行单层，分页复用） */
export function createPaletteDomInputs() {
    if (state._paletteInputsReady) return;
    if (typeof ElementCreateInput !== "function") return;
    state._paletteInputsReady = true;

    const allPicker = ElementCreateInput(FIELD_PALETTE_ALL_PICKER, "color", "#ffffff");
    _paletteDom.allPicker = allPicker;
    allPicker.style.padding = "2px";
    allPicker.style.cursor = "pointer";
    const handleAllPicker = interactive => {
        const item = getLiveTextureItem();
        if (!item || !canEditPalette(item)) return;
        const parsed = parseHexColor(allPicker.value);
        if (!parsed) return;
        applyPaletteColorAll(item, parsed.hex, { interactive });
        const allHex = document.getElementById(FIELD_PALETTE_ALL_HEX);
        if (allHex && document.activeElement !== allHex) allHex.value = parsed.hex;
        syncRowInputs(item, getPageSlice(getConfiguredLayers(item)).items);
    };
    allPicker.addEventListener("input", () => handleAllPicker(true));
    allPicker.addEventListener("change", () => handleAllPicker(false));

    const allHex = ElementCreateInput(FIELD_PALETTE_ALL_HEX, "text", "", 7);
    _paletteDom.allHex = allHex;
    allHex.placeholder = "Default";
    allHex.addEventListener("input", () => {
        const item = getLiveTextureItem();
        if (!item || !canEditPalette(item)) return;
        const raw = allHex.value.trim();
        if (!raw || raw.toLowerCase() === "default") {
            applyPaletteColorAll(item, "Default", { interactive: false });
            syncRowInputs(item, getPageSlice(getConfiguredLayers(item)).items);
            return;
        }
        const parsed = parseHexColor(raw);
        if (!parsed) return;
        applyPaletteColorAll(item, parsed.hex, { interactive: true });
        if (document.activeElement !== allPicker) allPicker.value = parsed.hex.toLowerCase();
        syncRowInputs(item, getPageSlice(getConfiguredLayers(item)).items);
    });
    allHex.addEventListener("change", () => {
        const item = getLiveTextureItem();
        if (!item || !canEditPalette(item)) return;
        const raw = allHex.value.trim();
        if (!raw || raw.toLowerCase() === "default") {
            applyPaletteColorAll(item, "Default", { interactive: false });
            allHex.value = "";
            allPicker.value = "#ffffff";
            syncRowInputs(item, getPageSlice(getConfiguredLayers(item)).items);
            return;
        }
        const parsed = parseHexColor(raw);
        if (parsed) {
            applyPaletteColorAll(item, parsed.hex, { interactive: false });
            allHex.value = parsed.hex;
            allPicker.value = parsed.hex.toLowerCase();
            syncRowInputs(item, getPageSlice(getConfiguredLayers(item)).items);
        } else {
            const uniformHex = getUniformPaletteColor(item, getConfiguredLayers(item));
            allHex.value = uniformHex || "";
        }
    });

    for (let row = 0; row < PALETTE_PAGE_SIZE; row++) {
        const pickerEl = ElementCreateInput(rowPickerId(row), "color", "#ffffff");
        _paletteDom.pickers[row] = pickerEl;
        pickerEl.style.padding = "2px";
        pickerEl.style.cursor = "pointer";
        const hexEl = ElementCreateInput(rowHexId(row), "text", "", 7);
        _paletteDom.hexes[row] = hexEl;
        hexEl.placeholder = "Default";

        const handleRowPicker = interactive => {
            const item = getLiveTextureItem();
            if (!item || !canEditPalette(item)) return;
            const entry = getRowEntry(item, row);
            if (!entry) return;
            const parsed = parseHexColor(pickerEl.value);
            if (!parsed) return;
            applyEditLayerColor(item, entry.index, parsed.hex, { interactive });
            if (document.activeElement !== hexEl) hexEl.value = parsed.hex;
            syncBatchInputs(item, getConfiguredLayers(item));
        };
        pickerEl.addEventListener("input", () => handleRowPicker(true));
        pickerEl.addEventListener("change", () => handleRowPicker(false));

        hexEl.addEventListener("input", () => {
            const item = getLiveTextureItem();
            if (!item || !canEditPalette(item)) return;
            const entry = getRowEntry(item, row);
            if (!entry) return;
            const raw = hexEl.value.trim();
            if (!raw || raw.toLowerCase() === "default") {
                applyEditLayerColor(item, entry.index, "Default", { interactive: false });
                if (document.activeElement !== pickerEl) pickerEl.value = "#ffffff";
                syncBatchInputs(item, getConfiguredLayers(item));
                return;
            }
            const parsed = parseHexColor(raw);
            if (!parsed) return;
            applyEditLayerColor(item, entry.index, parsed.hex, { interactive: true });
            if (document.activeElement !== pickerEl) pickerEl.value = parsed.hex.toLowerCase();
            syncBatchInputs(item, getConfiguredLayers(item));
        });
        hexEl.addEventListener("change", () => {
            const item = getLiveTextureItem();
            if (!item || !canEditPalette(item)) return;
            const entry = getRowEntry(item, row);
            if (!entry) return;
            const raw = hexEl.value.trim();
            if (!raw || raw.toLowerCase() === "default") {
                applyEditLayerColor(item, entry.index, "Default", { interactive: false });
                hexEl.value = "";
                pickerEl.value = "#ffffff";
                syncBatchInputs(item, getConfiguredLayers(item));
                return;
            }
            const parsed = parseHexColor(raw);
            if (parsed) {
                applyEditLayerColor(item, entry.index, parsed.hex, { interactive: false });
                hexEl.value = parsed.hex;
                pickerEl.value = parsed.hex.toLowerCase();
                syncBatchInputs(item, getConfiguredLayers(item));
            } else {
                hexEl.value = resolveLayerHexColor(null, item, entry.index) || "";
            }
        });
    }
}

/** 每帧同步调色板总览 DOM 输入控件的显示位置与值 */
export function positionPaletteDomInputs(item, locked = false) {
    if (typeof document === "undefined" || typeof ElementPosition !== "function") return;
    const showing = state.currentView === "palette" && state.currentEditTexture < 0;
    const entries = showing ? getConfiguredLayers(item) : [];
    const { items } = getPageSlice(entries);
    const L = PALETTE_LAYOUT;

    const allPicker = cachedEl(_paletteDom.allPicker, FIELD_PALETTE_ALL_PICKER);
    const allHex = cachedEl(_paletteDom.allHex, FIELD_PALETTE_ALL_HEX);
    if (showing && entries.length > 0) {
        if (allPicker) {
            ElementPosition(FIELD_PALETTE_ALL_PICKER, L.allPicker.x + L.allPicker.w / 2, L.allPicker.y + L.allPicker.h / 2, L.allPicker.w, L.allPicker.h);
            allPicker.disabled = locked;
        }
        if (allHex) {
            ElementPosition(FIELD_PALETTE_ALL_HEX, L.allHex.x + L.allHex.w / 2, L.allHex.y + L.allHex.h / 2, L.allHex.w, L.allHex.h);
            allHex.disabled = locked;
        }
        syncBatchInputs(item, entries);
    } else {
        if (allPicker) ElementPosition(FIELD_PALETTE_ALL_PICKER, -999, -999, 0, 0);
        if (allHex) ElementPosition(FIELD_PALETTE_ALL_HEX, -999, -999, 0, 0);
    }

    for (let row = 0; row < PALETTE_PAGE_SIZE; row++) {
        const pickerId = rowPickerId(row);
        const hexId = rowHexId(row);
        const pickerEl = cachedEl(_paletteDom.pickers[row], pickerId);
        const hexEl = cachedEl(_paletteDom.hexes[row], hexId);
        const entry = showing ? items[row] : null;
        if (entry) {
            const rowY = L.rowStartY + row * L.rowStep;
            if (pickerEl) {
                ElementPosition(pickerId, L.rowPicker.x + L.rowPicker.w / 2, rowY + L.rowPicker.offsetY + L.rowPicker.h / 2, L.rowPicker.w, L.rowPicker.h);
                pickerEl.disabled = locked;
            }
            if (hexEl) {
                ElementPosition(hexId, L.rowHex.x + L.rowHex.w / 2, rowY + L.rowHex.offsetY + L.rowHex.h / 2, L.rowHex.w, L.rowHex.h);
                hexEl.disabled = locked;
            }
        } else {
            if (pickerEl) ElementPosition(pickerId, -999, -999, 0, 0);
            if (hexEl) ElementPosition(hexId, -999, -999, 0, 0);
        }
    }
    if (showing) syncRowInputs(item, items);
}

/** 退出道具编辑时移除全部调色板 DOM 输入框 */
export function removePaletteDomInputs() {
    if (!state._paletteInputsReady) return;
    state._paletteInputsReady = false;
    if (typeof document === "undefined") return;
    const ids = [FIELD_PALETTE_ALL_PICKER, FIELD_PALETTE_ALL_HEX];
    for (let row = 0; row < PALETTE_PAGE_SIZE; row++) {
        ids.push(rowPickerId(row), rowHexId(row));
    }
    for (const id of ids) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }
    _paletteDom.allPicker = null;
    _paletteDom.allHex = null;
    _paletteDom.pickers = [];
    _paletteDom.hexes = [];
}

function scheduleRightTooltip(text, width = 460) {
    if (!text) return;
    if (typeof DrawHoverElements !== "undefined" && Array.isArray(DrawHoverElements)) {
        DrawHoverElements.push(() => drawHoverTooltip(text, width));
    } else {
        drawHoverTooltip(text, width);
    }
}

function saveAndClosePalette(item) {
    cancelColorPreviewTimers();
    state.originalPaletteSnapshot = null;
    syncItemToServer(item);
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    if (C && typeof CharacterRefresh === "function") CharacterRefresh(C, false, false);
    state.currentView = "list";
}

function cancelAndClosePalette(item) {
    cancelColorPreviewTimers();
    if (state.originalPaletteSnapshot) {
        restorePaletteSnapshot(item, state.originalPaletteSnapshot);
        state.originalPaletteSnapshot = null;
    }
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    if (C && typeof CharacterRefresh === "function") CharacterRefresh(C, false, false);
    state.currentView = "list";
}

/** 绘制道具调色板总览页面 */
export function drawPaletteOverview(item, locked = false) {
    const L = PALETTE_LAYOUT;
    const entries = getConfiguredLayers(item);
    const { page, totalPages, items } = getPageSlice(entries);
    const uniformMode = getUniformPaletteMode(entries);
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;

    DrawText(t("palette.title"), L.titleX, L.titleY, "White", "Gray");
    DrawButton(L.accept.x, L.accept.y, L.accept.w, L.accept.h, "", "White", "Icons/Accept.png",
        t("palette.save_back"), locked);

    // 批量控制卡片
    if (typeof MainCanvas !== "undefined" && MainCanvas) {
        MainCanvas.save();
        MainCanvas.fillStyle = "rgba(0, 0, 0, 0.52)";
        MainCanvas.fillRect(L.batchCard.x, L.batchCard.y, L.batchCard.w, L.batchCard.h);
        MainCanvas.strokeStyle = "rgba(255, 255, 255, 0.35)";
        MainCanvas.lineWidth = 1.5;
        MainCanvas.strokeRect(L.batchCard.x, L.batchCard.y, L.batchCard.w, L.batchCard.h);
        MainCanvas.restore();
    }

    DrawText(t("palette.all_colors"), L.allLabelX, L.allColorY + 20, "White", "Black");
    DrawButton(L.allReset.x, L.allReset.y, L.allReset.w, L.allReset.h,
        t("palette.reset_all"), "White", null, null, locked || entries.length === 0);
    DrawText(t("palette.summary", [entries.length]), L.summaryX, L.summaryY, "#ebfe58", "Black");

    DrawText(t("palette.all_modes"), L.allLabelX, L.allModeY + 19, "White", "Black");
    for (let i = 0; i < COLORIZE_MODES.length; i++) {
        const mode = COLORIZE_MODES[i];
        const x = L.allModeStartX + i * L.allModeStep;
        const active = uniformMode === mode;
        const color = active ? "#4CAF50" : (mode === "off" ? "#CCCCCC" : "White");
        DrawButton(x, L.allModeY, L.allModeW, L.allModeH,
            t(`editPanel.colorize_mode_${mode}`), color, null, null, locked || entries.length === 0);
    }

    if (entries.length === 0) {
        DrawText(t("palette.empty_layers"), L.titleX, 660, "Yellow", "Black");
    } else {
        for (let row = 0; row < items.length; row++) {
            const { index, texture } = items[row];
            const rowY = L.rowStartY + row * L.rowStep;
            const hex = resolveLayerHexColor(null, item, index);
            const mode = normalizeColorizeMode(texture.ColorizeMode);
            const status = textureStatus(texture, C);

            if (typeof MainCanvas !== "undefined" && MainCanvas) {
                MainCanvas.save();
                MainCanvas.fillStyle = "rgba(0, 0, 0, 0.48)";
                MainCanvas.fillRect(L.rowX, rowY, L.rowW, L.rowH);
                MainCanvas.strokeStyle = hex ? hex : "rgba(255, 255, 255, 0.25)";
                MainCanvas.lineWidth = hex ? 2 : 1;
                MainCanvas.strokeRect(L.rowX, rowY, L.rowW, L.rowH);
                MainCanvas.restore();
            }

            // 略缩图框（带实时染色预览与悬停放大）
            const thumbX = L.rowX + L.thumbOffsetX;
            const thumbY = rowY + L.thumbOffsetY;
            if (typeof MainCanvas !== "undefined" && MainCanvas) {
                MainCanvas.save();
                MainCanvas.fillStyle = "#222222";
                MainCanvas.fillRect(thumbX, thumbY, L.thumbSize, L.thumbSize);
                MainCanvas.strokeStyle = "rgba(255, 255, 255, 0.4)";
                MainCanvas.lineWidth = 1;
                MainCanvas.strokeRect(thumbX, thumbY, L.thumbSize, L.thumbSize);
                MainCanvas.restore();
            }
            if (status.state === "ready" && status.image) {
                drawLayerThumbnail(status.image, thumbX + 2, thumbY + 2, L.thumbSize - 4, hex, mode);
                if (MouseIn(thumbX, thumbY, L.thumbSize, L.thumbSize)) {
                    const previewImg = status.image;
                    if (typeof DrawHoverElements !== "undefined" && Array.isArray(DrawHoverElements)) {
                        DrawHoverElements.push(() => drawThumbnailHoverPreview(previewImg, hex, mode));
                    } else {
                        drawThumbnailHoverPreview(previewImg, hex, mode);
                    }
                }
            } else if (status.state === "failed" && typeof DrawImageResize === "function") {
                DrawImageResize("Icons/Small/Warning.png", thumbX + 14, thumbY + 14, 32, 32);
            }

            // 图层名（槽位号 + 别名，隐藏图层追加标识）
            const rawName = (texture.Alias && texture.Alias.trim()) || t("palette.layer_fallback", [index + 1]);
            const hiddenSuffix = texture.Visible === false ? ` ${t("palette.hidden_tag")}` : "";
            const label = `#${index + 1} ${rawName}${hiddenSuffix}`;
            DrawTextFit(label, L.nameX + L.nameW / 2, rowY + L.rowH / 2, L.nameW, texture.Visible === false ? "#BBBBBB" : "White");

            // 单层重置与模式切换按钮
            DrawButton(L.rowReset.x, rowY + L.rowReset.offsetY, L.rowReset.w, L.rowReset.h,
                t("editPanel.colorize_default"), hex ? "#FFB74D" : "White", null, null, locked);
            if (MouseIn(L.rowReset.x, rowY + L.rowReset.offsetY, L.rowReset.w, L.rowReset.h)) {
                scheduleRightTooltip(
                    hex ? t("editPanel.colorize_swatch_active_help", [hex]) : t("editPanel.colorize_swatch_default_help"),
                    480
                );
            }

            const modeColor = mode === "off" ? "#CCCCCC" : (hex ? "#4CAF50" : "White");
            DrawButton(L.rowMode.x, rowY + L.rowMode.offsetY, L.rowMode.w, L.rowMode.h,
                t(`editPanel.colorize_mode_${mode}`), modeColor, null, null, locked);
            if (MouseIn(L.rowMode.x, rowY + L.rowMode.offsetY, L.rowMode.w, L.rowMode.h)) {
                scheduleRightTooltip(t("editPanel.colorize_mode_help"), 520);
            }
        }
    }

    // 底部操作栏：翻页 + 保存返回 + 取消
    if (totalPages > 1) {
        DrawButton(L.prevBtn.x, L.prevBtn.y, L.prevBtn.w, L.prevBtn.h,
            t("palette.prev_page"), "White", null, null, false);
        DrawText(t("palette.page_info", [page + 1, totalPages]), L.pageInfoX, L.pageInfoY, "White", "Black");
        DrawButton(L.nextBtn.x, L.nextBtn.y, L.nextBtn.w, L.nextBtn.h,
            t("palette.next_page"), "White", null, null, false);
    }
    DrawButton(L.saveBtn.x, L.saveBtn.y, L.saveBtn.w, L.saveBtn.h,
        t("palette.save_back"), "#4CAF50", null, null, locked);
    DrawButton(L.cancelBtn.x, L.cancelBtn.y, L.cancelBtn.w, L.cancelBtn.h,
        t("palette.cancel"), "White", null, null, false);

    if (state.statusMessage && Date.now() < state.statusMessageExpiry) {
        DrawText(state.statusMessage.text, L.statusX, L.statusY, state.statusMessage.color, "Black");
    }
}

/** 处理道具调色板总览页面点击 */
export function handlePaletteOverviewClick(item) {
    const L = PALETTE_LAYOUT;
    const entries = getConfiguredLayers(item);
    const { totalPages, items } = getPageSlice(entries);

    // 顶部对勾 / 底部保存并返回
    if (MouseIn(L.accept.x, L.accept.y, L.accept.w, L.accept.h)
        || MouseIn(L.saveBtn.x, L.saveBtn.y, L.saveBtn.w, L.saveBtn.h)) {
        saveAndClosePalette(item);
        return true;
    }

    // 取消：还原进入前的颜色与染色模式
    if (MouseIn(L.cancelBtn.x, L.cancelBtn.y, L.cancelBtn.w, L.cancelBtn.h)) {
        cancelAndClosePalette(item);
        return true;
    }

    // 翻页
    if (totalPages > 1) {
        if (MouseIn(L.prevBtn.x, L.prevBtn.y, L.prevBtn.w, L.prevBtn.h)) {
            state.palettePage = (state.palettePage - 1 + totalPages) % totalPages;
            return true;
        }
        if (MouseIn(L.nextBtn.x, L.nextBtn.y, L.nextBtn.w, L.nextBtn.h)) {
            state.palettePage = (state.palettePage + 1) % totalPages;
            return true;
        }
    }

    if (!canEditPalette(item)) return false;

    // 全部重置原色
    if (entries.length > 0 && MouseIn(L.allReset.x, L.allReset.y, L.allReset.w, L.allReset.h)) {
        applyPaletteColorAll(item, "Default", { interactive: false });
        syncBatchInputs(item, entries);
        syncRowInputs(item, items);
        showStatus(t("palette.reset_all_status"), "#FFB74D");
        return true;
    }

    // 全部切换染色模式
    if (entries.length > 0) {
        for (let i = 0; i < COLORIZE_MODES.length; i++) {
            const x = L.allModeStartX + i * L.allModeStep;
            if (MouseIn(x, L.allModeY, L.allModeW, L.allModeH)) {
                const mode = COLORIZE_MODES[i];
                applyPaletteModeAll(item, mode);
                showStatus(t("palette.mode_all_status", [t(`editPanel.colorize_mode_${mode}`)]), "#4CAF50");
                return true;
            }
        }
    }

    // 单层操作
    for (let row = 0; row < items.length; row++) {
        const { index, texture } = items[row];
        const rowY = L.rowStartY + row * L.rowStep;
        if (MouseIn(L.rowReset.x, rowY + L.rowReset.offsetY, L.rowReset.w, L.rowReset.h)) {
            if (resolveLayerHexColor(null, item, index)) {
                applyEditLayerColor(item, index, "Default", { interactive: false });
                syncBatchInputs(item, entries);
                syncRowInputs(item, items);
                showStatus(t("editPanel.colorize_reset_status", [index + 1]), "#FFB74D");
            }
            return true;
        }
        if (MouseIn(L.rowMode.x, rowY + L.rowMode.offsetY, L.rowMode.w, L.rowMode.h)) {
            applyLayerColorizeMode(texture, nextColorizeMode(texture.ColorizeMode));
            scheduleCharacterColorPreview(false);
            return true;
        }
    }

    return false;
}
