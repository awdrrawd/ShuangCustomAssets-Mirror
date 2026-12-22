/**
 * 蒙版编辑辅助：捕获当前图层渲染几何、把旧「跟随贴图」蒙版无损切换成独立变换、
 * 初始化身体部位/自定义形状预设，供面板、覆盖层与输入框共用。
 */

import { state } from "./state.js";
import { getMaskImage } from "./textureReadiness.js";
import { getLiveTextureItem } from "./textureFocus.js";
import {
    computeMaskComposite, computeIndependentMaskFields, getBodyShapeInitialFields,
    normalizeMaskShape, normalizeMaskShapeSize, normalizeMaskParts, normalizeMaskPoints,
    normalizeMaskSources, normalizeMaskSourceTransform,
    resolveMaskSources, resolveMaskParts, legacyMaskShapeForSources,
    defaultMaskSourceTransform,
    MASK_GAME_VIEWPORT, MASK_SHAPE_BODY_PARTS, MASK_SHAPE_CUSTOM, MASK_BODY_SHAPES,
    MASK_SOURCE_IMAGE, MASK_SOURCE_CUSTOM, MASK_SOURCE_BODY,
} from "@lib/textureMask.mjs";

let activeMaskDraw = null;

const LEGACY_TRANSFORM_FIELDS = [
    "MaskOffsetX", "MaskOffsetY", "MaskScaleX", "MaskScaleY",
    "MaskScaleLocked", "MaskRotation", "MaskMirrorH", "MaskMirrorV",
];

function readLegacyMaskTransform(target) {
    if (!target) return defaultMaskSourceTransform();
    const raw = {};
    for (const field of LEGACY_TRANSFORM_FIELDS) raw[field] = target[field];
    return normalizeMaskSourceTransform(raw);
}

function copyMaskTransformToLegacy(target, transform) {
    if (!target || !transform) return;
    const normalized = normalizeMaskSourceTransform(transform);
    for (const field of LEGACY_TRANSFORM_FIELDS) target[field] = normalized[field];
}

function ensureMaskTransformMap(target) {
    if (!target.MaskSourceTransforms || typeof target.MaskSourceTransforms !== "object"
        || Array.isArray(target.MaskSourceTransforms)) {
        target.MaskSourceTransforms = {};
    }
    return target.MaskSourceTransforms;
}

/** 把当前旧单一变换快照进指定来源条目（只补缺失项，不覆盖已有独立变换）。 */
function materializeMaskSourceTransforms(target, sources) {
    if (!target) return {};
    const map = ensureMaskTransformMap(target);
    const legacy = readLegacyMaskTransform(target);
    for (const source of normalizeMaskSources(sources)) {
        const existing = map[source];
        if (existing && typeof existing === "object" && !Array.isArray(existing)) continue;
        map[source] = { ...legacy };
    }
    return map;
}

/** 当前调整的蒙版来源：优先保留上次选择，否则用第一个启用来源。 */
export function getSelectedMaskSource(target) {
    const sources = resolveMaskSources(target);
    if (!sources.length) {
        state.maskEditSource = null;
        return "";
    }
    if (state.maskEditSource && sources.includes(state.maskEditSource)) return state.maskEditSource;
    state.maskEditSource = sources[0];
    return state.maskEditSource;
}

/** 在已启用的来源间切换下方变换控件目标。 */
export function selectNextMaskSource(target) {
    const sources = resolveMaskSources(target);
    if (!sources.length) return "";
    const current = getSelectedMaskSource(target);
    const index = Math.max(0, sources.indexOf(current));
    state.maskEditSource = sources[(index + 1) % sources.length];
    return state.maskEditSource;
}

/** 读取指定来源当前的变换字段（优先独立表，否则旧单来源字段）。 */
export function getMaskTransformFields(target, source = getSelectedMaskSource(target)) {
    const map = target?.MaskSourceTransforms;
    const entry = map && typeof map === "object" && !Array.isArray(map) && source ? map[source] : null;
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
        return entry;
    }
    return readLegacyMaskTransform(target);
}

/** 给多来源提供一个新来源的默认独立变换条目；已有条目（例如重新启用）保留。 */
export function ensureMaskSourceTransformEntry(target, source, defaults = defaultMaskSourceTransform()) {
    if (!target || !source) return;
    const sources = resolveMaskSources(target);
    const map = ensureMaskTransformMap(target);
    if (sources.length <= 1) return;
    if (map[source] && typeof map[source] === "object" && !Array.isArray(map[source])) return;
    map[source] = normalizeMaskSourceTransform(defaults);
}

