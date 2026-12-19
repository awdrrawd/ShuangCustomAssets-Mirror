/**
 * 自定义贴图 - 动作限制（捆法）纯逻辑
 *
 * 每个捆法只保存玩家选择的姿势规则；真正交给 BC 的是 item.Property 上的原生
 * SetPose / AllowActivePose。BC 的 PoseRefresh 只处理 AllowActivePose 非空的
 * 道具（并在内部把 SetPose 并入 AllowActivePose），所以 SetPose 必须始终包含在
 * AllowActivePose 里，否则强制姿势不会生效。
 */

import { POSE_CATEGORIES, RESTRAINT_MAX_STATES } from "./constants.js";

const MAX_NAME_LENGTH = 40;
const MAX_ID_LENGTH = 64;

const POSE_CATEGORY_BY_NAME = new Map();
const POSE_INDEX = new Map();
let nextPoseIndex = 0;
for (const [category, def] of Object.entries(POSE_CATEGORIES)) {
    for (const pose of def.poses) {
        POSE_CATEGORY_BY_NAME.set(pose, category);
        POSE_INDEX.set(pose, nextPoseIndex++);
    }
}

const MAX_POSE_COUNT = POSE_INDEX.size;

export function isKnownRestraintPose(pose) {
    return typeof pose === "string" && POSE_CATEGORY_BY_NAME.has(pose);
}

export function poseCategoryOf(pose) {
    return POSE_CATEGORY_BY_NAME.get(pose) ?? "";
}

function cleanText(value, maxLength) {
    return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

/**
 * 校验并去重姿势名，只保留本插件下列出的 BC 姿势。
 * @param {unknown} raw
 * @param {boolean} [singlePerCategory] 强制姿势：同一姿势类别只保留第一个
 * @returns {string[]}
 */
export function sanitizeRestraintPoseNames(raw, singlePerCategory = false) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const seenCategories = new Set();
    const result = [];
    for (const item of raw) {
        if (!isKnownRestraintPose(item)) continue;
        const category = POSE_CATEGORY_BY_NAME.get(item);
        if (seen.has(item)) continue;
        if (singlePerCategory && seenCategories.has(category)) continue;
        seen.add(item);
        seenCategories.add(category);
        result.push(item);
    }
    result.sort((a, b) => POSE_INDEX.get(a) - POSE_INDEX.get(b));
    return result.slice(0, MAX_POSE_COUNT);
}

/**
 * 校验一个捆法条目。无效非对象返回 null。
 * @param {unknown} raw
 * @param {number} [index]
 * @returns {{id:string,name:string,setPose:string[],allowPose:string[]} | null}
 */
export function sanitizeRestraintState(raw, index = 0) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;

    const id = cleanText(raw.id, MAX_ID_LENGTH) || `state-${index + 1}`;
    const name = cleanText(raw.name, MAX_NAME_LENGTH) || `Mode ${index + 1}`;
    const setPose = sanitizeRestraintPoseNames(raw.setPose, true);
    const allowed = sanitizeRestraintPoseNames(raw.allowPose, false);

    // BC 的 PoseRefresh 只处理 AllowActivePose 非空的道具；SetPose 必须并入允许表，
    // 否则「强制/默认姿势」在没有勾选允许姿势时不会生效。
    const allowPose = sanitizeRestraintPoseNames([...setPose, ...allowed], false);

    return { id, name, setPose, allowPose };
}

/**
 * 校验捆法列表：最多 RESTRAINT_MAX_STATES 条，重复/缺失 id 自动修正。
 * @param {unknown} raw
 * @returns {{id:string,name:string,setPose:string[],allowPose:string[]}[]}
 */
export function sanitizeRestraintStates(raw) {
    if (!Array.isArray(raw)) return [];
    const result = [];
    const usedIds = new Set();
    for (let i = 0; i < raw.length && result.length < RESTRAINT_MAX_STATES; i++) {
        const state = sanitizeRestraintState(raw[i], result.length);
        if (!state) continue;
        let id = state.id;
        if (usedIds.has(id)) {
            let suffix = 2;
            while (usedIds.has(`${id}-${suffix}`)) suffix++;
            id = `${id}-${suffix}`.slice(0, MAX_ID_LENGTH);
        }
        usedIds.add(id);
        result.push({ ...state, id });
    }
    return result;
}

export function sanitizeActiveRestraintState(value, states = []) {
    const id = cleanText(value, MAX_ID_LENGTH);
    return id && states.some(state => state.id === id) ? id : "";
}

/**
 * 由当前激活的捆法计算 BC 原生姿势属性。
 * @param {object | null | undefined} state
 * @returns {{ SetPose: string[], AllowActivePose: string[] }}
 */
