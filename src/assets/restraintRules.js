/**
 * 自定义贴图 - 动作限制（捆法）逻辑
 *
 * 每个捆法只保存玩家选择的允许姿势、失明/混淆等级与眼口表情；真正交给 BC 的是
 * item.Property 上的原生 AllowActivePose / Effect。BC 的 PoseRefresh 只处理
 * AllowActivePose 非空的角色道具，所以空数组表示不限制姿势。
 */

import {
    POSE_CATEGORIES,
    RESTRAINT_MAX_STATES,
    RESTRAINT_BLIND_LEVELS,
    RESTRAINT_GAG_LEVELS,
    RESTRAINT_EYE_EXPRESSIONS,
    RESTRAINT_MOUTH_EXPRESSIONS,
    RESTRAINT_BLIND_EFFECT_BY_LEVEL,
    RESTRAINT_GAG_EFFECT_BY_LEVEL,
    RESTRAINT_STATE_EFFECTS,
    ASSET_NAME,
} from "./constants.js";
import { sanitizePlayScriptEventId } from "./textureValidation.js";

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
const EYE_GROUPS = ["Eyes", "Eyes2"];
const MOUTH_GROUP = "Mouth";
// 记录我们主动改过的眼口表情，去除控制时恢复；平时不碰其他来源的表情
const facialBackups = new WeakMap();

export function isKnownRestraintPose(pose) {
    return typeof pose === "string" && POSE_CATEGORY_BY_NAME.has(pose);
}

export function poseCategoryOf(pose) {
    return POSE_CATEGORY_BY_NAME.get(pose) ?? "";
}

function itemAllowActivePose(item) {
    const property = item?.Property;
    if (property && property.AllowActivePose !== undefined && property.AllowActivePose !== null) {
        return property.AllowActivePose;
    }
    const assetValue = item?.Asset?.AllowActivePose;
    return assetValue === undefined || assetValue === null ? [] : assetValue;
}

/**
 * 计算目标角色当前可以切换的姿势集合（与 BC PoseRefresh 的 AllowActivePose 交集规则一致）。
 * 传入 ignoredItem 时忽略该道具自身的限制；编辑页用它排除正在编辑的自定义贴图，
 * 否则编辑已启用方案时只能保留当前已允许的姿势，无法放宽。仅用于编辑页可选项，
 * 导入和穿戴路径不调用、不做冲突校验。
 * @param {object | null | undefined} C
 * @param {object | null} [ignoredItem]
 * @returns {Set<string>}
 */
export function getSwitchableRestraintPoses(C, ignoredItem = null) {
    const allPoses = new Set(Object.values(POSE_CATEGORIES).flatMap(category => category.poses));
    if (!C || !Array.isArray(C.Appearance)) return allPoses;

    const allowedByCategory = {};
    for (const item of C.Appearance) {
        if (!item || item === ignoredItem) continue;
        const raw = itemAllowActivePose(item);
        if (!Array.isArray(raw) || raw.length === 0) continue;
        const itemAllowed = {};
        for (const poseName of raw) {
            const category = poseCategoryOf(poseName);
            if (!category) continue;
            (itemAllowed[category] ??= []).push(poseName);
        }
        for (const [category, poses] of Object.entries(itemAllowed)) {
            const current = allowedByCategory[category];
            allowedByCategory[category] = current
                ? current.filter(pose => poses.includes(pose))
                : [...poses];
        }
        // BodyUpper / BodyLower 与 BodyFull 互斥（与 BC PoseRefresh 一致）
        if ((itemAllowed.BodyUpper || itemAllowed.BodyLower) && !itemAllowed.BodyFull) {
            allowedByCategory.BodyFull = [];
        }
    }

    const result = new Set();
    for (const [category, def] of Object.entries(POSE_CATEGORIES)) {
        const allowed = allowedByCategory[category];
        for (const pose of def.poses) {
            if (!allowed || allowed.includes(pose)) result.add(pose);
        }
    }
    return result;
}

