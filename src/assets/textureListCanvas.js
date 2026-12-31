import { t } from "../i18n/index.js";
import { state } from "./state.js";
import { TEXTURES_PER_PAGE, MAX_TEXTURE_COUNT } from "./constants.js";
import { getCorsImage } from "../lib/utils.js";
import { getAnimatedImage } from "../lib/gifPlayer.js";
import { drawTrimmedFitted } from "@lib/imageTrim.js";
import { resolveCharacterParams, isTextureBlocked } from "./textureReadiness.js";
import { isUrlAllowed, isDomainInWhitelist, getAnimatedImageEnabled, getImageLoadingEnabled } from "./settings.js";
import { sanitizeIconLayer } from "./customIcon.js";
import { layerPlayScriptEventCount, layerPlayScriptTooltip } from "./playScriptEventPanel.js";

export function slotActions(texture, deleting) {
    if (deleting) return texture ? ["delete"] : [];
    if (!texture) return ["add"];
    const actions = ["visible", "edit"];
    if (texture.TextureURL && !isDomainInWhitelist(texture.TextureURL)) actions.push("trust");
    actions.push("icon");
    return actions;
}

/** The list and renderer share caches; hovering never bypasses trust or player blocking. */
export function textureStatus(texture, character) {
    if (!texture) return { state: "empty" };
    const url = resolveCharacterParams(texture, character).TextureURL;
    if (!url) return { state: "empty" };
    if (!getImageLoadingEnabled()) return { state: "disabled", url };
    if (isTextureBlocked(texture, character) || !isUrlAllowed(url)) return { state: "blocked", url };
    const animation = getAnimatedImage(url, undefined, getAnimatedImageEnabled());
    if (!animation.loaded) return { state: "loading", url };
    if (animation.error) return { state: "failed", url };
    if (!animation.failed) return { state: "ready", url, image: animation.frames[0]?.canvas };
    const image = getCorsImage(url, undefined, true);
    return { state: image.failed ? "failed" : image.loaded ? "ready" : "loading", url, image: image.img };
}

const ROW = { x: 1200, y: 450, width: 390, height: 40, spacing: 60, gap: 10, actionsX: 1600 };

/** Drawing and hit testing consume the same ordered rectangles. */
export function slotLayout(item) {
    const start = state.currentListPage * TEXTURES_PER_PAGE;
    return Array.from({ length: Math.min(TEXTURES_PER_PAGE, MAX_TEXTURE_COUNT - start) }, (_, row) => {
        const index = start + row;
        const texture = item.Property?.Textures?.[index];
        const y = ROW.y + row * ROW.spacing;
        let x = ROW.actionsX;
        const actions = slotActions(texture, state.deleteMode).map(action => {
            const width = action === "icon" ? 76 : 90;
            const rect = { action, x, y, width, height: ROW.height };
            x += width + ROW.gap;
            return rect;
        });
        return { index, texture, y, actions };
    });
}

function actionLabel(action, texture) {
    return {
        add: t("settings.add"), edit: t("textureListDom.edit"), trust: t("editPanel.trust"),
        delete: t("settings.delete"), visible: texture?.Visible === false ? t("listView.hidden") : t("listView.shown")
    }[action];
}

function statusHint(status) {
    if (status.state === "disabled") return t("settings.images_disabled");
    return status.state === "failed" ? t("textureListDom.image_unavailable_network_cors_or_size_limit")
        : status.state === "blocked" ? t("textureListDom.image_not_trusted_or_player_blocked")
            : status.state === "loading" ? t("textureListDom.loading_image") : t("textureListDom.no_image_set");
}

function drawPreview(status) {
    const image = status.image;
    const width = image?.naturalWidth || image?.width || 0;
    const height = image?.naturalHeight || image?.height || 0;
    if (!(width > 0 && height > 0)) return;
    const area = { x: 1150, y: 25, width: 700, height: 400 };
    MainCanvas.save();
    MainCanvas.fillStyle = "#333333";
    MainCanvas.fillRect(area.x, area.y, area.width, area.height);
    MainCanvas.strokeStyle = "White";
    MainCanvas.strokeRect(area.x, area.y, area.width, area.height);
    drawTrimmedFitted(MainCanvas, image, area.x, area.y, area.width, area.height);
    MainCanvas.restore();
}

