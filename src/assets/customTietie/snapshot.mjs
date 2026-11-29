/**
 * 《自定义贴贴》组快照的纯函数部分（无 BC 全局依赖，便于单测）
 * 数据契约见 doc/custom-tietie-design.md §2。
 */
import {
    TIETIE_MAX_MEMBERS, TIETIE_DEFAULT_PIVOT, clampNumber
} from "./constants.mjs";

export function defaultMember(id, seq, order) {
    return {
        id, seq, dx: 0, dy: 0, zoom: 1, order,
        px: TIETIE_DEFAULT_PIVOT.px, py: TIETIE_DEFAULT_PIVOT.py,
        rotation: 0,
        mirror: false, invert: false,
    };
}

export function createSnapshot(myId, name) {
    return {
        gid: `g-${myId}-${Math.random().toString(36).slice(2, 8)}`,
        v: 1,
        ts: Date.now(),
        by: myId,
        name: typeof name === "string" && name ? name.slice(0, 32) : "Cuddle group",
        leader: myId,
        // 带队者：0 = 未设置；与组长分离，任何组员都能改
        lead: 0,
        nextSeq: 1,
        members: [defaultMember(myId, 0, 0)],
        defaults: { dx: 0, dy: 0, zoom: 1 },
    };
}

/** 快照来自网络/其他玩家，逐字段夹取，脏数据丢弃该成员 */
function sanitizeMember(raw, index) {
    const id = Number(raw?.id);
    if (!Number.isInteger(id) || id <= 0) return null;
    return {
        id,
        seq: Number.isFinite(Number(raw?.seq)) ? Math.max(0, Math.trunc(Number(raw.seq))) : index,
        dx: clampNumber(raw?.dx, -5000, 5000, 0),
        dy: clampNumber(raw?.dy, -5000, 5000, 0),
        zoom: clampNumber(raw?.zoom, 0.1, 5, 1),
        order: Number.isFinite(Number(raw?.order)) ? Math.trunc(Number(raw.order)) : index,
        px: clampNumber(raw?.px, 0, 500, TIETIE_DEFAULT_PIVOT.px),
        py: clampNumber(raw?.py, 0, 1000, TIETIE_DEFAULT_PIVOT.py),
        rotation: clampNumber(raw?.rotation, -180, 180, 0),
        mirror: raw?.mirror === true,
        invert: raw?.invert === true,
    };
}

export function parseSnapshot(raw) {
    let data;
    if (typeof raw === "string") {
        if (raw.length === 0 || raw.length > 6000) return null;
        try { data = JSON.parse(raw); } catch { return null; }
    } else if (raw && typeof raw === "object") {
        data = raw;
    } else {
        return null;
    }
    if (!data || typeof data !== "object" || typeof data.gid !== "string" || !data.gid) return null;
    const list = Array.isArray(data.members) ? data.members : [];
    const members = [];
    const seen = new Set();
    for (const raw of list) {
        const member = sanitizeMember(raw, members.length);
        if (!member || seen.has(member.id)) continue;
        seen.add(member.id);
        members.push(member);
        if (members.length >= TIETIE_MAX_MEMBERS) break;
    }
    if (members.length === 0) return null;
    // 归一化 order 为 0..n-1：删人/重加后旧 order 可能出现 3/2 这种显示
    const rank = new Map([...members]
        .sort((a, b) => a.order - b.order || a.id - b.id)
        .map((m, i) => [m.id, i]));
    for (const m of members) m.order = rank.get(m.id);
    const ids = new Set(members.map(m => m.id));
    const leader = Number.isInteger(Number(data.leader)) && ids.has(Number(data.leader))
        ? Number(data.leader) : members[0].id;
    const lead = Number.isInteger(Number(data.lead)) && ids.has(Number(data.lead))
        ? Number(data.lead) : 0;
    return {
        gid: data.gid,
        v: Math.max(0, Math.trunc(Number(data.v) || 0)),
        ts: Math.max(0, Math.trunc(Number(data.ts) || 0)),
        by: Math.max(0, Math.trunc(Number(data.by) || 0)),
        name: typeof data.name === "string" ? data.name.slice(0, 32) : "Cuddle group",
        leader,
        lead,
        nextSeq: Math.max(members.length, Math.trunc(Number(data.nextSeq) || members.length)),
        members,
        defaults: {
            dx: clampNumber(data?.defaults?.dx, -5000, 5000, 0),
            dy: clampNumber(data?.defaults?.dy, -5000, 5000, 0),
            zoom: clampNumber(data?.defaults?.zoom, 0.1, 5, 1),
        },
    };
}

