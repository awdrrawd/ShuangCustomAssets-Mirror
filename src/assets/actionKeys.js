/**
 * 统一动作键（姿势 / 表情 / 眨眼 / 联动组合）
 *
 * 动作设置（ActionSettings）用一个键表示一组需要同时满足的条件：
 * - 单个原子：姿势键如 "Yoked+Kneel"、"Hogtied"；表情 "Expression:组:值"；眨眼 "Blink"
 * - 联动组合：多个原子用不可见分隔符单位分隔符连接（组名/表情名不允许控制字符）
 *   例如 "Yoked+Kneel\u001fExpression:Eyes:Closed\u001fBlink"
 *
 * 组合键按「姿势 → 表情（标准组顺序，模组组按名称）→ 眨眼」排序，方便稳定比较与展示。
 */

export const BLINK_ACTION_KEY = "Blink";
export const EXPRESSION_ACTION_PREFIX = "Expression:";
/** 游戏标准眼睛组与 Echo 自定义眼睛覆盖组统一视为同一个眼部表情组 */
export const EYE_EXPRESSION_GROUP = "Eyes";
export const EYE_EXPRESSION_GROUP_ALIASES = Object.freeze(["Eyes", "Eyes2", "左眼_Luzi", "右眼_Luzi"]);
/** 原子分隔符：老配置的组名/表情名不允许控制字符，不会与旧键冲突 */
export const ACTION_ATOM_SEPARATOR = "\u001f";
export const MAX_ACTION_ATOMS = 16;
export const MAX_ACTION_KEY_LENGTH = 512;
export const MAX_ACTION_SETTINGS = 400;

/** 是否属于眼部表情组（BC 的 Eyes / Eyes2 与 Echo 的左右眼覆盖组） */
export function isEyeExpressionGroup(group) {
    return EYE_EXPRESSION_GROUP_ALIASES.includes(group);
}

/** 统一表情组名：所有眼睛组归并到 Eyes，其余组原样返回 */
export function normalizeExpressionGroup(group) {
    return isEyeExpressionGroup(group) ? EYE_EXPRESSION_GROUP : group;
}

/** 表情组合并/展示顺序：标准组按游戏菜单顺序，自定义模组组按名称排在后面 */
export const STANDARD_EXPRESSION_GROUP_ORDER = [
    "Eyebrows", "Eyes", "Eyes2", "Mouth", "Blush", "Fluids", "Emoticon", "Pussy"
];

const POSE_KEY_PATTERN = /^[A-Za-z]+(?:\+[A-Za-z]+)*$/;
const EXPRESSION_TOKEN_PATTERN = /^Expression:[^:\u0000-\u001f]{1,64}:[^:\u0000-\u001f]{1,64}$/;
// 接收/编辑时用来保留未来版本新增的动作类型（例如 Effect:Blind）
const FUTURE_ACTION_TOKEN_PATTERN = /^[A-Za-z][A-Za-z0-9_]*(?::[^:\u0000-\u001f]{1,64}){1,2}$/;

export function makeExpressionActionKey(group, value) {
    return `${EXPRESSION_ACTION_PREFIX}${group}:${value}`;
}

/** 表情组排序：标准组在前，自定义组按名称字典序 */
export function compareExpressionGroups(a, b) {
    const ia = STANDARD_EXPRESSION_GROUP_ORDER.indexOf(a);
    const ib = STANDARD_EXPRESSION_GROUP_ORDER.indexOf(b);
    if (ia !== ib) {
        if (ia >= 0 && ib >= 0) return ia - ib;
        return ia >= 0 ? -1 : 1;
    }
    return a < b ? -1 : a > b ? 1 : 0;
}

function compareAtoms(a, b) {
    if (a.type !== b.type) {
        const rank = type => type === "pose" ? 0 : type === "expression" ? 1 : 2;
        return rank(a.type) - rank(b.type);
    }
    if (a.type === "pose") return 0;
    if (a.type === "expression") {
        const groupCmp = compareExpressionGroups(a.group, b.group);
        if (groupCmp !== 0) return groupCmp;
        return a.value < b.value ? -1 : a.value > b.value ? 1 : 0;
    }
    return 0;
}

/** 同一组内多个原子按规范顺序排序（返回新数组） */
export function sortActionAtoms(atoms) {
    return [...atoms].sort(compareAtoms);
}

/** 比较两个已解析原子（用于解析结果排序） */
export function compareActionAtoms(a, b) {
    return compareAtoms(a, b);
}

const _parsedActionKeyCache = new Map();
const PARSED_ACTION_KEY_CACHE_LIMIT = 1024;

/**
 * 解析动作键；不是本版本认识的动作键（格式非法或包含未知动作类型）时返回 null。
 * 结果按 key 缓存（调用方只读使用），避免渲染/状态检查里每帧重复 split/sort。
 * @param {string} key
 * @returns {{key:string, atoms:object[], pose:string|null, expressions:Array<{group:string,value:string,token:string}>, blink:boolean}|null}
 */
