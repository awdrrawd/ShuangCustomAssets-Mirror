import {
    CONFIG_TYPE, MAX_TEXTURES, LAYER_NAMES, POSE_KEYS,
    DEFAULT_ANCHOR, DEFAULT_LAYER_PRIORITY,
    SCA_CANVAS_WIDTH, SCA_CANVAS_HEIGHT,
    MAX_SOURCE_SIDE, MAX_DECODED_AREA, DOWNLOAD_LIMIT_BYTES, DOWNLOAD_TIMEOUT_MS,
    clamp, toIntOr, computeLayout, worldPointFromSource,
    compensateCrop, normalizeTexture, buildConfig, fitContain, estimateScaledBbox
} from "./core.mjs";
import {
    createCanvas, copyCanvas, getContext, getAlphaBounds, scaleCanvasToLimit,
    eraseDab, restoreDab, magicWand, liquifyDab, cropCanvas, removeEdgeBackground
} from "./pixels.mjs";

const $ = id => document.getElementById(id);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const CANVAS_WIDTH = SCA_CANVAS_WIDTH;
const CANVAS_HEIGHT = SCA_CANVAS_HEIGHT;
const MAX_EDIT_SIDE = 4096;
const MAX_EDIT_PIXELS = 16000000;
const ALPHA_THRESHOLD = 8;
const HISTORY_LIMIT = 24;
const HISTORY_BYTES = 256 * 1024 * 1024;
const MIN_ZOOM = 0.08;
const MAX_ZOOM = 8;

const POSE_LABELS = {
    BaseUpper: "基础手势",
    Yoked: "举手",
    OverTheHead: "高举双手",
    BackBoxTie: "轻松背手",
    BackElbowTouch: "紧绷背手",
    BackCuffs: "背后手铐",
    BaseLower: "站立",
    LegsClosed: "站立闭合",
    Kneel: "跪姿",
    KneelingSpread: "跪地张腿",
    Spread: "站立张腿",
    Hogtied: "四肢背缚",
    AllFours: "四肢着地"
};

const RENDER_FIELDS = [
    ["url", "TextureURL"],
    ["offsetX", "OffsetX"],
    ["offsetY", "OffsetY"],
    ["scaleX", "ScaleX"],
    ["scaleY", "ScaleY"],
    ["scaleLocked", "ScaleLocked"],
    ["rotation", "Rotation"],
    ["opacity", "Opacity"],
    ["visible", "Visible"],
    ["mirrorH", "MirrorH"],
    ["mirrorV", "MirrorV"],
    ["removeBackground", "RemoveBackground"],
    ["maskUrl", "MaskURL"],
    ["maskMode", "MaskMode"],
    ["maskSources", "MaskSources"],
    ["maskSourceTransforms", "MaskSourceTransforms"],
    ["maskShape", "MaskShape"],
    ["maskParts", "MaskParts"],
    ["maskPoints", "MaskPoints"],
    ["maskShapeWidth", "MaskShapeWidth"],
    ["maskShapeHeight", "MaskShapeHeight"],
    ["maskFollowTexture", "MaskFollowTexture"],
    ["maskOffsetX", "MaskOffsetX"],
    ["maskOffsetY", "MaskOffsetY"],
    ["maskScaleX", "MaskScaleX"],
    ["maskScaleY", "MaskScaleY"],
    ["maskScaleLocked", "MaskScaleLocked"],
    ["maskRotation", "MaskRotation"],
    ["maskMirrorH", "MaskMirrorH"],
    ["maskMirrorV", "MaskMirrorV"]
];

const POSE_FIELDS = [
    "url", "offsetX", "offsetY", "scaleX", "scaleY", "scaleLocked", "rotation", "opacity",
    "visible", "mirrorH", "mirrorV", "removeBackground", "maskUrl", "maskMode",
    "maskSources", "maskSourceTransforms", "maskShape", "maskParts", "maskPoints", "maskShapeWidth", "maskShapeHeight", "maskFollowTexture",
    "maskOffsetX", "maskOffsetY", "maskScaleX", "maskScaleY", "maskScaleLocked",
    "maskRotation", "maskMirrorH", "maskMirrorV"
];

const state = {
    source: null,
    ref: null,
    refByPose: {},
    pendingRefPose: null,
    sourceView: { zoom: 1, panX: 0, panY: 0 },
    previewView: { zoom: 1, panX: 0, panY: 0 },
    sourceViewport: { width: 0, height: 0 },
    previewViewport: { width: 0, height: 0 },
    tool: "hand",
    brush: { size: 60, hardness: 60, opacity: 100 },
    wand: { tolerance: 32, contiguous: true, feather: 2 },
    liquify: { mode: "push", size: 100, strength: 35 },
    crop: null,
    drag: null,
    pointerSource: null,
    pointerPreview: null,
    spaceDown: false,
    sca: {
        url: "",
        alias: "",
        visible: true,
        playScriptEvents: {},
        offsetX: 1,
        offsetY: 1,
        scaleX: 100,
        scaleY: 100,
        scaleLocked: true,
        rotation: 0,
        opacity: 100,
        mirrorH: false,
        mirrorV: false,
        removeBackground: false,
        actionSettings: {},
        maskUrl: "",
        maskMode: "keep",
        maskSources: ["image"],
        maskSourceTransforms: {},
        maskShape: "",
        maskParts: [],
        maskPoints: [],
        maskShapeWidth: 0,
        maskShapeHeight: 0,
        maskFollowTexture: true,
        maskOffsetX: 0,
        maskOffsetY: 0,
        maskScaleX: 100,
        maskScaleY: 100,
        maskScaleLocked: true,
        maskRotation: 0,
        maskMirrorH: false,
        maskMirrorV: false,
        layerIndex: 0,
        priority: DEFAULT_LAYER_PRIORITY,
        anchorX: DEFAULT_ANCHOR.x,
        anchorY: DEFAULT_ANCHOR.y
    },
    poseSettings: {},
    currentPose: "BaseUpper+BaseLower",
    imported: { config: null },
    show: { grid: true, center: true, anchor: true, rect: true, bounds: true, ref: true },
    gridStep: 50,
    refOpacity: 100,
    refFill: false,
    alphaBounds: null,
    undo: [],
    redo: [],
    dirty: false,
    preflight: null,
    paramUndoTimer: 0,
    toastTimer: 0,
    renderQueued: false
};

// === Generic helpers ===

function poseLabel(key) {
    if (POSE_LABELS[key]) return POSE_LABELS[key];
    const [upper, lower] = key.split("+");
    return `${POSE_LABELS[upper] || upper} + ${POSE_LABELS[lower] || lower}`;
}

function currentPoseEntry() {
    return state.poseSettings[state.currentPose];
}

function refForPose(poseKey = state.currentPose) {
    return state.refByPose[poseKey] || state.ref;
}

function isPoseEditing() {
    return currentPoseEntry()?.enabled === true;
}

function readValue(key) {
    const pose = currentPoseEntry();
    if (pose?.enabled && pose[key] !== undefined) return pose[key];
    return state.sca[key];
}

function writeValue(key, value) {
    const pose = currentPoseEntry();
    if (pose?.enabled) pose[key] = value;
    else state.sca[key] = value;
}

function effectiveValue(key, poseKey) {
    const pose = state.poseSettings[poseKey];
    if (pose?.enabled && pose[key] !== undefined) return pose[key];
    return state.sca[key];
}

function ensurePose(poseKey) {
    if (!state.poseSettings[poseKey]) state.poseSettings[poseKey] = { enabled: true };
    state.poseSettings[poseKey].enabled = true;
    return state.poseSettings[poseKey];
}

function numericInputValue(input, fallback) {
    const value = parseInt(input.value, 10);
    return Number.isFinite(value) ? value : fallback;
}

function setInputValue(input, value) {
    if (document.activeElement === input) return;
    const text = String(value);
    if (input.value !== text) input.value = text;
}

function isEditable(element) {
    return element instanceof HTMLInputElement
        || element instanceof HTMLTextAreaElement
        || element instanceof HTMLSelectElement;
}

function toast(message, type = "info", duration = 4200) {
    const element = $("toast");
    element.textContent = message;
    element.className = `toast ${type === "info" ? "" : type}`.trim();
    element.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => { element.hidden = true; }, duration);
}

function markDirty() {
    state.dirty = true;
}

function fileBaseName(name) {
    return (name || "sca-texture").replace(/\.[^.]+$/, "").replace(/[^\w\u4e00-\u9fa5.-]+/g, "_").slice(0, 60) || "sca-texture";
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// === Layout / target helpers ===

function currentLayout() {
    if (!state.source) return null;
    return computeLayout({
        sourceWidth: state.source.canvas.width,
        sourceHeight: state.source.canvas.height,
        anchorX: state.sca.anchorX,
        anchorY: state.sca.anchorY,
        offsetX: readValue("offsetX"),
        offsetY: readValue("offsetY"),
        scaleX: readValue("scaleX"),
        scaleY: readValue("scaleY"),
        rotation: readValue("rotation"),
        mirrorH: readValue("mirrorH"),
        mirrorV: readValue("mirrorV")
    });
}

function effectiveLayoutForPose(poseKey) {
    return computeLayout({
        sourceWidth: state.source.canvas.width,
        sourceHeight: state.source.canvas.height,
        anchorX: state.sca.anchorX,
        anchorY: state.sca.anchorY,
        offsetX: effectiveValue("offsetX", poseKey),
        offsetY: effectiveValue("offsetY", poseKey),
        scaleX: effectiveValue("scaleX", poseKey),
        scaleY: effectiveValue("scaleY", poseKey),
        rotation: effectiveValue("rotation", poseKey),
        mirrorH: effectiveValue("mirrorH", poseKey),
        mirrorV: effectiveValue("mirrorV", poseKey)
    });
}

function clampScaField(key, value, pose = false) {
    if (key === "offsetX" || key === "offsetY") return clamp(toIntOr(value, 0), -10000, 10000);
    if (key === "scaleX" || key === "scaleY") return clamp(toIntOr(value, 100), 0, 2000);
    if (key === "rotation") return clamp(toIntOr(value, 0), -360, 360);
    if (key === "opacity") return clamp(toIntOr(value, 100), 0, 100);
    if (key === "priority") return clamp(toIntOr(value, DEFAULT_LAYER_PRIORITY), -99, 99);
    if (key === "layerIndex") return clamp(toIntOr(value, 0), 0, MAX_TEXTURES - 1);
    if (key === "anchorX" || key === "anchorY") return clamp(toIntOr(value, 0), -10000, 10000);
    return value;
}

function setScaField(key, value, { syncLock = true } = {}) {
    const numericKeys = ["offsetX", "offsetY", "scaleX", "scaleY", "rotation", "opacity", "priority", "layerIndex", "anchorX", "anchorY"];
    if (numericKeys.includes(key)) value = clampScaField(key, value);
    const globalOnly = ["alias", "layerIndex", "priority", "anchorX", "anchorY"];
    if (globalOnly.includes(key)) state.sca[key] = value;
    else writeValue(key, value);
    if (syncLock && (key === "scaleX" || key === "scaleY")) {
        const target = isPoseEditing() ? currentPoseEntry() : state.sca;
        if (target.scaleLocked !== false) {
            const other = key === "scaleX" ? "scaleY" : "scaleX";
            target[other] = value;
        }
    }
    markDirty();
    syncAll();
    requestRender();
}

function setGlobalField(key, value) {
    if (["offsetX", "offsetY", "scaleX", "scaleY", "rotation", "opacity", "priority", "layerIndex", "anchorX", "anchorY"].includes(key)) {
        value = clampScaField(key, value);
    }
    state.sca[key] = value;
    markDirty();
    syncAll();
    requestRender();
}

// === Initialization ===

function populateLayerSelect() {
    const select = $("sca-layer");
    select.replaceChildren();
    LAYER_NAMES.forEach((name, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = `${name} (${index + 1})`;
        select.appendChild(option);
    });
    select.value = String(state.sca.layerIndex);
}

function allPoseKeys() {
    const extra = Object.keys(state.poseSettings).filter(key => !POSE_KEYS.includes(key));
    return [...POSE_KEYS, ...extra];
}

function populatePoseSelect() {
    const select = $("pose-select");
    select.replaceChildren();
    for (const key of allPoseKeys()) {
        const option = document.createElement("option");
        option.value = key;
        option.textContent = `${poseLabel(key)}  ·  ${key}`;
        select.appendChild(option);
    }
    select.value = state.currentPose;
}

function buildPoseMatrix() {
    const body = $("pose-matrix-body");
    body.replaceChildren();
    for (const key of allPoseKeys()) {
        const row = document.createElement("tr");
        row.dataset.pose = key;
        const labelCell = document.createElement("td");
        labelCell.textContent = poseLabel(key);
        labelCell.title = key;
        row.appendChild(labelCell);

        const enabledCell = document.createElement("td");
        const enabled = document.createElement("input");
        enabled.type = "checkbox";
        enabled.dataset.pose = key;
        enabled.dataset.field = "enabled";
        enabled.checked = state.poseSettings[key]?.enabled === true;
        enabledCell.appendChild(enabled);
        row.appendChild(enabledCell);

        for (const field of ["offsetX", "offsetY", "scaleX", "scaleY", "rotation", "opacity"]) {
            const cell = document.createElement("td");
            const input = document.createElement("input");
            input.type = "number";
            input.step = "1";
            input.dataset.pose = key;
            input.dataset.field = field;
            input.value = String(effectiveValue(field, key));
            cell.appendChild(input);
            row.appendChild(cell);
        }
        if (state.poseSettings[key]?.enabled) row.classList.add("enabled");
        body.appendChild(row);
    }
}

function init() {
    populateLayerSelect();
    populatePoseSelect();
    buildPoseMatrix();
    bindEvents();
    syncAll();
    requestRender();
    window.addEventListener("resize", requestRender);
    if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(requestRender);
        observer.observe($("source-wrap"));
        observer.observe($("preview-wrap"));
    }
    updateToolUI();
}