/** 自定义蒙版默认矩形的位置变换（相对贴图锚点下移 125px，与旧行为一致）。 */
export function getDefaultCustomMaskTransform() {
    const left = MASK_GAME_VIEWPORT.anchorX;
    const top = MASK_GAME_VIEWPORT.anchorY + 125;
    return {
        ...defaultMaskSourceTransform(),
        MaskOffsetX: left - MASK_GAME_VIEWPORT.anchorX,
        MaskOffsetY: top - MASK_GAME_VIEWPORT.anchorY,
    };
}

/** 写入指定来源的变换（只改这一来源；单来源时同步旧字段保持兼容）。 */
export function setMaskSourceTransform(target, source, changes = {}) {
    if (!target || !source) return;
    const sources = resolveMaskSources(target);
    if (sources.length > 1) {
        materializeMaskSourceTransforms(target, sources.filter(item => item !== source));
    }
    const current = normalizeMaskSourceTransform(getMaskTransformFields(target, source));
    const next = normalizeMaskSourceTransform({ ...current, ...changes });
    const map = target.MaskSourceTransforms;
    const hasEntry = map && typeof map === "object" && !Array.isArray(map)
        && map[source] && typeof map[source] === "object" && !Array.isArray(map[source]);
    if (sources.length > 1 || hasEntry) {
        ensureMaskTransformMap(target)[source] = next;
        if (sources.length <= 1) copyMaskTransformToLegacy(target, next);
    } else {
        copyMaskTransformToLegacy(target, next);
    }
    state._fieldsDirty = true;
}

function isMaskGeometryTarget(C, item, layer) {
    if (!state.maskEditing || state.actionSwitchMode === "select" || state.currentEditTexture !== layer) return false;
    if (typeof CharacterGetCurrent === "function" && C !== CharacterGetCurrent()) return false;
    const live = getLiveTextureItem();
    return !(live && item && live !== item);
}

/** 记录当前编辑图层最近一次正常绘制的几何（覆盖层拿 anchorX/Y 和贴图宽高）。 */
export function captureMaskGeometry(C, item, layer, geometry) {
    if (!geometry || !isMaskGeometryTarget(C, item, layer)) return;
    state.maskTextureGeometry = {
        ...geometry, item, layer, time: Date.now(), drawOffsetX: 0, drawOffsetY: 0
    };
}

/**
 * 在绘制当前编辑图层的 tempCanvas 时标记范围；GL 扩展画布（如 ECHO 的 atlas 偏移）
 * 或 Layering 的 TranslationX/Y 会在真正绘制时额外平移，覆盖层需要补同一偏移。
 */
export function withMaskDrawCapture(C, item, layer, canvas, drawX, drawY, draw) {
    const previous = activeMaskDraw;
    activeMaskDraw = isMaskGeometryTarget(C, item, layer)
        ? { canvas, drawX: Number(drawX) || 0, drawY: Number(drawY) || 0, item, layer, applied: false }
        : null;
    try {
        return draw();
    } finally {
        activeMaskDraw = previous;
    }
}

/** 把本次图层绘制的实际偏移写回蒙版几何（优先 GL atlas 偏移，其次 2D DrawCanvas 坐标）。 */
export function applyMaskDrawOffset(actualX, actualY, canvasOffset = 0, canvas = null) {
    const active = activeMaskDraw;
    if (!active || active.applied) return false;
    if (canvas && active.canvas && canvas !== active.canvas) return false;
    const dx = (Number(actualX) || 0) - active.drawX + (Number(canvasOffset) || 0);
    const dy = (Number(actualY) || 0) - active.drawY;
    active.applied = true;
    if (!dx && !dy) return false;
    const stored = state.maskTextureGeometry;
    if (!stored || stored.item !== active.item || stored.layer !== active.layer) return false;
    stored.anchorX += dx;
    stored.anchorY += dy;
    stored.centerX += dx;
    stored.centerY += dy;
    stored.drawOffsetX = (Number(stored.drawOffsetX) || 0) + dx;
    stored.drawOffsetY = (Number(stored.drawOffsetY) || 0) + dy;
    return true;
}

export function clearMaskGeometry() {
    state.maskTextureGeometry = null;
}

/** 当前蒙版的源画布宽高（自定义形状用固定字段，其他用已加载图片尺寸）。 */
export function getMaskSourceSize(target, maskInfo) {
    const shape = normalizeMaskShape(target?.MaskShape);
    if (shape === MASK_SHAPE_CUSTOM) {
        const points = normalizeMaskPoints(target?.MaskPoints);
        return normalizeMaskShapeSize(target?.MaskShapeWidth, target?.MaskShapeHeight, points);
    }
    if (maskInfo && maskInfo.width > 0 && maskInfo.height > 0) {
        return { width: maskInfo.width, height: maskInfo.height };
    }
    return { width: 0, height: 0 };
}