export function serializeSnapshot(snap) {
    return JSON.stringify(snap);
}

export function findMember(snap, id) {
    return snap?.members?.find(m => m.id === id) ?? null;
}

/** 取 (v, by) 最大的一份；相同保留先出现的 */
export function latestSnapshot(list) {
    let best = null;
    for (const snap of list) {
        if (!best) { best = snap; continue; }
        if (snap.v > best.v || (snap.v === best.v && snap.by > best.by)) best = snap;
    }
    return best;
}

/** 加入成员：v+1，by 为执行者；已存在或满员返回 null */
export function withMember(snap, id, byId) {
    if (!snap || findMember(snap, id) || snap.members.length >= TIETIE_MAX_MEMBERS) return null;
    const seq = snap.nextSeq ?? snap.members.length;
    const order = Math.max(...snap.members.map(m => m.order), -1) + 1;
    return {
        ...snap,
        v: snap.v + 1,
        ts: Date.now(),
        by: byId,
        nextSeq: seq + 1,
        members: [...snap.members, defaultMember(id, seq, order)],
    };
}

/** 版本比较：v 大者新；同 v 时 by 大者新 */
export function isNewerSnapshot(a, b) {
    if (!a) return false;
    if (!b) return true;
    return a.v > b.v || (a.v === b.v && a.by > b.by);
}

/**
 * 移除成员：本人退出或组员管理踢人。
 * byId 是执行者，presentIds 用于组长被移除时优先顺位给仍在场的人。
 * 删空返回 null（组解散）。
 */
export function removeMember(snap, id, byId = id, presentIds = null) {
    if (!snap || !findMember(snap, id)) return null;
    const members = snap.members.filter(m => m.id !== id);
    if (members.length === 0) return null;
    let leader = snap.leader;
    if (!members.some(m => m.id === leader)) {
        const present = presentIds
            ? members.filter(m => typeof presentIds.has === "function"
                ? presentIds.has(m.id)
                : Array.isArray(presentIds) && presentIds.includes(m.id))
            : [];
        const pool = present.length ? present : members;
        leader = pool.reduce((a, b) => (b.seq < a.seq ? b : a)).id;
    }
    // 带队者被移除后不再自动顺位，避免“被踢的人还能带队”或空指针
    const lead = members.some(m => m.id === Number(snap.lead)) ? Number(snap.lead) : 0;
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId, leader, lead, members };
}

/** 退出：默认只能删自己；保留旧签名供退出/离场路径使用 */
export function withoutMember(snap, id, byId = id, presentIds = null) {
    return removeMember(snap, id, byId, presentIds);
}

/** 顺位：组长不在场时取在场成员里 seq 最小的 */
export function leaderOf(snap, presentIds) {
    const present = snap.members.filter(m => presentIds.has(m.id));
    if (present.length === 0) return snap.leader;
    if (present.some(m => m.id === snap.leader)) return snap.leader;
    return present.reduce((a, b) => (b.seq < a.seq ? b : a)).id;
}

/** 当前带队者；0/非法 id 返回 null */
export function escortOf(snap) {
    const id = Number(snap?.lead) || 0;
    return id ? findMember(snap, id) : null;
}

/**
 * 设置带队者。id = 0 表示取消；任何组员都能调用。
 * 目标必须是当前成员；同值返回 null（不白涨版本）。
 */
export function setEscort(snap, id, byId) {
    if (!snap) return null;
    const next = Number(id) || 0;
    if (next !== 0 && !findMember(snap, next)) return null;
    if ((Number(snap.lead) || 0) === next) return null;
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId, lead: next };
}

/**
 * 改某成员的帧参数（人人平等：任何成员都能改任何人）
 * patch 走一遍 sanitize，脏值被夹回合法范围；版本 +1
 */
export function updateMember(snap, id, patch, byId) {
    if (!snap) return null;
    const idx = snap.members.findIndex(m => m.id === id);
    if (idx < 0) return null;
    const merged = sanitizeMember({ ...snap.members[idx], ...patch, id }, idx);
    if (!merged) return null;
    const members = [...snap.members];
    members[idx] = merged;
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId, members };
}

/** 调整绘制顺序：按 order 排序后与相邻成员交换，再把 order 重排为 0..n-1 */
export function moveMember(snap, id, delta, byId) {
    if (!snap || !delta) return null;
    const sorted = [...snap.members].sort((a, b) => a.order - b.order || a.id - b.id);
    const idx = sorted.findIndex(m => m.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= sorted.length) return null;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    const members = sorted.map((m, i) => ({ ...m, order: i }));
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId ?? id, members };
}