// === Canvas rendering ===

function requestRender() {
    if (state.renderQueued) return;
    state.renderQueued = true;
    requestAnimationFrame(() => {
        state.renderQueued = false;
        drawSource();
        drawPreview();
    });
}

function resizeCanvasToDisplay(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width: rect.width, height: rect.height, dpr };
}

function sourceMetrics() {
    const view = state.source?{ width: state.sourceViewport.width, height: state.sourceViewport.height }:{ width: 1, height: 1 };
    if (!state.source) return { scale: 1, tx: 0, ty: 0, width: view.width, height: view.height, fitScale: 1 };
    const image = state.source.canvas;
    const fit = Math.min(
        Math.max(0.01, (view.width - 26) / image.width),
        Math.max(0.01, (view.height - 26) / image.height),
        8
    );
    const scale = fit * state.sourceView.zoom;
    return {
        scale,
        fitScale: fit,
        tx: (view.width - image.width * scale) / 2 + state.sourceView.panX,
        ty: (view.height - image.height * scale) / 2 + state.sourceView.panY,
        width: view.width,
        height: view.height
    };
}

function previewMetrics() {
    const view = { width: state.previewViewport.width, height: state.previewViewport.height };
    const fit = Math.min(
        Math.max(0.01, (view.width - 18) / CANVAS_WIDTH),
        Math.max(0.01, (view.height - 18) / CANVAS_HEIGHT),
        8
    );
    const scale = fit * state.previewView.zoom;
    return {
        scale,
        fitScale: fit,
        tx: (view.width - CANVAS_WIDTH * scale) / 2 + state.previewView.panX,
        ty: (view.height - CANVAS_HEIGHT * scale) / 2 + state.previewView.panY,
        width: view.width,
        height: view.height
    };
}

function screenToImage(clientX, clientY) {
    const rect = $("source-canvas").getBoundingClientRect();
    const metrics = sourceMetrics();
    return {
        x: (clientX - rect.left - metrics.tx) / metrics.scale,
        y: (clientY - rect.top - metrics.ty) / metrics.scale
    };
}

function screenToLogical(clientX, clientY) {
    const rect = $("preview-canvas").getBoundingClientRect();
    const metrics = previewMetrics();
    return {
        x: (clientX - rect.left - metrics.tx) / metrics.scale,
        y: (clientY - rect.top - metrics.ty) / metrics.scale
    };
}

function clearCanvas(ctx, width, height) {
    ctx.clearRect(0, 0, width, height);
}

function drawSource() {
    const canvas = $("source-canvas");
    const { ctx, width, height } = resizeCanvasToDisplay(canvas);
    state.sourceViewport = { width, height };
    clearCanvas(ctx, width, height);
    if (!state.source) {
        updateCoords();
        return;
    }

    const metrics = sourceMetrics();
    const image = state.source.canvas;
    ctx.imageSmoothingEnabled = metrics.scale < 1.5;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, metrics.tx, metrics.ty, image.width * metrics.scale, image.height * metrics.scale);
    ctx.strokeStyle = "rgba(120, 160, 200, .55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(metrics.tx + .5, metrics.ty + .5, image.width * metrics.scale - 1, image.height * metrics.scale - 1);

    const tool = state.tool;
    const cropRect = state.drag?.type === "crop" ? state.drag.rect : (tool === "crop" ? state.crop : null);
    if (tool === "crop" && cropRect) {
        const rx = metrics.tx + cropRect.x * metrics.scale;
        const ry = metrics.ty + cropRect.y * metrics.scale;
        const rw = cropRect.width * metrics.scale;
        const rh = cropRect.height * metrics.scale;
        ctx.save();
        ctx.fillStyle = "rgba(3, 7, 12, .58)";
        ctx.fillRect(0, 0, width, ry);
        ctx.fillRect(0, ry + rh, width, height - ry - rh);
        ctx.fillRect(0, ry, rx, rh);
        ctx.fillRect(rx + rw, ry, width - rx - rw, rh);
        ctx.strokeStyle = "#58a6ff";
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);
        ctx.fillStyle = "#e6edf3";
        for (const [hx, hy] of [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]]) {
            ctx.fillRect(hx - 3, hy - 3, 6, 6);
            ctx.strokeStyle = "#0d1117";
            ctx.lineWidth = 1;
            ctx.strokeRect(hx - 3, hy - 3, 6, 6);
        }
        ctx.restore();
    }

    if (state.pointerSource && ["erase", "restore", "liquify", "wand"].includes(tool)) {
        const radius = tool === "wand" ? 7 : (tool === "liquify" ? state.liquify.size / 2 : state.brush.size / 2);
        const sx = metrics.tx + state.pointerSource.x * metrics.scale;
        const sy = metrics.ty + state.pointerSource.y * metrics.scale;
        ctx.save();
        ctx.strokeStyle = "rgba(230, 237, 243, .95)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, radius * metrics.scale), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(0, 0, 0, .6)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, radius * metrics.scale) + 1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    updateCoords();
}

function drawReference(ctx, metrics) {
    const ref = refForPose();
    if (!ref || !state.show.ref) return;
    const image = ref.canvas;
    // A game character-canvas screenshot is 500x1000; "铺满" optionally upscales others.
    const fit = fitContain(image.width, image.height, CANVAS_WIDTH, CANVAS_HEIGHT);
    const scale = state.refFill ? fit : Math.min(1, fit);
    const width = image.width * scale;
    const height = image.height * scale;
    const x = (CANVAS_WIDTH - width) / 2;
    const y = (CANVAS_HEIGHT - height) / 2;
    ctx.save();
    ctx.globalAlpha = state.refOpacity / 100;
    ctx.drawImage(image, x, y, width, height);
    ctx.restore();
}

function drawGrid(ctx, metrics) {
    if (state.show.grid) {
        const step = Math.max(5, state.gridStep);
        ctx.save();
        ctx.strokeStyle = "rgba(120, 160, 200, .16)";
        ctx.lineWidth = 1 / metrics.scale;
        ctx.beginPath();
        for (let x = 0; x <= CANVAS_WIDTH; x += step) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, CANVAS_HEIGHT);
        }
        for (let y = 0; y <= CANVAS_HEIGHT; y += step) {
            ctx.moveTo(0, y);
            ctx.lineTo(CANVAS_WIDTH, y);
        }
        ctx.stroke();
        ctx.restore();
    }
    if (state.show.center) {
        ctx.save();
        ctx.strokeStyle = "rgba(126, 231, 135, .55)";
        ctx.lineWidth = 1 / metrics.scale;
        ctx.setLineDash([6 / metrics.scale, 5 / metrics.scale]);
        ctx.beginPath();
        ctx.moveTo(CANVAS_WIDTH / 2, 0);
        ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
        ctx.moveTo(0, CANVAS_HEIGHT / 2);
        ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT / 2);
        ctx.stroke();
        ctx.restore();
    }
}

function drawAnchor(ctx, metrics) {
    if (!state.show.anchor) return;
    const x = state.sca.anchorX;
    const y = state.sca.anchorY;
    ctx.save();
    ctx.strokeStyle = "#f0b429";
    ctx.lineWidth = 1.5 / metrics.scale;
    ctx.beginPath();
    ctx.moveTo(x - 14 / metrics.scale, y);
    ctx.lineTo(x + 14 / metrics.scale, y);
    ctx.moveTo(x, y - 14 / metrics.scale);
    ctx.lineTo(x, y + 14 / metrics.scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 4 / metrics.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function layoutHandleWorld(layout, hx, hy) {
    const cos = Math.cos(layout.radians);
    const sin = Math.sin(layout.radians);
    return {
        x: layout.centerX + hx * cos - hy * sin,
        y: layout.centerY + hx * sin + hy * cos
    };
}

function layoutHandles(layout) {
    const hw = layout.width / 2;
    const hh = layout.height / 2;
    return [
        { id: "nw", x: -hw, y: -hh, cursor: "nwse-resize" },
        { id: "n", x: 0, y: -hh, cursor: "ns-resize" },
        { id: "ne", x: hw, y: -hh, cursor: "nesw-resize" },
        { id: "e", x: hw, y: 0, cursor: "ew-resize" },
        { id: "se", x: hw, y: hh, cursor: "nwse-resize" },
        { id: "s", x: 0, y: hh, cursor: "ns-resize" },
        { id: "sw", x: -hw, y: hh, cursor: "nesw-resize" },
        { id: "w", x: -hw, y: 0, cursor: "ew-resize" }
    ];
}

function pointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const a = polygon[i], b = polygon[j];
        if ((a.y > point.y) !== (b.y > point.y)
            && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) {
            inside = !inside;
        }
    }
    return inside;
}