function drawAction(rect, texture, status, locked, isIcon) {
    const { action, x, y, width, height } = rect;
    if (action === "icon") {
        DrawButton(x, y, width, height,
            isIcon ? t("listView.icon_active") : t("listView.icon"),
            isIcon ? "#FF9800" : "White",
            null,
            isIcon ? t("listView.unset_icon_hint") : t("listView.set_icon_hint"),
            locked);
        return;
    }
    const hasScriptEvents = action === "visible" && layerPlayScriptEventCount(texture) > 0;
    const hint = hasScriptEvents ? layerPlayScriptTooltip(texture) : null;
    const color = action === "delete" ? "#f7aaaa"
        : action === "visible" ? (texture.Visible === false ? "#666666" : "#4CAF50") : "White";
    DrawButton(x, y, width, height, actionLabel(action, texture), color, null, hint, locked);
    if (hasScriptEvents && typeof MainCanvas !== "undefined" && MainCanvas) {
        MainCanvas.save();
        MainCanvas.beginPath();
        MainCanvas.arc(x + width - 10, y + 8, 4, 0, Math.PI * 2);
        MainCanvas.fillStyle = "#80DEEA";
        MainCanvas.fill();
        MainCanvas.strokeStyle = "#111111";
        MainCanvas.lineWidth = 1.5;
        MainCanvas.stroke();
        MainCanvas.restore();
    }
}

export function drawTextureSlots(item, locked = false) {
    const iconLayer = sanitizeIconLayer(item.Property?.IconLayer);
    for (const row of slotLayout(item)) {
        const { index, texture, y } = row;
        const status = textureStatus(texture, CharacterGetCurrent());
        const failed = !state.deleteMode && texture && status.state === "failed";
        // A figure space occupies the missing tens digit, keeping labels stable at slot 10.
        DrawText(t("textureListDom.slot", [String(index + 1).padStart(2, "\u2007")]), 1100, y + ROW.height / 2, "White", "Gray");
        const label = texture ? texture.Alias || status.url || t("textureListDom.empty") : t("textureListDom.empty_slot");
        const hint = state.deleteMode ? t("textureListDom.delete_hint") : !texture
            ? t("textureListDom.add_hint")
            : (status.state === "failed" || status.state === "blocked" || status.state === "disabled")
                ? statusHint(status)
                : t("textureListDom.click_to_edit_alias");
        DrawButton(ROW.x, y, ROW.width, ROW.height, "", "White", null, hint, locked || state.deleteMode);
        const textReserve = failed ? 36 : 0;
        const textWidth = ROW.width - 12 - textReserve;
        DrawTextFit(shortSlotLabel(label), ROW.x + (ROW.width - textReserve) / 2, y + ROW.height / 2, textWidth, "Black");
        if (failed) {
            DrawImageResize("Icons/Small/Warning.png", ROW.x + ROW.width - 34, y + 6, 28, 28);
        } else if (!state.deleteMode && texture && status.state === "ready" && status.image && MouseIn(ROW.x, y, ROW.width, ROW.height)) {
            DrawHoverElements.push(() => drawPreview(status));
        }
        for (const rect of row.actions) drawAction(rect, texture, status, locked, index === iconLayer);
    }
}

const _slotLabelCache = new Map();
const SLOT_LABEL_CACHE_LIMIT = 128;

/** Keep the normal font size instead of shrinking long image-host filenames. */
export function shortSlotLabel(label) {
    const maxWidth = ROW.width - 24;
    const key = `${maxWidth}\u0000${MainCanvas.font || ""}\u0000${label}`;
    const cached = _slotLabelCache.get(key);
    if (cached !== undefined) return cached;
    let result;
    if (MainCanvas.measureText(label).width <= maxWidth) {
        result = label;
    } else {
        let prefix = label;
        while (prefix && MainCanvas.measureText(prefix + "...").width > maxWidth) prefix = prefix.slice(0, -1);
        result = prefix + "...";
    }
    if (_slotLabelCache.size >= SLOT_LABEL_CACHE_LIMIT) _slotLabelCache.delete(_slotLabelCache.keys().next().value);
    _slotLabelCache.set(key, result);
    return result;
}

export function clickTextureSlots(item, onAction) {
    for (const row of slotLayout(item)) {
        if (MouseIn(ROW.x, row.y, ROW.width, ROW.height)) {
            if (!state.deleteMode) onAction(row.texture ? "alias" : "add", row.index);
            return true;
        }
        for (const rect of row.actions) {
            if (!MouseIn(rect.x, rect.y, rect.width, rect.height)) continue;
            onAction(rect.action, row.index);
            return true;
        }
    }
    return false;
}
