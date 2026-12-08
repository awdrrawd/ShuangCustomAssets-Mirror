/**
 * 贴贴光圈样式页：左侧实时预览，右侧颜色 / 粗细 / 发光 / 透明度。
 * 只读写 ExtensionSettings；房间里的光圈每帧重新读取，退出设置页即生效。
 */
import { t } from "../../i18n/index.js";
import { SETTINGS_KEY, getSettings, getHaloStyle } from "../../lib/settingsStorage.js";
import { HALO_DEFAULTS, normalizeHaloStyle } from "../../lib/haloStyle.mjs";
import { composeHalo } from "./halo.js";

/** 与 settings.js 的 saveSettings 等价；此处独立实现避免设置页模块反向依赖 */
function saveSettings() {
    if (typeof ServerPlayerExtensionSettingsSync === "function") {
        ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
    }
}

const STYLE_KEY_TO_PROP = {
    tietieHaloColor: "color",
    tietieHaloWidth: "width",
    tietieHaloBlur: "blur",
    tietieHaloAlpha: "alpha",
};

const PREVIEW_W = 360;
const PREVIEW_H = 480;

let previewHaloBuffer = null;
let previewPlaceholder = null;
let previewObserver = null;
let previewBoundsCanvas = null;
let previewBoundsCache = null;
let saveTimer = 0;

function row(label, control, help = "") {
    return `<div class="sca-setting-row"><div><span>${t(label)}</span>${help ? `<p class="sca-card-desc">${t(help)}</p>` : ""}</div><div class="sca-row">${control}</div></div>`;
}

function range(settingKey, min, max, step, value, text) {
    const id = `scaHalo${settingKey.replace("tietieHalo", "")}Value`;
    return `<input class="sca-input" type="range" min="${min}" max="${max}" step="${step}" value="${value}" style="width:220px"
        oninput="ShuangSettings.haloStyle('${settingKey}', this.value, false)"
        onchange="ShuangSettings.haloStyle('${settingKey}', this.value, true)">
        <span id="${id}" style="color:var(--sca-muted);min-width:58px;text-align:right">${text}</span>`;
}

export function renderHaloStylePage() {
    const style = getHaloStyle();
    const enabled = getSettings().tietieHaloEnabled !== false;
    return `<div class="sca-page active sca-flex" style="height:100%">
        <div class="sca-title">${t("settings.tietie_halo_style")}</div>
        <div class="sca-subtitle">${t("settings.tietie_halo_style_help")}</div>
        <div style="display:flex;gap:20px;flex:1;min-height:0">
            <div style="flex:0 0 360px;display:flex;flex-direction:column;gap:8px;min-height:0">
                <div id="scaHaloPreviewWrap" style="position:relative;flex:1;min-height:0;border:1px solid var(--sca-card-border);border-radius:10px;overflow:hidden;background:#1b1d22">
                    <canvas id="scaHaloPreview" style="display:block;width:100%;height:100%"></canvas>
                </div>
                <p class="sca-card-desc" style="margin:0">${t("settings.tietie_halo_preview")}</p>
            </div>
            <div style="flex:1;min-width:0;overflow-y:auto;padding-right:6px">
                <div class="sca-card">
                    ${row("settings.tietie_halo", `<button class="sca-btn ${enabled ? "primary" : ""}" aria-pressed="${enabled}" onclick="ShuangSettings.toggle('tietieHaloEnabled')">${t(enabled ? "settings.on" : "settings.off")}</button>`, "settings.tietie_halo_help")}
                </div>
                <div class="sca-card">
                    ${row("settings.tietie_halo_color", `<input type="color" value="${style.color}" style="width:64px;height:38px;padding:2px;border:1px solid var(--sca-input-border);border-radius:6px;background:var(--sca-input-bg);cursor:pointer"
                        oninput="ShuangSettings.haloStyle('tietieHaloColor', this.value, false)"
                        onchange="ShuangSettings.haloStyle('tietieHaloColor', this.value, true)">
                        <span id="scaHaloColorValue" style="color:var(--sca-muted);min-width:70px">${style.color}</span>`)}
                    ${row("settings.tietie_halo_width", range("tietieHaloWidth", 1, 12, 1, style.width, `${style.width} px`))}
                    ${row("settings.tietie_halo_blur", range("tietieHaloBlur", 0, 40, 1, style.blur, `${style.blur} px`))}
                    ${row("settings.tietie_halo_alpha", range("tietieHaloAlpha", 0.1, 1, 0.05, style.alpha, `${Math.round(style.alpha * 100)}%`))}
                </div>
                <button class="sca-btn" onclick="ShuangSettings.resetHaloStyle()">${t("settings.tietie_halo_reset")}</button>
            </div>
        </div>
    </div>`;
}