function drawPreview() {
    const canvas = $("preview-canvas");
    const { ctx, width, height } = resizeCanvasToDisplay(canvas);
    state.previewViewport = { width, height };
    clearCanvas(ctx, width, height);
    const metrics = previewMetrics();

    ctx.save();
    ctx.translate(metrics.tx, metrics.ty);
    ctx.scale(metrics.scale, metrics.scale);

    ctx.fillStyle = "rgba(11, 16, 23, .75)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // BC clips every character layer to the 500x1000 character canvas; match that here.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.clip();
    drawReference(ctx, metrics);
    if (state.source) {
        const image = state.source.canvas;
        const layout = currentLayout();
        if (layout && layout.width > 0 && layout.height > 0) {
            ctx.save();
            ctx.globalAlpha = clamp(readValue("opacity"), 0, 100) / 100;
            ctx.translate(layout.centerX, layout.centerY);
            ctx.rotate(layout.radians);
            ctx.scale(readValue("mirrorH") ? -1 : 1, readValue("mirrorV") ? -1 : 1);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(image, -layout.width / 2, -layout.height / 2, layout.width, layout.height);
            ctx.restore();
        }
    }
    ctx.restore();

    drawGrid(ctx, metrics);
    if (state.snapLines) {
        ctx.save();
        ctx.strokeStyle = "rgba(88, 166, 255, .95)";
        ctx.lineWidth = 1.5 / metrics.scale;
        ctx.beginPath();
        if (state.snapLines.x !== null) {
            ctx.moveTo(state.snapLines.x, 0);
            ctx.lineTo(state.snapLines.x, CANVAS_HEIGHT);
        }
        if (state.snapLines.y !== null) {
            ctx.moveTo(0, state.snapLines.y);
            ctx.lineTo(CANVAS_WIDTH, state.snapLines.y);
        }
        ctx.stroke();
        ctx.restore();
    }
    drawAnchor(ctx, metrics);

    const layout = state.source ? currentLayout() : null;
    if (layout && layout.width > 0 && layout.height > 0) {
        const corners = layout.corners;
        ctx.save();
        if (state.show.rect) {
            ctx.strokeStyle = "rgba(230, 237, 243, .85)";
            ctx.lineWidth = 1 / metrics.scale;
            ctx.beginPath();
            ctx.moveTo(corners[0].x, corners[0].y);
            for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
            ctx.closePath();
            ctx.stroke();
        }

        if (state.show.bounds && state.alphaBounds) {
            const bounds = state.alphaBounds;
            const points = [
                worldPointFromSource(layout, bounds.x, bounds.y),
                worldPointFromSource(layout, bounds.x + bounds.width, bounds.y),
                worldPointFromSource(layout, bounds.x + bounds.width, bounds.y + bounds.height),
                worldPointFromSource(layout, bounds.x, bounds.y + bounds.height)
            ];
            ctx.strokeStyle = "rgba(126, 231, 135, .9)";
            ctx.setLineDash([5 / metrics.scale, 4 / metrics.scale]);
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
            ctx.closePath();
            ctx.stroke();
        }
        ctx.restore();
    }

    ctx.strokeStyle = "rgba(120, 160, 200, .45)";
    ctx.lineWidth = 1 / metrics.scale;
    ctx.strokeRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();

    if (state.source && layout && layout.width > 0 && layout.height > 0) {
        const handles = layoutHandles(layout);
        ctx.save();
        for (const handle of handles) {
            const world = layoutHandleWorld(layout, handle.x, handle.y);
            const sx = metrics.tx + world.x * metrics.scale;
            const sy = metrics.ty + world.y * metrics.scale;
            ctx.fillStyle = "#e6edf3";
            ctx.strokeStyle = "#0d1117";
            ctx.lineWidth = 1.5;
            ctx.fillRect(sx - 4.5, sy - 4.5, 9, 9);
            ctx.strokeRect(sx - 4.5, sy - 4.5, 9, 9);
        }
        const rotationLocal = layout.height / 2 + 32 / metrics.scale;
        const rotationWorld = layoutHandleWorld(layout, 0, -rotationLocal);
        const rx = metrics.tx + rotationWorld.x * metrics.scale;
        const ry = metrics.ty + rotationWorld.y * metrics.scale;
        ctx.strokeStyle = "rgba(230, 237, 243, .85)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(metrics.tx + layoutHandleWorld(layout, 0, -layout.height / 2).x * metrics.scale,
            metrics.ty + layoutHandleWorld(layout, 0, -layout.height / 2).y * metrics.scale);
        ctx.lineTo(rx, ry);
        ctx.stroke();
        ctx.fillStyle = "#58a6ff";
        ctx.beginPath();
        ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = "rgba(139, 154, 171, .8)";
    ctx.font = "10px 'Segoe UI', 'Microsoft YaHei', sans-serif";
    ctx.fillText("500 × 1000 角色画布", metrics.tx + 6, metrics.ty + 14);
    ctx.restore();

    if (state.pointerPreview) {
        const sx = metrics.tx + state.pointerPreview.x * metrics.scale;
        const sy = metrics.ty + state.pointerPreview.y * metrics.scale;
        ctx.save();
        ctx.strokeStyle = "rgba(230, 237, 243, .4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    updateCoords();
}

// === UI sync ===

function syncTargetBadges() {
    const pose = isPoseEditing();
    const badge = $("target-badge");
    const poseBadge = $("pose-target-badge");
    const text = pose ? `正在编辑：姿势覆盖 · ${poseLabel(state.currentPose)}` : "正在编辑：全局配置";
    badge.textContent = text;
    badge.classList.toggle("pose", pose);
    poseBadge.textContent = text;
    poseBadge.classList.toggle("pose", pose);
}

function syncInputs() {
    $("pose-select").value = state.currentPose;
    $("pose-enable").checked = isPoseEditing();
    setInputValue($("sca-url"), readValue("url") || "");
    $("sca-visible").checked = readValue("visible") !== false;
    setInputValue($("sca-alias"), state.sca.alias || "");
    setInputValue($("sca-offset-x"), readValue("offsetX"));
    setInputValue($("sca-offset-y"), readValue("offsetY"));
    setInputValue($("sca-scale-x"), readValue("scaleX"));
    setInputValue($("sca-scale-y"), readValue("scaleY"));
    $("sca-scale-lock").checked = readValue("scaleLocked") !== false;
    setInputValue($("sca-rotation"), readValue("rotation"));
    setInputValue($("sca-opacity"), readValue("opacity"));
    $("sca-mirror-h").checked = readValue("mirrorH") === true;
    $("sca-mirror-v").checked = readValue("mirrorV") === true;
    $("sca-remove-background").checked = readValue("removeBackground") === true;
    $("sca-layer").value = String(state.sca.layerIndex);
    setInputValue($("sca-priority"), state.sca.priority);
    setInputValue($("sca-anchor-x"), state.sca.anchorX);
    setInputValue($("sca-anchor-y"), state.sca.anchorY);
    setInputValue($("grid-step"), state.gridStep);
    $("show-grid").checked = state.show.grid;
    $("show-center").checked = state.show.center;
    $("show-anchor").checked = state.show.anchor;
    $("show-rect").checked = state.show.rect;
    $("show-bounds").checked = state.show.bounds;
    $("show-ref").checked = state.show.ref;
    $("ref-fill").checked = state.refFill;
    setInputValue($("ref-opacity"), state.refOpacity);
    $("ref-opacity-out").value = String(state.refOpacity);
    $("btn-undo").disabled = state.undo.length === 0;
    $("btn-redo").disabled = state.redo.length === 0;
}

function syncPoseMatrix() {
    for (const row of Array.from($("pose-matrix-body").rows)) {
        const key = row.dataset.pose;
        const pose = state.poseSettings[key];
        row.classList.toggle("enabled", pose?.enabled === true);
        for (const input of Array.from(row.querySelectorAll("input"))) {
            const field = input.dataset.field;
            if (field === "enabled") {
                if (document.activeElement !== input) input.checked = pose?.enabled === true;
            } else if (document.activeElement !== input) {
                input.value = String(effectiveValue(field, key));
            }
        }
    }
}

function syncImageInfo() {
    const info = $("image-info");
    const source = state.source;
    if (!source) {
        info.innerHTML = "<dt>尺寸</dt><dd>—</dd><dt>不透明范围</dt><dd>—</dd><dt>文件</dt><dd>—</dd>";
        $("source-badge").hidden = true;
        $("source-name").textContent = "未载入图片";
        $("source-status").textContent = "—";
        return;
    }
    const bounds = state.alphaBounds;
    const boundsText = bounds ? `${bounds.x}, ${bounds.y} · ${bounds.width} × ${bounds.height}` : "全透明";
    info.innerHTML = "";
    const entries = [
        ["尺寸", `${source.canvas.width} × ${source.canvas.height}${source.scaled ? "（已缩放）" : ""}`],
        ["不透明范围", boundsText],
        ["文件", source.name || "—"],
        ["参考图", refForPose() ? `${refForPose().name}${state.refByPose[state.currentPose] ? "（此姿势）" : "（全局）"}` : "未载入"]
    ];
    for (const [key, value] of entries) {
        const dt = document.createElement("dt");
        dt.textContent = key;
        const dd = document.createElement("dd");
        dd.textContent = value;
        info.append(dt, dd);
    }
    const badge = $("source-badge");
    badge.hidden = false;
    badge.textContent = `${source.canvas.width} × ${source.canvas.height}${source.scaled ? " · 已缩放" : ""}`;
    $("source-name").textContent = source.name || "未命名图片";
    $("source-status").textContent = source.name || "—";
}

function syncPoseRefStatus() {
    const own = state.refByPose[state.currentPose];
    const status = $("pose-ref-status");
    if (own) status.textContent = `此姿势参考：${own.name}`;
    else if (state.ref) status.textContent = `全局参考：${state.ref.name}`;
    else status.textContent = "当前参考：未载入";
}

function updateEmptyHints() {
    const hasSource = !!state.source;
    $("source-empty").hidden = hasSource;
    $("preview-empty").hidden = hasSource || (state.show.ref && !!refForPose());
    for (const button of [$("btn-download-png"), $("btn-download-webp")]) {
        button.disabled = !hasSource;
    }
    for (const button of $$("#source-tools .tool")) {
        button.disabled = !hasSource;
    }
}

function updateCoords() {
    if (state.pointerSource && state.source) {
        $("source-coords").textContent = `x ${state.pointerSource.x.toFixed(0)} · y ${state.pointerSource.y.toFixed(0)}`;
    } else {
        $("source-coords").textContent = state.source ? `${state.source.canvas.width} × ${state.source.canvas.height}` : "—";
    }
    if (state.pointerPreview && state.source) {
        $("preview-coords").textContent = `x ${state.pointerPreview.x.toFixed(0)} · y ${state.pointerPreview.y.toFixed(0)}`;
    } else {
        $("preview-coords").textContent = state.source ? "500 × 1000" : "—";
    }
    const sourceScale = state.source ? sourceMetrics().scale : 1;
    $("source-zoom-label").textContent = `${Math.round(sourceScale * 100)}%`;
    const previewScale = previewMetrics().scale;
    $("preview-zoom-label").textContent = `${Math.round(previewScale * 100)}%`;
}

function syncExportNote() {
    const note = $("export-note");
    if (!note) return;
    if (!state.source) {
        note.textContent = "还没有原图；仍然可以生成只含参数的 JSON，但图片需要另外上传。";
        return;
    }
    const layout = currentLayout();
    const source = state.source.canvas;
    const problems = [];
    if (!state.sca.url || !state.sca.url.startsWith("https://")) problems.push("URL 不是 https");
    if (source.width > MAX_SOURCE_SIDE || source.height > MAX_SOURCE_SIDE) problems.push("宽高超过 8192");
    if (layout && layout.bboxArea > MAX_DECODED_AREA) problems.push("旋转后包围盒超过 16.7M px");
    if (problems.length) note.textContent = `注意：${problems.join("；")}。导出后 SCA 可能拒绝或跳过该图。`;
    else note.textContent = `当前包围盒 ${layout.bboxWidth} × ${layout.bboxHeight}（${layout.bboxArea.toLocaleString()} px），在 SCA 限制内。`;
}

function syncAll() {
    syncTargetBadges();
    syncInputs();
    syncPoseMatrix();
    syncImageInfo();
    syncPoseRefStatus();
    updateEmptyHints();
    syncExportNote();
    updateCoords();
}

// === History ===

function clonePlain(value) {
    return JSON.parse(JSON.stringify(value));
}

function snapshotState(copyCurrentCanvas) {
    return {
        canvas: copyCurrentCanvas ? copyCanvas(state.source.canvas) : state.source.canvas,
        original: state.source.originalCanvas,
        name: state.source.name,
        type: state.source.type,
        scaled: state.source.scaled,
        sca: clonePlain(state.sca),
        poses: clonePlain(state.poseSettings),
        currentPose: state.currentPose
    };
}

function trimHistory() {
    let total = 0;
    for (const snapshot of state.undo) {
        total += snapshot.canvas.width * snapshot.canvas.height * 4;
        if (snapshot.original !== snapshot.canvas) {
            total += snapshot.original.width * snapshot.original.height * 4;
        }
    }
    while (state.undo.length > HISTORY_LIMIT || (state.undo.length > 1 && total > HISTORY_BYTES)) {
        const removed = state.undo.shift();
        total -= removed.canvas.width * removed.canvas.height * 4;
        if (removed.original !== removed.canvas) {
            total -= removed.original.width * removed.original.height * 4;
        }
    }
}

function pushUndo({ copyCanvas: copy = false } = {}) {
    if (!state.source) return;
    state.undo.push(snapshotState(copy));
    state.redo = [];
    trimHistory();
    syncUndoButtons();
}

function syncUndoButtons() {
    $("btn-undo").disabled = state.undo.length === 0;
    $("btn-redo").disabled = state.redo.length === 0;
}

function restoreSnapshot(snapshot) {
    state.source = {
        canvas: snapshot.canvas,
        originalCanvas: snapshot.original,
        name: snapshot.name || "sca-texture.png",
        type: snapshot.type || "image/png",
        scaled: snapshot.scaled === true
    };
    state.sca = clonePlain(snapshot.sca);
    state.poseSettings = clonePlain(snapshot.poses);
    state.currentPose = snapshot.currentPose || POSE_KEYS[0];
    state.sourceView.zoom = 1;
    state.sourceView.panX = 0;
    state.sourceView.panY = 0;
    state.pointerSource = null;
    state.pointerPreview = null;
    state.drag = null;
    refreshAlphaBounds();
    resetCropToFull();
    syncCropInputs();
    updateToolUI();
    syncAll();
    requestRender();
}

function undo() {
    if (!state.undo.length) return;
    clearTimeout(state.paramUndoTimer);
    state.paramUndoTimer = 0;
    if (state.source) state.redo.push(snapshotState(true));
    restoreSnapshot(state.undo.pop());
    syncUndoButtons();
    markDirty();
}

function redo() {
    if (!state.redo.length) return;
    clearTimeout(state.paramUndoTimer);
    state.paramUndoTimer = 0;
    if (state.source) state.undo.push(snapshotState(true));
    restoreSnapshot(state.redo.pop());
    syncUndoButtons();
    markDirty();
}

function beginParamEdit() {
    if (!state.source || state.paramUndoTimer) return;
    pushUndo();
    state.paramUndoTimer = setTimeout(() => { state.paramUndoTimer = 0; }, 700);
}

/**
 * Image edits mutate pixels in place. Keep the old canvas as the undo
 * snapshot and switch the live canvas to a copy, so earlier parameter-only
 * snapshots that share the old canvas can never be corrupted.
 */
function prepareImageMutation() {
    if (!state.source) return false;
    const before = state.source.canvas;
    pushUndo({ copyCanvas: false });
    state.source.canvas = copyCanvas(before);
    return true;
}

// === Image loading ===

function decodeBlob(blob) {
    return new Promise((resolve, reject) => {
        if (typeof createImageBitmap === "function") {
            createImageBitmap(blob).then(bitmap => resolve({
                image: bitmap,
                width: bitmap.width,
                height: bitmap.height,
                close: () => bitmap.close?.()
            })).catch(() => decodeWithImage(blob).then(resolve, reject));
        } else {
            decodeWithImage(blob).then(resolve, reject);
        }
    });
}

function decodeWithImage(blob) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        const image = new Image();
        image.onload = () => resolve({
            image,
            width: image.naturalWidth,
            height: image.naturalHeight,
            close: () => URL.revokeObjectURL(url)
        });
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("浏览器无法解码该图片"));
        };
        image.src = url;
    });
}