/** 根据 MaskShape 推断旧接口单来源 kind（兼容未带 sources 的旧调用/测试）。 */
function inferSourceKind(target, maskInfo) {
    if (maskInfo?.kind) return maskInfo.kind;
    const shape = normalizeMaskShape(target?.MaskShape);
    if (shape === MASK_SHAPE_CUSTOM) return MASK_SOURCE_CUSTOM;
    if (shape === MASK_SHAPE_BODY_PARTS || MASK_BODY_SHAPES.includes(shape)) return MASK_SOURCE_BODY;
    return MASK_SOURCE_IMAGE;
}

/** 计算当前蒙版（单一或叠加来源）的统一布局；缺少几何/源尺寸时返回 null。 */
export function computeClientMaskLayout(target, maskInfo) {
    const geometry = state.maskTextureGeometry;
    if (!target || !geometry || !maskInfo) return null;
    if (maskInfo.state && maskInfo.state !== "ready") return null;
    let sources = Array.isArray(maskInfo.sources) && maskInfo.sources.length ? maskInfo.sources : null;
    if (!sources) {
        if (maskInfo.state && maskInfo.state !== "ready") return null;
        const shape = normalizeMaskShape(target?.MaskShape);
        const size = getMaskSourceSize(target, maskInfo);
        if (!(size.width > 0 && size.height > 0)) return null;
        // 身体部位预设以游戏原图坐标为基准；GL atlas / Layering 平移发生在图层绘制阶段，
        // 实际渲染会随 tempCanvas 一起偏移，覆盖层也要对 placement 叠加同一偏移。
        const rawPlacement = maskInfo.placement || null;
        sources = [{
            kind: inferSourceKind(target, maskInfo),
            image: maskInfo.image,
            width: size.width,
            height: size.height,
            points: normalizeMaskPoints(target?.MaskPoints),
            placement: rawPlacement,
        }];
    }
    const composite = computeMaskComposite(target, geometry, sources, {
        drawOffsetX: Number(geometry.drawOffsetX) || 0,
        drawOffsetY: Number(geometry.drawOffsetY) || 0,
    });
    const selectedSource = getSelectedMaskSource(target);
    const selectedItem = composite.items?.find(item => item.source?.kind === selectedSource)
        || composite.items?.[0] || null;
    if (!composite.layout || !selectedItem?.layout) return null;
    return {
        ...composite,
        geometry,
        selectedSource: selectedItem.source?.kind || selectedSource,
        selectedItem,
        layout: selectedItem.layout,
        sourceWidth: selectedItem.width,
        sourceHeight: selectedItem.height,
    };
}

/**
 * 把「跟随贴图」的 URL 蒙版切换成独立变换，数值按当前贴图几何反推，画面保持不变。
 * 蒙版图片尚未就绪时返回 false，调用方保持原状态稍后重试。
 */
export function ensureMaskIndependent(target) {
    if (!target) return false;
    if (target.MaskFollowTexture === false) return true;
    const active = resolveMaskSources(target);
    if (!active.includes(MASK_SOURCE_IMAGE)) return true;
    if (!target.MaskURL) {
        target.MaskFollowTexture = false;
        state._fieldsDirty = true;
        return true;
    }
    const geometry = state.maskTextureGeometry;
    if (!geometry) return false;
    const character = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const maskInfo = getMaskImage(target, undefined, character);
    const imageSource = Array.isArray(maskInfo?.sources)
        ? maskInfo.sources.find(source => source.kind === MASK_SOURCE_IMAGE)
        : (maskInfo?.state === "ready" ? maskInfo : null);
    if (!imageSource || imageSource.state !== "ready" || !imageSource.width || !imageSource.height) return false;
    const textureOffsetX = geometry.centerX - geometry.anchorX - geometry.width / 2;
    const textureOffsetY = geometry.centerY - geometry.anchorY - geometry.height / 2;
    const params = geometry.params || {};
    const independent = computeIndependentMaskFields({
        textureWidth: geometry.width,
        textureHeight: geometry.height,
        textureOffsetX,
        textureOffsetY,
        textureRotation: geometry.rotation,
        textureMirrorH: geometry.mirrorH === true || params.MirrorH === true,
        textureMirrorV: geometry.mirrorV === true || params.MirrorV === true,
        maskWidth: imageSource.width,
        maskHeight: imageSource.height,
    });
    target.MaskFollowTexture = false;
    setMaskSourceTransform(target, MASK_SOURCE_IMAGE, independent);
    state._fieldsDirty = true;
    return true;
}

/** 调整某来源变换前，必要时把旧「跟随贴图」图片蒙版无损转成独立变换。 */
export function prepareMaskTransformEdit(target) {
    if (!target) return false;
    if (target.MaskFollowTexture === false) return true;
    if (!resolveMaskSources(target).includes(MASK_SOURCE_IMAGE)) return true;
    return ensureMaskIndependent(target);
}