function cleanText(value, maxLength) {
    return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanLevel(value, max) {
    const number = Number(value);
    return Number.isInteger(number) && number >= 0 && number <= max ? number : 0;
}

function cleanEnum(value, allowed) {
    return typeof value === "string" && allowed.includes(value) ? value : "";
}

/**
 * 校验并去重姿势名，只保留本插件下列出的 BC 姿势。
 * @param {unknown} raw
 * @param {boolean} [singlePerCategory] 同一姿势类别只保留第一个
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
 * 校验方案里勾选的原生拘束效果：只保留白名单项并按固定顺序去重。
 * @param {unknown} raw
 * @returns {string[]}
 */
export function sanitizeRestraintEffects(raw) {
    if (!Array.isArray(raw)) return [];
    return RESTRAINT_STATE_EFFECTS.filter(effect => raw.includes(effect));
}

/**
 * 校验一个捆法条目。无效非对象返回 null。
 * 旧数据里的 setPose 会合并进 allowPose（强制姿势等价于只允许一个姿势）。
 * @param {unknown} raw
 * @param {number} [index]
 * @returns {object | null}
 */
export function sanitizeRestraintState(raw, index = 0) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;

    const id = cleanText(raw.id, MAX_ID_LENGTH) || `state-${index + 1}`;
    // 空名称由界面按姿势/效果自动生成（见 restraintPanel 的 withDisplayNames），这里保留空值
    const name = cleanText(raw.name, MAX_NAME_LENGTH);
    const legacySetPose = Array.isArray(raw.setPose) ? raw.setPose : [];
    const allowPose = sanitizeRestraintPoseNames([...(raw.allowPose ?? []), ...legacySetPose]);

    return {
        id,
        name,
        allowPose,
        effects: sanitizeRestraintEffects(raw.effects),
        blindLevel: cleanLevel(raw.blindLevel, RESTRAINT_BLIND_LEVELS),
        eyeExpression: cleanEnum(raw.eyeExpression, RESTRAINT_EYE_EXPRESSIONS),
        gagLevel: cleanLevel(raw.gagLevel, RESTRAINT_GAG_LEVELS),
        mouthExpression: cleanEnum(raw.mouthExpression, RESTRAINT_MOUTH_EXPRESSIONS),
        eventId: sanitizePlayScriptEventId(raw.eventId),
    };
}

/**
 * 校验捆法列表：最多 RESTRAINT_MAX_STATES 条，重复/缺失 id 自动修正。
 * @param {unknown} raw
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
 * 由当前激活的捆法推导 BC 原生效果：失明/混淆等级与勾选的拘束效果
 * （Block / BlockWardrobe / Freeze / Slow，由 BC 原生 Interaction/Walk/Leave 逻辑生效）。
 * @param {object | null | undefined} state
 * @returns {string[]}
 */
export function deriveRestraintEffects(state) {
    if (!state) return [];
    const effects = [];
    const blind = RESTRAINT_BLIND_EFFECT_BY_LEVEL[cleanLevel(state.blindLevel, RESTRAINT_BLIND_LEVELS)];
    const gag = RESTRAINT_GAG_EFFECT_BY_LEVEL[cleanLevel(state.gagLevel, RESTRAINT_GAG_LEVELS)];
    if (blind) effects.push(blind);
    if (gag) effects.push(gag);
    for (const effect of sanitizeRestraintEffects(state.effects)) effects.push(effect);
    return effects;
}

/**
 * 归一化 item.Property：
 * - 清洗 RestraintStates / ActiveRestraintState
 * - 把当前激活捆法写入 BC 原生 AllowActivePose / Effect
 *
 * 不再写入 SetPose：强制姿势等价于只允许一个姿势，由 AllowActivePose 和立即应用完成。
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
    property.SetPose = [];
    property.AllowActivePose = active ? [...active.allowPose] : [];
    property.Effect = deriveRestraintEffects(active);
    return active;
}

/**
 * 计算启用捆法后应立即应用的 ActivePoseMapping。
 * 当前姿势不在允许范围时回退到该类别第一个允许姿势；允许全身姿势时优先切换全身姿势。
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

    // 全身姿势被允许时，如果当前不是允许的全身姿势就切到第一个允许的全身姿势
    if (Array.isArray(allowed.BodyFull) && allowed.BodyFull.length > 0) {
        if (!next.BodyFull || !allowed.BodyFull.includes(next.BodyFull)) {
            return { BodyFull: allowed.BodyFull[0] };
        }
        return { BodyFull: next.BodyFull };
    }
    // 全身姿势被限制排除（或不再处于全身状态）时，回退到上半身/下半身
    if (next.BodyFull) delete next.BodyFull;

    for (const [category, list] of Object.entries(allowed)) {
        if (category === "BodyFull" || !Array.isArray(list) || list.length === 0) continue;
        if (!next[category] || !list.includes(next[category])) next[category] = list[0];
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
 * 把捆法姿势立即应用到角色：更新 ActivePoseMapping、刷新角色，并在房间内同步姿势。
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
        && !(typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom())
        && typeof ServerSend === "function" && typeof C.IsPlayer === "function" && C.IsPlayer()) {
        try {
            ServerSend("ChatRoomCharacterPoseUpdate", { Pose: C.ActivePose });
        } catch { /* 姿势同步失败不阻断本地应用 */ }
    }
    return true;
}