function drawDecodedToCanvas(decoded) {
    const canvas = createCanvas(decoded.width, decoded.height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(decoded.image, 0, 0);
    decoded.close?.();
    return canvas;
}

function refreshAlphaBounds() {
    state.alphaBounds = state.source ? getAlphaBounds(state.source.canvas, ALPHA_THRESHOLD) : null;
}

function resetCropToFull() {
    if (!state.source) {
        state.crop = null;
        return;
    }
    state.crop = { x: 0, y: 0, width: state.source.canvas.width, height: state.source.canvas.height };
}

function syncCropInputs() {
    if (!state.crop) return;
    $("crop-x").value = String(Math.round(state.crop.x));
    $("crop-y").value = String(Math.round(state.crop.y));
    $("crop-w").value = String(Math.round(state.crop.width));
    $("crop-h").value = String(Math.round(state.crop.height));
}

async function loadSourceBlob(blob, name, type) {
    const decoded = await decodeBlob(blob);
    const canvas = drawDecodedToCanvas(decoded);
    const limited = scaleCanvasToLimit(canvas, MAX_EDIT_SIDE, MAX_EDIT_PIXELS);
    state.source = {
        canvas: limited.canvas,
        originalCanvas: copyCanvas(limited.canvas),
        name: name || "sca-texture.png",
        type: type || blob.type || "image/png",
        scaled: limited.scaled
    };
    clearTimeout(state.paramUndoTimer);
    state.undo = [];
    state.redo = [];
    state.paramUndoTimer = 0;
    state.sourceView.zoom = 1;
    state.sourceView.panX = 0;
    state.sourceView.panY = 0;
    state.previewView.zoom = 1;
    state.previewView.panX = 0;
    state.previewView.panY = 0;
    state.pointerSource = null;
    state.pointerPreview = null;
    refreshAlphaBounds();
    resetCropToFull();
    syncCropInputs();
    syncAll();
    requestRender();
    markDirty();
    if (limited.scaled) {
        toast(`图片超过编辑上限，已等比缩小到 ${limited.canvas.width} × ${limited.canvas.height}。`, "warn", 6000);
    }
}

async function loadSourceFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(file.name)) {
        toast("请选择图片文件。", "error");
        return;
    }
    try {
        await loadSourceBlob(file, file.name, file.type);
        toast(`已载入 ${file.name}`, "ok");
    } catch (error) {
        toast(`载入失败：${error.message || error}`, "error", 6000);
    }
}

function poseKeyFromFilename(name) {
    let base = String(name || "").replace(/\.[^.]+$/, "");
    try { base = decodeURIComponent(base); } catch { /* keep raw filename */ }
    return allPoseKeys().find(key => base.includes(key)) || null;
}

async function loadReferenceBlob(blob, name, { poseKey = null, silent = false } = {}) {
    const decoded = await decodeBlob(blob);
    const canvas = drawDecodedToCanvas(decoded);
    const limited = scaleCanvasToLimit(canvas, MAX_EDIT_SIDE, MAX_EDIT_PIXELS);
    const entry = { canvas: limited.canvas, name: name || "reference.png" };
    if (poseKey) state.refByPose[poseKey] = entry;
    else state.ref = entry;
    syncAll();
    requestRender();
    if (!silent) {
        toast(`已载入参考图 ${name || ""}${poseKey ? `（${poseLabel(poseKey)}）` : ""}`.trim(), "ok");
    }
    return entry;
}

async function loadReferenceFiles(files) {
    const list = Array.from(files || []).filter(Boolean);
    if (!list.length) return;
    const pending = state.pendingRefPose;
    state.pendingRefPose = null;
    let poseCount = 0;
    let ignored = 0;
    let globalSet = false;
    for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const poseKey = (i === 0 && pending) ? pending : poseKeyFromFilename(file.name);
        if (!poseKey && globalSet) {
            ignored++;
            continue;
        }
        if (!poseKey) globalSet = true;
        try {
            await loadReferenceBlob(file, file.name, { poseKey, silent: true });
            if (poseKey) poseCount++;
        } catch (error) {
            ignored++;
            console.warn("[SCA Studio] reference load failed", file.name, error);
        }
    }
    syncAll();
    requestRender();
    const loaded = list.length - ignored;
    const parts = [`已载入 ${loaded} 张参考图`];
    if (poseCount) parts.push(`${poseCount} 张已绑定姿势`);
    if (ignored) parts.push(`${ignored} 张未能载入或无姿势标识`);
    toast(parts.join("，") + "。", loaded ? "ok" : "warn", 6000);
}

async function loadReferenceFile(file) {
    if (!file) return;
    await loadReferenceFiles([file]);
}

async function fetchImageBlob(url, timeout = DOWNLOAD_TIMEOUT_MS) {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") throw new Error("URL 必须是 https://");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(parsed.href, { mode: "cors", cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        if (blob.size > DOWNLOAD_LIMIT_BYTES) throw new Error("图片超过 20 MiB");
        return { blob, response, parsed };
    } finally {
        clearTimeout(timer);
    }
}

async function loadSourceFromUrl(url) {
    try {
        const { blob, parsed } = await fetchImageBlob(url);
        const name = parsed.pathname.split("/").pop() || "sca-url-image";
        await loadSourceBlob(blob, name, blob.type);
        writeValue("url", parsed.href);
        $("preflight-url").value = parsed.href;
        syncAll();
        toast("已从 URL 载入原图，并填入贴图 URL。", "ok");
    } catch (error) {
        toast(`URL 载入失败：${error.message || error}`, "error", 6000);
    }
}

// === Source tools ===

function updateToolUI() {
    for (const button of $$("#source-tools .tool")) {
        button.classList.toggle("active", button.dataset.tool === state.tool);
    }
    $("brush-controls").hidden = !["erase", "restore"].includes(state.tool);
    $("wand-controls").hidden = state.tool !== "wand";
    $("liquify-controls").hidden = state.tool !== "liquify";
    $("crop-controls").hidden = state.tool !== "crop";
    $("source-hint").hidden = ["erase", "restore", "wand", "liquify", "crop"].includes(state.tool);
    const hints = {
        hand: "空格 + 拖动或滚轮缩放；拖动空白处平移。",
        crop: "在图上拖出裁剪框；也可直接输入数值或点击「裁透明边」。",
        erase: "拖动擦除；笔刷参数在下方。",
        restore: "从导入时的原图恢复被擦除/变形的区域。",
        wand: "点击要移除的背景颜色；容差越大移除范围越大。",
        liquify: "拖动做局部变形；「横向拉伸」可加粗袖子。"
    };
    $("source-hint-text").textContent = hints[state.tool] || hints.hand;
    const canvas = $("source-canvas");
    if (!state.drag) {
        if (state.tool === "hand") canvas.style.cursor = "grab";
        else if (state.tool === "crop") canvas.style.cursor = "crosshair";
        else if (state.tool === "wand") canvas.style.cursor = "crosshair";
        else canvas.style.cursor = "none";
    }
    requestRender();
}

function setTool(tool) {
    state.tool = tool;
    state.drag = null;
    if (tool === "crop") {
        if (!state.crop) resetCropToFull();
        syncCropInputs();
        $("crop-keep-align").checked = true;
    }
    updateToolUI();
}

function clampToImage(point) {
    if (!state.source) return point;
    return {
        x: clamp(point.x, 0, state.source.canvas.width),
        y: clamp(point.y, 0, state.source.canvas.height)
    };
}

function normalizedRect(a, b) {
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    return {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(1, Math.round(Math.abs(b.x - a.x))),
        height: Math.max(1, Math.round(Math.abs(b.y - a.y)))
    };
}

function startSourcePan(event) {
    state.drag = {
        type: "pan-source",
        clientX: event.clientX,
        clientY: event.clientY,
        panX: state.sourceView.panX,
        panY: state.sourceView.panY
    };
    $("source-canvas").style.cursor = "grabbing";
}

function applyBrushDab(point) {
    if (!state.source) return;
    const ctx = getContext(state.source.canvas);
    const radius = Math.max(1, state.brush.size / 2);
    if (state.tool === "erase") {
        eraseDab(ctx, point.x, point.y, radius, state.brush.hardness, state.brush.opacity);
    } else if (state.tool === "restore") {
        restoreDab(ctx, state.source.originalCanvas, point.x, point.y, radius, state.brush.hardness, state.brush.opacity);
    }
}

function strokeBrush(from, to) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const spacing = Math.max(1, (state.brush.size / 2) * 0.22);
    const steps = Math.max(1, Math.ceil(distance / spacing));
    for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        applyBrushDab({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    }
}

function applyLiquifyDab(point, deltaX = 0, deltaY = 0) {
    if (!state.source) return;
    const ctx = getContext(state.source.canvas);
    liquifyDab(ctx, point.x, point.y, Math.max(4, state.liquify.size / 2), {
        mode: state.liquify.mode,
        strength: state.liquify.strength,
        deltaX,
        deltaY,
        hardness: 50
    });
}