/** 更新已启用的蒙版来源列表，并同步兼容旧客户端的单选 MaskShape 字段。 */
export function setMaskSources(target, sources) {
    if (!target) return [];
    const previousSources = resolveMaskSources(target);
    const normalized = normalizeMaskSources(sources);
    if (normalized.length > 1) {
        materializeMaskSourceTransforms(target,
            previousSources.filter(source => normalized.includes(source)));
    }
    if (normalized.includes(MASK_SOURCE_BODY) && normalizeMaskParts(target.MaskParts).length === 0) {
        // 旧数据只写了单选 MaskShape（如 thigh/bodyLower），启用叠加来源前先把部位列表落地
        const legacyParts = resolveMaskParts(target);
        if (legacyParts.length) target.MaskParts = legacyParts;
    }
    target.MaskSources = normalized;
    target.MaskShape = legacyMaskShapeForSources(normalized, target.MaskParts);
    if (normalized.length === 1) {
        const entry = target.MaskSourceTransforms?.[normalized[0]];
        if (entry && typeof entry === "object" && !Array.isArray(entry)) {
            copyMaskTransformToLegacy(target, entry);
            target.MaskFollowTexture = false;
        } else if (!previousSources.length) {
            copyMaskTransformToLegacy(target, defaultMaskSourceTransform());
            if (normalized[0] === MASK_SOURCE_IMAGE) target.MaskFollowTexture = true;
        }
    } else if (!normalized.length) {
        target.MaskSourceTransforms = {};
        state.maskEditSource = null;
    }
    state._fieldsDirty = true;
    return normalized;
}

/**
 * 应用多选身体部位预设的初始变换：100% 缩放、0 偏移，位置直接由游戏各部位原图坐标决定。
 * 单个旧预设仍写入旧 shape 字段以保持配置兼容；多选或新部位写入 bodyParts + MaskParts。
 */
export function applyMaskPartsPreset(target, parts, options = {}) {
    if (!target) return;
    const normalizedParts = normalizeMaskParts(parts);
    const active = resolveMaskSources(target);
    const next = options.activate === false ? active : [...active, MASK_SOURCE_BODY];
    target.MaskParts = normalizedParts;
    if (!normalizedParts.length && next.includes(MASK_SOURCE_BODY)) {
        // 主动清空部位时不要被旧单选 MaskShape（如 thigh）回填
        target.MaskShape = MASK_SHAPE_BODY_PARTS;
    }
    setMaskSources(target, next);
    if (options.resetTransform !== false) {
        target.MaskFollowTexture = false;
        const initial = getBodyShapeInitialFields(target.MaskShape);
        setMaskSourceTransform(target, MASK_SOURCE_BODY, initial);
    } else {
        ensureMaskSourceTransformEntry(target, MASK_SOURCE_BODY, getBodyShapeInitialFields(target.MaskShape));
    }
    state._fieldsDirty = true;
}

/** 自定义形状默认矩形：居中、可在覆盖层拖动顶点。 */
export function initializeDefaultCustomMask(target, options = {}) {
    if (!target) return;
    const width = 250;
    const height = 300;
    const left = MASK_GAME_VIEWPORT.anchorX;
    const top = MASK_GAME_VIEWPORT.anchorY + 125;
    target.MaskPoints = [[0, 0], [width, 0], [width, height], [0, height]];
    target.MaskShapeWidth = width;
    target.MaskShapeHeight = height;
    const active = resolveMaskSources(target);
    const next = options.activate === false ? active : [...active, MASK_SOURCE_CUSTOM];
    setMaskSources(target, next);
    if (options.resetTransform !== false) {
        target.MaskFollowTexture = false;
        setMaskSourceTransform(target, MASK_SOURCE_CUSTOM, getDefaultCustomMaskTransform());
    } else {
        ensureMaskSourceTransformEntry(target, MASK_SOURCE_CUSTOM, getDefaultCustomMaskTransform());
    }
    state._fieldsDirty = true;
}

/** 清空蒙版源和独立变换（保留在「清除蒙版」之后下一次选择时是干净状态）。 */
export function clearMaskConfig(target) {
    if (!target) return;
    target.MaskURL = "";
    target.MaskSources = [];
    target.MaskSourceTransforms = {};
    state.maskEditSource = null;
    target.MaskShape = "";
    target.MaskParts = [];
    target.MaskPoints = [];
    target.MaskShapeWidth = 0;
    target.MaskShapeHeight = 0;
    target.MaskFollowTexture = true;
    target.MaskOffsetX = 0;
    target.MaskOffsetY = 0;
    target.MaskScaleX = 100;
    target.MaskScaleY = 100;
    target.MaskScaleLocked = true;
    target.MaskRotation = 0;
    target.MaskMirrorH = false;
    target.MaskMirrorV = false;
    state._fieldsDirty = true;
}