function appearanceGroupName(entry) {
    const group = entry?.Asset?.Group;
    return typeof group === "string" ? group : group?.Name;
}

/**
 * BC 可能重建 Appearance，使 DialogFocusItem 脱离真正佩戴的道具。
 * 找到当前角色身上的同款道具，并让两者共享 Property，避免只改了脱节的旧对象。
 * @param {object} item
 * @returns {{ C: object | null, item: object }}
 */
export function resolveRestraintItem(item) {
    let C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    if (!C && typeof Player !== "undefined" && Player) C = Player;
    if (!item || !C || !Array.isArray(C.Appearance)) return { C, item };
    let live = C.Appearance.includes(item) ? item : null;
    if (!live) {
        const assetName = item.Asset?.Name ?? ASSET_NAME;
        const groupName = appearanceGroupName(item);
        live = C.Appearance.find(entry => {
            if (entry?.Asset?.Name !== assetName) return false;
            const entryGroup = appearanceGroupName(entry);
            return !groupName || !entryGroup || entryGroup === groupName;
        }) ?? null;
    }
    if (live && live !== item) {
        if (live.Property && item.Property !== live.Property) item.Property = live.Property;
        else if (!live.Property && item.Property) live.Property = item.Property;
    }
    return { C, item: live ?? item };
}

function findAppearanceItem(C, groupName) {
    if (!C || !Array.isArray(C.Appearance)) return null;
    return C.Appearance.find(entry => appearanceGroupName(entry) === groupName) ?? null;
}

function currentExpression(item) {
    return item?.Property?.Expression ?? null;
}

function setFacialExpression(C, groupName, expression) {
    const item = findAppearanceItem(C, groupName);
    if (!item) return false;
    if (currentExpression(item) === expression) return false;
    if (!item.Property) item.Property = {};
    item.Property.Expression = expression;
    return true;
}

function facialTargets(state) {
    const eye = state?.eyeExpression;
    // 闭眼不写入 Eyes/Eyes2 的 Closed 表情：BC 原版会把「双眼 Closed」额外计入失明等级，
    // 导致「失明：无 + 闭眼」也变盲。闭眼视觉由 DrawCharacter 临时使用 CanvasBlink 实现，
    // 这样失明等级完全只由道具的原生 Effect（BlindLight/Normal/Heavy）决定。
    const targetEyes = eye === "Closed" || eye === "Open" ? null : undefined;
    const mouth = state?.mouthExpression;
    // 直接写入 BC 原生的 Mouth.Property.Expression；「伸舌」对应原生的 Ahegao 表情，
    // TonguePinch 是另一种嘴型（咬舌/吐舌），不再用作伸舌。
    const targetMouth = mouth === "Open" ? "Open"
        : mouth === "Closed" ? null
            : mouth === "Tongue" || mouth === "Ahegao" ? "Ahegao" : undefined;
    return { Eyes: targetEyes, Eyes2: targetEyes, Mouth: targetMouth };
}

/**
 * 应用捆法的眼部失明/睁闭眼与口部混淆/张嘴闭嘴伸舌效果。
 * 眼部/口部表情修改会记录原值，切换或停用捆法时恢复。
 * @param {object} C
 * @param {object | null | undefined} state
 */
