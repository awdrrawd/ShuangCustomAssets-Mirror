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
