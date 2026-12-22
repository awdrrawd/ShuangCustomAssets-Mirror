/**
 * 贴图蒙版（Texture Mask）纯逻辑：模式/形状归一化、合成方式、URL 计划、尺寸限制、
 * 蒙版布局与游戏身体轮廓分段。不依赖 DOM/BC 全局，供渲染、状态判断、编辑页、
 * 覆盖层和刷新悬浮球共用，也便于 Node 单测。
 */

export const MAX_MASK_SIDE = 8192;
export const MAX_MASK_PIXELS = 16777216;
export const MAX_MASK_POINTS = 256;
export const MAX_MASK_SHAPE_DIM = 8192;

export const MASK_MODE_KEEP = "keep";
export const MASK_MODE_CUT = "cut";

/** 蒙版来源：图片 URL / 自定义多边形 / 身体部位（可多选合并）/ 旧单部位字段 */
export const MASK_SHAPE_IMAGE = "";
export const MASK_SHAPE_CUSTOM = "custom";
export const MASK_SHAPE_BODY_PARTS = "bodyParts";
export const MASK_SHAPE_BODY_UPPER = "bodyUpper";
export const MASK_SHAPE_BODY_LOWER = "bodyLower";
export const MASK_SHAPE_THIGH = "thigh";
export const MASK_SHAPE_CALF = "calf";
/** 旧版单部位 shape 字段；继续兼容读取与单独使用，但新多选界面统一写入 bodyParts + MaskParts */
export const MASK_BODY_SHAPES = Object.freeze([
    MASK_SHAPE_BODY_UPPER, MASK_SHAPE_BODY_LOWER, MASK_SHAPE_THIGH, MASK_SHAPE_CALF,
]);
export const MASK_PART_HEAD = "head";
export const MASK_PART_ARMS_LEFT = "armsLeft";
export const MASK_PART_ARMS_RIGHT = "armsRight";
export const MASK_PART_HANDS_LEFT = "handsLeft";
export const MASK_PART_HANDS_RIGHT = "handsRight";
export const MASK_PART_FEET = "feet";
export const MASK_PART_THIGH_LEFT = "thighLeft";
export const MASK_PART_THIGH_RIGHT = "thighRight";
export const MASK_PART_CALF_LEFT = "calfLeft";
export const MASK_PART_CALF_RIGHT = "calfRight";
export const MASK_PART_FEET_LEFT = "feetLeft";
export const MASK_PART_FEET_RIGHT = "feetRight";
/** 可多选身体部位全集（顺序即序列化/显示顺序） */
export const MASK_BODY_PART_KEYS = Object.freeze([
    MASK_PART_HEAD, MASK_SHAPE_BODY_UPPER, MASK_SHAPE_BODY_LOWER, MASK_SHAPE_THIGH, MASK_SHAPE_CALF,
    MASK_PART_ARMS_LEFT, MASK_PART_ARMS_RIGHT, MASK_PART_HANDS_LEFT, MASK_PART_HANDS_RIGHT, MASK_PART_FEET,
    MASK_PART_THIGH_LEFT, MASK_PART_THIGH_RIGHT, MASK_PART_CALF_LEFT, MASK_PART_CALF_RIGHT,
    MASK_PART_FEET_LEFT, MASK_PART_FEET_RIGHT,
]);
export const MASK_SHAPES = Object.freeze([
    MASK_SHAPE_IMAGE, MASK_SHAPE_CUSTOM, MASK_SHAPE_BODY_PARTS, ...MASK_BODY_SHAPES,
]);

/** 游戏身体图片按 500x1000 角色画布绘制；SCA 资产锚点 (125, 225)。 */
export const MASK_GAME_VIEWPORT = Object.freeze({
    width: 500, height: 1000, anchorX: 125, anchorY: 225,
    bodyUpperTop: 0, bodyLowerTop: 462,
});

function finiteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