function syncRestraintFacialExpressions(C, state) {
    if (!C || typeof C !== "object") return [];
    const targets = facialTargets(state);
    let backup = facialBackups.get(C);
    const changedGroups = [];

    for (const groupName of [...EYE_GROUPS, MOUTH_GROUP]) {
        const item = findAppearanceItem(C, groupName);
        if (!item) continue;
        const target = targets[groupName];
        const current = currentExpression(item);

        if (target === undefined) {
            const entry = backup?.[groupName];
            if (entry) {
                if (current === entry.applied && setFacialExpression(C, groupName, entry.original)) {
                    changedGroups.push(groupName);
                }
                delete backup[groupName];
            }
            continue;
        }

        if (!backup) {
            backup = {};
            facialBackups.set(C, backup);
        }
        if (!backup[groupName]) backup[groupName] = { original: current, applied: current };
        backup[groupName].applied = target;
        if (setFacialExpression(C, groupName, target)) changedGroups.push(groupName);
    }

    if (backup && Object.keys(backup).length === 0) facialBackups.delete(C);
    return changedGroups;
}

/**
 * 应用捆法的眼部失明/睁闭眼与口部混淆/张嘴闭嘴伸舌效果，并刷新、同步。
 * 眼部/口部表情修改会记录原值，切换或停用捆法时恢复。
 * @param {object} C
 * @param {object | null | undefined} state
 */
export function applyRestraintFacialEffects(C, state) {
    if (!C || typeof C !== "object") return;
    const changedGroups = syncRestraintFacialExpressions(C, state);
    if (changedGroups.length === 0) return;

    if (typeof CharacterRefresh === "function") {
        // 把表情写回外观数据；非房间（如衣柜）需要 Push 才能保存到账号
        const push = typeof C.IsPlayer === "function" && C.IsPlayer();
        CharacterRefresh(C, push, false);
    }
    if (typeof CurrentScreen !== "undefined" && CurrentScreen === "ChatRoom"
        && !(typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom())
        && typeof C.IsPlayer === "function" && C.IsPlayer()
        && typeof ChatRoomCharacterExpressionUpdate === "function") {
        for (const groupName of changedGroups) {
            try { ChatRoomCharacterExpressionUpdate(C, groupName); } catch { /* 同步失败不阻断本地显示 */ }
        }
    }
}

function sameStringArray(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    return a.length === b.length && a.every((value, index) => value === b[index]);
}

function activeStateOfItem(item) {
    const property = item?.Property;
    if (!property || typeof property !== "object") return null;
    const rawStates = Array.isArray(property.RestraintStates) ? property.RestraintStates : [];
    const activeId = property.ActiveRestraintState;
    if (!activeId) return null;
    const raw = rawStates.find(single => single && single.id === activeId);
    return raw ? sanitizeRestraintState(raw, 0) : null;
}

/** 该角色身上是否有自定义贴图的当前方案会派生指定原生效果 */
function activeRestraintHasEffect(C, effect) {
    if (!C || !Array.isArray(C.Appearance)) return false;
    for (const item of C.Appearance) {
        if (item?.Asset?.Name !== ASSET_NAME) continue;
        if (Array.isArray(item.Property?.Effect) && item.Property.Effect.includes(effect)) return true;
        const active = activeStateOfItem(item);
        if (active && deriveRestraintEffects(active).includes(effect)) return true;
    }
    return false;
}

/**
 * 每次角色加载效果前，把当前佩戴的自定义贴图捆法同步到原生 AllowActivePose / Effect，
 * 并把启用的眼口表情写入外观。这样刷新、重登或切换外观后都会自动生效，不依赖点击事件。
 * @param {object} C
 */
function againstActiveStates(C) {
    if (!C || !Array.isArray(C.Appearance)) return [];
    const activeStates = [];
    for (const item of C.Appearance) {
        if (item?.Asset?.Name !== ASSET_NAME) continue;
        const property = item.Property;
        if (!property || typeof property !== "object") continue;

        const active = activeStateOfItem(item);
        if (active) activeStates.push(active);

        const allow = active ? [...active.allowPose] : [];
        const effects = active ? deriveRestraintEffects(active) : [];
        if (!sameStringArray(property.AllowActivePose, allow)) property.AllowActivePose = allow;
        if (!sameStringArray(property.Effect, effects)) property.Effect = effects;
        if (Array.isArray(property.SetPose) && property.SetPose.length > 0) property.SetPose = [];
    }
    return activeStates;
}