function strokeLiquify(from, to) {
    if (state.liquify.mode === "push") {
        applyLiquifyDab(to, to.x - from.x, to.y - from.y);
        return;
    }
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const spacing = Math.max(2, (state.liquify.size / 2) * 0.2);
    const steps = Math.max(1, Math.ceil(distance / spacing));
    for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        applyLiquifyDab({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    }
}

function sourcePointerDown(event) {
    if (!state.source) return;
    if (event.button === 2) return;
    const canvas = $("source-canvas");
    canvas.setPointerCapture?.(event.pointerId);
    const point = screenToImage(event.clientX, event.clientY);
    state.pointerSource = point;

    if (event.button === 1 || state.spaceDown || state.tool === "hand") {
        event.preventDefault();
        startSourcePan(event);
        return;
    }

    if (state.tool === "crop") {
        const start = clampToImage(point);
        state.drag = { type: "crop", start, rect: normalizedRect(start, start) };
        requestRender();
        return;
    }

    if (state.tool === "erase" || state.tool === "restore") {
        if (!prepareImageMutation()) return;
        state.drag = { type: "brush", last: point };
        applyBrushDab(point);
        markDirty();
        requestRender();
        return;
    }

    if (state.tool === "wand") {
        if (!prepareImageMutation()) return;
        const count = magicWand(state.source.canvas, point.x, point.y, state.wand);
        refreshAlphaBounds();
        syncImageInfo();
        syncExportNote();
        syncUndoButtons();
        markDirty();
        requestRender();
        toast(count ? `已移除 ${count.toLocaleString()} 个像素。` : "没有匹配到可移除的区域；试试调高容差。", count ? "ok" : "warn");
        return;
    }

    if (state.tool === "liquify") {
        if (!prepareImageMutation()) return;
        state.drag = { type: "liquify", last: point };
        applyLiquifyDab(point);
        markDirty();
        requestRender();
    }
}

function sourcePointerMove(event) {
    if (!state.source) return;
    const point = screenToImage(event.clientX, event.clientY);
    state.pointerSource = point;

    if (!state.drag) {
        requestRender();
        return;
    }

    if (state.drag.type === "pan-source") {
        state.sourceView.panX = state.drag.panX + event.clientX - state.drag.clientX;
        state.sourceView.panY = state.drag.panY + event.clientY - state.drag.clientY;
        requestRender();
        return;
    }

    if (state.drag.type === "crop") {
        state.drag.rect = normalizedRect(state.drag.start, clampToImage(point));
        requestRender();
        return;
    }

    if (state.drag.type === "brush") {
        const last = state.drag.last;
        strokeBrush(last, point);
        state.drag.last = point;
        markDirty();
        requestRender();
        return;
    }

    if (state.drag.type === "liquify") {
        const last = state.drag.last;
        strokeLiquify(last, point);
        state.drag.last = point;
        markDirty();
        requestRender();
    }
}

function sourcePointerUp(event) {
    const canvas = $("source-canvas");
    canvas.releasePointerCapture?.(event.pointerId);
    if (!state.drag) return;
    const type = state.drag.type;
    if (type === "pan-source") {
        canvas.style.cursor = state.tool === "hand" ? "grab" : canvas.style.cursor;
        state.drag = null;
        updateToolUI();
        return;
    }
    if (type === "crop") {
        state.crop = state.drag.rect;
        syncCropInputs();
        state.drag = null;
        requestRender();
        return;
    }
    if (type === "brush" || type === "liquify") {
        state.drag = null;
        refreshAlphaBounds();
        syncAll();
        syncUndoButtons();
        markDirty();
        requestRender();
        updateToolUI();
        return;
    }
    state.drag = null;
}

function sourcePointerLeave() {
    if (!state.drag) {
        state.pointerSource = null;
        requestRender();
    }
}

function sourceWheel(event) {
    if (!state.source) return;
    event.preventDefault();
    const canvas = $("source-canvas");
    const rect = canvas.getBoundingClientRect();
    const before = screenToImage(event.clientX, event.clientY);
    const factor = Math.exp(-event.deltaY * 0.0015);
    state.sourceView.zoom = clamp(state.sourceView.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const metrics = sourceMetrics();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;
    state.sourceView.panX = screenX - before.x * metrics.scale - (state.sourceViewport.width - state.source.canvas.width * metrics.scale) / 2;
    state.sourceView.panY = screenY - before.y * metrics.scale - (state.sourceViewport.height - state.source.canvas.height * metrics.scale) / 2;
    requestRender();
}

function updateCropFromInputs() {
    if (!state.source) return;
    state.crop = {
        x: parseInt($("crop-x").value, 10) || 0,
        y: parseInt($("crop-y").value, 10) || 0,
        width: Math.max(1, parseInt($("crop-w").value, 10) || 1),
        height: Math.max(1, parseInt($("crop-h").value, 10) || 1)
    };
    requestRender();
}

function applyCrop() {
    if (!state.source || !state.crop) return;
    const rect = {
        x: Math.round(state.crop.x),
        y: Math.round(state.crop.y),
        width: Math.max(1, Math.round(state.crop.width)),
        height: Math.max(1, Math.round(state.crop.height))
    };
    if (rect.width > MAX_EDIT_SIDE || rect.height > MAX_EDIT_SIDE || rect.width * rect.height > MAX_EDIT_PIXELS) {
        toast(`裁剪尺寸超过编辑器上限 ${MAX_EDIT_SIDE}px / ${MAX_EDIT_PIXELS / 1000000}M px。`, "error", 6000);
        return;
    }
    const keep = $("crop-keep-align").checked;
    const oldCanvas = state.source.canvas;
    const oldOriginal = state.source.originalCanvas;
    const oldWidth = oldCanvas.width;
    const oldHeight = oldCanvas.height;
    const globalCompensation = keep ? compensateCrop({
        oldSourceWidth: oldWidth, oldSourceHeight: oldHeight,
        newSourceWidth: rect.width, newSourceHeight: rect.height,
        cropLeft: rect.x, cropTop: rect.y,
        offsetX: state.sca.offsetX, offsetY: state.sca.offsetY,
        scaleX: state.sca.scaleX, scaleY: state.sca.scaleY,
        rotation: state.sca.rotation,
        mirrorH: state.sca.mirrorH, mirrorV: state.sca.mirrorV
    }) : null;
    const poseCompensations = {};
    if (keep) {
        for (const [key, pose] of Object.entries(state.poseSettings)) {
            if (pose.enabled !== true) continue;
            poseCompensations[key] = compensateCrop({
                oldSourceWidth: oldWidth, oldSourceHeight: oldHeight,
                newSourceWidth: rect.width, newSourceHeight: rect.height,
                cropLeft: rect.x, cropTop: rect.y,
                offsetX: effectiveValue("offsetX", key), offsetY: effectiveValue("offsetY", key),
                scaleX: effectiveValue("scaleX", key), scaleY: effectiveValue("scaleY", key),
                rotation: effectiveValue("rotation", key),
                mirrorH: effectiveValue("mirrorH", key), mirrorV: effectiveValue("mirrorV", key)
            });
        }
    }

    pushUndo({ copyCanvas: false });
    const newCanvas = cropCanvas(oldCanvas, rect);
    const newOriginal = cropCanvas(oldOriginal, rect);
    state.source.canvas = newCanvas;
    state.source.originalCanvas = newOriginal;
    if (globalCompensation) {
        state.sca.offsetX = globalCompensation.offsetX;
        state.sca.offsetY = globalCompensation.offsetY;
    }
    if (keep) {
        for (const [key, compensation] of Object.entries(poseCompensations)) {
            state.poseSettings[key].offsetX = compensation.offsetX;
            state.poseSettings[key].offsetY = compensation.offsetY;
        }
    }
    state.crop = { x: 0, y: 0, width: newCanvas.width, height: newCanvas.height };
    syncCropInputs();
    state.sourceView.zoom = 1;
    state.sourceView.panX = 0;
    state.sourceView.panY = 0;
    refreshAlphaBounds();
    syncAll();
    syncUndoButtons();
    markDirty();
    requestRender();
    toast(`裁剪完成：${newCanvas.width} × ${newCanvas.height}${keep ? "，已补偿偏移" : ""}。`, "ok");
}

function autoCropAlpha() {
    if (!state.source) return;
    if (!state.alphaBounds) {
        toast("整张图都是透明的，无法裁透明边。", "warn");
        return;
    }
    state.crop = { ...state.alphaBounds };
    syncCropInputs();
    requestRender();
    toast(`透明边范围：${state.alphaBounds.width} × ${state.alphaBounds.height}`, "ok");
}

function autoBackgroundRemoval() {
    if (!state.source) return;
    if (!prepareImageMutation()) return;
    const count = removeEdgeBackground(state.source.canvas, state.wand);
    refreshAlphaBounds();
    syncImageInfo();
    syncExportNote();
    syncUndoButtons();
    markDirty();
    requestRender();
    toast(count
        ? `已移除 ${count.toLocaleString()} 个背景像素。`
        : "没有找到与边缘相连的背景色；试试调高容差，或使用魔棒。",
    count ? "ok" : "warn");
}

// === Preview transform ===

function writeTransformField(key, value) {
    const pose = currentPoseEntry();
    if (pose?.enabled) pose[key] = value;
    else state.sca[key] = value;
    markDirty();
}

function syncTransformInputs() {
    setInputValue($("sca-offset-x"), readValue("offsetX"));
    setInputValue($("sca-offset-y"), readValue("offsetY"));
    setInputValue($("sca-scale-x"), readValue("scaleX"));
    setInputValue($("sca-scale-y"), readValue("scaleY"));
    setInputValue($("sca-rotation"), readValue("rotation"));
    setInputValue($("sca-opacity"), readValue("opacity"));
}

function previewHandlePositions(layout, metrics) {
    const handles = layoutHandles(layout).map(handle => {
        const world = layoutHandleWorld(layout, handle.x, handle.y);
        return {
            ...handle,
            sx: metrics.tx + world.x * metrics.scale,
            sy: metrics.ty + world.y * metrics.scale
        };
    });
    const rotationLocal = layout.height / 2 + 32 / metrics.scale;
    const rotationWorld = layoutHandleWorld(layout, 0, -rotationLocal);
    handles.push({
        id: "rotate",
        cursor: "grab",
        sx: metrics.tx + rotationWorld.x * metrics.scale,
        sy: metrics.ty + rotationWorld.y * metrics.scale
    });
    return handles;
}

function hitPreview(clientX, clientY) {
    if (!state.source) return null;
    const canvas = $("preview-canvas");
    const rect = canvas.getBoundingClientRect();
    const screen = { x: clientX - rect.left, y: clientY - rect.top };
    const metrics = previewMetrics();
    const logical = screenToLogical(clientX, clientY);
    const layout = currentLayout();
    if (!layout || layout.width <= 0 || layout.height <= 0) return null;
    for (const handle of previewHandlePositions(layout, metrics)) {
        if (Math.hypot(screen.x - handle.sx, screen.y - handle.sy) <= 10) {
            return { type: handle.id === "rotate" ? "rotate" : "scale", handle, layout, metrics };
        }
    }
    if (pointInPolygon(logical, layout.corners)) {
        return { type: "move", layout, metrics };
    }
    return { type: "pan", layout, metrics };
}

function startPreviewPan(event) {
    state.drag = {
        type: "pan-preview",
        clientX: event.clientX,
        clientY: event.clientY,
        panX: state.previewView.panX,
        panY: state.previewView.panY
    };
    $("preview-canvas").style.cursor = "grabbing";
}

function localFromWorld(layout, worldX, worldY) {
    const dx = worldX - layout.centerX;
    const dy = worldY - layout.centerY;
    const cos = Math.cos(-layout.radians);
    const sin = Math.sin(-layout.radians);
    return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
}

function snapOffsets(offsetX, offsetY, layout, threshold) {
    const linesX = [0, CANVAS_WIDTH / 2, CANVAS_WIDTH];
    const linesY = [0, CANVAS_HEIGHT / 2, CANVAS_HEIGHT];
    const step = Math.max(5, state.gridStep);
    for (let value = 0; value <= CANVAS_WIDTH; value += step) {
        if (!linesX.includes(value)) linesX.push(value);
    }
    for (let value = 0; value <= CANVAS_HEIGHT; value += step) {
        if (!linesY.includes(value)) linesY.push(value);
    }
    const centerX = layout.anchorX + offsetX + layout.width / 2;
    const centerY = layout.anchorY + offsetY + layout.height / 2;
    const left = layout.anchorX + offsetX;
    const top = layout.anchorY + offsetY;
    const right = left + layout.width;
    const bottom = top + layout.height;
    let snappedX = null;
    let snappedY = null;
    let bestX = threshold;
    let bestY = threshold;
    for (const line of linesX) {
        for (const value of [centerX, left, right]) {
            const distance = Math.abs(value - line);
            if (distance <= bestX) {
                bestX = distance;
                snappedX = line - value;
            }
        }
    }
    for (const line of linesY) {
        for (const value of [centerY, top, bottom]) {
            const distance = Math.abs(value - line);
            if (distance <= bestY) {
                bestY = distance;
                snappedY = line - value;
            }
        }
    }
    state.snapLines = { x: snappedX === null ? null : centerX + snappedX, y: snappedY === null ? null : centerY + snappedY };
    return {
        offsetX: Math.round(offsetX + (snappedX ?? 0)),
        offsetY: Math.round(offsetY + (snappedY ?? 0))
    };
}

function previewPointerDown(event) {
    if (!state.source) return;
    if (event.button === 2) return;
    const canvas = $("preview-canvas");
    canvas.setPointerCapture?.(event.pointerId);
    if (event.button === 1 || state.spaceDown) {
        event.preventDefault();
        startPreviewPan(event);
        return;
    }
    const hit = hitPreview(event.clientX, event.clientY);
    if (!hit) return;
    const logical = screenToLogical(event.clientX, event.clientY);
    state.pointerPreview = logical;

    if (hit.type === "pan") {
        startPreviewPan(event);
        return;
    }

    pushUndo();
    const layout = hit.layout;
    if (hit.type === "move") {
        state.drag = {
            type: "move",
            start: logical,
            offsetX: readValue("offsetX"),
            offsetY: readValue("offsetY"),
            layout
        };
        canvas.style.cursor = "move";
        return;
    }
    if (hit.type === "rotate") {
        state.drag = {
            type: "rotate",
            startAngle: Math.atan2(logical.y - layout.centerY, logical.x - layout.centerX),
            startRotation: readValue("rotation"),
            layout
        };
        canvas.style.cursor = "grabbing";
        return;
    }
    if (hit.type === "scale") {
        state.drag = {
            type: "scale",
            handle: hit.handle,
            layout,
            startLocal: localFromWorld(layout, logical.x, logical.y),
            startScaleX: readValue("scaleX"),
            startScaleY: readValue("scaleY"),
            startOffsetX: readValue("offsetX"),
            startOffsetY: readValue("offsetY"),
            locked: readValue("scaleLocked") !== false
        };
        canvas.style.cursor = hit.handle.cursor;
    }
}

function previewPointerMove(event) {
    if (!state.source) return;
    const logical = screenToLogical(event.clientX, event.clientY);
    state.pointerPreview = logical;

    if (!state.drag) {
        const hit = hitPreview(event.clientX, event.clientY);
        const canvas = $("preview-canvas");
        if (hit?.type === "scale") canvas.style.cursor = hit.handle.cursor;
        else if (hit?.type === "rotate") canvas.style.cursor = "grab";
        else if (hit?.type === "move") canvas.style.cursor = "move";
        else canvas.style.cursor = "grab";
        requestRender();
        return;
    }

    if (state.drag.type === "pan-preview") {
        state.previewView.panX = state.drag.panX + event.clientX - state.drag.clientX;
        state.previewView.panY = state.drag.panY + event.clientY - state.drag.clientY;
        requestRender();
        return;
    }

    const drag = state.drag;
    if (drag.type === "move") {
        const threshold = 7 / previewMetrics().scale;
        let offsetX = drag.offsetX + (logical.x - drag.start.x);
        let offsetY = drag.offsetY + (logical.y - drag.start.y);
        if (!event.altKey) {
            const snapped = snapOffsets(offsetX, offsetY, drag.layout, threshold);
            offsetX = snapped.offsetX;
            offsetY = snapped.offsetY;
        } else {
            state.snapLines = null;
        }
        writeTransformField("offsetX", clamp(Math.round(offsetX), -10000, 10000));
        writeTransformField("offsetY", clamp(Math.round(offsetY), -10000, 10000));
        syncTransformInputs();
        requestRender();
        return;
    }

    if (drag.type === "rotate") {
        const angle = Math.atan2(logical.y - drag.layout.centerY, logical.x - drag.layout.centerX);
        let delta = (angle - drag.startAngle) * 180 / Math.PI;
        while (delta > 180) delta -= 360;
        while (delta < -180) delta += 360;
        writeTransformField("rotation", clamp(Math.round(drag.startRotation + delta), -360, 360));
        syncTransformInputs();
        requestRender();
        return;
    }

    if (drag.type === "scale") {
        const local = localFromWorld(drag.layout, logical.x, logical.y);
        const startLocal = drag.startLocal;
        const sourceW = state.source.canvas.width;
        const sourceH = state.source.canvas.height;
        const width0 = Math.max(1, sourceW * drag.startScaleX / 100);
        const height0 = Math.max(1, sourceH * drag.startScaleY / 100);
        const factorX = Math.max(0, Math.abs(local.x) / (width0 / 2));
        const factorY = Math.max(0, Math.abs(local.y) / (height0 / 2));
        const handle = drag.handle;
        const sideX = handle.x === 0 ? 0 : (handle.x < 0 ? -1 : 1);
        const sideY = handle.y === 0 ? 0 : (handle.y < 0 ? -1 : 1);
        let scaleX = drag.startScaleX;
        let scaleY = drag.startScaleY;
        if (sideX !== 0) scaleX = drag.startScaleX * factorX;
        if (sideY !== 0) scaleY = drag.startScaleY * factorY;
        if (drag.locked) {
            const factor = sideX !== 0 && sideY !== 0
                ? Math.max(factorX, factorY)
                : (sideX !== 0 ? factorX : factorY);
            scaleX = drag.startScaleX * factor;
            scaleY = drag.startScaleY * factor;
        }
        scaleX = clamp(Math.round(scaleX), 0, 2000);
        scaleY = clamp(Math.round(scaleY), 0, 2000);
        const width = Math.round(sourceW * scaleX / 100);
        const height = Math.round(sourceH * scaleY / 100);
        const center = {
            x: drag.layout.anchorX + drag.startOffsetX + Math.round(sourceW * drag.startScaleX / 100) / 2,
            y: drag.layout.anchorY + drag.startOffsetY + Math.round(sourceH * drag.startScaleY / 100) / 2
        };
        const offsetX = Math.round(center.x - drag.layout.anchorX - width / 2);
        const offsetY = Math.round(center.y - drag.layout.anchorY - height / 2);
        writeTransformField("scaleX", scaleX);
        writeTransformField("scaleY", scaleY);
        writeTransformField("offsetX", offsetX);
        writeTransformField("offsetY", offsetY);
        syncTransformInputs();
        requestRender();
    }
}

function previewPointerUp(event) {
    const canvas = $("preview-canvas");
    canvas.releasePointerCapture?.(event.pointerId);
    if (!state.drag) return;
    const type = state.drag.type;
    state.drag = null;
    state.snapLines = null;
    if (type !== "pan-preview") {
        syncAll();
        syncUndoButtons();
        syncExportNote();
        markDirty();
    }
    canvas.style.cursor = "grab";
    requestRender();
}

function previewPointerLeave() {
    if (!state.drag) {
        state.pointerPreview = null;
        requestRender();
    }
}

function previewWheel(event) {
    if (!state.source) return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) {
        beginParamEdit();
        const delta = event.deltaY > 0 ? -1 : 1;
        const locked = readValue("scaleLocked") !== false;
        if (locked) {
            const value = clamp(readValue("scaleX") + delta, 0, 2000);
            writeTransformField("scaleX", value);
            writeTransformField("scaleY", value);
        } else {
            writeTransformField("scaleY", clamp(readValue("scaleY") + delta, 0, 2000));
        }
        syncTransformInputs();
        syncExportNote();
        markDirty();
        requestRender();
        return;
    }
    const canvas = $("preview-canvas");
    const rect = canvas.getBoundingClientRect();
    const before = screenToLogical(event.clientX, event.clientY);
    const factor = Math.exp(-event.deltaY * 0.0015);
    state.previewView.zoom = clamp(state.previewView.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const metrics = previewMetrics();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;
    state.previewView.panX = screenX - before.x * metrics.scale - (state.previewViewport.width - CANVAS_WIDTH * metrics.scale) / 2;
    state.previewView.panY = screenY - before.y * metrics.scale - (state.previewViewport.height - CANVAS_HEIGHT * metrics.scale) / 2;
    requestRender();
}

// === SCA parameters and poses ===

function setCurrentPose(poseKey) {
    if (!allPoseKeys().includes(poseKey)) return;
    state.currentPose = poseKey;
    syncAll();
    requestRender();
}

function setPoseEnabled(enabled) {
    beginParamEdit();
    if (enabled) ensurePose(state.currentPose);
    else delete state.poseSettings[state.currentPose];
    syncAll();
    requestRender();
}

function copyGlobalToPose() {
    beginParamEdit();
    const pose = ensurePose(state.currentPose);
    for (const field of POSE_FIELDS) pose[field] = state.sca[field];
    pose.enabled = true;
    syncAll();
    requestRender();
}

function clearCurrentPose() {
    beginParamEdit();
    delete state.poseSettings[state.currentPose];
    syncAll();
    requestRender();
}

function clearAllPoses() {
    beginParamEdit();
    state.poseSettings = {};
    syncAll();
    requestRender();
    toast("已清除全部姿势独立配置。", "ok");
}

function handlePoseMatrixInput(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const poseKey = input.dataset.pose;
    const field = input.dataset.field;
    if (!poseKey || !field) return;
    if (field === "enabled") {
        beginParamEdit();
        if (input.checked) ensurePose(poseKey);
        else delete state.poseSettings[poseKey];
        syncAll();
        requestRender();
        return;
    }
    const value = numericInputValue(input, effectiveValue(field, poseKey));
    beginParamEdit();
    const pose = ensurePose(poseKey);
    pose[field] = clampScaField(field, value);
    markDirty();
    syncPoseMatrix();
    if (poseKey === state.currentPose) syncInputs();
    syncExportNote();
    requestRender();
}

function resetScaTransform() {
    if (!confirm("重置全局变换，并清除所有姿势独立配置？URL 和别名会保留。")) return;
    beginParamEdit();
    state.sca.offsetX = 1;
    state.sca.offsetY = 1;
    state.sca.scaleX = 100;
    state.sca.scaleY = 100;
    state.sca.scaleLocked = true;
    state.sca.rotation = 0;
    state.sca.opacity = 100;
    state.sca.mirrorH = false;
    state.sca.mirrorV = false;
    state.sca.removeBackground = false;
    state.sca.visible = true;
    state.poseSettings = {};
    syncAll();
    requestRender();
    toast("已重置变换。", "ok");
}

// === Export ===

function currentTextureObject(includePoses) {
    const actions = clonePlain(state.sca.actionSettings || {});
    if (includePoses) {
        for (const [key, pose] of Object.entries(state.poseSettings)) {
            if (!pose || pose.enabled !== true) continue;
            const clean = { enabled: true };
            for (const [lower, upper] of RENDER_FIELDS) {
                if (pose[lower] !== undefined) clean[upper] = pose[lower];
            }
            if (Number.isFinite(Number(pose.LayerPriority))) {
                clean.LayerPriority = clamp(Math.trunc(Number(pose.LayerPriority)), -99, 99);
            }
            actions[key] = clean;
        }
    }
    return normalizeTexture({
        Alias: state.sca.alias,
        TextureURL: state.sca.url,
        Visible: state.sca.visible,
        OffsetX: state.sca.offsetX,
        OffsetY: state.sca.offsetY,
        ScaleX: state.sca.scaleX,
        ScaleY: state.sca.scaleY,
        ScaleLocked: state.sca.scaleLocked,
        Rotation: state.sca.rotation,
        Opacity: state.sca.opacity,
        MirrorH: state.sca.mirrorH,
        MirrorV: state.sca.mirrorV,
        RemoveBackground: state.sca.removeBackground,
        MaskURL: state.sca.maskUrl,
        MaskMode: state.sca.maskMode,
        MaskSources: clonePlain(state.sca.maskSources || []),
        MaskSourceTransforms: clonePlain(state.sca.maskSourceTransforms || {}),
        MaskShape: state.sca.maskShape,
        MaskParts: clonePlain(state.sca.maskParts || []),
        MaskPoints: clonePlain(state.sca.maskPoints || []),
        MaskShapeWidth: state.sca.maskShapeWidth,
        MaskShapeHeight: state.sca.maskShapeHeight,
        MaskFollowTexture: state.sca.maskFollowTexture,
        MaskOffsetX: state.sca.maskOffsetX,
        MaskOffsetY: state.sca.maskOffsetY,
        MaskScaleX: state.sca.maskScaleX,
        MaskScaleY: state.sca.maskScaleY,
        MaskScaleLocked: state.sca.maskScaleLocked,
        MaskRotation: state.sca.maskRotation,
        MaskMirrorH: state.sca.maskMirrorH,
        MaskMirrorV: state.sca.maskMirrorV,
        ActionSettings: actions,
        PlayScriptEvents: clonePlain(state.sca.playScriptEvents || {})
    });
}

function stashCurrentTexture(includePoses) {
    const config = state.imported.config;
    if (!config || !Array.isArray(config.textures)) return;
    const texture = currentTextureObject(includePoses);
    const index = state.sca.layerIndex;
    config.textures = config.textures.slice(0, MAX_TEXTURES);
    while (config.textures.length <= index) config.textures.push(null);
    config.textures[index] = texture;
    if (!config.overridePriority || typeof config.overridePriority !== "object") config.overridePriority = {};
    config.overridePriority[LAYER_NAMES[index]] = state.sca.priority;
}

function buildCurrentConfig() {
    if (state.imported.config) stashCurrentTexture($("export-include-poses").checked);
    const texture = currentTextureObject($("export-include-poses").checked);
    return buildConfig({
        texture,
        layerIndex: state.sca.layerIndex,
        priority: state.sca.priority,
        baseConfig: state.imported.config
    });
}

function generateJson() {
    try {
        const config = buildCurrentConfig();
        $("export-json").value = JSON.stringify(config, null, 2);
        syncExportNote();
        return config;
    } catch (error) {
        toast(`生成 JSON 失败：${error.message || error}`, "error", 6000);
        return null;
    }
}

async function copyText(text, successMessage) {
    try {
        await navigator.clipboard.writeText(text);
        toast(successMessage || "已复制到剪贴板。", "ok");
    } catch {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        textarea.remove();
        toast(ok ? (successMessage || "已复制到剪贴板。") : "剪贴板不可用，请手动复制文本框内容。", ok ? "ok" : "warn");
    }
}

function copyJson() {
    const config = generateJson();
    if (!config) return;
    copyText(JSON.stringify(config, null, 2), "SCA JSON 已复制。");
}

function downloadJson() {
    const config = generateJson();
    if (!config) return;
    const text = JSON.stringify(config, null, 2);
    const name = `sca-${fileBaseName(state.sca.alias || state.source?.name || "texture")}.json`;
    downloadBlob(new Blob([text], { type: "application/json" }), name);
    toast("JSON 已下载。", "ok");
}

function downloadImage(kind) {
    if (!state.source) {
        toast("还没有原图。", "warn");
        return;
    }
    const canvas = state.source.canvas;
    const mime = kind === "webp" ? "image/webp" : "image/png";
    const fallbackMime = "image/png";
    const ext = kind === "webp" ? "webp" : "png";
    const name = `sca-${fileBaseName(state.sca.alias || state.source.name)}.${ext}`;
    canvas.toBlob(blob => {
        if (!blob) {
            toast("导出图片失败。", "error");
            return;
        }
        if (kind === "webp" && blob.type !== "image/webp") {
            canvas.toBlob(fallback => {
                if (fallback) downloadBlob(fallback, name.replace(/\.webp$/, ".png"));
                toast("浏览器不支持 WebP 导出，已改为 PNG。", "warn");
            }, fallbackMime);
            return;
        }
        downloadBlob(blob, name);
        toast("图片已下载；请上传到支持 CORS 的 https 图床。", "ok", 6000);
    }, mime, 0.92);
}

// === Config import ===

function populateImportedLayerSelect() {
    const wrap = $("imported-layer-wrap");
    const select = $("export-config-layer");
    const config = state.imported.config;
    select.replaceChildren();
    if (!config || !Array.isArray(config.textures)) {
        wrap.hidden = true;
        return;
    }
    wrap.hidden = false;
    config.textures.slice(0, MAX_TEXTURES).forEach((texture, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        const label = texture
            ? `${LAYER_NAMES[index]} · ${texture.Alias || texture.TextureURL || "未命名"}`
            : `${LAYER_NAMES[index]} · 空槽位`;
        option.textContent = label.slice(0, 90);
        select.appendChild(option);
    });
    select.value = String(clamp(state.sca.layerIndex, 0, Math.max(0, select.options.length - 1)));
}

function loadImportedTexture(index, { stash = true } = {}) {
    const config = state.imported.config;
    if (!config || !Array.isArray(config.textures)) return;
    if (stash) stashCurrentTexture(true);
    const raw = config.textures[index];
    if (!raw) {
        toast(`${LAYER_NAMES[index]} 是空槽位。`, "warn");
        return;
    }
    const texture = normalizeTexture(raw);
    state.sca.url = texture.TextureURL;
    state.sca.alias = texture.Alias;
    state.sca.visible = texture.Visible;
    state.sca.offsetX = texture.OffsetX;
    state.sca.offsetY = texture.OffsetY;
    state.sca.scaleX = texture.ScaleX;
    state.sca.scaleY = texture.ScaleY;
    state.sca.scaleLocked = texture.ScaleLocked !== false;
    state.sca.rotation = texture.Rotation;
    state.sca.opacity = texture.Opacity;
    state.sca.mirrorH = texture.MirrorH === true;
    state.sca.mirrorV = texture.MirrorV === true;
    state.sca.removeBackground = texture.RemoveBackground === true;
    state.sca.maskUrl = texture.MaskURL || "";
    state.sca.maskMode = texture.MaskMode === "cut" ? "cut" : "keep";
    state.sca.maskSources = clonePlain(texture.MaskSources || []);
    state.sca.maskSourceTransforms = clonePlain(texture.MaskSourceTransforms || {});
    state.sca.maskShape = texture.MaskShape || "";
    state.sca.maskParts = clonePlain(texture.MaskParts || []);
    state.sca.maskPoints = clonePlain(texture.MaskPoints || []);
    state.sca.maskShapeWidth = texture.MaskShapeWidth || 0;
    state.sca.maskShapeHeight = texture.MaskShapeHeight || 0;
    state.sca.maskFollowTexture = texture.MaskFollowTexture !== false;
    state.sca.maskOffsetX = texture.MaskOffsetX ?? 0;
    state.sca.maskOffsetY = texture.MaskOffsetY ?? 0;
    state.sca.maskScaleX = texture.MaskScaleX ?? 100;
    state.sca.maskScaleY = texture.MaskScaleY ?? 100;
    state.sca.maskScaleLocked = texture.MaskScaleLocked !== false;
    state.sca.maskRotation = texture.MaskRotation ?? 0;
    state.sca.maskMirrorH = texture.MaskMirrorH === true;
    state.sca.maskMirrorV = texture.MaskMirrorV === true;
    state.sca.layerIndex = index;
    const priority = config.overridePriority?.[LAYER_NAMES[index]];
    state.sca.priority = Number.isFinite(Number(priority))
        ? clamp(Math.trunc(Number(priority)), -99, 99)
        : DEFAULT_LAYER_PRIORITY;
    const poseEntries = {};
    const extraActions = {};
    for (const [key, entry] of Object.entries(texture.ActionSettings || {})) {
        if (/^[A-Za-z]+(?:\+[A-Za-z]+)*$/.test(key)) poseEntries[key] = entry;
        else extraActions[key] = entry;
    }
    state.poseSettings = clonePlain(poseEntries);
    state.sca.actionSettings = clonePlain(extraActions);
    state.sca.playScriptEvents = clonePlain(texture.PlayScriptEvents || {});
    const enabledPose = Object.keys(state.poseSettings).find(key => state.poseSettings[key]?.enabled);
    state.currentPose = enabledPose || state.currentPose;
    $("export-config-layer").value = String(index);
    populatePoseSelect();
    buildPoseMatrix();
    syncAll();
    requestRender();
    toast(`已载入 ${LAYER_NAMES[index]} 的参数；图片请导入原图或从 URL 载入。`, "ok", 6000);
}

function importConfigText(text, name) {
    let config;
    try {
        config = JSON.parse(text);
    } catch {
        throw new Error("JSON 解析失败");
    }
    if (config?.type !== CONFIG_TYPE) throw new Error("不是 ShuangCustomAssets 配置");
    if (!Array.isArray(config.textures)) throw new Error("缺少 textures 数组");
    if (config.textures.length > MAX_TEXTURES) config.textures = config.textures.slice(0, MAX_TEXTURES);
    if (!config.overridePriority || typeof config.overridePriority !== "object") config.overridePriority = {};
    state.imported.config = config;
    const first = config.textures.findIndex(texture => texture != null);
    populateImportedLayerSelect();
    if (first >= 0) loadImportedTexture(first, { stash: false });
    else toast("配置里没有非空图层。", "warn");
    if (Number(config.version) !== 8) {
        toast(`配置版本 ${config.version ?? "未知"}；导出时会写成 v8。`, "warn", 6000);
    }
}

async function importConfigFile(file) {
    if (!file) return;
    try {
        importConfigText(await file.text(), file.name);
        toast(`已导入配置 ${file.name}`, "ok");
    } catch (error) {
        toast(`配置导入失败：${error.message || error}`, "error", 6000);
    }
}

// === URL preflight ===

function preflightReset() {
    $("preflight-results").replaceChildren();
}

function preflightRow(key, value, status = "") {
    const row = document.createElement("div");
    row.className = `preflight-row ${status}`.trim();
    const k = document.createElement("span");
    k.className = "k";
    k.textContent = key;
    const v = document.createElement("span");
    v.className = "v";
    v.textContent = value;
    row.append(k, v);
    $("preflight-results").appendChild(row);
}

function preflightSummary(text, status) {
    const div = document.createElement("div");
    div.className = `preflight-summary ${status}`.trim();
    div.textContent = text;
    $("preflight-results").appendChild(div);
}

function countGifFrames(buffer) {
    const bytes = new Uint8Array(buffer);
    let count = 0;
    for (let i = 0; i + 2 < bytes.length; i++) {
        if (bytes[i] === 0x21 && bytes[i + 1] === 0xF9 && bytes[i + 2] === 0x04) count++;
    }
    return count;
}

async function runPreflight() {
    const url = $("preflight-url").value.trim();
    state.preflight = null;
    preflightReset();
    if (!url) {
        preflightSummary("请输入图片 URL。", "fail");
        return;
    }
    let parsed;
    try {
        parsed = new URL(url);
    } catch {
        preflightSummary("URL 格式无效。", "fail");
        return;
    }
    const issues = [];
    const warns = [];
    if (parsed.protocol !== "https:") {
        issues.push("协议不是 https");
        preflightRow("协议", parsed.protocol, "fail");
    } else {
        preflightRow("协议", "https", "pass");
    }
    preflightRow("域名", parsed.hostname, "");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    const started = performance.now();
    try {
        const response = await fetch(parsed.href, { mode: "cors", cache: "no-store", signal: controller.signal });
        const elapsed = Math.round(performance.now() - started);
        preflightRow("CORS / Fetch", `成功 · ${elapsed} ms`, "pass");
        if (!response.ok) {
            issues.push(`HTTP ${response.status}`);
            preflightRow("HTTP", String(response.status), "fail");
        } else {
            preflightRow("HTTP", String(response.status), "pass");
        }
        const contentType = (response.headers.get("content-type") || "").toLowerCase();
        const isImage = contentType.startsWith("image/");
        preflightRow("Content-Type", contentType || "（缺失）", isImage ? "pass" : "fail");
        if (!isImage) issues.push("Content-Type 不是 image/*");

        const blob = await response.blob();
        const sizeOk = blob.size <= DOWNLOAD_LIMIT_BYTES;
        preflightRow("大小", `${(blob.size / 1024 / 1024).toFixed(2)} MiB`, sizeOk ? "pass" : "fail");
        if (!sizeOk) issues.push("超过 20 MiB");

        const decoded = await decodeBlob(blob);
        const { width, height } = decoded;
        const sideOk = width <= MAX_SOURCE_SIDE && height <= MAX_SOURCE_SIDE;
        preflightRow("尺寸", `${width} × ${height}`, sideOk ? "pass" : "fail");
        if (!sideOk) issues.push("宽高超过 8192");

        const canvas = drawDecodedToCanvas(decoded);
        if (width * height <= 20000000) {
            const bounds = getAlphaBounds(canvas, ALPHA_THRESHOLD);
            preflightRow("不透明范围", bounds ? `${bounds.x}, ${bounds.y} · ${bounds.width} × ${bounds.height}` : "全透明", bounds ? "pass" : "warn");
            if (!bounds) warns.push("图片全透明");
        } else {
            preflightRow("不透明范围", "图片过大，跳过检测", "warn");
        }

        const bbox = estimateScaledBbox(width, height, readValue("scaleX"), readValue("scaleY"), readValue("rotation"));
        const bboxOk = bbox.area <= MAX_DECODED_AREA;
        preflightRow("SCA 包围盒", `${bbox.bboxWidth} × ${bbox.bboxHeight} · ${bbox.area.toLocaleString()} px`, bboxOk ? "pass" : "fail");
        if (!bboxOk) issues.push("旋转后包围盒超过 16.7M px");

        if (contentType.includes("gif") || /\.gif($|\?)/i.test(parsed.pathname)) {
            const frames = countGifFrames(await blob.arrayBuffer());
            const framesOk = frames <= 300;
            preflightRow("GIF 帧数（估算）", `${frames} 帧`, framesOk ? "pass" : "fail");
            if (!framesOk) issues.push("GIF 超过 300 帧");
        }

        state.preflight = {
            blob,
            url: parsed.href,
            name: parsed.pathname.split("/").pop() || "sca-url-image",
            width,
            height
        };

        if (issues.length) preflightSummary(`不可用：${issues.join("；")}`, "fail");
        else if (warns.length) preflightSummary(`可用，但注意：${warns.join("；")}`, "warn");
        else preflightSummary("预检通过。记得把域名加入 SCA 白名单（或开启不限制模式）。", "pass");
    } catch (error) {
        state.preflight = null;
        preflightRow("CORS / Fetch", error?.name === "AbortError" ? "超时（15 秒）" : `失败：${error.message || error}`, "fail");
        preflightSummary("不可用：浏览器无法 fetch 该图（CORS、网络或超时）。", "fail");
    } finally {
        clearTimeout(timer);
    }
}

async function loadPreflightImage() {
    if (state.preflight?.blob) {
        await loadSourceBlob(state.preflight.blob, state.preflight.name, state.preflight.blob.type);
        writeValue("url", state.preflight.url);
        $("sca-url").value = state.preflight.url;
        $("preflight-url").value = state.preflight.url;
        syncAll();
        toast("已载入预检图片，并填入贴图 URL。", "ok");
    } else {
        const url = $("preflight-url").value.trim();
        if (!url) {
            toast("先输入并检查一个 URL。", "warn");
            return;
        }
        await loadSourceFromUrl(url);
    }
}

// === Events ===

function bindRange(id, outputId, apply) {
    const input = $(id);
    input.addEventListener("input", () => {
        apply(input.value);
        if (outputId) $(outputId).value = input.value;
        requestRender();
    });
}

function bindNumericField(id, key, { global = false } = {}) {
    const input = $(id);
    const apply = () => {
        beginParamEdit();
        if (global) setScaField(key, numericInputValue(input, state.sca[key]));
        else setScaField(key, numericInputValue(input, readValue(key)));
    };
    input.addEventListener("input", apply);
    input.addEventListener("change", () => {
        apply();
        input.value = String(global ? state.sca[key] : readValue(key));
    });
}

function bindEvents() {
    $("btn-import-source").addEventListener("click", () => $("file-source").click());
    $("file-source").addEventListener("change", async event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        await loadSourceFile(file);
    });
    $("btn-import-ref").addEventListener("click", () => {
        state.pendingRefPose = null;
        $("file-ref").click();
    });
    $("file-ref").addEventListener("change", async event => {
        const files = Array.from(event.target.files || []);
        event.target.value = "";
        await loadReferenceFiles(files);
    });
    $("file-ref").addEventListener("cancel", () => { state.pendingRefPose = null; });
    $("pose-ref-bind").addEventListener("click", () => {
        state.pendingRefPose = state.currentPose;
        $("file-ref").click();
    });
    $("pose-ref-clear").addEventListener("click", () => {
        if (!state.refByPose[state.currentPose]) {
            toast("当前姿势没有单独参考图。", "warn");
            return;
        }
        delete state.refByPose[state.currentPose];
        syncAll();
        requestRender();
        toast("已清除当前姿势参考图。", "ok");
    });
    $("btn-import-config").addEventListener("click", () => $("file-config").click());
    $("file-config").addEventListener("change", async event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        await importConfigFile(file);
    });

    $("btn-undo").addEventListener("click", undo);
    $("btn-redo").addEventListener("click", redo);
    $("btn-help").addEventListener("click", () => { $("help-dialog").hidden = false; });
    $("help-close").addEventListener("click", () => { $("help-dialog").hidden = true; });
    $("help-dialog").addEventListener("click", event => {
        if (event.target === $("help-dialog")) $("help-dialog").hidden = true;
    });

    for (const tab of $$(".tab")) {
        tab.addEventListener("click", () => {
            for (const item of $$(".tab")) item.classList.toggle("active", item === tab);
            for (const panel of $$(".tab-panel")) panel.classList.toggle("active", panel.id === `tab-${tab.dataset.tab}`);
            if (tab.dataset.tab === "export") {
                generateJson();
                populateImportedLayerSelect();
            }
        });
    }

    for (const button of $$("#source-tools .tool")) {
        button.addEventListener("click", () => {
            if (!state.source) return;
            setTool(button.dataset.tool);
        });
    }
    bindRange("brush-size", "brush-size-out", value => { state.brush.size = Number(value); });
    bindRange("brush-hardness", "brush-hardness-out", value => { state.brush.hardness = Number(value); });
    bindRange("brush-opacity", "brush-opacity-out", value => { state.brush.opacity = Number(value); });
    bindRange("wand-tolerance", "wand-tolerance-out", value => { state.wand.tolerance = Number(value); });
    bindRange("wand-feather", "wand-feather-out", value => { state.wand.feather = Number(value); });
    $("wand-contiguous").addEventListener("change", event => { state.wand.contiguous = event.target.checked; });
    $("liquify-mode").addEventListener("change", event => { state.liquify.mode = event.target.value; requestRender(); });
    bindRange("liquify-size", "liquify-size-out", value => { state.liquify.size = Number(value); });
    bindRange("liquify-strength", "liquify-strength-out", value => { state.liquify.strength = Number(value); });

    for (const id of ["crop-x", "crop-y", "crop-w", "crop-h"]) {
        $(id).addEventListener("input", updateCropFromInputs);
        $(id).addEventListener("change", () => { updateCropFromInputs(); syncCropInputs(); });
    }
    $("btn-crop-auto").addEventListener("click", autoCropAlpha);
    $("btn-auto-cutout").addEventListener("click", autoBackgroundRemoval);
    $("btn-crop-apply").addEventListener("click", applyCrop);
    $("btn-crop-cancel").addEventListener("click", () => { resetCropToFull(); syncCropInputs(); setTool("hand"); });

    const sourceCanvas = $("source-canvas");
    sourceCanvas.addEventListener("pointerdown", sourcePointerDown);
    sourceCanvas.addEventListener("pointermove", sourcePointerMove);
    sourceCanvas.addEventListener("pointerup", sourcePointerUp);
    sourceCanvas.addEventListener("pointercancel", sourcePointerUp);
    sourceCanvas.addEventListener("pointerleave", sourcePointerLeave);
    sourceCanvas.addEventListener("wheel", sourceWheel, { passive: false });
    sourceCanvas.addEventListener("contextmenu", event => event.preventDefault());

    const previewCanvas = $("preview-canvas");
    previewCanvas.addEventListener("pointerdown", previewPointerDown);
    previewCanvas.addEventListener("pointermove", previewPointerMove);
    previewCanvas.addEventListener("pointerup", previewPointerUp);
    previewCanvas.addEventListener("pointercancel", previewPointerUp);
    previewCanvas.addEventListener("pointerleave", previewPointerLeave);
    previewCanvas.addEventListener("wheel", previewWheel, { passive: false });
    previewCanvas.addEventListener("contextmenu", event => event.preventDefault());

    $("btn-zoom-source-out").addEventListener("click", () => zoomSource(1 / 1.25));
    $("btn-zoom-source-in").addEventListener("click", () => zoomSource(1.25));
    $("btn-fit-source").addEventListener("click", () => { state.sourceView.zoom = 1; state.sourceView.panX = 0; state.sourceView.panY = 0; requestRender(); });
    $("btn-zoom-preview-out").addEventListener("click", () => zoomPreview(1 / 1.25));
    $("btn-zoom-preview-in").addEventListener("click", () => zoomPreview(1.25));
    $("btn-fit-preview").addEventListener("click", () => { state.previewView.zoom = 1; state.previewView.panX = 0; state.previewView.panY = 0; requestRender(); });
    $("btn-reset-view").addEventListener("click", () => {
        state.sourceView.zoom = 1; state.sourceView.panX = 0; state.sourceView.panY = 0;
        state.previewView.zoom = 1; state.previewView.panX = 0; state.previewView.panY = 0;
        requestRender();
    });
    $("btn-reset-sca").addEventListener("click", resetScaTransform);

    for (const [id, key] of [
        ["show-grid", "grid"], ["show-center", "center"], ["show-anchor", "anchor"],
        ["show-rect", "rect"], ["show-bounds", "bounds"], ["show-ref", "ref"]
    ]) {
        $(id).addEventListener("change", event => { state.show[key] = event.target.checked; requestRender(); });
    }
    $("grid-step").addEventListener("input", event => {
        state.gridStep = clamp(parseInt(event.target.value, 10) || 50, 5, 250);
        requestRender();
    });
    bindRange("ref-opacity", "ref-opacity-out", value => { state.refOpacity = Number(value); });
    $("ref-fill").addEventListener("change", event => { state.refFill = event.target.checked; requestRender(); });

    $("sca-url").addEventListener("input", event => {
        const value = event.target.value.trim();
        writeValue("url", value);
        $("preflight-url").value = value;
        state.preflight = null;
        markDirty();
        syncExportNote();
        requestRender();
    });
    $("btn-load-url").addEventListener("click", () => loadSourceFromUrl($("sca-url").value.trim()));
    $("sca-visible").addEventListener("change", event => {
        beginParamEdit();
        writeValue("visible", event.target.checked);
        syncAll();
        requestRender();
    });
    $("sca-alias").addEventListener("input", event => {
        state.sca.alias = event.target.value.slice(0, 200);
        markDirty();
        syncExportNote();
    });
    bindNumericField("sca-offset-x", "offsetX");
    bindNumericField("sca-offset-y", "offsetY");
    bindNumericField("sca-scale-x", "scaleX");
    bindNumericField("sca-scale-y", "scaleY");
    $("sca-scale-lock").addEventListener("change", event => {
        beginParamEdit();
        writeValue("scaleLocked", event.target.checked);
        if (event.target.checked) {
            const value = readValue("scaleX");
            const pose = currentPoseEntry();
            if (pose?.enabled) pose.scaleY = value;
            else state.sca.scaleY = value;
        }
        syncAll();
        requestRender();
    });
    $("sca-rotation").addEventListener("input", () => {
        beginParamEdit();
        setScaField("rotation", numericInputValue($("sca-rotation"), readValue("rotation")));
    });
    $("sca-rotation").addEventListener("change", () => {
        setScaField("rotation", numericInputValue($("sca-rotation"), readValue("rotation")));
        $("sca-rotation").value = String(readValue("rotation"));
    });
    $("sca-opacity").addEventListener("input", () => {
        beginParamEdit();
        setScaField("opacity", numericInputValue($("sca-opacity"), readValue("opacity")));
    });
    $("sca-opacity").addEventListener("change", () => {
        setScaField("opacity", numericInputValue($("sca-opacity"), readValue("opacity")));
        $("sca-opacity").value = String(readValue("opacity"));
    });
    for (const [id, key] of [["sca-mirror-h", "mirrorH"], ["sca-mirror-v", "mirrorV"], ["sca-remove-background", "removeBackground"]]) {
        $(id).addEventListener("change", event => {
            beginParamEdit();
            writeValue(key, event.target.checked);
            syncAll();
            requestRender();
        });
    }
    $("sca-layer").addEventListener("change", event => {
        state.sca.layerIndex = clamp(parseInt(event.target.value, 10) || 0, 0, MAX_TEXTURES - 1);
        markDirty();
        syncAll();
        requestRender();
    });
    $("sca-priority").addEventListener("input", () => {
        beginParamEdit();
        setScaField("priority", numericInputValue($("sca-priority"), state.sca.priority));
    });
    $("sca-priority").addEventListener("change", () => {
        setScaField("priority", numericInputValue($("sca-priority"), state.sca.priority));
        $("sca-priority").value = String(state.sca.priority);
    });
    $("sca-anchor-x").addEventListener("input", () => {
        beginParamEdit();
        setScaField("anchorX", numericInputValue($("sca-anchor-x"), state.sca.anchorX));
    });
    $("sca-anchor-y").addEventListener("input", () => {
        beginParamEdit();
        setScaField("anchorY", numericInputValue($("sca-anchor-y"), state.sca.anchorY));
    });

    $("pose-select").addEventListener("change", event => setCurrentPose(event.target.value));
    $("pose-enable").addEventListener("change", event => setPoseEnabled(event.target.checked));
    $("pose-copy-global").addEventListener("click", copyGlobalToPose);
    $("pose-use-global").addEventListener("click", clearCurrentPose);
    $("btn-clear-poses").addEventListener("click", clearAllPoses);
    $("pose-matrix-body").addEventListener("input", handlePoseMatrixInput);
    $("pose-matrix-body").addEventListener("change", handlePoseMatrixInput);
    $("pose-matrix-body").addEventListener("focusout", () => setTimeout(syncPoseMatrix, 0));

    $("btn-gen-json").addEventListener("click", generateJson);
    $("btn-copy-json").addEventListener("click", copyJson);
    $("btn-download-json").addEventListener("click", downloadJson);
    $("btn-download-png").addEventListener("click", () => downloadImage("png"));
    $("btn-download-webp").addEventListener("click", () => downloadImage("webp"));
    $("export-config-layer").addEventListener("change", event => {
        const index = parseInt(event.target.value, 10);
        if (!Number.isFinite(index)) return;
        try {
            loadImportedTexture(index);
        } catch (error) {
            toast(`图层载入失败：${error.message || error}`, "error", 6000);
        }
        if (state.sca.layerIndex !== index) event.target.value = String(state.sca.layerIndex);
    });

    $("btn-preflight").addEventListener("click", runPreflight);
    $("btn-preflight-load").addEventListener("click", loadPreflightImage);
    $("preflight-url").addEventListener("input", event => {
        state.preflight = null;
        $("sca-url").value = event.target.value;
        writeValue("url", event.target.value.trim());
        markDirty();
        syncExportNote();
    });

    $("source-wrap").addEventListener("dragover", event => {
        event.preventDefault();
        $("source-wrap").classList.add("drag-over");
    });
    $("source-wrap").addEventListener("dragleave", () => $("source-wrap").classList.remove("drag-over"));
    $("source-wrap").addEventListener("drop", async event => {
        event.preventDefault();
        $("source-wrap").classList.remove("drag-over");
        const file = event.dataTransfer?.files?.[0];
        if (!file) return;
        if (file.type === "application/json" || /\.json$/i.test(file.name)) await importConfigFile(file);
        else await loadSourceFile(file);
    });
    $("preview-wrap").addEventListener("dragover", event => {
        event.preventDefault();
        $("preview-wrap").classList.add("drag-over");
    });
    $("preview-wrap").addEventListener("dragleave", () => $("preview-wrap").classList.remove("drag-over"));
    $("preview-wrap").addEventListener("drop", async event => {
        event.preventDefault();
        $("preview-wrap").classList.remove("drag-over");
        const file = event.dataTransfer?.files?.[0];
        if (file) await loadReferenceFile(file);
    });

    document.addEventListener("paste", async event => {
        if (isEditable(event.target)) return;
        const items = event.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
            if (item.type.startsWith("image/")) {
                const file = item.getAsFile();
                if (file) {
                    event.preventDefault();
                    await loadSourceFile(file);
                    return;
                }
            }
        }
        const text = event.clipboardData?.getData("text");
        if (text && text.trim().startsWith("{")) {
            try {
                importConfigText(text, "clipboard.json");
                toast("已从剪贴板导入配置。", "ok");
            } catch (error) {
                toast(`配置导入失败：${error.message || error}`, "error");
            }
        }
    });

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", event => {
        if (event.code === "Space") state.spaceDown = false;
    });
    window.addEventListener("blur", () => {
        state.spaceDown = false;
        if (!state.drag) return;
        state.drag = null;
        state.snapLines = null;
        if (state.source) {
            refreshAlphaBounds();
            syncAll();
        }
        requestRender();
    });
}