export function initHaloStylePage() {
    drawHaloPreview();
    // 设置面板会随游戏画布缩放改变尺寸；尺寸变化时重画，避免 canvas 被 CSS 拉伸变形
    const wrap = document.getElementById("scaHaloPreviewWrap");
    if (previewObserver) previewObserver.disconnect();
    previewObserver = null;
    if (!wrap || typeof ResizeObserver !== "function") return;
    previewObserver = new ResizeObserver(() => {
        if (wrap.isConnected) drawHaloPreview();
    });
    previewObserver.observe(wrap);
}

/** 拖动时只预览，提交时同步；input 也做一个短暂防抖保存，避免关页面丢值 */
export function setHaloStyle(settingKey, value, commit) {
    const prop = STYLE_KEY_TO_PROP[settingKey];
    if (!prop) return;
    const s = getSettings();
    const raw = {
        color: s.tietieHaloColor,
        width: s.tietieHaloWidth,
        blur: s.tietieHaloBlur,
        alpha: s.tietieHaloAlpha,
    };
    raw[prop] = value;
    const next = normalizeHaloStyle(raw);
    s.tietieHaloColor = next.color;
    s.tietieHaloWidth = next.width;
    s.tietieHaloBlur = next.blur;
    s.tietieHaloAlpha = next.alpha;
    updateLabels(next);
    drawHaloPreview();
    if (commit) {
        clearTimeout(saveTimer);
        saveTimer = 0;
        saveSettings();
    } else {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveSettings, 300);
    }
}

export function resetHaloStyle() {
    const s = getSettings();
    s.tietieHaloColor = HALO_DEFAULTS.color;
    s.tietieHaloWidth = HALO_DEFAULTS.width;
    s.tietieHaloBlur = HALO_DEFAULTS.blur;
    s.tietieHaloAlpha = HALO_DEFAULTS.alpha;
    clearTimeout(saveTimer);
    saveTimer = 0;
    saveSettings();
}

function updateLabels(style) {
    const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };
    set("scaHaloColorValue", style.color);
    set("scaHaloWidthValue", `${style.width} px`);
    set("scaHaloBlurValue", `${style.blur} px`);
    set("scaHaloAlphaValue", `${Math.round(style.alpha * 100)}%`);
}

function previewCharacterCanvas() {
    try {
        if (typeof Player === "undefined" || !Player) return null;
        if (!Player.Canvas && typeof CharacterLoadCanvas === "function") CharacterLoadCanvas(Player);
        return Player.Canvas || Player.CanvasBlink || null;
    } catch (_) {
        return null;
    }
}

/** 拿不到角色画布时的轮廓占位，保证光圈样式仍可预览 */
function placeholderCharacterCanvas() {
    if (previewPlaceholder) return previewPlaceholder;
    const canvas = document.createElement("canvas");
    canvas.width = 500;
    canvas.height = 1000;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#c7ccd4";
    ctx.beginPath();
    ctx.arc(250, 170, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect?.(150, 285, 200, 390, 60);
    if (ctx.roundRect) ctx.fill();
    else ctx.fillRect(150, 285, 200, 390);
    ctx.fillRect(180, 660, 58, 320);
    ctx.fillRect(262, 660, 58, 320);
    ctx.fillRect(92, 305, 56, 330);
    ctx.fillRect(352, 305, 56, 330);
    previewPlaceholder = canvas;
    return canvas;
}

/** 角色画布四周有大量透明边距；用缩小后的 alpha 包围盒裁掉，预览里人物才够大且比例不变 */
function characterBounds(source) {
    if (previewBoundsCache?.canvas === source) return previewBoundsCache.rect;
    const full = { x: 0, y: 0, w: source.width, h: source.height };
    try {
        const step = 4;
        const w = Math.max(1, Math.ceil(source.width / step));
        const h = Math.max(1, Math.ceil(source.height / step));
        previewBoundsCanvas ??= document.createElement("canvas");
        previewBoundsCanvas.width = w;
        previewBoundsCanvas.height = h;
        const probe = previewBoundsCanvas.getContext("2d", { willReadFrequently: true });
        if (!probe) return full;
        probe.clearRect(0, 0, w, h);
        probe.drawImage(source, 0, 0, source.width, source.height, 0, 0, w, h);
        const data = probe.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] <= 8) continue;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
        if (maxX < minX || maxY < minY) return full;
        const x = Math.min(source.width - 1, minX * step);
        const y = Math.min(source.height - 1, minY * step);
        const rect = {
            x,
            y,
            w: Math.max(1, Math.min(source.width - x, (maxX + 1) * step - x)),
            h: Math.max(1, Math.min(source.height - y, (maxY + 1) * step - y)),
        };
        previewBoundsCache = { canvas: source, rect };
        return rect;
    } catch (_) {
        return full;
    }
}