function facialStateFromActive(activeStates) {
    const facial = { eyeExpression: "", mouthExpression: "" };
    for (const active of activeStates) {
        if (!facial.eyeExpression && active.eyeExpression) facial.eyeExpression = active.eyeExpression;
        if (!facial.mouthExpression && active.mouthExpression) facial.mouthExpression = active.mouthExpression;
    }
    return activeStates.length > 0 ? facial : null;
}

function forcedEyeClosed(C) {
    if (!C || !Array.isArray(C.Appearance)) return false;
    for (const item of C.Appearance) {
        if (item?.Asset?.Name !== ASSET_NAME) continue;
        const active = activeStateOfItem(item);
        if (active && active.eyeExpression === "Closed") return true;
    }
    return false;
}

export function ensureRestraintOnCharacter(C) {
    if (!C || !Array.isArray(C.Appearance)) return;
    const activeStates = againstActiveStates(C);
    const changedFacial = syncRestraintFacialExpressions(C, facialStateFromActive(activeStates));
    if (changedFacial.length > 0) scheduleExpressionSync(C, changedFacial);
}

let pendingExpressionSync = null;

function scheduleExpressionSync(C, groups) {
    if (!Array.isArray(groups) || groups.length === 0) return;
    if (typeof C.IsPlayer !== "function" || !C.IsPlayer()) return;
    if (typeof CurrentScreen === "undefined" || CurrentScreen !== "ChatRoom") return;
    if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return;
    if (typeof ChatRoomCharacterExpressionUpdate !== "function") return;
    if (!pendingExpressionSync) {
        pendingExpressionSync = { C, groups: new Set() };
        setTimeout(() => {
            const pending = pendingExpressionSync;
            pendingExpressionSync = null;
            if (!pending) return;
            for (const group of pending.groups) {
                try { ChatRoomCharacterExpressionUpdate(pending.C, group); } catch { /* ignore */ }
            }
        }, 0);
    }
    for (const group of groups) pendingExpressionSync.groups.add(group);
}

function effectGagScore(effects, lookup) {
    if (!Array.isArray(effects)) return 0;
    let score = 0;
    for (const effect of effects) score += lookup[effect] ?? 0;
    return score;
}

/**
 * 自定义贴图可能装备在任意部位，而 BC 只统计 ItemMouth/ItemHead/ItemNeck 等分组上的混淆效果。
 * 这里补齐未计入分组的捆法混淆等级，或原生 Effect 被校验剔除时的差值。
 */
export function extraRestraintGagLevel(C, groups) {
    if (!C || !Array.isArray(C.Appearance)) return 0;
    const lookup = typeof SpeechGagLevelLookup === "object" && SpeechGagLevelLookup ? SpeechGagLevelLookup : null;
    if (!lookup) return 0;
    const groupList = Array.isArray(groups) ? groups : [];
    let extra = 0;
    for (const item of C.Appearance) {
        if (item?.Asset?.Name !== ASSET_NAME) continue;
        const active = activeStateOfItem(item);
        const derived = active ? deriveRestraintEffects(active) : [];
        const derivedScore = effectGagScore(derived, lookup);
        if (derivedScore === 0) continue;
        const groupName = item.Asset?.Group?.Name;
        if (!groupList.includes(groupName)) {
            extra += derivedScore;
        } else {
            const propertyScore = effectGagScore(item.Property?.Effect, lookup);
            if (derivedScore > propertyScore) extra += derivedScore - propertyScore;
        }
    }
    return extra;
}

let pendingPoseSync = null;

/**
 * PoseRefresh 结束后，把当前玩家不在允许范围内的姿势自动切到允许范围内，
 * 并让本次绘制使用的 C.PoseMapping 与之一致。
 */