function zoomSource(factor) {
    state.sourceView.zoom = clamp(state.sourceView.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    requestRender();
}

function zoomPreview(factor) {
    state.previewView.zoom = clamp(state.previewView.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    requestRender();
}

function handleKeyDown(event) {
    if (event.key === "Escape") {
        if (!$("help-dialog").hidden) {
            $("help-dialog").hidden = true;
            return;
        }
        if (state.drag) {
            state.drag = null;
            state.snapLines = null;
            requestRender();
            return;
        }
        if (state.tool === "crop") {
            setTool("hand");
            return;
        }
    }
    if (!$("help-dialog").hidden) return;
    if (isEditable(event.target)) return;

    const command = event.ctrlKey || event.metaKey;
    if (command && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
    }
    if (command && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
        return;
    }
    if (command) return;

    if (event.code === "Space") {
        if (event.target.closest?.("button, a, [role='button']")) return;
        state.spaceDown = true;
        event.preventDefault();
        return;
    }
    if (!state.source) return;

    if (event.key === "f") {
        state.sourceView.zoom = 1; state.sourceView.panX = 0; state.sourceView.panY = 0;
        state.previewView.zoom = 1; state.previewView.panX = 0; state.previewView.panY = 0;
        requestRender();
        return;
    }
    if (event.key === "g") {
        state.show.grid = !state.show.grid;
        $("show-grid").checked = state.show.grid;
        requestRender();
        return;
    }
    if (event.key === "h" || event.key === "v") {
        beginParamEdit();
        const key = event.key === "h" ? "mirrorH" : "mirrorV";
        writeValue(key, !readValue(key));
        syncAll();
        requestRender();
        return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        beginParamEdit();
        let x = readValue("offsetX");
        let y = readValue("offsetY");
        if (event.key === "ArrowLeft") x -= step;
        if (event.key === "ArrowRight") x += step;
        if (event.key === "ArrowUp") y -= step;
        if (event.key === "ArrowDown") y += step;
        writeTransformField("offsetX", clamp(x, -10000, 10000));
        writeTransformField("offsetY", clamp(y, -10000, 10000));
        syncTransformInputs();
        syncExportNote();
        requestRender();
        return;
    }
    if (event.code === "BracketLeft" || event.code === "BracketRight") {
        event.preventDefault();
        beginParamEdit();
        const step = event.shiftKey ? 15 : 1;
        const delta = event.code === "BracketLeft" ? -step : step;
        writeTransformField("rotation", clamp(readValue("rotation") + delta, -360, 360));
        syncTransformInputs();
        syncExportNote();
        requestRender();
        return;
    }
    if (event.code === "Minus" || event.code === "Equal") {
        event.preventDefault();
        beginParamEdit();
        const step = event.shiftKey ? 10 : 1;
        const delta = event.code === "Minus" ? -step : step;
        const value = clamp(readValue("scaleX") + delta, 0, 2000);
        if (readValue("scaleLocked") !== false) {
            writeTransformField("scaleX", value);
            writeTransformField("scaleY", value);
        } else {
            writeTransformField("scaleX", value);
        }
        syncTransformInputs();
        syncExportNote();
        requestRender();
    }
}

init();

// === APPEND ===