export function parseActionKey(key) {
    if (typeof key !== "string" || key.length === 0 || key.length > MAX_ACTION_KEY_LENGTH) return null;
    if (_parsedActionKeyCache.has(key)) return _parsedActionKeyCache.get(key);
    const parsed = parseActionKeyUncached(key);
    if (_parsedActionKeyCache.size >= PARSED_ACTION_KEY_CACHE_LIMIT) {
        _parsedActionKeyCache.delete(_parsedActionKeyCache.keys().next().value);
    }
    _parsedActionKeyCache.set(key, parsed);
    return parsed;
}

function parseActionKeyUncached(key) {
    const tokens = key.split(ACTION_ATOM_SEPARATOR);
    if (tokens.length === 0 || tokens.length > MAX_ACTION_ATOMS) return null;

    let pose = null;
    let blink = false;
    const expressions = [];
    const expressionGroups = new Set();
    const seenTokens = new Set();

    for (const token of tokens) {
        if (!token || seenTokens.has(token)) return null;
        seenTokens.add(token);

        if (token === BLINK_ACTION_KEY) {
            if (blink) return null;
            blink = true;
        } else if (token.startsWith(EXPRESSION_ACTION_PREFIX)) {
            if (!EXPRESSION_TOKEN_PATTERN.test(token)) return null;
            const rest = token.slice(EXPRESSION_ACTION_PREFIX.length);
            const sep = rest.indexOf(":");
            if (sep <= 0 || sep >= rest.length - 1) return null;
            const group = rest.slice(0, sep);
            const value = rest.slice(sep + 1);
            if (!group || !value || expressionGroups.has(group)) return null;
            expressionGroups.add(group);
            expressions.push({ type: "expression", group, value, token });
        } else if (POSE_KEY_PATTERN.test(token)) {
            if (pose) return null;
            pose = { type: "pose", value: token, token };
        } else {
            return null;
        }
    }

    if (!pose && !blink && expressions.length === 0) return null;
    const atoms = sortActionAtoms([
        ...(pose ? [pose] : []),
        ...expressions,
        ...(blink ? [{ type: "blink", token: BLINK_ACTION_KEY }] : [])
    ]);
    return {
        key,
        atoms,
        pose: pose ? pose.value : null,
        expressions: atoms.filter(atom => atom.type === "expression"),
        blink
    };
}

export function isKnownActionKey(key) {
    return parseActionKey(key) !== null;
}

/**
 * 保留未来版本新增的动作键：形状合法但本版本不认识（例如 Effect:Blind 或组合里的新原子）也保留。
 */
export function isPreservableActionKey(key) {
    if (parseActionKey(key) !== null) return true;
    if (typeof key !== "string" || key.length === 0 || key.length > MAX_ACTION_KEY_LENGTH) return false;
    const tokens = key.split(ACTION_ATOM_SEPARATOR);
    if (tokens.length === 0 || tokens.length > MAX_ACTION_ATOMS) return false;
    const seen = new Set();
    for (const token of tokens) {
        if (!token || seen.has(token)) return false;
        seen.add(token);
        const valid = token === BLINK_ACTION_KEY
            || POSE_KEY_PATTERN.test(token)
            || EXPRESSION_TOKEN_PATTERN.test(token)
            || FUTURE_ACTION_TOKEN_PATTERN.test(token);
        if (!valid) return false;
    }
    return true;
}

function singleAtomOf(token) {
    if (typeof token !== "string" || token.includes(ACTION_ATOM_SEPARATOR)) return null;
    const parsed = parseActionKey(token);
    if (!parsed || parsed.atoms.length !== 1) return null;
    return parsed.atoms[0];
}

/**
 * 把一组原子（字符串 token 或解析后的原子对象）规范组合成一个动作键。
 * 重复的同一原子会被去重；同一表情组出现两个不同值视为非法（无法同时满足）。
 * @param {Array<string|object>} atoms
 * @returns {string|null}
 */
export function composeActionKey(atoms) {
    if (!Array.isArray(atoms) || atoms.length === 0) return null;
    let pose = null;
    let blink = false;
    const expressionMap = new Map();

    for (const raw of atoms) {
        const atom = typeof raw === "string" ? singleAtomOf(raw) : raw;
        if (!atom) return null;
        if (atom.type === "pose") {
            if (pose && pose.value !== atom.value) return null;
            pose = atom;
        } else if (atom.type === "expression") {
            const existing = expressionMap.get(atom.group);
            if (existing && existing.value !== atom.value) return null;
            expressionMap.set(atom.group, atom);
        } else if (atom.type === "blink") {
            blink = true;
        } else {
            return null;
        }
    }

    const combined = sortActionAtoms([
        ...(pose ? [pose] : []),
        ...expressionMap.values(),
        ...(blink ? [{ type: "blink", token: BLINK_ACTION_KEY }] : [])
    ]);
    if (combined.length > MAX_ACTION_ATOMS) return null;
    const key = combined.map(atom => atom.token).join(ACTION_ATOM_SEPARATOR);
    return parseActionKey(key) ? key : null;
}