function applyRestraintPoseAfterRefresh(C) {
    if (!C || !Array.isArray(C.Appearance)) return;
    let active = null;
    for (const item of C.Appearance) {
        if (item?.Asset?.Name !== ASSET_NAME) continue;
        active = activeStateOfItem(item);
        if (active) break;
    }
    if (!active || active.allowPose.length === 0) return;

    const before = C.ActivePoseMapping && typeof C.ActivePoseMapping === "object" ? { ...C.ActivePoseMapping } : {};
    const next = computeRestraintActivePose(before, C.AllowedActivePoseMapping || {}, active);
    if (samePoseMapping(before, next)) return;

    C.ActivePoseMapping = next;
    C.PoseMapping = { ...next };
    if (typeof CurrentScreen !== "undefined" && CurrentScreen === "ChatRoom"
        && !(typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom())
        && typeof C.IsPlayer === "function" && C.IsPlayer()
        && typeof ServerSend === "function" && typeof C.ActivePose !== "undefined") {
        if (!pendingPoseSync) {
            pendingPoseSync = setTimeout(() => {
                pendingPoseSync = null;
                try { ServerSend("ChatRoomCharacterPoseUpdate", { Pose: C.ActivePose }); } catch { /* 同步失败不阻断本地显示 */ }
            }, 0);
        }
    }
}

/**
 * 注册动作限制的运行期钩子：
 * - CharacterLoadEffect 前：同步原生 AllowActivePose / Effect 与眼口表情
 * - PoseRefresh 后：当前姿势不在允许范围时自动切到允许姿势
 * @param {{ hookFunction: Function }} HookManager
 */