export function deriveRestraintPose(state) {
    if (!state) return { SetPose: [], AllowActivePose: [] };
    const clean = sanitizeRestraintState(state, 0);
    if (!clean) return { SetPose: [], AllowActivePose: [] };
    return { SetPose: [...clean.setPose], AllowActivePose: [...clean.allowPose] };
}

/**
 * 计算启用捆法后应立即应用的 ActivePoseMapping。
 * - 强制姿势覆盖当前类别姿势；强制全身姿势时清掉上半身/下半身分类。
 * - 当前姿势不在允许范围时，回退到该类别的第一个允许姿势。
 * - 没有限制的类别保持当前姿势。
 *
 * @param {Record<string, string>} currentMapping
 * @param {Record<string, string[]>} allowedMapping BC 的 AllowedActivePoseMapping
 * @param {object | null | undefined} state
 * @returns {Record<string, string>}
 */
export function computeRestraintActivePose(currentMapping = {}, allowedMapping = {}, state = null) {
    const current = currentMapping && typeof currentMapping === "object" ? { ...currentMapping } : {};
    const allowed = allowedMapping && typeof allowedMapping === "object" ? allowedMapping : {};
    const next = { ...current };
    const forced = state?.setPose ?? [];

    // 强制全身姿势优先于其他分类，与 BC PoseRefresh 的 BodyFull 优先级一致
    const forcedFull = forced.find(pose => poseCategoryOf(pose) === "BodyFull");
    if (forcedFull) return { BodyFull: forcedFull };

    // 当前全身姿势被限制排除时，先清掉，下面会回退到上半身/下半身
    if (next.BodyFull && Array.isArray(allowed.BodyFull) && !allowed.BodyFull.includes(next.BodyFull)) {
        delete next.BodyFull;
    }

    for (const pose of forced) {
        const category = poseCategoryOf(pose);
        if (!category || category === "BodyFull") continue;
        delete next.BodyFull;
        next[category] = pose;
    }

    for (const [category, list] of Object.entries(allowed)) {
        if (category === "BodyFull" || !Array.isArray(list) || list.length === 0) continue;
        if (!next[category] || !list.includes(next[category])) next[category] = list[0];
    }

    // 若仍处于 BodyFull，移除上半身/下半身，保持 BC 的全身互斥规则
    if (next.BodyFull) {
        delete next.BodyUpper;
        delete next.BodyLower;
        return next;
    }

    if (!next.BodyUpper) next.BodyUpper = allowed.BodyUpper?.[0] ?? "BaseUpper";
    if (!next.BodyLower) next.BodyLower = allowed.BodyLower?.[0] ?? "BaseLower";
    return next;
}

function samePoseMapping(a, b) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    return keysA.length === keysB.length && keysA.every(key => a[key] === b[key]);
}

/**
 * 把捆法立即应用到角色：更新 ActivePoseMapping、刷新角色，并在房间内同步姿势。
 * @param {object} C
 * @param {object | null | undefined} state
 * @returns {boolean} 是否发生姿势变化
 */
export function applyRestraintActivePose(C, state) {
    if (!C || typeof C !== "object") return false;
    const before = C.ActivePoseMapping && typeof C.ActivePoseMapping === "object" ? { ...C.ActivePoseMapping } : {};
    const next = computeRestraintActivePose(before, C.AllowedActivePoseMapping || {}, state);
    if (samePoseMapping(before, next)) return false;

    C.ActivePoseMapping = next;
    if (typeof CharacterRefresh === "function") CharacterRefresh(C, false, false);
    if (typeof CurrentScreen !== "undefined" && CurrentScreen === "ChatRoom"
        && typeof ServerSend === "function" && typeof C.IsPlayer === "function" && C.IsPlayer()) {
        try {
            ServerSend("ChatRoomCharacterPoseUpdate", { Pose: C.ActivePose });
        } catch { /* 姿势同步失败不阻断本地应用 */ }
    }
    return true;
}

/**
 * 归一化 item.Property：
 * - 清洗 RestraintStates
 * - 校正 ActiveRestraintState（不存在则清空）
 * - 把当前激活捆法的规则同步到原生 SetPose / AllowActivePose
 *
 * @param {object} property
 * @returns {object | null} 当前激活的捆法
 */
export function normalizeRestraintProperty(property) {
    if (!property || typeof property !== "object") return null;
    const states = sanitizeRestraintStates(property.RestraintStates);
    property.RestraintStates = states;
    const activeId = sanitizeActiveRestraintState(property.ActiveRestraintState, states);
    property.ActiveRestraintState = activeId;
    const active = states.find(state => state.id === activeId) ?? null;
    const pose = deriveRestraintPose(active);
    property.SetPose = pose.SetPose;
    property.AllowActivePose = pose.AllowActivePose;
    return active;
}