export function drawHaloPreview() {
    const wrap = document.getElementById("scaHaloPreviewWrap");
    const canvas = document.getElementById("scaHaloPreview");
    if (!wrap || !canvas || typeof canvas.getContext !== "function") return;
    const cssW = Math.max(240, Math.round(wrap.clientWidth || PREVIEW_W));
    const cssH = Math.max(300, Math.round(wrap.clientHeight || PREVIEW_H));
    const dpr = Math.min(2, typeof devicePixelRatio === "number" && devicePixelRatio > 0 ? devicePixelRatio : 1);
    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(cssH * dpr);
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const style = getHaloStyle();
    const source = previewCharacterCanvas() || placeholderCharacterCanvas();
    if (!source || !source.width || !source.height) return;
    const rect = characterBounds(source);
    const nameSize = Math.max(14, Math.round(cssH * 0.036));
    const marginTop = 14;
    const marginBottom = nameSize + 30;
    const maxW = Math.max(100, cssW - 32);
    const maxH = Math.max(120, cssH - marginTop - marginBottom);
    const scale = Math.min(maxW / rect.w, maxH / rect.h);
    const dw = Math.max(1, rect.w * scale);
    const dh = Math.max(1, rect.h * scale);
    const dx = (cssW - dw) / 2;
    const dy = marginTop + (maxH - dh) / 2;
    ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h, dx, dy, dw, dh);

    const body = {
        id: 0,
        geometry: { x: dx, y: dy, w: dw, h: dh, pivotX: dx + dw / 2, pivotY: dy + dh / 2, rotation: 0 },
        source: { canvas: source, x: rect.x, y: rect.y, w: rect.w, h: rect.h },
        mirror: false,
        invert: false,
    };
    previewHaloBuffer ??= document.createElement("canvas");
    const halo = composeHalo(previewHaloBuffer, body, style, { width: cssW, height: cssH });
    if (!halo) return;
    ctx.save();
    ctx.globalAlpha = style.alpha;
    ctx.shadowColor = style.color;
    ctx.shadowBlur = style.blur;
    ctx.drawImage(halo.canvas, 0, 0, halo.bw, halo.bh, halo.bx, halo.by, halo.bw, halo.bh);
    ctx.restore();

    drawPreviewName(ctx, {
        x: dx + dw / 2,
        y: Math.min(cssH - 6, dy + dh + nameSize * 1.15),
        size: nameSize,
        style,
    });
}

/** 预览里的名字与房间里一致：名字保持原色，外部用光圈色加一圈更宽的高亮 */
function drawPreviewName(ctx, { x, y, size, style }) {
    const name = previewCharacterName();
    if (!name) return;
    const glow = Math.max(3, Math.min(5, Number(style.width) || 1));
    ctx.save();
    ctx.font = `bold ${size}px Arial, "Microsoft YaHei", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineWidth = glow * 2;
    ctx.strokeStyle = style.color;
    ctx.strokeText(name, x, y);
    ctx.lineWidth = Math.max(1, Math.round(glow * 0.4));
    ctx.strokeStyle = "Black";
    ctx.strokeText(name, x, y);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(name, x, y);
    ctx.restore();
}

function previewCharacterName() {
    try {
        if (typeof Player === "undefined" || !Player) return "";
        if (typeof CharacterNickname === "function") {
            const nickname = CharacterNickname(Player);
            if (nickname) return nickname;
        }
        return Player.Nickname || Player.Name || "";
    } catch (_) {
        return "";
    }
}