export function setupRestraintHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    const safeWrap = (name, priority, handler) => {
        try {
            HookManager.hookFunction(name, priority, handler);
        } catch (error) {
            console.warn(`[ShuangAssets] 注册动作限制钩子 ${name} 失败`, error);
        }
    };
    // 失明/混淆不自己算等级：只把当前捆法映射成 BC 原生 Property.Effect
    // （BlindLight/BlindNormal/BlindHeavy、GagLight/GagNormal/GagHeavy/GagTotal），
    // 由原版 CharacterGetEffects / GetBlindLevel / CharacterGetDarkFactor 生效。
    //
    // 兼容：实测有第三方 mod 也钩住 Player.GetBlindLevel 并吞掉返回值（BC 原生
    // 缓存 C._BlindLevel 已是真实等级，GetBlindLevel() 却返回 0）。这里用 ModSDK 钩子
    // 放在最外层，不自算等级，只恢复 BC 原版算好的 _BlindLevel 缓存；没有外部干扰时
    // 返回值与 BC 原版完全一致。不要直接覆盖方法（BCX 会检测为未知修改）；登录重建
    // Player 时 bcModSdk 可能缓存旧对象，需要把 SDK 路由重挂到当前 Player。
    const registeredPlayerHooks = new Set();
    const playerCompatHook = (name, handler) => {
        const C = typeof Player !== "undefined" ? Player : null;
        if (!C || typeof C !== "object" || typeof C[name] !== "function") return;
        if (!registeredPlayerHooks.has(name)) {
            HookManager.hookFunction(`Player.${name}`, 1000000, handler);
            registeredPlayerHooks.add(name);
        }
        try {
            const patchingInfo = globalThis.bcModSdk && typeof globalThis.bcModSdk.getPatchingInfo === "function"
                ? globalThis.bcModSdk.getPatchingInfo() : null;
            const entry = patchingInfo && typeof patchingInfo.get === "function"
                ? patchingInfo.get(`Player.${name}`) : null;
            const router = entry && entry.sdkEntrypoint;
            if (typeof router === "function" && C[name] !== router) {
                try { C[name] = router; } catch { /* 无法重挂时等待下一次刷新 */ }
            }
        } catch (error) {
            console.warn(`[ShuangAssets] 重挂 Player.${name} 兼容钩子失败`, error);
        }
    };
    const blindHookHandler = function (args, next) {
        const base = Number(next(args)) || 0;
        if (args?.[0]) return base;
        try {
            const C = this && typeof this === "object" && Array.isArray(this.Appearance)
                ? this : (typeof Player !== "undefined" ? Player : null);
            const cached = C && typeof C._BlindLevel === "number" ? C._BlindLevel : 0;
            if (cached > base) return cached;
        } catch { /* ignore */ }
        return base;
    };
    // 第三方「解除互动限制」类 mod 会把 CanInteract 强制为真、IsRestrained 强制为假，
    // 吞掉 BC 原生的 Block/BlockWardrobe。这里只在自定义贴图自己的方案生效时恢复原生语义；
    // 其他道具仍由原版/第三方 mod 决定，不干预。
    const canInteractHookHandler = function (args, next) {
        const result = next(args);
        if (result === false) return false;
        try {
            const C = this && typeof this === "object" && Array.isArray(this.Appearance)
                ? this : (typeof Player !== "undefined" ? Player : null);
            if (C && activeRestraintHasEffect(C, "Block")) return false;
        } catch { /* ignore */ }
        return result;
    };
    const isRestrainedHookHandler = function (args, next) {
        const result = next(args);
        if (result) return result;
        try {
            const C = this && typeof this === "object" && Array.isArray(this.Appearance)
                ? this : (typeof Player !== "undefined" ? Player : null);
            if (C && (activeRestraintHasEffect(C, "Freeze")
                || activeRestraintHasEffect(C, "Block")
                || activeRestraintHasEffect(C, "BlockWardrobe"))) return true;
        } catch { /* ignore */ }
        return result;
    };
    const installPlayerBlindHook = () => {
        playerCompatHook("GetBlindLevel", blindHookHandler);
        playerCompatHook("CanInteract", canInteractHookHandler);
        playerCompatHook("IsRestrained", isRestrainedHookHandler);
    };
    installPlayerBlindHook();
    if (typeof HookManager.afterPlayerLogin === "function") {
        try { HookManager.afterPlayerLogin(installPlayerBlindHook); } catch { /* ignore */ }
    }
    safeWrap("CharacterCreatePlayer", 0, (args, next) => {
        const result = next(args);
        try { installPlayerBlindHook(); } catch { /* ignore */ }
        return result;
    });
    safeWrap("CharacterLoadEffect", 0, (args, next) => {
        try { installPlayerBlindHook(); } catch { /* ignore */ }
        try { ensureRestraintOnCharacter(args[0]); } catch (error) { console.warn("[ShuangAssets] 动作限制效果应用失败", error); }
        return next(args);
    });
    // 眼睛表情纹理在部分眼部素材上画不出闭眼，捆法要求闭眼时改用 BC 自然眨眼用的 CanvasBlink。
    safeWrap("DrawCharacter", 0, (args, next) => {
        const C = args[0];
        if (!C || !forcedEyeClosed(C)) return next(args);
        const originalCanvas = C.Canvas;
        const blinkCanvas = C.CanvasBlink;
        if (!blinkCanvas || !originalCanvas || originalCanvas === blinkCanvas) return next(args);
        try {
            C.Canvas = blinkCanvas;
            return next(args);
        } finally {
            C.Canvas = originalCanvas;
        }
    });
    safeWrap("PoseRefresh", 0, (args, next) => {
        const result = next(args);
        try { applyRestraintPoseAfterRefresh(args[0]); } catch (error) { console.warn("[ShuangAssets] 动作限制姿势应用失败", error); }
        return result;
    });
    // 画布重建前再同步一次眼口表情，避免画布和效果列表不同步
    safeWrap("CharacterLoadCanvas", 0, (args, next) => {
        try { installPlayerBlindHook(); } catch { /* ignore */ }
        try { ensureRestraintOnCharacter(args[0]); } catch (error) { console.warn("[ShuangAssets] 动作限制画布同步失败", error); }
        return next(args);
    });
    // 兴奋度表情会定期把眼睛重置为 null，覆盖捆法的闭眼；执行后恢复捆法指定的表情
    safeWrap("ActivityExpression", 0, (args, next) => {
        const C = args[0];
        const result = next(args);
        try {
            if (C && Array.isArray(C.Appearance)) {
                const activeStates = againstActiveStates(C);
                const facial = facialStateFromActive(activeStates);
                if (facial) {
                    const changed = syncRestraintFacialExpressions(C, facial);
                    if (changed.length > 0) {
                        if (typeof CharacterRefresh === "function") CharacterRefresh(C, false, false);
                        scheduleExpressionSync(C, changed);
                    }
                }
            }
        } catch (error) {
            console.warn("[ShuangAssets] 动作限制表情保护失败", error);
        }
        return result;
    });
    // BC 的语音混淆只统计嘴/头/颈/设备分组；自定义贴图可能穿在任意部位，需要补上
    safeWrap("SpeechGetGagLevel", 0, (args, next) => {
        const result = next(args);
        try {
            const base = typeof result === "number" ? result : 0;
            return base + extraRestraintGagLevel(args[0], args[1]);
        } catch (error) {
            console.warn("[ShuangAssets] 动作限制混淆效果计算失败", error);
            return result;
        }
    });
}