function clampNumber(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

/** 蒙版模式只接受 keep / cut，其他值一律回退 keep。 */
export function normalizeMaskMode(mode) {
    return mode === MASK_MODE_CUT ? MASK_MODE_CUT : MASK_MODE_KEEP;
}

export function normalizeMaskShape(shape) {
    const value = typeof shape === "string" ? shape.trim() : "";
    return MASK_SHAPES.includes(value) ? value : MASK_SHAPE_IMAGE;
}

/** 多选身体部位：去重、过滤未知键，按固定顺序输出；空数组表示未选择任何部位。 */
export function normalizeMaskParts(raw) {
    if (!Array.isArray(raw)) return [];
    const selected = new Set();
    for (const value of raw) {
        if (typeof value !== "string") continue;
        const key = value.trim();
        if (MASK_BODY_PART_KEYS.includes(key)) selected.add(key);
    }
    return MASK_BODY_PART_KEYS.filter(key => selected.has(key));
}

export function isBodyMaskShape(shape) {
    const normalized = normalizeMaskShape(shape);
    return normalized === MASK_SHAPE_BODY_PARTS || MASK_BODY_SHAPES.includes(normalized);
}

/** 解析当前渲染参数选中的身体部位；旧单部位 shape 当作单元素数组兼容。 */
export function resolveMaskParts(params) {
    const shape = normalizeMaskShape(params?.MaskShape);
    if (shape === MASK_SHAPE_BODY_PARTS) return normalizeMaskParts(params?.MaskParts);
    if (MASK_BODY_SHAPES.includes(shape)) return [shape];
    return [];
}

/** 自定义蒙版顶点：单多边形，坐标位于自定义源画布内（左上角为原点）。 */
export function normalizeMaskPoints(raw) {
    if (!Array.isArray(raw)) return [];
    const points = [];
    for (const point of raw.slice(0, MAX_MASK_POINTS)) {
        if (!Array.isArray(point) || point.length < 2) continue;
        const x = Number(point[0]);
        const y = Number(point[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        points.push([
            Math.round(clampNumber(x, 0, MAX_MASK_SHAPE_DIM)),
            Math.round(clampNumber(y, 0, MAX_MASK_SHAPE_DIM)),
        ]);
    }
    return points;
}

export function normalizeMaskShapeSize(width, height, points = []) {
    let w = finiteNumber(width, 0);
    let h = finiteNumber(height, 0);
    if (w <= 0 || h <= 0) {
        for (const [x, y] of points) {
            if (x > w) w = x;
            if (y > h) h = y;
        }
    }
    return {
        width: clampNumber(Math.round(w), 1, MAX_MASK_SHAPE_DIM),
        height: clampNumber(Math.round(h), 1, MAX_MASK_SHAPE_DIM),
    };
}

export function isCustomShapeReady(params) {
    if (normalizeMaskShape(params?.MaskShape) !== MASK_SHAPE_CUSTOM) return false;
    return normalizeMaskPoints(params?.MaskPoints).length >= 3;
}

export function isMaskShapeIndependent(params) {
    return normalizeMaskShape(params?.MaskShape) !== MASK_SHAPE_IMAGE
        || params?.MaskFollowTexture === false;
}

/** 单个身体部位对应需要读取的游戏 AssetGroup 名。 */
export function getBodyPartGroupName(part) {
    switch (part) {
        case MASK_PART_HEAD: return "Head";
        case MASK_SHAPE_BODY_UPPER: return "BodyUpper";
        case MASK_PART_ARMS_LEFT: return "ArmsLeft";
        case MASK_PART_ARMS_RIGHT: return "ArmsRight";
        case MASK_PART_HANDS_LEFT: return "HandsLeft";
        case MASK_PART_HANDS_RIGHT: return "HandsRight";
        case MASK_SHAPE_BODY_LOWER:
        case MASK_SHAPE_THIGH:
        case MASK_SHAPE_CALF:
        case MASK_PART_FEET:
        case MASK_PART_THIGH_LEFT:
        case MASK_PART_THIGH_RIGHT:
        case MASK_PART_CALF_LEFT:
        case MASK_PART_CALF_RIGHT:
        case MASK_PART_FEET_LEFT:
        case MASK_PART_FEET_RIGHT:
            return "BodyLower";
        default:
            return "";
    }
}

/** 把大腿/小腿/脚的整段或左右拆分键解析成 BodyLower 的裁剪段与侧别。 */
export function resolveBodyLowerPart(part) {
    switch (part) {
        case MASK_SHAPE_THIGH: return { band: MASK_SHAPE_THIGH, side: "" };
        case MASK_SHAPE_CALF: return { band: MASK_SHAPE_CALF, side: "" };
        case MASK_PART_FEET: return { band: MASK_PART_FEET, side: "" };
        case MASK_PART_THIGH_LEFT: return { band: MASK_SHAPE_THIGH, side: "left" };
        case MASK_PART_THIGH_RIGHT: return { band: MASK_SHAPE_THIGH, side: "right" };
        case MASK_PART_CALF_LEFT: return { band: MASK_SHAPE_CALF, side: "left" };
        case MASK_PART_CALF_RIGHT: return { band: MASK_SHAPE_CALF, side: "right" };
        case MASK_PART_FEET_LEFT: return { band: MASK_PART_FEET, side: "left" };
        case MASK_PART_FEET_RIGHT: return { band: MASK_PART_FEET, side: "right" };
        default: return null;
    }
}

/** keep = 只保留蒙版内（destination-in）；cut = 挖掉蒙版内（destination-out）。 */
export function getMaskCompositeOperation(mode) {
    return normalizeMaskMode(mode) === MASK_MODE_CUT ? "destination-out" : "destination-in";
}

/** 蒙版自然尺寸超过单边 8192 或总像素 16,777,216 时不参与合成。 */
export function isMaskTooLarge(width, height) {
    const w = Number(width);
    const h = Number(height);
    if (!(w > 0 && h > 0)) return false;
    return w > MAX_MASK_SIDE || h > MAX_MASK_SIDE || w * h > MAX_MASK_PIXELS;
}

/**
 * 解析当前渲染参数的蒙版计划。
 * shape 优先于 MaskURL（切形状时保留原 URL 便于切回）；自定义形状顶点不足时视为未配置。
 * @param {object} params - resolvePoseParams 之后的渲染参数
 * @param {{ resolveUrl?: (url: string) => string, isAllowed?: (url: string) => boolean }} [options]
 * @returns {{ configured: boolean, source: "image"|"custom"|"body"|"", shape: string, rawUrl: string, url: string, mode: "keep"|"cut", composite: string, allowed: boolean, invalid?: boolean }}
 */
export function resolveMaskPlan(params, options = {}) {
    const resolveUrl = typeof options.resolveUrl === "function" ? options.resolveUrl : url => url;
    const isAllowed = typeof options.isAllowed === "function" ? options.isAllowed : () => true;
    const rawUrl = typeof params?.MaskURL === "string" ? params.MaskURL.trim() : "";
    const mode = normalizeMaskMode(params?.MaskMode);
    const composite = getMaskCompositeOperation(mode);
    const shape = normalizeMaskShape(params?.MaskShape);
    const parts = resolveMaskParts(params);
    if (shape === MASK_SHAPE_BODY_PARTS) {
        if (!parts.length) {
            return { configured: false, source: "body", shape, parts, rawUrl, url: "", mode, composite, allowed: true, invalid: true };
        }
        return { configured: true, source: "body", shape, parts, rawUrl, url: "", mode, composite, allowed: true };
    }
    if (shape !== MASK_SHAPE_IMAGE) {
        const source = shape === MASK_SHAPE_CUSTOM ? "custom" : "body";
        if (shape === MASK_SHAPE_CUSTOM && !isCustomShapeReady(params)) {
            return { configured: false, source, shape, parts: [], rawUrl, url: "", mode, composite, allowed: true, invalid: true };
        }
        return { configured: true, source, shape, parts, rawUrl, url: "", mode, composite, allowed: true };
    }
    if (!rawUrl) {
        return { configured: false, source: "image", shape: "", parts: [], rawUrl: "", url: "", mode, composite, allowed: true };
    }
    const allowed = Boolean(isAllowed(rawUrl));
    const url = allowed ? resolveUrl(rawUrl) : "";
    return { configured: true, source: "image", shape: "", parts: [], rawUrl, url, mode, composite, allowed };
}

/**
 * 把贴图自身状态与蒙版状态合并为对外状态。
 * 蒙版未就绪/失败/未信任/过大/当前姿势无对应部位时不让图层显示；贴图自身失败优先报 failed。
 */
export function mergeMaskStatus(textureStatus, maskState, maskConfigured) {
    if (!maskConfigured) return textureStatus;
    if (["untrusted", "failed", "too_large", "unavailable"].includes(maskState)) return "failed";
    if (textureStatus === "failed") return "failed";
    if (maskState === "loading") return "loading";
    return textureStatus;
}

/**
 * 计算蒙版在当前角色画布坐标系里的布局。
 * 跟随贴图模式（旧行为）沿用贴图矩形；独立模式使用蒙版自己的偏移/缩放/旋转/镜射。
 * @param {{x:number,y:number}|null} [placement] - 身体部位预设的游戏原图绘制原点（角色画布坐标）
 */
export function computeMaskLayout(params, textureGeometry, sourceWidth, sourceHeight, placement = null) {
    const geometry = textureGeometry || {};
    if (!isMaskShapeIndependent(params)) {
        return {
            independent: false,
            width: finiteNumber(geometry.width, 0),
            height: finiteNumber(geometry.height, 0),
            centerX: finiteNumber(geometry.centerX, 0),
            centerY: finiteNumber(geometry.centerY, 0),
            rotation: finiteNumber(geometry.rotation, 0),
            mirrorH: params?.MirrorH === true,
            mirrorV: params?.MirrorV === true,
            sourceWidth: finiteNumber(sourceWidth, 0),
            sourceHeight: finiteNumber(sourceHeight, 0),
        };
    }
    const sw = Math.max(0, finiteNumber(sourceWidth, 0));
    const sh = Math.max(0, finiteNumber(sourceHeight, 0));
    const scaleX = clampNumber(finiteNumber(params?.MaskScaleX, 100), 0, 2000);
    const scaleY = clampNumber(finiteNumber(params?.MaskScaleY, 100), 0, 2000);
    const width = Math.round(sw * scaleX / 100);
    const height = Math.round(sh * scaleY / 100);
    const fallbackAnchorX = finiteNumber(geometry.anchorX, 0);
    const fallbackAnchorY = finiteNumber(geometry.anchorY, 0);
    const baseX = placement && Number.isFinite(Number(placement.x)) ? Number(placement.x) : fallbackAnchorX;
    const baseY = placement && Number.isFinite(Number(placement.y)) ? Number(placement.y) : fallbackAnchorY;
    return {
        independent: true,
        sourceWidth: sw,
        sourceHeight: sh,
        width,
        height,
        centerX: baseX + finiteNumber(params?.MaskOffsetX, 0) + width / 2,
        centerY: baseY + finiteNumber(params?.MaskOffsetY, 0) + height / 2,
        rotation: clampNumber(finiteNumber(params?.MaskRotation, 0), -360, 360),
        mirrorH: params?.MaskMirrorH === true,
        mirrorV: params?.MaskMirrorV === true,
    };
}

/** 把蒙版源图的归一化坐标 (u,v) 映射到角色画布坐标。 */
export function mapMaskPoint(layout, u, v) {
    const mx = (u - 0.5) * layout.width * (layout.mirrorH ? -1 : 1);
    const my = (v - 0.5) * layout.height * (layout.mirrorV ? -1 : 1);
    const rad = (layout.rotation || 0) * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return { x: layout.centerX + mx * cos - my * sin, y: layout.centerY + mx * sin + my * cos };
}

/** 首次切换为独立蒙版时，根据当前贴图几何反推字段，确保画面不跳变。 */
export function computeIndependentMaskFields(input = {}) {
    const textureWidth = Math.max(0, finiteNumber(input.textureWidth, 0));
    const textureHeight = Math.max(0, finiteNumber(input.textureHeight, 0));
    const maskWidth = Math.max(0, finiteNumber(input.maskWidth, 0));
    const maskHeight = Math.max(0, finiteNumber(input.maskHeight, 0));
    const scaleX = maskWidth > 0
        ? clampNumber(Math.round(textureWidth * 100 / maskWidth), textureWidth > 0 ? 1 : 0, 2000)
        : 100;
    const scaleY = maskHeight > 0
        ? clampNumber(Math.round(textureHeight * 100 / maskHeight), textureHeight > 0 ? 1 : 0, 2000)
        : 100;
    return {
        MaskFollowTexture: false,
        MaskOffsetX: Math.round(finiteNumber(input.textureOffsetX, 0)),
        MaskOffsetY: Math.round(finiteNumber(input.textureOffsetY, 0)),
        MaskScaleX: scaleX,
        MaskScaleY: scaleY,
        MaskScaleLocked: Math.abs(scaleX - scaleY) <= 1,
        MaskRotation: clampNumber(Math.round(finiteNumber(input.textureRotation, 0)), -360, 360),
        MaskMirrorH: input.textureMirrorH === true,
        MaskMirrorV: input.textureMirrorV === true,
    };
}

/**
 * 选择游戏身体部位预设时的初始变换：偏移相对该部位在游戏中的实际绘制原点（由角色姿势即时给出），
 * 因此默认 0 偏移、100% 缩放就贴合当前姿势的身体部位。
 */
export function getBodyShapeInitialFields(shape) {
    const normalized = typeof shape === "string" ? shape.trim() : "";
    if (normalized !== MASK_SHAPE_BODY_PARTS && !MASK_BODY_PART_KEYS.includes(normalized)) {
        return {
            MaskFollowTexture: false, MaskOffsetX: 0, MaskOffsetY: 0,
            MaskScaleX: 100, MaskScaleY: 100, MaskScaleLocked: true,
            MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false,
        };
    }
    return {
        MaskFollowTexture: false,
        MaskOffsetX: 0,
        MaskOffsetY: 0,
        MaskScaleX: 100,
        MaskScaleY: 100,
        MaskScaleLocked: true,
        MaskRotation: 0,
        MaskMirrorH: false,
        MaskMirrorV: false
    };
}

/** 读不到游戏角色实例时的身体部位原图坐标回退值（500x1000 可见画布 + CanvasUpperOverflow）。 */
export function getBodyGroupFallbackPlacement(groupName, overflow = 700) {
    return {
        x: 0,
        y: finiteNumber(overflow, 700) + (groupName === "BodyLower" ? MASK_GAME_VIEWPORT.bodyLowerTop : MASK_GAME_VIEWPORT.bodyUpperTop),
    };
}

/** 身体部位预设实际读取的 AssetGroup 名（支持旧 shape 值，也支持单个 part key）。 */
export function getBodyShapeGroupName(shape) {
    const raw = typeof shape === "string" ? shape.trim() : "";
    if (!raw || raw === MASK_SHAPE_IMAGE || raw === MASK_SHAPE_CUSTOM || raw === MASK_SHAPE_BODY_PARTS) return "";
    return getBodyPartGroupName(raw);
}

/** 单个身体部位/旧 shape 的默认绘制原点（缺少 Appearance 上下文时回退）。 */
export function getBodyShapeFallbackPlacement(shape, overflow = 700) {
    const groupName = getBodyShapeGroupName(shape);
    return getBodyGroupFallbackPlacement(groupName || "BodyUpper", overflow);
}

/** 从角色已绘制的资源列表里找出指定 AssetGroup 的实际图片地址。 */
export function findBodyGroupAssetUrl(character, groupName) {
    if (!groupName) return "";
    const drawn = character?.DrawnAssets;
    const iterable = drawn && typeof drawn !== "string" && typeof drawn[Symbol.iterator] === "function";
    const values = iterable
        ? [...drawn]
        : drawn && typeof drawn === "object" ? Object.keys(drawn) : [];
    const segment = new RegExp(`(?:^|[/\\\\])${groupName}(?:[/\\\\]|_)`);
    return values.find(value => typeof value === "string"
        && segment.test(value)
        && /\.(?:png|webp|jpe?g)(?:[?#].*)?$/i.test(value)) || "";
}

/** 从角色已绘制资源里找单个身体部位/旧 shape 的原图地址。 */
export function findBodyShapeAssetUrl(character, shape) {
    return findBodyGroupAssetUrl(character, getBodyShapeGroupName(shape));
}

/** 读取姿势当前是否让下半身图片折叠（跪姿时小腿隐藏）。 */
export function resolveBodyLowerFolded(character) {
    const poses = Array.isArray(character?.DrawPose) ? character.DrawPose : [];
    return poses.includes("Kneel") || poses.includes("KneelingSpread");
}

/**
 * 从 BodyLower 的 RGBA 像素中量出大腿/小腿区域（返回源图像素行，半开区间）。
 * 站立图大约 488px 高，膝盖在约 51% 处、脚踝约 80% 处；跪姿图只显示大腿。
 */
export function computeBodyLowerPartBands(rgba, width, height, options = {}) {
    if (!rgba || !(width > 0) || !(height > 0)) return null;
    const threshold = finiteNumber(options.threshold, 8);
    const opaque = (x, y) => x >= 0 && x < width && y >= 0 && y < height
        && rgba[(y * width + x) * 4 + 3] > threshold;
    let top = -1;
    let bottom = -1;
    for (let y = 0; y < height; y++) {
        let any = false;
        for (let x = 0; x < width; x++) {
            if (opaque(x, y)) { any = true; break; }
        }
        if (any) {
            if (top < 0) top = y;
            bottom = y;
        }
    }
    if (top < 0) return null;
    const centerX = Math.floor(width / 2);
    let crotch = -1;
    for (let y = top; y <= bottom; y++) {
        if (opaque(centerX, y)) continue;
        let left = false;
        let right = false;
        for (let x = 0; x < centerX; x++) if (opaque(x, y)) { left = true; break; }
        for (let x = centerX + 1; x < width; x++) if (opaque(x, y)) { right = true; break; }
        if (left && right) { crotch = y; break; }
    }
    const span = bottom - top;
    const folded = typeof options.folded === "boolean" ? options.folded : span < height * 0.65;
    if (crotch < 0) crotch = top + Math.round(span * (folded ? 0.27 : 0.127));
    let knee = bottom + 1;
    let ankle = bottom + 1;
    if (!folded) {
        knee = crotch + Math.round((bottom - crotch) * 0.44);
        ankle = crotch + Math.round((bottom - crotch) * 0.80);
    }
    return {
        folded,
        top,
        bottom,
        crotch,
        knee,
        ankle,
        thigh: { start: crotch, end: folded ? bottom + 1 : knee },
        calf: { start: folded ? bottom + 1 : knee, end: folded ? bottom + 1 : Math.min(bottom + 1, ankle) },
        feet: { start: folded ? bottom + 1 : ankle, end: bottom + 1 },
    };
}
/**
 * 在 BodyLower 的某个裁剪段里量出角色左右分界线。
 * 游戏自定义图片中角色左侧位于图片右侧，所以 left 保留 x >= splitX、right 保留 x < splitX。
 * 返回 alpha 包围盒与中线；整段没有可见像素时返回 null。
 */
export function computeBodyLowerSideSplit(rgba, width, height, region, options = {}) {
    if (!rgba || !(width > 0) || !(height > 0) || !region) return null;
    const threshold = finiteNumber(options.threshold, 8);
    const start = Math.max(0, Math.floor(finiteNumber(region.start, 0)));
    const end = Math.min(height, Math.ceil(finiteNumber(region.end, 0)));
    if (end <= start) return null;
    let minX = width;
    let maxX = -1;
    for (let y = start; y < end; y++) {
        const row = y * width * 4;
        for (let x = 0; x < width; x++) {
            if (rgba[row + x * 4 + 3] <= threshold) continue;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
        }
    }
    if (maxX < minX) return null;
    return { minX, maxX, splitX: Math.round((minX + maxX) / 2) };
}
